package org.firstinspires.ftc.teamcode;

import android.util.Log;

import com.acmerobotics.dashboard.FtcDashboard;
import com.acmerobotics.dashboard.telemetry.MultipleTelemetry;
import com.qualcomm.robotcore.eventloop.opmode.OpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;
import com.qualcomm.robotcore.hardware.AnalogInput;
import com.qualcomm.robotcore.hardware.Servo;

/** 临时测试：把云台舵机依次打到已知位置，同时读电位器电压，标定电压↔位置。 */
@TeleOp(name = "模拟输入测试", group = "Test")
public class AnalogPotTest extends OpMode {

    private static final double[] STEPS = {0.5, 0.4, 0.3, 0.2, 0.1, 0.0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.5};

    private AnalogInput pot;
    private Servo t1, t2;
    private int idx = 0;
    private double stepStart = -1;
    private String table = "";

    @Override
    public void init() {
        telemetry = new MultipleTelemetry(telemetry, FtcDashboard.getInstance().getTelemetry());
        pot = hardwareMap.get(AnalogInput.class, "gimbalPot");
        t1 = hardwareMap.get(Servo.class, "t1");
        t2 = hardwareMap.get(Servo.class, "t2");
        telemetry.addLine("标定开始");
        telemetry.update();
    }

    @Override
    public void start() {
        idx = 0;
        stepStart = -1;
    }

    @Override
    public void loop() {
        if (idx < STEPS.length) {
            if (stepStart < 0) {
                stepStart = getRuntime();
                t1.setPosition(STEPS[idx]);
                t2.setPosition(STEPS[idx]);
            }
            if (getRuntime() - stepStart > 1.2) {
                double v = pot.getVoltage();
                String line = String.format("位置 %.2f -> %.3f V", STEPS[idx], v);
                table += " | " + line;
                Log.i("GIMBAL_POT", line);
                idx++;
                stepStart = -1;
            }
        }
        telemetry.addData("当前步骤", idx + "/" + STEPS.length);
        telemetry.addData("电压V", "%.3f", pot.getVoltage());
        telemetry.addData("标定表", table);
        telemetry.update();
    }
}
