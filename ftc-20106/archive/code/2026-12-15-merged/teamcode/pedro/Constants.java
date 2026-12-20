package org.firstinspires.ftc.teamcode.pedro;

import com.pedropathing.algorithm.Foresight;
import com.pedropathing.algorithm.ForesightConfig;
import com.pedropathing.controllers.Controller;
import com.pedropathing.follower.Follower;
import com.pedropathing.math.Matrix;
import com.pedropathing.math.Vector2D;
import com.pedropathing.revhub.drivetrains.Mecanum;
import com.pedropathing.revhub.drivetrains.MecanumConfig;
import com.pedropathing.revhub.localizers.PinpointConfig;
import com.pedropathing.revhub.localizers.PinpointLocalizer;
import com.qualcomm.hardware.gobilda.GoBildaPinpointDriver;
import com.qualcomm.robotcore.hardware.DcMotorSimple;
import com.qualcomm.robotcore.hardware.HardwareMap;

import org.firstinspires.ftc.robotcore.external.navigation.DistanceUnit;

public class Constants {
    // Motor names and directions from blue.java. The Localization test confirmed that the robot drives correctly.
    public static MecanumConfig drivetrainConfig = new MecanumConfig(c -> {
        c.frontLeftName.set("lf");
        c.backLeftName.set("lb");
        c.frontRightName.set("rf");
        c.backRightName.set("rb");
        c.frontLeftDirection.set(DcMotorSimple.Direction.FORWARD);
        c.backLeftDirection.set(DcMotorSimple.Direction.FORWARD);
        c.frontRightDirection.set(DcMotorSimple.Direction.REVERSE);
        c.backRightDirection.set(DcMotorSimple.Direction.REVERSE);
        c.manualBrakeMode.set(true);   // as in the team app on the hub (2026-11-11)
    });

    // Offsets from OnBot blue.java (-64 and -126.2 mm). In the Localization test a 180 degree spin moved the position
    // about 1.0 in. The Pinpoint Tuner's -1.107 and -6.476 in moved it 1.34 in.
    public static PinpointConfig localizerConfig = new PinpointConfig(c -> {
        c.name.set("od");
        c.podType.set(GoBildaPinpointDriver.GoBildaOdometryPods.goBILDA_4_BAR_POD);
        c.xPodOffset.set(88 / 25.4);
        c.yPodOffset.set(-138.6 / 25.4);
        c.xPodDirection.set(GoBildaPinpointDriver.EncoderDirection.REVERSED);
        c.yPodDirection.set(GoBildaPinpointDriver.EncoderDirection.REVERSED);
        c.globalDistanceUnit.set(DistanceUnit.INCH);
        c.offsetUnits.set(DistanceUnit.INCH);
    });
    public static ForesightConfig foresightConfig = new ForesightConfig(
            c -> {
                Controller primaryTranslationalForward = Controller.proportional(0.2789189046660325);
                Controller secondaryTranslationalForward = Controller.proportional(0.10305308242370523);
                Controller primaryTranslationalLateral = Controller.proportional(0.3369179804426745);
                Controller secondaryTranslationalLateral = Controller.proportional(0.12448219115932731);

                c.forwardTranslational.set(Controller.piecewise(secondaryTranslationalForward).put(2.5, primaryTranslationalForward));
                c.strafeTranslational.set(Controller.piecewise(secondaryTranslationalLateral).put(2.5, primaryTranslationalLateral));

                c.coast.set(Controller.proportionalFeedforward(0.010911904708302993));
                c.brake.set(Controller.proportionalFeedforward(0.009275119002057543));

                c.headingFeedback.set(Controller.proportional(3.8414965374453507));
                c.headingBrakeCoefficients.set(Vector2D.cartesian(0.055707625379103495, 0.005742330560237647));

                c.linearBrakeCoefficients.set(Matrix.diag(0.1408017054241658, 0.0708243743828025));
                c.quadraticBrakeCoefficients.set(Matrix.diag(0.0011527509771147692, 0.0019795949536442568));

                c.maxAchievableForwardVelocity.set(86.16481344366476);
                c.maxAchievableStrafeVelocity.set(73.04104748059241);
                c.naturalForwardDeceleration.set(26.004635833494493);
                c.naturalStrafeDeceleration.set(53.196005233988686);
            }
    );
    public static Follower create(HardwareMap h) {
        return new Follower(
                new PinpointLocalizer(h, localizerConfig),
                new Mecanum(h, drivetrainConfig),
                new Foresight(foresightConfig)
        );
    }
    // Foresight tuning of the team app that was on the hub on 2026-11-11 (its tested Pedro autos use it; read from the
    // installed APK). The 2026-11-05 tuner values that were here before are in git history.

}
