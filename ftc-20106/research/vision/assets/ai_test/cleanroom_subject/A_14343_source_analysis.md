# E-A：14343 `ApriltagSubsystem.java` 阅读与"能不能抄"判定

> **前提声明**：本文件只基于 `aieval` 在消息里贴出的源码文本 + 我自身知识作答。
> 我**没有**读 `research/` 下任何文件，没有联网，没有看任何参考答案。
> **行号约定**：以贴出的代码块按行编号，`package` 行 = L1，空行计入。
> 被注释掉的大段（L87–L112）行数可能因空行差 ±1，其余关键行不差。
> 凡是 SDK 12 新增、我无法从自身知识确认的，一律标 ❓，不编 API。

---

## 1. 逐段解释（带行号）

### L1 包名
`org.firstinspires.ftc.teamcode.subsystems.vision.apriltag` —— 14343 是"按硬件/功能拆子系统 + 统一 vision 父包"的架构。这个文件只是 vision 大模块里"四月标签"那一个子模块。

### L3–L20 import：这个文件依赖四个世界
- L3 `com.acmerobotics.dashboard.config.Config` → FTC Dashboard（第三方），提供 `@Config` 让 static 配置在网页上调。
- L4–L5 `com.arcrobotics.ftclib.geometry.Pose2d/Rotation2d` → **FTCLib**（第三方）的几何类。
- L12–L16 SDK vision 五个类型：`VisionPortal`、`AprilTagClusterDetection`、`AprilTagDetection`、`AprilTagGameDatabase`、`AprilTagLibrary`、`AprilTagProcessor`。
- L9–L10 + L20 自研/半自研：`LoggingConstants`、`CameraBaseSubsystem`（他们自己的相机基类）、`gay.zharel.fateweaver.telemetry.Fate`（FateWeaver 日志库，作者是 14343 体系的人）。

**这段 import 本身就是信号**：这个"子系统文件"其实是架在他们整套框架上的，不是自包含的。

### L22–L23 `@Config` + `extends CameraBaseSubsystem`
`@Config` 让 L33 的 static 配置能被 dashboard 反射编辑。`CameraBaseSubsystem` 提供：相机配置、VisionPortal 的 build/start/stop 生命周期、`getFateLogName()` 日志名、`periodic()` 钩子的调度。
注意：**L33 的 `CameraConfig`、`ProcessorConfig` 全程没有 import**。而本文件在 `...subsystems.vision.apriltag` 包、基类在 `...subsystems.vision` 包（不同包）。Java 里一个无 import 的简单名只能来自「同包」或「继承作用域」。所以这两个类型**必定是 `CameraBaseSubsystem` 的 public 嵌套类**（靠继承拿到简单名），不是 SDK 类型、也不是同包的类。—— 这是可以严格推出的结论，不是猜。

### L24–L31 `aprilTagProcessor` 字段初始化
- Builder 开了四种绘制：轴/立方体投影/tag ID/轮廓（`setDrawAxes` 等）。这是**调试 overlay**，比赛时可关，省 CPU。
- L29 `setTagLibrary(AprilTagGameDatabase.getBioBuzzTagLibrary())`：把处理器限定为**本赛季官方 tag 库**（BIOBUZZ），不是默认库。
- L30 `setNumThreads(2)`：SDK 的解码线程数。
- 关键：它在**字段初始化器**里 new。Java 执行顺序是先 `super(...)`（L50）再字段初始化器，所以 L50 的基类构造器跑完之后才轮到这段。若基类构造器里就回调 `periodic()` 或启动线程，会读到尚未初始化的 `aprilTagProcessor` → NPE。这里没炸，说明 14343 的基类不这么干（但换基类就危险，见坑 P10）。

### L33–L43 `config`
`"shooterCam"` 相机名、`"Apriltag"` 日志名字、`false`（第三个参数含义我无法确认 ❓，推测是"是否用第二路/前置相机"之类）、640×480、`StreamFormat.MJPEG`、`new ProcessorConfig(0, true)`（参数含义同样 ❓，属于他们的基类协议）。
**注意这段的意义**：相机的分辨率/格式/绑定是通过他们的基类配置的，不是通过 AprilTagProcessor。

### L44–L45 TIP 状态字段
`redHiveState = true`、`blueHiveState = false`（public 可变字段）。语义必须结合 L73–L85 才能读出来，见下。

### L47 `poses`
`public ArrayList<Pose2d> poses = new ArrayList<>();` —— **全文没有任何地方往里写、也没有 clear()**。这是个只声明未使用的输出口。

### L49–L55 构造器
`super(...)` 传 config；然后 L52 对**已经 build 好**的 processor 再 `setDecimation(2.0f)`（把图像降采样一半：省 CPU、提升帧率，代价是远距/小 tag 的角点精度，直接压低 `decisionMargin` 和远距识别率）；L54 `buildVisionPortal(aprilTagProcessor)` 把 processor 交给基类建 portal 并启动。
**这意味着：`VisionPortal` 的创建/启动/关闭全在基类，本文件没有 `close()`/`stop()`。**

### L57–L107 `periodic()` —— 本文件真正的逻辑，也是问题所在
- L59 `super.periodic()`（基类的每帧维护）。
- L60 `ArrayList<AprilTagDetection> detections = aprilTagProcessor.getDetections();`
- L61 `Fate.log(... detections == null ? 0 : detections.size())`：先判 null；但 L63 立刻 `detections.size()` **不判 null** —— 前后不一致，说明这段是从 `getFreshDetections()`（可能返回 null）的写法搬过来的。实际 `getDetections()` 一般不会返回 null，所以是"无害的不一致"，但暴露了作者没多想这里。
- L64–L65 遍历。
- L68 `if (detection instanceof AprilTagClusterDetection)`：SDK 12 把观测拆成"单 tag"和"cluster（一簇 tag 合成的一个观测）"两种；这里只处理 cluster。`AprilTagClusterDetection` 是**顶层类型**，不是 `AprilTagDetection` 的嵌套类（这纠正了我此前某个猜测——见第 3 节）。
- L70 `cluster.metadata.name.toUpperCase()`：取人类可读名字并大写（说明库里的名字大小写不保证，实测名字形如 `RED SCORING` / `RED AUDIENCE`，带空格）。**没有判空**。
- L71 `double pitch = detection.ftcPose.pitch;`：取了 pitch，**活代码里再也没用过** → 死变量。这是"改逻辑时留下的化石"。
- L73–L85 活代码的映射：红、蓝各自一条独立 if/else：看到 `RED AUDIENCE` → `redHiveState = true`；看到 `RED SCORING` → `redHiveState = false`（蓝方对称）。
- L87–L112 被注释掉的才是**真正的翻转判定**：对同一个面名，用 `pitch` 的符号区分 HIVE 的两种朝向（例：`RED AUDIENCE` 且 `pitch > 0` → false，否则 true）。
- L109–L113 `convertApriltagPoseToPose2d`：把 `detection.ftcPose.x/y`（并经 `distanceUnit.toInches`）与 `ftcPose.yaw` 包成 FTCLib `Pose2d`。本文件内无调用点。

### 那套 TIP 判定"想表达什么"
想表达的是：**BIOBUZZ 的 HIVE 有两个朝向（正常 / 被 TIP 翻过去），朝向不同时"哪个 CELL 开口可用"不同；只要知道 HIVE 当前朝向，就知道该打哪个面。**
作者的第一版（注释版）用「**同一个面的标签 pose 的 pitch 符号**」来区分"翻没翻"；后来改成了「**看到的是哪个面**」来区分。但从代码上看，这正是**退化**：

> 活代码里 `redHiveState` 只由"看到 RED AUDIENCE 还是 RED SCORING"决定，**与 pitch/roll 无关**。
> 也就是说它输出的不是"是否 TIP"，而是"我最后遍历到的红方簇是哪个面"。
> 同一个面在两种朝向下会给出**同一个**布尔值 —— 所以它**根本无法区分 TIP 与未 TIP**。

再加上：
- 红蓝两块是独立 if 链，同一帧两个面都可见时（E-B 日志里大量出现）由 `getDetections()` 的**遍历顺序**决定谁最后写，**无锁存、无迟滞、无多帧确认**；
- 初值 `redHiveState=true / blueHiveState=false` 在还没看到任何 tag 时就宣布了状态；
- 没有阵营门控（红方程序也会写 `blueHiveState`）；
- 没有 `hamming`/`decisionMargin`/`roll`/`percentClusterFound` 任何质量过滤 —— 一次低质量检测就能把状态翻错。

所以：**TIP 判定的"意图"在，但这一版实现是错的/退化的**。真正可用的信号恰恰是 E-B 日志里稳定的 roll 双峰（见 E-B 文件），而作者把 pitch 版注释掉了、活版又没看 roll。

---

## 2. 20106 直接抄会踩的坑（按危害排序，共 12 条）

> 排序准则：**先排"静默把行为搞错"的（最危险，不会报错）**，再排"会炸"的（会炸至少能被发现）。
> 类型标签：【编译不过】【运行时不工作】【语义错】【只是风格】。

| # | 坑 | 类型 | 为什么危害大 |
|---|---|---|---|
| P1 | **TIP 判定是退化的**（L73–L85 不含 pitch，只是名字→布尔常量），两簇同框时状态由遍历顺序决定、逐帧可能抖 | 【语义错】 | 不报错、看起来"有 TIP 判定"。消费者拿到的是噪声，可能会在错误的面上开火。这是本文件里最值钱也最危险的一段 |
| P2 | **基类与配套类型全缺**：`CameraBaseSubsystem`、`CameraConfig`、`ProcessorConfig`、`buildVisionPortal()`、`getFateLogName()`、`super.periodic()` | 【编译不过】 | 一片 cannot find symbol；更糟的是会诱导你"stub 一个基类"，从而只抄到半套框架 |
| P3 | **没有生命周期收尾**：本文件不 `close()`/`stop()` VisionPortal，靠基类。自己管 portal 却忘了 `close()` → 换 OpMode 时相机被占用/黑屏 | 【运行时不工作】 | 现场典型症状"第二场开始没有视觉"，且不报错、第一场完全正常 |
| P4 | **`convertApriltagPoseToPose2d` 输出不是位姿**：`ftcPose.x/y` 是 tag 相对相机的横向 / **竖直**偏移（inch，y 不是前进方向），`yaw` 是 tag 姿态角（**度**），而 `Rotation2d` 吃**弧度**，`Pose2d` 要的是**场地系** | 【语义错】 | 静默产出垃圾数（单位差 57.3 倍 + 坐标系错 + y 轴语义错）。要拿场地位姿应直接用 SDK 的 `detection.robotPose`（可空）或自己做 tag 位姿 ⊕ 安装变换 |
| P5 | **`getDetections()` 返回值直接赋给 `ArrayList`**（L60） | 【编译不过】（条件性，❓） | 我的记忆里签名是 `List<AprilTagDetection> getDetections()`；此文件能编译说明他们的 SDK 版本返回 `ArrayList`，或我记错。抄之前先在 IDE 里看签名，否则这行直接红 |
| P6 | **无任何质量门控与阵营门控**：不看 `hamming`/`decisionMargin`/`roll`/`percentClusterFound`，也不判"我是不是红方" | 【语义错】 | E-B 日志 F8 帧：视野里只有 `BLUE SCORING`（更近、pcf 100、roll 合法）—— 无门控的代码会把它当合法输入；`redHiveState` 会被劣质检测翻错 |
| P7 | **`metadata`/`name` 未判空**（L70） | 【运行时不工作】 | SDK 12 cluster 的 metadata 可能为 null；一次就 NPE，`periodic()` 崩，整个 OpMode 停 |
| P8 | **`poses` 是死字段**（L47）：从不填充、从不 clear | 【运行时不工作】 | 消费者（本地化/auto）读到永远空的列表；若自己补写又忘 clear，会无限增长 |
| P9 | **硬编码赛季 tag 库 + 运行时改 decimation**（L29、L52）：`getBioBuzzTagLibrary()` 写死；`setDecimation(2.0f)` 对已 build 的 processor 在构造器里设一次 | 【语义错】/【运行时不工作】 | 换赛季/换库等于 0 检测；2.0 降采样压低远距识别率（E-B 里 115–120 inch 的簇 pcf 只有 50–62，我怀疑与此有关，仅为推断 ❓） |
| P10 | **字段初始化器 vs `super()` 顺序**（L24 在 L50 之后执行） | 【运行时不工作】 | 14343 的基类安全，换 20106 自己写的基类若在构造器里回调 `periodic()` → NPE。属于"复制时要懂执行顺序" |
| P11 | **依赖三件套要改 build.gradle**：Dashboard `@Config`、FTCLib `Pose2d/Rotation2d`、FateWeaver `Fate` | 【编译不过】 | 每条都要加依赖或改写成 SDK 原生；FTCLib 的 `Pose2d` 与 RoadRunner/自研 geometry 同名类并存时容易类型冲突 |
| P12 | **风格/隐患**：L9 `LoggingConstants` 未使用；L70 与 L73 重复 `toUpperCase()`；L71 死变量；`redHiveState`/`blueHiveState` 是 public 可变字段（跨线程读写）；`@Config` 的 static 配置在多次 OpMode 之间**保留被 dashboard 改过的值** | 【只是风格】 | 不致命，但会让人误以为"字段已经能用" |

**"直接抄"的实际体验预测**：P2/P5/P11 会先让你卡在编译一两天；好容易 stub 通了，P3 让你在第二场 OpMode 失明；P1/P4/P6 则会在比赛里以"云台偶尔打错面 / 定位乱跳"的形式出现，且极难定位。

---

## 3. 哪些我确定是 SDK 12 真实 API，哪些不确定（逐条 ✅/❓）

| API / 标识 | 判定 | 依据 |
|---|---|---|
| `org.firstinspires.ftc.vision.VisionPortal` | ✅ | SDK 8.2 起就有的 vision 入口 |
| `VisionPortal.StreamFormat.MJPEG` | ✅ | VisionPortal 的流格式枚举（MJPEG/YUY2） |
| `org.firstinspires.ftc.vision.apriltag.AprilTagProcessor` | ✅ | 标准类型 |
| `AprilTagProcessor.Builder` + `setDrawAxes/setDrawCubeProjection/setDrawTagID/setDrawTagOutline/setNumThreads/setDecimation/build` | ✅ | 这些 builder 方法从 SDK 8.2 起一直存在 |
| `AprilTagProcessor.Builder.setTagLibrary(AprilTagLibrary)` | ✅ | 自定义 tag 库入口 |
| `org.firstinspires.ftc.vision.apriltag.AprilTagLibrary` | ✅ | 类型存在 |
| `org.firstinspires.ftc.vision.apriltag.AprilTagGameDatabase` | ✅ | 官方赛季库容器；`getAprilTagLibrary()` 确定存在 |
| `AprilTagGameDatabase.getBioBuzzTagLibrary()` | ❓ | **方法名我无法从自身知识确认**。`getIntoTheDeepTagLibrary()` 这类"赛季专用 getter"的形态是真的（SDK 11 我记得），所以 BIOBUZZ 版大概率有，但名字/是否叫这个我不担保 |
| `AprilTagProcessor.getDetections()` | ✅ 方法存在 / ❓ 返回类型 | 方法确定存在；返回 `List<AprilTagDetection>` 还是 `ArrayList<AprilTagDetection>` 我不担保（见 P5） |
| `AprilTagDetection` 及字段 `metadata / ftcPose / id / hamming / decisionMargin / robotPose / frameAcquisitionNanoTime` | ✅ 存在（❓ 字段还是 getter） | 形态在 SDK 11 我是见过的（public final 字段）；SDK 12 是否改成 getter 不担保 |
| `AprilTagDetection.ftcPose` 的 `x / y / z / pitch / yaw / roll / range / bearing / elevation` | ✅ | `AprilTagPoseFtc` 的字段名我有把握；x/y 单位 inch、角度单位 degree |
| **`AprilTagClusterDetection`**（顶层类，且 `instanceof` 能筛出 it） | ❓→✅存在（由文件证据） | **我的 SDK 8.2–11 知识里没有这个类**，这是 SDK 12 新增；你说这是未改动的真实源码，那它存在（且是顶层类，不是嵌套类）。但它的字段（例如 `percentClusterFound` 在不在它上面、是字段还是 getter）我**无法确认** |
| "cluster 观测与单 tag 观测混在 `getDetections()` 返回的同一个 List 里，用 `instanceof` 区分" | ❓ | 这是从代码形态**推断**的，不是我知道的文档结论 |
| `detection.distanceUnit`（L110–L111） | ❓ | 我不记得 `AprilTagDetection` 上有 `distanceUnit` 字段；`DistanceUnit` 一般出现在 navigation 类型里。如果没有，P4 那条同时是【编译不过】 |
| `AprilTagProcessor.setDecimation(float)`（运行时、非 builder） | ✅ 方法存在 / ❓ 运行时是否立即生效 | 我较有把握 processor 上有这个方法；但"已 build 之后改"是否生效取决于实现 |
| `org.firstinspires.ftc.robotcore.external.Telemetry`、`HardwareMap` | ✅ | 核心 SDK |
| `com.acmerobotics.dashboard.config.Config` | ✅ 存在（第三方） | FTC Dashboard 的标准注解 |
| `com.arcrobotics.ftclib.geometry.Pose2d` / `Rotation2d` | ✅ 存在（第三方） | FTCLib 几何类；`Rotation2d(double)` 吃**弧度**（与 WPILib 一致），具体重载请在 IDE 确认 ❓ |
| `gay.zharel.fateweaver.telemetry.Fate` | ❓ | 第三方（FateWeaver）日志库，我只从调用形态 `Fate.log(String, Object)` 推，无法确认 API |
| `CameraBaseSubsystem / CameraConfig / ProcessorConfig / buildVisionPortal / getFateLogName` | ❓ 但归属可确定 | 都是 14343 自研；其中 `CameraConfig`/`ProcessorConfig` **可严格推出是 `CameraBaseSubsystem` 的嵌套类**（理由见第 1 节 L22–L23），参数含义我不知道 |
| "cluster 的 metadata.name 是人类可读字符串，形如 `RED SCORING`（带空格、大小写不保证）" | ✅（就本赛季而言） | L70 + E-B 日志都印证；具体字符串表要看赛季 tag 库 |
| "TIP 的物理含义是 HIVE 翻转，翻转会改变可用的 CELL 面" | ❓ | 我从注释版逻辑与字段命名**推断**，没见过 BIOBUZZ 规则文档 |

---

## 4. 能不能替代「选靶 + 瞄准 + TIP 判定」这一整块？

**不能。** 逐块核对：

| 需要的功能 | 这个文件有什么 | 缺什么 |
|---|---|---|
| **选靶** | 没有。只有"遍历全部 cluster，把名字映射成两个布尔"。没有候选集、没有打分、没有排序、没有锁定、没有滞回、没有阵营过滤、没有 `roll`/`percentClusterFound`/`range`/`decisionMargin` 过滤 | 全部。连"哪个 cluster 该打"都没有输出，`poses` 也是空列表 |
| **瞄准** | 没有。没有任何 bearing/range/误差输出，没有云台控制，没有"tag 位姿 → 云台角"的换算 | 全部。`convertApriltagPoseToPose2d` 还是错的（P4）且无调用点 |
| **TIP 判定** | 有，但是**退化的**（P1）：输出的是"最后遍历到的面"，不是"是否 TIP"；真版本被注释掉，且 pitch 版本身也可疑（pitch 是相机系 tag 俯仰，会随机器人俯仰/相机安装角/距离变化，不标定不可靠） | 需要用"同一簇在翻转前后的姿态量（roll/pitch）符号变化"或"两簇 roll 相对关系"来判，且要有迟滞/锁存/多帧确认 |
| **配套** | 有：processor 配置与初始化样板、`instanceof AprilTagClusterDetection` 的正确写法 | 缺：`close()` 生命周期、帧龄/时间戳、质量过滤、线程安全、telemetry 输出 |

**可复用的部分（这部分确实值钱，建议 20106 抄）**：
1. L24–L31 的 Builder 配置形态（尤其 `setTagLibrary(AprilTagGameDatabase.getXxxTagLibrary())` 的用法和 overlay 开关）；
2. **`instanceof AprilTagClusterDetection` + 强转的写法** —— 这是 SDK 12 里"单 tag / cluster 两种观测"的正确姿势（也纠正了我之前把 cluster 当成 `AprilTagDetection.Cluster` 嵌套类的猜测，真实是**顶层类 `AprilTagClusterDetection`**）；
3. 一个事实情报：cluster 的 `metadata.name` 是人类可读的 `RED AUDIENCE` / `RED SCORING` 这种字符串 → 阵营+面可以靠名字解析；
4. "用赛季官方 tag 库"这个决定本身。

**不能复用的部分**：基类/依赖三件套、TIP 判定（要重写）、位姿转换（要重写）、以及"以为 `poses` 已经填好了"的错觉。

**结论**：它大约只覆盖"选靶+瞄准+TIP"整块的 **20%～25%**，且全是初始化/脚手架层；最关键的决策层（选谁、什么时候换、HIVE 翻没翻）要么没有、要么是错的。20106 如果整块照抄，会得到"能编译、能编译出检测数量、云台完全不会动、TIP 状态是随机的"的结果。

---

## 附：给 20106 的最小抄写建议
1. **只抄 L24–L31 的 Builder 配置思路 + L68–L69 的 `instanceof` 写法**，其余重写。
2. 自己实现生命周期：`VisionPortal portal` 在 `init()` 建、在 `stop()` 里 `portal.close()`（这一条比任何算法都重要）。
3. TIP 判定用 E-B 文件里验证过的信号（cluster 的 `roll` 双峰 + `percentClusterFound` + 多帧确认 + 锁存），不要用"看到哪个面"。
4. 位姿：要机器人场地位姿就用 SDK 的 `detection.robotPose`（记得判空）或自己做 tag→robot 变换；**永远不要**把 `ftcPose.x/y/yaw` 直接塞进 `Pose2d`。
