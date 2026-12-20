# 《科举模拟 / KEJU SIMULATOR》23.0 s 开场预告 · 音乐 cue & 音效包

> 由 `site/src/play/assets/audio/_src/make_trailer_audio.py` 生成。**全部原创程序化合成（numpy）**：无采样、无曲库、无第三方音频、无 AI 音频；沿用项目原 54 s 配乐的毛毡钢琴 / 暖铺底 / 低音持续 / 非谐钟 / 纸木笔雨心跳语汇（D 小调 → D 大调），无古筝/笛子/史诗战鼓。
> 对应锁定剪辑：23.000 s · 30 fps · 切点 0.00 / 2.00 / 6.00 / 7.10 / 8.20 / 9.30 / 10.40 / 11.50 / 12.20 / 13.00 / 14.25 / 14.80 / 17.00 / 18.10 / 19.10 / 19.55 / 20.00 / 22.40 / 23.00。

## 交付文件

| 文件 | 规格 | 说明 |
|---|---|---|
| `game-trailer-cue.wav` | 23.000 s · 48 kHz · stereo 16-bit PCM | **成片直接混流用**（预览见 `game-trailer-cue.mp3`） |
| `game-trailer-cue.mp3` | 23.0 s · 192 kbps · 44.1 kHz stereo | 快速试听/备份；与 WAV 同一母带 |
| `trailer-sfx/` | 10 个 trailer 专用 hit（mp3 192k）+ 31 个游戏 SFX 拷贝（mp3） | 若剪辑想自行微调 foley/落点可单独叠放；`game-trailer-cue.wav` 已包含全部事件 |
| `CUE_SHEET.md` | 本文件 | 时间点、对应声音、混音建议 |

母带实测：**23.000 s · I = -15.5 LUFS · 真峰值 = -4.4 dBTP · 样本峰值 = -4.36 dBFS · 无削波**。
尾音 22.40–23.00 平滑淡出至 −∞；开头 0.00 直接起音（无前导静音）。

## 混音建议（给 trailer-director）

- 母带已按 **−15.5 LUFS / TP ≤ −1.5 dBFS** 做好；**直接使用、不要再加响度归一**。ffmpeg 混流示例：
  ```bash
  ffmpeg -i video.mp4 -i game-trailer-cue.wav -c:v copy -c:a aac -b:a 192k -ar 48000 -shortest out.mp4
  ```
- 若成片还有旁白/字幕音效需求：本片无旁白；`trailer-sfx/` 里的 hit 可在剪辑点上叠加，但注意与 cue 内同事件叠加会加倍，先试听再决定。
- 建议整体音频比视频晚 0 帧对齐；所有重音按切点精确落位（见下表，误差 ≤ 5 ms）。
- 成片若需再压到 −14 LUFS（平台目标），整体 +1.5 dB 即可，峰值仍 ≤ −0.5 dBFS；不建议超过 +2 dB。

## 同步表（cue points）

| 时间 (s) | 画面段落 | 音乐 / 和声 | 音效 / 事件（已在 cue 内） |
|---|---|---|---|
| 0.00 | BRAND 冷开场 | 下行 whoosh + 低 boom（D 小调张力进入） | whoosh 1800→220 Hz、低鼓 74→32 Hz + sub、纸声 |
| 0.55 | 印章落定 | Dm 铺底 (D-A-D-F-A) 自 0.55 渐入，约 0.8 可闻 | **朱印**（厚纸闷响 + 裂 + 木）、D4 钟、短计数 tick |
| 0.80–2.00 | 品牌定格 | D 小调脉冲（0.80 / 1.55 重拍，1.175 / 1.925 轻拍）+ 低弦张力 | 低脉冲、F3/D3 毛毡音、上行 whoosh 1.80 |
| 2.00 | 1,000 点阵 | 轻切口 + Dm(add9) 铺底；2.0 起 | 点阵 cascade 2.00–3.20（62 粒 click/ratchet，左右散落）、气流 whoosh |
| 2.85 | 红点落位 | 悬置保持 | **红点 ping**：880 Hz 软钟 + 1175 Hz 小钟 + 微光 + 轻低点 |
| 3.25 | 地图 / 抽身份 | 和声转 **Bb**（3.0 起），3.42 D4 → 3.80 F4 → 4.18 Bb4 上行动机 | **木牌 clack** + **印章**、纸声 3.82 |
| 4.50–6.00 | 身份确认 → 转场 | 和声转 **C**（4.50 起），4.58 G4 → 4.96 C5 → 5.34 E5 → 5.72 D5 | 4.55 起低弦 riser + 心跳 ×3（4.62 / 5.18 / 5.74）、上行 whoosh 4.95 |
| 5.90 | 切入九天 | C → 蓄势 | whoosh 500→3000 Hz、切口低鼓 5.98 |
| **6.00** | 九天 · 日 | **D 大调**铺底 + 120 BPM 脉冲（0.5 s/拍）；毛毡动机 D4–A4–F#4–A4–D5 | 切口鼓、beat 6.0/6.5/7.0、8 分 ratchet、纸声 6.04 |
| **7.10** | 九天 · 夜 / 烛 | 转 **Dm**（暗色）；暗毛毡 7.14 A3 → 7.42 F4 → 7.68 D4 → 7.94 A3 | 小木块 7.10、**烛火轻颤床** 7.10–8.10、蜡裂 7.35/7.78、beat 7.1/7.6/8.1 |
| **8.20** | 九天 · 雨 | 转 **Bb**；毛毡 8.24 Bb3 → 8.48 D4 → 8.74 F4 → 8.98 Bb4 | **雨幕 8.18–9.36** + **远雷滚 8.25**、beat 8.2/8.7/9.2 |
| **9.30** | 九天 · 写卷 | 转 **F**；毛毡 9.34 A4 → 9.62 C5 → 9.90 A4 → 10.16 F4 | **纸页 + 落笔 ×4**（9.32/9.62/9.92/10.18）+ 蘸墨 9.56、beat 9.3/9.8/10.3 |
| **10.40** | 九天 · 应急 | 转 **Asus4**（紧绷）；低弦 sting + 小二度毛毡摩擦 | **tick-tock 木梆 ×5**（10.40 → 11.40 交替高低）、心跳 10.55/11.05、riser 10.90 |
| **11.50** | 九天 · 九日格 | 转 **A**；毛毡 11.54 E4 → 11.74 A4 → 11.94 C#5 | **9 连 tick** 11.500–11.964、切口鼓、beat 11.5/11.75/12.0 |
| 12.20–13.00 | 冲向放榜 | 低弦 + whoosh 大幅 riser；心跳加速 | 6 连滚鼓 12.20–12.92、心跳 ×3、**12.97 大切口**（96→34 Hz） |
| **13.00** | 放榜 · 找名 | **Dsus4** 悬置（无旋律，只有低音/铺底/张力） | **卷轴 whoosh + 纸声**、**快速榜单 tick ×32**（13.05–14.17）、心跳 13.12/13.68、低脉冲 13.0/13.6/14.2 |
| **14.25** | 找到名字 | 短暂 **Dadd9** 暖光（0.95 s）；D5/A4 毛毡 | **明亮 ping**（880 + 1175 Hz 小钟 + 587 钟 + 微光）+ **轻印章/纸裂** |
| **14.80** | 0.94% 揭示 | 转 **Bb 小调**暗色铺底 + 低音持续 + 低弦 | **低沉钟 146.83 Hz** + **sub 70→34 Hz**（厚重、非锣）、心跳 ×3、毛毡 Bb3→D4→F4→Bb4、16.28 起 riser |
| **17.00** | 结局 + 分数 + 排行榜 | **D 大调回归**（Dadd9）；毛毡 D4 → A4 → F#4 → D5；17.42 起微光 | **结局大 hit**（92→36 Hz + 木 + 钟 146.83）、钟/微光 |
| 18.10–18.70 | 分数滚动 | 和声保持；18.10/18.72 A4/C5 毛毡 | **12 连上升 tick**（1750→3290 Hz，渐强） |
| 19.10 | 榜单行逐条出现 | 保持 | **D5–F#5–A5–D6 上行小钟 arpeggio** + 9 粒 ratchet + 微光 |
| 19.55 | “你”这一行 | 保持 | **“你”行 ping**（1174.66 + 880 Hz 小钟 + 587 钟 + 微光） |
| 20.00 | 片尾卡（结算落定） | **Dadd9 解决**，铺底 + 低音 + 长尾 | 轻落点 20.00 |
| 20.00–22.30 | 片尾卡 · 动机 | 毛毡：20.10 D4 → 20.42 A4 → 20.74 F#4 → 21.08 D5 → 21.55 A3 → 21.92 D4 → 22.25 F#4 | — |
| 20.55 | CTA 出现 | 保持 | **CTA 印章/pop**（轻朱印 + 587 Hz 小钟） |
| 21.00 | 片尾微光 | 保持 | 柔和 shimmer（1175/1480/1760/2349 Hz）+ 轻纸声 20.95 |
| 22.40–23.00 | 淡出 | Dadd9 长尾自然衰减 | 0.60 s 平滑淡出至静音；23.000 精确收尾 |

## `trailer-sfx/` 内容

**trailer 专用 hit（本 cue 中同一音源，可单独叠放/替换）**：`trailer-open-boom.mp3`, `trailer-dot-cascade.mp3`, `trailer-red-ping.mp3`, `trailer-thunder-rain.mp3`, `trailer-riser-1_8s.mp3`, `trailer-name-ping.mp3`, `trailer-low-reveal.mp3`, `trailer-cta-seal.mp3`, `trailer-grid-ticks.mp3`, `trailer-board-sparkle.mp3`。

**游戏 SFX 拷贝（与 `site/src/play/assets/audio/` 同源同文件）**：`sfx-stamp-vermilion`、`sfx-seal-final`、`sfx-board-drum`、`sfx-gong`、`sfx-bell-far`、`sfx-paper-unroll`、`sfx-paper-collect`、`sfx-brush-1/2/3`、`sfx-brush-lift`、`sfx-ink-dip`、`sfx-ink-spread`、`sfx-write-good`、`sfx-raindrop`、`sfx-cough`、`sfx-candle-blow`、`sfx-footsteps-patrol`、`sfx-night-watch`、`sfx-heartbeat`、`sfx-rank-up`、`sfx-leaderboard-reveal`、`sfx-success`、`sfx-fail`、`sfx-coin`、`sfx-warning`、`sfx-ui-click`、`sfx-ui-confirm`、`sfx-ui-tick`、`sfx-event-card`、`sfx-vermilion-mark`。

## 许可

全部为项目原创声音设计（程序化合成 + 本脚本）；无采样、无版权素材、无 AI 生成音频；可随项目自由使用与再剪辑，无需外部署名。音乐动机（D 调毛毡钢琴 / 非谐钟 / 纸墨雨夜语汇）与本项目原 54 s 原创配乐 `promo/assets/video/score.wav` 同源同作者。
