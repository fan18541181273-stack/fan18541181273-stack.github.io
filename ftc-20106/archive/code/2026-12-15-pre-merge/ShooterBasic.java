package org.firstinspires.ftc.teamcode;

import com.acmerobotics.dashboard.FtcDashboard;
import com.acmerobotics.dashboard.config.Config;
import com.acmerobotics.dashboard.telemetry.MultipleTelemetry;
import com.qualcomm.robotcore.eventloop.opmode.OpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;
import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorEx;
import com.qualcomm.robotcore.util.ElapsedTime;

/**
 * 双 Shooter + 通道 基础测试（Dashboard 可实时调 PID 版）
 *
 * 硬件：
 *   Shooter：0（带编码器）、1
 *   通道   ：2、3
 *
 * 控制：
 *   ↑ / ↓      —— Shooter 目标 RPM ±25（Dashboard 上也能直接写 TARGET_RPM）
 *   A          —— Shooter 目标清零（滑行停止）
 *   X          —— 满功率测最大转速，自动算建议 kF（先按 A 停稳再按）
 *   Y          —— 阶跃测试：在 STEP_LOW_RPM ↔ STEP_HIGH_RPM 之间来回跳
 *   右 Trigger —— 传动轮（端口 2/3）正转送球，功率 = 传动轮功率
 *   左 Trigger —— 传动轮反转（吐球），按扳机力度
 *
 * 传动轮（把球送到摩擦轮下面）：
 *   端口 2、3 两个电机，同功率驱动（多个轮子同时传动）
 *   右扳机一按就按「传动轮功率」这个固定值转，不再是模拟量
 *
 * 闭环逻辑：
 *   读 0 口编码器 → 低通滤波 → FF + PD → 同一功率写 0 和 1（共轴，反相）
 *
 * ── Dashboard 怎么调 ─────────────────────────────────────────
 *   打开 http://192.168.43.1:8080/dash ，左边选 "Configuration"，
 *   找到类 org.firstinspires.ftc.teamcode.ShooterBasic，改下面这些值：
 *
 *     kP / kD / kF      每圈循环都重新读，改完立刻生效，不用重新部署
 *     FILTER_ALPHA      转速低通系数（越小越平滑、但越迟钝）
 *     TARGET_RPM        目标转速（也可以用手柄 ↑/↓）
 *     MIN_POWER / MAX_POWER  输出限幅
 *
 *   右边选 "Graph"，勾选 目标RPM / 实际RPM / 误差RPM / 功率 就能看曲线。
 *
 * ── 调参顺序 ─────────────────────────────────────────────────
 *   1. 按 X 测最大转速 → 把建议的 kF 填进去（此时稳定值应已接近目标）
 *   2. kP 从 kF×0.05 开始，每次加倍，按 Y 看阶跃响应
 *   3. 超调太大就减小 kP，加一点点 kD（≈ kP×0.02）
 *   4. 调好后把 Dashboard 上的数抄回下面默认值，并记进 reports/tuning.md
 */
@Config
@TeleOp(name = "Shooter Basic", group = "Test")
public class ShooterBasic extends OpMode {

    /* ==================== 硬件 ==================== */
    private DcMotorEx shooter0;
    private DcMotorEx shooter1;
    private DcMotorEx transfer2;
    private DcMotorEx transfer3;

    /* ==================== 参数（Dashboard 可调） ==================== */
    private static final double TICKS_PER_REV = 28.0;   // ★ 裸电机 28；goBILDA 5202 填 537.7

    // 2026-12-07 实测标定（目标 3500 RPM，12.1V，Dashboard WS 自动扫参）
    //   对象模型 duty = 0.0454 + RPM/6116，kF 按 1/K + 2a/(hi+lo) 取 1.77e-4
    //   稳态误差 ±11 RPM；喂球平均掉速 105 RPM（3.0%），恢复约 300 ms
    public static double kP = 1.0e-3;
    public static double kD = 0.0;
    public static double kF = 1.77e-4;

    public static double TARGET_RPM  = 3500.0;
    public static double FILTER_ALPHA = 0.4;

    public static double MIN_POWER = -0.1;
    public static double MAX_POWER = 1.0;

    public static double RPM_STEP = 25.0;
    public static double MIN_RPM  = 0.0;
    public static double MAX_RPM  = 6000.0;

    // 阶跃测试
    public static double STEP_LOW_RPM  = 3000.0;
    public static double STEP_HIGH_RPM = 4000.0;
    public static double STEP_PERIOD_MS = 2500.0;

    // ===== 传动轮（端口 2/3，把球送到摩擦轮下面）=====
    // 右扳机按下时，传动轮就以这个功率转（0~1）
    //   调大 → 送球更快更"猛"，但球更容易被挤变形、弹道更散
    //   调小 → 送球更柔和、更一致，但可能送不到位/卡球
    public static double 传动轮功率 = 0.6;

    // 电机方向（现场试出来再改，改完下一圈生效）
    public static boolean S0_REVERSED = false;   // 2026-12-10 实测：Expansion Hub 上 shooter1 需负功率
    public static boolean S1_REVERSED = false;   // 与 shooter1 反相，两者才不打架

    private static final double TRIGGER_DEADZONE = 0.01;

    /* ==================== 状态 ==================== */
    private double filteredRPM = 0;
    private double lastError   = 0;
    private double lastTime    = 0;
    private double power       = 0;
    private double error       = 0;

    private boolean prevUp = false, prevDown = false, prevA = false, prevX = false, prevY = false;
    private boolean bootRev0 = true, bootRev1 = false;

    private boolean initError = false;

    private boolean stepMode = false, stepHigh = false;
    private final ElapsedTime stepTimer = new ElapsedTime();

    private String measureResult = "未测量（先按 A 停稳，再按 X）";

    /* ==================== 初始化 ==================== */
    @Override
    public void init() {
        telemetry = new MultipleTelemetry(telemetry, FtcDashboard.getInstance().getTelemetry());

        // 兼容两套命名：新配置 20106biobuzz（shooter1/shooter2/transit）与旧配置（0/1/2/3）
        shooter0 = findMotor("shooter1", "0");
        shooter1 = findMotor("shooter2", "1");
        if (shooter0 == null || shooter1 == null) {
            initError = true;      // 在 init_loop() 里显示原因，避免在 init() 里死循环
            return;
        }
        for (DcMotorEx m : new DcMotorEx[]{shooter0, shooter1}) {
            m.setMode(DcMotor.RunMode.RUN_WITHOUT_ENCODER);
            m.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.FLOAT);
        }
        shooter0.setDirection(DcMotor.Direction.REVERSE);

        transfer2 = findMotor("transit", "2");
        transfer3 = findMotor("transit", "3");
        if (transfer2 != null && transfer2 == transfer3) transfer3 = null;   // 新配置只有一个传动电机
        for (DcMotorEx m : new DcMotorEx[]{transfer2, transfer3}) {
            if (m == null) continue;
            m.setMode(DcMotor.RunMode.RUN_WITHOUT_ENCODER);
            m.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.BRAKE);
            m.setDirection(DcMotor.Direction.FORWARD);
        }

        applyDirectionIfChanged();

        telemetry.addLine("Shooter Basic 已初始化");
        telemetry.addLine("↑/↓ 调 RPM   A 清零   X 测满速   Y 阶跃");
        telemetry.addLine("RT/LT 通道正/反转");
        telemetry.update();
    }

    @Override
    public void init_loop() {
        if (initError) {
            telemetry.addLine("初始化失败：找不到飞轮电机");
            telemetry.addData("试过", "shooter1/0, shooter2/1");
            telemetry.addData("DS 里现有电机", listMotors());
            telemetry.update();
        }
    }

    @Override
    public void start() {
        lastTime = getRuntime();
        lastError = 0;
        stepTimer.reset();
    }

    /* ==================== 主循环 ==================== */
    @Override
    public void loop() {
        if (initError) {
            telemetry.addLine("初始化失败，未运行");
            telemetry.update();
            return;
        }
        double now = getRuntime();
        double dt = now - lastTime;
        if (dt < 1e-4) dt = 1e-4;
        lastTime = now;

        applyDirectionIfChanged();

        // ============ 0. 算出这一圈真正用的目标 ============
        double target = currentTarget();

        // ============ 1. Shooter PD ============
        double rawRPM = shooter0.getVelocity() * 60.0 / TICKS_PER_REV;
        filteredRPM += FILTER_ALPHA * (rawRPM - filteredRPM);

        error = target - filteredRPM;
        double dError = (error - lastError) / dt;
        lastError = error;

        power = clamp(kF * target + kP * error + kD * dError, MIN_POWER, MAX_POWER);
        if (target < 1.0) power = 0;   // 目标清零就滑行，避免残压

        shooter0.setPower(-power);     // 共轴反相
        shooter1.setPower(power);

        // ============ 2. 按键 ============
        handleButtons();

        // ============ 3. 传动轮（端口 2/3）：右扳机送球 ============
        double rt = gamepad1.right_trigger;
        double lt = gamepad1.left_trigger;

        double transferPower = 0;
        if (rt > TRIGGER_DEADZONE) {
            // 按下右扳机：传动轮按「传动轮功率」这个固定值转，与按多深无关
            transferPower = clamp(传动轮功率, 0.0, 1.0);
        } else if (lt > TRIGGER_DEADZONE) {
            // 左扳机：反转吐球，仍按扳机力度
            transferPower = -lt;
        }

        setTransfer(transferPower);

        // ============ 4. 遥测（名字保持短，方便在 Graph 里勾）============
        boolean ready = target > 1 && Math.abs(error) < 50;
        telemetry.addData("目标RPM", target);
        telemetry.addData("实际RPM", filteredRPM);
        telemetry.addData("误差RPM", error);
        telemetry.addData("功率", power);
        telemetry.addData("已到速", ready ? "✔" : "✘");
        telemetry.addData("PIDF(生效)", "P=%.5f D=%.5f F=%.5f", kP, kD, kF);
        telemetry.addData("滤波系数", FILTER_ALPHA);
        telemetry.addData("阶跃测试(Y)", stepMode ? "ON" : "OFF");
        telemetry.addData("编码器 tick/s", "%.0f", shooter0.getVelocity());
        telemetry.addData("RT / LT", "%.2f / %.2f", rt, lt);
        telemetry.addData("传动轮功率", 传动轮功率);
        telemetry.addData("通道 2/3 功率", "%.2f", transferPower);
        telemetry.addData("最大转速测量(X)", measureResult);
        telemetry.update();
    }

    /** 阶跃测试时在高低之间来回跳，否则用手柄/Dashboard 设的 TARGET_RPM */
    private double currentTarget() {
        if (!stepMode) return TARGET_RPM;
        if (stepTimer.milliseconds() > STEP_PERIOD_MS) {
            stepTimer.reset();
            stepHigh = !stepHigh;
        }
        return stepHigh ? STEP_HIGH_RPM : STEP_LOW_RPM;
    }

    private void handleButtons() {
        boolean up = gamepad1.dpad_up;
        boolean down = gamepad1.dpad_down;
        if (up && !prevUp)     TARGET_RPM = clamp(TARGET_RPM + RPM_STEP, MIN_RPM, MAX_RPM);
        if (down && !prevDown) TARGET_RPM = clamp(TARGET_RPM - RPM_STEP, MIN_RPM, MAX_RPM);
        prevUp = up; prevDown = down;

        boolean a = gamepad1.a;
        if (a && !prevA) { TARGET_RPM = 0; stepMode = false; }
        prevA = a;

        boolean x = gamepad1.x;
        if (x && !prevX) measureMaxRpm();
        prevX = x;

        boolean y = gamepad1.y;
        if (y && !prevY) {
            stepMode = !stepMode;
            stepHigh = false;
            stepTimer.reset();
            gamepad1.rumble(80);
        }
        prevY = y;

    }

    /** 满功率空转 2 秒，取最大转速；功率域的 kF ≈ 1 / 最大RPM */
    private void measureMaxRpm() {
        double savedTarget = TARGET_RPM;
        TARGET_RPM = 0;
        boolean savedStep = stepMode;
        stepMode = false;

        setTransfer(0);
        shooter0.setPower(-1.0);
        shooter1.setPower(1.0);

        double maxRpm = 0;
        ElapsedTime t = new ElapsedTime();
        while (t.seconds() < 2.0) {
            maxRpm = Math.max(maxRpm, shooter0.getVelocity() * 60.0 / TICKS_PER_REV);
            telemetry.addData("测量中", "%.1f s   最大 %.0f RPM", t.seconds(), maxRpm);
            telemetry.update();
        }
        shooter0.setPower(0);
        shooter1.setPower(0);

        if (maxRpm < 100) {
            measureResult = String.format("读数异常：最大只有 %.0f RPM（查编码器线 / 方向）", maxRpm);
        } else {
            double suggestedKf = 1.0 / maxRpm;
            measureResult = String.format("最大 %.0f RPM → 建议 kF=%.6f  kP=%.6f",
                    maxRpm, suggestedKf, suggestedKf * 0.05);
        }
        TARGET_RPM = savedTarget;
        stepMode = savedStep;
        filteredRPM = 0;
        lastError = 0;
    }

    private void applyDirectionIfChanged() {
        if (S0_REVERSED == bootRev0 && S1_REVERSED == bootRev1) return;
        shooter0.setDirection(S0_REVERSED ? DcMotor.Direction.REVERSE : DcMotor.Direction.FORWARD);
        shooter1.setDirection(S1_REVERSED ? DcMotor.Direction.REVERSE : DcMotor.Direction.FORWARD);
        bootRev0 = S0_REVERSED;
        bootRev1 = S1_REVERSED;
    }

    /** 按顺序尝试多个名字，找到第一个就返回；都没有返回 null */
    private DcMotorEx findMotor(String... names) {
        for (String n : names) {
            try {
                DcMotorEx m = hardwareMap.get(DcMotorEx.class, n);
                if (m != null) return m;
            } catch (Exception ignored) { }
        }
        return null;
    }

    /** 传动轮可能只有一个电机，也可能是两个 */
    private void setTransfer(double p) {
        if (transfer2 != null) transfer2.setPower(p);
        if (transfer3 != null) transfer3.setPower(p);
    }

    private String listMotors() {
        StringBuilder sb = new StringBuilder();
        try {
            for (DcMotor m : hardwareMap.getAll(DcMotor.class)) {
                if (sb.length() > 0) sb.append(", ");
                sb.append(m.getDeviceName());
            }
        } catch (Exception e) { return "(读取失败)"; }
        return sb.length() == 0 ? "(一个都没有)" : sb.toString();
    }

    private static double clamp(double v, double lo, double hi) {
        return Math.max(lo, Math.min(hi, v));
    }
}
