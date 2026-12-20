package org.firstinspires.ftc.teamcode;

import com.qualcomm.hardware.rev.RevHubOrientationOnRobot;
import com.qualcomm.hardware.gobilda.GoBildaPinpointDriver;
import com.qualcomm.robotcore.eventloop.opmode.OpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;
import com.acmerobotics.dashboard.FtcDashboard;
import com.acmerobotics.dashboard.config.Config;
import com.acmerobotics.dashboard.telemetry.MultipleTelemetry;
import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorEx;
import com.qualcomm.robotcore.hardware.DigitalChannel;
import com.qualcomm.robotcore.hardware.IMU;
import com.qualcomm.robotcore.hardware.Servo;

import org.firstinspires.ftc.robotcore.external.navigation.AngleUnit;
import org.firstinspires.ftc.robotcore.external.navigation.CurrentUnit;
import org.firstinspires.ftc.robotcore.external.navigation.DistanceUnit;
import org.firstinspires.ftc.robotcore.external.navigation.Pose2D;

/**
 * 无头底盘 + 双 Shooter + Intake/Transit + 云台 + 铲子 + Blocker + 自瞄
 *
 * ★ 本次改动：
 *   所有舵机 setPosition 从 init() 挪到 start()，
 *   避免初始化阶段舵机转动干扰 Pinpoint（上电后漂移大幅减小）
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

    private GoBildaPinpointDriver pinpoint;

    private DigitalChannel ballSensor0, ballSensor1, ballSensor2, ballSensor3;

    /* ==================== 参数 ==================== */
    private static final double STICK_DEADZONE   = 0.05;
    private static final double TRIGGER_DEADZONE = 0.01;

    // Shooter
    private static final double TICKS_PER_REV = 28.0;
    public static double RPM_INIT = 3425.0;
    private static final double RPM_STEP = 25.0;
    private static final double MIN_RPM  = 0.0;
    private static final double MAX_RPM  = 6000.0;

    public static double kP = 0.0019;
    public static double kF = 0.00017;
    /** 测速一阶低通系数（Dashboard 可调） */
    public static double FILTER_ALPHA = 0.4;
    private static final double MIN_POWER = -0.1;
    private static final double MAX_POWER = 1.0;

    // 云台
    private static final double GIMBAL_INIT  = 0.5;
    private static final double SERVO_DEG_TO_UNIT = 1.0 / 369.0;
    private static final double GIMBAL_MAX_OFFSET_DEG = 150.0;
    private static final double GIMBAL_MIN = GIMBAL_INIT - GIMBAL_MAX_OFFSET_DEG * SERVO_DEG_TO_UNIT;
    private static final double GIMBAL_MAX = GIMBAL_INIT + GIMBAL_MAX_OFFSET_DEG * SERVO_DEG_TO_UNIT;

    private static final double GIMBAL_SIGN = -1.0;
    private static final double GIMBAL_ARM_MID_DEG = 90.0;
    private static final double GIMBAL_ARM_TARGET_OFFSET = 180.0;

    private static final double LOCK_OFFSET_DEG = GIMBAL_ARM_TARGET_OFFSET - GIMBAL_ARM_MID_DEG;

    // 铲子
    private static final double SHOVEL_POS_A = 0.08;
    private static final double SHOVEL_POS_B = 0.88;
    private static final double SHOVEL_INIT  = SHOVEL_POS_A;
    private static final double SHOVEL_STEP  = 0.02;
    private static final double SHOVEL_MIN   = 0.0;
    private static final double SHOVEL_MAX   = 1.0;

    // Blocker
    public static double BLOCKER_CLOSED = 0.5;
    public static double BLOCKER_OPEN   = 0.3;
    /** 挡板打开后，等多少秒再送球 */
    public static double FEED_DELAY_S = 0.10;

    // 电机功率
    public static double TRANSFER_POWER      = 1.0;
    public static double FIRE_TRANSFER_POWER = 0.8;

    // 堵转保护（3A）
    private static final double STALL_CURRENT_AMPS = 3.0;
    private static final double STALL_CONFIRM_SEC  = 0.15;

    // 震动
    private static final double RUMBLE_STRENGTH    = 1.0;
    private static final int    RUMBLE_DURATION_MS = 100;

    // Pinpoint
    private static final String PINPOINT_NAME        = "od";
    private static final double PINPOINT_X_OFFSET_MM = 88.0;
    private static final double PINPOINT_Y_OFFSET_MM = -138.6;
    private static final double START_X_IN           = 136.5;
    private static final double START_Y_IN           = 42.4;
    private static final double START_HEADING_DEG    = 180.0;

    // 自瞄目标
    private static final double AIM_TARGET_X      = 84.0;
    private static final double AIM_TARGET_Y_LOW  = 58.0;
    private static final double AIM_TARGET_Y_HIGH = 96.0;
    private static final double AIM_SWITCH_Y      = 72.0;

    /* ==================== 状态 ==================== */
    private boolean prevStart = false;
    private boolean prevUp    = false;
    private boolean prevDown  = false;
    private boolean prevLeft  = false;
    private boolean prevRight = false;
    private boolean prevY     = false;
    private boolean prevX     = false;

    private boolean prevG2Y    = false;
    private boolean prevG2X    = false;
    private boolean prevG2Up   = false;
    private boolean prevG2Down = false;

    private double targetRPM   = RPM_INIT;
    private double filteredRPM = 0;
    /** RT 按下时刻；-1 表示没在发射 */
    private double fireStartTime = -1;
    private double lastError   = 0;
    private double lastTime    = 0;

    private double gimbalPos = GIMBAL_INIT;
    private double shovelPos = SHOVEL_INIT;

    private boolean shovelModeB = false;

    private boolean transitStalled = false;
    private double  transitStallStartTime = -1;

    private boolean aimMode = true;

    private double  aimTargetX = AIM_TARGET_X;
    private double  aimTargetY = AIM_TARGET_Y_LOW;
    private double  targetRelativeDeg = 0;
    private double  gimbalOffsetDeg   = 0;
    private double  launcherFacingDeg = 0;
    private boolean targetReachable   = false;

    private double aimOffsetRight = 0.0;
    private double aimOffsetLeft  = 0.0;

    private boolean pinpointReady = false;
    private boolean poseValid     = false;
    private double  pinX = 0, pinY = 0, pinHeadingDeg = 0;
    private boolean needSetStartPos = true;

    /* ==================== 初始化 ==================== */
    @Override
    public void init() {
        // 遥测同时发到 FTC Dashboard（Graph 需要）
        telemetry = new MultipleTelemetry(telemetry, FtcDashboard.getInstance().getTelemetry());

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

        shooter1 = hardwareMap.get(DcMotorEx.class, "shooter1");
        shooter2 = hardwareMap.get(DcMotorEx.class, "shooter2");
        shooter1.setMode(DcMotor.RunMode.RUN_WITHOUT_ENCODER);
        shooter2.setMode(DcMotor.RunMode.RUN_WITHOUT_ENCODER);
        shooter1.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.FLOAT);
        shooter2.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.FLOAT);
        shooter1.setDirection(DcMotor.Direction.REVERSE);
        shooter2.setDirection(DcMotor.Direction.REVERSE);

        intakeMotor  = hardwareMap.get(DcMotorEx.class, "intake");
        transitMotor = hardwareMap.get(DcMotorEx.class, "transit");
        intakeMotor.setMode(DcMotor.RunMode.RUN_WITHOUT_ENCODER);
        transitMotor.setMode(DcMotor.RunMode.RUN_WITHOUT_ENCODER);
        intakeMotor.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.BRAKE);
        transitMotor.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.BRAKE);
        intakeMotor.setDirection(DcMotor.Direction.REVERSE);
        transitMotor.setDirection(DcMotor.Direction.FORWARD);

        // ★ 只获取 Servo 对象，不调用 setPosition
        //   （init 阶段舵机不主动转动 → Pinpoint 不受干扰）
        t1 = hardwareMap.get(Servo.class, "t1");
        t2 = hardwareMap.get(Servo.class, "t2");
        c1 = hardwareMap.get(Servo.class, "c1");
        c2 = hardwareMap.get(Servo.class, "c2");
        blocker = hardwareMap.get(Servo.class, "blocker");

        ballSensor0 = hardwareMap.get(DigitalChannel.class, "0");
        ballSensor1 = hardwareMap.get(DigitalChannel.class, "1");
        ballSensor2 = hardwareMap.get(DigitalChannel.class, "2");
        ballSensor3 = hardwareMap.get(DigitalChannel.class, "3");
        ballSensor0.setMode(DigitalChannel.Mode.INPUT);
        ballSensor1.setMode(DigitalChannel.Mode.INPUT);
        ballSensor2.setMode(DigitalChannel.Mode.INPUT);
        ballSensor3.setMode(DigitalChannel.Mode.INPUT);

        imu = hardwareMap.get(IMU.class, "imu");
        RevHubOrientationOnRobot orientation = new RevHubOrientationOnRobot(
                RevHubOrientationOnRobot.LogoFacingDirection.RIGHT,
                RevHubOrientationOnRobot.UsbFacingDirection.BACKWARD);
        imu.initialize(new IMU.Parameters(orientation));
        imu.resetYaw();

        pinpointReady = false;
        needSetStartPos = true;
        try {
            pinpoint = hardwareMap.get(GoBildaPinpointDriver.class, PINPOINT_NAME);
            pinpoint.setOffsets(PINPOINT_X_OFFSET_MM, PINPOINT_Y_OFFSET_MM, DistanceUnit.MM);
            pinpoint.setEncoderDirections(
                    GoBildaPinpointDriver.EncoderDirection.REVERSED,
                    GoBildaPinpointDriver.EncoderDirection.REVERSED);
            pinpoint.resetPosAndIMU();
            pinpointReady = true;
        } catch (Exception e) {
            pinpointReady = false;
        }

        telemetry.addLine("初始化完成（舵机未上电）");
        telemetry.addLine("按下 START 后：");
        telemetry.addLine("  云台 → 0.5 / 铲子 → 0.08 / Blocker → 0.5");
        telemetry.addLine("  同时启动自瞄");
        telemetry.addLine(pinpointReady ? "Pinpoint: 已启用" : "Pinpoint: 未找到");
        telemetry.update();
    }

    @Override
    public void start() {
        imu.resetYaw();
        lastTime = getRuntime();
        lastError = 0;

        // ★ 现在才让所有舵机到位
        //   顺序：先云台 → 铲子 → blocker（避免同时启动瞬间电流冲击）
        gimbalPos = GIMBAL_INIT;
        t1.setPosition(gimbalPos);
        t2.setPosition(gimbalPos);

        shovelPos = SHOVEL_INIT;
        shovelModeB = false;
        applyShovel();

        blocker.setPosition(BLOCKER_CLOSED);
    }

    /* ==================== 主循环 ==================== */
    @Override
    public void loop() {
        double now = getRuntime();
        double dt = now - lastTime;
        if (dt < 1e-4) dt = 1e-4;
        lastTime = now;

        // ============ 0. Pinpoint ============
        String pinpointStatusStr = "N/A";
        if (pinpointReady) {
            pinpoint.update();
            GoBildaPinpointDriver.DeviceStatus status = pinpoint.getDeviceStatus();
            pinpointStatusStr = status.toString();

            if (needSetStartPos && status == GoBildaPinpointDriver.DeviceStatus.READY) {
                pinpoint.setPosition(new Pose2D(
                        DistanceUnit.INCH,
                        START_X_IN, START_Y_IN,
                        AngleUnit.DEGREES, START_HEADING_DEG));
                needSetStartPos = false;
                pinX = START_X_IN; pinY = START_Y_IN; pinHeadingDeg = START_HEADING_DEG;
            }

            poseValid = !needSetStartPos
                    && status == GoBildaPinpointDriver.DeviceStatus.READY;
            if (poseValid) {
                Pose2D pose = pinpoint.getPosition();
                pinX = pose.getX(DistanceUnit.INCH);
                pinY = pose.getY(DistanceUnit.INCH);
                pinHeadingDeg = pinpoint.getHeading(AngleUnit.DEGREES);

                aimTargetX = AIM_TARGET_X;
                aimTargetY = (pinY < AIM_SWITCH_Y) ? AIM_TARGET_Y_LOW : AIM_TARGET_Y_HIGH;
            }
        }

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

        // ============ 2. Shooter ============
        double rawRPM = shooter1.getVelocity() * 60.0 / TICKS_PER_REV;
        filteredRPM += FILTER_ALPHA * (rawRPM - filteredRPM);

        double error = targetRPM - filteredRPM;
        lastError = error;

        double shooterPower = clamp(kF * targetRPM + kP * error, MIN_POWER, MAX_POWER);
        shooter1.setPower(-shooterPower);
        shooter2.setPower(shooterPower);

        // ============ 3. ↑/↓ RPM ============
        boolean up   = gamepad1.dpad_up;
        boolean down = gamepad1.dpad_down;
        if (up && !prevUp)     targetRPM = clamp(targetRPM + RPM_STEP, MIN_RPM, MAX_RPM);
        if (down && !prevDown) targetRPM = clamp(targetRPM - RPM_STEP, MIN_RPM, MAX_RPM);
        prevUp = up; prevDown = down;

        // ============ 4. 三角（Y）：切换自瞄/锁定 ============
        boolean yBtn = gamepad1.y;
        if (yBtn && !prevY) {
            aimMode = !aimMode;
            if (!aimMode) {
                gimbalPos = GIMBAL_INIT + GIMBAL_SIGN * LOCK_OFFSET_DEG * SERVO_DEG_TO_UNIT;
                gimbalPos = clamp(gimbalPos, GIMBAL_MIN, GIMBAL_MAX);
                t1.setPosition(gimbalPos);
                t2.setPosition(gimbalPos);
            }
        }
        prevY = yBtn;

        // ============ 5. 方块（X）：铲子模式 A/B 切换 ============
        boolean xBtn = gamepad1.x;
        if (xBtn && !prevX) {
            shovelModeB = !shovelModeB;
            shovelPos = shovelModeB ? SHOVEL_POS_B : SHOVEL_POS_A;
            applyShovel();
        }
        prevX = xBtn;

        // ============ 6. ←/→：微调铲子 ============
        boolean left  = gamepad1.dpad_left;
        boolean right = gamepad1.dpad_right;
        if (left && !prevLeft) {
            shovelPos = clamp(shovelPos - SHOVEL_STEP, SHOVEL_MIN, SHOVEL_MAX);
            applyShovel();
        }
        if (right && !prevRight) {
            shovelPos = clamp(shovelPos + SHOVEL_STEP, SHOVEL_MIN, SHOVEL_MAX);
            applyShovel();
        }
        prevLeft = left; prevRight = right;

        // ============ 7. 副操作手校准 ============
        boolean g2Y    = gamepad2.y;
        boolean g2X    = gamepad2.x;
        boolean g2Up   = gamepad2.dpad_up;
        boolean g2Down = gamepad2.dpad_down;

        if (poseValid) {
            if (pinY >= AIM_SWITCH_Y) {
                if (g2Y && !prevG2Y) aimOffsetRight += 1.0;
                if (g2X && !prevG2X) aimOffsetRight -= 1.0;
            } else {
                if (g2Up && !prevG2Up)     aimOffsetLeft -= 1.0;
                if (g2Down && !prevG2Down) aimOffsetLeft += 1.0;
            }
        }
        prevG2Y    = g2Y;
        prevG2X    = g2X;
        prevG2Up   = g2Up;
        prevG2Down = g2Down;

        // ============ 8. 自瞄云台 ============
        if (aimMode && poseValid) {
            double dx = aimTargetX - pinX;
            double dy = aimTargetY - pinY;
            double targetFieldDeg = Math.toDegrees(Math.atan2(dy, dx));

            targetRelativeDeg = targetFieldDeg - pinHeadingDeg;
            while (targetRelativeDeg >  180) targetRelativeDeg -= 360;
            while (targetRelativeDeg < -180) targetRelativeDeg += 360;

            double activeOffset = (pinY >= AIM_SWITCH_Y) ? aimOffsetRight : aimOffsetLeft;
            double effectiveTargetDeg = targetRelativeDeg + activeOffset;

            double armTargetDeg = effectiveTargetDeg + GIMBAL_ARM_TARGET_OFFSET;
            while (armTargetDeg >  180) armTargetDeg -= 360;
            while (armTargetDeg < -180) armTargetDeg += 360;

            double offsetFromMid = armTargetDeg - GIMBAL_ARM_MID_DEG;
            while (offsetFromMid >  180) offsetFromMid -= 360;
            while (offsetFromMid < -180) offsetFromMid += 360;

            gimbalOffsetDeg = clamp(offsetFromMid, -GIMBAL_MAX_OFFSET_DEG, GIMBAL_MAX_OFFSET_DEG);
            targetReachable = Math.abs(offsetFromMid) <= GIMBAL_MAX_OFFSET_DEG;

            gimbalPos = GIMBAL_INIT + GIMBAL_SIGN * gimbalOffsetDeg * SERVO_DEG_TO_UNIT;
            gimbalPos = clamp(gimbalPos, GIMBAL_MIN, GIMBAL_MAX);

            launcherFacingDeg = armTargetDeg + 180.0;
            while (launcherFacingDeg >  180) launcherFacingDeg -= 360;
            while (launcherFacingDeg < -180) launcherFacingDeg += 360;

            t1.setPosition(gimbalPos);
            t2.setPosition(gimbalPos);
        }

        // ============ 9. 堵转保护 ============
        boolean rBumper = gamepad1.right_bumper;
        boolean lBumper = gamepad1.left_bumper;

        if (rBumper && !transitStalled) {
            double current = transitMotor.getCurrent(CurrentUnit.AMPS);
            if (current > STALL_CURRENT_AMPS) {
                if (transitStallStartTime < 0) {
                    transitStallStartTime = now;
                } else if (now - transitStallStartTime >= STALL_CONFIRM_SEC) {
                    transitStalled = true;
                }
            } else {
                transitStallStartTime = -1;
            }
        } else if (!rBumper) {
            transitStalled = false;
            transitStallStartTime = -1;
        }

        // ============ 10. 传感器（常开型，取反后 true = 有球）============
        boolean ball0 = !ballSensor0.getState();
        boolean ball1 = !ballSensor1.getState();
        boolean ball2 = !ballSensor2.getState();
        boolean ball3 = !ballSensor3.getState();
        boolean ballFull = ball0 && ball1;

        boolean allFourBalls = ball0 && ball1 && ball2 && ball3;
        if (allFourBalls) {
            gamepad1.rumble(RUMBLE_STRENGTH, RUMBLE_STRENGTH, RUMBLE_DURATION_MS);
        }

        // ============ 11. 吸取 / 停止 / 反转 / 发射 ============
        double  rt     = gamepad1.right_trigger;
        double  lt     = gamepad1.left_trigger;
        boolean firing = rt > TRIGGER_DEADZONE;

        double intakePower  = 0;
        double transitPower = 0;
        double blockerPos   = BLOCKER_CLOSED;

        if (firing) {
            if (fireStartTime < 0) fireStartTime = now;              // 记录按下瞬间
            blockerPos = BLOCKER_OPEN;                                // ① 挡板立刻打开
            boolean feedOn = (now - fireStartTime) >= FEED_DELAY_S;
            intakePower  = feedOn ? FIRE_TRANSFER_POWER : 0;          // ② 延时后送球
            transitPower = feedOn ? FIRE_TRANSFER_POWER : 0;
        } else if (lBumper) {
            fireStartTime = -1;
            intakePower  = 0;
            transitPower = 0;
            blockerPos   = BLOCKER_CLOSED;
        } else if (lt > TRIGGER_DEADZONE) {
            fireStartTime = -1;
            intakePower  = -lt * TRANSFER_POWER;
            transitPower = -lt * TRANSFER_POWER;
            blockerPos   = BLOCKER_CLOSED;
        } else if (rBumper) {
            fireStartTime = -1;
            intakePower = TRANSFER_POWER;
            if (transitStalled || ballFull) {
                transitPower = 0;
            } else {
                transitPower = TRANSFER_POWER;
            }
            blockerPos = BLOCKER_CLOSED;
        }

        intakeMotor.setPower(intakePower);
        transitMotor.setPower(transitPower);
        blocker.setPosition(blockerPos);

        // ============ 12. START ============
        boolean startBtn = gamepad1.start;
        if (startBtn && !prevStart) {
            imu.resetYaw();
        }
        prevStart = startBtn;

        // ============ 13. 遥测 ============
        telemetry.addData("Pinpoint", pinpointReady ? pinpointStatusStr : "未配置");
        telemetry.addData("X/Y/Heading", "%.2f / %.2f / %.1f°", pinX, pinY, pinHeadingDeg);

        telemetry.addData("目标RPM", "%.0f", targetRPM);
        telemetry.addData("实际RPM", "%.0f", filteredRPM);
        telemetry.addData("原始RPM", "%.0f", rawRPM);
        telemetry.addData("误差RPM", "%.0f", error);
        telemetry.addData("功率", "%.3f", shooterPower);
        telemetry.addData("滤波α", "%.2f", FILTER_ALPHA);

        telemetry.addData("Shooter 目标/实际", "%.0f / %.0f RPM", targetRPM, filteredRPM);

        telemetry.addData("自瞄", aimMode ? "ON" : "锁定车头");
        telemetry.addData("云台 t1/t2", "%.4f / %.4f", t1.getPosition(), t2.getPosition());
        telemetry.addData("自瞄目标", "(%.0f, %.0f)", aimTargetX, aimTargetY);
        telemetry.addData("目标相对车头", "%.1f°", targetRelativeDeg);
        telemetry.addData("云台偏移", "%.1f° (限 ±%.0f°)", gimbalOffsetDeg, GIMBAL_MAX_OFFSET_DEG);
        telemetry.addData("发射口朝向", "%.1f°", launcherFacingDeg);
        telemetry.addData("目标可达", targetReachable ? "是" : "否");

        telemetry.addData("★ 铲子模式", shovelModeB ? "B (0.88)" : "A (0.08)");
        telemetry.addData("★ 铲子位置", "%.2f (±%.2f/次)", shovelPos, SHOVEL_STEP);
        telemetry.addData("   c1/c2", "%.2f / %.2f", c1.getPosition(), c2.getPosition());

        telemetry.addData("校准 右/左", "%.0f° / %.0f°", aimOffsetRight, aimOffsetLeft);
        telemetry.addData("当前半场", pinY >= AIM_SWITCH_Y ? "右" : "左");

        telemetry.addData("传感器 0/1/2/3 (有球)", "%b/%b/%b/%b", ball0, ball1, ball2, ball3);
        telemetry.addData("0+1 有球", ballFull);
        telemetry.addData("4球全满 (震动)", allFourBalls);

        telemetry.addData("RT / LT", "%.2f / %.2f", rt, lt);
        telemetry.addData("RB (吸球) / LB (停)", (rBumper ? "按住" : "松开") + " / " + (lBumper ? "按住" : "松开"));
        telemetry.addData("Blocker", "%.2f", blocker.getPosition());
        telemetry.addData("Intake/Transit", "%.2f / %.2f", intakePower, transitPower);
        telemetry.addData("Transit 堵转", transitStalled ? "是" : "否");
        telemetry.addData("Transit 电流 (A)", "%.2f", transitMotor.getCurrent(CurrentUnit.AMPS));

        telemetry.update();
    }

    /* ==================== 工具 ==================== */
    private void applyShovel() {
        c1.setPosition(shovelPos);
        c2.setPosition(1 - shovelPos);
    }

    private static double deadzone(double v) {
        return Math.abs(v) < STICK_DEADZONE ? 0.0 : v;
    }

    private static double clamp(double v, double lo, double hi) {
        return Math.max(lo, Math.min(hi, v));
    }
}