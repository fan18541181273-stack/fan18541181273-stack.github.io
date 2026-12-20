# 05 · BIOBUZZ 车型库与公共 CAD 索引

> **交付**：W4 子智能体（w4-catalog）· 任务 A「KILLER QUEEN 测试车深拆」+ 任务 B「BIOBUZZ 公共车型/CAD 索引」
> 版本：v1.0 · 2026-12-03 · 配套数据：`data/cad_catalog.json`（40 条记录）· 图片：`assets/testrobot/`
> 证据约定：✅ 官方/源码/实测可复核 ｜ 🟡 社区/队伍自述 ｜ ⚪ 本报告推断（需在 20106 上重测）

---

## 0. 一句话结论

1. **KILLER QUEEN 是 12527/16095 的「机制验证平台」而不是比赛车**：96 个元素（40 Part Studio / 24 Assembly / 8 BLOB / 24 BOM），**原生特征占 96.9%**（40 PS 平铺 357 个特征里只有 11 个是导入特征），用一台样机同台验证 **flower intake + 餐桌轴承云台 + 上抛 shooter**——这正是「先原型、再整机」的工程范式样本。
2. **它的零件族直接延续到 12527 的杭州版整机 CAD**：`惯量轮`、`摩擦轮`、`带齿轮裸电机 v3`、`餐桌轴承 v4`、`电池盒 v9`、`48T/60T/20T` 齿轮等**同名零件**出现在 12527 整机 BOM 里——测试车 → 比赛机有可追溯的证据链（🟡 队方公开数据）。
3. **公共车型库里真正"整机级可学"的只有 5 个**：Robonauts **FTC Everybot 2026-27**（最完整、匿名可读、10 份 build manual）、**KILLER QUEEN**（原生建模教材）、**23619 Overture**（turret + 简洁 pollen 路径）、**stuy-HAL**（4 队联合主模型）、**12527/16095 整机**（导入型，可学架构/BOM 不可学建模）。其余多为子系统或空文档。
4. **重要校正（必须写进 20106 认知）**：16095 公开 CAD（`overturn.step`）是**上海站旧版机器人**；杭州 #1 打出 126 OPR 的是 11-22 仍在建的**新机**（升降 intake / 齿轮直驱 / 舵机云台 / 低矮 shooter），**新机 CAD 未公开**。
5. **可访问性统计**：本次匿名探测的 **12/12 个 Onshape 文档均可匿名读取（HTTP 200）**；但"可读"≠"完整"——4 个文档只有空装配/无 BOM（23414、21802-23481 等），1 个（23619）只读到顶层子系统引用。外部探测共约 90 次只读 GET、单请求间隔 ≥1.2s，**未登录、未写入、未猜测权限**。

---

## 目录

- [1. 任务 A：KILLER QUEEN 测试车深拆](#1-任务-akiller-queen-测试车深拆)
  - [1.1 文档元信息与数据能力边界](#11-文档元信息与数据能力边界)
  - [1.2 归档结构：40 PS / 24 ASM / 8 BLOB](#12-归档结构40-ps--24-asm--8-blob)
  - [1.3 原生 vs 导入：逐 Part Studio 甄别（96.9% 原生）](#13-原生-vs-导入逐-part-studio-甄别969-原生)
  - [1.4 子系统拆解（车体/intake/shooter/云台/电池盒/底盘/侧板/DXF/STEP）](#14-子系统拆解)
  - [1.5 BOM 亮点：goBILDA 料号、材质密度、标准件比例](#15-bom-亮点gobilda-料号材质密度标准件比例)
  - [1.6 这台测试车验证了什么：与 12527 / 16095 的传承关系](#16-这台测试车验证了什么与-12527--16095-的传承关系)
  - [1.7 未解问题（测试车）](#17-未解问题测试车)
- [2. 任务 B：BIOBUZZ 公共车型 / CAD 索引](#2-任务-bbiobuzz-公共车型--cad-索引)
  - [2.1 检索方法、口径与可访问性总览](#21-检索方法口径与可访问性总览)
  - [2.2 重点车型/文档（A 档：整机级可学）](#22-重点车型文档a-档整机级可学)
  - [2.3 B 档：子系统级可学](#23-b-档子系统级可学)
  - [2.4 C/D 档：空文档、概念车与代码资源](#24-cd-档空文档概念车与代码资源)
  - [2.5 机制原型库（intake / shooter / turret / indexer / 底盘）](#25-机制原型库)
  - [2.6 最值得 20106 学习的 5 个对象 + 理由](#26-最值得-20106-学习的-5-个对象--理由)
  - [2.7 未解问题（车型库）](#27-未解问题车型库)
- [3. 附录](#3-附录)

---

## 信源清单（本报告所有事实的来源）

| 类别 | 来源 | 路径/链接 | 用途 |
|---|---|---|---|
| Onshape 主文档 | KILLER QUEEN 测试车 | `did=25a607b07d467f93e9da37d9` / `wid=2edf5072a9d6ba55c66d3e98`；[链接](https://cad.onshape.com/documents/25a607b07d467f93e9da37d9/w/2edf5072a9d6ba55c66d3e98/e/b8e0464a902e2ad569e5fc9c) | 任务 A 一手数据 |
| Onshape 主文档 | 12527 killerking / 16095 overturn | `did=22be76a700fda42adfaa2341`、`did=40637a2b9fc2c8edd36e3ea8` | 任务 A 对照、任务 B 索引 |
| 本地数据包 | 测试车 elements/BOM/features/渲染 | `data/onshape/testrobot/`；本报告新增 `assets/testrobot/tmp/features_all/`（40 个 PS 特征树）、`bom_all/`（24 个子装配 BOM） | 逐特征、逐装配分析 |
| CD 楼帖 | 12527/16095 build thread | [CD 525608](https://www.chiefdelphi.com/t/ftc-12527-16095-build-thread-2027-biobuzz/525608)（`data/cd/525608/thread_525608.md`） | 发布语境、成绩、校正 |
| CD 楼帖 | Everybot / Overture / Pinions / Ghosttt / 14343 / Stuy | 见 `data/cad_catalog.json` 与 `assets/testrobot/tmp/cd/` | 机制库、车型索引 |
| 赛事数据 | FTCScout 杭州 #1 / 全球 OPR 截图 | `assets/testrobot/cd/ftcscout_hangzhou1_opr.png`、`ftcscout_global_opr.jpg` | 成绩核对 |
| 机制库 | 各队 build thread 原文 | `assets/testrobot/tmp/cd/thread_{524058,524080,523925,523966,524046,525071}.md` | 机制优劣与失败案例 |
| 探测记录 | 匿名访问实测 | `data/cad_catalog.json`（12 个 Onshape 文档 + URL 实测状态） | 可访问性统计 |

---

# 1. 任务 A：KILLER QUEEN 测试车深拆

## 1.1 文档元信息与数据能力边界

| 字段 | 值 | 说明 |
|---|---|---|
| 文档名 | `「KILLER QUEEN」` | Onshape 文档名（含书名号） |
| did | `25a607b07d467f93e9da37d9` | ✅ 匿名 200 |
| wid | `2edf5072a9d6ba55c66d3e98`（Main） | 最后修改 2026-11-24 |
| 默认元素 | `b8e0464a902e2ad569e5fc9c`（车体，ASSEMBLY） | BOM 67 行 |
| 权限 | `permission=ANONYMOUS_ACCESS`、`public=true`、`anonymousAllowsExport=false` | ✅ 只读，**STEP/GLTF 不可导出** |
| Owner | `5449`（12527/16095 共用账号体系） | — |
| 发布帖 | CD 525608 #4（2026-11-06）：「we built to try out a flower intake, a turret, and a shooter together on one platform」 | 🟡 队方自述 |
| 元素数 | **96** = 40 PARTSTUDIO + 24 ASSEMBLY + 24 BILLOFMATERIALS + 8 BLOB | ✅ `/elements` 实测 |

**数据能力边界**（与 `01_证据基线.md` §2 一致，本任务实测确认）：

- ✅ 可读：文档元信息、全部元素清单、每个装配的 BOM、每个 Part Studio 的完整特征树（含特征参数表达式）、多视角 shaded views 渲染。
- ❌ 不可读：装配定义（mates/实例变换，401）、质量属性（401）、parts/glTF/STEP 导出（403/401）。
- **因此本报告中所有几何尺寸只有两类**：①特征树参数表达式直接读出的（✅ 可信）；②渲染比例目测/标准件参数推算的（⚪ 估算，已标注）。

*（原配图未收录：KILLER QUEEN 测试车等轴测渲染（CAD）；原路径 `assets/testrobot/renders/render_ass_isometric_crop.png`）*

> **图 1** 测试车整体（Onshape shaded view，`render_ass_isometric.png` 裁剪放大）。可见：麦轮底盘、X 桁架式顶板、中部餐桌轴承云台、顶部上抛 shooter、前部 intake 与紫色导流坡道。

*（原配图未收录：CD #4 发布的测试车照片（CAD 截图 + 2.8in pollen 作比例尺）；原路径 `assets/testrobot/cd/killerqueen_photo_cd4.jpg`）*

> **图 2** 队方在 CD #4 贴出的同一台车（`data/cd/525608/images/04fb…jpeg`）。相对图 1 的关键信息：**金色球是 pollen（≈2.8 in）比例尺**，可见 front intake 的绿色/橙色软轮、斜面挡板和蓝色坡道，以及顶部 shooter 的双轮与电机。

---

## 1.2 归档结构：40 PS / 24 ASM / 8 BLOB

### 1.2.1 元素类型统计（✅ `/elements` 实测）

| 类型 | 数量 | 用途/说明 |
|---|---|---|
| PARTSTUDIO | 40 | 零件/子零件建模；含 7 个纯导入 + 4 个混合（共 10 个含 `importForeign`）+ 1 个 `importDerived`（侧板打孔）、7 个带轮生成器 PS、1 个主 PS「车体」（顶层 203 特征） |
| ASSEMBLY | 24 | 主装配（车体）+ 23 个子装配（含大量重复副本，见 1.2.3） |
| BILLOFMATERIALS | 24 | 每个装配一个 BOM tab（**文档卫生好习惯**） |
| BLOB | 8 | 2 个 DXF（左右侧板）+ 6 个 STEP（见 1.2.2） |

### 1.2.2 8 个 BLOB（✅ 元素清单原值）

| 元素名 | 类型 | 推断用途 | 证据 |
|---|---|---|---|
| `左侧板(1).dxf` | DXF | 左内侧板激光切割图 | 元素名 + BOM 中的侧板件 |
| `右侧板(1).dxf` | DXF | 右侧板激光切割图 | 同上 |
| `上抛shooter.step`（两个同名 blob） | STEP | 上抛 shooter 的**外部设计导入** | `上抛shooter parts` PS 只有 1 个 importForeign |
| `intakeA面.step` | STEP | intake A 面组件导入 | `intakeA面` PS 只有 1 个 importForeign |
| `intakeB面.step` | STEP | intake B 面组件导入 | `intakeB面` PS 只有 1 个 importForeign |
| `REV-31-1152.step` | STEP | REV Control Hub 官方模型 | 名称即 REV 料号 |
| `Configurable Pulley__Configurable Pulley (1).step` | STEP | 可配置带轮（3D 打印/激光件） | 导入后仅 1 个 REMOVE 拉伸修改孔 |

> **判读**：8 个 BLOB 中 2 个是**自制 DXF**（激光切割件）、6 个是 STEP（其中 2 个是自家 shooter、2 个是 intake、2 个是外购/通用件）。说明这支队的**混合建模习惯**：采购件/已有 STEP 直接导入，板件与传动件自己原生建。

### 1.2.3 24 个装配清单（✅ BOM 行数实测）

| 装配名 | BOM 行数 | 作用判读 |
|---|---|---|
| **车体** | 67 | 主装配（默认元素） |
| **上抛shooter (1)** | 17 | **最新版** shooter（含惯量轮/GT2 带/扇子） |
| 上抛shooter | 10 | 旧版 shooter（无惯量轮/带） |
| 电池盒 | 6 | 电池仓子装配 |
| Assembly 3 | 13 | 底盘框架子装配（侧板 + 坡道 + 铝柱） |
| Assembly 2 | 4 | 小装配（Part 10/11 各 ×2） |
| Assembly 1 | 0 | 空装配（占位/已清空） |
| 摩擦轮 v2:1 / (1) | 各 4 | 摩擦轮组件 ×2 实例 |
| 带齿轮裸电机 v3:1 / (1) / v3:2 / (1) | 各 7 | 裸电机 + 齿轮组件 ×4 实例（含编码器针脚） |
| 5000-0002-0001 encoder pins… ×2 | 各 2 | 编码器针脚连接件 |
| 3614-0014-0096 wheel:1 ×2 | 各 2 | 轮毂组件 |
| 3614-0014-0096 Text:1 ×2 | 各 21 | **3D 打印文字/标志**（21 个字母实体） |
| 右侧板:1 ×2 | 各 2 | 右侧板组件 |
| 1600-0412-0008 (For Servoblock) v2 ×2 | 各 0 | 舵机安装块（空） |
| v4 | 2 | HTD5 16T 带轮 + REV Control Hub（电子/传动小装配） |

> **文档卫生评述（对 20106 的教训）**：40 个 PS 里有 **12 个默认名 `Part Studio N`**（另有 1 个 `Part Studio 1-Mirrored`）；BOM 里 `Part 1` **8 行/18 件**、其它 `Part-N` **8 行/13 件**（Part 命名合计 16 行/31 件）；装配有 3 个 `Assembly N` 与 2 组重名「上抛shooter」「摩擦轮」「带齿轮裸电机」。**这个样本的价值在"几何/特征树"，不在"文档管理"**；20106 学习时要反过来做：一零件一命名、一版本一归档（与 W1 的 Onshape 指南呼应）。

---

## 1.3 原生 vs 导入：逐 Part Studio 甄别（96.9% 原生）

### 1.3.1 甄别方法（可复现）

用本任务脚本 `assets/testrobot/tmp/analyze_ps.py`（输入 `tmp/features_all/*.json`，来自 `GET /api/v6/partstudios/d/{did}/w/{wid}/e/{eid}/features`）对 40 个 PS 逐特征统计 `featureType`：

- **原生特征**：`newSketch / extrude / revolve / sweep / fillet / chamfer / mirror / derivedMirror / cPlane / cPoint / deleteBodies / lighteningGen / myFeature / htdPulley`（后三者是 FeatureScript 自定义特征，仍属于"在 Onshape 里参数化建模"）。
- **导入特征**：`importForeign`（导入 STEP 进 PS）、`importDerived`（派生另一个 PS 的几何）。

### 1.3.2 统计结果（✅ 逐特征计数，见 `tmp/ps_analysis.json`）

| 指标 | 数值 | 备注 |
|---|---|---|
| Part Studio 总数 | **40** | — |
| 纯原生 PS | **29**（72.5%） | 无任何 import 特征 |
| 混合 PS | **4**（10.0%） | 导入 + 原生修改：`侧板打孔`、`intakeA面_翻转`、`intakeB面 Copy 1`、`Configurable Pulley…` |
| 纯导入 PS | **7**（17.5%） | `上抛shooter parts`×2、`intakeA面`、`intakeB面`、`3217-0001-2501 parts`×2、`REV-31-1152 parts` |
| 特征总数 | **357（平铺口径）** | 全部 PS 的 `features` 平铺计数之和；**顶层 features 数组合计 354**（车体顶层 203，平铺含 3 个嵌套 `cPoint` 后为 206） |
| 导入特征数 | **11** | 10×importForeign + 1×importDerived |
| **原生特征占比** | **96.9%**（346/357，平铺口径） | 这是"原生建模为主"的量化证据 |

全库特征类型分布：`extrude 148 / newSketch 123 / fillet 42 / chamfer 9 / mirror 6 / htdPulley 7 / cPoint 3 / lighteningGen 2 / myFeature 1 / sweep 1 / revolve 1 / derivedMirror 1 / deleteBodies 1 / cPlane 1 / importForeign 10 / importDerived 1`。

**3 个被引用的 FeatureScript 库**（namespace 前缀）：

| namespace 前缀 | 出现 PS 数 | 判读 |
|---|---|---|
| `d59c10f7…` | 7 | **HTD/GT 带轮生成器**（`htdPulley`，参数含 `pitch`、`teeth`、`bore`、`thickness`）——本车全部"齿轮"其实都是用带轮生成器做的 HTD 带轮 |
| `d321c197…` | 1 | `myFeature`：参数含 `shape=Cube`、`gLoc=Top`、`AllFunctions`… → 一个 3D 打印测试件/连接块生成器（非关键结构） |
| `dd98900b…` | 1 | `lighteningGen`：参数含 `thickness/ribThickness/radius/diameter` → **减重孔生成器**（车体板件用） |

### 1.3.3 逐 Part Studio 明细（40 行，✅ 来自特征树）

| # | PS 名 | eid 前缀 | 特征数 | 主要特征序列 | 分类 |
|---|---|---|---|---|---|
| 1 | **车体** | `e3dc932a` | 206 | 80 sketch + 79 extrude + 35 fillet + 3 mirror + 2 chamfer + sweep + lighteningGen×2 + myFeature | ✅ 纯原生 |
| 2 | 铝柱 | `c5483b23` | 12 | 1 sketch + 10 extrude（长度配置 52/50/42.5/15/70/40mm…）+ deleteBodies | ✅ 纯原生 |
| 3 | Part Studio 12 | `b6f6b10e` | 11 | sketch → extrude 50mm → chamfer(15×48) → fillet×5 → cPlane → mirror | ✅ 纯原生 |
| 4 | Part Studio 13 | `6b60c604` | 10 | 3 sketch → 7 extrude（3/4mm，带 offset） | ✅ 纯原生 |
| 5 | 底盘齿轮 | `c29cc2b9` | 9 | **htdPulley（P5M, 24T, 7mm）** + 3 sketch + 4 extrude | ✅ 纯原生 |
| 6 | 云台小齿轮 | `135c2096` | 7 | **htdPulley（P3M, 50T, bore 14.2mm, 5mm）** + 2 sketch + 3 extrude + chamfer | ✅ 纯原生 |
| 7 | 电机同步轮 | `1e9b7f58` | 7 | **htdPulley（P3M, 30T, 5mm）** + 2 sketch + 3 extrude + chamfer | ✅ 纯原生 |
| 8 | 云台大齿轮 | `439487e0` | 7 | **htdPulley（P3M, 147T, bore 90mm, 5mm）** + 2 sketch + 3 extrude + chamfer | ✅ 纯原生 |
| 9 | intake&transit齿轮 | `77ab5d56` | 7 | **htdPulley（P3M, 20T, 5mm）** + 2 sketch + 3 extrude + chamfer | ✅ 纯原生 |
| 10 | 电机同步轮 Copy 1 | `81db2646` | 7 | **htdPulley（P3M, 40T, 5mm）** + 2 sketch + 3 extrude + chamfer | ✅ 纯原生 |
| 11 | 餐桌轴承 | `6e60a3f5` | 6 | 2 sketch（双圆环）→ extrude 8.64mm → extrude 8.64mm offset 1.36mm → sketch3（10 圆孔）→ extrude REMOVE | ✅ 纯原生 |
| 12 | 连接件 | `86ecaa9a` | 6 | 3 sketch + extrude 8mm + 2 REMOVE | ✅ 纯原生 |
| 13 | 电池盒 | `acf51fc1` | 6 | 2 sketch + 3 extrude（4mm，含 offset120mm）+ fillet 4mm | ✅ 纯原生 |
| 14 | 侧板打孔 | `9de15bb9` | 5 | **importDerived（派生侧板）** + sketch + 3 REMOVE extrude | 🟡 混合（制造工序件） |
| 15 | 垫片1 | `ac35288e` | 5 | 1 sketch + 4 extrude（1 / 14.4 / 2 / 2.5mm 多厚度垫片） | ✅ 纯原生 |
| 16 | Part Studio 10 | `d18230b2` | 4 | sketch + extrude 3mm + sketch（文字）+ extrude 2mm（**刻字/标牌**） | ✅ 纯原生 |
| 17 | 摇臂垫片 | `16281c7c` | 3 | 1 sketch + 2 extrude（18 / 35mm） | ✅ 纯原生 |
| 18 | 轴承-14外径8.5厚 | `c4309232` | 3 | sketch（12 圆）+ extrude 8.5mm + fillet 4mm | ✅ 纯原生 |
| 19 | Part Studio 5 | `d6c04443` | 3 | sketch + extrude 2mm + extrude 1mm | ✅ 纯原生 |
| 20 | intakeB面 Copy 1 | `286bd0df` | 2 | **importForeign + mirror** | 🔴 导入+镜像 |
| 21 | intakeA面_翻转 | `38b4c7b0` | 2 | **importForeign + mirror** | 🔴 导入+镜像 |
| 22 | Part Studio 6 | `66372ffe` | 2 | sketch「shooter连接柱」+ extrude **94mm** | ✅ 纯原生 |
| 23 | 舵机垫片 | `68dd0e7e` | 2 | sketch + extrude 3.5mm | ✅ 纯原生 |
| 24 | Part Studio 1 | `7f8e0ef5` | 2 | sketch + **revolve 30°/330°**（局部圆环/抱箍） | ✅ 纯原生 |
| 25 | Part Studio 2 | `cb1f8a2b` | 2 | sketch + extrude | ✅ 纯原生 |
| 26 | 底盘垫片 | `d8c024e2` | 2 | sketch + extrude 13mm | ✅ 纯原生 |
| 27 | Part Studio 7 | `dbbe0b5f` | 2 | sketch + extrude 108mm | ✅ 纯原生 |
| 28 | Part Studio 3 | `ecbfe8de` | 2 | sketch + extrude 15mm | ✅ 纯原生 |
| 29 | Part Studio 4 | `f7f8a34a` | 2 | sketch + extrude 9mm | ✅ 纯原生 |
| 30 | 3217-0001-2501 (1) parts | `13d558b7` | 1 | importForeign | 🔴 纯导入 |
| 31 | 上抛shooter (1) parts | `23760b7c` | 1 | importForeign | 🔴 纯导入 |
| 32 | **Part Studio 1-Mirrored** | `43e4d463` | 1 | **derivedMirror**（镜像派生：坡道-Mirrored） | ✅ 纯原生 |
| 33 | intakeA面 | `64dddd8f` | 1 | importForeign | 🔴 纯导入 |
| 34 | 3217-0001-2501 parts | `696c892e` | 1 | importForeign | 🔴 纯导入 |
| 35 | Part Studio 8 | `6e69a8c1` | 1 | **htdPulley（P3M, 30T, 6mm）** 单独一件 | ✅ 纯原生 |
| 36 | Part Studio 9 | `89c3f855` | 1 | sketch（含 text 实体，刻字检验） | ✅ 纯原生 |
| 37 | 上抛shooter parts | `8efe52d4` | 1 | importForeign | 🔴 纯导入 |
| 38 | REV-31-1152 parts | `af9e7db8` | 1 | importForeign | 🔴 纯导入 |
| 39 | intakeB面 | `ed3d5c07` | 1 | importForeign | 🔴 纯导入 |
| 40 | Configurable Pulley…(1) | `d78830a5` | 3 | importForeign + sketch + extrude REMOVE 3.3mm | 🟡 混合 |

### 1.3.4 从这份特征树能学到的 5 个原生建模套路（→ 关联 W1《Onshape 指南》）

1. **一个「主 Part Studio」建全套车体板件**（车体 PS 平铺 206 特征：顶层 203 + 3 个嵌套 `cPoint`）：从 3 个初始草图（侧视图/内侧侧板/外侧侧板）出发，79 次拉伸逐步做出侧板/顶板/坡道/舵机板——**适合"先出结构、后做装配"的快速迭代**；缺点是单文件巨大（9MB features JSON）、多人协作易冲突。
2. **用 HTD 带轮生成器做"齿轮/带轮"**：7 个 PS 用 `htdPulley`（P3M/P5M），把齿数/齿距/厚度/内孔当参数——**FTC 里最实用的 FeatureScript 之一**；20106 应把这个自定义特征装进自己的工具箱（来源见 W1 指南）。
3. **`importDerived` 做"制造工序件"**：`侧板打孔` 派生侧板 → 只做钻孔切除 = 给加工/激光件出图的正确姿势（几何单一来源，改主模型自动更新）。
4. **`derivedMirror` 做左右件**：`Part Studio 1-Mirrored`（坡道-Mirrored）与 intake A/B 面翻转——**左右对称件不复制建模，派生镜像**。
5. **减重孔 FeatureScript**：`lighteningGen`（半径 4mm、孔 3mm、筋厚 10mm）用在车体板上；同时保留 1 个被抑制的版本（`suppressed=true`）——配置化迭代痕迹。

---

## 1.4 子系统拆解

> 统一格式：**结构 → 特征树摘要 → 关键尺寸（特征参数可读的）→ 用途 → 证据**。凡尺寸标注"⚪"者为渲染/标准件推算。

### 1.4.1 车体（Chassis / 结构框架）— `e3dc932a29c50c7ce6849ea6`（顶层 203 / 平铺 206 特征）

**结构**：一台"立方框 + X 桁架顶板"的紧凑样机。侧板由**内侧侧板 / 外侧侧板 / 中间侧板**多层组成（中间侧板×2），顶板是大面积**三角化 X 桁架**（减重+抗扭），前部有**左右坡道 + 左右单板坡道**（引导 pollen 进入 intake），中部有**舵机板**、**大梁**、**球道（ball path）修改件**与 **blocker-v2**（挡球/控球），底部有**电池板**与**电机板**。

**特征树摘要**（按顺序节选，✅ 特征名原文）：

```
侧视图(76实体草图) → 内侧侧板(95实体) → 外侧侧板(42) → 拉伸1 4mm → 拉伸2 4mm(offset 107+60)
→ 顶视图(30) → 顶板1(59) → 电池板(28) → 拉伸3 4mm(offset150) → 拉伸4 4mm
→ 坡道侧面1/坡道底面1(33线)/坡道顶面1/坡道侧面2 → 拉伸6/7 → 圆角 → 坡道螺丝孔1
→ 坡道侧面3 → 拉伸8/9 REMOVE → 中间侧板(84) → 拉伸10 4mm(offset -45) → 大梁(14)
→ 扫掠1(螺旋扫掠, turns=1) → 切割 → 球道铝柱打孔 → 拉伸12/13 REMOVE
→ 球道上外延打孔 → 拉伸15 REMOVE → 舵机板(62) → 拉伸26 4mm(offset 46.5)
→ 顶板舵机孔 → …(中间 40+ 个孔/槽/圆角)… → blocker-v2(26) → 拉伸54 4mm
→ 球道修改 → 拉伸55 ADD 7mm → … → 草图52/53(60线) → lighteningGen(减重孔)
→ 拉伸74 4mm … → 镜像1/2/3 → 结束
```

**关键尺寸（✅ 从 extrude 参数表达式读出）**：

| 参数 | 值 | 出现位置/用途 |
|---|---|---|
| 主板厚 | **4 mm**（出现 20+ 次：拉伸 1/2/3/4/10/24/26/31/32/42/53/54/65/67…） | 侧板/顶板/舵机板/blocker 等 |
| 二次板厚 | **2 mm**（拉伸 69）、**6 mm**（拉伸 66）、**8 mm**（拉伸 25, offset30） | 连接板/垫板/舵机座 |
| 坡道相关切除 | 37 mm / 15 mm / 50.4 mm / 110 mm / 234 mm / 498 mm | 坡道与球道的开孔/开槽 |
| 大梁 | 拉伸 33 = **54 mm**、拉伸 43/45 = **50 mm**（offset 75） | 结构梁/立柱 |
| 长条结构件 | 拉伸 28 = **123 mm**、拉伸 34 = **114.4 mm**、拉伸 47 = **311 mm**（切除）、拉伸 13 = 234 mm | 大梁/垫条/球道挡边 |
| 减重 | `lighteningGen`：厚 10 mm、筋厚 10 mm、孔半径 4 mm/直径 3 mm | 顶板/侧板减重 |
| 扫描 | `sweep` turns=1（螺旋） | ⚪ 线缆护套/柔性件 |
| 镜像 | 3 个 `mirror`（坡道/舵机/左右件） | 左右对称 |

**用途**：承力骨架 + 所有机构的安装基准；坡道整合在车体上（不是独立 intake 支架），**"结构即导流"** 是这台车最值得学的一点。

**证据**：`data/onshape/testrobot/features.json`（车体顶层 203 特征 / 平铺 206）、`tmp/features_all/e3dc932a….json`；BOM 中同 eid 的 `内侧侧板/外侧侧板/中间侧板/顶板/电池板/舵机板/电机板/坡道/坡道-Mirrored/单板坡道/blocker-v2` 行。

*（原配图未收录：车体 Part Studio 单独渲染（含 X 桁架顶板与坡道）；原路径 `assets/testrobot/renders/render_par_isometric_crop.png`）*

> **图 3** 车体 Part Studio（`render_par_isometric.png` 裁剪）：可见 X 桁架顶板（三角化镂空）、多层侧板、前部橙色电机座与**紫色柔性坡道/挡板**。

---

### 1.4.2 Flower intake（花形吸球 + 前坡道）

**结构**：**"A/B 面 STEP 导入 + 镜像" 的双侧壁 intake 框架**，内部是多根 48 mm 软轮：
- **12 × GripForce Gecko™ 48mm 软轮**（goBILDA `3613-4008-0048`，硅胶 1100 kg/m³）——主抓球轮；
- **6 × "OP Vector Wheel 48mm L/R"**（自制件，各 3 个）——小径矢量轮，做辅助/导向；
- **8 × 20T P3M 同步轮** + **1 × 30T P3M 6mm 同步轮** + **4 × Configurable Pulley**——多根滚轮的**同步带联动**（一个电机带多辊）；
- 前部由车体 PS 的**紫色坡道 + 蓝色 V 形导流板**把 pollen 从地面/花里"铲"进来。

**特征树摘要**：
- `intakeA面`（`64dddd8f`）：1× importForeign（STEP 整体导入）
- `intakeA面_翻转`（`38b4c7b0`）：importForeign + **mirror**
- `intakeB面`（`ed3d5c07`）：importForeign
- `intakeB面 Copy 1`（`286bd0df`）：importForeign + **mirror** —— 即 A/B 两面通过"导入 + 镜像"得到左右对称的两套壁板
- `intake&transit齿轮`（`77ab5d56`）：htdPulley P3M **20T/5mm** + 2 sketch + 3 extrude + chamfer
- `Part Studio 8`（`6e69a8c1`）：htdPulley P3M **30T/6mm**

**关键尺寸**：
| 参数 | 值 | 来源 |
|---|---|---|
| 抓球轮径 | **48 mm**（Gecko / OP Vector 均 48mm） | ✅ BOM 名称 |
| 同步轮 | P3M **20T**（节圆 = 20×3/π ≈ **19.1 mm**，⚪计算）、**30T**（≈28.6 mm） | ✅ 特征参数 `teeth=20/30, pitch=P3M` |
| 滚轮组 | Gecko 12 + Vector 6 = **18 轮**（多辊阵列） | ✅ BOM 数量 |
| 带轮数量 | 20T ×8 + 30T ×1 + Configurable Pulley ×4 | ✅ BOM 数量 |

**用途**：BIOBUZZ 的 **FLOWER（花）机构**——把球从花结构里"搓"出来（不是简单地面 intake）。CD #4 的表述是 "flower intake"，与后续 12527/16095 的"铲子 + 升降 intake"同源。

*（原配图未收录：测试车 intake 侧视图（CAD 渲染）；原路径 `assets/testrobot/renders/zoom/iso_intake.png`）*

> **图 4** intake 前部细节（`render_ass_isometric.png` 局部放大）：紫色坡道/挡板 + 蓝色 V 形导流叉 + 深色多辊。

**证据**：`tmp/features_all/{64dddd8f,38b4c7b0,ed3d5c07,286bd0df,77ab5d56,6e69a8c1}.json`；`bom.csv` 行 9/10（OP Vector）、14（Gecko×12）、41/43（1201/1120 铝件）、55（Configurable Pulley×4）等。

---

### 1.4.3 上抛 Shooter（Top-throw flywheel + 惯量轮 + 摩擦轮送球）

**结构**：一个**装在云台上、向上抛射**的单大轮/双惯量轮 shooter。装配 `上抛shooter (1)`（17 行 BOM）包含：

| 组件 | 数量 | 判读 |
|---|---|---|
| 惯量轮 v1:1 / v1:2（`惯量轮`） | 各 1 | **惯性飞轮**（两片，配重） |
| 扇子 `扇子:1` | 2 | 轮辐/风扇形 3D 打印件 |
| **GT2_2_teeth31_beltwidth7_flangeh1p5** | 2 | **GT2 同步带（31 齿/7mm 宽/1.5mm 挡边）** → 带传动 |
| 零部件15 | 2 | ⚪ 带轮/张紧轮 |
| BYNX BASIC(1) | 1 | ⚪ 电机/电调（名称未识别，待核） |
| **Healical Gear (30R@0.00 m=1.2)** | 1 | **斜齿轮 30 齿、模数 1.2**（⚪ 减速/传动） |
| 餐桌轴承连接 | 1 | 与云台轴承的连接件 |
| 1205-0001-0005 双块安装 | 4 | 结构连接 |
| 35mm轮 | 1 | 小轮（送球/压球） |
| 100mm轴 | 2 | 传动轴 |
| **摩擦轮 v2:1** | 1 | **摩擦轮组件（送球机构）** |
| **带齿轮裸电机 v3:2 / v3:1** | 各 1 | **2 台 5203 3.7:1（1620 RPM）裸电机+齿轮** |
| 瓦片 | 1 | ⚪ 3D 打印导流瓦 |
| 左侧板 / 右侧板 | 各 1 | shooter 侧板 |

- **旧版** `上抛shooter`（10 行 BOM）没有惯量轮/GT2 带/扇子 → 说明 shooter 迭代过：v1 直驱摩擦轮 → v2 加惯量轮 + 同步带。
- 车体主装配 BOM 中 2 台 **5203-2402-0001（3.7:1，1620 RPM）** 就是 shooter 电机（✅ 与装配内「带齿轮裸电机」对应）。

**关键尺寸**：
| 参数 | 值 | 来源 |
|---|---|---|
| 电机 | 5203 3.7:1 **1620 RPM**（8mm REX） | ✅ BOM |
| 同步带 | **GT2，31 齿，宽 7 mm** | ✅ 装配 BOM 名称 |
| 齿轮 | 斜齿轮 **30T，m=1.2**（⚪ 节圆 ≈ 36 mm） | ✅ 装配 BOM 名称 |
| 轴 | 100 mm ×2 | ✅ 装配 BOM |
| 飞轮 | 惯量轮 ×2（直径未读出） | ⚪ 从渲染目测 ≈100 mm 级 |
| 出射角 | 未读到（无 mate 数据） | ❌ 不可得 |

**用途**：把 pollen **向上抛进 HIVE**（BIOBUZZ 的 HIVE 是高位目标）。"上抛 + 惯量轮 + 摩擦轮送球"与 14343 的 "topspin 74° 出射角"、17134 的 "74° 抛物线容错"是同一类思路（🟡 见 §2.5）。

*（原配图未收录：Shooter 侧视细节：惯量轮 + GT2 带 + 弧形导流 hood + 舵机；原路径 `assets/testrobot/renders/zoom/right_shooter.png`）*

> **图 5** 上抛 shooter 右侧细节（`render_ass_right.png` 局部放大）：左侧大直径**多辐惯量轮**（带减重孔）+ 底部 GT2 带路径，中部**弧形导流罩/坡道**，右侧黑色舵机（goBILDA 2000 系列）→ ⚪ 推断为**可调 hood 角度/挡球**。

**证据**：`tmp/bom_all/8f3f58e98dcc58ecf0311604.json`（上抛shooter (1)，17 行）、`718ba59e420acb6316fdd131.json`（旧版 10 行）；`bom.csv` 行 37（5203 3.7:1 ×2）。

---

### 1.4.4 云台：餐桌轴承 + 齿轮组 + 舵机驱动

这是本车最"值得学"的机构。由以下零件构成：

| 零件（PS） | 关键参数（✅特征参数） | 计算/判读（⚪） |
|---|---|---|
| **餐桌轴承** `6e60a3f5`（6 特征） | 双环 extrude **8.64 mm**，第二环 offset **1.36 mm**；第 3 草图 25 实体（11 线/10 圆/4 点，17 构造线）后 REMOVE 出 **10 个螺栓孔** | 两片式环形转盘轴承（总高 ≈10 mm），用于低矮旋转云台 |
| **云台大齿轮** `439487e0`（7 特征） | htdPulley **P3M / 147T / 厚 5 mm / 内孔 90 mm** | 节圆 ≈ 147×3/π = **140.4 mm**；90mm 孔正好套住转盘轴承 |
| **云台小齿轮** `135c2096`（7 特征） | htdPulley **P3M / 50T / 厚 5 mm / 内孔 14.2 mm** | 节圆 ≈ **47.7 mm**；14.2mm 孔配 14mm REX 轴（goBILDA 14mm 轴系） |
| 底盘齿轮 `c29cc2b9`（9 特征） | htdPulley **P5M / 24T / 厚 7 mm** | 节圆 ≈ **38.2 mm**（用于底盘/传动，见 1.4.6） |
| 电机同步轮 / Copy 1 | P3M **30T**（5mm）/ **40T**（5mm） | 电机侧带轮 |
| goBILDA 齿轮组（BOM） | **48T ×1 + 60T ×2 + 20T 钢小齿轮 ×1 + 40T 黄铜舵机齿轮 ×1** | ⚪ 舵机→齿轮减速链（40T 黄铜齿轮装 2000 系列舵机，与 60T/48T/20T 组合成云台或俯仰减速） |
| 舵机 | **2000 系列 Dual Mode Servo (25-3, Speed) ×3** + **Compact ServoBlock 3217-0001-2501 ×3** | 3 个舵机+3 个舵机座：⚪ 云台旋转 / hood 角度 / 挡球（三者分配未验证） |

**结构判读（⚪，依据零件与渲染）**：转盘轴承（餐桌轴承）居中承重 → **147T P3M 大带轮/齿环**与转盘同轴 → 50T 小带轮与其啮合或同带传动（速比 147:50 ≈ **2.94:1**）→ 由电机/舵机经 30T/40T 带轮或 48T/60T/20T 齿轮组驱动。**这条动力链无法从匿名端点确认**（mates 不可读），报告中如实标注。

**关键尺寸汇总**：大齿环 **147T/90mm 孔/5mm 厚（≈140mm 节圆）**、小齿轮 **50T/14.2mm 孔**、转盘轴承 **≈10mm 高**、速比 **≈2.94:1**（若两者直接啮合）。

**用途**：云台旋转（瞄准 HIVE 各个方向）。与 12527 整机「下沉云台 + 餐桌轴承 v4」同源；与 16095 杭州新机的「舵机云台」是同一问题的不同解法。

*（原配图未收录：云台细节（转盘轴承/齿环/舵机）；原路径 `assets/testrobot/renders/zoom/iso_turret.png`）*

> **图 6** 云台区放大（`render_ass_isometric.png` 局部）：可见环形转盘、2 台带同步带的 shooter 电机、右侧舵机与蓝色环形件。

**证据**：`tmp/features_all/{6e60a3f5,439487e0,135c2096,c29cc2b9,1e9b7f58,81db2646}.json`；`bom.csv` 行 3（48T）、19（60T×2）、51（20T pinion）、61（40T brass servo gear）、4（2000 servo×3）、18（ServoBlock×3）等。

---

### 1.4.5 电池盒（Battery Box）— `acf51fc1` + 装配 `338eb77b`

**结构**：4mm 板盒体（2 块侧板/1 块底板）+ 内部 **2 根 1119 系列 328mm 铝排（41 孔）** 作为电池支撑梁 + 12V 电池 + 3 根 70mm 立柱。
**特征树摘要**（✅）：草图 1（29 实体：11 线/15 圆/3 点）→ 拉伸 4mm → 草图 2（11 实体）→ 拉伸 4mm → 拉伸 4mm（offset **120 mm**）→ 圆角 4mm。
**关键尺寸**：板厚 **4 mm**、长度方向 120 mm 偏移（两板间距/长度）、圆角 4mm；支撑梁 **328 mm**。

**用途**：低重心电池仓 + 用 goBILDA 铝排做结构支撑（省件、抗变形）。车体主 BOM 里电池盒是**子装配**（qty 1）——说明它是可整体拆装/迭代的模块。

**证据**：`bom_all/338eb77bbbec3f3bee4a8b9f.json`（6 行）；`features_all/acf51fc1….json`；`bom.csv` 行 2（电池盒子装配 ×1）。

---

### 1.4.6 底盘与动力链（Drivetrain）

**结构**：4 轮麦轮底盘，4 台 **5203 19.2:1（312 RPM）** 电机 + 4 个 **Configurable Pulley**（导入 STEP，配 REMOVE 3.3mm 的孔修改）+ 4 个 **P5M 24T** 带轮 + **104mm Mecanum Wheel（40A 胶辊，L/R 各 2）**。

| 项目 | 值 | 证据 |
|---|---|---|
| 驱动电机 | 5203-2402-0019，**19.2:1，312 RPM** ×4 | ✅ BOM |
| 轮 | 104mm Mecanum（左旋 2 + 右旋 2，40A） | ✅ BOM（3625-0202-0104） |
| 带轮/传动 | **Configurable Pulley ×4**（STEP 导入）+ **P5M 24T ×4**（自制） | ✅ BOM + 特征树 |
| 里程计 | **Pinpoint ×1** + **4-Bar Odo Pod ×2** | ✅ BOM |
| 理论速度 | 312 RPM × π×0.104 m ≈ **1.70 m/s**（直驱假设） | ⚪ 计算，未验证实测 |
| 减重/结构 | 车体 X 桁架顶板、多层 4mm 侧板、3× 1204 角码、28× 50mm 铝柱 | ✅ BOM/特征树 |

**用途**：稳、好维护的麦轮底（非 swerve）。⚪ 推断：Configurable Pulley + 24T P5M 构成"电机→轮轴"的带/齿轮传动模块（具体级数未验证）。

**证据**：`bom.csv` 行 36/54（电机）、55（Configurable Pulley）、56/57（麦轮）、49（Odo Pod）、53（Pinpoint）、65（1204 角码）、25（1611 轴承×22）等。

---

### 1.4.7 侧板打孔（制造工序件）与 DXF

**结构**：`侧板打孔`（9de15bb9）用一个 **importDerived** 把某个 PT 的侧板派生过来，再打 3 组孔（拉伸 1/2/3 全是 `op=REMOVE`，草图 1 含 3 圆 + 4 线）。对应 2 个 DXF BLOB（左/右侧板）。
**用途**：**"设计模型 → 派生件 → 只加刀路/孔 → 出 DXF 激光切割"** 的制造流程。是 12527/16095 这类"自加工板件队伍"的标准动作。
**关键尺寸**：孔系草图 3 圆 + 4 线（孔位/槽位），无厚度参数（派生件继承原板 4mm）。
**证据**：`features_all/9de15bb9….json`；BLOB `左侧板(1).dxf`、`右侧板(1).dxf`。

---

### 1.4.8 STEP 子装配与"导入策略"

| 导入件 | 形态 | 用途判读 |
|---|---|---|
| `上抛shooter.step` ×2 | 整个 shooter 组件 | 可能来自更早版本 shooter 设计（在别处建模后导入本车） |
| `intakeA面.step` / `intakeB面.step` | intake 侧壁 | 同上，intake 面在外部建模 |
| `REV-31-1152.step` | REV Control Hub | 官方供应商模型 |
| `3217-0001-2501 parts` | 舵机安装块 | goBILDA 官方模型 |
| `Configurable Pulley.step` | 可配置带轮 | 通用 3D 打印带轮 |

**判读**：该队把**"外购件/已定型的机构"导入**、把**"要改的板件/传动件"原生建**——这就是"原生 vs 导入"的工程分界线：**需要参数化迭代的才原生建**。20106 学这个样本时不必追求"100% 原生"，而应学这条分界线。

---

## 1.5 BOM 亮点：goBILDA 料号、材质密度、标准件比例

### 1.5.1 总览（✅ `bom.csv` 67 行，`bom.json` 解析）

| 指标 | 数值 |
|---|---|
| BOM 行数 / 总件数 | **67 行 / 202 件** |
| 有 vendor 料号的行 | **20 行**（全部 goBILDA）→ **71 件** |
| 无料号（自制/打印/子装配） | **47 行**（含 3 个子装配、8 行 `Part 1`（18 件）、8 行其它 `Part-N`（13 件）、铝柱/垫片/坡道/侧板等）→ **131 件** |
| 标准件 : 自制件（按行） | **20 : 47 ≈ 30% : 70%**（按件约 35% : 65%） |
| 有机器可读材质的行 | **16 / 67 = 23.9%**（其余 51 行为空或 "N/A"） |
| goBILDA 唯一料号数 | **19 个** |

### 1.5.2 材质与密度（✅ BOM material 字段直读）

| 材质 | 密度 (kg/m³) | 行数 | 件数 | 典型零件 |
|---|---|---|---|---|
| Aluminum - 1060 | 2700 | 7 | 12 | 48T 齿轮、1119 铝排、1309 hub、1501 铝柱、1201/1120/1204 结构件 |
| Aluminum - 6061 | 2720 | 1 | 6 | 1205 双块安装 |
| Aluminum - 7075 | 2810 | 1 | 2 | 60T 齿轮 |
| 300 Series Stainless Steel | 7850 | 4 | 5 | 8mm REX 轴（300/320mm、56mm） |
| Steel | 7850 | 1 | 1 | 20T 钢小齿轮 |
| Brass | 8490 | 1 | 1 | 40T 舵机齿轮 |
| Silicone Rubber | 1100 | 1 | 12 | Gecko 48mm 软轮 |

> **注意**：51 行材质为 N/A（所有自制板件、3D 打印件、子装配），**无法算总质量**——BOM 的 `mass` 字段全空。**这台车的重量/重心数据不可得**，不要引用任何"重量"数字（标注 ❌）。

### 1.5.3 goBILDA 料号清单（19 个，✅ 原值）

| 料号 | 名称（要点） | 数量 | 用途判读 |
|---|---|---|---|
| 1119-0041-0328 | Shaft Beam（41 孔，328mm） | 2 | 电池盒支撑梁 |
| 1120-0004-0120 | U-Channel（4 孔，120mm） | 1 | 结构/挡边 |
| 1201-0043-0002 | Quad Block Pattern Mount（43-2） | 2 | 结构连接 |
| 1204-0002-0001 | Gusseted Angle Mount（2-1） | 3 | 角码 |
| 1205-0001-0005 | Dual Block Mount（1-5，2 包） | 6 | 结构连接（shooter 用 4/5 个） |
| 1309-0016-0008 | Sonic Hub（8mm 孔） | 2 | 轮毂/带轮毂 |
| 1501-0006-0060 | M4 铝柱（6mm OD，6mm 长） | 1 | 隔柱 |
| 1611-0514-0008 | 法兰轴承（8mm ID ×14 OD ×5mm 厚） | **22** | 全车轴支撑（最大用量标准件） |
| 2000-0025-0003 | 双模式舵机（25-3，Speed） | 3 | 云台/hood/挡球 |
| 2106-4008-0430 | 8mm REX 轴带 E 卡（43mm） | 1 | 短轴 |
| 2302-0014-0048 | MOD 0.8 铝齿轮 **48T**，14mm 孔 | 1 | 齿轮组 |
| 2302-0014-0060 | MOD 0.8 铝齿轮 **60T**，14mm 孔 | 2 | 齿轮组 |
| 2303-4008-0020 | MOD 0.8 钢小齿轮 **20T**，8mm REX | 1 | 齿轮组主动轮 |
| 2305-0025-0040 | MOD 0.8 黄铜舵机齿轮 **40T**（25T 花键） | 1 | 舵机输出齿轮（云台/俯仰） |
| 3110-0002-0001 | **Pinpoint** 里程计 | 1 | 定位 |
| 3613-4008-0048 | **GripForce Gecko 48mm 硅胶轮** | 12 | intake 抓球轮 |
| 3625-0202-0104 | **104mm Mecanum 轮**（40A） | 4（2L+2R） | 底盘 |
| 5203-2402-0001 | 黄杰克电机 **3.7:1 / 1620 RPM** | 2 | shooter 驱动 |
| 5203-2402-0019 | 黄杰克电机 **19.2:1 / 312 RPM** | 4 | 底盘驱动 |

> 另：`4-Bar Odo Pod (GB) ×2`、`Expansion Hub ×2`、`OP Vector Wheel 48mm L/R ×3+3`、`Configurable Pulley ×4`、`[LS] 8mm REX 300/320mm`（Loonysquad 的 Library 零件）等为无 PN 行。

### 1.5.4 供应商与外部零件库（✅ BOM vendor/description 字段）

- goBILDA：19 个料号（占比最大）；
- **Loonysquad（`theloonysquad.com/loonylib`）**：[`[LS] 8mm REX 300/320mm`](https://www.theloonysquad.com/loonylib/shafts-standoffs#h.bcj0e1naur3o) 2 根——说明该队使用了**第三方 Onshape 零件库**（20106 可复用这个做法：建立自己的标准件库）；
- 自制的"`惯量轮/摩擦轮/带齿轮裸电机/餐桌轴承/铝柱/坡道/侧板`"等均为自建件或 3D 打印件。

---

## 1.6 这台测试车验证了什么：与 12527 / 16095 的传承关系

### 1.6.1 三个机制被同台验证（CD #4 明示，🟡）

CD 525608 #4 原文：**"a BIOBUZZ test robot we built to try out a flower intake, a turret, and a shooter together on one platform"**，并强调"plates and other parts to be easy to customize and assemble"、"pull it from the CAD and adapt it to your own robot"——**测试车的定位就是"三机构集成 + 可拆用"**。

### 1.6.2 与 12527 整机 CAD 的零件级传承（✅ 两边 BOM 同名同族，🟡 队方公开数据）

12527 整机 CAD（`did=22be76a700fda42adfaa2341`）BOM 中出现以下**与 KILLER QUEEN 同名的自制件族**：

| KILLER QUEEN 测试车零件 | 12527 整机 BOM 中的对应件 | 差异/演化判读 |
|---|---|---|
| 惯量轮 ×2（v1:1/v1:2） | **惯量轮 v1:1 / v1:2 / v1:3（3 个）** | 整机从 2 个惯量轮加到 **3 个**（更高惯量/更稳射速） |
| 摩擦轮 v2:1 | **摩擦轮 v2:1** | 完全同名 → 直接沿用 |
| 带齿轮裸电机 v3:1 / v3:2 | **带齿轮裸电机 v3:1 / v3:2 / v3:3 ×4** | 同族，整机增加 `v3:3` 版本并用于底盘 |
| 餐桌轴承（测试车） | **餐桌轴承 v4:1** | 版本从 v? 升到 **v4** → 云台轴承是重点迭代对象 |
| 电池盒（测试车） | **电池盒 v9:1** | 版本 v9，说明电池仓反复迭代 |
| 上抛 shooter 侧板/底板 | **shooter底板/shooter侧板/shooter保护/云台上部垫片** | 结构族延续（上抛 → 整机 shooter） |
| 48T/60T/20T 齿轮组 | **48t齿轮 / goblida t20 / goblida t60 ×2** | 同规格 goBILDA 齿轮 |
| 铲子（测试车坡道/导流） | **铲子 ×2 + 铲子摇臂** | 整机把坡道演化为**铲子 + 摇臂**（可动） |
| 麦轮/底盘（4×312RPM） | **麦轮+108t齿轮 / 另一侧麦轮+108t齿轮 / 带齿轮裸电机 v3:3 ×4** | 整机改为 **108T 齿轮传动麦轮模块** |

> **结论（🟡 证据强）**：KILLER QUEEN 是 **12527 整机设计的直接前身**——不仅机构相同，连零件命名/版本号都沿用了。这给 20106 的启示是：**测试车不是"另做一台"，而是"整机零件的预演"**；测试车阶段就按最终零件族命名，后续整机改造会极快。

### 1.6.3 与 16095 的传承（较弱，主要是理念级）

- 16095 **上海站版**整机 BOM 中出现：`intake轮组`、`翻前铲舵机`、`shooter角度舵机`、`飞轮左/右同步带`、`球路第一级/二级同步带 324/336`、`底盘3mhtd同步带333`、`intake同步带 384/450`——路线是**"全同步带传动 + 可调 shooter 角度 + 翻前铲"**（与测试车的 GT2/P3M 带轮思路同源，但实现不同）。
- CD #6（11-22）宣布的 16095 **杭州新机**方向：**"liftable intake / spur-gear direct-drive (exposed motor) drivetrain / servo-actuated turret / low-profile shooter"**——其中"舵机云台"与测试车的**舵机 + 餐桌轴承云台**是同一类解法；"low-profile"则是对"上抛 shooter"的扬弃（降低重心）。
- 因此：**测试车对 12527 是"直接基因"，对 16095 是"理念借鉴"**（🟡 从公开 BOM/帖子推断）。

### 1.6.4 这台车"验证成功/失败"的结论边界

- ✅ 验证了：三机构可在同一台样机上共处（云台 + shooter + intake 不打架）；零件族可复用到整机；原生建模足以支撑整机设计。
- ❓ 未验证（无比赛记录）：可靠性、实战命中率、云台线缆/出框风险、shooter 形变、换球效率。**CD 帖没有测试车实跑数据**。
- ⚠️ 风险提示（从后续帖子反推）：14343 的云台在比赛中**掉落**（CD 524080 #31）、Overture 的云台线**出框**（CD 524046 #7）——云台是本赛季公认的高风险单点，测试车阶段必须做**线缆/限位/跌落**测试（→ 对应 `00_宪章` 心智模型 #8 风险管理）。

---

## 1.7 未解问题（测试车）

1. **几何尺寸不可得**：STEP 不可下载，mates 不可读 → 整机长宽高、轮距、shooter 出射角、压缩量、重心均无可靠数据（本报告全部标 ⚪/❌）。
2. **云台动力链未确认**：147T 大带轮与 50T 小带轮的啮合/带传动关系、3 个舵机的具体分工（旋转/俯仰/hood）无法从特征树确认。
3. **上抛 shooter 的"上抛"实现**：弧形导流罩是固定件还是舵机可调？与 16095 的"可调角度"是否同法？
4. **BYNX BASIC(1)** 是什么（电机/电调/传感器）——名称未识别，需队方确认。
5. **用途不明的 Part Studio**：Part Studio 2/4/5/7/9/10/12/13、`垫片1`、`连接件`、`轴承-14外径8.5厚` 等只能按尺寸猜测（3/9/15/50/108mm 板/柱/块）。
6. **测试车是否有实跑/比赛记录**：CD 与公开资料未提。
7. **左右侧板 DXF 对应哪个 PS 的哪块板**：BLOB 与 PS 的对应关系需队方确认（约 4mm 板）。

---

# 2. 任务 B：BIOBUZZ 公共车型 / CAD 索引

## 2.1 检索方法、口径与可访问性总览

### 2.1.1 检索渠道（全部实测可访问，2026-12-03）

| 渠道 | 方法 | 结果 |
|---|---|---|
| Chief Delphi · FTC Open Alliance | 分类 hot/latest 页 + CD 搜索 API（`search.json?q=BIOBUZZ`）+ 逐帖抓取（Discourse JSON） | 拿到 BIOBUZZ 相关 OA 帖 ~20 个，抓取 16 个（`assets/testrobot/tmp/cd/`） |
| Onshape 公开链接 | 从 CD 帖/官网收集 `cad.onshape.com` 与 `stuy.onshape.com` 链接 | 12 个文档逐一匿名探测 |
| GitHub | 搜索 "BIOBUZZ CAD"、已知队组织 | 代码仓 8 个（CAD 未在 GitHub 大规模公开） |
| Web 搜索 | CD、官网、概念车 | Everybot / Offset / TextoCAD / GrabCAD 等 |
| 官方 FIRST | 场地资源页（field CAD/STEP） | 场地 Onshape CAD 匿名可读（57 元素） |

### 2.1.2 匿名探测口径（不登录、不写、不猜权限）

- 端点：`GET https://cad.onshape.com/api/v6/documents/{did}` → `/documents/d/{did}/w/{wid}/elements` → `/assemblies/…/bom` → `/assemblies/…/shadedviews`（isometric；**`showAllParts=true` 只在部分文档生效——12527 匿名 API 下实测不生效，W3/W6 的 A/B 渲染 MD5 相同**）。
- 节流：单请求间隔 **≥1.2 s**；外部探测总请求 ≈ **90 次**（pass1 35 + pass2 27 + pass3 26 + 官方场地 2），全部只读。
- 记录：状态码、`permission`、元素统计、BOM 行数、渲染图；完整字段见 `data/cad_catalog.json`。

### 2.1.3 可访问性总览（✅ 实测）

| 指标 | 结果 |
|---|---|
| 探测的 Onshape 文档 | **12 个** |
| 匿名可读（HTTP 200, `ANONYMOUS_ACCESS`） | **12 / 12（100%）** |
| 其中含**完整整机级**信息（BOM ≥ 20 行或整机装配） | 6 个：KILLER QUEEN(67)、16095(115)、12527(52)、Everybot(9 子系统)、17134(37)、stuy-HAL(7 子系统) |
| 可拿到整机渲染的 | 8 个（12527/16095/KILLER QUEEN/23619/stuy-HAL/37244-37247/Everybot/17134） |
| 空装配/无内容的 | 3 个：23414（BOM 0 行）、21802-23481（BOM 0 行，渲染全白）、stuy 公共文档（BOM 仅 3 行） |
| 非 Onshape 断链 | 1 个：GrabCAD（CloudFront **403**，本环境不可访问，非权限问题） |
| 需账号类 | 1 个：Offset Robotics 概念车（页面 200，STEP 下载需免费账号+许可） |

> **"可读 ≠ 完整"** 是本任务最重要的口径教训：Onshape 匿名分享只开放**文档级**元素，**子装配若不在同一文档内（或被隐藏/为空），BOM 只能读到顶层引用**。20106 今后索引别人的 CAD 时，务必记录"读到了什么层级"，不要用"能打开"推断"能看全"。

---

## 2.2 重点车型/文档（A 档：整机级可学）

> 排序：对 20106 的学习价值。字段说明：**类型 / 可读性 / 元素 / BOM / 渲染 / 机制 / 学习点 / 链接**。所有链接均实测 200（见 `data/cad_catalog.json`）。

### A1. Robonauts FTC Everybot 2026-27（推荐指数 ★★★★★）

| 项 | 内容 |
|---|---|
| 队号/队名 | 118 The Robonauts（Everybot 项目，非参赛「队」的机器，而是官方开源教学整机） |
| 来源 | [CD 524058](https://www.chiefdelphi.com/t/the-2026-2027-robonauts-ftc-everybot-low-resource-build/524058)（85 帖）· [文档站](https://robonauts-everybot.github.io/FTC-Everybot-Docs/) · [官网](https://www.118everybot.org/) |
| 类型 | **整机 / 低资源教学车**（供应商无关、3D 打印为主） |
| Onshape | ✅ [主 CAD](https://cad.onshape.com/documents/c40bc43ecc02e7dfec90dc2c/w/9992f4c6dc5bd529d4dfe21f/e/055657638df373143b51c6b2)（did `c40bc43ecc02e7dfec90dc2c`） |
| 可读性 | ✅ 匿名 200；2 元素 = 1 ASSEMBLY + 1 BOM；另有零件 STEP 文档（`ftc-eb_sprocket.stp`） |
| BOM | **9 行 = 9 个子系统装配**：01 Chassis / 02 Superstructure / 03 Intake / 04 **Catapult** / 05 Hopper / 06 **Flower-Arm** / 07 **Flower-Hood** / 08 Electronics / 09 Sizing-Cube |
| 机制 | **catapult（弹射）打 pollen**、花形 intake（flower-arm 钩花 + flower-hood 拨花，橡皮筋+钩子释放）、Hopper 储球、**可删除 flower 子系统**的配置化设计 |
| 配套 | 10 份逐子系统 build manual（Google Docs，CD #1 资源表）、BOM/兼容性表格、[代码仓](https://github.com/Robonauts-Everybot/FTC-Everybot-Code-2026-BIOBUZZ) |
| 学习点 | **对 20106 最优**：完整流程（CAD→BOM→手册→打印→装配）、低资源可复制、每个子系统独立文档与可选配置；且明确列出"Will List"（设计需求：omni 底盘、3D 打印、能防守、PARK/LEAVE、打 pollen、从花取球、地面 intake） |
| 已知缺点（🟡 使用者反馈，CD 524058 后段） | 底部 intake 轮在比赛中**爆裂**；舵机座/牌照座被防守撞坏；zip tie 电机固定孔难穿；换 1150RPM 电机后 intake 太快（后加链轮减速）；建议做全宽 intake |

*（原配图未收录：Everybot 2026-27 整机（Onshape 渲染，含 18in Sizing Cube）；原路径 `assets/testrobot/catalog/everybot_isometric_crop.png`）*

> **图 7** Everybot 整机渲染（`assets/testrobot/catalog/everybot_isometric.png` 裁剪）：可看到外围的 09_Sizing-Cube 尺寸框，便于验证 18 in 限制。

---

### A2. KILLER QUEEN（推荐指数 ★★★★★，任务 A 已深拆）

- 类型：**测试车**（flower intake + turret + shooter）；原生建模 96.9%；
- 可读性：✅ 96 元素，40 PS 全特征树可读；渲染 8 视角；BOM 67 行；
- 学习点：**唯一一份"每个零件都能看到建模步骤"的整机级样本** + 机制验证平台方法论 + 零件族复用证据（→ 1.3 / 1.6）；
- 链接：[Onshape](https://cad.onshape.com/documents/25a607b07d467f93e9da37d9/w/2edf5072a9d6ba55c66d3e98/e/b8e0464a902e2ad569e5fc9c) · [CD #4](https://www.chiefdelphi.com/t/ftc-12527-16095-build-thread-2027-biobuzz/525608/4)

---

### A3. 23619 Overture（推荐指数 ★★★★☆）

| 项 | 内容 |
|---|---|
| 队号/队名 | 23619 Overture（墨西哥；海外强队/OA 队） |
| 来源 | [CD 524046](https://www.chiefdelphi.com/t/overture-23619-ftc-build-blog-2026-2027-open-alliance/524046) |
| 类型 | **整机**（design direction：**turret + 清楚的 pollen 路径**） |
| Onshape | ✅ [23619-26-A-0000 \| Main](https://cad.onshape.com/documents/e7e7665d44ea06dec7272c2c/w/c0a9d4ca8aed0e86f2df057e)（did `e7e7665d44ea06dec7272c2c`） |
| 可读性 | ✅ 匿名 200；3 元素（1 ASM + 1 PS + 1 BOM） |
| BOM | **4 行 = 4 个顶层子系统装配**：`01 Chassis`、`02 Shooter`、`03 Indexer`、`04 Intake`（子系统内容在其它文档，匿名端读不到） |
| 机制 | turret + 简洁 pollen 路径；先 Krayon CAD → master sketch → 细化；整机紫色板 + 桌面级 CNC 切割 |
| 学习点 | ①**按子系统拆分文档**（每个子系统一个装配，后续可并行开发）②**Krayon CAD/主草图先行**的概念设计流程（帖子原文）③类 CAD 版本管理：赛季中实时更新 |
| 链接 | [Onshape](https://cad.onshape.com/documents/e7e7665d44ea06dec7272c2c/w/c0a9d4ca8aed0e86f2df057e) · GitHub [Overture-7421](https://github.com/Overture-7421) |

*（原配图未收录：Overture 23619 整机渲染；原路径 `assets/testrobot/catalog/23619_isometric_crop.png`）*

> **图 8** Overture 整机（渲染裁剪）：紫色侧板 + 顶部 shooter/turret。

---

### A4. Stuy FTC（37244/37245/37246/37247）— HAL（推荐指数 ★★★★）

| 项 | 内容 |
|---|---|
| 队名 | Stuyvesant 高中 4 支 FTC 队（NYC） |
| 来源 | [CD 525071](https://www.chiefdelphi.com/t/stuy-ftc-37244-37245-37246-37247-build-blog-26-27/525071) |
| 类型 | **整机（HAL）** + 公共系统文档 |
| Onshape | ✅ [`HAL`（stuy.onshape.com 教育域）](https://stuy.onshape.com/documents/83de7c0663bf81a8217ff2e4/w/72cc48d9114edafb8b16f9e7)；另有公共 cad.onshape.com 文档 [00-00 Main](https://cad.onshape.com/documents/2133dd596725f9288a16be01/w/034c13750029583ecd359033) |
| 可读性 | ✅ **教育域 stuy.onshape.com 也能匿名读（200）**；4 元素 = **Mastersketch（PS）+ Variable Studio + HAL（ASM）+ BOM** |
| BOM | 7 行 = `00-Drivetrain / 01-Intake / Shooter / Indexer / Pollen / License Plate ×2` |
| 机制 | **Mastersketch + Variable Studio 主模型驱动整机**（可参数化改尺寸）；conveyor indexer；vertical shooter（帖子原文：垂直 shooter 容错更大、conveyor 更省空间） |
| 学习点 | **Variable Studio/主草图驱动**是 20106 最该学的高级套路之一；4 队共享同一 build blog 的协作方式 |
| 链接 | [stuy.onshape.com HAL](https://stuy.onshape.com/documents/83de7c0663bf81a8217ff2e4/w/72cc48d9114edafb8b16f9e7) · [公共文档](https://cad.onshape.com/documents/2133dd596725f9288a16be01/w/034c13750029583ecd359033) · [GitHub StuyTown-2027](https://github.com/lucas01b0x/StuyTown-2027) |

*（原配图未收录：Stuy HAL 整机渲染；原路径 `assets/testrobot/catalog/stuy-HAL_isometric_crop.png`）*

> **图 9** Stuy `HAL` 整机渲染（裁剪）：前部蓝色 intake、中部 conveyor/indexer。

---

### A5. 12527 Prototype `killerking`（杭州 #1 OPR 119.03）

| 项 | 内容 |
|---|---|
| 队号/队名 | 12527 Prototype（中国杭州；杭州 #1 赛事 OPR #2、全球 #23） |
| 类型 | **整机（导入型 STEP 装配）** |
| Onshape | ✅ [12527-killerking](https://cad.onshape.com/documents/22be76a700fda42adfaa2341/w/cdcc4e13183d93d7ff58a572/e/6e8aa394e3e928b991eb558a) |
| 可读性 | ✅ 202 元素 = 100 ASM + 1 PS + 1 BLOB + 100 BOM；BOM 52 行；渲染 8 视角（默认视图大量零件隐藏；**匿名 API 下 `showAllParts` 不生效——W3/W6 实测 A/B 渲染 MD5 相同**，需子装配渲染/实拍补全） |
| BOM 机制 | `餐桌轴承 v4`、`惯量轮 v1:1/2/3`、`摩擦轮 v2`、`带齿轮裸电机 v3:1/2/3`、`铲子 ×2 + 铲子摇臂`、`麦轮+108T 齿轮`、`shooter侧板/底板`、`电池盒 v9`、`48T/60T/20T` 齿轮 —— **与 KILLER QUEEN 同族**（→1.6.2） |
| 学习点 | ①**导入型 STEP 装配**如何组织（100 子装配 + 1 个 STEP blob，可学"总装拆子装配"的层级思路）②从测试车到比赛机的零件族演化证据 ③"下沉云台 + 108T 齿轮麦轮"的整机取向 |
| 限制 | 无法看特征树（只有 1 个 import PS），**不能当建模教材**；尺寸只能靠渲染/BOM 推 |
| 链接 | [Onshape](https://cad.onshape.com/documents/22be76a700fda42adfaa2341/w/cdcc4e13183d93d7ff58a572/e/6e8aa394e3e928b991eb558a) · [CD #9](https://www.chiefdelphi.com/t/ftc-12527-16095-build-thread-2027-biobuzz/525608/9) |

*（原配图未收录：12527 整机渲染（默认视图，多零件隐藏）；原路径 `assets/testrobot/catalog/12527_isometric_crop.png`）*

> **图 10** 12527 渲染（裁剪）：默认视图只显示部分板件（导入型文档 + 隐藏件的典型现象）；匿名 API 下 `showAllParts` 不生效，完整结构需子装配渲染/实拍补全。

---

### A6. 16095 FatDragon `overturn.step`（上海站版本，**非杭州 126 OPR 新机**）

| 项 | 内容 |
|---|---|
| 队号/队名 | 16095 FatDragon（上海；杭州 #1 OPR 126.03 #1、全球 #15） |
| 类型 | **整机（导入型 STEP 装配）** — 上海站旧版 |
| Onshape | ✅ [overturn.step](https://cad.onshape.com/documents/40637a2b9fc2c8edd36e3ea8/w/b5d09ae35a489304447fe2a9/e/4484509e8693031c2f17779a) |
| 可读性 | ✅ 202 元素（同 12527 结构）；BOM **115 行**；渲染 8 视角 |
| BOM 机制 | `intake轮组/intake固定左·右/前挡板/二级侧挡`、**`翻前铲舵机`**、**`shooter角度舵机 + 轴承架 + 固定垫片`**、`飞轮左/右同步带`、**`球路第一级/二级同步带 324/336`**、`底盘3M HTD 同步带333`、`intake同步带 384/450` —— **全同步带传动 + 可调 shooter 角度 + 翻前铲 intake** |
| 学习点 | ①115 行 BOM 的**大整机物料组织**②"同步带全链路"（intake/球路/飞轮/底盘都用 3M HTD）③可调 shooter 角度的舵机结构 |
| 限制 | 导入型，无特征树；**且它不是 126 OPR 的杭州新机**（见 2.2.7 校正） |
| 链接 | [Onshape](https://cad.onshape.com/documents/40637a2b9fc2c8edd36e3ea8/w/b5d09ae35a489304447fe2a9/e/4484509e8693031c2f17779a) · [CD #5](https://www.chiefdelphi.com/t/ftc-12527-16095-build-thread-2027-biobuzz/525608/5) |

*（原配图未收录：16095 上海版整机渲染（"16095/Overturn" 蓝字可见）；原路径 `assets/testrobot/catalog/16095_isometric_crop.png`）*

> **图 11** 16095 公开 CAD 渲染：紫色/黑色、侧板有 `16095`+`Overturn` 蓝字、前部翻铲 + 顶部齿轮塔 —— 与 CD #5 的海报（`assets/testrobot/cd/poster_16095_shanghai_cad.jpg`）一致。

### A6-补. **版本校正：公开 CAD ≠ 杭州 126 OPR 新机**（重要）

| 证据 | 内容 | 结论 |
|---|---|---|
| CD #5（2026-11-22） | "release the full CAD for our biobuzz robot… became Finalist Alliance Captain and won Inspire 3rd at **Shanghai qualifier #1**" + CAD 链接 | 公开的是**上海站机器人** |
| CD #6（同日） | "building our **brand-new robot** for the upcoming Hangzhou Qualifier… upgrade architecture: **liftable intake / spur-gear direct-drive (exposed motor) drivetrain / servo-actuated turret / low-profile shooter**" | 杭州新机 11-22 仍在建 |
| CD #7（11-28） | "16095's CAD has already been released" 并给出杭州 126.02 成绩 | 发布的是**旧车** CAD |
| 实拍（`assets/testrobot/cd/16095_hangzhou_new_build_a.jpg` 与 `assets/testrobot/cd/16095_hangzhou_new_build_b.jpg`） | 亚克力透明顶板、大环形转盘、红色螺旋 intake 轮 —— 与公开 CAD 渲染明显不同 | 新机架构差异大，**未公开 CAD** |

> **对 20106 的意义**：想学"126 OPR 到底怎么造的"，只能从 **CD #6 的四条升级 + 杭州实拍 + 12527 的对照**反推；**不能**把 `overturn.step` 当成杭州那台车分析。这是本任务按主智能体校正口径明确记录的事实。

---

## 2.3 B 档：子系统级可学

### B1. 23414 The Pinions（美国 Kansas City，4 年队）

| 项 | 内容 |
|---|---|
| Onshape | ✅ [The Pinions - Biobuzz 2026-2027](https://cad.onshape.com/documents/6cfb9b102665af9a32750773/w/587f90795fdc29b9fec01353)（did `6cfb9b102665af9a32750773`） |
| 可读性 | ✅ 匿名 200；11 元素 = **9 PARTSTUDIO + 1 空 ASSEMBLY + 1 BOM**；BOM 0 行、渲染空白 |
| 实际内容（9 个 PS 名，✅） | `Intake Holder`、`Intake Mini Lowside U-Channel Cutoff`、`Starter Bot Shooter Ramp`、**`Silicone Intake Wheel Mold`**、**`Silicone Wheel Mold`**、**`Silicone Intake Wheel Insert`**、`Flower Wedge`、`Intake Height Test`、`Part Studio 1` |
| 机制/学习点 | **自制硅胶 intake 轮（2 件可复用模具 + 轮芯）**；flower wedge（铲花楔块）；starter bot 的可调改造。thread 里还有"飞轮加 goBILDA 配重增加惯量""泡沫塞 shooter 兼容大小球失败→改可调 shooter"等实测经验（🟡） |
| 链接 | CD [523925](https://www.chiefdelphi.com/t/ftc-23414-the-pinions-2026-2027-build-thread/523925) · [代码仓](https://github.com/ThePinions/BioBuzz26-27) |

### B2. 17134 Ghosttt（荷兰 Eindhoven）

| 项 | 内容 |
|---|---|
| Onshape | ✅ [Swerve module](https://cad.onshape.com/documents/1d9cf2fa888717abafae0592/w/a869243fac2e7fede12e0998/e/a38f176789c1105a5e9fff49)（did `1d9cf2fa888717abafae0592`） |
| 可读性 | ✅ 匿名 200；27 元素 = 7 PS + 10 ASM + 10 BOM；**BOM 37 行**（可读到 swerve 模块级明细） |
| 内容 | swerve V1（同轴）/ V2（差速）/ V2.1 变体、自研 **60×10×10 轴承**（用气枪 BB 弹滚珠）、`Spur 2M 10T`、`steering gear`、4POD/2POD 里程计板、`Comparison swerbs`（方案对比装配） |
| 机制/学习点 | **差速 swerve 的完整开源实现**（含自研轴承、对比装配）；帖子还有 3 种 shooter 原型、74° 出射角、coaxial turret 原型、TPU/PEBA 打印材料对比、**麦轮 vs swerve 的实战切换**（赛前 1 周换回麦轮） |
| 链接 | CD [523966](https://www.chiefdelphi.com/t/ftc-17134-ghosttt-build-thread-open-alliance-2026-27/523966) |

---

## 2.4 C/D 档：空文档、概念车与代码资源

| 对象 | 类型 | 可访问性 | 结论/用途 |
|---|---|---|---|
| 21802 VOLTEC Nova / 23481 Vortex（墨西哥） | 整机文档 | ✅ 200，但 **BOM 0 行、渲染全白**（只有 1 个 PS） | ❌ 无可学内容；记录在案避免重复探测 |
| **Offset Robotics BIOBUZZ Concept Robot**（[链接](https://offsetrobotics.com/biobuzz-robot-cad)） | 概念车（非队伍实车） | 页面 ✅ 200；**STEP 需免费账号 + 接受许可**（本任务未下载） | 🟡 可作"参考概念车"，但非实战验证；商用需另许可 |
| **TextoCAD FTC BioBuzz Intake + Launcher Robot**（[链接](https://textocad.com/gallery/ftc-biobuzz-intake-launcher-robot)） | **AI 生成**参数化模型（19 参数，STEP/STL 免费） | ✅ 200 | ⚠️ 非真实队伍设计，只能当"AI 生成 CAD 的对照样本"（→ W6 AI 评估），**不可当设计依据** |
| GrabCAD `ftc BIOBUZZ`（Martin Pirringer） | 社区上传 | ❌ **403**（CloudFront 拦截，非 Onshape） | 仅登记线索，未能核实内容 |
| **14343 Escape Velocity**（美国 WA，SOTM 强队） | build thread + 代码（**无 CAD**） | ✅ 帖子/代码 200；CAD **明确不公开**（#30 原文） | ★ 机制经验库：turreted adjustable hood shooter、topspin 74°、passive sprung hood、switch shooter 取舍、云台脱落失败案例、DSim 工具 |
| 27570（中国，杭州站参赛） | 代码仓 | ✅ GitHub 200 | README 有完整机构配置表（麦轮 + Pinpoint 双里程轮 + 云台自瞄 + 双飞轮 + 供弹联锁）；**未见公开 CAD** |
| 19725 BluePowerRobotics（上海蓝色动力） | 代码/组织 | ✅ GitHub 200 | `Team19725_BIOBUZZ` 主程序（fork StarterKit）；**未见公开 CAD** |
| REV 2026-27 Starter Bot（[文档](https://docs.revrobotics.com/ftc-kickoff-concepts)） | vendor 基线整机 | ✅ 200 | 最低起点参照（滚筒 intake + 单飞轮）；与 goBILDA starter bot 一起对比 |
| 其他 OA 帖（12737 / 12862 / 34690 / 38491 / 39051 / 19682 / 23656 / Titanium Rams 23656） | build thread | ✅ 200，但多为 1–8 帖、尚无 CAD | 记录在 `data/cad_catalog.json`，后续可跟踪 |
| 官方 **BIOBUZZ Playing Field CAD**（[Onshape](https://cad.onshape.com/documents/a355e772e3d24813de7852ee/w/f106353168f1f92100b81259/e/95d1e1e442b4138cccaf2d73)） | 场地/环境 | ✅ 200；57 元素 = 24 ASM + 2 PS + 7 BLOB + 24 BOM | 官方尺寸权威（±1 in 公差）：校验射角/对位/尺寸 |
| [FTC Events](https://ftc-events.firstinspires.org/2026/team/14343)、[FirstHub](https://firsthub.site/)、[DSim](https://www.playdsim.com/biobuzz) | 工具/档案 | ✅ 200 | 赛程档案、资源目录、弹道仿真 |

### 杭州 #1 赛事事实（✅ 截图 + 🟡 帖子）

- 赛事：**2026 China Hangzhou #1 Qualifier**（2026-11-28，CNHAQ1）；
- **16095 FatDragon：赛事 OPR 126.03（第 1）、全球第 15**；12527：**119.03（第 2）、全球第 23**（`assets/testrobot/cd/ftcscout_hangzhou1_opr.png`、`ftcscout_global_opr.jpg`）；
- CD #7 帖子写 126.02（与 FTCScout 126.03 差 0.01，四舍五入差异，两者同源）；
- 全球 OPR 榜可见 **23802 Random Engineers 126.11（他站：Showdown in Sheboygan）** 等——**杭州 #1 除 12527/16095 外无公开 CAD**（车型库缺口）；注意不要把全球 OPR 榜上的其他赛事队伍误当本场同场队伍；
- ⚠️ 队伍数口径：FTCScout 页面显示 Teams (24)，主智能体记录 23 队——建议以 FTC Events 官方名单复核（本报告不引用队数结论）。

---

## 2.5 机制原型库

> 目标：把 BIOBUZZ 可能的机构选择、优劣、代表队伍、证据链接整理成 20106 可直接讨论的清单。每条给 **结构 / 优点 / 缺点 / 代表队伍（链接）/ 对 20106 的提示**。证据等级：✅=CAD 中可见零件/特征；🟡=队方帖子自述；⚪=推断。

### 2.5.1 Intake（取球）——5 种主流形态

| 形态 | 结构 | 优点 | 缺点 | 代表队伍/证据 | 20106 提示 |
|---|---|---|---|---|---|
| **A. 花形/多辊滚筒 intake**（flower intake） | 多根 48mm 软轮（Gecko/Vector）+ 同步带联动 + 前坡道 | 对花/地面都有效；成功率靠"软轮阵列"堆出来（KILLER QUEEN 12+6 轮） | 结构复杂、轮多阻力大、卡球点多 | **KILLER QUEEN**（✅ 12× Gecko + 6× Vector + 8×20T 带轮）；**12527**（铲子 + 摇臂）；**Everybot**（flower-arm 钩花，🟡 CD 524058）；**14343**（六七个轮的宽 intake，🟡 524080#22） | 20106 现有"吸球/送球电机 03"可直接走这条；先做 2–3 根辊的原型测"取花率" |
| **B. 铲子式（shovel）intake** | 斜面铲 + 可翻转舵机 + 后接辊 | 简单、可靠、轻；对地面球强 | 对花需要额外动作（翻转/升降）；易被防守压 | **12527**（`铲子 ×2 + 铲子摇臂`，✅ BOM）；**16095 上海版**（`翻前铲舵机`，✅ BOM） | 改造成本最低的路线（在现有底盘前加铲） |
| **C. 升降 intake** | 气/舵机/电机抬升整个 intake | 可越障、可防守、可跨 bumper | 复杂、占空间、线缆风险 | **16095 杭州新机**（`liftable intake`，🟡 CD#6，无 CAD） | 若 20106 现有底盘低，先做"翻转"而不是"升降" |
| **D. 自制硅胶/柔性轮** | 3D 打印模具浇 30A 硅胶轮 / TPU-PEBA 打印 | 抓球好、可重复；成本低 | 模具工艺门槛、失败率高（Pinions 第一次做太薄） | **23414**（✅ CAD 里有 3 个模具/轮芯 PS；🟡 524925）；**17134**（PEBA 打印结论 🟡） | 20106 有 3D 打印机可试；但需先做"模具试浇"小实验 |
| **E. 星形/柔叶轮（star wheel）** | GoBILDA 兼容星轮/柔叶 | 兼容现成件、易换 | 对花偏弱、易掉球 | **17134**（星轮测试 🟡）；**Everybot**（3D 打印轮+橡皮筋） | 备选方案，不建议作为唯一 intake |

**参考链接**：KILLER QUEEN [CAD](https://cad.onshape.com/documents/25a607b07d467f93e9da37d9/w/2edf5072a9d6ba55c66d3e98/e/b8e0464a902e2ad569e5fc9c) · [Pinions 524925](https://www.chiefdelphi.com/t/ftc-23414-the-pinions-2026-2027-build-thread/523925) · [Everybot 524058](https://www.chiefdelphi.com/t/the-2026-2027-robonauts-ftc-everybot-low-resource-build/524058) · [14343 524080](https://www.chiefdelphi.com/t/ftc-14343-escape-velocity-biobuzz-build-thread/524080) · [17134 523966](https://www.chiefdelphi.com/t/ftc-17134-ghosttt-build-thread-open-alliance-2026-27/523966)。

### 2.5.2 Shooter（发射）——5 种主流形态

| 形态 | 结构 | 优点 | 缺点 | 代表队伍/证据 | 20106 提示 |
|---|---|---|---|---|---|
| **A. 双飞轮 + 可调 hood** | 两侧飞轮夹球 + 舵机调 hood 角度 | 兼容 pollen/nectar；角度可调适配多距离 | 两轮同步、体积大 | **16095 上海版**（`shooter角度舵机` + 飞轮左/右同步带，✅ BOM）；**17134**（3 种原型之一 🟡） | 20106 现有双飞轮最接近这条；先做"kF 标定 + 角度-射程表" |
| **B. 单飞轮/双惯量轮（上抛）** | 1 大惯量轮 + 弧形导流罩 + 摩擦轮送球 | 结构简单、容错高、上抛进 HIVE 直接 | 一次只对一种球；出射角固定 | **KILLER QUEEN**（2 惯量轮 + GT2 带，✅）；**12527**（3 惯量轮，✅ BOM）；**23414**（配重增惯量 🟡） | 现有 20106 平台就是双飞轮 → 可参考"加惯量轮/配重"做法 |
| **C. 可调 hood + topspin（74°）** | 被动/主动 hood，固定 74° 出射角，topspin 使球"转入"HIVE | 实测命中率高、抛物线容错大 | 需要实测数据；固定角度对站位有要求 | **14343**（74° topspin + passive sprung hood，🟡 524080#12/#30）；**17134**（74° 结论 🟡） | **重要经验**：BIOBUZZ HIVE 倾斜，topspin 比 backspin 好（多队一致 🟡） |
| **D. Catapult（弹射）** | 橡皮筋/弹簧 + 棘轮/电机拉杆 | 结构极简、低成本、可靠 | 只能打一种球；射速/距离调参靠机械 | **Everybot 2026-27**（04 Catapult，✅ CAD） | 若 20106 放弃 nectar，这是最省钱的 pollen 方案 |
| **E. Switch shooter（切换式）** | 一套 shooter 通过 hood/挡板切换 pollen/nectar | 省机构/省电机 | 一致性难调；14343 认为"passive 调整上限最高、分拣最差"（🟡） | **14343**（评估 🟡 524080）；**23414**（可调 shooter 结论 🟡） | 20106 先确定"只打 pollen 还是兼顾 nectar"再选型 |

**关键结论（🟡 多个独立队一致）**：
1. **backspin 会显著降低入 HIVE 成功率**，frontspin/topspin 是主流探索方向（12527/16095 CD#2、14343、17134）；
2. **可调 hood（被动弹簧式或舵机式）** 是同时打两种球的主流解法（16095/14343/17134/23414）；
3. **固定 74° 出射角** 被多队实测为"容错最大"（14343、17134）；
4. 测试工具：**DSim**（[playdsim.com/biobuzz](https://www.playdsim.com/biobuzz)，14343 使用）。

### 2.5.3 Turret（云台）——4 种形态

| 形态 | 结构 | 优点 | 缺点 | 代表队伍/证据 | 20106 提示 |
|---|---|---|---|---|---|
| **A. 餐桌轴承（转盘轴承）+ 齿环** | 大直径转盘轴承承重 + 147T 环 + 50T 小齿轮/带轮 | 低矮、承重好、旋转平稳 | 加工/装配精度要求高；线缆要过孔 | **KILLER QUEEN**（✅ 餐桌轴承 PS + 147T/50T）；**12527**（`餐桌轴承 v4`，✅） | 最值得 20106 学的"自制云台"路线 |
| **B. 舵机直驱/舵机+齿轮** | 2000 系列舵机 + 齿轮减速 | 简单、无需电机控制环 | 扭矩有限、大角度慢、齿轮背隙 | **16095 杭州新机**（`servo-actuated turret`，🟡 CD#6）；**KILLER QUEEN**（3 舵机 + 40T 黄铜舵机齿轮，✅ BOM） | 20106 已有云台电机 02 → 可先测伺服 vs 舵机 |
| **C. 同轴云台（coaxial）** | shooter 与 turret 同轴、双层旋转 | 线缆短、外观整洁 | 结构复杂、3D 打印强度要求 | **17134**（coaxial turret 原型 🟡 523966）；**16095 上海版**（顶部齿轮塔） | 高难度，不建议第一次做 |
| **D. 固定（不转）** | 无云台，全向底盘对位 | 最可靠、最轻 | 对位靠底盘/操作，SOTM 难 | **14343**（"fixed shooter + 轻防守就漏" 🟡）；**Everybot**（无 turret） | 若 20106 时间紧，先固定炮塔 + 底盘对位 |

**风险提醒（🟡 两起真实事故）**：
- 14343：杭州联赛 **云台整机掉落**（CD 524080 #31）→ 云台必须做**机械限位 + 线缆应力释放**；
- Overture：**云台线出框**，差点影响检录（CD 524046 #7）→ **走线出框是 FTC 检录硬伤**。

### 2.5.4 Indexer（储/供球）——4 种形态

| 形态 | 结构 | 优点 | 缺点 | 代表队伍/证据 | 20106 提示 |
|---|---|---|---|---|---|
| **A. 通道（conveyor）** | 皮带/轮道把球单列输送 | 简单、可控、可加传感器计数 | 占空间、卡球死点 | **Stuy**（conveyor indexer，🟡 525071）；**16095 上海版**（`球路第一级/二级同步带`，✅ BOM） | 20106 现有"吸球/送球电机"就是通道雏形 |
| **B. Hopper 储球** | 上宽下窄料斗 + 拨轮 | 储量大 | 出球顺序不可控 | **Everybot**（05 Hopper，✅ CAD） | 提高容量最直接 |
| **C. 分拣（sorting/spindexer）** | 颜色/尺寸分拣转盘 | 可同时处理 pollen/nectar | 机构多、电机多、复杂 | **17134**（分拣评估 🟡）；**14343**（"sorting 需要很多执行器，不划算" 🟡） | 赛季初期不建议做分拣 |
| **D. 无 indexer / 直接送球** | intake 直连 shooter | 最短路径 | 供球连续性差 | KILLER 上抛 shooter 用摩擦轮直送 | 20106 若打速射，先保证"单发→连发"连续性 |

### 2.5.5 底盘（Drivetrain）与定位

| 形态 | 优点 | 缺点 | 代表队伍/证据 | 20106 提示 |
|---|---|---|---|---|
| **麦轮 + 齿轮直驱** | 简单、FTC 标配、可 SOTM | 怕推、对地要求 | **12527**（麦轮+108T 齿轮）；**16095 杭州新机**（`spur-gear direct-drive exposed motor`，🟡）；**KILLER QUEEN**（5203 19.2:1 ×4） | 20106 现有麦轮平台可直接沿用；加**齿轮直驱外露电机**是升级方向 |
| **Swerve** | 全向、防守强 | 复杂、重、开发周期长 | **17134**（差速 swerve，✅ CAD；赛前 1 周换回麦轮 🟡） | 不建议 20106 本赛季上 swerve |
| **Odometry/定位** | Pinpoint + 2× Odo Pod（KILLER QUEEN）；Pinpoint（12527/16095） | 自瞄/SOTM 基础 | **KILLER QUEEN**（✅ BOM：Pinpoint + 2×4-Bar Odo Pod） | 20106 已有 Pinpoint → 机械上先保证**里程轮安装刚性**与**对准** |
| **场地参考** | 官方场地 CAD（±1in 公差） | — | [官方 Field CAD](https://cad.onshape.com/documents/a355e772e3d24813de7852ee/w/f106353168f1f92100b81259/e/95d1e1e442b4138cccaf2d73) | 用官方模型校验射角/高度，不要在实场反复试错 |

---

## 2.6 最值得 20106 学习的 5 个对象 + 理由

> 评选标准：①整机/子系统信息完整可复核 ②与 20106 现状（麦轮 + 双飞轮 + 云台电机 + 舵机）可衔接 ③能落到"明天就能动手"的动作。

### ① Robonauts FTC Everybot 2026-27 —— **"照着造一台"的完整范本**
- **为什么**：它是唯一一份**CAD + 逐子系统 build manual + BOM + 代码**齐全、面向低资源队的整机；9 个子系统装配按 `01 Chassis … 09 Sizing-Cube` 编号，读了就能按图施工。
- **学什么**：系统化文档组织、3D 打印为主的设计、catapult + flower-arm 的低成本路线、可选配置（删除 flower 子系统）。
- **怎么用**：让 20106 全员通读 05 Intake / 04 Catapult 两份手册；对照自家机器做 gap 分析；把 `09 Sizing-Cube` 的 18in 自检思想搬过来。
- 链接：[CD 524058](https://www.chiefdelphi.com/t/the-2026-2027-robonauts-ftc-everybot-low-resource-build/524058) · [Onshape](https://cad.onshape.com/documents/c40bc43ecc02e7dfec90dc2c/w/9992f4c6dc5bd529d4dfe21f/e/055657638df373143b51c6b2) · [BOM 表](https://docs.google.com/spreadsheets/d/1vz-5RpuROS-aPabNO95m7qj_UTY7vDBOJyZJIL7TisE/edit?usp=sharing)

### ② KILLER QUEEN（测试车）—— **"原生 Onshape 建模 + 机构验证"的教科书**
- **为什么**：40 个 Part Studio 特征树全部可读（96.9% 原生）、每类零件都有建模套路（主草图/派生件/带轮生成器/镜像/减重孔）、8 个 BLOB 展示"导入 vs 原生"的工程分界线。
- **学什么**：①主 Part Studio 建全套板件 ②HTD 带轮生成器 ③importDerived 出制造工序件 ④derivedMirror 做左右件 ⑤"先测试车、后整机"的流程。
- **怎么用**：W1《Onshape 指南》可以直接拿它的车体 PS + 云台大/小齿轮做分步案例（本项目 W1 已引用同类特征树）。
- 链接：[Onshape](https://cad.onshape.com/documents/25a607b07d467f93e9da37d9/w/2edf5072a9d6ba55c66d3e98/e/b8e0464a902e2ad569e5fc9c) · [CD #4](https://www.chiefdelphi.com/t/ftc-12527-16095-build-thread-2027-biobuzz/525608/4)

### ③ 23619 Overture —— **"turret + 清晰 pollen 路径 + 子系统分档"的整机**
- **为什么**：公开了完整整机主装配（4 个子系统：Chassis/Shooter/Indexer/Intake），且帖子记录了从 Krayon CAD → 主草图 → 细化的真实流程；CAD 赛季中持续更新。
- **学什么**：子系统拆分与接口、云台整机的空间布局、pollen 路径"短而清"的设计取向。
- **怎么用**：把它的 4 个子系统拆法作为 20106 的 CAD 组织结构模板（一子系统一装配 + 一份 BOM）。
- 链接：[Onshape](https://cad.onshape.com/documents/e7e7665d44ea06dec7272c2c/w/c0a9d4ca8aed0e86f2df057e) · [CD 524046](https://www.chiefdelphi.com/t/overture-23619-ftc-build-blog-2026-2027-open-alliance/524046)

### ④ 12527 `killerking`（杭州 #1 亚军整机）—— **"测试车→整机"演化的实证**
- **为什么**：它是 KILLER QUEEN 的直接演化结果（零件族同名同版），且打出 119.03 OPR；BOM 52 行可学"比赛机物料清单"。
- **学什么**：从测试车到比赛机的**取舍**（3 个惯量轮、108T 齿轮麦轮、铲子+摇臂、餐桌轴承 v4）；导入型 STEP 装配的层级组织。
- **怎么用**：对比 KILLER QUEEN 的 BOM，列一张"哪些零件被保留/升级/删除"的表（可直接回答 20106 "改造现车最小充分集"）。
- 链接：[Onshape](https://cad.onshape.com/documents/22be76a700fda42adfaa2341/w/cdcc4e13183d93d7ff58a572/e/6e8aa394e3e928b991eb558a) · [CD #9](https://www.chiefdelphi.com/t/ftc-12527-16095-build-thread-2027-biobuzz/525608/9)

### ⑤ 14343 Escape Velocity 的 build thread —— **"机制取舍 + 失败教训"最佳文本**（无 CAD 也值得读）
- **为什么**：CAD 不公开，但 36 帖里有最完整的实测记录：74° topspin、passive sprung hood、switch shooter 的取舍、云台掉落、intake 强度问题、DSim 仿真工作流——**这些恰是 20106 最容易踩的坑**。
- **学什么**：①机械决策的**论证方式**（数据/实验/视频）②"先 polycarb 首版、迭代迭代迭代"的策略 ③风险管理（云台/线缆）。
- **怎么用**：把 14343 的"shooter 四代演进"做成 20106 的 shooter 决策清单。
- 链接：[CD 524080](https://www.chiefdelphi.com/t/ftc-14343-escape-velocity-biobuzz-build-thread/524080) · [代码仓](https://github.com/escape-velocity-14343/WhatKindOfFruitIsThis-)

> **候补第 6**：**16095 上海版 `overturn.step`**（115 行 BOM 的大整机物料 + 全同步带链路 + 可调 shooter 角度）；以及 **17134 Swerve module**（若未来要做 swerve，这是最完整的开源样本）。

---

## 2.7 未解问题（车型库）

1. **16095 杭州 126 OPR 新机 CAD 未公开**（最大缺口）——只能从 CD #6 的四条升级 + 实拍反推；建议持续跟踪该 thread。
2. **杭州 #1 除 12527/16095 外无公开 CAD**（本场其余队伍 CD/GitHub/Onshape 搜索均无；23802 等全球 OPR 强队属其他赛事，不可与杭州 #1 同场混淆）。
3. **中国区其他队伍**：除 12527/16095 外，只找到 27570/19725 的**代码**，无公开 CAD。
4. **概念车（Offset/TextoCAD）未下载实测**：Offset 需注册账号；TextoCAD 是 AI 生成，参考价值有限。
5. **GrabCAD 被 CloudFront 403**（本环境），未能核实其模型内容；若用户环境可访问，可补一条记录。
6. **YouTube/比赛视频未系统抓取**：射速、cycle time、命中率等运动学数据缺失（与 `01_证据基线` §6 一致的缺口）。
7. **官方场地 STEP 未下载**：只验证了 Onshape 场地 CAD 可匿名读；STEP 包未取得（本任务不需要）。
8. **各队 CAD 的"比赛版本一致性"**：只有 12527（赛后发布，⚪杭州版）与 16095（明确上海版）有结论；其余队伍 CAD 与参赛版本的对应关系未验证。

---

# 3. 附录

## 3.1 交付文件清单

| 文件 | 内容 |
|---|---|
| `research/mechanical/05_BIOBUZZ车型库与公共CAD索引.md` | 本报告 |
| `research/mechanical/data/cad_catalog.json` | 40 条记录（12 个 Onshape 文档 + 28 条 build thread/代码/概念车/官方资源），含字段：team/name/url/did/wid/eid/kind/access/notes/checked_at + 扩展证据字段 |
| `research/mechanical/assets/testrobot/renders/` | KILLER QUEEN 8 视角裁剪渲染 + `zoom/` 局部放大（取景 shooter/云台/intake/车体） |
| `research/mechanical/assets/testrobot/catalog/` | 11 个可访问文档的等轴测渲染（Everybot/Overture/stuy-HAL/12527/16095/KILLER QUEEN/17134/37244…）+ 裁剪版 |
| `research/mechanical/assets/testrobot/cd/` | CD 证据图（测试车照片、shooter 带轮原型、16095 杭州新机实拍、海报、FTCScout 截图） |
| `research/mechanical/assets/testrobot/tmp/` | 可复现数据：`features_all/`（40 PS 特征树）、`bom_all/`（24 子装配 BOM）、`ps_analysis.json`、`probe_results.json`/`probe2`/`probe3`、`url_status.json`、脚本 |

## 3.2 图片索引（关键图）

| 图 | 文件 | 说明 | 来源 |
|---|---|---|---|
| 图 1 | `assets/testrobot/renders/render_ass_isometric_crop.png` | 测试车等轴测 | Onshape 渲染（本任务裁剪） |
| 图 2 | `assets/testrobot/cd/killerqueen_photo_cd4.jpg` | CD #4 测试车照片（含 pollen 比例尺） | CD 525608 #4 |
| 图 3 | `assets/testrobot/renders/render_par_isometric_crop.png` | 车体 Part Studio（X 桁架顶板） | Onshape 渲染 |
| 图 4 | `assets/testrobot/renders/zoom/iso_intake.png` | intake 前部细节 | Onshape 渲染 |
| 图 5 | `assets/testrobot/renders/zoom/right_shooter.png` | shooter 侧视（惯量轮/GT2 带/hood） | Onshape 渲染 |
| 图 6 | `assets/testrobot/renders/zoom/iso_turret.png` | 云台细节 | Onshape 渲染 |
| 图 7 | `assets/testrobot/catalog/everybot_isometric_crop.png` | Everybot 整机 | Onshape 渲染 |
| 图 8 | `assets/testrobot/catalog/23619_isometric_crop.png` | Overture 整机 | Onshape 渲染 |
| 图 9 | `assets/testrobot/catalog/stuy-HAL_isometric_crop.png` | Stuy HAL | Onshape 渲染 |
| 图 10 | `assets/testrobot/catalog/12527_isometric_crop.png` | 12527 整机（隐藏件视图） | Onshape 渲染 |
| 图 11 | `assets/testrobot/catalog/16095_isometric_crop.png` | 16095 上海版整机 | Onshape 渲染 |
| 附 | `assets/testrobot/cd/16095_hangzhou_new_build_a.jpg` 与 `assets/testrobot/cd/16095_hangzhou_new_build_b.jpg` | 16095 杭州新机实拍（证明公开 CAD 非新机） | CD 525608 #6 |
| 附 | `assets/testrobot/cd/poster_12527.jpg` / `poster_16095.jpg` | 杭州站海报 | CD 525608 #9 |
| 附 | `assets/testrobot/cd/ftcscout_hangzhou1_opr.png` / `ftcscout_global_opr.jpg` | OPR 截图 | FTCScout |

## 3.3 复现命令（只读，不登录）

```powershell
$py = 'python'
$env:PYTHONIOENCODING='utf-8'

# 1) 拉取 KILLER QUEEN 40 个 Part Studio 特征树 + 24 个子装配 BOM → assets/testrobot/tmp/
& $py research/mechanical/assets/testrobot/tmp/fetch_features_bom.py

# 2) 逐 PS 分类/统计（原生 vs 导入）→ tmp/ps_analysis.json + tmp/ps_summary.txt
& $py research/mechanical/assets/testrobot/tmp/analyze_ps.py
& $py research/mechanical/assets/testrobot/tmp/make_summary.py

# 3) 匿名探测外部 CAD（只读）→ tmp/probe*_results.json
& $py research/mechanical/assets/testrobot/tmp/probe_onshape.py
& $py research/mechanical/assets/testrobot/tmp/probe2.py
& $py research/mechanical/assets/testrobot/tmp/probe3.py

# 4) 重新生成 data/cad_catalog.json
& $py research/mechanical/assets/testrobot/tmp/build_catalog.py

# 5) 渲染裁剪（Pillow）
& $py research/mechanical/assets/testrobot/tmp/crop_testrobo.py
& $py research/mechanical/assets/testrobot/tmp/crop_catalog.py
& $py research/mechanical/assets/testrobot/tmp/zoom_crops.py

# 6) URL 可访问性复测
& $py research/mechanical/assets/testrobot/tmp/check_urls.py
```

## 3.4 证据标注约定（与 `00_宪章` §5.4 一致）

- ✅ **官方/源码/实测**：Onshape API 返回值、BOM 字段、特征参数、HTTP 状态码、CD 原文（队方自述标 🟡）。
- 🟡 **社区/队伍自述**：build thread 里的经验、成绩、失败案例。
- ⚪ **本报告推断**：从零件/渲染/标准件参数推算的尺寸、传动比、动力链。
- ❌ **不可得**：STEP/质量属性/装配 mates（匿名端点 401/403），以及未验证的重量/重心/出射角。

---

> **给主智能体的回执摘要**：见任务板 task-4 完成说明与回执；核心结论 = ①KILLER QUEEN 是 96.9% 原生的三机构测试车，其零件族直接演化成 12527 杭州版整机；②公共车型库 12/12 Onshape 文档匿名可读但只有 6 个有整机级信息，**Everybot 2026-27 是 20106 的最优范本**；③16095 公开 CAD = 上海站旧版，杭州 126 OPR 新机 CAD 未公开（最大缺口）；④按本次检索，**杭州 #1 除 12527/16095 外无公开 CAD**，中国区除代码外无 CAD。
