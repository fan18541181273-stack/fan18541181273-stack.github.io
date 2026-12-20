# 第 8 章 工程化：验证、日志、Git 与比赛准备

> **适合谁**：队长、程序员、教练，以及任何想把“机器人能跑”变成“我们知道它能跑、为什么能跑、下次还能不能跑”的人。  
> **前置章节**：第 1 章（构建、部署、OpMode）；第 7 章（Dashboard、数据落盘）；建议先读第 5、6 章，能判断“静态 / 动态”“自动未上机”这些词的分量。  
> **预计阅读时间**：60～90 分钟。  
> **需要什么**：电脑即可完成主体阅读与练习；验证构建需要 Android SDK，验证部署需要机器人。  
> **教材快照**：代码与实验状态截止 **2026-12-17**，文档/研究整理到 **2026-12-20**。`STATUS.md` 是当前状态最高优先级；本章引用它的日期与行号均以本快照为准。

## 本章学习目标

读完并完成练习后，你应当能够：

1. 区分 `STATUS.md`、`log/`、`tuning.md`、`shooter-plan.md` 和 `archive/` 的职责与权威顺序，不把计划当作现状。
2. 用“证据等级 / 可复现性”的标准评价一条技术声明：它有没有代码、有没有实测、在什么条件下测、别人能不能复核。
3. 说清本项目三条部署路径（`deploy.ps1`、`deploy-usb.ps1`、`fast-deploy.ps1`）各自做什么、当前哪些路径已经验证、哪些还没有。
4. 设计一次“版本冻结—部署—验证—记录—回滚”的流程，并识别当前仓库在构建、Git 和回滚上的实际缺口。
5. 使用比赛前检查表和一个五层阅读地图，决定“现在能相信哪份文档、下一步该做什么”。

## 先看结论

- **“写得出来、编译得通过、装到机器人、跑过、在比赛条件下可重复”是五件不同的事。** 本仓库把这五种状态分开写；README 也明确说“不会把‘写完了’说成‘跑通了’”（[README](../README.md)）。
- 这个项目最值得学的不是某一组参数，而是**把工程过程透明化**：参数有来源、实验有电压和条件、失败和无效数据保留、当前状态有看板、每次部署有时刻和版本、已知不足公开写。
- 四类记录的分工不能混淆：`STATUS.md` 是当前事实，`log/` 是历史过程，`tuning.md` 是逐行追加的调参证据，`shooter-plan.md` 是任务与判据——**计划会过期**，不能拿它代替当前状态。
- 部署不是“覆盖安装”按钮：它是一次可能改变机器人版本的操作。当前 `deploy.ps1` 的默认 SSID 是旧的 `FTC-NOkn`，`fast-deploy.ps1` 的回滚逻辑还没有在机器人上完成在线验证（[STATUS 第 15 行](../FtcRobotController/reports/STATUS.md#L15)），发布前受环境限制没有重跑 Gradle（[README](../README.md)）。
- 比赛前最重要的不是“再调一点”，而是：**固定一个构建、固定一个版本、只使用验证过的 OpMode、把 Dashboard 关掉、确认有可用的回滚手段**。完整的未验证风险清单在第 10 章；本章不重复那张总表。

## 新手术语

| 术语 | 本章里的意思 |
|---|---|
| 状态看板（STATUS） | 只回答“现在是什么状态”的页面；历史过程不写在这里。 |
| 日志（log） | 按日期追加的“发生了什么、为什么、部署结果”。 |
| 调参记录（tuning） | 每次上机实验追加一行：电压、目标、参数、结果、结论。 |
| 计划（plan） | 任务清单与验收判据；它是“要做的事”，不是“已做成的事”。 |
| 证据等级 | 本章用 E0～E4 描述一项工程声明的验证程度；是教学工具，不是 FIRST 官方标准。 |
| 可复现性 | 别人拿到同样的源码、工具、条件和步骤，能重新计算/重建/重跑，得到可比较的结果。 |
| APK | Android 安装包；本项目的部署产物。 |
| 部署通道 | 通过 adb（USB/无线）或 Control Hub 网页（HTTP/WebSocket）把 APK 装到机器人。 |
| 回滚 | 回到之前可用的版本或参数；不是“重新传一个文件”这么简单，还要确认它确实是旧版。 |
| 版本标签（Git tag） | 给某个已提交状态起名字（如 `match-2026-12-17`），便于以后找回。 |
| 冒烟测试（smoke test） | 只验证“能不能启动、关键路径是否通”的短测试，不是完整验收。 |
| 双网卡 | 一台电脑同时连外网 Wi-Fi 和机器人 Wi-Fi；会让只读取“第一条 SSID”的脚本误判网络。 |
| 发布快照 | 某个日期打包出去的一份资料；它不一定包含开发过程中的 Git 提交历史。 |

---

## 1. 为什么工程化是程序的一部分

如果只把“参数跑出来”当作成果，会遇到四个现实问题：

1. **换人**：三个月后新队员只看到 `kS=0.07495`，不知道是在 12.6 V、无球、静态条件下测的；换电池或喂球后结果不一样，他会以为代码坏了。
2. **回溯**：机器人上到底是哪一版？12-16 日志记录了一个明确的例子：用户反馈 Driver Hub 看不到“路径测试”，拉取机器人 APK 后发现 dex 里根本没有 `PathTestAuto`，确认机器人上装的还是旧 APK（[2026-12-17 日志第 18 行](../FtcRobotController/reports/log/2026-12-17.md#L18)）。
3. **共享资源**：机器人只有一台，多个队员/会话会抢部署、抢网络。谁在什么时候装了什么、失败了没有，必须有记录。
4. **安全与信任**：把未验证的自动程序或参数带去比赛，风险不是“效果不好”，而是可能失控、撞机构或浪费整场比赛。把“未验证”公开写出来，是对队友、对其他使用这份开源资料的队伍负责。

因此本项目的工程闭环是：

```text
想法 → 写代码 → 编译通过 → 部署/安装 → 上机验证 → 记录数据/日志 → 决定下一步 → 固化版本
```

每一步都可能有独立失败，而且都必须能追溯到证据。**“把过程透明化、可追溯”本身就是这个项目的亮点**：它让另一支队伍能判断“这组数据适不适合我的机器人”，也让你自己能复现。

README 的“还没有验证的事”一节（[原文](../README.md)）就是这种态度的体现：它列出了自动、动态飞轮、视觉、`TICKS_PER_REV`、回滚、旧 SSID、舵机限位、规则更新等未完成项，而不是用“已实现”一笔带过。

---

## 2. 四类记录：各回答什么问题

### 2.1 文件与权威

| 文件/目录 | 回答的问题 | 更新方式 | 当前快照 | 权威性 |
|---|---|---|---|---|
| [STATUS.md](../FtcRobotController/reports/STATUS.md) | **现在**是什么状态？机器人上是什么版本？下一步做什么？ | 直接改写，始终保持最新 | 最后更新 **12-17** | 当前状态最高优先级 |
| [log/YYYY-MM-DD.md](../FtcRobotController/reports/log/2026-12-16.md) | 那天做了什么、遇到什么、怎么解决、部署结果 | 按日期追加 | 12-07、12-10、12-15、12-16、12-17 等 | 历史过程证据 |
| [tuning.md](../FtcRobotController/reports/tuning.md) | 每次上机得到的参数、条件和结果 | 表格末尾加一行，旧行不删 | 12-16 | 调参数据最高优先级 |
| [shooter-plan.md](../FtcRobotController/reports/shooter-plan.md) | 阶段任务、检查清单、验收判据 | 计划性更新 | 12-16 | **不是当前状态** |
| [archive/](../archive/README.md) | 旧代码、旧脚本、原始数据 | 只归档，不参与当前构建 | 10-29 至 12-15 等 | 历史证据 |
| [research/](../research/README.md) | 外部调研、路线、案例 | 研究会更新 | 到 12-20 | 外部参考，不是本队已实现功能 |

`STATUS.md` 的开头就写明了纪律：**只记录当前状态；历史过程在 `log/`，调参数据在 `tuning.md`**（[STATUS 第 1～5 行](../FtcRobotController/reports/STATUS.md#L1-L5)）。`tuning.md` 的开头则规定：每次实验在对应表格末尾加一行，旧记录不删；代码默认值始终等于每张表最后一行标了 ✅ 的那组；电池电压要记录（[tuning.md 第 1～5 行](../FtcRobotController/reports/tuning.md#L1-L5)）。

这条“最后一行 ✅ = 代码默认值”的约定很有用，但它也需要**持续维护**。读 `tuning.md` 时，先看表最后一行、再看代码里的默认值，两者应该对得上；对不上就要怀疑记录滞后，并在 `STATUS.md` 里写出差异。例如生产 `ShooterSubsystem` 的最终静态整定行（[tuning.md 第 132 行](../FtcRobotController/reports/tuning.md#L132)）与 [ShooterSubsystem.java 第 32～35 行](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/ShooterSubsystem.java#L32-L35) 的默认值一致。

### 2.2 为什么不能只看计划

`shooter-plan.md` 第 249 行仍然写着：`fast-deploy.ps1` 的备份“实际备份的是本地新 APK”，`-Rollback` 不能真正回滚，需要先修正脚本或人工保留旧 APK（[shooter-plan.md 第 249 行](../FtcRobotController/reports/shooter-plan.md#L249)）。这是 12-16 同步时发现的风险；之后脚本已经被改写，加入了来源记录和 SHA256 校验（[fast-deploy.ps1 第 1～12 行](../FtcRobotController/tools/fast-deploy.ps1#L1-L12)），但新逻辑还没有在线验证（[STATUS 第 15 行](../FtcRobotController/reports/STATUS.md#L15)）。

所以正确的读法是：

- “计划第 249 行”告诉你**为什么要修以及曾经的问题**；
- “STATUS 第 15 行”告诉你**现在的脚本状态和验证状态**；
- “fast-deploy.ps1 的代码”告诉你**具体修成了什么**；
- “12-16 日志”告诉你**12-16 实际部署用的是旧脚本 + 手工备份**（[第 44、48 行](../FtcRobotController/reports/log/2026-12-16.md#L44)）。

四个来源一起看，才不会误以为“计划里写着 bug，所以现在还有 bug”，也不会误以为“脚本改了就一定验证过”。**计划是提问清单，不是事实判决书。**

### 2.3 权威顺序与冲突处理

[READING-GUIDE.md](../READING-GUIDE.md) 给了明确的优先顺序：

1. **当前事实**：`STATUS.md`、`tuning.md`、12-15 之后的日志。
2. **代码本身**：如果文档和代码不一致，以当前代码为准，并在 `STATUS.md` 记录差异。
3. **历史快照**：12-07/12-08 的文档只用于追溯。
4. **外部研究**：作为设计参考，参数一律重测。

这条规则甚至适用于“看起来像规范”的文件。旧的协作约定 [CLAUDE-旧协作约定.md](../docs/history/CLAUDE-旧协作约定.md) 开头就说文件里的名字和结构是历史计划（[第 3 行](../docs/history/CLAUDE-旧协作约定.md#L3)）；它第 57 行曾声称“每次上传前把当前 APK 备份到 backups/apk/”，但旧脚本实际上备份的是新编译的 APK，问题是在 12-16 被日志发现的（[2026-12-16 日志第 22 行](../FtcRobotController/reports/log/2026-12-16.md#L22)）。**文字约定和代码实现可能不一致，代码与实测结果更有说服力。**

### 2.4 记录如何更新

旧协作约定中的流程仍然有价值（[CLAUDE 第 61～74 行](../docs/history/CLAUDE-旧协作约定.md#L61-L74)），当前代码说明也做了简化版约定（[FtcRobotController/README.md](../FtcRobotController/README.md)）：

- 有实质进展：更新 `STATUS.md`。
- 每轮工作结束：在当天的 `log/` 追加“做了什么、遇到什么、怎么解决、部署结果”。
- 上机得到参数：先写进 `tuning.md`，再把最终值写回代码默认值，并重新部署/回读。
- 部署后：把成功/失败结果写入日志，同时更新 `STATUS.md` 的“机器人上当前程序”。
- 只记录事实；没有验证的要写“未验证”。

这些规则听起来像“文档作业”，实际是让下一次实验少走弯路。12-16 的日志之所以可信，是因为它同时记录了改了什么、用什么工具、扫了哪些点、哪些没做；12-17 的日志甚至记录了“拉取旧 APK 发现 dex 里没有 `PathTestAuto`”这种不成功的中间结果。失败记录不是丢脸，它是定位问题的证据。

---

## 3. 证据等级、可复现与“未验证”

### 3.1 先分清两种“等级”

本仓库的研究资料用 ✅ / 🟡 / ⚪ 区分**外部信息来源的可信程度**：官方/一手数据、社区/帖子、推断。这套符号服务于“别人说的数字可不可信”。

但评估我们自己的代码是否“能上场”，需要另一套维度：**验证进行到哪一步**。本章用 E0～E4 作为教学工具（不是 FIRST 官方标准）：

| 等级 | 含义 | 典型证据 |
|---|---|---|
| **E0** | 只有想法、计划、设计或报告，没有落地代码/实测 | 视觉接入计划、未来路线 |
| **E1** | 代码存在且能编译（或脚本能通过语法检查），但没有安装/运行证据 | 新写的脚本、刚改完的类 |
| **E2** | 已部署/安装，或在 DS/APK 中可以确认存在，但没有运行数据 | 编译进 APK、未启动的自动程序 |
| **E3** | 已上机运行并记录数据；有原始或汇总数据可查，但可能只有单一条件 | 12-16 静态扫点、12-07 单电压调参 |
| **E4** | 在多个条件/重复试验下验证，别人可复算，适用范围明确 | “在低/高电压、静态/喂球、多个位置都达到指标” |

E4 不是“代码更高级”，而是“证据更充分”。本仓库当前很少有真正的 E4 条目：12-16 的静态整定在静态条件下做了多次扫点和验证，但动态、电压、位置仍未做；自动程序连 E3 都没有（没有上机运行）。

### 3.2 给当前项目条目定级

以下定级按本快照和公开记录，供你练习时对照：

| 条目 | 等级 | 依据 |
|---|---|---|
| 生产飞轮 `ShooterSubsystem` 静态 `kS/kV` | **E3（静态条件）** | 12-16 三次扫点、2800～4200 RPM 的闭环误差 −4.7～+5.8 RPM；只有约 12.6 V、无球、静态条件（[STATUS 第 19 行](../FtcRobotController/reports/STATUS.md#L19)） |
| 生产飞轮动态喂球 / 高电压 / 位置表 | **E0** | 任务清单里仍是待做；没有数据（[tuning.md 第 147 行](../FtcRobotController/reports/tuning.md#L147)） |
| 旧 `ShooterBasic` 的 12-07 数据 | **E3（12.1 V 条件下）** | 稳态、阶跃、8 次喂球；喂球有逐球 CSV；第二组无效保留；条件单一 |
| `gogogo` 主 TeleOp | **E3 部分（静态飞轮）** | 已部署并做静态测试；没有完整比赛流程/机构联调数据（[README](../README.md)、[STATUS 第 19 行](../FtcRobotController/reports/STATUS.md#L19)） |
| `AutoPath`（稳2）、`AutoCreep`（蠕动）、`PathTestAuto`（路径测试） | **E2** | 编译并装入 12-17 APK；未启动、未上机（[STATUS 第 13、17 行](../FtcRobotController/reports/STATUS.md#L13)） |
| Dashboard 协议（`SAVE_CONFIG`/心跳等） | **E3（Slothboard 特定版本）** | 有实测、有工具、有离线 mock 测试；不等于官方稳定 API |
| `fast-deploy.ps1` 的“从机器人备份 + 来源/SHA 校验 + 回滚” | **E1** | 代码已改写，但 STATUS 说还没在线验证；12-16 实际用的是旧脚本（[STATUS 第 15 行](../FtcRobotController/reports/STATUS.md#L15)） |
| 视觉 / 移动自瞄 | **E0** | 仓库没有相机、没有视觉代码；只有研究（[README](../README.md)） |
| 当前公开快照的构建 | **E1（历史编译）** | 最后已知成功编译是 12-17；发布前没有重跑 Gradle（[README](../README.md)） |

注意 `gogogo` 的“已部署”也不等于“全部验证”。它有 12-16 的静态飞轮数据，但没有整场流程、动态喂球和位置数据；所以“主程序可用”和“主程序的所有功能已验证”是两句话。

### 3.3 为什么公开写“未验证”

公开写“未验证”至少解决四个问题：

1. **防止错误复用。** 12-16 的静态 `kS/kV` 与旧 `ShooterBasic` 的 `kF/kP` 是两套参数；STATUS 明确写“不要看着旧的 Dashboard 类目去调生产飞轮”（[STATUS 第 83 行](../FtcRobotController/reports/STATUS.md#L83)）。如果公开资料只写“飞轮已调好”，其他队伍很可能把参数搬错机构。
2. **区分条件。** 12-16 的数据是“约 12.6 V、无球、静态”；12-07 的喂球数据是“3500 RPM、12.1 V、旧程序”。把条件一起写出，读者才知道能不能借鉴。
3. **保留无效数据，防止误读。** 12-07 的第二组喂球没有检测到冲击，报告说该组数据无效、不能拿来比较（[PID 报告第 257 行](../docs/PID自动整定报告.md#L257)）；`tuning.md` 也保留了这一行（[第 83 行](../FtcRobotController/reports/tuning.md#L83)）。如果删掉无效组，后来的人会以为“kP=5e-4 的抗扰性已经被证明更好”。
4. **把未验证变成工作队列。** `STATUS.md` 的“下一步”逐条写：3425/3375 喂球、高电压复测、位置表、蠕动 → 稳2（[第 72～77 行](../FtcRobotController/reports/STATUS.md#L72-L77)）。它不只是风险声明，也是下一步的行动清单。

所以“未验证”不是免责声明，也不是谦虚表演，而是一种工程判断：**在什么条件下、我们到底知道了多少**。写“未验证”会让短期宣传变弱，但会让长期决策更可靠。

### 3.4 可复现：四个层次

“可复现”经常被说得很玄。把它拆成四层更实际：

1. **可读**：别人能顺着代码、日志、数据找到结论。
2. **可复算**：给定汇总/原始数据，能重算均值、拟合、指标。
3. **可重建**：给定源码和依赖，能重新编译出 APK。
4. **可重跑**：给定机器人、硬件配置、电池/场地条件，能重跑实验并得到可比结果。

本仓库目前做到的程度不同：

- 12-07 的 `ShooterBasic` 数据：有逐帧/逐球 CSV 归档，静态、阶跃、喂球可以离线复算（[archive/pid-autotune-data](../archive/pid-autotune-data)）。
- 12-16 的生产 `ShooterSubsystem` 数据：`static-sweep-*.json` 保存了每点的均值、标准差、最小/最大、样本数、起始增益、电压、窗口和拟合结果；**保存的是统计量，不是逐帧遥测**。你可以复算拟合和均值，但不能重画瞬时曲线。
- 12-16 的 JSON 没有 APK/源码版本号。读者知道“当时 Dashboard 里的起始 kS/kV 是多少”，但不容易确认“对应哪一次构建”。如果要做严格追溯，这是应补的字段。
- 构建：仓库保留了 Gradle 配置、依赖版本和环境记录；但发布前没有重跑构建（[README](../README.md)），所以本快照的“可重建”需要读者自己补验。
- 重跑：需要机器人、电池、机构、球和场地；不是离线能保证的。

**可复现不等于“结果永远一样”**。温度、电池、摩擦、球的进入时刻都会让单次结果漂移；可复现要求的是：条件写清楚、方法能照做、数据能重算、差异能被解释。12-07 报告对 kP 扫描的结论正是如此：由于外部加载造成超调波动，只能给可用区间，不能给“最优 kP”（[PID 报告第 253 行](../docs/PID自动整定报告.md#L253)）。

### 3.5 一条可核对结论的写法

把“飞轮已调好”改写成下面这样，别人才可能复核：

> 2026-12-16，生产 `ShooterSubsystem`。无球静态，6 个目标 2800～4200 RPM，每点稳定 3 s、采样 4 s，约 38 个有效样本；起始值 `kS=0.0454, kV=1.635e-4`，两次扫点合并得候选 `kS=0.07495, kV=1.6054e-4`；应用后第三次扫点闭环滤波均值误差 −4.7～+5.8 RPM；3425 RPM 误差 −1.15 RPM。`kP=1.0e-3` 未改。动态喂球、高电压、位置表未验证。数据：`tools/tuner/data/static-sweep-*.json`。

这条声明包含了时间、对象、条件、方法、原始/汇总数据位置、结果和未验证范围。它可能不够“好听”，但它可以被检验。

### 3.6 练习前的自问

看到任何一条技术声明时，可以问：

- 这是计划、代码、构建、部署，还是实测？
- 对象是哪个类/哪个程序、哪一版？
- 条件是什么（电压、温度、球、位置、窗口、样本数）？
- 原始或汇总数据在哪里？能否重算？
- 结论的适用范围是什么？失败/无效数据是否保留？

---

## 4. 构建与部署：三个脚本，三种风险

### 4.1 构建：先证明它今天还能编译

当前项目基于官方 FTC SDK 12.0.0。FtcRobotController/README 给出的环境是 Android Studio 2026.2.2.8、JDK 21、Gradle wrapper 9.1.0、AGP 8.13.2，且当前没有 native 源码、不需要 NDK（[FtcRobotController/README.md](../FtcRobotController/README.md)）。构建命令：

```powershell
cd FtcRobotController
.\gradlew.bat :TeamCode:assembleDebug
```

产物是 `TeamCode/build/outputs/apk/debug/TeamCode-debug.apk`。12-17 的最后一次成功编译是 `:TeamCode:assembleDebug`，27 秒（[2026-12-17 日志第 12 行](../FtcRobotController/reports/log/2026-12-17.md#L12)）。但公开发布时，README 明确说明“发布时受环境限制没有重跑 Gradle”（[README](../README.md)）。

这意味着：

- 如果你要在比赛前用这份源码，**先自己干净地构建一次**；不要因为“12-17 编译过”就认为今天一定过。
- 构建前确认 `local.properties`/`ANDROID_HOME`、JDK 版本与依赖缓存；如果 Gradle daemon 占用构建目录导致 `clean` 失败，先停 daemon（12-07 日志记录过这个坑，[第 100～103 行](../FtcRobotController/reports/log/2026-12-07.md#L100-L103)）。
- 构建成功只是 E1/E2 的门槛，不是上机验证。它不能证明自动路径会走、飞轮会稳、云台会停。

### 4.2 三个脚本与各自的通道

| 脚本 | 部署通道 | 是否切 Wi-Fi | 编译 | 备份/回滚 | 当前状态 |
|---|---|---|---|---|---|
| [`tools/deploy.ps1`](../FtcRobotController/tools/deploy.ps1) | 电脑连机器人 Wi-Fi → `adb connect 192.168.43.1:5555` → `adb install` | 是（默认切回原网络） | 默认 `:TeamCode:assembleDebug` | 无自动备份/回滚 | 切换/安装流程有历史使用；默认 SSID 已过时 |
| [`tools/deploy-usb.ps1`](../FtcRobotController/tools/deploy-usb.ps1) | USB 或已经连上的 adb | 否 | 默认编译，`-SkipBuild` 可跳过 | 无自动备份/回滚 | 依赖 `adb devices` 的第一台在线设备 |
| [`tools/fast-deploy.ps1`](../FtcRobotController/tools/fast-deploy.ps1) + [`fast-deploy.mjs`](../FtcRobotController/tools/fast-deploy.mjs) | Control Hub 网页：8080 HTTP 上传 + 8081 WebSocket 确认 | 否 | 默认编译，`-SkipBuild` 可跳过 | 优先 adb 拉取机器人当前 APK；失败则降级上次本地 APK；有来源/SHA 记录和 `-Rollback` | 改写后**未在线验证** |

`fast-deploy.mjs` 的实现是：POST `http://<host>:8080/updateControlHubAPK`，再用 `ws://<host>:8081` 订阅 `ControlHubUpdater`、`bind`、`confirmDangerousAction`（[第 1、15、24～39 行](../FtcRobotController/tools/fast-deploy.mjs#L1-L39)）。这和 Dashboard 的 8000 遥测 WebSocket 是两条不同的通道：8000 用来调参，8081 用来升级 APK。

### 4.3 精读 `deploy.ps1` 的默认参数

**精读片段 1：默认 SSID 是旧值**（`deploy.ps1` L16–L23，共 8 行）

```powershell
param(
    [string]$RobotSsid = "FTC-NOkn",   # 这台 Control Hub 的 Wi-Fi 名（读 /sdcard/FIRST 配置实测），不是 20106-RC
    [string]$RobotIp   = "192.168.43.1",
    [string]$HomeSsid  = "",          # default: the network you are on when the script starts
    [switch]$SkipBuild,
    [switch]$Stay,                    # stay on robot Wi-Fi and open Dashboard in the browser
    [int]$TimeoutSec   = 40
)
```

注释本身已经说明了问题：默认值是 `FTC-NOkn`，**不是当前机器人的 `20106-RC`**；README 和第 7 章也反复提醒，使用时要显式指定 `-RobotSsid 20106-RC`（[README](../README.md)、[FtcRobotController/README.md](../FtcRobotController/README.md)）。如果直接运行默认命令，脚本可能在 40 秒超时后失败；它的 `finally` 会尝试切回原网络（[deploy.ps1 第 128～136 行](../FtcRobotController/tools/deploy.ps1#L128-L136)），但这次部署没有完成。

另一个已知情况：12-17 的日志记录“电脑双 Wi-Fi 网卡（WLAN 连外网、WLAN 2 连机器人），`deploy.ps1` 的 SSID 判定会误判，因此未走切换 Wi-Fi 的流程”（[第 19 行](../FtcRobotController/reports/log/2026-12-17.md#L19)）。脚本的 `Get-Ssid` 只取 `netsh wlan show interfaces` 的第一条 SSID（[deploy.ps1 第 34～37 行](../FtcRobotController/tools/deploy.ps1#L34-L37)），在多网卡环境里不能代表“机器人是否可达”。这种情况下，人工确认网络、直接走 adb（比如 12-17 的做法）比让脚本猜更可靠。

`deploy.ps1` 还有两个操作特性：

- 它用全局互斥锁 `Global\FTC-Robot-Deploy`，保证同一时刻只有一个使用该锁的部署（[第 84～86 行](../FtcRobotController/tools/deploy.ps1#L84-L86)）；但 `deploy-usb.ps1` 使用另一个锁名（[第 21～23 行](../FtcRobotController/tools/deploy-usb.ps1#L21-L23)），而 `fast-deploy.ps1` 没有获取互斥锁。**锁只在“大家都用同一把锁”时有效**。
- 它在结束时 `adb kill-server`（[deploy.ps1 第 130 行](../FtcRobotController/tools/deploy.ps1#L130)），已建立的 8080/8000 转发会失效；之后若要看 Dashboard，需要重新运行 `tools\dashboard.ps1` 或重新建转发。12-07 日志也记录过这一点（[第 98 行](../FtcRobotController/reports/log/2026-12-07.md#L98)）。

### 4.4 `deploy-usb.ps1` 的边界

`deploy-usb.ps1` 不切换 Wi-Fi、默认编译、用 `adb install -r -t` 安装并通过 `monkey` 重启 RC 应用（[第 25～56 行](../FtcRobotController/tools/deploy-usb.ps1#L25-L56)）。它适合“机器人通过 USB 连着，或无线 adb 已经可用”的场景。

但从当前源码看，它用 `adb devices` 匹配 `^\S+\s+device$` 后取**第一条**（[第 36～48 行](../FtcRobotController/tools/deploy-usb.ps1#L36-L48)），没有像 `dashboard.ps1` 那样检查“非模拟器”，也没有 `-AdbSerial` 参数。如果电脑同时有安卓模拟器，存在装到模拟器的风险；多台设备时也不能保证选中机器人。**使用前先运行 `adb devices -l`，确认只有一台目标设备，或者改用能指定 serial 的方式。** 这属于从代码读出的操作风险，不是文档里显式列出的已知问题。

### 4.5 `fast-deploy.ps1` 的备份与回滚设计

`fast-deploy.ps1` 的目标是：在走网页通道上传前，尽量保留一份“真的能回去”的旧 APK。它现在的策略是：

1. 优先通过 adb 从机器人拉取当前安装的 APK（`pm path` + `pull`），并排除模拟器；
2. adb 不可用时，降级为上次本地成功部署的 `last-deployed.apk`，并打印醒目警告；
3. 两者都没有时默认中止；只有显式加 `-AllowNoBackup` 才继续（[第 1～12 行](../FtcRobotController/tools/fast-deploy.ps1#L1-L12)）；
4. 用 `latest.json` 记录来源和 SHA256；`latest.apk` 才是回滚目标，不是本次新编的 APK；
5. `-Rollback` 只接受来源合法且 SHA 校验通过的备份（[第 569～600 行](../FtcRobotController/tools/fast-deploy.ps1#L569-L600)）。

**精读片段 2：回滚前的信任检查**（`fast-deploy.ps1` L304–L312，共 9 行）

```powershell
  $meta = Read-BackupRecord
  if (-not $meta) { $state.Reason = '缺少 latest.json 来源记录（旧版脚本留下的 latest.apk 没有来源记录）'; return $state }
  $src = ''
  if ($meta.PSObject.Properties['source']) { $src = [string]$meta.source }
  if ($src -notin @('robot', 'previous-local')) { $state.Reason = 'latest.json 的 source 值无效: "' + $src + '"'; return $state }
  $recorded = ''
  if ($meta.PSObject.Properties['sha256']) { $recorded = [string]$meta.sha256 }
  $sha = Get-Sha256 -Path $Latest
  if (-not $recorded -or $recorded.ToLowerInvariant() -ne $sha) { $state.Reason = 'latest.apk 的 SHA256 与 latest.json 记录不一致'; return $state }
```

这段代码检查三件事：有没有来源记录、来源是否是 `robot`/`previous-local`、当前 `latest.apk` 的 SHA256 是否与记录一致。只要一项不满足，它就不把 `latest.apk` 当作可信备份，`-Rollback` 会拒绝。这与旧脚本“把新 APK 复制成 latest.apk，然后以为可以回滚”的做法相比，是设计上的进步：**默认失败，而不是默认相信**。

但必须同时读 STATUS：**新逻辑还没有在线验证**（[STATUS 第 15 行](../FtcRobotController/reports/STATUS.md#L15)）；12-16 的实际部署用的是原 `fast-deploy.mjs` + 手工备份（[2026-12-16 日志第 44、48 行](../FtcRobotController/reports/log/2026-12-16.md#L44)）。所以：

- 从代码看，它有防错设计；
- 从证据看，它还没有完成 E3 验证；
- 比赛前不要把“有 `-Rollback` 参数”当成“回滚一定成功”，要么先验证一次，要么准备手工回滚方案。

### 4.6 当前必须知道的几个风险

这一节只列与部署/版本直接相关的几个，完整清单见 [README 的“还没有验证的事”](../README.md)、[STATUS 的“已知问题”](../FtcRobotController/reports/STATUS.md#L79-L91) 和第 10 章：

- **`deploy.ps1` 默认 SSID 旧值** `FTC-NOkn`；当前 SSID 是 `20106-RC`。使用前显式给 `-RobotSsid 20106-RC`，或按 12-17 的方式在已连好 adb 的情况下直接安装。
- **双网卡导致 SSID 判定误判**（[2026-12-17 日志第 19 行](../FtcRobotController/reports/log/2026-12-17.md#L19)）。脚本不是“机器人可达性检测器”，它依赖 `netsh` 的第一条结果。
- **`fast-deploy.ps1` 的回滚修复尚未在线验证**；12-16 的部署用的是旧脚本/手工备份。不要在没有做过回滚演练的机器人上把它当保险。
- **构建在发布前没有重跑**（[README](../README.md)）。这份源码最后一次成功编译是 12-17；比赛前必须自己重跑。
- **`deploy-usb.ps1` 不排除模拟器、不指定 serial；`fast-deploy.ps1` 不加互斥锁**。多设备/多会话时，靠人工确认，不要并发部署。
- **这些脚本都是为本队 Windows + Control Hub 环境写的**，不要在不熟悉的机器人上直接运行（[docs/技术档案.md](../docs/技术档案.md)）。

部署前建议按顺序检查：机器人是否开机且可达 → 是否只连了一台目标设备 → 构建是否成功 → APK 大小/哈希 → 有没有旧版备份 → 部署通道是否和当前网络匹配 → 部署后 DS 的 OpMode 列表是否正常。部署后立刻把“版本/时间/结果/电池”记录到当天日志和 STATUS。

---

## 5. 版本与回滚：一个版本不只是一个 APK

### 5.1 “版本”包括什么

真正可追溯的版本至少包含五项：

| 项 | 例子 | 记录位置 |
|---|---|---|
| 源码 | 哪个提交/分支/快照 | Git commit/tag；当前快照的 STATUS |
| 构建产物 | APK 的哈希、大小、构建时间 | STATUS、日志、`fast-deploy` 的 `latest.json` |
| 硬件配置 | DS 配置名、端口、电机/舵机映射 | [robot-config/20106-biobuzz-DS-config.xml](../robot-config/20106-biobuzz-DS-config.xml) |
| 参数默认值 | `kS/kV/kP`、目标 RPM、电压补偿开关 | 代码默认值 + `tuning.md` 最后一行 |
| 部署流程/环境 | 通道、驱动版本、电池、OpMode 列表 | 日志、STATUS、部署脚本输出 |

只记录“APK 文件日期”不够：同名文件可能被覆盖；只记录“代码提交”也不够，因为参数可能只在 Dashboard 内存里改过，或者硬件配置被 DS 重新保存过。

### 5.2 当前快照的版本状态

- **机器人上最后已知版本**：2026-12-17 01:36 安装的 APK，md5 `802441ee…`，含 `PathTestAuto` 和 Ivy 1.1.1；安装后重启 RC，**未启动、未上机**（[STATUS 第 17 行](../FtcRobotController/reports/STATUS.md#L17)、[12-17 日志第 18～20 行](../FtcRobotController/reports/log/2026-12-17.md#L18)）。
- **代码里的生产参数**：12-16 静态整定后的 `kS=0.07495`、`kV=1.6054e-4`、`kP=1.0e-3`，已写回默认值并部署（[2026-12-16 日志第 69 行](../FtcRobotController/reports/log/2026-12-16.md#L69)）。
- **手工备份**：12-16 部署前手工保留了 `backups/apk/TeamCode-20261215-041533-pre-ks-kv.apk`，源码备份在 `backups/pre-ks-kv-20261216/`（[日志第 44 行](../FtcRobotController/reports/log/2026-12-16.md#L44)）。这些二进制可能不在开源仓库中，仓库用哈希/文件名记录证据。
- **Git**：STATUS 12-17 记录“全部未提交；分支仍是 `master`，最新提交是官方模板 `e14c2ae`；`TeamCode/`、`reports/`、`tools/` 有大量未提交文件”（[STATUS 第 25 行](../FtcRobotController/reports/STATUS.md#L25)）。
- **发布**：README 记录 2026-12-20 已推送到 GitHub（[原文](../README.md)）。GitHub 仓库有完整提交历史；但如果你拿到的是课程 ZIP 或离线副本，本地可能没有 `.git`。要研究提交历史，请从 README 的 GitHub 链接查看或克隆，而不要假设离线包自带历史。
- **构建**：12-17 编译成功；发布前未重跑（[README](../README.md)）。

这个状态说明：**当前能说明“哪个 APK 在机器人上”的主要证据是日志、STATUS 和哈希；不是 Git 历史。** 这是一个真实的工程缺口，也是比赛前要补的。

### 5.3 Git 应该怎么用

Git 的价值不只是“备份”，而是：

- **差异**：知道一次修改到底改了哪一行；
- **归因**：某行代码为什么改、什么时候改；
- **回滚**：回到上一个已经验证的状态；
- **分支**：让多个子系统实验互不污染主程序；
- **标签**：给“比赛用版本”一个不会变的名字。

建议的最小实践：

1. 在一个已经验证的状态上提交，提交信息写清“对象 + 条件 + 证据”（例如“静态 kS/kV：2800–4200 RPM 无球 12.6V，误差 −4.7～+5.8，数据见 tuning.md”）。
2. 比赛前打标签，例如 `match-2026-12-17`；把标签、APK 哈希、硬件配置名写进 `STATUS.md`。
3. 不要在标签后面继续改代码而不重新验证；如果改了，就生成新标签。
4. 不把构建缓存、未授权第三方数据、APK 二进制和私人配置提交到 Git；本仓库的开源范围已经排除了 APK、构建缓存、约 1 GB 第三方工具等（[README](../README.md)）。
5. 当前“全部未提交”的状态意味着历史回滚只能依赖手工备份。比赛前至少要把最终版本做一次提交和标签；否则以后无法用 `git revert` 回来。

### 5.4 回滚的五个层次

| 要回滚什么 | 手段 | 注意 |
|---|---|---|
| Dashboard 中的参数 | 重启/重新部署回到代码默认值；或手工改回 | 只是内存值，不持久；不能当备份 |
| 参数默认值 | 代码回退 + 重新编译部署；或 `tuning.md` 上一条 ✅ | 需要重新做静态验证 |
| APK | 已知可用的 APK + 哈希；`fast-deploy.ps1 -Rollback`（先验证） | 先确认备份真的来自旧版；`-Rollback` 目前未在线验证 |
| 源码 | Git revert/checkout 标签 | 当前没有队内提交，历史不足 |
| 硬件配置 | 用 XML 恢复 DS 配置；确认 `gimbalPot`、`led`、飞轮端口仍在 | 重新保存配置可能丢设备；配置本身就是版本的一部分 |

`fast-deploy.ps1` 的设计只覆盖了“APK 回滚”这一层，而且它回滚到的是 `latest.apk`——每次部署前保留的上一版。它不能回滚 Dashboard 内存值，不能回滚代码提交，也不能自动恢复硬件配置。**回滚是一个流程，不是一个按钮。**

还有一个容易忽略的点：`fast-deploy.ps1 -Rollback` 成功上传后，命令行会提示“latest.apk 仍指向本次恢复的版本，再次回滚会重装同一版本，不会继续往前回退”（[第 598 行](../FtcRobotController/tools/fast-deploy.ps1#L598)）。它只做单步回滚，不提供多级历史。

### 5.5 回滚也要验证

“有一个回滚脚本”和“回滚真的能回到旧版”是两件事。验证回滚至少要做一次演练：

1. 记录当前版本和哈希；
2. 部署一个已知不同的测试版本；
3. 运行 `-Rollback`（或手工安装已知旧 APK）；
4. 拉取机器人上的 APK 或通过 DS/版本信息确认哈希和 OpMode 列表确实回到了旧版；
5. 把结果写入日志和 STATUS。

如果没有条件做这个演练，就在比赛前准备一个手工回滚方案（例如保留已知可用 APK 和安装命令），并明确写下“`-Rollback` 未验证，不作为唯一保险”。这比在赛场上第一次尝试回滚要安全得多。

---

## 6. 比赛前检查表

下面的表把工程判断变成可执行动作。它不是机器人机械安全清单（机械限位、舵机走线、飞轮防护等见[第 4 章](04-机构控制与安全-Intake-Gimbal-Shovel.md)和[第 10 章](10-已知不足风险与下一步.md)），也不是规则手册的替代品；它关注“版本、验证、数据、现场纪律”。

### 6.1 赛前 7 天：冻结一个可验证的版本

| 检查项 | 做到什么程度 / 记录到哪里 |
|---|---|
| 核对规则 | 读当季官方手册和最新 game resources（[README](../README.md) 记录研究情报已到 TU14）；研究文档只作参考，不能替代官方手册 |
| 干净构建 | 在目标电脑上执行 `:TeamCode:assembleDebug`，记录构建时间、JDK/AGP 版本、APK 大小与哈希；失败就不要继续 |
| 版本冻结 | 提交并打标签；把标签、APK 哈希、硬件配置名写入 `STATUS.md`；当天日志写“冻结了什么” |
| 验证回滚 | 用已知旧 APK 做一次回滚演练，确认 OpMode 列表和哈希；若脚本回滚未验证，写下手工命令 |
| 核对硬件配置 | 确认 `gimbalPot`、`led`、飞轮端口、`shooter2` 编码器未接等事项；确认两飞轮反相；不要重新保存配置后丢设备 |
| 核对 OpMode 列表 | 在 DS 里确认当前 APK 的 OpMode 名称；明确哪些只用于测试、哪些允许进比赛 |
| 确定比赛范围 | 把未上机的自动程序（当前 `稳2`/`蠕动`/`路径测试`）排除在正式比赛之外，除非赛前完成验证并另行记录 |
| 检查 Dashboard | 确认比赛中可以关闭 Dashboard；不要在比赛设置里保留自动连接或后台脚本 |
| 更新记录 | `STATUS.md` 写清当前版本、已验证/未验证；`log/` 写当天结果；`tuning.md` 只增加新数据，不删旧数据 |

### 6.2 赛前 1 天：让机器人和版本对齐

| 检查项 | 做到什么程度 / 记录到哪里 |
|---|---|
| 电池与供电 | 满电电池 + 备用电池；记录空载/带载电压；不要使用电压明显异常或鼓包的电池 |
| 固件/软件 | 按队伍流程核对 Control Hub / Expansion Hub / Driver Hub 固件和 RC 应用；以官方工具为准 |
| 连续部署后的状态 | 确认 DS 显示的版本与 `STATUS.md` 一致；不要只看本地 APK 文件时间 |
| `gogogo` 冒烟测试 | 车轮架空/安全条件下 INIT → START，检查底盘、球路、云台、铲子、LED、遥测；确认急停/停止 OpMode 有效 |
| 遥测/调试 | 确认 Dashboard 可在维修区使用、比赛时会关闭；不要在比赛时依赖它；`AutoPath` 目前没有 Dashboard 遥测（[STATUS 第 14 行](../FtcRobotController/reports/STATUS.md#L14)） |
| 自动程序 | 只有在完成上机验证、记录数据并更新 STATUS 之后，才把自动程序列入比赛计划；当前三套自动都没有这个记录 |
| 参数回读 | 确认代码默认值与 `tuning.md` 最后 ✅ 一致；不要依赖 Dashboard 的内存值 |
| 记录 | 当天日志写部署/测试结果；STATUS 更新“机器人上当前程序”和“下一步” |

### 6.3 上场前：只使用已验证的东西

| 检查项 | 做到什么程度 |
|---|---|
| 现场网络 | 只保留 Driver Station 所需连接；按官方要求关闭/禁用 Dashboard；不要在比赛期间打开 Dashboard 或运行 PC 调参脚本 |
| 版本确认 | 确认机器人上仍是冻结版本；比赛前不做未记录的部署 |
| OpMode 选择 | 只选已验证的 OpMode（当前主要是 `gogogo`；自动需额外验证）；不要临场试未上机程序 |
| 电池与急停 | 按队伍流程确认电量、急停/停止方式、手柄连接；机械安全按第 4 章 |
| 记录 | 比赛结束后再补日志/STATUS，不要在场上分心记录；记录结果、故障、是否有临场操作 |

### 6.4 比赛前不要做

- 不要因为“代码看起来没问题”就使用未上机的自动程序。
- 不要在比赛期间使用 Dashboard（官方 Competition Use 页面明确说明）。
- 不要用未经验证的 `-Rollback` 当作唯一保险。
- 不要在使用旧 SSID 默认值的脚本上直接部署而不确认网络。
- 不要把 Dashboard 内存里的参数当作已经固化；重启/重新部署就没了。
- 不要在同一台机器人上并发部署；不要在比赛前同时改代码和参数。
- 不要把 `STATUS.md` 的“计划”或 `shooter-plan.md` 的复选框当作当前状态。

---

## 7. 这套程序厉害在哪

这里的“厉害”不是“没有缺点”，而是它展示了真实项目里难得的工程习惯。每一点都能在文件中找到证据：

1. **状态、历史、数据、计划分层保存，且知道谁优先。** `STATUS.md` 只保留当前状态，日志按日期追加，`tuning.md` 只加行不删行，计划单独放任务与判据；遇到冲突还有明确的优先级（[READING-GUIDE](../READING-GUIDE.md)）。这让“三个月后还能解释参数来源”成为可能，而不是靠某位队员的记忆。
2. **失败、无效数据和“未验证”没有被人为隐藏。** 12-07 的无效喂球组、kP 排序的不确定性、12-16 的“动态/高电压/位置未做”、`fast-deploy` 回滚未验证、发布构建未重跑，都公开写在报告、`tuning.md`、`STATUS.md` 和 README 里。这不仅是诚实，更是让下一轮实验有明确起点。
3. **部署有“先备份、再覆盖”的设计，并且对旧脚本的假备份做过修正。** 12-16 日志先发现了“备份的其实是新 APK”的问题，后来脚本改为优先从机器人拉取当前 APK、记录来源与 SHA256、没有可信备份时默认中止（[fast-deploy.ps1 第 1～12 行](../FtcRobotController/tools/fast-deploy.ps1#L1-L12)）。虽然还没有在线验证，但问题被发现、被记录、被改写，这个过程本身就是工程能力。
4. **验证可以离线回归。** `tools/tuner/selftest.mjs` 用 mock Dashboard、mock HTTP 和 fake adb 覆盖地址解析、配置/状态、心跳、直连/adb 回退等逻辑；这让连接和协议层在机器人不在时也能测试（[selftest.mjs 第 1～10 行](../FtcRobotController/tools/tuner/selftest.mjs#L1-L10)）。
5. **教学资料本身也标注证据与时效。** 第 7 章把 Dashboard 协议标注为“特定版本逆向结论”，其他章节和资料也反复写“研究不是已实现”；本章把每一条关键声明都指向代码、日志或数据。这种“可核查的写法”比单纯给出参数更有长期价值。

---

## 8. 课程主线的解锁关卡

很多初学者会想“先把 Dashboard 学完，再去学控制”，或者“有了视觉就可以自动瞄准一切”。本课程的顺序反过来：

```text
基础 → 前馈/调参 → 自动 → Dashboard/WS → Pedro 进阶 → 视觉
```

为什么这样排：

| 关卡 | 对应章节 | 解锁条件 | 为什么不能跳 |
|---|---|---|---|
| 0. 基础 | 第 1～2 章 | 能解释 OpMode 生命周期、`gogogo` 主循环、Telemetry | 不知道程序怎么运行，后面看到的曲线/参数都是孤立的 |
| 1. 前馈/调参 | 第 5 章 | 能手算 `scale`、前馈、反馈；能说出静态/动态区别 | 第 7 章里 `kS/kV/error/scale` 的意义全来自这里；不懂控制就看不懂数据 |
| 2. 自动 | 第 6 章 | 能读懂 `AutoCreep`/`PathTestAuto`/`AutoPath` 的路径、等待、超时和未验证项 | 自动是“控制 + 定位 + 时序”的组合，先理解再谈优化 |
| 3. Dashboard / WebSocket | 第 7 章 | 能解释 `@Config`、`MultipleTelemetry`、Graph 字段、心跳与写参数边界 | 没有测量工具，自动/控制的“感觉不错”无法变成证据 |
| 4. Pedro 进阶 | 回到第 6 章，读 `pedro/Constants`、AutoTune、Foresight | 有稳定的测量/日志，能分辨定位误差和路径误差 | 第 6 章只需要 Pedro 的最小必要知识；深调 Pedro 需要先会记录、会分析 |
| 5. 视觉 | 第 9 章 | 能解释相机、AprilTag、HIVE 翻转、时间戳和延迟；知道当前没有视觉 | 视觉不是“加个相机就行”，它依赖定位、发射时序和测量系统；放在最后才不容易本末倒置 |

这里说的“控制”指第 5 章的前馈/调参；Dashboard 排在其后，不是为了“先玩工具”，而是因为只有先理解 `kS/kV/scale/error`，你才知道该记录什么、该怀疑什么。视觉排在最后，是因为当前没有相机、没有视觉代码，而且视觉要建立在稳定的定位、发射时序和测量体系上。第 8 章不是技术关卡，而是贯穿所有关卡的规则：**每升一级，都要留下对应的构建、版本、数据和未验证清单**。完整路线见 [LEARN.md 的课程地图](../LEARN.md) 和 [四周路线](../LEARN.md)。

---

## 9. 动手练习

### 练习 1（无机器人）：证据审计

从 [README 的“一眼看懂当前状态”](../README.md) 和 [STATUS 的“一眼看懂”](../FtcRobotController/reports/STATUS.md#L7-L25) 中各选 3 条声明，逐条完成：

- 它是 E0/E1/E2/E3/E4 中的哪一级？
- 它的证据在哪个文件/行/数据？
- 它的条件是什么？缺了什么才能升级？
- 如果它是错的，最可能错在哪里？

最后写成一张表。示例：`PathTestAuto 已装入 12-17 APK、未启动` → E2；证据是 12-17 日志和 STATUS；缺的是启动和路径数据。

### 练习 2（无机器人）：可复现性缺口分析

打开一个 `static-sweep-*.json`，对照 [tuning.md 的生产静态整定表](../FtcRobotController/reports/tuning.md#L129-L147)：

- 哪些字段足以复算拟合？哪些字段只够看汇总、不能重画瞬时曲线？
- 这份 JSON 没有记录什么版本信息？要补哪两个字段才能把结果和源码/APK 对应起来？
- 如果让你把采样窗口改成 1 秒，样本数会怎样影响截距估计？你会怎样记录这个决定？

### 练习 3（无机器人）：为三种场景选部署路径

假设你是值班程序员：

1. 机器人通过 USB 连着，电脑需要继续上网；
2. 电脑连了机器人 Wi-Fi，`adb` 可用，但你只有手机热点，无法切回外网；
3. 电脑连了机器人 Wi-Fi，无线 adb 不稳定，但 8080 网页可访问。

分别选 `deploy.ps1`、`deploy-usb.ps1` 或 `fast-deploy.ps1`，写下完整命令、部署前检查、部署后验证和回滚准备。再回答：

- 哪条路径当前没有在线验证？
- 哪条命令会因为默认 SSID 失败？
- 如果电脑有双网卡，12-17 是怎么处理的？为什么？

### 练习 4（无机器人）：写一张自己的赛前检查表

根据第 6 节，为你的队伍写一张一页纸的检查表。要求：

- 至少包含“构建/版本/OpMode/电池/回滚/记录”六类；
- 每一项都写“怎么验证”和“记录到哪里”；
- 明确写出本队当前哪些程序/参数未验证；
- 如果某个检查没过，写清“谁来决定是否继续”。

### 练习 5（可选，有构建环境）：做一次干净构建

在目标电脑上执行 `:TeamCode:assembleDebug`，记录：

- 构建是否成功？耗时？APK 大小和哈希？
- 与 README/STATUS 记录的 12-17 构建相比，有没有差异？
- 如果失败，问题在 JDK、Android SDK、依赖下载还是代码？把排查过程写进日志。

不要在没有记录的情况下直接部署这个新 APK。

---

## 10. 本章验收/自测

1. 如果 `shooter-plan.md` 说“`fast-deploy` 备份的是新 APK，无法回滚”，而 `STATUS.md` 说“已改写但未在线验证”，你该相信哪个？为什么？请指出三个文件各自的角色。
2. 给以下条目定 E 级并说明理由：`AutoPath`、`PathTestAuto`、生产飞轮静态整定、生产飞轮动态喂球、视觉研究、发布前未重跑的构建。
3. `deploy.ps1` 的默认 SSID 问题是什么？双网卡为什么会加剧误判？使用前怎样规避？
4. 为什么说“当前版本不能只靠 Git 追溯”？请引用 STATUS 的 Git 状态、公开快照与离线副本的情况，并给出比赛前的补救措施。
5. `fast-deploy.ps1 -Rollback` 的信任检查在防什么？通过检查是否就代表回滚一定成功？还需要怎样验证？
6. 为什么“公开写未验证”是专业性的一部分？请用本仓库的一个具体例子说明它如何防止读者误用。

---

## 11. 如何阅读这个仓库：五层地图

把仓库按“你带着什么问题来读”分成五层。它和 [LEARN.md](../LEARN.md) 的分类一致，但这里补充了“读法”和“陷阱”。

| 层 | 主要文件 | 回答的问题 | 怎么用 | 陷阱 |
|---|---|---|---|---|
| **导航层**（先看） | [README.md](../README.md)、[READING-GUIDE.md](../READING-GUIDE.md)、[LEARN.md](../LEARN.md) | 这个项目是什么？我现在该看什么？ | 先看状态，再按角色/目标挑路径 | 导航页的日期也会过期，状态以 STATUS 为准 |
| **学习层** | [LEARN.md](../LEARN.md)、`learn/` | 从零到中级，应该按什么顺序理解代码？ | 按章节顺序做练习；第 7、8 章配合第 5、6 章 | 课程里的简化解释不能替代官方文档和源码 |
| **参考层** | [技术档案](../docs/技术档案.md)、[FtcRobotController/README.md](../FtcRobotController/README.md)、[robot-config](../robot-config/README.md)、[工具与软件环境](../docs/工具与软件环境.md) | 某个硬件/端口/类/工具在哪里？怎么用？ | 当工具书查；写代码前核对接口和环境 | 技术档案写“现在是什么”，版本日期要看；工具环境是 11 月调研，部分工具后来改变 |
| **工程记录层** | [STATUS](../FtcRobotController/reports/STATUS.md)、[tuning](../FtcRobotController/reports/tuning.md)、[log/](../FtcRobotController/reports/log)、[shooter-plan](../FtcRobotController/reports/shooter-plan.md)、[archive/](../archive/README.md)、`tools/tuner/data/` | 我们实际做了什么？数据是什么？现在到哪一步？ | 先 STATUS，再按日期回查日志；参数看 tuning；任务看 plan；历史看 archive | **plan 不是现状**；旧日志/旧快照会过期；`tuning.md` 的“最后 ✅”必须和代码核对 |
| **研究层** | [research/](../research/README.md) | 外部世界怎么做？规则/方案/路线是什么？ | 作为设计参考和背景；按 README 的阅读路径进入 | 研究不是本队已实现；外部参数要重测；规则需按当季官方手册核对 |
| **延伸层** | [creative/](../creative/00_START_HERE.md)、[team/](../team/CNSHQ3/README.md)、[index.html](../index.html) | 宣传、其他队伍资料、网页入口 | 按兴趣看，不影响编程主线 | 不把创意或队伍情报当作技术证据 |

### 11.1 按任务找入口

| 你想…… | 先看 | 再看 |
|---|---|---|
| 知道“现在能不能上场” | [README 状态表](../README.md) | [STATUS](../FtcRobotController/reports/STATUS.md)、[第 10 章](10-已知不足风险与下一步.md) |
| 复现一组数据 | [tuning.md](../FtcRobotController/reports/tuning.md) 的对应行 | 当天的 `log/`、数据文件、工具源码 |
| 理解一个类的细节 | 第 5～7 章的相关章节 | `TeamCode/` 源码、[技术档案](../docs/技术档案.md)、[代码说明](../FtcRobotController/README.md) |
| 看部署/回滚 | 本章第 4、5 节 | `tools/*.ps1`、README、STATUS、日志 |
| 了解外部方案 | [research/README.md](../research/README.md) | 研究总报告、专项 README、外部官方文档 |
| 准备比赛 | 本章第 6 节 | [README](../README.md) 的未验证清单、[STATUS](../FtcRobotController/reports/STATUS.md) 的下一步 |
| 快速了解全项目 | [READING-GUIDE](../READING-GUIDE.md) 的“只有 5 分钟” | 第 1 章 / 第 2 章 |

### 11.2 五条阅读纪律

1. **先看日期，再看结论。** 12-17 的代码状态、12-20 的文档整理、12-07 的历史报告，不是同一时间线。
2. **先看当前事实，再看历史。** `STATUS`/`tuning`/最近日志 → 代码 → 历史快照 → 外部研究（[READING-GUIDE](../READING-GUIDE.md)）。
3. **计划不等于状态。** `shooter-plan.md` 的复选框、旧协作约定的承诺、报告里的“应该”都可能滞后；要回查代码/日志。
4. **研究不等于实现。** 研究里的视觉、AprilTag、其他队伍参数是参考；当前项目没有相机、没有视觉代码（[README](../README.md)）。
5. **把“未验证”当作信息，不是骂点。** 它告诉你该补什么实验；真正危险的是没有标注的假设。

如果你想用最短时间建立正确预期，记住：

> **代码能编译、能部署；飞轮静态整定完成；自动、动态喂球、视觉仍未验证或尚未开始。**（[LEARN.md](../LEARN.md)）

---

## 12. 延伸阅读

### 仓库内

- [第 7 章 调试与数据](07-调试与数据-FTC-Dashboard与PC自动整定.md)：数据如何产生、如何落盘；理解本章的“证据”从哪来。
- [第 10 章 已知不足、风险与下一步](10-已知不足风险与下一步.md)：完整的风险总表、优先级和下一步。
- [README.md](../README.md)：项目总览、当前状态、发布范围与许可证；特别是“还没有验证的事”（[原文](../README.md)）。
- [STATUS.md](../FtcRobotController/reports/STATUS.md)、[tuning.md](../FtcRobotController/reports/tuning.md)、[shooter-plan.md](../FtcRobotController/reports/shooter-plan.md)。
- [2026-12-16 日志](../FtcRobotController/reports/log/2026-12-16.md)、[2026-12-17 日志](../FtcRobotController/reports/log/2026-12-17.md)、[2026-12-07 日志](../FtcRobotController/reports/log/2026-12-07.md)。
- [docs/技术档案.md](../docs/技术档案.md) 的工具链与验证状态；[docs/开源说明.md](../docs/开源说明.md) 的发布范围与隐私；[docs/文件对照与来源.md](../docs/文件对照与来源.md) 的名字/路径对照。
- [reading-guide](../READING-GUIDE.md)、[LEARN.md](../LEARN.md)。
- [archive/README.md](../archive/README.md) 与 [docs/history/CLAUDE-旧协作约定.md](../docs/history/CLAUDE-旧协作约定.md)：历史约定与旧代码；注意文件开头的“历史”声明。
- 三条部署脚本：[deploy.ps1](../FtcRobotController/tools/deploy.ps1)、[deploy-usb.ps1](../FtcRobotController/tools/deploy-usb.ps1)、[fast-deploy.ps1](../FtcRobotController/tools/fast-deploy.ps1)、[fast-deploy.mjs](../FtcRobotController/tools/fast-deploy.mjs)。

### 外部资料

- [FIRST 编程资源入口](https://www.firstinspires.org/resources/library/ftc/programming-resources)
- [FTC Docs：创建并运行 OpMode（Android Studio）](https://ftc-docs.firstinspires.org/en/latest/programming_resources/tutorial_specific/android_studio/creating_op_modes/Creating-and-Running-an-Op-Mode-%28Android-Studio%29.html)
- [FIRST 官方 game resources（规则、TU 更新、场地资料）](https://ftc-resources.firstinspires.org/ftc/game)
- [FTC Dashboard Competition Use](https://acmerobotics.github.io/ftc-dashboard/competition.html)：比赛期间不要使用 Dashboard；维修区注意带宽。正式比赛前以当季官方手册为准。
- [Pedro Pathing 文档](https://pedropathing.com/)：第 6 章延伸；本书不把研究/教程当作本队已验证功能的证据。

> 下一章：[第 9 章 视觉与移动自瞄：研究到接入](09-视觉与移动自瞄-研究到接入.md)。上一章：[第 7 章 调试与数据](07-调试与数据-FTC-Dashboard与PC自动整定.md)。
