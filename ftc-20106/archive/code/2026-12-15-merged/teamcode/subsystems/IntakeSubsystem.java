package org.firstinspires.ftc.teamcode.subsystems;

import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorEx;
import com.qualcomm.robotcore.hardware.DigitalChannel;
import com.qualcomm.robotcore.hardware.HardwareMap;
import com.qualcomm.robotcore.hardware.Servo;

import org.firstinspires.ftc.robotcore.external.navigation.CurrentUnit;

/**
 * Ball path: intake ("intake"), transit ("transit"), blocker servo and the four ball sensors
 * ("0".."3", normally-closed: state low = ball present).
 *
 * One priority per loop: fire (RT) > stop (LB) > reverse (LT) > intake (RB) > idle. While intaking,
 * the transit motor stops when the first two sensors are full or when the transit motor has drawn
 * more than 3 A for 0.15 s (a jam), and resumes by itself when the jam clears.
 */
public class IntakeSubsystem {
    private static final double TRANSFER_POWER = 1.0;
    private static final double FIRE_TRANSFER_POWER = 0.8;

    private static final double BLOCKER_CLOSED = 0.5;
    private static final double BLOCKER_OPEN = 0.3;

    private static final double STALL_CURRENT_AMPS = 3.0;
    private static final double STALL_CONFIRM_SEC = 0.15;
    private static final double TRIGGER_DEADZONE = 0.01;

    private final DcMotorEx intakeMotor, transitMotor;
    private final Servo blocker;
    private final DigitalChannel ballSensor0, ballSensor1, ballSensor2, ballSensor3;

    private double firePower = FIRE_TRANSFER_POWER;

    private boolean stalled = false;
    private double stallStartTime = -1.0;

    private double intakePower = 0.0;
    private double transitPower = 0.0;
    private double blockerPos = BLOCKER_CLOSED;

    private boolean ball0, ball1, ball2, ball3;
    private boolean ballFull, allFourBalls;

    public IntakeSubsystem(HardwareMap hw) {
        intakeMotor = hw.get(DcMotorEx.class, "intake");
        transitMotor = hw.get(DcMotorEx.class, "transit");
        intakeMotor.setMode(DcMotor.RunMode.RUN_WITHOUT_ENCODER);
        transitMotor.setMode(DcMotor.RunMode.RUN_WITHOUT_ENCODER);
        intakeMotor.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.BRAKE);
        transitMotor.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.BRAKE);
        intakeMotor.setDirection(DcMotor.Direction.REVERSE);
        transitMotor.setDirection(DcMotor.Direction.FORWARD);

        blocker = hw.get(Servo.class, "blocker");

        ballSensor0 = hw.get(DigitalChannel.class, "0");
        ballSensor1 = hw.get(DigitalChannel.class, "1");
        ballSensor2 = hw.get(DigitalChannel.class, "2");
        ballSensor3 = hw.get(DigitalChannel.class, "3");
        for (DigitalChannel s : new DigitalChannel[]{ballSensor0, ballSensor1, ballSensor2, ballSensor3}) {
            s.setMode(DigitalChannel.Mode.INPUT);
        }
    }

    /** Start button: close the blocker (only here, never in init). */
    public void startPosition() {
        blockerPos = BLOCKER_CLOSED;
        blocker.setPosition(blockerPos);
    }

    /**
     * One loop of the ball path.
     *
     * @param fire             RT held: feed into the launcher and open the blocker
     * @param stop             LB held: everything off, blocker closed
     * @param reverseTrigger   LT value 0..1: reverse both motors at that fraction
     * @param intakeRequested  RB held: intake on, transit on unless full or jammed
     */
    public void update(double now, boolean fire, boolean stop, double reverseTrigger, boolean intakeRequested) {
        // Jam detection only matters while intaking; releasing RB clears it.
        if (intakeRequested && !stalled) {
            double current = transitMotor.getCurrent(CurrentUnit.AMPS);
            if (current > STALL_CURRENT_AMPS) {
                if (stallStartTime < 0) {
                    stallStartTime = now;
                } else if (now - stallStartTime >= STALL_CONFIRM_SEC) {
                    stalled = true;
                }
            } else {
                stallStartTime = -1;
            }
        } else if (!intakeRequested) {
            stalled = false;
            stallStartTime = -1;
        }

        ball0 = !ballSensor0.getState();
        ball1 = !ballSensor1.getState();
        ball2 = !ballSensor2.getState();
        ball3 = !ballSensor3.getState();
        ballFull = ball0 && ball1;
        allFourBalls = ball0 && ball1 && ball2 && ball3;

        double nextIntake = 0.0;
        double nextTransit = 0.0;
        double nextBlocker = BLOCKER_CLOSED;

        if (fire) {
            nextIntake = firePower;
            nextTransit = firePower;
            nextBlocker = BLOCKER_OPEN;
        } else if (stop) {
            nextIntake = 0.0;
            nextTransit = 0.0;
            nextBlocker = BLOCKER_CLOSED;
        } else if (reverseTrigger > TRIGGER_DEADZONE) {
            nextIntake = -reverseTrigger * TRANSFER_POWER;
            nextTransit = -reverseTrigger * TRANSFER_POWER;
            nextBlocker = BLOCKER_CLOSED;
        } else if (intakeRequested) {
            nextIntake = TRANSFER_POWER;
            nextTransit = (stalled || ballFull) ? 0.0 : TRANSFER_POWER;
            nextBlocker = BLOCKER_CLOSED;
        }

        intakePower = nextIntake;
        transitPower = nextTransit;
        blockerPos = nextBlocker;
        intakeMotor.setPower(intakePower);
        transitMotor.setPower(transitPower);
        blocker.setPosition(blockerPos);
    }

    /** Power used while firing. Default 0.8; the auto sets it explicitly. */
    public void setFirePower(double power) {
        firePower = power;
    }

    public double getIntakePower() { return intakePower; }
    public double getTransitPower() { return transitPower; }
    public double getBlockerPos() { return blockerPos; }
    public double getBlockerServoPos() { return blocker.getPosition(); }
    public boolean isTransitStalled() { return stalled; }
    public double getTransitCurrentAmps() { return transitMotor.getCurrent(CurrentUnit.AMPS); }

    public boolean isBallFull() { return ballFull; }
    public boolean isAllFourBalls() { return allFourBalls; }
    public boolean hasBall(int index) {
        switch (index) {
            case 0: return ball0;
            case 1: return ball1;
            case 2: return ball2;
            case 3: return ball3;
            default: return false;
        }
    }
}
