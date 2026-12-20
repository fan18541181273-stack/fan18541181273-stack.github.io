package org.firstinspires.ftc.teamcode;

import com.acmerobotics.dashboard.FtcDashboard;
import com.acmerobotics.dashboard.config.Config;
import com.acmerobotics.dashboard.telemetry.MultipleTelemetry;
import com.acmerobotics.dashboard.telemetry.TelemetryPacket;
import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;

/**
 * FTC Dashboard 测试程序，不需要接任何硬件。
 * 1. 部署到机器人，电脑连机器人 Wi-Fi，浏览器打开 http://192.168.43.1:8080/dash
 * 2. 在网页左上角选择 "Dashboard Test" 并运行
 * 3. 在右侧 Configuration 面板里修改 AMPLITUDE / SPEED，Graph 和 Field 会立即跟着变
 */
@Config
@TeleOp(name = "Dashboard Test", group = "Test")
public class DashboardTest extends LinearOpMode {
    public static double AMPLITUDE = 24;   // 圆的半径（英寸）
    public static double SPEED = 1.0;      // 每秒转多少弧度

    @Override
    public void runOpMode() {
        FtcDashboard dashboard = FtcDashboard.getInstance();
        telemetry = new MultipleTelemetry(telemetry, dashboard.getTelemetry());

        telemetry.addLine("准备就绪，按 Start 开始");
        telemetry.update();
        waitForStart();

        double start = getRuntime();
        while (opModeIsActive()) {
            double t = getRuntime() - start;
            double x = AMPLITUDE * Math.cos(SPEED * t);
            double y = AMPLITUDE * Math.sin(SPEED * t);

            // 在场地图上画一个绕圈移动的"机器人"
            TelemetryPacket packet = new TelemetryPacket();
            packet.fieldOverlay()
                    .setStroke("blue")
                    .strokeCircle(x, y, 9);
            dashboard.sendTelemetryPacket(packet);

            // 数字会出现在 Telemetry 面板，也可以在 Graph 面板里画成曲线
            telemetry.addData("x", x);
            telemetry.addData("y", y);
            telemetry.update();
        }
    }
}
