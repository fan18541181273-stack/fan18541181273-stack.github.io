package org.firstinspires.ftc.teamcode;

import static com.pedropathing.api.Paths.*;
import com.pedropathing.api.Paths;

import com.pedropathing.api.PoseFactory;
import com.pedropathing.follower.Follower;
import com.pedropathing.math.Pose;
import com.pedropathing.paths.Path;
import com.pedropathing.ivy.Command;
import com.pedropathing.ivy.Scheduler;
import static com.pedropathing.ivy.Scheduler.schedule;
import static com.pedropathing.ivy.commands.Commands.*;
import static com.pedropathing.ivy.groups.Groups.sequential;
import static com.pedropathing.ivy.pedro.PedroCommands.follow;
import com.qualcomm.robotcore.eventloop.opmode.Autonomous;
import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;

import org.firstinspires.ftc.teamcode.pedro.Constants;

/**
 * 路径测试：用 Pedro Pathing Visualizer 里 my_path.pp.json 的 9 段路径做纯路径跟随验证。
 * 本 OpMode 不控制吸球、发射、炮台等机构，只验证路径是否按图示走完。
 *
 * 代码结构与 Visualizer 的 Export -> Export Java code -> Full code 一致，只额外加了
 * Constants 的 import（Visualizer 不知道本工程的 Constants 在 pedro 子包中）。
 */
@Autonomous(name = "路径测试", group = "Autonomous")
public class PathTestAuto extends LinearOpMode {
    private Follower follower;
    private final PoseFactory poseFactory = PoseFactory.degrees();

    private final Pose start = poseFactory.of(86.0508, 135.3862, 90);
    private final Pose path1 = poseFactory.of(132.6826, 130.3333, 90);
    private final Pose path1Control1 = poseFactory.of(109.198, 100.7824, 0);
    private final Pose point2 = poseFactory.of(83.3472, 13.3878, 6.1162);
    private final Pose point2Control1 = poseFactory.of(107.838, 104.0103, 0);
    private final Pose point2Control2 = poseFactory.of(124.4761, 17.795, 0);
    private final Pose path3Start = poseFactory.of(83.3472, 13.3878, 0);
    private final Pose point3 = poseFactory.of(94.8777, 14.6882, 270);
    private final Pose point3Control1 = poseFactory.of(89.2253, 45.5255, 0);
    private final Pose point4 = poseFactory.of(94.5511, 18.9771, -85.6457);
    private final Pose point5 = poseFactory.of(128.6349, 95.1789, -11.2417);
    private final Pose point5Control1 = poseFactory.of(119.8212, 20.9603, 0);
    private final Pose point5Control2 = poseFactory.of(102.1585, 100.4414, 0);
    private final Pose path6Start = poseFactory.of(128.6349, 95.1789, 0);
    private final Pose point6 = poseFactory.of(83.2155, 123.6019, -90);
    private final Pose point6Control1 = poseFactory.of(91.5182, 103.7445, 0);
    private final Pose point7 = poseFactory.of(128.0238, 72.3924, -91.3281);
    private final Pose point7Control1 = poseFactory.of(116.4145, 116.0146, 0);
    private final Pose point7Control2 = poseFactory.of(128.279, 83.4023, 0);
    private final Pose path8Start = poseFactory.of(128.0238, 72.3924, -90);
    private final Pose point8 = poseFactory.of(83.0891, 123.9388, -90);
    private final Pose point8Control1 = poseFactory.of(117.7154, 114.7104, 0);
    private final Pose point9 = poseFactory.of(128.9082, 50.1146, 180);
    private final Pose point9Control1 = poseFactory.of(120.9067, 103.5643, 0);
    private final Pose point9Control2 = poseFactory.of(111.1453, 45.5838, 0);

    // Autonomous routine
    public Command autoRoutine() {
        return sequential(
                follow(follower, path1()),
                follow(follower, path2()),
                follow(follower, path3()),
                follow(follower, path4()),
                follow(follower, path5()),
                follow(follower, path6()),
                follow(follower, path7()),
                follow(follower, path8()),
                follow(follower, path9())
        );
    }

    @Override
    public void runOpMode() {
        Scheduler.reset();
        follower = Constants.create(hardwareMap);
        follower.setPose(start);
        follower.update();

        waitForStart();
        schedule(autoRoutine());

        while (opModeIsActive()) {
            follower.update();
            Scheduler.execute();

            telemetry.addData("x", follower.pose().x());
            telemetry.addData("y", follower.pose().y());
            telemetry.addData("heading", follower.pose().heading());

            if (follower.currentPath() != null) {
                telemetry.addData("Current path distance remaining", follower.distanceToEndpoint());
                telemetry.addData("Path number", follower.pathIndex());
            }

            telemetry.update();
        }
    }

    public Path path1() {
        return Paths.curve(start, path1Control1, path1).linear(start, path1);
    }

    public Path path2() {
        return Paths.curve(path1, point2Control1, point2Control2, point2).reverseTangent();
    }

    public Path path3() {
        return Paths.curve(path3Start, point3Control1, point3).linear(path3Start, point3);
    }

    public Path path4() {
        return Paths.line(point3, point4).reverseTangent();
    }

    public Path path5() {
        return Paths.curve(point4, point5Control1, point5Control2, point5).tangent();
    }

    public Path path6() {
        return Paths.curve(path6Start, point6Control1, point6).linear(path6Start, point6);
    }

    public Path path7() {
        return Paths.curve(point6, point7Control1, point7Control2, point7).tangent();
    }

    public Path path8() {
        return Paths.curve(path8Start, point8Control1, point8).linear(path8Start, point8);
    }

    public Path path9() {
        return Paths.curve(point8, point9Control1, point9Control2, point9).linear(point8, point9);
    }
}
