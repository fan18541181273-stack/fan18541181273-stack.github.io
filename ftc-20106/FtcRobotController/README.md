# 20106 机器人代码

本目录基于官方 [FtcRobotController](https://github.com/FIRST-Tech-Challenge/FtcRobotController) 的 **FTC SDK 12.0.0** 模板。队伍代码全部在 `TeamCode/` 下；上层 `FtcRobotController/` 模块是官方 SDK，**不要修改**。官方原始 README / release notes 保留在 [SDK-UPSTREAM-README.md](SDK-UPSTREAM-README.md)。

> 当前代码状态、已经上机验证了什么、哪些还是假设，统一看 [reports/STATUS.md](reports/STATUS.md)。  
> 本页偏“怎么编译和代码结构”，硬件/控制细节见 [docs/技术档案.md](../docs/技术档案.md)。  
> **想从零系统学这套代码**：回到项目根目录读 [LEARN.md](../LEARN.md)（12 章课程，以本目录的程序为教材）。

## 快速构建

环境要求：

- Android Studio **Narwhal 3 Feature Drop 或更新**（本队验证版本 2026.2.2.8）
- Android SDK，至少安装 platform 30；本机同时有 30 / 35
- JDK 21（本队使用 21.0.12）
- Gradle wrapper 已包含（9.1.0），不需要另装
- 当前没有 native 源码，不需要 NDK

```powershell
cd FtcRobotController
# local.properties 被 .gitignore 忽略。如果 Android Studio 没有生成它，
# 设置 ANDROID_HOME，或创建 local.properties，例如：
# sdk.dir=C\:\\Android\\Sdk
.\gradlew.bat :TeamCode:assembleDebug
```

APK 输出：`TeamCode/build/outputs/apk/debug/TeamCode-debug.apk`。  
Linux / macOS 把 `.\gradlew.bat` 换成 `./gradlew` 即可。

> 首次构建可能需要下载依赖。`TeamCode/build.gradle` 配置了 `https://repo.dairy.foundation/releases/`，用于 Pedro 3 与 Slothboard。

## 依赖

| 依赖 | 版本 | 说明 |
|---|---|---|
| FTC SDK | 12.0.0 | `build.dependencies.gradle`，`org.firstinspires.ftc:*` |
| Slothboard Dashboard | `0.3.2+0.6.0` | Pedro AutoTune 内含 Sloth，与标准 Dashboard 冲突，因此改用 Slothboard |
| Pedro Pathing | `revhub:3.0.2` + `tuning:1.0.3` | 路径跟随、Pinpoint/Foresight、AutoTune |
| Pedro Ivy | `pedro:1.1.1` | Visualizer 导出代码使用的 `Scheduler` / `sequential` / `follow` |

## TeamCode 结构

```text
TeamCode/src/main/java/org/firstinspires/ftc/teamcode/
├─ Robot.java                    # 整车组合根（子系统一次创建，START 后对齐舵机）
├─ TeleOp/gogogo.java            # 比赛主 TeleOp
├─ AutoPath.java                 # 稳2：7 段路径 + 4 发
├─ AutoCreep.java                # 蠕动：单直线路径
├─ PathTestAuto.java             # 路径测试：9 段纯路径（Ivy）
├─ ShooterBasic.java             # 旧飞轮调参程序（kF/kP）
├─ PENG.java                     # 12-11 旧比赛程序（供球时序参考）
├─ TeleOp/realBlue*.java 等      # 上赛季/早期程序
├─ subsystems/
│  ├─ DriveSubsystem.java        # 麦轮 + IMU 场地系
│  ├─ PinpointSubsystem.java     # Pinpoint 包装
│  ├─ ShooterSubsystem.java      # 双飞轮 kS/kV + P + 电压补偿
│  ├─ GimbalSubsystem.java       # 云台双舵机 + 电位器 + 回旋保护
│  ├─ IntakeSubsystem.java       # 吸球/送球/挡板/传感器/堵转保护
│  └─ ShovelSubsystem.java       # 铲子双舵机
├─ pedro/                        # Constants / Tuning / 官方调参程序
└─ common/Edge.java              # 按键边沿检测
```

当前 **没有** `Vision` / `AutoAim` 或 AprilTag 代码。`gogogo` 的云台瞄准使用的是固定目标点。

## 当前可运行的 OpMode

| Driver Station 名 | 类 | 状态 |
|---|---|---|
| `gogogo` | `teleop.gogogo` | 主 TeleOp；已部署并做过静态飞轮测试 |
| `稳2` | `AutoPath` | 已编译、装入 APK，**未上机** |
| `蠕动` | `AutoCreep` | 已编译、装入 APK，**未上机** |
| `路径测试` | `PathTestAuto` | 已装入 12-17 APK，**未启动** |
| `Shooter Basic` | `ShooterBasic` | 12-07 旧调参程序 |
| `PENG` | `PENG` | 旧比赛程序 |
| `真蓝` / `飞轮测试` / `00电机3000RPM闭环` | `TeleOp/*` | 历史程序 |
| `Dashboard Test` | `DashboardTest` | 不接硬件，验证 Dashboard |

完整清单与手柄映射见 [docs/技术档案.md](../docs/技术档案.md)。

## 硬件配置

- 当前配置：`../robot-config/20106-biobuzz-DS-config.xml`（对应机器人上的 `20106biobuzz.xml`）
- 硬件名必须与 Driver Station 配置完全一致：底盘 `lf/lb/rf/rb`、飞轮 `shooter1/shooter2`、送球 `transit`、吸球 `intake`、挡板 `blocker`、云台 `t1/t2`、铲子 `c1/c2`、电位器 `gimbalPot`、Pinpoint `od`、IMU `imu`、LED `led`。
- **`shooter2` 的编码器没有接**；速度环只用 `shooter1`。两飞轮电机必须反相输出。
- 如果重新保存 Driver Station 配置，确认 `gimbalPot` 与 `led` 没有被删掉。

## 部署与调参

脚本都在 `tools/`。它们按本队的 Windows + Control Hub 环境写成，使用前先读帮助/代码：

```powershell
# Wi-Fi 切换、部署并切回（默认 SSID 还是旧值 FTC-NOkn，需要显式指定当前 SSID）
powershell -ExecutionPolicy Bypass -File tools\deploy.ps1 -RobotSsid 20106-RC

# 不切 Wi-Fi，走 USB 或现有 adb
powershell -ExecutionPolicy Bypass -File tools\deploy-usb.ps1

# 走 Control Hub 网页通道；先确认，再上传
powershell -ExecutionPolicy Bypass -File tools\fast-deploy.ps1

# 打开 Dashboard（直连或 adb 转发）
powershell -ExecutionPolicy Bypass -File tools\dashboard.ps1
```

- 机器人 Wi-Fi：`20106-RC`。
- Dashboard：`http://192.168.43.1:8080/dash`；实时数据 WebSocket 在 `ws://<host>:8000`。
- USB 转发时用 `adb forward tcp:8080 tcp:8080` 和 `adb forward tcp:8000 tcp:8000`，然后开 `http://127.0.0.1:8080/dash`。
- 12-15 的 `tools/fast-deploy.ps1` 曾被重写以修复“备份的其实是新 APK”的问题，**该修复还没有在机器人上验证**；`-Rollback` 不要当作可靠保险。
- PC 端自动调参工具在 [tools/tuner/README.md](tools/tuner/README.md)。它在 Dashboard 8000 WebSocket 上读写 `@Config`、每 2 s 发心跳；`UPDATE_CONFIG` 不存在，写入只认 `SAVE_CONFIG`。

## 实验记录约定

- `reports/STATUS.md`：当前状态看板，每次有实质进展直接更新。
- `reports/log/YYYY-MM-DD.md`：当天做了什么、遇到什么、怎么解决、部署结果。
- `reports/tuning.md`：每轮调参一项一行，保留旧数据。
- 调参的最终默认值必须写回代码，且在 `tuning.md` 有记录；Dashboard 中的修改是 RAM 级，重启即丢。
- 测试结果必须由真机提供；没有验证的要写“未验证”。

## 已知问题

- 自动路线未上机；`AutoPath.fire()` 没有检查云台的 `isWrapRotating()`。
- 生产 `IntakeSubsystem` 发射时挡板和送球同时动作，旧 `PENG` 的 0.1 s 挡板前置未合并。
- 飞轮动态（喂球/高压）与位置表未完成；`TICKS_PER_REV = 28` 仍未实测。
- 云台没有相机；当前固定目标点不能代表 HIVE 翻转后的正确 CELL。
- 当前代码的舵机指令范围约 0.012–0.988，而 12-15 日志记录的舵机安全上限是 0.8；需要确认限位与走线。
- `deploy.ps1` 默认 SSID 过期；`fast-deploy.ps1` 回滚待验证。
- 12-17 之后没有新的代码或上机日志（截至 2026-12-20）。

## 版本与许可证

- 基线：官方 `FIRST-Tech-Challenge/FtcRobotController`，SDK 12.0.0（release `20260907-090034`），原分支 `master`，提交 `e14c2ae`。
- 官方 SDK 及其模板文件的许可证保留在 [LICENSE](LICENSE)（BSD-3-Clause-Clear）。
- 队伍自己写的 `TeamCode/` 与脚本采用 **MIT**（[../LICENSE](../LICENSE)）；文档/研究采用 CC BY 4.0（[../LICENSE-CONTENT](../LICENSE-CONTENT)）。官方 SDK 保留其 BSD-3-Clause-Clear 许可证；第三方归属见 [../NOTICE.md](../NOTICE.md) 与 [../docs/开源说明.md](../docs/开源说明.md)。
