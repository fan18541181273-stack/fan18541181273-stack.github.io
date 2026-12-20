/* ============================================================================
 * 《科举模拟 / KEJU SIMULATOR》V3「灯下铸卷」— data/en.js
 * Owner: copywriter-en (task-51). English copy layer + terminology source of truth.
 *
 * HOW IT PLUGS IN (read from v3-ui.js / v3-main.js; do not invent another format):
 *   1) UI strings — T(zh, en) in en mode looks up window.KJ3En[zh] first (the ZH source
 *      string as key), then window.KJ3En[en], then falls back to `en`. So every key in
 *      UI_OVERRIDES below is the exact ZH source string from v3-ui.js / v3-main.js.
 *      strings.js (copywriter-zh) is the ZH source of truth; en.js mirrors it in EN.
 *   2) Data copy — world.js / relics.js / reviews.js / events.js hold {zh, en} objects
 *      (zh = source of truth). en.js loads AFTER them and BEFORE engine/UI, so it
 *      normalises every EN leaf in place at load time (KJ3Data / KJ3Relics / KJ3Events /
 *      KJ3Reviews share the same objects). This keeps all 72 trinkets, 30 review affixes,
 *      28 events, 4 profiles, 3 households, 7 patterns, 15 examiners, 13 endings on one
 *      glossary without touching the ZH data files.
 *   3) Glossary (full table + rationale in design/v3-copy-review-en.md):
 *        Paper / Paper tier / Paper value / stroke / Finish
 *        Vermilion slip (朱批签)
 *        Ruin (破卷) · Setback (败笔) · Hold (平笔) · Success (佳笔) · Stroke of Genius (神来之笔; short: Genius)
 *        Inspiration (文思) · Inspiration surge (文思泉涌) · brush multiplier (笔意倍率, r)
 *        surge multiplier (文思倍率, R_ws) · Gongbi (steady brush, 工笔) · Xingbi (swift brush, 行笔)
 *        Session quota (场额) · Signature paper (压卷) · Shortfall (欠额) · Burn for treasure (焚稿换宝)
 *        Trinket (文房/饰品) · Review affix (卷评; short: affix) · Paper pattern (卷式)
 *        Examiner (主考) · Forbidden item (禁物) · Lamp heat (灯温) · Rehearse? no — Practice bar (练习条)
 *        Reaction bar bands: Perfect (神来) · Great (妙笔) · Good (得中) · Edge (偏锋) · Miss (失手).
 *        Historical names: juren / jinshi / yijia / zhuangyuan / huishi-fail / xiangshi-fail.
 *
 * HARD RULES mirrored from the ZH source (do not soften in EN):
 *   - "Not a statistic or forecast": game conventions are labelled; 0.94% is an estimate,
 *     not a national average, not an individual probability, not your chance; never in the HUD.
 *   - No "you failed / too weak"; failure belongs to the institution, the odds and the days.
 *   - Women were excluded from the examinations; women appear only as mother / wife / sister
 *     ("a certain lady"); no female candidate, no cross-dressing plot.
 *   - Forbidden items are high-risk traps, never recommended; no operational cheating detail.
 *   - The palace examination ranks without eliminating; the Qing metropolitan stage is an
 *     institutional script; the record is silent on Qing metropolitan rates.
 *   - No knowledge/language quiz anywhere.
 * ========================================================================== */
(function (root) {
  'use strict';

  var En = root.KJ3En || (root.KJ3En = {});

  /* ==========================================================================
   * 1. UI overrides — key = ZH source string passed to T(zh, en) / TV(zh, en, vars).
   *    Only entries that differ from the UI's built-in EN fallback are listed.
   * ======================================================================== */
  var UI_OVERRIDES = {
    /* --- five vermilion slips (UI fallback said Break/Slip/Plain/Success/Great) --- */
    '佳': 'Success',
    '败 −1 阶 · 平 +1 文思 · 佳 +1 阶 · 神 +2 阶': 'Setback −1 tier · Hold +1 Inspiration · Success +1 tier · Stroke of Genius +2 tiers',
    '败 −1 阶 · 平 +0 · 佳 +1 阶 · 神 +2 阶': 'Setback −1 · Hold +0 · Success +1 · Stroke of Genius +2',
    '朱圈=佳 · 双圈=神 · 横线=平 · 斜笔=败 · 墨团=破': 'circle=Success · double=Genius · dash=Hold · slash=Setback · blot=Ruin',
    '若佳笔 → 卷值 {v}': 'If Success → value {v}',
    '神来 → {v}': 'Stroke of Genius → {v}',
    '神来 {n}': '{n} Stroke of Genius',
    '破卷：本卷毁，卷值作废；仍可开下一卷。': 'Ruin: this paper is void; you may start the next one.',
    '破卷：本卷毁（护卷可改判）': 'Ruin: paper destroyed (protection may convert)',
    '破卷：本卷卷值作废；仍可开下一卷或收场。': 'Ruined: value void; you may start the next paper or move on.',
    '破卷：本卷毁': 'Ruin: paper destroyed',
    '破卷：本卷毁，资格卷直接不过': 'Ruin: paper destroyed; qualifying fails',
    '文思窗口签袋（破卷已移除）': 'Surge bag (no Ruin)',

    /* --- brushwork: Gongbi (steady) / Xingbi (swift), short Gongbi / Xingbi --- */
    '工笔': 'Gongbi', '行笔': 'Xingbi',
    '工笔 · 稳': 'Gongbi · steady', '行笔 · 险': 'Xingbi · swift',
    '工笔签袋': 'Gongbi bag', '行笔签袋': 'Xingbi bag',
    '先选工笔（稳）或行笔（险）——开卷后整卷锁定。': 'Choose Gongbi (steady) or Xingbi (swift) first—locked for the whole paper.',
    '以工笔开卷（锁定）': 'Open with Gongbi (lock)', '以行笔开卷（锁定）': 'Open with Xingbi (lock)',
    '比较两套概率（工笔 / 行笔）': 'Compare both odds (Gongbi / Xingbi)',
    '先看主考与本场规则，再选工笔或行笔——开卷后整卷锁定，本卷剩余落笔都按这套签袋与消耗计算。': 'Read the examiner and session rules, then choose Gongbi or Xingbi—locked for the rest of this paper; every remaining stroke uses this bag and cost.',
    '看主考 → 选工笔/行笔（下方两套概率可对比）→ 按「开卷」锁定。': 'Read the examiner → choose Gongbi/Xingbi (compare both odds below) → press Open to lock.',
    '开卷选工笔 / 行笔；事件选项 1–3；结局后快捷': 'Choose Gongbi / Xingbi at open; event options 1–3',
    '破/败低、平笔多；灯温 −4、体力 −1 每笔': 'Low Ruin/Setback, many Hold strokes; lamp −4, body −1 per stroke',
    '低破卷、多平笔：先保场额，再谈上限。': 'Low Ruin, many Hold strokes: secure the quota first.',
    '多佳笔与神来、少平笔：冲高卷值，但更容易破卷。': 'More Successes and Stroke of Genius, fewer Holds: chase value, risk Ruin.',
    '低破卷、多平笔': 'Low Ruin, many Hold strokes',
    '多佳笔与神来、更容易破卷': 'More Successes and Stroke of Genius, easier to Ruin',
    '资格卷 3 笔，卷阶 ≥1 即过；未过即止步，不进入乡试。首局第一张卷首笔保底佳笔（教学）。': '3 strokes; tier ≥1 passes; otherwise the run ends here. First run: the first stroke of your first paper is guaranteed Success.',
    '每卷开卷时二选一：<b>工笔（稳）</b>或<b>行笔（险）</b>，整卷锁定。开卷前两套签袋概率都摆在你面前；选定后按「落笔」抽 1 张朱批签。</p><p>首局第一张卷（明：科考资格卷；清：乡试第 1 卷）的第 1 笔保底佳笔，不破卷、不败笔——先放心落一笔，感受卷阶与卷值的变化。</p>': 'At each paper you choose once: <b>Gongbi (steady)</b> or <b>Xingbi (swift)</b>, locked for the paper. Both slip-bag odds are shown before you commit; then press Stroke to draw one vermilion slip.</p><p>In your first run, stroke 1 of your first paper (Ming: the qualifying paper; Qing: provincial paper 1) is guaranteed Success—no Ruin, no Setback. Stroke once and watch paper tier and paper value move.',

    /* --- review affixes (卷评) — "Review affixes", short "affixes" --- */
    '每卷：选工笔/行笔 → 落笔抽签 → 文思满则反应条 → 收笔抽卷评': 'Each paper: choose Gongbi/Xingbi → stroke → surge bar when full → finish for review affixes',
    '本卷已写满；按「收笔」定稿并抽卷评。': 'The paper is full; press Finish to close it and draw review affixes.',
    '按「收笔」定稿并抽卷评。': 'Press Finish to close the paper and draw review affixes.',
    '收笔：本卷定稿，不可再落笔；抽 1–2 枚卷评': 'Finish: close the paper; draw 1–2 review affixes',
    '收笔（定稿 · 抽卷评）': 'Finish (close · draw review affixes)',
    '收笔 · 卷评与卷式': 'Closed · Review affixes & patterns',
    '卷评': 'Review affixes',
    '卷评卷式': 'Review affixes',
    '毁卷不计卷评；仅保留残评功能。': 'No review affixes on a ruined paper; only broken-reading utility effects apply.',
    '本卷未抽到卷评。': 'No review affix drawn for this paper.',
    '卷评 {n} 条 · 已见 {m} 条': '{n} review affixes · {m} seen',
    '文房 · 卷评 · 卷式 · 主考 · 事件 · 结局': 'Trinkets · review affixes · patterns · examiners · events · endings',
    '日志按时间顺序记录每笔签、反应、文房触发、卷评、场额与结局；结局页「查落卷」会按同样数据展开。': 'The log records every slip, reaction, trinket trigger, review affix, quota event and ending in order; the ending’s “papers” view unfolds the same data.',
    '逐卷 · 卷值、卷阶、卷评与压卷': 'Papers · value, tier, review affixes, signature',
    '本卷已定稿；看卷评、卷式与场额影响': 'Paper closed; read review affixes, patterns and quota impact',
    '本卷尚未落笔。落笔后这里会拆开每一笔：签、反应、文房、主考、卷阶、卷值。': 'No stroke yet. After each stroke this receipt breaks down the slip, reaction, trinkets, examiner, paper tier and paper value.',

    /* --- Inspiration surge & reaction-bar bands: Perfect / Great / Good / Edge / Miss --- */
    '失手 ×0.6': 'Miss ×0.6', '偏锋 ×1.0': 'Edge ×1.0', '得中 ×1.5': 'Good ×1.5',
    '妙笔 ×2.0': 'Great ×2.0', '神来 ×2.5': 'Perfect ×2.5',
    '文思倍率': 'Surge multiplier',
    '文思泉涌：落笔前先按反应条（第 {i}/{n} 助笔），停在朱心；失手不毁卷。': 'Inspiration surge: press the reaction bar before stroking ({i}/{n}); a miss never ruins the paper.',
    '文思满 10 点后，下一笔进入<b>文思泉涌</b>：连续 3 助笔，每笔先按反应条、再抽签（窗口内没有破卷）。指针单程扫过，按 空格 / 点击 / 触屏停在<b>朱心</b>：越靠中心，笔意倍率越高（神来 ×2.5 ～ 失手 ×0.6）。</p><p>失手不毁卷、不降阶，只降文思倍率。先在这里练两次，不计成绩；手感和误差可在设置里校准。</p>': 'When Inspiration reaches 10, the next stroke opens an <b>Inspiration surge</b>: 3 bonus strokes, each with the reaction bar first and then the slip (no Ruin inside the window). The pointer sweeps once; press Space / click / tap on the <b>vermilion heart</b>—the closer, the higher the <b>brush multiplier</b> (Perfect ×2.5 … Miss ×0.6).</p><p>A miss never ruins the paper or lowers the tier; it only lowers the <b>surge multiplier</b>. Practice twice here—it does not count—and calibrate in Settings if needed.',
    '卷值随佳笔/神来上涨，破卷则整卷作废。<b>收笔</b>随时可按：定稿后不可再落笔，并抽 1–2 枚卷评（固定加值或小倍率）。</p><p>每场 3 卷留 1 张<b>压卷</b>（不计场额），其余 2 卷合计要 ≥ <b>场额</b>（1,800 / 2,400 / 3,000）。顶部 HUD 永远告诉你还差多少、压卷不计。</p>': 'Paper value rises with Success and Stroke of Genius; a Ruin voids the whole paper. You may press <b>Finish</b> at any time: it closes the paper and draws 1–2 review affixes (flat bonuses or small multipliers).</p><p>Each session keeps one <b>signature paper</b> (excluded from the quota); the other two must total at least the <b>session quota</b> (1,800 / 2,400 / 3,000). The HUD always shows the gap and “signature excluded”.',
    '稳写辅助：反应条固定“得中”（文思倍率 ×1.375；殿试「搏」按得中计 d=5，「稳」仍 d=3）': 'Steady assist: the bar always settles as “Good” (surge multiplier 1.375; at the palace, Gamble counts as Good d=5; Steady stays d=3)',
    '自动落笔：不弹反应条，自动按“得中”结算': 'Auto stroke: skip the bar, settle as “Good”',
    '殿试只排名不黜落；辅助模式下「稳」仍 d = 3，「搏」按得中计 d = 5。': 'The palace ranks without eliminating; with assist, Steady stays d = 3 and Gamble counts as Good (d = 5).',
    '一次反应条（T=1.0s）：越靠朱心，d 越高；失手 d = 0，但不会把你踢出进士。': 'One reaction bar (T = 1.0s): closer to the centre means higher d; a Miss gives d = 0 but never removes your jinshi standing.',
    '选一种夜歇（安睡 / 研墨 / 批卷 / 通宵）；它会影响明早的体力、心神与文思。': 'Choose a night rest (sleep / grind ink / review papers / all-nighter); it shapes tomorrow’s body, mind and Inspiration.',
    '稳': 'Steady', '稳写 · 不求神来': 'Steady · no gamble', '稳 · 呈卷': 'Steady · present to the throne'
  };
  for (var uk in UI_OVERRIDES) { if (Object.prototype.hasOwnProperty.call(UI_OVERRIDES, uk)) En[uk] = UI_OVERRIDES[uk]; }

  /* ==========================================================================
   * 2. Data EN normaliser (runs in place on KJ3Data / KJ3World + aliases).
   *    The ZH sibling tells us which sense an English word has, so ordinary
   *    English ("break the rules", "a great name", "plain and solid") is never
   *    rewritten; only game terms in the equivalent ZH sense are.
   * ======================================================================== */
  var D = root.KJ3Data || root.KJ3World;

  /* Explicit per-item fixes (key = path[.field]#id, as walked below). */
  var DATA_OVERRIDES = {
    /* 素笺: "Plain Slip" would collide with 朱批签 (vermilion slip) */
    'relics.name#sujian': 'Plain Note',
    'relics.example#sujian': 'Inspiration 4 → 7 (base +1 + Plain Note +2); reaching 10 opens the window.',
    'relics.history.note#sujian': 'Plain note paper and draft paper; ordinary stationery knowledge; values are game conventions.',
    /* 单场 3 卷全神 */
    'achievements.name#all-great-session': 'All Three Papers: Stroke of Genius',
    /* brushwork labels */
    'labels.postures.gongbi': 'Gongbi (steady)',
    'labels.postures.gongbi.hint': 'Fewer Ruins and Setbacks, more Hold strokes; steady for quota',
    'labels.postures.xingbi': 'Xingbi (swift)',
    'labels.postures.xingbi.hint': 'More Successes and Stroke of Genius; more Ruins, Setbacks and lamp cost',
    /* five slips as the single source used by the HUD / tutorial / marks legend */
    'tickets.base.break.name#break': 'Ruin', 'tickets.base.break.short#break': 'Ruin',
    'tickets.base.damage.name#damage': 'Setback', 'tickets.base.damage.short#damage': 'Setback',
    'tickets.base.hold.name#hold': 'Hold', 'tickets.base.hold.short#hold': 'Hold',
    'tickets.base.success.name#success': 'Success', 'tickets.base.success.short#success': 'Success',
    'tickets.base.great.name#great': 'Stroke of Genius', 'tickets.base.great.short#great': 'Genius',
    /* examiner names: avoid repeating the same phrase as the title */
    'examiners.name#zhong-dianli': 'The Ornate Examiner',
    'examiners.name#zhong-pushi': 'The Plain-Style Examiner',
    'examiners.name#zhong-jingyi': 'The Classics Examiner',
    /* jinshi source card: replace the ZH term that leaked into EN */
    'endings.historyCard#jinshi': 'Since 1057 the palace examination has ranked without eliminating, and Ming and Qing followed suit. Three classes: the first class of three; the second grants “jinshi chushen” (jinshi by standing), the third “tong jinshi chushen” (jinshi of the same rank). Wu Zuchun placed 27th in the second class in 1877. For the Qing this is an institutional script with game checks; no “jinshi rate” is shown. Jinshi ≠ high office or life’s summit.',
    'endings.history.text#jinshi': 'Since 1057 the palace examination has ranked without eliminating, and Ming and Qing followed suit. Three classes: the first class of three; the second grants “jinshi chushen” (jinshi by standing), the third “tong jinshi chushen” (jinshi of the same rank). Wu Zuchun placed 27th in the second class in 1877. For the Qing this is an institutional script with game checks; no “jinshi rate” is shown. Jinshi ≠ high office or life’s summit.'
  };

  /* Phrases that must survive the term pass untouched (ordinary English or 签-sense). */
  var PROTECT = [
    /\bGreat Golden List\b/g,
    /\bgreat disease\b/g,
    /\bgreat name\b/g,
    /\b(?:break(?:s|ing)?)\s+(?:the\s+)?rules?\b/g,
    /\brule-breaking\b/g,
    /\bbreaks?\s+out\b/g,
    /\bbreak\s+the\s+mooncake\b/g,
    /\bbreak\s+the\s+cold\s+bun\b/g,
    /\bPlain and Archaic\b/g, /\bFavours the Plain\b/g, /\bPlain and Solid\b/g,
    /\bplain and solid\b/g, /\bplain depth\b/g, /\bplain\/brooding\b/g,
    /\bplain-favouring\b/g, /\bbrooding-favouring\b/g, /\bplain-archaic\b/g, /\bplain solidity\b/g,
    /\bbackfires against plain\b/g, /\bagainst plain\b/g,
    /\bPlain Slip\b/g, /\bPlain slips\b/g, /\bplain slip\b/g,
    /\b(?:success|great|vermilion|other|written|fortune|special|base|window|linked)\s+slips?\b/gi,
    /\b(?:Cinnabar|Turn-Back|Sheathed Tip|Linked Strokes|Changed|Ink-Blot|Secret Scroll|Calm Mind|Sealed|Blank|Great|Lucky|Extra-Stroke)\s+Slip\b/g,
    /\bslip\s+(?:bag|bags|tube|sequences?|by one step)\b/gi,
    /\b(?:success|great)\s*[−+\-]\s*\d+\s+slips?\b/gi,
    /\bnot the slip\b/g, /\bWind slips\b/g, /\bslip over\b/g, /\bthe slip of paper\b/g
  ];

  var pending = [];
  function normalise(en, zh, key) {
    if (Object.prototype.hasOwnProperty.call(DATA_OVERRIDES, key)) return DATA_OVERRIDES[key];
    var s = en;
    pending = [];
    var i;
    for (i = 0; i < PROTECT.length; i++) {
      s = s.replace(PROTECT[i], function (m) { pending.push(m); return '\u0001' + (pending.length - 1) + '\u0002'; });
    }
    /* 败笔 → Setback (protected 签-sense "slip" stays "slip") */
    if (/败/.test(zh)) {
      s = s.replace(/\bslips\b/g, 'Setbacks').replace(/\bSlips\b/g, 'Setbacks').replace(/\bslip\b/g, 'Setback').replace(/\bSlip\b/g, 'Setback');
    }
    /* 破卷 → Ruin */
    if (/破|毁|碎/.test(zh)) {
      s = s.replace(/\bbreaks\b/g, 'Ruins').replace(/\bBreaks\b/g, 'Ruins').replace(/\bbreak\b/g, 'Ruin').replace(/\bBreak\b/g, 'Ruin');
    }
    /* 平笔 → Hold */
    if (/平/.test(zh)) {
      s = s.replace(/\bplain\b/g, 'Hold').replace(/\bPlain\b/g, 'Hold');
    }
    /* 神来之笔 → Stroke of Genius */
    if (/神|佳|妙/.test(zh)) {
      s = s.replace(/≥3 greats/g, '≥3 Stroke of Genius strokes').replace(/\bgreats\b/g, 'Stroke of Genius').replace(/\bGreats\b/g, 'Stroke of Genius');
      s = s.replace(/\bgreat\b/g, 'Stroke of Genius').replace(/\bGreat\b/g, 'Stroke of Genius');
    }
    /* 佳笔 → Success (data never uses "success" in the general sense) */
    s = s.replace(/\bsuccesses\b/g, 'Successes').replace(/\bsuccess\b/g, 'Success');
    /* 文思 → Inspiration */
    s = s.replace(/\bWensi\b/g, 'Inspiration').replace(/\bwensi\b/g, 'Inspiration');
    /* 工笔 / 行笔 → Gongbi / Xingbi (only when the ZH says 工笔/行笔 or 工−/行−) */
    if (/工笔|工\s*[−\-]/.test(zh)) s = s.replace(/\bsteady-hand\b/g, 'Gongbi').replace(/\bsteady\b/g, 'Gongbi').replace(/\bSteady\b/g, 'Gongbi').replace(/\bSteady-hand\b/g, 'Gongbi');
    if (/行笔|行\s*[−\-]/.test(zh)) s = s.replace(/\bSwift-hand\b/g, 'Xingbi').replace(/\bSwift\b/g, 'Xingbi').replace(/\bswift-hand\b/g, 'Xingbi').replace(/\bswift\b/g, 'Xingbi');
    /* 遗物 → trinket (文房 is always "trinket" in EN) */
    s = s.replace(/\brelics\b/g, 'trinkets').replace(/\bRelics\b/g, 'Trinkets').replace(/\brelic\b/g, 'trinket').replace(/\bRelic\b/g, 'Trinket');
    /* paper-pattern rules open with "Triggers when/at", not "Holds" (avoid clashing with Hold 平笔) */
    if (/^patterns\.rules#/.test(key)) s = s.replace(/^Holds\b/, 'Triggers');
    /* restore protected phrases */
    s = s.replace(/\u0001(\d+)\u0002/g, function (_, n) { return pending[+n]; });
    /* ...then finish the protected slip phrases that still carry slip terms */
    s = s.replace(/\bgreat slips?\b/g, 'Stroke of Genius slips').replace(/\bsuccess slips?\b/g, 'Success slips');
    s = s.replace(/\bgreat (\+?\d+) slips?\b/g, 'Stroke of Genius $1 slips').replace(/\bsuccess (\+?\d+) slips?\b/g, 'Success $1 slips');
    s = s.replace(/\bsuccess ([−\-]\d+) slip\b/g, 'Success $1 slip').replace(/\bgreat ([−\-]\d+) slip\b/g, 'Stroke of Genius $1 slip');
    /* plain-style examiner shorthand */
    s = s.replace(/plain-favouring/g, 'Plain-Style').replace(/brooding-favouring/g, 'Brooding').replace(/plain\/brooding/g, 'Plain-Style/Brooding').replace(/against plain\b/g, 'against Plain-Style');
    return s;
  }

  function walk(node, path, id) {
    if (node == null || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (var a = 0; a < node.length; a++) walk(node[a], path, (node[a] && node[a].id) || id);
      return;
    }
    if (typeof node.zh === 'string' && typeof node.en === 'string') {
      var key = path + (id ? '#' + id : '');
      var next = normalise(node.en, node.zh, key);
      if (next !== node.en) node.en = next;
      return;
    }
    for (var k in node) {
      if (!Object.prototype.hasOwnProperty.call(node, k) || k === 'zh' || k === 'en') continue;
      walk(node[k], path ? path + '.' + k : k, node.id || id);
    }
  }

  if (D) {
    walk(D, '', '');
    /* keep aliases coherent (same objects, but refresh window handles if present) */
    if (root.KJ3Relics && D.relics) root.KJ3Relics = D.relics;
    if (root.KJ3Events && D.events) root.KJ3Events = D.events;
    if (root.KJ3Reviews && D.reviews) root.KJ3Reviews = D.reviews;
  }

  /* ==========================================================================
   * 3. Display vocabularies that data stores as ZH-only strings (relic tags,
   *    archetype chips, examiner "counter build" hints). UI pipes these through
   *    L(); we swap each string for a {zh, en} pair so ZH mode is unchanged.
   *    (Event tags are NOT touched: the engine matches events by tag.)
   * ======================================================================== */
  var TAG_EN = {
    '签袋': 'Slip bag', '工笔': 'Gongbi', '平笔': 'Hold', '行笔': 'Xingbi', '护卷': 'Paper protection',
    '灯温': 'Lamp', '经济': 'Silver', '体力': 'Body', '文思': 'Inspiration', '护心': 'Mind protection',
    '事件': 'Events', '通用': 'General', '心神': 'Mind', '清晰度': 'Clarity', '保底': 'Floor',
    '风险': 'Risk', '压卷': 'Signature', '卷评': 'Review affix', '起手': 'Opening', '反应': 'Reaction',
    '换宝': 'Burn for treasure', '重抄': 'Recopy', '爆发': 'Burst', '禁物': 'Forbidden', '赌': 'Gamble',
    '卷值': 'Paper value', '硬撑': 'Endurance', '双刃': 'Double-edged', '前 2 笔': 'First 2 strokes',
    '保险': 'Insurance', '卷面': 'Paper face', '笔数': 'Stroke count'
  };
  var ARCH_EN = {
    '签袋改造流': 'Bag engineering', '工笔稳卷': 'Steady Gongbi', '平笔蓄势流': 'Hold-charging',
    '护卷保底流': 'Protection floor', '灯温流': 'Lamp flow', '经济/换宝流': 'Silver / burn-for-treasure',
    '病中硬撑流': 'Enduring illness', '文思入神流': 'Inspiration surge', '心神流': 'Mind flow',
    '反禁物': 'Anti-forbidden', '卷面流': 'Paper face', '佳笔流': 'Success flow', '事件流': 'Event flow',
    '行笔豪赌流': 'Swift gamble', '新手友好': 'Beginner-friendly', '体力保底': 'Body floor',
    '经济流': 'Silver flow', '压卷/会试流': 'Signature / metropolitan', '卷评流': 'Affix flow',
    '起手流': 'Opening flow', '反应条': 'Reaction bar', '陷阱 · 不推荐': 'Trap · not recommended',
    '双刃': 'Double-edged', '旧程文/书肆流': 'Old essays / bookshop', '高卷阶': 'High tier',
    '收笔规划': 'Finish planning'
  };
  var BUILD_EN = {
    '行笔豪赌': 'Swift gamble', '文思流': 'Inspiration flow', '高卷阶爆发': 'High-tier burst',
    '灯温流': 'Lamp flow', '早收笔': 'Early finish', '高佳签': 'High Success count', '稳场额': 'Quota safety',
    '经济流': 'Silver flow', '平民寒素': 'Frugal commoner', '低银两 build': 'Low-silver build',
    '平笔流': 'Hold flow', '不碰禁物': 'No forbidden items', '持正路线': 'Clean route', '守规': 'Rule-abiding',
    '夜写 build': 'Night-writing build', '卷面完好链': 'Intact-paper chain',
    '平笔/工笔/护卷流': 'Hold / Gongbi / protection', '收笔纪律': 'Finish discipline',
    '工笔稳卷': 'Steady Gongbi', '护卷流': 'Protection flow', '文思入神流': 'Inspiration surge flow',
    '行笔流': 'Swift flow', '平笔蓄势流': 'Hold-charging', '卷评流': 'Affix flow',
    '压卷/会试流': 'Signature / metropolitan', '起手流': 'Opening flow', '高卷阶': 'High tier',
    '反应条': 'Reaction bar', '佳笔流': 'Success flow', '事件流': 'Event flow', '体力保底': 'Body floor',
    '心神流': 'Mind flow', '反禁物': 'Anti-forbidden', '旧程文/书肆流': 'Old essays / bookshop',
    '陷阱 · 不推荐': 'Trap · not recommended', '双刃': 'Double-edged', '签袋改造流': 'Bag engineering',
    '护卷保底流': 'Protection floor', '经济/换宝流': 'Silver / burn-for-treasure', '病中硬撑流': 'Enduring illness',
    '新手友好': 'Beginner-friendly', '江南给烛': 'Jiangnan candle allowance', '朱丝栏': 'Red-ruled grid paper', '短笔数': 'Fewer strokes'
  };
  function zhToEnMaps() {
    var m = {};
    function add(arr) {
      if (!Array.isArray(arr)) return;
      for (var j = 0; j < arr.length; j++) {
        var it = arr[j];
        if (it && it.name && typeof it.name.zh === 'string' && typeof it.name.en === 'string' && it.name.zh && it.name.en) m[it.name.zh] = it.name.en;
      }
    }
    add(D.relics); add(D.reviews); add(D.patterns); add(D.profiles); add(D.families); add(D.examiners);
    return m;
  }
  function localiseChips(list, map, names) {
    if (!Array.isArray(list)) return list;
    var out = [];
    for (var j = 0; j < list.length; j++) {
      var x = list[j];
      if (x && typeof x === 'object') { out.push(x); continue; }
      if (typeof x !== 'string') { out.push(x); continue; }
      var en = map[x] || (names && names[x]) || x;
      out.push({ zh: x, en: en });
    }
    return out;
  }
  (function () {
    if (!D) return;
    var names = zhToEnMaps();
    var r, j;
    if (Array.isArray(D.relics)) {
      for (j = 0; j < D.relics.length; j++) {
        r = D.relics[j];
        if (r.tags) r.tags = localiseChips(r.tags, TAG_EN, names);
        if (r.archetypes) r.archetypes = localiseChips(r.archetypes, ARCH_EN, names);
      }
    }
    if (Array.isArray(D.examiners)) {
      for (j = 0; j < D.examiners.length; j++) {
        r = D.examiners[j];
        if (r.counterBuilds) r.counterBuilds = localiseChips(r.counterBuilds, BUILD_EN, names);
      }
    }
  })();

  if (typeof module !== 'undefined' && module.exports) module.exports = En;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
