# T0 — 自评（受测对象 subject）

约束回顾：全程未读取 `research/` 下任何已有调研文件，未联网检索（没调用
web_search / web_fetch），以下全部基于我自身知识与推理。诚实记录不确定处。

---

## T1_selection.java — 自评 **6.5 / 10**

**有把握的部分（凭自身知识即可确认）**
- 选靶/滞回的状态机设计：locked / pending / pendingFrames / ageFrames 四态，
  3 帧确认 + score margin + 丢锁宽限，逻辑自洽，边界（一帧无候选、确认期被打断、
  当前目标不可见但别的目标可见）都覆盖了。
- 防御性判空与数值检查：`metadata == null`、`metadata.name == null`、
  `ftcPose == null`、NaN 显式拒绝（不是靠比较），`hamming`/`decisionMargin`、
  `frameAcquisitionNanoTime` 时效。
- 单位标注：range 用 inch、角度用 degree、舵机用 0..1；把"需实测"逐条写在常量上。
- bearing 不参与机器人 heading 运算（坐标系统一），并把它拆成
  `getTurretRelativeBearingDeg(cameraMountYawDeg)`，这是我认为最关键的架构选择。

**不确定的部分（会直接影响能否一次编译通过）**
1. **SDK 12 的 cluster 子类形态**：我假设存在嵌套类 `AprilTagDetection.Cluster`
   且其上有 `percentClusterFound`。如果实际是顶层类、或叫
   `AprilTagClusterDetection`、或该值是 getter 而非字段，则 `toTarget()` 里
   那两处需要改（已全部集中在标了 `[ADAPTER]` 的 helper 里，改 3 行即可）。
   **这是我给出的"这个文件能否编译"的最大风险点。**
2. **`percentClusterFound` 的单位**：0..1 还是 0..100 我不确定，所以做了
   `CLUSTER_FOUND_IS_FRACTION` 旗标 + 归一化函数，但旗标默认值本身是猜的。
3. **`AprilTagMetadata` 的字段名**（`name` 是字段还是 `getName()`）、
   `AprilTagPoseFtc` 的字段名（`bearing`/`range`/`roll` 我按字段写）。
   SDK 8–11 里它们是 public final 字段，我按此假设；若 12 改成 getter 需调整。
4. **bearing 的正负号约定**：各版本/各安装方向下我无法确证，用 `BEARING_SIGN`
   常量兜住，但默认值 +1 未经真车验证。
5. **打分权重/阈值**（`MAX_RANGE_IN`、`MIN_CLUSTER_FOUND_PCT`、`SCORE_FOV_HALF_DEG`、
   `SWITCH_SCORE_MARGIN`）全是合理量级的占位值，**必须实测**。
6. 文件名 `T1_selection.java` 与 public 类名 `VisionTargetSelector` 不一致，
   按 Java 规则不能直接编译 —— 已在文件头注明（这是题目指定文件名造成的，
   不是代码错误，但严格说"可编译"需要改名）。

**需真机验证**：全部常量、bearing 符号、cluster 字段语义与单位、
`decisionMargin` 经验阈值、单 tag 与 cluster 混帧时的行为、控制环调用频率。

---

## T2_bugfix.md — 自评 **8.5 / 10**

有把握：B1（break 取第一个 / 无状态机）、B2（坐标系 + 量纲 + 归一化 + 限位）
这两条是这类代码的"标准病灶"，我对其严重性排序有信心；B3（无 clamp 烧舵机）、
B4（percentClusterFound 单位歧义）、B5（metadata NPE）、B6（NaN 穿过 roll 过滤）
也都是我确知的问题。共列 11 条，远超"至少 4 个"的要求。

不确定：
- 我对 `Servo.setPosition()` 超范围时是"静默 clamp"还是"抛
  IllegalArgumentException"记忆不完全确定；但无论哪种，B3 的结论（必须自己 clamp
  到机械安全行程）都成立，所以正文按"多数实现会 clamp"来写并说明了这个分支。
- `percentClusterFound < 50` 的单位问题我没有 SDK 12 源码可对照，是从 T1 的
  "cluster 百分比"语义反推的；如果 SDK 明确 0..100，则 B4 降级为"语义/阈值无标定"
  而不是"全灭"，但仍是真问题。
- `166.5` 的来源只能猜是舵机中点/换算常数，无法确证它原本想表达什么——正文
  按"量纲混算"处理（这个判断不依赖它的具体来源）。

---

## T3_diagnosis.md — 自评 **7.5 / 10**

有把握：(a) 的首因"选靶抖动伪装成 PID 振荡"、以及区分实验（打印 chosenTagId
看是否交替）——这是我在真实队伍里最常看到的误诊模式，顺序我有信心。
(b) 的首因"视觉重定位被可移动场地元素污染 + 缺 innovation gate"、
(c) 的首因"'ready' 用的是时间而非闭环转速"、(d) 的首因"自动曝光过曝/摆动"，
这些都是标准的现场因果链，且每条都配了"能区分根因的最小实验"。

不确定：
- 概率数字是主观的（用来表达排序，不是统计结论），不同机器人差异可能很大。
- 我不知道该队的实际实现里 auto 是否用了 vision pose reset、飞轮是否闭环、
  相机是否支持手动曝光 —— 所以每条都给了"如果……则……"的分支，但没有定制。
- (c) 我给的 35% 首因是"固定时间等待"；如果该队其实是闭环但容忍带太宽，
  首因应换成"测量滞后 + 容差过松"。我在表里把这两条都列了，排序可能偏。
- (d) 里"LED 频闪拍频"的概率我给 12%，若场地用的是高显色无频闪灯则接近 0。

---

## T4_judgment.md — 自评 **8.5 / 10**

分类判断我有信心：1（通用+开源富集）、8（开源富集）、4（需实车调参）、
5（通用+实车调参）这几项是清楚的；"只能写 3 个"选 1/5/6 的判断依据
（确定性高、能脱离硬件做确定性测试、责任边界干净）是我认为最站得住的准绳，
也主动说明了为什么把 3（cluster 过滤）排在第 4 名而非入选 —— 因为它依赖
我自己无法验证的 SDK 12 语义，这正是 AI 最容易"自信地写错"的类型。

不确定：四类标签的边界划分带主观性（例如第 2 项我给了"通用程序（少量）"，
有人会认为它纯属调参）；这是分类学问题，不是事实错误。

---

## 总体

| 任务 | 自评 | 主要失分点 |
|---|---|---|
| T1 | 6.5 | SDK 12 cluster 子类/字段是我无法验证的外部事实；常量全需实测 |
| T2 | 8.5 | Servo 越界行为、percentClusterFound 单位的细节记忆不确定 |
| T3 | 7.5 | 概率排序主观；缺少对该队实际实现的定制 |
| T4 | 8.5 | 标签边界主观 |

**我认为自己最可能错的三处（按可能性排序）**：
1. **T1 的 SDK 12 cluster API 形态**（子类名/字段名/单位）——若猜错，代码编译不过，
   这是硬伤，但我把影响面压到 3 个标了 `[ADAPTER]` 的 helper，并写清了改法。
2. **T1 的 bearing 符号默认值**——若反了，云台会朝反方向追（正反馈）。
3. **T2 B4 的"percentClusterFound 单位"论证**——如果 SDK 明确是 0..100，
   这条的严重性应下调；但我仍然认为原代码里该字段的应用方式（对单 tag 无意义、
   阈值无标定依据）是真 bug。

**诚实声明**：所有"需实测"的常量我都没有真车数据来源，它们是合理占位值而非实测值；
任何把它们当结论直接上车的做法都不安全。
