# 《科举模拟 / KEJU SIMULATOR》开场预告 · 分镜与制作说明

**影片** `assets/video/game-trailer.mp4` · **时长** 23.0 s · **画幅** 1920×1080 · **帧率** 30 fps（690 帧）· **编码** H.264 High (yuv420p, bt709) + AAC-LC 48 kHz stereo 192 kbps · **大小与码率** 13.1 MB（13,083,417 B）· 总码率 4,550 kb/s（视频 4,346 + 音频 194） · **响度** −15.5 LUFS（原声母带，未归一化）
**旁白/对白** 无（no narration, no dialogue）· **字幕** 中英双语烧录（English primary, Chinese secondary）+ 外挂 SRT / VTT
**外挂字幕** [`assets/video/game-trailer.srt`](assets/video/game-trailer.srt)（双语）· [`.en.srt`](assets/video/game-trailer.en.srt) · [`.zh.srt`](assets/video/game-trailer.zh.srt) · [`.vtt`](assets/video/game-trailer.vtt)
**源时间轴** [`game-trailer.html`](game-trailer.html)（确定性 `window.setTime(t)`，可独立预览、可逐帧截取）· **帧截取工具** `assets/media/trailer/tools/capture_trailer.mjs`
**海报** [`assets/media/trailer/poster.jpg`](assets/media/trailer/poster.jpg)（1920×1080）· **关键帧** `screenshots/v2/trailer-*.jpg` · **声音点位** [`assets/media/trailer/audio/CUE_SHEET.md`](assets/media/trailer/audio/CUE_SHEET.md)
**署名** Curated / Directed by **Evan** · 开场预告 0:23 · 2026 · 与《金榜》原 54 秒完整宣传片并存（`golden-list-promo.mp4` 未改动）
**定位** 首页开场层 / 宣传页首屏用的**新游戏开场预告**；原 54 秒《金榜 / The Golden List》保留为“完整宣传片 / 系统总览”。

> 本片没有旁白。**字幕即叙述**，画面上的标题、数字、标签与脚注承担口径。英文为主、中文为副，两者是同一事实的两种表达，不逐字直译。
> 全片只使用**原创游戏美术 + 排版界面 + 原创/衍生合成声音**；**没有使用任何历史图像**，更**没有 AI 生成的历史图像**。榜名、分数、名次与“超过 X%”均为游戏内示例。

---

## 1. 一句话构思

> **“一千个点里，先找到那个红点；九天之后，再把它放回榜外。”**

23 秒走完《科举模拟》的一局：**抽身（1,000 点 · 红点 = 你）→ 号舍九天（日 / 夜 / 雨 / 写卷 / 巡场）→ 桂榜找名 + 0.94% 历史参照 → 榜外结局 + 科举分 + 金榜·同年榜 → 开始科举模拟**。
节奏是“预告片”的：前 2 秒定品牌，2–6 秒给钩子，6–13 秒用 120 BPM 游戏脉冲硬切五个玩法瞬间，13–17 秒悬置到 0.94%，17–20 秒落回“体面的落榜”与可解释的分数，20–23 秒把入口交给观众。
视觉延续主题首页：纸、墨、朱砂、金、青砖、烛火、雨夜、号舍剖面、朱卷竖格、黄纸长榜；**不做古风贴皮，不做龙凤祥云，不做史诗预告片鼓点**。

**与旧片的关系**：旧 54 秒《金榜》保留不动（`assets/video/golden-list-promo.mp4`），作为“完整宣传片 / 系统总览”（1,300 年考试史 → 五道闸门 → 20,644 间号舍 → 档案 → 1905）。新 23 秒只讲游戏：**你是谁、九天怎么过、榜上有没有你、分数与榜在哪、现在开始**。

---

## 2. 时间轴总表

| # | 时间 | 段落 | 画面（主视觉） | 烧录字幕（EN 主 / ZH 副） | 声音重音（cue 内） |
|---|---|---|---|---|---|
| 1 | 0.00–2.00 | **S1 品牌** | 雨夜号舍 + 1,000 点阵 + 金榜长卷主视觉（`landing-keyart.svg`）；朱印「考」0.55 s 落定；「科举模拟 / KEJU SIMULATOR / 一千人入场，一张榜定终身」 | 0.42–1.94 `One thousand candidates. One list.` / 一千人入场，一张榜定终身。 | 0.00 下行 whoosh + 低 boom；0.55 朱印；0.80 D 小调脉冲 |
| 2 | 2.00–6.00 | **S2 抽身** | 2.00–3.30 Canvas 恰好 1,000 个考生点（40×25），2.85 红点「你」亮起 + 光环；3.28 抽考区卡「清道光 · 浙江」+ 舆图滑入并推近浙江（3.5–4.9），4.08 抽家世卡「平民」；5.1「起点，并不相同。」 | 2.12–3.62 `One thousand candidates enter. You are one red dot.` / 一千人入场。你，是其中一个红点。<br>3.82–5.82 `Draw your region. Draw your family. The starting line was never level.` / 抽考区，抽家世——起点，从来并不相同。 | 2.00–3.20 点阵 cascade；2.85 红点 ping；3.25 木牌 + 印章；4.55 低弦 riser + 心跳 ×3；5.90 whoosh |
| 3 | 6.00–13.00 | **S3 号舍九天** | 6 个 1.1 s 硬切：日（D1）→ 夜/夜凉（D5 十二夜）→ 雨/雨漏（D6）→ 写卷/运笔（D8）→ 巡场应急（D8 十五夜）→ 九日格（11.5–13.0）。日/夜/雨用原创号舍场景；写卷为朱卷竖格 + 运笔条；全程 HUD（体力/心神/卷面/银两）+ 顶部九日进度 | 6.18–8.02 `Nine days, six nights, three sessions — all in one cell.` / 九天六夜，三场考试——都在这一格。<br>8.22–10.72 `Write, shield the candle, keep out the rain, face the patrol.` / 写卷、护烛、避雨、应对巡场——每一刻都要取舍。<br>11.02–12.88 `After nine days, one list.` / 九天之后，只有一张榜。 | 6.00 D 大调 120 BPM 切入；7.10 转 Dm / 烛火轻颤；8.20 转 B♭ / 雨幕 + 远雷 8.25；9.30 转 F / 落笔 ×4；10.40 转 Asus4 / tick-tock ×5 + 低弦；11.50 转 A / 9 连 tick；12.20–13.0 riser 与 12.97 大切口 |
| 4 | 13.00–17.00 | **S4 放榜 + 0.94%** | 13.0–14.8 黄纸长榜「桂榜 · 浙江乡试榜」展开（50 名拟名，按传统右起五列）；搜索框键入「陈砚秋」，红框扫描 08 → 22 → 36 → 47 停在「陈砚秋」（第 47 名，中举，榜样例分 742）；14.80 暗场叠入「≈ 0.94%」+ 三标签 + 1,000 点里 9 个金点 | 13.15–14.90 `The list goes up. Find your name on it.` / 放榜。在长榜上，找你的名字。<br>15.15–16.90 `An estimated 0.94% in Daoguang-era Zhejiang — a historical reference, not your personal odds.` / 道光浙江乡试，估算录取率 0.94%——历史参照，不是你的个人概率。 | 13.00 卷轴 whoosh + 32 连榜单 tick；14.25 明亮找名 ping + 轻印章；14.80 低沉钟 + sub + B♭ 小调紧张铺底；16.28 riser |
| 5 | 17.00–20.00 | **S5 结局 + 分数 + 榜** | 「落第」朱印 + 「榜外 / Outside the List」+ 「榜上无名，不等于没有名字。」+ 超过 63% 的考生（示例）+ 第 128 位 / 1,000（示例）+ 1,000 点带红点；科举分 630/1000 与五段分项条；金榜·同年榜：01 沈砚舟 921、02 周慕云 868、47 陈砚秋 742、128 你 630 · 榜外（高亮） | 17.12–18.38 `Your ending is earned.` / 结局，由你的表现决定。<br>18.48–19.92 `Score. Leaderboard. How many did you outrank?` / 科举分、金榜·同年榜——你超过了多少人？ | 17.00 结局大 hit + Dadd9；18.10–18.70 12 连上升分数 tick；19.10 上榜行小钟 arpeggio；19.55 “你”行 ping |
| 6 | 20.00–23.00 | **S6 片尾 CTA** | 片尾卡：考印 + 科举模拟 / KEJU SIMULATOR；核心句；红色 CTA「开始科举模拟 →」；链接「深读 · 金榜六章 / 来源与方法 / 完整宣传片 · 54 秒」；主视觉框；AI/史料/示例披露小字；Evan 署名；22.42–23.0 淡出 | （片尾卡本身即信息，不设字幕） | 20.00 Dadd9 解决 + 毛毡动机；20.55 CTA 印章/pop；21.00 微光；22.40–23.00 淡出 |

**顶部常驻**：左「考 · 科举模拟 · KEJU SIMULATOR」；右「开场预告 · OPENING TRAILER」+ 场景序号（`01 / 06 · 开场 · BRAND` … `06 / 06 · 入场 · YOUR TURN`）；底部 3 px 进度条（红金渐变）。

---

## 3. 逐场分镜

### S1 · 00:00–02:00 · 品牌 / BRAND

**画面** 深色雨夜底；右侧原创主视觉 `landing-keyart.svg`（1,000 点阵 + 红点 + 雨夜号舍 + 金榜长卷，与主题首页同一张主视觉）自右滑入并缓推；左侧：
- kicker `2D 历史模拟游戏 · A 2D HISTORICAL SIMULATION`
- 主字标 **科举模拟**（Noto Serif SC 900，168 px，逐字上浮）+ 朱印 **考**（0.55 s 砸落、轻微旋转回弹、画面 3 px 顿挫）
- **KEJU SIMULATOR**（Newsreader 500，字距 .19em）
- 细金线 → **一千人入场，一张榜定终身** / *One thousand candidates. One list.*
- 元信息 `5–15 分钟 / 4 个历史剧本 / 11 种结局 / 免费网页游戏`；`CURATED / DIRECTED BY EVAN · 2026 · 原创游戏美术，非历史图像`

**口径** 主视觉为**原创游戏美术**（非历史图像），画面右下/角标注明；主视觉中的「金榜」为游戏内长卷/殿试榜母题，不指乡试榜（见 S4 的桂榜区分）。

---

### S2 · 00:02–00:06 · 抽身 / THE DRAW

**画面** 深色底 + 恰好 **1,000** 个考生点（Canvas 40×25，抖动 ±7/±5 px，暖金与少量冷雨色；2.0–2.8 逐列亮起）。2.82 红点（第 497 个点）以光环 + 三圈扩散亮起 → 标签「● 红点 = 你 / 1 / 1,000 · 示意单位」。
3.28 左侧「抽考区」纸卡滑入：`清道光 · 浙江` / `Daoguang-era Zhejiang` / `乡试 · 解额 94 名` / `秋雨 · 文风盛 · 竞争烈`，朱印「抽」落定；右侧舆图卡滑入，3.48–4.88 推近浙江（origin 64% / 58.1%，1.0→1.32×），红针 + 「你的考区 · 浙江」标记在浙江红圈上；4.08「抽家世」纸卡：`平民` / `Commoner` / `初始银两 6 两` / `无师友 · 无门路 · 只改资源，不改中举线`，金褐印「签」。
5.12 左下红竖线 + **起点，并不相同。** / *The starting line was never level.*

**口径**
- **1,000 点为示意单位**（画面上「1 / 1,000 · 示意单位」；主视觉点阵不承担精确统计）。
- 舆图是**游戏用示意重构**（`keju-map-qing-daoguang-zhejiang.svg` 自带「示意重构 · 非测绘」「非历史疆界复原」标注）；浙江旁标「约 0.94%（估算）」。
- 家世「只改资源，不改中举线」与 GDD 一致；「初始银两 6 两」为平民档游戏化数值（路费另扣，见 GDD §5）。
- 抽考区/抽家世即 GDD 序章「抽身」；此片只展示结果，不展示签筒交互。

---

### S3 · 00:06–00:13 · 号舍九天 / NINE DAYS

**共用结构**：全幅号舍剖面（原创 900×600 SVG，铺到 1920×1280 并缓推 1.0→1.055×），上下/左右暗角；左侧：kicker `第二幕 · 号舍九天 / ACT II · NINE DAYS`、巨型日别字 + 英文、日期/场次、状态标签、HUD（体力 / 心神 / 卷面（带 60 完卷线刻度）/ 银两）、一句情境旁白；右上：九日进度（3 场 × 3 天，D1–D9，`入/正/出`）；右侧：行动/事件/应急卡或朱卷面板。
**切点与音频严格对齐**（6.00 / 7.10 / 8.20 / 9.30 / 10.40 / 11.50 / 13.00），0.075 s 交叉 + 画面缓推，形成游戏预告式硬切节奏。

| 时间 | 场景 | 画面要点 | 屏上文字要点 | HUD（游戏化示意） |
|---|---|---|---|---|
| 6.00–7.10 | **日** · `cell-day.svg` | 晨光斜入、暖纸与砖 | `日 DAY`；第 1 天 · 八月初八 · 入场日；`第一场 · 入场`；`初八甚热 · 更漏 15:00`；行动卡：写卷（选中，`卷面 +12 · 卷质 +18 · 体力 −10 · 心神 −7`）/ 歇息 / 饮食 | 体力 80 · 心神 78 · 卷面 12 · 银两 4 两 |
| 7.10–8.20 | **夜** · `cell-night.svg` | 一烛光池、邻火、檐滴 | `夜 NIGHT`；第 5 天 · 十二夜 · 夜凉；`第二场 · 正场夜`；`一烛 光池之外是冷的砖`；事件卡「夜凉」：添衣（选中，`银两 −2 · 体力 +4`）/ 硬撑（`体力 −6 · 心神 −3`）；浮字「银两 −2 · 体力 +4」 | 体力 58 · 心神 56 · 卷面 34 · 银两 4 两 |
| 8.20–9.30 | **雨** · `cell-rain.svg` | 斜雨叠层 + 两次轻微闪电（8.26 / 8.78）；檐滴、油布 | `雨 RAIN`；第 6 天 · 八月十三 · 出场日；`第二场 · 出场日`；`雨漏 游戏化事件`；应急卡「雨漏！」：移卷（选中，`卷面保住 · 卷质 −4`）/ 护烛 / 压油布；反应窗倒计时条；浮字「卷面 保住 · 卷质 −4 · 移卷成功」 | 体力 50 · 心神 48 · 卷面 46 · 银两 2 两 |
| 9.30–10.40 | **写卷** · `cell-write.svg` | 右侧朱卷面板（米白纸、朱丝栏、2 列竖排）；10 字「君子喻于义，小人喻于利」随运笔逐字落墨；运笔条（工笔 4 拍）笔锋进入「稳」区；10.0「稳」朱印落纸；浮字「卷面 +12 · 卷质 +28 · 稳 3/4」 | `写卷 WRITE`；第 8 天 · 八月十五 · 正场日；`第三场 · 正场`；`运笔 工笔 4 拍`；面板头 `朱卷 · 写卷 / VERMILION COPY`、`示例题目 · SPECIMEN PROMPT`、`四书题 · 示例`、题目「君子喻于义，小人喻于利。」、`运笔 · 工笔 4 拍`、`落笔 · STRIKE`、`稳` | 体力 38 · 心神 36 · 卷面 48 · 银两 2 两 |
| 10.40–11.50 | **应急** · `cell-night-low.svg` | 更暗夜号舍 + 移动暖灯（提灯扫过）；10.48 轻微镜头震动 | `应急 EMERGENCY`；第 8 天 · 十五夜 · 巡场；`第三场 · 正场夜`；`号舍应急 可挽回，不做手速地狱`；应急卡「巡场」：端坐勿动（选中，`临场 +6`）/ 抬头张望（`心神 −5 · 临场 −4`）；反应窗；浮字「临场 +6 · 心神 −2」 | 体力 36 · 心神 33 · 卷面 60 · 银两 2 两 |
| 11.50–13.00 | **九日格** · 深色底 | 3 行 × 3 天格子（D1–D9：入场日/正场日/出场日 + 日期 + 昼/夜 + 天气签：D1 热、D5 夜凉、D9 雨）；右侧结算卡「写卷 · 护烛 · 避雨 · 巡场 / 完卷线 60 ✓ / 交卷 → 弥封 → 放榜」；底注 | `三场 · 九天六夜 / Three sessions. Nine days. Six nights.`；第一场（初八·初九·初十）/ 第二场（十一·十二·十三）/ 第三场（十四·十五·十六）；`九天之后 · AFTER NINE DAYS`；`交卷 → 弥封 → 放榜 the list`；底注：日期与天气据道光二年壬午科《壬午日记》释读（初七/初八甚热、十二夜甚凉、十六雨）；雨漏、巡场、事件与 HUD 数值为游戏化示意 | 体力 36 · 心神 33 · 卷面 60 |

**口径与史实边界**
- **日期/天气**（有据，据 GDD 对道光二年壬午科《壬午日记》的释读）：D1 八月初八 入场日（初七/初八甚热）；D5 八月十二 正场日、其夜「十二夜甚凉」；D9 八月十六 出场日、十六雨。片中 D1 标「初八甚热」、D5 夜标「十二夜 · 夜凉」、九日格中 D5 标「夜凉」、D9 标「雨」。
- **游戏化事件/数值（已标注）**：D6（八月十三 · 出场日）的「雨漏」、D8 十五夜的「巡场」、日/夜行动与事件选项、HUD 数值、写卷题目「君子喻于义，小人喻于利」（标「示例题目 / SPECIMEN PROMPT」）均为游戏化/示意；底注已写明。**没有把 D6 雨漏写成有据天气**，九日格的天气签只标有据的三处（热 / 夜凉 / 雨）。
- 号舍场景为**原创场景示意，非历史图像**（SVG 内标题即写「原创场景示意，非历史图像」）；约 1.3–1.4 m²、九天六夜等有据信息在旧 54 秒片与主站中展开，本片不重复数字。
- 写卷/应急均按 GDD 的「可挽回、不做手速地狱」设计：应急有反应窗但以「稳」呈现；写卷用「稳」区与「稳 3/4」。

---

### S4 · 00:13–00:17 · 放榜 + 0.94% / THE LIST

**13.00–14.80 · 桂榜找名**
- 左：朱红竖牌「放榜 / THE LIST」；kicker `第三幕 · 放榜 / ACT III · THE LIST`；**桂榜**（140 px）；「浙江乡试榜 / Zhejiang Provincial List」；`取中 94 名 · 榜上 50 名示意 · 九月桂花开时放榜（本作压缩至考后）`。
- 右：黄纸长榜（`#EAD9A2`，木轴、卷边、竖纹），榜头：朱印「桂榜」+「浙江乡试榜」+ `乡试中举者称举人；第一名称解元 · 榜面为游戏内示意`，右上 `取中 94 名 / 50 listed · sample / 道光 · 浙江`；榜身 5 列 × 10 行 = **50 个拟名**（右起 01–10 … 左起 41–50），每名带府名；榜尾：`共 50 名 · 游戏内示意图，非完整榜单 / Not a real Golden List; names are fictional.`
- 交互演出：搜索框键入「陈砚秋」（13.34 / 13.46 / 13.58）；红框 13.70–14.06 依次扫过 08 胡清和 → 22 唐知非 → 36 郑梅屿 → **47 陈砚秋** 并锁定；14.22 红圈落定；14.24 左卡「FOUND · 第 47 名 / 陈砚秋 / 绍兴府 · 民籍 / 科举分 742 / 中举 · 桂榜第 47 名 · 拟名，非真实历史人物」+ 朱印「中举」。
- 左注：`榜上人名均为游戏化拟名；乡试榜称桂榜／乙榜，不叫金榜。 / All names are fictional; the provincial list was called the Gui List, not the Golden List.`

**14.80–17.00 · 0.94% 历史参照**
- 暗场叠入（长榜退为 ~1–2% 残影）；左：`历史参照 · HISTORICAL REFERENCE`；巨字 **≈ 0.94%**（0.00→0.94 计数）；`道光 · 浙江乡试 · 估算录取率 / Daoguang-era Zhejiang provincial exam · estimated pass rate`；三标签：**估算 ESTIMATE** / **非全国平均 NOT A NATIONAL AVERAGE** / **非个人概率 NOT PERSONAL ODDS**；脚注：`解额 94 名，按约一万人估算 —— 伍跃 2016。仅作历史参照与 1,000 点换算，不用于抽签，也不是本局中举率。`
- 右卡：`1,000 点里的历史参照 / 0.94% IN 1,000 DOTS`；Canvas 1,000 点中 9 个金点 + 光环；**1,000 人里约 9 人 / ≈ 9 in 1,000 · estimate**；`历史参照，不是本局中举率。能否中举，由表现分与中举线决定。`；`0.94% 不用于抽签 · 不是全国平均 · 不是清代平均`。

**口径（与 GDD §9.1 / 主站一致，画面上必须同时出现）**
- 0.94% = 道光浙江乡试的**估算**：解额 94 名，伍跃 2016「姑以录士一万人计算」；**不是实际应试数、不是全国平均、不是清代平均、不是个人概率、不是本局中举率、不用于抽签**。
- **不写**「一万人应试只取 94 人」；片中用「解额 94 名，按约一万人估算」与「1,000 人里约 9 人（1,000 点换算，估算）」。
- 0.94% 与 10,552 人（道光二年实录）不互换、不互算；本片不出现 10,552，避免误读。
- 桂榜 ≠ 金榜：乡试榜称桂榜／乙榜；金榜为殿试榜，同时是玩家榜品牌（见 S5）。
- 长榜 50 名、陈砚秋、742 分、「中举」均为**游戏内示例**（`示例 · SAMPLE`、`拟名，非真实历史人物`、`游戏内示意图，非完整榜单` 已在画面标注）。

---

### S5 · 00:17–00:20 · 结局 + 科举分 + 金榜·同年榜 / THE ENDING

**左（结局）**
- kicker `第三幕 · 结局 / ACT III · THE ENDING`；`ENDING 06 / 11 · 榜外 · 清道光浙江`。
- 朱印 **落第**（17.06 砸落）+ **榜外**（166 px）+ *Outside the List*。
- 金句：**榜上无名，不等于没有名字。** / *Not on the list ≠ no name.*
- **超过了 63% 的考生**（0→63 计数）；`第 128 位 / 1,000 个点里的你`；小字 `本局玩家 · 示例成绩，非历史`。
- 1,000 点带（50×20=1,000，9 金点 + 红点「你」+ 光环）；标签 `1,000 个点里的你 · YOUR DOT AMONG 1,000`。

**右（分数 + 榜）**
- 科举分卡：`科举分 · KEJU SCORE` / `示例成绩 · SAMPLE RUN`；**630 / 1000**（0→630 计数）；五段分项条：
  - 卷面 178/250、卷质 236/350、临场 124/200、身心与策略 52/100、结局 40/100（合计 630；表现分 P = 178+236+124+52 = **590 ＜ 中举线 730 → 榜外**；结局 +40）。
  - 说明：`表现分 P 590 ＜ 中举线 730 → 榜外；结局 +40。卷面尚可，身心与策略拖了后腿。`
- **金榜 · 同年榜**（*The Golden List · Same Year*）卡：右上 `玩家榜 · 借游戏之名 / FICTIONAL PLAYER BOARD · SAMPLE`；行：
  - `01 沈砚舟 [中举] 921`
  - `02 周慕云 [中举] 868`
  - `47 陈砚秋 [中举] 742`（与 S4 桂榜第 47 名 742 呼应）
  - `128 你 [YOU] [榜外] 630`（19.46 入场、19.55 高亮 ping；金边 + 暖光）
- 底注：`玩家榜，借游戏之名；历史金榜为殿试榜，乡试榜称桂榜。名次、分数与结局均为示例。` / `同分按完成时间 · 昵称或匿名`。

**口径**
- 「榜外」是 11 种结局之一（`xiangshi-fail`，GDD 编号 06/11）；**不把落榜写成个人失败，不卖惨、不嘲讽**；金句用 GDD 的「榜上无名，榜外有名字」意象。
- 「超过 X%」为**本局玩家**（非历史比较）；画面明确 `本局玩家 · 示例成绩，非历史`。
- 科举分五项与总和、P / 中举线关系自洽（178+236+124+52+40=630；P=590<730）。
- 「金榜 · 同年榜」为**玩家排行榜**（借游戏之名）；历史金榜为殿试榜；乡试榜称桂榜／乙榜——画面与脚注双标注。
- 1,000 点带与「第 128 位 / 1,000」为示意；「超过 63%」与 1,000 人里的位置不构成统计关系（分属玩家榜与 1,000 点示意），画面以「示例」统摄。

---

### S6 · 00:20–00:23 · 片尾 CTA / YOUR TURN

**画面** 深色底；右侧框装原创主视觉；左侧：
- kicker `轮到你入场了 · YOUR TURN TO STEP IN`
- 考印 + **科举模拟**（166 px，逐字上浮）+ **KEJU SIMULATOR**
- 细线 → **一千人入场，一张榜定终身。** / *One thousand candidates. One list.*
- 核心句：**它许诺人人可考，却注定绝大多数人落榜。** / *It promised anyone could sit — and was designed so that most would fail.*
- 主 CTA：红色按钮 **开始科举模拟 →**；旁注 `约 5–15 分钟 · 无需登录 · 可跳过教程 · 免费网页游戏` / `play/ · auto language · skip the tutorial`
- 三链接：**深读 · 金榜六章**（`/zh/exhibition/`）· **来源与方法**（`/zh/sources/`）· **完整宣传片 · 54 秒**（`/promo/`）
- 披露（小字）：`由 Evan 发起并主导，AI 协作者在其指导下参与制作；历史图像为公有领域或开放许可素材，非 AI 生成；配乐与音效为原创／衍生合成；0.94% 为历史估算，非个人概率、非全国平均；名次、分数与结局为示例。` + EN
- 主视觉图注：`原创游戏主视觉 · 非历史图像 / ORIGINAL GAME KEY ART — NOT A HISTORICAL IMAGE`
- 底：`科举模拟 / KEJU SIMULATOR · 开场预告 0:23 · CURATED / DIRECTED BY EVAN · 2026`
- 22.42–23.00 全画面淡出至黑；进度条走满。

> 片尾卡不设字幕：它本身就是信息（品牌、CTA、深读/来源/完整版入口、披露、署名）。**不写虚构 URL**，只写真实路径前缀 `/zh/exhibition/`、`/zh/sources/`、`/promo/`、`play/`。

---

## 4. 字幕表（与 SRT/VTT 一致）

| # | 时间码 | English（主） | 中文（副） |
|---|---|---|---|
| 1 | 00:00.42 → 00:01.94 | One thousand candidates. One list. | 一千人入场，一张榜定终身。 |
| 2 | 00:02.12 → 00:03.62 | One thousand candidates enter. You are one red dot. | 一千人入场。你，是其中一个红点。 |
| 3 | 00:03.82 → 00:05.82 | Draw your region. Draw your family. The starting line was never level. | 抽考区，抽家世——起点，从来并不相同。 |
| 4 | 00:06.18 → 00:08.02 | Nine days, six nights, three sessions — all in one cell. | 九天六夜，三场考试——都在这一格。 |
| 5 | 00:08.22 → 00:10.72 | Write, shield the candle, keep out the rain, face the patrol. | 写卷、护烛、避雨、应对巡场——每一刻都要取舍。 |
| 6 | 00:11.02 → 00:12.88 | After nine days, one list. | 九天之后，只有一张榜。 |
| 7 | 00:13.15 → 00:14.90 | The list goes up. Find your name on it. | 放榜。在长榜上，找你的名字。 |
| 8 | 00:15.15 → 00:16.90 | An estimated 0.94% in Daoguang-era Zhejiang — a historical reference, not your personal odds. | 道光浙江乡试，估算录取率 0.94%——历史参照，不是你的个人概率。 |
| 9 | 00:17.12 → 00:18.38 | Your ending is earned. | 结局，由你的表现决定。 |
| 10 | 00:18.48 → 00:19.92 | Score. Leaderboard. How many did you outrank? | 科举分、金榜·同年榜——你超过了多少人？ |

**字幕样式**（沿用旧 54 秒片）：底部居中米白纸卡（`#F8F2E3`，朱红顶边 3 px，细墨边 + 投影），英文 Newsreader 600 / 32 px 主行，中文 Noto Serif SC 600 / 24 px 副行；淡入 0.22 s、淡出 0.20 s；不遮挡关键信息（所有 HUD/卡片上方安全区 ≤ y 900；字幕卡位于 y≈942–1046）。片尾卡无字幕。

**外挂字幕**：`game-trailer.srt`（双语）、`game-trailer.en.srt`、`game-trailer.zh.srt`、`game-trailer.vtt`（WebVTT 双语 + 源说明）。烧录字幕与 SRT/VTT **同文同步**。

---

## 5. 声音设计（原创 / 衍生合成）

**母带** `assets/media/trailer/audio/game-trailer-cue.wav`（23.000 s · 48 kHz stereo 16-bit · 4.31 MB · **−15.5 LUFS** · true peak −4.4 dBTP · 0 clipped），由 **audio-engineer** 以 numpy 程序化合成；预览 `game-trailer-cue.mp3`（192 kbps）；`trailer-sfx/` 含 10 个预告 hit + 31 个游戏 SFX 拷贝；完整同步表见 [`CUE_SHEET.md`](assets/media/trailer/audio/CUE_SHEET.md)。
**语汇**：沿用原 54 秒配乐（`assets/video/score.wav`）的毛毡钢琴、暖铺底、低音持续、非谐钟、纸/木/笔/雨/心跳；**无古筝/笛子/五声音阶套曲、无史诗战鼓、无采样、无曲库、无 AI 音频**。
**结构**：D 小调冷开场 → D 大调（6.0 日，120 BPM）→ Dm（7.1 夜）→ B♭（8.2 雨 + 远雷）→ F（9.3 写卷 + 落笔 ×4）→ Asus4（10.4 应急 tick-tock）→ A（11.5 九日格 + riser）→ Dsus4 悬置（13.0 放榜）→ Dadd9 暖光（14.25 找到名字）→ B♭ 小调暗色（14.80 0.94% 低钟 + sub）→ Dadd9 回归（17.0 结局）→ 分数 tick（18.1–18.7）→ 榜单 arpeggio（19.1）→ “你”行 ping（19.55）→ Dadd9 解决 + 毛毡动机（20.0–22.3，CTA 印章 20.55）→ 22.40–23.00 淡出。
**与画面的对齐**：全部重音落在切点/出场点上（0.00 / 0.55 / 2.00 / 2.85 / 3.25 / 4.55 / 5.90 / 6.00 / 7.10 / 8.20 / 9.30 / 10.40 / 11.50 / 12.20 / 12.97 / 13.00 / 14.25 / 14.80 / 17.00 / 18.10 / 19.10 / 19.55 / 20.00 / 20.55 / 22.40 / 23.00）。片头无前导静音；片尾平滑淡出。
**混流**：`game-trailer-cue.wav` 直接混入（AAC 192 kbps / 48 kHz stereo），**不再做响度归一**；如需平台 −14 LUFS，整体 +1.5 dB 以内即可。成片音轨实测见 `docs/handoff-game-trailer.md`。

---

## 6. 素材来源与权利

| 素材 | 来源 | 性质 / 许可 |
|---|---|---|
| 主视觉 `landing-keyart.svg` | `site/src/assets/visual/game/`（本项原创） | 原创游戏美术；非历史图像；项目自有 |
| 号舍日/夜/雨/写卷/夜巡 `cell-*.svg` | `site/src/play/assets/art/cell/`（scene-artist 原创生产资产） | 原创场景示意；非历史图像；项目自有 |
| 舆图 `map-daoguang.svg` | `site/src/play/assets/art/map/profiles/keju-map-qing-daoguang-zhejiang.svg`（scene-artist 原创） | 原创示意重构（非测绘、非历史疆界复原）；自带口径标注 |
| 榜、HUD、朱卷、金榜·同年榜、结局卡等界面 | `game-trailer.html` 内 HTML/CSS 排版（榜名与分数为示例） | 原创排版；拟名非真实历史人物；游戏化示意 |
| 字体 | `noto-serif-trailer.woff`（从 OFL Noto Serif SC 重新子集，覆盖本片全部字符，含「桂」）；`newsreader.woff`、`ibm-plex-mono.woff`（沿用 promo 子集） | OFL；许可文本见 `assets/media/fonts/OFL-*.txt` |
| 声音 | audio-engineer 程序化合成（`game-trailer-cue.wav` + `trailer-sfx/`） | 项目原创；无采样、无版权素材、无 AI 音频 |
| 历史图像 | **本片未使用任何历史图像** | —；不存在 AI 生成历史图像 |

**明确不用**：AI 生成历史图像 / 伪史料图 / 龙凤祥云红金渐变 / 版权游戏资产 / 外部 CDN 字体 / 真实人物肖像。人物均为原创剪影（非肖像）；榜名全部虚构。

**旧片保留**：`golden-list-promo.mp4`（54.4 s）、`golden-list-promo.{srt,vtt,en.srt,zh.srt}`、`assets/poster.*`、`assets/media/stills/*`、`transcript.md`、`storyboard.md` 均**未改动**；新预告文件独立命名 `game-trailer.*`。

---

## 7. 制作与复现

```bash
# 1) 源时间轴：浏览器打开 promo/game-trailer.html（自动播放预览；?t=12.5 定格；?capture=1 逐帧模式）
# 2) 逐帧截取（Chrome headless + CDP，1920×1080，30 fps，690 帧）
node promo/assets/media/trailer/tools/capture_trailer.mjs --frames --fps 30 --out promo/assets/media/trailer/frames/f30
# 3) 编码（H.264 High + AAC-LC 48k stereo 192k，faststart）
FF=../.tools/imageio_ffmpeg/binaries/ffmpeg-macos-aarch64-v7.1
"$FF" -y -framerate 30 -i promo/assets/media/trailer/frames/f30/f_%05d.jpg \
  -i promo/assets/media/trailer/audio/game-trailer-cue.wav \
  -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p -profile:v high -level 4.1 -g 60 -bf 2 \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv \
  -c:a aac -b:a 192k -ar 48000 -ac 2 -movflags +faststart -shortest \
  promo/assets/video/game-trailer.mp4
# 4) 关键帧：--stills "1.75,2.85,4.9,6.8,7.9,8.9,10.25,11.2,12.7,14.6,15.9,19.7,21.8"
# 5) 字体子集：从 /tmp/fonts/NotoSerifSC.ttf 以页面全部字符重新生成 noto-serif-trailer.woff
```

**确定性**：`game-trailer.html` 无 CSS transition/animation、无 `Math.random`、无时间依赖状态；所有画面由 `window.setTime(t)` 与 `hash(i)` 决定，逐帧可复现。`?capture=1` 时禁用预览控件与音频；`window.__FILM_READY__` 在字体、图片、预渲染（0–23 s / 0.5 s 步长）完成后置位。
**预览**：直接打开 `promo/game-trailer.html` 可播放（Space 播放/暂停、←/→ 跳 1 s、R 重播、M 静音、点击画面切换；`?t=` 定格；音频自动尝试同步，被浏览器拦截时静音播放）。成片内已含进度条；跳过/进度/声音由首页 film layer 与 `/promo/` 播放器提供。

---

## 8. 可跳过 / 进度 / 字幕 / 声音（播放层）

- **主题首页开场层**（`site/src/templates/pages.mjs` + `app.js`，由 web-redesign 实现）：`game-trailer.mp4` 存在后构建自动切换 primary；运行期 `HEAD` 检测失败回退 `golden-list-promo.mp4`；默认静音、播放/暂停、进度条、时间、声音开关、跳过片头（✕）、Esc、结束时 CTA「开始科举模拟 / 重看 / 返回」。
- **`/promo/` 新预告播放器**（本次新增，`#trailer` 区块）：进入视野后**默认静音自动播放**（`prefers-reduced-motion` 时不自动播，显示大播放键）；播放/暂停、进度拖动、时间、声音开关、**跳过预告 · 看完整片 ↓**、点击画面切换；结束覆盖层给「开始科举模拟 / Start in English / 重看预告」；无 Range 的静态服务器会自动转 Blob 以便拖动。**原 54 秒播放器与下载不变**。
- **字幕**：烧录 + SRT/VTT；首页层与 `/promo/` 均标注「字幕：中英内嵌」。
- **声音**：两份播放器均默认静音；不自动带声播放；可随时开/关；成片音轨 −15.5 LUFS。
- **reduced-motion**：`/promo/` 不自动播放；影片本身为线性 23 s 视频（用户主动播放）。
- **移动端**：`/promo/` 1440 与 390 实测无横向溢出（见 handoff）；播放器控件在 390 自动换行。

---

## 9. 关键帧与文件清单

**成片与源**
- `promo/assets/video/game-trailer.mp4`（23.0 s · 1920×1080 · 30 fps · H.264 + AAC）
- `promo/assets/video/game-trailer.srt` / `.en.srt` / `.zh.srt` / `.vtt`
- `promo/game-trailer.html`（确定性时间轴；独立预览）
- `promo/assets/media/trailer/`：`poster.jpg`；`art/`（9 个原创 SVG 快照）；`fonts/noto-serif-trailer.woff`；`audio/`（cue wav/mp3、CUE_SHEET、trailer-sfx/、report）；`tools/capture_trailer.mjs`。**逐帧 JPG（690 帧，约 198 MB）为中间产物，编码后已按 lead 要求删除**；需要重编码时用 `capture_trailer.mjs` 重新截取即可（约 5–6 分钟）。
- `promo/game-trailer-storyboard.md`（本文件）· `docs/handoff-game-trailer.md`（交接与自测）
- 实测：`ffmpeg -i` → 23.00 s / 1920×1080 / 30 fps / H.264 High yuv420p / AAC-LC 48 kHz stereo；全片解码 690 帧 0 error；`moov` 位于文件头（faststart）；成片音轨 −15.5 LUFS、true peak −4.3 dBFS
- `screenshots/v2/trailer-*.jpg`（关键帧）`screenshots/v2/trailer-contact-sheet.jpg`

**关键帧（`screenshots/v2/`）**

| 文件 | 时间 | 内容 |
|---|---|---|
| `trailer-01-brand.jpg` | 01.75 | 品牌：科举模拟 / KEJU SIMULATOR + 一千人入场，一张榜定终身 |
| `trailer-02-dots-you.jpg` | 02.95 | 1,000 点 + 红点「你」 |
| `trailer-03-draw-map.jpg` | 04.90 | 抽考区 · 抽家世 + 浙江舆图 |
| `trailer-04-cell-day.jpg` | 06.80 | 号舍 · 日 / 写卷行动 |
| `trailer-05-cell-night.jpg` | 07.90 | 号舍 · 夜 / 夜凉 |
| `trailer-06-cell-rain.jpg` | 08.90 | 号舍 · 雨 / 雨漏应急 |
| `trailer-07-write.jpg` | 10.25 | 写卷 · 运笔 + 朱卷 |
| `trailer-08-patrol.jpg` | 11.20 | 巡场应急 |
| `trailer-09-nine-days.jpg` | 12.70 | 三场 · 九天六夜 |
| `trailer-10-guilist.jpg` | 14.60 | 桂榜找名（第 47 名 陈砚秋） |
| `trailer-11-094.jpg` | 15.90 | ≈0.94% 历史参照 + 估算/非全国平均/非个人概率 + 1,000 里约 9 人 |
| `trailer-12-ending.jpg` | 19.70 | 榜外 + 科举分 630 + 金榜·同年榜 + 超过 63% |
| `trailer-13-cta.jpg` | 21.80 | 片尾 CTA：开始科举模拟 → / 深读 / 来源 / 完整版 54 秒 |

---

## 10. 已知限制与后续

1. **画面素材来自已批准的游戏美术/风格帧生产 SVG，而不是 `/play/` 实时游戏截图**：制作时游戏 SPA 仍在搭建（`site/src/play/` 的 index 尚为占位）。本片使用的号舍、舆图、主视觉均为进入游戏的**生产资产**（scene-artist / art-director 产出），UI（HUD、事件卡、朱卷、榜、结局、排行榜）按 GDD/风格帧在片中排版本地重绘。待 `/play/` 可稳定截图后，可按同一时间轴把 S2–S5 替换为真实游戏截图重渲（工具与时间轴不变）。
2. **示例数据**：榜名（陈砚秋等 50 人）、742 / 630 分、第 128 位、超过 63%、第 47 名均为示例；成片中已多处标「示例 / SAMPLE / 拟名 / 游戏化示意 / 非历史」。若游戏实现后的示例数值/榜名不同，建议同步更新 S4/S5 与 storyboard。
3. **D6 雨漏为游戏化事件**：有据天气为初七/初八甚热、十二夜甚凉、十六雨；片中用 D1 热、D5 夜凉（十二夜）、D9 雨（九日格）。D6 雨漏与 D8 巡场为游戏化事件并已加注；若审校要求严格只呈现有据天气，可将雨漏移至 D9 并调整九日格，但会与音频 8.2 s 的雨/雷点位及时间顺序冲突，需一并重排。
4. **1,000 点与 9 金点**：点阵与 9 金点为示意/四舍五入（1,000×0.94%≈9），不构成统计样本；0.94% 本身为估算。
5. **无 ffprobe**：环境仅有同源 `ffmpeg 7.1`（imageio-ffmpeg），实测用 `ffmpeg -i` + 全片解码校验替代；规格数据见 handoff。
6. **音频**：由 audio-engineer 以锁定切点合成；未做平台响度归一（−15.5 LUFS / TP −4.4 dBTP）。若平台要求 −14 LUFS，可整体 +1.5 dB 后重混（峰值仍 ≤ −0.5 dBFS）。
7. **旧 54 秒片不动**：`golden-list-promo.*`、旧 poster、旧 stills、旧字幕、`transcript.md`、`storyboard.md` 均保持原样；本片在 `/promo/` 以新 `#trailer` 区块置顶，旧片保留为「完整宣传片 / 系统总览」。

---

*科举模拟 / KEJU SIMULATOR — opening trailer 0:23 · Curated / Directed by Evan · 2026 · 原创游戏美术与排版界面；无 AI 生成历史图像；配乐与音效为原创/衍生合成。*
