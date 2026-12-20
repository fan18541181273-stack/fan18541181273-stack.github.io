package org.firstinspires.ftc.teamcode.teleop;

import com.acmerobotics.dashboard.FtcDashboard;
import com.acmerobotics.dashboard.telemetry.MultipleTelemetry;
import com.qualcomm.robotcore.eventloop.opmode.OpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;
import com.qualcomm.robotcore.hardware.Servo;

import org.firstinspires.ftc.teamcode.Robot;
import org.firstinspires.ftc.teamcode.common.Edge;

/**
 * 无头底盘 + 双 Shooter + Intake/Transit + 云台 + 铲子 + Blocker + 自瞄
 *
 * 手动逻辑已拆到 subsystems；本类只负责读手柄、调用子系统、显示遥测。
 * 所有舵机在 START 后才到位（init 阶段不动，避免干扰 Pinpoint）。
 */
@TeleOp
public class gogogo extends OpMode {

    private static final double TRIGGER_DEADZONE = 0.01;
    private static final double RUMBLE_STRENGTH = 1.0;
    private static final int RUMBLE_DURATION_MS = 100;

    // goBILDA RGB Indicator Light (servo PWM). Red 0.277, green 0.500 per its color chart.
    private static final double LED_RED = 0.277;
    private static final double LED_GREEN = 0.500;

    private Robot bot;
    private Servo led;
    private double ledCommand = -1.0;

    private final Edge startEdge = new Edge();
    private final Edge shareEdge = new Edge();
    private final Edge upEdge = new Edge();
    private final Edge downEdge = new Edge();
    private final Edge leftEdge = new Edge();
    private final Edge rightEdge = new Edge();
    private final Edge yEdge = new Edge();
    private final Edge xEdge = new Edge();
    private final Edge g2YEdge = new Edge();
    private final Edge g2XEdge = new Edge();
    private final Edge g2UpEdge = new Edge();
    private final Edge g2DownEdge = new Edge();
    private final Edge g2LbEdge = new Edge();
    private final Edge g2RbEdge = new Edge();

    @Override
    public void init() {
        telemetry = new MultipleTelemetry(telemetry, FtcDashboard.getInstance().getTelemetry());

        bot = new Robot(hardwareMap);
        bot.intake.setFirePower(0.75);   // manual (RT) firing channel power
        try {
            led = hardwareMap.get(Servo.class, "led");
        } catch (Exception e) {
            led = null;
        }

        telemetry.addLine("初始化完成（舵机未上电）");
        telemetry.addLine("按下 START 后：");
        telemetry.addLine("  云台 → 0.5 / 铲子 → 0.08 / Blocker → 0.5");
        telemetry.addLine("  同时启动自瞄");
        telemetry.addLine(bot.pinpoint.isReady() ? "Pinpoint: 已启用" : "Pinpoint: 未找到");
        telemetry.update();
    }

    @Override
    public void start() {
        bot.start();
    }

    @Override
    public void loop() {
        double now = getRuntime();

        // 0. Pinpoint + Shooter 速度环
        bot.updateSensorsAndShooter();

        // 1. 底盘（场地坐标系）
        bot.drive.driveFieldCentric(
                -gamepad1.left_stick_y,
                gamepad1.left_stick_x,
                gamepad1.right_stick_x);

        // 2. ↑/↓ RPM
        if (upEdge.rose(gamepad1.dpad_up)) bot.shooter.adjustRpm(+bot.shooter.getRpmStep());
        if (downEdge.rose(gamepad1.dpad_down)) bot.shooter.adjustRpm(-bot.shooter.getRpmStep());

        // 3. 三角（Y）：切换自瞄/锁定
        if (yEdge.rose(gamepad1.y)) bot.gimbal.toggleAim();

        // 4. 方块（X）：铲子模式 A/B 切换
        if (xEdge.rose(gamepad1.x)) bot.shovel.toggleMode();

        // 5. ←/→：微调铲子
        if (leftEdge.rose(gamepad1.dpad_left)) bot.shovel.step(-bot.shovel.getStep());
        if (rightEdge.rose(gamepad1.dpad_right)) bot.shovel.step(+bot.shovel.getStep());

        // 6. 副操作手校准（按键边沿每帧都要更新，位置有效时才生效）
        boolean g2Y = g2YEdge.rose(gamepad2.y);
        boolean g2X = g2XEdge.rose(gamepad2.x);
        boolean g2Up = g2UpEdge.rose(gamepad2.dpad_up);
        boolean g2Down = g2DownEdge.rose(gamepad2.dpad_down);
        if (g2LbEdge.rose(gamepad2.left_bumper)) bot.shooter.adjustRpm(-bot.shooter.getRpmStep());
        if (g2RbEdge.rose(gamepad2.right_bumper)) bot.shooter.adjustRpm(+bot.shooter.getRpmStep());
        if (bot.pinpoint.isPoseValid()) {
            double pinY = bot.pinpoint.getY();
            if (pinY >= bot.gimbal.getAimSwitchY()) {
                if (g2Y) bot.gimbal.addOffsetRight(+1.0);
                if (g2X) bot.gimbal.addOffsetRight(-1.0);
            } else {
                if (g2Up) bot.gimbal.addOffsetLeft(-1.0);
                if (g2Down) bot.gimbal.addOffsetLeft(+1.0);
            }
        }

        // 7. 自瞄云台
        bot.gimbal.update(
                bot.pinpoint.getX(),
                bot.pinpoint.getY(),
                bot.pinpoint.getHeadingDeg(),
                bot.pinpoint.isPoseValid());
        updateLed();

        // 8. 吸取 / 停止 / 反转 / 发射（含堵转保护和球满判断）
        double rt = gamepad1.right_trigger;
        double lt = gamepad1.left_trigger;
        // 云台在 360° 回旋期间不允许发射，避免旋转中把球打飞
        boolean gimbalWrap = bot.gimbal.isWrapRotating();
        boolean firing = rt > TRIGGER_DEADZONE && !gimbalWrap;
        bot.intake.update(now, firing, gamepad1.left_bumper, lt, gamepad1.right_bumper);

        // 9. START：重置底盘无头方向；SHARE：把 Pinpoint 重置到 (84, 14, 90°)
        if (startEdge.rose(gamepad1.start)) bot.drive.resetYaw();
        if (shareEdge.rose(gamepad1.share)) bot.pinpoint.setPose(84.0, 14.0, 90.0);

        // 10. 四球全满：震动提醒
        if (bot.intake.isAllFourBalls()) {
            gamepad1.rumble(RUMBLE_STRENGTH, RUMBLE_STRENGTH, RUMBLE_DURATION_MS);
        }

        // 11. 遥测
        telemetry.addData("Pinpoint", bot.pinpoint.isReady() ? bot.pinpoint.getStatus() : "未配置");
        telemetry.addData("X/Y/Heading", "%.2f / %.2f / %.1f°",
                bot.pinpoint.getX(), bot.pinpoint.getY(), bot.pinpoint.getHeadingDeg());

        // 每项单独一个数值，Dashboard 的 Graph 才能逐个勾选/画曲线。
        telemetry.addData("Shooter 目标RPM", bot.shooter.getTargetRpm());
        telemetry.addData("Shooter 实际RPM", bot.shooter.getFilteredRpm());
        telemetry.addData("Shooter 原始RPM", bot.shooter.getRawRpm());
        telemetry.addData("Shooter 误差RPM", bot.shooter.getErrorRpm());
        telemetry.addData("Shooter 功率", bot.shooter.getPower());
        telemetry.addData("Shooter 前馈", bot.shooter.getFeedForward());
        telemetry.addData("Shooter 反馈", bot.shooter.getFeedback());
        telemetry.addData("Shooter 电压V", bot.shooter.getBusVoltage());
        telemetry.addData("Shooter 原始电压V", bot.shooter.getRawBusVoltage());
        telemetry.addData("Shooter 补偿系数", bot.shooter.getVoltageScale());
        telemetry.addData("Shooter 有效kS", bot.shooter.getEffectiveKS());
        telemetry.addData("Shooter 有效kV", bot.shooter.getEffectiveKV());
        telemetry.addData("Shooter 有效kP", bot.shooter.getEffectiveKP());
        telemetry.addData("Shooter 到速", bot.shooter.isReady() ? "是" : "否");
        telemetry.addData("Shooter 电压源", bot.shooter.getVoltageSensorName());

        telemetry.addData("自瞄", bot.gimbal.isAiming() ? "ON" : "锁定车头");
        telemetry.addData("云台 t1/t2", "%.4f / %.4f",
                bot.gimbal.getServo1Pos(), bot.gimbal.getServo2Pos());
        telemetry.addData("自瞄目标", "(%.0f, %.0f)",
                bot.gimbal.getTargetX(), bot.gimbal.getTargetY());
        telemetry.addData("目标相对车头", "%.1f°", bot.gimbal.getTargetRelativeDeg());
        telemetry.addData("云台偏移", "%.1f° (限 ±%.0f°)",
                bot.gimbal.getGimbalOffsetDeg(), bot.gimbal.getMaxOffsetDeg());
        telemetry.addData("发射口朝向", "%.1f°", bot.gimbal.getLauncherFacingDeg());
        telemetry.addData("目标可达", bot.gimbal.isTargetReachable() ? "是" : "否");
        telemetry.addData("云台实际/指令", "%.3f / %.3f",
                bot.gimbal.getActualPos(), bot.gimbal.getPos());
        telemetry.addData("电位器", "%.3f V", bot.gimbal.getPotVoltage());
        telemetry.addData("回旋保护", bot.gimbal.isWrapRotating() ? "是（禁止发射）" : "否");
        telemetry.addData("LED", led == null ? "未配置"
                : (ledCommand == LED_RED ? "红（云台死区）" : "绿"));

        telemetry.addData("★ 铲子模式", bot.shovel.isModeB() ? "B (0.88)" : "A (0.08)");
        telemetry.addData("★ 铲子位置", "%.2f (±%.2f/次)",
                bot.shovel.getPos(), bot.shovel.getStep());
        telemetry.addData("   c1/c2", "%.2f / %.2f",
                bot.shovel.getServo1Pos(), bot.shovel.getServo2Pos());

        telemetry.addData("校准 右/左", "%.0f° / %.0f°",
                bot.gimbal.getOffsetRight(), bot.gimbal.getOffsetLeft());
        telemetry.addData("当前半场", bot.pinpoint.getY() >= bot.gimbal.getAimSwitchY() ? "右" : "左");

        telemetry.addData("传感器 0/1/2/3 (有球)", "%b/%b/%b/%b",
                bot.intake.hasBall(0), bot.intake.hasBall(1),
                bot.intake.hasBall(2), bot.intake.hasBall(3));
        telemetry.addData("0+1 有球", bot.intake.isBallFull());
        telemetry.addData("4球全满 (震动)", bot.intake.isAllFourBalls());

        telemetry.addData("RT / LT", "%.2f / %.2f", rt, lt);
        telemetry.addData("RB (吸球) / LB (停)",
                (gamepad1.right_bumper ? "按住" : "松开") + " / " + (gamepad1.left_bumper ? "按住" : "松开"));
        telemetry.addData("Blocker", "%.2f", bot.intake.getBlockerServoPos());
        telemetry.addData("Intake/Transit", "%.2f / %.2f",
                bot.intake.getIntakePower(), bot.intake.getTransitPower());
        telemetry.addData("Transit 堵转", bot.intake.isTransitStalled() ? "是" : "否");
        telemetry.addData("Transit 电流 (A)", "%.2f", bot.intake.getTransitCurrentAmps());

        telemetry.update();
    }

    /** goBILDA RGB indicator: red while the auto-aim target is outside the gimbal's reachable arc. */
    private void updateLed() {
        if (led == null) return;
        boolean deadZone = bot.gimbal.isWrapRotating()
                || (bot.gimbal.isAiming()
                    && bot.pinpoint.isPoseValid()
                    && !bot.gimbal.isTargetReachable());
        double command = deadZone ? LED_RED : LED_GREEN;
        if (command != ledCommand) {
            led.setPosition(command);
            ledCommand = command;
        }
    }
}
