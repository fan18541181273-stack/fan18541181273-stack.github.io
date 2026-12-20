package org.firstinspires.ftc.teamcode.subsystems;

import com.acmerobotics.dashboard.config.Config;
import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorEx;
import com.qualcomm.robotcore.hardware.HardwareMap;
import com.qualcomm.robotcore.hardware.VoltageSensor;

/**
 * Dual flywheel ("shooter1", "shooter2") with a filtered-RPM speed loop.
 * Both motors run REVERSE; shooter1 is driven with -power and its velocity is the feedback.
 * The loop runs every loop from the default target, so the wheel is always up to speed.
 *
 * Feedforward + feedback:
 *   scale = VOLTAGE_COMP ? clamp(V_REF / V_bus, VOLTAGE_SCALE_MIN, VOLTAGE_SCALE_MAX) : 1
 *   power = clamp(scale * (kS + kV * targetRPM + kP * (targetRPM - filteredRPM)), MIN_POWER, MAX_POWER)
 *
 * kS/kV/kP are defined at V_REF (duty domain). All three are scaled by the same voltage factor.
 * Tuned 2026-12-16 at ~12.6 V (V_REF=12.1, VOLTAGE_COMP on):
 *   kS=0.07495, kV=1.6054e-4, kP=1.0e-3.
 * Static validation 2800-4200 RPM: mean filtered error -4.7..+5.8 RPM; at 3425 RPM +3.8 RPM.
 */
@Config
public class ShooterSubsystem {
    private static final double TICKS_PER_REV = 28.0;
    private static final double RPM_INIT = 3425.0;
    private static final double RPM_STEP = 25.0;
    private static final double MIN_RPM = 0.0;
    private static final double MAX_RPM = 6000.0;

    // ---- Dashboard-tunable (read every loop) ----
    public static double kS = 0.07495;             // tuned 2026-12-16 (duty @ V_REF)
    public static double kV = 1.6054e-4;           // tuned 2026-12-16 (duty/RPM @ V_REF)
    public static double kP = 1.0e-3;              // proportional feedback (duty/RPM @ V_REF)
    public static double V_REF = 12.1;             // voltage at which the gains above were defined
    public static boolean VOLTAGE_COMP = true;     // multiply all three gains by V_REF / V_bus
    public static double VOLTAGE_SCALE_MIN = 0.85;
    public static double VOLTAGE_SCALE_MAX = 1.15;
    public static double VOLTAGE_FILTER_ALPHA = 0.10;
    public static double RPM_FILTER_COEFF = 0.40;
    public static double RPM_READY_TOLERANCE = 100.0;
    // Test-only target override (default off). Turn on in Dashboard to sweep steady-state targets.
    public static boolean USE_DASH_TARGET = false;
    public static double DASH_TARGET_RPM = RPM_INIT;

    private static final double MIN_POWER = -0.1;
    private static final double MAX_POWER = 1.0;

    private final DcMotorEx shooter1, shooter2;
    private final VoltageSensor voltageSensor;

    private double targetRPM = RPM_INIT;
    private double filteredRPM = 0.0;
    private double rawRPM = 0.0;
    private double errorRPM = 0.0;
    private double power = 0.0;
    private double feedForwardPower = 0.0;
    private double feedbackPower = 0.0;

    private double rawVoltage;
    private double filteredVoltage;
    private double voltageScale = 1.0;
    private boolean voltageInitialized = false;

    public ShooterSubsystem(HardwareMap hw) {
        shooter1 = hw.get(DcMotorEx.class, "shooter1");
        shooter2 = hw.get(DcMotorEx.class, "shooter2");
        shooter1.setMode(DcMotor.RunMode.RUN_WITHOUT_ENCODER);
        shooter2.setMode(DcMotor.RunMode.RUN_WITHOUT_ENCODER);
        shooter1.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.FLOAT);
        shooter2.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.FLOAT);
        shooter1.setDirection(DcMotor.Direction.REVERSE);
        shooter2.setDirection(DcMotor.Direction.REVERSE);

        voltageSensor = pickVoltageSensor(hw);
        rawVoltage = V_REF;
        filteredVoltage = V_REF;
    }

    /** Prefer the Expansion Hub that feeds the shooters; fall back to any voltage sensor. */
    private static VoltageSensor pickVoltageSensor(HardwareMap hw) {
        VoltageSensor first = null;
        for (VoltageSensor s : hw.voltageSensor) {
            if (first == null) first = s;
            String name = s.getDeviceName();
            if (name != null && name.equalsIgnoreCase("Expansion Hub 2")) {
                return s;
            }
        }
        for (VoltageSensor s : hw.voltageSensor) {
            String name = s.getDeviceName();
            if (name != null && name.toLowerCase().contains("expansion")) {
                return s;
            }
        }
        return first;
    }

    /** Speed loop: call once per loop. */
    public void update() {
        if (USE_DASH_TARGET) {
            targetRPM = clamp(DASH_TARGET_RPM, MIN_RPM, MAX_RPM);
        }

        rawRPM = shooter1.getVelocity() * 60.0 / TICKS_PER_REV;
        filteredRPM += RPM_FILTER_COEFF * (rawRPM - filteredRPM);

        updateVoltage();

        errorRPM = targetRPM - filteredRPM;
        double scale = 1.0;
        if (VOLTAGE_COMP && V_REF > 0.0 && filteredVoltage > 1.0) {
            scale = clamp(V_REF / filteredVoltage, VOLTAGE_SCALE_MIN, VOLTAGE_SCALE_MAX);
        }
        voltageScale = scale;

        if (targetRPM <= 0.0) {
            feedForwardPower = 0.0;
            feedbackPower = 0.0;
            power = 0.0;
        } else {
            feedForwardPower = scale * (kS + kV * targetRPM);
            feedbackPower = scale * kP * errorRPM;
            power = clamp(feedForwardPower + feedbackPower, MIN_POWER, MAX_POWER);
        }

        shooter1.setPower(-power);
        shooter2.setPower(power);
    }

    private void updateVoltage() {
        if (voltageSensor == null) {
            rawVoltage = V_REF;
            filteredVoltage = V_REF;
            return;
        }
        double v = voltageSensor.getVoltage();
        rawVoltage = v;
        if (v <= 1.0 || v > 30.0) {
            return;   // invalid reading: keep the last filtered value (or V_REF)
        }
        if (!voltageInitialized) {
            filteredVoltage = v;
            voltageInitialized = true;
        } else {
            filteredVoltage += VOLTAGE_FILTER_ALPHA * (v - filteredVoltage);
        }
    }

    /** D-pad up/down: one RPM step (25). */
    public void adjustRpm(double delta) {
        targetRPM = clamp(targetRPM + delta, MIN_RPM, MAX_RPM);
    }

    public void setTargetRpm(double rpm) { targetRPM = clamp(rpm, MIN_RPM, MAX_RPM); }

    public double getTargetRpm() { return targetRPM; }
    public double getFilteredRpm() { return filteredRPM; }
    public double getRawRpm() { return rawRPM; }
    public double getErrorRpm() { return errorRPM; }
    public double getPower() { return power; }
    public double getFeedForward() { return feedForwardPower; }
    public double getFeedback() { return feedbackPower; }
    public double getRpmStep() { return RPM_STEP; }

    public double getBusVoltage() { return filteredVoltage; }
    public double getRawBusVoltage() { return rawVoltage; }
    public double getVoltageScale() { return voltageScale; }
    public boolean hasVoltageSensor() { return voltageSensor != null; }
    public String getVoltageSensorName() {
        return voltageSensor == null ? "none" : voltageSensor.getDeviceName();
    }

    public double getKS() { return kS; }
    public double getKV() { return kV; }
    public double getKP() { return kP; }
    public double getEffectiveKS() { return voltageScale * kS; }
    public double getEffectiveKV() { return voltageScale * kV; }
    public double getEffectiveKP() { return voltageScale * kP; }

    /** True when the filtered speed is within RPM_READY_TOLERANCE of a target above 1 RPM. */
    public boolean isReady() {
        return targetRPM > 1.0 && Math.abs(targetRPM - filteredRPM) <= RPM_READY_TOLERANCE;
    }

    public void stop() {
        targetRPM = 0.0;
        power = 0.0;
        feedForwardPower = 0.0;
        feedbackPower = 0.0;
        shooter1.setPower(0.0);
        shooter2.setPower(0.0);
    }

    private static double clamp(double v, double lo, double hi) {
        return Math.max(lo, Math.min(hi, v));
    }
}
