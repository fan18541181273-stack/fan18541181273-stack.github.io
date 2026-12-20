# NOTICE / 第三方与权利说明

本文件记录本仓库包含或依赖的第三方作品及其许可。队伍自己内容的许可为：代码/脚本 **MIT**（[LICENSE](LICENSE)）；文档、研究、原创图表与创意文本 **CC BY 4.0**（[LICENSE-CONTENT](LICENSE-CONTENT)）；照片/视频保留所有权利。完整范围见 [docs/开源说明.md](docs/开源说明.md)。

## 1. 官方 SDK 模板

- 目录：`FtcRobotController/`
- 来源：[FIRST-Tech-Challenge/FtcRobotController](https://github.com/FIRST-Tech-Challenge/FtcRobotController)（FTC SDK 12.0.0）
- 许可证：**BSD-3-Clause-Clear**，完整文本见 [FtcRobotController/LICENSE](FtcRobotController/LICENSE)。
- `FtcRobotController/SDK-UPSTREAM-README.md` 保留了官方 README / release notes。`FtcRobotController/FtcRobotController/` 模块是官方 SDK 代码，不是 20106 的原创内容。

## 2. 构建时依赖（未 vendoring，随构建解析）

以下库由 Gradle 按版本拉取，其版权与许可证归各自项目所有；请在再分发 APK/源码时保留其许可信息：

- Pedro Pathing 3（`com.pedropathing:revhub:3.0.2`、`tuning:1.0.3`）— [Pedro-Pathing/PedroPathing](https://github.com/Pedro-Pathing/PedroPathing)
- Pedro Ivy（`com.pedropathing.ivy:pedro:1.1.1`）
- Sloth / Slothboard Dashboard（`com.acmerobotics.slothboard:dashboard:0.3.2+0.6.0`）— [Dairy-Foundation/Sloth](https://github.com/Dairy-Foundation/Sloth)
- FTC Dashboard 协议与消息模型的研究参考 — [acmerobotics/ftc-dashboard](https://github.com/acmerobotics/ftc-dashboard)
- AndroidX / Google、FIRST 及 REV 的硬件与运行时依赖

## 3. 20106 自己的内容

- 队伍代码：`FtcRobotController/TeamCode/`、`FtcRobotController/tools/`、`creative/analysis/`、`team/CNSHQ3/build_report.py` 等。
- 工程记录、研究文档、报告、图表与宣传片方案（文档/文本类）：CC BY 4.0。
- 队伍代码、工具与脚本：MIT（官方 SDK 及其模板文件不在 MIT 范围内，见 `FtcRobotController/LICENSE`）。
- 照片、原视频及其衍生海报/裁切图：© 2026 FTC 20106 (HDKWA)，保留所有权利；不在 MIT 或 CC BY 4.0 授权范围内。肖像与学校信息的使用另行取得授权，详见 [creative/media/README.md](creative/media/README.md)。

## 4. 研究与引用

- 研究正文引用了 Open Alliance、Chief Delphi、FTC Docs、各队 GitHub 等公开来源，并在正文中标注了链接与证据等级。
- 原始第三方素材（论坛图片、Onshape 渲染、CAD 元数据等）中，机械研究的部分没有纳入本仓库。视觉研究资产中，`research/vision/assets/ai_test/cleanroom_subject/A_input_14343_ApriltagSubsystem.java` 是 14343（Escape Velocity）公开仓库的测试输入，仓库标注为 BSD-3-Clause-Clear；来源和许可证保存在同目录的 [SOURCE.md](research/vision/assets/ai_test/cleanroom_subject/SOURCE.md) 与 [LICENSE-14343.txt](research/vision/assets/ai_test/cleanroom_subject/LICENSE-14343.txt) 中，其余评测输出为队伍/受测 AI 生成。若之后要加入更多第三方素材，需重新核对来源许可。
- 文档中出现的队伍名称、商标与品牌归其各自所有者所有；本仓库不代表或获得这些队伍的背书。

## 5. 原工作区中未纳入的外部工具

scrcpy、REV Hardware Client 2、VisionBench 等外部工具没有随仓库分发。请从各自官方渠道下载，并遵守其许可证：

- [scrcpy](https://github.com/Genymobile/scrcpy)
- [REV Hardware Client 2](https://docs.revrobotics.com/rev-hardware-client-2)
- [VisionBench](https://github.com/deltacv/VisionBench)
