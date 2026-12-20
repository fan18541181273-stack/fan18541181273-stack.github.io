# FTC 20106 工程流程（可执行版）

> 调研日期：2026-11-19。对象：3–8 人学生队，Java + Android Studio + FTC Dashboard 0.6，BIOBUZZ 机器人（双飞轮 / 云台 / Pinpoint）。
> 本文件是“能照着做”的流程与模板，不是泛泛的方法论。可直接复制的文件在 `research/_notes/templates/`。
> 适用边界：FTC SDK **没有** WPILib 的 CommandScheduler / SubsystemBase / DataLogManager / 官方仿真；WPILib 文档只借用“结构、测试、CI”思想，API 不能照搬。FTC 的遥测/调参主力是 FTC Dashboard，自动路线可用 Road Runner 1.0 Actions。

---

## 0. 先修三个前置（否则后面全是空转）

1. **换远程仓库**。当前 `FtcRobotController/` 的 `origin` 仍是 `https://github.com/FIRST-Tech-Challenge/FtcRobotController.git`，分支 `master`，`reports/`、`tools/`、`CLAUDE.md` 全部未提交。先建队仓（建议 `20106/ftc-2026`），再：
   ```powershell
   cd FtcRobotController
   git remote rename origin upstream
   git remote add origin https://github.com/<队>/ftc-2026.git
   git checkout -b main
   git add -A
   git commit -m "chore: import team code, reports, deploy tooling"
   git push -u origin main
   ```
   以后**只**向自己的 `origin` 推，绝不向 `upstream` 开 PR（官方 SDK 不接受队伍代码）。
2. **保护 main**：Settings → Branches/Rulesets：Require PR、Require 1 approval、Require status checks（`Build + unit tests`）、Require conversation resolution、Disallow bypass。GitHub Free 私有库若没有 Ruleset，就退化为“CI 必绿 + 口头约定 + 只有队长能点 merge”。
3. **把官方模块设为只读区**：`FtcRobotController/FtcRobotController/`（SDK 模块）任何人不改；CI 的 guard job 会拦。

---

## 1. 仓库结构模板

```
FtcRobotController/                     # git 仓库根（保持现状，不搬家）
├─ TeamCode/
│  ├─ build.gradle                      # 只加测试依赖与 testOptions
│  └─ src/
│     ├─ main/java/org/firstinspires/ftc/teamcode/
│     │  ├─ Robot.java                  # 组合根：new 子系统 + 固定 periodic 顺序
│     │  ├─ HardwareNames.java          # 唯一硬件名字符串来源（必须=DS 配置）
│     │  ├─ BuildInfo.java              # git SHA / 构建时间（可手填，见 §3.4）
│     │  ├─ subsystems/
│     │  │  ├─ drivetrain/{Drivetrain.java, DrivetrainIO.java, RealDrivetrainIO.java}
│     │  │  ├─ shooter/{Shooter.java, ShooterIO.java, RealShooterIO.java}
│     │  │  ├─ turret/{Turret.java, TurretIO.java, RealTurretIO.java}
│     │  │  ├─ intake/{Intake.java, IntakeIO.java, RealIntakeIO.java}
│     │  │  └─ vision/{Vision.java, VisionIO.java}
│     │  ├─ opmodes/
│     │  │  ├─ teleop/TeleOpBlue.java
│     │  │  ├─ auto/AutoBlue.java
│     │  │  └─ test/{SmokeTest.java, DryRun.java, DashboardTest.java}
│     │  ├─ tuning/{FlywheelTuner.java, TurretTuner.java, PinpointTuner.java, MotorTuner.java}
│     │  └─ util/{RpmMath.java, TurretMath.java, InterpTable.java, PoseMath.java, AutoState.java}
│     └─ test/java/org/firstinspires/ftc/teamcode/       # 仅 JVM，无 Android 依赖
│        ├─ util/{RpmMathTest.java, TurretMathTest.java, InterpTableTest.java, PoseMathTest.java}
│        └─ subsystems/{ShooterTest.java, TurretTest.java, AutoStateTest.java}
├─ docs/{architecture.md, hardware-map.md, telemetry.md, controls.md}
├─ reports/{STATUS.md, tuning.md, log/YYYY-MM-DD.md, matches/}
├─ config/{robot-config.md, gamepad-map.md, dashboard-layout.md}
├─ tools/{deploy.ps1, check.ps1, pull-logs.ps1}
└─ .github/
   ├─ workflows/android-ci.yml
   ├─ PULL_REQUEST_TEMPLATE.md
   └─ CODEOWNERS
```

**硬规则（评审时逐条查）**

- 只有 `Real*IO.java` 可以出现 `hardwareMap` / `DcMotor` / `Servo` / `GoBildaPinpointDriver`；`subsystems/*.java` 与 `util/` 不得 import `org.firstinspires.ftc.*` 或 Android 类。
- 所有硬件名字只在 `HardwareNames.java` 出现；字符串必须与 Driver Station 配置逐字一致。
- `util/` 只放纯函数（输入输出都是 double/int），这样才能在 CI 里跑。
- 每个子系统只暴露 `setTarget...() / update(dt) / atTarget() / stop()`；禁止跨子系统直接摸电机。
- `@Config` 参数必须 `public static` 非 `final`；**在使用点读取**，不要在构造函数里拷贝（Dashboard 文档的 stale-copy 陷阱）。多线程可见性加 `volatile`。
- `Robot.java`、`HardwareNames.java`、`opmodes/` 归主会话（integrator）所有，子系统会话不碰。

**现有文件迁移映射**

| 现在 | 迁到 |
|---|---|
| `TeleOp/realBlue.java` | `opmodes/teleop/TeleOpBlue.java` + 各 `subsystems/*`（先抽 IO，再搬逻辑） |
| `TeleOp/realBlueShooter.java` | `tuning/FlywheelTuner.java`（调参专用，不进比赛路径） |
| `TeleOp/Motor00SpeedTest.java` | `tuning/MotorTuner.java` |
| `DashboardTest.java` | `opmodes/test/DashboardTest.java` |

**硬件名契约（照抄 `reports/STATUS.md`，写进 `HardwareNames.java`）**

| 名称 | 类型 | 用途 |
|---|---|---|
| `0` / `2` / `1` / `3` | 电机 | 底盘：左前 / 右前 / 左后 / 右后（顺序不要凭感觉，照 DS） |
| `00` / `01` | 电机 | 飞轮：左 / 右（28 ticks/rev） |
| `02` | 电机 | 云台（gimbal，112 ticks/rev） |
| `03` | 电机 | 吸球 / 送球 |
| `s00` / `s0` | 舵机 | 吸球左右 |
| `s01` / `s02` / `s05` | 舵机 | 俯仰 / 扳机 / RGB |
| `d0` / `d1` / `d3` | 数字 | 待确认 |
| `odo` | Pinpoint | 里程计（4-bar pod，offsets `-43.5, -125.83 mm`，方向 FORWARD/REVERSED） |

---

## 2. 分支 / worktree / PR / 评审

### 2.1 分支模型（小队伍够用）

| 分支 | 用途 | 生命周期 |
|---|---|---|
| `main` | 永远可编译、可部署；只接受 PR | 永久 |
| `feat/<subsystem>-<topic>` | 新功能，如 `feat/shooter-feedforward` | 合并即删 |
| `fix/<topic>` | 修 bug | 合并即删 |
| `tune/<subsystem>` | 只改参数/调参 OpMode | 合并即删 |
| `auto/<name>` | 自动路线 | 合并即删 |
| `release/<event>-<date>` | 赛前冻结，如 `release/biobuzz-1206` | 赛后保留 tag |

- 合并方式：**Squash and merge**，main 保持线性；PR 标题用 `subsystem: 结果`（如 `shooter: add kF auto-calc + recovery telemetry`）。
- 分支寿命 ≤ 3 天；超过就拆小 PR。
- 赛前 **T-48h 起只允许 fix + 参数回滚**，禁止重构。

### 2.2 每会话一个 worktree（直接解决 Gradle 抢 build 目录）

```powershell
# 在主仓库执行一次
git worktree add ..\wt-shooter -b feat/shooter-feedforward origin/main
git worktree add ..\wt-turret -b feat/turret-wrap origin/main
# 各会话在自己的目录里开 Android Studio / 跑 gradle
```

- 一个 worktree 只给一个会话；**不要两个会话在同一个目录跑 Gradle**（你们 11-12 的构建失败就是残留 Gradle 进程抢 `build/`）。
- 部署唯一入口 `tools/deploy.ps1`（自带全局锁）；只从 `main` 的集成 worktree 部署；`-Stay` 只给人手动调参用，会话不要跑。
- 切机器人 Wi-Fi 前/后各通知对方一次；部署后一定切回外网。

### 2.3 PR 模板（复制 `templates/PULL_REQUEST_TEMPLATE.md`）

```markdown
## 改了什么 / 为什么
<!-- 1–3 行；关联 issue/日志 -->

## 测试证据（缺一不可）
- [ ] `tools\check.ps1` 通过（贴最后 10 行）
- [ ] 新增/更新单测：`___Test`
- [ ] 无硬件验证：DryRun / JVM test：___
- [ ] 实机 smoke：`SmokeTest`，电池 ___ V，结果 ___
- [ ] 改了参数 → `reports/tuning.md` 已加行（日期/电池/git SHA/5 次结果）
- [ ] 改了状态 → `reports/STATUS.md` 已更新
- [ ] 新增遥测字段 → `docs/telemetry.md` 已登记

## 风险与回滚
<!-- 影响哪个子系统；如何一键回滚（revert / 参数恢复值） -->

## 截图/日志
<!-- Dashboard 截图、logcat、CSV 摘要；大文件不要进 git -->
```

### 2.4 评审清单（reviewer 照着点，5 分钟）

1. **边界**：`subsystems/` 无 `hardwareMap`、无 Android import；硬件名全部来自 `HardwareNames`。
2. **单位**：变量名带单位（`Rpm`、`TicksPerSec`、`Deg`、`In`）；`kF` 这类必须注释“power per RPM”还是“output per tick/s”。（现仓库 `realBlue` 的 `kF=0.00017` 与 `realBlueShooter` 的 `kF=12.0` 是两套控制器的两套单位，极易误改。）
3. **数学**：角度 wrap、除零、clamp、`dt<=0`、NaN；插值表越界。
4. **实时性**：`update()` 内无 `sleep`、无字符串拼接、无 `String.format`；循环预算 < 20 ms（50 Hz 留余量）。
5. **安全**：`stop()` 真的断输出；失联/超时/低电有兜底；云台软限位。
6. **可测**：新逻辑是否放进纯函数/可注入 IO；否则打回。
7. **遥测**：关键量有 key、有单位、频率合理；没有每 loop 刷爆 Dashboard。
8. **记录**：`tuning.md`/`STATUS.md` 是否同步；PR 是否只改自己负责的目录。

### 2.5 CODEOWNERS

见 `templates/CODEOWNERS`。把 `<lead>`、`<drive>` 等换成 GitHub 用户名/团队。私有库的 CODEOWNERS 需要 owner 有写权限；没有 org team 就直接写个人。

---

## 3. GitHub Actions 编译工作流

### 3.1 事实基础

- WPILib 官方 CI 教程的做法：`ubuntu` runner + 容器、`chmod +x gradlew`、`./gradlew build`；FTC 不需要 roboRIO 容器，但 **JDK 17 + Android SDK 30** 必须有。
- 本项目实际版本：AGP **8.13.2**、Gradle **9.1.0**、`compileSdkVersion 30`、`sourceCompatibility 1.8`、FTC SDK **12.0.0**、Dashboard **0.6.0**。JDK 17 可编译（Gradle 9 最低 17）。
- `TeamCode` 目前**没有** `src/test` 与 JUnit 依赖，先加（见 3.4），否则 `testDebugUnitTest` 是空任务。
- 官方仓库的 `.github/PULL_REQUEST_TEMPLATE.md` 只有一句“看 CONTRIBUTING”，必须换掉。

### 3.2 完整 YAML（`FtcRobotController/.github/workflows/android-ci.yml`）

> 落盘：`New-Item -ItemType Directory -Force FtcRobotController\.github\workflows`，把 `research/_notes/templates/android-ci.yml` 复制过去；PR 模板与 CODEOWNERS 同理。当前 `.github/workflows/` 不存在。

```yaml
name: android-ci

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
  workflow_dispatch:

concurrency:
  group: ci-${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

permissions:
  contents: read

jobs:
  build:
    name: Build + unit tests
    runs-on: ubuntu-latest
    timeout-minutes: 30
    steps:
      - uses: actions/checkout@v7

      - name: Set up JDK 17
        uses: actions/setup-java@v6
        with:
          distribution: temurin
          java-version: '17'

      - name: Set up Android SDK
        uses: android-actions/setup-android@v4

      - name: Install platform 30 (project compileSdk)
        run: sdkmanager "platforms;android-30"

      - name: Set up Gradle (cache)
        uses: gradle/actions/setup-gradle@v6

      - name: Compile + JVM unit tests
        run: ./gradlew :TeamCode:assembleDebug :TeamCode:testDebugUnitTest --stacktrace

      - name: Upload APK
        if: success()
        uses: actions/upload-artifact@v7
        with:
          name: TeamCode-debug-apk-${{ github.sha }}
          path: TeamCode/build/outputs/apk/debug/*.apk
          if-no-files-found: error
          retention-days: 14

      - name: Upload test report
        if: always()
        uses: actions/upload-artifact@v7
        with:
          name: test-report-${{ github.sha }}
          path: TeamCode/build/reports/tests/testDebugUnitTest
          if-no-files-found: ignore
          retention-days: 7

  guard:
    name: PR guard (official SDK untouched)
    if: github.event_name == 'pull_request'
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0
      - name: Fail if FtcRobotController/ module changed
        run: |
          set -euo pipefail
          git fetch --no-tags origin "${{ github.base_ref }}"
          changed=$(git diff --name-only "origin/${{ github.base_ref }}...HEAD" -- FtcRobotController/)
          if [ -n "$changed" ]; then
            echo "::error::Do not modify the official SDK module:"
            echo "$changed"
            exit 1
          fi
```

**为什么是这些版本**：`checkout@v7`、`setup-java@v6`、`setup-android@v4`、`setup-gradle@v6`、`upload-artifact@v7` 均为各仓库当前 README 示例里的主版本（2026-11 抓取）。若某天报“action not found”，把主版本降一档（v6→v5 等）即可，不必改结构。

### 3.3 性能与成本

- 首次跑约 5–8 分钟（下载 Gradle 9.1 + SDK 30 + 依赖）；缓存命中后约 2–3 分钟。
- 私有库免费额度 2000 min/月；按 5 min × 40 次/月 = 200 min，够用。公开库不计费，但别把密码/keystore 提交进去。
- 不要在 `pull_request` 上加 `paths-ignore: docs/**`：被跳过的 required check 会一直 pending，PR 反而合不了。

### 3.4 为测试做的 `TeamCode/build.gradle` 最小改动

```gradle
android {
    // ...现有配置...
    testOptions {
        unitTests.returnDefaultValues = true   // Android 桩方法返回默认值；纯数学测试不应依赖它
    }
}

dependencies {
    // ...现有依赖...
    testImplementation 'junit:junit:4.13.2'
}
```

- 用 JUnit 4：AGP 默认支持，零插件；WPILib 用 JUnit 5，但 FTC 的 Android 模板加 JUnit 5 要额外配置，8 人队没必要。
- `returnDefaultValues = true` 只是让误 import Android 的测试不炸；真正的规矩是 `util/` 不 import。
- 想显示 git SHA：在 `TeamCode/build.gradle` 的 `defaultConfig` 加 `buildConfigField "String", "GIT_SHA", "\"${'git rev-parse --short HEAD'.execute().text.trim()}\""` 并开 `buildFeatures { buildConfig true }`；取不到 git 时给 `"dev"` 兜底（CI 的 checkout 有 `.git`，可用）。

### 3.5 本地等价检查（`tools/check.ps1`）

```powershell
$root = Split-Path $PSScriptRoot -Parent
Push-Location $root
try {
    & .\gradlew.bat :TeamCode:assembleDebug :TeamCode:testDebugUnitTest --console=plain
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    git diff --check   # 空白/冲突标记
} finally { Pop-Location }
```

提交前必须跑；CI 只是最后一道门，不是第一道。

### 3.6 常见失败排查

| 现象 | 原因 | 处理 |
|---|---|---|
| `SDK location not found` | 没有 `local.properties`/`ANDROID_HOME` | setup-android 会设 `ANDROID_HOME`；本地用 Android Studio 生成的 `local.properties`（**不要提交**） |
| `Failed to find platform android-30` | sdkmanager 没装 | 就是 YAML 里那步；手动 `sdkmanager "platforms;android-30"` |
| `Permission denied: ./gradlew` | Linux 无执行位 | `chmod +x gradlew` 后提交权限位；或 YAML 加一步 |
| `Could not resolve com.acmerobotics.dashboard` | `maven.brott.dev` 未加 | `TeamCode/build.gradle` 已有；CI 无需额外配置 |
| 构建卡在 `:FtcRobotController:...` | 改了官方模块 | guard 会先拦；本地 `git checkout -- FtcRobotController/` |
| 测试报 `Method ... not mocked` | 测试 import 了 Android/FTC 类 | 把逻辑抽到 `util/`；不要靠 `returnDefaultValues` 掩盖 |

---

## 4. 测试金字塔（纯数学 → 无硬件 OpMode → 实机 smoke）

FTC 没有 WPILib 的 desktop simulation；这里的“无硬件”= **IO 接口 + 假实现**，不是官方仿真。分四层：

| 层 | 跑在哪 | 何时跑 | 目标时长 | 数量目标 | 例子 |
|---|---|---|---|---|---|
| L0 编译 | 本地 + CI | 每次 push/PR | < 3 min | 1 | `assembleDebug` |
| L1 纯数学单测 | JVM（CI） | 每 PR | 10–60 s | 20–40 个断言组 | `RpmMathTest`、`TurretMathTest`、`InterpTableTest`、`PoseMathTest` |
| L2 无硬件逻辑/OpMode | JVM + RC 上 DryRun | 每 PR + 每次合并 | 1–3 min | 5–10 个场景 | `ShooterTest`（假飞轮一阶响应）、`AutoStateTest`、`DryRun` |
| L3 实机 smoke | 机器人 | 每次集成/赛前 | 10–15 min | 4 个 OpMode | `SmokeTest`、`PinpointTuner`、`FlywheelTuner`、`TurretTuner` |

### 4.1 L1：纯数学单测（最高性价比）

只测“算得对”，不碰硬件、不碰 OpMode、不碰 Android：

- `RpmMath`：`ticks/s ↔ RPM`（28 ticks/rev）、`kF = 32767 / maxTicksPerSec`、clamp、`atSpeed` 容差；给 3 组黄金值。
- `InterpTable`：距离→RPM/俯仰插值；端点、越界、单调性、空表。
- `TurretMath`：`[-180,180)` wrap、最短路径误差、112 ticks/rev、软限位、角速度前馈。
- `PoseMath`：Pinpoint mm→in、红/蓝联盟镜像、到目标距离、角度归一。
- `AutoState`：状态迁移、超时、cancel 后归零。

示例（无任何 FTC import）：

```java
public final class RpmMathTest {
    @Test public void ticksPerSecToRpm_28Ticks() {
        assertEquals(2500.0, RpmMath.toRpm(1166.6667, 28.0), 0.5);
    }
    @Test public void kfFromFreeSpeed_isInverse() {
        assertEquals(32767.0 / 3000.0, RpmMath.kfFromMaxTicksPerSec(3000.0), 1e-9);
    }
}
```

### 4.2 L2：无硬件 OpMode（IO 接口 + Fake）

```java
public interface FlywheelIO {
    double velocityTicksPerSec();
    void setPower(double power);
}

public final class Shooter {
    private final FlywheelIO io;
    private final ShooterConstants c;
    public Shooter(FlywheelIO io, ShooterConstants c) { this.io = io; this.c = c; }
    public void update(double dt) {
        double v = io.velocityTicksPerSec();
        double err = c.targetTicksPerSec - v;
        io.setPower(clamp(c.kF * c.targetTicksPerSec + c.kP * err, -1, 1));
    }
}
```

```java
final class FakeFlywheel implements FlywheelIO {
    double v;                       // ticks/s
    double tau = 0.25;              // 一阶惯性
    public double velocityTicksPerSec() { return v; }
    public void setPower(double p) { target = p; }
    void step(double dt) { v += (maxTicks * target - v) * dt / tau; }
}
```

测试：目标 3000 RPM，跑 1.5 s，断言 `|err| < 100 RPM`、超调 < 10%、无 NaN。这样“飞轮控制”在没机器人时就能回归。

“无硬件 OpMode”有两种落地：

1. **JVM 里跑逻辑**（首选，进 CI）：`Robot`/`Shooter` 不继承 `OpMode`，测试直接 `update(dt)`。
2. **RC 上 `DryRun`**（验证 OpMode 生命周期/调度/遥测）：`@TeleOp class DryRun extends LinearOpMode`，内部 new 假 IO，不 `hardwareMap.get` 任何电机，跑固定 10 s 序列并把 PASS/FAIL 打到 Dashboard/DS。

不建议一上来引入 Robolectric：配置重、测的还是 Android 桩，性价比低于把逻辑抽纯。

### 4.3 L3：实机 smoke（`SmokeTest`）

低功率、轮子架空、逐项确认；每项显示 `PASS/FAIL` + 电池电压：

| 按键 | 动作 | 判据 |
|---|---|---|
| A | 左飞轮 0.2 持续 1 s | 编码器 ticks 增加、方向为正 |
| B | 右飞轮 0.2 持续 1 s | 同上，左右符号一致 |
| X | 云台 +10° → -10° | 角度变化、无堵转、软限位生效 |
| Y | 吸球 0.3 持续 1 s | 电机转、电流 < 堵转阈值 |
| D-pad ↑ | 读 Pinpoint pose | `odo.update()` 后 x/y/heading 有变化、无 I2C 错误 |
| LB | 打印 git SHA + 电池 | 与本次部署一致 |

操作员把结果贴进 `reports/log/YYYY-MM-DD.md`；失败项开 issue/PR，不允许“下次再说”。

### 4.4 测试运行命令

```powershell
.\gradlew.bat :TeamCode:testDebugUnitTest                 # 全部 L1+L2
.\gradlew.bat :TeamCode:testDebugUnitTest --tests "*RpmMathTest*"
# 报告：TeamCode/build/reports/tests/testDebugUnitTest/index.html
```

---

## 5. 日志字段清单（FTC Dashboard 0.6）

### 5.1 约定

- key 用 `Subsystem/QuantityUnit`，如 `Shooter/LeftRpm`、`Drive/PoseXIn`；**单位写进 key**，防止再出现 `kF` 单位混淆。
- 高频量 20 Hz 打包（每 2–3 个 loop 一次），视觉 10 Hz，meta 1 Hz；不要每 loop `String.format`（GC 抖动）。
- 同时记录**原始值**与**换算值**：`Shooter/LeftTicksPerSec` + `Shooter/LeftRpm`；`Turret/RawTicks` + `Turret/AngleDeg`。单位 bug 一眼看出。
- Dashboard 用 `MultipleTelemetry(telemetry, FtcDashboard.getInstance().getTelemetry())` 同时给 DS 和网页；需要画场地图时用 `TelemetryPacket.fieldOverlay()`。
- 每次上车前 `@Config` 参数刷新一次；代码侧改默认值后，Dashboard 要点刷新才同步（文档明确：代码→客户端只在显式 refresh 时传播）。
- 持久化：Dashboard 的 Telemetry CSV 导出 + `reports/log/` 摘要；大 CSV 不进 git（`.gitignore`）。

### 5.2 字段表

| 组 | key | 类型/单位 | 频率 | 用途 |
|---|---|---|---|---|
| meta | `Meta/GitSha` | string | 1 Hz | 确认车上跑的是哪版 |
| meta | `Meta/BatteryV` | double V | 1 Hz | 调参/比赛对比前提 |
| meta | `Meta/LoopMs` | double ms | 20 Hz | 循环预算 |
| meta | `Meta/LoopOverruns` | int | 1 Hz | >20 ms 次数 |
| meta | `Meta/OpMode` | string | 1 Hz | 复盘定位 |
| drive | `Drive/PoseXIn`, `PoseYIn` | double in | 20 Hz | Pinpoint 位置 |
| drive | `Drive/HeadingDeg` | double deg | 20 Hz | 朝向 |
| drive | `Drive/VelXInS`, `VelYInS`, `OmegaDegS` | double | 20 Hz | 速度 |
| drive | `Drive/PinpointHz` | double Hz | 1 Hz | I2C/更新率 |
| drive | `Drive/TargetXIn`, `TargetYIn`, `TargetHeadingDeg` | double | 20 Hz | 自动/朝向目标 |
| drive | `Drive/CrossTrackIn`, `HeadingErrDeg` | double | 20 Hz | 路径误差 |
| shooter | `Shooter/TargetRpm` | double RPM | 20 Hz | 目标 |
| shooter | `Shooter/LeftRpm`, `RightRpm` | double RPM | 20 Hz | 实测（`ticks/s*60/28`） |
| shooter | `Shooter/LeftTicksPerSec`, `RightTicksPerSec` | double | 20 Hz | 原始值 |
| shooter | `Shooter/RpmErr` | double RPM | 20 Hz | 控制误差 |
| shooter | `Shooter/LeftPower`, `RightPower` | double [-1,1] | 20 Hz | 输出 |
| shooter | `Shooter/AtSpeed` | boolean | 20 Hz | `\|err\|<100` |
| shooter | `Shooter/RecoveryMs` | double ms | 事件 | 送球后回到 ±100 RPM 的时间 |
| shooter | `Shooter/Shots` | int | 事件 | 本轮发球数 |
| turret | `Turret/TargetDeg`, `AngleDeg`, `ErrDeg` | double deg | 20 Hz | 位置环 |
| turret | `Turret/RawTicks` | int | 20 Hz | 112 ticks/rev 校验 |
| turret | `Turret/Power` | double | 20 Hz | 输出 |
| turret | `Turret/PitchPos` | double | 20 Hz | 俯仰舵机 |
| vision | `Vision/TagId` | int | 10 Hz | 当前 tag |
| vision | `Vision/TxDeg`, `TyDeg` | double deg | 10 Hz | 目标偏差 |
| vision | `Vision/AgeMs` | double ms | 10 Hz | 数据新鲜度（丢帧告警） |
| intake | `Intake/State` | string | 10 Hz | 状态机 |
| intake | `Intake/Power`, `CurrentA` | double | 20 Hz | 堵转判断 |
| auto | `Auto/State`, `Step`, `ElapsedS` | string/int/s | 10 Hz | 自动复盘 |
| fault | `Fault/I2cErrors`, `Fault/LowBattery`, `Fault/StaleVision` | int/bool | 1 Hz | 赛后第一眼 |

### 5.3 赛后日志

`reports/log/YYYY-MM-DD.md` 追加：opmode、git SHA、电池、场地、结果、异常；`reports/matches/YYYY-MM-DD-qN.md` 记录每场：auto 选择、得分、失败点、日志文件名。

---

## 6. 调参协议模板

### 6.1 通用规则（写进 `reports/tuning.md` 表头）

- 一次只改一个参数；改前记旧值。
- 电池 ≥ 12.8 V 才开调；否则记录实际电压，禁止跨电压比较。
- 每个设置点跑 **5 次**，记**中位数 + 极差**，不记“感觉”。
- 每次调参必须有：日期、git SHA、opmode、目标、初值、步长、5 次结果、验收线、结论、回滚值。
- 调完先写 `tuning.md`，再把最终值写回代码默认值；代码里的默认值永远等于表里最后一行 ✅。
- 失败/中断也记录，写“未验证”。

### 6.2 记录模板（直接复制）

```markdown
### <机制> / <参数>  |  日期 2026-11-__  |  git <sha>  |  操作员 ___
电池：__ V   场地：__   机构状态：架空 / 落地   版本：main
目标：__   验收：__
| # | 参数值 | 结果1 | 结果2 | 结果3 | 结果4 | 结果5 | 中位数 | 备注 |
|---|--------|-------|-------|-------|-------|-------|--------|------|
| 1 |        |       |       |       |       |       |        | 基线 |
| 2 |        |       |       |       |       |       |        |      |
结论：采纳 / 回滚   最终值：__   回滚值：__   下次：__
```

### 6.3 飞轮（双飞轮，28 ticks/rev）

1. 架空，确认左右 `ticks/s` 都为正；记录 `Shooter/LeftTicksPerSec`。
2. 满功率 2 s（X），取最大 `ticks/s`；`kF = 32767 / maxTicksPerSec`（你们调参版已用这个公式）。左右各算一次，取保守值。
3. `kP` 从 `0.1 * kF` 起，×1.5 递增；出现 >10% 超调就回退 20%。
4. `kD` 仅在持续振荡时加，小步（×2）；无振荡不为零而加。
5. 送球测试：连续 5 球，记掉速最低点与恢复时间；验收 **±100 RPM 内恢复 ≤ 350 ms**。
6. 三个设置点 2400 / 3000 / 3550 RPM，稳态误差 **≤ ±50 RPM**；左右差 **< 100 RPM**。
7. 写回代码 + `tuning.md`；跑一次 `SmokeTest` 回归。

### 6.4 云台（112 ticks/rev，位置环）

1. 确认零位/方向/软限位；手动转一圈看 `Turret/RawTicks` 增量是否 ≈112 的整数倍。
2. 阶跃 0→90°：`kP` 从小到大，记录超调/稳定时间；`kD` 抑制超调。
3. 验收：**稳态误差 ≤ 1°、超调 < 10%、稳定 < 250 ms、无限位抖动**；±180° wrap 处不反冲。
4. 运动目标：加 `target += omega * latency` 前馈，用 `Vision/AgeMs` 估 latency；分别测静止/移动标签。
5. 记录三距离（近/中/远）的 `TxDeg` 偏差，写入 `tuning.md`。

### 6.5 Pinpoint（里程计）

1. 确认 `odo.update()` 每个 loop 调用；记录 `Drive/PinpointHz` 与 `Fault/I2cErrors`。
2. 前进推 48 in：`inPerTick = 实际距离 / ticks`；重复 3 次取中位数。
3. 横推 48 in：同样求横向系数（mecanum 会有滑移，记录即可）。
4. 原地转 10 圈：校正 heading scalar（Road Runner 文档：Pinpoint 按 two dead wheels 流程调）。
5. 方阵测试：48 in × 4 回到起点，验收 **闭合误差 < 2 in、< 2°**；否则回查 pod 偏移/方向。
6. 记录 pod 类型（4-bar）、offsets、方向；换电池/换轮/撞车后必须重测。

> Road Runner 参考：<https://rr.brott.dev/docs/v1-0/tuning/>（Pinpoint 的调法与 two dead wheels 相同；`inPerTick`、`trackWidthTicks`、`kS/kV` 的顺序不能跳）。

---

## 7. 赛前 checklist

### T-14 天：冻结功能
- [ ] `release/<event>-<date>` 分支/tag；CI 绿；`main` 只修 bug。
- [ ] `reports/STATUS.md` 写清“车上版本 = 哪个 SHA”。
- [ ] 所有 OpMode 名字带 `20106` 前缀，DS 里能一眼认出。
- [ ] 删掉/禁用调参 OpMode 的比赛入口（保留但不影响 auto 选择）。

### T-7 天：自动与参数锁定
- [ ] 自动路线在真实场地跑 5 次，记录成功率和用时。
- [ ] 飞轮/云台/Pinpoint 参数表最后一行 ✅，代码默认值一致。
- [ ] 电池编号、内阻、满电电压记录；低电保护阈值确认。
- [ ] Dashboard 布局截图 + 键名清单存 `config/`。

### T-3 天：硬件/配置冻结
- [ ] `HardwareNames.java` 与 DS 配置逐项对照（截图存档）。
- [ ] RC app 版本、DS 版本、Android Studio 版本记录。
- [ ] **比赛禁用 Dashboard**：按官方文档 RS09（2021-22 手册条款；2026-27 需核对当季手册），用 “Disable Dashboard” 菜单或专门 OpMode 关闭；只在 pits 用，且别开高帧率摄像头占带宽。
- [ ] 备份：APK、`HardwareNames`、DS 配置照片、参数表放到 U 盘/云盘。

### T-1 天：演练
- [ ] 完整 2:30 比赛模拟 × 3（含 auto → teleop 切换、停赛）。
- [ ] 每块电池编号 + 电压；充电器/转接头/备件清单。
- [ ] 打印本 checklist + 调参表 + 联系人。

### 比赛日
- [ ] 赛前 15 min：电池电压、Wi-Fi 信道、auto 选择、Dashboard 已关、日志可写。
- [ ] 赛后 5 min：记录比分/失败点/日志文件，**不改代码**。
- [ ] 当日结束：合并 hotfix（如有）、打 tag、把日志摘要写进 `reports/matches/`。

---

## 8. 3–8 人分工与 6 周落地

| 角色 | 人 | 负责目录 | 合并权 |
|---|---|---|---|
| integrator/lead | 1 | `Robot.java`、`HardwareNames.java`、`opmodes/`、CI | 唯一 merge 到 main |
| drive | 1–2 | `subsystems/drivetrain/`、`tuning/PinpointTuner` | 否 |
| shooter | 1 | `subsystems/shooter/`、`tuning/FlywheelTuner` | 否 |
| turret/aim | 1 | `subsystems/turret/`、`subsystems/vision/` | 否 |
| intake | 1 | `subsystems/intake/` | 否 |
| auto/vision | 1 | `opmodes/auto/`、`util/AutoState` | 否 |
| docs/CI | 1 | `docs/`、`reports/`、`tools/` | 否 |

3 人时：lead + drive + shooter，其余角色合并。

**6 周路线**

| 周 | 交付 |
|---|---|
| 1 | 队仓 + main 保护 + CI 绿 + `check.ps1` + IO 接口（drivetrain/shooter） |
| 2 | `RpmMath`/`TurretMath`/`InterpTable`/`PoseMath` 单测；PR 模板/CODEOWNERS |
| 3 | `SmokeTest` + 日志字段 + Dashboard 布局；L1/L2 进 CI |
| 4 | 飞轮/云台/Pinpoint 调参各 2 轮，`tuning.md` 有数据 |
| 5 | 自动路线 + `AutoStateTest`；`release/` 分支 |
| 6 | 赛前 checklist 演练 + 冻结；tag |

---

## 9. 来源与缺口

**已抓取（2026-11-19）**

- WPILib Command-Based 索引：<https://docs.wpilib.org/en/stable/docs/software/commandbased/index.html>（子系统/命令/触发器/调度器的结构参考；FRC API，FTC 不直接可用）
- WPILib Telemetry 索引：<https://docs.wpilib.org/en/stable/docs/software/telemetry/index.html>（DataLog/Sendable 是 FRC 方案；FTC 用 Dashboard）
- WPILib CI 教程：<https://raw.githubusercontent.com/wpilibsuite/frc-docs/main/source/docs/software/advanced-gradlerio/robot-code-ci.rst>（`ubuntu` + `chmod +x gradlew` + `./gradlew build` 的原始 YAML）
- WPILib 单元测试：<https://raw.githubusercontent.com/wpilibsuite/frc-docs/main/source/docs/software/wpilib-tools/robot-simulation/unit-testing.rst>（`src/test/java`、JUnit 断言、构建时跑测试）
- FTC Dashboard 仓库/文档：<https://github.com/acmerobotics/ftc-dashboard>、<https://acmerobotics.github.io/ftc-dashboard/features>（`@Config` 必须 static 非 final；构造函数拷贝会 stale；`MultipleTelemetry`；CSV 导出）
- FTC Dashboard 比赛使用：<https://acmerobotics.github.io/ftc-dashboard/competition>（**比赛内禁用**，引用 RS09；pits 可用但注意带宽）
- Road Runner 1.0 调参：<https://rr.brott.dev/docs/v1-0/tuning/>（`ForwardPushTest`、`AngularRampLogger`、Pinpoint 按 two dead wheels 调）
- GitHub Actions 文档：<https://docs.github.com/en/actions>、<https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax>
- 版本依据：<https://github.com/android-actions/setup-android>、<https://github.com/gradle/actions/tree/main/setup-gradle>、<https://github.com/actions/upload-artifact>

**缺口/待验证**

- `docs.github.com` 的页面只返回导航（正文被截断），YAML 的 `on/concurrency/permissions` 语法按 Actions 既有语法写；**未在真实 GitHub runner 上跑过**，首次 push 后看 Actions 日志微调。
- FTC Dashboard 比赛条款引用的是 2021-22 手册 RS09；BIOBUZZ 当季（2026-27）条款号需按官方 Game Manual 核对。
- WPILib 的 command-based / DataLog / simulation 均为 FRC API；本方案只借结构，FTC 侧用“手写 `Robot.periodic()` + IO 接口 + Dashboard”替代。FTCLib 有第三方的 command 框架（`com.arcrobotics.ftclib.command`），但本方案未引入、也未验证其与 FTC SDK 12 的兼容性；若队伍想用，先单开一个 `spike/ftclib` 分支验证。
- 未实际执行 Gradle 构建（避免与会话抢 `build/` 锁），YAML 未在真实 runner 上跑过；已用 Node `yaml` 解析器校验模板与笔记内 YAML 块（`build` 8 步、`guard` 2 步、3 个触发事件），并对照项目实际 `build.gradle`、`build.common.gradle`、`gradle-wrapper.properties` 与各 action 当前 README。首次 push 后按 Actions 日志微调版本号/包名即可。
- 当前环境无 PyYAML；已改用机器上已有的 Node `yaml` 包完成解析校验（见上），不再有“未解析”缺口。
- 硬件 `d0/d1/d3` 用途、云台/俯仰的实际软限位、飞轮左右是否同 PID 尚未从代码确认，模板里留了占位。
