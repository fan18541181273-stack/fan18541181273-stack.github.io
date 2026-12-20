/* ============================================================================
 * 《科举模拟 / KEJU SIMULATOR》V3「灯下铸卷」— world.js
 * Owner: data-engineer (task-46). Classic script, no DOM/fetch/imports.
 *
 * Browser: sets window.KJ3Data (canonical) + window.KJ3World (alias snapshot).
 * Node:    require('./world.js') -> KJ3World (same object as KJ3Data).
 *
 * Content source of truth: design/v3-content-tables.md (v1.1) §4–§7.
 * Numbers: design/v3-balance-model.md §0.2 tuned preset (P1 default).
 * Everything numeric here is a GAME CONVENTION (游戏化), not a historical
 * statistic. 0.94% is historical context only and enters no formula.
 *
 * NOTE for engine-lead: profile/family/examiner `effects` below are
 * REFERENCE/documentation of the content-table rules; the engine's config.js
 * is the executable authority for profile/family/examiner numbers. The engine
 * should read `fixedRelic`, `relic`, `consumables`, `id`, `name`, `rules`,
 * `counterTips`, `history`, `endings`, `refRates`, `pLines`, etc.
 * ========================================================================== */
(function (root, factory) {
  var D = root.KJ3Data || (root.KJ3Data = {});
  factory(D);
  root.KJ3World = D;
  if (typeof module !== 'undefined' && module.exports) module.exports = D;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function (D) {
  'use strict';

  /* --------------------------------------------------------------------------
   * meta / labels / wording
   * ------------------------------------------------------------------------ */
  D.meta = {
    version: '3.0.0',
    schema: 'kj3-data-1',
    generatedAt: '2026-12-19',
    title: { zh: '科举模拟', en: 'KEJU SIMULATOR' },
    subtitle: { zh: '灯下铸卷', en: 'Forging the Scroll by Lamplight' },
    tagline: {
      zh: '九天六夜，把一张卷子敲成能上榜的样子。',
      en: 'Nine days, six nights—hammer one paper into something that can pass.',
    },
    preset: 'tuned',
    baselineNote: {
      zh: '数值采用 balance v1.0 的 tuned 预设（P1 默认）；baseline 仅作对照。破2/败4/平7/佳12/神5；工笔 1/3/10/11/5；行笔 2/5/3/13/7；卷阶每 +4 破+1/佳−1；B=160；文思窗口 0/4/8/12/6；R_ws 0.25/1.75；辅助 1.375；殿试 稳3/搏10·8·6·3·2·0/辅助5；cRef=10,000+压卷印(+3)；事件 0.25；添烛 +30/体力 2；灯温 <30 破+1/佳−1、<15 破+2/佳−2；软/硬上限 4,000/6,000。',
      en: 'Numbers use the tuned preset from balance v1.0 (P1 default); baseline is kept for comparison only. Bag 2/4/7/12/5; steady 1/3/10/11/5; swift 2/5/3/13/7; tier scaling every +4; B=160; surge bag 0/4/8/12/6; R_ws 0.25/1.75; assist 1.375; palace d steady 3 / gamble 10·8·6·3·2·0 / assist 5; cRef 10,000 + signature seal (+3); event impact 0.25; reheat +30 for 1 silver + 2 body; lamp <30 break+1/success−1, <15 break+2/success−2; soft/hard value caps 4,000/6,000.',
    },
    disclaimer: {
      zh: '本作是历史情境游戏，不是历史模拟或预测：签袋、卷阶、卷值、场额、文思、反应条、卷评、卷式、主考修正、文房与消耗品数值全部为游戏化约定，不是历史统计，也不是历史评语。0.94% 仅作历史参照（估算，非实录应试数、非全国平均、非个人概率），不进入任何判定；放榜不抽签。殿试不黜落、只排名；清代会试无可靠统计，赴京段为制度剧本与游戏化判定。禁物为高风险陷阱，本作不提供任何现实考试作弊方法，也不美化作弊。女性在史实上被排除在科举之外，本作玩家固定为男性考生，女性以母亲/妻子/姐妹出现。来源、待核与局限见来源页与史料卡。',
      en: 'A historical-setting game, not a simulation or a forecast: slip bags, paper tier, paper value, quota, inspiration, the writing bar, affixes, patterns, examiner modifiers and all trinket values are game conventions—not historical statistics and not historical verdicts. 0.94% is historical context only (an estimate, not a count of actual candidates, not a national average, not your odds) and enters no check; the list is not drawn by lot. At the palace examination no one is eliminated; candidates are only ranked. No reliable statistics survive for the Qing metropolitan examination, so the capital stretch is an institutional script with game checks. Forbidden items are high-risk traps; this game offers no real-world cheating method and romanticises none. Women were historically excluded from the examinations; the player is always a male candidate, and women appear as mothers, wives and sisters. Sources, open questions and limits are on the Sources page and in the history cards.',
    },
    zeroNineFour: {
      notInFormula: true,
      notInHud: true,
      wording: {
        '0.94%': {
          zh: '约 0.94%——道光年间浙江乡试解额 94 名，伍跃按约一万名考生估算；这是估算，不是实录应试人数，不是全国平均，也不是你的个人概率。',
          en: 'About 0.94% — an estimate for Zhejiang’s provincial examination under Daoguang: 94 places on an assumed 10,000 candidates (Wu Yue 2016). It is not a count of actual candidates, a national average, or your personal odds.',
        },
        '1.4%': {
          zh: '约 1.4%——乾隆二十四年（1759）山东乡试：4,800 人应考，取 69 人；单省单年案例。',
          en: 'About 1.4% — Shandong, 1759: 4,800 candidates, 69 passes; one province, one year.',
        },
        '0.7%': {
          zh: '约 0.7%——乾隆三年（1738）江南乡试：17,000 人应考，取 126 人；苏皖合闱，单考区单年案例。',
          en: 'About 0.7% — Jiangnan, 1738: 17,000 candidates, 126 passes; the Jiangsu–Anhui joint region, one year.',
        },
        'ming-provincial': {
          zh: '约 3.1%–3.95%——明代乡试实际平均：3.95%（成化至嘉靖三十七年）、3.1%（隆庆至明末）；时段平均，非单科。',
          en: 'c. 3.1%–3.95% — actual Ming provincial averages: 3.95% (Chenghua–1558) and 3.1% (Longqing–end of Ming); period averages, not one sitting.',
        },
        'ming-metropolitan': {
          zh: '约 8.6%——洪武至万历中平均（郭培贵 2006）；时段平均，非单科，万历后期或更低。',
          en: 'c. 8.6% — Hongwu to mid-Wanli average (Guo Peigui 2006); a period average, not one sitting, possibly lower late in Wanli.',
        },
        'qing-metropolitan': {
          zh: '⚪ 史料沉默：清代会试无可靠录取统计，本作不编；赴京段为制度剧本与游戏化判定，不显示录取率。',
          en: '⚪ The record is silent: no reliable Qing metropolitan pass rate survives, and we invent none. The capital stretch is an institutional script with game checks and shows no pass rate.',
        },
        '1822-separate': {
          zh: '道光二年（1822）壬午科另有林则徐监试实录：考生 10,552 人、号舍 10,826 间；这是另一口径，不用于改写 0.94%。',
          en: 'The 1822 sitting, recorded by the monitor Lin Zexu, is a separate source: 10,552 candidates and 10,826 cells. It does not replace 0.94%.',
        },
        'anti-lottery': {
          zh: '你没有被 0.94% 抽中或淘汰；你是在一个被放大的个体剧本里，走完了自己的九天。',
          en: 'You were not drawn by, or filtered out by, 0.94%. You walked your own nine days inside an amplified individual script.',
        },
      },
      forbiddenPhrases: [
        '0.94% 抽签', '你只有 0.94% 的机会', '你的中举率 0.94%', '一万人应试，只取 94 人',
        '清代乡试录取率 0.94%', '你战胜了 0.94%', '落榜率 99.06%',
      ],
      allowedEndings: ['xiangshi-fail', 'juren-silence', 'huishi-fail'],
    },
    balance: {
      preset: 'tuned',
      baseValue: 160,
      bag: {
        normal: { break: 2, damage: 4, hold: 7, success: 12, great: 5 },
        gongbi: { break: 1, damage: 3, hold: 10, success: 11, great: 5 },
        xingbi: { break: 2, damage: 5, hold: 3, success: 13, great: 7 },
        wensi: { break: 0, damage: 4, hold: 8, success: 12, great: 6 },
      },
      levelScaling: { every: 4, breakAdd: 1, successSub: 1, maxLevel: 30 },
      value: { softCap: 4000, softFactor: 0.5, hardCap: 6000, relicCap: 1.6, affixCap: 0.2 },
      wensi: { threshold: 10, windowStrokes: 3, maxWindowsPerScroll: 1, perfectUpgradeLimit: 1, factor: 0.25, cap: 1.75, floor: 0.6, assistRws: 1.375, perfectChainMult: 0.10, perfectChainCaps: 0.2, perfectRefund: 2 },
      reaction: {
        bands: [
          { id: 'perfect', key: 'perfect', name: { zh: '神来', en: 'Perfect' }, r: 2.5, halfWidthPct: 1.2 },
          { id: 'great', key: 'great', name: { zh: '妙笔', en: 'Great' }, r: 2.0, halfWidthPct: 2.8 },
          { id: 'good', key: 'good', name: { zh: '得中', en: 'Good' }, r: 1.5, halfWidthPct: 5.0 },
          { id: 'fair', key: 'fair', name: { zh: '偏锋', en: 'Fair' }, r: 1.0, halfWidthPct: 12.5 },
          { id: 'miss', key: 'miss', name: { zh: '失手', en: 'Miss' }, r: 0.6, halfWidthPct: 100 },
        ],
        sessionMs: [1500, 1300, 1150], lv8Ms: -100, lv16Ms: -100, minMs: 850, dianshiMs: 1000,
        comboAfter: 2, comboBonus: 0.25, comboCap: 3.0, startDelayMs: 400,
        hitRates: { perfect: [10, 20, 27], goodPlus: [40, 70, 85] },
      },
      lamp: { start: 100, hot: 80, dark: 30, dying: 15, add: 30, reheatSilver: 1, reheatBody: 2, hotMods: { great: 1, hold: -1 }, darkMods: { break: 1, success: -1 }, dyingMods: { break: 2, success: -2 }, gongbi: -4, xingbi: -7, wensi: -2 },
      postures: {
        gongbi: { name: { zh: '工笔', en: 'Steady hand' }, heat: -4, body: -1, mind: -1 },
        xingbi: { name: { zh: '行笔', en: 'Swift hand' }, heat: -7, body: -2, mind: -1 },
      },
      strokes: { normalPerPaper: 8, windowPerScroll: 3 },
      quota: [1800, 2400, 3000],
      silver: { start: { commoner: 6, gentry: 11, official: 18 }, passReward: [8, 10, 12], excessBonus: 3, refreshCost: 4, burnSilver: 5, burnMind: -2 },
      cRef: 10000, signatureSealBonus: 3,
      dianshi: { steadyD: 3, gamble: { perfect: 10, great: 8, good: 6, edge: 3, fair: 2, miss: 0 }, assistD: 5, steadyAssist: 5 },
      eventImpact: 0.25,
      suspicion: { max: 5, catchRatePerPoint: 0.15, strictMult: 1.5, decayOnCleanSession: 1 },
      forbidden: { jurenCapOffset: -1, reportP: 0, fallbackEnding: 'paper-unfinished', fallbackVariant: 'kechang-an' },
      time: { firstRunMinutes: [8, 13], earlyFailMinutes: [3, 6], replayMinutes: [6, 9], maxPlayMinutes: 20 },
    },
    sourcesPending: [],
    pLines: {
      'ming-wanli': { juren: 660, huishi: 730, yijia: 800, zhuangyuan: 825 },
      'qing-qianlong-shandong': { juren: 690, huishi: 760, yijia: 810, zhuangyuan: 835 },
      'qing-qianlong-jiangnan': { juren: 745, huishi: 760, yijia: 810, zhuangyuan: 835 },
      'qing-daoguang-zhejiang': { juren: 730, huishi: 760, yijia: 810, zhuangyuan: 835 },
    },
  };

  /* Display labels (UI fallbacks). */
  D.labels = {
    rarity: {
      common: { zh: '普通', en: 'Common', code: 'C', color: '#9aa7a5' },
      fine: { zh: '精良', en: 'Fine', code: 'U', color: '#7fb3a6' },
      rare: { zh: '稀有', en: 'Rare', code: 'R', color: '#6f9fd0' },
      epic: { zh: '史诗', en: 'Epic', code: 'E', color: '#b98ad4' },
      legend: { zh: '传说', en: 'Legend', code: 'L', color: '#e0b45e' },
      forbidden: { zh: '禁物', en: 'Forbidden', code: 'T', color: '#b8452f' },
      consumable: { zh: '消耗品', en: 'Consumable', code: 'X', color: '#c9a45c' },
    },
    kinds: {
      '文房': { zh: '文房', en: 'Trinket' },
      '护身': { zh: '护身', en: 'Charm' },
      '传家宝': { zh: '传家宝', en: 'Heirloom' },
      '禁物': { zh: '禁物', en: 'Forbidden' },
      '消耗品': { zh: '消耗品', en: 'Consumable' },
    },
    slots: {
      main: { zh: '文房槽', en: 'Trinket slot' },
      consumable: { zh: '消耗格', en: 'Consumable slot' },
    },
    history: {
      '有据': { zh: '有据', en: 'Documented', tone: 'good' },
      '合理推演': { zh: '合理推演', en: 'Reasoned reconstruction', tone: 'neutral' },
      '游戏化': { zh: '游戏化', en: 'Game convention', tone: 'game' },
      '史料沉默': { zh: '史料沉默', en: 'Record silent', tone: 'silent' },
      '待核': { zh: '待核', en: 'Pending verification', tone: 'warn' },
      '民俗待核': { zh: '民俗 · 待核', en: 'Folk custom · pending', tone: 'warn' },
    },
    patterns: { zh: '卷式', en: 'Pattern' },
    postures: {
      gongbi: { zh: '工笔', en: 'Steady hand', hint: { zh: '破/败更少，平笔多，适合稳场额', en: 'Fewer breaks and slips, more plain strokes; steady for quota' } },
      xingbi: { zh: '行笔', en: 'Swift hand', hint: { zh: '佳/神更多，破/败与灯温消耗更高', en: 'More successes and greats; more breaks, slips and lamp cost' } },
    },
    types: {
      flat: { zh: '固定加值', en: 'Flat bonus' },
      mult: { zh: '小倍率', en: 'Small multiplier' },
      utility: { zh: '功能型', en: 'Utility' },
      double: { zh: '双刃', en: 'Double-edged' },
      negative: { zh: '负面', en: 'Negative' },
    },
  };

  D.helpers = {
    pick: function (v, lang) {
      if (v == null) return '';
      if (typeof v === 'string') return v;
      if (typeof v === 'object') return v[lang] != null ? v[lang] : (v.zh != null ? v.zh : (v.en != null ? v.en : ''));
      return String(v);
    },
    byId: function (arr, id) {
      if (!arr) return null;
      for (var i = 0; i < arr.length; i++) if (arr[i] && arr[i].id === id) return arr[i];
      return null;
    },
    indexBy: function (arr) {
      var m = {};
      if (arr) for (var i = 0; i < arr.length; i++) if (arr[i] && arr[i].id) m[arr[i].id] = arr[i];
      return m;
    },
  };

  /* --------------------------------------------------------------------------
   * refRates — historical reference rates with mandatory qualifiers (NOT odds).
   * ------------------------------------------------------------------------ */
  D.refRates = {
    zhejiang: {
      id: 'zhejiang', rate: 0.0094, display: '约 0.94%', profileId: 'qing-daoguang-zhejiang',
      label: { zh: '约 0.94%（估算）', en: 'c. 0.94% (estimate)' },
      text: D.meta.zeroNineFour.wording['0.94%'],
      short: { zh: '解额 94 名；伍跃按约一万人估算', en: '94 places; Wu Yue’s assumed 10,000 candidates' },
      estimate: true, singleCase: true, sources: ['wu2016'],
    },
    shandong: {
      id: 'shandong', rate: 0.014, display: '约 1.4%', profileId: 'qing-qianlong-shandong',
      label: { zh: '约 1.4%（单省单年）', en: 'c. 1.4% (one province, one year)' },
      text: D.meta.zeroNineFour.wording['1.4%'],
      short: { zh: '4,800 人应考，取 69 人', en: '4,800 candidates, 69 passes' },
      estimate: false, singleCase: true, sources: ['wu2016', 'elman2000'],
    },
    jiangnan: {
      id: 'jiangnan', rate: 0.007, display: '约 0.7%', profileId: 'qing-qianlong-jiangnan',
      label: { zh: '约 0.7%（单考区单年）', en: 'c. 0.7% (one region, one year)' },
      text: D.meta.zeroNineFour.wording['0.7%'],
      short: { zh: '17,000 人应考，取 126 人；苏皖合闱', en: '17,000 candidates, 126 passes; Jiangsu–Anhui joint region' },
      estimate: false, singleCase: true, sources: ['wu2016', 'elman2000'],
    },
    ming: {
      id: 'ming', min: 0.031, max: 0.0395, display: '约 3.1%–3.95%', profileId: 'ming-wanli',
      label: { zh: '约 3.1%–3.95%（时段平均）', en: 'c. 3.1%–3.95% (period averages)' },
      text: D.meta.zeroNineFour.wording['ming-provincial'],
      short: { zh: '3.95% 成化–嘉靖三十七；3.1% 隆庆–明末', en: '3.95% Chenghua–1558; 3.1% Longqing–end of Ming' },
      estimate: false, singleCase: false, sources: ['wu2016', 'guo2006', 'ming-quota'],
    },
    mingHuishi: {
      id: 'mingHuishi', rate: 0.086, display: '约 8.6%',
      label: { zh: '约 8.6%（时段平均）', en: 'c. 8.6% (period average)' },
      text: D.meta.zeroNineFour.wording['ming-metropolitan'],
      short: { zh: '洪武至万历中平均；非单科', en: 'Hongwu–mid-Wanli average; not one sitting' },
      estimate: false, singleCase: false, sources: ['guo2006'],
    },
    qingHuishi: {
      id: 'qingHuishi', silent: true, display: '⚪ 史料沉默',
      label: { zh: '⚪ 史料沉默', en: '⚪ Record silent' },
      text: D.meta.zeroNineFour.wording['qing-metropolitan'],
      short: { zh: '清代会试无可靠录取统计，本作不编', en: 'No reliable Qing metropolitan pass rate; we invent none' },
      estimate: false, singleCase: false, sources: [],
    },
    separate1822: {
      id: 'separate1822', display: '10,552 人 / 10,826 间',
      label: { zh: '另一口径：1822 壬午科', en: 'Separate source: 1822 sitting' },
      text: D.meta.zeroNineFour.wording['1822-separate'],
      sources: ['lin-zexu-rinwu'],
    },
    antiLottery: { id: 'antiLottery', text: D.meta.zeroNineFour.wording['anti-lottery'] },
  };

  D.meta.balance.pLines = D.meta.pLines;
  D.pLines = D.meta.pLines;

  /* --------------------------------------------------------------------------
   * entryChoices — the opening decision at the gate (Trap, not a strategy).
   * Aligned with simulator entry (tuned): maoj 25% caught, +6 silver;
   * jiadai 35% caught, +2 silver, +4 wensi. Content-table suspicion model
   * (forbidden items) applies once an item is held/used via events/shops.
   * ------------------------------------------------------------------------ */
  D.entryChoices = [
    {
      id: 'safe', name: { zh: '守规入场', en: 'Enter by the Rules' },
      summary: { zh: '解襟、解袜，饽饽切开，蜡台倒转——照规矩来，不添嫌疑。', en: 'Open your coat, turn out your socks, halve the cakes, invert the candle-stand. By the rules, no suspicion added.' },
      preview: { zh: '无风险 · 无额外收益', en: 'No risk · no extra gain' },
      fx: {}, risky: null, recommended: true,
      effects: [],
      history: { label: '合理推演', sourceIds: ['chinanews-soujian', 'njiemuseum-shihua'], note: { zh: '搜检细目有据；入场抉择为游戏化。', en: 'Search details are documented; the entry choice is a game convention.' } },
    },
    {
      id: 'maoji', name: { zh: '冒籍', en: 'False Registration' },
      summary: { zh: '借别县籍贯应考，少几两盘费；被斥则连门都进不去。', en: 'Borrow another county’s registration to save a few coins; if exposed, you never get through the gate.' },
      preview: { zh: '银两 +6 · 被查 25% → 童试止步', en: 'Silver +6 · 25% caught → stopped at the entry gate' },
      fx: { silver: 6 },
      risky: { catchRate: 0.25, ending: 'tongshi-fail', label: { zh: '冒籍被斥', en: 'Exposed as a false registrant' } },
      itemId: 'maoji-wenshu', forbidden: true, notRecommended: true,
      effects: [
        { trigger: 'onRunStart', op: 'silverAdd', value: 6, note: 'tuned 简化入场收益；道具「冒籍文书」为 +20 银两/场额−15% 的完整版本' },
        { trigger: 'onRunStart', op: 'suspicionAdd', value: 2 },
        { trigger: 'onRunStart', op: 'markCrime', kind: 'major' },
      ],
      history: { label: '有据', sourceIds: ['njiemuseum-shihua', 'zhangjian'], note: { zh: '冒籍为定例所禁；张謇冒籍如皋应童试被揭发、几乎破产、后拨回南通。不美化冒籍。', en: 'False registration was prohibited; Zhang Jian’s own false registration was exposed and nearly ruined him. Not glamourised.' } },
    },
    {
      id: 'jiadai', name: { zh: '夹带', en: 'Concealed Crib' },
      summary: { zh: '带字纸入场；搜出来，就是除名，不得入场。', en: 'Carry written slips into the hall; if found, you are struck off and barred.' },
      preview: { zh: '银两 +2 · 文思 +4 · 被查 35% → 科考止步', en: 'Silver +2 · Wensi +4 · 35% caught → stopped at the qualifying test' },
      fx: { silver: 2, wensi: 4 },
      risky: { catchRate: 0.35, ending: 'kekao-fail', label: { zh: '夹带被搜出', en: 'Crib found in the search' } },
      itemId: 'jiadai-xiaochao', forbidden: true, notRecommended: true,
      effects: [
        { trigger: 'onRunStart', op: 'silverAdd', value: 2 },
        { trigger: 'onRunStart', op: 'wensiAdd', value: 4 },
        { trigger: 'onRunStart', op: 'suspicionAdd', value: 2 },
        { trigger: 'onRunStart', op: 'markCrime', kind: 'major' },
      ],
      history: { label: '有据', sourceIds: ['chinanews-soujian', 'chinanews-zuobi', 'njiemuseum-shihua'], note: { zh: '怀挟/夹带与搜检细目有据；不写藏法或制作。', en: 'Cribbing and search procedures are documented; no concealment method is described.' } },
    },
  ];

  /* --------------------------------------------------------------------------
   * profiles — 4 historical scenarios
   * ------------------------------------------------------------------------ */
  D.profiles = [
    {
      id: 'ming-wanli', order: 1, featured: false, recommended: false,
      name: { zh: '明万历 · 全国平均', en: 'Ming, Wanli era · National average' },
      short: { zh: '明万历', en: 'Ming Wanli' },
      era: { zh: '明 · 万历年间（1573–1620）', en: 'Ming · Wanli reign (1573–1620)' },
      badge: { zh: '五门全开 · 会试压卷', en: 'All five gates · signature papers' },
      preview: {
        zh: '唯一五门全开的史实基准：先考科考资格卷，再乡试三场；中举后可赴京会试，殿试只排名不黜落。',
        en: 'The one fully documented five-gate baseline: a qualifying paper, then three provincial sessions; after passing you may go to the capital—at the palace examination no one is eliminated.',
      },
      tagline: { zh: '五门全开 · 会试压卷', en: 'All Five Gates · Signature Papers for the Capital' },
      difficulty: 2,
      difficultyLabel: { zh: '标准 · 线最低（660）', en: 'Standard · lowest line (660)' },
      line: { juren: 660, huishi: 730, yijia: 800, zhuangyuan: 825 },
      fixedRelic: 'songyan-mo',
      environment: { id: 'wumen', name: { zh: '无固定环境修正', en: 'No fixed environment modifier' }, summary: { zh: '第一场固定主考「重经义」，其余两场从 8 主考池随机、不重复。', en: 'Session 1 is fixed to the Classics-favouring examiner; sessions 2–3 draw distinct examiners from the pool of 8.' }, environmentBySession: [null, null, null] },
      environmentBySession: [null, null, null],
      examinerBySession: ['zhong-jingyi', null, null],
      eventWeights: {},
      fixedEvents: {
        '1:entry': ['entrance-search'],
        '1:night': ['first-night'],
        '3:night': ['mid-autumn'],
        'session:before-submit': ['paper-call'],
        'session:end': ['seal-copy'],
        'session:before-start': ['kaoguan-rumor'],
      },
      refRateKey: 'ming',
      refRate: { min: 0.031, max: 0.0395, label: D.refRates.ming.label, text: D.refRates.ming.text },
      unique: {
        key: 'five-gates',
        title: { zh: '五门全开 · 会试压卷', en: 'All Five Gates · Signature Papers for the Capital' },
        summary: { zh: '科考资格卷 → 乡试三场 → 桂榜 → 赴京会试（3 张压卷换 c）→ 殿试（稳/搏，只排名）。', en: 'Qualifying paper → three provincial sessions → the list → metropolitan examination (3 signature papers give bonus c) → palace examination (steady/gamble, ranking only).' },
        rules: [
          { zh: '入场前先考「科考资格卷」：1 卷 3 笔，卷阶 ≥1 即过；未过 → `kekao-fail`。童试压缩为前情与史料卡，不单独设考。', en: 'Before entry you sit a qualifying paper: 1 scroll, 3 strokes, tier ≥1 passes; fail → kekao-fail. The entry test is compressed into backstory and a history card.' },
          { zh: '乡试三场照常；场 1 固定主考「重经义」（佳笔 +1、败笔 −1），场 2/3 从 8 主考池随机、不重复。', en: 'Three provincial sessions as usual; session 1 is fixed to the Classics-favouring examiner (success +1, slip −1); sessions 2–3 draw distinct examiners from the pool of 8.' },
          { zh: '中举后可止步（`juren-silence`，明为“中举止步”变体）或赴京会试：3 张压卷按 `c = clamp(round(20 × 压卷均值 / 10000) + 压卷印(+3), 0, 20)` 提供会试加成；殿试只排名，「稳」d=3 /「搏」d=10·8·6·3·2·0（辅助 5）。', en: 'After passing you may stop (juren-silence; for Ming this is “stopped after passing”, not the silent record) or go to the capital: 3 signature papers give c = clamp(round(20 × mean signature value / 10000) + seal (+3), 0, 20); the palace examination ranks only—steady d=3, gamble d=10·8·6·3·2·0 (assist 5).' },
          { zh: '明会试约 8.6%（时段平均）与乡试约 3.1%–3.95%（时段平均）仅作史料卡参照；不设“状元率”。', en: 'Ming metropolitan c. 8.6% and provincial c. 3.1%–3.95% (period averages) appear only in history cards; no “zhuangyuan odds” are shown.' },
        ],
        effects: [
          { trigger: 'onRunStart', op: 'qualifyExam', target: 'kekao', value: { strokes: 3, passLevel: 1, failEnding: 'kekao-fail' }, note: 'REFERENCE — engine config implements qualification' },
          { trigger: 'onSessionStart', op: 'fixExaminer', value: { session: 1, examinerId: 'zhong-jingyi' }, note: 'REFERENCE' },
          { trigger: 'onRunStart', op: 'unlockHuishi', value: true, note: 'REFERENCE' },
        ],
      },
      starter: { fixedRelic: 'songyan-mo', heirloomByFamily: { commoner: 'muqin-jiashu', gentry: 'shichuan-piyu', official: 'jiachuan-duanyan' } },
      historicalRef: {
        zh: '科考约 10%（郭培贵估算，时段平均）；乡试实际平均 3.95%（成化–嘉靖三十七）/ 3.1%（隆庆–明末）；会试约 8.6%（洪武–万历中平均）；殿试不黜落只排名（1057 年起）；童试无全国统一录取率。',
        en: 'Qualifying test c. 10% (Guo Peigui’s estimate, period average); provincial averages 3.95% (Chenghua–1558) and 3.1% (Longqing–end of Ming); metropolitan c. 8.6% (Hongwu–mid-Wanli); the palace examination has ranked without elimination since 1057; no national entry-test rate survives.',
      },
      history: {
        label: '有据',
        sourceIds: ['guo2006', 'wu2016', 'ming-quota', 'dianshi-rank', 'ihp-exam-questions', 'fhac-sanchang', 'libu-zhi-gao', 'hong-xiuquan'],
        note: {
          zh: '制度框架有据（科考/乡试/会试/殿试、重经义、殿试只排名）；资格卷/压卷/c/d/主考修正为游戏化。',
          en: 'The institutional frame is documented (qualifying test, provincial, metropolitan and palace examinations; Classics-first; ranking-only palace exam). The qualifying scroll, signature papers, c/d bonuses and examiner modifiers are game conventions.',
        },
      },
      sources: ['guo2006', 'wu2016', 'ming-quota', 'dianshi-rank', 'ihp-exam-questions', 'fhac-sanchang', 'libu-zhi-gao', 'hong-xiuquan', 'edict1905'],
    },
    {
      id: 'qing-qianlong-shandong', order: 2, featured: false, recommended: false,
      name: { zh: '清乾隆二十四年 · 山东', en: 'Qing, Qianlong 24 · Shandong' },
      short: { zh: '乾隆山东', en: 'Qianlong Shandong' },
      era: { zh: '清 · 乾隆二十四年（1759）', en: 'Qing · Qianlong 24 (1759)' },
      badge: { zh: '未时交卷 · 秋凉', en: 'Submit by wei hour · autumn chill' },
      preview: {
        zh: '未时交卷、每卷少一笔；秋凉来得早。适合稳卷、收笔纪律与灯温管理。',
        en: 'Submit by the wei hour with one stroke fewer per paper; autumn chill comes early. Rewards steady papers, stopping discipline and lamp management.',
      },
      tagline: { zh: '未时交卷 · 秋凉', en: 'Submit by Wei Hour · Autumn Chill' },
      difficulty: 2,
      difficultyLabel: { zh: '偏紧 · 时间压力（690）', en: 'Tight · time pressure (690)' },
      line: { juren: 690, huishi: 760, yijia: 810, zhuangyuan: 835 },
      fixedRelic: 'tong-shoulu',
      environment: { id: 'qiuliang', name: { zh: '秋凉', en: 'Autumn Chill' }, summary: { zh: '不设给烛；夜凉、干粮小炉事件权重 ×1.5，酷热 ×0.4，蚊虫 ×0.2。', en: 'No candles allowed; cold-night and food-fire weights ×1.5, heat ×0.4, mosquitoes ×0.2.' }, environmentBySession: ['qiuliang', 'qiuliang', 'qiuliang'] },
      environmentBySession: ['qiuliang', 'qiuliang', 'qiuliang'],
      examinerBySession: [null, null, null],
      eventWeights: { 'water-short': 0.3 },
      eventWeightsNote: { zh: '山东秋凉：环境 `qiuliang` 已含 cold-night/food-fire ×1.5、heat ×0.4、mosquito ×0.2；此处只列额外权重（water-short ×0.3），避免与引擎环境权重叠乘。', en: 'Shandong autumn chill: env qiuliang already applies cold-night/food-fire ×1.5, heat ×0.4, mosquito ×0.2; only the extra weight (water-short ×0.3) is listed here to avoid double multiplication with the engine’s environment weights.' },
      fixedEvents: {
        '1:entry': ['entrance-search'],
        '1:night': ['first-night'],
        '3:night': ['mid-autumn'],
        'session:before-submit': ['paper-call'],
        'session:end': ['seal-copy'],
        'session:before-start': ['kaoguan-rumor'],
      },
      refRateKey: 'shandong',
      refRate: { rate: 0.014, label: D.refRates.shandong.label, text: D.refRates.shandong.text },
      unique: {
        key: 'weishi-qiuliang',
        title: { zh: '未时交卷 · 秋凉', en: 'Submit by Wei Hour · Autumn Chill' },
        summary: { zh: '每卷落笔上限 8→7；灯温消耗维持工笔 −4 / 行笔 −7；不设给烛；秋凉事件权重。', en: 'Normal strokes per paper 8→7; lamp cost stays at −4 steady / −7 swift; no candles allowed; autumn-chill event weights.' },
        rules: [
          { zh: '每卷普通落笔上限 8→7（−1）；文思助笔不占额度。', en: 'Normal strokes per paper 8→7 (−1); surge strokes do not count against the limit.' },
          { zh: '每笔灯温消耗：工笔 −4 / 行笔 −7 / 文思 −2（tuned 基数；即 baseline 工笔 −5 / 行笔 −8 的“−1”已并入；山东不再额外扣减）。', en: 'Lamp cost per stroke: steady −4 / swift −7 / surge −2 (tuned base; the historical “−1” for Shandong is folded into the baseline-vs-tuned change, so no extra penalty is applied on top).' },
          { zh: '秋凉：`cold-night` 权重 ×1.5、`food-fire` ×1.5、`heat` ×0.4、`mosquito` ×0.2；不设给烛（夜烛只作照明/赶稿，不能逾未时）。', en: 'Autumn chill: cold-night ×1.5, food-fire ×1.5, heat ×0.4, mosquito ×0.2; no candles allowed (night light is for reading only, never for overrunning the deadline).' },
          { zh: '主考池 8 随机（不重复）；每场提前 1 场预告。', en: 'Examiners drawn from the pool of 8 without repetition; the next session’s examiner is announced one session ahead.' },
        ],
        effects: [
          { trigger: 'onRunStart', op: 'strokeLimitSet', value: 7, note: 'REFERENCE — engine config implements' },
          { trigger: 'onRunStart', op: 'lampCostSet', value: { gongbi: -4, xingbi: -7, wensi: -2 }, note: 'REFERENCE — same as tuned base' },
          { trigger: 'onRunStart', op: 'eventWeightMult', value: { 'cold-night': 1.5, 'food-fire': 1.5, heat: 0.4, mosquito: 0.2 }, note: 'REFERENCE' },
          { trigger: 'onRunStart', op: 'disableMechanic', value: 'gei-zhu', note: 'REFERENCE' },
        ],
      },
      starter: { fixedRelic: 'tong-shoulu', heirloomByFamily: { commoner: 'muqin-jiashu', gentry: 'shichuan-piyu', official: 'jiachuan-duanyan' } },
      historicalRef: {
        zh: '乾隆二十三年（1758）议准“出题第二日未刻（约下午 1–3 点）为限交卷放出”；1759 山东属“未时交卷、不给烛”阶段；乾隆二十四年山东乡试 4,800 人应试、取 69 人（约 1.4%，解额 69；Elman 统计、伍跃 2016 转引，单省单年，非全国平均）；秋凉/天气为合理推演；不编山东贡院号舍数。',
        en: 'In 1758 the deadline was fixed at the wei hour (c. 1–3 p.m.) on the second day; Shandong in 1759 was in the “submit by wei hour, no candles” phase; 4,800 candidates sat and 69 passed in 1759 (c. 1.4%; quota 69; Elman’s statistics, cited by Wu Yue 2016; one province, one year, not a national average). Autumn chill is a reasoned reconstruction; no cell count is invented for Shandong.',
      },
      history: {
        label: '有据',
        sourceIds: ['xuzeng-kechang', 'beida-time', 'wu2016', 'elman2000'],
        note: {
          zh: '未时交卷、不给烛与 1.4% 个案有据；秋凉/天气与笔数 −1、灯温、事件权重为合理推演/游戏化。',
          en: 'The wei-hour deadline, the candle ban and the 1.4% case are documented; the chill, the −1 stroke, lamp cost and event weights are reasoned reconstruction / game convention.',
        },
      },
      sources: ['xuzeng-kechang', 'beida-time', 'wu2016', 'njiemuseum-shihua'],
    },
    {
      id: 'qing-qianlong-jiangnan', order: 3, featured: false, recommended: false,
      name: { zh: '清乾隆三年 · 江南', en: 'Qing, Qianlong 3 · Jiangnan' },
      short: { zh: '乾隆江南', en: 'Qianlong Jiangnan' },
      era: { zh: '清 · 乾隆三年（1738）', en: 'Qing · Qianlong 3 (1738)' },
      badge: { zh: '给烛 · 秋老虎', en: 'Candles allowed · Tiger heat' },
      preview: {
        zh: '给烛：文思窗口多一笔、添烛更值；秋老虎：每卷起手体力 −2，湿热事件更密。',
        en: 'Candles allowed: one more surge stroke and more value from reheating; tiger heat: −2 body at each paper start and denser humid-heat events.',
      },
      tagline: { zh: '给烛 · 秋老虎', en: 'Candles Allowed · Tiger Heat' },
      difficulty: 3,
      difficultyLabel: { zh: '偏难 · 线最高（745）', en: 'Hard · highest line (745)' },
      line: { juren: 745, huishi: 760, yijia: 810, zhuangyuan: 835 },
      fixedRelic: 'beiyong-zhu',
      environment: { id: 'kushu', name: { zh: '秋老虎 / 酷热', en: 'Tiger Heat' }, summary: { zh: '环境 `kushu`（每卷起手体力 −2、`heat`/`water-short` 事件权重 ×2）+ 湿热事件（mosquito/bad-cell 等）权重上调。', en: 'Env kushu (−2 body at each paper start, heat/water-short event weights ×2) plus humid-heat events (mosquito/bad-cell etc.) weighted up.' }, environmentBySession: ['kushu', 'kushu', 'kushu'] },
      environmentBySession: ['kushu', 'kushu', 'kushu'],
      examinerBySession: [null, null, null],
      eventWeights: { mosquito: 2.0, 'bad-cell': 1.5, 'neighbor-fast': 1.5, latrine: 1.5, 'ink-blot': 1.2 },
      eventWeightsNote: { zh: '江南秋老虎：环境 `kushu` 已含 heat/water ×2 与每卷起手体力 −2；此处另加 mosquito ×2.0、bad-cell ×1.5、neighbor-fast/latrine ×1.5、ink-blot ×1.2（避免与引擎环境权重叠乘）。', en: 'Jiangnan tiger heat: env kushu already applies heat/water ×2 and −2 body per paper; this adds mosquito ×2.0, bad-cell ×1.5, neighbor-fast/latrine ×1.5, ink-blot ×1.2 (no double multiplication with the engine’s environment weights).' },
      fixedEvents: {
        '1:entry': ['entrance-search'],
        '1:night': ['first-night'],
        '3:night': ['mid-autumn'],
        'session:before-submit': ['paper-call'],
        'session:end': ['seal-copy'],
        'session:before-start': ['kaoguan-rumor'],
      },
      refRateKey: 'jiangnan',
      refRate: { rate: 0.007, label: D.refRates.jiangnan.label, text: D.refRates.jiangnan.text },
      unique: {
        key: 'geizhu-qiulaohu',
        title: { zh: '给烛 · 秋老虎', en: 'Candles Allowed · Tiger Heat' },
        summary: { zh: '给烛：文思窗口 +1 助笔、添烛 +30（银两 1、体力 3）；秋老虎：每卷起手体力 −2、湿热事件权重 ×1.5–2.0。', en: 'Candles allowed: +1 surge stroke, reheat +30 (1 silver, 3 body); tiger heat: −2 body per paper start, humid-heat event weights ×1.5–2.0.' },
        rules: [
          { zh: '给烛：文思窗口 +1 助笔（3→4）；添烛 +30（银两 1、体力 3；tuned 基准体力 2，给烛多耗 1）。', en: 'Candles allowed: surge window +1 stroke (3→4); reheat +30 (1 silver, 3 body; tuned base is 2 body, so candles cost 1 extra body).' },
          { zh: '秋老虎：环境 `kushu`（每卷起手体力 −2、`heat`/`water-short` 事件权重 ×2）；另加 `mosquito` ×2.0、`bad-cell` ×1.5、`neighbor-fast`/`latrine` ×1.5、`ink-blot` ×1.2（起手体力 −2 可被 小炉/姜汤/干粮袋 抵消）。', en: 'Tiger heat: env kushu (−2 body at each paper start, heat/water-short event weights ×2); plus mosquito ×2.0, bad-cell ×1.5, neighbor-fast/latrine ×1.5, ink-blot ×1.2 (the −2 body can be offset by stove, ginger broth or ration pouch).' },
          { zh: '主考池 8 随机（不重复）；每场提前 1 场预告。', en: 'Examiners drawn from the pool of 8 without repetition; the next session’s examiner is announced one session ahead.' },
        ],
        effects: [
          { trigger: 'onRunStart', op: 'windowStrokeAdd', value: 1, note: 'REFERENCE — engine config implements' },
          { trigger: 'onRunStart', op: 'reheatMod', value: { lamp: 30, silver: 1, body: -3 }, note: 'REFERENCE' },
          { trigger: 'onPaperStart', op: 'bodyAdd', value: -2, note: 'REFERENCE — 秋老虎起手体力 −2' },
          { trigger: 'onRunStart', op: 'eventWeightMult', value: { heat: 2.0, 'water-short': 1.5, mosquito: 2.0, 'bad-cell': 1.5 }, note: 'REFERENCE' },
        ],
      },
      starter: { fixedRelic: 'beiyong-zhu', heirloomByFamily: { commoner: 'muqin-jiashu', gentry: 'shichuan-piyu', official: 'jiachuan-duanyan' } },
      historicalRef: {
        zh: '乾隆三年（1738）江南乡试 17,000 人应试、取 126 人，约 0.7%（解额 126；Elman 统计、伍跃 2016 转引；江南为苏皖合闱考区，非“江南省”，单考区单年，非全国平均）；1738 处于乾隆二十三年（1758）前，夜烛传统仍在；秋老虎/蚊虫/粪桶为通制/合理推演；江南贡院 20,644 间为同治鼎盛数据，不能安到 1738。',
        en: 'In 1738 Jiangnan’s provincial examination had 17,000 candidates and 126 passes, c. 0.7% (quota 126; Elman’s statistics, cited by Wu Yue 2016; one year; Jiangnan was the Jiangsu–Anhui joint region, not a “Jiangnan province”). 1738 predates the 1758 deadline reform, so night candles were still allowed. Tiger heat, mosquitoes and the bad cell are general conditions / reasoned reconstruction; the 20,644 cells of the Jiangnan hall belong to the Tongzhi peak and are not projected back to 1738.',
      },
      history: {
        label: '有据',
        sourceIds: ['wu2016', 'elman2000', 'beida-time', 'xuzeng-kechang', 'njiemuseum-shihua'],
        note: {
          zh: '0.7% 个案与 1758 前给烛传统有据；给烛 +1 助笔/体力 −2/事件权重为游戏化；不把同治号舍数安到 1738。',
          en: 'The 0.7% case and the pre-1758 candle tradition are documented; the +1 surge stroke, −2 body and event weights are game conventions; Tongzhi-era cell counts are not projected to 1738.',
        },
      },
      sources: ['wu2016', 'beida-time', 'xuzeng-kechang', 'njiemuseum-shihua'],
    },
    {
      id: 'qing-daoguang-zhejiang', order: 4, featured: true, recommended: true,
      name: { zh: '清道光 · 浙江', en: 'Qing, Daoguang era · Zhejiang' },
      short: { zh: '道光浙江', en: 'Daoguang Zhejiang' },
      era: { zh: '清 · 道光年间（1821–1850）', en: 'Qing · Daoguang reign (1821–1850)' },
      badge: { zh: '林则徐监试 · 三候', en: 'Lin Zexu as monitor · Three Watches' },
      preview: {
        zh: '主打磨剧本：林则徐 1822 年监试的三段天气（初七初八甚热 → 十二夜凉 → 十六雨）化作三场压力；搜检严，只惩罚越规者。',
        en: 'The flagship scenario: Lin Zexu’s 1822 weather sequence (heat on the 7th–8th, chill on the 12th, rain on the 16th) becomes three sessions of pressure; strict search punishes only those who break the rules.',
      },
      tagline: { zh: '林则徐监试 · 三候', en: 'Lin Zexu as Monitor · Three Watches' },
      difficulty: 3,
      difficultyLabel: { zh: '主打磨 · 综合（730）', en: 'Flagship · mixed (730)' },
      line: { juren: 730, huishi: 760, yijia: 810, zhuangyuan: 835 },
      fixedRelic: 'youzhi',
      environment: {
        id: 'sanhou', name: { zh: '三候：秋老虎 / 夜凉 / 雨夜', en: 'Three Watches: Tiger Heat / Cold Night / Rainy Night' },
        summary: { zh: '场 1 秋老虎（环境 `kushu`）；场 2 夜凉（`cold-night` ×2、起手灯温 −4）；场 3 雨夜（环境 `yuye`）。', en: 'Session 1 tiger heat (env kushu); session 2 cold night (cold-night ×2, −4 lamp at paper start); session 3 rainy night (env yuye).' },
        environmentBySession: ['kushu', 'yeliang', 'yuye'],
      },
      environmentBySession: ['kushu', 'yeliang', 'yuye'],
      examinerBySession: [null, null, null],
      eventWeights: {
        mosquito: 2.0, 'bad-cell': 1.5, 'neighbor-collapse': 1.5, 'neighbor-fast': 1.5,
        'seal-copy-rumor': 1.5, 'candle-wind': 1.5, 'ink-blot': 1.2,
      },
      eventWeightsNote: { zh: '浙江三候：环境 `kushu`（S1：起手体力 −2、heat/water ×2）、`yeliang`（S2：起手灯温 −4、cold-night ×2）、`yuye`（S3：灯温每笔额外 −1、rain-leak/ink-blot ×2、rain-leak/rain-exit 必发）已由引擎环境权重承担；此处只列额外权重（mosquito 2.0、bad-cell 1.5、neighbor ×1.5、seal-copy-rumor 1.5、candle-wind 1.5、ink-blot 1.2），避免叠乘。', en: 'Zhejiang three watches: env kushu (S1: −2 body at paper start, heat/water ×2), yeliang (S2: −4 lamp at paper start, cold-night ×2) and yuye (S3: −1 extra lamp per stroke, rain-leak/ink-blot ×2, rain-leak/rain-exit forced) are applied by the engine’s environment weights; only extra weights are listed here (mosquito 2.0, bad-cell 1.5, neighbor ×1.5, seal-copy-rumor 1.5, candle-wind 1.5, ink-blot 1.2) to avoid double multiplication.' },
      forcedEvents: [
        { session: 1, time: 'entry', id: 'entrance-search' },
        { session: 3, time: 'night', id: 'rain-leak' },
        { session: 3, time: 'exit', id: 'rain-exit' },
        { session: 3, time: 'night', id: 'mid-autumn', once: true },
        { session: 'each', time: 'before-submit', id: 'paper-call' },
      ],
      fixedEvents: {
        '1:entry': ['entrance-search'],
        '1:night': ['first-night'],
        '3:night': ['mid-autumn', 'rain-leak'],
        '3:exit': ['rain-exit'],
        'session:before-submit': ['paper-call'],
        'session:end': ['seal-copy'],
        'session:before-start': ['kaoguan-rumor'],
      },
      refRateKey: 'zhejiang',
      refRate: { rate: 0.0094, label: D.refRates.zhejiang.label, text: D.refRates.zhejiang.text },
      unique: {
        key: 'sanhou-soujian',
        title: { zh: '林则徐监试 · 三候', en: 'Lin Zexu as Monitor · Three Watches' },
        summary: { zh: '搜检严（被查率 ×1.5，只影响禁物/越规）；场 1 秋老虎、场 2 夜凉、场 3 雨夜；中秋加饼；未时交卷。', en: 'Strict search (caught rate ×1.5, only for forbidden/rule-breaking); session 1 tiger heat, session 2 cold night, session 3 rainy night; Mid-Autumn extra cakes; wei-hour deadline.' },
        rules: [
          { zh: '搜检严：嫌疑查验被查率 ×1.5（只影响禁物/越规，守规玩家无感）；入场时若嫌疑 ≥1，额外查验 1 次。', en: 'Strict search: caught rate ×1.5 (affects only forbidden items and rule-breaking; honest players feel nothing); at entry, if suspicion ≥1, one extra check.' },
          { zh: '三候 · 场 1 秋老虎：环境 `kushu`（每卷起手体力 −2；`heat`/`water-short` 事件权重 ×2）。', en: 'Three Watches · Session 1 Tiger Heat: env kushu (−2 body at each paper start; heat/water-short event weights ×2).' },
          { zh: '三候 · 场 2 夜凉：`cold-night` 权重 ×2；每卷起手灯温 −4。', en: 'Three Watches · Session 2 Cold Night: cold-night weight ×2; −4 lamp at each paper start.' },
          { zh: '三候 · 场 3 雨夜：环境 `yuye`（灯温每笔额外 −1、`rain-leak`/`ink-blot` 权重 ×2）；`rain-leak`、`rain-exit` 场 3 必发。', en: 'Three Watches · Session 3 Rainy Night: env yuye (1 extra lamp per stroke, rain-leak/ink-blot weights ×2); rain-leak and rain-exit are forced in session 3.' },
          { zh: '中秋加饼：`mid-autumn` 必发；事件结算后追加 体力 +10、心神 +8（在所选选项效果之外）。', en: 'Mid-Autumn extra cakes: mid-autumn is forced; after the chosen option resolves, add +10 body and +8 mind on top.' },
          { zh: '未时交卷：`paper-call` 每场必发（默认收笔）。', en: 'Wei-hour deadline: paper-call is forced before every submission (default is to stop).' },
          { zh: '主考池 8 随机（不重复）；每场提前 1 场预告。', en: 'Examiners drawn from the pool of 8 without repetition; the next session’s examiner is announced one session ahead.' },
        ],
        effects: [
          { trigger: 'onRunStart', op: 'suspicionRateMult', value: 1.5, note: 'REFERENCE — engine config implements' },
          { trigger: 'onRunStart', op: 'extraEntryCheck', value: { ifSuspicionAtLeast: 1, checks: 1 }, note: 'REFERENCE' },
          { trigger: 'onRunStart', op: 'environmentBySession', value: { 1: 'kushu', 2: 'yeliang', 3: 'yuye' }, note: 'REFERENCE' },
          { trigger: 'onPaperStart', op: 'bodyAdd', value: -2, cond: { session: 1 }, note: 'REFERENCE — 场1 秋老虎起手' },
          { trigger: 'onSessionStart', op: 'eventWeightMult', value: { 'cold-night': 2 }, cond: { session: 2 }, note: 'REFERENCE — 场2 夜凉' },
          { trigger: 'onPaperStart', op: 'lampAdd', value: -4, cond: { session: 2 }, note: 'REFERENCE — 场2 夜凉起手灯温 −4' },
          { trigger: 'onRunStart', op: 'forcedEvents', value: { session: 3, ids: ['rain-leak', 'rain-exit'] }, note: 'REFERENCE — engine config yuye.forcedEvents' },
          { trigger: 'onEvent', op: 'eventBonus', value: { eventId: 'mid-autumn', body: 10, mind: 8 }, note: 'REFERENCE — 中秋加饼' },
          { trigger: 'onSessionStart', op: 'forceEvent', value: { ids: ['paper-call'] }, note: 'REFERENCE — 未时交卷' },
        ],
      },
      starter: { fixedRelic: 'youzhi', heirloomByFamily: { commoner: 'muqin-jiashu', gentry: 'shichuan-piyu', official: 'jiachuan-duanyan' } },
      historicalRef: {
        zh: '道光年间浙江乡试解额 94 名，伍跃按约一万人估算约 0.94%（估算；非实录应试数、非全国平均、非个人概率）；道光二年（1822）壬午科林则徐监试（非主考；主考顾皋、陈銮）《壬午日记》释读：10,552 人、10,826 间、约 800 誊录书手、初七初八甚热、十二夜凉、十六雨、月饼四枚、初十三鼓、十三二鼓、十六戌刻彻场、贴出 18/7/15（原日记待核）；未时交卷为乾隆二十三年（1758）定例，1822 实记三鼓/二鼓/戌刻；搜检/弥封/誊录/对读/中秋有据；三候数值/搜检 ×1.5/主考与“未时交卷”游戏化表现为游戏化；童试/科考/会试无统计（会试为制度剧本）。',
        en: 'Zhejiang’s Daoguang provincial quota was 94 places; Wu Yue’s estimate of c. 0.94% assumes c. 10,000 candidates (an estimate—not an actual count, not a national average, not personal odds). The 1822 Renwu sitting, recorded by the monitor Lin Zexu (not chief examiner; the chief examiners were Gu Gao and Chen Luan), as read from his diary: 10,552 candidates, 10,826 cells, c. 800 copyists, heat on the 7th–8th, chill on the 12th, rain on the 16th, four mooncakes per cell, submission by the wei hour, and 18/7/15 papers posted out (original diary pending verification). Search, sealing, copying, collation, Mid-Autumn and the wei-hour deadline are documented; the three-watches values, strict-search ×1.5 and examiner modifiers are game conventions. No reliable statistics survive for entry, qualifying or metropolitan examinations (the capital stretch is an institutional script).',
      },
      history: {
        label: '有据',
        sourceIds: ['lin-zexu-rinwu', 'wu2016', 'njiemuseum-shihua', 'xuzeng-kechang', 'beida-time', 'chinanews-soujian', 'chinanews-zuobi', 'shang-yanliu', 'zhujuan', 'chunmuseum-dianming'],
        note: {
          zh: '0.94% 口径、1822 天气序列、搜检/弥封/誊录/对读/中秋有据；未时交卷为乾隆二十三年定例（1822 日记实记初十三鼓、十三二鼓、十六戌刻，待核原日记）；三候数值、搜检 ×1.5、中秋加饼、主考修正与“未时交卷”游戏化表现为游戏化；林则徐只作监试背景，不虚构对话、不写成主考。',
          en: 'The 0.94% wording, the 1822 weather sequence, search, sealing, copying, collation, Mid-Autumn and the wei-hour deadline are documented; the three-watches values, strict search ×1.5, extra cakes and examiner modifiers are game conventions. Lin Zexu appears only as the historical monitor—no invented dialogue, and he is never made chief examiner.',
        },
      },
      sources: ['lin-zexu-rinwu', 'wu2016', 'njiemuseum-shihua', 'xuzeng-kechang', 'beida-time', 'chinanews-soujian', 'chinanews-zuobi', 'shang-yanliu', 'zhujuan', 'chunmuseum-dianming'],
    },
  ];

  /* --------------------------------------------------------------------------
   * families — 3 starting backgrounds (do NOT change pass lines or base bags)
   * ------------------------------------------------------------------------ */
  D.families = [
    {
      id: 'commoner', order: 1,
      name: { zh: '平民 · 寒素', en: 'Commoner · Frugal Scholar' },
      short: { zh: '平民', en: 'Commoner' },
      tagline: { zh: '“灯烛钱能省则省，稳着写。”', en: '“Save where you can on candles; write steady.”' },
      silver: 6, body: 76, mind: 76,
      relic: 'muqin-jiashu', heirloom: 'muqin-jiashu', consumables: [],
      starterLine: { zh: '你带着母亲的家书、几块碎银和一口袋干粮入场；灯烛钱能省则省，稳着写。', en: 'You enter with your mother’s letter, a few pieces of silver and a pouch of rations. Save on candles where you can, and write steady.' },
      mechanics: [
        {
          id: 'hansu', title: { zh: '寒素', en: 'Frugal' },
          summary: { zh: '每卷首次添烛免银两（仍耗体力；tuned 体力 2）。', en: 'The first reheat each paper costs no silver (body still applies; tuned: 2 body).' },
          effects: [{ trigger: 'onReheat', op: 'reheatMod', firstFreeSilverPerScroll: 1, note: 'REFERENCE — engine config implements' }],
        },
        {
          id: 'hansu-events', title: { zh: '有人惦记，也容易被盘费困住', en: 'Someone remembers you; money is tight' },
          summary: { zh: '`letter-home`、`family-pawn` 事件权重 ×1.5。', en: 'letter-home and family-pawn event weights ×1.5.' },
          effects: [{ trigger: 'static', op: 'eventWeightMult', ids: ['letter-home', 'family-pawn'], mult: 1.5, note: 'REFERENCE' }],
        },
      ],
      costs: [{ zh: '起步银两最少、体力/心神最低；没有师承/家传器物；首场若乱买文房，第二场可能连添烛都紧。', en: 'Lowest starting silver, body and mind; no teacher’s notes or heirloom; overspend in session 1 and you may struggle to afford candles in session 2.' }],
      cost: { zh: '起步银两最少、体力/心神最低；没有师承/家传器物。', en: 'Lowest starting silver, body and mind; no teacher’s notes or heirloom.' },
      eventWeights: { 'letter-home': 1.5, 'family-pawn': 1.5 },
      history: {
        label: '游戏化',
        sourceIds: ['he1962', 'xu2017', 'beattie1979', 'zhujuan', 'lin-zexu-rinwu'],
        note: {
          zh: '寒素/添烛免银两为游戏化标签；何炳棣（明清进士中出身三代无功名者比例）、徐泓（56%）、Beattie（桐城批评）并置说明科举既是流动渠道也受阶层影响，不是游戏概率；中举线/场额/签袋全同。',
          en: '“Frugal” and free-silver reheating are game labels. Ho Ping-ti, Xu Hong (56%) and Beattie’s Tongcheng critique are set side by side to show the examination as both a channel of mobility and a class-bound institution—not as game odds. Pass lines, quotas and bags are identical across families.',
        },
      },
      sources: ['he1962', 'xu2017', 'beattie1979', 'zhujuan', 'lin-zexu-rinwu'],
    },
    {
      id: 'gentry', order: 2,
      name: { zh: '士绅 · 书香', en: 'Gentry · Scholarly Household' },
      short: { zh: '士绅', en: 'Gentry' },
      tagline: { zh: '“考前的风声，你听得比别人清楚些。”', en: '“You hear the wind before an exam more clearly than most.”' },
      silver: 11, body: 78, mind: 78,
      relic: 'shichuan-piyu', heirloom: 'shichuan-piyu',
      consumables: [{ id: 'dingshen-wan', count: 1 }],
      starterLine: { zh: '你带着老师批过的旧稿、一丸定神药入场；考前的风声，你听得比别人清楚些。', en: 'You enter with your teacher’s annotated drafts and a calming pill; you hear the wind before an exam more clearly than most.' },
      mechanics: [
        {
          id: 'shiyou', title: { zh: '师友', en: 'Teachers and Friends' },
          summary: { zh: '每场 `kaoguan-rumor` 的“打听”免费（自动显示主考完整规则与反制提示）；`letter-home` 权重 ×1.3。', en: 'Asking around in kaoguan-rumor is free each session (full examiner rules and counter hints shown); letter-home weight ×1.3.' },
          effects: [
            { trigger: 'static', op: 'kaoguanRumorFree', note: 'REFERENCE — engine config implements' },
            { trigger: 'static', op: 'eventWeightMult', ids: ['letter-home'], mult: 1.3, note: 'REFERENCE' },
          ],
        },
      ],
      costs: [{ zh: '中规中矩：没有官宦的银两/端砚，也没有平民的免银两添烛；需要自己找 build 方向。', en: 'Middle of the road: no official’s silver and inkstone, no commoner’s free-silver reheating; you must find your own build.' }],
      cost: { zh: '中规中矩；需要自己找 build 方向。', en: 'Middle of the road; you must find your own build.' },
      eventWeights: { 'letter-home': 1.3 },
      history: {
        label: '游戏化',
        sourceIds: ['he1962', 'xu2017', 'beattie1979', 'zhujuan'],
        note: {
          zh: '士绅家族在教育/藏书/师友网络上占优（何炳棣/徐泓/Beattie）；“师友/免费打听”为游戏化机制，不改变中举线。',
          en: 'Gentry families enjoyed advantages in education, libraries and networks (Ho, Xu, Beattie); “teachers and friends / free information” is a game mechanic and does not change pass lines.',
        },
      },
      sources: ['he1962', 'xu2017', 'beattie1979', 'zhujuan'],
    },
    {
      id: 'official', order: 3,
      name: { zh: '官宦 · 门第', en: 'Official · Established House' },
      short: { zh: '官宦', en: 'Official' },
      tagline: { zh: '“但盯着你的人，也更多。”', en: '“But more eyes are on you, too.”' },
      silver: 18, body: 80, mind: 82,
      relic: 'jiachuan-duanyan', heirloom: 'jiachuan-duanyan',
      consumables: [{ id: 'anshen-xiang', count: 1 }],
      starterLine: { zh: '你带着家传的端砚、一丸安神香和更厚的盘缠入场；但盯着你的人，也更多。', en: 'You enter with the family Duan inkstone, a soothing incense and a heavier purse; but more eyes are on you, too.' },
      mechanics: [
        {
          id: 'mendi', title: { zh: '门第', en: 'Established House' },
          summary: { zh: '开局银两 +12（18）、家传端砚、安神香 ×1；`kaoguan-rumor` 打听免费（师友网络）。', en: 'Starting silver +12 (18), the heirloom Duan inkstone, one soothing incense; kaoguan-rumor asking is free (networks).' },
          effects: [
            { trigger: 'static', op: 'kaoguanRumorFree', note: 'REFERENCE — engine config implements' },
          ],
        },
        {
          id: 'mendi-lei', title: { zh: '门第之累', en: 'Weight of the House' },
          summary: { zh: '场末若未达场额，额外心神 −4；`guanjie-temptation`、`kechang-an-rumor` 与暗摊权重 ×1.5；不能选“寒素”添烛免银两。', en: 'If a session ends short of quota, −4 extra mind; guanjie-temptation, kechang-an-rumor and the dark stall weigh ×1.5; cannot use the commoner’s free-silver reheat.' },
          effects: [
            { trigger: 'onSessionEnd', op: 'shortfallMindPenalty', value: -4, cond: { quotaMissed: true }, note: 'REFERENCE — engine config implements' },
            { trigger: 'static', op: 'eventWeightMult', ids: ['guanjie-temptation', 'kechang-an-rumor'], mult: 1.5, note: 'REFERENCE' },
          ],
        },
      ],
      costs: [{ zh: '门第之累：场末未达场额额外心神 −4；更易被“门路”找上门（诱惑/科场案事件权重 ×1.5）；不能享受寒素免银两添烛。', en: 'Weight of the house: −4 extra mind when a session misses quota; more temptation and scandal events (weights ×1.5); no free-silver reheating.' }],
      cost: { zh: '门第之累：场末未达场额额外心神 −4；更易被“门路”找上门。', en: 'Weight of the house: −4 extra mind on a shortfall; more “back-road” approaches.' },
      eventWeights: { 'guanjie-temptation': 1.5, 'kechang-an-rumor': 1.5, 'family-pawn': 0.8 },
      history: {
        label: '游戏化',
        sourceIds: ['he1962', 'xu2017', 'beattie1979', 'zhujuan'],
        note: {
          zh: '官宦优势（+12 银两 + R 传家宝 + 消耗品）与代价（门第之累/更高诱惑）为游戏化设计；中举线/场额/签袋/主考/卷评与平民、士绅全同；避免“官宦必胜”。',
          en: 'The official’s edge (+12 silver, an R heirloom, a consumable) and costs (pressure, more temptation) are game design; pass lines, quotas, bags, examiners and affixes are identical to the other families—no “officials always win”.',
        },
      },
      sources: ['he1962', 'xu2017', 'beattie1979', 'zhujuan'],
    },
  ];

  /* --------------------------------------------------------------------------
   * patterns — 7 scroll patterns (6 + 1 hidden)
   * ------------------------------------------------------------------------ */
  D.patterns = [
    {
      id: 'lianzhu', order: 1, name: { zh: '连珠', en: 'Chain of Pearls' }, hidden: false,
      summary: { zh: '连续 3 次佳笔（或单卷佳笔 ≥4）：卷值 +20%。', en: '3 successes in a row (or ≥4 successes in one paper): paper value +20%.' },
      rules: { zh: '单卷内连续 3 笔普通落笔为佳笔，或本卷佳笔（含朱丝栏/旧程文记入）≥4 时成立；收笔结算一次，卷值 +20%。', en: 'Holds when 3 ordinary strokes in a row are successes, or the paper has ≥4 successes (including granted ones); settles once at paper end: value +20%.' },
      progressText: { zh: '连珠 {n}/3 · 佳笔 {m}/4', en: 'Chain {n}/3 · Successes {m}/4' },
      condition: { type: 'streak', ticket: 'success', count: 3, alt: { successAtLeast: 4 } },
      effects: [{ trigger: 'onPaperEnd', op: 'patternMult', value: 1.2, pattern: 'lianzhu', note: '游戏化；引擎若未实装卷式可忽略（approx）' }],
      multiplier: 1.2, archetypes: ['工笔稳卷', '佳笔流'], icon: 'assets/art/v3/symbols/pattern-lianzhu.svg',
      history: { label: '游戏化', sourceIds: [], note: { zh: '卷式为游戏化组合（借鉴 Balatro 牌型/StS 关键词），只看签序列与笔法，不涉史实制度。', en: 'Patterns are a game convention (inspired by poker-like combos and roguelike keywords); they read only slip sequences and posture, not historical rules.' } },
    },
    {
      id: 'huifeng', order: 2, name: { zh: '回锋', en: 'Turn of the Brush' }, hidden: false,
      summary: { zh: '败笔后紧接佳笔/神来（每卷 1 次）：卷阶 +1。', en: 'A success or great right after a slip (once per paper): paper tier +1.' },
      rules: { zh: '败笔之后紧接佳笔或神来之笔，每卷触发 1 次：卷阶 +1（不占神来 +2；不等于重算全卷乘区，仅在结算时补 1 阶）。', en: 'A success or great immediately after a slip, once per paper: tier +1 (separate from the great’s +2; a +1 tier adjustment at settlement).' },
      progressText: { zh: '回锋：败笔后接佳/神 0/1', en: 'Turn: success/great after slip 0/1' },
      condition: { type: 'afterSlip', ticketIn: ['success', 'great'], perPaper: 1 },
      effects: [{ trigger: 'onPaperEnd', op: 'patternLevelAdd', value: 1, pattern: 'huifeng', note: 'approx — 引擎若未实装卷式可忽略' }],
      archetypes: ['护卷', '行笔', '损伤流'], icon: 'assets/art/v3/symbols/pattern-huifeng.svg',
      history: { label: '游戏化', sourceIds: [] },
    },
    {
      id: 'dianjing', order: 3, name: { zh: '点睛', en: 'The Finishing Dot' }, hidden: false,
      summary: { zh: '神来之后紧接佳笔（每卷 1 次）：神来朱批倍率 +0.25。', en: 'A success right after a great (once per paper): great multiplier +0.25.' },
      rules: { zh: '神来之笔之后紧接佳笔，每卷触发 1 次：本卷神来之笔的卷值倍率由 ×2.5 提为 ×2.75（只作用于神来乘区，不叠乘）。', en: 'A success immediately after a great, once per paper: the great multiplier becomes ×2.75 instead of ×2.5 (applied to the great factor only).' },
      progressText: { zh: '点睛：神来后接佳笔 0/1', en: 'Finishing dot: success after great 0/1' },
      condition: { type: 'afterGreat', ticketIn: ['success'], perPaper: 1 },
      effects: [{ trigger: 'onPaperEnd', op: 'patternGreatBonus', value: 0.25, pattern: 'dianjing', note: 'approx — 引擎若未实装卷式可忽略' }],
      archetypes: ['行笔神来'], icon: 'assets/art/v3/symbols/pattern-dianjing.svg',
      history: { label: '游戏化', sourceIds: [] },
    },
    {
      id: 'chunhou', order: 4, name: { zh: '醇厚', en: 'Mellow Depth' }, hidden: false,
      summary: { zh: '单卷平笔 ≥3：文思 +2、卷值 +15%。', en: '≥3 plain strokes in one paper: wensi +2, value +15%.' },
      rules: { zh: '单卷平笔（含助笔平笔）≥3 时成立；收笔结算一次：文思 +2、卷值 +15%。', en: 'Holds at ≥3 plain strokes (including surge strokes); settles once at paper end: wensi +2 and value +15%.' },
      progressText: { zh: '醇厚：平笔 {n}/3', en: 'Mellow: plain strokes {n}/3' },
      condition: { holdsAtLeast: 3 },
      effects: [
        { trigger: 'onPaperEnd', op: 'patternMult', value: 1.15, pattern: 'chunhou' },
        { trigger: 'onPaperEnd', op: 'wensiAdd', value: 2, pattern: 'chunhou' },
      ],
      multiplier: 1.15, archetypes: ['平笔文思'], icon: 'assets/art/v3/symbols/pattern-chunhou.svg',
      history: { label: '游戏化', sourceIds: [] },
    },
    {
      id: 'xianzhong', order: 5, name: { zh: '险中', en: 'Peril Within' }, hidden: false,
      summary: { zh: '单卷行笔 ≥3 且未破卷：卷值 +25%。', en: '≥3 swift strokes in one paper and no break: value +25%.' },
      rules: { zh: '行笔卷中普通行笔落笔 ≥3 次且本卷未破卷时成立；收笔结算一次：卷值 +25%。', en: 'Holds when a swift-hand paper has ≥3 ordinary swift strokes and no break; settles once at paper end: value +25%.' },
      progressText: { zh: '险中：行笔 {n}/3 · 未破卷', en: 'Peril: swift strokes {n}/3 · no break' },
      condition: { posture: 'xingbi', xingStrokesAtLeast: 3, noBreak: true },
      effects: [{ trigger: 'onPaperEnd', op: 'patternMult', value: 1.25, pattern: 'xianzhong' }],
      multiplier: 1.25, archetypes: ['行笔豪赌'], icon: 'assets/art/v3/symbols/pattern-xianzhong.svg',
      history: { label: '游戏化', sourceIds: [] },
    },
    {
      id: 'wanbi', order: 6, name: { zh: '完璧', en: 'Whole as Jade' }, hidden: false,
      summary: { zh: '无败笔/破卷且佳笔 ≥4：卷值 +30%；免疫誊录抹词条。', en: 'No slips or breaks and ≥4 successes: value +30%; immune to copy-room strikethrough.' },
      rules: { zh: '本卷无败笔、无破卷且佳笔（含记入）≥4 时成立；收笔结算一次：卷值 +30%；若启用“誊录严/抹词条”，免疫其负面。', en: 'Holds when the paper has no slip and no break and ≥4 successes (including granted ones); settles once at paper end: value +30%; immune to copy-room affix stripping if that rule is enabled.' },
      progressText: { zh: '完璧：无败/破 · 佳笔 {m}/4', en: 'Whole: no slip/break · successes {m}/4' },
      condition: { noDamage: true, noBreak: true, successAtLeast: 4 },
      effects: [{ trigger: 'onPaperEnd', op: 'patternMult', value: 1.3, pattern: 'wanbi', note: 'approx — 免疫誊录抹词条视引擎是否启用' }],
      multiplier: 1.3, archetypes: ['工笔稳卷', '护卷'], icon: 'assets/art/v3/symbols/pattern-wanbi.svg',
      history: { label: '游戏化', sourceIds: [] },
    },
    {
      id: 'sanyuan', order: 7, name: { zh: '三元', en: 'Three Firsts' }, hidden: true,
      summary: { zh: '单卷神来 ≥3：卷值 ×1.5 + 专属朱批。', en: '≥3 greats in one paper: value ×1.5 plus a special vermilion flourish.' },
      rules: { zh: '单卷神来之笔 ≥3（含升签/墨海等改判结果）时成立；收笔结算一次：卷值 ×1.5，并触发专属朱批演出。隐藏卷式，图鉴解锁前不显示进度。', en: 'Holds at ≥3 greats in one paper (including upgrades); settles once at paper end: value ×1.5 plus a special vermilion flourish. Hidden until unlocked in the codex.' },
      progressText: { zh: '三元：神来 {n}/3（隐藏）', en: 'Three Firsts: greats {n}/3 (hidden)' },
      condition: { greatsAtLeast: 3 },
      effects: [{ trigger: 'onPaperEnd', op: 'patternMult', value: 1.5, pattern: 'sanyuan' }],
      multiplier: 1.5, archetypes: ['神来/反应大师'], icon: 'assets/art/v3/symbols/pattern-sanyuan.svg', hidden: true,
      history: { label: '游戏化', sourceIds: ['mingshi-shanglu'], note: { zh: '“三元”借科举贺语（连中解元/会元/状元）；旧史称商辂三元，并提黄观；本处仅为游戏化卷式名，不承诺必中。', en: '“Three Firsts” borrows an examination honorific (first in provincial, metropolitan and palace lists); the game uses it only as a pattern name, never as a promise.' } },
    },
  ];

  /* --------------------------------------------------------------------------
   * tickets — 5 base outcomes + 12 special slips
   * ------------------------------------------------------------------------ */
  D.tickets = {
    order: ['break', 'damage', 'hold', 'success', 'great'],
    bags: D.meta.balance.bag,
    base: {
      break: {
        id: 'break', key: 'break', name: { zh: '破卷', en: 'Break' }, short: { zh: '破', en: 'Break' },
        symbol: 'sign-break', icon: 'assets/art/v3/symbols/slip-break.svg',
        tierDelta: null, valueMult: 0, wensiGain: 0, destroysPaper: true,
        summary: { zh: '本卷毁，卷值作废；可被护卷/重抄改判。', en: 'The paper is ruined and its value void; protection or recopy may convert it.' },
        rules: { zh: '破卷：本卷立即毁（卷阶归 0、卷值作废）；旧毡/澄心纸/祖传旧毡/朱衣点头可改判败笔，备稿纸可改判“重抄”（卷阶与乘区归 0，固定加值保留）；文思窗口内破卷签为 0。', en: 'Break: the paper is destroyed at once (tier 0, value void); old felt / Chengxin paper / ancestral felt / vermilion robe may convert it to a slip, spare draft paper to a recopy (tier and multipliers reset to 0, flat bonuses kept). The surge bag has 0 breaks.' },
        history: { label: '游戏化', sourceIds: [], note: { zh: '破卷为游戏化风险；历史上“贴出/曳白/污卷”有据，但“一笔碎卷”不是史实规则。', en: 'A “break” is a game risk; posting-out, blank papers and blots are documented, but “one stroke ruins the scroll” is not a historical rule.' } },
      },
      damage: {
        id: 'damage', key: 'damage', name: { zh: '败笔', en: 'Slip' }, short: { zh: '败', en: 'Slip' },
        symbol: 'sign-damage', icon: 'assets/art/v3/symbols/slip-damage.svg',
        tierDelta: -1, valueMult: 2 / 3, wensiGain: 0, destroysPaper: false,
        summary: { zh: '卷阶 −1（最低 0），卷值 ×(2/3)；不充文思。', en: 'Tier −1 (min 0), value ×2/3; no wensi.' },
        rules: { zh: '败笔：卷阶 −1（最低 0），卷值乘区 ×(2/3)；不充文思；可触发旧笔、回锋、支离等联动。', en: 'Slip: tier −1 (min 0), value multiplier ×2/3; no wensi; triggers worn brush, turn-of-brush, fragmented and similar effects.' },
        history: { label: '游戏化', sourceIds: [] },
      },
      hold: {
        id: 'hold', key: 'hold', name: { zh: '平笔', en: 'Plain Stroke' }, short: { zh: '平', en: 'Plain' },
        symbol: 'sign-hold', icon: 'assets/art/v3/symbols/slip-hold.svg',
        tierDelta: 0, valueMult: 1, wensiGain: 1, destroysPaper: false,
        summary: { zh: '卷阶不变，文思 +1；可触发平笔流。', en: 'Tier unchanged, wensi +1; feeds plain-stroke builds.' },
        rules: { zh: '平笔：卷阶不变，卷值不变，文思 +1；铜镇纸/古拙/简峭/圆融/千字文等以平笔为触发。', en: 'Plain stroke: tier and value unchanged, wensi +1; triggers brass paperweight, plain-archaic, terse, rounded and Thousand-Character effects.' },
        history: { label: '游戏化', sourceIds: [] },
      },
      success: {
        id: 'success', key: 'success', name: { zh: '佳笔', en: 'Success' }, short: { zh: '佳', en: 'Success' },
        symbol: 'sign-success', icon: 'assets/art/v3/symbols/slip-success.svg',
        tierDelta: 1, valueMult: 1.5, wensiGain: 1, destroysPaper: false,
        summary: { zh: '卷阶 +1，卷值 ×1.5，文思 +1。', en: 'Tier +1, value ×1.5, wensi +1.' },
        rules: { zh: '佳笔：卷阶 +1、卷值乘区 ×1.5、文思 +1；计入佳笔次数（连珠/丰腴/连捷帖等）。', en: 'Success: tier +1, value ×1.5, wensi +1; counts toward success totals (chain, rich-and-full, winning streak).' },
        history: { label: '游戏化', sourceIds: [] },
      },
      great: {
        id: 'great', key: 'great', name: { zh: '神来之笔', en: 'Great' }, short: { zh: '神', en: 'Great' },
        symbol: 'sign-great', icon: 'assets/art/v3/symbols/slip-great.svg',
        tierDelta: 2, valueMult: 2.5, wensiGain: 2, destroysPaper: false,
        summary: { zh: '卷阶 +2，卷值 ×2.5，文思 +2。', en: 'Tier +2, value ×2.5, wensi +2.' },
        rules: { zh: '神来之笔：卷阶 +2、卷值乘区 ×2.5、文思 +2；文思窗口内书写判定“神来”可把本笔签升一档（每窗限 1 次）。', en: 'Great: tier +2, value ×2.5, wensi +2; a “perfect” writing-bar result inside a surge window upgrades this stroke’s slip by one step (once per window).' },
        history: { label: '游戏化', sourceIds: [] },
      },
    },
    special: [
      { id: 'zhusha-qian', name: { zh: '朱砂签', en: 'Cinnabar Slip' }, summary: { zh: '下一笔若抽到佳笔，升为神来之笔（每卷 1 次）。', en: 'If the next stroke draws a success, it becomes a great (once per paper).' }, rules: { zh: '结算于下一笔抽签之后：佳笔→神来之笔；其余签不触发；每卷限 1 次。', en: 'Resolves after the next draw: success becomes great; other slips unaffected; once per paper.' }, effects: [{ trigger: 'onDraw', op: 'upgradeTicket', from: 'success', to: 'great', count: 1, limit: { perScroll: 1 }, approx: true, note: '特殊签为 1.1 可选层；引擎若未支持 upgradeTicket，可近似为“本笔若为佳笔则按神来计”' }], symbol: 'sign-special-zhusha', icon: 'assets/art/v3/symbols/slip-special-zhusha.svg', optional: true, label: '游戏化' },
      { id: 'huifeng-qian', name: { zh: '回锋签', en: 'Turn-Back Slip' }, summary: { zh: '下一笔若抽到破卷/败笔，重抽一次（每卷 1 次）。', en: 'If the next stroke draws a break or slip, redraw once (once per paper).' }, rules: { zh: '结算于下一笔：破/败则重抽 1 次，按新结果结算；每卷限 1 次。', en: 'On the next stroke: on break/slip redraw once and resolve the new slip; once per paper.' }, effects: [{ trigger: 'onDraw', op: 'redrawOnce', cond: { any: [{ ticket: 'break' }, { ticket: 'damage' }] }, limit: { perScroll: 1 }, approx: true, note: '特殊签为 1.1 可选层；引擎若未支持 redrawOnce，可近似为重抽一次' }], symbol: 'sign-special-huifeng', icon: 'assets/art/v3/symbols/slip-special-huifeng.svg', optional: true, label: '游戏化' },
      { id: 'cangfeng-qian', name: { zh: '藏锋签', en: 'Sheathed Tip Slip' }, summary: { zh: '下一笔若抽到破卷，改为败笔（每卷 1 次）。', en: 'If the next stroke draws a break, it becomes a slip (once per paper).' }, rules: { zh: '结算于下一笔：破卷→败笔；每卷限 1 次。', en: 'On the next stroke: break becomes slip; once per paper.' }, effects: [{ trigger: 'static', op: 'convertTicket', from: 'break', to: 'damage', count: 1, limit: { perScroll: 1 } }], symbol: 'sign-special-cangfeng', icon: 'assets/art/v3/symbols/slip-special-cangfeng.svg', optional: true, label: '游戏化' },
      { id: 'lianbi-qian', name: { zh: '连笔签', en: 'Linked Strokes Slip' }, summary: { zh: '本卷 +1 次普通落笔（不占 8 笔上限）。', en: 'This paper gains +1 ordinary stroke beyond the 8-stroke limit.' }, rules: { zh: '立刻生效：本卷普通落笔上限 +1；不扣额外灯温；每卷最多因连笔签 +1 次。', en: 'Immediate: +1 ordinary stroke this paper; no extra lamp cost; at most +1 per paper from linked slips.' }, effects: [{ trigger: 'onDraw', op: 'bonusStrokes', value: 1, limit: { perScroll: 1 } }], symbol: 'sign-special-lianbi', icon: 'assets/art/v3/symbols/slip-special-lianbi.svg', optional: true, label: '游戏化' },
      { id: 'gaiqian-qian', name: { zh: '改签签', en: 'Changed Slip' }, summary: { zh: '下一笔若抽到破卷，改为平笔（每卷 1 次）。', en: 'If the next stroke draws a break, it becomes a plain stroke (once per paper).' }, rules: { zh: '结算于下一笔：破卷→平笔；每卷限 1 次。', en: 'On the next stroke: break becomes plain; once per paper.' }, effects: [{ trigger: 'static', op: 'convertTicket', from: 'break', to: 'hold', count: 1, limit: { perScroll: 1 } }], symbol: 'sign-special-gaiqian', icon: 'assets/art/v3/symbols/slip-special-gaiqian.svg', optional: true, label: '游戏化' },
      { id: 'motuan-qian', name: { zh: '墨团签', en: 'Ink-Blot Slip' }, summary: { zh: '本笔按佳笔计；灯温 −5。', en: 'This stroke counts as a success; lamp −5.' }, rules: { zh: '结算于下一笔：直接按佳笔记（卷阶 +1、卷值 ×1.5、文思 +1）；结算后灯温 −5。', en: 'On the next stroke: resolved as a success (tier +1, value ×1.5, wensi +1), then lamp −5.' }, effects: [{ trigger: 'onDraw', op: 'forceTicket', ticket: 'success', count: 1, limit: { perScroll: 1 }, approx: true, note: '特殊签 1.1 可选层；近似 forceTickets/convertTicket' }, { trigger: 'onDraw', op: 'lampAdd', value: -5 }], symbol: 'sign-special-motuan', icon: 'assets/art/v3/symbols/slip-special-motuan.svg', optional: true, label: '游戏化' },
      { id: 'mijuan-qian', name: { zh: '密卷签', en: 'Secret Scroll Slip' }, summary: { zh: '本笔按佳笔计；嫌疑 +1。', en: 'This stroke counts as a success; suspicion +1.' }, rules: { zh: '结算于下一笔：直接按佳笔记；结算后嫌疑 +1（进入嫌疑制）。', en: 'On the next stroke: resolved as a success, then suspicion +1.' }, effects: [{ trigger: 'onDraw', op: 'forceTicket', ticket: 'success', count: 1, limit: { perScroll: 1 }, approx: true, note: '特殊签 1.1 可选层；近似 forceTickets/convertTicket' }, { trigger: 'onDraw', op: 'suspicionAdd', value: 1 }], symbol: 'sign-special-mijuan', icon: 'assets/art/v3/symbols/slip-special-mijuan.svg', optional: true, label: '游戏化' },
      { id: 'jingxin-qian', name: { zh: '静心签', en: 'Calm Mind Slip' }, summary: { zh: '本笔视为平笔；文思 +3。', en: 'This stroke counts as plain; wensi +3.' }, rules: { zh: '结算于下一笔：直接按平笔记；结算后文思 +3（受 10 点满槽限制）。', en: 'On the next stroke: resolved as plain, then wensi +3 (capped at 10).' }, effects: [{ trigger: 'onDraw', op: 'forceTicket', ticket: 'hold', count: 1, limit: { perScroll: 1 }, approx: true, note: '特殊签 1.1 可选层；近似 forceTickets/convertTicket' }, { trigger: 'onDraw', op: 'wensiAdd', value: 3 }], symbol: 'sign-special-jingxin', icon: 'assets/art/v3/symbols/slip-special-jingxin.svg', optional: true, label: '游戏化' },
      { id: 'fengqian', name: { zh: '封签', en: 'Sealed Slip' }, summary: { zh: '本场首次破卷无效（改为平笔）。', en: 'The first break this session is voided (becomes plain).' }, rules: { zh: '本场首次抽到破卷时改为平笔；触发后失效；与旧毡/澄心纸各自独立计数。', en: 'The first break this session becomes plain; one use; counts separately from old felt / Chengxin paper.' }, effects: [{ trigger: 'static', op: 'convertTicket', from: 'break', to: 'hold', count: 1, limit: { perSession: 1 } }], symbol: 'sign-special-feng', icon: 'assets/art/v3/symbols/slip-special-feng.svg', optional: true, label: '游戏化' },
      { id: 'kongqian', name: { zh: '空签', en: 'Blank Slip' }, summary: { zh: '本笔视为平笔；文思 +2。', en: 'This stroke counts as plain; wensi +2.' }, rules: { zh: '结算于下一笔：直接按平笔记；结算后文思 +2（受 10 点满槽限制）。', en: 'On the next stroke: resolved as plain, then wensi +2 (capped at 10).' }, effects: [{ trigger: 'onDraw', op: 'forceTicket', ticket: 'hold', count: 1, limit: { perScroll: 1 }, approx: true, note: '特殊签 1.1 可选层；近似 forceTickets/convertTicket' }, { trigger: 'onDraw', op: 'wensiAdd', value: 2 }], symbol: 'sign-special-kong', icon: 'assets/art/v3/symbols/slip-special-kong.svg', optional: true, label: '游戏化' },
      { id: 'shenlai-qian', name: { zh: '神来签', en: 'Great Slip' }, summary: { zh: '本笔直接记为神来之笔（不占神来升签次数）。', en: 'This stroke counts as a great directly (does not use the per-window upgrade).' }, rules: { zh: '结算于下一笔：直接按神来之笔记（卷阶 +2、卷值 ×2.5、文思 +2）；不消耗神来升签次数；每卷限 1 次。', en: 'On the next stroke: resolved as a great (tier +2, value ×2.5, wensi +2); does not consume the perfect-upgrade allowance; once per paper.' }, effects: [{ trigger: 'onDraw', op: 'forceTicket', ticket: 'great', count: 1, limit: { perScroll: 1 }, approx: true, note: '特殊签 1.1 可选层；近似 forceTickets/convertTicket' }], symbol: 'sign-special-xian', icon: 'assets/art/v3/symbols/slip-special-xian.svg', optional: true, label: '游戏化' },
      { id: 'xuzhu-qian', name: { zh: '续烛签', en: 'Candle-Kept Slip' }, summary: { zh: '本笔不扣灯温，并灯温 +5。', en: 'This stroke costs no lamp and adds +5 lamp.' }, rules: { zh: '结算于下一笔：该笔不扣灯温（含行笔/文思），结算后灯温 +5（上限 100）。', en: 'On the next stroke: no lamp cost (including swift/surge), then lamp +5 (cap 100).' }, effects: [{ trigger: 'onDraw', op: 'lampFreeNext', count: 1, limit: { perScroll: 1 }, approx: true, note: '特殊签 1.1 可选层；引擎若未支持 lampFreeNext，可近似为额外 lampFree 落笔' }, { trigger: 'onDraw', op: 'lampAdd', value: 5 }], symbol: 'sign-special', icon: 'assets/art/v3/symbols/slip-special.svg', optional: true, label: '游戏化' },
    ],
    baseOrder: ['break', 'damage', 'hold', 'success', 'great'],
    note: {
      zh: '特殊签（12 种）为可选/1.1 扩展：单独列出、不混入 30 张基础签，抽到时优先结算；来源为文房/卷评/事件/主考/禁物（由效果添加）。',
      en: 'Special slips (12) are an optional/1.1 layer: listed separately from the 30-slip base bag, resolved first when drawn, and added only by trinket/affix/event/examiner/forbidden effects.',
    },
  };

  /* --------------------------------------------------------------------------
   * examiners — 8 main + 2 environment + 3 scenario + 2 alternate = 15
   * role: 'examiner' | 'environment' | 'scenario' | 'alternate'
   * pool: 'main' | 'environment' | 'scenario' | 'alternate'
   * ------------------------------------------------------------------------ */
  D.examiners = [
    {
      id: 'kuanhou', order: 1, role: 'examiner', pool: 'main',
      name: { zh: '宽厚主考', en: 'The Lenient Examiner' },
      title: { zh: '宽厚', en: 'Lenient' },
      summary: { zh: '破卷 −1、佳笔 +1；负面卷评池 ×0.7；场额不变。', en: 'Break −1, success +1; negative affix pool ×0.7; quota unchanged.' },
      rules: [
        { zh: '所有签袋：破卷 −1、佳笔 +1（最低 0）；文思签袋只受佳笔 +1（破卷为 0）。', en: 'All bags: break −1, success +1 (min 0); the surge bag gains success +1 only (no breaks to remove).' },
        { zh: '负面卷评池 ×0.7；场额不变。', en: 'Negative affix pool ×0.7; quota unchanged.' },
      ],
      effects: [
        { trigger: 'static', op: 'bagAdd', bag: 'all', sign: 'break', value: -1 },
        { trigger: 'static', op: 'bagAdd', bag: 'all', sign: 'success', value: 1 },
        { trigger: 'static', op: 'reviewWeightMult', pool: 'negative', mult: 0.7, note: 'REFERENCE — engine config implements' },
      ],
      counterBuilds: ['行笔豪赌', '文思流', '高卷阶爆发', '湖笔', '险笔', '连捷帖', '狂草帖', '气韵', '锋芒'],
      counterTips: [{ zh: '主考手松：敢冲就冲。', en: 'A lenient examiner: dare to push.' }],
      counterText: { zh: '主考手松：敢冲就冲。', en: 'A lenient examiner: dare to push.' },
      history: { label: '游戏化', sourceIds: [], note: { zh: '历史上考官宽严不一，无可复算参数；“宽厚/严苛”为游戏化抽象，不对应具体人物。', en: 'Examiners differed in severity, but no recomputable parameter exists; “lenient/severe” is a game abstraction, not a specific person.' } },
    },
    {
      id: 'yanke', order: 2, role: 'examiner', pool: 'main', scene: 'examiner-fa',
      name: { zh: '严苛主考', en: 'The Severe Examiner' },
      title: { zh: '严苛 · 重法度', en: 'Severe · By the Rules' },
      summary: { zh: '破卷 +1、佳笔 −1；违式/污卷/犯讳/曳白 权重 ×1.5。', en: 'Break +1, success −1; out-of-form / blotted / taboo / blank weights ×1.5.' },
      rules: [
        { zh: '所有签袋：破卷 +1、佳笔 −1（最低 0；文思签袋无破卷，只减佳笔）。', en: 'All bags: break +1, success −1 (min 0; the surge bag has no breaks, so only loses success).' },
        { zh: '负面卷评中 违式/污卷/犯讳/曳白 权重 ×1.5。', en: 'Within the negative pool, out-of-form / blotted / taboo / blank weights ×1.5.' },
      ],
      effects: [
        { trigger: 'static', op: 'bagAdd', bag: 'all', sign: 'break', value: 1 },
        { trigger: 'static', op: 'bagAdd', bag: 'all', sign: 'success', value: -1 },
        { trigger: 'static', op: 'reviewWeightMult', ids: ['weishi', 'wujuan', 'fanhui', 'yebai'], mult: 1.5, note: 'REFERENCE — engine config implements' },
      ],
      counterBuilds: ['工笔稳卷', '护卷流', '乌木签筒', '字帖', '澄心纸', '旧毡', '朱砂印', '护卷蜡', '工整', '缜密'],
      counterTips: [{ zh: '主考手紧：先保卷，再谈分。', en: 'A severe examiner: protect the paper first, chase value second.' }],
      counterText: { zh: '主考手紧：先保卷，再谈分。', en: 'A severe examiner: protect the paper first, chase value second.' },
      history: { label: '游戏化', sourceIds: ['njiemuseum-shihua', 'lin-zexu-rinwu', 'kechang-tiaoli'], note: { zh: '游戏化抽象；背景：科场条例/受卷核对违式、污卷、贴出（《钦定科场条例》待核）。', en: 'Game abstraction; background: examination regulations and receiving officers checking form, blots and posting-out (the regulations are pending verification).' } },
    },
    {
      id: 'zhong-dianli', order: 3, role: 'examiner', pool: 'main', scene: 'examiner-qi',
      name: { zh: '重典丽', en: 'Favours the Ornate' },
      title: { zh: '重典丽 · 喜奇崛', en: 'Ornate · Favours the Striking' },
      summary: { zh: '神来之笔 +1、平笔 −1；丰腴/奇崛/气韵/犀利 权重 ×1.6。', en: 'Great +1, plain −1; rich / striking / spirit / incisive weights ×1.6.' },
      rules: [
        { zh: '所有签袋：神来之笔 +1、平笔 −1（最低 0）。', en: 'All bags: great +1, plain −1 (min 0).' },
        { zh: '卷评：丰腴、奇崛、气韵、犀利 权重 ×1.6。', en: 'Affix weights: rich (fengyu), striking (qijue), spirit (qiyun), incisive (xili) ×1.6.' },
      ],
      effects: [
        { trigger: 'static', op: 'bagAdd', bag: 'all', sign: 'great', value: 1 },
        { trigger: 'static', op: 'bagAdd', bag: 'all', sign: 'hold', value: -1 },
        { trigger: 'static', op: 'reviewWeightMult', ids: ['fengyu', 'qijue', 'qiyun', 'xili'], mult: 1.6, note: 'REFERENCE — engine config implements' },
      ],
      counterBuilds: ['文思入神流', '行笔流', '墨泉砚', '狂草帖', '凝神香', '连捷帖', '丰腴', '奇崛'],
      counterTips: [{ zh: '主考爱华丽：往神来之笔上堆。', en: 'The examiner loves ornament: pile onto great strokes.' }],
      counterText: { zh: '主考爱华丽：往神来之笔上堆。', en: 'The examiner loves ornament: pile onto great strokes.' },
      history: { label: '游戏化', sourceIds: [], note: { zh: '借传统文评语汇“典丽”；非考官原话，不对应具体人物。', en: 'Borrows the critical term “dianli” (ornate); not an examiner’s actual words, not a specific person.' } },
    },
    {
      id: 'zhong-pushi', order: 4, role: 'examiner', pool: 'main',
      name: { zh: '重朴实', en: 'Favours the Plain' },
      title: { zh: '重朴实', en: 'Plain and Solid' },
      summary: { zh: '平笔 +1、神来之笔 −1；沉郁/古拙/切题/工整 ×1.6；浮华/丰腴反噬。', en: 'Plain +1, great −1; brooding / archaic / on-prompt / neat ×1.6; showy and rich backfire.' },
      rules: [
        { zh: '所有签袋：平笔 +1、神来之笔 −1（最低 0）。', en: 'All bags: plain +1, great −1 (min 0).' },
        { zh: '卷评：沉郁、古拙、切题、工整 权重 ×1.6；浮华效果改为 ×0.85、丰腴改为 ×0.94（反噬）。', en: 'Affix weights: brooding, archaic, on-prompt, neat ×1.6; showy is capped at ×0.85 and rich at ×0.94 (backfire).' },
      ],
      effects: [
        { trigger: 'static', op: 'bagAdd', bag: 'all', sign: 'hold', value: 1 },
        { trigger: 'static', op: 'bagAdd', bag: 'all', sign: 'great', value: -1 },
        { trigger: 'static', op: 'reviewWeightMult', ids: ['chenyu', 'guzhuo', 'qieti', 'gongzheng'], mult: 1.6, note: 'REFERENCE' },
        { trigger: 'static', op: 'reviewEffectOverride', ids: ['fuhua'], value: 0.85, note: 'REFERENCE — 浮华 ×0.85' },
        { trigger: 'static', op: 'reviewEffectOverride', ids: ['fengyu'], value: 0.94, note: 'REFERENCE — 丰腴 ×0.94' },
      ],
      counterBuilds: ['平笔蓄势流', '工笔稳卷', '护卷流', '千字文', '铜镇纸', '古拙', '沉郁', '圆融'],
      counterTips: [{ zh: '主考爱朴实：平笔也能出头。', en: 'The examiner loves plain solidity: plain strokes can rise here.' }],
      counterText: { zh: '主考爱朴实：平笔也能出头。', en: 'The examiner loves plain solidity: plain strokes can rise here.' },
      history: { label: '游戏化', sourceIds: [], note: { zh: '借“朴实”文评语汇；非考官原话；浮华/丰腴反噬为游戏化。', en: 'Borrows the critical term “pushi” (plain and solid); not an examiner’s words; the backfire is a game rule.' } },
    },
    {
      id: 'ximu', order: 5, role: 'examiner', pool: 'main', scene: 'env-candle',
      name: { zh: '惜墨', en: 'Stingy with Ink' },
      title: { zh: '惜墨 · 灯烛贵', en: 'Stingy · Dear Candles' },
      summary: { zh: '灯温每笔额外 −1（工笔 −6 / 行笔 −9 / 文思 −3）；添烛仍 +30。', en: 'Each stroke costs 1 extra lamp (steady −6 / swift −9 / surge −3); reheat still +30.' },
      rules: [
        { zh: '灯温每笔额外 −1：tuned 基数（工 −4 / 行 −7 / 文思 −2）上再减，即工 −6 / 行 −9 / 文思 −3（内容表按 baseline 写作工 −6 / 行 −9 / 文思 −3）。', en: 'Each stroke costs 1 extra lamp on top of the tuned base: steady −6 / swift −9 / surge −3.' },
        { zh: '添烛仍 +30（银两 1、体力 2；文房/江南给烛可改）。', en: 'Reheat stays +30 (1 silver, 2 body; trinkets and Jiangnan’s candles-allowed may change this).' },
      ],
      effects: [
        { trigger: 'static', op: 'lampPerStroke', value: -1, note: 'REFERENCE — engine config implements' },
      ],
      counterBuilds: ['灯温流', '号舍灯', '烛剪', '备用烛', '暖砚', '铜手炉', '号舍长明灯', '江南给烛'],
      counterTips: [{ zh: '灯贵了：把火候攥在手里。', en: 'Candles are dear: hold your flame in your own hands.' }],
      counterText: { zh: '灯贵了：把火候攥在手里。', en: 'Candles are dear: hold your flame in your own hands.' },
      history: { label: '合理推演', sourceIds: ['beida-time', 'xuzeng-kechang', 'wenhui-kaoju'], note: { zh: '灯烛自备/给烛—未时差异有据；数值为游戏化。', en: 'Self-supplied candles and the candles-allowed vs. wei-hour distinction are documented; values are game conventions.' } },
    },
    {
      id: 'jicai', order: 6, role: 'examiner', pool: 'main',
      name: { zh: '急才', en: 'Quick Wit' },
      title: { zh: '急才 · 少一笔', en: 'Quick Wit · One Stroke Fewer' },
      summary: { zh: '每卷普通落笔 8→7；所有签袋 佳笔 +1。', en: 'Ordinary strokes per paper 8→7; all bags success +1.' },
      rules: [
        { zh: '每卷普通落笔上限 8→7（文思助笔不占额度）。', en: 'Ordinary strokes per paper 8→7 (surge strokes do not count against the limit).' },
        { zh: '所有签袋：佳笔 +1（文思签袋同样 +1）。', en: 'All bags: success +1 (the surge bag included).' },
      ],
      effects: [
        { trigger: 'static', op: 'strokeLimitDelta', value: -1, note: 'REFERENCE — engine config implements' },
        { trigger: 'static', op: 'bagAdd', bag: 'all', sign: 'success', value: 1 },
      ],
      counterBuilds: ['更漏', '续笔帖', '早收笔', '高佳签', '朱丝栏', '连珠', '丰腴'],
      counterTips: [{ zh: '少一笔：每一笔都要值钱。', en: 'One stroke fewer: make every stroke count.' }],
      counterText: { zh: '少一笔：每一笔都要值钱。', en: 'One stroke fewer: make every stroke count.' },
      history: { label: '合理推演', sourceIds: ['xuzeng-kechang', 'beida-time', 'lin-zexu-rinwu'], note: { zh: '未时交卷/三鼓彻场/放牌的时间压力有据；数值为游戏化。', en: 'The time pressure of fixed deadlines and the closing board is documented; values are game conventions.' } },
    },
    {
      id: 'lian-hansu', order: 7, role: 'examiner', pool: 'main',
      name: { zh: '怜寒素', en: 'Merciful to the Poor' },
      title: { zh: '怜寒素 · 场额轻', en: 'Merciful · Lighter Quota' },
      summary: { zh: '本场场额 −10%；负面卷评池 ×0.8。', en: 'Session quota −10%; negative affix pool ×0.8.' },
      rules: [
        { zh: '本场场额 −10%（在基础 1,800/2,400/3,000 上乘 0.9，四舍五入）。', en: 'Session quota −10% (base 1,800/2,400/3,000 × 0.9, rounded).' },
        { zh: '负面卷评池 ×0.8；不改变 P 线。', en: 'Negative affix pool ×0.8; pass lines unchanged.' },
      ],
      effects: [
        { trigger: 'onSessionStart', op: 'sessionQuotaMult', value: 0.9, note: 'REFERENCE — engine config implements' },
        { trigger: 'static', op: 'reviewWeightMult', pool: 'negative', mult: 0.8, note: 'REFERENCE' },
      ],
      counterBuilds: ['稳场额', '经济流', '护卷流', '平民寒素', '低银两 build'],
      counterTips: [{ zh: '场额轻了：先把卷写稳。', en: 'Quota is lighter: steady your papers first.' }],
      counterText: { zh: '场额轻了：先把卷写稳。', en: 'Quota is lighter: steady your papers first.' },
      history: { label: '游戏化', sourceIds: [], note: { zh: '科举有副榜/恤寒等制度性安排，但不存在可复算的“怜寒素”加分；本修正为游戏化抽象，不写成某类考生必中，不改变 P 线。', en: 'There were supplementary lists and provision for poor candidates, but no recomputable “mercy” bonus; this is a game abstraction and never implies that a class of candidates passes automatically.' } },
    },
    {
      id: 'zhong-jingyi', order: 8, role: 'examiner', pool: 'main',
      name: { zh: '重经义', en: 'Favours the Classics' },
      title: { zh: '重经义 · 稳中求佳', en: 'Classics First · Steady Success' },
      summary: { zh: '佳笔 +1、败笔 −1；缜密/典重/切题 权重 ×1.5。', en: 'Success +1, slip −1; meticulous / weighty / on-prompt weights ×1.5.' },
      rules: [
        { zh: '所有签袋：佳笔 +1、败笔 −1（最低 0；文思签袋同样）。', en: 'All bags: success +1, slip −1 (min 0; surge bag included).' },
        { zh: '卷评：缜密、典重、切题 权重 ×1.5。', en: 'Affix weights: meticulous, weighty, on-prompt ×1.5.' },
      ],
      effects: [
        { trigger: 'static', op: 'bagAdd', bag: 'all', sign: 'success', value: 1 },
        { trigger: 'static', op: 'bagAdd', bag: 'all', sign: 'damage', value: -1 },
        { trigger: 'static', op: 'reviewWeightMult', ids: ['jianzhen', 'dianzhong', 'qieti'], mult: 1.5, note: 'REFERENCE' },
      ],
      counterBuilds: ['工笔稳卷', '平笔流', '护卷流', '缜密', '典重', '切题', '朱丝栏'],
      counterTips: [{ zh: '主考重经义：稳中求佳。', en: 'The examiner favours the Classics: steady, then good.' }],
      counterText: { zh: '主考重经义：稳中求佳。', en: 'The examiner favours the Classics: steady, then good.' },
      history: { label: '有据', sourceIds: ['ihp-exam-questions', 'fhac-sanchang', 'libu-zhi-gao'], note: { zh: '明清乡会试首场重四书经义有据（洪武成式、三场制）；数值与“佳+1/败−1”为游戏化。', en: 'The first session’s emphasis on the Four Books and Classics is documented (Hongwu regulations, three-session system); the numeric modifiers are game conventions.' } },
    },
    {
      id: 'yuye', order: 9, role: 'environment', pool: 'environment', scene: 'env-rain',
      name: { zh: '雨夜号舍', en: 'Rainy Night Cell' },
      title: { zh: '环境 · 雨夜', en: 'Environment · Rain' },
      summary: { zh: '灯温每笔额外 −1；rain-leak/ink-blot 事件权重 ×2；rain-leak/rain-exit 必发。', en: 'Each stroke costs 1 extra lamp; rain-leak/ink-blot weights ×2; rain-leak/rain-exit forced.' },
      rules: [
        { zh: '灯温每笔额外 −1：tuned 基数上为 工 −5 / 行 −8 / 文思 −3（内容表按 baseline 写作 工 −7 / 行 −10 / 文思 −4，实装以引擎 config 的 −1 为准）。', en: 'Each stroke costs 1 extra lamp on the tuned base: steady −5 / swift −8 / surge −3 (the content table’s baseline wrote −7/−10/−4; the engine config’s −1 is authoritative).' },
        { zh: '`rain-leak`、`ink-blot` 事件权重 ×2；`rain-leak`、`rain-exit` 必发（浙江场 3）。', en: 'rain-leak and ink-blot event weights ×2; rain-leak and rain-exit are forced (Zhejiang session 3).' },
      ],
      effects: [
        { trigger: 'static', op: 'lampPerStroke', value: -1, note: 'REFERENCE — engine config implements' },
        { trigger: 'static', op: 'eventWeightMult', ids: ['rain-leak', 'ink-blot'], mult: 2, note: 'REFERENCE' },
        { trigger: 'onSessionStart', op: 'forceEvent', value: { ids: ['rain-leak', 'rain-exit'] }, note: 'REFERENCE — engine config yuye.forcedEvents' },
      ],
      counterBuilds: ['油纸', '油布', '护卷蜡', '澄心纸', '暖砚', '号舍长明灯', '灯温流'],
      counterTips: [{ zh: '雨夜灯冷：护卷 + 回温。', en: 'Rainy night, cold lamp: guard the paper and bring the heat back.' }],
      counterText: { zh: '雨夜灯冷：护卷 + 回温。', en: 'Rainy night, cold lamp: guard the paper and bring the heat back.' },
      history: { label: '有据', sourceIds: ['lin-zexu-rinwu', 'njiemuseum-shihua'], note: { zh: '1822 八月十六雨；缪莲仙“瓦漏还需盖网油”“若逢久雨泥相伴”；数值为游戏化。', en: 'Rain on the 16th of the eighth month, 1822; Miao Lianxian’s verses on roof leaks and long rain; values are game conventions.' } },
    },
    {
      id: 'kushu', order: 10, role: 'environment', pool: 'environment', scene: 'env-heat',
      name: { zh: '秋老虎 / 酷热', en: 'Tiger Heat' },
      title: { zh: '环境 · 酷热', en: 'Environment · Heat' },
      summary: { zh: '每卷起手体力 −2；heat/water-short 事件权重 ×2。', en: '−2 body at each paper start; heat/water-short event weights ×2.' },
      rules: [
        { zh: '每卷起手体力 −2（内容表 §5.2 的“每次落笔体力额外 −1、添烛体力额外 −1”为 baseline/1.1 备选；实装以引擎 config 的起手 −2 为准）。', en: '−2 body at each paper start (the content table §5.2 per-stroke/reheat version is a baseline/1.1 alternative; the engine config’s start-of-paper −2 is authoritative).' },
        { zh: '`heat`、`water-short` 事件权重 ×2。', en: 'heat and water-short event weights ×2.' },
      ],
      effects: [
        { trigger: 'onPaperStart', op: 'bodyAdd', value: -2, note: 'REFERENCE — engine config implements' },
        { trigger: 'static', op: 'eventWeightMult', ids: ['heat', 'water-short'], mult: 2, note: 'REFERENCE' },
      ],
      counterBuilds: ['老参片', '干粮袋', '姜汤', '小炉', '邻号药', '早收笔', '短笔数'],
      counterTips: [{ zh: '天热：别把体力一次烧干。', en: 'It is hot: do not burn all your strength at once.' }],
      counterText: { zh: '天热：别把体力一次烧干。', en: 'It is hot: do not burn all your strength at once.' },
      history: { label: '有据', sourceIds: ['lin-zexu-rinwu', 'njiemuseum-shihua'], note: { zh: '1822 初七初八甚热、江南秋老虎；数值为游戏化。', en: 'Heat on the 7th–8th, 1822; Jiangnan’s “tiger heat”; values are game conventions.' } },
    },
    {
      id: 'soujian-yan', order: 11, role: 'scenario', pool: 'scenario', ownerProfile: 'qing-daoguang-zhejiang', scene: 'examiner-fa',
      name: { zh: '搜检严', en: 'Strict Search' },
      title: { zh: '剧本专属 · 浙江固定', en: 'Scenario · Zhejiang fixed' },
      summary: { zh: '嫌疑查验被查率 ×1.5；入场时若嫌疑 ≥1，额外查验 1 次。', en: 'Caught rate ×1.5; at entry, suspicion ≥1 triggers one extra check.' },
      rules: [
        { zh: '嫌疑查验被查率 ×1.5（只影响禁物/越规，守规玩家无感）。', en: 'Caught rate ×1.5 (only forbidden items and rule-breaking; honest players feel nothing).' },
        { zh: '入场时若嫌疑 ≥1，额外查验 1 次。', en: 'At entry, if suspicion ≥1, one extra check is made.' },
        { zh: '不展示藏法；“持正”（撕字条/拒绝关节/举报）可获首次查验豁免。', en: 'No concealment methods are shown; “upright” choices (tearing the note, refusing the joint, reporting) earn a first-check exemption.' },
      ],
      effects: [
        { trigger: 'static', op: 'suspicionRateMult', value: 1.5, note: 'REFERENCE — engine config implements' },
        { trigger: 'onRunStart', op: 'extraEntryCheck', value: { ifSuspicionAtLeast: 1, checks: 1 }, note: 'REFERENCE' },
      ],
      counterBuilds: ['不碰禁物', '持正路线', '护卷流', '守规'],
      counterTips: [{ zh: '别碰来路不明的东西。', en: 'Do not touch anything of unknown origin.' }],
      counterText: { zh: '别碰来路不明的东西。', en: 'Do not touch anything of unknown origin.' },
      history: { label: '有据', sourceIds: ['chinanews-soujian', 'chinanews-zuobi', 'njiemuseum-shihua', 'lin-zexu-rinwu'], note: { zh: '搜检制度与林则徐监试整顿规则有据；×1.5 与额外查验为游戏化；不展示藏法。', en: 'Search procedures and Lin Zexu’s tightening as monitor are documented; ×1.5 and the extra check are game conventions; no concealment method is shown.' } },
    },
    {
      id: 'gei-zhu', order: 12, role: 'scenario', pool: 'scenario', ownerProfile: 'qing-qianlong-jiangnan', scene: 'env-candle',
      name: { zh: '给烛', en: 'Candles Allowed' },
      title: { zh: '剧本专属 · 江南固定', en: 'Scenario · Jiangnan fixed' },
      summary: { zh: '文思窗口 +1 助笔（3→4）；添烛 +30（银两 1、体力 3）。', en: 'Surge window +1 stroke (3→4); reheat +30 (1 silver, 3 body).' },
      rules: [
        { zh: '文思窗口 +1 助笔（3→4）。', en: 'Surge window +1 stroke (3→4).' },
        { zh: '添烛 +30（银两 1、体力 3；tuned 基准体力 2，给烛多耗 1）。', en: 'Reheat +30 (1 silver, 3 body; tuned base is 2 body, so candles cost 1 extra body).' },
        { zh: '与 师传批语/凝神香/墨泉砚 叠加后窗口最多 5 助笔。', en: 'Stacks with teacher’s marginalia / calming incense / ink-spring inkstone up to 5 surge strokes.' },
      ],
      effects: [
        { trigger: 'static', op: 'windowStrokeAdd', value: 1, note: 'REFERENCE — engine config implements' },
        { trigger: 'static', op: 'reheatMod', value: { lamp: 30, silver: 1, body: -3 }, note: 'REFERENCE' },
      ],
      counterBuilds: ['文思入神流', '墨泉砚', '凝神香', '师传批语', '狂草帖', '夜写 build'],
      counterTips: [{ zh: '灯能点久：把入神窗口撑起来。', en: 'The lamp may burn longer: build up your surge windows.' }],
      counterText: { zh: '灯能点久：把入神窗口撑起来。', en: 'The lamp may burn longer: build up your surge windows.' },
      history: { label: '有据', sourceIds: ['beida-time', 'xuzeng-kechang', 'shaanxi-dfz'], note: { zh: '乾隆二十三年（1758）前给烛传统仍在；地方志“给烛三支”为地域/时期差异，待核；数值为游戏化。', en: 'The candles-allowed tradition held before 1758; local gazetteer references to “three candles” vary by place and period and are pending verification; values are game conventions.' } },
    },
    {
      id: 'tenglu-yan', order: 13, role: 'scenario', pool: 'scenario', ownerProfile: 'qing-daoguang-zhejiang', optional: true, scene: 'examiner-teng',
      name: { zh: '誊录严', en: 'Strict Copying' },
      title: { zh: '剧本专属 · 浙江场2/3 可选', en: 'Scenario · Zhejiang S2/S3 optional' },
      summary: { zh: '卷面受损惩罚加倍（−20% 而非 −10%）；草誊红包被查率额外 +15%。', en: 'Paper-damage penalty doubled (−20% instead of −10%); copyist’s red packet caught rate +15% extra.' },
      rules: [
        { zh: '场末若卷面受损，受损惩罚加倍：卷值 −20% 而非 −10%。', en: 'If the paper is damaged at session end, the penalty doubles: value −20% instead of −10%.' },
        { zh: '“草誊红包”被查率额外 +15%。', en: 'The copyist’s red packet incurs +15% extra caught rate.' },
        { zh: '1.0 为可选（场 2/3 高难/无尽）；默认不启用。', en: 'Optional in 1.0 (sessions 2–3, high difficulty/endless); off by default.' },
      ],
      effects: [
        { trigger: 'onSessionEnd', op: 'paperDamagePenalty', value: 0.2, note: 'REFERENCE — engine config implements' },
        { trigger: 'static', op: 'caughtRateAdd', target: 'caoteng-hongbao', value: 0.15, note: 'REFERENCE' },
      ],
      counterBuilds: ['朱砂印', '护卷蜡', '澄心纸', '油纸', '工整', '卷面完好链'],
      counterTips: [{ zh: '卷面要干净：脏一笔，亏两成。', en: 'Keep the paper clean: one blot costs two tenths.' }],
      counterText: { zh: '卷面要干净：脏一笔，亏两成。', en: 'Keep the paper clean: one blot costs two tenths.' },
      history: { label: '有据', sourceIds: ['lin-zexu-rinwu', 'njiemuseum-shihua', 'shang-yanliu'], note: { zh: '林则徐亲考誊录、约 800 书手、对读有据；数值为游戏化。', en: 'Lin Zexu personally examined the copyists (c. 800), and collation is documented; values are game conventions.' } },
    },
    {
      id: 'zhong-gongzheng', order: 14, role: 'alternate', pool: 'alternate', optional: true,
      name: { zh: '重工整 · 恶涂改', en: 'Neatness Above All' },
      title: { zh: '备选主考', en: 'Alternate examiner' },
      summary: { zh: '平笔 +1、神来 −1；工笔时破卷 −1；卷面受损再 −10%；违式/污卷权重 ×2。', en: 'Plain +1, great −1; steady-hand break −1; damaged paper −10% more; out-of-form/blot weights ×2.' },
      rules: [
        { zh: '所有签袋：平笔 +1、神来之笔 −1；工笔卷破卷 −1。', en: 'All bags: plain +1, great −1; steady-hand papers: break −1.' },
        { zh: '卷面受损时收笔卷值再 −10%（合计 −20%）；违式/污卷 卷评权重 ×2。', en: 'Damaged papers lose another 10% at paper end (−20% total); out-of-form and blot weights ×2.' },
      ],
      effects: [
        { trigger: 'static', op: 'bagAdd', bag: 'all', sign: 'hold', value: 1 },
        { trigger: 'static', op: 'bagAdd', bag: 'all', sign: 'great', value: -1 },
        { trigger: 'static', op: 'bagAdd', bag: 'gongbi', sign: 'break', value: -1, note: 'REFERENCE' },
        { trigger: 'onPaperEnd', op: 'valueAddPct', value: -0.1, cond: { paperDamaged: true }, note: 'REFERENCE — 受损再 −10%' },
        { trigger: 'static', op: 'reviewWeightMult', ids: ['weishi', 'wujuan'], mult: 2, note: 'REFERENCE' },
      ],
      counterBuilds: ['工笔稳卷', '护卷流', '澄心纸', '旧毡', '护卷蜡', '朱砂印', '工整'],
      counterTips: [{ zh: '主考重卷面：别让墨污与雨漏近身。', en: 'The examiner prizes a clean paper: keep blots and leaks away.' }],
      counterText: { zh: '主考重卷面：别让墨污与雨漏近身。', en: 'The examiner prizes a clean paper: keep blots and leaks away.' },
      history: { label: '游戏化', sourceIds: ['njiemuseum-shihua'], note: { zh: '游戏化抽象；背景：受卷核对越幅/污卷/挖补、殿试重书法；不写成“字好=必中”。', en: 'Game abstraction; background: receiving officers checking overruns, blots and patching, and the palace examination’s emphasis on calligraphy; never “good handwriting means a pass”.' } },
    },
    {
      id: 'xi-chenyu', order: 15, role: 'alternate', pool: 'alternate', optional: true,
      name: { zh: '喜沉郁 · 厌浮华', en: 'Favours the Brooding' },
      title: { zh: '备选主考', en: 'Alternate examiner' },
      summary: { zh: '平笔 +1、神来 −1；沉郁/古拙/简峭 ×1.8；浮华 ×0.85、丰腴 ×0.94。', en: 'Plain +1, great −1; brooding/archaic/terse ×1.8; showy ×0.85, rich ×0.94.' },
      rules: [
        { zh: '所有签袋：平笔 +1、神来之笔 −1。', en: 'All bags: plain +1, great −1.' },
        { zh: '卷评：沉郁、古拙、简峭 权重 ×1.8；浮华效果改为 ×0.85、丰腴改为 ×0.94（反噬）。', en: 'Affix weights: brooding, archaic, terse ×1.8; showy becomes ×0.85 and rich ×0.94 (backfire).' },
      ],
      effects: [
        { trigger: 'static', op: 'bagAdd', bag: 'all', sign: 'hold', value: 1 },
        { trigger: 'static', op: 'bagAdd', bag: 'all', sign: 'great', value: -1 },
        { trigger: 'static', op: 'reviewWeightMult', ids: ['chenyu', 'guzhuo', 'jianqiao'], mult: 1.8, note: 'REFERENCE' },
        { trigger: 'static', op: 'reviewEffectOverride', ids: ['fuhua'], value: 0.85, note: 'REFERENCE' },
        { trigger: 'static', op: 'reviewEffectOverride', ids: ['fengyu'], value: 0.94, note: 'REFERENCE' },
      ],
      counterBuilds: ['平笔/工笔/护卷流', '沉郁', '古拙', '简峭'],
      counterTips: [{ zh: '主考喜沉郁：少一点浮华，多一点拙厚。', en: 'The examiner favours the brooding: less show, more plain depth.' }],
      counterText: { zh: '主考喜沉郁：少一点浮华，多一点拙厚。', en: 'The examiner favours the brooding: less show, more plain depth.' },
      history: { label: '游戏化', sourceIds: [], note: { zh: '借传统文评“沉郁/浮华”语汇；非考官原话；不编造某主考“喜沉郁”的史料。', en: 'Borrows the critical terms “chenyu” (brooding) and “fuhua” (showy); not an examiner’s words, and no historical claim is made that a particular examiner favoured brooding.' } },
    },
  ];
  /* Two display-only environment entries (yeliang for Zhejiang S2, qiuliang for
   * Shandong); engine maps them via config. They are NOT part of the 15
   * examiners pool (8 main + 2 env + 3 scenario + 2 alternate). */
  D.environmentsDisplay = [
    {
      id: 'yeliang', order: 16, role: 'environment', pool: 'environment', displayOnly: true,
      name: { zh: '夜凉', en: 'Cold Night' },
      title: { zh: '环境 · 夜凉', en: 'Environment · Cold Night' },
      summary: { zh: '每卷起手灯温 −4；cold-night 权重 ×2。', en: '−4 lamp at each paper start; cold-night weight ×2.' },
      rules: [
        { zh: '每卷第一笔前灯温 −4（浙江场 2；下限 0）。', en: 'Before the first stroke of each paper, lamp −4 (Zhejiang session 2; floor 0).' },
        { zh: 'cold-night 事件权重 ×2；neighbor-collapse 权重 ×1.5。', en: 'cold-night weight ×2; neighbor-collapse ×1.5.' },
      ],
      effects: [
        { trigger: 'onPaperStart', op: 'lampAdd', value: -4 },
        { trigger: 'static', op: 'eventWeightMult', ids: ['cold-night'], mult: 2 },
      ],
      counterBuilds: ['灯温流', '暖砚', '铜手炉', '号舍灯', '姜汤', '小炉'],
      counterTips: [{ zh: '夜凉：先添衣，再把灯温护住。', en: 'Cold night: wrap up first, then guard your lamp.' }],
      counterText: { zh: '夜凉：先添衣，再把灯温护住。', en: 'Cold night: wrap up first, then guard your lamp.' },
      history: { label: '有据', sourceIds: ['lin-zexu-rinwu', 'njiemuseum-shihua'], note: { zh: '1822 八月十二“夜甚凉”；缪莲仙“阴寒何处觅衾绸”；数值为游戏化。', en: 'The 1822 diary notes the night of the 12th was very cold; Miao Lianxian’s verse on seeking bedding in the chill; values are game conventions.' } },
    },
    {
      id: 'qiuliang', order: 17, role: 'environment', pool: 'environment', displayOnly: true,
      name: { zh: '秋凉', en: 'Autumn Chill' },
      title: { zh: '环境 · 秋凉', en: 'Environment · Autumn Chill' },
      summary: { zh: '不设给烛；夜凉/干粮小炉 ×1.5、酷热 ×0.4、蚊虫 ×0.2。', en: 'No candles; cold-night/food-fire ×1.5, heat ×0.4, mosquitoes ×0.2.' },
      rules: [
        { zh: '秋凉：cold-night 权重 ×1.5、food-fire ×1.5、heat ×0.4、mosquito ×0.2；不设给烛。', en: 'Autumn chill: cold-night ×1.5, food-fire ×1.5, heat ×0.4, mosquito ×0.2; no candles allowed.' },
      ],
      effects: [
        { trigger: 'static', op: 'eventWeightMult', ids: ['cold-night', 'food-fire'], mult: 1.5 },
        { trigger: 'static', op: 'eventWeightMult', ids: ['heat'], mult: 0.4 },
        { trigger: 'static', op: 'eventWeightMult', ids: ['mosquito'], mult: 0.2 },
        { trigger: 'static', op: 'disableMechanic', value: 'gei-zhu' },
      ],
      counterBuilds: ['铜手炉', '小炉', '姜汤', '灯温流', '收笔纪律'],
      counterTips: [{ zh: '秋凉来得早：带炉子，少熬夜。', en: 'Chill comes early: bring a stove and keep shorter hours.' }],
      counterText: { zh: '秋凉来得早：带炉子，少熬夜。', en: 'Chill comes early: bring a stove and keep shorter hours.' },
      history: { label: '合理推演', sourceIds: ['xuzeng-kechang', 'beida-time'], note: { zh: '山东秋凉为合理推演（无 1759 天气实录）；未时交卷/不给烛有据；权重为游戏化。', en: 'Autumn chill in Shandong is reasoned reconstruction (no 1759 weather record); the wei-hour deadline and candle ban are documented; weights are game conventions.' } },
    },
  ];
  /* Engine builds env metadata by looking ids up in world.examiners; include the
   * two display envs there too (examiners becomes 17 = 13 pool + 4 env entries;
   * content-table pool of 15 = 8 main + 2 env + 3 scenario + 2 alternate). */
  D.examiners = D.examiners.concat(D.environmentsDisplay);
  D.environments = D.examiners.filter(function (e) { return e.role === 'environment'; });
  D.environmentById = D.helpers.indexBy(D.environments);
  D.examinerPool = D.examiners.filter(function (e) { return e.pool === 'main'; }).map(function (e) { return e.id; });
  D.environmentIds = D.environments.map(function (e) { return e.id; });

  /* --------------------------------------------------------------------------
   * endings — 11 canonical + kechang-an + endless (extras, not canonical)
   * ------------------------------------------------------------------------ */
  D.endings = [
    {
      id: 'tongshi-fail', canonical: true, bonus: 10, order: 1, tone: 'cold',
      name: { zh: '童试止步', en: 'Stopped at the Entry Gate' },
      subtitle: { zh: '第一道门，就停在这里。', en: 'The first gate, and the road ends here.' },
      tagline: { zh: '第一道门，就停在这里。', en: 'Stopped at the very first gate.' },
      emotion: { zh: '第一道门，就停在这里。', en: 'Stopped at the very first gate.' },
      body: {
        zh: '你还没有走进贡院。入场搜检时被查出冒籍，名字被从门册上划去；考篮原样提回了家。第一道门，就停在这里。',
        en: 'You never reached the examination hall. At the entry search your registration was found false; your name was struck from the gate roll, and the basket came home the way it went in. The first gate is where the road stops.',
      },
      trigger: { zh: '入场查获冒籍（P=0）。童试不单独设考，压成前情与史料卡。', en: 'Caught with false registration at entry (P=0). The entry test is not played; it is compressed into backstory and a history card.' },
      historyCard: {
        zh: '本作 `tongshi-fail` 实际由入场冒籍被查触发（冒籍为定例所禁，张謇例见来源）；童试不设考，压成前情与史料卡。童试无全国统一录取率，本作不编数字；明代中后期生员约 25–50 万；洪秀全四次童试（府试）未中——那是童试，不是乡试。这里停下的，是绝大多数读书人真实面对的第一道门。',
        en: 'No national entry-test pass rate survives, and we invent none. In the mid-to-late Ming there were roughly 250,000–500,000 licentiates. Hong Xiuquan failed the entry test four times—the entry test, not the provincial examination. This is the first gate most readers really faced.',
      },
      history: {
        text: {
          zh: '本作 `tongshi-fail` 实际由入场冒籍被查触发（冒籍为定例所禁，张謇例见来源）；童试不设考，压成前情与史料卡。童试无全国统一录取率，本作不编数字；明代中后期生员约 25–50 万；洪秀全四次童试（府试）未中——那是童试，不是乡试。这里停下的，是绝大多数读书人真实面对的第一道门。',
          en: 'No national entry-test pass rate survives, and we invent none. In the mid-to-late Ming there were roughly 250,000–500,000 licentiates. Hong Xiuquan failed the entry test four times—the entry test, not the provincial examination. This is the first gate most readers really faced.',
        },
        label: '有据', sources: ['hong-xiuquan', 'ming-quota', 'njiemuseum-shihua', 'zhangjian'],
        note: { zh: '不写录取率；洪秀全为童试（府试）四次未中。', en: 'No pass rate is given; Hong Xiuquan failed the entry test (prefectural stage) four times.' },
      },
      share: { zh: '我停在了第一道门。', en: 'I stopped at the first gate.' },
      ref094: false, refRateKeys: [],
      pRange: { min: 0, max: 0 },
      visual: { scene: 'early', asset: 'assets/art/v3/endings/early.svg', tone: 'cold-grey-blue', seal: '止', light: 'unlit' },
      seal: '止',
      next: { zh: '再考，或换一条路。', en: 'Sit again—or take another road.' },
      server: { ending: 'tongshi-fail', bonus: 10, pMin: 0, pMax: 0 },
    },
    {
      id: 'kekao-fail', canonical: true, bonus: 20, order: 2, tone: 'cold',
      name: { zh: '科考止步', en: 'Stopped at the Qualifying Test' },
      subtitle: { zh: '有生员之名，无乡试之票。', en: 'A licentiate’s name, no ticket to the provincial hall.' },
      tagline: { zh: '有生员之名，无乡试之票。', en: 'A licentiate’s name, no ticket to the provincial hall.' },
      emotion: { zh: '有生员之名，无乡试之票。', en: 'A licentiate’s name, no ticket to the provincial hall.' },
      body: {
        zh: '科考资格卷没有过线，或入场搜检时被查出夹带、枪替，乡试的入场凭据没有发下来。你仍是有生员之名的人，却拿不到那张通往贡院的票。',
        en: 'You did not clear the qualifying paper—or the entry search found a crib or a substitute—and no ticket to the provincial hall was issued. You still bear a licentiate’s name, but not the slip of paper that opens the gate.',
      },
      trigger: { zh: '明：科考资格卷未过；或入场查获夹带/枪替（P 0–50，除名，不得入场）。清：无资格卷，仅入场查获夹带/枪替触发。', en: 'Ming: failed the qualifying paper; or caught with a crib / substitute at entry (P 0–50, struck off and barred). Qing: no qualifying paper; entry catch only.' },
      historyCard: {
        zh: '科考是乡试前的资格筛选。明代科考约 10%（8%–11%，郭培贵估算，时段平均）；清代科考无可靠统计，本作不编。入场查获夹带或枪替者，也在此止步——除名，不得入场。',
        en: 'The qualifying test screened candidates before the provincial examination. For the Ming, c. 10% passed (8%–11%, Guo Peigui’s estimate, a period average); no reliable Qing figure survives, and we invent none. Those caught with cribs or substitutes stop here too—struck off, barred from the hall.',
      },
      history: {
        text: {
          zh: '科考是乡试前的资格筛选。明代科考约 10%（8%–11%，郭培贵估算，时段平均）；清代科考无可靠统计，本作不编。入场查获夹带或枪替者，也在此止步——除名，不得入场。',
          en: 'The qualifying test screened candidates before the provincial examination. For the Ming, c. 10% passed (8%–11%, Guo Peigui’s estimate, a period average); no reliable Qing figure survives, and we invent none. Those caught with cribs or substitutes stop here too—struck off, barred from the hall.',
        },
        label: '有据', sources: ['guo2006', 'njiemuseum-shihua', 'chinanews-zuobi', 'chinanews-daikao'],
        note: { zh: '明科考约 10% 为时段平均；清科考无统计；不写录取率给清。', en: 'Ming c. 10% is a period average; no Qing figure is given.' },
      },
      share: { zh: '有生员之名，无乡试之票。', en: 'A licentiate’s name, no ticket to the provincial hall.' },
      ref094: false, refRateKeys: [],
      pRange: { min: 0, max: 50 },
      visual: { scene: 'early', asset: 'assets/art/v3/endings/early.svg', tone: 'cold-grey-vermilion', seal: '退', light: 'rain' },
      seal: '退',
      next: { zh: '资格卷可以再考；门还在那里。', en: 'The qualifying paper can be sat again; the gate is still there.' },
      server: { ending: 'kekao-fail', bonus: 20, pMin: 0, pMax: 50 },
    },
    {
      id: 'collapse-body', canonical: true, bonus: 15, order: 3, tone: 'cold',
      name: { zh: '病倒号舍', en: 'Collapse in the Cell' },
      subtitle: { zh: '身体先于卷子垮了。', en: 'The body gave out before the paper did.' },
      tagline: { zh: '身体先于卷子垮了。', en: 'The body gave out before the paper did.' },
      emotion: { zh: '身体先于卷子垮了。', en: 'The body gave out before the paper did.' },
      body: {
        zh: '巡场的人把你扶出号舍。烛还亮着，卷子停在半途。你没能写完——九天六夜，身体先于卷子垮了。',
        en: 'The patrol helps you out of the cell. The candle still burns; the paper stops halfway. You did not finish—over nine days and six nights, the body gave out before the paper did.',
      },
      trigger: { zh: '体力 ≤0（酷热/夜凉/硬撑/丹砂丸/夜行险招/连烛；任意时刻，P 0–800）。', en: 'Body ≤0 (heat, cold, overwork, cinnabar pills, midnight pushes, long candle vigils; any time; P 0–800).' },
      historyCard: {
        zh: '道光二年（1822）壬午科，林则徐《壬午日记》记“士子病者数人，今晨扶出”。号舍狭小、湿热、秋雨、夜凉与饮食失时，都是真实的消耗；本作不编病名、不写死亡，也不把倒下写成耻辱。',
        en: 'In the 1822 Renwu sitting, Lin Zexu’s diary records that “several candidates fell ill and were carried out this morning”. Cramped cells, humid heat, autumn rain, night chill and missed meals were real drains. We invent no disease names and no deaths, and collapse is not written as disgrace.',
      },
      history: {
        text: {
          zh: '道光二年（1822）壬午科，林则徐《壬午日记》记“士子病者数人，今晨扶出”。号舍狭小、湿热、秋雨、夜凉与饮食失时，都是真实的消耗；本作不编病名、不写死亡，也不把倒下写成耻辱。',
          en: 'In the 1822 Renwu sitting, Lin Zexu’s diary records that “several candidates fell ill and were carried out this morning”. Cramped cells, humid heat, autumn rain, night chill and missed meals were real drains. We invent no disease names and no deaths, and collapse is not written as disgrace.',
        },
        label: '有据', sources: ['lin-zexu-rinwu', 'njiemuseum-shihua'],
        note: { zh: '“病者数人，今晨扶出”有据；不写“太弱/耻辱”，不编病名与死亡。', en: 'The “several fell ill” line is documented; no “weakness/shame”, no invented disease or death.' },
      },
      share: { zh: '巡场的人把我扶出号舍；烛还亮着，卷子停在半途。', en: 'They carried me out before the third session ended. The candle still burned.' },
      ref094: false, refRateKeys: [],
      pRange: { min: 0, max: 800 },
      visual: { scene: 'ending-ink', asset: 'assets/art/v3/scenes/ending-ink.svg', tone: 'cold-cyan-candlewax', seal: '病', light: 'rain' },
      seal: '病',
      next: { zh: '先把身体养回来；考试不是一场定生死。', en: 'Recover first; one examination is not a verdict on a life.' },
      server: { ending: 'collapse-body', bonus: 15, pMin: 0, pMax: 800 },
    },
    {
      id: 'collapse-mind', canonical: true, bonus: 15, order: 4, tone: 'cold',
      name: { zh: '心神耗尽', en: 'Mind Exhausted' },
      subtitle: { zh: '人还在号舍，心已离场。', en: 'The body stays; the mind has left.' },
      tagline: { zh: '人还在号舍，心已离场。', en: 'The body stays; the mind has left.' },
      emotion: { zh: '人还在号舍，心已离场。', en: 'The body stays; the mind has left.' },
      body: {
        zh: '人还坐在号舍里，字却一行也读不进去；更鼓一下一下，灯芯爆了一声。你被请出号场——不是疯了，是心先耗尽了。',
        en: 'You still sit in the cell, but not one line goes in; the watch-drum beats, the wick pops. You are led out—not mad, simply spent.',
      },
      trigger: { zh: '心神 ≤0（夜凉/邻号/巡场/连续熬夜/门第之累/事件；任意时刻，P 0–800）。', en: 'Mind ≤0 (cold, neighbours, patrols, sleepless nights, family pressure, events; any time; P 0–800).' },
      historyCard: {
        zh: '蒲松龄《聊斋志异·王子安》写落第举子“七似”，缪莲仙诗写更鼓与失眠——文学与记述里，科举对心神的消耗从不抽象。这些不是统计，也不该被污名化；本作不写“疯了”，只写心已离场。',
        en: 'Pu Songling’s “Wang Zi’an” in Liaozhai gives seven likenesses of a failed candidate; Miao Lianxian’s poems record watch-drums and sleeplessness. In literature and testimony the mental toll is never abstract. These are not statistics and must not be stigmatised; we do not write “madness”, only that the mind has left.',
      },
      history: {
        text: {
          zh: '蒲松龄《聊斋志异·王子安》写落第举子“七似”，缪莲仙诗写更鼓与失眠——文学与记述里，科举对心神的消耗从不抽象。这些不是统计，也不该被污名化；本作不写“疯了”，只写心已离场。',
          en: 'Pu Songling’s “Wang Zi’an” in Liaozhai gives seven likenesses of a failed candidate; Miao Lianxian’s poems record watch-drums and sleeplessness. In literature and testimony the mental toll is never abstract. These are not statistics and must not be stigmatised; we do not write “madness”, only that the mind has left.',
        },
        label: '合理推演', sources: ['bjdclib-pusongling', 'njiemuseum-shihua'],
        note: { zh: '文学与记述有据、非统计；不污名化精神健康、不写“疯了”。', en: 'Literary and testimonial evidence, not statistics; no stigma, no “madness”.' },
      },
      share: { zh: '人还在号舍，心已离场。', en: 'The body stays; the mind has left.' },
      ref094: false, refRateKeys: [],
      pRange: { min: 0, max: 800 },
      visual: { scene: 'ending-ink', asset: 'assets/art/v3/scenes/ending-ink.svg', tone: 'cold-blue-dark', seal: '心', light: 'dying' },
      seal: '心',
      next: { zh: '心也需要有人照看；这不是意志的失败。', en: 'The mind needs care too; this is not a failure of will.' },
      server: { ending: 'collapse-mind', bonus: 15, pMin: 0, pMax: 800 },
    },
    {
      id: 'paper-unfinished', canonical: true, bonus: 25, order: 5, tone: 'cold',
      name: { zh: '卷未完成', en: 'The Paper Stops Halfway' },
      subtitle: { zh: '没有写完的卷子，不会成为朱卷。', en: 'A paper unfinished never becomes a vermilion copy.' },
      tagline: { zh: '没有写完的卷子，不会成为朱卷。', en: 'A paper unfinished never becomes a vermilion copy.' },
      emotion: { zh: '没有写完的卷子，不会成为朱卷。', en: 'A paper unfinished never becomes a vermilion copy.' },
      body: {
        zh: '交卷台上没有一张站得住的卷子；或者，你在放牌前就离开了号舍。半途的纸不会成为朱卷，但它仍是你九天六夜的证据。',
        en: 'No paper on the submission table can stand—or you left the cell before the closing board. A half-written sheet never becomes a vermilion copy, but it is still the evidence of your nine days and six nights.',
      },
      trigger: { zh: '任一场交卷台无成卷（0 张，或 2 张都因曳白不计）；主动弃考；场末交卷台无有效卷（P 0–800）。', en: 'A session ends with no valid paper on the table (0, or both voided as blank); voluntary withdrawal; no valid paper at session end (P 0–800).' },
      historyCard: {
        zh: '1822 年壬午科，首场贴出 18 名、二场 7 名、三场 15 名，皆因曳白、不完卷；受卷官逐页核对越幅、曳白、漏写、污卷、挖补。完卷线是游戏化设定；落卷可以查，批语可以看。',
        en: 'In 1822, 18 papers were posted out in session one, 7 in session two and 15 in session three—all for blanks or incomplete papers. Receiving officers checked page by page for overruns, blanks, omissions, blots and patching. The completion line is a game convention; failed papers can be inspected and comments read.',
      },
      history: {
        text: {
          zh: '1822 年壬午科，首场贴出 18 名、二场 7 名、三场 15 名，皆因曳白、不完卷；受卷官逐页核对越幅、曳白、漏写、污卷、挖补。完卷线是游戏化设定；落卷可以查，批语可以看。',
          en: 'In 1822, 18 papers were posted out in session one, 7 in session two and 15 in session three—all for blanks or incomplete papers. Receiving officers checked page by page for overruns, blanks, omissions, blots and patching. The completion line is a game convention; failed papers can be inspected and comments read.',
        },
        label: '有据', sources: ['lin-zexu-rinwu', 'njiemuseum-shihua', 'zhujuan'],
        note: { zh: '贴出 18/7/15 与曳白不完有据；完卷线为游戏化；可查落卷。', en: 'The 18/7/15 postings and blank/incomplete papers are documented; the completion line is a game convention; failed papers can be inspected.' },
      },
      share: { zh: '我的卷子停在半途；它没有成为朱卷，却仍是我九天六夜的证据。', en: 'My paper stopped halfway. It never became a vermilion copy—still, it is the evidence of my nine days.' },
      ref094: false, refRateKeys: [],
      pRange: { min: 0, max: 800 },
      visual: { scene: 'ending-ink', asset: 'assets/art/v3/scenes/ending-ink.svg', tone: 'cold-grey-ink', seal: '残', light: 'grey' },
      seal: '残',
      next: { zh: '查一查落卷：没写完的卷子，也有话可说。', en: 'Inspect the failed paper: even an unfinished sheet has something to say.' },
      server: { ending: 'paper-unfinished', bonus: 25, pMin: 0, pMax: 800 },
      variantKechangAn: {
        name: { zh: '科场案 · 除名', en: 'Caught in an Examination Scandal' },
        subtitle: { zh: '名字被从榜上划掉——不是落榜，是除名。', en: 'Your name is struck from the list—not a failure, but expulsion.' },
        emotion: { zh: '名字被从榜上划掉——不是落榜，是除名。', en: 'Struck from the list—not a failure, but expulsion.' },
        body: {
          zh: '名字被朱笔从榜上划掉。不是落榜，是除名；卷子、号舍、九天，都停在案卷里。你走了门路。这不是科举的常态，也不是本作的推荐路径。',
          en: 'Your name is struck from the list in vermilion. Not a failure—an expulsion; the papers, the cell, the nine days, all stop in the case file. You took the back road. It was never the norm, and never a recommended path here.',
        },
        share: { zh: '我走了门路。这不是科举的常态，也不是我的出路。', en: 'I took the back road. It was never the norm—and never a way out.' },
        history: {
          text: {
            zh: '丁酉科场案（1657）、戊午科场案（1858 案发、1859 柏葰斩）、周福清案（1893）。处罚有枷号、杖责、革职、流放、斩；本作不提供任何作弊方法、不浪漫化、不猎奇行刑。',
            en: 'The Dingyou scandal (1657), the Wuwu scandal (exposed 1858; Bai Jun executed 1859) and the Zhou Fuqing case (1893). Punishments included the cangue, beating, dismissal, exile and execution; this game offers no cheating method, romanticises none of it and dwells on no execution.',
          },
          label: '有据', sources: ['njiemuseum-shihua', 'ccdi-wuwu', 'dpm-baiguan'],
        },
        ref094: false,
      },
      fallbackFor: ['kechang-an'],
      server: { ending: 'paper-unfinished', bonus: 25, pMin: 0, pMax: 800 },
    },
    {
      id: 'xiangshi-fail', canonical: true, bonus: 40, order: 6, tone: 'amber-grey',
      name: { zh: '榜外 · 乡试落第', en: 'Outside the List' },
      subtitle: { zh: '榜上无名，榜外有名字。', en: 'No name on the list. A name beyond it.' },
      tagline: { zh: '榜上无名，榜外有名字。', en: 'No name on the list. A name beyond it.' },
      emotion: { zh: '榜上无名，榜外有名字。', en: 'No name on the list. A name beyond it.' },
      body: {
        zh: '九月放榜，长榜从贡院墙下铺开；你从头看到尾，没有找到自己的名字。榜上无名，榜外有名字——落第不是你失败了，是绝大多数人真实走完的九天。',
        en: 'In the ninth month the long list is unrolled beneath the hall wall; you read it from end to end and do not find yourself. No name on the list—but a name beyond it. Failing is not “you lost”; it is the nine days most candidates actually walked.',
      },
      trigger: { zh: '三场完成但 P < 中举线；或欠额第 2 次早败；或重罪未被查（P 封顶中举线 −1 + 门路标记）（P 0–中举线−1）。', en: 'Three sessions completed but P < juren line; or a second shortfall (early exit); or a major offence undiscovered (P capped at juren−1 + back-road flag) (P 0–juren−1).' },
      historyCard: {
        zh: '各考区参照：道光浙江约 0.94%（估算；解额 94 名，伍跃按约一万人计算）、乾隆二十四年山东约 1.4%（4,800 人取 69 人）、乾隆三年江南约 0.7%（17,000 人取 126 人）、明代乡试约 3.1%–3.95%（时段平均）。十日内可到布政司查落卷；落第者多无名，蒲松龄、徐渭都在其中。',
        en: 'Regional references: Zhejiang under Daoguang c. 0.94% (an estimate; 94 places, Wu Yue’s assumed 10,000 candidates); Shandong 1759 c. 1.4% (4,800 candidates, 69 passes); Jiangnan 1738 c. 0.7% (17,000 candidates, 126 passes); Ming provincial c. 3.1%–3.95% (period averages). Failed papers could be inspected at the provincial treasury within ten days; most who failed left no name—Pu Songling and Xu Wei among them.',
      },
      history: {
        text: {
          zh: '各考区参照：道光浙江约 0.94%（估算；解额 94 名，伍跃按约一万人计算）、乾隆二十四年山东约 1.4%（4,800 人取 69 人）、乾隆三年江南约 0.7%（17,000 人取 126 人）、明代乡试约 3.1%–3.95%（时段平均）。十日内可到布政司查落卷；落第者多无名，蒲松龄、徐渭都在其中。',
          en: 'Regional references: Zhejiang under Daoguang c. 0.94% (an estimate; 94 places, Wu Yue’s assumed 10,000 candidates); Shandong 1759 c. 1.4% (4,800 candidates, 69 passes); Jiangnan 1738 c. 0.7% (17,000 candidates, 126 passes); Ming provincial c. 3.1%–3.95% (period averages). Failed papers could be inspected at the provincial treasury within ten days; most who failed left no name—Pu Songling and Xu Wei among them.',
        },
        label: '有据', sources: ['wu2016', 'lin-zexu-rinwu', 'njiemuseum-shihua', 'bjdclib-pusongling', 'yuan-hongdao-xuwei', 'beida-time', 'xuzeng-kechang'],
        note: { zh: '0.94% 仅作历史参照（估算，非实录应试数、非全国平均、非个人概率）；落第者多无名；不写“你失败了”。', en: '0.94% is historical context only (an estimate, not an actual count, not a national average, not your odds); most who failed left no name; never “you lost”.' },
      },
      share: { zh: '榜上无名，榜外有名字。', en: 'No name on the list. A name beyond it.' },
      shareRef: { zh: '本考区历史参照：{ref}（非个人概率，不用于判定）', en: 'Regional historical reference: {ref} (not personal odds; not used in any check)' },
      ref094: true, refRateKeys: ['ming', 'shandong', 'jiangnan', 'zhejiang'],
      pRange: { min: 0, max: 'juren-1' },
      visual: { scene: 'xiangshi-fail', asset: 'assets/art/v3/endings/xiangshi-fail.svg', tone: 'amber-grey-ink', seal: '外', light: 'after-rain' },
      seal: '外',
      next: { zh: '十日内可查落卷；榜外也有名字。', en: 'Failed papers can be inspected within ten days; there are names beyond the list.' },
      server: { ending: 'xiangshi-fail', bonus: 40, pMin: 0, pMax: 'juren-1' },
    },
    {
      id: 'juren-silence', canonical: true, bonus: 65, order: 7, tone: 'warm-gold',
      name: { zh: '举人 · 止步 / 史料沉默', en: 'Juren — Stopped, or the Record Falls Silent' },
      subtitle: { zh: '名字在榜上；再往前，史料沉默。', en: 'A name on the list; beyond it, the record falls silent.' },
      tagline: { zh: '名字在榜上；再往前，史料沉默。', en: 'A name on the list; beyond it, the record falls silent.' },
      emotion: { zh: '名字在榜上；再往前，史料沉默。', en: 'A name on the list; beyond it, the record falls silent.' },
      body: {
        zh: '桂榜上有你的名字。鹿鸣宴的灯笼亮起来，报录人敲开了寓所的门。你可以止步于此：名字在榜上；再往前，档案沉默了。',
        en: 'Your name is on the laurel list. Lanterns are lit for the deer-cry banquet; the messenger knocks at your lodging. You may stop here: a name on the list—and beyond it, the record falls silent.',
      },
      trigger: { zh: '中举（P ≥ 中举线）后止步；清三剧本默认/推荐结局（P 中举线–900）。', en: 'Stopped after passing (P ≥ juren line); the default/recommended ending for the three Qing scenarios (P juren–900).' },
      historyCard: {
        zh: '举人已有出身：鹿鸣宴、牌坊银、公车盘费。清代会试无可靠录取统计，本作不编数字；左宗棠三次会试不第；明会试约 8.6%（时段平均）仅作参照。举人不是进士，但也不是“回到原点”。',
        en: 'A juren already held status: the deer-cry banquet, archway silver, travel allowance to the capital. No reliable Qing metropolitan pass rate survives, and we invent none; Zuo Zongtang failed the metropolitan examination three times; the Ming figure of c. 8.6% (period average) is context only. A juren is not a jinshi—but neither is it “back to square one”.',
      },
      history: {
        text: {
          zh: '举人已有出身：鹿鸣宴、牌坊银、公车盘费。清代会试无可靠录取统计，本作不编数字；左宗棠三次会试不第；明会试约 8.6%（时段平均）仅作参照。举人不是进士，但也不是“回到原点”。',
          en: 'A juren already held status: the deer-cry banquet, archway silver, travel allowance to the capital. No reliable Qing metropolitan pass rate survives, and we invent none; Zuo Zongtang failed the metropolitan examination three times; the Ming figure of c. 8.6% (period average) is context only. A juren is not a jinshi—but neither is it “back to square one”.',
        },
        label: '有据', sources: ['wu2016', 'qingshigao-zuozongtang', 'guo2006', 'njiemuseum-shihua', 'dianshi-rank', 'bjdclib-pusongling'],
        note: { zh: '清会试“史料沉默”，本作不编；明会试 8.6% 仅作参照；举人不是进士。', en: 'Qing metropolitan record is silent and we invent no number; the Ming c. 8.6% is context only; a juren is not a jinshi.' },
      },
      share: { zh: '名字在榜上；再往前，档案沉默了。', en: 'A name on the list; beyond it, the record falls silent.' },
      shareRef: { zh: '历史参照：{ref}（非个人概率，不用于判定）', en: 'Historical reference: {ref} (not personal odds; not used in any check)' },
      ref094: true, refRateKeys: ['ming', 'shandong', 'jiangnan', 'zhejiang', 'mingHuishi', 'qingHuishi'],
      pRange: { min: 'juren', max: 900 },
      visual: { scene: 'juren-silence', asset: 'assets/art/v3/endings/juren-silence.svg', tone: 'warm-gold-night-blue', seal: '举', light: 'lantern' },
      seal: '举',
      next: { zh: '止步是选择，不是失败；明制可赴京会试。', en: 'Stopping is a choice, not a failure; under the Ming you may go on to the capital.' },
      profileNotes: {
        'ming-wanli': { zh: '明：中举止步（非史料沉默；明会试约 8.6% 仅作参照）。', en: 'Ming: stopped after passing (not the silent record; Ming metropolitan c. 8.6% is context only).' },
      },
      server: { ending: 'juren-silence', bonus: 65, pMin: 'juren', pMax: 900 },
    },
    {
      id: 'huishi-fail', canonical: true, bonus: 65, order: 8, tone: 'cold-warm',
      name: { zh: '会试落第 · 仍是举人', en: 'Failed the Metropolitan Examination — Still a Juren' },
      subtitle: { zh: '会试榜上无名，仍是举人。', en: 'No name on the metropolitan list; still a juren.' },
      tagline: { zh: '会试榜上无名，仍是举人。', en: 'No name on the metropolitan list; still a juren.' },
      emotion: { zh: '会试榜上无名，仍是举人。', en: 'No name on the metropolitan list; still a juren.' },
      body: {
        zh: '京城春寒，杏榜贴出；你的名字不在上面。会试榜上无名，可你仍是举人——不是回到原点，是走到了第四道门。',
        en: 'Spring is cold in the capital; the apricot list goes up, and your name is not on it. No name on the metropolitan list—but you are still a juren: not back to square one, but at the fourth gate.',
      },
      trigger: { zh: '赴京会试，P_final = P + c < 会试线（P_final ∈ [中举线, 会试线−1]）；明/清（清为制度剧本）。', en: 'Went to the capital; P_final = P + c < huishi line (P_final ∈ [juren, huishi−1]); Ming/Qing (Qing is an institutional script).' },
      historyCard: {
        zh: '明会试约 8.6%（洪武至万历中平均，时段平均非单科）；清代会试无可靠统计，赴京段为制度剧本与游戏化判定。左宗棠三次会试不第；黄巢《资治通鉴》只记六字，不能简化成“落第→起义”。仍是举人，不是回到原点。',
        en: 'Ming metropolitan c. 8.6% (Hongwu–mid-Wanli average, a period average, not one sitting); no reliable Qing figure survives, so the capital stretch is an institutional script with game checks. Zuo Zongtang failed three times; the Zizhi Tongjian gives only six characters on Huang Chao—not a straight line from failure to rebellion. Still a juren, not back to square one.',
      },
      history: {
        text: {
          zh: '明会试约 8.6%（洪武至万历中平均，时段平均非单科）；清代会试无可靠统计，赴京段为制度剧本与游戏化判定。左宗棠三次会试不第；黄巢《资治通鉴》只记六字，不能简化成“落第→起义”。仍是举人，不是回到原点。',
          en: 'Ming metropolitan c. 8.6% (Hongwu–mid-Wanli average, a period average, not one sitting); no reliable Qing figure survives, so the capital stretch is an institutional script with game checks. Zuo Zongtang failed three times; the Zizhi Tongjian gives only six characters on Huang Chao—not a straight line from failure to rebellion. Still a juren, not back to square one.',
        },
        label: '有据', sources: ['guo2006', 'qingshigao-zuozongtang', 'zizhitongjian', 'njiemuseum-shihua', 'wu2016'],
        note: { zh: '明会试 8.6% 为时段平均；清会试“史料沉默/制度剧本”；黄巢不简化因果。', en: 'Ming c. 8.6% is a period average; Qing metropolitan is “record silent / institutional script”; no simplified causal line for Huang Chao.' },
      },
      share: { zh: '会试榜上无名，仍是举人。', en: 'No name on the metropolitan list; still a juren.' },
      shareRef: { zh: '乡试历史参照：{ref}（非个人概率，不用于判定）', en: 'Provincial historical reference: {ref} (not personal odds; not used in any check)' },
      ref094: true, refRateKeys: ['ming', 'shandong', 'jiangnan', 'zhejiang', 'mingHuishi', 'qingHuishi'],
      pRange: { min: 'juren', max: 'huishi-1' },
      visual: { scene: 'huishi-fail', asset: 'assets/art/v3/endings/huishi-fail.svg', tone: 'grey-blue-snow', seal: '杏', light: 'snow' },
      seal: '杏',
      next: { zh: '仍是举人；还可以再考，也可以止步。', en: 'Still a juren: you may sit again, or stop here.' },
      server: { ending: 'huishi-fail', bonus: 65, pMin: 'juren', pMax: 'huishi-1' },
    },
    {
      id: 'jinshi', canonical: true, bonus: 85, order: 9, tone: 'warm-gold',
      name: { zh: '进士', en: 'Jinshi' },
      subtitle: { zh: '第五道门不是淘汰，是定级。', en: 'The fifth gate eliminates no one; it ranks.' },
      tagline: { zh: '第五道门不是淘汰，是定级。', en: 'The fifth gate eliminates no one; it ranks.' },
      emotion: { zh: '第五道门不是淘汰，是定级。', en: 'The fifth gate eliminates no one; it ranks.' },
      body: {
        zh: '会试过了，你成了贡士；殿试只排名，不黜落。名字落在三甲里——第五道门不是淘汰，是定级。进士不是人生巅峰，只是这张榜上的一个位置。',
        en: 'You passed the metropolitan examination and became a gongshi; the palace examination ranks and eliminates no one. Your name falls in the third class—the fifth gate is not elimination but grading. A jinshi is not the summit of a life, only a place on this list.',
      },
      trigger: { zh: '赴京会试 P+c ≥ 会试线 → 贡士；殿试稳/搏后 P_final < 一甲线（P_final ∈ [会试线−20, 一甲线−1]）；明/清（清为制度剧本）。', en: 'Metropolitan P+c ≥ huishi line → gongshi; after palace steady/gamble, P_final < yijia line (P_final ∈ [huishi−20, yijia−1]); Ming/Qing (Qing an institutional script).' },
      historyCard: {
        zh: '殿试不黜落只排名，自 1057 年起；明清沿之。三甲：一甲三名；二甲赐进士出身，三甲赐同进士出身。吴祖椿 1877 年二甲第 27 名。清为制度剧本与游戏化判定；不设“进士率”。进士 ≠ 高官或人生巅峰。',
        en: 'Since 1057 the palace examination has ranked without eliminating, and Ming and Qing followed suit. Three classes: the first class of three; the second grants “jinshi by出身”, the third “jinshi of the same rank”. Wu Zuchun placed 27th in the second class in 1877. For the Qing this is an institutional script with game checks; no “jinshi rate” is shown. Jinshi ≠ high office or life’s summit.',
      },
      history: {
        text: {
          zh: '殿试不黜落只排名，自 1057 年起；明清沿之。三甲：一甲三名；二甲赐进士出身，三甲赐同进士出身。吴祖椿 1877 年二甲第 27 名。清为制度剧本与游戏化判定；不设“进士率”。进士 ≠ 高官或人生巅峰。',
          en: 'Since 1057 the palace examination has ranked without eliminating, and Ming and Qing followed suit. Three classes: the first class of three; the second grants “jinshi by出身”, the third “jinshi of the same rank”. Wu Zuchun placed 27th in the second class in 1877. For the Qing this is an institutional script with game checks; no “jinshi rate” is shown. Jinshi ≠ high office or life’s summit.',
        },
        label: '有据', sources: ['dianshi-rank', 'wu-zuchun', 'njiemuseum-shihua', 'edict1905'],
        note: { zh: '殿试只排名、三甲、吴祖椿个案有据；清为制度剧本；不写“战胜 0.94%”。', en: 'Ranking-only palace exam, the three classes and Wu Zuchun’s case are documented; the Qing stretch is an institutional script; never “beat 0.94%”.' },
      },
      share: { zh: '我成了贡士；殿试不黜落——我已是进士。', en: 'I became a gongshi; at the palace examination no one is eliminated. I am a jinshi now—ranked, not rejected.' },
      ref094: false, refRateKeys: ['mingHuishi', 'qingHuishi'],
      pRange: { min: 'huishi-20', max: 'yijia-1' },
      visual: { scene: 'jinshi', asset: 'assets/art/v3/endings/jinshi.svg', tone: 'warm-gold-wall', seal: '进', light: 'gold' },
      seal: '进',
      next: { zh: '进士只是一个位置；路还长。', en: 'A jinshi is only a position; the road goes on.' },
      server: { ending: 'jinshi', bonus: 85, pMin: 'huishi-20', pMax: 'yijia-1' },
    },
    {
      id: 'yijia', canonical: true, bonus: 100, order: 10, tone: 'warm-gold',
      name: { zh: '一甲 · 榜眼 / 探花', en: 'First Class — Bangyan or Tanhua' },
      subtitle: { zh: '一甲三名，名字被念出来。', en: 'First class of three; a name is called out.' },
      tagline: { zh: '一甲三名，名字被念出来。', en: 'First class of three; a name is called out.' },
      emotion: { zh: '一甲三名，名字被念出来。', en: 'First class of three; a name is called out.' },
      body: {
        zh: '传胪大典上，一甲三名被依次唱出；你的名字在其中——榜眼，或探花。这是被放大的个体，不是统计样本。',
        en: 'At the proclamation ceremony the first class of three is sung out in order; your name is among them—bangyan or tanhua. This is an amplified individual, not a statistical sample.',
      },
      trigger: { zh: '殿试后 P_final ∈ [一甲线, 状元线−1]；明/清（清为制度剧本）。', en: 'After the palace examination P_final ∈ [yijia line, zhuangyuan line−1]; Ming/Qing (Qing an institutional script).' },
      historyCard: {
        zh: '一甲三名：状元、榜眼、探花。殿试只排名；商辂、黄观、文天祥、张謇、刘春霖都曾站在这个位置，但一甲不是“人生赢家”的保证。本作不设一甲率。',
        en: 'The first class of three: zhuangyuan, bangyan, tanhua. The palace examination ranks only; Shang Lu, Huang Guan, Wen Tianxiang, Zhang Jian and Liu Chunlin all stood here, but first class is no guarantee of a “winner’s life”. No first-class rate is shown.',
      },
      history: {
        text: {
          zh: '一甲三名：状元、榜眼、探花。殿试只排名；商辂、黄观、文天祥、张謇、刘春霖都曾站在这个位置，但一甲不是“人生赢家”的保证。本作不设一甲率。',
          en: 'The first class of three: zhuangyuan, bangyan, tanhua. The palace examination ranks only; Shang Lu, Huang Guan, Wen Tianxiang, Zhang Jian and Liu Chunlin all stood here, but first class is no guarantee of a “winner’s life”. No first-class rate is shown.',
        },
        label: '有据', sources: ['dianshi-rank', 'mingshi-shanglu', 'songshi-wentianxiang', 'zhangjian', 'ntmofa-liu', 'huang-guan'],
        note: { zh: '一甲三名、殿试只排名有据；不设“一甲率”；不把一甲写成人生巅峰。', en: 'The first class of three and ranking-only palace exam are documented; no first-class rate; not written as life’s summit.' },
      },
      share: { zh: '一甲第二名/第三名——这是被放大的个体，不是统计样本。', en: 'First class, second/third place—an amplified individual, not a statistical sample.' },
      ref094: false, refRateKeys: [],
      pRange: { min: 'yijia-40', max: 'zhuangyuan-1' },
      visual: { scene: 'yijia', asset: 'assets/art/v3/endings/yijia.svg', tone: 'warm-gold-vermilion', seal: '甲', light: 'palace' },
      seal: '甲',
      next: { zh: '被放大的个体，也要回到日子里。', en: 'An amplified individual still returns to ordinary days.' },
      server: { ending: 'yijia', bonus: 100, pMin: 'yijia-40', pMax: 'zhuangyuan-1' },
    },
    {
      id: 'zhuangyuan', canonical: true, bonus: 100, order: 11, tone: 'warm-gold',
      name: { zh: '状元', en: 'Zhuangyuan' },
      subtitle: { zh: '你的名字在殿试一甲第一名。', en: 'Your name stands first in the first class.' },
      tagline: { zh: '你的名字在殿试一甲第一名。', en: 'Your name stands first in the first class.' },
      emotion: { zh: '你的名字在殿试一甲第一名；这是被放大的个体，不是统计样本。', en: 'First place in the first class; an amplified individual, not a statistical sample.' },
      body: {
        zh: '金殿传胪，一甲第一名被念出来——你的名字。这是被放大的个体，不是统计样本；状元不是抽中，也不是人生巅峰。',
        en: 'At the golden hall the first name of the first class is called—yours. This is an amplified individual, not a statistical sample; a zhuangyuan is not a lottery win, nor the summit of a life.',
      },
      trigger: { zh: '殿试后 P_final ≥ 状元线；明/清（清为制度剧本）。', en: 'After the palace examination P_final ≥ zhuangyuan line; Ming/Qing (Qing an institutional script).' },
      historyCard: {
        zh: '殿试只排名；一甲一名。文天祥 1256、商辂 1445（旧史称三元，并提黄观 1390/1391）、张謇 1894、刘春霖 1904 末科；1904 年大金榜。本作不设状元率、不把状元写成抽中。',
        en: 'The palace examination ranks only; first place in the first class. Wen Tianxiang 1256, Shang Lu 1445 (later histories call him a “three firsts” man, alongside Huang Guan 1390/1391), Zhang Jian 1894, Liu Chunlin 1904—the last sitting—and the 1904 Great Golden List. No zhuangyuan rate is shown, and a zhuangyuan is never written as a lottery win.',
      },
      history: {
        text: {
          zh: '殿试只排名；一甲一名。文天祥 1256、商辂 1445（旧史称三元，并提黄观 1390/1391）、张謇 1894、刘春霖 1904 末科；1904 年大金榜。本作不设状元率、不把状元写成抽中。',
          en: 'The palace examination ranks only; first place in the first class. Wen Tianxiang 1256, Shang Lu 1445 (later histories call him a “three firsts” man, alongside Huang Guan 1390/1391), Zhang Jian 1894, Liu Chunlin 1904—the last sitting—and the 1904 Great Golden List. No zhuangyuan rate is shown, and a zhuangyuan is never written as a lottery win.',
        },
        label: '有据', sources: ['dianshi-rank', 'songshi-wentianxiang', 'mingshi-shanglu', 'huang-guan', 'zhangjian', 'ntmofa-liu', 'edict1905'],
        note: { zh: '殿试只排名、一甲一名、1904 大金榜与人物有据；不设状元率；不写成人生巅峰。', en: 'Ranking-only palace exam, first place, the 1904 Great Golden List and the figures are documented; no zhuangyuan rate; not written as life’s summit.' },
      },
      share: { zh: '一甲第一名。这是被放大的个体，不是统计样本。', en: 'First place in the first class. An amplified individual, not a statistical sample.' },
      ref094: false, refRateKeys: [],
      pRange: { min: 'zhuangyuan-40', max: 900 },
      visual: { scene: 'zhuangyuan', asset: 'assets/art/v3/endings/zhuangyuan.svg', tone: 'warm-gold-vermilion', seal: '元', light: 'dian' },
      seal: '元',
      next: { zh: '被放大的个体，也要回到日子里。', en: 'An amplified individual still returns to ordinary days.' },
      server: { ending: 'zhuangyuan', bonus: 100, pMin: 'zhuangyuan-40', pMax: 900 },
    },
    {
      id: 'kechang-an', canonical: false, optional: true, release: '1.1', order: 12, tone: 'cold-iron', bonus: 0,
      name: { zh: '科场案 · 除名', en: 'Caught in an Examination Scandal' },
      subtitle: { zh: '名字被从榜上划掉——不是落榜，是除名。', en: 'Your name is struck from the list—not a failure, but expulsion.' },
      tagline: { zh: '名字被从榜上划掉——不是落榜，是除名。', en: 'Struck from the list—not a failure, but expulsion.' },
      emotion: { zh: '名字被从榜上划掉——不是落榜，是除名。', en: 'Struck from the list—not a failure, but expulsion.' },
      body: {
        zh: '名字被朱笔从榜上划掉。不是落榜，是除名；卷子、号舍、九天，都停在案卷里。你走了门路。这不是科举的常态，也不是本作的推荐路径。',
        en: 'Your name is struck from the list in vermilion. Not a failure—an expulsion; the papers, the cell, the nine days, all stop in the case file. You took the back road. It was never the norm, and never a recommended path here.',
      },
      trigger: { zh: '重罪被查：场中/场末磨勘/搜检（关节/草誊/割卷/传递/夹带/枪替/冒籍）；或场中查获传递/换卷（P 0–900）。', en: 'A major offence discovered: mid-session, at the final review or at search (joint letter, copyist’s packet, paper swap, note-passing, crib, substitute, false registration); or passing/swapping caught mid-session (P 0–900).' },
      historyCard: {
        zh: '丁酉科场案（1657）、戊午科场案（1858 案发、1859 柏葰斩）、周福清案（1893）。处罚有枷号、杖责、革职、流放、斩；本作不提供任何作弊方法、不浪漫化、不猎奇行刑。',
        en: 'The Dingyou scandal (1657), the Wuwu scandal (exposed 1858; Bai Jun executed 1859) and the Zhou Fuqing case (1893). Punishments included the cangue, beating, dismissal, exile and execution; this game offers no cheating method, romanticises none of it and dwells on no execution.',
      },
      history: {
        text: {
          zh: '丁酉科场案（1657）、戊午科场案（1858 案发、1859 柏葰斩）、周福清案（1893）。处罚有枷号、杖责、革职、流放、斩；本作不提供任何作弊方法、不浪漫化、不猎奇行刑。',
          en: 'The Dingyou scandal (1657), the Wuwu scandal (exposed 1858; Bai Jun executed 1859) and the Zhou Fuqing case (1893). Punishments included the cangue, beating, dismissal, exile and execution; this game offers no cheating method, romanticises none of it and dwells on no execution.',
        },
        label: '有据', sources: ['njiemuseum-shihua', 'ccdi-wuwu', 'dpm-baiguan', 'chinanews-zuobi', 'chinanews-daikao', 'chinanews-soujian'],
        note: { zh: '案例与处罚概述有据；不写操作细节、不猎奇；1.1 可选结局（1.0 可用 paper-unfinished 变体）。', en: 'Cases and penalties are summarised from sources; no methods, no sensational detail; optional 1.1 ending (1.0 may use the paper-unfinished variant).' },
      },
      share: { zh: '我走了门路。这不是科举的常态，也不是我的出路。', en: 'I took the back road. It was never the norm—and never a way out.' },
      ref094: false, refRateKeys: [],
      pRange: { min: 0, max: 900 },
      visual: { scene: 'ending-ink', asset: 'assets/art/v3/scenes/ending-ink.svg', tone: 'cold-iron-vermilion', seal: '除', light: 'snuffed' },
      seal: '除',
      next: { zh: '本游戏不提供任何现实考试作弊方法；作弊在明清科场与今天都可能导致严重后果。', en: 'This game offers no real-world cheating method; cheating could bring severe consequences in the Ming–Qing examination hall and today alike.' },
      fallback: { ending: 'paper-unfinished', variant: 'kechang-an' },
      notRecommended: true,
      server: { ending: 'kechang-an', bonus: 0, pMin: 0, pMax: 900, note: 'server 1.0 未含该 id：回退 paper-unfinished 变体（P≤800）' },
    },
    {
      id: 'endless', canonical: false, optional: true, mode: true, release: '1.1', order: 13, tone: 'warm-dark', bonus: 50,
      name: { zh: '连考无尽', en: 'Endless Attempts' },
      subtitle: { zh: '再考三年，直到名字上榜，或直到你不想再考。', en: 'Three more years, until your name is on the list—or until you choose to stop.' },
      tagline: { zh: '再考三年，直到名字上榜，或直到你不想再考。', en: 'Three more years, until your name is on the list—or until you choose to stop.' },
      emotion: { zh: '再考三年，直到名字上榜，或直到你不想再考。', en: 'Three more years, until your name is on the list—or until you choose to stop.' },
      body: {
        zh: '你收了考篮，又把它打开：再考三年。榜上还没有你的名字；烛火重燃，号舍还是那间号舍。直到名字上榜，或直到你不想再考。',
        en: 'You pack the basket, then open it again: three more years. Still no name on the list; the candle is relit, the cell is the same cell. Until your name is on the list—or until you choose to stop.',
      },
      trigger: { zh: '完成一次结局后开启“再考三年”：每轮场额 +15%、主考池不重复、文房/卷评/图鉴保留；可随时收手。', en: 'After any ending, begin “three more years”: each round quota +15%, examiner pool without repetition, trinkets/affixes/codex kept; you may stop at any time.' },
      historyCard: {
        zh: '蒲松龄屡试不第、左宗棠三次会试不第、徐渭屡试辄蹶；大多数落榜者没有留下名字。坚持不是必胜，再考也不是逆袭；本模式为 1.1 可选/独立模式榜，不新增 canonical 结局。',
        en: 'Pu Songling failed again and again, Zuo Zongtang failed the metropolitan examination three times, Xu Wei stumbled repeatedly; most who failed left no name. Persistence is not a guarantee, and sitting again is not a comeback story. This mode is optional in 1.1 / a separate mode board and adds no canonical ending.',
      },
      history: {
        text: {
          zh: '蒲松龄屡试不第、左宗棠三次会试不第、徐渭屡试辄蹶；大多数落榜者没有留下名字。坚持不是必胜，再考也不是逆袭；本模式为 1.1 可选/独立模式榜，不新增 canonical 结局。',
          en: 'Pu Songling failed again and again, Zuo Zongtang failed the metropolitan examination three times, Xu Wei stumbled repeatedly; most who failed left no name. Persistence is not a guarantee, and sitting again is not a comeback story. This mode is optional in 1.1 / a separate mode board and adds no canonical ending.',
        },
        label: '有据', sources: ['bjdclib-pusongling', 'qingshigao-zuozongtang', 'yuan-hongdao-xuwei', 'wu2016'],
        note: { zh: '人物经历有据；不把“坚持”写成必胜，不把再考写成“逆袭”；1.1 模式，不提交常规同年榜。', en: 'The figures’ experiences are documented; persistence is not a promise and sitting again is not a “comeback”; a 1.1 mode that does not submit to the regular same-year board.' },
      },
      share: { zh: '我又考了三年。榜上还没有我的名字。', en: 'Three more years. Still no name on the list.' },
      ref094: false, refRateKeys: [],
      pRange: { min: 0, max: 900 },
      visual: { scene: 'ending-ink', asset: 'assets/art/v3/scenes/ending-ink.svg', tone: 'warm-dark-loop', seal: '再', light: 'relit' },
      seal: '再',
      next: { zh: '再考三年，或就此收手——都由你。', en: 'Three more years, or stop here—the choice is yours.' },
      mode: 'endless', bonusOverride: true,
      server: { ending: 'endless', bonus: 50, pMin: 0, pMax: 900, note: '1.1 可选；1.0 作模式 A：沿用最高结局、不提交常规榜' },
    },
  ];

  D.endingBonus = {
    'tongshi-fail': 10, 'kekao-fail': 20, 'collapse-body': 15, 'collapse-mind': 15,
    'paper-unfinished': 25, 'xiangshi-fail': 40, 'juren-silence': 65, 'huishi-fail': 65,
    'jinshi': 85, 'yijia': 100, 'zhuangyuan': 100,
    'kechang-an': 0, 'endless': 50,
  };
  D.canonicalEndingIds = ['tongshi-fail', 'kekao-fail', 'collapse-body', 'collapse-mind', 'paper-unfinished', 'xiangshi-fail', 'juren-silence', 'huishi-fail', 'jinshi', 'yijia', 'zhuangyuan'];
  D.endingOrder = D.canonicalEndingIds.concat(['kechang-an', 'endless']);
  D.endingTones = {
    'tongshi-fail': 'cold', 'kekao-fail': 'cold', 'collapse-body': 'cold', 'collapse-mind': 'cold',
    'paper-unfinished': 'cold', 'xiangshi-fail': 'amber-grey', 'juren-silence': 'warm-gold',
    'huishi-fail': 'cold-warm', 'jinshi': 'warm-gold', 'yijia': 'warm-gold', 'zhuangyuan': 'warm-gold',
    'kechang-an': 'cold-iron', 'endless': 'warm-dark',
  };
  D.endingRef094 = { 'xiangshi-fail': true, 'juren-silence': true, 'huishi-fail': true };
  D.endingServerCompat = {
    canonicalIds: D.canonicalEndingIds,
    bonus: D.endingBonus,
    ranges: {
      'tongshi-fail': [0, 0], 'kekao-fail': [0, 50], 'collapse-body': [0, 800], 'collapse-mind': [0, 800],
      'paper-unfinished': [0, 800], 'xiangshi-fail': [0, 'juren-1'], 'juren-silence': ['juren', 900],
      'huishi-fail': ['juren', 'huishi-1'], 'jinshi': ['huishi-20', 'yijia-1'], 'yijia': ['yijia-40', 'zhuangyuan-1'],
      'zhuangyuan': ['zhuangyuan-40', 900],
    },
    extras: { 'kechang-an': { bonus: 0, range: [0, 900], fallback: 'paper-unfinished' }, 'endless': { bonus: 50, range: [0, 900], mode: true } },
    note: {
      zh: '11 个 canonical ending id / endingBonus / P 区间与 server 现有校验完全一致；kechang-an/endless 为 1.1 可选（1.0：kechang-an 回退 paper-unfinished 变体；endless 作模式不提交常规榜）。',
      en: 'The 11 canonical ending ids, endingBonus and P ranges match the existing server validation exactly; kechang-an/endless are optional 1.1 additions (1.0: kechang-an falls back to the paper-unfinished variant; endless is a mode that does not submit to the regular board).',
    },
  };

  /* --------------------------------------------------------------------------
   * shop & services (7) — prices/slots for between-session decisions
   * ------------------------------------------------------------------------ */
  D.shop = {
    refreshCost: 4,
    trinketSlots: 4,
    trinketSlotsWithWanjuLou: 6,
    consumableSlots: 2,
    sellRate: 0.5,
    sellMin: 1,
    sellMaxPerSession: 2,
    sellSignatureSilver: 6,
    burnSilver: 5,
    burnMind: -2,
    prices: {
      consumables: { youbu: 5, gengxiang: 6, jiangtang: 6, 'dingshen-wan': 7, nongmo: 8, 'hujuan-la': 8, 'anshen-xiang': 9, 'pingdian-canye': 9, 'xubi-tie': 10 },
      oldEssay: 10,
      info: 3,
      oldReview: 8,
      care: 6,
      oilPack: 4,
      candleBundle: 3,
      burnSilver: 5,
      sellSignature: 6,
    },
    services: [
      {
        id: 'wenfang-stall', order: 1, icon: 'assets/art/v3/symbols/shop-wenfang.svg',
        name: { zh: '文房摊', en: 'Trinket Stall' },
        summary: { zh: '4 格文房（万卷楼 6 格且必出 1 史诗）；刷新 4 银两；不卖传说与禁物。', en: '4 trinkets (6 with the Hall of Ten Thousand Scrolls, guaranteeing 1 epic); refresh 4 silver; never sells legends or forbidden items.' },
        rules: [
          { zh: '价格带：普通 8–12 / 精良 16–22 / 稀有 28–36 / 史诗 48–60 / 传说 75–90；刷新 4 银两（旧书箱 −2、银票 −1、万卷楼 −25% 售价；最低 0）。', en: 'Price bands: common 8–12 / fine 16–22 / rare 28–36 / epic 48–60 / legend 75–90; refresh 4 silver (old book chest −2, silver draft −1, Hall −25% prices; min 0).' },
          { zh: '不卖传说与禁物；每场达标三选一（S1 普/精、S2 精/稀、S3 稀/史）与商店分开。', en: 'Legends and forbidden items are never stocked; the per-session reward pick (S1 common/fine, S2 fine/rare, S3 rare/epic) is separate from the stall.' },
        ],
        when: { zh: '每场场间', en: 'Between sessions' },
        history: { label: '合理推演', sourceIds: ['wenhui-kaoju'], note: { zh: '文房摊/书肆为通识；价格/刷新/栏位为游戏化。', en: 'Stationery stalls and bookshops are common knowledge; prices, refresh and slots are game conventions.' } },
      },
      {
        id: 'cell-grocery', order: 2, icon: 'assets/art/v3/symbols/shop-grocery.svg',
        name: { zh: '号舍杂货', en: 'Cell Sundries' },
        summary: { zh: '2 格消耗品：油布 5、更香 6、姜汤 6、浓墨 8、护卷蜡 8、安神香 9、续笔帖 10。', en: '2 consumables: oiled cloth 5, watch incense 6, ginger broth 6, thick ink 8, sealing wax 8, soothing incense 9, extra-stroke slip 10.' },
        rules: [
          { zh: '每场刷新；消耗品不占文房栏位，上限 3；不卖定神丸/评点残页（药铺/书肆）与禁物。', en: 'Restocked each session; consumables do not take trinket slots, cap 3; does not sell calming pills or commentary leaves (pharmacy/bookshop) or forbidden items.' },
        ],
        items: ['youbu', 'gengxiang', 'jiangtang', 'nongmo', 'hujuan-la', 'anshen-xiang', 'xubi-tie'],
        when: { zh: '每场场间', en: 'Between sessions' },
        history: { label: '有据', sourceIds: ['wenhui-kaoju', 'sinica-cell'], note: { zh: '自备灯烛/干粮/油布/药有据；价格与库存为游戏化。', en: 'Self-supplied candles, rations, oiled cloth and medicine are documented; prices and stock are game conventions.' } },
      },
      {
        id: 'pharmacy', order: 3, icon: 'assets/art/v3/symbols/shop-pharmacy.svg',
        name: { zh: '药铺', en: 'Pharmacy' },
        summary: { zh: '调养 6 银两：体力 +12、心神 +6（每场 1 次）；定神丸 7；姜汤 6。', en: 'Recuperation 6 silver: body +12, mind +6 (once per session); calming pill 7; ginger broth 6.' },
        rules: [
          { zh: '调养每场 1 次；不卖丹砂丸（只在事件/暗格出现）；不编药方。', en: 'Recuperation once per session; never sells cinnabar pills (events/dark shelf only); no prescriptions are invented.' },
        ],
        items: [{ id: 'care', cost: 6, effects: [{ trigger: 'onUse', op: 'bodyAdd', value: 12 }, { trigger: 'onUse', op: 'mindAdd', value: 6 }], limit: { perSession: 1 } }, { id: 'dingshen-wan', cost: 7 }, { id: 'jiangtang', cost: 6 }],
        when: { zh: '每场场间', en: 'Between sessions' },
        history: { label: '合理推演', sourceIds: ['njiemuseum-shihua', 'lin-zexu-rinwu'], note: { zh: '号舍求医/药为合理推演；不编药方；数值游戏化。', en: 'Seeking medicine in the cells is a reasoned reconstruction; no prescriptions invented; values are game conventions.' } },
      },
      {
        id: 'lamp-shop', order: 4, icon: 'assets/art/v3/symbols/shop-lamp.svg',
        name: { zh: '灯烛铺', en: 'Candle Shop' },
        summary: { zh: '灯油包 4：下一场起手灯温 +15；蜡烛束 3：本场添烛体力 −1（3 次）。', en: 'Oil pack 4: +15 lamp at next session’s start; candle bundle 3: reheat costs 1 less body (3 uses).' },
        rules: [
          { zh: '灯油包：下一场第一笔前灯温 +15（上限 100）；蜡烛束：下一场添烛体力 −1，最多 3 次；均于开考前购买。', en: 'Oil pack: +15 lamp before the next session’s first stroke (cap 100); candle bundle: next session’s reheat costs 1 less body, up to 3 uses; both bought before the session opens.' },
        ],
        items: [{ id: 'oil-pack', cost: 4, effects: [{ trigger: 'onSessionStart', op: 'lampAdd', value: 15 }] }, { id: 'candle-bundle', cost: 3, effects: [{ trigger: 'onReheat', op: 'reheatMod', bodyDelta: 1, limit: { perSession: 3 } }] }],
        when: { zh: '每场场间（开考前）', en: 'Between sessions (before the next opens)' },
        history: { label: '有据', sourceIds: ['wenhui-kaoju', 'sinica-cell'], note: { zh: '自备灯烛、烛台蜡剪有据；灯油包为游戏化。', en: 'Self-supplied candles and wick-trimmers are documented; the oil pack is a game convention.' } },
      },
      {
        id: 'bookshop', order: 5, icon: 'assets/art/v3/symbols/shop-bookshop.svg',
        name: { zh: '书肆', en: 'Bookshop' },
        summary: { zh: '评点残页 9；旧程文 10（双刃）；场前情报 3；旧评本 8。', en: 'Commentary leaf 9; old model essays 10 (double-edged); pre-session intelligence 3; old review copy 8.' },
        rules: [
          { zh: '场前情报：下一场主考/环境完整规则 + 反制提示（不卖题/不泄题）；旧程文为双刃，可能触发蹈袭/陈腐；旧评本：随机正面卷评贴下一卷。', en: 'Intelligence: full rules and counter hints for the next session’s examiner/environment (never real questions); old model essays are double-edged and may trigger imitation/staleness; old review copy: a random positive affix for the next paper.' },
        ],
        items: [{ id: 'pingdian-canye', cost: 9 }, { id: 'jiu-chengwen', cost: 10 }, { id: 'info', cost: 3, effects: [{ trigger: 'onBuy', op: 'examinerInfo', value: 'nextSessionFull' }] }, { id: 'old-review', cost: 8, effects: [{ trigger: 'onBuy', op: 'nextPaperPositiveReview', count: 1 }] }],
        when: { zh: '每场场间', en: 'Between sessions' },
        history: { label: '有据', sourceIds: ['rizhilu', 'njiemuseum-shihua'], note: { zh: '坊刻时文/评点与顾炎武批评拟题有据；旧程文双刃、旧评本为游戏化；情报不卖题。', en: 'Commercial model essays and commentaries, and Gu Yanwu’s critique of set-topic prediction, are documented; the double-edged old essays and old review copy are game conventions; intelligence never sells questions.' } },
      },
      {
        id: 'pawnshop', order: 6, icon: 'assets/art/v3/symbols/shop-pawnshop.svg',
        name: { zh: '当铺', en: 'Pawnshop' },
        summary: { zh: '卖文房按 50%（向下取整，最少 1 银两；每场最多 2 件）；卖 1 张压卷换 6 银两。', en: 'Sell trinkets at 50% (rounded down, min 1 silver; max 2 per session); sell 1 signature paper for 6 silver.' },
        rules: [
          { zh: '卖传家宝会失去其效果并记入图鉴（不可回购，谨慎）；当铺不卖禁物；卖压卷与焚稿换宝二选一。', en: 'Selling an heirloom loses its effect and records it in the codex (no buy-back; be careful); no forbidden items; selling a signature paper excludes burn-for-treasure for that paper.' },
        ],
        when: { zh: '每场场间', en: 'Between sessions' },
        history: { label: '合理推演', sourceIds: ['zhujuan', 'njiemuseum-shihua'], note: { zh: '当铺/典当（母亲银簪、盘费）为合理推演；数值游戏化。', en: 'Pawning (the mother’s hairpin, travel money) is a reasoned reconstruction; values are game conventions.' } },
      },
      {
        id: 'burn-brazier', order: 7, icon: 'assets/art/v3/symbols/shop-burn.svg',
        name: { zh: '焚稿台', en: 'Draft-Burning Brazier' },
        summary: { zh: '弃 1 张压卷 → 随机普通/精良文房 或 +5 银两；每场 1 次；焚稿时心神 −2。', en: 'Burn 1 signature paper → a random common/fine trinket or +5 silver; once per session; −2 mind.' },
        rules: [
          { zh: '每场 1 次；焚稿炉（E）：换 1 件随机稀有文房 + 额外 +8 银两；失去压卷会降低会试加成 c；不能与当铺卖压卷同时结算同一张。', en: 'Once per session; with the Draft-Burning Brazier (E): a random rare trinket + 8 extra silver; losing a signature paper lowers the metropolitan bonus c; the same paper cannot also be sold at the pawnshop.' },
        ],
        when: { zh: '每场场间（结算后、下一场前）', en: 'Between sessions (after settlement, before the next)' },
        history: { label: '有据', sourceIds: ['bjdclib-pusongling', 'njiemuseum-shihua'], note: { zh: '蒲松龄“七似”写落第焚稿、落第烧草稿有据；换宝机制为游戏化。', en: 'Pu Songling’s “seven likenesses” describes burning drafts after failure; the treasure-swap mechanic is a game convention.' } },
      },
    ],
  };

  /* --------------------------------------------------------------------------
   * starter — opening pack & three-choice rules
   * ------------------------------------------------------------------------ */
  D.starter = {
    pool: 'common',
    pickCount: 3,
    poolIds: ['songyan-mo', 'tong-zhenzhi', 'youzhi', 'haoshe-deng', 'beiyong-zhu', 'jiu-bi', 'can-mo', 'ganliang-dai', 'sujian', 'linhao-yao', 'zhusha-yin'],
    guaranteeTags: ['护卷', '灯温'],
    guaranteeRelics: ['youzhi', 'beiyong-zhu', 'haoshe-deng', 'jiu-bi', 'sujian'],
    noForbidden: true,
    noHeirloomInChoice: true,
    rerollFree: 1,
    rerollUnlockAt: 25,
    rerollUnlockExtra: 1,
    slots: 6,
    consumableSlots: 3,
    consumableCap: 3,
    byProfile: {
      'ming-wanli': { fixedRelic: 'songyan-mo' },
      'qing-qianlong-shandong': { fixedRelic: 'tong-shoulu' },
      'qing-qianlong-jiangnan': { fixedRelic: 'beiyong-zhu' },
      'qing-daoguang-zhejiang': { fixedRelic: 'youzhi' },
    },
    byFamily: {
      commoner: { heirloom: 'muqin-jiashu', consumables: [] },
      gentry: { heirloom: 'shichuan-piyu', consumables: [{ id: 'dingshen-wan', count: 1 }] },
      official: { heirloom: 'jiachuan-duanyan', consumables: [{ id: 'anshen-xiang', count: 1 }] },
    },
    firstRun: {
      firstStrokeGuaranteed: 'success',
      wensiTrial: { enabled: true, strokes: 1, skippable: true },
      note: { zh: '首局教学：第 1 卷第 1 笔必为佳笔（不破/不败）；首次文思窗口可只 1 笔试笔（可跳过）。可在设置关闭。', en: 'First-run tutorial: the first stroke of paper 1 is always a success (no break or slip); the first surge window may be a 1-stroke trial (skippable). Can be turned off in settings.' },
    },
    order: [
      { zh: '抽身份（剧本 + 家世）', en: 'Draw identity (scenario + family)' },
      { zh: '领开局包：三选一普通 + 剧本固定 + 家世传家宝', en: 'Take the opening pack: common three-choice + scenario fixed relic + family heirloom' },
      { zh: '公开本场主考（1 行）+ 环境（1 行）', en: 'Announce this session’s examiner (one line) + environment (one line)' },
      { zh: '入场（明：科考资格卷；清：前情 1 句）', en: 'Entry (Ming: qualifying paper; Qing: one line of backstory)' },
      { zh: '场 1 第 1 卷', en: 'Session 1, paper 1' },
    ],
    history: { label: '游戏化', sourceIds: ['wenhui-kaoju', 'sinica-cell', 'njiemuseum-shihua'], note: { zh: '开局三选一为 roguelite 约定；行囊自备（干粮、油布、灯烛、纸笔、小炉、药材）有据；不把“选文房”写成史实。', en: 'The opening three-choice is a roguelite convention; self-supplied provisions (rations, oiled cloth, candles, paper, brushes, stove, medicine) are documented; “choosing trinkets” is not presented as history.' } },
  };

  /* --------------------------------------------------------------------------
   * nightChoices — 4 nightly rest options (after each day’s paper)
   * sleep: body +10 / mind +8 (balance)
   * read:  body +6 / mind +4 / wensi +2 (balance “夜读”)
   * review: 批卷 — body +4 / mind +2 + 1 positive affix for next paper (approx)
   * burn:  body −8 / mind −6 / wensi +4 (balance “通宵”)
   * ------------------------------------------------------------------------ */
  D.nightChoices = [
    {
      id: 'sleep', order: 1, icon: 'assets/art/v3/symbols/night-sleep.svg',
      name: { zh: '安睡', en: 'Sleep' },
      summary: { zh: '吹灯早睡，把体力与心神养回来。', en: 'Blow out the candle and sleep: restore body and mind.' },
      preview: { zh: '体力 +10 · 心神 +8', en: 'Body +10 · Mind +8' },
      effects: [{ trigger: 'onNight', op: 'bodyAdd', value: 10 }, { trigger: 'onNight', op: 'mindAdd', value: 8 }],
      risk: null,
      history: { label: '游戏化', sourceIds: [], note: { zh: '夜歇数值为游戏化；号舍夜间作息与更鼓有据。', en: 'Night-rest values are game conventions; night watches and watch-drums are documented.' } },
    },
    {
      id: 'read', order: 2, icon: 'assets/art/v3/symbols/night-read.svg',
      name: { zh: '研墨夜读', en: 'Grind Ink and Read' },
      summary: { zh: '灯下研墨默诵，文思渐起；睡得少一些。', en: 'Grind ink and recite by lamplight: wensi rises, sleep is shorter.' },
      preview: { zh: '体力 +6 · 心神 +4 · 文思 +2', en: 'Body +6 · Mind +4 · Wensi +2' },
      effects: [{ trigger: 'onNight', op: 'bodyAdd', value: 6 }, { trigger: 'onNight', op: 'mindAdd', value: 4 }, { trigger: 'onNight', op: 'wensiAdd', value: 2 }],
      risk: null,
      history: { label: '游戏化', sourceIds: ['njiemuseum-shihua', 'bjdclib-pusongling'], note: { zh: '夜读/更鼓有据；数值为游戏化。', en: 'Night reading and watch-drums are documented; values are game conventions.' } },
    },
    {
      id: 'review', order: 3, icon: 'assets/art/v3/symbols/night-review.svg',
      name: { zh: '批卷', en: 'Mark Your Drafts' },
      summary: { zh: '把自己的旧稿摊开重读，下一卷更容易被读出好处。', en: 'Spread out your old drafts and reread them; the next paper is likelier to be read kindly.' },
      preview: { zh: '体力 +4 · 心神 +5 · 下一卷额外 1 枚正面卷评', en: 'Body +4 · Mind +5 · +1 positive affix on the next paper' },
      effects: [
        { trigger: 'onNight', op: 'bodyAdd', value: 4 },
        { trigger: 'onNight', op: 'mindAdd', value: 5 },
        { trigger: 'onNight', op: 'nextPaperPositiveReview', count: 1, approx: true, note: '批卷的“卷评/卷式”效果以“下一卷 +1 正面卷评”近似；engine 若未实装则记 approx' },
      ],
      risk: null,
      approx: true,
      history: { label: '游戏化', sourceIds: ['njiemuseum-shihua', 'rizhilu'], note: { zh: '批卷/评点为游戏化；坊刻评点文化有据。', en: 'Marking drafts is a game convention; commercial commentary culture is documented.' } },
    },
    {
      id: 'burn', order: 4, icon: 'assets/art/v3/symbols/night-burn.svg',
      name: { zh: '通宵', en: 'Burn the Midnight Oil' },
      summary: { zh: '一夜不睡，文思猛涨；身体与心神都要付账。', en: 'No sleep tonight: wensi surges, but body and mind pay for it.' },
      preview: { zh: '体力 −8 · 心神 −6 · 文思 +4', en: 'Body −8 · Mind −6 · Wensi +4' },
      effects: [{ trigger: 'onNight', op: 'bodyAdd', value: -8 }, { trigger: 'onNight', op: 'mindAdd', value: -6 }, { trigger: 'onNight', op: 'wensiAdd', value: 4 }],
      risk: { zh: '体力/心神见底会病倒或心神耗尽；不推荐新手。', en: 'If body or mind bottoms out you collapse; not recommended for newcomers.' },
      history: { label: '游戏化', sourceIds: ['njiemuseum-shihua', 'lin-zexu-rinwu'], note: { zh: '熬夜赶稿的代价为合理推演；数值为游戏化；不美化“带病坚持”。', en: 'The cost of all-night writing is a reasoned reconstruction; values are game conventions; self-harm is not glamourised.' } },
    },
  ];

  /* --------------------------------------------------------------------------
   * codex & achievements (directions only; 12 achievements, no cheating rewards)
   * ------------------------------------------------------------------------ */
  D.codex = [
    { id: 'relics', name: { zh: '文房图鉴', en: 'Trinket Codex' }, summary: { zh: '72 件：已见/已用/已解锁；禁物单独红色分组，标“高风险陷阱/不推荐”；不给作弊成就。', en: '72 items: seen/used/unlocked; forbidden items get a separate red group marked “high-risk trap / not recommended”; no cheating achievements.' }, unlocks: { 10: '开局重抽 +1', 25: '开局重抽 +1', 50: '解锁传说「万卷楼」', 72: '图鉴边框/分享卡样式' } },
    { id: 'reviews', name: { zh: '卷评图鉴', en: 'Affix Codex' }, summary: { zh: '30 词条：已见/触发次数/最佳搭配；顶部声明“游戏化评级，非历史评语”；不提供数值加成。', en: '30 affixes: seen/trigger counts/best pairings; header states “game grading, not historical verdicts”; no stat bonuses.' }, unlocks: { 16: '成就：集齐正面 16 词条' } },
    { id: 'endings', name: { zh: '结局图鉴', en: 'Ending Codex' }, summary: { zh: '13 个（11 canonical + 2 可选）：情绪句、史料卡、分享卡、历史参照口径（仅指定结局）；科场案不作荣誉。', en: '13 endings (11 canonical + 2 optional): emotion line, history card, share card, historical-reference wording (designated endings only); scandal is not an honour.' }, unlocks: { any: '解锁「连考无尽」', 8: '开局重抽 +1', 11: '明/清剧本全开' } },
    { id: 'examiners', name: { zh: '主考 / 场次图鉴', en: 'Examiner Codex' }, summary: { zh: '15 个（10 主池 + 3 专属 + 2 备选）：遇见次数/反制 build/历史标注；集齐 10 个解锁成就“读场的人”。', en: '15 (10 main pool + 3 scenario + 2 alternates): encounters/counters/history labels; 10 unlocks the “reader of rooms” achievement.' }, unlocks: { 10: '成就：读场的人' } },
    { id: 'people', name: { zh: '人物 / 史料卡', en: 'People & History Cards' }, summary: { zh: '10 人 + 5 榜外 + 号舍生活卡（干粮/小炉/月饼/缺水/臭号/出恭牌/油纸/更漏/油灯/家书/银簪）+ 女性“某氏”/反事实卡；真实人物不虚构对话，反事实卡标“非史实”。', en: '10 figures + 5 beyond-the-list cards + cell-life cards (rations, stove, mooncakes, water, bad cell, leave-pass, oiled cloth, water clock, lamp, family letter, hairpin) + “a certain lady” and counterfactual cards; no invented dialogue; counterfactual cards marked non-historical.' }, unlocks: {} },
    { id: 'achievements', name: { zh: '成就 / 挑战', en: 'Achievements / Challenges' }, summary: { zh: '12–16 个；奖励图鉴边框/分享卡样式/重抽 +1/传说解锁；不影响 P 线；不奖励作弊；不把落榜/病倒当笑点。', en: '12–16; rewards are codex frames, share-card styles, +1 reroll, legend unlocks; no effect on pass lines; no cheating rewards; failure and collapse are never punchlines.' }, unlocks: {} },
  ];

  D.achievements = [
    { id: 'clean-juren', name: { zh: '不借禁物中举', en: 'A Clean Pass' }, desc: { zh: '全程未使用禁物并中举。', en: 'Pass without ever using a forbidden item.' }, reward: { zh: '图鉴边框', en: 'Codex frame' } },
    { id: 'all-gongbi', name: { zh: '全工笔过三场', en: 'Steady Throughout' }, desc: { zh: '九卷全部工笔完成三场。', en: 'Finish three sessions with all nine papers in steady hand.' }, reward: { zh: '分享卡样式', en: 'Share-card style' } },
    { id: 'all-xingbi', name: { zh: '全行笔过三场', en: 'Swift Throughout' }, desc: { zh: '九卷全部行笔完成三场。', en: 'Finish three sessions with all nine papers in swift hand.' }, reward: { zh: '分享卡样式', en: 'Share-card style' } },
    { id: 'three-perfect', name: { zh: '单次文思 3 连神来', en: 'Three Perfects in a Window' }, desc: { zh: '同一文思窗口内 3 笔均判定为神来。', en: 'Three perfect writing-bar results in one surge window.' }, reward: { zh: '朱批母题', en: 'Vermilion flourish' } },
    { id: 'no-break', name: { zh: '0 破卷通关', en: 'Not One Break' }, desc: { zh: '整局未出现破卷并完成三场。', en: 'Complete three sessions with no break.' }, reward: { zh: '图鉴边框', en: 'Codex frame' } },
    { id: 'bare-hands', name: { zh: '赤手空拳', en: 'Bare Hands' }, desc: { zh: '不装备任何文房（仅家世传家宝）过三场。', en: 'Clear three sessions with no trinkets beyond the heirloom.' }, reward: { zh: '分享卡样式', en: 'Share-card style' } },
    { id: 'hansu-juren', name: { zh: '寒素中举', en: 'The Frugal Juren' }, desc: { zh: '平民家世中举。', en: 'Pass as a commoner.' }, reward: { zh: '开局重抽 +1', en: '+1 starter reroll' } },
    { id: 'no-reheat', name: { zh: '不添烛通关', en: 'Unlit' }, desc: { zh: '整局不添烛完成三场。', en: 'Complete three sessions without reheating.' }, reward: { zh: '图鉴边框', en: 'Codex frame' } },
    { id: 'value-4000', name: { zh: '单卷卷值 ≥4,000', en: 'Four Thousand' }, desc: { zh: '任意一卷收笔卷值达到 4,000。', en: 'Reach a paper value of 4,000.' }, reward: { zh: '朱批母题', en: 'Vermilion flourish' } },
    { id: 'all-reviews', name: { zh: '收齐 30 卷评', en: 'Thirty Readings' }, desc: { zh: '图鉴中收齐 30 枚卷评。', en: 'Collect all 30 affixes in the codex.' }, reward: { zh: '图鉴边框', en: 'Codex frame' } },
    { id: 'all-relics', name: { zh: '集齐 72 文房', en: 'Full Cabinet' }, desc: { zh: '图鉴中收齐 72 件。', en: 'Collect all 72 items.' }, reward: { zh: '分享卡样式', en: 'Share-card style' } },
    { id: 'zero-silver', name: { zh: '零银两开局中举', en: 'Nothing in the Purse' }, desc: { zh: '入场时银两为 0 仍中举。', en: 'Pass after entering with zero silver.' }, reward: { zh: '图鉴边框', en: 'Codex frame' } },
    { id: 'all-great-session', name: { zh: '单场 3 卷全神', en: 'A Session of Greats' }, desc: { zh: '同一场 3 卷均含神来之笔。', en: 'All three papers in one session contain a great.' }, reward: { zh: '朱批母题', en: 'Vermilion flourish' } },
    { id: 'scandal-codex', name: { zh: '科场案（图鉴条目，不作荣誉）', en: 'Scandal (codex entry, not an honour)' }, desc: { zh: '见过科场案结局；只作图鉴记录，不作为荣誉或奖励。', en: 'Witness the scandal ending; a codex record only—never an honour or reward.' }, reward: null, notHonour: true },
  ];

  /* --------------------------------------------------------------------------
   * lookups
   * ------------------------------------------------------------------------ */
  D.profileById = D.helpers.indexBy(D.profiles);
  D.familyById = D.helpers.indexBy(D.families);
  D.examinerById = D.helpers.indexBy(D.examiners);
  D.endingsById = D.helpers.indexBy(D.endings);
  D.patternById = D.helpers.indexBy(D.patterns);
  D.endingById = D.endingsById;
  D.shopById = D.helpers.indexBy(D.shop.services);
});
