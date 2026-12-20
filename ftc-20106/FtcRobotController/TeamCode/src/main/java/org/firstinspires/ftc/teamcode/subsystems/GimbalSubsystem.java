package org.firstinspires.ftc.teamcode.subsystems;

import com.qualcomm.robotcore.hardware.AnalogInput;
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

    // ---- 电位器反馈（Control Hub analog 0，配置名 gimbalPot）----
    // 2026-12-15 实测：pos 0.0 → 3.119 V，pos 0.8 → 0.764 V，线性反向
    private static final double POT_V_AT_POS0 = 3.119;
    private static final double POT_V_PER_UNIT = 2.944;
    /** 相邻两次指令位置跳变超过这个值 → 发生了一次 360° 回旋（wrap） */
    private static final double WRAP_JUMP_THRESHOLD = 0.5;
    /** 实际位置够接近指令位置 → 回旋完成 */
    private static final double WRAP_DONE_TOLERANCE = 0.06;
    /** 回旋最长等这么久（防止卡死一直禁发射） */
    private static final double WRAP_MAX_SEC = 2.5;

    private final Servo t1, t2;
    private final AnalogInput pot;       // null = 没配电位器

    private double lastCommandedPos = GIMBAL_INIT;
    private double actualPos = -1.0;
    private boolean wrapRotating = false;
    private double wrapStartSec = 0.0;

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
        AnalogInput a = null;
        try {
            a = hw.get(AnalogInput.class, "gimbalPot");
        } catch (Exception e) {
            a = null;   // 没配电位器 → 退化成只看指令
        }
        pot = a;
    }

    /** Start button: centre the gimbal. Servos are only commanded here, never in init. */
    public void startPosition() {
        pos = GIMBAL_INIT;
        t1.setPosition(pos);
        t2.setPosition(pos);
        noteCommanded();
    }

    public boolean isAiming() { return aimMode; }

    /** Y: aim on/off. Locking parks the arm straight ahead and stops the aim update. */
    public void toggleAim() {
        aimMode = !aimMode;
        if (!aimMode) {
            pos = clamp(GIMBAL_INIT + GIMBAL_SIGN * LOCK_OFFSET_DEG * SERVO_DEG_TO_UNIT, GIMBAL_MIN, GIMBAL_MAX);
            t1.setPosition(pos);
            t2.setPosition(pos);
            noteCommanded();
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
        noteCommanded();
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
        if (!aimMode || !poseValid) {
            noteCommanded();   // 没在瞄准时也刷新实际位置/超时，避免保护状态卡住
            return;
        }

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
        noteCommanded();
    }

    /** 读电位器，换算出舵机实际位置（0~1）；没电位器时等于指令位置。 */
    private void refreshActual() {
        if (pot == null) {
            actualPos = pos;
            return;
        }
        actualPos = clamp((POT_V_AT_POS0 - pot.getVoltage()) / POT_V_PER_UNIT, 0.0, 1.0);
    }

    /**
     * 每次 pos（指令位置）更新后调用：
     * - 指令位置突变 > 0.5 → 判定发生 360° 回旋，wrapRotating = true
     * - 电位器实际位置到达指令位置（差 ≤ 0.06）或超时 → 回旋结束
     */
    private void noteCommanded() {
        if (Math.abs(pos - lastCommandedPos) > WRAP_JUMP_THRESHOLD) {
            wrapRotating = true;
            wrapStartSec = System.nanoTime() / 1e9;
        }
        lastCommandedPos = pos;
        refreshActual();
        if (wrapRotating) {
            double nowSec = System.nanoTime() / 1e9;
            boolean arrived = Math.abs(actualPos - pos) <= WRAP_DONE_TOLERANCE;
            boolean timeout = (nowSec - wrapStartSec) > WRAP_MAX_SEC;
            if (arrived || timeout) {
                wrapRotating = false;
            }
        }
    }

    /** 正在 360° 回旋（禁发射 + LED 红） */
    public boolean isWrapRotating() { return wrapRotating; }
    public double getActualPos() { return actualPos; }
    public double getPotVoltage() { return pot == null ? -1.0 : pot.getVoltage(); }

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
