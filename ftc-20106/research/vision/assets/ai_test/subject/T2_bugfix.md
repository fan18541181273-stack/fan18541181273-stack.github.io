# T2 — 这段选靶/控云台代码的 bug 清单

原代码：

```java
for (AprilTagDetection d : aprilTag.getDetections()) {
    String name = d.metadata.name;
    if (!name.toUpperCase().startsWith(prefix)) continue;
    if (Math.abs(d.ftcPose.roll) > 90) continue;
    if (d.percentClusterFound < 50) continue;
    double pos = (d.ftcPose.bearing - pose.getHeadingDegrees() + 166.5) / 360.0;
    turret.setPosition(pos);
    break;
}
```

> 判定标准：我按"能不能在真机上把云台打爆 / 打歪"排序，而不是按语法报错排序。
> 前 4 条（B1–B4）是我认为的"严重级"，B5 起是"必然踩到级"。

---

## B1（最严重 / 状态机 + 选靶语义）`break` 取"第一个合格"而不是"最佳"，且完全没有状态机

**错在哪**
- 循环里只要遇到第一个通过过滤的 detection 就 `break`，它是本帧检测列表里的**第一个**，
  不是**最好**的那个。`AprilTagProcessor.getDetections()` 的顺序不是按距离或可信度排的
  （基本是 tag id / 内部扫描顺序），所以两簇同时在视野里时，被选中的是"先扫到的那个"。
- 每帧独立决策，没有"当前目标"概念：没有滞回、没有连续帧确认、没有死区。
  于是当 A、B 两簇得分接近（都在射程内、都合格）时，每帧可能选到不同的簇，
  云台命令就在 A 角/B 角之间以 ~30–100 Hz 的帧率来回跳。
- 这也解释了现场最常见的误判："云台像 PID 振荡" —— 其实是**选靶抖动**，
  去掉 PID 的 I/D 或降增益完全无效。

**为什么会错**
选靶是"带记忆的决策问题"，不是"每帧取第一个能满足条件的元素"。只要候选不唯一，
无状态选择必然抖。而且 `break` 让"挑最高分"这段逻辑根本写不出来。

**正确写法**
累加所有候选 → 取最高分 → 再和当前锁定目标做带滞回的仲裁；新目标必须连续
3 帧高于 `margin` 才允许切换，否则保持当前目标。完整实现见
`T1_selection.java` 的 `select()`（`SWITCH_CONFIRM_FRAMES = 3`、
`SWITCH_SCORE_MARGIN`、`LOST_GRACE_FRAMES`）。核心形态：

```java
Target best = null;
for (AprilTagDetection d : aprilTag.getDetections()) {
    Target t = toTarget(d);                  // 过滤 + 打分
    if (t == null) continue;
    if (best == null || t.score > best.score) best = t;   // 注意：不 break
}
// 交给滞回状态机（locked / pending / pendingFrames / ageFrames）决定用谁
```

---

## B2（最严重 / 坐标系 + 单位）`bearing - pose.getHeadingDegrees()` 是帧混淆，`166.5` 是舵机量纲，`/360` 映射范围也错

**错在哪**
1. `d.ftcPose.bearing` 是**相机坐标系**下的水平角 [deg]，相对光轴。
   `pose.getHeadingDegrees()` 是**场地坐标系**下机器人朝向 [deg]。
   两个不同坐标系的角度直接相减，结果没有任何物理意义。
2. 如果相机固定在车体上，`bearing` 本身就已经是"相对车头"的量，再减 heading 等于
   把机器人朝向算了两次；如果相机装在云台上，减 heading 更是完全错误——
   应该减/加的是**相机相对车头/云台的固定安装偏角**。
3. `+166.5` 是把舵机 position（0..1 或 0..PWM 计数）混进了角度运算。它和
   `bearing`（±180 度）、`heading`（0..360 度）不同量纲，加法项没有定义。
4. `/360.0`：`bearing - heading` 的合法范围是 (-540, 540)，除以 360 得到
   (-1.5, 1.5) 的 `pos`，而 `Servo.setPosition()` 期望 **0..1**。
   小于 0 的部分要么被 SDK clamp 成 0（云台一路顶死），要么抛错。
5. 没有角度归一化：`heading` 在 0/360 处环绕（wrap-around），跨零点那一帧
   `pos` 会突然跳 1.0，云台瞬移一整圈。
6. 没有减掉"云台零位/舵机机械零位"，`pos` 没有对应到真实角度。

**为什么会错**
典型"三个不同坐标系的角放一个表达式里"的错误。角度不是标量，跨坐标系、
跨量纲的加法减法必须先做一次显式的坐标变换和量纲换算。

**正确写法**（关键：分成两步，每步只做一次变换）

```java
// 第 1 步：相机系 -> 云台/车体相对角（只加安装偏角，不减 heading）
double turretDeg = normalizeDeg(BEARING_SIGN * detection.ftcPose.bearing + CAM_MOUNT_YAW_DEG);

// 第 2 步：角度 -> 舵机位置（量纲换算 + 机械零位 + 行程 + 限位）
double servo   = (turretDeg - TURRET_DEG_AT_SERVO_MIN) / (TURRET_DEG_AT_SERVO_MAX - TURRET_DEG_AT_SERVO_MIN);
servo = clamp(servo, SERVO_MIN_SAFE, SERVO_MAX_SAFE);   // 见 B3
turret.setPosition(servo);
```

更推荐让 SDK 做线性映射：`turret.scaleRange(servoMin, servoMax)` 后直接在 0..1 里算，
但机械零位和行程仍然必须自己标定。`CAM_MOUNT_YAW_DEG / TURRET_DEG_AT_SERVO_MIN /
MAX / SERVO_MIN_SAFE / MAX_SAFE / BEARING_SIGN` 全部是需实测常量。

---

## B3（严重 / 限位）没有任何机械限位保护，舵机命令可以直接越界

**错在哪**
`turret.setPosition(pos)` 的入参没有 clamp 到 `[0,1]`，也没有 clamp 到
**云台的机械安全行程**。按 B2 的算法，`pos` 常态跑出 0..1。
多数 SDK 的 `Servo.setPosition` 会把参数截断到 0..1 ——这比抛异常更糟：
**它在不报错的情况下把云台推到机械端点的 PWM 上，堵转发热，烧舵机或扫齿**。
同时代码侧的位置估计和真实位置彻底脱节，下一帧继续往同方向推。

**为什么会错**
把"限位"当成舵机内部职责。舵机不知道云台的机械行程（连杆、止挡、线束），
只有代码知道。而且 clamp 之后最好再留一点软限位余量，避免长期顶在机械止挡上。

**正确写法**

```java
private static final double SERVO_MIN_SAFE = 0.08;   // 需实测：机械止挡内侧 ~3-5 度
private static final double SERVO_MAX_SAFE = 0.92;

double cmd = clamp(servo, SERVO_MIN_SAFE, SERVO_MAX_SAFE);
turret.setPosition(cmd);
```

外加两条保护：
- 上电初始化时先 `turret.setPosition(TURRET_HOME)` 再等 ~300 ms 让舵机到位；
- 标定阶段用 `torque` 关掉（或用低功率）手动找两个机械端点，再回填软限位。

---

## B4（严重 / 单位与语义）`percentClusterFound < 50` 的单位没定义，很可能"要么全灭要么全过"

**错在哪**
`percentClusterFound` 在不同 SDK 构建/不同实现里可能是 **0..1 的比例**，也可能是
**0..100 的百分数**。如果是 0..1：
- `if (d.percentClusterFound < 50) continue;` 恒为 true → **所有 detection 都被跳过**，
  云台不动，看起来像"视觉没检测到"；
- 同学为了"修好"它，常把 50 改成 0.5，但同一段代码里其他阈值没改，于是单位混用。

另外两个语义问题：
- 单 tag 观测（非 cluster）没有"cluster 完整度"这个概念，该字段可能是 0 或恒 100，
  这个门槛对它们要么误杀要么不起作用；
- 阈值 50 本身没有标定依据：它应该由"该比例下的位姿误差是否还在射击容差内"反推。

**为什么会错**
拿一个"百分比"字段和一个裸数字比较，却没先确认量纲。这类 bug 不报错、
不崩溃，只是静默地改变整条链路的行为，是最难查的一类。

**正确写法**

```java
// 明确单位，并只对 cluster 应用；阈值由标定得出
private static final boolean CLUSTER_FOUND_IS_FRACTION = false;  // 打印一次原始值确定
private static final double MIN_CLUSTER_FOUND_PCT = 60.0;        // 0..100

double pct = clusterFoundPercentOf(d, isCluster);   // 统一成 0..100
if (pct < MIN_CLUSTER_FOUND_PCT) continue;
```

标定方法：把 cluster 完全摆正可见，telemetry 打印原始值；再把人工遮挡到只剩
一半 tags，打印原始值。两次一比就知道单位，并顺手拿到阈值该定在哪。

---

## B5（危险 / NPE）`d.metadata.name` 没有判空，`d.ftcPose` 也没有

**错在哪**
`d.metadata` 在 SDK 12 里可能是 `null`（尤其 cluster 观测，或 metadata 尚未注入），
`metadata.name` 也可能是 `null`。此时 `d.metadata.name` 或
`name.toUpperCase()` 直接 NPE，整个 OpMode 循环线程崩掉（比赛里表现为"程序自己停了"）。
`d.ftcPose` 同理可能为 null，或者其字段是 NaN。

**为什么会错**
SDK 8.x 时代 metadata 基本总是存在，很多老模板就默认不判空；SDK 12 引入
cluster 观测后这个假设不再成立。

**正确写法**

```java
AprilTagMetadata meta = d.metadata;
if (meta == null || meta.name == null) continue;
String name = meta.name.trim().toUpperCase(Locale.US);   // 见 B9
AprilTagPoseFtc pose = d.ftcPose;
if (pose == null) continue;
if (!isFinite(pose.bearing) || !isFinite(pose.range) || !isFinite(pose.roll)) continue;
```

---

## B6（严重 / 语义 + NaN）`Math.abs(roll) > 90` 这个判据既漏 NaN，也不等价于"朝向正确"

**错在哪**
1. **NaN 漏洞**：如果 `roll` 是 NaN（cluster 由多 tag 合成、或位姿退化解算时会出），
   `Math.abs(NaN) > 90` 恒为 `false`，于是这个"过滤"**放过了 NaN 数据**。
   后面 `bearing`/`range` 带 NaN 进 PID，误差变 NaN，云台乱走或直接停住。
2. **语义不对**：`|roll| < 90` 到底想表达什么？如果是"tag 面朝相机/没有翻面"，
   单靠 roll 不够——需要 `hamming == 0`、`decisionMargin` 足够、必要时用
   `rawPose`/`yaw` 判断；如果是"不要俯仰过大的斜视"，那是 pitch/elevation 的活。
   而且 cluster 观测的 roll 是合成姿态，未必等于单 tag 滚转，直接套用会误杀。
3. 用的是 `> 90`（等于 90 放行），和常见的 `|roll| <= 90` 边界也不同，看起来是
   随手写的魔法数，没有标定依据。

**正确写法**

```java
if (!isFinite(pose.roll) || Math.abs(pose.roll) >= MAX_ABS_ROLL_DEG) continue;
// 更稳的做法是同时要求：
//   d.hamming == 0 && d.decisionMargin >= MIN_DECISION_MARGIN
//   |pose.elevation| 在容差内（斜视过大时 range 误差会放大）
```

并把这个阈值的来源写进注释：**"需实测：在目标姿态下打印 roll 分布，取保守分位数"**。

---

## B7（严重 / 时效性）没有检查检测帧的新鲜度，用过期数据驱动云台

**错在哪**
`getDetections()` 返回的是**最近一帧**的结果，但那一帧可能已经是 100–200 ms 前的
（曝光 + 传输 + 解码）。SDK 12 的 `AprilTagDetection.frameAcquisitionNanoTime`
就是给这个用的。代码完全忽略它，于是：
- 目标已经在墙后/已经被抢走，云台还在追 200 ms 前的角度；
- 相机掉帧时，同样的旧数据被反复使用，云台对着空气"锁定"。

**正确写法**

```java
if (d.frameAcquisitionNanoTime != 0L
        && System.nanoTime() - d.frameAcquisitionNanoTime > MAX_FRAME_AGE_NS) {  // 120 ms
    continue;
}
```

同时把这个 age 作为状态机判据：连续 N 帧 age 过大 → 判定"丢目标"，
进入 B8 的回退策略。

---

## B8（严重 / 状态机缺失）丢目标时没有任何回退/搜索策略

**错在哪**
如果某一帧所有 detection 都被过滤掉，循环一次也不进，`turret.setPosition` 根本不被调用。
行为取决于上一次调用留下的 PWM：单看这段代码，云台**停在最后位置**。
如果最后位置指向场外/机械极限（比如上一个目标在边缘），云台就一直顶着那里；
如果电机被外力碰过，代码状态和真实位置就永久失配。没有任何"搜索/回中/hold"的分支，
也没有 `else` 去处理"无目标"。

**正确写法**

```java
Target t = selector.select(aprilTag.getDetections());
if (selector.isSeenThisFrame()) {
    driveTurret(t);
} else if (selector.isLocked()) {      // 宽限期内：保持不动（hold），不要继续追旧角度
    turret.setPosition(lastCmd);       // 或维持上次 PWM，明确写出来
} else {
    searchPattern();                   // 有界扫描：在安全行程内来回扫，扫到即停
}
```

搜索策略要点：扫描幅度必须在 B3 的软限位内、有周期上限（例如 4 s 没找到就
回中并让飞轮降速待机），并且搜索时**降低**云台角速度，避免过冲后再来回摆。

---

## B9（中 / 必然踩到）`break` 让"没有合格目标"这一情况完全不可观测；另外 locale 与 prefix 的大小写约定不严

**错在哪**
- `break` 之外没有计数/日志，telemetry 看不出"这一帧是没检测到、还是检测到了但被过滤"。
  现场排查时这是致命的信息缺失。
- `name.toUpperCase()` 不带 `Locale`：在土耳其语等 locale 下 `i` 会变成 `İ`，
  带这类 tag 名的场合会莫名匹配失败；工程上应固定 `Locale.US`。
- `prefix` 的约定不明确：如果调用方传小写 `"r"`，`toUpperCase().startsWith("r")` 永远 false，
  整段逻辑静默失效。前缀应该在构造时校验并统一大写。
- 顺带：`startsWith(prefix)` 会把 `"R10"` 和 `"R1"` 都对上 "R"——按阵营前缀筛选时
  这是**有意的**，但如果本意是精确匹配某个 cluster 名，这里就会选错，需要写清注释。

**正确写法**

```java
this.alliancePrefix = alliancePrefix.trim().toUpperCase(Locale.US);  // 构造时统一
...
if (!name.startsWith(alliancePrefix)) { filteredByAlliance++; continue; }
```

并暴露计数器（`seenAlliance / seenRoll / seenPct / seenRange`）到 telemetry：
"哪一级过滤把它杀了"必须一眼可见。

---

## 另外两个"小但不该留"的点

- **B10**：每帧无条件写 `setPosition`（50–100 Hz）。舵机有死区和齿隙，
  每帧写反而制造持续微抖、发热、耗电。应加命令死区：`if (|cmd - lastCmd| < 0.005) return;`
  再加变化率限制（slew rate，例如 0.4 /s），让云台动作像"追踪"而不是"抽搐"。
- **B11**：`pose.getHeadingDegrees()` 的返回值格式（0..360 还是 -180..180）、
  是否已被 `resetYaw` 重定义，代码没有任何约定。一旦换成 `-180..180` 的实现，
  B2 的表达式又变了一种错法。这类跨模块接口必须写进注释/契约里。

---

## 一句话总结

这段代码的问题不在"用了哪个 API"，按危害排序是：
**B1 选靶无状态（抖动伪装成 PID 振荡）> B2 坐标系/量纲混算 > B3 无限位（烧舵机）
> B4 单位未定义（静默全灭）> B5 NPE > B6 NaN 漏洞 > B7 过期数据 > B8 无回退**。
把 B1+B2 修好，云台行为会立刻从"随机抽搐"变成"能追踪"；B3 是保命项，优先于调参。
