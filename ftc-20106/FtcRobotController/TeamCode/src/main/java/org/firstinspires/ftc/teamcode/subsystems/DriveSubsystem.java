package org.firstinspires.ftc.teamcode.subsystems;

import com.qualcomm.hardware.rev.RevHubOrientationOnRobot;
import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorEx;
import com.qualcomm.robotcore.hardware.HardwareMap;
import com.qualcomm.robotcore.hardware.IMU;

import org.firstinspires.ftc.robotcore.external.navigation.AngleUnit;

/**
 * Mecanum drive ("lf", "lb", "rf", "rb") with field-centric control from the hub IMU.
 * Left motors FORWARD, right motors REVERSE, all BRAKE; the drive is normalised so no wheel exceeds 1.0.
 */
public class DriveSubsystem {
    private static final double STICK_DEADZONE = 0.05;

    private final DcMotorEx lf, lb, rf, rb;
    private final IMU imu;

    public DriveSubsystem(HardwareMap hw) {
        lf = hw.get(DcMotorEx.class, "lf");
        lb = hw.get(DcMotorEx.class, "lb");
        rf = hw.get(DcMotorEx.class, "rf");
        rb = hw.get(DcMotorEx.class, "rb");
        for (DcMotorEx m : new DcMotorEx[]{lf, lb, rf, rb}) {
            m.setMode(DcMotor.RunMode.RUN_WITHOUT_ENCODER);
            m.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.BRAKE);
        }
        lf.setDirection(DcMotor.Direction.FORWARD);
        lb.setDirection(DcMotor.Direction.FORWARD);
        rf.setDirection(DcMotor.Direction.REVERSE);
        rb.setDirection(DcMotor.Direction.REVERSE);

        imu = hw.get(IMU.class, "imu");
        imu.initialize(new IMU.Parameters(new RevHubOrientationOnRobot(
                RevHubOrientationOnRobot.LogoFacingDirection.RIGHT,
                RevHubOrientationOnRobot.UsbFacingDirection.BACKWARD)));
        imu.resetYaw();
    }

    /** START button: makes the current heading the field-forward direction. */
    public void resetYaw() { imu.resetYaw(); }

    public double yawRadians() {
        return imu.getRobotYawPitchRollAngles().getYaw(AngleUnit.RADIANS);
    }

    /** Gamepad values (-1..1). Field-centric, with deadzone and wheel-power normalisation. */
    public void driveFieldCentric(double drive, double strafe, double turn) {
        drive = deadzone(drive);
        strafe = deadzone(strafe);
        turn = deadzone(turn);

        double yaw = yawRadians();
        double cos = Math.cos(yaw);
        double sin = Math.sin(yaw);

        double strafeRobot = strafe * cos + drive * sin;
        double driveRobot = -strafe * sin + drive * cos;

        double fl = driveRobot + strafeRobot + turn;
        double fr = driveRobot - strafeRobot - turn;
        double bl = driveRobot - strafeRobot + turn;
        double br = driveRobot + strafeRobot - turn;

        double max = Math.max(Math.max(Math.abs(fl), Math.abs(fr)), Math.max(Math.abs(bl), Math.abs(br)));
        if (max > 1.0) {
            fl /= max;
            fr /= max;
            bl /= max;
            br /= max;
        }

        lf.setPower(fl);
        lb.setPower(bl);
        rf.setPower(fr);
        rb.setPower(br);
    }

    /** Direct wheel powers (auto debugging). No field rotation and no normalisation. */
    public void setWheelPowers(double fl, double fr, double bl, double br) {
        lf.setPower(fl);
        lb.setPower(bl);
        rf.setPower(fr);
        rb.setPower(br);
    }

    public void stop() {
        lf.setPower(0.0);
        lb.setPower(0.0);
        rf.setPower(0.0);
        rb.setPower(0.0);
    }

    private static double deadzone(double v) {
        return Math.abs(v) < STICK_DEADZONE ? 0.0 : v;
    }
}
