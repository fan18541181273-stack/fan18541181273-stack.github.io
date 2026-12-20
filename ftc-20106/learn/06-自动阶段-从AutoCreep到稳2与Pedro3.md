# 第 6 章 自动阶段：从「蠕动」到「稳2」与 Pedro 3

> **适合谁**：已经能读懂基本 OpMode、想理解自动路线如何一步步做出来的队员；准备上机调自动的同学；用仓库做课程的教练。
>
> **前置章节**：第 1 章（OpMode 生命周期）、第 3 章（底盘与定位）、第 5 章（飞轮速度环）。
>
> **预计阅读时间**：90–120 分钟；上机验证另计。
>
> **需要什么**：电脑可完成全部阅读和练习；上机部分需要机器人，但本章的练习都设计成可以不动机器人完成。
>
> **状态声明（截至 2026-12-17）**：`蠕动`、`路径测试`、`稳2` 三套自动都**没有上机验证**。12-17 只完成了 `PathTestAuto` 的编译和安装，安装后没有启动过。本章讲的是**代码逻辑与验证计划**，不是已经跑通的结果。

## 本章学习目标

读完本章，你应该能够：

1. 解释为什么自动程序要按「蠕动（单直线）→ 路径测试（9 段纯路径）→ 稳2（7 段 4 发）」分级验证，并说出每一级能证明什么、不能证明什么。
2. 说出 Pedro 3 的 `Follower` 由哪三部分组成，以及本地化器、Mecanum 底盘和 Foresight 在 `Constants.create()` 里分别负责什么。
3. 按顺序复述 `AutoPath` 的 7 段路径和 4 发流程，列出四发的目标 RPM、供球功率、瞄准角度和铲子状态。
4. 准确解释 `runPath()` 的 deadline、`hold()` 的 dwell、`waitForShooter()` 的超时和 `fullExitEnabled` 的提前退出条件，并指出代码注释与实现不一致的地方。
5. 列出 `AutoPath` 目前的上机风险，给出一个保守的验证顺序。

## 先看结论

- **三级自动不是三个难度不同的路线，而是三次“只改变一个变量”的实验**：先验证“车会按坐标走”，再验证“整条路径能连续走完”，最后才验证“路径和机构能配合起来”。
- **Pedro 3 的配置核心只有一句**：`new Follower(new PinpointLocalizer(...), new Mecanum(...), new Foresight(...))`。Foresight 是 Pedro 的路径/制动算法，**不是视觉**。
- **`稳2` 用自己写的循环而不是 Ivy**，是为了能插入“等待飞轮到速、停留 3 秒、超时放弃、四球提前退出”等控制；代价是这些门控需要自己写对。
- **代码里的安全边界还不完整**：`fire()` 不检查云台回旋、目标可达或飞轮到速；`waitForShooter()` 等满 4 秒后仍会发射；`tick()` 不调用 `gimbal.update()`。
- **时间预算很紧**：仅四次等待、四次发射和五次停留的最坏固定开销就超过 30 秒自动阶段，还不包含 7 段路径。代码没有全局 deadline。

---

## 6.1 自动阶段到底是什么

FTC 一场比赛的标准结构是：**30 秒自动阶段（AUTO）→ 8 秒过渡阶段 → 2 分钟手动阶段（TELEOP）**。AUTO 期间机器人不能接受手柄操作，只运行预先写好的程序；自动阶段计时结束后，OpMode 会被终止，随后进入过渡与 TELEOP。[BIOBUZZ 竞赛手册](https://ftc-resources.firstinspires.org/ftc/game/manual)是赛季规则的最终依据；过渡阶段的具体限制（包括动力动作）请以手册条款为准。FTC Docs 也说明，自动 OpMode 会由 30 秒计时器结束，再切到 TeleOp（见[自动切换到 TeleOp 的说明](https://ftc-docs.firstinspires.org/en/latest/programming_resources/shared/auto_load_opmode/auto-load-opmode.html)）。

对程序来说，这意味着三件事：

1. **没有人能救场**。AUTO 没有手柄输入，路线走偏、机构卡住，操作手不能像 TeleOp 那样立刻接管。
2. **时间是硬约束**。30 秒不是“直到程序跑完”，而是计时器到点就结束。
3. **失败要能被解释**。如果直接跑一条包含移动、吸球、瞄准、发射的完整路线，出了问题很难判断是路径、定位、飞轮、云台还是时序的错。

所以本队把自动拆分成了三层。每一层只回答一个问题，上一层不通就不拿下一层的数据下结论。

## 6.2 三级自动：每次只改变一个变量

| 级别 | OpMode（Driver Station 显示名） | 路径 | 机构动作 | 主要回答的问题 | 出问题时先查 |
|---|---|---|---|---|---|
| 1 | `蠕动`（`AutoCreep`） | 1 段直线 | 无 | Pinpoint 与 Pedro 的方向、起始位姿、电机映射是否正确？ | 硬件配置、电机方向、Pinpoint 偏移、`start` 位姿 |
| 2 | `路径测试`（`PathTestAuto`） | 9 段纯路径（Ivy 调度） | 无 | 曲线、直线、连续路径能否按 Visualizer 的设计走完？ | 路径点、Foresight 参数、Ivy 顺序 |
| 3 | `稳2`（`AutoPath`） | 7 段路径 | 吸球、飞轮、铲子、云台 | 路径和机构能否在 30 秒内按顺序配合？ | 前两级、发射门控、时序 |

这个顺序的合理性在于**排除法**：

- `蠕动` 失败时，几乎可以肯定是硬件映射、定位器方向、起始位姿或最基本的 `Follower` 使用问题，不用怀疑路径形状和机构。
- `路径测试` 通过，说明“路径跟随”这条链路基本成立；它没有机构，所以不能证明飞轮能到速、云台能到位、四球传感器能提前退出。
- `稳2` 失败时，至少能确定路径引擎本身在上一级是能工作的，于是可以把问题缩小到机构接口和时序。反过来，如果直接跑 `稳2`，一次“没得分”可能是五六个原因叠加，调试成本更高。

需要特别注意：**`路径测试` 的 9 段和 `稳2` 的 7 段不是同一条路线**。两者的起始位姿和多个点坐标都不同（例如 `路径测试` 的 start 是 `(86.0508, 135.3862, 90)`，`稳2` 的 start 是 `(89.4, 131.7, 90)`）。不能因为 `路径测试` 的第 1 段走通了，就认定 `稳2` 的第 1 段一定走通。

> **为什么先“蠕动”**：单直线把变量降到最少。它只验证“我告诉机器人起点和终点，它能不能按坐标走过去”。如果连这一步都不稳，讨论 9 段曲线或四发节奏没有意义。

> **为什么中间还要“路径测试”**：直线只验证一维。`路径测试` 用 Visualizer 导出的 9 段纯路径，验证曲线、连接点、连续执行和长路线的稳定性；它仍然不碰机构，所以仍然是“单一职责”的验证。

> **为什么最后才是“稳2”**：到了这一步，路径、吸球、飞轮、供球、云台、铲子全部参与，变量最多。它的价值不是“更高级”，而是**集成验证**；它不能替代前两级。

## 6.3 Pedro 3 在配置里怎么组装

### 6.3.1 先认识四个角色

- **Follower（路径跟随器）**：Pedro 3 的高层对象。你给它一条 `Path`，在每个控制循环调用 `follower.update()`，它负责算车该怎么走，并判断路径是否结束。它**不是** OpMode。
- **Localizer（本地化器）**：告诉 Follower“车现在在哪、朝向多少”。本项目用的是 `PinpointLocalizer`，底层是 goBILDA Pinpoint 里程计加 IMU。
- **Drivetrain（底盘）**：把 Follower 算出来的运动命令变成电机功率。本项目是 `Mecanum`（麦克纳姆轮）。
- **Foresight（路径/制动算法）**：Pedro 3 的路径跟随与制动算法，负责把速度/制动特性配置进跟随过程。它**不是相机、不是视觉、不是 AprilTag**；名字容易让人误解，这里先记牢。

官方文档对 Constants 的要求正好是这三类配置：Foresight 参数、底盘参数、本地化器参数，然后用一个 `create(HardwareMap)` 把它们组装成 `Follower`（见 [Pedro 官方 Constants 文档](https://pedropathing.com/docs/pathing/tuning/constants) 和 [Foresight 文档](https://pedropathing.com/docs/pathing/tuning/foresight)）。

### 6.3.2 本仓库的组装

`pedro/Constants.java` 里的关键方法是：

```java
public static Follower create(HardwareMap h) {
    return new Follower(
            new PinpointLocalizer(h, localizerConfig),
            new Mecanum(h, drivetrainConfig),
            new Foresight(foresightConfig)
    );
}
```

出处：[Constants.java#L70-L76](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/pedro/Constants.java#L70-L76)。

读这一段时，逐个对照上面的角色：

- `new PinpointLocalizer(h, localizerConfig)`：本地化器。`localizerConfig` 在 `Constants.java` 第 35–44 行，当前配置为设备名 `od`、`goBILDA_4_BAR_POD`、X 偏移 `88 / 25.4` 英寸、Y 偏移 `-138.6 / 25.4` 英寸，两个编码器方向都设为 `REVERSED`，长度单位为英寸。代码注释还记录了早期 `OnBot blue.java` 偏移（-64/-126.2 mm）和 Localization test 的历史对比；本章不把这些历史测试当作当前自动路线的验证结果。
- `new Mecanum(h, drivetrainConfig)`：底盘。`drivetrainConfig` 在第 21–31 行：`lf`、`lb`、`rf`、`rb` 四个电机，左侧 `FORWARD`、右侧 `REVERSE`，`manualBrakeMode` 为 `true`。名字和方向如果配错，机器人会走歪或原地转。
- `new Foresight(foresightConfig)`：路径/制动算法。`foresightConfig` 在第 45–69 行，包含前馈/反馈控制器的分段设置、最大前进/横移速度、自然减速度等。代码注释说明这组值是 2026-11-11 机器人上已安装的队伍 App 里的 Foresight 调参结果，旧的 11-05 参数在 Git 历史里。**这组值不是本仓库本轮重新上机调出来的**，加上路径跟随本身尚未验证，读者不要把“有参数”当成“已验证”。

### 6.3.3 Tuning.java 是干什么的

`pedro/Tuning.java` 用四个 `@Tuner` 方法暴露 AutoTune 流程：Mecanum、Pinpoint、Foresight 和综合测试。它把 `Constants` 里的配置传给对应的 Tuner，方便在机器人自带的调参网页上逐项辨识（例如前进/横移最大速度、制动系数、朝向 heading 的 kP 等）。官方文档把 Foresight AutoTuner 描述为自动确定 `ForesightConfig`，包括最大可达速度、制动系数和 kP 值（[Foresight 文档](https://pedropathing.com/docs/pathing/tuning/foresight)）。

要点：

- `Tuning.java` 是**调参入口**，不是比赛 OpMode 的运行时依赖。
- `Follower` 的运行时组装仍然只在 `Constants.create()` 里发生。
- 调参得到的数值要写回 `Constants.java` 才会在自动程序里生效；在调参网页上改的内存值重启后不会自动变成代码默认值。这一点和飞轮 `@Config` 的思路类似，详见第 7 章。

### 6.3.4 Foresight 不是视觉

这一章是自动阶段，但仍要提前纠正一个常见混淆：**Pedro 的 Foresight ≠ FTC 视觉**。Foresight 处理的是路径跟随中的速度、加速度和制动约束；它不知道场地上的 AprilTag，也不看相机。第 9 章会讲视觉和移动自瞄；两章不要把“Foresight 调参”和“视觉接入”混在一起。官方 [What's new with Pedro 3](https://pedropathing.com/docs/pathing/pedro3) 把 Foresight 列在路径/制动算法的新特性中，而不是视觉特性。

## 6.4 精读 `AutoCreep`：最短的那条直线

### 6.4.1 代码在做什么

`AutoCreep` 的全部逻辑只有一条直线和两个循环：

```java
public void runOpMode() {
    follower = Constants.create(hardwareMap);
    follower.setPose(start);
    follower.update();

    telemetry.addLine("蠕动 ready");
    telemetry.update();
```

出处：[AutoCreep.java#L29-L36](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoCreep.java#L29-L36)。

```java
    waitForStart();

    follower.follow(path1());
    follower.update();
    while (opModeIsActive() && !follower.atParametricEnd()) {
        follower.update();
        showTelemetry();
    }
```

出处：[AutoCreep.java#L37-L44](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoCreep.java#L37-L44)。循环结束后还有 `while (opModeIsActive())` 的空转等待（第 46–49 行），直到 OpMode 被结束。

逐行解释：

- `Constants.create(hardwareMap)`：按 6.3 的组装方式创建 `Follower`。这里**没有**创建吸球、飞轮、云台、铲子。
- `follower.setPose(start)`：把机器人当前位姿“告诉”Follower。注意它是**假设**，不是测量：机器人实际必须放在 `start` 附近，否则路径的场地坐标和机器人实际位置对不上。
- `follower.update()`：在等待 START 前先更新一次，让本地化器/跟随器进入可用状态。
- `waitForStart()`：FTC 的标准入口。AUTO 没有手柄输入，START 由 Driver Station 触发。
- `follower.follow(path1())`：交给 Follower 一条路径。
- `!follower.atParametricEnd()`：路径参数走到终点时退出循环。这里的 `atParametricEnd()` 是 Pedro 的路径完成判断，不是“机构动作完成”。
- 循环里每圈都调用 `follower.update()`；这是 Pedro 的基本要求，少了它机器人不会继续跟随。
- 循环结束后进入空转循环，保持 `follower.update()`，直到自动计时结束。

### 6.4.2 起始位姿和路径坐标

实际代码是：

```java
private final Pose start = poseFactory.of(132, 10, 180);
private final Pose path1 = poseFactory.of(131, 21, 180);
```

出处：[AutoCreep.java#L25-L26](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoCreep.java#L25-L26)。

也就是说，程序假设机器人从 `(132, 10, 180°)` 出发，沿直线到 `(131, 21, 180°)`。长度单位是英寸（本项目的 Pinpoint 单位配置为 inch），角度由 `PoseFactory.degrees()` 创建，用度数表达。

**这里有一个必须指出的不一致**：类注释第 14 行写的是 “Start (130, 10, 180) and drive to (130, 20, 180)”，和代码里的 `(132, 10, 180) → (131, 21, 180)` 不同。注释不会执行，代码才会。上机前必须确认哪一个是真正的物理起点——如果按注释摆放、按代码运行，机器人会从错误的位姿开始跟随。类似注释与实现不一致的情况在本仓库不止出现一次，读到时要养成“以代码为准、再用实验确认”的习惯。

### 6.4.3 为什么这一级只走直线

- 直线路径不涉及复杂的曲线连接和切线方向，减少路径几何的干扰。
- 没有机构动作，不会出现吸球堵转、飞轮掉速、云台回旋等变量。
- 位姿、heading、剩余距离和路径编号都会通过 `showTelemetry()` 输出，便于对照实际摆放位置。

### 6.4.4 新手常见误区

1. **把 `setPose()` 当成定位器会自己修正**：它只是给定初值。机器人不在假定位置时，误差不会被自动消除。
2. **只看 Driver Station 显示“跑完了”**：还要看终点位姿和 heading 是否接近预期；只跑完但方向偏了，仍不合格。
3. **在自动里调用 `gamepad1`**：AUTO 没有手柄输入；这也意味着紧急停止只能靠 Driver Station，而不是操作手接管。
4. **用注释坐标而不是代码坐标**：本章已经出现一个现成的反例。

## 6.5 精读 `PathTestAuto`：9 段纯路径与 Ivy

### 6.5.1 Ivy 的写法

`PathTestAuto` 用 Ivy 的 `Command` 和 `Scheduler` 组织 9 段路径：

```java
public Command autoRoutine() {
    return sequential(
            follow(follower, path1()),
            follow(follower, path2()),
            follow(follower, path3()),
            follow(follower, path4()),
            follow(follower, path5()),
            follow(follower, path6()),
            follow(follower, path7()),
            follow(follower, path8()),
            follow(follower, path9())
    );
}
```

出处：[PathTestAuto.java#L60-L72](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/PathTestAuto.java#L60-L72)。

运行时的顺序是：

```java
Scheduler.reset();
follower = Constants.create(hardwareMap);
follower.setPose(start);
follower.update();

waitForStart();
schedule(autoRoutine());

while (opModeIsActive()) {
    follower.update();
    Scheduler.execute();
    // telemetry ...
}
```

出处：[PathTestAuto.java#L75-L99](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/PathTestAuto.java#L75-L99)。

Ivy 在这里提供了三样东西：

- `Command`：把“跟随一条路径”包装成一个可调度的命令。
- `sequential(...)`：把 9 条命令按顺序串起来。
- `Scheduler`：在每个循环执行当前命令，命令完成后进入下一条。

`Scheduler.reset()` 在 OpMode 初始化时清空调度器；`schedule(autoRoutine())` 在 START 后提交整条序列；每个循环的 `Scheduler.execute()` 推进序列。`follower.update()` 仍然要自己调用，Ivy 不会替你做底层更新。

### 6.5.2 与 `AutoPath` 直接使用 Follower 的区别

| 对比项 | `PathTestAuto`（Ivy） | `AutoPath`（直接 Follower + 手写循环） |
|---|---|---|
| 路径顺序 | `sequential(follow(...), ...)` 声明式表达 | 方法调用顺序 + `runPath()` 手写 |
| 超时 | 没有为路径设置 deadline | 路径 3、5 有 5 秒 deadline |
| 定时动作 | 没有 | 路径 5 开始 1 秒后放下铲子 |
| 四球提前退出 | 没有 | `runPath()` 里检查，且受 `fullExitEnabled` 控制 |
| 机构动作 | 没有 | 吸球、飞轮、铲子、云台、供球 |
| 代码复杂度 | 低，接近 Visualizer 导出 | 高，需要自己管理状态机与安全条件 |

Ivy 更适合“路径就是全部逻辑”的纯路径测试。`AutoPath` 需要在一个路径进行期间同时管理机构、等待和超时，所以用了手写循环。需要强调：**不是 Ivy 做不到复杂逻辑**，而是当前 `AutoPath` 选择了手写方式；未来如果要用 Ivy 重构，必须保留现在这些超时和门控的语义。

### 6.5.3 关于 Ivy 的版本与 `AutoPath` 的过时注释

`PathTestAuto` 的类注释说明它按 Pedro Visualizer 的 “Export Java code → Full code” 结构生成，并额外补了 `Constants` 的 import，因为 Visualizer 不知道本工程的 `Constants` 在 `pedro` 子包里（[PathTestAuto.java#L21-L27](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/PathTestAuto.java#L21-L27)）。

`AutoPath` 的类注释则写着 “ivy is not used: ivy 1.0.0 targets Pedro 2.x ... while this project runs Pedro 3.0.2”（[AutoPath.java#L20-L21](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L20-L21)）。这句话已经过时：现在 `TeamCode/build.gradle` 第 40 行已经引入了 `com.pedropathing.ivy:pedro:1.1.1`，12-17 的 `PathTestAuto` 就在使用它。`AutoPath` 本身确实没有 import Ivy，但“项目不能使用 Ivy”或“Ivy 只面向 Pedro 2”的理由已经不成立。读旧注释时要结合当前构建文件。

### 6.5.4 `PathTestAuto` 的验证范围

它只验证路径。它不控制吸球、发射、炮台，所以它**不能证明**：

- 飞轮能到 3375 RPM；
- 供球时序正确；
- 四球传感器能让路径提前结束；
- 云台固定朝向是否能命中；
- 7 段 4 发的总时间能塞进 30 秒。

因此，`路径测试` 成功之后，下一步仍然是 `稳2` 的集成验证，而不是直接投入比赛。

## 6.6 精读 `AutoPath`（稳2）：7 段路径与 4 发

### 6.6.1 参数和路径几何

`AutoPath` 把主要参数集中在类顶部（[AutoPath.java#L38-L56](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L38-L56)）：

| 常量 | 值 | 含义 |
|---|---:|---|
| `AUTO_TARGET_RPM` | 3375 | 正常目标转速 |
| `FIRE_SECONDS` | 1.5 | 每次发射持续供球的时间 |
| `SPIN_UP_TIMEOUT_SEC` | 4.0 | 等待飞轮到速的上限 |
| `DWELL_SEC` | 3.0 | 采集段结束后原地停留的默认时间 |
| `PATH_DEADLINE_SEC` | 5.0 | 路径 3、5 的 deadline |
| `SHOVEL_DOWN` / `SHOVEL_UP` | 0.88 / 0.08 | 铲子两个位置 |
| `FIRE_POWER_AUTO` | 0.6 | 正常供球功率 |
| `FIRST_RPM` | 3355 | 第一发目标（比正常低 20 RPM） |
| `FOURTH_RPM` | 3350 | 第四发目标（比正常低 25 RPM） |
| `FIRST_FIRE_POWER` | 0.35 | 第一发供球功率 |
| `FOURTH_FIRE_POWER` | 0.6 | 第四发供球功率 |
| `AIM_BACK` | 179.0° | 第一发预瞄 |
| `AIM_RIGHT` | 85.0° | 第二发预瞄 |
| `AIM_BACK_LEFT` | 135.0° | 第三发预瞄 |
| `AIM_LEFT` | 85.0° | 第四发预瞄 |

路径点用 `PoseFactory.degrees()` 创建，例如：

```java
private final Pose start = poseFactory.of(89.4, 131.7, 90);
...
private final Pose point6 = poseFactory.of(94.4563, 19.1362, 22.3605);
...
private final Pose point7Start = poseFactory.of(94.4563, 19.1362, 45);
private final Pose point7 = poseFactory.of(128.9734, 51.0957, 180);
```

出处：[AutoPath.java#L73-L94](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L73-L94)。完整点集在文件中；这里只摘出说明问题的一段。

**注意点**：路径 3 的 `point3Start` 朝向是 `0°`，而路径 2 的终点 `point2` 朝向是 `6.1162°`；路径 7 的 `point7Start` 朝向是 `45°`，而路径 6 的终点 `point6` 朝向是 `22.3605°`。这些不是简单的“上一条终点等于下一条起点”，可能是有意覆盖朝向或建模时的选择，但必须通过实际运行确认。不要在没看懂路径 API 的情况下把它们改成看起来“一致”的值。

### 6.6.2 初始化：START 之前做什么

```java
public void runOpMode() {
    follower = Constants.create(hardwareMap);
    shooter = new ShooterSubsystem(hardwareMap);
    intake = new IntakeSubsystem(hardwareMap);
    shovel = new ShovelSubsystem(hardwareMap);
    gimbal = new GimbalSubsystem(hardwareMap);

    follower.setPose(start);
    follower.update();
    shooter.setTargetRpm(AUTO_TARGET_RPM);

    telemetry.addLine("AutoPath ready");
    telemetry.update();

    waitForStart();
```

出处：[AutoPath.java#L97-L111](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L97-L111)。

初始化阶段做了三件事：

1. 创建 `Follower` 和四个机构子系统。
2. 把 Follower 的位姿设到 `start`，更新一次。
3. 把飞轮目标设为 3375 RPM，但**此时还没有调用 `shooter.update()`**；真正开始闭环是在 START 后的第一次 `tick()`。因此，不能说“START 前飞轮已经在转”，只能说“目标已经设好”。

START 后才依次执行（[AutoPath.java#L113-L118](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L113-L118)）：

- `intake.startPosition()`：关闭挡板；
- `intake.setFirePower(0.6)`：设定正常供球功率；
- `shovel.startPosition()`：收铲；
- `gimbal.startPosition()`：云台回中；
- `gimbal.setFixedFacingDeg(AIM_BACK)`：预瞄第一发；
- `tick()`。

这与 TeleOp 的 `Robot.start()` 一样遵循“init 只做硬件/参数准备、不主动驱动机构，START 后才动舵机”的原则（第 2 章讲过）。自动程序没有手柄，START 后的每个动作都是程序自己负责的。

### 6.6.3 主流程：四发与七段

下面按代码顺序整理。**每一步的详细条件以后面的代码解读为准**。

| 顺序 | 动作 | 路径模式 / 机构 | 发射 |
|---|---|---|---|
| 1 | START 后预瞄、设第一发参数、等飞轮、发射 | 飞轮 3355 RPM、供球 0.35、云台 179° | 第 1 发，`fire()` 1.5 s |
| 2 | `path1()` | `INTAKE`，允许四球提前退出；结束后 `hold(3.0)` | — |
| 3 | `path2()` | `INTAKE`；四球提前退出关闭；结束后 `hold(1.0)`，放铲到 0.88，等飞轮，发射 | 第 2 发，正常 3375 RPM、供球 0.6 |
| 4 | `path3()`（5 s deadline） | `INTAKE`；完成后 `hold(3.0)`；关闭吸球 | — |
| 5 | `path4()` | `OFF`；收铲到 0.08，重新发瞄准角，等飞轮，`hold(1.0)`，发射 | 第 3 发，3375 RPM、供球 0.6 |
| 6 | `path5()`（5 s deadline） | `INTAKE`；开始 1 s 后放铲；完成后 `hold(3.0)` | — |
| 7 | `path6()` | `INTAKE`；四球提前退出关闭；收铲、目标改 3350 RPM、等飞轮、供球 0.6、发射 | 第 4 发 |
| 8 | `path7()` | `OFF`；走完后进入空闲循环 | — |

相关代码分布在 [AutoPath.java#L120-L175](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L120-L175)。这里有几个容易读错的点：

- **第 1 发不是先走路径再打**：它在 `path1()` 之前，属于“预瞄准 + 预到速 + 立即发射”。所以“7 段 4 发”不是“每段打完再打”，第一发与路径无直接关系。
- **第 2 发在 `path2()` 之后的 `hold(1.0)` 结束时打**；第 3 发在 `path4()` 之后；第 4 发在 `path6()` 之后。
- **第 2 发以前把铲子放下（0.88），第 3 发以前收回（0.08）**。第 4 发时铲子保持收起；第 4 发之后没有新的取球路径，直接走 `path7()`。
- **第一发参数是 3355 RPM / 0.35，不是类注释第 120 行写的“+10 RPM / 0.5”**。实际常量在第 47–48 行，“低 20 RPM / 0.35”；第 126–127 行在发射后把目标恢复为 3375、供球恢复为 0.6。这是注释与实现的直接冲突。

### 6.6.4 四发的完整参数

| 发次 | 触发位置 | 目标 RPM | 供球功率 | 云台角度 | 铲子 | 备注 |
|---:|---|---:|---:|---|---|---|
| 1 | START 后，`path1()` 之前 | 3355 | 0.35 | `AIM_BACK` 179° | 收起 | 发完恢复 3375 / 0.6 |
| 2 | `path2()` 后 `hold(1.0)` 结束 | 3375 | 0.6 | `AIM_RIGHT` 85° | 放下 0.88 | 瞄准角在 `path1()` 前就预设 |
| 3 | `path4()` 后 `hold(1.0)` 结束 | 3375 | 0.6 | `AIM_BACK_LEFT` 135° | 收起 0.08 | `path4()` 后重新下发瞄准角 |
| 4 | `path6()` 后，`waitForShooter()` 结束 | 3350 | 0.6 | `AIM_LEFT` 85° | 收起 | 目标在 `path6()` 之后才改为 3350 |

发射动作本身由 `fire()` 完成：把 `pathMode` 设为 `FIRE`，让 `IntakeSubsystem` 以 `fire=true` 运行 1.5 秒，然后回到 `OFF` 关闭挡板（[AutoPath.java#L256-L264](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L256-L264)）。`IntakeSubsystem` 的优先级是 `fire > stop > reverse > intake > idle`，所以 `fire()` 期间即使其它标志没清，供球也会优先执行（第 4 章）。

### 6.6.5 云台瞄准角度：固定朝向，不是视觉

`gimbal.setFixedFacingDeg(deg)` 的注释说角度是“相对车头、逆时针为正，0 为前方，90 为左，-90 为右，180 为后”（[GimbalSubsystem.java#L100-L114](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L100-L114)）。但 `AutoPath` 的注释又说明“云台左右物理镜像，所以两侧指令互换”，并且四个常量的命名/注释里有明显的不一致：

- `AIM_RIGHT = 85` 的注释是“second shot”；
- `AIM_LEFT = 85.0` 的注释是“fourth shot, 1 deg to the right”；
- `AIM_BACK_LEFT = 135` 的注释是“third shot: another 5 deg to the right”；
- `AIM_BACK = 179` 的注释是“behind, 1 deg to the right”。

`AIM_RIGHT` 和 `AIM_LEFT` 数值相同，名字却相反；`AIM_BACK_LEFT` 的注释又说向右。这里很可能混用了“云台物理方向”与“代码偏移方向”两套叫法。**在实车上确认左右之前，不要把常量名当成物理朝向的证据**。第 3 章和第 4 章讲了云台镜像和电位器；本章只需要知道：自动现在用的是固定角度，不是视觉闭环，而且角度的左右语义需要实车标定。

### 6.6.6 `waitForShooter()`、`hold()`、`runPath()` 的真实行为

这三段是“时序设计”的核心，也是风险最集中的地方。

**等待飞轮到速**：

```java
private void waitForShooter() {
    double t0 = getRuntime();
    tick();
    while (opModeIsActive() && !shooter.isReady() && getRuntime() - t0 < SPIN_UP_TIMEOUT_SEC) {
        tick();
    }
}
```

出处：[AutoPath.java#L247-L254](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L247-L254)。

`shooter.isReady()` 的定义是：目标大于 1 RPM 且滤波转速与目标之差在 `RPM_READY_TOLERANCE` 以内，当前容差是 100 RPM（[ShooterSubsystem.java#L181-L184](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/ShooterSubsystem.java#L181-L184)、[ShooterSubsystem.java#L41](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/ShooterSubsystem.java#L41)）。但 `waitForShooter()` 只等到“最多 4 秒”；4 秒到了之后**不会报错、不会跳过发射、也不会停止程序**，而是继续执行 `fire()`。也就是说，它只是一个“尽量等”的设计，不是“没到速就禁止发射”的门控。2026-12-16 的飞轮静态数据也只证明了空载稳态，不证明带球发射时的 `isReady` 判定一定合适（第 5 章）。

**采集停留**：

```java
private void hold(double seconds) {
    double t0 = getRuntime();
    tick();
    while (opModeIsActive() && getRuntime() - t0 < seconds) {
        if (intakeFull()) return;
        tick();
    }
}
```

出处：[AutoPath.java#L238-L245](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L238-L245)。

`hold(3.0)` 并不是无条件停 3 秒：只要 `intakeFull()` 为真，它就立即返回。`intakeFull()` 的条件是 `pathMode == INTAKE` 且四个球传感器全部有球（[AutoPath.java#L232-L235](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L232-L235)）。这是一条“提前结束采集”的优化，但它**没有检查 `fullExitEnabled`**。目前的调用顺序恰好使可能触发提前返回的 `hold()` 都发生在允许提前退出的采集段（路径 1、3、5 之后），路径 2、4 之后的 `hold()` 里 `pathMode` 已经被设成 `OFF`；所以目前还没有造成“本该打完再走、却提前离开”的实际差异。但这是依赖调用顺序的隐含假设：如果以后调整了 `pathMode` 的设置位置，`hold()` 就可能把一条要发射的路径提前结束。代码注释第 68–70 行对 `fullExitEnabled` 的意图写得很清楚，但 `hold()` 没有遵守它。

**路径跟随循环**：

```java
while (opModeIsActive() && !follower.atParametricEnd()) {
    double elapsed = getRuntime() - t0;
    if (deadlineSec > 0.0 && elapsed >= deadlineSec) return false;
    if (!actionDone && action != null && elapsed >= actionAtSec) {
        action.run();
        actionDone = true;
    }
    tick();
    // Four balls collected: leave this intake leg and go on to the next segment now.
    if (fullExitEnabled && intakeFull()) return true;
}
```

出处：[AutoPath.java#L216-L225](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L216-L225)。

`runPath()` 有三个退出条件：

1. `follower.atParametricEnd()` 为真（正常走完）；
2. deadline 到了（返回 `false`）；
3. `fullExitEnabled && intakeFull()`（返回 `true`）。

另外，`actionAtSec` 允许在路径开始后的某个时刻执行一次动作。本程序只有路径 5 用到：开始 1 秒后把铲子放下。若路径在动作执行前就正常走完，函数末尾会补执行一次；**若因为 deadline 提前返回，则不会补执行**。这意味着路径 5 如果超时，铲子可能根本没有被放下，后面的第 4 发就可能在错误铲子状态下进行。这是一个需要上机重点观察的边界。

**发射**：

```java
private void fire() {
    pathMode = PathMode.FIRE;
    double t0 = getRuntime();
    tick();
    while (opModeIsActive() && getRuntime() - t0 < FIRE_SECONDS) tick();
    pathMode = PathMode.OFF;
    tick();
}
```

出处：[AutoPath.java#L256-L264](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L256-L264)。

`fire()` 没有检查：

- `gimbal.isWrapRotating()`（云台是否正在 360° 回旋）；
- `gimbal.isTargetReachable()`（当前固定角是否在允许范围）；
- `shooter.isReady()`（飞轮是否到速）；
- 球传感器是否有球；
- 全局剩余时间是否足够继续发射（它只依赖 `opModeIsActive()` 在计时器结束时强制退出，没有“时间不够就不发射”的判断）。

它只是把路径模式切到 `FIRE`、循环 1.5 秒、再切回 `OFF`。第 84 行的项目现状也明确写了这一点：`AutoPath.fire()` 目前没有检查 `gimbal.isWrapRotating()`，有风险。第 9 章会讨论完整的发射门控应该长什么样；本章只需要记住：**当前的 `稳2` 是“按时间执行”的程序，不是“条件不满足就拒绝发射”的安全状态机**。

这一节还有一个容易忽略的后果：`AutoPath.tick()` 只调用 `follower.update()`、`shooter.update()` 和 `intake.update(...)`，**不调用 `gimbal.update(...)`**（[AutoPath.java#L184-L194](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L184-L194)）。因此，`setFixedFacingDeg()` 之后，云台的目标可达状态和回旋保护状态不会在每个循环持续刷新；当前自动用的是固定角，不需要位姿闭环，所以暂时没有“跟不上视觉目标”的问题，但这也意味着 `isTargetReachable()` 在自动里的时效性很有限。如果未来把视觉目标接进自动，必须补上每圈更新或等价的状态刷新。

### 6.6.7 4 球提前退出的准确条件

把“四球提前退出”说成“球满就提前走”是不准确的，准确条件要分三层：

1. `pathMode == PathMode.INTAKE`；
2. `intake.isAllFourBalls()` 为真（四个常闭球传感器都检测到球）；
3. `fullExitEnabled` 为真（`runPath()` 中）；或者当前在 `hold()` 中（`hold()` 不看这个标志，只要求第 1、2 条）。

`fullExitEnabled` 只在采集段设为 `true`，在结束于发射的路径之前设为 `false`（第 132、135、146、161、165 行）。意图是：采集段可以因为四球已满而提前去下一段，但“路径终点要发射”的段不能提前结束。前面已经指出，`hold()` 没有遵守这个意图标识。

还有一个细节：`intakeFull()` 依赖的 `intake.isAllFourBalls()` 是在 `intake.update()` 里读传感器的；`tick()` 会调用 `intake.update()`，所以它在路径循环和 `hold()` 中都会持续更新。若传感器没接好或方向配错，这一条件永远不会触发，自动会一直等满 3 秒（如果路径正常走完）。

### 6.6.8 遥测：能看到什么，看不到什么

`AutoPath.showTelemetry()`（[AutoPath.java#L266-L283](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L266-L283)）显示：

- `follower.pose()` 的 x、y、heading（heading 用 `Math.toDegrees` 转成度）；
- “炮台可达”；
- 当前路径的剩余距离、路径编号；
- 飞轮目标/实际；
- 云台朝向与偏移；
- 当前 `PathMode`。

看不到的重要信息包括：

- 云台电位器的实际位置、指令位置、回旋保护标志；
- 飞轮是否 `isReady()`、电压、功率、误差；
- 四个球传感器分别的状态；
- 当前是第几发、发射了多久、供球功率；
- 路径已经走了多久、是否接近 deadline；
- 是否因为四球提前退出、是否进入 `waitForShooter` 超时；
- LED/挡板/铲子状态。

而且 `AutoPath` 没有接入 Dashboard 的 `MultipleTelemetry` 数值拆分（`STATUS.md` 第 84 行明确说“仍未接 Dashboard 遥测”）。对一个包含时间敏感的自动程序来说，“为什么没发射/为什么提前走了”无法从当前遥测直接回答。第 7 章会讲如何把这类状态拆成可观察的字段；第 8 章会讲为什么日志和可复现性比一次“看起来成功”更重要。

### 6.6.9 时间预算：30 秒够不够

只看代码里的固定等待和动作，不算 7 段路径本身：

| 项目 | 最坏时长 |
|---|---:|
| 4 次 `waitForShooter()` | 4 × 4 = 16 s |
| 4 次 `fire()` | 4 × 1.5 = 6 s |
| `hold()`：3 + 1 + 3 + 1 + 3 | 11 s |
| **合计** | **33 s** |

这已经超过 30 秒自动阶段，**还没有算 7 段路径的行驶时间**。即使所有等待都是 0 秒，四次发射加五次停留也有 17 秒，留给 7 段路径的时间不到 13 秒。路径 3、5 各有 5 秒 deadline，但路径 1、2、4、6、7 没有 deadline；它们理论上可能一直占用到计时器结束。

这不是说程序一定会超时——四球提前退出、飞轮已经接近目标、实际 dwell 提前结束，都会让真实时间短一些——而是说：**代码没有“全局时间预算”这个概念，最坏情况不可控**。如果要把 `稳2` 投入比赛，至少需要：

- 给所有路径设置合理 deadline，或设置一个全局剩余时间检查；
- 在时间不足时停止继续发射，而不是让计时器强制结束；
- 用实际计时数据验证（当前没有上机数据）。

## 6.7 时序/流程图

（下图为流程示意，不是代码摘录；字符画按从上到下的执行顺序阅读。）

```
START（AUTO 30 s 计时器同时开始）
  │
  ├─ gimbal 预瞄 179°；target = 3355；firePower = 0.35
  ├─ waitForShooter（最多 4 s）
  ├─ fire 1.5 s ────────────────────────────────► SHOT 1
  ├─ target = 3375；firePower = 0.6
  │
  ├─ 预瞄 85°
  ├─ path1（INTAKE，四球可提前退出）
  │    └─ 结束后 hold(3 s)（四球满则立即返回）
  │
  ├─ path2（INTAKE，禁止四球提前退出）
  │    └─ 结束后 pathMode=OFF；hold(1 s)；铲子 0.88；waitForShooter ≤4 s
  │         └─ fire 1.5 s ──────────────────────► SHOT 2
  │
  ├─ 预瞄 135°
  ├─ path3（INTAKE，5 s deadline；四球可提前退出）
  │    └─ 正常走完才 hold(3 s)；然后 pathMode=OFF
  │
  ├─ path4；铲子 0.08；重新下发 135°；waitForShooter ≤4 s；hold(1 s)
  │    └─ fire 1.5 s ──────────────────────────► SHOT 3
  │
  ├─ 预瞄 85°
  ├─ path5（INTAKE，5 s deadline；开始 1 s 后铲子 0.88；四球可提前退出）
  │    └─ 正常走完才 hold(3 s)
  │
  ├─ path6（INTAKE，禁止四球提前退出）；铲子 0.08；target = 3350；
  │    waitForShooter ≤4 s；firePower = 0.6
  │    └─ fire 1.5 s ──────────────────────────► SHOT 4
  │
  ├─ path7（OFF）
  └─ while (opModeIsActive()) { tick(); }   // 保持到 30 s 计时结束
```

图中“四球可提前退出”仅指采集段结束前由 `runPath()` 或 `hold()` 返回，不代表发射段可以提前结束。`path3`、`path5` 的 deadline 到点返回 `false`，会跳过对应的 `hold(3 s)`；`path5` 还可能跳过 1 秒后的铲子动作。

## 6.8 精读代码

### 6.8.1 组装：`Follower` 的三件套

```java
public static Follower create(HardwareMap h) {
    return new Follower(
            new PinpointLocalizer(h, localizerConfig),
            new Mecanum(h, drivetrainConfig),
            new Foresight(foresightConfig)
    );
}
```

出处：[Constants.java#L70-L76](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/pedro/Constants.java#L70-L76)。解释见 6.3：`PinpointLocalizer` 提供位姿，`Mecanum` 提供电机输出，`Foresight` 提供路径跟随/制动参数。这个顺序来自官方文档的 `create()` 示例。

### 6.8.2 路径循环

```java
while (opModeIsActive() && !follower.atParametricEnd()) {
    double elapsed = getRuntime() - t0;
    if (deadlineSec > 0.0 && elapsed >= deadlineSec) return false;
    if (!actionDone && action != null && elapsed >= actionAtSec) {
        action.run();
        actionDone = true;
    }
    tick();
    // Four balls collected: leave this intake leg and go on to the next segment now.
    if (fullExitEnabled && intakeFull()) return true;
}
```

出处：[AutoPath.java#L216-L225](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L216-L225)。`elapsed` 用的是 OpMode 的运行时间，不是 Pedro 的路径时间；deadline 是绝对的首圈后经过秒数。`tick()` 在动作判断之后调用，所以动作执行和传感器更新在同一个控制节奏里，但顺序是“先判条件、再更新”。`fullExitEnabled && intakeFull()` 只在返回 `true` 时提前退出；如果 deadline 已到，返回 `false`，调用方（第 147、162 行）用 `if (runPath(...)) hold(3.0);` 决定是否停留。

### 6.8.3 每圈更新

```java
private void tick() {
    follower.update();
    shooter.update();

    intake.update(getRuntime(),
            pathMode == PathMode.FIRE,
            false,
            0.0,
            pathMode == PathMode.INTAKE);
    showTelemetry();
}
```

出处：[AutoPath.java#L184-L194](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L184-L194)。注意这里没有 `gimbal.update(...)`，也没有 `shovel.update()`（铲子由 `setPosition()` 直接写舵机）。`intake.update` 的五个参数依次是：时间、fire、stop、reverseTrigger、intakeRequested；`pathMode` 决定供球还是吸球。

### 6.8.4 发射

```java
private void fire() {
    pathMode = PathMode.FIRE;
    double t0 = getRuntime();
    tick();
    while (opModeIsActive() && getRuntime() - t0 < FIRE_SECONDS) tick();
    pathMode = PathMode.OFF;
    tick();
}
```

出处：[AutoPath.java#L256-L264](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L256-L264)。`fire()` 唯一的安全边界是 `opModeIsActive()` 和 1.5 秒时间；它不检查云台、飞轮或球传感器。它也不检查当前是否已经超过 30 秒；到点后循环退出，`pathMode` 可能停在 `FIRE` 直到 OpMode 被终止。

## 6.9 这套程序厉害在哪

这里的“厉害”是**设计上的可核查之处**，不是“已经成功”。

### 6.9.1 分级验证：把调试问题变小

`蠕动 → 路径测试 → 稳2` 的设计价值在于“故障定位”，而不是“看起来循序渐进”。如果直接跑 `稳2`，一次失败可能是：

- 路径点不对；
- Pinpoint 起始位姿不对；
- 电机方向错；
- 飞轮没到速；
- 云台角度错；
- 供球时序错；
- 四球传感器触发错误；
- 超时。

前两级把这些因素逐步剥离。它符合专业调试的基本原则：**先把不可控变量变成已知量，再做集成**。

### 6.9.2 用超时避免无限等待

`runPath()` 为路径 3、5 设置了 5 秒 deadline；`waitForShooter()` 为飞轮到速设置了 4 秒上限；`hold()` 允许四球提前结束。它们体现了“程序不能因为一个条件永远等下去”的意识，这对自动阶段尤其重要，因为 30 秒计时器不会等程序。

但要说清楚边界：这些超时目前只是**避免卡死**，不是**安全性门控**。deadline 到了会继续走，飞轮没到速也会发射。真正专业的做法应该是“超时 → 拒绝发射 → 记录原因”，或者“超时 → 进入安全的降级路线”。这也是从本章代码通向第 9 章发射门控的桥梁。

### 6.9.3 参数化和状态显式化

`AutoPath` 把目标 RPM、供球功率、等待时间、deadline、铲子位置集中在类顶部；用 `PathMode`（`OFF`/`INTAKE`/`FIRE`）表示当前球路状态；用 `fullExitEnabled` 表示是否允许四球提前退出。比起在循环里散落十几个布尔量，这种显式状态更容易审查。路径点用 `PoseFactory` 命名，也让“哪个点控制哪个拐弯”在代码里可查。

不足之处是：这些参数没有接入 Dashboard，仍是编译期常量；发射参数在四发之间是硬编码的；`fullExitEnabled` 与 `hold()` 的配合存在隐含假设。参数化的价值在于“容易改得对”，而不是“已经有参数”。

### 6.9.4 记录倾向

`STATUS.md`、日志和调参记录把“做了什么”和“没做什么”分开写（例如 12-16 的日志明确写“没有上机”，12-17 的日志明确写“安装后未启动”）。这让读者可以区分“代码存在”和“代码验证过”。对一个自动程序来说，这种记录习惯比一份漂亮的路线图更有价值。它也让本章能把所有未验证项如实列出来。

## 6.10 已知不足、上机风险与验证顺序

### 6.10.1 当前状态

- `AutoPath`、`AutoCreep`、`PathTestAuto` 三套自动都没有上机数据（[STATUS.md#L13](../FtcRobotController/reports/STATUS.md#L13)）。
- 12-17 只完成了 `PathTestAuto` 的编译、安装和 Robot Controller 重启；没有启动 OpMode，也没有路径实际效果数据（[2026-12-17 日志#L14-L21](../FtcRobotController/reports/log/2026-12-17.md#L14-L21)）。
- 12-15 日志记录已注册 `gogogo`、`稳2`、`蠕动`（[2026-12-15 日志#L16](../FtcRobotController/reports/log/2026-12-15.md#L16)）；这只能证明当时能编译/部署，不能证明自动能跑完。
- 12-16 的飞轮静态整定只覆盖无球、静态转速；动态喂球、高电压和位置表尚未验证（[2026-12-16 日志#L61-L70](../FtcRobotController/reports/log/2026-12-16.md#L61-L70)）。

### 6.10.2 代码层面的风险清单

| 风险 | 证据 | 影响 |
|---|---|---|
| 三套自动均未上机 | `STATUS.md` 当前状态 | 任何结论只能停留在“代码可编译、逻辑可读” |
| `fire()` 不检查回旋/可达/到速 | `AutoPath.java#L256-L264` | 可能在不安全或未准备好时供球 |
| `waitForShooter()` 超时后仍发射 | `AutoPath.java#L247-L254`、第 124/140/154/169 行调用 | 飞轮不在速度带内也可能发射 |
| `tick()` 不调用 `gimbal.update()` | `AutoPath.java#L184-L194` | 可达/回旋状态不持续刷新；固定角暂时可用，未来视觉接入会出问题 |
| `hold()` 不检查 `fullExitEnabled` | `AutoPath.java#L238-L245` | 当前调用顺序下尚未造成差异，但隐含假设脆弱 |
| 无全局时间预算 | 6.6.9 的计算；只有路径 3/5 有 deadline | 最坏情况超过 30 秒，可能被计时器强制结束 |
| 发射门控缺失 | 见上；TeleOp 的 RT 门控也只检查回旋（第 9 章会对比） | 自动无法解释“为什么没打/为什么打了” |
| 遥测不完整 | `AutoPath.java#L266-L283`；`STATUS.md#L84` | 难以诊断提前退出、超时、球满等情况 |
| 注释与代码不一致 | 第 120 行的第一发参数；第 20–21 行的 Ivy 说明；`AutoCreep` 第 14 行的坐标 | 读者可能按错误信息调路线 |
| `PathTestAuto` heading 未换算 | `PathTestAuto.java#L90` 直接打印 `heading()`；另外两处用了 `Math.toDegrees` | 读数单位口径不一致，需确认 `Pose.heading()` 的单位后再比较 |
| 路径切换点朝向不一致 | `path3Start` 与 `point2` 的朝向、`point7Start` 与 `point6` 的朝向 | 可能导致路径连接处转向，必须实车确认 |
| 四发角度命名/注释混乱 | `AIM_RIGHT` 与 `AIM_LEFT` 同为 85°；注释互称左右 | 无法仅凭代码判断物理左右，需标定 |

**关于“炮台可达”的补充**：`GimbalSubsystem` 用 `Math.abs(offset) <= 180°` 设置 `targetReachable`，而 `offset` 来自 `wrap180()`（[GimbalSubsystem.java#L105-L113](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L105-L113)），在当前实现下这个条件几乎总是成立。它不能替代真正的物理限位检查；未来做发射门控时，应按云台实际行程重新定义“可达”。这个问题在第 9 章还会出现。

### 6.10.3 建议的上机顺序（尚未验证，仅供参考）

1. **前置检查**：确认机器人配置仍是当前版本（特别是 `gimbalPot` 和 `od`）、Pinpoint 偏移和两个编码器方向、底盘电机方向、飞轮方向；确认电池电压和场地安全。AUTO 没有手柄接管。
2. **蠕动**：把机器人严格摆在 `(132, 10, 180°)`（或先确认注释与代码哪个是真实起点），只运行 `蠕动`，记录实际位姿、终点、heading、是否跑直。不要同时改路径点或机构参数。
3. **路径测试**：确认起点是 `(86.0508, 135.3862, 90°)`，运行 9 段纯路径，记录每段的时间和终点。由于 9 段的起点、部分点和 `稳2` 不同，这一步通过不能替代 `稳2` 的路径验证。
4. **稳2**：仅在前两级通过后运行。建议先空载跑（不放球）观察路径、飞轮和云台时序，再放球测试四球传感和发射；目前没有证据表明空载与带球在时间上等价，因此这两步都要记录，不能互相替代。
5. **重复**：一次跑完不是验证。至少重复多次，记录每次的差异；任何一次不同都要能解释。把结果写进日志，并明确写“已验证/未验证”。

如果 `稳2` 失败，回到上一级找原因，而不是先在 `AutoPath` 里改路径或加大 deadline。尤其是目前不能证明“路径跟随”和“机构时序”都正确，任何单次调整都可能把两个问题混在一起。

## 动手练习

以下练习都不需要机器人。

1. **画时序图**：不看 6.7 的图，仅根据 `AutoPath.java` 第 120–175 行和第 184–264 行，画出从 START 到 SHOT 4 的时序图。在图里标出每次 `waitForShooter()`、`hold()`、`runPath()` 的最长时间，以及三个被允许四球提前退出的路径。
2. **算时间预算**：按 6.6.9 的方法，假设 7 段路径实际耗时分别为 2、2、2、1.5、2、2、3 秒，`waitForShooter()` 每次实际等 1 秒，四球提前退出均不发生。计算总时间，判断是否超过 30 秒。再假设四次等待都到 4 秒，重新计算。
3. **找注释错误**：找出本章提到的至少三处“注释/说明与代码不一致”，用行号写出来，并说明读者为什么会因此误判。可以从第一发参数、Ivy 说明、`AutoCreep` 坐标、`waitForShooter` 的语义开始。
4. **审计一次发射**：假设第 2 发时云台还在回旋、飞轮实际为 3100 RPM、球传感器只有 2 个球。逐条检查 `AutoPath.fire()` 会不会发射，以及程序在哪里能看到这些状态。把“当前行为”和“你建议的发射门控条件”分开写。
5. **对照 IVY 版本**：阅读 `AutoPath` 类注释第 20–21 行、`PathTestAuto` 的 import 和 `TeamCode/build.gradle` 第 40 行，写一段 5–8 句话的说明：为什么“项目已经引入 Ivy 1.1.1”和“AutoPath 没有使用 Ivy”可以同时成立。

## 本章验收 / 自测

1. 为什么先跑 `蠕动` 而不是直接跑 `稳2`？请用“变量隔离”和“故障定位”两个角度回答。
2. `Constants.create()` 里的三个构造参数分别是什么？Foresight 是做什么的？它和视觉有什么关系？
3. 列出四发的 RPM、供球功率和瞄准角度。第一发和第四发为什么与正常值不同？（如果代码没有解释原因，请如实说“代码没有说明，只是硬编码参数”。）
4. 如果 `path3()` 第 5 秒还没有走完，`runPath()` 返回什么？程序接下来会做什么？`hold(3.0)` 会不会执行？
5. `AutoPath.fire()` 现在缺少哪些检查？请至少说出三项，并说出一个可能导致的后果。

## 延伸阅读

- 仓库内：
  - [第 3 章 底盘与定位](./03-底盘与定位-IMU-场向控制-Pinpoint.md)：Pinpoint 偏移、`setPose`/reset、Pedro 本地化器的角色。
  - [第 5 章 飞轮速度环](./05-飞轮速度环-从模型辨识到kS-kV与电压补偿.md)：`isReady()`、`RPM_READY_TOLERANCE` 和静态/动态差异。
  - [第 7 章 调试与数据](./07-调试与数据-FTC-Dashboard与PC自动整定.md)：为什么自动遥测要拆分字段、如何看曲线。
  - [第 9 章 视觉与移动自瞄](./09-视觉与移动自瞄-研究到接入.md)：完整的发射门控、移动射击和视觉接入路线。
  - [项目现状](../FtcRobotController/reports/STATUS.md)、[12-15 日志](../FtcRobotController/reports/log/2026-12-15.md)、[12-16 日志](../FtcRobotController/reports/log/2026-12-16.md)、[12-17 日志](../FtcRobotController/reports/log/2026-12-17.md)。
  - [移动自瞄研究：03 20106 落地方案与实验](../research/aim/03_20106落地方案与实验.md)：本仓库对“先静态、后移动”的研究建议，注意它是研究文档，不是已实现代码。
- 外部：
  - [Pedro Pathing 3：Constants](https://pedropathing.com/docs/pathing/tuning/constants)
  - [Pedro Pathing 3：Foresight](https://pedropathing.com/docs/pathing/tuning/foresight)
  - [Pedro Pathing 3：What's new](https://pedropathing.com/docs/pathing/pedro3)
  - [FTC 比赛资料（含 BIOBUZZ 竞赛手册）](https://ftc-resources.firstinspires.org/ftc/game)
  - [FTC Docs：自动切换到 TeleOp](https://ftc-docs.firstinspires.org/en/latest/programming_resources/shared/auto_load_opmode/auto-load-opmode.html)

> **读后提醒**：本章的“设计亮点”都来自现有代码的结构，不等于效果已经验证。任何关于自动路线的结论，在没有上机数据之前都只能标注为“待验证”。
