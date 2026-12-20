package org.firstinspires.ftc.teamcode;

import com.pedropathing.api.Paths;
import com.pedropathing.api.PoseFactory;
import com.pedropathing.follower.Follower;
import com.pedropathing.math.Pose;
import com.pedropathing.paths.Path;
import com.qualcomm.robotcore.eventloop.opmode.Autonomous;
import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;

import org.firstinspires.ftc.teamcode.pedro.Constants;
import org.firstinspires.ftc.teamcode.subsystems.GimbalSubsystem;
import org.firstinspires.ftc.teamcode.subsystems.IntakeSubsystem;
import org.firstinspires.ftc.teamcode.subsystems.ShooterSubsystem;
import org.firstinspires.ftc.teamcode.subsystems.ShovelSubsystem;

/**
 * Seven-path autonomous route with the launcher and ball path.
 *
 * ivy is not used: ivy 1.0.0 targets Pedro 2.x (PathChain / com.pedropathing.geometry.Pose), while
 * this project runs Pedro 3.0.2. Paths are followed in sequence until the parametric end.
 *
 * Routine:
 *   1. spin the flywheel to AUTO_TARGET_RPM, wait until it is actually there, first shot
 *   2. path1 with intake on, 3 s dwell at the end
 *   3. path2 with intake on, second shot, shovel down (0.88)
 *   4. path3 with intake on, 3 s dwell; 5 s deadline: if the path has not finished, continue
 *   5. path4, third shot, shovel up (0.08)
 *   6. path5: 1.5 s after the start shovel down; 3 s dwell at the end, same 5 s deadline
 *   7. path6 with intake on, fourth shot (shovel stays down)
 *   8. path7, the last leg
 */
@Autonomous(name = "稳2", group = "Autonomous")
public class AutoPath extends LinearOpMode {

    private enum PathMode { OFF, INTAKE, FIRE }

    private static final double AUTO_TARGET_RPM = 3375.0;
    private static final double FIRE_SECONDS = 1.5;
    private static final double SPIN_UP_TIMEOUT_SEC = 4.0;
    private static final double DWELL_SEC = 3.0;
    private static final double PATH_DEADLINE_SEC = 5.0;
    private static final double SHOVEL_DOWN = 0.88;
    private static final double SHOVEL_UP = 0.08;
    private static final double FIRE_POWER_AUTO = 0.6;
    private static final double FOURTH_RPM = AUTO_TARGET_RPM - 25.0;
    private static final double FIRST_RPM = AUTO_TARGET_RPM - 20.0;
    private static final double FIRST_FIRE_POWER = 0.35;
    private static final double FOURTH_FIRE_POWER = 0.6;

    // Fixed turret directions, degrees CCW from the robot nose (0 = ahead).
    // The turret is physically mirrored left/right, so the two side commands are swapped.
    private static final double AIM_BACK = 179.0;    // behind, 1 deg to the right
    private static final double AIM_BACK_LEFT = 135.0; // third shot: another 5 deg to the right
    private static final double AIM_RIGHT = 85;    // second shot: another 5 deg to the right
    private static final double AIM_LEFT = 85.0;     // fourth shot, 1 deg to the right

    private Follower follower;
    private ShooterSubsystem shooter;
    private IntakeSubsystem intake;
    private ShovelSubsystem shovel;
    private GimbalSubsystem gimbal;

    /** What the intake/feed motors and the blocker are doing right now. */
    private PathMode pathMode = PathMode.OFF;

    /**
     * Whether four balls may end the current path early. Only collection legs that are followed by
     * another path allow it; the legs that end in a shot must reach their endpoint first.
     */
    private boolean fullExitEnabled = true;

    private final PoseFactory poseFactory = PoseFactory.degrees();

    private final Pose start = poseFactory.of(89.4, 131.7, 90);
    private final Pose path1 = poseFactory.of(135.6826, 130.3333, 90);
    private final Pose path1Control1 = poseFactory.of(109.198, 100.7824, 0);
    private final Pose point2 = poseFactory.of(83.3472, 11.3878, 6.1162);
    private final Pose point2Control1 = poseFactory.of(107.838, 104.0103, 0);
    private final Pose point2Control2 = poseFactory.of(124.4761, 17.795, 0);
    private final Pose point3Start = poseFactory.of(83.3472, 11.3878, 0);
    private final Pose point3 = poseFactory.of(96.8777, 15.1882, 270);
    private final Pose point3Control1 = poseFactory.of(89.2253, 45.5255, 0);
    private final Pose point4 = poseFactory.of(94.5511, 16.9771, -85.6457);
    private final Pose point5 = poseFactory.of(128.1349, 95.1789, -11.2417);
    private final Pose point5Control1 = poseFactory.of(119.8212, 20.9603, 0);
    private final Pose point5Control2 = poseFactory.of(102.1585, 100.4414, 0);
    private final Pose point6 = poseFactory.of(94.4563, 19.1362, 22.3605);
    private final Pose point6Control1 = poseFactory.of(103.0956, 100.77, 0);
    private final Pose point6Control2 = poseFactory.of(117.2525, 28.5137, 0);
    private final Pose point7Start = poseFactory.of(94.4563, 19.1362, 45);
    private final Pose point7 = poseFactory.of(128.9734, 51.0957, 180);
    private final Pose point7Control1 = poseFactory.of(122.0926, 17.1871, 0);
    private final Pose point7Control2 = poseFactory.of(99.5102, 63.7631, 0);

    @Override
    public void runOpMode() {
        follower = Constants.create(hardwareMap);
        shooter = new ShooterSubsystem(hardwareMap);
        intake = new IntakeSubsystem(hardwareMap);
        shovel = new ShovelSubsystem(hardwareMap);
        gimbal = new GimbalSubsystem(hardwareMap);

        follower.setPose(start);
        follower.update();
        shooter.setTargetRpm(AUTO_TARGET_RPM);

        telemetry.addLine("AutoPath ready");
        telemetry.update();

        waitForStart();

        intake.startPosition();     // blocker closed
        intake.setFirePower(FIRE_POWER_AUTO);
        shovel.startPosition();     // retracted at 0.08
        gimbal.startPosition();
        gimbal.setFixedFacingDeg(AIM_BACK);   // pre-aim the first shot
        tick();

        // First shot, 10 RPM above the normal target and at 0.5 feed power.
        shooter.setTargetRpm(FIRST_RPM);
        intake.setFirePower(FIRST_FIRE_POWER);
        tick();
        waitForShooter();
        fire();
        intake.setFirePower(FIRE_POWER_AUTO);
        shooter.setTargetRpm(AUTO_TARGET_RPM);   // back to normal for the rest of the route

        // Pre-aim the second shot (right) before path 1, so the turret is there long before path 2 ends.
        gimbal.setFixedFacingDeg(AIM_RIGHT);
        pathMode = PathMode.INTAKE;
        fullExitEnabled = true;
        runPath(path1());
        hold(DWELL_SEC);
        fullExitEnabled = false;      // path 2 ends in a shot: never stop it early
        runPath(path2());
        pathMode = PathMode.OFF;          // stop the intake; no four-ball early exit during the wait
        shovel.setPosition(SHOVEL_DOWN);
        hold(1.0);                        // 1 s after reaching the endpoint, then fire
        waitForShooter();
        fire();

        // Pre-aim the third shot (back, a little to the left) before path 3.
        gimbal.setFixedFacingDeg(AIM_BACK_LEFT);
        pathMode = PathMode.INTAKE;
        fullExitEnabled = true;
        if (runPath(path3(), PATH_DEADLINE_SEC)) hold(DWELL_SEC);
        pathMode = PathMode.OFF;
        runPath(path4());
        shovel.setPosition(SHOVEL_UP);
        // Third shot: this one used to fire while the turret was still turning. Re-issue the aim,
        // let the servo reach it, and wait a further second before opening the gate.
        gimbal.setFixedFacingDeg(AIM_BACK_LEFT);
        waitForShooter();
        hold(1.0);
        fire();

        // Pre-aim the fourth shot (left) before path 5. The shovel drops 1 s into path 5.
        gimbal.setFixedFacingDeg(AIM_LEFT);
        pathMode = PathMode.INTAKE;
        fullExitEnabled = true;
        if (runPath(path5(), PATH_DEADLINE_SEC, 1.0, () -> shovel.setPosition(SHOVEL_DOWN))) {
            hold(DWELL_SEC);
        }
        fullExitEnabled = false;      // path 6 ends in a shot: never stop it early
        runPath(path6());
        shovel.setPosition(SHOVEL_UP);   // retract together with the last shot
        shooter.setTargetRpm(FOURTH_RPM);            // fourth shot 25 RPM slower
        waitForShooter();
        intake.setFirePower(FOURTH_FIRE_POWER);      // fourth shot feed power 0.6
        fire();

        // Path 7: the remaining leg.
        pathMode = PathMode.OFF;
        runPath(path7());

        while (opModeIsActive()) {
            tick();
        }
    }

    /* ==================== one loop ==================== */

    private void tick() {
        follower.update();
        shooter.update();

        intake.update(getRuntime(),
                pathMode == PathMode.FIRE,
                false,
                0.0,
                pathMode == PathMode.INTAKE);
        showTelemetry();
    }

    /** Follows a path until it finishes. */
    private boolean runPath(Path path) {
        return runPath(path, 0.0, -1.0, null);
    }

    /** Follows a path until it finishes or the deadline passes; false when the deadline hit. */
    private boolean runPath(Path path, double deadlineSec) {
        return runPath(path, deadlineSec, -1.0, null);
    }

    /**
     * Follows a path until it finishes or the deadline passes. Optionally runs one action once,
     * actionAtSec after the start of the path.
     */
    private boolean runPath(Path path, double deadlineSec, double actionAtSec, Runnable action) {
        follower.follow(path);
        double t0 = getRuntime();
        boolean actionDone = false;

        tick();
        while (opModeIsActive() && !follower.atParametricEnd()) {
            double elapsed = getRuntime() - t0;
            if (deadlineSec > 0.0 && elapsed >= deadlineSec) return false;
            if (!actionDone && action != null && elapsed >= actionAtSec) {
                action.run();
                actionDone = true;
            }
            tick();
            // Four balls collected: leave this intake leg and go on to the next segment now.
            if (fullExitEnabled && intakeFull()) return true;
        }

        if (!actionDone && action != null) action.run();
        return true;
    }

    /** True when the intake is running and all four ball sensors see a ball. */
    private boolean intakeFull() {
        return pathMode == PathMode.INTAKE && intake.isAllFourBalls();
    }

    /** Waits in place while the mechanisms keep running; leaves at once when four balls are in. */
    private void hold(double seconds) {
        double t0 = getRuntime();
        tick();
        while (opModeIsActive() && getRuntime() - t0 < seconds) {
            if (intakeFull()) return;
            tick();
        }
    }

    /** Waits for the flywheel to reach the target, but never longer than SPIN_UP_TIMEOUT_SEC. */
    private void waitForShooter() {
        double t0 = getRuntime();
        tick();
        while (opModeIsActive() && !shooter.isReady() && getRuntime() - t0 < SPIN_UP_TIMEOUT_SEC) {
            tick();
        }
    }

    /** Runs the ball path in fire mode for FIRE_SECONDS, then closes the blocker again. */
    private void fire() {
        pathMode = PathMode.FIRE;
        double t0 = getRuntime();
        tick();
        while (opModeIsActive() && getRuntime() - t0 < FIRE_SECONDS) tick();
        pathMode = PathMode.OFF;
        tick();
    }

    private void showTelemetry() {
        Pose pose = follower.pose();
        telemetry.addData("x", pose.x());
        telemetry.addData("y", pose.y());
        telemetry.addData("heading", Math.toDegrees(pose.heading()));
        telemetry.addData("炮台可达", gimbal.isTargetReachable() ? "是" : "否");

        if (follower.currentPath() != null) {
            telemetry.addData("Current path distance remaining", follower.distanceToEndpoint());
            telemetry.addData("Path number", follower.pathIndex());
        }

        telemetry.addData("RPM 目标/实际", "%.0f / %.0f", shooter.getTargetRpm(), shooter.getFilteredRpm());
        telemetry.addData("炮台朝向", "%.0f°  偏移 %.1f°",
                gimbal.getLauncherFacingDeg(), gimbal.getGimbalOffsetDeg());
        telemetry.addData("Mode", pathMode);
        telemetry.update();
    }

    /* ==================== paths ==================== */

    public Path path1() {
        return Paths.curve(start, path1Control1, path1).linear(start, path1);
    }

    public Path path2() {
        return Paths.curve(path1, point2Control1, point2Control2, point2).reverseTangent();
    }

    public Path path3() {
        return Paths.curve(point3Start, point3Control1, point3).linear(point3Start, point3);
    }

    public Path path4() {
        return Paths.line(point3, point4).reverseTangent();
    }

    public Path path5() {
        return Paths.curve(point4, point5Control1, point5Control2, point5).tangent();
    }

    public Path path6() {
        return Paths.curve(point5, point6Control1, point6Control2, point6).reverseTangent();
    }

    public Path path7() {
        return Paths.curve(point7Start, point7Control1, point7Control2, point7).linear(point7Start, point7);
    }
}
