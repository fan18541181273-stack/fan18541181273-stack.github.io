# FTC 20106 · HDKWA · BIOBUZZ 2026–27

> 机器人代码、工程实验、调参报告、技术研究与宣传创意的一站式总览。  
> 队伍：**20106 / HDKWA**（Beijing Kaiwen Academy）｜赛季：**FIRST Tech Challenge 2026–27 BIOBUZZ presented by RTX**  
> 资料整理：**2026-12-20**｜代码与实验状态最后更新：**2026-12-17**｜研究情报最后更新：**2026-12-20**

![20106 机器人 3/4 视角](creative/media/robot-front-three-quarter.jpg)

> **已开源**：队伍代码 MIT，文档/研究 CC BY 4.0；照片与视频保留所有权利。  
> GitHub：[ftc-20106](https://github.com/fan18541181273-stack/fan18541181273-stack.github.io/tree/main/ftc-20106)｜网页入口：[fan18541181273-stack.github.io/ftc-20106](https://fan18541181273-stack.github.io/ftc-20106/)  
> 发布范围、脱敏与第三方素材说明见 [docs/开源说明.md](docs/开源说明.md)；想快速开始阅读，直接看 [READING-GUIDE.md](READING-GUIDE.md)。

---

## 这是什么

20106 在 BIOBUZZ 赛季做的事，可以拆成四条线：

1. **机器人代码**：基于官方 FTC SDK 12.0.0，重做了一套 Java 子系统——麦轮底盘、Pinpoint 定位、吸球/供球、双飞轮、云台、铲子、Pedro Pathing 3 自动路线。
2. **工程实验**：飞轮速度环从“怎么调都差 140 RPM”做到模型辨识、kF 修正，再到生产代码的 `kS/kV + 电压补偿` 静态整定；过程、数据、失败与决策都留了记录。
3. **PC 端工具链**：通过 FTC Dashboard WebSocket 自动读写 `@Config`、采集遥测、扫点、做阶跃和喂球实验；另有 USB / 网页通道部署脚本。
4. **研究与创意**：BIOBUZZ 编程总报告、视觉专项、移动自瞄专项、机械逆向与 AI 建模评估、队伍情报，以及一套宣传片创意包“APEX POLLINATOR”。

一句话：**代码已经能编译、能装到机器人上，飞轮静态控制已做出可复现的数据；但自动、动态喂球、视觉和完整比赛流程仍处在“未验证 / 未开始”的阶段。** 下文不会把“写完了”说成“跑通了”。

---

## 一眼看懂当前状态

| 模块 | 状态 | 说明 |
|---|---|---|
| 环境 / 编译 | ✅ 可用 | Android Studio 2026.2.2.8、JDK 21、Gradle wrapper 9.1.0、AGP 8.13.2；`TeamCode` 可编译 |
| 主 TeleOp `gogogo` | ⚠️ 部分验证 | 已部署，并用于 12-16 飞轮静态扫点；**没有整场流程数据** |
| 飞轮（生产 `ShooterSubsystem`） | 🟢 静态完成、动态待测 | 12-16 静态整定：`kS=0.07495`、`kV=1.6054e-4`、`kP=1.0e-3`；2800–4200 RPM 滤波均值误差 −4.7 ~ +5.8 RPM。**喂球 / 高电压未验证** |
| 飞轮（旧 `ShooterBasic`） | ✅ 12-07 实测 | `kF=1.77e-4`、`kP=1.0e-3`、`kD=0`；稳态约 ±11 RPM；喂球平均掉 105 RPM（3.0%）、恢复约 300 ms。**只对应旧程序，不能和生产参数混用** |
| 自动路线 | ⚠️ 已合并、未上机 | `稳2`（`AutoPath`，7 段 4 发）、`蠕动`（`AutoCreep`）、`路径测试`（`PathTestAuto`，9 段纯路径）均编译通过并装车；**没有验证数据** |
| 云台 / 自瞄 | ⚠️ 部分完成 | 双舵机 `t1/t2` + 电位器 `gimbalPot`；固定目标点 `(84,58)/(84,96)`，按 `robotY < 72` 切换；**没有相机**，不存在视觉自瞄 |
| 吸球 / 供球 | ⚠️ 代码合并、未验证 | 4 路球传感器、堵转保护等；生产发射时序**丢了**旧 PENG 的“先开挡板 → 0.1 s → 送球” |
| 视觉 | ⬜ 未开始 | 项目里没有 AprilTag / Vision 代码 |
| 开源状态 | ✅ 已发布 | 2026-12-20 推送到 [GitHub 仓库](https://github.com/fan18541181273-stack/fan18541181273-stack.github.io/tree/main/ftc-20106)；代码 MIT、文档 CC BY 4.0 |

**当前机器人上的版本**：2026-12-17 01:36 安装的 APK（含 `PathTestAuto` 与 Ivy 1.1.1），安装后重启了 Robot Controller，**但未启动、未上机**。权威状态以 [FtcRobotController/reports/STATUS.md](FtcRobotController/reports/STATUS.md) 为准。

---

## 仓库里有什么

| 目录 | 内容 | 从这里进 |
|---|---|---|
| `FtcRobotController/` | 完整可编译的 Android Studio 工程（官方 SDK 12.0.0 + 队伍 `TeamCode`），含实验看板、日志、调参记录、部署与整定工具 | [代码说明](FtcRobotController/README.md) · [当前状态](FtcRobotController/reports/STATUS.md) |
| `research/` | 编程研究总报告、视觉专项、移动自瞄、机械逆向、每日情报与调研笔记 | [研究资料库](research/README.md) |
| `docs/` | 技术档案、PID 自动整定报告（Markdown + Word 原稿 + 配图）、工具环境、历史快照 | [文档索引](docs/README.md) · [技术档案](docs/技术档案.md) · [PID 报告](docs/PID自动整定报告.md) |
| `creative/` | “APEX POLLINATOR” 宣传片创意包：四条剪法、分镜、剪辑手册、213 条资源库、海报与素材 | [创意入口](creative/00_START_HERE.md) · [交互手册](creative/创意手册.html) |
| `team/` | CNSHQ3 上海#3 资格赛 24 支队伍的资料与强度分析 | [CNSHQ3](team/CNSHQ3/README.md) |
| `robot-config/` | 机器人 Driver Station 硬件配置的正确版本与历史备份 | [配置说明](robot-config/README.md) |
| `archive/` | 旧 OpMode、合并前后的 TeamCode 快照、PID 整定原始数据 | [归档说明](archive/README.md) |

> `creative/` 的前身是 `video_creative/`；四张机器人照片与原视频已改成清晰的描述性文件名，见 [creative/media/README.md](creative/media/README.md)。

---

## 最值得先看的 5 个文件

1. **[STATUS.md](FtcRobotController/reports/STATUS.md)** — 当前代码、硬件、部署版本与“未验证项”的唯一权威看板（12-17）。
2. **[ShooterSubsystem.java](FtcRobotController/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/ShooterSubsystem.java)** — 生产飞轮控制律：`kS + kV·target + kP·error`，并按 `V_REF/V_bus` 做电压补偿。
3. **[2026-12-16 实验日志](FtcRobotController/reports/log/2026-12-16.md)** — 从读旧会话、改控制律、扫点到把参数写回默认值并部署的完整过程。
4. **[FTC-编程研究总报告.md](research/FTC-编程研究总报告.md)** — 规则、框架、自动、视觉、控制、流程、案例与路线的总入口。
5. **[creative/00_START_HERE.md](creative/00_START_HERE.md)** — “STILL. 3,500 RPM.” / “F1 ON A GYM FLOOR” 等四条宣传片方案。

---

## 几个核心成果

### 1. 飞轮：从“固定差一截”到带截距的前馈

- 12-07 用 5 个转速点辨识出对象模型：`duty = 0.0454 + RPM / 6116`。旧控制律是一条过原点的直线，无法表达摩擦/死区带来的 0.0454 截距，所以目标越高差得越多。
- 按最小最大误差求 `kF*`，稳态误差从 ±150 RPM 量级降到约 ±15 RPM；再通过阶跃实验选择 `kP=1.0e-3`、`kD=0`。
- 12-07 的 8 次喂球实验：平均掉速 105 RPM（3.0%），恢复中位约 300 ms。数据见 [tuning.md](FtcRobotController/reports/tuning.md)。
- 12-16 生产 `ShooterSubsystem` 改为 `kS + kV` 前馈 + P 反馈 + 电压补偿，静态扫点 2800–4200 RPM，误差收敛到 −4.7 ~ +5.8 RPM。

> 两套参数对应两个程序：旧 `ShooterBasic` 用 `kF/kP`；生产 `ShooterSubsystem` 用 `kS/kV/kP`。**不要混用**。

### 2. 一套可复制的 PC 端自动整定链路

- 逆向了 FTC Dashboard 的 WebSocket 协议：`ws://<robot>:8000`，写参数只认 `SAVE_CONFIG`，`UPDATE_CONFIG` 会让服务端抛 NPE；5 秒没有消息就断开，所以客户端每 2 秒发 `GET_ROBOT_STATUS` 心跳。
- 工具在 [tools/tuner/](FtcRobotController/tools/tuner/README.md)：`dash.mjs`（通信）、`map.mjs`（静态标定）、`step.mjs`（阶跃）、`sweep2.mjs`（组合扫描）、`static-sweep.mjs`（12-16 静态扫点）等。
- 同样的“读配置 → 写参数 → 收遥测 → 离线分析”方法也可以迁移到其他机构。

### 3. 把外部经验写成可执行的判断

- **主报告**给出 BIOBUZZ 赛季规则、框架选择、AprilTag Cluster 机制、Pinpoint 校准、飞轮 FF+PD 调参、工程流程与 30/60/90 天路线。
- **视觉专项**普查 31 支公开队伍，把视觉拆成 R1–R5 五种角色，并用实测评估 AI 在视觉编程中的边界。核心判断：BIOBUZZ 的 AprilTag 装在会翻转的 HIVE 上，**不应作为全场绝对定位基准**；Pinpoint 负责定位，视觉更适合瞄准与状态判断。
- **移动自瞄专项**把“移动射击”拆成带时间戳的测量—解算—发射系统，而不是一个更快的 PID。
- **机械专项**逆向 16095 / 12527 等公开 CAD，总结车型、设计流程与 AI 建模能力边界。
- **每日情报**跟踪到 2026-12-20：TU14 已更新 Section 10/12/13/16，Pedro main 加入未发版的 `VelocityController`，以及 Open Alliance 队伍的赛前现实。

### 4. 宣传片创意

`creative/` 是给 20106 / HDKWA 的 BIOBUZZ 宣传片方案包：4 条剪法、逐拍表、补拍清单、剪映执行手册、中英字幕、海报与 213 条可筛选的视频/音乐/音效/字体资源。核心概念是 **“不要把它拍成车，把它拍成蜂巢里的 F1”**。

---

## 代码怎么编译

本工程在以下环境验证过：

- JDK 21.0.12
- Android Studio 2026.2.2.8（AGP 8.13.2，Gradle wrapper 9.1.0）
- Android SDK platform 30 / 35，build-tools 34.0.0 / 35.0.0
- **不需要 NDK**：工程当前没有 native 源码

```powershell
cd FtcRobotController
# 若 Android Studio 没有自动生成 local.properties，请设置 ANDROID_HOME，或新建 local.properties 指向 SDK
.\gradlew.bat :TeamCode:assembleDebug
```

更完整的代码结构、OpMode 清单、手柄映射、部署和 Dashboard 说明见 [FtcRobotController/README.md](FtcRobotController/README.md) 与 [docs/技术档案.md](docs/技术档案.md)。

---

## 还没有验证的事（重要）

- `PathTestAuto` / `AutoCreep` / `AutoPath` 都没有上机验证；`AutoPath` 的 4 发全部是写死的角度、RPM、供球功率，没有位置表。
- 12-16 的 `kS/kV` 只是在约 12.6 V、无球状态下做的静态整定；喂球扰动、高电压、位置表未完成。
- 没有相机、没有视觉代码；`GimbalSubsystem` 的目标点是固定几何假设，不等于 HIVE 当前可打的 CELL。
- `AutoPath.fire()` 没有检查云台 `isWrapRotating()`；生产 `IntakeSubsystem` 发射时序缺 0.1 s 挡板前置。
- `TICKS_PER_REV = 28` 与历史注释/常见 537.7 口径的关系尚未实测确认。
- `fast-deploy.ps1` 的回滚逻辑待在线验证；`deploy.ps1` 的默认 Wi-Fi 名仍是旧值 `FTC-NOkn`，而当前机器人 SSID 是 `20106-RC`，使用前请用 `-RobotSsid` 指定。
- 12-15 日志里记录的舵机 0–0.8 安全范围，**没有出现在当前 `GimbalSubsystem` 代码的强制限制里**；上机前需确认机械限位与舵机线安全。
- 规则在 12-17 已到 TU14；研究总报告的规则条目需要在赛前按官方手册复核。

---

## 开源与许可证

- 已发布到 [GitHub 仓库](https://github.com/fan18541181273-stack/fan18541181273-stack.github.io/tree/main/ftc-20106) 和 [项目网页](https://fan18541181273-stack.github.io/ftc-20106/)。
- 队伍代码与脚本：**MIT**（[LICENSE](LICENSE)）；文档、研究与创意文本：**CC BY 4.0**（[LICENSE-CONTENT](LICENSE-CONTENT)）；照片和视频保留所有权利。
- 官方 SDK 保留其 **BSD-3-Clause-Clear** 许可证（[FtcRobotController/LICENSE](FtcRobotController/LICENSE)）；第三方归属见 [NOTICE.md](NOTICE.md)。
- 未纳入：约 1 GB 的第三方工具、APK 与构建缓存、机械研究的约 140 MB 第三方原始素材、私人邮件配置和设备日志。详情见 [docs/开源说明.md](docs/开源说明.md)。
- 机器人代码最后一次已知成功编译是 2026-12-17；发布时受环境限制没有重跑 Gradle，欢迎按 [代码说明](FtcRobotController/README.md) 本地验证。

---

## 致谢与上游

- [FIRST-Tech-Challenge/FtcRobotController](https://github.com/FIRST-Tech-Challenge/FtcRobotController) — 官方 SDK 模板（BSD-3-Clause-Clear）
- [Pedro Pathing](https://pedropathing.com/) — 路径跟随与 AutoTune
- [Dairy Foundation / Slothboard](https://github.com/Dairy-Foundation/Sloth) — 热重载与 Dashboard 分支
- [FTC Dashboard](https://acmerobotics.github.io/ftc-dashboard/) — 遥测与 `@Config`
- 研究文档中引用到的 Open Alliance、Chief Delphi 与各开源队伍，均在相应正文中标注了来源。

第三方归属汇总见 [NOTICE.md](NOTICE.md)；发布范围、隐私与许可细节见 [docs/开源说明.md](docs/开源说明.md)。
