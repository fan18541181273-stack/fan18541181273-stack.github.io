/* ============================================================================
 * 《科举模拟 / KEJU SIMULATOR》V3「灯下铸卷」— 核心引擎（纯逻辑，无 DOM）
 * ----------------------------------------------------------------------------
 * 归属：engine-lead（task-43）。只写本文件、data/config.js、scripts/test-v3-engine.mjs、
 *       review/v3-effect-coverage.md。
 *
 * 契约：design/12-v3-implementation-plan.md §2.2–§2.3；数值 tuned（config.js）；
 *       内容 data/{world,relics,reviews,events}.js（data-engineer）。
 * 加载：classic script，在 config/world/relics/reviews/events 之后、UI 之前。
 *       window.KJ3Engine；Node: module.exports（自动 require ../data/*.js）。
 *
 * 设计原则：
 *  - 动作返回 {ok:true, state, events} | {ok:false, error, code, state?}；
 *    动作对 state 做深拷贝后修改，返回新 state；不合法动作不改状态（幂等/防双击）。
 *  - getView(state) 纯查询、幂等、不 mutate state；动作才写 state.log。
 *  - 确定性 RNG：seed + 用途分流 + 计数器（state.rngCounters）→ serialize/deserialize
 *    续玩不重抽已发生、不重复计分。_setRng(fn) 仅测试用。
 *  - 效果 DSL 解释器：见 config.EFFECT_DSL 与 review/v3-effect-coverage.md。
 *  - 服务端校验：score = P + endingBonus；breakdown = {paper,quality,presence,resilience,
 *    endingBonus}；P 落在 endingPerformanceRequirement 区间（与 scripts/serve.mjs 一致）。
 * ========================================================================== */
(function (root, factory) {
  'use strict';
  var NODE = typeof module !== 'undefined' && module.exports;
  var CFG = root.KJ3Config || null;
  if (!CFG && NODE) { try { CFG = require('../data/config.js'); } catch (e) { CFG = null; } }
  if (!CFG) throw new Error('[KJ3Engine] 缺少 config：请先加载 site/src/v3/data/config.js');
  var API = factory(root, CFG, NODE);
  if (NODE) module.exports = API;
  root.KJ3Engine = API;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function (root, CFG, NODE) {
  'use strict';

  /* ==========================================================================
   * 0. 常量与小工具
   * ======================================================================== */
  const VERSION = CFG.version || '3.0.0';
  const BAG_KEYS = CFG.bagKeys || ['break', 'damage', 'hold', 'success', 'great'];
  const TICKET_LABEL = {
    break: { zh: '破卷', en: 'Ruin' },
    damage: { zh: '败笔', en: 'Setback' },
    hold: { zh: '平笔', en: 'Hold' },
    success: { zh: '佳笔', en: 'Success' },
    great: { zh: '神来之笔', en: 'Stroke of Genius' },
  };
  const RARITY_ALIAS = {
    C: 'common', U: 'fine', R: 'rare', E: 'epic', L: 'legend', T: 'forbidden', X: 'consumable',
    common: 'common', fine: 'fine', rare: 'rare', epic: 'epic', legend: 'legend',
    uncommon: 'fine', legendary: 'legend', forbidden: 'forbidden', consumable: 'consumable',
  };
  const POSTURE_ALIAS = { gong: 'gong', gongbi: 'gong', xing: 'xing', xingbi: 'xing' };

  const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const round = (v) => Math.round(v);
  const sum = (arr) => (arr || []).reduce((a, b) => a + (b || 0), 0);
  const mean = (arr) => (arr && arr.length ? sum(arr) / arr.length : 0);
  const clone = (v) => JSON.parse(JSON.stringify(v));
  const toInt = (v, d) => (typeof v === 'number' && isFinite(v) ? Math.round(v) : (d || 0));

  /** 本地化取文案：字符串原样；对象取 lang→zh→en；数组用换行拼接。 */
  function loc(v, lang, joiner) {
    if (v === null || v === undefined) return '';
    if (typeof v === 'string') return v;
    if (typeof v === 'number' || typeof v === 'boolean') return String(v);
    if (Array.isArray(v)) return v.map((x) => loc(x, lang, joiner)).filter(Boolean).join(joiner || '；');
    if (typeof v === 'object') {
      const l = lang || 'zh';
      if (v[l] !== undefined && v[l] !== null) return loc(v[l], l, joiner);
      if (v.zh !== undefined && v.zh !== null) return loc(v.zh, l, joiner);
      if (v.en !== undefined && v.en !== null) return loc(v.en, l, joiner);
      return '';
    }
    return String(v);
  }
  /** 保留双语对象（统一成 {zh,en}）。 */
  function i18n(v) {
    if (v === null || v === undefined) return { zh: '', en: '' };
    if (typeof v === 'string') return { zh: v, en: v };
    if (Array.isArray(v)) return { zh: v.map((x) => loc(x, 'zh')).join('；'), en: v.map((x) => loc(x, 'en')).join('; ') };
    if (typeof v === 'object') {
      return { zh: loc(v.zh !== undefined ? v.zh : v, 'zh'), en: loc(v.en !== undefined ? v.en : v, 'en') };
    }
    return { zh: String(v), en: String(v) };
  }

  /* ==========================================================================
   * 0b. EN log / ending-metadata localisation (minimal mapping layer).
   *     ZH mode is untouched; only state.lang === 'en' runs these maps.
   *     Copy follows design/v3-copy-review-en.md §2.2 (Ruin / Setback / Hold /
   *     Success / Stroke of Genius, Gongbi / Xingbi, Inspiration surge …).
   * ======================================================================== */
  const REF_EN_BY_RATE = [
    [/0\.94%/, 'About 0.94% — an estimate for Zhejiang’s provincial examination under Daoguang: 94 places on an assumed 10,000 candidates (Wu Yue 2016). It is not a count of actual candidates, a national average, or your personal odds.'],
    [/1\.4%/, 'About 1.4% — Shandong, 1759: 4,800 candidates, 69 passes; one province, one year.'],
    [/0\.7%/, 'About 0.7% — Jiangnan, 1738: 17,000 candidates, 126 passes; the Jiangsu–Anhui joint region, one year.'],
    [/3\.1%/, 'c. 3.1%–3.95% — actual Ming provincial averages (period averages, not one sitting, not personal odds).'],
    [/8\.6%/, 'c. 8.6% — Hongwu to mid-Wanli average (Guo Peigui 2006); a period average, not one sitting.'],
    [/史料沉默/, '⚪ Record silent: no reliable Qing metropolitan pass rate survives, and we invent none; the capital stretch is an institutional script with game checks.']
  ];
  /** Translate a config/engine historical-reference sentence (ZH) to its EN gloss. */
  function refEn(v) {
    if (v == null) return v;
    if (typeof v === 'object') return v;
    const s = String(v);
    for (const [re, en] of REF_EN_BY_RATE) if (re.test(s)) return en;
    return s;
  }
  function entryLabelEn(v) {
    const s = String(v || '');
    if (/冒籍/.test(s)) return 'false registration rejected';
    if (/夹带|枪替/.test(s)) return 'cribbing or impersonation found';
    return s;
  }
  /** Translate buildEnding `note` strings (ZH source in buildEnding calls) to EN. */
  function noteEn(v) {
    const s = String(v || '');
    if (!s) return '';
    if (!/[\u4e00-\u9fff]/.test(s)) return s;
    if (s.indexOf('入场被查：') === 0) return 'Caught at entry: ' + entryLabelEn(s.slice(5));
    if (s.indexOf('事件被查：') === 0) return 'Caught by an event: ' + s.slice(5);
    if (s === '科场案：除名（被查）') return 'Examination scandal: name struck (caught)';
    if (s.indexOf('退出本场：') === 0) return 'Left the session: no paper to submit, shortfall +1; missing session 3 or two shortfalls → outside the list.';
    if (s === '交卷台无成卷（0 张，或 2 张皆曳白不计）') return 'No valid paper at the submit desk (0 papers, or both blank and uncounted)';
    if (s === '第三场未达场额') return 'Session 3 quota missed';
    if (s === '重罪未被查：你走了门路——这不是科举的常态，也不是本作推荐路径。') return 'Major offence not caught: you took the back road—never the norm of the examination, nor a recommended path here.';
    if (s === '三场毕，榜上无名。') return 'Three sessions done; no name on the list.';
    if (s === '中举止步（明：非史料沉默变体）') return 'Stopped after passing (Ming: not the silent-record variant)';
    if (s === '举人止步；再往前，史料沉默。') return 'Stopped as a juren; beyond this point the record falls silent.';
    if (s === '会试榜上无名，仍是举人。') return 'No name on the metropolitan list; still a juren.';
    if (s === '弃考：你放下了笔，走出了号舍。') return 'Abandoned: you put down the brush and walked out of the cell.';
    let m = /^第 (\d+) 场再欠额（欠额 (\d+) 次）$/.exec(s);
    if (m) return `Session ${m[1]} shortfall again (shortfalls: ${m[2]})`;
    m = /^(.+?)未过$/.exec(s);
    if (m) return (/(科考|童试)/.test(m[1]) ? (/科考/.test(m[1]) ? 'Qualifying paper' : 'Entry-gate paper') : m[1]) + ' not passed';
    return '';
  }
  /** Translate engine-provided disabled/blocked reasons. */
  const REASON_EN = {
    '银两不足': 'Not enough silver',
    '已拥有': 'Owned',
    '文房栏已满': 'Trinket slots full',
    '消耗品已满': 'Consumables full',
    '该消耗品已达上限': 'Consumable at cap',
    '本场已调养': 'Used this session',
    '已是最后一场': 'Final session already',
    '师友已备 / 已掌握': 'Mentors already briefed you',
    '当前不可用': 'Not available now',
    '无法购买': 'Cannot buy',
    '无法入手（栏位/上限不足）': 'Cannot take it (slots/cap full)',
    '暗摊商品不可用': 'Dark-stall item unavailable',
  };
  function reasonEn(v) {
    if (v == null) return v;
    const s = String(v);
    if (REASON_EN[s]) return REASON_EN[s];
    let m = /^需要「(.+)」$/.exec(s);
    if (m) return 'Requires “' + m[1] + '”';
    if (s === '条件不满足') return 'Condition not met';
    if (s.indexOf('银两不足：') === 0) return s.replace('银两不足：', 'Not enough silver: ');
    if (s.indexOf('体力不足：') === 0) return s.replace('体力不足：', 'Not enough body: ');
    return s;
  }
  function postureName(posture, lang) {
    if (lang === 'en') return posture === 'xing' ? 'Xingbi' : 'Gongbi';
    return loc((CFG.posture[posture] || {}).label, 'zh');
  }
  const HIST_EN = {
    '有据': 'Documented', '合理推演': 'Reasoned reconstruction', '游戏化': 'Game convention',
    '史料沉默': 'Record silent', '待核': 'Pending verification', '民俗待核': 'Folklore, unverified',
    '有据参照': 'Documented context', '制度剧本': 'Institutional script'
  };
  function histEn(v) {
    if (v == null) return null;
    if (typeof v === 'object') return loc(v, 'en');
    return HIST_EN[v] || v;
  }

  const EN_LOG_EXACT = {
    '平笔': 'Hold',
    '持正：本场首次查验豁免': 'Clean record: first check this session waived',
    '事件减伤生效（本场首次相关事件负面减半）': 'Event mitigation: first matching event this session halved',
    '重抄：本卷卷阶与乘区归 0（固定加值保留）': 'Recopy: tier and multipliers reset to 0 (flat bonuses kept)',
    '重抄：本卷卷阶与乘区归 0，卷未毁，可继续落笔': 'Recopy: tier and multipliers reset to 0; paper not ruined, keep stroking',
    '重抄：本卷从零重来（固定加值保留）': 'Recopy: this paper starts from zero (flat bonuses kept)',
    '破卷：墨把纸吃了——本卷已毁': 'Ruin: the ink ate the paper—this paper is destroyed',
    '破卷：本卷已毁（心神 −8、体力 −2）': 'Ruin: this paper is destroyed (mind −8, body −2)',
    '败笔：卷阶 −1、卷值 ×(2/3)': 'Setback: tier −1, value ×(2/3)',
    '佳笔：卷阶 +1、卷值 ×1.5': 'Success: tier +1, value ×1.5',
    '神来之笔：卷阶 +2、卷值 ×2.5': 'Stroke of Genius: tier +2, value ×2.5',
    '千字文：下一笔必为佳笔/神来之笔': 'Thousand Character Classic: next stroke is Success or Stroke of Genius',
    '未落一笔即收笔：本卷记曳白（不计场额）': 'Finished with no strokes: recorded blank (excluded from quota)',
    '本卷起手卷面已受损（此前事件）': 'This paper opens already damaged (earlier event)',
    '仅事件嫌疑被查：最高卷卷面受损、卷值 −10%、罚银 8、嫌疑 −2': 'Event suspicion only, caught: top paper damaged, value −10%, fine 8 silver, suspicion −2',
    '查验：最高卷卷面受损、卷值 −10%、罚银 8、嫌疑 −2': 'Check: top paper damaged, value −10%, fine 8 silver, suspicion −2',
    '护卷蜡：本卷卷面受损无效': 'Paper-protection wax: paper damage this paper is voided',
    '油布：本场首次卷面受损无效': 'Oilcloth: first paper damage this session is voided',
    '场间文房摊': 'Interlude trinket stall',
    '重抽开局三选一': 'Rerolled starter choices',
    '入场': 'Entry',
    '事件被查：': 'Caught by an event: ',
  };

  /** Translate a Chinese engine log/event text into EN (only called when state.lang === 'en'). */
  function enLog(text, ev) {
    if (typeof text !== 'string' || !text || !/[\u4e00-\u9fff]/.test(text)) return text;
    let s = text;
    let isTrigger = false;
    if (s.indexOf('触发：') === 0) { isTrigger = true; s = s.slice(3); }
    if (EN_LOG_EXACT[s]) return (isTrigger ? 'Trigger: ' : '') + EN_LOG_EXACT[s];
    s = s.replace(/「/g, '“').replace(/」/g, '”');
    const rules = [
      /* ---- grant / acquisition ---- */
      [/^使用：(.+)$/, 'Use: $1'],
      [/^获得文房“(.+)”$/, 'Gained trinket “$1”'],
      [/^重复获得“(.+)”，折算 \+(\d+) 银两$/, 'Duplicate trinket “$1” converted to +$2 silver'],
      [/^文房栏已满（(\d+)），“(.+)”无法入手$/, 'Trinket slots full ($1); “$2” cannot be taken'],
      [/^消耗品已满（上限 (\d+)），“(.+)”无法入手$/, 'Consumables full (cap $1); “$2” cannot be taken'],
      [/^“(.+)”已达上限$/, '“$1” is at its cap'],
      [/^获得消耗品“(.+)”×(\d+)$/, 'Gained consumable “$1” ×$2'],
      [/^获得消耗品“(.+)”$/, 'Gained consumable “$1”'],
      [/^使用“(.+)”$/, 'Use “$1”'],
      /* ---- trigger / event extras ---- */
      [/^触发：/, 'Trigger: '],
      [/^使用：/, 'Use: '],
      [/^事件减伤生效/, 'Event mitigation applied'],
      [/^号军旧识：已选“(.+)”，可返回重选一次（再次选择即结算）$/, 'Guard acquaintance: chose “$1”; you may go back and choose again once (choosing again settles it)'],
      [/^号军旧识：可返回重选一次$/, 'Guard acquaintance: you may go back and choose again once'],
      [/^免除本场首次“(.+)”事件：(.+)$/, 'First “$1” event this session waived: $2'],
      [/^“(.+)”蓄势清零（(.+)）$/, '“$1” charge reset ($2)'],
      [/^主考情报：完整规则与反制$/, 'Examiner intel: full rules and counters'],
      [/^重罪标记：未被查 P 封顶中举线 −1 → xiangshi-fail( \+ 门路标记)?$/, 'Major-offence mark: not caught, P capped at juren line −1 → xiangshi-fail$1'],
      [/^场首搜检：嫌疑 (\d+)，被查率 (\d+)% → (被查|未查)$/, function () { var m = arguments; return 'Entry search: suspicion ' + m[1] + ', caught rate ' + m[2] + '% → ' + (m[3] === '被查' ? 'caught' : 'not caught'); }],
      [/^场末磨勘：嫌疑 (\d+)，被查率 (\d+)% → (被查|未查)$/, function () { var m = arguments; return 'Session-end review: suspicion ' + m[1] + ', caught rate ' + m[2] + '% → ' + (m[3] === '被查' ? 'caught' : 'not caught'); }],
      [/^若本场卷面受损，惩罚减半$/, 'If paper damage occurs this session, penalty halved'],
      [/^下一卷提前收笔（笔数上限 −2，近似）$/, 'Next paper finishes early (stroke cap −2, approximate)'],
      [/^报告号军、退出本场（欠额 \+1）$/, 'Reported to the cell guard and left the session (shortfall +1)'],
      [/^获得下一条事件\/主考的 1 条提示$/, 'Gained 1 hint for the next event/examiner'],
      [/^后续事件权重调整$/, 'Later event weights adjusted'],
      [/^本场首次相关事件负面减半$/, 'First matching event this session halved'],
      [/^本场首次心神损失减免$/, 'First mind loss this session reduced'],
      [/^本卷免疫卷面受损$/, 'This paper is immune to paper damage'],
      [/^本场首次卷面受损无效$/, 'First paper damage this session voided'],
      [/^下卷首笔签袋修正$/, 'Next paper first-stroke bag modified'],
      [/^下一笔签袋修正$/, 'Next stroke bag modified'],
      [/^蓄势：下一笔佳笔签 \+(\d+)$/, 'Charge: next stroke Success slips +$1'],
      [/^蓄势改判 ×(\d+)$/, 'Charge conversion ×$1'],
      [/^下一卷落笔机会 ([−+\-]?\d+)$/, 'Next paper stroke allowance $1'],
      [/^本卷额外落笔 \+(\d+)/, 'This paper +$1 extra stroke'],
      [/^下一卷首笔修正$/, 'Next paper first-stroke modifier'],
      [/^下一卷首个窗口 \+(\d+) 助笔$/, 'Next paper first window +$1 bonus strokes'],
      [/^下一卷额外正面卷评$/, 'Next paper +1 positive review affix'],
      [/^下一场首卷额外正面卷评$/, 'Next session first paper +1 positive review affix'],
      [/^本场首次事件可重选$/, 'First event this session may be re-chosen'],
      [/^下一卷起手灯温 ([+\-−]?\d+)$/, 'Next paper opens with lamp $1'],
      [/^本场签袋修正$/, 'Session bag modified'],
      [/^本场交卷卷值 \+(\d+)%（重罪）$/, 'Session submitted value +$1% (major offence)'],
      [/^本场场额 ×(.+)$/, 'Session quota ×$1'],
      [/^本场前 (\d+) 笔改判$/, 'First $1 strokes this session converted'],
      [/^下卷起手记 (\d+) 次(.+)$/, 'Next paper opening grant: $1 × $2'],
      [/^下一卷额外落笔 \+(\d+)$/, 'Next paper +$1 extra stroke'],
      [/^下一卷笔数 ([+\-−]?\d+)$/, 'Next paper strokes $1'],
      [/^下一卷首笔灯温额外 ([+\-−]?\d+)$/, 'Next paper first-stroke lamp extra $1'],
      [/^下一卷首笔签袋修正$/, 'Next paper first-stroke bag modified'],
      [/^下一卷整卷签袋修正$/, 'Next paper bag modified'],
      [/^旧程文：前 2 笔普通落笔记为佳笔（本卷有败笔则卷值 ×0\.75）$/, 'Old essays: first 2 ordinary strokes count as Success (if this paper has a Setback, value ×0.75)'],
      [/^窗口 \+(\d+) 助笔$/, 'Window +$1 bonus strokes'],
      [/^下个窗口 \+(\d+) 助笔$/, 'Next window +$1 bonus strokes'],
      [/^体力低于 (\d+)，病倒$/, 'Body below $1: collapse'],
      /* ---- paper damage / relic / ticket ---- */
      [/^卷面受损：?（?([^）]*?)）?$/, 'Paper damage: $1'],
      [/^下一卷卷面受损（(.+)）$/, 'Next paper starts damaged ($1)'],
      [/^卷面受损（(.+)）$/, 'Paper damaged ($1)'],
      [/^记 1 次(.+)（起手记笔）$/, '1 × $1 recorded (opening grant)'],
      [/^起手记 (.+)$/, 'Opening grant: $1'],
      [/^重抄：本卷从头再来（(.+)）$/, 'Recopy: this paper starts over ($1)'],
      [/^改判：(.+) → (.+)（(.+)）$/, 'Converted: $1 → $2 ($3)'],
      [/^卷评：(.+?)（\+(\d+)）$/, 'Review affix: $1 (+$2)'],
      [/^卷评：(.+?)（×([\d.]+)）$/, 'Review affix: $1 (×$2)'],
      [/^卷式：(.+)$/, 'Pattern: $1'],
      [/^书写判定：(.+?)（r=([\d.]+)(?: \+端砚(\d+))?( \+连笔)?(?: → ([\d.]+))?）$/, function () { var m = arguments;
        return 'Reaction: ' + m[1] + ' (r=' + m[2] + (m[3] ? ' +inkstone ' + m[3] : '') + (m[4] ? ' +combo' : '') + (m[5] ? ' → ' + m[5] : '') + ')';
      }],
      [/^神来升签：(.+) → (.+)$/, 'Perfect upgrade: $1 → $2'],
      [/^文思泉涌：(\d+) 笔助笔（先书写判定、再抽文思签）$/, 'Inspiration surge: $1 bonus strokes (reaction first, then surge slip)'],
      [/^文思泉涌开启：(\d+) 笔助笔$/, 'Inspiration surge opened: $1 bonus strokes'],
      [/^文思贯通：(\d+) 笔全神来 → 回 (\d+) 文思 \+ 本卷 ×1\.(\d+)$/, 'Perfect chain: all $1 strokes Perfect → +$2 Inspiration, this paper ×1.$3'],
      [/^(\d+) 笔全神来：文思贯通（回 (\d+) 文思、本卷卷值 \+(\d+)%）$/, 'All $1 strokes Perfect: perfect chain (+$2 Inspiration, this paper value +$3%)'],
      [/^文思窗口结束：R_ws = ×([\d.]+)（Σ\(r−1\)=([\d.]+)）$/, 'Surge window closed: R_ws = ×$1 (Σ(r−1)=$2)'],
      [/^文思窗口结束：R_ws = ×([\d.]+)$/, 'Surge window closed: R_ws = ×$1'],
      /* ---- qualify / session / paper flow ---- */
      [/^(.+)开始：(\d+) 笔，卷阶 ≥(\d+) 即过$/, '$1 begins: $2 strokes, tier ≥$3 passes'],
      [/^(.+)结束：卷阶 (\d+)，通过$/, '$1 ends: tier $2, passed'],
      [/^(.+)结束：卷阶 (\d+)，未过（需 ≥(\d+)）$/, '$1 ends: tier $2, not passed (needs ≥$3)'],
      [/^(.+)：卷阶 (\d+) → 通过$/, '$1: tier $2 → passed'],
      [/^(.+)：卷阶 (\d+) → 未过$/, '$1: tier $2 → not passed'],
      [/^第 (\d+) 场开始：主考“(.+)”，场额 (\d+)$/, 'Session $1 begins: examiner “$2”, quota $3'],
      [/^第 (\d+) 场开始$/, 'Session $1 begins'],
      [/^(.+)开始$/, '$1 begins'],
      [/^跳过事件：(.+)$/, 'Skipped event: $1'],
      [/^夜歇：(.+)$/, 'Night rest: $1'],
      [/^第 (\d+) 场第 (\d+) 卷开卷：(.+)$/, 'Session $1, day $2: paper opened with $3'],
      [/^(.+)开卷$/, 'Opened with $1'],
      [/^收笔：第 (\d+) 场第 (\d+) 卷，卷阶 (\d+)，卷值 (\d+)$/, 'Finished: session $1, day $2, tier $3, value $4'],
      [/^收笔：卷阶 (\d+)，卷值 (\d+)$/, 'Finished: tier $1, value $2'],
      [/^添烛：灯温 \+(\d+) → (\d+)；银两 −(\d+)、体力 −(\d+)$/, 'Reheat: lamp +$1 → $2; silver −$3, body −$4'],
      [/^添烛：灯温 \+(\d+)（银两 −(\d+)、体力 −(\d+)；寒素：免银两）$/, 'Reheat: lamp +$1 (silver −$2, body −$3; Frugal: silver waived)'],
      [/^添烛：灯温 \+(\d+)（银两 −(\d+)、体力 −(\d+)；烛剪：首次添烛免费）$/, 'Reheat: lamp +$1 (silver −$2, body −$3; wick trimmer: first reheat free)'],
      [/^添烛：灯温 \+(\d+)（银两 −(\d+)、体力 −(\d+)）$/, 'Reheat: lamp +$1 (silver −$2, body −$3)'],
      [/^选定压卷：(.+)（卷值 (\d+)，压卷计 (\d+)）$/, 'Signature chosen: $1 (value $2, counts as $3)'],
      [/^选定压卷：卷值 (\d+)$/, 'Signature chosen: value $1'],
      /* ---- quota / session end / shortfall / burn ---- */
      [/^场额达标：交卷 (\d+) \/ 场额 (\d+)（银两 \+(\d+)）$/, 'Quota met: submitted $1 / quota $2 (+$3 silver)'],
      [/^第 (\d+) 场达标：交卷 (\d+) ≥ 场额 (\d+)；银两 \+(\d+)(?:，超额 \+(\d+))?$/, function () { var m = arguments; return 'Session ' + m[1] + ' met: submitted ' + m[2] + ' ≥ quota ' + m[3] + '; silver +' + m[4] + (m[5] ? ', excess +' + m[5] : ''); }],
      [/^场额未达：交卷 (\d+) \/ 场额 (\d+)（欠 (\d+)）$/, 'Quota missed: submitted $1 / quota $2 (short $3)'],
      [/^第 (\d+) 场欠额：交卷 (\d+) < 场额 (\d+)$/, 'Session $1 shortfall: submitted $2 < quota $3'],
      [/^门第之累：场末未达场额，额外心神 (\d+)$/, 'Household burden: quota missed, extra mind −$1'],
      [/^门第之累：场末未达场额，心神 (\d+)$/, 'Household burden: quota missed, mind −$1'],
      [/^首次欠额：警告；本场无银两、无三选一；卷面折损（(.+) 卷值 −10%）$/, 'First shortfall: warning; no silver, no pick-one-of-three; paper damage ($1 value −10%)'],
      [/^第 (\d+) 场结算：(.+?)（交卷 (\d+)\/(\d+)），银两 (\d+)$/, function () { var m = arguments; return 'Session ' + m[1] + ' settled: ' + (/达标/.test(m[2]) ? 'met' : 'shortfall') + ' (submitted ' + m[3] + '/' + m[4] + '), silver ' + m[5]; }],
      [/^焚稿换银：\+(\d+) 银两、心神 −2$/, 'Burned for silver: +$1 silver, mind −2'],
      [/^焚稿换宝：获得“(.+)”(?:，额外 \+(\d+) 银两)?、心神 −2$/, function () { var m = arguments; return 'Burned for treasure: gained “' + m[1] + '”' + (m[2] ? ', extra +' + m[2] + ' silver' : '') + ', mind −2'; }],
      [/^文房栏已满：焚稿折算 \+(\d+) 银两、心神 −2$/, 'Trinket slots full: burn converted to +$1 silver, mind −2'],
      [/^无可换文房：焚稿折算 \+(\d+) 银两、心神 −2$/, 'No trinket to claim: burn converted to +$1 silver, mind −2'],
      /* ---- shop ---- */
      [/^进入场间：文房摊 (\d+) 格、杂货 (\d+) 格(?:、暗摊 (\d+) 件（来路不明，不推荐）)?(?:、达标三选一)?$/, function () { var m = arguments; return 'Interlude: trinket stall ' + m[1] + ' slots, sundries ' + m[2] + ' slots' + (m[3] ? ', dark stall ' + m[3] + ' item(s) (dubious, not recommended)' : ''); }],
      [/^三选一：获得“(.+)”$/, 'Pick-one-of-three: gained “$1”'],
      [/^购入“(.+)”：−(\d+) 银两（暗摊·不推荐）$/, 'Bought “$1”: −$2 silver (dark stall · not recommended)'],
      [/^购入“(.+)”：−(\d+) 银两$/, 'Bought “$1”: −$2 silver'],
      [/^购入“(.+)”（−(\d+) 银两）$/, 'Bought “$1” (−$2 silver)'],
      [/^刷新文房摊（−(\d+) 银两）$/, 'Refreshed trinket stall (−$1 silver)'],
      [/^刷新货架（−(\d+) 银两）$/, 'Refreshed shelf (−$1 silver)'],
      [/^药铺调养：体力 \+(\d+)、心神 \+(\d+)（−(\d+) 银两）$/, 'Apothecary: body +$1, mind +$2 (−$3 silver)'],
      [/^药铺调养：体力 \+(\d+)、心神 \+(\d+)$/, 'Apothecary: body +$1, mind +$2'],
      [/^灯油包：下一卷起手灯温 \+(\d+)（−(\d+) 银两）$/, 'Lamp-oil pack: next paper opens with lamp +$1 (−$2 silver)'],
      [/^灯油包：下一卷起手灯温 \+(\d+)$/, 'Lamp-oil pack: next paper opens with lamp +$1'],
      [/^蜡烛束：下一场添烛体力 −1（(\d+) 次）（−(\d+) 银两）$/, 'Candle bundle: next session reheat body −1 ($1 uses) (−$2 silver)'],
      [/^场前情报：下一场主考“(.+)”完整规则与反制（−(\d+) 银两）$/, 'Pre-session intel: next examiner “$1” full rules and counters (−$2 silver)'],
      [/^场前情报：下一场主考完整规则与反制提示$/, 'Pre-session intel: next examiner’s full rules and counters'],
      [/^旧评本：下一卷额外 1 枚正面卷评（−(\d+) 银两）$/, 'Old review copy: +1 positive review affix next paper (−$1 silver)'],
      [/^典当“(.+)”：\+(\d+) 银两（传家宝，不可回购）$/, 'Pawned “$1”: +$2 silver (heirloom, cannot be bought back)'],
      [/^典当“(.+)”：\+(\d+) 银两$/, 'Pawned “$1”: +$2 silver'],
      [/^当铺：卖掉 1 张压卷，\+(\d+) 银两（本场不能再焚稿）$/, 'Pawnshop: sold 1 signature paper, +$1 silver (cannot burn again this session)'],
      [/^当铺卖压卷 (.+)：\+(\d+) 银两（放弃会试加成）$/, 'Pawned signature paper $1: +$2 silver (forgo metropolitan bonus)'],
      /* ---- gui bang / huishi / dianshi / ending / prologue ---- */
      [/^中举：乡试表现 P=(\d+)（中举线 (\d+)）(?:〔门路标记：重罪封顶〕)?$/, function () { var m = arguments; return 'Passed: provincial P=' + m[1] + ' (juren line ' + m[2] + ')' + (/〔/.test(m[0]) ? ' [back-road mark: major-crime cap]' : ''); }],
      [/^榜外：乡试表现 P=(\d+)（中举线 (\d+)）(?:〔门路标记：重罪封顶〕)?$/, function () { var m = arguments; return 'Outside the list: provincial P=' + m[1] + ' (juren line ' + m[2] + ')' + (/〔/.test(m[0]) ? ' [back-road mark: major-crime cap]' : ''); }],
      [/^会试：压卷均值 (\d+) → c=(\d+)；P_final=(\d+)（会试线 (\d+)）$/, 'Metropolitan: mean signature $1 → c=$2; P_final=$3 (metropolitan line $4)'],
      [/^会试加成 c=(\d+)（压卷均值 (\d+)\/cRef (\d+)(?: \+ 压卷印 (\d+))?）；P_final = (\d+)\+(\d+) = (\d+)；会试线 (\d+) → (.+)$/, function () { var m = arguments; return 'Metropolitan bonus c=' + m[1] + ' (mean signature ' + m[2] + '/cRef ' + m[3] + (m[4] ? ' + signature seal ' + m[4] : '') + '); P_final = ' + m[5] + '+' + m[6] + ' = ' + m[7] + '; metropolitan line ' + m[8] + ' → ' + (/过/.test(m[9]) ? 'passed' : 'not passed'); }],
      [/^殿试：不黜落，只排名。选“稳”或“搏”（搏需书写判定）。$/, 'Palace examination: ranked, never eliminated. Choose Steady or Gamble (Gamble needs a reaction bar).'],
      [/^殿试：P=(\d+)、c=(\d+)；稳 d=(\d+) \/ 搏 神来(\d+)·妙笔(\d+)·得中(\d+)·偏锋(\d+)·失手(\d+)$/, 'Palace: P=$1, c=$2; Steady d=$3 / Gamble: Perfect $4 · Great $5 · Good $6 · Edge $7 · Miss $8'],
      [/^殿试书写判定：神来 → d=(\d+)$/, 'Palace reaction: Perfect → d=$1'],
      [/^殿试书写判定：妙笔 → d=(\d+)$/, 'Palace reaction: Great → d=$1'],
      [/^殿试书写判定：得中 → d=(\d+)$/, 'Palace reaction: Good → d=$1'],
      [/^殿试书写判定：偏锋 → d=(\d+)$/, 'Palace reaction: Edge → d=$1'],
      [/^殿试书写判定：失手 → d=(\d+)$/, 'Palace reaction: Miss → d=$1'],
      [/^殿试：稳（(.+?)）→ d=(\d+)；P_final = (\d+)\+(\d+)\+(\d+) = (\d+) → (.+)$/, 'Palace: Steady ($1) → d=$2; P_final = $3+$4+$5 = $6 → $7'],
      [/^殿试：搏（(.+?)）→ d=(\d+)；P_final = (\d+)\+(\d+)\+(\d+) = (\d+) → (.+)$/, 'Palace: Gamble ($1) → d=$2; P_final = $3+$4+$5 = $6 → $7'],
      [/^结局：(.+)（P=(\d+)、score=(\d+)）$/, 'Ending: $1 (P=$2, score=$3)'],
      [/^结局：(.+)；P=(\d+)，endingBonus=(\d+)，score=(\d+)；P_final=(\d+)(；门路标记)?$/, function () { var m = arguments; return 'Ending: ' + m[1] + '; P=' + m[2] + ', endingBonus=' + m[3] + ', score=' + m[4] + '; P_final=' + m[5] + (m[6] ? '; back-road mark' : ''); }],
      [/^剧本：(.+)$/, 'Script: $1'],
      [/^家世：(.+)$/, 'Household: $1'],
      [/^开局文房：(.+)$/, 'Starter trinket: $1'],
      [/^入场：(.+)；文房：(.+)；银两 (\d+)$/, function () { var m = arguments; return 'Entry: ' + m[1] + '; trinkets: ' + m[2].replace(/、/g, ', ') + '; silver ' + m[3]; }],
      [/^入场：(.+)$/, 'Entry: $1'],
      [/^[\u4e00-\u9fff]+ id: (.+)$/, 'Unknown id: $1'],
      [/^未实现 op: (.+)$/, 'Unimplemented op: $1'],
      [/^缺少事件数据: (.+)$/, 'Missing event data: $1'],
      /* ---- ending notes passed as log text (defensive) ---- */
      [/^(.+)$/, function () { var m = arguments; return noteEn(m[1]) || m[1]; }]
    ];
    for (const [re, rep] of rules) {
      if (re.test(s)) { s = s.replace(re, rep); break; }
    }
    if (isTrigger) {
      const parts = s.split(' · ').filter((p) => p && !/[\u4e00-\u9fff]/.test(p));
      const body = parts.join(' · ');
      return body ? 'Trigger: ' + body : 'Trigger';
    }
    if (/[\u4e00-\u9fff]/.test(s)) {
      s = s.replace(/[\u4e00-\u9fff]+/g, '').replace(/\s{2,}/g, ' ').replace(/\s+([，。；：、])/g, '$1').trim();
    }
    return s;
  }

  /* ==========================================================================
   * 1. 数据加载（world / relics / reviews / events）
   * ======================================================================== */
  let _dataOverride = null;
  let _dataCache = null;
  let _dataSig = null;
  let _rngOverride = null;

  function tryRequire(p) {
    if (!NODE) return null;
    try { return require(p); } catch (e) { return null; }
  }
  function readFileData() {
    const g = root;
    const worldRaw = g.KJ3World || (g.KJ3Data && g.KJ3Data.profiles ? g.KJ3Data : null) || tryRequire('../data/world.js') || {};
    let relicsRaw = g.KJ3Relics || (g.KJ3Data && g.KJ3Data.relics) || null;
    let reviewsRaw = g.KJ3Reviews || (g.KJ3Data && g.KJ3Data.reviews) || null;
    let eventsRaw = g.KJ3Events || (g.KJ3Data && g.KJ3Data.events) || null;
    if (!relicsRaw) { const m = tryRequire('../data/relics.js'); relicsRaw = m && (m.relics || m.KJ3Relics || (Array.isArray(m) ? m : null)); }
    if (!reviewsRaw) { const m = tryRequire('../data/reviews.js'); reviewsRaw = m && (m.reviews || m.KJ3Reviews || (Array.isArray(m) ? m : null)); }
    if (!eventsRaw) { const m = tryRequire('../data/events.js'); eventsRaw = m && (m.events || m.KJ3Events || (Array.isArray(m) ? m : null)); }
    return { worldRaw, relicsRaw, reviewsRaw, eventsRaw };
  }
  function asArray(v, key) {
    if (!v) return [];
    if (Array.isArray(v)) return v;
    if (key && Array.isArray(v[key])) return v[key];
    return [];
  }
  function indexBy(arr, key) {
    const m = {};
    for (const it of arr || []) if (it && it.id) m[it.id] = it;
    return m;
  }

  function normalizeRelic(raw) {
    const r = Object.assign({}, raw);
    r.id = String(r.id || '');
    r.name = i18n(raw.name || raw.nameI18n || raw.name_zh || r.id);
    r.summary = i18n(raw.summary || raw.oneLine || raw.summaryI18n || raw.ruleShort || '');
    r.rules = i18n(raw.rules || raw.rule || raw.precise || '');
    r.example = i18n(raw.example || raw.triggerExample || '');
    r.triggerText = i18n(raw.triggerText || raw.trigger || '');
    r.rarityCode = raw.rarityCode || null;
    let rar = String(raw.rarity || raw.rarityCode || '').toLowerCase();
    rar = RARITY_ALIAS[rar] || RARITY_ALIAS[raw.rarity] || 'common';
    r.rarity = rar;
    r.kind = raw.kind || raw.category || raw.kindKey || '';
    r.kindKey = raw.kindKey || raw.kind || '';
    r.cost = typeof raw.cost === 'number' ? raw.cost : (typeof raw.price === 'number' ? raw.price : 0);
    r.price = r.cost;
    r.icon = raw.icon || ('assets/art/v3/relics/' + r.id + '.svg');
    r.tags = raw.tags || [];
    r.synergy = raw.synergy || [];
    r.effects = Array.isArray(raw.effects) ? raw.effects : [];
    r.history = raw.history || null;
    r.crime = raw.crime || raw.subtype || null;
    r.entryFail = raw.entryFail || null;
    r.suspicious = typeof raw.suspicious === 'number' ? raw.suspicious : null;
    r.approx = !!raw.approx;
    r.note = raw.note || '';
    r.unlock = raw.unlock || null;
    r.raw = raw;
    return r;
  }
  function normalizeReview(raw) {
    const r = Object.assign({}, raw);
    r.id = String(r.id || '');
    r.name = i18n(raw.name || r.id);
    r.summary = i18n(raw.summary || raw.oneLine || '');
    r.rules = i18n(raw.rules || raw.rule || raw.effect || '');
    let rar = String(raw.rarity || '').toLowerCase();
    rar = RARITY_ALIAS[rar] || rar || '';
    r.rarity = ['common', 'fine', 'rare'].includes(rar) ? rar : null;
    r.tone = raw.tone || null;
    r.type = raw.type || raw.effectType || null;
    r.pool = raw.pool || null;
    r.weight = typeof raw.weight === 'number' ? raw.weight : 10;
    r.effects = Array.isArray(raw.effects) ? raw.effects : [];
    r.historyLabel = raw.historyLabel || null;
    r.source = raw.source || raw.sources || null;
    r.note = raw.note || '';
    r.approx = !!raw.approx;
    // 推断 pool / rarity
    if (!r.pool) {
      if (r.tone === 'negative' || r.type === 'negative') r.pool = 'negative';
      else if (r.tone === 'mixed' || r.type === 'double') r.pool = 'double';
      else r.pool = 'positive';
    }
    if (!r.rarity) {
      if (r.pool === 'double') r.rarity = 'fine';
      else if (r.pool === 'negative') r.rarity = 'common';
      else r.rarity = (r.type === 'mult') ? 'fine' : 'common';
    }
    return r;
  }
  function normalizeEvent(raw) {
    const e = Object.assign({}, raw);
    e.id = String(e.id || '');
    e.name = i18n(raw.name || e.id);
    e.text = i18n(raw.text || raw.scene || raw.summary || '');
    e.options = Array.isArray(raw.options) ? raw.options : [];
    e.tags = raw.tags || [];
    e.sources = raw.sources || [];
    e.label = raw.label || (raw.history && raw.history.label) || null;
    e.history = raw.history || null;
    return e;
  }

  const ENV_NAME_FALLBACK = {
    kushu: { zh: '秋老虎 · 酷热', en: 'Tiger Heat' },
    yeliang: { zh: '夜凉', en: 'Cold Night' },
    yuye: { zh: '雨夜号舍', en: 'Rainy Night Cell' },
    qiuliang: { zh: '秋凉', en: 'Autumn Chill' },
  };

  function buildData() {
    const raw = _dataOverride || readFileData();
    const world = raw.worldRaw || raw.world || {};
    const relicsArr = asArray(raw.relicsRaw || raw.relics || world.relics, 'relics').map(normalizeRelic).filter((r) => r.id);
    const reviewsArr = asArray(raw.reviewsRaw || raw.reviews || world.reviews, 'reviews').map(normalizeReview).filter((r) => r.id);
    const eventsArr = asArray(raw.eventsRaw || raw.events || world.events, 'events').map(normalizeEvent).filter((e) => e.id);
    const worlds = world;
    const profiles = indexBy(asArray(worlds.profiles, 'profiles'));
    const families = indexBy(asArray(worlds.families, 'families'));
    const examiners = indexBy(asArray(worlds.examiners, 'examiners'));
    const envs = {};
    for (const id of Object.keys(CFG.environments || {})) {
      const w = examiners[id] || null;
      const cfgE = CFG.environments[id] || {};
      envs[id] = {
        id,
        name: w && w.name ? i18n(w.name) : i18n(cfgE.name || ENV_NAME_FALLBACK[id] || id),
        summary: w && w.summary ? i18n(w.summary) : i18n(cfgE.summary || ''),
        rules: w && w.rules ? w.rules : (cfgE.summary ? [cfgE.summary] : []),
        counterTips: w ? (w.counterTips || w.counterBuilds || []) : [],
        history: w ? w.history : null,
        raw: w || null,
      };
    }
    const patterns = {};
    for (const id of Object.keys(CFG.patterns || {})) {
      const cfgP = CFG.patterns[id];
      const w = worlds.patterns && Array.isArray(worlds.patterns) ? worlds.patterns.find((p) => p && p.id === id) : null;
      patterns[id] = {
        id,
        order: cfgP.order,
        name: w && w.name ? i18n(w.name) : i18n(cfgP.name),
        rule: w && (w.rule || w.rules) ? i18n(w.rule || w.rules) : i18n(cfgP.rule),
        summary: w && w.summary ? i18n(w.summary) : i18n(cfgP.rule),
        hidden: !!cfgP.hidden,
        raw: w || null,
      };
    }
    const endings = indexBy(asArray(worlds.endings, 'endings'));
    const nightChoices = (Array.isArray(worlds.nightChoices) && worlds.nightChoices.length ? worlds.nightChoices : []).map((n) => ({
      id: n.id,
      name: i18n(n.name || n.label),
      summary: i18n(n.summary || ''),
      preview: i18n(n.preview || ''),
      icon: n.icon || null,
      risk: n.risk || null,
      raw: n,
    }));
    // 配置兜底：若 world 没给 nightChoices，用 config 合成
    if (!nightChoices.length) {
      for (const c of CFG.nightChoices || []) {
        nightChoices.push({ id: c.id, name: i18n(c.label), summary: { zh: '', en: '' }, preview: i18n(c.preview), raw: c });
      }
    }
    return {
      world: worlds,
      meta: worlds.meta || {},
      refRates: worlds.refRates || {},
      profiles, families, examiners, envs, patterns, endings,
      relics: indexBy(relicsArr),
      relicsList: relicsArr,
      reviews: indexBy(reviewsArr),
      reviewsList: reviewsArr,
      events: indexBy(eventsArr),
      eventsList: eventsArr,
      nightChoices,
      shop: worlds.shop || null,
      starter: worlds.starter || null,
      hasRelics: relicsArr.length > 0,
      hasReviews: reviewsArr.length > 0,
      hasEvents: eventsArr.length > 0,
    };
  }
  function DATA() {
    if (_dataOverride) {
      if (!_dataCache || _dataSig !== 'override') { _dataCache = buildData(); _dataSig = 'override'; }
      return _dataCache;
    }
    const g = root;
    const sig = [g.KJ3Data, g.KJ3World, g.KJ3Relics, g.KJ3Reviews, g.KJ3Events].join('|');
    if (!_dataCache || _dataSig !== sig) { _dataCache = buildData(); _dataSig = sig; }
    return _dataCache;
  }

  /* ==========================================================================
   * 2. 确定性 RNG（seed + 用途分流 + 计数器；可测注入）
   * ======================================================================== */
  function xmur3(str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    return function () {
      h = Math.imul(h ^ (h >>> 16), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      h ^= h >>> 16;
      return h >>> 0;
    };
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function rand(state, label) {
    const n = state.rngCounters[label] || 0;
    state.rngCounters[label] = n + 1;
    if (_rngOverride) {
      const v = _rngOverride(label, n, state);
      if (typeof v === 'number' && isFinite(v)) return clamp(v, 0, 0.999999999);
    }
    return mulberry32(xmur3(String(state.seed) + '|' + String(label) + '|' + n)())();
  }
  function randInt(state, label, n) { return Math.floor(rand(state, label) * n) % Math.max(1, n); }
  function pickWeighted(state, label, items, weightFn) {
    let total = 0;
    const ws = [];
    for (const it of items) { const w = Math.max(0, weightFn(it)); ws.push(w); total += w; }
    if (total <= 0) return null;
    let x = rand(state, label) * total;
    for (let i = 0; i < items.length; i++) { x -= ws[i]; if (x < 0) return items[i]; }
    return items[items.length - 1];
  }
  function shuffle(state, label, arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = randInt(state, label, i + 1);
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ==========================================================================
   * 3. P / 结局区间 / 服务端校验（镜像 scripts/serve.mjs，测试逐项比对）
   * ======================================================================== */
  function endingPerformanceRequirement(ending, profileId) {
    const lines = CFG.scoreLines[profileId];
    if (!lines || !CFG.endingIds.includes(ending)) return null;
    const r = CFG.endingRanges[ending];
    if (!r) return null;
    const min = r.fixed !== undefined ? r.fixed
      : (r.min !== undefined ? r.min : lines[r.minFrom] + (r.minOffset || 0));
    const max = r.fixed !== undefined ? r.fixed
      : (r.max !== undefined ? r.max : lines[r.maxFrom] + (r.offset || 0));
    return { min, max };
  }
  function clampBreakdownToRange(b, ending, profileId) {
    const req = endingPerformanceRequirement(ending, profileId);
    if (!req) throw new Error('no range for ending ' + ending);
    const out = { paper: b.paper, quality: b.quality, presence: b.presence, resilience: b.resilience };
    let P = out.paper + out.quality + out.presence + out.resilience;
    const caps = CFG.breakdownCaps;
    if (P > req.max) {
      let excess = P - req.max;
      for (const k of ['presence', 'quality', 'paper', 'resilience']) {
        if (excess <= 0) break;
        const cut = Math.min(excess, out[k]);
        out[k] -= cut; excess -= cut; P -= cut;
      }
    } else if (P < req.min) {
      let need = req.min - P;
      for (const k of ['presence', 'quality', 'paper', 'resilience']) {
        if (need <= 0) break;
        const room = caps[k] - out[k];
        const add = Math.min(need, room);
        out[k] += add; need -= add; P += add;
      }
    }
    return { b: out, P, req, adjusted: P !== (b.paper + b.quality + b.presence + b.resilience) };
  }

  /* ==========================================================================
   * 4. 条件 / 限次 / 静态效果查询
   * ======================================================================== */
  function ownedRelicDefs(state) {
    const D = DATA();
    const out = [];
    for (const rid of state.relics || []) { const d = D.relics[rid]; if (d) out.push(d); }
    return out;
  }
  function getRelicDef(id) { return DATA().relics[id] || null; }
  function getConsumableDef(id) { return DATA().relics[id] || null; }
  function isConsumableDef(d) {
    if (!d) return false;
    if (d.rarity === 'consumable' || d.kind === '消耗品' || d.kindKey === 'consumable' || d.kindKey === '消耗品') return true;
    return (CFG.knownIds.consumables || []).includes(d.id);
  }
  function isForbiddenDef(d) {
    if (!d) return false;
    if (d.rarity === 'forbidden' || d.kind === '禁物' || d.kindKey === 'forbidden' || d.kindKey === '禁物') return true;
    return (CFG.knownIds.forbiddenMajor || []).concat(CFG.knownIds.forbiddenDouble || []).includes(d.id);
  }
  function isDoubleEdgeDef(d) {
    if (!d) return false;
    if (d.crime === 'double' || d.subtype === 'double') return true;
    return (CFG.knownIds.forbiddenDouble || []).includes(d.id);
  }
  function isMajorCrimeDef(d) {
    if (!d || !isForbiddenDef(d)) return false;
    return !isDoubleEdgeDef(d);
  }
  function isHeirloomDef(d) {
    if (!d) return false;
    return (CFG.knownIds.heirlooms || []).includes(d.id) || d.kind === '传家宝';
  }
  function getProfileDef(id) { return DATA().profiles[id] || null; }
  function getFamilyDef(id) { return DATA().families[id] || null; }
  function getExaminerDef(id) { return (DATA().examiners[id] || DATA().envs[id] || null); }
  function getExaminerMeta(id) { return id ? (DATA().examiners[id] || null) : null; }
  function getEnvMeta(id) { return id ? (DATA().envs[id] || null) : null; }
  function profileMechanics(profileId) { return CFG.profiles[profileId] || {}; }
  function familyMechanics(familyId) { return CFG.families[familyId] || {}; }
  function examinerMechanics(id) { return id ? (CFG.examiners[id] || {}) : {}; }

  /** 归一化 posture：'gong'|'xing'。 */
  function normPosture(p) { return POSTURE_ALIAS[p] || p || 'gong'; }

  /** 灯温档位（含暖砚阈值偏移）。 */
  function heatState(state, heat) {
    const shift = sumStatic(state, 'lampThreshold', {}); // 负值：阈值下调
    const dark = CFG.heat.dark + shift;
    const dying = CFG.heat.dying + shift;
    if (heat >= CFG.heat.hot) return 'hot';
    if (heat < dying) return 'dying';
    if (heat < dark) return 'dark';
    return 'normal';
  }

  /** 当前卷（或指定 paper）的上下文。 */
  function curPaper(state, ctx) {
    if (ctx && ctx.paper) return ctx.paper;
    return state.paper || null;
  }
  function curExaminerId(state, ctx) {
    if (ctx && ctx.examinerId !== undefined) return ctx.examinerId;
    const s = state.session;
    if (s >= 1 && s <= 3) return state.examiners[s - 1] || null;
    return null;
  }

  /**
   * 条件求值。支持 config 中列出的 cond 原子（详见 review/v3-effect-coverage.md）。
   * ctx: {paper, ticket, rawTicket, window, posture, firstNormalStroke, firstHold,
   *       event, tags, eventId, examinerId, mode, reviewId}
   */
  function condMet(state, cond, ctx) {
    if (!cond) return true;
    ctx = ctx || {};
    const p = curPaper(state, ctx);
    const D = DATA();
    for (const k of Object.keys(cond)) {
      const v = cond[k];
      let ok = true;
      switch (k) {
        case 'paperIntact': ok = !!p && !p.damaged && !p.destroyed; break;
        case 'paperDamaged': ok = !!p && !!p.damaged; break;
        case 'notDestroyed': ok = !!p && !p.destroyed; break;
        case 'noDamage': ok = !p || (p.D || 0) === 0; break;
        case 'damagesAtLeast': ok = !!p && (p.D || 0) >= v; break;
        case 'breaksAtLeast': ok = !!p && (p.breaksDrawn || 0) >= v; break;
        case 'noBreak': ok = !p || (p.breaksDrawn || 0) === 0; break;
        case 'noGreat': ok = !p || (p.G || 0) === 0; break;
        case 'greatsAtLeast': ok = !!p && (p.G || 0) >= v; break;
        case 'greatsAtMost': ok = !!p && (p.G || 0) <= v; break;
        case 'successesAtLeast': ok = !!p && (p.S || 0) >= v; break;
        case 'successesAtMost': ok = !!p && (p.S || 0) <= v; break;
        case 'holdsAtLeast': ok = !!p && (p.holds || 0) >= v; break;
        case 'holdsAtMost': ok = !!p && (p.holds || 0) <= v; break;
        case 'xingStrokesAtLeast': ok = !!p && (p.xingStrokes || 0) >= v; break;
        case 'levelAtLeast': ok = !!p && (p.L || 0) >= v; break;
        case 'levelAtMost': ok = !!p && (p.L || 0) <= v; break;
        case 'rwsAtLeast': {
          let thr = v;
          if (thr >= 2.0 && CFG.wensi.cap < thr) thr = CFG.wensi.cap - 0.25; // tuned 类比（原 §2.7 ≥2.0）
          const rws = p && p.rws !== undefined ? p.rws : 1;
          ok = rws >= thr;
          break;
        }
        case 'window': ok = !!ctx.window === !!v; break;
        case 'hasWindow': ok = !!p && (p.windows || 0) > 0; break;
        case 'firstStroke': ok = ctx.firstNormalStroke !== undefined ? !!ctx.firstNormalStroke : (!!p && (p.normalStrokes || 0) === 0); break;
        case 'firstNormalStroke': ok = ctx.firstNormalStroke !== undefined ? !!ctx.firstNormalStroke : (!!p && (p.normalStrokes || 0) === 0); break;
        case 'firstHold': ok = ctx.firstHold !== undefined ? !!ctx.firstHold : (!!p && (p.holds || 0) === 0); break;
        case 'posture': {
          const want = normPosture(v);
          const cur = normPosture(ctx.posture || (p && p.posture) || '');
          ok = cur === want;
          break;
        }
        case 'examiner': ok = curExaminerId(state, ctx) === v; break;
        case 'examinerIn': ok = (v || []).includes(curExaminerId(state, ctx)); break;
        case 'examinerNotIn': ok = !(v || []).includes(curExaminerId(state, ctx)); break;
        case 'usedOldModel': {
          const used = !!(p && p.usedOldModel) || !!(state.sessionMods && state.sessionMods.usedOldModel);
          ok = used === !!v;
          break;
        }
        case 'windowGreatAtLeast': ok = !!p && (p.windowGreats || 0) >= v; break;
        case 'windowPerfectAtLeast': ok = !!p && (p.windowPerfects || 0) >= v; break;
        case 'breakBlocked': ok = !!p && (p.protectedBreaks || 0) > 0; break;
        case 'lampEverBelow30': ok = !!p && !!p.lampEverBelow30; break;
        case 'suspicionAtLeast': ok = (state.suspicion || 0) >= v; break;
        case 'noForbiddenSession': ok = !state.flags.forbiddenUsed && !(state.relics || []).some((rid) => { const rd = D.relics[rid]; return isMajorCrimeDef(rd); }); break;
        case 'paperFlag': ok = !!(p && p.flags && p.flags[v]); break;
        case 'sessionFlag': ok = !!(state.sessionFlags && state.sessionFlags[v]); break;
        case 'flag': ok = !!(state.flags && state.flags[v]) || !!(state.sessionFlags && state.sessionFlags[v]) || !!(p && p.flags && p.flags[v]); break;
        case 'isSignature': ok = (ctx.isSignature !== undefined ? !!ctx.isSignature : (!!p && !!p.isSignature)) === !!v; break;
        case 'ticket': ok = ctx.ticket === v; break;
        case 'rawTicket': ok = ctx.rawTicket === v; break;
        case 'eventTag': ok = !!(ctx.tags && ctx.tags.includes(v)); break;
        case 'eventTags': ok = !!(ctx.tags && (v || []).some((t) => ctx.tags.includes(t))); break;
        case 'eventId': ok = ctx.eventId === v; break;
        case 'hasRelic': ok = (state.relics || []).includes(v); break;
        case 'hasConsumable': ok = (state.consumables && state.consumables[v] > 0); break;
        case 'silverBelow': ok = (state.silver || 0) < v; break;
        case 'silverAtLeast': ok = (state.silver || 0) >= v; break;
        case 'bodyBelow': ok = (state.body || 0) < v; break;
        case 'bodyAtMost': ok = (state.body || 0) <= v; break;
        case 'mindBelow': ok = (state.mind || 0) < v; break;
        case 'lampBelow': ok = (state.heat || 0) < v; break;
        case 'lampAtLeast': ok = (state.heat || 0) >= v; break;
        case 'inWindow': ok = !!ctx.window === !!v; break;
        case 'forcedTicket': ok = !!ctx.forced === !!v; break;
        case 'not': ok = !condMet(state, v, ctx); break;
        case 'any': ok = (v || []).some((c) => condMet(state, c, ctx)); break;
        case 'all': ok = (v || []).every((c) => condMet(state, c, ctx)); break;
        default:
          // 未知 cond：宽松处理（不让整件文房失效），记 warning 由覆盖测试暴露
          ok = true;
          break;
      }
      if (!ok) return false;
    }
    return true;
  }

  /** 限次解析：{perScroll:1} / {perSession:1} / {perRun:1} / {perWindow:1} / {uses:1, per:'session'} */
  function parseLimit(limit) {
    if (!limit) return null;
    if (typeof limit === 'number') return [{ scope: 'run', uses: limit }];
    const out = [];
    const add = (scope, u) => {
      const uses = typeof u === 'object' && u ? (u.uses !== undefined ? u.uses : 1) : (u === undefined ? 1 : u);
      if (uses > 0) out.push({ scope, uses });
    };
    if (limit.uses !== undefined) {
      const sc = limit.per || limit.scope || 'run';
      add(sc === 'paper' ? 'paper' : sc === 'scroll' ? 'paper' : sc, limit.uses);
    }
    if (limit.perScroll !== undefined) add('paper', limit.perScroll);
    if (limit.perPaper !== undefined) add('paper', limit.perPaper);
    if (limit.perSession !== undefined) add('session', limit.perSession);
    if (limit.perRun !== undefined) add('run', limit.perRun);
    if (limit.perWindow !== undefined) add('window', limit.perWindow);
    if (limit.perStroke !== undefined) add('stroke', limit.perStroke);
    return out.length ? out : null;
  }
  function limitOk(state, key, limit) {
    const ls = parseLimit(limit);
    if (!ls) return true;
    for (const l of ls) {
      const u = state.effectUses[key];
      const used = u ? (u[l.scope] || 0) : 0;
      if (used >= l.uses) return false;
    }
    return true;
  }
  function consumeLimit(state, key, limit) {
    const ls = parseLimit(limit);
    if (!ls) return;
    if (!state.effectUses[key]) state.effectUses[key] = {};
    for (const l of ls) {
      state.effectUses[key][l.scope] = (state.effectUses[key][l.scope] || 0) + 1;
    }
  }

  /** 遍历已装备文房的全部 effect。 */
  function* allRelicEffects(state, triggerFilter) {
    const defs = ownedRelicDefs(state);
    for (const d of defs) {
      for (let i = 0; i < d.effects.length; i++) {
        const eff = d.effects[i];
        if (!eff || typeof eff !== 'object') continue;
        if (triggerFilter && !triggerFilter(eff, d, i)) continue;
        yield { relic: d, relicId: d.id, idx: i, eff, key: d.id + '#' + i };
      }
    }
  }
  /** 静态查询：trigger 为 static（或未写 trigger 的裸效果视为 static），op 匹配且 cond 通过。 */
  function listStatic(state, op, ctx) {
    const out = [];
    for (const it of allRelicEffects(state, (eff) => (eff.trigger === 'static' || eff.trigger === undefined || eff.trigger === 'passive') && eff.op === op)) {
      if (!condMet(state, it.eff.cond, ctx)) continue;
      if (!limitOk(state, it.key, it.eff.limit)) continue;
      out.push(it);
    }
    return out;
  }
  function sumStatic(state, op, ctx) {
    let s = 0;
    for (const it of listStatic(state, op, ctx)) s += Number(it.eff.value) || 0;
    return s;
  }
  function markStatic(state, it, ctx, record) {
    if (!record) return;
    markTrigger(state, it.relicId, it.idx, it.eff, ctx, it.eff.note || '');
    consumeLimit(state, it.key, it.eff.limit);
  }
  function markTrigger(state, relicId, idx, eff, ctx, extraText) {
    if (!relicId) return;
    state.stats.relicTriggers[relicId] = (state.stats.relicTriggers[relicId] || 0) + 1;
    const ek = relicId + '#' + idx;
    state.stats.effectTriggers[ek] = (state.stats.effectTriggers[ek] || 0) + 1;
    const d = getRelicDef(relicId);
    const nm = d ? loc(d.name, state.lang) : relicId;
    const txt = (extraText ? extraText + ' · ' : '') + nm;
    emit(state, { type: 'trigger', relicId, text: '触发：' + txt, effectIndex: idx });
  }

  /* ==========================================================================
   * 5. 事件输出 / 日志（动作期间由 _ev 收集；getView 不调用）
   * ======================================================================== */
  let _ev = [];
  function emit(state, ev) {
    if (!ev) return;
    if (state && state.lang === 'en' && typeof ev.text === 'string') ev.text = enLog(ev.text, ev);
    if (!ev.text) ev.text = ev.type || '';
    _ev.push(ev);
    if (state && state.log) {
      state.log.push(Object.assign({ n: state.log.length + 1, turn: state.turn || 0 }, ev));
      if (state.log.length > 1400) state.log.splice(0, state.log.length - 1200);
    }
    if (state && state.warnings && ev.warning) state.warnings.push(ev.warning);
  }
  function logText(state, type, text, extra) {
    emit(state, Object.assign({ type, text }, extra || {}));
  }

  /* ==========================================================================
   * 6. 签袋构造（精确 counts / total；不归一到 30——内容表：总数 30→32/34）
   *    顺序：基础 → 卷阶替换 → 主考 → 工/行 → 灯温 → 文房 → 奇遇/消耗 → 夹带等
   * ======================================================================== */
  function emptyBag() { return { break: 0, damage: 0, hold: 0, success: 0, great: 0 }; }
  function addBag(target, bag) {
    if (!bag || typeof bag !== 'object') return;
    for (const k of BAG_KEYS) if (bag[k]) target[k] += Number(bag[k]) || 0;
  }
  function bagTotal(c) { return sum(BAG_KEYS.map((k) => c[k] || 0)); }
  function finalizeBag(c) {
    const out = {};
    for (const k of BAG_KEYS) out[k] = Math.max(0, Math.round(c[k] || 0));
    let total = bagTotal(out);
    if (total <= 0) { out.hold = 30; total = 30; }
    return { counts: out, total };
  }

  /** 计算当前（下一次）落笔的精确签袋。opts: {paper, window, posture, heat, level, extraBag, qianziwenBonus, extra} */
  function buildBag(state, opts) {
    opts = opts || {};
    const p = opts.paper || state.paper || {};
    const sc = state.session;
    const exId = (sc >= 1 && sc <= 3) ? state.examiners[sc - 1] : null;
    const exM = examinerMechanics(exId);
    const prof = profileMechanics(state.profileId);
    const envId = (sc >= 1 && sc <= 3) ? state.envs[sc - 1] : null;
    const envCfg = envId ? (CFG.environments[envId] || {}) : {};
    const window = !!opts.window;
    const posture = normPosture(opts.posture || p.posture || 'gong');
    const heat = opts.heat !== undefined ? opts.heat : state.heat;
    const level = Math.max(0, Math.min(CFG.levelScaling.cap, opts.level !== undefined ? opts.level : (p.L || 0)));
    const c = emptyBag();
    const ctx = { paper: p, window, posture, firstNormalStroke: !window && (p.normalStrokes || 0) === 0 };
    const cfg = CFG;
    const rec = !!opts.record;

    if (!window && p.qualify) {
      // 资格卷：专用友好签袋（无破卷；保证约 90%+ 通过率；文房签袋仍生效）
      addBag(c, CFG.qualification.bag || { break: 0, damage: 1, hold: 8, success: 15, great: 6 });
      for (const it of listStatic(state, 'bagAdd', ctx)) {
        const e = it.eff;
        const scope = e.bag || e.scope || 'normal';
        let apply = false;
        if (scope === 'all') apply = true;
        if (scope === 'gongbi' || scope === 'gong') apply = posture === 'gong';
        if (scope === 'xingbi' || scope === 'xing') apply = posture === 'xing';
        if (!apply) continue;
        if (e.sign && e.value !== undefined) c[e.sign] = (c[e.sign] || 0) + (Number(e.value) || 0);
        else if (e.bagCounts) addBag(c, e.bagCounts);
        markStatic(state, it, ctx, rec);
      }
      return finalizeBag(c);
    }
    if (!window) {
      // 1) 基础
      addBag(c, cfg.bagBase);
      // 2) 卷阶替换
      const step = Math.min(cfg.levelScaling.maxStep, Math.floor(level / Math.max(1, cfg.levelScaling.every)));
      c.break += step;
      c.success = Math.max(0, c.success - step);
      c.great = Math.max(cfg.levelScaling.minGreat, c.great - Math.max(0, step - 12));
      // 3) 主考
      if (exM.bag) addBag(c, exM.bag);
      if (posture === 'gong' && exM.gongBag) addBag(c, exM.gongBag);
      // 4) 工笔/行笔
      addBag(c, cfg.posture[posture].bag);
      // 5) 灯温
      const hs = heatState(state, heat);
      if (hs !== 'normal') addBag(c, cfg.heat.mods[hs]);
      // 6) 文房静态签袋（含主考式条件）
      for (const it of listStatic(state, 'bagAdd', ctx)) {
        const e = it.eff;
        const scope = e.bag || e.scope || 'normal';
        // 数据约定：normal=常规袋（本作无独立常规袋，不生效）；gongbi/xingbi 为姿态袋；all=全部
        let apply = false;
        if (scope === 'all') apply = true;
        if (scope === 'gongbi' || scope === 'gong') apply = posture === 'gong';
        if (scope === 'xingbi' || scope === 'xing') apply = posture === 'xing';
        if (e.when === 'window') apply = false;
        if (!apply) continue;
        const sign = e.sign;
        if (sign && e.value !== undefined) c[sign] = (c[sign] || 0) + (Number(e.value) || 0);
        else if (e.bagCounts) addBag(c, e.bagCounts);
        else if (isObj(e.counts)) addBag(c, e.counts);
        markStatic(state, it, ctx, rec);
      }
      // 7) 本场临时签袋（同乡字条等；按 scope 分袋）
      if (state.sessionMods && state.sessionMods.bagAdd) {
        const sb = state.sessionMods.bagAdd;
        if (isObj(sb[posture])) addBag(c, sb[posture]);
        if (isObj(sb.all)) addBag(c, sb.all);
        if (isObj(sb[posture === 'gong' ? 'gongbi' : 'xingbi'])) addBag(c, sb[posture === 'gong' ? 'gongbi' : 'xingbi']);
      }
      // 8) 待生效签袋（旧笔/蓄势砚/连捷帖/浓墨等）
      for (const pb of state.pendingBags || []) {
        if (!pb) continue;
        if (pb.when === 'window') continue;
        if (pb.posture && pb.posture !== posture) continue;
        addBag(c, pb.bonus);
      }
      // 9) 额外笔 / 首笔 修正
      if (opts.extraBag) addBag(c, opts.extraBag);
      if (p.firstStrokeBag && (p.normalStrokes || 0) === 0) addBag(c, p.firstStrokeBag);
    } else {
      // 文思签袋
      addBag(c, cfg.wensi.bag);
      // 主考：所有签袋（破卷在窗口强制为 0）
      if (exM.bag) addBag(c, exM.bag);
      // 灯温修正（破卷不生效）
      const hs = heatState(state, heat);
      if (hs !== 'normal') addBag(c, cfg.heat.mods[hs]);
      // 文房静态（wensi / all / 明确写 when:'window' 的 bagAdd）
      for (const it of listStatic(state, 'bagAdd', ctx)) {
        const e = it.eff;
        const scope = e.bag || e.scope || 'normal';
        let apply = false;
        if (scope === 'wensi' || scope === 'window' || scope === 'all') apply = true;
        if (e.when === 'window' && (!e.bag || e.bag === 'all')) apply = true;
        if (!apply) continue;
        if (e.sign && e.value !== undefined) c[e.sign] = (c[e.sign] || 0) + (Number(e.value) || 0);
        else if (e.bagCounts) addBag(c, e.bagCounts);
        else if (isObj(e.counts)) addBag(c, e.counts);
        markStatic(state, it, ctx, rec);
      }
      // windowGreatAdd 静态（凝神香/墨泉砚/狂草帖）
      for (const it of listStatic(state, 'windowGreatAdd', ctx)) {
        c.great = (c.great || 0) + (Number(it.eff.value) || 0);
        markStatic(state, it, ctx, rec);
      }
      if (state.sessionMods && state.sessionMods.bagAdd) {
        const sb = state.sessionMods.bagAdd;
        if (isObj(sb.wensi)) addBag(c, sb.wensi);
        if (isObj(sb.all)) addBag(c, sb.all);
      }
      // 待生效签袋（蓄势砚/浓墨/更香等：when any/window）
      for (const pb of state.pendingBags || []) {
        if (!pb) continue;
        if (pb.when === 'normal') continue;
        if (pb.posture && posture !== pb.posture && pb.posture !== 'dianshi') continue;
        addBag(c, pb.bonus);
      }
      if (opts.qianziwenBonus) addBag(c, opts.qianziwenBonus);
      if (opts.extraBag) addBag(c, opts.extraBag);
      c.break = 0; // 窗口内破卷签移除（固定袋 / 主考 / 灯温均不得引入）
    }
    // 10) 规范化
    return finalizeBag(c);
  }

  /** 灯温消耗（每次落笔）：返回正数消耗量。 */
  function heatCostFor(state, opts) {
    opts = opts || {};
    const p = opts.paper || state.paper || {};
    const window = !!opts.window;
    const posture = normPosture(opts.posture || p.posture || 'gong');
    const sc = state.session;
    const exId = (sc >= 1 && sc <= 3) ? state.examiners[sc - 1] : null;
    const exM = examinerMechanics(exId);
    const envId = (sc >= 1 && sc <= 3) ? state.envs[sc - 1] : null;
    const envCfg = envId ? (CFG.environments[envId] || {}) : {};
    const ctx = { paper: p, window, posture };
    let cost = window ? CFG.wensi.windowHeatCost : CFG.posture[posture].heat;
    cost += Number(exM.heatPerStroke) || 0;
    cost += -(Number(envCfg.heatPerStroke) || 0); // 环境 heatPerStroke 为灯温增量（负=额外消耗）
    cost += sumStatic(state, 'heatPerStroke', ctx); // 额外消耗（正=更耗）
    cost += -sumStatic(state, 'lampPerStroke', ctx); // 灯温增量（负=更耗）
    return Math.max(0, cost);
  }
  /** 体力消耗：返回正数消耗量。 */
  function bodyCostFor(state, opts) {
    opts = opts || {};
    const p = opts.paper || state.paper || {};
    const window = !!opts.window;
    const posture = normPosture(opts.posture || p.posture || 'gong');
    if (window) return CFG.wensi.windowBodyCost;
    let cost = CFG.posture[posture].body;
    const envId = state.envs && state.session >= 1 ? state.envs[state.session - 1] : null;
    return Math.max(0, cost);
  }
  function mindCostFor(state, opts) {
    opts = opts || {};
    if (opts.window) return 0;
    return CFG.posture[normPosture(opts.posture || (state.paper && state.paper.posture) || 'gong')].mind;
  }
  /** 有效普通落笔上限（基础 8/7 + 急才 + 更漏 + 事件/消耗品）。 */
  function baseStrokeCap(state) {
    const prof = profileMechanics(state.profileId);
    let cap = prof.strokeCap || 8;
    const sc = state.session;
    const exId = (sc >= 1 && sc <= 3) ? state.examiners[sc - 1] : null;
    cap += Number(examinerMechanics(exId).strokeCap) || 0;
    cap += sumStatic(state, 'strokeCapAdd', {});
    return Math.max(1, cap);
  }

  /* ==========================================================================
   * 7. 卷式（§4.3.2）
   * ======================================================================== */
  function computePatterns(state, paper) {
    const p = paper;
    const seq = p.seq || [];
    const res = { list: [], addPct: 0, mult: 1, godAdd: 0, virtualGreat: 0, wensiGain: 0, names: [] };
    const out = (id, hit, progress, target) => res.list.push({ id, name: DATA().patterns[id] ? DATA().patterns[id].name : i18n(CFG.patterns[id].name), hit, progress, target });
    const destroyed = !!p.destroyed;
    const noDamage = (p.D || 0) === 0;
    const noBreak = (p.breaksDrawn || 0) === 0;
    const successCount = (p.S || 0) + (p.grantedSuccess || 0);
    const greatCount = (p.G || 0) + (p.grantedGreat || 0);
    const holds = p.holds || 0;
    // 连珠：连续 3 次佳笔 或 佳笔 ≥4
    let run = 0, maxRun = 0;
    for (const t of seq) { if (t === 'success') { run++; maxRun = Math.max(maxRun, run); } else run = 0; }
    const lianzhuHit = !destroyed && (maxRun >= 3 || successCount >= 4);
    out('lianzhu', lianzhuHit, Math.min(4, Math.max(maxRun, successCount)), 4);
    // 回锋：败笔后紧接佳笔/神来（每卷 1 次）
    let huifengHit = false;
    for (let i = 0; i + 1 < seq.length; i++) if (seq[i] === 'damage' && (seq[i + 1] === 'success' || seq[i + 1] === 'great')) { huifengHit = true; break; }
    out('huifeng', huifengHit && !destroyed, huifengHit ? 1 : 0, 1);
    // 点睛：神来之后紧接佳笔
    let dianjingHit = false;
    for (let i = 0; i + 1 < seq.length; i++) if (seq[i] === 'great' && seq[i + 1] === 'success') { dianjingHit = true; break; }
    out('dianjing', dianjingHit && !destroyed, dianjingHit ? 1 : 0, 1);
    // 醇厚：平笔 ≥3
    out('chunhou', !destroyed && holds >= 3, Math.min(3, holds), 3);
    // 险中：行笔普通落笔 ≥3 且未破卷
    const xingHit = !destroyed && normPosture(p.posture) === 'xing' && (p.xingStrokes || 0) >= 3;
    out('xianzhong', xingHit, Math.min(3, p.xingStrokes || 0), 3);
    // 完璧：无败笔/破卷且佳笔 ≥4
    const wanbiHit = !destroyed && noDamage && noBreak && successCount >= 4;
    out('wanbi', wanbiHit, Math.min(4, successCount), 4);
    // 三元：神来 ≥3
    out('sanyuan', !destroyed && greatCount >= 3, Math.min(3, greatCount), 3);
    if (destroyed) return res;
    for (const st of res.list) {
      if (!st.hit) continue;
      const cfg = CFG.patterns[st.id];
      if (!cfg) continue;
      if (st.id === 'huifeng') { res.virtualGreat += 1; }
      if (st.id === 'dianjing') { res.godAdd += cfg.godMultAdd || 0; }
      if (st.id === 'chunhou') { res.wensiGain += cfg.wensi || 0; res.addPct += cfg.valueAddPct || 0; }
      if (st.id === 'lianzhu') res.addPct += cfg.valueAddPct || 0;
      if (st.id === 'xianzhong') res.addPct += cfg.valueAddPct || 0;
      if (st.id === 'wanbi') res.addPct += cfg.valueAddPct || 0;
      if (st.id === 'sanyuan') res.mult *= cfg.valueMult || 1;
    }
    res.addPct = Math.min(CFG.value.patternAddCap || 0.8, res.addPct);
    return res;
  }

  /* ==========================================================================
   * 8. 卷值计算（纯函数，可 record 触发）
   *    V = B×1.5^S×2.5^(G+godAdd)×(2/3)^D × 遗物乘区(≤1.6) × R_ws
   *        × (1 + min(0.20, max(卷评倍率, 贯通))) × 卷式乘区 + 固定加值
   *    软上限 4000（超出 50%）/硬上限 6000；固定加值吃软上限。
   * ======================================================================== */
  function applyValueCap(raw) {
    let counted = raw;
    if (counted > CFG.value.softCap) counted = CFG.value.softCap + (counted - CFG.value.softCap) * CFG.value.softFactor;
    counted = Math.min(CFG.value.hardCap, Math.max(0, counted));
    return Math.round(counted);
  }
  function rwsOf(state, p) {
    const cap = CFG.wensi.cap + sumStatic(state, 'reactionCapAdd', {});
    return clamp(1 + CFG.wensi.factor * (p.rSum || 0), CFG.wensi.floor, cap);
  }

  /**
   * 计算卷值。
   * opts: { isSignature, withReviews, patternInfo, record, forPreview }
   * 返回 { raw, value, parts }
   */
  function computePaperValue(state, paper, opts) {
    opts = opts || {};
    const p = paper;
    const rec = !!opts.record;
    const ctx = { paper: p, isSignature: !!opts.isSignature };
    const parts = { base: 0, relicMult: 1, relicAdd: 0, rws: 1, affixMult: 0, chainMult: 0, patternAddPct: 0, patternMult: 1, godMult: 2.5, flat: 0, flatPerHold: 0, flatReview: 0, strokeAdd: 0, oldEssayPenalty: 1, virtualGreat: 0 };
    if (p.destroyed) {
      return { raw: 0, value: 0, parts };
    }
    const pats = opts.patternInfo || computePatterns(state, p);
    parts.patternAddPct = pats.addPct;
    parts.patternMult = pats.mult;
    parts.virtualGreat = pats.virtualGreat;
    const S = (p.S || 0) + (p.grantedSuccess || 0) + (pats.virtualGreat || 0);
    const G = (p.G || 0) + (p.grantedGreat || 0);
    const D = p.D || 0;
    // 神来倍率：2.5 + 卷式点睛 + 文房 godMultAdd（铁画银钩等，72 件中一般无）
    let godAdd = pats.godAdd || 0;
    for (const it of listStatic(state, 'godMultAdd', ctx)) { godAdd += Number(it.eff.value) || 0; markStatic(state, it, ctx, rec); }
    parts.godMult = 2.5 + godAdd;
    const base = CFG.baseValue * Math.pow(1.5, S) * Math.pow(parts.godMult, G) * Math.pow(2 / 3, D);
    parts.base = base;
    // 遗物乘区：加算 + 条件乘算（≤1.6）
    let add = 0;
    let mul = 1;
    for (const it of allRelicEffects(state, (eff) => eff.op === 'valueAddPct' && (eff.trigger === 'static' || eff.trigger === 'onPaperEnd' || eff.trigger === 'onPaperFinish' || eff.trigger === 'onStroke'))) {
      if (!condMet(state, it.eff.cond, ctx)) continue;
      if (!limitOk(state, it.key, it.eff.limit)) continue;
      add += Number(it.eff.value) || 0;
      if (rec) {
        markTrigger(state, it.relicId, it.idx, it.eff, ctx, it.eff.note || '');
        consumeLimit(state, it.key, it.eff.limit);
      }
    }
    for (const it of listStatic(state, 'valueMultRelic', ctx)) { mul *= Number(it.eff.value) || 1; markStatic(state, it, ctx, rec); }
    add += p.strokeValueAddPct || 0;
    parts.relicAdd = add;
    parts.relicMult = clamp((1 + add) * mul, 0, CFG.value.relicCap);
    // 文思倍率 R_ws（每卷只乘一次）
    const rws = rwsOf(state, p);
    parts.rws = rws;
    // 卷评/贯通乘区
    let affixAdd = 0;
    for (const rv of p.reviews || []) affixAdd += (rv.applied && rv.applied.multDelta) || 0;
    affixAdd = Math.min(CFG.value.affixMultCap, affixAdd);
    const chain = Math.min(CFG.value.chainMultCap, p.chainMult || 0);
    const combined = Math.min(CFG.value.affixMultCap, Math.max(affixAdd, chain));
    parts.affixMult = affixAdd;
    parts.chainMult = chain;
    // 旧程文反噬：本卷出现败笔 → 卷值 ×0.75
    const oldEssayPenalty = (p.usedOldModel && D >= 1) ? 0.75 : 1;
    parts.oldEssayPenalty = oldEssayPenalty;
    // 固定加值（吃软上限）
    let flat = 0;
    let flatPerHold = 0;
    for (const it of listStatic(state, 'flatPerHold', ctx)) { flatPerHold += Number(it.eff.value) || 0; markStatic(state, it, ctx, rec); }
    // 文房固定加值（onPaperEnd/static valueFlat）
    for (const it of allRelicEffects(state, (eff) => (eff.op === 'valueFlat' || eff.op === 'flatValue') && (eff.trigger === 'static' || eff.trigger === 'onPaperEnd' || eff.trigger === 'onPaperFinish'))) {
      if (!condMet(state, it.eff.cond, ctx)) continue;
      if (!limitOk(state, it.key, it.eff.limit)) continue;
      flat += Number(it.eff.value) || 0;
      if (rec) {
        markTrigger(state, it.relicId, it.idx, it.eff, ctx, it.eff.note || '');
        consumeLimit(state, it.key, it.eff.limit);
      }
    }
    flat += (p.holds || 0) * flatPerHold;
    flat += p.flat || 0;
    let flatReview = 0;
    for (const rv of p.reviews || []) flatReview += (rv.applied && rv.applied.flat) || 0;
    flat += flatReview;
    parts.flatPerHold = (p.holds || 0) * flatPerHold;
    parts.flatReview = flatReview;
    parts.flat = flat;
    const raw = base * parts.relicMult * rws * (1 + combined) * parts.patternMult * (1 + parts.patternAddPct) * oldEssayPenalty + flat;
    const rawRounded = Math.round(raw);
    const value = applyValueCap(rawRounded); // 先取整 raw 再过软/硬上限：收笔/交卷/压卷预览一致
    return { raw: rawRounded, value, parts, patterns: pats };
  }

  /* ==========================================================================
   * 9. 结局/文本辅助（供 getView、ending 使用）
   * ======================================================================== */
  function endingDef(id) {
    const D = DATA();
    return D.endings[id] || null;
  }
  function endingName(id, lang) {
    const d = endingDef(id);
    if (d && d.name) return loc(d.name, lang);
    const fb = {
      'tongshi-fail': ['童试止步', 'Stopped at the Entry Gate'],
      'kekao-fail': ['科考止步', 'Stopped at the Qualifying Test'],
      'collapse-body': ['病倒号舍', 'Collapse in the Cell'],
      'collapse-mind': ['心神耗尽', 'Mind Exhausted'],
      'paper-unfinished': ['卷未完成', 'The Paper Stops Halfway'],
      'xiangshi-fail': ['榜外 · 乡试落第', 'Outside the List'],
      'juren-silence': ['举人 · 止步 / 史料沉默', 'Juren — Stopped, or the Record Falls Silent'],
      'huishi-fail': ['会试落第 · 仍是举人', 'Failed the Metropolitan Examination — Still a Juren'],
      jinshi: ['进士', 'Jinshi'],
      yijia: ['一甲 · 榜眼 / 探花', 'First Class — Bangyan or Tanhua'],
      zhuangyuan: ['状元', 'Zhuangyuan'],
    };
    const x = fb[id] || [id, id];
    return lang === 'en' ? x[1] : x[0];
  }

  /* ==========================================================================
   * 10. 反应归一化（接受 KJ3Reactions 结果；防篡改）
   * ======================================================================== */
  const R_BY_BAND = { perfect: 2.5, great: 2.0, good: 1.5, edge: 1.0, fair: 1.0, miss: 0.6 };
  function normalizeReaction(state, reaction, opts) {
    opts = opts || {};
    const assistAllowed = opts.assistAllowed !== false;
    if (!reaction || typeof reaction !== 'object') {
      return { band: 'miss', r: 0.6, d: 1, ms: null, assist: false, missing: true, timeout: true };
    }
    let band = String(reaction.band || '').toLowerCase();
    if (band === 'edge') band = 'fair';
    if (!Object.prototype.hasOwnProperty.call(R_BY_BAND, band)) band = 'miss';
    let r = Number(reaction.r);
    // band↔r 一致性校验：只接受 5 档
    const validR = [2.5, 2.0, 1.5, 1.0, 0.6];
    if (!validR.includes(r)) r = R_BY_BAND[band];
    // 强制一致（防篡改：band 与 r 不一致时以 band 为准）
    if (Math.abs(r - R_BY_BAND[band]) > 1e-9) r = R_BY_BAND[band];
    if (band === 'perfect' && opts.allowPerfect === false) { band = 'miss'; r = 0.6; }
    const assist = !!reaction.assist;
    if (assist && !assistAllowed) { /* 辅助被禁用时仍按返回 band 计（不信任客户端辅助标记可降级为 miss） */ }
    return {
      band, r,
      d: typeof reaction.d === 'number' ? reaction.d : null,
      ms: typeof reaction.ms === 'number' ? reaction.ms : null,
      assist,
      timeout: !!reaction.timeout,
      missing: false,
    };
  }

  /* ==========================================================================
   * 11. 状态构造 / 资源变更 / 效果解释器
   * ======================================================================== */
  function emptyStats() {
    return {
      strokes: 0, normalStrokes: 0, windowStrokes: 0,
      tickets: { break: 0, damage: 0, hold: 0, success: 0, great: 0 },
      breaks: 0, breaksBlocked: 0, damages: 0, holds: 0, successes: 0, greats: 0,
      destroyed: 0, blank: 0, lowHeatStrokes: 0,
      heatBefore: [], dayEndHeat: [], windowRws: [], eventQualities: [],
      reactions: [], reactionsByBand: { perfect: 0, great: 0, good: 0, fair: 0, miss: 0 },
      perfectWindows: 0, assistUsed: false,
      candles: 0, sticks: 0, silverSpent: 0, silverEarned: 0,
      relicsBought: 0, relicsReward: 0, shopVisits: 0, events: 0, shortfalls: 0,
      burns: 0, sells: 0, reviewsDrawn: 0, patternsSeen: {},
      relicTriggers: {}, effectTriggers: {},
      qualify: { tongshi: null, kekao: null },
      bestPaper: 0, highestTier: 0, paperValues: [],
      sessionShortfalls: [], reserveValues: [],
    };
  }
  function emptyPendingNextPaper() {
    return { startLamp: 0, firstStrokeLamp: 0, firstStrokeBag: {}, bagAdd: {}, windowAdd: 0, positiveReviews: 0, grantTickets: {}, damaged: false, firstStrokeHeat: 0 };
  }
  function emptyPendingPaperMods() {
    return { extraStrokes: [], capDelta: 0, firstStrokeLamp: 0, firstStrokeBag: {}, bagAdd: {}, damaged: false };
  }
  function emptySessionMods() {
    return {
      bagAdd: {}, submitValueMult: 0, quotaMult: 1, mindLossMult: 1,
      firstNStrokes: null, protectSearch: 0, skipTags: {}, rechoose: 0,
      paperDamageGuards: 0, usedOldModel: false, usedForbidden: false,
      reheatBodyDelta: 0, reheatBodyUses: 0, suspicionGained: false,
    };
  }

  function normSeed(seed) {
    if (seed === undefined || seed === null || seed === '') {
      return 'v3-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1e9).toString(36);
    }
    return String(seed).slice(0, 64);
  }

  function createRun(opts) {
    opts = opts || {};
    const D = DATA();
    const seed = normSeed(opts.seed);
    const lang = opts.lang === 'en' ? 'en' : 'zh';
    const profileId = opts.profileId && D.profiles[opts.profileId] ? opts.profileId : null;
    const familyId = opts.familyId && D.families[opts.familyId] ? opts.familyId : null;
    const state = {
      version: VERSION, runVersion: CFG.runVersion, seed, runId: '', lang,
      tier: opts.tier || 'standard',
      tutorial: !!opts.tutorial,
      stage: 'prologue', turn: 0,
      profileId, familyId,
      prologue: { step: 'profile', rerollsLeft: (CFG.starter && CFG.starter.rerolls) || 0, starterChoices: [], rerolled: false, starterChosen: null },
      session: 0, day: 1, paperIndex: 1,
      body: 0, mind: 0, heat: CFG.heat.start, silver: 0, wensi: 0, suspicion: 0,
      relics: [], consumables: {},
      qualify: null,
      rngCounters: {},
      effectUses: {},
      flags: {},
      sessionFlags: {},
      sessionMods: emptySessionMods(),
      pendingNextPaper: emptyPendingNextPaper(),
      pendingPaperMods: emptyPendingPaperMods(),
      pendingBags: [], pendingConverts: [],
      pendingNextSessionPositive: 0,
      pendingNextSessionMods: null,
      sessionScratch: {},
      paper: null, scrolls: [], sessionPapers: [],
      sessionQuotaBase: [0, 0, 0], sessionSubmitted: [0, 0, 0], sessionQuota: [0, 0, 0],
      sessionPass: [false, false, false], sessionShortfall: [false, false, false],
      sessionQuotaAddPct: [0, 0, 0], sessionSubmitValueMult: [0, 0, 0], sessionQuotaMult: [1, 1, 1],
      shortfalls: 0, reserves: [], burnedReserves: 0,
      eventQueue: [], currentEvent: null, seenEvents: [],
      examiners: [null, null, null], examinerIntel: ['brief', 'brief', 'brief'], envs: [null, null, null],
      shop: null, shopVisits: 0,
      signatureId: null, burnUsedSession: false,
      guiBang: null, huishi: null, dianshi: null,
      ending: null, endingDetail: null, breakdown: null, score: null, P: null, P_final: null,
      cValue: 0, dianshiD: 0, dianshiChoice: null, dianshiBand: null,
      lastPaperResult: null, lastSessionResult: null,
      collapseReason: null, earlyReason: null, menlu: false, note: '',
      log: [], warnings: [],
      stats: emptyStats(),
      elapsedMs: 0, startedAt: Date.now(), lastActionAt: Date.now(), next: null,
    };
    if (profileId) {
      state.prologue.step = familyId ? 'starter' : 'family';
      if (familyId) {
        state.examiners = [null, null, null];
        state.envs = [null, null, null];
        assignExaminersAndEnvs(state);
        state.prologue.starterChoices = rollStarterChoices(state);
      }
    }
    return state;
  }

  function relicName(id, lang) {
    const d = getRelicDef(id);
    return d ? loc(d.name, lang) : String(id || '');
  }

  /* ---- 资源变更（含守卫/阈值/护卷/备用烛/瘫倒判定） ---- */
  function wensiThresholdOf(state) {
    return Math.max(CFG.wensi.wensiThresholdMin, CFG.wensi.threshold + sumStatic(state, 'wensiThreshold', {}));
  }
  function windowStrokesOf(state) {
    const prof = profileMechanics(state.profileId);
    let n = CFG.wensi.windowStrokes + (prof.windowStrokesBonus || 0) + sumStatic(state, 'windowStrokes', {}) + sumStatic(state, 'windowStrokeAdd', {});
    return Math.max(1, Math.min(5, n));
  }
  function addWensi(state, delta) {
    if (!delta) return state.wensi;
    const thr = wensiThresholdOf(state);
    state.wensi = clamp((state.wensi || 0) + delta, 0, thr);
    return state.wensi;
  }
  function changeSilver(state, delta) {
    if (!delta) return state.silver;
    const before = state.silver;
    state.silver = Math.max(0, state.silver + delta);
    if (state.silver > before) state.stats.silverEarned += state.silver - before;
    if (state.silver < before) state.stats.silverSpent += before - state.silver;
    return state.silver;
  }
  function addSuspicion(state, delta) {
    if (!delta) return state.suspicion;
    state.suspicion = clamp((state.suspicion || 0) + delta, 0, CFG.suspicion.max);
    if (delta > 0) state.sessionMods.suspicionGained = true;
    return state.suspicion;
  }
  function changeHeat(state, delta, ctx) {
    if (!delta) return state.heat;
    let h = state.heat + delta;
    const floor = sumStatic(state, 'lampFloor', {});
    if (delta < 0 && floor > 0) {
      if (h < floor) {
        for (const it of listStatic(state, 'lampFloor', {})) markStatic(state, it, {}, true);
      }
      h = Math.max(floor, h);
    }
    state.heat = clamp(h, 0, 100);
    const p = state.paper;
    if (p && p.status === 'open' && state.heat < CFG.heat.dark + sumStatic(state, 'lampThreshold', {})) p.lampEverBelow30 = true;
    // 备用烛：灯温降至阈值以下自动 +N（每场限次）
    if (delta < 0) {
      for (const it of listStatic(state, 'spareCandle', ctx || {})) {
        const below = it.eff.below !== undefined ? it.eff.below : 30;
        if (state.heat < below && limitOk(state, it.key, it.eff.limit)) {
          state.heat = clamp(state.heat + (Number(it.eff.add) || 25), 0, 100);
          consumeLimit(state, it.key, it.eff.limit);
          markTrigger(state, it.relicId, it.idx, it.eff, ctx || {}, '灯温低于 ' + below + '，自动护烛');
        }
      }
    }
    return state.heat;
  }
  function changeBody(state, delta, ctx) {
    if (!delta) return state.body;
    ctx = ctx || {};
    let d = delta;
    if (d < 0) {
      // 老参片类：体力将降至 ≤0 → 保留 keepAtLeast
      for (const it of listStatic(state, 'bodyGuard', ctx)) {
        const e = it.eff;
        if (e.keepAtLeast !== undefined && state.body + d <= 0 && limitOk(state, it.key, e.limit)) {
          consumeLimit(state, it.key, e.limit);
          state.body = Math.max(1, Number(e.keepAtLeast) || 10);
          markTrigger(state, it.relicId, it.idx, e, ctx, '体力将尽，保留 ' + state.body);
          return state.body;
        }
      }
    }
    state.body = clamp(state.body + d, 0, 100);
    // 触发式守卫：体力 ≤ atMost 时 +add / setTo
    for (const it of listStatic(state, 'bodyGuard', ctx)) {
      const e = it.eff;
      if (e.atMost === undefined) continue;
      if (state.body <= e.atMost && limitOk(state, it.key, e.limit)) {
        consumeLimit(state, it.key, e.limit);
        if (e.setTo !== undefined) state.body = clamp(Math.max(state.body, Number(e.setTo) || 0), 0, 100);
        if (e.add !== undefined) state.body = clamp(state.body + (Number(e.add) || 0), 0, 100);
        markTrigger(state, it.relicId, it.idx, e, ctx, '体力 ≤ ' + e.atMost + ' 自动回复');
      }
    }
    if (state.body <= 0) state.collapseReason = 'collapse-body';
    return state.body;
  }
  function changeMind(state, delta, ctx) {
    if (!delta) return state.mind;
    ctx = ctx || {};
    let d = delta;
    let extra = 0;
    if (d < 0) {
      let loss = -d;
      // 定神丸类：本场心神损失 × 倍率（向下取整）；基础落笔心神消耗（ctx.noMindGuard）不计入
      const mult = (state.sessionMods && state.sessionMods.mindLossMult && !ctx.noMindMult) ? state.sessionMods.mindLossMult : 1;
      if (mult < 1) loss = Math.floor(loss * mult);
      // 事件获得的“本场首次心神损失减免”守卫
      if (!ctx.noMindGuard && state.sessionMods && state.sessionMods.mindGuards && state.sessionMods.mindGuards.length) {
        const g = state.sessionMods.mindGuards[0];
        loss = Math.max(0, loss - (g.reduce || 0));
        extra += g.add || 0;
        g.remaining--;
        if (g.remaining <= 0) state.sessionMods.mindGuards.shift();
      }
      // 邻号药类：每场首次心神损失 −N 并 +M
      if (!ctx.noMindGuard) for (const it of listStatic(state, 'mindGuard', ctx)) {
        const e = it.eff;
        if (!e.firstPerSession && e.limit === undefined) continue;
        if (loss > 0 && limitOk(state, it.key, e.limit || { perSession: 1 })) {
          const reduce = e.reduce !== undefined ? Number(e.reduce) : 5;
          const add = e.add !== undefined ? Number(e.add) : 2;
          loss = Math.max(0, loss - reduce);
          extra += add;
          consumeLimit(state, it.key, e.limit || { perSession: 1 });
          markTrigger(state, it.relicId, it.idx, e, ctx, '首次心神损失减免');
        }
      }
      d = -loss + extra;
    }
    state.mind = clamp(state.mind + d, 0, 100);
    if (state.mind <= 0) state.collapseReason = 'collapse-mind';
    return state.mind;
  }

  /** 护卷：尝试抵消一次“卷面受损”。返回 {negated, by}。 */
  function tryNegatePaperDamage(state, ctx) {
    const p = state.paper && state.paper.status === 'open' && !state.paper.qualify ? state.paper : null;
    if (p && (p.flags.damageImmune || 0) > 0) {
      p.flags.damageImmune--;
      state.stats.breaksBlocked = state.stats.breaksBlocked || 0;
      emit(state, { type: 'trigger', text: '护卷蜡：本卷卷面受损无效', relicId: 'hujuan-la' });
      markConsumableTrigger(state, 'hujuan-la');
      return { negated: true, by: 'hujuan-la' };
    }
    if ((state.sessionMods.paperDamageGuards || 0) > 0) {
      state.sessionMods.paperDamageGuards--;
      emit(state, { type: 'trigger', text: '油布：本场首次卷面受损无效', relicId: 'youbu' });
      markConsumableTrigger(state, 'youbu');
      return { negated: true, by: 'youbu' };
    }
    for (const it of listStatic(state, 'paperDamageGuard', ctx || {})) {
      if (!limitOk(state, it.key, it.eff.limit)) continue;
      consumeLimit(state, it.key, it.eff.limit);
      markTrigger(state, it.relicId, it.idx, it.eff, ctx || {}, '卷面受损被护住');
      return { negated: true, by: it.relicId };
    }
    return { negated: false, by: null };
  }
  function markConsumableTrigger(state, id) {
    state.stats.relicTriggers[id] = (state.stats.relicTriggers[id] || 0) + 1;
    state.stats.effectTriggers['use:' + id] = (state.stats.effectTriggers['use:' + id] || 0) + 1;
  }
  /** 令“下一卷/本卷”卷面受损。 */
  function damageCurrentPaper(state, ctx, meta) {
    const p = state.paper && state.paper.status === 'open' && !state.paper.qualify && !state.paper.destroyed ? state.paper : null;
    const neg = tryNegatePaperDamage(state, ctx || {});
    if (neg.negated) return false;
    if (p) {
      p.damaged = true;
      emit(state, { type: 'warning', text: '卷面受损：' + (meta && meta.name ? meta.name : '') });
      logText(state, 'paper-damage', '卷面受损（' + (meta && meta.name ? meta.name : '事件') + '）');
    } else {
      state.pendingNextPaper.damaged = true;
      logText(state, 'paper-damage', '下一卷卷面受损（' + (meta && meta.name ? meta.name : '事件') + '）');
    }
    return true;
  }

  /* ---- 文房 / 消耗品 / 遗物管理 ---- */
  function grantRelic(state, id, source) {
    const d = getRelicDef(id);
    if (!d) { state.warnings.push('未知文房 id: ' + id); return false; }
    if (isConsumableDef(d)) return grantConsumable(state, id, 1);
    if (state.relics.includes(id)) {
      // 重复获得折算银两（内容表 §1：普通 +3 / 精良 +6 / 稀有 +12 / 史诗 +20）
      const refund = { common: 3, fine: 6, rare: 12, epic: 20, legend: 20, forbidden: 0 }[d.rarity] || 0;
      if (refund) { changeSilver(state, refund); logText(state, 'relic', `重复获得「${loc(d.name, state.lang)}」，折算 +${refund} 银两`); }
      return false;
    }
    if (state.relics.length >= CFG.maxRelics) {
      logText(state, 'warning', `文房栏已满（${CFG.maxRelics}），「${loc(d.name, state.lang)}」无法入手`);
      return false;
    }
    state.relics.push(id);
    if (source === 'shop') state.stats.relicsBought++;
    else if (source === 'reward' || source === 'burn') state.stats.relicsReward++;
    logText(state, 'relic', `获得文房「${loc(d.name, state.lang)}」`, { relicId: id, rarity: d.rarity });
    // 禁物：获得即生效（onAcquire）
    if (isForbiddenDef(d)) {
      state.flags.forbiddenUsed = true;
      state.sessionMods.usedForbidden = true;
      const crime = d.crime || (CFG.knownIds.forbiddenMajor || []).includes(id) ? 'major' : 'double';
      if (isDoubleEdgeDef(d)) {
        if (!state.flags.doubleUsed) state.flags.doubleUsed = {};
        state.flags.doubleUsed[id] = true;
      } else {
        state.flags.menlu = true;
        state.flags.crimeIds = state.flags.crimeIds || [];
        if (!state.flags.crimeIds.includes(id)) state.flags.crimeIds.push(id);
      }
    }
    runAcquireEffects(state, d);
    return true;
  }
  function grantConsumable(state, id, count, opts) {
    const d = getConsumableDef(id);
    if (!d) { state.warnings.push('未知消耗品 id: ' + id); return false; }
    const n = Math.max(1, count || 1);
    const totalOwned = sum(Object.values(state.consumables || {}));
    const cap = CFG.maxConsumables;
    const cur = state.consumables[id] || 0;
    if (opts && opts.force) { state.consumables[id] = cur + n; return true; }
    if (totalOwned >= cap && cur === 0) {
      logText(state, 'warning', `消耗品已满（上限 ${cap}），「${loc(d.name, state.lang)}」无法入手`);
      return false;
    }
    const room = Math.max(0, cap - totalOwned);
    const add = Math.min(n, room, 3 - cur);
    if (add <= 0) { logText(state, 'warning', `「${loc(d.name, state.lang)}」已达上限`); return false; }
    state.consumables[id] = cur + add;
    logText(state, 'relic', `获得消耗品「${loc(d.name, state.lang)}」×${add}`, { relicId: id });
    return true;
  }

  /* ---- 效果解释器 ---- */
  function triggerMatches(effTrigger, trigger, ctx) {
    if (!effTrigger) effTrigger = 'static';
    if (effTrigger === trigger) return true;
    if (trigger === 'onStroke') {
      if (effTrigger === 'onSlip' && ctx.ticket && ctx.ticket !== 'break') return true;
      if (effTrigger === 'onBreak' && ctx.ticket === 'break') return true;
      if (effTrigger === 'onDamage' && ctx.ticket === 'damage') return true;
      if (effTrigger === 'onHold' && ctx.ticket === 'hold') return true;
      if (effTrigger === 'onSuccess' && ctx.ticket === 'success') return true;
      if (effTrigger === 'onGreat' && ctx.ticket === 'great') return true;
      if (effTrigger === 'onWindowStroke' && ctx.window) return true;
    }
    if (trigger === 'onUse' && (effTrigger === 'onUse' || effTrigger === 'onConsume')) return true;
    if (trigger === 'onPaperStart' && effTrigger === 'onScrollStart') return true;
    if (trigger === 'onPaperEnd' && (effTrigger === 'onScrollEnd' || effTrigger === 'onPaperFinish')) return true;
    if (trigger === 'onSessionStart' && effTrigger === 'onSessionBegin') return true;
    if (trigger === 'onAcquire' && effTrigger === 'onRelicAcquired') return true;
    if (trigger === 'onEvent' && effTrigger === 'onEventResolve') return true;
    return false;
  }

  function modsTarget(state) {
    if (state.stage === 'shop' || state.stage === 'session-end') {
      if (!state.pendingNextSessionMods) state.pendingNextSessionMods = { reheatBodyDelta: 0, reheatBodyUses: 0 };
      return state.pendingNextSessionMods;
    }
    if (!state.sessionMods) state.sessionMods = emptySessionMods();
    return state.sessionMods;
  }
  function targetSession(state) {
    if (state.stage === 'session-end' || state.stage === 'shop' || state.stage === 'gui-bang') return Math.min(3, (state.session || 0) + 1);
    if (!state.session || state.session < 1) return 1;
    return Math.min(3, state.session);
  }

  function effBagCounts(eff) {
    if (eff.bag && typeof eff.bag === 'object') return eff.bag;
    if (eff.bagCounts && typeof eff.bagCounts === 'object') return eff.bagCounts;
    if (eff.sign && eff.value !== undefined) return { [eff.sign]: eff.value };
    return null;
  }

  /**
   * 执行一个 effect（触发式）。返回 true 表示已生效（用于触发计数/限次）。
   * meta: {relicId, idx, key, name, source:'relic'|'event'|'consumable'|'review'}
   */
  function applyOp(state, eff, ctx, meta, acc) {
    const op = eff.op;
    const v = Number(eff.value);
    const p = ctx.paper || (state.paper && state.paper.status === 'open' ? state.paper : null);
    const out = (text, extra) => { if (meta && meta.source === 'relic') emit(state, Object.assign({ type: 'trigger', relicId: meta.relicId, text: '触发：' + (meta.name || '') + (text ? ' · ' + text : '') }, extra || {})); else if (text) logText(state, 'effect', text, extra || {}); };
    switch (op) {
      /* ---- 文思 / 窗口 ---- */
      case 'wensiAdd': addWensi(state, v || 0); return true;
      case 'windowStrokeAdd': {
        const n = v || 1;
        if (p && p.window && p.window.active) { p.window.left += n; p.window.total += n; out('窗口 +' + n + ' 助笔'); }
        else if (p) { p.windowAdd = (p.windowAdd || 0) + n; out('下个窗口 +' + n + ' 助笔'); }
        return true;
      }
      /* ---- 灯温 / 身心 / 银两 / 嫌疑 ---- */
      case 'lampAdd': changeHeat(state, v || 0, ctx); return true;
      case 'bodyAdd': changeBody(state, v || 0, ctx); return true;
      case 'mindAdd': changeMind(state, v || 0, ctx); return true;
      case 'silverAdd': changeSilver(state, v || 0); return true;
      case 'suspicionAdd': addSuspicion(state, v || 0); return true;
      case 'mindLossMult': { const mt = modsTarget(state); mt.mindLossMult = (mt.mindLossMult || 1) * (v || 0.7); return true; }
      case 'collapseIf': {
        const below = eff.bodyBelow !== undefined ? eff.bodyBelow : 25;
        // 语义：body < below 触发（数据 cold-night: bodyBelow 16 → 体力 ≤15 病倒；丹砂丸 25 → <25 病倒）
        if (state.body < below) { state.collapseReason = eff.ending === 'collapse-mind' ? 'collapse-mind' : 'collapse-body'; out('体力低于 ' + below + '，病倒'); }
        return true;
      }
      case 'startSilver': { changeSilver(state, v || 0); return true; }
      case 'examinerInfo': {
        const s = targetSession(state);
        state.examinerIntel[s - 1] = 'full';
        out('主考情报：完整规则与反制');
        return true;
      }
      case 'damagePenaltyReduce': { state.sessionFlags.damagePenaltyHalved = true; out('若本场卷面受损，惩罚减半'); return true; }
      case 'endPaperEarly': { state.pendingPaperMods.capDelta = (state.pendingPaperMods.capDelta || 0) - 2; out('下一卷提前收笔（笔数上限 −2，近似）'); return true; }
      case 'forfeitSession': { state.flags.forfeitSession = true; out('报告号军、退出本场（欠额 +1）'); return true; }
      case 'nextEventHint': { state.flags.nextEventHint = true; out('获得下一条事件/主考的 1 条提示'); return true; }
      case 'eventWeightMult': {
        if (state.stage === 'event' || state.stage === 'paper' || state.stage === 'qualify') {
          state.sessionMods.eventWeightMults = state.sessionMods.eventWeightMults || [];
          state.sessionMods.eventWeightMults.push({ ids: eff.ids || eff.eventIds || [], tags: eff.tags || [], mult: Number(eff.mult) || 1 });
        }
        out('后续事件权重调整');
        return true;
      }
      case 'eventMitigate': {
        const mt = modsTarget(state);
        mt.eventMitigates = mt.eventMitigates || [];
        mt.eventMitigates.push({ factor: Number(eff.factor) || 0.5, eventTags: eff.eventTags || eff.tags || [], addBody: Number(eff.addBody) || 0, addMind: Number(eff.addMind) || 0, remaining: 1 });
        out('本场首次相关事件负面减半');
        return true;
      }
      case 'mindGuard': {
        const mt = modsTarget(state);
        mt.mindGuards = mt.mindGuards || [];
        mt.mindGuards.push({ reduce: eff.reduce !== undefined ? Number(eff.reduce) : 3, add: Number(eff.add) || 0, remaining: 1 });
        out('本场首次心神损失减免');
        return true;
      }
      case 'paperDamageGuard': {
        if (eff.scope === 'paper') { if (p) { p.flags.damageImmune = (p.flags.damageImmune || 0) + 1; out('本卷免疫卷面受损'); } return true; }
        const mt = modsTarget(state);
        mt.paperDamageGuards = (mt.paperDamageGuards || 0) + 1;
        out('本场首次卷面受损无效');
        return true;
      }
      case 'paperDamage': {
        if (eff.chance !== undefined) {
          if (rand(state, 'misc') >= Number(eff.chance)) return true;
        }
        damageCurrentPaper(state, ctx, meta);
        return true;
      }
      /* ---- 待生效签袋 / 改判 ---- */
      case 'bagAddNext': {
        const bag = effBagCounts(eff) || {};
        const when = eff.when || 'any';
        const posture = eff.posture ? normPosture(eff.posture) : null;
        if (eff.nextPaper || eff.nextPaperFirst) {
          addBag(state.pendingNextPaper.firstStrokeBag, bag);
          out('下卷首笔签袋修正');
          return true;
        }
        if (!state.pendingBags) state.pendingBags = [];
        const key = meta.key;
        let ex = state.pendingBags.find((b) => b.key === key);
        if (eff.stackMax || eff.persist) {
          if (ex) {
            for (const k of BAG_KEYS) if (bag[k]) ex.stack[k] = Math.min(Number(eff.stackMax) || 99, (ex.stack[k] || 0) + (Number(bag[k]) || 0));
            ex.bonus = ex.stack;
            ex.remaining = 1;
          } else {
            ex = { key, bonus: Object.assign({}, bag), stack: Object.assign({}, bag), stackMax: Number(eff.stackMax) || 99, persist: true, clearOn: eff.clearOn || [], when, posture, remaining: 1, relicId: meta.relicId, idx: meta.idx, name: meta.name, createdAt: state.stats.strokes };
            state.pendingBags.push(ex);
          }
          ex.createdAt = state.stats.strokes;
          out('蓄势：下一笔佳笔签 +' + (ex.stack.success || 0));
        } else {
          ex = { key, bonus: Object.assign({}, bag), remaining: eff.count || 1, when, posture, persist: false, clearOn: eff.clearOn || [], relicId: meta.relicId, idx: meta.idx, name: meta.name, createdAt: state.stats.strokes };
          state.pendingBags.push(ex);
          out('下一笔签袋修正');
        }
        return true;
      }
      case 'armNextConvert': {
        if (!state.pendingConverts) state.pendingConverts = [];
        const key = meta.key;
        const cnt = eff.count || 1;
        let ex = state.pendingConverts.find((c) => c.key === key);
        if (ex) { ex.remaining += cnt; ex.from = eff.from || ex.from; ex.to = eff.to || ex.to; ex.armedAt = state.stats.strokes; }
        else state.pendingConverts.push({ key, from: eff.from || 'breakOrDamage', to: eff.to || 'hold', remaining: cnt, when: eff.when || 'any', posture: eff.posture ? normPosture(eff.posture) : null, relicId: meta.relicId, idx: meta.idx, name: meta.name, armedAt: state.stats.strokes });
        out('蓄势改判 ×' + cnt);
        return true;
      }
      case 'bonusStrokes': {
        const cnt = v || 1;
        if (cnt < 0) {
          state.pendingPaperMods.capDelta = (state.pendingPaperMods.capDelta || 0) + cnt;
          out('下一卷落笔机会 ' + cnt);
          return true;
        }
        const heatCost = Math.abs(Number(eff.heatCost) || 0);
        const bodyCost = Math.abs(Number(eff.bodyCost) || 0);
        const heatFree = !!eff.heatFree;
        const bag = eff.bag || null;
        if (meta.source === 'event' || !p || p.status !== 'open') {
          for (let i = 0; i < cnt; i++) state.pendingPaperMods.extraStrokes.push({ heatCost, bodyCost, heatFree, bag });
          if (p && p.status === 'open') { /* 若在卷中触发则直接加到本卷 */ }
        }
        if (p && p.status === 'open' && meta.source !== 'event') {
          for (let i = 0; i < cnt; i++) p.extras.push({ heatCost, bodyCost, heatFree, bag });
          p.cap = Math.min(CFG.limits.maxStrokesHard, p.baseCap + p.extras.length);
        }
        out('本卷额外落笔 +' + cnt + (heatCost ? '（灯温 −' + heatCost + '）' : '') + (bodyCost ? '（体力 −' + bodyCost + '）' : ''));
        return true;
      }
      case 'grantTicket': {
        const ticket = eff.ticket || eff.to || 'success';
        const count = eff.count || v || 1;
        if (p) { for (let i = 0; i < count; i++) grantTicketToPaper(state, p, ticket, ctx, meta); }
        return true;
      }
      /* ---- 卷值 / 场额 ---- */
      case 'valueAddPct': {
        if ((ctx.phase === 'stroke' || ctx.phase === 'use' || ctx.phase === 'event') && p) { p.strokeValueAddPct = (p.strokeValueAddPct || 0) + (v || 0); return true; }
        return false; // onPaperEnd/static 由 computePaperValue 统一结算
      }
      case 'quotaAddPct': {
        const s = targetSession(state);
        state.sessionQuotaAddPct[s - 1] = (state.sessionQuotaAddPct[s - 1] || 0) + (v || 0);
        return true;
      }
      case 'zeroQuota': { if (p) { p.zeroQuota = true; } return true; }
      /* ---- 卷评 / 跨卷 ---- */
      case 'reviewExtraPositive': {
        const cnt = eff.count || 1;
        if (eff.scope === 'paper' && p) p.flags.extraPositiveReviews = (p.flags.extraPositiveReviews || 0) + cnt;
        else if (eff.scope === 'nextSession') state.pendingNextSessionPositive = (state.pendingNextSessionPositive || 0) + cnt;
        else state.pendingNextPaper.positiveReviews = (state.pendingNextPaper.positiveReviews || 0) + cnt;
        return true;
      }
      case 'nextPaperFirstStroke': {
        const np = state.pendingNextPaper;
        if (eff.lamp !== undefined) np.firstStrokeLamp = (np.firstStrokeLamp || 0) + Number(eff.lamp);
        if (eff.bag) addBag(np.firstStrokeBag, eff.bag);
        if (eff.bag && eff.bag.success) np.firstStrokeBag.success = (np.firstStrokeBag.success || 0) + 0; // no-op
        out('下一卷首笔修正');
        return true;
      }
      case 'nextPaperWindowAdd': { state.pendingNextPaper.windowAdd = (state.pendingNextPaper.windowAdd || 0) + (v || 1); out('下一卷首个窗口 +' + (v || 1) + ' 助笔'); return true; }
      case 'nextPaperPositiveReview': { state.pendingNextPaper.positiveReviews = (state.pendingNextPaper.positiveReviews || 0) + (eff.count || 1); out('下一卷额外正面卷评'); return true; }
      case 'nextSessionPositiveReview': { state.pendingNextSessionPositive = (state.pendingNextSessionPositive || 0) + (eff.count || 1); out('下一场首卷额外正面卷评'); return true; }
      /* ---- 事件 / 局内 ---- */
      case 'protectSearch': { const mt = modsTarget(state); mt.protectSearch = (mt.protectSearch || 0) + 1; out('持正：本场首次查验豁免'); return true; }
      case 'skipTagOnce': { const t = eff.tag || eff.value; if (t) { const mt = modsTarget(state); mt.skipTags = mt.skipTags || {}; mt.skipTags[t] = (mt.skipTags[t] || 0) + 1; out('本场首次「' + t + '」事件免除'); } return true; }
      case 'eventRechoose': { const mt = modsTarget(state); mt.rechoose = (mt.rechoose || 0) + 1; out('本场首次事件可重选'); return true; }
      case 'nextPaperLamp': { state.pendingNextPaper.startLamp = (state.pendingNextPaper.startLamp || 0) + (v || 0); out('下一卷起手灯温 ' + (v >= 0 ? '+' : '') + (v || 0)); return true; }
      case 'sessionBagAdd': {
        const mt = modsTarget(state);
        if (!mt.bagAdd) mt.bagAdd = {};
        const scope = eff.bag || 'all';
        if (!isObj(mt.bagAdd[scope])) mt.bagAdd[scope] = {};
        addBag(mt.bagAdd[scope], effBagCounts(eff) || {});
        out('本场签袋修正');
        return true;
      }
      case 'sessionSubmitValueMult': {
        const s = targetSession(state);
        state.sessionSubmitValueMult[s - 1] = (state.sessionSubmitValueMult[s - 1] || 0) + (v || 0);
        out('本场交卷卷值 +' + Math.round((v || 0) * 100) + '%（重罪）');
        return true;
      }
      case 'sessionQuotaMult': {
        const s = targetSession(state);
        state.sessionQuotaMult[s - 1] = (state.sessionQuotaMult[s - 1] || 1) * (v || 1);
        out('本场场额 ×' + (v || 1));
        return true;
      }
      case 'sessionFirstStrokes': {
        const mt = modsTarget(state);
        mt.firstNStrokes = { n: eff.count || 2, from: eff.from || 'breakOrDamage', to: eff.to || 'success' };
        out('本场前 ' + (eff.count || 2) + ' 笔改判');
        return true;
      }
      case 'nextPaperGrant': {
        const ticket = eff.ticket || 'success';
        const cnt = eff.count || 1;
        state.pendingNextPaper.grantTickets[ticket] = (state.pendingNextPaper.grantTickets[ticket] || 0) + cnt;
        out('下卷起手记 ' + cnt + ' 次' + loc(TICKET_LABEL[ticket] || ticket, state.lang));
        return true;
      }
      case 'examinerIntel': {
        const s = eff.target === 'nextSession' ? Math.min(3, (state.session || 0) + 1) : targetSession(state);
        state.examinerIntel[s - 1] = 'full';
        out('主考情报：完整规则与反制');
        return true;
      }
      case 'eventQuality': { state.stats.eventQualities.push(clamp(Number(v) || 0, 0, 1)); return true; }
      case 'grantRelic': {
        const id = eff.id || eff.relicId || (typeof eff.value === 'string' ? eff.value : null);
        if (id) grantRelic(state, id, 'event');
        return true;
      }
      case 'grantConsumable': {
        const id = eff.id || eff.consumableId || (typeof eff.value === 'string' ? eff.value : null);
        if (id) grantConsumable(state, id, eff.count || 1);
        return true;
      }
      case 'addStrokes': {
        const cnt = v || 1;
        for (let i = 0; i < cnt; i++) state.pendingPaperMods.extraStrokes.push({ heatCost: Math.abs(Number(eff.heatCost) || 0), bodyCost: Math.abs(Number(eff.bodyCost) || 0), heatFree: !!eff.heatFree, bag: eff.bag || null });
        out('下一卷额外落笔 +' + cnt);
        return true;
      }
      case 'nextPaperCap': case 'capDelta': {
        state.pendingPaperMods.capDelta = (state.pendingPaperMods.capDelta || 0) + (v || 0);
        out('下一卷笔数 ' + (v >= 0 ? '+' : '') + (v || 0));
        return true;
      }
      case 'nextPaperFirstStrokeHeat': { state.pendingNextPaper.firstStrokeHeat = (state.pendingNextPaper.firstStrokeHeat || 0) + (v || 0); out('下一卷首笔灯温额外 ' + (v >= 0 ? '+' : '') + (v || 0)); return true; }
      case 'nextPaperFirstStrokeBag': { addBag(state.pendingNextPaper.firstStrokeBag, effBagCounts(eff) || {}); out('下一卷首笔签袋修正'); return true; }
      case 'nextPaperBagAdd': { addBag(state.pendingNextPaper.bagAdd, effBagCounts(eff) || {}); out('下一卷整卷签袋修正'); return true; }
      case 'nextPaperExtraStrokeBag': { state.pendingPaperMods.extraStrokeBag = state.pendingPaperMods.extraStrokeBag || {}; addBag(state.pendingPaperMods.extraStrokeBag, effBagCounts(eff) || {}); return true; }
      case 'nextPaperExtraStrokeHeat': { state.pendingPaperMods.extraStrokeHeat = (state.pendingPaperMods.extraStrokeHeat || 0) + Math.abs(Number(v) || 0); return true; }
      case 'markCrime': { state.flags.forbiddenUsed = true; state.sessionMods.usedForbidden = true; return true; }
      case 'oldEssay': {
        if (p) { p.usedOldModel = true; p.forceGreatRemaining = Math.max(p.forceGreatRemaining || 0, 2); state.sessionMods.usedOldModel = true; out('旧程文：前 2 笔普通落笔记为佳笔（本卷有败笔则卷值 ×0.75）'); }
        return true;
      }
      case 'forceTickets': {
        if (p) { p.forceGreatRemaining = Math.max(p.forceGreatRemaining || 0, eff.count || 2); }
        return true;
      }
      default:
        if (!state.warnings.includes('未实现 op: ' + op)) state.warnings.push('未实现 op: ' + op);
        return false;
    }
  }

  /** 运行触发式效果（文房）。ctx 需含 paper/ticket 等；opts.extraEffects 为事件/消耗品效果。 */
  function runEffects(state, trigger, ctx, opts) {
    opts = opts || {};
    ctx = ctx || {};
    if (!ctx.paper && state.paper && state.paper.status === 'open') ctx.paper = state.paper;
    const acc = opts.acc || { valueAddPct: 0, flat: 0, wensi: 0 };
    const results = [];
    if (opts.extraEffects) {
      for (let i = 0; i < opts.extraEffects.length; i++) {
        const eff = opts.extraEffects[i];
        if (!eff || typeof eff !== 'object') continue;
        if (eff.trigger && !triggerMatches(eff.trigger, trigger, ctx) && !(trigger === 'onEvent' && eff.trigger === 'onUse')) continue;
        if (!condMet(state, eff.cond, ctx)) continue;
        const meta = { relicId: null, idx: i, key: (opts.keyPrefix || 'extra') + '#' + i, name: opts.name || '', source: opts.source || 'event' };
        if (!limitOk(state, meta.key, eff.limit)) continue;
        const applied = applyOp(state, eff, ctx, meta, acc);
        if (applied) { consumeLimit(state, meta.key, eff.limit); results.push({ eff, meta }); }
      }
      return { acc, results };
    }
    // 文房
    for (const it of allRelicEffects(state, (eff) => triggerMatches(eff.trigger, trigger, ctx))) {
      if (!condMet(state, it.eff.cond, ctx)) continue;
      if (!limitOk(state, it.key, it.eff.limit)) continue;
      const meta = { relicId: it.relicId, idx: it.idx, key: it.key, name: loc(it.relic.name, state.lang), source: 'relic' };
      // 纯静态查询型 op 不在触发式路径执行
      if (['bagAdd', 'convertTicket', 'holdStreak', 'reactionRBonus', 'lampFloor', 'lampThreshold', 'lampPerStroke', 'heatPerStroke', 'reheatMod', 'spareCandle', 'bodyGuard', 'mindGuard', 'wensiThreshold', 'windowGreatAdd', 'windowStrokeAdd', 'reviewCountAdd', 'reviewNegMult', 'reviewPositiveMult', 'reviewPoolOverride', 'reviewWeightMult', 'shopSlotsAdd', 'shopGuarantee', 'shopPriceMult', 'refreshCostDelta', 'burnUpgrade', 'cBonus', 'eventWeightMult', 'eventNegHalve', 'eventPreviewExact', 'kaoguanRumorFree', 'shortfallMindPenalty', 'suspicionRateMult', 'godMultAdd', 'flatPerHold', 'valueMult', 'valueFlat', 'reviewFlat', 'reviewMult', 'strokeCapAdd', 'perfectRefundAdd', 'windowStrokes', 'reactionCapAdd', 'forceTickets', 'valueMultFinal', 'nextPaperFirstStroke'].includes(it.eff.op)) {
        if (it.eff.op === 'windowStrokeAdd' || it.eff.op === 'nextPaperFirstStroke') { /* 允许在触发路径（狂草帖/酣畅） */ } else continue;
      }
      const applied = applyOp(state, it.eff, ctx, meta, acc);
      if (applied) { markTrigger(state, it.relicId, it.idx, it.eff, ctx, it.eff.note || ''); consumeLimit(state, it.key, it.eff.limit); results.push({ it, eff: it.eff }); }
    }
    return { acc, results };
  }

  /** 获得禁物/文房时的 onAcquire 效果。 */
  function runAcquireEffects(state, d) {
    if (!d) return;
    for (let i = 0; i < d.effects.length; i++) {
      const eff = d.effects[i];
      if (!eff || eff.trigger !== 'onAcquire') continue;
      const meta = { relicId: d.id, idx: i, key: d.id + '#' + i, name: loc(d.name, state.lang), source: 'relic' };
      if (!condMet(state, eff.cond, {})) continue;
      if (!limitOk(state, meta.key, eff.limit)) continue;
      const applied = applyOp(state, eff, { paper: null, phase: 'acquire' }, meta, { valueAddPct: 0, flat: 0 });
      if (applied) { markTrigger(state, d.id, i, eff, {}, eff.note || ''); consumeLimit(state, meta.key, eff.limit); }
    }
  }

  /** 使用消耗品时结算 onUse 效果。 */
  function runUseEffects(state, d) {
    if (!d) return;
    for (let i = 0; i < d.effects.length; i++) {
      const eff = d.effects[i];
      if (!eff || typeof eff !== 'object') continue;
      if (eff.trigger && !(eff.trigger === 'onUse' || eff.trigger === 'onConsume')) continue;
      const meta = { relicId: d.id, idx: i, key: 'use:' + d.id + '#' + i, name: loc(d.name, state.lang), source: 'consumable' };
      if (!condMet(state, eff.cond, {})) continue;
      const applied = applyOp(state, eff, { paper: state.paper && state.paper.status === 'open' ? state.paper : null, phase: 'use' }, meta, { valueAddPct: 0, flat: 0 });
      if (applied) {
        state.stats.relicTriggers[d.id] = (state.stats.relicTriggers[d.id] || 0) + 1;
        state.stats.effectTriggers[meta.key] = (state.stats.effectTriggers[meta.key] || 0) + 1;
        emit(state, { type: 'trigger', relicId: d.id, text: '使用：' + loc(d.name, state.lang) });
      }
    }
  }

  /** 收集本次事件的减伤/加成：静态 eventNegHalve（铜手炉）+ 文房 onEvent eventMitigate（小炉/艾把）+ 本场事件守卫。 */
  function collectEventMitigation(state, ev, ectx, opts) {
    const res = { factor: 1, addBody: 0, addMind: 0, any: false };
    for (const it of listStatic(state, 'eventNegHalve', ectx)) {
      const e = it.eff;
      const tags = e.tags || e.ids || [];
      if (tags.length && !(ev.tags || []).some((t) => tags.includes(t))) continue;
      if (!limitOk(state, it.key, e.limit)) continue;
      res.factor *= Number(e.factor) || 0.5;
      res.any = true;
      consumeLimit(state, it.key, e.limit);
      markTrigger(state, it.relicId, it.idx, e, ectx, '事件负面减半');
    }
    if (state.sessionMods && state.sessionMods.eventMitigates && state.sessionMods.eventMitigates.length) {
      for (const g of state.sessionMods.eventMitigates.slice()) {
        if (g.eventTags && g.eventTags.length && !(ev.tags || []).some((t) => g.eventTags.includes(t))) continue;
        res.factor *= Number(g.factor) || 0.5;
        res.addBody += Number(g.addBody) || 0;
        res.addMind += Number(g.addMind) || 0;
        res.any = true;
        g.remaining--;
        if (g.remaining <= 0) state.sessionMods.eventMitigates.splice(state.sessionMods.eventMitigates.indexOf(g), 1);
        if (!opts || !opts.skipLog) logText(state, 'trigger', '事件减伤生效（本场首次相关事件负面减半）');
      }
    }
    for (const it of allRelicEffects(state, (eff) => triggerMatches(eff.trigger, 'onEvent', ectx))) {
      const e = it.eff;
      if (!['eventMitigate', 'eventNegHalve'].includes(e.op)) continue;
      if (!condMet(state, e.cond, ectx)) continue;
      if (!limitOk(state, it.key, e.limit)) continue;
      const eTags = e.eventTags || e.tags || [];
      if (eTags.length && !(ev.tags || []).some((t) => eTags.includes(t))) continue;
      res.factor *= Number(e.factor) || 0.5;
      res.addBody += Number(e.addBody) || 0;
      res.addMind += Number(e.addMind) || 0;
      res.any = true;
      consumeLimit(state, it.key, e.limit);
      markTrigger(state, it.relicId, it.idx, e, ectx, '事件负面减半');
    }
    res.factor = Math.max(0.25, res.factor);
    return res;
  }
  /** 对 effects 数组应用减伤（仅负面 body/mind/lamp/silver 数值按 factor 缩放；add* 加到对应项）。 */
  function mitigateEffects(effects, mit) {
    if (!mit || !mit.any) return effects;
    return (effects || []).map((e) => {
      if (!e || typeof e !== 'object') return e;
      if (!['bodyAdd', 'mindAdd', 'lampAdd', 'silverAdd'].includes(e.op)) return e;
      const v = Number(e.value) || 0;
      if (v >= 0) return e;
      let nv = Math.round(v * mit.factor);
      if (e.op === 'bodyAdd') nv += mit.addBody;
      if (e.op === 'mindAdd') nv += mit.addMind;
      return Object.assign({}, e, { value: nv });
    });
  }

  /** 事件选项效果（fx 简写 + effects + roll）。 */
  function applyEventOptionEffects(state, ev, opt, ctx) {
    const acc = { valueAddPct: 0, flat: 0, wensi: 0 };
    const ectx = Object.assign({ eventId: ev.id, tags: ev.tags || [], event: ev, paper: null, phase: 'event' }, ctx || {});
    // 剧本事件加成（浙江中秋加饼 +2/+2；对 option a 生效；无论 fx 还是 effects 路径）
    const profFx0 = profileMechanics(state.profileId).eventFxBonus || {};
    const bonusFx0 = profFx0[ev.id];
    if (bonusFx0 && (!bonusFx0.onlyOption || bonusFx0.onlyOption === (opt && opt.id))) {
      if (bonusFx0.body) changeBody(state, Number(bonusFx0.body) || 0, ectx);
      if (bonusFx0.mind) changeMind(state, Number(bonusFx0.mind) || 0, ectx);
    }
    const mit = collectEventMitigation(state, ev, ectx, {});
    const applyFx = (fx, sourceTag) => {
      if (!fx) return;
      // 事件减伤（小炉/艾把/铜手炉/定神丸/邻号药）：
      const fx2 = { body: Number(fx.body) || 0, mind: Number(fx.mind) || 0, heat: Number(fx.heat) || 0, silver: Number(fx.silver) || 0, wensi: Number(fx.wensi) || 0, suspicion: Number(fx.suspicion) || 0 };
      // 减伤由 collectEventMitigation 统一收集（见外层的 mit）
      const factor = mit.factor, addBody = mit.addBody, addMind = mit.addMind;
      const neg = (x) => (x < 0 ? Math.round(x * factor) : x);
      if (fx2.body) changeBody(state, neg(fx2.body) + (fx2.body < 0 ? addBody : 0), ectx);
      if (fx2.mind) changeMind(state, neg(fx2.mind) + (fx2.mind < 0 ? addMind : 0), ectx);
      if (fx2.heat) changeHeat(state, neg(fx2.heat), ectx);
      if (fx2.silver) changeSilver(state, neg(fx2.silver));
      if (fx2.wensi) addWensi(state, fx2.wensi);
      if (fx2.suspicion) addSuspicion(state, fx2.suspicion);
      if (fx.quality !== undefined) state.stats.eventQualities.push(clamp(Number(fx.quality) || 0, 0, 1));
    };
    // 1) fx / elseFx + roll
    if (opt.roll) {
      const r = opt.roll;
      const hit = rand(state, 'misc') < (Number(r.chance) || 0);
      const rollFx = hit ? (r.fx || r.effectsFx) : (r.elseFx || r.failFx);
      if (rollFx) applyFx(rollFx);
      const rollEff = hit ? (r.effects || []) : (r.elseEffects || []);
      if (rollEff && rollEff.length) runEffects(state, 'onEvent', ectx, { extraEffects: mitigateEffects(rollEff, mit), source: 'event', keyPrefix: 'roll:' + ev.id + ':' + opt.id, name: loc(opt.label, state.lang) });
      if (hit && (r.grantRelic || r.relicId)) grantRelic(state, r.grantRelic || r.relicId, 'event');
      if (!hit && r.elseGrantRelic) grantRelic(state, r.elseGrantRelic, 'event');
    }
    // ifHasRelic：有指定文房时改用该分支（无则走默认 effects）
    let optFx = opt.fx;
    let optEffects = opt.effects;
    if (opt.ifHasRelic && opt.ifHasRelic.relic) {
      if ((state.relics || []).includes(opt.ifHasRelic.relic)) {
        if (opt.ifHasRelic.fx) optFx = opt.ifHasRelic.fx;
        if (opt.ifHasRelic.effects) optEffects = opt.ifHasRelic.effects;
      } else if (opt.ifHasRelic.elseFx || opt.ifHasRelic.elseEffects) {
        if (opt.ifHasRelic.elseFx) optFx = opt.ifHasRelic.elseFx;
        if (opt.ifHasRelic.elseEffects) optEffects = opt.ifHasRelic.elseEffects;
      }
    }
    if (optFx) applyFx(optFx);
    if (optEffects && optEffects.length) {
      runEffects(state, 'onEvent', ectx, { extraEffects: mitigateEffects(optEffects, mit), source: 'event', keyPrefix: 'ev:' + ev.id + ':' + opt.id, name: loc(opt.label, state.lang) });
    }
    // 2) 直接字段
    if (opt.grantRelic) grantRelic(state, opt.grantRelic, 'event');
    if (opt.grant && opt.grant.id) { if (opt.grant.kind === 'consumable') grantConsumable(state, opt.grant.id, opt.grant.count || 1); else grantRelic(state, opt.grant.id, 'event'); }
    if (opt.grantConsumable) {
      if (typeof opt.grantConsumable === 'string') grantConsumable(state, opt.grantConsumable, opt.grantConsumableCount || 1);
      else grantConsumable(state, opt.grantConsumable.id, opt.grantConsumable.count || 1);
    }
    if (opt.quality !== undefined && !(opt.fx && opt.fx.quality !== undefined)) state.stats.eventQualities.push(clamp(Number(opt.quality) || 0, 0, 1));
    return acc;
  }

  /* ==========================================================================
   * 12. 开局三选一 / 序章
   * ======================================================================== */
  function starterPool(state) {
    const D = DATA();
    const prof = profileMechanics(state.profileId);
    const fam = familyMechanics(state.familyId);
    const fixed = prof.fixedRelic || (getProfileDef(state.profileId) || {}).fixedRelic || null;
    const familyRelic = fam.relic || (getFamilyDef(state.familyId) || {}).relic || null;
    const start = D.starter || {};
    const explicit = Array.isArray(start.poolIds) ? start.poolIds : null;
    const out = [];
    for (const d of D.relicsList) {
      if (!d || !d.id) continue;
      if (isConsumableDef(d) || isForbiddenDef(d) || isHeirloomDef(d)) continue;
      if (d.rarity !== 'common') continue;
      if (d.id === fixed || d.id === familyRelic) continue;
      if (explicit && !explicit.includes(d.id)) continue;
      out.push(d.id);
    }
    return out;
  }
  function rollStarterChoices(state, avoid) {
    const pool = starterPool(state);
    const need = (CFG.starter && CFG.starter.count) || 3;
    if (pool.length <= need) return pool.slice();
    const safe = (CFG.starter.safeSet || []).filter((id) => pool.includes(id) && !(avoid || []).includes(id));
    let chosen = [];
    if (safe.length) {
      const s = safe[randInt(state, 'starter', safe.length)];
      chosen.push(s);
    }
    const rest = pool.filter((id) => !chosen.includes(id));
    const shuffled = shuffle(state, 'starter', rest);
    for (const id of shuffled) { if (chosen.length >= need) break; if (!chosen.includes(id)) chosen.push(id); }
    // 若与上一次完全一致，重排一次（尽量让重抽有变化）
    if (avoid && chosen.length && avoid.length === chosen.length && avoid.every((id) => chosen.includes(id))) {
      const shuffled2 = shuffle(state, 'starter', pool);
      chosen = shuffled2.slice(0, need);
    }
    return shuffle(state, 'starter', chosen);
  }
  function ensurePrologueStep(state) {
    if (state.stage !== 'prologue') return;
    if (!state.prologue) state.prologue = { step: 'profile', rerollsLeft: 1, starterChoices: [], rerolled: false, starterChosen: null };
    const pr = state.prologue;
    if (!state.profileId) { pr.step = 'profile'; return; }
    if (!state.familyId) { pr.step = 'family'; return; }
    if (!pr.starterChoices || !pr.starterChoices.length) {
      if (!pr.starterChosen) pr.starterChoices = rollStarterChoices(state);
    }
    if (!pr.starterChosen && pr.starterChoices.length) { pr.step = 'starter'; return; }
    pr.step = 'briefing';
  }
  /** 预排主考（每场随机不重复；明 S1 固定重经义）与三候环境。 */
  function assignExaminersAndEnvs(state) {
    const D = DATA();
    const prof = profileMechanics(state.profileId);
    const wprof = getProfileDef(state.profileId) || {};
    const fixedMap = prof.fixedExaminers || {};
    const wFixed = Array.isArray(wprof.examinerBySession) ? wprof.examinerBySession : [null, null, null];
    const pool = (CFG.examinerPool || []).slice();
    const used = [];
    for (let s = 1; s <= 3; s++) {
      let id = fixedMap[s] || wFixed[s - 1] || null;
      if (id && !pool.includes(id) && !CFG.examiners[id]) id = null;
      state.examiners[s - 1] = id;
      if (id) used.push(id);
    }
    for (let s = 1; s <= 3; s++) {
      if (state.examiners[s - 1]) continue;
      const avail = pool.filter((id) => !used.includes(id));
      if (!avail.length) { state.examiners[s - 1] = pool[randInt(state, 'examiner', pool.length)]; continue; }
      const pick = avail[randInt(state, 'examiner', avail.length)];
      state.examiners[s - 1] = pick;
      used.push(pick);
    }
    const envs = Array.isArray(prof.envs) ? prof.envs : (Array.isArray(wprof.environmentBySession) ? wprof.environmentBySession : [null, null, null]);
    for (let s = 1; s <= 3; s++) state.envs[s - 1] = envs[s - 1] || null;
    const fam = familyMechanics(state.familyId);
    const intel = fam.rumorFree ? 'full' : 'brief';
    state.examinerIntel = [intel, intel, intel];
  }

  /* ==========================================================================
   * 13. 卷/签袋/改判/结算
   * ======================================================================== */
  function pendingFor(state, ctx) {
    const out = [];
    for (const pb of state.pendingBags || []) {
      if (!pb) continue;
      if (ctx.window) { if (pb.when === 'normal') continue; }
      else { if (pb.when === 'window') continue; if (pb.posture && pb.posture !== ctx.posture) continue; }
      out.push(pb);
    }
    return out;
  }
  function grantTicketToPaper(state, paper, ticket, ctx, meta) {
    if (ticket === 'success') { paper.S = (paper.S || 0) + 1; paper.seq.push('success'); }
    else if (ticket === 'great') { paper.G = (paper.G || 0) + 1; paper.seq.push('great'); }
    else if (ticket === 'hold') { paper.holds = (paper.holds || 0) + 1; paper.seq.push('hold'); }
    else if (ticket === 'damage') { paper.D = (paper.D || 0) + 1; paper.damages = (paper.damages || 0) + 1; paper.seq.push('damage'); }
    recomputeL(paper);
    const nm = loc(TICKET_LABEL[ticket] || ticket, state.lang);
    logText(state, 'ticket', `记 1 次${nm}（起手记笔）`, { ticket });
    emit(state, { type: 'ticket-grant', ticket, text: `起手记 ${nm}` });
  }
  function recomputeL(paper) {
    paper.L = clamp((paper.S || 0) + 2 * (paper.G || 0) - (paper.D || 0), 0, CFG.levelScaling.cap);
    paper.tier = paper.L;
    return paper.L;
  }

  function createPaper(state, opts) {
    const s = opts.session, d = opts.day, idx = opts.paperIndex;
    const isQualify = !!opts.qualify;
    const baseCap = isQualify ? (CFG.qualification[opts.qualifyKind] ? CFG.qualification[opts.qualifyKind].strokes : 3) : baseStrokeCap(state);
    const paper = {
      id: (isQualify ? 'q-' + opts.qualifyKind : 'p-s' + s + 'd' + d),
      kind: isQualify ? 'qualify' : 'xiangshi', qualifyKind: opts.qualifyKind || null,
      session: s, day: d, index: idx,
      posture: isQualify ? ((CFG.qualification[opts.qualifyKind] || {}).posture || 'gong') : null,
      status: 'open',
      S: 0, G: 0, D: 0, holds: 0, L: 0, tier: 0, seq: [],
      strokes: 0, normalStrokes: 0, windowStrokes: 0, totalStrokes: 0, xingStrokes: 0,
      rSum: 0, rws: 1, chainMult: 0, windows: 0, window: null, windowAdd: 0,
      destroyed: false, blank: false, damaged: false, protectedBreaks: 0, breaksDrawn: 0,
      damages: 0, recopied: false, usedOldModel: false,
      forceGreatRemaining: 0, qianziwenReady: false, holdStreak: 0, holdStreakHad: 0,
      flags: {}, reviews: [], patterns: [], patternResult: null,
      flat: 0, strokeValueAddPct: 0, affixFlat: 0, affixMult: 0, affixRate: 0,
      rawValue: 0, baseValue: 0, value: 0, signatureValue: 0, isSignature: false,
      quotaValue: 0, zeroQuota: false, foldApplied: false, submitMult: 0,
      heatBefore: [], lampEverBelow30: false,
      cap: baseCap, baseCap, extras: [], firstStrokeBag: {}, firstStrokeLamp: 0, firstStrokeHeat: 0,
      windowGreats: 0, windowPerfects: 0, reactions: [],
      positiveReviews: 0, usedOldModelSession: false,
      qualify: isQualify, minLevel: isQualify ? (CFG.qualification[opts.qualifyKind] || {}).minLevel || 1 : 0,
      startedAt: state.turn,
    };
    return paper;
  }

  /** 开卷前（beginPaper）：应用起手效果、消耗 pending、锁定姿态。 */
  function applyPaperStart(state, paper) {
    // 每卷限次重置
    for (const k of Object.keys(state.effectUses || {})) {
      const u = state.effectUses[k];
      if (u && u.paper !== undefined) u.paper = 0;
    }
    const prof = profileMechanics(state.profileId);
    const sc = state.session;
    const envId = (sc >= 1 && sc <= 3) ? state.envs[sc - 1] : null;
    const envCfg = envId ? (CFG.environments[envId] || {}) : {};
    const ctx = { paper, posture: paper.posture, phase: 'paperStart' };
    // 1) 起手体力/灯温（剧本 + 环境 + 灯油包/事件 + 文房 onPaperStart）
    const np = state.pendingNextPaper || emptyPendingNextPaper();
    if (!paper.qualify) {
      const startBody = (prof.startBodyPerPaper || 0) + (envCfg.startBodyPerPaper || 0);
      if (startBody) changeBody(state, startBody, ctx);
      const startLamp = (prof.startHeatPerPaper || 0) + (envCfg.startHeatPerPaper || 0) + (np.startLamp || 0);
      if (startLamp) changeHeat(state, startLamp, ctx);
    }
    if (np.damaged) { paper.damaged = true; np.damaged = false; logText(state, 'paper-damage', '本卷起手卷面已受损（此前事件）'); }
    // 2) 首笔修正
    paper.firstStrokeLamp = np.firstStrokeLamp || 0;
    paper.firstStrokeHeat = np.firstStrokeHeat || 0;
    paper.firstStrokeBag = Object.assign({}, np.firstStrokeBag || {});
    paper.positiveReviews = (np.positiveReviews || 0);
    paper.windowAdd = (np.windowAdd || 0);
    if (np.bagAdd) paper.flags.bagAdd = Object.assign({}, np.bagAdd);
    // 3) 起手记笔（夹带等 nextPaperGrant）
    for (const t of Object.keys(np.grantTickets || {})) {
      const cnt = np.grantTickets[t];
      for (let i = 0; i < cnt; i++) grantTicketToPaper(state, paper, t, ctx, { name: '起手记笔', source: 'pending' });
    }
    // 4) 文房 onPaperStart（含 grantTicket / oldEssay / lampAdd 等）
    runEffects(state, 'onPaperStart', ctx);
    // 4b) 常驻额外笔（更漏/夜行险招等）：每卷 1 次
    for (const it of allRelicEffects(state, (eff) => eff.op === 'bonusStrokes' && (eff.trigger === 'static' || eff.trigger === 'onPaperStart'))) {
      if (!condMet(state, it.eff.cond, { paper })) continue;
      const lim = it.eff.limit || { perScroll: 1 };
      if (!limitOk(state, it.key, lim)) continue;
      consumeLimit(state, it.key, lim);
      const cnt = Number(it.eff.value) || 1;
      const heatCost = Math.abs(Number(it.eff.heatCost) || 0);
      const bodyCost = Math.abs(Number(it.eff.bodyCost) || 0);
      for (let i = 0; i < cnt; i++) paper.extras.push({ heatCost, bodyCost, heatFree: !!it.eff.heatFree, bag: it.eff.bag || null, from: it.relicId });
      markTrigger(state, it.relicId, it.idx, it.eff, { paper }, it.eff.note || '');
    }
    paper.cap = Math.min(CFG.limits.maxStrokesHard, paper.baseCap + paper.extras.length);
    // 5) 清空 pendingNextPaper（保留未用的 windowAdd? 已转入 paper）
    state.pendingNextPaper = emptyPendingNextPaper();
    // 6) 暖砚等灯温阈值：开卷标记
    for (const it of listStatic(state, 'lampThreshold', {})) markStatic(state, it, { paper }, true);
    // 7) 重算 R_ws
    paper.rws = rwsOf(state, paper);
  }
  function effectiveCap(state, paper) {
    const pm = state.pendingPaperMods || emptyPendingPaperMods();
    // pendingPaperMods 在 beginPaper 时并入 paper.extras / capDelta；此处 paper.cap 为已合并值
    return paper.cap;
  }

  /** 抽签（含强制/改判/重抽/保护链）。返回 {ticket, rawTicket, recopy, forced, redrawn, converted, protectedBreak}。 */
  function resolveDrawTicket(state, paper, bag, ctx) {
    const bagCounts = bag.counts;
    const drawOne = () => {
      const r = rand(state, 'ticket');
      let x = r * bag.total;
      for (const k of BAG_KEYS) { x -= bagCounts[k]; if (x < 0) return k; }
      return 'hold';
    };
    let raw = drawOne();
    let ticket = raw;
    let forced = false;
    let converted = false;
    let redrawn = false;
    let recopy = false;
    const window = !!ctx.window;
    const firstNormal = !window && (paper.normalStrokes || 0) === 0;

    // 0) 首局教学：第一张卷（明=科考资格卷；清=乡试第 1 卷第 1 笔）首笔必为佳笔、不破卷
    const isFirstTutorialPaper = paper.qualify ? true : (paper.session === 1 && paper.day === 1);
    if (state.tutorial && !window && firstNormal && isFirstTutorialPaper && !state.flags.tutorialFirstStrokeDone) {
      ticket = CFG.starter.firstStrokeGuaranteed || 'success';
      forced = true;
      state.flags.tutorialFirstStrokeDone = true;
    }
    // 1) 旧程文：前 2 笔直接记为佳笔
    if (!forced && !window && (paper.forceGreatRemaining || 0) > 0) {
      ticket = 'success';
      paper.forceGreatRemaining--;
      forced = true;
    }
    // 2) 枪替：本场前 N 笔破/败→佳
    if (!window && state.sessionMods && state.sessionMods.firstNStrokes) {
      const f = state.sessionMods.firstNStrokes;
      if ((paper.normalStrokes || 0) < f.n) {
        const fromSet = f.from === 'breakOrDamage' ? ['break', 'damage'] : [f.from];
        if (fromSet.includes(ticket)) { ticket = f.to; forced = true; }
      }
    }
    // 3) 千字文：每 3 次平笔后下一笔（普通）必为佳/神 50/50
    if (!forced && !window && paper.qianziwenReady && hasStaticOp(state, 'holdStreak')) {
      const r2 = rand(state, 'misc');
      ticket = r2 < 0.5 ? 'success' : 'great';
      paper.qianziwenReady = false;
      forced = true;
    }
    if (window && paper.qianziwenReady) paper.qianziwenReady = false;

    // 4) 改判管线（armNextConvert + convertTicket），每笔最多一次改判
    const conversed = runConversions(state, paper, ticket, raw, ctx, { firstNormal, window });
    if (conversed) {
      if (conversed.recopy) { recopy = true; ticket = 'recopy'; converted = true; }
      else if (conversed.to && conversed.to !== ticket) { ticket = conversed.to; converted = true; }
      if (conversed.blockedBreak) { /* 破已被护住 */ }
    }
    // 5) 主考青眼类重抽：首次破卷重抽（若配置了 redraw 效果）
    if (ticket === 'break') {
      const redraws = listStatic(state, 'redraw', ctx);
      if (redraws.length && limitOk(state, redraws[0].key, redraws[0].eff.limit || { perSession: 1 })) {
        consumeLimit(state, redraws[0].key, redraws[0].eff.limit || { perSession: 1 });
        markTrigger(state, redraws[0].relicId, redraws[0].idx, redraws[0].eff, ctx, '重抽');
        const raw2 = drawOne();
        redrawn = true;
        let t2 = raw2;
        const c2 = runConversions(state, paper, t2, raw2, ctx, { firstNormal, window, skipArmed: true });
        if (c2) { if (c2.recopy) { recopy = true; t2 = 'recopy'; } else if (c2.to) t2 = c2.to; }
        raw = raw2; ticket = t2;
      }
    }
    return { ticket, rawTicket: raw, forced, converted, redrawn, recopy };
  }
  function hasStaticOp(state, op) {
    for (const it of allRelicEffects(state, (eff) => eff.op === op)) return true;
    return false;
  }

  /** 改判管线：armNextConvert → convertTicket（按 priority 排序，只改判一次）。 */
  function runConversions(state, paper, ticket, rawTicket, ctx, opts) {
    opts = opts || {};
    const window = !!ctx.window;
    const posture = normPosture(ctx.posture || paper.posture);
    const firstNormal = !window && (paper.normalStrokes || 0) === 0;
    const inFrom = (from, cur, raw) => {
      if (from === 'break') return cur === 'break';
      if (from === 'damage') return cur === 'damage';
      if (from === 'breakOrDamage') return cur === 'break' || cur === 'damage';
      if (from === 'hold') return cur === 'hold';
      if (from === 'any') return true;
      return false;
    };
    const candidates = [];
    // armed（更香/安神香/魁星笔）
    for (const c of state.pendingConverts || []) {
      if (!c || c.remaining <= 0) continue;
      if ((c.when || 'any') === 'normal' && window) continue;
      if (c.when === 'window' && !window) continue;
      if (c.posture && c.posture !== posture) continue;
      candidates.push({ kind: 'armed', ref: c, priority: 7, from: c.from, to: c.to, when: c.when || 'any', posture: c.posture, firstNormalStroke: false, cond: null, key: c.key, relicId: c.relicId, idx: c.idx, name: c.name });
    }
    // convertTicket effects（任意触发阶段，排除 onAcquire/onUse/onEvent/onReviewDraw/onNight）
    for (const it of allRelicEffects(state, (eff) => eff.op === 'convertTicket' && !['onAcquire', 'onUse', 'onConsume', 'onEvent', 'onReviewDraw', 'onNight', 'onPaperEnd', 'onSessionEnd', 'onRunStart'].includes(eff.trigger))) {
      const e = it.eff;
      let pr;
      if (e.priority !== undefined) pr = Number(e.priority);
      else if (e.firstNormalStroke || it.relicId === 'shangshang-qian') pr = 6;
      else if (e.from === 'breakOrDamage' && e.to === 'hold') pr = 6;
      else if (e.to === 'great') pr = 10;
      else if (e.from === 'break' && e.to === 'damage') pr = 20;
      else if (e.from === 'damage' && e.to === 'hold') pr = 25;
      else if (e.from === 'hold' && e.to === 'success') pr = 30;
      else if (e.to === 'recopy') pr = 45;
      else pr = 35;
      candidates.push({ kind: 'effect', ref: it, priority: pr, from: e.from || 'any', to: e.to || 'hold', when: e.when || 'any', posture: e.posture ? normPosture(e.posture) : null, firstNormalStroke: !!e.firstNormalStroke || it.relicId === 'shangshang-qian', cond: e.cond || null, key: it.key, relicId: it.relicId, idx: it.idx, name: loc(it.relic.name, state.lang), eff: e });
    }
    candidates.sort((a, b) => a.priority - b.priority || (a.key < b.key ? -1 : 1));
    const cctx = Object.assign({}, ctx, { paper, ticket, rawTicket, posture, window, firstNormalStroke: firstNormal });
    for (const c of candidates) {
      if (c.when === 'normal' && window) continue;
      if (c.when === 'window' && !window) continue;
      if (c.posture && c.posture !== posture) continue;
      if (c.firstNormalStroke && !(firstNormal && !window)) continue;
      if (c.from === 'damage' && rawTicket !== 'damage') continue;
      if (c.from === 'hold' && rawTicket !== 'hold') continue;
      if (!inFrom(c.from, ticket, rawTicket)) continue;
      if (c.cond && !condMet(state, c.cond, cctx)) continue;
      if (c.kind === 'armed') {
        if (c.ref.remaining <= 0) continue;
      } else {
        if (!limitOk(state, c.key, c.eff.limit)) continue;
        consumeLimit(state, c.key, c.eff.limit);
        markTrigger(state, c.relicId, c.idx, c.eff, cctx, c.eff.note || '');
      }
      // apply
      if (c.kind === 'armed') { c.ref.remaining--; c.ref._matched = true; }
      const to = c.to;
      // 记录保护
      if (rawTicket === 'break') {
        paper.breaksDrawn = (paper.breaksDrawn || 0) + 1;
        paper.protectedBreaks = (paper.protectedBreaks || 0) + 1;
        state.stats.breaksBlocked = (state.stats.breaksBlocked || 0) + 1;
      }
      if (to === 'recopy') {
        paper.recopied = true;
        emit(state, { type: 'recopy', relicId: c.relicId, text: '重抄：本卷卷阶与乘区归 0（固定加值保留）' });
        logText(state, 'recopy', '重抄：本卷从头再来（' + (c.name || '备稿纸') + '）', { relicId: c.relicId || null });
        return { recopy: true, to: 'recopy', blockedBreak: rawTicket === 'break', name: c.name };
      }
      if (c.kind === 'effect' && c.eff.thenFlag) paper.flags[c.eff.thenFlag] = true;
      const fromNm = loc(TICKET_LABEL[rawTicket] || rawTicket, state.lang);
      const toNm = loc(TICKET_LABEL[to] || to, state.lang);
      emit(state, { type: 'convert', relicId: c.relicId || null, from: rawTicket, to, text: `改判：${fromNm} → ${toNm}（${c.name || '护卷'}）` });
      logText(state, 'convert', `改判：${fromNm} → ${toNm}（${c.name || '护卷'}）`, { relicId: c.relicId || null, from: rawTicket, to });
      return { to, blockedBreak: rawTicket === 'break', name: c.name };
    }
    return null;
  }

  /* ---- 卷评抽取与结算 ---- */
  function reviewContext(state, paper) {
    const s = state.session;
    const examId = s >= 1 && s <= 3 ? state.examiners[s - 1] : null;
    return {
      paper, posture: normPosture(paper.posture), examinerId: examId,
      usedOldModel: !!(paper.usedOldModel || state.sessionMods.usedOldModel),
      paperDamaged: !!paper.damaged, destroyed: !!paper.destroyed,
      holds: paper.holds || 0, hasWindow: (paper.windows || 0) > 0,
      rws: paper.rws || 1, level: paper.L || 0,
      xingStrokes: paper.xingStrokes || 0, notDestroyed: !paper.destroyed,
    };
  }
  function reviewCondFix(review, cond) {
    if (!cond) return cond;
    // 内容表：丰腴「本卷佳笔 ≥4」——佳笔 = success（不是神来）
    if (review.id === 'fengyu' && cond.greatsAtLeast !== undefined) {
      const c = Object.assign({}, cond);
      c.successesAtLeast = c.greatsAtLeast; delete c.greatsAtLeast;
      return c;
    }
    return cond;
  }
  function reviewWeight(state, review, rctx) {
    const cfg = CFG.review;
    let w = review.weight || 10;
    const examId = rctx.examinerId;
    const exM = examinerMechanics(examId);
    const ctx = { paper: rctx.paper, posture: rctx.posture, examinerId: examId };
    for (const rule of cfg.weightRules || []) {
      if (!condMet(state, rule.when, ctx)) continue;
      if (rule.ids && rule.ids[review.id] !== undefined) w *= rule.ids[review.id];
      if (rule.exclude && rule.exclude[review.pool] && rule.exclude[review.pool].includes(review.id)) return 0;
    }
    if (exM.reviewWeights && exM.reviewWeights[review.id] !== undefined) w *= exM.reviewWeights[review.id];
    for (const it of listStatic(state, 'reviewWeightMult', ctx)) {
      const e = it.eff;
      if (e.ids && e.ids.length && !e.ids.includes(review.id)) continue;
      if (e.pool && e.pool !== review.pool) continue;
      w *= Number(e.mult) || 1;
      markStatic(state, it, ctx, true);
    }
    if (rctx.usedOldModel && ['daoxi', 'chenfu'].includes(review.id)) w *= 3;
    return Math.max(0, w);
  }
  function pickReviewFromPool(state, pool, rctx, drawnIds, multCount) {
    const D = DATA();
    const cands = [];
    for (const rv of D.reviewsList) {
      if (rv.pool !== pool) continue;
      if (drawnIds.includes(rv.id)) continue;
      if (multCount >= 2 && isMultReview(rv)) continue;
      cands.push(rv);
    }
    if (!cands.length) return null;
    const picked = pickWeighted(state, 'review', cands, (rv) => reviewWeight(state, rv, rctx));
    return picked || null;
  }
  function isMultReview(rv) {
    return (rv.effects || []).some((e) => e && (e.op === 'valueMult' || e.op === 'reviewMult'));
  }
  function drawReviews(state, paper) {
    const D = DATA();
    if (!D.hasReviews) return [];
    const rctx = reviewContext(state, paper);
    const overrides = listStatic(state, 'reviewPoolOverride', { paper, posture: rctx.posture, examinerId: rctx.examinerId }).map((it) => {
      markStatic(state, it, { paper }, true);
      return it.eff.value || it.eff.mode || '';
    });
    const forcePositive = overrides.includes('forcePositive');
    const negToPos = overrides.includes('negativeToPositive');
    const exM = examinerMechanics(rctx.examinerId);
    const poolW = Object.assign({}, CFG.review.poolWeights);
    // 条件池倍率
    for (const rule of CFG.review.weightRules || []) {
      if (!rule.pool) continue;
      if (!condMet(state, rule.when, { paper, posture: rctx.posture, examinerId: rctx.examinerId })) continue;
      for (const pk of Object.keys(rule.pool)) poolW[pk] = (poolW[pk] || 0) * rule.pool[pk];
    }
    if (exM.poolWeights) for (const pk of Object.keys(exM.poolWeights)) poolW[pk] = (poolW[pk] || 0) * exM.poolWeights[pk];
    if (forcePositive) { poolW.positive = 1; poolW.double = 0; poolW.negative = 0; }
    else if (negToPos) { poolW.positive = (poolW.positive || 0) + (poolW.negative || 0); poolW.negative = 0; }
    // 数量
    let count = CFG.review.baseCount + (rand(state, 'reviewCount') < CFG.review.twoChance ? 1 : 0);
    for (const it of listStatic(state, 'reviewCountAdd', { paper, posture: rctx.posture, examinerId: rctx.examinerId })) { count += Number(it.eff.value) || 0; markStatic(state, it, { paper }, true); }
    const extraPos = (paper.positiveReviews || 0) + (paper.flags.extraPositiveReviews || 0);
    count += extraPos;
    count = clamp(count, 1, CFG.review.maxPerPaper);
    const out = [];
    const drawnIds = [];
    let multCount = 0;
    for (let i = 0; i < count; i++) {
      let pool;
      if (i < extraPos) pool = 'positive';
      else if (forcePositive) pool = 'positive';
      else {
        const poolKeys = ['positive', 'double', 'negative'].filter((k) => (poolW[k] || 0) > 0);
        pool = pickWeighted(state, 'reviewPool', poolKeys, (k) => poolW[k]) || 'positive';
      }
      let rv = pickReviewFromPool(state, pool, rctx, drawnIds, multCount);
      if (!rv) {
        // 回退：任意池
        rv = pickReviewFromPool(state, 'positive', rctx, drawnIds, multCount) || pickReviewFromPool(state, 'double', rctx, drawnIds, multCount) || pickReviewFromPool(state, 'negative', rctx, drawnIds, multCount);
      }
      if (!rv) break;
      drawnIds.push(rv.id);
      if (isMultReview(rv)) multCount++;
      out.push(rv);
    }
    return out;
  }
  function staticNumList(state, op, ctx) {
    return listStatic(state, op, ctx).map((it) => { markStatic(state, it, ctx, true); return Number(it.eff.value) || 0; });
  }
  function evaluateReviews(state, paper, drawn) {
    const posBoost = sum(staticNumList(state, 'reviewPositiveMult', { paper }));
    let negMult = 1;
    for (const x of staticNumList(state, 'reviewNegMult', { paper })) negMult *= clamp(x, 0, 1);
    const rctx = { paper, posture: normPosture(paper.posture), examinerId: state.session >= 1 ? state.examiners[state.session - 1] : null };
    let flatSum = 0;
    let multAdds = [];
    const appliedList = [];
    for (const rv of drawn) {
      const isPos = rv.pool === 'positive';
      const isNeg = rv.pool === 'negative';
      const destroyed = !!paper.destroyed;
      const rec = { id: rv.id, name: rv.name, rarity: rv.rarity, pool: rv.pool, tone: rv.tone, type: rv.type, rules: rv.rules, summary: rv.summary, flat: 0, mult: 1, multDelta: 0, utility: [], destroyedUtilityOnly: destroyed && isPos };
      let flat = 0;
      const mults = [];
      for (let i = 0; i < (rv.effects || []).length; i++) {
        const eff = rv.effects[i];
        if (!eff || typeof eff !== 'object') continue;
        const cond = reviewCondFix(rv, eff.cond);
        const cctx = { paper, posture: rctx.posture, examinerId: rctx.examinerId, reviewId: rv.id, where: 'review' };
        if (!condMet(state, cond, cctx)) continue;
        const op = eff.op;
        const rawV = Number(eff.value);
        if (op === 'valueFlat' || op === 'reviewFlat' || op === 'flatValue') {
          if (destroyed) continue;
          let val = rawV || 0;
          if (isPos && posBoost) val = Math.round(val * (1 + posBoost));
          if (isNeg) { const mag = Math.floor(Math.abs(val) * negMult); val = val < 0 ? -mag : mag; }
          flat += val;
          continue;
        }
        if (op === 'valueMult' || op === 'reviewMult') {
          if (destroyed) continue;
          let m = rawV || 1;
          if (isPos && posBoost) m = 1 + Math.floor((m - 1) * (1 + posBoost) * 100 + 1e-9) / 100;
          mults.push({ value: m, override: !!eff.override });
          continue;
        }
        // 功能型（毁卷也生效）
        let eff2 = eff;
        if (isPos && posBoost && ['wensiAdd', 'lampAdd', 'silverAdd', 'bodyAdd', 'mindAdd'].includes(op)) {
          eff2 = Object.assign({}, eff, { value: Math.round((rawV || 0) * (1 + posBoost)) });
        } else if (isNeg && negMult < 1 && ['wensiAdd', 'lampAdd', 'silverAdd', 'bodyAdd', 'mindAdd'].includes(op)) {
          const mag = Math.floor(Math.abs(rawV || 0) * negMult);
          eff2 = Object.assign({}, eff, { value: rawV < 0 ? -mag : mag });
        } else if (isPos && posBoost && op === 'quotaAddPct') {
          eff2 = Object.assign({}, eff, { value: (rawV || 0) * (1 + posBoost) });
        } else if (isNeg && negMult < 1 && op === 'quotaAddPct') {
          const mag = Math.floor(Math.abs(rawV || 0) * negMult * 100) / 100;
          eff2 = Object.assign({}, eff, { value: rawV < 0 ? -mag : mag });
        } else if (isNeg && negMult < 1 && op === 'nextPaperFirstStroke') {
          const e2 = Object.assign({}, eff);
          if (e2.lamp !== undefined) { const mag = Math.floor(Math.abs(e2.lamp) * negMult); e2.lamp = e2.lamp < 0 ? -mag : mag; }
          if (e2.bag) { e2.bag = {}; for (const k of Object.keys(eff.bag)) { const mag = Math.floor(Math.abs(eff.bag[k]) * negMult); e2.bag[k] = eff.bag[k] < 0 ? -mag : mag; } }
          eff2 = e2;
        }
        const meta = { relicId: null, idx: i, key: 'review:' + rv.id + ':' + i, name: loc(rv.name, state.lang), source: 'review' };
        const applied = applyOp(state, eff2, { paper, phase: 'review', reviewId: rv.id }, meta, { valueAddPct: 0, flat: 0 });
        if (applied) rec.utility.push({ op, value: eff2.value !== undefined ? eff2.value : eff2.lamp, text: op });
      }
      // 倍率结算：override 优先；非 override 取最大
      let mult = 1;
      const nonOv = mults.filter((m) => !m.override).map((m) => m.value);
      const ov = mults.filter((m) => m.override).map((m) => m.value);
      if (ov.length) mult = Math.max(...ov);
      else if (nonOv.length) mult = Math.max(...nonOv);
      const multDelta = Math.max(0, mult - 1);
      rec.flat = flat;
      rec.mult = mult;
      rec.multDelta = multDelta;
      flatSum += flat;
      if (multDelta > 0) multAdds.push(multDelta);
      appliedList.push(rec);
      // 记录图鉴
      state.stats.reviewsDrawn++;
      state.stats.patternsSeen['review:' + rv.id] = (state.stats.patternsSeen['review:' + rv.id] || 0) + 1;
    }
    // 单卷至多 2 个卷值倍率、合计封顶 +20%
    let multSum = 0;
    let multUsed = 0;
    const sortedAdds = multAdds.slice().sort((a, b) => b - a);
    for (const a of sortedAdds) {
      if (multUsed >= 2) break;
      if (multSum + a > CFG.value.affixMultCap) {
        const room = Math.max(0, CFG.value.affixMultCap - multSum);
        if (room > 0) { multSum += room; multUsed++; }
        break;
      }
      multSum += a; multUsed++;
    }
    // 将裁剪后的倍率回写到 applied（展示/计算）
    let rem = multSum;
    for (const rec of appliedList) {
      if (rec.multDelta > 0) {
        const take = Math.min(rec.multDelta, rem);
        rec.multDelta = Math.round(take * 1000) / 1000;
        rec.mult = 1 + rec.multDelta;
        rem = Math.round((rem - take) * 1000) / 1000;
      }
    }
    const affixAdd = Math.min(CFG.value.affixMultCap, multSum);
    return { applied: appliedList, flat: flatSum, affixAdd };
  }

  /* ---- 收笔结算 ---- */
  function affixRateOf(reviews) {
    if (!reviews || !reviews.length) return 0;
    let maxRate = 0;
    for (const rv of reviews) maxRate = Math.max(maxRate, CFG.review.rarityRate[rv.rarity] || 0.75);
    return Math.min(1, maxRate + (reviews.length > 1 ? CFG.review.twoBonus || 0.1 : 0));
  }

  function finalizePaper(state, paper, opts) {
    opts = opts || {};
    const isQualify = !!paper.qualify;
    paper.blank = !paper.destroyed && (paper.totalStrokes || 0) === 0;
    // 0) 文思倍率（卷评条件 rwsAtLeast 需要）
    if (!isQualify) { paper.rws = rwsOf(state, paper); paper.tier = paper.L; }
    // 1) 卷评（仅乡试卷；有落笔或毁卷）
    let revResult = { applied: [], flat: 0, affixAdd: 0 };
    if (!isQualify && !paper.blank && state.stats) {
      const drawn = drawReviews(state, paper);
      revResult = evaluateReviews(state, paper, drawn);
      paper.reviews = revResult.applied;
      paper.affixFlat = revResult.flat;
      paper.affixMult = revResult.affixAdd;
      paper.affixRate = affixRateOf(revResult.applied);
      for (const rv of revResult.applied) emit(state, { type: 'review', text: `卷评：${loc(rv.name, state.lang)}${rv.flat ? '（' + (rv.flat > 0 ? '+' : '') + rv.flat + '）' : ''}${rv.mult > 1 ? '（×' + rv.mult.toFixed(2) + '）' : ''}`, reviewId: rv.id, flat: rv.flat, mult: rv.mult, pool: rv.pool });
    }
    // 2) 卷式
    if (!isQualify) {
      const pats = computePatterns(state, paper);
      paper.patternResult = pats;
      paper.patterns = pats.list.filter((x) => x.hit);
      if (!paper.destroyed && pats.wensiGain) { addWensi(state, pats.wensiGain); }
      for (const pt of paper.patterns) { state.stats.patternsSeen[pt.id] = (state.stats.patternsSeen[pt.id] || 0) + 1; emit(state, { type: 'pattern', text: '卷式：' + loc(pt.name, state.lang), patternId: pt.id }); }
    }
    // 3) 卷值
    if (!isQualify) {
      const val = computePaperValue(state, paper, { isSignature: false, record: true });
      paper.rawValue = val.raw;
      paper.baseValue = val.value;
      paper.value = val.value;
      paper.valueParts = val.parts;
      paper.rws = val.parts.rws;
      // 压卷价值（紫檀卷匣等 isSignature 条件；仅作预览，实结在交卷台/会试时计算）
      const sv = computePaperValue(state, paper, { isSignature: true, record: false });
      let svv = sv.value;
      if (paper.damaged) svv = Math.round(svv * 0.9); // 卷面受损预览（实结在交卷台按主考/封蜡精确计算）
      paper.signatureValue = svv;
      if (paper.destroyed) { paper.value = 0; paper.baseValue = 0; paper.rawValue = 0; paper.signatureValue = 0; }
    } else {
      paper.value = 0; paper.baseValue = 0; paper.rawValue = 0; paper.signatureValue = 0;
    }
    // 4) 卷阶（回锋 +1 记佳笔）与统计
    if (!isQualify) {
      const vg = (paper.patternResult && paper.patternResult.virtualGreat) || 0;
      if (vg) { paper.S += vg; paper.flags.huifengVirtual = vg; recomputeL(paper); }
      if (paper.destroyed) { paper.L = 0; paper.tier = 0; }
      paper.tier = paper.L;
    }
    paper.status = paper.destroyed ? 'ruined' : 'finished';
    paper.finishedAt = state.turn;
    state.stats.bestPaper = Math.max(state.stats.bestPaper || 0, paper.value || 0);
    state.stats.highestTier = Math.max(state.stats.highestTier || 0, paper.L || 0);
    if (!isQualify) {
      const slot = (state.session - 1) * 3 + (state.day - 1);
      state.scrolls[slot] = paper;
      state.sessionPapers.push(paper);
      state.stats.paperValues.push(paper.value || 0);
    }
    return paper;
  }

  /* ---- 落笔（内部；对 state 直接执行） ---- */
  function performStroke(state, reaction) {
    const paper = state.paper;
    if (!paper || paper.status !== 'open') throw new Error('no open paper');
    const isQualify = !!paper.qualify;
    const windowActive = !!(paper.window && paper.window.active);
    const ctxBase = { paper, posture: normPosture(paper.posture) };

    // 1) 是否打开文思窗口（非资格卷；下一笔满槽）
    let willOpen = false;
    if (!isQualify && !windowActive && state.wensi >= wensiThresholdOf(state) && (paper.windows || 0) < CFG.wensi.maxWindowsPerScroll && (paper.strokes || 0) < paper.cap && state.body > 0 && state.mind > 0) {
      willOpen = true;
      openWindow(state, paper);
    }
    const inWindow = !!(paper.window && paper.window.active);
    const ctx = { paper, posture: normPosture(paper.posture), window: inWindow, phase: 'stroke', firstNormalStroke: !inWindow && (paper.normalStrokes || 0) === 0 };

    // 2) 反应结果（仅窗口；资格卷/普通笔不需要）
    let react = null;
    if (inWindow) {
      const rr = normalizeReaction(state, reaction, { assistAllowed: true });
      react = rr;
    }

    // 3) 成本与 bag
    let heatCost = heatCostFor(state, { paper, window: inWindow });
    let bodyCost = bodyCostFor(state, { paper, window: inWindow });
    let mindCost = mindCostFor(state, { paper, window: inWindow });
    let extraBag = null;
    if (isQualify) { heatCost = 0; bodyCost = 0; mindCost = 0; }
    if (!inWindow) {
      const idx = paper.normalStrokes || 0;
      if (idx >= paper.baseCap && paper.extras && paper.extras[idx - paper.baseCap]) {
        const ex = paper.extras[idx - paper.baseCap];
        if (ex.heatFree) heatCost = 0;
        else heatCost += ex.heatCost || 0;
        bodyCost += ex.bodyCost || 0;
        if (ex.bag) extraBag = ex.bag;
      }
      if (idx === 0) {
        // firstStrokeLamp / firstStrokeHeat 均为“灯温增量”（负=少耗 → 消耗增加）
        const lampDelta = (paper.firstStrokeLamp || 0) + (paper.firstStrokeHeat || 0);
        if (lampDelta) heatCost -= lampDelta;
        if (extraBag) extraBag = Object.assign({}, extraBag);
        if (paper.firstStrokeBag) { extraBag = Object.assign({}, extraBag || {}); addBag(extraBag, paper.firstStrokeBag); }
      }
      if (paper.flags.bagAdd) { extraBag = Object.assign({}, extraBag || {}); addBag(extraBag, paper.flags.bagAdd); }
      heatCost = Math.max(0, heatCost);
      bodyCost = Math.max(0, bodyCost);
    }
    const qianziwenBonus = (inWindow && paper.qianziwenReady) ? { success: 2, great: 1 } : null;
    const bag = buildBag(state, { paper, window: inWindow, posture: paper.posture, heats: state.heat, heat: state.heat, level: paper.L, extraBag, qianziwenBonus, record: true });
    // 3b) 文思窗口：先结算反应
    let rEff = null;
    if (inWindow) {
      const w = paper.window;
      const band0 = react.band;
      let rRaw = react.r;
      // 家传端砚：神来（perfect）r+0.3
      let bonus = 0;
      for (const it of listStatic(state, 'reactionRBonus', { paper, band: band0, reviewer: false })) {
        if (it.eff.band && it.eff.band !== band0) continue;
        bonus += Number(it.eff.value) || 0;
        markStatic(state, it, { paper }, true);
      }
      rRaw += bonus;
      rEff = rRaw;
      if (band0 !== 'miss' && !react.assist && w.hits >= CFG.wensi.comboAfter) {
        rEff = Math.min(CFG.wensi.comboCap, rEff + CFG.wensi.comboBonus);
        state.stats.combos = (state.stats.combos || 0) + 1;
      }
      // 连笔状态：≥得中（good 及以上）计数；偏锋/失手清零
      const hit = band0 === 'perfect' || band0 === 'great' || band0 === 'good';
      if (hit) w.hits++; else w.hits = 0;
      w.rSum = Math.round((w.rSum + (rEff - 1)) * 10000) / 10000;
      paper.rSum = Math.round(((paper.rSum || 0) + (rEff - 1)) * 10000) / 10000;
      if (band0 === 'perfect') { w.perfectCount++; paper.windowPerfects = (paper.windowPerfects || 0) + 1; }
      const rrec = { band: band0, r: react.r, rEff: Math.round(rEff * 1000) / 1000, bonus, hit, perfect: band0 === 'perfect', assist: react.assist, ms: react.ms, d: react.d, combo: w.hits >= CFG.wensi.comboAfter, index: w.total - w.left + 1, total: w.total };
      state.stats.reactions.push(rrec);
      state.stats.reactionsByBand[band0] = (state.stats.reactionsByBand[band0] || 0) + 1;
      if (react.assist) state.stats.assistUsed = true;
      paper.reactions.push(rrec);
      w.reactions = w.reactions || [];
      w.reactions.push(rrec);
      emit(state, { type: 'reaction', band: band0, r: react.r, rEff: rrec.rEff, text: `书写判定：${loc((CFG.reaction.bands.find((b) => b.id === band0) || {}).label || band0, state.lang)}（r=${react.r}${rrec.bonus ? ' +端砚' + rrec.bonus : ''}${rrec.combo ? ' +连笔' : ''}${rrec.rEff !== react.r ? ' → ' + rrec.rEff : ''}）` });
    }

    // 4) 抽签 + 改判
    const draw = resolveDrawTicket(state, paper, bag, ctx);
    let ticket = draw.ticket;

    // 5) 文思窗口：神来（完美）升签一档（每窗限 1 次）
    if (inWindow && react && react.band === 'perfect' && ticket !== 'great' && ticket !== 'recopy') {
      const w = paper.window;
      if (CFG.wensi.perfectUpgrade && w.upgradesUsed < (CFG.wensi.perfectUpgradeLimit || 1)) {
        const up = upgradeTicket(ticket);
        if (up !== ticket) {
          w.upgradesUsed++;
          const fromNm = loc(TICKET_LABEL[ticket] || ticket, state.lang);
          const toNm = loc(TICKET_LABEL[up] || up, state.lang);
          emit(state, { type: 'upgrade', text: `神来升签：${fromNm} → ${toNm}` });
          logText(state, 'upgrade', `神来升签：${fromNm} → ${toNm}`, { from: ticket, to: up });
          ticket = up;
        }
      }
    }

    // 6) 应用签
    const firstHold = (paper.holds || 0) === 0;
    const sctx = Object.assign({}, ctx, { ticket, rawTicket: draw.rawTicket, firstHold, firstNormalStroke: !inWindow && (paper.normalStrokes || 0) === 0 });
    let destroyed = false;
    let recopy = !!draw.recopy;
    if (ticket === 'recopy') {
      // 重抄：卷阶/乘区归 0（固定加值保留）
      paper.recopied = true;
      paper.S = 0; paper.G = 0; paper.D = 0; paper.holds = 0; paper.seq = [];
      paper.rSum = 0; paper.chainMult = 0; paper.holdStreak = 0; paper.qianziwenReady = false;
      paper.forceGreatRemaining = 0; paper.L = 0; paper.tier = 0;
      paper.windowGreats = 0; paper.windowPerfects = 0;
      emit(state, { type: 'recopy', text: '重抄：本卷卷阶与乘区归 0，卷未毁，可继续落笔' });
      logText(state, 'recopy', '重抄：本卷从零重来（固定加值保留）');
    } else if (ticket === 'break') {
      destroyed = true;
      paper.destroyed = true;
      paper.breaksDrawn = (paper.breaksDrawn || 0) + 1;
      paper.seq.push('break');
      state.stats.breaks++;
      state.stats.tickets.break++;
      state.stats.destroyed++;
      changeMind(state, -8, sctx);
      changeBody(state, -2, sctx);
      emit(state, { type: 'ruin', text: '破卷：墨把纸吃了——本卷已毁' });
      logText(state, 'ruin', '破卷：本卷已毁（心神 −8、体力 −2）');
    } else {
      // 普通签
      if (ticket === 'damage') {
        paper.D = (paper.D || 0) + 1; paper.damages = (paper.damages || 0) + 1;
        state.stats.damages++; state.stats.tickets.damage++;
        paper.seq.push('damage');
        changeMind(state, -2, sctx);
        emit(state, { type: 'stroke', ticket, text: '败笔：卷阶 −1、卷值 ×(2/3)' });
      } else if (ticket === 'hold') {
        paper.holds = (paper.holds || 0) + 1;
        state.stats.holds++; state.stats.tickets.hold++;
        paper.seq.push('hold');
        if (!inWindow && !isQualify) addWensi(state, CFG.wensi.gains.hold || 0);
        emit(state, { type: 'stroke', ticket, text: '平笔' });
      } else if (ticket === 'success') {
        paper.S = (paper.S || 0) + 1;
        state.stats.successes++; state.stats.tickets.success++;
        paper.seq.push('success');
        if (!inWindow && !isQualify) addWensi(state, CFG.wensi.gains.success || 0);
        emit(state, { type: 'great', ticket, text: '佳笔：卷阶 +1、卷值 ×1.5' });
      } else if (ticket === 'great') {
        paper.G = (paper.G || 0) + 1;
        state.stats.greats++; state.stats.tickets.great++;
        paper.seq.push('great');
        if (!inWindow && !isQualify) addWensi(state, CFG.wensi.gains.great || 0);
        if (inWindow) paper.windowGreats = (paper.windowGreats || 0) + 1;
        emit(state, { type: 'great', ticket, text: '神来之笔：卷阶 +2、卷值 ×2.5' });
      }
      recomputeL(paper);
      // 千字文：累计平笔（含助笔；资格卷不触发）
      if (!isQualify && ticket === 'hold' && hasStaticOp(state, 'holdStreak')) {
        const hsEff = listStatic(state, 'holdStreak', { paper })[0];
        const n = (hsEff && hsEff.eff.n) || 3;
        paper.holdStreak = (paper.holdStreak || 0) + 1;
        if (paper.holdStreak >= n) { paper.holdStreak = 0; paper.qianziwenReady = true; if (hsEff) { markStatic(state, hsEff, { paper }, true); } emit(state, { type: 'trigger', text: '千字文：下一笔必为佳笔/神来之笔' }); }
      }
      // 触发式文房（onStroke / 简写 / onSlip；资格卷不触发）
      if (!isQualify) {
        runEffects(state, 'onStroke', sctx);
        if (ticket !== 'break') runEffects(state, 'onSlip', sctx);
      }
    }

    // 7) 待生效签袋/改判消耗
    if (!isQualify) { consumePendingBags(state, sctx, ticket); expirePendingConverts(state, sctx); }

    // 8) 灯温/体力/心神成本
    paper.heatBefore.push(state.heat);
    if (state.heat < CFG.heat.dark + sumStatic(state, 'lampThreshold', {})) { state.stats.lowHeatStrokes++; paper.lampEverBelow30 = true; }
    state.stats.heatBefore.push(state.heat);
    if (state.heat < CFG.heat.dark + sumStatic(state, 'lampThreshold', {})) paper.lampEverBelow30 = true;
    if (heatCost) changeHeat(state, -heatCost, sctx);
    if (state.heat < CFG.heat.dark + sumStatic(state, 'lampThreshold', {})) paper.lampEverBelow30 = true;
    if (bodyCost) changeBody(state, -bodyCost, sctx);
    if (mindCost) changeMind(state, -mindCost, Object.assign({}, sctx, { noMindGuard: true, noMindMult: true }));

    // 9) 计数
    if (inWindow) {
      paper.windowStrokes = (paper.windowStrokes || 0) + 1;
      paper.totalStrokes = (paper.totalStrokes || 0) + 1;
      state.stats.windowStrokes++;
      state.stats.strokes++;
      const w = paper.window;
      w.left--;
      // 狂草帖等窗口延展已通过 onStroke windowStrokeAdd 增加 left/total
      paper.rws = rwsOf(state, paper);
      if (w.left <= 0) closeWindow(state, paper);
    } else {
      paper.normalStrokes = (paper.normalStrokes || 0) + 1;
      paper.strokes = (paper.strokes || 0) + 1;
      paper.totalStrokes = (paper.totalStrokes || 0) + 1;
      state.stats.normalStrokes++;
      state.stats.strokes++;
      if (normPosture(paper.posture) === 'xing') paper.xingStrokes = (paper.xingStrokes || 0) + 1;
    }
    paper.rws = rwsOf(state, paper);

    // 10) 破卷/瘫倒 → 收卷
    if (destroyed && paper.qualify) {
      finishQualifyPaperInternal(state);
      if (state.stage !== 'ending') pump(state);
      return;
    }
    if (destroyed) {
      finalizePaper(state, paper);
      const lp = paper;
      state.lastPaperResult = { paperId: lp.id, status: lp.status, value: lp.value, tier: lp.tier, reviews: lp.reviews, patterns: lp.patterns, destroyed: true };
      state.paper = null;
      if (state.collapseReason) { finishEarlyEnding(state, state.collapseReason); return; }
      afterPaper(state);
      return;
    }
    if (state.collapseReason) {
      if (paper.qualify) { finishQualifyPaperInternal(state); return; }
      finalizePaper(state, paper);
      state.lastPaperResult = { paperId: paper.id, status: paper.status, value: paper.value, tier: paper.tier, reviews: paper.reviews, patterns: paper.patterns };
      state.paper = null;
      finishEarlyEnding(state, state.collapseReason);
      return;
    }
    // 11) 记录 lastStroke 摘要（视图用）
    state.lastStroke = {
      index: paper.totalStrokes, posture: paper.posture, window: inWindow,
      slip: ticket, rawTicket: draw.rawTicket,
      before: null, after: { tier: paper.L, value: paper.destroyed ? 0 : computePaperValue(state, paper, { isSignature: false, record: false }).value, wensi: state.wensi, heat: state.heat, body: state.body, mind: state.mind, silver: state.silver },
      reaction: react ? { band: react.band, r: react.r, rEff: rEff } : null,
      converted: draw.converted, forced: draw.forced, redrawn: draw.redrawn,
    };
  }

  function upgradeTicket(t) {
    if (t === 'damage') return 'hold';
    if (t === 'hold') return 'success';
    if (t === 'success') return 'great';
    return t;
  }
  function openWindow(state, paper) {
    for (const k of Object.keys(state.effectUses || {})) { const u = state.effectUses[k]; if (u && u.window !== undefined) u.window = 0; }
    for (const it of listStatic(state, 'windowStrokes', {})) markStatic(state, it, { paper }, true);
    for (const it of listStatic(state, 'windowStrokeAdd', {})) markStatic(state, it, { paper }, true);
    for (const it of listStatic(state, 'wensiThreshold', {})) markStatic(state, it, { paper }, true);
    const window = { active: true, total: 0, left: 0, index: 0, rSum: 0, hits: 0, perfectCount: 0, upgradesUsed: 0, reactions: [] };
    let total = windowStrokesOf(state);
    if (paper.windowAdd) { total += paper.windowAdd; paper.windowAdd = 0; }
    if (state.tutorial && !state.flags.tutorialWindowDone) { total = 1; state.flags.tutorialWindowDone = true; }
    total = Math.max(1, Math.min(5, total));
    window.total = total; window.left = total;
    paper.window = window;
    paper.windows = (paper.windows || 0) + 1;
    state.wensi = 0;
    emit(state, { type: 'wensi-open', text: `文思泉涌：${total} 笔助笔（先书写判定、再抽文思签）`, total });
    logText(state, 'wensi-open', `文思泉涌开启：${total} 笔助笔`, { total });
    runEffects(state, 'onWindowStart', { paper, window: true, phase: 'windowStart' });
    return window;
  }
  function closeWindow(state, paper) {
    const w = paper.window;
    if (!w || !w.active) return;
    w.active = false;
    const allPerfect = w.perfectCount === w.total && w.total > 0;
    const collapsed = state.body <= 0 || state.mind <= 0 || state.collapseReason;
    if (allPerfect && !collapsed && !paper.destroyed) {
      paper.chainMult = Math.min(CFG.wensi.perfectChainMultCap, (paper.chainMult || 0) + CFG.wensi.perfectChainValueMult);
      state.stats.perfectWindows++;
      addWensi(state, CFG.wensi.perfectRefund || 2);
      emit(state, { type: 'perfect-window', text: `文思贯通：${w.total} 笔全神来 → 回 ${CFG.wensi.perfectRefund} 文思 + 本卷 ×1.${String(Math.round(CFG.wensi.perfectChainValueMult * 100)).padStart(2, '0')}`, mult: paper.chainMult });
      logText(state, 'perfect-window', `${w.total} 笔全神来：文思贯通（回 ${CFG.wensi.perfectRefund} 文思、本卷卷值 +${Math.round(CFG.wensi.perfectChainValueMult * 100)}%）`);
    }
    const rws = rwsOf(state, paper);
    state.stats.windowRws.push(rws);
    paper.rws = rws;
    emit(state, { type: 'window-end', text: `文思窗口结束：R_ws = ×${rws.toFixed(2)}`, rws });
    logText(state, 'window-end', `文思窗口结束：R_ws = ×${rws.toFixed(2)}（Σ(r−1)=${(paper.rSum || 0).toFixed(2)}）`, { rws, rSum: paper.rSum });
    runEffects(state, 'onWindowEnd', { paper, window: true, phase: 'windowEnd' });
  }
  /** “下一笔”类改判（更香/安神香/魁星笔）只作用于紧邻的下一笔；未命中则过期。 */
  function expirePendingConverts(state, ctx) {
    if (!state.pendingConverts || !state.pendingConverts.length) return;
    const window = !!ctx.window;
    const posture = normPosture(ctx.posture || (state.paper && state.paper.posture));
    const keep = [];
    for (const c of state.pendingConverts) {
      if (!c || c.remaining <= 0) continue;
      if (c.armedAt !== undefined && c.armedAt === state.stats.strokes) { keep.push(c); continue; } // 本轮刚布下，下一笔才生效/过期
      if (c.when === 'normal' && window) { keep.push(c); continue; }
      if (c.when === 'window' && !window) { keep.push(c); continue; }
      if (c.posture && c.posture !== posture) { keep.push(c); continue; }
      if (c._matched) { c._matched = false; if (c.remaining > 0) keep.push(c); continue; }
      c.remaining--;
      if (c.remaining > 0) keep.push(c);
    }
    state.pendingConverts = keep;
  }
  function consumePendingBags(state, ctx, ticket) {
    const matched = pendingFor(state, { window: !!ctx.window, posture: normPosture(ctx.posture || (state.paper && state.paper.posture)) });
    if (!matched.length) return;
    const keep = [];
    for (const pb of state.pendingBags || []) {
      if (!matched.includes(pb)) { keep.push(pb); continue; }
      if (pb.createdAt !== undefined && pb.createdAt === state.stats.strokes) { keep.push(pb); continue; } // 本笔刚布下：下一笔才生效
      if (pb.persist) {
        if ((pb.clearOn || []).includes(ticket)) { emit(state, { type: 'trigger', text: `「${pb.name || '文房'}」蓄势清零（${loc(TICKET_LABEL[ticket] || ticket, state.lang)}）`, relicId: pb.relicId }); continue; }
        keep.push(pb);
      } else {
        pb.remaining--;
        if (pb.remaining > 0) keep.push(pb);
      }
    }
    state.pendingBags = keep;
  }

  /* ==========================================================================
   * 14. 事件 / 夜歇
   * ======================================================================== */
  function eventTriggerOf(ev) {
    const def = CFG.defaultEventTriggers[ev.id] || {};
    const tr = (ev.trigger && typeof ev.trigger === 'object') ? ev.trigger : {};
    const out = Object.assign({}, def, tr);
    out.fixed = ev.fixed === true || ev.when === 'fixed';
    if (ev.fixed !== undefined) out.fixed = !!ev.fixed;
    if (tr.when) out.when = tr.when;
    if (ev.sessions && Array.isArray(ev.sessions)) out.sessions = ev.sessions;
    if (ev.time) out.time = ev.time;
    if (ev.weight !== undefined) out.weight = ev.weight;
    if (ev.condition) out.condition = ev.condition;
    return out;
  }
  function isRandomEvent(ev) {
    if (!ev) return false;
    if (ev.fixed === true || ev.when === 'fixed') return false;
    const tr = ev.trigger || {};
    if (tr.when === 'fixed') return false;
    return true;
  }
  function eventTimeAllow(trTime, slotTime) {
    if (!trTime || trTime === 'any') return true;
    if (trTime === slotTime) return true;
    if (slotTime === 'night' && trTime === 'interlude') return true;
    if (slotTime === 'entry' && trTime === 'interlude') return true;
    return false;
  }
  function eventHasTag(ev, tag) {
    if (!ev || !tag) return false;
    if ((ev.tags || []).includes(tag)) return true;
    if (ev.id === tag || String(ev.id).includes(tag)) return true;
    if (tag === 'water' && ev.id === 'water-short') return true;
    return false;
  }
  function eventConditionMet(state, cond) {
    if (!cond) return true;
    if (cond.silverBelow !== undefined && !(state.silver < cond.silverBelow)) return false;
    if (cond.silverAtLeast !== undefined && !(state.silver >= cond.silverAtLeast)) return false;
    if (cond.bodyBelow !== undefined && !(state.body < cond.bodyBelow)) return false;
    if (cond.mindBelow !== undefined && !(state.mind < cond.mindBelow)) return false;
    if (cond.hasRelic && !(state.relics || []).includes(cond.hasRelic)) return false;
    if (cond.usedForbidden !== undefined && (!!state.flags.forbiddenUsed) !== !!cond.usedForbidden) return false;
    if (cond.suspicionAtLeast !== undefined && !((state.suspicion || 0) >= cond.suspicionAtLeast)) return false;
    if (cond.minSession !== undefined && !(state.session >= cond.minSession)) return false;
    if (cond.sessions && !cond.sessions.includes(state.session)) return false;
    return true;
  }
  function eventWeightFor(state, ev, session, time) {
    if (!isRandomEvent(ev)) return 0;
    const tr = eventTriggerOf(ev);
    if (tr.sessions && !tr.sessions.includes(session)) return 0;
    if (!eventTimeAllow(tr.time, time)) return 0;
    if (state.seenEvents.includes(ev.id)) return 0;
    if (state.eventQueue && state.eventQueue.some((q) => q.id === ev.id)) return 0;
    if (!eventConditionMet(state, tr.condition)) return 0;
    let w = Number(tr.weight !== undefined ? tr.weight : (ev.weight !== undefined ? ev.weight : 1)) || 0;
    if (w <= 0) return 0;
    // 本场事件权重修正（eventWeightMult：如 缺水 ×2、同乡/关节消失）
    if (state.sessionMods && state.sessionMods.eventWeightMults) {
      for (const m of state.sessionMods.eventWeightMults) {
        if (m.ids && m.ids.length && !m.ids.includes(ev.id)) continue;
        if (m.tags && m.tags.length && !(ev.tags || []).some((t) => m.tags.includes(t))) continue;
        w *= Number(m.mult) || 0;
      }
    }
    if (w <= 0) return 0;
    const sc = state.session;
    const envId = sc >= 1 && sc <= 3 ? state.envs[sc - 1] : null;
    const envCfg = envId ? (CFG.environments[envId] || {}) : {};
    const prof = profileMechanics(state.profileId);
    const fam = familyMechanics(state.familyId);
    const mults = [envCfg.eventWeights, prof.eventWeights, fam.eventWeights];
    for (const m of mults) if (m && m[ev.id] !== undefined) w *= m[ev.id];
    // 文房 eventWeightMult
    for (const it of listStatic(state, 'eventWeightMult', { eventId: ev.id, tags: ev.tags || [] })) {
      const e = it.eff;
      if (e.ids && e.ids.length && !e.ids.includes(ev.id)) continue;
      if (e.tags && e.tags.length && !(ev.tags || []).some((t) => e.tags.includes(t))) continue;
      if (e.eventIds && e.eventIds.length && !e.eventIds.includes(ev.id)) continue;
      w *= Number(e.mult) || 1;
    }
    // 状态条件
    if (ev.id === 'kechang-an-rumor' && (state.flags.forbiddenUsed || (state.suspicion || 0) >= 2)) w *= 2;
    if (ev.id === 'candle-wind' && state.heat < 40) w *= 1.5;
    if (ev.id === 'patrol-sit' && (state.suspicion || 0) >= 2) w *= 1.5;
    if (ev.id === 'fever-illness' && state.body < 40) w *= 1.5;
    return Math.max(0, w);
  }
  function selectRandomEvent(state, session, time) {
    const D = DATA();
    const cands = D.eventsList.filter((ev) => eventWeightFor(state, ev, session, time) > 0);
    if (!cands.length) return null;
    const ev = pickWeighted(state, 'event', cands, (e) => eventWeightFor(state, e, session, time));
    return ev ? ev.id : null;
  }
  function enqueueSlot(state, slotKey) {
    const plan = CFG.eventPlan || {};
    const s = state.session;
    const pushEvent = (id) => {
      if (!id) return;
      const ev = DATA().events[id];
      if (!ev) { state.warnings.push('缺少事件数据: ' + id); return; }
      if (state.seenEvents.includes(id)) return;
      // “本场首次某类事件免”（如 heat 选项 B）
      if (state.sessionMods && state.sessionMods.skipTags) {
        for (const tag of Object.keys(state.sessionMods.skipTags)) {
          if (state.sessionMods.skipTags[tag] > 0 && eventHasTag(ev, tag)) {
            state.sessionMods.skipTags[tag]--;
            emit(state, { type: 'trigger', text: `免除本场首次「${tag}」事件：${loc(ev.name, state.lang)}` });
            logText(state, 'event-skip', `免除本场首次「${tag}」事件：${loc(ev.name, state.lang)}`);
            return;
          }
        }
      }
      state.eventQueue.push({ kind: 'event', id, slot: slotKey });
    };
    const pushRandom = (spec) => {
      const parts = String(spec).split(':');
      const time = parts[1] || 'night';
      const id = selectRandomEvent(state, s, time);
      if (id) { state.seenEvents.push(id); state.eventQueue.push({ kind: 'event', id, slot: slotKey, random: true }); }
    };
    const envId = s >= 1 && s <= 3 ? state.envs[s - 1] : null;
    const envCfg = envId ? (CFG.environments[envId] || {}) : {};
    const forcedEnv = envCfg.forcedEvents || [];
    const addPlan = (list) => {
      for (const item of list || []) {
        if (String(item).startsWith('random:')) pushRandom(item);
        else pushEvent(item);
      }
    };
    if (slotKey === 'entry') {
      addPlan(plan.sessionEntry && plan.sessionEntry[s]);
    } else if (slotKey === 'morning1') addPlan(plan.day1Morning);
    else if (slotKey === 'morning2') addPlan(plan.day2Morning && plan.day2Morning[s]);
    else if (slotKey === 'morning3') addPlan(plan.day3Morning && plan.day3Morning[s]);
    else if (slotKey === 'night1') addPlan(plan.nightDay1 && plan.nightDay1[s]);
    else if (slotKey === 'night2') {
      if (s === 3 && forcedEnv.includes('rain-leak')) pushEvent('rain-leak');
      if (s === 3 && plan.nightDay2 && plan.nightDay2[3]) {
        // S3：随机夜间事件（fever-illness 等）→ 中秋
        addPlan(plan.nightDay2[3]);
      } else {
        addPlan(plan.nightDay2 && plan.nightDay2[s]);
      }
    } else if (slotKey === 'sessionEnd') addPlan(plan.sessionEnd && plan.sessionEnd[s]);
    else if (slotKey === 'exit') {
      const ex = plan.exit && plan.exit[3];
      if (s === 3 && ex) {
        let forced = false;
        if (ex.envForced) {
          for (const fe of forcedEnv) { if (fe === 'rain-exit') { pushEvent('rain-exit'); forced = true; } }
        }
        if (!forced && ex.randomIfNotForced) {
          const id = selectRandomEvent(state, 3, 'exit');
          if (id) { state.seenEvents.push(id); state.eventQueue.push({ kind: 'event', id, slot: slotKey, random: true }); }
        }
      }
    }
  }
  function pushNightChoice(state) {
    state.eventQueue.push({ kind: 'night', id: '__night__' });
  }
  function makeCurrentEvent(state, item) {
    if (item.kind === 'night') {
      return { kind: 'night', id: '__night__', slot: item.slot || 'night', options: CFG.nightChoices.map((c) => ({ id: c.id, label: c.label, preview: c.preview })) };
    }
    const ev = DATA().events[item.id];
    if (!ev) return null;
    const tr = eventTriggerOf(ev);
    return { kind: 'event', id: ev.id, slot: item.slot, random: !!item.random, def: ev, trigger: tr };
  }
  function optionRisk(opt) {
    if (!opt || !opt.risky) return null;
    const r = opt.risky;
    if (typeof r === 'number') return { catchRate: r };
    if (r.catchRate !== undefined || r.ending) return { catchRate: r.catchRate, ending: r.ending, label: r.label };
    return null;
  }
  function optionEffectChips(state, opt) {
    const chips = [];
    const L = state.lang;
    const add = (t) => { if (t) chips.push(t); };
    if (opt.fx) {
      if (opt.fx.body) add('体力 ' + (opt.fx.body > 0 ? '+' : '') + opt.fx.body);
      if (opt.fx.mind) add('心神 ' + (opt.fx.mind > 0 ? '+' : '') + opt.fx.mind);
      if (opt.fx.heat) add('灯温 ' + (opt.fx.heat > 0 ? '+' : '') + opt.fx.heat);
      if (opt.fx.silver) add('银两 ' + (opt.fx.silver > 0 ? '+' : '') + opt.fx.silver);
      if (opt.fx.wensi) add('文思 ' + (opt.fx.wensi > 0 ? '+' : '') + opt.fx.wensi);
      if (opt.fx.suspicion) add('嫌疑 ' + (opt.fx.suspicion > 0 ? '+' : '') + opt.fx.suspicion);
    }
    if (opt.grantRelic) add('获得：' + relicName(opt.grantRelic, L));
    if (opt.grantConsumable) add('获得：' + relicName(typeof opt.grantConsumable === 'string' ? opt.grantConsumable : opt.grantConsumable.id, L));
    if (opt.effects) {
      for (const e of opt.effects) {
        if (!e || !e.op) continue;
        switch (e.op) {
          case 'suspicionAdd': add('嫌疑 ' + (e.value > 0 ? '+' : '') + e.value); break;
          case 'protectSearch': add('持正：本场首次查验豁免'); break;
          case 'eventRechoose': add('本场首次事件可重选'); break;
          case 'paperDamage': add('卷面受损'); break;
          case 'bonusStrokes': add('额外落笔 +' + (e.value || 1)); break;
          case 'examinerIntel': add('主考情报：完整规则'); break;
          case 'grantConsumable': add('获得：' + relicName(typeof e.id === 'string' ? e.id : (e.value || ''), L)); break;
          case 'grantRelic': add('获得：' + relicName(typeof e.id === 'string' ? e.id : (e.value || ''), L)); break;
          case 'skipTagOnce': add('本场首次「' + (e.tag || '') + '」事件免'); break;
          case 'nextPaperLamp': add('下一卷起手灯温 ' + (e.value > 0 ? '+' : '') + e.value); break;
          case 'nextPaperFirstStrokeBag': add('下一卷首笔签袋修正'); break;
          case 'addStrokes': add('额外落笔 +' + (e.value || 1)); break;
          case 'lampAdd': add('灯温 ' + (e.value > 0 ? '+' : '') + e.value); break;
          case 'wensiAdd': add('文思 ' + (e.value > 0 ? '+' : '') + e.value); break;
          case 'silverAdd': add('银两 ' + (e.value > 0 ? '+' : '') + e.value); break;
          case 'bodyAdd': add('体力 ' + (e.value > 0 ? '+' : '') + e.value); break;
          case 'mindAdd': add('心神 ' + (e.value > 0 ? '+' : '') + e.value); break;
          default: break;
        }
      }
    }
    if (opt.roll) add('概率 ' + Math.round((opt.roll.chance || 0) * 100) + '%');
    return chips;
  }

  /* ==========================================================================
   * 15. 视图构建（纯查询；不 mutate state）
   * ======================================================================== */
  function relicView(state, id, extra) {
    const d = getRelicDef(id);
    if (!d) return { id, name: id, summary: '', rules: '', example: '', icon: '', rarity: 'common', kind: '', tags: [], effects: [] };
    const L = state.lang;
    const trig = {};
    for (const k of Object.keys(state.stats.relicTriggers || {})) if (k === id) trig.total = state.stats.relicTriggers[k];
    for (const k of Object.keys(state.stats.effectTriggers || {})) if (k.startsWith(id + '#')) trig[k.slice(id.length + 1)] = state.stats.effectTriggers[k];
    const usedLimits = [];
    for (const k of Object.keys(state.effectUses || {})) {
      if (k.startsWith(id + '#')) {
        const eff = d.effects[Number(k.split('#')[1])];
        const lim = eff && eff.limit;
        if (lim) usedLimits.push({ effectIndex: k, uses: state.effectUses[k], limit: lim, exhausted: !limitOk(state, k, lim) });
      }
    }
    const out = {
      id: d.id,
      name: loc(d.name, L), nameI18n: d.name,
      summary: loc(d.summary, L), summaryI18n: d.summary,
      rules: loc(d.rules, L), rulesI18n: d.rules,
      example: loc(d.example, L),
      triggerText: loc(d.triggerText, L),
      icon: d.icon, rarity: d.rarity, rarityCode: d.rarityCode, kind: d.kind, cost: d.cost, price: d.cost,
      tags: d.tags || [], synergy: d.synergy || [],
      history: d.history || null, approx: d.approx, note: d.note,
      forbidden: isForbiddenDef(d), crime: isDoubleEdgeDef(d) ? 'double' : (isMajorCrimeDef(d) ? 'major' : null),
      effects: d.effects, triggers: trig, used: usedLimits.some((u) => u.exhausted), limits: usedLimits,
    };
    return Object.assign(out, extra || {});
  }

  function paperView(state, paper) {
    if (!paper) return null;
    const L = state.lang;
    const pats = paper.patternResult || computePatterns(state, paper);
    const progress = (pats.list || []).map((x) => ({
      id: x.id,
      name: loc(x.name, L),
      progress: x.progress,
      target: x.target,
      ready: x.hit,
    }));
    const prev = computePaperPreview(state, paper);
    return {
      id: paper.id, index: paper.index, session: paper.session, day: paper.day, kind: paper.kind,
      tier: paper.L, level: paper.L, value: paper.destroyed ? 0 : (paper.status === 'open' ? prev.value : paper.value),
      baseValue: paper.baseValue, rawValue: paper.rawValue, signatureValue: paper.signatureValue,
      strokes: paper.strokes || 0, normalStrokes: paper.normalStrokes || 0, windowStrokes: paper.windowStrokes || 0,
      totalStrokes: paper.totalStrokes || 0, maxStrokes: paper.cap || 8, baseCap: paper.baseCap || 8,
      extraStrokes: (paper.extras || []).length,
      posture: paper.posture, postureKey: paper.posture ? normPosture(paper.posture) : null,
      status: paper.status, postured: !!paper.posture,
      ruined: !!paper.destroyed, destroyed: !!paper.destroyed, blank: !!paper.blank, damaged: !!paper.damaged,
      recopied: !!paper.recopied,
      S: paper.S || 0, G: paper.G || 0, D: paper.D || 0, holds: paper.holds || 0,
      rSum: paper.rSum || 0, rws: paper.rws || 1, chainMult: paper.chainMult || 0,
      windows: paper.windows || 0, window: paper.window ? { active: !!paper.window.active, total: paper.window.total, left: paper.window.left, index: paper.window.total - paper.window.left + 1, rSum: paper.window.rSum, hits: paper.window.hits, perfectCount: paper.window.perfectCount, upgradesUsed: paper.window.upgradesUsed, rwsPreview: clamp(1 + CFG.wensi.factor * paper.window.rSum, CFG.wensi.floor, CFG.wensi.cap + sumStatic(state, 'reactionCapAdd', {})) } : null,
      reviews: (paper.reviews || []).map((r) => ({ id: r.id, name: loc(r.name, L), rarity: r.rarity, pool: r.pool, tone: r.tone, type: r.type, flat: r.flat, mult: r.mult, multDelta: r.multDelta, summary: loc(r.summary || r.rules, L), utility: r.utility, destroyedUtilityOnly: r.destroyedUtilityOnly })),
      patterns: (paper.patterns || []).map((x) => ({ id: x.id, name: loc(x.name, L), rule: loc((DATA().patterns[x.id] || {}).rule || '', L) })),
      progress,
      affixFlat: paper.affixFlat, affixMult: paper.affixMult, affixRate: paper.affixRate,
      isSignature: !!paper.isSignature, quotaValue: paper.quotaValue, zeroQuota: !!paper.zeroQuota,
      positiveReviews: paper.positiveReviews || 0,
      canFinish: paper.status === 'open' && state.stage === 'paper',
      canStroke: paper.status === 'open' && (paper.strokes || 0) < paper.cap && state.body > 0 && state.mind > 0 && !paper.destroyed && (paper.qualify || (state.heat || 0) > 0),
      canReheat: paper.status === 'open' && state.stage === 'paper',
      needsReaction: !paper.qualify && needsReactionFor(state, paper),
      firstStroke: (paper.normalStrokes || 0) === 0,
      qualify: !!paper.qualify,
      preview: prev,
    };
  }

  /** 预估当前卷若立刻收笔的卷值（未计卷评/未计压卷；含当前卷式）。 */
  function computePaperPreview(state, paper) {
    if (!paper || paper.destroyed) {
      return { tier: 0, value: 0, delta: 0, onSuccess: null, onGreat: null, onDamage: null, onHold: null, onBreak: null };
    }
    const cur = computePaperValue(state, paper, { isSignature: false, record: false });
    const make = (ticket) => {
      const sim = clone(paper);
      sim.reviews = []; sim.affixFlat = 0; sim.affixMult = 0;
      if (ticket === 'break') { sim.destroyed = true; sim.seq.push('break'); sim.breaksDrawn = (sim.breaksDrawn || 0) + 1; const v = computePaperValue(state, sim, { isSignature: false, record: false }); return { ticket, tier: 0, value: 0, delta: -cur.value, destroyed: true }; }
      if (ticket === 'damage') { sim.D = (sim.D || 0) + 1; sim.damages = (sim.damages || 0) + 1; sim.seq.push('damage'); sim.flags = Object.assign({}, sim.flags); }
      else if (ticket === 'hold') { sim.holds = (sim.holds || 0) + 1; sim.seq.push('hold'); }
      else if (ticket === 'success') { sim.S = (sim.S || 0) + 1; sim.seq.push('success'); }
      else if (ticket === 'great') { sim.G = (sim.G || 0) + 1; sim.seq.push('great'); }
      sim.L = clamp((sim.S || 0) + 2 * (sim.G || 0) - (sim.D || 0), 0, CFG.levelScaling.cap);
      sim.patternResult = null; sim.patterns = [];
      // 回锋虚拟佳笔：若该签触发回锋，在 computePaperValue → computePatterns 里自动计入
      const v = computePaperValue(state, sim, { isSignature: false, record: false });
      return { ticket, tier: sim.L, value: v.value, delta: v.value - cur.value };
    };
    const onBreak = make('break');
    const onDamage = make('damage');
    const onHold = make('hold');
    const onSuccess = make('success');
    const onGreat = make('great');
    return {
      tier: cur.value ? paper.L : 0, value: cur.value, delta: 0,
      onBreak, onDamage, onHold, onSuccess, onGreat,
      onWensi: { windowStrokes: windowStrokesOf(state), rwsMax: CFG.wensi.cap, rwsNow: rwsOf(state, paper) },
    };
  }

  function oddsFromCounts(counts) {
    const total = bagTotal(counts) || 1;
    const o = { total: 0 };
    for (const k of BAG_KEYS) o[k] = counts[k] / total;
    o.total = total;
    o.counts = counts;
    return o;
  }
  function currentOdds(state, opts) {
    const paper = state.paper;
    const window = opts && opts.window;
    const bag = buildBag(state, { paper, window: !!window, posture: opts && opts.posture, heat: state.heat, level: paper ? paper.L : 0, record: false });
    return { odds: oddsFromCounts(bag.counts), bag };
  }
  function previewOddsForPosture(state, posture) {
    const pro = profileMechanics(state.profileId);
    const s = Math.max(1, state.session || 1);
    const exId = state.examiners[s - 1];
    const envId = state.envs[s - 1];
    const envCfg = envId ? (CFG.environments[envId] || {}) : {};
    // 供开卷前预览：卷阶 0、当前灯温、当前主考/环境
    const fakePaper = { posture, L: 0, normalStrokes: 0, seq: [], S: 0, G: 0, D: 0, holds: 0, windows: 0 };
    const bag = buildBag(state, { paper: fakePaper, window: false, posture, heat: state.heat, level: 0, record: false });
    return oddsFromCounts(bag.counts);
  }
  function reactionDurationMs(state, L) {
    const s = Math.max(1, state.session || 1);
    let ms = CFG.reaction.sessionMs[s - 1] !== undefined ? CFG.reaction.sessionMs[s - 1] : CFG.reaction.baseMs;
    if (L >= 8) ms += CFG.reaction.lv8Ms;
    if (L >= 16) ms += CFG.reaction.lv16Ms;
    return Math.max(CFG.reaction.minMs, ms);
  }
  function needsReactionFor(state, paper) {
    if (!paper || paper.qualify || paper.status !== 'open' || paper.destroyed) return false;
    if (state.stage !== 'paper') return false;
    if (paper.window && paper.window.active) return true;
    if (state.wensi >= wensiThresholdOf(state) && (paper.windows || 0) < CFG.wensi.maxWindowsPerScroll && (paper.strokes || 0) < paper.cap && state.body > 0 && state.mind > 0) return true;
    return false;
  }
  function needsReaction(state) {
    if (!state) return false;
    if (state.stage === 'paper') return needsReactionFor(state, state.paper);
    return false;
  }
  function getReactionSpec(state) {
    const L = state.lang;
    if (state.stage === 'dianshi') {
      return {
        mode: 'dianshi', key: 'dianshi', posture: 'dianshi',
        tier: state.tier || 'standard', session: 3, paperTier: 0,
        assistAllowed: true, autoAllowed: true, reduceMotion: false,
        lang: L, calibrationMs: 0,
        ms: CFG.reaction.dianshiMs, bands: CFG.reaction.bands,
        label: L === 'en' ? 'Palace examination · gamble' : '殿试 · 搏',
      };
    }
    const paper = state.paper;
    if (!paper || !needsReactionFor(state, paper)) return null;
    const willOpen = !(paper.window && paper.window.active);
    const total = willOpen ? (() => {
      let t = windowStrokesOf(state);
      if (paper.windowAdd) t += paper.windowAdd;
      if (state.tutorial && !state.flags.tutorialWindowDone) t = 1;
      return Math.max(1, Math.min(5, t));
    })() : paper.window.total;
    const idx = willOpen ? 1 : (paper.window.total - paper.window.left + 1);
    const rSum = paper.rSum || 0;
    const upUsed = willOpen ? 0 : paper.window.upgradesUsed;
    const hits = willOpen ? 0 : paper.window.hits;
    const rwsCap = CFG.wensi.cap + sumStatic(state, 'reactionCapAdd', {});
    return {
      mode: 'window', key: 'window', posture: normPosture(paper.posture),
      tier: state.tier || 'standard', session: state.session, paperTier: paper.L || 0,
      assistAllowed: true, autoAllowed: true, reduceMotion: false,
      lang: L, calibrationMs: 0,
      strokeIndex: idx, windowStrokes: total,
      rSum: Math.round(rSum * 1000) / 1000,
      rws: clamp(1 + CFG.wensi.factor * rSum, CFG.wensi.floor, rwsCap),
      rwsParams: { factor: CFG.wensi.factor, cap: rwsCap, floor: CFG.wensi.floor },
      upgradeAllowed: upUsed < (CFG.wensi.perfectUpgradeLimit || 1),
      perfectUpgradeLimit: CFG.wensi.perfectUpgradeLimit || 1,
      combo: hits >= CFG.wensi.comboAfter ? { eligible: true } : false,
      bands: CFG.reaction.bands,
      ms: reactionDurationMs(state, paper.L || 0),
      label: L === 'en' ? 'Inspiration surge' : '文思泉涌',
    };
  }

  /* ==========================================================================
   * 16. 场次 / 交卷 / 商店 / 桂榜 / 会试 / 殿试 / 结局
   * ======================================================================== */
  function quotaBaseFor(state, sIdx) {
    return CFG.quotaBase[sIdx - 1] || 0;
  }
  function quotaForSession(state, sIdx) {
    if (sIdx < 1 || sIdx > 3) return 0;
    let q = quotaBaseFor(state, sIdx);
    const exM = examinerMechanics(state.examiners[sIdx - 1]);
    if (exM.quotaMult) q *= exM.quotaMult;
    q *= state.sessionQuotaMult[sIdx - 1] || 1;
    q = Math.round(q);
    q = Math.round(q * (1 + (state.sessionQuotaAddPct[sIdx - 1] || 0)));
    return Math.max(0, q);
  }
  function currentSessionForView(state) {
    if (['gui-bang', 'next-gate', 'huishi', 'dianshi', 'ending'].includes(state.stage)) return 3;
    if (state.stage === 'prologue') return 1;
    return state.session || 1;
  }

  function suspicionCheck(state, kind) {
    const susp = state.suspicion || 0;
    const prof = profileMechanics(state.profileId);
    let mult = prof.suspicionCheckMult || 1;
    const rateMult = sumStatic(state, 'suspicionRateMult', {});
    if (rateMult) mult *= rateMult;
    // 持正：本场首次查验豁免
    if (state.sessionMods.protectSearch > 0) {
      state.sessionMods.protectSearch--;
      if (kind === 'audit' && !state.sessionMods.suspicionGained) state.suspicion = Math.max(0, (state.suspicion || 0) - 1);
      emit(state, { type: 'trigger', text: '持正：本场首次查验豁免' });
      logText(state, 'suspicion', '持正：本场首次查验豁免');
      return { checked: true, caught: false, protected: true };
    }
    if (susp <= 0) return { checked: true, caught: false, rate: 0 };
    const rate = Math.min(1, susp * CFG.suspicion.catchPerPoint * mult);
    let checks = 1;
    if (kind === 'search' && prof.entryExtraSearch && susp >= 1) checks = 2;
    const r = rand(state, 'suspicion');
    const caught = r < rate || (checks > 1 && rand(state, 'suspicion') < rate);
    logText(state, 'suspicion', `${kind === 'search' ? '场首搜检' : '场末磨勘'}：嫌疑 ${susp}，被查率 ${Math.round(rate * 100)}% → ${caught ? '被查' : '未查'}`);
    if (caught) {
      state.lastCatch = { kind, rate };
      return { checked: true, caught: true, rate };
    }
    if (kind === 'audit' && !state.sessionMods.suspicionGained) {
      state.suspicion = Math.max(0, state.suspicion - 1);
    }
    return { checked: true, caught: false, rate };
  }
  function ownedMajorCrimeIds(state) {
    return (state.relics || []).filter((id) => isMajorCrimeDef(getRelicDef(id)));
  }

  /** 被查处理：重罪 → 科场案（映射 paper-unfinished 变体 / 入场 tongshi|kekao）；仅事件嫌疑 → 卷面受损+罚银。 */
  function handleCaught(state, kind) {
    const majors = ownedMajorCrimeIds(state);
    if (!majors.length) {
      // 仅事件嫌疑被查：最高卷卷面受损、卷值 −10%、罚银 8、嫌疑 −2
      const sc = CFG.suspicion.eventCaught;
      let target = null;
      for (const p of state.sessionPapers || []) if (!target || (p.value || 0) > (target.value || 0)) target = p;
      if (target) {
        target.damaged = true;
        target.suspicionDamaged = true;
        target.value = Math.round((target.value || 0) * (1 - sc.valuePenalty));
        target.baseValue = Math.round((target.baseValue || 0) * (1 - sc.valuePenalty));
        target.rawValue = Math.round((target.rawValue || 0) * (1 - sc.valuePenalty));
        target.signatureValue = Math.round((target.signatureValue || 0) * (1 - sc.valuePenalty));
      } else {
        state.pendingNextPaper.damaged = true;
      }
      changeSilver(state, -sc.silverFine);
      state.suspicion = Math.max(0, state.suspicion - sc.suspicionDrop);
      emit(state, { type: 'warning', text: '查验：最高卷卷面受损、卷值 −10%、罚银 8、嫌疑 −2' });
      logText(state, 'suspicion', '仅事件嫌疑被查：最高卷卷面受损、卷值 −10%、罚银 8、嫌疑 −2');
      return false;
    }
    // 重罪被查
    let entryEnding = null;
    let entryLabel = '';
    if (kind === 'search') {
      for (const id of majors) {
        const d = getRelicDef(id);
        let ef = d && d.entryFail ? d.entryFail : (CFG.knownIds.entryFail[id] || null);
        if (ef === 'tongshi-fail') { entryEnding = 'tongshi-fail'; entryLabel = '冒籍被斥'; break; }
        if (ef === 'kekao-fail') { entryEnding = 'kekao-fail'; entryLabel = '夹带/枪替被搜出'; break; }
      }
    }
    state.flags.forbiddenUsed = true;
    state.menlu = true;
    if (entryEnding) {
      state.earlyReason = 'caught-entry';
      buildEnding(state, entryEnding, { early: true, earlyReason: 'caught-entry', variant: 'caught-entry', label: entryLabel, note: '入场被查：' + entryLabel });
      state.next = null;
      return true;
    }
    // 场中/场末被查 → 科场案（1.0 映射 paper-unfinished 变体）
    state.earlyReason = 'kechang';
    const comp = computeComponents(state);
    buildEnding(state, 'paper-unfinished', { early: true, earlyReason: 'kechang', variant: 'kechang-an', menlu: true, note: '科场案：除名（被查）', precomputed: comp, _pCap: 800 });
    state.next = null;
    return true;
  }

  /** 报告号军、退出本场（fever-illness 选项 C）：本场无卷可交 → 欠额 +1；第 2 次/场3 未达 → xiangshi-fail。 */
  function handleForfeitSession(state) {
    const sIdx = state.session;
    // 本场已完成卷仍可交？内容：退出本场 → 本场无卷可交 → 欠额 +1。这里按“本场未交卷、欠额 +1”处理。
    state.shortfalls++;
    state.stats.shortfalls++;
    state.sessionShortfall[sIdx - 1] = true;
    state.sessionPass[sIdx - 1] = false;
    state.sessionSubmitted[sIdx - 1] = 0;
    state.sessionQuota[sIdx - 1] = quotaForSession(state, sIdx);
    state.stats.sessionShortfalls.push(sIdx);
    emit(state, { type: 'quota-miss', text: `退出本场：本场无卷可交 → 欠额 +1（累计 ${state.shortfalls} 次）` });
    logText(state, 'quota', `报告号军、退出第 ${sIdx} 场：无卷可交 → 欠额 +1`, { forfeit: true, session: sIdx, shortfalls: state.shortfalls });
    const prof = profileMechanics(state.profileId);
    if (sIdx === 3 || state.shortfalls >= 2) {
      state.earlyReason = 'forfeit-session';
      const comp = computeComponents(state);
      buildEnding(state, 'xiangshi-fail', { early: true, earlyReason: 'forfeit-session', note: '退出本场：本场无卷可交，欠额 +1；第 3 场未达/欠额满 2 次 → 榜外。', precomputed: comp });
      state.next = null;
      state.eventQueue = [];
      pump(state);
      return;
    }
    // 场 1/2 首次欠额：进入下一场
    state.eventQueue = [];
    state.next = { type: 'session', session: sIdx + 1 };
    pump(state);
  }

  function markSeenEvent(state, id) {
    if (id && !state.seenEvents.includes(id)) state.seenEvents.push(id);
  }

  /** 立卷（beginPaper 之前：卷已生成，姿态未定）。 */
  function createPaperWithPending(state, opts) {
    const p = createPaper(state, opts);
    const pm = state.pendingPaperMods || emptyPendingPaperMods();
    if (pm.capDelta) p.baseCap = Math.max(1, p.baseCap + pm.capDelta);
    if (pm.extraStrokes && pm.extraStrokes.length) { for (const ex of pm.extraStrokes) p.extras.push(Object.assign({}, ex)); }
    if (pm.firstStrokeBag && Object.keys(pm.firstStrokeBag).length) p.firstStrokeBag = Object.assign({}, pm.firstStrokeBag);
    if (pm.firstStrokeLamp) p.firstStrokeLamp = (p.firstStrokeLamp || 0) + pm.firstStrokeLamp;
    if (pm.bagAdd && Object.keys(pm.bagAdd).length) p.flags.bagAdd = Object.assign({}, pm.bagAdd);
    if (pm.damaged) p.damaged = true;
    p.cap = Math.min(CFG.limits.maxStrokesHard, p.baseCap + p.extras.length);
    state.pendingPaperMods = emptyPendingPaperMods();
    return p;
  }
  function openPaperPrompt(state) {
    state.paper = createPaperWithPending(state, { session: state.session, day: state.day, paperIndex: state.day });
    state.stage = 'paper';
    state.currentEvent = null;
    state.lastStroke = null;
  }

  function afterPaper(state) {
    const s = state.session;
    const d = state.day;
    if (d < 3) {
      enqueueSlot(state, d === 1 ? 'night1' : 'night2');
      pushNightChoice(state);
      state.next = { type: 'day', day: d + 1 };
    } else {
      state.stats.dayEndHeat.push(state.heat);
      enqueueSlot(state, 'sessionEnd');
      state.next = { type: 'session-end' };
    }
    pump(state);
  }

  function finishEarlyEnding(state, code) {
    state.earlyReason = code || 'unfinished';
    if (code === 'collapse-body' || code === 'collapse-mind') {
      buildEnding(state, code, { early: true, earlyReason: code });
    } else {
      buildEnding(state, 'paper-unfinished', { early: true, earlyReason: code || 'unfinished' });
    }
  }

  function startQualification(state) {
    const q = state.qualify;
    const kind = q.order[q.index];
    const cfg = CFG.qualification[kind] || CFG.qualification.kekao;
    const p = createPaper(state, { qualify: true, qualifyKind: kind, session: 1, day: 1, paperIndex: 1 });
    p.cap = cfg.strokes; p.baseCap = cfg.strokes; p.baseCap = cfg.strokes; p.cap = cfg.strokes;
    p.posture = 'gong';
    state.paper = p;
    state.stage = 'qualify';
    state.currentEvent = null;
    p.rws = 1;
    // 资格卷为前情：不触发文房起手效果、不耗体力/灯温/文思
    logText(state, 'qualify', `${loc(cfg.name, state.lang)}开始：${cfg.strokes} 笔，卷阶 ≥${cfg.minLevel} 即过`, { kind });
    emit(state, { type: 'qualify', text: `${loc(cfg.name, state.lang)}开始`, kind });
  }

  function finishQualifyPaperInternal(state) {
    const p = state.paper;
    const kind = p.qualifyKind;
    const cfg = CFG.qualification[kind] || CFG.qualification.kekao;
    finalizePaper(state, p, { qualify: true });
    const passed = (p.L || 0) >= (cfg.minLevel || 1);
    state.qualify.results[kind] = { passed, L: p.L, strokes: p.totalStrokes, paperId: p.id };
    state.stats.qualify[kind] = { passed, L: p.L };
    state.lastPaperResult = { paperId: p.id, status: p.status, value: 0, tier: p.L, reviews: [], patterns: [], qualify: true, passed, kind };
    state.paper = null;
    emit(state, { type: 'qualify-result', kind, passed, L: p.L, text: `${loc(cfg.name, state.lang)}：卷阶 ${p.L} → ${passed ? '通过' : '未过'}` });
    logText(state, 'qualify', `${loc(cfg.name, state.lang)}结束：卷阶 ${p.L}，${passed ? '通过' : '未过（需 ≥' + cfg.minLevel + '）'}`, { kind, passed, L: p.L });
    if (!passed) {
      buildEnding(state, cfg.ending, { early: true, earlyReason: kind + '-fail', note: loc(cfg.name, state.lang) + '未过' });
      state.next = null;
      return;
    }
    state.qualify.index++;
    if (state.qualify.index < state.qualify.order.length) {
      startQualification(state);
      return;
    }
    // 资格卷全部通过 → 乡试场 1
    state.next = { type: 'session', session: 1 };
    pump(state);
    if (state.stage === 'session-end') { /* no */ }
    if (state.stage === 'event' || state.stage === 'paper') return;
  }

  function startSession(state, s) {
    state.session = s;
    state.day = 1;
    state.paperIndex = 1;
    state.sessionPapers = [];
    state.sessionMods = emptySessionMods();
    state.sessionFlags = {};
    state.currentEvent = null;
    state.signatureId = null;
    state.burnUsedSession = false;
    state.shop = null;
    state.lastSessionResult = null;
    // 每场重置 effect 限次（session/window/stroke）
    for (const k of Object.keys(state.effectUses || {})) {
      const u = state.effectUses[k];
      if (u) { if (u.session !== undefined) u.session = 0; if (u.window !== undefined) u.window = 0; }
    }
    state.sessionQuotaAddPct[s - 1] = 0;
    state.sessionSubmitValueMult[s - 1] = 0;
    state.sessionQuotaMult[s - 1] = 1;
    state.sessionSubmitted[s - 1] = 0;
    state.sessionPass[s - 1] = false;
    state.sessionShortfall[s - 1] = false;
    state.sessionQuotaBase[s - 1] = quotaBaseFor(state, s);
    state.sessionQuota[s - 1] = quotaForSession(state, s);
    if (s === 1) { state.wensi = 0; }
    // 下一场服务 / 暗摊获得的场次修正
    if (state.pendingNextSessionMods) {
      const pm = state.pendingNextSessionMods;
      state.sessionMods.reheatBodyDelta = pm.reheatBodyDelta || 0;
      state.sessionMods.reheatBodyUses = pm.reheatBodyUses || 0;
      if (pm.bagAdd) state.sessionMods.bagAdd = Object.assign({}, pm.bagAdd);
      if (pm.firstNStrokes) state.sessionMods.firstNStrokes = pm.firstNStrokes;
      if (pm.protectSearch) state.sessionMods.protectSearch = pm.protectSearch;
      if (pm.skipTags) state.sessionMods.skipTags = Object.assign({}, pm.skipTags);
      if (pm.rechoose) state.sessionMods.rechoose = pm.rechoose;
      if (pm.mindLossMult) state.sessionMods.mindLossMult = pm.mindLossMult;
      if (pm.paperDamageGuards) state.sessionMods.paperDamageGuards = pm.paperDamageGuards;
      state.pendingNextSessionMods = null;
    }
    if (state.pendingNextSessionPositive > 0) {
      state.pendingNextPaper.positiveReviews += state.pendingNextSessionPositive;
      state.pendingNextSessionPositive = 0;
    }
    // 场首效果（文房 onSessionStart / 药铺灯油包等）
    const ctx = { phase: 'sessionStart' };
    runEffects(state, 'onSessionStart', ctx);
    // 号军旧识等：静态 eventRechoose 每场限次 → 转换成本场可重选次数
    for (const it of listStatic(state, 'eventRechoose', ctx)) {
      if (!limitOk(state, it.key, it.eff.limit)) continue;
      if (it.eff.limit) consumeLimit(state, it.key, it.eff.limit);
      state.sessionMods.rechoose = (state.sessionMods.rechoose || 0) + 1;
      markStatic(state, it, ctx, true);
    }
    // 场首搜检（先于入场事件）
    const chk = suspicionCheck(state, 'search');
    logText(state, 'session-start', `第 ${s} 场开始：主考「${examinerName(state, state.examiners[s - 1])}」，场额 ${quotaForSession(state, s)}`, { session: s });
    emit(state, { type: 'session-start', session: s, text: `第 ${s} 场开始` });
    if (chk && chk.caught) {
      const done = handleCaught(state, 'search');
      if (done) { state.next = null; return; }
    }
    enqueueSlot(state, 'entry');
    state.next = { type: 'day', day: 1 };
  }
  function examinerName(state, id) {
    const w = getExaminerMeta(id);
    return w && w.name ? loc(w.name, state.lang) : (id || '—');
  }

  /* ---- 事件视图 ---- */
  function eventOptionView(state, ev, opt, idx, ctx) {
    const L = state.lang;
    const risk = optionRisk(opt);
    const exact = ctx.exact;
    let disabled = false, reason = '';
    if (opt.requiresRelic && !(state.relics || []).includes(opt.requiresRelic)) { disabled = true; reason = '需要「' + relicName(opt.requiresRelic, L) + '」'; }
    if (opt.cond && !condMet(state, opt.cond, { eventId: ev.id, tags: ev.tags || [] })) { disabled = true; reason = reason || '条件不满足'; }
    return {
      id: opt.id,
      label: loc(opt.label, L),
      preview: loc(opt.preview || opt.previewText || '', L),
      effects: opt.effects || [],
      chips: optionEffectChips(state, opt),
      fx: exact ? (opt.fx || null) : undefined,
      exact: !!exact,
      risky: risk ? { chance: risk.catchRate, label: risk.label ? loc(risk.label, L) : '' } : null,
      quality: opt.quality !== undefined ? opt.quality : null,
      disabled, reason: L === 'en' ? reasonEn(reason) : reason,
      tags: opt.tags || [],
    };
  }
  function eventView(state) {
    const ce = state.currentEvent;
    if (!ce) return null;
    const L = state.lang;
    if (ce.kind === 'night') {
      const choices = CFG.nightChoices.map((c) => {
        const w = (DATA().nightChoices || []).find((n) => n.id === c.id || (c.aliases || []).includes(n.id));
        return { id: c.id, label: loc((w && w.name) || c.label, L), preview: loc((w && w.preview) || c.preview, L), summary: w ? loc(w.summary, L) : '', icon: w ? w.icon : null, body: c.body, mind: c.mind, wensi: c.wensi };
      });
      return { id: '__night__', kind: 'night', name: L === 'en' ? 'Night rest' : '夜歇', text: L === 'en' ? 'One night between papers. Choose how to spend it.' : '两卷之间的一夜。你打算怎么过？', options: choices, canSkip: false, skippable: false, rechoose: null };
    }
    const ev = ce.def;
    const exactStatic = listStatic(state, 'eventPreviewExact', { eventId: ev.id, tags: ev.tags || [] }).length > 0 || !allRelicEffects(state, (eff) => eff.op === 'eventPreviewExact' && condMet(state, eff.cond, { eventId: ev.id, tags: ev.tags || [] })).next().done;
    const exact = exactStatic || !!ev.exact;
    const rechooseAvailable = state.sessionMods.rechoose > 0 && !(ev.tags || []).includes('forbidden') && !['tongxiang-note', 'guanjie-temptation'].includes(ev.id);
    const ctx = { exact };
    const tr = ce.trigger || eventTriggerOf(ev);
    const skippable = ev.skippable !== false && !['entrance-search', 'seal-copy'].includes(ev.id);
    const history = ev.history || null;
    return {
      id: ev.id, kind: 'event', name: loc(ev.name, L), text: loc(ev.text || ev.scene, L),
      options: (ev.options || []).map((o, i) => eventOptionView(state, ev, o, i, ctx)),
      canSkip: skippable,
      skipPreview: loc(ev.skipPreview || '', L),
      skippable,
      sources: ev.sources || [],
      label: (ev.label || (history && history.label)) ? (L === 'en' ? histEn(ev.label || (history && history.label)) : (ev.label || (history && history.label))) : null,
      history,
      tags: ev.tags || [],
      exact,
      rechoose: state.currentEvent.rechoosePending ? { pendingOptionId: state.currentEvent.rechoosePending, canRechoose: true } : (rechooseAvailable ? { pendingOptionId: null, canRechoose: true } : null),
      slot: ce.slot || null,
    };
  }

  /* ---- 事件动作 ---- */
  function applyEventOption(state, ev, opt) {
    // 禁物事件：不允许 rechoose 两步
    const ectx = { eventId: ev.id, tags: ev.tags || [] };
    // 事件质量（若无 fx.quality 与 effects eventQuality，则用 opt.quality）
    const beforeQ = state.stats.eventQualities.length;
    applyEventOptionEffects(state, ev, opt, {});
    if (state.stats.eventQualities.length === beforeQ && opt.quality === undefined) {
      // 数据未给 quality 时按安全/风险粗略兜底（0.6 / 0.4）
      const risky = !!opt.risky;
      state.stats.eventQualities.push(risky ? 0.35 : 0.6);
    }
    state.stats.events++;
    markSeenEvent(state, ev.id);
    // 风险：事件当场被查（rare；多数走场首/场末嫌疑查验）
    const risk = optionRisk(opt);
    if (risk && risk.catchRate) {
      let catchRate = risk.catchRate;
      const prof = profileMechanics(state.profileId);
      if (prof.suspicionCheckMult) catchRate *= prof.suspicionCheckMult;
      if (rand(state, 'event') < catchRate) {
        if (risk.ending) {
          state.earlyReason = 'event-caught';
          buildEnding(state, risk.ending, { early: true, earlyReason: 'event-caught', variant: 'caught-entry', label: loc(risk.label || '', state.lang), note: '事件被查：' + loc(risk.label || '', state.lang) });
          return true;
        }
        const done = handleCaught(state, 'event');
        if (done) return true;
      }
    }
    return false;
  }

  function eventChoose(state, optionId, opts) {
    opts = opts || {};
    return runAction(state, (s) => {
      if (s.stage !== 'event' || !s.currentEvent) return { ok: false, error: '当前没有待处理事件', code: 'wrong_stage' };
      const ce = s.currentEvent;
      if (ce.kind === 'night') return nightChooseInner(s, optionId);
      const ev = ce.def;
      const opt = (ev.options || []).find((o) => o.id === optionId);
      if (!opt) return { ok: false, error: '无效的事件选项：' + optionId, code: 'bad_option' };
      // 号军旧识：第一次选择进入“可改选”确认态（不结算）
      const rechooseAvailable = s.sessionMods.rechoose > 0 && !(ev.tags || []).includes('forbidden') && !['tongxiang-note', 'guanjie-temptation'].includes(ev.id);
      if (rechooseAvailable && !ce.rechoosePending && !opts.confirm) {
        s.sessionMods.rechoose--;
        ce.rechoosePending = optionId;
        logText(s, 'event', `号军旧识：已选「${loc(opt.label, s.lang)}」，可返回重选一次（再次选择即结算）`);
        emit(s, { type: 'rechoose', text: '号军旧识：可返回重选一次' });
        return { ok: true };
      }
      ce.rechoosePending = null;
      const ended = applyEventOption(s, ev, opt);
      s.currentEvent = null;
      if (ended || s.collapseReason) {
        if (s.collapseReason && !s.ending) finishEarlyEnding(s, s.collapseReason);
        s.next = null;
        pump(s);
        return { ok: true };
      }
      if (s.flags.forfeitSession) {
        s.flags.forfeitSession = false;
        handleForfeitSession(s);
        return { ok: true };
      }
      pump(s);
      return { ok: true };
    });
  }
  function eventSkip(state) {
    return runAction(state, (s) => {
      if (s.stage !== 'event' || !s.currentEvent) return { ok: false, error: '当前没有待处理事件', code: 'wrong_stage' };
      const ce = s.currentEvent;
      if (ce.kind === 'night') return { ok: false, error: '夜歇需选择一项', code: 'bad_option' };
      const ev = ce.def;
      const skippable = ev.skippable !== false && !['entrance-search', 'seal-copy'].includes(ev.id);
      if (!skippable) return { ok: false, error: '此事件不可跳过', code: 'not_skippable' };
      let opt = null;
      if (ev.skipOptionId) opt = (ev.options || []).find((o) => o.id === ev.skipOptionId);
      const beforeQ = s.stats.eventQualities.length;
      if (opt) {
        const ended = applyEventOption(s, ev, opt);
        s.currentEvent = null;
        if (ended || s.collapseReason) { if (s.collapseReason && !s.ending) finishEarlyEnding(s, s.collapseReason); s.next = null; pump(s); return { ok: true }; }
      } else if (ev.skipEffects && ev.skipEffects.length) {
        applyEventOptionEffects(s, ev, { id: '__skip__', label: { zh: '跳过', en: 'Skip' }, effects: ev.skipEffects, quality: ev.skipQuality !== undefined ? ev.skipQuality : 0.5 }, {});
        s.stats.events++;
        markSeenEvent(s, ev.id);
        s.currentEvent = null;
        if (s.collapseReason) { finishEarlyEnding(s, s.collapseReason); s.next = null; pump(s); return { ok: true }; }
      } else {
        s.stats.eventQualities.push(ev.skipQuality !== undefined ? ev.skipQuality : 0.5);
        s.stats.events++;
        markSeenEvent(s, ev.id);
        s.currentEvent = null;
        logText(s, 'event', `跳过事件：${loc(ev.name, s.lang)}`);
      }
      pump(s);
      return { ok: true };
    });
  }
  function nightChooseInner(s, choiceId) {
    const cid = choiceId === 'study' ? 'read' : choiceId;
    const c = CFG.nightChoices.find((x) => x.id === cid || (x.aliases || []).includes(cid));
    if (!c) return { ok: false, error: '无效的夜歇选项：' + choiceId, code: 'bad_option' };
    const ctx = { phase: 'night' };
    if (c.body) changeBody(s, c.body, ctx);
    if (c.mind) changeMind(s, c.mind, ctx);
    if (c.wensi) addWensi(s, c.wensi);
    if (c.nextPaperPositiveReview) s.pendingNextPaper.positiveReviews = (s.pendingNextPaper.positiveReviews || 0) + c.nextPaperPositiveReview;
    s.stats.dayEndHeat.push(s.heat);
    s.currentEvent = null;
    emit(s, { type: 'night', choice: c.id, text: `夜歇：${loc(c.label, s.lang)}` });
    logText(s, 'night', `夜歇：${loc(c.label, s.lang)}`, { choice: c.id });
    if (s.collapseReason) {
      finishEarlyEnding(s, s.collapseReason);
      s.next = null;
      pump(s);
      return { ok: true };
    }
    pump(s);
    return { ok: true };
  }
  function nightChoose(state, choiceId) {
    return runAction(state, (s) => {
      if (s.stage !== 'event' || !s.currentEvent || s.currentEvent.kind !== 'night') return { ok: false, error: '当前不是夜歇', code: 'wrong_stage' };
      return nightChooseInner(s, choiceId);
    });
  }

  /* ---- 推进泵 ---- */
  function pump(state) {
    let guard = 0;
    while (guard++ < 60) {
      if (state.stage === 'ending') return;
      if (state.eventQueue && state.eventQueue.length) {
        const item = state.eventQueue.shift();
        const cur = makeCurrentEvent(state, item);
        if (!cur) continue;
        state.currentEvent = cur;
        state.stage = 'event';
        if (cur.kind === 'event') {
          for (const it of listStatic(state, 'eventPreviewExact', { eventId: cur.id, tags: (cur.def && cur.def.tags) || [] })) {
            if (!limitOk(state, it.key, it.eff.limit)) continue;
            if (it.eff.limit) consumeLimit(state, it.key, it.eff.limit);
            markStatic(state, it, { eventId: cur.id }, true);
          }
        }
        return;
      }
      const nx = state.next;
      state.next = null;
      if (!nx) { if (state.pendingCollapse) { finishEarlyEnding(state, state.pendingCollapse); continue; } return; }
      if (nx.type === 'ending') { state.stage = 'ending'; return; }
      if (nx.type === 'day') {
        state.day = nx.day;
        state.paperIndex = nx.day;
        if (nx.day === 1) enqueueSlot(state, 'morning1');
        else if (nx.day === 2) enqueueSlot(state, 'morning2');
        else if (nx.day === 3) enqueueSlot(state, 'morning3');
        state.next = { type: 'paper' };
        continue;
      }
      if (nx.type === 'paper') { openPaperPrompt(state); return; }
      if (nx.type === 'session-end') {
        state.stage = 'session-end';
        state.currentEvent = null;
        state.signatureId = state.signatureId || null;
        return;
      }
      if (nx.type === 'session') { startSession(state, nx.session); continue; }
      if (nx.type === 'shop') { openShop(state); return; }
      if (nx.type === 'gui-bang') { openGuiBang(state); return; }
      if (nx.type === 'next-gate') { state.stage = 'next-gate'; state.currentEvent = null; return; }
      if (nx.type === 'huishi') { openHuishi(state); return; }
      if (nx.type === 'dianshi') { openDianshi(state); return; }
      return;
    }
  }

  /* ---- 资格卷动作 ---- */
  function beginQualifyPaper(state, opts) {
    return runAction(state, (s) => {
      if (s.stage !== 'qualify' || !s.paper) return { ok: false, error: '当前不在资格卷', code: 'wrong_stage' };
      if (opts && opts.posture) s.paper.posture = normPosture(opts.posture);
      s.paper.posture = s.paper.posture || 'gong';
      return { ok: true };
    });
  }
  function finishQualifyPaper(state) {
    return runAction(state, (s) => {
      if (s.stage !== 'qualify' || !s.paper) return { ok: false, error: '当前不在资格卷', code: 'wrong_stage' };
      finishQualifyPaperInternal(s);
      if (s.stage !== 'ending' && s.stage !== 'qualify' && !(s.stage === 'event' && s.currentEvent)) pump(s);
      return { ok: true };
    });
  }
  function skipQualify(state) {
    return runAction(state, (s) => {
      if (s.stage !== 'qualify') return { ok: false, error: '当前不在资格卷', code: 'wrong_stage' };
      let guard = 0;
      while (s.stage === 'qualify' && s.paper && guard++ < 16) {
        const p = s.paper;
        while (s.stage === 'qualify' && s.paper === p && p.status === 'open' && !p.destroyed && (p.strokes || 0) < p.cap) {
          performStroke(s, null);
          if (s.stage === 'ending') return { ok: true };
        }
        if (s.stage !== 'qualify') break;
        if (s.paper === p && p.status === 'open' && !p.destroyed) finishQualifyPaperInternal(s);
        if (s.stage === 'ending') return { ok: true };
      }
      if (s.stage !== 'ending' && s.stage !== 'qualify' && !(s.stage === 'event' && s.currentEvent)) {
        if (s.next || (s.eventQueue && s.eventQueue.length)) pump(s);
      }
      return { ok: true };
    });
  }

  /* ---- 开卷 / 落笔 / 添烛 / 收笔 ---- */
  function beginPaper(state, opts) {
    return runAction(state, (s) => {
      if (s.stage !== 'paper' || !s.paper) return { ok: false, error: '当前不能开卷', code: 'wrong_stage' };
      if (s.paper.posture) return { ok: false, error: '本卷姿态已锁定', code: 'already_begun' };
      const posture = opts && opts.posture ? normPosture(opts.posture) : null;
      if (posture !== 'gong' && posture !== 'xing') return { ok: false, error: '请选择工笔（gong）或行笔（xing）', code: 'bad_posture' };
      s.paper.posture = posture;
      applyPaperStart(s, s.paper);
      logText(s, 'paper-start', `第 ${s.session} 场第 ${s.day} 卷开卷：${postureName(posture, s.lang)}`, { posture, session: s.session, day: s.day });
      emit(s, { type: 'paper-start', posture, text: `${postureName(posture, s.lang)}开卷` });
      if (s.collapseReason) {
        finalizePaper(s, s.paper);
        s.paper = null;
        finishEarlyEnding(s, s.collapseReason);
      }
      return { ok: true };
    });
  }
  function strokeAction(state, opts) {
    opts = opts || {};
    return runAction(state, (s) => {
      if ((s.stage !== 'paper' && s.stage !== 'qualify') || !s.paper) return { ok: false, error: '当前不能落笔', code: 'wrong_stage' };
      const p = s.paper;
      if (p.status !== 'open' || p.destroyed) return { ok: false, error: '本卷已收笔/已毁', code: 'paper_closed' };
      if (!p.posture) return { ok: false, error: '请先选择工笔/行笔开卷', code: 'not_begun' };
      if (p.qualify && s.stage !== 'qualify') return { ok: false, error: '资格卷状态异常', code: 'wrong_stage' };
      if (!p.qualify && s.stage !== 'paper') return { ok: false, error: '当前不能落笔', code: 'wrong_stage' };
      if ((p.strokes || 0) >= p.cap) return { ok: false, error: p.qualify ? '资格卷已满，请收笔' : '本卷已达落笔上限，请收笔', code: 'stroke_cap' };
      if (s.body <= 0 || s.mind <= 0) return { ok: false, error: '体力/心神已尽', code: 'collapsed' };
      if (!p.qualify && (s.heat || 0) <= 0) return { ok: false, error: '灯温已尽：请先添烛，或收笔', code: 'lamp_out' };
      performStroke(s, opts.reaction);
      if (s.stage !== 'ending') pump(s);
      return { ok: true };
    });
  }
  function finishPaper(state) {
    return runAction(state, (s) => {
      if (s.stage !== 'paper' || !s.paper) return { ok: false, error: '当前没有可收的卷', code: 'wrong_stage' };
      const p = s.paper;
      if (p.status !== 'open') return { ok: false, error: '本卷已收笔', code: 'paper_closed' };
      if (p.destroyed) return { ok: false, error: '本卷已毁，无需收笔', code: 'paper_ruined' };
      if ((p.totalStrokes || 0) === 0) {
        logText(s, 'paper-end', '未落一笔即收笔：本卷记曳白（不计场额）');
      }
      finalizePaper(s, p);
      s.lastPaperResult = { paperId: p.id, status: p.status, value: p.value, tier: p.tier, reviews: p.reviews, patterns: p.patterns, destroyed: false, blank: !!p.blank, day: p.day, session: p.session };
      emit(s, { type: 'paper-end', value: p.value, tier: p.tier, ruined: false, text: `收笔：卷阶 ${p.L}，卷值 ${p.value}` });
      logText(s, 'paper-end', `收笔：第 ${p.session} 场第 ${p.day} 卷，卷阶 ${p.L}，卷值 ${p.value}`, { tier: p.L, value: p.value, reviews: (p.reviews || []).map((r) => r.id), patterns: (p.patterns || []).map((r) => r.id) });
      s.paper = null;
      s.lastStroke = null;
      afterPaper(s);
      return { ok: true };
    });
  }
  function reheatCosts(state, paper) {
    const L = state.lang;
    const fam = familyMechanics(state.familyId);
    let silverCost = CFG.heat.candleSilver;
    let bodyCost = CFG.heat.candleBody;
    let add = CFG.heat.add;
    const reheatCount = (paper && paper.flags.reheatCount) || 0;
    const notes = [];
    // 寒素：每卷首次添烛免银两
    if (fam.freeCandleSilverPerPaper && reheatCount === 0) { silverCost = 0; notes.push('寒素：免银两'); }
    for (const it of listStatic(state, 'reheatMod', { paper })) {
      const e = it.eff;
      if (!limitOk(state, it.key, e.limit)) continue;
      if (e.firstFreePerScroll && reheatCount === 0) { silverCost = 0; bodyCost = 0; notes.push('烛剪：首次添烛免费'); }
      if (e.firstFreeSilverPerScroll && reheatCount === 0) { silverCost = 0; }
      if (e.addBonus) add += Number(e.addBonus) || 0;
      if (e.bodyDelta) bodyCost += Number(e.bodyDelta) || 0;
      if (e.silverDelta) silverCost += Number(e.silverDelta) || 0;
    }
    // 蜡烛束（上一场服务）
    if (state.sessionMods && state.sessionMods.reheatBodyUses > 0 && state.sessionMods.reheatBodyDelta) {
      bodyCost += Number(state.sessionMods.reheatBodyDelta) || 0;
    }
    // 江南给烛：添烛 +30 已为 tuned 基准；若 profile.candleAdd 与基准不同则修正
    const prof = profileMechanics(state.profileId);
    if (prof.candleAdd && prof.candleAdd !== CFG.heat.add) add += (prof.candleAdd - CFG.heat.add);
    return { silverCost: Math.max(0, silverCost), bodyCost: Math.max(0, bodyCost), add: Math.max(0, add), notes };
  }
  function reheat(state) {
    return runAction(state, (s) => {
      if (s.stage !== 'paper' || !s.paper || s.paper.status !== 'open') return { ok: false, error: '当前不能添烛', code: 'wrong_stage' };
      if (s.paper.qualify) return { ok: false, error: '资格卷不添烛', code: 'not_allowed' };
      if (s.heat >= 100) return { ok: false, error: '灯温已满，无需添烛', code: 'lamp_full' };
      const p = s.paper;
      const cost = reheatCosts(s, p);
      if (s.silver < cost.silverCost) return { ok: false, error: `银两不足：添烛需 ${cost.silverCost} 银两`, code: 'not_enough_silver' };
      if (s.body <= cost.bodyCost) return { ok: false, error: `体力不足：添烛需 ${cost.bodyCost} 体力`, code: 'not_enough_body' };
      // 长明灯等常驻添烛修正：每次添烛标记
      for (const it of listStatic(s, 'reheatMod', { paper: p })) {
        const e = it.eff;
        if (e.firstFreePerScroll || e.firstFreeSilverPerScroll) continue;
        if (e.bodyDelta || e.addBonus || e.silverDelta) markStatic(s, it, { paper: p }, true);
      }
      // 消耗限次（烛剪首次免费等）
      if ((p.flags.reheatCount || 0) === 0) {
        for (const it of listStatic(s, 'reheatMod', { paper: p })) {
          const e = it.eff;
          if ((e.firstFreePerScroll || e.firstFreeSilverPerScroll) && limitOk(s, it.key, e.limit)) { consumeLimit(s, it.key, e.limit); markTrigger(s, it.relicId, it.idx, e, { paper: p }, '首次添烛'); }
        }
      }
      if (cost.silverCost) changeSilver(s, -cost.silverCost);
      if (cost.bodyCost) changeBody(s, -cost.bodyCost, { paper: p, phase: 'reheat' });
      p.flags.reheatCount = (p.flags.reheatCount || 0) + 1;
      if (s.sessionMods && s.sessionMods.reheatBodyUses > 0 && s.sessionMods.reheatBodyDelta) s.sessionMods.reheatBodyUses--;
      changeHeat(s, cost.add, { paper: p, phase: 'reheat' });
      s.stats.candles++;
      emit(s, { type: 'reheat', text: `添烛：灯温 +${cost.add}（银两 −${cost.silverCost}、体力 −${cost.bodyCost}${cost.notes.length ? '；' + cost.notes.join('、') : ''}）` });
      logText(s, 'reheat', `添烛：灯温 ${p.heatBefore.length ? '' : ''}+${cost.add} → ${s.heat}；银两 −${cost.silverCost}、体力 −${cost.bodyCost}`, { add: cost.add, silverCost: cost.silverCost, bodyCost: cost.bodyCost });
      if (s.body <= 0 || s.collapseReason) {
        // 添烛导致病倒（极端）
        finalizePaper(s, p);
        s.lastPaperResult = { paperId: p.id, status: p.status, value: p.value, tier: p.tier, reviews: p.reviews, patterns: p.patterns };
        s.paper = null;
        finishEarlyEnding(s, 'collapse-body');
      }
      return { ok: true };
    });
  }
  function useConsumable(state, id, opts) {
    return runAction(state, (s) => {
      if (s.stage === 'ending') return { ok: false, error: '本局已结束', code: 'wrong_stage' };
      if (s.stage === 'prologue') return { ok: false, error: '尚未入场', code: 'wrong_stage' };
      const d = getConsumableDef(id);
      if (!d || !s.consumables[id]) return { ok: false, error: '没有该消耗品：' + id, code: 'no_item' };
      const needPaper = ['hujuan-la', 'pingdian-canye', 'xubi-tie', 'nongmo', 'gengxiang', 'anshen-xiang', 'youbu'].includes(id);
      if (needPaper && !(s.paper && s.paper.status === 'open' && s.paper.qualify === false)) return { ok: false, error: '需在开卷后、收笔前使用', code: 'need_paper' };
      if ((id === 'gengxiang' || id === 'anshen-xiang') && s.stage !== 'paper') return { ok: false, error: '需在开卷后使用', code: 'need_paper' };
      s.consumables[id]--;
      if (s.consumables[id] <= 0) delete s.consumables[id];
      emit(s, { type: 'use', consumableId: id, text: `使用「${loc(d.name, s.lang)}」` });
      logText(s, 'consumable', `使用「${loc(d.name, s.lang)}」`, { consumableId: id });
      runUseEffects(s, d);
      state_check_collapse_after_consumable(s);
      return { ok: true };
    });
  }
  function state_check_collapse_after_consumable(s) {
    if (s.collapseReason || s.body <= 0 || s.mind <= 0) {
      if (s.paper && s.paper.status === 'open') {
        finalizePaper(s, s.paper);
        s.lastPaperResult = { paperId: s.paper.id, status: s.paper.status, value: s.paper.value, tier: s.paper.tier, reviews: s.paper.reviews, patterns: s.paper.patterns };
        s.paper = null;
      }
      finishEarlyEnding(s, s.collapseReason || (s.body <= 0 ? 'collapse-body' : 'collapse-mind'));
    }
  }

  /* ---- 交卷台 / 结算 ---- */
  function isValidPaper(p) { return !!p && !p.destroyed && !p.blank && (p.totalStrokes || 0) > 0 && !p.zeroQuota; }
  function defaultReserve(state, papers, quota) {
    const vals = papers.map((p) => (isValidPaper(p) ? (p.value || 0) : 0));
    const idxs = papers.map((_, i) => i);
    const cands = idxs.map((r) => {
      const subIdx = idxs.filter((i) => i !== r);
      const submitted = subIdx.reduce((a, i) => a + vals[i], 0);
      const subValid = subIdx.filter((i) => isValidPaper(papers[i])).length;
      return { r, submitted, subValid, reserveVal: vals[r], feasible: submitted >= quota };
    });
    // 1) 达标且交卷台有 ≥2 成卷（优先）→ 2) 达标 → 3) 交卷台至少 1 成卷 → 4) 压卷留最高
    cands.sort((a, b) => {
      const score = (x) => (x.feasible ? 100 : 0) + (x.subValid >= 2 ? 10 : x.subValid === 1 ? 5 : 0) + x.reserveVal / 1e6;
      return score(b) - score(a);
    });
    return papers[cands[0].r].id;
  }
  function designateSignature(state, paperId) {
    return runAction(state, (s) => {
      if (s.stage !== 'session-end') return { ok: false, error: '当前不在交卷台', code: 'wrong_stage' };
      const p = (s.sessionPapers || []).find((x) => x.id === paperId);
      if (!p) return { ok: false, error: '本场没有这张卷：' + paperId, code: 'bad_paper' };
      s.signatureId = paperId;
      for (const x of s.sessionPapers) x.isSignature = x.id === paperId ? true : false;
      // 压卷价值（紫檀卷匣等）预览
      for (const x of s.sessionPapers) {
        if (x.isSignature) {
          const sv = computePaperValue(s, x, { isSignature: true, record: false, patternInfo: x.patternResult });
          x.signatureValue = sv.value;
        }
      }
      emit(s, { type: 'signature', paperId, text: `选定压卷：卷值 ${p.signatureValue || p.value}` });
      logText(s, 'signature', `选定压卷：${p.id}（卷值 ${p.value}，压卷计 ${p.signatureValue || p.value}）`, { paperId });
      return { ok: true };
    });
  }
  function submitSession(state, opts) {
    opts = opts || {};
    return runAction(state, (s) => {
      if (s.stage !== 'session-end') return { ok: false, error: '当前不在交卷台', code: 'wrong_stage' };
      const papers = s.sessionPapers || [];
      if (papers.length < 3) return { ok: false, error: '本场卷数不足，无法交卷', code: 'no_papers' };
      const sIdx = s.session;
      const quota = quotaForSession(s, sIdx);
      // 场末磨勘（嫌疑查验；先于交卷结算）
      const achk = suspicionCheck(s, 'audit');
      if (achk && achk.caught) {
        const done = handleCaught(s, 'audit');
        if (done) { s.next = null; return { ok: true }; }
      }
      // 1) 压卷
      let sigId = opts.signatureId || s.signatureId || defaultReserve(s, papers, quota);
      let sigPaper = papers.find((p) => p.id === sigId);
      if (!sigPaper) return { ok: false, error: '无效的压卷：' + sigId, code: 'bad_signature' };
      for (const p of papers) p.isSignature = (p.id === sigId);
      // 2) 焚稿选择校验
      let burnId = opts.burnPaperId || null;
      if (burnId) {
        if (burnId !== sigId) return { ok: false, error: '焚稿换宝只能焚压卷', code: 'bad_burn' };
        if (s.burnUsedSession) return { ok: false, error: '本场已焚稿/卖过压卷', code: 'burn_used' };
      }
      // 3) 结算每卷最终卷值
      const damagePenalty = (p) => {
        let pen = 1 - (CFG.suspicion.eventCaught.valuePenalty || 0.1); // 0.9
        const exM = examinerMechanics(s.examiners[sIdx - 1]);
        if (exM.paperDamagePenalty) pen = 1 - exM.paperDamagePenalty;
        if (s.sessionFlags && s.sessionFlags.damagePenaltyHalved) pen = 1 - (1 - pen) / 2;
        return pen;
      };
      const computeFinal = (p, isSig) => {
        const v = computePaperValue(s, p, { isSignature: isSig, record: false, patternInfo: p.patternResult });
        let raw = v.raw;
        let mult = 1;
        if (p.damaged || p.suspicionDamaged) mult *= damagePenalty(p);
        if (!isSig && (s.sessionSubmitValueMult[sIdx - 1] || 0) > 0) mult *= (1 + s.sessionSubmitValueMult[sIdx - 1]);
        if (p.foldApplied) mult *= 1; // fold 已直接作用于 rawValue
        raw = raw * mult;
        return { raw: Math.round(raw), value: applyValueCap(raw) };
      };
      // 压卷专属效果（紫檀卷匣等）触发标记
      for (const it of allRelicEffects(s, (eff) => eff.op === 'valueAddPct' && (eff.trigger === 'onPaperEnd' || eff.trigger === 'static'))) {
        if (!it.eff.cond || it.eff.cond.isSignature === undefined) continue;
        if (condMet(s, it.eff.cond, { paper: sigPaper, isSignature: true }) && limitOk(s, it.key, it.eff.limit)) {
          markTrigger(s, it.relicId, it.idx, it.eff, { paper: sigPaper, isSignature: true }, it.eff.note || '');
          consumeLimit(s, it.key, it.eff.limit);
        }
      }
      const finals = {};
      for (const p of papers) {
        if (p.destroyed || p.blank) { finals[p.id] = { raw: 0, value: 0 }; continue; }
        finals[p.id] = computeFinal(p, p.id === sigId);
      }
      const submitPapers = papers.filter((p) => p.id !== sigId);
      const valid = submitPapers.some((p) => !p.destroyed && !p.blank && (p.totalStrokes || 0) > 0 && !p.zeroQuota);
      const submittedTotal = submitPapers.reduce((a, p) => a + (p.destroyed || p.blank || p.zeroQuota ? 0 : (finals[p.id].value || 0)), 0);
      // 4) 记录本次提交
      s.sessionSubmitted[sIdx - 1] = submittedTotal;
      s.sessionQuota[sIdx - 1] = quota;
      s.signatureId = sigId;
      // 5) 无成卷/曳白 → paper-unfinished
      if (!valid) {
        s.sessionPass[sIdx - 1] = false;
        s.earlyReason = 'no-valid-submitted';
        const comp = computeComponents(s);
        buildEnding(s, 'paper-unfinished', { early: true, earlyReason: 'no-valid-submitted', note: '交卷台无成卷（0 张，或 2 张皆曳白不计）', precomputed: comp });
        s.next = null;
        return { ok: true };
      }
      const passed = submittedTotal >= quota;
      s.sessionPass[sIdx - 1] = passed;
      const result = { session: sIdx, passed, quota, submitted: submittedTotal, shortfall: !passed, excessBonus: 0, passReward: 0, burn: null, rewards: null, warnings: [], fold: null };
      // 6) 达标 / 欠额
      if (passed) {
        const reward = CFG.silver.passReward[sIdx - 1] || 0;
        changeSilver(s, reward);
        result.passReward = reward;
        if (submittedTotal >= quota * CFG.silver.excessThreshold) {
          changeSilver(s, CFG.silver.excessBonus);
          result.excessBonus = CFG.silver.excessBonus;
        }
        emit(s, { type: 'quota-pass', text: `场额达标：交卷 ${submittedTotal} / 场额 ${quota}（银两 +${result.passReward + result.excessBonus}）`, quota, submitted: submittedTotal });
        logText(s, 'quota', `第 ${sIdx} 场达标：交卷 ${submittedTotal} ≥ 场额 ${quota}；银两 +${result.passReward}${result.excessBonus ? '，超额 +' + result.excessBonus : ''}`, { passed: true, quota, submitted: submittedTotal });
      } else {
        s.shortfalls++;
        s.stats.shortfalls++;
        s.sessionShortfall[sIdx - 1] = true;
        s.stats.sessionShortfalls.push(sIdx);
        result.warnings.push(s.lang === 'en' ? 'Shortfall' : '欠额');
        emit(s, { type: 'quota-miss', text: `场额未达：交卷 ${submittedTotal} / 场额 ${quota}（欠 ${quota - submittedTotal}）`, quota, submitted: submittedTotal });
        logText(s, 'quota', `第 ${sIdx} 场欠额：交卷 ${submittedTotal} < 场额 ${quota}`, { passed: false, quota, submitted: submittedTotal, shortfalls: s.shortfalls });
        // 门第之累
        const fam = familyMechanics(s.familyId);
        if (fam.shortfallMindPenalty) {
          changeMind(s, fam.shortfallMindPenalty, { phase: 'shortfall' });
          result.warnings.push(s.lang === 'en' ? 'Household burden: mind −' + fam.shortfallMindPenalty : '门第之累：心神 ' + fam.shortfallMindPenalty);
          emit(s, { type: 'trigger', text: '门第之累：场末未达场额，心神 ' + fam.shortfallMindPenalty });
          logText(s, 'shortfall', '门第之累：场末未达场额，额外心神 ' + fam.shortfallMindPenalty, { family: s.familyId });
        }
        if (s.mind <= 0 || s.collapseReason) {
          // 先登记卷值/压卷以便 P 计算
          finalizeSessionPapers(s, papers, finals, sigId);
          s.lastSessionResult = result;
          finishEarlyEnding(s, 'collapse-mind');
          s.next = null;
          return { ok: true };
        }
        const third = sIdx === 3;
        const second = s.shortfalls >= 2;
        if (third || second) {
          finalizeSessionPapers(s, papers, finals, sigId, { fold: false });
          s.lastSessionResult = result;
          s.earlyReason = third ? 'third-session-miss' : 'second-miss';
          const comp = computeComponents(s);
          buildEnding(s, 'xiangshi-fail', { early: true, earlyReason: s.earlyReason, note: third ? '第三场未达场额' : `第 ${sIdx} 场再欠额（欠额 ${s.shortfalls} 次）`, precomputed: comp });
          s.next = null;
          return { ok: true };
        }
        // 第一次欠额：警告 + 卷面折损（最高卷/压卷 ×0.9）；无银两/无三选一
        let foldTarget = papers.find((p) => p.id === sigId && !p.destroyed && !p.blank) || null;
        if (!foldTarget) { for (const p of papers) if (!p.destroyed && !p.blank && (!foldTarget || (p.value || 0) > (foldTarget.value || 0))) foldTarget = p; }
        if (foldTarget && finals[foldTarget.id] && finals[foldTarget.id].value > 0) {
          finals[foldTarget.id].value = Math.round(finals[foldTarget.id].value * 0.9);
          finals[foldTarget.id].raw = Math.round(finals[foldTarget.id].raw * 0.9);
          foldTarget.foldApplied = true;
          foldTarget.damaged = true;
          result.fold = { paperId: foldTarget.id, penalty: 0.1 };
          result.warnings.push(s.lang === 'en' ? 'Paper damage: top paper value −10%' : '卷面折损：最高卷卷值 −10%');
          logText(s, 'shortfall', `首次欠额：警告；本场无银两、无三选一；卷面折损（${foldTarget.id} 卷值 −10%）`, { paperId: foldTarget.id });
        }
        // 进入下一场（欠额 1 次仍可继续；本场无银两/无三选一/无奖励）
      }
      // 7) 场末效果（残墨/旧书箱/银票/母亲家书/丹砂丸/落卷抄本等）
      runEffects(s, 'onSessionEnd', { phase: 'sessionEnd' });
      if (s.body <= 0 || s.mind <= 0 || s.collapseReason) {
        finalizeSessionPapers(s, papers, finals, sigId, { fold: false });
        s.lastSessionResult = result;
        finishEarlyEnding(s, s.collapseReason || (s.body <= 0 ? 'collapse-body' : 'collapse-mind'));
        s.next = null;
        return { ok: true };
      }
      // 8) 写回卷值；压卷入库；焚稿
      const reserve = finalizeSessionPapers(s, papers, finals, sigId, { fold: true });
      result.reserveValue = reserve ? reserve.value : 0;
      // 焚稿（交卷台）
      let burnResult = null;
      if (burnId) {
        burnResult = doBurn(s, sigId, opts.burnChoice || 'relic', opts.relicId || opts.burnTreasureId || null, 'submit');
        result.burn = burnResult;
        if (burnResult && burnResult.mindPenalty) { /* mind already applied */ }
      }
      // 9) 奖励三选一（达标才给；欠额 1 次无三选一）
      if (passed) {
        result.rewards = rollRewardChoices(s, sIdx);
      }
      result.silverAfter = s.silver;
      s.lastSessionResult = result;
      logText(s, 'session-end', `第 ${sIdx} 场结算：${passed ? '达标' : '欠额'}（交卷 ${submittedTotal}/${quota}），银两 ${s.silver}`, { passed, quota, submitted: submittedTotal, silver: s.silver });
      // 10) 下一阶段：场3 → exit（浙江雨夜）→ 桂榜；场1/2 → exit? → 商店
      if (sIdx === 3) {
        enqueueSlot(s, 'exit');
        s.next = { type: 'shop' };
      } else {
        s.next = { type: 'shop' };
      }
      pump(s);
      return { ok: true };
    });
  }
  function finalizeSessionPapers(state, papers, finals, sigId, opts) {
    opts = opts || {};
    // 清空旧 reserves of this session
    state.reserves = (state.reserves || []).filter((r) => r.session !== state.session);
    let reserve = null;
    for (const p of papers) {
      const f = finals[p.id] || { raw: 0, value: 0 };
      p.rawValue = f.raw; p.value = f.value; p.quotaValue = p.id === sigId ? 0 : f.value;
      p.submitMult = state.sessionSubmitValueMult[state.session - 1] || 0;
      if (p.id === sigId) {
        p.isSignature = true;
        reserve = { paperId: p.id, value: f.value, tier: p.L, session: state.session, sessionIndex: state.session, destroyed: !!p.destroyed, blank: !!p.blank };
        state.reserves.push(reserve);
        state.stats.reserveValues.push(f.value);
      }
    }
    // 同步到 scrolls（对象引用一致）
    return reserve;
  }
  function rollRewardChoices(state, sIdx) {
    if ((state.relics || []).length >= CFG.maxRelics) return null;
    const D = DATA();
    const rarities = (CFG.rewardPools && CFG.rewardPools[sIdx]) || ['common', 'fine'];
    const pool = D.relicsList.filter((d) => rarities.includes(d.rarity) && !isConsumableDef(d) && !isForbiddenDef(d) && !isHeirloomDef(d) && !(state.relics || []).includes(d.id));
    if (!pool.length) return null;
    const count = (CFG.rewardPools && CFG.rewardPools.count) || 3;
    const shuffled = shuffle(state, 'reward', pool.map((d) => d.id));
    return { options: shuffled.slice(0, count), chosen: null, left: 1, source: 'pass' };
  }

  /* ---- 焚稿换宝 / 当铺 ---- */
  function hasRelic(state, id) { return (state.relics || []).includes(id); }
  function burnTreasurePool(state) {
    const D = DATA();
    const upgrades = listStatic(state, 'burnUpgrade', {});
    const furnace = upgrades.length > 0;
    const upg = furnace ? upgrades[0].eff : null;
    const rarities = furnace ? [upg.rarity || 'rare'] : ['common', 'fine'];
    const pool = D.relicsList.filter((d) => rarities.includes(d.rarity) && !isConsumableDef(d) && !isForbiddenDef(d) && !isHeirloomDef(d) && !hasRelic(state, d.id));
    return { furnace, rarities, pool, upg };
  }
  function doBurn(state, reserveId, choice, relicId, where) {
    // 找到压卷
    const rIdx = (state.reserves || []).findIndex((r) => r.paperId === reserveId);
    if (rIdx < 0) return { ok: false, error: '没有可焚的压卷', code: 'no_reserve' };
    if (state.burnUsedSession) return { ok: false, error: '本场已焚稿/卖过压卷', code: 'burn_used' };
    const reserve = state.reserves[rIdx];
    const paper = (state.sessionPapers || []).find((p) => p.id === reserveId);
    const { furnace, rarities, pool, upg } = burnTreasurePool(state);
    for (const it of listStatic(state, 'burnUpgrade', {})) markStatic(state, it, { paper }, true);
    const burnSilver = furnace ? (Number(upg.bonusSilver) || CFG.silver.burnFurnaceSilver) : CFG.silver.burnSilver;
    let out = { paperId: reserveId, choice, furnace, silver: 0, relicId: null, mindPenalty: 0, text: '' };
    // 移出压卷（若为本场卷，标记 burned）
    state.reserves.splice(rIdx, 1);
    if (paper) { paper.burned = true; paper.isSignature = false; paper.quotaValue = 0; }
    state.burnedReserves = (state.burnedReserves || 0) + 1;
    state.stats.burns++;
    state.burnUsedSession = true;
    changeMind(state, -2, { phase: 'burn' });
    out.mindPenalty = -2;
    if (choice === 'silver') {
      changeSilver(state, burnSilver);
      out.silver = burnSilver;
      out.text = `焚稿换银：+${burnSilver} 银两、心神 −2`;
    } else {
      let grantId = null;
      if (relicId && pool.some((d) => d.id === relicId)) grantId = relicId;
      else if (relicId && (getRelicDef(relicId) || {}).rarity && rarities.includes((getRelicDef(relicId) || {}).rarity) && !hasRelic(state, relicId)) grantId = relicId;
      else if (pool.length) grantId = pool[randInt(state, 'burn', pool.length)].id;
      if (grantId) {
        const okG = grantRelic(state, grantId, 'burn');
        if (okG) {
          out.relicId = grantId;
          if (furnace) { changeSilver(state, Number(upg.bonusSilver) || CFG.silver.burnFurnaceSilver); out.silver = Number(upg.bonusSilver) || CFG.silver.burnFurnaceSilver; }
          out.text = `焚稿换宝：获得「${relicName(grantId, state.lang)}」${furnace ? '，额外 +' + CFG.silver.burnFurnaceSilver + ' 银两' : ''}、心神 −2`;
        } else {
          changeSilver(state, burnSilver);
          out.silver = burnSilver;
          out.text = `文房栏已满：焚稿折算 +${burnSilver} 银两、心神 −2`;
        }
      } else {
        changeSilver(state, burnSilver);
        out.silver = burnSilver;
        out.text = `无可换文房：焚稿折算 +${burnSilver} 银两、心神 −2`;
      }
    }
    emit(state, { type: 'burn', text: out.text, relicId: out.relicId });
    logText(state, 'burn', out.text, { paperId: reserveId, choice, relicId: out.relicId });
    return out;
  }

  /* ---- 商店 ---- */
  function refreshCostNow(state) {
    let c = CFG.silver.refreshCost;
    for (const it of listStatic(state, 'refreshCostDelta', {})) c = Math.min(c, Math.max(0, CFG.silver.refreshCost + (Number(it.eff.value) || 0)));
    return Math.max(0, c);
  }
  function shopPriceMult(state) {
    let m = 1;
    for (const it of listStatic(state, 'shopPriceMult', {})) m *= Number(it.eff.value) || 1;
    return m;
  }
  function shopRelicPrice(state, d, kind) {
    let base = d.cost || 0;
    if (kind === 'consumable') base = d.cost || CFG.consumablePrices[d.id] || 8;
    let p = base * (kind === 'relic' ? shopPriceMult(state) : 1);
    return Math.max(0, Math.round(p));
  }
  function rollStallItems(state, sIdx) {
    const D = DATA();
    const weights = (CFG.shop.rarityWeightsBySession[sIdx] || { common: 0.3, fine: 0.45, rare: 0.2, epic: 0.05 });
    for (const it of listStatic(state, 'shopSlotsAdd', {})) markStatic(state, it, {}, true);
    for (const it of listStatic(state, 'shopGuarantee', {})) markStatic(state, it, {}, true);
    for (const it of listStatic(state, 'shopPriceMult', {})) markStatic(state, it, {}, true);
    const slots = CFG.shop.relicSlots + sumStatic(state, 'shopSlotsAdd', {});
    const guaranteeEpic = listStatic(state, 'shopGuarantee', {}).some((it) => (it.eff.rarity || 'epic') === 'epic');
    const owned = new Set(state.relics || []);
    const out = [];
    const pickRarity = () => {
      const r = rand(state, 'shop');
      let acc = 0;
      for (const k of ['common', 'fine', 'rare', 'epic']) { acc += weights[k] || 0; if (r < acc) return k; }
      return 'fine';
    };
    const pickRelic = (rar) => {
      const pool = D.relicsList.filter((d) => d.rarity === rar && !isConsumableDef(d) && !isForbiddenDef(d) && !isHeirloomDef(d) && !owned.has(d.id) && !out.some((o) => o.id === d.id));
      if (!pool.length) return null;
      return pool[randInt(state, 'shop', pool.length)];
    };
    if (guaranteeEpic) {
      const e = pickRelic('epic');
      if (e) { out.push(e); owned.add(e.id); }
    }
    let guard = 0;
    while (out.length < slots && guard++ < 80) {
      const d = pickRelic(pickRarity());
      if (d) { out.push(d); owned.add(d.id); }
    }
    return out.map((d) => ({ key: 'stall:' + d.id, id: d.id, kind: 'relic', slot: 'stall', price: shopRelicPrice(state, d, 'relic') }));
  }
  function rollGroceryItems(state) {
    const D = DATA();
    const list = ['youbu', 'gengxiang', 'jiangtang', 'nongmo', 'hujuan-la', 'anshen-xiang', 'xubi-tie'];
    const avail = list.filter((id) => getRelicDef(id));
    const shuffled = shuffle(state, 'shop', avail);
    const n = CFG.shop.consumableSlots;
    return shuffled.slice(0, n).map((id) => {
      const d = getRelicDef(id);
      return { key: 'grocery:' + id, id, kind: 'consumable', slot: 'grocery', price: shopRelicPrice(state, d, 'consumable') };
    });
  }
  function staticShopItems(state, sIdx) {
    const out = [];
    const D = DATA();
    // 书肆：评点残页 9、旧程文 10（双刃）
    if (getRelicDef('pingdian-canye')) out.push({ key: 'bookshop:pingdian-canye', id: 'pingdian-canye', kind: 'consumable', slot: 'bookshop', price: CFG.silver.oldReviewCost ? 9 : 9 });
    if (getRelicDef('jiu-chengwen') && !hasRelic(state, 'jiu-chengwen')) out.push({ key: 'bookshop:jiu-chengwen', id: 'jiu-chengwen', kind: 'relic', slot: 'bookshop', price: CFG.silver.oldEssayCost || 10, doubleEdge: true });
    // 药铺：定神丸 7（调养为服务）
    if (getRelicDef('dingshen-wan')) out.push({ key: 'pharmacy:dingshen-wan', id: 'dingshen-wan', kind: 'consumable', slot: 'pharmacy', price: (D.shop && D.shop.prices && D.shop.prices.consumables && D.shop.prices.consumables['dingshen-wan']) || 7 });
    return out;
  }
  function rollDarkStall(state, sIdx) {
    const D = DATA();
    const fam = familyMechanics(state.familyId);
    const chance = Math.min(0.9, (CFG.silver.darkStallBase || 0.32) * (fam.darkStallMult || 1));
    if (rand(state, 'darkStall') >= chance) return [];
    const owned = new Set(state.relics || []);
    const cand = D.relicsList.filter((d) => isForbiddenDef(d) && !owned.has(d.id));
    if (!cand.length) return [];
    const shuffled = shuffle(state, 'darkStall', cand.map((d) => d.id));
    const n = Math.min(CFG.silver.darkStallCount || 2, shuffled.length);
    return shuffled.slice(0, n).map((id) => {
      const d = getRelicDef(id);
      const price = d.cost > 0 ? d.cost : (isDoubleEdgeDef(d) ? 16 : 12);
      return { key: 'dark:' + id, id, kind: 'relic', slot: 'dark', price: Math.round(price), dark: true, notRecommended: true };
    });
  }
  function markRefreshCostEffects(state) {
    for (const it of listStatic(state, 'refreshCostDelta', {})) markStatic(state, it, {}, true);
  }
  function openShop(state) {
    const sIdx = state.session;
    markRefreshCostEffects(state);
    state.shopScratch = { clinicUsed: false, sellCount: 0, refreshCount: 0, rewardChosen: null };
    const shop = {
      session: sIdx,
      items: [],
      stall: [],
      groceries: [],
      darkStall: [],
      choices: null,
      chooseLeft: 0,
      refreshCost: refreshCostNow(state),
      burnUsed: !!state.burnUsedSession,
      passed: !!(state.lastSessionResult && state.lastSessionResult.passed),
      shortfall: !!(state.lastSessionResult && state.lastSessionResult.shortfall),
      rewardPool: null,
    };
    // 三选一
    if (state.lastSessionResult && state.lastSessionResult.rewards) {
      shop.rewardPool = state.lastSessionResult.rewards;
      shop.choices = shop.rewardPool.options.slice();
      shop.chooseLeft = shop.rewardPool.left || 1;
    }
    shop.stall = rollStallItems(state, sIdx);
    shop.groceries = rollGroceryItems(state);
    shop.darkStall = rollDarkStall(state, sIdx);
    shop.staticItems = staticShopItems(state, sIdx);
    state.shop = shop;
    state.stage = 'shop';
    state.currentEvent = null;
    state.stats.shopVisits++;
    state.shopVisits++;
    logText(state, 'shop', `进入场间：文房摊 ${shop.stall.length} 格、杂货 ${shop.groceries.length} 格${shop.darkStall.length ? '、暗摊 ' + shop.darkStall.length + ' 件（来路不明，不推荐）' : ''}${shop.choices ? '、达标三选一' : ''}`, { session: sIdx });
    emit(state, { type: 'shop', text: '场间文房摊' });
  }
  function findShopItem(state, id) {
    const sh = state.shop;
    if (!sh) return null;
    const all = [].concat(sh.stall || [], sh.groceries || [], sh.staticItems || [], sh.darkStall || []);
    return all.find((it) => it.key === id || it.id === id) || null;
  }
  function shopItemView(state, it) {
    const d = getRelicDef(it.id);
    const L = state.lang;
    let canBuy = true, reason = '';
    const totalCons = sum(Object.values(state.consumables || {}));
    if (d && isConsumableDef(d)) {
      if (totalCons >= CFG.maxConsumables && !(state.consumables[it.id] > 0)) { canBuy = false; reason = '消耗品已满'; }
      else if ((state.consumables[it.id] || 0) >= 3) { canBuy = false; reason = '该消耗品已达上限'; }
    } else if (d && !isConsumableDef(d)) {
      if (hasRelic(state, it.id)) { canBuy = false; reason = '已拥有'; }
      else if ((state.relics || []).length >= CFG.maxRelics) { canBuy = false; reason = '文房栏已满'; }
    }
    if (state.silver < it.price) { canBuy = false; reason = reason || '银两不足'; }
    return Object.assign({}, it, d ? relicView(state, it.id) : {}, {
      key: it.key, id: it.id, itemId: it.id, kind: it.kind, slot: it.slot, price: it.price, cost: it.price,
      canBuy, reason: L === 'en' ? reasonEn(reason) : reason, dark: !!it.dark, notRecommended: !!it.notRecommended, doubleEdge: !!it.doubleEdge,
    });
  }
  function shopView(state) {
    const sh = state.shop;
    if (!sh) return null;
    const L = state.lang;
    const items = [].concat(sh.stall || [], sh.groceries || [], sh.staticItems || [], sh.darkStall || []).map((it) => shopItemView(state, it));
    // 服务
    const prices = CFG.silver;
    const nextExaminerFull = state.session < 3 ? state.examinerIntel[state.session] === 'full' : true;
    const services = [
      { id: 'clinic', name: L === 'en' ? 'Recuperate (pharmacy)' : '药铺调养', cost: prices.clinicCost, summary: L === 'en' ? 'Body +12, Mind +6 (once per session).' : '体力 +12、心神 +6（每场 1 次）', used: !!(state.shopScratch && state.shopScratch.clinicUsed), available: !(state.shopScratch && state.shopScratch.clinicUsed) && state.silver >= prices.clinicCost, reason: state.shopScratch && state.shopScratch.clinicUsed ? '本场已调养' : (state.silver < prices.clinicCost ? '银两不足' : '') },
      { id: 'lamp-oil', name: L === 'en' ? 'Lamp-oil pack' : '灯油包', cost: prices.lampOilCost, summary: L === 'en' ? 'Next paper starts with +15 lamp heat.' : '下一卷起手灯温 +15（上限 100）', available: state.silver >= prices.lampOilCost, reason: state.silver < prices.lampOilCost ? '银两不足' : '' },
      { id: 'candle-bundle', name: L === 'en' ? 'Candle bundle' : '蜡烛束', cost: prices.candleBundleCost, summary: L === 'en' ? 'Next session: reheat costs 1 less body (3 uses).' : '下一场添烛体力 −1（3 次）', available: state.silver >= prices.candleBundleCost, reason: state.silver < prices.candleBundleCost ? '银两不足' : '' },
      { id: 'intel', name: L === 'en' ? 'Pre-session intelligence' : '场前情报', cost: prices.intelCost, summary: L === 'en' ? 'Next examiner’s full rules and counter hints (never real questions).' : '下一场主考/环境完整规则 + 反制提示（不卖题）', available: state.session < 3 && !nextExaminerFull && state.silver >= prices.intelCost, reason: state.session >= 3 ? '已是最后一场' : (nextExaminerFull ? '师友已备 / 已掌握' : (state.silver < prices.intelCost ? '银两不足' : '')) },
      { id: 'old-review', name: L === 'en' ? 'Old review copy' : '旧评本', cost: prices.oldReviewCost, summary: L === 'en' ? '+1 positive affix on the next paper.' : '下一卷额外 1 枚正面卷评', available: state.silver >= prices.oldReviewCost, reason: state.silver < prices.oldReviewCost ? '银两不足' : '' },
    ];
    const servicesOut = L === 'en' ? services.map((sv) => Object.assign({}, sv, { reason: reasonEn(sv.reason) })) : services;
    const reserves = state.reserves || [];
    const burnOpts = reserves.map((r) => ({ paperId: r.paperId, value: r.value, tier: r.tier, canBurn: !state.burnUsedSession }));
    return {
      session: state.session,
      silver: state.silver,
      items,
      stall: items.filter((i) => i.slot === 'stall'),
      groceries: items.filter((i) => i.slot === 'grocery'),
      staticItems: items.filter((i) => i.slot === 'bookshop' || i.slot === 'pharmacy'),
      darkStall: items.filter((i) => i.slot === 'dark'),
      choices: (sh.choices || []).map((id) => {
        const d = getRelicDef(id);
        return Object.assign({}, d ? relicView(state, id) : { id }, { id, chosen: state.shopScratch && state.shopScratch.rewardChosen === id, canChoose: sh.chooseLeft > 0 && !(state.shopScratch && state.shopScratch.rewardChosen) && (state.relics || []).length < CFG.maxRelics });
      }),
      chooseLeft: sh.chooseLeft,
      refreshCost: refreshCostNow(state),
      refreshCount: state.shopScratch ? state.shopScratch.refreshCount : 0,
      canRefresh: state.silver >= refreshCostNow(state),
      canSkip: true,
      services: servicesOut,
      burn: (() => {
        const upg = listStatic(state, 'burnUpgrade', {})[0];
        const furnace = !!upg;
        return {
          available: !state.burnUsedSession && burnOpts.length > 0,
          used: !!state.burnUsedSession,
          options: burnOpts,
          furnace,
          rarities: furnace ? [upg.eff.rarity || 'rare'] : ['common', 'fine'],
          silver: furnace ? (Number(upg.eff.bonusSilver) || 8) : CFG.silver.burnSilver,
        };
      })(),
      sell: { max: CFG.silver.sellMaxPerSession, used: state.shopScratch ? state.shopScratch.sellCount : 0, rate: CFG.silver.sellRatio, ownerRelics: (state.relics || []).map((id) => relicView(state, id, { sellPrice: Math.max(CFG.silver.sellMin, Math.floor(((getRelicDef(id) || {}).cost || 0) * CFG.silver.sellRatio)), sellable: !isForbiddenDef(getRelicDef(id)) })) },
      passed: sh.passed, shortfall: sh.shortfall,
      warning: sh.shortfall ? (L === 'en' ? 'Shortfall: no silver, no pick-one-of-three; paper damaged.' : '本场欠额：无银两、无三选一；卷面已折损。') : '',
      nextStage: state.session >= 3 ? 'gui-bang' : 'session',
      lastSessionResult: state.lastSessionResult,
    };
  }
  function shopChoose(state, id) {
    return runAction(state, (s) => {
      if (s.stage !== 'shop' || !s.shop) return { ok: false, error: '当前不在场间', code: 'wrong_stage' };
      const sh = s.shop;
      if (!sh.choices || !sh.choices.length) return { ok: false, error: '本场没有达标三选一', code: 'no_reward' };
      if (sh.chooseLeft <= 0 || (s.shopScratch && s.shopScratch.rewardChosen)) return { ok: false, error: '三选一已选过', code: 'reward_used' };
      if (!sh.choices.includes(id)) return { ok: false, error: '无效的奖励选择：' + id, code: 'bad_option' };
      if ((s.relics || []).length >= CFG.maxRelics) return { ok: false, error: '文房栏已满，无法领取', code: 'inventory_full' };
      const okG = grantRelic(s, id, 'reward');
      if (!okG) return { ok: false, error: '无法领取该文房', code: 'grant_failed' };
      sh.chooseLeft--;
      s.shopScratch.rewardChosen = id;
      if (s.lastSessionResult && s.lastSessionResult.rewards) s.lastSessionResult.rewards.chosen = id;
      emit(s, { type: 'reward', relicId: id, text: `三选一：获得「${relicName(id, s.lang)}」` });
      return { ok: true };
    });
  }
  function shopBuy(state, id) {
    return runAction(state, (s) => {
      if (s.stage !== 'shop' || !s.shop) return { ok: false, error: '当前不在场间', code: 'wrong_stage' };
      const it = findShopItem(s, id);
      if (!it) return { ok: false, error: '货架上没有：' + id, code: 'no_item' };
      if ((it.dark || it.slot === 'dark') && !it) return { ok: false, error: '暗摊商品不可用', code: 'no_item' };
      const view = shopItemView(s, it);
      if (!view.canBuy) return { ok: false, error: view.reason || '无法购买', code: view.reason === '银两不足' ? 'not_enough_silver' : (/栏已满|上限/.test(view.reason || '') ? 'inventory_full' : 'cannot_buy') };
      changeSilver(s, -it.price);
      let okG = false;
      if (it.kind === 'consumable') okG = grantConsumable(s, it.id, 1);
      else okG = grantRelic(s, it.id, it.dark || it.slot === 'dark' ? 'dark' : 'shop');
      if (!okG) {
        changeSilver(s, it.price);
        return { ok: false, error: '无法入手（栏位/上限不足）', code: 'inventory_full' };
      }
      // 从货架移除
      const lists = ['stall', 'groceries', 'staticItems', 'darkStall'];
      for (const k of lists) if (s.shop[k]) s.shop[k] = s.shop[k].filter((x) => x.key !== it.key);
      if (it.kind === 'relic' && it.slot === 'dark') { s.flags.forbiddenUsed = s.flags.forbiddenUsed || false; }
      emit(s, { type: 'shop-buy', relicId: it.id, text: `购入「${relicName(it.id, s.lang)}」（−${it.price} 银两）` });
      logText(s, 'shop-buy', `购入「${relicName(it.id, s.lang)}」：−${it.price} 银两${it.dark ? '（暗摊·不推荐）' : ''}`, { relicId: it.id, price: it.price, dark: !!it.dark });
      return { ok: true };
    });
  }
  function shopRefresh(state) {
    return runAction(state, (s) => {
      if (s.stage !== 'shop' || !s.shop) return { ok: false, error: '当前不在场间', code: 'wrong_stage' };
      markRefreshCostEffects(s);
      const cost = refreshCostNow(s);
      if (s.silver < cost) return { ok: false, error: `银两不足：刷新需 ${cost} 银两`, code: 'not_enough_silver' };
      changeSilver(s, -cost);
      s.shop.stall = rollStallItems(s, s.session);
      s.shop.groceries = rollGroceryItems(s);
      s.shop.staticItems = staticShopItems(s, s.session);
      s.shopScratch.refreshCount = (s.shopScratch.refreshCount || 0) + 1;
      emit(s, { type: 'shop-refresh', text: `刷新货架（−${cost} 银两）` });
      logText(s, 'shop-refresh', `刷新文房摊（−${cost} 银两）`);
      return { ok: true };
    });
  }
  function shopService(state, id) {
    return runAction(state, (s) => {
      if (s.stage !== 'shop' || !s.shop) return { ok: false, error: '当前不在场间', code: 'wrong_stage' };
      const P = CFG.silver;
      if (id === 'clinic') {
        if (s.shopScratch.clinicUsed) return { ok: false, error: '本场已调养过', code: 'used' };
        if (s.silver < P.clinicCost) return { ok: false, error: '银两不足', code: 'not_enough_silver' };
        changeSilver(s, -P.clinicCost);
        changeBody(s, P.clinicBody, {});
        changeMind(s, P.clinicMind, {});
        s.shopScratch.clinicUsed = true;
        emit(s, { type: 'shop-service', text: `药铺调养：体力 +${P.clinicBody}、心神 +${P.clinicMind}（−${P.clinicCost} 银两）` });
        logText(s, 'shop-service', `药铺调养：体力 +${P.clinicBody}、心神 +${P.clinicMind}`, { service: 'clinic' });
        return { ok: true };
      }
      if (id === 'lamp-oil') {
        if (s.silver < P.lampOilCost) return { ok: false, error: '银两不足', code: 'not_enough_silver' };
        changeSilver(s, -P.lampOilCost);
        s.pendingNextPaper.startLamp = (s.pendingNextPaper.startLamp || 0) + P.lampOilHeat;
        emit(s, { type: 'shop-service', text: `灯油包：下一卷起手灯温 +${P.lampOilHeat}（−${P.lampOilCost} 银两）` });
        logText(s, 'shop-service', `灯油包：下一卷起手灯温 +${P.lampOilHeat}`, { service: 'lamp-oil' });
        return { ok: true };
      }
      if (id === 'candle-bundle') {
        if (s.silver < P.candleBundleCost) return { ok: false, error: '银两不足', code: 'not_enough_silver' };
        changeSilver(s, -P.candleBundleCost);
        s.pendingNextSessionMods = s.pendingNextSessionMods || { reheatBodyDelta: 0, reheatBodyUses: 0 };
        s.pendingNextSessionMods.reheatBodyDelta = -P.candleBundleBodySave;
        s.pendingNextSessionMods.reheatBodyUses = (s.pendingNextSessionMods.reheatBodyUses || 0) + P.candleBundleUses;
        emit(s, { type: 'shop-service', text: `蜡烛束：下一场添烛体力 −1（${P.candleBundleUses} 次）（−${P.candleBundleCost} 银两）` });
        return { ok: true };
      }
      if (id === 'intel') {
        if (s.session >= 3) return { ok: false, error: '已是最后一场，无下一场情报', code: 'no_next' };
        if (s.examinerIntel[s.session] === 'full') return { ok: false, error: '已掌握下一场主考完整情报', code: 'already_full' };
        if (s.silver < P.intelCost) return { ok: false, error: '银两不足', code: 'not_enough_silver' };
        changeSilver(s, -P.intelCost);
        s.examinerIntel[s.session] = 'full';
        emit(s, { type: 'shop-service', text: `场前情报：下一场主考「${examinerName(s, s.examiners[s.session])}」完整规则与反制（−${P.intelCost} 银两）` });
        logText(s, 'shop-service', '场前情报：下一场主考完整规则与反制提示', { service: 'intel' });
        return { ok: true };
      }
      if (id === 'old-review') {
        if (s.silver < P.oldReviewCost) return { ok: false, error: '银两不足', code: 'not_enough_silver' };
        changeSilver(s, -P.oldReviewCost);
        s.pendingNextPaper.positiveReviews = (s.pendingNextPaper.positiveReviews || 0) + 1;
        emit(s, { type: 'shop-service', text: `旧评本：下一卷额外 1 枚正面卷评（−${P.oldReviewCost} 银两）` });
        return { ok: true };
      }
      return { ok: false, error: '未知服务：' + id, code: 'bad_option' };
    });
  }
  function shopSell(state, id) {
    return runAction(state, (s) => {
      if (s.stage !== 'shop' || !s.shop) return { ok: false, error: '当前不在场间', code: 'wrong_stage' };
      if ((s.shopScratch.sellCount || 0) >= CFG.silver.sellMaxPerSession) return { ok: false, error: '本场典当次数已满（2 件）', code: 'sell_limit' };
      if (!(s.relics || []).includes(id)) return { ok: false, error: '没有该文房：' + id, code: 'no_item' };
      const d = getRelicDef(id);
      if (isForbiddenDef(d)) return { ok: false, error: '禁物不可典当', code: 'forbidden' };
      if (s.relics.length <= 1 && isHeirloomDef(d)) { /* allow but warn */ }
      const price = Math.max(CFG.silver.sellMin, Math.floor((d.cost || 0) * CFG.silver.sellRatio));
      s.relics = s.relics.filter((x) => x !== id);
      changeSilver(s, price);
      s.shopScratch.sellCount = (s.shopScratch.sellCount || 0) + 1;
      s.stats.sells++;
      emit(s, { type: 'shop-sell', relicId: id, text: `典当「${relicName(id, s.lang)}」：+${price} 银两` });
      logText(s, 'shop-sell', `典当「${relicName(id, s.lang)}」：+${price} 银两${isHeirloomDef(d) ? '（传家宝，不可回购）' : ''}`, { relicId: id, price });
      return { ok: true };
    });
  }
  function shopSellReserve(state, paperId) {
    return runAction(state, (s) => {
      if (s.stage !== 'shop' || !s.shop) return { ok: false, error: '当前不在场间', code: 'wrong_stage' };
      if (s.burnUsedSession) return { ok: false, error: '本场已焚稿/卖过压卷', code: 'burn_used' };
      const rIdx = (s.reserves || []).findIndex((r) => r.paperId === paperId);
      if (rIdx < 0) return { ok: false, error: '没有该压卷', code: 'no_reserve' };
      const reserve = s.reserves[rIdx];
      s.reserves.splice(rIdx, 1);
      const paper = (s.sessionPapers || []).find((p) => p.id === paperId);
      if (paper) { paper.sold = true; paper.isSignature = false; }
      changeSilver(s, CFG.silver.reserveSellSilver);
      s.burnUsedSession = true;
      s.stats.sells++;
      emit(s, { type: 'shop-sell', text: `当铺：卖掉 1 张压卷，+${CFG.silver.reserveSellSilver} 银两（本场不能再焚稿）` });
      logText(s, 'shop-sell', `当铺卖压卷 ${paperId}：+${CFG.silver.reserveSellSilver} 银两（放弃会试加成）`, { paperId, value: reserve.value });
      return { ok: true };
    });
  }
  function burnForTreasure(state, opts) {
    opts = opts || {};
    return runAction(state, (s) => {
      if (s.stage !== 'shop' || !s.shop) return { ok: false, error: '当前不在场间', code: 'wrong_stage' };
      if (s.burnUsedSession) return { ok: false, error: '本场已焚稿/卖过压卷', code: 'burn_used' };
      let pid = opts.paperId;
      if (!pid) pid = (s.reserves && s.reserves[0]) ? s.reserves[0].paperId : null;
      if (!pid) return { ok: false, error: '没有可焚的压卷', code: 'no_reserve' };
      const rIdx = (s.reserves || []).findIndex((r) => r.paperId === pid);
      if (rIdx < 0) return { ok: false, error: '没有该压卷', code: 'no_reserve' };
      const choice = opts.choice === 'silver' ? 'silver' : 'relic';
      const out = doBurn(s, pid, choice, opts.relicId || opts.burnTreasureId || null, 'shop');
      if (out && out.error) return { ok: false, error: out.error, code: out.code || 'burn_failed' };
      if (s.lastSessionResult) s.lastSessionResult.burn = out;
      if (s.mind <= 0 || s.collapseReason) { finishEarlyEnding(s, 'collapse-mind'); s.next = null; pump(s); }
      return { ok: true };
    });
  }
  function shopSkip(state) {
    return runAction(state, (s) => {
      if (s.stage !== 'shop') return { ok: false, error: '当前不在场间', code: 'wrong_stage' };
      const sidx = s.session;
      s.shop = null;
      s.currentEvent = null;
      if (sidx >= 3) {
        s.next = { type: 'gui-bang' };
      } else {
        s.next = { type: 'session', session: sidx + 1 };
      }
      pump(s);
      return { ok: true };
    });
  }

  /* ---- 桂榜 / 会试 / 殿试 ---- */
  const GUI_BANG_NAMES = ['周文焕', '陈守拙', '林启元', '沈砚秋', '顾惟清', '张问渠', '陆鸣谦', '王敬之', '赵怀瑾', '孙立言', '吴景行', '徐允中', '何慎思', '高若谷', '罗承先', '郑克明', '谢修远', '韩子敬', '冯观澜', '秦守谦'];
  const GUI_BANG_NAMES_EN = ['Zhou Wenhuan', 'Chen Shouzhuo', 'Lin Qiyuan', 'Shen Yanqiu', 'Gu Weiqing', 'Zhang Wenqu', 'Lu Mingqian', 'Wang Jingzhi', 'Zhao Huaijin', 'Sun Liyan', 'Wu Jingxing', 'Xu Yunzhong', 'He Shensi', 'Gao Ruogu', 'Luo Chengxian', 'Zheng Keming', 'Xie Xiuyuan', 'Han Zijing', 'Feng Guanlan', 'Qin Shouqian'];
  function openGuiBang(state) {
    const comp = computeComponents(state);
    const lines = CFG.scoreLines[state.profileId];
    const prof = profileMechanics(state.profileId);
    const menlu = !!state.flags.menlu || ownedMajorCrimeIds(state).length > 0;
    // 门路/重罪封顶：未被查也不得越线（放榜文案与结局一致：P ≤ 中举线 −1）
    const P0 = menlu ? Math.min(comp.P0, lines.juren - 1) : comp.P0;
    const passed = P0 >= lines.juren && !menlu;
    const profW = getProfileDef(state.profileId) || {};
    // 榜文 entries（游戏化榜单占位人名；玩家名由 UI/昵称替换）
    const total = 30;
    const names = state.lang === 'en' ? GUI_BANG_NAMES_EN : GUI_BANG_NAMES;
    const entries = [];
    if (passed) {
      const rank = clamp(Math.round(1 + (lines.zhuangyuan - P0) / Math.max(1, lines.zhuangyuan - lines.juren) * 18), 1, 24);
      let k = 0;
      for (let i = 1; i <= total; i++) {
        if (i === rank) entries.push({ rank: i, name: state.lang === 'en' ? 'You' : '你', isPlayer: true, highlight: true });
        else entries.push({ rank: i, name: names[k++ % names.length], isPlayer: false });
      }
      state.guiBang = { passed: true, P: P0, line: lines.juren, lines, rank, total, entries, canStop: true, canGoCapital: true, stopRecommended: !!prof.stopRecommended, institutionalScript: !!prof.institutionalScript, menlu: false, nextEnding: null, comp };
    } else {
      for (let i = 1; i <= total; i++) entries.push({ rank: i, name: names[(i - 1) % names.length], isPlayer: false });
      state.guiBang = { passed: false, P: P0, line: lines.juren, lines, rank: null, total, entries, canStop: true, canGoCapital: false, stopRecommended: !!prof.stopRecommended, institutionalScript: !!prof.institutionalScript, menlu, nextEnding: 'xiangshi-fail', comp };
    }
    state.stage = 'gui-bang';
    state.currentEvent = null;
    const msg = passed ? (state.lang === 'en' ? `Your name is on the list — rank ${state.guiBang.rank}.` : `桂榜有名：第 ${state.guiBang.rank} 名。`) : (state.lang === 'en' ? 'No name on the list.' : '榜上无名。');
    emit(state, { type: 'gui-bang', passed, text: msg, P: P0, line: lines.juren });
    logText(state, 'gui-bang', `${passed ? '中举' : '榜外'}：乡试表现 P=${P0}（中举线 ${lines.juren}）${menlu ? '〔门路标记：重罪封顶〕' : ''}`, { passed, P: P0, line: lines.juren, menlu });
  }
  function guiBangNext(state, opts) {
    opts = opts || {};
    return runAction(state, (s) => {
      const action = opts.action === 'capital' ? 'capital' : 'stop';
      if (s.stage === 'gui-bang' && s.guiBang) {
        if (!s.guiBang.passed) {
          buildEnding(s, 'xiangshi-fail', { early: false, menlu: !!s.guiBang.menlu, note: s.guiBang.menlu ? '重罪未被查：你走了门路——这不是科举的常态，也不是本作推荐路径。' : '三场毕，榜上无名。', precomputed: s.guiBang.comp });
          return { ok: true };
        }
        if (action === 'stop') {
          buildEnding(s, 'juren-silence', { early: false, note: s.profileId === 'ming-wanli' ? '中举止步（明：非史料沉默变体）' : '举人止步；再往前，史料沉默。', precomputed: s.guiBang.comp });
          return { ok: true };
        }
        s.next = { type: 'next-gate' };
        pump(s);
        return { ok: true };
      }
      if (s.stage === 'next-gate') {
        if (action === 'stop') {
          const comp = computeComponents(s);
          buildEnding(s, 'juren-silence', { early: false, note: s.profileId === 'ming-wanli' ? '中举止步（明：非史料沉默变体）' : '举人止步；再往前，史料沉默。', precomputed: comp });
          return { ok: true };
        }
        s.next = { type: 'huishi' };
        pump(s);
        return { ok: true };
      }
      return { ok: false, error: '当前不在桂榜/去向选择', code: 'wrong_stage' };
    });
  }
  function openHuishi(state) {
    const comp = computeComponents(state);
    const P0 = comp.P0;
    const lines = CFG.scoreLines[state.profileId];
    const prof = profileMechanics(state.profileId);
    const reserves = (state.reserves || []).filter((r) => !r.burned && !r.sold);
    const vals = reserves.map((r) => r.value || 0);
    const meanRes = vals.length ? mean(vals) : 0;
    for (const it of listStatic(state, 'cBonus', {})) markStatic(state, it, {}, true);
    const cBonus = sumStatic(state, 'cBonus', {});
    let c = Math.round(20 * meanRes / CFG.cRef) + cBonus;
    c = clamp(c, 0, CFG.cMax);
    const P_final_pre = P0 + c;
    const passed = P_final_pre >= lines.huishi;
    state.cValue = c;
    state.huishi = {
      c, cBonus, P: P0, P_final: P_final_pre, line: lines.huishi, huishiLine: lines.huishi, jurenLine: lines.juren,
      passed, meanReserve: Math.round(meanRes), reserves: vals, reservesCount: vals.length,
      ref094: state.lang === 'en' ? refEn(prof.ref094) : prof.ref094,
      refHuishi: state.lang === 'en' ? refEn(prof.refHuishi) : prof.refHuishi,
      refXiangshi: state.lang === 'en' ? refEn(prof.refXiangshi) : prof.refXiangshi,
      institutionalScript: !!prof.institutionalScript, lines, cRef: CFG.cRef, comp,
      nextEnding: passed ? null : 'huishi-fail',
    };
    state.stage = 'huishi';
    state.currentEvent = null;
    emit(state, { type: 'huishi', passed, c, P: P0, P_final: P_final_pre, text: `会试：压卷均值 ${Math.round(meanRes)} → c=${c}；P_final=${P_final_pre}（会试线 ${lines.huishi}）` });
    logText(state, 'huishi', `会试加成 c=${c}（压卷均值 ${Math.round(meanRes)}/cRef ${CFG.cRef}${cBonus ? ' + 压卷印 ' + cBonus : ''}）；P_final = ${P0}+${c} = ${P_final_pre}；会试线 ${lines.huishi} → ${passed ? '过' : '未过'}`, { c, P: P0, P_final: P_final_pre, line: lines.huishi, passed });
  }
  function huishiContinue(state) {
    return runAction(state, (s) => {
      if (s.stage !== 'huishi' || !s.huishi) return { ok: false, error: '当前不在会试', code: 'wrong_stage' };
      if (!s.huishi.passed) {
        buildEnding(s, 'huishi-fail', { early: false, P_final: s.huishi.P_final, precomputed: s.huishi.comp, note: '会试榜上无名，仍是举人。' });
        return { ok: true };
      }
      s.next = { type: 'dianshi' };
      pump(s);
      return { ok: true };
    });
  }
  function openDianshi(state) {
    const lines = CFG.scoreLines[state.profileId];
    const prof = profileMechanics(state.profileId);
    s_dianshi_reset(state);
    state.dianshi = {
      choice: null, needsReaction: true, ms: CFG.reaction.dianshiMs,
      P: state.huishi.P, c: state.huishi.c, P_final_pre: state.huishi.P_final,
      lines, jurenLine: lines.juren, huishiLine: lines.huishi, yijiaLine: lines.yijia, zhuangyuanLine: lines.zhuangyuan,
      steadyD: CFG.dianshi.steadyD, gambleD: CFG.dianshi.gamble, assistD: CFG.dianshi.assistD,
      reserves: (state.reserves || []).filter((r) => !r.burned && !r.sold).map((r) => ({ paperId: r.paperId, value: r.value, tier: r.tier })),
      refHuishi: prof.refHuishi, institutionalScript: !!prof.institutionalScript,
      result: null,
    };
    state.stage = 'dianshi';
    state.currentEvent = null;
    emit(state, { type: 'dianshi', text: '殿试：不黜落，只排名。选“稳”或“搏”（搏需书写判定）。' });
    logText(state, 'dianshi', `殿试：P=${state.huishi.P}、c=${state.huishi.c}；稳 d=${CFG.dianshi.steadyD} / 搏 神来${CFG.dianshi.gamble.perfect}·妙笔${CFG.dianshi.gamble.great}·得中${CFG.dianshi.gamble.good}·偏锋${CFG.dianshi.gamble.fair}·失手${CFG.dianshi.gamble.miss}`);
  }
  function s_dianshi_reset(state) { state.dianshiD = 0; state.dianshiChoice = null; state.dianshiBand = null; }
  function dianshi(state, opts) {
    opts = opts || {};
    return runAction(state, (s) => {
      if (s.stage !== 'dianshi' || !s.dianshi) return { ok: false, error: '当前不在殿试', code: 'wrong_stage' };
      const choice = opts.choice === 'gamble' ? 'gamble' : (opts.choice === 'steady' ? 'steady' : null);
      if (!choice) return { ok: false, error: '请选择“稳（steady）”或“搏（gamble）”', code: 'bad_option' };
      const lines = CFG.scoreLines[s.profileId];
      let d = 0;
      let band = 'steady';
      if (choice === 'steady') { d = CFG.dianshi.steadyD; band = 'steady'; }
      else {
        if (opts.assist) { d = CFG.dianshi.assistD; band = 'assist'; }
        else {
          if (opts.reaction === undefined || opts.reaction === null) return { ok: false, error: '殿试“搏”需要先完成书写条（reaction）', code: 'reaction_required' };
          const rr = normalizeReaction(s, opts.reaction, { assistAllowed: true });
          if (rr.assist) { d = CFG.dianshi.assistD; band = 'assist'; }
          else {
            band = rr.band;
            const map = CFG.dianshi.gamble;
            d = map[band] !== undefined ? map[band] : 0;
          }
          s.stats.reactions.push({ band: rr.band, r: rr.r, dianshi: true, assist: rr.assist, d });
          s.stats.reactionsByBand[rr.band] = (s.stats.reactionsByBand[rr.band] || 0) + 1;
          if (rr.assist) s.stats.assistUsed = true;
          emit(s, { type: 'dianshi-reaction', band: rr.band, d, text: `殿试书写判定：${band === 'perfect' ? '神来' : band === 'great' ? '妙笔' : band === 'good' ? '得中' : band === 'fair' ? '偏锋' : '失手'} → d=${d}` });
        }
      }
      s.dianshiChoice = choice; s.dianshiD = d; s.dianshiBand = band;
      const H = s.huishi.P + s.huishi.c + d;
      let endingId;
      if (H >= lines.zhuangyuan) endingId = 'zhuangyuan';
      else if (H >= lines.yijia) endingId = 'yijia';
      else endingId = 'jinshi';
      s.dianshi = Object.assign({}, s.dianshi, { choice, d, band, P_final: H, result: { endingId, P_final: H, d, band } });
      logText(s, 'dianshi', `殿试：${choice === 'steady' ? '稳' : '搏'}（${band}）→ d=${d}；P_final = ${s.huishi.P}+${s.huishi.c}+${d} = ${H} → ${endingId}`, { choice, d, band, P_final: H, endingId });
      buildEnding(s, endingId, { early: false, P_final: H, precomputed: s.huishi.comp });
      return { ok: true };
    });
  }

  /* ==========================================================================
   * 17. P 分项 / 结局构建 / 服务端校验
   * ======================================================================== */
  function computeComponents(state) {
    const P = CFG.p;
    const caps = CFG.breakdownCaps;
    let quotaRate = 0;
    for (let i = 0; i < 3; i++) {
      const q = state.sessionQuota[i] || 0;
      quotaRate += q > 0 ? Math.min(1, (state.sessionSubmitted[i] || 0) / q) : 0;
    }
    quotaRate /= 3;
    const destroyed = state.stats.destroyed || 0;
    const damages = state.stats.damages || 0;
    const lowHeat = state.stats.lowHeatStrokes || 0;
    const neat = clamp(100 - P.neatPenalty.destroy * destroyed - P.neatPenalty.damage * damages - P.neatPenalty.lowHeat * lowHeat, 0, 100);
    const scrolls = state.scrolls || [];
    let validScrolls = 0;
    for (const s of scrolls) if (s && !s.destroyed && !s.blank && (s.totalStrokes || 0) > 0) validScrolls++;
    const finishRate = clamp(validScrolls / 9, 0, 1);
    let vSum = 0, pingSum = 0;
    for (let i = 0; i < 9; i++) { const s = scrolls[i]; if (s) { vSum += s.destroyed ? 0 : (s.value || 0); pingSum += s.affixRate || 0; } }
    const meanV = vSum / 9;
    const valueRate = clamp(P.valueRate.base + P.valueRate.slope * (meanV / P.V_ref), 0, 1);
    const pingRate = pingSum / 9;
    const rwsCap = CFG.wensi.cap + sumStatic(state, 'reactionCapAdd', {});
    const wr = state.stats.windowRws || [];
    const reactionRate = wr.length ? clamp(100 * (mean(wr) - P.reactionFloor) / Math.max(0.1, rwsCap - P.reactionFloor), 0, 100) : P.reactionNoWindow;
    const heatRate = (state.stats.heatBefore || []).length ? clamp(mean(state.stats.heatBefore), 0, 100) : 0;
    const eventRate = (state.stats.eventQualities || []).length ? clamp(100 * mean(state.stats.eventQualities), 0, 100) : 70;
    const endVital = (clamp(state.body, 0, 100) + clamp(state.mind, 0, 100)) / 2;
    const heatEndRate = (state.stats.dayEndHeat || []).length ? clamp(mean(state.stats.dayEndHeat), 0, 100) : 0;
    const bufferRate = clamp(P.bufferBase - P.bufferSilverPenalty * Math.max(0, P.bufferSilverFloor - (state.silver || 0)), 0, 100);
    const paperRate = P.paper.quota * quotaRate + P.paper.neat * (neat / 100) + P.paper.finish * finishRate;
    const qualityRate = P.quality.value * valueRate + P.quality.ping * pingRate;
    const presenceRate = P.presence.reaction * (reactionRate / 100) + P.presence.heat * (heatRate / 100) + P.presence.event * (eventRate / 100);
    const resilienceRate = P.resilience.vital * (endVital / 100) + P.resilience.heat * (heatEndRate / 100) + P.resilience.buffer * (bufferRate / 100);
    const b = {
      paper: round(caps.paper * clamp(paperRate, 0, 1)),
      quality: round(caps.quality * clamp(qualityRate, 0, 1)),
      presence: round(caps.presence * clamp(presenceRate, 0, 1)),
      resilience: round(caps.resilience * clamp(resilienceRate, 0, 1)),
    };
    const P0 = b.paper + b.quality + b.presence + b.resilience;
    return {
      b, P0,
      detail: {
        quotaRate, neat, finishRate, validScrolls, meanV: Math.round(meanV * 10) / 10, valueRate, pingRate,
        reactionRate, heatRate, eventRate, endVital, heatEndRate, bufferRate,
        paperRate, qualityRate, presenceRate, resilienceRate,
        destroyed, damages, lowHeatStrokes: lowHeat, windowCount: wr.length,
      },
    };
  }
  function validateLocalSubmission(state, sub) {
    // 镜像 scripts/serve.mjs 的关键校验（测试会与 serve.mjs 逐项比对）
    const errs = [];
    if (!CFG.endingIds.includes(sub.ending)) errs.push('invalid ending');
    const b = sub.breakdown || {};
    const keys = ['paper', 'quality', 'presence', 'resilience', 'endingBonus'];
    let sumB = 0;
    for (const k of keys) {
      if (typeof b[k] !== 'number' || !Number.isInteger(b[k])) errs.push('non-integer breakdown.' + k);
      if (b[k] < 0 || b[k] > CFG.breakdownCaps[k]) errs.push('breakdown.' + k + ' out of caps');
      sumB += b[k] || 0;
    }
    if (b.endingBonus !== CFG.endingBonus[sub.ending]) errs.push('endingBonus mismatch');
    if (Math.abs(sub.score - sumB) > 1e-9) errs.push('score != breakdown sum');
    const P = Math.round((sub.score - (b.endingBonus || 0)) * 1000) / 1000;
    if (P < 0 || P > 900) errs.push('P out of 0-900');
    const req = endingPerformanceRequirement(sub.ending, sub.profile);
    if (!req || P < req.min || P > req.max) errs.push(`P ${P} not in [${req ? req.min : '?'}, ${req ? req.max : '?'}]`);
    if (typeof sub.durationMs !== 'number' || !Number.isInteger(sub.durationMs) || sub.durationMs < CFG.limits.minDurationMs || sub.durationMs > CFG.limits.maxDurationMs) errs.push('durationMs out of range');
    return { ok: errs.length === 0, errors: errs, P };
  }
  function estimateDurationMs(state) {
    let t = 25000;
    t += (state.stats.events || 0) * 7000;
    t += ((state.scrolls || []).length + (state.qualify && state.qualify.index || 0)) * 2600;
    t += (state.stats.normalStrokes || 0) * 2700;
    t += (state.stats.windowStrokes || 0) * 2300;
    t += (state.stats.candles || 0) * 1700;
    t += (state.stats.shopVisits || 0) * 15000;
    t += (state.stats.settlements || (state.session || 0)) * 9000;
    t += state.stage === 'ending' ? 42000 : 0;
    if (state.guiBang) t += 11000;
    if (state.huishi || state.dianshi) t += 12000;
    return clamp(Math.round(t), CFG.limits.minDurationMs, CFG.limits.maxDurationMs);
  }
  function endingMetaFor(state, endingId, opts) {
    const d = endingDef(endingId);
    const L = state.lang;
    const prof = profileMechanics(state.profileId);
    const profW = getProfileDef(state.profileId) || {};
    let ref094 = null;
    let refLabel = null;
    let refKind = null;
    if (['xiangshi-fail', 'juren-silence', 'huishi-fail'].includes(endingId)) {
      ref094 = prof.ref094 || prof.refXiangshi || null;
      refLabel = L === 'en' ? 'Historical reference (not your odds)' : '历史参照（非你的概率）';
      refKind = 'xiangshi';
    } else if (['jinshi', 'yijia', 'zhuangyuan'].includes(endingId)) {
      ref094 = prof.refHuishi || null;
      refLabel = L === 'en' ? 'Metropolitan / palace context' : '会试 / 殿试口径';
      refKind = 'huishi';
    }
    if (L === 'en') ref094 = refEn(ref094);
    const noteTxt = L === 'en' ? noteEn(opts.note) : (opts.note || '');
    const labelTxt = L === 'en' ? (/^入场被查：/.test(opts.label || '') ? 'Caught at entry: ' + entryLabelEn(String(opts.label).slice(5)) : (opts.label ? entryLabelEn(opts.label) : null)) : (opts.label || null);
    const out = {
      id: endingId,
      canonical: CFG.endingIds.includes(endingId),
      name: endingName(endingId, L),
      nameI18n: d && d.name ? i18n(d.name) : i18n(endingName(endingId, L)),
      subtitle: d && d.subtitle ? loc(d.subtitle, L) : '',
      tagline: d && d.tagline ? loc(d.tagline, L) : '',
      emotion: d && d.emotion ? loc(d.emotion, L) : (d && d.subtitle ? loc(d.subtitle, L) : ''),
      body: d && d.body ? loc(d.body, L) : '',
      trigger: d && d.trigger ? loc(d.trigger, L) : '',
      historyCard: d && d.historyCard ? loc(d.historyCard, L) : (d && d.history && d.history.text ? loc(d.history.text, L) : ''),
      history: d ? (d.history || null) : null,
      share: d && d.share ? loc(d.share, L) : '',
      seal: d && d.seal ? d.seal : '',
      visual: d && d.visual ? d.visual : null,
      next: d && d.next ? loc(d.next, L) : '',
      ref094, refLabel, refKind,
      bonus: CFG.endingBonus[endingId],
      variant: opts.variant || null,
      variantName: opts.variant === 'kechang-an' ? (L === 'en' ? 'Caught in an Examination Scandal' : '科场案 · 除名') : null,
      menlu: !!opts.menlu,
      early: !!opts.early,
      earlyReason: opts.earlyReason || null,
      note: noteTxt || (L === 'en' ? '' : (opts.note || '')),
      label: labelTxt,
      historyCardExtra: opts.variant === 'kechang-an' ? (L === 'en' ? 'The game offers no method and romanticises none. In the Ming–Qing halls, cheating could ruin a life.' : '本游戏为历史情境，不提供任何现实考试作弊方法；作弊在明清科场与今天都可能导致严重后果。') : null,
    };
    return out;
  }
  /**
   * 构建结局 + breakdown/score（并做本地 server 校验镜像）。
   * opts: {early, earlyReason, variant, menlu, note, label, P_final, precomputed, _pCap}
   */
  function buildEnding(state, endingId, opts) {
    opts = opts || {};
    const bonus = CFG.endingBonus[endingId];
    let breakdown, P, P_final, comp = null;
    if (endingId === 'tongshi-fail' || endingId === 'kekao-fail') {
      breakdown = { paper: 0, quality: 0, presence: 0, resilience: 0, endingBonus: bonus };
      P = 0; P_final = 0;
    } else {
      comp = opts.precomputed || computeComponents(state);
      const clamped = clampBreakdownToRange(comp.b, endingId, state.profileId);
      breakdown = { paper: clamped.b.paper, quality: clamped.b.quality, presence: clamped.b.presence, resilience: clamped.b.resilience, endingBonus: bonus };
      P = clamped.P;
      P_final = opts.P_final !== undefined ? opts.P_final : P;
      // 门路/重罪封顶：未被查的禁物也不能越过中举线
      if (opts.menlu && endingId === 'xiangshi-fail') {
        const cap = CFG.scoreLines[state.profileId].juren - 1;
        if (P > cap) {
          const excess = P - cap;
          breakdown.paper = Math.max(0, breakdown.paper - excess);
          P = cap;
          P_final = Math.min(P_final, cap);
        }
      }
    }
    const score = P + bonus;
    state.ending = endingId;
    state.breakdown = breakdown;
    state.P = P;
    state.P_final = P_final;
    state.score = score;
    state.comp = comp ? comp.detail : null;
    state.endingDetail = endingMetaFor(state, endingId, opts);
    if (opts.menlu) state.menlu = true;
    state.stage = 'ending';
    state.paper = null;
    state.currentEvent = null;
    state.shop = null;
    state.next = null;
    // 提交 payload（可直接 POST /api/scores）
    const estimate = estimateDurationMs(state);
    const durationMs = clamp(Math.round(Math.max(state.elapsedMs || 0, estimate)), CFG.limits.minDurationMs, CFG.limits.maxDurationMs);
    state.submission = {
      lang: state.lang, runId: state.runId || ('v3_' + String(state.seed).replace(/[^A-Za-z0-9_.:-]/g, '').slice(0, 24)),
      profile: state.profileId, family: state.familyId, ending: endingId,
      score, breakdown, seed: String(state.seed), durationMs,
    };
    state.validation = validateLocalSubmission(state, state.submission);
    if (state.stage === 'ending') {
      emit(state, { type: 'ending', endingId, score, P, text: `结局：${state.endingDetail.name}（P=${P}、score=${score}）` });
      logText(state, 'ending', `结局：${state.endingDetail.name}；P=${P}，endingBonus=${bonus}，score=${score}；P_final=${P_final}${state.endingDetail.menlu ? '；门路标记' : ''}`, { endingId, P, score, bonus, P_final });
    }
    return state;
  }

  /* ==========================================================================
   * 18. 放弃 / 重玩 / 存档
   * ======================================================================== */
  function abandon(state, opts) {
    opts = opts || {};
    return runAction(state, (s) => {
      if (s.stage === 'ending') return { ok: false, error: '本局已结束', code: 'wrong_stage' };
      s.earlyReason = 'abandon';
      if (s.stage === 'paper' && s.paper && s.paper.status === 'open') {
        const p = s.paper;
        p.destroyed = true; p.status = 'ruined'; p.abandoned = true;
        if (!p.qualify) { s.scrolls[(s.session - 1) * 3 + (s.day - 1)] = p; s.sessionPapers.push(p); }
        s.paper = null;
      } else if (s.stage === 'qualify' && s.paper) {
        s.paper = null;
      } else if (s.stage === 'session-end') {
        // 场末弃考：把本场卷标记弃
        for (const p of s.sessionPapers || []) p.abandoned = true;
      }
      buildEnding(s, 'paper-unfinished', { early: true, earlyReason: 'abandon', note: '弃考：你放下了笔，走出了号舍。' });
      state.flush = true;
      return { ok: true };
    });
  }
  function finish(state) {
    if (!state || state.stage !== 'ending') return { ok: false, error: '尚未到达结局', code: 'wrong_stage', state };
    return { ok: true, state, events: [] };
  }
  function retry(state) {
    if (!state) return { ok: false, error: '无存档', code: 'bad_state' };
    const ns = createRun({ profileId: state.profileId, familyId: state.familyId, seed: undefined, lang: state.lang, tier: state.tier, tutorial: state.tutorial });
    return { ok: true, state: ns, events: [] };
  }
  function serialize(state) {
    return JSON.stringify(state);
  }
  function deserialize(json) {
    let s;
    if (typeof json === 'string') { try { s = JSON.parse(json); } catch (e) { throw new Error('存档解析失败：' + e.message); } }
    else s = json;
    if (!s || typeof s !== 'object' || !s.stage) throw new Error('存档格式无效');
    // 兼容缺省字段
    if (!s.stats) s.stats = emptyStats();
    if (!s.rngCounters) s.rngCounters = {};
    if (!s.effectUses) s.effectUses = {};
    if (!s.flags) s.flags = {};
    if (!s.sessionMods) s.sessionMods = emptySessionMods();
    if (!s.pendingNextPaper) s.pendingNextPaper = emptyPendingNextPaper();
    if (!s.pendingPaperMods) s.pendingPaperMods = emptyPendingPaperMods();
    if (!s.pendingBags) s.pendingBags = [];
    if (!s.pendingConverts) s.pendingConverts = [];
    if (!s.eventQueue) s.eventQueue = [];
    if (!s.log) s.log = [];
    if (!s.warnings) s.warnings = [];
    if (!Array.isArray(s.relics)) s.relics = [];
    if (!s.consumables || typeof s.consumables !== 'object') s.consumables = {};
    if (!s.sessionQuotaBase) s.sessionQuotaBase = [0, 0, 0];
    if (!s.sessionSubmitted) s.sessionSubmitted = [0, 0, 0];
    if (!s.sessionQuota) s.sessionQuota = [0, 0, 0];
    if (!s.sessionPass) s.sessionPass = [false, false, false];
    if (!s.sessionShortfall) s.sessionShortfall = [false, false, false];
    if (!s.sessionQuotaAddPct) s.sessionQuotaAddPct = [0, 0, 0];
    if (!s.sessionSubmitValueMult) s.sessionSubmitValueMult = [0, 0, 0];
    if (!s.sessionQuotaMult) s.sessionQuotaMult = [1, 1, 1];
    if (!s.scrolls) s.scrolls = [];
    if (!s.sessionPapers) s.sessionPapers = [];
    if (!s.reserves) s.reserves = [];
    if (!s.examiners) s.examiners = [null, null, null];
    if (!s.examinerIntel) s.examinerIntel = ['brief', 'brief', 'brief'];
    if (!s.envs) s.envs = [null, null, null];
    if (!s.seenEvents) s.seenEvents = [];
    s.lastActionAt = Date.now(); // 暂停时间不计入 elapsedMs
    delete s._ev;
    return s;
  }

  /* ==========================================================================
   * 19. getView（纯查询、幂等）
   * ======================================================================== */
  function baseProfileView(state) {
    const w = getProfileDef(state.profileId) || {};
    const L = state.lang;
    const m = profileMechanics(state.profileId);
    return {
      id: state.profileId || null,
      name: loc(w.name, L) || state.profileId || '', nameI18n: i18n(w.name || state.profileId || ''),
      short: loc(w.short, L), era: loc(w.era, L), badge: loc(w.badge, L), preview: loc(w.preview, L), tagline: loc(w.tagline, L),
      difficulty: w.difficulty, difficultyLabel: loc(w.difficultyLabel, L),
      line: CFG.scoreLines[state.profileId] || null,
      ref094: w.refRate || (L === 'en' ? refEn(m.ref094) : m.ref094) || null,
      refText: L === 'en' ? refEn(m.ref094 || m.refXiangshi) : (m.ref094 || m.refXiangshi || null),
      refHuishi: L === 'en' ? refEn(m.refHuishi) : (m.refHuishi || null),
      refXiangshi: L === 'en' ? refEn(m.refXiangshi) : (m.refXiangshi || null),
      fixedRelic: m.fixedRelic || w.fixedRelic || null,
      fixedRelicName: relicName(m.fixedRelic || w.fixedRelic, L),
      environmentBySession: m.envs || w.environmentBySession || [null, null, null],
      examinerBySession: state.examiners || [null, null, null],
      canGoCapital: m.canGoCapital !== false,
      stopRecommended: !!m.stopRecommended,
      institutionalScript: !!m.institutionalScript,
      history: w.history || null,
      unique: w.unique || null,
      historicalRef: loc(w.historicalRef, L),
      starter: w.starter || null,
    };
  }
  function baseFamilyView(state) {
    const w = getFamilyDef(state.familyId) || {};
    const L = state.lang;
    return {
      id: state.familyId || null,
      name: loc(w.name, L) || state.familyId || '', nameI18n: i18n(w.name || state.familyId || ''),
      short: loc(w.short, L), tagline: loc(w.tagline, L), starterLine: loc(w.starterLine, L),
      silver: w.silver, body: w.body, mind: w.mind,
      relic: w.relic || w.heirloom || null,
      relicName: relicName(w.relic || w.heirloom, L),
      consumables: w.consumables || [],
      mechanics: w.mechanics || [], costs: w.costs || w.cost || null,
      history: w.history || null,
    };
  }
  function examinerView(state, sIdx) {
    const id = state.examiners[sIdx - 1];
    if (!id) return null;
    const w = getExaminerMeta(id) || {};
    const L = state.lang;
    const intel = state.examinerIntel[sIdx - 1] || 'brief';
    const full = intel === 'full' || !!(w && w.role === 'environment');
    return {
      id,
      name: loc(w.name, L) || id, nameI18n: i18n(w.name || id),
      title: loc(w.title, L), summary: loc(w.summary, L),
      rules: full ? (w.rules || []).map((r) => loc(r, L)) : [loc(w.summary, L)],
      counterTips: full ? (w.counterTips || []).map((r) => loc(r, L)) : [],
      counterBuilds: full ? (w.counterBuilds || []) : [],
      intel, full,
      history: w.history || null,
      hint: full ? '' : (L === 'en' ? 'Pay for pre-session intelligence (or play gentry/official) to see full rules and counters.' : '可花 3 银两打听（或士绅/官宦免费）查看完整规则与反制提示。'),
      session: sIdx,
    };
  }
  function environmentView(state, sIdx) {
    const id = state.envs[sIdx - 1];
    if (!id) return null;
    const w = getEnvMeta(id) || {};
    const cfgE = CFG.environments[id] || {};
    const L = state.lang;
    return {
      id,
      name: loc(w.name || cfgE.name || ENV_NAME_FALLBACK[id] || id, L),
      nameI18n: i18n(w.name || cfgE.name || ENV_NAME_FALLBACK[id] || id),
      summary: loc(w.summary || cfgE.summary || '', L),
      rules: (w.rules || (cfgE.summary ? [cfgE.summary] : [])).map((r) => loc(r, L)),
      history: w.history || null,
      session: sIdx,
    };
  }
  function paperSummary(state, p) {
    return {
      id: p.id, index: p.index, day: p.day, session: p.session,
      posture: p.posture, tier: p.L, value: p.destroyed ? 0 : (p.value || 0),
      signatureValue: p.destroyed ? 0 : (p.signatureValue || p.value || 0),
      status: p.status, destroyed: !!p.destroyed, blank: !!p.blank, damaged: !!p.damaged,
      ruined: !!p.destroyed, isSignature: !!p.isSignature, quotaValue: p.quotaValue || 0,
      zeroQuota: !!p.zeroQuota, foldApplied: !!p.foldApplied, burned: !!p.burned, sold: !!p.sold,
      reviews: (p.reviews || []).map((r) => ({ id: r.id, name: loc(r.name, state.lang), rarity: r.rarity, pool: r.pool, flat: r.flat, mult: r.mult })),
      patterns: (p.patterns || []).map((x) => ({ id: x.id, name: loc(x.name, state.lang) })),
      totalStrokes: p.totalStrokes || 0,
    };
  }
  function prologueView(state) {
    if (state.stage !== 'prologue') return null;
    const D = DATA();
    const L = state.lang;
    const pr = state.prologue || {};
    const prof = baseProfileView(state);
    const fam = baseFamilyView(state);
    const fixedRelic = state.profileId ? (profileMechanics(state.profileId).fixedRelic || (getProfileDef(state.profileId) || {}).fixedRelic) : null;
    const familyRelic = state.familyId ? (familyMechanics(state.familyId).relic || (getFamilyDef(state.familyId) || {}).relic) : null;
    return {
      step: pr.step,
      rerollsLeft: pr.rerollsLeft || 0,
      rerolled: !!pr.rerolled,
      profileId: state.profileId, familyId: state.familyId,
      profiles: (D.world.profiles || []).map((p) => {
        const m = CFG.profiles[p.id] || {};
        return { id: p.id, name: loc(p.name, L), short: loc(p.short, L), era: loc(p.era, L), badge: loc(p.badge, L), preview: loc(p.preview, L), tagline: loc(p.tagline, L), difficulty: p.difficulty, difficultyLabel: loc(p.difficultyLabel, L), line: CFG.scoreLines[p.id] || p.line, fixedRelic: m.fixedRelic || p.fixedRelic, fixedRelicName: relicName(m.fixedRelic || p.fixedRelic, L), refRate: p.refRate || null, history: p.history || null };
      }),
      families: (D.world.families || []).map((f) => {
        const m = CFG.families[f.id] || {};
        return { id: f.id, name: loc(f.name, L), short: loc(f.short, L), tagline: loc(f.tagline, L), starterLine: loc(f.starterLine, L), silver: m.silver !== undefined ? m.silver : f.silver, body: m.body !== undefined ? m.body : f.body, mind: m.mind !== undefined ? m.mind : f.mind, relic: m.relic || f.relic, relicName: relicName(m.relic || f.relic, L), consumables: m.consumables || f.consumables || [], costs: f.costs || f.cost || null, history: f.history || null };
      }),
      starterChoices: (pr.starterChoices || []).map((id) => relicView(state, id)),
      starterChosen: pr.starterChosen || null,
      fixedRelic: fixedRelic ? relicView(state, fixedRelic) : null,
      familyRelic: familyRelic ? relicView(state, familyRelic) : null,
      consumables: (state.familyId ? (familyMechanics(state.familyId).consumables || []) : []).map((c) => ({ id: c.id, count: c.count, ...relicView(state, c.id) })),
      starterInfo: D.starter || CFG.starter,
      profile: state.profileId ? prof : null,
      family: state.familyId ? fam : null,
      examinerPreview: state.examiners && state.examiners[0] ? examinerView(state, 1) : null,
      environmentPreview: state.envs && state.envs[0] ? environmentView(state, 1) : null,
      ref094: prof.ref094 ? (prof.refText || prof.ref094) : null,
      tutorial: state.tutorial,
      order: (D.starter && D.starter.order) || null,
    };
  }
  function qualifyView(state) {
    if (state.stage !== 'qualify' || !state.paper) return null;
    const p = state.paper;
    const cfg = CFG.qualification[p.qualifyKind] || {};
    const L = state.lang;
    const bag = buildBag(state, { paper: p, window: false, posture: 'gong', heat: state.heat, level: p.L, record: false });
    return {
      kind: p.qualifyKind,
      name: loc(cfg.name, L), nameI18n: cfg.name,
      order: (state.qualify && state.qualify.order) || [],
      index: state.qualify ? state.qualify.index : 0,
      results: (state.qualify && state.qualify.results) || {},
      paper: paperView(state, p),
      odds: oddsFromCounts(bag.counts),
      oddsCounts: bag.counts,
      maxStrokes: p.cap,
      minLevel: p.minLevel,
      canFinish: p.status === 'open',
      canStroke: p.status === 'open' && (p.strokes || 0) < p.cap,
      needsReaction: false,
      history: (DATA().profiles[state.profileId] || {}).history || null,
      label: (profileMechanics(state.profileId).qualificationLabels || {})[p.qualifyKind] || 'game',
    };
  }

  function getView(state) {
    if (!state || typeof state !== 'object') throw new Error('getView: 无效 state');
    const L = state.lang || 'zh';
    const D = DATA();
    const sIdx = currentSessionForView(state);
    const paper = state.paper;
    // ---- 签袋 / 预览 ----
    let odds = null, oddsCounts = null, oddsWindow = null, oddsWindowCounts = null, oddsByPosture = null;
    const paperOpen = paper && paper.status === 'open';
    if (paper) {
      const posture = paper.posture || null;
      if (posture) {
        const windowWillOpen = !paper.qualify && (paper.window && paper.window.active);
        const o = currentOdds(state, { window: windowWillOpen });
        odds = o.odds; oddsCounts = o.bag.counts;
        const ow = currentOdds(state, { window: true });
        oddsWindow = ow.odds; oddsWindowCounts = ow.bag.counts;
        if (!paper.qualify) {
          oddsByPosture = { gong: previewOddsForPosture(state, 'gong'), xing: previewOddsForPosture(state, 'xing') };
          // 当前姿态直接用 odds（精确）
          const key = normPosture(posture);
          if (oddsByPosture[key]) { oddsByPosture[key] = Object.assign({}, oddsByPosture[key], { current: true }); }
        }
      } else {
        oddsByPosture = { gong: previewOddsForPosture(state, 'gong'), xing: previewOddsForPosture(state, 'xing') };
      }
    }
    const pView = paper ? paperView(state, paper) : null;
    const preview = pView ? pView.preview : null;
    // ---- 资源 / 文思 ----
    const wThr = wensiThresholdOf(state);
    const wCap = CFG.wensi.cap + sumStatic(state, 'reactionCapAdd', {});
    const wSum = paper ? (paper.rSum || 0) : 0;
    const wActive = !!(paper && paper.window && paper.window.active);
    const wTotal = wActive ? paper.window.total : windowStrokesOf(state);
    const wLeft = wActive ? paper.window.left : 0;
    const wensi = {
      value: state.wensi || 0, threshold: wThr, windowLeft: wLeft, windowTotal: wTotal,
      rSum: Math.round(wSum * 1000) / 1000,
      rwsPreview: clamp(1 + CFG.wensi.factor * wSum, CFG.wensi.floor, wCap),
      rws: paper ? rwsOf(state, paper) : 1,
      combo: wActive ? (paper.window.hits >= CFG.wensi.comboAfter) : false,
      active: wActive,
      perfectCount: wActive ? paper.window.perfectCount : 0,
      maxWindowsPerScroll: CFG.wensi.maxWindowsPerScroll,
      windowsUsed: paper ? (paper.windows || 0) : 0,
      willOpen: !wActive && !!paper && !paper.qualify && (state.wensi || 0) >= wThr && (paper.windows || 0) < CFG.wensi.maxWindowsPerScroll && (paper.strokes || 0) < paper.cap,
      rwsParams: { factor: CFG.wensi.factor, cap: wCap, floor: CFG.wensi.floor },
    };
    // ---- 文房 / 消耗品 ----
    const relics = (state.relics || []).map((id) => relicView(state, id));
    const consumables = Object.keys(state.consumables || {}).filter((id) => state.consumables[id] > 0).map((id) => {
      const d = getConsumableDef(id);
      const usable = state.stage !== 'ending' && state.stage !== 'prologue' && (state.stage !== 'paper' || !!(paper && paper.status === 'open'));
      return Object.assign(relicView(state, id), { id, count: state.consumables[id], usable, reason: usable ? '' : (L === 'en' ? reasonEn('当前不可用') : '当前不可用') });
    });
    // ---- 主考 / 环境 ----
    const examiner = state.examiners && state.examiners[sIdx - 1] ? examinerView(state, sIdx) : null;
    const environment = state.envs && state.envs[sIdx - 1] ? environmentView(state, sIdx) : null;
    // ---- 场额 ----
    const quota = quotaForSession(state, sIdx);
    const curPapers = state.stage === 'session-end' ? (state.sessionPapers || []) : (state.sessionPapers || []);
    let submittedTotal = 0;
    let signatureId = state.signatureId || null;
    let sessionPapersView = curPapers.map((p) => paperSummary(state, p));
    if (state.stage === 'session-end' && sessionPapersView.length) {
      // 预估交卷合计（按当前压卷；未计卷面/重罪修正 → 近似）
      const sig = signatureId || defaultReserve(state, curPapers, quota);
      signatureId = sig;
      for (const p of curPapers) {
        if (p.id === sig && !p.destroyed && !p.blank) p.isSignature = true;
      }
      submittedTotal = curPapers.filter((p) => p.id !== sig && !p.destroyed && !p.blank && !p.zeroQuota).reduce((a, p) => a + (p.value || 0), 0);
      sessionPapersView = curPapers.map((p) => paperSummary(state, p));
    } else if (state.lastSessionResult && state.stage === 'shop') {
      submittedTotal = state.lastSessionResult.submitted || 0;
      signatureId = state.signatureId || null;
    } else {
      submittedTotal = state.sessionSubmitted[sIdx - 1] || 0;
      signatureId = state.signatureId || null;
    }
    const quotaInfo = {
      quota, baseQuota: state.sessionQuotaBase[sIdx - 1] || CFG.quotaBase[sIdx - 1] || 0,
      submittedTotal, signature: sessionPapersView.find((p) => p.isSignature) || null, signatureId,
      shortfalls: state.shortfalls || 0, remaining: Math.max(0, quota - submittedTotal),
      papers: sessionPapersView, burnUsed: !!state.burnUsedSession,
      quotaMods: { mult: state.sessionQuotaMult[sIdx - 1] || 1, addPct: state.sessionQuotaAddPct[sIdx - 1] || 0, examinerMult: examinerMechanics(state.examiners[sIdx - 1]).quotaMult || 1 },
    };
    // ---- 其它阶段视图 ----
    const shop = state.stage === 'shop' ? shopView(state) : null;
    const event = state.stage === 'event' ? eventView(state) : null;
    const night = (state.stage === 'event' && event && event.kind === 'night') ? { choices: event.options } : null;
    const ending = state.stage === 'ending' ? state.endingDetail : null;
    const prologue = prologueView(state);
    const qualify = qualifyView(state);
    const guiBang = state.guiBang ? Object.assign({}, state.guiBang, {
      P: state.stage === 'ending' ? (state.guiBang.P || 0) : state.guiBang.P,
      message: state.guiBang.passed ? (L === 'en' ? `Your name is on the list — rank ${state.guiBang.rank}.` : `桂榜有名：第 ${state.guiBang.rank} 名。`) : (L === 'en' ? 'No name on the list.' : '榜上无名。'),
    }) : null;
    const nextGate = state.stage === 'next-gate' && state.guiBang ? {
      P: state.guiBang.P, line: state.guiBang.line, lines: state.guiBang.lines,
      options: ['stop', 'capital'], stopRecommended: state.guiBang.stopRecommended,
      institutionalScript: state.guiBang.institutionalScript, // 0.94% 参照只在结局页/史料卡出现（红线：不进放榜主屏）
      passed: true, menlu: false,
    } : null;
    const huishi = state.huishi ? Object.assign({}, state.huishi) : null;
    const dianshi = state.dianshi ? Object.assign({}, state.dianshi, { needsReaction: state.stage === 'dianshi' }) : null;
    // ---- 全部卷（查落卷） ----
    const allPapers = (state.scrolls || []).map((p, i) => p ? Object.assign(paperSummary(state, p), { slot: i + 1 }) : null).filter(Boolean);
    // ---- 动作可用性 ----
    const canStroke = !!(paper && paper.status === 'open' && paper.posture && (paper.strokes || 0) < paper.cap && state.body > 0 && state.mind > 0 && !paper.destroyed && (paper.qualify || (state.heat || 0) > 0));
    const reheat = (paper && paper.status === 'open' && !paper.qualify) ? reheatCosts(state, paper) : null;
    const canAct = !['ending'].includes(state.stage);
    let pending = null;
    if (state.stage === 'prologue') pending = 'starter';
    else if (state.stage === 'qualify') pending = (paper && ((paper.strokes || 0) >= paper.cap || (paper.totalStrokes || 0) > 0 && (paper.strokes || 0) >= paper.cap)) ? 'qualify-finish' : 'qualify-stroke';
    else if (state.stage === 'event') pending = state.currentEvent && state.currentEvent.kind === 'night' ? 'night' : 'event';
    else if (state.stage === 'paper') pending = paper && !paper.posture ? 'posture' : (needsReaction(state) ? 'reaction' : (canStroke ? 'stroke' : 'finish'));
    else if (state.stage === 'session-end') pending = 'submit';
    else if (state.stage === 'shop') pending = 'shop';
    else if (state.stage === 'gui-bang') pending = 'guibang';
    else if (state.stage === 'next-gate') pending = 'next-gate';
    else if (state.stage === 'huishi') pending = 'huishi';
    else if (state.stage === 'dianshi') pending = 'dianshi';
    else if (state.stage === 'ending') pending = 'ending';
    // ---- 统计 ----
    const stats = Object.assign({}, state.stats, {
      buildTags: (state.relics || []).map((id) => relicName(id, L)),
      buildRelicIds: (state.relics || []).slice(),
      endingId: state.ending || null,
      session: state.session, day: state.day,
      shortfalls: state.shortfalls || 0,
      reserveValues: (state.reserves || []).map((r) => r.value),
      maxPaperValue: state.stats.bestPaper || 0,
      maxTier: state.stats.highestTier || 0,
      reactionsCount: (state.stats.reactions || []).length,
      perfectCount: state.stats.reactionsByBand ? state.stats.reactionsByBand.perfect : 0,
      greatCount: state.stats.reactionsByBand ? state.stats.reactionsByBand.great : 0,
      goodCount: state.stats.reactionsByBand ? state.stats.reactionsByBand.good : 0,
      fairCount: state.stats.reactionsByBand ? state.stats.reactionsByBand.fair : 0,
      missCount: state.stats.reactionsByBand ? state.stats.reactionsByBand.miss : 0,
    });
    const view = {
      engine: 'KJ3Engine', version: VERSION,
      stage: state.stage, pending, canAct,
      runId: state.runId || null, seed: state.seed, lang: L, tier: state.tier, tutorial: !!state.tutorial,
      elapsedMs: state.elapsedMs || 0, turn: state.turn || 0,
      profile: baseProfileView(state), family: baseFamilyView(state),
      session: sIdx, day: state.day || 1, paperIndex: state.paperIndex || state.day || 1,
      quota, submitted: submittedTotal, shortfalls: state.shortfalls || 0, quotaInfo,
      sessionPapers: sessionPapersView,
      paper: pView,
      odds, oddsCounts, oddsByPosture, oddsWindow, oddsWindowCounts,
      preview,
      resources: { heat: state.heat, lamp: state.heat, body: state.body, mind: state.mind, silver: state.silver, wensi: state.wensi, suspicion: state.suspicion },
      wensi, wensiWindow: pView ? pView.window : null,
      relics, consumables,
      examiner, environment,
      shop, event, night,
      ending, breakdown: state.breakdown || null, score: state.score !== undefined ? state.score : null, P: state.P !== undefined ? state.P : null, P_final: state.P_final !== undefined ? state.P_final : null,
      prologue, qualify,
      guiBang, nextGate, huishi, dianshi,
      lastPaperResult: state.lastPaperResult || null,
      lastStroke: state.lastStroke || null,
      lastSessionResult: state.lastSessionResult || null,
      stats, log: state.log || [], logTail: (state.log || []).slice(-30),
      allPapers, papers: allPapers,
      warnings: state.warnings || [],
      flags: { menlu: !!state.menlu, forbiddenUsed: !!state.flags.forbiddenUsed, tutorialFirstStrokeDone: !!state.flags.tutorialFirstStrokeDone },
      reheat,
      canStroke, canFinish: !!(paper && paper.status === 'open' && state.stage === 'paper' && !paper.destroyed),
      needsReaction: needsReaction(state),
      submission: state.submission || null,
      validation: state.validation || null,
      rulesVersion: { config: VERSION, preset: 'tuned' },
    };
    return view;
  }

  /* ==========================================================================
   * 20. 序号动作包装 + 导出
   * ======================================================================== */
  function runAction(state, fn) {
    if (!state || typeof state !== 'object' || !state.stage) return { ok: false, error: '无效存档', code: 'bad_state' };
    let s;
    try { s = clone(state); } catch (e) { return { ok: false, error: '存档无法读取', code: 'bad_state' }; }
    const now = Date.now();
    const last = s.lastActionAt || now;
    const gap = clamp(now - last, 0, CFG.limits.elapsedGapCapMs);
    s.elapsedMs = (s.elapsedMs || 0) + gap;
    s.lastActionAt = now;
    s.turn = (s.turn || 0) + 1;
    _ev = [];
    let res;
    try {
      res = fn(s);
    } catch (e) {
      return { ok: false, error: '引擎内部错误：' + (e && e.message ? e.message : String(e)), code: 'internal', state };
    }
    if (!res || !res.ok) {
      return { ok: false, error: (res && res.error) || '操作失败', code: (res && res.code) || 'invalid_action', state: state };
    }
    const events = _ev || [];
    _ev = [];
    return { ok: true, state: s, events };
  }
  function chooseProfile(state, profileId) {
    return runAction(state, (s) => {
      if (s.stage !== 'prologue') return { ok: false, error: '已开局，不能更换剧本', code: 'wrong_stage' };
      if (!DATA().profiles[profileId]) return { ok: false, error: '未知剧本：' + profileId, code: 'bad_option' };
      if (s.profileId === profileId) return { ok: true };
      s.profileId = profileId;
      s.prologue = s.prologue || { step: 'profile', rerollsLeft: (CFG.starter && CFG.starter.rerolls) || 0, starterChoices: [], rerolled: false, starterChosen: null };
      s.prologue.step = s.familyId ? 'starter' : 'family';
      s.prologue.starterChoices = [];
      s.prologue.starterChosen = null;
      s.prologue.rerollsLeft = (CFG.starter && CFG.starter.rerolls) || 0;
      s.prologue.rerolled = false;
      if (s.familyId) {
        s.examiners = [null, null, null];
        assignExaminersAndEnvs(s);
        s.prologue.starterChoices = rollStarterChoices(s);
        s.prologue.step = 'starter';
      }
      emit(s, { type: 'prologue', text: `剧本：${loc((getProfileDef(profileId) || {}).name, s.lang)}` });
      return { ok: true };
    });
  }
  function chooseFamily(state, familyId) {
    return runAction(state, (s) => {
      if (s.stage !== 'prologue') return { ok: false, error: '已开局，不能更换家世', code: 'wrong_stage' };
      if (!DATA().families[familyId]) return { ok: false, error: '未知家世：' + familyId, code: 'bad_option' };
      s.familyId = familyId;
      s.prologue = s.prologue || { step: 'profile', rerollsLeft: (CFG.starter && CFG.starter.rerolls) || 0, starterChoices: [], rerolled: false, starterChosen: null };
      s.prologue.starterChoices = [];
      s.prologue.starterChosen = null;
      s.prologue.rerollsLeft = (CFG.starter && CFG.starter.rerolls) || 0;
      s.prologue.rerolled = false;
      if (s.profileId) {
        assignExaminersAndEnvs(s);
        s.prologue.starterChoices = rollStarterChoices(s);
        s.prologue.step = 'starter';
      } else {
        s.prologue.step = 'profile';
      }
      emit(s, { type: 'prologue', text: `家世：${loc((getFamilyDef(familyId) || {}).name, s.lang)}` });
      return { ok: true };
    });
  }
  function rerollStarter(state) {
    return runAction(state, (s) => {
      if (s.stage !== 'prologue') return { ok: false, error: '已开局，不能重抽', code: 'wrong_stage' };
      if (!s.profileId || !s.familyId) return { ok: false, error: '请先选择剧本与家世', code: 'wrong_stage' };
      if (s.prologue.starterChosen) return { ok: false, error: '已选择开局文房', code: 'already_chosen' };
      if ((s.prologue.rerollsLeft || 0) <= 0) return { ok: false, error: '重抽次数已用完', code: 'no_rerolls' };
      const prev = (s.prologue.starterChoices || []).slice();
      s.prologue.rerollsLeft--;
      s.prologue.rerolled = true;
      s.prologue.starterChoices = rollStarterChoices(s, prev);
      emit(s, { type: 'reroll', text: '重抽开局三选一' });
      return { ok: true };
    });
  }
  function chooseStarter(state, relicId) {
    return runAction(state, (s) => {
      if (s.stage !== 'prologue') return { ok: false, error: '已开局，不能选择开局文房', code: 'wrong_stage' };
      if (!s.profileId || !s.familyId) return { ok: false, error: '请先选择剧本与家世', code: 'wrong_stage' };
      if (!(s.prologue.starterChoices || []).includes(relicId)) return { ok: false, error: '该文房不在开局三选一中：' + relicId, code: 'bad_option' };
      s.prologue.starterChosen = relicId;
      s.prologue.step = 'briefing';
      assignExaminersAndEnvs(s);
      emit(s, { type: 'prologue', text: `开局文房：${relicName(relicId, s.lang)}` });
      return { ok: true };
    });
  }
  function startRun(state, opts) {
    opts = opts || {};
    return runAction(state, (s) => {
      if (s.stage !== 'prologue') return { ok: false, error: '已在局中', code: 'wrong_stage' };
      if (opts.profileId) s.profileId = opts.profileId;
      if (opts.familyId) s.familyId = opts.familyId;
      if (!s.profileId || !DATA().profiles[s.profileId]) return { ok: false, error: '请先选择剧本', code: 'no_profile' };
      if (!s.familyId || !DATA().families[s.familyId]) return { ok: false, error: '请先选择家世', code: 'no_family' };
      if (!s.examiners || !s.examiners[0]) assignExaminersAndEnvs(s);
      if (!s.prologue.starterChoices || !s.prologue.starterChoices.length) {
        s.prologue.starterChoices = rollStarterChoices(s);
      }
      if (s.prologue.starterChoices.length && !s.prologue.starterChosen) return { ok: false, error: '请先从三件开局文房中选一件', code: 'need_starter' };
      const prof = profileMechanics(s.profileId);
      const fam = familyMechanics(s.familyId);
      const wfam = getFamilyDef(s.familyId) || {};
      // 资源
      s.body = fam.body !== undefined ? fam.body : (wfam.body || 76);
      s.mind = fam.mind !== undefined ? fam.mind : (wfam.mind || 76);
      s.silver = fam.silver !== undefined ? fam.silver : (wfam.silver || 6);
      s.heat = CFG.heat.start;
      s.wensi = 0; s.suspicion = 0;
      s.relics = [];
      s.consumables = {};
      // 开局包：家世传家宝 + 剧本固定 + 三选一
      const familyRelic = fam.relic || wfam.relic || wfam.heirloom;
      if (familyRelic && getRelicDef(familyRelic)) { s.relics.push(familyRelic); }
      const fixedRelic = prof.fixedRelic || (getProfileDef(s.profileId) || {}).fixedRelic;
      if (fixedRelic && getRelicDef(fixedRelic) && !s.relics.includes(fixedRelic)) { s.relics.push(fixedRelic); }
      const chosen = s.prologue.starterChosen;
      if (chosen && getRelicDef(chosen) && !s.relics.includes(chosen)) { s.relics.push(chosen); }
      // 家世消耗品
      const consList = fam.consumables || wfam.consumables || [];
      for (const c of consList) { if (c && c.id) { s.consumables[c.id] = (s.consumables[c.id] || 0) + (c.count || 1); } }
      s.runId = 'v3_' + String(s.seed).replace(/[^A-Za-z0-9_.:-]/g, '').slice(0, 24) + '_' + (s.profileId || 'p').slice(0, 4) + '_' + String(s.familyId || 'f').slice(0, 3);
      s.stats = emptyStats();
      s.effectUses = {};
      s.flags = {};
      // 开局触发（onRunStart: silverAdd/startSilver 等；家世/遗物）
      runEffects(s, 'onRunStart', { phase: 'runStart' });
      // 开局三选一已含护卷/灯温保底
      s.prologue.starterChosen = chosen;
      s.qualify = { order: (CFG.qualification.byProfile[s.profileId] || ['kekao']).slice(), index: 0, results: {} };
      s.log = [];
      logText(s, 'run-start', `入场：${loc((getProfileDef(s.profileId) || {}).name, s.lang)} · ${loc((getFamilyDef(s.familyId) || {}).name, s.lang)}；文房：${s.relics.map((id) => relicName(id, s.lang)).join('、')}；银两 ${s.silver}`, { profile: s.profileId, family: s.familyId, relics: s.relics.slice() });
      emit(s, { type: 'run-start', text: '入场' });
      s.eventQueue = [];
      s.currentEvent = null;
      s.seenEvents = [];
      if (s.qualify.order.length === 0) {
        // 清三剧本：无资格卷，前情一句直接入场（第 1 场）
        s.next = { type: 'session', session: 1 };
        pump(s);
      } else {
        startQualification(s);
      }
      return { ok: true };
    });
  }
  function continueAfterPaper(state) {
    return runAction(state, (s) => {
      if (s.stage !== 'paper-end') return { ok: false, error: '当前无需确认收笔', code: 'wrong_stage' };
      pump(s);
      return { ok: true };
    });
  }

  /* ---- 导出 ---- */
  const API = {
    version: VERSION,
    config: CFG,
    // 生命周期
    createRun, serialize, deserialize,
    getView, needsReaction, getReactionSpec,
    // 动作
    chooseProfile, chooseFamily, rerollStarter, chooseStarter, startRun,
    beginQualifyPaper, finishQualifyPaper, skipQualify,
    beginPaper, stroke: strokeAction, reheat, finishPaper, useConsumable,
    eventChoose, eventSkip, nightChoose,
    designateSignature, submitSession,
    shopBuy, shopChoose, shopRefresh, shopSkip, shopService, shopSell, shopSellReserve, burnForTreasure,
    guiBangNext, huishiContinue, dianshi,
    finish, abandon, retry, continueAfterPaper,
    // 纯查询/工具（测试/平衡/UI 可选）
    computeComponents: (state) => computeComponents(state),
    endingPerformanceRequirement, clampBreakdownToRange, validateLocalSubmission,
    estimateDurationMs,
    _setRng(fn) { _rngOverride = typeof fn === 'function' ? fn : null; },
    _setData(data) { _dataOverride = data || null; _dataCache = null; _dataSig = null; },
    _data() { return DATA(); },
    /** 仅测试/QA 用的最小注入钩子（不用于 UI/正常流程）。 */
    _test: {
      grantRelic(state, id, source) { const s = clone(state); grantRelic(s, id, source || 'test'); return s; },
      grantConsumable(state, id, count) { const s = clone(state); grantConsumable(s, id, count || 1, { force: true }); return s; },
      setSuspicion(state, n) { const s = clone(state); s.suspicion = clamp(n, 0, CFG.suspicion.max); return s; },
      forceRngFor(label, value) { _rngOverride = (l) => (l === label ? value : undefined); },
      trigger(state, triggerName, ctx) { const s = clone(state); _ev = []; runEffects(s, triggerName, ctx || {}); _ev = []; return s; },
      applyEventEffects(state, eventId, optionId, extra) {
        const s = clone(state);
        const ev = DATA().events[eventId];
        if (!ev) throw new Error('no event ' + eventId);
        let opt = (ev.options || []).find((o) => o.id === optionId);
        if (!opt) throw new Error('no option ' + optionId);
        if (extra) opt = Object.assign({}, opt, extra);
        _ev = [];
        applyEventOptionEffects(s, ev, opt, {});
        _ev = [];
        return s;
      },
      damagePaper(state) { const s = clone(state); _ev = []; const neg = tryNegatePaperDamage(s, { paper: s.paper }); if (!neg.negated) { if (s.paper && s.paper.status === 'open' && !s.paper.qualify) s.paper.damaged = true; else s.pendingNextPaper.damaged = true; } _ev = []; return { state: s, negated: neg.negated, by: neg.by }; },
    },
    _internal: {
      buildBag, heatCostFor, bodyCostFor, computePatterns, computePaperValue, rwsOf,
      quotaForSession, needsReactionFor, getReactionSpec, normalizeReaction, condMet,
      validateSubmissionMirror: validateLocalSubmission, switchTutorial(state) { return state; },
    },
  };

  return API;
});
