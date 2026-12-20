package org.firstinspires.ftc.teamcode.TeleOp;

import com.acmerobotics.dashboard.FtcDashboard;
import com.acmerobotics.dashboard.config.Config;
import com.acmerobotics.dashboard.telemetry.MultipleTelemetry;
import com.qualcomm.hardware.lynx.LynxModule;
import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;
import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorEx;
import com.qualcomm.robotcore.hardware.DcMotorSimple;
import com.qualcomm.robotcore.util.ElapsedTime;
import com.qualcomm.robotcore.util.Range;

/**
 * 飞轮调参程序（在 realBlueShooter 原版基础上改的）
 *   00 口 shooterLeft   ┐ 飞轮（REV Hub 内置速度环 PIDF）
 *   01 口 shooterRight  ┘
 *   03 口 intakeMotor    送球
 *
 * 手柄 gamepad1：
 *   RB      进入 / 退出 shooter 模式（进入时送球电机也会转）
 *   LB      单独开关送球电机（可以先让飞轮稳速，再送球，看掉速和恢复）
 *   ▲ / ▼   目标转速 ±50 RPM
 *   X       测量电机最大速度，算出建议的 kF / kP（先把飞轮停下来再按）
 *
 * Dashboard（http://192.168.43.1:8080/dash）：
 *   Configuration 里改 kP/kI/kD/kF/TARGET_RPM 会立即生效；
 *   Graph 里勾选 目标RPM / 左RPM / 右RPM，就能看到响应曲线。
 *
 * 调参顺序：
 *   1. 按 X 测量，把建议的 kF 填进 Dashboard → 此时转速应该已经接近目标；
 *   2. 从 kP ≈ 0.1×kF 开始，逐渐加大，直到送球后恢复得够快、但又不来回震荡；
 *   3. 如果稳定后还有固定的小偏差，再加一点点 kI（约 0.1×kP）；kD 一般保持 0。
 *   4. 调好后把 Dashboard 上的数值抄回下面的默认值。
 */
@Config
@TeleOp(name = "飞轮测试", group = "Main")
public class realBlueShooter extends LinearOpMode {

    // ---- Dashboard 可调参数（public static 且不能是 final）----
    public static double kP = 1.2;     // 起始值，待调
    public static double kI = 0.0;
    public static double kD = 0.0;
    public static double kF = 12.0;    // ≈ 32767 / 最大 ticks/s，按 X 测量后改成实测值
    public static double TARGET_RPM = 2500;
    public static double READY_TOLERANCE_RPM = 60;   // 误差在这个范围内就算"已到速，可以发射"

    private static final double TICKS_PER_REV = 28.0;

    private DcMotorEx shooterLeft, shooterRight;
    private DcMotor intakeMotor;          // 可选：没接就不管
    private String usedPorts = "";

    private boolean shooterOn = false, feedOn = false;
    private boolean lastRB, lastLB, lastUp, lastDown, lastX;
    private double appliedP = Double.NaN, appliedI, appliedD, appliedF;

    // 掉速恢复时间统计
    private boolean wasReady = false;
    private final ElapsedTime dropTimer = new ElapsedTime();
    private double lastRecoveryMs = 0, lastDropRpm = 0, minRpmDuringDrop = 0;

    private String measureResult = "未测量（停稳后按 X）";

    @Override
    public void runOpMode() {
        telemetry = new MultipleTelemetry(telemetry, FtcDashboard.getInstance().getTelemetry());

        for (LynxModule hub : hardwareMap.getAll(LynxModule.class)) {
            hub.setBulkCachingMode(LynxModule.BulkCachingMode.AUTO);   // 一次读完所有编码器，循环更快
        }

        // 端口名兼容两种写法：DS 里叫 "00"/"01" 或 "0"/"1" 都能找到
        shooterLeft  = findEx(new String[]{"00", "0"});
        shooterRight = findEx(new String[]{"01", "1"});
        intakeMotor  = findFeed(new String[]{"03", "3"});

        if (shooterLeft == null || shooterRight == null) {
            while (opModeInInit()) {
                telemetry.addLine("找不到飞轮电机（试过 00/0 和 01/1）");
                telemetry.addData("DS 里现有的电机", listMotors());
                telemetry.update();
            }
            return;
        }
        usedPorts = shooterLeft.getDeviceName() + " / " + shooterRight.getDeviceName()
                + (intakeMotor != null ? "   送球 " + intakeMotor.getDeviceName() : "   送球 未配置");

        shooterLeft.setDirection(DcMotorSimple.Direction.REVERSE);
        shooterRight.setDirection(DcMotorSimple.Direction.FORWARD);
        if (intakeMotor != null) intakeMotor.setDirection(DcMotorSimple.Direction.FORWARD);

        for (DcMotorEx m : new DcMotorEx[]{shooterLeft, shooterRight}) {
            m.setMode(DcMotor.RunMode.STOP_AND_RESET_ENCODER);
            m.setMode(DcMotor.RunMode.RUN_USING_ENCODER);
            m.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.FLOAT);   // 飞轮停止时自由滑行，不要急刹
        }
        applyPidfIfChanged();

        telemetry.addLine("准备就绪：Start 后按 RB 启动飞轮");
        telemetry.update();
        waitForStart();
        setShooter(true);   // 和原版一样，开始后直接进入 shooter 模式

        while (opModeIsActive()) {
            handleButtons();
            applyPidfIfChanged();   // Dashboard 上改了参数，下一圈循环就生效

            double leftRpm = toRpm(shooterLeft.getVelocity());
            double rightRpm = toRpm(shooterRight.getVelocity());
            double avgRpm = (leftRpm + rightRpm) / 2.0;

            if (shooterOn && TARGET_RPM > 10) {
                double targetTicks = TARGET_RPM * TICKS_PER_REV / 60.0;
                shooterLeft.setVelocity(targetTicks);
                shooterRight.setVelocity(targetTicks);
            } else {
                shooterLeft.setPower(0);
                shooterRight.setPower(0);
            }
            setFeed(shooterOn && feedOn ? 1.0 : 0.0);

            boolean ready = shooterOn && Math.abs(TARGET_RPM - avgRpm) < READY_TOLERANCE_RPM;
            trackRecovery(ready, avgRpm);

            // 数字类数据可以在 Dashboard 的 Graph 面板里画成曲线
            telemetry.addData("目标RPM", TARGET_RPM);
            telemetry.addData("左RPM", leftRpm);
            telemetry.addData("右RPM", rightRpm);
            telemetry.addData("误差RPM", TARGET_RPM - avgRpm);
            telemetry.addData("已到速", ready ? "✔ 可以发射" : "✘");
            telemetry.addData("上次掉速/恢复", "掉到 %.0f RPM，%.0f ms 恢复", lastDropRpm, lastRecoveryMs);
            telemetry.addData("飞轮(RB) / 送球(LB)", "%s / %s", shooterOn ? "ON" : "OFF", feedOn ? "ON" : "OFF");
            telemetry.addData("PIDF", "P=%.2f I=%.2f D=%.2f F=%.2f", kP, kI, kD, kF);
            telemetry.addData("最大速度测量(X)", measureResult);
            telemetry.update();
        }

        shooterLeft.setPower(0);
        shooterRight.setPower(0);
        setFeed(0);
    }

    private void handleButtons() {
        if (gamepad1.right_bumper && !lastRB) setShooter(!shooterOn);
        if (gamepad1.left_bumper && !lastLB) feedOn = !feedOn;
        if (gamepad1.dpad_up && !lastUp) TARGET_RPM = Range.clip(TARGET_RPM + 50, 0, 6000);
        if (gamepad1.dpad_down && !lastDown) TARGET_RPM = Range.clip(TARGET_RPM - 50, 0, 6000);
        if (gamepad1.x && !lastX) measureMaxVelocity();
        lastRB = gamepad1.right_bumper;
        lastLB = gamepad1.left_bumper;
        lastUp = gamepad1.dpad_up;
        lastDown = gamepad1.dpad_down;
        lastX = gamepad1.x;
    }

    private void setShooter(boolean on) {
        shooterOn = on;
        feedOn = on;
        gamepad1.rumble(on ? 120 : 200);
    }

    private void applyPidfIfChanged() {
        if (kP == appliedP && kI == appliedI && kD == appliedD && kF == appliedF) return;
        shooterLeft.setVelocityPIDFCoefficients(kP, kI, kD, kF);
        shooterRight.setVelocityPIDFCoefficients(kP, kI, kD, kF);
        appliedP = kP; appliedI = kI; appliedD = kD; appliedF = kF;
    }

    /** 记录"到速 → 掉速（送球）→ 再次到速"的时间，这是调 kP 最直接的指标 */
    private void trackRecovery(boolean ready, double rpm) {
        if (wasReady && !ready && shooterOn) {
            dropTimer.reset();
            minRpmDuringDrop = rpm;
        }
        if (!ready) minRpmDuringDrop = Math.min(minRpmDuringDrop, rpm);
        if (!wasReady && ready && dropTimer.milliseconds() < 5000) {
            lastRecoveryMs = dropTimer.milliseconds();
            lastDropRpm = minRpmDuringDrop;
        }
        wasReady = ready;
    }

    /** 满功率空转 2.5 秒，记录最大速度，按 FTC 官方方法算 F = 32767 / 最大 ticks/s */
    private void measureMaxVelocity() {
        setFeed(0);
        for (DcMotorEx m : new DcMotorEx[]{shooterLeft, shooterRight}) {
            m.setMode(DcMotor.RunMode.RUN_WITHOUT_ENCODER);
            m.setPower(1.0);
        }
        double maxL = 0, maxR = 0;
        ElapsedTime t = new ElapsedTime();
        while (opModeIsActive() && t.seconds() < 2.5) {
            maxL = Math.max(maxL, shooterLeft.getVelocity());
            maxR = Math.max(maxR, shooterRight.getVelocity());
            telemetry.addData("测量中", "%.1f s  左 %.0f  右 %.0f ticks/s", t.seconds(), maxL, maxR);
            telemetry.update();
        }
        for (DcMotorEx m : new DcMotorEx[]{shooterLeft, shooterRight}) {
            m.setPower(0);
            m.setMode(DcMotor.RunMode.RUN_USING_ENCODER);
        }
        appliedP = Double.NaN;   // 切换模式后重新写入 PIDF

        double max = Math.min(maxL, maxR);   // 以较慢的一侧为准
        if (max < 100) {
            measureResult = String.format("读数异常：左 %.0f 右 %.0f ticks/s（检查编码器线 / 方向）", maxL, maxR);
        } else {
            double f = 32767.0 / max;
            measureResult = String.format("最大 %.0f RPM → 建议 kF=%.2f  kP=%.2f  kI=%.2f",
                    toRpm(max), f, 0.1 * f, 0.01 * f);
        }
        shooterOn = false;
        feedOn = false;
    }

    private DcMotorEx findEx(String[] names) {
        for (String n : names) {
            try {
                DcMotorEx m = hardwareMap.get(DcMotorEx.class, n);
                if (m != null) return m;
            } catch (Exception ignored) { }
        }
        return null;
    }

    private DcMotor findFeed(String[] names) {
        for (String n : names) {
            try {
                DcMotor m = hardwareMap.get(DcMotor.class, n);
                if (m != null) return m;
            } catch (Exception ignored) { }
        }
        return null;
    }

    private void setFeed(double p) {
        if (intakeMotor != null) intakeMotor.setPower(p);
    }

    private String listMotors() {
        StringBuilder sb = new StringBuilder();
        try {
            for (DcMotor m : hardwareMap.getAll(DcMotor.class)) {
                if (sb.length() > 0) sb.append(", ");
                sb.append(m.getDeviceName());
            }
        } catch (Exception e) {
            return "(读取失败)";
        }
        return sb.length() == 0 ? "(一个都没有)" : sb.toString();
    }

    private static double toRpm(double ticksPerSec) {
        return ticksPerSec * 60.0 / TICKS_PER_REV;
    }
}
