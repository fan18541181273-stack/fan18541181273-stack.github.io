/* ============================================================================
 * 《科举模拟 / KEJU SIMULATOR》V3「灯下铸卷」— reviews.js
 * Owner: data-engineer (task-46). Classic script, no DOM/fetch/imports.
 *
 * 30 卷评 = 正面 16 (固定 6 + 小倍率 6 + 功能 4) + 双刃 4 + 负面 10.
 * Source of truth: design/v3-content-tables.md §2 (v1.1).
 *
 * DECLARATION (must appear in the rules page / codex header):
 *   卷评是游戏化评级，不是历史评语。科举史上考官在朱卷上留下的圈点、
 *   眉批、总评是具体的、个人化的文字，不是随机词条；本作把“你的卷子被
 *   读出的印象”抽象成 30 个可构筑的评级词条，借用传统文评/书评语汇与
 *   科场制度用语，不冒充考官原话、不伪造朱批、不写成史料引文。
 *
 * Effects use engine DSL (engine-lead, 2026-12-19):
 *   flat: valueFlat (additive across matching conds, mutually exclusive conds)
 *   mult: valueMult (highest matching wins; `override:true`/priority)
 *   utility: wensiAdd / lampAdd / silverAdd / quotaAddPct / nextPaperWindowAdd
 * Browser: window.KJ3Reviews = [...] and window.KJ3Data.reviews = [...]
 * Node:    require('./reviews.js') -> array of 30 items.
 * ========================================================================== */
(function (root, factory) {
  var D = root.KJ3Data || (root.KJ3Data = {});
  factory(D);
  if (typeof module !== 'undefined' && module.exports) module.exports = D.reviews;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function (D) {
  'use strict';

  function H(label, src, zh, en) { return { label: label, sourceIds: src || [], note: { zh: zh, en: en } }; }

  var RARITY = { flat: 'common', utility: 'common', negative: 'common', mult: 'fine', double: 'fine' };
  var REVIEW_DECLARATION = {
    zh: '卷评是游戏化评级，不是历史评语。科举史上考官在朱卷上留下的圈点、眉批、总评是具体的、个人化的文字，不是随机词条；本作把“你的卷子被读出的印象”抽象成 30 个可构筑的评级词条，借用传统文评/书评语汇与科场制度用语，不冒充考官原话、不伪造朱批、不写成史料引文。史料卡与来源页须与词条效果分开展示。',
    en: 'Affixes are a game grading, not historical verdicts. The circles, marginal notes and summaries examiners left on vermilion copies were specific, personal words—not random modifiers. This game abstracts “how your paper was read” into 30 buildable affixes, borrowing classical critical vocabulary and examination-administration terms. They never impersonate an examiner, forge a vermilion comment, or pose as a quotation; history cards and the Sources page are kept separate from affix effects.',
  };

  var R = [];

  /* ==========================================================================
   * POSITIVE · FLAT (6) — weight 10/10/8/7/7/6
   * ======================================================================== */
  R.push(
    {
      id: 'gongzheng', name: { zh: '工整', en: 'Neat and Correct' }, rarity: 'common', tone: 'positive', type: 'flat', pool: 'positive', weight: 10,
      summary: { zh: '卷面完好 +100；卷面受损仅 +20', en: 'Intact paper +100; damaged paper only +20' },
      rules: { zh: '固定 +80；卷面完好时再 +20（合计 +100）；卷面受损则改为 +20。', en: 'Flat +80; if the paper is intact another +20 (+100 total); if damaged, only +20.' },
      condition: { zh: '卷面状态；与主考「重工整」/「严苛」联动。', en: 'Paper condition; interacts with neatness-prizing / severe examiners.' },
      value: 80, valueRange: [20, 100],
      archetypes: ['工笔稳卷', '护卷', '卷面'], synergy: ['zhusha-yin', 'hujuan-la', 'zhong-gongzheng'],
      effects: [
        { trigger: 'onReviewDraw', op: 'valueFlat', value: 100, cond: { paperIntact: true }, note: '卷面完好：+100（80+20）' },
        { trigger: 'onReviewDraw', op: 'valueFlat', value: 20, cond: { paperDamaged: true }, note: '卷面受损：改为 +20' },
      ],
      source: 'njiemuseum-shihua', sourceIds: ['njiemuseum-shihua'],
      history: H('合理推演', ['njiemuseum-shihua'], '文评/书评语汇（工整为卷面基本要求）；受卷核对卷面有据；数值与随机词条 🔵 游戏化，非考官原话。', 'Critical vocabulary (neatness was a basic requirement of the paper); receiving officers’ checks of paper condition are documented; values and random affixes are game conventions, not an examiner’s words.'),
    },
    {
      id: 'qieti', name: { zh: '切题', en: 'On the Prompt' }, rarity: 'common', tone: 'positive', type: 'flat', pool: 'positive', weight: 10,
      summary: { zh: '固定 +100；本卷无败笔再 +20', en: 'Flat +100; no slips this paper: +20 more' },
      rules: { zh: '固定 +100；本卷无败笔再 +20（合计 +120）。', en: 'Flat +100; if the paper has no slip, +20 more (+120 total).' },
      condition: { zh: '本卷败笔次数 = 0。', en: 'Slip count for this paper = 0.' },
      value: 100, valueRange: [100, 120],
      archetypes: ['通用', '工笔稳卷'], synergy: ['qianziwen', 'chenyu', 'zhong-jingyi'],
      effects: [
        { trigger: 'onReviewDraw', op: 'valueFlat', value: 100 },
        { trigger: 'onReviewDraw', op: 'valueFlat', value: 20, cond: { noDamage: true } },
      ],
      source: '', sourceIds: [],
      history: H('合理推演', [], '文评语汇（切题）；数值 🔵 游戏化，非考官原话。', 'Critical vocabulary (on the prompt); values are game conventions, not an examiner’s words.'),
    },
    {
      id: 'dianzhong', name: { zh: '典重', en: 'Weighty and Classical' }, rarity: 'common', tone: 'positive', type: 'flat', pool: 'positive', weight: 8,
      summary: { zh: '固定 +80；未破卷/重典丽各再 +20', en: 'Flat +80; +20 for unbroken or ornate examiner' },
      rules: { zh: '固定 +80；本卷未破卷再 +20（合计 +100）；遇「重典丽」主考再 +20（+120）。', en: 'Flat +80; unbroken paper +20 (+100); against the ornate-favouring examiner +20 more (+120).' },
      condition: { zh: '本卷未破卷；主考。', en: 'Paper unbroken; examiner.' },
      value: 80, valueRange: [80, 120],
      archetypes: ['工笔稳卷', '护卷'], synergy: ['chengxin-zhi', 'zhong-dianli'],
      effects: [
        { trigger: 'onReviewDraw', op: 'valueFlat', value: 80 },
        { trigger: 'onReviewDraw', op: 'valueFlat', value: 20, cond: { noBreak: true } },
        { trigger: 'onReviewDraw', op: 'valueFlat', value: 20, cond: { examiner: 'zhong-dianli' } },
      ],
      source: '', sourceIds: [],
      history: H('合理推演', [], '文评语汇；「重典丽」为 🔵 主考修正；非考官原话。', 'Critical vocabulary; the ornate-favouring examiner is a game modifier; not an examiner’s words.'),
    },
    {
      id: 'chenyu', name: { zh: '沉郁', en: 'Deep and Brooding' }, rarity: 'common', tone: 'positive', type: 'flat', pool: 'positive', weight: 7,
      summary: { zh: '固定 +90；无神来/重朴实·喜沉郁再 +', en: 'Flat +90; bonus without greats or with plain/brooding examiners' },
      rules: { zh: '固定 +90；本卷无神来之笔再 +20（合计 +110）；遇「重朴实」或「喜沉郁」主考再 +30（+140）。', en: 'Flat +90; no great this paper +20 (+110); against the plain-favouring or brooding-favouring examiner +30 more (+140).' },
      condition: { zh: '本卷神来之笔 = 0；主考。', en: 'Great count for this paper = 0; examiner.' },
      value: 90, valueRange: [90, 140],
      archetypes: ['工笔稳卷', '沉郁流'], synergy: ['guzhuo', 'jianqiao', 'zhong-pushi', 'xi-chenyu'],
      effects: [
        { trigger: 'onReviewDraw', op: 'valueFlat', value: 90 },
        { trigger: 'onReviewDraw', op: 'valueFlat', value: 20, cond: { noGreat: true } },
        { trigger: 'onReviewDraw', op: 'valueFlat', value: 30, cond: { examinerIn: ['zhong-pushi', 'xi-chenyu'] } },
      ],
      source: '', sourceIds: [],
      history: H('合理推演', [], '文评语汇；主考偏好 🔵 游戏化；非考官原话。', 'Critical vocabulary; examiner preferences are game conventions; not an examiner’s words.'),
    },
    {
      id: 'guzhuo', name: { zh: '古拙', en: 'Plain and Archaic' }, rarity: 'common', tone: 'positive', type: 'flat', pool: 'positive', weight: 7,
      summary: { zh: '固定 +60；每 1 次平笔 +10（最多 +40）', en: 'Flat +60; +10 per plain stroke (max +40)' },
      rules: { zh: '固定 +60；本卷每 1 次平笔 +10（最多 +40，合计 +100）。', en: 'Flat +60; +10 per plain stroke this paper (max +40; +100 total).' },
      condition: { zh: '平笔次数（含助笔平笔）。', en: 'Plain-stroke count (including surge plain strokes).' },
      value: 60, valueRange: [60, 100],
      archetypes: ['平笔蓄势流', '护卷'], synergy: ['qianziwen', 'tong-zhenzhi', 'xushi-yan'],
      effects: [
        { trigger: 'onReviewDraw', op: 'valueFlat', value: 60 },
        { trigger: 'onReviewDraw', op: 'valueFlat', value: 10, cond: { holdsAtLeast: 1 } },
        { trigger: 'onReviewDraw', op: 'valueFlat', value: 10, cond: { holdsAtLeast: 2 } },
        { trigger: 'onReviewDraw', op: 'valueFlat', value: 10, cond: { holdsAtLeast: 3 } },
        { trigger: 'onReviewDraw', op: 'valueFlat', value: 10, cond: { holdsAtLeast: 4 } },
      ],
      source: '', sourceIds: [],
      history: H('合理推演', [], '文评/书评语汇；数值 🔵 游戏化。', 'Critical vocabulary; values are game conventions.'),
    },
    {
      id: 'yuanrong', name: { zh: '圆融', en: 'Rounded and Harmonious' }, rarity: 'common', tone: 'positive', type: 'flat', pool: 'positive', weight: 6,
      summary: { zh: '固定 +70；平笔 ≥3 再 +30；场额 +2%', en: 'Flat +70; ≥3 plain +30; quota +2%' },
      rules: { zh: '固定 +70；本卷平笔 ≥3 再 +30（合计 +100）；本场场额 +2%（功能附赠）。', en: 'Flat +70; ≥3 plain strokes this paper +30 (+100 total); this session’s quota +2% (utility bonus).' },
      condition: { zh: '平笔次数；场额。', en: 'Plain-stroke count; quota.' },
      value: 70, valueRange: [70, 100],
      archetypes: ['平笔蓄势流', '通用'], synergy: ['tong-zhenzhi', 'qianziwen', 'boya'],
      effects: [
        { trigger: 'onReviewDraw', op: 'valueFlat', value: 70 },
        { trigger: 'onReviewDraw', op: 'valueFlat', value: 30, cond: { holdsAtLeast: 3 } },
        { trigger: 'onReviewDraw', op: 'quotaAddPct', value: 0.02 },
      ],
      source: '', sourceIds: [],
      history: H('合理推演', [], '文评语汇；场额 🔵 游戏化。', 'Critical vocabulary; quota is a game convention.'),
    },
    /* ======================================================================
     * POSITIVE · SMALL MULTIPLIER (6) — weight 8/8/7/6/7/6
     * ==================================================================== */
    {
      id: 'qiyun', name: { zh: '气韵', en: 'Spirit and Resonance' }, rarity: 'fine', tone: 'positive', type: 'mult', pool: 'positive', weight: 8,
      summary: { zh: '卷值 ×1.08；R_ws 高时 ×1.10', en: 'Value ×1.08; ×1.10 with high R_ws' },
      rules: { zh: '卷值 ×1.08；本卷 R_ws ≥2.0（文思写得好）时改为 ×1.10（取高不叠）。tuned 下 R_ws 封顶 1.75，阈值按比例回填为 R_ws ≥1.5（约两笔妙笔）；与卷评倍率合计 ≤×1.20，与文思贯通合计 ≤×1.20。', en: 'Value ×1.08; if this paper’s R_ws ≥2.0 (a strong surge) it becomes ×1.10 (take the higher, no stacking). Under tuned, R_ws caps at 1.75, so the threshold maps to R_ws ≥1.5 (about two “great” bars); total affix multipliers ≤×1.20, and with the surge chain bonus ≤×1.20.' },
      condition: { zh: 'R_ws（文思判定）；tuned 阈值 1.5。', en: 'R_ws (writing-bar performance); tuned threshold 1.5.' },
      value: 1.08, valueRange: [1.08, 1.10],
      archetypes: ['文思入神流', '行笔'], synergy: ['mohai', 'kuangcao-tie', 'jiachuan-duanyan'],
      effects: [
        { trigger: 'onReviewDraw', op: 'valueMult', value: 1.08 },
        { trigger: 'onReviewDraw', op: 'valueMult', value: 1.1, cond: { rwsAtLeast: 1.5 }, override: true, note: 'tuned 阈值：R_ws ≥1.5 对应内容表 baseline 的 R_ws ≥2.0（两笔妙笔）' },
      ],
      source: '', sourceIds: [],
      history: H('合理推演', [], '文评语汇；数值 🔵 游戏化。', 'Critical vocabulary; values are game conventions.'),
    },
    {
      id: 'fengmang', name: { zh: '锋芒', en: 'Edge' }, rarity: 'fine', tone: 'positive', type: 'mult', pool: 'positive', weight: 8,
      summary: { zh: '卷值 ×1.08；行笔 ≥3 次时 ×1.10', en: 'Value ×1.08; ×1.10 with ≥3 swift strokes' },
      rules: { zh: '卷值 ×1.08；本卷行笔 ≥3 次时改为 ×1.10（取高不叠）。', en: 'Value ×1.08; if this paper has ≥3 swift strokes it becomes ×1.10 (take the higher, no stacking).' },
      condition: { zh: '行笔卷；行笔次数。', en: 'Swift-hand paper; swift-stroke count.' },
      value: 1.08, valueRange: [1.08, 1.10],
      archetypes: ['行笔豪赌流'], synergy: ['hu-bi', 'xian-bi', 'guzhu-tie', 'lianjie-tie'],
      effects: [
        { trigger: 'onReviewDraw', op: 'valueMult', value: 1.08 },
        { trigger: 'onReviewDraw', op: 'valueMult', value: 1.1, cond: { xingStrokesAtLeast: 3 }, override: true },
      ],
      source: '', sourceIds: [],
      history: H('合理推演', [], '文评语汇；数值 🔵 游戏化。', 'Critical vocabulary; values are game conventions.'),
    },
    {
      id: 'xili', name: { zh: '犀利', en: 'Incisive' }, rarity: 'fine', tone: 'positive', type: 'mult', pool: 'positive', weight: 7,
      summary: { zh: '卷值 ×1.08；窗口内神来/妙笔再 文思 +1', en: 'Value ×1.08; +1 wensi if a great/perfect bar occurred in the window' },
      rules: { zh: '卷值 ×1.08；本卷文思窗口内 ≥1 笔「神来 / 妙笔」书写判定时额外 文思 +1（功能附赠）。', en: 'Value ×1.08; if the surge window had ≥1 “perfect / great” writing-bar result, +1 extra wensi (utility bonus).' },
      condition: { zh: '文思判定；文思。', en: 'Writing-bar results; wensi.' },
      value: 1.08, valueRange: [1.08, 1.08],
      archetypes: ['文思入神流', '行笔'], synergy: ['jiachuan-duanyan', 'kuangcao-tie', 'ningshen-xiang'],
      effects: [
        { trigger: 'onReviewDraw', op: 'valueMult', value: 1.08 },
        { trigger: 'onReviewDraw', op: 'wensiAdd', value: 1, cond: { windowGreatAtLeast: 1 }, note: '本卷文思窗口内 ≥1 笔「神来/妙笔」书写判定时额外 文思 +1' },
      ],
      source: '', sourceIds: [],
      history: H('合理推演', [], '文评语汇；数值 🔵 游戏化。', 'Critical vocabulary; values are game conventions.'),
    },
    {
      id: 'qijue', name: { zh: '奇崛', en: 'Striking and Unusual' }, rarity: 'fine', tone: 'positive', type: 'mult', pool: 'positive', weight: 6,
      summary: { zh: '卷值 ×1.08；窗口内神来时 ×1.10', en: 'Value ×1.08; ×1.10 if a perfect bar occurred in the window' },
      rules: { zh: '卷值 ×1.08；本卷文思窗口内 ≥1 笔「神来」书写判定时改为 ×1.10（取高）。', en: 'Value ×1.08; if the surge window had ≥1 “perfect” writing-bar result it becomes ×1.10 (take the higher).' },
      condition: { zh: '文思判定（神来）。', en: 'Writing-bar results (perfect).' },
      value: 1.08, valueRange: [1.08, 1.10],
      archetypes: ['行笔豪赌流', '爆发'], synergy: ['jiachuan-duanyan', 'kuixing-bi', 'mohai'],
      effects: [
        { trigger: 'onReviewDraw', op: 'valueMult', value: 1.08 },
        { trigger: 'onReviewDraw', op: 'valueMult', value: 1.1, cond: { windowPerfectAtLeast: 1 }, override: true },
      ],
      source: '', sourceIds: [],
      history: H('合理推演', [], '文评语汇；数值 🔵 游戏化。', 'Critical vocabulary; values are game conventions.'),
    },
    {
      id: 'fengyu', name: { zh: '丰腴', en: 'Rich and Full' }, rarity: 'fine', tone: 'positive', type: 'mult', pool: 'positive', weight: 7,
      summary: { zh: '卷值 ×1.07；佳笔 ≥4 时 ×1.10；重朴实/喜沉郁反噬 ×0.94', en: 'Value ×1.07; ×1.10 with ≥4 successes; ×0.94 against plain/brooding examiners' },
      rules: { zh: '卷值 ×1.07；本卷佳笔 ≥4 时改为 ×1.10；遇「重朴实」或「喜沉郁」主考改为 ×0.94（反噬）。', en: 'Value ×1.07; with ≥4 successes this paper ×1.10; against the plain-favouring or brooding-favouring examiner ×0.94 (backfire).' },
      condition: { zh: '佳笔次数；主考（反噬）。', en: 'Success count; examiner (backfire).' },
      value: 1.07, valueRange: [0.94, 1.10],
      archetypes: ['工笔稳卷', '通用'], synergy: ['zhusilan', 'lianjie-tie', 'zhong-pushi', 'xi-chenyu'],
      effects: [
        { trigger: 'onReviewDraw', op: 'valueMult', value: 1.07 },
        { trigger: 'onReviewDraw', op: 'valueMult', value: 1.1, cond: { successesAtLeast: 4 }, note: '佳笔 ≥4：×1.10（非 override；遇重朴实/喜沉郁时由 override 的 0.94 覆盖）' },
        { trigger: 'onReviewDraw', op: 'valueMult', value: 0.94, cond: { examinerIn: ['zhong-pushi', 'xi-chenyu'] }, override: true, priority: 2, note: '遇重朴实/喜沉郁：反噬 ×0.94（优先于佳笔 ≥4）' },
      ],
      source: '', sourceIds: [],
      history: H('合理推演', [], '文评语汇；主考偏好 🔵 游戏化；非考官原话。', 'Critical vocabulary; examiner preferences are game conventions; not an examiner’s words.'),
    },
    {
      id: 'jianqiao', name: { zh: '简峭', en: 'Terse and Sharp' }, rarity: 'fine', tone: 'positive', type: 'mult', pool: 'positive', weight: 6,
      summary: { zh: '卷值 ×1.06；平笔 ≥3 时 ×1.09', en: 'Value ×1.06; ×1.09 with ≥3 plain strokes' },
      rules: { zh: '卷值 ×1.06；本卷平笔 ≥3 时改为 ×1.09。', en: 'Value ×1.06; with ≥3 plain strokes this paper ×1.09.' },
      condition: { zh: '平笔次数。', en: 'Plain-stroke count.' },
      value: 1.06, valueRange: [1.06, 1.09],
      archetypes: ['平笔蓄势流'], synergy: ['qianziwen', 'tong-zhenzhi', 'xi-chenyu'],
      effects: [
        { trigger: 'onReviewDraw', op: 'valueMult', value: 1.06 },
        { trigger: 'onReviewDraw', op: 'valueMult', value: 1.09, cond: { holdsAtLeast: 3 }, override: true },
      ],
      source: '', sourceIds: [],
      history: H('合理推演', [], '文评语汇；数值 🔵 游戏化。', 'Critical vocabulary; values are game conventions.'),
    },
    /* ======================================================================
     * POSITIVE · UTILITY (4) — weight 6/6/5/5
     * ==================================================================== */
    {
      id: 'jianzhen', name: { zh: '缜密', en: 'Meticulous' }, rarity: 'common', tone: 'positive', type: 'utility', pool: 'positive', weight: 6,
      summary: { zh: '文思 +2；卷阶 ≥8 再 +1', en: 'Wensi +2; +1 more at tier ≥8' },
      rules: { zh: '文思 +2；本卷卷阶 ≥8 时再 +1（合计 +3）。', en: 'Wensi +2; if this paper’s tier ≥8, +1 more (+3 total).' },
      condition: { zh: '卷阶；文思。', en: 'Paper tier; wensi.' },
      value: { wensi: 2 },
      archetypes: ['工笔稳卷', '文思入神流'], synergy: ['shichuan-piyu', 'moquan-yan', 'zhong-jingyi'],
      effects: [
        { trigger: 'onReviewDraw', op: 'wensiAdd', value: 2 },
        { trigger: 'onReviewDraw', op: 'wensiAdd', value: 1, cond: { levelAtLeast: 8 } },
      ],
      source: '', sourceIds: [],
      history: H('合理推演', [], '文评语汇；数值 🔵 游戏化。', 'Critical vocabulary; values are game conventions.'),
    },
    {
      id: 'qingtong', name: { zh: '清通', en: 'Clear and Fluent' }, rarity: 'common', tone: 'positive', type: 'utility', pool: 'positive', weight: 6,
      summary: { zh: '灯温 +8；本卷无败笔再 +4', en: 'Lamp +8; +4 more with no slips' },
      rules: { zh: '灯温 +8；本卷无败笔再 +4（合计 +12）。', en: 'Lamp +8; if this paper has no slip, +4 more (+12 total).' },
      condition: { zh: '败笔次数；灯温。', en: 'Slip count; lamp.' },
      value: { lamp: 8 },
      archetypes: ['通用', '灯温流'], synergy: ['haoshe-deng', 'beiyong-zhu', 'zhujian'],
      effects: [
        { trigger: 'onReviewDraw', op: 'lampAdd', value: 8 },
        { trigger: 'onReviewDraw', op: 'lampAdd', value: 4, cond: { noDamage: true } },
      ],
      source: '', sourceIds: [],
      history: H('合理推演', [], '文评语汇；数值 🔵 游戏化。', 'Critical vocabulary; values are game conventions.'),
    },
    {
      id: 'hanchang', name: { zh: '酣畅', en: 'Fluent and Free' }, rarity: 'common', tone: 'positive', type: 'utility', pool: 'positive', weight: 5,
      summary: { zh: '文思 +1；下卷文思窗口 +1 助笔', en: 'Wensi +1; next paper’s surge window +1 stroke' },
      rules: { zh: '文思 +1；下卷文思窗口 +1 助笔（仅下卷首次入神，不叠加）。', en: 'Wensi +1; next paper’s surge window gains +1 stroke (first surge only, no stacking).' },
      condition: { zh: '文思；跨卷。', en: 'Wensi; carries to next paper.' },
      value: { wensi: 1, nextPaperWindowAdd: 1 },
      archetypes: ['文思入神流'], synergy: ['shichuan-piyu', 'ningshen-xiang', 'moquan-yan'],
      effects: [
        { trigger: 'onReviewDraw', op: 'wensiAdd', value: 1 },
        { trigger: 'onReviewDraw', op: 'nextPaperWindowAdd', value: 1, note: '下卷文思窗口 +1 助笔（仅下卷首次入神，不叠加）' },
      ],
      source: '', sourceIds: [],
      history: H('合理推演', [], '文评语汇；数值 🔵 游戏化。', 'Critical vocabulary; values are game conventions.'),
    },
    {
      id: 'boya', name: { zh: '博雅', en: 'Broad and Refined' }, rarity: 'common', tone: 'positive', type: 'utility', pool: 'positive', weight: 5,
      summary: { zh: '银两 +3；本场场额 +2%', en: 'Silver +3; this session’s quota +2%' },
      rules: { zh: '银两 +3；本场场额 +2%。', en: 'Silver +3; this session’s quota +2%.' },
      condition: { zh: '银两；场额。', en: 'Silver; quota.' },
      value: { silver: 3, quotaPct: 0.02 },
      archetypes: ['经济/换宝流', '通用'], synergy: ['yuanrong', 'jiu-shuxiang', 'yinpiao'],
      effects: [
        { trigger: 'onReviewDraw', op: 'silverAdd', value: 3 },
        { trigger: 'onReviewDraw', op: 'quotaAddPct', value: 0.02 },
      ],
      source: '', sourceIds: [],
      history: H('合理推演', [], '文评语汇；经济/场额 🔵 游戏化。', 'Critical vocabulary; silver and quota are game conventions.'),
    },
    /* ======================================================================
     * DOUBLE-EDGED (4) — weight 10 each
     * ==================================================================== */
    {
      id: 'jianshen', name: { zh: '艰深', en: 'Abstruse and Deep' }, rarity: 'fine', tone: 'mixed', type: 'double', pool: 'double', weight: 10,
      summary: { zh: '固定 +120；若本卷出现败笔改为 −60', en: 'Flat +120; becomes −60 if the paper has a slip' },
      rules: { zh: '固定 +120；若本卷出现败笔，改为 −60。提示：“若本卷出现败笔则反噬”。', en: 'Flat +120; if this paper has any slip, it becomes −60. Warning: “backfires if the paper has a slip”.' },
      condition: { zh: '败笔次数。', en: 'Slip count.' },
      value: 120, valueRange: [-60, 120],
      archetypes: ['行笔豪赌流', '文思入神流（高风险）'], synergy: ['xian-bi', 'guzhu-tie', 'jiuzhan'],
      effects: [
        { trigger: 'onReviewDraw', op: 'valueFlat', value: 120, cond: { noDamage: true }, note: '本卷无败笔：+120' },
        { trigger: 'onReviewDraw', op: 'valueFlat', value: -60, cond: { damagesAtLeast: 1 }, note: '本卷出现败笔：改为 −60' },
      ],
      source: '', sourceIds: [],
      history: H('合理推演', [], '文评语汇（艰深可指深奥，也可指晦涩）；数值 🔵 游戏化；提示“若本卷出现败笔则反噬”。', 'Critical vocabulary (can mean profound or obscure); values are game conventions; warning: backfires on a slip.'),
    },
    {
      id: 'kongling', name: { zh: '空灵', en: 'Ethereal' }, rarity: 'fine', tone: 'mixed', type: 'double', pool: 'double', weight: 10,
      summary: { zh: '文思 +3；卷值 ×0.94；有文思窗口则 ×1.06', en: 'Wensi +3; value ×0.94; ×1.06 if a surge window occurred' },
      rules: { zh: '文思 +3；本卷卷值 ×0.94；若本卷有文思窗口（R_ws 已计算）则改为 ×1.06。', en: 'Wensi +3; this paper’s value ×0.94; if the paper had a surge window (R_ws computed), it becomes ×1.06.' },
      condition: { zh: '本卷是否有文思窗口；文思。', en: 'Whether the paper had a surge window; wensi.' },
      value: 0.94, valueRange: [0.94, 1.06],
      archetypes: ['文思入神流'], synergy: ['shichuan-piyu', 'mohai', 'kuangcao-tie'],
      effects: [
        { trigger: 'onReviewDraw', op: 'wensiAdd', value: 3 },
        { trigger: 'onReviewDraw', op: 'valueMult', value: 0.94, cond: { hasWindow: false }, note: '本卷无文思窗口：×0.94' },
        { trigger: 'onReviewDraw', op: 'valueMult', value: 1.06, cond: { hasWindow: true }, override: true, note: '本卷有文思窗口：×1.06' },
      ],
      source: '', sourceIds: [],
      history: H('合理推演', [], '文评语汇；数值 🔵 游戏化。', 'Critical vocabulary; values are game conventions.'),
    },
    {
      id: 'fuhua', name: { zh: '浮华', en: 'Showy and Hollow' }, rarity: 'fine', tone: 'mixed', type: 'double', pool: 'double', weight: 10,
      summary: { zh: '卷值 ×1.10；重朴实/喜沉郁反噬 ×0.85；下卷首笔佳 −1 签', en: 'Value ×1.10; ×0.85 against plain/brooding examiners; next paper first stroke success −1' },
      rules: { zh: '卷值 ×1.10；遇「重朴实」或「喜沉郁」主考改为 ×0.85；下卷首笔佳笔 −1 签。提示：“遇重朴实/喜沉郁会反噬”。', en: 'Value ×1.10; against the plain-favouring or brooding-favouring examiner it becomes ×0.85; next paper’s first stroke success −1 slip. Warning: “backfires against plain/brooding examiners”.' },
      condition: { zh: '主考；跨卷。', en: 'Examiner; next paper.' },
      value: 1.1, valueRange: [0.85, 1.10],
      archetypes: ['行笔豪赌流', '通用（高风险）'], synergy: ['zhong-pushi', 'xi-chenyu', 'jiu-chengwen'],
      effects: [
        { trigger: 'onReviewDraw', op: 'valueMult', value: 1.1 },
        { trigger: 'onReviewDraw', op: 'valueMult', value: 0.85, cond: { examinerIn: ['zhong-pushi', 'xi-chenyu'] }, override: true, priority: 2, note: '遇重朴实/喜沉郁：反噬 ×0.85' },
        { trigger: 'onReviewDraw', op: 'nextPaperFirstStroke', bag: { success: -1 }, note: '下卷首笔佳笔 −1 签' },
      ],
      source: '', sourceIds: [],
      history: H('合理推演', [], '文评语汇（浮华常为贬义）；主考偏好 🔵 游戏化；提示“遇重朴实/喜沉郁会反噬”。', 'Critical vocabulary (showy is usually pejorative); examiner preferences are game conventions; warning: backfires against plain/brooding examiners.'),
    },
    {
      id: 'lengqiao', name: { zh: '冷峭', en: 'Cool and Austere' }, rarity: 'fine', tone: 'mixed', type: 'double', pool: 'double', weight: 10,
      summary: { zh: '固定 +100；本卷灯温曾 <30 则改为 +20', en: 'Flat +100; becomes +20 if the lamp ever fell below 30' },
      rules: { zh: '固定 +100；若本卷灯温曾 <30 则改为 +20。提示：“灯温全程 ≥30 才全额”。', en: 'Flat +100; if the lamp fell below 30 at any point this paper, it becomes +20. Warning: “full value only if the lamp stayed ≥30”.' },
      condition: { zh: '本卷灯温是否曾 <30。', en: 'Whether the lamp ever dropped below 30 this paper.' },
      value: 100, valueRange: [20, 100],
      archetypes: ['灯温流', '工笔稳卷'], synergy: ['haoshe-changmingdeng', 'nuan-yan', 'zhujian'],
      effects: [
        { trigger: 'onReviewDraw', op: 'valueFlat', value: 100, cond: { lampEverBelow30: false }, note: '灯温全程 ≥30：+100' },
        { trigger: 'onReviewDraw', op: 'valueFlat', value: 20, cond: { lampEverBelow30: true }, note: '灯温曾 <30：改为 +20' },
      ],
      source: '', sourceIds: [],
      history: H('合理推演', [], '文评语汇；数值 🔵 游戏化；提示“灯温全程 ≥30 才全额”。', 'Critical vocabulary; values are game conventions; warning: full value only if the lamp stayed ≥30.'),
    },
    /* ======================================================================
     * NEGATIVE (10) — weights 12/10/10/8/8/12/12/10/6/10 (total 98)
     * ==================================================================== */
    {
      id: 'kuse', name: { zh: '枯涩', en: 'Dry and Stiff' }, rarity: 'common', tone: 'negative', type: 'negative', pool: 'negative', weight: 12,
      summary: { zh: '固定 −70；本卷首次平笔不得文思', en: 'Flat −70; first plain stroke this paper gives no wensi' },
      rules: { zh: '固定 −70；本卷首次平笔不获得文思（近似：本卷有平笔则文思 −1）。', en: 'Flat −70; the first plain stroke this paper gives no wensi (approximation: −1 wensi if the paper has any plain stroke).' },
      condition: { zh: '平笔；文思。', en: 'Plain strokes; wensi.' },
      value: -70,
      archetypes: ['平笔流（负面）'], synergy: ['qianziwen', 'sujian', 'xi-mu'],
      effects: [
        { trigger: 'onReviewDraw', op: 'valueFlat', value: -70 },
        { trigger: 'onReviewDraw', op: 'wensiAdd', value: -1, cond: { holdsAtLeast: 1 }, note: '近似：本卷首次平笔不获得文思（有平笔则文思 −1）' },
      ],
      source: '', sourceIds: [],
      history: H('合理推演', [], '文评语汇；数值 🔵 游戏化。', 'Critical vocabulary; values are game conventions.'),
    },
    {
      id: 'banzhi', name: { zh: '板滞', en: 'Rigid and Stalled' }, rarity: 'common', tone: 'negative', type: 'negative', pool: 'negative', weight: 10,
      summary: { zh: '固定 −60；下卷首笔灯温 −5', en: 'Flat −60; next paper’s first stroke lamp −5' },
      rules: { zh: '固定 −60；下卷首笔灯温 −5（跨卷）。', en: 'Flat −60; next paper’s first stroke costs 5 extra lamp (carries over).' },
      condition: { zh: '跨卷；灯温。', en: 'Next paper; lamp.' },
      value: -60,
      archetypes: ['灯温流（负面）'], synergy: ['beiyong-zhu', 'haoshe-deng'],
      effects: [
        { trigger: 'onReviewDraw', op: 'valueFlat', value: -60 },
        { trigger: 'onReviewDraw', op: 'nextPaperFirstStroke', lamp: -5, note: '下卷首笔灯温 −5' },
      ],
      source: '', sourceIds: [],
      history: H('合理推演', [], '文评语汇；数值 🔵 游戏化。', 'Critical vocabulary; values are game conventions.'),
    },
    {
      id: 'zhili', name: { zh: '支离', en: 'Fragmented' }, rarity: 'common', tone: 'negative', type: 'negative', pool: 'negative', weight: 10,
      summary: { zh: '固定 −90；破卷被挡过则改为 −40', en: 'Flat −90; becomes −40 if a break was blocked' },
      rules: { zh: '固定 −90；若本卷曾“破卷被挡”（改判败笔/重抄）则改为 −40（与护卷流有“减伤”互动）。', en: 'Flat −90; if a break was blocked this paper (converted to a slip or recopy), it becomes −40 (a damage-reduction interaction with protection builds).' },
      condition: { zh: '本卷是否曾“破卷被挡”。', en: 'Whether a break was blocked this paper.' },
      value: -90, valueRange: [-90, -40],
      archetypes: ['护卷（减伤互动）'], synergy: ['jiuzhan', 'chengxin-zhi', 'zuchuan-jiuzhan', 'beigao-zhi'],
      effects: [
        { trigger: 'onReviewDraw', op: 'valueFlat', value: -90, cond: { breakBlocked: false } },
        { trigger: 'onReviewDraw', op: 'valueFlat', value: -40, cond: { breakBlocked: true }, note: '本卷曾“破卷被挡”：改为 −40' },
      ],
      source: '', sourceIds: [],
      history: H('合理推演', [], '文评语汇；数值 🔵 游戏化；与护卷流有减伤互动。', 'Critical vocabulary; values are game conventions; interacts with protection builds.'),
    },
    {
      id: 'daoxi', name: { zh: '蹈袭', en: 'Imitation' }, rarity: 'common', tone: 'negative', type: 'negative', pool: 'negative', weight: 8,
      summary: { zh: '固定 −110；本场用旧程文则 −180 且嫌疑 +1', en: 'Flat −110; −180 and suspicion +1 if old model essays were used' },
      rules: { zh: '固定 −110；若本场使用过「旧程文」则改为 −180 且嫌疑 +1。旧程文反噬。', en: 'Flat −110; if “Old Model Essays” was used this session, it becomes −180 and suspicion +1. Old-essay backfire.' },
      condition: { zh: '本场是否用过旧程文；嫌疑。', en: 'Whether old model essays were used this session; suspicion.' },
      value: -110, valueRange: [-180, -110],
      archetypes: ['旧程文反噬'], synergy: ['jiu-chengwen', 'chenfu', 'rizhilu'],
      effects: [
        { trigger: 'onReviewDraw', op: 'valueFlat', value: -110, cond: { usedOldModel: false } },
        { trigger: 'onReviewDraw', op: 'valueFlat', value: -180, cond: { usedOldModel: true }, note: '本场用旧程文：改为 −180' },
        { trigger: 'onReviewDraw', op: 'suspicionAdd', value: 1, cond: { usedOldModel: true }, note: '本场用旧程文：嫌疑 +1' },
      ],
      source: 'rizhilu', sourceIds: ['rizhilu'],
      history: H('有据', ['rizhilu'], '文评语汇 + 顾炎武批评拟题（日知录，rizhilu）；数值 🔵 游戏化；旧程文反噬。', 'Critical vocabulary plus Gu Yanwu’s critique of set-topic prediction (Rizhilu); values are game conventions; old-essay backfire.'),
    },
    {
      id: 'beiti', name: { zh: '背题', en: 'Off the Prompt' }, rarity: 'common', tone: 'negative', type: 'negative', pool: 'negative', weight: 8,
      summary: { zh: '固定 −120；本场场额 −3%', en: 'Flat −120; this session’s quota −3%' },
      rules: { zh: '固定 −120；本场场额 −3%。', en: 'Flat −120; this session’s quota −3%.' },
      condition: { zh: '场额。', en: 'Quota.' },
      value: -120,
      archetypes: ['通用（负面）'], synergy: ['boya', 'yuanrong'],
      effects: [
        { trigger: 'onReviewDraw', op: 'valueFlat', value: -120 },
        { trigger: 'onReviewDraw', op: 'quotaAddPct', value: -0.03 },
      ],
      source: '', sourceIds: [],
      history: H('合理推演', [], '文评语汇；场额 🔵 游戏化。', 'Critical vocabulary; quota is a game convention.'),
    },
    {
      id: 'weishi', name: { zh: '违式', en: 'Out of Form' }, rarity: 'common', tone: 'negative', type: 'negative', pool: 'negative', weight: 12,
      summary: { zh: '卷面受损；固定 −70；严苛/重工整改 −130', en: 'Paper damaged; flat −70; −130 against severe/neat examiners' },
      rules: { zh: '卷面受损；固定 −70；遇「严苛」或「重工整」主考改为 −130。', en: 'Paper damaged; flat −70; against the severe or neatness-prizing examiner it becomes −130.' },
      condition: { zh: '卷面；主考。', en: 'Paper; examiner.' },
      value: -70, valueRange: [-130, -70],
      archetypes: ['卷面（负面）'], synergy: ['hujuan-la', 'youzhi', 'gongzheng', 'yanke'],
      effects: [
        { trigger: 'onReviewDraw', op: 'paperDamage', value: 1, note: '卷面受损' },
        { trigger: 'onReviewDraw', op: 'valueFlat', value: -70, cond: { examinerNotIn: ['yanke', 'zhong-gongzheng'] } },
        { trigger: 'onReviewDraw', op: 'valueFlat', value: -130, cond: { examinerIn: ['yanke', 'zhong-gongzheng'] }, note: '遇严苛/重工整：改为 −130' },
      ],
      source: 'njiemuseum-shihua', sourceIds: ['njiemuseum-shihua', 'kechang-tiaoli'],
      history: H('有据', ['njiemuseum-shihua', 'kechang-tiaoli'], '科场制度用语（违式/失格违式；受卷核对）；《钦定科场条例》待核；数值 🔵 游戏化。', 'Examination-administration terms (out of form / disqualified for form; receiving officers’ checks); the regulations are pending verification; values are game conventions.'),
    },
    {
      id: 'wujuan', name: { zh: '污卷', en: 'Blotted Paper' }, rarity: 'common', tone: 'negative', type: 'negative', pool: 'negative', weight: 12,
      summary: { zh: '卷面受损；固定 −80；重工整改 −140', en: 'Paper damaged; flat −80; −140 against neatness-prizing examiner' },
      rules: { zh: '卷面受损；固定 −80；遇「重工整」主考改为 −140。', en: 'Paper damaged; flat −80; against the neatness-prizing examiner it becomes −140.' },
      condition: { zh: '卷面；主考。', en: 'Paper; examiner.' },
      value: -80, valueRange: [-140, -80],
      archetypes: ['卷面（负面）'], synergy: ['hujuan-la', 'youzhi', 'gongzheng', 'zhong-gongzheng'],
      effects: [
        { trigger: 'onReviewDraw', op: 'paperDamage', value: 1, note: '卷面受损' },
        { trigger: 'onReviewDraw', op: 'valueFlat', value: -80, cond: { examinerNotIn: ['zhong-gongzheng'] } },
        { trigger: 'onReviewDraw', op: 'valueFlat', value: -140, cond: { examinerIn: ['zhong-gongzheng'] }, note: '遇重工整：改为 −140' },
      ],
      source: 'njiemuseum-shihua', sourceIds: ['njiemuseum-shihua', 'lin-zexu-rinwu'],
      history: H('有据', ['njiemuseum-shihua', 'lin-zexu-rinwu'], '受卷核对污卷/挖补有据；数值 🔵 游戏化。', 'Receiving officers’ checks for blots and patching are documented; values are game conventions.'),
    },
    {
      id: 'fanhui', name: { zh: '犯讳', en: 'Taboo Violation' }, rarity: 'common', tone: 'negative', type: 'negative', pool: 'negative', weight: 10,
      summary: { zh: '卷面受损；固定 −70；场额 −2%；严苛改 −120', en: 'Paper damaged; flat −70; quota −2%; −120 against severe examiner' },
      rules: { zh: '卷面受损；固定 −70；本场场额 −2%；遇「严苛」主考改为 −120。', en: 'Paper damaged; flat −70; this session’s quota −2%; against the severe examiner it becomes −120.' },
      condition: { zh: '卷面；主考；场额。', en: 'Paper; examiner; quota.' },
      value: -70, valueRange: [-120, -70],
      archetypes: ['卷面（负面）'], synergy: ['hujuan-la', 'youzhi', 'gongzheng', 'yanke'],
      effects: [
        { trigger: 'onReviewDraw', op: 'paperDamage', value: 1, note: '卷面受损' },
        { trigger: 'onReviewDraw', op: 'valueFlat', value: -70, cond: { examinerNotIn: ['yanke'] } },
        { trigger: 'onReviewDraw', op: 'valueFlat', value: -120, cond: { examinerIn: ['yanke'] }, note: '遇严苛：改为 −120' },
        { trigger: 'onReviewDraw', op: 'quotaAddPct', value: -0.02 },
      ],
      source: 'kechang-tiaoli', sourceIds: ['kechang-tiaoli'],
      history: H('有据', ['kechang-tiaoli'], '敬避庙讳/失格违式（《钦定科场条例》卷四十二，待核）；数值 🔵 游戏化；不写具体讳字，避免教条化。', 'Imperial naming taboos and form-based disqualification (the regulations are pending verification); values are game conventions; no specific taboo characters are listed, to avoid didacticism.'),
    },
    {
      id: 'yebai', name: { zh: '曳白', en: 'Blank Paper' }, rarity: 'common', tone: 'negative', type: 'negative', pool: 'negative', weight: 6,
      summary: { zh: '固定 −140；卷阶 ≤2 本卷不计入场额', en: 'Flat −140; at tier ≤2 the paper counts zero toward quota' },
      rules: { zh: '固定 −140；若本卷卷阶 ≤2，本卷不计入场额（记“曳白”）。低卷阶的致命负面，可用护卷/评点本规避。', en: 'Flat −140; if this paper’s tier ≤2, it counts zero toward quota (“blank paper”). A deadly low-tier penalty; protection or the annotated edition can avoid it.' },
      condition: { zh: '卷阶。', en: 'Paper tier.' },
      value: -140,
      archetypes: ['低卷阶（负面）'], synergy: ['pingdian-ben', 'zhuyi-diantou', 'jiuzhan'],
      effects: [
        { trigger: 'onReviewDraw', op: 'valueFlat', value: -140 },
        { trigger: 'onReviewDraw', op: 'zeroQuota', cond: { levelAtMost: 2 }, note: '卷阶 ≤2：本卷不计入场额（记“曳白”）' },
      ],
      source: 'lin-zexu-rinwu', sourceIds: ['lin-zexu-rinwu', 'njiemuseum-shihua'],
      history: H('有据', ['lin-zexu-rinwu', 'njiemuseum-shihua'], '曳白、不完卷、贴出（首场贴出 18 名皆曳白不完，lin-zexu-rinwu）；阈值 🔵 游戏化。', 'Blank and incomplete papers and posting-out (18 posted out in session one, all blank or incomplete); the threshold is a game convention.'),
    },
    {
      id: 'chenfu', name: { zh: '陈腐', en: 'Stale' }, rarity: 'common', tone: 'negative', type: 'negative', pool: 'negative', weight: 10,
      summary: { zh: '固定 −70；用旧程文则 −200；下卷首笔佳 −1 签', en: 'Flat −70; −200 if old model essays were used; next paper first stroke success −1' },
      rules: { zh: '固定 −70；若本场使用过「旧程文」则改为 −200；下卷首笔佳笔 −1 签。旧程文反噬。', en: 'Flat −70; if “Old Model Essays” was used this session it becomes −200; next paper’s first stroke success −1 slip. Old-essay backfire.' },
      condition: { zh: '旧程文；跨卷。', en: 'Old model essays; next paper.' },
      value: -70, valueRange: [-200, -70],
      archetypes: ['旧程文反噬'], synergy: ['jiu-chengwen', 'daoxi', 'rizhilu'],
      effects: [
        { trigger: 'onReviewDraw', op: 'valueFlat', value: -70, cond: { usedOldModel: false } },
        { trigger: 'onReviewDraw', op: 'valueFlat', value: -200, cond: { usedOldModel: true }, note: '本场用旧程文：改为 −200' },
        { trigger: 'onReviewDraw', op: 'nextPaperFirstStroke', bag: { success: -1 }, note: '下卷首笔佳笔 −1 签' },
      ],
      source: 'rizhilu', sourceIds: ['rizhilu'],
      history: H('有据', ['rizhilu'], '文评语汇 + 顾炎武批评拟题（日知录，rizhilu）；数值 🔵 游戏化；旧程文反噬。', 'Critical vocabulary plus Gu Yanwu’s critique of set-topic prediction (Rizhilu); values are game conventions; old-essay backfire.'),
    }
  );

  /* --------------------------------------------------------------------------
   * attach + draw rules + lookups + export
   * ------------------------------------------------------------------------ */
  function indexBy(arr) {
    var m = {};
    for (var i = 0; i < arr.length; i++) if (arr[i] && arr[i].id) m[arr[i].id] = arr[i];
    return m;
  }
  D.reviews = R;
  D.reviewById = indexBy(R);
  D.reviewDeclaration = REVIEW_DECLARATION;
  D.reviewsMeta = {
    version: '1.0.0',
    declaration: REVIEW_DECLARATION,
    counts: { total: 30, positive: 16, flat: 6, mult: 6, utility: 4, double: 4, negative: 10 },
    draw: {
      baseCount: 1, doubleChance: 0.2, maxPerPaper: 3,
      bonuses: { 'zhupi-bi': 1, 'pingdian-ben': 'negativeToPositive + positive +30%', 'zhuyi-diantou': 'forcePositive', 'luojuan-chaoben': 'nextSessionPositiveReview 1', 'pingdian-canye': 'reviewExtraPositive 1', 'jiu-chengwen': 'daoxi/chenfu weight ×3', 'jin-chenyu': 'weights ×1.8', 'zhong-pushi': 'weights ×1.6' },
      destroyedPaper: { utilityOnly: true, note: { zh: '毁卷抽到的卷评只结算功能型效果（灯温/文思/银两/场额/下卷增益）；卷值/倍率/负面卷面类作废，记入图鉴“残评”。', en: 'Affixes drawn on a ruined paper settle only utility effects (lamp/wensi/silver/quota/next-paper); value/multiplier/paper-damage parts are void and recorded as “broken readings” in the codex.' } },
      pools: { base: { positive: 0.65, double: 0.2, negative: 0.15 }, positiveWeights: { flat: 48, mult: 40, utility: 22 }, negativeTotalWeight: 98 },
      caps: { multPerPaper: 2, multTotal: 1.2, surgeChainTotal: 1.2, valueSoftCap: 4000, valueHardCap: 6000 },
      settlementOrder: { zh: '收笔/毁卷 → 抽卷评 → 卷评在卷值结算前生效：先算卷评乘区与固定加值，再按“乘区部分 + 固定加值之和”得出最终卷值（最低 0）；固定加值吃软上限。', en: 'Finish/ruin → draw affixes → affixes settle before value: compute the affix multiplier zone and flat bonuses, then final value = “multiplier part + flats” (min 0); flat bonuses count toward the soft cap.' },
    },
    sourceNote: { zh: '卷评借用传统文评/书评语汇与科场制度用语；均为游戏化评级，不是考官原话，不伪造朱批、不写成史料引文。', en: 'Affixes borrow classical critical vocabulary and examination-administration terms; all are game grading—not examiner words, not forged vermilion comments, not quotations.' },
  };
  if (typeof window !== 'undefined') window.KJ3Reviews = R;
});
