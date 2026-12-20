# 项目现状看板

> 只记录**当前**状态；历史过程在 `log/`，调参数据在 `tuning.md`。
> 最后更新：**2026-12-17**（新增 Visualizer 9 段纯路径测试 `PathTestAuto`，已编译并**安装到机器人**、重启 Robot Controller；**未启动、未上机**）。
> 本次新增：`TeamCode/.../PathTestAuto.java`（源：`Downloads\my_path.pp.json`，只有路径、无机构动作）、`reports/log/2026-12-17.md`。

## 一眼看懂

| 项目 | 状态 | 说明 |
|---|---|---|
| 开发环境（项目、Slothboard 0.3.2+0.6.0） | ✅ 完成 | 项目在 `FtcRobotController/`，能编译通过（12-07 验证） |
| Android Studio | ✅ 已安装 | 2026.2.2.8 |
| **Pedro Pathing 3 + 自动** | ⚠️ 已合并、未验证 | `pedro/Constants.create()` 已是真实 Pinpoint/Mecanum/Foresight 参数；`AutoPath`（稳2，7 段 4 发）、`AutoCreep`（蠕动）已在代码里；新增 `PathTestAuto`（Visualizer 9 段纯路径，无机构动作，Ivy 1.1.1）已编译通过；**都没有 12-15 之后的上机数据**，自动路线尚未验证 |
| **FTC Dashboard** | ✅ 已接生产飞轮 | Slothboard 0.3.2+0.6.0；8080/dash、WS 8000 已验证。12-16 起生产 `ShooterSubsystem` 有 `@Config`，`gogogo` 已用 `MultipleTelemetry`；飞轮遥测逐项单独发送（`Shooter 目标RPM`/`Shooter 实际RPM`/`Shooter 误差RPM`/`Shooter 功率`/`Shooter 电压V`/`Shooter 补偿系数` 等），可供 Graph 勾选。`AutoPath` 仍未接 Dashboard 遥测 |
| **快速部署** `tools/fast-deploy.ps1` | ⚠️ 已由子代理改写，待在线验证 | 12-15 原版走 RC 网页通道，但会备份本地新 APK，`-Rollback` 不真实。12-16 子代理改为优先 adb 拉取机器人当前 APK，取不到则降级到 `last-deployed.apk` 并要求确认；**尚未在机器人上验证**。12-16 实际部署使用的是原 `fast-deploy.mjs` + 手工备份 `TeamCode-20261215-041533-pre-ks-kv.apk` |
| **手机 Driver Station** | ✅ 已安装 | 12-16 装在 PLW110（Android 16）；FTC Driver Station v12.0，包名 `com.qualcomm.ftcdriverstation`；可用来启动 `gogogo` 看遥测 |
| **机器人上当前的程序** | ✅ **2026-12-17 01:36 版** | 无线 adb 安装（已取 Global\FTC-Robot-Deploy 锁）；APK md5 `802441ee…`，含 `PathTestAuto`（DS 名“路径测试”）与 Ivy 1.1.1；安装后已重启 RC。**未启动、未上机**；其余程序（gogogo、AutoPath 等）仍在同一 APK 内 |
| 飞轮（旧 `ShooterBasic`） | ✅ 实测标定（12-07） | 12.1 V：`kF=1.77e-4, kP=1.0e-3, kD=0, α=0.4`；稳态 ±11 RPM；喂球平均掉 105 RPM（3.0%）、恢复约 300 ms。**只适用于 ShooterBasic** |
| 飞轮（生产 `ShooterSubsystem`） | ✅ **静态整定完成（无球）** | `power = clamp(scale·(kS + kV·target + kP·error))`，`scale = V_REF/V_bus`；`kS=0.07495`、`kV=1.6054e-4`、`kP=1.0e-3`、`V_REF=12.1`、`VOLTAGE_COMP=true`、`α=0.4`。2800–4200 RPM 静态滤波均值误差 −4.7 ~ +5.8 RPM；3425 RPM 实测 −1.15 RPM。**动态喂球与高电压未验证** |
| **Shooter kS/kV + 电压 + 位置** | 🟢 **阶段 1 + 静态整定完成；动态/电压/位置待做** | 数据见 [tuning.md](tuning.md)；下一步喂球调 kP、换高电压复测、位置表。任务清单见 [shooter-plan.md](shooter-plan.md) |
| 云台/自瞄 | ⚠️ 部分完成 | 双舵机 `t1/t2` + 电位器 `gimbalPot`（Analog 0）；`实际位置=(3.119−V)/2.944`；360° 回旋期间禁发射 + LED 红；目标点仍是 `(84,58)/(84,96)`，用 robotY<72 切换，**没有相机** |
| 吸球/供球 | ⚠️ 代码已合并、未验证 | `IntakeSubsystem` 堵转保护、球满停 transit；**生产发射时序丢了旧 PENG 的“先开挡板→0.1 s→送球”** |
| 底盘 | ⚠️ 代码已合并、未验证 | `DriveSubsystem`（麦轮 + IMU 场地系）、Pinpoint 不重置位姿；`AutoCreep` 尚未跑 |
| 视觉 | ⬜ 未开始 | 全项目无 AprilTag / Vision 代码 |
| Git | ⚠️ 全部未提交 | 分支仍是 `master`，最新提交是官方模板 `e14c2ae`；`TeamCode/` 和 `reports/`、`tools/` 有大量未提交文件 |

## 机器人硬件配置（当前生效：`20106biobuzz`）

> `/sdcard/FIRST/20106biobuzz.xml`；仓库副本 [robot-config/20106-biobuzz-DS-config.xml](../../robot-config/20106-biobuzz-DS-config.xml)。
> 机器人 Wi-Fi：`20106-RC`。旧 `20106decode.xml` 仍在但**不生效**。
> **Expansion Hub 2 已连接**（module 2），飞轮在它上面。

| Hub | 名称 | 端口 | 实物 |
|---|---|---|---|
| **Control Hub**（module 173） | `lf` `lb` `rf` `rb` | 0–3 | 底盘（`rf` 是 REV 20HD Hex） |
| | `s0`–`s5` | 0–5 | 舵机（`led` 在 S5） |
| | `imu` / `od` | — | IMU / Pinpoint 里程计 |
| | `gimbalPot` | **Analog 0** | 云台电位器反馈（12-15 加入配置） |
| **Expansion Hub 2**（module 2） | `shooter1` `shooter2` | 0 / 1 | ✅ 飞轮（goBILDA 5202） |
| | `transit` | 2 | 传动轮 |
| | `intake` | 3 | 吸球 |
| | `blocker`（舵机） | 0 | 挡球 |
| **Servo Hub 3**（module 3） | `c1` `c2` `t1` `t2` | 0–3 | 舵机 |

> ⚠️ **`shooter2` 的编码器没接**（位置/速度恒 0），速度环只用 `shooter1` 的编码器。
> ⚠️ **方向**：两个飞轮电机必须反相驱动；代码里 `shooter1` 用 `-power`、`shooter2` 用 `+power`，**不要乱改**。
> ⚠️ 如果在 Driver Station 里重新保存配置，确认 `<AnalogInput name="gimbalPot" port="0"/>` 和 `led` 还在；丢了 `gimbalPot` 程序会退化成无反馈模式，回旋保护不再可靠。

## 代码里的 OpMode

| 名称（DS 上显示） | 文件 | 说明 |
|---|---|---|
| `gogogo` | `TeleOp/gogogo.java` | 当前比赛主 TeleOp：底盘 + 飞轮 + 球路 + 云台自瞄 + 铲子 + LED |
| `稳2` | `AutoPath.java` | 7 段路径、4 发；固定角度/固定 RPM；尚未上机验证 |
| `蠕动` | `AutoCreep.java` | 单直线短路径，验证 Pinpoint/Pedro 用 |
| `模拟输入测试` | `AnalogPotTest.java` | 读取 `gimbalPot` 的临时 OpMode |
| `Dashboard Test` | `DashboardTest.java` | Dashboard 测试，不用硬件 |
| `Shooter Basic` | `ShooterBasic.java` | **旧调参程序**；12-07 的 kF/kP 数据来自它 |
| `PENG` | `PENG.java` | 12-11 的旧比赛程序（含 0.1 s 挡板延时、Dashboard 参数）；保留参考 |
| `真蓝` / `飞轮测试` / `00电机3000RPM闭环` | `TeleOp/*.java` | 队伍旧代码，保留参考 |
| `舵机位置测试` | `ServoPositionTest.java` | 舵机测试 |

## 当前准确动作顺序

1. 🟡 基线确认：车上版本、`ShooterSubsystem` @Config、Dashboard 连接、电压源（读到 `Expansion Hub Voltage Sensor`）、`TICKS_PER_REV` 与目标 CELL 中，**TICKS_PER_REV、目标 CELL 仍未验证**。
2. ✅ 生产 `ShooterSubsystem` 的 kS/kV + 电压补偿 + `@Config`，以及 `gogogo` 的 Dashboard 遥测，已部署（12-16 03:22）。
3. 🟢 用 `gogogo` 完成 **静态（无球）kS/kV 整定**：kS=0.07495、kV=1.6054e-4；2800–4200 RPM 误差 −4.7~+5.8 RPM，3425 实测 −1.15 RPM。**动态阶跃/喂球**还没调。
4. ⬜ 高电压/低电压对比，验证电压补偿（阶段 3）；当前电池约 12.6 V，不是高电压状态。
5. ⬜ 场地位置标定表，先做 AutoPath 4 个位置（阶段 4）。
6. ⬜ 跑 `蠕动` → `稳2`，补日志、提交 Git（阶段 5）。

## 下一步（按顺序）

1. 静态已经到位；下一步在 3425/3375 RPM 喂球，测掉速与恢复，再决定是否调高 `kP`（动态 kP 不要动着静态 kS/kV）。
2. 换满电高电压（13V+）电池复测静态误差，验证 `V_REF/V_bus` 补偿；当前是 12.6 V 左右。
3. 阶段 4 做位置表，再跑 `蠕动` → `稳2`。
4. 之后再做视觉/移动自瞄；当前没有相机，HIVE 翻转后的目标选择仍是假设。

## 已知问题 / 注意事项

- 新 `ShooterSubsystem` 的默认 kS/kV 已是 12-16 静态整定值；动态、高电压、位置还没有定。Dashboard 里的修改仍是 RAM 级，重启后回到代码默认值。
- 飞轮原始测速有约 42.86 RPM 的量化台阶（50 ms 窗口）；瞬时曲线会抖，静态误差看 4 s 均值。`USE_DASH_TARGET` / `DASH_TARGET_RPM` 是测试用的目标覆盖，默认 `false`，扫点工具会临时使用。
- `ShooterBasic`/`PENG` 的旧参数仍保留；它们不与生产 `ShooterSubsystem` 参数互通，不要看着旧的 Dashboard 类目去调生产飞轮。
- `AutoPath` 仍未接 Dashboard 遥测；4 发全是写死角度/RPM/供球功率，没有位置表；`AutoPath.fire()` 目前**没有检查** `gimbal.isWrapRotating()`，有风险。
- 生产 `IntakeSubsystem` 发射时挡板与供球同时动作，与旧 PENG 的 0.1 s 时序不一致；这会影响连发一致性。
- 电压源：启动后遥测读到 `Expansion Hub Voltage Sensor`（已经确认能用）；如果以后配置变化导致名字变化，再检查。
- `fast-deploy.ps1` 已被子代理改写为“优先 adb 备份，取不到就降级”，但还没在线验证；12-16 这次部署用的是原 `fast-deploy.mjs`，并手工备份了 `TeamCode-20261215-041533-pre-ks-kv.apk` 和源码。
- 没有相机；`GimbalSubsystem` 用 robotY 半场切 LOW/HIGH，不等于 HIVE 当前可打 CELL。
- 电脑连机器人 Wi-Fi 时外网会断；`fast-deploy` 需要 `192.168.43.1:8080` 可达。
- 本机 SDK 没装 NDK；当前没有 C++ 源码，不影响编译。
- 机器人配置中的 `gimbalPot` 是 12-15 直接改的；DS 重新保存配置时需确认保留。

## 相关文件

- 任务清单：[shooter-plan.md](shooter-plan.md)
- kS/kV/kP 测试调参指南：[shooter-tuning-guide.md](shooter-tuning-guide.md)
- 调参记录：[tuning.md](tuning.md)
- 12-15 记录：[log/2026-12-15.md](log/2026-12-15.md)
- 12-16 同步记录：[log/2026-12-16.md](log/2026-12-16.md)
- 自动/自瞄调研：[research/aim/03_20106落地方案与实验.md](../../research/aim/03_20106落地方案与实验.md)
