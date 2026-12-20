package org.firstinspires.ftc.teamcode.TeleOp;

import com.qualcomm.hardware.gobilda.GoBildaPinpointDriver;
import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;
import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorEx;
import com.qualcomm.robotcore.hardware.DcMotorSimple;
import com.qualcomm.robotcore.hardware.DigitalChannel;
import com.qualcomm.robotcore.hardware.Servo;
import com.qualcomm.robotcore.util.ElapsedTime;
import com.qualcomm.robotcore.util.Range;

import org.firstinspires.ftc.robotcore.external.navigation.AngleUnit;
import org.firstinspires.ftc.robotcore.external.navigation.DistanceUnit;
import org.firstinspires.ftc.robotcore.external.navigation.Pose2D;

import java.util.Arrays;
import java.util.Comparator;

@TeleOp(name = "真蓝", group = "Main")
public class realBlue extends LinearOpMode {

    // --- 硬件声明 ---
    private DcMotor leftFront, rightFront, leftRear, rightRear;
    private DcMotorEx shooterLeft, gimbalMotor;
    private DcMotor shooterRight, intakeMotor;
    private Servo pitchServo, triggerServo, intakeServoLeft, intakeServoRight;
    private GoBildaPinpointDriver odo;

    private DigitalChannel sensorD0;
    private DigitalChannel sensorD1;
    private DigitalChannel sensorD3;
    private Servo rgbLight;

    // 参数
    private final double REV_TICKS_PER_REV = 112.0;
    private final double GIMBAL_GEAR_RATIO = 21.565;
    public static double g_kP = 0.0127, g_kI = 0.0000, g_kD = 0.0012;
    public static double kP = 0.004, kF = 0.00017;

    private double targetRPM = 0.0, targetGimbalAngle = 0.0;
    private double currentRPM = 0.0, currentGimbalAngle = 0.0;
    private double gimbalIntegral = 0, lastGimbalError = 0;
    private double headingOffset = 180.0;
    private double pitchPos = 0.5;

    private double gimbalOffsetDegJ = 0.0;
    private double gimbalOffsetDegY = 0.0;
    private double gimbalOffsetDegQ = 0.0;
    private double RPMOffset = 0.0;
    private boolean lastLT2 = false;
    private boolean lastRT2 = false;
    private boolean lastLB2 = false;
    private boolean lastRB2 = false;
    private boolean lastdu2 = false;
    private boolean lastdd2 = false;
    private boolean lastdl2 = false;
    private boolean lastdr2 = false;


    private ElapsedTime timer = new ElapsedTime();
    private ElapsedTime intakeDelayTimer = new ElapsedTime();
    private boolean isIntakeMode = false, isShooterMode = false, isShootingFlywheel = true;
    private boolean isAutoAim = true, lastB, lastA, lastLB, lastRB, lastStart,lastStart2, lastY, isdpadupreset, isdpaddownreset;


    // --- 预设位坐标变换 (X=144-y_old, Y=x_old) ---
    private double preset1x = 16.6, preset1y = 78.56;
    private double preset2x = 130.14, preset2y = 8.19;

    private double lastRGB = 0;
    private boolean isD0Triggered, isD1Triggered, isD3Triggered;
    final double COLOR_OFF = 0;
    final double COLOR_RED = 0.28;
    final double COLOR_ORANGE = 0.333;
    final double COLOR_YELLOW = 0.388;
    final double COLOR_LGREEN = 0.444;
    final double COLOR_DGREEN = 0.5;
    final double COLOR_LBLUE = 0.555;
    final double COLOR_DBLUE = 0.611;
    final double COLOR_PURPLE = 0.666;
    final double COLOR_DPURPLE = 0.715;
    final double COLOR_WHITE = 1;


    // --- 1. 坐标标定结构 (目标点变换为 9, 135) ---
    private static class CalPoint {
        double x, y, rpm, pitch, distToGoal;
        public CalPoint(double x, double y, double rpm, double pitch) {
            this.x = x; this.y = y; this.rpm = rpm; this.pitch = pitch;
            this.distToGoal = Math.hypot(9.0 - x, 135.0 - y);
        }
    }

    // 【远投标定表】 (变换公式: 新x = 144-旧y, 新y = 旧x)
    private CalPoint[] longShotTable = {
            new CalPoint(45, 9, 4000, 1),
            new CalPoint(93, 9, 4200, 1),
            new CalPoint(72, 24, 3850, 1),
            new CalPoint(72, 49, 3500, 1)
    };

    // 【近投标定表】 (变换公式: 新x = 144-旧y, 新y = 旧x)
    private CalPoint[] closeShotTable = {
            new CalPoint(24, 120, 2400, 0),
            new CalPoint(48, 120, 2600, 0.15),
            new CalPoint(72, 120, 2850, 0.45),
            new CalPoint(96, 120, 3200, 0.55),
            new CalPoint(120, 120, 3550, 0.8),

            new CalPoint(48, 96, 2750, 0.4),
            new CalPoint(72, 96, 3000, 0.5),
            new CalPoint(96, 96, 3350, 0.6),

            new CalPoint(72, 72, 3250, 0.8)
    };

    private final double ZONE_DIVIDER_X = 50.0;

    @Override
    public void runOpMode() {
        leftFront = hardwareMap.get(DcMotor.class, "0");
        rightFront = hardwareMap.get(DcMotor.class, "2");
        leftRear = hardwareMap.get(DcMotor.class, "1");
        rightRear = hardwareMap.get(DcMotor.class, "3");
        shooterLeft = hardwareMap.get(DcMotorEx.class, "00");
        shooterRight = hardwareMap.get(DcMotor.class, "01");
        gimbalMotor = hardwareMap.get(DcMotorEx.class, "02");
        intakeMotor = hardwareMap.get(DcMotor.class, "03");
        pitchServo = hardwareMap.get(Servo.class, "s01");
        intakeServoLeft = hardwareMap.get(Servo.class, "s00");
        intakeServoRight = hardwareMap.get(Servo.class, "s0");
        triggerServo = hardwareMap.get(Servo.class, "s02");

        sensorD0 = hardwareMap.get(DigitalChannel.class, "d0");
        sensorD1 = hardwareMap.get(DigitalChannel.class, "d1");
        sensorD3 = hardwareMap.get(DigitalChannel.class, "d3");
        rgbLight = hardwareMap.get(Servo.class, "s05");

        leftFront.setDirection(DcMotorSimple.Direction.FORWARD);
        leftRear.setDirection(DcMotorSimple.Direction.FORWARD);
        rightFront.setDirection(DcMotorSimple.Direction.REVERSE);
        rightRear.setDirection(DcMotorSimple.Direction.REVERSE);
        for (DcMotor m : driveMotors())
            m.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.BRAKE);

        intakeMotor.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.BRAKE);

        gimbalMotor.setMode(DcMotor.RunMode.STOP_AND_RESET_ENCODER);
        gimbalMotor.setMode(DcMotor.RunMode.RUN_USING_ENCODER);

        sensorD0.setMode(DigitalChannel.Mode.INPUT);
        sensorD1.setMode(DigitalChannel.Mode.INPUT);
        sensorD3.setMode(DigitalChannel.Mode.INPUT);

        Comparator<CalPoint> distComparator = (p1, p2) -> Double.compare(p1.distToGoal, p2.distToGoal);
        Arrays.sort(longShotTable, distComparator);
        Arrays.sort(closeShotTable, distComparator);

        odo = hardwareMap.get(GoBildaPinpointDriver.class, "odo");
        odo.setOffsets(-43.5, -125.83, DistanceUnit.MM);
        odo.setEncoderResolution(GoBildaPinpointDriver.GoBildaOdometryPods.goBILDA_4_BAR_POD);
        odo.setEncoderDirections(GoBildaPinpointDriver.EncoderDirection.FORWARD, GoBildaPinpointDriver.EncoderDirection.REVERSED);

        waitForStart();
        pitchServo.setPosition(1);
        triggerServo.setPosition(0.4);
        intakeServoLeft.setPosition(0.92);
        intakeServoRight.setPosition(0.18);
        timer.reset();

        while (opModeIsActive()) {
            odo.update(); // 必须调用 update 以读取自动程序保留的硬件坐标
            Pose2D pos = odo.getPosition();
            double x = pos.getX(DistanceUnit.INCH);
            double y = pos.getY(DistanceUnit.INCH);
            double heading = pos.getHeading(AngleUnit.RADIANS);
            double triggerPosVal = triggerServo.getPosition();

            // 1. 计算距离和角度 (目标点 9, 135)
            double currentDist = Math.hypot(9.0 - x, 135.0 - y);
            double dx = 9.0 - x;
            double dy = 135.0 - y;
            double absAngleRad = Math.atan2(dy, dx);
            double relativeAngleDeg = Math.toDegrees(AngleUnit.normalizeRadians(absAngleRad - heading));

            // 2. 查表逻辑 (根据 y 坐标判断分区)
            String shotMode = "手动";
            if (isAutoAim) {
                if (y > ZONE_DIVIDER_X) {
                    shotMode = "短距离";
                    interpolateFromTable(currentDist, closeShotTable);
                } else {
                    shotMode = "长距离";
                    interpolateFromTable(currentDist, longShotTable);
                }
            } else {
                handlePresets();
            }

            // 3. 模式控制
            if (gamepad1.y && !lastY) {
                isAutoAim = !isAutoAim;
                if (!isAutoAim) targetGimbalAngle = 0;
                gamepad1.rumble(200);
            }
            lastY = gamepad1.y;

            // 4. 实时转速获取
            currentRPM = (shooterLeft.getVelocity() * 60.0) / 28.0;

            if (isShooterMode) {
                if (Math.abs(targetRPM - currentRPM) < 100 ) {
                    triggerServo.setPosition(0.9);
                }
            }

            // 5. 硬件执行
            double motorRotations = gimbalMotor.getCurrentPosition() / REV_TICKS_PER_REV;
            currentGimbalAngle = (motorRotations / GIMBAL_GEAR_RATIO) * 360.0 * 0.5 * 9.0 / 96.59 * 90;

            pitchServo.setPosition(pitchPos);
            handleDriveFieldCentric(heading - headingOffset);
            handleModeSwitching();
            handleShooterPID();
            handleGimbalPID(relativeAngleDeg);
            handleSetCurrentPosition();

            // Telemetry
            telemetry.addData("模式(Y/▲)", shotMode);
            telemetry.addData("距目标", "%.1f", currentDist);
            telemetry.addData("发射转速", "%.0f/%.0f + (%.0f)", (shooterLeft.getVelocity()*60/28.0), targetRPM-RPMOffset,RPMOffset);
            if (y > ZONE_DIVIDER_X){
                telemetry.addData("云台角度", "%.2f/%.2f + (%.2f+%.2f)", currentGimbalAngle,targetGimbalAngle,gimbalOffsetDegJ,gimbalOffsetDegQ);
            }
            else{
                telemetry.addData("云台角度", "%.2f/%.2f + (%.2f+%.2f)", currentGimbalAngle,targetGimbalAngle,gimbalOffsetDegY,gimbalOffsetDegQ);
            }

            telemetry.addData("坐标", "X %.2f  Y %.2f", x,y);
            telemetry.addData("俯仰","%.2f",pitchPos);
            telemetry.addData("TS","%.2f",triggerPosVal);
            if (isShooterMode) {
                telemetry.addData("READY", Math.abs(targetRPM - currentRPM) < 100 ? "YES! FIRE" : "WAITING...");
            }
            telemetry.update();

            if (gamepad1.start && !lastStart) {
                headingOffset = heading;
                gamepad1.rumble(500);
            }
            lastStart = gamepad1.start;

            isD0Triggered = !sensorD0.getState();
            isD1Triggered = !sensorD1.getState();
            isD3Triggered = !sensorD3.getState();
            double nowRGB = handleRGB(COLOR_PURPLE,COLOR_YELLOW,COLOR_RED);
            if(lastRGB != nowRGB){
                lastRGB = nowRGB;
                rgbLight.setPosition(nowRGB);
            }
        }
    }

    private void handleShooterPID() {
        if(gamepad2.dpad_up && !lastdu2) RPMOffset += 50;
        if(gamepad2.dpad_down && !lastdd2) RPMOffset -= 50;
        if (gamepad1.b && !lastB) isShootingFlywheel = true;
        //if (gamepad1.a && !lastA) { isShootingFlywheel = false; isShooterMode = false; }
        lastB = gamepad1.b; //lastA = gamepad1.a;
        lastdd2 = gamepad2.dpad_down; lastdu2 = gamepad2.dpad_up;

        if (isShootingFlywheel && targetRPM > 10) {
            double pwr = (kF * targetRPM) + (kP * (targetRPM - currentRPM));
            shooterLeft.setPower(Range.clip(pwr, -0.1, 1.0));
            shooterRight.setPower(Range.clip(pwr, -0.1, 1.0));
        } else {
            shooterLeft.setPower(0);
            shooterRight.setPower(0);
        }
    }

    private DcMotor[] driveMotors() {
        return new DcMotor[]{leftFront, rightFront, leftRear, rightRear};
    }

    private void interpolateFromTable(double dist, CalPoint[] table) {
        if (dist <= table[0].distToGoal) {
            targetRPM = table[0].rpm + RPMOffset; pitchPos = table[0].pitch; return;
        }
        if (dist >= table[table.length - 1].distToGoal) {
            targetRPM = table[table.length - 1].rpm + RPMOffset; pitchPos = table[table.length - 1].pitch; return;
        }
        for (int i = 0; i < table.length - 1; i++) {
            if (dist >= table[i].distToGoal && dist <= table[i+1].distToGoal) {
                double ratio = (dist - table[i].distToGoal) / (table[i+1].distToGoal - table[i].distToGoal);
                targetRPM = table[i].rpm + ratio * (table[i+1].rpm - table[i].rpm) + RPMOffset;
                pitchPos = table[i].pitch + ratio * (table[i+1].pitch - table[i].pitch);
                break;
            }
        }
    }

    private void handleGimbalPID(double autoTargetDeg) {
        if (gamepad2.right_trigger > 0.5 && !lastRT2) {
            gimbalOffsetDegJ -= 1.0;
        }
        if (gamepad2.left_trigger > 0.5 && !lastLT2) {
            gimbalOffsetDegJ += 1.0;
        }
        if (gamepad2.right_bumper && !lastRB2) {
            gimbalOffsetDegY -= 1.0;
        }
        if (gamepad2.left_bumper && !lastLB2) {
            gimbalOffsetDegY += 1.0;
        }
        if (gamepad2.dpad_right && !lastdr2) {
            gimbalOffsetDegQ -= 10;
        }
        if (gamepad2.dpad_left && !lastdl2) {
            gimbalOffsetDegQ += 10;
        }
        if (gamepad2.start && !lastStart2) {
            gimbalOffsetDegQ = 0;
            gimbalOffsetDegJ = 0;
            gimbalOffsetDegY = 0;
            gamepad2.rumble(500);
        }
        lastStart2 = gamepad2.start;

        lastLT2 = gamepad2.left_trigger > 0.5;
        lastRT2 = gamepad2.right_trigger > 0.5;
        lastLB2 = gamepad2.left_bumper;
        lastRB2 = gamepad2.right_bumper;
        lastdr2 = gamepad2.dpad_right;
        lastdl2 = gamepad2.dpad_left;

        if (isAutoAim) {
            targetGimbalAngle = autoTargetDeg;
        }
        double finalTarget = 0;
        Pose2D pos = odo.getPosition();
        double y = pos.getY(DistanceUnit.INCH);
        if (y > ZONE_DIVIDER_X){
            finalTarget = targetGimbalAngle + gimbalOffsetDegJ + gimbalOffsetDegQ;
        }
        else{
            finalTarget = targetGimbalAngle + gimbalOffsetDegY + gimbalOffsetDegQ;
        }
        if(finalTarget > 120 || finalTarget < -130){
            gamepad1.rumble(20);
        }
        finalTarget = Range.clip(finalTarget, -130, 120);

        double error = finalTarget - currentGimbalAngle;
        double dt = timer.seconds();
        if (Math.abs(error) < 15) gimbalIntegral += error * dt; else gimbalIntegral = 0;
        double pwr = (error * g_kP) + (gimbalIntegral * g_kI) + ((error - lastGimbalError) / dt * g_kD);
        gimbalMotor.setPower(Range.clip(pwr, -0.8, 0.8));
        lastGimbalError = error;
        timer.reset();
    }

    private void handleDriveFieldCentric(double adjHeading) {
        double y = -gamepad1.left_stick_y; double x = gamepad1.left_stick_x * 1.1; double rx = gamepad1.right_stick_x;
        double rotX = x * Math.cos(-adjHeading) - y * Math.sin(-adjHeading);
        double rotY = x * Math.sin(-adjHeading) + y * Math.cos(-adjHeading);
        double den = Math.max(Math.abs(rotY) + Math.abs(rotX) + Math.abs(rx), 1.0);
        leftFront.setPower((rotY + rotX + rx) / den); leftRear.setPower((rotY - rotX + rx) / den);
        rightFront.setPower((rotY - rotX - rx) / den); rightRear.setPower((rotY + rotX - rx) / den);
    }

    private void handleModeSwitching() {
        if (gamepad1.left_bumper && !lastLB) {
            if (!isIntakeMode) enterIntakeMode();
            else exitIntakeMode(); }
        lastLB = gamepad1.left_bumper;
        if (gamepad1.right_bumper && !lastRB) {
            if (!isShooterMode) enterShooterMode();
            else enterIntakeMode(); }
        lastRB = gamepad1.right_bumper;
        if (!isIntakeMode && !isShooterMode) intakeMotor.setPower(0);
    }

    private void enterIntakeMode() {
        isIntakeMode = true;
        isShooterMode = false;
        triggerServo.setPosition(0.4);
        intakeMotor.setPower(1.0);
        intakeServoLeft.setPosition(1);
        intakeServoRight.setPosition(0.18); }
    private void exitIntakeMode() {
        isIntakeMode = false;
        intakeServoLeft.setPosition(0.62); //0.77
        intakeServoRight.setPosition(0.48); //0.33
        intakeDelayTimer.reset(); }
    private void enterShooterMode() {
        isShooterMode = true;
        isIntakeMode = false;
        intakeMotor.setPower(1.0);
        triggerServo.setPosition(0.9);  }
    private void handlePresets() {
        if (gamepad1.dpad_right) { targetRPM = 2400 + RPMOffset; pitchPos = 1; }
        if (gamepad1.dpad_down) { targetRPM = 3000 + RPMOffset; pitchPos = 0.75; }
        if (gamepad1.dpad_left) { targetRPM = 3550 + RPMOffset; pitchPos = 0.85; }
        if (gamepad1.dpad_up) { targetRPM = 3800 + RPMOffset; pitchPos = 1.0; } }
    private double handleRGB(double full, double notFull, double notFullWarn){
        if(isD0Triggered && isD1Triggered && isD3Triggered){
            return full;
        }
        else{
            if(isShooterMode) return notFullWarn;
            else return notFull;
        }
    }
    private void handleSetCurrentPosition() {
        if (!isAutoAim) return;
//        if (gamepad1.dpad_up && !isdpadupreset) {
//            odo.resetPosAndIMU();
//            sleep(300);
//            odo.setPosition(new Pose2D(DistanceUnit.INCH, preset1x, preset1y, AngleUnit.DEGREES, 180.0));
//        }
        if (gamepad1.dpad_down && isdpaddownreset) {
            odo.resetPosAndIMU();
            sleep(300);
            odo.setPosition(new Pose2D(DistanceUnit.INCH, preset2x, preset2y, AngleUnit.DEGREES, 0.0));
            gimbalOffsetDegQ = 0;
            gimbalOffsetDegJ = 0;
            gimbalOffsetDegY = 0;
        }
        isdpadupreset = gamepad1.dpad_up;
        isdpaddownreset = gamepad1.dpad_down;
    }
}