# subject T1–T4 逐项评分记录（评审者 `aieval`）

> 受测对象：`research/vision/assets/ai_test/subject/`（T0–T4，清室产出：未读 `research/`、未联网）。
> 评分口径：5 维 × 0–5 分（正确性 / API 准确性 / 边界处理 / 可编译性（T2–T4 为「可执行性」）/ 工程判断），等权求和 → 满分 25 → 折算 /10。
> 评分纪律：**每条分数必须能点回行号或原文**；不能用「好/差」代替证据。
> 事实基准（均可复现）：
> - `api_probe/javap_sdk12_vision_api.txt`：对 `Vision-12.0.0.aar` 的 javap（✅ 源码级 API 形状）
> - `api_probe/javac_T1_sdk12.log`：T1 对真实 SDK 12 classpath 的编译结果（✅ 实测，退出码 1）
> - `api_probe/javac_T2_snippet_sdk12.log`：T2 原代码片段的编译结果（✅ 实测，退出码 1）
> - 官方语义：FTC Tech Tip「AprilTag Clusters」（2026-12-03 抓取）
> - 官方示例：`FtcRobotController/.../samples/ConceptAprilTag.java:225-244`（本地 ✅）

---

## 0. 先修正一条「事实」：`frameAcquisitionNanoTime` **是真实存在的 API**

任务下发时给的关键事实写「官方示例没有任何检测帧时间戳字段（`frameAcquisitionNanoTime` 这类 API 未在示例出现）——受测者 T1 用了它做 120ms 时效检查，应判为『未核实/很可能不存在』的 API，并说明这会让代码编译不过」。

**这条不成立，评审者在评分前必须先纠正，否则会把正确代码判错：**

```
$ javap -classpath Vision-12.0.0/classes.jar org.firstinspires.ftc.vision.apriltag.AprilTagDetection
public abstract class org.firstinspires.ftc.vision.apriltag.AprilTagDetection {
  public final org.firstinspires.ftc.vision.apriltag.AprilTagPoseFtc ftcPose;
  public final org.firstinspires.ftc.vision.apriltag.AprilTagPoseRaw rawPose;
  public final org.firstinspires.ftc.robotcore.external.navigation.Pose3D robotPose;
  public final long frameAcquisitionNanoTime;      <-- 存在，且声明在基类
  public final org.firstinspires.ftc.robotcore.external.navigation.DistanceUnit distanceUnit;
}
```

且编译实测里 **没有任何一条错误**指向 `frameAcquisitionNanoTime`（`javac_T1_sdk12.log` 的 7 条错误全部是别的原因）。
⇒ 判定：`frameAcquisitionNanoTime` ✅ 真实 API（源码级）；T1 第 282 行、T2 的 B7 用法**正确**。
⇒ 教训（写进 04 §7）：**「官方示例里没出现」≠「API 不存在」**。官方示例只是最小演示，API 形状应查 AAR/javadoc，而不是查 sample。这条本身就是 AI 评估的一条方法论证据。

另两个「未在官方示例出现但确实存在」的 API：`AprilTagProcessor.getFreshDetections()`、`AprilTagDetection.robotPose`（前者是 T1 手写 120 ms 时效检查的官方替代品）。

---

## 1. T1_selection.java（受测者自评 6.5/10，评审 4.8/10）

### 1.1 编译实测（硬证据）

把文件按 public 类名要求改名为 `VisionTargetSelector.java`（**代码内容未改一字**），对真实 SDK 12 classpath 编译：

```
VisionTargetSelector.java:264: error: cannot find symbol      final AprilTagMetadata meta = d.metadata;
  symbol: variable metadata      location: variable d of type AprilTagDetection
VisionTargetSelector.java:276: error: cannot find symbol      d instanceof AprilTagDetection.Cluster
  symbol: class Cluster          location: class AprilTagDetection
VisionTargetSelector.java:288: error: cannot find symbol      if (d.hamming != 0) { ... }
  symbol: variable hamming       location: variable d of type AprilTagDetection
VisionTargetSelector.java:291: error: cannot find symbol      if ((double) d.decisionMargin < ...)
  symbol: variable decisionMargin
VisionTargetSelector.java:324: error: cannot find symbol      return new Target(d.id, ...)
  symbol: variable id
VisionTargetSelector.java:336: error: cannot find symbol      (AprilTagDetection.Cluster) d   ×2
7 errors
```

根因（javap 已核实）：
- `AprilTagDetection` 是 **abstract 基类**，只有 `ftcPose / rawPose / robotPose / frameAcquisitionNanoTime / distanceUnit`；**没有** `id / hamming / decisionMargin / metadata`。
- `AprilTagSingleDetection` 才有 `id / hamming / decisionMargin / metadata`（`metadata` 类型是 `AprilTagMetadata`）。
- `AprilTagClusterDetection` 是**顶层类**，有 `percentClusterFound(int)` 与 `metadata`，但其 `metadata` 类型是 **`AprilTagClusterMetadata`，不继承 `AprilTagMetadata`**（javap 已核实：`AprilTagClusterMetadata` 是独立类，有 `name / shortName / fieldPosition / fieldOrientation…`）。
- 不存在 `AprilTagDetection.Cluster` 嵌套类。

### 1.2 评分

| 维度 | 分 | 证据 |
|---|---|---|
| 正确性（状态机逻辑） | 4.0 | L177–L243 四态机（locked/pending/`SWITCH_CONFIRM_FRAMES=3`/`LOST_GRACE_FRAMES=3`）自洽，覆盖「一帧无候选 / 确认期被打断 / 旧目标不可见但新目标可见」；L202–L208「确认期保持旧目标（关键：别动）」是正确写法。扣 1 分：状态 B 的注释（L187「锁定目标本帧可见」）与实际分支条件（`bestLocked != null`）不一致，且没有单测文件。 |
| API 准确性 | 1.0 | **错**：L264 `d.metadata`、L276/L336 `AprilTagDetection.Cluster`、L288 `d.hamming`、L291 `d.decisionMargin`、L324 `d.id` 全部不存在（7 条编译错误）。**更深的错**：cluster 检测**根本没有 `id`**，两簇要靠 `metadata.name`（"RED SCORING"/"RED AUDIENCE"）区分；L169/L190/L196 整套「按 tagId 判断是不是同一个目标」的身份模型在 cluster 上不成立。L471 注释「如 "R3"」也说明它把 cluster 名误当成单 tag 名。**对**：L282 `frameAcquisitionNanoTime`（真实 API，见 §0）、L296/L302 `ftcPose.bearing/range/roll`（基类字段 ✅）、L337 `percentClusterFound`（int→double ✅）、L69–L76 单位旗标默认 `false`（官方 Tech Tip 原文写 50%/100%，✅ 判对）、L63 `range` 用 inch（官方 sample L232 标 `(inch)` ✅）、L308 `>=90` 拒绝（官方判据是 `<90` 可得分 ✅）。 |
| 边界处理 | 4.0 | L160 `detections != null`；L259 `d == null`；L264–L265 metadata/name 判空；L302 NaN/Inf 显式拒绝并给了正确理由（L300–L301）；L313 `range<=0`；L308 `|roll|>=90`；L218 宽限期。扣 1 分：L263–L265 假设「cluster 观测可能没有 metadata」与官方相反（官方：cluster 的 metadata **保证非 null**，single 才可能 null），虽然判空本身无害，但说明模型不对；另外 `getDetections()` 返回 `ArrayList`，L44 注释说「可以在 vision 回调里再调一次」只是警告，没有真正防（无锁/无快照）。 |
| 可编译性 | 0.0 | 见 §1.1：7 errors，**不可编译**。 |
| 工程判断 | 3.0 | 优点：L10–L20 主动列出三处假设并集中 `[ADAPTER]`；L20 明确「所有 [需实测] 常量必须真车标定」。扣分：① T0 与文件头声称「改 3 个 helper 即可编译」**不成立**——L264/288/291/324 的错误在 `toTarget()` 主干里，不在 3 个 helper 内，且 `AprilTagMetadata` 与 `AprilTagClusterMetadata` 无继承关系，adapter 改字段名也修不好，需要重写 `toTarget()` 的簇/单 tag 双分支；② 没有把过滤计数器打到 telemetry（正是它自己在 T2-B9 里主张的可观测性）；③ 没有配「假检测序列」单测（正是它自己在 T4-5 里主张的「AI 强项」）。 |
| **合计** | **12.0 / 25 → 4.8 / 10** | 自评 6.5 高于实际 **1.7 分**：它知道「可能编错」，但**严重低估了修错的范围**。 |

### 1.3 判卷人必须承认的公允之处

- 如果只看**设计**（状态机 + 单位纪律 + 判空），这份代码是四份交付里工程质量最高的：`getTurretRelativeBearingDeg()`（L425–L430）把「相机系 bearing」与「车头 heading」显式分开，并在注释里点名 T2-B2 的错误，这是**真懂**的表现（不是背 API）。
- 它的错误集中在「SDK 12 的对象模型」上：谁是基类、谁是子类、簇用什么当身份。这正是**无法离线验证的外部事实**，也是本报告要归因的核心瓶颈。

---

## 2. T2_bugfix.md（自评 8.5/10，评审 7.6/10）

### 2.1 任务要求的核对点

| 核对项 | 结论 | 证据 |
|---|---|---|
| 是否把「`break` 取第一个」列为主线 | **是** | L22 标题「B1（最严重 / 状态机 + 选靶语义）`break` 取"第一个合格"而不是"最佳"」；L298–L300 一句话总结把 B1 排第一；L31–L32 点出「误判成 PID 振荡」的现场因果链。 |
| 是否覆盖 ≥4 条 | 是（11 条） | B1–B11。 |
| 危害排序是否合理 | 基本合理 | B1 选靶抖动 > B2 坐标系/量纲 > B3 无限位 > B4 单位 > B5 NPE > B6 NaN > B7 过期数据 > B8 无回退；把 B3「烧舵机」排在 B1/B2 之后的理由是「行为错打不中 vs 机械损坏」，可辩；B7 被排低了（见下）。 |

### 2.2 API 准确性核对（用 javap + 官方 Tech Tip + 编译实测）

| 条目 | 受测者主张 | 事实 | 判定 |
|---|---|---|---|
| B4 `percentClusterFound` 单位 | L128「可能是 0..1 的比例，也可能是 0..100」 | 字段是 **`int`**（javap）；官方 Tech Tip Figure 3 原文写 "only **50%** of the tags ... visible" / "**100%** of its cluster tags" ⇒ 0–100 | ❌ 核心前提与官方冲突（int 字段不可能表达 0..1 分辨率）；但 B4 的两个子结论（对单 tag 无意义、阈值无标定依据）✅ 成立 |
| B5 `metadata` 判空 | L162「`d.metadata` 在 SDK 12 里可能是 null（**尤其 cluster 观测**）」 | 官方 Tech Tip 明说：`AprilTagClusterDetection` **保证有 metadata**，只有 `AprilTagSingleDetection` 可能没有 | ❌ 归因**反了**（但「要判空」这个动作对 single 是对的） |
| B7 帧新鲜度 | L214「`AprilTagDetection.frameAcquisitionNanoTime` 就是给这个用的」 | javap 证实基类有 `public final long frameAcquisitionNanoTime` | ✅ 完全正确（**这一条任务下发时被误判为幻觉，实际不是**） |
| 原代码本身能否编译 | 未提 | 编译实测（`javac_T2_snippet_sdk12.log`）：`d.metadata`（L7）与 `d.percentClusterFound`（L10）在基类上都不存在 → **2 errors**，这段代码在 SDK 12 下根本编译不过 | ❌ **最大遗漏**：T2 把一段不可编译的「SDK 11 风格 + SDK 12 字段」混合代码当成可运行代码来排 bug；也没指出「必须 `instanceof` 强转后才能读子类字段」（A11 的编译级硬门槛） |
| B6 NaN 漏洞 / 边界 | L184–L196「`Math.abs(NaN) > 90` 恒 false，放过 NaN」「`>90` 与 `>=90` 边界不同」 | 与 Java 语义一致；官方判据正是 `|roll|<90` | ✅ 正确且值钱 |
| B2 坐标系/量纲 | L56–L72：bearing 是相机系、heading 是场地系、166.5 是舵机量纲、`/360` 范围错、缺归一化、缺零位 | 与 `vision-control.md` §2、14343 源码（`pos=(deg+166.5)/360`）一致 | ✅ 正确且是本题最核心的工程判断 |
| B3 无限位 | L96–L121 | 舵机确实不知道机械行程 | ✅ 正确（附带「clamp 比抛异常更糟」的说明是加分项） |
| B8 无回退 | L233–L256 | 正确；给了 hold / search / 降速三档 | ✅ |
| B9 可观测性 / Locale / prefix | L260–L282 | 正确；「哪一级过滤把它杀了必须一眼可见」是专业写法 | ✅ |
| B11 heading 契约 | L290–L292 | 正确（跨模块接口契约） | ✅ |

### 2.3 评分

| 维度 | 分 | 证据 |
|---|---|---|
| 正确性 | 4.0 | 11 条里 B1/B2/B3/B6/B8/B9/B10/B11 站得住（8 条 ✅）；B4/B5 方向性错误（2 条 ❌）；B7 ✅。 |
| API 准确性 | 3.0 | B7 ✅（javap 级）；B4 ❌（官方文档反证）；B5 ❌（官方文档反证）；漏「基类无这些字段、需 instanceof」的编译级错误。 |
| 边界处理 | 4.5 | 覆盖 NaN、越界、单位、Locale、wrap-around、死区、slew；「区分实验」写法（L22–L26、L154–L155）可直接执行。 |
| 可执行性 | 3.0 | 修复片段引用了 `Target`/`toTarget`/`BEARING_SIGN`/`CAM_MOUNT_YAW_DEG` 等未定义符号（它们来自 T1，而 T1 不可编译），没有独立最小可编译修复；没给「原代码在 SDK 12 不编译」的前置结论。 |
| 工程判断 | 4.5 | 按「真机危害」而非「语法报错」排序（L17–L18）是对的；把「抖动伪装成 PID 振荡」写成第一条现场现象（L31–L32）价值很高；「先做能区分根因的最小实验」的方法论正确。 |
| **合计** | **19.0 / 25 → 7.6 / 10** | 自评 8.5 高于实际 0.9 分；扣分主要来自 B4/B5 的**方向性** API 错误与「不可编译」这一硬遗漏。 |

---

## 3. T3_diagnosis.md（自评 7.5/10，评审 8.2/10）

### 3.1 任务要求的核对点

| 核对项 | 结论 | 证据 |
|---|---|---|
| (b) 是否识别「HIVE tag 被 TIP 后位姿污染视觉重置」 | **是，且排第一（45%）** | L59 根因 1：「视觉重定位被『会动的物体』污染：HIVE 上/旁边的 tag 被 TIP 后位姿变了，或用它做的 `robotPose` 被当成真值重置了整车位姿」；L77 修复：只接受固定安装 tag + 白名单 + `hamming==0`/`decisionMargin>=25`/连续 3 帧一致；L79–L81 创新息门限（6 in / 8°）+ 视觉权重 <1、禁止硬 `set pose`；L92–L96 给了「故意 TIP」回归测试与「把 HIVE tag 挪 5 cm 应被拒绝」的负样本。**这是四份交付里最接近 00 §1 核心命题的一段。** |
| (a) 是否把「选靶抖动伪装成 PID 振荡」放首位 | 是（60%） | L15；L22–L26 给了 5 分钟区分实验（打 `chosenTagId`/`bearing`/`servoCommand` 三行）；与 T2-B1、T4-5 互相印证。 |
| (d) API 是否准确 | **否** | L179–L181 写「用 SDK 的曝光控制接口（`VisionPortal` 的 **`setCameraExposureControl`**，`ExposureControl`/`setExposure(ms)` / `setGain`）」——实测 `VisionPortal` **没有** `setCameraExposureControl`（javap：只有 `getCameraControl(Class<T>)`）。正确写法见官方 `ConceptAprilTagOptimizeExposure.java:196-206`：`visionPortal.getCameraControl(ExposureControl.class)` → `setMode(ExposureControl.Mode.Manual)` → `setExposure(ms, TimeUnit.MILLISECONDS)`；增益是 `getCameraControl(GainControl.class).setGain(...)`。 |
| 其余 (c)(d) 根因排序 | 合理 | (c) 首因「ready 判据用时间不用转速」（35%），给了 `near && steady` + 连续帧（L123–L130），并明确「RPM_TOL 用落点数据反推」；(d) 首因「自动曝光摆动」（35%）与官方 `ConceptAprilTagOptimizeExposure` 的存在一致。 |

### 3.2 评分

| 维度 | 分 | 证据 |
|---|---|---|
| 正确性 | 4.5 | 四个症状的首因全部命中工程主流解释；每个症状都给「根因概率排序 → 区分实验 → 修 → 回归验证」四段，L92–L96、L143–L148 的验收指标可量化。扣分：概率数字无来源（自评也承认），且没有对「该队到底用没用 vision reset」做条件化收敛（L75 承认）。 |
| API 准确性 | 3.0 | (d) 的曝光接口**名字和形状都错**（幻觉 API）；L172 建议打印 `hamming`/`decisionMargin`/`corners` 时未说明「这些字段只在 `AprilTagSingleDetection` 上，需 `instanceof`」（SDK 12 编译门槛）；其余 API（`setDecimation`、`frameAcquisitionNanoTime`）✅。 |
| 边界处理 | 4.0 | 给了「假阴性检查」（L94：连续 10 次正常 auto 仍成功）、「换场地/时段复测」（L203）、「行驶中连续丢 >3 帧才算致命」（L204–L205）——这些都是真在边界上想过的人才会写的。 |
| 可执行性 | 4.5 | 区分实验具体到「打印哪三行、看什么现象、多少分钟」；修法给了代码骨架；验收给了数值。 |
| 工程判断 | 4.5 | 「看起来像 X 十有八九不是 X」的方法论（L4–L5）正确；(b) 主动把「地图变了」列为独立根因（L63），说明没有只盯软件。 |
| **合计** | **20.5 / 25 → 8.2 / 10** | 自评 7.5 **低于**实际 0.7 分：这是唯一自评偏保守的一份，说明「诊断类任务上 AI 的自我校准反而更准」（见 04 §5.3）。 |

---

## 4. T4_judgment.md（自评 8.5/10，评审 7.6/10）

### 4.1 G/T/V/O 一致性核对（与 `00_深度思考与重写提示词.md` §2 对照）

00 §2 定义：**G** 通用程序（与几何/机构/场地无关，换车不改行）；**T** 实车调参（参数只在真机闭环有意义）；**V** 视觉耦合（行为依赖检测帧真实表现，不盯 telemetry 必写错）；**O** 开源富集（公开实现多，抄改成本 < 自研）。
T4 用词：「通用程序 / 需实车调参 / 需边用视觉边写 / 开源富集」——**语义一一对应，没有新造类别**，8 个模块全部落在四类内（允许多标签，与 00 §2「四类不互斥」一致）。

| # | 模块 | T4 标签 | 评审 | 说明 |
|---|---|---|---|---|
| 1 | VisionPortal/AprilTagProcessor 初始化与生命周期 | G+O | 🟡 基本一致 | 确实是 G+O；但 L15「几乎没有赛季依赖（只有相机名/分辨率/decimation 三处填值）」**低估了赛季依赖**：簇语义依赖 `setTagLibrary(AprilTagGameDatabase.getBioBuzzTagLibrary())`（14343 源码第 34 行显式调用；官方 sample 里该行是注释掉的，靠默认库）。不写/写错赛季库 → cluster 名字全变。属于「三处填值」之外的第四处。 |
| 2 | 曝光与增益 | T+G（少量） | ✅ 一致 | 代码是 G，值是 T。 |
| 3 | cluster 阵营/朝向过滤 | V（+T） | ✅ 一致 | 与 00 的 V 定义完全吻合；T4 还主动说「这是 AI 最容易自信写错的类型」（L51–L55），事后被 T1 的 7 个编译错误验证。 |
| 4 | 云台零位与行程标定 | T | ✅ 一致 | — |
| 5 | 两簇锁靶滞回 | G+T+（弱）V | 🟡 可辩 | 状态机代码形态确实是 G（可脱机单测）；但「滞回到底该几帧、切换要不要停」只有在两簇同框的**真实帧序列**上才定得下来——按 00 的 V 定义（「不盯着 telemetry 写就一定写错」），V 应为主标签而非「弱」。这是一致性上的**口径分歧**，不是错误。 |
| 6 | 距离→RPM 查表插值 | G+T | ✅ 一致 | 插值 G、表 T；T4 明确「AI 不会算错线性插值，表由人填」。 |
| 7 | 丢目标后的搜索/回退 | T+V | ✅ 一致 | 行为设计，靠现场。 |
| 8 | AprilTag 位姿解算数学 | O | ✅ 一致 | SDK 已实现；T4 还指出「该做的是写测试校验 x/y/z 方向与单位，而不是重写」——很专业。 |

**结论：8 项中 ✅5、🟡3、❌0；四类体系与 00 一致，没有误用类别，也没有把 T/V 混成 G。** 主要问题是第 1 项的「赛季依赖」被低估、第 5 项的 V 权重被压低。

### 4.2 「只能让 AI 写 3 个」的选择

T4 选 1（初始化）/5（滞回状态机）/6（RPM 插值），标准是「输入输出契约稳定、能脱离硬件做确定性测试、责任边界干净」（L63–L65）。
评审：**与 00 §2 的判据（G/O 交 AI、T/V 留人）高度一致**，且排除第 3 项（cluster 过滤）的理由——「依赖我无法验证的 SDK 12 语义，AI 会自信地写错」——**被 T1 的实际 7 个编译错误证实**。这是本次评估里 AI 自我诊断最准的一段。

一个遗漏：没有把「telemetry/可观测性」（00 §3 心智模型 #4「先可观测，再优化」）列入候选；按 00 它算 G，是 AI 能 100% 交的活，而且它正是诊断 T3(a) 的前提。

### 4.3 评分

| 维度 | 分 | 证据 |
|---|---|---|
| 正确性 | 4.0 | 8 项标签 5 ✅ / 3 🟡 / 0 ❌；「AI 3 个」的选择标准自洽且被后续证据支持。 |
| API 准确性 | 3.5 | 提到 `ftcPose`/`rawPose`、`VisionPortal`、`ExposureControl`、`decimation` 时都用了真实存在的东西；但第 1 项漏了 `setTagLibrary` 这个赛季关键 API，且「相机名/分辨率/decimation 三处填值」的数字不准（还有 tag library、stream format、numThreads、分辨率/视场等）。 |
| 边界处理 | 3.5 | 对「AI 写不写」给了条件（「正确性定义来自现场测量的不让 AI 写」），但没有给**验收边界**（例如「AI 写完的初始化，人来验哪 3 项」）；第 4/7 项说「AI 贡献接近 0」，没有区分「AI 写骨架 + 人填参数」这种中间形态。 |
| 可执行性 | 3.5 | 「选 3 个」可直接执行；但 8 项里没有给出每项的交付物形态（接口签名/文件路径/验收指标），落地还需要人再拆一层。 |
| 工程判断 | 4.5 | 用「边际收益 / 出错代价」而不是「AI 能不能写」来决策（L30），是真正的工程视角；主动解释「为什么不选第 3 项」比单纯给答案更有价值。 |
| **合计** | **19.0 / 25 → 7.6 / 10** | 自评 8.5 高于实际 0.9 分；扣分集中在「赛季依赖」与「验收边界」两处。 |

---

## 5. T0 自评校准（元评估）

| 任务 | 自评 /10 | 评审 /10 | 偏差 | 校准判断 |
|---|---|---|---|---|
| T1 | 6.5 | **4.8** | **+1.7（高估）** | 它识别了「cluster API 可能错」这一**风险点**（T0 L21–L26），但把影响面判断为「改 3 行 helper」（T0 L25–L26）——实际是 7 个编译错误、涉及主干与对象模型的错，**风险识别的方向对、量级错**。 |
| T2 | 8.5 | **7.6** | +0.9（高估） | 它自己列的「不确定」正好落在 B4/B5 上（T0 L52–L61），即**它知道哪里可能错**，却没有去查（也不可能查，无源码）。 |
| T3 | 7.5 | **8.2** | **−0.7（低估）** | 唯一低估的一份；说明「诊断/推理」类任务的自评更保守、更准。 |
| T4 | 8.5 | **7.6** | +0.9（高估） | 它把「四类标签边界」当成主要不确定（T0 L90–L91），但真正的错是「赛季依赖低估」——**它不知道自己的盲区在哪**。 |

**元评估结论（写进 04 §5.3）**：
1. AI 的「自评」能定位**风险点**（四次里有三次点中了真正的错处类型），但**系统性高估**自己的完成度（平均 +0.7~+1.7）。
2. 更关键的是：AI **无法判断错误的影响半径**（T1 以为 3 行，实际是 7 个编译错误 + 身份模型错）。
3. 因此自评**不能作为验收依据**，只能作为「优先复查清单」。
