# 金榜 / The Golden List — 宣传片分镜与制作脚本

**片长** 54.40 s · **画幅** 1920×1080（16:9）· **帧率** 30 fps（1,632 帧）· **编码** H.264 High + AAC 48 kHz stereo · **成片** 17.3 MB（CRF 24，约 2.35 Mbps；−15.6 LUFS，true peak −1.4 dBFS）  
**旁白** 无 · **字幕** 中英双语烧录（英文主、中文副）+ 外挂 SRT/VTT · **声音** 原创合成（numpy，无采样、无版权音乐）  
**署名** A digital exhibition by Evan · Curated by Evan · 2026  
**源文件** [`film.html`](film.html)（确定性时间轴，`window.setTime(t)`）· [`tools/make_audio.py`](tools/make_audio.py) · [`tools/capture_film.mjs`](tools/capture_film.mjs)  
**成片** [`assets/video/golden-list-promo.mp4`](assets/video/golden-list-promo.mp4)

> 设计原则：**没有旁白，字幕就是叙述；每一个数字都带着口径。** 画面只用三类材料：真实档案图像（公有领域 / 开放许可）、站点真实画面、原创排版与动画。不使用 AI 生成的历史图像，不伪造朱卷、金榜或圣旨。

---

## 0. 叙事弧：一台机器的许诺与代价

| 段落 | 时间 | 问题 | 观众感受 | 主色 |
|---|---|---|---|---|
| ① 片名 / 1,300 年 | 0.0–6.2 | 这是什么？ | 庄重、好奇 | 宣纸 + 墨 + 朱 |
| ② 许诺：人人可考 | 6.2–14.2 | 它许诺了什么？ | 温暖、开放、被邀请 | 暖纸 + 朱红 |
| ③ 落榜：绝大多数人 | 14.2–22.2 | 代价是什么？ | 收紧、幽闭、心跳 | 墨黑 + 朱红 |
| ④ 五道闸门 / 号舍 | 22.2–34.6 | 机器怎么筛人？ | 机械、精确、震动 | 墨黑 → 宣纸 |
| ⑤ 档案 / 1904 大金榜 | 34.6–42.4 | 谁被留下？ | 敬畏、克制、反省 | 暖纸 + 金 |
| ⑥ 1905 / 逻辑仍在 | 42.4–49.4 | 结束了吗？ | 静默、重击、余震 | 墨黑 + 朱 |
| ⑦ 片尾 | 49.4–54.4 | 去哪里？ | 温暖、开放、邀请 | 宣纸 + 朱 |

核心句在片中拆成两拍，跨场景闭合：  
**“It promised that anyone could sit the exam— / —and was designed so that most would fail.”**  
**“它许诺人人可考， / 却注定绝大多数人落榜。”**

---

## 1. 分镜表

### ① 00:00.0–00:06.2 · 片名：一场持续一千三百年的考试

**画面** 宣纸底、朱红竖格（朱卷格）、四角细框与 「榜」印。左侧：`A DIGITAL EXHIBITION · 一场数字特展` → 巨字 **金榜** → 竖印 **及第**（2.04 s 落下）→ `THE GOLDEN LIST` → `一场持续一千三百年的考试 · A 1,300-Year Exam That Shaped China` → `605 — 1905 / Curated by Evan · 2026`。右侧：竖向时间轴自 605 画至 1905，大数字 **1,300** 自 0 滚动计数，`年 / Years`、`从隋唐之际到 1905`、口径脚注 `传统上以 605 年为起点，学界仍有争论。`

**字幕 1**（1.20–5.60）  
EN: For 1,300 years, one examination turned study into power.  
ZH: 一千三百年里，一场考试把读书变成权力。

**声音** 纸面 whoosh（0.02）；D 调低音 drone 进入（0.10）；毛毡钢琴动机 D3–A3–D4–F4（0.62–1.68）；26 次计数器细响（1.30–2.60）；**印章落下** 2.10；钟形泛音 2.12；3.05 收束。  
**素材** 无历史图像；全部原创排版。字体 Noto Serif SC / Newsreader / IBM Plex Mono（OFL）。

---

### ② 00:06.2–00:14.2 · 许诺：人人可考

**画面** 暖纸与右侧光晕。左侧：`I · THE PROMISE · 许诺`；大字 **人人可考**（“可考”朱红）；英文斜体 *Anyone may sit.*；细线；正文 `把读书、考试、做官，连成一条看得见的路。` / *One exam joined study, examination and office into a single visible road.*  
右侧：真实木刻版画 **《号舍中的考生》**（清代，讽刺画，公有领域，Wikimedia Commons）装裱为纸版，慢推近；两条竖排诗笺从右滑入：**朝为田舍郎 / 暮登天子堂**（《神童诗》），旁边标注 `理想图景，不是统计。 / An ideal image, not statistics.`；圆印 **一纸功名** 于 10.76 s 盖下。

**字幕 2**（6.80–13.80）  
EN: It promised that anyone could sit the exam—  
ZH: 它许诺人人可考，

**声音** 翻纸 6.10；D 大调色彩 pad（D–A–D–F♯–A）；毛毡钢琴上行琶音 A3–D4–E4–F♯4–A4…（6.55–12.75）；诗笺滑动 9.22 / 9.58；圆印 10.80；高频微光 11.20；13.35 低弦渐起、转小调。  
**口径** 木刻为讽刺画，非写实记录；《神童诗》为理想图景而非统计。两处均在图注/画面明示。

---

### ③ 00:14.2–00:22.2 · 落榜：绝大多数人

**画面** 墨黑底、细朱格暗纹、强暗角。左侧：`II · THE TRAP`；巨字 **绝大多数人**（米白）/ **落榜。**（朱红）；*Most would fail.*；引文 `“这不是一间书房，而是一只装人的格子。”` / *“This was not a study. It was a box for a person.”*（第二章《五道闸门》）。  
右侧：真实木刻《号舍中的考生》置于“号舍”窗口内，画面缓慢推近；六道黑木闸板依次合拢（三对竖板 15.5 / 16.0 / 16.5，上板 17.0，下板 17.5），留下窄缝；18.0 s 红色尺寸线标出 `≈ 1.3–1.4 m² · 一间号舍 / one cell`。图注：`明代木刻版画（1604/1605，讽刺画）· 公有领域 / Ming woodcut (1604/1605, satirical) · Public domain`。

**字幕 3**（14.80–21.60）  
EN: —and was designed so that most would fail.  
ZH: 却注定绝大多数人落榜。

**声音** D 小调 drone + 低弦；木刻压印闷响 14.78；六次闸板落位 15.50–18.00（左右交替）；**心跳** 自 14.55 起 64→80 BPM 渐强；低弦 riser 18.6；whoosh 21.55；22.06 闸门重击（与切镜同步）。

---

### ④ 00:22.2–00:28.6 · 五道闸门与 0.94%

**画面** 墨黑底、五座并排闸门（01 童试 Entry / 02 科考 Qualifying / 03 乡试 Provincial / 04 会试 Metropolitan / 05 殿试 Palace）。每门 10×10 共 100 枚“考生”圆点自上方浮现；闸门落下时圆点被筛落：  
- **童试**：全部空心化，显示 `?`、`无可靠全国统计 / No reliable national rate`、`史料不足 · sources are silent`；  
- **科考**：10 枚通过，`≈10% · 明代平均 / Ming average`（郭培贵 2006）；  
- **乡试**（红色主门）：1 枚通过，**0.94%**，`道光 · 浙江乡试 / Daoguang-era Zhejiang, not a national average`（据伍跃 2016）；  
- **会试**：9 枚通过，`≈8.6% · 明代平均`（郭培贵 2006）；  
- **殿试**：100 枚全部保留转为金色，`只排名 / 不黜落 / Ranks only — no elimination`（明清）。  
底部脚注：`数字出自不同时代与考区，不是同一批人的漏斗，不能连乘为个人概率。 / Figures come from different periods and regions; they are not one cohort and cannot be multiplied into a personal probability.`

**字幕 4**（22.80–28.20）  
EN: Five gates stood between a candidate and a degree. In Daoguang-era Zhejiang: 0.94%.  
ZH: 从童生到进士，要过五道闸门；道光浙江乡试，录取率 0.94%。

**声音** 100 BPM 机械棘轮脉冲（22.25–28.1）；D–F 小二度拨弦动机；五次木闸声 23.65 / 24.15 / 24.65 / 25.15 / 25.65（乡试门重击 + 低钟 110 Hz + 低频 sub）；落点颗粒声 23.9–27.8；whoosh 27.85；翻纸 28.35。  
**口径** 五门数据来自不同时代与考区，不可连乘；乡试 0.94% 为道光浙江一省案例，不是全国平均；殿试自 1057 年后不黜落、明清只排名。画面与旁注均写明。

---

### ⑤ 00:28.6–00:34.6 · 江南贡院：20,644 间号舍

**画面** 宣纸底。画布实时绘制 **恰好 20,644 个格子**（142 列 × 145 整行 + 末行 54 格），自左向右成墙；左栏大字 **20,644** 同步自 0 计数，`间号舍 / examination cells at its height`；`每一格，是一间号舍；每一间，约 1.3–1.4 平方米。`；两块数据牌 `≈ 1.3–1.4 m² 每间 / each cell`、`九天六夜 / 三场，每场三天`；`吃喝拉撒睡，都在这一格里。`；来源 `南京中国科举博物馆（鼎盛时）`。  
其中一格变朱红并加圈；右侧纸版放大图：真实木刻《号舍中的考生》，标注 `1 / 20,644 · 其中一间 · 约 1.3–1.4 m²`，图注注明讽刺画与公有领域。

**字幕 5**（29.20–34.20）  
EN: At Jiangnan’s height: 20,644 cells, each about 1.3–1.4 m². Nine days and six nights.  
ZH: 江南贡院鼎盛时，20,644 间号舍，每间约 1.3–1.4 平方米；九天六夜。

**声音** 翻纸 28.58；空灵 pad（D–A–D–E–A）；48 次算盘式细响随计数（28.95–30.65）；毛毡钢琴动机；计数锁定 30.65（低击 + 轻钟）；纸版滑入 30.18；翻页 34.25 / 34.42。  
**口径** 20,644 为江南贡院鼎盛时数量（南京中国科举博物馆）；1.3–1.4 m² 为约数；三场、每场三天、共九天六夜；画面格子为精确 20,644 个抽象标记。

---

### ⑥ 00:34.6–00:42.4 · 被留下的纸：8,235 份朱卷与 1904 大金榜

**画面** 暖纸 + 淡金。标题 `被留下的纸 / The papers that remained`；左侧真实档案：**《清代殿试试卷（吴祖椿）· 履历与名次页》**（杭州国家版本馆藏；摄影 CatOnMars，CC BY 4.0，Wikimedia Commons），可见曾祖、祖、父三代与名次；图注完整署名。  
右侧：**8,235** 份朱卷（滚动计数），`《清代朱卷集成》420 册`；重点提示 `档案主要保存成功者：落榜者、女性与非精英几乎缺席。`；**1904** `甲辰科 · 最后一场科举`；`大金榜 · 1,636 × 86 cm · 满汉合璧`；按 1,636:86 比例展开的 860×45 px 金榜带，笔迹为抽象标记（标注“非真实姓名”）；`2005 年入选《世界记忆名录》`。

**字幕 6**（35.40–42.00，两行）  
EN: The archive mostly kept the winners: 420 volumes, 8,235 vermilion papers— / and, in 1904, one last Golden List.  
ZH: 档案主要留下了成功者：420 册、8,235 份朱卷；1904 年，最后一张大金榜。

**声音** 翻纸 34.64；暖 pad（D–A–C–F–A）；“档案动机” F4–A4–E4–D4–A3–C4–D4；22 次细响；金榜带展开：高 shimmer + 暖金 pad + 低击（38.62–39.08）；40.35 起 B♭ 小调阴影（“缺席者”）；41.35 低弦渐起；**42.48 大钟**（1905）。  
**口径** 8,235 份 / 420 册为《清代朱卷集成》；“主要保存成功者”是档案偏差，不是全部；1904 甲辰科为末科；大金榜尺寸与满汉合璧、2005 入选世界记忆名录据中国第一历史档案馆著录；金榜带为比例示意，不是名单复刻。

---

### ⑦ 00:42.4–00:49.4 · 1905：考试结束了，逻辑没有

**画面** 墨黑底、五道暗金竖线（五道闸门的余影）。  
前半：巨字 **1905** + 朱红 **09.02**；`光绪三十一年八月初四 · 2 September 1905`；`丙午科即 1906 年；1904 甲辰科为末科。`；右侧竖排上谕原文：**著即自丙午科为始，所有乡会试一律停止，各省岁科考试亦即停止。** 上方朱线；下署 `—— 光绪三十一年八月初四上谕（1905-09-02）` 与英译（translation ours）。  
后半（45.2 s 起，上谕与 1905 后退淡出、上移）：大字 **考试结束了。** / *The exam ended.* → **考试的逻辑没有。**（“没有”朱红）/ *The exam’s logic did not.*（“did not”朱红）。右侧：`逻辑仍在 / THE GRAMMAR REMAINS`：**配额 QUOTA · 出身 FAMILY · 公平感 FAIRNESS · 落榜 FAILURE**，逐条出现。

**字幕 7**（43.20–48.60）  
EN: On 2 September 1905, an edict ended an examination roughly 1,300 years old.  
ZH: 1905 年 9 月 2 日，一道上谕结束了延续约一千三百年的科举。

**声音** 42.48 大钟（非“中国锣”刻板音色：非谐泛音钟体）+ 低频 sub；42.72 纸卷展开；上谕卷轴木轴声 43.05 / 43.32；45.32 “考试结束”低频下坠；**46.42 心跳回归**（46.42 / 47.36 / 48.32 / 49.28）与 D–F 机械动机；低弦渐起；49.12 whoosh 接片尾。  
**口径** 上谕为光绪三十一年八月初四（1905-09-02），自丙午科（1906）起停止；1904 甲辰科为末科。英译为展方自译（translation ours）。

---

### ⑧ 00:49.4–00:54.4 · 片尾：Enter the exhibition

**画面** 宣纸底、朱格与暖光、印章 **及第** 再次落下（50.20）。  
中央：`A DIGITAL EXHIBITION · 一场数字特展`；**金榜** / **THE GOLDEN LIST**；`一场持续一千三百年的考试 · A 1,300-Year Exam That Shaped China`；**A digital exhibition by Evan**；`CURATED BY EVAN · 2026`；深墨按钮 **Enter the exhibition →** 与 `/` 路径框；`从展览首页进入 · 中文 /zh/ · English /en/`、`Opens at the site root and detects your language.`；核心句 `它许诺人人可考，却注定绝大多数人落榜。` / *It promised that anyone could sit the exam—and was designed so that most would fail.*  
左右两侧：**真实站点画面**装裱为纸版照片 —— 左：展览首页（`01 展览首页 Home`）；右：五道闸门交互（`02 五道闸门 The Five Gates`），分别在 50.98 / 51.18 滑入。  
底部：`六章 · 三个交互 · 约 12 分钟 · 一份可核查的来源表`；披露 `由 Evan 发起并主导，AI 协作者在其指导下参与制作；历史图像为公有领域或开放许可素材（非 AI 生成）；声音为原创合成。/ Initiated and directed by Evan, with AI collaborators contributing under his direction. Historical images are public-domain or open-licensed, not AI-generated; original sound design.`

**字幕** 无（片尾信息即字幕；不写虚构 URL，只提示站点根路径 `/` 与真实路径 `/zh/`、`/en/`）。

**声音** Dadd9 解决（D–A–D–F♯–A–E）；毛毡钢琴 D4–A4–F♯4–D5–A3–D4–F♯4（49.80–53.05）；轻钟 49.95；**印章** 50.24；微光 50.70；心跳渐缓（50.35 / 51.35 / 52.40 / 53.40）；53.4–54.4 淡出。  
**素材** 站点真实截图（`promo/frames/site/`，由 `site/dist` 实拍）；无外部图片。

---

## 2. 制片流程（可复核）

1. **分镜/字幕脚本**（本文件；`transcript.md` 为逐句文字稿）。
2. **声音设计**：`python3 promo/tools/make_audio.py promo/assets/video/score.wav` —— numpy 从零合成 48 kHz 立体声 WAV；现场无任何采样/循环/版权音乐。
3. **画面**：`promo/film.html` 单页时间轴；所有动画由 `window.setTime(t)` 计算（无 CSS transition/animation、无 `Math.random`、无系统时钟），30 fps 逐帧确定性渲染。
4. **截帧**：`node promo/tools/capture_film.mjs --frames --fps 30 --out promo/frames/f30` —— bundled Node 24 + 系统 Chrome 无头模式 + CDP，1920×1080、1,632 帧 JPEG（q92）。
5. **编码**：ffmpeg（`imageio_ffmpeg` 7.1）H.264 High / yuv420p / bt709 / CRF 24（约 2.35 Mbps）+ AAC 192 kbps 48 kHz stereo；`loudnorm I=-16 LUFS, TP=-1.5`；`+faststart`；成片 17.3 MB。
6. **字幕**：烧录进画面；另导出双语 `.srt`、`.en.srt`、`.zh.srt`、`.vtt` 与 `transcript.md`。
7. **核查**：逐镜截图核对字形（自制 OFL 子集含全部用字）、数字口径、字幕换行、对比度、安全区、淡入淡出与声音对位；`ffmpeg` 复测时长/分辨率/帧率/音频流/响度。

## 3. 视觉与字体

- 色板与站点一致：纸 `#F0E6D0`、墨 `#1A1713`、朱 `#A63B2A` / 深朱 `#7E2A20`、金 `#B98A42`、米白 `#F8F2E3`。
- 字体：Noto Serif SC（中文标题/正文）、Newsreader（英文标题/正文/斜体）、IBM Plex Mono（年代、编号、数据、标签）；全部 OFL，自托管于 `assets/media/fonts/`，附 OFL 文本；为宣传片/宣传页重新生成含全部用字的 WOFF 子集（`tools/build_promo_fonts.py`）。
- 字幕条：米白纸卡、朱红上边、徽章式阴影；英文 33 px / 中文 25 px，居中、底部安全区（距底 38 px，宽 ≤1680 px），在深浅场景均保持高对比；字幕出现/退场各约 0.25 s 淡入淡出。
- 无闪烁、无频闪、无快速运动；整体运动为缓动推近、滑入、落印、闸门合拢与落点，符合 `prefers-reduced-motion` 精神（影片为用户主动播放；宣传页不自动播放视频）。

## 4. 许可与署名

- 历史图像：`exam-cell.webp`（清代木刻，公有领域，Wikimedia Commons）；`wu-zuchun.webp`（杭州国家版本馆藏，摄影 User:CatOnMars，CC BY 4.0，Wikimedia Commons）。详见站点 `sources` 页图像许可。
- 站点截图：本项目自产（`site/dist`），仅用于本宣传片与宣传页。
- 声音：`make_audio.py` 原创合成，无第三方采样/音乐；可随项目以同许可复用。
- 字体：Noto Serif SC、Newsreader、IBM Plex Mono（SIL Open Font License 1.1；`assets/media/fonts/OFL-*.txt`）。
- 文本与数字口径以站点六章与来源页为准；本片不引入站点之外的新史实。
- AI 协作披露：片尾卡明示“由 Evan 发起并主导，AI 协作者在其指导下参与制作”；主站 About/Sources/Promo 有完整披露。历史图像为公有领域/开放许可素材（非 AI 生成）；声音为原创合成。
- 用词同步：与主站一致，采用 `Grand Golden List`（1904 大金榜）与 `China National Archives of Publications and Culture (CNAPC), Hangzhou branch`（杭州国家版本馆）。
