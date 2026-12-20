# FTC 20106 程序研究总报告

> 版本：2026-12-20（首版 2026-12-07 + 每日增量）
> 面向：2026-27 赛季 **BIOBUZZ presented by RTX**
> 目的：把别的队伍公开的「研究后的程序思路、创新方法、工程流程」整理成 **20106 今天就能改代码/改流程** 的东西。
> 读法：第 1 章是结论，第 2–7 章是方法与证据，第 8–9 章是案例与路线图，第 10–12 章是资源、更新机制与最新动态。
>
> **公开版本说明（2026-12-20）**：本文件是研究快照。第 11 章描述的每日定时任务、邮件推送与原工作区工具路径属于当时的本地工作流，**没有随这个本仓库发布**；私人邮箱配置与发送脚本已被排除。研究中对 20106 状态的描述可能滞后于 [STATUS.md](../FtcRobotController/reports/STATUS.md)，请以看板为准。
>
> 标注约定：✅ = 官方文档/源码；🟡 = 社区实战经验；⚪ = 本报告的推断或建议。

---

## 1. 一页速览：14 条可执行结论

1. **本赛季最大的单项是 HIVE TIP（20 分）**，它同时依赖「飞轮转速稳定」和「瞄准正确的 CELL」。20106 的程序主线就该是：**飞轮闭环 → cluster 自瞄 → 自动 TIP**。✅/🟡
2. **AprilTag Cluster 是官方送给自瞄的礼物**：BIOBUZZ 场上只有 4 个 cluster、没有单 tag；cluster 的 pose 直接指向 CELL 开口中心，不需要自己拟合 tag 平面。✅
3. **但 tag 装在会翻转的 HIVE 上，不能当全场定位基准**：社区共识是 Pinpoint/里程计负责跑位，cluster 只负责瞄准、判断朝向和是否已 TIP；10298 甚至整场只用 Pinpoint，只留「开进角落一键重置」。🟡
4. **目标选择比 PID 更决定成败**：先筛阵营（`metadata.name` 前缀 R/B），再筛朝向（`|ftcPose.roll| < 90`），再看 `percentClusterFound`，最后做角度/距离滞回。✅
5. **SDK 12.0 是破坏性升级**：旧的 `AprilTagDetection` 代码必须改成 `instanceof AprilTagClusterDetection` 再强转，否则编译不过；但 `PoseSolver`/`IPPE_SQUARE` 行为不变，cluster 只是用全部 tag 角点解位姿、精度更高。✅
6. **飞轮先 FF 后 P**：先测 kS、再用 3–5 个速度点拟合 kV，最后加 kP；**速度闭环 > 功率闭环**（功率随电量漂移）；若用 `setVelocity` 风格，则 `kF = 32767 / maxTicksPerSec`。🟡
7. **调参是实验不是许愿**：固定电压、固定目标、记录稳态误差/最低掉速/恢复时间/超调；14343 的 PIDSVA 方案恢复时间约 0.1–0.3 s。🟡
8. **Pinpoint 旋转漂移九成是校准时机问题**：先 `recalibrateIMU()`，再 `sleep(500)`，之后才允许任何舵机/电机动作；飞轮做动平衡、Pinpoint 加减震。🟡
9. **移动射击用 SOTM**：`expectedPose = pose + v × flyTime`；速度用中位数滤波（窗口 10）；射击时限速 0.8（从 0.6 起调）。🟡
10. **路径库优先 Pedro 3**；Road Runner 1.0 已停更、quickstart 仍停在 SDK 11，除非你们已有积累，否则不要在本赛季选它。真正的差距在「分段 + 超时 + 日志」，不要写一条 25 秒的长路径。⚪
11. **自动只有 30 秒**：LEAVE(3) + 预装 TIP(20) + PARK(5) = 28 分就是一条合格的 auto；先保证 80% 成功率，再谈第二发。✅/⚪
12. **命令式框架的价值是「可组合、可取消、可复用」**，不是时髦；20106 可以先用 150 行自研 Scheduler，等自动超过 3 段再换 NextFTC/Ivy。⚪
13. **Open Alliance 要抄「过程」不要只抄「结果」**：他们的失败记录、调参曲线、代码提交节奏，比 reveal 视频信息量大得多。🟡
14. **流程 > 熬夜**：周一冻结接口、周三整机集成、周五模拟赛、赛后打 tag；比临时改参数更能稳定涨分。⚪

---

## 2. 赛季规则：BIOBUZZ 对软件提出的 6 个硬需求

### 2.1 时间结构与得分表

比赛结构：**30 秒 AUTO + 8 秒过渡 + 2 分钟 TELEOP**。✅
（来源：[FIRST 开赛博客](https://www.firstinspires.org/community-blog/kickoff-of-biobuzz-is-almost-here)、[比赛手册第 10 节](https://ftc-resources.firstinspires.org/ftc/archive/2027/game/manual-10)）

| 成就 | AUTO | TELEOP | 说明 |
|---|---:|---:|---|
| LEAVE | 3 | — | 自动阶段离开起始墙 |
| PARK | 5 | 5 | 进入 LOADING ZONE |
| HIVE TIP | 20 | 20 | 把 POLLEN/NECTAR 发射进朝上的 CELL，使 HIVE 翻转 |
| 留在 CELL 里的球 | — | 2/个 | 赛后结算 |
| 最底部 NECTAR 奖励 | — | 5 | 该 FLOWER 最底下的 NECTAR |
| 己方拥有的 FLOWER 中的球 | — | 2/个 | **最后 1 分钟才允许得分** |
| GARDEN 中的球 | — | 1/个 | 无保护 |

RP 阈值（普通赛事）：SWARM 16（LEAVE+PARK 合计）、POLLINATOR 1 RP = 4 TIP、2 RP = 7 TIP、胜 3、平 1。🟡
（分值来自社区整理的手册速查表：[QuickManual](https://asteria32334.github.io/quick-manual/kurallar-puanlama.html)；**赛前请以官方 Table 10-2 复核**）

球：POLLEN ≈ 2.8 in（7.1 cm）黄色球；NECTAR ≈ 3.6 in（9.1 cm）球。✅

### 2.2 规则 → 软件需求映射

| 规则事实 | 对软件的含义 | 20106 的动作 |
|---|---|---|
| 30 秒自动 | 自动必须是「短、确定、可超时退出」 | 每段路径 ≤ 6 秒，总时长 ≤ 28 秒，每段带超时 |
| TIP 只能把球发射进**朝上**的 CELL | 必须能在两个 CELL 中选对目标 | 用 cluster 的 `roll` 判断朝向，朝下的直接丢弃 |
| FLOWER 最后 1 分钟才计分 | 前 2 分钟不要绕路去 FLOWER | 把 FLOWER 作为 endgame 动作，TELEOP 最后 60 秒才去 |
| HIVE 是双稳态，发射可能不 TIP | 连发可能把已经 TIP 的 HIVE 打回去/打偏 | 发射后停火确认；`feed()` 要有「发射 N 球后停」的语义 |
| 场上 4 个 cluster、无单 tag | 旧 AprilTag 代码不能直接用 | 按 12.0 新 API 重写 `Vision`，并加阵营/roll 过滤 |
| 自动阶段不能碰 Driver Station | auto 选择必须在 INIT 前完成 | 用 Dashboard `@Config` 或物理按钮选 auto，别在 auto 里等输入 |

### 2.3 得分杠杆排序（20106 的优先级）

1. **HIVE TIP（20 分）**：飞轮 + 自瞄 + 供球，一条产线。
2. **PARK（5 分）**：自动/手动各一次，几乎白送，必须有。
3. **LEAVE（3 分）**：自动第一步，路径设计好就有。
4. **CELL 余球（2 分/个）**：发射精度与供球稳定性的副产品。
5. **FLOWER/GARDEN（1–2 分/个）**：endgame 的边际收益，最后做。

> 结论：**先把「一发必中」做出来**，再谈多球、多路线。20106 目前的双飞轮 + 云台 + 俯仰舵机，硬件方向是对的，缺的是闭环与瞄准的软件确定性。

---

## 3. 架构：三种写法与 2026 年的主流答案

### 3.1 三种架构对比

| 写法 | 优点 | 缺点 | 适用阶段 |
|---|---|---|---|
| 单 OpMode 流水账 | 上手快、直观 | 无法复用、难测试、状态耦合、改一处崩一片 | 第一次跑通机构 |
| 显式状态机 | 状态清晰、可控 | 状态爆炸、转移条件难维护 | 中等复杂度、单人维护 |
| 命令式（command-based） | 可组合、可取消、可并行、可测试 | 学习曲线、模板代码 | 多机构、多自动、多人协作 |

### 3.2 2026 年可用的五个框架

| 框架 | 定位 | 2026-11 状态 | 值得学的一点 | 链接 |
|---|---|---|---|---|
| **Pedro Pathing 3** | 路径跟随事实标准 | **3.0.2**（2026-10-16），活跃 | `core`（纯算法可单测）/`revhub`（硬件）分层；Foresight、AutoTune、FollowerLog | [文档](https://pedropathing.com/docs/pathing/pedro3) |
| **Pedro Ivy** | 与 Pedro 同一套的命令流库 | **1.1.1** | Command Builder、Compositions、Requirements/Priorities | [文档](https://pedropathing.com/docs/ivy) |
| **NextFTC** | 命令式 + 注解 OpMode + 单位 + Kalman | **0.4.0**（2026-11-16），明确吃 SDK 12 | `Mechanism` + `OpModeHook` 生命周期；WPILOG→AdvantageScope | [nextftc.dev](https://nextftc.dev/) |
| **SolversLib** | FTCLib 的 FTC 分支，`CommandOpMode` | **0.3.6**（Maven 2026-09-16），仓库仍活跃 | 老 FTCLib 代码可平滑迁移；命令系统成熟 | [文档](https://docs.seattlesolvers.com/) |
| **Road Runner 1.0** | 路径即动作，可组合/可取消 | **1.0.1**（2025-01），**停更**；quickstart 仍 SDK 11 | `Trajectory#cancel()` 平滑停车；无 continuity 异常 | [文档](https://rr.brott.dev/docs/v1-0/new-features/) |

🟡 社区选择趋势（2026 秋）：**Pedro Pathing 仍是 FTC 自动的主流**，Overture 23619 等 Open Alliance 队伍公开使用 Pedro + SolversLib + FTC Panels；NextFTC 在「想要 WPILib 式结构但不想自己搭」的队伍里增长很快。
（来源：[Overture 23619 Build Blog](https://www.chiefdelphi.com/t/overture-23619-ftc-build-blog-2026-2027-open-alliance/524046)）

### 3.3 给 20106 的「轻量命令式」方案（不换大框架）

你们现在只有 4 个 OpMode，直接上 NextFTC 会引入不必要的迁移成本。建议先用 **150 行左右的自研 Scheduler**，把「业务逻辑」从 OpMode 里赶出去；等自动超过 3 段、需要并行时，再换 Ivy/NextFTC。

```java
public interface Subsystem {
    default void periodic() {}
    default void stop() {}
}

public abstract class Command {
    /** 每个循环调用；返回 true 表示结束。 */
    public abstract boolean update();
    public void end() {}
}

public final class Scheduler {
    private Command active;
    public void schedule(Command c) {
        if (active != null) active.end();
        active = c;
    }
    public void update() {
        if (active != null && active.update()) {
            active.end();
            active = null;
        }
    }
    public boolean isIdle() { return active == null; }
}
```

顺序组合（自动流程的最小积木）：

```java
public final class Sequential extends Command {
    private final Command[] steps;
    private int i = 0;
    public Sequential(Command... steps) { this.steps = steps; }

    @Override public boolean update() {
        while (i < steps.length) {
            if (!steps[i].update()) return false;   // 当前步未完成
            steps[i].end();
            i++;
        }
        return true;
    }
}
```

RobotContainer（整车只有一个组装点）：

```java
public final class RobotContainer {
    public final Drivetrain drivetrain = new Drivetrain();
    public final Shooter shooter = new Shooter();
    public final Intake intake = new Intake();
    public final Vision vision = new Vision();
    public final AutoAim autoAim = new AutoAim(drivetrain, shooter, vision);
    public final Scheduler scheduler = new Scheduler();

    public void periodic() {
        drivetrain.periodic();
        shooter.periodic();
        intake.periodic();
        vision.periodic();
        scheduler.update();
    }
}
```

### 3.4 对你们 `CLAUDE.md` 的评估

**做得好的（继续保持）**：
- 子系统边界清晰（`shooter.setTargetRpm()`、`shooter.update()`、`shooter.atSpeed()`），不允许跨子系统直接碰电机。
- 硬件名集中在 `HardwareNames.java`，和 Driver Station 配置一一对应。
- 多 worktree 并行 + `deploy.ps1` 全局锁 + `reports/` 三件套（STATUS/log/tuning），这是很多队伍没有的纪律。

**缺的四件事（建议补上）**：
1. **接口冻结**：并行开发前，把每个子系统的 public 方法签名写进 `docs/interfaces.md`，任何人不得单方面改签名；否则合并时必然打架。
2. **集成节奏**：固定每周三把各分支合到 `main` 并上机一次；`main` 永远可部署。
3. **失败降级**：每个子系统要有「没有传感器/视觉时的降级模式」，比赛现场不能因为一个 I2C 掉线就全车瘫痪。
4. **日志契约**：规定每个子系统必须 publish 哪些量（见 7.5），否则调参和复盘全靠猜。

---

## 4. 自动与定位：Pedro 3 / Road Runner 1.0 / Pinpoint 融合

### 4.1 两条路线怎么选

| 情况 | 推荐 | 理由 |
|---|---|---|
| 新队、想快速出成绩、中文资料越多越好 | **Pedro Pathing 3.0.2** | 2026-10 仍在更新；AutoTune、Pose Factory、内置日志；社区大 |
| 已有 RR 积累、愿意自己维护 | Road Runner 1.0.1 | Actions、Ramsete、非对称加减速；但 **2026 年无新 release、quickstart 仍停在 SDK 11**，新队不推荐 |
| 想统一「命令」与「路径」 | **Pedro + Ivy** | 一套命令模型，自动流程更干净 |
| 只想快速预览路径 | **MeepMeep** | 不上机器人就能迭代路径 |

🟡 结论：20106 现在没有路径库包袱，**优先 Pedro 3.0.2**；Road Runner 已进入「稳定但停更」状态（最后 release 2025-01，最后提交 2025-11），不要在本赛季中期迁过去。若你们已经有 RR 代码，继续用可以，但升级 SDK 12 要自己处理 AprilTag 与 Kotlin/AGP 兼容。

### 4.2 Pedro 3 的四个新东西

- **Foresight**：在 Predictive Braking 基础上改进的预测制动，官方称在 12808 的 Line Test 上把最高速度提升了 **36%**。✅
- **Pose Factory**：用「工厂」批量创建 pose，支持角度/弧度、镜像等操作，减少重复坐标。✅
- **AutoTune**：机器人上托管的网页，可自动调 drivetrain/localizer/算法参数——对没有调参老手的队伍是刚需。✅
- **内置 Logging**：每个 `follower.update()` 自动记录 `FollowerLog`，赛后能复盘轨迹误差。✅

（来源：[What's new with Pedro 3](https://pedropathing.com/docs/pathing/pedro3)）

### 4.3 Road Runner 1.0 的关键变化

- **Actions**：把路径、转向、等待、并行组合成动作，自动流程写法接近命令式。✅
- **不再有 `PathContinuityViolationException`**：builder 会自动把路径拆成连续段。✅
- **非对称加速度限制**：可以分别设加速/减速上限，刹车更符合物理。✅
- **`Trajectory#cancel()`**：取消时平滑停车且仍在路径上。✅
- **默认 Ramsete**：替换旧的 tank PIDVA follower，按 WPILib 默认参数，通常不用大调。✅

（来源：[RR 1.0 New Features](https://rr.brott.dev/docs/v1-0/new-features/)）

### 4.4 Pinpoint 校准的 5 条铁律（来自 14343 的实战）

> 社区原帖：[FTC 14343 BIOBUZZ Build Thread #33](https://www.chiefdelphi.com/t/ftc-14343-escape-velocity-biobuzz-build-thread/524080/33)

1. **上电后约 1 秒内不要让机器人动/震动**（如果依赖上电自动校准）。
2. 更稳的做法：在代码里显式 `pinpoint.recalibrateIMU()`。
3. **校准必须排在所有会动的东西之前**：如果有 `turret.init()` 会让舵机动，先校准，再 init 云台。
4. `recalibrateIMU()` 是**非阻塞**的，校准本身约 250 ms；调用后 `sleep(500)` 再继续。
5. 飞轮做动平衡；Pinpoint 加减震垫（橡胶减震柱），否则旋转漂移会一直存在。

⚪ 建议 20106 写一个独立的 `CalibrationOpMode`：只做「校准 → 等 500ms → 读 heading → 显示漂移」，把流程固化，不要每次靠手速。

### 4.5 视觉 + 里程计融合：先搞清「tag 能不能信」

⚠️ 今年最大的认知陷阱：**BIOBUZZ 的 AprilTag 装在会翻转的 HIVE 上**。HIVE 一旦 TIP，tag 的朝向/位置就变了，拿它做全场定位基准会把整车的 pose 带偏。社区主流做法（10298、4361、19725 的讨论）：

- **Pinpoint/里程计负责跑位**；cluster 只用于「瞄准 CELL 开口、判断哪侧朝上、判断是否已 TIP」。
- 10298：整场 Pinpoint 够用，Worlds 上甚至没装 Limelight；但一定留「开进角落一键重置」的兜底。
- 4361：视觉只用来读 HIVE 状态（哪侧激活、队友是否已 TIP），不参与定位。
- 19725：用 Limelight **MegaTag1** 解 HIVE 角度（8 个 tag 刚性 + 平地 z≈0 提供一个方程，需关掉 snap-to-ground），再旋转 botpose、用 EKF 融 Pinpoint；仓库里附了 fmap。

| 档位 | 做法 | 适用 | 风险 |
|---|---|---|---|
| 保守 | 纯 Pinpoint；cluster 只瞄准；保留「角落一键重置」 | 第一周 / 大多数队 | 长时间跑会漂，但可控 |
| 中庸 | Pinpoint 高频 + 静止时视觉重置（确认 HIVE 状态后再信） | 有视觉经验 | HIVE 翻转后 pose 不可信，必须判状态 |
| 激进 | MegaTag1 解 HIVE 角 + EKF 融合 + 延迟补偿 + 外参标定 | 视觉老手（19725 路线） | 标定/状态判断错会「越修越偏」 |

⚪ 20106 先做「保守 + 起手修正」：auto 起手时用静止的一帧 cluster 对齐 heading，之后全程信 Pinpoint；等 auto 稳定后再考虑 19725 的 EKF 路线。**不要一上来做连续融合**。

### 4.6 自动路线设计模板

把 auto 写成「一串可验证的小目标」，而不是一条长路径：

```java
// 伪代码：每段都有名字、超时、失败处理
new AutoStep("leave",    () -> follower.followPath(paths.leave),        2.5)
new AutoStep("spinUp",   () -> shooter.setTargetRpm(2500),              1.0)
new AutoStep("shoot",    () -> shooter.feedUntilEmpty(3),               3.5)
new AutoStep("park",     () -> follower.followPath(paths.park),         2.0)
```

原则：
- 每段 ≤ 6 秒；总时长 ≤ 28 秒（留 2 秒余量）。
- 每段都有超时；超时后**安全退出**，不要卡死。
- 每段记录 `(name, elapsed, success)`，赛后直接看哪段最慢/最不稳。
- 宁可 2 个 95% 成功率的得分点，不要 5 个 60% 的。

### 4.7 代码骨架（Pedro 3 风格，示意）

```java
public final class AutoPaths {
    public static PathChain leave(Follower f) {
        return f.pathBuilder()
                .addPath(new BezierLine(new Pose(0, 0, 0), new Pose(24, 0, 0)))
                .setLinearHeadingInterpolation(0, 0)
                .build();
    }
}
```

> 具体 API 以 Pedro 3 文档为准；重点是「每段一个方法、可单独测试」。

---

## 5. 视觉与自瞄：BIOBUZZ 的「送分题」

### 5.1 SDK 12.0 的 cluster 机制（必读）

✅ 官方 Tech Tip 的核心信息：

- BIOBUZZ 有 **4 个 cluster，没有单 tag**。
- cluster 的 pose **不指向 cluster 自身**，而是指向 **CELL 开口中心**——等于官方帮你把「瞄准点」算好了。
- `AprilTagProcessor.getDetections()` 现在返回两种子类：
  - `AprilTagSingleDetection`（旧比赛的单 tag）
  - `AprilTagClusterDetection`（cluster）
- 必须 `instanceof` 判断后强转，才能读 `metadata` / `id` 等字段；旧代码会编译错误。
- cluster 保证有 metadata；但为了安全仍建议判空。

✅ 官方论坛补充（ddiaz@FTC）：cluster 用**全部 tag 的角点**一起解位姿，比单 tag 更准；`PoseSolver` 的行为没有变，`IPPE_SQUARE` 照常可用，差异只在 `AprilTagSingleDetection` / `AprilTagClusterDetection` 这两个元数据类。
（来源：[FTC Community 讨论](https://ftc-community.firstinspires.org/t/april-tag-pose-solvers-with-clusters/1349)）

（来源：[AprilTag Clusters Tech Tip](https://raw.githubusercontent.com/FIRST-Tech-Challenge/ftcdocs/refs/heads/main/docs/source/tech_tips/tech-tips/tech-tip-apriltag-clusters/tech-tip-apriltag-clusters.rst)、[FTC Docs AprilTag](https://ftc-docs.firstinspires.org/en/latest/apriltag/index.html)）

### 5.2 目标选择的 4 个判据

官方 Tech Tip 给了两个，我再加两个工程判据：

> ✅ **四个 cluster 的官方名（2026-12-07 核实）**：`RED SCORING`、`RED AUDIENCE`、`BLUE SCORING`、`BLUE AUDIENCE`——`metadata.name` 就是这四串字符串。SCORING 指计分台一侧的 HIVE CELL 簇，AUDIENCE 指观众席一侧。⚠️ tag ID 与这四个名字的对应（16095 用的是 `30–33 / 34–37 / 38–41 / 42–45` 四段）**未验证**，上机用 `ConceptAprilTag` 打印一次再写死。

1. **阵营**：`cluster.metadata.name` 以 `R` 还是 `B` 开头，必须和本场 alliance 一致。
2. **朝向**：`Math.abs(cluster.ftcPose.roll) < 90` 才是朝上的、可打的 CELL；朝下的不可打。
3. **可见度（健康度）**：`cluster.percentClusterFound` 表示簇内多少 tag 可见；官方明确说**不能单独用它否掉目标**，要和 `roll` 一起看。建议 `MIN_PCT≈50`，太低说明遮挡严重、pose 会抖。
4. **几何与滞回**：距离在射程内、方位角在机构范围内；对「当前锁定目标」加滞回——新目标必须**连续 3 帧**分数更高才切换，否则两个 cluster 交替可见时云台会来回甩。

```java
private static final double MIN_PCT = 50.0;      // 健康度阈值，按实测调
private static final double MAX_RANGE_IN = 96.0; // 超出射程不打

public AprilTagClusterDetection bestCluster() {
    AprilTagClusterDetection best = null;
    double bestScore = -1e9;

    for (AprilTagDetection d : aprilTag.getDetections()) {
        if (!(d instanceof AprilTagClusterDetection)) continue;
        AprilTagClusterDetection c = (AprilTagClusterDetection) d;
        if (c.metadata == null) continue;

        // 1) 阵营
        if (!c.metadata.name.toUpperCase().startsWith(alliancePrefix)) continue;
        // 2) 朝向：朝下的 CELL 不可打
        if (Math.abs(c.ftcPose.roll) >= 90) continue;
        // 3) 健康度：只做门槛，不单独否决
        if (c.percentClusterFound < MIN_PCT) continue;
        // 4) 几何：超出射程不打；越近、越正、越完整越好
        if (c.ftcPose.range > MAX_RANGE_IN) continue;
        double score = c.percentClusterFound
                     - 0.5 * c.ftcPose.range
                     - 2.0 * Math.abs(c.ftcPose.roll);
        if (score > bestScore) {
            bestScore = score;
            best = c;
        }
    }
    return best;
}
```

> 注意：`percentClusterFound` 的量纲以 SDK 文档为准（0–100 或 0–1）；先打印出来确认，再写阈值。

### 5.3 自瞄的三层结构

```
目标选择（Vision） → 云台/俯仰（Turret/Pitch） → 飞轮（Shooter）
```

**第一层：目标选择**
- 每帧最多选 1 个 cluster；锁定 300 ms，只有新目标分数高出 20% 才切换。
- 丢目标时不要立刻乱转：保持上次角度 0.5 秒，再进入搜索模式。

**第二层：云台/俯仰**
- 几何法：用全场位姿算目标方位角，减去机器人朝向和云台零偏。
- 视觉像素 PID：相机装在云台上时，直接把目标框中心拉到画面中心；不依赖全场定位，作为 fallback。
- 俯仰：距离 → 角度查表/拟合；舵机行程有限，必须做软限位。

**第三层：飞轮**
- 距离 → RPM 查表/二次拟合；`atSpeed()` 才允许供球；供球时监测掉速，低于阈值暂停。

### 5.4 云台角度：几何法 vs 视觉像素 PID

| 方法 | 优点 | 缺点 | 适用 |
|---|---|---|---|
| 几何法（atan2） | 不依赖画面、可直接对准全场目标 | 依赖定位精度、需要云台零点和朝向标定 | 有 Pinpoint + cluster |
| 视觉像素 PID | 实现简单、对定位误差不敏感 | 需要目标始终在画面内；丢目标就瞎 | 相机随云台转 |

几何法核心（注意符号以实车为准）：

```java
double fieldAngle = Math.toDegrees(Math.atan2(
        targetY - pose.getY(),
        targetX - pose.getX()));

double turretTarget = wrap180(
        fieldAngle - pose.getHeadingDegrees() - TURRET_ZERO_OFFSET);

// 关键顺序：先限位，再换算舵机位置；反过来会顶到机械限位
double deg = clamp(turretTarget, MIN_ANGLE, MAX_ANGLE);
double pos = clamp((deg + SERVO_OFFSET_DEG) / 360.0, 0.0, 1.0);
turretServo.setPosition(pos);
```

🟡 14343 的实测参数（可直接当起点）：`SERVO_OFFSET_DEG = 166.5`，`pos = (deg + 166.5) / 360`，PWM 行程用 `PwmControl.PwmRange(544, 2472)`。三个坑：
1. **限位必须在换算前做**，否则 `setPosition` 会被 SDK 截断，表现为「贴边卡住/嗡嗡响」。
2. 双舵机对顶安装时，其中一个必须 `setDirection(REVERSE)`，否则互怼烧舵机。
3. `servo.getPosition()` 读的是**指令回读值**，不是编码器实测角；被撞/断电后零点会丢，init 必须先回零。用电机 + 编码器的云台没有这个问题，但 `RUN_TO_POSITION` 只带 P，跟踪移动目标会滞后，需要自己加位置环 + 速度前馈。

视觉像素 PID 核心：

```java
double error = targetCenterX - cameraCenterX;   // 像素
double power = kP * error;                       // 先只用 P
turret.setPower(clamp(power, -0.4, 0.4));
```

🟡 社区教程（Tech Toolbox）给的编码器换算方法很实用：让云台转 90°，试不同的 tick 值，`scalingFactor = 90 / tickValue`；角度换 tick 时注意取模和限位。
（来源：[Tech Toolbox Turrets](https://ftc-code.gitbook.io/tech-toolbox/please-visit-the-new-link/turrets.md)）

### 5.5 距离 → RPM / 俯仰：查表 vs 拟合

| 方法 | 做法 | 优点 | 缺点 |
|---|---|---|---|
| 查表 + 线性插值 | 测 4–6 个距离点，段内插值 | 直观、可解释、易调 | 点少时误差大 |
| 二次拟合 | `rpm = a*d² + b*d + c` | 平滑、外推稍好 | 离群点影响大 |
| 物理模型 | 由抛体运动反解 | 理论上最准 | 需要很多参数，FTC 上不实用 |

🟡 **14343 公开的实测定距表**（可直接当起点，但必须用自己的机构重测）：

| POLLEN 距离 (in) | 飞轮 RPM | counterroller RPM | TOF (s) |
|---:|---:|---:|---:|
| 37.3 | 2600 | 4000 | 0.652 |
| 45.7 | 2600 | 4000 | 0.652 |
| 53.0 | 2400 | 4700 | 0.652 |
| 58.0 | 2500 | 4700 | 0.726 |
| 68.0 | 2600 | 4700 | 0.726 |
| 75.0 | 3000 | 5000 | 0.800 |
| 90.0 | 3000 | 5200 | 0.800 |

| NECTAR 距离 (in) | 飞轮 RPM | counterroller RPM | TOF (s) |
|---:|---:|---:|---:|
| 48 | 3100 | 4900 | 0.55 |
| 51 | 3100 | 4900 | 0.60 |
| 55 | 2900 | 5100 | 0.80 |
| 67 | 3400 | 4900 | 0.90 |
| 93 | 3900 | 5700 | 1.00 |

读这张表要注意三件事：
1. **它不是单调的**（53 in 的 2400 比 45.7 in 的 2600 还低）——这是「打中了就记一笔」的经验点，不是物理曲线；可以插值，但**不要外推**。
2. 14343 的 hood 角度恒为 0，所以它们实际是**单自由度：只调 RPM**；你们有俯仰舵机，是两个自由度，不能照抄「只调 RPM」的结论。
3. 距离超过表尾时他们的代码用 `Range.clip` 钳在表尾，等于「再远也不加转速」；你们要显式决定**钳位还是拒绝开火**。

⚪ 20106 先用「查表 + 线性插值」，每个距离点记录 `(distance, rpm, pitch, hit/miss)`；打 20 发后再决定要不要拟合。

```java
// 先用 14343 的 pollen 点当起点，换成你们自己的实测值
private static final double[][] RPM_TABLE = {
        {37.3, 2600}, {45.7, 2600}, {53.0, 2400}, {58.0, 2500},
        {68.0, 2600}, {75.0, 3000}, {90.0, 3000}
};

static double rpmFor(double d) {
    if (d <= RPM_TABLE[0][0]) return RPM_TABLE[0][1];
    for (int i = 1; i < RPM_TABLE.length; i++) {
        if (d <= RPM_TABLE[i][0]) {
            double d0 = RPM_TABLE[i - 1][0], r0 = RPM_TABLE[i - 1][1];
            double d1 = RPM_TABLE[i][0],     r1 = RPM_TABLE[i][1];
            return r0 + (r1 - r0) * (d - d0) / (d1 - d0);
        }
    }
    return RPM_TABLE[RPM_TABLE.length - 1][1];
}
```

> 如果你们要用俯仰舵机做第二自由度：**近距用「陡 + 低转速」，远距用「平 + 高转速」**。物理模板（假设发射点比开口低 10 in、有效出射速度 185 in/s）：40 in→77°、50 in→74°、60 in→70°、70 in→67°、80 in→61°、90 in→55°。⚠️ 这是模板不是实测，`Δh` 和 `v` 一变整张表就变，必须重测。

### 5.6 延迟补偿：从简单到复杂

FTC 典型延迟预算：相机曝光 + 传输 30–80 ms、AprilTag 解算 10–30 ms、`getDetections()` 到用上 1 帧 20–40 ms、舵机/电机响应 60–150 ms——**总计 100–250 ms**。3 ft/s 横移时对应 3–7 in 偏差，足够打框。

| 级别 | 做法 | 成本 | 效果 |
|---|---|---|---|
| L0 | 只在静止/低速时发射 | 0 | 最稳，但效率低 |
| L1 | 把总延迟当常数预瞄：`aim += ω * 0.0875` | 低 | 14343 实测值，先抄再用自己的车重测 |
| L2 | 时间戳 + 历史缓冲插值：取「拍照那一刻」的 pose/vel | 中 | 明显改善移动射击 |
| L3 | MegaTag/视觉连续融合 + 外参标定 + 时间同步 | 高 | 顶级队做法 |

⚪ 先做 L1，再做 L2：给每个 detection 记 `System.nanoTime()`，算 `age`；`age > 100 ms` 的帧直接丢弃。L2 用环形缓冲（`DataInterpolator` / `PoseEstimator`），注意 `setKeepSeconds(0.5~1.5)`，否则缓冲无限增长。

### 5.7 移动射击：SOTM 的最小实现

BIOBUZZ 的球飞到 CELL 要 0.2–0.4 秒，这段时间机器人还在动；只按「当前位置」算 RPM/角度，移动中必偏。12527 公开的 SOTM（Shoot On The Move）套路可以直接抄：

```java
// 1) 用距离插值出飞行时间
double flyTime = flyTimeFor(distance);          // 近/远两个点线性插值

// 2) 用速度前推「发射瞬间机器人会在的位置」
Pose expected = new Pose(
        pose.getX() + vel.getXComponent() * flyTime,
        pose.getY() + vel.getYComponent() * flyTime,
        pose.getHeading());

// 3) 用 expected 算云台角度与 RPM
double angle = angleTo(expected, target);
double rpm   = rpmFor(distanceTo(expected, target));

// 4) 射击时降速，减少前推误差
if (isMoving()) drive.setSpeedLimit(0.8);       // 从 0.6 开始调
```

要点：
- **速度用中位数滤波**（窗口 10）：比均值抗野值，比 EMA 更能保住阶跃响应。
- `flyTime` 按距离线性插值，先测近/远两个点即可，不用一上来做物理模型。
- 调参顺序：**测 near/far 飞行时间 → 调 speedLimit → 调滤波窗口 → 验 `isMoving()` 的 epsilon**。
- 静止时不要用前推（epsilon 门限），否则原地抖动会被放大成角度抖动。

（来源：[12527 SOTM 技术长文](https://www.chiefdelphi.com/t/ftc-12527-prototype-2026-build-thread/506197/27)、[公开代码](https://github.com/zihanpeter/Prototype2026-Public-ChinaChampionship)）

### 5.8 常见坑清单

- 曝光/光照：AprilTag 在强光/反光下会漏检；用 `VisionPortal` 的曝光控制，别用默认。
- 镜头畸变/安装角度：相机外参没标定，近距离角度误差很大。
- 相机支架柔性：机器人加速时画面抖，pose 跳变；加固或加滤波。
- cluster 可见 ≠ 可得分：必须看 `roll`，否则会对着朝下的 CELL 猛打。
- 阵营前缀写死：练习赛换边就失效；用 `@Config` 或 DS 选择。
- 云台线缆缠绕：软件限位 + 机械限位双保险。
- 遥测刷屏：每帧打印全部 detection 会拖慢 loop；只打摘要。

---

## 6. 控制与调参：把「手感」变成数字

### 6.1 飞轮模型：为什么必须「前馈 + 反馈」

飞轮稳态时，电压主要用来克服摩擦和反电动势：

```
u = kS·sign(v) + kV·v + kA·a  +  kP·e + kI·∫e + kD·de/dt
    └──────── feedforward ────┘     └──────── feedback ────────┘
e = v_target − v_measured
```

- **只有 FF 没有 PID**：球打上来、负载突变后回不到目标转速。
- **只有 PID 没有 FF**：稳态必留误差（摩擦和反电动势需要恒定电压维持），WPILib 明确说「PID-only 对飞轮是很差的方案」。
- **kD 对恒定设定值几乎没用**（WPILib 原话：kD is not useful for velocity control with a constant setpoint），别照抄 PIDF 模板。
- **kA 只在升速瞬间有用**，稳态可以留 0；14343 用的就是 `SimpleMotorFeedforward(kS, kV, 0)`。

两种实现风格，**选一种，别混**：

| 风格 | 写法 | 优点 | 坑 |
|---|---|---|---|
| A（推荐） | `setPower(ff + fb)`，FF 用伏特 | 真正的电压前馈，低电量下同一组参数仍稳 | 要自己处理电压归一化/限幅 |
| B | `DcMotorEx.setVelocity()` + 内置 `PIDFCoefficients`，`kF = 32767 / maxTicksPerSec` | 代码少，SDK 帮你闭环 | 再叠一层自己的 PID 就成双环；`32767` 只适用于归一化输出 |

⚠️ **单位陷阱**：`kV` 的单位是「伏特 / 速度单位」。喂 rev/s 和喂 RPM，数值差 60 倍。14343 是**故意混用**的——FF 收 rev/s、PID 收 RPM——所以它的 `kV` 和 `kP` 不同量纲。你们要么全部统一到 rev/s，要么统一到 RPM，并在注释里写死。

⚠️ **双飞轮**：两个电机同轴时，让 **leader 读编码器**，follower 跟随同一个 `setPower`；不要各自闭环，否则两个编码器读数永远不完全一致，会互相打架。

### 6.2 调参顺序（8 步，照这个顺序，不要跳）

1. **机械检查**：飞轮动平衡、轴承间隙、皮带/齿轮啮合、线缆不摩擦。机械不行，调参是白费。
2. **kS**：开环慢慢升压，直到轮子**刚要转**；这个「最大不转电压」就是 kS（齿轮/舵机静摩擦大的机构尤其重要）。
3. **kV**：先单点 `kV = (V − kS) / v_ss`，再取 3–5 个速度点做最小二乘；判据是**稳态误差 < 2%**。
4. **kP**：从 0 加到开始围绕目标振荡，再**退回一半**；阶跃应在 0.1–0.3 s 收敛、无持续振荡。
5. **kD**：只在设定值频繁变化（多距离连射）时才加；加完振荡变大就退回 0。
6. **kA**：只治升速过冲；目标升速超调 < 3%。
7. **速度低通**：低速时 `getVelocity()` 量化噪声大，用 `v = k·v_encoder + (1−k)·(Δpos/Δt)` 融合；设定值附近抖动应降到编码器 1–2 LSB。
8. **扰动测试**：加球/加负载，记录最低掉速和恢复时间；不够就加前馈加速度项或改机构。

> 14343 的实测结论：稳定后基本在「编码器分辨率级」振荡，恢复时间约 **0.1–0.3 s**；近距离可以考虑切 bang-bang（满功率/零功率），比硬调 PID 更干脆。

### 6.3 恢复时间测试协议

| 项 | 做法 |
|---|---|
| 初始状态 | 目标 2500 RPM，稳定 2 秒 |
| 扰动 | 连续供 3 个球（或手动压轮） |
| 记录 | 最低 RPM、回到 ±2% 的时间、是否超调 |
| 重复 | 3 次，换不同电量（12.4 / 12.0 / 11.6 V） |
| 目标 | 恢复 ≤ 350 ms（目标 300 ms），最低点 > 85% 目标，稳态误差 ≤ ±50 RPM（按机构调整） |

### 6.4 电压补偿

```java
double scale = 12.0 / Math.max(10.5, batteryVoltage);
left.setPower(clamp(output * scale, -1, 1));
```

比赛后半段电压掉到 11.5 V 时，不补偿的飞轮会明显掉速；补偿后同一组 PID 参数在不同电量下更一致。🟡

### 6.5 云台/俯仰的控制

- 云台：位置 PID + 死区（±1°）+ 软限位 + 手动微调覆盖（摇杆一动，暂停自动 0.5 秒）。
- 俯仰：舵机位置由距离表给出；注意连杆非线性，标定 3 个点（近/中/远）再插值。
- 零点：上电先回中/找限位，再设 `TURRET_ZERO_OFFSET`；不要把零点写死在代码里。
- 安全：任何自动瞄准都要能被 driver 一键打断（比如按住某个键强制手动）。

### 6.6 调参记录模板（直接抄进 `tuning.md`）

| 日期 | 电压 | 目标 RPM | kS | kV | kP | kD | kA | 稳态误差 | 最低 RPM | 恢复 ms | 结论 |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 2026-11-__ | 12.4 | 2500 | 0.05 | 0.012 | 0.8 | 0 | 0 |  |  |  |  |

> 如果你们用 `setVelocity` 风格，把 kS/kV/kA 三列换成 `kF` 一列（`32767/maxTicksPerSec`）即可；两种风格不要混记。

> 只记录「有效且可复现」的数据；换电池、换轮、换供球机构后要重测。

### 6.7 别人踩过的坑（按踩坑概率排序，直接抄）

1. **`transfer` 阈值逻辑写反**（14343 的真实 bug）：飞轮一掉出目标区间就关 transfer → 球减速后仍撞进 shooter → 表现为「球莫名打太短」。修法：**进入区间后不再关闭**，飞轮与 counterroller 的阈值放同一处判断。
2. **压缩/润滑改变后不重测表**：14343 把压缩从 400 rpm/球降到 250 rpm/球，整张 LUT 平移 400 rpm（2700→2300）。任何机械改动都要重测。
3. **不 cast 就读 metadata**：`AprilTagDetection` 基类上没有 `.metadata`/`.id`，必须 `instanceof AprilTagClusterDetection` 再强转。
4. **用 `percentClusterFound` 单独否目标**：官方明确反对；它是健康度，不是判据。
5. **把簇的 `roll` 当连续倾角做反馈**：CELL 只有「正立/倒扣」两态，用 `|roll| < 90` 做二值判断即可，别拿它做 PID 输入。
6. **`PwmControl.PwmRange` 不设**：默认 500–2500 µs，用 544–2472 的舵机会在两端被截，表现为「角度到不了/贴边嗡嗡响」。
7. **360° 舵机当闭环用**：`getPosition()` 是指令回读，不是编码器；撞一下/断电/跳齿都不可知。
8. **`setPower` 和 `setVelocity` 混用**：双环打架，表现为「低电量时整体掉速」或「高频抖」。
9. **单位不统一**：rev/s、RPM、ticks/s 三种混着喂 FF 和 PID，永远调不好；先统一再调。
10. **LUT 端点外推**：14343 用 `Range.clip` 钳在表尾；你们要显式决定「钳位还是拒绝开火」，别让它在远处静默输出表尾值。
11. **两簇同时可见时无锁靶**：云台来回甩，看起来像 PID 振荡，实际是状态机问题；加「连续 3 帧确认 + 得分滞回」。
12. **历史缓冲不设上限**：`DataInterpolator` 必须配 `setKeepSeconds(0.5~1.5)`，否则内存一路涨、几秒后掉帧。

---

## 7. 工程流程：让每天都能进步

### 7.0 三个前置（不做，后面全是空转）

1. **换远程仓库**。你们现在的 `origin` 还是官方 `FtcRobotController`，`reports/`、`tools/`、`CLAUDE.md` 全部未提交。先建队仓，再：
   ```powershell
   cd FtcRobotController
   git remote rename origin upstream
   git remote add origin https://github.com/<队>/ftc-2026.git
   git checkout -b main
   git add -A
   git commit -m "chore: import team code, reports, deploy tooling"
   git push -u origin main
   ```
   以后只向自己的 `origin` 推，绝不向 `upstream` 开 PR。
2. **保护 main**：Require PR、Require 1 approval、Require status checks（`Build + unit tests`）、Require conversation resolution、Disallow bypass。GitHub Free 私有库没有 Ruleset 时，退化为「CI 必绿 + 只有队长能 merge」。
3. **官方模块只读**：`FtcRobotController/FtcRobotController/`（SDK 模块）任何人不得修改；CI 的 `guard` job 会拦。

### 7.1 仓库结构：IO 分层 + 纯函数

```
TeamCode/src/main/java/org/firstinspires/ftc/teamcode/
  Robot.java                  # 组合根：new 子系统 + 固定 periodic 顺序
  HardwareNames.java          # 唯一硬件名字符串来源
  BuildInfo.java              # git SHA / 构建时间，赛后确认车上跑的是哪版
  subsystems/
    drivetrain/{Drivetrain.java, DrivetrainIO.java, RealDrivetrainIO.java}
    shooter/{Shooter.java, ShooterIO.java, RealShooterIO.java}
    turret/{Turret.java, TurretIO.java, RealTurretIO.java}
    intake/{Intake.java, IntakeIO.java, RealIntakeIO.java}
    vision/{Vision.java, VisionIO.java}
  opmodes/{teleop/, auto/, test/}
  tuning/{FlywheelTuner,TurretTuner,PinpointTuner}.java
  util/{RpmMath,TurretMath,InterpTable,PoseMath,AutoState}.java
TeamCode/src/test/java/...    # 只跑 JVM，不 import Android/FTC
docs/{architecture,hardware-map,telemetry,controls}.md
reports/{STATUS.md,tuning.md,log/,matches/}
.github/workflows/android-ci.yml
```

**硬规则**：
- 只有 `Real*IO.java` 能出现 `hardwareMap` / `DcMotor` / `Servo` / `PinpointDriver`；`subsystems/*.java` 和 `util/` 不得 import `org.firstinspires.ftc.*` 或 Android 类。
- `util/` 只放纯函数（输入输出都是 double/int），这样能在 CI 里跑。
- 每个子系统只暴露 `setTarget...() / update(dt) / atTarget() / stop()`。
- `@Config` 参数必须 `public static` 非 `final`，**在使用点读取**，不要在构造函数里拷贝（Dashboard 的 stale-copy 陷阱）；多线程可见性加 `volatile`。

### 7.2 分支 / worktree / PR / 评审

| 分支 | 用途 | 生命周期 |
|---|---|---|
| `main` | 永远可编译、可部署；只接受 PR | 永久 |
| `feat/<subsystem>-<topic>` | 新功能 | 合并即删 |
| `fix/<topic>` | 修 bug | 合并即删 |
| `tune/<subsystem>` | 只改参数/调参 OpMode | 合并即删 |
| `auto/<name>` | 自动路线 | 合并即删 |
| `release/<event>-<date>` | 赛前冻结 | 赛后保留 tag |

- 每个会话一个 worktree：`git worktree add ..\wt-shooter -b feat/shooter-feedforward origin/main`；**不要两个会话在同一目录跑 Gradle**（你们 11-12 的构建失败就是残留进程抢 `build/`）。
- Squash and merge，`main` 保持线性；分支寿命 ≤ 3 天；赛前 T-48h 起只允许 fix + 参数回滚。
- PR 必须带证据：`check.ps1` 通过、单测、DryRun、实机 smoke（电池电压）、`tuning.md` 已加行、`STATUS.md` 已更新、遥测字段已登记。
- 评审 5 分钟看八项：边界、单位、数学（wrap/clamp/NaN）、实时性（`update()` 内无 sleep/字符串拼接）、安全（`stop()` 真断输出）、可测性、遥测、记录。

### 7.3 CI（GitHub Actions）

```yaml
name: android-ci
on:
  push: { branches: [main] }
  pull_request: { branches: [main] }
jobs:
  build:
    runs-on: ubuntu-latest
    timeout-minutes: 30
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-java@v6
        with: { distribution: temurin, java-version: '17' }
      - uses: android-actions/setup-android@v4
      - run: sdkmanager "platforms;android-30"
      - uses: gradle/actions/setup-gradle@v6
      - run: ./gradlew :TeamCode:assembleDebug :TeamCode:testDebugUnitTest --stacktrace
  guard:
    if: github.event_name == 'pull_request'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with: { fetch-depth: 0 }
      - run: |
          git fetch --no-tags origin "${{ github.base_ref }}"
          changed=$(git diff --name-only "origin/${{ github.base_ref }}...HEAD" -- FtcRobotController/)
          test -z "$changed" || { echo "::error::SDK module modified"; exit 1; }
```

> 你们项目实测是 AGP 8.13.2 / Gradle 9.1.0 / compileSdk 30 / SDK 12.0.0，JDK 17 可编译。首次 CI 约 5–8 分钟，缓存后 2–3 分钟；私有库免费 2000 min/月够用。action 主版本若报 not found，降一档即可。完整模板在 `research/_notes/templates/android-ci.yml`。

### 7.4 测试金字塔

| 层 | 跑在哪 | 频率 | 目标 | 例子 |
|---|---|---|---|---|
| L0 编译 | 本地 + CI | 每次 push/PR | < 3 min | `assembleDebug` |
| L1 纯数学单测 | JVM/CI | 每 PR | 10–60 s | `RpmMath`、`TurretMath`、`InterpTable`、`PoseMath` |
| L2 无硬件逻辑 | JVM + RC `DryRun` | 每 PR + 合并 | 1–3 min | 假飞轮一阶响应、`AutoState` 迁移 |
| L3 实机 smoke | 机器人 | 每次集成/赛前 | 10–15 min | `SmokeTest`、各 Tuner |

L2 的关键是 **IO 接口 + 假实现**，不用官方仿真（FTC 没有）：

```java
public interface FlywheelIO {
    double velocityTicksPerSec();
    void setPower(double power);
}

final class FakeFlywheel implements FlywheelIO {
    double v, target, tau = 0.25, maxTicks = 3000 * 28 / 60.0;
    public double velocityTicksPerSec() { return v; }
    public void setPower(double p) { target = p; }
    void step(double dt) { v += (maxTicks * target - v) * dt / tau; }
}
```

### 7.5 遥测：key 规范 + 原始值/换算值

- key 用 `Subsystem/QuantityUnit`：`Shooter/LeftRpm`、`Drive/PoseXIn`、`Turret/AngleDeg`；**单位写进 key**，防止再出现 `kF` 单位混淆。
- 频率：高频量 20 Hz、视觉 10 Hz、meta 1 Hz；不要每 loop `String.format`。
- 同时记原始值与换算值：`Shooter/LeftTicksPerSec` + `Shooter/LeftRpm`，单位 bug 一眼看出。
- 用 `MultipleTelemetry(telemetry, FtcDashboard.getInstance().getTelemetry())` 同时给 DS 和网页；画场地图用 `TelemetryPacket.fieldOverlay()`。
- 事件量单独记：`Shooter/RecoveryMs`（送球后回到 ±100 RPM 的时间）、`Auto/Step`、`Fault/StaleVision`。

### 7.6 赛前 checklist（软件版）

- [ ] RC App / SDK 版本与队伍代码匹配（12.0 的 AprilTag 变更已迁移）
- [ ] Driver Station 硬件名与 `HardwareNames.java` 100% 一致
- [ ] auto 已选择、alliance 颜色已设置（红/蓝各跑一次）
- [ ] 车上显示的 `BuildInfo` git SHA 与本次部署一致
- [ ] 电池 > 12.2 V，日志存储有空间
- [ ] 急停、限位、云台软限位都试过
- [ ] 关掉视觉/丢掉一个传感器也能打（降级 teleop）
- [ ] **比赛参数全部写进代码**：FTC Dashboard 官方文档明确「比赛期间不能使用 Dashboard」（RS09，2021-22 手册条款；当季条款号请核对 BIOBUZZ 手册），赛前用「Disable Dashboard」防止误连
- [ ] 备用 USB 线、Hub、电池、笔记本电源

### 7.7 每周节奏

| 时间 | 事 | 产出 |
|---|---|---|
| 周一 | 定本周目标 + 冻结接口 | `interfaces.md` 更新 |
| 周三 | 合分支 + 整机上机 | `STATUS.md` 更新 |
| 周五 | 模拟赛 + 录像复盘 | `log/` + 下周计划 |
| 周日 | 打 tag + 写周报 | `release-*` tag |

赛前冻结节奏（建议）：**T-14 冻结新功能 → T-7 锁定 auto → T-3 冻结硬件/DS 配置 → T-1 备份 APK + 打印参数表**。冻结后只允许 fix 和参数回滚。

### 7.8 可直接复制的模板

`research/_notes/templates/` 下：`android-ci.yml`、`check.ps1`、`PULL_REQUEST_TEMPLATE.md`、`CODEOWNERS`。完整流程说明见 `research/_notes/workflow-ci.md`。

---

## 8. 创新案例库（12 个可迁移的做法）

| 来源 | 做法 | 为什么值得学 | 20106 怎么用 |
|---|---|---|---|
| **33033 TGJ**（[GitHub](https://github.com/FeikerXD/World_Championship_2026)） | Limelight MegaTag + 「距离→RPM」+ 移动补偿 + 云台 | `controller/{shooter,turret,vision,localization}` 分层清楚 | ⚠️ 0 star、SDK 11、Pedro 2.1.0，**只抄分层不抄依赖**；`rpm(d)` 表必须重测 |
| **23619 Overture**（[CD](https://www.chiefdelphi.com/t/overture-23619-ftc-build-blog-2026-2027-open-alliance/524046)） | Turret + 简洁的 pollen 路径；Pedro + SolversLib + FTC Panels | 机构与软件同步收敛，先定 turret 再写 auto | 先冻结云台零点和限位，再写自瞄 |
| **14343 Escape Velocity**（[CD](https://www.chiefdelphi.com/t/ftc-14343-escape-velocity-biobuzz-build-thread/524080/33)） | Pinpoint 校准顺序、减震、初始化顺序；PIDSVA + 定距表 + SOTM | 把「校准」和「实测表」当成一等公民，而不是玄学 | 写 `CalibrationOpMode`；用他们的表当起点再重测 |
| **12527/16095**（[CD](https://www.chiefdelphi.com/t/ftc-12527-16095-build-thread-2027-biobuzz/525608)） | FTCLib command-based + Pedro + Pinpoint；SOTM 速度前推 + 中位数滤波 | 移动射击的完整调参流程 | 抄 SOTM 的 4 步调参顺序（TOF→限速→滤波→epsilon） |
| **19725 BluePower**（[GitHub](https://github.com/BluePowerRobotics/Team19725_BIOBUZZ)） | MegaTag1 解 HIVE 角 + EKF 融 Pinpoint | 在「tag 会翻」的前提下做融合 | 等 Pinpoint 稳定后再评估，不要先用 |
| **Tech Turtles**（[教程](https://ftc-code.gitbook.io/tech-toolbox/please-visit-the-new-link/turrets.md)） | 视觉像素 PID 云台 | 不依赖全场定位，实现简单 | 作为几何法失效时的 fallback |
| **Pedro 3**（[文档](https://pedropathing.com/docs/pathing/pedro3)） | AutoTune / Foresight / 内置日志 | 自动调参 + 预测制动，省时间 | 用 AutoTune 调 localizer，省 1–2 天 |
| **Road Runner 1.0**（[文档](https://rr.brott.dev/docs/v1-0/new-features/)） | Actions / 平滑取消 / 非对称加速度 | 路径即动作，自动流程可读性高 | 若用 RR，auto 用 Actions 组合 |
| **NextFTC 0.4.0**（[文档](https://nextftc.dev/)） | 注解 OpMode + 类型安全单位 + Kalman | 零样板、编译期抓单位错误 | 若重构，优先评估 |
| **FRC 1678 Citrus**（经 23619 转述） | 标签纸 + 激光切割件做策略板 | 把策略变成可触摸的模型 | 赛前用纸板推演 auto 路线 |
| **FIRST Skill Builders**（[介绍](https://www.firstinspires.org/community-blog/kickoff-of-biobuzz-is-almost-here)） | 7 个 Pollen mini-game：精度驾驶、进/出球、得分循环、自动 | 把训练变成可测量的项目 | 每周选 1 个做 driver 训练 |
| **Open Alliance**（[分类](https://www.chiefdelphi.com/c/first/ftc-open-alliance/90/l/hot)） | 公开 CAD、代码、失败记录、调参过程 | 过程数据比 reveal 视频更有信息量 | 每周读 2 篇 build log，做笔记 |

---

## 9. 20106 的 30/60/90 天路线图

| 阶段 | 时间 | 目标 | 交付物 | 验收指标 |
|---|---|---|---|---|
| P1 闭环 | 第 1–2 周 | 飞轮可稳定到目标转速；Pinpoint 可信 | `FlywheelTuner`、`CalibrationOpMode`、3 组 `tuning.md` 数据 | 稳态误差 ≤ ±50 RPM；恢复 ≤ 350 ms（目标 300 ms）；静止 30 s heading 漂移 < 1° |
| P2 自瞄 | 第 3–4 周 | cluster 能选出正确 CELL；云台能对准 | `Vision.getBestCluster()`、`Turret.setTargetAngle()`、`AutoAim` | 2 m 静态角度误差 < 2°；动态 < 4°；连续 100 帧不崩 |
| P3 自动 | 第 5–6 周 | 2 段 auto 可重复 | `AutoPaths`、`AutoSelector`、MeepMeep 预览 | 10 次 auto ≥ 8 次完成 LEAVE+TIP+PARK |
| P4 完整 | 第 7–8 周 | 红蓝两套完整 auto + 模拟赛 | 超时/重试、比赛日志、降级模式 | 30 s 内完成；连续 5 次成功 |
| 持续 | 每周 | code review + driver 训练 + 复盘 | `log/`、`STATUS.md`、周报 | 每周至少 1 次上机、1 次评审 |

**本周就能做的三件事**：
1. 把 `Vision` 按 SDK 12.0 的 `AprilTagClusterDetection` 重写，先在 TeleOp 里打印 `name / roll / percent / distance`。
2. 写 `CalibrationOpMode`，固化 Pinpoint 校准顺序（校准 → sleep(500) → 读 heading）。
3. 把飞轮调参的 8 步和记录模板贴进 `reports/tuning.md`，下次上机直接按表做。

---

## 10. 资源清单（按优先级）

### 官方 / 规则

| 资源 | 链接 | 用途 |
|---|---|---|
| BIOBUZZ 比赛手册第 10 节 | [ftc-resources](https://ftc-resources.firstinspires.org/ftc/archive/2027/game/manual-10) | 得分/规则权威来源 |
| BIOBUZZ 赛事手册速查（社区） | [QuickManual](https://asteria32334.github.io/quick-manual/kurallar-puanlama.html) | 快速查分值/RP |
| 开赛公告 | [FIRST Blog](https://www.firstinspires.org/community-blog/kickoff-of-biobuzz-is-almost-here) | 时间线、Skill Builders |
| AprilTag 文档 | [FTC Docs](https://ftc-docs.firstinspires.org/en/latest/apriltag/index.html) | cluster/单 tag API |
| AprilTag Cluster Tech Tip | [原文](https://raw.githubusercontent.com/FIRST-Tech-Challenge/ftcdocs/refs/heads/main/docs/source/tech_tips/tech-tips/tech-tip-apriltag-clusters/tech-tip-apriltag-clusters.rst) | 选目标逻辑、迁移代码 |

### 框架 / 工具

| 资源 | 链接 | 用途 |
|---|---|---|
| Pedro Pathing | [pedropathing.com](https://pedropathing.com/docs/pathing/pedro3) | 路径跟随、AutoTune、日志 |
| Pedro Ivy | [pedropathing.com/docs/ivy](https://pedropathing.com/docs/ivy) | 命令流 |
| Road Runner 1.0 | [rr.brott.dev](https://rr.brott.dev/docs/v1-0/new-features/) | Actions、调参 |
| NextFTC | [nextftc.dev](https://nextftc.dev/) | 命令式 + 单位 + Kalman |
| SolversLib | [docs.seattlesolvers.com](https://docs.seattlesolvers.com/) | CommandOpMode |
| FTC Dashboard | [文档](https://acmerobotics.github.io/ftc-dashboard/) | @Config / Graph / Field；**比赛期间禁用** |
| MeepMeep | [RR 文档](https://rr.brott.dev/docs/meepmeep/) | 路径预览 |

### 社区 / 案例

| 资源 | 链接 | 用途 |
|---|---|---|
| FTC Open Alliance 分类 | [Chief Delphi](https://www.chiefdelphi.com/c/first/ftc-open-alliance/90/l/hot) | 每周 build log |
| 33033 TGJ 代码 | [GitHub](https://github.com/FeikerXD/World_Championship_2026) | 视觉+弹道+云台结构 |
| Overture 23619 | [CD](https://www.chiefdelphi.com/t/overture-23619-ftc-build-blog-2026-2027-open-alliance/524046) | 机构/软件同步 |
| 14343 Escape Velocity | [CD](https://www.chiefdelphi.com/t/ftc-14343-escape-velocity-biobuzz-build-thread/524080/33) | Pinpoint 校准、PIDSVA、定距表 |
| 14343 代码 | [GitHub](https://github.com/escape-velocity-14343/WhatKindOfFruitIsThis-) | 视觉/云台/飞轮/SOTM 实现 |
| 12527 SOTM 代码 | [GitHub](https://github.com/zihanpeter/Prototype2026-Public-ChinaChampionship) | 速度前推 + 中位数滤波 |
| 19725 BIOBUZZ | [GitHub](https://github.com/BluePowerRobotics/Team19725_BIOBUZZ) | MegaTag1 解 HIVE 角 + EKF |
| 23414 Pinions | [GitHub](https://github.com/ThePinions/BioBuzz26-27) | setVelocity + LED 到位指示 |
| Tech Toolbox 云台教程 | [GitBook](https://ftc-code.gitbook.io/tech-toolbox/please-visit-the-new-link/turrets.md) | 云台角度/像素 PID |
| FTCOA Show | [CD](https://www.chiefdelphi.com/t/ftc-open-alliance-show/472834) | 视频/访谈 |

---

## 11. 每日更新机制

- **定时任务**：每天 **08:00（北京时间 Asia/Shanghai）** 在一个新会话中运行。
- **输入**：本报告 + `research/daily/` 最近 3 篇 + `FtcRobotController/reports/STATUS.md`。
- **检索**：Chief Delphi 的 FTC Open Alliance 分类、GitHub 五个框架的 release/commit、FTC Docs/Team Updates、YouTube/X/r/FTC 的新技术内容。
- **邮件推送（可选）**：在 `research/mail.config.json` 配好 SMTP 后，任务会调用 `research/tools/send_report_mail.py --date YYYY-MM-DD`，把当天日报作为正文 + 附件发到指定邮箱；未配置则只写文件。授权码放 `research/.mail_secret`，不要提交。
- **输出**：
  1. 新建 `research/daily/YYYY-MM-DD.md`（今日要点、新资源、对 20106 的一条可执行建议、与昨日的变化）。
  2. 更新本报告末尾的「最新动态」（保留最近 7 天）。
  3. 没有实质更新时写「今日无重大更新」，并深挖一个旧资源，不编造。
- **文件结构**：

```
research/
  FTC-编程研究总报告.md      ← 本文件（长期维护）
  README.md                  ← 目录与使用说明
  MAIL.md                    ← 邮箱配置步骤
  mail.config.json           ← SMTP 配置（本地，不提交）
  .mail_secret               ← SMTP 授权码（本地，不提交）
  tools/
    send_report_mail.py      ← 日报发送脚本
  daily/
    2026-11-19.md            ← 每日增量
    ...
```

---

## 12. 最新动态（每日更新）

| 日期 | 摘要 | 详情 |
|---|---|---|
| 2026-12-20 | **TU14（12-17）发布：Section 10/12/13/16 升到 TU14，Section 11 为 TU13（12-11）**，TU13 确实改过 G 规则，正文仍未读；Pedro main 12-17 加 `VelocityController`（kP/kV/kS 可调，未发版）；OA：Stuy 37246 三套 auto、相机未完成改手动射击，Pinions 23414 试射 nectar/pollen；20106 自 12-17 无新日志，`PathTestAuto` 未跑 | [daily/2026-12-20.md](daily/2026-12-20.md) |
| 2026-12-18 | **kS/kV + 电压补偿已实现并静态整定**（`kS=0.07495`、`kV=1.6054e-4`、`kP=1e-3`；2800–4200 静态误差 −4.7~+5.8 RPM）；`PathTestAuto`（9 段纯路径）已装未跑；Driver Hub 看不到 OpMode 已定位为机器人旧 APK；外部 SolversLib 12-11 只有 Debouncer 测试性 commit，Pedro/NextFTC/16095 无新版本，TU13 仍不可读 | [daily/2026-12-18.md](daily/2026-12-18.md) |
| 2026-12-16 | **本地 12-15 大改但 `STATUS.md` 未更新**：`teamcode.rar` 并入，`pedro/Constants` 变真实 Foresight 参数，新增 Drive/Intake/Shooter/Pinpoint/Gimbal/Shovel 子系统、`Robot`、`AutoPath`（稳2，7 段 4 发）、`AutoCreep`（蠕动）；Gimbal 加死区/电位器；12-15 USB + 网页部署成功。全项目仍无 AprilTag/Vision；`ShooterSubsystem` 仍无 kS；`STATUS` 停在 12-10 | [daily/2026-12-16.md](daily/2026-12-16.md) |
| 2026-12-15 | **今日无重大更新**：TU13 仍是 12-10 版、正文仍抓不到；Section 10/11 仍是 TU10/TU12；Pedro 文档最后更新 12/5、未见 3.0.3；20106 自 12-10 01:15 起未变（`ShooterBasic` 仍无 kS、`pedro/Constants` 返回 null）；新线索：ApexFTC 36674 的架构文档主张「Pinpoint 定位 + 视觉相对瞄准」，全文未取到 | [daily/2026-12-15.md](daily/2026-12-15.md) |
| 2026-12-14 | **TU13 已发布（12-10）但正文未取到**；Section 10/11 仍是 TU10/TU12，内容未核实；20106 自 12-10 01:15 起状态未变（`ShooterBasic` 仍无 kS、`pedro/Constants` 仍返回 null）；12-11～13 无日报，今天补更；web_fetch 失败、GitHub API 超时 | [daily/2026-12-14.md](daily/2026-12-14.md) |

> 规则：每天由定时任务在表格**顶部**加一行；只保留最近 7 天，更早的留在 `daily/` 里。
> 说明：2026-11-20 至 12-01 未生成 daily 文件（无对应记录），该段增量已并入 12-02 这篇；2026-12-03、12-04 同样未生成，其增量已并入 12-05 这篇；2026-12-06 未生成，增量并入 12-07 这篇；2026-12-08、12-09 未生成，增量并入 12-10 这篇；2026-12-11 至 12-13 未生成，增量并入 12-14 这篇；2026-12-17 未生成，增量并入 12-18 这篇；2026-12-19 未生成，增量并入 12-20 这篇。
> 更正：12-15 那行的「20106 自 12-10 起未变」是按 `STATUS.md` 读的；12-16 查 `reports/log/2026-12-15.md` 和源码发现 12-15 已并入大量代码并部署，详见 12-16 行。

---

## 附录 A：方法与局限

- 本报告基于 2026-11-19 的公开网络资料；官方规则以 [BIOBUZZ 比赛手册](https://ftc-resources.firstinspires.org/ftc/archive/2027/game/manual-10) 为准。
- 第一次并行调研时，多个子智能体因搜索接口限流失败。第二次改为「指定 URL 直接抓取 + 最多 3 次搜索」：`oa-cd` 覆盖 15 个 Chief Delphi 页面；`github-deep` 用 GitHub API / Maven 元数据核对了四个框架的版本与结构；`vision-control` 直接读了 14343 的开源仓库源码，所以本文的定距表/TOF/舵机参数比二手转述可靠。
- 仍有缺口：YouTube 视频完整内容、X 帖子、Discord 私有讨论未覆盖；官方 postcard PDF、Studica 策略文返回 403 或无法解析；~~BIOBUZZ 四个 cluster 的完整名称尚未从官方 library 源核实~~（**2026-12-07 已核实**：官方 Tech Tip 给出 `RED SCORING` / `RED AUDIENCE` / `BLUE SCORING` / `BLUE AUDIENCE`；但「tag ID 30–45 如何分段对应这四个名字」仍只有 16095 源码这一间接来源，需实车打印确认）。
- 标注「🟡/⚪」的内容是社区经验或本报告推断；**所有 RPM/角度/舵机参数都必须用 20106 自己的机构重测**，不要直接当成品参数用。

## 附录 B：术语表

| 术语 | 含义 |
|---|---|
| HIVE | 蜂巢，两个 CELL（一上一下），球打进朝上的 CELL 使其 TIP |
| CELL | HIVE 的开口/通道 |
| TIP | HIVE 翻转一次，20 分 |
| FLOWER | 场上的花形得分容器，最后 1 分钟才可得分 |
| GARDEN | 花园区域，球进入得 1 分 |
| POLLEN / NECTAR | 两种得分球（2.8 in / 3.6 in） |
| Cluster | 4 个 AprilTag 组成的组，pose 指向 CELL 开口中心 |
| Pinpoint | goBILDA 的 I2C 里程计（含 IMU） |
| MegaTag2 | Limelight 的 AprilTag 定位方案 |
| kF | 速度前馈系数；归一化输出下 `32767 / maxTicksPerSec` |
| atSpeed | 飞轮是否到达目标转速的判据 |

---

> **最后更新**：2026-12-20 · 第 12 章每日增量
> **维护方式**：每日定时任务增量更新；每两周人工通读一次，删掉过时内容。
