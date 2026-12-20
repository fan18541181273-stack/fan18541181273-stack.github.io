# 06 · FTC 专业设计思维与工程流程（BIOBUZZ 2026-27 · 面向 20106）

> 版本：v1.0 · 2026-12-03
> 作者：W5 子智能体（w5-design）
> 上游必读：`00_深度思考与重写提示词.md`（§3 的 12 条心智模型是本报告骨架）、`01_证据基线.md`
> 写作用域：仅本文件。可复用：`research/FTC-编程研究总报告.md` §7–§9、`research/_notes/oa-cd.md`、`research/daily/2026-12-02.md`、`FtcRobotController/reports/STATUS.md`、`data/onshape/*`、`data/cd/525608/`、`data/teams_all.json`
> 证据标注：**✅ 官方/一手数据**（FIRST 手册、FTC Events、官方 Docs、RECF 评审资源）· **🟡 社区实测/公开 build log**（Chief Delphi、GM0、社区 wiki）· **⚪ 本报告推断**（写明推断依据）

---

## 一句话结论

**FTC 的"专业"不体现在机构有多炫，而体现在一条可重复的决策链：先用官方得分表和数据把"要拿多少分"算死（BIOBUZZ 每 TIP 20 分，中国区 24 队赛事的 4 号种子线 ≈ 场均 RP 4.6、场均得分 171、场均 7.2 个 TIP），再用需求→规格→原型→CAD→DFM→测试的闸门把机构做出来，最后用赛季节奏、评审材料和复盘把结果稳定重复。** 12527/16095 的 126/119 OPR 与 Overture 的 206 分都是这条链的产物，不是"黑科技"；20106 当前最大的差距在**流程与数据**（设计评审、规格表、冻结、复盘全缺），而不在硬件方向。

## 目录

- §0 怎么用这份文档（读者路径 / 术语 / 12 条心智模型索引）
- §1 专业选手如何思考：12 条心智模型的证据版（含 3 条反直觉结论）
- §2 官方工程流程：FIRST EDP、评审材料、晋级积分
- §3 得分与策略分析：BIOBUZZ 算分模板、种子线、auto 目标分、对手分析示例、联盟选择
- §4 机械设计流程：8 个阶段（输入/输出/负责人/验收/常见失败）+ 决策树 + 改造现车裁剪版
- §5 赛季节奏：kickoff→首赛→迭代→国赛/世锦赛；评审、冻结、备件、版本管理
- §6 奖项视角：Design/Inspire/Think/Connect/Control/Innovate 如何反向塑造设计流程
- §7 对 20106 的诊断（6 维评分卡）与 3 个流程类改进杠杆
- §8 可执行模板：设计评审 checklist、决策记录、风险登记表、赛前 2 周/1 周/1 天检查表
- §9 未解问题与下一步
- 附录 A 证据清单（官方 / 社区 / 本工作区）· 附录 B 心智模型覆盖索引

---

## 0. 怎么用这份文档

**三种读法：**

| 读者 | 读哪里 | 拿去干什么 |
|---|---|---|
| 教练/队长 | §1 → §5 → §7 → §8 | 定赛季节奏、开设计评审、贴检查表 |
| 机械负责人 | §3.1–3.5 → §4 → §6.2 | 把"要拿多少分"翻译成机构规格，按闸门推进 |
| 程序/运营负责人 | §3.6–3.8 → §5.6 → §6.3 | 做对手分析、策略卡、复盘与评审材料 |

**12 条心智模型编号**（源自 `00_深度思考与重写提示词.md` §3，全文用 `[M1]`–`[M12]` 引用）：

| ID | 心智模型 | ID | 心智模型 |
|---|---|---|---|
| M1 | 以终为始，先算分再画图 | M7 | 测试驱动，参数实测 |
| M2 | 策略先于机构，先定角色 | M8 | 风险管理与单点故障 |
| M3 | 流水线思维，找瓶颈工位 | M9 | 模块化与接口标准 |
| M4 | 每个机构都是四维权衡 | M10 | 数据驱动复盘 |
| M5 | 可制造性优先（DFM） | M11 | 开源与文档是竞争力 |
| M6 | 先原型后 CAD，参数化再固化 | M12 | 尊重规则与安全 |

**术语口径**：TIP = 把球射入朝上的 CELL 使 HIVE 翻转（20 分/次）；RP = Ranking Point（资格赛排名点）；OPR = 个人进攻贡献估计；NP = Non-Penalty（去罚分得分，FTC 官方统计口径，社区明确 NP = Non-Penalty）；Avg Match = 官方 Ranking 页的场均得分。

---

## 1. 专业选手如何思考：12 条心智模型的证据版

### 1.1 总表：模型 → 证据 → 反例/边界 → 20106 动作

| # | 心智模型 | 正例证据（可核） | 反例 / 边界 | 20106 现在该做的动作 |
|---|---|---|---|---|
| M1 | 以终为始，先算分再画图 | BIOBUZZ 每 TIP 20 分；官方榜单同时给 Avg Match / Avg Tips / Auto Points（✅ [FTC Events 杭州#1 排名](https://ftc-events.firstinspires.org/2026/CNHAQ1/rankings)）；12527 在杭州#1 场均 184.17 分、7.83 TIP（✅ 同上）| 只会"多做机构"不看分：DECODE 遗留机构在 BIOBUZZ 未必加分（⚪）| 先写"目标场均 170 分 = 7 TIP + 16 movement + endgame"，再反推射速/供球/对位 |
| M2 | 策略先于机构 | 12527/16095 公开的**分阶段策略**：资格赛先做 Pollen-only 的可靠机器人，国赛再上大小球分拣（🟡 [CD 525608 #2](https://www.chiefdelphi.com/t/ftc-12527-16095-build-thread-2027-biobuzz/525608)）；14343 先辩论 pollen-only / both / nectar 优先级再定机构（🟡 [CD 524080 #5](https://www.chiefdelphi.com/t/ftc-14343-escape-velocity-biobuzz-build-thread/524080)）| 角色错位：把"辅助/防守"车当主得分车造（⚪）| 先写一页"角色卡"：主得分 + 保 SWARM + auto 2 TIP，机构只服务这三件事 |
| M3 | 流水线思维，瓶颈常在供球/对位 | 14343 实测"8 pollen 引发 TIP 需 4.76 s，2n5p 只需 2.78 s"（🟡 CD 524080 #12）→ 瓶颈是 HIVE 翻转时间，不是射速；压缩过大导致球速掉、LUT 整体下修 400 rpm（🟡 `research/_notes/oa-cd.md` 第 3 条）| 只优化 shooter 忽略 transfer：飞轮掉速就关 transfer 造成"球莫名打太短"（🟡 oa-cd 第 2 条）| 把机器人当三段产线（吸→送→射）画出来，标出每段的理论 cycle time 与实测值 |
| M4 | 机构是四维权衡（成功率×速度×体积/重量×可维护性） | GM0 社区手册用整章讲 trade-off（🟡 社区权威 [GM0 Design Tradeoffs](https://gm0.org/en/latest/docs/common-mechanisms/design-tradeoffs.html)）；16095 新一代把"升降 intake + 齿轮直驱 + 舵机云台 + 低矮飞轮"一起改，就是因为体积/高度互相约束（🟡 CD 525608 #6）| 只追求单项极限：飞轮转速拉满→恢复变慢、耗电、结构形变（⚪）| 每个机构选型必须交"四维打分表"，禁止口头决定 |
| M5 | DFM 优先：标准件 + 平板 + 打印 | KILLER QUEEN 原生 CAD 的 BOM：67 行/202 件，其中 20 行带 goBILDA 料号、16 行标了材料密度（✅ 一手数据 `data/onshape/testrobot/bom.csv`）；16095 BOM 115 行/230 件、12527 52 行/84 件（✅ 一手数据）| 公开 CAD 不等于可生产：16095/12527 两份"导入型"文档 BOM 里几乎**没有料号/材质**（16095 仅 1 条 partNumber），社区拿到也无法复现（✅ 数据 + ⚪ 推断）| 设计第一版就定"标准件优先 + 激光平板 + 3D 打印"，并把料号/材质写进 BOM |
| M6 | 先原型后 CAD，参数化再固化 | 14343 明确"CAD/下单 deadline 9/25 推迟到 9/27，为了多测一天 shooter"（🟡 CD 524080 #8）；Overture 走 Krayon CAD（概念）→ master sketch（总布置）→ 详细 CAD → 制造（🟡 [CD 524046](https://www.chiefdelphi.com/t/overture-23619-ftc-build-blog-2026-2027-open-alliance/524046)）| 先画完再验证：14343 承认"CAD 进度慢不是没时间，是架构没共识"（🟡 CD 524080 #8）| 关键机构先做单自由度台架（纸板/打印/铝型材），通过验收指标才进整机 CAD |
| M7 | 测试驱动，参数必须实测 | 14343 用 24/43 发实测得出 backspin 弹框率 **44.18%**，据此加 counterroller（🟡 CD 524080 #12）；Overture 赛后用 206 分与 5-1 验证方案（🟡 CD 524046 #7）| 抄别人的参数：压缩过大直接掉 400 rpm（🟡 oa-cd 第 3 条）| 飞轮 kF、恢复时间、压缩量、云台行程全部实测填表；`reports/tuning.md` 不许留空 |
| M8 | 风险管理：单点故障 | Overture 唯一故障是**云台线缆出框未过检录**，现场用六角轴 + 扎带 + 热熔胶救回（🟡 CD 524046 #7）；14343 云台在 teleop 掉过两次、hood 完全失效、shooter 每发形变（🟡 oa-cd 第 5 条）| 把"能过检录"当默认：检录不过 = 0 分 | 建风险登记表（§8.3），赛前逐项签核；线缆、限位、备用件是设计输入 |
| M9 | 模块化与接口标准化 | 16095 文档 100 个子装配、12527 按"顶板/挡板/铲子/内侧板"模块命名（✅ `data/onshape/*/elements.json`、`bom.csv` 一手数据）；KILLER QUEEN 40 个 Part Studio / 24 个子装配（✅ `01_证据基线.md` §3）| 模块边界不清 → 两人同时改一个装配，冲突（⚪）| 先冻结机械/电气/软件三张接口表，再并行开发 |
| M10 | 数据驱动复盘 | 官方 Ranking 页直接给 RP/Avg Match/Avg Tips/Auto Points；16095 在杭州#1 **场均得分 185.17（全场第一）却只排第 7**（3-3 战绩、RP 4.17）（✅ [CNHAQ1 排名](https://ftc-events.firstinspires.org/2026/CNHAQ1/rankings)）→ 排名看 RP 稳定性，不是看上限 | 只看 OPR 会被赛程运气误导（见 §1.2）| 每场赛后 48 h 出"RP/得分/失误类型"三栏复盘，决定下一版 |
| M11 | 开源与文档是竞争力 | 12527/16095 的 thread 公开 CAD/代码/失败记录，同期获得社区影响力与 Connect/Design 奖项（相关非因果，见 §6.3；🟡 CD 525608 #4/#5/#9/#19）；14343 明确"不做 Open Alliance 是怕文档倦怠"（🟡 CD 524080 #1）→ 开源是选择不是教条 | 只发 reveal 视频不发过程 = 信息量为零（⚪）| 每周发一条"过程记录"（失败也发），评审材料从记录自动长出来 |
| M12 | 规则与安全是设计输入 | BIOBUZZ possessions 上限、尺寸约束、G411 不许囤球（🟡 CD 524080 #12 讨论）；检录失败的现场案例（Overture，🟡） | 把规则当"最后再查"（⚪）| 规格表第一页就写死尺寸/重量/电机/舵机/possessions 上限，设计评审逐条核 |

### 1.2 三条"反直觉"结论（用官方数据说话）

**① 得分最高的队不一定种子最高。** 杭州#1 官方排名：16095 场均 **185.17**（该赛事第一），RP 4.17，排 **第 7**；12527 场均 184.17，RP 4.67，排 **第 4**（✅ [CNHAQ1 排名](https://ftc-events.firstinspires.org/2026/CNHAQ1/rankings)）。差别不在得分，而在 6 场资格赛的**胜负与 RP 兑现**。→ 对 20106 的含义：**稳定性（每场必拿 SWARM、必能 auto）比峰值更重要**。

**② 生涯强度模型会骗人。** 按生涯奖项/指数排出来的 S 级队 EFZ 27501，2026 上海#2 场均 129.33、RP 3.00、排第 18，OPR 30.4；而它 2025 峰值 OPR 是 200.2（✅ [CNSHQ2 排名](https://ftc-events.firstinspires.org/2026/CNSHQ2/rankings) + `data/teams_all.json`）。→ 情报口径必须"**本季最近两场 > 上季 > 生涯**"，否则赛前判断会错。

**③ 126 OPR 的差距大概率不在机构。** 两支队的机构是"可升降 intake / 直驱底盘 / 舵机云台 / 低矮飞轮"，社区队伍也在做同类（🟡 CD 525608 #6、#11）；而 12-01 有队伍追问"我们也用裸电机直驱飞轮，为什么达不到"（🟡 CD 525608 #11）。⚪ 推断：差距更多在**送球时序、转速恢复、命中率**——即流程与调参的确定性。这与 `research/daily/2026-12-02.md` 第 5 条的判断一致。

### 1.3 把 126 OPR 拆成"机械送的分"与"程序送的分"（回答 Q2 的接口）

BIOBUZZ 的单场得分可近似写成：

```
Score ≈ 20 × TIP数 + 8~16（双方 LEAVE3 + PARK5） + 2 × CELL余球数 + endgame（FLOWER 2/球、最底 NECTAR 5、GARDEN 1/球）
```

用官方数据校验：杭州#1 的 12527 场均 184.17、7.83 TIP → `7.83×20 = 156.6`，剩余 ~28 分由 movement、CELL 余球、endgame 构成；19666 在上海#2 场均 239.00、10.33 TIP → 约 206.6 + 32（✅ 官方排名数据，算术为本报告推算 ⚪）。

**结论（⚪，依据上述口径）**：一场 180+ 分的比赛里，**约 80–90% 的分集中在"20 分/TIP × TIP 数"**。机械侧决定的是 TIP 的**上限与可靠性**（射速、供球不卡、对位时间、HIVE 翻转等待），程序侧决定**命中与选择**（自瞄、到速锁存、cluster 选择）。因此：

- 机械验收指标必须写成"**每 10 秒可提供的有效 TIP 数**"，而不是"飞轮多少 RPM"；
- 程序验收指标必须写成"**到速后 N ms 内可开火、连续 N 发不掉出容差**"；
- 两者在 §4 的 S2 规格表里合成一张表，谁也不能单独改。

---

## 2. 官方工程流程：FIRST 的 EDP、评审材料与晋级积分

### 2.1 FIRST 官方的工程设计流程（EDP）：六阶段 + 本任务的产出物

FIRST/FTC 官方手册在解释工程笔记本/作品集时，对"工程设计过程"的经典表述是六个阶段（✅ 官方手册用语，条款号随赛季变化；历史版本见 [FTC 手册归档](https://ftc-resources.firstinspires.org/ftc/archive/2027/game/manual)）：

```
problem definition（定义问题） → concept design（概念设计） → system-level design（系统级设计）
→ detailed design（详细设计） → test and verification（测试与验证） → production（生产/制造）
```

社区权威手册 GM0 把它落成可操作 7 步（🟡 [GM0 Engineering Design Process](https://gm0.org/en/latest/docs/design-skills/engineering-design-process.html)）：定义问题 → 明确需求 → 头脑风暴/CAD 设计 → 原型实验 → 测试 → 分析结果并迭代 → 最终实现；并强调**一次只改一个变量**。

官方评审资源里也明确要求"展示对工程过程的理解"：RECF 的《Engineering Notebook Rubric》第一条 criterion 就是 **ENGINEERING DESIGN PROCESS**，并细分 **IDENTIFY THE PROBLEM / DESIGN GOAL(S)**（✅ [RECF 评审资源索引](https://kb.roboticseducation.org/hc/en-us/articles/33153476484375-Robotics-Guide-to-Judging-Official-Judging-Resources)；✅ [Engineering Notebook Rubric](https://kb.roboticseducation.org/hc/en-us/articles/4461349729047-Robotics-Judging-Resource-Engineering-Notebook-Rubric)）。

**官方阶段 → 本文件流程 → 产出物映射：**

| 官方 EDP 阶段 | 本文 §4 阶段 | 必须留下的产出物（否则评审无话可说） |
|---|---|---|
| Problem definition | S0 规则与得分需求 | 一页《规则约束表》+《目标分模型》 |
| Concept design | S1 机构选型 | 3 个概念草图 + 四维打分矩阵 |
| System-level design | S2 规格表、S3 总布置 | 一页规格表 + master sketch（整机包络） |
| Detailed design | S5 详细 CAD | 原生 CAD + BOM（料号/材质）+ 接口表 |
| Test and verification | S4 原型、S8 测试 | 测试记录表（含失败数据）、验收签字 |
| Production | S6 DFM、S7 装配 | 制造文件（DXF/STL）+ 装配顺序 + 检录自查 |

### 2.2 2026-27 赛季的评审材料：Engineering Portfolio

2026-27 BIOBUZZ 的官方评审材料以 **Engineering Portfolio（工程作品集）** 为主：官方手册 §6 正文多处要求 "Team must submit a PORTFOLIO"（✅ 官方手册片段，见 [FTC 手册](https://ftc-resources.firstinspires.org/ftc/game/manual) 与 [RECF 评审资源](https://kb.roboticseducation.org/hc/en-us/articles/5037487637655-Robotics-Judging-Resource-Award-Descriptions-Signs-for-Judges-Room)）。🟡 社区整理另称"作品集只计入 2026-01-01 之后的进展"，此条未在官方页面核到，**待官方手册/中国区通知复核**（⚪）。🟡 社区（日文 wiki，口径为 BIOBUZZ TU02）整理的格式要求：封面 1 页 + 正文**最多 15 页**、A4 或 Letter、电子版 <15 MB（[FTC Japan Wiki 奖项页](https://wiki.ftc.sakura-tempesta.or.jp/books/013d4/page/2723d)）——**赛前必须以官方中文/英文手册 + 中国区组委会通知复核**。

> 注：RECF 2026 年评审资源里同时保留了 "Engineering Notebook Rubric" 与 "Engineering Portfolio" 两个词，说明这是过渡期用语。本报告建议 20106 **按"作品集"组织**（一页一主题、可截取），底层仍用"笔记本式"逐日记录，二者不冲突。

**可直接下载/打印的官方评审工具（✅ 均来自 RECF 官方资源索引）：**

| 资源 | 用途 |
|---|---|
| [Judged Award Descriptions & Criteria](https://kb.roboticseducation.org/hc/en-us/articles/5037487637655-Robotics-Judging-Resource-Award-Descriptions-Signs-for-Judges-Room) | 打印贴在评审室墙上——**把它当设计 checklist 反过来用** |
| [Engineering Notebook Rubric](https://kb.roboticseducation.org/hc/en-us/articles/4461349729047-Robotics-Judging-Resource-Engineering-Notebook-Rubric) | 自评作品集逐项打分 |
| [Single-Page Outline of the Judging Process](https://kb.roboticseducation.org/hc/en-us/articles/17319299845143-Robotics-Judging-Resource-Single-Page-Outline-of-the-Judging-Process) | 评审流程与"简单工程设计过程"的官方单页 |
| [Coach/Student Guide to the Notebook Rubric](https://kb.roboticseducation.org/hc/en-us/articles/43195948925719-RECF-Robotics-Judging-Resource-Coach-Student-Guide-to-the-Engineering-Notebook-Rubric) | 学生可读的评分标准解释 |
| 官方 [Judging Process Guide](https://ftc-resources.firstinspires.org/ftc/archive/2027/event/judging-guide) 与 [Question Bank](https://ftc-resources.firstinspires.org/ftc/archive/2027/event/question-bank) | 评委怎么问、会问什么（提前准备答案） |

### 2.3 晋级（Advancement）也是设计流程的输入

FTC 晋级不是"打进前几名"这么简单，而是 **Advancement Points 总和**排序，取该赛事名额（✅ 官方手册 §4；🟡 明细口径见日文 wiki TU02 整理）：

| 项目 | 分值 | 备注 |
|---|---|---|
| Qualification 排名 | 2–16 | 按参赛队数与名次的正态型公式 Q(R,N) |
| Alliance Lead（队长） | `21 − 联盟号` | 1 号种子 = 20 |
| 被选入联盟 | `21 − 被选顺序` | — |
| Playoff Winner / Finalist / 3rd / 4th | 40 / 20 / 10 / 5 | — |
| **Inspire Award 1/2/3** | **60 / 30 / 15** | ⚠️ 比 Playoff Winner（40）还高 |
| 其他 Judged Award 1/2/3 | 12 / 6 / 3 | Think/Connect/Reach/Sustain/Innovate/Control/Design 等 |

**三条对中国区队伍的直接含义（⚪ 推断，依据上表）：**

1. **Inspire 60 分 > 夺冠 40 分**：对 20106 这种"科技高中 + 有奖项传统"的队伍，**评审线是和竞赛线同等权重的第二条产品线**，不能等赛前两周才补作品集；
2. 同分 tie-break **先比 Judged Award 分**（🟡 日文 wiki），意味着"作品集做得厚实"在关键名次上直接决定晋级；
3. 中国区路径 = 分站资格赛（CNSHQ1/CNHAQ1/CNSHQ2/CNHAQ2/CNCHQ2…）→ 中国区总决赛（CNCMP）→ FIRST Championship / Premier Events；世锦赛名额与赛区注册队数挂钩、**没有固定"多少分就进"的分数线**（🟡 日文 wiki；中国区名额以组委会通知为准 ⚪）。

### 2.4 别把 FRC 的 build season 直接搬到 FTC 中国区

FRC 是"6 周造车 + 一次区域赛"；FTC 中国区是**长赛季、多分站、靠积分晋级**：2026 赛季中国区约 **11 场赛事 / 166 支注册队**（🟡 `CNSHQ3_队伍资料.md`）。这意味着：

- **首赛不是终点，是第一次公开测试**：12527/16095 的策略就是"资格赛先 Pollen-only，国赛再上双球"（🟡 CD 525608 #2）；
- **迭代节奏必须与赛历对齐**（见 §5.1），每次分站之间只有 2–4 周改机窗口；
- **"以赛代练"**：把每场分站当成一次带评分的整机测试，赛前冻结、赛后 48 h 复盘。

---

## 3. 得分与策略分析：BIOBUZZ 算分模板

### 3.1 单场算分模板（把手册变成一行公式）

**输入（来自官方手册 §10 得分表；✅ 权威口径：[手册第 10 节](https://ftc-resources.firstinspires.org/ftc/archive/2027/game/manual-10)，🟡 速查表交叉核对：[QuickManual](https://asteria32334.github.io/quick-manual/kurallar-puanlama.html)）：**

| 成就 | AUTO | TELEOP | 备注 |
|---|---:|---:|---|
| LEAVE | 3 | — | 离开起始墙 |
| PARK | 5 | 5 | 进入 LOADING ZONE |
| HIVE TIP | 20 | 20 | 最大单项 |
| CELL 余球 | — | 2/个 | 赛后结算 |
| 最底 NECTAR | — | 5 | 每 FLOWER |
| FLOWER 中的球 | — | 2/个 | **最后 1 分钟**才计入 |
| GARDEN 中的球 | — | 1/个 | — |

**模板（复制到一张表里，每场填一次）：**

```
目标场均分 = 20 × TIP目标 + movement(8~16) + 2 × 余球目标 + endgame目标
反推射速  = TIP目标 ÷ 可用于射击的时间
可用于射击的时间 = 150 s − 吸球/对位时间 − HIVE 翻转等待 − 复位时间
例：目标 7 TIP、每 TIP 平均 18 s 周期（含对位）→ 需要 126 s 有效射击窗口 → 供球/对位必须 ≤ 24 s
```

**RP 模板（每场最多 6 分）：**

| RP | 条件 | 20106 可控制性 |
|---|---|---|
| 胜 / 平 | 3 / 1 | 部分可控（对手强度、队友） |
| SWARM | 联盟 movement 合计 ≥16（双方 LEAVE+PARK 都拿到：3+3+5+5=16）（🟡 14343 原话 "requires 16 movement-based points"；🟡 `01_证据基线.md`） | **高度可控**：只要 20106 和队友都 leave+park |
| POLLINATOR | 4 TIP = 1 RP；7 TIP = 2 RP（区域赛阈值；FIRST Championship TBA）（✅ [TU10](https://ftc-resources.firstinspires.org/ftc/game/tu-10)；🟡 速查表） | 可控：TIP 数上 7 就多 1 分 |

### 3.2 先把官方数据口径搞对（否则算分算错）

| 指标 | 定义 | 陷阱 |
|---|---|---|
| **OPR** | 用线性回归估计"某队对联盟得分的贡献" | 跨赛季不可比；强队友会拉高；只看 OPR 会忽略 RP |
| **NP / Avg NP** | Non-Penalty：去罚分的场均得分 | 与"含罚分"的比分不同，复盘要统一口径（🟡 [FTC Bonfire 统计说明](https://ftc.ignitepathways.org/public/teams/5070?season=2025) 明确 NP=Non-Penalty） |
| **Avg Match** | 官方 Ranking 页场均得分 | 受队友/赛程影响，**排名不看它** |
| **Avg Tips / Auto Points** | 官方 Ranking 页场均 TIP 数 / 自动阶段得分 | 这是"机械+自动"最直接的两把尺子，赛前情报优先看这两个 |
| **RP** | 资格赛排名点 | 种子位由 RP 决定（§1.2 已证） |

> 注意：12527/16095 的 "126.02 / 119.03 OPR" 来自队伍自己的发帖（🟡 CD 525608 #7/#9、`research/daily/2026-12-02.md`），**FTC Events 官方排名页只给 RP/Avg Match/Avg Tips/Auto Points，不直接给 OPR**——引用时必须标 🟡，不要写成官方数字。

### 3.3 中国区 2026 赛事的"种子线"（本报告从官方数据算出）

取 4 场有代表性的中国区 2026 资格赛，读取官方 Ranking 页的第 1/4/8 名数据并求均值（✅ 原始数据：[上海#1](https://ftc-events.firstinspires.org/2026/CNSHQ1/rankings)、[上海#2](https://ftc-events.firstinspires.org/2026/CNSHQ2/rankings)、[杭州#1](https://ftc-events.firstinspires.org/2026/CNHAQ1/rankings)、[杭州#2](https://ftc-events.firstinspires.org/2026/CNHAQ2/rankings)）：

| 名次 | 平均 RP | 场均得分 | 场均 TIP | 场均 Auto 分 |
|---|---:|---:|---:|---:|
| 第 1 名 | **5.58** | **192.6** | **8.12** | 46.5 |
| 第 4 名（通常=第 4 联盟队长） | **4.62** | **171.6** | **7.17** | 46.0 |
| 第 8 名 | 3.83 | 142.0 | 5.83 | 35.2 |

**这张表就是 20106 的"种子线"：** 想进前 4 → 6 场资格赛拿 **≥27–28 RP**、场均 **≈170 分**、场均 **≈7 个 TIP**、auto **≈46 分**（约等于 2 个 auto TIP + LEAVE）。

### 3.4 RP 预算：27–28 RP 怎么凑出来

6 场资格赛满分 36 RP（每场 3 胜 + 1 SWARM + 2 POLLINATOR）。把种子线拆成可执行组合（⚪ 算术，规则依据 §3.1）：

| 组合 | 胜 | SWARM | POLLINATOR | 合计 RP | 场均 RP | 评价 |
|---|---:|---:|---:|---:|---:|---|
| A | 5W1L（15） | 6/6（6） | 2 分 ×3 场 + 1 分 ×1 场（7） | **28** | 4.67 | 最现实：5 胜 + 5 场打到 7 TIP |
| B | 4W2L（12） | 6/6（6） | 2 分 ×5 场（10） | **28** | 4.67 | 输 2 场但 TIP 打得满，靠 POLLINATOR 补 |
| C | 6W（18） | 6/6（6） | 1 分 ×3 场（3） | 27 | 4.50 | 全胜但 TIP 不稳也能进前 4 |
| D | 3W3L（9） | 6/6（6） | 2 分 ×6 场（12） | 27 | 4.50 | 危险：必须 6 场都 ≥7 TIP |

**可执行结论：** ① **SWARM 是"白送分"**，任何一场丢 SWARM 都要用一场额外胜利去补；② POLLINATOR 的边际收益在"从 6 TIP 提到 7 TIP"这一刻最大（多 1 RP）；③ 因此机械/程序的第一优先级是"**稳定的 7 TIP**"，不是"偶发的 9 TIP"。

### 3.5 Auto 目标分：28 分是及格线，46 分是竞争线

- 20106 现有 auto 思路：LEAVE(3) + 1 发 TIP(20) + PARK(5) = **28 分**（⚪ 依据 `research/FTC-编程研究总报告.md` §1 第 11 条）；
- 中国区前 4 种子的官方 Auto Points 均值 **46.0** ≈ **2 个 auto TIP（40）+ 6 分 movement**（即 LEAVE 3 + 一台 PARK 5 的部分；"2 TIP+LEAVE+PARK=48 分"是乐观上沿）（✅ 官方排名页 + ⚪ 成分推算；19666 上海#2 为 48.5，接近上沿）；
- **差距 = 第 2 个 auto TIP。** 这是 20106 机械/程序联合项目的头号目标：auto 里多打一发，直接 +20 分/场，比 teleop 优化 10% 射速更值钱。

### 3.6 对手分析示例：CNSHQ3（上海#3，2026-12-12，24 队）

**方法**：以 `data/teams_all.json`（24 队，2026-12-03 抓取）为底，按"本季状态 > 上季 > 生涯"排序；数据截断说明：**13 队有 2026 赛季数据、8 队只有 2025 数据、3 队无任何官方数据**（✅ 数据统计自 `teams_all.json`）。

**预测分档（⚪ 本报告推断，依据 2026 官方场均/RP；仅供赛前排兵，不作结论）：**

| 档 | 队伍 | 2026 依据（官方） | 判断 |
|---|---|---|---|
| 头号种子候选 | **24306 Pioneer** | 杭州#2 第 1（RP 5.50、场均 169.67、7.00 TIP）；上海#2 第 8（RP 3.83、162.67） | 状态最稳，两站都进前 8 → **必进前 4 的头号候选** |
| 头号种子候选 | **24068 B.R.M** | 杭州#2 第 4（RP 4.83、165.67、6.83 TIP） | 一场就压线种子线 → 大概率前 4 |
| 有 2026 数据但起伏大 | 19600 Treeman | 杭州#1 第 10（146.5）；上海#1 第 19（112.17） | 上下限差距 30 分，取决于 auto 稳定性 |
| 有 2026 数据但偏弱 | 24255 / 37050 / 32235 / 31558 / 19759 / 36694 / 37841 / 37502 / 22385 | 场均 61–132，RP 1.17–3.67 | 多数只能争 5–12 名；其中 19759（RP 3.67、131.7）接近种子线 |
| **情报黑洞（有实力但本季未出战）** | **31596 Falcons**（2025 OPR 175.7）、**25720 Fatal Nemesis**（145.2）、**20106**（136.5）、27501（200.2 但本季已跌至 30.4） | 只有 2025 数据 | **赛前侦察第一优先级**：看他们最近一场视频 + 现场 pit 观察 |
| 无数据 | 37064 / 37781 / 38301 | 新队 | 默认按"低分但可能卡位"处理 |

**给 20106 的三条结论：**

1. **top-4 窗口是开的**：除 24306/24068 外，其余有 2026 数据的队场均都 < 150；20106 只要复现 2025 的相对水平（2025 海外 Premier OPR 136.5、场均 NP 213），就有前 4 竞争力（⚪ 推断，跨赛季不可直接比较，需现场验证）；
2. **46% 的对手（11/24）没有本季数据**：这是情报优势窗口——赛前一天做 pit 侦察表（底盘类型/能否 2 个 auto TIP/能否 SWARM/射速估计）；
3. **不要把 27501 当 S 级**（本季 OPR 30.4），也不要把 31596 当弱队（2025 OPR 175.7）——按 §1.2 的原则，用最近两场校准。

### 3.7 联盟选择逻辑（队长视角 + 被选视角）

**FTC playoff 是双败淘汰**（官方赛制），所以"稳定"比"上限"更值钱（✅ 官方手册 §13 赛制；🟡 赛制细节见 FTC Events 各赛事 playoffs 页）。联盟选择要在资格赛最后 1–2 场就开始做（⚪ 行业惯例）：

| 视角 | 决策要点 | 数据来源 |
|---|---|---|
| 队长（选人） | ① 先保 SWARM：选一个 **auto 能 leave+park** 的队；② 再看第 2 TIP 能力（Auto Points ≥40）；③ 最后看防守/补位 | 官方 Ranking 页 Avg Match / Auto Points；scout 表 |
| 被选（展示） | 用**可验证指标**代替口头：auto 成功率 x/10、SWARM 成功率、7 TIP 场次比例、检录记录 | 自己 `reports/` 的数据 |
| 共同 | 赛前 10 分钟对齐"**谁负责 leave、谁负责 park、谁先打哪个 HIVE**"，写在一张卡片上 | 策略卡模板 §3.8 |

**反例提醒：** 16095 在杭州#1 场均得分全场第一却只排第 7，最终是"3rd Place Alliance member"而非队长（🟡 CD 525608 #7 + ✅ 官方排名）——**资格赛 RP 决定你在选择桌上的位置，而不是你的上限。**

### 3.8 每场策略卡（一页纸模板）

```
对手：____ vs ____        场地：__ 联盟颜色：__
我方角色：主得分 / 辅助 / 防守     目标分：____
Auto 计划：LEAVE(3) + __ TIP + PARK(5) = __ 分；失败降级 = LEAVE + PARK = 8 分
Teleop 计划：前 60 s 打 __ TIP；中段补 cell；最后 60 s FLOWER
SWARM 计划：我做 leave+park；请队友 ____ 也做 leave+park（开赛前确认）
POLLINATOR 目标：≥7 TIP（2 RP）
风险：飞轮恢复 / 卡球 / 线缆 / 电池电压
备用方案（若 auto 失败）：直接 teleop 冲 7 TIP
```

---

## 4. 机械设计流程：8 个阶段（含负责人、验收指标、常见失败）

### 4.1 总览（每阶段是一个"闸门"，不过不许进下一阶段）

| 阶段 | 名称 | 核心问题 | 时长（首赛前） | 负责人 | 通过标志（验收） |
|---|---|---|---|---|---|
| S0 | 规则与得分需求 | 今年必须拿哪些分？ | 2–3 天 | 队长+策略 | 《规则约束表》+《目标分模型》签字 |
| S1 | 机构选型 | 用哪种机构拿这些分？ | 3–5 天 | 机械负责人 | 3 个概念 + 四维打分矩阵 + 决策记录 |
| S2 | 规格表 | 关键参数是多少？ | 2 天 | 机械+程序 | 一页规格表（尺寸/重量/电机/行程/传动比/接口）冻结 |
| S3 | 概念总布置 | 机构怎么摆进车里？ | 2–3 天 | 机械 | master sketch / Krayon CAD 通过"包络评审" |
| S4 | 原型验证 | 关键机构真的行吗？ | 5–10 天 | 机械+测试 | 单自由度台架达到验收指标（见 §4.3） |
| S5 | 详细 CAD | 每个零件怎么造？ | 5–8 天 | 机械 | 原生 CAD + BOM（料号/材质）+ 干涉检查通过 |
| S6 | DFM / 制造 | 能不能造出来、装得进去？ | 3–5 天 | 机械+加工 | 制造文件齐套 + 装配顺序 + 公差检查 |
| S7 | 装配与走线 | 装得上、线走得通？ | 3–5 天 | 全队 | 检录自查表全绿 + 连续 5 场模拟无故障 |
| S8 | 测试与冻结 | 数据够不够冻结？ | 3–7 天 | 测试+程序 | 验收指标全达标 + 冻结记录 + 备件清单 |

### 4.2 各阶段：输入 / 输出 / 常见失败（附本工作区证据）

**S0 规则与得分需求** — 输入：官方手册、Team Update、赛历；输出：《规则约束表》（尺寸/重量/电机/舵机/possessions/检录）、《目标分模型》（§3.1）、《RP 预算》（§3.4）。
- 常见失败：把手册当"参考资料"最后才看 → 检录翻车（Overture 云台线出框，🟡 CD 524046 #7）。
- 证据：FIRST 官方手册 §10/§12（✅ [manual-10](https://ftc-resources.firstinspires.org/ftc/archive/2027/game/manual-10)）。

**S1 机构选型** — 输入：S0 + 队友/社区案例；输出：3 个以上概念方案、四维打分表（成功率 / 速度 / 体积重量 / 可维护性）、决策记录（§8.2）。
- 常见失败：只做一个方案（无法比较）；把"别人有"当理由（12527 铲子 vs 16095 滚筒/升降是不同取舍，不是谁抄谁，⚪ 依据 `data/onshape/*/bom.csv` 的机构构成差异）。
- 方法：GM0 trade-off 表（🟡 [Design Tradeoffs](https://gm0.org/en/latest/docs/common-mechanisms/design-tradeoffs.html)）可直接改成打分矩阵。

**S2 规格表** — 输入：选型结论；输出：一页规格表（自由度、行程、传动比、轮径、飞轮惯量、压缩量、电流预算、接口孔距、安装顺序）。
- 常见失败：参数写死在 CAD 里不写进表 → 换零件全盘重画（M6）。
- 证据：生产级 CAD（KILLER QUEEN）用变量/原生特征驱动，BOM 带料号与材质（✅ `data/onshape/testrobot/bom.csv`）；两份整机导入文档 BOM 几乎没有元数据（✅ 对比数据）。

**S3 概念总布置（master sketch / Krayon CAD）** — 输入：规格表；输出：整机包络图（高度/宽度/重心/走线通道/维护开口）。
- 证据：Overture 的流程就是 Krayon CAD → master sketch → 详细 CAD（🟡 CD 524046 #5），并明确"master sketch 帮我们看清 turret 与花粉路径怎么共存"。
- 常见失败：不画包络直接画零件 → 装到车上才发现干涉（M4）。

**S4 原型验证（关键！）** — 输入：S2 关键参数；输出：单自由度台架 + 测试记录（含失败数据）。
- 验收指标示例：飞轮恢复 ≤300 ms（从掉速到回到容差）、压缩量 vs 出球速度曲线、intake 吸入成功率 ≥90%、turret 到位时间 ≤0.5 s。
- 证据：14343 用台架测出 backspin 弹框率 44.18% 才决定加 counterroller（🟡 CD 524080 #12）；12527 在 thread 里记录 compression test / shooting-angle 实验（🟡 CD 525608 #1 回顾）。
- 常见失败：跳过原型直接整机 CAD（返工成本 ×5，⚪）；一次改多个变量（GM0 明确要求一次只改一个，🟡）。

**S5 详细 CAD** — 输入：通过的台架参数；输出：原生 Part Studio/装配 + BOM + 干涉/间隙检查 + 接口表。
- 纪律：零件命名 = 功能+版本（"飞轮侧板_v3"，参考 12527 中文命名习惯 ✅ `bom.csv`）；材质必填；标准件用料号；装配用 mates 而非固定（M9）。
- 常见失败：导入 STEP 当设计文件 → 不可参数化、BOM 无料号（这正是 16095/12527 公开版的形态，⚪ 推断其为"分享版"而非"设计版"）。

**S6 DFM / 制造** — 输入：CAD；输出：DXF（激光）/STL（打印）/孔位图 + 装配顺序 + 紧固件清单。
- 官方 DFM 依据：✅ [FTC Docs · Design to Make Easy-To-Print Parts](https://ftc-docs.firstinspires.org/en/latest/manufacturing/3d_printing/designing_and_slicing/part_printability/part_printability.html)（DFAM：少支撑、少悬垂、公差与打印方向）；✅ [FTC Docs · Robot Best Practices](https://ftc-docs.firstinspires.org/en/latest/robot_building/best_practices/robot-best-practices.html)（舵机供电 2A/对、5A 总、20A 保险；USB 3.0 口；减震与接地）。
- 标准件构成（按 `data/onshape/testrobot/bom.csv` 的具体料号行统计，✅ Onshape BOM 一手数据）：轴承 1611-0514-0008 ×22；GripForce Gecko 48mm 轮 ×12、OP Vector 48mm 轮 ×6（L/R 各 3）、104mm 麦轮 ×4；2000 Series 舵机 ×3 + Compact ServoBlock ×3；2302/2303/2305 齿轮 ×5（48T×1、60T×2、20T 小齿轮×1、舵机齿轮×1）；Configurable Pulley ×4；Yellow Jacket 行星电机 ×6；Pinpoint ×1 → **"标准件打底、自制件做接口"是强队的默认策略**（轮类合计 22，若计入备件口径为 22–24）。
- 常见失败：孔距不是 8 mm 网格（goBILDA 体系）、扳手空间不足、装配顺序倒置（⚪ 经验）。

**S7 装配与走线** — 输入：制造件 + 电控件；输出：整机 + 走线图 + 检录自查表。
- 官方依据：✅ 上述 Robot Best Practices（电源管理、USB、接地、电池固定）；🟡 Overture 的教训：**线缆必须在包络内**，否则检录不过（CD 524046 #7）。
- 常见失败：线缆无应力释放、舵机集中供电超限、电池未固定（✅ 官方 Best Practices 明列）。

**S8 测试与冻结** — 输入：整机；输出：测试报告（每机构验收指标 + cycle time + 失败模式）、冻结版本、备件清单。
- 测试项：连续 10 次 auto 成功率、连续 20 发 TIP 命中/弹框率、飞轮恢复时间、SWARM 达成率、检录自查。
- 常见失败：只测"能不能"不测"多少次能"（M7/M10）。

### 4.3 关键决策树（用 12527/16095/20106 的真实差异做例子）

| 决策 | 选项 A | 选项 B | 判据（何时选哪个） |
|---|---|---|---|
| 飞轮 | 双飞轮/惯量轮（20106 现状、12527 方向） | 单飞轮 + counterroller（14343 方向） | 需要抗 backspin → 加 counterroller；空间紧 → 双轮塞侧板 |
| 云台 | 可动云台（16095 舵机云台、12527 下沉云台） | 固定俯仰 + 全向底盘转向 | 场地允许原地转向、driver 水平高 → 固定更省电机；要 SOTM → 可动云台 |
| Intake | 铲子式（12527） | 滚筒/升降（16095 新一代） | 球在地面/花坛高度差大 → 升降；纯地面 → 铲子更简单 |
| 分拣 | 机械分拣（passive sorter） | 传感器 + pivoting transfer | 早期先 Pollen-only，国赛再上分拣（12527/16095 的分阶段策略，🟡 CD 525608 #2） |
| 底盘 | 麦轮（20106/12527/16095） | 齿轮直驱（16095 新一代） | 维护性 vs 效率：直驱少一层传动但电机外露易撞 |

### 4.4 "改造现车"裁剪版流程（20106 最可能走的路径）

当目标不是"重做"，而是"在现有平台上把分打上去"，8 阶段压缩为 6 步（⚪ 本报告给出，依据 §4.2 的闸门逻辑）：

1. **现状测量（1 天）**：现有底盘/飞轮/云台/吸球的实测指标（射速、恢复、命中、cycle time）——`reports/tuning.md` 现在三张表全空，这是第一件事；
2. **差距分析（1 天）**：用 §3.3 种子线对比 → 缺口是 TIP 数、auto 分还是稳定性；
3. **最小改造集（1 天）**：只改"缺口对应的机构"，其余冻结；写决策记录；
4. **单点验证（3–5 天）**：改一个机构 → 台架/整机测一个指标；
5. **集成与检录（2 天）**：走线、限位、备件；
6. **冻结 + 复盘（1 天）**：打 tag、备份 APK、填检查表。
> 改造路径铁律：**一次只改一个子系统，改完立即测**（GM0 "change ONLY ONE variable" 原则，🟡）。

### 4.5 三份 CAD 对"流程"的三条启示（一手数据）

| 观察 | 数据 | 流程启示 |
|---|---|---|
| 公开版整机 CAD 是"导入型"（无原生特征树、BOM 无料号） | 16095：Part Studio 只有 `importForeign`；BOM 115 行仅 1 条 partNumber（✅ `data/onshape/16095/features.json`、`bom.csv`） | 团队内部必须维护**原生设计文件**；对外分享用导出件，但评审要展示原生过程 |
| 原生 CAD（KILLER QUEEN）BOM 信息最全 | 67 行/202 件，20 行 goBILDA 料号、20 行 vendor、16 行材质（✅ `data/onshape/testrobot/bom.csv`） | **BOM 是设计资产**：料号+材质+供应商 = 可复现、可采购、可评审 |
| 文档按子装配组织（100/24 个子装配） | 16095 100 子装配、KILLER QUEEN 24 子装配/40 Part Studio（✅ `01_证据基线.md` §2.1、§3） | 模块化是并行开发的前提（M9）：一人一子装配，接口先冻结 |

---

## 5. 赛季节奏：从 kickoff 到世锦赛

### 5.1 中国区 2026-27 赛历骨架（已核实部分）

| 时间 | 事件 | 性质 | 依据 |
|---|---|---|---|
| 2026-09-12 | Kickoff / 规则发布 | 全队看 reveal + 逐条读手册 + 策略板推演 | 🟡 14343 记录 kickoff 为 9/12（CD 524080 #4）；Overture kickoff 当天做规则拆解/机制头脑风暴（CD 524046 #4） |
| 2026-10 | 原型月（无比赛） | 台架验证、概念筛选、下单 | 🟡 14343 同期的 "Weeks 1–2 原型、Week 3 下单、Week 4 建造" 节奏（CD 524080 #4） |
| 11-14 | 上海#1（CNSHQ1，24 队） | 首赛 | ✅ [FTC Events 16095 队页](https://ftc-events.firstinspires.org/2026/team/16095) |
| 11-28 | 杭州#1（CNHAQ1，23 队） | 分站 | ✅ 同上 |
| 12-12 | 上海#3（CNSHQ3，24 队） | 20106 目标首赛 | 🟡 `CNSHQ3_队伍资料.md` |
| 12-20 | 长沙#2（CNCHQ2） | 分站 | ✅ FTC Events 队页 |
| 2027-01～03 | 其余分站 + 中国区总决赛（CNCMP） | 晋级 | 🟡 赛事代码见 `data/teams_all.json`；具体日期未核 ⚪ |
| 2027-04 | FIRST Championship | 世锦赛 | ⚪ 赛季惯例，日期以官方为准 |

**三条节奏铁律（⚪，依据 14343/Overture 的公开时间线）：**

1. **"下单日"是最硬的闸门**：14343 把 CAD/下单 deadline 定在 kickoff 后 13 天（9/25），并明确"没有下单就没有机器人"（🟡 CD 524080 #4/#8）。中国区物流更慢，下单日应更早；
2. **首赛前必须留 2 周"机器人使用期"**：14343 的经验是 1 周修 teleop 机械问题 + 1 周 auto/驾驶（🟡 CD 524080 #4）；
3. **每两场分站之间是一个"迭代窗口"**（2–4 周），窗口内只做一件事：**根据上一场数据改一个子系统**（M10）。

### 5.2 每周节奏与会议制度

| 时间 | 事 | 产出 | 证据 |
|---|---|---|---|
| 周一 30 min | 定本周目标 + 冻结接口 | `interfaces.md`、本周看板 | ⚪ 编程报告 §7.7 的延伸 |
| 周三 | 合分支 + 整机上机 | `STATUS.md`、`tuning.md` 新行 | 同上 |
| 周四 45 min | 设计评审 / 决策会（虚拟） | 决策记录（ADR）、风险更新 | 🟡 14343 每周四虚拟会议、用会议达成架构共识（CD 524080 #8） |
| 周五/周末 | 模拟赛 + 录像复盘 | 复盘表、下周计划 | ⚪ |
| 周日 | 打 tag + 周报 | `release-*` tag、周报 | ⚪ |

**会议纪律（来自 14343 的真实教训）：** 架构决策必须**当场形成决议并记录**，否则会出现"CAD 进度慢不是没时间，而是没共识"（🟡 CD 524080 #8）。建议每次会议结束前用一句"我们决定了：___；被否方案：___；复查日：___"收尾（即 §8.2 的 ADR）。

### 5.3 设计评审：五个固定评审点

| 评审 | 时机 | 参加人 | 必须回答的问题 | 不过怎么办 |
|---|---|---|---|---|
| R1 概念评审 | S1 结束 | 全队 | 3 个方案、选哪个、为什么（四维打分） | 补方案，不许直接进 CAD |
| R2 总布置评审 | S3 结束 | 机械+程序+驾驶 | 包络/重心/走线/维护口是否可行 | 改布局，不动零件细节 |
| R3 CAD 评审 | S5 结束 | 机械+加工 | 能不能造、装得进去、BOM 齐不齐 | 补齐再制造 |
| R4 出厂评审 | T-14 | 全队+教练 | 检录自查全绿？备件齐？数据够冻结？ | 砍功能，保稳定 |
| R5 赛前评审 | T-7 | 队长+驾驶+程序 | 策略卡/auto 选择/联盟沟通是否就绪 | 冻结 param，只修 bug |

### 5.4 冻结与版本管理

**时间冻结线（复用 `research/FTC-编程研究总报告.md` §7.7，并加入机械项）：**

| 节点 | 冻结内容 | 只允许 |
|---|---|---|
| T-14 | 新功能/新机构 | bug 修复、参数回滚 |
| T-7 | Auto 路线、策略卡 | 参数微调 + 备用方案 |
| T-3 | 硬件配置、Driver Station 配置、走线 | 紧固件复检、换备件 |
| T-1 | 备份 APK、打印参数表、备件装箱 | 睡觉 |
| 比赛日 | 一切 | 只按检查表执行 |

**版本管理清单（20106 现在全部缺失）：**

| 对象 | 工具 | 规则 |
|---|---|---|
| CAD | Onshape 版本/分支（原生文档） | 每次评审打版本；分支=实验方案；发布=赛前基线 |
| 代码 | git tag + `BuildInfo`（SHA） | 每次部署记录 SHA（编程报告 §7.1 已有设计） |
| BOM | 表格版本号 + 变更记录 | 料号/材质/数量三列必填 |
| 参数表 | `reports/tuning.md` | 每次上机加一行，旧行不删 |
| 文档 | `reports/log/YYYY-MM-DD.md` | 只追加，按会话分小节 |

### 5.5 备件与工具（赛前必须装箱）

| 类别 | 清单 | 依据 |
|---|---|---|
| 机械 | 备用轮/齿轮/轴承、同步带、铝型材、螺丝螺母套装、扎带、热熔胶、六角轴、垫片 | 🟡 Overture 现场用"六角轴+扎带+热熔胶"修复线缆出框（CD 524046 #7） |
| 电气 | 备用电池（≥2）、USB 线、Hub、保险丝、舵机、电机 | ✅ FTC Docs Robot Best Practices 的电源/USB 建议 |
| 工具 | 内六角、扳手、螺丝刀、电烙铁、万用表、剪线钳、卷尺 | ⚪ |
| 文件 | 检录自查表、参数表、策略卡、备件清单、图纸（关键件 DXF/STL） | ⚪ |

### 5.6 赛后 48 小时复盘模板

```
比赛：____  日期：____  最终名次：__  联盟：__
资格赛：W-L-T __  平均 RP __  场均得分 __  场均 TIP __  Auto 均分 __
每场逐条：对手强度 / 我方 TIP 数 / 失误类型（卡球/掉速/auto 失败/检录/通信）/ 原因假设
TOP3 失分点：1)____ 2)____ 3)____
下一版只改一件：____（对应 S 阶段/机构/参数）
需要新测的数据：____
```

---

## 6. 奖项视角：评审标准如何反向塑造设计流程

### 6.1 2026-27 的奖项结构（先搞清楚"谁包含谁"）

```
Inspire Award（最高综合奖，需要作品集）
├── MCI 奖（Machine, Creativity & Innovation）
│     ├── Innovate Award sponsored by RTX
│     ├── Control Award
│     └── Design Award
├── Team Attributes 奖（TA）
│     ├── Connect Award
│     ├── Reach Award
│     └── Sustain Award
└── Think Award（文档/工程过程）
+ Judges' Choice（可选）
```

> 说明：2026-27 的 TA 奖项为 Connect/Reach/Sustain（旧的 Motivate 已被取代）——🟡 依据 [FTC Japan Wiki](https://wiki.ftc.sakura-tempesta.or.jp/books/013d4/page/2723d)（TU02 口径）与 [GM0 奖项页](https://gm0.org/en/latest/docs/awards/award-types.html)；历史数据里出现的 "Motivate"（如 `data/teams_all.json` 中 2021/2022 奖项）不要再对标。**Inspire 的必要条件**：作品集 + 在 MCI/TA/Think 三类中**各至少有一个强候选** + 团队 positive/inclusive + 能向评委讲清楚（✅ 官方条款，见下表）。

### 6.2 官方 Required / Encouraged 条款 → 反向流程要求

（条款文本经 GM0 转述官方手册，🟡 转述；原始 PDF：[官方 Judged Award Descriptions](https://kb.roboticseducation.org/hc/en-us/articles/5037487637655-Robotics-Judging-Resource-Award-Descriptions-Signs-for-Judges-Room)、[官方 Award Summary](https://ftc-resources.firstinspires.org/ftc/event/award-summary)）

| 奖项 | 官方 Required（要点） | 反向流程要求（写进 S0–S8） |
|---|---|---|
| **Think** | 提交作品集；工程内容**至少含一项**：A 工程过程证据、B 已实施的教训、C 权衡/成本收益分析、D 用于决策的数学分析（✅） | 每个阶段留"数学页"：压缩量-出球速度曲线、扭矩/电流预算、cycle time 计算、RP 期望值；失败必须记录"改了什么" |
| **Design** | 能描述/演示机器人**优雅、高效（简单/可执行）、可维护**；必须是**整机或完整设计过程**，不是单个零件（✅）；Encouraged：外观/功能有辨识度、设计依据充分、与战术一致 | CAD 前置 + 外观（走线、盖板、品牌标识）+ 维护性（快拆、工具可达）+ 与 §3 策略一致的设计依据 |
| **Inspire** | 作品集；在 MCI/TA/Think **三类都强**；正向包容；能向评委描述/演示（✅） | 三条线并行排期：技术（MCI）+ 团队/外联（TA）+ 文档（Think），单点强没用 |
| **Connect** | 团队计划：成员技能发展目标 + 达成步骤（✅）；Encouraged：与工程/科学/技术社区的真实连接 | 学期初写《技能发展计划》，每次与专家/高校/企业交流写案例（问题-对象-收获-改变） |
| **Reach / Sustain** | Reach：把**新人**带进 FIRST；Sustain：团队长期运营/资金/风险管理（🟡 GM0/日文 wiki） | 赛季初做《团队运营与传承计划》、风险登记表（§8.3）本身就是 Sustain 的证据 |
| **Control** | 作品集含：控制组件/系统、解决什么挑战、如何工作；必须使用反馈控制（✅）；Encouraged：可靠性、工程过程与教训 | 程序侧文档（架构、算法、调参记录）要能翻译成"非程序员看得懂的一页"；kF/kP 调参记录即证据 |
| **Innovate** | 作品集/演示工程内容说明如何得到方案；机构 creative/unique；稳定、可靠、对得分有正面贡献；Encouraged：风险缓解（✅） | 选 1–2 个"英雄机构"重点打磨 + 讲清"问题→失败方案→突破→结果"，并写风险缓解 |
| Judges' Choice | 可选（✅） | 不需要专门准备，但"独特故事"平时要记 |

### 6.3 三条反向机制（把评审变成流程的一部分）

1. **作品集是流程的副产品，不是赛前突击的作文。** 每个阶段（S0–S8）都规定"留一页"：S0 规则页、S1 权衡页、S2 数学页、S4 失败页、S5 CAD 页、S8 测试页。这样 15 页作品集在赛季中自然长成，赛前只需排版（M11）。
2. **设计评审要设"评审视角"席位。** R1–R5 评审里固定一人扮演 Design/Think 评委，只问三个问题：*这个设计为什么是这样？试过什么不行的？数字在哪？*——这直接对应官方 Think 的 A/B/C/D 四项（✅）。
3. **开源是评审线索，不是炫耀。** 12527/16095 把 CAD/代码/失败都发出来，同时拿到 Design 2nd 与 Connect 2nd（🟡 CD 525608 #5/#9）；但**相关不等于因果**（⚪），真正起作用的是"过程真的存在并且能讲清楚"。

### 6.4 中国区语境：奖项是"硬通货"

按 §2.3 的 Advancement Points：Inspire 1st = 60 分 > Playoff Winner = 40 分（🟡 TU02 整理）。中国区队伍数量多、分站名额少，**评审线往往比竞赛线更容易拿到晋级分**。20106 的现成资产（🟡 `CNSHQ3_队伍资料.md`）：2025 中国区总决赛 **思维奖（Think）**、2025 北京#2 持续奖第 2（Sustain 方向）、2025 海外 Premier **设计奖第 2**、生涯 30-37-0 / 9 站 / 9 项奖。

**策略（⚪ 建议）：** 20106 应主打 **Think + Design 双线**（已有获奖传统），用"过程文档 + CAD 原生文件 + 测试数据"三件套支撑；Inspire 作为上限目标，需要同时补 TA（Connect/Reach/Sustain）——这与机械流程不冲突，反而要求机械组把"设计依据"写下来。

### 6.5 奖项与性能的冲突管理

Design Award 明确包含 form/function/aesthetics 与可维护性（✅），这与"性能优先、外观将就"的工程直觉冲突。处理原则（⚪）：

- **不影响性能的前提下的美观是免费的**：走线整齐、盖板、统一配色、队标——这些同时提升可维护性与检录通过率；
- **可维护性是性能的一部分**：赛中 2 分钟换一个模块的能力 = 下一场的稳定性（M4/M8）；
- **不要为了 Design 牺牲可靠性**：评审条款要求"高效、可维护"，不是"复杂"。

---

## 7. 对 20106 的诊断：6 维评分卡 + 3 个流程杠杆

### 7.1 现状评分卡（0–5 分，证据优先）

| 维度 | 分 | 证据（可核） | 缺口 |
|---|---:|---|---|
| 流程与节奏 | **1.0** | `FtcRobotController/reports/STATUS.md`（🟡 队伍自述）最后更新 **2026-11-12**（距 12-03 已 3 周）；无设计评审记录、无冻结记录、无风险登记表 | 没有闸门和节奏，靠"想起来就做" |
| 机械硬件 | **3.0** | 麦轮底盘 + 双飞轮（28 ticks/rev）+ 云台电机 + 吸球/送球 + 吸球舵机×2 + 俯仰舵机 + 扳机 + Pinpoint（🟡 STATUS.md 硬件表，队伍自述） | 架构完整但未验证；无限位/走线/检录自查记录 |
| 软件 | **1.0** | "机器人上当前程序不是队伍代码"（装的是官方模板 + DashboardTest）；飞轮 `kP=1.2, kF=12.0` 为**占位值**（🟡 STATUS.md，队伍自述） | 队伍代码未部署、参数未实测 |
| 测试与数据 | **0.5** | `reports/tuning.md` **三张表全空**；`lastRecoveryMs/lastDropRpm` 只在内存（🟡 `research/daily/2026-12-02.md`，内部记录） | 没有一发实测数据，无法做 §4 的 S8 验收 |
| 文档与开源 | **1.5** | `STATUS.md`/`log/`/`tuning.md` 结构存在（好底子）；Git "全部未提交"（🟡 STATUS.md，队伍自述） | 无 CAD/BOM/评审记录/公开过程 |
| 奖项与策略 | **3.0** | 2025 三奖项（思维奖/持续奖第 2/设计奖第 2，🟡 `CNSHQ3_队伍资料.md`）；本季尚未出战 | 无本季策略卡、无对手侦察表 |
| **综合** | **≈1.7 / 5** | — | 主要短板是**流程、数据、文档**，不是硬件方向 |

> 结论（一句话）：20106 是一台"有正确骨架但没有工程记录"的机器人。**不改机械也能先把 1.7 提到 3.0**——靠流程。

### 7.2 三个流程类改进杠杆（不涉及具体改机械）

**L1｜把"记录"变成"闸门"（对应 M7/M10）**
- 现状：STATUS 停在 11-12；tuning.md 空；改动无验收标准。
- 动作：每次上机前填"目的-假设-测量项"，上机后填"实测值-结论"；S8 验收表作为合并/部署的前置条件；T-14/T-7/T-3/T-1 冻结线写进队历。
- 验收指标：连续 3 次上机记录完整；`tuning.md` ≥3 组（电压/目标/稳态误差/恢复时间）；部署前 `BuildInfo` SHA 与记录一致。
- 成本：≈2 人时/周；风险：执行疲劳 → 用一页模板（§8.1）降低摩擦。

**L2｜一页《机构规格表》+ 决策记录 ADR（对应 M4/M6/M9）**
- 现状：机械/程序接口只存在于代码与口头；飞轮/云台/吸球的验收指标没写下来。
- 动作：每个机构一页规格表（自由度、行程、传动比、轮径、飞轮目标 RPM、压缩量、电流预算、接口孔距、验收指标）；每个被否方案写一条 ADR（§8.2）。
- 验收指标：3 个核心机构各 1 页；≥5 条 ADR；机械组与程序组对同一页规格表签字。
- 成本：≈1 天；风险：一开始写不准 → 允许 v2 迭代，但不许空。

**L3｜每场一页策略卡 + 48 h 复盘 + 对手侦察表（对应 M1/M2/M10）**
- 现状：本季未出战、无对手分析；`data/teams_all.json` 已被其他会话整理但未用于 20106。
- 动作：赛前用 §3.6 方法出侦察表（重点 11 支无本季数据队）；每场填 §3.8 策略卡；赛后 48 h 内出 §5.6 复盘。
- 验收指标：CNSHQ3 前完成 24 队侦察表；赛后 3 天内复盘归档；下一场 RP/场均分对比上一场。
- 成本：赛前 2 人×0.5 天；风险：情报不全 → 标"未核"，赛中 pit 观察补。

### 7.3 与 W7 接口

本文件只到"流程"层；**具体"改造 vs 重做"的三方案对比与时间表在 W7 的 `08_FTC整机设计全流程方法论.md`**（依赖 W2–W6）。机械逆向参数见 W2/W3/W4（`03`/`04`/`05`），Onshape 方法见 W1（`02`），AI 能力见 W6（`07`）。本文件的 §4 阶段表 + §8 模板应被 W7 直接复用并填入 20106 的具体日期。

---

## 8. 可执行模板

### 8.1 设计评审 checklist（每项 0/1/2：0=缺，1=部分，2=完整；<70% 不通过）

| 类别 | 检查项 | 分 |
|---|---|---|
| 需求与规则 | 尺寸/重量/电机/舵机/possessions 上限已核对手册当季条款 | |
| | 目标分模型（§3.1）与 RP 预算（§3.4）已写 | |
| | 机构与角色卡（主得分/辅助/防守）一致 | |
| 机构与传动 | 每个机构有四维打分与选型理由 | |
| | 传动比/轮径/飞轮目标 RPM 有计算过程 | |
| | 限位/机械止挡/急停路径已定义 | |
| 结构与强度 | 关键件受力估算（悬臂/冲击/形变）已做 | |
| | 材料与工艺匹配（铝板厚度/打印方向/紧固件等级） | |
| 电气与走线 | 舵机供电 ≤2A/对、总 ≤5A；电机/电池电流预算 | |
| | 线缆在包络内、有应力释放、USB 用 3.0 口 | |
| 制造与装配 | DXF/STL 齐套；孔距符合 8mm 网格；扳手空间 | |
| | 装配顺序可执行（不会"装不进去"） | |
| 软件接口 | 硬件名与 `HardwareNames.java` 一致 | |
| | 每个机构有 `setTarget/update/atTarget/stop` 语义与验收阈值 | |
| 安全与检录 | 检录自查表全绿；电池固定；无外露锐边 | |
| 文档与评审 | 本阶段留了"一页"（数学页/失败页/权衡页） | |
| | 决策记录（ADR）与风险登记表已更新 | |

### 8.2 决策记录（ADR）模板

```
ADR-00X  标题：飞轮方案选择（双飞轮 vs 单飞轮+counterroller）
日期：____   决策人：____   状态：已采纳 / 已废弃 / 待验证
背景：BIOBUZZ 需要 7 TIP/场；backspin 会造成弹框（14343 实测 24/43=44.18%）
备选方案：
  A. 双飞轮（现状）—— 优点：动量足、结构简单；缺点：体积大、恢复慢
  B. 单飞轮 + counterroller —— 优点：抗 backspin；缺点：多一个电机/空间
  C. 上手投（underhand）—— 优点：天然 topspin、省电机；缺点：重新设计
评估依据：四维打分（成功率 40% / 速度 25% / 体积重量 20% / 可维护 15%）= A 7.2 / B 8.0 / C 6.5
决定：先做 B 的单自由度原型，若 20 发弹框率 <10% 则替换 A
被否方案与理由：C 时间不够（需重做供球）；A 保留作为 fallback
复查日：____（原型测试后）
```

### 8.3 风险登记表（模板 + 6 条 BIOBUZZ 实例）

| ID | 风险 | 概率 | 影响 | 触发信号 | 缓解措施 | 负责人 | 复查 |
|---|---|---|---|---|---|---|---|
| R1 | 云台/线缆出框，检录不过 | 中 | 极高（0 分） | 尺寸自检超限 | 线缆走包络内 + 扎带 + 检录前实测最外轮廓 | 机械 | T-7 |
| R2 | 飞轮形变/掉速，连续发打短 | 高 | 高 | 第 2 发起落点下坠 | 加 counterroller/加厚侧板/实测恢复时间 | 机械+程序 | 每周 |
| R3 | 供球卡球/deadzone | 高 | 高 | TIP 间隔 >20 s | pivoting transfer、加大通道倒角、颜色传感器前移 | 机械 | S4 |
| R4 | 电池电压下降导致 auto 失败 | 中 | 中 | 第 4 场后 auto 偏移 | 双电池轮换、auto 前测电压、参数按 12.0V 标定 | 运营 | 每场 |
| R5 | Pinpoint 漂移导致自瞄偏 | 中 | 高 | 静态 heading 漂移 >1° | 校准顺序（校准→sleep 500→再初始化）、减震 | 程序 | 每周 |
| R6 | 关键备件缺失（舵机/齿轮/带） | 中 | 中 | 赛前盘点缺项 | 备件清单装箱、易损件 ×2 | 运营 | T-7 |

### 8.4 赛前检查表

**T-14（出厂评审）**
- [ ] 检录自查表全绿（尺寸/重量/线缆/电池固定/急停）
- [ ] 连续 10 次 auto 成功率 ≥80%；连续 20 发 TIP 弹框率 <15%
- [ ] 飞轮恢复 ≤300 ms（实测，含电压记录）
- [ ] BOM/备件清单完成；易损件 ×2
- [ ] 作品集 v1 完成（15 页内）+ 评审模拟 1 次
- [ ] Git tag + CAD 版本基线 + 参数表打印

**T-7（赛前评审）**
- [ ] 策略卡（§3.8）填好；对手侦察表更新
- [ ] auto 红/蓝两套都跑通；降级方案（只 LEAVE+PARK）验证
- [ ] 联盟沟通卡片（谁 leave/谁 park/先打哪个 HIVE）打印
- [ ] 备件装箱、工具清点、电池充电计划

**T-1**
- [ ] 备份 APK + 参数表 + 图纸；`BuildInfo` SHA 记录
- [ ] 电池全部充满（≥12.4V）；Driver Station 配置核对
- [ ] 打印：检查表/策略卡/侦察表/紧急联系人
- [ ] 机器人体检：螺丝复紧、线缆复查、限位复测

**比赛日**
- [ ] 到场先检录（不要拖到最后）
- [ ] 每场前 10 min：电压、auto 选择、联盟颜色、SWARM 分工确认
- [ ] 每场后 5 min：记录 TIP 数/失误类型/电压
- [ ] 当天结束：填写当日复盘草稿

### 8.5 复盘表（沿用 §5.6，加"归因"列）

| 场次 | 对手 | 我方 TIP | 失分点 | 归因（机械/程序/驾驶/规则） | 下一版动作 |
|---|---|---|---:|---|---|
| Q1 | | | | | |
| Q2 | | | | | |

---

## 9. 未解问题与下一步

**未解问题（必须在后续 W 文档/W8 复核中处理）：**

1. **OPR 126.02/119.03 未获官方复核**：FTC Events 官方排名页只提供 RP/Avg Match/Avg Tips/Auto Points，OPR 来自队伍发帖（🟡）。若需引用为官方数字，需另找 FTC Events 的 OPR 来源。
2. **FIRST Championship 的 RP 阈值仍 TBA**（✅ TU10/TU11），会影响后期 auto/POLLINATOR 目标分设定。
3. **中国区晋级名额与总决赛日期未核**：2026 赛季中国区 11 场/166 队（🟡 本地资料），世锦赛名额按注册队数分配且无固定分数线（🟡 日文 wiki）——需以中国区组委会/官方 Advancement Report 为准。
4. **Portfolio 的页数与格式**：本报告引用的"封面 1 页 + 正文 ≤15 页 + 内容自 2026-01-01 起"来自社区整理（🟡），必须以 2026-27 官方中文/英文手册与中国区通知复核。
5. **20106 本季零数据**：无法验证其 2025 相对水平能否迁移到 BIOBUZZ；07 的 AI 评估与 W7 的方案对比都以此为最大不确定性。
6. **BOM 材质/质量缺失**：三份 CAD 的 material 字段多为 N/A（`01_证据基线.md` §6），本报告未做整机质量估算。
7. **未覆盖**：YouTube/X/r/FTC 视频、官方 Game Q&A（需登录）、中国区组委会细则。

**下一步：**

| 谁 | 做什么 | 何时 |
|---|---|---|
| 20106 机械组 | 按 §4.5 做"原生 CAD + BOM 料号/材质"规范；先给 3 个核心机构各写 1 页规格表 | 本周 |
| 20106 程序组 | 飞轮 kF 实测（占位值替换）+ 送球三态锁存（daily 12-02 建议）+ `tuning.md` 填表 | 本周 |
| 20106 队长/教练 | 启用 §8.4 检查表与 T-14/T-7 冻结线；指定"评审视角"席位 | 本周 |
| W7（综合） | 用本文件 §4/§8 填 20106 具体日期，产出三方案对比 | W2–W6 完成后 |
| W8（复核） | 抽查本文件所有 ✅/🟡 标注与官方链接；核对 §3.3/§3.6 的数字 | W7 后 |

---

## 附录 A 证据清单

### A.1 官方 / 一手（✅）

| # | 证据 | URL | 本报告用法 |
|---|---|---|---|
| 1 | FTC 2026-27 BIOBUZZ Competition Manual | https://ftc-resources.firstinspires.org/ftc/game/manual | 规则/评审/晋级总口径 |
| 2 | 手册 §10 得分（Table 10-2） | https://ftc-resources.firstinspires.org/ftc/archive/2027/game/manual-10 | §3.1 算分模板 |
| 3 | 手册 §6 奖项 | https://ftc-resources.firstinspires.org/ftc/archive/2027/game/manual-06 | §6 奖项条款 |
| 4 | 手册 §12 机器人构造 | https://ftc-resources.firstinspires.org/ftc/archive/2027/game/manual-12 | §4 S0/S6 约束 |
| 5 | Team Update TU10（RCMP RP 阈值） | https://ftc-resources.firstinspires.org/ftc/game/tu-10 | §3.1 SWARM/POLLINATOR |
| 6 | Team Update TU11（无更新） | https://ftc-resources.firstinspires.org/ftc/game/tu-11 | 规则冻结判断 |
| 7 | FTC Events · 杭州#1 排名（官方 RP/Avg Match/Avg Tips/Auto） | https://ftc-events.firstinspires.org/2026/CNHAQ1/rankings | §1.2、§3.3 |
| 8 | FTC Events · 上海#1 / 上海#2 / 杭州#2 排名 | https://ftc-events.firstinspires.org/2026/CNSHQ1/rankings ; .../CNSHQ2/rankings ; .../CNHAQ2/rankings | §3.3 种子线 |
| 9 | FTC Events · 16095 队页（赛事/奖项/比分） | https://ftc-events.firstinspires.org/2026/team/16095 | §1.2、§5.1 |
| 10 | RECF Guide to Judging · 官方评审资源索引 | https://kb.roboticseducation.org/hc/en-us/articles/33153476484375-Robotics-Guide-to-Judging-Official-Judging-Resources | §2.2 |
| 11 | RECF · Judged Award Descriptions & Criteria | https://kb.roboticseducation.org/hc/en-us/articles/5037487637655-Robotics-Judging-Resource-Award-Descriptions-Signs-for-Judges-Room | §6.2 |
| 12 | RECF · Engineering Notebook Rubric | https://kb.roboticseducation.org/hc/en-us/articles/4461349729047-Robotics-Judging-Resource-Engineering-Notebook-Rubric | §2.1/§6 |
| 13 | RECF · Single-Page Outline of Judging Process | https://kb.roboticseducation.org/hc/en-us/articles/17319299845143-Robotics-Judging-Resource-Single-Page-Outline-of-the-Judging-Process | §2.1 |
| 14 | FTC · Judging Process Guide（2027 归档） | https://ftc-resources.firstinspires.org/ftc/archive/2027/event/judging-guide | §2.2 评委视角 |
| 15 | FTC · Judge Question Bank | https://ftc-resources.firstinspires.org/ftc/archive/2027/event/question-bank | §6.3 面试准备 |
| 16 | FTC Docs · Robot Best Practices | https://ftc-docs.firstinspires.org/en/latest/robot_building/best_practices/robot-best-practices.html | §4 S6/S7、§5.5 |
| 17 | FTC Docs · DFAM（打印件设计） | https://ftc-docs.firstinspires.org/en/latest/manufacturing/3d_printing/designing_and_slicing/part_printability/part_printability.html | §4 S6 |
| 18 | FTC Docs · CAD Resources | https://ftc-docs.firstinspires.org/en/latest/cad_resources/index.html | §4 S5 |
| 19 | FIRST 开赛博客（Skill Builders/时间线） | https://www.firstinspires.org/community-blog/kickoff-of-biobuzz-is-almost-here | §2/§5 |
| 20 | 官方 Award Summary（奖项 PDF） | https://ftc-resources.firstinspires.org/ftc/event/award-summary | §6.1 奖项结构 |

### A.2 社区 / Open Alliance（🟡）

| # | 证据 | URL | 本报告用法 |
|---|---|---|---|
| 1 | 12527 & 16095 联合 Build Thread（分阶段策略 / frontspin / 公开 CAD / 成绩） | https://www.chiefdelphi.com/t/ftc-12527-16095-build-thread-2027-biobuzz/525608 | §1、§4、§5、§6 |
| 2 | 14343 Escape Velocity Build Thread（赛季排期、SWARM 数学、backspin 44.18%、软冻结、会议制度） | https://www.chiefdelphi.com/t/ftc-14343-escape-velocity-biobuzz-build-thread/524080 | §1、§3、§4、§5 |
| 3 | Overture 23619 Build Blog（Krayon CAD→master sketch、80% 建造、206 分、检录失败） | https://www.chiefdelphi.com/t/overture-23619-ftc-build-blog-2026-2027-open-alliance/524046 | §1、§4、§5.5 |
| 4 | GM0 · Types of Awards（官方条款转述） | https://gm0.org/en/latest/docs/awards/award-types.html | §6.2 |
| 5 | GM0 · Engineering Design Process | https://gm0.org/en/latest/docs/design-skills/engineering-design-process.html | §2.1 |
| 6 | GM0 · Design Tradeoffs | https://gm0.org/en/latest/docs/common-mechanisms/design-tradeoffs.html | §1 M4、§4.2 |
| 7 | FTC Japan Wiki · 2026-27 奖项/晋级积分（TU02 口径） | https://wiki.ftc.sakura-tempesta.or.jp/books/013d4/page/2723d | §2.3、§6.1 |
| 8 | FirstHub（社区资源聚合） | https://firsthub.site/ | §1 M11 |
| 9 | QuickManual（BIOBUZZ 得分速查） | https://asteria32334.github.io/quick-manual/kurallar-puanlama.html | §3.1 交叉核对 |
| 10 | FTC Bonfire（npOPR/NP 口径说明） | https://ftc.ignitepathways.org/public/teams/5070?season=2025 | §3.2 |
| 11 | 本工作区社区笔记汇编 | `research/_notes/oa-cd.md`（含 14343 失败教训、调参、开源仓库清单） | §1 M3/M7/M8 |
| 12 | 每日情报 | `research/daily/2026-12-02.md` | §1.3、§7.1 |

### A.3 本工作区一手数据（✅ 可直接复核）

| 数据 | 路径 | 用途 |
|---|---|---|
| 20106 现状 | `FtcRobotController/reports/STATUS.md` | §7 评分卡 |
| 编程研究总报告 §7–§9 | `research/FTC-编程研究总报告.md` | §5.2/§5.4 节奏与冻结 |
| 三份 CAD 的 BOM/元素/元信息 | `research/mechanical/data/onshape/{16095,12527,testrobot}/` | §1 M5/M9、§4.5 |
| CD build thread 全文+图片 | `research/mechanical/data/cd/525608/` | §1/§5/§6 |
| 24 队对手数据 | `data/teams_all.json`、`CNSHQ3_队伍资料.md` | §3.6 |
| 证据基线（能力矩阵/缺口） | `research/mechanical/01_证据基线.md` | 全篇口径 |

---

## 附录 B 心智模型覆盖索引

| 心智模型 | 本报告位置 |
|---|---|
| M1 以终为始先算分 | §1.1、§1.3、§3.1–3.5 |
| M2 策略先于机构 | §1.1、§3.6–3.8、§6.4 |
| M3 流水线/瓶颈 | §1.1、§3.1、§4.2 S2 |
| M4 四维权衡 | §1.1、§4.2 S1、§4.3、§8.2 |
| M5 DFM | §1.1、§4.2 S6、§4.5 |
| M6 原型驱动/参数化 | §1.1、§4.2 S3/S4、§4.3 |
| M7 测试驱动 | §1.1、§4.2 S8、§7.2 L1 |
| M8 风险管理 | §1.1、§8.3、§8.4 |
| M9 模块化/接口 | §1.1、§4.5、§7.2 L2 |
| M10 数据复盘 | §1.1、§1.2、§5.6、§7.2 L3 |
| M11 开源与文档 | §1.1、§4.5、§6.3 |
| M12 规则与安全 | §1.1、§2.1、§4.2 S0、§8.4 |

---

## 附录 C 与其他 W 文档的关系

| 文档 | 关系 |
|---|---|
| `02_Onshape建模学习指南.md`（W1） | 本文件 §4 S5 的"怎么做"由 W1 提供 |
| `03_16095_overturn_逆向拆解.md`（W2）/ `04_12527_killerking_逆向拆解.md`（W3） | 本文件 §4.3 决策树与 M4 的证据来源 |
| `05_BIOBUZZ车型库与公共CAD索引.md`（W4） | §3.6 对手车型情报的补充 |
| `07_AI建模设计能力评估.md`（W6） | §7 流程杠杆的"哪些能交给 AI"由 W6 回答 |
| `08_FTC整机设计全流程方法论.md`（W7） | 直接复用本文件 §4 阶段表 + §8 模板，补 20106 具体日期与三方案 |
| `09_质量复核报告.md`（W8） | 复核本文件的证据标注与数字一致性 |

---

> **给 20106 的最后一句话（也是本报告的方法论内核）：** 专业不是把机器人做复杂，而是把"为什么这样做"变成可复核的证据链——**分数 → 需求 → 规格 → 原型 → CAD → 制造 → 测试 → 复盘**，每一环都能被队友、教练和评委看懂。这条链建立起来，126 OPR 是结果，不是目标。

