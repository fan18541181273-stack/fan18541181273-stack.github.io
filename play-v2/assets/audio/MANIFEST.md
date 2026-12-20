# 《科举模拟 / KEJU SIMULATOR》游戏音频资产清单 · MANIFEST

> 目录：`site/src/play/assets/audio/`（游戏内相对路径 `assets/audio/`） · 版本 1.0 · 2026-12-18 · 维护：audio-engineer
> **全部原创程序化合成（numpy）**：无采样、无曲库、无第三方录音、无 AI 生成音频。完整可复现源码在 `_src/`。

## TL;DR

- **运行文件：45 个 MP3 + `manifest.json`**，合计 **2857 KB（2.79 MB）** = BGM 4 段 1644 KB + 环境 7 段 778 KB + SFX 34 个 434 KB。
- 预算对照 GDD §12.6：音乐 ≤2.5 MB（实际 1.64 MB ✅）、SFX ≤1.2 MB（实际 0.43 MB ✅）、总量目标 <2–3 MB（实际 2.79 MB ✅）。
- **游戏接入只需三样**：`assets/audio/manifest.json`（键别名/循环/类别/增益/用途）+ 同名 MP3 文件；缺失或解码失败时静默回退到 `js/audio.js` 内置合成（已与 game-engineer 的 `window.KJA` 对齐）。
- 默认**不自动带声**：首次用户手势后才播放；常驻静音（`M`）、音效/音乐可分别关闭并持久化；全部音效有视觉等价。
- 自动 QC：**56 通过 / 0 提醒 / 0 失败**；波形、循环接缝、响度、削波、静音、预告片切点证据见 [`_analysis/audio-report.md`](_analysis/audio-report.md) 与 `_analysis/*.png`。
- 另有 23.0 s 开场预告音乐 cue 与 hit 包：`promo/assets/media/trailer/audio/`（`game-trailer-cue.wav` + `CUE_SHEET.md`，见本文 §10）。
- 开发专用、可不部署：`_src/`（生成器源码，约 439 KB）与 `_analysis/`（QC 报告/波形/试听页，约 390 KB），合计约 0.81 MB。**运行时只需 `*.mp3` + `manifest.json`。**

## 1. 目录结构

```
site/src/play/assets/audio/
├── manifest.json            # 机器可读清单（键/文件/循环/类别/增益/别名/触发说明/实测值）
├── MANIFEST.md              # 本文件（人工清单 + 接入/混音/许可说明）
├── bgm-day.mp3  bgm-night.mp3  bgm-reveal.mp3  bgm-ending.mp3
├── amb-day.mp3  amb-night.mp3  amb-rain.mp3  amb-rain-heavy.mp3
├── amb-wind.mp3  amb-candle.mp3  amb-crowd.mp3
├── sfx-*.mp3                 # 34 个一次性/可叠放音效
├── _src/                     # 生成器源码（开发用，可排除部署）
│   ├── synth_lib.py         # 原创 DSP 乐器/混响/循环渲染库
│   ├── make_game_audio.py   # 4 BGM + 7 环境 + 34 SFX 的作曲/合成/编码/manifest
│   ├── make_trailer_audio.py# 23.0 s 预告 cue + hit 包 + CUE_SHEET
│   ├── analyze_audio.py     # ffmpeg 解码 + EBU R128 + 接缝/静音/削波 + 波形图
│   └── write_docs.py        # 本文件 + audition.html
└── _analysis/                # 开发用，可排除部署
    ├── audio-report.md / audio-report.json
    ├── waveforms-music.png / waveforms-ambient.png / waveforms-sfx.png
    ├── waveforms-loop-seam.png / waveforms-trailer.png
    └── audition.html         # 浏览器试听页（全部 45 个文件 + 预告 cue，一页点播）
```

## 2. 接入契约（给 game-engineer / 后续维护者）

### 2.1 `manifest.json` 字段

| 字段 | 说明 |
|---|---|
| `files` | `{ id: filename }`，如 `"bgm-day": "bgm-day.mp3"`、`"sfx-ui-click": "sfx-ui-click.mp3"`（`id` 即去扩展名文件名） |
| `loops` | `{ id: bool }`：4 BGM + 7 环境为 `true`；34 SFX 为 `false` |
| `category` | `{ id: "music" \| "ambient" \| "sfx" }` |
| `gains` | 建议总线增益：`{ music: 0.35, sfx: 0.5, ambient: 0.45 }`（GDD §12.5；可按 `gainsNotes` 微调） |
| `aliases` / `aliasGroups` | 66 个别名映射：`tap→sfx-ui-click`、`brush→sfx-brush-1`、`drum→sfx-night-watch` 等；`ui.tap` 形式也可用 |
| `bgmStates` | `day→bgm-day`, `night→bgm-night`, `reveal→bgm-reveal`, `ending→bgm-ending`, `none→null` |
| `ambStates` | `day/night/rain/rainHeavy/wind/candle/crowd → amb-*`，`none→null` |
| `tracks[id]` | `file, category, loop, name{zh,en}, desc{zh,en}, use{zh,en}, durationSec, sizeKB, bitrateKbps, channels, lufs, truePeakDb, peakDb, rmsDb, clippedSamples, seamJump, loopNote` |
| `license` / `defaults` | 原创声明；`muted: true`、`autoplay: false`、`firstGestureRequired: true` |

### 2.2 播放方式：WebAudio 优先，HTMLAudio 兜底

- **循环（BGM/环境）**：推荐 WebAudio `fetch → decodeAudioData → AudioBufferSourceNode(loop=true)`，**无缝**。原因：MP3 在 `HTMLAudioElement.loop` 下可能插入 20–40 ms 编码填充间隙；环境底噪可容忍，BGM 在安静段落可能听到轻微“呼吸”。
- **一次性 SFX**：WebAudio `AudioBufferSourceNode` 或 `HTMLAudioElement` 池皆可（文件短、无循环，延迟 <50 ms）。三个 `sfx-brush-*` 可随机轮换避免机械重复。
- **现有 `js/audio.js`（game-engineer）** 用 `new Audio()` 循环播放 `bgm-*.mp3` / `amb-*.mp3`（文件名与 `manifest.json` 完全一致），SFX 用 `new Audio()` 走别名；全部文件已对齐这套接口，缺失/失败时自动回退内置合成。若后续想升级为无缝循环，可将 `K.bgm`/`K.amb` 内部改成 WebAudio decode + loop，无需改文件名。
- **懒加载**：首屏不 fetch 音频；首次用户手势（`pointerdown`/`keydown`）后再取 `manifest.json` 与首次用到的文件；预加载建议：进入游戏 / 抽签后预取当前 BGM+环境；放榜前预取 `bgm-reveal`、`sfx-board-drum`、`sfx-gong`；结局前预取 `bgm-ending`、`sfx-success`、`sfx-fail`、`sfx-seal-final`。
- **失败降级**：任何 `fetch`/`decode`/`play()` 失败都静默 no-op 或回退内置合成；**不得阻塞游戏流程**（音频是可选的增强层）。
- **静态服务**：`scripts/serve.mjs` 已把 `.mp3` 映射为 `audio/mpeg` 并支持 Range/ETag；文件为相对路径 `assets/audio/*`，离线可播。
- **部署体积**：运行文件仅 2.79 MB；如需进一步压缩 dist，可排除 `_src/` 与 `_analysis/`（`site/build.mjs` 目前整目录复制 `site/src/play`，是否排除由 lead 决定）。

## 3. BGM（4 段循环，D 调，沿用原 54 s 配乐语汇）

| id / file | 场景 | 时长 | 速度/小节 | 调性/结构 | 体积 | 实测响度 / 真峰值 |
|---|---|---|---|---|---|---|
| `bgm-day.mp3` | 日 · 号舍主音乐 | 48 s | 80 BPM · 16 小节 | D 大调 / Dorian：D–G–Bm–A 循环；D4–A4–F#4–D5 动机 | 470 KB | -19.9 LUFS / -9.2 dBTP |
| `bgm-night.mp3` | 夜 · 号舍主音乐 | 48 s | 60 BPM · 12 小节 | D Dorian/小调：Dm–Bb–F–Gm–C；稀疏钢琴 + 远更鼓每 16 s | 470 KB | -20.9 LUFS / -10.5 dBTP |
| `bgm-reveal.mp3` | 桂榜 / 放榜 | 32 s | 60 BPM · 8 小节 | Dsus4 悬置 → Dadd9 转暖；后半轻脉冲 + 计数轻响 | 313 KB | -19.9 LUFS / -8.0 dBTP |
| `bgm-ending.mp3` | 结局 · 余韵 | 40 s | 60 BPM · 10 小节 | Dadd9–Bm7–G–A 解决；中举/落第共用，靠 SFX 区分 | 392 KB | -19.4 LUFS / -8.1 dBTP |

- 全部为**严格周期循环**：事件尾音折叠回开头 + 床层循环交叉淡化 + 循环卷积混响；首尾样本差仅 0.7–1.3× 相邻采样步长（见接缝图）。循环点即文件首尾（0 s / 末样本），**无需淡入淡出**；切歌时由引擎做 0.6–1.2 s 交叉淡化即可。
- 设计目标：不抢戏、适合 5–15 分钟长听；`bgm-ending` 有意避免“胜利大团圆”或“悲情大提琴”，让中举与落第都成立。

## 4. 环境（7 段循环）

| id / file | 场景 | 时长 | 体积 | 实测响度 / 真峰值 | 内容 |
|---|---|---|---|---|---|
| `amb-day.mp3` | 号舍日间底噪 | 24 s | 141 KB | -25.9 LUFS / -14.7 dBTP | 微风 + 纸页/远木响/脚步 + 远处贡院人声感 + 远鸟；24 s |
| `amb-night.mp3` | 号舍夜晚底噪 | 28 s | 165 KB | -26.9 LUFS / -14.9 dBTP | 安静房间底噪 + 两组虫鸣 + 远更鼓/梆子 + 远咳/纸声；28 s |
| `amb-rain.mp3` | 雨声（中雨） | 20 s | 118 KB | -24.0 LUFS / -14.1 dBTP | 中雨雨幕 + 檐滴 + 纸角/屋瓦；20 s |
| `amb-rain-heavy.mp3` | 重雨 / 雨漏 | 16 s | 94 KB | -22.6 LUFS / -12.3 dBTP | 重雨 + 漏滴 + 远处闷雷；16 s（应急/暴雨） |
| `amb-wind.mp3` | 风 / 油布门帘 | 16 s | 94 KB | -25.0 LUFS / -14.4 dBTP | 低啸阵风 + 油布门帘拍动 + 纸声；16 s |
| `amb-candle.mp3` | 烛火 | 8 s | 48 KB | -28.9 LUFS / -18.5 dBTP | 极轻火焰轻颤 + 蜡裂；8 s（近场） |
| `amb-crowd.mp3` | 放榜人群 | 20 s | 118 KB | -23.9 LUFS / -12.4 dBTP | 放榜人群低语 + 轻雨 + 脚步/纸卷 + 远鼓；20 s |

- 环境层均为“持续床层 + 稀疏事件”（纸、滴、虫、鼓、脚步、咳嗽），事件间隔随机、循环周期 8–28 s，不会形成明显节拍。
- 人声均为**无语句的共振峰噪声/音节包络**（远处人声感），咳嗽为合成声门脉冲 + 共振峰；无真人采样。

## 5. SFX（34 个，短、可叠放、带峰值分级）

| id / file | 中文 / English | 时长 | 体积 | 峰值 / 真峰值 | 触发点（建议） |
|---|---|---|---|---|---|
| `sfx-ui-click.mp3` | 按钮轻点 / UI tap | 0.16 s | 1.9 KB | -13.3 / -13.3 dBFS | 按钮、行动牌、选项、选项切换、标签 |
| `sfx-ui-confirm.mp3` | 确认 / 主按钮 / Confirm / primary | 0.48 s | 4.0 KB | -11.4 / -11.5 dBFS | 主按钮、开始、继续、确认抽签 |
| `sfx-ui-tick.mp3` | 计时/数字轻响 / UI tick | 0.09 s | 1.3 KB | -15.1 / -14.9 dBFS | 1,000 点阵、分数滚动、计数、逐字 |
| `sfx-paper-page.mp3` | 纸页翻动 / Page turn | 0.85 s | 6.5 KB | -4.6 / -4.4 dBFS | 翻页、题面/说明/人物卡切换 |
| `sfx-paper-unroll.mp3` | 翻卷 / 榜文展开 / Scroll unroll | 1.25 s | 13.0 KB | -5.4 / -5.2 dBFS | 榜文展开、放榜、结局卷轴、开场 |
| `sfx-paper-collect.mp3` | 收卷 / Collect papers | 1.05 s | 7.9 KB | -5.5 / -5.5 dBFS | 收卷、交卷、收笔、D9 交卷 |
| `sfx-event-card.mp3` | 事件卡弹出 / Event card | 0.80 s | 6.1 KB | -9.2 / -9.1 dBFS | 事件卡/消息/提示出现（非警告） |
| `sfx-ink-dip.mp3` | 蘸墨 / Ink dip | 0.90 s | 6.9 KB | -6.4 / -6.4 dBFS | 写卷蘸墨、硯台/墨槽操作 |
| `sfx-brush-1.mp3` | 落笔 A（轻） / Brush stroke A (soft) | 0.78 s | 6.0 KB | -8.1 / -8.1 dBFS | 落笔 / 写卷一拍 / 点击可写区 |
| `sfx-brush-2.mp3` | 落笔 B（双顿） / Brush stroke B (double) | 0.92 s | 7.0 KB | -5.4 / -5.4 dBFS | 落笔变体（随机轮换）/ 行笔 |
| `sfx-brush-3.mp3` | 落笔 C（重/长） / Brush stroke C (heavy) | 1.08 s | 8.1 KB | -6.3 / -6.3 dBFS | 落笔变体 / 佳笔 / 重写 |
| `sfx-brush-lift.mp3` | 收笔 / Brush lift | 0.50 s | 4.2 KB | -9.2 / -9.0 dBFS | 每拍收笔、停笔、离开写卷 |
| `sfx-ink-spread.mp3` | 墨迹扩散 / Ink spread | 1.00 s | 7.6 KB | -8.4 / -8.2 dBFS | 完成一列/一段、卷面 +、墨迹动画 |
| `sfx-write-steady.mp3` | 写卷 · 稳 / Writing · steady | 0.90 s | 6.9 KB | -6.2 / -6.1 dBFS | 写卷判定「稳」、稳妥朱批 |
| `sfx-write-good.mp3` | 写卷 · 良 / Writing · good | 1.25 s | 13.0 KB | -5.5 / -5.4 dBFS | 写卷判定「良」、朱圈「佳」、完成一段 |
| `sfx-write-miss.mp3` | 写卷 · 失 / Writing · miss | 0.98 s | 7.4 KB | -6.3 / -6.3 dBFS | 写卷判定「失」、墨团、漏拍 |
| `sfx-stamp-vermilion.mp3` | 朱印 / 落印 / Vermilion stamp | 1.10 s | 11.7 KB | -3.0 / -3.0 dBFS | 朱印、盖印、抽签结果、榜文落印、身份确认 |
| `sfx-seal-final.mp3` | 印章 · 结局大印 / Final seal | 1.80 s | 18.4 KB | -2.4 / -2.3 dBFS | 结局落印、分享卡盖印、及第/中举/落第印 |
| `sfx-vermilion-mark.mp3` | 朱笔圈点 / Vermilion mark | 0.66 s | 5.3 KB | -8.7 / -8.7 dBFS | 朱批、圈点、避讳圈选、审题标记 |
| `sfx-candle-blow.mp3` | 烛火熄灭 / Candle blown out | 1.35 s | 9.9 KB | -7.1 / -7.1 dBFS | 护烛失败、烛灭、熄灯就寝 |
| `sfx-raindrop.mp3` | 雨滴 / 檐滴 / Raindrop / eaves drip | 0.90 s | 6.9 KB | -9.1 / -9.1 dBFS | 雨漏小游戏、雨景点缀、檐滴 |
| `sfx-cough.mp3` | 邻号咳嗽 / Neighbour cough | 1.25 s | 9.2 KB | -10.4 / -10.4 dBFS | 邻号咳嗽事件、病/咳嗽、候场人群 |
| `sfx-footsteps-patrol.mp3` | 脚步巡场 / Patrol footsteps | 2.75 s | 27.8 KB | -8.0 / -8.0 dBFS | 巡场事件/应急、号军经过、放榜人群脚步 |
| `sfx-night-watch.mp3` | 更鼓 / 梆子 / Night watch drum | 2.70 s | 27.3 KB | -6.9 / -6.9 dBFS | 初夜更鼓事件、静坐、夜晚/time warning |
| `sfx-heartbeat.mp3` | 心跳 / Heartbeat | 0.82 s | 6.3 KB | -8.5 / -8.5 dBFS | 放榜找名字、低体力/低心神、催卷、屏息时刻（按 0.9–1.2 s 重触发；reduced-motion 可用视觉等价） |
| `sfx-board-drum.mp3` | 榜鼓 / List drum roll | 3.00 s | 30.1 KB | -1.9 / -1.9 dBFS | 放榜开场/中举揭晓/点中自己名字/名次公布 |
| `sfx-gong.mp3` | 铜锣 / Gong | 3.30 s | 33.2 KB | -2.5 / -2.5 dBFS | 放榜/放榜结果/大结局/排行榜揭晓的高点（与榜鼓二选一或先后） |
| `sfx-bell-far.mp3` | 远钟 / Far bell | 3.20 s | 32.1 KB | -5.9 / -5.9 dBFS | 时辰/章节转场、放榜夜、结局留白 |
| `sfx-success.mp3` | 成功 / 中举短句 / Success motif | 2.80 s | 28.3 KB | -3.5 / -3.5 dBFS | 中举、过门、结局达成、抽签好结果、任务完成 |
| `sfx-fail.mp3` | 失败 / 落第短句 / Fail motif | 2.80 s | 28.3 KB | -4.0 / -4.0 dBFS | 落第、止步、童试/科考失、病倒/未完成结局 |
| `sfx-rank-up.mp3` | 名次上升 / Rank up | 1.40 s | 10.2 KB | -4.8 / -4.7 dBFS | 名次上升、榜上名次揭示、分数提升、本机榜刷新 |
| `sfx-leaderboard-reveal.mp3` | 排行榜揭晓 / Leaderboard reveal | 2.50 s | 25.3 KB | -3.3 / -3.3 dBFS | 排行榜页出现、提交成功、揭榜、名次公布 |
| `sfx-coin.mp3` | 铜钱 / 银两 / Coins | 0.85 s | 6.5 KB | -7.1 / -7.0 dBFS | 银两 +/-、买卖、打点、铜钱图标 |
| `sfx-warning.mp3` | 提示 / 更漏将尽 / Warning / hourglass | 1.35 s | 9.9 KB | -6.5 / -6.4 dBFS | 更漏将尽(12:00/13:00)、体力/心神低、时限提示 |

**峰值分级**（统一 SFX 总线 0.5 增益时的实际峰值）：轻量 UI −13…−15 dBFS；纸/笔/墨 −5…−9；写卷反馈 −4.5…−8；印/章 −2…−3；天气/人声 −7…−10（远）；仪式/结局 −1.5…−4。所有 SFX 峰值 ≤ −1.9 dBFS（解码后），0 削波、0 爆音。

**叠放/冷却建议**：`ui-click`、`brush-*`、`ui-tick` 可高频叠放（建议 30–50 ms 冷却 + 随机变体）；`stamp-vermilion`/`seal-final`/`board-drum`/`gong`/`success`/`fail` 之间至少间隔 0.25–0.4 s；`heartbeat` 可每 0.9–1.2 s 重触发；`warning` 冷却 ≥2 s。

## 6. 别名表（`KJA.sfx(name)` 可直接用）

| 组 | 别名 → 文件 id |
|---|---|
| ui | `tap`→`sfx-ui-click`、`confirm`→`sfx-ui-confirm`、`tick`→`sfx-ui-tick`、`back`→`sfx-ui-click` |
| ink | `paper`→`sfx-paper-page`、`unroll`→`sfx-paper-unroll`、`collect`→`sfx-paper-collect`、`event`→`sfx-event-card`、`dip`→`sfx-ink-dip`、`brush`→`sfx-brush-1`、`lift`→`sfx-brush-lift`、`spread`→`sfx-ink-spread` |
| write | `steady`→`sfx-write-steady`、`good`→`sfx-write-good`、`miss`→`sfx-write-miss` |
| stamp | `stamp`→`sfx-stamp-vermilion`、`seal`→`sfx-seal-final`、`mark`→`sfx-vermilion-mark` |
| weather | `raindrop`→`sfx-raindrop`、`candle`→`sfx-candle-blow`、`cough`→`sfx-cough`、`patrol`→`sfx-footsteps-patrol`、`drum`→`sfx-night-watch`、`heartbeat`→`sfx-heartbeat` |
| ceremony | `board`→`sfx-board-drum`、`gong`→`sfx-gong`、`bell`→`sfx-bell-far`、`win`→`sfx-success`、`fail`→`sfx-fail`、`rank`→`sfx-rank-up`、`reveal`→`sfx-leaderboard-reveal`、`coin`→`sfx-coin`、`warn`→`sfx-warning` |

`hover` 不发声（避免噪音）；`back` 复用 `sfx-ui-click`；`brush` 默认 `sfx-brush-1`，可随机轮换 `sfx-brush-1/2/3`。`sfx-ink-dip` 另有别名 `ink`、`dip`。

## 7. 触发点手册（游戏状态 → 声音）

| 游戏时刻 / 事件 | BGM | 环境 | SFX | 备注 |
|---|---|---|---|---|
| 首屏 / 开场预告 / 教程 | 无（不自动播） | 无 | 首次手势后可 `ui-click`；预告片自带音轨（20–23 s 或旧 54 s） | 首屏不加载音频；视频不自动带声 |
| 抽身份 / 地图 / 抽签 | `bgm-day` 或 `bgm-night`（轻） | `amb-day` | `unroll`→`mark`/`paper-page`→`stamp`（落印）→`rank`/`success`（好签）或 `event` | 抽签结果用 `stamp`+`rank-up`；点阵计数可 `ui-tick` |
| 童试 / 科考 / 破题 | `bgm-day` | `amb-day` | `event-card`（题面）→`paper-page`→`verb-mark`/`write-steady`/`write-good`/`write-miss`→`stamp` | 破题判定：选中/提交 `ui-confirm`；失 `write-miss` |
| 写卷小游戏（落笔/蘸墨/收笔） | `bgm-day`/`bgm-night` | `amb-candle`（近）+`amb-night`/`amb-rain` | 落笔 `brush-1/2/3`；蘸墨 `ink-dip`；收笔 `brush-lift`；稳 `write-steady`；良 `write-good`；失 `write-miss`；完成一列 `ink-spread`；整卷 `paper-collect` | 每拍 1 次；随机变体；`write-good` 可叠 `rank-up`（轻） |
| 审题/避讳 | `bgm-day` | `amb-day` | `paper-page`、`vermilion-mark`（圈选）、`write-miss`（错）、`write-good`/`ink-spread`（对） | 圈选用 `vermilion-mark`，不抢 `stamp` |
| 号舍应急（雨漏/巡场/护烛） | `bgm-night` 或 `bgm-reveal` | `amb-rain-heavy`（雨漏）或 `amb-wind`+`amb-rain`；`amb-candle` | 雨漏：`raindrop`（命中）+`write-miss`；巡场：`footsteps-patrol`/`night-watch`；护烛：`candle-blow`（失败）/`brush-lift`（成功）；心跳 `heartbeat`；警告 `warning` | 不以声音为唯一线索；全部有视觉/文字等价 |
| 夜晚 / 静坐 / 初夜更鼓 | `bgm-night` | `amb-night`（+`amb-candle`） | `night-watch`（更鼓/梆子）；`heartbeat`（低心神时 0.9–1.2 s 重触发）；`cough`（邻号事件） | 更鼓与 `amb-night` 内远鼓错开时间 |
| 放榜 / 桂榜找名 | `bgm-reveal` | `amb-crowd`（+`amb-rain`） | 展开 `paper-unroll`；扫描 `ui-tick`/`paper-page`；找到名字 `board-drum`→`rank-up`/`success`；落榜 `gong`（远/沉）或 `fail`；心跳 `heartbeat`；落印 `seal-final` | 屏息段可只留 `amb-crowd`+`heartbeat`；点中名字用 `board-drum`+`rank-up` |
| 中举 / 会试 / 殿试 / 结局 | `bgm-ending` | `amb-day` 或 `amb-rain`（落第可留雨） | 中举/及第 `success`+`seal-final`+`rank-up`；落第 `fail`+`seal-final`；人物卡 `paper-page`；分数滚动 `ui-tick` | 结局大印用 `seal-final`，不要叠 `stamp-vermilion` |
| 排行榜 / 提交成绩 | `bgm-ending`（或静音留环境） | `amb-crowd` | 出现 `leaderboard-reveal`；提交成功 `rank-up`+`coin`（如涉及）；榜单行 `ui-tick`；本机榜 `paper-page` | 提交失败不要用 `fail` 短句，可用 `warning`/`write-miss`（轻） |
| 更漏将尽 / 低体力 / 低心神 | 不变 | 不变 | `warning`（12:00 一次、13:00 一次）；低心神 `heartbeat`；低体力可 `cough`/`heartbeat` | 冷却 ≥2 s；进入低状态只触发一次，避免刷屏 |
| 银两变化 / 买卖 / 打点 | 不变 | 不变 | `coin`（+）；`coin` 降调/`write-miss`（−，可选） | 连续变化合并为一次 |
| 结算 / 设置 / 语言 / 暂停 | 视屏幕 | 视屏幕 | `ui-click`、`ui-confirm`、`ui-tick`；`ui-click` 返回 | 设置里可试听 `ui-confirm` |

## 8. 循环点与无缝机制

- **BGM**：文件首尾即循环点（无需淡化）。`bgm-day` 16 小节 / 48.000 s；`bgm-night` 12 小节 / 48.000 s；`bgm-reveal` 8 小节 / 32.000 s；`bgm-ending` 10 小节 / 40.000 s。所有混响/尾音在渲染时循环卷积，故在循环点处“上一小节余音”自然延续到开头。
- **环境**：文件首尾即循环点。连续床层（风/雨/低鸣）用循环交叉淡化；离散事件（滴、虫、鼓、纸）散布在循环内并由循环混响收尾；`amb-rain-heavy` 的“闷雷”位于 3.8 s 与 11.2 s，故意错开循环点。
- **MP3 与无缝**：LAME 写入了 gapless 信息，ffmpeg 解码长度精确等于目标（48.0000 / 32.0000 / 40.0000 / 24.0000 / 28.0000 / 20.0000 / 16.0000 / 8.0000 s）；接缝处首尾样本差 0.0014–0.0455（≤3.2× 相邻采样步长，属噪声正常起伏）。**WebAudio `loop=true` 可完全无缝；HTMLAudio 可能多 20–40 ms 填充**。
- 若引擎用 HTMLAudio 且担心 BGM 接缝：可在循环前 0.3 s 增加 0.15 s 交叉淡化（需 WebAudio），或接受 20–40 ms 间隙（本 BGM 首尾无突变，实际多数设备听不出）。

## 9. 响度、混音与静音

### 9.1 交付母带电平

- **BGM**：−19.4 ~ −20.9 LUFS，真峰值 −8.0 ~ −10.5 dBTP（留足余量，0 削波）。
- **环境**：−22.6 ~ −28.9 LUFS（雨/人群较响，烛/夜较轻），真峰值 −12.3 ~ −18.5 dBTP。
- **SFX**：按峰值分级（见 §5）；峰值 −1.9 ~ −15.1 dBFS；短促 UI 的 LUFS 不具参考性（<0.4 s），以峰值/听感为准。
- **预告 cue**：−15.5 LUFS，真峰值 −4.4 dBTP（WAV），−15.7 LUFS（MP3 预览）。

### 9.2 游戏内总线与实测有效电平

| 总线 | 建议增益（GDD §12.5） | 现有 `js/audio.js` 实际 | 有效电平（现有 audio.js） | 说明 |
|---|---|---|---|---|
| 音乐 | 0.35（−9.1 dB） | `BGM_GAIN 0.30 + 0.08 = 0.38`（−8.4 dB） | ≈ −28 ~ −29 LUFS | 不抢戏；若测试觉得轻，可 0.45–0.55 |
| 环境 | 0.45（−6.9 dB） | `AMB_GAIN 0.24 + 0.12 = 0.36`（−8.9 dB） | ≈ −32 ~ −37 LUFS | 在音乐下约低 4–8 dB；环境单独时建议 0.6–0.8 |
| SFX | 0.50（−6.0 dB） | `SFX_GAIN 0.5 + 0.15 = 0.65`（−3.7 dB） | 轻 UI ≈ −17 dBFS 峰；大印/榜鼓 ≈ −6 dBFS 峰 | 峰值安全、不刺耳；连点不会破音 |

> 说明：`js/audio.js` 为 game-engineer 所写；本音频按“music 0.35 / ambient 0.45 / sfx 0.5”设计并留有余量。若试听后希望更沉浸：把 `AMB_GAIN` 提到 0.34–0.40（实际 ≈0.46–0.52）；把 `BGM_GAIN` 提到 0.36–0.42（实际 ≈0.44–0.50）。不建议同时 >0.55，以免压住 SFX。

### 9.3 混音规则

- 同一时刻：1 个 BGM + 1–2 个环境 + 若干 SFX；环境与音乐按场景**交叉淡化 0.6–1.2 s**（`bgm-day↔bgm-night`、`amb-day↔amb-night/amb-rain`）；SFX 不淡入（起音即触发），尾音自然衰减。
- 避免叠加：`board-drum`+`gong` 同时只作特殊高潮（先鼓后锣，间隔 ≥0.35 s）；`success` 与 `rank-up` 同时时降低 `rank-up` 音量或只留 `rank-up`；`heartbeat` 与 `warning` 不同时高频触发。
- 移动端扬声器：BGM/环境低频（drone/bass）在手机小喇叭上会减弱，但钢琴/钟/纸声仍在 500 Hz–4 kHz，可辨；不需要为手机另做版本。
- 视频/预告：`game-trailer-cue.wav` 已按 −15.5 LUFS 母带；混流后不要再做 loudnorm；若平台要求 −14 LUFS，整体 +1.5 dB。

### 9.4 静音、减少动效与无障碍

- **默认静音/不自动播放**：页面加载与开场视频均不自动带声；首次 `pointerdown`/`keydown` 后才允许出声（`audio.js` 已实现）。
- **常驻静音**：`M` 键 + 设置面板；**音效/音乐分开**开关；状态写入 `keju.settings.v1` 并持久化；切后台暂停（`onVisibility`）并恢复。
- **减少动效**：`prefers-reduced-motion` 只关闭位移/粒子/缩放/自动滚动，**不静音**；由用户自行选择声音。设置中“减少动效”与“声音”独立。
- **不以声音为唯一线索**：每个音效都有视觉/文字等价（稳/良/失 文字 + 朱圈/朱叉；雨漏有视觉水滴；更鼓有文字/更漏条；心跳有低状态条；榜鼓有榜文展开与名字高亮）。reduced-motion 或静音时游戏完全可玩。
- **游戏不依赖音频加载**：任何音频请求失败/超时/解码失败都静默回退（内置合成或无声），不产生 console error 阻塞、不阻塞首屏与交互。
- **不自动播放预告片声音**：首页开场层由 web-redesign 控制，默认静音，用户点“声音”后才开；本资产不改变该行为。

## 10. 开场预告音频（23.0 s，task-29 / trailer-director）

- 位置：`promo/assets/media/trailer/audio/`
  - `game-trailer-cue.wav` — **23.000 s · 48 kHz · stereo 16-bit · 4.31 MB**（成片混流用）
  - `game-trailer-cue.mp3` — 192 kbps 预览/备份（−15.7 LUFS）
  - `trailer-sfx/` — 10 个 trailer 专用 hit + 31 个游戏 SFX 拷贝（41 个 mp3，可单独微调 foley）
  - `CUE_SHEET.md` — 25 个锁定切点的逐秒同步表 + 混音/混流建议
  - `trailer-audio-report.json` — 实测数据
- 实测：**23.000 s · -15.5 LUFS · -4.4 dBTP · 峰值 -4.4 dBFS · 0 削波 · 尾部静音 23 ms**（22.4–23.0 淡出）。
- 结构：D 小调冷开场 → 点阵/抽身份（Bb–C）→ 九天（D 大调，120 BPM 感，6 个硬切：日/夜/雨/写卷/应急/九日格）→ 放榜（Dsus4 悬置）→ 找到名字（Dadd9 一闪）→ 0.94%（低沉钟 + sub + Bb 小调）→ 结局（D 大调回归）→ 片尾卡（Dadd9 + 毛毡动机 + CTA 印章 + 微光）。
- 与原 54 s 配乐的关系：同一原创语汇与动机家族（D 调、毛毡钢琴、非谐钟、纸墨雨夜），但为新片重新编曲、重新设计节奏与切点；旧 54 s `promo/assets/video/score.wav` 保持不动，可继续作完整版配乐。
- 波形与 25 个切点：`_analysis/waveforms-trailer.png`；cue 对齐复核见 `_analysis/audio-report.md`。

## 11. 原创与许可

- **全部声音为项目原创**：由 `_src/synth_lib.py` 中的振荡器、带通噪声、包络、卷积混响与合成乐器函数逐样本计算，再由 `ffmpeg/libmp3lame` 编码为 MP3。
- **无采样**：没有使用任何录音、采样包、曲库、音效库、字体/图像/第三方音频；没有 AI 生成音频（非 Suno/Udio/ElevenLabs 等）。
- **无版权/署名负担**：可随本项目自由使用、剪辑、再分发与再生成；无需外部署名。建议注明：“Original sound design for 《科举模拟 / KEJU SIMULATOR》 (Curated by Evan)”。
- **可复现**：固定随机种子（`seed` 写死在脚本中），同一 numpy 版本下重复运行得到相同音频；生成源码即 `_src/`。
- **音乐动机来源**：沿用项目既有原创 54 s 配乐 `promo/assets/video/score.wav` 的 D 调/毛毡钢琴/非谐钟语汇（同作者、同项目），非外部曲目。

## 12. 质量验证（怎么测的）

- **工具链**：`ffmpeg 7.1`（libmp3lame）解码 + `ebur128=peak=true` 测响度/真峰值；Python 逐样本统计峰值/RMS/削波/DC/头尾静音/循环接缝；`Pillow` 画波形、接缝放大图与 trailer 切点图；`numpy` 做色度/调性分析与切点能量对比。
- **自动检查**：45 个文件全部通过（56 项 OK / 0 warn / 0 fail）：0 削波、0 爆音、0 前导静音异常、0 尾部截断、循环接缝全部 ≤3.2× 相邻采样步长、BGM/环境真峰值均 ≤ −8 dBTP。
- **调性核验（色度分析）**：`bgm-day` D 30% / A 30% / E 14% / F# 9%；`bgm-night` D 35% / A 16% / F 14% / C 12%；`bgm-reveal` D 34% / A 19% / B 15% / F# 11%；`bgm-ending` D 32% / A 20% / E 16% / F# 14% —— 均以 D 为中心，符合 D 大调/Dorian/小调设计。
- **循环核验**：解码后长度精确为目标值；接缝放大图见 `_analysis/waveforms-loop-seam.png`（红线处波形平滑穿越，无台阶/断裂）。
- **预告 cue 切点核验**：在 0.55 / 2.85 / 3.25 / 6.0 / 7.1 / 8.2 / 9.3 / 10.4 / 11.5 / 13.0 / 14.25 / 14.8 / 17.0 / 18.1 / 19.1 / 19.55 / 20.0 / 20.55 s 均有对应能量/峰值上升；峰值最大 −4.36 dBFS（无过载）；22.4–23.0 平滑淡出至 −56 dBFS 以下。
- **试听入口**：`_analysis/audition.html`（浏览器打开即可逐个点播 45 个游戏文件与预告 cue；建议 lead/评审用桌面音箱或耳机做一次人工听感复核）。
- **QC 报告**：`_analysis/audio-report.md`、`_analysis/audio-report.json`；波形：`waveforms-music.png`、`waveforms-ambient.png`、`waveforms-sfx.png`、`waveforms-loop-seam.png`、`waveforms-trailer.png`。
- **已知局限（诚实声明）**：本资产由 AI 音频工程师以程序化合成完成，无法像人耳一样“试听”主观质感；已用客观电学/响度/频谱/调性/接缝/切点/波形多维验证，并由自动检查覆盖削波、静音、循环与响度。主观听感（如咳嗽自然度、毛笔质感、80 kbps BGM 是否够细腻、48 kbps 环境是否够干净）建议 lead/game-engineer 在真实设备上与 `audition.html` 复核；如需调整，改 `_src/make_game_audio.py` 参数后重新运行即可（~50 s 全量重建）。

## 13. 复现与修改

```bash
cd site/src/play/assets/audio/_src
PY=/Users/a20260929023/.dsh/dsh-runtimes/dsh-primary-runtime/dependencies/python/bin/python3  # 任意含 numpy/Pillow 的 python3
FFMPEG=/path/to/ffmpeg  # 默认使用项目 .tools/imageio_ffmpeg/binaries/ffmpeg-macos-aarch64-v7.1
$PY make_game_audio.py                 # 全量重建 45 个游戏文件 + manifest.json（约 50 s）
$PY make_game_audio.py --only sfx-heartbeat,amb-day   # 局部重建
$PY make_trailer_audio.py              # 重建 23.0 s 预告 cue + trailer-sfx + CUE_SHEET.md（约 8 s）
$PY analyze_audio.py                   # 重跑 QC + 波形/接缝/切点图（约 25 s）
$PY write_docs.py                      # 重新生成本 MANIFEST.md + _analysis/audition.html
```

调参入口：`make_game_audio.py` 的 `BGM_DEFS`/`AMB_DEFS`（`target_lufs`、`bitrate`、`wet`、`ir`）、`SFX_DEFS`（`peak_db`、`bitrate`、`mono`、`wet`）、`bgm_*`/`amb_*`/`sfx_*` 函数内的音符/增益表；`synth_lib.py` 为乐器与循环渲染内核。

## 14. 待人工复核清单（建议 lead / game-engineer）

- [ ] 用 `_analysis/audition.html` 或游戏内实际播放：确认 `amb-day/night` 在人声感与音量上是否自然、不盖过 BGM；
- [ ] 确认 `js/audio.js` 的 `BGM_GAIN`/`AMB_GAIN` 实际听感（当前 effective ≈ −28 / −34 dBFS 级）；若偏轻，按 §9.2 调整；
- [ ] 在 iOS Safari / Android Chrome 实测 HTMLAudio 循环是否有可闻间隙；如有，按 §2.2 升级 WebAudio 循环；
- [ ] 写卷小游戏实测 `brush-1/2/3`、`write-steady/good/miss` 与视觉节奏是否合拍；
- [ ] 预告成片混流后，按 `CUE_SHEET.md` 核对 6.0–13.0 s 硬切与 14.25 / 14.80 / 19.55 s 的落点；
- [ ] 若时间允许：在真实耳机/音箱上给 BGM 80 kbps 与 `amb-*` 48 kbps 做一次质量验收（预算允许时可升到 96/64 kbps，总量会增至约 3.2 MB）。

---

*Generated by `_src/write_docs.py` from `manifest.json` + `_analysis/audio-report.json`. 全部声音原创合成；许可见 §11。*
