# V3「灯下铸卷」美术风格指南（Style Guide）

> 版本：**v1.0（收口版 · 色板/命名/稀有度/家族冻结；关键图已交付；含评审与接入说明）**  
> 作者：art-director-v3（task-47）｜日期：2026-12-19  
> 适用：`site/src/v3/` 全部美术、图标、场景、UI 皮肤、分享卡与预告取材。  
> 真源：`design/12-v3-implementation-plan.md` §3、`design/11-keju-v3-blueprint.md` §7、`design/v3-content-tables.md` §1、`design/02-art-bible.md`、`review/cinema-pass-1.md`。  
> **本文 v0.9 的色板 token、稀有度编码、12 母题家族、文件命名自发布起即可执行；后续只做补充，不改名、不改色值。**

---

## 0. 一页速览（先看这 12 条）

1. **概念**：「灯下铸卷」——号舍是工坊，卷案是铁砧，朱笔是锤，烛火是炉，墨是铁水，朱批是淬火后落下的印。  
2. **一句话气质**：雨夜、暗场、一烛如炉；冷雨青压边，暖烛金做主光，朱砂只在判决与印上出现，纸白只在“卷”和“史料”上出现。  
3. **暗场电影感**不是“把底色刷黑”：是**光的等级**——一个最亮点（烛焰/朱印/大数字）＋一层暖光池＋冷雨/暗角/颗粒包边；其余都退到暗部。  
4. **金色是稀缺资源**：只用在大数字、神笔/朱批高光、传说（L）边框、金榜/及第印与品牌金线。**C/U/R/E 不用金**，否则金就廉价了。  
5. **纸是反差**：整屏只有两类纸——暗场里的「卷」（米白纸卡/朱卷）与「史料卡」；纸卡要像被灯照到的纸，不要做旧撕边、不要伪古籍。  
6. **不画写实**：不描摹真实古画/文物/照片，不生成或伪造历史人物肖像；主考用逆光剪影/官帽/朱批手，考生用概括剪影（无五官）。  
7. **符号三重编码**：破/败/平/佳/神 = 形状 + 颜色 + 文字（见 §10），不只靠颜色；色盲与 32px 小图都要能分辨。  
8. **诚实标注**：游戏化数值/概率/卷评/主考修正与史实分开；图上不伪装“史料”；0.94% 不作主视觉卖点。  
9. **镜头语言**：场景=16:9 满幅（2400×1350 或 1920×1080）；主屏暗玻璃 HUD 压在场景上；**左侧 6–8% 与顶部 72–96px 是安全区**，重要细节放右/下/中。  
10. **文件名即契约**：`assets/art/v3/{key,scenes,examiners,endings,relics,symbols}/<name>`；不得重名，不得改 `key/` 下已有名。  
11. **体量**：单张场景 ≤250KB、单图标 ≤8KB、单关键图 ≤300KB；全部 SVG 内联样式/渐变自包含，无外链字体/位图；`<title>`/`<desc>` 齐备。  
12. **先看成品再看规范**：`assets/art/v3/key/preview.html`（关键视觉总览 + 标题/主屏/结局/分享叠层演示 + 色板/稀有度/安全区）、`key/key-zhupi-marks.svg`（五签符号一图流）、`key/key-board.svg`（1600×3060 一图流规范板）。

---

## 1. 视觉概念：「灯下铸卷」

### 1.1 隐喻 → 画面语法

| 玩法概念 | 视觉隐喻 | 画面语法（怎么画出来） |
|---|---|---|
| 号舍（九天六夜） | **工坊** | 青砖窄室、木案、油布帘、雨漏；砖缝冷、光池暖；空间压窄（门框/梁/墙壁入画），制造“一烛之界” |
| 卷案 | **铁砧** | 厚木案面与砚台/铜镇纸形成块面重影；纸铺其上，被镇纸压住角；案面有刀刻般的朱丝栏与旧墨痕 |
| 朱笔 | **锤** | 笔锋落纸的瞬间；朱批圈/点/斜笔是“锤印”；佳笔/神来 = 朱圈+金屑；破卷 = 墨团/纸裂（不血腥） |
| 烛火 | **炉** | 画面最亮点：焰芯 `#FFDCA2` → 焰身 `#F0B45E` → 橙红 `#C9833B`；同心径向光池；照亮纸/手/砖，边缘迅速衰减；灯温低 = 焰小、光池缩、冷青反上来 |
| 墨 | **铁水** | 砚池/墨团不必纯黑：深墨里带一点暖反光 `#3A2E22` 与冷边 `#1A2A30`；浓墨若有熔光（文思/神来时）用极低 opacity 金/朱内缘，不画“发光特效” |
| 朱批 / 榜 | **淬火与印** | 朱砂 `#B8452F` 做印面/大圈/大色块；小字用 `#E58A6E`（夜底）或 `#7E2A20`（纸底）；印面缺墨、不完美、不描金 |
| 文思泉涌 | **炉火转金** | 全屏暖度 +8~12%、烛焰变亮/变金、卷面浮起金屑与墨花、背景音升调；不是紫色魔法/仙气 |
| 雨 | **意外** | 冷青 `#3A5560`/`#9FB3B6`、斜向雨线、檐滴、湿砖反光；雨幕只在边缘和上半部，不盖住主光池与数字 |
| 落榜/冷 | **炉冷** | 光池缩到一点余烬 `#C9833B`，雨青与灰墨占主导；`#7E2A20` 深朱只作印与标题，不比“血红”更艳；不阴森、不恐怖 |

### 1.2 三条不可妥协的视觉原则

1. **单主光**：每个画面只有一个最亮焦点（烛焰 / 朱印 / 大数字），其余亮度依次递减。禁止平光、禁止通体高亮、禁止红金同时满屏。
2. **暗部有内容**：暗场不是死黑。`#0B0F10 → #162326 → #1F3034` 三级墨色 + 砖/木/纸/雨的低对比纹理；但对比始终压在 15% 以内，不能抢过文字。
3. **纸与印是“硬”的**：纸白 `#F7EFDD`、朱砂 `#B8452F`、金 `#C9A45C` 是画面里最“实”的三块颜色；它们出现的位置就是视线落点，也是信息落点。

### 1.3 三个尺度

- **尺度 A · 场景**（满幅 16:9 暗场）：号舍、贡院、桂榜、殿试、文房摊、结局舞台。电影感来源：光池、景深层次（前/中/后景）、雨/雾/尘、暗角。
- **尺度 B · 器物**（64×64 图标 / 600px 插图）：文房 72 件、签筒、朱批符号、五类签。要点：轮廓可辨、有限色、材质靠 2–3 个高光/暗部交代。
- **尺度 C · 符号**（印、圈、点、斜笔、线、框）：印章、朱批、稀有度边框、HUD 小图标。要点：形状优先，32px 仍可辨，颜色是第二编码。

---

## 2. 色板与 token（已冻结）

> 对比度均为 WCAG 2.x 实算（脚本核算，2026-12-19）。**正文/小字 ≥4.5:1；大字（≥24px 或 ≥19px 粗体）≥3:1；非文本图形（边框/图标/焦点）≥3:1。**  
> 夜底小字 **不要** 直接用 `#B8452F`（3.61:1 on ink-0）——用 `--v3-vermilion-text: #E58A6E`（7.52:1）或 `--v3-candle`；`#B8452F` 只做印面、大色块、大号装饰字。

### 2.1 墨/夜（舞台与面板）

| Token | Hex | 用途 | 对比/限制 |
|---|---|---|---|
| `--v3-ink-0` | `#0B0F10` | 页面/舞台最深底、暗角落点 | 基准底 |
| `--v3-ink-1` | `#10171A` | 号舍夜底、暗场第二层 | 基准底 |
| `--v3-ink-2` | `#162326` | 暗玻璃面板底、墨牌图标底 | 面板基准 |
| `--v3-ink-3` | `#1F3034` | 抬起面、受光砖、hover 底 | 面板/砖 |
| `--v3-ink-4` | `#2A4045` | 分隔线、湿砖、暗玻璃描边 | 仅图形/边线 |
| `--v3-haze` | `#3A5560` | 雨青：雨雾、冷光池、远景砖（**装饰**） | 2.43 on ink-0 → 禁小字 |
| `--v3-rain-deep` | `#243B43` | 雨夜深部、冷色阴影 | 仅图形 |

### 2.2 暖烛 / 金（主光与价值）

| Token | Hex | 用途 | 对比/限制 |
|---|---|---|---|
| `--v3-candle` | `#F0B45E` | 烛光主色：图标/强调/进度/数值 | 10.45 ink-0；8.75 ink-2 |
| `--v3-candle-hi` | `#FFDCA2` | 焰芯、高光、标题强调 | 14.69 ink-0 |
| `--v3-candle-deep` | `#C9833B` | 烛光暗部、次强调、余烬 | 6.23 ink-0；5.22 ink-2 |
| `--v3-gold` | `#C9A45C` | 金线、品牌、L 边框、金榜 | 8.21 ink-0；纸底禁文字（2.05） |
| `--v3-gold-hi` | `#E8C982` | 夜底金文字/高光、神笔/传说 | 12.03 ink-0 |
| `--v3-gold-deep` | `#8A6A33` | 金暗部/金线阴影/纸底金线 | 纸底仅图形（4.38 on paper） |
| `--v3-gold-text` | `#7E5A20` | **纸底**金/及第文字 | 5.44 on paper；4.43 on list → 榜纸用 `#6E4E1C` |
| `--v3-glow` | `rgba(240,180,94,.38)` | 径向暖光池 | 仅渐变/叠加 |

### 2.3 朱砂（判决与印）

| Token | Hex | 用途 | 对比/限制 |
|---|---|---|---|
| `--v3-vermilion` | `#B8452F` | 印面、大圈、大色块、主 CTA 底（配纸白字） | 3.61 on ink-0 → 夜底禁小字；纸白字 on 朱 ≈4.5+ 需按实际底核 |
| `--v3-vermilion-deep` | `#7E2A20` | 纸底朱字、深印、榜纸朱字 | 8.19 on paper；6.67 on list |
| `--v3-vermilion-hi` | `#D96A4C` | 夜底图形/描边/大字、L?否 | 5.61 ink-0；4.70 ink-2；4.00 ink-3 → ink-3 上只做图形 |
| `--v3-vermilion-text` | `#E58A6E` | **夜底朱色小字/警示/欠额** | 7.52 ink-0；6.29 ink-2；5.35 ink-3 |
| `--v3-vermilion-on-paper` | `#A63B2A` | 纸底朱印/朱批/重要标签 | 5.59 on paper；4.60 on paper-2 |
| `--v3-red-rule` | `rgba(166,59,42,.28)` | 朱丝栏/纸面格线 | 仅线 |

### 2.4 纸（卷与史料）

| Token | Hex | 用途 | 对比/限制 |
|---|---|---|---|
| `--v3-paper` | `#F7EFDD` | 纸卡/卷面/史料卡底 | 纸底基准 |
| `--v3-paper-2` | `#E9D9B9` | 纸次级/折痕/旧纸边 | 纸底基准 |
| `--v3-paper-deep` | `#D3BF98` | 纸边阴影/描边/禁用 | 不承小字 |
| `--v3-paper-ink` | `#2A2118` | 纸面主文字 | 13.80 on paper；11.24 on list |
| `--v3-paper-muted` | `#6C5E4C` | 纸面图注/次级 | 5.49 on paper；4.51 on paper-2 |
| `--v3-list` | `#EAD9A2` | 榜纸（桂榜/金榜） | 2.5 节沿用 V2 |
| `--v3-list-2` | `#DFC983` | 榜纸次层/卷轴背 | 仅图形 |
| `--v3-list-ink` | `#2A2118` | 榜文墨字 | 11.24 on list |
| `--v3-list-red` | `#7E2A20` | 榜上朱印/朱字 | 6.67 on list |

### 2.5 雨青 / 冷（雨夜、落榜、失手）

| Token | Hex | 用途 | 对比/限制 |
|---|---|---|---|
| `--v3-rain` | `#9FB3B6` | 雨线、冷高光、雨夜次级文字 | 8.80 ink-0；7.37 ink-2 |
| `--v3-rain-hi` | `#BEE3EA` | 雨滴/冷反光最亮点（极少量） | 仅高光 |
| `--v3-rain-mid` | `#6E8A92` | 雨雾、湿砖反光 | 仅图形/大块 |
| `--v3-rain-teal` | `#3A5560` | 冷光池、雨幕基底 | 仅图形（2.43） |

### 2.6 文字 / 状态 / 语义

| Token | Hex | 用途 | 对比（ink-0 / ink-2 / paper） |
|---|---|---|---|
| `--v3-text` | `#F4EBD8` | 夜底主文字 | 16.26 / 13.61 / — |
| `--v3-text-2` | `#C9B99C` | 夜底次级文字 | 10.00 / 8.37 / — |
| `--v3-text-3` | `#A3957D` | 夜底图注/元信息（≥12px） | 6.56 / 5.49 / — |
| `--v3-muted` | `#8F836C` | 夜底弱化文字（仅 ≥14px 或非关键） | 5.17 / 4.32（ink-2 仅大字/非关键） |
| `--v3-focus` | `#F7DCA0` | 夜底焦点环 | 13.75 / — |
| `--v3-positive` | `#A9BFA0` | 正向/恢复/达标（鼠尾草绿，非荧光绿） | 9.77 / 8.17 / — |
| `--v3-danger` | `#E08A70` | 损失/欠额/警示 | 7.37 / 6.17 / — |
| `--v3-danger-on-paper` | `#9C3A28` | 纸面警示字 | — / — / 6.4+ |
| `--v3-focus-on-paper` | `#1F5A8A` | 纸面焦点环（沿用 V2 蓝焦点） | — |

### 2.7 稀有度 / 类别色（**颜色 + 几何双重编码**，见 §7）

| 编码 | 色 | Hex | 几何/角标 | 说明 |
|---|---|---|---|---|
| C 普通 | 骨色 | `#B7A98F` | 1.5px 单线圆角；右下 1 点 | 素纸/骨器感 |
| U 精良 | 青瓷 | `#8FB3A8` | 1.5px 单线；右下 2 点 | 青瓷/雨青 |
| R 稀有 | 靛蓝 | `#86A0CC` | 2px 双线（外粗内细）；左上小菱形 | 靛青/夜蓝 |
| E 史诗 | 紫檀 | `#C18BAE` | 2px 双线 + 四角角括 | 紫檀/绛紫，不用亮紫 |
| L 传说 | 暖金 | `#E8C982` / `#C9A45C` | 2px 双线 + 四角角饰 + 顶部焰冠/菱形 + 极轻金洗底 | **唯一用金的稀有度** |
| T 禁物 | 朱砂 | `#D96A4C` / `#B8452F` | 2px 断线裂角框（2 处断口）+ 右下「禁」小印；重罪=暗红烟底；双刃=金/朱分边 + 小刃纹 | 不美化、不发光、不给传说金 |
| H 传家宝 | 随所属稀有度 | 随稀有度 | 稀有度框 + **左上朱绳结** + 内圈 1px 纸色/丝线细框 + 温润旧纸底 | 不另设色，靠“绳结+内框”识别；共 6 件 |
| X 消耗品 | 骨/暖金 | `#C9A45C`（55%） | 右上切角票签形 + 1px 虚线内框 + 右下「用」点 | 一次性；不占文房栏 |

> **为什么不用“C 暗金→U 铜金→R 金→E 亮金→L 亮金”的金色阶梯？** 金色一多就廉价，且五档金在 32px 下无法区分。改用「骨→青瓷→靛蓝→紫檀→暖金」的材质进阶：每档色相可分，形状再分，金色留给最高档与神笔/朱批高光。禁物用朱砂+裂框，与“传说金”形成危险对照。

### 2.8 CSS 变量建议（供 ui-lead 参考；`v3.css :root` 可直接抄）

```css
:root {
  /* ink / stage */
  --v3-ink-0:#0B0F10; --v3-ink-1:#10171A; --v3-ink-2:#162326; --v3-ink-3:#1F3034; --v3-ink-4:#2A4045;
  --v3-haze:#3A5560; --v3-rain-deep:#243B43;
  /* candle / gold */
  --v3-candle:#F0B45E; --v3-candle-hi:#FFDCA2; --v3-candle-deep:#C9833B;
  --v3-gold:#C9A45C; --v3-gold-hi:#E8C982; --v3-gold-deep:#8A6A33; --v3-gold-text:#7E5A20;
  --v3-glow:rgba(240,180,94,.38);
  /* vermilion */
  --v3-vermilion:#B8452F; --v3-vermilion-deep:#7E2A20; --v3-vermilion-hi:#D96A4C;
  --v3-vermilion-text:#E58A6E; --v3-vermilion-on-paper:#A63B2A; --v3-red-rule:rgba(166,59,42,.28);
  /* paper / list */
  --v3-paper:#F7EFDD; --v3-paper-2:#E9D9B9; --v3-paper-deep:#D3BF98;
  --v3-paper-ink:#2A2118; --v3-paper-muted:#6C5E4C;
  --v3-list:#EAD9A2; --v3-list-2:#DFC983; --v3-list-ink:#2A2118; --v3-list-red:#7E2A20;
  /* rain */
  --v3-rain:#9FB3B6; --v3-rain-hi:#BEE3EA; --v3-rain-mid:#6E8A92; --v3-rain-teal:#3A5560;
  /* text / status */
  --v3-text:#F4EBD8; --v3-text-2:#C9B99C; --v3-text-3:#A3957D; --v3-muted:#8F836C;
  --v3-focus:#F7DCA0; --v3-positive:#A9BFA0; --v3-danger:#E08A70; --v3-danger-on-paper:#9C3A28;
  /* rarity (double-coded) */
  --v3-r-c:#B7A98F; --v3-r-u:#8FB3A8; --v3-r-r:#86A0CC; --v3-r-e:#C18BAE;
  --v3-r-l:#E8C982; --v3-r-l-deep:#C9A45C; --v3-r-t:#D96A4C; --v3-r-t-deep:#B8452F;
  --v3-r-x:#C9A45C;
  /* type */
  --v3-font-serif:"Noto Serif SC","Songti SC","STSong","SimSun",serif;
  --v3-font-latin:"Newsreader","Iowan Old Style","Palatino Linotype",Georgia,serif;
  --v3-font-mono:"IBM Plex Mono","SFMono-Regular","Menlo",Consolas,monospace;
  /* geometry */
  --v3-radius-s:4px; --v3-radius-m:8px; --v3-radius-l:14px;
  --v3-safe-x:6vw; --v3-safe-top:84px; --v3-panel-w:min(440px,36vw);
}
```

**UI 用色规矩（避免廉价感）**
- 大块面用 `--v3-ink-0/1/2`；**不要用纯黑 `#000` 或纯白 `#fff`**（纸白最高 `#F7EFDD`，高光最多 `#FFDCA2`）。
- 暗玻璃面板：`linear-gradient(160deg, rgba(22,35,38,.86), rgba(11,15,16,.92))` + `1px solid rgba(201,164,92,.22)` + 内侧顶部 1px 暖高光；**不要**大面积 `backdrop-filter: blur(20px)`（低端机卡），用半透明暗底即可；可保留 6–10px 模糊作增强。
- 主 CTA：朱底纸白字（`#B8452F` + `#F7EFDD`）或暖金描边暗底；每屏最多 1 个实心朱 CTA，其余描边/文字按钮。
- 描边/金线：`rgba(201,164,92,.35)` 细线即可；禁止 2px 以上金色发光描边、禁止 `box-shadow` 金晕滥用（最多 CTA 一处极轻暖晕）。
- 渐变：只允许**同色系暗部渐变**与**径向暖光池**；禁止红→金、紫→蓝、彩虹渐变；禁止彩虹/霓虹发光。
- 焦点：夜底 `outline: 2px solid var(--v3-focus)` + `outline-offset: 3px`；纸底 `#1F5A8A`。

---

## 3. 光线与氛围（电影感的 80% 在这里）

### 3.1 光的等级（从上到下）

| 等级 | 元素 | 亮度/色 | 规则 |
|---|---|---|---|
| L0 焦点 | 烛焰芯、朱印、大数字、金榜题名 | `#FFDCA2` / `#E8C982` / `#F7EFDD` | 每屏 1–2 个，禁止满屏高光 |
| L1 主光池 | 烛光/炉光落在纸、案、手、砖上 | `#F0B45E` → `#C9833B`，径向渐变 | 以烛焰为圆心，半径约屏高 0.45–0.65；边缘衰减到 0 |
| L2 环境暖 | 砖墙受光面、木案、器物暖边 | `#1F3034` + 暖叠 8–18% | 只出现在主光池范围内 |
| L3 冷环境 | 雨夜窗/门缝/檐外、雨幕、湿砖 | `#3A5560` / `#243B43` / `#9FB3B6` | 压边、压角、压上半部；冷不要盖过主光 |
| L4 深暗 | 暗角、梁下、画框外 | `#0B0F10` | 暗角椭圆/径向，四角压到 85–95% 不透明 |

### 3.2 场景光色配方（可直接套）

| 氛围 | 主光 | 冷光/环境 | 光池位置 | 适用 |
|---|---|---|---|---|
| 夜·烛（主屏/标题） | `#F0B45E` 半径 55% | 雨青 `#3A5560` 压右上/外缘 | 画面右中（烛焰） | study-night、title、ending 暖 |
| 雨夜 | `#E8A24C` 半径 42% | `#3A5560` + 雨线 `#9FB3B6` 15–35% | 烛焰周围，光池收小 | 雨天 event、xiangshi-fail、huishi-fail |
| 文思金 | `#FFDCA2` + `#F0B45E` 半径 65% + 金屑 | 冷光退到 8% 以下 | 卷面中心 + 烛焰双亮（但只算一个焦点组） | 文思窗口、神来、ending 及第 |
| 日·冷灰 | `#C9B99C` 弱暖（低饱和） | `#3A5560` 主导、砖面提亮到 `#2A4045` | 门缝/天光在左上 | 白天开局、入场、会试 |
| 暮/桂榜 | `#C9833B` 低角度暖 + 金 `#C9A45C` | `#243B43` 压底 | 榜纸受光 | gui-bang、juren-silence |
| 冷·落榜 | `#C9833B` 余烬（小、弱） | `#3A5560`/`#243B43` 主导 + 雨 | 只有 1 个小点余烬 | xiangshi-fail、huishi-fail、early（更冷） |
| 殿试 | `#E8C982` 金 + `#FFDCA2` 顶光 | `#2A4045` 殿柱暗部 | 上方/前方宫殿光，烛退为点 | dianshi |
| 文房摊/商店 | `#F0B45E` 灯 + `#C9A45C` 金线 | `#162326` 暗铺 | 摊面中央暖池 | shop |

### 3.3 暗场电影感的 6 个构件（每张场景至少 4 个）

1. **光池**：径向渐变（`#F0B45E` 32% → 12% → 0），叠加在纸/案/墙；可用 `mix-blend-mode: screen` 思路在 SVG 里用 `opacity` 近似。
2. **暗角**：四周径向压暗 `#0B0F10`，四角 85–95%；让视线落到中心/右侧。
3. **颗粒**：极轻噪点（feTurbulence `baseFrequency=.8–1.2`，opacity 4–7%）或 CSS 颗粒；不要肉眼可见的“沙尘噪”。
4. **景深**：前景暗（案沿/笔/镇纸剪影）→ 中景亮（纸/手/烛）→ 背景退（砖墙/雨幕，对比 ≤15%）。
5. **雨/湿**：雨线斜 8–14°、15–35% 透明度、长短随机；檐滴/积水反光；湿砖在光池边缘加冷高光。
6. **微尘/金屑/火星**：只在光池内、极少量（≤24 粒），暖色 20–50% 透明，大小 1–3px；文思时变金屑。

### 3.4 光线红线

- 禁止均匀打亮整屏、禁止“赛博霓虹描边”、禁止镜头光晕（lens flare）圆斑、禁止彩色外发光、禁止 3D 高光塑料感。
- 禁止让雨/颗粒/暗角压过前景文字与 HUD 的对比度；场景图在 UI 里使用时必须叠 scrim（见 §14）。
- 烛焰可动（轻微摇曳 2–4s），但静止帧必须完整好看（reduced-motion 下不依赖动画）。

---

## 4. 构图与版式

### 4.1 画幅与安全区

| 用途 | 画幅 | viewBox | 安全区/注意 |
|---|---|---|---|
| 标题主视觉 `key/key-title.svg` | 16:9 | 1920×1080 | **左侧 x 80–820、y 96–640 为品牌留白区**（暗、低对比、无高光细节）；主场景在右 56%；顶部 72px 留给站点导航；底部 96px 留给 CTA/脚注 |
| 主屏场景 `scenes/study-night.svg` | 16:9 | 2400×1350（或 1920×1080） | 左 6vw 为 hero 大字/HUD；右侧 34–38vw 为暗玻璃面板落位；画面焦点（烛/卷案）放中右；底部 96px 留给场额条 |
| 主屏卷案叠层 `key/key-desk-overlay.svg` | 16:9 | 1920×1080 | 低对比满幅；中部偏左压暗（HUD/大字可读）；细节在右/下；可作 `background-image` 叠在场景上或独立使用 |
| 结局舞台 `key/key-ending-stage.svg` | 16:9 | 1920×1080 | 左侧/中部为标题+印章落位；右侧留给记分卡；大印/朱批圈放中右；四角压暗 |
| 结局单场景 `endings/*.svg` | 16:9 | 1920×1080（或 2400×1350） | 与结局舞台同一光色预设；不写结局名（由 UI 排字） |
| 场景/主考/环境 | 16:9 或 3:2 | 1600×900 / 1200×800 | 主考剪影居右或中，留左/上排字空间 |
| 图标 | 1:1 | 64×64（外框） | 主体占 40–48px；安全边 6–8px；32px 可辨 |
| 分享卡边框 | 4:5 | **1080×1350**（与 ui-lead canvas 一致） | 顶部 168 / 底部 176 / 左右 34 为边框带；内容安全区 **x 80–1000、y 180–1170**；底部 96px 不放关键信息 |
| OG/分享横图 | 1200×630 | 1200×630 | 左文右图；标题 ≥72px；安全边 60px |

### 4.2 三种镜头模板

- **模板 A · 一烛之界（主屏/标题）**：近景号舍内，案面斜向入画占下 1/3；烛焰在右中（x≈68%，y≈56%）；卷纸在中下（x≈48–72%）；人物剪影/手在左中暗部或案后；雨/门缝在右上冷区；左侧留暗做品牌/大字。
- **模板 B · 满幅长卷（桂榜/殿试/贡院）**：水平展开的对称或斜向透视建筑/榜墙；光从上方或一侧进入；大量负空间做“仪式感”；前景用纸/栏/人剪影托底；避免“舞台幕布+聚光灯”的晚会感。
- **模板 C · 器物特写（文房/结局/反应条）**：单件/三件器物特写（印、笔、卷、砚、签筒），深底 + 一束暖光 + 投影；留白 40% 以上；不做产品摄影高光，用版画式块面 + 有限渐变。

### 4.3 版式层级（key art / 分享卡）

- **Kicker**：等宽小字 11–12px、字距 0.16em、暖金/纸白 70%；如 `V3 · 灯下铸卷 / BY CANDLELIGHT`。
- **主标题**：中文衬线 120–180px（桌面）/ 72–96px（移动）；字重 700–900；颜色纸白 `#F4EBD8` 或暖金 `#E8C982`；**主标题不加描边、不加投影、不加红金渐变**；最多一个字用朱砂/金色。
- **英文副题**：Newsreader Italic 28–40px，暖金 `#C9A45C` 或纸白 70%；不抢中文。
- **正文/引文**：16–18px；行高 1.75–1.9；夜底 `#F4EBD8`，次级 `#C9B99C`。
- **数字**：IBM Plex Mono / 等宽衬线 700；`font-variant-numeric: tabular-nums`；大数字 72–140px，暖金/纸白；单位小 14–16px、次级色。
- **纸卡**：纸白底 `#F7EFDD`，纸墨字 `#2A2118`，纸边 1px `rgba(42,33,24,.18)` + 底部 2–4px 暖影；圆角 ≤6px；不要撕边、不要卷轴木杆（桂榜卷轴除外）。
- **暗玻璃卡**：见 §2.8；圆角 8–12px；边线金 22–35%；标题暖金/纸白；正文纸白 80%。

---

## 5. 材质语言

| 材质 | 主色/暗部/高光 | 画法（矢量） | 禁止 |
|---|---|---|---|
| **纸**（卷/史料卡） | `#F7EFDD` / `#E9D9B9` / `#FBF7EC` | 大块面 + 2–3 条极淡纤维短线 + 边缘 2–4% 暗角；朱丝栏用 0.28 透明红细线；折痕用 4–6% 暗线 | 做旧烧边、撕纸、泛黄滤镜、密集纹理压字 |
| **墨** | `#1A1713` / `#0B0F10` / 暖反光 `#3A2E22` | 块面 + 1–2 个锐利高光/反光边缘；墨团用 2–3 层不规则 blob 叠加；墨花用放射短线 + 圆点 | 纯黑死块无层次、发光墨、紫色魔法墨 |
| **朱砂** | `#B8452F` / `#7E2A20` / `#D96A4C` | 印面块 + 缺墨小孔（3–8 个 1–3px 纸色点）+ 边缘 0.5px 不规则；朱批圈用粗细变化的弧线（起笔细、收笔顿） | 描金印、渐变红印、完美几何圆、荧光朱 |
| **铜/金** | `#C9A45C` / `#8A6A33` / `#E8C982` | 暗面 + 窄高光带（不宽于 1/4 面）+ 极淡铜绿 `#3A5560` 边缘；线条金用 0.5–1.5px | 金属拉丝渐变、塑料反光、彩虹金 |
| **木** | `#2A2118` / `#3B2E22` / `#4A392A`（受光 `#6B4F33`） | 大色块 + 3–6 条木纹暗线 + 案沿高光线；用块面而非写实木纹 | 写实木纹贴图、红木亮漆 |
| **雨/水** | `#9FB3B6` / `#5C7479` / `#BEE3EA` | 斜线 15–35% 透明 + 少量水滴/檐滴 + 湿砖冷反光带 | 卡通雨滴、洪水、水花四溅特效 |
| **烛焰** | `#FFDCA2` / `#F0B45E` / `#C9833B` / 焰底 `#E06A3A` | 2–3 层水滴形：外焰暖橙、内焰亮金、焰芯白；外圈 2–3 层径向光晕；烛身蜡泪 1–2 条 | 火球、爆炸、蓝焰（除非特殊） |
| **灰/金屑** | 灰 `#8F836C` 40% / 金 `#E8C982` 70% | 小点/小片（2–5px），只在光池内；焚稿有纸灰卷边 | 暴风雪式粒子、彩纸屑 |
| **砖** | `#1F3034` / `#162326` / 受光 `#2A4045` | 横竖砖缝 4–8% 暗线 + 受光面 8–12% 暖叠；砖面轻微色差；缝隙宽度一致 | 写实砖照片、脏污贴图 |

> **文字规范（在-world 文物 vs UI）**：卷面/榜文/号舍牌/朱批/印章用**繁体**（如《大學》、理明辭達、閱卷、桂榜、鄉試、地字叁拾伍號、及第、金榜）；UI 文案用简体（zh）/英文（en）。卷面/榜文中的**人名/名单一律为虚构示意**（在 `<desc>` 标注，不冒用真实金榜/真实进士名录）；引用真实历史人物只在史料卡/文案中并附来源。  
> **统一笔触**：轮廓 1.5–2.5px 暗线（`#0B0F10` 60–80%），受光边 1–1.5px 暖线（`#F0B45E` 50–80% 或 `#FFDCA2` 60%）；块面为主，渐变只做光池/体积过渡；禁止到处描边（描边只给前景主体与关键器物）。

---

## 6. 字体层级

- **中文**：`"Noto Serif SC","Songti SC","STSong","SimSun",serif`（站内自托管优先；SVG 作为 `<img>` 时回退系统宋体，已验证 macOS 为 Songti SC）。
- **西文/斜体**：`"Newsreader","Iowan Old Style","Palatino Linotype",Georgia,serif`；斜体用于副题、引文、结局英文名。
- **数字/标签**：`"IBM Plex Mono","SFMono-Regular","Menlo",monospace`；等宽、字距 0.06–0.16em；用于 kicker、档案号、概率、分数、日期。
- **字重**：标题 700–900；正文 400；强调 600；不要用 300 细体做夜底小字（易糊）。
- **字号阶梯（桌面 → 移动）**：Display 96–156 → 56–72；H1 48–64 → 36–40；H2 28–36 → 24–28；H3 20–24 → 18–20；正文 16–18 → 15–16；小字 12–13 → 12；kicker 11–12。
- **行长**：中文 28–38 字/行；英文 60–75 字符；纸卡正文不超 34 字/行。
- **SVG 文字**：关键图最多 2–3 行文字（标题、副题、kicker）；其余交给 HTML；SVG 内 `<text>` 需带 `font-family` 栈并预留宽度余量（不同字体宽度差 10–15%），且**不要依赖文字做唯一信息**（缩略图/无字体时仍成立）。
- **禁止**：书法字体（伪古风）、毛笔手写体、描边字、渐变字、艺术字变形、全大写中文。

---

## 7. 图标规范（72 文房 + 符号）

### 7.1 规格

- **画布**：`viewBox="0 0 64 64"`，`width/height="64"`；**主体安全区**：x/y 8–56（48px），外框占 2–62。
- **底板**：圆角墨牌 `rect x=2 y=2 w=60 h=60 rx=11`；`fill=url(#plate)`（`#162326` → `#0B0F10` 斜向渐变）+ 中心径向微光（按家族色相，8–16% 不透明）+ 极轻内描边 `rgba(244,235,216,.06)`；**不要**玻璃高光/金属框/做旧裂纹底。
- **描边**：主体轮廓 1.8–2.4px（64 基准），圆头圆角；高光边 1–1.4px；细节线 ≥1.2px。
- **有限色**：墨 `#0B0F10/#162326`、纸 `#F7EFDD/#E9D9B9/#C9B48C`、暖烛 `#F0B45E/#FFDCA2/#C9833B`、朱 `#B8452F/#D96A4C/#7E2A20`、金 `#C9A45C/#E8C982/#8A6A33`、青瓷/雨青 `#8FB3A8/#3A5560/#86A0CC`、紫檀 `#C18BAE`、银 `#AEB6B2`。**单图标主色 ≤4 个 + 中性 2 个**；每个图标至多 1 个主色焦点。
- **可辨性**：32px 缩略时仍能认出“是什么”（轮廓/大色块/符号）；16px 仅作装饰。
- **命名**：`relics/<id>.svg`，`<id>` 严格等于 `relics.js` 的 id（见附录 A 的 72 个）；X10–X12 可选不纳入 72。符号：`symbols/<name>.svg`。
- **元数据**：`<title>` + `<desc>`；装饰性背景 `aria-hidden="true"`；根 `<svg role="img" aria-label="…">`；带 `data-rarity="C|U|R|E|L|T|X"`、`data-family="..."`。
- **体量**：单图标 ≤8KB（目标 2–5KB）；72 件合计 ≤500KB；无位图、无外链、无 `<filter>`（除了极轻的 `feGaussianBlur`，慎用，渲染 72 个会卡——**图标禁用滤镜**，用渐变/半透明层模拟柔光）。
- **无需独立 `manifest.js`**：id → 路径映射由 `relics.js` 的 `icon` 字段提供；图标席可附 `relics/manifest.json`/`preview.html` 供校验（不强制）。

### 7.2 12 母题家族（家族 → 主色相微光 → 成员，见附录 A）

| # | 家族 | 母题 | 微光/点缀（≤16%） | 数量 |
|---|---|---|---|---|
| 1 | 墨 | 墨锭、墨滴、墨海、墨花 | 墨蓝 `#5B6E8C` + 暖反光 | 5 |
| 2 | 砚镇 | 砚台（池/墨）、铜镇纸 | 青石 `#6E8A92` + 池内暖反光 | 5 |
| 3 | 纸卷 | 笺纸、朱丝栏、卷轴、信笺、蜡封、卷匣、残页 | 纸白 + 朱丝 | 13 |
| 4 | 笔 | 毛笔（锋/杆/毫）、笔架、批笔 | 暖金 + 朱锋 | 6 |
| 5 | 帖书 | 字帖、书册、帖页、程文 | 纸白 + 靛蓝 `#86A0CC` | 5 |
| 6 | 灯火 | 油灯、烛、烛剪、手炉、小炉、焚稿炉、姜汤 | 暖烛 `#F0B45E` 主光 | 8 |
| 7 | 香药食 | 香篆/香枝、药丸、参片、艾把、干粮 | 鼠尾草/青 `#A9BFA0` + 暖 | 9 |
| 8 | 签筒 | 竹签、签筒、上上签 | 竹黄 `#C9B48C` + 朱批符号 | 2 |
| 9 | 凭印 | 方印、银锭/银票、银簪、朱衣、号牌 | 朱砂 + 银 `#AEB6B2` | 5 |
| 10 | 护时 | 旧毡、更漏、续笔帖 | 毡灰 `#8F836C` + 水/沙 | 4 |
| 11 | 书楼 | 书楼/万卷、书箱 | 靛蓝 + 暖窗 | 2 |
| 12 | 禁物 | 字条、密札、小抄、文书、字约、红包、割卷、夜行 | 朱砂裂纹 + 暗烟；重罪=暗红烟底；双刃=金/朱分边 | 8 |

### 7.3 稀有度边框/角标（**叠加在底板上，见 §2.7**）

```text
C:  stroke #B7A98F(.62) 1.5  rx 11；右下 1×3px 圆点 #B7A98F
U:  stroke #8FB3A8(.80) 1.5  rx 11；右下 2×3px 圆点 #8FB3A8
R:  外 stroke #86A0CC(.85) 2 + 内 stroke #86A0CC(.35) 1 (inset 4)；左上小菱形 4px #86A0CC
E:  外 stroke #C18BAE(.90) 2 + 内 stroke #C18BAE(.40) 1 (inset 4)；四角角括（L 形 8px，2px）
L:  外 stroke #E8C982 2.2 + 内 stroke #C9A45C(.55) 1 (inset 4)；四角角饰（L 形 9px + 小点）；顶部小焰冠/菱形 #E8C982；内底 radial 金洗 8%
T:  外 stroke #D96A4C 2（断线：左上与右下各断 4px，裂角）；右下 10×10 朱印「禁」(#B8452F 底 + #F7EFDD 字，或仅朱框+禁字)；重罪：底叠暗红烟 radial(rgba(184,69,47,.22))；双刃：外框上边金 #C9A45C、其他朱，右下小「刃」菱形
H:  在所属稀有度框上叠：左上朱绳结（2 条 2px 弧线 + 4px 小结，朱 #B8452F）+ 内圈 inset 7 细线纸色 (.35)；底叠旧纸暖洗 6%
X:  clip 右上切角 10px + stroke #C9A45C(.60) 1.5 虚线 3 2；内框 inset 5 虚线 #C9A45C(.30)；右下小圆点
```

> 图标席已提出的“金色阶梯”方案由本表替换为材质进阶（骨/青瓷/靛蓝/紫檀/暖金），其余（圆角墨牌、有限色、每件独立构图、32px 可辨、禁物裂框/暗烟、传家宝朱绳结、消耗品票签切角）**全部采纳**。

### 7.4 图标模板（可直接复制）

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"
     role="img" aria-labelledby="t d" data-rarity="R" data-family="ink">
  <title id="t">松烟墨 · Pine-Soot Ink</title>
  <desc id="d">文房图标：墨锭与墨花；稀有度 R；游戏化道具，非历史文物描摹。</desc>
  <defs>
    <linearGradient id="plate" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#1B2A2E"/><stop offset="1" stop-color="#0B0F10"/>
    </linearGradient>
    <radialGradient id="fam" cx="50%" cy="42%" r="55%">
      <stop offset="0" stop-color="#5B6E8C" stop-opacity=".20"/>
      <stop offset="1" stop-color="#5B6E8C" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <!-- 1. 墨牌底 -->
  <rect x="3" y="3" width="58" height="58" rx="11" fill="url(#plate)"/>
  <rect x="3" y="3" width="58" height="58" rx="11" fill="url(#fam)"/>
  <!-- 2. 主体（示例：墨锭 + 墨花）—— 占 8..56，描边 2 -->
  <g stroke-linecap="round" stroke-linejoin="round">
    <path d="M21 39c5-3 9-8 11-15 1-3 2-6 1-9 5 2 8 7 7 13-1 7-6 13-13 17-4 2-8 1-9-2-1-2 0-3 3-4Z"
          fill="#2A2118" stroke="#E9D9B9" stroke-width="1.8"/>
    <path d="M27 33c3-4 5-9 5-14" fill="none" stroke="#C9A45C" stroke-width="1.4" opacity=".8"/>
    <circle cx="45" cy="22" r="2.2" fill="#F0B45E" opacity=".85"/>
  </g>
  <!-- 3. 稀有度框（R：双线 + 左上菱形） -->
  <rect x="3" y="3" width="58" height="58" rx="11" fill="none" stroke="#86A0CC" stroke-width="2" opacity=".88"/>
  <rect x="7.5" y="7.5" width="49" height="49" rx="8" fill="none" stroke="#86A0CC" stroke-width="1" opacity=".34"/>
  <path d="M3.6 12.6 6.6 9.6 9.6 12.6 6.6 15.6Z" fill="#86A0CC" opacity=".95"/>
</svg>
```

**验收（图标，逐件）**：32px 可辨；4 色以内 + 中性；主色焦点 1 个；与同家族成员有共同轮廓语言但不同构图；稀有度在 64px 与 32px 均可区分（色+形状）；禁物明显“危险/不可推荐”；无 emoji/纯文字/位图；无滤镜；文件名=id；体积 ≤8KB；`<title>/<desc>` 齐备；`preview.html` 可开。

---

## 8. 场景清单、命名与镜头

> 命名与路径为契约；**key 席与 scene 席不得重名**。`key/` 是 art-director 的“主视觉/叠层/母题”；`scenes/`、`examiners/`、`endings/` 是 scene-illustrator 的“全场景”。

| 目录 | 文件 | 职责（谁） | 内容要点 | 光色预设 |
|---|---|---|---|---|
| `key/` | `key-title.svg` | art-director | 1920×1080 标题主视觉：雨夜号舍+卷案+烛火+朱卷+品牌留白 | 夜·烛 |
| `key/` | `key-title-og.svg` | art-director | 1200×630 横版分享/OG 构图 | 夜·烛 |
| `key/` | `key-desk-overlay.svg` | art-director | 1920×1080 卷案/铁砧特写氛围叠层（**无人物**；可压在主屏场景上或独立用） | 夜·烛（低对比） |
| `key/` | `key-ending-stage.svg` | art-director | 1920×1080 结局仪式舞台：大印+朱批圈+光池+灰/金屑；不写结局名 | 暖金（模板，可用 CSS 叠冷光变体） |
| `key/` | `key-reaction-motif.svg` | art-director | 反应条母题：墨线轨+朱心+五档形/色/字+笔锋指针 | 文思金/朱 |
| `key/` | `key-zhupi-marks.svg` | art-director | 五类签朱批符号：破(墨团)/败(斜笔)/平(横线)/佳(朱圈)/神(双圈+金)＋特殊签边纹 | 墨/朱/金 |
| `key/` | `key-slip-tube.svg` | art-director | 签筒+五签+朱批符号；用于序章/帮助/商店/分享 | 夜·烛 |
| `key/` | `key-share-frame.svg` | art-director | 1080×1440 分享卡边框/印章/栏位（中心透明安全区） | 夜·烛/金 |
| `key/` | `key-board.svg` | art-director | 一图流规范板：色板/稀有度/符号/家族/字体 | — |
| `scenes/` | `study-night.svg` | scene-illustrator | 主屏全场景：雨夜号舍+木案+烛火+考生伏案+雨幕（满幅，含人物/墙/案） | 夜·烛/雨夜 |
| `scenes/` | `examination-hall.svg` | scene-illustrator | 开场/入场：贡院龙门/号舍巷道/明远楼剪影（不写实建筑测绘） | 日·冷灰/暮 |
| `scenes/` | `gui-bang.svg` | scene-illustrator | 桂榜：暗场榜墙/榜纸/灯笼/看榜人剪影 | 暮/桂榜 |
| `scenes/` | `dianshi.svg` | scene-illustrator | 殿试：宫殿暗部/殿柱/御案光/丹陛 | 殿试金 |
| `scenes/` | `shop.svg` | scene-illustrator | 文房摊：灯下摊面/器物/布棚/旧书 | 文房摊 |
| `scenes/` | `ending-ink.svg` | scene-illustrator | 通用结局舞台模板（可切 mood） | 模板 |
| `scenes/` | `reaction-ink.svg` | scene-illustrator | 反应条装饰层（墨线/水波/朱点；可由 CSS 叠） | 文思/墨 |
| `examiners/` | `examiner-fa.svg` `examiner-qi.svg` `examiner-teng.svg` | scene-illustrator | 主考剪影：重法度/喜奇崛/重誊录（逆光官帽+朱批手/袖，不做肖像） | 暖/冷边光 |
| `examiners/` | `env-rain.svg` `env-heat.svg` `env-candle.svg` | scene-illustrator | 环境纹样/气氛层：秋雨/酷热/灯影（可作条带/角饰） | 雨青/暖橙/烛 |
| `endings/` | `zhuangyuan.svg` `yijia.svg` `jinshi.svg` `juren-silence.svg` `huishi-fail.svg` `xiangshi-fail.svg` `early.svg` | scene-illustrator | 结局关键场景（单张或复用模板+光色/印）；不写结局名/分数 | 见 §9 |
| `relics/` | `<id>.svg` ×72 | relic-icon-illustrator | 见 §7 | — |
| `symbols/` | `slip-*.svg`、`seal-*.svg`、`review-*.svg`、`pattern-*.svg` | relic-icon-illustrator | 5 类签+特殊签、印章、卷式/卷评/类别图标 | — |

**场景通用要求**：满幅 16:9；暗场；单主光；左侧/顶部安全区；人物无五官、剪影/概括形；`<title>/<desc>` 标注“原创示意，非历史图像/非测绘”；单张 ≤250KB；无外链；无位图拼贴；如用 CSS 动画必须 `@media (prefers-reduced-motion: reduce){ *{animation:none!important} }`；静态帧完整。  
**scene 席 `study-night` 与 art 席 `key-desk-overlay` 的分工**：`study-night`=完整号舍场景（人物/墙/案/雨/烛），用于主屏满幅背景；`key-desk-overlay`=卷案/铁砧**特写叠层**（无人物，纸/墨/笔/镇纸/印/烛/墨花），用于标题、结局、加载、或叠在 `study-night` 上加深前景。两者构图互补，**不重名、不互相替代**。

---

## 9. 结局光色与印章模板

### 9.1 结局 mood 预设（11 canonical + early；UI 用 `data-mood`/类切换光层）

| 结局 id | 情绪 | 主光 | 冷/环境 | 朱/印 | 粒子 | 备选场景 |
|---|---|---|---|---|---|---|
| `zhuangyuan` | 极盛·孤高 | `#FFDCA2` + `#F0B45E` | `#2A4045` 压角 | 大印「状元」朱 `#B8452F`；金圈 | 金屑 + 极轻金雨 | `zhuangyuan` |
| `yijia` | 高光·克制的荣耀 | `#E8C982` + `#F0B45E` | `#243B43` | 大印「一甲」/「榜眼·探花」 | 金屑 | `yijia` |
| `jinshi` | 登第·开阔 | `#E8C982`→`#C9833B` | `#1F3034` | 大印「进士」 | 少量金屑 + 纸灰 | `jinshi` |
| `juren-silence` | 止步·暮色与沉默 | `#C9833B` 低角度 | `#243B43` + 暮青 `#3A5560` | 印「举人」朱 `#A63B2A`（暗） | 纸灰，无金雨 | `juren-silence` |
| `huishi-fail` | 会试落第·冷雨余烬 | 余烬 `#C9833B` 小点 | `#3A5560`/`#243B43` 主导 + 雨 | 印「落第」暗朱 `#7E2A20` | 雨线 + 纸灰 | `huishi-fail` |
| `xiangshi-fail` | 乡试榜外·炉冷 | 余烬小点 | 雨青主导 + 雨 | 印「榜外」暗朱 `#7E2A20`；**不用血红** | 雨线 + 纸灰 | `xiangshi-fail` |
| `early`（collapse/paper-unfinished/abandon） | 早退/病倒/未竟·静 | 极弱 `#C9833B`/冷灰 | `#3A4B50` + 冷 `#6E8A92` | 印「未竟」/「止」灰朱 | 极少，静态 | `early` |
| 其余 canonical（`tongshi-fail`/`kekao-fail`/`kechang-an`/`paper-unfinished`/`endless` 等） | 按语义复用模板 | 冷或暮 | 冷/暮 | 统一暗朱印 + 结局名 | 按需 | 复用 `early`/`xiangshi-fail` 模板 + 换色/换印 |

> 规则：**落榜/失败结局不画血、不画刑具、不画鬼魅、不暗黑猎奇**；用“余烬+冷雨+纸灰”表达失落，用“印仍在”表达尊严。`kechang-an` 科场案只作冷灰/暗朱+封条，不描绘刑场。

### 9.2 印章规范（结局/分享/各类印）

- **形制**：方形朱印（边长 96–240px；结局主印约 160–220px）；圆角 3–5px；外边 2–3px 留白（印面内凹）；**宋体/楷体字面**，2 字（如「状元」「榜外」）或 4 字（2×2 如「金榜題名」），**不伪造篆书/九叠篆**，不做“古董印”。
- **质感**：朱底 `#B8452F`（纸底可 `#A63B2A`）；字反白 `#F7EFDD`；缺墨：3–8 个 1–3px 纸色小孔 + 边缘 0.5px 不规则；可叠 1 层 6% 暗斑；**不描金、不加发光、不加投影**（投影只允许极淡 2px 纸色）。
- **位置**：结局屏左上/标题左侧，与大标题形成 2:1~1:3 面积比；分享卡右上或右下；主屏仅用于“场额达标/收笔”小印（≤48px）。
- **文案**：印面用词只作游戏化结局名/品牌章（金榜、及第、不第、状元、榜眼、探花、进士、举人、落第、榜外、未竟、朱批、弥封、誊录、收卷、入场）——**不伪造历史官印文字**；必要时加“原创游戏印章，非历史文物”小注（图鉴/关于页）。
- **金榜印**：`金榜` 为 in-world 品牌印（2 字竖排，朱底纸白，缺墨），可作标题/分享/结局的“世界印记”；`科举模拟 / KEJU SIMULATOR` 是产品名，两者不混用。

### 9.3 分享卡模板（**1080×1350**；`key/key-share-frame.svg` 提供边框叠层，UI 叠内容）

- 画幅 **1080×1350（4:5，与 ui-lead canvas 一致）**；边框带：顶 168px / 底 176px / 左右 34px；内容安全区 **x 80–1000、y 180–1170**（约 920×990）；底部 96px 不放关键信息（防裁切）。
- 边框内容：顶部 金榜印 + `KEJU SIMULATOR · V3` + `灯下铸卷 · BY CANDLELIGHT` + `SHARE CARD 1080×1350` + 「榜」小印；底部 `一千人入场，一张榜定终身` + 英文斜体 + `CURATED BY EVAN · 历史情境游戏 · 非历史模拟或预测` + 红色「科举模拟」竖排；左右朱丝栏刻线 + 金线红角；中央**透明**。
- 内容由 UI canvas 绘制（结局印 + 结局名 + 分数 + 五段条/卷值 + 剧本/家世/build/seed + 史料一句）；边框可作同源 SVG 叠层（`drawImage`）或仅作视觉参考；卡片内文字用纸白/暖金，对比 ≥4.5:1。**不依赖外部图**；无外链。

---

## 10. 朱批符号系统（五签 + 反应条 + 色盲冗余）

| 签 | 形（形状编码） | 色（第二轮） | 字（第三轮） | 画面用法 |
|---|---|---|---|---|
| 破卷 | **墨团**（不规则 3 层 blob + 溅点） | 墨 `#0B0F10`/`#2A2118` + 朱边 | 「破」 | 反应条失手/破卷：墨滴下坠、纸面黑团；不画血/不画恐怖 |
| 败笔 | **斜笔**（右上→左下 顿笔短弧） | 暗朱 `#7E2A20`/`#C9833B` | 「败」 | 墨色偏冷，短促 |
| 平笔 | **横线**（平直一横，起收顿） | 纸灰 `#A3957D` | 「平」 | 中性、无情绪 |
| 佳笔 | **朱圈**（单圈，起笔细收笔顿，略不闭合） | 朱 `#B8452F`/`#D96A4C` | 「佳」 | 朱批圈在卷面/签上；配 1–2 金屑 |
| 神来之笔 | **双圈 + 金点**（朱圈外再一圈细金 + 中心金点） | 朱 + 金 `#E8C982` | 「神」 | 双圈略错位（手绘感），金屑 4–8 粒；反应条神来同款 |
| 特殊签 | 签边纹样（回纹禁用→用**水波纹/斜线/星点**边） | 金/朱 | 「特」 | 仅边缘区分，不新增第 6 种主符号 |

**反应条（母题见 `key/key-reaction-motif.svg`；实现由 reaction-engineer）**
- 轨道：墨线/水波（暗底上 `#2A4045` 轨 + `#C9A45C` 细金线），中心为**朱心**（小方印/朱点，`#B8452F`，带 1–2px 暖金边）；五档区以半宽比例（神来 1.2% / 妙笔 2.8% / 得中 5.0% / 偏锋 12.5%）用刻度线+形/色/字标注；**色盲可用形状/位置/文字**：神来=双圈金点、妙笔=金圈、得中=朱点、偏锋=横线、失手=斜笔。
- 指针：**笔锋**（小毛笔尖/火苗形，暖金 `#FFDCA2` + 朱边），非普通三角；拖尾仅在非 reduced-motion。
- 反馈：神来=金/朱墨花+上升音；妙笔=朱圈+金屑；得中=轻朱点；偏锋=灰横线；失手=墨滴+低音。失手只降倍率不破卷（文案配合）。
- reduced-motion：移除拖尾/闪光/震屏/雨幕；指针仍动（机制需要）；保留文字结果与颜色/形状；提供更大判定区/辅助模式（由 reaction.css/设置负责）。
- 反应条背景：半透明墨玻璃 + 轻微雨/水墨扩散；不得用紫色魔法/赛博霓虹。

---

## 11. 动效原则（Juice，与 UI/reaction 对齐）

- **节奏**：每笔 1–2s；每卷 30–60s；每场 2–3min；动画不阻塞输入；可“快速模式”跳过非关键演出。
- **时长**：微交互 120–200ms；卡面翻/滑 240–360ms；大数字滚动 500–800ms；结局大印落定 500–700ms；雨/烛/尘为 3–8s 循环。
- **缓动**：进入 `cubic-bezier(.2,.7,.2,1)`；落印/落笔用“快落慢停” `cubic-bezier(.2,.9,.3,1)`；禁止弹跳过猛（≤6% 回弹）、禁止旋转飞入。
- **可关**：所有非机制动效在 `prefers-reduced-motion: reduce` 或“减少动效”设置下关闭/降级；保留数字、文字、颜色、音效；反应条指针保留（机制）。
- **禁止**：闪白/频闪（>3Hz）、震屏超过 4px、全屏粒子、红金爆炸、抽卡光柱、转场旋转、延迟 >600ms 的阻塞动画。
- **音频联动**：落笔（纸/墨）、抽签（竹/纸）、朱批（印/笔）、佳/神（短音阶/钟）、破（低鼓/墨/撕纸）、文思（暖铺底/铃）；静音可玩。

---

## 12. 禁用项（Do Not）

**视觉风格**
- ❌ 仙侠/玄幻/武侠：飘带、飞剑、灵气光柱、法术阵、紫色/青色魔法光。
- ❌ 龙凤祥云、回纹密集边、皇权龙纹、宫廷金碧辉煌、红毯/帷幕/聚光灯晚会感。
- ❌ 红→金渐变、霓虹渐变、彩虹渐变、紫色魔法渐变、发光描边、塑料高光、3D 渲染/低多边形/C4D 感。
- ❌ 做旧卷轴/烧边/撕纸/泛黄滤镜/伪古籍；“做旧”一律靠克制的纸色与缺墨，不靠特效。
- ❌ AI 写实历史人像、真实古画/文物/照片描摹或拼贴、伪造史料/引文/官印；不画写实五官/恐怖谷。
- ❌ 卡通表情包/emoji/扁平 UI 图标库直接套用；Q 版人物；二次元。
- ❌ 血腥/暴力/行刑/枷号特写/病体猎奇/女性身体化；科场案只作冷灰/封条/暗朱。
- ❌ 所有稀有度都用金/发光；满屏金线；大量 glassmorphism 毛玻璃；廉价网页游戏感（大红大金、粗描边、渐变按钮、抖动促销感）。
- ❌ 真实品牌/字体版权素材、外链图片/字体/图标库；纯黑 `#000`/纯白 `#fff` 大面积。
- ❌ 用颜色单独编码对错/签类（必须形+色+字）；朱批/签不加文字仅靠颜色。
- ❌ 拿 0.94% 做“中奖率/概率”主视觉；把游戏化数值写成史实；伪造“史料图”。

**工程**
- ❌ 外链字体/图片/脚本；位图大图（>300KB 关键图 / >250KB 场景）；`<filter>` 重度嵌套（图标禁用）；自动播放音频。
- ❌ 场景图内嵌 HTML/脚本；破坏 `prefers-reduced-motion`；`<img>` 无 `alt`（装饰性用 `alt=""` 或 CSS 背景）。

---

## 13. 给美术席的模板、流程与验收

### 13.1 评审流程（快）
1. 产出 → 开 `preview.html`（图标席）/`scenes/preview.html`（场景席）截图 → 写 1 段自检（对照 §13.3）。
2. 发消息给 art-director-v3（附路径 + 3 个代表文件），我按 §13.3 抽查并回 P0/P1/P2；P0 必须改完再批量。
3. 批量完成后写 manifest/报告；art-director 在 `review/v3-art-direction.md` 记录抽查结果与遗留风险。
4. Lead 终审：`/v3/` 实机截图 + 视觉一致性。

### 13.2 图标席（relic-icon-illustrator）交付清单
- `relics/<id>.svg` 72 件（+ 可选 X10–X12）；`symbols/slip-{break,damage,hold,success,great,special}.svg`、`symbols/seal-*.svg`、`symbols/icon-*.svg`（卷式/卷评/主考/结局/UI 小标）。
- `relics/preview.html`（网格 72 件，可切 32/64/96px、暗/纸底、按稀有度/家族筛选）；`relics/manifest.json`（id → 文件/名称/稀有度/家族/状态）。
- `review/v3-relic-icons.md`（系统说明、覆盖、禁则自检、抽查证据）。
- **优先顺序**：先 1 套 8 件样张（覆盖 C/U/R/E/L/T/X/H 各 1 + 1 禁物双刃）→ 给 art-director 看 → 批量 → 全量 preview + 自检。**不要先做 72 件再回头改边框**。

### 13.3 场景席（scene-illustrator）交付清单
- `scenes/{study-night,examination-hall,gui-bang,dianshi,shop,ending-ink,reaction-ink}.svg`；`examiners/{examiner-fa,examiner-qi,examiner-teng,env-rain,env-heat,env-candle}.svg`；`endings/{zhuangyuan,yijia,jinshi,juren-silence,huishi-fail,xiangshi-fail,early}.svg`；`scenes/preview.html`（暗底总览 + 与 V2 对照）；`review/v3-scenes.md`。
- **优先顺序**：`study-night` → `ending-ink` + `xiangshi-fail`/`zhuangyuan` 两光色 → 其余候选/环境 → 其余结局。先各 1 张给 art-director 看构图/光色，再批量。
- 每张：16:9、暗场、单主光、左/上安全区、无结局名/分数；`<title>/<desc>`；≤250KB；静态帧完整；reduced-motion 静态。

### 13.4 验收清单（通用，逐条打勾）
- [ ] 风格：暗场/单主光/暖冷对比/纸与印的硬边；没有仙侠/龙凤/红金渐变/写实 AI/做旧/过度 3D。
- [ ] 色板：只使用 §2 token；夜底小字对比 ≥4.5:1；金色不滥用；朱砂不血红。
- [ ] 构图：16:9 满幅；左 6–8% 与顶 72–96px 安全区无关键细节；焦点在右/中/下；四角压暗。
- [ ] 材质：纸/墨/朱/铜/木/雨/烛焰至少有 3 种可辨材质；无塑料/玻璃高光。
- [ ] 符号：破/败/平/佳/神 形+色+字；稀有度形+色；不靠颜色单独编码。
- [ ] 信息：无结局名/分数/概率等应由 UI 排的字；无伪造史料/引文；标注“原创示意”。
- [ ] 工程：viewBox 正确；无外链；`<title>/<desc>`；`aria-hidden` 装饰；体积达标；`prefers-reduced-motion`；Chrome/Safari 查看正常。
- [ ] 缩略：32px（图标）/ 320px 宽（场景）仍能读出主体与焦点。
- [ ] 实机：在 `/v3/` 暗底上不脏、不抢字、不裂图；HUD/文字压上去对比足够。

### 13.5 常见问题（P0/P1 判例）
- **P0**：红金渐变/仙侠光效/写实人脸/伪造古画；对比不足导致字看不清；用金色铺满；图标 32px 不可辨；场景无安全区导致压字；文件重名；外链/超预算；未 `prefers-reduced-motion`。
- **P1**：金/朱比例失衡（金色比纸还多）；光池平淡（平光）；砖墙/木案像纯色块无材质；人物像纸片无暗部/受光边；签符号只靠颜色；图标家族无共同语言；场景构图与 V2 断代（太像网页插画）。
- **P2**：细颗粒过重；雨线太匀；器物高光位置不统一；文字层级/字距微调。

---

## 14. 给 UI 的接入说明（路径 / 色值 / 安全区 / 回退）

### 14.1 路径约定（`site/src/v3/` 为根；构建后 `dist/play/` 同构）
```text
assets/art/v3/key/key-title.svg             标题主视觉（1920×1080；内置标题；分享/OG/兜底）
assets/art/v3/key/key-title-clean.svg       标题主视觉·无字版（1920×1080；UI 标题屏首选，HTML 叠字）
assets/art/v3/key/key-title-og.svg          OG/横版（1200×630；内置标题）
assets/art/v3/key/key-desk-overlay.svg      主屏卷案/铁砧叠层（1920×1080；无人物低对比，可叠可独用）
assets/art/v3/key/key-ending-stage.svg      结局仪式舞台·暖金（1920×1080；左中排字/右侧记分卡）
assets/art/v3/key/key-ending-stage-cold.svg 结局仪式舞台·冷雨余烬（榜外/会试落败/早退）
assets/art/v3/key/key-reaction-motif.svg    反应条母题参考/装饰（1600×800）
assets/art/v3/key/key-zhupi-marks.svg       五签朱批符号参考（1600×1020）
assets/art/v3/key/key-slip-tube.svg         签筒插画（1200×1200；序章/帮助/商店/空态）
assets/art/v3/key/key-share-frame.svg       分享卡边框（1080×1350，中心透明安全区）
assets/art/v3/key/preview.html              总览/叠层演示/色板/安全区（开发/评审用，不上线）
assets/art/v3/scenes/*.svg                  全场景（scene-illustrator）
assets/art/v3/endings/*.svg                 结局场景
assets/art/v3/examiners/*.svg               主考/环境
assets/art/v3/relics/<id>.svg               72 文房图标
assets/art/v3/symbols/*.svg                 签/印/符号
```

### 14.2 推荐叠层（主屏）
```html
<section class="v3-stage" data-mood="night">
  <div class="v3-stage__scene" style="background-image:url('assets/art/v3/scenes/study-night.svg')"></div>
  <div class="v3-stage__overlay" style="background-image:url('assets/art/v3/key/key-desk-overlay.svg')"></div>
  <div class="v3-stage__scrim"></div>       <!-- 左/上压暗：linear-gradient(90deg, rgba(11,15,16,.86), rgba(11,15,16,.25) 55%, rgba(11,15,16,.55)) -->
  <div class="v3-stage__vignette"></div>    <!-- radial-gradient(ellipse at 62% 55%, transparent 38%, rgba(11,15,16,.88) 100%) -->
  <!-- HUD / hero 大字 / 暗玻璃面板 -->
</section>
```
- 场景 `<img>` 与 CSS 背景二选一；**务必保留 scrim + vignette**，否则文字对比不达标（axe）。
- `key-desk-overlay` 叠在场景上时建议 `opacity:.55–.75; mix-blend-mode:normal`（或不叠，仅在标题/结局用）；不要全屏拉满导致主屏过忙。
- 文思/神来：给 stage 加 `.is-wensi`（暖度提升：叠 `radial-gradient(circle at 62% 56%, rgba(255,220,162,.20), transparent 60%)` + 金屑装饰）；不要用 CSS `filter: hue-rotate` 乱改场景。
- 雨天：选 `study-night` + 雨幕层（CSS 雨线或 `env-rain`）或 `scenes/` 内雨版；reduced-motion 下关雨幕动画。
- 标题屏：**用 `key-title-clean.svg` 作全屏背景**（`background-size:cover; background-position:center`），HTML 标题/CTA 叠在左侧 80–820px 品牌留白区；`key-title.svg` 仅作 clean 缺失兜底（内置字可能双字，可接受）。回退：`key-title-clean` → `key-title` → `scenes/study-night` → `cell/cell-night` → 渐变。
- 主屏：`scenes/study-night.svg` cover + 可选 `key/key-desk-overlay.svg`（低透明 30–40% 或独立用）+ 左/顶 scrim + 暗角 + 暗玻璃面板；`key-desk-overlay` 缺失不影响。
- 结局：**推荐 `endings/<id>.svg` 直接作全页氛围底**（scene 席的结局图按 2400×1350 满幅、左 0–36% 压暗、底部压暗、中右焦点设计，作 framed 16:9 小图会浪费左侧暗区）；叠左 scrim + 右 scrim + 暗角 + 左中结局名/大印/正文/纸卡史料 + 右暗玻璃记分卡。**回退**：`key-ending-stage.svg`（暖）/ `key-ending-stage-cold.svg`（冷雨余烬：榜外/会试落败/早退）→ `scenes/ending-ink.svg` → `cell/*`。若 UI 仍要 framed 场景图，请向 scene-illustrator 要「居中裁切版」或改用 `key-ending-stage`（无人物、主体居中）作 framed 图。大印/结局名由 UI 排（`endings/` 或 `symbols/seal-*`）。
- 分享卡：`key-share-frame.svg` 作边框叠层（**1080×1350**，与 ui canvas 一致）；内容坐标见 §9.3。

### 14.3 回退与性能
- 缺失回退：`key/*` 缺失 → 回退 V2 `assets/art/cell/*` + CSS 渐变（`--v3-ink-0` 底 + 径向暖光）；`scenes/*` 缺失 → 同上；`relics/<id>.svg` 缺失 → 回退 CSS 稀有度框 + 首字/符号，不裂图。
- 体积：key 全部 ≤300KB/张；scenes ≤250KB/张；icons ≤8KB/件；首屏只加载当前场景 + 标题图（不预加载全部 endings）；`<img loading="lazy" decoding="async">` 对非首屏图。
- 动画：SVG 内动画 + CSS 动画并存时，尊重 `prefers-reduced-motion`；不阻塞输入；不自动播放音频。
- 无外部请求：所有字体走站内自托管或系统栈；无 CDN。

---

## 15. 附录

### 15.1 附录 A · 72 文房家族映射（id → 家族 → 稀有度；图标席按此建家族语言）

| id | 名称 | 家族 | 稀有度 | id | 名称 | 家族 | 稀有度 |
|---|---|---|---|---|---|---|---|
| songyan-mo | 松烟墨 | 墨 | C | tong-zhenzhi | 铜镇纸 | 砚镇 | C |
| youzhi | 油纸 | 纸卷 | C | haoshe-deng | 号舍灯 | 灯火 | C |
| beiyong-zhu | 备用烛 | 灯火 | C | jiu-bi | 旧笔 | 笔 | C |
| can-mo | 残墨 | 墨 | C | ganliang-dai | 干粮袋 | 香药食 | C |
| sujian | 素笺 | 纸卷 | C | linhao-yao | 邻号药 | 香药食 | C |
| muqin-jiashu | 母亲家书 | 纸卷(H) | C | zhusha-yin | 朱砂印 | 凭印 | C |
| zhusilan | 朱丝栏格纸 | 纸卷 | U | jiuzhan | 旧毡 | 护时 | U |
| xiaolu | 小炉 | 灯火 | U | aiba | 艾把 | 香药食 | U |
| shichuan-piyu | 师传批语 | 笔(H) | U | hu-bi | 湖笔 | 笔 | U |
| youyan-mo | 油烟墨 | 墨 | U | nuan-yan | 暖砚 | 砚镇 | U |
| tong-shoulu | 铜手炉 | 灯火 | U | jiu-shuxiang | 旧书箱 | 书楼 | U |
| haojun-jiushi | 号军旧识 | 凭印 | U | laoshen-pian | 老参片 | 香药食 | U |
| zhujian | 烛剪 | 灯火 | U | zitie | 字帖 | 帖书 | U |
| muqin-yinzan | 母亲的银簪 | 凭印(H) | U | geng-lou | 更漏 | 护时 | R |
| qianziwen | 千字文 | 纸卷 | R | xushi-yan | 蓄势砚 | 砚镇 | R |
| xian-bi | 险笔 | 笔 | R | guzhu-tie | 孤注帖 | 帖书 | R |
| ningshen-xiang | 凝神香 | 香药食 | R | zitan-juanxia | 紫檀卷匣 | 纸卷 | R |
| yinpiao | 银票 | 凭印 | R | luojuan-chaoben | 落卷抄本 | 纸卷 | R |
| zhupi-bi | 朱批笔 | 笔 | R | shangshang-qian | 上上签 | 签筒 | R |
| wumu-qiantong | 乌木签筒 | 签筒 | R | jiachuan-duanyan | 家传端砚 | 砚镇(H) | R |
| chengxin-zhi | 澄心纸 | 纸卷 | E | mohai | 墨海 | 墨 | E |
| kuangcao-tie | 狂草帖 | 帖书 | E | pingdian-ben | 评点本 | 纸卷 | E |
| fenghao-lu | 焚稿炉 | 灯火 | E | kuixing-bi | 魁星笔 | 笔 | E |
| zuchuan-jiuzhan | 祖传旧毡 | 护时(H) | E | beigao-zhi | 备稿纸 | 纸卷 | E |
| moquan-yan | 墨泉砚 | 砚镇 | L | lianjie-tie | 连捷帖 | 帖书 | L |
| wanju-lou | 万卷楼 | 书楼(H) | L | haoshe-changmingdeng | 号舍长明灯 | 灯火 | L |
| zhuyi-diantou | 朱衣点头 | 凭印 | L | tongxiang-zitiao | 同乡字条 | 禁物 | T |
| guanjie-mizha | 关节密札 | 禁物 | T | jiadai-xiaochao | 夹带小抄 | 禁物 | T |
| maoji-wenshu | 冒籍文书 | 禁物 | T | qiangti-ziyue | 枪替字约 | 禁物 | T |
| caoteng-hongbao | 草誊红包 | 禁物 | T | gejuan-huanjuan | 割卷换卷 | 禁物 | T |
| yexing-xianzhao | 夜行险招 | 禁物(双刃) | T | jiu-chengwen | 旧程文 | 帖书(双刃) | T |
| dansha-wan | 丹砂丸 | 香药食(双刃) | T | gengxiang | 更香 | 香药食 | X |
| dingshen-wan | 定神丸 | 香药食 | X | jiangtang | 姜汤 | 灯火 | X |
| nongmo | 浓墨 | 墨 | X | anshen-xiang | 安神香 | 香药食 | X |
| youbu | 油布 | 纸卷 | X | pingdian-canye | 评点残页 | 纸卷 | X |
| hujuan-la | 护卷蜡 | 纸卷 | X | xubi-tie | 续笔帖 | 护时 | X |

> 计数：墨 5、砚镇 5、纸卷 13、笔 6、帖书 5、灯火 8、香药食 9、签筒 2、凭印 5、护时 4、书楼 2、禁物 8 = **72**。H=传家宝（6 件：muqin-jiashu/shichuan-piyu/muqin-yinzan/jiachuan-duanyan/zuchuan-jiuzhan/wanju-lou）；双刃 3 件（yexing-xianzhao/jiu-chengwen/dansha-wan）用 T 框+双刃标。

### 15.2 附录 B · 资产清单与状态（art-director 产出）
> 收口时更新（见 `review/v3-art-direction.md` 与 `key/preview.html`）。key 资产：`key-title.svg`、`key-title-clean.svg`、`key-title-og.svg`、`key-desk-overlay.svg`、`key-ending-stage.svg`、`key-reaction-motif.svg`、`key-zhupi-marks.svg`、`key-slip-tube.svg`、`key-share-frame.svg`、`key-board.svg`、`preview.html`、`shots/*`。

### 15.3 变更记录
- **v0.9 / 2026-12-19**：冻结色板 token（含对比度实算）、稀有度双编码（材质进阶：骨/青瓷/靛蓝/紫檀/暖金；T 朱裂框；H 朱绳结；X 票签切角）、12 母题家族与 72 件映射、命名契约、场景/结局/分享/反应条规范、模板与验收。发布给 relic-icon-illustrator、scene-illustrator、ui-lead。
- **v1.0 / 2026-12-19**：收口版。关键图 9 件 + preview.html 交付；分享卡改 1080×1350（对齐 ui-lead）；新增冷雨余烬结局舞台；明确「结局图作全幅底」的接入建议；补充 in-world 繁体/名单虚构规范；记录 relic/scene 评审结论（见 §16 与 `review/v3-art-direction.md`）。

---

## 16. 交付状态与收口记录（v1.0）

### 16.1 art-director 产出清单（`assets/art/v3/key/`，实测大小）

| 文件 | 尺寸 | 大小 | 说明 |
|---|---|---|---|
| `key-title.svg` | 1920×1080 | 94.7 KB | 标题主视觉（内置标题；分享/OG/兜底） |
| `key-title-clean.svg` | 1920×1080 | 91.6 KB | 无字版（UI 标题屏首选） |
| `key-title-og.svg` | 1200×630 | 94.4 KB | OG / 横版分享 |
| `key-desk-overlay.svg` | 1920×1080 | 85.0 KB | 卷案/铁砧特写叠层（无人物） |
| `key-ending-stage.svg` | 1920×1080 | 25.4 KB | 结局仪式舞台·暖金 |
| `key-ending-stage-cold.svg` | 1920×1080 | 24.7 KB | 结局仪式舞台·冷雨余烬 |
| `key-zhupi-marks.svg` | 1600×1020 | 29.8 KB | 五签符号规范（形+色+字；含特殊签/反应条对应/冗余） |
| `key-reaction-motif.svg` | 1600×800 | 11.7 KB | 反应条母题（朱心/笔锋/五档/倍率/辅助） |
| `key-slip-tube.svg` | 1200×1200 | 50.4 KB | 签筒插画（序章/帮助/商店/空态） |
| `key-share-frame.svg` | 1080×1350 | 11.6 KB | 分享卡边框（中心透明；可选叠层/参考） |
| `key-board.svg` | 1600×3060 | 79.1 KB | 一图流规范板（色板/光线/构图/稀有度/五签/12 家族/字体/Do-Don't） |
| `preview.html` | — | 35.4 KB | 总览/叠层演示/色板/稀有度/安全区/规范板 |
| `shots/*.png` | — | — | 渲染检查截图（非上线） |
| `_build/{kutil,build_title,build_scenes,build_motifs}.py` | — | — | 可复现生成脚本（纯标准库，确定性） |

- 全部 SVG：无外链、无位图、`<title>/<desc>` 齐备、`prefers-reduced-motion` 降级、静态帧完整；Chrome 无头渲染 console/page error 0；单体 ≤95KB（远低于 300KB 预算）。
- 关键图动画仅烛焰/光晕/雨/微尘循环；CSS 动画与 SVG `transform` 属性不冲突（外组定位、内组动画）。
- `key-board.svg` 已生成（1600×3060，79KB），供评审/QA/预告取色；与 `preview.html`、`style-guide.md` 三者一致。

### 16.2 评审结论（详见 `review/v3-art-direction.md`）

- **relic-icon-illustrator：收口通过 ✅**。初版 9 样张经 2 轮 tone pass 后 P0 清零；全量 **75 件 = 72 + 3 可选** + `symbols/` **51/51**（五签+特殊签 12+卷式 7+印章 8 含 `seal-jiadi`/`seal-bubang`+界面小标 18）；7 件重罪已去同质（折角便条+朱记 / 火漆封缄信札+银锭 / 折叠小抄+夹层 / 官文书户帖 / 契纸+朱红画押 / 暗红封包+铜钱 / 两半错位割卷+裁刀；链锁缩为角标）；`朱衣点头` 改朱圈朱勾；32px 全量可辨；`build --strict`/`audit` 0 error；`preview.html` 126/126、0 报错；`data/relics.js` 75/75 命中；`review/v3-relic-icons.md` 已出。证据：`key/shots/review-relics-*.jpg`。
- **scene-illustrator**：**收口通过**。`study-night` v2 清 P0；7 结局（zhuangyuan/yijia/jinshi/juren-silence/huishi-fail/xiangshi-fail/early）+ 6 主考/环境（examiner-fa/qi/teng、env-rain/heat/candle）+ 6 场景（study-night/examination-hall/gui-bang/dianshi/shop/ending-ink 及 reaction-ink）+ `scenes/preview.html` + `review/v3-scenes.md` 全部落盘；20 张合计 2.09MB、最大 194.9KB、无外链/位图、风格统一。`reaction-ink.svg`（1600×360 透明底，10.9KB）作反应条装饰叠层（opacity .5–.8，判定层之下）。
- **ui-lead**：标题屏 key art 已生效（P0 清零；P1 卡片遮烛火、5 vs 8 符号待调）；序章/资格卷/开卷屏/行动屏/结局（zhuangyuan/xiangshi-fail/early）均实机抽查；**已确认**用 `key-title-clean.svg`、`key-ending-stage(-cold)`、`key-desk-overlay`、`endings/<id>` 全幅底 + 右列舞台图；`relics/<id>.svg` + CSS 占位回退；分享卡自绘 1080×1350（不强制叠框）；`icon-*`/`reaction-ink`/`examiners` 可接。**待收口**：390 结局顺序（P0：记分卡在首屏、hero 在 ~1400px 后）、主考换新图、五段条紫色、开卷屏 0.0%/取景、390 主屏/反应条/分享卡截图、axe/性能。
- 证据：`key/shots/final-*.jpg`、`review-*.jpg`（含 `review-endings-sheet`、`review-scenes-contact`、`review-examiners-sheet`、`review-relics-*`、`review-ui-*`）。

---

*美术总监：art-director-v3｜本指南与 `review/v3-art-direction.md` 配套使用。*
