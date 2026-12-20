package org.firstinspires.ftc.teamcode.subsystems;

import com.qualcomm.robotcore.hardware.HardwareMap;
import com.qualcomm.robotcore.hardware.Servo;

/**
 * Shovel ("c1", "c2"). The two servos are mirrored (c2 = 1 - c1). X toggles between the two fixed
 * positions, the d-pad nudges by one step.
 */
public class ShovelSubsystem {
    private static final double SHOVEL_POS_A = 0.08;
    private static final double SHOVEL_POS_B = 0.88;
    private static final double SHOVEL_INIT = SHOVEL_POS_A;
    private static final double SHOVEL_STEP = 0.02;
    private static final double SHOVEL_MIN = 0.0;
    private static final double SHOVEL_MAX = 1.0;

    private final Servo c1, c2;

    private double pos = SHOVEL_INIT;
    private boolean modeB = false;

    public ShovelSubsystem(HardwareMap hw) {
        c1 = hw.get(Servo.class, "c1");
        c2 = hw.get(Servo.class, "c2");
    }

    /** Start button: seat the shovel at position A. */
    public void startPosition() {
        pos = SHOVEL_INIT;
        modeB = false;
        apply();
    }

    /** X: switch between position A (0.08) and B (0.88). */
    public void toggleMode() {
        modeB = !modeB;
        pos = modeB ? SHOVEL_POS_B : SHOVEL_POS_A;
        apply();
    }

    /** D-pad left/right: nudge by 0.02. */
    public void step(double delta) {
        pos = clamp(pos + delta, SHOVEL_MIN, SHOVEL_MAX);
        apply();
    }

    public void setPosition(double p) {
        pos = clamp(p, SHOVEL_MIN, SHOVEL_MAX);
        apply();
    }

    public double getPos() { return pos; }
    public double getServo1Pos() { return c1.getPosition(); }
    public double getServo2Pos() { return c2.getPosition(); }
    public boolean isModeB() { return modeB; }
    public double getStep() { return SHOVEL_STEP; }

    private void apply() {
        c1.setPosition(pos);
        c2.setPosition(1.0 - pos);
    }

    private static double clamp(double v, double lo, double hi) {
        return Math.max(lo, Math.min(hi, v));
    }
}
