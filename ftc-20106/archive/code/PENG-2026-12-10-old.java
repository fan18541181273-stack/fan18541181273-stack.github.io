package org.firstinspires.ftc.teamcode;

import com.qualcomm.hardware.rev.RevHubOrientationOnRobot;
import com.qualcomm.robotcore.eventloop.opmode.OpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;
import com.acmerobotics.dashboard.FtcDashboard;
import com.acmerobotics.dashboard.config.Config;
import com.acmerobotics.dashboard.telemetry.MultipleTelemetry;
import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorEx;
import com.qualcomm.robotcore.hardware.IMU;
import com.qualcomm.robotcore.hardware.Servo;

import org.firstinspires.ftc.robotcore.external.navigation.AngleUnit;

/**
 * 无头底盘 + 双 Shooter（P+F）+ Intake/通道 + 云台 + 铲子 + Blocker
 *
 * 控制：
 *   左摇杆       —— 场地坐标系移动
 *   右摇杆左右   —— 原地旋转
 *   START        —— 重置无头
 *
 *   ↑ / ↓        —— Shooter 目标 RPM ±25（初始 3500）
 *   ← / →        —— 云台 t1/t2 ±0.1（初始 0.5）
 *
 *   右 Bumper    —— 吸取：transit + intake 满功率，blocker 保持 0.5
 *   右 Trigger   —— 发射：blocker 立刻打开，0.1 s 后 transit + intake 再满功率
 *
 * 硬件：
 *   底盘：lf, lb, rf, rb
 *   Shooter：shooter1（带编码器）、shooter2
 *   Intake：intake     通道：transit
 *   云台：t1, t2（同向）
 *   铲子：c1, c2（初始 0.5）
 *   Blocker：blocker（关闭 0.5，打开 0.6）
 */
@Config
@TeleOp
public class PENG extends OpMode {

    /* ==================== 硬件 ==================== */
    private DcMotorEx lf, lb, rf, rb;
    private IMU imu;

    private DcMotorEx shooter1, shooter2;
    private DcMotorEx intakeMotor, transitMotor;

    private Servo t1, t2;
    private Servo c1, c2;
    private Servo blocker;
    /** RT 按下的时刻；-1 表示没在发射 */
    private double fireStartTime = -1;

    /* ==================== 参数 ==================== */
    private static final double STICK_DEADZONE   = 0.05;
    private static final double TRIGGER_DEADZONE = 0.01;

    // Shooter
    private static final double TICKS_PER_REV = 28.0;   // ★ 裸电机 28；goBILDA 5202 填 537.7
    public static double RPM_INIT = 3500.0;
    private static final double RPM_STEP = 25.0;
    private static final double MIN_RPM  = 0.0;
    private static final double MAX_RPM  = 6000.0;

    /* ---- 以下 public static 字段会出现在 Dashboard 的 PENG 分类里，可实时调 ---- */
    public static double kP = 0.0050;
    public static double kF = 0.000165;
    /** 测速一阶低通系数：0.1 很平滑但滞后，0.8 很跟手但抖。20 ms 周期下 0.4 ≈ 40 ms 时间常数 */
    public static double FILTER_ALPHA = 0.4;
    private static final double MIN_POWER = -0.1;
    private static final double MAX_POWER = 1.0;

    // 云台
    private static final double GIMBAL_INIT = 0.5;
    private static final double GIMBAL_STEP = 0.1;
    private static final double GIMBAL_MIN  = 0.1;
    private static final double GIMBAL_MAX  = 0.9;

    // 铲子
    private static final double SHOVEL_INIT = 0.5;

    // Blocker
    public static double BLOCKER_CLOSED = 0.5;    // 关闭位置
    public static double BLOCKER_OPEN   = 0.3;    // 打开位置
    /** 挡板打开后，等多少秒再启动传送轮送球 */
    public static double FEED_DELAY_S = 0.10;

    // 吸取/发射电机功率
    public static double TRANSFER_POWER = 1.0;

    /* ==================== 状态 ==================== */
    private boolean prevStart = false;
    private boolean prevUp    = false;
    private boolean prevDown  = false;
    private boolean prevLeft  = false;
    private boolean prevRight = false;

    private double targetRPM   = RPM_INIT;
    private double filteredRPM = 0;
    private double lastError   = 0;
    private double lastTime    = 0;

    private double gimbalPos = GIMBAL_INIT;

    /* ==================== 初始化 ==================== */
    @Override
    public void init() {
        // 遥测同时发到 FTC Dashboard，Graph 才能画曲线
        telemetry = new MultipleTelemetry(telemetry, FtcDashboard.getInstance().getTelemetry());

        // 底盘
        lf = hardwareMap.get(DcMotorEx.class, "lf");
        lb = hardwareMap.get(DcMotorEx.class, "lb");
        rf = hardwareMap.get(DcMotorEx.class, "rf");
        rb = hardwareMap.get(DcMotorEx.class, "rb");
        for (DcMotorEx m : new DcMotorEx[]{lf, lb, rf, rb}) {
            m.setMode(DcMotor.RunMode.RUN_WITHOUT_ENCODER);
            m.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.BRAKE);
        }
        lf.setDirection(DcMotor.Direction.FORWARD);
        lb.setDirection(DcMotor.Direction.FORWARD);
        rf.setDirection(DcMotor.Direction.REVERSE);
        rb.setDirection(DcMotor.Direction.REVERSE);

        // Shooter
        shooter1 = hardwareMap.get(DcMotorEx.class, "shooter1");
        shooter2 = hardwareMap.get(DcMotorEx.class, "shooter2");
        shooter1.setMode(DcMotor.RunMode.RUN_WITHOUT_ENCODER);
        shooter2.setMode(DcMotor.RunMode.RUN_WITHOUT_ENCODER);
        shooter1.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.FLOAT);
        shooter2.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.FLOAT);
        shooter1.setDirection(DcMotor.Direction.REVERSE);
        shooter2.setDirection(DcMotor.Direction.REVERSE);   // 镜像安装，飞轮同向

        // Intake + Transit
        intakeMotor  = hardwareMap.get(DcMotorEx.class, "intake");
        transitMotor = hardwareMap.get(DcMotorEx.class, "transit");
        intakeMotor.setMode(DcMotor.RunMode.RUN_WITHOUT_ENCODER);
        transitMotor.setMode(DcMotor.RunMode.RUN_WITHOUT_ENCODER);
        intakeMotor.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.BRAKE);
        transitMotor.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.BRAKE);
        // 若吸取方向反了，把对应电机改 REVERSE
        intakeMotor.setDirection(DcMotor.Direction.REVERSE);
        transitMotor.setDirection(DcMotor.Direction.FORWARD);

        // 云台
        t1 = hardwareMap.get(Servo.class, "t1");
        t2 = hardwareMap.get(Servo.class, "t2");
        gimbalPos = GIMBAL_INIT;
        t1.setPosition(gimbalPos);
        t2.setPosition(gimbalPos);

        // 铲子
        c1 = hardwareMap.get(Servo.class, "c1");
        c2 = hardwareMap.get(Servo.class, "c2");
        c1.setPosition(SHOVEL_INIT);
        c2.setPosition(SHOVEL_INIT);

        // Blocker
        blocker = hardwareMap.get(Servo.class, "blocker");
        blocker.setPosition(BLOCKER_CLOSED);

        // IMU
        imu = hardwareMap.get(IMU.class, "imu");
        RevHubOrientationOnRobot orientation = new RevHubOrientationOnRobot(
                RevHubOrientationOnRobot.LogoFacingDirection.RIGHT,
                RevHubOrientationOnRobot.UsbFacingDirection.BACKWARD);
        imu.initialize(new IMU.Parameters(orientation));
        imu.resetYaw();

        telemetry.addLine("初始化完成");
        telemetry.addLine("左摇杆移动 / 右摇杆旋转 / START 重置无头");
        telemetry.addLine("↑/↓ RPM / ←/→ 云台 / RB 吸球 / RT 发射");
        telemetry.update();
    }

    @Override
    public void start() {
        imu.resetYaw();
        lastTime = getRuntime();
        lastError = 0;
    }

    /* ==================== 主循环 ==================== */
    @Override
    public void loop() {
        double now = getRuntime();
        double dt = now - lastTime;
        if (dt < 1e-4) dt = 1e-4;
        lastTime = now;

        // ============ 1. 底盘 ============
        double drive  = deadzone(-gamepad1.left_stick_y);
        double strafe = deadzone( gamepad1.left_stick_x);
        double turn   = deadzone( gamepad1.right_stick_x);

        double yaw = imu.getRobotYawPitchRollAngles().getYaw(AngleUnit.RADIANS);
        double cos = Math.cos(yaw);
        double sin = Math.sin(yaw);

        double strafeRobot =  strafe * cos + drive * sin;
        double driveRobot  = -strafe * sin + drive * cos;

        double fl = driveRobot + strafeRobot + turn;
        double fr = driveRobot - strafeRobot - turn;
        double bl = driveRobot - strafeRobot + turn;
        double br = driveRobot + strafeRobot - turn;

        double max = Math.max(Math.max(Math.abs(fl), Math.abs(fr)),
                              Math.max(Math.abs(bl), Math.abs(br)));
        if (max > 1.0) { fl /= max; fr /= max; bl /= max; br /= max; }

        lf.setPower(fl);
        lb.setPower(bl);
        rf.setPower(fr);
        rb.setPower(br);

        // ============ 2. Shooter（P + F）============
        double rawRPM = shooter1.getVelocity() * 60.0 / TICKS_PER_REV;
        filteredRPM += FILTER_ALPHA * (rawRPM - filteredRPM);

        double error = targetRPM - filteredRPM;
        lastError = error;

        double shooterPower = clamp(kF * targetRPM + kP * error, MIN_POWER, MAX_POWER);
        shooter1.setPower(-shooterPower);
        shooter2.setPower(shooterPower);

        // ============ 3. ↑/↓ 调 RPM ============
        boolean up   = gamepad1.dpad_up;
        boolean down = gamepad1.dpad_down;
        if (up && !prevUp)     targetRPM = clamp(targetRPM + RPM_STEP, MIN_RPM, MAX_RPM);
        if (down && !prevDown) targetRPM = clamp(targetRPM - RPM_STEP, MIN_RPM, MAX_RPM);
        prevUp = up; prevDown = down;

        // ============ 4. ←/→ 调云台（t1/t2 同向）============
        boolean left  = gamepad1.dpad_left;
        boolean right = gamepad1.dpad_right;
        if (left && !prevLeft) {
            gimbalPos = clamp(gimbalPos + GIMBAL_STEP, GIMBAL_MIN, GIMBAL_MAX);
            t1.setPosition(gimbalPos);
            t2.setPosition(gimbalPos);
        }
        if (right && !prevRight) {
            gimbalPos = clamp(gimbalPos - GIMBAL_STEP, GIMBAL_MIN, GIMBAL_MAX);
            t1.setPosition(gimbalPos);
            t2.setPosition(gimbalPos);
        }
        prevLeft = left; prevRight = right;

        // ============ 5. 吸取 / 发射 ============
        //   优先级：RT（发射） > RB（吸球）
        //   RT 按下：挡板立刻打开，等 FEED_DELAY_S 秒后传送轮再启动
        //   RB 按下：挡板关闭 + 电机 1.0
        //   都不按：挡板关闭 + 电机停
        boolean rBumper  = gamepad1.right_bumper;
        double  rTrigger = gamepad1.right_trigger;
        boolean firing   = rTrigger > TRIGGER_DEADZONE;

        double transferPower = 0;
        double blockerPos    = BLOCKER_CLOSED;

        if (firing) {
            if (fireStartTime < 0) fireStartTime = now;          // 记录按下瞬间
            blockerPos = BLOCKER_OPEN;                            // ① 挡板立刻打开
            boolean delayOver = (now - fireStartTime) >= FEED_DELAY_S;
            transferPower = delayOver ? TRANSFER_POWER : 0;       // ② 等 0.1 s 后再送球
        } else {
            fireStartTime = -1;                                   // 松开复位，下次重新计时
            if (rBumper) {
                transferPower = TRANSFER_POWER;
                blockerPos    = BLOCKER_CLOSED;
            }
        }

        intakeMotor.setPower(transferPower);
        transitMotor.setPower(transferPower);
        blocker.setPosition(blockerPos);

        // ============ 6. START 重置无头 ============
        boolean startBtn = gamepad1.start;
        if (startBtn && !prevStart) {
            imu.resetYaw();
        }
        prevStart = startBtn;

        // ============ 7. 遥测 ============
        telemetry.addData("IMU Yaw (°)", "%.1f",
                imu.getRobotYawPitchRollAngles().getYaw(AngleUnit.DEGREES));
        telemetry.addData("摇杆 drive/strafe/turn", "%.2f / %.2f / %.2f",
                drive, strafe, turn);
        telemetry.addData("LF / LB / RF / RB", "%.2f / %.2f / %.2f / %.2f",
                fl, bl, fr, br);

        telemetry.addData("目标RPM", "%.0f", targetRPM);
        telemetry.addData("实际RPM", "%.0f", filteredRPM);
        telemetry.addData("误差RPM", "%.0f", error);
        telemetry.addData("功率", "%.3f", shooterPower);
        telemetry.addData("滤波α", "%.2f", FILTER_ALPHA);
        telemetry.addData("原始RPM", "%.0f", rawRPM);

        telemetry.addData("Shooter 目标/实际", "%.0f / %.0f RPM", targetRPM, filteredRPM);
        telemetry.addData("Shooter 误差", "%.0f RPM", error);
        telemetry.addData("Shooter 功率", "%.3f", shooterPower);

        telemetry.addData("云台 t1/t2", "%.2f / %.2f", t1.getPosition(), t2.getPosition());
        telemetry.addData("铲子 c1/c2", "%.2f / %.2f", c1.getPosition(), c2.getPosition());

        telemetry.addData("RB / RT", "%s / %.2f",
                rBumper ? "按住" : "松开", rTrigger);
        telemetry.addData("Blocker", "%.2f", blocker.getPosition());
        telemetry.addData("Intake/Transit 功率", "%.2f", transferPower);
        telemetry.update();
    }

    /* ==================== 工具 ==================== */
    private static double deadzone(double v) {
        return Math.abs(v) < STICK_DEADZONE ? 0.0 : v;
    }

    private static double clamp(double v, double lo, double hi) {
        return Math.max(lo, Math.min(hi, v));
    }
}