/* ============================================================================
 * 《科举模拟 / KEJU SIMULATOR》— content.js
 * Owner: game-writer (task-26). Classic script: sets window.KJContent.
 * Shape: GDD v1.1 §13.2 + data/game-data.js fallback field names.
 * All user-visible strings are {zh,en}. No HTML, no fetch, no imports.
 * Sources: existing site/src/data/sources.mjs keys + new keys listed in
 * design/game-content/notes.md (pending lead merge into sources.mjs).
 * Facts are labelled: documented / estimate / game-convention; game numbers
 * are conventions, not historical statistics. 0.94% is historical context only.
 * ========================================================================== */
window.KJContent = {
  version: "1.1.0",

  meta: {
    title: { zh: "科举模拟", en: "KEJU SIMULATOR" },
    brand: { zh: "科举模拟", en: "KEJU SIMULATOR" },
    seal: "考",
    tagline: { zh: "一千人入场，一张榜定终身", en: "One thousand candidates. One list." },
    thesis: { zh: "它许诺人人可考，却注定绝大多数人落榜。", en: "It promised everyone a chance—and consigned most to the list’s outside." },
    subtitle: { zh: "用九天六夜，把一张卷子写进一千个人的命运里", en: "Nine days, six nights, one paper—inside the fate of a thousand candidates." },
    credit: { zh: "Curated by Evan", en: "Curated by Evan" },
    credits: { zh: "Curated by Evan", en: "Curated by Evan" },
    deepRead: { zh: "深读 · 金榜六章", en: "Deep read · Six chapters" },
    howto: { zh: "怎么玩", en: "How to play" },
    disclaimer: {
      zh: "本作是历史情境游戏，不是历史模拟或预测：数值、事件、判定、榜名与结局均为游戏约定，不是历史统计。0.94% 为道光浙江乡试的历史参照（解额 94 名，伍跃按约一万人估算），不是全国平均、不是个人概率，也不用于判定中举；1.4%、0.7% 与明代 3.1%–3.95% 同理。殿试不黜落、只排名；清代会试无可靠统计，赴京段为制度剧本与游戏化判定。来源、局限与待核项见来源页。",
      en: "A historical-setting game, not a simulation or a forecast: numbers, events, checks, list names and endings are game conventions, not historical statistics. 0.94% is historical context for Zhejiang’s provincial examination under Daoguang (94 places, on Wu Yue’s assumed 10,000 candidates)—not a national average, not your odds, and not how you pass. The same holds for 1.4%, 0.7% and the Ming range of 3.1%–3.95%. At the palace examination no one is eliminated; candidates are only ranked. No reliable pass rate exists for the Qing metropolitan examination, so that stretch is an institutional script with game checks. Sources, limits and open questions are on the Sources page."
    },
    aiNote: {
      zh: "AI 协作披露：本作的文案、代码、美术与声音由 AI 代理在人工策划与审校下协作完成；游戏运行时不调用 AI 生成内容。史实有据处标注来源，无据处标“游戏化”或停笔不编。",
      en: "AI disclosure: writing, code, art and sound were produced by AI agents working under human direction and review. The game calls no AI at runtime. Where a fact is documented we cite it; where it is not, we mark a game convention or stop and say so."
    }
  },
  profiles: [
    {
      id: "qing-daoguang-zhejiang",
      name: { zh: "清道光 · 浙江", en: "Qing, Daoguang era · Zhejiang" },
      short: { zh: "道光浙江", en: "Daoguang Zhejiang" },
      era: { zh: "清 · 道光年间（1821–1850）", en: "Qing · Daoguang reign (1821–1850)" },
      meta: { zh: "主打磨剧本 · 乡试案例", en: "Main scenario · provincial examination case" },
      badge: { zh: "1 门有据 · 3 门无统计 · 殿试只排名", en: "1 documented · 3 unknown · palace ranks only" },
      refRate: 0.0094,
      refLabel: { zh: "约 0.94%（解额 94 名，按约一万人估算）", en: "c. 0.94% (94 places; on an assumed 10,000 candidates)" },
      refNote: {
        zh: "伍跃 2016：解额 94 名，“姑以录士一万人计算”得约 0.94%——估算，非实录应试数，非全国平均，非个人概率。道光二年（1822）壬午科另有林则徐监试实录：考生 10,552 人、号舍 10,826 间；这是另一口径，不用于改写 0.94%。",
        en: "Wu Yue 2016: 94 places, “reckoned on 10,000 candidates”—an estimate, not a count of actual candidates, not a national average, not your odds. The 1822 sitting, recorded by the monitor Lin Zexu, is a separate source: 10,552 candidates and 10,826 cells. It does not replace 0.94%."
      },
      refSources: ["wu2016", "lin-zexu-rinwu"],
      dotsPass: 9,
      dotsLabel: { zh: "1,000 人里约 9 人中举（示意）", en: "about 9 of 1,000 pass (illustrative)" },
      caseLine: { zh: "解额 94 名 · 按约 10,000 人估算（约 0.94%）", en: "94 places · assumed 10,000 candidates (c. 0.94%)" },
      history: {
        zh: "道光年间浙江乡试解额 94 名；伍跃按约一万人估算约 0.94%——分母是假设，不是实录应试数，也不是全国平均。道光二年壬午科另有林则徐监试的实录（《壬午日记》释读）：考生 10,552 人、号舍 10,826 间；它与 0.94% 口径不同，不能互相替换。童试、科考、会试无可靠统计，本作不编；中举之后，默认进入“举人·史料沉默”。",
        en: "Under Daoguang, Zhejiang’s provincial quota was 94 places; Wu Yue’s estimate of about 0.94% rests on an assumed 10,000 candidates—not a count of actual candidates, and not a national average. The 1822 sitting, recorded by the monitor Lin Zexu (as read from his Renwu diary), is a separate source: 10,552 candidates and 10,826 cells. The two figures cannot be substituted for each other. No reliable statistics survive for the entry test, the qualifying test, or the metropolitan examination, and we invent none. After a pass, the record falls silent."
      },
      focal: ["zhejiang"],
      mapNote: {
        zh: "浙江一省，十一府；省城杭州，贡院在此。历史政区为示意重构，非精确测绘。",
        en: "Zhejiang, eleven prefectures; the provincial capital Hangzhou held the examination hall. Historical boundaries are schematic."
      },
      intro: {
        zh: "杭州浙江贡院，八月里余热未退，秋雨又至。你从十一府之一启程，带着干粮、油布与一领薄被，去写九天六夜。历史参照约 0.94%（估算）——不是你的概率。",
        en: "The Zhejiang examination hall at Hangzhou: August heat lingers, then autumn rain. You set out from one of eleven prefectures with dry rations, oiled cloth and a thin quilt for nine days and six nights. Historical reference: c. 0.94% (an estimate)—not your odds."
      },
      lines: { juren: 730, huishi: 760, yijia: 810, zhuangyuan: 835 },
      weather: { heat: 0.5, rain: 0.4, cool: 0.8 },
      huishiFrame: "institutional-script",
      huishiRef: null,
      eventWeights: { heat: 1.2, "bad-cell": 1.5, mosquito: 2, "neighbor-collapse": 1.5, "neighbor-fast": 1.5, "water-short": 1.5 },
      huishiSet: "qing",
      dianshiSet: "qing",
      sources: ["wu2016", "lin-zexu-rinwu", "dianshi-rank", "xuzeng-kechang", "chunmuseum-dianming"],
      exams: [
        { session: 1, potiId: "zj-s1", tabooId: "taboo-r1" },
        { session: 2, potiId: "zj-s2", tabooId: "taboo-r2" },
        { session: 3, potiId: "zj-s3", tabooId: "taboo-r3" }
      ],
      provinces: [
        { id: "hangzhou", name: { zh: "杭州府", en: "Hangzhou" }, fee: 2, style: { zh: "经义", en: "Classics" }, lore: { zh: "省城所在，贡院在此；文风盛，竞争亦盛。", en: "Seat of the provincial capital and the examination hall; strong style, strong competition." }, province: "zhejiang" },
        { id: "jiaxing", name: { zh: "嘉兴府", en: "Jiaxing" }, fee: 2, style: { zh: "经义", en: "Classics" }, lore: { zh: "浙北水乡，舟行半日可至省城。", en: "Water country north of the bay; half a day by boat to the capital." }, province: "zhejiang" },
        { id: "huzhou", name: { zh: "湖州府", en: "Huzhou" }, fee: 2, style: { zh: "诗赋", en: "Poetry" }, lore: { zh: "太湖南岸，笔札与刻书之地。", en: "South shore of Lake Tai; a land of brushes and printing." }, province: "zhejiang" },
        { id: "ningbo", name: { zh: "宁波府", en: "Ningbo" }, fee: 4, style: { zh: "策论", en: "Policy" }, lore: { zh: "海舶通商，士人留心时务。", en: "A port of sea trade; scholars mind practical affairs." }, province: "zhejiang" },
        { id: "shaoxing", name: { zh: "绍兴府", en: "Shaoxing" }, fee: 3, style: { zh: "经义", en: "Classics" }, lore: { zh: "师爷之乡，文风盛，竞争亦烈。", en: "Home of the legal secretaries; strong letters and fierce competition." }, province: "zhejiang" },
        { id: "taizhou", name: { zh: "台州府", en: "Taizhou" }, fee: 5, style: { zh: "经义", en: "Classics" }, lore: { zh: "山海之间，来路不近；文风渐起。", en: "Between sea and hills; a long road in, and a rising literary reputation." }, province: "zhejiang" },
        { id: "jinhua", name: { zh: "金华府", en: "Jinhua" }, fee: 4, style: { zh: "经义", en: "Classics" }, lore: { zh: "婺学故里，经义扎实，士子多守师说。", en: "Home of the Jinhua school; solid classics, and many follow their teachers." }, province: "zhejiang" },
        { id: "quzhou", name: { zh: "衢州府", en: "Quzhou" }, fee: 5, style: { zh: "经义", en: "Classics" }, lore: { zh: "浙西门户，孔氏南宗所在，礼法甚严。", en: "The western gate of Zhejiang and home of the southern Kong lineage; strict ritual." }, province: "zhejiang" },
        { id: "yanzhou", name: { zh: "严州府", en: "Yanzhou" }, fee: 4, style: { zh: "诗赋", en: "Poetry" }, lore: { zh: "山城临江，文风清简，来路多滩。", en: "A river town among hills; plain style, and a road of rapids." }, province: "zhejiang" },
        { id: "wenzhou", name: { zh: "温州府", en: "Wenzhou" }, fee: 6, style: { zh: "策论", en: "Policy" }, lore: { zh: "永嘉学派故里，山海远隔，来路最远。", en: "Home of the Yongjia school; far across hills and sea." }, province: "zhejiang" },
        { id: "chuzhou", name: { zh: "处州府", en: "Chuzhou" }, fee: 6, style: { zh: "经义", en: "Classics" }, lore: { zh: "浙南山区，行囊最轻，路却最长。", en: "The southern hills; the lightest luggage, the longest road." }, province: "zhejiang" }
      ]
    },
    {
      id: "qing-qianlong-shandong",
      name: { zh: "清乾隆二十四年 · 山东", en: "Qianlong 24 (1759) · Shandong" },
      short: { zh: "乾隆山东", en: "Qianlong Shandong" },
      era: { zh: "清 · 乾隆二十四年（1759）", en: "Qing · 1759" },
      meta: { zh: "单省单年 · 乡试案例", en: "One province, one year · provincial case" },
      badge: { zh: "乡试一关有据 · 童试/科考/会试无统计 · 殿试只排名", en: "Provincial documented · entry, qualifying and metropolitan unknown · palace ranks only" },
      refRate: 0.0144,
      refLabel: { zh: "约 1.4%（4,800 人应考，取 69 人）", en: "c. 1.4% (4,800 candidates, 69 passes)" },
      refNote: {
        zh: "伍跃 2016 所列案例：乾隆二十四年（1759）山东乡试解额 69 名，4,800 人应试、取 69 人，约 1.4%。单省单年，不是全国平均，不能与其他考区平均或连乘。",
        en: "Case reported by Wu Yue 2016: in 1759 Shandong’s provincial quota was 69; 4,800 candidates sat and 69 passed, about 1.4%. One province, one year—not a national average, and not to be averaged or multiplied with other cases."
      },
      refSources: ["wu2016"],
      dotsPass: 14,
      dotsLabel: { zh: "1,000 人里约 14 人中举（示意）", en: "about 14 of 1,000 pass (illustrative)" },
      caseLine: { zh: "4,800 人入场 · 取 69 人（解额 69）", en: "4,800 candidates · 69 passes (quota 69)" },
      history: {
        zh: "乾隆二十四年（1759）山东乡试 4,800 人应试、取 69 人，约 1.4%（伍跃 2016 所列案例）——单省单年，不是清代平均。童试、科考、会试无可靠统计，本作不编。乾隆二十三年（1758）后，以出题第二日未时（约下午一至三时）为限交卷：此前可写至第二日夜，此后夜烛仍可用于夜写，但不得逾次日未时；实际各科有伸缩（道光二年林则徐记首场三鼓、二场二鼓、三场戌刻彻场）。乾隆十年（1745）后会试在三月、殿试在四月。",
        en: "In 1759, 4,800 candidates sat the Shandong provincial examination and 69 passed—about 1.4%, a single-province, single-year case reported by Wu Yue (2016), not a Qing average. No reliable statistics survive for the entry test, the qualifying test, or the metropolitan examination, and we invent none. After 1758 the deadline was the wei hour (early afternoon) of the day after the questions were issued: candidates could still write through the first night, and night candles remained useful for writing, but nothing could run past the next afternoon. In practice sittings stretched: Lin Zexu records the first session cleared at the third watch, the second at the second watch, the third at the xu hour (1822). After 1745 the metropolitan examination fell in the third month and the palace examination in the fourth."
      },
      focal: ["shandong"],
      mapNote: {
        zh: "山东一省，十府（乾隆年间：济南、兖州、东昌、青州、登州、莱州、泰安、武定、沂州、曹州）；省城济南。乾隆二十四年乡试：4,800 人应考，取 69 人。",
        en: "Shandong, ten prefectures in the Qianlong period (Jinan, Yanzhou, Dongchang, Qingzhou, Dengzhou, Laizhou, Tai’an, Wuding, Yizhou, Caozhou); capital Jinan. In 1759, 4,800 candidates sat and 69 passed."
      },
      intro: {
        zh: "乾隆二十四年，山东省城贡院。八月已带秋凉，你带着干粮、小炉与薄被入场；未时之前必须交卷。历史参照：4,800 人取 69 人，约 1.4%——单省单年，不是你的概率。",
        en: "The Shandong provincial hall at Jinan, 1759. August already carries autumn chill; you enter with dry rations, a small stove and a thin quilt, and must hand in by early afternoon. Historical reference: 4,800 candidates for 69 places, c. 1.4%—one province, one year, not your odds."
      },
      lines: { juren: 690, huishi: 760, yijia: 810, zhuangyuan: 835 },
      weather: { heat: 0.4, rain: 0.2, cool: 0.8 },
      huishiFrame: "institutional-script",
      huishiRef: null,
      eventWeights: { heat: 2, "water-short": 1.5, "food-fire": 1.5 },
      huishiSet: "qing",
      dianshiSet: "qing",
      sources: ["wu2016", "dianshi-rank", "xuzeng-kechang", "qing-shigao-108", "chunmuseum-dianming"],
      exams: [
        { session: 1, potiId: "sd-s1", tabooId: "taboo-r1" },
        { session: 2, potiId: "sd-s2", tabooId: "taboo-r2" },
        { session: 3, potiId: "sd-s3", tabooId: "taboo-r3" }
      ],
      provinces: [
        { id: "jinan", name: { zh: "济南府", en: "Jinan" }, fee: 2, style: { zh: "经义", en: "Classics" }, lore: { zh: "省城所在，贡院在此；趵突泉畔，士子云集。", en: "Seat of the provincial capital and the examination hall; scholars gather by the springs." }, province: "shandong" },
        { id: "yanzhou", name: { zh: "兖州府", en: "Yanzhou" }, fee: 3, style: { zh: "经义", en: "Classics" }, lore: { zh: "孔孟故里，礼乐之邦；经义根底深厚。", en: "The homeland of Confucius and Mencius; a deep grounding in the classics." }, province: "shandong" },
        { id: "dongchang", name: { zh: "东昌府", en: "Dongchang" }, fee: 3, style: { zh: "诗赋", en: "Poetry" }, lore: { zh: "运河要冲，商旅辐辏，文风兼南北。", en: "A hub on the Grand Canal; trade brings a style between north and south." }, province: "shandong" },
        { id: "qingzhou", name: { zh: "青州府", en: "Qingzhou" }, fee: 4, style: { zh: "经义", en: "Classics" }, lore: { zh: "古九州之一，旧学深厚，士风质朴。", en: "One of the ancient nine provinces; old learning and plain manners." }, province: "shandong" },
        { id: "dengzhou", name: { zh: "登州府", en: "Dengzhou" }, fee: 6, style: { zh: "策论", en: "Policy" }, lore: { zh: "登莱濒海，海防与海运为士人常谈。", en: "On the coast; sea defence and sea transport are common talk." }, province: "shandong" },
        { id: "laizhou", name: { zh: "莱州府", en: "Laizhou" }, fee: 5, style: { zh: "策论", en: "Policy" }, lore: { zh: "胶东要地，盐课与农桑并重。", en: "A key base in eastern Shandong; salt revenue and farming weigh alike." }, province: "shandong" },
        { id: "yizhou", name: { zh: "沂州府", en: "Yizhou" }, fee: 4, style: { zh: "经义", en: "Classics" }, lore: { zh: "沂蒙山下，民风淳厚，来路不远不近。", en: "Below the Yimeng hills; honest customs, a middling road." }, province: "shandong" },
        { id: "caozhou", name: { zh: "曹州府", en: "Caozhou" }, fee: 5, style: { zh: "经义", en: "Classics" }, lore: { zh: "鲁西南平原，黄河屡决，士子多忧时务。", en: "The southwestern plain, where the Yellow River has often broken; scholars mind the times." }, province: "shandong" },
        { id: "taian", name: { zh: "泰安府", en: "Tai’an" }, fee: 3, style: { zh: "经义", en: "Classics" }, lore: { zh: "泰山脚下，乾隆元年（1736）升府；士风质朴，经义为长。", en: "Below Mount Tai; raised to a prefecture in 1736; plain manners and a strength in the classics." }, province: "shandong" },
        { id: "wuding", name: { zh: "武定府", en: "Wuding" }, fee: 4, style: { zh: "策论", en: "Policy" }, lore: { zh: "渤海之滨，雍正十二年（1734）升府；盐漕与河工为士人常谈。", en: "On the Bohai shore; raised to a prefecture in 1734; salt, grain transport and river works are common talk." }, province: "shandong" }
      ]
    },
    {
      id: "qing-qianlong-jiangnan",
      name: { zh: "清乾隆三年 · 江南", en: "Qianlong 3 (1738) · Jiangnan" },
      short: { zh: "乾隆江南", en: "Qianlong Jiangnan" },
      era: { zh: "清 · 乾隆三年（1738）", en: "Qing · 1738" },
      meta: { zh: "单考区单年 · 苏皖合闱", en: "One region, one year · Jiangsu–Anhui joint examination" },
      badge: { zh: "乡试一关有据 · 童试/科考/会试无统计 · 殿试只排名", en: "Provincial documented · entry, qualifying and metropolitan unknown · palace ranks only" },
      refRate: 0.0074,
      refLabel: { zh: "约 0.7%（17,000 人应考，取 126 人）", en: "c. 0.7% (17,000 candidates, 126 passes)" },
      refNote: {
        zh: "伍跃 2016 所列案例：乾隆三年（1738）江南乡试 17,000 人应试、取 126 人，约 0.7%。江南为苏皖合闱考区，不是一省；单考区单年，不是全国平均。",
        en: "Case reported by Wu Yue 2016: in 1738, 17,000 candidates sat the Jiangnan provincial examination and 126 passed, about 0.7%. Jiangnan was a joint Jiangsu–Anhui examination region, not a province; one region, one year—not a national average."
      },
      refSources: ["wu2016"],
      dotsPass: 7,
      dotsLabel: { zh: "1,000 人里约 7 人中举（示意）", en: "about 7 of 1,000 pass (illustrative)" },
      caseLine: { zh: "17,000 人入场 · 取 126 人（解额 126）", en: "17,000 candidates · 126 passes (quota 126)" },
      history: {
        zh: "乾隆三年（1738）江南乡试 17,000 人应试、取 126 人，约 0.7%（伍跃 2016 所列案例）。江南是江苏、安徽合闱的考区，不是“江南省”；乾隆三年在乾隆二十三年（1758）之前，夜烛仍可写至第二日夜（本作把这一给烛差异压缩为史料卡与氛围，D9 交卷时序仍按游戏化统一处理）。江南贡院鼎盛时号舍 20,644 间是同治前后的数字，不能安到 1738 年。会试无可靠统计，中举后默认进入“举人·史料沉默”。",
        en: "In 1738, 17,000 candidates sat the Jiangnan provincial examination and 126 passed, about 0.7% (Wu Yue 2016). Jiangnan was the joint Jiangsu–Anhui examination region, not a “Jiangnan province”; and 1738 predates the 1758 deadline, so night candles could still be used into the second night (this game compresses that difference into a historical note and atmosphere; the D9 hand-in sequence stays unified as a game convention). The Nanjing hall’s peak of 20,644 cells belongs to the Tongzhi era or later and cannot be moved back to 1738. No reliable statistics survive for the metropolitan examination; after a pass, the record falls silent."
      },
      focal: ["jiangsu", "anhui"],
      mapNote: {
        zh: "江南（苏皖合闱）：江苏、安徽士子同赴江宁（南京）乡试。乾隆三年 17,000 人应考，取 126 人。",
        en: "Jiangnan (Jiangsu–Anhui joint examination): candidates from both provinces sat at Jiangning (Nanjing). In 1738, 17,000 sat for 126 places."
      },
      intro: {
        zh: "乾隆三年，南京江南贡院。苏皖士子同场，秋老虎、蚊虫、号巷尽头的粪桶，还有 17,000 名竞争者。历史参照：取 126 人，约 0.7%——单考区单年，不是你的概率。",
        en: "The Jiangnan hall at Nanjing, 1738. Candidates from Jiangsu and Anhui share one hall: tiger heat, mosquitoes, the latrine cell at the lane’s end—and 17,000 rivals. Historical reference: 126 passes, c. 0.7%—one region, one year, not your odds."
      },
      lines: { juren: 745, huishi: 760, yijia: 810, zhuangyuan: 835 },
      weather: { heat: 0.8, rain: 0.5, cool: 0.3 },
      huishiFrame: "institutional-script",
      huishiRef: null,
      eventWeights: { heat: 2, "bad-cell": 1.5, mosquito: 2, latrine: 1.5, "water-short": 1.5, "neighbor-fast": 2 },
      huishiSet: "qing",
      dianshiSet: "qing",
      sources: ["wu2016", "njiemuseum", "njiemuseum-shihua", "beida-time", "dianshi-rank", "chunmuseum-dianming"],
      exams: [
        { session: 1, potiId: "jn-s1", tabooId: "taboo-r1" },
        { session: 2, potiId: "jn-s2", tabooId: "taboo-r2" },
        { session: 3, potiId: "jn-s3", tabooId: "taboo-r3" }
      ],
      provinces: [
        { id: "jiangning", name: { zh: "江宁府", en: "Jiangning" }, fee: 2, style: { zh: "经义", en: "Classics" }, lore: { zh: "贡院在秦淮河畔；省城文风最盛，才子云集。", en: "The hall stands by the Qinhuai; the strongest literary city, where talent gathers." }, province: "jiangsu" },
        { id: "suzhou", name: { zh: "苏州府", en: "Suzhou" }, fee: 3, style: { zh: "诗赋", en: "Poetry" }, lore: { zh: "吴中文薮，刻书、诗文与状元并盛。", en: "The literary heart of Wu; printing, poetry and first places flourish together." }, province: "jiangsu" },
        { id: "songjiang", name: { zh: "松江府", en: "Songjiang" }, fee: 3, style: { zh: "经义", en: "Classics" }, lore: { zh: "棉布与科举并盛，士子多务实。", en: "Cotton and examination success alike; scholars here are practical." }, province: "jiangsu" },
        { id: "changzhou", name: { zh: "常州府", en: "Changzhou" }, fee: 3, style: { zh: "经义", en: "Classics" }, lore: { zh: "今文经学与骈文之乡，经义尤精。", en: "Home of the modern-text school and parallel prose; classics especially fine." }, province: "jiangsu" },
        { id: "zhenjiang", name: { zh: "镇江府", en: "Zhenjiang" }, fee: 2, style: { zh: "策论", en: "Policy" }, lore: { zh: "大江要津，南北舟车在此交汇。", en: "A crossing of the great river where north–south traffic meets." }, province: "jiangsu" },
        { id: "yangzhou", name: { zh: "扬州府", en: "Yangzhou" }, fee: 3, style: { zh: "诗赋", en: "Poetry" }, lore: { zh: "盐商辐辏，园林与诗会甲于东南。", en: "Salt merchants gather; gardens and poetry circles lead the southeast." }, province: "jiangsu" },
        { id: "anqing", name: { zh: "安庆府", en: "Anqing" }, fee: 5, style: { zh: "经义", en: "Classics" }, lore: { zh: "皖江重镇，桐城文章名动天下。", en: "A key town on the Anhui river; Tongcheng prose is famed throughout the realm." }, province: "anhui" },
        { id: "huizhou", name: { zh: "徽州府", en: "Huizhou" }, fee: 6, style: { zh: "经义", en: "Classics" }, lore: { zh: "朱子故里，宗族兴学，来路最远、文风最笃。", en: "Home of Zhu Xi; lineage schools, the longest road and the firmest learning." }, province: "anhui" }
      ]
    },
    {
      id: "ming-wanli",
      name: { zh: "明万历 · 全国平均", en: "Wanli Ming · national average" },
      short: { zh: "明万历", en: "Wanli Ming" },
      era: { zh: "明 · 万历年间（1573–1620）", en: "Ming · Wanli reign (1573–1620)" },
      meta: { zh: "制度基准 · 全国平均", en: "Institutional baseline · national averages" },
      badge: { zh: "科考/乡试/会试有据 · 童试无统计 · 殿试只排名", en: "Qualifying, provincial and metropolitan documented · entry unknown · palace ranks only" },
      refRate: 0.035,
      refLabel: { zh: "约 3.1%–3.95%（万历属隆庆至明末 3.1% 段；3.95% 为成化至嘉靖三十七年）", en: "c. 3.1%–3.95% (Wanli falls in the 3.1% Longqing–end-of-Ming band; 3.95% is Chenghua–1558)" },
      refNote: {
        zh: "郭培贵 2006：明代乡试实际平均 3.95%（成化至嘉靖三十七年）与 3.1%（隆庆至明末）——两段时段平均，非万历某一科；1,000 点示意取 35，区间约 31–40。科考约 10%、会试约 8.6% 亦为时段平均；三道有据比例连乘约 0.027%–0.034%，仅作数量级示意，不含童试、各关不独立，不是个人概率。",
        en: "Guo Peigui 2006: actual Ming provincial averages of 3.95% (Chenghua to 1558) and 3.1% (Longqing to the end of the Ming)—two period averages, not one Wanli sitting; 35 of 1,000 is illustrative, range c. 31–40. The qualifying test (c. 10%) and metropolitan examination (c. 8.6%) are period averages too. Multiplying the three documented rates gives c. 0.027%–0.034%—an order-of-magnitude illustration only, excluding the entry test, with dependent gates; not your odds."
      },
      refSources: ["guo2006"],
      dotsPass: 35,
      dotsLabel: { zh: "1,000 人里约 35 人中举（示意取中；约 31–40）", en: "about 35 of 1,000 pass (illustrative; c. 31–40)" },
      caseLine: { zh: "乡试 3.1%–3.95% · 会试约 8.6% · 殿试只排名", en: "Provincial 3.1%–3.95% · metropolitan c. 8.6% · palace ranks only" },
      history: {
        zh: "明代是四个考区里唯一五门都有制度可讲的基准：科考约 10%（8%–11%）、乡试实际平均 3.95%（成化至嘉靖三十七年）与 3.1%（隆庆至明末）、会试约 8.6%，都是时段平均或实际平均，不是万历某一科；童试无全国统一录取率。会试分南/北/中卷（1425 南六北四；1436 六三一；1439 首行 55/35/10；1550 后稳定），与乡试解额是两套机制。殿试不黜落、只排名；状元无概率，由表现分与游戏化排名决定。",
        en: "The Ming is the one baseline where all five gates have institutional evidence: the qualifying test about 10% (8%–11%); the provincial examination averaging 3.95% (Chenghua–1558) and 3.1% (Longqing–end of Ming) in practice; the metropolitan examination about 8.6%—all period or actual averages, not one Wanli sitting. There is no national pass rate for the entry test. Metropolitan quotas (south 60 / north 40 in 1425; 6:3:1 in 1436; 55/35/10 first in 1439, strict after 1550) are a different mechanism from provincial quotas. At the palace examination no one is eliminated; the zhuangyuan is a game ranking, with no probability attached."
      },
      focal: ["nanzhili", "zhejiang", "jiangxi", "fujian", "huguang", "guangdong", "shandong", "shanxi", "henan", "shaanxi", "beizhili", "sichuan", "guangxi", "yunnan", "guizhou"],
      mapNote: {
        zh: "两京十三省（示意）。会试分南/北/中卷：1439 年首定南 55 / 北 35 / 中 10，1550 年后稳定严格；乡试解额分省，是另一套机制。",
        en: "Two capitals and thirteen provinces (schematic). Metropolitan quotas: south 55 / north 35 / central 10 from 1439, strict after 1550; provincial quotas are a separate mechanism."
      },
      intro: {
        zh: "明万历年间，两京十三省。乡试在八月，会试在次年二月，殿试在三月——殿试不黜落，只排名。乡试实际平均 3.95%（成化至嘉靖三十七年）与 3.1%（隆庆至明末）、会试约 8.6%，都是时段平均，不是某一科；连乘 0.027%–0.034% 仅作数量级示意。",
        en: "Wanli-era Ming, across two capitals and thirteen provinces. The provincial examination falls in the eighth month, the metropolitan examination in the second month of the next year, the palace examination in the third—where no one is eliminated, only ranked. Provincial averages of 3.95% (Chenghua–1558) and 3.1% (Longqing–end of Ming), and a metropolitan average of about 8.6%, are period figures, not one sitting; the c. 0.027%–0.034% product is only an order-of-magnitude illustration."
      },
      lines: { juren: 660, huishi: 730, yijia: 800, zhuangyuan: 825 },
      weather: { heat: 0.5, rain: 0.4, cool: 0.5 },
      huishiFrame: "documented-reference",
      huishiRef: {
        rate: 0.086,
        label: {
          zh: "会试：洪武至万历中平均约 8.6%（郭培贵 2006；时段平均，万历后期或更低，非单科）",
          en: "Metropolitan examination: c. 8.6% average, Hongwu to mid-Wanli (Guo Peigui 2006; a period average—possibly lower late in Wanli, not one sitting)"
        }
      },
      eventWeights: { latrine: 1.2, "neighbor-fast": 1.5, "ink-blot": 1.2 },
      huishiSet: "ming",
      dianshiSet: "ming",
      sources: ["guo2006", "dianshi-rank", "ming-quota", "libu-zhi-gao", "wu2016"],
      exams: [
        { session: 1, potiId: "ming-s1", tabooId: "taboo-r1" },
        { session: 2, potiId: "ming-s2", tabooId: "taboo-r2" },
        { session: 3, potiId: "ming-s3", tabooId: "taboo-r3" }
      ],
      provinces: [
        { id: "nanzhili", name: { zh: "南直隶 · 应天", en: "Southern Zhili · Yingtian" }, fee: 3, style: { zh: "经义", en: "Classics" }, roll: { zh: "南卷", en: "South quota" }, lore: { zh: "应天乡试所在，文风甲于天下；会试属南卷。", en: "Seat of the Yingtian provincial examination and the realm’s strongest letters; South quota at the metropolitan stage." }, province: "nanzhili" },
        { id: "zhejiang", name: { zh: "浙江 · 杭州", en: "Zhejiang · Hangzhou" }, fee: 4, style: { zh: "经义", en: "Classics" }, roll: { zh: "南卷", en: "South quota" }, lore: { zh: "文风盛，解额亦厚；会试属南卷。", en: "Strong letters and a large quota; South quota at the metropolitan stage." }, province: "zhejiang" },
        { id: "jiangxi", name: { zh: "江西 · 南昌", en: "Jiangxi · Nanchang" }, fee: 4, style: { zh: "经义", en: "Classics" }, roll: { zh: "南卷", en: "South quota" }, lore: { zh: "江右文风，讲学与制义并盛；会试属南卷。", en: "Jiangxi letters: academies and examination essays alike; South quota at the metropolitan stage." }, province: "jiangxi" },
        { id: "fujian", name: { zh: "福建 · 福州", en: "Fujian · Fuzhou" }, fee: 5, style: { zh: "经义", en: "Classics" }, roll: { zh: "南卷", en: "South quota" }, lore: { zh: "海隅邹鲁，科第甚盛；会试属南卷。", en: "A seaside home of learning with many degree-holders; South quota at the metropolitan stage." }, province: "fujian" },
        { id: "huguang", name: { zh: "湖广 · 武昌", en: "Huguang · Wuchang" }, fee: 4, style: { zh: "策论", en: "Policy" }, roll: { zh: "南卷", en: "South quota" }, lore: { zh: "楚地辽阔，士子兼习经义与时务；会试属南卷。", en: "Vast Chu country; scholars study classics and current affairs; South quota at the metropolitan stage." }, province: "huguang" },
        { id: "guangdong", name: { zh: "广东 · 广州", en: "Guangdong · Guangzhou" }, fee: 6, style: { zh: "策论", en: "Policy" }, roll: { zh: "南卷", en: "South quota" }, lore: { zh: "岭南通海，来路遥远；会试属南卷。", en: "South of the passes, open to the sea; a long road in; South quota at the metropolitan stage." }, province: "guangdong" },
        { id: "shandong", name: { zh: "山东 · 济南", en: "Shandong · Jinan" }, fee: 4, style: { zh: "经义", en: "Classics" }, roll: { zh: "北卷", en: "North quota" }, lore: { zh: "孔孟故里，经义醇正；会试属北卷。", en: "Homeland of Confucius and Mencius; sound classics; North quota at the metropolitan stage." }, province: "shandong" },
        { id: "shanxi", name: { zh: "山西 · 太原", en: "Shanxi · Taiyuan" }, fee: 4, style: { zh: "经义", en: "Classics" }, roll: { zh: "北卷", en: "North quota" }, lore: { zh: "表里山河，商旅与科第并行；会试属北卷。", en: "Mountains within and rivers without; trade and degrees together; North quota at the metropolitan stage." }, province: "shanxi" },
        { id: "henan", name: { zh: "河南 · 开封", en: "Henan · Kaifeng" }, fee: 4, style: { zh: "经义", en: "Classics" }, roll: { zh: "北卷", en: "North quota" }, lore: { zh: "中州旧都，士子守先儒之教；会试属北卷。", en: "The old central plain; scholars keep the teaching of the early masters; North quota at the metropolitan stage." }, province: "henan" },
        { id: "shaanxi", name: { zh: "陕西 · 西安", en: "Shaanxi · Xi’an" }, fee: 5, style: { zh: "策论", en: "Policy" }, roll: { zh: "北卷", en: "North quota" }, lore: { zh: "关中文物之邦，边事时入策问；会试属北卷。", en: "The old heartland of the passes; frontier affairs enter policy questions; North quota at the metropolitan stage." }, province: "shaanxi" },
        { id: "beizhili", name: { zh: "北直隶 · 顺天", en: "Northern Zhili · Shuntian" }, fee: 4, style: { zh: "经义", en: "Classics" }, roll: { zh: "北卷", en: "North quota" }, lore: { zh: "京师所在，顺天乡试最重；会试属北卷。", en: "Seat of the capital and its weightiest provincial sitting; North quota at the metropolitan stage." }, province: "beizhili" },
        { id: "sichuan", name: { zh: "四川 · 成都", en: "Sichuan · Chengdu" }, fee: 6, style: { zh: "策论", en: "Policy" }, roll: { zh: "中卷", en: "Central quota" }, lore: { zh: "天府之国，蜀道艰险；会试属中卷。", en: "The land of abundance behind hard roads; Central quota at the metropolitan stage." }, province: "sichuan" },
        { id: "guangxi", name: { zh: "广西 · 桂林", en: "Guangxi · Guilin" }, fee: 6, style: { zh: "经义", en: "Classics" }, roll: { zh: "中卷", en: "Central quota" }, lore: { zh: "岭南西陲，靖江王藩所在；会试属中卷。", en: "The western edge of the south, seat of the Jingjiang princely house; Central quota at the metropolitan stage." }, province: "guangxi" },
        { id: "yunnan", name: { zh: "云南 · 云南府", en: "Yunnan · Yunnanfu" }, fee: 6, style: { zh: "策论", en: "Policy" }, roll: { zh: "中卷", en: "Central quota" }, lore: { zh: "西南极边，驿路迢递；会试属中卷。", en: "The far southwest, a long post road away; Central quota at the metropolitan stage." }, province: "yunnan" },
        { id: "guizhou", name: { zh: "贵州 · 贵阳", en: "Guizhou · Guiyang" }, fee: 6, style: { zh: "经义", en: "Classics" }, roll: { zh: "中卷", en: "Central quota" }, lore: { zh: "建省未久，学额渐增；会试属中卷。", en: "A young province with growing school quotas; Central quota at the metropolitan stage." }, province: "guizhou" }
      ]
    }
  ],
  families: [
    {
      id: "commoner",
      name: { zh: "平民 / 寒素", en: "Commoner household" },
      desc: { zh: "父祖无功名", en: "No degree or office in the previous three generations" },
      facets: { zh: "银两 少 · 书籍 少 · 退路 少（示意）", en: "resources low · books low · fallbacks low (illustrative)" },
      perk: { zh: "无道具 · 师友提示 0 · 起始银两 6", en: "No items; no family hints; 6 taels to start" },
      retreat: {
        zh: "落第之后，多半归乡教书、耕读，或再等三年。",
        en: "After failure: teaching in the village, farming and reading—or waiting three years to sit again."
      },
      start: { silver: 6, body: 76, mind: 76, hints: 0, oilPaper: 0, spareCandle: 0 },
      note: {
        zh: "平均而言，书籍、良师、门路与退路都更少——这些不会被计入录取率，却决定你能否走到考场。家世只改变你带进考场的资源，不改变中举线与已刊录取率。",
        en: "On average, fewer books, teachers, connections and fallbacks—none of it counted in a pass rate, all of it shaping whether you reach the hall. Family changes the resources you carry in; it changes neither the pass line nor published rates."
      }
    },
    {
      id: "gentry",
      name: { zh: "士绅 / 书香", en: "Gentry / lettered household" },
      desc: { zh: "父祖有功名，或为塾师、生员", en: "A degree in the family, or a teacher or licentiate among father or grandfather" },
      facets: { zh: "银两 中 · 书籍 有 · 退路 中（示意）", en: "resources mid · books some · fallbacks mid (illustrative)" },
      perk: { zh: "油纸 ×1 · 师友提示 1 · 起始银两 11", en: "1 oiled paper; 1 family hint; 11 taels to start" },
      retreat: {
        zh: "落第之后，可做塾师、幕友，或再考。",
        en: "After failure: a village school, a secretary’s post—or another attempt."
      },
      start: { silver: 11, body: 78, mind: 78, hints: 1, oilPaper: 1, spareCandle: 0 },
      note: {
        zh: "平均而言，家中更可能有经书、师友与应试经验——这些不进录取率，却影响你走多远。家世只改变资源，不改变中举线与已刊录取率。",
        en: "On average, more classics, teachers and exam experience at home—not in any pass rate, yet shaping how far you go. Family changes resources only, never the pass line or published rates."
      }
    },
    {
      id: "official",
      name: { zh: "官宦", en: "Official household" },
      desc: { zh: "父祖任官", en: "Father or grandfather held office" },
      facets: { zh: "银两 多 · 信息 多 · 退路 多（示意）", en: "resources high · information high · fallbacks high (illustrative)" },
      perk: { zh: "油纸 ×1 · 备烛 ×1 · 师友提示 2 · 起始银两 18", en: "1 oiled paper; 1 spare candle; 2 family hints; 18 taels to start" },
      retreat: {
        zh: "落第之后，门路较多：入幕、捐监、再考，或由家族另作安排。",
        en: "After failure: more doors—a staff post, purchase of a student status, another attempt, or a family arrangement."
      },
      start: { silver: 18, body: 80, mind: 82, hints: 2, oilPaper: 1, spareCandle: 1 },
      note: {
        zh: "平均而言，更早接触经典与考场规则，也更有退路——这些不进录取率，却影响你如何面对落榜。家世只改变资源，不改变中举线与已刊录取率；本作不会让“官宦”直接中举，也不会让“平民”注定落榜。",
        en: "On average, earlier access to the classics and exam protocol, and more fallbacks—not in any pass rate, yet shaping how you face failure. Family changes resources only: an official household does not pass for you, and a commoner household is not fated to fail."
      }
    }
  ],
  gates: {
    intro: {
      zh: "入场之前，还有两道门：童试与科考。真实童试考四书文与试帖诗，且史料没有留下全国统一的录取率；本作把童试压缩为“对句”这一游戏化入门关，把科考压缩为“破题＋格式校对”。两关都按游戏化判定呈现：科考仅明代有约 10% 的参照（郭培贵 2006），清代无可靠统计。本作不展开认保、互结、冒籍等细节，史实见来源页。",
      en: "Before the provincial hall stand two gates: the entry examination and the qualifying test. The historical entry tests examined four-book essays and regulated verse, and no national pass rate survives for them; this game compresses the entry gate into a couplet round and the qualifying test into an opening plus a format check. Both are game checks: only the Ming qualifying test has a figure (about 10%, Guo Peigui 2006); for the Qing there is no reliable statistic. Sponsorship guarantees, mutual bonds and fraudulent registration (maoji) are not played out here; see Sources for the history."
    },
    duiju: [
      {
        id: "duiju-1",
        profiles: ["*"],
        stem: { zh: "一灯如豆听秋雨", en: "One lamp like a bean, listening to autumn rain" },
        note: {
          zh: "拟联（游戏化，非古人原句）。对句看词性、结构、意境：数量对数量，动宾对动宾，名词对名词；上下联还要一意相承。请选出对得最工稳的一句下联。",
          en: "A composed couplet (game convention, not an old line). Match word class, structure and mood: number to number, verb–object to verb–object, noun to noun—and let the two lines belong to one scene. Pick the best-matched second line."
        },
        options: [
          {
            id: "a",
            text: { zh: "半窗明月照孤眠", en: "Half a window of bright moon on a lonely sleeper" },
            grade: "good",
            comment: {
              zh: "宽对：半窗对一灯、明月对如豆、照对听大体可对，意境也相称；惟“如豆”是比喻，“明月”是实景，稍欠工稳。",
              en: "Acceptable: half a window pairs with one lamp, the bright moon with the bean of flame, “lights” with “listens,” and the mood fits; but a simile is matched by a plain object, so it is not quite tight."
            }
          },
          {
            id: "b",
            text: { zh: "双鬓添霜数更筹", en: "Two temples frosted, counting the night watches" },
            grade: "excellent",
            comment: {
              zh: "工对：一灯对双鬓（数量+名词）、如豆对添霜（动宾）、听对数（动词）、秋雨对更筹（名词）；上联写景，下联写人，同是秋夜不眠。",
              en: "Excellent: one lamp pairs with two temples (number + noun), “like a bean” with “adding frost” (verb + object), “listen” with “count” (verbs), autumn rain with night watches (nouns). The first line sets the scene, the second the sleepless listener—one autumn night."
            }
          },
          {
            id: "c",
            text: { zh: "三更鼓角催人老", en: "At the third watch, drums and horns hurry a man to age" },
            grade: "bad",
            comment: {
              zh: "失对：“如豆”是比喻，“鼓角”是并列名词，对不上；“听秋雨”是动宾，“催人老”是兼语，结构不齐；“鼓角”也与号舍秋夜相隔。",
              en: "Failed: “like a bean” is a simile while “drums and horns” is a pair of nouns; “listening to autumn rain” is verb–object while “hurrying a man to age” is causative; the martial scene sits apart from a cell at night."
            }
          },
          {
            id: "d",
            text: { zh: "满纸云烟写旧愁", en: "A whole page of mist and cloud writing old sorrow" },
            grade: "bad",
            comment: {
              zh: "失对：“满纸”对“一灯”尚可，但“云烟”对“如豆”虚实不称，“写”对“听”也失工；且“旧愁”太露，收不住上联的静。",
              en: "Failed: “a whole page” can just pair with “one lamp,” but “mist and cloud” does not answer “like a bean,” “write” does not pair with “listen,” and “old sorrow” says too much for the quiet first line."
            }
          }
        ],
        explain: {
          zh: "对句没有唯一标准答案；这里选的是词性、结构、意境都更相称的一句。",
          en: "A couplet has no single answer; here we choose the line that best matches word class, structure and mood."
        },
        source: "njiemuseum-shihua",
        label: "game-convention",
        labelParts: ["game-convention"],
        labelNote: {
          zh: "拟联、选项与判定为游戏化；真实童试考四书文与试帖诗，且无全国统一录取率。",
          en: "The couplet and its grading are game conventions; the historical entry tests examined four-book essays and regulated verse and have no national pass rate."
        },
        basis: {
          kind: "game",
          refs: ["guo2006"],
          note: {
            zh: "拟联（非古人原句）；童试无全国统一录取率（郭培贵 2006 只给生员规模）。",
            en: "A composed couplet, not an old line; no national pass rate survives for the entry tests (Guo Peigui 2006 gives only the size of the shengyuan body)."
          }
        }
      },
      {
        id: "duiju-2",
        profiles: ["*"],
        stem: { zh: "笔下有春秋", en: "Under the brush, spring and autumn—history and years" },
        note: {
          zh: "拟联（游戏化）。五言短联，注意“春秋”既是史，也是岁月；“笔下”对“胸中”“灯前”一类方位，最见读书人的内外。",
          en: "A composed five-character couplet (game convention). “Spring and autumn” means both history and passing years; “under the brush” asks for a matching place-word such as “in the breast” or “before the lamp.”"
        },
        options: [
          {
            id: "a",
            text: { zh: "胸中藏丘壑", en: "In the breast, hidden hills and valleys" },
            grade: "excellent",
            comment: {
              zh: "工对：笔下对胸中（方位）、有对藏（动词）、春秋对丘壑（并列名词）；“春秋”的史笔与“丘壑”的胸襟相映，含蓄而有骨。",
              en: "Excellent: “under the brush” pairs with “in the breast,” “have” with “hide,” “spring and autumn” with “hills and valleys.” History in the brush answers depth in the breast—reserved and firm."
            }
          },
          {
            id: "b",
            text: { zh: "灯前读文章", en: "Before the lamp, reading essays" },
            grade: "good",
            comment: {
              zh: "宽对：结构大体可对，惟“有”是存现、“读”是动作，词性不协；“春秋”的双关落到“文章”上，也实了些。",
              en: "Acceptable: the structure broadly pairs, but “have” is stative and “read” is an action; and the pun in “spring and autumn” is flattened to “essays.”"
            }
          },
          {
            id: "c",
            text: { zh: "纸上写青云", en: "On paper, writing blue clouds of high office" },
            grade: "bad",
            comment: {
              zh: "失对：“笔下”与“纸上”意思重复，犯了“合掌”；“有”对“写”不工，“春秋”对“青云”也一实一虚，且“青云”太露功名之念。",
              en: "Failed: “under the brush” and “on paper” say the same thing—a parallel couplet’s taboo; “have” does not pair with “write,” “spring and autumn” with “blue clouds,” and the ambition is too bare."
            }
          },
          {
            id: "d",
            text: { zh: "耳边闻鼓角", en: "At the ear, hearing drums and horns" },
            grade: "bad",
            comment: {
              zh: "失对：“笔下”是书写之境，“耳边”是听觉之境，结构虽近而意隔；“有”与“闻”不协，“春秋”与“鼓角”一史一兵，凑不成一联。",
              en: "Failed: the brush and the ear belong to different scenes; “have” and “hear” do not pair, and history and war-horns will not make one couplet."
            }
          }
        ],
        explain: {
          zh: "“笔下”是方位，“春秋”是并列名词；找对结构，再看意境是否相承。",
          en: "“Under the brush” is a place-word and “spring and autumn” a pair of nouns: match the structure first, then ask whether the scene holds together."
        },
        source: "njiemuseum-shihua",
        label: "game-convention",
        labelParts: ["game-convention"],
        labelNote: {
          zh: "拟联与判定为游戏化；不冒充古人原句。",
          en: "Composed couplet and grading are game conventions, not a quotation."
        },
        basis: {
          kind: "game",
          refs: ["guo2006"],
          note: {
            zh: "拟联；对句关为游戏化入门，不是历史童试题。",
            en: "A composed couplet; the couplet gate is a game opening, not a historical entry-test question."
          }
        }
      },
      {
        id: "duiju-3",
        profiles: ["*"],
        stem: { zh: "风摇烛影人难稳", en: "Wind shakes the candle’s shadow; a man cannot sit still" },
        note: {
          zh: "拟联（游戏化）。上联写号舍夜风、烛影与不安；下联宜接同一夜的境，动静相衬，收尾结构要相称。",
          en: "A composed couplet (game convention). The first line gives wind, candle-shadow and unease in a cell; the second should stay in the same night, set motion against stillness, and close with a matching structure."
        },
        options: [
          {
            id: "a",
            text: { zh: "月照纸窗梦正长", en: "Moon on the paper window; dreams run long" },
            grade: "good",
            comment: {
              zh: "宽对：风摇对月照、烛影对纸窗、人难稳对梦正长，结构工整；惟上联风雨飘摇，下联月明梦稳，一扰一安，意境稍隔。",
              en: "Acceptable: the positions pair neatly, but wind and candle give way to moon and long dreams—unease answered by calm, which sits a little apart."
            }
          },
          {
            id: "b",
            text: { zh: "雨落号檐到天明", en: "Rain on the cell eaves until dawn" },
            grade: "bad",
            comment: {
              zh: "失对：“到天明”是动宾，“人难稳”是主谓，收尾结构不齐；“号檐”对“烛影”也一外一内，且“到天明”把上联的“难稳”拖成了熬时间。",
              en: "Failed: “until dawn” is verb–object while “cannot sit still” is subject–predicate; eaves and candle-shadow sit outside and inside; and “until dawn” turns unease into mere waiting."
            }
          },
          {
            id: "c",
            text: { zh: "雨打瓦沟夜未央", en: "Rain beats the tile gutter; the night is not yet half done" },
            grade: "excellent",
            comment: {
              zh: "工对：风摇对雨打（主谓）、烛影对瓦沟（名词）、人难稳对夜未央（主谓）；同是秋夜号舍，风声雨声相续，“未央”接住“难稳”的漫长。",
              en: "Excellent: “wind shakes” pairs with “rain beats,” “candle-shadow” with “tile gutter,” “a man cannot sit still” with “the night is not half done.” Same cell, same night; wind answers rain, and “not yet half done” carries the long unease."
            }
          },
          {
            id: "d",
            text: { zh: "更催客枕夜如何", en: "The watch-drum hurries the traveller’s pillow—how goes the night?" },
            grade: "bad",
            comment: {
              zh: "失对：“更催客枕”尚可，“夜如何”是问句，“人难稳”是陈述，收尾一虚一实对不上；且与上联同写不眠，没有推进。",
              en: "Failed: “the watch-drum hurries the pillow” can pass, but “how goes the night?” is a question against a statement, and both lines merely say “sleepless” without moving forward."
            }
          }
        ],
        explain: {
          zh: "下联不但要对上词性，还要接住上联的“境”：风与雨、烛影与瓦沟，才在同一间号舍里。",
          en: "The second line must match both word class and scene: wind with rain, candle-shadow with the tile gutter—all in the same cell."
        },
        source: "njiemuseum-shihua",
        label: "game-convention",
        labelParts: ["game-convention"],
        labelNote: {
          zh: "拟联与判定为游戏化；“瓦沟”“号檐”“更筹”取号舍夜雨意象，非古人成句。",
          en: "Composed couplet and grading are game conventions; roof tiles, eaves and night watches draw on the cell-at-night imagery, not on an old line."
        },
        basis: {
          kind: "game",
          refs: ["njiemuseum-shihua"],
          note: {
            zh: "号舍夜雨、更鼓、烛影意象见缪莲仙诗与通制叙述；联句与判定为游戏化。",
            en: "Night rain, watch-drums and candle-shadow come from Miao Lianxian’s poems and general descriptions; the couplet and grading are game conventions."
          }
        }
      }
    ],
    kekao: {
      id: "kekao",
      profiles: ["*"],
      session: 0,
      kind: "poti",
      prompt: { zh: "君子喻于义，小人喻于利。", en: "The gentleman understands what is right; the small man understands what is profitable." },
      note: {
        zh: "题出《论语·里仁》。“喻”字是题眼：宜从“义/利”对举处落笔，点破而不直露。破题用两句话点破题义，忌复述题面、忌空泛说教。本题为拟题（非某科原题），等第与朱批为游戏化。",
        en: "From the Analects (Li Ren). The pivot is 喻, “to understand”: open from the pairing of right and profit, hinting rather than spelling out. A breaking-open uses two sentences to seize the theme—do not repeat the prompt or preach. This is a composed prompt (not a historical examination question); grades and comments are game conventions."
      },
      blocks: [
        { id: "a", text: { zh: "君子所喻，惟义而已", en: "What the gentleman understands is rightness alone" }, tier: "best" },
        { id: "b", text: { zh: "义利之辨，即君子小人之分", en: "The test of right and profit divides the gentleman from the small man" }, tier: "ok" },
        { id: "c", text: { zh: "圣人以义利分君子小人", en: "The Sage divides the gentleman from the small man by right and profit" }, tier: "best" },
        { id: "d", text: { zh: "君子小人之别，在其所好", en: "The gentleman and the small man differ in what they like" }, tier: "bad", why: { zh: "泛泛而论“所好”，漏掉“义/利”与“喻”字。", en: "It speaks vaguely of “what they like,” losing both right/profit and the pivot 喻." } },
        { id: "e", text: { zh: "人皆趋利，圣人特为君子讳", en: "All men seek profit; the Sage merely excuses the gentleman" }, tier: "bad", why: { zh: "曲解题旨，与圣人语气相悖。", en: "It twists the sense and contradicts the Sage’s tone." } },
        { id: "f", text: { zh: "喻义则君子，喻利则小人", en: "Understand rightness and you are a gentleman; understand profit and you are a small man" }, tier: "ok" }
      ],
      feedback: {
        upper: { zh: "破得含蓄：以“喻”字为眼，从“义/利”对举处点破，不直解题面。上等。", en: "A subtle opening: it takes 喻 as the pivot and opens from the pairing of right and profit without spelling out the prompt. Upper grade." },
        middle: { zh: "意思不错，但偏于直解或复述题面，余味稍薄。中等。", en: "The sense is right, but it states or repeats the prompt too plainly; little aftertaste. Middle grade." },
        lower: { zh: "离题或曲解：或落了“喻”字，或把义利对举说反、说成空泛说教。下等。", en: "Off the theme or twisted: the pivot is lost, the pairing reversed, or the line turns into empty preaching. Lower grade." }
      },
      evidence: {
        kind: "mixed",
        refs: ["fhac-bagu", "cexam"],
        note: {
          zh: "破题用两句话点破题义、八股八部分见一史馆《八股文》与《中国考试》研究；题面出《论语·里仁》；句块、等第与朱批为游戏化。科考仅明有约 10% 参照，清代无可靠统计。",
          en: "The two-sentence opening and the eight-part structure follow the First Historical Archives’ account of eight-legged essays and research in China Examinations; the prompt is from the Analects (Li Ren). Blocks, grades and comments are game conventions. Only the Ming qualifying test has a reference figure (c. 10%); no reliable Qing statistic exists."
        }
      },
      sources: ["fhac-bagu", "cexam", "guo2006"],
      label: "game-convention",
      labelParts: ["documented", "game-convention"],
      labelNote: { zh: "破题体例有据；拟题、句块、等第与朱批为游戏化。", en: "The opening convention is documented; the composed prompt, blocks, grades and comments are game conventions." },
      source: "fhac-bagu"
    }
  },

  actions: {
    /* engine E.actionMeta unions actions.day + actions.night + actions.home for copy lookup,
       while visible ids per turn come from E.ACTION_GROUPS. `home` is therefore a lookup union
       of every night action; night/nightCell/nightHome are the semantic groups. */
    day: [
      { id: "write", name: { zh: "写卷", en: "Write the paper" }, desc: { zh: "伏案行文，把这一场写下去", en: "Bend to the desk and write this session." } },
      { id: "think", name: { zh: "构思", en: "Study & plan" }, desc: { zh: "理清题旨与章法，攒一点腹稿", en: "Work out the theme and structure; store an idea." } },
      { id: "rest", name: { zh: "歇息", en: "Rest" }, desc: { zh: "靠墙闭目，养一养力气", en: "Lean on the wall and close your eyes." } },
      { id: "eat", name: { zh: "饮食", en: "Eat" }, desc: { zh: "用银两换一顿热饭；银子不够，只能嚼冷食", en: "Silver buys a hot meal; with none, cold rations." } },
      { id: "doctor", name: { zh: "求医", en: "Call a doctor" }, desc: { zh: "抓一副药：病中清病，无病养身；银两不足只能硬扛", en: "Medicine clears sickness or restores strength; with too little silver you must endure." } },
      { id: "social", name: { zh: "社交", en: "Sound out the hall" }, desc: { zh: "与邻号、号军低声攀谈，换一条消息（号舍本禁交谈；游戏化，可能被巡场喝止）", en: "Trade low words with neighbours and guards for a message (talking was forbidden; a game convention—risk of a patrol reprimand)." } }
    ],
    night: [
      { id: "sleep", name: { zh: "安睡", en: "Sleep" }, desc: { zh: "和衣卧在木板上，养回体力与心神", en: "Lie down on the boards and recover body and mind." } },
      { id: "write", name: { zh: "熬夜写卷", en: "Burn the candle" }, desc: { zh: "借烛光再写一段；损耗比白天更大", en: "Write on by candlelight; it costs more than daylight." } },
      { id: "quiet", name: { zh: "静坐", en: "Sit quietly" }, desc: { zh: "听雨、听更鼓，把心收回来，想一点文章", en: "Listen to the rain and the drum; settle the mind and turn over a passage." } }
    ],
    nightCell: [
      { id: "sleep", name: { zh: "安睡", en: "Sleep" }, desc: { zh: "题还没发，先把木板拼成床，睡到发题", en: "No prompt yet; piece the boards into a bed and sleep until the paper comes." } },
      { id: "quiet", name: { zh: "静坐", en: "Sit quietly" }, desc: { zh: "听更鼓、数雨声，把心定在号舍里", en: "Count the watch-drums and the rain; settle yourself in the cell." } },
      { id: "read", name: { zh: "温书", en: "Review the classics" }, desc: { zh: "题未发，只能默诵旧文；耗体力，也攒腹稿", en: "No prompt yet: recite what you know; it costs strength and stores an idea." } }
    ],
    nightHome: [
      { id: "sleep", name: { zh: "安睡", en: "Sleep" }, desc: { zh: "回到寓所，睡一场安稳觉", en: "Back at the lodging, sleep a sound night." } },
      { id: "quiet", name: { zh: "静坐", en: "Sit quietly" }, desc: { zh: "闭目养神，把三天的尘土抖落", en: "Close your eyes and let three days of dust fall away." } },
      { id: "letter", name: { zh: "家书", en: "Write home" }, desc: { zh: "展纸研墨，给家里写几行字；纸短情长，也费心神", en: "Paper and ink: a few lines home; short words, long feeling, and a cost to the mind." } },
      { id: "read", name: { zh: "温书", en: "Review the classics" }, desc: { zh: "翻一翻经义，为下一场备一点底气", en: "Turn over the classics and store some ground for the next session." } }
    ],
    home: [
      { id: "sleep", name: { zh: "安睡", en: "Sleep" }, desc: { zh: "和衣卧下，养回体力与心神", en: "Lie down and recover body and mind." } },
      { id: "quiet", name: { zh: "静坐", en: "Sit quietly" }, desc: { zh: "听雨、听更鼓，把心收回来，想一点文章", en: "Listen to the rain and the drum; settle the mind and turn over a passage." } },
      { id: "read", name: { zh: "温书", en: "Review the classics" }, desc: { zh: "题未发或场已交，只能默诵旧文、翻一翻经义", en: "Before the prompt or after the session, recite what you know." } },
      { id: "write", name: { zh: "熬夜写卷", en: "Burn the candle" }, desc: { zh: "借烛光再写一段；损耗比白天更大", en: "Write on by candlelight; it costs more than daylight." } },
      { id: "letter", name: { zh: "家书", en: "Write home" }, desc: { zh: "展纸研墨，给家里写几行字；纸短情长，也费心神", en: "Paper and ink: a few lines home; short words, long feeling, and a cost to the mind." } }
    ]
  },
  events: [
    /* ---------------- 固定事件 8：D1D 搜检 / D2N 雨漏 / D5D 巡场 / D5N 夜凉 / D8N 护烛+中秋 / D9D 催卷 / D9N 弥封 ---------------- */
    {
      id: "entrance-search",
      briefRef: "E06",
      name: { zh: "入场搜检", en: "The search at the gate" },
      slot: "D1D",
      slots: ["FIXED"],
      profiles: ["*"],
      weight: 1,
      tone: "neutral",
      kind: "fixed",
      trigger: {
        zh: "天还没亮透，贡院头门已经排起长队。官役两行排立，两人搜一人：解襟、解袜，饽饽被切开，蜡台倒转过来看底，笔管对着光一照。轮到你走上前。",
        en: "Before full light, a long queue already stands at the hall’s first gate. Runners line both sides, two to a candidate: coats opened, socks turned out, buns cut in half, candlesticks held upside down, brush stems held to the light. Your turn comes."
      },
      options: [
        {
          id: "open",
          label: { zh: "解开衣襟，任他们搜", en: "Open your coat and let them search" },
          show: { zh: "体力 −2 · 心神 −2", en: "Body −2 · Mind −2" },
          effects: { body: -2, mind: -2 },
          result: {
            zh: "衣襟敞开，凉气一激。官役翻过考篮，挥手放行；你抱着卷袋走进号巷，晨雾还没散。",
            en: "Your coat falls open and cold air bites. A runner turns over your basket and waves you through; you carry your paper bag into the cell lane, the morning mist still hanging."
          }
        },
        {
          id: "smile",
          label: { zh: "陪笑说两句好话", en: "Smile and say a few good words" },
          show: { zh: "体力 −1 · 心神 −3", en: "Body −1 · Mind −3" },
          effects: { body: -1, mind: -3 },
          result: {
            zh: "你陪着笑，说一路辛苦。官役脸色缓了些，手却没停；话说到最后，你自己也觉得别扭。",
            en: "You smile and talk of the long road. The runner’s face softens, but his hands do not stop; by the end the words taste awkward in your mouth."
          }
        },
        {
          id: "argue",
          label: { zh: "与差役分辩两句", en: "Argue a little with the runner" },
          show: { zh: "心神 −5", en: "Mind −5" },
          effects: { mind: -5 },
          result: {
            zh: "话没说完，就被一句“规矩如此”堵了回去。后头的人催你，你的耳根发热。",
            en: "You get half a sentence out before “those are the rules” silences you. The queue behind presses forward; your ears burn."
          }
        }
      ],
      sources: ["chinanews-soujian", "chinanews-zuobi", "njiemuseum-shihua"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: {
        zh: "搜检细目（开襟解袜、饽饽切开、蜡台通底、笔管镂空等）有据；选项与数值为游戏化；本作不提供任何夹带方法或藏法。",
        en: "The search details (coats opened, socks turned out, buns cut open, candlesticks reversed, brush stems pierced) are documented; options and numbers are game conventions. No smuggling method is shown."
      },
      basis: {
        kind: "mixed",
        refs: ["chinanews-soujian", "chinanews-zuobi", "njiemuseum-shihua"],
        note: { zh: "搜检制度有据；具体选项与数值游戏化；不展示夹带方法。", en: "The search is documented; options and numbers are game conventions; no smuggling method is shown." }
      }
    },
    {
      id: "rain-leak",
      briefRef: "E11",
      name: { zh: "瓦漏夜雨", en: "Rain through the roof tiles" },
      slot: "D2N",
      slots: ["FIXED"],
      profiles: ["*"],
      weight: 1,
      tone: "negative",
      kind: "emergency",
      variant: "rain",
      trigger: {
        zh: "夜雨从瓦缝里滴下来，三处落点先后渗水。卷子摊在案上，一滴就够洇开一片；把卷挪开，或用油纸挡住。",
        en: "Night rain drips through the tiles at three spots in turn. The paper lies open on the desk—one drop could bloom across it. Move the paper clear, or catch the drops with oiled paper."
      },
      options: [],
      sources: ["lin-zexu-rinwu", "njiemuseum-shihua"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: {
        zh: "缪莲仙诗“瓦漏还需盖网油”“若逢久雨泥相伴”为据；道光二年八月十六雨在出场日；此处夜雨为合理推演，三滴落点、护卷与油纸为游戏化机制。",
        en: "Miao Lianxian’s poems record leaking roofs and oiled cloth; the 1822 rain fell on the exit day. A night leak here is a reasonable extrapolation, and the three drops, moving the paper and oiled paper are game mechanics."
      },
      basis: {
        kind: "mixed",
        refs: ["lin-zexu-rinwu", "njiemuseum-shihua"],
        note: { zh: "号舍漏雨有诗证/日记依据；机制与数值为游戏化。", en: "Leaking cells are recorded in poetry and diaries; the mechanic and numbers are game conventions." }
      }
    },
    {
      id: "patrol-sit",
      briefRef: "E17/E23",
      name: { zh: "巡场端坐", en: "The patrol passes" },
      slot: "D5D",
      slots: ["FIXED"],
      profiles: ["*"],
      weight: 1,
      tone: "negative",
      kind: "emergency",
      variant: "patrol",
      trigger: {
        zh: "巡绰官与号军沿号巷走来，脚步声在第二场号巷里格外清楚。号舍里不许交头接耳、不许离号，也不许走中间甬道；巡场经过时，你停了笔，端坐等他们过去。",
        en: "The patrol officer and cell guards walk down the lane; footsteps sound loud in the second session. Whispering, leaving your cell and walking the central passage are forbidden; as the patrol passes, you stop writing and sit upright until they move on."
      },
      options: [],
      sources: ["njiemuseum-shihua", "lin-zexu-rinwu"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: {
        zh: "封门查号、不得交谈、不得离号、不得走中间甬道，见林则徐规约；“巡场经过时停笔端坐”是本作另设的游戏化动作，非史料所载通制（规约只禁交谈/离号/走甬道等）；巡场节奏与计分为游戏化；林则徐只作监试背景，不虚构对话。",
        en: "Sealed cells, checks, and the bans on talking, leaving the cell and walking the central passage follow Lin Zexu’s rules. “Stop writing and sit upright as the patrol passes” is a game action invented here, not a recorded general rule (the rules forbid talking, leaving the cell and walking the passage). Patrol rhythm and scoring are game conventions. Lin appears only as the documented monitor, never in invented dialogue."
      },
      basis: {
        kind: "mixed",
        refs: ["njiemuseum-shihua", "lin-zexu-rinwu"],
        note: { zh: "巡场/查号为有据制度；机制与数值为游戏化。", en: "Patrols and cell checks are documented; the mechanic and numbers are game conventions." }
      }
    },
    {
      id: "cold-night",
      briefRef: "E19",
      name: { zh: "夜凉风寒", en: "A cold night" },
      slot: "D5N",
      slots: ["FIXED"],
      profiles: ["*"],
      weight: 1,
      tone: "negative",
      kind: "fixed",
      trigger: {
        zh: "下午起风，入夜凉甚。油布门帘被吹得贴在墙上，寒气从号底往上钻；邻号已经咳了几声。第二场还剩最后一段要收。",
        en: "Wind rises in the afternoon and the night turns cold. Your oiled-cloth curtain is pressed against the wall and chill climbs up from the floor; a neighbour has already coughed twice. One last stretch of the second session remains."
      },
      options: [
        {
          id: "wrap",
          label: { zh: "裹紧油布与衣裳", en: "Wrap up in oiled cloth and coat" },
          show: { zh: "体力 −1 · 免病", en: "Body −1 · No sickness" },
          effects: { body: -1, sick: 0 },
          result: {
            zh: "你把油布掖紧，和衣靠墙。冷是冷，到底没病倒。",
            en: "You tuck the oiled cloth tight and lean against the wall fully dressed. Cold—but you do not fall ill."
          }
        },
        {
          id: "stove",
          label: { zh: "生小炉、讨一碗热水", en: "Light the small stove and beg hot water" },
          show: { zh: "银两 −1 · 体力 +2 · 心神 +1 · 免病", en: "Silver −1 · Body +2 · Mind +1 · No sickness" },
          requires: { silver: 1 },
          effects: { silver: -1, body: 2, mind: 1, sick: 0 },
          result: {
            zh: "炭火一红，热水下肚。邻号探头看了一眼，你把炉子往门帘后挪了挪。",
            en: "The charcoal reddens and hot water warms you through. A neighbour peeks over; you slide the stove behind the curtain."
          }
        },
        {
          id: "endure",
          label: { zh: "硬撑", en: "Tough it out" },
          show: { zh: "生病 2 天 · 体力 −2", en: "Sick for 2 days · Body −2" },
          effects: { sick: 2, body: -2 },
          result: {
            zh: "你缩着腿睡到天亮，喉咙发紧。这病，怕是要跟着你两天。",
            en: "You sleep curled up until dawn and wake with a tight throat. This will follow you for two days."
          }
        }
      ],
      sources: ["lin-zexu-rinwu", "njiemuseum-shihua"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: {
        zh: "道光二年“下午风起，夜甚凉”“阴，凉甚”（十二日/十三日）为据；其他 profile 的夜凉为合理推演；小炉、油布为号舍通制；生病与数值为游戏化。",
        en: "1822: “wind rose in the afternoon; the night was very cold” (12th–13th). Cold nights in other profiles are reasonable extrapolation; small stoves and oiled cloth are general cell practice; sickness and numbers are game conventions."
      },
      basis: {
        kind: "mixed",
        refs: ["lin-zexu-rinwu", "njiemuseum-shihua"],
        note: { zh: "夜凉有据（道光二年）；求医/生病机制与数值为游戏化。", en: "The cold night is documented for 1822; sickness mechanics and numbers are game conventions." }
      }
    },
    {
      id: "mid-autumn",
      briefRef: "E20",
      name: { zh: "号舍中秋", en: "Mid-autumn in the cell" },
      slot: "D8N",
      slots: ["FIXED"],
      profiles: ["*"],
      weight: 1,
      tone: "neutral",
      kind: "fixed",
      autoEffects: { body: 3, mind: 4 },
      trigger: {
        zh: "八月十五。散题纸时，每人加给月饼四枚；号巷上空有月，远处更鼓比平日慢。第三场策问五道才起了头。",
        en: "The fifteenth of the eighth month. With the question paper each candidate is given four mooncakes; above the lane hangs the moon, and the watch-drum seems slower than usual. Five policy questions have only just begun."
      },
      options: [
        {
          id: "share",
          label: { zh: "分一枚月饼给邻号", en: "Pass one mooncake to your neighbour" },
          show: { zh: "心神 +4 · 消息 +1", en: "Mind +4 · Message +1" },
          effects: { mind: 4, messages: 1 },
          result: {
            zh: "你从板缝递过去一枚月饼，那边轻轻敲了两下板壁。谁也没说话——号舍里不许交谈。",
            en: "You pass a mooncake through the gap in the boards; two soft knocks answer from the other side. Neither of you speaks—talking is forbidden in the cells."
          }
        },
        {
          id: "write",
          label: { zh: "就着月光再写一段", en: "Write one more stretch by moonlight" },
          show: { zh: "下次写卷进度 +2 · 体力 −2", en: "Next writing progress +2 · Body −2" },
          effects: { nextWriteProgress: 2, body: -2 },
          result: {
            zh: "月色落在纸上，字比灯下清冷。你趁着手顺，把策问的起论写下去。",
            en: "Moonlight falls on the page, colder than lamplight. While the hand is steady you carry the policy answer into its opening argument."
          }
        },
        {
          id: "sleep",
          label: { zh: "收好月饼，早些睡", en: "Put the cakes away and sleep early" },
          show: { zh: "体力 +5 · 心神 +2", en: "Body +5 · Mind +2" },
          effects: { body: 5, mind: 2 },
          result: {
            zh: "你把剩下三枚月饼包好压在枕下，吹灯。月亮还在号巷上方，你已合上眼。",
            en: "You wrap the other three cakes under your pillow and blow out the candle. The moon still hangs over the lane; you are already asleep."
          }
        }
      ],
      sources: ["lin-zexu-rinwu", "njiemuseum-shihua"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: {
        zh: "道光二年八月十五“士子每人加给月饼四枚”、第三场策问五道为据；自动回复与选项数值为游戏化（其他 profile 为游戏化沿用）。",
        en: "1822: “to each candidate four mooncakes were added,” and five policy questions in the third session. The automatic recovery and option numbers are game conventions, carried over to other profiles as a game convention."
      },
      basis: {
        kind: "mixed",
        refs: ["lin-zexu-rinwu", "njiemuseum-shihua"],
        note: { zh: "月饼与第三场策问有据（道光二年）；回复/选项数值游戏化。", en: "Mooncakes and the third-session policy questions are documented for 1822; recovery and option numbers are game conventions." }
      }
    },
    {
      id: "candle-wind",
      briefRef: "E12",
      name: { zh: "风灭护烛", en: "Wind at the candle" },
      slot: "D8N",
      slots: ["FIXED"],
      profiles: ["*"],
      weight: 1,
      tone: "negative",
      kind: "emergency",
      variant: "candle",
      trigger: {
        zh: "夜风灌进号舍，烛焰接连三次伏倒。火苗一灭，这一夜的字就得摸黑；有备烛的，还能再点。",
        en: "Night wind pours into the cell and the candle flame bends low three times. If it goes out, the night’s writing is done in the dark—unless you have a spare candle."
      },
      options: [],
      sources: ["njiemuseum-shihua", "sinica-cell", "wenhui-kaoju"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: {
        zh: "缪莲仙“偶遇狂风烛易流”、自备灯烛与灯龛为据；乾隆二十三年后以出题第二日未时（约下午一至三时）为限，夜烛可用于夜写，但不得逾次日未时之限；实际各科有伸缩（道光二年林则徐记首场三鼓、二场二鼓、三场戌刻彻场）；三阵风、护烛与备烛机制为游戏化。",
        en: "Miao Lianxian’s “a sudden gale and the candle gutters,” self-supplied lamps and the wall niche are documented. After 1758 the deadline was the wei hour (early afternoon) of the day after the questions were issued: night candles could still light a night of writing, but nothing could run past the next afternoon. In practice sittings stretched—Lin Zexu records the first session cleared at the third watch, the second at the second, the third at the xu hour (1822). The three gusts, shielding and spare-candle mechanics are game conventions."
      },
      basis: {
        kind: "mixed",
        refs: ["njiemuseum-shihua", "sinica-cell", "wenhui-kaoju"],
        note: { zh: "号舍烛火/夜写有据；机制与数值为游戏化。", en: "Candles and night writing in cells are documented; the mechanic and numbers are game conventions." }
      }
    },
    {
      id: "paper-call",
      briefRef: "新（据未时交卷）",
      name: { zh: "催卷", en: "The call to hand in" },
      slot: "D9D",
      slots: ["FIXED"],
      profiles: ["*"],
      weight: 1,
      tone: "neutral",
      kind: "fixed",
      trigger: {
        zh: "日头偏西，收卷将始。受卷官已在至公堂前设案，号巷里陆续有人起身；你的第三场还差一段收尾。",
        en: "The sun leans west; the call to hand in is at hand. Receiving officers have set their tables before the hall and candidates are rising one by one. One last stretch of your third session remains."
      },
      options: [
        {
          id: "check",
          label: { zh: "收笔检查，把卷面理干净", en: "Stop and check the page" },
          show: { zh: "卷面整洁 +2 · 心神 +2", en: "Neatness +2 · Mind +2" },
          effects: { neat: 2, mind: 2 },
          result: {
            zh: "你逐行看过去，把一处墨点轻轻压干，补上漏字。卷子不漂亮，但干净。",
            en: "You read line by line, blot a spot dry and fill a missing character. The page is not beautiful, but it is clean."
          }
        },
        {
          id: "rush",
          label: { zh: "再抢写一段", en: "Squeeze in one more stretch" },
          show: { zh: "卷面 +3 · 体力 −4 · 心神 −3", en: "Paper +3 · Body −4 · Mind −3" },
          effects: { paper: 3, body: -4, mind: -3 },
          result: {
            zh: "笔走得更急，字也更大些。你抢在收卷前把这一段续完，腕子发酸，心跳得厉害。",
            en: "The brush flies; the characters grow larger. You finish the stretch before the call, wrist aching, heart hammering."
          }
        },
        {
          id: "calm",
          label: { zh: "静心待收", en: "Sit still and wait for the call" },
          show: { zh: "心神 +4 · 体力 +1", en: "Mind +4 · Body +1" },
          effects: { mind: 4, body: 1 },
          result: {
            zh: "你放下笔，把卷子按页理齐，等受卷官过来。写到这里，剩下的交给誊录与考官。",
            en: "You set down the brush and square the pages for the receiving officer. What is written is written; the rest belongs to the copyists and the examiners."
          }
        }
      ],
      sources: ["xuzeng-kechang", "beida-time", "lin-zexu-rinwu"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: {
        zh: "乾隆二十三年（1758）后未时（约下午一至三时）交卷、受卷流程为据；实际各科有伸缩（道光二年林则徐记首场三鼓、二场二鼓、三场戌刻彻场）；江南 1738 仍可行烛至夜（本作将其差异压缩为史料卡与氛围，D9 交卷时序统一按游戏化处理），故事件只写“收卷将始”，时限随 profile；选项与数值为游戏化。",
        en: "After 1758 papers were due by the wei hour (early afternoon); receiving procedure is documented. In 1738 Jiangnan candidates could still write by candle into the night, so the event says only “the call to hand in is near”; the deadline follows the profile. Options and numbers are game conventions."
      },
      basis: {
        kind: "mixed",
        refs: ["xuzeng-kechang", "beida-time", "lin-zexu-rinwu"],
        note: { zh: "未时交卷（约下午一至三时；乾隆二十三年后）与受卷有据；江南 1738 仍给烛；选项与数值游戏化。", en: "The wei-hour deadline (early afternoon; after 1758) and receiving are documented; Jiangnan in 1738 still had candles; options and numbers are game conventions." }
      }
    },
    {
      id: "seal-copy",
      briefRef: "新（E26 前置）",
      name: { zh: "交卷弥封", en: "Sealing and copying" },
      slot: "D9N",
      slots: ["FIXED"],
      profiles: ["*"],
      weight: 1,
      tone: "neutral",
      kind: "auto",
      trigger: {
        zh: "卷子被收走：姓名被糊封，书吏用朱笔照录成朱卷；对读生核对，五色笔各司其职。考官读到的，是朱卷——不是你的字，也不是你的九天。",
        en: "Your paper is taken: the name is sealed, and a clerk recopies it in red ink. Collators check it; the five colours of brush each have their office. What examiners read is the vermilion copy—not your hand, not your nine days."
      },
      options: [],
      sources: ["shang-yanliu", "zhujuan", "njiemuseum-shihua"],
      label: "documented",
      labelParts: ["documented"],
      labelNote: {
        zh: "乡试弥封、誊录、对读有据；殿试只弥封、不誊录。此处为流程概述，不伪造任何朱卷或档案。",
        en: "Sealing, fair copying and collation in the provincial examination are documented; the palace examination sealed names but did not recopy papers. This is a summary of procedure, not a fabricated archive."
      },
      basis: {
        kind: "documented",
        refs: ["shang-yanliu", "zhujuan", "njiemuseum-shihua"],
        note: { zh: "乡试弥封、誊录有据；考官读朱卷而非原卷。", en: "Provincial examinations sealed names and recopied papers; examiners read the vermilion copy, not the original." }
      }
    },

    /* ---------------- 随机事件池 13：D1N / D3D / D4N / D6D / D7N ---------------- */
    {
      id: "heat",
      briefRef: "E08",
      name: { zh: "秋老虎", en: "Tiger heat" },
      slots: ["D1N", "D3D", "D6D"],
      profiles: ["*"],
      weight: 1,
      tone: "negative",
      kind: "random",
      trigger: {
        zh: "暑气不肯退。号舍朝南，日头一过午就晒进来，油布门帘闷得像个蒸笼；纸上落了一滴汗，墨迹微微晕开。",
        en: "The heat will not let go. The cell faces south and the afternoon sun pours in; behind the oiled curtain it is like a steamer. A bead of sweat falls on the page and the ink blurs a little."
      },
      options: [
        {
          id: "loose",
          label: { zh: "宽衣静坐，少动少写", en: "Loosen your clothes and sit still" },
          show: { zh: "体力 −2 · 心神 −1", en: "Body −2 · Mind −1" },
          effects: { body: -2, mind: -1 },
          result: {
            zh: "你把外衫解开，靠着墙慢慢呼吸。热还是热，心倒静了一点。",
            en: "You open your outer robe and breathe slowly against the wall. Still hot—but the mind settles a little."
          }
        },
        {
          id: "water",
          label: { zh: "省着水喝，慢慢抿", en: "Ration the water, sip slowly" },
          show: { zh: "体力 −1", en: "Body −1" },
          effects: { body: -1 },
          result: {
            zh: "水囊里还剩小半。你含一口，慢慢咽下去，喉咙的干缓了些。",
            en: "Half a skin of water remains. You hold a mouthful, swallow slowly, and the dryness eases."
          }
        },
        {
          id: "push",
          label: { zh: "硬撑快写", en: "Push through and write fast" },
          show: { zh: "体力 −5 · 下次写卷进度 +1", en: "Body −5 · Next writing progress +1" },
          effects: { body: -5, nextWriteProgress: 1 },
          result: {
            zh: "你咬着牙写下去，汗顺着鬓角滴在卷角。字是续上了，人像从水里捞出来。",
            en: "You grit your teeth and write on, sweat running from your temples onto the paper’s corner. The lines continue; you feel hauled out of water."
          }
        }
      ],
      sources: ["lin-zexu-rinwu", "njiemuseum-shihua"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: {
        zh: "道光二年初七/初八“晴，甚热”与江南“秋老虎”为据；其他 profile 的天气为合理推演；选项与数值为游戏化。",
        en: "1822: “clear, very hot” on the 7th–8th, and the Jiangnan “tiger heat,” are documented; weather in other profiles is reasonable extrapolation; options and numbers are game conventions."
      },
      basis: {
        kind: "mixed",
        refs: ["lin-zexu-rinwu", "njiemuseum-shihua"],
        note: { zh: "暑热有据（道光二年/江南）；选项与数值游戏化。", en: "Heat is documented for 1822 and Jiangnan; options and numbers are game conventions." }
      }
    },
    {
      id: "bad-cell",
      briefRef: "E07",
      name: { zh: "臭号与号舍位置", en: "A cell by the latrine" },
      slots: ["D1N", "D4N"],
      profiles: ["*"],
      weight: 1,
      tone: "negative",
      kind: "random",
      trigger: {
        zh: "抽到的号舍靠近号巷尽头，风一停，气味便从墙根漫上来。邻号把油布门帘掖得更紧；你还有一卷书没理完。",
        en: "Your cell is near the end of the lane. When the wind drops, a smell seeps up from the base of the wall. A neighbour tucks his curtain tighter; you still have a scroll to sort out."
      },
      options: [
        {
          id: "block",
          label: { zh: "垫高木板，用艾草隔一隔味", en: "Raise the boards and burn a little mugwort" },
          show: { zh: "银两 −1 · 体力 −1", en: "Silver −1 · Body −1" },
          requires: { silver: 1 },
          effects: { silver: -1, body: -1 },
          result: {
            zh: "你花一两银子托号军买了把艾草，又把木板垫高一层。烟气和药味混在一起，总算压住些。",
            en: "For a tael a guard brings mugwort, and you raise the boards a notch. Smoke and herb mixed hold the smell down—mostly."
          }
        },
        {
          id: "endure",
          label: { zh: "忍着，把心放在题上", en: "Endure it and keep your mind on the paper" },
          show: { zh: "体力 −2 · 心神 −4", en: "Body −2 · Mind −4" },
          effects: { body: -2, mind: -4 },
          result: {
            zh: "你把油布帘角塞严，闭着眼默题。可那股气味像一根线，总把思路拽回来。",
            en: "You tuck the curtain corners tight and close your eyes to recite. But the smell is a thread that keeps tugging your thoughts back."
          }
        },
        {
          id: "ask",
          label: { zh: "去求号官换一间", en: "Ask the guard to move you" },
          show: { zh: "心神 −3", en: "Mind −3" },
          effects: { mind: -3 },
          result: {
            zh: "号官头也不抬：“号已定，换不得。”你回到原处，心里更堵了一层。",
            en: "The guard does not look up: “Cells are fixed. No changes.” You return to your place with something heavier in your chest."
          }
        }
      ],
      sources: ["njiemuseum-shihua", "chinawriter-jiutian"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: {
        zh: "号巷尽头的粪桶/粪号、缪莲仙“臭气先从号底收”为据；分号与选项数值为游戏化；克制处理，不作猎奇。",
        en: "Latrine buckets at the lane’s end and Miao Lianxian’s “the stench rises first from the base of the cell” are documented; cell assignment and numbers are game conventions. Handled with restraint."
      },
      basis: {
        kind: "mixed",
        refs: ["njiemuseum-shihua", "chinawriter-jiutian"],
        note: { zh: "臭号/号巷粪桶有据；分号与数值游戏化；不猎奇。", en: "Latrine cells are documented; assignment and numbers are game conventions; no sensationalism." }
      }
    },
    {
      id: "first-night",
      briefRef: "新",
      name: { zh: "初夜更鼓", en: "The first night’s watch-drum" },
      slots: ["D1N", "D4N", "D7N"],
      profiles: ["*"],
      weight: 1,
      tone: "neutral",
      kind: "random",
      trigger: {
        zh: "号舍没有门，油布帘外是号巷的灯；更鼓从远处一下一下传来，邻号的鼻息、翻身的木板声，都听得清清楚楚。题，还没发。",
        en: "The cell has no door; beyond the oiled curtain glows the lane lamp. The watch-drum comes from far off, stroke by stroke, and you can hear a neighbour breathing, a board creaking as he turns. The prompt has not yet come."
      },
      options: [
        {
          id: "count",
          label: { zh: "数更到天明", en: "Count the watches till dawn" },
          show: { zh: "体力 −3 · 心神 −3", en: "Body −3 · Mind −3" },
          effects: { body: -3, mind: -3 },
          result: {
            zh: "一更、二更、三更……你数着数着，天就亮了。脑子发木，人像没睡过。",
            en: "First watch, second, third… you count until the sky lightens. Your head is stuffed with wool; you feel as if you never slept."
          }
        },
        {
          id: "listen",
          label: { zh: "静听雨声，慢慢默题", en: "Listen to the rain and turn over the prompt" },
          show: { zh: "心神 −1 · 构思 +1", en: "Mind −1 · Idea +1" },
          effects: { mind: -1, ideas: 1 },
          result: {
            zh: "不知什么时候下起雨。你听着瓦上的水声，把可能出的题在心里过了一遍。",
            en: "At some point it begins to rain. Listening to water on the tiles, you run through the questions that might come."
          }
        },
        {
          id: "sleep",
          label: { zh: "蒙头早睡", en: "Pull the cover over your head and sleep" },
          show: { zh: "体力 +3 · 心神 +1", en: "Body +3 · Mind +1" },
          effects: { body: 3, mind: 1 },
          result: {
            zh: "你把油布帘压好，和衣躺下。木板硬，倒比想象中容易睡着。",
            en: "You weight the curtain, lie down fully dressed. The boards are hard; sleep comes easier than you expected."
          }
        }
      ],
      sources: ["njiemuseum-shihua", "bjdclib-pusongling"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: {
        zh: "更鼓、初夜失眠（缪莲仙“夜深假寐数更筹”）与蒲松龄“七似”为据；选项与数值为游戏化。",
        en: "The watch-drum and first-night sleeplessness (Miao’s “feigning sleep, counting the watches”) and Pu Songling’s “seven likenesses” are documented; options and numbers are game conventions."
      },
      basis: {
        kind: "mixed",
        refs: ["njiemuseum-shihua", "bjdclib-pusongling"],
        note: { zh: "更鼓与初夜有诗证/记述；选项与数值游戏化。", en: "Watch-drums and first-night nerves are recorded; options and numbers are game conventions." }
      }
    },
    {
      id: "mosquito",
      briefRef: "E13",
      name: { zh: "蚊虫艾把", en: "Mosquitoes" },
      slots: ["D1N", "D4N", "D7N"],
      profiles: ["*"],
      weight: 1,
      tone: "negative",
      kind: "random",
      trigger: {
        zh: "湿热未消，号巷里的蚊虫成团。耳边嗡嗡声不断，手背、脚踝先后起了红点；案上还有半页没誊完的草稿。",
        en: "The damp heat lingers and mosquitoes gather in the lane. The buzzing goes on and on; red welts rise on your hands and ankles. Half a page of draft still waits on the desk."
      },
      options: [
        {
          id: "moxa",
          label: { zh: "熏一把艾草", en: "Burn a bundle of mugwort" },
          show: { zh: "银两 −1 · 心神 +1", en: "Silver −1 · Mind +1" },
          requires: { silver: 1 },
          effects: { silver: -1, mind: 1 },
          result: {
            zh: "你花一两银子托号军买来艾草，烟一起，蚊声退了些；烟气也呛得人清醒。",
            en: "For a tael a guard brings mugwort. Smoke rises, the buzzing thins, and the smoke itself clears your head."
          }
        },
        {
          id: "slap",
          label: { zh: "起身拍打", en: "Sit up and swat" },
          show: { zh: "体力 −2 · 心神 −2", en: "Body −2 · Mind −2" },
          effects: { body: -2, mind: -2 },
          result: {
            zh: "你追着蚊子拍了几下，掌心红了一片，蚊子没少几只，睡意倒拍没了。",
            en: "You swat a few times; your palm turns red, the mosquitoes are barely fewer, and your sleepiness is gone."
          }
        },
        {
          id: "endure",
          label: { zh: "忍着，把袖口扎紧", en: "Endure it and tie your cuffs" },
          show: { zh: "体力 −3 · 心神 −3", en: "Body −3 · Mind −3" },
          effects: { body: -3, mind: -3 },
          result: {
            zh: "你把裤脚袖口扎紧，由着它们叮。痒意一阵阵上来，注意力散成一片。",
            en: "You tie your cuffs and trouser legs and let them bite. The itching comes in waves and scatters your attention."
          }
        }
      ],
      sources: ["njiemuseum-shihua"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: {
        zh: "缪莲仙“浓熏艾把辟蜓蚰”、江南贡院史话“蚊虫张狂肆虐”为据；熏艾/拍打/忍与数值为游戏化。",
        en: "Miao Lianxian’s “burn mugwort to keep off the insects” and the Nanjing hall’s account of mosquitoes are documented; the choices and numbers are game conventions."
      },
      basis: {
        kind: "mixed",
        refs: ["njiemuseum-shihua"],
        note: { zh: "蚊虫与艾把有诗证/馆藏叙述；选项与数值游戏化。", en: "Mosquitoes and mugwort are recorded in poetry and museum accounts; options and numbers are game conventions." }
      }
    },
    {
      id: "letter-home",
      briefRef: "E22",
      name: { zh: "家书与送考", en: "A letter from home" },
      slots: ["D1N", "D4N", "D7N"],
      profiles: ["*"],
      weight: 1,
      tone: "neutral",
      kind: "random",
      trigger: {
        zh: "入场前，母亲把一封信塞进你的行囊，说等心乱的时候再看。此刻油布帘外无人，信纸在烛下泛着旧色。",
        en: "Before you entered, your mother slipped a letter into your pack and said to read it when your mind would not settle. Now the lane beyond the curtain is quiet, and the paper looks old in the candlelight."
      },
      options: [
        {
          id: "read",
          label: { zh: "展信重读", en: "Open and read it again" },
          show: { zh: "心神 +5 · 体力 −1", en: "Mind +5 · Body −1" },
          effects: { mind: 5, body: -1 },
          result: {
            zh: "信上是家常话：米价、旧疾、邻家孩子的婚事。最后一行说“莫挂心”。你把信折好，胸口松了些。",
            en: "The letter is all household matters: rice prices, an old ailment, a neighbour’s wedding. The last line reads, “Do not worry about us.” You fold it away and your chest loosens."
          }
        },
        {
          id: "keep",
          label: { zh: "收好不读，把心收回题上", en: "Put it away unread and return to the paper" },
          show: { zh: "心神 −2 · 下次写卷进度 +1", en: "Mind −2 · Next writing progress +1" },
          effects: { mind: -2, nextWriteProgress: 1 },
          result: {
            zh: "你把信压回行囊底层，翻到草稿。字在眼前，家却总在字缝里。",
            en: "You push the letter to the bottom of your pack and turn to the draft. The characters are before you; home keeps slipping between them."
          }
        },
        {
          id: "reply",
          label: { zh: "就着烛光回几行字", en: "Write a few lines back by candlelight" },
          show: { zh: "体力 −2 · 心神 +6 · 构思 +1", en: "Body −2 · Mind +6 · Idea +1" },
          effects: { body: -2, mind: 6, ideas: 1 },
          result: {
            zh: "你写下“一切安好，勿念”。写完才想起信是托不出去的——入场后不得通家书。你把纸折好，贴身收着。",
            en: "You write, “All is well; do not worry.” Only then do you remember the letter cannot be sent: no correspondence is allowed after entry. You fold the page and keep it against your skin."
          }
        }
      ],
      sources: ["zhujuan", "lin-zexu-rinwu"],
      label: "estimate",
      labelParts: ["estimate", "game-convention"],
      labelNote: {
        zh: "入场后不得通家书为通制推演（林则徐规约禁递送、传递；具体条例待核）；家书、送考与家中女性的劳动、期望为合理推演（朱卷中她们只以“某氏”出现）；选项与数值为游戏化。",
        en: "No correspondence after entry is a general-practice inference (Lin Zexu’s rules forbid passing notes and messages; exact statutes pending); letters, farewells and the labour and hopes of the women at home are reasonable extrapolation (in the vermilion registers they appear only as “a certain lady”). Options and numbers are game conventions."
      },
      basis: {
        kind: "estimate",
        refs: ["zhujuan", "lin-zexu-rinwu"],
        note: { zh: "家书/送考为推演；女性在朱卷中只以“某氏”出现；数值游戏化。", en: "Letters and farewells are extrapolated; women appear in the vermilion registers only as “a certain lady”; numbers are game conventions." }
      }
    },
    {
      id: "latrine",
      briefRef: "E16",
      name: { zh: "出恭与粪号", en: "The latrine token" },
      slots: ["D3D", "D6D", "D7N"],
      profiles: ["*"],
      weight: 1,
      tone: "negative",
      kind: "random",
      trigger: {
        zh: "肚子一阵阵发紧。号巷尽头是粪号，出入要请号军带领、领牌；可这一来一回，卷上的思路就断了。",
        en: "Your stomach tightens in waves. The latrine cell stands at the end of the lane, and going means asking a guard and taking a token; but the round trip will break the thread of your essay."
      },
      options: [
        {
          id: "token",
          label: { zh: "领牌请号军带路", en: "Take the token and ask a guard to lead you" },
          show: { zh: "体力 −1 · 心神 −2", en: "Body −1 · Mind −2" },
          effects: { body: -1, mind: -2 },
          result: {
            zh: "号军收了牌，带你去巷尾又带你回来。气味冲得人发晕，好在身子松快了。",
            en: "The guard takes the token, walks you to the lane’s end and back. The smell makes your head swim, but your body is easier."
          }
        },
        {
          id: "hold",
          label: { zh: "忍着，先把这段写完", en: "Hold it and finish this stretch first" },
          show: { zh: "体力 −3 · 心神 −4", en: "Body −3 · Mind −4" },
          effects: { body: -3, mind: -4 },
          result: {
            zh: "你夹着腿把一段写完，额上全是汗。等终于起身，已经过了小半个时辰。",
            en: "You finish the stretch clenched and sweating. By the time you rise, nearly half an hour has gone."
          }
        },
        {
          id: "less",
          label: { zh: "少喝水，省得跑动", en: "Drink less so you need not go" },
          show: { zh: "心神 −2 · 下次写卷稳定 −5", en: "Mind −2 · Next writing stability −5" },
          effects: { mind: -2, nextWriteStability: -5 },
          result: {
            zh: "你把水囊推到一边，只抿了一小口。人绷得紧，落笔也发飘。",
            en: "You push the water skin aside and take one small sip. You stay wound tight, and the brush floats as you write."
          }
        }
      ],
      sources: ["chinawriter-jiutian", "cctv-jiangnan", "njiemuseum-shihua"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: {
        zh: "号巷粪桶、出恭牌（一面“入静”一面“出恭”）为据；入号后不得更出，出恭须领牌由号军带领（各贡院细节待核，林则徐规约 5/7 禁借端出号）；选项与数值为游戏化；克制处理，不作猎奇。",
        en: "Latrine buckets and the “quiet / leave” token are documented; once in the cell a candidate could not leave, and answering a call of nature required a token and a guard (details varied by hall; Lin Zexu’s rules 5 and 7 forbid leaving on any pretext). Options and numbers are game conventions. Handled with restraint."
      },
      basis: {
        kind: "mixed",
        refs: ["chinawriter-jiutian", "cctv-jiangnan", "njiemuseum-shihua"],
        note: { zh: "出恭牌/粪号为有据制度；选项与数值游戏化；不猎奇。", en: "The token and latrine cell are documented; options and numbers are game conventions; no sensationalism." }
      }
    },
    {
      id: "water-short",
      briefRef: "E09",
      name: { zh: "午后缺水", en: "Water runs short" },
      slots: ["D3D", "D6D"],
      profiles: ["*"],
      weight: 1,
      tone: "negative",
      kind: "random",
      trigger: {
        zh: "午后水缸见了底。天热，喝的水比预想快，号巷里有人喊水夫，声音从一头传到另一头；你的水囊只剩底儿。",
        en: "By afternoon the water jar is empty. The heat has drunk more than you planned; voices call for the water-carrier from one end of the lane to the other. Your water skin holds only the dregs."
      },
      options: [
        {
          id: "save",
          label: { zh: "省着喝，润润喉咙就好", en: "Ration it—just wet your throat" },
          show: { zh: "体力 −2", en: "Body −2" },
          effects: { body: -2 },
          result: {
            zh: "你只抿两口，把水囊收好。口干舌燥，人却还撑得住。",
            en: "You take two sips and put the skin away. Dry-mouthed, but still standing."
          }
        },
        {
          id: "urge",
          label: { zh: "跟着催水夫", en: "Join the call for the water-carrier" },
          show: { zh: "心神 −2 · 体力 −1", en: "Mind −2 · Body −1" },
          effects: { mind: -2, body: -1 },
          result: {
            zh: "你站在巷口喊了两声，水夫远远应着“就来”。等水真的送到，已经是三鼓。",
            en: "You call from the lane mouth; the carrier answers “coming” from far off. The water arrives at the third watch."
          }
        },
        {
          id: "buy",
          label: { zh: "花一两银子向邻巷买水", en: "Buy water from the next lane for a tael" },
          show: { zh: "银两 −1 · 免口干", en: "Silver −1 · Thirst spared" },
          requires: { silver: 1 },
          effects: { silver: -1 },
          result: {
            zh: "邻巷号舍还有半壶水，你拿一两银子换来一碗。水不凉，喝下去却像甘露。",
            en: "A cell in the next lane still has half a jug; a tael buys you a bowl. It is not cool, but it tastes like sweet rain."
          }
        }
      ],
      sources: ["lin-zexu-rinwu"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: {
        zh: "道光二年“午后缺水，亟催水夫挑送……至三鼓，水方运足”为据；其他 profile 的缺水为合理推演；游戏化移至出场日；选项与数值为游戏化。",
        en: "1822: “in the afternoon water ran short; the water-carriers were urged on… by the third watch the water was at last carried in full.” Shortages in other profiles are reasonable extrapolation; moved to the exit day as a game convention; options and numbers are game conventions."
      },
      basis: {
        kind: "mixed",
        refs: ["lin-zexu-rinwu"],
        note: { zh: "午后缺水有据（道光二年）；选项与数值游戏化。", en: "Afternoon water shortage is documented for 1822; options and numbers are game conventions." }
      }
    },
    {
      id: "food-fire",
      briefRef: "E10",
      name: { zh: "干粮小炉", en: "Dry rations and a small stove" },
      slots: ["D3D", "D6D", "D7N"],
      profiles: ["*"],
      weight: 1,
      tone: "neutral",
      kind: "random",
      trigger: {
        zh: "饭时到了。供给所送来干、稀两饭；号巷里有人生起小炉，粥香、茶香混着炭烟味。你的干粮袋里还剩两块饽饽。",
        en: "Mealtime. The supply office sends dry and thin rice; in the lane someone has lit a small stove, and the smell of porridge and tea mixes with charcoal smoke. Two buns remain in your ration bag."
      },
      options: [
        {
          id: "dry",
          label: { zh: "啃自备干粮", en: "Eat your own dry rations" },
          show: { zh: "体力 +4 · 心神 −1", en: "Body +4 · Mind −1" },
          effects: { body: 4, mind: -1 },
          result: {
            zh: "饽饽放了两天，有点干硬。你就着凉水咽下去，肚子总算有了底。",
            en: "Two days old, the buns are hard and dry. You wash them down with cold water and your stomach has something to work on."
          }
        },
        {
          id: "stove",
          label: { zh: "生小炉煮粥、煎茶", en: "Light the stove for porridge and tea" },
          show: { zh: "银两 −1 · 体力 +5 · 心神 +2", en: "Silver −1 · Body +5 · Mind +2" },
          requires: { silver: 1 },
          effects: { silver: -1, body: 5, mind: 2 },
          result: {
            zh: "你花一两银子添炭，瓦罐里的粥咕嘟起来。热食下肚，人像重新点着了一截。",
            en: "For a tael you add charcoal; the porridge bubbles in the clay pot. Hot food inside you, and something in you is lit again."
          }
        },
        {
          id: "exchange",
          label: { zh: "向供给所添一份热饭", en: "Add a hot meal from the supply office" },
          show: { zh: "银两 −2 · 体力 +3 · 心神 +1", en: "Silver −2 · Body +3 · Mind +1" },
          requires: { silver: 2 },
          effects: { silver: -2, body: 3, mind: 1 },
          result: {
            zh: "你花二两银子向供给所添了一份热饭。菜色不算好，米是热的，这就够了。",
            en: "Two taels add a hot meal from the supply office. The dishes are plain; the rice is hot, and that is enough."
          }
        }
      ],
      sources: ["lin-zexu-rinwu", "njiemuseum-shihua", "wenhui-kaoju"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: {
        zh: "场中供给干稀两饭、火腿鲞鱼（道光二年），自备干粮与号舍小炉（缪莲仙诗、文汇报）为据；具体选项与数值为游戏化。",
        en: "1822: dry and thin rice, ham and dried fish from the supply office; dry rations and small stoves are recorded in Miao’s poems and the Wenhui report. Options and numbers are game conventions."
      },
      basis: {
        kind: "mixed",
        refs: ["lin-zexu-rinwu", "njiemuseum-shihua", "wenhui-kaoju"],
        note: { zh: "场中饭食、干粮与小炉有据；选项与数值游戏化。", en: "Hall meals, dry rations and small stoves are documented; options and numbers are game conventions." }
      }
    },
    {
      id: "neighbor-collapse",
      briefRef: "E15",
      name: { zh: "邻号病倒", en: "A neighbour collapses" },
      slots: ["D3D", "D6D"],
      profiles: ["*"],
      weight: 1,
      tone: "negative",
      kind: "random",
      trigger: {
        zh: "隔壁号舍传来压抑的呻吟，接着是木板响动。巡场的人低声问话，把人扶了出去；你听见自己的心跳，笔尖停在纸上。",
        en: "A stifled groan comes from the next cell, then the scrape of boards. The patrol asks something in a low voice and helps a man out. You hear your own heartbeat; your brush stops on the page."
      },
      options: [
        {
          id: "continue",
          label: { zh: "低下头继续写", en: "Lower your head and write on" },
          show: { zh: "心神 −4", en: "Mind −4" },
          effects: { mind: -4 },
          result: {
            zh: "你把笔按回纸上，耳朵却一直跟着巷里的脚步。直到脚步声远了，才发觉手心全是汗。",
            en: "You press the brush back to the page, but your ear follows the footsteps down the lane. Only when they fade do you notice your palms are soaked."
          }
        },
        {
          id: "call",
          label: { zh: "举手唤号军来", en: "Raise your hand for a guard" },
          show: { zh: "心神 −2 · 体力 −1", en: "Mind −2 · Body −1" },
          effects: { mind: -2, body: -1 },
          result: {
            zh: "你举手示意，号军快步过来，把人半扶半架地带出去。你坐回去，半天没找回原来的句子。",
            en: "You raise a hand; a guard hurries over and half-carries the man out. You sit back down and cannot find your sentence for a long while."
          }
        },
        {
          id: "peek",
          label: { zh: "隔着板缝探看、递水", en: "Peer through the boards and offer water" },
          show: { zh: "心神 −5", en: "Mind −5" },
          effects: { mind: -5 },
          result: {
            zh: "你刚探身，巡场就喝了一声“回号！”你缩回去，水碗晃出一地。那一整天，你都没敢再往那边看。",
            en: "You barely lean out before the patrol snaps, “Back to your cell!” You shrink back; water sloshes from the bowl. For the rest of the day you do not dare look that way."
          }
        }
      ],
      sources: ["lin-zexu-rinwu", "njiemuseum-shihua"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: {
        zh: "道光二年“昨日士子病者数人，于今晨扶出，幸俱无故”为据；其他 profile 为合理推演；不写病名、不猎奇；选项与数值为游戏化。",
        en: "1822: “several candidates fell ill yesterday and were helped out this morning; fortunately none came to harm.” Other profiles are reasonable extrapolation. No illness is named and nothing is sensationalised; options and numbers are game conventions."
      },
      basis: {
        kind: "mixed",
        refs: ["lin-zexu-rinwu", "njiemuseum-shihua"],
        note: { zh: "病者扶出有据（道光二年）；选项与数值游戏化；不猎奇。", en: "Candidates helped out are documented for 1822; options and numbers are game conventions; no sensationalism." }
      }
    },
    {
      id: "neighbor-fast",
      briefRef: "E14",
      name: { zh: "邻号落笔如飞", en: "The neighbour’s flying brush" },
      slots: ["D3D", "D6D"],
      profiles: ["*"],
      weight: 1,
      tone: "negative",
      kind: "random",
      trigger: {
        zh: "隔壁那位写得飞快，笔锋在纸上沙沙作响，一页接一页；偶尔还咳两声，像在跟你较劲。你才写了两行，纸上的字越看越不顺眼。",
        en: "The man next door writes fast: his brush whispers across the page, sheet after sheet, with an occasional cough, as if competing with you. You have written two lines, and every character looks worse the longer you stare."
      },
      options: [
        {
          id: "focus",
          label: { zh: "塞耳定神，只写自己的", en: "Block your ears and write your own" },
          show: { zh: "心神 −2", en: "Mind −2" },
          effects: { mind: -2 },
          result: {
            zh: "你把纸往怀里挪了挪，一个字一个字往下写。沙沙声还在，但已经隔了一层。",
            en: "You draw the paper closer and write character by character. The whispering is still there, but a layer away."
          }
        },
        {
          id: "race",
          label: { zh: "较劲抢写", en: "Race him" },
          show: { zh: "下次写卷进度 +2 · 心神 −5", en: "Next writing progress +2 · Mind −5" },
          effects: { nextWriteProgress: 2, mind: -5 },
          result: {
            zh: "你加快笔速，心里数着他翻页的次数。写是写多了，可字里全是火气。",
            en: "You speed up, counting his page turns. You do write more—but every line carries your temper."
          }
        },
        {
          id: "rest",
          label: { zh: "索性停笔歇一歇", en: "Stop and rest a while" },
          show: { zh: "体力 +2 · 心神 −2", en: "Body +2 · Mind −2" },
          effects: { body: 2, mind: -2 },
          result: {
            zh: "你搁下笔，闭眼靠了一会儿。心口那点躁松了，可看着人家的进度，又有点不是滋味。",
            en: "You put down the brush and lean back with closed eyes. The tightness in your chest eases; then you glance at his progress and a sour taste rises."
          }
        }
      ],
      sources: ["njiemuseum-shihua", "bjdclib-pusongling"],
      label: "estimate",
      labelParts: ["estimate", "game-convention"],
      labelNote: {
        zh: "缪莲仙“梦扰不宁听鼻息”、蒲松龄“七似”与林则徐规约不得交谈为据；邻号行为与选项数值为合理推演/游戏化。",
        en: "Miao’s lines on sleepless neighbours, Pu Songling’s “seven likenesses” and Lin Zexu’s rule against talking are documented; the neighbour’s behaviour and the numbers are extrapolation and game convention."
      },
      basis: {
        kind: "estimate",
        refs: ["njiemuseum-shihua", "bjdclib-pusongling"],
        note: { zh: "邻号压力为推演（有诗/规约背景）；选项与数值游戏化。", en: "Neighbour pressure is extrapolated from poetry and rules; options and numbers are game conventions." }
      }
    },
    {
      id: "neighbor-talk",
      briefRef: "E21",
      name: { zh: "同号与同乡", en: "A voice through the boards" },
      slots: ["D3D", "D4N", "D6D"],
      profiles: ["*"],
      weight: 1,
      tone: "positive",
      kind: "random",
      trigger: {
        zh: "同巷有人隔板低声问：“你是哪一府的？”号舍里本不许交谈，可这三天里，能说话的只有墙两边的人。",
        en: "A voice comes low through the boards: “Which prefecture are you from?” Talking is forbidden in the cells—but for three days the only people you can speak to are on the other side of a wall."
      },
      options: [
        {
          id: "distance",
          label: { zh: "点点头，不接话", en: "Nod and say nothing" },
          show: { zh: "心神 +2", en: "Mind +2" },
          effects: { mind: 2 },
          result: {
            zh: "你朝板缝点了点头，没有出声。那边也安静下来。守规矩的滋味不坏。",
            en: "You nod toward the gap and make no sound. The other side falls quiet too. Keeping the rule feels cleaner than you expected."
          }
        },
        {
          id: "gossip",
          label: { zh: "压低声音互通消息（有被巡场喝止的风险）", en: "Trade whispers through the boards (risk of a patrol reprimand)" },
          show: { zh: "消息 +1 · 心神 −2；约三成概率被巡场喝止（心神 −4）", en: "Message +1 · Mind −2; c. 30% chance of a patrol reprimand (Mind −4)" },
          effects: { messages: 1, mind: -2 },
          roll: { p: 0.3, effects: { mind: -4 }, result: { zh: "巡场在巷口停了一下，朝这边冷冷看了一眼。你赶紧收声，半天没找回思路。", en: "The patrol pauses at the lane mouth and looks coldly your way. You fall silent at once and lose your thread for a long while." } },
          result: {
            zh: "他告诉你某房师偏爱老成之文，又说了两桩考场旧闻。你听得入神，也提心吊胆。",
            en: "He tells you one examiner favours mature, steady prose, and adds two old tales of the hall. You listen closely—and keep one ear on the lane."
          }
        },
        {
          id: "help",
          label: { zh: "托号军递银帮同乡（有被问话的风险）", en: "Send a tael to a man from your prefecture (risk of being questioned)" },
          show: { zh: "银两 −1 · 心神 +3；约两成概率被巡场问话（心神 −3）", en: "Silver −1 · Mind +3; c. 20% chance of a patrol questioning (Mind −3)" },
          requires: { silver: 1 },
          effects: { silver: -1, mind: 3 },
          roll: { p: 0.2, effects: { mind: -3 }, result: { zh: "巡场远远问了句“递什么？”号军替你遮掩过去；你出了一身冷汗，半天没静下来。", en: "The patrol calls over, “Passing what?” The guard covers for you; you break into a cold sweat and cannot settle for a long while." } },
          result: {
            zh: "隔壁的同乡缺墨，你托号军代买，从板缝递过去一两银子。他连声道谢，你心里暖了一截。",
            en: "A man from your prefecture has run out of ink. You send a tael by a guard through the gap; his thanks come low and warm, and something in you warms too."
          }
        },
      ],
      sources: ["lin-zexu-rinwu", "njiemuseum-shihua"],
      label: "estimate",
      labelParts: ["estimate", "game-convention"],
      labelNote: {
        zh: "林则徐规约不得交谈、走甬道、乱号；同号生为合理推演；交谈为违规，游戏化压低其收益并设被巡场喝止的风险（约三成）；选项与数值为游戏化。",
        en: "Lin Zexu’s rules forbid talking, walking the passage and changing cells; fellow candidates are reasonable extrapolation. Talking was a violation: the game keeps its gain low and adds a c. 30% risk of a patrol reprimand. Options and numbers are game conventions."
      },
      basis: {
        kind: "estimate",
        refs: ["lin-zexu-rinwu", "njiemuseum-shihua"],
        note: { zh: "禁交谈/乱号有据；同号互动与数值为推演/游戏化。", en: "The ban on talking and changing cells is documented; neighbour interaction and numbers are extrapolation and game convention." }
      }
    },
    {
      id: "ink-blot",
      briefRef: "新（据污卷/挖补）",
      name: { zh: "墨污卷面", en: "A blot on the page" },
      slots: ["D3D", "D6D"],
      profiles: ["*"],
      weight: 1,
      tone: "negative",
      kind: "random",
      trigger: {
        zh: "蘸墨时手一抖，笔尖在卷面上拖出一道黑痕，恰好压住两个字。墨还未干，越擦越花；你盯着那团污迹，心也沉了一下。",
        en: "Your hand shakes as you dip the brush, and a black stroke drags across two characters. The ink is still wet; wiping only spreads it. You stare at the blot and feel your heart sink."
      },
      options: [
        {
          id: "scrape",
          label: { zh: "刮去重写", en: "Scrape it off and rewrite" },
          show: { zh: "卷面整洁 −8 · 心神 −4 · 体力 −2", en: "Neatness −8 · Mind −4 · Body −2" },
          effects: { neat: -8, mind: -4, body: -2 },
          result: {
            zh: "你用指甲与竹片一点点刮，纸面起了毛。字是重写了，那一块却再也平不了。",
            en: "You scrape with a nail and a sliver of bamboo until the paper roughens. The characters are rewritten; that patch will never lie flat again."
          }
        },
        {
          id: "trace",
          label: { zh: "顺着墨痕描改", en: "Work the blot into a character" },
          show: { zh: "卷面整洁 −5 · 下次写卷稳定 −5", en: "Neatness −5 · Next writing stability −5" },
          effects: { neat: -5, nextWriteStability: -5 },
          result: {
            zh: "你把黑痕描成一个粗重的字，远看总算连得下去。可那一页的分量，你自己知道。",
            en: "You thicken the blot into a heavy character; at a distance the line still runs. But you know what that page weighs."
          }
        },
        {
          id: "recopy",
          label: { zh: "托号军求换一张余纸（未必准许）", en: "Ask a guard for a spare sheet (it may not be granted)" },
          show: { zh: "银两 −2 · 体力 −2 · 心神 −3 · 卷面整洁 −2；约半数概率不许（再受潮/描改）", en: "Silver −2 · Body −2 · Mind −3 · Neatness −2; c. 50% chance it is refused" },
          requires: { silver: 2 },
          effects: { silver: -2, body: -2, mind: -3, neat: -2 },
          roll: { p: 0.5, effects: { neat: -5, mind: -4 }, result: { zh: "号军去了半晌，空手回来：“卷纸有数，换不得。”（林则徐规约：每人只有一卷，污损无可换给。）你只能把污处描改压住，越看越堵。", en: "The guard returns empty-handed: “Paper is counted; none to spare.” (Lin Zexu’s rules: one scroll per candidate, no replacement for a spoiled sheet.) You can only work the blot into a character, and the page looks worse each time you glance at it." } },
          result: {
            zh: "号军不知从哪寻来一张余纸，你花二两银子换来，把这一页重新誊过。手酸，心疼，但纸面终于干净了。",
            en: "A guard somehow finds a spare sheet; for two taels you recopy the page. Your hand aches and your purse smarts, but the page is clean."
          }
        }
      ],
      sources: ["njiemuseum-shihua", "lin-zexu-rinwu"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: {
        zh: "污卷、挖补、贴出（道光二年首场贴出 18 名、二场 7 名、三场 15 名）为据；林则徐规约第 9 条：每人只有一卷，污损错误无可换给——“求换余纸”为游戏化放宽/推演，以风险（约半数不许）呈现，非制度常态；选项与数值为游戏化。",
        en: "Blots, patching and being posted out (1822: 18 posted out after the first session, 7 after the second, 15 after the third) are documented. Lin Zexu’s rule 9: each candidate had one scroll only, and a spoiled or mistaken sheet could not be replaced—“ask for a spare” is a game relaxation and extrapolation, presented as a risk (c. 50% refusal), not the norm. Options and numbers are game conventions."
      },
      basis: {
        kind: "mixed",
        refs: ["njiemuseum-shihua", "lin-zexu-rinwu"],
        note: { zh: "污卷/挖补/贴出有据；林规约第 9 条：每人只有一卷、污损无可换给；求换余纸为游戏化放宽并以风险呈现；选项与数值游戏化。", en: "Blots, patching and posting-out are documented; Lin Zexu’s rule 9: one scroll per candidate, no replacement for a spoiled sheet; asking for a spare is a game relaxation shown as a risk; options and numbers are game conventions." }
      }
    },
    {
      id: "guanjie",
      briefRef: "E18",
      name: { zh: "关节与襻", en: "The folded slip" },
      slots: ["D4N", "D7N"],
      profiles: ["*"],
      weight: 0.4,
      tone: "negative",
      kind: "random",
      trigger: {
        zh: "夜里，隔壁递来一张折得很小的字条，上面只有一行小字。送纸条的人压低声音：“某处某字，事成之后……”话没说完，板缝那头就没了动静。",
        en: "At night a tightly folded slip comes through the boards, a single line written small. The voice behind it drops low: “A certain place, a certain character—when it is done…” Before the sentence ends, the gap falls silent."
      },
      options: [
        {
          id: "refuse",
          label: { zh: "把字条就着烛火烧了", en: "Burn the slip in the candle" },
          show: { zh: "心神 +2", en: "Mind +2" },
          effects: { mind: 2 },
          result: {
            zh: "火苗卷过纸边，字条很快成了一撮灰。你未必因此中举，但保住了自己的名字。",
            en: "Flame curls over the paper and the slip is ash. You may not pass for this—but your name is still your own."
          }
        },
        {
          id: "report",
          label: { zh: "把字条交给巡场", en: "Hand the slip to the patrol" },
          show: { zh: "心神 −3", en: "Mind −3" },
          effects: { mind: -3 },
          result: {
            zh: "巡场收了字条，问了几句，没有再说什么。你不知道有没有人查，只知道这一夜再没睡踏实。",
            en: "The patrol takes the slip, asks a few questions and says no more. You do not know whether anyone will look into it—only that you do not sleep soundly again."
          }
        },
        {
          id: "accept",
          label: { zh: "收下字条（⚠ 下一场必被查出：贴出/除名）", en: "Keep the slip (⚠ caught next session: posted out / disqualified)" },
          show: { zh: "银两 −4 · 下一场被查出：贴出/除名，本局以卷未完成结束", en: "Silver −4 · Caught next session: posted out, run ends as unfinished" },
          effects: { silver: -4, "flag:joint": 1 },
          result: {
            zh: "你把字条收进袖里。下一场天刚亮，巡场在你的号舍前停住了脚。戊午科场案里，大学士柏葰被斩；这不是科举的常态，也不是本作的推荐路径。",
            en: "You tuck the slip into your sleeve. At first light next session, the patrol stops at your cell. In the 1858 Wuwu case Grand Secretary Bai Jun was executed; this is neither the norm of the examinations nor a path this game recommends."
          }
        }
      ],
      sources: ["njiemuseum-shihua", "ccdi-wuwu", "dpm-baiguan"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: {
        zh: "“送襻”“关节”与戊午科场案（1858 案发、1859 柏葰斩）、周福清案（1893）为据；本场景把关节（考官）、送襻（誊录）与传递（邻号）三类舞弊合并为虚构的“邻号递字条”，人物与情节均虚构；不写操作细节、金额或暗号；接受必被查出，不是推荐路径。",
        en: "“Ties” and “joints” are documented, as are the 1858 Wuwu case (Bai Jun executed in 1859) and the 1893 Zhou Fuqing case. The scene merges three kinds of fraud—examiner connections, copyist tie-ins and passing notes between candidates—into one fictional “slip through the boards”; figures and plot are invented. No method, amount or code-word is given; accepting is always caught and is never a recommended path."
      },
      basis: {
        kind: "mixed",
        refs: ["njiemuseum-shihua", "ccdi-wuwu", "dpm-baiguan"],
        note: { zh: "科场案与关节有据；虚构场景；接受必败；不写操作细节。", en: "The cases and the practice are documented; the scene is fiction; accepting always fails; no operational detail is shown." }
      }
    }
  ],
  endings: [
    {
      id: "tongshi-fail",
      seal: "止",
      bonus: 10,
      tone: "fail",
      name: { zh: "童试止步", en: "Stopped at the Entry Gate" },
      tagline: { zh: "第一道门，就停在这里", en: "The first gate, and no further" },
      body: {
        zh: "县、府、院三试未过，你仍是童生。史料没有留下全国统一的童试录取率，只留下生员的规模，与无数被挡在门外的人——这条路不是没有风景，只是没有你的名字。",
        en: "You did not pass the entry tests and remain a tongsheng (a candidate without a degree). No national pass rate for this gate survives—only the size of the shengyuan body, and the many who never entered it. The road is not without its own scenery; it simply has no place for your name yet."
      },
      history: {
        zh: "童试无全国统一录取率；明中后期生员约 25–50 万（郭培贵 2006）。洪秀全约 1830–1843 年（首试年另有 1827/1828 说）四次赴广州应童试（府试）未中生员，终生为童生（罗尔纲）——是童试，不是乡试。",
        en: "There is no national pass rate for the entry examination; in the mid-to-late Ming there were roughly 250,000–500,000 shengyuan (licentiates; Guo Peigui 2006). Hong Xiuquan sat the entry-level prefectural test four times (c. 1830–1843; some date the first attempt to 1827 or 1828), never became a shengyuan, and remained a tongsheng for life. The entry test, not the provincial examination."
      },
      sources: ["hong-xiuquan", "guo2006"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: { zh: "童试口径与洪秀全事实有据；对句判定为游戏化。", en: "The entry-gate framing and Hong Xiuquan facts are documented; the couplet check is a game convention." },
      people: ["hongxiuquan"],
      share: {
        title: { zh: "我停在了第一道门", en: "I stopped at the first gate" },
        fact: { zh: "童试无全国统一录取率；洪秀全四次童试落第，终生童生。", en: "No national pass rate survives for the entry gate; Hong Xiuquan failed it four times." }
      },
      next: {
        zh: "对句先看词性与结构是否成对——“一灯”对“双鬓”，“听秋雨”对“数更筹”。",
        en: "check word class and structure first—one lamp pairs with two temples, listening to autumn rain with counting the night watches."
      },
      evidence: {
        kind: "mixed",
        note: { zh: "对句判定为游戏化；童试口径与洪秀全事实有据；不把童试写成“录取率极低”。", en: "The couplet check is a game convention; the entry-gate framing and Hong Xiuquan facts are documented; the gate is not framed as a low pass rate." }
      }
    },
    {
      id: "kekao-fail",
      seal: "止",
      bonus: 20,
      tone: "fail",
      name: { zh: "科考止步", en: "Stopped at the Qualifying Test" },
      tagline: { zh: "有生员之名，无乡试之票", en: "A licentiate’s name, no ticket to the provincial hall" },
      body: {
        zh: "你有了生员的名分，却拿不到乡试的入场券。科考是乡试前的资格考——有人在这里停了很多年；门就在前面，你这次没能推开。",
        en: "You hold the licentiate’s name but not the ticket to the provincial hall. The qualifying test stood between them—and some men stopped here for years. The door was right in front of you; this time it did not open."
      },
      history: {
        zh: "科考（科试）是乡试前的资格考：明代约 10%（8%–11%，郭培贵 2006 估算，时段平均）；清代科考无可靠统计。本关为游戏化判定，不显示历史通过率。",
        en: "The qualifying test (keshi) screened candidates for the provincial examination: about 10% in the Ming (8%–11%, a period estimate from Guo Peigui 2006); no reliable Qing statistic exists. This gate is a game check and shows no historical pass rate."
      },
      sources: ["guo2006", "njiemuseum-shihua"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: { zh: "科考制度与明约 10% 有据；清代无据；破题判定为游戏化。", en: "The qualifying-test institution and the Ming figure of c. 10% are documented; the Qing has no reliable figure; the opening check is a game convention." },
      people: ["blank-page"],
      share: {
        title: { zh: "有生员之名，无乡试之票", en: "A licentiate’s name, no ticket to the provincial hall" },
        fact: { zh: "科考是乡试资格考；明约 10% 为估算，清无可靠统计。", en: "The qualifying test screened for the provincial hall; the Ming figure of c. 10% is an estimate, the Qing has none." }
      },
      next: {
        zh: "破题抓住题眼，从“义/利”对举处落笔；复述题面或空泛说教会落入下等。",
        en: "seize the pivot of the prompt and open from the pairing of right and profit; repeating the prompt or preaching falls to the lower grade."
      },
      evidence: {
        kind: "mixed",
        note: { zh: "科考无全国统计的表述沿用 brief；破题等第为游戏化；空白页“无名者”为策展卡，不编造姓名。", en: "The absence of a national qualifying-test rate follows the historical brief; the opening grade is a game convention; the blank page is a curatorial card and invents no name." }
      }
    },
    {
      id: "collapse-body",
      seal: "病",
      bonus: 15,
      tone: "fail",
      name: { zh: "病倒号舍", en: "Collapse in the Cell" },
      tagline: { zh: "身体先撑不住了", en: "The body gave in first" },
      body: {
        zh: "巡场的人把你扶出号舍；烛还亮着，卷子停在半途。号舍约 1.3–1.4 平方米；在号舍的九天六夜里，吃、睡、写都挤在这样一格中——身体先于卷子垮了。九天六夜考的不仅是学问。",
        en: "The patrol helps you out of the cell. The candle still burns; the paper stops halfway. A cell is about 1.3–1.4 square metres; through the nine days and six nights of the cell you eat, sleep and write inside it—the body gave way before the paper did. Nine days and six nights test more than what you know."
      },
      history: {
        zh: "道光二年：昨日士子病者数人，于今晨扶出，幸俱无故（林则徐《壬午日记》释读）；号舍湿热、秋雨夜凉、饮食不洁为通制所述。病倒不是意志薄弱。",
        en: "1822: “several candidates fell ill yesterday and were helped out this morning; fortunately none came to harm” (Lin Zexu’s diary, as read by the Lin Zexu Memorial). Damp heat, autumn rain, cold nights and dubious food are all recorded. Falling ill is not a failure of will."
      },
      sources: ["lin-zexu-rinwu", "njiemuseum", "cctv-jiangnan"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: { zh: "病者扶出与号舍条件有据；体力阈值与触发为游戏化。", en: "Candidates helped out and cell conditions are documented; the body threshold and triggers are game conventions." },
      people: ["blank-page"],
      share: {
        title: { zh: "身体先撑不住了", en: "The body gave in first" },
        fact: { zh: "九天六夜考的不仅是学问；号舍约 1.3–1.4 平方米，病者由巡场扶出。", en: "Nine days and six nights test more than learning; cells are about 1.3–1.4 m², and the sick were helped out by the patrol." }
      },
      next: {
        zh: "体力低于 30 就歇息或求医；生病时别再熬夜，写卷稳定与体力都会再吃亏。",
        en: "rest or call a doctor once your body falls below 30; do not burn the candle while sick—writing stability and body both suffer."
      },
      evidence: {
        kind: "mixed",
        note: { zh: "病倒不得被写成“太弱/耻辱”；结局触发与数值为游戏化；不编造病名与死亡。", en: "Collapse is not framed as weakness or shame; triggers and numbers are game conventions; no disease names or deaths are invented." }
      }
    },
    {
      id: "collapse-mind",
      seal: "竭",
      bonus: 15,
      tone: "fail",
      name: { zh: "心神耗尽", en: "Mind Exhausted" },
      tagline: { zh: "人还在号舍，心已离场", en: "The body stays; the mind has left" },
      body: {
        zh: "更鼓、邻号、落榜的梦、算不完的账；你盯着卷面，字一个个散开。号舍没有“崩溃”这一栏，只有“未终场”。这不是意志力的判决——是这台机器把人磨到了尽头。",
        en: "The watch-drum, the neighbour, the dream of failing, the sums that will not add up: you stare at the page and the characters drift apart. The cell has no column for “collapse,” only “did not finish.” This is not a verdict on your will—it is a machine wearing a man down to the end of his tether."
      },
      history: {
        zh: "蒲松龄《聊斋志异·王子安》写“秀才入闱，有七似焉”：入场似丐、唱名似囚、归号似冷蜂、出场似病鸟、盼榜似猢狲……；缪莲仙诗写更鼓、失眠与盼榜。文学与记述有据，不是统计。",
        en: "Pu Songling’s “Prince An” lists “seven likenesses” of a candidate: entering like a beggar, being called like a prisoner, returning to the cell like a cold bee, leaving like a sick bird, awaiting the list like a chained monkey… Miao Lianxian’s poems record watch-drums, insomnia and waiting. These are literature and testimony, not statistics."
      },
      sources: ["bjdclib-pusongling", "njiemuseum-shihua"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: { zh: "“七似”与考场心理记述有据；心神阈值/触发为游戏化；不污名化精神健康。", en: "The “seven likenesses” and accounts of exam stress are documented; the mind threshold and triggers are game conventions; no stigma is attached to mental health." },
      people: ["blank-page"],
      share: {
        title: { zh: "人还在号舍，心已离场", en: "The body stays; the mind has left" },
        fact: { zh: "蒲松龄写考生入场到落第的“七似”；这是记述，不是统计。", en: "Pu Songling wrote seven likenesses of a candidate from the gate to failure; testimony, not statistics." }
      },
      next: {
        zh: "心神低于 30 时静坐或安睡；别把熬夜当成唯一出路。",
        en: "sit quietly or sleep once mind falls below 30; burning the candle is not the only road."
      },
      evidence: {
        kind: "mixed",
        note: { zh: "不写“疯了/精神病”，不做笑料；不编造“多少人崩溃”的统计；如需要，可提示休息与求助。", en: "No “madness” label, no comic treatment, no invented statistics on how many broke down; rest and seeking help are legitimate." }
      }
    },
    {
      id: "paper-unfinished",
      seal: "缺",
      bonus: 25,
      tone: "fail",
      name: { zh: "卷未完成", en: "The Paper Stops Halfway" },
      tagline: { zh: "没有写完的卷子，不会成为朱卷", en: "An unfinished paper never becomes a vermilion copy" },
      body: {
        zh: "你撑到了最后一天，卷面却没有达到完卷线；未完成、违式太甚的卷子贴出，不誊录、不入榜。档案里只留下“未终场”三个字，和一张没有写完的纸。",
        en: "You lasted to the last day, but the paper never reached the completion line; unfinished or badly out-of-form papers were posted out, never copied, never listed. The archive keeps three words—“did not finish”—and a page that stops halfway."
      },
      history: {
        zh: "道光二年浙江乡试：首场贴出 18 名，皆曳白不完；二场 7 人、三场 15 人，皆不完卷及违式太甚者；受卷官核对越幅、曳白、漏写、污卷、挖补。完卷线 60 为游戏化设定。",
        en: "Zhejiang, 1822: 18 were posted out after the first session, all with blank or unfinished papers; 7 after the second and 15 after the third, for unfinished or badly out-of-form work. Receiving officers checked for overrun pages, blanks, omissions, blots and patching. The completion line of 60 is a game convention."
      },
      sources: ["lin-zexu-rinwu", "njiemuseum-shihua", "shang-yanliu"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: { zh: "贴出、曳白、不完卷与受卷核对有据；完卷线 60 为游戏化；如因“关节”被查出，另有科场案变体说明。", en: "Posting-out, blank or unfinished papers and receiving checks are documented; the line of 60 is a game convention. If caught through a “joint,” a separate examination-scandal note applies." },
      people: ["blank-page"],
      share: {
        title: { zh: "没有写完的卷子，不会成为朱卷", en: "An unfinished paper never becomes a vermilion copy" },
        fact: { zh: "道光二年浙江首场贴出 18 名，皆曳白不完。", en: "In Zhejiang, 1822, 18 were posted out after the first session with blank or unfinished papers." }
      },
      next: {
        zh: "写卷日尽量选写卷；先写满 60，再求卷质。催卷时别为抢一段把整卷写乱。",
        en: "write on writing days; reach 60 first, then refine. At the final call, do not wreck the whole paper for one more stretch."
      },
      reviewCard: {
        zh: "未完成之卷不入誊录；你可以在十日内去布政司看自己的落卷——它没有被抄成朱卷，却仍是你九天六夜的证据。",
        en: "An unfinished paper never entered the copy room; within ten days you may still go to the provincial treasury to see your returned paper—never copied in red, yet still evidence of your nine days."
      },
      variantCaught: {
        zh: "你因“关节”被查出，卷子被贴出、名字被除；革除功名、枷号示众乃至流放、处斩，在清代科场案中都有先例（丁酉、戊午、周福清案）。本作不提供任何作弊方法，也不把这条路写成捷径。",
        en: "Caught through a “joint,” your paper is posted out and your name struck. Dismissal, the cangue, exile and execution all have precedent in Qing examination cases (1657, 1858, 1893). This game offers no method of cheating and never frames this as a shortcut."
      },
      evidence: {
        kind: "mixed",
        note: { zh: "早退不显示“你失败了”；完卷线、触发与数值为游戏化；贴出与违式有据。", en: "Early exit is not worded as “you failed”; the line, triggers and numbers are game conventions; posting-out and format faults are documented." }
      }
    },
    {
      id: "xiangshi-fail",
      seal: "落第",
      bonus: 40,
      tone: "fail",
      name: { zh: "榜外 · 乡试落第", en: "Outside the List" },
      tagline: { zh: "榜上无名，榜外有名字", en: "No name on the list. A name beyond it." },
      body: {
        zh: "你写完了三场；榜上没有你的名字。本考区的历史参照（见下）只是背景——它不是你的概率，也不是你九天六夜的判决。落第不是你的全部，榜外还有另一张名单。",
        en: "You finished all three sessions; your name is not on the list. The historical reference for your region (below) is context only—not your odds, not a verdict on your nine days. Failure is not the whole of you; there is another roll beyond the list."
      },
      history: {
        zh: "乡试录取极窄，各考区参照不同：道光浙江约 0.94%（估算）、乾隆山东约 1.4%、乾隆江南约 0.7%、明代实际平均约 3.1%–3.95%——皆为个案，不能平均或连乘；落第者十日内可到布政司查落卷；大多数落榜者没有留下名字。",
        en: "Provincial examinations were extremely narrow, and each region has its own reference: Zhejiang under Daoguang c. 0.94% (an estimate), Shandong in 1759 c. 1.4%, Jiangnan in 1738 c. 0.7%, and the Ming actual average c. 3.1%–3.95%—separate cases, never averaged or multiplied. Those who failed could inspect their returned papers within ten days; most who failed left no name at all."
      },
      sources: ["wu2016", "njiemuseum-shihua", "yuan-hongdao-xuwei"],
      label: "estimate",
      labelParts: ["documented", "game-convention"],
      labelNote: { zh: "各考区参照率均为个案/估算（见结局页参照窗；本稿 variants 按 profile 注入本考区数字）；落榜结果由表现分与中举线决定，为游戏化；查卷制度有据。", en: "Each regional rate is a case or estimate (see the reference window on the ending page; variants inject the player’s own region); the outcome is decided by performance and the pass line, a game convention; inspecting returned papers is documented." },
      people: ["pusongling", "xuwei"],
      share: {
        title: { zh: "榜上无名，榜外有名字", en: "No name on the list. A name beyond it." },
        fact: { zh: "榜外是常态：乡试录取极窄；本考区历史参照见结局页（估算，非全国平均、非个人概率）。", en: "Outside the list is the norm: provincial gates were narrow; see the ending page for your region’s historical reference (an estimate; not a national average, not your odds)." }
      },
      reviewCard: {
        zh: "你可以在十日内去布政司查自己的落卷——看看考官留下了什么批语。这不改变榜，但让你知道：你的卷子曾经被读过。",
        en: "Within ten days you may go to the provincial treasury to inspect your returned paper and see what comments the examiner left. It will not change the list—but it tells you that your paper was read."
      },
      next: {
        zh: "写卷稳定度与破题等第决定卷质；把体力与心神留一点给第三场。",
        en: "Writing stability and opening grades drive quality; keep a little body and mind for the third session."
      },
      variants: {
        "qing-daoguang-zhejiang": {
          body: { zh: "你写完了三场；榜上没有你的名字。道光年间浙江乡试解额 94 名，伍跃按约一万人估算约 0.94%（估算）——那是历史参照，不是你九天六夜的判决。落第不是你的全部，榜外还有另一张名单。", en: "You finished all three sessions; your name is not on the list. Under Daoguang, Zhejiang’s provincial quota was 94 places, and Wu Yue estimated about 0.94% on an assumed 10,000 candidates—historical context, not a verdict on your nine days. Failure is not the whole of you; there is another roll beyond the list." },
          history: { zh: "道光年间浙江乡试解额 94 名，伍跃按约一万人估算约 0.94%——是估算，非实录应试数、非全国平均、非个人概率；道光二年壬午科实录 10,552 人、号舍 10,826 间是另一口径，不用于改写 0.94%。落第者十日内可到布政司查落卷；大多数落榜者没有留下名字。", en: "Under Daoguang, Zhejiang’s provincial quota was 94 places; Wu Yue’s estimate of about 0.94% rests on an assumed 10,000 candidates—not a count of actual candidates, not a national average, not your odds. The 1822 sitting’s 10,552 candidates and 10,826 cells are a separate source and do not replace 0.94%. Those who failed could inspect returned papers within ten days; most who failed left no name at all." },
          refLine: { zh: "历史参照：约 0.94%（道光浙江乡试，解额 94 名，按约一万人估算；估算，非实录应试数、非全国平均、非个人概率）。", en: "Historical reference: c. 0.94% (Zhejiang under Daoguang; 94 places on an assumed 10,000 candidates; an estimate—not a count of actual candidates, not a national average, not your odds)." },
          share: { title: { zh: "榜上无名，榜外有名字", en: "No name on the list. A name beyond it." }, fact: { zh: "道光浙江乡试约 0.94%（估算；94 名 ÷ 假设 10,000 人；非全国平均、非个人概率）。", en: "Zhejiang under Daoguang c. 0.94% (an estimate; 94 places on an assumed 10,000 candidates; not a national average, not personal odds)." } },
          note: { zh: "0.94% 为道光浙江乡试的估算（解额 94 名，伍跃按约一万人计算）；非实录应试数、非全国平均、非个人概率。", en: "0.94% is an estimate for Zhejiang under Daoguang (94 places, Wu Yue’s assumed 10,000 candidates); not a count of actual candidates, not a national average, not your odds." }
        },
        "qing-qianlong-shandong": {
          body: { zh: "你写完了三场；榜上没有你的名字。乾隆二十四年（1759）山东乡试 4,800 人应考、取 69 人，约 1.4%——那是单省单年的历史参照，不是你九天六夜的判决。落第不是你的全部，榜外还有另一张名单。", en: "You finished all three sessions; your name is not on the list. In 1759, 4,800 candidates sat the Shandong provincial examination and 69 passed—about 1.4%, a single-province, single-year reference, not a verdict on your nine days. Failure is not the whole of you; there is another roll beyond the list." },
          history: { zh: "乾隆二十四年（1759）山东乡试 4,800 人应试、取 69 人（解额 69），约 1.4%（伍跃 2016 所列案例）；单省单年，不是全国平均，也不能与其他考区平均或连乘。落第者十日内可到布政司查落卷；大多数落榜者没有留下名字。", en: "In 1759, 4,800 candidates sat the Shandong provincial examination and 69 passed (quota 69), about 1.4%—a single-province, single-year case reported by Wu Yue (2016), not a national average, and not to be averaged or multiplied with other regions. Those who failed could inspect returned papers within ten days; most who failed left no name at all." },
          refLine: { zh: "历史参照：约 1.4%（乾隆二十四年山东乡试，4,800 人应考、取 69 人；单省单年，非全国平均）。", en: "Historical reference: c. 1.4% (Shandong, 1759: 4,800 candidates, 69 passes; one province, one year—not a national average)." },
          share: { title: { zh: "榜上无名，榜外有名字", en: "No name on the list. A name beyond it." }, fact: { zh: "乾隆二十四年山东乡试约 1.4%（4,800 人取 69 人；单省单年，非全国平均、非个人概率）。", en: "Shandong, 1759: c. 1.4% (4,800 candidates, 69 passes; one province, one year; not a national average, not personal odds)." } },
          note: { zh: "1.4% 为乾隆二十四年山东乡试个案（4,800 人取 69 人；伍跃 2016 所列案例）；单省单年，非全国平均、非个人概率。", en: "1.4% is the 1759 Shandong case (4,800 candidates, 69 passes; case listed by Wu Yue 2016); one province, one year—not a national average, not your odds." }
        },
        "qing-qianlong-jiangnan": {
          body: { zh: "你写完了三场；榜上没有你的名字。乾隆三年（1738）江南乡试 17,000 人应考、取 126 人，约 0.7%——那是苏皖合闱、单考区单年的历史参照，不是你九天六夜的判决。落第不是你的全部，榜外还有另一张名单。", en: "You finished all three sessions; your name is not on the list. In 1738, 17,000 candidates sat the Jiangnan provincial examination and 126 passed—about 0.7%, a single-region, single-year reference, not a verdict on your nine days. Failure is not the whole of you; there is another roll beyond the list." },
          history: { zh: "乾隆三年（1738）江南乡试 17,000 人应试、取 126 人（解额 126），约 0.7%（伍跃 2016 所列案例）；江南为苏皖合闱考区，单考区单年，不是全国平均，也不能与其他考区平均或连乘。落第者十日内可到布政司查落卷；大多数落榜者没有留下名字。", en: "In 1738, 17,000 candidates sat the Jiangnan provincial examination and 126 passed (quota 126), about 0.7%—a case reported by Wu Yue (2016) for the Jiangsu–Anhui joint region, one year; not a national average, and not to be averaged or multiplied with other regions. Those who failed could inspect returned papers within ten days; most who failed left no name at all." },
          refLine: { zh: "历史参照：约 0.7%（乾隆三年江南乡试，17,000 人应考、取 126 人；苏皖合闱，单考区单年）。", en: "Historical reference: c. 0.7% (Jiangnan, 1738: 17,000 candidates, 126 passes; Jiangsu–Anhui joint region, one year)." },
          share: { title: { zh: "榜上无名，榜外有名字", en: "No name on the list. A name beyond it." }, fact: { zh: "乾隆三年江南乡试约 0.7%（17,000 人取 126 人；苏皖合闱，单考区单年，非个人概率）。", en: "Jiangnan, 1738: c. 0.7% (17,000 candidates, 126 passes; Jiangsu–Anhui joint region, one year; not personal odds)." } },
          note: { zh: "0.7% 为乾隆三年江南乡试个案（17,000 人取 126 人；伍跃 2016 所列案例）；苏皖合闱、单考区单年，非全国平均、非个人概率。", en: "0.7% is the 1738 Jiangnan case (17,000 candidates, 126 passes; case listed by Wu Yue 2016); Jiangsu–Anhui joint region, one year—not a national average, not your odds." }
        },
        "ming-wanli": {
          body: { zh: "你写完了三场；榜上没有你的名字。明代乡试实际平均约 3.1%–3.95%（3.95% 为成化至嘉靖三十七年平均，3.1% 为隆庆至明末平均；时段平均，非万历某一科）——那是历史参照，不是你九天六夜的判决。落第不是你的全部，榜外还有另一张名单。", en: "You finished all three sessions; your name is not on the list. Ming provincial examinations averaged about 3.1%–3.95% in practice (3.95% for Chenghua to 1558; 3.1% for Longqing to the end of the Ming; period averages, not one Wanli sitting)—historical context, not a verdict on your nine days. Failure is not the whole of you; there is another roll beyond the list." },
          history: { zh: "郭培贵 2006：明代乡试实际平均 3.95%（成化至嘉靖三十七年）、3.1%（隆庆至明末），均为时段平均、非单科；1,000 点示意取 35（区间约 31–40）；不是全国统一录取率，也不是个人概率。落第者十日内可到布政司查落卷；大多数落榜者没有留下名字。", en: "Guo Peigui 2006: actual Ming provincial averages of 3.95% (Chenghua to 1558) and 3.1% (Longqing to the end of the Ming)—period averages, not one sitting; 35 of 1,000 is illustrative (range c. 31–40); not a national pass rate, not your odds. Those who failed could inspect returned papers within ten days; most who failed left no name at all." },
          refLine: { zh: "历史参照：约 3.1%–3.95%（明代乡试实际平均：3.95% 成化至嘉靖三十七年、3.1% 隆庆至明末；时段平均，非单科）。", en: "Historical reference: c. 3.1%–3.95% (actual Ming provincial averages: 3.95% Chenghua–1558, 3.1% Longqing–end of Ming; period averages, not one sitting)." },
          share: { title: { zh: "榜上无名，榜外有名字", en: "No name on the list. A name beyond it." }, fact: { zh: "明代乡试实际平均约 3.1%–3.95%（时段平均，非单科、非个人概率）。", en: "Actual Ming provincial average c. 3.1%–3.95% (period averages; not one sitting, not personal odds)." } },
          note: { zh: "明代乡试实际平均区间：3.95% 为成化至嘉靖三十七年、3.1% 为隆庆至明末；时段平均，非单科、非个人概率；1,000 点示意取 35。", en: "The Ming actual range: 3.95% for Chenghua–1558, 3.1% for Longqing–end of Ming; period averages, not one sitting, not your odds; 35 of 1,000 is illustrative." }
        }
      },
      evidence: {
        kind: "mixed",
        note: { zh: "人物卡与 0.94%/1.4%/0.7%/3.1–3.95% 口径有据；结局条件为游戏化；不把落榜与“逆袭/起义”写成直线因果。", en: "The people cards and the 0.94% / 1.4% / 0.7% / 3.1–3.95% framing are documented; the ending condition is a game convention; failure is not drawn as a straight line to fame or revolt." }
      }
    },
    {
      id: "juren-silence",
      seal: "举人",
      bonus: 65,
      tone: "juren",
      name: { zh: "举人 · 止步 / 史料沉默", en: "Juren — Stopped, or the Record Falls Silent" },
      tagline: { zh: "名字在榜上，止步或史料沉默", en: "A name on the list; stopped, or a silent record" },
      body: {
        zh: "榜上有你的名字——你成了举人。再往上，会试的档案并不给出一个可复算的答案：明代有约 8.6% 的时段平均（洪武至万历中，非单科），清代则没有可靠的录取统计，本作不编。史料沉默只是没有可复算的通过率，不是说你失败或止步。无论止步还是史料沉默，都不是失败：举人已是功名，人生并非只有一条路；左宗棠三次会试不第，后来收复新疆、兴办洋务。",
        en: "Your name is on the Gui list; you are a juren (a provincial graduate). Above that, the metropolitan record gives no single computable answer: the Ming has a period average of about 8.6% (Hongwu to mid-Wanli, not one sitting), while for the Qing no reliable pass rate survives and we invent none. A silent record only means there is no recomputable pass rate—it does not say you failed or stopped. Neither stopping here nor meeting a silent record is failure: a juren is already a degree, and a life has more than one road; Zuo Zongtang failed the metropolitan examination three times and later recovered Xinjiang and promoted modern industry."
      },
      history: {
        zh: "会试：明代约 8.6%（洪武至万历中平均，郭培贵 2006；时段平均，非单科，万历后期或更低），清代无可靠统计、本作不编；殿试不黜落、只排名。举人可赴京会试（公车、盘费）；放榜在九月，次日鹿鸣宴。左宗棠三次会试不第，后以举人入仕（《清史稿》）——这不是“落榜更好”的证明：大多数落榜者没有留下名字。各考区乡试参照见下（如道光浙江约 0.94% 为估算）。",
        en: "Metropolitan examination: about 8.6% in the Ming (Hongwu–mid-Wanli average, Guo Peigui 2006; a period average, not one sitting, possibly lower late in Wanli); for the Qing no reliable statistic exists, and we invent none. The palace examination ranks without eliminating. A juren could go to the capital for the metropolitan examination (with travel grants); the list was posted in the ninth month, with the Deer Cry Banquet the next day. Zuo Zongtang failed the metropolitan examination three times and entered office as a juren. This is not proof that failure is better: most who failed left no name. Regional provincial references appear below (e.g. Zhejiang under Daoguang c. 0.94%, an estimate)."
      },
      sources: ["wu2016", "guo2006", "qingshigao-zuozongtang", "njiemuseum-shihua"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: { zh: "举人制度、鹿鸣宴与左宗棠有据；会试明有据约 8.6%（时段平均）、清无可靠统计（史料沉默）；中举结果由表现分决定，为游戏化；本稿 variants 按 profile 注入明/清与各考区参照。", en: "The juren institution, the Deer Cry Banquet and Zuo Zongtang are documented; the Ming metropolitan figure of c. 8.6% is a period average, while the Qing record is silent. The pass itself is decided by performance, a game convention; variants inject the Ming/Qing and regional framing for each profile." },
      people: ["zuozongtang"],
      share: {
        title: { zh: "名字在榜上，档案在更高处沉默", en: "A name on the list; silence higher up" },
        fact: { zh: "会试：明约 8.6% 为时段平均，清无可靠统计；举人已是功名，止步或史料沉默不是失败。", en: "Metropolitan: Ming c. 8.6% period average, Qing no reliable statistic; a juren is already a degree—stopping, or a silent record, is not failure." }
      },
      next: {
        zh: "若想再走一步：可赴京会试（明：有据参照约 8.6%；清：制度剧本，无可复算的通过率）。",
        en: "To go further: take the metropolitan examination (Ming: a documented reference of c. 8.6%; Qing: an institutional script with no recomputable pass rate)."
      },
      variants: {
        "ming-wanli": {
          body: { zh: "榜上有你的名字——你成了举人。明代会试有据：洪武至万历中平均约 8.6%（时段平均、非单科，万历后期或更低）。你选择止步，不再赴京——这不是失败，也不是史料沉默，而是把举人当成了另一条路的起点。举人已是功名；左宗棠三次会试不第，后来收复新疆、兴办洋务。", en: "Your name is on the Gui list; you are a juren (a provincial graduate). The Ming metropolitan examination has a documented reference—about 8.6% on average from Hongwu to mid-Wanli (a period average, not one sitting, possibly lower late in Wanli). You chose to stop here and not go to the capital: this is neither failure nor a silent record, but taking the juren degree as the start of another road. A juren is already a degree; Zuo Zongtang failed the metropolitan examination three times and later recovered Xinjiang and promoted modern industry." },
          history: { zh: "明代会试约 8.6% 为洪武至万历中平均（郭培贵 2006；时段平均，非单科，万历后期或更低）；殿试不黜落、只排名。举人可赴京会试（公车、盘费）；放榜在九月，次日鹿鸣宴。左宗棠三次会试不第，后以举人入仕（《清史稿》）——这不是“落榜更好”的证明：大多数落榜者没有留下名字。本局你止步举人：会试有据，但你未赴京。", en: "The Ming metropolitan figure of about 8.6% is the Hongwu–mid-Wanli average (Guo Peigui 2006; a period average, not one sitting, possibly lower late in Wanli). The palace examination ranks without eliminating. A juren could go to the capital (with travel grants); the list was posted in the ninth month, with the Deer Cry Banquet the next day. Zuo Zongtang failed the metropolitan examination three times and entered office as a juren—not proof that failure is better: most who failed left no name. In this run you stopped at juren: the metropolitan figure exists, but you chose not to sit it." },
          refLine: { zh: "乡试参照：明万历乡试实际平均约 3.1%–3.95%（3.95% 成化至嘉靖三十七年、3.1% 隆庆至明末；时段平均，非单科）。", en: "Provincial reference: actual Ming average c. 3.1%–3.95% (3.95% Chenghua–1558, 3.1% Longqing–end of Ming; period averages, not one sitting)." },
          share: { title: { zh: "名字在榜上，止步于举人", en: "A name on the list; stopped at juren" }, fact: { zh: "明代会试有据约 8.6%（时段平均）；止步举人不是失败，举人已是功名。", en: "Ming metropolitan reference c. 8.6% (period average); stopping at juren is not failure—a juren is already a degree." } },
          next: { zh: "若想再走一步：可赴京会试（明：有据参照约 8.6%）；会试之后殿试不黜落、只排名。", en: "To go further: take the metropolitan examination (Ming: a documented reference of c. 8.6%); the palace examination then ranks without eliminating." },
          note: { zh: "明 profile：会试有据约 8.6%（时段平均）；止步举人不是失败，也不是史料沉默。", en: "Ming profile: the metropolitan examination has a documented reference of c. 8.6% (period average); stopping at juren is not failure, nor is the record silent." }
        },
        "qing-daoguang-zhejiang": {
          body: { zh: "榜上有你的名字——你成了举人。道光浙江乡试解额 94 名、按约一万人估算约 0.94%（估算）的窄门，你被取中了；再往上，会试的档案沉默了：清代会试没有可靠的录取数字，本作不编。史料沉默只是没有可复算的通过率，不是说你失败或止步——举人已是功名，人生并非只有一条路；左宗棠三次会试不第，后来收复新疆、兴办洋务。", en: "Your name is on the Gui list; you are a juren (a provincial graduate). You passed through Zhejiang’s narrow gate—94 places, estimated at about 0.94% on an assumed 10,000 candidates. Above that, the record falls silent: no reliable pass rate survives for the Qing metropolitan examination, and we invent none. A silent record only means there is no recomputable pass rate—it does not say you failed or stopped. A juren is already a degree, and a life has more than one road; Zuo Zongtang failed the metropolitan examination three times and later recovered Xinjiang and promoted modern industry." },
          history: { zh: "道光浙江乡试解额 94 名，伍跃按约一万人估算约 0.94%（估算；非实录应试数、非全国平均、非个人概率）。清代会试无可靠统计，本作不编；举人可赴京会试（公车、盘费），放榜在九月，次日鹿鸣宴。左宗棠三次会试不第，后以举人入仕（《清史稿》）——这不是“落榜更好”的证明：大多数落榜者没有留下名字。", en: "Zhejiang’s quota under Daoguang was 94 places; Wu Yue’s estimate of about 0.94% rests on an assumed 10,000 candidates (not a count of actual candidates, not a national average, not your odds). No reliable statistic exists for the Qing metropolitan examination, and we invent none. A juren could go to the capital (with travel grants); the list was posted in the ninth month, with the Deer Cry Banquet the next day. Zuo Zongtang failed the metropolitan examination three times and entered office as a juren—not proof that failure is better: most who failed left no name." },
          refLine: { zh: "历史参照：约 0.94%（道光浙江乡试，解额 94 名，按约一万人估算；非实录应试数、非全国平均、非个人概率）。", en: "Historical reference: c. 0.94% (Zhejiang under Daoguang; 94 places on an assumed 10,000 candidates; not a count of actual candidates, not a national average, not your odds)." },
          share: { title: { zh: "名字在榜上，档案在更高处沉默", en: "A name on the list; silence higher up" }, fact: { zh: "道光浙江乡试约 0.94%（估算）已中；清代会试无可靠统计——史料沉默不是失败，举人已是功名。", en: "Zhejiang under Daoguang c. 0.94% (estimate): passed. No reliable Qing metropolitan rate exists—a silent record is not failure; a juren is already a degree." } },
          next: { zh: "若想再走一步：可赴京会试（清：制度剧本，无可靠录取率）；但清代会试没有可复算的通过率。", en: "To go further: take the metropolitan examination (Qing: an institutional script with no reliable pass rate)—though the Qing has no recomputable pass rate." },
          note: { zh: "清 profile：会试无可靠统计（史料沉默）；举人已是功名，史料沉默不是失败。", en: "Qing profile: no reliable metropolitan statistic exists (the record is silent); a juren is already a degree—silence is not failure." }
        },
        "qing-qianlong-shandong": {
          body: { zh: "榜上有你的名字——你成了举人。乾隆二十四年（1759）山东乡试 4,800 人应考、取 69 人（约 1.4%）的窄门，你被取中了；再往上，会试的档案沉默了：清代会试没有可靠的录取数字，本作不编。史料沉默只是没有可复算的通过率，不是说你失败或止步——举人已是功名，人生并非只有一条路；左宗棠三次会试不第，后来收复新疆、兴办洋务。", en: "Your name is on the Gui list; you are a juren (a provincial graduate). You passed through Shandong’s narrow gate in 1759—4,800 candidates for 69 places, about 1.4%. Above that, the record falls silent: no reliable pass rate survives for the Qing metropolitan examination, and we invent none. A silent record only means there is no recomputable pass rate—it does not say you failed or stopped. A juren is already a degree, and a life has more than one road; Zuo Zongtang failed the metropolitan examination three times and later recovered Xinjiang and promoted modern industry." },
          history: { zh: "乾隆二十四年（1759）山东乡试 4,800 人应试、取 69 人（解额 69），约 1.4%（伍跃 2016 所列案例；单省单年，非全国平均）。清代会试无可靠统计，本作不编；举人可赴京会试（公车、盘费），放榜在九月，次日鹿鸣宴。左宗棠三次会试不第，后以举人入仕（《清史稿》）——这不是“落榜更好”的证明：大多数落榜者没有留下名字。", en: "In 1759, 4,800 candidates sat the Shandong provincial examination and 69 passed (quota 69), about 1.4% (a case listed by Wu Yue 2016; one province, one year, not a national average). No reliable statistic exists for the Qing metropolitan examination, and we invent none. A juren could go to the capital (with travel grants); the list was posted in the ninth month, with the Deer Cry Banquet the next day. Zuo Zongtang failed the metropolitan examination three times and entered office as a juren—not proof that failure is better: most who failed left no name." },
          refLine: { zh: "历史参照：约 1.4%（乾隆二十四年山东乡试，4,800 人应考、取 69 人；单省单年）。", en: "Historical reference: c. 1.4% (Shandong, 1759: 4,800 candidates, 69 passes; one province, one year)." },
          share: { title: { zh: "名字在榜上，档案在更高处沉默", en: "A name on the list; silence higher up" }, fact: { zh: "乾隆山东 1759 约 1.4%（4,800 取 69）已中；清代会试无可靠统计——史料沉默不是失败，举人已是功名。", en: "Shandong, 1759, c. 1.4% (4,800 for 69): passed. No reliable Qing metropolitan rate exists—a silent record is not failure; a juren is already a degree." } },
          next: { zh: "若想再走一步：可赴京会试（清：制度剧本，无可靠录取率）；但清代会试没有可复算的通过率。", en: "To go further: take the metropolitan examination (Qing: an institutional script with no reliable pass rate)—though the Qing has no recomputable pass rate." },
          note: { zh: "清 profile：会试无可靠统计（史料沉默）；举人已是功名，史料沉默不是失败。", en: "Qing profile: no reliable metropolitan statistic exists (the record is silent); a juren is already a degree—silence is not failure." }
        },
        "qing-qianlong-jiangnan": {
          body: { zh: "榜上有你的名字——你成了举人。乾隆三年（1738）江南乡试 17,000 人应考、取 126 人（约 0.7%）的窄门，你被取中了；再往上，会试的档案沉默了：清代会试没有可靠的录取数字，本作不编。史料沉默只是没有可复算的通过率，不是说你失败或止步——举人已是功名，人生并非只有一条路；左宗棠三次会试不第，后来收复新疆、兴办洋务。", en: "Your name is on the Gui list; you are a juren (a provincial graduate). You passed through Jiangnan’s narrow gate in 1738—17,000 candidates for 126 places, about 0.7%. Above that, the record falls silent: no reliable pass rate survives for the Qing metropolitan examination, and we invent none. A silent record only means there is no recomputable pass rate—it does not say you failed or stopped. A juren is already a degree, and a life has more than one road; Zuo Zongtang failed the metropolitan examination three times and later recovered Xinjiang and promoted modern industry." },
          history: { zh: "乾隆三年（1738）江南乡试 17,000 人应试、取 126 人（解额 126），约 0.7%（伍跃 2016 所列案例；苏皖合闱，单考区单年，非全国平均）。清代会试无可靠统计，本作不编；举人可赴京会试（公车、盘费），放榜在九月，次日鹿鸣宴。左宗棠三次会试不第，后以举人入仕（《清史稿》）——这不是“落榜更好”的证明：大多数落榜者没有留下名字。", en: "In 1738, 17,000 candidates sat the Jiangnan provincial examination and 126 passed (quota 126), about 0.7% (a case listed by Wu Yue 2016; Jiangsu–Anhui joint region, one year, not a national average). No reliable statistic exists for the Qing metropolitan examination, and we invent none. A juren could go to the capital (with travel grants); the list was posted in the ninth month, with the Deer Cry Banquet the next day. Zuo Zongtang failed the metropolitan examination three times and entered office as a juren—not proof that failure is better: most who failed left no name." },
          refLine: { zh: "历史参照：约 0.7%（乾隆三年江南乡试，17,000 人应考、取 126 人；苏皖合闱，单考区单年）。", en: "Historical reference: c. 0.7% (Jiangnan, 1738: 17,000 candidates, 126 passes; Jiangsu–Anhui joint region, one year)." },
          share: { title: { zh: "名字在榜上，档案在更高处沉默", en: "A name on the list; silence higher up" }, fact: { zh: "乾隆江南 1738 约 0.7%（17,000 取 126）已中；清代会试无可靠统计——史料沉默不是失败，举人已是功名。", en: "Jiangnan, 1738, c. 0.7% (17,000 for 126): passed. No reliable Qing metropolitan rate exists—a silent record is not failure; a juren is already a degree." } },
          next: { zh: "若想再走一步：可赴京会试（清：制度剧本，无可靠录取率）；但清代会试没有可复算的通过率。", en: "To go further: take the metropolitan examination (Qing: an institutional script with no reliable pass rate)—though the Qing has no recomputable pass rate." },
          note: { zh: "清 profile：会试无可靠统计（史料沉默）；举人已是功名，史料沉默不是失败。", en: "Qing profile: no reliable metropolitan statistic exists (the record is silent); a juren is already a degree—silence is not failure." }
        }
      },
      qingLabel: { zh: "清代会试无可靠统计：本结局停在史料沉默处；举人已是功名，史料沉默不是失败。", en: "No reliable Qing metropolitan rate exists: this ending stops where the record falls silent; a juren is already a degree—silence is not failure." },
      mingLabel: { zh: "明代会试有据（约 8.6% 参照，时段平均）；你选择不再赴京，举人身份仍是功名。", en: "The Ming metropolitan examination has a documented reference (c. 8.6%, period average); you chose not to go on, and the juren degree stands." },
      evidence: {
        kind: "mixed",
        note: { zh: "史料沉默是本作核心口径：不给清代会试编录取率；明会试 8.6% 为时段平均、非单科；“止步举人/史料沉默”都不是失败；左宗棠因果不简化。", en: "The silence of the record is a core position: no Qing metropolitan rate is invented; the Ming 8.6% is a period average, not one sitting; neither stopping at juren nor a silent record is failure; Zuo Zongtang’s causality is not simplified." }
      }
    },
    {
      id: "huishi-fail",
      seal: "止",
      bonus: 65,
      tone: "juren",
      name: { zh: "会试落第 · 仍是举人", en: "Failed the Metropolitan Examination — Still a Juren" },
      tagline: { zh: "会试榜上无名，仍是举人", en: "No name on the metropolitan list; still a juren" },
      body: {
        zh: "乡试榜上有你，会试榜上没有。你仍是举人——这不是回到原点。会试有据的只有明代平均约 8.6%（洪武至万历中；时段平均，非单科）；清代没有可靠统计，若在清代，本幕只是制度剧本与游戏化判定，不是历史统计。无论明清，你仍是举人。",
        en: "Your name was on the provincial list, not on the metropolitan one. You are still a juren (a provincial graduate)—this is not back to square one. The only documented figure is the Ming average of about 8.6% (Hongwu–mid-Wanli; a period average, not one sitting); for the Qing no reliable statistic exists, and there this scene is an institutional script with game checks, not historical statistics. In either dynasty, you are still a juren."
      },
      history: {
        zh: "乡试已极窄（各考区参照见下；如道光浙江约 0.94% 为估算）。左宗棠三次会试不第，后以举人入仕（《清史稿》）。黄巢“屡举进士不第，遂为盗”出《资治通鉴》卷二五二（唐制，非明清五道门）；落第与起义之间隔着唐末财政、藩镇与灾荒，不是一条直线。",
        en: "The provincial gate was already narrow (see the regional reference below; e.g. Zhejiang under Daoguang c. 0.94%, an estimate). Zuo Zongtang failed the metropolitan examination three times and entered office as a juren. The Zizhi Tongjian (juan 252) gives Huang Chao six characters—repeatedly failed the jinshi—then “turned to banditry.” Tang institutions, not the Ming–Qing five gates; and between failure and revolt lay late-Tang finance, warlords and famine, not a straight line."
      },
      sources: ["guo2006", "qingshigao-zuozongtang", "zizhitongjian"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: { zh: "明会试约 8.6% 为时段平均（郭培贵 2006）；清代无可靠统计，本幕为制度剧本与游戏化判定；黄巢为唐制对照，不简化因果；本稿 variants 按 profile 注入明/清与各考区参照。", en: "The Ming metropolitan average of c. 8.6% is a period figure (Guo Peigui 2006); no reliable Qing statistic exists, so the Qing scene is an institutional script with game checks; Huang Chao is a Tang comparison, with no simplified causality; variants inject the Ming/Qing and regional framing per profile." },
      people: ["zuozongtang", "huangchao"],
      share: {
        title: { zh: "会试榜上无名，仍是举人", en: "No name on the metropolitan list; still a juren" },
        fact: { zh: "会试：明约 8.6% 为时段平均，清无可靠统计；会试榜上无名，仍是举人。", en: "Metropolitan: Ming c. 8.6% period average, Qing no reliable statistic; no name on the metropolitan list, still a juren." }
      },
      next: {
        zh: "会试策问要兼顾本末与财用；“先安民、再以工代赈”这类有层次的立论更稳。",
        en: "Weigh root and branch, and means and ends, in policy questions; a layered answer such as “relieve the people first, then use relief works” stands steadier."
      },
      variants: {
        "ming-wanli": {
          body: { zh: "乡试榜上有你，会试榜上没有。你仍是举人——这不是回到原点。明代会试有据：洪武至万历中平均约 8.6%（时段平均，非单科，万历后期或更低）；你这一局没有过线，但 8.6% 只是一个时段平均，不是你的判决。", en: "Your name was on the provincial list, not on the metropolitan one. You are still a juren (a provincial graduate)—this is not back to square one. The Ming metropolitan examination has a documented reference: about 8.6% on average from Hongwu to mid-Wanli (a period average, not one sitting, possibly lower late in Wanli). You did not clear the line this run—but 8.6% is a period average, not a verdict on you." },
          history: { zh: "本局乡试参照：明万历乡试实际平均约 3.1%–3.95%（3.95% 成化至嘉靖三十七年、3.1% 隆庆至明末；时段平均，非单科）。明代会试约 8.6% 为洪武至万历中平均（郭培贵 2006；非单科）。左宗棠三次会试不第，后以举人入仕（《清史稿》）。黄巢“屡举进士不第，遂为盗”出《资治通鉴》卷二五二（唐制，非明清五道门）；落第与起义之间隔着唐末财政、藩镇与灾荒，不是一条直线。", en: "Provincial reference for this run: actual Ming average c. 3.1%–3.95% (3.95% Chenghua–1558; 3.1% Longqing–end of Ming; period averages, not one sitting). The Ming metropolitan figure of about 8.6% is the Hongwu–mid-Wanli average (Guo Peigui 2006; not one sitting). Zuo Zongtang failed the metropolitan examination three times and entered office as a juren. The Zizhi Tongjian (juan 252) gives Huang Chao six characters—repeatedly failed the jinshi—then “turned to banditry.” Tang institutions, not the Ming–Qing five gates; and between failure and revolt lay late-Tang finance, warlords and famine, not a straight line." },
          refLine: { zh: "历史参照：明代乡试实际平均约 3.1%–3.95%（时段平均，非单科）；会试约 8.6% 为洪武至万历中平均。", en: "Historical reference: actual Ming provincial average c. 3.1%–3.95% (period averages, not one sitting); metropolitan c. 8.6%, Hongwu–mid-Wanli average." },
          share: { title: { zh: "会试榜上无名，仍是举人", en: "No name on the metropolitan list; still a juren" }, fact: { zh: "明代会试约 8.6% 为时段平均（非单科）；会试榜上无名，仍是举人。", en: "Ming metropolitan c. 8.6% is a period average, not one sitting; no name on the metropolitan list, still a juren." } },
          note: { zh: "明 profile：会试有据约 8.6%（时段平均）；非制度剧本、非游戏化判定。", en: "Ming profile: the metropolitan figure of c. 8.6% is documented (period average); not an institutional script, not a game-check framing." }
        },
        "qing-daoguang-zhejiang": {
          body: { zh: "乡试榜上有你，会试榜上没有。你仍是举人——这不是回到原点。道光浙江乡试约 0.94%（估算：解额 94 名，按约一万人计）的窄门你已走过；清代会试没有可靠统计，本幕只是制度剧本与游戏化判定，不是历史统计；史料沉默只是没有可复算的通过率，不是说你失败——你仍是举人。", en: "Your name was on the provincial list, not on the metropolitan one. You are still a juren (a provincial graduate)—this is not back to square one. You already came through Zhejiang’s narrow gate—c. 0.94% (94 places on an assumed 10,000 candidates; an estimate). No reliable statistic exists for the Qing metropolitan examination: this scene is an institutional script with game checks, not historical statistics. A silent record only means there is no recomputable pass rate—it does not say you failed; you are still a juren." },
          history: { zh: "本局乡试参照：道光浙江约 0.94%（估算；非实录应试数、非全国平均、非个人概率）。清代会试无可靠统计，本作不编；左宗棠三次会试不第，后以举人入仕（《清史稿》）。黄巢“屡举进士不第，遂为盗”出《资治通鉴》卷二五二（唐制，非明清五道门）；落第与起义之间隔着唐末财政、藩镇与灾荒，不是一条直线。", en: "Provincial reference for this run: Zhejiang under Daoguang c. 0.94% (an estimate; not a count of actual candidates, not a national average, not your odds). No reliable statistic exists for the Qing metropolitan examination, and we invent none. Zuo Zongtang failed the metropolitan examination three times and entered office as a juren. The Zizhi Tongjian (juan 252) gives Huang Chao six characters—repeatedly failed the jinshi—then “turned to banditry.” Tang institutions, not the Ming–Qing five gates; and between failure and revolt lay late-Tang finance, warlords and famine, not a straight line." },
          refLine: { zh: "历史参照：约 0.94%（道光浙江乡试，解额 94 名，按约一万人估算；估算，非全国平均、非个人概率）。", en: "Historical reference: c. 0.94% (Zhejiang under Daoguang; 94 places on an assumed 10,000 candidates; an estimate, not a national average, not your odds)." },
          share: { title: { zh: "会试榜上无名，仍是举人", en: "No name on the metropolitan list; still a juren" }, fact: { zh: "道光浙江乡试约 0.94%（估算）已中；清代会试无可靠统计（制度剧本）——会试榜上无名，仍是举人。", en: "Zhejiang under Daoguang c. 0.94% (estimate): passed. No reliable Qing metropolitan rate exists (institutional script)—no name on the metropolitan list, still a juren." } },
          note: { zh: "清 profile：会试无可靠统计；本幕为制度剧本与游戏化判定，非历史统计。", en: "Qing profile: no reliable metropolitan statistic exists; this scene is an institutional script with game checks, not historical statistics." }
        },
        "qing-qianlong-shandong": {
          body: { zh: "乡试榜上有你，会试榜上没有。你仍是举人——这不是回到原点。乾隆二十四年（1759）山东乡试 4,800 人取 69 人（约 1.4%）的窄门你已走过；清代会试没有可靠统计，本幕只是制度剧本与游戏化判定，不是历史统计；史料沉默只是没有可复算的通过率，不是说你失败——你仍是举人。", en: "Your name was on the provincial list, not on the metropolitan one. You are still a juren (a provincial graduate)—this is not back to square one. You already came through Shandong’s narrow gate in 1759—4,800 candidates for 69 places, about 1.4%. No reliable statistic exists for the Qing metropolitan examination: this scene is an institutional script with game checks, not historical statistics. A silent record only means there is no recomputable pass rate—it does not say you failed; you are still a juren." },
          history: { zh: "本局乡试参照：乾隆二十四年（1759）山东乡试 4,800 人应试、取 69 人（解额 69），约 1.4%（伍跃 2016 所列案例；单省单年，非全国平均）。清代会试无可靠统计，本作不编；左宗棠三次会试不第，后以举人入仕（《清史稿》）。黄巢“屡举进士不第，遂为盗”出《资治通鉴》卷二五二（唐制，非明清五道门）；落第与起义之间隔着唐末财政、藩镇与灾荒，不是一条直线。", en: "Provincial reference for this run: in 1759, 4,800 candidates sat the Shandong provincial examination and 69 passed (quota 69), about 1.4% (a case listed by Wu Yue 2016; one province, one year, not a national average). No reliable statistic exists for the Qing metropolitan examination, and we invent none. Zuo Zongtang failed the metropolitan examination three times and entered office as a juren. The Zizhi Tongjian (juan 252) gives Huang Chao six characters—repeatedly failed the jinshi—then “turned to banditry.” Tang institutions, not the Ming–Qing five gates; and between failure and revolt lay late-Tang finance, warlords and famine, not a straight line." },
          refLine: { zh: "历史参照：约 1.4%（乾隆二十四年山东乡试，4,800 人应考、取 69 人；单省单年，非全国平均）。", en: "Historical reference: c. 1.4% (Shandong, 1759: 4,800 candidates, 69 passes; one province, one year, not a national average)." },
          share: { title: { zh: "会试榜上无名，仍是举人", en: "No name on the metropolitan list; still a juren" }, fact: { zh: "乾隆山东 1759 约 1.4%（4,800 取 69）已中；清代会试无可靠统计（制度剧本）——仍是举人。", en: "Shandong, 1759, c. 1.4% (4,800 for 69): passed. No reliable Qing metropolitan rate exists (institutional script)—still a juren." } },
          note: { zh: "清 profile：会试无可靠统计；本幕为制度剧本与游戏化判定，非历史统计。", en: "Qing profile: no reliable metropolitan statistic exists; this scene is an institutional script with game checks, not historical statistics." }
        },
        "qing-qianlong-jiangnan": {
          body: { zh: "乡试榜上有你，会试榜上没有。你仍是举人——这不是回到原点。乾隆三年（1738）江南乡试 17,000 人取 126 人（约 0.7%）的窄门你已走过；清代会试没有可靠统计，本幕只是制度剧本与游戏化判定，不是历史统计；史料沉默只是没有可复算的通过率，不是说你失败——你仍是举人。", en: "Your name was on the provincial list, not on the metropolitan one. You are still a juren (a provincial graduate)—this is not back to square one. You already came through Jiangnan’s narrow gate in 1738—17,000 candidates for 126 places, about 0.7%. No reliable statistic exists for the Qing metropolitan examination: this scene is an institutional script with game checks, not historical statistics. A silent record only means there is no recomputable pass rate—it does not say you failed; you are still a juren." },
          history: { zh: "本局乡试参照：乾隆三年（1738）江南乡试 17,000 人应试、取 126 人（解额 126），约 0.7%（伍跃 2016 所列案例；苏皖合闱，单考区单年，非全国平均）。清代会试无可靠统计，本作不编；左宗棠三次会试不第，后以举人入仕（《清史稿》）。黄巢“屡举进士不第，遂为盗”出《资治通鉴》卷二五二（唐制，非明清五道门）；落第与起义之间隔着唐末财政、藩镇与灾荒，不是一条直线。", en: "Provincial reference for this run: in 1738, 17,000 candidates sat the Jiangnan provincial examination and 126 passed (quota 126), about 0.7% (a case listed by Wu Yue 2016; Jiangsu–Anhui joint region, one year, not a national average). No reliable statistic exists for the Qing metropolitan examination, and we invent none. Zuo Zongtang failed the metropolitan examination three times and entered office as a juren. The Zizhi Tongjian (juan 252) gives Huang Chao six characters—repeatedly failed the jinshi—then “turned to banditry.” Tang institutions, not the Ming–Qing five gates; and between failure and revolt lay late-Tang finance, warlords and famine, not a straight line." },
          refLine: { zh: "历史参照：约 0.7%（乾隆三年江南乡试，17,000 人应考、取 126 人；苏皖合闱，单考区单年）。", en: "Historical reference: c. 0.7% (Jiangnan, 1738: 17,000 candidates, 126 passes; Jiangsu–Anhui joint region, one year)." },
          share: { title: { zh: "会试榜上无名，仍是举人", en: "No name on the metropolitan list; still a juren" }, fact: { zh: "乾隆江南 1738 约 0.7%（17,000 取 126）已中；清代会试无可靠统计（制度剧本）——仍是举人。", en: "Jiangnan, 1738, c. 0.7% (17,000 for 126): passed. No reliable Qing metropolitan rate exists (institutional script)—still a juren." } },
          note: { zh: "清 profile：会试无可靠统计；本幕为制度剧本与游戏化判定，非历史统计。", en: "Qing profile: no reliable metropolitan statistic exists; this scene is an institutional script with game checks, not historical statistics." }
        }
      },
      qingLabel: { zh: "制度剧本·游戏化结果；清代会试无可靠录取率。", en: "Institutional script with game checks; no reliable Qing metropolitan rate exists." },
      mingLabel: { zh: "有据参照：会试洪武至万历中平均约 8.6%（时段平均，非单科）；判定为游戏化。", en: "Documented reference: c. 8.6% average, Hongwu to mid-Wanli (a period average, not one sitting); the check is a game convention." },
      reviewCard: {
        zh: "你仍是举人；这只是会试一关。会试落第不是乡试落第，也不是“回到原点”。",
        en: "You are still a juren; this was only the metropolitan gate. Failing it is not failing the provincial examination, nor returning to the start."
      },
      evidence: {
        kind: "mixed",
        note: { zh: "会试制度与明 8.6% 有据；清代会试无据；黄巢引文与因果边界按 brief；判定与数值游戏化；明/清与各考区参照见 variants。", en: "The metropolitan institution and the Ming 8.6% are documented; the Qing has no reliable figure; Huang Chao’s quotation and causal limits follow the brief; checks and numbers are game conventions; Ming/Qing and regional references are in variants." }
      }
    },
    {
      id: "jinshi",
      seal: "进士",
      bonus: 85,
      tone: "jinshi",
      name: { zh: "进士", en: "Jinshi" },
      tagline: { zh: "名字写进了金榜", en: "A name written into the Golden List" },
      body: {
        zh: "会试中式，你成了贡士；殿试不黜落、只排名——你已是进士，只是名次未定。金榜给了你起点，却没有规定终点；春风得意是片刻，不是全部。",
        en: "You passed the metropolitan examination and became a gongshi (a metropolitan graduate); at the palace examination no one is eliminated, only ranked—you are a jinshi now, your class still to be set. The Golden List gave you a starting point; it did not prescribe the ending. The spring breeze is a moment, not a life."
      },
      history: {
        zh: "殿试不黜落、只排名，自北宋嘉祐二年（1057）起，明清沿之；分三甲，一甲三名。孟郊四十六岁登进士第，一生寒素，官位不高；张謇 1894 状元后转向实业与教育。",
        en: "Since 1057 the palace examination has ranked rather than eliminated; the Ming and Qing kept the rule, dividing jinshi into three classes with three in the first. Meng Jiao passed at forty-six, lived plainly and held minor posts; Zhang Jian, zhuangyuan in 1894, turned to industry and education."
      },
      sources: ["dianshi-rank", "mengjiao", "mengjiao-bio", "zhangjian"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: { zh: "殿试不黜落、只排名有据；二甲/三甲与名次由表现分与殿试短幕决定，为游戏化；清 profile 为制度剧本。", en: "Ranking without elimination is documented; the class and rank come from performance and the palace scene, game conventions; the Qing stretch is an institutional script." },
      people: ["mengjiao", "zhangjian"],
      share: {
        title: { zh: "名字写进了金榜", en: "A name written into the Golden List" },
        fact: { zh: "殿试不黜落、只排名：参加殿试的贡士都成为进士。", en: "The palace examination ranks without eliminating: every gongshi who sits becomes a jinshi." }
      },
      qingLabel: { zh: "制度剧本·游戏化结果；清代会试/殿试无可靠录取率；殿试不黜落、只排名有据。", en: "Institutional script with game checks; no reliable Qing metropolitan or palace rate exists; ranking without elimination is documented." },
      mingLabel: { zh: "有据参照：会试约 8.6%（时段平均）；殿试不黜落、只排名。", en: "Documented reference: metropolitan c. 8.6% (period average); the palace examination ranks without eliminating." },
      evidence: {
        kind: "mixed",
        note: { zh: "“殿试不黜落”是制度事实，不是“容易”；进士不等于高官；不写“从此飞黄腾达”。", en: "Ranking without elimination is an institutional fact, not “easy”; a jinshi is not a high office; no “happily ever after” is promised." }
      }
    },
    {
      id: "yijia",
      seal: "一甲",
      bonus: 100,
      tone: "jinshi",
      name: { zh: "一甲 · 榜眼/探花", en: "First Class — Bangyan or Tanhua" },
      tagline: { zh: "金榜最前面的一列", en: "The foremost row of the Golden List" },
      body: {
        zh: "一甲三名：状元、榜眼、探花——你在最前面的一列里。金榜是最高刻度，却不是终点；它给了你起点，后面的路仍要自己走。这是被放大的个体，不是统计样本。",
        en: "Three names stand in the first class—zhuangyuan, bangyan, tanhua—and you are among them. The list is the highest scale, not the destination; it gave you a starting point, and the road after is yours to walk. This is an amplified individual, not a statistical sample."
      },
      history: {
        zh: "商辂宣德十年浙江乡试第一，正统十年会试、殿试皆第一——旧史称三试第一者仅一人；明代另有黄观三试第一之说，靖难后被除名。文天祥 1256 状元，宋亡起兵抗元。金榜给起点，人把它走成另一种结局。",
        en: "Shang Lu took first place in the 1435 Zhejiang provincial examination and first in both the 1445 metropolitan and palace examinations; the old histories call him the only man to take first in all three—though Huang Guan is also said to have done so before being purged after the Jingnan war. Wen Tianxiang, zhuangyuan in 1256, raised troops against the Yuan when the Song fell."
      },
      sources: ["mingshi-shanglu", "sinica-shanglu", "huang-guan", "songshi-wentianxiang"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: { zh: "一甲三名与人物有据；名次由表现分与殿试短幕决定，为游戏化；不设“一甲概率”；清 profile 为制度剧本。", en: "The first class of three and the figures are documented; the rank comes from performance and the palace scene, game conventions; no “first-class probability” is set; the Qing stretch is an institutional script." },
      people: ["shanglu", "wentianxiang"],
      share: {
        title: { zh: "一甲 · 金榜最前面的一列", en: "First class — the foremost row of the Golden List" },
        fact: { zh: "一甲三名：状元、榜眼、探花；殿试只排名、不黜落。", en: "Three in the first class—zhuangyuan, bangyan, tanhua; the palace examination ranks without eliminating." }
      },
      qingLabel: { zh: "制度剧本·游戏化结果；清代会试/殿试无可靠录取率；一甲为游戏化排名，无概率。", en: "Institutional script with game checks; no reliable Qing metropolitan or palace rate exists; the first class is a game ranking with no probability." },
      mingLabel: { zh: "有据参照：会试约 8.6%（时段平均）；殿试不黜落、只排名；一甲为游戏化排名，无概率。", en: "Documented reference: metropolitan c. 8.6% (period average); the palace examination ranks without eliminating; the first class is a game ranking with no probability." },
      evidence: {
        kind: "mixed",
        note: { zh: "不设“一甲概率”；旧史称与黄观并提；不虚构殿试细节或皇帝评语。", en: "No “first-class probability”; “the old histories say” is paired with Huang Guan; no palace details or imperial remarks are invented." }
      }
    },
    {
      id: "zhuangyuan",
      seal: "状元",
      bonus: 100,
      tone: "win",
      name: { zh: "状元", en: "Zhuangyuan" },
      tagline: { zh: "金榜最高处，也只是起点", en: "The summit of the list is only a starting point" },
      body: {
        zh: "殿试一甲第一名——状元。金榜给了你最高的刻度，却没有替你写后面的路。这是被放大的个体，不是统计样本；状元不是 0.94% 的抽签结果——0.94% 是乡试的估算——而是被游戏化放大的排名。",
        en: "First in the first class at the palace examination—zhuangyuan. The list gave you its highest mark; it did not script the rest. This is an amplified individual, not a statistical sample. The zhuangyuan is not the fruit of a 0.94% draw—that figure estimates the provincial gate—but a ranking the game has amplified."
      },
      history: {
        zh: "文天祥 1256 状元，宋亡起兵抗元；刘春霖 1904 甲辰科状元，中国最后一位状元，一年后科举废止；1904 大金榜横 1636 厘米、纵 86 厘米，满汉合璧，2005 年入选《世界记忆名录》。",
        en: "Wen Tianxiang was zhuangyuan in 1256 and raised troops against the Yuan when the Song fell. Liu Chunlin was zhuangyuan in 1904, the last in Chinese history; a year later the examinations were abolished. The 1904 Grand Golden List measures 1,636 by 86 cm, in Manchu and Chinese, and entered the Memory of the World Register in 2005."
      },
      sources: ["songshi-wentianxiang", "ntmofa-liu", "fhac", "edict1905"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: { zh: "殿试只排名、1904 大金榜与人物有据；状元由表现分与殿试短幕决定，为游戏化排名，无概率；清 profile 为制度剧本。", en: "Ranking without elimination, the 1904 list and the figures are documented; the zhuangyuan is decided by performance and the palace scene, a game ranking with no probability; the Qing stretch is an institutional script." },
      people: ["wentianxiang", "liuchunlin"],
      share: {
        title: { zh: "状元 · 金榜最高处，也只是起点", en: "Zhuangyuan — the summit of the list is only a start" },
        fact: { zh: "殿试只排名；每科状元一名。1904 年甲辰科后，科举废止。", en: "The palace examination only ranked; one zhuangyuan per sitting. After 1904, the examinations were abolished." }
      },
      qingLabel: { zh: "制度剧本·游戏化结果；清代会试/殿试无可靠录取率；状元为游戏化排名，无概率。", en: "Institutional script with game checks; no reliable Qing metropolitan or palace rate exists; the zhuangyuan is a game ranking with no probability." },
      mingLabel: { zh: "有据参照：会试约 8.6%（时段平均）；殿试不黜落、只排名；状元为游戏化排名，无概率。", en: "Documented reference: metropolitan c. 8.6% (period average); the palace examination ranks without eliminating; the zhuangyuan is a game ranking with no probability." },
      evidence: {
        kind: "mixed",
        note: { zh: "不设“状元率”；不写“人生巅峰”；不把 1904 大金榜当作其他科或乡试榜；“被放大的个体，不是统计样本”为口径句。", en: "No “zhuangyuan probability”; no “summit of life”; the 1904 list is not used for other sittings or the provincial list; “an amplified individual, not a statistical sample” is the framing sentence." }
      }
    }
  ],
  people: [
    {
      id: "pusongling",
      kind: "outside",
      seal: "外",
      name: { zh: "蒲松龄", en: "Pu Songling" },
      era: { zh: "清 · 1640–1715", en: "Qing · 1640–1715" },
      role: { zh: "小说家 · 《聊斋志异》作者", en: "Novelist; author of Liaozhai Zhiyi" },
      story: {
        zh: "十九岁在县、府、道试名列第一，成为生员；此后屡试不第；七十一岁循例成为岁贡生（“援例”意为援引成例，非捐纳）。考场没有给他举人的名分，他却在《聊斋志异》里写下另一份名单，又借《王子安》把考生入场到落第的七种神情写得比任何统计都细。这不是“落榜后立刻写出名著”的爽文；只是他没有让榜外成为全部。",
        en: "At nineteen he placed first in the county, prefectural and circuit-level tests and became a shengyuan; afterwards he failed the higher examinations again and again, becoming a gongsheng under the regular rule only at seventy-one (the “precedent” route, not purchase). The hall gave him no juren’s name; in Liaozhai Zhiyi he wrote another list, and in “Prince An” seven likenesses of a candidate from the gate to failure—finer than any statistic. This is not a tale of instant fame after failure; he simply did not let the outside of the list become the whole of him."
      },
      sources: ["wu2016", "bjdclib-pusongling", "njiemuseum-shihua"]
    },
    {
      id: "xuwei",
      kind: "outside",
      seal: "外",
      name: { zh: "徐渭", en: "Xu Wei" },
      era: { zh: "明 · 1521–1593", en: "Ming · 1521–1593" },
      role: { zh: "书画家、诗人 · 幕僚", en: "Painter, calligrapher, poet; adviser" },
      story: {
        zh: "袁宏道《徐文长传》说他“然数奇，屡试辄蹶”——屡应乡试不第，后来入胡宗宪幕；幕主倒台后，他的人生急转直下，却以书画与诗文名世。考场没有收下他，后世却把他写进了另一部艺术史。这不是“落第就一定能成就艺术”的保证；多数落第者没有留下名字。",
        en: "Yuan Hongdao’s “Biography of Xu Wenchang” says his luck was poor and that he stumbled at every examination: he failed the provincial examination repeatedly, then served on Hu Zongxian’s staff. After his patron fell, his life collapsed, yet he became famous as a painter, calligrapher and writer. The hall did not take him in; later ages wrote him into another history—of art. This is no guarantee that failure produces art; most who failed left no name."
      },
      sources: ["yuan-hongdao-xuwei"]
    },
    {
      id: "huangchao",
      kind: "outside",
      seal: "外",
      name: { zh: "黄巢", en: "Huang Chao" },
      era: { zh: "唐 · 9 世纪", en: "Tang · 9th century" },
      role: { zh: "唐末起义领袖（唐制 · 非明清五道门）", en: "Late-Tang rebel leader (Tang institutions, not the Ming–Qing five gates)" },
      story: {
        zh: "《资治通鉴》卷二五二只用六个字记下他的科举经历：“屡举进士不第”，随后是“遂为盗”。后来他成为唐末起义的领袖，攻入长安。唐代进士科不是明清的五道门；落第与起义之间，还隔着唐末的财政、藩镇与灾荒，不是一条简单的因果线。",
        en: "The Zizhi Tongjian (juan 252) records his examinations in six Chinese characters—“repeatedly failed the jinshi”—then adds, “and turned to banditry.” He later became a rebel leader at the end of the Tang and entered Chang’an. The Tang jinshi is not the Ming–Qing five gates; between failure and rebellion lay late-Tang finance, warlords and famine—not a simple causal line."
      },
      sources: ["zizhitongjian"]
    },
    {
      id: "zuozongtang",
      kind: "outside",
      seal: "外",
      name: { zh: "左宗棠", en: "Zuo Zongtang" },
      era: { zh: "清 · 1812–1885", en: "Qing · 1812–1885" },
      role: { zh: "晚清重臣 · 收复新疆、兴办洋务", en: "Late-Qing statesman; recovered Xinjiang, promoted modern industry" },
      story: {
        zh: "他三次会试不第，后以举人身份入仕；后来收复新疆、兴办洋务，成为晚清重臣。金榜上没有他的名字，历史的版图上却有。但这不是“落榜更好”的证明：左宗棠只有一个，大多数落榜者没有留下名字——他中过举人，落第的是会试。",
        en: "He failed the metropolitan examination three times and entered office as a juren; he later recovered Xinjiang and promoted modern industry, becoming a leading late-Qing statesman. His name is not on the Golden List; it is on the map. But this is not proof that failure is better: there was only one Zuo Zongtang, and most who failed left no name. He had already passed the provincial examination; it was the metropolitan gate he failed."
      },
      sources: ["qingshigao-zuozongtang"]
    },
    {
      id: "hongxiuquan",
      kind: "outside",
      seal: "外",
      name: { zh: "洪秀全", en: "Hong Xiuquan" },
      era: { zh: "清 · 1814–1864", en: "Qing · 1814–1864" },
      role: { zh: "太平天国运动领袖", en: "Leader of the Taiping movement" },
      story: {
        zh: "约 1830 年至 1843 年（首试年另有 1827/1828 说），他四次赴广州应童试（府试），都没有考中生员，终生为童生。后来他发动太平天国运动，成为晚清规模最大的内战领袖。落榜只是他漫长道路上的一个节点，远不是全部解释；而且——他落的是童试，不是乡试。",
        en: "Between about 1830 and 1843 (some date the first attempt to 1827 or 1828) he went to Guangzhou four times to sit the entry-level prefectural test, never became a shengyuan, and remained a tongsheng all his life. He later led the Taiping movement, the greatest civil war of the late Qing. Failure was one node in a long road, far from the whole explanation—and it was the entry test he failed, not the provincial examination."
      },
      sources: ["hong-xiuquan"]
    },
    {
      id: "mengjiao",
      kind: "gold",
      seal: "第",
      name: { zh: "孟郊", en: "Meng Jiao" },
      era: { zh: "唐 · 751–814", en: "Tang · 751–814" },
      role: { zh: "进士 · 诗人，《登科后》作者", en: "Jinshi; poet, author of “After Passing the Examination”" },
      story: {
        zh: "贞元十二年（796）登进士第，时年四十六；《登科后》传统上认为作于此时：“春风得意马蹄疾，一日看尽长安花”。那是成功者的时间感；但他一生寒素，官位不高——“春风得意”是片刻，不是全部。",
        en: "He passed the jinshi in 796 at the age of forty-six; tradition dates “After Passing the Examination” to this moment: “Elated by the spring breeze, my horse’s hooves fly; in a single day I see all of Chang’an’s flowers.” That is the time-sense of success—but he lived plainly and held minor posts all his life. The spring breeze was a moment, not a life."
      },
      sources: ["mengjiao", "mengjiao-bio"]
    },
    {
      id: "zhangjian",
      kind: "gold",
      seal: "第",
      name: { zh: "张謇", en: "Zhang Jian" },
      era: { zh: "清–民国 · 1853–1926", en: "Qing–Republic · 1853–1926" },
      role: { zh: "状元 · 实业家、教育家", en: "Zhuangyuan; industrialist and educator" },
      story: {
        zh: "光绪二十年（1894）中状元。早年他冒籍如皋应童试，被揭发后几乎破产，最终拨回南通——冒籍是定例所禁的险路，不是捷径。中状元后，他没有把自己限在官场，而把大量精力投向实业与教育，成为近代实业家、教育家。金榜给了他起点，他用它做了另一件事。",
        en: "Zhuangyuan in 1894. As a youth he registered fraudulently in Rugao for the entry tests; exposed, he was nearly ruined before being returned to Nantong—fraudulent registration was a forbidden and dangerous road, never a shortcut. After taking first place he did not confine himself to office but poured much of his energy into industry and education. The list gave him a platform; he used it for something else."
      },
      sources: ["zhangjian", "njiemuseum-shihua"]
    },
    {
      id: "shanglu",
      kind: "gold",
      seal: "第",
      name: { zh: "商辂", en: "Shang Lu" },
      era: { zh: "明 · 1414–1486（宣德十年解元，正统十年三元）", en: "Ming · 1414–1486 (first in the provincial examination 1435; first in all three 1445)" },
      role: { zh: "三元及第 · 乡试、会试、殿试皆第一", en: "First in all three: provincial, metropolitan and palace" },
      story: {
        zh: "宣德十年（1435）浙江乡试第一，正统十年（1445）会试、殿试皆第一——旧史称“终明之世，三试第一者，辂一人而已”。明代另有黄观三试第一之说（1390 解元，1391 会元、状元），靖难后被除名。金榜给了商辂最高的刻度，却没有替他写好之后的仕途起落。",
        en: "First in the 1435 Zhejiang provincial examination and first in both the 1445 metropolitan and palace examinations—the old histories call him the only man in the Ming to take first in all three. Another Ming figure, Huang Guan, is also said to have done so (first in the provincial examination in 1390, first in the metropolitan and palace examinations in 1391), before being purged after the Jingnan war. The list gave Shang Lu its highest mark; it did not script what followed in office."
      },
      sources: ["mingshi-shanglu", "sinica-shanglu", "huang-guan"]
    },
    {
      id: "wentianxiang",
      kind: "gold",
      seal: "第",
      name: { zh: "文天祥", en: "Wen Tianxiang" },
      era: { zh: "南宋 · 宝祐四年（1256）", en: "Southern Song · 1256" },
      role: { zh: "状元 · 宋末抗元者", en: "Zhuangyuan; resistance leader" },
      story: {
        zh: "宝祐四年殿试第一。宋亡之际，他散尽家财起兵抗元，兵败被执，始终不肯降——金榜给了他一个起点，他把它走成了另一种结局。",
        en: "First in the 1256 palace examination. When the Song fell, he raised troops against the Yuan at his own expense, was captured, and refused to surrender—the list gave him a starting point; he turned it into a different kind of ending."
      },
      sources: ["songshi-wentianxiang"]
    },
    {
      id: "liuchunlin",
      kind: "gold",
      seal: "第",
      name: { zh: "刘春霖", en: "Liu Chunlin" },
      era: { zh: "清 · 光绪三十年（1904）", en: "Qing · examination year 1904" },
      role: { zh: "末科状元 · 中国最后一位状元", en: "Last zhuangyuan in Chinese history" },
      story: {
        zh: "光绪三十年甲辰科状元，也是中国历史上最后一位状元。一年之后，延续约一千三百年的科举被废止；他的名字，成了金榜的最后一页。",
        en: "Zhuangyuan of the 1904 jiachen examination—the last zhuangyuan in Chinese history. A year later the examination, roughly 1,300 years old, was abolished; his name became the last page of the Golden List."
      },
      sources: ["ntmofa-liu", "fhac", "edict1905"]
    },
    {
      id: "blank-page",
      kind: "blank",
      seal: "缺",
      name: { zh: "空白页 · 无名者", en: "The Blank Page" },
      era: { zh: "任何一科", en: "Any sitting" },
      role: { zh: "档案里没有留下名字的人", en: "Those whose names never entered the record" },
      story: {
        zh: "落榜者的卷子几乎都被时间抹掉了。能读到的朱卷，大多是成功者的档案；《清代朱卷集成》收录的 8,235 份朱卷（据张杰统计；另有 8,364 种之说），是从这条链里留下来的少数。大多数落榜者没有留下名字。这一页不编造姓名——它只提醒你：空白也是史料。",
        en: "The papers of those who failed were largely erased by time. Most surviving vermilion copies are the archives of the successful; the 8,235 copies in Qingdai Zhujuan Jicheng (清代朱卷集成; Zhang Jie’s count—another estimate gives 8,364 entries) are the few that came down this chain. Most who failed left no name at all. This page invents no name—it only reminds you that blankness, too, is evidence."
      },
      sources: ["zhujuan", "shang-yanliu"]
    }
  ],
  poti: [
    /* ---------------- 浙江 · 道光（主打磨）：第一、二场用道光二年真题；第三场据策问题旨拟题 ---------------- */
    {
      id: "zj-s1",
      profiles: ["qing-daoguang-zhejiang"],
      session: 1,
      kind: "poti",
      prompt: { zh: "巍巍乎，舜禹之有天下也，而不与焉。", en: "How lofty: Shun and Yu held all under heaven, and yet did not take it as their own." },
      note: {
        zh: "道光二年壬午科浙江乡试首场四书题（林则徐《壬午日记》释读）。题出《论语·泰伯》。题眼在“不与”：宜从“有天下而不居其有”处落笔，忌直赞舜禹功德，也忌把“不与”解成“与天下共之”。句块、等第与朱批为游戏化。",
        en: "First four-book question, Zhejiang provincial examination of 1822 (Lin Zexu’s diary, as read by the Lin Zexu Memorial), from the Analects (Tai Bo). The pivot is 不与, “not taking it as one’s own”: open from holding all under heaven without possessing it. Do not merely praise Shun and Yu, and do not turn 不与 into “sharing it with all.” Blocks, grades and comments are game conventions."
      },
      blocks: [
        { id: "a", text: { zh: "有天下而不与，惟其不有", en: "Holding all under heaven yet not claiming it as his own: because he did not possess it" }, tier: "best" },
        { id: "b", text: { zh: "舜禹之德，巍巍乎大哉", en: "The virtue of Shun and Yu—how lofty and great" }, tier: "bad", why: { zh: "直解题面“巍巍”，只作颂圣，落了“不与”的题眼。", en: "It glosses 巍巍 and only praises, losing the pivot 不与." } },
        { id: "c", text: { zh: "舜禹之有天下，而不以自有", en: "Shun and Yu held all under heaven and did not count it their own" }, tier: "ok" },
        { id: "d", text: { zh: "不私其有，故能成其大", en: "Not claiming it as private, they could make it great" }, tier: "best" },
        { id: "e", text: { zh: "有天下者，当与天下共之", en: "Whoever holds all under heaven should share it with all" }, tier: "bad", why: { zh: "把“不与”解反了：题旨是不居其有，不是“与天下共之”。", en: "It reverses 不与: the point is not claiming it, not “sharing it.”" } },
        { id: "f", text: { zh: "圣人之有天下，为天下耳", en: "The Sage held all under heaven for the sake of all" }, tier: "ok" }
      ],
      feedback: {
        upper: { zh: "破得含蓄：抓住“不与”二字，从“不私其有”处落笔，不落颂圣套语。上等。", en: "A subtle opening: it seizes 不与 and works from “not claiming it as private,” avoiding stock praise. Upper grade." },
        middle: { zh: "意思不差，但只是把题面换了个说法，未把“不与”的一层转折破透。中等。", en: "Not wrong, but it only paraphrases the prompt and leaves the turn in 不与 unopened. Middle grade." },
        lower: { zh: "离题：题眼在“不与”，你却在颂功德，或说成“与天下共之”，正好反了。下等。", en: "Off the theme: the pivot is 不与, yet you praise merits or say “share it with all,” which reverses it. Lower grade." }
      },
      evidence: {
        kind: "mixed",
        refs: ["lin-zexu-rinwu", "fhac-bagu"],
        note: { zh: "题面为道光二年壬午科浙江乡试首场四书题之一（林则徐《壬午日记》释读）；破题体例见一史馆《八股文》；句块、等第与朱批为游戏化。", en: "The prompt is one of the 1822 Zhejiang first-session four-book questions (Lin Zexu’s diary, as read); the opening convention follows the First Historical Archives’ account; blocks, grades and comments are game conventions." }
      },
      sources: ["lin-zexu-rinwu", "fhac-bagu"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: { zh: "题面为道光二年真题；句块、等第与朱批为游戏化。", en: "The prompt is a documented 1822 question; blocks, grades and comments are game conventions." },
      source: "lin-zexu-rinwu"
    },
    {
      id: "zj-s2",
      profiles: ["qing-daoguang-zhejiang"],
      session: 2,
      kind: "poti",
      prompt: { zh: "忠恕违道不远。", en: "Loyalty and reciprocity do not stand far from the Way." },
      note: {
        zh: "四书题（据道光二年壬午科浙江乡试首场题之二，林则徐《壬午日记》释读）；本作用于第二场作破题练习——第二场原为五经题五道，此非第二场原题。题出《中庸》：“忠恕违道不远，施诸己而不愿，亦勿施于人。”题眼在“违道不远”：忠恕是求道之方，去道不远，却不可说“忠恕便是道”。句块、等第与朱批为游戏化。",
        en: "A four-book question (the second of the 1822 Zhejiang first-session questions, from Lin Zexu’s diary as read), used here as a second-session opening exercise—the historical second session asked five classics questions, so this is not its original prompt. From the Doctrine of the Mean: “Loyalty and reciprocity are not far from the Way; do not do to others what you would not have done to yourself.” The pivot is 违道不远: loyalty and reciprocity are a method that comes close to the Way, not the Way itself. Blocks, grades and comments are game conventions."
      },
      blocks: [
        { id: "a", text: { zh: "忠恕非道，而违道不远", en: "Loyalty and reciprocity are not the Way, yet stand not far from it" }, tier: "best" },
        { id: "b", text: { zh: "忠恕即道，无待他求", en: "Loyalty and reciprocity are the Way; nothing else is needed" }, tier: "bad", why: { zh: "说过头了：题面说“违道不远”，不是“即是道”。", en: "It overstates: the prompt says “not far from the Way,” not “is the Way.”" } },
        { id: "c", text: { zh: "忠恕者，求道之方也", en: "Loyalty and reciprocity are the method of seeking the Way" }, tier: "ok" },
        { id: "d", text: { zh: "即忠恕以求道，道不远矣", en: "Seek the Way through loyalty and reciprocity, and it is not far" }, tier: "best" },
        { id: "e", text: { zh: "忠恕之道，可以治天下", en: "The way of loyalty and reciprocity can govern the realm" }, tier: "bad", why: { zh: "泛论功效，离开“违道不远”的题旨。", en: "It drifts into effects and leaves the theme “not far from the Way.”" } },
        { id: "f", text: { zh: "尽己推己，去道不远", en: "Fulfilling oneself and extending oneself to others, one is not far from the Way" }, tier: "ok" }
      ],
      feedback: {
        upper: { zh: "破得准：把忠恕放在“求道之方”的位置上，既不拔高为道，也不贬低为器。上等。", en: "Precise: it places loyalty and reciprocity as a method—neither inflated into the Way itself nor reduced to a tool. Upper grade." },
        middle: { zh: "意思近是，但未点出“方”与“道”的分寸，“不远”二字轻轻滑过。中等。", en: "Close, but it misses the distance between method and Way, and lets “not far” slip past. Middle grade." },
        lower: { zh: "离题：或把忠恕直接说成道，或泛论治天下，都没有接住“违道不远”。下等。", en: "Off the theme: either it makes loyalty and reciprocity the Way itself, or it talks of governing; neither answers “not far from the Way.” Lower grade." }
      },
      evidence: {
        kind: "mixed",
        refs: ["lin-zexu-rinwu", "fhac-bagu"],
        note: { zh: "题面为道光二年壬午科浙江乡试首场四书题之二（林则徐《壬午日记》释读）；本作用于第二场破题练习，第二场原为五经题五道，此非第二场原题；句块、等第与朱批为游戏化。", en: "The prompt is the second of the 1822 Zhejiang first-session four-book questions (Lin Zexu’s diary, as read); it is used here as a second-session opening exercise—the historical second session asked five classics questions, so this is not its original prompt. Blocks, grades and comments are game conventions." }
      },
      sources: ["lin-zexu-rinwu", "fhac-bagu"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: { zh: "题面为道光二年首场四书题之二（用于第二场练习，非第二场原题）；句块、等第与朱批为游戏化。", en: "The prompt is the second 1822 first-session four-book question (used as a second-session exercise, not its original prompt); blocks, grades and comments are game conventions." },
      source: "lin-zexu-rinwu"
    },
    {
      id: "zj-s3",
      profiles: ["qing-daoguang-zhejiang"],
      session: 3,
      kind: "poti",
      prompt: { zh: "问：海塘之修，工巨费繁；子以为当以何为先？", en: "Question: repairing the sea wall is vast in labour and heavy in cost. What should come first?" },
      note: {
        zh: "道光二年壬午科浙江乡试第三场策问五道：经、学校、考课、蚕桑、海塘（林则徐《壬午日记》释读）。此处取“海塘”一意拟作策题，非原题原文。策贵有本末、有实见：先问工程之本，再问经费与民力，忌空言“爱民”。",
        en: "The 1822 Zhejiang third session asked five policy questions: classics, schools, assessment, sericulture and the sea wall (Lin Zexu’s diary, as read). This prompt is composed on the sea-wall theme, not an original question. A policy answer needs root and branch, and practical sense: ask first what the works rest on, then cost and labour—not empty “love of the people.”"
      },
      blocks: [
        { id: "a", text: { zh: "先固塘基，而后计工费", en: "Secure the wall’s foundation first; then reckon labour and cost" }, tier: "best" },
        { id: "b", text: { zh: "海塘之事，惟在爱民", en: "In sea-wall affairs, all lies in loving the people" }, tier: "bad", why: { zh: "空言爱民，不落工程、经费与民力。", en: "Empty love of the people, with no works, cost or labour in view." } },
        { id: "c", text: { zh: "以工代赈，筑塘与安民两得", en: "Use relief works: build the wall and relieve the people at once" }, tier: "best" },
        { id: "d", text: { zh: "修塘以卫田，卫田以安民", en: "Repair the wall to guard the fields, guard the fields to settle the people" }, tier: "ok" },
        { id: "e", text: { zh: "塘成则功在千秋，可缓民力", en: "The wall will stand for ages; the people’s strength can wait" }, tier: "bad", why: { zh: "不顾工费民力，空唱高调，正犯“工巨费繁”之难。", en: "It ignores cost and labour and sings a lofty tune—exactly the difficulty the prompt names." } },
        { id: "f", text: { zh: "择良吏以督塘工", en: "Choose good officials to supervise the sea-wall works" }, tier: "ok" }
      ],
      feedback: {
        upper: { zh: "策有本末：先固基、再计费，或以工代赈，把工程与民生接上。上等。", en: "Root and branch: foundation first, then cost—or relief works that join the wall to the people’s livelihood. Upper grade." },
        middle: { zh: "方向不差，但只及一端，未把“工巨费繁”的难题拆开。中等。", en: "The direction is sound but only one end is touched; the problem of vast labour and heavy cost is not unpacked. Middle grade." },
        lower: { zh: "空言高调，不落工程、经费与民力，正是策问所忌。下等。", en: "Lofty emptiness that lands on neither works, cost nor labour—exactly what a policy question warns against. Lower grade." }
      },
      evidence: {
        kind: "mixed",
        refs: ["lin-zexu-rinwu", "ihp-exam-questions"],
        note: { zh: "第三场策问五道（经、学校、考课、蚕桑、海塘）见林则徐《壬午日记》释读；清乾隆五十二年定三场策问五道；题面为拟题，非原题原文；句块、等第与朱批为游戏化。", en: "The five third-session policy questions (classics, schools, assessment, sericulture, sea wall) are recorded in Lin Zexu’s diary as read; the five-policy-question third session was fixed in 1787; this prompt is composed, not original; blocks, grades and comments are game conventions." }
      },
      sources: ["lin-zexu-rinwu", "ihp-exam-questions"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: { zh: "第三场策问主题为道光二年真题范围；题面、块、等第与朱批为游戏化。", en: "The third-session policy themes are those of the 1822 sitting; the prompt, blocks, grades and comments are game conventions." },
      source: "lin-zexu-rinwu"
    },
    /* ---------------- 江南 · 乾隆三年：拟题（未核到 1738 原题） ---------------- */
    {
      id: "jn-s1",
      profiles: ["qing-qianlong-jiangnan"],
      session: 1,
      kind: "poti",
      prompt: { zh: "学而时习之，不亦说乎？", en: "To learn and to practise it in due time—is that not a joy?" },
      note: {
        zh: "拟题（游戏化，非乾隆三年原题）。题出《论语·学而》。题眼在“时习”与“说”之所由：学而能时习，所得乃入于心，悦由此生；忌只泛言“读书明理”。句块、等第与朱批为游戏化。",
        en: "Composed prompt (game convention, not a 1738 question), from the Analects (Xue Er). The pivot is 时习, “practising in due time,” and where the joy comes from: learning that is practised enters the heart, and joy follows. Do not settle for “reading clarifies principles.” Blocks, grades and comments are game conventions."
      },
      blocks: [
        { id: "a", text: { zh: "学而时习，说生于熟", en: "Learn and practise in time: joy is born of familiarity" }, tier: "best" },
        { id: "b", text: { zh: "学而不厌，斯为君子", en: "Never weary of learning—that is the gentleman" }, tier: "bad", why: { zh: "泛言“学而不厌”，漏掉“时习”与“说”的关窍。", en: "It speaks of never wearying and loses both 时习 and the source of joy." } },
        { id: "c", text: { zh: "学而能习，斯可悦矣", en: "To learn and be able to practise it—then joy follows" }, tier: "ok" },
        { id: "d", text: { zh: "时习不已，所学乃入于心", en: "Practise without ceasing, and what is learned enters the heart" }, tier: "best" },
        { id: "e", text: { zh: "读书明理，自然快乐", en: "Read and understand principle, and happiness comes of itself" }, tier: "bad", why: { zh: "直白说理，落了“时习”的工夫与“说”的来处。", en: "Flat moralising that loses the practice of 时习 and where joy comes from." } },
        { id: "f", text: { zh: "习其所学，日进无已", en: "Practise what one has learned, advancing day by day" }, tier: "ok" }
      ],
      feedback: {
        upper: { zh: "破得切：抓住“时习”的工夫，点出“说”由熟入心生，不空谈读书之乐。上等。", en: "To the point: it seizes the discipline of 时习 and derives joy from practice entering the heart, rather than talking vaguely of the pleasure of reading. Upper grade." },
        middle: { zh: "大意不差，但“时习”与“说”的因果只说到一半。中等。", en: "Broadly right, but the link between timely practice and joy is only half made. Middle grade." },
        lower: { zh: "泛论为学或直白说理，未接住“时习”与“说”的题眼。下等。", en: "It generalises about learning or moralises plainly, missing the pivot of practice and joy. Lower grade." }
      },
      evidence: {
        kind: "game",
        refs: ["fhac-bagu"],
        note: { zh: "拟题，非乾隆三年江南乡试原题（1738 原题未核到）；破题体例见一史馆《八股文》；句块、等第与朱批为游戏化。", en: "A composed prompt, not a 1738 Jiangnan question (the originals were not located); the opening convention follows the First Historical Archives; blocks, grades and comments are game conventions." }
      },
      sources: ["fhac-bagu"],
      label: "game-convention",
      labelParts: ["game-convention"],
      labelNote: { zh: "拟题与判定均为游戏化；不冒充乾隆三年原题。", en: "Composed prompt and grading are game conventions; not claimed as a 1738 question." },
      source: "fhac-bagu"
    },
    {
      id: "jn-s2",
      profiles: ["qing-qianlong-jiangnan"],
      session: 2,
      kind: "poti",
      prompt: { zh: "仁者爱人。", en: "The humane person loves others." },
      note: {
        zh: "拟题（游戏化，非乾隆三年原题）。题出《孟子·离娄下》。题眼在“爱”之实与“仁”之体：仁者之爱有本有施，不是泛泛的慈软；忌只作“爱人如己”一类套语。句块、等第与朱批为游戏化。",
        en: "Composed prompt (game convention, not a 1738 question), from Mencius (Li Lou II). The pivot is the substance of 爱 and the root of 仁: the humane person’s love has a root and an application, not mere softness. Avoid stock phrases such as “love others as yourself.” Blocks, grades and comments are game conventions."
      },
      blocks: [
        { id: "a", text: { zh: "仁者之爱，非徒煦煦", en: "The humane person’s love is not mere warm fondness" }, tier: "best" },
        { id: "b", text: { zh: "爱人如己，天下归仁", en: "Love others as yourself, and the realm turns to humaneness" }, tier: "bad", why: { zh: "套语空泛，未切“仁者”之所以能“爱人”。", en: "A stock phrase; it does not say why the humane person can love others." } },
        { id: "c", text: { zh: "仁者之心，及人而已", en: "The humane person’s heart simply reaches others" }, tier: "ok" },
        { id: "d", text: { zh: "以仁存心，而爱见乎事", en: "Keep humaneness in the heart, and love appears in deeds" }, tier: "best" },
        { id: "e", text: { zh: "仁者，人也，合而言之道也", en: "Humaneness is man; joined, the two make the Way" }, tier: "bad", why: { zh: "掉书袋而离题，未落到“爱人”二字。", en: "A bookish tag that drifts from the phrase “loves others.”" } },
        { id: "f", text: { zh: "爱人者，仁之施也", en: "Loving others is the exercise of humaneness" }, tier: "ok" }
      ],
      feedback: {
        upper: { zh: "破得有味：从“仁之体”说到“爱之施”，把“爱人”落在实事上，不落套语。上等。", en: "With substance: from the root of humaneness to the exercise of love, “loving others” lands in deeds, not cliché. Upper grade." },
        middle: { zh: "方向对，但“仁”与“爱”的体用关系未说清。中等。", en: "Right direction, but the relation of root and exercise between humaneness and love is left unclear. Middle grade." },
        lower: { zh: "或套语、或掉书袋，都未落到“仁者爱人”的实事。下等。", en: "Either stock phrases or bookish tags; neither lands on what “the humane person loves others” means. Lower grade." }
      },
      evidence: {
        kind: "game",
        refs: ["fhac-bagu"],
        note: { zh: "拟题，非乾隆三年江南乡试原题；句块、等第与朱批为游戏化。", en: "A composed prompt, not a 1738 Jiangnan question; blocks, grades and comments are game conventions." }
      },
      sources: ["fhac-bagu"],
      label: "game-convention",
      labelParts: ["game-convention"],
      labelNote: { zh: "拟题与判定均为游戏化。", en: "Composed prompt and grading are game conventions." },
      source: "fhac-bagu"
    },
    {
      id: "jn-s3",
      profiles: ["qing-qianlong-jiangnan"],
      session: 3,
      kind: "poti",
      prompt: { zh: "问：江南漕粮甲于天下，河工、漕运与民力，当何所先？", en: "Question: Jiangnan’s tribute grain leads the realm. Among river works, grain transport and the people’s strength, what comes first?" },
      note: {
        zh: "拟策题（游戏化，非乾隆三年原题）。江南为漕粮重地，乾隆三年在乾隆二十三年（1758）之前，给烛传统仍在；策问宜兼顾河、漕、民力三端，忌只知催科。",
        en: "Composed policy prompt (game convention, not a 1738 question). Jiangnan was the heart of tribute grain; 1738 predates the 1758 deadline, so night candles were still allowed. A policy answer should hold river works, transport and the people’s strength together—not merely press for quotas."
      },
      blocks: [
        { id: "a", text: { zh: "河工与漕运相因，当先治其害", en: "River works and transport are interlocked; remove the harm first" }, tier: "best" },
        { id: "b", text: { zh: "漕运之事，惟在催科", en: "Grain transport is a matter of pressing the quotas" }, tier: "bad", why: { zh: "只知催科，不恤民力，正忘了题中“民力”一端。", en: "It presses quotas without regard for the people’s strength—forgetting one term of the prompt." } },
        { id: "c", text: { zh: "先通漕以济京师，次修河以固漕", en: "Open transport to feed the capital first; then repair the river to secure it" }, tier: "best" },
        { id: "d", text: { zh: "先修河工，漕运自通", en: "Repair the river first, and transport will open of itself" }, tier: "ok" },
        { id: "e", text: { zh: "河工无益，可罢之以省费", en: "River works do no good; abolish them to save money" }, tier: "bad", why: { zh: "因噎废食，不切河、漕相因之实。", en: "It cuts off the nose to spite the face and ignores how river and transport depend on each other." } },
        { id: "f", text: { zh: "恤民力，而后可以言漕", en: "Spare the people’s strength, and then one may speak of transport" }, tier: "ok" }
      ],
      feedback: {
        upper: { zh: "策有次第：把河、漕、民力放在一条链上，先治其害或分缓急，兼及京师与田里。上等。", en: "Ordered policy: river, transport and the people’s strength on one chain—harm first or urgency ranked, with both the capital and the fields in view. Upper grade." },
        middle: { zh: "只及河或漕之一端，民力一端轻轻带过。中等。", en: "It reaches only river or transport, and skims the people’s strength. Middle grade." },
        lower: { zh: "或只知催科，或主张废河工，皆非策问所问。下等。", en: "It either presses quotas or would abolish river works; neither answers the question. Lower grade." }
      },
      evidence: {
        kind: "game",
        refs: ["njiemuseum-shihua", "wu2016"],
        note: { zh: "拟策题（非原题）；江南漕粮、乾隆三年给烛传统与江南贡院为背景；句块、等第与朱批为游戏化。", en: "A composed policy prompt (not original); Jiangnan tribute grain, the pre-1758 candle practice and the Jiangnan hall are background; blocks, grades and comments are game conventions." }
      },
      sources: ["njiemuseum-shihua", "beida-time"],
      label: "game-convention",
      labelParts: ["game-convention"],
      labelNote: { zh: "拟题与判定均为游戏化；不冒充乾隆三年原题。", en: "Composed prompt and grading are game conventions; not claimed as a 1738 question." },
      source: "njiemuseum-shihua"
    },
    /* ---------------- 山东 · 乾隆二十四年：拟题（未核到 1759 原题） ---------------- */
    {
      id: "sd-s1",
      profiles: ["qing-qianlong-shandong"],
      session: 1,
      kind: "poti",
      prompt: { zh: "道之以德，齐之以礼。", en: "Lead them by virtue and order them by ritual." },
      note: {
        zh: "拟题（游戏化，非乾隆二十四年原题）。题出《论语·为政》。题眼在“道/齐”与“德/礼”的次第：德以感之，礼以齐之，本末兼备；忌只言德治而遗礼，或退为严刑峻法。句块、等第与朱批为游戏化。",
        en: "Composed prompt (game convention, not a 1759 question), from the Analects (Wei Zheng). The pivot is the order of 道 and 齐, 德 and 礼: virtue moves, ritual orders—both root and branch. Do not drop ritual for mere virtue, or fall back on harsh law. Blocks, grades and comments are game conventions."
      },
      blocks: [
        { id: "a", text: { zh: "道以德，齐以礼，本末具矣", en: "Lead by virtue, order by ritual: root and branch both present" }, tier: "best" },
        { id: "b", text: { zh: "为政惟在严刑峻法", en: "Government lies in harsh law alone" }, tier: "bad", why: { zh: "与“道之以德，齐之以礼”正相反，是题面所批评的路。", en: "The opposite of the prompt—the very path it criticises." } },
        { id: "c", text: { zh: "德以感之，礼以齐之", en: "Virtue moves them; ritual orders them" }, tier: "best" },
        { id: "d", text: { zh: "导民以德，民自归之", en: "Lead the people by virtue, and they come of themselves" }, tier: "ok" },
        { id: "e", text: { zh: "德者，上之所好而已", en: "Virtue is simply what those above happen to favour" }, tier: "bad", why: { zh: "泛言上之所好，未及“礼”与“齐”的工夫。", en: "It reduces virtue to elite taste and leaves out ritual and ordering." } },
        { id: "f", text: { zh: "德礼兼施，政乃可成", en: "Apply both virtue and ritual, and government can succeed" }, tier: "ok" }
      ],
      feedback: {
        upper: { zh: "破得稳：德与礼、道与齐两两相配，本末分明，不落一偏。上等。", en: "Steady: virtue with ritual, leading with ordering—root and branch clear, no one-sidedness. Upper grade." },
        middle: { zh: "抓住了“德”，却把“礼”与“齐”轻轻放过。中等。", en: "It grasps virtue but lets ritual and ordering slip by. Middle grade." },
        lower: { zh: "或退为严刑峻法，或只说上之所好，都离开了题旨。下等。", en: "Either harsh law or elite taste—both leave the theme behind. Lower grade." }
      },
      evidence: {
        kind: "game",
        refs: ["fhac-bagu"],
        note: { zh: "拟题，非乾隆二十四年山东乡试原题（1759 原题未核到）；句块、等第与朱批为游戏化。", en: "A composed prompt, not a 1759 Shandong question (originals not located); blocks, grades and comments are game conventions." }
      },
      sources: ["fhac-bagu"],
      label: "game-convention",
      labelParts: ["game-convention"],
      labelNote: { zh: "拟题与判定均为游戏化。", en: "Composed prompt and grading are game conventions." },
      source: "fhac-bagu"
    },
    {
      id: "sd-s2",
      profiles: ["qing-qianlong-shandong"],
      session: 2,
      kind: "poti",
      prompt: { zh: "中庸之为德也，其至矣乎！民鲜久矣。", en: "The virtue of the mean—is it not the highest? Rare among the people, and long so." },
      note: {
        zh: "拟题（游戏化，非乾隆二十四年原题）。题出《论语·雍也》。题眼在“至”与“民鲜久矣”：中庸是德之至，不是折中调和；忌把它说成“和稀泥”，也忌与“民鲜久”正相反。句块、等第与朱批为游戏化。",
        en: "Composed prompt (game convention, not a 1759 question), from the Analects (Yong Ye). The pivot is 至, “the highest,” and 民鲜久矣, “rare among the people and long so”: the mean is the summit of virtue, not compromise. Do not call it muddling through, and do not claim it easy. Blocks, grades and comments are game conventions."
      },
      blocks: [
        { id: "a", text: { zh: "中庸非折中，乃德之至", en: "The mean is not compromise, but the summit of virtue" }, tier: "best" },
        { id: "b", text: { zh: "中庸者，和稀泥而已", en: "The mean is merely muddling through" }, tier: "bad", why: { zh: "误解中庸为调和折中，正是题面所叹“民鲜久矣”的反面。", en: "It mistakes the mean for compromise—the very misunderstanding behind “rare among the people.”" } },
        { id: "c", text: { zh: "德至于中庸，无可复加", en: "When virtue reaches the mean, nothing can be added" }, tier: "best" },
        { id: "d", text: { zh: "中庸之德，民鲜能久", en: "The virtue of the mean: few among the people can keep it long" }, tier: "ok" },
        { id: "e", text: { zh: "中庸之道，人人易行", en: "The way of the mean is easy for everyone" }, tier: "bad", why: { zh: "与“民鲜久矣”正相反，把“至”字也说轻了。", en: "It contradicts “rare among the people” and cheapens “the highest.”" } },
        { id: "f", text: { zh: "中道而行，斯为至德", en: "Walking the middle way—that is the highest virtue" }, tier: "ok" }
      ],
      feedback: {
        upper: { zh: "破得正：先把“中庸”从“折中”里救出来，再落到“至”与“鲜久”的感叹上。上等。", en: "Rightly: it rescues the mean from “compromise,” then lands on “highest” and the lament that it is rare. Upper grade." },
        middle: { zh: "知道中庸是至德，却未辨清它并非折中，也未接住“民鲜久矣”。中等。", en: "It knows the mean is highest, but neither distinguishes it from compromise nor answers “rare among the people.” Middle grade." },
        lower: { zh: "把中庸说成和稀泥，或说成人人易行，皆与题旨相背。下等。", en: "Calling it muddling through, or easy for all, contradicts the prompt. Lower grade." }
      },
      evidence: {
        kind: "game",
        refs: ["fhac-bagu"],
        note: { zh: "拟题，非乾隆二十四年山东乡试原题；句块、等第与朱批为游戏化。", en: "A composed prompt, not a 1759 Shandong question; blocks, grades and comments are game conventions." }
      },
      sources: ["fhac-bagu"],
      label: "game-convention",
      labelParts: ["game-convention"],
      labelNote: { zh: "拟题与判定均为游戏化。", en: "Composed prompt and grading are game conventions." },
      source: "fhac-bagu"
    },
    {
      id: "sd-s3",
      profiles: ["qing-qianlong-shandong"],
      session: 3,
      kind: "poti",
      prompt: { zh: "问：东省连岁歉收，备荒之政，当以何为先？", en: "Question: Shandong has had successive poor harvests. In preparing against famine, what comes first?" },
      note: {
        zh: "拟策题（游戏化，非乾隆二十四年原题）。备荒之政，重在平日积储与水利，灾后赈济次之；忌只求祈禳或闭籴禁迁。",
        en: "Composed policy prompt (game convention, not a 1759 question). Preparing against famine rests on stores and water works in ordinary years, with relief after disaster second; avoid mere prayer or banning grain sales and migration."
      },
      blocks: [
        { id: "a", text: { zh: "备荒在平日，不在灾后", en: "Famine preparation belongs to ordinary days, not to the aftermath" }, tier: "best" },
        { id: "b", text: { zh: "荒年之政，惟在祈禳", en: "In lean years, government lies in prayer and sacrifice" }, tier: "bad", why: { zh: "只求祈禳，不及仓廪、水利与赈济，不是实政所先。", en: "Prayer alone, with no granaries, water works or relief, is not practical government’s first concern." } },
        { id: "c", text: { zh: "先积仓储，以工代赈次之", en: "Fill the granaries first; relief works next" }, tier: "best" },
        { id: "d", text: { zh: "广开仓廪，以救凶年", en: "Open the granaries widely to meet bad years" }, tier: "ok" },
        { id: "e", text: { zh: "禁民迁徙，以安乡土", en: "Forbid migration to keep the countryside settled" }, tier: "bad", why: { zh: "闭籴禁迁，往往困民而非救荒。", en: "Closing the markets and forbidding movement traps the people instead of relieving them." } },
        { id: "f", text: { zh: "劝农桑、修水利，以固其本", en: "Encourage farming and sericulture, repair water works: secure the root" }, tier: "ok" }
      ],
      feedback: {
        upper: { zh: "策有本末：平日积储、水利在先，灾后赈济与以工代赈相济，实政不落空言。上等。", en: "Root and branch: ordinary-year stores and water works first, post-disaster relief and relief works after—practical government without empty talk. Upper grade." },
        middle: { zh: "知道要积储或开仓，却未把“平日”与“灾后”的次序说清。中等。", en: "It knows to store or open granaries, but does not order “ordinary days” before “after disaster.” Middle grade." },
        lower: { zh: "只求祈禳或主张闭籴禁迁，皆非备荒实政。下等。", en: "Prayer alone, or closing markets and movement, is not practical famine preparation. Lower grade." }
      },
      evidence: {
        kind: "game",
        refs: ["njiemuseum-shihua", "beida-time"],
        note: { zh: "拟策题（非原题）；乾隆二十三年后未时交卷、山东乡试案例为背景；句块、等第与朱批为游戏化。", en: "A composed policy prompt (not original); the post-1758 deadline and the Shandong case are background; blocks, grades and comments are game conventions." }
      },
      sources: ["xuzeng-kechang", "wu2016"],
      label: "game-convention",
      labelParts: ["game-convention"],
      labelNote: { zh: "拟题与判定均为游戏化；不冒充乾隆二十四年原题。", en: "Composed prompt and grading are game conventions; not claimed as a 1759 question." },
      source: "xuzeng-kechang"
    },
    /* ---------------- 明万历 · 全国平均：拟题（非万历某科原题） ---------------- */
    {
      id: "ming-s1",
      profiles: ["ming-wanli"],
      session: 1,
      kind: "poti",
      prompt: { zh: "民为贵，社稷次之，君为轻。", en: "The people are the most precious; the altars of soil and grain come next; the ruler is the lightest." },
      note: {
        zh: "拟题（游戏化，非万历某科原题）。题出《孟子·尽心下》。题眼在“贵/次/轻”的次第与“民为邦本”：宜从民、社稷、君三者的本末关系落笔；忌直斥君权，也忌把民本窄化为重农。句块、等第与朱批为游戏化。",
        en: "Composed prompt (game convention, not a Wanli sitting), from Mencius (Jin Xin II). The pivot is the order 贵 / 次 / 轻 and the people as the root of the state: open from the relation of people, altars and ruler. Do not simply attack rulership, and do not reduce the people’s priority to farming. Blocks, grades and comments are game conventions."
      },
      blocks: [
        { id: "a", text: { zh: "以民之贵，定社稷君臣之次", en: "By the people’s preciousness, set the order of altars and ruler" }, tier: "best" },
        { id: "b", text: { zh: "君为至尊，民当听命", en: "The ruler is supreme; the people should obey" }, tier: "bad", why: { zh: "与题旨正反，把“君为轻”完全翻了过来。", en: "The reverse of the prompt: it overturns “the ruler is the lightest.”" } },
        { id: "c", text: { zh: "民贵君轻，治道之本", en: "People precious, ruler light: the root of governance" }, tier: "ok" },
        { id: "d", text: { zh: "社稷所以为民，君所以守社稷", en: "The altars exist for the people; the ruler guards the altars" }, tier: "best" },
        { id: "e", text: { zh: "民为贵者，不过重农而已", en: "To prize the people is only to value farming" }, tier: "bad", why: { zh: "把“民为贵”窄化为重农，失了“社稷次之，君为轻”的次第。", en: "It narrows “the people are most precious” to farming and loses the order of altars and ruler." } },
        { id: "f", text: { zh: "民为邦本，本固邦宁", en: "The people are the state’s root; a firm root, a quiet state" }, tier: "ok" }
      ],
      feedback: {
        upper: { zh: "破得有次第：把民、社稷、君三者放在本末上，不空喊民本，也不直斥君权。上等。", en: "Ordered opening: people, altars and ruler set in root and branch—neither empty populism nor direct attack on rulership. Upper grade." },
        middle: { zh: "抓住了“民贵”，却未把“社稷次之、君为轻”的次第说清。中等。", en: "It seizes “people first” but leaves the order of altars and ruler unclear. Middle grade." },
        lower: { zh: "或翻成君尊民卑，或窄化为重农，皆离题旨。下等。", en: "Either ruler-supreme or farming-only; both miss the theme. Lower grade." }
      },
      evidence: {
        kind: "game",
        refs: ["fhac-bagu"],
        note: { zh: "拟题，非万历某科原题（明代乡试原题未核到）；句块、等第与朱批为游戏化。", en: "A composed prompt, not a Wanli sitting (the originals were not located); blocks, grades and comments are game conventions." }
      },
      sources: ["fhac-bagu", "libu-zhi-gao"],
      label: "game-convention",
      labelParts: ["game-convention"],
      labelNote: { zh: "拟题与判定均为游戏化；明洪武十七年成式首场四书义三道为制度背景。", en: "Composed prompt and grading are game conventions; the 1384 Ming statute’s three four-book essays are institutional background." },
      source: "fhac-bagu"
    },
    {
      id: "ming-s2",
      profiles: ["ming-wanli"],
      session: 2,
      kind: "poti",
      prompt: { zh: "君子和而不同，小人同而不和。", en: "The gentleman seeks harmony without uniformity; the small man seeks uniformity without harmony." },
      note: {
        zh: "拟题（游戏化，非万历某科原题）。题出《论语·子路》。题眼在“和/同”之辨：和以义相济，同以私相徇；忌把“和”混同于随声附和，也忌把“不同”误解为争乱。句块、等第与朱批为游戏化。",
        en: "Composed prompt (game convention, not a Wanli sitting), from the Analects (Zi Lu). The pivot is the distinction 和 / 同: harmony joins through rightness, uniformity follows private interest. Do not confuse 和 with echoing others, nor 不同 with quarrelling. Blocks, grades and comments are game conventions."
      },
      blocks: [
        { id: "a", text: { zh: "和本于义，同出于私", en: "Harmony is rooted in rightness; uniformity springs from private interest" }, tier: "best" },
        { id: "b", text: { zh: "和者，随声附和而已", en: "Harmony is merely echoing what others say" }, tier: "bad", why: { zh: "把“和”混同于“同”，正是题面所辨。", en: "It confuses 和 with 同—the very distinction the prompt draws." } },
        { id: "c", text: { zh: "和而不同，君子之量也", en: "Harmony without uniformity: the gentleman’s breadth" }, tier: "ok" },
        { id: "d", text: { zh: "和者以义相济，同者以私相徇", en: "Harmony helps by rightness; uniformity follows private interest" }, tier: "best" },
        { id: "e", text: { zh: "不同则争，争则乱", en: "Difference means contention, and contention means disorder" }, tier: "bad", why: { zh: "把“不同”误解为争乱，与君子“和而不同”正相反。", en: "It takes 不同 for contention, against the gentleman’s “harmony without uniformity.”" } },
        { id: "f", text: { zh: "同而不和，小人之情也", en: "Uniformity without harmony: the small man’s way" }, tier: "ok" }
      ],
      feedback: {
        upper: { zh: "破得清：从“义/私”处辨和同，既不把和当附和，也不把不同当争乱。上等。", en: "Clear: it distinguishes harmony from uniformity through rightness and private interest—neither echoing nor quarrelling. Upper grade." },
        middle: { zh: "能分君子小人，却未点透“和”与“同”在义利上的分别。中等。", en: "It separates gentleman and small man but does not reach the root difference of rightness and private interest. Middle grade." },
        lower: { zh: "把和当附和，或把不同当争乱，都是对题面的误读。下等。", en: "Harmony as echoing, or difference as contention: both misread the prompt. Lower grade." }
      },
      evidence: {
        kind: "game",
        refs: ["fhac-bagu"],
        note: { zh: "拟题，非万历某科原题；句块、等第与朱批为游戏化。", en: "A composed prompt, not a Wanli sitting; blocks, grades and comments are game conventions." }
      },
      sources: ["fhac-bagu", "libu-zhi-gao"],
      label: "game-convention",
      labelParts: ["game-convention"],
      labelNote: { zh: "拟题与判定均为游戏化；明洪武十七年成式第二场论、判、诏诰表为制度背景。", en: "Composed prompt and grading are game conventions; the 1384 Ming statute’s second-session discourse, judgements and edicts are institutional background." },
      source: "fhac-bagu"
    },
    {
      id: "ming-s3",
      profiles: ["ming-wanli"],
      session: 3,
      kind: "poti",
      prompt: { zh: "问：北边告警，饷馈不继；边备与民力，如何两全？", en: "Question: alarms on the northern frontier, supplies running short. How can frontier defence and the people’s strength both be preserved?" },
      note: {
        zh: "拟策题（游戏化，非万历某科原题）。题出“边备”与“民力”两难：宜从足饷而不竭民、寓兵于农、省冗费等处落笔；忌只言增兵、不顾民力，或把二者说成势不两立。句块、等第与朱批为游戏化。",
        en: "Composed policy prompt (game convention, not a Wanli sitting). The tension is frontier defence versus the people’s strength: open from funding the frontier without draining the people, soldiers among the farms, or cutting waste. Do not merely add troops, and do not make the two absolute opposites. Blocks, grades and comments are game conventions."
      },
      blocks: [
        { id: "a", text: { zh: "先足边饷，而不尽竭民力", en: "Fund the frontier first, without draining the people dry" }, tier: "best" },
        { id: "b", text: { zh: "边事惟在增兵，民力可缓", en: "Frontier affairs mean more troops; the people’s strength can wait" }, tier: "bad", why: { zh: "只顾增兵，不顾民力，未答“两全”之问。", en: "Troops only, no regard for the people’s strength; it does not answer “both.”" } },
        { id: "c", text: { zh: "寓兵于农，边备与民力相济", en: "Soldiers among the farms: defence and the people’s strength support each other" }, tier: "best" },
        { id: "d", text: { zh: "择将练兵，省冗费以给边", en: "Choose generals, drill troops, cut waste to fund the frontier" }, tier: "ok" },
        { id: "e", text: { zh: "边备与民力，势不两立", en: "Frontier defence and the people’s strength cannot both stand" }, tier: "bad", why: { zh: "绝对化，正是题问“如何两全”所要破除的。", en: "An absolute the question “how can both be preserved?” asks you to dissolve." } },
        { id: "f", text: { zh: "增戍守，缓征调，以固边圉", en: "Strengthen garrisons, ease conscription, and secure the border" }, tier: "ok" }
      ],
      feedback: {
        upper: { zh: "策能两全：足饷而不竭民，或寓兵于农，把“边”与“民”接成一条线。上等。", en: "Both preserved: fund the frontier without draining the people, or put soldiers among farms, joining frontier and people on one line. Upper grade." },
        middle: { zh: "只及边备或只及民力，未能把两难拆开。中等。", en: "Only defence or only the people; the dilemma is not unpacked. Middle grade." },
        lower: { zh: "或主张增兵不顾民力，或说二者势不两立，都未答“两全”。下等。", en: "Either more troops regardless of the people, or declaring the two incompatible—neither answers “both.” Lower grade." }
      },
      evidence: {
        kind: "game",
        refs: ["libu-zhi-gao", "ming-quota"],
        note: { zh: "拟策题（非万历原题）；明洪武十七年成式第三场经史时务策五道、会试分卷为制度背景；句块、等第与朱批为游戏化。", en: "A composed policy prompt (not a Wanli original); the 1384 statute’s five policy questions and the metropolitan quota system are institutional background; blocks, grades and comments are game conventions." }
      },
      sources: ["libu-zhi-gao", "ming-quota"],
      label: "game-convention",
      labelParts: ["game-convention"],
      labelNote: { zh: "拟题与判定均为游戏化；不冒充万历某科原题。", en: "Composed prompt and grading are game conventions; not claimed as a Wanli question." },
      source: "libu-zhi-gao"
    }
  ],
  taboo: [
    {
      id: "taboo-r0",
      kind: "format",
      profiles: ["*"],
      cycle: 0,
      instruction: {
        zh: "科考草稿里有两处格式之误，另有一处看似可疑、其实合式。点选你有把握的问题（最多 3 处），再请考官过目。",
        en: "In this qualifying-test draft two things break the format; one looks suspicious but is correct. Select what you are sure of (up to 3), then submit."
      },
      flat: "卷首题：【君子喻于利，小人喻于义】。\n破题：君子所喻者义，小人所喻者利；同一喻也，而所喻异焉。\n（【跳过一行，接写次题】。）\n（【卷末小字：涂改一字】）",
      text: [
        { line: 1, segments: [ { t: "卷首题：" }, { t: "君子喻于利，小人喻于义", mark: "real", why: { zh: "题目误写：题纸作“君子喻于义，小人喻于利”，你把义、利抄颠倒了。", en: "Miswritten prompt: the paper reads “the gentleman understands right; the small man understands profit,” but you have reversed right and profit." }, fix: { zh: "照题纸改回“君子喻于义，小人喻于利”", en: "Restore the prompt as printed: right for the gentleman, profit for the small man" } }, { t: "。" } ] },
        { line: 2, segments: [ { t: "破题：君子所喻者义，小人所喻者利；同一喻也，而所喻异焉。" } ] },
        { line: 3, segments: [ { t: "（" }, { t: "跳过一行，接写次题", mark: "real", why: { zh: "越幅：答题跳行、不依格接写，受卷官核对时可贴出。", en: "Overrun: you skip a line and start the next question out of order; receiving officers check for this and may post you out." }, fix: { zh: "依格逐行接写，不跳行", en: "Write line by line within the ruled grid" } }, { t: "。）" } ] },
        { line: 4, segments: [ { t: "（" }, { t: "卷末小字：涂改一字", mark: "decoy", why: { zh: "已按例在卷末注明涂改，不误。", en: "The correction is noted at the end of the paper as required; no fault." } }, { t: "）" } ] }
      ],
      issues: [
        { token: "君子喻于利，小人喻于义", why: { zh: "题目误写：题纸作“君子喻于义，小人喻于利”，你把义、利抄颠倒了。", en: "Miswritten prompt: the paper reads “the gentleman understands right; the small man understands profit,” but you have reversed right and profit." }, reason: { zh: "题目误写：题纸作“君子喻于义，小人喻于利”，你把义、利抄颠倒了。", en: "Miswritten prompt: the paper reads “the gentleman understands right; the small man understands profit,” but you have reversed right and profit." }, fix: { zh: "照题纸改回“君子喻于义，小人喻于利”", en: "Restore the prompt as printed: right for the gentleman, profit for the small man" }, penalty: 4 },
        { token: "跳过一行，接写次题", why: { zh: "越幅：答题跳行、不依格接写，受卷官核对时可贴出。", en: "Overrun: you skip a line and start the next question out of order; receiving officers check for this and may post you out." }, reason: { zh: "越幅：答题跳行、不依格接写，受卷官核对时可贴出。", en: "Overrun: you skip a line and start the next question out of order; receiving officers check for this and may post you out." }, fix: { zh: "依格逐行接写，不跳行", en: "Write line by line within the ruled grid" }, penalty: 4 }
      ],
      decoys: [
        { token: "卷末小字：涂改一字", reason: { zh: "已按例在卷末注明涂改，不误。", en: "The correction is noted at the end of the paper as required; no fault." }, why: { zh: "已按例在卷末注明涂改，不误。", en: "The correction is noted at the end of the paper as required; no fault." } }
      ],
      explain: {
        zh: "科考草稿只查格式：题目要照题纸一字不差；答题依格接写，不跳行越幅；涂改须在卷末注明——已注明的不算错。",
        en: "This qualifying-test draft is checked for format only: copy the prompt exactly; write within the grid without skipping lines; note corrections at the end—a noted correction is not a fault."
      },
      assistHint: { zh: "本轮检查：题目是否照题纸；有无跳行越幅；涂改是否已注明。", en: "This round checks: prompt copied exactly; no skipped lines; corrections noted." },
      evidence: {
        kind: "mixed",
        refs: ["njiemuseum-shihua", "lin-zexu-rinwu"],
        note: { zh: "格式/违式为游戏化题面，参照受卷官核对题目、越幅、曳白、污卷、挖补（江南贡院史话；林则徐记贴出）；具体行款细则待核条例原文；不涉御讳字。", en: "Format questions are game-composed, drawing on receiving officers’ checks (prompt, overrun lines, blanks, blots, patching; the Nanjing hall account and Lin Zexu’s posted-out lists). Exact rules await the statutes; no imperial naming-taboo characters are used." }
      },
      sources: ["njiemuseum-shihua", "lin-zexu-rinwu"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: { zh: "受卷官核对越幅、曳白、漏写、污卷、挖补等有据（林则徐记贴出、江南贡院史话）；“题首顶格合式”“卷末注明涂改”等行款细则为游戏化约定、待核条例原文；本关为格式/违式题，不涉御讳字。", en: "Receiving checks for overrun pages, blanks, omissions, blots and patching are documented (Lin Zexu’s posted-out lists; the Nanjing hall account); details such as “prompt at the top margin” or “corrections noted at the end” are game conventions pending the statutes. These are format questions; no imperial naming-taboo characters." },
      source: "njiemuseum-shihua"
    },
    {
      id: "taboo-r1",
      kind: "format",
      profiles: ["*"],
      cycle: 1,
      instruction: {
        zh: "第一场草稿里有两处会被受卷官记下，另有一处只是看着可疑。点选你有把握的问题，再请考官过目。",
        en: "In this first-session draft two things will be marked by the receiving officer; one looks suspicious but is correct. Select what you are sure of, then submit."
      },
      flat: "第一场 四书题：【巍巍乎，舜禹之有天下也】。\n破题：圣人极言舜禹之有天下，而深著其不与之心。\n承题：夫有天下而不与，非不有也，【此处墨污成团，挖去原字，补写一“私”字】。\n（【卷中“喩”字，为“喻”之异体】）",
      text: [
        { line: 1, segments: [ { t: "第一场 四书题：" }, { t: "巍巍乎，舜禹之有天下也", mark: "real", why: { zh: "漏写题目：题纸作“巍巍乎，舜禹之有天下也，而不与焉”，你漏了“而不与焉”——题眼恰在“不与”。", en: "Omitted words in the prompt: the paper reads “How lofty: Shun and Yu held all under heaven, and yet did not take it as their own”; you left out “and yet did not take it as their own”—the very pivot." }, fix: { zh: "照题纸补全：“巍巍乎，舜禹之有天下也，而不与焉”", en: "Copy the full prompt as printed, including “而不与焉”" } }, { t: "。" } ] },
        { line: 2, segments: [ { t: "破题：圣人极言舜禹之有天下，而深著其不与之心。" } ] },
        { line: 3, segments: [ { t: "承题：夫有天下而不与，非不有也，" }, { t: "此处墨污成团，挖去原字，补写一“私”字", mark: "real", why: { zh: "污卷挖补：墨污掩住字迹，又挖去原字补写，受卷官核对后可贴出。", en: "Blot and patch: ink has buried the characters, and you cut out the original and pasted in a replacement; receiving officers may post you out." }, fix: { zh: "慎写；不挖补，污损无可换给（林则徐规约第 9 条）", en: "Write with care; do not patch—a spoiled sheet could not be replaced (Lin Zexu’s rule 9)" } }, { t: "。" } ] },
        { line: 4, segments: [ { t: "（" }, { t: "卷中“喩”字，为“喻”之异体", mark: "decoy", why: { zh: "“喩”是“喻”的异体写法，通假不算误写。", en: "“喩” is a variant form of “喻”; a variant is not a miswriting." } }, { t: "）" } ] }
      ],
      issues: [
        { token: "巍巍乎，舜禹之有天下也", why: { zh: "漏写题目：题纸作“巍巍乎，舜禹之有天下也，而不与焉”，你漏了“而不与焉”——题眼恰在“不与”。", en: "Omitted words in the prompt: the paper reads “How lofty: Shun and Yu held all under heaven, and yet did not take it as their own”; you left out “and yet did not take it as their own”—the very pivot." }, reason: { zh: "漏写题目：题纸作“巍巍乎，舜禹之有天下也，而不与焉”，你漏了“而不与焉”——题眼恰在“不与”。", en: "Omitted words in the prompt: the paper reads “How lofty: Shun and Yu held all under heaven, and yet did not take it as their own”; you left out “and yet did not take it as their own”—the very pivot." }, fix: { zh: "照题纸补全：“巍巍乎，舜禹之有天下也，而不与焉”", en: "Copy the full prompt as printed, including “而不与焉”" }, penalty: 4 },
        { token: "此处墨污成团，挖去原字，补写一“私”字", why: { zh: "污卷挖补：墨污掩住字迹，又挖去原字补写，受卷官核对后可贴出。", en: "Blot and patch: ink has buried the characters, and you cut out the original and pasted in a replacement; receiving officers may post you out." }, reason: { zh: "污卷挖补：墨污掩住字迹，又挖去原字补写，受卷官核对后可贴出。", en: "Blot and patch: ink has buried the characters, and you cut out the original and pasted in a replacement; receiving officers may post you out." }, fix: { zh: "慎写；不挖补，污损无可换给（林则徐规约第 9 条）", en: "Write with care; do not patch—a spoiled sheet could not be replaced (Lin Zexu’s rule 9)" }, penalty: 4 }
      ],
      decoys: [
        { token: "卷中“喩”字，为“喻”之异体", reason: { zh: "“喩”是“喻”的异体写法，通假不算误写。", en: "“喩” is a variant form of “喻”; a variant is not a miswriting." }, why: { zh: "“喩”是“喻”的异体写法，通假不算误写。", en: "“喩” is a variant form of “喻”; a variant is not a miswriting." } }
      ],
      explain: {
        zh: "第一场草稿查两件事：题目要照题纸一字不差（漏字也是漏写）；卷面不污、不挖补。异体字如“喩”通“喻”，不算错。",
        en: "This first-session draft checks two things: copy the prompt exactly (an omission is still an omission); keep the page free of blots and patches. Variant forms such as 喩 for 喻 are not faults."
      },
      assistHint: { zh: "本轮检查：题目是否漏字；卷面有无墨污挖补；异体字不必改。", en: "This round checks: prompt omissions; blots and patches; variant forms need no change." },
      evidence: {
        kind: "mixed",
        refs: ["lin-zexu-rinwu", "njiemuseum-shihua"],
        note: { zh: "题面取道光二年壬午科浙江乡试首场四书题（林则徐《壬午日记》释读）作草稿示例；四书题为明清首场所共有，其他 profile 沿用同一格式练习，非该科原题；污卷、挖补、贴出为受卷官核对项（江南贡院史话；林则徐记贴出 18/7/15 人）；草稿与选项为游戏化。", en: "The prompt borrows the 1822 Zhejiang first-session four-book question (Lin Zexu’s diary, as read) as a specimen draft; four-book questions were common to Ming and Qing first sessions, and other profiles reuse the same format exercise—not claimed as their own sitting. Blots, patching and posting-out are receiving checks (the Nanjing hall account; Lin’s lists of 18/7/15). The draft and choices are game conventions." }
      },
      sources: ["lin-zexu-rinwu", "njiemuseum-shihua"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: { zh: "题面（道光二年浙江首场四书题，作草稿示例）与贴出/污卷/挖补有据；林则徐规约第 9 条：每人只有一卷，污损错误无可换给；其他 profile 为格式练习；草稿、选项与判定为游戏化。", en: "The prompt (the 1822 Zhejiang first-session question, as a specimen) and the posted-out/blot/patch practice are documented; Lin Zexu’s rule 9: one scroll per candidate, no replacement for a spoiled sheet; other profiles use it as a format exercise; the draft, choices and scoring are game conventions." },
      source: "lin-zexu-rinwu"
    },
    {
      id: "taboo-r2",
      kind: "format",
      profiles: ["*"],
      cycle: 2,
      instruction: {
        zh: "第二场草稿里有两处会被受卷官记下，另有一处其实合式。点选你有把握的问题，再请考官过目。",
        en: "In this second-session draft two things will be marked by the receiving officer; one is in fact correct. Select what you are sure of, then submit."
      },
      flat: "第二场【卷首只书场次，未写题目】。\n题首另起一行，顶格书“第二场 经义题：《诗》‘自堂徂基’三句”。（【题首另起一行顶格，合式】）\n破题：诗言祭事有序，自堂而徂基，其礼可考。\n（写至承题，【跳过两行，直接接写起讲】。）",
      text: [
        { line: 1, segments: [ { t: "第二场" }, { t: "卷首只书场次，未写题目", mark: "real", why: { zh: "漏写题目：卷首只写“第二场”，没有写题目；受卷官核对时可挑为违式。", en: "Omitted prompt: the head of the paper says only “second session” without the question; receiving officers may mark it out of form." }, fix: { zh: "在卷首补写题目（照题纸）", en: "Write the prompt at the head of the paper, as printed" } }, { t: "。" } ] },
        { line: 2, segments: [ { t: "题首另起一行，顶格书“第二场 经义题：《诗》‘自堂徂基’三句”。（" }, { t: "题首另起一行顶格，合式", mark: "decoy", why: { zh: "题首另起一行顶格，是合式的写法，不误。", en: "Beginning the prompt on a fresh line at the top margin is correct form." } }, { t: "）" } ] },
        { line: 3, segments: [ { t: "破题：诗言祭事有序，自堂而徂基，其礼可考。" } ] },
        { line: 4, segments: [ { t: "（写至承题，" }, { t: "跳过两行，直接接写起讲", mark: "real", why: { zh: "越幅：写至承题，跳过两行接写起讲，不依格；受卷官核对时可贴出。", en: "Overrun: after the continuation you skip two lines and start the introduction out of order; receiving officers may post you out." }, fix: { zh: "依格逐行接写，不跳行", en: "Write line by line within the ruled grid" } }, { t: "。）" } ] }
      ],
      issues: [
        { token: "卷首只书场次，未写题目", why: { zh: "漏写题目：卷首只写“第二场”，没有写题目；受卷官核对时可挑为违式。", en: "Omitted prompt: the head of the paper says only “second session” without the question; receiving officers may mark it out of form." }, reason: { zh: "漏写题目：卷首只写“第二场”，没有写题目；受卷官核对时可挑为违式。", en: "Omitted prompt: the head of the paper says only “second session” without the question; receiving officers may mark it out of form." }, fix: { zh: "在卷首补写题目（照题纸）", en: "Write the prompt at the head of the paper, as printed" }, penalty: 4 },
        { token: "跳过两行，直接接写起讲", why: { zh: "越幅：写至承题，跳过两行接写起讲，不依格；受卷官核对时可贴出。", en: "Overrun: after the continuation you skip two lines and start the introduction out of order; receiving officers may post you out." }, reason: { zh: "越幅：写至承题，跳过两行接写起讲，不依格；受卷官核对时可贴出。", en: "Overrun: after the continuation you skip two lines and start the introduction out of order; receiving officers may post you out." }, fix: { zh: "依格逐行接写，不跳行", en: "Write line by line within the ruled grid" }, penalty: 4 }
      ],
      decoys: [
        { token: "题首另起一行顶格，合式", reason: { zh: "题首另起一行顶格，是合式的写法，不误。", en: "Beginning the prompt on a fresh line at the top margin is correct form." }, why: { zh: "题首另起一行顶格，是合式的写法，不误。", en: "Beginning the prompt on a fresh line at the top margin is correct form." } }
      ],
      explain: {
        zh: "第二场草稿查两件事：卷首须写题目；答题依格接写，不跳行越幅。题首另起一行顶格是合式的，不必改。",
        en: "This second-session draft checks two things: the prompt must stand at the head of the paper; write within the grid without skipping lines. A prompt begun on a fresh line at the top margin is correct—leave it."
      },
      assistHint: { zh: "本轮检查：卷首题目是否写全；有无跳行越幅；题首顶格是否合式。", en: "This round checks: prompt at the head; skipped lines; top-margin opening is correct." },
      evidence: {
        kind: "mixed",
        refs: ["ihp-exam-questions", "njiemuseum-shihua"],
        note: { zh: "清代第二场为五经题（乾隆五十二年定：五经五篇，与道光二年题式相合）；明代场次与题式有变化（洪武成式第二场为论、判、诏诰表），本处只作格式练习，不据以考订场次内容；漏写题目、越幅为受卷官核对项；草稿与选项为游戏化。", en: "In the Qing the second session asked five classics questions (fixed in 1787: five essays, matching the 1822 pattern); Ming sessions and formats varied (the 1384 statute made the second session discourse, judgements and edicts), so this is only a format exercise, not evidence for session content. Omitted prompts and overrun lines are receiving checks; the draft and choices are game conventions." }
      },
      sources: ["ihp-exam-questions", "njiemuseum-shihua"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: { zh: "清代五经题制与漏写/越幅核对有据；“题首顶格合式”等行款细则为游戏化约定、待核条例原文；明代场次题式有变化，此处只作格式练习；草稿、选项与判定为游戏化。", en: "The Qing five-classics rule and checks on omissions and overrun lines are documented; details such as “prompt at the top margin” are game conventions pending the statutes; Ming session content varied, so this is only a format exercise; the draft, choices and scoring are game conventions." },
      source: "njiemuseum-shihua"
    },
    {
      id: "taboo-r3",
      kind: "format",
      profiles: ["*"],
      cycle: 3,
      instruction: {
        zh: "第三场草稿里有两处会被受卷官记下，另有一处已按例处理。点选你有把握的问题，再请考官过目。",
        en: "In this third-session draft two things will be marked by the receiving officer; one has already been handled as required. Select what you are sure of, then submit."
      },
      flat: "第三场 策问五道：经、学校、考课、蚕桑、海塘。\n对：海塘之修，先固其基；基固则塘成，塘成则民安。【（以下空白，未竟）】。\n【（第二道策问：此处被烛泪与墨渍污去一行，字迹难辨）】。\n（卷末小字：【涂改一字，已注】）",
      text: [
        { line: 1, segments: [ { t: "第三场 策问五道：经、学校、考课、蚕桑、海塘。" } ] },
        { line: 2, segments: [ { t: "对：海塘之修，先固其基；基固则塘成，塘成则民安。" }, { t: "（以下空白，未竟）", mark: "real", why: { zh: "曳白未完：一题只写两句，以下空白，属不完卷；受卷官核对后可贴出。", en: "Blank and unfinished: two lines only, then nothing; receiving officers may post you out." }, fix: { zh: "完篇再交：至少把本道策问的要点写完", en: "Finish the answer—at least cover the main points of this policy question" } }, { t: "。" } ] },
        { line: 3, segments: [ { t: "（第二道策问：此处被烛泪与墨渍污去一行，字迹难辨）", mark: "real", why: { zh: "污卷：烛泪与墨渍污去一行，字迹难辨；污卷可被贴出。", en: "Blot: a line is buried under candle-wax and ink and cannot be read; a blotted paper may be posted out." }, fix: { zh: "慎写；污损无可换给（林则徐规约第 9 条）", en: "Write with care; a spoiled sheet could not be replaced (Lin Zexu’s rule 9)" } }, { t: "。" } ] },
        { line: 4, segments: [ { t: "（卷末小字：" }, { t: "涂改一字，已注", mark: "decoy", why: { zh: "卷末已注明涂改，不误。", en: "The correction is noted at the end of the paper; no fault." } }, { t: "）" } ] }
      ],
      issues: [
        { token: "（以下空白，未竟）", why: { zh: "曳白未完：一题只写两句，以下空白，属不完卷；受卷官核对后可贴出。", en: "Blank and unfinished: two lines only, then nothing; receiving officers may post you out." }, reason: { zh: "曳白未完：一题只写两句，以下空白，属不完卷；受卷官核对后可贴出。", en: "Blank and unfinished: two lines only, then nothing; receiving officers may post you out." }, fix: { zh: "完篇再交：至少把本道策问的要点写完", en: "Finish the answer—at least cover the main points of this policy question" }, penalty: 4 },
        { token: "（第二道策问：此处被烛泪与墨渍污去一行，字迹难辨）", why: { zh: "污卷：烛泪与墨渍污去一行，字迹难辨；污卷可被贴出。", en: "Blot: a line is buried under candle-wax and ink and cannot be read; a blotted paper may be posted out." }, reason: { zh: "污卷：烛泪与墨渍污去一行，字迹难辨；污卷可被贴出。", en: "Blot: a line is buried under candle-wax and ink and cannot be read; a blotted paper may be posted out." }, fix: { zh: "慎写；污损无可换给（林则徐规约第 9 条）", en: "Write with care; a spoiled sheet could not be replaced (Lin Zexu’s rule 9)" }, penalty: 4 }
      ],
      decoys: [
        { token: "涂改一字，已注", reason: { zh: "卷末已注明涂改，不误。", en: "The correction is noted at the end of the paper; no fault." }, why: { zh: "卷末已注明涂改，不误。", en: "The correction is noted at the end of the paper; no fault." } }
      ],
      explain: {
        zh: "第三场草稿查两件事：不能留白未完（曳白）；卷面不能被烛泪墨渍污去。已在卷末注明涂改的，不算错。",
        en: "This third-session draft checks two things: no blank, unfinished answers; no line buried under candle-wax or ink. A correction noted at the end is not a fault."
      },
      assistHint: { zh: "本轮检查：有无留白未完；卷面有无污损；涂改是否已注明。", en: "This round checks: blank or unfinished answers; blots; whether a correction is noted." },
      evidence: {
        kind: "mixed",
        refs: ["lin-zexu-rinwu", "njiemuseum-shihua"],
        note: { zh: "草稿以道光二年浙江第三场策问五道（经、学校、考课、蚕桑、海塘）为例；明代第三场亦为经史时务策五道（洪武成式），其他 profile 沿用同一格式练习，非该科原题；首场贴出 18 名皆曳白不完；污卷、贴出为受卷官核对项（待核条例原文）；草稿与判定为游戏化。", en: "The specimen draft uses the 1822 Zhejiang third session’s five policy questions (classics, schools, assessment, sericulture, sea wall); the Ming third session also asked five policy questions (1384 statute), and other profiles reuse the same format exercise—not claimed as their own sitting. 18 were posted out after the first session with blank or unfinished papers; blots and posting-out are receiving checks (statutes pending); the draft and scoring are game conventions." }
      },
      sources: ["lin-zexu-rinwu", "njiemuseum-shihua"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: { zh: "第三场策问主题（以道光二年浙江为例，明亦为策五道）与曳白/污卷贴出有据；林则徐规约第 9 条：每人只有一卷，污损无可换给；其他 profile 为格式练习；草稿、选项与判定为游戏化。", en: "The third-session policy themes (1822 Zhejiang as specimen; the Ming also asked five policy questions) and posting-out for blanks and blots are documented; Lin Zexu’s rule 9: one scroll per candidate, no replacement for a spoiled sheet; other profiles use it as a format exercise; the draft, choices and scoring are game conventions." },
      source: "lin-zexu-rinwu"
    }
  ],
  huishi: [
    {
      id: "huishi-ming",
      set: "ming",
      title: { zh: "会试 · 春闱策问（明）", en: "The Metropolitan Examination · a policy question (Ming)" },
      intro: {
        zh: "明洪武十七年成式：第三场经史时务策五道；会试在二月，中式称贡士，第一名称会元，此后殿试不黜落、只排名。历史参照：会试洪武至万历中平均约 8.6%（郭培贵 2006；时段平均，不是某一科，万历后期或更低）。本幕判定为游戏化，不是 8.6% 抽签。",
        en: "Under the 1384 Ming statute the third session asked five policy questions; the metropolitan examination fell in the second month, those who passed became gongshi (the first, huiyuan), and the palace examination ranked without eliminating. Historical reference: a metropolitan average of about 8.6% from Hongwu to mid-Wanli (Guo Peigui 2006; a period average, not one sitting, possibly lower late in Wanli). This scene is a game check, not an 8.6% draw."
      },
      prompt: {
        zh: "策问：今岁河决，漕运阻滞，库帑有限。子以为当先治河、先通漕，抑或先赈灾？",
        en: "Policy question: this year the river has broken its banks, grain transport is blocked and the treasury is thin. Should you first tame the river, open the transport, or relieve the stricken?"
      },
      hint: { zh: "策贵有本末：先问缓急，再问财用与民力；忌只催州县或空言。", en: "A policy answer needs root and branch: ask urgency first, then cost and the people’s strength; avoid merely pressing prefectures or empty talk." },
      options: [
        { text: { zh: "先赈灾安民，再以工代赈修河通漕", en: "Relieve the people first, then use relief works to repair the river and reopen transport" }, grade: "upper", bonus: 20, feedback: { zh: "先安民、再以工代赈，缓急与财用相济，策有本末。上等。", en: "People first, then relief works: urgency and treasury are reconciled, and the policy has root and branch. Upper grade." } },
        { text: { zh: "先通漕以济京师，河工徐图", en: "Open grain transport to feed the capital first; plan river works later" }, grade: "middle", bonus: 12, feedback: { zh: "先通漕有现实考虑，但河不治则漕终难久通。中等。", en: "Reopening transport is practical, but without river works it cannot last. Middle grade." } },
        { text: { zh: "先治河，漕运暂改海运", en: "Tame the river first; shift grain transport to the sea for now" }, grade: "middle", bonus: 12, feedback: { zh: "改海运可解一时之急，然海道风险与旧制阻力未及细论。中等。", en: "Sea transport eases the moment, but its risks and institutional resistance go undiscussed. Middle grade." } },
        { text: { zh: "严催州县，限期完漕", en: "Press the prefectures hard to meet the grain quota on time" }, grade: "lower", bonus: 4, feedback: { zh: "只催州县而不问河、灾，是责其不能而予其无具。下等。", en: "Pressing the prefectures without addressing river or famine demands results without means. Lower grade." } }
      ],
      source: "guo2006",
      sources: ["guo2006", "libu-zhi-gao"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: { zh: "明会试 8.6% 为时段平均、洪武成式三场为据；题面为拟策题，选项、加减分与判定为游戏化。", en: "The Ming metropolitan average of 8.6% and the 1384 three-session statute are documented; the prompt is composed and the options, bonus and check are game conventions." },
      basis: {
        kind: "mixed",
        refs: ["guo2006", "libu-zhi-gao"],
        note: { zh: "会试 8.6% 为洪武至万历中平均（郭培贵 2006），非单科；题面与判定为游戏化。", en: "The 8.6% figure is the Hongwu–mid-Wanli average (Guo Peigui 2006), not one sitting; prompt and check are game conventions." }
      }
    },
    {
      id: "huishi-qing",
      set: "qing",
      title: { zh: "会试 · 春闱策问（清）", en: "The Metropolitan Examination · a policy question (Qing)" },
      intro: {
        zh: "清代会试无可靠录取统计——本幕为有据制度剧本＋游戏化判定，不显示任何通过率，也不把 0.94% 与会试连乘。清承明制：会试三场；清初在二月，乾隆十年（1745）后改三月（故江南 1738 对应 1739 年会试仍在二月）；中式称贡士，此后殿试不黜落、只排名。",
        en: "No reliable pass rate survives for the Qing metropolitan examination—this scene is a documented institutional script with game checks; it shows no pass rate and never multiplies 0.94% into the higher gates. The Qing kept the Ming pattern: three sessions; in the early Qing the metropolitan examination fell in the second month and after 1745 in the third (so Jiangnan 1738 corresponds to a second-month sitting in 1739); those who passed became gongshi, and the palace examination ranked without eliminating."
      },
      prompt: {
        zh: "策问：学校与考课，孰先？",
        en: "Policy question: between schooling and the assessment of officials, which comes first?"
      },
      hint: { zh: "先问本末，再问施行：“学校”是教之本，“考课”是核之法。", en: "Ask root and branch first, then application: schooling is the root of teaching, assessment the method of checking." },
      options: [
        { text: { zh: "先正学校之教，而后严考课之法；教不立则考课徒为具文", en: "Set schooling right first, then tighten assessment; without teaching, assessment is empty paperwork" }, grade: "upper", bonus: 20, feedback: { zh: "先立教、再考课，本末有序；否则考课只成文牍。上等。", en: "Teaching first, assessment after: root and branch in order; otherwise assessment is mere paperwork. Upper grade." } },
        { text: { zh: "严考课以督学官，学校自兴", en: "Tighten assessment to press the education officers, and schools will flourish" }, grade: "middle", bonus: 12, feedback: { zh: "以考课督学官，切于实行；惟未及“教”之为本。中等。", en: "Assessing education officers is practical, but it does not reach teaching as the root. Middle grade." } },
        { text: { zh: "广建书院，多聘名师", en: "Build academies widely and hire famous teachers" }, grade: "middle", bonus: 12, feedback: { zh: "兴学之意可嘉，然未答“学校”与“考课”孰先。中等。", en: "A worthy aim, but it does not answer which of schooling and assessment comes first. Middle grade." } },
        { text: { zh: "学校考课，皆可缓图", en: "Both schooling and assessment can wait" }, grade: "lower", bonus: 4, feedback: { zh: "回避题问，空言缓图，策无所答。下等。", en: "It dodges the question with “later”; the policy answers nothing. Lower grade." } }
      ],
      source: "ihp-exam-questions",
      sources: ["ihp-exam-questions", "qing-shigao-108"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: { zh: "清会试三场与乾隆十年后会试三月为据；清代会试无可靠录取统计（史料沉默）；题面、选项与判定为游戏化。", en: "The Qing three-session format and the post-1745 third-month date are documented; no reliable Qing metropolitan rate exists (the record falls silent); prompt, options and check are game conventions." },
      basis: {
        kind: "mixed",
        refs: ["ihp-exam-questions", "qing-shigao-108"],
        note: { zh: "清会试三场制与改期有据；会试无可靠统计；题面与判定为游戏化。", en: "The Qing three-session format and date change are documented; no reliable metropolitan rate exists; prompt and check are game conventions." }
      }
    }
  ],

  dianshi: [
    {
      id: "dianshi-ming",
      set: "ming",
      title: { zh: "殿试 · 对策（明）", en: "The Palace Examination · a response (Ming)" },
      intro: {
        zh: "殿试不黜落、只排名：自北宋嘉祐二年（1057）起，明清沿之；参试贡士皆成进士，只分三甲。明制殿试在三月（成化八年改三月十五）；殿试只弥封、不誊录，卷面是亲笔。本幕为游戏化排名，不是概率。",
        en: "At the palace examination no one is eliminated; candidates are only ranked—since 1057, kept by the Ming and Qing. Every gongshi who sits becomes a jinshi, divided into three classes. In the Ming the palace examination fell in the third month (from 1472 on the fifteenth); papers were sealed but not recopied, so the hand on the page is your own. This scene is a game ranking, not a probability."
      },
      prompt: {
        zh: "殿试策问：为治之道，当以何为先？",
        en: "Palace question: in the art of government, what comes first?"
      },
      hint: { zh: "殿试对策重在立论有本、次第分明；忌只言财用或刑名。", en: "A palace response needs a rooted argument and clear order; avoid reducing government to revenue or punishment." },
      options: [
        { text: { zh: "正心诚意，以身为天下先", en: "Rectify the heart and will; make your own person the realm’s first example" }, grade: "upper", bonus: 20, feedback: { zh: "从君心立论，纲举目张，合殿试对策体。上等。", en: "It grounds governance in the ruler’s heart, sets the frame, and suits the palace response. Upper grade." } },
        { text: { zh: "循吏奉行，事归有司", en: "Let competent officials carry out policy; leave affairs to the offices" }, grade: "middle", bonus: 12, feedback: { zh: "重吏治与执行，切实可行，惟少一层“本”的统摄。中等。", en: "It values good administration and is workable, but lacks a unifying root. Middle grade." } },
        { text: { zh: "广积财赋，充实府库", en: "Accumulate revenue and fill the treasury" }, grade: "middle", bonus: 12, feedback: { zh: "财用为治之要，然以积财为先，未见本末。中等。", en: "Revenue matters, but putting accumulation first misses root and branch. Middle grade." } },
        { text: { zh: "严刑峻法，以立威令", en: "Enforce harsh law to establish authority" }, grade: "lower", bonus: 4, feedback: { zh: "以刑立威，非“为治之道”所先。下等。", en: "Rule by harsh law is not what comes first in the art of government. Lower grade." } }
      ],
      source: "dianshi-rank",
      sources: ["dianshi-rank", "shang-yanliu", "libu-zhi-gao"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: { zh: "殿试不黜落只排名、只弥封不誊录为据；题面为拟策题，选项与一甲/状元判定为游戏化排名，无概率。", en: "Ranking without elimination and sealing without recopying are documented; the prompt is composed and the options and first-class/zhuangyuan ranking are game rankings with no probability." },
      basis: {
        kind: "mixed",
        refs: ["dianshi-rank", "shang-yanliu", "libu-zhi-gao"],
        note: { zh: "殿试制度有据；题面、选项与判定为游戏化。", en: "The palace-examination institution is documented; prompt, options and check are game conventions." }
      }
    },
    {
      id: "dianshi-qing",
      set: "qing",
      title: { zh: "殿试 · 对策（清）", en: "The Palace Examination · a response (Qing)" },
      intro: {
        zh: "殿试不黜落、只排名；只弥封、不誊录，卷面是亲笔。清初殿试在三月，乾隆后改四月（具体日期异说并存，本作不硬编码）。本幕为制度剧本与游戏化排名，不设状元概率；一甲三名：状元、榜眼、探花。",
        en: "At the palace examination no one is eliminated; candidates are only ranked. Papers were sealed but not recopied, so the hand on the page is your own. In the early Qing the palace examination fell in the third month and after Qianlong in the fourth (sources differ on exact days; this game fixes none). This scene is an institutional script with a game ranking; no zhuangyuan probability is set. Three stand in the first class: zhuangyuan, bangyan, tanhua."
      },
      prompt: {
        zh: "殿试策问：国用不足，当开源乎，抑节流乎？",
        en: "Palace question: with revenue short, should the state open new sources or cut spending?"
      },
      hint: { zh: "“开源/节流”要问先后与本末：先清冗费、再议开源，方不扰民。", en: "Order and root matter: clear waste first, then debate new sources, so the people are not disturbed." },
      options: [
        { text: { zh: "先节冗费、清吏治，而后徐议开源；本固则用自足", en: "Cut waste and clean up administration first, then slowly debate new sources; with a firm root, revenue suffices" }, grade: "upper", bonus: 20, feedback: { zh: "先节流、清冗，再议开源，本末不颠倒，且不扰民。上等。", en: "Cut waste first, then debate new sources: root and branch in order, and the people are not disturbed. Upper grade." } },
        { text: { zh: "广开利源，以济国用", en: "Open many new sources of revenue to meet state needs" }, grade: "middle", bonus: 12, feedback: { zh: "开源可济一时，然不先节冗费，恐扰民而用愈不足。中等。", en: "New sources ease the moment, but without cutting waste first they risk disturbing the people and leaving less. Middle grade." } },
        { text: { zh: "量入为出，岁计有余", en: "Spend according to income and keep a yearly surplus" }, grade: "middle", bonus: 12, feedback: { zh: "量入为出，稳而可行；惟未答“开源/节流”之先后。中等。", en: "Spending within income is steady and workable, but it does not answer the order of new sources and cuts. Middle grade." } },
        { text: { zh: "加赋于民，以充库帑", en: "Raise taxes on the people to fill the treasury" }, grade: "lower", bonus: 4, feedback: { zh: "加赋以充用，是竭泽而渔，策问所忌。下等。", en: "Raising taxes to fill the treasury drains the pond to catch the fish—what a policy question warns against. Lower grade." } }
      ],
      source: "dianshi-rank",
      sources: ["dianshi-rank", "shang-yanliu", "qing-shigao-108"],
      label: "documented",
      labelParts: ["documented", "game-convention"],
      labelNote: { zh: "殿试不黜落、只弥封不誊录、乾隆后四月为据；清代会试/殿试无可靠录取统计（制度剧本）；题面、选项与判定为游戏化。", en: "Ranking without elimination, sealing without recopying, and the post-Qianlong fourth month are documented; no reliable Qing metropolitan or palace rate exists (institutional script); prompt, options and check are game conventions." },
      basis: {
        kind: "mixed",
        refs: ["dianshi-rank", "shang-yanliu", "qing-shigao-108"],
        note: { zh: "殿试制度有据；题面、选项与判定为游戏化；不设状元概率。", en: "The palace-examination institution is documented; prompt, options and check are game conventions; no zhuangyuan probability is set." }
      }
    }
  ],
  list: {
    kicker: { zh: "乡试 · 桂榜（乙榜）", en: "Provincial examination · the Cassia List" },
    title: { zh: "放榜", en: "The List" },
    subtitle: { zh: "桂榜 / 乙榜 · 游戏化拟名，非真实榜文", en: "The Gui list · game-composed names, not a historical register" },
    note: {
      zh: "榜上姓名为游戏化拟名，不与真实历史人物重合。乡试放榜史称桂榜（亦称乙榜、龙虎榜），在九月；“金榜”特指殿试榜。清代大金榜为黄纸长卷、满汉合璧，本游戏仅示汉文，且非复刻。放榜次日有鹿鸣宴；落第者可于十日内到布政司查落卷。",
      en: "All names are game-composed and do not correspond to real historical figures. The provincial list was called the Gui list (also yi list, “dragon-tiger list”), posted in the ninth month; the “Golden List” is the palace list. The Qing Grand Golden List was a long yellow scroll in Manchu and Chinese; this is neither a copy nor a reconstruction. The Deer Cry Banquet followed the next day; those who failed could inspect their returned papers within ten days."
    },
    found: { zh: "榜上有你的名字", en: "Your name is on the list" },
    notFound: { zh: "榜上没有你的名字", en: "Your name is not on the list" },
    direct: { zh: "直接揭榜", en: "Reveal my result" },
    hint: { zh: "在榜上找到你的名字并点选；也可以直接揭榜。", en: "Find and click your name on the list—or reveal your result directly." },
    directConfirm: { zh: "直接揭晓（跳过寻找）", en: "Reveal directly (skip searching)" },
    tail: { zh: "以下空白", en: "The rest is blank" },
    source: "njiemuseum-shihua",
    sources: ["njiemuseum-shihua", "shunfu-archive", "wu2016"],
    titleOfRank: { zh: "第 {n} 名", en: "No. {n}" },
    surnames: ["沈", "陈", "周", "陆", "俞", "张", "王", "李", "赵", "孙", "吴", "徐", "朱", "胡", "林", "何", "高", "郭", "罗", "郑", "梁", "谢", "韩", "唐", "冯", "于", "董", "萧", "程", "潘", "袁", "蔡", "蒋", "余", "杜", "叶", "苏", "魏", "吕", "丁", "任", "卢", "姚", "范", "方", "石", "江", "钱", "汪"],
    givenNames: ["砚秋", "慕云", "清和", "景明", "之澜", "怀瑾", "书言", "望舒", "知远", "季常", "子衿", "明远", "慎之", "玉堂", "鹤年", "行简", "星槎", "竹君", "春帆", "文渊", "允中", "立言", "守拙", "敬之", "季安", "伯谦", "仲衡", "叔平", "澄之", "云章", "雨田", "霁川", "映雪", "闻韶", "乐山", "思齐", "省吾", "复初", "守一", "秉烛", "念慈", "怀安", "若谷", "宗岳", "时雨", "秋潭", "砚农", "松年", "竹溪", "芝田", "兰坡", "镜湖"]
  },
  tutorial: [
    {
      kicker: { zh: "01 · 抽身", en: "01 · Draw a start" },
      title: { zh: "出身是抽的", en: "Your start is drawn" },
      body: {
        zh: "选时代与考区，抽籍贯与家世。家世只改变你带进考场的银两、体力、心神、道具与提示，不改变中举线与已刊录取率；平民不会注定落榜，官宦也不会替你中举。",
        en: "Pick an era and region, then draw a native place and a household. Family changes only the silver, body, mind, items and hints you carry in—never the pass line or published rates. A commoner household is not fated to fail; an official household does not pass for you."
      }
    },
    {
      kicker: { zh: "02 · 九天", en: "02 · Nine days" },
      title: { zh: "九天六夜，昼夜各一格", en: "Nine days, six nights, one turn at a time" },
      body: {
        zh: "入场日先搜检、安顿，夜里在号舍安睡、静坐或温书；正场日发题后破题、避讳、选昼行动，夜可熬夜写卷；出场日交卷，夜可回寓写家书、温书。每场卷面目标 20 / 40 / 60，完卷线 60；体力或心神归零即止。",
        en: "On entry day you are searched and settle in; at night you sleep, sit quietly or review. On the exam day you open the prompt, check the draft and choose a daytime action; at night you may write on by candle. On exit day you hand in; that night you may write home or review. Session targets are 20 / 40 / 60; the completion line is 60. Body or mind at zero ends the run."
      }
    },
    {
      kicker: { zh: "03 · 四手", en: "03 · Four moves" },
      title: { zh: "破题、写卷、避讳、应急", en: "Opening, writing, checking, coping" },
      body: {
        zh: "破题从六块里选两块最切题旨的；写卷在稳区落笔，工笔稳、行笔快；审题·格式与避讳圈出两处违式、放过一个诱饵（本作四轮均为格式/违式题，御讳字因条例原文待核暂不设题）；号舍应急有雨漏、巡场、护烛三次。都能用键盘与触屏，都能在设置里开辅助；失败可恢复，不靠手速定生死。",
        en: "Choose two of six blocks to open the prompt; strike the brush in the steady zone—slow and steady or fast and risky; under “checking the draft” circle two format faults and leave the decoy (all four rounds here are format questions; imperial naming-taboo characters are left out pending the statutes); cope with rain, patrol and wind. All work by keyboard and touch, all have an assist mode, and failure is recoverable—no one’s fate turns on reaction speed."
      }
    },
    {
      kicker: { zh: "04 · 放榜", en: "04 · The list" },
      title: { zh: "放榜与分数", en: "The list and the score" },
      body: {
        zh: "中举由表现分与中举线决定，不由 0.94% 抽签；0.94% 只是道光浙江乡试的历史参照（估算，非全国平均、非个人概率）。放榜在九月，乡试榜称桂榜；中举后可止步举人（清：史料沉默）或赴京会试（清为制度剧本）。结局页可看分项、查落卷、上金榜/同年榜（玩家榜）、生成分享卡。",
        en: "Passing is decided by performance against the pass line, not by a 0.94% draw; 0.94% is historical context for Zhejiang under Daoguang (an estimate; not a national average, not your odds). The list is posted in the ninth month and is called the Gui list. After a pass you may stop as a juren (for the Qing, the record falls silent) or go on to the metropolitan examination (an institutional script for the Qing). The ending page explains the score, lets you inspect your returned paper, join the Golden List / same-year roll (player boards), and make a share card."
      }
    }
  ],

  rules: {
    title: { zh: "规则与口径", en: "Rules & framing" },
    lead: { zh: "这是一局 8–13 分钟的科举模拟。数值是游戏化设定；史实口径与局限见来源页。", en: "One sitting takes 8–13 minutes. Numbers are game conventions; historical framing and limits are on the Sources page." },
    items: [
      { k: { zh: "行动", en: "Actions" }, v: { zh: "共 18 个昼夜格：三场各三日两夜在号舍（6 夜），另有回寓夜 2 次（D3N/D6N），D9 夜为交卷弥封；入场日搜检+安顿，号舍夜 3 选 1，正场日昼 6 选 1、夜 3 选 1，出场日昼 6 选 1、回寓夜 4 选 1。", en: "18 day/night turns in all: six nights in the cell (three sessions of three days and two nights each), two nights back at the lodging (D3N/D6N), and D9 night for sealing and copying. Entry day: search and settle in; cell night: 1 of 3; exam day: 1 of 6 by day and 1 of 3 by night; exit day: 1 of 6 by day and 1 of 4 at the lodging." } },
      { k: { zh: "卷面", en: "Paper" }, v: { zh: "写卷推进；每场目标 20/40/60；第 9 天交卷低于 60 即“卷未完成”，不誊录、不入榜。", en: "Writing advances it; session targets 20/40/60; below 60 at the final hand-in means “unfinished,” never copied, never listed." } },
      { k: { zh: "健康", en: "Health" }, v: { zh: "体力或心神 ≤0 立即早退；生病每天扣体力、写卷更耗神；求医可清病；歇息、饮食、安睡都能回补。", en: "Body or mind ≤0 ends the run at once; sickness drains body daily and makes writing costlier; a doctor clears it; rest, food and sleep restore both." } },
      { k: { zh: "科举分", en: "Score" }, v: { zh: "卷面 250 + 卷质 350 + 临场 200 + 身心/策略 100 + 结局 100；前四项为表现分 P（0–900）。", en: "Paper 250 + quality 350 + presence 200 + resilience 100 + ending 100; the first four are performance P (0–900)." } },
      { k: { zh: "中举线", en: "Pass line" }, v: { zh: "明 660 · 山东 690 · 浙江 730 · 江南 745；按历史参照率校准的游戏化映射，不是概率。", en: "Ming 660 · Shandong 690 · Zhejiang 730 · Jiangnan 745; a game mapping calibrated to historical rates, not probabilities." } },
      { k: { zh: "会试/殿试", en: "Higher gates" }, v: { zh: "会试线：明 730 / 清 760；一甲线：明 800 / 清 810；状元线：明 825 / 清 835。殿试不黜落、只排名。清代会试无可靠统计，赴京段为制度剧本/游戏化判定；史料沉默只是没有可复算的通过率，不是说你失败或止步；明会试约 8.6% 为时段平均参照。", en: "Metropolitan line: Ming 730 / Qing 760; first class: Ming 800 / Qing 810; zhuangyuan: Ming 825 / Qing 835. The palace examination ranks without eliminating. No reliable Qing metropolitan rate exists; the Qing stretch is an institutional script with game checks. A silent record only means there is no recomputable pass rate—it does not say you failed or stopped. The Ming metropolitan average of c. 8.6% is a period reference." } },
      { k: { zh: "0.94%", en: "0.94%" }, v: { zh: "道光年间浙江乡试解额 94 名，伍跃按约一万人估算约 0.94%；是估算，非实录应试数、非全国平均、非个人概率，不参与中举判定。其他考区（山东 1.4%、江南 0.7%、明 3.1%–3.95%）见下方参照率表。", en: "Under Daoguang, Zhejiang’s provincial quota was 94 places; Wu Yue estimated about 0.94% on an assumed 10,000 candidates. An estimate—not a count of actual candidates, not a national average, not your odds—and it does not decide whether you pass. Other regions (Shandong 1.4%, Jiangnan 0.7%, Ming 3.1%–3.95%) are in the reference table below." } },
      { k: { zh: "破题 / 审题·格式与避讳 / 应急", en: "Opening / checking / coping" }, v: { zh: "破题选 2 块（2 最佳 / 2 可 / 2 忌）；审题·格式与避讳圈 2 处违式、放过 1 个诱饵；本作四轮均为格式/违式题（题目误写、越幅、漏写、污卷、挖补、曳白），御讳字因《科场条例》原文待核暂不设题，相关制度见来源页；应急为雨漏、巡场、护烛各一次；都可开辅助模式。", en: "Pick 2 of 6 blocks (2 best / 2 acceptable / 2 to avoid); circle 2 format faults and leave 1 decoy under checking; all four rounds here are format/out-of-form questions (miswritten prompt, overrun lines, omissions, blots, patching, blanks), while imperial naming-taboo characters are left out pending the statutes—see Sources; three emergencies—rain, patrol, wind—each once; all have an assist mode." } },
      { k: { zh: "家世", en: "Family" }, v: { zh: "只改资源（银两/体力/心神/道具/提示），不改中举线与已刊录取率；同表现同分。", en: "Changes resources only (silver, body, mind, items, hints), never the pass line or published rates; same performance, same score." } },
      { k: { zh: "号舍禁交谈", en: "Talking in the cells" }, v: { zh: "号舍内不得交谈、离号、乱号（林则徐规约等）；本作的“社交”行动与“同乡互通消息”为游戏化选择，收益与风险经过简化，不代表制度允许；交谈选项已设被巡场喝止的风险。", en: "Talking, leaving the cell and changing cells were forbidden (Lin Zexu’s rules and others). The “Social” action and the neighbour-gossip option are game conventions whose gains and risks are simplified—they do not mean the rules allowed it; the whisper option carries a risk of a patrol reprimand." } },
      { k: { zh: "查卷", en: "Returned papers" }, v: { zh: "榜外者可于十日内到布政司查落卷（游戏化为“查落卷”反馈）；落卷不改榜。", en: "Those outside the list could inspect their returned papers at the provincial treasury within ten days (shown as a review panel in game); it does not change the list." } },
      { k: { zh: "金榜/同年榜", en: "Golden List / same-year roll" }, v: { zh: "玩家榜为游戏内表现分排序，借“金榜”之名，不是历史题名录，也不与历史录取率比较；匿名可选，不采集真实姓名、邮箱或设备指纹。", en: "The player board sorts in-game scores and borrows the name “Golden List”; it is not a historical register and is never compared with historical rates. Anonymous posting is allowed; no real names, emails or fingerprints are collected." } },
      { k: { zh: "来源与披露", en: "Sources & disclosure" }, v: { zh: "史实有据处标来源；无据处标“游戏化”或“史料沉默”；AI 协作制作、人工把关；运行时不调用 AI。", en: "Where a fact is documented we cite it; where it is not we mark a game convention or say the record is silent. AI agents wrote and built the game under human review; no AI runs at play time." } }
    ],
    caveat: {
      zh: "本作是历史情境游戏，不是历史模拟或预测：数值、事件、概率、榜名与结局为游戏约定。0.94%、1.4%、0.7% 与明代 3.1%–3.95% 都是历史参照，不是玩家概率；三者是不同年份/考区的个案，不能平均或连乘。清代童试、科考、会试无可靠统计，本作不编数字。作弊、贿赂、冒籍在本作中必为高风险且非推荐路径；游戏不提供任何现实考试作弊方法。",
      en: "A historical-setting game, not a simulation or a forecast: numbers, events, probabilities, list names and endings are game conventions. 0.94%, 1.4%, 0.7% and the Ming range 3.1%–3.95% are historical reference points, not player odds; they are separate cases from different years and regions and must not be averaged or multiplied. No reliable statistics survive for the Qing entry, qualifying or metropolitan examinations, and we invent none. Cheating, bribery and fraudulent registration are always high-risk and never recommended here; the game offers no real-world exam-cheating method."
    },
    rates: [
      { label: { zh: "道光 · 浙江乡试", en: "Daoguang · Zhejiang provincial" }, value: { zh: "约 0.94%", en: "c. 0.94%" }, note: { zh: "解额 94 名；伍跃按约一万人估算；估算，非实录应试数，非全国平均，非个人概率。", en: "94 places; Wu Yue’s estimate on an assumed 10,000 candidates; not a count of actual candidates, not a national average, not your odds." } },
      { label: { zh: "乾隆二十四年 · 山东乡试", en: "1759 · Shandong provincial" }, value: { zh: "约 1.4%", en: "c. 1.4%" }, note: { zh: "4,800 人应试，取 69 人（解额 69）；单省单年；伍跃 2016 所列案例。", en: "4,800 candidates, 69 passes (quota 69); one province, one year; a case listed by Wu Yue 2016." } },
      { label: { zh: "乾隆三年 · 江南乡试", en: "1738 · Jiangnan provincial" }, value: { zh: "约 0.7%", en: "c. 0.7%" }, note: { zh: "17,000 人应试，取 126 人（解额 126）；苏皖合闱，单考区单年；伍跃 2016 所列案例。", en: "17,000 candidates, 126 passes (quota 126); the Jiangsu–Anhui joint region, one year; a case listed by Wu Yue 2016." } },
      { label: { zh: "明万历 · 乡试", en: "Wanli Ming · provincial" }, value: { zh: "约 3.1%–3.95%", en: "c. 3.1%–3.95%" }, note: { zh: "明代乡试实际平均：3.95% 为成化至嘉靖三十七年、3.1% 为隆庆至明末（郭培贵 2006），时段平均、非单科；1,000 点示意取 35（区间约 31–40）。", en: "Actual Ming provincial averages: 3.95% for Chenghua–1558 and 3.1% for Longqing–end of Ming (Guo Peigui 2006), period averages, not one sitting; 35 of 1,000 is illustrative (range c. 31–40)." } },
      { label: { zh: "明 · 科考 / 会试", en: "Ming · qualifying / metropolitan" }, value: { zh: "约 10% / 约 8.6%", en: "c. 10% / c. 8.6%" }, note: { zh: "科考 8%–11%、会试洪武至万历中平均（郭培贵 2006），皆时段平均，非单科；会试万历后期或更低。连乘 0.027%–0.034% 仅作数量级示意，不含童试，不是个人概率。", en: "Qualifying 8%–11%; metropolitan average Hongwu–mid-Wanli (Guo Peigui 2006)—period averages, not one sitting; possibly lower late in Wanli. The product c. 0.027%–0.034% is an order-of-magnitude illustration only, excluding the entry test, not your odds." } },
      { label: { zh: "童试", en: "Entry examination" }, value: { zh: "无全国统一录取率", en: "No national rate survives" }, note: { zh: "明中后期生员约 25–50 万（郭培贵 2006）；不编造童试录取率。", en: "Roughly 250,000–500,000 shengyuan in the mid-to-late Ming (Guo Peigui 2006); no entry-test pass rate is invented." } },
      { label: { zh: "清 · 科考 / 会试", en: "Qing · qualifying / metropolitan" }, value: { zh: "无可靠统计（史料沉默）", en: "No reliable statistic (record silent)" }, note: { zh: "本作不编数字；中举后可止步举人（juren-silence）或赴京（制度剧本，无录取率）。", en: "We invent none. After a pass you may stop as a juren or go on (an institutional script with no pass rate)." } },
      { label: { zh: "殿试", en: "Palace examination" }, value: { zh: "不黜落、只排名", en: "Ranked, not eliminated" }, note: { zh: "自北宋嘉祐二年（1057）起，明清沿之；参试贡士皆成进士，只分三甲；一甲三名。", en: "Since 1057, kept by the Ming and Qing: every gongshi who sits becomes a jinshi, divided into three classes; three in the first class." } },
      { label: { zh: "九天六夜", en: "Nine days, six nights" }, value: { zh: "三场 × 各三日两夜", en: "Three sessions, three days and two nights each" }, note: { zh: "本站冻结口径；另有“九天七夜”之说（计夜方式不同），不把另一说当错。", en: "The framing used here; a “nine days, seven nights” count also exists (different reckoning of nights) and is not treated as wrong." } }
    ]
  },

  share: {
    heading: { zh: "我的科举成绩单", en: "My examination scorecard" },
    line: { zh: "把这张成绩单发出去——不剧透过程，只留一个名字和一个分数。", en: "Send the scorecard—no spoilers, just a name and a score." },
    copied: { zh: "战绩文本已复制", en: "Score text copied" },
    copy: { zh: "复制战绩文本", en: "Copy score text" },
    download: { zh: "下载分享卡 PNG", en: "Download card PNG" },
    platform: { zh: "系统分享", en: "Share" },
    privacy: { zh: "分享卡只含你自己的成绩，不含他人数据；不采集真实姓名。", en: "The card holds only your own result, never others’ data; no real names are collected." },
    foot: { zh: "科举模拟 · 历史情境游戏，数值为游戏化设定；0.94% 为历史参照（道光浙江，按约一万人估算），非个人概率；殿试不黜落、只排名。", en: "KEJU SIMULATOR · a historical-setting game with game conventions; 0.94% is historical context (Zhejiang, assumed 10,000 candidates), not personal odds; the palace examination ranks without eliminating." }
  },
  sources: {
    /* 现有 sources.mjs 键（标签与来源页一致） */
    "wu2016": { label: { zh: "伍跃《明清中国社会成员的制度选择——以捐纳制度为中心》（2016）", en: "Wu Yue, “Institutional Choice in Ming–Qing Society” (2016)" } },
    "guo2006": { label: { zh: "郭培贵《明代科举各级考试的规模及其录取率》（2006）", en: "Guo Peigui, “Scale and Pass Rates of Ming Examinations” (2006)" } },
    "dianshi-rank": { label: { zh: "上海市教育考试院《科举：古代读书人的晋升之途》；参郭培贵 2006", en: "Shanghai Examinations Authority, “Keju: The Road of the Literati”; cf. Guo Peigui 2006" } },
    "ming-quota": { label: { zh: "郭培贵《明代会试分卷录取制创立、实施及变迁考实》（2024）", en: "Guo Peigui, “The Ming Metropolitan Quota System” (2024)" } },
    "zizhitongjian": { label: { zh: "《资治通鉴》卷二五二《唐纪六十八》乾符二年", en: "Zizhi Tongjian, juan 252 (Tang, 875)" } },
    "yuan-hongdao-xuwei": { label: { zh: "袁宏道《徐文长传》", en: "Yuan Hongdao, “Biography of Xu Wenchang”" } },
    "qingshigao-zuozongtang": { label: { zh: "《清史稿》卷四一二《左宗棠传》", en: "Qingshigao, juan 412, “Biography of Zuo Zongtang”" } },
    "hong-xiuquan": { label: { zh: "罗尔纲《太平天国史》及 Britannica “Hong Xiuquan”", en: "Luo Ergang, History of the Taiping; Britannica, “Hong Xiuquan”" } },
    "mingshi-shanglu": { label: { zh: "《明史》卷一七六《商辂传》", en: "Mingshi, juan 176, “Biography of Shang Lu”" } },
    "sinica-shanglu": { label: { zh: "中研院历史语言研究所“人名權威”数据库：商辂", en: "Academia Sinica, Biographical Authority Database: Shang Lu" } },
    "huang-guan": { label: { zh: "南京日报/中新网《明代黄观科举六考皆夺魁 跳江为建文帝殉难》", en: "Nanjing Daily / China News Service, “Huang Guan: six firsts”" } },
    "songshi-wentianxiang": { label: { zh: "《宋史》卷四一八《文天祥传》", en: "Songshi, juan 418, “Biography of Wen Tianxiang”" } },
    "mengjiao": { label: { zh: "孟郊《登科后》", en: "Meng Jiao, “After Passing the Examination”" } },
    "mengjiao-bio": { label: { zh: "辛文房《唐才子传·孟郊》", en: "Xin Wenfang, Tang Caizi Zhuan: Meng Jiao" } },
    "zhangjian": { label: { zh: "章开沅《张謇传》（2000）", en: "Zhang Kaiyuan, Biography of Zhang Jian (2000)" } },
    "ntmofa-liu": { label: { zh: "台南市美术馆“国美典藏”：刘春霖", en: "Tainan Museum of Fine Arts: Liu Chunlin" } },
    "fhac": { label: { zh: "中国第一历史档案馆藏“大金榜”（光绪三十年，1904）", en: "First Historical Archives of China, Grand Golden List (1904)" } },
    "edict1905": { label: { zh: "光绪三十一年八月初四（1905 年 9 月 2 日）停科举上谕", en: "Edict abolishing the examinations, 2 September 1905" } },
    "zhujuan": { label: { zh: "顾廷龙主编《清代朱卷集成》；参张杰《朱卷与〈清代朱卷集成〉的文献价值》", en: "Gu Tinglong, ed., Qingdai Zhujuan Jicheng; cf. Zhang Jie on its value" } },
    "shang-yanliu": { label: { zh: "商衍鎏《清代科举考试述录》", en: "Shang Yanliu, Account of the Qing Examination System" } },
    "njiemuseum": { label: { zh: "南京中国科举博物馆（江南贡院）", en: "Nanjing China Imperial Examination Museum" } },
    "cctv-jiangnan": { label: { zh: "央视《跟着书本去旅行·南京印记——江南贡院》", en: "CCTV, “Following the Books: Jiangnan Examination Hall”" } },

    /* 新增键（历史 brief §10.1 建议；待 lead 合入 sources.mjs；本文件已给 label） */
    "lin-zexu-rinwu": { label: { zh: "福州市林则徐纪念馆《任浙江乡试监试——林则徐日记释读三十六》（《壬午日记》，道光二年）", en: "Lin Zexu Memorial, Fuzhou: Lin Zexu as monitor of the 1822 Zhejiang provincial examination (reading of the Renwu diary)" } },
    "njiemuseum-shihua": { label: { zh: "南京中国科举博物馆《江南贡院史话》", en: "Nanjing China Imperial Examination Museum, “History of the Jiangnan Examination Hall”" } },
    "chunmuseum-dianming": { label: { zh: "中国国家博物馆《浙江乡试点名时刻表》", en: "National Museum of China, “Zhejiang Provincial Examination Roll-Call Timetable”" } },
    "sinica-cell": { label: { zh: "中研院史语所历史文物陈列馆《贡院号舍透视图》", en: "Academia Sinica, “Cutaway of an Examination Cell”" } },
    "xuzeng-kechang": { label: { zh: "《续增科场条例》（乾隆二十三年议准：出题第二日未刻交卷放出）", en: "Supplement to the Examination Regulations (1758: papers due by the wei hour on the second day)" } },
    "beida-time": { label: { zh: "李鹤丽等《明清科举考试时间祛疑》（《中国典籍与文化》2021 年第 4 期）", en: "Li Heli et al., “Disentangling the Timing of Ming–Qing Examinations” (2021)" } },
    "wenhui-kaoju": { label: { zh: "文汇报《古人赶考 随身携带的神器里，为何纸笔墨砚、米饭香药、钉子锤子都要带上》", en: "Wenhui Bao, “What candidates carried to the examinations”" } },
    "chinanews-soujian": { label: { zh: "中新网《清代如何防替考？考生出示“识认官印结”证明身份》", en: "China News Service, “How the Qing guarded against substitutes”" } },
    "chinanews-zuobi": { label: { zh: "中新网《明清考场作弊奇观》", en: "China News Service, “Strange cheating in Ming–Qing halls”" } },
    "chinawriter-jiutian": { label: { zh: "中国作家网《古代高考历时九天七夜 考场像牢房失火都不许出来》", en: "China Writers Network, “Nine days and seven nights in the cell”" } },
    "bjdclib-pusongling": { label: { zh: "北京市东城区图书馆《蒲松龄讥讽科举考试》（引《聊斋志异·王子安》“七似”）", en: "Dongcheng Library, Beijing: Pu Songling’s satire, quoting “Prince An”" } },
    "ccdi-wuwu": { label: { zh: "中国纪检监察杂志《从“戊午科场案”看晚清监察制度之弊》", en: "China Discipline Inspection, “The 1858 Wuwu examination scandal”" } },
    "dpm-baiguan": { label: { zh: "故宫博物院《咸丰八年顺天乡试主考官柏葰供词与钦派办案大臣载垣奏折》", en: "Palace Museum: confession of Bai Jun and memorial of Zai Yuan (1858)" } },
    "ihp-exam-questions": { label: { zh: "中研院史语所档案馆工作室《乡试题目》", en: "Academia Sinica, “Provincial Examination Questions”" } },
    "fhac-bagu": { label: { zh: "中国第一历史档案馆《八股文》", en: "First Historical Archives of China, “The Eight-Legged Essay”" } },
    "qing-shigao-108": { label: { zh: "《清史稿》卷一百八《选举三》", en: "Qingshigao, juan 108, “Selection III”" } },
    "libu-zhi-gao": { label: { zh: "俞汝楫《礼部志稿》卷七十一《科试备考·初行科举成式》（洪武十七年）", en: "Yu Ruji, Libu Zhigao, juan 71: the 1384 examination statute" } },
    "cexam": { label: { zh: "《试析科举考试的题型结构及其功能》（《中国考试》2025 年第 1 期）", en: "“The Structure of Examination Question Types” (China Examinations, 2025)" } },
    "shunfu-archive": { label: { zh: "中研院数位典藏《顺天府为乡试揭晓筵宴事》（乾隆 33 年）", en: "Academia Sinica Digital Archives: Shuntian prefecture on the 1768 list and banquet" } }
  },
  /* UI 覆盖：仅覆盖少量与内容口径直接相关的键；其余沿用引擎内置（js/ui.js STR）。未知键会被忽略。 */
  ui: {
    begin: { zh: "开始科举模拟", en: "Begin the simulation" },
    beginShort: { zh: "开始", en: "Begin" },
    continue: { zh: "继续", en: "Continue" },
    tutorial: { zh: "教程", en: "Tutorial" },
    gallery: { zh: "结局图鉴", en: "Ending gallery" },
    tabooTitle: { zh: "审题 · 格式与避讳", en: "Checking the draft · format & taboos" },
    kekaoTabooTitle: { zh: "科考 · 审题 · 格式与避讳", en: "Qualifying test · Checking the draft" },
    leaderboard: { zh: "金榜 · 玩家榜", en: "Golden List · player board" },
    soundOn: { zh: "声音：开", en: "Sound: on" },
    soundOff: { zh: "声音：关", en: "Sound: off" },
    reduceMotion: { zh: "减少动效", en: "Reduce motion" },
    langToggle: { zh: "EN", en: "中文" },
    nickname: { zh: "昵称（1–16 字，可留空匿名）", en: "Nickname (1–16 characters; leave blank to stay anonymous)" },
    submit: { zh: "提交到金榜", en: "Submit to the Golden List" },
    submitBtn: { zh: "提交到金榜", en: "Submit to the Golden List" },
    anonymous: { zh: "匿名上榜", en: "Post anonymously" },
    offlineBoard: { zh: "本机榜（未连接在线榜）", en: "Local board (offline)" },
    onlineBoard: { zh: "在线榜", en: "Online board" },
    emptyBoard: { zh: "还没有人上榜——做第一个留下名字的人。", en: "No one is on the list yet—be the first to leave a name." },
    lbOffline: { zh: "本机榜（未连接在线榜）", en: "Local board (offline)" },
    lbOnline: { zh: "在线榜", en: "Online board" },
    lbEmpty: { zh: "还没有人上榜——做第一个留下名字的人。", en: "No one is on the list yet—be the first to leave a name." },
    footerNote: {
      zh: "本作是历史情境游戏，不是历史模拟或预测；数值、事件与结局为游戏化设定。0.94% 为历史参照（道光浙江乡试，按约一万人估算），非全国平均、非个人概率，也不参与判定；清代会试无可靠统计，本作不编。",
      en: "A historical-setting game, not a simulation or a forecast: numbers, events and endings are game conventions. 0.94% is historical context (Zhejiang under Daoguang, on an assumed 10,000 candidates)—not a national average, not your odds, and not how you pass. No reliable Qing metropolitan rate exists, and we invent none."
    },
    aiNote: { zh: "AI 协作制作；史料、引文与局限见来源页。", en: "Made with AI collaboration; sources, quotations and limits are on the Sources page." }
  }
};
/* ---- compatibility aliases (harmless; engine reads primary keys above) ---- */
(function () {
  var C = window.KJContent;
  if (!C) { return; }
  if (C.gates && C.gates.duiju && !C.duiju) { C.duiju = C.gates.duiju; }
  if (C.gates && C.gates.kekao && C.poti && !C.poti.some(function (p) { return p.id === "kekao"; })) {
    C.poti.unshift(C.gates.kekao);
  }
  if (C.actions) {
    if (!C.actions.nightCell && C.actions.cellNight) { C.actions.nightCell = C.actions.cellNight; }
    if (!C.actions.nightHome && C.actions.homeNight) { C.actions.nightHome = C.actions.homeNight; }
    C.actions.cellNight = C.actions.nightCell;
    C.actions.homeNight = C.actions.nightHome;
    C.actions.nightSession = C.actions.night;
    C.actions.nightResidence = C.actions.nightHome;
  }
})();
