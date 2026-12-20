package org.firstinspires.ftc.teamcode.subsystems;

import com.qualcomm.hardware.gobilda.GoBildaPinpointDriver;
import com.qualcomm.robotcore.hardware.HardwareMap;

import org.firstinspires.ftc.robotcore.external.navigation.AngleUnit;
import org.firstinspires.ftc.robotcore.external.navigation.DistanceUnit;
import org.firstinspires.ftc.robotcore.external.navigation.Pose2D;

/**
 * Pinpoint odometry ("od"). Applies the offsets and encoder directions and exposes the field pose.
 *
 * It deliberately does NOT reset the pose: when TeleOp starts right after the autonomous, the
 * Pinpoint keeps the position the auto ended at, so the driver inherits the field coordinates.
 * If the hub is missing the rest of the robot still runs ({@link #isReady()} false).
 */
public class PinpointSubsystem {
    private static final String NAME = "od";
    private static final double X_OFFSET_MM = 88.0;
    private static final double Y_OFFSET_MM = -138.6;

    private final GoBildaPinpointDriver pinpoint;   // null when the hub is missing
    private final boolean ready;

    private boolean poseValid = false;
    private double x = 0.0, y = 0.0, headingDeg = 0.0;
    private String status = "N/A";

    public PinpointSubsystem(HardwareMap hw) {
        GoBildaPinpointDriver p = null;
        try {
            p = hw.get(GoBildaPinpointDriver.class, NAME);
            p.setOffsets(X_OFFSET_MM, Y_OFFSET_MM, DistanceUnit.MM);
            p.setEncoderDirections(
                    GoBildaPinpointDriver.EncoderDirection.REVERSED,
                    GoBildaPinpointDriver.EncoderDirection.REVERSED);
            // No resetPosAndIMU and no start pose: keep the pose from the previous OpMode.
        } catch (Exception e) {
            p = null;
        }
        pinpoint = p;
        ready = p != null;
    }

    /** True when the Pinpoint hub was found in init. */
    public boolean isReady() { return ready; }

    /** Reads the hub and refreshes the pose. The pose is valid as soon as the device is READY. */
    public void update() {
        if (!ready) return;
        pinpoint.update();
        GoBildaPinpointDriver.DeviceStatus deviceStatus = pinpoint.getDeviceStatus();
        status = deviceStatus.toString();

        poseValid = deviceStatus == GoBildaPinpointDriver.DeviceStatus.READY;
        if (poseValid) {
            Pose2D pose = pinpoint.getPosition();
            x = pose.getX(DistanceUnit.INCH);
            y = pose.getY(DistanceUnit.INCH);
            headingDeg = pinpoint.getHeading(AngleUnit.DEGREES);
        }
    }

    /** Writes a pose now (auto debugging). The next update() reads it back. */
    public void setPose(double xIn, double yIn, double headingDeg) {
        if (!ready) return;
        pinpoint.setPosition(new Pose2D(DistanceUnit.INCH, xIn, yIn, AngleUnit.DEGREES, headingDeg));
        x = xIn;
        y = yIn;
        this.headingDeg = headingDeg;
    }

    public boolean isPoseValid() { return poseValid; }
    public double getX() { return x; }
    public double getY() { return y; }
    public double getHeadingDeg() { return headingDeg; }

    /** Device status text, "N/A" before the first update or when the hub is missing. */
    public String getStatus() { return status; }
}
