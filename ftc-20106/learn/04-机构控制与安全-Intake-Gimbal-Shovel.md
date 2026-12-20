# 第 4 章 机构控制与安全：吸球、云台与铲子

> **适合谁**：已经能读懂主循环和控制器输入，想弄懂“分数怎么被机构真正打出去”的队员；负责操作、调参和安全检查的人也适合先读本章。
> **前置**：第 1 章《FTC 程序全景与运行原理》、第 2 章《读懂我们的比赛程序》、第 3 章《底盘与定位》（尤其是 Pinpoint 位姿与两套 heading 基准）。
> **预计阅读**：80–110 分钟（不含上机）。
> **需要**：一台电脑可完成优先级、几何和状态推演；上机验证为选做，且必须先读“状态”和 4.7 的安全风险。

> **状态先摆在这里**：按 [STATUS.md](../FtcRobotController/reports/STATUS.md#L21-L24)（最后更新 2026-12-17），吸球/供球与云台都属于“**代码已合并、未验证**”或“部分完成”；本项目**没有相机**，云台目标仍是固定的 `(84,58)/(84,96)`。`AutoPath.fire()` 不检查 `gimbal.isWrapRotating()`（[STATUS.md:84](../FtcRobotController/reports/STATUS.md#L84)），自动程序均未上机。本章展示的是**当前代码的行为与风险**，不是“机构已经跑通”的证明。

---

## 本章学习目标

读完本章，你应该能够：

1. 根据四个球传感器和 RT/LB/LT/RB 输入，判定本圈 `intake`、`transit`、`blocker` 的输出，并说明“发射 > 停止 > 反转 > 吸球 > 空闲”的优先级为什么会产生这些结果。
2. 解释堵转检测的电流阈值、确认时间和清除条件；指出类注释与实际代码不一致之处，并描述当前恢复路径。
3. 给定机器人位置、heading 和目标点，算出目标相对车头角、云台偏移角和舵机指令位置；解释 360° 回旋分支、Pot 反馈方程和回旋保护状态。
4. 说明当前发射互锁的实际范围：TeleOp 的发射只被什么条件阻止？LED 什么时候变红？“目标不可达”在当前代码中是否真的会发生？自动发射缺什么？
5. 说出铲子镜像驱动、开环控制的风险，以及整个机构层仍然缺少的至少 4 项安全/诊断能力。

---

## 先看结论

- **球路不是状态机，而是每圈重算的优先级仲裁**：`fire → stop → reverse → intake → idle`；同一圈里先算干净，再一次性写三个输出。发射会压过“球满”和堵转判断。
- **发射时挡板与供球同时动作**：当前代码没有旧 `PENG` 的“先开挡板 → 等 0.1 s → 送球”。这是已知差异，尚未验证对连发一致性的影响。
- **堵转只在按住 RB 时检测，而且必须松开 RB 才能清除**；类注释说“jam clears 后自行恢复”，代码没有这个行为，`stalled` 置位后就不再重新判断电流。
- **云台没有相机**：目标点是固定的，按 `robotY < 72` 在两个 CELL 目标间切换；发射口方向由 Pinpoint 位姿算出来，靠电位器判断实际位置。
- **回旋保护是一个有限范围的互锁**：它只在 TeleOp 里阻止 RT 发射并点亮红灯；没有电位器时会立刻失效，2.5 s 超时会无条件结束保护；自动程序既不轮询 `gimbal.update()`，`fire()` 也不检查回旋标志。
- **安全范围存在大洞**：12-15 的日志记录舵机可用范围是 **0–0.8**（超过会拉线），但当前 `GimbalSubsystem` 的指令范围是约 **0.012–0.988**，没有 `GIMBAL_SAFE_MAX` 守卫；而自动的固定角 `AIM_BACK_LEFT = 135` 按当前映射约需 0.866。
- **代码已合并、未验证**：不要把“优先级逻辑写得清楚”误当成“吸球、云台、铲子已经在机器人上验证成功”。

---

## 4.1 先看启动时序：为什么 init 不动舵机

`gogogo.init()` 只创建 `Robot`（六个子系统）并读取可选的 LED，屏幕上明确提示“初始化完成（舵机未上电）”（[gogogo.java:48–66](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L48-L66)）。真正让机构到位的是 START 之后的 `Robot.start()`（[gogogo.java:68–71](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L68-L71)）：

```text
drive.resetYaw()
gimbal.startPosition()   // 云台 → 0.5
shovel.startPosition()   // 铲子 → A 档 0.08
intake.startPosition()   // blocker → 关闭 0.5
```

（[Robot.java:42–51](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/Robot.java#L42-L51)）

代码注释给出的理由是“**so they do not all draw current at once**”（避免多个舵机同时启动的瞬时电流）（[Robot.java:43–45](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/Robot.java#L43-L45)）。这对新手有两个启示：

1. **初始化阶段不要动机构。** 舵机一上电就会去追指令位置；如果机械还没装好、线束没理好、手还在里面，可能在 init 就撞坏东西。代码把“取硬件”和“让机构到位”分开，START 后才动作。
2. **顺序也是控制设计的一部分。** 云台先回中、铲子再回 A、挡板最后关，这既是电流管理，也是一个“已知初始状态”的约定。上机测试时，先确认这个初始状态是不是你想要的。

各机构在 START 后的初始状态：

| 子系统 | 初始动作 | 代码 |
|---|---|---|
| 云台 t1/t2 | 两个舵机都到 `0.5` | [GimbalSubsystem.java:79–85](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L79-L85) |
| 铲子 c1/c2 | c1 到 `0.08`，c2 到 `0.92` | [ShovelSubsystem.java:28–33](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/ShovelSubsystem.java#L28-L33)、[ShovelSubsystem.java:59–62](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/ShovelSubsystem.java#L59-L62) |
| Blocker | 关闭位置 `0.5` | [IntakeSubsystem.java:67–71](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/IntakeSubsystem.java#L67-L71) |

`gogogo.init()` 还会检查 LED 是否存在，取不到就让 `led = null`（[gogogo.java:54–58](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L54-L58)）。这体现了“可选硬件降级”的风格：LED 缺失不影响机构，但操作手也无法从灯上得到状态。

---

## 4.2 球路：四个传感器、五个优先级、一个堵转标志

### 4.2.1 硬件与传感器语义

球路硬件（[技术档案](../docs/技术档案.md)）：

- `intake`：吸球电机（Expansion Hub 2 端口 3）；
- `transit`：送球电机（端口 2）；
- `blocker`：挡球舵机（端口 0）；
- 数字输入 `"0"`–`"3"`：四个球传感器（Control Hub 数字口 0–3）。

`IntakeSubsystem` 的类注释写着：传感器是**常闭（normally-closed），低电平表示有球**（[IntakeSubsystem.java:12–13](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/IntakeSubsystem.java#L12-L13)）。代码实际读法是：

```java
ball0 = !ballSensor0.getState();
ball1 = !ballSensor1.getState();
ball2 = !ballSensor2.getState();
ball3 = !ballSensor3.getState();
ballFull = ball0 && ball1;
allFourBalls = ball0 && ball1 && ball2 && ball3;
```

（[IntakeSubsystem.java:99–104](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/IntakeSubsystem.java#L99-L104)）

- `getState()` 为低电平（`false`）→ 取反后 `true` → 认为有球。
- **0、1 号**决定 `ballFull`：第一对位置都有球时停止送球。
- **0–3 号全有**决定 `allFourBalls`：TeleOp 用来震动提示，自动路线用来允许提前结束收集段（自动部分见第 6 章）。
- 2、3 号只参与“全满”，不直接阻止送球。

> **注意**：旧 `PENG` 对同一取反逻辑的注释写的是“常开型”（[PENG.java:457](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/PENG.java#L457)）。传感器的“常开/常闭”应在装好后用手挡一下、看遥测 `传感器 0/1/2/3 (有球)`（[gogogo.java:192–194](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L192-L194)）来确认，**不要只信注释**。极性错了的后果很直接：一直认为有球 → 送球一直被 `ballFull` 关掉；一直认为没球 → 堵转/满球逻辑都得不到有效输入。

### 4.2.2 每圈怎么决定三个输出

`update()` 的输入是 `(now, fire, stop, reverseTrigger, intakeRequested)`（[IntakeSubsystem.java:81](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/IntakeSubsystem.java#L81)），调用处位于 `gogogo` 主循环（[gogogo.java:126–132](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L126-L132)）：

```java
double rt = gamepad1.right_trigger;
double lt = gamepad1.left_trigger;
boolean gimbalWrap = bot.gimbal.isWrapRotating();
boolean firing = rt > TRIGGER_DEADZONE && !gimbalWrap;
bot.intake.update(now, firing, gamepad1.left_bumper, lt, gamepad1.right_bumper);
```

注意 `RT` 的判定不在 `IntakeSubsystem` 里，而是在 `gogogo` 里先被云台回旋标志门控（4.3 会详述）；`LT` 的 `TRIGGER_DEADZONE` 则在 `IntakeSubsystem` 内部使用（[IntakeSubsystem.java:28](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/IntakeSubsystem.java#L28)、[IntakeSubsystem.java:118](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/IntakeSubsystem.java#L118)）。

优先级及其实际行为如下表（默认每圈重算，`firePower` 可被外部修改）：

| 优先级 | 条件 | `intake` | `transit` | `blocker` |
|---|---|---|---|---|
| 1 | `fire`（RT 且无回旋） | `firePower` | `firePower` | `BLOCKER_OPEN`（0.3） |
| 2 | `stop`（LB） | 0 | 0 | `BLOCKER_CLOSED`（0.5） |
| 3 | `reverseTrigger > 0.01`（LT） | `-lt` | `-lt` | 关闭 |
| 4 | `intakeRequested`（RB） | `1.0` | `0` 若堵转或 `ballFull`，否则 `1.0` | 关闭 |
| 5 | 其他（空闲） | 0 | 0 | 关闭 |

对应代码在 [IntakeSubsystem.java:110–126](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/IntakeSubsystem.java#L110-L126)。`TRANSFER_POWER = 1.0`、`FIRE_TRANSFER_POWER = 0.8`（[IntakeSubsystem.java:20–21](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/IntakeSubsystem.java#L20-L21)）。

这套写法有几个重要后果：

1. **每圈都显式重算三个输出并写入**，不需要记忆“上一圈电机是什么”。所以从吸球切到停止，下一圈就能把三个量都改成 0/关闭，不会遗漏某个电机。
2. **发射压过停止、反转、吸球**。如果同时按住 RT 和 LB，`fire` 分支先命中，球会继续供；要停球路必须先松 RT。这是“优先级”而不是“按钮叠加”的直接结果。
3. **发射也压过堵转与球满判断**。`fire` 分支不检查 `stalled` 或 `ballFull`；如果卡住时还按 RT，`transit` 会被重新通电到 `firePower`。在调试或清理卡球时，这是需要注意的。
4. **停止键不是“整台机器人急停”**，只关球路两电机并关挡板；云台、飞盘、底盘不受影响。`gogogo` 也没有全局急停键。
5. **反转按扳机力度**：`-lt` 是 0..−1 之间的比例，`TRIGGER_DEADZONE = 0.01` 保护误触。正转只使用固定功率，没有力度控制。
6. **发射功率不是固定 0.8**：代码默认 `0.8`，但 `gogogo.init()` 会调用 `setFirePower(0.75)`（[gogogo.java:53](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L53)），自动第一发用 0.35、随后用 0.6（[AutoPath.java:45–49](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L45-L49)、[AutoPath.java:113–127](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L113-L127)、[AutoPath.java:167–171](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L167-L171)）。这些数字当前是“写死的试验参数”，不是位置表或经验证的最优值。

### 4.2.3 发射时序：现在同时动作，旧程序先开挡板

当前 `fire` 分支：

```java
if (fire) {
    nextIntake = firePower;
    nextTransit = firePower;
    nextBlocker = BLOCKER_OPEN;
}
```

（[IntakeSubsystem.java:110–114](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/IntakeSubsystem.java#L110-L114)）

`intake`、`transit`、`blocker` 在**同一次调用**里同时更新。挡板关闭 0.5、打开 0.3（[IntakeSubsystem.java:23–24](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/IntakeSubsystem.java#L23-L24)），这 0.2 的位置差要由舵机物理转过去，而供球电机在同一圈已经开始全速送球。

旧程序 `PENG` 有一段显式延时：

```java
public static double FEED_DELAY_S = 0.10;
...
if (firing) {
    if (fireStartTime < 0) fireStartTime = now;
    blockerPos = BLOCKER_OPEN;
    boolean feedOn = (now - fireStartTime) >= FEED_DELAY_S;
    intakePower  = feedOn ? FIRE_TRANSFER_POWER : 0;
    transitPower = feedOn ? FIRE_TRANSFER_POWER : 0;
}
```

（[PENG.java:89–90](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/PENG.java#L89-L90)、[PENG.java:478–483](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/PENG.java#L478-L483)）

这就是“**先开挡板 → 等 0.1 s → 送球**”。[STATUS.md:85](../FtcRobotController/reports/STATUS.md#L85)、[技术档案](../docs/技术档案.md) 和 [12-16 日志](../FtcRobotController/reports/log/2026-12-16.md#L17) 都把它列为生产代码里**没有合并进来**的差异。

它为什么重要（这里是机制分析，不是实测结论）：

- 挡板从 0.5 到 0.3 需要舵机运动时间；供球与挡板同时启动时，球可能先被推向尚未完全让开的挡板，造成挤球、掉速或挡板负载；
- 先开后送则用 100 ms 的时间和一个小状态（`fireStartTime`）换取“门先让开”。代价是每次发射的第一球会晚 0.1 s，且需要处理按下、松开、切换分支时的计时复位；
- 当前实现更简单、无状态；哪种在 20106 上更好，需要对比实验。仓库目前没有这个对比数据，也没有“当前时序导致掉球/卡球”的上机记录，只有差异说明。

另一个细节：自动发射持续 1.5 s（`FIRE_SECONDS`，[AutoPath.java:39](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L39)、[AutoPath.java:256–264](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L256-L264)），发射期间不断调用 `intake.update(..., fire=true, ...)`，所以挡板会在整个 1.5 s 内保持打开、供球持续转发。当前 `IntakeSubsystem` 没有“已发多少球”的计数或传感器确认；1.5 s 是定时开放，不是“发完四球就停”。

### 4.2.4 堵转检测：3 A、0.15 s、只查 transit，且不会自己恢复

```java
if (intakeRequested && !stalled) {
    double current = transitMotor.getCurrent(CurrentUnit.AMPS);
    if (current > STALL_CURRENT_AMPS) {
        if (stallStartTime < 0) {
            stallStartTime = now;
        } else if (now - stallStartTime >= STALL_CONFIRM_SEC) {
            stalled = true;
        }
    } else {
        stallStartTime = -1;
    }
} else if (!intakeRequested) {
    stalled = false;
    stallStartTime = -1;
}
```

（[IntakeSubsystem.java:82–97](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/IntakeSubsystem.java#L82-L97)）

把这段翻译成状态图：

```text
NORMAL --(按住 RB，且 transit 电流连续 3 A 以上达 0.15 s)--> STALLED
NORMAL --(电流回落到 3 A 以下，或切换动作)--> NORMAL（计时清零）
STALLED --(松开 RB)--> NORMAL
STALLED --(仍然按住 RB，不管电流是否恢复、不管过多久)--> STALLED
```

关键点：

- **只在按住 RB（`intakeRequested`）时检测**；按 RT、LB 或 LT 时不会进入这个检测。
- **阈值是 3.0 A，确认时间 0.15 s**（[IntakeSubsystem.java:26–27](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/IntakeSubsystem.java#L26-L27)）；电流低于阈值时把计时清零，避免瞬时冲击直接触发。
- **一旦 `stalled = true`，检测条件 `!stalled` 就不成立**，不再读电流，也不再判断“堵转是否已消失”。因此卡球被手拨开后，只要 RB 还按着，`transit` 依然是 0；必须松开 RB 再按，才会重新开始检测。
- `stalled` 只在 `!intakeRequested` 的分支里清除。发射、停止、反转分支**本身不改** `stalled`；如果按住 RB 的同时按了发射，`stalled` 仍可能为真，只是当前走的是 `fire` 分支，供球仍会转。
- 停止送球时 `intake` 电机仍然转（`nextTransit = 0`、`nextIntake = 1.0`），这允许吸球轮继续把球往里带，但送球轮停；2、3 号传感器不参与这个判断。这是有意的两级缓冲区思路，但也意味着“球满”时吸球轮还在工作，不能把 `transit` 停转当成整个球路都停了。

`IntakeSubsystem` 类注释却写成：

> “While intaking, the transit motor stops when the first two sensors are full or when the transit motor has drawn more than 3 A for 0.15 s (a jam), and **resumes by itself when the jam clears**.”（[IntakeSubsystem.java:15–17](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/IntakeSubsystem.java#L15-L17)）

**“resumes by itself when the jam clears”在代码里不成立**。这是一处代码注释与实现不一致，第 4.7 节把它列为待修问题。对学习者来说，这也是重要的工程习惯：以状态的所有写入点为准，而不是以注释为准。

此外：

- `STALL_CURRENT_AMPS = 3.0` 和 `STALL_CONFIRM_SEC = 0.15` 没有在机器人上验证过的记录；电机在不同供电电压、不同球、不同机械阻力下的堵转电流会变化，这两个数需要实测。
- 只查 `transit` 电流，不查 `intake` 电机；吸球轮被卡住时没有对应的保护。
- 没有电流低通滤波；`getCurrent()` 每圈直接读，瞬时尖峰如果持续 0.15 s 也会被认定为堵转。
- 没有记录/计数“堵转发生过”或“卡了几次”的诊断信息，只有当前标志。

### 4.2.5 球路能诊断什么

`gogogo` 提供了非常细的球路遥测（[gogogo.java:192–205](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L192-L205)）：

- 四个传感器逐个的“有球”布尔值；
- `0+1 有球`（ballFull）、`4球全满 (震动)`；
- RT/LT 数值、RB/LB 按下状态；
- Blocker 当前指令位置、Intake/Transit 当前功率；
- Transit 堵转标志、Transit 电流（安培）。

这些字段共同回答“为什么送球没转”：是没按 RB？是 ballFull？是 stalled？是挡板没开？还是电流根本没到阈值？这比只看电机功率强得多。第 7 章会讲如何把它们送进 Dashboard 的 Graph。

一个容易忽略的点：当 `allFourBalls` 为真时，`gogogo` **每圈**都调用 `gamepad1.rumble(1.0, 1.0, 100)`（[gogogo.java:138–141](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L138-L141)），没有用边沿检测或锁存。实际手感可能是持续震动而不是“震一下”，且每次调用 100 ms 的时长在长循环里会被不断续上。这个是实现细节，但值得注意。

---

## 4.3 云台：从场地目标到舵机位置

### 4.3.1 硬件、目标与限制

- 舵机 `t1`、`t2`：装在 Servo Hub 3，代码用同一个位置指令驱动（[技术档案](../docs/技术档案.md)）。
- 反馈：模拟口 `gimbalPot`（Control Hub Analog 0），用于把舵机实际位置换算成 0–1（第 4.3.4 节）。
- 目标：**固定点** `(84, 58)` 和 `(84, 96)`，当 `robotY < 72` 用 58，否则用 96（[GimbalSubsystem.java:30–33](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L30-L33)、[GimbalSubsystem.java:121–124](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L121-L124)）。**没有相机**；这是“假设哪个 CELL 现在可用”的几何规则，不是视觉识别结果（[STATUS.md:88](../FtcRobotController/reports/STATUS.md#L88)）。HIVE 翻转后 58/96 的选择是否仍然正确，代码没有答案，只有文档记录的这个假设。
- 手动机位：`Y` 切换“自瞄/锁定”；锁定时机位停在**车头正前方**，不是停在当前方向，详见 4.3.5。
- 两个手动校准偏置：`offsetRight`（右半场用）与 `offsetLeft`（左半场用），由手柄 2 加减 1°，不持久化。

### 4.3.2 角度链路

`update(x, y, headingDeg, poseValid)` 每圈由 `gogogo` 用 Pinpoint 的坐标调用（[gogogo.java:118–124](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L118-L124)）。设：

- 机器人场地坐标 `(x, y)` 英寸，heading `h` 度（逆时针为正）；
- 目标 `(tx, ty)`；
- 当前半场校准偏置 `activeOffset`（y ≥ 72 取 `offsetRight`，否则 `offsetLeft`）；
- `wrap180(d)` 把角度折到 (−180, 180] 区间（[GimbalSubsystem.java:208–212](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L208-L212)）。

代码的计算链是（[GimbalSubsystem.java:130–146](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L130-L146)）：

```text
dx = tx - x, dy = ty - y
targetFieldDeg       = atan2(dy, dx)                 // 场地角
targetRelativeDeg    = wrap180(targetFieldDeg - h)    // 相对车头
effectiveTargetDeg   = targetRelativeDeg + activeOffset
armTargetDeg         = wrap180(effectiveTargetDeg + 180)
offsetFromMid        = wrap180(armTargetDeg - 90)
gimbalOffsetDeg      = clamp(offsetFromMid, -180, +180)
pos                  = clamp(0.5 - gimbalOffsetDeg / 369, 0.0122, 0.9878)
launcherFacingDeg    = wrap180(gimbalOffsetDeg - 90)
```

（常数：`GIMBAL_INIT = 0.5`、`SERVO_DEG_TO_UNIT = 1/369`、`GIMBAL_SIGN = -1`、`GIMBAL_ARM_MID_DEG = 90`、`GIMBAL_ARM_TARGET_OFFSET = 180`、`GIMBAL_MAX_OFFSET_DEG = 180`，见 [GimbalSubsystem.java:17–28](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L17-L28) 和 [GimbalSubsystem.java:37–44](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L37-L44)。）

由于 `offsetFromMid` 总是被 `wrap180` 折到 ±180，而 `gimbalOffsetDeg` 的上限也正是 ±180，简化后有：

```text
offsetFromMid = wrap180(effectiveTargetDeg + 90)
pos = 0.5 - offsetFromMid / 369
```

代码注释说明几何假设：“0.5（arm angle 90）时发射口指向机器人右侧；从那里，arm angle +180 对准目标”（[GimbalSubsystem.java:25–27](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L25-L27)）。也就是说，**0.5 是中位，指向车的右侧**；指令往 0 或 1 走，都是把炮口从右侧转开。369 的含义是“舵机位置 0 到 1 对应 369°”（由代码的 `1/369` 推得）；这是软件假设/标定值，不是本章的实测机械参数。

**一个关键结论**：因为角度先折 ±180 再送进限幅，`targetReachable` 在 `update()` 和 `setFixedFacingDeg()` 里按当前常量的值**几乎永远为 true**（4.3.6 再算）。所以 “目标不可达”这个状态在当前版本里并没有成为真正的保护。

#### 算例 1（与第 3 章衔接）

机器人 `(84, 14)`、heading `90°`，目标 `(84, 58)`，无校准偏置：

```text
dx = 0, dy = 44 → targetFieldDeg = 90°
targetRelative = 90 - 90 = 0°（目标在正前方）
activeOffset = offsetLeft（因为 y=14 < 72），假设为 0
offsetFromMid = wrap180(0 + 90) = 90°
pos = 0.5 - 90/369 = 0.2561
launcherFacing = wrap180(90 - 90) = 0°
```

### 4.3.3 目标角与指令位置对照表（无校准偏置）

用简化式可列出：

| 目标相对车头 `targetRelative` | `offsetFromMid = wrap180(rel + 90)` | 指令 `pos` | 备注 |
|---|---|---|---|
| −180°（正后） | −90° | 0.744 | 与 +180° 同值 |
| −135° | −45° | 0.622 | 右后 |
| −90°（正右） | 0° | 0.5 | 几何中位 |
| −45° | 45° | 0.378 | 右前 |
| 0°（正前） | 90° | 0.256 | |
| 45° | 135° | 0.134 | 左前 |
| 89° | 179° | 0.015 | 接近左侧极限 |
| 90°（正左） | 180° | 0.012 | 左极限 |
| 91° | −179° | 0.985 | **跨过分支，指令突变约 0.970** |
| 135°（左后） | −135° | 0.866 | |
| 180°（正后） | −90° | 0.744 | |

- 目标从相对 89° 慢慢转到 91° 时，指令从 0.015 跳到 0.985，变化约 0.970，相当于 0.970 × 369° ≈ 358°。代码把它视为一次 **360° 回旋**，云台需要绕过一大圈才能到等价方向。这解释了回旋保护存在的物理原因，也说明它在自瞄经过“正左”附近时会被触发。
- 表中还没有加手动校准偏置；加了之后，`targetRelative` 会被平移若干度，跳变点也随之前后移动。
- 注意此表是**指令位置**，不是机械安全位置。0.866 已经大于 12-15 日志记录的安全上限 0.8（4.7 详述）。

### 4.3.4 电位器反馈：从电压到 “实际位置”

```java
private void refreshActual() {
    if (pot == null) {
        actualPos = pos;
        return;
    }
    actualPos = clamp((POT_V_AT_POS0 - pot.getVoltage()) / POT_V_PER_UNIT, 0.0, 1.0);
}
```

（[GimbalSubsystem.java:154–161](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L154-L161)；常数见 [GimbalSubsystem.java:35–38](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L35-L38)）

- 2026-12-15 的实测两点：`pos 0.0 → 3.119 V`，`pos 0.8 → 0.764 V`，线性反向（[GimbalSubsystem.java:36](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L36)）。由此得到 `V = 3.119 - 2.944 × pos`，反解就是 `actualPos = (3.119 − V) / 2.944`。
- 这个公式只在 **0–0.8** 有实测点；0.8–1.0 是线性外推。若实际电位器两端并非完全线性、或安装行程不同，外推误差会在这里出现。
- 读取时不滤波；摇动、供电纹波会让 `actualPos` 有小抖动。
- **没有电位器（`pot == null`）时** `actualPos = pos`，也就是说“实际位置”直接等于“指令位置”。这会让 4.3.6 的到位判断瞬间成立，回旋保护基本失效。`STATUS.md` 提醒过：DS 重新保存配置时务必保住 `gimbalPot`（[STATUS.md:47](../FtcRobotController/reports/STATUS.md#L47)）。遥测里没有电位器时电压显示 `-1.000 V`，`getPotVoltage` 就是这样返回的（[GimbalSubsystem.java:188](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L188)）。
- 0.06 的到位容差对应约 `0.06 × 369 ≈ 22°`；0.5 的跳变阈值对应约 `0.5 × 369 ≈ 184.5°`。这是换算，不是标定结论。

### 4.3.5 自瞄、锁定与手动校准

- **自瞄开关**：`gogogo` 的 `Y` 通过边沿触发 `gimbal.toggleAim()`（[gogogo.java:90–91](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L90-L91)、[GimbalSubsystem.java:89–98](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L89-L98)）。
- **锁定**：关闭自瞄后，代码立即把 `pos` 设到 `0.5 + (-1) × LOCK_OFFSET / 369`，其中 `LOCK_OFFSET = 180 − 90 = 90`，结果是 **0.256，即车头正前方**；之后 `update()` 在 `!aimMode` 时只刷新实际位置/回旋状态，不再写舵机（[GimbalSubsystem.java:125–128](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L125-L128)）。所以按 Y 不会冻结在“当前瞄准方向”，而是回到车头正前方。开车时按 Y 锁定，可以让炮口随车头转，适合“车当炮台”的简单打发；但你要自己保证车头对准目标。
- **自瞄的依赖链**：自瞄目标只在 `poseValid` 时更新；`poseValid == false` 时 `update()` 提前返回，舵机保持上一次位置（[GimbalSubsystem.java:120–128](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L120-L128)）。此时发射并没有被阻止（4.3.6）。
- **半场切换**：`robotY < 72` 选低目标、否则选高目标；`gogogo` 遥测把 y≥72 显示成“右”、否则“左”（[gogogo.java:190](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L190)）。这只是软件命名，不代表规则上当前可打的 CELL。
- **校准偏置**：手柄 2 在 `poseValid` 时生效，y≥72 用 Y/X 加减 `offsetRight`，y<72 用 D-pad ↑/↓ 加减 `offsetLeft`（[gogogo.java:100–116](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L100-L116)、[GimbalSubsystem.java:190–192](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L190-L192)）。它们只存在内存里，重启 OpMode 回到 0；应按对手/场地机械公差调，不要用来掩盖错误的 Pinpoint 位姿或镜像装反。
- **固定朝向接口**：`setFixedFacingDeg(facingDeg)` 把“相对车头的固定方向”转成同样的角度链路：`offset = wrap180(facing+90)`，再算 `pos`（[GimbalSubsystem.java:100–114](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L100-L114)）。自动程序用它预先摆好炮口，而不调用 `update()`；这一点很重要，见 4.7。

### 4.3.6 回旋保护、发射互锁与 LED：代码实际卡了什么

### 回旋检测

```java
if (Math.abs(pos - lastCommandedPos) > WRAP_JUMP_THRESHOLD) {
    wrapRotating = true;
    wrapStartSec = System.nanoTime() / 1e9;
}
lastCommandedPos = pos;
refreshActual();
if (wrapRotating) {
    double nowSec = System.nanoTime() / 1e9;
    boolean arrived = Math.abs(actualPos - pos) <= WRAP_DONE_TOLERANCE;
    boolean timeout = (nowSec - wrapStartSec) > WRAP_MAX_SEC;
    if (arrived || timeout) {
        wrapRotating = false;
    }
}
```

（[GimbalSubsystem.java:168–182](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L168-L182)；阈值 `WRAP_JUMP_THRESHOLD = 0.5`、`WRAP_DONE_TOLERANCE = 0.06`、`WRAP_MAX_SEC = 2.5` 在 [GimbalSubsystem.java:39–44](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L39-L44)）

状态图（**注意这只描述代码逻辑**）：

```text
IDLE --(新指令与上一次指令之差 > 0.5)--> ROTATING
ROTATING --(|actual - pos| <= 0.06)--> IDLE
ROTATING --(超过 2.5 s)--> IDLE
（没有电位器：actual = pos，进入 ROTATING 时立刻满足“到位”，即当次就回到 IDLE）
```

几个必须知道的实现事实：

1. **只比较“指令位置”的跳变**，不是比较实际位置转了多少。启动时 `lastCommandedPos` 初始化为 `GIMBAL_INIT = 0.5`（[GimbalSubsystem.java:49](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L49)）；它不知道上一次 OpMode 把云台停在了哪个物理位置。
2. **设置 `wrapRotating = true` 后，会在同一个 `noteCommanded()` 内立刻读电位器判断到位**。如果新指令刚好离实际位置 ≤0.06，保护会当次解除。对于真实的 360° 跨支跳变，通常不会当次到位，所以会保持。
3. **2.5 s 超时会无条件解除保护**，不论实际是否到位。这意味着“卡在机械限位/线束挡住”时，最多 2.5 s 后发射又重新被允许。超时只有在 `noteCommanded()` 再次被调用时才进行比较和清除；在 TeleOp 中它每圈都被调用（通过 `update()`），在自动中则不同（见 4.7）。
4. **没有电位器时保护等于没有**：因为 `actualPos = pos`，到位判断立刻成立；每次跳变设置的标志当次就被清除。文档也提醒了这一点（[STATUS.md:47](../FtcRobotController/reports/STATUS.md#L47)）。
5. 阈值 0.5/0.06/2.5 s 在仓库里没有标定记录；它们是否能兼顾“大角度正常转动不误禁”和“回旋未完成一定禁发”，需要上机验证。

### 发射互锁

`gogogo` 的发射判定只接了回旋标志（[gogogo.java:126–132](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L126-L132)）：

```java
boolean gimbalWrap = bot.gimbal.isWrapRotating();
boolean firing = rt > TRIGGER_DEADZONE && !gimbalWrap;
bot.intake.update(now, firing, gamepad1.left_bumper, lt, gamepad1.right_bumper);
```

因此：

- 回旋时按住 RT，`firing` 为 false。若此时还按着 RB，会落入吸球分支；若只按 RT，则落入空闲分支。**发射不是被“强制停止”，而是被降级到低优先级分支**。遥测仍显示 RT 数值，但 Blocker/Transit 不会走发射；要看“回旋保护 = 是（禁止发射）”。
- **目标不可达不会阻止发射**：`firing` 没有用到 `isTargetReachable()`。只有 LED 条件里用到它。
- **Pinpoint 位姿无效不会阻止发射**：`poseValid=false` 时云台停止更新、保持旧指令，但 RT 仍可发射。
- **飞轮到速不会阻止发射**：TeleOp 没有 `shooter.isReady()` 检查；操作手要看遥测“Shooter 到速”。自动的等待逻辑见 4.7。

### LED

```java
boolean deadZone = bot.gimbal.isWrapRotating()
        || (bot.gimbal.isAiming()
            && bot.pinpoint.isPoseValid()
            && !bot.gimbal.isTargetReachable());
double command = deadZone ? LED_RED : LED_GREEN;
```

（[gogogo.java:211–221](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L211-L221)；红 0.277、绿 0.500，[gogogo.java:25–27](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L25-L27)）

- 代码只在命令值变化时写舵机（`ledCommand` 缓存），避免每圈重复写。
- LED 红的第一条件是 `wrapRotating`；第二条件是“自瞄开启 + 位姿有效 + 目标不可达”。
- **目标不可达在当前常量下几乎不会出现**：`targetReachable` 用 `wrap180` 后的角度与 `GIMBAL_MAX_OFFSET_DEG = 180` 比较，见下面的计算；所以实际上 LED 基本只反映回旋。
- **位姿无效时 LED 不会变红**（因为第二条件要求 `isPoseValid()`）；如果 Pinpoint 故障，云台保持旧位置、发射仍然可用，灯却可能是绿的。这是一个真实的诊断缺口。
- 遥测把 LED 红解释为“云台死区”（[gogogo.java:179–180](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L179-L180)），这是 12-15 旧版“死区”逻辑留下的措辞；当前代码里没有 `inDeadZone`，这条遥测文字已经与代码不一致。

#### 为什么“目标不可达”几乎是死条件

`update()` 中 `targetReachable = Math.abs(offsetFromMid) <= GIMBAL_MAX_OFFSET_DEG`（[GimbalSubsystem.java:143–144](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L143-L144)）；而 `offsetFromMid = wrap180(armTargetDeg - 90)`，`wrap180` 的输出永远在 ±180 内；`GIMBAL_MAX_OFFSET_DEG` 正好是 180。因此除非浮点边界恰好出问题，`Math.abs(offsetFromMid) <= 180` 总为真。`setFixedFacingDeg()` 的 `offset = wrap180(facing+90)` 同理（[GimbalSubsystem.java:105–108](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L105-L108)）。所以：

- “目标不可达”只会在把 `GIMBAL_MAX_OFFSET_DEG` 改小（例如类注释提到的 ±150）后才变得有意义；
- 当前代码不能用它来判断机械可达性，更不能把它当成“0–0.8 安全范围”的检查。

---

## 4.4 铲子：镜像舵机与开环位置

`ShovelSubsystem` 的规则很短：

- 两个舵机 `c1`、`c2`，始终镜像：`c2 = 1 − c1`（[ShovelSubsystem.java:59–62](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/ShovelSubsystem.java#L59-L62)）。
- 两个预设：A 档 `0.08`、B 档 `0.88`（[ShovelSubsystem.java:11–13](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/ShovelSubsystem.java#L11-L13)）。
- `X` 切换 A/B；D-pad ←/→ 每次 `±0.02` 微调；位置被 `clamp` 在 0–1（[ShovelSubsystem.java:35–51](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/ShovelSubsystem.java#L35-L51)、[gogogo.java:93–98](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L93-L98)）。
- START 回到 A 档；`setPosition(p)` 直接设并夹紧，不改变 `modeB`（[ShovelSubsystem.java:28–33](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/ShovelSubsystem.java#L28-L33)、[ShovelSubsystem.java:42–51](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/ShovelSubsystem.java#L42-L51)）。

需要注意的风险与语义：

1. **完全开环，没有位置/电流反馈。** Telemetry 里的 `c1/c2` 来自 `Servo.getPosition()`（[gogogo.java:185–186](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L185-L186)），是最近一次下发的指令位置，不是舵机轴的真实角度。机械卡住、舵机无力、连杆松脱时，遥测仍显示“到位”。
2. **安全范围没有定义/验证。** 代码允许 0–1 全范围，两档 0.08/0.88 靠近两端；D-pad 微调可以一路走到 0 或 1。机械上能走到哪、是否会压到球/线/结构，需要机械标定后才知道。A/B 名称也不代表“上/下”，只是固定位置。
3. **A/B 标志不等于位置。** 微调后 `modeB` 不变，`pos` 变了；按 X 会用“A 或 B 预置值”覆盖掉微调结果。遥测同时显示模式和位置，读的时候要以位置/实际机械为准，不能只看“A/B”。
4. **镜像驱动依赖装配方向。** 如果某天换了舵机、反了舵机臂或重新插线，`c2=1-c1` 可能让两个舵机“对着顶”。更换机械后必须先低速确认方向，再运行机构。
5. **自动用 `setPosition` 而不是 `toggleMode`**（例如 [AutoPath.java:138](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L138)、[AutoPath.java:150](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L150)、[AutoPath.java:167](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L167)），因此 `modeB` 保持在构造/启动后的值，不能当作自动状态。自动路线未验证，这些动作也都是“写了还没跑”。

---

## 4.5 精读代码

以下摘录均不超过 15 行。

### 精读 1：堵转检测（完整）

```java
        if (intakeRequested && !stalled) {
            double current = transitMotor.getCurrent(CurrentUnit.AMPS);
            if (current > STALL_CURRENT_AMPS) {
                if (stallStartTime < 0) {
                    stallStartTime = now;
                } else if (now - stallStartTime >= STALL_CONFIRM_SEC) {
                    stalled = true;
                }
            } else {
                stallStartTime = -1;
            }
        } else if (!intakeRequested) {
            stalled = false;
            stallStartTime = -1;
        }
```

（[IntakeSubsystem.java:82–97](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/IntakeSubsystem.java#L82-L97)）

- `now` 是秒，由调用方 `gogogo` 的 `getRuntime()` 传入（[gogogo.java:74–75](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L74-L75)、[gogogo.java:132](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L132)）。
- `stallStartTime < 0` 表示“还没开始计时”；首次超流只记录起点，不立即判定。
- `else` 分支在“有 RB 但电流 ≤3 A”时清零计时，避免一次浪涌或多圈噪声累计。
- 末尾的 `else if (!intakeRequested)` 是唯一的清除路径；`stalled` 在超流分支里被置位后不会回到 `false`，除非松开 RB。
- **不能只看这段就以为“jam 消失后会恢复”**——类注释的错误就在这里。

### 精读 2：传感器与满球

```java
        ball0 = !ballSensor0.getState();
        ball1 = !ballSensor1.getState();
        ball2 = !ballSensor2.getState();
        ball3 = !ballSensor3.getState();
        ballFull = ball0 && ball1;
        allFourBalls = ball0 && ball1 && ball2 && ball3;
```

（[IntakeSubsystem.java:99–104](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/IntakeSubsystem.java#L99-L104)）

- 取反是“低电平 = 有球”的全部实现；
- `ballFull` 只看 0/1，2/3 只用于全满；
- 这些布尔值每圈更新，不受优先级分支影响；即使本圈在发射，传感器仍被读取（供上层遥测/自动使用）。
- 数字口在构造函数里被设为 `INPUT`（[IntakeSubsystem.java:58–64](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/IntakeSubsystem.java#L58-L64)）。

### 精读 3：优先级 1、2

```java
        if (fire) {
            nextIntake = firePower;
            nextTransit = firePower;
            nextBlocker = BLOCKER_OPEN;
        } else if (stop) {
            nextIntake = 0.0;
            nextTransit = 0.0;
            nextBlocker = BLOCKER_CLOSED;
        }
```

（[IntakeSubsystem.java:110–117](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/IntakeSubsystem.java#L110-L117)）

- `fire` 只来自 `gogogo` 的 `firing`，已经包含回旋门控；
- `stop` 是 LB 当前电平，不是边沿；按下期间每圈都执行；
- 这里不查传感器、不查堵转、不查飞轮转速。发射在本层是“无条件给球路功率”。

### 精读 4：优先级 3、4

```java
        } else if (reverseTrigger > TRIGGER_DEADZONE) {
            nextIntake = -reverseTrigger * TRANSFER_POWER;
            nextTransit = -reverseTrigger * TRANSFER_POWER;
            nextBlocker = BLOCKER_CLOSED;
        } else if (intakeRequested) {
            nextIntake = TRANSFER_POWER;
            nextTransit = (stalled || ballFull) ? 0.0 : TRANSFER_POWER;
            nextBlocker = BLOCKER_CLOSED;
        }
```

（[IntakeSubsystem.java:118–126](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/IntakeSubsystem.java#L118-L126)）

- 反转优先级高于吸球，低于停止；`LT` 的模拟值直接作为负功率比例；
- 吸球时 `intake` 永远 1.0，`transit` 才受 `stalled || ballFull` 影响；
- 若 `stalled` 为 true 但此时 `ballFull` 为 false，送球仍是 0；只有松开 RB 才会重新检测（见精读 1）；
- 空闲情况 `nextTransit = 0`、挡板关闭由初始值提供（[IntakeSubsystem.java:106–108](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/IntakeSubsystem.java#L106-L108)）。

### 精读 5：云台角度映射

```java
        double armTargetDeg = wrap180(effectiveTargetDeg + GIMBAL_ARM_TARGET_OFFSET);
        double offsetFromMid = wrap180(armTargetDeg - GIMBAL_ARM_MID_DEG);

        gimbalOffsetDeg = clamp(offsetFromMid, -GIMBAL_MAX_OFFSET_DEG, GIMBAL_MAX_OFFSET_DEG);
        targetReachable = Math.abs(offsetFromMid) <= GIMBAL_MAX_OFFSET_DEG;

        pos = clamp(GIMBAL_INIT + GIMBAL_SIGN * gimbalOffsetDeg * SERVO_DEG_TO_UNIT, GIMBAL_MIN, GIMBAL_MAX);
        t1.setPosition(pos);
        t2.setPosition(pos);

        launcherFacingDeg = wrap180(gimbalOffsetDeg - 90.0);
```

（[GimbalSubsystem.java:140–150](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L140-L150)）

- `armTarget` 和 `offsetFromMid` 都先折回 ±180；
- `gimbalOffsetDeg` 是真正参与舵机映射的偏移；
- `SERVO_DEG_TO_UNIT = 1/369` 与 `GIMBAL_SIGN = -1` 共同决定“左转对应位置减小”；
- `targetReachable` 的问题在 4.3.6 已经展开：它在这里实际上永远成立；
- 两个舵机使用同一个 `pos`；它们不是差动或互补，而是同向发同一位置指令（铲子才是镜像互补）。

### 精读 6：回旋状态

```java
        if (Math.abs(pos - lastCommandedPos) > WRAP_JUMP_THRESHOLD) {
            wrapRotating = true;
            wrapStartSec = System.nanoTime() / 1e9;
        }
        lastCommandedPos = pos;
        refreshActual();
        if (wrapRotating) {
            double nowSec = System.nanoTime() / 1e9;
            boolean arrived = Math.abs(actualPos - pos) <= WRAP_DONE_TOLERANCE;
            boolean timeout = (nowSec - wrapStartSec) > WRAP_MAX_SEC;
            if (arrived || timeout) {
                wrapRotating = false;
            }
        }
```

（[GimbalSubsystem.java:168–182](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L168-L182)）

- 计时使用 `System.nanoTime()`，与 `getRuntime()` 不同源；两者都单调递增，但这里的单位是秒（除以 `1e9`）；
- 代码在设置标志的同一次调用里就做 `arrived` 检查，因此“无电位器 / 恰好已在目标”时会立刻清除；
- 这个函数是 `private` 的，所有调用都来自 `update()`、`startPosition()`、`toggleAim()`、`setFixedFacingDeg()`（[GimbalSubsystem.java:84](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L84)、[GimbalSubsystem.java:96](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L96)、[GimbalSubsystem.java:113](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L113)、[GimbalSubsystem.java:151](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L151)），不是由 RIO/硬件中断自动刷新。

### 精读 7：TeleOp 的发射门控

```java
        boolean gimbalWrap = bot.gimbal.isWrapRotating();
        boolean firing = rt > TRIGGER_DEADZONE && !gimbalWrap;
        bot.intake.update(now, firing, gamepad1.left_bumper, lt, gamepad1.right_bumper);
```

（[gogogo.java:129–132](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L129-L132)）

- 只有 `wrap` 和扳机死区两个条件；没有 poseValid、targetReachable、shooter.isReady、ball 数量；
- `gimbalWrap` 是在本圈 `gimbal.update()`（[gogogo.java:119–124](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L119-L124)）之后读的，能反映本圈刚更新的回旋状态；
- 同一圈稍后 `updateLed()` 也用同一个标志（[gogogo.java:124](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L124)），所以 LED 与发射门控在 TeleOp 中基本一致（但 LED 还包含目标不可达条件，而发射门控不包含）。

### 精读 8：铲子镜像输出

```java
    private void apply() {
        c1.setPosition(pos);
        c2.setPosition(1.0 - pos);
    }
```

（[ShovelSubsystem.java:59–62](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/ShovelSubsystem.java#L59-L62)）

- 任何修改 `pos` 的路径（X 切换、D-pad、setPosition、startPosition）都必须经过 `apply()`，镜像关系才不会破坏；
- `pos` 已经被 `clamp` 过。若绕过 `apply()` 直接写舵机，就会失去镜像关系。

### 精读 9：旧 `PENG` 的 0.1 s 时序

```java
        if (firing) {
            if (fireStartTime < 0) fireStartTime = now;              // 记录按下瞬间
            blockerPos = BLOCKER_OPEN;                                // ① 挡板立刻打开
            boolean feedOn = (now - fireStartTime) >= FEED_DELAY_S;
            intakePower  = feedOn ? FIRE_TRANSFER_POWER : 0;          // ② 延时后送球
            transitPower = feedOn ? FIRE_TRANSFER_POWER : 0;
        }
```

（[PENG.java:478–483](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/PENG.java#L478-L483)）

- `fireStartTime` 在本循环外保存，松开后要重置（[PENG.java:484–495](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/PENG.java#L484-L495)）；
- 这正是当前 `IntakeSubsystem` 没有的“开挡板到送球”的延时状态；
- 保留它作为对比是仓库的一个优点：我们可以看到“曾经试过什么”，而不是只看到最终结果。

---

## 4.6 这套程序厉害在哪：互锁、状态与可诊断性

> 这一节讨论的是**已经写进代码的设计**；“未验证”与“还缺什么”在 4.7 节。这里的“厉害”指工程设计值得学习，不表示系统已达到比赛安全标准。

### 4.6.1 安全互锁一览

| 互锁/保护 | 触发条件 | 实际动作 | 生效范围 | 局限 |
|---|---|---|---|---|
| 球路优先级 | 每圈比较 RT/LB/LT/RB | 按优先级决定三个输出，发射最高 | 全部球路动作 | 不是整机急停；发射会压过堵转/满球 |
| 扳机死区 | RT/LT ≤ 0.01 | 不产生动作 | TeleOp 球路 | 只能防轻微误触，不能防一直握着扳机 |
| 满球停送 | 按住 RB 且 0、1 号有球 | `transit` = 0，`intake` 仍 1 | 仅在吸球分支 | 发射分支不受此限制；传感器极性错时失效 |
| 堵转停送 | 按 RB + `transit` >3 A 连续 0.15 s | `transit` = 0，设置 `stalled` | 仅在吸球分支 | 不会自行恢复；只测 `transit`；参数未标定 |
| 云台回旋禁发 | 指令跳变 >0.5，且 `isWrapRotating()` 为真 | TeleOp 中 `firing=false` | 仅 TeleOp 的 RT | 无电位器、2.5 s 超时会失效；自动未接 |
| LED 红 | 回旋，或“自瞄+位姿有效+目标不可达” | 指示灯红 | 只影响灯，不参与控制 | 目标不可达实际不出现；位姿失效不红；不显示堵转/飞轮异常 |
| 启动顺序 | START 后依次回中/回 A/关挡板 | 降低同时启动电流 | 每次 OpMode 启动 | 无电流检测；只是“避免同时”，并非硬保护 |
| 硬件缺失降级 | Pinpoint/电位器/LED 缺失 | 对应功能降级，其余继续 | init/运行 | 降级可能让保护失效（无电位器时回旋保护失效），且不易被注意 |

### 4.6.2 状态机在哪里、不在哪里

把代码里的“状态”找出来，比背类图更有用：

1. **球路主逻辑不是状态机**：它每圈由输入重新计算，三个输出没有跨圈记忆。这种“无状态仲裁”减少了“忘记复位某个状态”的 bug，也是为什么切换到停止时能一圈内全部停车。它唯一的跨圈状态是堵转的 `stalled` 与计时器。
2. **堵转状态**：`NORMAL → STALLED` 只在按住 RB 时发生；`STALLED → NORMAL` 只在松开 RB 时发生（第 4.2.4 节）。这不是“恢复后自动退出”，而是“操作手复位”。
3. **回旋状态**：`IDLE −(指令跳变 >0.5)→ ROTATING −(到位或 2.5 s)→ IDLE`。这个状态只冻结 TeleOp 的发射，不影响电机/云台继续转动；它需要 `noteCommanded()` 被周期性调用才能随时间和电位器推进。
4. **自瞄/锁定状态**：`aimMode` 是一个布尔量；关闭时把炮口停到车头正前方并停止写舵机，不是冻结在当前方向。这个切换没有中间状态，也没有“回旋完成后再锁定”的等待。
5. **铲子 A/B 状态**：`modeB` 只被 X 翻转，位置可以被 D-pad/`setPosition` 独立修改，所以它不是一个完备的状态机；**位置才是真实状态**。

### 4.6.3 可诊断性亮点

- **球路每一步都暴露**：四个传感器、`ballFull`、`allFourBalls`、RT/LT、RB/LB、Blocker、`intake/transit` 功率、堵转标志、电流（[gogogo.java:192–205](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L192-L205)）。现场可以区分“没按 RB”“满球停送”“堵转停送”“挡板没开”等原因。
- **云台有“指令 vs 实际”对比**：`云台实际/指令`、电位器电压、回旋保护、目标可达、发射口朝向、校准偏置全部单独输出（[gogogo.java:165–180](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L165-L180)、[gogogo.java:188–190](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L188-L190)）。这比只显示一个 `pos` 强得多，因为可以立刻发现“指令到了 0.98 但电位器停在 0.7”这类机械/接线问题。
- **每个遥测项单独一行**：`gogogo` 把飞轮、云台、球路的量拆成独立字段，Dashboard 的 Graph 才能逐项画曲线（[第 7 章](07-调试与数据-FTC-Dashboard与PC自动整定.md)）。
- **硬件缺失不崩**：Pinpoint、电位器、LED 的缺失都被 try/catch 或判空处理（[PinpointSubsystem.java:29–43](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/PinpointSubsystem.java#L29-L43)、[GimbalSubsystem.java:67–77](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L67-L77)、[gogogo.java:54–58](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L54-L58)）。这在现场是“先能动起来”的实用设计。
- **启动顺序与边沿检测**：START 后才让舵机动作、按钮用 `Edge.rose`（[Edge.java](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/common/Edge.java#L4-L14)）避免按住时反复切换模式。这些都是可复用的工程经验。

---

## 4.7 仍然缺什么：按严重程度列出的风险

### A. 安全范围：0–0.8 的限制没有进入当前代码（高）

- 12-15 的日志明确写着：“外置舵机线限制：舵机可用 0~0.8，超过 0.8 会拉线”，并记录当时给 `GimbalSubsystem` 加了 `GIMBAL_SAFE_MAX = 0.8`、`GIMBAL_DEADZONE_POS = 0.5`、`deadZoneGuard()`（[2026-12-15 日志:11–16](../FtcRobotController/reports/log/2026-12-15.md#L11-L16)），还计划用真实位置反馈来做更准确的死区保护（[同文件:23](../FtcRobotController/reports/log/2026-12-15.md#L23)）。
- **当前 `GimbalSubsystem` 里没有这些名字，也没有 `deadZoneGuard()`**。当前最大偏移是 `180°`（[GimbalSubsystem.java:19](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L19)），指令范围约 `0.0122–0.9878`；与技术档案“当前类的强制限位约 0.012–0.988”一致（[技术档案:150–155](../docs/技术档案.md)）。
- **具体受害者**：自动程序的固定朝向 `AIM_BACK_LEFT = 135°`（[AutoPath.java:53–55](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L53-L55)）对应 `offsetFromMid = wrap180(135+90) = -135°`，`pos = 0.5 + 135/369 ≈ 0.866`，超过 0.8。自动第三发前的预瞄（[AutoPath.java:143–144](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L143-L144)）会下发这个指令。
- 电位器虽然让“实际位置”可测，但 `refreshActual()` 的 0–0.8 段有实测、0.8–1.0 段是外推；当前电位器公式并不能阻止超程。
- 另外，类注释写“Servo travel is limited to +/-150 deg”（[GimbalSubsystem.java:12](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/GimbalSubsystem.java#L12)），实际常量是 180°；即使按注释的 150° 算，指令仍会到约 0.907 或 0.093，超过 0.8。**两个“安全数字”互相打架，必须先做机械和线束确认，再决定新的限位。**
- 技术档案本身已把这一点列为待确认风险（[技术档案:155](../docs/技术档案.md)）。在上机前，应把“0–0.8 是否仍有效”“当前 `setFixedFacingDeg` 是否会让目标进入该范围”作为硬检查项；不要只看“目标可达=是”。

### B. 发射互锁没有接飞轮、位姿、目标可达和球

- TeleOp 发射条件只有 `rt > 0.01 && !wrap`（4.3.6）；飞轮未到速、`Pinpoint` 无效、目标是假设的不可达状态、球路里没有球，都可以按 RT 开挡板并供球。飞轮到速只有在自动里被等待（见下）且在遥测里可见（[gogogo.java:162](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L162)）。
- “目标不可达”在当前代码中几乎恒为真（4.3.6），所以即使把它加进 `firing`，也起不到保护作用。需要先修正限位/可达性判断的语义。
- 位姿失效时云台保持旧位置、灯不会红、发射可用；这是“旧数据 + 仍可发射”的组合风险。
- 自动发射：`waitForShooter()` 最多等 4 s，然后**无论是否到速**都会继续走到 `fire()`；而 `fire()` **没有检查** `gimbal.isWrapRotating()`（[STATUS.md:84](../FtcRobotController/reports/STATUS.md#L84)、[AutoPath.java:247–264](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L247-L264)）。自动的第三发注释自己也承认曾出现“云台还在转就发射”，修法是发射前重新下发同一角度并多等 1 s（[AutoPath.java:151–156](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L151-L156)），但这不是一个由代码强制执行的互锁。
- **一个容易漏掉的补强点**：`AutoPath.tick()` 每圈只调用 `follower.update()`、`shooter.update()`、`intake.update()`，**没有 `gimbal.update()`**（[AutoPath.java:184–194](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L184-L194)）。自动的 `setFixedFacingDeg()` 确实会调用 `noteCommanded()`，但之后没有循环刷新；回旋状态和 2.5 s 超时只有在再次下发角度时才会重新计算。所以只给 `fire()` 加一个 `isWrapRotating()` 检查也不够，还必须让自动周期性地刷新云台状态，并明确何时可以安全发射（交给第 6 章做详细设计）。自动程序全部未上机验证。

### C. 回旋保护本身的边界条件

- 无电位器时 `actualPos = pos`，保护立即解除（4.3.4、4.3.6）；DS 重新保存配置丢失 `gimbalPot` 会让保护静默失效（[STATUS.md:47](../FtcRobotController/reports/STATUS.md#L47)）。
- 2.5 s 超时无条件解除；如果云台因机械限位卡住，超时后 RT 又可以使用。
- 它只比较同一个 `GimbalSubsystem` 实例里的“上一次指令”，不比较实际机械位置；跨 OpMode 的初始实际位置不参与判断。
- 阈值 `0.5 / 0.06 / 2.5 s` 没有实验标定记录；和 0–0.8 的机械安全范围也没有建立关系。

### D. 球路保护与恢复

- 堵转“自动恢复”只存在于注释，不在代码（4.2.4）；当前必须松开 RB。
- 只检测 `transit` 电流，未检测 `intake`；在 `stalled=true` 时按 RT，发射分支会绕过堵转。没有电流滤波，3 A/0.15 s 未标定。
- 没有“一球/四球已发”的计数或传感器确认；自动 1.5 s 定时开放挡板，可能多发/少发，要看球路与飞轮实验。
- 传感器极性/常开常闭未在代码中可配置，物理错线会直接导致满球逻辑错误。

### E. 发射时序与连发一致性

- 当前同一圈设置挡板开与供球；旧 `PENG` 的 0.1 s 延时没有合并（4.2.3）。这会影响连发第一球的时序和挡板负载，需要对比实验，目前没有数据。
- 发射功率在 TeleOp/自动/不同发之间不同（0.75 / 0.35 / 0.6 / 默认 0.8），但没有对应的速度、掉球率或位置实验记录；这些是待调参数，不是已验证配方。

### F. 目标假设、视觉与校准

- 没有相机；`(84,58)/(84,96)` 的切换仅按 `robotY < 72`；没有 HIVE 翻转/当前 CELL 状态输入（[STATUS.md:88](../FtcRobotController/reports/STATUS.md#L88)）。
- 手动偏置只在内存里，重启清零；半场边界 `robotY = 72` 附近切换目标可能让目标点跳变，当前没有滞回。操作手/自动路径设计需要注意。
- 没有“未命中”或“当前目标是否真的可打”的反馈。

### G. 铲子与机械安全

- 全程开环，无位置/电流反馈；`Servo.getPosition()` 只是指令回读。A/B 两档近端点，D-pad 可走到 0/1；机械安全范围没有标定或限位。
- `modeB` 标志与微调位置可以不一致；自动 `setPosition` 不更新它。诊断时不能只看模式名。
- 没有“铲子被卡住/过流”检测，也没有铲子与云台/球路的联合互锁（例如铲子在某个位置时不能发射）。

### H. 诊断与用户体验的小缺口

- LED 遥测仍写“红（云台死区）”，但当前没有死区状态；应改成回旋/不可达等准确含义。
- 位姿无效、电位器缺失、堵转、飞轮到速这些状态没有统一的报警/锁存/日志；只能靠人看遥测。
- 四球全满时每圈触发 rumble，可能持续震动而不是提示一次。
- 自动程序状态（如当前模式）只进 TeleOp 遥测，自动遥测不完整（STATUS 第 14 行也记录自动尚未接 Dashboard）。

### I. 验证状态（最重要的一条）

`STATUS.md` 的表格写明：吸球/供球“代码已合并、未验证”、底盘“代码已合并、未验证”、云台“部分完成”，且 `AutoPath.fire()` 风险、0.1 s 时序差异仍是已知问题（[STATUS.md:21–23](../FtcRobotController/reports/STATUS.md#L21-L23)、[STATUS.md:84–86](../FtcRobotController/reports/STATUS.md#L84-L86)）。整个云台/球路的现场验证还需要**开机记录、传感器极性测试、电流阈值测试、回旋范围测试、视觉/无视觉目标测试**，缺一不可。

---

## 4.8 新手常见错误

| 现象/错误想法 | 为什么错 | 正确做法 |
|---|---|---|
| “按住 LB 就能随时停球，RT 也一样” | 优先级里 `fire` 高于 `stop`；RT+LB 同时按仍会发射 | 先松 RT，再按 LB；调试验证时明确看 Blocker/Transit |
| “球满了，整个球路都停了” | 满球只让吸球分支的 `transit` 停，`intake` 仍转；发射分支不受限 | 看 `Intake/Transit` 两个功率和分支输入 |
| “堵转后会自动恢复” | 只有松 RB 才清 `stalled`；注释写错了 | 先松 RB，再检查机械/线路；读 `Transit 堵转` 和电流 |
| “传感器常闭/常开跟代码无关” | 代码只做一次逻辑取反；物理类型或接线变了就全反 | 上电后手动挡传感器，核对四个遥测值 |
| “RT 能发就说明飞轮到速了” | TeleOp 不查飞轮；RT 只被回旋门控 | 看“Shooter 到速”和实际 RPM；自动等待逻辑也有限时 |
| “目标可达=是，所以机械上一定安全” | 当前可达判断几乎恒真；0–0.8 机械安全范围未强制 | 先做机械/线束限位检查；把 0.8 的要求写进验证清单 |
| “回旋保护是可靠的硬互锁” | 没电位器会立刻失效；2.5 s 超时；自动未接入 | 把电位器配置和实测电压纳入上机前检查；不要把防撞寄希望于它 |
| “按 Y 锁定会锁在当前位置” | 锁定会回到车头正前方并停止写舵机 | 想固定方向用 Y，但要知道是“车头方向”；需要当前方向瞄准就别锁 |
| “自动程序每圈会刷新云台状态” | `AutoPath.tick()` 没有 `gimbal.update()`，只在显式下发角度时刷新 | 读自动代码的 tick；详见第 6 章与 4.7B |
| “`Servo.getPosition()` 是实际角度” | 它是最近一次指令；没有电位器/编码器就没有反馈 | 铲子用视觉/机械标定；云台看 `gimbalPot` 换算的 actualPos |
| “`modeB` 表示铲子现在在哪” | 微调/`setPosition` 不改 `modeB` | 看 `pos` 和机械位置，模式只是最近一次 X 切换的结果 |
| “LED 红说明机器人在保护我” | LED 只反映回旋/不可达条件和部分状态；不反映堵转、飞轮、位姿失效 | 看遥测各项，LED 只做辅助 |
| “四球震动提示是瞬间的” | 每圈都调用 rumble | 如需“一次提示”，要加边沿/锁存（目前没有） |

---

## 4.9 动手练习

### 练习 1（无机器人）：手动模拟球路优先级

根据 4.2.2，下表每一行都假设“这一圈持续该状态”。写出 `intake / transit / blocker` 输出（`firePower` 按 TeleOp 的 0.75 计）：

1. RB 按住，0/1 号有球，2/3 无球；
2. RB 按住，0/1 无球，2/3 有球，transit 电流 3.5 A 持续 0.10 s；
3. 接第 2 行，电流 3.5 A 持续 0.20 s，然后松开 RB 再按，电流仍 3.5 A；
4. RT 与 LB 同时按下，0/1 有球；
5. RT 按住但同时云台回旋保护生效，且 RB 也按住。

（提示：不要把“电流超过 3 A”立即当成堵转；计时只在 RB 分支；发射分支完全不看满球/堵转。）

### 练习 2（无机器人）：预测云台指令

用 4.3.3 的表和公式，设无校准偏置、Pinpoint 位姿有效：

1. 机器人 `(84, 14)`、heading `90°`，目标 `(84, 58)`：求 `targetRelative`、`offsetFromMid`、`pos`；
2. 机器人 `(84, 80)`、heading `180°`，目标 `(84, 96)`：求 `targetRelative` 和 `pos`；
3. 机器人 `(84, 14)`、heading `0°`，目标 `(84, 58)`：求 `targetRelative` 和 `pos`，并判断这是否是“正左 90° 的两支”之一；
4. 机器人把目标从相对 89° 慢慢转到 91°，`pos` 怎么变？如果此时 `isWrapRotating()` 在 TeleOp 生效，RT 会怎样？

### 练习 3（无机器人）：读懂电位器与回旋计时

1. 电位器读数 `V = 0.500 V` 时，`actualPos` 是多少？这个值对应的指令位置是否超过 0.8？
2. 若 `pos` 从 0.20 变到 0.80，是否触发回旋？如果触发，在 `actualPos` 为多少时会被判为到位？2.5 s 超时后又发生什么？
3. 没有 `gimbalPot` 时，对同一个跳变，`wrapRotating` 最终会返回什么？这对“回旋禁发”意味着什么？
4. 若发现 `V` 与指令位置在该区间不线性，为什么不能用当前公式直接保护 0.8？

### 练习 4（无机器人）：找出自动的互锁缺口

阅读 [AutoPath.java:113–171](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L113-L171) 和 [AutoPath.java:184–194](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L184-L194)、[AutoPath.java:247–264](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L247-L264)，回答：

1. 第三发前后，程序是怎样“补等云台”的？这能构成硬互锁吗？
2. `waitForShooter()` 超时后会发生什么？`fire()` 里有任何“停/禁发”的条件吗？
3. 为什么说“只在 `fire()` 里加 `isWrapRotating()` 检查”还不够？需要补哪一类调用？
4. 若你要设计一个可靠的自动发射前检查，你会检查哪些状态（至少 3 个）？

### 练习 5（有机器人时选做）：先机械、后电气、再参数

在**球和飞轮不参与**的前提下，写一个一次性验证清单，至少包含：

- 启动后云台、铲子、挡板是否回到预期初始位置；
- 手动摆动云台，用遥测看 `actualPos` 是否能跟着变，范围是否在 0–0.8 内；
- 逐个触发四个球传感器，核对 `传感器 0/1/2/3 (有球)` 与手挡是否一致；
- 不按 RT 时确认挡板关闭；按 RT 时电机/挡板动作是否符合预期（安全起见可先断飞轮动力）。

**注意**：不要为了“验证”把云台自动转到 0.866 以上；那是 4.7A 的风险区域。任何参数改动都要记录在日志，并先确认机械安全。

---

## 4.10 本章验收/自测

不看代码回答，再对照要点：

1. **列出球路的优先级，并解释为什么“停止”不能打断正在进行的发射。**
   - 要点：fire > stop > reverse > intake > idle；每圈按条件顺序判断；同时按 RT 和 LB 时 fire 分支先命中。
2. **堵转检测的条件、阈值、清除条件是什么？类注释哪里写错了？**
   - 要点：按住 RB 且 transit 电流 >3 A 连续 0.15 s → stalled；清除只在松开 RB 时；注释说“jam clears 后自行恢复”，实际代码不会重新检查已 stalled 状态。
3. **给定机器人 `(84, 14, 90°)` 和目标 `(84, 58)`，目标相对角、云台偏移角和指令是多少？为什么会出现 360° 回旋？**
   - 要点：相对 0°；offset 90°；pos ≈ 0.256；目标相对从 89° 跨到 91° 时偏移从 179° 折到 −179°，指令从约 0.015 跳到约 0.985，因此被判定为 360° 回旋。
4. **当前 TeleOp 的发射被哪些条件阻止？LED 变红代表什么？目标不可达在当前代码里可靠吗？**
   - 要点：只有扳机死区和 `isWrapRotating()`；LED 红满足“回旋”或“自瞄+poseValid+目标不可达”；目标不可达因 wrap180 与 ±180 限幅而几乎恒不成立；位姿无效、飞轮未到速都不阻止发射。
5. **至少说出 4 个仍然缺失的安全/诊断能力，并各给一个代码/文档证据。**
   - 要点示例：0–0.8 安全限位未保留（12-15 日志 vs 当前常量）；自动 `fire()` 不查回旋且 tick 不刷新云台（AutoPath 184–194/256–264）；堵转不自动恢复（Intake 82–97）；无 0.1 s 挡板时序（PENG 478–483 vs Intake 110–114）；无相机、目标切换只是假设（STATUS 88）；无电位器时保护失效（Gimbal 154–161）。

**上机前最低检查项**：

- [ ] 机械限位和舵机线已确认，尤其云台在 0.8 以上没有机械/线束风险；在未确认前**不要**让云台自动进入 AIM_BACK_LEFT=135° 对应区域。
- [ ] `gimbalPot` 在 DS 配置中且遥测电压合理（不是 `-1.000 V`）；`led`、`blocker`、四个球传感器都在。
- [ ] 逐个验证球传感器极性；确认 3 A/0.15 s 阈值与实际堵转电流的关系。
- [ ] 确认发飞轮安全（球路、挡板动作时机）；用低速或空载先验证，再上球。
- [ ] 任何自动测试前，先跑单段/低速，并保留人工接管；当前自动全部未验证。

---

## 4.11 延伸阅读

**仓库内：**

- [第 3 章：底盘与定位](03-底盘与定位-IMU-场向控制-Pinpoint.md)：Pinpoint 位姿、两套 heading 基准、SHARE/START。
- [第 5 章：飞轮速度环](05-飞轮速度环-从模型辨识到kS-kV与电压补偿.md)：飞轮控制与 `isReady()`；本章只讲“等待飞轮到速”的门控问题。
- [第 6 章：自动阶段](06-自动阶段-从AutoCreep到稳2与Pedro3.md)：自动发射顺序、`fire()` 与回旋检查的完整修法讨论。
- [第 7 章：调试与数据](07-调试与数据-FTC-Dashboard与PC自动整定.md)：用 Dashboard 看云台/球路遥测。
- [第 8 章：工程化](08-工程化-验证日志Git与比赛准备.md)、[第 10 章：已知不足与下一步](10-已知不足风险与下一步.md)：把 4.7 的风险纳入验证流程。
- [第 9 章：视觉与移动自瞄](09-视觉与移动自瞄-研究到接入.md)：为什么“没有相机”不等于“没有目标状态假设”。
- [技术档案](../docs/技术档案.md)：云台与铲子的当前说明；[STATUS.md](../FtcRobotController/reports/STATUS.md#L21-L24)：状态与未验证项。
- [2026-12-15 日志](../FtcRobotController/reports/log/2026-12-15.md#L11-L16)：0–0.8 安全限制的历史；[2026-12-16 日志](../FtcRobotController/reports/log/2026-12-16.md#L16-L18)：0.1 s 时序与电位器记录。
- [PENG.java](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/PENG.java#L478-L483)：旧发射时序；[AutoPath.java](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L143-L156)：第三发的“补等”历史注释。
- [README.md](../README.md)、[READING-GUIDE.md](../READING-GUIDE.md)：整个仓库的阅读路线与当前事实来源。

**外部资料（已核对入口）：**

- FTC Docs：伺服电机硬件示例 <https://ftc-docs.firstinspires.org/en/latest/programming_resources/shared/myblocks/hardware_example/hardware-example.html>
- FTC Dashboard 功能文档 <https://acmerobotics.github.io/ftc-dashboard/features.html>
- FTC 官方编程资源入口 <https://www.firstinspires.org/resources/library/ftc/programming-resources>
- FTC 官方 game resources（规则与场地状态以官方为准）<https://ftc-resources.firstinspires.org/ftc/game>
- BIOBUZZ 相关目标、CELL、HIVE 的规则/结构需以官方 game resources 与当季手册核对；本仓库 [STATUS.md](../FtcRobotController/reports/STATUS.md#L88) 也明确当前目标选择是假设、尚未验证。

> 外部链接用于查 API/规则背景；本章的“当前行为”全部以仓库代码和 `STATUS.md` 为准。
