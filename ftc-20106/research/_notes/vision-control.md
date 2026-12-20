# BIOBUZZ 自瞄（AprilTag Cluster）+ 飞轮/云台控制 — 可落地细节
抓取时间：2026-11-19。**web_search 调用：1 次（失败，DeepSeek 搜索端点返回 `TypeError: terminated`，未取得任何结果）**；其余全部 `web_fetch`。
因此本笔记的 BIOBUZZ 实测数值来自 **14343 开源仓库源码**（比搜索二手信息更硬），官方簇语义来自 FTC Docs。

## 抓取清单（全部 fetch 成功）
1. https://ftc-docs.firstinspires.org/en/latest/apriltag/index.html
2. https://raw.githubusercontent.com/FIRST-Tech-Challenge/ftcdocs/refs/heads/main/docs/source/tech_tips/tech-tips/tech-tip-apriltag-clusters/tech-tip-apriltag-clusters.rst ← **簇语义权威来源**
3. https://ftc-docs.firstinspires.org/en/latest/apriltag/vision_portal/visionportal_overview/visionportal-overview.html
4. https://ftc-docs.firstinspires.org/en/latest/apriltag/vision_portal/apriltag_pose/apriltag-pose.html
5. https://ftc-docs.firstinspires.org/en/latest/apriltag/understanding_apriltag_detection_values/understanding-apriltag-detection-values.html
6. https://ftc-code.gitbook.io/tech-toolbox/please-visit-the-new-link/turrets.md（旧版，已被新站取代）
7. https://ftc-tech-toolbox.vercel.app/docs/Commonly%20Programmed%20Modules/shooter（几乎空页）
8. https://ftc-tech-toolbox.vercel.app/docs/Control%20Theory/pid（PID 调参顺序）
9. https://www.chiefdelphi.com/t/ftc-14343-escape-velocity-biobuzz-build-thread/524080（+ ?page=2，post 33）
10. https://docs.wpilib.org/en/stable/docs/software/advanced-controls/introduction/tuning-flywheel.html
11. https://docs.wpilib.org/en/stable/docs/software/advanced-controls/introduction/tuning-turret.html
12. https://docs.limelightvision.io/ + /sitemap.xml + /pipeline-apriltag/apriltag-3d
13. **源码**：https://github.com/escape-velocity-14343/WhatKindOfFruitIsThis-（master）
    - `subsystems/shooter/ShooterSubsystem.java`（LUT + SOTM + 云台角）
    - `subsystems/shooter/flywheel/FlywheelBaseSubsystem.java`（FF+PID）
    - `subsystems/shooter/turret/TurretSubsystem.java`、`hood/HoodSubsystem.java`
    - `subsystems/PositionConstants.java`、`util/DataInterpolator.java`、`util/PoseEstimator.java`、`util/TimeSource.java`
    - `subsystems/vision/apriltag/ApriltagSubsystem.java`

## 结论速览
- 簇检测里**没有 tag id 可选**：一簇只回一条 `AprilTagClusterDetection`，`metadata.name` 是 `RED SCORING` / `RED AUDIENCE` / `BLUE SCORING` / `BLUE AUDIENCE` 这类全名（官方 Figure 3 实测值）。选靶 = 名字阵营前缀 + `|ftcPose.roll| < 90` + `percentClusterFound`。
- 簇的 `ftcPose` = **CELL 开口中心**，所以 `range/bearing/elevation` 天然就是"到得分口"的射击量，不需要再算 tag 中心偏移。
- 云台角 = `-(atan2(Δy,Δx) - robotHeading)`，14343 用**双舵机 + 166.5° 偏置**，`pos=(deg+166.5)/360`，PWM 拉到 544–2472µs。**开环无反馈**，这是最大隐患。
- 飞轮 = `SimpleMotorFeedforward(kS,kV,0) + PIDController(kP,0,kD)`，速度低通用"编码器速度 ⊕ Δpos/Δt"混合。**kS→kV→kP→(kD)→kA** 顺序。
- SOTM = 迭代 TOF（10 次）+ **`offsetSeconds = 0.0875`** 的速度历史回看 + `DataInterpolator` 时间戳插值。这就是"延迟补偿"的最简可落地形态。

---

## 1. Cluster 选择逻辑

### 官方语义（务必按这个写）
- SDK 12.0 起 `.getDetections()` 同时可能返回 `AprilTagSingleDetection` 与 `AprilTagClusterDetection`；
  只要 tag 属于某个簇，**绝不会**再以 single 形式返回 → BIOBUZZ「4 簇、无 single tag」。
- 一簇中只要 1 个 tag 被看到就返回该簇，**每簇每帧最多 1 条**。
- 簇的 `metadata` **保证非 null**（SDK 靠 library 才知道它属于簇）；single 的 `metadata` 可能为 null（未入库/无尺寸）。
- 官方判据（tech-tip 原文）：
  1. `metadata.name` 首字母 = 己方阵营（`R`/`B`）；
  2. `|ftcPose.roll| < 90` → 正立、可得分；≥90 多半是倒扣的 CELL，不可得分。
- `percentClusterFound`（int %）是"簇内多少 tag 可见"——官方明确说 **不能单独用它否掉目标**，要和 roll 一起看。
- `ftcPose / rawPose / robotPose` 声明在 **基类** `AprilTagDetection` 上，簇/单 tag 都能直接读；`.id`、`.metadata` 在子类上，必须 cast。

### 伪代码
```
best = null
for d in aprilTag.getDetections():
    if not (d is AprilTagClusterDetection): continue      # BIOBUZZ 不该出现，防御性跳过
    c = d as AprilTagClusterDetection
    if c.metadata == null: continue                        # 理论不会发生
    name = upper(c.metadata.name)
    if not name.startsWith(myAlliancePrefix): continue      # "R" / "B"
    if abs(c.ftcPose.roll) >= 90: continue                  # 倒扣 → 不可得分
    if c.percentClusterFound < MIN_PCT: continue            # 建议 50，别设太高
    if c.ftcPose.range > MAX_RANGE: continue                # 超出射程
    score = w1*percentClusterFound - w2*abs(c.ftcPose.roll) - w3*range   # 可选
    if best == null or score > best.score: best = (c, score)
return best
```
> 额外纪律：**锁靶要加滞后**。别每帧重选，否则两簇 visibility 抖动会让云台来回甩。
> 做法：新目标必须连续 N 帧（N≈3）得分高于当前目标才切换。

### Java（可直接改）
```java
import org.firstinspires.ftc.vision.apriltag.AprilTagDetection;
import org.firstinspires.ftc.vision.apriltag.AprilTagClusterDetection;

private static final double MIN_PCT = 50.0;
private static final double MAX_RANGE_IN = 96.0;

public AprilTagClusterDetection selectTarget(List<AprilTagDetection> dets, String alliancePrefix) {
    AprilTagClusterDetection best = null;
    double bestScore = -1e9;
    for (AprilTagDetection d : dets) {
        if (!(d instanceof AprilTagClusterDetection)) continue;      // 防御性
        AprilTagClusterDetection c = (AprilTagClusterDetection) d;
        if (c.metadata == null) continue;

        String name = c.metadata.name.toUpperCase(Locale.ROOT);
        if (!name.startsWith(alliancePrefix)) continue;               // "R" 或 "B"
        if (Math.abs(c.ftcPose.roll) >= 90.0) continue;                // 倒扣不可得分
        if (c.percentClusterFound < MIN_PCT) continue;
        if (c.ftcPose.range > MAX_RANGE_IN) continue;

        // 正立 + 可见度高 + 近 优先
        double score = c.percentClusterFound - 2.0 * Math.abs(c.ftcPose.roll) - 0.5 * c.ftcPose.range;
        if (score > bestScore) { bestScore = score; best = c; }
    }
    return best;
}
```
调参入口：`AprilTagProcessor.Builder().setTagLibrary(AprilTagGameDatabase.getBioBuzzTagLibrary())`（14343 用法），
`setDecimation(2.0f)`；`setNumThreads(2)`。

⚠️ 14343 的 `ApriltagSubsystem.periodic()` **没有做**阵营/roll 过滤，只是把所有 detection 转成 `Pose2d(x, y, yaw)` 塞进 list —— 也就是说他们的自瞄**并没有真正用簇语义选靶**。抄他们代码时这块必须自己补。

---

## 2. 云台角度换算与限位

### 数学
设场地系 `+X` 前、`+Y` 左，`θ_r` = 机器人朝向（IMU，CCW 正）。
```
bearing   = atan2(y_goal - y_turret, x_goal - x_turret)      // 世界系方位角
θ_rel_cmd = normalize(bearing - θ_r)                         // 云台相对机身的角
```
**这就是全部换算**。`ftcPose.bearing` 是"相机需要转多少度"，若相机装在云台上，`bearing` 直接就是 `−θ_rel` 的误差量，可以省掉场地坐标（但会引入相机安装角偏差，需要标定 `cameraYawOffset`）。

14343 实现（注意取负 + 加偏置）：
```java
double turretRad = AngleUnit.normalizeRadians(
        Math.atan2(diff.getY(), diff.getX()) - robotPose.getRotation().getRadians());
Angle turretAngle = Radians.of(turretRad).times(-1);   // 负号 = 舵机安装方向
```

### 舵机换算 + 限位（14343 实测参数）
```java
public class TurretSubsystem extends SubsystemBase {
    private static final double OFFSET_DEG = 166.5;   // pos=0 对应的机械角
    private static final double MIN_DEG = -150.0;     // ← 用你自己的机械极限改
    private static final double MAX_DEG =  150.0;

    public TurretSubsystem(HardwareMap hw) {
        turret1 = (ServoImplEx) hw.get(Servo.class, "turret1");
        turret2 = (ServoImplEx) hw.get(Servo.class, "turret2");
        PwmControl.PwmRange r = new PwmControl.PwmRange(544, 2472);  // REV 扩展行程
        turret1.setPwmRange(r); turret2.setPwmRange(r);
    }

    public void setDegrees(double deg) {
        double d = Math.max(MIN_DEG, Math.min(MAX_DEG, deg));        // 软限位
        double pos = (d + OFFSET_DEG) / 360.0;
        pos = Math.max(0.0, Math.min(1.0, pos));                     // 硬限位兜底
        turret1.setPosition(pos);
        turret2.setPosition(pos);                                     // 双舵机同号，注意齿轮反向
    }

    public double getDegrees() { return turret1.getPosition() * 360.0 + OFFSET_DEG; }
}
```
要点：
- 单圈 360° 映射 → 超出 `[0,1]` 会被 SDK 截断，**限位必须在映射前做**，否则表现为"贴边卡住"。
- 双舵机对顶安装时，其中一个要 `setDirection(REVERSE)`，否则互怼烧舵机。
- `getDegrees()` 读的是**指令值**，不是实测角。舵机断电/被撞后零点丢失 → init 必须先回零位。

### 电机+编码器云台（20106 更可能是这种）
```java
static final double TICKS_PER_DEG = 5.18;  // 实测：转 90°，读 tick，90/tick
static final double MIN_T = -600, MAX_T = 600;   // 软限位（tick）

double targetTicks = Math.max(MIN_T, Math.min(MAX_T,
        (θ_rel_cmd + zeroOffsetDeg) * TICKS_PER_DEG));
motor.setTargetPosition((int) targetTicks);
motor.setMode(DcMotor.RunMode.RUN_TO_POSITION);
```
标定法（tech-toolbox 原文）：命令转 90°，喂不同 tick 直到接近 90°，`scaling = 90/tick`。
`RUN_TO_POSITION` 只用 P 增益，跟踪移动设定值会滞后 → 想跟 SOTM 必须自己写位置环 + 速度前馈。

### 「限位」真正难的地方
一旦 `|θ_rel_cmd| > MAX`，有两个选择，必须显式写：
1. **饱和**：云台打到极限，靠底盘转向补（推荐，行为可预测）；
2. **绕远路**：反转 360°，会绕线、且耗时 0.5s+，比赛中基本不可接受。
另外要处理 **±180° 环绕**：`normalize()` 之后若 `|Δ| > 180` 要走短路，但云台若限位 ±150，短路也可能越界 → 先判限位再加环绕。

---

## 3. 俯仰 / 距离表

### 3.1 14343 实测表（**真实可用，直接抄作起点**）
单位：距离 = 机器人到 CELL 开口的水平距离 (inch)；RPM 为负 = 电机反向安装；TOF = 飞行时间 (s)。

**Pollen（花粉）**
| dist | flywheel RPM | counterroller RPM | TOF |
|---:|---:|---:|---:|
| 37.3 | 2600 | 4000 | 0.6521 |
| 45.7 | 2600 | 4000 | 0.6521 |
| 53.0 | 2400 | 4700 | 0.6521 |
| 58.0 | 2500 | 4700 | 0.726 |
| 68.0 | 2600 | 4700 | 0.726 |
| 75.0 | 3000 | 5000 | 0.800 |
| 90.0 | 3000 | 5200 | 0.800 |

**Nectar（花蜜）**
| dist | flywheel RPM | counterroller RPM | TOF |
|---:|---:|---:|---:|
| 48 | 3100 | 4900 | 0.55 |
| 51 | 3100 | 4900 | 0.60 |
| 55 | 2900 | 5100 | 0.80 |
| 67 | 3400 | 4900 | 0.90 |
| 93 | 3900 | 5700 | 1.00 |

读表要点：
- **非单调**（53in 处 2400 比 45.7in 的 2600 低）→ 说明表是"打中了就记一笔"的经验点，不是物理曲线。抄表要重测，别信插值端外推。
- 14343 的 **hood 完全没参与**：`hoodAngle` 在 `ShooterState` 里恒为 `Degrees.of(0.0)`（比赛 post-mortem 也承认 "Hood straight up doesn't work"）。所以他们实际是**单自由度：只调 RPM**。
- 距离超过 90in（pollen）/93in（nectar）后代码里 `Range.clip` 会**钳在表尾**，等于"再远也不加转速" → 必须自己决定是钳位还是拒绝开火。

### 3.2 如果真的有俯仰舵机（20106 形态）
两个自由度时不要把 RPM 和 hood 一起乱调。推荐策略：

**规则：近距用"陡 + 低转速"，远距用"平 + 高转速"。**
物理原因：球从开口进入后要"落"进去，入射角太平容易打在开口上沿弹回（14343 实测 backspin 导致 24/43 = **44% 弹框**）；陡角下降段短、更容易进。

**示例表**（⚠️ 这是物理模板，不是实测；假设：出射角 θ 从水平算起、发射点比开口中心低 Δh = 10in、有效出射速度 v ≈ 185 in/s、g = 386.1 in/s²。用前必须重测）

| dist (in) | hood θ (° from horizontal) |
|---:|---:|
| 40 | 77 |
| 50 | 74 |
| 60 | 70 |
| 70 | 67 |
| 80 | 61 |
| 90 | 55 |

生成方法（有物理依据，能当"第二张表"的初值）：
```
R(θ) = (v cosθ / g) · ( v sinθ + sqrt( (v sinθ)² + 2 g Δh ) )
```
固定 v，对每个目标距离用二分法解 θ。反过来固定 θ 就是 14343 的"只调 RPM"表。

**标定流程（两步，别混在一起）**
1. 固定 hood 在中间角（如 60°），逐个距离二分 RPM 直到 5 发 ≥4 中；记录 TOF（手机 240fps 或两段慢放）。
2. 固定 RPM 在远距值，对短距二分 hood；观察弹框率，取弹框率最低的角，而不是"最准"的角。
3. 每个格子重复 3 次（电压满/中/低），差异 >5% 说明该点不可信，缩小网格。

**为什么别用 RPM 硬算速度**：`v = η·ω·r`。4" 轮 2600rpm → 轮面 544 in/s ≈ 45 ft/s，而 60in 射程实际只需要 ~150 in/s ≈ 13 ft/s，反推 `η ≈ 0.28`。η 由压缩量、硅胶硬度、润滑、球表面决定，**换一次压缩就变**（14343：压缩从 400rpm/球 降到 250rpm/球 后，整表降 400rpm，2700→2300）。所以 RPM 表只能实测。

---

## 4. 飞轮：feedforward + PID

### 4.1 公式
```
u = kS·sgn(v_sp) + kV·v_sp + kA·a_sp  +  kP·e + kI·∫e + kD·de/dt
    └──────── feedforward ────────┘     └──── feedback ────┘
e = v_sp − v_measured
```
- **只有 FF 没有 PID**：负载（球）冲击后回不来；**只有 PID 没有 FF**：稳态必留误差（摩擦 + 反电动势需要恒定电压维持转速），WPILib 原文明确说"PID-only 对飞轮是很差的方案"。
- 定速飞轮 `kA` 只在升速瞬间有用，稳态可以留 0（14343 就是 `SimpleMotorFeedforward(kS, kV, 0)`）。
- `kD` 对**恒定设定值**几乎没用（WPILib："kD is not useful for velocity control with a constant setpoint"）。别照抄 PIDF 模板。

### 4.2 单位陷阱（最容易翻车）
gain 的量纲完全取决于你喂进去的速度单位：
- `kV` 单位 = 伏特 / (速度单位)。喂 rev/s → `kV` 是 V/(rev/s)；喂 RPM → V/RPM，两者差 60 倍。
- 14343 的写法是**故意混用**的：FF 收 `RotationsPerSecond`，PID 收 `RotationsPerMinute`。所以 `kV` 与 `kP` 不同量纲，改单位必须两个一起改。
- 建议：**全部统一到 rev/s（或 RPM）再调**，并在注释里写死单位。

### 4.3 调参顺序（照这个顺序，不要跳）
| 步 | 做什么 | 判据 |
|---|---|---|
| 1 | `kS`：开环慢升压直到轮子刚转 | 最大不转的电压 = kS（舵机/齿轮静摩擦大的机构尤其重要） |
| 2 | `kV`：单点 `kV=(V−kS)/v_ss`，再取 3–5 点做最小二乘 | 稳态转速误差 < 2% |
| 3 | `kP`：从 0 加到开始围绕设定值振荡，再退一半 | 阶跃 0.1–0.3s 收敛、无持续振荡 |
| 4 | `kD`：只在设定值频繁变化（多距离连射）时才加 | 加完振荡变大就退回 0 |
| 5 | `kA`：只治升速过冲 | 升速超调 < 3% |
| 6 | 速度低通：`v = k·v_encoder + (1−k)·(Δpos/Δt)` | 设定值附近抖动幅度降到编码器 1–2 LSB |

14343 的实现（含低通，`kLowPass` 对 pollen/nectar 分别配）：
```java
// periodic()
int currentTicks = motor.getCurrentPosition();
int deltaTicks = currentTicks - lastTicks;
double lowPass = isPollen.getAsBoolean() ? cfg.kLowPassPollen : cfg.kLowPassNectar;

lastTicksPerSecond = motor.getVelocity() * lowPass
                   + (deltaTicks / timeSince.seconds()) * (1 - lowPass);
timeSince.reset(); lastTicks = currentTicks;

currentVelocity = RotationsPerSecond.of(lastTicksPerSecond * cfg.rotationsPerTick);

double ff = velFF.calculate(targetVelocity.into(RotationsPerSecond));
double fb = velPid.calculate(currentVelocity.into(RotationsPerMinute),
                             targetVelocity.into(RotationsPerMinute));
setPower(ff + fb);     // ← 注意 14343 这里是 setPower，不是 setVelocity
```
注意 `setPower(ff+fb)` 而不是 `setVelocity()`：这样 FF 才是"真正的电压前馈"，也才能在低电量时保持同一转速。若用 `DcMotorEx.setVelocity()`，SDK 内部 PID 会和你叠加，等于双环。

### 4.4 双飞轮（20106）
两个电机同轴：`kV` 与 `kS` 大致按 1/2 摊（每个电机承担一半负载），但**不要分别调**——让 leader 读编码器、follower 跟随同一 `setPower`。分别闭环会互相打架（两个编码器读数永远不完全一致）。

---

## 5. 延迟补偿（从简到繁，按需选）

延迟来源量化（FTC 典型）：相机曝光 + 传输 30–80ms、AprilTag 解算 10–30ms、`getDetections()` 到用上 1 帧 20–40ms、舵机/电机响应 60–150ms。**总 100–250ms**，在 3 ft/s 横移下 = 3–7 inch 偏差，足以打框。

### 方案 A（最简，1 个常数）：把延迟当"预瞄"
```java
static final double LATENCY_S = 0.0875;   // 14343 实测值，先抄再用你的车重测
double omegaDeg = imu.getAngularVelocity().zRotationRate;   // deg/s
double aimDeg = clampAngle(bearingDeg + omegaDeg * LATENCY_S);  // 补偿"测得的角度已经过期"
```
只补旋转。平移靠底盘速度前馈（见方案 C）。

### 方案 B（推荐）：时间戳 + 历史插值
`DataInterpolator<T>` + `TimestampedData<T>`：每帧把 `(System.nanoTime()/1e9, value)` 存进环形缓冲，取数时用**记录时刻**而不是"现在"。
```java
// 每帧
poseHistory.addData(new TimestampedData<>(TimeSource.getTimestamp(), robotPose));
velHistory.addData(new TimestampedData<>(TimeSource.getTimestamp(), robotVelocity));

// 用的时候：取"这一帧图像真正拍摄的时刻"
double tCapture = TimeSource.getTimestamp() - LATENCY_S;
Pose2d pastPose = poseHistory.getData(tCapture);
PoseVelocity2d pastVel = velHistory.getData(tCapture);   // 14343 就是这么取速度的
```
两个硬约束：
- `DataInterpolator.getData()` 内部按"新→旧"遍历，`data.get(0)` 是最新；`clearOld()` 只在 `KEEP_SECONDS >= 0` 时生效 → **必须 `setKeepSeconds(0.5~1.5)`**，否则内存一路涨。
- 请求时间超出缓冲 → 会静默返回最近值，看起来"补偿没效果"。要打 log 检查。

`PoseEstimator` 是同一套思路的正规版：`m_odometryPoseBuffer`（`BUFFER_DURATION = 1.5s`）+ `m_visionUpdates` 时间戳对齐 + 闭式卡尔曼增益。想融合视觉定位就直接用它，别自己写。

### 方案 C：SOTM（shoot-on-the-move）迭代 TOF
核心思想：**球飞行期间机器人会动，所以要把目标"挪"到未来视角上**。
```java
double vx = vel.linearVel.x.into(InchesPerSecond);
double vy = vel.linearVel.y.into(InchesPerSecond);

double d = robotPose.getTranslation().getDistance(goal.getTranslation());
double tof = tofLUT.get(d);

for (int i = 0; i < 10; i++) {                       // 迭代收敛，10 次足够
    goalXOffset = vx * tof;                          // 也可以乘 k∈[0.5,1]
    goalYOffset = vy * tof;                          // 球不会 100% 继承底盘速度
    double dx = robotPose.getX() - (goalX - goalXOffset);
    double dy = robotPose.getY() - (goalY - goalYOffset);
    d   = Math.hypot(dx, dy);
    tof = tofLUT.get(d);
}
```
- `tofLUT` 就是 §3 那张 TOF 表（14343 用 `TunableInterpLUT`，本质是 FTCLib `InterpLUT` + dashboard 可改）。
- 迭代收敛条件：`|Δtof| < 0.01s`；TOF 表对距离近似线性，一般 3–5 次就稳。
- `enableSOTM` 必须是**可关的开关**：静止时关掉能省掉所有抖动。

### 方案 D：云台速率前馈（真正消掉滞后）
位置环追移动设定值必然滞后。云台在机身上，机器人转 `ω` 时云台要保持世界指向，必须反向转：
```java
double cmd = θ_rel_ff + kP * error;
θ_rel_ff = -(ω_robot) * (LATENCY_S + SERVO_TAU_S);   // SERVO_TAU_S ≈ 0.08~0.15
```
没有这一项，底盘一转向云台就"追不上"，误差靠 kP 硬扛 → kP 一大就振荡。

---

## 6. 常见坑（按踩坑概率排序）

1. **不 cast 就读 metadata** → `AprilTagDetection` 上没有 `.metadata`/`.id`，编译不过或拿到 null。簇必须 `(AprilTagClusterDetection)`。
2. **用 `percentClusterFound` 单独否目标** → 官方明确反对。正确组合：阵营前缀 + `|roll| < 90` + pct 作为 "健康度" 参考。
3. **把簇的 roll 当"CELL 倾角"** → 它是**簇自身**相对相机的滚转。CELL 只有"正立/倒扣"两态，用它做二值判断就好，别当连续量做反馈。
4. **相机装云台 vs 装机身搞混** → 装云台：`bearing` 直接是云台误差，但云台一动 `ftcPose` 全变（反馈回路）；装机身：要自己加 `θ_r`，且云台转动不改变 `bearing`（更稳）。两者切换时**必须重新标定 `cameraYawOffset`**，否则恒差几度。
5. **`PwmControl.PwmRange` 不设** → 默认 500–2500µs 行程，用了 544–2472 的舵机会在两端被截，表现为"角度到不了/贴边嗡嗡响"。
6. **360° 舵机当闭环用** → `getPosition()` 是**指令回读**，不是编码器。撞一下、断电、齿轮跳齿都不可知。14343 的云台就是这种开环结构，这也是他们"云台掉两次"之外没暴露出来的隐患。
7. **`transfer` 阈值逻辑写反** → 14343 实际 bug：飞轮掉出目标区间就关 transfer，球减速后仍撞进 shooter → "球莫名打太短"。修法：**进区间后不再关**；飞轮与 counterroller 的阈值放同一处判断（否则飞轮出界时 counterroller 目标掉到 0）。
8. **`setPower` vs `setVelocity` 混用** → 双环打架，表现为"低电量时转速整体下移"或"高频抖"。选一个。
9. **单位不统一** → rev/s、RPM、ticks/s 三种混着喂 FF 和 PID，调参永远调不好（14343 的 kV 与 kP 就是不同量纲）。
10. **编码器分辨率当成精度** → 低速时 `getVelocity()` 量化误差大，靠 `Δpos/Δt` 融合救；还抖就切 bang-bang（14343 提过"近目标考虑切 bang-bang"）。
11. **LUT 端点外推** → 14343 用 `Range.clip` 钳在 `[min+0.1, max−0.1]`，等于射程外不给补偿。要显式决定"钳位 or 拒绝开火"，别让它在远处静默输出表尾值。
12. **改了机械不重测表** → 压缩量、润滑、轮子磨损任一变化，整表平移 200–400rpm。
13. **Pinpoint 旋转漂移**（间接毁掉自瞄）：`pinpoint.recalibrateIMU()` 非阻塞、约 250ms，之后立刻 init 舵机 → 校准被打断。修法：校准放一切动作之前 + `sleep(500)`；飞轮不平衡的振动也会漂，可加橡胶减振座。
14. **两簇同时可见时无锁靶** → 云台来回甩，看起来像"PID 振荡"，实际是状态机问题。加 N 帧确认 + 得分滞回。
15. **忘了 `clearOld()` 要配 `setKeepSeconds`** → 历史缓冲无限增长，几秒后开始掉帧。

---

## 7. 缺口 / 未验证
- **web_search 完全不可用**（DeepSeek 端点 `TypeError: terminated`）。所以：20106 的具体机构（双飞轮直径、云台传动比、俯仰舵机行程）**没有拿到任何公开数据**，§3.2 的表是物理模板而非实测。
- BIOBUZZ 的 `metadata.name` 完整四名单只从 tech-tip 的 Figure 3 推断为 `RED SCORING` / `RED AUDIENCE` / `BLUE SCORING` / `BLUE AUDIENCE`；**没有从代码/官方 library 源确认拼写**。上线前建议跑一次 `ConceptAprilTag` 把 `metadata.name` 全打到 telemetry 上。
- CELL 开口中心的实际高度、开口尺寸未获得 → §3.2 的 `Δh = 10in` 是假设，直接影响俯仰表。
- `AprilTagClusterDetection` 是否暴露 `rawPose` 的簇中心定义（相对簇原点的偏移量）官方文档未给出数值，只有"指向开口中心"的定性描述。
- 14343 的 hood 代码保留了但角恒为 0，所以"俯仰 + 距离"两自由度方案在他们仓库里**没有可抄的实现**。
- 未验证 `setDecimation(2.0f)` 对 4 个 tag 的小簇的召回影响（远距离/大倾角时可能掉到 <50% pct）。
