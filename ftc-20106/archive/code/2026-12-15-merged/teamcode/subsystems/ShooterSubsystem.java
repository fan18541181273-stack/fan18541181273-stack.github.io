package org.firstinspires.ftc.teamcode.subsystems;

import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorEx;
import com.qualcomm.robotcore.hardware.HardwareMap;

/**
 * Dual flywheel ("shooter1", "shooter2") with a filtered-RPM speed loop.
 * Both motors run REVERSE; shooter1 is driven with -power and its velocity is the feedback.
 * The loop runs every loop from the default target, so the wheel is always up to speed.
 */
public class ShooterSubsystem {
    private static final double TICKS_PER_REV = 28.0;
    private static final double RPM_INIT = 3425.0;
    private static final double RPM_STEP = 25.0;
    private static final double MIN_RPM = 0.0;
    private static final double MAX_RPM = 6000.0;

    private static final double KP = 0.0019;
    private static final double KF = 0.0001725;
    private static final double MIN_POWER = -0.1;
    private static final double MAX_POWER = 1.0;
    private static final double RPM_FILTER_COEFF = 0.4;
    private static final double RPM_READY_TOLERANCE = 100.0;

    private final DcMotorEx shooter1, shooter2;

    private double targetRPM = RPM_INIT;
    private double filteredRPM = 0.0;

    public ShooterSubsystem(HardwareMap hw) {
        shooter1 = hw.get(DcMotorEx.class, "shooter1");
        shooter2 = hw.get(DcMotorEx.class, "shooter2");
        shooter1.setMode(DcMotor.RunMode.RUN_WITHOUT_ENCODER);
        shooter2.setMode(DcMotor.RunMode.RUN_WITHOUT_ENCODER);
        shooter1.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.FLOAT);
        shooter2.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.FLOAT);
        shooter1.setDirection(DcMotor.Direction.REVERSE);
        shooter2.setDirection(DcMotor.Direction.REVERSE);
    }

    /** Speed loop: call once per loop. */
    public void update() {
        double rawRPM = shooter1.getVelocity() * 60.0 / TICKS_PER_REV;
        filteredRPM += RPM_FILTER_COEFF * (rawRPM - filteredRPM);

        double error = targetRPM - filteredRPM;
        double power = clamp(KF * targetRPM + KP * error, MIN_POWER, MAX_POWER);
        shooter1.setPower(-power);
        shooter2.setPower(power);
    }

    /** D-pad up/down: one RPM step (25). */
    public void adjustRpm(double delta) {
        targetRPM = clamp(targetRPM + delta, MIN_RPM, MAX_RPM);
    }

    public void setTargetRpm(double rpm) { targetRPM = clamp(rpm, MIN_RPM, MAX_RPM); }

    public double getTargetRpm() { return targetRPM; }
    public double getFilteredRpm() { return filteredRPM; }
    public double getRpmStep() { return RPM_STEP; }

    /** True when the filtered speed is within RPM_READY_TOLERANCE of a target above 1 RPM. */
    public boolean isReady() {
        return targetRPM > 1.0 && Math.abs(targetRPM - filteredRPM) <= RPM_READY_TOLERANCE;
    }

    public void stop() {
        targetRPM = 0.0;
        shooter1.setPower(0.0);
        shooter2.setPower(0.0);
    }

    private static double clamp(double v, double lo, double hi) {
        return Math.max(lo, Math.min(hi, v));
    }
}
