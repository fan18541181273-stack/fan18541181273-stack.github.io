/* ============================================================================
 * 《科举模拟 / KEJU SIMULATOR》V3「灯下铸卷」— 数值配置（tuned 默认）
 * ----------------------------------------------------------------------------
 * 单一数值真源：engine、测试、平衡脚本都从这里读。
 * 口径：design/v3-balance-model.md §0.2 `--preset tuned`（P1 实现默认）
 *       + design/v3-content-tables.md 内容真源（名称/效果结构/价格）
 *       + design/12-v3-implementation-plan.md §2.2。
 * 数值与平衡/内容表冲突时：数值以 tuned + 本文件为准；内容文字以内容表为准。
 *
 * 加载：classic script <script src="data/config.js"> → window.KJ3Config；
 *       Node: require('./config.js')（同时挂 globalThis.KJ3Config）。
 * 无 DOM、无外部依赖、纯数据（引擎与测试共用）。
 * ========================================================================== */
(function (root) {
  'use strict';

  var C = {
    version: '3.0.0',
    runVersion: 3,
    /** 0.94% 等历史参照只作展示；绝不进入任何公式（红线）。 */
    ref094HistoricalOnly: true,

    /* ------------------------------------------------------------------ *
     * 1. 签袋 / 卷阶 / 姿态
     * ------------------------------------------------------------------ */
    baseValue: 160,
    /** 常规 30 签：破 2 / 败 4 / 平 7 / 佳 12 / 神 5（tuned） */
    bagBase: { break: 2, damage: 4, hold: 7, success: 12, great: 5 },
    /** 卷阶：每 +4 阶 破 +1、佳 −1；步数上限 8；卷阶上限 30（+30 → 破9/败4/平7/佳5/神5） */
    levelScaling: { every: 4, maxStep: 8, minGreat: 2, cap: 30 },
    /** 工笔：破 1 / 败 3 / 平 10 / 佳 11 / 神 5；灯温 −4、体力 −1、心神 −1 */
    posture: {
      gong: {
        label: { zh: '工笔', en: 'Steady hand' },
        bag: { break: -1, damage: -1, hold: 3, success: -1, great: 0 },
        heat: 4, body: 1, mind: 1,
      },
      xing: {
        label: { zh: '行笔', en: 'Reckless hand' },
        bag: { break: 0, damage: 1, hold: -4, success: 1, great: 2 },
        heat: 7, body: 2, mind: 1,
      },
    },
    bagKeys: ['break', 'damage', 'hold', 'success', 'great'],

    /* ------------------------------------------------------------------ *
     * 2. 灯温（0–100，初 100，跨卷跨场持续）
     * ------------------------------------------------------------------ */
    heat: {
      start: 100,
      hot: 80,      // ≥80 火候足：神 +1 / 平 −1
      dark: 30,     // <30 灯暗：破 +1 / 佳 −1
      dying: 15,    // <15 灯将灭：破 +2 / 佳 −2
      add: 30,      // 添烛 +30（tuned）
      stickAdd: 8,  // 挑灯芯（简化：每卷 1 次 +8；见 coverage）
      candleSilver: 1,
      candleBody: 2,
      stickBody: 1,
      /** 卷面受损/灯温阈值（暖砚可 −10） */
      thresholdShift: 0,
      mods: {
        hot: { great: 1, hold: -1 },
        dark: { break: 1, success: -1 },
        dying: { break: 2, success: -2 },
      },
    },

    /* ------------------------------------------------------------------ *
     * 3. 文思 / 文思泉涌 / 反应条
     * ------------------------------------------------------------------ */
    wensi: {
      threshold: 10,          // 0–10；满 10 → 下一笔进窗口
      windowStrokes: 3,       // 3 助笔（不占 8 笔额度）
      maxWindowsPerScroll: 1, // 每卷 ≤1 窗
      bag: { break: 0, damage: 4, hold: 8, success: 12, great: 6 },
      gains: { success: 1, great: 2, hold: 1, damage: 0, break: 0 },
      factor: 0.25,
      cap: 1.75,
      floor: 0.6,
      perfectUpgrade: true,
      perfectUpgradeLimit: 1, // 神来（完美）升签：每窗限 1 次
      perfectChainValueMult: 0.10, // 3 笔全神来 → 文思贯通 ×1.10
      perfectChainMultCap: 0.20,
      perfectRefund: 2,
      comboAfter: 2,          // 连续 2 笔命中（≥得中）后，下一笔命中 r +0.25
      comboBonus: 0.25,
      comboCap: 3.0,
      windowHeatCost: 2,      // 文思助笔灯温 −2（tuned / 计划 §2.2；test-v3-engine 锁定，勿单独改）
      windowBodyCost: 1,      // 文思助笔只耗 1 体力（test-v3-engine 锁定，勿单独改）
      windowMindCost: 0,
      wensiThresholdMin: 6,
      capPerRelic: 0.2,
    },
    reaction: {
      baseMs: 1500,
      sessionMs: [1500, 1300, 1150], // S1/S2/S3 单程 T
      lv8Ms: -100, lv16Ms: -100, minMs: 850,
      dianshiMs: 1000,
      assistR: 1.375, // 辅助：每笔得中 1.5 → 单窗 3 笔 R_ws=1+0.25*3*0.5=1.375
      assistBand: 'good',
      assistDianshiD: 5,
      bands: [
        { id: 'perfect', alias: ['perfect'], max: 0.012, r: 2.5, label: { zh: '神来', en: 'Perfect' } },
        { id: 'great', alias: ['great'], max: 0.028, r: 2.0, label: { zh: '妙笔', en: 'Great' } },
        { id: 'good', alias: ['good'], max: 0.050, r: 1.5, label: { zh: '得中', en: 'Good' } },
        { id: 'edge', alias: ['edge', 'fair'], max: 0.125, r: 1.0, label: { zh: '偏锋', en: 'Edge' } },
        { id: 'miss', alias: ['miss'], max: 1.0, r: 0.6, label: { zh: '失手', en: 'Miss' } },
      ],
      rByBand: { perfect: 2.5, great: 2.0, good: 1.5, edge: 1.0, fair: 1.0, miss: 0.6 },
      sigmaMs: { casual: 143.0, standard: 72.4, expert: 52.1 },
    },
    /** 殿试（tuned；T1 实装微调 2026-12-20）：稳 3；搏 神来10/妙笔8/得中6/偏锋3/失手0；辅助 5 */
    dianshi: {
      steadyD: 3,
      gamble: { perfect: 10, great: 8, good: 6, edge: 3, fair: 2, miss: 0 },
      assistD: 5,
    },

    /* ------------------------------------------------------------------ *
     * 4. 场额 / 银两 / 经济
     * ------------------------------------------------------------------ */
    quotaBase: [1800, 2400, 3000],
    silver: {
      passReward: [8, 10, 12],
      excessBonus: 3,
      excessThreshold: 1.25, // 交卷 ≥ 场额 × 1.25 记超额
      refreshCost: 4,
      burnSilver: 5,
      burnFurnaceSilver: 8,
      sellRatio: 0.5,
      sellMin: 1,
      sellMaxPerSession: 2,
      reserveSellSilver: 6,
      clinicCost: 6,
      clinicBody: 12,
      clinicMind: 6,
      lampOilCost: 4, lampOilHeat: 15,
      candleBundleCost: 3, candleBundleBodySave: 1, candleBundleUses: 3,
      intelCost: 3,
      oldReviewCost: 8,
      oldEssayCost: 10,
      darkStallBase: 0.32,
      darkStallCount: 2,
    },
    maxRelics: 6,
    maxConsumables: 3,
    /** 卷值：软 4000（超出 50% 折算）/ 硬 6000；遗物乘区 ≤1.6；卷评/贯通合计 ≤+20% */
    value: {
      relicCap: 1.6,
      softCap: 4000,
      softFactor: 0.5,
      hardCap: 6000,
      affixMultCap: 0.2,
      chainMultCap: 0.2,
      patternAddCap: 0.8,
    },
    cRef: 10000, // 会试 c = clamp(round(20 × 压卷均值 / cRef) + 压卷印, 0, 20)
    cMax: 20,
    cBonusCap: 20,

    /* ------------------------------------------------------------------ *
     * 5. P / 结局 / server 映射（与 scripts/serve.mjs 完全一致）
     * ------------------------------------------------------------------ */
    p: {
      V_ref: 2900,
      valueRate: { base: 0.48, slope: 0.45 },
      paper: { quota: 0.5, neat: 0.25, finish: 0.25 },
      neatPenalty: { destroy: 8, damage: 2, lowHeat: 1 },
      quality: { value: 0.85, ping: 0.15 },
      presence: { reaction: 0.55, heat: 0.40, event: 0.05 },
      resilience: { vital: 0.58, heat: 0.21, buffer: 0.25 }, // Round 2 平衡：0.55/0.20→0.58/0.21（T1 抬一甲+/状元尾端；测试未锁定此三项，未改 V_ref/cRef/dianshi/scoreLines）
      reactionNoWindow: 55,
      reactionFloor: 0.9, // reactionRate = clamp(100*(meanRws-0.9)/(cap-0.9))
      bufferBase: 100, bufferSilverFloor: 2, bufferSilverPenalty: 8,
    },
    endingIds: [
      'tongshi-fail', 'kekao-fail', 'collapse-body', 'collapse-mind',
      'paper-unfinished', 'xiangshi-fail', 'juren-silence', 'huishi-fail',
      'jinshi', 'yijia', 'zhuangyuan',
    ],
    endingBonus: {
      'tongshi-fail': 10, 'kekao-fail': 20, 'collapse-body': 15, 'collapse-mind': 15,
      'paper-unfinished': 25, 'xiangshi-fail': 40, 'juren-silence': 65, 'huishi-fail': 65,
      'jinshi': 85, 'yijia': 100, 'zhuangyuan': 100,
    },
    breakdownCaps: { paper: 250, quality: 350, presence: 200, resilience: 100, endingBonus: 100 },
    scoreLines: {
      'ming-wanli': { juren: 660, huishi: 730, yijia: 800, zhuangyuan: 825 },
      'qing-qianlong-shandong': { juren: 690, huishi: 760, yijia: 810, zhuangyuan: 835 },
      'qing-daoguang-zhejiang': { juren: 730, huishi: 760, yijia: 810, zhuangyuan: 835 },
      'qing-qianlong-jiangnan': { juren: 745, huishi: 760, yijia: 810, zhuangyuan: 835 },
    },
    /**
     * `endingPerformanceRequirement(ending, profile)`（引擎内实现同款；测试比照 serve.mjs）。
     * 早退/落榜/会试按此裁剪分项（顺序 presence→quality→paper→resilience；不足补 presence→quality→paper→resilience）。
     */
    endingRanges: {
      'tongshi-fail': { fixed: 0 },
      'kekao-fail': { min: 0, max: 50 },
      'collapse-body': { min: 0, max: 800 },
      'collapse-mind': { min: 0, max: 800 },
      'paper-unfinished': { min: 0, max: 800 },
      'xiangshi-fail': { min: 0, maxFrom: 'juren', offset: -1 },
      'juren-silence': { minFrom: 'juren', max: 900 },
      'huishi-fail': { minFrom: 'juren', maxFrom: 'huishi', offset: -1 },
      'jinshi': { minFrom: 'huishi', minOffset: -20, maxFrom: 'yijia', offset: -1 },
      'yijia': { minFrom: 'yijia', minOffset: -40, maxFrom: 'zhuangyuan', offset: -1 },
      'zhuangyuan': { minFrom: 'zhuangyuan', minOffset: -40, max: 900 },
    },
    /** 早退/落榜 P 截断上限（server 硬约束）。 */
    earlyPCap: 800,

    /* ------------------------------------------------------------------ *
     * 6. 资格卷（明/清均为游戏化前情；3 笔，卷阶 ≥1 过）
     *    内容表 §6.1：童试未过→tongshi-fail(P=0)；科考未过→kekao-fail(0–50)。
     *    明：五门全开（童试+科考）；清：作为游戏化前情（同一流程，可配置）。
     * ------------------------------------------------------------------ */
    qualification: {
      /** 资格卷专用签袋（3 笔；无破卷；通过率约 90%+；明科考约 10% 仅作史料卡） */
      bag: { break: 0, damage: 1, hold: 8, success: 15, great: 6 },
      tongshi: {
        id: 'tongshi', name: { zh: '童试资格卷', en: 'Entry-gate paper' },
        strokes: 3, minLevel: 1, posture: 'gong',
        ending: 'tongshi-fail', bonus: 0,
        label: 'game',
      },
      kekao: {
        id: 'kekao', name: { zh: '科考资格卷', en: 'Qualifying paper' },
        strokes: 3, minLevel: 1, posture: 'gong',
        ending: 'kekao-fail', bonus: 0,
        label: 'game',
      },
      /**
       * 各剧本实际执行的资格卷顺序（lead 裁决 2026-12-19）：
       *   明 = 仅科考资格卷（童试压成前情/史料卡；未过 → kekao-fail）；
       *   清三剧本 = 无资格卷（前情 1 句直接入场；tongshi/kekao 通过入场被查可达）。
       */
      byProfile: {
        'ming-wanli': ['kekao'],
        'qing-qianlong-shandong': [],
        'qing-qianlong-jiangnan': [],
        'qing-daoguang-zhejiang': [],
      },
    },

    /* ------------------------------------------------------------------ *
     * 7. 四剧本机制（数值；名称/文案/来源在 data/world.js）
     * ------------------------------------------------------------------ */
    profiles: {
      'ming-wanli': {
        fixedRelic: 'songyan-mo',
        fixedExaminers: { 1: 'zhong-jingyi' }, // 场1 固定主考「重经义」
        envs: [null, null, null],
        strokeCap: 8,
        windowStrokesBonus: 0,
        candleAdd: 30,
        startBodyPerPaper: 0,
        startHeatPerPaper: 0,
        suspicionCheckMult: 1,
        canGoCapital: true,
        stopRecommended: false,
        institutionalScript: false,
        ref094: null, // 明不使用 0.94%
        refHuishi: '约 8.6%——洪武至万历中平均（郭培贵 2006）；时段平均，非单科。',
        refXiangshi: '约 3.1%–3.95%——明代乡试实际平均（时段平均，非单科）。',
        eventWeights: {},
        eventFxBonus: {},
        qualificationLabels: { tongshi: 'documented', kekao: 'documented' },
      },
      'qing-qianlong-shandong': {
        fixedRelic: 'tong-shoulu',
        fixedExaminers: {},
        envs: ['qiuliang', 'qiuliang', 'qiuliang'],
        strokeCap: 7, // 未时交卷：每卷 7 笔
        windowStrokesBonus: 0,
        candleAdd: 30,
        startBodyPerPaper: 0,
        startHeatPerPaper: 0,
        suspicionCheckMult: 1,
        canGoCapital: true,
        stopRecommended: true,
        institutionalScript: true,
        ref094: '约 1.4%——乾隆二十四年（1759）山东乡试：4,800 人应考，取 69 人；单省单年案例。',
        refHuishi: '⚪ 史料沉默：清代会试无可靠录取统计，本作不编；赴京段为制度剧本与游戏化判定。',
        refXiangshi: '约 1.4%——乾隆二十四年（1759）山东乡试：4,800 人应考，取 69 人；单省单年案例。',
        eventWeights: { 'cold-night': 1.5, 'food-fire': 1.5, heat: 0.4, mosquito: 0.2, 'water-short': 0.3 },
        eventFxBonus: {},
        qualificationLabels: { tongshi: 'game', kekao: 'game' },
      },
      'qing-qianlong-jiangnan': {
        fixedRelic: 'beiyong-zhu',
        fixedExaminers: {},
        envs: ['kushu', 'kushu', 'kushu'],
        strokeCap: 8,
        windowStrokesBonus: 1, // 给烛：文思窗口 +1 助笔（3→4）
        candleAdd: 30,
        startBodyPerPaper: -2, // 秋老虎：每卷起手体力 −2
        startHeatPerPaper: 0,
        suspicionCheckMult: 1,
        canGoCapital: true,
        stopRecommended: true,
        institutionalScript: true,
        ref094: '约 0.7%——乾隆三年（1738）江南乡试：17,000 人应考，取 126 人；苏皖合闱，单考区单年案例。',
        refHuishi: '⚪ 史料沉默：清代会试无可靠录取统计，本作不编；赴京段为制度剧本与游戏化判定。',
        refXiangshi: '约 0.7%——乾隆三年（1738）江南乡试：17,000 人应考，取 126 人；苏皖合闱，单考区单年案例。',
        eventWeights: { heat: 2.0, 'water-short': 1.5, mosquito: 2.0, 'bad-cell': 1.5, 'cold-night': 1.0 },
        eventFxBonus: {},
        qualificationLabels: { tongshi: 'game', kekao: 'game' },
      },
      'qing-daoguang-zhejiang': {
        fixedRelic: 'youzhi',
        fixedExaminers: {},
        envs: ['kushu', 'yeliang', 'yuye'], // 三候：场1 秋老虎 / 场2 夜凉 / 场3 雨夜
        strokeCap: 8,
        windowStrokesBonus: 0,
        candleAdd: 30,
        startBodyPerPaper: 0,
        startHeatPerPaper: 0,
        suspicionCheckMult: 1.5, // 搜检严
        entryExtraSearch: true,  // 入场时若嫌疑 ≥1，额外查验 1 次
        canGoCapital: true,
        stopRecommended: true,
        institutionalScript: true,
        ref094: '约 0.94%——道光年间浙江乡试解额 94 名，伍跃按约一万名考生估算；这是估算，不是实录应试人数，不是全国平均，也不是你的个人概率。',
        refHuishi: '⚪ 史料沉默：清代会试无可靠录取统计，本作不编；赴京段为制度剧本与游戏化判定。',
        refXiangshi: '约 0.94%——道光年间浙江乡试解额 94 名，伍跃按约一万名考生估算；这是估算，不是实录应试人数，不是全国平均，也不是你的个人概率。',
        eventWeights: { 'cold-night': 2.0, heat: 2.0, 'water-short': 2.0, mosquito: 2.0, 'bad-cell': 1.5, 'neighbor-collapse': 1.5, 'neighbor-fast': 1.5, 'seal-copy-rumor': 1.5, 'ink-blot': 1.2, 'rain-leak': 2.0 },
        eventFxBonus: { 'mid-autumn': { body: 2, mind: 2, onlyOption: 'a' } }, // 中秋加饼：+10 体/+8 心（事件本体 +8/+6）
        forcedEvents: { 'mid-autumn': true, 'paper-call': true },
        qualificationLabels: { tongshi: 'game', kekao: 'game' },
      },
    },

    /* ------------------------------------------------------------------ *
     * 8. 三家世机制（§4.3）
     * ------------------------------------------------------------------ */
    families: {
      commoner: {
        silver: 6, body: 76, mind: 76,
        relic: 'muqin-jiashu', consumables: [],
        freeCandleSilverPerPaper: true, // 寒素：每卷首次添烛免银两
        rumorFree: false,
        shortfallMindPenalty: 0,
        eventWeights: { 'letter-home': 1.5, 'family-pawn': 1.5 },
        darkStallMult: 1,
      },
      gentry: {
        silver: 11, body: 78, mind: 78,
        relic: 'shichuan-piyu', consumables: [{ id: 'dingshen-wan', count: 1 }],
        freeCandleSilverPerPaper: false,
        rumorFree: true, // 师友：主考情报免费
        shortfallMindPenalty: 0,
        eventWeights: { 'letter-home': 1.3 },
        darkStallMult: 1,
      },
      official: {
        silver: 18, body: 80, mind: 82,
        relic: 'jiachuan-duanyan', consumables: [{ id: 'anshen-xiang', count: 1 }],
        freeCandleSilverPerPaper: false,
        rumorFree: true,
        shortfallMindPenalty: -4, // 门第之累：场末未达场额，额外心神 −4
        eventWeights: { 'guanjie-temptation': 1.5, 'kechang-an-rumor': 1.5, 'family-pawn': 0.8 },
        darkStallMult: 1.5,
      },
    },

    /* ------------------------------------------------------------------ *
     * 9. 主考 / 环境（15 件主池：8 主考 + 2 环境 + 3 专属 + 2 备选；标准局抽 8 主考随机不重复）
     * ------------------------------------------------------------------ */
    examinerPool: [
      'kuanhou', 'yanke', 'zhong-dianli', 'zhong-pushi',
      'ximu', 'jicai', 'lian-hansu', 'zhong-jingyi',
    ],
    alternateExaminers: ['zhong-gongzheng', 'xi-chenyu'],
    examiners: {
      kuanhou: {
        bag: { break: -1, success: 1 },
        reviewWeights: { qingtong: 1.4, qieti: 1.4, yuanrong: 1.4, lengqiao: 0.7 },
        poolWeights: { negative: 0.7 },
        summary: { zh: '所有签袋：破卷 −1、佳笔 +1；负面卷评池 ×0.7；场额不变。', en: 'All bags: break −1, success +1; negative reviews ×0.7.' },
        counter: { zh: '主考手松：敢冲就冲（行笔/文思/高卷阶）。', en: 'A lenient hand: push for great slips.' },
      },
      yanke: {
        bag: { break: 1, success: -1 },
        reviewWeights: { weishi: 1.5, wujuan: 1.5, fanhui: 1.5, yebai: 1.5 },
        poolWeights: { negative: 1.2 },
        summary: { zh: '所有签袋：破卷 +1、佳笔 −1；违式/污卷/犯讳/曳白 权重 ×1.5。', en: 'All bags: break +1, success −1; harsh on form and blots.' },
        counter: { zh: '主考手紧：先保卷，再谈分（工笔/护卷/乌木签筒/澄心纸/朱砂印）。', en: 'A severe hand: protect the scroll first.' },
      },
      'zhong-dianli': {
        bag: { great: 1, hold: -1 },
        reviewWeights: { fengyu: 1.6, qijue: 1.6, qiyun: 1.6, xili: 1.6, fuhua: 1.3, kuse: 1.2, banzhi: 1.2 },
        poolWeights: {},
        summary: { zh: '所有签袋：神来之笔 +1、平笔 −1；丰腴/奇崛/气韵/犀利 权重 ×1.6。', en: 'All bags: great +1, hold −1; favours the ornate.' },
        counter: { zh: '主考爱华丽：往神来之笔上堆。', en: 'Favours the ornate: stack great slips.' },
      },
      'zhong-pushi': {
        bag: { hold: 1, great: -1 },
        reviewWeights: { chenyu: 1.6, guzhuo: 1.6, qieti: 1.6, gongzheng: 1.6, fuhua: 1.5, daoxi: 1.2, chenfu: 1.2 },
        poolWeights: {},
        summary: { zh: '所有签袋：平笔 +1、神来之笔 −1；沉郁/古拙/切题/工整 权重 ×1.6；浮华/丰腴效果反噬。', en: 'All bags: hold +1, great −1; favours the plain.' },
        counter: { zh: '主考爱朴实：平笔也能出头。', en: 'Favours the plain: hold strokes pay.' },
      },
      ximu: {
        heatPerStroke: 1, // 每笔额外 −1（工笔 −5 / 行笔 −8 / 文思 −3）
        reviewWeights: { qingtong: 1.4, lengqiao: 1.4, kuse: 1.2 },
        poolWeights: {},
        summary: { zh: '灯温每笔额外 −1（工笔 −5 / 行笔 −8 / 文思 −3）；添烛仍 +30。', en: 'Each stroke costs 1 more lamp heat.' },
        counter: { zh: '灯贵了：把火候攥在手里（号舍灯/烛剪/备用烛/暖砚）。', en: 'Lamp heat is dear: manage the flame.' },
      },
      jicai: {
        strokeCap: -1, // 每卷普通落笔 8→7
        bag: { success: 1 },
        reviewWeights: { fengmang: 1.5, qijue: 1.5, xili: 1.5, jianshen: 1.5, zhili: 1.2 },
        poolWeights: {},
        summary: { zh: '每卷普通落笔上限 8→7；所有签袋：佳笔 +1。', en: '7 strokes per scroll; all bags: success +1.' },
        counter: { zh: '少一笔：每一笔都要值钱（更漏/续笔帖/早收笔）。', en: 'One fewer stroke: make each count.' },
      },
      'lian-hansu': {
        quotaMult: 0.9,
        reviewWeights: { qingtong: 1.5, boya: 1.5, guzhuo: 1.5, lengqiao: 1.3 },
        poolWeights: { negative: 0.8 },
        summary: { zh: '本场场额 −10%；负面卷评池 ×0.8。', en: 'Quota −10%; negative reviews ×0.8.' },
        counter: { zh: '场额轻了：先把卷写稳。', en: 'The quota is lighter: steady the scroll.' },
      },
      'zhong-jingyi': {
        bag: { success: 1, damage: -1 },
        reviewWeights: { jianzhen: 1.5, dianzhong: 1.5, qieti: 1.5, beiti: 1.2 },
        poolWeights: {},
        summary: { zh: '所有签袋：佳笔 +1、败笔 −1；缜密/典重/切题 权重 ×1.5。', en: 'All bags: success +1, damage −1; favours the classics.' },
        counter: { zh: '主考重经义：稳中求佳（工笔/平笔/护卷）。', en: 'Favours the classics: steady and sound.' },
      },
      'zhong-gongzheng': {
        bag: { hold: 1, great: -1 },
        gongBag: { break: -1 },
        paperDamagePenalty: 0.2,
        reviewWeights: { weishi: 2.0, wujuan: 2.0, gongzheng: 1.8, jianzhen: 1.8, dianzhong: 1.8, lengqiao: 1.2 },
        poolWeights: {},
        summary: { zh: '所有签袋：平笔 +1、神来 −1；工笔时破卷 −1；卷面受损时收笔卷值再 −10%；违式/污卷 权重 ×2。', en: 'Favours neatness above all.' },
        counter: { zh: '主考重工整：护卷/护卷蜡/朱砂印；别让卷面受损。', en: 'Neatness above all: keep the paper clean.' },
      },
      'xi-chenyu': {
        bag: { hold: 1, great: -1 },
        reviewWeights: { chenyu: 1.8, guzhuo: 1.8, jianqiao: 1.8, fuhua: 1.5, kongling: 1.4, beiti: 1.2 },
        poolWeights: {},
        summary: { zh: '所有签袋：平笔 +1、神来 −1；沉郁/古拙/简峭 权重 ×1.8；浮华/丰腴 效果反噬。', en: 'Favours the brooding; punishes the showy.' },
        counter: { zh: '主考喜沉郁：平笔/工笔/护卷。', en: 'Favours the brooding: keep it plain.' },
      },
      /** 剧本专属（数值并入 profile；保留条目便于图鉴/校验） */
      'soujian-yan': { summary: { zh: '搜检严：嫌疑查验被查率 ×1.5（浙江固定）。', en: 'Strict search: catch rate ×1.5.' } },
      'gei-zhu': { summary: { zh: '给烛：文思窗口 +1 助笔（江南固定）。', en: 'Candles allowed: window +1 stroke.' } },
      'tenglu-yan': { summary: { zh: '誊录严：卷面受损惩罚加倍（1.1 可选）。', en: 'Strict copying (1.1 optional).' } },
    },

    environments: {
      kushu: {
        name: { zh: '秋老虎 · 酷热', en: 'Tiger Heat' },
        startBodyPerPaper: -2,
        eventWeights: { heat: 2.0, 'water-short': 2.0 },
        summary: { zh: '秋老虎：每卷起手体力 −2；酷热/缺水事件权重 ×2。', en: 'Tiger heat: −2 body per scroll; heat events ×2.' },
      },
      yeliang: {
        name: { zh: '夜凉', en: 'Cold Night' },
        startHeatPerPaper: -4,
        eventWeights: { 'cold-night': 2.0 },
        summary: { zh: '夜凉：每卷起手灯温 −4；夜凉事件权重 ×2。', en: 'Cold night: −4 lamp heat per scroll.' },
      },
      yuye: {
        name: { zh: '雨夜号舍', en: 'Rainy Night Cell' },
        heatPerStroke: -1, // 灯温每笔额外 −1
        forcedEvents: ['rain-leak', 'rain-exit'],
        eventWeights: { 'rain-leak': 2.0, 'ink-blot': 2.0 },
        summary: { zh: '雨夜：灯温每笔额外 −1；瓦漏夜雨、出场遇雨必发。', en: 'Rainy night: −1 more heat per stroke; rain events forced.' },
      },
      qiuliang: {
        name: { zh: '秋凉', en: 'Autumn Chill' },
        eventWeights: { 'cold-night': 1.5, 'food-fire': 1.5, heat: 0.4, mosquito: 0.2 },
        summary: { zh: '秋凉：夜凉/小炉事件权重 ×1.5；酷热/蚊虫 权重降低。', en: 'Autumn chill: cold/food events ×1.5.' },
      },
    },

    /* ------------------------------------------------------------------ *
     * 10. 卷式（6+1）
     * ------------------------------------------------------------------ */
    patterns: {
      lianzhu: {
        id: 'lianzhu', order: 1,
        name: { zh: '连珠', en: 'Linked Pearls' },
        rule: { zh: '连续 3 次佳笔，或单卷佳笔 ≥4 → 卷值 +20%。', en: '3 great slips in a row, or 4+ greats: value +20%.' },
        target: 4, valueAddPct: 0.2,
      },
      huifeng: {
        id: 'huifeng', order: 2,
        name: { zh: '回锋', en: 'Returning Tip' },
        rule: { zh: '败笔后紧接佳笔/神来（每卷 1 次）→ 卷阶 +1（记 1 次佳笔，不占神来 +2）。', en: 'A great slip right after a damage: +1 tier.' },
        target: 1, virtualGreat: 1,
      },
      dianjing: {
        id: 'dianjing', order: 3,
        name: { zh: '点睛', en: 'The Dotting Eye' },
        rule: { zh: '神来之后紧接佳笔（每卷 1 次）→ 神来倍率 +0.25。', en: 'A great slip right after a great (godly) slip: god multiplier +0.25.' },
        target: 1, godMultAdd: 0.25,
      },
      chunhou: {
        id: 'chunhou', order: 4,
        name: { zh: '醇厚', en: 'Mellow Depth' },
        rule: { zh: '单卷平笔 ≥3 → 文思 +2、卷值 +15%。', en: '3+ hold slips: inspiration +2, value +15%.' },
        target: 3, wensi: 2, valueAddPct: 0.15,
      },
      xianzhong: {
        id: 'xianzhong', order: 5,
        name: { zh: '险中', en: 'Danger Within' },
        rule: { zh: '单卷行笔普通落笔 ≥3 且未破卷 → 卷值 +25%。', en: '3+ reckless strokes and no break: value +25%.' },
        target: 3, valueAddPct: 0.25,
      },
      wanbi: {
        id: 'wanbi', order: 6,
        name: { zh: '完璧', en: 'Whole and Unblemished' },
        rule: { zh: '无败笔/破卷且佳笔 ≥4 → 卷值 +30%。', en: 'No damage or break and 4+ greats: value +30%.' },
        target: 4, valueAddPct: 0.3,
      },
      sanyuan: {
        id: 'sanyuan', order: 7,
        name: { zh: '三元', en: 'Three Firsts' },
        rule: { zh: '单卷神来之笔 ≥3 → 卷值 ×1.5。', en: '3+ godly slips: value ×1.5.' },
        target: 3, valueMult: 1.5, hidden: true,
      },
    },

    /* ------------------------------------------------------------------ *
     * 11. 卷评（30）：池概率、稀有度、条件权重表（§2.1/§2.7）
     *    数据在 data/reviews.js；权重修正与池概率在 config。
     * ------------------------------------------------------------------ */
    review: {
      baseCount: 1,
      twoChance: 0.20,
      maxPerPaper: 3,
      rarityRate: { common: 0.75, fine: 0.9, rare: 1.0 },
      twoBonus: 0.1,
      poolWeights: { positive: 0.65, double: 0.20, negative: 0.15 },
      /** 每项：when 条件 → 权重修正；pool: 池倍率；ids: 词条倍率；exclude: 排除词条 */
      weightRules: [
        // 卷面受损
        { when: { paperDamaged: true }, pool: { negative: 2.0 }, ids: { gongzheng: 0.5, qingtong: 0.5, weishi: 2.0, wujuan: 2.0, fanhui: 2.0 } },
        // 本场用过旧程文
        { when: { usedOldModel: true }, pool: { positive: 0.8 }, ids: { fuhua: 1.3, daoxi: 3.0, chenfu: 3.0 }, exclude: { positive: ['fengyu', 'qieti'] } },
        // 工笔卷
        { when: { posture: 'gong' }, ids: { gongzheng: 1.5, jianzhen: 1.5, dianzhong: 1.5, chenyu: 1.5, lengqiao: 1.5 } },
        // 行笔卷
        { when: { posture: 'xing' }, ids: { fengmang: 1.5, xili: 1.5, qijue: 1.5, qiyun: 1.5, jianshen: 1.5, fuhua: 1.5, weishi: 1.2, wujuan: 1.2 } },
        // 平笔 ≥3
        { when: { holdsAtLeast: 3 }, ids: { guzhuo: 2.0, yuanrong: 2.0, jianqiao: 2.0, boya: 2.0, fengmang: 0.6, xili: 0.6, lengqiao: 1.3, jianshen: 0.7, kuse: 0.6 } },
        // 本卷有文思窗口
        { when: { hasWindow: true }, ids: { qiyun: 2.0, kongling: 2.0, hanchang: 2.0, xili: 2.0, jianshen: 1.3, kuse: 0.6, banzhi: 0.6 } },
        // R_ws 高（tuned 上限 1.75；按 ≥1.5 类比原 ≥2.0）
        { when: { rwsAtLeast: 1.5 }, ids: { qiyun: 1.5, xili: 1.5, qijue: 1.5, kongling: 1.3, kuse: 0.5 } },
        // 未破卷且卷阶 ≥6
        { when: { notDestroyed: true, levelAtLeast: 6 }, ids: { gongzheng: 1.5, dianzhong: 1.5, qieti: 1.5, chenyu: 1.5, yebai: 0.5 } },
        // 旧程文（本场）对负面池已在上；这里给负面池外无
        // 宽厚 / 严苛 / 怜寒素 的 pool 在 examiners.poolWeights；词条在 examiners.reviewWeights
      ],
    },

    /* ------------------------------------------------------------------ *
     * 12. 事件排程（28 事件；每局约 12–14 个事件，固定 + 随机）
     *     内容表 §3.2–3.5；为时长做了排程收敛（见 review/v3-effect-coverage.md）。
     * ------------------------------------------------------------------ */
    eventPlan: {
      // 每个 session 的入口（day1 之前）
      sessionEntry: {
        1: ['entrance-search', 'tongxiang-note', 'random:entry'],
        2: ['guanjie-temptation', 'random:entry'],
        3: ['kaoguan-rumor', 'random:entry'],
      },
      // day1 晨（开卷前）：发题
      day1Morning: ['paper-issue'],
      // day2 晨（开卷前）：随机日间事件（S1 酷热/缺水；S3 巡场/邻号/出恭）
      day2Morning: {
        1: ['random:day:1'],
        2: ['random:day:2'],
        3: ['random:day:3'],
      },
      // day1 夜（收笔后）：初夜更鼓
      nightDay1: {
        1: ['first-night'],
        2: [],
        3: [],
      },
      // day2 夜（收笔后）：随机夜间事件；S3 中秋加饼（浙江雨夜另加 rain-leak）
      nightDay2: {
        1: ['random:night:1'],
        2: ['random:night:2'],
        3: ['random:night:3', 'mid-autumn'],
      },
      // day3 晨（开卷前）：催卷（S3 必发；浙江未时交卷）
      day3Morning: {
        1: [],
        2: [],
        3: ['paper-call'],
      },
      // 场末（交卷前；过场）
      sessionEnd: {
        1: [],
        2: [],
        3: ['seal-copy'],
      },
      // 场3 出场：浙江雨夜必发 rain-exit（env.forcedEvents）
      exit: {
        3: { envForced: true, randomIfNotForced: true },
      },
    },
    /** data.events 未提供 trigger 时的默认触发条件（内容表 §3.5）。 */
    defaultEventTriggers: {
      'entrance-search': { when: 'fixed', sessions: [1], time: 'entry' },
      'paper-issue': { when: 'fixed', sessions: [1, 2, 3], time: 'morning' },
      'rain-leak': { when: 'random', sessions: [2, 3], time: 'night', weight: 1.2 },
      'cold-night': { when: 'random', sessions: [2, 3], time: 'night', weight: 1.0 },
      'patrol-sit': { when: 'random', sessions: [2, 3], time: 'day', weight: 1.0 },
      'mid-autumn': { when: 'fixed', sessions: [3], time: 'night', weight: 0 },
      'paper-call': { when: 'fixed', sessions: [1, 2, 3], time: 'morning' },
      'seal-copy': { when: 'fixed', sessions: [1, 2, 3], time: 'exit' },
      heat: { when: 'random', sessions: [1, 2], time: 'day', weight: 1.2 },
      'water-short': { when: 'random', sessions: [1, 2], time: 'day', weight: 1.2 },
      'bad-cell': { when: 'random', sessions: [1], time: 'entry', weight: 1.0 },
      mosquito: { when: 'random', sessions: [1, 2, 3], time: 'night', weight: 1.5 },
      'food-fire': { when: 'random', sessions: [1, 2], time: 'night', weight: 1.0 },
      'first-night': { when: 'random', sessions: [1], time: 'night', weight: 2.0 },
      'neighbor-collapse': { when: 'random', sessions: [2, 3], time: 'night', weight: 1.2 },
      'neighbor-fast': { when: 'random', sessions: [2, 3], time: 'day', weight: 1.0 },
      latrine: { when: 'random', sessions: [2, 3], time: 'day', weight: 1.0 },
      'candle-wind': { when: 'random', sessions: [2, 3], time: 'night', weight: 1.0 },
      'ink-blot': { when: 'random', sessions: [1, 2, 3], time: 'night', weight: 0.8 },
      'rain-exit': { when: 'random', sessions: [2, 3], time: 'exit', weight: 1.0 },
      'letter-home': { when: 'random', sessions: [1, 2, 3], time: 'night', weight: 1.0 },
      'family-pawn': { when: 'random', sessions: [1, 2, 3], time: 'night', weight: 1.2, condition: { silverBelow: 8 } },
      'tongxiang-note': { when: 'random', sessions: [1, 2], time: 'entry', weight: 1.5 },
      'guanjie-temptation': { when: 'fixed', sessions: [2], time: 'entry', weight: 0 },
      'kaoguan-rumor': { when: 'fixed', sessions: [1, 2, 3], time: 'entry', weight: 0 },
      'seal-copy-rumor': { when: 'random', sessions: [1, 2, 3], time: 'night', weight: 0.8 },
      'fever-illness': { when: 'random', sessions: [3], time: 'night', weight: 1.5, condition: { bodyBelow: 40 } },
      'kechang-an-rumor': { when: 'random', sessions: [2, 3], time: 'entry', weight: 0.6 },
    },

    /* ------------------------------------------------------------------ *
     * 13. 夜歇（4 选 1；tuned：通宵 体−8/心−6/文思+4）
     * ------------------------------------------------------------------ */
    nightChoices: [
      { id: 'sleep', label: { zh: '安睡', en: 'Sleep' }, body: 10, mind: 8, wensi: 0, preview: { zh: '体力 +10 · 心神 +8', en: 'Body +10 · Mind +8' } },
      { id: 'read', aliases: ['study'], label: { zh: '研墨', en: 'Grind ink' }, body: 6, mind: 4, wensi: 2, preview: { zh: '体力 +6 · 心神 +4 · 文思 +2', en: 'Body +6 · Mind +4 · Inspiration +2' } },
      { id: 'review', label: { zh: '批卷', en: 'Review scrolls' }, body: 4, mind: 5, wensi: 0, nextPaperPositiveReview: 1, preview: { zh: '体力 +4 · 心神 +5 · 下一卷多 1 枚正面卷评', en: 'Body +4 · Mind +5 · next scroll +1 positive review' } },
      { id: 'burn', label: { zh: '通宵', en: 'Burn the midnight oil' }, body: -8, mind: -6, wensi: 4, preview: { zh: '体力 −8 · 心神 −6 · 文思 +4', en: 'Body −8 · Mind −6 · Inspiration +4' } },
    ],

    /* ------------------------------------------------------------------ *
     * 14. 开局三选一 / 奖励三选一 / 商店 / 暗摊
     * ------------------------------------------------------------------ */
    starter: {
      poolRarity: ['common'],
      count: 3,
      rerolls: 1,
      /** 保证至少 1 件护卷/灯温件（§4.0/§7.3） */
      safeSet: ['youzhi', 'beiyong-zhu', 'haoshe-deng', 'jiu-bi', 'sujian'],
      excludeHeirlooms: true,
      /** 首局教学（createRun({tutorial:true})）：第 1 卷第 1 笔必为佳笔；首次文思窗口 1 笔试笔 */
      firstStrokeGuaranteed: 'success',
      firstWindowTrial: true,
    },
    rewardPools: {
      1: ['common', 'fine'],
      2: ['fine', 'rare'],
      3: ['rare', 'epic'],
      count: 3,
    },
    shop: {
      relicSlots: 4,
      consumableSlots: 2,
      rarityWeightsBySession: {
        1: { common: 0.38, fine: 0.44, rare: 0.16, epic: 0.02 },
        2: { common: 0.28, fine: 0.44, rare: 0.22, epic: 0.06 },
        3: { common: 0.20, fine: 0.40, rare: 0.26, epic: 0.14 },
      },
      noLegend: true,
      noForbidden: true,
    },
    /** 消耗品价格（内容表 §7.1；data 有 cost 时以 data 为准） */
    consumablePrices: {
      youbu: 5, gengxiang: 6, jiangtang: 6, dingzhen: 7, 'dingshen-wan': 7,
      'hujuan-la': 8, nongmo: 8, 'anshen-xiang': 9, 'pingdian-canye': 9, 'xubi-tie': 10,
    },
    /** 已知 id 分类兜底（data 缺字段时用；内容表 slug） */
    knownIds: {
      forbiddenMajor: [
        'tongxiang-zitiao', 'guanjie-mizha', 'jiadai-xiaochao', 'maoji-wenshu',
        'qiangti-ziyue', 'caoteng-hongbao', 'gejuan-huanjuan',
      ],
      forbiddenDouble: ['yexing-xianzhao', 'jiu-chengwen', 'dansha-wan'],
      heirlooms: ['muqin-jiashu', 'shichuan-piyu', 'muqin-yinzan', 'jiachuan-duanyan', 'zuchuan-jiuzhan', 'wanju-lou'],
      consumables: [
        'gengxiang', 'dingshen-wan', 'jiangtang', 'nongmo', 'anshen-xiang',
        'youbu', 'pingdian-canye', 'hujuan-la', 'xubi-tie',
      ],
      /** 重罪入场被查的默认映射（data 的 entryFail 优先） */
      entryFail: {
        'maoji-wenshu': 'tongshi-fail',
        'jiadai-xiaochao': 'kekao-fail',
        'qiangti-ziyue': 'kekao-fail',
      },
    },

    /* ------------------------------------------------------------------ *
     * 15. 禁物 / 嫌疑
     * ------------------------------------------------------------------ */
    suspicion: {
      max: 5,
      catchPerPoint: 0.15, // 被查率 = min(100%, 嫌疑 × 15% × 倍率)
      strictMult: 1.5,
      sessionChecks: ['search', 'audit'], // 场首搜检 + 场末磨勘
      eventCaught: { valuePenalty: 0.1, silverFine: 8, suspicionDrop: 2 },
      majorPenalty: { capToJurenMinus1: true, ending: 'xiangshi-fail' },
      kechangMap: { ending: 'paper-unfinished', variant: 'kechang-an' },
    },

    /* ------------------------------------------------------------------ *
     * 16. 事件数值倍率
     *   内容表事件数字已是 tuned 小量级（±1–8），引擎直接采用（eventImpact=1）；
     *   simulate 的 eventImpact=0.25 作用于模拟器自身的原始 fx，不重复缩放内容表。
     * ------------------------------------------------------------------ */
    eventImpact: 1,
    /** 事件排程 / 场间顺序标记（供 UI 参考） */
    sessionOrder: ['session-end', 'shop'],

    /* ------------------------------------------------------------------ *
     * 17. 首领/超时等边界
     * ------------------------------------------------------------------ */
    limits: {
      maxStrokesPerPaper: 9,       // 8 + 更漏/续笔帖等；夜行险招 +2 → 10
      maxStrokesHard: 12,
      elapsedGapCapMs: 120000,     // 单次动作间隔超过 2 分钟按 2 分钟计（防挂机）
      minDurationMs: 30000,
      maxDurationMs: 1200000,
    },
  };

  /* ---- 效果 DSL 文档（供数据/校验/覆盖文档引用；引擎解释器见 v3-engine.js） ---- */
  C.EFFECT_DSL = {
    shape: '{ trigger, op, value?, bag?, sign?, from?, to?, count?, target?, cond?, limit?, override?, priority?, approx?, note? }',
    triggers: [
      'static', 'onRunStart', 'onSessionStart', 'onSessionEnd', 'onPaperStart', 'onPaperEnd',
      'onStroke', 'onDraw', 'onBreak', 'onDamage', 'onHold', 'onSuccess', 'onGreat', 'onSlip',
      'onReaction', 'onWindowStart', 'onWindowStroke', 'onWindowEnd', 'onEvent', 'onReviewDraw',
      'onShop', 'onBurn', 'onAcquire', 'onQuota', 'onDianshi',
    ],
    ops: [
      'bagAdd', 'bagAddNext', 'convertTicket', 'armNextConvert', 'forceTickets', 'grantTicket', 'holdStreak',
      'bonusStrokes', 'reactionRBonus', 'valueAddPct', 'valueMult', 'valueFlat', 'reviewFlat', 'reviewMult',
      'quotaAddPct', 'zeroQuota', 'wensiAdd', 'wensiThreshold', 'windowStrokeAdd', 'windowGreatAdd',
      'lampAdd', 'lampFloor', 'lampThreshold', 'lampPerStroke', 'reheatMod', 'bodyAdd', 'mindAdd', 'silverAdd',
      'suspicionAdd', 'suspicionRateMult', 'bodyGuard', 'mindGuard', 'mindLossMult', 'collapseIf', 'spareCandle',
      'paperDamageGuard', 'oldEssay', 'reviewCountAdd', 'reviewNegMult', 'reviewPositiveMult',
      'reviewPoolOverride', 'reviewExtraPositive', 'reviewWeightMult', 'nextPaperFirstStroke',
      'nextPaperWindowAdd', 'nextPaperPositiveReview', 'nextSessionPositiveReview', 'shopSlotsAdd',
      'shopGuarantee', 'shopPriceMult', 'refreshCostDelta', 'burnUpgrade', 'startSilver', 'cBonus',
      'eventWeightMult', 'eventNegHalve', 'eventMitigate', 'eventPreviewExact', 'eventRechoose',
      'protectSearch', 'skipTagOnce', 'nextPaperLamp', 'sessionBagAdd', 'sessionSubmitValueMult',
      'sessionQuotaMult', 'nextPaperGrant', 'sessionFirstStrokes', 'kaoguanRumorFree', 'shortfallMindPenalty',
      'markCrime', 'teamBonus', 'examinerIntel', 'eventQuality', 'grantRelic', 'grantConsumable',
      'paperDamage', 'addStrokes', 'nextPaperCap', 'nextPaperFirstStrokeHeat', 'nextPaperFirstStrokeBag',
      'nextPaperBagAdd', 'nextPaperExtraStrokeBag', 'nextPaperExtraStrokeHeat', 'capDelta',
      'damagePenaltyReduce', 'endPaperEarly', 'nextEventHint', 'forfeitSession', 'examinerInfo',
      'nextPaperFirstStrokeHeat', 'examinerIntel', 'teamBonus',
    ],
  };

  /* ---- 导出（浏览器 + Node） ---- */
  if (typeof module !== 'undefined' && module.exports) module.exports = C;
  root.KJ3Config = C;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
