# 02 · Onshape 建模学习指南（FTC 中学生版）

> 版本：v1.0 · 2026-12-03 · 作者：W1 子智能体（w1-onshape）· 面向：20106 队员 + 教练
> 任务：FTC 2026-27 BIOBUZZ 机械设计逆向工程 · W1「Onshape 建模学习指南」
> 写作用域：本文 + `research/mechanical/assets/onshape/`

## 一句话结论

> **一支中学生队真的能用「一个文档 + 一个 Part Studio + 203 个原生特征」把整台测试车的底盘和球道建出来**——KILLER QUEEN 的「车体」Part Studio（元素 `e3dc932a29c50c7ce6849ea6`：80 草图 / 79 拉伸 / 35 圆角 / 3 镜像 / 2 轻量化）就是证据；所以学 Onshape 的正确顺序不是"先看完 100 个教程"，而是**先练"草图约束 + 拉伸 + 圆角 + 打孔 + mate"的最小闭环，再拿真实队伍的原生特征树当逆向教材**。反过来，16095 / 12527 公开的整机文档是「1 个 STEP 导入 + 100 个装配」的**展示型文档**：适合看布局、抄 BOM、做视觉对标，但**不能用来学建模、也无法直接生产**——两套文档的 BOM 里 0 行有供应商、几乎 0 行有料号（✅ 数据见 §5.6）就是最直接的证据。

> ⚠️ 给 20106 的最短路径：**Day 1–3 照 §8 建一块侧板并导出 DXF；Day 4–7 照 §7.2/§7.3 逐特征复刻云台大齿轮和餐桌轴承；第 2 周起照 §9 的 SOP 逆向 16095 的一个子装配。** 别一上来就建整机。

## 目录

- [0. 怎么读这份文档（证据分级与信源清单）](#0-怎么读这份文档证据分级与信源清单)
- [1. 学习路径与环境：5 个概念、界面、团队协作](#1-学习路径与环境5-个概念界面团队协作)
- [2. 草图与约束纪律（10 条硬规矩）](#2-草图与约束纪律10-条硬规矩)
- [3. 零件建模的 12 个常用特征（FTC 用法与坑）](#3-零件建模的-12-个常用特征ftc-用法与坑)
- [4. 装配与 Mate 策略](#4-装配与-mate-策略)
- [5. 配置 / 变量 / 衍生 / FeatureScript / 版本 / BOM / 工程图 / 导出](#5-配置--变量--衍生--featurescript--版本--bom--工程图--导出)
- [6. FTC 标准件生态：哪些该建、哪些该导入](#6-ftc-标准件生态哪些该建哪些该导入)
- [7. 真实案例逐条解读（5 棵原生特征树 + 203 特征主案例）](#7-真实案例逐条解读5-棵原生特征树--203-特征主案例)
- [8. 从零建一个 FTC 零件：麦轮侧板分步教程](#8-从零建一个-ftc-零件麦轮侧板分步教程)
- [9. 逆向建模 SOP：拿到导入装配/渲染图/BOM 之后怎么重建](#9-逆向建模-sop拿到导入装配渲染图bom-之后怎么重建)
- [10. 检查表（建模 12 条纪律 + 提交前 10 项检查）](#10-检查表建模-12-条纪律--提交前-10-项检查)
- [11. 未解问题 + 下一步](#11-未解问题--下一步)
- [附录 A 证据索引 / 附录 B 三份文档组织对照 / 附录 C 图片来源 / 附录 D 参考链接](#附录-a-证据索引)

---

## 0. 怎么读这份文档（证据分级与信源清单）

### 0.1 证据分级（全文统一）

| 标记 | 含义 | 例子 |
|---|---|---|
| ✅ | **一手证据**：Onshape 匿名 API 读到的原始数据、官方帮助页、官方产品页 | 元素 ID、特征树 JSON、BOM 行、`onshape.com/help` 页面 |
| 🟡 | **社区证据**：社区文档/论坛/非官方教程，可信但非权威 | gm0 手册、Chief Delphi 帖、goBILDA 第三方转载页 |
| ⚪ | **推断**：本报告基于证据的分析结论，可能错，使用时需复核 | "这个草图是减重肋的驱动草图"、"两个零件在同一螺栓圆上" |

本指南里每条关键结论都带来源：文件路径（如 `data/onshape/testrobot/features.json`）、元素 ID（如 `439487e0a0e60b1ca1eed2b7`）、URL 或图片路径。**没有来源的数字一律不写**；从草图几何反算的尺寸会注明"草图坐标换算"。

### 0.2 信源清单

**A. 一手 CAD 证据（本次实测可读，全部为匿名只读）**

| 文档 | Onshape 文档 ID（did） | 工作区 ID（wid） | 权限 | 复制次数 | 建立/修改时间 |
|---|---|---|---|---|---|
| 「KILLER QUEEN」测试车 | `25a607b07d467f93e9da37d9` | `2edf5072a9d6ba55c66d3e98` | `ANONYMOUS_ACCESS` ✅ | 24 | 2026-10-07 / 2026-11-24 |
| 16095 `overturn.step` | `40637a2b9fc2c8edd36e3ea8` | `b5d09ae35a489304447fe2a9` | `ANONYMOUS_ACCESS` ✅ | 0 | 2026-11-22 / 2026-11-29 |
| 12527 `12527-killerking` | `22be76a700fda42adfaa2341` | `cdcc4e13183d93d7ff58a572` | `ANONYMOUS_ACCESS` ✅ | 4 | 2026-11-28 / 2026-11-28 |

（来源：`data/onshape/{testrobot,16095,12527}/meta.json`；KILLER QUEEN 的 `createdWithEducationPlan=true` ✅ —— 说明这是**教育账号**建的原生文档，和 20106 的账号条件最接近。）

| 数据文件 | 内容 | 本报告用途 |
|---|---|---|
| `data/onshape/testrobot/elements.json` | 96 个元素：40 Part Studio / 24 Assembly / 24 BOM / 8 BLOB | §5.8、§7、附录 B |
| `data/onshape/testrobot/features.json` | 「车体」Part Studio 203 个特征的完整 JSON（9 MB） | §7.1 |
| `data/onshape/testrobot/bom.csv` | 67 行 BOM，20 行带 goBILDA 料号+URL+材质 | §5.6、§6 |
| `data/onshape/{16095,12527}/bom.csv` | 115 行 / 52 行，0 行带供应商 | §5.6、附录 B |
| `assets/onshape/evidence/features/*.json` | 本次用匿名 API 逐元素拉取的 19 棵特征树（另加 dump 里的车体 203 特征） | §7.2–§7.6 |
| `assets/onshape/fig_*.png` | 16 张图（渲染 + 自绘数据图） | 全文 |

**B. Onshape 官方文档（✅，均已于本次核实可访问）**

- Part Studio：[part_studios.htm](https://cad.onshape.com/help/Content/PartStudio/part_studios.htm)
- 草图约束：[working_with_constraints.htm](https://cad.onshape.com/help/Content/Sketch/working_with_constraints.htm) · 草图基础：[sketch_basics.htm](https://cad.onshape.com/help/Content/Sketch/sketch_basics.htm)
- 拉伸：[extrude.htm](https://cad.onshape.com/help/Content/PartStudio/extrude.htm)
- Mate 与 Mate Connector：[mates.htm](https://cad.onshape.com/help/Content/Assembly/mates.htm) · [mate_connector.htm](https://cad.onshape.com/help/Content/PartStudio/mate_connector.htm)
- 装配：[assembly.htm](https://cad.onshape.com/help/Content/Assembly/assembly.htm)
- 变量：[variable.htm](https://cad.onshape.com/help/Content/PartStudio/variable.htm) · 变量表：[variable_table.htm](https://cad.onshape.com/help/Content/PartStudio/variable_table.htm)
- 配置：[part_studio_and_assembly_configurations.htm](https://cad.onshape.com/help/Content/PartStudio/part_studio_and_assembly_configurations.htm)
- 派生（Derived）：[derived.htm](https://cad.onshape.com/help/Content/PartStudio/derived.htm)
- FeatureScript：[FsDoc 总入口](https://cad.onshape.com/FsDoc/) · [写一个 slot 特征教程](https://cad.onshape.com/FsDoc/tutorials/create-a-slot-feature.html)
- 版本与历史：[versions_and_history.htm](https://cad.onshape.com/help/Content/Document/versions_and_history.htm)
- 发布流程：[typical_release_workflow.htm](https://cad.onshape.com/help/Content/Release/typical_release_workflow.htm)
- BOM 表：[working_with_the_bom_table.htm](https://cad.onshape.com/help/Content/Assembly/working_with_the_bom_table.htm)
- 工程图：[drawings.htm](https://cad.onshape.com/help/Content/Drawing/drawings.htm) · 创建工程图：[creating_a_drawing.htm](https://cad.onshape.com/help/Content/Drawing/creating_a_drawing.htm)
- 导出：[exporting_files.htm](https://cad.onshape.com/help/Content/File/exporting_files.htm)
- 自定义标准件库：[custom_standard_content_libraries.htm](https://cad.onshape.com/help/Content/Library/custom_standard_content_libraries.htm)

**C. 生态与社区（🟡）**

- goBILDA 产品页（料号/尺寸/图纸，例：[1611 法兰轴承 8×14×5](https://www.gobilda.com/1611-series-flanged-ball-bearing-8mm-id-x-14mm-od-5mm-thickness-2-pack/)）
- gm0（FRC/FTC 社区手册）goBILDA 章节：48mm U-channel、8mm 网格/16mm 图案、M4、8mm 齿轴、HTD 3mm 皮带（[gm0 源文件](https://github.com/gamemanual0/gm0/blob/73cc476c92faa46ae8550195b1b47f21607ba11f/source/docs/kit-and-hardware-guide/gobilda.rst)）
- REV ION Onshape 示例：[docs.revrobotics.com/ion-build/onshape-examples](https://docs.revrobotics.com/ion-build/onshape-examples/low-complexity)
- Studica 3D CAD（STEP）资源页：[studica 资源页](https://studica.ca/en/electronique-2-2)
- Chief Delphi 原帖：`data/cd/525608/thread_525608.md`（#4 KILLER QUEEN 公开、#5/#7/#9 整机与成绩）

---

## 1. 学习路径与环境：5 个概念、界面、团队协作

### 1.1 五个概念，先背下来再动鼠标

| 英文 | 中文 | 一句话定义 | 在真实的 KILLER QUEEN 里对应什么 |
|---|---|---|---|
| **Document** | 文档 | Onshape 的"文件"，一个文档里有很多 tab（元素）；文档可版本化、可分享 | 「KILLER QUEEN」一个文档装了 96 个元素（40 PS+24 装配+24 BOM+8 BLOB）✅ `elements.json` |
| **Part Studio** | 零件工作室 | 建几何的地方；**一个 PS 里可以同时有多个零件实体**（多实体） | 「车体」PS 用 203 个特征建出 20+ 个零件实体 ✅ |
| **Part** | 零件 | PS 里的实体被"发布"出来的独立零件；装配只能实例化零件/子装配 | BOM 里 `Part 10`、`Part 11`、`内侧侧板` 都来自「车体」PS ✅ |
| **Feature** | 特征 | 特征树上的每一步（草图/拉伸/圆角…），按顺序回放 | 203 个特征 ✅ `features.json` |
| **Mate** | 配合 | 装配里用 Mate Connector 定义两个实例的相对自由度（0~6 个） | 24 个装配里有 mate，但匿名 API 读不到 mate ✅/⚪ |

> 官方定义（✅）："Part Studio 是创建和编辑零件、面、草图的容器"，见 [Part Studios](https://cad.onshape.com/help/Content/PartStudio/part_studios.htm)；"Assembly tab 用来定义零件/子装配实例的层级结构、自由度与关系"，见 [Assemblies](https://cad.onshape.com/help/Content/Assembly/assembly.htm)。

### 1.2 界面与工作流（新手只看这 8 个位置）

```
┌──────────────────────────────────────────────────────────────┐
│ ① 文档名 / ② 分享 Share / ③ 版本历史 Version history          │
├───────────────┬──────────────────────────────────────────────┤
│ ④ tab 栏       │  ⑤ 图形区 Graphics                          │
│  Part Studio 1│                                              │
│  车体          │                                              │
│  Assembly 1   │                                              │
├───────────────┼──────────────────────────────────────────────┤
│ ⑥ 特征树       │  ⑦ 特征工具栏（草图/拉伸/圆角…）              │
│  (Feature list)│                                             │
│  回滚条 ▼      │        ⑧ 视图立方体 View cube / 右键菜单       │
└───────────────┴──────────────────────────────────────────────┘
```

- **回滚条（rollback bar）**：拖到任意特征之间就能"回到当时"，是学习别人特征树的**唯一正确姿势**（逐步拖、逐步看重建结果）。
- **右键菜单**：导出 DXF/STEP、测量、隐藏实体、创建派生都在右键里；官方导出说明见 [Exporting files](https://cad.onshape.com/help/Content/File/exporting_files.htm)。
- **单位**：Onshape 内部以米存储，界面默认 mm；**本报告所有从草图反算的尺寸都已换成 mm 并注明**（如 `r=2.1 mm` = Ø4.2 mm 孔）。
- **测量工具**：装配/PS 里都能测；做逆向时先用它量标准件（如 104mm 麦轮）来标定比例。

### 1.3 FTC 团队的协作设置（20106 直接照抄）

1. **账号**：教师/学生教育计划申请（KILLER QUEEN 的 `createdWithEducationPlan=true` ✅ 说明教育账号能建出这种规模的文档）；具体条款以官网为准。
2. **文档归属**：一个赛季一个文件夹（Folder），**不要一个文档堆所有东西**；建议 `2026-27 BIOBUZZ / 底盘 / 球道 / 发射 / 测试`。
3. **共享方式**（KILLER QUEEN 用的是链接共享 ✅ `permission=ANONYMOUS_ACCESS`）：
   - 队内：`Share` → 加队员账号，给 Edit；
   - 对外展示/求助：开 Anonymous access（只读链接），**但先确认没有电机参数、个人信息、比赛策略注释**；
   - 不要把比赛文档设成 public 可搜索（公开=全世界可见）。
4. **命名**：文档名用 `赛季-机器人代号-版本`（如 `BIOBUZZ-R1`）；Part Studio 用中文功能名（`云台大齿轮` 就比 `Part Studio 5` 好一万倍——见 §7.7 的命名问题清单）。
5. **备份**：每周 `Export` 一次整机 STEP + BOM CSV 存本地网盘；Onshape 是云软件，**比赛现场网络不可靠时，没有本地备份=没有图纸**（⚪ 一般经验，但 20106 必须当硬约束执行）。

### 1.4 建议的 30 天学习路线（20106 可用）

| 周 | 目标 | 练习物 | 验收 |
|---|---|---|---|
| 第 1 周 | 草图 + 拉伸 + 圆角 + 打孔 + 导出 DXF | §8 麦轮侧板 | 全约束草图（黑线）、DXF 能在激光切割场打开 |
| 第 2 周 | mate + 子装配 + BOM | 把侧板 + goBILDA 电机 + 轮子装成麦轮模块 | 4 个 mate 内完成，干涉检查 0 碰撞 |
| 第 3 周 | 变量/配置 + 逆向小零件 | 复刻 §7.2 云台大齿轮、§7.3 餐桌轴承 | 特征数 ±2 内复刻，尺寸与草图数据一致 |
| 第 4 周 | 逆向一个真实子装配 | 16095 的 `intake 轮组` 或 12527 的 `麦轮+108t齿轮` | 输出参数表 + 原生重建 + BOM 对照 |

---

## 2. 草图与约束纪律（10 条硬规矩）

### 2.1 先看真实队伍的草图有多"重"

我从「车体」Part Studio 的 80 个草图里统计了约束数量（✅ 来源 `features.json`，脚本 `assets/onshape/tools/analyze_features.py`）：

| 草图 | 曲线数 | 约束数 | 其中构造线 | 尺寸类约束 |
|---|---|---|---|---|
| `侧视图`（#1，整机侧向骨架） | 76（线 53/圆 19） | **217** | 19 | DIAMETER 9 + DISTANCE 31 + ANGLE 1 |
| `内侧侧板`（#2） | 95（线 31/圆 57） | **237** | 44 | DIAMETER 27 + DISTANCE 29 |
| `顶板1`（#7） | 59（线 19/圆 37） | 124 | 21 | DIAMETER 8 + DISTANCE 14 |
| `blocker-v2`（#123） | 26（线 9/圆 13） | 65 | 2 | RADIUS 2 |
| `草图 32`（#117，长尾细节） | 105（线 96/圆 7） | 217 | 2 | — |

**结论**：真实工程图不是"随手画几根线再拉伸"，而是**一张骨架草图 200+ 个约束**。新手看到这里应该明白：Onshape 的功夫 80% 在草图。

### 2.2 十条纪律（每条后面是"为什么"和"数据里怎么体现"）

1. **先定原点与基准**：原点放在装配基准点（底盘中心/轴心/台面中心）。云台大齿轮的草图圆心就在 `(0,0)` ✅——所有回转件的中心都在原点。
2. **一张草图只表达一个意图**：外形一张、孔系一张、减重一张。电池盒 6 个特征里用了 **2 张草图**：`草图 1` 外形+外轮廓孔，`草图 2` 内部孔位 ✅。别把 20 个孔和外形画在同一张草图里。
3. **对称用几何约束，不用手算坐标**：`顶板1` 有 25 个 MIRROR 约束，`内侧侧板` 有 30 个 EQUAL、`舵机板` 有 32 个 MIRROR ✅——左右对称靠约束自动维持。
4. **能用阵列就不手画**：`云台大齿轮` 草图 2 用 `CIRCULAR_PATTERN` 约束 4 个孔 ✅；`车体` 草图 17/草图 32 也用了 CIRCULAR_PATTERN。手画 4 个孔 = 以后改间距要改 4 次。
5. **孔位优先用"标准图案"**：goBILDA/M4 体系下常见孔 = Ø4.2（M4 间隙孔，机器人实训通用）+ 16mm 图案（§6 证据）；草图里 `r=2.1`（Ø4.2）出现频率最高 ✅（云台小齿轮、电池盒、车体内外侧板都能读到）。
6. **欠约束要清零**：Onshape 草图里黑线=全约束、蓝线=欠约束（✅ 官方：[Working with constraints](https://cad.onshape.com/help/Content/Sketch/working_with_constraints.htm)）。提交前必须"全黑"。
7. **过约束要敢删**：出现"冲突"提示时，先删掉重复的尺寸/重合，不要点点"接受"了事；常用技巧是把一条尺寸改成"参考（driven）"。
8. **构造线当辅助**：真实数据里 `内侧侧板` 44 条构造线（95 条里占 46%）✅——中心线、对称轴、螺栓圆全是构造线。构造线不参与拉伸，只帮你约束。
9. **变量驱动尺寸**：板厚、孔距、轮径这种"会变的"用变量或配置，不要写死。官方：[Variables](https://cad.onshape.com/help/Content/PartStudio/variable.htm)。（本数据里没读到变量表，无法证明作者用了变量——⚪ 这点是 20106 应该比他们做得更好的地方。）
10. **草图名和尺寸名都要有意义**：`顶板1`、`坡道底面1`、`球道铝柱打孔` 是好的；`草图 32` 是坏的（见 §7.7）。

### 2.3 一张图记住约束顺序（新手照这个顺序点）

```
原点/基准面 → 外形大轮廓（矩形/圆） → 对称/重合约束 → 主尺寸（长宽/半径）
→ 孔位基准（第一个孔：尺寸定位） → 阵列/镜像 → 孔尺寸（Ø） → 检查全黑
```

**常见错误**：先画孔再画外形（外形一动孔全跑）；用"固定（Fix）"约束代替尺寸（改图就崩）；把尺寸标在两条本应重合的线上（过约束）。

---

## 3. 零件建模的 12 个常用特征（FTC 用法与坑）

「车体」PS 的特征类型统计（✅）：**草图 80、拉伸 79（NEW 24 / ADD 9 / REMOVE 46）、圆角 35、镜像 3、倒角 2、扫掠 1、轻量化（Part Lightening）2、自定义特征 1**。下面 12 个特征按"FTC 用不用得上"排序：

| # | 特征（英文） | FTC 典型用途 | 关键操作 | 常见坑 | 本数据证据 |
|---|---|---|---|---|---|
| 1 | Extrude 拉伸 | 板件、支架、凸台 | 选草图区域→New/Add/Remove/Intersect→盲孔/到面/到体 | 忘了选"合并范围"；减料拉伸选错方向 | 79 个；REMOVE 46 次 ✅ |
| 2 | Fillet 圆角 | 去应力集中、3D 打印件、防止割手 | 选边→半径；切线延伸 | 半径太大相邻边互相吃掉；用圆角代替倒角做装配导向 | 35 个 ✅ |
| 3 | Chamfer 倒角 | 轴端导向、螺栓孔口、3D 打印第一层 | Equal offsets / 角度距离 | 与圆角混用导致重建失败 | 2 个（1 个被抑制）✅ |
| 4 | Sketch 草图 | 一切的基础 | 约束优先 | 欠约束/过约束 | 80 个 ✅ |
| 5 | Linear/Circular Pattern 阵列 | 孔阵、减重孔、齿轮齿 | 特征阵列 or 面阵列 | 阵列后原件改尺寸不更新（选错对象） | 车体多张草图用 CIRCULAR_PATTERN ✅ |
| 6 | Mirror 镜像 | 左右对称件（左右侧板、bumper） | 面/实体镜像；**优先"派生镜像"跨 Part Studio** | 镜像了但孔没镜像；镜像后另存副本导致两份代码 | 3 个 PART 镜像 ✅ + `Part Studio 1-Mirrored` 是派生镜像 ✅ |
| 7 | Sweep 扫掠 | 弯管、异形加强梁、皮带护罩 | 路径 + 截面 | 路径有尖角/自交 | 1 个（`扫掠 1` #31）✅ |
| 8 | Revolve 旋转 | 轮毂、轴套、法兰、垫片 | 旋转轴 + 截面 | 截面没过轴/自交 | 本数据 0 个（说明这队用拉伸+阵列替代了回转件）⚪ |
| 9 | Shell 抽壳 | 3D 打印外壳、电池盒减重 | 选面→厚度 | 抽壳后圆角全崩（先抽壳后圆角） | 元数据未读到，但 `电池盒` 是 3 块拉伸板拼的 ✅ |
| 10 | Loft 放样 | 异形风道、发射管渐变段 | 多截面 | 截面方向不一致扭麻花 | 本数据 0 个 ⚪ |
| 11 | Boolean 布尔（拉伸 Add/Remove/Intersect） | 打孔、开槽、合并实体 | Onshape 没有独立布尔按钮，用拉伸/分割代替 | 两个实体没合并却以为合并了 | REMOVE 46 次 = 大量布尔 ✅ |
| 12 | Wrap / Thicken / Split | 贴字、钣金加厚、拆分打印件 | 面→包裹/加厚；分割实体 | Wrap 对曲率要求高 | 本数据 0 个 ⚪ |

**补充：Onshape 的两个"现代特征"**（真实队伍已经在用）：
- **Part Lightening / 轻量化**（`lighteningGen`，✅ `features.json` #119 被抑制、#170 生效）：在实体上自动生成减重肋/挖空。渲染图 `fig_partstudio_isometric.png` 里顶部的三角桁架肋就是它的产物（⚪ 视觉判断，非官方标注）。
- **Derived（派生）**（✅ 官方 [derived.htm](https://cad.onshape.com/help/Content/PartStudio/derived.htm)）：把另一个 Part Studio 的零件/草图引进来，母版改了子版自动更新；`侧板打孔` 的第 1 个特征就是派生（§7.4）。

> 〔心智模型 #6：先原型后 CAD，参数化再固化〕——特征选择要服务于"会改"：预计会改尺寸的用变量/配置，预计会改形状的用派生，预计左右对称的用镜像；只有"一次性的外壳"才允许自由建模。

---

## 4. 装配与 Mate 策略

### 4.1 Mate 的正确打开方式

Onshape 的装配不是"把零件摆到位"，而是**先给零件定义 Mate Connector（局部坐标系），再用 mate 约束两个 Mate Connector 的相对运动**（✅ 官方：[Mates](https://cad.onshape.com/help/Content/Assembly/mates.htm)、[Mate Connector](https://cad.onshape.com/help/Content/PartStudio/mate_connector.htm)）。

| mate 类型 | 自由度 | FTC 典型用法 |
|---|---|---|
| Fastened（固定） | 0 | 板与板、电机座与底盘、齿轮与轴（要绝对锁死） |
| Revolute（转动） | 1 | 轮轴、云台、扳机、摇臂 |
| Slider（滑动） | 1 | 升降 intake、线性导轨、弹仓 |
| Planar（平面） | 3 | 只要求贴合面的临时定位 |
| Parallel / Ball / Cylindrical | 多 | 调试用；最终装配尽量收敛到 fastened/revolute/slider |

**三条实战纪律**：
1. **先固定底盘**：把底盘第一个零件设为固定（或 fasten 到原点），否则整个装配会飘。
2. **一个零件最多 2 个 mate**（一个定位置 + 一个定姿态）；超过 2 个通常是重复约束，会让装配变脆。
3. **给转动副加限位**（Limits）：舵机云台/俯仰没有限位就会在仿真里转 360°，实车会把线扯断。

### 4.2 子装配策略（用真实数据说话）

KILLER QUEEN 有 24 个装配 ✅（`elements.json`），命名结构非常值得学：

```
车体 (b8e0464a902e2ad569e5fc9c)          ← 顶层，BOM 67 行
├─ 上抛shooter (1) / 上抛shooter           ← 发射子系统（子装配）
├─ 电池盒 (338eb77bbbec3f3bee4a8b9f)      ← 可整体快拆
├─ 带齿轮裸电机 v3:1 / v3:2               ← 同一个电机的两个配置!
├─ 摩擦轮 v2:1                             ← 发射轮组
├─ 右侧板:1 (9818fd88872a0596ccdbfe9f)     ← 侧板装配（板+孔+柱）
├─ Assembly 1 / 2 / 3
└─ 1600-0412-0008 (For Servoblock) v2      ← goBILDA 舵机座装配
```

**学到的招**：
- **电机/舵机/轮子各自做成子装配**，顶层只放"机构"——改电机型号只改一个子装配，BOM 自动更新。
- **`带齿轮裸电机 v3:1` 与 `v3:2` 并存**：一个装配对应一种减速比（`:1`/`:2` 是 Onshape 复制时的序号后缀），用**复制+配置**表达"同件不同版本"，而不是在同一装配里塞两个实例。
- `(1)` 后缀（如 `上抛shooter (1)`）是**复制出的实例副本**：好处是能单独改；坏处是 BOM 里会出现两份、改母版不同步——这就是导入型文档 BOM 混乱的根源之一（附录 B）。

*（原配图未收录：上抛 shooter 子装配；原路径 `assets/onshape/fig_asm_shooter.png`）*

> 图：`上抛shooter` 子装配的等轴测渲染——两块侧板夹住发射轮组，这是"子装配 = 一个可独立测试/替换的机构"的典型样子。**渲染来源：匿名 shadedviews API。**

### 4.3 干涉检查与爆炸图（每次提交必做）

- **Interference**：右键装配树 → Interference，检查零件互相穿插；真实队伍常见的翻车点（云台扫到 shooter、轮子蹭 bumper）都能提前发现。
- **Explode view**：装配 → Explode，出装配爆炸图给"装配工"看；官方 BOM 面板里也能导出 BOM。
- **装配不是越全越好**：整机装配在弱电脑上会卡，建议"顶层只放子装配 + 关键件"，细节在子装配里做。

---

## 5. 配置 / 变量 / 衍生 / FeatureScript / 版本 / BOM / 工程图 / 导出

这一节是"把能画的图变成能造、能改、能协作的工程"的分水岭。FTC 队伍最容易忽略的恰恰是这一节。

### 5.1 变量（Variable）：把"会变的数"集中到一个地方

- 官方定义（✅）：Variable 是 Part Studio 里的**一个特征**，定义后可在尺寸表达式里引用；**它的位置在特征树里很重要**——必须先建变量、后建用它的特征（[Variable](https://cad.onshape.com/help/Content/PartStudio/variable.htm)）；变量表（[Variable table](https://cad.onshape.com/help/Content/PartStudio/variable_table.htm)）可以集中查看/修改。
- 20106 建议的"底盘变量表"（示例值，非实测）：

| 变量名 | 示例值 | 用途 | 依据 |
|---|---|---|---|
| `plateT` | 3 mm | 铝板/亚克力板厚 | 激光切割常用 3mm（⚪ 经验值，按实际采购改） |
| `m4Clear` | 4.2 mm | M4 间隙孔 | 草图里 `r=2.1` 出现频率最高 ✅；goBILDA 16mm 图案用 M4 🟡 |
| `shaftClear8` | 8.2 mm | 8mm 轴过孔 | 8mm REX 轴（BOM 有 2 根 43mm 与 300/320mm）✅ |
| `brgOD14` | 14.2 mm | 14mm 外径轴承座孔 | BOM：1611 法兰轴承 8×14×5 ✅ |
| `grid` | 16 mm | 标准孔距 | goBILDA 16mm 图案 🟡 |
| `wheelDia` | 104 mm | 麦轮外径 | BOM：3625-0202-0104 104mm 麦轮 ✅ |

- 变量 vs 配置：变量是"一个文档里到处用的数"；配置是"同一套模型出多个变体"。官方专门有一节讲 [Part Studio and Assembly configurations](https://cad.onshape.com/help/Content/PartStudio/part_studio_and_assembly_configurations.htm)。

### 5.2 配置（Configurations）：同一套模型出多个变体

- 典型 FTC 用例：左/右件（镜像/翻面）、不同减速比、不同轮径、不同舵机型号、开/关某个特征（例如"是否开减重孔"）。
- 官方两种配置入口：**Part Studio 配置**（控制特征参数）和 **Assembly 配置**（控制实例显示/配合）；每张配置表可以单独管理（✅ 官方页）。
- **真实数据的对照**：KILLER QUEEN 里出现了 `带齿轮裸电机 v3:1` 与 `v3:2` 两个**独立装配**（✅ `elements.json`）——⚪ 推断作者用"复制+改名"而不是配置来管理两个版本。这对 20106 是反例：电机/轮径这种"以后一定换"的东西，用配置比复制好，否则 BOM 里会出现两份互不同步的件。

### 5.3 派生（Derived）：母版改，子版自动更新

- 官方（✅）：Derived 可把**另一个 Part Studio 的零件/草图/ Mate Connector** 引入当前 Part Studio（同文档或跨文档），并保持链接（[Derived](https://cad.onshape.com/help/Content/PartStudio/derived.htm)）；还支持"派生草图"。
- **真实证据 1**：`侧板打孔`（`9de15bb9322c20624999a6c1`）第 1 个特征是 `派生 1`，类型 `importDerived`；其参数里 Part Studio 引用的命名空间以 `e3dc932a29c50c7ce6849ea6` 开头（✅ `assets/onshape/evidence/features/side_plate_drill.json`）——而 `e3dc932a29c50c7ce6849ea6` 正是「车体」Part Studio 的元素 ID。⚪ 推断：**侧板先派生于车体，再在派生件上打孔**（先派生再加工，母版改动会同步到打孔件）。
- **真实证据 2**：`Part Studio 1-Mirrored`（`43e4d463caa7d28908c76cea`）整个 Studio 只有 1 个特征：`Derived mirror`（类型 `derivedMirror`）✅——这是**左右对称件**的标准做法：不要复制粘贴零件，用派生镜像。
- 三个 FTC 用法：① 打孔/开槽件派生自母件；② 左右件用派生镜像；③ 跨 Part Studio 引用基准草图（骨架）。
- 风险：派生是**文档依赖**，嵌套太深会导致"改 A 崩 D"；交付前要画一张"派生关系图"（谁依赖谁）。

### 5.4 FeatureScript 与自定义特征：真实队伍已经用它造齿轮

**数据发现**：`云台大齿轮`、`云台小齿轮`、`电机同步轮`、`底盘齿轮`、`intake&transit齿轮` 这 5 个 Part Studio 的第 1 个特征全部是 **`HTD Pulley 1`，featureType = `htdPulley`**，参数里能读到 `pitch=P3M`（3mm 节距）或 `pitch=P5M`（5mm 节距）、`tipFillet=true` ✅（来源：`assets/onshape/evidence/features/*.json`）。

- Onshape **原生特征里没有 `htdPulley`**（原生是 sketch/extrude/fillet/chamfer/mirror/sweep/loft/shell…，见 §3 的统计）→ ✅ 结论：这是**社区自定义 FeatureScript 特征**。
- 官方入口（✅）：[FeatureScript 文档](https://cad.onshape.com/FsDoc/)、[写一个 slot 特征教程](https://cad.onshape.com/FsDoc/tutorials/create-a-slot-feature.html)；在文档里加 `Feature Studio` 标签页即可写代码，原生特征本身也是用 FeatureScript 写的。
- FTC 的现实建议：
  - **值得用**：HTD 同步轮/链轮/齿轮这类"齿形难画、参数化价值高"的特征，找到可信的 FS 一次搞定，比自己手画 60 个齿靠谱；
  - **不要滥用**：一支队伍维护 1–2 个自定义特征即可；**必须记录 FS 来源**（哪一个文档/哪个人给的），否则把文档复制给别人时特征会失效或提示找不到 FeatureScript；
  - **共享前测试**：用"复制文档到另一个账号"验证自定义特征能否重建（KILLER QUEEN 被复制了 24 次 ✅，这类问题一定踩过）。

### 5.5 版本、分支与发布：给"能造"加一道锁

- 官方（✅）：版本（Version）是**只读快照**，分支（Branch）从某个版本分叉、以工作区结束；历史面板可对比版本/历史条目（[Versions and History](https://cad.onshape.com/help/Content/Document/versions_and_history.htm)）；发布（Release）有标准流程（[Typical Release Workflow](https://cad.onshape.com/help/Content/Release/typical_release_workflow.htm)）。
- 数据佐证（✅ `meta.json`）：三份文档里 12527 是"11-28 建立、当天改完"，KILLER QUEEN 从 10-07 改到 11-24——说明**公开 CAD 往往是某个版本快照**；学习者看到的不是"作者全部历史"。
- 20106 的版本规矩（直接抄）：
  1. 平时都在 **workspace** 里改；
  2. 每个里程碑建版本：`v0.1-底盘骨架`、`v0.2-麦轮`、`v1.0-第一版整机`；
  3. 要试"另一种方案"→ 从版本 **branch**，别在主线上冒险；
  4. 要发激光切割/3D 打印 → **先 Release**（拿到 revision 编号），让工厂/打印的人对着 revision 做，避免"图又变了"；
  5. 共享给别人的是 **version 链接**，不是 workspace 链接。

### 5.6 BOM：三份公开文档的 BOM 质量差距（本节最硬的证据）

Onshape 的 BOM 由装配自动生成（官方：[Working with the BOM Table](https://cad.onshape.com/help/Content/Assembly/working_with_the_bom_table.htm)）：行=顶层件/子装配，列是 item/quantity/part number/description/material/vendor 等，可排除零件、可加非几何条目（胶带、螺丝胶）。

我用三份 `bom.csv` 做了统计（✅ 数据：`data/onshape/*/bom.csv`）：

| 文档 | BOM 行数 | `partNumber` 有值 | `vendor` 有值 | `material` 有值 | 结论 |
|---|---|---|---|---|---|
| 16095 `overturn.step` | 115 | **1**（`am-5852`） | **0** | 1（自定义密度） | 只能当"零件清单"看，不能直接采购 |
| 12527 `12527-killerking` | 52 | **0** | **0** | 0 | 同上，且零件名来自 STEP 实体（`顶板:1__Body1`） |
| KILLER QUEEN | 67 | 20（goBILDA 料号） | 20（goBILDA） | 16（含密度 JSON） | **部分可采购**：20 种标准件能按料号下单 |

- 16095 的补救：`partNumber` 列几乎为空（仅 1 行 `am-5852`），但**零件名里塞了料号**（如 `1205 Series Dual Block Mount (1-5) - 2 Pack 1205-0001-0005` ✅ `16095/bom.csv` 第 5 行），人能读出来但软件不能。
- KILLER QUEEN 的可采购行示例（✅ `testrobot/bom.csv`）：`1611-0514-0008` 8mm×14mm×5mm 法兰轴承、`5203-2402-0019` 19.2:1 312RPM 电机、`3625-0202-0104` 104mm 麦轮、`3110-0002-0001` Pinpoint、`2302-0014-0048` 48T MOD0.8 齿轮……（完整 20 行见 §6.3）。
- **20106 的 BOM 标准**（建议直接写进队规）：

| 列 | 要求 | 自制件怎么填 |
|---|---|---|
| Part number | 外购件填官方料号；自制件填 `20106-0001` 自编号 | 自编号 + 版本 |
| Vendor | 填 `goBILDA` / `REV` / `Studica` / `自制` | `自制` |
| Description | 品名 + 关键规格（如 "8mm REX 轴 43mm"） | 图号 + 材料 + 工艺 |
| Material | 外购件可不填；自制件必填（6061/亚克力/PETG…） | 必填 |
| 自定义属性 | 板材厚度、表面处理、打印参数 | 在 Part Studio 里给实体加自定义属性，BOM 自动带出 |

### 5.7 工程图与导出：从屏幕到激光切割机

- 官方（✅）：工程图来自 Part Studio/Assembly，格式基于 DWG/DXF（[Drawings](https://cad.onshape.com/help/Content/Drawing/drawings.htm)、[Creating a Drawing](https://cad.onshape.com/help/Content/Drawing/creating_a_drawing.htm)）；导出支持零件/Part Studio/装配/草图，平板导出 DXF/DWG（[Exporting files](https://cad.onshape.com/help/Content/File/exporting_files.htm)）。
- **真实证据**：KILLER QUEEN 的 8 个 BLOB 里有 **2 个 DXF**：`左侧板(1).dxf`、`右侧板(1).dxf` ✅（`elements.json`，元素 `11bff40df3e464665ef38cdd`、`7d0672eb8c73d02f446b1eb1`）——**这就是"3D 建模 → 导出 DXF → 激光切割"的完整证据链**；另外 6 个 STEP 是外购件/子装配的导入源（`REV-31-1152.step`、`上抛shooter.step`、`intakeA面.step`、`intakeB面.step`）。
- FTC 常用导出对照：

| 用途 | 格式 | 要点 |
|---|---|---|
| 激光切割平板件 | **DXF**（从平板面右键导出） | 1:1、检查孔数/单位 mm、封闭轮廓、断开处补线 |
| 3D 打印 | STL | 单位 mm；检查水密；打印方向决定支撑 |
| 给别人看/备份 | STEP | 整机或子装配；无损 |
| 评委/文档 | PDF（工程图/爆炸图） | 标关键尺寸、装配序号 |
| BOM | CSV | Onshape BOM 面板导出 |

### 5.8 文档结构与命名规范（含真实文档的问题）

KILLER QUEEN 的 40 个 Part Studio 里，**28 个有中文功能名**（`车体`、`云台大齿轮`、`电池盒`、`侧板打孔`…），**12 个是系统默认名**（`Part Studio 1/2/…/13`）✅。我抽样读取了其中 20 个的特征树（含车体）：

| 类型 | 数量（抽样 20） | 例子（元素 ID） |
|---|---|---|
| 纯 STEP 导入（只有 `importForeign`） | 5 | `3217-0001-2501 parts`、`REV-31-1152 parts`、`intakeA面`、`intakeB面`、`上抛shooter (1) parts` |
| 导入 + 少量原生加工 | 2 | `Configurable Pulley…`（导入+打孔）、`intakeA面_翻转`（导入+镜像） |
| 派生 + 加工 | 1 | `侧板打孔`（派生车体后打孔，§7.4） |
| 派生镜像（只有 `derivedMirror`） | 1 | `Part Studio 1-Mirrored` |
| 全原生 | 11 | `车体`、`云台大齿轮`、`餐桌轴承`、`电池盒`、`电机同步轮`、`底盘齿轮`、`舵机垫片`、`底盘垫片`… |

**推荐的命名/结构规范（20106 版）**：

```
文档：BIOBUZZ-R1
├─ 00_参数与基准        ← 变量表、骨架草图（整车坐标）
├─ 01_底盘              ← 每块板一个 PS 或一个多实体 PS
├─ 02_intake           ← 子装配 + 零件 PS
├─ 03_球道/发射        ← 同上
├─ 04_电控/走线        ← 只放包络体（不建细节）
├─ 90_标准件缓存        ← 每季导入一次 goBILDA/REV 件，供派生引用
└─ 99_装配总装          ← 顶层装配 + BOM + 工程图
```

- 命名格式：`<子系统>-<件名>-<材料/工艺>`，例：`底盘-左侧板-6061t3`、`球道-导轨-3D打印`。
- **禁用**：`Copy 1`（用配置或派生镜像）、`Part Studio N`（当天就能忘）、`最终版/最最终版`（用版本号）。
- 每个 PS 开头放一个 `#_name` 或说明特征（KILLER QUEEN 的车体 PS 第 0 个特征就是自定义特征 `#_name` ✅——⚪ 用途未知，但这个"树顶放一个说明/参数入口"的习惯值得学）。

---

## 6. FTC 标准件生态：哪些该建、哪些该导入

> 核心原则（〔心智模型 #5：可制造性优先 DFM〕）：**外购标准件永远导入，永不手画；自制件永远自建，且孔位按标准件尺寸反推。**

### 6.1 三大体系速查（🟡 社区资料 + ✅ 本数据 BOM 交叉验证）

| 体系 | 关键规格 | 孔/紧固 | 本数据证据 |
|---|---|---|---|
| **goBILDA** | 48mm U-channel、8mm 网格/16mm 方图案、8mm REX 轴、HTD 3mm 皮带、8mm 链轮 | M4 螺钉，Ø4.2 间隙孔 | BOM 20 行 goBILDA 料号 ✅；草图 `r=2.1`（Ø4.2）出现最多 ✅；`r=7.1`（Ø14.2）对应 8×14×5 法兰轴承 ✅ |
| **REV（DUO/ION）** | 15mm 方管（M3）、2mm 聚碳酸酯板带 8mm 网格图案 | M3 | 本数据仅 1 个 REV STEP（`REV-31-1152`）✅，其余以 goBILDA 为主 |
| **Studica** | 提供 STEP 文件下载，可用 Onshape 打开 | 视件而定 | 本数据未用（BOM 无 Studica 行）✅ |

> goBILDA 规格出处（🟡）：gm0 手册 goBILDA 章节（"48mm aluminum U-channels…8mm grid with 16mm square clocked slots…M4 screws, 8mm pitch chain, HTD 3 belt"）与 goBILDA 官方产品页（"four M4 threaded holes on the goBILDA® 16mm square pattern"）。**这些是社区/供应商文本，不是 FIRST 规则；采购前以官网图纸为准。**

### 6.2 该建 vs 该导入（决策表）

| 类别 | 例子 | 做法 | 理由 |
|---|---|---|---|
| **电机/舵机** | goBILDA 5203 Yellow Jacket、2000 系列舵机、AXON MAX | **导入 STEP**（或从官方 library 插入） | 尺寸公差只有厂家知道；自建=孔位必错 |
| **轴承/轴/齿轮/轮子** | 1611 轴承、8mm REX 轴、MOD0.8 齿轮、104mm 麦轮 | **导入**；齿形**用自定义特征**（如 `htdPulley`）或导入 | 齿形手画必错；本数据用 `htdPulley` FS ✅ |
| **结构件** | 1120 U-channel、1201/1204/1205 mount、1119 shaft beam | **导入**（goBILDA STEP） | 孔位是标准图案 |
| **电控** | Control Hub、Expansion Hub、Pinpoint、电池 | **导入包络体**（简化到外轮廓也行） | 只为占位/走线，不需要内部细节 |
| **自制板件** | 侧板、顶板、bumper、铲子、球道、挡板 | **自建** | 这是队伍自己的设计价值 |
| **3D 打印件** | 电机座、垫片、导向块、传感器支架 | **自建** | 需要和标准件配合，且打印公差要自己控 |
| **垫片/小连接件** | 底盘垫片、摇臂垫片、舵机垫片 | 自建（2–3 个特征的小 PS）✅ 本数据 `底盘垫片`(2 特征)、`摇臂垫片`(3 特征)、`舵机垫片`(2 特征) | 便宜、可快速改 |

### 6.3 KILLER QUEEN BOM 里的 goBILDA 标准件（✅ 直接可抄的采购清单）

来源：`data/onshape/testrobot/bom.csv`（料号、描述、数量都是原文）。**注意：数量是该测试车用量，20106 按自己方案重算。**

| 料号 | 品名（BOM 原文要点） | 数量 | 在 FTC 里干什么 |
|---|---|---|---|
| 5203-2402-0019 | 5203 行星电机 19.2:1，312 RPM，8mm REX 轴 | 4 | 底盘驱动 |
| 5203-2402-0001 / 0003 | 5203 行星电机 3.7:1，1620 RPM，8mm REX 轴 | 2 | 发射轮/快速机构 |
| 2000-0025-0003 | 2000 系列双模式舵机（25-3） | 3 | 云台/俯仰/扳机 |
| 3625-0202-0104 | 104mm 麦轮（左/右旋各 2） | 4 | 底盘 |
| 3613-4008-0048 | GripForce Gecko 轮 48mm（8mm REX 孔） | 12 | intake/传送 |
| 1611-0514-0008 | 法兰轴承 8×14×5mm | 22 | 全车轴承座 |
| 1309-0016-0008 | Sonic Hub（8mm 孔） | 2 | 轮毂 |
| 2302-0014-0048 / 0060 | MOD0.8 齿轮 48T / 60T（14mm 孔） | 1 / 2 | 传动 |
| 2303-4008-0020 | MOD0.8 钢小齿轮 20T（8mm REX 孔） | 1 | 传动 |
| 2305-0025-0040 | MOD0.8 舵机齿轮 40T（25T 花键） | 1 | 舵机输出 |
| 3217-0001-2501 | Compact ServoBlock（43mm 宽，H25T） | 3 | 舵机座 |
| 1201-0043-0002 / 1204-0002-0001 / 1205-0001-0005 | Quad Block Mount / 角码 / Dual Block Mount | 2 / 3 / 6 | 结构连接 |
| 1120-0004-0120 | U-channel（4 孔，120mm） | 1 | 结构 |
| 1119-0041-0328 | Shaft Beam（41 孔，328mm） | 2 | 长梁 |
| 1516-4008-0960 / 1501-0006-0060 | 8mm REX 支柱 96mm / M4 六角柱 6mm | 3 / 1 | 支撑/垫高 |
| 3110-0002-0001 | Pinpoint 里程计 | 1 | 定位 |
| 2106-4008-0430 | 8mm REX 轴带 E 卡簧 43mm | 1 | 短轴 |

> 上表的价值：**20106 要做"改造现车"时，可以直接拿这张表对照自己的库存**，看哪些件已经有了、哪些要补（这比看渲染图猜件靠谱）。完整原始数据见 `data/onshape/testrobot/bom.csv`。

### 6.4 孔距公差速查（从真实草图反推）

| 配合 | 孔径建议 | 证据 |
|---|---|---|
| M4 螺钉过孔 | Ø4.2（`r=2.1`） | 云台小齿轮 4 孔、电池盒 10+ 孔、车体内外侧板 ✅ |
| 8mm 轴过孔 | Ø8.2–8.5（`r=4.25` 出现在车体草图 61） | 车体 `草图 61` r=4.25 ✅；轴规格见 BOM ✅ |
| 14mm 外径轴承座 | Ø14.2（`r=7.1`） | 云台小齿轮、车体多张草图 ✅；轴承 8×14×5 ✅ |
| 螺栓圆（R50.5） | 4×Ø6.2 或 4×Ø5.2 | 云台大齿轮 Ø6.2、餐桌轴承 Ø5.2 ✅ |
| 标准图案 | 16mm | goBILDA 🟡；电池盒孔位 8/16mm 间距 ✅ |

---

## 7. 真实案例逐条解读（5 棵原生特征树 + 203 特征主案例）

### 7.0 案例选择与判据

先看这台"教材车"长什么样——**KILLER QUEEN 测试车**（flower intake + turret + shooter 同台验证，作者在 CD 帖 #4 说明"板件设计成易于改装和装配"✅ `data/cd/525608/thread_525608.md`）：

*（原配图未收录：KILLER QUEEN 整机等轴测；原路径 `assets/onshape/fig_robot_isometric.png`）*

> 图：KILLER QUEEN「车体」装配的等轴测渲染——前部是铲子式 intake，中部是云台/球道，后部是上抛 shooter。**渲染来源：Onshape 匿名 shadedviews API（`render_ass_isometric.png` 裁剪）；这是真实的公开 CAD，不是示意图。**

*（原配图未收录：KILLER QUEEN 整机顶视；原路径 `assets/onshape/fig_robot_top.png`）*

> 图：同车顶视图——能看清底盘框架里的桁架式减重肋（§7.1 的 `Part Lightening` 特征产物）、中央云台开口、以及下方悬挂展开的板件。**渲染来源同上。**

**原生特征树** = 特征列表里能看到 `newSketch` / `extrude` / `fillet` 等建模步骤；**导入型** = 整个 Part Studio 只有 `importForeign`（STEP 导入）。本报告读了 20 棵特征树（19 棵现场用匿名 API 拉取 + 车体 203 特征来自已有 dump），挑出下列案例（全部 ✅ 一手数据）：

| 案例 | 元素 ID | 特征数 | 类型构成 | 为什么选它 |
|---|---|---|---|---|
| A「车体」 | `e3dc932a29c50c7ce6849ea6` | **203** | 草图 80/拉伸 79/圆角 35/镜像 3/倒角 2/扫掠 1/轻量化 2/自定义 1 | 整机级原生建模范式 |
| B 云台大齿轮 | `439487e0a0e60b1ca1eed2b7` | 7 | FS 1/草图 2/拉伸 3/倒角 1 | "FS 生成系列件 + 原生法兰"范式 |
| C 餐桌轴承 | `6e60a3f5d25a98937af742f5` | 6 | 草图 3/拉伸 3 | 用拉伸+孔自制传统"标准件" |
| D 侧板打孔 | `9de15bb9322c20624999a6c1` | 5 | 派生 1/草图 1/拉伸 3 | 派生（derived）范式 |
| E 电池盒 | `acf51fc1931d1c49a6b244a3` | 6 | 草图 2/拉伸 3/圆角 1 | 小型钣金/打印件范式 |
| F 同步轮族 | `135c2096b8a6cb9f31ede2aa` 等 4 个 | 7–9 | FS 1/草图 2–3/拉伸 3–4/倒角 1 | 模板化批量出件 |

*（原配图未收录：8 个 Part Studio 的特征类型构成；原路径 `assets/onshape/fig_feature_type_compare.png`）*

> 图：8 个 Part Studio 的特征类型构成（自绘，数据来源见附录 A）。**一眼看出两种范式**：车体是"大而全"的整机 PS；而齿轮/同步轮/垫片是"FS + 5~9 个原生特征"的小零件 PS——这两类零件的建模策略完全不同（§7.1 vs §7.6）。

---

### 7.1 案例 A：「车体」Part Studio —— 203 个特征怎么组织

*（原配图未收录：203 特征地图；原路径 `assets/onshape/fig_feature_map_chassis.png`）*

> 图：把 203 个特征按树顺序画成格子（蓝=草图、绿=拉伸、橙=圆角、紫=镜像、棕=倒角、青=扫掠、红=轻量化、灰=自定义）。红框=被抑制（#11/#73/#119），品红框=当前 ERROR（13 个）。**自绘，非官方截图。**

*（原配图未收录：车体 Part Studio 等轴测；原路径 `assets/onshape/fig_partstudio_isometric.png`）*

> 图：车体 Part Studio（多实体）的等轴测渲染——注意顶部的**三角桁架减重肋**（`Part Lightening` 特征产物，⚪ 视觉判断）；下方散落的是同 PS 里的其他板件实体。**渲染来源：匿名 shadedviews API。**

*（原配图未收录：车体 Part Studio 顶视；原路径 `assets/onshape/fig_partstudio_top.png`）*

> 图：同一 Part Studio 的顶视图——**一个 Part Studio 里同时躺着十几块板件**，这是"单 PS 多实体"范式的直接证据（§7.1.2 讨论其利弊）。**渲染来源同上。**

**总体统计（✅ `features.json`）**：203 特征、`isComplete=true`；拉伸 79 个中 **NEW 24 / ADD 9 / REMOVE 46**——减料（REMOVE）比新建还多，说明这是一棵"先造实体、再疯狂打孔/切槽"的树，符合"先壳体后细节"的建模顺序。特征状态：OK 178、ERROR 13、WARNING 8、INFO 4。

#### 阶段 A（#0–#23）：骨架与底板

| 序 | 特征 | 类型 | 数据要点（✅） | 意图（⚪） |
|---|---|---|---|---|
| 0 | `#_name` | 自定义 FS | 参数含 `shape=Cube`、`gLoc=Top`、`BELT3/BELT5/CHAIN25/CHAIN35` 等开关 | 树顶的"参数/骨架入口"（无法读到源码，不推断功能） |
| 1 | `侧视图` | 草图 | **76 曲线 / 217 约束 / 19 条构造线**；半径含 18.7/22.5/24/36/36.25/52/94.5/129 mm | **整机侧向骨架**：轮心、底盘高度、俯仰角、发射口高度都在这张草图 |
| 2 | `内侧侧板` | 草图 | 95 曲线 / 237 约束 / 44 构造线；Ø4.2 孔 30 个、Ø14.2 孔 7 个、Ø27 孔 2 个 | 底盘内层侧板 + 全车孔位 |
| 3 | `外侧侧板` | 草图 | 42 曲线 / 121 约束；PROJECTED 13 次（投影引用） | 外层侧板，孔位投影自内层 |
| 4–5 | `拉伸 1`、`拉伸 2` | 拉伸 ×2 | 都是 NEW | 见 §7.1.1 的"左右/内外分层" |
| 6 | `顶视图` | 草图 | 30 曲线 / 70 约束 / 20 个 MIRROR | 平面布局骨架 |
| 7 | `顶板1` | 草图 | 59 曲线 / 124 约束 / 25 个 MIRROR；含 16 个 Ø4.2 孔、4 个 Ø6.3 孔、Ø115/Ø140 大圆（r=57.5/70） | 顶板：中心大孔（Ø140 = 餐桌轴承外径 ⚪） |
| 8 | `电池板` | 草图 | 28 曲线 / 51 约束 / 12 PROJECTED | 电池仓底板 |
| 9–10 | `拉伸 3`、`拉伸 4` | 拉伸 ×2 | NEW | 出板 |
| 11 | `拉伸 5` | 拉伸 | **被抑制** ⚠️ | 废弃方案留在树里 |

**读法要点**：作者不是"先建一个零件再建下一个"，而是**先画整车骨架（侧视图/顶视图），再让每一块板从骨架投影/引用**（草图里大量 `PROJECTED` 约束：内侧侧板 10 次、顶板 25 次 MIRROR、舵机板 4 次等）。这就是"**Top-down（自顶向下）骨架驱动**"的实战版，也是这棵树能在 203 特征规模下不崩的原因。

#### 阶段 B（#24–#41）：坡道 / 球道 + 扫掠大梁

| 序 | 特征 | 要点（✅） | 意图（⚪） |
|---|---|---|---|
| 24 | `中间侧板` | 84 曲线/186 约束；半径 1.6–19.2mm | 底盘中间隔板 |
| 25 | `圆角 4` | EDGE 圆角 | 收边 |
| 26 | `拉伸 10` | NEW | 出板 |
| 28 | `草图 1` | 10 曲线/29 约束（20 个 PROJECTED） | 投影定位 |
| 29 | `大梁` | 14 曲线/35 约束 | 斜撑大梁截面 |
| 30–31 | `拉伸 11`（REMOVE）→ `扫掠 1`（NEW） | 先切槽、再沿路径扫掠 | **异形加强梁**（整车唯一扫掠） |
| 32 | `切割` | 11 曲线/30 约束 | 切断/开槽 |
| 33 | `球道铝柱打孔` | 15 曲线/37 约束；Ø4.2 孔 7 个 | 球道铝柱安装孔 |
| 34–39 | 拉伸 12/13/15/16 | 全部 REMOVE | 球道开口、避让 |
| 40–41 | `倒角 1`、`圆角 3` | 收边 | — |
| 42 | `舵机板` | 62 曲线/150 约束；32 个 MIRROR；Ø4.2 孔 13 个 | 舵机安装板 |

#### 阶段 C–F（#42–#202）：长尾细节、减重、镜像

- **#63 起进入"长尾"**：60 个自动命名草图（`草图 1`…`草图 61`）+ 大量 REMOVE 拉伸，逐个解决"孔会不会干涉""线缆能不能过""球会不会卡"——**这才是真实工程的工作量**：前 20% 特征定架构，后 80% 特征做细节。
- **#117 `草图 32`**：105 曲线/217 约束，是全树最复杂的草图；紧邻 **#119 轻量化特征**（被抑制）——⚪ 推断它是减重肋的驱动草图。
- **#119 / #170 `Part Lightening - #ribs Ribs`**：`lighten=MANUAL`，一个被抑制、一个生效 ✅。渲染图（`fig_partstudio_isometric.png`）顶部的三角桁架肋就是这类特征的视觉效果（⚪ 视觉判断）。
- **#166 / #186 / #202 镜像 1/2/3**：`patternType=PART`（实体镜像），其中 **#166 当前 ERROR** ✅。镜像放在最后 = "先建一侧，再整体镜像另一侧"，省掉一半工作量。
- **#31 扫掠 1**：参数 `profileControl=NONE`、`twistType=TURNS`、`trimEnds=true` ✅。

#### 7.1.1 命名与建模习惯问题（真实数据，值得全队引以为戒）

| 问题 | 证据（✅） | 后果 | 正确做法 |
|---|---|---|---|
| 60/80 草图是 `草图 N` 自动名 | `features.json` | 三个月后没人知道哪张图管什么 | 建草图时立刻命名（动词+对象：`打-轴承孔`） |
| 拉伸编号乱序（`拉伸 40` 在 `拉伸 23` 前） | #49 是拉伸 40、#51 是拉伸 23 | 说明插入/重排过，无法按编号追踪 | 命名而不是依赖自动编号 |
| 13 个 ERROR + 8 WARNING 未清理 | `featureStates` | 打开就是一堆黄/红，新人不敢动 | 提交前清零（用回滚条逐段查） |
| 3 个被抑制特征留在树里（#11、#73、#119） | `suppressed=true` | BOM/渲染与直觉不符 | 要么删除，要么在名字前加 `[废弃]` |
| 多实体默认名 `Part 10/11/12/14/16/17/18` 进了 BOM | `testrobot/bom.csv` 中来自「车体」PS 的 18 行 | 采购/装配看不懂 | 给每个实体在 PS 里命名（Part properties → name） |
| `Copy 1` 副本（`intakeB面 Copy 1`、`电机同步轮 Copy 1`） | `elements.json` | 改母版不同步 | 用配置/派生镜像 |

#### 7.1.2 范式结论：203 特征的"单 Part Studio 多实体"到底好不好？

| 维度 | 单 PS 多实体（KILLER QUEEN 车体） | 多 PS 拆分（推荐给 20106） |
|---|---|---|
| 骨架驱动 | 强：一张骨架草图驱动所有板 | 需要"参数/骨架 PS + 派生"才等价 |
| 修改速度 | 快：全在一个树里，回滚即改 | 要跨 PS 改，慢一点 |
| 新人可读性 | 差：203 特征没法快速定位 | 好：一个子系统一个 PS |
| 装配/BOM | 所有实体自动在同一装配里 | 需要手动插入零件 |
| 风险 | 一处报错影响全树；BOM 出现 `Part N` | 边界清晰，可并行 |

**给 20106 的建议**：采用**混合式**——"1 个骨架 PS（变量+基准草图）+ 每块板/每个子系统 1 个 PS + 派生引用骨架 + 顶层装配"。既能享受参数化联动，又不会变成 203 特征的"黑箱"。

---

### 7.2 案例 B：云台大齿轮（`439487e0a0e60b1ca1eed2b7`，7 个特征）

*（原配图未收录：云台大齿轮渲染；原路径 `assets/onshape/fig_ps_turntable_big_gear.png`）*

> 图：云台大齿轮的等轴测渲染——外圈为带齿/带法兰的环，环上有 4 个均布小孔（对应下表 #5 的 4 个 Ø6.2 孔）。**渲染来源：Onshape 匿名 shadedviews API；分辨率有限，仅作形状佐证。**

逐特征解读（全部 ✅，数据：`assets/onshape/evidence/features/turntable_big_gear.json`）：

| # | 特征名 | 类型 | 数据（✅） | 意图（⚪） |
|---|---|---|---|---|
| 0 | `HTD Pulley 1` | 自定义 FS | `pitch=P3M`、`tipFillet=true` | 用 FS 一次生成 HTD 3mm 齿形带轮 |
| 1 | `草图 1` | 草图 | 两个同心圆：**r=72.5 mm（Ø145）**、**r=45 mm（Ø90）**，圆心在原点 | 法兰/轮缘（外径 145，内孔 90） |
| 2 | `拉伸 1` | 拉伸 | `operationType=ADD`、`endBound=BLIND` | 把圆环加到带轮上（单侧法兰） |
| 3 | `拉伸 2` | 拉伸 | `ADD` + `oppositeDirection=true` + `startOffset=true` | 反向再加一层 = **两侧挡边/双法兰** |
| 4 | `倒角 1` | 倒角 | `chamferType=EQUAL_OFFSETS`、`tangentPropagation=true` | 轮缘口倒角（装配导入 + 去毛刺） |
| 5 | `草图 2` | 草图 | **4 个 Ø6.2 mm 孔**，圆心在 (±35.709, ±35.709)；另有构造圆 **R50.5** | 打孔草图：4 个孔正好落在 **R50.5 mm 螺栓圆**上（35.709×√2=50.5） |
| 6 | `拉伸 3` | 拉伸 | `REMOVE` + `oppositeDirection=true` | 切穿 4 个孔 |

**从这 7 个特征学到的 3 件事**：
1. **FS 特征当"零件发生器"**：齿形由 `HTD Pulley` 生成，后面的草图/拉伸只负责"接口"（法兰、孔）——这是最快、最不容易错的同步轮建模法；
2. **对称/均布孔用"位置数学"**：4 个孔在 45° 方向、距离中心 50.5mm，作者直接写 `±35.709`（= 50.5/√2）。**更规范的做法**：画一个孔 + 圆形阵列（4×90°），改螺栓圆半径只改一个尺寸；
3. **倒角要在打孔前**（#4 在 #5 前）——否则倒角会把孔口也削掉。

**与餐桌轴承的关联（⚪ 推断但几何支持）**：餐桌轴承（§7.3）的内圈孔也在 **R50.5**，两者从几何上可以同轴螺栓连接；但匿名 API 读不到 mate，**未验证**。

---

### 7.3 案例 C：餐桌轴承（`6e60a3f5d25a98937af742f5`，6 个特征）

*（原配图未收录：餐桌轴承渲染；原路径 `assets/onshape/fig_ps_turntable_bearing.png`）*

> 图：餐桌轴承（懒苏珊）渲染——两个同心环叠出的盘状件。**渲染来源：匿名 shadedviews API。**

| # | 特征名 | 类型 | 数据（✅） | 意图（⚪） |
|---|---|---|---|---|
| 0 | `草图 1` | 草图 | 圆 r=70（Ø140）、r=57.5（Ø115） | 外圈环 |
| 1 | `草图 2` | 草图 | 圆 r=57.5、r=45（Ø90） | 内圈环 |
| 2 | `拉伸 1` | 拉伸 | NEW | 出第一层环 |
| 3 | `拉伸 2` | 拉伸 | ADD（带 startOffset） | 叠第二层（形成台阶） |
| 4 | `草图 3` | 草图 | 25 曲线/59 约束/17 构造线；**8 个 Ø5.2 孔**：4 个在 R50.5（±35.709,±35.709），4 个在 R63.75（0/±63.75 方向）；构造圆 R50.5、R63.75 | 内外两圈螺栓孔 |
| 5 | `拉伸 3` | 拉伸 | REMOVE + oppositeDirection | 切穿孔 |

**解读**：这是一支队伍**用 6 个原生特征从零"造"了一个转盘轴承**（而非导入外购件）。CAD 里没有对应的外购轴承 BOM 行（✅ BOM 中无 "lazy susan/turntable bearing" 条目，只有 `6e60a3f5` 这个自制件名 `Part 1`），说明这是他们自己设计的旋转副基座：Ø140 外圈、Ø115 中圈、Ø90 内圈 + 两圈 M5 孔。⚪ 推断：中间层与外层之间实际可能夹了钢珠/滑环或直接干摩擦滑动，**无法从 CAD 数据确认是否外购了轴承**。

**教学价值**：这是"**标准件思维**"的反例正面教材——当买不到合适尺寸时，用 2–3 个拉伸环 + 1 张孔草图就能做出功能件；但注意：自制转盘轴承的摩擦/间隙必须实测（〔心智模型 #7 测试驱动〕），不能只看 CAD 好看。

---

### 7.4 案例 D：侧板打孔（`9de15bb9322c20624999a6c1`，5 个特征）——派生范式

*（原配图未收录：侧板打孔渲染；原路径 `assets/onshape/fig_ps_side_plate_drill.png`）*

> 图：侧板打孔件的渲染——一块带多个圆孔、边缘缺口和异形开口的平板。**渲染来源：匿名 shadedviews API。**

| # | 特征名 | 类型 | 数据（✅） | 意图（⚪） |
|---|---|---|---|---|
| 0 | `派生 1` | 派生（`importDerived`） | `newUI=true`、`placement=AT_ORIGIN`、`includeMateConnectors=true`；Part Studio 引用命名空间 `ee3dc932a29c50c7ce6849ea6::mdf87064845ceabfa1aefafd3` | 从「车体」Part Studio 派生侧板（母版改 → 这里自动改） |
| 1 | `草图 1` | 草图 | 7 曲线/18 约束；**Ø30 孔 ×1**（r=15，圆心 (194,173) mm）、**Ø27 孔 ×2**（r=13.5，圆心 (434.84,105.42)、(388.24,98.61) mm）；另有多条斜线构成异形缺口 | 在派生平板上开 3 个大孔 + 异形缺口 |
| 2 | `拉伸 1` | 拉伸 | REMOVE + oppositeDirection | 切穿 |
| 3 | `拉伸 2` | 拉伸 | REMOVE + oppositeDirection | 切穿（第二个切口） |
| 4 | `拉伸 3` | 拉伸 | REMOVE + oppositeDirection | 切穿（第三个切口） |

**这是全文最值得 20106 抄的一个范式**：
```
建车体（母版，含所有板件）
   └─ 派生到「侧板打孔」→ 只做减法（开孔/开槽）
        └─ 母版尺寸一变，打孔件自动跟着变
```
- 注意 `派生 1` 的 `placement=AT_ORIGIN`：派生实例与原点对齐——**做派生件时最省事的定位方式**（前提是母版里零件位置本来就对）。
- 三个 `拉伸 REMOVE` 而不是一张草图一次切：⚪ 作者可能分批切不同深度/方向；**更规范**的做法是同一深度能合并的切口合并，减少特征数。

---

### 7.5 案例 E：电池盒（`acf51fc1931d1c49a6b244a3`，6 个特征）

*（原配图未收录：电池盒 Part Studio 渲染；原路径 `assets/onshape/fig_ps_battery_box.png`）*

*（原配图未收录：电池盒装配渲染；原路径 `assets/onshape/fig_asm_battery_box.png`）*

> 图上：电池盒 Part Studio（3 个实体：底槽 + 两端挡板）。图下：电池盒装配（`338eb77bbbec3f3bee4a8b9f`）的渲染，能看到盒子与电池仓的相对关系。**渲染来源：匿名 shadedviews API。**

| # | 特征名 | 类型 | 数据（✅） | 意图（⚪） |
|---|---|---|---|---|
| 0 | `草图 1` | 草图 | **29 曲线 / 77 约束 / 4 构造线**；Ø4.2 圆 10 个（2 个构造，实孔 8）+ Ø4.0 孔 4 个；坐标范围 x≈57.25→105.25（48mm 宽）、y≈-57.32→59.68（117mm 长）；含 3 个 R3 圆角 | 电池盒底板外形 + 安装孔（48mm 宽与 goBILDA U-channel 内宽一致 🟡） |
| 1 | `拉伸 1` | 拉伸 | NEW | 底板/侧壁 |
| 2 | `草图 2` | 草图 | 11 曲线/33 约束；Ø4.2 孔 ×2、Ø4.2 构造孔 ×1 | 内部隔板/侧板孔 |
| 3 | `拉伸 2` | 拉伸 | NEW | 第二块实体 |
| 4 | `拉伸 3` | 拉伸 | NEW | 第三块实体 |
| 5 | `圆角 1` | 圆角 | EDGE | 收边（打印/手不割） |

**解读**：
- 电池盒是**三块板拼的盒体**（3 个 NEW 拉伸 → 3 个实体），BOM 里对应 `电池盒` 子装配（3 个零件）✅；
- 孔位分布：x 方向 61.249/69.249/85.249/93.249/103.249 → **8/16mm 间距**，正是 goBILDA 网格（🟡 体系 + ✅ 实测坐标）；y 方向 59.682 与 -57.318 相差 117mm（电池长度方向）；
- ⚪ 这些孔是给"电池盒绑带/挡板/底盘连接"预留的阵列，具体用途无法从 CAD 确认。

---

### 7.6 案例 F：HTD 同步轮族（4 个 Part Studio，同一套模板）

| Part Studio | 元素 ID | 特征数 | FS 节距 | 轮缘草图（✅ mm） | 关键孔 |
|---|---|---|---|---|---|
| 云台小齿轮 | `135c2096b8a6cb9f31ede2aa` | 7 | P3M | 圆 r=25（Ø50）、r=7.1（Ø14.2） | 4×Ø4.2，圆心 ±8（R11.31） |
| 电机同步轮 | `1e9b7f582e1bcbae43926fa2` | 7 | P3M | 圆 r=15.5（Ø31） | 六角孔（7 条 60° 直线）+ 拉伸 REMOVE |
| 底盘齿轮 | `c29cc2b91e0004de9a1dc69b` | 9 | **P5M** | 圆 r=20（Ø40） | 六角孔 + Ø15.1 通孔（r=7.55） |
| intake&transit齿轮 | `77ab5d56f1dd390956823674` | 7 | P3M | 圆 r=10.5（Ø21） | 六角孔 |

**同一套"五步模板"**（✅ 从 4 棵树归纳）：

```
① HTD Pulley（FS 生成齿形，选 P3M/P5M）
② 草图：轮缘外圆 + 中心孔（同心于原点）
③ 拉伸 ADD（有时反向再加一层，形成挡边）
④ 倒角（齿顶/轮缘口）
⑤ 草图：六角孔/螺栓孔 → 拉伸 REMOVE
```

- `电机同步轮` 的 `拉伸 2` 用 `startOffsetBound=ENTITY`（拉伸到某个面），说明作者会**用"到面"而不是写死深度** ✅——这是好习惯（板厚变了不用改深度）。
- **六角孔**（草图 2 的 7 条线方向为 0.5/0.866 即 60°）：⚪ 推断是配合六角轮毂/锁紧件的防转孔，或是给 3D 打印嵌件的六角座；**无法从匿名数据确认**。
- 这些小件的特征数只有 7–9 个，**非常适合作为 20106 的第一批"完整复刻"练习**：特征少、可验证（尺寸能对）、覆盖 FS/草图/拉伸/倒角/切除五类操作。

*（原配图未收录：电机同步轮与底盘齿轮渲染；原路径 `assets/onshape/fig_ps_motor_sync_pulley.png`）*

*（原配图未收录：底盘齿轮渲染；原路径 `assets/onshape/fig_ps_chassis_gear.png`）*

> 图：`电机同步轮`（上）与 `底盘齿轮`（下）的等轴测渲染。小零件在 `shadedviews` 里占比太小，放大后分辨率有限，**只作"是圆形带轮/带六角孔"的形状佐证**；精确尺寸以 §7.6 表中的草图数据为准。**渲染来源：匿名 shadedviews API。**

---

### 7.7 五个可复用建模套路（本文提炼）

1. **骨架草图驱动**：整车先画侧视图/顶视图（200+ 约束），后续板件投影引用（§7.1 阶段 A）。
2. **单 Part Studio 多实体出板件**：24 个 NEW 拉伸一次出全车板件，省装配（§7.1），但必须给实体命名（§7.1.1）。
3. **派生 + 减法**：母版只建一次，打孔/开槽件用 Derived 派生（§7.4），左右件用 Derived mirror（§5.3）。
4. **自定义 FS 生成系列件**：齿轮/同步轮用一个 `htdPulley` 特征覆盖 4 个零件（§7.6），不要手画齿。
5. **镜像收尾**：所有对称结构在特征树末尾用 PART 镜像（§7.1 阶段 E/F），保证左右一致。

> 〔心智模型 #3 流水线思维〕这 5 个套路的共同点：**把"重复劳动"交给软件（阵列/镜像/派生/FS），把"设计判断"留给人。** 203 个特征里真正体现设计意图的可能只有前 40 个，其余是工程细节——这也是为什么"看别人的 CAD 要会跳读"。

---

## 8. 从零建一个 FTC 零件：麦轮侧板分步教程

> 目标：**90 分钟内从零建出一块能拿去激光切割的侧板**，并体会"约束优先、阵列代替手画、导出即生产"的完整闭环。
> 这是教学示例件（不是 KILLER QUEEN 图纸复刻）；尺寸中的 **16mm 孔距 / Ø4.2 孔 / Ø14 轴承座** 来自真实数据与 goBILDA 体系（✅ 见 §6.4），**整板 120×80 是示例值**，20106 按自己的轮距改。

*（原配图未收录：示例侧板尺寸图；原路径 `assets/onshape/fig_tutorial_side_plate.png`）*

> 图：本教程要建的侧板尺寸图。自绘示意；7×4=28 个 Ø4.2 孔（16mm 间距）、2 个 Ø14 轴承座、1 个 Ø8.2 过轴孔、四角 R3。

### 8.0 零件定义（先把参数写下来，别一边画一边想）

| 参数 | 值 | 说明 |
|---|---|---|
| 外形 | 120 × 80 × 3 mm | 3mm 6061 铝板或亚克力（教学用亚克力） |
| 坐标系 | **板中心 = 原点**，板面 = XY 平面 | 方便后续装配 mate 对齐 |
| 标准孔 | 28 × Ø4.2 mm，16mm 间距 | X 方向 7 个（-48 ~ +48），Y 方向 4 个（-24 ~ +24） |
| 轴承座 | 2 × Ø14 mm，圆心 (-24,0) 与 (24,0) | 装 goBILDA 1611 法兰轴承（8×14×5）✅ |
| 过轴孔 | 1 × Ø8.2 mm，圆心 (0,32) | 8mm REX 轴穿过（BOM 有 8mm REX 轴 ✅） |
| 圆角 | 4 × R3 | 激光切割/搬运安全 |
| 左右件 | 2 件，镜像 | 用派生镜像或镜像特征（§5.3） |

### 8.1 步骤 1：建文档与 Part Studio（2 分钟）

1. `Create → Document`，命名 `BIOBUZZ-R1`；在文档里 `Create → Part Studio`，重命名为 **`底盘-麦轮侧板-6061t3`**（这就是 §5.8 的命名规范）。
2. 确认单位：文档右下角单位切到 **mm**（默认 mm，但务必确认）。
3. **不要**在"原点"上放零件：先想清楚"这块板的原点要跟谁对齐"——这里是"板中心"，因为装配时板中心就是轮轴中点。

### 8.2 步骤 2：外形草图（10 分钟）

1. 选 **Front** 基准面 → `Sketch`；
2. 用 **中心矩形（Center rectangle）**，第一点放**原点**，第二点随便拉 → 自动产生对称约束（左右、上下）；
3. 标尺寸：宽 **120**、高 **80**（一条尺寸链即可，中心矩形自带对称）；
4. 用 **草图圆角**工具给 4 个角打 **R3**（在草图里做，比拉伸后再 fillet 稳，因为 R3 在 DXF 里就是真实轮廓）；
5. 检查：草图所有线变**黑色**（全约束）。有蓝线 → 补重合/对称/尺寸，别用 Fix。

**常见错误**：用"矩形"而不是"中心矩形"→ 后面加对称约束很痛苦；先画圆角再标尺寸 → 圆角吃掉角点尺寸。**顺序：形状 → 约束 → 尺寸 → 圆角。**

### 8.3 步骤 3：孔系草图（25 分钟，本节是重点）

新建第二张草图（同基准面）。**不要**手画 28 个圆，用"画 1 个 + 阵列"：

1. 画第一个 **Ø4.2** 孔：圆心放在 **(-48, -24)**（= 距左边 12、距下边 16，与图一致）；
   - 标注：圆心到左边缘 12、到下边缘 16（两条定位尺寸），直径 Ø4.2；
2. 选中这个圆 → **线性阵列（Linear pattern）**：
   - 方向 1：X 轴，数量 **7**，间距 **16**；
   - 方向 2：Y 轴，数量 **4**，间距 **16**；
   - 得到 28 个孔（阵列在草图里做，改孔距只改一个数）；
3. 画 **Ø14** 轴承座 ×2：圆心 (-24,0) 与 (24,0)；
   - 约束：圆心与**水平中心线重合**；两个圆**相等（Equal）**；再标"到原点距离 24"和直径 14；
4. 画 **Ø8.2** 过轴孔：圆心 (0,32)，标尺寸（从原点向上 32）+ 直径；
5. 全选 → 检查是否**全黑**；保存。

**常见错误表（本节高频）**：

| 错误 | 现象 | 修正 |
|---|---|---|
| 手画 28 个孔 | 改孔距要改 28 次，且容易漏 | 画 1 个 + 线性阵列 |
| 用"移动/平移实体"摆孔 | 尺寸链断裂，无法参数化 | 用尺寸约束定位第一个孔，其余靠阵列 |
| 两个轴承孔分别标直径 | 改一个另一个不变 | 加 Equal 约束后只留一个直径尺寸 |
| 圆心与中心线只"看起来对齐" | 缩放后漂移 | 加重合（Coincident）约束 |
| 草图里混入构造圆的实线 | 导出 DXF 多出切割线 | 构造线勾选 `Construction` |

### 8.4 步骤 4：拉伸（3 分钟）

- `Extrude` → 选外形区域（如果孔和外轮廓在两张草图，**分别**拉：外形 → 实体，孔 → REMOVE）；
- 拉伸类型 **Symmetric / Midplane**、厚度 **3 mm** → 实体关于原点对称（装配时不用偏移）；
- 若用"草图轮廓一次拉完"，注意选的是**带孔的整个区域**：Onshape 会自动把内环当孔挖掉（这就是"草图区域"的威力）。

### 8.5 步骤 5：实体与属性（5 分钟）

1. 特征树里右键实体 → **Rename**：`侧板-L`（**别留 `Part 1`**，见 §7.1.1）；
2. **Material**：选 6061 铝合金（密度 2700 kg/m³；KILLER QUEEN BOM 里 goBILDA 铝件的材质就是 `Aluminum - 1060`，密度 2700 ✅——用哪个牌号不影响装配，写清楚即可）；
3. 加**自定义属性**：`工艺=激光切割`、`板厚=3`、`图号=20106-0001`（BOM 会自动带出，见 §5.6）。

### 8.6 步骤 6：导出 DXF（5 分钟）

1. 选中板的一个**平面** → 右键 → `Export as DXF/DWG`；
2. 单位选 **mm**、比例 **1:1**、勾选"包含所有孔"；
3. 用 DXF 查看器打开检查：轮廓闭合、28+2+1 个孔、无多余线；
4. 交付给激光切割前，**在 DXF 里放一个 100mm 标尺线**——这是防"切割场单位搞错"的最便宜保险（⚪ 实战经验）。

### 8.7 步骤 7：左右件（5 分钟）

三种做法，按推荐顺序：
1. **派生镜像**（最推荐，真实队伍用法 ✅ §5.3）：新建 `Part Studio` → `Derived` → 选 `侧板` → 勾选 **Mirror** → 得到 `侧板-R`，母版改了自动更新；
2. **镜像特征**：在同一 PS 里 `Mirror` → 选实体 → 选 **Right 基准面**（注意实体的镜像不是草图镜像）；
3. 复制文档/零件（最差，会产生两份不同步的代码，§7.1.1 的问题）。

### 8.8 步骤 8：装配 mate（20 分钟）

1. 新建 `Assembly`，插入 `侧板-L`、`侧板-R`、2 个麦轮、2 个 5203 电机；
2. 先 **Fasten** 侧板-L 到原点（或固定）；
3. 用 **Mate connector** 把侧板-R 与侧板-L 对齐（选两个 Ø14 轴承座孔中心）；
4. 轮轴用 **Revolute**，电机用 **Fastened**；
5. 跑 **Interference**，确认 0 干涉；保存版本 `v0.1-麦轮模块`。

### 8.9 进阶变体：电机座（3D 打印 / 折弯）

电机座的难点不是画形状，而是**孔位**。正确做法：

1. **先导入 goBILDA 5203 电机 STEP**（或从官方库插入）——不要凭记忆画电机孔；
2. 在电机座的 Part Studio 里 `Derived` 或插入电机实例 → **投影（Project）电机安装孔到草图** → 打孔；
3. 结构：底板（按 16mm 图案打 Ø4.2，连到底盘）+ 两块立板（Ø14 轴承座 + 电机轴让位孔）+ R2 圆角；
4. 3D 打印孔径补偿：Ø4.2 → 打 **Ø4.4**（FDM 收缩+装配余量，⚪ 经验值，需试打验证）；壁厚 ≥4mm（承力件）；
5. 打印方向：**层纹垂直于受力方向**放平（电机座通常侧放打印，让轴承受力沿层内方向，⚪ 经验）。

---

## 9. 逆向建模 SOP：拿到导入装配/渲染图/BOM 之后怎么重建

这是把 W2/W3/W4 的"看懂"变成"会做"的桥。**适用对象**：16095/12527 这种导入型整机，或任何只有 STEP/渲染图的公开 CAD。

### 9.0 六步 SOP（每步有交付物）

| 步 | 动作 | 工具 | 交付物 | 验收 |
|---|---|---|---|---|
| 0 | **素材盘点**：elements / BOM / 渲染 / 特征树 / 帖子 | `onshape_client.py` 或浏览器 | 素材清单 + 缺口清单 | 每类素材有/无写清楚 |
| 1 | **参数表**：用标准件标定比例，反推关键尺寸 | 渲染 + BOM + 测量 | `参数表.csv`（轮径/轴距/板厚/角度/孔距） | 每个尺寸标"实测/标准件/估算" |
| 2 | **骨架草图**：三视图 + 关键坐标 | Onshape 草图 | `00_骨架` Part Studio | 全约束、尺寸与参数表一致 |
| 3 | **分件建模**：板件/回转件/打印件 | Part Studio + 派生 | 每个子系统 1 个 PS | 特征树命名规范、无 ERROR |
| 4 | **装配 mate**：先固定底盘，子装配分层 | Assembly | 顶层装配 + 子装配 | 干涉 0、自由度与实物一致 |
| 5 | **验证**：BOM 对比 + 渲染对比 + 尺寸抽样 | BOM/渲染 | `验证报告.md`（差异清单） | 差异逐条有解释 |
| 6 | **文档化**：命名/版本/BOM 属性/README | Onshape | 版本 `v1.0` + BOM CSV | 别人能照你的图造出来 |

### 9.1 用标准件当"比例尺"（逆向的核心技巧）

STEP 不可下载（16095/12527 的 blob 端点 403 ✅，见 01 证据基线），只有渲染图 → **必须先标定比例**：

1. 在渲染图里找**已知尺寸件**：104mm 麦轮（BOM 3625-0202-0104 ✅）、48mm Gecko 轮（3613-4008-0048 ✅）、8mm 轴；
2. 量它在图上的像素尺寸 → 得到 **px/mm**；
3. 用同一个 px/mm 去量未知件（板长、孔距、角度）；
4. **误差控制**：同一张图里用 2 个以上标准件互相验证；跨图不要混用比例；估读误差 ±3% 以内可用，标注"估算"。

> 本报告没有做几何测量（W2/W3 会做）；但在过程中发现一个可用的免费标定源：**KILLER QUEEN 的原生特征树里有大量精确草图坐标**（如云台大齿轮 R50.5、餐桌轴承 Ø140），可以用来校准对两家整机渲染图的目测比例（⚪ 方法建议）。

### 9.2 建模顺序（从骨架到零件，千万不要从零件开始）

```
骨架 PS（三视图草图 + 变量）
   ├─ 底盘 PS（板件多实体，派生骨架）
   ├─ 子系统 PS（intake/shooter/云台）
   └─ 标准件 PS（goBILDA 件导入，供装配引用）
        ↓
     装配（子装配 → 顶层）
        ↓
     验证（干涉 + BOM + 渲染对比）
```

### 9.3 用匿名 API 读公开 Onshape 文档（本报告的方法，可复现）

- 端点（✅ 实测 200）：`GET /api/v6/documents/{did}`（元信息）、`/documents/d/{did}/w/{wid}/elements`（元素清单）、`/assemblies/d/{did}/w/{wid}/e/{eid}/bom`（BOM）、`/partstudios/d/{did}/w/{wid}/e/{eid}/features`（特征树）、`/{assemblies|partstudios}/d/{did}/w/{wid}/e/{eid}/shadedviews`（PNG 渲染）；
- 端点（❌ 401/403）：装配定义（mates）、质量属性、parts、blob/STEP/GLTF 下载——**所以拿不到几何体，只能"渲染 + 草图坐标 + BOM"反推**（与 01 证据基线一致）；
- 工具：`research/mechanical/tools/onshape_client.py`（本次用它拉取 19 棵特征树 + 10 张渲染，约 29 次请求）；复现命令：

```powershell
$py = 'python'
# 拉一棵特征树
& $py -c "import sys; sys.path.insert(0,'research/mechanical/tools'); import onshape_client as oc, json; print(json.dumps(oc.get_features('testrobot', eid='439487e0a0e60b1ca1eed2b7')['features'][:2], ensure_ascii=False)[:500])"
# 渲染一张图
& $py research\mechanical\tools\onshape_client.py render testrobot 439487e0a0e60b1ca1eed2b7 --kind partstudios --view isometric --out research\mechanical\assets\onshape\x.png
```

- **学生用不写代码的办法**：直接把公开链接丢进浏览器（需登录 Onshape 账号），用 UI 打开 Part Studio → 拖回滚条 → 用测量工具，比 API 直观得多；**对匿名文档不要试图下载 STEP**（403），也不要尝试登录/绕过权限（违反使用条款，也违反本任务非目标）。
- 请求礼仪：单任务 ≤60 次请求、每次间隔 ≥1s（本次共约 30 次，脚本里 `time.sleep(1.2)`）。

### 9.4 验证清单（重建完成后必做）

- [ ] 特征树无 ERROR/WARNING；被抑制特征已清理
- [ ] 关键尺寸与参数表一致（±0.5mm 或 ±1%）
- [ ] BOM 行数与原件对得上（差异要能解释：简化了标准件？少了螺丝？）
- [ ] 装配干涉 0；运动副自由度和实物一致（云台能转、扳机能动）
- [ ] 渲染图与原件同角度对比（形状/比例/孔位）——本指南的 `fig_ps_*` 可以直接当对照图
- [ ] 命名/版本/BOM 属性符合 §5.8 规范

---

## 10. 检查表（建模 12 条纪律 + 提交前 10 项检查）

### 10.1 建模 12 条纪律（打印贴在电脑边）

1. **先骨架后零件**：整机先画三视图/骨架草图，零件从骨架投影（§7.1）。
2. **草图全黑再退出**：蓝线=欠约束，冲突=过约束，必须清零（§2）。
3. **一张草图一个意图**：外形、孔系、减重分开（§2）。
4. **阵列/镜像代替手画**：孔阵用特征阵列、左右件用镜像/派生镜像（§5.3、§8.3）。
5. **尺寸全部给草图**：不要用"移动实体"凑位置。
6. **标准件永远导入**：电机/轴承/齿轮/轮子不手画（§6.2）。
7. **会变的东西用变量/配置**：板厚、孔距、轮径不写死（§5.1、§5.2）。
8. **派生优先于复制**：母版一份，打孔件/左右件派生（§5.3）。
9. **圆角/倒角放在特征树后段但要早于打孔收口**：避免吃掉孔口（§7.2）。
10. **拉伸用"到面/对称"而不是写死深度**（真实队伍做法 ✅ §7.6）。
11. **命名规范**：`子系统-件名-材料/工艺`，实体也要命名（§5.8、§7.1.1）。
12. **一处报错当场修**：ERROR 不许过夜（真实数据 13 个 ERROR 的教训 ✅）。

### 10.2 提交前 10 项检查（每次建版本/发切割前）

- [ ] 1. 特征树无红/黄；无被抑制的残留特征（§7.1.1）
- [ ] 2. 所有草图全黑；无 Fix 约束（§2）
- [ ] 3. 变量/配置齐全，关键尺寸可用变量改（§5.1）
- [ ] 4. 实体/零件已命名，材质/自定义属性已填（§5.5、§8.5）
- [ ] 5. 装配 mate 完整、干涉 0、运动副有限位（§4）
- [ ] 6. BOM 已核对：数量、料号、供应商、自制件工艺（§5.6）
- [ ] 7. 平板件已导出 DXF（1:1，含 100mm 标尺）（§8.6）
- [ ] 8. 3D 打印件已导出 STL（水密、单位 mm）（§5.7）
- [ ] 9. 整机 STEP 已导出备份（比赛现场断网保险）（§1.3）
- [ ] 10. 已建版本（`vX.Y-说明`）并写清变更点（§5.5）

### 10.3 每周自查（3 条，队长执行）

1. 本周新增的特征里，有多少是"复制粘贴"来的？（应趋近 0，用派生/配置替代）
2. 打开文档，10 秒内能否找到"底盘侧板"？（命名与文件夹是否可用）
3. 把文档分享给一个新队员，他能否只靠特征树复述这块件怎么造的？（可维护性的最终测试）

---

## 11. 未解问题 + 下一步

### 11.1 未解问题（本指南的边界，后续工作流请接力）

| # | 问题 | 为什么没解决 | 谁能解决 |
|---|---|---|---|
| 1 | 云台大/小齿轮、底盘齿轮的 **HTD 齿数/节距圆** 未获取 | 匿名 API 只返回部分 FS 参数（`pitch=P3M/P5M`），齿数参数为空 | UI 打开文档看特征参数，或问作者 |
| 2 | 云台大齿轮与餐桌轴承是否真的在 **R50.5 螺栓圆**上连接 | 匿名读不到 mate（401） | 在 UI 里看 mates；或看 build thread/实拍 |
| 3 | 「车体」PS 的 **13 个 ERROR 特征** 原因 | 可能是快照版本问题，也可能模型本身报错 | 打开文档逐段回滚定位 |
| 4 | 底盘齿轮/intake 齿轮的**六角孔**用途 | 无 mate/无图纸 | 看实拍图/问作者 |
| 5 | 电池盒 3 个实体的装配关系 | 未读子装配 mates | W4（测试车拆解） |
| 6 | 40 个 Part Studio 中剩余 20 个是否原生 | 本报告抽样 20/40 | W4 用同一客户端补齐 |
| 7 | 16095/12527 的 STEP 无法下载 → **无法做几何测量** | blob 端点 403（官方限制） | W2/W3 用渲染+标准件标定 |
| 8 | 整机**质量/材质**无法统计 | BOM material 字段 47/67 行为空 | 用 goBILDA 官方单件质量 + 数量估算（标"估算"） |
| 9 | 变量/配置在真实文档中的使用情况 | 匿名 API 读不到变量表（变量是特征，可能在 features 里但未识别） | 打开 UI 看 Variable table |

### 11.2 下一步（对 20106 与后续工作流）

1. **本周**：照 §8 建 `侧板-L/R` → 导出 DXF → 激光切割 2 件 → 和 goBILDA 电机/轮子装成麦轮模块（这是最小可验证闭环）。
2. **下周**：照 §7.2/§7.3 复刻 `云台大齿轮` 与 `餐桌轴承`（各 6–7 个特征，最佳练习），并用 §7.6 的模板做一个 P3M 同步轮。
3. **本月**：照 §9 逆向 16095 的 `intake 轮组`（子装配，约 10–20 个件），产出参数表 + 原生重建 + 验证报告。
4. **给 W7（全流程）**：把 §8/§9 直接作为"CAD 阶段"的输入；建议在全流程里加一个"CAD 门禁"——不通过 §10.2 的 10 项检查，不许发切割。
5. **给 W6（AI 评估）**：本指南 §7 的 5 棵特征树是现成的"AI 读 CAD"评测样本；建议评分项：①能否列出特征顺序；②能否说出每个特征意图；③能否发现命名/报错问题；④能否按 §8 输出可执行步骤。
6. **给 W8（复核）**：本指南所有数字的来源都在附录 A，请按"随机抽 10 条 → 回原始 JSON/CSV 对账"的方式复核。

---

## 附录 A 证据索引

### A.1 元素 ID → 本报告用法

| 元素（名称） | 元素 ID | 类型 | 本报告位置 | 证据文件 |
|---|---|---|---|---|
| 车体 | `e3dc932a29c50c7ce6849ea6` | Part Studio | §7.1 | `data/onshape/testrobot/features.json` |
| 云台大齿轮 | `439487e0a0e60b1ca1eed2b7` | Part Studio | §7.2 | `assets/onshape/evidence/features/turntable_big_gear.json` |
| 云台小齿轮 | `135c2096b8a6cb9f31ede2aa` | Part Studio | §7.6 | `…/turntable_small_gear.json` |
| 餐桌轴承 | `6e60a3f5d25a98937af742f5` | Part Studio | §7.3 | `…/turntable_bearing.json` |
| 侧板打孔 | `9de15bb9322c20624999a6c1` | Part Studio | §7.4 | `…/side_plate_drill.json` |
| 电池盒 | `acf51fc1931d1c49a6b244a3` | Part Studio | §7.5 | `…/battery_box.json` |
| 电机同步轮 | `1e9b7f582e1bcbae43926fa2` | Part Studio | §7.6 | `…/motor_sync_pulley.json` |
| 底盘齿轮 | `c29cc2b91e0004de9a1dc69b` | Part Studio | §7.6 | `…/chassis_gear.json` |
| intake&transit齿轮 | `77ab5d56f1dd390956823674` | Part Studio | §7.6 | `…/intake_transit_gear.json` |
| Part Studio 1-Mirrored | `43e4d463caa7d28908c76cea` | Part Studio | §5.3 | `…/ps1_mirrored.json` |
| 车体（装配） | `b8e0464a902e2ad569e5fc9c` | Assembly | §4.2、§7 | `data/onshape/testrobot/bom.csv` |
| 上抛shooter | `718ba59e420acb6316fdd131` | Assembly | §4.2 | `assets/onshape/fig_asm_shooter.png` |
| 电池盒（装配） | `338eb77bbbec3f3bee4a8b9f` | Assembly | §7.5 | `assets/onshape/fig_asm_battery_box.png` |
| 右侧板 DXF | `7d0672eb8c73d02f446b1eb1` | BLOB | §5.7 | `elements.json` |
| 左侧板 DXF | `11bff40df3e464665ef38cdd` | BLOB | §5.7 | `elements.json` |

### A.2 数据/脚本/图片

| 路径 | 内容 |
|---|---|
| `data/onshape/testrobot/elements.json` | 96 元素清单（40 PS/24 Asm/24 BOM/8 BLOB） |
| `data/onshape/testrobot/features.json` | 车体 203 特征完整 JSON |
| `data/onshape/testrobot/bom.csv` | 67 行 BOM（20 行 goBILDA 料号） |
| `data/onshape/{16095,12527}/bom.csv` | 115 / 52 行 BOM（0 供应商） |
| `assets/onshape/evidence/feature_trees.md` | 本报告全部特征树摘要（含每特征的曲线/约束统计） |
| `assets/onshape/evidence/chassis_stats.txt` | 车体 203 特征统计（类型/操作/状态） |
| `assets/onshape/evidence/docs_org.md` | 三份文档组织对照原始统计 |
| `assets/onshape/evidence/sketch_geometry.txt` | 关键草图圆/线几何（mm） |
| `assets/onshape/evidence/features/*.json` | 19 棵现场拉取的特征树原始数据（+ 车体 `features.json`，可用 W8 复核） |
| `assets/onshape/tools/*.py` | 本次分析/绘图/拉取脚本（可复现） |

---

## 附录 B 三份文档组织对照

*（原配图未收录：三份文档组织对比；原路径 `assets/onshape/fig_doc_org_compare.png`）*

> 图：三份公开 CAD 的元素构成。自绘（数据：`elements.json`）。

| 维度 | 16095 `overturn.step` | 12527 `12527-killerking` | KILLER QUEEN |
|---|---|---|---|
| 元素总数 | 202 | 202 | 96 |
| Part Studio | **1**（`overturn parts`，仅 Import 1 + 草图 1 ✅ features=2） | **1**（`下沉云台精雕细琢-3 parts`，仅 Import 1 ✅ features=1） | **40**（抽样 20：11 全原生、5 纯导入、2 导入+加工、1 派生+加工、1 派生镜像） |
| Assembly | 100 | 100 | 24 |
| BOM 表 | 100 | 100 | 24 |
| BLOB | 1（`overturn.step`） | 1（`下沉云台精雕细琢-3.stp`） | 8（2 DXF + 6 STEP） |
| BOM 行数 | 115 | 52 | 67 |
| BOM 有料号/供应商 | 1 / 0 | 0 / 0 | 20 / 20 |
| 建立时间 | 2026-11-22 | 2026-11-28 | 2026-10-07 |
| 复制次数 | 0 | 4 | 24 |
| 适用场景 | 看布局、抄 BOM（人工）、视觉对标 | 同左 | **学建模、改件、生产** |

**结论**：公开 CAD 分两种——**展示型**（导入 STEP，装配齐全，BOM 不可采购）和**工程型**（原生特征，BOM 可采购，可改）。20106 要学的是后者；要抄结构时看前者；两者都要——先用展示型定架构，再用工程型学方法。

---

## 附录 C 图片来源清单

| 图片 | 内容 | 来源/生成方式 |
|---|---|---|
| `fig_robot_isometric.png` | KILLER QUEEN 车体装配等轴测 | Onshape 匿名 shadedviews（`render_ass_isometric.png` 裁剪）✅ |
| `fig_robot_top.png` | 车体装配顶视图（可见减重肋/云台开口） | 同上 ✅ |
| `fig_partstudio_isometric.png` | 车体 Part Studio 等轴测（可见减重肋） | 同上（`render_par_isometric.png`）✅ |
| `fig_partstudio_top.png` | 车体 Part Studio 顶视图（多实体布局） | 同上 ✅ |
| `fig_ps_turntable_big_gear.png` | 云台大齿轮 | 本次匿名渲染 ✅ |
| `fig_ps_turntable_bearing.png` | 餐桌轴承 | 本次匿名渲染 ✅ |
| `fig_ps_side_plate_drill.png` | 侧板打孔件 | 本次匿名渲染 ✅ |
| `fig_ps_battery_box.png` | 电池盒 Part Studio | 本次匿名渲染 ✅ |
| `fig_asm_battery_box.png` | 电池盒装配 | 本次匿名渲染 ✅ |
| `fig_asm_shooter.png` | 上抛 shooter 装配 | 本次匿名渲染 ✅ |
| `fig_ps_motor_sync_pulley.png` / `fig_ps_chassis_gear.png` | 电机同步轮 / 底盘齿轮（分辨率低，作形状佐证） | 本次匿名渲染 ✅ |
| `fig_feature_map_chassis.png` | 203 特征地图 | **自绘**（数据：features.json） |
| `fig_feature_type_compare.png` | 8 个 PS 特征类型构成 | **自绘**（数据：features.json + 拉取的特征树） |
| `fig_doc_org_compare.png` | 三文档组织对比 | **自绘**（数据：elements.json） |
| `fig_tutorial_side_plate.png` | 教程示例侧板尺寸图 | **自绘**（教学示例，非复刻） |

> 渲染注意事项：Onshape `shadedviews` 返回的 PNG 里模型占比很小，需要裁剪放大（`research/mechanical/tools/crop_renders.py`）；小零件放大后分辨率有限，故本报告对小零件只做"形状佐证"，尺寸以草图数据为准。

---

## 附录 D 参考链接汇总

**Onshape 官方（✅ 本次核实）**

- [Part Studios](https://cad.onshape.com/help/Content/PartStudio/part_studios.htm) · [Assemblies](https://cad.onshape.com/help/Content/Assembly/assembly.htm) · [Mates](https://cad.onshape.com/help/Content/Assembly/mates.htm) · [Mate Connector](https://cad.onshape.com/help/Content/PartStudio/mate_connector.htm)
- [Sketch basics](https://cad.onshape.com/help/Content/Sketch/sketch_basics.htm) · [Constraints](https://cad.onshape.com/help/Content/Sketch/working_with_constraints.htm) · [Extrude](https://cad.onshape.com/help/Content/PartStudio/extrude.htm) · [Derived](https://cad.onshape.com/help/Content/PartStudio/derived.htm)
- [Variables](https://cad.onshape.com/help/Content/PartStudio/variable.htm) · [Variable table](https://cad.onshape.com/help/Content/PartStudio/variable_table.htm) · [Configurations](https://cad.onshape.com/help/Content/PartStudio/part_studio_and_assembly_configurations.htm)
- [FeatureScript](https://cad.onshape.com/FsDoc/) · [FeatureScript 教程：slot](https://cad.onshape.com/FsDoc/tutorials/create-a-slot-feature.html)
- [Versions & History](https://cad.onshape.com/help/Content/Document/versions_and_history.htm) · [Release workflow](https://cad.onshape.com/help/Content/Release/typical_release_workflow.htm)
- [BOM Table](https://cad.onshape.com/help/Content/Assembly/working_with_the_bom_table.htm) · [Drawings](https://cad.onshape.com/help/Content/Drawing/drawings.htm) · [Creating a drawing](https://cad.onshape.com/help/Content/Drawing/creating_a_drawing.htm) · [Export](https://cad.onshape.com/help/Content/File/exporting_files.htm) · [Standard content libraries](https://cad.onshape.com/help/Content/Library/custom_standard_content_libraries.htm)

**生态/社区（🟡）**

- goBILDA 产品页（例：[1611 轴承](https://www.gobilda.com/1611-series-flanged-ball-bearing-8mm-id-x-14mm-od-5mm-thickness-2-pack/)）· [gm0 goBILDA 章节](https://github.com/gamemanual0/gm0/blob/73cc476c92faa46ae8550195b1b47f21607ba11f/source/docs/kit-and-hardware-guide/gobilda.rst)
- [REV ION Onshape 示例](https://docs.revrobotics.com/ion-build/onshape-examples/low-complexity) · [Studica CAD 资源](https://studica.ca/en/electronique-2-2)
- Chief Delphi 原帖：`data/cd/525608/thread_525608.md`（#4 KILLER QUEEN、#5/#9 整机 CAD、#7 杭州成绩）

---

> **给 20106 的最后一句话**：Onshape 只是个工具，本指南 90% 的内容其实是"工程习惯"——约束要全、命名要清、标准件要导入、会变的数要参数化、要能版本化交付。**把这五件事做到，你就能在 3 个月内追上 126 OPR 队伍的 CAD 水平；做不到，学再多特征也没用。**

---

## 修订记录

| 版本 | 日期 | 变更 |
|---|---|---|
| v1.0 | 2026-12-03 | 初版：基于 3 份公开 CAD 的匿名 API 数据 + 19 棵现场拉取特征树（+ 车体 203 特征）+ 16 张图 |
