package org.firstinspires.ftc.teamcode.TeleOp;

import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;
import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorEx;
import com.qualcomm.robotcore.hardware.DcMotorSimple;
import com.qualcomm.robotcore.util.Range;

/**
 * 从 realBlue.java 抽出的飞轮 / 送球部分：
 *   00 口 shooterLeft   ┐ 飞轮（setVelocity 速度环，直接给 RPM）
 *   01 口 shooterRight  ┘
 *   03 口 intakeMotor    送球
 *
 * 上电即进 shooter 模式：3 个电机全部启动。
 * gamepad1 上键 / 下键：目标转速 ±50 RPM
 * gamepad1 RB：退出 / 进入 shooter 模式
 */
@TeleOp(name = "飞轮测试", group = "Main")
public class realBlueShooter extends LinearOpMode {

    // --- 硬件声明 ---
    private DcMotorEx shooterLeft;
    private DcMotorEx shooterRight;
    private DcMotor intakeMotor;

    // 参数（沿用原程序 28 ticks/rev 的口径）
    private final double TICKS_PER_REV = 28.0;
    public static double kP = 10.0, kI = 3.0, kD = 0.0, kF = 0.0;

    private double targetRPM = 3000.0, currentRPM = 0.0;
    private double targetTicks = 0;

    private boolean isShooterMode = false;
    private boolean lastRB, lastdu1, lastdd1;

    @Override
    public void runOpMode() {
        shooterLeft = hardwareMap.get(DcMotorEx.class, "00");
        shooterRight = hardwareMap.get(DcMotorEx.class, "01");
        intakeMotor = hardwareMap.get(DcMotor.class, "03");

        shooterLeft.setDirection(DcMotorSimple.Direction.FORWARD);
        shooterRight.setDirection(DcMotorSimple.Direction.FORWARD);
        intakeMotor.setDirection(DcMotorSimple.Direction.FORWARD);

        // 速度环必须开 encoder 模式，setVelocity 才生效
        shooterLeft.setMode(DcMotor.RunMode.RUN_USING_ENCODER);
        shooterRight.setMode(DcMotor.RunMode.RUN_USING_ENCODER);
        shooterLeft.setVelocityPIDFCoefficients(kP, kI, kD, kF);
        shooterRight.setVelocityPIDFCoefficients(kP, kI, kD, kF);

        waitForStart();  // 一开始 3 个电机就转

        while (opModeIsActive()) {
            currentRPM = (shooterLeft.getVelocity() * 60.0) / TICKS_PER_REV;

            handleModeSwitching();
            handleShooterPID();

            telemetry.addData("模式(RB)", isShooterMode ? "SHOOTER ON" : "OFF");
            telemetry.addData("发射转速", "%.0f/%.0f", currentRPM, targetRPM);
            telemetry.addData("目标ticks/s", "%.0f", targetTicks);
            telemetry.addData("送球电机03", "%.2f", intakeMotor.getPower());
            telemetry.addData("手柄", "RB:%b  ▲:%b  ▼:%b", gamepad1.right_bumper, gamepad1.dpad_up, gamepad1.dpad_down);
            telemetry.update();
        }

        shooterLeft.setPower(0);
        shooterRight.setPower(0);
        intakeMotor.setPower(0);
    }

    private void handleModeSwitching() {
        if (gamepad1.right_bumper && !lastRB) {
            if (!isShooterMode) enterShooterMode();
            else exitShooterMode();
        }
        lastRB = gamepad1.right_bumper;
    }

    private void handleShooterPID() {
        if (gamepad1.dpad_up && !lastdu1) targetRPM = Range.clip(targetRPM + 50, 0, 6000);
        if (gamepad1.dpad_down && !lastdd1) targetRPM = Range.clip(targetRPM - 50, 0, 6000);
        lastdu1 = gamepad1.dpad_up;
        lastdd1 = gamepad1.dpad_down;

        if (isShooterMode && targetRPM > 10) {
            targetTicks = targetRPM * TICKS_PER_REV / 60.0;   // 转速 -> ticks/s，与 getVelocity 同一口径
            shooterLeft.setVelocity(targetTicks);
            shooterRight.setVelocity(targetTicks);
        } else {
            targetTicks = 0;
            shooterLeft.setPower(0);
            shooterRight.setPower(0);
        }
    }

    private void enterShooterMode() {
        isShooterMode = true;
        intakeMotor.setPower(1.0);
        gamepad1.rumble(120);
    }

    private void exitShooterMode() {
        isShooterMode = false;
        shooterLeft.setPower(0);
        shooterRight.setPower(0);
        intakeMotor.setPower(0);
        gamepad1.rumble(200);
    }
}
