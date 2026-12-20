# 第 3 章 底盘与定位：IMU 场向控制与 Pinpoint 位姿

> **适合谁**：已能读懂 `OpMode` 基本流程、知道 `hardwareMap.get(...)` 是什么的读者；想弄懂“为什么推前摇杆机器人往那个方向走”“Pinpoint 的坐标从哪来”的队员。
> **前置**：第 1 章《FTC 程序全景与运行原理》、第 2 章《读懂我们的比赛程序》。
> **预计阅读**：60–90 分钟（不含上机）。
> **需要**：一台电脑即可完成推导和练习；机器人验证为选做，必须先看本章的“状态”提示。

> **状态先摆在这里**：按 [STATUS.md](../FtcRobotController/reports/STATUS.md#L21-L23)（最后更新 2026-12-17），底盘“代码已合并、未验证”，`AutoCreep` 尚未跑；Pinpoint 相关代码与 Pedro 自动路线也都没有 12-15 之后的上机数据。本章讲的是**当前代码的设计与数学关系**，不是“已经验证成功”的结论。全项目没有相机（[STATUS.md](../FtcRobotController/reports/STATUS.md#L88)）。

---

## 本章学习目标

读完本章，你应该能够：

1. 说清机器人坐标系与场地坐标系的区别、heading 的正方向与单位，以及 `DriveSubsystem` 场向旋转公式的输入和输出。
2. 给定 heading 与摇杆输入，手算机器人系速度、四轮原始功率和归一化后的结果，并解释为什么“每轮单独截断”会改变运动方向。
3. 解释输入死区与 IMU 安装方向配置各自解决什么问题，以及它们各自的副作用。
4. 解释 Pinpoint 的偏移、编码器方向、“不 reset”设计；说明 Auto 与 TeleOp 如何借助同一块 Pinpoint 共享位姿，以及 START 与 SHARE 各改了什么。
5. 至少指出 3 个当前设计的风险或未验证项（例如两套航向基准不自动同步、TeleOp 不写初始位姿、Pinpoint 配置与 Pedro 配置不对称），并给出检查办法。

---

## 先看结论

- **底盘只会“转方向”，不会“自己定位”**：`DriveSubsystem` 只用 Control Hub 的 IMU 读出 yaw，把操作手的场地系输入旋转成机器人系，再做四轮混合；它不读轮子编码器，不校正轮速。
- **Pinpoint 只提供位姿，不参与底盘运动控制**：`PinpointSubsystem` 每圈把 x、y、heading 读出来，给云台自瞄和遥测使用；底盘的方向由 IMU 独立决定。
- **两者共享了“位姿”，但没有共享“航向基准”**：`DriveSubsystem` 在构造和 START 时重置 IMU yaw，`gogogo` 的 SHARE 只写 Pinpoint。两个基准是否一致，目前靠操作手的操作习惯和现场检查，代码没有自动同步。
- **Pinpoint 不 reset 是有意的**：Auto 用 Pedro 把起始位姿写进 Pinpoint，结束后 TeleOp 不重置，于是可以接着 Auto 的终点继续；但 TeleOp 自己不会写初始位姿，单独启动时要么继承旧状态，要么由 SHARE 手动设位姿。
- **本章涉及的底盘、Pinpoint、Pedro 自动路线都还没有这一阶段的完整上机验证**；代码可读、数学可算，但不能当作已验证的现场行为。

---

## 3.1 两套坐标系：机器人系与场地系

在 FTC 里，说“机器人往左走”之前必须先回答一个问题：**往哪个“左”？** 是机器人自己的左，还是场地的左？

### 3.1.1 场地坐标系

本仓库中场地坐标系使用的约定可以从代码反推：

- **x、y 单位是英寸（inch）**，`PinpointSubsystem` 读位姿时明确用了 `DistanceUnit.INCH`（[PinpointSubsystem.java:56–60](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/PinpointSubsystem.java#L56-L60)）。
- **heading（朝向）单位是度**，来自 `pinpoint.getHeading(AngleUnit.DEGREES)`（[PinpointSubsystem.java:60](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/PinpointSubsystem.java#L60)）。
- **heading 从 +x 方向逆时针增加**：这一结论由云台几何反推——自动和手动程序里机器人 `(84, 14)`、heading `90°`、目标 `(84, 58)` 时，目标在 (84, 58) 的正上方；代码算出的“目标相对车头”为 0°，即正前方（推导见第 4 章 [第 4 章：云台几何](04-机构控制与安全-Intake-Gimbal-Shovel.md#43-云台从场地目标到舵机位置)）。这说明 heading 90° 对应 +y 方向。

> **注意**：场地坐标的原点在什么位置、+x 指向哪边，不是代码自动知道的。它由“谁写入了位姿”决定。自动程序通过 `follower.setPose(start)` 写入起始位姿，例如 `AutoPath` 的 `start = (89.4, 131.7, 90°)`（[AutoPath.java:75](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L75)），`AutoCreep` 写的是 `(132, 10, 180°)`（[AutoCreep.java:25](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoCreep.java#L25)）。如果写进去的起始位姿和机器人实际位置不符，之后所有“场地坐标”都只是自洽的假坐标，云台照着 `(84, 58)` 或 `(84, 96)` 瞄也会瞄错。

### 3.1.2 机器人坐标系

机器人坐标系固定在车体上：

- 正前方叫“前”；
- 从车头向右 90° 叫“右”（代码里的正 `strafe`）；
- 正 `turn` 在实际轮速分配中是**顺时针/右转**（下一节会从四轮公式验证）。

操作手看的是场地，摇杆给的是“我希望机器人往场地的哪个方向走”，但电机只能让机器人沿自己的轴走。**场向控制（field-centric）** 的任务就是：用 IMU 读出的朝向，把“场地方向的意图”换算成“机器人自己前后的左右”。

### 3.1.3 先记住“两套航向基准”

这是本章最容易踩的坑，先单独列出：

| 子系统 | 用哪个朝向 | 何时被重置/写入 |
|---|---|---|
| 底盘方向控制 | **IMU yaw** | `DriveSubsystem` 构造时 resetYaw；`Robot.start()` 里再 resetYaw；TeleOp 中按 START 再 resetYaw |
| 云台自瞄、自瞄遥测 | **Pinpoint heading** | Auto 的 `setPose(start)` 写入；TeleOp 中按 SHARE 写 `(84, 14, 90°)` |
| Pedro 自动路径 | Pinpoint heading（通过 Pedro localizer） | Auto 的 `setPose(start)` 写入 |

同一个机器人上有两套“现在朝哪”的答案。它们可以一致，但不是代码自动保证的。后文 3.4 会再回到这个问题。

---

## 3.2 IMU：安装方向、零度和场向旋转

### 3.2.1 为什么要告诉 SDK“IMU 怎么装”

IMU 芯片有自己的 x、y、z 轴，手机/Hub 在机器人上怎么固定，决定了芯片读到的是机器人的哪个方向。FTC 的 `IMU` 需要用一个 `RevHubOrientationOnRobot` 告诉 SDK“Hub 的 logo 朝哪、USB 口朝哪”。本项目的配置是：

```java
imu.initialize(new IMU.Parameters(new RevHubOrientationOnRobot(
        RevHubOrientationOnRobot.LogoFacingDirection.RIGHT,
        RevHubOrientationOnRobot.UsbFacingDirection.BACKWARD)));
imu.resetYaw();
```

（[DriveSubsystem.java:35–39](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/DriveSubsystem.java#L35-L39)）

**这里改错会发生什么**：例如实际 Hub 是 logo 朝上、代码却写成朝右，那么 `getRobotYawPitchRollAngles().getYaw()` 给出的旋转轴和符号都会不对。表现可能是：机器人原地转一个方向，场向旋转却把前进方向转到了另一个方向；或者车头转了 90°，程序以为转了别的角度。**这类问题不是调 PID 能解决的**，必须先核对物理安装和配置。

### 3.2.2 `resetYaw()`：把“当前朝向”定义成 0

`resetYaw()` 只做一件事：把 IMU 当前的 yaw 置为 0（[DriveSubsystem.java:42–47](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/DriveSubsystem.java#L42-L47)）。它在三个位置被调用：

1. `DriveSubsystem` 构造时（[DriveSubsystem.java:39](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/DriveSubsystem.java#L39)）；
2. `Robot.start()` 里，START 按下后（[Robot.java:46–51](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/Robot.java#L46-L51)）；
3. TeleOp 循环里按 START 键，边沿触发（[gogogo.java:134–136](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L134-L136)）。

这意味着代码里的“场地正前方”其实是 **“最近一次 resetYaw 时机器人车头所指的方向”**。如果机器人初始化时车头朝向场地 +y，按下 START 后推前摇杆，机器人就会沿场地 +y 走，而不是沿 +x。**这不一定是错误**：很多队伍就是让“场地前”等于“开局时车头方向”。但你必须知道它和 Pinpoint 的 heading 不是同一个基准。

> **驾驶中的注意事项**：START 按钮会重新定义“前”。在比赛中行驶时误按 START，会把当前车头方向当成新的场地前，操作手感会突然旋转，可能出现“我往前推，车却往斜前方走”的惊险一幕。这是当前按键设计的一个风险，不属于底盘算法错误。

### 3.2.3 场向旋转的公式

`gogogo` 每圈这样调用：

```java
bot.drive.driveFieldCentric(
        -gamepad1.left_stick_y,
        gamepad1.left_stick_x,
        gamepad1.right_stick_x);
```

（[gogogo.java:80–84](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L80-L84)）

其中 `-left_stick_y` 把“摇杆上推为负”翻成“前推为正”，`left_stick_x` 正值为右，`right_stick_x` 控制转向。

`DriveSubsystem` 的核心只有几行（[DriveSubsystem.java:55–60](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/DriveSubsystem.java#L55-L60)）：

```java
double yaw = yawRadians();
double cos = Math.cos(yaw);
double sin = Math.sin(yaw);

double strafeRobot = strafe * cos + drive * sin;
double driveRobot = -strafe * sin + drive * cos;
```

这里 `yaw` 用弧度（`getYaw(AngleUnit.RADIANS)`），不是度。把场地系意图 `(drive 前, strafe 右)` 变成机器人系 `(driveRobot 前, strafeRobot 右)`，数学上就是一次坐标旋转。约定为“heading 逆时针为正、strafe 正为右”时，上式与标准二维旋转一致；若把 yaw 符号或 strafe 方向理解反了，前进或平移方向就会反掉。**这是全章第一号符号陷阱。**

旋转之后，`turn` 不参与坐标旋转，直接进入四轮混合。转向是机器人自己的事，和“车头朝哪”无关。

### 3.2.4 为什么底盘不用 Pinpoint heading

设计上的分工是：

- `DriveSubsystem` 只依赖 Control Hub 内置 IMU 的 yaw，不依赖 Pinpoint 是否在线、是否 READY、x/y 是否有效；
- Pinpoint 失效时，机器人仍能驾驶（只是云台不能用位姿自瞄），这符合 `PinpointSubsystem` 注释中“missing hub 时机器人其余部分仍能运行”的设计（[PinpointSubsystem.java:10–16](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/PinpointSubsystem.java#L10-L16)）。

代价是：两套朝向来源不同，彼此不会自动修正。选哪个做驱动基准是设计取舍，不是“IMU 一定比 Pinpoint 准”的结论——本章没有两者精度对比的实测数据。

---

## 3.3 死区与归一化

### 3.3.1 死区：小于 0.05 就当作没推

```java
private static final double STICK_DEADZONE = 0.05;

private static double deadzone(double v) {
    return Math.abs(v) < STICK_DEADZONE ? 0.0 : v;
}
```

（[DriveSubsystem.java:16](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/DriveSubsystem.java#L16)、[DriveSubsystem.java:96–98](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/DriveSubsystem.java#L96-L98)）

它分别作用于 `drive`、`strafe`、`turn`，在坐标旋转之前（[DriveSubsystem.java:51–53](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/DriveSubsystem.java#L51-L53)）。规则是“**绝对值小于 0.05 → 0；否则保留原值**”，不是一个平滑映射。

- `0.049` → `0`
- `0.05` → `0.05`（判断条件是 `<`，不是 `<=`）
- `0.06` → `0.06`

也就是说，在 0.05 附近输出有一个**小跳变**。好处是简单、抖动消失；代价是摇杆在临界附近会有一点点“一顿一顿”的感觉，而且小摇杆量直接被丢掉，不能做精准慢速控制。更大的隐患是：它只去除零漂，不做比例重映射，所以 `0.06` 并不会被放大成接近 0 的百分比。若想要更细腻的操控，常见做法是把 `[0.05, 1]` 重新映射到 `[0, 1]`；当前代码没有这么做。

### 3.3.2 四轮混合

旋转后的机器人系意图按以下式子分配到四个轮子（[DriveSubsystem.java:62–65](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/DriveSubsystem.java#L62-L65)）：

```text
fl = driveRobot + strafeRobot + turn      // 左前
fr = driveRobot - strafeRobot - turn      // 右前
bl = driveRobot - strafeRobot + turn      // 左后
br = driveRobot + strafeRobot - turn      // 右后
```

注意几个事实：

- `lf/lb` 设为 `FORWARD`，`rf/rb` 设为 `REVERSE`（[DriveSubsystem.java:30–33](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/DriveSubsystem.java#L30-L33)）。所以“正功率”对左右轮来说物理转向相反，**代码中四轮同号即前进，斜对角同号即平移**。
- 前进时四轮都是 `+`；右移时 `fl`/`br` 正、`fr`/`bl` 负；`turn` 为正时 `fl`/`bl` 正、`fr`/`br` 负，即左侧向前、右侧向后，机器人**顺时针**转。右摇杆向右推是 `turn` 正，符合“右推右转”的习惯。
- 轮子方向配置若改错，例如某轮未设 `REVERSE`，那么同样的公式会让它物理反转，前后或转向马上出错。

### 3.3.3 归一化：不超 1，还要保持比例

```java
double max = Math.max(Math.max(Math.abs(fl), Math.abs(fr)), Math.max(Math.abs(bl), Math.abs(br)));
if (max > 1.0) {
    fl /= max;
    fr /= max;
    bl /= max;
    br /= max;
}
```

（[DriveSubsystem.java:67–73](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/DriveSubsystem.java#L67-L73)）

电机功率（`setPower`）的有效范围是 −1 到 1。当四个轮子的“原始需求”超过 1 时，直接分别截断到 ±1 会改变各轮之间的比例，从而改变合成运动。当前代码用**四轮共同除以同一个 max**，保留比例、只缩整体速度。这是这段代码最值得学习的一个细节。

注意：

- 只有 `max > 1.0` 时才缩放；最大绝对值不超过 1 时原样输出。
- 这套缩放**同时缩小平移和转向**，没有“转向优先”或“平移优先”。
- 归一化发生在混合之后，所以输入死区、旋转、混合、归一化的先后顺序不能随意交换。
- `setWheelPowers(fl, fr, bl, br)` 明确说明“直接给轮子功率，不做场向旋转、不做归一化”（[DriveSubsystem.java:81–87](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/DriveSubsystem.java#L81-L87)），只应该在自动调试时用，不能给操作手用。

---

## 3.4 Pinpoint：偏移、方向、不 reset 与共享位姿

### 3.4.1 发生了什么

```java
p = hw.get(GoBildaPinpointDriver.class, NAME);
p.setOffsets(X_OFFSET_MM, Y_OFFSET_MM, DistanceUnit.MM);
p.setEncoderDirections(
        GoBildaPinpointDriver.EncoderDirection.REVERSED,
        GoBildaPinpointDriver.EncoderDirection.REVERSED);
// No resetPosAndIMU and no start pose: keep the pose from the previous OpMode.
```

（[PinpointSubsystem.java:31–37](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/PinpointSubsystem.java#L31-L37)）

- **名字**：硬件配置里叫 `"od"`（[PinpointSubsystem.java:18](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/PinpointSubsystem.java#L18)，以及 [技术档案](../docs/技术档案.md)）。
- **偏移**：`X_OFFSET_MM = 88.0`、`Y_OFFSET_MM = -138.6`（[PinpointSubsystem.java:19–20](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/PinpointSubsystem.java#L19-L20)），单位毫米，传给 `setOffsets(..., DistanceUnit.MM)`。
- **编码器方向**：两路都是 `REVERSED`。
- **不 reset**：没有 `resetPosAndIMU()`，也没有写起始位姿。

### 3.4.2 偏移量和方向为什么这么重要

按 FTC SDK 中 `GoBildaPinpointDriver.setOffsets` 的注释，X 偏移是“X（前后）测距轮相对跟踪点的横向距离，**偏左为正**”，Y 偏移是“Y（左右）测距轮相对跟踪点的纵向距离，**偏前为正**”。这是 SDK 的符号约定，不是本仓库发明的。

本仓库的值：

- X = +88.0 mm（X 测距轮在跟踪点左侧 88 mm）；
- Y = −138.6 mm（Y 测距轮在跟踪点后方 138.6 mm）。

两个单位换算：

```text
88.0 mm ÷ 25.4 = 3.4646 in
-138.6 mm ÷ 25.4 = -5.4567 in
```

`pedro/Constants.java` 里用的正是 `88 / 25.4` 和 `-138.6 / 25.4`，并把 `offsetUnits` 设为英寸（[Constants.java:35–44](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/pedro/Constants.java#L35-L44)）。同一个几何量在两套代码里用了不同单位表示，**单位不是“大约”的事**：`setOffsets` 接收的是带单位参数；写错单位会直接给机器人一个错了几十倍的几何模型。

如果偏移的符号或数值错了，最直观的症状是：**原地旋转时，x/y 会跟着漂**。因为 Pinpoint 用测距轮位移和陀螺旋转来推算车体中心；旋转时，测距轮绕着中心走过的弧长包含“偏移臂”的贡献，模型不对就会误判为车体平移。仓库里对这一点只有注释记录，没有当前配置的完整验证数据：

- `Constants.java` 注释记录了 Localization test 中 180° 旋转后位置漂约 1.0 in，并提到 OnBot 的旧偏移值（−64、−126.2 mm）；同一注释还写 Pinpoint Tuner 的另一组值（`-1.107`、`-6.476 in`）下漂约 1.34 in。注释没有清楚写明 1.0 in 对应的是哪一组偏移，引用时要保留这个不确定性（[Constants.java:33–34](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/pedro/Constants.java#L33-L34)）。
- 当前使用的配置是 88/−138.6 mm；`STATUS.md` 没有记录在当前底盘上用这套值做旋转漂移测试的结果（[STATUS.md](../FtcRobotController/reports/STATUS.md#L21-L23) 只说底盘未验证）。

**结论**：偏移是一个要用实验“转圈看漂不漂”来标定的参数，不是抄一次就永远对的常量。

### 3.4.3 “不 reset”的意图与代价

`PinpointSubsystem` 的类注释把意图写得很直接：TeleOp 在自动之后立即启动时，Pinpoint 保留自动结束时的位置，操作手直接继承场地坐标；如果 Hub 缺失，机器人其余部分仍能运行（[PinpointSubsystem.java:10–16](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/PinpointSubsystem.java#L10-L16)）。

共享位姿需要满足几个条件：

1. **同一块 Pinpoint**。Auto 与 TeleOp 都以 `"od"` 这个名字取设备。
2. **位置寄存器没有被重置**。TeleOp 的 `PinpointSubsystem` 构造时不调用 `resetPosAndIMU()`，也不写起始位姿。
3. **Auto 曾经写入过可信的起始位姿**，并且之后轮子没有打滑、机器人没有被搬动。
4. **Auto 与 TeleOp 的偏移/方向配置一致**。本仓库两边都写 88/−138.6 mm、两路 `REVERSED`。

还有一条不应忽略：Pinpoint 的位姿是“自洽”的相对量。它并不知道真实场地上 `(0,0)` 在哪；所谓 `(84, 58)` 只有在“写入的起始位姿确实对应真实摆放”时才代表真实目标。仓库里 Auto 的各种起始位姿分别不同（AutoPath 89.4/131.7、AutoCreep 132/10、PathTestAuto 86.05/135.39），所以**不同自动程序之间不应随意混用其结束位姿**。

### 3.4.4 SHARE 与 START 分别改了什么

TeleOp 中：

```java
if (startEdge.rose(gamepad1.start)) bot.drive.resetYaw();
if (shareEdge.rose(gamepad1.share)) bot.pinpoint.setPose(84.0, 14.0, 90.0);
```

（[gogogo.java:134–136](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L134-L136)）

- **START** → 只重置 **IMU yaw**。它让“底盘认为的场地前”变成当前车头方向；不改变 Pinpoint 的 x/y/heading。
- **SHARE** → 只写 **Pinpoint 位姿**为 `(84, 14, 90°)`。它不重置 IMU，也不检查机器人是不是真的在 `(84,14)`、是不是真的朝 90°。它通过 `PinpointSubsystem.setPose` 写入（[PinpointSubsystem.java:65–71](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/PinpointSubsystem.java#L65-L71)）；而这个方法的 Javadoc 写的是 “auto debugging”，在当前 TeleOp 中实际也被 SHARE 使用，注释已经落后于用途。
- 两者都不判断机器人是否静止。边走边按 SHARE，位姿会在运动中被突然“瞬移”到 `(84,14,90°)`，接下来云台目标和半场选择会跟着跳变。**SHARE 应只在机器人确实位于该已知位姿且静止时按。**

于是用户必须回答：我按 START 的时候，车头朝向是不是我愿意当作“场地前”的方向？我按 SHARE 的时候，机器人是不是真的在 `(84,14)`、朝 90°？目前代码不校验，全靠操作手。

### 3.4.5 位姿有效性：`READY` 才算数

`update()` 只有在 Pinpoint 设备状态是 `READY` 时才更新 x/y/heading，其他状态只更新状态字符串（[PinpointSubsystem.java:48–62](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/PinpointSubsystem.java#L48-L62)）：

```java
pinpoint.update();
GoBildaPinpointDriver.DeviceStatus deviceStatus = pinpoint.getDeviceStatus();
status = deviceStatus.toString();

poseValid = deviceStatus == GoBildaPinpointDriver.DeviceStatus.READY;
if (poseValid) {
    Pose2D pose = pinpoint.getPosition();
    x = pose.getX(DistanceUnit.INCH);
    ...
}
```

这意味着：

- Hub 没接、I2C 读失败、测距轮未检测、初始化未完成等情况下，`isPoseValid()` 为 false；
- 底盘仍然可以开（不依赖它）；
- 云台在 `poseValid == false` 时不会更新目标/舵机（见第 4 章）；
- 遥测中的 x/y/heading 可能是上一次有效值（或初始 0），看到 `Pinpoint` 状态不是 READY 时不要相信这些数。

### 3.4.6 Pedro 本地化在这里扮演什么角色

本章只需要知道“交接”这一层，自动路径的细节留给第 6 章：

- Pedro 的 `Follower` 用同一个 `"od"` 设备和同样的偏移、方向、`goBILDA_4_BAR_POD` 配置（[Constants.java:35–44](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/pedro/Constants.java#L35-L44)）。
- 自动程序执行 `follower.setPose(start)`，把起始位姿写给 Pinpoint localizer（例如 [AutoPath.java:98–105](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L98-L105)、[AutoCreep.java:29–32](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoCreep.java#L29-L32)）。
- TeleOp **不创建 Pedro Follower**，只创建 `Robot` 里的 `PinpointSubsystem`；后者不 reset，只读取。于是 TeleOp 的 x/y/heading 就是 Pinpoint 寄存器里 Auto 结束时留下的值（或 SHARE 重写的值）。
- 自动与 TeleOp 的偏移/方向目前数值相同，但这是**两份重复的配置**；以后改了一处忘了另一处，就会造成同一块 Pinpoint 在两套程序里几何模型不一致。这里还能看到一个配置不对称：TeleOp 的 `PinpointSubsystem` 没有显式设置 pod 类型/编码器分辨率，而 Pedro localizer 会设置（[Constants.java:36–37](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/pedro/Constants.java#L36-L37)）。

> **库层核对（不在本仓库源码内）**：本仓库依赖的 Pedro `revhub` 3.0.2 中，`PinpointLocalizer` 构造时会设置偏移、pod 类型/分辨率、编码器方向，然后调用 reset；其默认 `resetMode` 是 `RECALIBRATE_IMU`，**只重标定陀螺，不清位置**。自动程序随后又用 `follower.setPose(start)` 覆盖位置。升级依赖时这一点需要复核；它不是本仓库可以长期保证的行为。

### 3.4.7 一个必须指出的一致性问题

按当前代码：

1. `gogogo` 的底盘方向控制用的是 **IMU yaw**。`DriveSubsystem` 在构造/START 时重置它。
2. `gogogo` 的云台用的是 **Pinpoint heading**（[gogogo.java:118–124](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L118-L124)）。
3. START 只改 IMU；SHARE 只改 Pinpoint。

因此在 Auto 刚结束后的常见场景里：假设 Auto 结束时机器人 heading 为 90°，TeleOp 构造时 IMU yaw 被清成 0，于是“底盘的前”= 实际 90° 方向；Pinpoint 的 heading 仍是 90°。推杆时车沿 90° 方向走，云台也按 Pinpoint 的 90° 算相对角——**在这种情况下两者恰好在物理上是协调的**，但“底盘的场地前”并不等于“Pinpoint 坐标的 +x”。再按一次 START，底盘基准又变成当时车头；Pinpoint 则完全不变。若操作手把“底盘前”理解成“Pinpoint 的 +x”，按遥控器往“前”推时就会走错方向。

更隐蔽的情形是：SHARE 在机器人实际不在 `(84,14,90°)` 时被按下，Pinpoint 的坐标被改，IMU 基准没变；此后驱动方向和云台目标所用的场地系关系错位，表现出来就是“自瞄虽然跟着 Pinpoint 动了，但车走的‘前’和云台理解的场地不一致”。

**目前没有代码把这两套基准同步起来**。上机前至少要做到：

- 在机器人静止、位于已知朝向时按 START，并明确告诉操作手“场地前”是哪一边；
- 只在机器人确实位于 `(84,14)` 且朝 90° 时才按 SHARE；
- 每次 OpMode 切换或机器人被搬动后，先看遥测的 Pinpoint 状态和位姿，再决定是否需要 SHARE；
- 把“是否以 Pinpoint heading 作为唯一航向基准”作为后续改进问题（这会改变底盘对 Pinpoint 的依赖，需要设计失效时的降级策略）。

---

## 3.5 把数算一遍

### 算例 1：heading = 30°，前推

输入：`drive = 1, strafe = 0, turn = 0`，`yaw = 30°`，`cos = 0.866`，`sin = 0.5`。

```text
strafeRobot = 0 * 0.866 + 1 * 0.5   = 0.5
driveRobot  = -0 * 0.5 + 1 * 0.866 = 0.866
```

机器人向“自己前方 0.866、自己右方 0.5”运动。因为车头相对场地 +x 逆时针转了 30°，场地 +x 方向在机器人看来是偏右 30°，所以前推时出现正的右向分量——方向正确。四轮原始功率为 `fl=1.366, fr=0.366, bl=0.366, br=1.366`，`max=1.366`，归一化后左前/右后为 1、其余约 0.268。

常用对照表（只列平移；`turn=0`）：

| heading | 前推 `(driveRobot, strafeRobot)` | 右推 `(driveRobot, strafeRobot)` |
|---|---|---|
| 0° | (1, 0) | (0, 1) |
| 30° | (0.866, 0.5) | (−0.5, 0.866) |
| 90° | (0, 1) | (−1, 0) |
| 180° | (−1, 0) | (0, −1) |
| −90° | (0, −1) | (1, 0) |

这张表建议自己手算一遍，不查代码。

### 算例 2：归一化为什么不能“每轮各自截断”

输入：`driveRobot = 0.8, strafeRobot = 0.5, turn = 0.3`（上述旋转后的值）。

```text
fl = 0.8 + 0.5 + 0.3 = 1.6
fr = 0.8 - 0.5 - 0.3 = 0.0
bl = 0.8 - 0.5 + 0.3 = 0.6
br = 0.8 + 0.5 - 0.3 = 1.0
max = 1.6
```

归一化后：`fl = 1.0`、`fr = 0.0`、`bl = 0.375`、`br = 0.625`。若错误地每轮单独截断，则结果是 `1.0, 0.0, 0.6, 1.0`；与共用分母相比，`fl : bl` 从 `1 : 0.375` 变成 `1 : 0.6`，转向和前进的合成比例被篡改，机器人会偏离操作手想要的路径。**共用分母是刻意设计。**

### 算例 3：偏移的单位

`X_OFFSET_MM = 88.0`，若误把它当作英寸传给 `setOffsets`（或用 `DistanceUnit.INCH` 去传 88），那相当于 2235 mm，比整车尺寸还大，旋转时的位置估计会离谱到无法使用。请始终看清 `setOffsets` 的第三个参数在 `PinpointSubsystem` 中是 `DistanceUnit.MM`（[PinpointSubsystem.java:33](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/PinpointSubsystem.java#L33)），而在 `Constants` 中是 `offsetUnits = INCH`（[Constants.java:42–43](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/pedro/Constants.java#L42-L43)）。

### 算例 4：位姿误差对瞄准方向的影响

假设机器人确实在 `(84, 14)`、heading 90°，目标 `(84, 58)`，则：

```text
dx = 0, dy = 44 in
目标场地角 = atan2(44, 0) = 90°
目标相对车头 = 90° - 90° = 0°（正前方）
距离 = 44 in
```

若 heading 读成 0°（例如误用未同步的 IMU yaw 去算云台），相对角就变成 90°，云台会以为目标在正左——舵机会被要求转到完全不同的位置。若 heading 有 1° 的误差，在 44 in 距离上横向偏差约 `44 × sin 1° ≈ 0.77 in`；5° 误差约 3.8 in。这是几何估算，不是弹着散布实测；它足以说明为什么“航向基准”这种看不见的东西值得反复检查。

### 算例 5：Auto 结束后的共享位姿

假设 Auto 用 `AutoPath` 运行，按它声明的起始位姿 `(89.4, 131.7, 90°)` 开始，结束时 Pedro 报 `(100.0, 40.0, 0°)`（数值仅作示意，不代表任何实测结果）。随后启动 `gogogo`：

- `gogogo.init()` 构造 `Robot`：`DriveSubsystem` 重置 IMU yaw；`PinpointSubsystem` 重新设置偏移/方向，但不 reset 位置；
- 此时 TeleOp 的云台目标会把 x=100.0、y=40.0、heading=0° 当作当前状态来计算；如果 Auto 的起点声明和实际摆放一致，这个位姿就有意义；
- 若操作手想要一个已知基准，只能在机器人静止于 `(84,14,90°)` 时按 SHARE；按 START 只会重置 IMU，不会把 Pinpoint 拉回 90°。

自动路线本身未验证，所以“Auto 结束位姿是否准确”目前也不能当作事实；这一示例只说明**共享机制的数据流**，不是实测结果。

---

## 3.6 精读代码

下面每个摘录都不超过 15 行；先看摘录，再对照完整文件中的上下文。

### 精读 1：IMU 安装与初始化

```java
imu = hw.get(IMU.class, "imu");
imu.initialize(new IMU.Parameters(new RevHubOrientationOnRobot(
        RevHubOrientationOnRobot.LogoFacingDirection.RIGHT,
        RevHubOrientationOnRobot.UsbFacingDirection.BACKWARD)));
imu.resetYaw();
```

（[DriveSubsystem.java:35–39](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/DriveSubsystem.java#L35-L39)）

逐行看：

- `hw.get(IMU.class, "imu")`：按 Driver Station 配置名取 IMU。若配置里没叫 `imu`，这里会抛异常，程序在 init 阶段就失败；这是“先核对硬件配置名”的典型原因。
- `initialize(new IMU.Parameters(...))`：告诉 SDK 安装方向。`LogoFacingDirection.RIGHT`、`UsbFacingDirection.BACKWARD` 必须和 Hub 在车上的实际姿态一致。注释没有解释为什么选这个方向；改机构后一定要复核。
- `resetYaw()`：把当前朝向设为 0。构造时调用一次，但正式比赛时 `Robot.start()` 会再调一次；真正决定“场地前”的是按下 START 后的那次。

### 精读 2：场向旋转与四轮混合

```java
        drive = deadzone(drive);
        strafe = deadzone(strafe);
        turn = deadzone(turn);

        double yaw = yawRadians();
        double cos = Math.cos(yaw);
        double sin = Math.sin(yaw);

        double strafeRobot = strafe * cos + drive * sin;
        double driveRobot = -strafe * sin + drive * cos;

        double fl = driveRobot + strafeRobot + turn;
        double fr = driveRobot - strafeRobot - turn;
        double bl = driveRobot - strafeRobot + turn;
        double br = driveRobot + strafeRobot - turn;
```

（[DriveSubsystem.java:51–65](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/DriveSubsystem.java#L51-L65)）

- 前三行：三个输入分别先过去死区；注意 `turn` 也过死区，然后不参与旋转。
- `yawRadians()`：读 IMU yaw，单位弧度（[DriveSubsystem.java:45–47](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/DriveSubsystem.java#L45-L47)）。如果把度直接塞进 `Math.cos`，结果完全错误。
- `cos`/`sin`：只依赖朝向，与摇杆无关。
- `strafeRobot`、`driveRobot`：将输入转到机器人系；正 `strafeRobot` 是机器人右侧。
- 四轮：`fl/fr/bl/br` 分别是左前、右前、左后、右后的原始功率，不是电机命令的正负含义本身——电机方向已经通过 `setDirection` 处理过。
- `turn` 单独加在左右两侧，不随 yaw 旋转。

### 精读 3：归一化

```java
        double max = Math.max(Math.max(Math.abs(fl), Math.abs(fr)), Math.max(Math.abs(bl), Math.abs(br)));
        if (max > 1.0) {
            fl /= max;
            fr /= max;
            bl /= max;
            br /= max;
        }
```

（[DriveSubsystem.java:67–73](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/DriveSubsystem.java#L67-L73)）

- `Math.max` 的嵌套取四个绝对值的最大值；负功率的绝对值也被计入，倒车满速同样会触发缩放。
- 只判断 `> 1.0`，等于 1 时不缩放；不会出现 `max=0` 的除零问题，因为条件已排除。
- 四轮使用同一个 `max`，这是保留比例的关键。

### 精读 4：Pinpoint 构造时做了什么、没做什么

```java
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
```

（[PinpointSubsystem.java:29–43](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/PinpointSubsystem.java#L29-L43)）

- `try/catch`：不仅 `hw.get` 失败会被捕获，后面的设置调用异常也会让 `p` 变成 `null`、`ready=false`。这保证 Pinpoint 故障不会让整场 init 崩溃。
- `setOffsets`：单位是毫米；88、−138.6 对应“左 88 mm、后 138.6 mm”。
- `setEncoderDirections`：两路都反；这里没有显式设置 pod 类型/编码器分辨率，依赖 Pinpoint 中已有的配置或固件默认；而 Pedro localizer 会显式设置 pod 类型（[Constants.java](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/pedro/Constants.java#L36-L37)）。这是配置上的一处不对称，TeleOp 单独重新上电时是否仍正确，仓库没有上机记录。
- 注释：明确不 reset、不写起始位姿。
- 注意 `catch (Exception e)` 吞掉了异常原因；只有 `ready=false` 和遥测“未配置/未找到”能告诉操作手出了问题，看不到具体是哪条 I²C 命令失败。

### 精读 5：位姿读取的“有效”门槛

```java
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
```

（[PinpointSubsystem.java:49–61](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/PinpointSubsystem.java#L49-L61)）

- 先 `update()` 再读状态和位姿，顺序不能反。
- 只有状态字符串等于 `READY` 才更新数值；其他故障状态保留旧值，但 `isPoseValid()` 会变 false。
- 单位分别是英寸和度；`PinpointSubsystem.setPose` 也接受英寸、度（[PinpointSubsystem.java:65–71](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/PinpointSubsystem.java#L65-L71)），不要在两层之间再换算一次。
- `getDeviceStatus()` 的具体枚举含义可在 SDK 驱动源码中查到；本章只用到“是否 READY”，不依赖具体故障码。

### 精读 6：两个“复位”入口

```java
        if (startEdge.rose(gamepad1.start)) bot.drive.resetYaw();
        if (shareEdge.rose(gamepad1.share)) bot.pinpoint.setPose(84.0, 14.0, 90.0);
```

（[gogogo.java:134–136](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L134-L136)）

- `Edge.rose` 确保按住只触发一次（[Edge.java](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/common/Edge.java#L4-L14)）。
- START 只改 IMU；SHARE 只改 Pinpoint；没有哪一行把两者同步。
- SHARE 的 `(84, 14, 90°)` 是硬编码的“已知位姿”，不是从传感器校验出来的。

---

## 3.7 这套程序厉害在哪

这里说的“厉害”指**具体设计值得学习**，不表示“已经验证得很完善”。

1. **把“驱动用的朝向”和“定位用的位姿”拆成两个独立依赖**。底盘只用 IMU，Pinpoint 缺失时机器人仍可驾驶；云台用 Pinpoint 时同时检查 pose 是否有效。代码用 `try/catch` 把 Pinpoint 的失败局部化在 `PinpointSubsystem` 内（[PinpointSubsystem.java:29–43](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/PinpointSubsystem.java#L29-L43)），并用 `isReady()` / `isPoseValid()` 把故障传给上层，而不是让整个程序在 init 崩掉。这种“分层降级”对比赛现场很有价值。
2. **不 reset 的设计 + SHARE 兜底**。Auto 结束后的位姿可以自然延续，减少了 TeleOp 重新摆位、重新对各坐标系的成本；同时保留 `setPose(84, 14, 90°)` 这个人工复位入口。代码注释明确写出了意图（[PinpointSubsystem.java:10–16](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/PinpointSubsystem.java#L10-L16)）。共享位姿的**机制**在代码层面成立，但“实际切换 OpMode 后位姿是否正确”还需要上机验证。
3. **归一化共用分母**。四轮除以同一个 max，而不是各自截断（[DriveSubsystem.java:67–73](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/DriveSubsystem.java#L67-L73)）。这让机器人在摇杆打满、平移和转向叠加时仍沿着操作手想要的合成方向走，只是整体慢一点。这个细节对新手尤其有启发：**保护执行器不能破坏控制向量的比例**。
4. **配置的“双保险”意识**：自动与 TeleOp 的 Pinpoint 偏移/方向数值一致，且自动会用 Pedro 再设置一次分辨率（[Constants.java:35–44](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/pedro/Constants.java#L35-L44)）。不足是两份重复常量没有单一来源、存在未来漂移风险；但在当前状态下，这至少比两边随便写不同数更有利于共享位姿。

---

## 3.8 新手常见错误

| 现象 | 常见原因 | 怎么查 |
|---|---|---|
| 场向控制方向明明“应该往前”，机器人却斜着走 | IMU 安装方向配置与实物不符；`LogoFacing`/`UsbFacing` 写反 | 对照 Hub 在车上的实际朝向；原地转 90°，看遥测/行为是否匹配 |
| 按一次 START 后，机器人前进方向突然变了 | START 重新定义了 IMU 的 0°；操作手把“场地前”理解成场地轴 | 这是代码行为，不是故障；约定好重设时机，避免行驶中误按 |
| 机器人行驶正常，但云台总是偏 | 操作手按了 SHARE 但机器人不在 `(84,14,90°)`；或自动起点声明与实际摆放不符 | 看 Pinpoint x/y/heading 和实际位置；必要时重设起始位姿 |
| 原地旋转时 x/y 漂移 | Pinpoint 偏移符号/数值不对，编码器方向不对 | 原地 180°/360° 转，记录漂移；核对 88/−138.6 与两路 REVERSED |
| 换了一块 Pinpoint 后坐标乱 | 新 Hub 的配置/位姿状态不同；Pod 类型/分辨率可能没有设置 | 先看设备状态；对照 Pedro 的 `PinpointConfig`；上机前执行标定流程 |
| 平移满速 + 转向满速时机器人不按预期走 | 自行“修正”了归一化，或改成每轮截断 | 检查是否共用 max；用一个数值例子对比 |
| 云台遥测显示 heading 但底盘方向却对应另一个朝向 | 把 Pinpoint heading 和 IMU yaw 当成同一个量 | 看 `gogogo` 的 81–84 与 119–123 两处调用；明确各自来源 |
| 某次 TeleOp 启动后云台不动、遥测坐标不更新 | Pinpoint 没在 `READY`；`poseValid=false` | 看 Pinpoint 状态字符串与“Pinpoint: 未找到”提示；检查配置/接线 |
| 自动后 TeleOp 位姿与自动终点一致，但随后按 SHARE 后全错 | SHARE 时机器人不在 `(84,14,90°)` | SHARE 前确认实际摆位；SHARE 后核对遥测 |

---

## 3.9 动手练习

### 练习 1（无机器人）：手算场向旋转

不运行程序，用纸笔/计算器填表。输入顺序是 `driveField`、`strafeField`（正 = 右）、`turn`；robot 的正 `strafe` = 右。

1. 当 heading = 60°、前推满杆时，求 `driveRobot`、`strafeRobot`，并判断四轮中哪两个功率最大。
2. 当 heading = −45°、向右推满杆时，求两个分量。
3. heading = 90°、前推时，机器人相对场地沿哪个方向走？它和“场地坐标系 +x”一致吗？
4. 如果把 `strafeRobot` 的符号写反，会在 heading = 90° 时产生什么直观错误？

### 练习 2（无机器人）：设计一个归一化反例

构造一组 `driveRobot/strafeRobot/turn`，使得：

- 至少一个轮子的原始功率超过 1；
- “每轮单独截断”和“共用 max”两种结果中，四轮功率的比例明显不同。

写出两组输出，并解释哪一种能保持操作手要求的合成运动方向。

### 练习 3（无机器人）：读四个入口，回答同步问题

阅读 [gogogo.java:80–84](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L80-L84)、[gogogo.java:118–124](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L118-L124)、[gogogo.java:134–136](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L134-L136) 与 [Robot.java:46–51](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/Robot.java#L46-L51)，回答：

- 底盘方向、云台瞄准分别使用哪套 heading？
- 按下 START、SHARE 分别改变了哪个状态？
- 自动刚结束、TeleOp 刚开始时，两套 heading 通常会是什么关系？
- 请你提出一个“操作前检查清单”，避免因基准不一致导致误操作。

### 练习 4（有机器人时选做）：Pinpoint 旋转漂移检查

在确保安全、其他机构上电前不动的条件下，把机器人放在平稳地面，记录 Pinpoint 的 x/y/heading，原地缓慢转 180° 后再转回或转满 360°，记录每次结束的 x/y 与位移。不要改偏移值，只记录现状。若漂移明显，再对照 [Constants.java:33–44](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/pedro/Constants.java#L33-L44) 和 SDK 的偏移约定分析可能原因。**注意**：当前 Pinpoint/底盘未验证，这项练习属于诊断，不是“已经调好”的证据；改参数需要独立记录并重新测试。

### 练习 5（无机器人）：写一条“SHARE 安全提示”

根据本章，写出 3 条操作手在按 SHARE 前的检查项，要求每条都能在机器人上用遥测或现场观察验证。

---

## 3.10 本章验收/自测

不看代码回答以下问题，再对照“要点”自检：

1. **场向旋转为什么用 IMU 而不直接用 Pinpoint heading？这样做换来了什么、牺牲了什么？**
   - 要点：底盘只依赖 IMU，Pinpoint 故障仍能驾驶；代价是两套朝向基准分离、需要人工同步。
2. **死区是作用在旋转前还是旋转后？`max` 归一化为什么必须共用分母？**
   - 要点：输入处、旋转前；共用分母才能保持四轮比例/合成方向，各自截断会改变运动方向。
3. **“Pinpoint 不 reset”为什么能让 Auto 和 TeleOp 共享位姿？有哪些前提会让这个假设失效？**
   - 要点：同一 Hub、位置寄存器未重置、Auto 起点可信、偏移方向一致；若搬车、断电、跑了不同起点、按了错误 SHARE 或轮子打滑则失效。
4. **START 与 SHARE 各改了什么？在什么情况下两者会让控制系统“各说各话”？**
   - 要点：START→IMU yaw；SHARE→Pinpoint pose。自动结束、SHARE 位置不实、行驶中误触等情况下两套基准不一致。
5. **写出至少 3 个本章提到的未验证/风险项。**
   - 要点示例：底盘代码合并且未上机；`AutoCreep` 没跑；Pinpoint 当前偏移未做完整旋转漂移验证；Pod 类型/分辨率在 TeleOp 中未显式设置；两套航向基准未同步；全项目无相机；自动路线未验证。

**上机前检查项（若你要操作机器人）**：

- [ ] Driver Station 配置里的 `imu`、`od` 名称与代码一致；`gimbalPot`、`led` 等配置存在（第 4 章会讲为何重要）。
- [ ] 机器人静止时看 Pinpoint 设备状态是否 `READY`；遥测 x/y/heading 是否合理。
- [ ] 底盘先架空/离地测试四轮方向，再做低速场地测试；不要一上来满杆。
- [ ] 明确约定 START 与 SHARE 的使用时机；SHARE 只在机器人确实位于 `(84,14)`、朝 90° 方向时按。
- [ ] 不在没有备份、没有人工接管预案的情况下直接跑全自动。

---

## 3.11 延伸阅读

**仓库内：**

- [第 2 章：读懂我们的比赛程序](02-读懂我们的比赛程序-gogogo与Robot.md)：`Robot` 组合根、主循环顺序与手柄映射。
- [第 4 章：机构控制与安全](04-机构控制与安全-Intake-Gimbal-Shovel.md)：云台如何消费 Pinpoint 的 x/y/heading；固定目标点与回旋保护。
- [第 6 章：自动阶段](06-自动阶段-从AutoCreep到稳2与Pedro3.md)：Pedro 3 配置、`AutoCreep`/`AutoPath`、路径与自动发射；本章只讲了本地化的交接。
- [第 7 章：调试与数据](07-调试与数据-FTC-Dashboard与PC自动整定.md)：遥测字段与 Dashboard，如何把本章的状态量记录下来。
- [第 8 章：工程化](08-工程化-验证日志Git与比赛准备.md)：为什么“已合并、未验证”必须这样标注。
- [技术档案](../docs/技术档案.md)：底盘与定位的当前说明。
- [STATUS.md](../FtcRobotController/reports/STATUS.md#L21-L23)：当前状态与风险看板。
- [AutoPath.java](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L73-L75)、[AutoCreep.java](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoCreep.java#L23-L26)、[PathTestAuto.java](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/PathTestAuto.java#L31-L33)：三个自动程序声明的起始位姿；注意它们未上机验证。

**外部权威资料（已核对来源入口）：**

- FTC Docs：通用 IMU 指南 <https://ftc-docs.firstinspires.org/en/latest/programming_resources/imu/imu.html>
- FTC Docs：创建并运行 OpMode <https://ftc-docs.firstinspires.org/en/latest/programming_resources/tutorial_specific/android_studio/creating_op_modes/Creating-and-Running-an-Op-Mode-%28Android-Studio%29.html>
- Pedro Pathing 3：Constants（偏移、方向等配置说明）<https://pedropathing.com/docs/pathing/tuning/constants>
- Pedro Pathing：Foresight <https://pedropathing.com/docs/pathing/tuning/foresight>
- FTC 官方编程资源入口 <https://www.firstinspires.org/resources/library/ftc/programming-resources>

> 外部资料用于解释原理和 API，不替代本仓库的代码与实验记录。仓库内 [研究总报告](../research/FTC-编程研究总报告.md) 和 [视觉研究](../research/vision/README.md) 是队伍自己的研究整理，不是官方规则；涉及 BIOBUZZ 规则时应以官方 game resources 为准。
