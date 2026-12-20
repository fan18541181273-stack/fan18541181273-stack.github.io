# 第 7 章 调试与数据：FTC Dashboard 与 PC 自动整定

> **适合谁**：会一点 Java、读完第 1～2 章的队员；想把“改参数碰运气”变成“有数据、可复查的实验”的程序员；也适合教练理解调试流程。  
> **前置章节**：第 1 章（OpMode、Telemetry、构建与部署）、第 5 章（飞轮 `kS/kV` 与电压补偿）；建议先读第 2 章的主循环。  
> **预计阅读时间**：90～120 分钟（不含上机）。  
> **需要什么**：一台能装 Android Studio 的电脑；离线练习需要 Node.js ≥ 22。机器人可选——本章很多练习不需要机器人。  
> **教材快照**：代码与实验状态截止 **2026-12-17**；Dashboard 协议结论针对本项目使用的 **Slothboard `0.3.2+0.6.0`**（FTC Dashboard 0.6.0 的 Sloth 兼容分支），不是官方长期稳定的公开协议。

## 本章学习目标

读完并完成练习后，你应当能够：

1. 解释 `@Config` 为什么要求 `static`、非 `final` 的字段，以及“RAM 级参数”对调试和部署意味着什么。
2. 解释 `MultipleTelemetry` 的作用，并说明为什么遥测字段必须拆成独立数值字段，Dashboard 的 Graph 才能正确画线。
3. 描述 Dashboard 的 8080 网页、8000 WebSocket 与 8081 升级通道各自做什么；说明 5 秒断连、2 秒心跳、`SAVE_CONFIG`、`UPDATE_CONFIG` 的来历与边界。
4. 读懂 `static-sweep.mjs` 的“设目标 → 稳定 → 采样 → 拟合 → 落盘”流程，并能用 `tuning.md` 的数据复核控制律和拟合结论。
5. 在没有机器人的情况下，用 `selftest.mjs`、源码和已存数据完成一次离线验证，并指出当前工具的限制。

## 先看结论

- **Dashboard 是维修区和实验台上的工具，不是比赛时的控制或安全系统。** 官方 Competition Use 页明确说明，比赛期间不能使用 Dashboard，应用 Disable Dashboard 之类的方式防止误连。
- 生产飞轮把可调参数放在 `ShooterSubsystem` 的 `@Config` 类里；`gogogo` 用 `MultipleTelemetry` 把每一圈遥测同时送到 Driver Station 和 Dashboard。**没有这行初始化，Dashboard 就看不到该 OpMode 的遥测**。
- Dashboard 的 Graph 逐个解析每一行遥测的数字；如果一行写的是 `"目标 / 实际"` 这种复合字符串，它只会画出第一个数字。把目标、实际、误差、前馈、反馈、电压、`scale` 拆开，是能正确观察控制环的前提。
- 8000 端口 WebSocket、5 秒空闲断开、2 秒心跳、只认 `SAVE_CONFIG`、`UPDATE_CONFIG` 会抛空指针并断线——这些是队伍对 Slothboard 特定版本**逆向和实测**得到的结论，不是官方稳定 API；它们只适合调参，不应成为比赛程序的依赖。
- 12-16 的静态扫点证明了“在无球、约 12.6 V 下，kS/kV 候选值把 2800～4200 RPM 的稳态均值误差压到 −4.7～+5.8 RPM”；它**没有**证明动态喂球、高电压和位置表。不要把“静态已整定”说成“可以比赛发射了”。

## 新手术语

| 术语 | 本章里的意思 |
|---|---|
| OpMode | FTC 的一个可运行程序，由 Driver Station 选择、INIT、START。`gogogo` 是生产 TeleOp。 |
| Telemetry（遥测） | 程序每圈上报的数字或文字。Driver Station 自己有一份，Dashboard 需要程序显式转发。 |
| `@Config` | 一个 Java 注解。被它标记的类里，`public static`（非 `final`）字段会出现在 Dashboard 的 Configuration 面板，可运行时修改。 |
| 配置变量（config variable） | 上一条里的静态字段；在运行中的 OpMode 里可按圈读取。 |
| `MultipleTelemetry` | Dashboard 库提供的“多路遥测”：同一份 `addData` 同时送给 Driver Station 和 Dashboard。 |
| Graph | Dashboard 的曲线面板，把遥测的数值按时间画出来。它只认每行的数值，不认“目标/实际”这种复合字符串。 |
| WebSocket（WS） | 浏览器/Node 与机器人之间保持的长连接，文本 JSON 帧双向传输。本章讨论的实时通道在 8000 端口。 |
| 心跳（heartbeat） | 客户端定时发一条消息，告诉服务器“我还在”。本章工具每 2 秒发一次 `GET_ROBOT_STATUS`。 |
| RAM 级参数 | 参数只改在正在运行的 Java 进程内存里；机器人重启、重新部署 APK 后回到代码里的默认值。 |
| 静态扫点 | 固定一组增益，让飞轮稳定在一系列目标转速，记录每点的稳态均值，用来拟合前馈参数。 |
| 阶跃响应 | 让目标从低转速突然跳到高转速（或反过来），测量上升、超调、稳定时间等动态指标。 |
| 最小二乘拟合 | 用一条直线尽量“最小化误差平方和”地拟合数据点。本章用它求 `kS + kV·RPM` 的候选值。 |
| 数据落盘 | 把实验的原始或汇总数据写成文件（CSV / JSON），以便离线复算和追溯。 |

---

## 1. 为什么需要 Dashboard：从“看一眼”到“做实验”

Driver Station 的 Telemetry 是给操作手看的一两屏文字。它可以告诉你“现在大约 3400 RPM”，但很难回答：

- 目标 3400 时实际均值到底偏多少？
- 偏差来自前馈不够，还是 P 反馈没把误差压回来？
- 电压从 12.6 V 掉到 12.1 V 时，补偿系数有没有跟着变？
- 同一组参数重复两次，结果一样吗？

FTC Dashboard 提供网页上的 Telemetry 曲线、实时配置变量、场地图和安全范围内的 OpMode 控制。官方 Features 页把它概括为“Telemetry with plots and field graphics / Live configuration variables / Camera streaming / Limited op mode controls”。本项目的 8080 网页入口来自官方 Getting Started 的 Control Hub 地址：`http://192.168.43.1:8080/dash`。

但请先看官方的 Competition Use 页：**比赛期间不能使用 Dashboard**；官方建议用 Disable Dashboard 菜单或提供的 OpMode 来防止误连。维修区可以使用，但要注意和其他队伍共享无线带宽。这是本章最重要的一条边界：**调参工具不能带进正式比赛**。

### 1.1 谁在实时控制，谁在“想”

把系统按三层看，会更容易理解为什么工具在电脑上、控制还在机器人上：

| 层 | 位置 | 职责 |
|---|---|---|
| 决策层 | 电脑上的脚本/AI/人 | 设计实验、读写参数、分析数据、决定下一组参数 |
| 协议层 | Dashboard WebSocket（8000） | 传 JSON：配置树、遥测、状态、参数写入 |
| 实时控制层 | Robot Controller 上的 OpMode | 每圈读编码器、计算控制律、驱动电机、执行安全限幅 |

这不是“为了显得高级”而分层，而是物理约束：Wi-Fi 往返时延可能几十到几百毫秒，还随时可能断；控制周期是几十毫秒级。**PC 断线时，OpMode 仍必须自己保持可控输出**，不能把速度环搬到电脑上。PID 自动整定报告把这一点总结为“决策在 PC，硬实时在机器人”。读 [报告第 2.1 节](../docs/PID自动整定报告.md#L57-L67) 可以看到完整的分工论证。

因此，本章学习的是“怎么把机器人上的量取出来、把参数写进去、把实验记录下来”，而不是“用电脑远程开机器人”。Dashboard 也不是急停装置：连接断开只意味着电脑看不到，不意味着电机停了。

---

## 2. `@Config`：把参数从代码里“露出来”

### 2.1 官方要求与原因

FTC Dashboard 官方 Features 页对配置变量的要求非常明确：把字段声明为 `static`、不是 `final`，并给所在类加 `@Config`。官方示例：

```java
@Config
public class RobotConstants {
    public static int MAGIC_NUMBER = 32;
    // ...
}
```

Why：

- **`static`**：字段属于类，不属于某一个对象。Dashboard 服务端可以通过类名找到这个字段，客户端不需要拿 OpMode 的对象句柄。
- **非 `final`**：只有可写的字段才能被反射修改。
- **`@Config`**：告诉 Dashboard 扫描这个类。没有注解的类，即使有 `public static` 字段，也不会出现在配置面板。

官方还特别提醒了 Java 的“拷贝语义”：如果把静态字段在构造函数里复制到实例字段，之后 Dashboard 改静态字段，实例字段不会自动更新。官方给的反例是 `ServoArm` 构造函数把 `SERVO_POS_OFFSET` 拷进 `this.posOffset`，于是运行中修改不生效。解决方法是**每圈直接读取静态字段**，或者不要缓存副本。

### 2.2 我们的代码

生产飞轮把参数放在 `ShooterSubsystem` 这个类上，而不是 `gogogo` 的 OpMode 类上：

- [`ShooterSubsystem.java` 第 23 行](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/ShooterSubsystem.java#L23)：`@Config`
- [`ShooterSubsystem.java` 第 31～44 行](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/ShooterSubsystem.java#L31-L44)：全部可调字段
- [`ShooterSubsystem.java` 第 100～129 行](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/ShooterSubsystem.java#L100-L129)：每圈 `update()`

**精读片段 1：`@Config` 字段**（对应源码 L31–L44，共 14 行）

```java
    // ---- Dashboard-tunable (read every loop) ----
    public static double kS = 0.07495;             // tuned 2026-12-16 (duty @ V_REF)
    public static double kV = 1.6054e-4;           // tuned 2026-12-16 (duty/RPM @ V_REF)
    public static double kP = 1.0e-3;              // proportional feedback (duty/RPM @ V_REF)
    public static double V_REF = 12.1;             // voltage at which the gains above were defined
    public static boolean VOLTAGE_COMP = true;     // multiply all three gains by V_REF / V_bus
    public static double VOLTAGE_SCALE_MIN = 0.85;
    public static double VOLTAGE_SCALE_MAX = 1.15;
    public static double VOLTAGE_FILTER_ALPHA = 0.10;
    public static double RPM_FILTER_COEFF = 0.40;
    public static double RPM_READY_TOLERANCE = 100.0;
    // Test-only target override (default off). Turn on in Dashboard to sweep steady-state targets.
    public static boolean USE_DASH_TARGET = false;
    public static double DASH_TARGET_RPM = RPM_INIT;
```

这几行分别是什么：

| 字段 | 含义 | 为什么可调 |
|---|---|---|
| `kS` | 常值前馈（静摩擦/死区截距），单位是 duty（归一化功率） | 电压、磨损、球料都会改变它；需要扫点重标 |
| `kV` | 速度前馈，duty/RPM | 与反电动势有关；12-07 的对象模型给出初值 |
| `kP` | 比例反馈，duty/RPM | 动态恢复的主要旋钮；静态扫点**不调它** |
| `V_REF` | 增益定义时的参考电压 | 所有增益都是在这个电压下定义的 |
| `VOLTAGE_COMP` | 是否把三个增益一起乘 `V_REF / V_bus` | 做 A/B 对比时可以临时关掉，但要记得打开 |
| `VOLTAGE_SCALE_MIN/MAX` | 电压补偿系数的限幅 0.85～1.15 | 防止电压读数异常时输出被放大过头 |
| `VOLTAGE_FILTER_ALPHA` | 电压低通滤波系数 | 电压采样有噪声；默认 0.1 |
| `RPM_FILTER_COEFF` | 转速低通滤波系数 0.4 | 抑制编码器量化噪声，也带来相位滞后 |
| `RPM_READY_TOLERANCE` | “到速”判定带宽 100 RPM | 影响自动程序 `isReady()` 的判定 |
| `USE_DASH_TARGET` | 是否允许 Dashboard 的目标覆盖 `targetRPM` | **仅测试用，默认关闭** |
| `DASH_TARGET_RPM` | 测试目标转速 | 扫点时由脚本写入；单独改它不会生效，必须同时打开 `USE_DASH_TARGET` |

这里有一个非常容易犯的错误：**只改 `DASH_TARGET_RPM` 而不打开 `USE_DASH_TARGET`**。看 [第 100～103 行](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/ShooterSubsystem.java#L100-L103)：只有 `USE_DASH_TARGET` 为 `true` 时，`targetRPM` 才会被 `DASH_TARGET_RPM` 覆盖。否则，`targetRPM` 仍是实例字段里的 3425，或者被手柄 D-pad 改成的值。调试时发现“目标根本没变”，先检查这个开关。

另一个容易混淆的点：`targetRPM` **不是** `@Config` 字段，它是实例字段（`private double targetRPM = RPM_INIT`）。所以 Dashboard 直接改不到它；它只能由手柄的上下键、`USE_DASH_TARGET` 的覆盖逻辑或自动程序的 `setTargetRpm()` 改变。`static` 和“实例”这两个层次要分清。

### 2.3 “RAM 级”到底意味着什么

`@Config` 的修改是**在运行中的 Java 进程内存里**生效的，不会自动写回源码，也不会写进 APK。官方文档也说明保存后的 Dashboard 修改“instantly apply to the code fields”，而代码侧的修改只有显式刷新才会传播到客户端。

这带来两个结论：

1. **调试时的参数是临时的。** 机器人重启、RC 应用重启、重新部署 APK，都会回到代码里的默认值。
2. **最后的值必须写回代码并重新部署。** 12-16 的流程就是：先扫点、在 Dashboard 应用候选值、验证，再把最终值写回 `ShooterSubsystem.java` 默认值、编译、部署、回读确认。见 [12-16 日志第 63～70 行](../FtcRobotController/reports/log/2026-12-16.md#L63-L70) 和 [tuning.md 第 129～147 行](../FtcRobotController/reports/tuning.md#L129-L147)。

“SAVE_CONFIG”这个名字容易让人以为“保存到机器人永久存储”。不是的：它只是把值反射写进当前进程的静态字段。**别把“SAVE”当“持久化”**。

### 2.4 一个官方推荐、但我们还没做的小细节

官方文档建议在跨线程读写配置字段时给字段加 `volatile`，避免可见性问题（以及 Java 对 `long`/`double` 的“撕裂”讨论）。Dashboard 的服务端线程写字段，OpMode 线程读字段；`ShooterSubsystem` 的这些字段没有 `volatile`。这不影响当前这种“人在 Dashboard 上偶尔改一次、下一圈读取”的通常用法，但它是一个正式的并发细节。作为学习者，知道“官方建议”和“我们代码现状”的差距，比背住“它肯定没问题”更有价值。

### 2.5 新手常见写法

- 把字段写在 OpMode 类里但**从未在 `loop()` 里读它**，然后疑惑为什么改了不起作用。
- 字段写成 `final`，或没有 `@Config`。
- 在构造函数里把 `kS` 拷进 `this.kS`，之后 Dashboard 改静态字段，实例里还是旧值。
- 改 `DASH_TARGET_RPM` 却没打开 `USE_DASH_TARGET`。
- 以为 Dashboard 的修改会跟着 APK 一起走，下一次部署后忘了把值写回代码。
- 重命名了 `ShooterSubsystem` 类，却忘了改 `tuner` 脚本里的 `CLS = 'ShooterSubsystem'`；Dashboard 的类目名和配置树也会变。

---

## 3. 遥测：`MultipleTelemetry` 与 Graph 字段拆分

### 3.1 `MultipleTelemetry` 是一行“接线”

`gogogo.init()` 的第一件事就是：

```java
telemetry = new MultipleTelemetry(telemetry, FtcDashboard.getInstance().getTelemetry());
```

对应 [gogogo.java 第 50 行](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L50)。这是官方 Features 页给出的标准写法。`MultipleTelemetry` 把每次 `addData` 同时送给两份 Telemetry：原来的（Driver Station）和 Dashboard 的。没有这一行，`telemetry.addData` 只到 Driver Station，Dashboard 的 Telemetry/Graph 就看不到这个 OpMode 的数据。

本项目的现状是：

- `gogogo` 有这行，所以 12-16 可以在 Dashboard 上做飞轮扫点。
- `ShooterBasic`、`PENG`、`DashboardTest` 等旧测试程序也有这行（可以用 Dashboard 调试）。
- `AutoPath` 没有接入：它有自己的 DS 遥测（[`showTelemetry()` 第 266～282 行](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/AutoPath.java#L266-L282)），但没有 `MultipleTelemetry`，所以 Dashboard 看不到“稳2”的自动遥测。STATUS 明确记录了这一缺口（[STATUS 第 14 行](../FtcRobotController/reports/STATUS.md#L14)）。

这意味着：**想把自动路线也放到 Dashboard 上观察，第一步不是“改参数”，而是补遥测接线和字段设计**。自动程序的遥测目前只在 Driver Station 上，无法做本章这样的时间序列分析。

### 3.2 为什么每个量要单独一行

12-16 二次部署前，`gogogo` 用“目标/实际”这样的组合字符串显示飞轮数据。用户截图显示 Graph 里出现的是组合字段，而不是能分别勾选的线。团队检查 Dashboard 前端后发现：Graph 对每行做 `parseFloat`，所以 `"3425 / 3410"` 只会被解析成 3425（第一个数）。日志在 [2026-12-16.md 第 55～58 行](../FtcRobotController/reports/log/2026-12-16.md#L55-L58)。

于是 `gogogo` 把 Shooter 遥测拆成独立数值字段：

**精读片段 2：逐项上报的数值字段**（`gogogo.java` L148–L155，共 8 行）

```java
        // 每项单独一个数值，Dashboard 的 Graph 才能逐个勾选/画曲线。
        telemetry.addData("Shooter 目标RPM", bot.shooter.getTargetRpm());
        telemetry.addData("Shooter 实际RPM", bot.shooter.getFilteredRpm());
        telemetry.addData("Shooter 原始RPM", bot.shooter.getRawRpm());
        telemetry.addData("Shooter 误差RPM", bot.shooter.getErrorRpm());
        telemetry.addData("Shooter 功率", bot.shooter.getPower());
        telemetry.addData("Shooter 前馈", bot.shooter.getFeedForward());
        telemetry.addData("Shooter 反馈", bot.shooter.getFeedback());
```

同类的拆分还持续到 [第 156～163 行](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L156-L163)：电压、原始电压、补偿系数、有效 kS/kV/kP、到速状态和电压源。

这些字段不是“重复发送”，而是把控制环的不同层次分开：

| 字段 | 回答的问题 |
|---|---|
| `Shooter 目标RPM` | 我们要求多少转速？ |
| `Shooter 实际RPM` / `原始RPM` | 滤波器后的转速和编码器原始换算值；后者有约 42.86 RPM 的量化台阶 |
| `Shooter 误差RPM` | 目标减滤波转速；正=偏低，负=偏高 |
| `Shooter 功率` | 最终输出 `clamp(scale·(kS + kV·target + kP·error))` |
| `Shooter 前馈` / `反馈` | 功率中来自前馈和来自 P 的各是多少 |
| `Shooter 电压V` / `原始电压V` | 低通后的电压和原始电压 |
| `Shooter 补偿系数` | `scale = V_REF / V_bus`，被限幅在 0.85～1.15 |
| `Shooter 有效kS/kV/kP` | 乘以 `scale` 后实际用于计算的增益 |
| `Shooter 到速` | 文字“是/否”，由 `isReady()` 判定；不适合画线 |
| `Shooter 电压源` | 实际选中的电压传感器名；例如 `Expansion Hub 2` |

有了这些，你可以在“误差大”时进一步看“前馈是不是不够、反馈是不是不够、电压补偿是不是在动作”。只上报一个 `Shooter 功率`，就失去了定位原因的能力。

### 3.3 Dashboard 里的数字为什么是字符串

团队在 12-16 第一次写 `static-sweep.mjs` 时，按 `typeof d[k] === 'number'` 过滤遥测，结果 `n=0`。原因是 Dashboard 在 WebSocket 中把 telemetry 的值按字符串发（Graph 前端也用 `parseFloat`）。修正是用 `Number(d[k])` 转换（[static-sweep.mjs 第 104～108 行](../FtcRobotController/tools/tuner/static-sweep.mjs#L104-L108)）。这说明：

- 不要假设 JSON 里看到的是数字类型；`addData` 格式化后的字符串一样会到达客户端。
- 你的分析脚本要显式转换并检查 `Number.isFinite`，否则会得到空数据或 `NaN`。
- 截图里的“目标/实际”是字符串拼接，Graph 只取第一个数字；这是“遥测行设计”问题，不是控制问题。

### 3.4 单 Y 轴与字段选择

[shooter-tuning-guide.md 第 28～35 行](../FtcRobotController/reports/shooter-tuning-guide.md#L28-L35) 给了一个很实用的提醒：**Graph 只有一个 Y 轴**。RPM 是千级，功率/电压是 0～1 级，不要把它们放进同一张图，否则 RPM 线会把 0～1 的线压成一条直线。应该分面板，或者先看 Telemetry 的数字，再回 Graph 看趋势。同时先取消 Transit 电流、云台位置等无关字段，避免图线过多。

### 3.5 新手常见写法

- 忘记 `MultipleTelemetry`，然后在 Dashboard 里找“为什么没有数据”。
- 用 `"目标/实际"` 复合字符串，期望 Graph 画出两条线。
- 把布尔/文字字段（“到速”“电压源”）也勾进 Graph，然后奇怪为什么没有曲线。
- 把 RPM 和 0～1 的功率放在同一 Y 轴，比较“毛刺”大小。
- 把瞬时曲线上的一个尖峰当成稳态误差。原始转速有约 42.86 RPM 的量化台阶，静态误差应看多秒均值（[STATUS 第 82 行](../FtcRobotController/reports/STATUS.md#L82)）。

---

## 4. 8000 端口与握手：从浏览器到脚本

### 4.1 三个端口，三件事

| 端口 | 协议 | 用途 |
|---|---|---|
| **8080** | HTTP | Dashboard 网页（`/dash`）以及 RC 网页管理页等 |
| **8000** | WebSocket (JSON 文本帧) | 实时遥测、配置树、状态、参数写入 |
| **8081** | WebSocket | RC 网页升级 APK 的通道（`fast-deploy.mjs` 用） |

官方 Getting Started 给出的 Control Hub 网页地址是 `http://192.168.43.1:8080/dash`。网页里的实时数据走 8000，这件事在官方 Features 页没有展开；队伍 12-07 通过抓包/检查前端发现前端里写死了 `ws://<hostname>:8000`，于是“只转发 8080”时页面能打开但看不到 OpMode 和实时数据。记录见 [2026-12-07.md 第 119～124 行](../FtcRobotController/reports/log/2026-12-07.md#L119-L124)。

所以排错时先分清：

- 网页打不开：检查 8080 和机器人 Wi-Fi。
- 网页打开但没有实时数据/配置：检查 8000 是否有转发或直连。
- 三个端口都通仍然看不到某个 OpMode 的遥测：先检查那个 OpMode 有没有 `MultipleTelemetry`（如 `AutoPath` 就没有）。

### 4.2 直连还是 adb 转发

`tools/tuner/` 的脚本默认连接机器人 Wi-Fi 直连地址 `ws://192.168.43.1:8000`，而不是 `127.0.0.1`。原因是旧 adb 转发可能指向 `emulator-5554`（电脑上的安卓模拟器），连上去的不是机器人。README 对两种场景写得很清楚（[tools/tuner/README.md 第 13～50 行](../FtcRobotController/tools/tuner/README.md#L13-L50)）：

- **直连**：电脑 Wi-Fi 连机器人热点，打开 `http://192.168.43.1:8080/dash`，脚本默认连 `ws://192.168.43.1:8000`。
- **USB / adb 转发**：先运行 `tools\dashboard.ps1`，它会优先探测直连；直连不可达才从 `adb devices -l` 中选择非模拟器设备、清掉旧转发、建立 8080 与 8000 的转发。之后用 `--url=ws://127.0.0.1:8000` 明确指定本地地址。

`dashboard.ps1` 的这套“直连优先、adb 兜底”和“排除模拟器”的逻辑，可以在 [dashboard.ps1 第 3～18 行](../FtcRobotController/tools/dashboard.ps1#L3-L18) 看到说明。注意 README 还提醒：`dashboard-watchdog.ps1`、`restore-pid.ps1` 仍是旧的 `127.0.0.1` 逻辑，可能把本地转发又指向模拟器（[README 第 50 行](../FtcRobotController/tools/tuner/README.md#L50)）。连接异常时先跑 `adb forward --list` 确认 serial。

### 4.3 连接后的消息流

`dash.mjs` 顶部注释已经把 Slothboard 0.3.2+0.6.0 的协议要点列出来了（[第 14～18 行](../FtcRobotController/tools/tuner/dash.mjs#L14-L18)）：

1. 连接建立后，服务端主动推送 `RECEIVE_CONFIG`（配置树）和 `RECEIVE_CONFIG_BASELINE`。
2. 客户端发 `GET_ROBOT_STATUS`，服务端回 `RECEIVE_ROBOT_STATUS`（OpMode、运行状态、电池电压、警告/错误）。
3. 客户端发 `SAVE_CONFIG` 和 `configDiff` 来写参数。
4. 遥测以带 `telemetry` 数组的消息回来；`dash.mjs` 取其中第一条有 `data` 的包。

`_status.mjs` 就是这条流的最小“体检”：连接、取状态、取配置、列可见的 `@Config` 类，失败时非零退出并给出排查建议。`_status.mjs` 的代码在 [_status.mjs 第 122～197 行](../FtcRobotController/tools/tuner/_status.mjs#L122-L197)。

### 4.4 心跳：服务器 5 秒不说话就断开

服务器对客户端有 5 秒空闲超时；客户端必须每 2 秒发一条消息续命。`dash.mjs` 在连接成功后用 `setInterval` 每 2000 ms 发送 `GET_ROBOT_STATUS`（[dash.mjs 第 262～267 行](../FtcRobotController/tools/tuner/dash.mjs#L262-L267)）。这条消息同时完成了两个任务：

- 让服务器知道客户端还活着；
- 顺便取回最新的 OpMode 状态、电池电压、警告和错误。

**这是队伍对 Slothboard 的实测结论，不是所有 Dashboard 版本的通用保证。** 并且，心跳只维持连接，不会自动重连：当前 `dash.mjs` 的 `onclose` 只是清掉心跳、拒绝正在等待的请求（[第 275～282 行](../FtcRobotController/tools/tuner/dash.mjs#L275-L282)），脚本会报错结束。PID 报告第 4.4 节描述了“断线后退避、重连、重读配置、重跑当前测点”的完整策略（[报告第 197～199 行](../docs/PID自动整定报告.md#L197-L199)），但当前仓库可见的 `dash.mjs` 与 `archive/pid-autotune-scripts/` 脚本里没有这段自动重连实现。读报告时要把“设计目标”和“当前代码”分开；如果你希望脚本自动恢复，需要自己补上，并在连接断开时把正在采样的测点作废重跑。

### 4.5 写参数：`SAVE_CONFIG` 的树形载荷

**精读片段 3：`dash.mjs` 的写参数**（L435–L447，共 13 行）

```js
  /** 写一个或多个变量：set('ShooterBasic', {TARGET_RPM: 3500, kP: 3e-4}) */
  set(cls, values) {
    if (!this.ws || this.ws.readyState !== 1) throw new Error('not connected');
    const inner = {};
    for (const [k, v] of Object.entries(values)) {
      inner[k] = typeof v === 'boolean' ? { __type: 'boolean', __value: v } : { __type: 'double', __value: v };
    }
    const msg = {
      type: 'SAVE_CONFIG',
      configDiff: { __type: 'custom', __value: { [cls]: { __type: 'custom', __value: inner } } },
    };
    this.ws.send(JSON.stringify(msg));
  }
```

结构是：类名 → 字段名 → `{__type, __value}`。`__type` 必须和原字段类型一致；这个工具目前只负责 `boolean` 和 `double` 两种（生产飞轮的字段恰好只有这两种）。如果写成错误的类型，服务器可能不明确报错，写不生效；所以**写完要回读或用遥测确认**。`static-sweep.mjs` 用 `USE_DASH_TARGET` 回读和遥测目标值确认目标已切换（[第 112～115 行](../FtcRobotController/tools/tuner/static-sweep.mjs#L112-L115)），而不是发完就假设成功。

### 4.6 `UPDATE_CONFIG` 的坑

第一版客户端按 REST 直觉发了 `UPDATE_CONFIG`。服务器随即抛出空指针异常（`Message.getType()` on null）并主动断开连接。反编译 Dashboard 依赖后确认：服务端只接受 `SAVE_CONFIG`，不存在 `UPDATE_CONFIG`；而且服务端异常时不返回错误码，直接关闭连接。详见 [PID 报告第 189～191 行](../docs/PID自动整定报告.md#L189-L191) 与 [第 195 行](../docs/PID自动整定报告.md#L195)。

这件事的工程教训比“记住消息名”更重要：

- **协议不能靠猜，要读实现或抓包。** 直觉上“更新配置”应该叫 `UPDATE_CONFIG`，但实现只认 `SAVE_CONFIG`。
- **服务端可能用“关连接”表达失败。** 客户端不能只等超时，还要把连接关闭当成失败信号；否则会误以为命令成功。
- **一次失败不要掩盖。** 日志把这次失败留在了报告里，后来的人才知道为什么代码里没有 `UPDATE_CONFIG`。

再次强调：这些是**特定版本 Slothboard 的观察**。本项目实际依赖是 `com.acmerobotics.slothboard:dashboard:0.3.2+0.6.0`（[FtcRobotController/README.md](../FtcRobotController/README.md)）；因为 Pedro AutoTune 自带的 Sloth 与标准 Dashboard 冲突，12-07 才从官方 `dashboard:0.6.0` 换成 Slothboard（[2026-12-07 日志第 40～45 行](../FtcRobotController/reports/log/2026-12-07.md#L40-L45)）。官方 Dashboard 文档的可调参数与遥测 API 是公开的，但原始 WebSocket 消息格式不是官方稳定接口。升级 Dashboard/Slothboard 版本后，应该先重跑 `_status.mjs` 和离线自测，再重新确认协议。

### 4.7 谁可以同时在线

README 的已知坑里写着：同一时间只建议一个客户端在跑实验；浏览器页面开着不影响，但不要同时改参数（[README 第 120 行](../FtcRobotController/tools/tuner/README.md#L120)）。这是典型的“写后读不一致”来源：两个脚本/页面互相覆盖 `kS`、`DASH_TARGET_RPM`，你看到的数据就不可解释。实验前最好只开一个管理窗口。

### 4.8 新手常见写法

- 把 `http://192.168.43.1:8080/dash` 当 WebSocket 地址传给脚本；`dash.mjs` 会报错并提示用 `ws://`。
- 用 `127.0.0.1:8000` 但没有先建转发，或者转发指向模拟器。
- 以为 `SAVE_CONFIG` 会把参数保存进 APK/文件。
- 发完 `SAVE_CONFIG` 不确认，直接开始采样；目标没切成功，数据是错的。
- 比赛时还开着 Dashboard 网页或让脚本连接机器人。
- 在电脑上同时跑两个实验脚本，互相改目标。

---

## 5. PC 端实验工具：从静态标定到阶跃扫描

### 5.1 工具地图（以及一个容易混的“两套程序”）

`tools/tuner/` 不是一个单一程序，而是“通信库 + 检查脚本 + 实验脚本”：

| 文件 | 对象/入口 | 做什么 | 数据写到哪里 |
|---|---|---|---|
| `dash.mjs` | 任意 Dashboard | 连接、心跳、配置读写、遥测订阅、状态查询 | 不直接落盘 |
| `_status.mjs` | 任意 | 连接自检：地址、OpMode/状态、电池、警告/错误、可见 `@Config` 类 | 终端或 `--json` 输出 |
| `selftest.mjs` | 无机器人 | 用 mock Dashboard WebSocket、mock HTTP、fake adb 做离线测试 | 终端；临时目录 |
| `static-sweep.mjs` | **生产 `ShooterSubsystem`** | 静态目标扫描，拟合候选 `kS/kV` | `tools/tuner/data/static-sweep-*.json` |
| `map.mjs` | 旧 `ShooterBasic` | 5 个目标点稳态标定，拟合 `duty = a + RPM/K` | 只打印（旧脚本） |
| `step.mjs` | 旧 `ShooterBasic` | 3400↔3800 阶跃，算上升/超调/稳定/稳态误差 | 运行时目录 `_probe/steps/<tag>.csv` |
| `sweep2.mjs` | 旧 `ShooterBasic` | 按 `combos.json` 扫 kP/kD/α，按自定评分排名 | `_probe/steps/c_*.csv` |

**重要：`map.mjs`、`step.mjs`、`sweep2.mjs` 的 `CLS` 是 `ShooterBasic`，遥测键是旧程序的 `目标RPM`、`实际RPM` 等**（例如 [step.mjs 第 6 行](../FtcRobotController/tools/tuner/step.mjs#L6)）。它们不能直接用来调生产 `ShooterSubsystem`。生产当前用的是 `static-sweep.mjs`，连接的是 `ShooterSubsystem` 的字段（[第 36～42 行](../FtcRobotController/tools/tuner/static-sweep.mjs#L36-L42)）和 `Shooter ...` 遥测键。这正是“旧参数不能和新参数混用”的代码根源（[STATUS 第 83 行](../FtcRobotController/reports/STATUS.md#L83)）。如果你想用阶跃工具调生产飞轮，需要先把脚本的 `CLS`、遥测键和 `@Config` 写字段改成生产版本，并重新验证；不能只是把 `--kf` 改个值。

### 5.2 `static-sweep.mjs` 的流程

脚本在 [第 84～92 行](../FtcRobotController/tools/tuner/static-sweep.mjs#L84-L92) 先检查状态必须是 `gogogo / RUNNING`。这防止你在错误的 OpMode 上写参数/采数据。然后：

1. 读取当前增益作为记录（`base`），并记录 `USE_DASH_TARGET` 原来是否打开（第 95～98 行）。
2. 把 `USE_DASH_TARGET` 设为 `true`，把目标先设为 3425，等遥测真的显示新目标（第 112～116 行）。
3. 对每个目标：写入 `DASH_TARGET_RPM`，等遥测目标切换成功，**稳定 3 秒**，然后**采样 4 秒**（默认参数；[第 120～127 行](../FtcRobotController/tools/tuner/static-sweep.mjs#L120-L127)）。
4. 对每个窗口统计原始/滤波/误差/功率/电压/`scale` 的均值、标准差、最小、最大和样本数 `n`。
5. 用 `power/scale` 对原始 RPM 做最小二乘，打印候选 `kS`、`kV`、R² 和残差（[第 150～159 行](../FtcRobotController/tools/tuner/static-sweep.mjs#L150-L159)）。
6. 把配置、目标、窗口、电池电压、每点统计量和拟合结果写入 JSON（见下）。
7. 在 `finally` 中恢复目标覆盖。正常场景下它把目标设回 3425 并关闭 `USE_DASH_TARGET`（[第 172～185 行](../FtcRobotController/tools/tuner/static-sweep.mjs#L172-L185)）。

它**只打印候选值，不自动改增益**（文件头注释，[第 1～10 行](../FtcRobotController/tools/tuner/static-sweep.mjs#L1-L10)）。这是刻意的人工确认点：扫点数据只负责提出候选，改增益和最终验证由人完成，避免脚本在噪声上“自动优化”出一个危险参数。

### 5.3 数据落盘

**精读片段 4：写入 JSON**（`static-sweep.mjs` L162–L170，共 9 行）

```js
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const outDir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data');
  fs.mkdirSync(outDir, { recursive: true });
  const outFile = path.join(outDir, `static-sweep-${stamp}.json`);
  fs.writeFileSync(outFile, JSON.stringify({
    timestamp: new Date().toISOString(), base, targets: opts.targets,
    settleMs: opts.settleMs, sampleMs: opts.sampleMs, results, fit,
    batteryVoltage: status.batteryVoltage,
  }, null, 2));
  console.log('已保存: ' + outFile);
```

落盘内容包含：时间戳、扫描开始时的 `base` 增益、目标列表、稳定/采样窗口、每点的统计量、拟合结果、电池电压。这比“截一张图发群里”强得多——但是要注意它的粒度：

- 存的是**每点统计量**，不是每一帧原始遥测。`results` 里没有逐帧的 `frames`；因此你可以复算均值和回归，但不能重画瞬时响应。
- 没有记录 APK 哈希/源码提交号。单次对比时影响不大，但要长期追溯“这组数据到底对应哪一版代码”，应补充版本字段。
- 文件名用 UTC 的 ISO 时间戳（`...Z`），日志里可能是本机时间；核对时看文件内容里的 `timestamp`，不要只凭文件名和日志时间猜对应关系。
- 数据文件在 `tools/tuner/data/`，例如 [11:32:24 的 sweep](../FtcRobotController/tools/tuner/data/static-sweep-2026-12-16T11-32-24-906Z.json)、[11:33:24 的 sweep](../FtcRobotController/tools/tuner/data/static-sweep-2026-12-16T11-33-24-827Z.json)、[11:34:35 的 sweep](../FtcRobotController/tools/tuner/data/static-sweep-2026-12-16T11-34-35-105Z.json)。

顺便对一下 README：[第 95 行](../FtcRobotController/tools/tuner/README.md#L95) 说“CSV 存在 `_probe/steps/`”，这适用于 `step.mjs`/`sweep2.mjs`；`static-sweep.mjs` 写的是 `data/*.json`。README 的文件表（[第 70～75 行](../FtcRobotController/tools/tuner/README.md#L70-L75)）也还没把 `static-sweep.mjs` 列进去。文档滞后于代码，是真实项目里很常见的事——读工具时以脚本为准，并可以把这句话记在笔记里。

### 5.4 三次扫点说明了什么

12-16 一共留下三次扫点，每次 6 个目标，`settle=3000 ms`、`sample=4000 ms`；每个目标在 4 秒窗口里只有大约 **37～38 个有效遥测样本**（约 9～10 Hz），不是控制循环的 50 ms 节拍。静态误差看的是这些样本的均值。

| 扫描（UTC 文件时间） | 扫描开始时的 `kS` / `kV` | 拟合候选 `kS` / `kV` | R² | 滤波均值误差范围 |
|---|---|---|---|---|
| 11:32:24 | 0.0454 / 1.635e-4 | 0.08896 / 1.5669e-4 | 0.9961 | +10.5～+24.1 RPM |
| 11:33:24 | 0.0454 / 1.635e-4 | 0.06094 / 1.6438e-4 | 0.9978 | +12.1～+21.5 RPM |
| 11:34:35 | 0.07495 / 1.6054e-4 | 0.06561 / 1.6310e-4 | 0.9977 | −4.7～+5.8 RPM |

怎样读这张表：

- 前两次是“用初始 `kS/kV` 扫，回归只给候选”。两次拟合的截距 `kS` 在 0.061～0.089 之间摆动，但 R² 都超过 0.996。**R² 高只说明点近直线，不说明截距估得准。** 转速点只覆盖 2800～4200，原始测速又有约 42.86 RPM 的量化，截距本来就不容易估。
- 12-16 日志说两次拟合合并得到 `kS≈0.07495`、`kV≈1.6054e-4`（[日志第 66 行](../FtcRobotController/reports/log/2026-12-16.md#L66)）；这两个值与上表两个拟合值的算术平均一致到报告位数，可以互相校验。
- 把候选值应用到 Dashboard 后，第三次扫点的**闭环误差**变成 −4.7～+5.8 RPM（[tuning.md 第 134～142 行](../FtcRobotController/reports/tuning.md#L134-L142)）。这才是“验证”；第三次扫点自己再回归得到的 `kS≈0.0656` 并没有被用来回写代码，因为控制环还在工作，闭环数据里的 `power` 已经包含 `kP·error`，直接把整段做前馈回归会混入反馈项。
- 最终 3425 RPM 实测：目标 3425、滤波均值 3426.1、误差 −1.15 RPM（[tuning.md 第 132 行](../FtcRobotController/reports/tuning.md#L132)）。

所以正确的说法是：“静态扫点给出了 kS/kV 的候选值，闭环验证表明在这组无球静态条件下误差很小”；不是“回归自动算出了最优参数”。代码里仍然使用 `kP=1.0e-3`，静态整定没有重新调 kP（[tuning.md 第 132 行](../FtcRobotController/reports/tuning.md#L132)）。

### 5.5 阶跃与参数扫描

旧 `ShooterBasic` 的 12-07 工作流可以提供“动态实验长什么样”的教材：

- `step.mjs`：应用参数 → 稳速 → 上台阶 → 下台阶，按 10%→90% 上升、峰值超调、±40 RPM 稳定带等定义计算指标，写逐帧 CSV（[step.mjs 第 51～87 行](../FtcRobotController/tools/tuner/step.mjs#L51-L87)）。
- `sweep2.mjs`：读 `combos.json`，对每个 `kP/kD/α` 组合做阶跃，按超调权重高、稳定时间次之的自定义评分排序（[sweep2.mjs 第 54～64 行](../FtcRobotController/tools/tuner/sweep2.mjs#L54-L64)）。当前 `tools/tuner/` 没有随附 `combos.json`；历史版本在 [`archive/pid-autotune-scripts/combos.json`](../archive/pid-autotune-scripts/combos.json)，要跑需用 `--combos=` 显式指定。 
- PID 报告的结果：kP 从 2e-4 到 1.2e-3 的阶跃扫描中，同一参数重复测量超调在 3.4%～31% 波动，最终只能得出“5e-4～1.2e-3 可用、2e-4 太慢、kD 无明显改善”，不能精确排序（[报告第 239～253 行](../docs/PID自动整定报告.md#L239-L253)）。这不是控制理论的失败，而是**实验设计受外部加载影响**的典型例子。
- 报告也明确记录了无效组：kP=5e-4 的喂球组“全程没有检测到任何冲击”，因此没有抗扰数据，不能用来比较（[报告第 255～257 行](../docs/PID自动整定报告.md#L255-L257)）。这些无效数据保留在 [tuning.md 第 78～99 行](../FtcRobotController/reports/tuning.md#L78-L99)。

生产飞轮的下一阶段还没做动态 kP、高电压和位置表。调参指南明确建议：动态先看稳态 kS/kV，再在 3425/3375 RPM 喂球看掉速与恢复，每次改一个量，并且不要用 kP 去填前馈的坑（[shooter-tuning-guide.md 第 40～83 行](../FtcRobotController/reports/shooter-tuning-guide.md#L40-L83)）。这些计划记录在 [shooter-plan.md](../FtcRobotController/reports/shooter-plan.md) 的阶段 3、4。

### 5.6 当前工具的几个真实限制

这一节是给“想拿它做工程”的读者的。代码已经能做到可复现实验，但工具本身仍有小缺口：

1. **失败退出码**：`static-sweep.mjs` 的 `catch` 打印“失败”，`finally` 里却无条件 `process.exit(0)`（[第 172～185 行](../FtcRobotController/tools/tuner/static-sweep.mjs#L172-L185)）。如果把它放进自己的自动化流程，错误可能被当成成功。改进：记录 `failed` 标志，失败时 `exit(1)`。这是“工具代码也要有测试”的例子。
2. **恢复目标不完整**：脚本记录了 `targetBefore`（[第 97 行](../FtcRobotController/tools/tuner/static-sweep.mjs#L97)）却没使用，恢复时固定写 3425（[第 177 行](../FtcRobotController/tools/tuner/static-sweep.mjs#L177)）。在默认场景（覆盖原本关闭、目标 3425）没问题；如果事先已经打开 `USE_DASH_TARGET` 或目标不是 3425，它会把状态改掉。改进：按 `targetBefore` 和 `overrideWasOn` 恢复。
3. **无自动重连**：如第 4.4 节所述，当前 `dash.mjs` 不会自动重连。
4. **旧脚本对象不同**：`map/step/sweep2` 仍然只认 `ShooterBasic`。这在调参时是最大的“操作风险”：用错脚本不会立刻报错，只会写到一个不存在的/旧的配置类，或读不到遥测键。

这些问题不影响 12-16 的静态结论（因为当时按默认场景运行、数据已人工核对），但它们提醒你：**“有脚本”不等于“脚本永远可靠”**；读源码、看退出码、检查数据形状，是使用自动工具的一部分。

---

## 6. 这套程序厉害在哪

不用空话，下面每一点都能在代码或数据里找到证据：

1. **把控制环的每个中间量都做成了可观测的契约。** `ShooterSubsystem` 不止暴露“功率”，还暴露目标、滤波/原始转速、误差、前馈、反馈、电压、原始电压、`scale`、有效增益和电压源（[getter 第 157～179 行](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/ShooterSubsystem.java#L157-L179)）；`gogogo` 把每个量单独一行发给 Dashboard（[第 148～163 行](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/TeleOp/gogogo.java#L148-L163)）。这不是“遥测多”，而是当误差出现时能把原因拆到前馈、反馈、电压中的某一个。
2. **参数改动有明确的“临时—验证—固化”流程。** Dashboard 只改内存 → 扫点/验证 → 写回代码默认值 → 编译部署 → 回读确认。代码、`tuning.md` 和 `log/2026-12-16.md` 里都能对上这个顺序。最终 `kS=0.07495`、`kV=1.6054e-4` 不是靠手感，而是由三份扫点 JSON 和一轮验证支撑的。
3. **实验脚本自带边界条件。** `static-sweep.mjs` 先检查 `gogogo / RUNNING`，再记录起始增益，扫完恢复覆盖，而且只给候选、不自动写增益（[第 84～98 行](../FtcRobotController/tools/tuner/static-sweep.mjs#L84-L98)、[第 1～10 行](../FtcRobotController/tools/tuner/static-sweep.mjs#L1-L10)）。这比“在 Dashboard 里一边看一边点”更容易复现，也降低了误改生产参数的风险。
4. **测试可以脱离机器人。** `selftest.mjs` 用 mock Dashboard WebSocket 验证配置树、状态、`SAVE_CONFIG` 和 2 秒心跳；用 mock HTTP 和 fake adb 验证 `dashboard.ps1` 的直连/回退/报错路径（[文件头 1～10 行](../FtcRobotController/tools/tuner/selftest.mjs#L1-L10)、[mock 服务端 192～289 行](../FtcRobotController/tools/tuner/selftest.mjs#L192-L289)）。这意味着即使机器人不在现场，连接与协议逻辑也能回归测试。
5. **失败和限制被保留下来。** 无效的喂球组、阶跃数据的离散、`static-sweep` 只覆盖静态无球、动态 kP 未做，都明确写在报告和 `tuning.md` 里。这份“未验证清单”和有效数据一样是工程资产。

---

## 7. 动手练习

以下尽量都设计成**不需要机器人**；上机练习会标注。

### 练习 1（无机器人）：用遥测数据复核控制律

打开 [tuning.md 第 134～142 行](../FtcRobotController/reports/tuning.md#L134-L142) 的最终验证表。已知代码默认值：

```text
kS = 0.07495, kV = 1.6054e-4, kP = 1.0e-3, V_REF = 12.1
power = clamp(scale * (kS + kV * target + kP * error), -0.1, 1.0)
scale = V_REF / V_bus（被限幅在 0.85～1.15）
```

请用表中 2800 RPM 和 4200 RPM 两行计算：

- `scale = 0.9555`，目标 2800、误差 −1.4 时，前馈/反馈/总功率分别是多少？
- `scale = 0.9602`，目标 4200、误差 −2.3 时，前馈/反馈/总功率分别是多少？
- 计算值与表中 `功率均值` 是否一致？

> 参考答案：2800 RPM 时，前馈 `0.9555×(0.07495+0.00016054×2800)=0.5011`，反馈 `0.9555×0.001×(−1.4)=−0.00134`，总功率 `0.4998`；4200 RPM 时，前馈 `0.9602×(0.07495+0.00016054×4200)=0.7194`，反馈 `0.9602×0.001×(−2.3)=−0.00221`，总功率 `0.7172`。这能说明代码、调参表和遥测是自洽的。注意：前馈用 `target`，反馈用 `error = target − filtered`；`raw` 不参与控制律。

### 练习 2（无机器人）：把 Dashboard 协议画成时序图

读 [dash.mjs 第 14～18 行](../FtcRobotController/tools/tuner/dash.mjs#L14-L18) 和第 4.3～4.6 节，画出“连接 → 收到配置 → 发心跳 → 取状态 → 写参数 → 收遥测 → 断线”的时序。标出：

- 哪条消息是服务端主动推的？
- 心跳用的是什么消息类型？
- 如果 5 秒没有任何客户端消息，会发生什么？
- 为什么不能发 `UPDATE_CONFIG`？
- 写参数后为什么不能只相信“发送成功”？

### 练习 3（无机器人）：跑离线测试，读 mock 实现

在普通 PowerShell 中进入 `FtcRobotController/tools/tuner`，先运行：

```powershell
node --check dash.mjs
node --check _status.mjs
node _status.mjs --url=ws://127.0.0.1:9 --timeout=800
node selftest.mjs
```

- 为什么 `_status.mjs` 连一个不存在的端口要返回非零退出码？看它打印的排查建议（[_status.mjs 第 89～99 行](../FtcRobotController/tools/tuner/_status.mjs#L89-L99)）。
- 读 `selftest.mjs` 的 `createMockDashboard`（第 192～289 行），解释它为什么能在没有机器人时验证 `@Config`、`GET_ROBOT_STATUS`、`SAVE_CONFIG` 和心跳。
- 如果 `selftest` 报 `spawn EPERM`，这是运行环境禁止 Node 创建子进程，不是脚本断言失败；换一个普通终端重跑。自检里的 PowerShell 测试只在 Windows 上运行，其他平台会跳过（[selftest.mjs 第 582～584 行](../FtcRobotController/tools/tuner/selftest.mjs#L582-L584)）。
- 用 `node selftest.mjs` 的汇总结果判断：它是“离线可测”，不是“机器人行为已验证”。

### 练习 4（无机器人）：找工具的边界

读 `static-sweep.mjs`，回答：

1. 它凭什么保证当前是 `gogogo` 在运行？
2. 如果只改 `DASH_TARGET_RPM` 而 `USE_DASH_TARGET=false`，会发生什么？
3. 它记录了什么元数据？缺少什么，导致你无法完全复现？
4. 找出两个“工程上可以改进”的地方（提示：退出码、恢复目标）。你打算怎么改，改完用什么测试证明没破坏原流程？

### 练习 5（可选，有机器人）：做一次不改变代码的只读检查

把机器人开机、连上 Wi-Fi，打开 `gogogo` 的 INIT 或 RUNNING，运行：

```powershell
node _status.mjs
```

记录：目标地址、OpMode/状态、电池电压、警告/错误、可见的 `@Config` 类和 `ShooterSubsystem` 的字段数。不要在正式比赛或没有安全防护的情况下做这个练习；Dashboard 不能用于比赛。

---

## 8. 本章验收/自测

1. 用自己的话解释：为什么 `@Config` 字段必须是 `static` 且非 `final`？如果把 `kS` 在构造函数里复制给实例字段，Dashboard 修改会怎样？
2. 队友说“Graph 里只看到目标线，看不到实际线”。请从 `gogogo` 的遥测代码和 Dashboard 的解析方式出发，给出至少两种可能原因和修改方案。
3. 写出连接后的关键消息：`RECEIVE_CONFIG`、`GET_ROBOT_STATUS`、`GET_ROBOT_STATUS`（心跳）、`SAVE_CONFIG`、遥测帧。说明 5 秒断连和 2 秒心跳的关系。
4. 为什么 `UPDATE_CONFIG` 是错的？如果服务器不返回错误码，客户端怎样判断写入失败？请说出至少一种确认手段。
5. 12-16 的静态扫点覆盖了哪些条件、没覆盖哪些条件？请引用 `tuning.md` 或 `STATUS.md` 的具体文字，并说明你会不会据此让机器人上场连发。

---

## 9. 延伸阅读

### 仓库内

- [第 5 章 飞轮速度环](05-飞轮速度环-从模型辨识到kS-kV与电压补偿.md)：`kS/kV`、电压补偿和编码器量化的完整控制理论。
- [第 8 章 工程化](08-工程化-验证日志Git与比赛准备.md)：这些数据如何进入状态看板、日志和版本管理。
- [第 10 章 已知不足、风险与下一步](10-已知不足风险与下一步.md)：动态/高电压/自动等未验证项的完整清单。
- [tools/tuner/README.md](../FtcRobotController/tools/tuner/README.md)：网络前提、命令、已知坑。
- [PID 自动整定报告](../docs/PID自动整定报告.md)：对象是 12-07 的 `ShooterBasic`，但方法、协议逆向和实验设计值得读；注意 [第 6 章的限制](../docs/PID自动整定报告.md#L265-L281)。
- [2026-12-16 日志](../FtcRobotController/reports/log/2026-12-16.md)：从读旧会话、改控制律、扫点到回写部署的完整时间线。
- [tuning.md 的生产 ShooterSubsystem 一节](../FtcRobotController/reports/tuning.md#L106-L147) 和 [shooter-tuning-guide.md](../FtcRobotController/reports/shooter-tuning-guide.md)。
- [archive/pid-autotune-data](../archive/pid-autotune-data) 与 [archive/pid-autotune-scripts](../archive/pid-autotune-scripts)：12-07 的原始 CSV 和脚本（历史证据）。
- [DashboardTest.java](../FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/DashboardTest.java)：不接硬件的最小 Dashboard 示例，展示 `@Config`、`MultipleTelemetry` 和 Field View。

### 外部资料

- [FTC Dashboard Features](https://acmerobotics.github.io/ftc-dashboard/features.html)：Telemetry、配置变量、`MultipleTelemetry`、`@Config` 与线程可见性说明。
- [FTC Dashboard Getting Started](https://acmerobotics.github.io/ftc-dashboard/gettingstarted.html)：Control Hub 的 `192.168.43.1:8080/dash`、依赖安装。
- [FTC Dashboard Competition Use](https://acmerobotics.github.io/ftc-dashboard/competition.html)：比赛期间禁止使用 Dashboard、维修区使用注意事项。该页引用的规则条款来自较早赛季，正式比赛前请以当季官方手册为准。
- [FTC Dashboard GitHub](https://github.com/acmerobotics/ftc-dashboard)：实现与示例源码。

> 下一章：[第 8 章 工程化：验证、日志、Git 与比赛准备](08-工程化-验证日志Git与比赛准备.md)。上一章：[第 6 章 自动阶段](06-自动阶段-从AutoCreep到稳2与Pedro3.md)。
