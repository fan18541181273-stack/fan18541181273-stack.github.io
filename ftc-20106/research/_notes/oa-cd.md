# OA / Chief Delphi 情报笔记 — BIOBUZZ 2026-27（软件/编程）
抓取时间：2026-11-19。web_search 使用：1/3。其余全部 web_fetch 直取。

## 抓取清单
1. /c/first/ftc-open-alliance/90/l/hot (+page=1)
2. /t/the-2026-27-ftc-open-alliance-season/524027（OA 注册/OA Show，无软件）
3. /t/overture-23619-.../524046
4. /t/stuy-.../525071 + /18
5. /t/12737-...-biobuzz/524059
6. /t/ftc-14343-...-biobuzz-build-thread/524080 + ?page=2
7. /t/ftc-12527-16095-build-thread-2027-biobuzz/525608
8. /t/ftc-12527-prototype-2026-build-thread/506197/27
9. /t/12736-electric-mayhem-green-2026-27-build-thread/524051
10. /t/ftc-17134-ghosttt-build-thread-open-alliance-2026-27/523966
11. /t/somewhat-of-an-ftc-mechanism-system-software/522668
12. /t/ftc-23414-the-pinions-2026-2027-build-thread/523925
13. /t/idea-about-ftc-biobuzz-localization/524104 (+page=2)
14. /t/ftc-biobuzz-limelight-settings-fmap/524110
15. ftc-community.firstinspires.org/t/april-tag-pose-solvers-with-clusters/1349

未见：任何 OA 帖明确讨论 SDK 12.0 `AprilTagClusterDetection` 编译破坏的实战修复；YouTube 未抓取。

## 库 / 架构
- 14343：Java + Android Studio，turret+hood+双 counterroller；AdvantageScope + NextFTC **Fateweaver**（0.5.0）替代读 log；开源 repo
- 12527：**FTCLib command-based** + Pedro Pathing + Pinpoint；ParallelCommandGroup 让 TurretAlign/ShooterAlign 常驻
- 23619（BIOBUZZ）：Java + **Pedro Pathing + SolversLib + FTC Panels**，GitHub org Overture-7421
- 17134（BIOBUZZ）：Pedro Pathing quickstart + Pinpoint，intake 速度闭环 + shooter PIDF
- 23414 Pinions：`DcMotorEx.setVelocity()` 速度模式 + REV LED 指示飞轮到位（绿=可射）
- Stuy 37246：无 Limelight，用 **HuskyLens** 认 AprilTag → 明确说不可靠
- Dan1/MSFTC 框架（通用）：Motor 抽象 + Mechanism(Elevator/Arm/Flywheel/Pivot) + FGC Dashboard TunableNumber 实时调参

## 定位 / 自瞄 / 云台
- 共识：BIOBUZZ 的 tag 在会翻的 HIVE 上，**不能拿来做全场定位**；Pinpoint/死轮跑位，tag 只用于"aim + 判断 hive 朝哪边/是否已 tip"
- QwertyChouskie(10298)：整场 Pinpoint 够用，Worlds 甚至没装 Limelight；但必须留一键手动重置（角落复位）
- cbale2000(4361)：只用视觉看 HIVE 状态（auto 哪侧激活；等队友先 tip 再射）
- 19725 BluePowerRobotics：Limelight **MegaTag1** 解 Hive 角度的算法 —— 8 个 tag 刚性、平地 z≈0 提供方程，解出 hive 角再旋转 botpose；需关 "snap to ground"；repo 内附 fmap。后加 EKF 融 Pinpoint（EMA 平滑视觉）
- Limelight 实战：**只有 1 个 map slot，8 条 pipeline 共用** → 每个联盟色各做一份 map，赛前手动切；无法过滤"倒过来的 tag"，靠把相机抬高只看到 4 个 tag
- SDK 12 官方口径（ddiaz@FTC）：cluster 用全部 tag 的角点解位姿，比单 tag 准；**PoseSolver 行为不变**，IPPE_SQUARE 照常可用，差异只在 `AprilTagSingleDetection` / `AprilTagClusterDetection` 元数据类
- Stuy 37246 想用云台相机做自动 tip 检测（14343 同思路：相机装云台上 = 顺带拿到自动 tip 检测）

## 调参方法
- 12527 SOTM 完整套路：expectedPose = pose + v·flyTime；v 用 **中位数滤波**（窗口 10，比均值抗野值、比 EMA 保阶跃）；flyTime 按距离线性插值（near/far）；射击时 speedLimit=0.8（从 0.6 起调）；isMoving() 用 epsilon 阈值避免静止抖动；调参顺序：先测 near/far 飞行时间 → 调 speedLimit → 调滤波窗口 → 验 epsilon
- 14343：飞轮用 **PIDSVA**（不是 PIDF），速度环稳定在编码器分辨率级别振荡，恢复 0.1–0.3s；近目标考虑切 bang-bang；LUT 查表按距离给 RPM
- 17134：飞轮双电机 + 内置配重保持动量；intake 用速度闭环抵抗电压下降（必要时切 PWM）
- 14343/23414：速度闭环 > 功率闭环（功率随电量漂移）

## 失败教训（可直接抄的坑）
1. **Pinpoint 旋转漂移根因**：`pinpoint.recalibrateIMU()` 是非阻塞的、校准约 250ms，之后立刻 init 云台舵机 → 校准被打断。修法：校准代码放在一切会动的东西之前 + `sleep(500)`。开机自校准期间机器人不能动/振动；飞轮不平衡振动也会漂，可加橡胶减振座
2. **transfer 阈值逻辑 bug**：飞轮掉出目标区间就关 transfer → 球减速后仍撞进 shooter → "球莫名打太短"。修法：进入区间后不再关闭；飞轮与 counterroller 阈值放同一处
3. 压缩过大：400rpm/球掉速 → 降到 250rpm/球后，LUT 整体降 400rpm（2700→2300）
4. backspin 造成 **44% (24/43)** 弹框 → 必须加 counterroller，或考虑下手投（underhand，带 topspin 且省一个电机）
5. 结构刚性：云台 teleop 掉下来两次；hood 完全失效；shooter 每发都形变 → 换铝板 + 更受约束的 hood
6. 元素分拣：color sensor 放 shooter 前 → 反驱 intake/transfer 卡住 + 动 hood 换模式；最终改**pivoting transfer**（一次解决精度/分拣/deadzone）
7. 定位一崩，auto 从 2-tip 降级成 1-tip（比赛当天）
8. 颜色/结构细节：8 pollen tip 需 4.76s，2n5p 只需 2.78s → 走 nectar 更划算；过 possession 上限吃黄牌（能装 6 球）
9. HuskyLens 认 tag 不可靠（37246 实测）
10. 视觉定位争议：QwertyChouskie 认为今年 tag 位姿误差 ≈ 3in，与 odom 末期误差相当，默认别融，只在异常时一键对齐；19725 则坚持 EKF 融合更好

## 开源代码
- 14343: https://github.com/escape-velocity-14343/WhatKindOfFruitIsThis-
- 12527 SOTM: https://github.com/zihanpeter/Prototype2026-Public-ChinaChampionship
- 19725 BIOBUZZ(含 fmap): https://github.com/BluePowerRobotics/Team19725_BIOBUZZ
- 23414: https://github.com/ThePinions/BioBuzz26-27
- Stuy: lucas01b0x/StuyTown-2027 (starter-bot 分支)、ryanyu32/stuypoofs-2027、aabdullahjaami71-afk/StuyTide2027、Banditos767/Stuybit-2027
- 23619: https://github.com/Overture-7421
- MSFTC 框架: https://github.com/DanPeled/MSFTC
