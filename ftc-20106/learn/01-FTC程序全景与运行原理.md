# 第 1 章 FTC 程序全景与运行原理

> **适合谁**：第一次接触 FTC 编程、或只会一点 Java 的读者  
> **前置**：能看懂变量、`if`、`while`、方法；不会也没关系，本章 1.5 节补最少必要的 Java  
> **预计时间**：45–70 分钟  
> **需要**：无机器人也可以完成；上机部分选做

## 本章学习目标

读完本章，你应该能够：

1. 画出从手柄/Driver Station 到电机/舵机的整条控制链；
2. 解释 `hardwareMap`、硬件配置名和代码之间的绑定关系；
3. 说清 OpMode 的 `init → start → loop → stop` 生命周期，以及哪些动作不该在 init 做；
4. 完成一次本工程的构建，知道 APK、Driver Station、OpMode 列表的关系；
5. 解释为什么 20106 的程序要把舵机动作从 init 挪到 START 之后。

## 先看结论

- FTC 程序不是“一个 while 循环控制所有硬件”，而是 **Driver Station → Robot Controller（OpMode）→ 硬件** 的分布式系统；代码只是其中一层。
- 对这套程序来说，**init 只做硬件与参数准备、不主动驱动机构；START 才让机构动作** 是一条重要的安全纪律。
- 看懂一个 OpMode 的关键不是先读每个电机，而是先读 **生命周期** 和 **每圈调用顺序**。
- **能编译、能装上、能启动、能重复完成目标** 是四件不同的事。本仓库当前的状态就明确体现了这一点。

---

## 1.1 一场比赛里，程序在哪里

一场 FTC 比赛里，至少有两个“电脑”：

| 角色 | 运行什么 | 作用 |
|---|---|---|
| **Driver Station（DS）** | Driver Station App（Driver Hub 或手机） | 选择 OpMode、按 INIT/START/STOP、读取手柄输入、显示遥测/报错 |
| **Robot Controller（RC）** | 运行在 Control Hub 上的 FTC Robot Controller App | 执行你的 Java OpMode，经 SDK 访问硬件 |

机器人上的主要硬件：

- **Control Hub**：主控（内置 Android、IMU、Servo 口、数字/模拟口、I2C）；
- **Expansion Hub / Servo Hub**：扩展电机、舵机、编码器和传感器；
- **电机、舵机、球传感器、Pinpoint、IMU** 等。

你的程序通过 FTC SDK 访问它们。SDK 提供了 `hardwareMap`、`OpMode`、`Telemetry`、`DcMotor`、`Servo` 等类。官方编程入口见 [FIRST 编程资源](https://www.firstinspires.org/resources/library/ftc/programming-resources)。

### 和本仓库的对应

本队的硬件配置在 [robot-config/20106-biobuzz-DS-config.xml](../robot-config/20106-biobuzz-DS-config.xml)，硬件和端口说明在 [技术档案](../docs/技术档案.md)。程序入口是：

- [Robot.java](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/Robot.java)：把六个子系统组装成一台车；
- [TeleOp/gogogo.java](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java)：当前比赛主 TeleOp；
- [AutoPath.java](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java) 等：自动程序。

---

## 1.2 为什么必须是“30 秒自动、2 分钟手动”

BIOBUZZ 的官方赛制把一局分成 **30 秒 Autonomous + 8 秒过渡 + 2 分钟 TeleOp**（具体以当季官方手册和 Team Updates 为准，见 [Official Game Resources](https://ftc-resources.firstinspires.org/ftc/game)）。

对程序设计的直接影响：

- **自动阶段没有手柄输入**，程序必须自己完成动作；
- 自动时间很短，所以每个阶段要有明确的**超时或退出条件**；
- 过渡阶段机器人不能继续“自己动”；自动程序应当结束在一个可控状态；
- 手动阶段由手柄输入驱动，但也要有安全互锁（例如云台回旋时禁发射）。

请把“**有限时间 + 明确开始/结束**”当作每个 OpMode 的设计前提，而不是写完代码之后再考虑。

---

## 1.3 两类 OpMode：Iterative 与 Linear

FTC SDK 有两类常见写法：

| 类型 | 你重写什么 | 控制方式 | 本仓库例子 |
|---|---|---|---|
| `OpMode`（迭代式） | `init()`、`start()`、`loop()`、`stop()` | RC 每圈调用一次 `loop()` | [gogogo.java](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java) |
| `LinearOpMode` | `runOpMode()` 里的顺序代码 | 你写 `waitForStart()`，再用 `while (opModeIsActive())` | [AutoCreep.java](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoCreep.java)、[AutoPath.java](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java) |

### 迭代式生命周期

```text
DS 选择 OpMode
   ↓
init()            // 硬件初始化与参数准备；不主动驱动机构
   ↓
init_loop()       // 可选，等待 INIT 期间循环
   ↓
START 按下
   ↓
start()           // 只执行一次
   ↓
loop()            // 每圈执行，重复
   ↓
STOP/结束
   ↓
stop()
```

### LinearOpMode 生命周期

```java
@Override
public void runOpMode() {
    // 初始化
    waitForStart();
    while (opModeIsActive()) {
        // 每圈
    }
}
```

官方教程与 Javadoc 可以对照：[创建并运行 OpMode（Android Studio）](https://ftc-docs.firstinspires.org/en/latest/programming_resources/tutorial_specific/android_studio/creating_op_modes/Creating-and-Running-an-Op-Mode-%28Android-Studio%29.html)、[OpMode Javadoc](https://ftctechnh.github.io/ftc_app/doc/javadoc/com/qualcomm/robotcore/eventloop/opmode/OpMode.html)。

### 我们的代码选了什么

- 主 TeleOp `gogogo` 用**迭代式**：读手柄→调子系统→发遥测，每圈一次，适合持续手动控制；
- 自动路线用**线性式**：先做初始化，`waitForStart()` 后顺序执行路径/射击，适合“脚本化”的自动流程。

---

## 1.4 硬件配置名与 `hardwareMap`

### 1.4.1 名字从哪来

在 Driver Station 里，每个硬件设备都有一个配置名，例如：

- `lf`、`lb`、`rf`、`rb`：四个底盘电机
- `shooter1`、`shooter2`：两个飞轮电机
- `transit`、`intake`：供球和吸球
- `t1`、`t2`：云台舵机
- `gimbalPot`：云台电位器
- `od`：Pinpoint

完整清单见 [robot-config/README.md](../robot-config/README.md) 与 [20106-biobuzz-DS-config.xml](../robot-config/20106-biobuzz-DS-config.xml)。

代码里的名字必须与配置**大小写完全一致**：

```java
// DriveSubsystem.java 的构造函数片段
lf = hw.get(DcMotorEx.class, "lf");
lb = hw.get(DcMotorEx.class, "lb");
rf = hw.get(DcMotorEx.class, "rf");
rb = hw.get(DcMotorEx.class, "rb");
```

来源：[DriveSubsystem.java](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/DriveSubsystem.java#L21-L39)。官方硬件配置与 `hardwareMap` 说明见 [FTC Docs: Configuring](https://ftc-docs.firstinspires.org/en/latest/hardware_and_software_configuration/configuring/index.html) 与 [FTC Docs: Creating and Running an OpMode](https://ftc-docs.firstinspires.org/en/latest/programming_resources/tutorial_specific/android_studio/creating_op_modes/Creating-and-Running-an-Op-Mode-%28Android-Studio%29.html)。

### 1.4.2 为什么经常报“找不到硬件”

最常见的原因不是硬件坏了，而是：

- 配置名拼写错误或大小写不对；
- 扩展现有 Hub 的端口被改过；
- 换机器人后没有更新配置；
- 在 init 阶段就去调用某些需要上电后才可用的外设；
- 代码里读取的名字是旧配置（例如旧赛季的 `shooter0`/`shooterpeng`）。

本仓库当前硬件配置只接入了 `shooter1` 的编码器；`shooter2` 编码器没有接。这个事实会影响飞轮速度环，详见第 5 章。

---

## 1.5 读懂本仓库所需的 Java 最小知识

不要求你先学完整个 Java。先认识这些：

### 类、对象、构造函数

```java
// 类：这类东西的说明
public class Robot {
    // 字段：对象里长期保存的数据
    public final DriveSubsystem drive;

    // 构造函数：new Robot(hardwareMap) 时执行一次
    public Robot(HardwareMap hw) {
        drive = new DriveSubsystem(hw);
    }
}
```

关键点：

- `new DriveSubsystem(hw)` 创建对象，并把 `hardwareMap` 传进去；
- `public final` 表示外部能访问、创建后不可重新赋值；
- 对象里可以再包含对象，这就是“组合”。

### 方法

```java
public void start() {
    drive.resetYaw();
    gimbal.startPosition();
}
```

- `void` 表示不返回值；
- `start()` 是一个方法名；
- `drive.resetYaw()` 是调用 `drive` 对象的方法；
- 在 `OpMode` 里，`init`/`start`/`loop` 是由 RC 调用的方法。

### 注解

```java
@TeleOp
public class gogogo extends OpMode { ... }
```

- `@TeleOp` 告诉 Driver Station：“这是一个手动 OpMode”；
- `@Autonomous` 告诉 Driver Station：“这是一个自动 OpMode”；
- `@Override` 表示“重写父类的方法”；
- `@Config` 是 FTC Dashboard 的注解，让字段可以在网页上调，会在第 7 章出现。

### `extends`、`super`

- `class gogogo extends OpMode`：继承 SDK 的 OpMode，获得 `hardwareMap`、`telemetry`、`gamepad1` 等能力；
- `super` 表示父类，本仓库没有复杂继承，先知道词义即可。

### 类型

- `double`：小数，例如 `0.5`；
- `int`：整数，例如 `25`；
- `boolean`：`true`/`false`；
- `private`：只在本类内部用；
- `static final`：类级别常量，例如一个固定阈值。

### 接口与泛型（先混个脸熟）

```java
DcMotorEx motor = hw.get(DcMotorEx.class, "shooter1");
```

`hw.get(Class<T>, name)` 是泛型方法：告诉 SDK 你想要什么类型的设备。读代码时看到 `<...>` 不必慌，它表示“类型参数”。

---

## 1.6 从 `Robot.start()` 看“为什么 init 不能动舵机”

本仓库的 `Robot` 在初始化时只做硬件组合：

```java
// Robot.java 第 33–40 行（节选）
public Robot(HardwareMap hw) {
    drive = new DriveSubsystem(hw);
    pinpoint = new PinpointSubsystem(hw);
    shooter = new ShooterSubsystem(hw);
    gimbal = new GimbalSubsystem(hw);
    shovel = new ShovelSubsystem(hw);
    intake = new IntakeSubsystem(hw);
}
```

真正的“把舵机摆到固定位置”在 START 后执行：

```java
// Robot.java 第 46–51 行
public void start() {
    drive.resetYaw();
    gimbal.startPosition();
    shovel.startPosition();
    intake.startPosition();
}
```

来源：[Robot.java](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/Robot.java#L33-L51)。

为什么这样做？

- 四个舵机同时找位置可能造成瞬时电流冲击；
- init 阶段机器人可能刚上电，机构还没准备好；
- `Pinpoint` 的 IMU 校准和初始化不希望被舵机动作干扰；
- 先复位 `drive.resetYaw()`，再按顺序配置机构，让 START 后的行为可预测。

在 `gogogo` 里，init 还会把要显示的中文提示写到 telemetry，但不调用任何会移动机构的子系统：

```java
// gogogo.init() 片段（第 52–65 行）
bot = new Robot(hardwareMap);
bot.intake.setFirePower(0.75);
...
telemetry.addLine("初始化完成（舵机未上电）");
telemetry.update();
```

来源：[gogogo.java](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L49-L66)。

> 这套纪律不是 FTC 强制语法，而是许多队伍会忽略、却在比赛里反复咬人的工程习惯。把它当成本仓库第一个亮点。

---

## 1.7 从代码到机器人：构建、部署、选择、运行

### 1.7.1 构建

本工程使用 Android Studio + Gradle。仓库里的命令：

```powershell
cd FtcRobotController
.\gradlew.bat :TeamCode:assembleDebug
```

生成的 APK 在 `TeamCode/build/outputs/apk/debug/TeamCode-debug.apk`。环境、依赖和本地 SDK 路径见 [代码说明](../FtcRobotController/README.md)。

### 1.7.2 部署

本队使用 `tools/deploy*.ps1` 或 Control Hub 网页通道上传 APK。第一次用的时候，先读 [代码说明](../FtcRobotController/README.md) 和 [工具链](../FtcRobotController/tools/tuner/README.md)，并按 [STATUS.md](../FtcRobotController/reports/STATUS.md) 检查版本、ISSUE 和风险。

### 1.7.3 在 Driver Station 上运行

1. 机器人开机，连接控制 Hub 的 Wi-Fi（本队当前是 `20106-RC`）；
2. Driver Station 选择要运行的 OpMode；
3. INIT：运行 `init()`；
4. START：运行 `start()`，然后周期调用 `loop()`；
5. STOP：结束 OpMode，进入 `stop()`。

如果 OpMode 列表里看不到，常见原因是程序没有部署、OpMode 没有注解、`@Disabled` 被打开，或选错了 APK 版本。

---

## 1.8 这套程序厉害在哪

1. **生命周期边界清楚**：init 完成硬件初始化和参数准备，不主动驱动机构；START 之后才让舵机动作。这在 [Robot.java](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/Robot.java) 和 `gogogo` 中是一致的。
2. **硬件名和子系统职责集中**：`Robot` 是组合根，单个子系统负责自己的设备；`gogogo` 只负责读手柄、调度和遥测。
3. **有“失败状态”意识**：例如 `PinpointSubsystem` 在没有设备时仍然让其他功能运行（第 3 章）；`gogogo` 会显示 Pinpoint 是否启用。
4. **记录状态**：项目不只保留代码，还保留了 [STATUS.md](../FtcRobotController/reports/STATUS.md)、调参记录和失败日志。这让后来的人能看到“为什么”和“是否验证”。

---

## 1.9 新手常见错误

| 错误 | 后果 | 更好的做法 |
|---|---|---|
| 在 `init()` 里让舵机/电机动作 | 机构突然运动、电流冲击、干扰传感器初始化 | 在 `init` 只做硬件/参数准备；START 后按顺序 setPosition |
| 自己改配置名却忘了改代码 | init 报 “Unable to find a hardware device” | 先对照 [robot-config/README.md](../robot-config/README.md) |
| 在错误的地方调用 `telemetry.update()` | 画面不刷新或只看旧值 | 通常每圈末更新；注意不是每条 addData 都会立即显示 |
| 只改 Java 没有重新部署 | Driver Station 还是旧程序 | 确认 APK 版本和部署日志 |
| 改官方 SDK 模块 | 难更新、难定位 | 只改 `TeamCode/`；`FtcRobotController/` 是 SDK |
| 把编译通过当成能上场比赛 | 现场出现运行时问题 | 参考 [第 8 章](08-工程化-验证日志Git与比赛准备.md) 和 [STATUS.md](../FtcRobotController/reports/STATUS.md) |

---

## 1.10 动手练习

**不需要机器人：**

1. 用自己的话写出 `gogogo.init()`、`start()`、`loop()` 各做什么；对照源码检查。
2. 画出 `Robot` 的六个子系统对象与 `gogogo` 的调用关系。
3. 在 [20106-biobuzz-DS-config.xml](../robot-config/20106-biobuzz-DS-config.xml) 圈出 `shooter1`、`transit`、`gimbalPot`、`od`、`led`，并写出它们所在的 Hub 和端口。
4. 解释 `@TeleOp`、`@Override`、`public final` 三个词在本仓库代码里的作用。
5. 找出 `Robot.start()` 中为什么先 `resetYaw()`、再动舵机；写出一个可能出错的替代顺序。

**有机器人（必须有导师在场）：**

6. 让机器人轮子悬空，Driver Station 进入 INIT，确认舵机在 init 阶段不动；按 START 后观察舵机是否按提示到位。
7. 在 Driver Station 的 Telemetry 中找 `Pinpoint: 已启用` 或“未找到”的提示，并记录。

---

## 1.11 本章验收/自测

1. **OpMode 生命周期**：`init`、`start`、`loop`、`stop` 的调用顺序是什么？分别适合做什么？
2. **硬件绑定**：`hw.get(DcMotorEx.class, "shooter1")` 的第二个参数必须对应什么？大小写重要吗？
3. **代码结构**：为什么 `Robot` 在构造/init 阶段不驱动机构，而由 `gogogo.init()` 创建它？
4. **构建/部署**：生成 APK 的命令是什么？为什么改了代码后 Driver Station 仍可能是旧版本？
5. **诚实判断**：如果某个自动程序“只编译通过、没有上机”，你能说它已经能得分吗？为什么？

---

## 延伸阅读

- [第 2 章：读懂 gogogo 与 Robot](02-读懂我们的比赛程序-gogogo与Robot.md)
- [代码说明](../FtcRobotController/README.md) ｜ [技术档案](../docs/技术档案.md) ｜ [STATUS.md](../FtcRobotController/reports/STATUS.md)
- [FTC Dashboard 的 @Config 与遥测](07-调试与数据-FTC-Dashboard与PC自动整定.md)（学完本章后再读）
- 官方资料：[FIRST 编程资源](https://www.firstinspires.org/resources/library/ftc/programming-resources)、[FTC Docs: Creating and Running an OpMode (Android Studio)](https://ftc-docs.firstinspires.org/en/latest/programming_resources/tutorial_specific/android_studio/creating_op_modes/Creating-and-Running-an-Op-Mode-%28Android-Studio%29.html)、[FTC Docs: Configuring](https://ftc-docs.firstinspires.org/en/latest/hardware_and_software_configuration/configuring/index.html)、[FTC Game Resources](https://ftc-resources.firstinspires.org/ftc/game)。
- 下一篇阅读：[官方 OpMode Javadoc](https://ftctechnh.github.io/ftc_app/doc/javadoc/com/qualcomm/robotcore/eventloop/opmode/OpMode.html)。
