# FTC 主流框架 / 强队仓库代码结构与 2026 状态

采集时间：2026-11-19（PST）。全部数据来自 api.github.com、raw.githubusercontent.com、Maven 元数据，未使用 web_search。
约定：抓不到的写「未确认」，不猜版本号。

---

## 0. 底座：FTC SDK 12.0（BIOBUZZ）

证据：Pedro 官方 Quickstart 仓库的 README 就是 FTC SDK 12.0 release notes（该仓库 fork 自 FtcRobotController）：
https://raw.githubusercontent.com/Pedro-Pathing/Quickstart/master/README.md

- 版本串：`Version 12.0 (20260907-090034)`，赛季 BIOBUZZ (2026-2027)。
- **Breaking**：AprilTag Cluster 能力上线，旧 `AprilTagDetection` 循环会编译/运行错误，必须分支：
  ```java
  for (AprilTagDetection d : currentDetections) {
    if (d instanceof AprilTagSingleDetection) { ... } else { AprilTagClusterDetection c = (AprilTagClusterDetection) d; ... }
  }
  ```
- BIOBUZZ 的 AprilTag 会移动，SDK 明确写 **不适合做绝对场地定位**（原文：not suitable for absolute Field Localization）。cluster 的 origin 在 Cell 开口中心，便于瞄准。
- 其他：OctoQuad MK2 firmware v3.1.0 支持；AprilTag 库更新为 BIOBUZZ；@Utility OpMode（11.2 起）；Pinpoint 支持自 10.3。
- 12.0 依赖坐标：`org.firstinspires.ftc:{Inspection,Blocks,RobotCore,RobotServer,OnBotJava,Hardware,FtcCommon,Vision}:12.0.0`（见 Pedro Quickstart 的 build.dependencies.gradle）。

对 20106（Java + Dashboard + Pinpoint + 双飞轮 + 云台 + AprilTag）的直接含义：
1) 升级 SDK 12 时先改 AprilTag 分支；2) 定位主源继续 Pinpoint，AprilTag 只做相对瞄准/校验；3) Dashboard/第三方库要跟着 SDK 12 重编译验证。

---

## 1. Pedro Pathing（路径跟踪事实标准）

- 最新 release：**v3.0.2，2026-10-16**（tag v3.0.2，target main）
  https://github.com/Pedro-Pathing/PedroPathing/releases/tag/v3.0.2
  body：修 octoquad offsets、controller derivative/integral、piecewise heading；新增 vector/matrix/twist/velocity API；修 FusionLocalizer。
- 时间线：v3.0.0 2026-09-10（Foresight / PoseFactory / 新 Path API / AutoTune）；v3.0.1 2026-09-18；v3.0.2 2026-10-16。
- **v2 末版 v2.1.2，2026-05-07**（仍有 `com.pedropathing:ftc:2.1.2` 发布，lastUpdated 2026-05-07）。
- Maven Central 元数据（实测）：
  - `com.pedropathing:core` latest **3.0.2**，lastUpdated 20261016
  - `com.pedropathing:revhub` latest **3.0.2**（只有 3.0.0/3.0.1/3.0.2）
  - `com.pedropathing:ftc` latest **2.1.2**（2.0.2…2.1.2，v3 不再用这个坐标）
  - `com.pedropathing:ivy` **1.0.0**；`telemetry` **1.0.0**（2025-09-27）
  - `tuning`：Quickstart 里 pin 的是 **1.0.3**（metadata 未抓，latest 未确认）
  https://repo1.maven.org/maven2/com/pedropathing/revhub/maven-metadata.xml
- 仓库规模：220 stars / 226 forks / 7.98 MB / Java（GitHub API，2026-11-16 更新）。

### 代码结构（v3.0.2，main 分支 tree 实测）

```
core/                       # 纯 JVM 库，无 FTC SDK 依赖，Java 8
  src/main/java/com/pedropathing/
    algorithm/     Algorithm, Foresight, ForesightConfig, ForesightPowerAllocator
    api/           Paths, PoseFactory
    config/        ConfigVar, Configuration, Memoize, Modifier, Validator
    controllers/   Controller, PIDController, PiecewiseController, filters/KalmanFilter
    drivetrain/    Drivetrain, DrivePowers          # 抽象，不含具体底盘
    follower/      Follower, FollowerLog, ManualDrive
    localization/  Localizer, FusionLocalizer, MotionState
    math/          Matrix, Pose, Twist, Velocity, Vector, Vector2D
    paths/         Path, PathSegment, PathTracker, CompoundPath, Piecewise, TValue,
                   curves/{Line, Curve, BezierCurve, CompoundCurve, bezier/*}, interpolator/*
    utils/         Angle, Control, Timer, BijectiveMap, DebugString, Utils
revhub/                     # Android/FTC 适配层
  src/main/java/com/pedropathing/revhub/
    drivetrains/   Mecanum, CoaxialPod, Swerve (+*Config), CachedMotor
    localizers/    PinpointLocalizer, OTOSLocalizer, OctoQuadLocalizer,
                   TwoWheelLocalizer, ThreeWheelLocalizer, ThreeWheelIMULocalizer,
                   RevHubIMU, CustomIMU, Encoder (+*Config)
    Loggers
```
关键设计：**core 纯算法（可单测） / revhub 硬件适配**，v2 的 `com.pedropathing:ftc` 单体被拆成 `core` + `revhub`。

### 核心抽象（Follower.java 实测）

```java
Follower f = new Follower(localizer, drivetrain, algorithm); // 构造注入三件套
f.follow(path);            // Mode.FOLLOW
f.hold(pose, useScaling);  // Mode.HOLD
f.manual(fwd, lat, heading);// Mode.MANUAL
f.stop();                  // Mode.IDLE
f.update();                // 每 loop 调用：localizer.update() → algorithm.calculatePath(...) → drivetrain.drive()
f.withLogger(log -> telemetry.addData("Follower", log.toString())); // Consumer<FollowerLog>
```
- `Algorithm` 接口：`calculatePath(drivetrain, pathTracker, state, dt)` / `calculateHold(...)` / `completion()` / `closestTangent/Normal/Pose` / `remainingDistance()`；默认实现 `Foresight`（v3 宣传：12808 的 Line Test 顶速 +36%，是 Predictive Braking 的继任者）。
- `ConfigVar<T>`（`ConfigVar.of(true)`）作为运行期配置开关（如 holdEnd），替代 v2 的大量 static constants。
- 几何：`Pose` / `Twist` / `Velocity` / `Vector2D`，v3.0.2 才补齐 vector/matrix/twist/velocity API。
- 调参：AutoTune（机器人自托管网页，自动调 drivetrain/localizer/algorithm），加 `com.pedropathing:tuning`。

### 迁移成本（v2.1.x → v3.x）

官方文档 `content/docs/pathing/pedro3.mdx` 明说 "Pedro 3 is a major update and **full rewrite**"：
https://raw.githubusercontent.com/Pedro-Pathing/Docs/master/content/docs/pathing/pedro3.mdx

v2 写法（World_Championship_2026 实测，20106 同代）：
```java
@Configurable class Constants {
  static MecanumConstants driveConstants = new MecanumConstants()....xVelocity(85.09)...
  static FollowerConstants followerConstants = new FollowerConstants().mass(10.5)
      .predictiveBrakingCoefficients(new PredictiveBrakingCoefficients(...))
      .headingPIDFCoefficients(new PIDFCoefficients(...));
  static PinpointConstants localizerConstants = new PinpointConstants().forwardPodY(2.205)...
  static Follower createFollower(HardwareMap h) {
    return new FollowerBuilder(followerConstants, h).mecanumDrivetrain(driveConstants)
        .pinpointLocalizer(localizerConstants).pathConstraints(pathConstraints).build();
  }
}
```
v3 写法（Quickstart 官方模板）：
```java
public static Follower create(HardwareMap h) {
  // return new Follower(Drivetrain, Localizer, Foresight);
  return null;
}
```
→ 必须重写 Constants + 每个 OpMode 的 follower 调用（`FollowerBuilder`/`FollowerConstants`/`MecanumConstants`/`PinpointConstants`/`PathConstraints` 全部消失，改 ConfigVar + revhub 的 Drivetrain/Localizer 构造），无自动转换工具（官方 ConstantsConverter 只做 1.0.9→2.0.0）。
工作量估计：一个有 4-6 条 auto 的队 ≈ 2-4 人日（不含重新调参）；AutoTune 可省调参时间。
官方 Quickstart（v3）：https://github.com/Pedro-Pathing/Quickstart，2026-10-30 push，777 forks，build.dependencies.gradle = SDK 12.0.0 + `com.pedropathing:revhub:3.0.2` + `tuning:1.0.3`。
Ivy（可选命令层）：`com.pedropathing.ivy.Command/CommandBuilder`、`Commands.instant/infinite`、requirements/priority/BlockedBehavior/ConflictBehavior/InterruptedBehavior（见 NextFTC Mechanism.kt 的 import 与用法）。

---

## 2. Road Runner（ACM 官方，已冻结）

- 最新 release **v1.0.1，2025-01-05**；此前 v1.0.0 2024-07-22。**2026 年无 release**。
  https://github.com/acmerobotics/road-runner/releases/tag/v1.0.1
  v1.0.1 body：Add RaceAction、`fresh()` 结束 active trajectory、more requirement strings。
- 最后提交 **2025-11-02**（"Remove local.properties"），其后无活动；repo 仍非 archive。
- README 只有 4 行 → 文档在 https://rr.brott.dev/docs/ 。
- 代码形态：Kotlin；`com.acmerobotics.roadrunner:core:1.0.1`、`:actions:1.0.1`、`:ftc:0.1.25`；release notes 可见 Action 体系（`NullAction`/`InstantAction`/`RaceAction`）、`Pose2dDual`/`DualNum`、trajectory/marker。
- quickstart：https://github.com/acmerobotics/road-runner-quickstart（236 stars / 1739 forks），但 **仍 SDK 11.0.0**：
  ```groovy
  implementation "com.acmerobotics.roadrunner:ftc:0.1.25"
  implementation "com.acmerobotics.roadrunner:core:1.0.1"
  implementation "com.acmerobotics.roadrunner:actions:1.0.1"
  implementation "com.acmerobotics.dashboard:dashboard:0.5.1"
  ```
  最后 push 2025-10-31 → 未跟 SDK 12。
- 结论：RR 稳定但停更，新队不推荐；已有 RR 代码升级 SDK 12 需自行处理 AprilTag breaking + Kotlin/AGP 兼容（未验证）。

---

## 3. NextFTC Suite（Kotlin，唯一明确吃 SDK 12 的框架）

- 最新 release **v0.4.0，2026-11-16**（"Telemetry and Pedro Integration"）
  https://github.com/NextFTC/NextFTCSuite/releases/tag/v0.4.0
  同版本线：v0.3.0 2026-10-17（加 Blaze、Linear Actuator）、v0.2.1 2026-09-17、v0.2.0 2026-09-03、v0.1.0 2026-07-30。
- `gradle/libs.versions.toml` 实测：**ftc = 12.0.0**、kotlin 2.3.0、sloth 0.3.2、**pedro 3.0.1**（依赖 `com.pedropathing:revhub`）、ivy 1.1.1、ejml 0.41、ktor 3.6.1、blaze 0.1.67；gradle.properties `version = 0.4.0`。
- 模块（README + tree）：`util`（EventLoop/Log/WPILib struct）、`units`（类型安全单位）、`linalg`（EJML + Nat 幻影类型，编译期维度检查）、`control`（PID/LQR/feedforward/filters/profile + Pose2d/Rotation2d）、`hardware`（懒解析 hardwareMap 的 Kotlin 包装）、`telemetry`（自写 WPILOG + Ktor NT4 server，AdvantageScope 可看）、`telemetry-ftc`（每个 OpMode 一个 log/NT server）、`robot`、`pedro`（Pedro 集成）。
- `robot` 模块抽象（实测源码）：
  - `interface Mechanism { fun periodic() {}; val defaultCommand: Command; fun instant/infinite/coroutine(...) }`
  - `NextRobot` 聚合 Mechanism；`NextOpMode`（`disabledPeriodic/start/periodic/end`）+ `OpModeHook` 生命周期钩子；`RobotScanner`/`NextFTCOpModeScanner` 用 Sinister 反射注册 OpMode（不写 `@TeleOp`）；`Trigger`/`CommandGamepad`/`DriveCommands`；`BlazeOpMode` 走 Blaze 批量读。
  - Command 直接用 **Pedro 的 Ivy**（`com.pedropathing.ivy.Command`，带 requirements/priority/Blocked/Conflict/Interrupted 行为）。
- 迁移成本：Kotlin 2.3 + Sloth + Ivy + 反射注册，Java 队几乎等于重写；API 仍在 0.x（v0.1.0 才 2026-07）。
- 适合：Kotlin 队、想要 AdvantageScope 级日志与 WPILib 风格 control 的队。

---

## 4. SolversLib（FTCLib 续命版，Java 队最稳的命令层）

- **GitHub Releases 为空**（api 返回 `[]`）；tag 里最新是遗留的 v2.1.1（2023-02-22）；真实发布看 Maven：
  `org.solverslib:core` **latest 0.3.6**，lastUpdated **2026-09-16**
  https://repo.dairy.foundation/releases/org/solverslib/core/maven-metadata.xml
- 仓库仍活跃：最新提交 2026-11-11（readme 修链）；2026-11-09 修 GenericDebouncer 计时与 CRServoEx.stop()。default branch master，26 stars / 27 forks，BSD-3-Clause，Java 为主。
- 定位：FTCLib 的维护 fork，README 称 500+ 队使用；**vision 部分已删除**（建议直接用 SDK 内置 EasyOpenCV）。
- 模块：`core`、`examples`、`pedroPathing`（Pedro 集成）、`photon`、`brand`；包名已从 `com.arcrobotics.ftclib` 迁到 **`com.seattlesolvers.solverslib`**。
- core 结构（tree 实测）：
  ```
  command/     Command, CommandBase, Subsystem, SubsystemBase, CommandScheduler,
               CommandOpMode, Commands, CommandGroupBase, Sequential/Parallel*/Conditional/
               Deferred/Functional/Instant/Lambda/Repeat/Retry/StartEnd/Wait*/ProxySchedule...
               button/{Button, GamepadButton, Trigger}, old/*（兼容层）
  controller/  Controller, PIDController, PDController, PController, PIDFController,
               SquIDFController, CascadeController, wpilibcontroller/{ArmFeedforward,
               ElevatorFeedforward, ProfiledPIDController, RamseteController, SimpleMotorFeedforward}
  drivebase/   DifferentialDrive, HDrive, MecanumDrive, RobotDrive, swerve/coaxial/*
  gamepad/     GamepadEx, ButtonReader, TriggerReader...
  hardware/    Motor/MotorGroup/Encoder/CRServoEx/ServoEx/Sensor*
  purepursuit/ spline/ trajectory/ util/{InterpLUT, LUT, Debouncer, GenericDebouncer, Timing, MathUtils}
  ```
- 迁移成本：从 FTCLib 2.x 迁 → 改 groupId `org.solverslib` + 包名 `com.seattlesolvers.solverslib`，API 基本同名；从零接入成本低（纯 Java，不绑 pathing）。
- 适合：Java 队的 command/subsystem/按钮绑定/控制器/麦轮底盘；可与 Pedro 并存（有 pedroPathing 模块）。

---

## 5. FTC Dashboard（20106 在用）

- GitHub `acmerobotics/dashboard`、`acmerobotics/FtcDashboard`、`acmerobotics/dashboard/releases` 全部 **404** → 源码仓库现状**未确认**（可能已私有/迁移）。
- 构件仍发布：`com.acmerobotics.dashboard:dashboard` **latest 0.6.0**，lastUpdated **2026-05-16**（maven.brott.dev，实测 metadata）。
- RR quickstart pin 0.5.1；World_Championship_2026 用 Sloth 兼容版 `com.acmerobotics.slothboard:dashboard:0.2.4+0.5.1`。
- 对 20106：0.5.1 → 0.6.0 可升，但需回归 `@Configurable` 与 SDK 12 编译。

---

## 6. FeikerXD/World_Championship_2026（"强队仓库"？需降级看待）

- GitHub API：创建 2026-07-11，最后 push **2026-08-01**，**0 star / 0 fork / 614 KB**，Java，BSD-3-Clause-Clear，default main。
- 描述：`FTC competition robot. Vision-based targeting (Limelight/MegaTag), ballistic shooter RPM control, autonomous pathing (Pedro Pathing), custom controllers etc.`
- 实际依赖（build.dependencies.gradle + TeamCode/build.gradle 实测）：
  - **SDK 11.0.0**（不是 12）
  - `com.pedropathing:ftc:2.1.0` + `com.pedropathing:telemetry:1.0.0`
  - Sloth `dev.frozenmilk.sinister:Sloth:0.2.4` + `com.bylazar.sloth:fullpanels:0.2.4+1.0.12`
  - `com.acmerobotics.slothboard:dashboard:0.2.4+0.5.1`、commons-math3 3.6.1
- 结构（tree 实测）：
  ```
  TeamCode/src/main/java/org/firstinspires/ftc/teamcode/
    controller/
      intake/IntakeController, IntakeEnum
      shooter/PowerController, ShooterController, ServoController      # 双飞轮 + 弹道 RPM
      turret/TurretController                                          # 云台
      vision/limelight/BallDetectController, MegaTagController         # Limelight MegaTag
      localization/DriveHeadingController, ReLocalizationLL,
                   TunerLimeLightReLocalization/{Distance,X,Y}CoordinateTuner
      colorhui/huiController
    pedroPathing/Constants.java (v2 FollowerBuilder 写法), Tuning.java (59 KB，官方 tuning 模板拷贝)
    opModes/auto/{Blue24, Red24, BlueShim, RedShim, FarCry}             # 17 KB/个，含路径
    opModes/teleOp/{BlueOp, RedOp, ...}
    util/gamepad/GamepadPressedUtil
  ```
- 评价：**不能当权威强队仓库**。单人项目、0 star、类名随意（Bobot / SexOp / AhmetGay）、Tuning.java 是模板复制；但 `controller/{intake,shooter,turret,vision,localization}` 分层 + `MegaTagController` + 独立 `Constants` 的写法对 20106 有参考价值。版本落后（SDK 11 + Pedro 2.1.0），不要照抄依赖。

---

## 7. 给 20106 的采用顺序（Java + Dashboard + Pinpoint + 双飞轮 + 云台 + AprilTag）

1. **底座**：SDK 12.0 + Dashboard 0.6.0；Pinpoint 仍是定位主源。AprilTag 先做 `AprilTagSingleDetection/ClusterDetection` 分支，只用于相对瞄准/校验（BIOBUZZ tag 移动，SDK 明示不可绝对定位）。
2. **路径**：现状 Pedro 2.1.x + Pinpoint 继续用（本季最稳）；若本季要做大改/明年换，迁 Pedro 3.0.2（revhub），按 Quickstart 的 `pedro/Constants.java` 模板重写，并用 AutoTune 重调。**不要迁 Road Runner**（停更、quickstart 仍 SDK 11）。
3. **机构层**：保持 Java。双飞轮/云台若需要命令编排，引 SolversLib 0.3.6 的 `command` + `controller`（只取所需包），或自写 enum 状态机；**不要为了框架换 Kotlin/NextFTC**。
4. **日志/调参**：Dashboard `@Configurable` 调 flywheel PIDF / turret PID；后续可参考 NextFTC `telemetry` 与 Pedro v3 `FollowerLog` 做 WPILOG/NT4 → AdvantageScope。
5. **抄结构**（优先级）：
   - Pedro v3 `core`（纯算法，可 JVM 单测）/`revhub`（硬件适配）分层 —— 最值得抄。
   - NextFTC `Mechanism` + `OpModeHook` 生命周期 + `Trigger` 绑定。
   - SolversLib `CommandScheduler` + requirements + `button.Trigger`。
   - World_Championship_2026 的 `controller/*` 垂直分层（只抄分层，不抄命名/硬编码/版本）。

---

## 8. 未确认 / 待补

- `com.pedropathing:tuning` 的 latest 版本（Quickstart pin 1.0.3，metadata 未抓）。
- FTC Dashboard 源码仓库现状（三个 GitHub 路径均 404）。
- SolversLib `0.3.6` 的发布日期只有 Maven `lastUpdated=2026-09-16`，无 release notes。
- Road Runner 是否会在 2026-27 赛季发新版（当前无迹象）。
- World_Championship_2026 是否真是"World Championship"参赛队仓库（无 README/奖项信息，0 star，倾向个人项目）。
