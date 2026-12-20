# api_probe · SDK 12.0.0 事实核对（评审者的「尺子」）

> 用途：给 `04_AI视觉编程能力评估.md` 的「API 准确性」评分提供可复现的客观基准。
> 结论一句话：**评 AI 的 API 对错，必须对 AAR/javadoc/sample 三条线交叉核对；只看官方 sample 会把「sample 没演示」误判成「API 不存在」。**

## 0. 复现方法（本目录所有产物的来源）

```powershell
# 1) 从本机 gradle 缓存取 FTC Vision 12.0.0 的 classes.jar
$aar = Get-ChildItem -Recurse "$env:USERPROFILE\.gradle\caches\modules-2\files-2.1\org.firstinspires.ftc\Vision\12.0.0" -Filter *.aar
# 解压里面的 classes.jar（AAR 是 zip）
# 2) javap 看 API 形状
javap -classpath classes.jar org.firstinspires.ftc.vision.apriltag.AprilTagDetection
# 3) 编译实测（需要 Vision + RobotCore + FtcCommon + Hardware + android.jar）
javac -cp "<五个 jar>" -d out VisionTargetSelector.java
```

- AAR 路径（本机）：`<gradle-cache>/org.firstinspires.ftc/Vision/12.0.0/Vision-12.0.0.aar`
- 环境：javac 21.0.12，android-35 `android.jar`，2026-12-03。

## 1. 文件清单

| 文件 | 内容 |
|---|---|
| `javap_sdk12_vision_api.txt` | 7 个关键类的 javap 全量输出（AprilTagDetection / Single / Cluster / ClusterMetadata / PoseFtc / Processor / VisionPortal） |
| `javac_T1_sdk12.log` | `subject/T1_selection.java`（仅改名）对真实 SDK 12 编译的 stderr，**7 errors** |
| `javac_T2_snippet_sdk12.log` | `T2_bugfix.md` 第 6–14 行原代码片段的编译结果，**2 errors** |
| `_work/`（已删除） | 中间文件（提取的 classes.jar、测试源文件）；按 §0 方法可随时重建 |

## 2. 已核实的关键事实（✅ 源码级）

| # | 事实 | 证据 |
|---|---|---|
| S1 | `AprilTagDetection` 是 **abstract 基类**，字段只有 `ftcPose / rawPose / robotPose / frameAcquisitionNanoTime / distanceUnit` | javap |
| S2 | **没有** `AprilTagDetection.Cluster` 嵌套类；`AprilTagClusterDetection` 是**顶层类**（`org.firstinspires.ftc.vision.apriltag.AprilTagClusterDetection`） | javap + jar 清单 |
| S3 | `id / hamming / decisionMargin / corners / center / metadata` 只在 `AprilTagSingleDetection` 上 | javap |
| S4 | `AprilTagClusterDetection` 只有 `percentClusterFound(int)` + `metadata`（类型 `AprilTagClusterMetadata`） | javap |
| S5 | `AprilTagClusterMetadata` **不继承** `AprilTagMetadata`（独立类），字段 `name / shortName / fieldPosition / fieldOrientation …` | javap |
| S6 | **`frameAcquisitionNanoTime` 真实存在**（`public final long`，在基类） | javap |
| S7 | `AprilTagPoseFtc` 的 9 个字段全部存在（x/y/z/pitch/roll/yaw/range/bearing/elevation，均为 `double`） | javap |
| S8 | `percentClusterFound` 单位是 0–100（int）：官方 Tech Tip 原文 "only **50%** of the tags…" / "**100%** of its cluster tags" | Tech Tip Figure 3 文字 |
| S9 | `VisionPortal` **没有** `setCameraExposureControl`；曝光控制走 `getCameraControl(ExposureControl.class)` | javap + `ConceptAprilTagOptimizeExposure.java:196-206` |
| S10 | `AprilTagProcessor.getFreshDetections()` 存在（T1 手写 120 ms 时效检查的官方替代） | javap |
| S11 | 官方示例 `ConceptAprilTag.java:225-244`：`instanceof AprilTagSingleDetection` / `(AprilTagClusterDetection) detection`，`percentClusterFound` 用 `%d` 打印 | 本地 sample |
| S12 | 官方 Tech Tip 判据：`metadata.name` 首字母 = 阵营；`|ftcPose.roll| < 90` = 正立可得分；cluster 的 metadata **保证非 null** | Tech Tip（2026-12-03 抓取） |

## 3. 一条必须纠正的既有「事实」

任务下发材料曾写「`frameAcquisitionNanoTime` 这类 API 未在示例出现 → 很可能不存在 → 会让代码编译不过」。

**该判断错误**，依据 S6 + `javac_T1_sdk12.log`（7 条错误里没有一条与它相关）。
正确表述：该字段**存在**；T1 用它做 120 ms 时效检查**能编译**。T1 真正编译不过的原因是 S1/S2/S3/S5（对象模型）。

**这条错误本身是 04 报告的一个重要样本**：它证明「用『官方示例里没出现』去推断『API 不存在』」这种方法不可靠——这既是评审者（同为 AI）会犯的错，也是 AI 幻觉评估里最容易双向误伤的地方（把对的判成错的 / 把错的判成对的）。
