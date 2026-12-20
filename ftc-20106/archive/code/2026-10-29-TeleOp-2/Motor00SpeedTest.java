package org.firstinspires.ftc.teamcode.TeleOp;

import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;
import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorEx;
import com.qualcomm.robotcore.hardware.DcMotorSimple;

/**
 * 00口电机实时测速测试程序。
 *
 * 功能：
 * 1. 初始化配置名为 "00" 的 DcMotorEx 电机；
 * 2. 使用编码器读取实时速度；
 * 3. 在 Driver Station 屏幕显示 ticks/s、RPM、编码器位置和功率。
 *
 * 注意：本程序不会主动启动电机，电机功率保持为 0，适合先确认测速和硬件配置。
 * 现有 realBlue 程序使用 28 ticks/rev，因此这里沿用同一换算口径。
 */
@TeleOp(name = "00电机实时测速", group = "Test")
public class Motor00SpeedTest extends LinearOpMode {

    // 根据现有 realBlue / realBlueShooter 程序，00电机使用 28 ticks/rev。
    private static final double TICKS_PER_REV = 28.0;

    private DcMotorEx motor00;

    @Override
    public void runOpMode() {
        // 硬件映射：机器人配置中的电机名称必须是 00。
        motor00 = hardwareMap.get(DcMotorEx.class, "00");

        // 沿用现有 realBlue 中 00口电机的方向设置。
        motor00.setDirection(DcMotorSimple.Direction.FORWARD);


        // 速度读取需要编码器运行模式。
        // 这里不使用 STOP_AND_RESET_ENCODER，避免测试程序清除原有编码器位置。
        motor00.setMode(DcMotor.RunMode.RUN_USING_ENCODER);
        motor00.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.BRAKE);

        // 安全起见：程序开始前不主动转动电机。
        motor00.setPower(0.0);

        telemetry.addLine("00电机测速程序已初始化");
        telemetry.addLine("电机不会自动启动");
        telemetry.addData("配置名称", "00");
        telemetry.addData("ticks/rev", "%.1f", TICKS_PER_REV);
        telemetry.addLine("按 PLAY 开始读取速度");
        telemetry.update();

        waitForStart();

        while (opModeIsActive()) {
            // DcMotorEx.getVelocity() 的单位是 encoder ticks/second。
            double ticksPerSecond = motor00.getVelocity();
            double rpm = ticksPerSecond * 60.0 / TICKS_PER_REV;

            telemetry.addData("电机", "00");
            telemetry.addData("实时速度", "%.1f ticks/s", ticksPerSecond);
            telemetry.addData("实时转速", "%.1f RPM", rpm);
            telemetry.addData("编码器位置", "%d ticks", motor00.getCurrentPosition());
            telemetry.addData("当前功率", "%.2f", motor00.getPower());
            telemetry.addData("运行模式", motor00.getMode());
            telemetry.update();

            // 限制刷新频率，避免无意义地占满循环。
            sleep(50);
        }

        // 退出 OpMode 时确保电机停止。
        motor00.setPower(0.0);
    }
}
