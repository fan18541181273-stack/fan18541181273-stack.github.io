package org.firstinspires.ftc.teamcode.pedro;

import com.pedropathing.tuning.autotune.Procedure;
import com.pedropathing.tuning.autotune.Tuner;

import org.firstinspires.ftc.teamcode.pedro.procedures.MecanumTuner;
import org.firstinspires.ftc.teamcode.pedro.procedures.PinpointTuner;

/**
 * Pedro Pathing 3 的 AutoTune 调参入口。
 *
 * 每个 @Tuner 方法必须是 public static、无参数、返回 Procedure，否则 AutoTune 扫描时会抛异常。
 * 连上机器人 Wi-Fi 后打开 http://192.168.43.1:10158 ，这里注册的调参程序才会出现在网页上。
 *
 * 顺序：先 MecanumTuner（底盘）→ 再 PinpointTuner（定位）→ 之后才轮到 Foresight / Tests。
 * 每个调参程序跑完会生成一段 Java，把参数粘回 Constants.java。
 */
public class Tuning {

    /** 底盘：转向、刹车、最大速度等 */
    @Tuner
    public static Procedure mecanumTuner() {
        return new MecanumTuner();
    }

    /** 定位：我们用 goBILDA Pinpoint 里程计 */
    @Tuner
    public static Procedure pinpointTuner() {
        return new PinpointTuner();
    }
}
