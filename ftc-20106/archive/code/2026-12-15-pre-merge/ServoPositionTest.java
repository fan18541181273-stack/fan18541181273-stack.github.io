package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;
import com.qualcomm.robotcore.hardware.Servo;

/**
 * 舵机位置测试：把 s0、s1 两个舵机转到 0.5（中点）
 *
 * 用途：确认舵机接线、名称、方向是否正确。
 * 硬件：Control Hub 上的舵机 s0 / s1（Driver Station 配置里的名字必须一致）
 *
 * 操作：Init 时就会把两个舵机设到 0.5；按 Start 后持续保持 0.5。
 *      telemetry 会显示读回的当前位置，方便确认有没有转到位。
 *
 * 注意：舵机位置范围是 0.0 ~ 1.0，0.5 是中间位。
 *      如果某个舵机名字在配置里不存在，程序不会崩，会在屏幕上提示缺哪个。
 */
@TeleOp(name = "舵机位置测试", group = "Test")
public class ServoPositionTest extends LinearOpMode {

    /** 要设置的舵机位置（0.0 ~ 1.0），可在代码里改，也可在 Dashboard 上调 */
    private static final double TARGET_POSITION = 0.5;

    private Servo s0 = null;
    private Servo s1 = null;

    @Override
    public void runOpMode() {

        // 取舵机；找不到就记下来，不要直接崩
        s0 = tryGetServo("s0");
        s1 = tryGetServo("s1");

        // 初始化阶段就设一次，方便上电前检查
        if (s0 != null) s0.setPosition(TARGET_POSITION);
        if (s1 != null) s1.setPosition(TARGET_POSITION);

        telemetry.addLine("舵机位置测试");
        telemetry.addData("目标位置", "%.2f", TARGET_POSITION);
        telemetry.addData("s0", s0 != null ? "已找到" : "未找到（检查配置名）");
        telemetry.addData("s1", s1 != null ? "已找到" : "未找到（检查配置名）");
        telemetry.update();

        waitForStart();

        while (opModeIsActive()) {
            if (s0 != null) s0.setPosition(TARGET_POSITION);
            if (s1 != null) s1.setPosition(TARGET_POSITION);

            telemetry.addData("目标位置", "%.2f", TARGET_POSITION);
            telemetry.addData("s0 当前", s0 != null ? String.format("%.3f", s0.getPosition()) : "—");
            telemetry.addData("s1 当前", s1 != null ? String.format("%.3f", s1.getPosition()) : "—");
            telemetry.update();
        }
    }

    /** 名字不存在时返回 null，而不是让 OpMode 崩掉 */
    private Servo tryGetServo(String name) {
        try {
            return hardwareMap.get(Servo.class, name);
        } catch (Exception e) {
            return null;
        }
    }
}
