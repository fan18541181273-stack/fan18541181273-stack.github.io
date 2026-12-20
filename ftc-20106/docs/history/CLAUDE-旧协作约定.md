# FTC 20106 — 机器人代码（旧协作约定，历史）

> **历史工作约定**：保留它是因为其中的分工、记录和部署纪律仍有参考价值。文中的若干文件名/目录（如 `subsystems/Drivetrain.java`、`subsystems/Shooter.java`、`tuning/`、`HardwareNames.java`）是当时的计划名；当前实际结构是 `DriveSubsystem`、`ShooterSubsystem`、`Robot` 等，见 [技术档案](../技术档案.md)。不要把本页当作当前规范。

FIRST Tech Challenge 机器人代码，基于官方 FtcRobotController。我们只修改 `TeamCode/`，`FtcRobotController/` 模块是官方 SDK，不要改。

## 代码结构（所有代码都在 `TeamCode/src/main/java/org/firstinspires/ftc/teamcode/`）

| 目录 / 文件 | 内容 | 负责人 |
|---|---|---|
| `subsystems/Drivetrain.java` | 底盘（麦轮、里程计、朝向控制） | drive 会话 |
| `subsystems/Intake.java` | 吸球 | intake 会话 |
| `subsystems/Shooter.java` | 发射（飞轮速度 PID） | shooter 会话 |
| `subsystems/Vision.java` + `AutoAim.java` | 自瞄（AprilTag / 视觉 → 转向 + 转速） | aim 会话 |
| `tuning/` | 每个子系统一个带 `@Config` 的调参 OpMode | 各子系统会话 |
| `HardwareNames.java`、`Robot.java`、`opmodes/` | 共享文件：硬件名、整车组装、比赛用 TeleOp / Auto | **只有主会话能改** |

规则：
- 每个子系统只暴露简单的方法（如 `shooter.setTargetRpm()`、`shooter.update()`、`shooter.atSpeed()`），不能直接调用别的子系统的电机。
- 硬件名只能写在 `HardwareNames.java`，而且必须和 Driver Station 里的配置完全一致。
- 需要调的参数一律写成 `public static`（非 final），放在带 `@Config` 的类里，在 Dashboard 上调。

## 命名规范（重要）

- **类名不能用拼音 / 人名**（如 `shooterpeng`）。OnBot Java 里这种命名会引发编译问题，且文件名必须与类名一致。
- 统一用**英文功能名 + 驼峰**：`ShooterBasic`、`MotorSpeedTest`、`ServoPositionTest`。
- **改了类名 = 改了 Dashboard 配置类目名**，所有引用 `CLS = '...'` 的工具脚本（`tools/tuner/*.mjs`）必须同步修改。

## 多会话工作流

1. 每个子系统在**独立的 worktree / 分支**上开发：`feat/drive`、`feat/intake`、`feat/shooter`、`feat/aim`，只改自己负责的文件。
2. 子系统完成后由主会话合并到 `main`，整车 OpMode 只在 `main` 上组装。
3. 依赖顺序：底盘、吸球、发射三者互不依赖，可以并行开发。**自瞄要等底盘的朝向控制和发射的转速控制完成后再做。**
4. 机器人只有一台，属于共享资源，只能通过 `tools/deploy.ps1` 部署（脚本自带全局锁，多个会话会自动排队）。

## 部署和调参

```
powershell -ExecutionPolicy Bypass -File tools\deploy.ps1          # 编译、上传，然后切回原来的 Wi-Fi
powershell -ExecutionPolicy Bypass -File tools\deploy.ps1 -Stay    # 上传后留在机器人 Wi-Fi，并打开 Dashboard
```

- 电脑只有一块 Wi-Fi 网卡，连上机器人（`FTC-NOkn`）时**没有外网**。不带 `-Stay` 时，脚本结束前一定会切回原来的 Wi-Fi。
- **不要**在会话里运行 `-Stay`：运行后会话会断网。`-Stay` 是给人手动调参时用的。
- 调 PID 的流程：会话写好 `tuning/XxxTuner.java` → 部署 → 人用 `-Stay` 连上机器人，在 http://192.168.43.1:8080/dash 调参 → 人把最终数值发给会话 → 会话把数值写回代码。
- 实物测试的结果（能不能动、方向对不对、数值多少）只能由人提供，不要假设。

### 快速部署（不依赖 adb / USB）

```powershell
powershell -ExecutionPolicy Bypass -File tools\fast-deploy.ps1             # 编译 → 询问确认 → 备份 → 上传
powershell -ExecutionPolicy Bypass -File tools\fast-deploy.ps1 -SkipBuild -Yes
powershell -ExecutionPolicy Bypass -File tools\fast-deploy.ps1 -Rollback   # 用最近一次备份回滚
```

- 走 **Control Hub 网页通道**：HTTP `POST /updateControlHubAPK` (8080) + WebSocket `ws://<ip>:8081` 确认安装（`tools/fast-deploy.mjs` 实现）。
- 每次上传前把当前 APK 备份到 `backups/apk/TeamCode-<时间>.apk` 并更新 `latest.apk`，可回滚。
- 需要电脑连上机器人 Wi-Fi（`20106-RC`），IP 默认 `192.168.43.1`。
- 桌面快捷方式「快速部署机器人」= 带确认提示的版本。

## 进度记录（每个会话都必须遵守）

所有记录都放在 `reports/` 下：

| 文件 | 写什么 | 怎么写 |
|---|---|---|
| `reports/STATUS.md` | 当前状态看板：各子系统进度、机器人上装的是哪个版本、硬件配置、下一步 | **直接改写**，始终保持最新 |
| `reports/log/YYYY-MM-DD.md` | 当天做了什么、遇到什么问题、怎么解决的、部署结果 | 只**追加**；多个会话写同一天的文件时，各自加一个 `## 小节` |
| `reports/tuning.md` | 每一组上机调出来的参数（PID、kF 等）以及电池电压和效果 | 每次在表格末尾**加一行**，旧记录不删 |

- 每轮工作结束前：更新 `STATUS.md`，并在当天的日志里追加记录。
- 部署过后：把成功或失败的结果写进日志，同时更新 `STATUS.md` 里"机器人上当前的程序"一栏。
- 用户上机得到的实测数值：先写进 `tuning.md`，再改代码里的默认值。
- 只记录事实，没有验证过的要明确写"未验证"。

## 编译检查

提交前至少保证 `.\gradlew.bat :TeamCode:assembleDebug` 能编译通过。这一步不需要连机器人。
