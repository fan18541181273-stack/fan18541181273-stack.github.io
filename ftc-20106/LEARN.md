# 从零到 20106：FTC 机器人程序深度学习

> 一套以 **20106 / HDKWA 的 BIOBUZZ 2026–27 真实程序**为教材的课程。  
> 面向：零基础新队员、其他 FTC 队伍的程序员、教练/导师，以及想深入控制、自动和视觉方向的学习者。  
> 课程版本：2026-12-20 ｜ 代码与实验状态截止：2026-12-17 ｜ 研究资料截止：2026-12-20

**English summary:** A chapter-by-chapter FTC programming course built around the open-source 20106 BIOBUZZ robot code: lifecycle, architecture, drivetrain and localization, mechanisms, flywheel control, autonomous, tooling, engineering practice, vision research, and known limitations. The course text is in Chinese; code and technical terms stay in English.

---

## 这门课是什么

这不是一份 API 手册，也不是一个只展示“我们做成了什么”的作品集。

它按一个专业 FTC 程序员的成长顺序，带你把 20106 的比赛程序从外到内拆开：

1. **先知道程序怎么运行**：Driver Station、Control Hub、硬件配置、OpMode 生命周期；
2. **再读真实代码**：`Robot`、`gogogo`、六个子系统、自动路线和 Pedro 配置；
3. **然后理解为什么**：场向控制、传感器语义、状态与互锁、飞轮速度环、模型与电压补偿、路径跟随；
4. **最后学会验证和判断**：Dashboard、自动扫点、日志、已知不足、什么时候能相信一组数据。

**读完之后，你应当能够：**

- 解释一套 FTC Java 程序从初始化到退出的全过程，并指出哪些动作只能在 init、哪些只能在 START 之后做；
- 独立读懂 `gogogo` 比赛主程序，说明每个手柄输入如何影响底盘、球路、云台和飞轮；
- 用物理量和单位解释麦轮场向控制、Pinpoint 定位、飞轮 `kS/kV + 电压补偿`；
- 看懂一套自动路线如何组织路径、等待、发射、超时和提前退出；
- 用 FTC Dashboard / WebSocket 做可追溯的调参，而不是“改一改碰运气”；
- 理解视觉、AprilTag Cluster、Hive 翻转和移动自瞄的研究结论，知道我们现在还缺什么；
- 分辨“写完了”“能编译”“上机验证过”“对外宣称能用”之间的差别。

---

## 需要什么基础

**需要的：**

- 能读写简单 Java：变量、方法、`if`/`while`、类与对象。不会的话，先学任意一门 Java 入门课；
- 会打开文件夹、读 Markdown、用浏览器；
- 最好有 Android Studio 和一台可部署机器人。**没有机器人也能完成前 8 章的大部分阅读与离线练习**。

**不需要的：**

- 不需要先懂 FTC、PID、Pedro Pathing、AprilTag 或 Android；
- 不需要先成为 Java 高手——第 1 章会补足读本仓库所需的最小 Java 语法；
- 不需要照抄参数——课程会反复说明“外部参数只能当起点，必须重新验证”。

相关代码入口：[FtcRobotController/README.md](FtcRobotController/README.md)；当前状态看 [STATUS.md](FtcRobotController/reports/STATUS.md)。

---

## 课程地图

| 章 | 主题 | 你会学到 | 主要教材 |
|---|---|---|---|
| [01](learn/01-FTC程序全景与运行原理.md) | **FTC 程序全景与运行原理** | FTC 控制系统的组成、硬件配置、OpMode 生命周期、最小 Java 语法、构建与部署、Telemetry | `Robot.java`、`gogogo.java`、硬件配置 |
| [02](learn/02-读懂我们的比赛程序-gogogo与Robot.md) | **读懂我们的比赛程序** | 组合根、子系统、主循环调用顺序、边沿检测、手柄映射、遥测设计 | `Robot.java`、`gogogo.java`、`Edge.java` |
| [03](learn/03-底盘与定位-IMU-场向控制-Pinpoint.md) | **底盘与定位** | 麦轮运动学、IMU 与场向控制、归一化、Pinpoint 坐标与偏移、为什么不重置位姿 | `DriveSubsystem.java`、`PinpointSubsystem.java` |
| [04](learn/04-机构控制与安全-Intake-Gimbal-Shovel.md) | **机构控制与安全** | 球路优先级、常闭传感器、堵转检测、云台几何、电位器回旋保护、铲子镜像 | `IntakeSubsystem.java`、`GimbalSubsystem.java`、`ShovelSubsystem.java` |
| [05](learn/05-飞轮速度环-从模型辨识到kS-kV与电压补偿.md) | **飞轮速度环** | 对象模型、编码器量化、FF+P、kF、kS/kV、电压补偿、实验设计与数据解释 | `ShooterSubsystem.java`、`tuning.md`、PID 报告 |
| [06](learn/06-自动阶段-从AutoCreep到稳2与Pedro3.md) | **自动阶段** | 分级测试、Pedro 3 的 Follower/Pinpoint/Foresight、`稳2` 的 7 段 4 发、超时与退出条件、未验证项 | `AutoPath.java`、`AutoCreep.java`、`PathTestAuto.java`、`pedro/` |
| [07](learn/07-调试与数据-FTC-Dashboard与PC自动整定.md) | **调试与数据** | `@Config`、MultipleTelemetry、Dashboard Graph、WebSocket 协议、心跳、PC 扫点与阶跃工具 | `tools/tuner/`、`gogogo` 遥测、`log/2026-12-16.md` |
| [08](learn/08-工程化-验证日志Git与比赛准备.md) | **工程化** | 状态看板、日志、调参记录、证据等级、版本、部署与回滚、比赛前检查表 | `reports/`、`tools/`、`CLAUDE` 旧约定 |
| [09](learn/09-视觉与移动自瞄-研究到接入.md) | **视觉与移动自瞄** | 当前无相机；AprilTag Cluster、HIVE 翻转、视觉角色、SOTM 时间戳与延迟、未来接入路线 | 研究总报告、vision/aim 专项 |
| [10](learn/10-已知不足风险与下一步.md) | **已知不足、风险与下一步** | 未验证项总表、代码/注释/报告的冲突、优先级、下一步验证 | `STATUS.md`、源码、全部报告 |
| [11](learn/11-练习测验与四周路线.md) | **练习、测验与四周路线** | 四周学习安排、每章练习索引、综合测验、答案要点、结业小项目 | 全课程 |
| [12](learn/12-术语表与延伸资源.md) | **术语表与延伸资源** | FTC/控制/自动/视觉术语、官方资源、仓库地图、许可与时效 | 全仓库 |
| [附录 A](learn/13-一页速查卡与代码地图.md) | **一页速查卡与代码地图** | 生命周期/调用顺序、硬件表、公式、手柄、故障速查、五条上机前检查 | 全仓库速查 |

> 主课程 12 章 + 速查附录 A；后续新章节会继续追加到本表。

---

## 推荐学习路线

### 零基础四周路线（最常用）

| 周 | 读什么 | 重点产出 |
|---|---|---|
| 第 1 周 | 第 1–2 章 | 能画出 OpMode 生命周期；能解释 `gogogo` 主循环顺序 |
| 第 2 周 | 第 3–4 章 | 能推导一组轮速输出；能写出球路优先级真值表与安全互锁 |
| 第 3 周 | 第 5–6 章 | 能手算 `scale/前馈/反馈`；能说明 `稳2` 每段何时退出、为什么未验证 |
| 第 4 周 | 第 7–10 章（第 9 章选读） | 能跑一次 tuner 的离线自检、写一份测试计划、列出当前未验证项 |

详细到每天的任务和验收见 [第 11 章](learn/11-练习测验与四周路线.md)。

### 已有 Java 基础的程序员

第 2 章 → 第 3 章 → 第 5 章 → 第 6 章 → 第 7 章 → 第 10 章；第 1、4 章查漏补缺。

### 控制 / 自动方向

第 5 章 → 第 7 章 → 第 6 章 → 第 9 章 → 第 10 章，然后读 [PID 自动整定报告](docs/PID自动整定报告.md) 和 [研究总报告](research/FTC-编程研究总报告.md)。

### 教练 / 导师

第 1、2、11、10 章；配套 [阅读指引](READING-GUIDE.md) 和 [开源说明](docs/开源说明.md)。

---

## 我们的程序为什么值得学

以下每一点都能在代码或实验记录里找到证据；它不是“完美”的证明，而是一套真实项目里难得的工程习惯。

- **生命周期纪律**：`Robot.start()` 在 START 后才按顺序给云台、铲子、挡板到位；init 只获取硬件，避免舵机上电动作影响 Pinpoint 和机构安全（见 [Robot.java](FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/Robot.java)）。
- **跨 OpMode 的位姿连续性**：`PinpointSubsystem` 不重置位姿，让 TeleOp 继承自动阶段的结束坐标；没有 Pinpoint 时其余功能仍可运行（见 [PinpointSubsystem.java](FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/PinpointSubsystem.java)）。
- **可解释的速度环**：生产飞轮不是“调参玄学”，而是 `kS + kV·target + kP·error` 加上 `V_REF/V_bus` 电压补偿。它来自模型辨识、静态扫点和失败数据（见 [第 5 章](learn/05-飞轮速度环-从模型辨识到kS-kV与电压补偿.md)）。
- **把工具当工程的一部分**：通过 Dashboard WebSocket 自动写 `@Config`、收遥测、存 CSV，让“参数从哪里来”可追溯（见 [第 7 章](learn/07-调试与数据-FTC-Dashboard与PC自动整定.md)）。
- **分级验证思路**：`AutoCreep`（单直线）→ `PathTestAuto`（纯路径）→ `稳2`（机构整合），比一上来跑整条自动更容易定位问题。
- **诚实**：本仓库明确列出“没有上机验证”“没有相机”“静态数据不代表动态性能”。我们把失败、无效数据、注释漂移都留了下来，这本身是工程成熟的一部分。

也可以直接看 [第 10 章“已知不足”](learn/10-已知不足风险与下一步.md)：**真正的专业，不是假装没有缺口，而是知道缺口在哪、下一步怎么验证。**

---

## 怎么读这套资料

每一章尽量采用同一个节奏：

1. **学习目标**：读完后你能做什么；
2. **先看结论**：用最短篇幅告诉你本章的核心判断；
3. **概念与直觉**：先用人话讲清楚；
4. **精读代码**：带路径和行号，找到仓库里的真实实现；
5. **为什么这样设计 / 新手常见写法**：对照自己的代码；
6. **这套程序厉害在哪**：有证据的设计亮点；
7. **练习与验收**：不只看懂，还要能复述、改、验证。

### 三条代码阅读规矩

1. **先看入口和调用顺序，再看局部细节**：先读一个 OpMode 的 `init/start/loop`，再钻子系统。
2. **看到数字先问四件事**：单位是什么？从哪来？在什么条件下有效？验证过吗？
3. **把“写完、编译、部署、上机验证、稳定复现”当成五件事**。本仓库很多地方故意保留了这个区分。

---

## 仓库里哪些是这门课的主线

| 类型 | 路径 | 怎么用 |
|---|---|---|
| **课程** | [LEARN.md](LEARN.md)、[learn/](learn/) | 从第 1 章开始按路线学习 |
| **项目总览与导航** | [README.md](README.md)、[READING-GUIDE.md](READING-GUIDE.md) | 了解项目、按角色找资源 |
| **参考手册** | [技术档案](docs/技术档案.md)、[代码说明](FtcRobotController/README.md) | 遇到具体术语/结构时查阅 |
| **工程证据** | [STATUS](FtcRobotController/reports/STATUS.md)、[tuning](FtcRobotController/reports/tuning.md)、`log/`、`archive/` | 看真实数据、过程和失败；不是零基础教材，但非常适合作为案例 |
| **专项研究** | [research/](research/) | 进阶阅读；研究结论不是“已实现的功能” |
| **延伸资料（不属于编程主线）** | [creative/](creative/)、[team/](team/)、[archive/](archive/) | 宣传片、其他队伍情报、历史代码；按兴趣看，不需要按顺序读 |

当前项目状态（截至 2026-12-17）：**代码能编译、能部署；飞轮静态整定完成；自动、动态喂球、视觉仍未验证或尚未开始。** 这些限制会在每章和 [第 10 章](learn/10-已知不足风险与下一步.md) 中反复出现，不是免责声明，而是课程内容的一部分。

---

## 现在就开始

1. 打开 [第 1 章](learn/01-FTC程序全景与运行原理.md)，完成“先看结论”和第一个练习；
2. 打开仓库里的 [Robot.java](FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/Robot.java)，对着第 1 章的讲解读 `start()`；
3. 建一个笔记本，回答第 1 章的验收问题；
4. 四天后，回到这里看第 2 章。

**本课程文本采用 CC BY 4.0；对应代码与脚本采用 MIT。许可与第三方来源见 [开源说明](docs/开源说明.md) 和 [NOTICE.md](NOTICE.md)。**
