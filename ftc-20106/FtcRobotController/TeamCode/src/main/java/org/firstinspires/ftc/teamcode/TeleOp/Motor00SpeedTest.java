package org.firstinspires.ftc.teamcode.TeleOp;

import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;
import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorEx;
import com.qualcomm.robotcore.hardware.DcMotorSimple;

/**
 * 00口电机 3000 RPM 闭环测试程序。
 *
 * 使用 FTC 电机控制器内置的速度 PIDF 环实时调节电机速度。
 * 现有 realBlue / realBlueShooter 程序使用 28 ticks/rev，
 * 因此：3000 RPM * 28 / 60 = 1400 ticks/s。
 *
 * 注意：按下 PLAY 后电机会自动启动并保持 3000 RPM，请先固定好机器人和飞轮。
 */
@TeleOp(name = "00电机3000RPM闭环", group = "Test")
public class Motor00SpeedTest extends LinearOpMode {

    private static final double TICKS_PER_REV = 28.0;
    private static final double TARGET_RPM = 3000.0;
    private static final double TARGET_TICKS_PER_SECOND =
            TARGET_RPM * TICKS_PER_REV / 60.0;

    // 沿用你第一份飞轮测试程序中的 FTC 内置速度环参数。
    public static double VELOCITY_KP = 10.0;
    public static double VELOCITY_KI = 3.0;
    public static double VELOCITY_KD = 0.0;
    public static double VELOCITY_KF = 0.0;

    private DcMotorEx motor00;

    @Override
    public void runOpMode() {
        // 硬件配置中的电机名称必须是 00。
        motor00 = hardwareMap.get(DcMotorEx.class, "00");
        motor00.setDirection(DcMotorSimple.Direction.FORWARD);

        // 速度闭环必须使用编码器运行模式。
        motor00.setMode(DcMotor.RunMode.RUN_USING_ENCODER);
        motor00.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.BRAKE);

        // 使用 REV Hub / FTC SDK 内置的速度 PIDF 环。
        motor00.setVelocityPIDFCoefficients(
                VELOCITY_KP,
                VELOCITY_KI,
                VELOCITY_KD,
                VELOCITY_KF
        );

        // 等待 PLAY 期间不让电机转动。
        motor00.setPower(0.0);
        telemetry.addLine("00电机 3000 RPM 闭环测试");
        telemetry.addLine("按 PLAY 后电机会自动启动，请固定好机器人");
        telemetry.addData("目标转速", "%.0f RPM", TARGET_RPM);
        telemetry.addData("目标速度", "%.1f ticks/s", TARGET_TICKS_PER_SECOND);
        telemetry.addData("PIDF", "P %.2f  I %.2f  D %.2f  F %.2f",
                VELOCITY_KP, VELOCITY_KI, VELOCITY_KD, VELOCITY_KF);
        telemetry.update();

        waitForStart();

        if (isStopRequested()) {
            motor00.setPower(0.0);
            return;
        }

        while (opModeIsActive()) {
            // 将目标速度交给 FTC 内置速度 PIDF 环实时调节。
            motor00.setVelocity(TARGET_TICKS_PER_SECOND);

            // getVelocity() 的单位是 encoder ticks/second。
            double ticksPerSecond = motor00.getVelocity();
            double rpm = ticksPerSecond * 60.0 / TICKS_PER_REV;
            double rpmError = TARGET_RPM - rpm;

            telemetry.addData("电机", "00");
            telemetry.addData("目标转速", "%.1f RPM", TARGET_RPM);
            telemetry.addData("实际转速", "%.1f RPM", rpm);
            telemetry.addData("转速误差", "%.1f RPM", rpmError);
            telemetry.addData("实际速度", "%.1f ticks/s", ticksPerSecond);
            telemetry.addData("目标速度", "%.1f ticks/s", TARGET_TICKS_PER_SECOND);
            telemetry.addData("编码器位置", "%d ticks", motor00.getCurrentPosition());
            telemetry.addData("当前功率", "%.3f", motor00.getPower());
            telemetry.addData("运行模式", motor00.getMode());
            telemetry.update();

            sleep(50);
        }

        // 退出 OpMode 时确保电机停止。
        motor00.setVelocity(0.0);
        motor00.setPower(0.0);
    }
}
