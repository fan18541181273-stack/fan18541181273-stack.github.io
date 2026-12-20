package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.hardware.HardwareMap;

import org.firstinspires.ftc.teamcode.subsystems.DriveSubsystem;
import org.firstinspires.ftc.teamcode.subsystems.GimbalSubsystem;
import org.firstinspires.ftc.teamcode.subsystems.IntakeSubsystem;
import org.firstinspires.ftc.teamcode.subsystems.PinpointSubsystem;
import org.firstinspires.ftc.teamcode.subsystems.ShooterSubsystem;
import org.firstinspires.ftc.teamcode.subsystems.ShovelSubsystem;

/**
 * The whole robot in one place, so TeleOp and auto drive the same code:
 *
 * <pre>
 * Robot bot = new Robot(hardwareMap);   // init(): get hardware only, no servo motion
 * ...
 * bot.start();                          // START: IMU yaw reset, then servos in order
 * </pre>
 *
 * Every loop the caller runs {@link #updateSensorsAndShooter()} (Pinpoint and flywheel) and then the
 * mechanisms it needs. The ball path needs the driver inputs, see
 * {@link IntakeSubsystem#update(double, boolean, boolean, double, boolean)}.
 */
public class Robot {
    public final DriveSubsystem drive;
    public final PinpointSubsystem pinpoint;
    public final ShooterSubsystem shooter;
    public final GimbalSubsystem gimbal;
    public final ShovelSubsystem shovel;
    public final IntakeSubsystem intake;

    public Robot(HardwareMap hw) {
        drive = new DriveSubsystem(hw);
        pinpoint = new PinpointSubsystem(hw);
        shooter = new ShooterSubsystem(hw);
        gimbal = new GimbalSubsystem(hw);
        shovel = new ShovelSubsystem(hw);
        intake = new IntakeSubsystem(hw);
    }

    /**
     * START. Resets the IMU yaw, then seats the servos in the order gimbal -> shovel -> blocker,
     * so they do not all draw current at once.
     */
    public void start() {
        drive.resetYaw();
        gimbal.startPosition();
        shovel.startPosition();
        intake.startPosition();
    }

    /** Pinpoint + flywheel speed loop. Safe to call every loop in TeleOp and auto. */
    public void updateSensorsAndShooter() {
        pinpoint.update();
        shooter.update();
    }

    /** True when the field pose is valid (Pinpoint READY and the start pose has been written). */
    public boolean hasPose() {
        return pinpoint.isPoseValid();
    }
}
