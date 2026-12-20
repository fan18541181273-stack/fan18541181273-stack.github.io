# 阅读指引

> 先看这一页，再按你的时间或角色挑文件。  
> 最后整理：2026-12-20。当前事实以 **2026-12-17 的 [STATUS.md](FtcRobotController/reports/STATUS.md)** 为代码/实验状态的最高优先级。

> **零基础学习者先看这里**：本页是“仓库导航”；真正的课程在 **[LEARN.md](LEARN.md)**。它从 FTC 控制系统的组成、OpMode 生命周期和最少 Java 语法讲起，再逐章拆解 `Robot`、`gogogo`、子系统、飞轮控制、自动、Dashboard 与视觉研究。读完 [第 1 章](learn/01-FTC程序全景与运行原理.md) 和 [第 2 章](learn/02-读懂我们的比赛程序-gogogo与Robot.md)，再回到本页按角色查资料。

## 先记住三件事

1. **“写完了”不等于“跑通了”。** 代码、参数、上机验证是三种不同状态；`STATUS.md` 会逐项标注。
2. **文档有时效性。** 12-07 的《FTC 资源总览》和 12-08 的《工程笔记》保留的是历史快照，里面的 Wi-Fi 名、硬件连接、代码状态后来都变过。最新变化优先看 `reports/log/` 的 12-15 之后的日志。
3. **研究里的数字不是我们的实测值。** 别的队伍的 RPM、角度、延迟只作起点；我们自己的数据在 `reports/tuning.md`。研究文档用 ✅ / 🟡 / ⚪ 区分证据等级。

---

## 只有 5 分钟

1. 本页 + [README](README.md) 的“一眼看懂当前状态”。
2. 打开 [STATUS.md](FtcRobotController/reports/STATUS.md) 的“一眼看懂”表。
3. 看一张机器人照片：`creative/media/robot-front-three-quarter.jpg`。
4. 记住一句话：**飞轮静态已整定，自动与视觉还没上机/开始。**

## 有 15 分钟

在 5 分钟基础上：

1. [2026-12-16 日志](FtcRobotController/reports/log/2026-12-16.md)：看 `ShooterSubsystem` 的 `kS/kV + 电压补偿` 是怎么从旧模型改出来并静态验证的。
2. [tuning.md](FtcRobotController/reports/tuning.md) 的“生产 `ShooterSubsystem`”一节：看实测数据和 `ShooterBasic` 的旧数据有什么区别。
3. [ShooterSubsystem.java](FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/ShooterSubsystem.java) 的前 130 行：控制律只有一行公式，参数都在 `@Config` 类里。
4. [tools/tuner/README.md](FtcRobotController/tools/tuner/README.md)：PC 端调参工具的网络前提、命令与已知坑。

## 有 1 小时

在前两项基础上：

1. [研究总报告](research/FTC-编程研究总报告.md) 第 1 章（一页速览）+ 第 3、5、6 章。
2. [移动自瞄研究](research/aim/README.md) 的 8 条结论 + [视觉研究](research/vision/README.md) 的 8 条结论。
3. [docs/PID自动整定报告.md](docs/PID自动整定报告.md)：看“辨识 → 结构 → 整定 → 评价”的完整方法，以及它的局限。
4. [creative/00_START_HERE.md](creative/00_START_HERE.md) 或直接开 `creative/创意手册.html`：换换脑子。

---

## 按角色挑着看

| 你是… | 先看 | 再看 |
|---|---|---|
| **零基础新队员 / 没有 FTC 基础** | [LEARN.md](LEARN.md) → [第 1 章](learn/01-FTC程序全景与运行原理.md) → [第 2 章](learn/02-读懂我们的比赛程序-gogogo与Robot.md) | 按 [四周路线](learn/11-练习测验与四周路线.md) 学第 3–10 章；需要时再查本页 |
| **队长 / 教练 / 导师** | [LEARN.md](LEARN.md) 的学习地图 → [第 11 章·四周路线](learn/11-练习测验与四周路线.md) | [README](README.md) 的“核心成果” → [STATUS.md](FtcRobotController/reports/STATUS.md) → [工程笔记（历史）](docs/history/工程笔记-2026-12-08.md) |
| **新队员 / 第一次接触本仓库** | 本页“只有 5 分钟” + [技术档案](docs/技术档案.md) | [代码说明](FtcRobotController/README.md) → 挑一个 OpMode 看源码 → 跟一次部署 |
| **机器人程序员** | [代码说明](FtcRobotController/README.md) → [技术档案](docs/技术档案.md) → [STATUS.md](FtcRobotController/reports/STATUS.md) | [gogogo.java](FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java) → 各子系统 → [AutoPath.java](FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java) |
| **调参 / 控制方向** | [tuning.md](FtcRobotController/reports/tuning.md) → [shooter-plan.md](FtcRobotController/reports/shooter-plan.md) → [shooter-tuning-guide.md](FtcRobotController/reports/shooter-tuning-guide.md) | [2026-12-16 日志](FtcRobotController/reports/log/2026-12-16.md) → [PID 报告](docs/PID自动整定报告.md) → [tools/tuner](FtcRobotController/tools/tuner/README.md) |
| **自动 / 视觉方向** | [移动自瞄研究](research/aim/README.md) → [视觉研究](research/vision/README.md) | [视觉研究报告](research/vision/03_视觉栈解剖与代码分类.md) → [落地实验](research/aim/03_20106落地方案与实验.md) → 确认“我们当前无相机” |
| **机械 / 策略方向** | [机械研究报告索引](research/mechanical/README.md) → 其中 `08_FTC整机设计全流程方法论.md` | [CNSHQ3 队伍资料](team/CNSHQ3/README.md) → [研究总报告的路线图](research/FTC-编程研究总报告.md) |
| **宣传 / 设计方向** | [creative/00_START_HERE.md](creative/00_START_HERE.md) | [创意手册.html](creative/创意手册.html) → [分镜提案](creative/01_创意提案与分镜.md) → [素材说明](creative/media/README.md) |
| **只看结果的人** | [tuning.md](FtcRobotController/reports/tuning.md) 的表格 | [STATUS.md](FtcRobotController/reports/STATUS.md) 的“机器人上当前程序” |

---

## 文档地图与时效性

| 文档 | 日期 | 用途 | 状态 |
|---|---|---|---|
| [LEARN.md](LEARN.md) + [learn/](learn/) | 12-20 新增 | 以本仓库真实程序为教材的 12 章课程、四周路线和练习 | **学习主线**；基于 12-17 状态 |
| [STATUS.md](FtcRobotController/reports/STATUS.md) | 12-17 | 当前代码/硬件/部署/未验证项 | **当前权威** |
| [tuning.md](FtcRobotController/reports/tuning.md) | 12-16 | 所有上机调参数据 | **当前权威**（按程序区分） |
| [shooter-plan.md](FtcRobotController/reports/shooter-plan.md) / [shooter-tuning-guide.md](FtcRobotController/reports/shooter-tuning-guide.md) | 12-16 | 飞轮 kS/kV/电压/位置任务的清单与操作指南 | 当前任务 |
| [2026-12-15 日志](FtcRobotController/reports/log/2026-12-15.md) / [12-16](FtcRobotController/reports/log/2026-12-16.md) / [12-17](FtcRobotController/reports/log/2026-12-17.md) | 12-15~17 | 最近一次大改的史实记录 | 最新历史 |
| [技术档案](docs/技术档案.md) | 12-20 整理 | 硬件/软件/OpMode/控制逻辑的说明 | 基于 12-17 代码 |
| [PID 自动整定报告](docs/PID自动整定报告.md) | 12-07 数据，12-20 整理 | 方法、实验、局限 | 历史研究报告；对象是 `ShooterBasic` |
| [FTC 编程研究总报告](research/FTC-编程研究总报告.md) | 12-20 | 外部情报与路线图 | 研究快照；规则需复核 |
| [工程笔记](docs/history/工程笔记-2026-12-08.md) | 12-08 | 早期设计过程与数据 | 历史，末尾状态已过时 |
| [FTC 资源总览](docs/history/FTC资源总览-2026-12-07.md) | 12-07 | 环境、最初依赖、工具与地址 | 历史，部分信息已过时 |

### 优先相信谁

1. **当前事实**：`FtcRobotController/reports/STATUS.md`、`tuning.md`、12-15 之后的日志。
2. **代码本身**：如果文档和代码不一致，以当前代码为准，并在 `STATUS.md` 记录差异。
3. **历史快照**：12-07/12-08 文档只用于追溯。
4. **外部研究**：作为设计参考，参数一律重测。

---

## 不建议一上来就读

- `FtcRobotController/TeamCode/.../TeleOp/realBlue.java`、`ShooterBasic.java`、`PENG.java`：旧赛季/过渡版本，保留作参考，不是当前主程序。
- `archive/code/`：合并前后与旧程序的快照，可能有重复或冲突的命名。
- `research/vision/`、`research/aim/` 的所有长文都从正文开始硬啃：先看各自的 README 和“结论/推荐阅读路径”。
- `research/mechanical/` 的原始数据目录：本仓库未收录其原始素材，正文和 `tools/` 才是可读部分。
- `research/_notes/`、`research/daily/`：原始调研笔记和每日情报，未润色、时效性强，不是入门教材。
- `creative/`、`team/CNSHQ3/`：宣传片创意与其他队伍情报，不属于 FTC 编程学习主线；有兴趣再读。
- `docs/history/CLAUDE-旧协作约定.md`：当时给 AI 会话的约定，文件结构后来发生了变化；当前开发约定看 [技术档案](docs/技术档案.md) 和 [代码说明](FtcRobotController/README.md)。

---

## 快速链接

- [零基础课程入口](LEARN.md) ｜ [一页速查卡](learn/13-一页速查卡与代码地图.md) ｜ [代码总入口](FtcRobotController/README.md) ｜ [研究总入口](research/README.md) ｜ [PID 报告](docs/PID自动整定报告.md) ｜ [创意总入口](creative/00_START_HERE.md)
- [文档索引](docs/README.md) ｜ [开源说明](docs/开源说明.md) ｜ [第三方归属](NOTICE.md)
