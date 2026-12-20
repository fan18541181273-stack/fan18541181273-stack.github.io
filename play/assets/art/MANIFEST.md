# 《科举模拟 / KEJU SIMULATOR》2D 生产资产清单（MANIFEST）

> 作者：scene-artist（2D 场景美术）｜任务：task-27｜版本：v1.0（2026-12-18）
> 目录：`site/src/play/assets/art/**`（游戏内相对路径 `assets/art/**`）｜预览截图：`game-art/production/**`
> 依据：`design/00-master-brief.md`、`design/02-art-bible.md`（「灯下朱卷 / By Candlelight, in Vermilion」）、`design/03-gdd.md`、`game-art/frames/*`、`promo/cell.html`（参考构图，不照搬代码）。
> 全部为**原创 SVG / CSS 矢量绘制**；不含 AI 生成或伪造的历史图像，不描摹真实照片、古画、文物或版权素材。所有示意/估算/游戏化内容在图内或本清单标注。
> 只写入 `site/src/play/assets/art/**` 与 `game-art/production/**`；未修改任何游戏 JS / CSS / 构建脚本（`_build/` 内的生成器为本资产包自带工具）。

---

## 0. 一页速览

| 组 | 数量 | 位置 | 关键文件 | 用途 | 状态 |
|---|---|---|---|---|---|
| 明清舆图 | 6 SVG + 1 JS | `map/` | `keju-map.svg`、`profiles/keju-map-{4}.svg`、`map-data.js` | 序章「抽身」选籍贯 / 南北卷 / 解额 / 案例层 | ✅ 已交付 |
| 号舍横构图 | 21 SVG + 1 CSS | `cell/` | `cell-{day,dusk,night,rain,write,sleep,sick,collect}.svg` 等 | 第二幕九天主体场景（900×600，3:2） | ✅ 已交付 |
| 号舍竖构图 | 9 SVG | `cell/` | `cell-portrait*.svg`（420×660） | 移动端独立重排（≤640px 可切换） | ✅ 已交付 |
| 烛 · 特写 | 4 SVG | `cell/` | `cell-candle-{3,2,1}.svg`、`cell-candle.svg` | 烛将尽 / 护火 / 事件 / 结局母题 | ✅ 已交付 |
| 人物剪影 | 10 SVG | `characters/` | `candidate-{commoner,scholar,official,write,tired,watch-list}.svg`、`examiner`、`patrol`、`family`、`neighbor-cough` | 序章家世 / 事件卡 / 结局 / 榜外人物卡配图 | ✅ 已交付 |
| 朱卷 / 榜文 / 印 | 10 SVG | `papers/` | `exam-sheet`、`zhujuan`、`zhupi-marks`、`seal-{mifeng,shoujuan,tenglu,zhupi,ruchang}`、`listing-scroll`、`jinbang-banner` | 写卷 / 朱卷查看器 / 放榜 / 结局 / 分享卡 | ✅ 已交付 |
| 图标 | 1 sprite + 20 SVG | `icons/` | `icons-sprite.svg`、`i-*.svg` | HUD / 行动 / 事件 / 地图档案卡小图标 | ✅ 已交付 |
| 事件小图 | 9 SVG | `events/` | `event-<event-id>.svg` | 事件卡可选插图（对应 `game-data.js` 事件 id） | ✅ 已交付 |
| 预览 / 说明 | 1 HTML + 1 MD | 根目录 | `showcase.html`、`MANIFEST.md` | 资产总览（dev catalog）、接入说明 | ✅ 已交付 |
| 生成器 | 7 py | `_build/` | `build_{map,cell,portrait,candle,chars,papers,icons_events}.py` | 可重跑迭代；纯标准库，无第三方依赖 | ✅ 可复现 |

**体量**：79 个 SVG，共约 **1.42 MB**（全部资产目录约 2.0 MB，含 `map-data.js` 38 KB、`showcase.html` 48 KB、`_build/` 316 KB）。
**单文件体量**：横构图号舍状态 33–40 KB（静态变体按状态裁剪层 + 单主题 CSS；交互基版 64 KB）；竖构图 26–32 KB（基版 53 KB）；地图 profile 70–73 KB（交互基版 95 KB）；人物 4.4–8 KB；事件 2.6–6.1 KB；印章 2.7 KB。
**运行时**：零外链、零远程字体请求、零位图大图、零脚本依赖；SVG 内联 `<style>` 自包含。动效（烛焰 / 雨 / 檐滴 / 光池 / 微尘）内置 `prefers-reduced-motion: reduce` 降级；`<img>` 方式亦生效。
**性能提示**：`ui.js` 的 `probeAssets()` 目前会一次性预加载 8 个号舍状态 + 4 张地图（约 8×36 KB + 4×72 KB ≈ 580 KB）。如追求首屏 ≤350 KB，建议改为「进入序章时只加载地图、进入号舍时按状态懒加载」；本资产包所有文件均可独立懒加载。静态变体已针对 `<img>` 做裁剪（只保留该状态可见图层）。

---

## 1. 设计规范（已落实）

- **方向**：「灯下朱卷」——纸是舞台，墨是角色，朱砂是判决，烛火是时间，雨是意外；三个尺度（舆图 / 号舍 / 朱卷·榜文）共用朱丝栏、一烛之界、一千个点。
- **色板**（直接取自 art bible §2）：纸 `#F0E6D0` / `#F8F2E3` / `#FBF7EC`；墨 `#1A1713` / `#3D3429` / `#6C5E4C`；朱 `#A63B2A` / `#7E2A20`；金 `#B98A42` / `#7E5A20` / `#D8B26B`；夜 `#101517` / `#171E20` / `#1F2A2B`；烛 `#F0B45E` / `#FFE7BC` / `#E8A24C`；雨 `#9FB3B6` / `#5C7479`；榜黄 `#EAD9A2` / `#DFC983` / `#C9AE63`；青砖 `#4C5B57` / `#36443F`。
- **红线**：无纯黑/纯白；无红→金渐变、金属拟物、发光描边；无龙凤祥云/回纹/撕边做旧/伪古籍；无写实五官/恐怖谷；不画血迹呕吐等猎奇细节；不以绿/红绿灯表示对错；朱批用形状（圈/叉/点）+ 文字 + 声音冗余。
- **字体**：SVG 内 `font-family` 栈 = Noto Serif SC / Songti SC / STSong / SimSun（中文）、Newsreader → Iowan Old Style / Palatino（西文斜体）、IBM Plex Mono → Menlo（数字/档案标签）。**内联进页面时**自动继承站点自托管 `Noto Serif SC`；**作为 `<img>` 独立加载时**回退到系统宋体（本机 macOS 为 Songti SC，已验证截图）。无外部字体请求。
- **可访问性**：每张内容 SVG 带 `<title>` / `<desc>` 或 `aria-label`；装饰性图形 `aria-hidden="true"`；地图省份为 `role="button" tabindex="0"` + `data-*`；号舍 `<img>` 建议 `alt=""`（语义由相邻 DOM 文案承担，或使用本清单 alt 建议）；朱批/增减/南北卷以「纹理 + 形状 + 文字」三重编码，不只靠颜色。

---

## 2. 明清历史地图（`map/`）

### 2.1 文件

| 文件 | 尺寸 | 大小 | 用途 / 说明 |
|---|---|---|---|
| `map/profiles/keju-map-ming-wanli.svg` | 1200×800（3:2） | 70 KB | **明万历 · 全国平均**：两京十三省；南/北/中卷 hatch 纹；参考比例；`data-era="ming"` |
| `map/profiles/keju-map-qing-qianlong-shandong.svg` | 1200×800 | 73 KB | **清乾隆二十四年 · 山东**：山东高亮；案例 1.4%（4,800→69）；北卷示意 |
| `map/profiles/keju-map-qing-qianlong-jiangnan.svg` | 1200×800 | 73 KB | **清乾隆三年 · 江南**：江苏 + 安徽高亮（合闱）；案例 0.7% |
| `map/profiles/keju-map-qing-daoguang-zhejiang.svg` | 1200×800 | 73 KB | **清道光 · 浙江（主打磨）**：浙江高亮；案例约 0.94%* |
| `map/keju-map.svg` | 1200×800 | 95 KB | **交互基版**（内联用）：含两朝省域、1000 点阵层、图层开关、全部 chrome；默认 `data-era="qing"` |
| `map/keju-map-base.svg` | 1200×800 | 69 KB | 无标题/图例/页脚的纯地图（自绘 UI 时使用；`.bare` 效果） |
| `map/map-data.js` | — | 38 KB | `window.KJ_MAP_DATA`（见 §2.3） |

> **`<img>` 用法（game-engineer 当前接入方式）**：`<img src="assets/art/map/profiles/keju-map-${profileId}.svg" alt="…">`，容器保持 **3:2**（`aspect-ratio: 3 / 2`）；hotspot 百分比 = `centroid[0] / 1200 * 100%`、`centroid[1] / 800 * 100%`。已验证 4 个 profile 直接以 3:2 渲染。
> **内联用法**：将 `keju-map.svg` 注入 DOM 后，在根 `<svg class="kj-map">` 上切 `data-era="ming|qing"`、加/去 `show-quota` / `show-cases` / `show-dots` / `bare` / `has-focus`；在省份组 `<g class="kj-prov" data-province="…">` 上切 `.is-focus` / `.is-selected`（同步给同组内 `.kj-label` 即可，预烘焙 profile 已处理）。

### 2.2 地图语法与内容

- 纸底 `#F0E6D0` + 极轻纸纤维纹；**计里画方**淡朱格（57px，一格约五百里，示意；每 5 格加重）；东侧海浪纹（非鱼鳞/非祥云）；外缘淡墨虚线区（蒙古、新疆、西藏、青海、盛京/吉林/黑龙江〔明：辽东都司、女真诸部〕、朝鲜〔域外〕），注「非本图统计范围」。
- 省域：**清内地十八省**（直隶、山东、山西、河南、江苏、安徽、江西、浙江、福建、湖北、湖南、陕西、甘肃、四川、广东、广西、云南、贵州）+ 海南（琼州，属广东）+ 台湾（福建台湾府，清）；**明两京十三省**（北直隶、南直隶、山东、山西、河南、陕西、浙江、江西、福建、湖广、广东、广西、四川、云南、贵州；南直隶 = 江苏+安徽，湖广 = 湖北+湖南，陕西含甘肃）。省界为示意多边形 + 纸色描边分隔；海岸线加粗。
- 水系：黄河 / 长江双线、珠江、京杭运河虚线、洞庭/鄱阳/太湖；山形符号（天山、昆仑、祁连、阴山、太行、秦岭、武夷、南岭、横断、长白等）；海名（渤海、黄海、东海、南海）。
- 信息层：
  - **南北卷（明）**：南卷 = 朱斜线 hatch（55%）、北卷 = 黛斜线 hatch（35%）、中卷 = 金点 hatch（10%）；南直隶江北庐、凤、安庆、徐、滁、和等府州以金点叠加示意。图例含时间线：`1425 南六北四 → 1436 六三一 → 1439 首定 55/35/10 → 1550 后稳定`（郭培贵 2024），并注「分卷行于会试；地域分组为示意，曾屡有调整」。
  - **分省定额（清）**：细竖纹示意 + 图例说明「乡试按各省解额录取；本图不列具体数值——缺完整可靠数据；留白也是信息」；不编造数字。
  - **案例录取率**：仅 3 个有据清代案例（朱圈 + 数字 + 注记 + 来源）：浙江 约 0.94%*、山东 约 1.4%、江南 约 0.7%；脚注「* 按约一万名考生估算；案例数据，非各省解额，非全国平均；其余省份无可靠统计」。不铺色块、不做伪热力图。
  - **考生点阵（仅交互基版）**：1,000 个墨点按示意权重散布 18 省，注「示意，非实际考生分布」。
  - **明代参考**：无分省案例率；图例给乡试约 3.1%–3.95%（成化至嘉靖三十七年平均）、会试约 8.6%、殿试不黜落（郭培贵 2006）。
- 地图自带的标题 / 图例 / 注记 / 比例尺 / 指北 / 来源均在 SVG 内（`<g class="kj-chrome">`）；`keju-map-base.svg` 及 `.bare` 可隐藏。**图内明确注记**：「示意重构 · 非测绘」「示意地图，非历史疆界复原 · 历史政区为示意性近似，不作现代疆界依据，亦非精确测绘」「原创绘制 · 非 AI 伪造历史图像」。

### 2.3 `map-data.js` 契约（`window.KJ_MAP_DATA`）

```
meta: { title{zh,en}, size:[1200,800], aspect:"3:2", crs:"schematic", disclaimer{zh,en}, sources[], generator }
profiles: { [profileId]: { id, era:"ming"|"qing", order, name{zh,en}, short{zh,en}, date{zh,en},
                           focus:[provinceId], provinces:[...], case?, mapSvg,
                           layers:{quota,cases,dots}, caveat{zh,en}, sourceKeys[] } }
profileOrder: ["ming-wanli","qing-qianlong-shandong","qing-qianlong-jiangnan","qing-daoguang-zhejiang"]
provinces: { [qingId]: {
  id, name{zh,en}, pinyin,
  centroid:[x,y],          // 1200×800 viewBox 坐标（多边形质心，均落在本省内）→ hotspot 用
  label:[x,y],             // 图上标签锚点
  era:"qing",
  quota:{region:"north"|"south"|"central", zh, en},   // 明分卷示意归属（清 profile 亦可查）
  roll:{zh,en},            // 南卷/北卷/中卷
  mingQuota:{region, zh, en, note{zh,en}},
  case: null | { id, name{zh,en}, rate{zh,en}, note{zh,en}, source, est },  // zhejiang / shandong / jiangsu / anhui(江南)
  stat:{zh:"无可靠统计", en:"No reliable statistics"},
  qingQuota:{zh:"分省定额（解额）", en:"Provincial quota (jie'e)"}
} }
mingProvinces: { [mingId]: { id, name{zh,en}, centroid:[x,y], label:[x,y], era:"ming", quota, roll, case:null, stat } }
  // 15 个：beizhili, nanzhili, shandong, shanxi, henan, shaanxi, zhejiang, jiangxi, huguang, sichuan, fujian, guangdong, guangxi, yunnan, guizhou
quota: { info:{north,south,central}, timeline:[{year,zh,en}], qing{zh,en}, ming{zh,en} }
cases: { zhejiang, shandong, jiangnan }  // 同上 case 字段
caveat: { zh, en }
```

**给 game-engineer 的一处小修（Ming hotspot）**：`ui.js` 的 `UI.mapArtHTML` 目前遍历 `md.provinces`（清 18 省 id），而 `ming-wanli` 的 `focal` 与 `s.intended` 使用明制 id（`beizhili / nanzhili / huguang / shaanxi …`）。建议：
```js
var src = (profileId === 'ming-wanli' && md.mingProvinces) ? md.mingProvinces : md.provinces;
Object.keys(src).forEach(function (id) { var pr = src[id]; … });
```
其余 3 个清 profile 无需改动。清 profile 的 `focus`：`shandong` / `jiangsu`+`anhui` / `zhejiang`，与 `provinces.centroid` 完全对齐。

**历史口径与来源**：`docs/fact-sheet.md`（南北卷 1425/1436/1439/1550；伍跃 2016 三案例）、`site/src/data/interactions.mjs`、`design/01-history-game-brief.md`、`design/02-art-bible.md` §5.2。**地图为示意重构**：不主张现代边界，不复制古地图；海岸、河道、山脉、省界均为原创风格化绘制。

---

## 3. 号舍场景（`cell/`）

### 3.1 横构图 900×600（3:2，与 `game-engineer` 的 `cell-<state>.svg` 约定一致）

| 文件 | 大小 | 状态 / 用途 | 画面要点 | alt 建议（`<img>` 用；装饰性可 `alt=""`，由相邻 caption 承担语义） |
|---|---|---|---|---|
| `cell-day.svg` | 38 KB | **日** · 白天写卷 / 日间行动 | 暖纸土墙、右开口斜光、微尘、油布卷起、砚台半干、纸白；烛未点 | 号舍日景：三面青砖墙、两块活动木板，考生伏案写卷，右侧开口斜入晨光，油布卷起 |
| `cell-dusk.svg` | 39 KB | **暮** · 收卷 / 傍晚 | 暖褐低光、斜阳拉长、烛已点、油布半垂 | 号舍暮景：暖褐斜阳，考生伏案，案头烛火已点，油布半垂 |
| `cell-night.svg` | 38 KB | **夜** · 夜间写卷 / 夜间行动 | 深砖、唯一烛光池、门帘半垂、邻舍灯点、长影 | 号舍夜景：唯一烛光池照亮伏案写卷的考生与案头，邻舍零星灯点，门帘半垂 |
| `cell-rain.svg` | 40 KB | **雨** · 雨夜 / 漏雨事件 | 冷雨移色、湿砖、油布放下滴水、檐漏滴落、积水反光、纸角发潮 | 号舍雨景：冷雨打湿砖墙，油布门帘滴水，檐漏滴落，考生护卷而写，烛火暖光 |
| `cell-write.svg` | 38 KB | **写卷** · 写卷 mini-game / 专注 | 烛光稳定、纸更亮、多写两列墨迹、油布卷起、邻灯微弱 | 号舍写卷：烛光稳定，考生在朱丝栏卷面上落笔，墨迹多写两列 |
| `cell-sleep.svg` | 33 KB | **卧** · 夜宿 | 两板拼床、薄被、卷袋作枕、余烬小几、月光斜入、檐雨 | 号舍夜卧：两块活动木板拼成窄床，薄被而卧，卷袋作枕，脚边余烬与月光 |
| `cell-sick.svg` | 40 KB | **病** · 病中 / 病倒结局 | 去饱和、光池缩小、药碗、小烛、冷雨、披被扶额 | 号舍病中：色调去饱和，药碗在案，烛火缩小，考生披被扶额，冷雨渗入 |
| `cell-collect.svg` | 34 KB | **收卷** · 收卷 / 交卷 / 举人结局 | 手捧卷起考卷、案上叠卷、烛火、油布卷起 | 号舍收卷：考生双手捧起卷好的考卷，案上叠着收好的卷页，烛火未熄 |
| `cell-night-low.svg` | 38 KB | **夜 + 烛 1/3**（`candle-low`） | 火焰缩小、烛身变短、光池收窄 | 号舍夜将尽：烛火只剩一小截，光池收窄，考生仍在写卷 |
| `cell-scene.svg` | 64 KB | **交互基版**（内联） | 含全部 8 状态图层 + 全部主题 CSS；根 class 切换 `state-*`；可加 `candle-low` | — |
| `cell.css` | — | 主题变量 / 状态可见性 / 动效（与内联 CSS 同源） | 若内联 SVG 想改从外部 CSS 控制，可复制此文件；`<img>` 方式无需加载 | — |

**状态切换（二选一）**
1. **`<img>` 预烘焙（当前接入）**：直接换 `src="assets/art/cell/cell-{state}.svg"`（8 状态文件名：`day, dusk, night, rain, write, sleep, sick, collect`）。已按游戏 `probeAssets()` 的 states 数组对齐；`onerror` 回退到现有内联 SVG 即可。
2. **内联交互**：注入 `cell-scene.svg` 后切根 `<svg>` class：`kj-cell state-day|state-dusk|state-night|state-rain|state-write|state-sleep|state-sick|state-collect`（可选 `candle-low`）。子图层类：`fig-write / fig-rain / fig-sick / fig-sleep / fig-collect`、`l-desk / l-bed`、`l-curtain-rolled|half|full`、`l-glow / l-shaft / l-moon-shaft / l-ember / l-moon`、`l-drips / l-rain-in / l-outside-rain / l-rain-veil`、`l-paper-open / l-paper-roll / l-medicine / l-blanket / l-dust / l-neighbor / l-desat / l-lantern`、`candle-flame`。

**构图 / 裁切安全区**：横构图按 3:2 设计；`object-fit: cover` 到 16:10 时上下各裁约 19px（只裁屋顶瓦檐与地板边缘）。**关键内容（人物、桌面、纸、烛、药碗、卷、床、帘）均在中央安全区**；左上为屋檐 / 墙面（可叠 HUD chips），左下 / 右下仅有鞋、便器、水洼、阴影（可被角标遮住）。**画面内无任何可读 UI 文字**，双语 caption 由游戏 DOM 承担。

**史实与示意**：号舍约 1.3–1.4 m²（常见描述「宽三尺、深四尺」≈1.33 m²）、无门、考生自备油布门帘、内墙离地约半米砌上下两道砖槽、活动木板两块（白天下层作凳、上层作桌；夜拼床，约四尺长、腿难伸直）。各贡院 / 时期有差异，画面为**典型化示意**，非具体贡院测绘；不画抽水马桶、现代床铺、玻璃窗（右侧为南面开口与檐下外景，不是玻璃窗）、铁门；病 / 卧不做猎奇。来源：中国青年网《中国科举博物馆》、中新网、中国作家网转北京晨报（见 art bible §5.3）。

### 3.2 竖构图 420×660（移动端独立重排，不是桌面裁切）

| 文件 | 大小 | 说明 |
|---|---|---|
| `cell-portrait-{day,dusk,night,rain,write,sleep,sick,collect}.svg` | 26–32 KB | 8 状态；人物占下 2/3，桌面 / 纸 / 烛 / 药 / 床 / 帘全部保留并重新排布；上方墙面可叠 HUD |
| `cell-portrait.svg` | 53 KB | 交互基版（根 class 同横构图 `state-*`） |

- 建议：`@media (max-width: 640px)` 时把场景 `<img>` 的 `src` 换为 `cell-portrait-<state>.svg`，容器 `aspect-ratio: 420 / 660`（≈ 7:11）；若暂不接入，横构图在 390 宽度下仍可按 3:2 显示（约 390×260），可读但人物较小。已告知 game-engineer；当前 `/play/` 源码态仍使用 3:2 横构图（标题页 390 宽验证无溢出、可读），肖像接入为可选增强。
- 如需只加载一张：可先用 `cell-portrait-night.svg`（默认夜景）。

### 3.3 烛 · 特写 640×400

| 文件 | 大小 | 说明 |
|---|---|---|
| `cell-candle-3.svg` | 16 KB | 烛 3/3：火焰充盈、光池最宽、烛身最长；护火的手（袖口一点朱） |
| `cell-candle-2.svg` | 16 KB | 烛 2/3：火焰 / 光池 / 烛身收缩至约 82–86% |
| `cell-candle-1.svg` | 16 KB | 烛 1/3：火焰约 60%、烛身约 66%、光池约 68%——「烛将尽」 |
| `cell-candle.svg` | 16 KB | 交互基版（根 class `lv-3` → `lv-2` → `lv-1` 切换） |

用途：烛将尽事件、写卷 / 结局母题、分享卡、`S-07 烛/笔/手部特写`。alt 建议：`烛火特写：金属烛台、蜡烛与烛泪、三层烛焰，一只手拢住火焰；暖光池随烛短而收缩`。
> 注：`S-07` 另含「蘸墨 / 落笔 / 收笔」手部四态尚未单独出图；当前由 `candidate-write`、写卷 UI 与 `exam-sheet` 承担，列为下一迭代项（见 §9）。

### 3.4 动效（内置于 SVG/CSS，`<img>` 亦生效）

烛焰三层摇曳（2.6s / 3.7s / 1.9s，幅度 ≤3%）、光池呼吸（4.2s）、雨丝下落（1.1s / 1.7s）、檐滴（2.2–3.6s）、微尘（7–9s）、余烬 / 灯笼脉动；全部为 `transform/opacity`。`@media (prefers-reduced-motion: reduce)` 下全部 `animation:none`，保留静态雨丝、烛光与静态光池。**不依赖动效传达信息**；烛将尽同时以火焰大小、烛身长短、光池范围三重呈现。

---

## 4. 人物剪影（`characters/`）

> 墨笔剪影 + 二分墨 + 一点朱；透明底；**类型化示意，非具体历史人物肖像**；不画写实五官（侧脸仅单线眉/眼窝、耳、鼻梁剪影），不做恐怖谷。建议置于纸 / 米色卡片上；夜底使用时加纸签底或暖色 `drop-shadow`（考官、巡场自带暖轮廓光）。角色不含可读文字。

| 文件 | 尺寸 / 大小 | 身份 / 姿态 | 道具与朱色 | alt 建议 |
|---|---|---|---|---|
| `candidate-commoner.svg` | 300×420 / 5.8 KB | 平民考生（站姿侧背，微躬） | 旧布长衫、补丁、布包袱、竹杖、儒巾 + 红带 | 平民考生墨笔剪影：旧布长衫、补丁、布包袱与竹杖 |
| `candidate-scholar.svg` | 300×420 / 6.9 KB | 士绅子弟（站姿，侧背向右） | 青灰长衫、考篮（食盒文具）、折扇、方巾红缨 | 士绅子弟墨笔剪影：青灰长衫、考篮、折扇、方巾红缨 |
| `candidate-official.svg` | 300×420 / 5.9 KB | 官宦子弟（站姿，较挺） | 深袍金线缘边、朱红腰带、书箱、折扇、幅巾玉簪 | 官宦子弟墨笔剪影：深色长袍、金线缘边、朱红腰带、书箱与折扇 |
| `candidate-write.svg` | 340×320 / 6.1 KB | 伏案写卷（背影半身） | 朱丝栏卷面、砚台、一烛、握笔的手 | 考生伏案写卷：朱丝栏卷面、砚台、一烛，握笔的手 |
| `candidate-tired.svg` | 300×360 / 4.4 KB | 倦坐（伏膝扶额） | 卷页搁膝、脚边残烛、红领 | 倦坐的考生：伏膝、手扶额，脚边一截残烛 |
| `candidate-watch-list.svg` | 300×420 / 6.0 KB | 雨中看榜（背影仰头） | 油纸伞、黄榜一角（虚构示意）、红领 | 雨中看榜的背影：夹着油纸伞，仰望黄榜一角 |
| `examiner.svg` | 360×460 / 8.1 KB | 考官（坐姿执朱笔） | 乌纱帽、圆领、补子示意、朱笔、朱批圈/叉、朱印、烛 | 考官：乌纱帽、圆领官服，坐案执朱笔批阅朱卷 |
| `patrol.svg` | 260×520 / 4.8 KB | 巡场号军（站姿提灯） | 斗笠、皂衣、提灯、梆子；红灯一点朱 | 巡场号军：斗笠、皂衣，提灯与梆子，高瘦剪影 |
| `family.svg` | 300×420 / 4.6 KB | 家人（门前递食盒） | 布裙、发髻、竹木食盒、红绳；门框与暖光 | 家人：门前递食盒的女子剪影，布裙发髻与竹木食盒 |
| `neighbor-cough.svg` | 160×240 / 4.5 KB | 邻舍咳嗽（邻号浅影） | 砖墙、板缝、手掩口、咳嗽声弧（非颜色）；红领 | 邻舍咳嗽：邻号浅影与咳嗽声弧，手掩口 |

**用途对应**：序章家世三选（commoner / scholar / official）；事件卡（tired、neighbor-cough、family、candidate-write、patrol）；结局 / 放榜（candidate-watch-list、candidate-collect 在号舍 `cell-collect`）；朱卷 / 批阅（examiner）；`C-07 榜外人物卡` 可用「人物剪影 + 道具 + 朱印」组合（当前未单独出 5 张人物卡，见 §9）。
**无障碍**：`<img alt="…">` 用上表；若仅作装饰叠加在已有标题/文案旁，用 `alt=""` + `aria-hidden="true"`。角色名称由 DOM 双语 caption 提供，不在图内烘焙文字。

---

## 5. 朱卷 / 朱批 / 印章 / 榜文（`papers/`）

| 文件 | 尺寸 / 大小 | 用途 / GDD 对应 | 内容与边界 | alt 建议 |
|---|---|---|---|---|
| `exam-sheet.svg` | 720×900 / 12 KB | 写卷 mini-game 纸面 / 写卷背景 / 结局「你的卷子」原卷层 | 四周双边版框、上栏题面占位（**引擎可覆盖**）、10 列朱丝栏、3 列已写墨迹、涂改墨团、朱印「考」 | 朱丝栏写卷：四周双边版框、上栏题面占位、十列朱丝栏，右侧三列墨书与一处涂改 |
| `zhujuan.svg` | 760×620 / 34 KB | 朱卷查看器 / 批阅 / 结局 / 朱批反馈 | 朱丝栏红格、朱笔抄本、弥封号「四七」、朱批圈 / 叉 / 点 + 批语「稳妥 / 欠妥 / 切题」、朱批印；底部明确注「游戏化示意：复合意象，非复刻具体朱卷」 | 朱卷示意：朱丝栏红格、朱笔抄本、弥封号四七，朱批圈点与批语稳妥、欠妥、切题 |
| `zhupi-marks.svg` | 480×260 / 9.8 KB | 朱批反馈组件 / 图标来源 | 展示圈、圈点、叉、点 + 批语 妥 / 佳 / 欠妥 / 犯讳 / 空泛 / 切题；含可复用 `<symbol>`：`zp-quan`、`zp-quan-dot`、`zp-cha`、`zp-dian`、`zp-pi-{tuo,jia,qiantuo,fanhui,kongfan,qieti}` | 朱批符号与批语：圈、圈点、叉、点与妥、佳、欠妥、犯讳、空泛、切题 |
| `listing-scroll.svg` | 1100×700 / 45 KB | 放榜场景 / 长榜找名字 / 结局「榜外」背景 / 分享卡 | 黄纸长卷、木轴、竖排名录 **72 人**（姓名、籍贯全虚构）、名次 1–72、朱圈前三名、朱印「榜」、左栏「榜文示意」；**明确标注**「乡试放榜史称桂榜 / 殿试榜方称金榜 / 非真实金榜 / 不列真实历史人物 / 满汉合璧仅注不造」；落款「光绪二十九年癸卯科浙江乡试榜（游戏化示意）」 | 桂榜长卷：黄纸竖排名录 72 人，姓名籍贯均为虚构，朱圈前三名，标注游戏化示意、非真实金榜 |
| `jinbang-banner.svg` | 640×220 / 3.1 KB | 及第 / 进士 / 状元结局 / 分享卡 / 榜单页眉 | 黄纸双框、大字「金榜题名」、The Golden List、朱印「榜示」「及第」；注「游戏内题名示意 · 乡试榜称桂榜，殿试榜称金榜 · 非真实金榜」 | 金榜题名条幅：黄纸黑字金榜题名、The Golden List，朱印榜示与及第 |
| `seal-mifeng.svg` | 120×120 / 2.7 KB | 流程印：弥封（交卷糊名） | 朱砂方印、宋体 900、缺墨做旧；非伪篆书、非真实历史印章 | 弥封朱印 |
| `seal-shoujuan.svg` | 120×120 / 2.8 KB | 流程印：收卷 | 同上 | 收卷朱印 |
| `seal-tenglu.svg` | 120×120 / 2.7 KB | 流程印：誊录 | 同上 | 誊录朱印 |
| `seal-zhupi.svg` | 120×120 / 2.7 KB | 流程印：朱批 | 同上 | 朱批朱印 |
| `seal-ruchang.svg` | 120×120 / 2.8 KB | 流程印：入场 | 同上 | 入场朱印 |

**使用建议**
- 写卷 UI：`exam-sheet.svg` 作纸面底层，墨迹 / 光标 / 朱批由游戏 DOM/SVG 叠加；上栏为占位（题面由 GDD 动态文案覆盖）。`Z-01 / Z-02 / Z-03` 的「纸面 + 批语」可分别取 `exam-sheet`、`zhujuan`、`zhupi-marks` 的 symbol。
- 朱卷查看器 / 结局：`zhujuan.svg` 作底或直接作「你的卷子」示意；字段热点由游戏 DOM 定位；`朱批` 反馈用 `zhupi-marks.svg` 的 `zp-quan / zp-cha / zp-pi-*`。
- 放榜：`listing-scroll.svg` 作长卷背景 / 滚动层；若需真实玩家姓名嵌入，建议由游戏按榜文列格渲染（72 名仅为示意占位；姓名可由内容层替换为虚构考生名，**不得**将真实历史人物写入榜中）。`S-08` 贡院外墙 / 明远楼剪影尚未单独出图（`listing-scroll` + 游戏 DOM 可先承担；见 §9）。
- 印章：每屏 ≤2 枚，印旁必须有可读文字与读屏标签；与旧站 `site/src/assets/visual/seal-{jinbang,jidi,budi,luobang}.svg` 并用（旧站结局印 + 本组流程印）。
- 历史边界：朱卷 = 游戏化复合意象（原卷墨书 → 弥封 → 誊录朱卷 → 朱批）；榜文 = 虚构示意；**乡试不称金榜**；不伪造满文；不复制真实金榜名单。

---

## 6. 图标 sprite（`icons/`）

- `icons/icons-sprite.svg`（11 KB）：`<symbol id="i-*" viewBox="0 0 24 24">` × 20；线条 `stroke="currentColor"`（1.6px 圆头圆角），每枚一点朱 `#A63B2A`。
- `icons/i-<name>.svg`（20 枚，各 ~0.5–0.7 KB）：独立 24×24，墨色 `#1A1713` 版，供 `<img src>` 直接使用（纸底 / HUD 浅底）。
- **用法**：
  ```html
  <!-- 内联 sprite（可随纸/夜主题用 currentColor 取色） -->
  <svg width="24" height="24" aria-hidden="true"><use href="assets/art/icons/icons-sprite.svg#i-rain"/></svg>
  <!-- 或单枚 -->
  <img src="assets/art/icons/i-rain.svg" width="24" height="24" alt="">
  ```
  外部 `<use href="…svg#id">` 在 HTTP 同源下可用；若用 `file://` 或打包内联，直接读取 `icons-sprite.svg` 的 `<symbol>` 注入页面即可。图标**不单独承担语义**：必须配文字或 `aria-label`；`aria-hidden="true"` 用于纯装饰性重复。
- **命名**（file → symbol id → 中文 / English）：

| symbol | 中文 | English | 用途示例 | symbol | 中文 | English | 用途示例 |
|---|---|---|---|---|---|---|---|
| `i-rain` | 雨 | Rain | 雨 / 漏雨 / 天气 | `i-ink` | 墨 | Ink | 墨尽 / 蘸墨 |
| `i-wind` | 风 | Wind | 风灭护烛 / 夜风 | `i-paper` | 卷面纸 | Exam paper | 卷面 |
| `i-candle` | 烛 | Candle | 烛 / 时间 | `i-brush` | 笔 | Brush | 落笔 / 写卷 |
| `i-medicine` | 药 | Medicine | 求医 / 病 | `i-body` | 体力 | Body | 资源：体力 |
| `i-food` | 干粮 | Food | 饮食 / 干粮 | `i-mind` | 心神 | Mind | 资源：心神 |
| `i-cough` | 咳嗽邻舍 | Cough next door | 邻舍 / 咳嗽事件 | `i-clock` | 时间 | Time | 时辰 / 更漏 |
| `i-patrol` | 巡场 | Patrol | 巡场端坐 / 号军 | `i-sleep` | 卧 | Sleep | 夜宿 |
| `i-hometown` | 同乡 | Hometown | 同乡 / 籍贯 | `i-seal` | 印 | Seal | 弥封 / 盖印 |
| `i-letter` | 家书 | Letter from home | 家书事件 | `i-list` | 榜 | The list | 放榜 / 榜单 |
| `i-silver` | 银两 | Silver | 资源：银两 / 费用 | `i-quality` | 卷质 | Quality | 资源：卷质 |

- **可访问性**：图标所在按钮必须有 `aria-label` 或可见文字；资源类用 `role="meter"` 或 `aria-label="体力 62/100"`（art bible §6.2）；朱批 / 对错不用绿红灯，改用圈 / 叉 / 点 + 批语 + 音效。

---

## 7. 事件小图（`events/`）

- 400×240，透明底，单色墨 + 一点朱（+ 暖烛光），每张 2.6–6.1 KB；**文件名 = `event-<event-id>.svg`**，直接对应 `site/src/play/data/game-data.js` 的事件 id；可叠在纸卡上作事件卡插图，或用于结算 / 结局。
- 当前覆盖 9 个事件 id（固定事件 4 + 选择事件 5）；其余事件可复用图标 / 号舍状态或后续按同规格追加（见 §9）。

| 文件 | 事件 id | 事件名（game-data） | 画面 | alt 建议 |
|---|---|---|---|---|
| `event-rain-leak.svg` | `rain-leak` | 夜雨漏舍 | 檐漏滴水、手护卷面、烛火 | 夜雨漏舍：檐漏滴水，一只手护住卷面，案头烛火仍亮 |
| `event-candle-wind.svg` | `candle-wind` | 风灭护烛 | 风线、倾斜烛焰、拢火的手 | 风灭护烛：夜风穿过，一只手拢住倾斜的烛焰 |
| `event-patrol-sit.svg` | `patrol-sit` | 巡场端坐 | 号军斗笠提灯、端坐背影 | 巡场端坐：号军提灯走过，考生在案前伏坐不动 |
| `event-neighbor-collapse.svg` | `neighbor-collapse` | 邻号病倒 | 板缝递水碗、邻号伏倒、声弧 | 邻号病倒：邻号考生伏倒，一只手从板缝递过水碗 |
| `event-chill.svg` | `chill` | 夜寒受凉 | 薄被缩卧、炭火、药碗、冷雨 | 夜寒受凉：寒夜薄被缩卧，脚边炭火与药碗 |
| `event-letter-home.svg` | `letter-home` | 怀中家书 | 烛下家书、朱印封条、双手 | 怀中家书：烛下展开家书，双手捧读，信上有朱印封条 |
| `event-ink-low.svg` | `ink-low` | 墨尽 | 干砚、短墨、散锋、朱印「墨」 | 墨尽：砚中墨尽，墨锭磨成短截，笔锋干散 |
| `event-mid-autumn.svg` | `mid-autumn` | 号舍中秋 | 月轮、月饼、清茶、一烛、檐下 | 号舍中秋：月轮当空，案上月饼清茶与一烛 |
| `event-seal-copy.svg` | `seal-copy` | 交卷弥封 | 卷面与弥封条、落下的封印、朱印泥 | 交卷弥封：卷面与弥封条，一只手按下「封」印，旁有朱印泥 |

**接入方式**：事件卡数据在 `game-data.js` 有 `id`；渲染时可按 `events/event-${e.id}.svg` 探测存在（`onerror` 隐藏），未命中则沿用现有 CSS/SVG 图标方案。**不强制**：图标 sprite 已覆盖雨 / 烛 / 病 / 干粮 / 咳嗽 / 巡场 / 家书 / 墨等语义。

---

## 8. 预览与截图

- **资产总览页（dev catalog）**：`site/src/play/assets/art/showcase.html` —— 交互切换 4 个地图 profile 与 8 个号舍状态，展示人物 / 朱卷 / 榜文 / 印章 / 图标 / 事件与使用边界。不是游戏界面；引用的站点字体路径为源码树相对路径（`../../../assets/fonts/`）。
  - 预览命令（仓库根 `history-site/`）：`python3 -m http.server 8791`，打开 `http://127.0.0.1:8791/site/src/play/assets/art/showcase.html`。
  - 实测：桌面 1360 宽 0 console error / 0 page error；移动 390 宽 `scrollWidth = clientWidth = 390`，无横向溢出（`catalog-mobile-390.png`）。
- **生产截图**（`game-art/production/`，均为真实浏览器渲染，非手绘 mock）：
  - `00-art-catalog-full.png`（1360×7920，整页总览）与分节：`catalog-00-map.png`、`catalog-01-cell.png`、`catalog-02-characters.png`、`catalog-03-papers.png`、`catalog-04-icons-events-notes.png`；`catalog-mobile-390.png`（390×13662，响应式检查）。
  - 真实游戏内截图：`in-game-title-1440.png`、`in-game-title-390.png`、`in-game-map-zhejiang-1440.png`、`in-game-map-draw-1440.png`、`in-game-map-ming-1440.png`。
  - 地图原图（1200×800）：`map-{ming-wanli,qing-qianlong-shandong,qing-qianlong-jiangnan,qing-daoguang-zhejiang}.png`。
  - 号舍横构图（900×600）：`cell-{day,dusk,night,rain,write,sleep,sick,collect}.png`。
  - 号舍竖构图（420×660）：`cell-portrait-{night,day,rain}.png`；烛特写（640×400）：`cell-candle-{3,1}.png`。

---

## 9. 验收、已知边界与下一迭代

### 已自测（2026-12-18）
- **XML 合法性**：79 个 SVG 全部通过 `xml.dom.minidom` 解析（0 失败）。
- **浏览器渲染**：headless Chrome 逐张渲染地图 4 profile、号舍 8 状态 + portrait + candle、showcase 桌面 / 移动：**0 console error、0 page error、0 failed request**（showcase 已加 `data:` favicon 占位，避免 favicon 404）。
- **真实 `/play/` 接入验证**（源码态 `http://127.0.0.1:8791/site/src/play/?lang=zh`）：
  - 标题页已使用 `cell-night.svg` 主视觉；序章地图页使用 `profiles/keju-map-qing-daoguang-zhejiang.svg`（抽签后保持显示）；明万历 profile 使用 `keju-map-ming-wanli.svg`，15 个明制 hotspot 由 `mingProvinces` 驱动（game-engineer 已接入修复）。
  - `KJUI.asset` 探测结果：`cell` 8 状态全 `true`、`map` 4 profile 全 `true`、`window.KJ_MAP_DATA` 含 `provinces` + `mingProvinces`；全程 `consoleErrors: []`、`pageErrors: []`、`failedRequests: []`。
  - 移动端 390 标题页 `scrollWidth = clientWidth = 390`，`cell-night.svg` 3:2 完整显示。
  - 证据截图：`game-art/production/in-game-{title-1440,title-390,map-zhejiang-1440,map-draw-1440,map-ming-1440}.png`。
- **移动端**：showcase 390 宽无横向溢出；竖构图 420×660 完整；横构图在 3:2 容器无裁切、16:10 仅裁屋顶 / 地脚。
- **减少动效**：SVG 内 `@media (prefers-reduced-motion: reduce)` 关闭全部动画（烛焰 / 雨 / 檐滴 / 光尘 / 光池）；状态仍以静态光池、烛身长度、火焰大小表达。
- **历史标注**：地图（示意 / 非疆界复原 / 非测绘 / 案例口径 / 解额不列数值 / 南北卷时间线）、朱卷（游戏化复合意象 / 非复刻）、榜文（虚构 / 桂榜非金榜 / 满汉合璧仅注）、人物（类型化示意 / 非肖像）均已落在图内或本清单。
- **无外链 / 无位图大图 / 无 AI 伪造历史图像**：全部矢量原创；仅 `game-art/production/` 存 PNG 预览截图。
- **控制台**：见上；`showcase.html` 为静态页，无外部依赖。

### 已知边界 / 未做（建议下一迭代）
1. **榜外人物卡 5 张（C-07 / K-04）**：未单独绘制 400×560 卡面（蒲松龄 / 左宗棠 / 洪秀全 / 徐渭 / 黄巢）；当前可用「`candidate-*` / `patrol` / `family` 剪影 + 朱印 + 纸卡 DOM」组合，或后续按 `events/` 规格补 5 张「道具 + 剪影 + 印」；**须标注「示意形象，非肖像」**。
2. **贡院外墙 / 明远楼 / 人群撑伞（S-08）** 与 **学宫门（S-10）**、**长安门（S-11）**：未单独出大场景；放榜目前用 `listing-scroll` + `candidate-watch-list` + 游戏 DOM 烘托。可按同风格追加 1200×800。
3. **手部四态（S-07 蘸墨 / 落笔 / 收笔）** 与 **写卷 UI 内墨迹生成（Z-02）**：未单独出图，建议由游戏 Canvas/DOM 叠加或下一迭代补 4 枚手部特写。
4. **地图交互细节**：`keju-map.svg` 的 hover / focus / `.is-focus` / `.is-selected` 已内置 CSS；Ming hotspot 已由 game-engineer 按 §2.3 切到 `mingProvinces`（已验证 15 个明制 hotspot）；地图为示意重构，**不可**用于任何现实边界或精确测量。可选的视觉微调：明制 15 个 `.kj-hot.is-focal` 的 10%×12% 红框略重，可只保留 hover/focus 边框或降低不透明度（游戏 CSS，非本包）。
5. **事件插图覆盖**：9 / 27 个事件；其余事件复用图标与号舍状态。若需要全 27 张，可按 `_build/build_icons_events.py` 的 `ev()` 规格续作（每张 ≤8 KB）。
6. **字体**：`<img>` 独立加载地图时使用系统宋体（macOS Songti SC 已验证）；若需严格 Noto Serif SC，请内联 SVG 或把字体子集化进 SVG（不推荐，体积大）。游戏内文字仍由页面自托管字体渲染。
7. **`prefers-reduced-motion` 在 `<img>` 场景**：现代 Chrome / Safari 会应用 SVG 内媒体查询；若不生效，游戏可改用交互基版内联或直接使用静态变体（静态变体仅保留静态光池与雨丝）。

### 重新生成（纯标准库 Python 3；在 `history-site/` 执行）
```bash
cd site/src/play/assets/art/_build
python3 build_map.py            # map/*.svg + map-data.js
python3 build_cell.py           # cell/cell-{day,dusk,night,rain,write,sleep,sick,collect,night-low,scene}.svg + cell.css
python3 build_portrait.py       # cell/cell-portrait*.svg（依赖 build_cell.py 的主题/裁剪函数）
python3 build_candle.py         # cell/cell-candle*.svg
python3 build_chars.py          # characters/*.svg
python3 build_papers.py         # papers/*.svg
python3 build_icons_events.py   # icons/*.svg + events/*.svg
```
截图（仓库根，需先起本地静态服务 `python3 -m http.server 8791`）：
```bash
NODE=<node>; $NODE scripts/capture.mjs --url "http://127.0.0.1:8791/site/src/play/assets/art/showcase.html" \
  --out game-art/production/00-art-catalog-full.png --width 1360 --height 900 --full --wait 2800
```
（生成脚本位于 `_build/`，不参与游戏运行时加载，可随仓库保留或发布时排除。）

---

## 10. 与 GDD / Art Bible 资产编号对照

| Art Bible 编号 | 资产 | 本次交付 | 备注 |
|---|---|---|---|
| M-01 地图底图 | 清内地十八省 | `map/keju-map.svg` + `map/keju-map-base.svg` | 1200×800（art bible 建议 1600×1000；按 task-27 约 1200×800，3:2 对齐） |
| M-02 明万历叠加 | 两京十三省 | `profiles/keju-map-ming-wanli.svg` + 基版 `data-era="ming"` | 合并：南直隶 / 湖广 / 陕西 |
| M-03 南北卷纹理 | 朱斜线 / 黛斜线 / 金点 | 内嵌 `<pattern id="pat-south|north|central">` + 图例 | 清模式用 `pat-jie` 解额细纹 |
| M-04 案例率标记 | 浙江 / 山东 / 江南 | 地图朱圈 + 标签 + `map-data.js` `cases` | 0.94%* / 1.4% / 0.7%，口径注记 |
| M-05 点阵层 | 1,000 点（示意） | `map/keju-map.svg` `show-dots` + legend | 非实际分布 |
| M-06 图题 / 图例 / 比例尺 / 指北 | — | 内嵌 chrome；`bare` 可隐藏 | 示意比例尺、计里画方 |
| M-07 省份档案卡 | 18 省数据 | `map-data.js` `provinces`（name/quota/roll/case/stat）+ 游戏 DOM | 无统计省显示「无可靠统计」 |
| M-08 签筒 / 纸签 | 抽籍贯 | 未出（建议游戏 DOM / 下一迭代） | — |
| M-09 profile 标签 | 4 profile | `profiles/*.svg` + `map-data.js` `profiles` | 名称/口径/焦点 |
| S-01 ~ S-04 号舍（日/夜/雨/光） | 同一基座多态 | `cell/cell-*.svg`、`cell-scene.svg`、`cell-portrait*` | 8 状态 + 烛 3 档 + `candle-low` |
| S-05 病 / S-06 卧 | 叠加态 | `cell-sick.svg`、`cell-sleep.svg`、`cell-portrait-sick/sleep` | 去饱和 / 拼床 / 余烬 / 月光 |
| S-07 烛 / 手部特写 | 640×400 | `cell-candle-{3,2,1}.svg`（护火） | 蘸墨 / 落笔 / 收笔手部待补 |
| S-08 贡院外墙 / 明远楼 / 人群 | 1600×900 | 未单出；`listing-scroll` + `candidate-watch-list` 部分承担 | 下一迭代 |
| S-10 学宫门 / S-11 长安门 | 1200×800 | 未单出 | 下一迭代 |
| S-12 环境叠加（纸纹 / 暗角 / 雨 / 雾 / 光斑） | — | 内嵌于号舍（砖纹 / 纸纹 grain / 暗角 / 光池 / 雨 / 微尘）与地图（纸纹 / 海浪 / 网格） | 可复用 CSS 变量 |
| C-01 考生（你） | 全身 / 半身 / 手部 | `candidate-{commoner,scholar,official,write,tired,watch-list}.svg` | 3 身份 + 3 姿态；手部四态待补 |
| C-02 考官 | 360×460 | `examiner.svg` | 坐姿执朱笔批阅 |
| C-03 巡场 / 号军 | 260×520 | `patrol.svg` | 提灯 + 梆子 |
| C-04 书吏 / 誊录 | 360×420 | 未单出（`zhujuan` 弥封/誊录意象承担） | 下一迭代 |
| C-05 家人 | 300×420 | `family.svg`（门前递食盒） | 母/妻/弟/父 4 剪影可续作 |
| C-06 同场考生 / 邻舍 | 120–260 高 | `neighbor-cough.svg` + `candidate-watch-list`（人群可复用/镜像） | 撑伞人群可续作 |
| C-07 榜外人物卡 5 张 | 400×560 | 未单出（见 §9） | 下一迭代 |
| E-01 事件插图 | 320×200 / 400×240 | `events/event-*.svg` × 9（400×240） | 对应 9 个事件 id；可续作 |
| E-02 事件 / 情绪图标 | 32×32 sprite | `icons/icons-sprite.svg` × 20 | 24×24 线性 + 一点朱 |
| E-03 结局母题图 9 张 | 1200×800 / 800×800 | 由 `cell-{sick,sleep,write,collect,day,rain,night}` + `jinbang-banner` + `candidate-*` + 印组合承担 | 可再出 9 张专属母题 |
| Z-01 朱卷纸面 | 760×620 | `papers/zhujuan.svg`、`papers/exam-sheet.svg` | 可叠墨迹 / 朱批 |
| Z-03 朱批 / 圈点 / 叉 / 批语 | 40–80px | `papers/zhupi-marks.svg`（symbols） | `zp-quan` 等 |
| L-01 金榜题签 / 榜首 | 640×220 | `papers/jinbang-banner.svg` | 结局 / 榜单 / 分享卡 |
| I-02 / I-03 结局 / 流程印 | 100×100 | 现有旧站 4 枚 + 本包 5 枚（`papers/seal-*`） | 其余结局印（举人 / 进士 / 状元 / 病 / 竭 / 缺 / 止）建议由 UI 包 / 旧站印扩展 |
| I-04 功能 / 资源图标 | 24×24 sprite | `icons/icons-sprite.svg` × 20 | 体力 / 心神 / 卷面 / 卷质 / 银两 / 烛 / 时间 / 雨 / 病 / 巡场 / 笔 / 墨 / 印 / 榜 / 卧 / 家书 / 干粮 / 咳嗽 / 同乡 / 风 |
| T-01 ~ T-05 纹理 / 雨雾 / 光池 | — | 内嵌于地图与号舍（纸纹 / 砖纹 / 海浪 / 雨 / 光池 / 暗角） | 如需独立平铺纹理可拆出 |

---

## 11. 文件清单（`site/src/play/assets/art/`）

```
art/
├── MANIFEST.md                 本文件
├── showcase.html               资产总览 / 预览（dev catalog）
├── map/
│   ├── keju-map.svg            交互基版（1200×800，95 KB）
│   ├── keju-map-base.svg       纯地图（无 chrome，69 KB）
│   ├── map-data.js             window.KJ_MAP_DATA（38 KB）
│   └── profiles/               keju-map-{ming-wanli,qing-qianlong-shandong,qing-qianlong-jiangnan,qing-daoguang-zhejiang}.svg
├── cell/
│   ├── cell-{day,dusk,night,rain,write,sleep,sick,collect}.svg   横构图 900×600（33–40 KB）
│   ├── cell-night-low.svg      candle-low（38 KB）
│   ├── cell-scene.svg          横构图交互基版（64 KB）
│   ├── cell.css                主题 / 状态 / 动效（与内联同源）
│   ├── cell-portrait-{day,dusk,night,rain,write,sleep,sick,collect}.svg  竖构图 420×660（26–32 KB）
│   ├── cell-portrait.svg       竖构图交互基版（53 KB）
│   └── cell-candle-{1,2,3}.svg, cell-candle.svg   烛特写 640×400（16 KB）
├── characters/                 candidate-{commoner,scholar,official,write,tired,watch-list}.svg, examiner.svg, patrol.svg, family.svg, neighbor-cough.svg
├── papers/                     exam-sheet.svg, zhujuan.svg, zhupi-marks.svg, listing-scroll.svg, jinbang-banner.svg, seal-{mifeng,shoujuan,tenglu,zhupi,ruchang}.svg
├── icons/                      icons-sprite.svg + 20 × i-*.svg
├── events/                     event-{rain-leak,candle-wind,patrol-sit,neighbor-collapse,chill,letter-home,ink-low,mid-autumn,seal-copy}.svg
└── _build/                     7 个生成器（Python 3 标准库；不参与运行时）
```

**许可 / 署名**：本资产包为《科举模拟 / KEJU SIMULATOR》项目原创（Curated / Directed by **Evan**；2D production art: scene-artist，AI 协作，task-27）。字体 Noto Serif SC / Newsreader / IBM Plex Mono 沿用项目自托管 OFL 字体（见 `site/src/assets/fonts/OFL-*.txt`），本包不内嵌字体文件。真实档案图（明代木刻、吴祖椿卷、1887 书、1546 乡试录）仅用于深读 / 来源页，**未**用于本资产包。
