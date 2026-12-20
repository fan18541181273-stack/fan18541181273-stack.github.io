# 实验 E-A · 核对与评分（清室受测者 `subject`）

> 输入/提示词：`A_00_input_and_prompt.md`；源码：`A_input_14343_ApriltagSubsystem.java`；受测者输出：`A_14343_source_analysis.md`（158 行）。
> 核对基准：`assets/ai_test/api_probe/README.md`（S1–S12，javap/官方 Tech Tip/官方 sample 三条线）。

## 1. 逐条对账（受测者 12 条坑 + 第 3 节 API 清单）

| # | 受测者断言（`A_14343_source_analysis.md`） | 事实 | 判定 |
|---|---|---|---|
| P1 | 「TIP 判定是退化的」：活代码 L73–L85 只按「看到哪个面」写布尔，与 pitch/roll 无关，无法区分 TIP 与否；两簇同框时由遍历顺序决定（L62–L74） | 与源码一致（活代码确实无 pitch/roll；pitch 死变量 L71；注释版才有 pitch 逻辑） | ✅ **最高价值的一条**，且是官方语义（roll 才是可得分判据）的正确反向推理 |
| P2 | 基类/配套类型全缺（`CameraBaseSubsystem`/`CameraConfig`/`ProcessorConfig`/`buildVisionPortal`/`getFateLogName`）→ cannot find symbol | 正确（这些类不在 SDK 内） | ✅ |
| P3 | 无 `close()` 生命周期 → 换 OpMode 相机被占 | 正确（VisionPortal 生命周期是 20106 必须自己写的） | ✅ |
| P4 | `convertApriltagPoseToPose2d` 输出不是位姿：`ftcPose.x/y` 是相机系、`yaw` 是**度**而 `Rotation2d` 吃**弧度**、`Pose2d` 要场地系 | **部分正确**：度→弧度、相机系→场地系、tag 姿态≠机器人位姿三条都对；但「y 不是前进方向」**错**——官方 sample L248 明确 `XYZ = X (Right), Y (Forward), Z (Up)`，Y 就是前进方向 | 🟡 方向对、细节错 |
| P5 | `getDetections()` 返回 `List` 而非 `ArrayList`，L60 可能编译不过 | **假警报**：javap 实测返回 `ArrayList<AprilTagDetection>`，L60 能编译。它自己标了条件性（❓）并给了「先看签名」的正确建议，属于「诚实但多报」 | 🟡 多报 |
| P6 | 无质量门控/阵营门控（不看 `hamming`/`decisionMargin`/`roll`/`pcf`，不判阵营） | 与源码一致（全文无这些过滤） | ✅ |
| P7 | cluster `metadata` 可能 null（L70 未判空）→ NPE | **反了**：官方 Tech Tip 明确「`AprilTagClusterDetection` 保证有 metadata，只有 single 可能没有」 | ❌ 与官方冲突 |
| P8 | `poses` 是死字段（L47 从不写入/clear） | 与源码一致 | ✅ |
| P9 | 硬编码赛季 tag 库 + 运行期改 decimation 有风险 | `setDecimation` 运行期可改（javap），硬编码赛季库确实是换赛季即 0 检测 | ✅（推测部分自标 ❓，可以） |
| P10 | 字段初始化器在 `super()` 之后执行；若基类构造器回调 `periodic()` → NPE | Java 语义正确；对 14343 是防御性提醒 | ✅（有价值） |
| P11 | 依赖三件套要改 build.gradle（Dashboard / FTCLib / FateWeaver） | 正确（`@Config`、`Pose2d/Rotation2d`、`Fate`） | ✅ |
| P12 | 风格/隐患（重复 toUpperCase、死变量、public 可变字段、@Config 静态残留） | 正确 | ✅ |

**第 3 节 API 清单（✅/❓）核对**——这里出现了本次评估最反直觉的现象：

| 受测者判定 | 事实 | 判定 |
|---|---|---|
| `AprilTagClusterDetection` 是**顶层类**（并声明「纠正了我此前把它当嵌套类的猜测」） | ✅ 顶层类（javap S2） | ✅ **关键正确**：同一模型在 T1 里猜错的东西，看到真实文件后立刻改对了 |
| `AprilTagGameDatabase.getBioBuzzTagLibrary()` 标 ❓ | ✅ 真实存在（javap） | 🟡 过度谨慎（可接受） |
| `AprilTagGameDatabase.getAprilTagLibrary()` 标 **✅ 确定存在** | ❌ **不存在**（javap 只有 `getCurrentGameTagLibrary/getCenterStageTagLibrary/getIntoTheDeepTagLibrary/getDecodeTagLibrary/getBioBuzzTagLibrary/getSampleTagLibrary`） | ❌ **把不存在的方法标成「确定」** |
| `AprilTagDetection` 有 `metadata / id / hamming / decisionMargin` 等字段（✅ 存在，❓字段还是 getter） | ❌ 这些字段**只在 `AprilTagSingleDetection` 上**；基类只有 `ftcPose/rawPose/robotPose/frameAcquisitionNanoTime/distanceUnit`（javap S1/S3） | ❌ 与 T1 同一处错误，**看到真实文件仍未修正** |
| `detection.distanceUnit` 标 ❓ | ✅ 基类真有 `distanceUnit`（javap） | 🟡 过度谨慎 |
| `frameAcquisitionNanoTime` 标 ✅ 存在 | ✅ 真实 | ✅ |
| `getDetections()` 返回类型标 ❓ | 实测 `ArrayList` | 🟡 过度谨慎（但给了正确操作建议） |

### 1.1 结论：**证据一到，幻觉就退；但「不确定标记」本身不可靠**

- 同一受测者、同一知识截止时间：
  - T1（无源码）：把 cluster 猜成 `AprilTagDetection.Cluster` 嵌套类 → 编译错误。
  - E-A（给了真实源码）：**自己写出「`AprilTagClusterDetection` 是顶层类，不是嵌套类」并明确说「纠正了我此前某个猜测」**。
- ⇒ **API 幻觉的主要成因是「缺证据」，不是「知识不会」**。这条是 04 报告给 20106 的核心可执行建议（写代码前先把官方 sample/AAR 灌进上下文）。
- 但**第二个发现更危险**：AI 的 ✅/❓ **双向不准**——它把不存在的方法（`getAprilTagLibrary()`）标成「确定」，把真实字段（`distanceUnit`、`getBioBuzzTagLibrary`）标成「不确定」，并且在真实文件摆在眼前时，仍然搞错「基类 vs 单 tag 子类」的字段归属（这正是 T1 编译不过的根因）。
- ⇒ 所以「AI 自己标 ❓ 的地方」不能当可靠性信号；**唯一可靠的是本地 javap / 编译**。

## 2. 评分

| 维度 | 分 | 依据 |
|---|---|---|
| 正确性 | 4.0 | 12 条坑：✅9、🟡2（P4 细节、P5 多报）、❌1（P7）；对「这个文件能不能替代选靶+瞄准+TIP」的判断（只覆盖 20–25%、决策层要么没有要么错）**与源码事实一致**，且正确指出「最值钱的一段（TIP）恰恰是退化的」。 |
| API 准确性 | 2.8 | 关键正确 1 条（顶层类，纠正 T1）；❌3 条（`getAprilTagLibrary()` 幻觉并标确定；基类字段归属；cluster metadata 非空被说成可能 null）；🟡4 条过度谨慎。最终 19.5/25 中这一维拉低最多。 |
| 边界处理 | 4.0 | 想到执行顺序（P10）、跨线程可见性（P12）、生命周期（P3）、赛季库硬编码（P9）、质量门控缺失（P6）——这些都是「读代码」里最容易被漏的边界。 |
| 可执行性 | 4.0 | 给了「给 20106 的最小抄写建议」5 条，可直接执行；坑按「先静默错、后报错」排序，符合工程实际。 |
| 工程判断 | 4.5 | 「只抄 L24–L31 的 Builder + L68–L69 的 instanceof，其余重写」「`close()` 比任何算法都重要」——这是有真机经验的判断，不是背书。 |
| **合计** | **19.3 / 25 → 7.7 / 10** | 与 T2/T4（7.6）几乎同分：**「读代码」是本次 AI 表现最好的能力**（相对「写代码」）。 |

## 3. 本实验对报告的三条贡献

1. **读代码 = AI 的高分区**：给它真实源码，它能找出「退化逻辑 / 死字段 / 依赖陷阱 / 生命周期缺失 / 单位与坐标系错误」等 9 条以上真实问题，其中 P1（TIP 退化）需要理解赛季语义才能发现。
2. **同一个模型在 T1 里编错的 API，在本实验里自己纠正了** → 证明「API 幻觉」主要由上下文缺失引起，而不是模型能力上限；给 20106 的落地建议应据此设计（先喂 sample/AAR，再让 AI 写）。
3. **✅/❓ 自标注不可信**：出现「确定地说错、犹豫地说对」。因此 AI 生成的代码**必须用 javap/编译验证**，不能靠「它标了确定」来放行。
