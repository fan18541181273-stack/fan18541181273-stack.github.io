# 第 5 章 飞轮速度环：从模型辨识到 kS/kV 与电压补偿

| 项目 | 内容 |
|---|---|
| 适合谁 | 想真正弄懂飞轮/速度环的 FTC 队员、其他队伍的程序员、教练。会一点 Java 即可，控制理论可以零基础。 |
| 前置章节 | 第 1 章（FTC 程序如何运行）、第 2 章（`gogogo` 与 `Robot`）、第 4 章（机构控制与安全，尤其供球/挡板）。 |
| 预计阅读 | 正文约 60 分钟；加练习约 90 分钟。 |
| 需要什么 | 电脑即可（读代码、算公式、看 JSON）。要自己产生新数据才需要机器人。 |

> 本章出现的 RPM 都按代码的 `TICKS_PER_REV = 28.0` 口径换算。仓库把“28 还是 537.7”列为未验证项；如果实际刻度不同，所有 RPM、kV 和历史数据都要整体重标。详见文末“事实核对与不确定点”。

## 本章学习目标

学完本章，你应该能：

1. 用“开环/闭环、前馈/反馈”解释：为什么飞轮不能只靠 P 控制。
2. 会做 `ticks/s → RPM` 的换算，会算 50 ms 测速窗口带来的量化台阶，并说清一阶低通滤波的取舍。
3. 从 `duty = a + RPM/K` 推出“过原点 kF 为什么必然有固定偏差”，并解释 `kF*` 的最小最大公式。
4. 逐行读懂生产 `ShooterSubsystem` 的 `update()` 和 `updateVoltage()`，说清 kS/kV/kP、`V_REF/V_bus`、限幅、目标覆盖和到速判据。
5. 区分 12-07 旧程序数据与 12-16 生产静态数据，判断哪些结论能外推、哪些不能。

## 先看结论

1. 飞轮要持续克服摩擦和反电动势，P 在目标处会输出 0；所以稳态必须由**前馈**（模型）撑住，**反馈**只负责修误差和抗扰动。WPILib 的飞轮教程给的也是这个结论。
2. 12-07 的 5 点辨识得到 `duty = 0.0454 + RPM/6116`。旧律 `kF·target` 过原点，表达不了 0.0454 的截距；把 kF 按最小最大误差改成 `1.77e-4` 后，稳态误差从约 100–150 RPM 降到约 10–15 RPM 量级。
3. 12-16 的生产律改成 `kS + kV·target + kP·error`，三项统一按 `V_REF/V_bus` 缩放。约 12.6 V、无球静态验证：2800–4200 RPM 的滤波均值误差为 −4.7 ~ +5.8 RPM；3425 RPM 约 −1.15 RPM。
4. 这些数字只说明“**稳态、无球、约 12.6 V、单电压区间**”。喂球掉速与恢复、13 V 以上高压、位置表都还没有验证。旧 `ShooterBasic` 的 8 次喂球数据（平均掉 105 RPM、恢复中位约 300 ms）不能拿来证明新代码的动态性能。
5. 本章最值得学的不是抄参数，而是这套流程：**先辨识对象 → 用模型设计控制律 → 把电压作为显式变量 → 用 Dashboard 扫点验证 → 明确写下没验证什么**。

---

## 5.1 为什么需要一个速度环

### 5.1.1 发射要的是“每一发都一样快”

飞轮不是“转起来就行”的机构。球离开摩擦轮时的出口速度，直接决定射程与弹道；同样一组云台角度，转速不同，落点就不同。仓库的技术报告给过一个量级估算：射程近似与出口速度的平方成正比，3% 的速度波动会对应约 6% 的射程差，4 m 处约 24 cm（这是报告里的估算，不是赛场实测）。

所以飞轮的目标不是“某个功率”，而是“**某个转速**”。电池会掉压、摩擦会变、球会压上来——这些都会让开环功率对应的转速漂移。于是需要速度环。

### 5.1.2 开环与闭环

```text
开环（不测速）：
  你设一个功率 ──► 电机 ──► 飞轮
                 （实际多少 RPM？不知道，也不修正）

闭环（测速后修正）：
  目标 RPM ──► 误差 ──► 控制律 ──► 电机功率 ──► 飞轮
                 ▲                                  │
                 └──── 滤波 ◄── 编码器 ◄───────────┘
```

- **开环**：你给功率，电机转，但程序不知道实际转速。电池电压一掉、摩擦一大，转速就变；你也没有任何反馈来把它拉回来。
- **闭环**：编码器测转速，和目标比较，算误差，再根据误差修正功率。控制律可以用前馈 + 反馈（下一节解释）。

仓库里，`Robot.updateSensorsAndShooter()` 每圈先更新 Pinpoint，再调用 `shooter.update()`；`gogogo` 在主循环里调用它（[Robot.java:53–57](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/Robot.java#L53-L57)，[gogogo.java:77–78](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L77-L78)）。所以飞轮速度环不是某个按钮触发一次，而是只要 OpMode 在跑，它就在持续工作。

### 5.1.3 tick、秒和 RPM

FTC 电机编码器返回的是 `getVelocity()`，单位是 **ticks/s**（每秒多少个编码器计数）。代码里：

```text
rawRPM = ticksPerSec × 60 ÷ TICKS_PER_REV
```

- `60` 把“每秒”换成“每分钟”（RPM 的 M 是 minute）。
- `TICKS_PER_REV` 是“转一圈有多少个计数”。生产代码写的是 28.0。

代入目标 3425 RPM：

```text
3425 ÷ 60 × 28 ≈ 1598.3 ticks/s
```

如果测速窗口是 50 ms（仓库报告采用的口径），一个窗口里大约数到：

```text
1598.3 × 0.05 ≈ 79.9 个 tick
```

编码器是整数计数，差 1 个 tick 会怎样？在 50 ms 窗口里：

```text
1 tick / 0.05 s = 20 ticks/s
20 × 60 ÷ 28 ≈ 42.86 RPM
```

这就是仓库反复提到的“**约 42.86 RPM 的量化台阶**”。它不是说转速真的在 42.86 RPM 一跳，而是说**瞬时读数**会以这个粒度跳；瞬时曲线看起来抖，不代表 4 秒平均值一定差。12-16 静态扫点的 JSON 里，原始 RPM 的标准差约 29–57 RPM，但 4 秒均值误差却可以只有几 RPM——这就是量化和平均的关系。

> ⚠️ **刻度风险**：`ShooterBasic.java:62` 的注释写着“裸电机 28；goBILDA 5202 填 537.7”，而生产用的是 28.0。537.7 与 28 相差约 19.2 倍，通常对应“电机轴计数”和“带减速箱输出轴计数”两种口径，具体要以实物与官方规格核对。如果代码用错刻度，目标 3425 代表的真实转速会完全不同，kV 和历史数据也要全部重标。仓库的 [STATUS.md:65](../FtcRobotController/reports/STATUS.md#L65) 和 [shooter-plan.md:42–44](../FtcRobotController/reports/shooter-plan.md#L42-L44) 都把它列为未验证项。

另外，**只有 `shooter1` 的编码器接了**，`shooter2` 的编码器没有接（[tuning.md:31–34](../FtcRobotController/reports/tuning.md#L31-L34)、[STATUS.md:45–46](../FtcRobotController/reports/STATUS.md#L45-L46)）。所以速度环的反馈只来自一个电机；另一个电机是否出力一致、是否被拖累，程序看不见。

### 5.1.4 低通滤波：把抖动变平滑的代价

原始 RPM 有量化跳变和噪声。生产代码在反馈前做一个一阶低通：

```text
filteredRPM += RPM_FILTER_COEFF × (rawRPM − filteredRPM)
RPM_FILTER_COEFF = 0.40
```

“一阶低通”用大白话说就是：**每次只把测量值往原始值挪一部分**。系数 0.4 表示每次挪 40%。它越接近 1，跟得越快但噪声越多；越接近 0，越平滑但越迟钝。仓库报告按 50 ms 节拍估算，α=0.4 大约引入 100 ms 的相位滞后（[PID自动整定报告.md:102](../docs/PID自动整定报告.md#L102)）。

这个取舍很关键：

- 用原始值做反馈，P 会把量化噪声放大，输出会抖，甚至可能振荡。
- 用滤波值做反馈，控制更稳，但球撞上来时反馈会慢半拍，恢复时间被拉长。
- 所以“静态 4 秒均值很准”和“动态立刻恢复”是两件事；滤波和量化是它们之间的第一层原因。

代码里同时保留 `rawRPM` 和 `filteredRPM`：控制用后者，遥测两个都给出。12-16 的静态扫点表同时列出了原始均值和滤波均值，就是这个原因。

### 5.1.5 前馈与反馈：一句话分工

- **前馈（feedforward）**：根据模型，提前给出“维持这个转速需要的功率”。不需要等误差出现。
  - `kS`：常值部分，对应摩擦/死区。
  - `kV · target`：随转速增长的部分，对应反电动势。
- **反馈（feedback）**：看到目标与实测差多少，再补多少。
  - `kP · error`：误差越大补得越多；误差为 0 就不补。

为什么不能只用反馈？因为稳态时目标 = 实测、误差 = 0，纯 P 的输出就是 0——但飞轮明明还需要功率来克服摩擦和反电动势。WPILib 飞轮教程把这件事讲得很直接：速度环需要前馈，纯反馈无法在保持转速的同时提供稳态功率；前馈负责稳态，反馈负责抗扰和修正模型误差。

这也解释了两个常见误解：

- “加 P 就能把误差消掉”——P 只能把误差按比例缩小；要彻底消掉需要模型前馈（或积分，但积分有别的代价）。
- “既然有反馈，为什么还要测模型？”——因为稳态功率必须由某个东西提供；没有前馈，P 就必须长期保持一个非零误差来“顶住”摩擦，这就成了“有差控制”。

本章后面会一直用这几个符号：

```text
target      = 目标 RPM（设定值）
rawRPM      = 编码器换算的瞬时 RPM
filteredRPM = 低通后的 RPM（代码用它做反馈）
e           = target − filteredRPM（代码里的 errorRPM）
scale       = V_REF / V_bus（电压补偿系数）
power       = 归一化功率指令（duty，−1 ~ 1）
```

注意：**代码中的 `errorRPM` 是“目标 − 实测”**。正数表示实际偏低。旧报告有些表格用的是“实测 − 目标”，符号正好相反；文末会专门说这件事。

---

## 5.2 旧 kF 模型：为什么总有固定偏差

### 5.2.1 对象模型：摩擦让直线不过原点

12-07 的 `ShooterBasic` 做了 5 个转速点的静态标定，初始参数是 `kF = 1.5e-4`、`kP = 5e-4`（[PID自动整定报告.md:209](../docs/PID自动整定报告.md#L209)）。当时测得：

| 目标 RPM | 实测 RPM | 代码口径 `e = 目标 − 实测` | 稳态功率 duty |
|---:|---:|---:|---:|
| 2800 | 2675 | +125 | 0.4823 |
| 3200 | 3066 | +134 | 0.5471 |
| 3600 | 3457 | +143 | 0.6117 |
| 4000 | 3851 | +149 | 0.6745 |
| 4200 | 4046 | +154 | 0.7069 |

> 原报告表 5-1 的“误差”列写的是 −125 ~ −154，那是按“实测 − 目标”算的；这里统一改成代码的“目标 − 实测”，方便和后面的公式对照。原始数据见 [PID自动整定报告.md:209–221](../docs/PID自动整定报告.md#L209-L221)。

把稳态功率和实测转速做最小二乘，得到：

```text
duty = a + RPM / K
a = 0.0454（截距，摩擦/死区）
K = 6116 RPM/duty
```

五个点的拟合残差小于 0.002 duty（[tuning.md:9–21](../FtcRobotController/reports/tuning.md#L9-L21)）。你可以随手验一个点：2675 RPM 时，模型预测 `0.0454 + 2675/6116 = 0.4828`，实测 0.4823，几乎一致。

“人话”解释：

- 飞轮要先交一笔“**摩擦税**”：即使目标只有低速，也要给约 0.0454 的 duty 才能维持。
- 每多要 6116 RPM，就再多给 1 份 duty；所以速度越高，需要的功率越多。
- 这两件事合起来，就是一条**不过原点**的直线。

### 5.2.2 过原点的控制律为什么会有固定偏差

旧 `ShooterBasic` 的控制律是（[ShooterBasic.java:194](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/ShooterBasic.java#L194)）：

```text
u = kF · target + kP · (target − ω)
u = a + b · ω,   b = 1/K
```

设稳态误差 `e = target − ω`（正数 = 实际偏低）。把 `ω = target − e` 代入：

```text
kF·target + kP·e = a + b·(target − e)
```

整理得：

```text
e = [ a + (b − kF)·target ] / (kP + b)
```

这条式子能解释全部现象：

- 如果 `kF = b`（前馈斜率选对），稳态误差是 `e = a/(kP + b)`，与目标无关——**固定差一截**。因为截距 a 没有东西去补。
- 如果 `kF ≠ b`，误差会随目标线性变化；只能让某一个目标点刚好零误差。
- 因为 a > 0，靠 P 只能把误差除以 `(kP + b)`，不能把它变成 0；要让误差在任意 target 都为 0，需要 `a = 0` 且 `kF = b`，这对真实飞轮不可能。

用 12-07 的初始参数算一下：`kF=1.5e-4`、`kP=5e-4`、`a=0.0454`、`b=1/6116`。在 2800 RPM：

```text
e = [0.0454 + (1/6116 − 1.5e-4)·2800] / (5e-4 + 1/6116)
  ≈ +125 RPM（实际偏低）
```

在 4200 RPM：

```text
e ≈ +154 RPM
```

和表里的 +125/+154 对上了。可见那 100 多 RPM 的偏差**不是噪声，是模型结构造成的系统偏差**——报告里“五个点的误差全为负、随目标单调变差”说的就是它。

### 5.2.3 最小最大 kF*：把截距的账分摊到两端

既然只有一个斜率参数 `kF`，又不能加截距，怎么选最好？报告用的是**最小最大误差**：

在区间 `[ω_lo, ω_hi]` 上，误差 `e` 是 target 的线性函数，所以最大绝对误差一定出现在两端。让两端误差**等幅反号**，最大误差就被压到最小：

```text
kF* = b + 2a/(ω_hi + ω_lo)
    = 1/K + 2a/(ω_hi + ω_lo)

最大 |e| = a·(ω_hi − ω_lo) / [ (kP + b)·(ω_hi + ω_lo) ]
```

代入 `K=6116`、`a=0.0454`、`ω_lo=2400`、`ω_hi=4200`：

```text
kF* = 1/6116 + 2×0.0454/6600
    ≈ 1.773e-4（代码用 1.77e-4）
```

当 `kP=1e-3` 时，最大残差约：

```text
0.0454×1800 / [ (0.001+1/6116)×6600 ] ≈ 10.6 RPM
```

当 `kP=5e-4` 时，分母变小，残差约 18.7 RPM。

用人话解释：**既然前馈直线必须过原点，那就让低速时多给一点、高速时少给一点，把摩擦税造成的误差平均分摊到工作区两端，让最坏的那一点尽量小。** 这就是 `kF*` 里 `2a/(hi+lo)` 的含义。

12-07 实测结果在量级和方向上与这个预测一致（不是逐点精确吻合）：kF 改成 1.77e-4 后，3000/3500/4000 RPM 三点的 `目标−实测` 为 +9/−2/−11 RPM（[tuning.md:23–36](../FtcRobotController/reports/tuning.md#L23-L36)）；另一组 5 点数据给出的误差在 ±15 RPM 内（[PID自动整定报告.md:223–237](../docs/PID自动整定报告.md#L223-L237)）。报告说“±15”，调参记录说“±11”，是因为用的采样点不同，量级一致。

> 注意：`kF*` 不是飞轮的物理常数。它依赖你选的区间 `[lo, hi]`；区间端点 2400 RPM 并没有实测点（[PID自动整定报告.md:281](../docs/PID自动整定报告.md#L281)），是模型外推。它也不是“最终答案”——12-16 换成 `kS + kV` 之后，截距被显式表达，不再需要这个折中。

### 5.2.4 kP 能做什么、不能做什么

P 的作用是**误差出现后立刻补功率**。它能把稳态误差按 `1/(kP+b)` 缩小，也能加快扰动后的恢复；但它不能消除截距造成的模型偏差。

12-07 在 3400↔3800 RPM 做了阶跃扫描（α=0.4、kF=1.77e-4），数据见 [tuning.md:38–51](../FtcRobotController/reports/tuning.md#L38-L51)：

| kP | 上升时间 | 超调 | 稳定时间 | 备注 |
|---:|---:|---:|---:|---|
| 2e-4 | 987 ms | 15% | 5803 ms | 太慢 |
| 5e-4 | 518–660 ms | 3.4–7.5% | 809–822 ms | 稳但偏慢 |
| 6e-4 | 566–600 ms | 3.4–31% | 765–1515 ms | 重复性差 |
| 8e-4 | 313–988 ms | 6.5–10.1% | 1085–1780 ms | 重复性差 |
| 1.2e-3 | 219–401 ms | 4.3–23.8% | 569–799 ms | 最快，个别超调大 |

同一参数重复测，超调能从 3.4% 变到 31%；报告推断测试期间有外部加载（可能是手喂球），因此**这组数据只能说明“5e-4 ~ 1.2e-3 都可用”，不能精确排序**。最终选 `kP=1.0e-3`，是在可用区间里取偏快的一侧。报告自己定的验收判据是超调 ≤8%，但这组数据受噪声/外部负载影响，并没有被可靠验证——这一点很重要：**不要把“最终参数”误读成“每个指标都严格达标”**。

kP 的局限可以总结成三点：

1. **不能消除模型偏差**：P 的稳态输出是 `kP·e`，误差 e 永远要留一个非零值来产生功率。
2. **太大会放大量化噪声**：编码器 42.86 RPM 的量化台阶、滤波器滞后都会被 P 放大成输出抖动。
3. **太大也会影响动态**：报告里 1.2e-3 的个别超调已经到 23.8%；更大的 P 可能振荡、发热、机械冲击。

### 5.2.5 为什么没有 I，为什么没有 D

**没有 I（积分）**，不是“不会写”，而是有意的设计选择：

- 积分的作用是把长期误差累积起来，最终“顶掉”截距。但飞轮在喂球瞬间会出现大误差且持续一小段时间，积分会迅速累积；球离开后，积分还要慢慢“卸掉”，容易导致恢复期超调、甚至振荡。
- 本项目的截距是**已知的、可辨识的**，直接写进前馈（后来的 `kS`）比让积分去慢慢找更干净。
- 积分在输出限幅时还有“饱和/windup”风险；本项目没有抗积分饱和逻辑。
- WPILib 也明确指出：用积分来消除稳态误差通常不是最优做法，更好的方式是前馈 + 反馈。

**没有 D（微分）**：

- 12-07 试过 `kD=5e-6` 和 `1e-5`，上升时间、超调、稳定时间都没有实质改善（[tuning.md:45–47](../FtcRobotController/reports/tuning.md#L45-L47)）。
- 微分会对测量噪声敏感；在 42.86 RPM 量化、50 ms 窗口、一阶滤波滞后的条件下，D 很容易把噪声变成更大的功率抖动。
- WPILib 飞轮教程也指出：**目标不变的速度环，Kd 用处不大**，它主要在设定值变化时提供相位超前。
- 报告的结构分析里推荐过“前馈+PD”，但实测 kD 无改善，最终定稿 `kD=0`；生产代码因此干脆没有 kD 参数。

**没有 kA（加速度前馈）**：

- 当前主要工况是恒速；目标变化是 D-pad 的 25 RPM 小步进或自动阶段的阶跃。没有轨迹规划器，kA 暂时用不上。
- 如果以后要做快速变速/轨迹跟随，可以再考虑加速度前馈；现在不引入，避免多一个没验证的参数。

---

## 5.3 生产控制律：kS/kV/kP + 电压补偿

### 5.3.1 控制律全貌

当前生产 `ShooterSubsystem`（[ShooterSubsystem.java:99–129](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/ShooterSubsystem.java#L99-L129)）每圈做：

```text
rawRPM      = shooter1_ticksPerSec × 60 / 28
filteredRPM += 0.4 × (rawRPM − filteredRPM)

filteredVoltage ← 低通后的母线电压（α=0.10）
scale = clamp(V_REF / filteredVoltage, 0.85, 1.15)   // 仅当 VOLTAGE_COMP 且电压有效

e = targetRPM − filteredRPM
feedForwardPower = scale × (kS + kV × targetRPM)
feedbackPower    = scale × kP × e
power = clamp(feedForwardPower + feedbackPower, −0.1, 1.0)

targetRPM ≤ 0 时：power = 0
```

最终写给电机：

```text
shooter1.setPower(−power)
shooter2.setPower(+power)
```

所有增益都在 `V_REF = 12.1 V` 这个“参考电压域”里定义，所以三项都乘同一个 `scale`。当前默认值（[ShooterSubsystem.java:25–47](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/ShooterSubsystem.java#L25-L47)）：

| 名称 | 默认值 | 单位 / 含义 |
|---|---:|---|
| `kS` | 0.07495 | duty，常值前馈（摩擦/死区/测量偏差），在 `V_REF` 下 |
| `kV` | 1.6054e-4 | duty/RPM，速度前馈，在 `V_REF` 下 |
| `kP` | 1.0e-3 | duty/RPM，比例反馈，在 `V_REF` 下 |
| `V_REF` | 12.1 V | 增益标定时的参考电压 |
| `VOLTAGE_COMP` | true | 是否按 `V_REF/V_bus` 缩放三项 |
| `VOLTAGE_SCALE_MIN/MAX` | 0.85 / 1.15 | 电压补偿系数的上下限 |
| `VOLTAGE_FILTER_ALPHA` | 0.10 | 电压低通系数 |
| `RPM_FILTER_COEFF` | 0.40 | 转速低通系数 |
| `RPM_READY_TOLERANCE` | 100 RPM | “到速”判据带宽 |
| `RPM_INIT` | 3425 RPM | 上电默认目标 |
| `RPM_STEP` | 25 RPM | 手柄/D-pad 每次调整量 |
| `MIN_RPM / MAX_RPM` | 0 / 6000 RPM | 目标范围 |
| `USE_DASH_TARGET` | false | 测试用目标覆盖，默认关 |
| `DASH_TARGET_RPM` | 3425 RPM | 测试用目标值 |
| `MIN_POWER / MAX_POWER` | −0.1 / 1.0 | 输出限幅 |
| `TICKS_PER_REV` | 28.0 | 编码器刻度（未验证） |

### 5.3.2 为什么用 kS/kV，而不是继续用 kF

从公式看，`kS + kV·target` 就是一条截距为 `kS`、斜率为 `kV` 的直线；这正是对象模型 `duty = a + RPM/K` 想要的形状。它比“过原点再用 kF* 折中”多了一个自由度：

- `kV` 对应 `1/K`，是速度前馈的斜率。
- `kS` 对应 `a`，是常值前馈；摩擦、死区、电压测量/参考点的偏差都可以落在这里。
- `kP` 继续负责修误差和抗扰动，但不再被迫承担“补截距”的任务。

最终值 `kV = 1.6054e-4` 和 12-07 的 `1/K = 1.635e-4` 很接近；`kS = 0.07495` 则比旧模型的 `0.0454` 高。调参记录的解释是：**实际的常值前馈（摩擦/电压测量偏差）比旧模型高**（[tuning.md:144–145](../FtcRobotController/reports/tuning.md#L144-L145)）。报告没有把“摩擦”和“电压测量偏差”拆开验证，所以不要把它当成纯物理摩擦常数；把它理解成“在 `V_REF` 下让闭环稳态误差小的有效前馈”更准确。

### 5.3.3 电压补偿：把母线电压变成显式变量

直流电机的反电动势近似与转速成正比，而转速一定时，能用的电压取决于母线电压。母线电压高，同样的 duty 对应更高的电压，飞轮会更快；母线电压低，同样的 duty 飞轮会慢。理论上的关系是“维持同样转速所需的 duty 与母线电压成反比”，所以代码用：

```text
scale = V_REF / V_bus
```

并把 `kS、kV、kP` 三项都乘上 `scale`。三者在 `V_REF` 下都是 duty，量纲一致，所以统一缩放是自洽的。几个例子（直接由公式算出）：

| 母线电压（滤波后） | `scale = 12.1/V_bus` | 说明 |
|---:|---:|---|
| 12.6 V | 0.960 | 12-16 静态验证时的典型值 |
| 13.32 V | 0.908 | 12-16 部署时 Dashboard 的读数；当时飞轮尚未启动 |
| 11.6 V | 1.043 | 低电压，需要更大的 duty |

`V_REF = 12.1` 是**标定参考**，不是“当前电池电压”。不要因为今天电池是 12.6 V 就把 `V_REF` 改成 12.6——那会把整套增益的定义改掉，需要重新整定。电压补偿的意义正是：**增益只在 `V_REF` 标定一次，运行时按实际 `V_bus` 换算**。

电压从哪来？

- 代码在 `hardwareMap.voltageSensor` 里找：先找名字正好是 `Expansion Hub 2` 的；找不到再找名字里含 `expansion` 的；再找不到就用第一个；没有传感器就返回 null（[ShooterSubsystem.java:80–97](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/ShooterSubsystem.java#L80-L97)）。
- 电压做低通 `α=0.10`；第一次有效读数直接作为初值。
- `v <= 1.0` 或 `v > 30.0` 视为无效，直接返回，保留上一次滤波值；这只影响 `filteredVoltage`，`rawVoltage` 已经被写成新读数（[ShooterSubsystem.java:131–148](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/ShooterSubsystem.java#L131-L148)）。
- 没有电压传感器时，`rawVoltage` 和 `filteredVoltage` 都设为 `V_REF`，于是 `scale=1`，电压补偿等于没开。遥测的 `Shooter 电压源` 会显示 `none`，要检查。

补偿系数被限制在 0.85–1.15。按 `V_REF=12.1` 换算：

```text
scale = 0.85  ⇔  V_bus ≈ 14.24 V
scale = 1.15  ⇔  V_bus ≈ 10.52 V
```

超出这个范围，补偿系数不再继续变——这是一个安全/稳定性边界，但也意味着极端电压下补偿不完整。**高电压（13 V 以上）和低电压下的补偿效果都还没有做 A/B 验证**（[STATUS.md:68–70](../FtcRobotController/reports/STATUS.md#L68-L70)）；当前只有约 12.6 V 一组数据。

### 5.3.4 目标、限幅、状态和遥测

- **目标**：`targetRPM` 是实例状态，默认 `RPM_INIT=3425`。`gogogo` 的 D-pad ↑/↓ 和手柄 2 的 LB/RB 调用 `adjustRpm(±25)`（[gogogo.java:87–88](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L87-L88)，[gogogo.java:105–106](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L105-L106)）；`AutoPath` 直接用 `setTargetRpm()`。自动路线用 3375 RPM，第一发 3355、第四发 3350（[AutoPath.java:38](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L38)，[AutoPath.java:46–47](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L46-L47)）。
- **测试目标覆盖**：`USE_DASH_TARGET` 为 true 时，`update()` 每圈把 `targetRPM` 设成 `DASH_TARGET_RPM`。它默认 false；打开后**会覆盖手柄和 AutoPath 的目标**，只适合调参。静态扫点工具会临时打开，结束时在 `finally` 里恢复（[static-sweep.mjs:112–116](../FtcRobotController/tools/tuner/static-sweep.mjs#L112-L116)，[static-sweep.mjs:174–183](../FtcRobotController/tools/tuner/static-sweep.mjs#L174-L183)）。如果扫点进程被强杀，可能留在打开状态；用完要手动确认。
- **目标为 0**：`targetRPM <= 0` 时，前馈、反馈、输出全部置 0；`stop()` 也会把目标清零并直接写 0。`gogogo` 启动后飞轮会直接朝默认目标转，调试时先确保飞轮周围安全。
- **输出限幅**：`−0.1 ~ 1.0`。最小值不是 0，而是允许轻微的负功率（反向制动）；最大值 1.0 是满 duty。限幅在 `kS/kV/kP` 计算之后，所以即使误差很大，输出也不会超过 1。
- **到速判据**：`isReady()` 的定义是 `target > 1 RPM` 且 `|target − filteredRPM| ≤ 100 RPM`（[ShooterSubsystem.java:181–184](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/ShooterSubsystem.java#L181-L184)）。这是一个**起转完成**的粗门槛，不是精度指标：目标 3425 时，3325~3525 都会被判“到速”。自动阶段用它等飞轮起转（[AutoPath.java:248–254](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L248-L254)），但 12-16 静态验证用的是 4 秒均值，不是这个开关。
- **遥测**：`gogogo` 把目标、实际（滤波）、原始、误差、功率、前馈、反馈、电压、原始电压、补偿系数、有效 kS/kV/kP 拆成单独的数值字段（[gogogo.java:149–163](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L149-L163)），另有“到速/电压源”文字字段。这样做的直接原因是：Dashboard 的 Graph 对每一行只做 `parseFloat`，组合字段只会画第一个数（[2026-12-16.md:53–59](../FtcRobotController/reports/log/2026-12-16.md#L53-L59)）。
- **反馈只用 shooter1**：`shooter2` 的编码器没接。两个电机方向必须反相驱动；代码里 `shooter1` 写 `−power`、`shooter2` 写 `+power`，并且两者都设为 `REVERSE`。12-10 曾因为方向配反导致两电机互顶、转速 0、电流约 3 A、电压被拉低（[2026-12-10.md:28–40](../FtcRobotController/reports/log/2026-12-10.md#L28-L40)）。不要把它们改成同号。

---

## 精读代码

> Java 小抄：`public static double kS` 是类级变量，Dashboard 的 `@Config` 能改它；`+=` 是“自己加上后面的值”；`clamp(x, lo, hi)` 把 x 限制在 `[lo, hi]`；`&&` 是“并且”，`||` 是“或者”；`getVelocity()` 读编码器，`setPower()` 写电机。`@Config` 来自 FTC Dashboard，不是 FTC SDK 自带的；它把 `public static` 字段暴露到网页配置面板。

### 代码 1：`update()` 前半段——目标、测速、滤波、电压

[ShooterSubsystem.java:100–114](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/ShooterSubsystem.java#L100-L114)：

```java
public void update() {
    if (USE_DASH_TARGET) {
        targetRPM = clamp(DASH_TARGET_RPM, MIN_RPM, MAX_RPM);
    }

    rawRPM = shooter1.getVelocity() * 60.0 / TICKS_PER_REV;
    filteredRPM += RPM_FILTER_COEFF * (rawRPM - filteredRPM);

    updateVoltage();

    errorRPM = targetRPM - filteredRPM;
    double scale = 1.0;
    if (VOLTAGE_COMP && V_REF > 0.0 && filteredVoltage > 1.0) {
        scale = clamp(V_REF / filteredVoltage, VOLTAGE_SCALE_MIN, VOLTAGE_SCALE_MAX);
    }
```

逐行看：

- **L100**：`update()` 每圈调用一次，由 `Robot.updateSensorsAndShooter()` 调用。
- **L101–103**：如果测试覆盖开关打开，目标被强制设为 `DASH_TARGET_RPM`，并夹在 0~6000。注意 `USE_DASH_TARGET` 是 `public static`，Dashboard 一改就影响所有实例；而且它会**盖掉**手柄和 AutoPath 刚刚设的目标。
- **L105**：`shooter1.getVelocity()` 是 ticks/s；`×60 / 28` 换成 RPM。这里用的是 `shooter1` 的编码器，不是 `shooter2`。
- **L106**：一阶低通。先更新滤波值，后面的误差和到速判据都用这个**新的** `filteredRPM`，不是原始值。`RPM_FILTER_COEFF` 是 0.4。
- **L108**：先更新电压。这样后面的 `scale` 用的是本圈最新的滤波电压；如果电压无效，`updateVoltage()` 会保留旧值。
- **L110**：误差 = 目标 − 滤波实测。正数 = 实际偏低，需要多给功率。
- **L111**：默认 `scale=1.0`。如果电压补偿关闭、`V_REF` 非正、或电压读数无效，就不缩放。
- **L112–114**：三个条件同时成立才补偿：`VOLTAGE_COMP` 为 true、`V_REF > 0`、`filteredVoltage > 1.0`。`V_REF > 0` 防止参考电压为 0；`filteredVoltage > 1.0` 防止除零/极小电压。`clamp` 限制在 0.85–1.15。
- **L115**（未在摘录里）：把 `scale` 存到 `voltageScale`，供遥测和 `getEffectiveKS/KV/KP` 使用。

**注意**：`RPM_FILTER_COEFF`、`VOLTAGE_COMP`、`V_REF` 等虽然能被 Dashboard 改，但都只写在 RAM 里；RC 重启或重新部署后回到代码默认值（[tuner/README.md:115–121](../FtcRobotController/tools/tuner/README.md#L115-L121)）。

### 代码 2：`update()` 后半段——前馈、反馈、限幅、方向

[ShooterSubsystem.java:117–129](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/ShooterSubsystem.java#L117-L129)：

```java
        if (targetRPM <= 0.0) {
            feedForwardPower = 0.0;
            feedbackPower = 0.0;
            power = 0.0;
        } else {
            feedForwardPower = scale * (kS + kV * targetRPM);
            feedbackPower = scale * kP * errorRPM;
            power = clamp(feedForwardPower + feedbackPower, MIN_POWER, MAX_POWER);
        }

        shooter1.setPower(-power);
        shooter2.setPower(power);
    }
```

逐行看：

- **L117–120**：目标 ≤ 0 时清零前馈、反馈和输出。停车时不需要“顶住摩擦”，也避免无意义发热。
- **L122**：前馈 = `scale·(kS + kV·target)`。在目标 3425、电压 12.6 V 时，`kS + kV·3425 ≈ 0.6248`，乘 0.9603 后约 **0.6000 duty**。这是“模型认为维持 3425 RPM 需要的功率”。
- **L123**：反馈 = `scale·kP·error`。注意它也用同一个 `scale`；所以有效 kP 是 `scale × kP`，不是原始 kP。
- **L124**：两者相加后限幅。**MIN_POWER 是 −0.1，不是 0**：当实测远高于目标时，允许轻微反向制动；但最大值 1.0 是满功率。
- **L127–128**：两个电机反相写。`shooter1` 和 `shooter2` 的 `Direction` 都设成 `REVERSE`，但功率符号相反；这是机械安装/接线决定的，不能只看“都是 REVERSE”就以为应该同号。
- **L129**：方法结束。这里的公式与类 Javadoc 第 16 行一致；但 Javadoc 第 21 行的 3425 结果不是最新值，见文末。

**手算一遍**（和练习 3 呼应）：目标 3425、`V_filtered=12.6`、上一圈 `filteredRPM=3400`、本圈 `rawRPM=3500`：

```text
filteredRPM = 3400 + 0.4×(3500−3400) = 3440
scale = 12.1/12.6 = 0.9603
error = 3425 − 3440 = −15
前馈 = 0.9603×(0.07495 + 1.6054e-4×3425) ≈ 0.6000
反馈 = 0.9603×0.001×(−15) ≈ −0.0144
power = 0.6000 − 0.0144 = 0.5856
```

注意误差是 **−15**：本圈原始测速 3500 比目标高，滤波值 3440 也略高于目标，所以控制器给出负反馈（减一点功率）。如果上一圈滤波值更低，滤波值可能仍在目标以下，控制器会继续加功率——它反应的是滤波后的历史，不是本圈的原始值。这就是滤波带来的滞后。

### 代码 3：`updateVoltage()`——电压采样和保护

[ShooterSubsystem.java:137–148](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/ShooterSubsystem.java#L137-L148)：

```java
        double v = voltageSensor.getVoltage();
        rawVoltage = v;
        if (v <= 1.0 || v > 30.0) {
            return;   // invalid reading: keep the last filtered value (or V_REF)
        }
        if (!voltageInitialized) {
            filteredVoltage = v;
            voltageInitialized = true;
        } else {
            filteredVoltage += VOLTAGE_FILTER_ALPHA * (v - filteredVoltage);
        }
    }
```

逐行看：

- **L137**：读一次电压。`voltageSensor` 是在构造函数里选好的。
- **L138**：把原始值存起来，供遥测的 `Shooter 原始电压V` 使用。
- **L139–141**：小于等于 1 V 或大于 30 V 视为无效，直接返回，**不更新滤波值**。这样坏读数不会把补偿系数带飞。注意 `rawVoltage` 已经写成了这个坏值，所以遥测会看到它。
- **L142–147**：第一次读到有效值时，直接把滤波值设为 v，而不是从 `V_REF` 慢慢爬；以后每圈用 `VOLTAGE_FILTER_ALPHA=0.10` 低通。电压滤波比转速滤波慢，主要是为了平滑采样噪声/瞬态电压，但也会带来延迟。
- **L131–136**（未在摘录里）：如果 `voltageSensor == null`，`rawVoltage` 和 `filteredVoltage` 都设为 `V_REF`，然后返回；于是 `scale=1`，等于没有补偿。此时 `getVoltageSensorName()` 返回 `"none"`。

电压传感器选择见 [ShooterSubsystem.java:80–97](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/ShooterSubsystem.java#L80-L97)。代码优先找 `Expansion Hub 2`，这对应飞轮所在的 Expansion Hub（[STATUS.md:39](../FtcRobotController/reports/STATUS.md#L39)）。

### 代码 4：旧 `ShooterBasic` 的控制循环（对照）

[ShooterBasic.java:187–198](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/ShooterBasic.java#L187-L198)：

```java
        double rawRPM = shooter0.getVelocity() * 60.0 / TICKS_PER_REV;
        filteredRPM += FILTER_ALPHA * (rawRPM - filteredRPM);

        error = target - filteredRPM;
        double dError = (error - lastError) / dt;
        lastError = error;

        power = clamp(kF * target + kP * error + kD * dError, MIN_POWER, MAX_POWER);
        if (target < 1.0) power = 0;   // 目标清零就滑行，避免残压

        shooter0.setPower(-power);     // 共轴反相
        shooter1.setPower(power);
```

逐行看：

- **L187–188**：和现在的代码一样，先读 ticks/s 转 RPM，再做一阶低通；旧代码的滤波系数是 `FILTER_ALPHA=0.4`，目标默认 3500。
- **L190**：误差同样是目标 − 滤波值。
- **L191–192**：旧代码真的算了一个微分 `(error − lastError)/dt`，并把上一圈误差存下来。现在的生产代码没有这一项。
- **L194**：`kF·target + kP·error + kD·dError`，然后限幅。**没有 kS、没有 kV、没有电压补偿**；`kF·target` 就是过原点的直线。旧代码的 `kD` 是 `public static`，Dashboard 可调，但最终定稿为 0。
- **L195**：目标小于 1 RPM 就滑行；现在生产代码是 `targetRPM <= 0`。两者对 0 的处理一样，只是边界写法不同。
- **L197–198**：`shooter0` 用负功率、`shooter1` 用正功率。旧代码的电机变量名和现在的 `shooter1/shooter2` 不同，不要混。

旧 `ShooterBasic` 的最终参数是 `kF=1.77e-4`、`kP=1.0e-3`、`kD=0`、`α=0.4`、目标 3500（[ShooterBasic.java:64–69](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/ShooterBasic.java#L64-L69)）；但 12-07 最初做 5 点辨识时用的是 `kF=1.5e-4`、`kP=5e-4`（报告 5.1）。**读旧数据时一定要看它用的是哪一版参数。**

---

## 5.4 新旧对比：为什么不能混用

仓库里其实有三套“飞轮参数”：

| 维度 | 旧 `ShooterBasic`（12-07 实测） | 合并版生产 `ShooterSubsystem`（12-15，未验证） | 当前生产 `ShooterSubsystem`（12-16 起） |
|---|---|---|---|
| 控制律 | `kF·target + kP·error + kD·dError` | `KF·target + KP·error` | `scale·(kS + kV·target + kP·error)` |
| 前馈 | 过原点 kF，最终 1.77e-4 | 过原点 KF=1.725e-4 | kS=0.07495，kV=1.6054e-4 |
| 反馈 | kP=1.0e-3、kD=0（最终） | KP=1.9e-3 | kP=1.0e-3 |
| 电压补偿 | 无 | 无 | `scale=V_REF/V_bus`，滤波 + 限幅 |
| 目标 | 3500（可调） | 3425 | 3425；AutoPath 用 3375 |
| `@Config` / Dashboard | 有（`ShooterBasic` 类） | 无 | 有（`ShooterSubsystem` + `gogogo` 遥测） |
| 验证状态 | 静态、阶跃、8 次喂球（旧程序） | 无可追溯上机数据 | 12-16 静态（无球，约 12.6 V）；动态/高压未验证 |
| 编码器反馈 | shooter0（旧命名） | shooter1 | shooter1；shooter2 未接 |

合并版旧生产值的出处是 [tuning.md:112–115](../FtcRobotController/reports/tuning.md#L112-L115) 和归档快照 [ShooterSubsystem.java:19–20](../archive/code/2026-12-15-merged/teamcode/subsystems/ShooterSubsystem.java#L19-L20)。

**为什么不能混用？**

1. **参数化不同**：旧律只有 `kF·target`，没有独立截距；新律有 `kS` 和 `kV`。把旧 `kF=1.77e-4` 填进新律的 `kV`，会漏掉 `kS`；填进 `kS`，又几乎没有斜率。反之把 `kS/kV` 搬进旧律，旧律没有地方放 `kS`。两套参数不是“同一物件的两种写法”，而是两个不同的前馈结构。
2. **电压域不同**：旧参数在 12.1 V 附近整定，没有电压缩放；新参数在 `V_REF=12.1` 下定义，运行时乘以 `scale`。同一个数字在 12.6 V 下的含义不同（新律还会乘 0.960）。
3. **目标不同**：旧 `ShooterBasic` 默认 3500；合并版和当前生产默认 3425；`AutoPath` 用 3375，第一发 3355，第四发 3350。拿旧参数时如果假设目标 3500，会引入 75 RPM 的目标差。
4. **数据来源不同**：旧 `ShooterBasic` 的 8 次喂球数据测于旧代码、旧目标、旧功率结构；当前生产没有喂球数据。旧信息只能作为“旧基线”，不能证明新代码。
5. **类和调参面板不同**：`ShooterBasic` 和 `ShooterSubsystem` 是两个 `@Config` 类，在 Dashboard 里是两个不同的配置页。改错类，飞轮当然不动。`ShooterBasic` 还控制传动轮和按键，不是纯飞轮测试。
6. **硬件/接线历史不同**：12-10 把飞轮搬到 Expansion Hub 2 后还复测过旧程序；12-07 的数据不一定代表现在的机械/电气状态（[tuning.md:31–34](../FtcRobotController/reports/tuning.md#L31-L34)）。当前生产又是另一个类、另一套前馈。

所以 [tuning.md:106–110](../FtcRobotController/reports/tuning.md#L106-L110) 明确写了：**“这套与上面 `ShooterBasic` 的 kF/kP 是两套参数，不要混用。”** 你可以在 Dashboard 里同时看到两个类，但只能按你正在跑的那个 OpMode 去改对应的类。

---

## 5.5 用数据讲实验

### 5.5.1 12-07：5 点辨识、kF 修正、kP 扫描、8 次喂球

这一天的实验逻辑是：

1. **5 点静态辨识**：在 2800/3200/3600/4000/4200 RPM 五个目标上稳态采样，初始 `kF=1.5e-4`、`kP=5e-4`。五个点都低 125–154 RPM，说明不是随机误差，而是模型结构问题。
2. **拟合对象**：`duty = 0.0454 + RPM/6116`，残差 <0.002 duty。截距 0.0454 被明确辨识出来。
3. **kF 修正**：按最小最大误差取 `kF*=1.77e-4`；3000/3500/4000 三点 `目标−实测` 变为 +9/−2/−11 RPM（12.11 V）。误差从约 100–150 RPM 降到约 10–15 RPM 量级。
4. **kP 扫描**：3400↔3800 阶跃，kP 从 2e-4 到 1.2e-3。2e-4 明显慢；5e-4~1.2e-3 可用；同一参数重复超调 3.4%–31%，推断有外部加载，所以不能排序。kD=5e-6/1e-5 没有改善。最终 kP=1.0e-3。
5. **8 次喂球**：目标 3500 RPM、12.1 V。第 1 组（kP=1.0e-3）8 次冲击，平均掉速 105 RPM（3.0%），恢复中位约 300 ms；第 2 组（kP=5e-4）一次冲击都没检测到，数据无效；第 3 组（kP=1.5e-3）没做（[tuning.md:78–99](../FtcRobotController/reports/tuning.md#L78-L99)）。

8 次喂球的逐球数据（旧 `ShooterBasic`）：

| 球 | 最低 RPM | 掉速 | 恢复 |
|---:|---:|---:|---:|
| 1 | 3417 | 83 | 瞬时 |
| 2 | 3431 | 69 | 117 ms |
| 3 | 3419 | 81 | 330 ms |
| 4 | 3391 | 110 | 216 ms |
| 5 | 3369 | 131 | 608 ms |
| 6 | 3408 | 92 | 361 ms |
| 7 | 3381 | 119 | 582 ms |
| 8 | 3346 | 154 | 288 ms |

> 注：`tuning.md` 的组 1 球数栏写作“8 次冲击（请求 6）”，逐球表有 8 行，报告正文也按 8 次引用；本章按 8 次数据使用。

这组数据能说明三件事：

- **稳态误差和动态掉速是两回事**：静态能压到 ±11 RPM，球一碰还是掉 69–154 RPM。报告把 3% 的掉速按射程平方关系估算成约 6% 的射程差（4 m 处约 24 cm），这是主因级的影响，不是“再加大 kP 就能压掉”的。
- **kP 的抗扰比较没有做成**：第 2 组没球进摩擦轮，不能拿来对比 kP。想比较必须重新做受控实验：清空、重复、随机顺序、记录电压（[PID自动整定报告.md:271–273](../docs/PID自动整定报告.md#L271-L273)）。
- **报告自己的验收判据没有被完整证明**：报告 1.3 写了超调 ≤8%，但 kP 扫描里同一参数超调能到 31%；报告也承认数据只能给可用区间。最终 kP=1.0e-3 是工程判断，不是“最优值”。（[PID自动整定报告.md:40](../docs/PID自动整定报告.md#L40)，[PID自动整定报告.md:239–253](../docs/PID自动整定报告.md#L239-L253)）

### 5.5.2 12-16：生产代码的静态扫点

12-16 的实验对象换成了生产 `ShooterSubsystem`，在 `gogogo / RUNNING` 下用 `static-sweep.mjs` 扫 6 个目标（[2026-12-16.md:61–70](../FtcRobotController/reports/log/2026-12-16.md#L61-L70)）：

- 目标：2800 / 3100 / 3400 / 3700 / 4000 / 4200 RPM。
- 每点先稳定 3 s，再采 4 s；记录原始/滤波 RPM、误差、功率、电压、scale 的均值。
- 对 `power/scale` 与 `rawRPM` 做最小二乘，拟合 `kS + kV·rawRPM`。
- 扫点时临时把 `USE_DASH_TARGET` 设为 true，用 `DASH_TARGET_RPM` 切换目标；结束后恢复 3425 并关掉覆盖（[static-sweep.mjs:112–160](../FtcRobotController/tools/tuner/static-sweep.mjs#L112-L160)）。

最终参数（`kS=0.07495`、`kV=1.6054e-4`、`kP=1.0e-3`、`V_REF=12.1`、`VOLTAGE_COMP=true`）的验证结果：

| 目标 RPM | 原始均值 | 滤波均值 | 误差 `目标−滤波` | 功率均值 | 电压均值 | scale |
|---:|---:|---:|---:|---:|---:|---:|
| 2800 | 2799.2 | 2801.4 | −1.4 | 0.4998 | 12.66 | 0.9555 |
| 3100 | 3103.1 | 3104.7 | −4.7 | 0.5432 | 12.65 | 0.9565 |
| 3400 | 3403.8 | 3401.3 | −1.3 | 0.5936 | 12.63 | 0.9581 |
| 3700 | 3693.6 | 3694.2 | +5.8 | 0.6474 | 12.61 | 0.9594 |
| 4000 | 3993.6 | 3998.1 | +1.9 | 0.6898 | 12.61 | 0.9593 |
| 4200 | 4205.6 | 4202.3 | −2.3 | 0.7172 | 12.60 | 0.9602 |

另一个单独复核点：目标 3425 RPM，滤波均值 3426.1，误差 −1.15 RPM（[tuning.md:129–147](../FtcRobotController/reports/tuning.md#L129-L147)，[2026-12-16.md:66–68](../FtcRobotController/reports/log/2026-12-16.md#L66-L68)）。这个点不在 6 点 JSON 里。

**深入一点：数据是怎么变成 `kS=0.07495` 的？**

三次扫点的拟合值（数据文件在 `tools/tuner/data/`）：

| 扫点 | 当时增益 | 拟合 kS | 拟合 kV | R² |
|---|---|---:|---:|---:|
| 第 1 次 | 旧初值 0.0454 / 1.635e-4 | 0.08896 | 1.5669e-4 | 0.9961 |
| 第 2 次 | 旧初值 0.0454 / 1.635e-4 | 0.06094 | 1.6438e-4 | 0.9978 |
| 第 3 次 | 最终 0.07495 / 1.6054e-4 | 0.06561 | 1.6310e-4 | 0.9977 |

前两次拟合的截距相差 0.028，说明**在有限转速区间里，截距和斜率是强相关的**：噪声可以通过“截距升高、斜率降低”互相补偿。前两次的拟合值取平均正好是 `kS≈0.07495`、`kV≈1.6054e-4`，这就是最终值的来源（日志里说“合并两次数据的最小二乘”）。

但第三次（用最终值验证）拟合出的 kS 又是 0.06561，不等于 0.07495。为什么？有两个原因：

1. **扫点是闭环的**：`Shooter 功率` 里包含 `kP·error`；脚本除以 `scale` 后，拟合的是 `y = kS + kV·target + kP·error`，不是纯开环对象 `duty = a + b·RPM`。第一次扫点时误差有 10–24 RPM，`kP·error` 约 0.010–0.024 duty，会让拟合截距偏高、斜率偏低。严格说，12-16 做的是“闭环静态整定”，不是“纯开环辨识”。
2. **拟合区间只有 2800–4200**：截距是外推到 0 RPM 的值，区间内的噪声/残差会让它和斜率此消彼长；三次扫点的拟合系数不同，但验证误差都在几 RPM 内。

所以，**看这套数据时，判断标准应该是 4 秒均值误差，而不是“拟合系数是否等于写入值”**。这也解释了为什么报告只把拟合值作为候选，再回到实车验证（[tuning.md:144–147](../FtcRobotController/reports/tuning.md#L144-L147)）。

### 5.5.3 静态验证 ≠ 动态性能

“静态验证”在这里指：**目标恒定、没有球、等稳定后取 4 秒平均**。它回答的是“在这个电压、这个转速、无扰动时，平均误差是多少”。它不回答：

| 问题 | 静态扫点能回答吗？ | 需要什么实验 |
|---|---|---|
| 稳态平均误差 | 能（仅该电压、无球、该目标区间） | 静态扫点 |
| 阶跃超调/上升/稳定时间 | 不能 | 阶跃实验（生产代码还没做） |
| 喂球掉速/恢复时间 | 不能 | 喂球/连发实验（生产代码还没做） |
| 高/低电压下补偿是否成立 | 不能（只在 12.60–12.66 V 测过） | 至少两个明显不同电压的 A/B |
| 位置表/自动发射 | 不能 | 场上位置标定和自动路线测试 |
| `isReady` 是否适合作为发射门控 | 不能 | 结合发球时序和掉速数据验证 |

具体到 12-16：

- **只覆盖一个电压区间**：12.60–12.66 V，`scale` 约 0.955–0.960。虽然补偿是开着的，但数据和验证都在同一个电压附近；这种条件下，`V_REF/V_bus` 的 1/V 规律并没有被“高压 vs 低压”的对照检验。要验证电压补偿，必须换一块电压明显不同的电池，做同一组目标的 A/B。
- **无球**：喂球时的瞬时负载、球的摩擦、供球时序都可能改变动态。12-07 的旧程序静态误差约 ±11 RPM，但喂球平均掉 105 RPM；新程序不能因为静态更好就假设动态自动更好。
- **`kP` 没有在新前馈上重新验证**：`kP=1.0e-3` 在 12-16 是新控制律的初始值（与 12-07 旧程序最终值相同），这次静态整定只重标了 `kS/kV`，没有重做动态 kP 实验。STATUS 的下一步写得很清楚：先在 3425/3375 喂球，再决定是否调 kP（[STATUS.md:72–77](../FtcRobotController/reports/STATUS.md#L72-L77)）。
- **`isReady` 的 100 RPM 很宽**：静态误差只有几 RPM，但起转门控允许 ±100 RPM，两者不是同一个指标。
- **其他未验证项**：`TICKS_PER_REV`、`shooter2` 编码器、高电压（13 V+）、低电压、`AutoPath` 的自动发射、位置表。[STATUS.md:65](../FtcRobotController/reports/STATUS.md#L65) 和“已知问题”一节把它们分散列出（[STATUS.md:81–84](../FtcRobotController/reports/STATUS.md#L81-L84)）。

**外部加载**的教训来自 12-07 的 kP 扫描：同一参数重复测，超调 3.4%–31%、稳定时间差近 1.5 倍；报告推断测试期间有外部加载（可能是手喂球、机构余转、桌面扰动）。这说明在对比参数时，**控制负载、重复次数、随机顺序、记录电压**比“多试几组”更重要。12-16 的静态扫点虽然无球，但也是一次一组的串行实验；它没有覆盖喂球这种瞬态负载。

---

## 5.6 新手常见错误

1. **把 kP 当万能。**  
   “误差大就加 P”只对快速扰动有效；稳态的截距要靠前馈。P 只能把误差缩小 `1/(kP+b)`，不能消除模型偏差；加到太大还会放大量化噪声、引起超调/振荡。12-07 的数据里 2e-4 太慢，1.2e-3 个别超调 23.8%，最终选 1e-3 是折中，不是“越大越好”。

2. **混淆目标、实际和误差。**  
   `targetRPM` 是你要的；`filteredRPM` 是测到并滤波的；`errorRPM = target − filteredRPM`。Dashboard 上“Shooter 实际RPM”其实是滤波值，不是原始值（原始值在“Shooter 原始RPM”）。如果你看到实际低于目标 100 RPM，那可能是真实误差，也可能是滤波滞后/量化；先看原始和滤波两条线。还要注意：旧报告有的表用“实测−目标”，符号相反，不要拿两个不同符号的表直接相加。

3. **忽略单位。**  
   `getVelocity()` 是 ticks/s，不是 RPM；`power` 是 duty（−1~1），不是伏特；`kS` 是 duty，`kV` 是 duty/RPM；`TICKS_PER_REV=28` 是代码刻度，不是“每转 28 个物理刻度”的永久真理。`60/28` 里的 60 是秒到分，28 是计数。把 28 换成 537.7，会让同样的 ticks/s 变成完全不同的 RPM；把 kS 当伏特、把 kV 当“每转多少伏”都会把量纲搞错。

4. **忽略电池电压和 `V_REF`。**  
   旧 `ShooterBasic` 的 kF 在 12.1 V 附近整定，换电池不补偿就会明显漂移；新代码用 `V_REF/V_bus` 补偿，但只在约 12.6 V 验证过。`V_REF` 是标定参考，不是今天电池的读数；不要每换一块电池就改 `V_REF`，那会改变增益的定义。要验证补偿，应该做“高/低电压同一目标”的 A/B，而不是只看一次 `scale` 的数值。

5. **把旧 `ShooterBasic` 的参数搬到生产。**  
   旧参数是 `kF/kP/kD`，新代码是 `kS/kV/kP`；旧数据是旧程序、旧目标（3500）、旧供球时序（旧 `ShooterBasic` 自己控制传动轮）测出来的。两套参数不互通，连 `@Config` 类名都不同。要改生产，就打开 `ShooterSubsystem` 那个配置页；看到 `ShooterBasic` 的面板不要以为在改比赛程序。

6. **把静态误差结论外推到喂球。**  
   “3425 RPM 误差只有 −1.15 RPM”只说明 4 秒平均稳态好。球撞上来时，反馈要经过滤波和采样；旧程序的 8 次喂球平均掉 105 RPM、恢复中位约 300 ms，恰恰说明稳态和动态是两回事。新生产代码的喂球数据还没有产生，不能写“已经解决连发掉速”。

7. **扫点后忘了关 `USE_DASH_TARGET`。**  
   这个开关打开后，每圈都会把目标强制成 `DASH_TARGET_RPM`；手柄、`setTargetRpm()`、`AutoPath` 的目标都会失效。扫点脚本会恢复，但如果电脑断线/进程被杀，可能留在打开状态。调试完在 Dashboard 里确认它回到 false，或者重启 OpMode/RC。

8. **只看一个编码器、乱改方向。**  
   飞轮的反馈只有 `shooter1`；`shooter2` 编码器没接。两个电机必须反相驱动；12-10 同号驱动时互相顶死（转速 0、约 3 A、电压被拉低）。不要为了让“方向看起来对”而同时改 `Direction` 和功率符号，改之前先想清楚机械方向。

---

## 这套程序厉害在哪

不是“参数调得神”，而是下面几件事做得比较像工程：

1. **模型驱动的控制设计，而不是盲调。**  
   先用 5 点辨识出 `duty = 0.0454 + RPM/6116`，再用 `e = [a+(b−kF)target]/(kP+b)` 解释为什么调 kP 压不掉固定差；然后用最小最大 kF* 做一次有明确目标的修正；最后在生产代码里显式加入 `kS` 和 `kV`。每一步都有“为什么这样改”的公式和数据，而不是“试到一个看起来不错的数”。这是本章最想让你带走的东西。

2. **把电压显式地放进控制设计。**  
   许多队伍只调 `kF/kP`，换一块电池就重新调参。这里把 `V_REF`、`V_bus`、`scale` 写成明确参数，做了传感器选择、低通、合理范围保护、补偿限幅，还把 `scale` 和有效增益送到遥测。即使高电压还没验证，这套结构已经把“电压”从隐藏变量变成了可测、可调、可做 A/B 的实验变量（[ShooterSubsystem.java:32–44](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/ShooterSubsystem.java#L32-L44)）。

3. **`@Config` 与遥测的一体化。**  
   `@Config` 让 kS/kV/kP/V_REF/VOLTAGE_COMP/滤波/限幅等可以在 Dashboard 实时改；`gogogo` 用 `MultipleTelemetry` 把内部量全部送出来，还把组合字段拆成 Graph 能单独画线的数值字段。于是“改参数 → 看曲线 → 算均值 → 拟合”可以在机器人不重启的情况下迭代，这正是 12-16 当天能连续完成两次粗扫和一次验证的原因。遥测里连 `前馈`、`反馈`、`有效 kS/kV/kP` 都单独给出，出问题时可以区分是前馈不对还是反馈不对（[gogogo.java:149–163](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L149-L163)）。

4. **数据可追溯，而且能复算。**  
   `static-sweep` 每次把时间戳、当时增益、目标列表、稳定/采样时间、每个点的均值、拟合结果、电池电压写进 JSON（[static-sweep.mjs:162–171](../FtcRobotController/tools/tuner/static-sweep.mjs#L162-L171)）。我们能用这些 JSON 复算 `kS=0.07495` 的来源，也能看到第三次拟合和最终值的差异——而不是只有一个“最后我们用了 0.07495”的口头结论。旧数据、失败数据、无效组都保留，没有为了好看删掉。

5. **坦然标注局限。**  
   `STATUS.md` 和 `tuning.md` 都明确写着“静态完成、动态未验证”“高电压未验证”“组 2 数据无效”“kP 不能排序”“`TICKS_PER_REV` 未验证”。这不是减分项，而是让下一个人知道该从哪里继续。真正危险的是一份“看起来全绿”的报告，里面却没有说明测试条件和未测项。

6. **安全边界写进了代码。**  
   目标 ≤0 清零输出；输出限幅 `−0.1~1.0`；电压无效不更新滤波值；`scale` 限定 0.85–1.15；目标夹在 0–6000；`stop()` 直接输出 0；没有积分，因此没有积分饱和。这些细节不能代替机械急停，但能减少“参数写错/传感器坏掉”时的风险。

> 需要克制的是：这些“厉害”大多集中在**架构、可观测性、实验方法**；动态性能（喂球恢复、高压、自动发射）还没有被验证。不要把“结构漂亮”说成“比赛一定准”。

---

## 动手练习

以下练习不需要机器人。先自己做，再看后面的参考答案。

### 练习 1：ticks/s、量化和刻度

生产代码 `TICKS_PER_REV = 28.0`，测速窗口按 50 ms 计。

1. 目标 3425 RPM 对应多少 ticks/s？一个 50 ms 窗口大约多少个 tick？
2. 一个 tick 的变化对应多少 RPM？
3. 如果把代码里的 `TICKS_PER_REV` 改成 537.7，但编码器实际仍按 28 计数，那么同样的 1598.3 ticks/s 会被算成多少 RPM？这对“目标 3425”意味着什么？
4. 为什么不能“两个刻度都试试，反正闭环会拉回来”？

### 练习 2：固定误差和最小最大 kF

已知 12-07 模型的 `a=0.0454`、`K=6116`（所以 `b=1/6116`）。初始参数 `kF=1.5e-4`、`kP=5e-4`。

1. 用 `e = [a+(b−kF)target]/(kP+b)` 算 2800 和 4200 RPM 的 `e = 目标−实测`。和 5 点表里的 +125/+154 对上吗？
2. 在区间 [2400, 4200] 上求 `kF*`。若 `kP=1e-3`，最大残差是多少？若 `kP=5e-4` 呢？
3. 为什么不能只把 `kP` 加到很大来消除固定误差？现实里还会付出什么代价？
4. 为什么报告说 `kF*` 是 1.77e-4，但又说 2400 RPM 没有实测点？这对结论有什么影响？

### 练习 3：手算一圈 `update()`

生产参数：`kS=0.07495`、`kV=1.6054e-4`、`kP=1.0e-3`、`V_REF=12.1`、`RPM_FILTER_COEFF=0.40`。假设目标 3425 RPM，上一圈 `filteredRPM=3370`，本圈 `rawRPM=3450`，滤波后的母线电压 `filteredVoltage=11.6 V`。

1. 本圈新的 `filteredRPM` 是多少？
2. `scale` 是多少？在 0.85–1.15 范围内吗？
3. `errorRPM` 是多少？注意：误差用的是更新后的滤波值。
4. 前馈、反馈、最终 `power` 各是多少？
5. 按代码，`shooter1` 和 `shooter2` 分别得到什么符号的功率？

### 练习 4：静态通过，动态为什么不一定

假设 12-16 的静态验证显示 3425 RPM 误差约 −1.15 RPM。现在喂一个球，滤波 RPM 瞬间掉到 3300，然后恢复到 3425。

1. 在掉到 3300 的那一刻，`isReady()` 返回 true 还是 false？为什么？
2. 掉速 125 RPM 是目标的百分之多少？如果掉速是旧程序的 105 RPM，是多少？
3. 为什么静态验证没有发现这个问题？要证明“动态也 OK”，你至少要做哪三类实验？
4. 如果 `AutoPath` 用 `isReady()` 作为发射门控，掉速 125 RPM 时门控会怎样？这提醒你发射时序应该怎么设计？

---

### 练习参考答案（先自己做）

1. 3425/60×28 ≈ 1598.3 ticks/s；×0.05 ≈ 79.9 个 tick。一个 tick：20 ticks/s ×60/28 ≈ 42.86 RPM。若代码把刻度改成 537.7 而编码器实际仍是 28，代码会把这 1598.3 ticks/s 算成 1598.3×60/537.7 ≈ 178.4 RPM（实际物理转速仍是 3425 RPM）；反过来，若真实刻度是 537.7 而代码仍写 28，代码会以为转到了 3425 RPM，实际只有约 178.4 RPM。两种错配都会让“代码口径 RPM”和真实转速相差约 19.2 倍。闭环只能把“代码看到的 RPM”拉到目标，不能修正刻度错误；它会把 kV 和所有历史数据一起带偏，所以不能靠闭环掩盖。
2. 2800：`e = [0.0454+(1/6116−1.5e-4)×2800]/(5e-4+1/6116) ≈ +125.4 RPM`；4200：≈ +153.9 RPM。与表的 +125/+154 一致。`kF* = 1/6116 + 2×0.0454/6600 ≈ 1.7726e-4`。`kP=1e-3` 时最大残差约 10.6 RPM；`kP=5e-4` 时约 18.7 RPM。P 不能消除截距，只能按 `1/(kP+b)` 缩小；无限增大 P 会放大量化噪声、引起振荡/发热。报告用 [2400,4200]，2400 是外推点；因此 `kF*` 和残差是模型预测，不是全区间实测，实际验证点只有 2800–4200 的一部分。
3. 新 `filteredRPM = 3370 + 0.4×(3450−3370) = 3402`。`scale = 12.1/11.6 ≈ 1.0431`，在范围内。`error = 3425−3402 = 23 RPM`（用更新后的滤波值）。前馈 ≈ `1.0431×(0.07495+1.6054e-4×3425) ≈ 0.6517`；反馈 ≈ `1.0431×0.001×23 ≈ 0.0240`；`power ≈ 0.6757`。`shooter1` 得到 −0.6757，`shooter2` 得到 +0.6757。
4. `|3425−3300| = 125 > 100`，所以 `isReady()` 为 false；等滤波回到 3325~3525 才重新 true。125/3425 ≈ 3.65%；105/3425 ≈ 3.07%。静态验证无球且取 4 秒平均，看不见瞬态；要证明动态，至少要做：① 3425/3375 RPM 的喂球/连发实验，记录最低 RPM、恢复时间、下一发前是否回到目标；② 至少两个明显不同电压下的同一组实验（做 `VOLTAGE_COMP` 开/关 A/B）；③ 阶跃测试（3400↔3800 等）检查超调/稳定时间。如果 `AutoPath` 用 `isReady()` 门控，掉到 3300 时门控会暂时关闭；`AutoPath` 在每次发射前调用 `waitForShooter()`（[AutoPath.java:248–254](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L248-L254)），所以发射前会等到滤波回到 ±100 RPM 以内，但 100 RPM 的门槛较宽，具体连发时序要看第 6 章，不能假设它会等“每一发球后完全恢复”。

---

## 本章验收/自测

- [ ] 我能不看书说出：为什么速度环不能只靠 P，前馈 kS/kV 和反馈 kP 各自负责什么。
- [ ] 我能写出 `duty = a + RPM/K` 的稳态误差公式，并解释 `kF* = 1/K + 2a/(lo+hi)` 的来源和适用区间。
- [ ] 我能把 3425 RPM 换算成 ticks/s，算出 50 ms 窗口 1 个 tick ≈ 42.86 RPM，并解释滤波和静/动态的关系。
- [ ] 我能逐行解释 `update()` 中目标覆盖、滤波、`scale`、前馈、反馈、限幅、方向；能解释 `updateVoltage()` 的无效读数和首次初始化。
- [ ] 我能说出 12-16 静态数据的真实适用范围（约 12.6 V、无球、2800–4200 RPM、单电压区间），并列出至少三个未验证项；能说出旧 `ShooterBasic` 的 8 次喂球为什么不能证明新代码。
- [ ] 我能指出代码/报告里的至少两个事实冲突或不确定点（例如 Javadoc 的 3425 值、误差符号、`TICKS_PER_REV`），并说明以哪个来源为准。

---

## 事实核对与不确定点

1. **Javadoc 与最新日志的 3425 结果不一致。**  
   [ShooterSubsystem.java:21](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/ShooterSubsystem.java#L21) 的类注释写“at 3425 RPM +3.8 RPM”；最新 [tuning.md:132](../FtcRobotController/reports/tuning.md#L132) 和 [2026-12-16.md:67](../FtcRobotController/reports/log/2026-12-16.md#L67) 写“目标 3425、滤波均值 3426.1、误差 −1.15 RPM”。以最新扫描/日志为准；注释没有同步，属于注释漂移。Javadoc 的 2800–4200 范围（−4.7~+5.8）与最新数据一致。

2. **误差符号在历史资料里不统一。**  
   代码里 `errorRPM = target − filteredRPM`（[ShooterSubsystem.java:110](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/ShooterSubsystem.java#L110)），旧 `ShooterBasic` 也是 `target − filtered`。但 12-07 的 5 点初始表（[PID自动整定报告.md:209–221](../docs/PID自动整定报告.md#L209-L221)）和日志里“−125~−154”用的是“实测−目标”；同一份报告 5.2 及 12-16 生产表又用“目标−实测”。本章统一改成“目标−实测”，并在引用旧表时说明。读者看任何表先找表头，不要直接把两列相加。

3. **`TICKS_PER_REV = 28.0` 仍未验证。**  
   生产代码写死 28.0；[ShooterBasic.java:62](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/ShooterBasic.java#L62) 的注释又出现“goBILDA 5202 填 537.7”。[STATUS.md:65](../FtcRobotController/reports/STATUS.md#L65) 和 [shooter-plan.md:42–44](../FtcRobotController/reports/shooter-plan.md#L42-L44) 都把它列为阶段 0 待验证。在验证之前，本章所有 RPM 都是“代码口径 RPM”，不等于用转速表测到的真实 RPM。

4. **`kS` 与 12-07 截距不同，且拟合值有不确定性。**  
   12-07 模型截距是 0.0454；12-16 最终 `kS=0.07495`。调参记录归因于“实际常值前馈（摩擦/电压测量偏差）比旧模型高”，但没有把两者拆开验证。两次初始扫点的拟合截距分别是 0.08896 和 0.06094，平均后才得到 0.07495；第三次拟合又是 0.06561。这说明在 2800–4200 区间内 `kS` 和 `kV` 强相关，拟合参数有不确定性；可靠的验证是 4 秒均值误差，而不是某一个拟合值。

5. **12-16 静态扫点是闭环的，不是纯开环辨识。**  
   记录的是闭环功率 `scale·(kS+kV·target+kP·error)`，除以 `scale` 后仍包含 `kP·error`（[static-sweep.mjs:136–160](../FtcRobotController/tools/tuner/static-sweep.mjs#L136-L160)）。初始误差 10–24 RPM 时，`kP·error` 约 0.010–0.024 duty，会污染拟合；所以它严格说是“闭环静态整定”。要得到纯对象模型，应在 kP=0 时直接开环给占空比，或把已知的 kP·error 从功率中扣除。并且扫点只在一个电压区间（12.60–12.66 V）进行，不能验证 1/V 补偿在高压/低压下是否成立。

6. **旧生产参数没有可追溯上机数据。**  
   12-15 合并版的 `KF=1.725e-4`、`KP=1.9e-3` 来自比赛程序原代码；[tuning.md:112–115](../FtcRobotController/reports/tuning.md#L112-L115) 标注“未验证”。当前生产已替换，但旧值仍可能被误读为“以前验证过的参数”。此外，12-07 的 8 次喂球数据属于旧 `ShooterBasic`，不是当前生产。

7. **高压、喂球、自动都还是空白。**  
   `STATUS.md` 的下一步：先在 3425/3375 喂球测掉速/恢复，再决定是否调 kP；再换 13 V+ 电池验证电压补偿；再做位置表和自动路线（[STATUS.md:72–77](../FtcRobotController/reports/STATUS.md#L72-L77)）。在完成之前，任何“新代码动态更好/电压补偿有效”的说法都缺少本仓库数据支撑。

8. **其他小不一致。**  
   调参指南说 `Shooter 电压源` 应显示 `Expansion Hub 2`（[shooter-tuning-guide.md:27](../FtcRobotController/reports/shooter-tuning-guide.md#L27)）；`STATUS.md` 说遥测读到的是 `Expansion Hub Voltage Sensor`（[STATUS.md:86](../FtcRobotController/reports/STATUS.md#L86)）。代码会先找名字精确为 `Expansion Hub 2` 的，再找名称含 `expansion` 的；两者都可能被选中。以实车遥测为准。另有 `shooter2` 编码器未接、`isReady` 的 100 RPM 较宽等已知限制。

---

## 延伸阅读

**本仓库（按推荐顺序）**

- [reports/tuning.md](../FtcRobotController/reports/tuning.md)：飞轮所有参数表、12-07 与 12-16 数据、未验证项。
- [reports/log/2026-12-07.md](../FtcRobotController/reports/log/2026-12-07.md)：5 点辨识、kP 扫描、8 次喂球和 Dashboard 自动调参的现场记录。
- [reports/log/2026-12-16.md](../FtcRobotController/reports/log/2026-12-16.md)：生产 API v2、遥测拆分、static-sweep 和最终写回的过程。
- [reports/STATUS.md](../FtcRobotController/reports/STATUS.md)：当前状态、已知问题、下一步。
- [docs/PID自动整定报告.md](../docs/PID自动整定报告.md)：从问题定义、建模、kF 推导到实验结果的完整技术报告；第 6 章的局限与第 7 章的展望尤其值得读。
- [reports/shooter-plan.md](../FtcRobotController/reports/shooter-plan.md)：kS/kV、电压、位置表的任务清单和验收建议。
- [reports/shooter-tuning-guide.md](../FtcRobotController/reports/shooter-tuning-guide.md)：如果上机调参，按这份指南的症状→动作表操作。
- [tools/tuner/README.md](../FtcRobotController/tools/tuner/README.md)：Dashboard WebSocket 协议、5 秒心跳、SAVE_CONFIG 等已知坑。
- [tools/tuner/static-sweep.mjs](../FtcRobotController/tools/tuner/static-sweep.mjs)：静态扫点脚本；数据在 [tools/tuner/data/](../FtcRobotController/tools/tuner/data/)。
- [archive/pid-autotune-data/](../archive/pid-autotune-data/)：12-07 的原始 CSV（阶跃/喂球）。
- [docs/技术档案.md](../docs/技术档案.md)：硬件、软件、控制逻辑的速查档案。

**课程里的相关章节**

- 第 4 章《机构控制与安全》：供球/挡板时序、发射互锁；理解为什么喂球动态还受供球时序影响。
- 第 6 章《自动阶段》：`AutoPath` 的 4 发目标、`waitForShooter` 与 `isReady`、自动路线未验证项。
- 第 7 章《调试与数据》：Dashboard 协议、`@Config`、遥测字段拆分、tuner 脚本与实验设计。
- 第 8 章《工程化》：如何读状态看板、日志和调参记录，如何做可复现验证。
- 第 10 章《已知不足风险与下一步》：把飞轮的未验证项放回整车风险表。
- 第 12 章《术语表与延伸资源》：tick、duty、前馈、反馈等术语的中英对照。

**外部资料**

- WPILib：Introduction to DC Motor Feedforward（前馈概念）：<https://docs.wpilib.org/en/stable/docs/software/advanced-controls/introduction/introduction-to-feedforward.html>
- WPILib：Introduction to PID（PID 入门）：<https://docs.wpilib.org/en/stable/docs/software/advanced-controls/introduction/introduction-to-pid.html>
- WPILib：Tuning a Flywheel Velocity Controller（飞轮速度环整定）：<https://docs.wpilib.org/en/stable/docs/software/advanced-controls/introduction/tuning-flywheel.html>
- FTC Dashboard：功能与 @Config 文档：<https://acmerobotics.github.io/ftc-dashboard/features.html>

> WPILib 是 FRC 文档，不是 FTC SDK 文档；它的前馈/PID 思想可以迁移，但单位（伏特 vs duty）、API 和整定流程都要按我们的 FTC 代码重新实现和验证。前面所有“应当如此”的结论，最终都要以 20106 自己的机器人数据为准。
