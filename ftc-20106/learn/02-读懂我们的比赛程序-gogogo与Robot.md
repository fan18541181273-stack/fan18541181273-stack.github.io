# 第 2 章 读懂我们的比赛程序：gogogo 与 Robot

> **适合谁**：读完第 1 章、想真正读懂比赛程序结构的读者  
> **前置**：第 1 章（OpMode 生命周期、`hardwareMap`）  
> **预计时间**：50–80 分钟  
> **需要**：电脑；上机步骤可选

## 本章学习目标

读完本章，你应该能够：

1. 画出 `gogogo` 每圈的调用顺序，并解释为什么是这个顺序；
2. 解释 `Robot` 作为组合根/共享入口的意义；
3. 说明按键边沿检测解决了什么问题；
4. 读懂 `gogogo` 的手柄映射和遥测字段，能据此定位某项功能；
5. 在面对一坨很长的 OpMode 时，用“入口 → 主循环 → 子系统”的方法把它拆开。

## 先看结论

- `gogogo` 是一份“**编排脚本**”：它不直接控制电机，而是读手柄、调用 `Robot` 的子系统、把状态写进遥测。
- `Robot` 是一份“**整车对象**”：六个子系统在构造函数里被组装，START 后按固定顺序就位；TeleOp 和 Auto 共享同一批子系统代码。
- **每圈先更新传感器和飞轮，再读人、读机构、读安全状态，最后发遥测**。顺序本身就是设计。
- 你不需要一次记住全部 223 行；先记住“入口”和“主循环顺序”，其余可以按需查。

---

## 2.1 从哪里开始读

打开 [gogogo.java](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java) 时，不要从第一行开始硬读。先看结构：

```text
package org.firstinspires.ftc.teamcode.teleop;

@TeleOp
public class gogogo extends OpMode {
    常量
    字段：bot、led、14 个 Edge
    init()
    start()
    loop()
    updateLed()
}
```

再看它的“骨架”：

```java
@Override
public void init() { ... }   // 拿硬件、配置、显示初始化提示

@Override
public void start() { bot.start(); }   // 整车正式启动

@Override
public void loop() { ... }   // 每圈读手柄、调用子系统、发遥测
```

相关链接：[gogogo.java 第 18–46 行](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L18-L46)、[第 48–71 行](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L48-L71)、[第 74–223 行](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L74-L223)。

---

## 2.2 Robot：一辆车，不是一堆零件

[Robot.java](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/Robot.java) 的字段：

```java
public final DriveSubsystem drive;
public final PinpointSubsystem pinpoint;
public final ShooterSubsystem shooter;
public final GimbalSubsystem gimbal;
public final ShovelSubsystem shovel;
public final IntakeSubsystem intake;
```

六个子系统在构造函数里被创建：

```java
public Robot(HardwareMap hw) {
    drive = new DriveSubsystem(hw);
    pinpoint = new PinpointSubsystem(hw);
    shooter = new ShooterSubsystem(hw);
    gimbal = new GimbalSubsystem(hw);
    shovel = new ShovelSubsystem(hw);
    intake = new IntakeSubsystem(hw);
}
```

来源：[Robot.java 第 25–40 行](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/Robot.java#L25-L40)。

这里体现的是“**组合（composition）**”：

- 每个子系统只管理自己那组硬件；
- `Robot` 不关心某个电机的端口，只负责“创建并拥有”子系统；
- `gogogo` 不需要知道 `t1`、`t2`、`intake` 这些名字，只需要 `bot.gimbal`、`bot.intake`。

这种分法的直接好处是：**自动程序也可以复用同一批子系统**，而不用把控制代码复制一遍。下一章你会看到：底盘、机构、飞轮在各自的子系统里拥有完整逻辑。

### START：为什么是这四个动作

```java
public void start() {
    drive.resetYaw();
    gimbal.startPosition();
    shovel.startPosition();
    intake.startPosition();
}
```

来源：[Robot.java 第 42–51 行](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/Robot.java#L42-L51)。

- `drive.resetYaw()`：把当前朝向设为“车头前方”，建立场向控制的零点；
- `gimbal.startPosition()`、`shovel.startPosition()`、`intake.startPosition()`：把舵机摆到初始位置；
- 顺序执行，避免多个舵机同时起动造成瞬时电流；
- `updateSensorsAndShooter()` 则被 `gogogo` 每圈调用，更新 Pinpoint 与飞轮速度环。

注意：“init 不动机构”不等于“init 什么都不做”。子系统构造函数仍会做必要的硬件设置（电机方向、模式、IMU 初始化、传感器初始化等）；被刻意推迟的是**会让机构产生可感运动的伺服/电机指令**。

---

## 2.3 gogogo 的 init：只做准备

`init()` 做这几件事（见 [gogogo.java 第 49–66 行](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L49-L66)）：

1. 用 `MultipleTelemetry` 把 Driver Station telemetry 和 Dashboard telemetry 合并；
2. 创建 `Robot`；
3. 设置手动发射时的供球功率（0.75）；
4. 尝试获取 `led`，允许没有 LED；
5. 在 DS 上显示初始化说明和 Pinpoint 是否启用；
6. `telemetry.update()`。

关键：`init` 阶段不调用任何 `setPosition`，所以 DS 上会看到“初始化完成（舵机未上电）”。这是一个非常明确的安全边界。

### 一个小而重要的习惯

`hardwareMap.get(Servo.class, "led")` 被包在 `try/catch` 里，失败时 `led = null`，后面所有 LED 操作都先检查 `led == null`。这样：

- 少一个 LED 不会让比赛主程序崩溃；
- 没有 LED 时其他功能照常运行。

### 用代码学：什么叫“防御性编程”

| 直接写法 | 本仓库的写法 | 为什么 |
|---|---|---|
| 假设设备一定存在 | 找不到时可降级（如 LED、Pinpoint） | 比赛现场拔错线、换模块很常见 |
| 假设所有传感器都给有效值 | 检查 `pinpoint.isPoseValid()` 再使用位姿 | 无效数据比没有数据更危险 |
| 在 init 里让舵机就位 | START 后才 `startPosition()` | 可预测、安全、避免初始化干扰 |

---

## 2.4 loop：每一圈的完整流程

主循环的执行顺序是这篇程序最重要的“路线图”。以下是从源码逐段提取的调用顺序（行号见链接）：

| 顺序 | 做什么 | 代码位置 | 教学点 |
|---|---|---|---|
| 0 | `bot.updateSensorsAndShooter()` | [L78](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L78) | 先更新 Pinpoint 与飞轮，后面读到的值才是这一圈的 |
| 1 | 底盘场向控制 | [L81–84](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L81-L84) | 读摇杆，调用 `DriveSubsystem` |
| 2 | D-pad 上下调目标 RPM | [L87–88](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L87-L88) | 逐步改变目标，而不是一次跳很大 |
| 3 | `Y` 切自瞄/锁定 | [L91](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L91) | 边沿触发 |
| 4 | `X` 切铲子 A/B | [L94](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L94) | 边沿触发 |
| 5 | D-pad 左右微调铲子 | [L97–98](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L97-L98) | 连续按键每次改变固定步长 |
| 6 | 手柄 2 校准 | [L100–116](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L100-L116) | 先更新边沿，再按位姿判断是否生效 |
| 7 | `gimbal.update(...)` + LED | [L118–124](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L118-L124) | 云台更新要在读取 `isWrapRotating()` 之前 |
| 8 | 球路更新（吸/停/反/发） | [L126–132](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L126-L132) | 云台回旋时禁发射；优先级在子系统里 |
| 9 | START 复位 yaw；SHARE 设置 Pinpoint 位姿 | [L134–136](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L134-L136) | 两个“重置”不是一回事 |
| 10 | 四球全满震动 | [L138–141](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L138-L141) | 用触觉提示操作手 |
| 11 | 写遥测并 `telemetry.update()` | [L143–207](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L143-L207) | 每项单独字段；每圈末更新 |

### 为什么要“先更新传感器”

如果先读手柄并计算，再更新传感器，你这一圈用的就是**上一圈的数据**。在本程序里：

- 云台需要 Pinpoint 的 x/y/heading；
- 飞轮遥测需要速度环最近一次更新；
- 球路传感器在 `IntakeSubsystem.update()` 里读取。

把传感器更新放在开头，整个控制循环的数据版本一致。这是一个很基础但极容易忽略的“时间一致性”设计。

### 为什么云台要在球路之前更新

`gogogo` 先用 `gimbal.update(...)`、再检查 `gimbal.isWrapRotating()`，最后决定 `firing`。这样判断发射互锁时，回旋状态是本圈的、不是上一圈的。

### 为什么“边沿”出现在主循环里

14 个按键操作使用 `Edge` 对象。看它的全部代码：

```java
public final class Edge {
    private boolean last = false;

    public boolean rose(boolean current) {
        boolean pressed = current && !last;
        last = current;
        return pressed;
    }
}
```

来源：[Edge.java 第 4–14 行](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/common/Edge.java#L4-L14)。

- 按住 Y 不放，`rose` 只在“上圈没按、这圈按下”的那个瞬间返回 `true`；
- 之后 `last` 已经是 `true`，不会再触发；
- 这解决了“长按一次却被每圈重复切换”的经典问题。

注意：每个用到边沿的按钮必须有自己独立的 `Edge` 实例；共用同一个会互相吞掉状态。还要注意：即使后续因为 `if (poseValid)` 不执行操作，手柄 2 的四个 `rose()` 也先被调用了，这保证边沿状态每圈都会推进。

### 手柄映射（当前代码）

| 输入 | 行为 | 代码 |
|---|---|---|
| 左摇杆 + 右摇杆 X | 场向平移 / 转向 | [L81–84](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L81-L84) |
| P1 D-pad ↑/↓ | 飞轮目标 ±25 RPM | [L87–88](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L87-L88) |
| P1 Y | 切自瞄 / 锁车头 | [L91](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L91) |
| P1 X | 铲子 A/B | [L94](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L94) |
| P1 D-pad ←/→ | 铲子步进 | [L97–98](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L97-L98) |
| P2 LB/RB | 飞轮 RPM ∓25 | [L105–106](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L105-L106) |
| P2 Y/X（robotY≥72）或 ↑/↓（<72） | 云台左右侧偏移 ±1° 校准 | [L107–116](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L107-L116) |
| RT | 发射（云台回旋时被屏蔽） | [L126–132](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L126-L132) |
| LT | 反转吸球/供球 | 同上 |
| LB | 球路停止、关挡板 | 同上 |
| RB | 吸球 | 同上 |
| START | 重置底盘 IMU yaw | [L135](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L135) |
| SHARE | 把 Pinpoint 设为 (84, 14, 90°) | [L136](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L136) |

> 注意：这是当前代码的手柄映射；如果比赛策略改变，应以当前文件为准，并同步更新本表。

---

## 2.5 遥测：把程序变成“可观察系统”

`gogogo` 使用：

```java
telemetry = new MultipleTelemetry(
        telemetry, FtcDashboard.getInstance().getTelemetry());
```

来源：[gogogo.java 第 50 行](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L50)。这表示同一份数据同时进入 Driver Station 和 Dashboard，不需要两套遥测逻辑。Dashboard 的接法、Graph 和 `@Config` 会在第 7 章展开。

### 为什么 Shooter 的每项遥测要拆开

代码里专门写了一行注释：

```java
// 每项单独一个数值，Dashboard 的 Graph 才能逐个勾选/画曲线。
```

然后才是：

```java
telemetry.addData("Shooter 目标RPM", bot.shooter.getTargetRpm());
telemetry.addData("Shooter 实际RPM", bot.shooter.getFilteredRpm());
telemetry.addData("Shooter 原始RPM", bot.shooter.getRawRpm());
telemetry.addData("Shooter 误差RPM", bot.shooter.getErrorRpm());
```

来源：[gogogo.java 第 148–155 行](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L148-L155)。

这不是为了排版好看，而是因为 Dashboard 的 Graph 机制会按每行解析数值；把“目标/实际”写在一个字符串里，Graph 只能画第一个数。于是团队把每个值拆成独立 key，并在 12-16 的部署后专门修复了这个问题（见 [12-16 日志](../FtcRobotController/reports/log/2026-12-16.md)）。

### 遥测的层次

`gogogo` 的遥测从传感器到人：

- 位姿层：Pinpoint 状态、x/y/heading；
- 飞轮层：目标、滤波/原始 RPM、误差、前馈、反馈、电压、补偿系数、有效增益、到速；
- 云台层：模式、舵机位置、目标、相对角、可达性、实际/指令位置、电位器、回旋保护；
- 球路层：球传感器 0–3、0+1 是否满、四球全满、扳机、Intake/Transit 功率、电流、堵转；
- 状态层：铲子、Led、校准偏移、当前半场等。

这种遥测不是“打日志”，而是**仪表盘**。它让没有硬件的人也能够在代码里核对控制逻辑，让有硬件的人在 10 秒内判断问题在传感器、控制还是机构。

---

## 2.6 这套程序厉害在哪

1. **一个入口，多个子系统**：`gogogo` 只编排，硬件逻辑在 `subsystems/` 中；读一个功能时不用在 223 行里大海捞针。
2. **边沿检测是统一的**：所有需要“按一次触发”的按钮都用同一套 `Edge`，而不是临时写 `if (button && !last...)`。
3. **安全状态有优先级**：先更新 gimbal，再在球路更新前计算 `firing = RT && !gimbalWrap`，云台回旋时发射被硬性屏蔽。
4. **数据先于控制**：每圈开头先更新传感器和速度环，主循环其余部分使用同一版本的读数。
5. **遥测是“可调试契约”**：Dashboard 的字段拆分与 `@Config` 暴露，显然是经过真实使用和踩坑后形成的工程习惯。
6. **把问题留给下一层**：`gogogo` 不负责判断球路优先级、云台几何和飞轮控制，这些都由子系统的独立测试覆盖；这是让系统可扩展的关键。

---

## 2.7 新手常见错误

| 错误 | 说明 | 本仓库的对照 |
|---|---|---|
| 按住按钮直接 `if (gamepad1.y) toggle()` | 每圈都会切换，变成快速开关 | 用 `Edge.rose()` |
| 一个 `Edge` 被两个按钮共用 | 两个按钮的边沿状态互相干扰 | 每个按钮一个字段 |
| 在子系统中直接读 `gamepad1` | 子系统无法在 Auto 里复用，也难测试 | 子系统的 update 接受参数 |
| 在 `loop()` 里写很长的“读硬件—判断—控制” | 一处逻辑改动会影响所有动作 | 控制器在子系统 |
| 遥测字段把多个数字拼成一个字符串 | Graph 无法单独画线 | 拆成独立数值字段 |
| 修改了配置却还在跑旧 APK | 看到的行为与代码不一致 | 先确认版本与部署日志 |

---

## 2.8 动手练习

**不需要机器人：**

1. 画出 `gogogo.loop()` 的调用顺序图，至少包含 8 个步骤。
2. 假设顺序改成“先球路、再云台”，会带来什么风险？请从代码中找证据。
3. 用自己的话说明 `Edge.rose()` 的 `last` 在“按下、按住、松开、再按”四种状态下的变化。
4. 找到 `gogogo` 中“四球全满震动”和“SHARE 设置位姿”的代码，解释它们分别改变了什么状态。
5. 挑一个 Shooter 遥测字段，说明它来自哪个子系统的哪个方法；再说明为什么每个字段都要单独发送。

**有机器人（导师在场、轮子悬空）：**

6. 进入 `gogogo`，在 INIT 状态下记录 DS 的提示；按 START 后观察舵机，用秒表记录依次到位的时间。
7. 按一次 `Y`，看遥测“自瞄”是否从 `ON` 变为“锁定车头”；长按 2 秒，确认只切换一次。
8. 按住 `RB` 手动吸球，观察传感器 0–3 的显示；注意仅在安全条件下进行。

---

## 2.9 本章验收/自测

1. **主循环顺序**：为什么先调用 `updateSensorsAndShooter()`，再更新 gimbal，最后更新 intake？
2. **Edge**：`rose` 和 `getState` 的区别是什么？如果不使用 `Edge`，按住 Y 会发生什么？
3. **组合根**：TeleOp 和 Auto 如何共享同一套子系统？
4. **误读检测**：`Robot.hasPose()` 的注释说“Pinpoint READY 且起始位姿已写入”，但实现只返回 `pinpoint.isPoseValid()`；这告诉你读代码时应注意什么？
5. **安全互锁**：发射条件 `firing = rt > ... && !gimbalWrap` 在什么情况下会阻止发射？这样做的好处和限制是什么？

---

## 延伸阅读

- [第 1 章：FTC 程序全景与运行原理](01-FTC程序全景与运行原理.md)
- [第 3 章：底盘与定位](03-底盘与定位-IMU-场向控制-Pinpoint.md) ｜ [第 4 章：机构控制与安全](04-机构控制与安全-Intake-Gimbal-Shovel.md)
- [第 7 章：Dashboard 与 PC 自动整定](07-调试与数据-FTC-Dashboard与PC自动整定.md)（遥测与 `@Config` 深入）
- 原始代码：[gogogo.java](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java)、[Robot.java](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/Robot.java)、[Edge.java](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/common/Edge.java)
- 当前状态：[STATUS.md](../FtcRobotController/reports/STATUS.md)；`gogogo` 已部署并做过飞轮静态扫点，但整体比赛流程和所有自动路线尚未上机验证。
- 官方资料：[FTC Docs：Creating and Running an OpMode (Android Studio)](https://ftc-docs.firstinspires.org/en/latest/programming_resources/tutorial_specific/android_studio/creating_op_modes/Creating-and-Running-an-Op-Mode-%28Android-Studio%29.html)、[FTC Game Resources](https://ftc-resources.firstinspires.org/ftc/game)。
