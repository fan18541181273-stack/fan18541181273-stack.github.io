package org.firstinspires.ftc.teamcode.pedro;

import com.pedropathing.follower.Follower;
import com.qualcomm.robotcore.hardware.HardwareMap;

/**
 * Pedro Pathing 3 的全局配置入口（照抄官方 Quickstart 的骨架）。
 *
 * 现在返回 null，是因为还没有建立"底盘 + Localizer + Foresight"这一套。
 * 等做自动阶段时，按官方 Guide 把它替换成类似：
 *
 *   return new Follower(drivetrain, localizer, foresight);
 *
 * 参考：https://pedropathing.com/docs/pathing/installation
 */
public class Constants {
    public static Follower create(HardwareMap h) {
        // return new Follower(Drivetrain, Localizer, Foresight);
        return null;
    }
}
