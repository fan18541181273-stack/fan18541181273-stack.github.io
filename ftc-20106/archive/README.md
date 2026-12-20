# 归档说明

这里保留的是“怎么走到今天”的代码与原始数据，**不是当前部署版本**。当前状态请看 [STATUS.md](../FtcRobotController/reports/STATUS.md)。

## 旧代码快照

| 路径 | 对应日期 | 内容 |
|---|---|---|
| `code/PENG-2026-12-10-old.java` | 12-10 | 旧 `PENG` 比赛的较早版本 |
| `code/PENG-2026-12-11-new.java` | 12-11 | 旧 `PENG` 的较新版本 |
| `code/2026-10-29-TeleOp-2/` | 10-29 | 早期 `realBlue`、`realBlueShooter`、`Motor00SpeedTest` 副本（macOS `._*` 元数据已去掉） |
| `code/2026-12-15-pre-merge/` | 12-15 合并前 | 从微信 `teamcode.rar` 合并前的 TeamCode 备份 |
| `code/2026-12-15-merged/` | 12-15 合并后 | 合并比赛程序的源快照；当前代码在此基础上继续演进 |

这些目录中的类名、包名或硬件名可能彼此冲突，不要整目录复制回当前 `TeamCode/` 编译。

## 12-07 飞轮 PID 整定数据

对应 [PID 自动整定报告](../docs/PID自动整定报告.md) 的实验证据。**被控对象是 `ShooterBasic`（`kF/kP` 风格），不是现在的 `ShooterSubsystem`。**

| 路径 | 内容 |
|---|---|
| `pid-autotune-data/steps/*.csv` | 阶跃实验原始 CSV（不同 kP / kD / α） |
| `pid-autotune-data/feed/group1_kp1e-3.csv` | 3500 RPM、kP=1e-3 的喂球数据 |
| `pid-autotune-data/feed_group2_kp5e-4.csv` | 第二组喂球记录（报告说明该组未检测到有效冲击） |
| `pid-autotune-scripts/*.mjs` | 当时的实验/分析脚本；部分已被 `tools/tuner/` 的版本取代 |

12-07 报告还引用了 `tools/tuner/` 的脚本和后续整理的数据（`tools/tuner/data/`）。第三方 Dashboard 打包文件（`classes.jar`、`dash.js`）没有复制进来。

## 为什么保留

- 可以追溯某个参数是从哪个实验、哪组数据来的。
- 出现回归时，可以对照旧版本的行为。
- 作为工程过程记录的一部分；公开前请确认其中没有不该公开的信息。
