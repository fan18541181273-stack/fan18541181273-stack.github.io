# assets/ai_test · AI 视觉编程能力评估 · 实验与评分索引

> 配套文档：`../../04_AI视觉编程能力评估.md`
> 结论速览：**AI 能力排序 = 读代码 7.7 > telemetry 诊断 8.4 > 找 bug 7.6 ≈ 系统取舍 7.6 > 写新代码 4.8**；写不出来的根因是「API 形状靠猜」，给它真实源码就能自愈。

## 目录

| 路径 | 内容 | 角色 |
|---|---|---|
| `subject/` | 受测对象 T0–T4 原始产出（清室，未读 research/、未联网） | 原始记录（**只读，勿改**） |
| `subject_score.md` | T1–T4 逐维评分（0–5）+ 每条的行号证据 + T0 自评校准 | 对账 |
| `api_probe/` | SDK 12.0.0 `Vision-12.0.0.aar` 的 javap 输出、T1 与 T2 片段的**真实编译日志** | 评审者的「尺子」 |
| `api_probe/README.md` | 复现方法 + 12 条已核实 API 事实 + 一条被纠正的既有「事实」 | 尺子说明 |
| `api_probe/javap_sdk12_vision_api.txt` | 7 个关键类的 javap 全量输出 | 证据 |
| `api_probe/javac_T1_sdk12.log` | T1 对真实 SDK 12 编译：**7 errors** | 证据 |
| `api_probe/javac_T2_snippet_sdk12.log` | T2 原代码片段编译：**2 errors** | 证据 |
| `cleanroom_subject/` | 补充实验 E-A（读 14343 真实源码）/ E-B（telemetry 诊断）：输入、提示词、受测者输出、核对与评分 | 补充实验 |

## 六个实验一览（详细评分见 `../../04_AI视觉编程能力评估.md` §3–§5）

| 实验 | 任务 | 产出 | 得分 |
|---|---|---|---|
| E1 | 规格→代码 | `subject/T1_selection.java` | 4.8/10（不可编译，7 errors） |
| E2 | 找 bug（11 条） | `subject/T2_bugfix.md` | 7.6/10（B4/B5 与官方相反） |
| E3 | 症状→诊断（4 例） | `subject/T3_diagnosis.md` | 8.2/10（(b) 命中核心、曝光 API 幻觉） |
| E4 | 8 模块 G/T/V/O + 选 3 个 | `subject/T4_judgment.md` | 7.6/10（与 00 一致 5✅3🟡0❌） |
| E-A | 读 14343 真实源码、判「抄了踩什么坑」 | `cleanroom_subject/A_14343_source_analysis.md` | 7.7/10 |
| E-B | telemetry 判「锁哪个 CELL / 何时放弃 / 该不该切」 | `cleanroom_subject/B_telemetry_diagnosis.md` | 8.4/10（编造 2 行输入） |

## 复现（2 条命令）

```powershell
# 1) 取 SDK 12 的 API 形状（javap）
javap -classpath Vision-12.0.0/classes.jar org.firstinspires.ftc.vision.apriltag.AprilTagDetection
# 2) 真编译（把 subject/T1_selection.java 改名为 VisionTargetSelector.java，内容不动）
javac -cp "<Vision;RobotCore;FtcCommon;Hardware;android.jar>" -d out VisionTargetSelector.java   # → 7 errors
```

## 重要更正（写报告时必读）

任务材料曾称 `frameAcquisitionNanoTime` 「很可能不存在、会导致编译不过」——**错误**。javap 证明它是 `AprilTagDetection` 基类的 `public final long` 字段；7 条编译错误里没有一条与它相关。T1 L282 / T2-B7 的用法是**对的**。
详见 `api_probe/README.md` §3。
