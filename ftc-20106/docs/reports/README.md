# PID 自动整定材料

| 文件 | 说明 |
|---|---|
| [PID自动整定-完整技术报告.docx](PID自动整定-完整技术报告.docx) | Word 文档标题：《基于 AI 智能体与 Dashboard API 的飞轮速度环全自动整定》；对应 Markdown 版 [PID自动整定报告.md](../PID自动整定报告.md) |
| [PID自动整定-说明版.docx](PID自动整定-说明版.docx) | Word 文档标题：《用 AI 智能体与 Dashboard API 实现飞轮 PID 全自动整定》 |
| [PID自动整定-精简版.docx](PID自动整定-精简版.docx) | Word 文档标题：《飞轮速度环全自动整定》 |
| [source-sections/](source-sections/) | 汇总 Markdown 时使用的三份分节源稿 |
| [assets/](assets/) | 4 张配图：三层架构、稳态映射、阶跃对比、kF 修正前后 |

实验对象是 2026-12-07 的 `ShooterBasic`（`kF/kP/kD` 风格），不是后来 `ShooterSubsystem` 的 `kS/kV + 电压补偿`。原始实验数据在 [archive/pid-autotune-data/](../../archive/pid-autotune-data/)。
