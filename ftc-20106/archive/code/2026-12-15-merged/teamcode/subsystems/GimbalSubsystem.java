package org.firstinspires.ftc.teamcode.subsystems;

import com.qualcomm.robotcore.hardware.HardwareMap;
import com.qualcomm.robotcore.hardware.Servo;

/**
 * Launcher gimbal ("t1", "t2") with auto-aim.
 *
 * Aim math: the target is a field point; the angle from the robot to it is turned into a relative
 * angle to the robot heading, then into an arm angle (90 = straight ahead) and a servo offset from
 * 0.5. Servo travel is limited to +/-150 deg. In aim mode the target alternates between the low and
 * high CELL by which half of the field the robot is on; locking (Y) parks the gimbal at the
 * straight-ahead lock position and stops writing the servos.
 */
public class GimbalSubsystem {
    private static final double GIMBAL_INIT = 0.5;
    private static final double SERVO_DEG_TO_UNIT = 1.0 / 369.0;
    private static final double GIMBAL_MAX_OFFSET_DEG = 180.0;
    private static final double GIMBAL_MIN = GIMBAL_INIT - GIMBAL_MAX_OFFSET_DEG * SERVO_DEG_TO_UNIT;
    private static final double GIMBAL_MAX = GIMBAL_INIT + GIMBAL_MAX_OFFSET_DEG * SERVO_DEG_TO_UNIT;

    private static final double GIMBAL_SIGN = -1.0;
    private static final double GIMBAL_ARM_MID_DEG = 90.0;
    // Servo 0.5 (arm angle 90) points the launcher at the robot's RIGHT. From there, arm angle
    // relative + 180 lands on the target, so 180 stays.
    private static final double GIMBAL_ARM_TARGET_OFFSET = 180.0;
    private static final double LOCK_OFFSET_DEG = GIMBAL_ARM_TARGET_OFFSET - GIMBAL_ARM_MID_DEG;

    private static final double AIM_TARGET_X = 84.0;
    private static final double AIM_TARGET_Y_LOW = 58.0;
    private static final double AIM_TARGET_Y_HIGH = 96.0;
    private static final double AIM_SWITCH_Y = 72.0;

    private final Servo t1, t2;

    private boolean aimMode = true;
    private double pos = GIMBAL_INIT;

    private double targetX = AIM_TARGET_X;
    private double targetY = AIM_TARGET_Y_LOW;
    private double targetRelativeDeg = 0.0;
    private double gimbalOffsetDeg = 0.0;
    private double launcherFacingDeg = 0.0;
    private boolean targetReachable = false;

    private double offsetRight = 0.0;
    private double offsetLeft = 0.0;

    public GimbalSubsystem(HardwareMap hw) {
        t1 = hw.get(Servo.class, "t1");
        t2 = hw.get(Servo.class, "t2");
    }

    /** Start button: centre the gimbal. Servos are only commanded here, never in init. */
    public void startPosition() {
        pos = GIMBAL_INIT;
        t1.setPosition(pos);
        t2.setPosition(pos);
    }

    public boolean isAiming() { return aimMode; }

    /** Y: aim on/off. Locking parks the arm straight ahead and stops the aim update. */
    public void toggleAim() {
        aimMode = !aimMode;
        if (!aimMode) {
            pos = clamp(GIMBAL_INIT + GIMBAL_SIGN * LOCK_OFFSET_DEG * SERVO_DEG_TO_UNIT, GIMBAL_MIN, GIMBAL_MAX);
            t1.setPosition(pos);
            t2.setPosition(pos);
        }
    }

    /**
     * Points the launcher at a fixed direction relative to the robot, in degrees CCW from the nose
     * (0 = ahead, 90 = left, -90 = right, 180 = behind). No pose is needed; the turret holds this
     * position until the next command.
     */
    public void setFixedFacingDeg(double facingDeg) {
        double offset = wrap180(facingDeg + 90.0);
        gimbalOffsetDeg = clamp(offset, -GIMBAL_MAX_OFFSET_DEG, GIMBAL_MAX_OFFSET_DEG);
        targetReachable = Math.abs(offset) <= GIMBAL_MAX_OFFSET_DEG;
        pos = clamp(GIMBAL_INIT + GIMBAL_SIGN * gimbalOffsetDeg * SERVO_DEG_TO_UNIT, GIMBAL_MIN, GIMBAL_MAX);
        t1.setPosition(pos);
        t2.setPosition(pos);
        launcherFacingDeg = wrap180(90.0 - gimbalOffsetDeg);
    }

    /**
     * Each loop. Updates the selected target whenever the pose is valid; turns the servos only when
     * aiming. x/y are field inches, headingDeg is the Pinpoint heading.
     */
    public void update(double robotX, double robotY, double headingDeg, boolean poseValid) {
        if (poseValid) {
            targetX = AIM_TARGET_X;
            targetY = (robotY < AIM_SWITCH_Y) ? AIM_TARGET_Y_LOW : AIM_TARGET_Y_HIGH;
        }
        if (!aimMode || !poseValid) return;

        double dx = targetX - robotX;
        double dy = targetY - robotY;
        double targetFieldDeg = Math.toDegrees(Math.atan2(dy, dx));

        targetRelativeDeg = targetFieldDeg - headingDeg;
        targetRelativeDeg = wrap180(targetRelativeDeg);

        double activeOffset = (robotY >= AIM_SWITCH_Y) ? offsetRight : offsetLeft;
        double effectiveTargetDeg = targetRelativeDeg + activeOffset;

        double armTargetDeg = wrap180(effectiveTargetDeg + GIMBAL_ARM_TARGET_OFFSET);
        double offsetFromMid = wrap180(armTargetDeg - GIMBAL_ARM_MID_DEG);

        gimbalOffsetDeg = clamp(offsetFromMid, -GIMBAL_MAX_OFFSET_DEG, GIMBAL_MAX_OFFSET_DEG);
        targetReachable = Math.abs(offsetFromMid) <= GIMBAL_MAX_OFFSET_DEG;

        pos = clamp(GIMBAL_INIT + GIMBAL_SIGN * gimbalOffsetDeg * SERVO_DEG_TO_UNIT, GIMBAL_MIN, GIMBAL_MAX);
        t1.setPosition(pos);
        t2.setPosition(pos);

        launcherFacingDeg = wrap180(gimbalOffsetDeg - 90.0);
    }

    /* Calibration offsets (gamepad 2). The TeleOp picks the side from the robot's y. */
    public void addOffsetRight(double delta) { offsetRight += delta; }
    public void addOffsetLeft(double delta) { offsetLeft += delta; }

    public double getPos() { return pos; }
    public double getServo1Pos() { return t1.getPosition(); }
    public double getServo2Pos() { return t2.getPosition(); }
    public double getAimSwitchY() { return AIM_SWITCH_Y; }
    public double getTargetX() { return targetX; }
    public double getTargetY() { return targetY; }
    public double getTargetRelativeDeg() { return targetRelativeDeg; }
    public double getGimbalOffsetDeg() { return gimbalOffsetDeg; }
    public double getLauncherFacingDeg() { return launcherFacingDeg; }
    public boolean isTargetReachable() { return targetReachable; }
    public double getOffsetRight() { return offsetRight; }
    public double getOffsetLeft() { return offsetLeft; }
    public double getMaxOffsetDeg() { return GIMBAL_MAX_OFFSET_DEG; }

    private static double wrap180(double deg) {
        while (deg > 180.0) deg -= 360.0;
        while (deg < -180.0) deg += 360.0;
        return deg;
    }

    private static double clamp(double v, double lo, double hi) {
        return Math.max(lo, Math.min(hi, v));
    }
}
