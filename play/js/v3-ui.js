/* ============================================================================
 * 《科举模拟 / KEJU SIMULATOR》V3「灯下铸卷」 — v3-ui.js
 * Owner: ui-lead. Pure renderer: takes `ctx` (normalized view + UI state) and
 * returns HTML strings. No game rules live here — every number comes from the
 * engine view (or, during UI development, the mock engine in v3-main.js).
 *
 * Exports (window.KJ3UI):
 *   setLang(lang), getLang(), T(zh,en), L(value), TV(...)
 *   screen(ctx)      -> screen HTML (title / prologue / game stages)
 *   modal(ctx)       -> modal layer HTML (settings/help/tutorial/codex/board/share/log/relic/replay/confirm)
 *   overlay(ctx)     -> persistent overlays (pause, reaction placeholder, busy)
 *   bandLabel, slipMeta, num, pct, signed, endingMeta, linesFor, endingRange ...
 * ========================================================================== */
(function (root) {
  'use strict';

  var lang = 'zh';
  var UI = {};

  /* ======================================================================
   * 0. i18n + utilities
   * ==================================================================== */
  UI.setLang = function (l) {
    lang = l === 'en' ? 'en' : 'zh';
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
    }
    return lang;
  };
  UI.getLang = function () { return lang; };

  function overrideTable() {
    if (lang === 'en') {
      var e = root.KJ3En;
      if (e && typeof e === 'object') return e;
      var d = root.KJ3Data;
      if (d && d.strings_en && typeof d.strings_en === 'object') return d.strings_en;
      return null;
    }
    var s = root.KJ3Strings;
    if (s && typeof s === 'object') return s;
    var d2 = root.KJ3Data;
    if (d2 && d2.strings && typeof d2.strings === 'object') return d2.strings;
    return null;
  }

  /** T(zh, en): language switch. `zh` doubles as an override key for strings.js/en.js. */
  function T(zh, en) {
    var key = lang === 'en' ? en : zh;
    var tbl = overrideTable();
    var out;
    if (tbl && typeof tbl[zh] === 'string' && tbl[zh]) out = tbl[zh];
    else if (tbl && typeof tbl[key] === 'string' && tbl[key]) out = tbl[key];
    else out = key;
    try { return polish(out); } catch (e) { return out; }
  }
  function TV(zh, en, vars) {
    return T(zh, en).replace(/\{(\w+)\}/g, function (_, k) { return vars && vars[k] != null ? String(vars[k]) : ''; });
  }
  UI.T = T; UI.TV = TV;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  UI.esc = esc;

  /** Resolve an in-app asset path against the page URL (inline `url()` inside CSS custom properties
   *  resolves against the stylesheet in some engines, so always hand CSS absolute URLs). */
  function asset(p) {
    if (!p) return '';
    try {
      if (/^(?:https?:|data:|blob:)/.test(p)) return p;
      var base = (typeof document !== 'undefined' && document.baseURI) || (typeof location !== 'undefined' ? location.href : '');
      return new URL(p, base).href;
    } catch (e) { return p; }
  }
  UI.asset = asset;

  /** Polish raw event ids that leak from data rules (e.g. "heat/water-short 事件权重 ×2"). */
  var TERM_MAP = {
    'heat/water-short': ['酷热/缺水', 'heat / water shortage'],
    'guanjie-temptation': ['关节诱惑', 'back-door temptation'],
    'kechang-an-rumor': ['科场案传闻', 'scandal rumours'],
    'kaoguan-rumor': ['主考传闻', 'examiner rumours'],
    'rain-leak': ['瓦漏', 'roof leak'], 'rain-exit': ['出场遇雨', 'rain at the exit'],
    'paper-call': ['催卷', 'the paper call'], 'mid-autumn': ['中秋', 'Mid-Autumn'],
    'letter-home': ['家书', 'letters from home'], 'family-pawn': ['典当', 'pawning'],
    'cold-night': ['夜凉', 'cold night'], 'food-fire': ['干粮/小炉', 'rations & stoves'],
    'bad-cell': ['臭号', 'foul cell'], 'water-short': ['缺水', 'water shortage'],
    'mosquito': ['蚊虫', 'mosquitoes'],
    // Internal ending/mechanic ids → player-facing names (P1 polish; never show kebab ids in prose)
    'huishi-fail': ['会试落第', 'failed the metropolitan exam'],
    'xiangshi-fail': ['榜外·乡试落第', 'outside the list'],
    'juren-silence': ['止步·举人', 'stopped as juren'],
    'kekao-fail': ['科考止步', 'stopped at the qualifying test'],
    'tongshi-fail': ['未入号舍', 'stopped at entry'],
    'collapse-body': ['病倒号舍', 'collapse in the cell'],
    'collapse-mind': ['心神耗尽', 'mind exhausted'],
    'paper-unfinished': ['卷未完成', 'paper unfinished'],
    'kechang-an': ['科场案', 'examination scandal'],
    'GAME-CONVENTION': ['游戏约定', 'game convention'],
    'zhuangyuan': ['状元', 'zhuangyuan'], 'yijia': ['一甲', 'yijia'], 'jinshi': ['进士', 'jinshi'],
    'R_ws': ['文思倍率', 'surge multiplier']
  };
  var TERM_KEYS = Object.keys(TERM_MAP).sort(function (a, b) { return b.length - a.length; });
  function polish(str) {
    if (!str || typeof str !== 'string') return str;
    var out = str;
    for (var i = 0; i < TERM_KEYS.length; i++) {
      var k = TERM_KEYS[i];
      if (out.indexOf(k) < 0) continue;
      out = out.split(k).join(lang === 'en' ? TERM_MAP[k][1] : TERM_MAP[k][0]);
    }
    // Strip markdown backticks around ids/terms; keep the humanized text only.
    out = out.replace(/`([^`]+)`/g, '$1').replace(/`/g, '');
    return out;
  }
  /** L(value): localize a string / {zh,en} / array / object with .text. */
  function L(v) {
    if (v == null) return '';
    if (typeof v === 'string') return polish(v);
    if (typeof v === 'number' || typeof v === 'boolean') return String(v);
    if (Array.isArray(v)) return v.map(L).filter(Boolean).join(lang === 'en' ? ' · ' : ' · ');
    if (typeof v === 'object') {
      var x = v[lang];
      if (x == null) x = v.zh;
      if (x == null) x = v.en;
      if (x == null) x = v.text;
      if (x == null) x = v.label;
      if (x == null) return '';
      return typeof x === 'object' ? L(x) : String(x);
    }
    return String(v);
  }
  UI.L = L;

  /** Historical-scope labels (data keeps `history.label` as a ZH string; map to EN here). */
  var HIST_LABEL_MAP = {
    '有据': ['有据', 'Documented'],
    '合理推演': ['合理推演', 'Reasoned reconstruction'],
    '游戏化': ['游戏化', 'Game convention'],
    '史料沉默': ['史料沉默', 'Record silent'],
    '待核': ['待核', 'Pending verification'],
    '民俗待核': ['民俗待核', 'Folklore, unverified'],
    '有据参照': ['有据参照', 'Documented context'],
    '制度剧本': ['制度剧本', 'Institutional script']
  };
  function histLabelText(v) {
    if (v == null) return '';
    if (typeof v === 'object') return L(v);
    var s = String(v);
    if (HIST_LABEL_MAP[s]) return T(HIST_LABEL_MAP[s][0], HIST_LABEL_MAP[s][1]);
    var dl = D().labels && D().labels.history && D().labels.history[s];
    if (dl) return L(dl);
    return L(s);
  }
  function colon() { return lang === 'en' ? ': ' : '：'; }
  UI.histLabelText = histLabelText;

  function num(n, d) {
    var x = Number(n);
    if (!isFinite(x)) return '—';
    if (d != null) {
      var p = Math.pow(10, d);
      return (Math.round(x * p) / p).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
    }
    return Math.round(x).toLocaleString('en-US');
  }
  function pct(x) {
    var n = Number(x);
    if (!isFinite(n)) return '—';
    return (n * 100).toFixed(1) + '%';
  }
  function signed(n) {
    var x = Number(n) || 0;
    if (x > 0) return '+' + num(x);
    if (x < 0) return '−' + num(-x);
    return '0';
  }
  function mult(r) {
    var x = Number(r);
    if (!isFinite(x)) return '×—';
    return '×' + (Math.round(x * 1000) / 1000);
  }
  function clock(ms) {
    var s = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
    var m = Math.floor(s / 60), r = s % 60;
    return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
  }
  /** Accept both `{zh,en}` and already-localized strings. */
  function pick(v) { return L(v); }
  UI.num = num; UI.pct = pct; UI.signed = signed; UI.mult = mult; UI.clock = clock;

  /* ======================================================================
   * 1. Fallback content (used only when data files / fields are missing)
   * ==================================================================== */
  var FB = {};

  FB.profiles = [
    { id: 'ming-wanli', order: 1, name: { zh: '明万历 · 全国平均', en: 'Wanli Ming · National' }, short: { zh: '明万历', en: 'Wanli Ming' },
      tagline: { zh: '五门全开，会试压卷', en: 'All gates open; the capital awaits' },
      summary: { zh: '唯一走完乡试—会试—殿试的史实基准；乡试前有科考资格卷。', en: 'The one full provincial–metropolitan–palace run, with a qualifying paper first.' },
      mechanics: [{ zh: '科考资格卷：1 卷 3 笔，卷阶 ≥1 过', en: 'Qualifying paper: 3 strokes, tier ≥1 to pass' }, { zh: '乡试后可赴京会试（8.6% 仅作史料参照）', en: 'May go to the capital (8.6% is historical context only)' }],
      ref: { zh: '明乡试实际平均约 3.1%–3.95%（时段平均）', en: 'Ming provincial average c. 3.1%–3.95% (period averages)' },
      difficulty: 2, fixedRelicId: 'songyan-mo', line: 660 },
    { id: 'qing-qianlong-shandong', order: 2, name: { zh: '清乾隆二十四年 · 山东', en: 'Qianlong 24 · Shandong' }, short: { zh: '乾隆山东', en: 'Qianlong Shandong' },
      tagline: { zh: '未时交卷 · 秋凉', en: 'Deadline at wei hour; autumn cold' },
      summary: { zh: '每卷少一笔；秋凉与干粮事件更重，不设给烛。', en: 'One stroke fewer per paper; cold and rations weigh more; no night candles.' },
      mechanics: [{ zh: '每卷 7 笔（−1）', en: '7 strokes per paper (−1)' }, { zh: '秋凉 / 小炉事件权重 ×1.5；不设给烛', en: 'Cold & stove events ×1.5; no candles issued' }],
      ref: { zh: '1759 年山东乡试：4,800 人取 69 人，约 1.4%（单省单年）', en: 'Shandong 1759: 4,800 candidates, 69 passes, c. 1.4% (one province, one year)' },
      difficulty: 4, fixedRelicId: 'tong-shoulu', line: 690 },
    { id: 'qing-qianlong-jiangnan', order: 3, name: { zh: '清乾隆三年 · 江南', en: 'Qianlong 3 · Jiangnan' }, short: { zh: '乾隆江南', en: 'Qianlong Jiangnan' },
      tagline: { zh: '给烛 · 秋老虎', en: 'Candles issued; the autumn tiger' },
      summary: { zh: '文思窗口多一笔助笔；湿热消耗大，起手体力 −2。', en: 'One extra surge stroke; heat drains the body (−2 per paper).' },
      mechanics: [{ zh: '给烛：文思窗口 +1 助笔（3→4）', en: 'Candles issued: surge window +1 stroke (3→4)' }, { zh: '每卷起手体力 −2；湿热事件权重 ×1.5–2', en: '−2 body at paper start; heat/humidity events ×1.5–2' }],
      ref: { zh: '1738 年江南乡试：17,000 人取 126 人，约 0.7%（苏皖合闱，单考区单年）', en: 'Jiangnan 1738: 17,000 candidates, 126 passes, c. 0.7% (Jiangsu–Anhui joint region, one year)' },
      difficulty: 5, fixedRelicId: 'beiyong-zhu', line: 745 },
    { id: 'qing-daoguang-zhejiang', order: 4, name: { zh: '清道光 · 浙江', en: 'Daoguang Qing · Zhejiang' }, short: { zh: '道光浙江', en: 'Daoguang Zhejiang' },
      tagline: { zh: '林则徐监试 · 三候', en: 'Lin Zexu monitors; three weather turns' },
      summary: { zh: '主打磨剧本：场 1 秋老虎、场 2 夜凉、场 3 雨夜；中秋加饼，搜检严。', en: 'The flagship script: heat, cold, then rain; a mid-autumn mooncake; strict search.' },
      mechanics: [{ zh: '三候：场 1 秋老虎 / 场 2 夜凉 / 场 3 雨夜', en: 'Three turns: heat, cold, rain across the three sessions' }, { zh: '搜检严：禁物被查率 ×1.5；中秋加饼', en: 'Strict search: forbidden catch rate ×1.5; mid-autumn mooncake' }],
      ref: { zh: '约 0.94%——道光浙江乡试解额 94 名，按约一万人估算（估算，非实录应试人数、非全国平均、非个人概率）', en: 'c. 0.94% — 94 Zhejiang places on an assumed 10,000 candidates (an estimate; not an actual count, not a national average, not personal odds)' },
      difficulty: 3, fixedRelicId: 'youzhi', line: 730, featured: true }
  ];

  FB.families = [
    { id: 'commoner', name: { zh: '平民 · 寒素', en: 'Commoner · Plain Household' }, short: { zh: '平民', en: 'Commoner' }, silver: 6, body: 76, mind: 76,
      heirloom: { zh: '母亲家书', en: "Mother's Letter" }, consumables: [],
      perk: { zh: '寒素：每卷首次添烛免银两（仍耗体力 2）', en: 'Plain living: first reheat each paper costs no silver (still 2 body)' },
      risk: { zh: '起步银两最少、身心最低；无师承与家传器物', en: 'Least silver, lowest body/mind; no teachers or heirlooms' },
      note: { zh: '你带着母亲的家书、几块碎银和一口袋干粮入场；灯烛钱能省则省，稳着写。', en: 'You enter with your mother’s letter, a few pieces of silver and a pouch of dry rations. Save the candle money; write steady.' } },
    { id: 'gentry', name: { zh: '士绅 · 书香', en: 'Gentry · Scholarly House' }, short: { zh: '士绅', en: 'Gentry' }, silver: 11, body: 78, mind: 78,
      heirloom: { zh: '师传批语', en: "Teacher's Marginalia" }, consumables: [{ zh: '定神丸 ×1', en: 'Calming Pill ×1' }],
      perk: { zh: '师友：主考情报“打听”免费', en: 'Mentors: examiner intelligence is free' },
      risk: { zh: '无额外负面，但资源中规中矩，需自己找 build 方向', en: 'No penalty, but middling resources; find your own build' },
      note: { zh: '你带着老师批过的旧稿、一丸定神药入场；考前的风声，你听得比别人清楚些。', en: 'You enter with a teacher-annotated draft and a calming pill; rumours reach you a little earlier than others.' } },
    { id: 'official', name: { zh: '官宦 · 门第', en: 'Official · Established House' }, short: { zh: '官宦', en: 'Official' }, silver: 18, body: 80, mind: 82,
      heirloom: { zh: '家传端砚', en: 'Heirloom Duan Inkstone' }, consumables: [{ zh: '安神香 ×1', en: 'Calming Incense ×1' }],
      perk: { zh: '门第：银两多 + 传家宝 + 消耗品；打听免费', en: 'Standing: more silver, an heirloom and a consumable; free intelligence' },
      risk: { zh: '门第之累：场末未达场额额外心神 −4；更易被“门路”找上门', en: 'Weight of a name: −4 extra mind when short; more “back roads” find you' },
      note: { zh: '你带着家传的端砚、一丸安神香和更厚的盘缠入场；但盯着你的人，也更多。', en: 'You enter with the family Duan inkstone, a calming incense and a heavier purse—but more eyes are on you.' } }
  ];

  FB.endings = {
    'tongshi-fail': { id: 'tongshi-fail', seal: '止', name: { zh: '童试止步', en: 'Stopped at the Entry Gate' }, subtitle: { zh: 'Stopped at the Entry Gate', en: '童试止步' }, tagline: { zh: '第一道门，就停在这里。', en: 'The first gate is where it stops.' },
      body: { zh: '你没能跨过入场的第一道资格。这不是“概率”判了你——本作里资格卷是游戏化前情；历史上童试并无全国统一录取率，而洪秀全四次童试未中，终生为童生。', en: 'You did not clear the first qualifying gate. No probability judged you—the qualifying paper is a game convention; historically no national pass rate survives for the entry test, and Hong Xiuquan failed it four times.' },
      ref094: false, bonus: 10, historyText: { zh: '童试无全国统一录取率；明中后期生员约 25–50 万（郭培贵 2006）。洪秀全约 1830–1843 年四次赴广州应童试（府试）未中生员，终生为童生——是童试，不是乡试。', en: 'No national pass rate survives for the entry gate; Ming shengyuan numbered roughly 250,000–500,000 (Guo Peigui 2006). Hong Xiuquan sat the entry prefectural test in Guangzhou four times (c. 1830–1843) without becoming a shengyuan—the entry test, not the provincial examination.' } },
    'kekao-fail': { id: 'kekao-fail', seal: '止', name: { zh: '科考止步', en: 'Stopped at the Qualifying Test' }, subtitle: { zh: 'Stopped at the Qualifying Test', en: '科考止步' }, tagline: { zh: '有生员之名，无乡试之票。', en: 'A licentiate’s name, no ticket to the provincial hall.' },
      body: { zh: '科考是乡试的资格考。你停在了这张资格卷上——或入场时被查出违禁。科考为游戏化前情；明约 10% 是时段估算，清代无可靠统计。', en: 'The qualifying test screened for the provincial hall. You stopped at this paper—or were caught at the gate. The test is a game convention; the Ming figure of c. 10% is a period estimate, and the Qing record is silent.' },
      ref094: false, bonus: 20, historyText: { zh: '科考是乡试资格考；明约 10%（8%–11%，郭培贵估算，时段平均）；清代无可靠统计。', en: 'The qualifying test screened for the provincial hall; the Ming figure of c. 10% (8–11%, Guo Peigui’s estimate) is a period average; the Qing has no reliable figure.' } },
    'collapse-body': { id: 'collapse-body', seal: '病', name: { zh: '病倒号舍', en: 'Collapse in the Cell' }, subtitle: { zh: 'Collapse in the Cell', en: '病倒号舍' }, tagline: { zh: '身体先于卷子垮了。', en: 'The body gave way before the paper did.' },
      body: { zh: '号舍窄小、湿热交蒸，九天六夜考的不仅是学问。巡场把你扶了出去，烛还亮着，卷子停在半途。这不是“太弱”——号舍条件与病者扶出有据，体力阈值是游戏化。', en: 'The cells were cramped, damp or scorching; nine days and six nights test more than learning. The patrol helped you out; the candle still burned. This is not weakness—cell conditions and candidates helped out are documented; the threshold is a game convention.' },
      ref094: false, bonus: 15, historyText: { zh: '道光二年（1822）林则徐《壬午日记》记“士子病者数人，于今晨扶出”；号舍约 1.3–1.4 平方米，湿热、秋雨、夜凉与饮食皆可致病。不编病名、不写死亡。', en: 'Lin Zexu’s 1822 diary records several candidates taken ill and helped out that morning; cells were about 1.3–1.4 m², with heat, rain, cold and food all taking a toll. No disease is named and no death is invented.' } },
    'collapse-mind': { id: 'collapse-mind', seal: '心', name: { zh: '心神耗尽', en: 'Mind Exhausted' }, subtitle: { zh: 'Mind Exhausted', en: '心神耗尽' }, tagline: { zh: '人还在号舍，心已离场。', en: 'The body stays; the mind has left.' },
      body: { zh: '更鼓、邻号、巡场、连绵的夜——人的心神有极限。你还在号舍里，却已写不下去。蒲松龄写过考生从入场到落第的“七似”，那是记述，不是统计；本作不污名化精神健康。', en: 'Watch drums, neighbours, patrols, endless nights—the mind has limits. You are still in the cell but cannot go on. Pu Songling wrote seven likenesses of a candidate from gate to failure; testimony, not statistics. No stigma is attached to mental health.' },
      ref094: false, bonus: 15, historyText: { zh: '蒲松龄《聊斋志异·王子安》写“秀才入闱，有七似焉”；缪莲仙诗写更鼓、失眠与盼榜。文学与记述有据，不是统计。', en: 'Pu Songling’s “Prince An” in Liaozhai Zhiyi describes seven likenesses of a candidate; Miao Lianxian’s poems record watch drums and sleeplessness. Testimony, not statistics.' } },
    'paper-unfinished': { id: 'paper-unfinished', seal: '残', name: { zh: '卷未完成', en: 'The Paper Stops Halfway' }, subtitle: { zh: 'The Paper Stops Halfway', en: '卷未完成' }, tagline: { zh: '没有写完的卷子，不会成为朱卷。', en: 'An unfinished paper never becomes a vermilion copy.' },
      body: { zh: '你的卷子停在半途。它没有成为朱卷，却仍是你九天六夜的证据。历史上，贴出、曳白、不完卷与受卷核对都有记载；本作的完卷线是游戏化约定。', en: 'Your paper stopped halfway. It never became a vermilion copy—still, it is the evidence of your nine days. Posting-out, blank and unfinished papers, and receiving checks are documented; the completion line here is a game convention.' },
      ref094: false, bonus: 25, historyText: { zh: '道光二年浙江首场贴出 18 名，皆曳白不完；二场贴出 7 名、三场 15 名。受卷核对越幅、曳白、漏写、污卷、挖补。', en: 'In Zhejiang, 1822, 18 were posted out after the first session with blank or unfinished papers; 7 after the second and 15 after the third. Receiving clerks checked for overrunning, blanks, omissions, blots and alterations.' } },
    'xiangshi-fail': { id: 'xiangshi-fail', seal: '外', name: { zh: '榜外 · 乡试落第', en: 'Outside the List' }, subtitle: { zh: 'Outside the List', en: '榜外 · 乡试落第' }, tagline: { zh: '榜上无名，榜外有名字。', en: 'No name on the list. A name beyond it.' },
      body: { zh: '你写完了三场；榜上没有你的名字。本考区的历史参照只是背景——它不是你的概率，也不是你九天六夜的判决。落第不是你的全部，榜外还有另一张名单。', en: 'You finished all three sessions; your name is not on the list. Your region’s historical reference is context only—not your odds, not a verdict on your nine days. Failure is not the whole of you; there is another roll beyond the list.' },
      ref094: true, bonus: 40, historyText: { zh: '落第是常态：乡试录取极窄。各考区参照率均为个案或估算（见上方历史参照窗）；落榜结果由表现分与中举线决定，为游戏化；查卷制度有据。', en: 'Failure was the norm: provincial gates were narrow. Regional rates are cases or estimates (see the reference window above); the outcome is decided by performance against the pass line, a game convention; inspecting returned papers is documented.' } },
    'juren-silence': { id: 'juren-silence', seal: '举', name: { zh: '举人 · 止步', en: 'Juren — Stopped, or the Record Falls Silent' }, subtitle: { zh: 'Juren — Stopped, or the Record Falls Silent', en: '举人 · 止步' }, tagline: { zh: '名字在榜上；再往前，史料沉默。', en: 'A name on the list; beyond it, the record falls silent.' },
      body: { zh: '你中了举。名字在桂榜上，鹿鸣宴的灯为你亮过。再往前是会试——明有 8.6% 的时段平均可作参照，清代会试无可靠统计，本作不编。止步不是失败：举人已是一种身份与出路。', en: 'You passed the provincial examination. Your name is on the list; the Deer Cry Banquet lit its lanterns for you. Beyond lies the metropolitan gate—Ming averages of c. 8.6% offer context, while the Qing record is silent and we invent nothing. Stopping is not failure: a juren is already a standing and a way forward.' },
      ref094: true, bonus: 65, historyText: { zh: '举人制度、鹿鸣宴、牌坊银与公车盘费有据；清代会试无可靠统计（史料沉默）；左宗棠三次会试不第，以举人身份入仕。举人不是进士。', en: 'The juren institution, Deer Cry Banquet, arch silver and travel allowances are documented; no reliable Qing metropolitan statistic survives (the record is silent); Zuo Zongtang failed the metropolitan examination three times and entered office as a juren. A juren is not a jinshi.' } },
    'huishi-fail': { id: 'huishi-fail', seal: '举', name: { zh: '会试落第 · 仍是举人', en: 'Failed the Metropolitan — Still a Juren' }, subtitle: { zh: 'Failed the Metropolitan — Still a Juren', en: '会试落第 · 仍是举人' }, tagline: { zh: '会试榜上无名，仍是举人。', en: 'No name on the metropolitan list; still a juren.' },
      body: { zh: '你赴了京，春寒里等杏榜，榜上没有你的名字。但你不是回到原点：你仍是举人。明会试约 8.6% 是时段平均；清代会试无可靠统计，赴京段为制度剧本与游戏化判定。', en: 'You went to the capital and waited for the apricot list in the spring cold; your name was not on it. But you are not back where you started: you are still a juren. The Ming metropolitan average of c. 8.6% is a period figure; the Qing record is silent, and the capital stretch is an institutional script with game checks.' },
      ref094: true, bonus: 65, historyText: { zh: '明会试约 8.6%（洪武—万历中平均，郭培贵 2006，时段平均非单科）；清代无可靠统计；左宗棠三次会试不第；黄巢《资治通鉴》“屡举进士不第”为唐制对照，不简化因果。', en: 'Ming metropolitan average c. 8.6% (Hongwu–mid-Wanli, Guo Peigui 2006; a period average, not one sitting); the Qing record is silent; Zuo Zongtang failed three times; Huang Chao’s “repeatedly failed the jinshi” is a Tang comparison, not a simple causal line.' } },
    'jinshi': { id: 'jinshi', seal: '进', name: { zh: '进士', en: 'Jinshi' }, subtitle: { zh: 'Jinshi', en: '进士' }, tagline: { zh: '第五道门不是淘汰，是定级。', en: 'The fifth gate is not elimination; it is ranking.' },
      body: { zh: '你成了贡士，殿试不黜落、只排名——你已是进士。三甲赐同进士出身，二甲赐进士出身。金榜给了你一个刻度，却没有替你写完后面的路；进士不等于高官，也不等于人生巅峰。', en: 'You became a gongshi; at the palace examination no one is eliminated, only ranked—you are a jinshi now. The third class receives the same jinshi standing, the second a higher one. The list gave you a mark; it did not write the rest of your road. A jinshi is neither a guaranteed high office nor the summit of a life.' },
      ref094: false, bonus: 85, historyText: { zh: '殿试不黜落、只排名（1057 年起，明清沿之）；二甲赐进士出身、三甲赐同进士出身；吴祖椿 1877 年二甲 27 名。清三剧本为制度剧本与游戏化判定。', en: 'The palace examination ranked without eliminating (from 1057, continued through Ming and Qing); second class received jinshi standing, third class the same standing in a lower order; Wu Zuchun placed 27th in the second class in 1877. The Qing stretch is an institutional script.' } },
    'yijia': { id: 'yijia', seal: '一甲', name: { zh: '一甲 · 榜眼/探花', en: 'First Class — Bangyan or Tanhua' }, subtitle: { zh: 'First Class — Bangyan or Tanhua', en: '一甲 · 榜眼/探花' }, tagline: { zh: '一甲三名，名字被念出来。', en: 'First class of three — your name is read aloud.' },
      body: { zh: '一甲三名，你的名字在传胪大典上被念出来。这是被放大的个体，不是统计样本；本作不设“一甲率”，清三剧本为制度剧本。商辂、文天祥、张謇、刘春霖——金榜给了他们最高的刻度，却没有替他们写好之后的路。', en: 'One of the first three; your name is read aloud at the proclamation. This is an amplified individual, not a statistical sample—no “first-class rate” is set here, and the Qing stretch is an institutional script. Shang Lu, Wen Tianxiang, Zhang Jian, Liu Chunlin: the list gave them its highest mark; it did not script what followed.' },
      ref094: false, bonus: 100, historyText: { zh: '一甲三名（状元、榜眼、探花）有据；殿试只排名；不设“一甲概率”；清 profile 为制度剧本。', en: 'The first class of three (zhuangyuan, bangyan, tanhua) is documented; the palace examination ranked without eliminating; no “first-class probability” is set; the Qing profiles are institutional scripts.' } },
    'zhuangyuan': { id: 'zhuangyuan', seal: '状元', name: { zh: '状元', en: 'Zhuangyuan' }, subtitle: { zh: 'Zhuangyuan', en: '状元' }, tagline: { zh: '金榜最高处，也只是起点。', en: 'The summit of the list is only a start.' },
      body: { zh: '殿试一甲第一名——状元。金榜给了你最高的刻度，却没有替你写后面的路。这是被放大的个体，不是统计样本；状元不是抽签的结果，而是被游戏化放大的排名。', en: 'First place in the first class—zhuangyuan. The list gave you its highest mark; it did not write the road after. This is an amplified individual, not a statistical sample; zhuangyuan is not a lottery draw but a ranking amplified by the game.' },
      ref094: false, bonus: 100, historyText: { zh: '文天祥 1256 年状元，宋末起兵抗元；商辂 1445 年连中三元（旧史称明代唯一，并提黄观 1390/1391）；张謇 1894 年状元；刘春霖 1904 年甲辰科状元，中国最后一位状元，一年后科举废止；1904 年大金榜 1636 厘米、纵 86 厘米，2005 年入选《世界记忆名录》。', en: 'Wen Tianxiang, zhuangyuan 1256, raised troops against the Yuan; Shang Lu took first in all three in 1445 (called the only Ming man to do so, with Huang Guan 1390/1391 also noted); Zhang Jian, zhuangyuan 1894; Liu Chunlin, zhuangyuan 1904, the last in Chinese history—the examination was abolished a year later. The 1904 Golden List, 1636 × 86 cm, entered the Memory of the World Register in 2005.' } }
  };

  /** 5-slip fallback metadata (used if data/tickets is missing). */
  FB.slips = {
    break: { key: 'break', name: { zh: '破卷', en: 'Ruined' }, short: { zh: '破', en: 'Ruin' }, glyph: '●', tone: 'break' },
    damage: { key: 'damage', name: { zh: '败笔', en: 'Flawed' }, short: { zh: '败', en: 'Flaw' }, glyph: '╲', tone: 'damage' },
    hold: { key: 'hold', name: { zh: '平笔', en: 'Plain' }, short: { zh: '平', en: 'Plain' }, glyph: '—', tone: 'hold' },
    success: { key: 'success', name: { zh: '佳笔', en: 'Fine' }, short: { zh: '佳', en: 'Fine' }, glyph: '○', tone: 'success' },
    great: { key: 'great', name: { zh: '神来之笔', en: 'Inspired' }, short: { zh: '神', en: 'Inspired' }, glyph: '◎', tone: 'great' }
  };
  var SLIP_ORDER = ['break', 'damage', 'hold', 'success', 'great'];

  /** People cards fallback (verified facts; mirrors V2 content). Keys match ending `people` when provided. */
  FB.people = {
    hongxiuquan: { seal: '外', kind: 'outside', name: { zh: '洪秀全', en: 'Hong Xiuquan' }, era: { zh: '清 · 1814–1864', en: 'Qing · 1814–1864' }, role: { zh: '太平天国运动领袖', en: 'Leader of the Taiping movement' },
      story: { zh: '约 1830 年至 1843 年，他四次赴广州应童试（府试），都没有考中生员，终生为童生。落榜只是他漫长道路上的一个节点；而且——他落的是童试，不是乡试。', en: 'Between about 1830 and 1843 he went to Guangzhou four times to sit the entry-level prefectural test, never became a shengyuan, and remained a tongsheng all his life. Failure was one node in a long road—and it was the entry test he failed, not the provincial examination.' } },
    pusongling: { seal: '外', kind: 'outside', name: { zh: '蒲松龄', en: 'Pu Songling' }, era: { zh: '清 · 1640–1715', en: 'Qing · 1640–1715' }, role: { zh: '小说家 · 《聊斋志异》作者', en: 'Novelist; author of Liaozhai Zhiyi' },
      story: { zh: '十九岁在县、府、道试名列第一；此后屡试不第；七十一岁循例成为岁贡生。考场没有给他举人的名分，他却在《聊斋志异》里写下另一份名单，又借《王子安》把考生入场到落第的七种神情写得比任何统计都细。', en: 'At nineteen he placed first in the county, prefectural and circuit tests; afterwards he failed the higher examinations again and again, becoming a gongsheng under the regular rule only at seventy-one. The hall gave him no juren’s name; in Liaozhai Zhiyi he wrote another list, and in “Prince An” seven likenesses of a candidate from gate to failure.' } },
    xuwei: { seal: '外', kind: 'outside', name: { zh: '徐渭', en: 'Xu Wei' }, era: { zh: '明 · 1521–1593', en: 'Ming · 1521–1593' }, role: { zh: '书画家、诗人 · 幕僚', en: 'Painter, calligrapher, poet; adviser' },
      story: { zh: '袁宏道《徐文长传》说他“然数奇，屡试辄蹶”——屡应乡试不第，后来入胡宗宪幕。考场没有收下他，后世却把他写进了另一部艺术史；这不是“落第就一定能成就艺术”的保证。', en: 'Yuan Hongdao’s “Biography of Xu Wenchang” says his luck was poor and he stumbled at every examination: he failed the provincial examination repeatedly, then served on Hu Zongxian’s staff. The hall did not take him in; later ages wrote him into another history—of art. This is no guarantee that failure produces art.' } },
    huangchao: { seal: '外', kind: 'outside', name: { zh: '黄巢', en: 'Huang Chao' }, era: { zh: '唐 · 9 世纪', en: 'Tang · 9th century' }, role: { zh: '唐末起义领袖（唐制 · 非明清五道门）', en: 'Late-Tang rebel leader (Tang institutions, not the Ming–Qing gates)' },
      story: { zh: '《资治通鉴》卷二五二只用六个字记下他的科举经历：“屡举进士不第”，随后是“遂为盗”。唐代进士科不是明清的五道门；落第与起义之间，还隔着唐末的财政、藩镇与灾荒，不是一条简单的因果线。', en: 'The Zizhi Tongjian (juan 252) records his examinations in six Chinese characters—“repeatedly failed the jinshi”—then adds, “and turned to banditry.” The Tang jinshi is not the Ming–Qing gates; between failure and rebellion lay late-Tang finance, warlords and famine—not a simple causal line.' } },
    zuozongtang: { seal: '外', kind: 'outside', name: { zh: '左宗棠', en: 'Zuo Zongtang' }, era: { zh: '清 · 1812–1885', en: 'Qing · 1812–1885' }, role: { zh: '晚清重臣 · 收复新疆、兴办洋务', en: 'Late-Qing statesman; recovered Xinjiang, promoted modern industry' },
      story: { zh: '他三次会试不第，后以举人身份入仕；后来收复新疆、兴办洋务，成为晚清重臣。他中过举人，落第的是会试；左宗棠只有一个，大多数落榜者没有留下名字。', en: 'He failed the metropolitan examination three times and entered office as a juren; he later recovered Xinjiang and promoted modern industry, becoming a leading late-Qing statesman. He had already passed the provincial examination; it was the metropolitan gate he failed. There was only one Zuo Zongtang.' } },
    mengjiao: { seal: '第', kind: 'gold', name: { zh: '孟郊', en: 'Meng Jiao' }, era: { zh: '唐 · 751–814', en: 'Tang · 751–814' }, role: { zh: '进士 · 诗人，《登科后》作者', en: 'Jinshi; poet, author of “After Passing the Examination”' },
      story: { zh: '贞元十二年（796）登进士第，时年四十六；《登科后》传统上认为作于此时：“春风得意马蹄疾，一日看尽长安花”。那是成功者的时间感；但他一生寒素，官位不高——“春风得意”是片刻，不是全部。', en: 'He passed the jinshi in 796 at the age of forty-six; tradition dates “After Passing the Examination” to this moment: “Elated by the spring breeze, my horse’s hooves fly; in a single day I see all of Chang’an’s flowers.” That is the time-sense of success—but he lived plainly and held minor posts all his life. The spring breeze was a moment, not a life.' } },
    zhangjian: { seal: '第', kind: 'gold', name: { zh: '张謇', en: 'Zhang Jian' }, era: { zh: '清–民国 · 1853–1926', en: 'Qing–Republic · 1853–1926' }, role: { zh: '状元 · 实业家、教育家', en: 'Zhuangyuan; industrialist and educator' },
      story: { zh: '光绪二十年（1894）中状元。早年他冒籍如皋应童试，被揭发后几乎破产——冒籍是定例所禁的险路，不是捷径。中状元后，他把大量精力投向实业与教育，成为近代实业家、教育家。', en: 'Zhuangyuan in 1894. As a youth he registered fraudulently in Rugao for the entry tests; exposed, he was nearly ruined—fraudulent registration was a forbidden and dangerous road, never a shortcut. After taking first place he poured much of his energy into industry and education.' } },
    shanglu: { seal: '第', kind: 'gold', name: { zh: '商辂', en: 'Shang Lu' }, era: { zh: '明 · 1414–1486（宣德十年解元，正统十年三元）', en: 'Ming · 1414–1486 (first in the provincial examination 1435; first in all three 1445)' }, role: { zh: '三元及第 · 乡试、会试、殿试皆第一', en: 'First in all three: provincial, metropolitan and palace' },
      story: { zh: '宣德十年（1435）浙江乡试第一，正统十年（1445）会试、殿试皆第一——旧史称“终明之世，三试第一者，辂一人而已”。明代另有黄观三试第一之说（1390 解元，1391 会元、状元），靖难后被除名。金榜给了他最高的刻度，却没有替他写好之后的仕途起落。', en: 'First in the 1435 Zhejiang provincial examination and first in both the 1445 metropolitan and palace examinations—the old histories call him the only man in the Ming to take first in all three. Another Ming figure, Huang Guan, is also said to have done so before being purged after the Jingnan war. The list gave Shang Lu its highest mark; it did not script what followed in office.' } },
    wentianxiang: { seal: '第', kind: 'gold', name: { zh: '文天祥', en: 'Wen Tianxiang' }, era: { zh: '南宋 · 宝祐四年（1256）', en: 'Southern Song · 1256' }, role: { zh: '状元 · 宋末抗元者', en: 'Zhuangyuan; resistance leader' },
      story: { zh: '宝祐四年殿试第一。宋亡之际，他散尽家财起兵抗元，兵败被执，始终不肯降——金榜给了他一个起点，他把它走成了另一种结局。', en: 'First in the 1256 palace examination. When the Song fell, he raised troops against the Yuan at his own expense, was captured, and refused to surrender—the list gave him a starting point; he turned it into a different kind of ending.' } },
    liuchunlin: { seal: '第', kind: 'gold', name: { zh: '刘春霖', en: 'Liu Chunlin' }, era: { zh: '清 · 光绪三十年（1904）', en: 'Qing · examination year 1904' }, role: { zh: '末科状元 · 中国最后一位状元', en: 'Last zhuangyuan in Chinese history' },
      story: { zh: '光绪三十年甲辰科状元，也是中国历史上最后一位状元。一年之后，延续约一千三百年的科举被废止；他的名字，成了金榜的最后一页。', en: 'Zhuangyuan of the 1904 jiachen examination—the last zhuangyuan in Chinese history. A year later the examination, roughly 1,300 years old, was abolished; his name became the last page of the Golden List.' } },
    'blank-page': { seal: '缺', kind: 'blank', name: { zh: '空白页 · 无名者', en: 'The Blank Page' }, era: { zh: '任何一科', en: 'Any sitting' }, role: { zh: '档案里没有留下名字的人', en: 'Those whose names never entered the record' },
      story: { zh: '落榜者的卷子几乎都被时间抹掉了。能读到的朱卷，大多是成功者的档案；《清代朱卷集成》收录的 8,235 份朱卷，是从这条链里留下来的少数。大多数落榜者没有留下名字——空白也是史料。', en: 'The papers of those who failed were largely erased by time. Most surviving vermilion copies are the archives of the successful; the 8,235 copies in Qingdai Zhujuan Jicheng are the few that came down this chain. Most who failed left no name at all—blankness, too, is evidence.' } }
  };
  FB.endingPeople = {
    'tongshi-fail': ['hongxiuquan'], 'kekao-fail': ['blank-page'], 'collapse-body': ['blank-page'], 'collapse-mind': ['blank-page'],
    'paper-unfinished': ['blank-page'], 'xiangshi-fail': ['pusongling', 'xuwei'], 'juren-silence': ['zuozongtang'],
    'huishi-fail': ['zuozongtang', 'huangchao'], 'jinshi': ['mengjiao', 'zhangjian'], 'yijia': ['shanglu', 'wentianxiang'],
    'zhuangyuan': ['wentianxiang', 'liuchunlin']
  };
  FB.endingOrder = ['tongshi-fail', 'kekao-fail', 'collapse-body', 'collapse-mind', 'paper-unfinished', 'xiangshi-fail', 'juren-silence', 'huishi-fail', 'jinshi', 'yijia', 'zhuangyuan'];
  FB.lines = {
    'ming-wanli': { juren: 660, huishi: 730, yijia: 800, zhuangyuan: 825 },
    'qing-qianlong-shandong': { juren: 690, huishi: 760, yijia: 810, zhuangyuan: 835 },
    'qing-daoguang-zhejiang': { juren: 730, huishi: 760, yijia: 810, zhuangyuan: 835 },
    'qing-qianlong-jiangnan': { juren: 745, huishi: 760, yijia: 810, zhuangyuan: 835 }
  };
  FB.scenes = {
    title: ['assets/art/v3/key/key-title-clean.svg', 'assets/art/v3/key/key-title.svg', 'assets/art/v3/scenes/study-night.svg', 'assets/art/cell/cell-night.svg'],
    prologue: ['assets/art/v3/scenes/examination-hall.svg', 'assets/art/cell/cell-dusk.svg', 'assets/art/cell/cell-night.svg'],
    paper: ['assets/art/v3/scenes/study-night.svg', 'assets/art/cell/cell-night.svg'],
    qualify: ['assets/art/v3/scenes/examination-hall.svg', 'assets/art/cell/cell-dusk.svg'],
    event: ['assets/art/v3/scenes/study-night.svg', 'assets/art/cell/cell-night.svg'],
    'session-end': ['assets/art/v3/scenes/study-night.svg', 'assets/art/cell/cell-night.svg'],
    shop: ['assets/art/v3/scenes/shop.svg', 'assets/art/cell/cell-dusk.svg', 'assets/art/cell/cell-day.svg'],
    'gui-bang': ['assets/art/v3/scenes/gui-bang.svg', 'assets/art/cell/cell-dusk.svg'],
    'next-gate': ['assets/art/v3/scenes/gui-bang.svg', 'assets/art/cell/cell-dusk.svg'],
    huishi: ['assets/art/v3/scenes/examination-hall.svg', 'assets/art/cell/cell-day.svg'],
    dianshi: ['assets/art/v3/scenes/dianshi.svg', 'assets/art/cell/cell-day.svg'],
    ending: ['assets/art/v3/key/key-ending-stage.svg', 'assets/art/v3/scenes/ending-ink.svg', 'assets/art/cell/cell-night.svg']
  };

  /* ======================================================================
   * 2. Data access (defensive: real KJ3Data first, fallbacks second)
   * ==================================================================== */
  function D() { return root.KJ3Data || {}; }
  function asArray(v) {
    if (Array.isArray(v)) return v;
    if (v && typeof v === 'object') return Object.keys(v).map(function (k) { var x = v[k]; if (x && typeof x === 'object' && !x.id) x.id = k; return x; });
    return [];
  }
  function lookup(kind, id) {
    if (!id) return null;
    var d = D();
    var fn = d[kind + 'ById'];
    if (typeof fn === 'function') { try { var r = fn(id); if (r) return r; } catch (e) { /* ignore */ } }
    else if (fn && typeof fn === 'object' && fn[id]) return fn[id];
    var alt = d[kind + 'sById'];
    if (alt && typeof alt === 'object' && alt[id]) return alt[id];
    var arr = kind === 'ending' ? (d.endings || d.ending) : (d[kind + 's'] || d[kind]);
    var list = asArray(arr);
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].id === id) return list[i];
    return null;
  }
  function profiles() { var a = asArray(D().profiles); return a.length ? a : FB.profiles; }
  function families() { var a = asArray(D().families); return a.length ? a : FB.families; }
  function endingData(id) {
    var d = lookup('ending', id) || {};
    var fb = FB.endings[id] || {};
    var out = {};
    Object.keys(fb).forEach(function (k) { out[k] = fb[k]; });
    Object.keys(d).forEach(function (k) { if (d[k] !== undefined && d[k] !== null) out[k] = d[k]; });
    if (!out.id) out.id = id;
    return out;
  }
  function linesFor(profileId) {
    var d = D();
    var p = null;
    if (d.meta && d.meta.pLines && d.meta.pLines[profileId]) p = d.meta.pLines[profileId];
    if (!p) { var pd = lookup('profile', profileId); if (pd && pd.lines) p = pd.lines; }
    if (!p) p = FB.lines[profileId] || FB.lines['qing-daoguang-zhejiang'];
    return { juren: p.juren != null ? p.juren : p[0], huishi: p.huishi != null ? p.huishi : p[1], yijia: p.yijia != null ? p.yijia : p[2], zhuangyuan: p.zhuangyuan != null ? p.zhuangyuan : p[3] };
  }
  /** Allowed P range for an ending+profile (mirrors scripts/serve.mjs endingPerformanceRequirement). */
  function endingRange(endingId, profileId) {
    var L = linesFor(profileId);
    switch (endingId) {
      case 'tongshi-fail': return { min: 0, max: 0 };
      case 'kekao-fail': return { min: 0, max: 50 };
      case 'collapse-body': case 'collapse-mind': case 'paper-unfinished': return { min: 0, max: 800 };
      case 'xiangshi-fail': return { min: 0, max: L.juren - 1 };
      case 'juren-silence': return { min: L.juren, max: 900 };
      case 'huishi-fail': return { min: L.juren, max: L.huishi - 1 };
      case 'jinshi': return { min: L.huishi - 20, max: L.yijia - 1 };
      case 'yijia': return { min: L.yijia - 40, max: L.zhuangyuan - 1 };
      case 'zhuangyuan': return { min: L.zhuangyuan - 40, max: 900 };
      default: return null;
    }
  }
  function endingMeta(id) {
    var e = endingData(id);
    var idx = FB.endingOrder.indexOf(id);
    return {
      data: e,
      nn: idx >= 0 ? idx + 1 : 0,
      name: L(e.name) || id,
      en: e.name && e.name.en ? e.name.en : (e.subtitle ? L(e.subtitle) : id),
      seal: e.seal || (FB.endings[id] && FB.endings[id].seal) || '终',
      bonus: e.bonus != null ? e.bonus : (D().endingBonus && D().endingBonus[id] != null ? D().endingBonus[id] : 0)
    };
  }
  function slipData(key) {
    var d = D();
    var t = d.tickets;
    if (t && t.base && t.base[key]) {
      var b = t.base[key];
      return {
        key: key,
        name: b.name || FB.slips[key].name,
        short: b.short || b.name || FB.slips[key].short,
        glyph: (b.glyph && String(b.glyph).length <= 2 ? b.glyph : FB.slips[key].glyph),
        tone: FB.slips[key].tone
      };
    }
    return FB.slips[key] || FB.slips.hold;
  }
  function slipLabel(key) { return L(slipData(key).name); }
  function slipShort(key) { return L(slipData(key).short); }
  function slipGlyph(key) { return slipData(key).glyph || '·'; }

  function relicById(id) { return lookup('relic', id) || null; }
  function examinerById(id) { return lookup('examiner', id) || null; }
  function patternById(id) { return lookup('pattern', id) || null; }
  function reviewById(id) { return lookup('review', id) || null; }

  function rarityLabel(r) {
    if (!r) return '';
    if (r.rarityLabel) return L(r.rarityLabel);
    var map = { common: ['普通', 'Common'], uncommon: ['精良', 'Fine'], fine: ['精良', 'Fine'], rare: ['稀有', 'Rare'], epic: ['史诗', 'Epic'], legendary: ['传说', 'Legendary'], legend: ['传说', 'Legendary'], forbidden: ['禁物', 'Forbidden'], consumable: ['消耗品', 'Consumable'], heirloom: ['传家宝', 'Heirloom'] };
    var m = map[r.rarity] || map[r.rarityCode] || ['普通', 'Common'];
    return T(m[0], m[1]);
  }
  function rarityCode(r) {
    if (!r) return 'C';
    if (r.rarityCode) return r.rarityCode;
    return ({ common: 'C', uncommon: 'U', fine: 'U', rare: 'R', epic: 'E', legendary: 'L', legend: 'L', forbidden: 'T', consumable: 'X', heirloom: 'H' })[r.rarity] || 'C';
  }
  function kindLabel(r) {
    if (!r) return '';
    if (r.kind && typeof r.kind === 'object') return L(r.kind);
    if (r.kind && /[\u4e00-\u9fff]/.test(r.kind)) {
      var m = { '文房': ['文房', 'Trinket'], '护身': ['护身', 'Charm'], '传家宝': ['传家宝', 'Heirloom'], '禁物': ['禁物', 'Forbidden'], '消耗品': ['消耗品', 'Consumable'] };
      if (m[r.kind]) return T(m[r.kind][0], m[r.kind][1]);
      return r.kind;
    }
    var km = { wenfang: ['文房', 'Trinket'], hushan: ['护身', 'Charm'], heirloom: ['传家宝', 'Heirloom'], forbidden: ['禁物', 'Forbidden'], consumable: ['消耗品', 'Consumable'] };
    var k = km[r.kindKey || r.kind];
    return k ? T(k[0], k[1]) : '';
  }
  function slotLabel(r) {
    if (r && r.slotLabel) return L(r.slotLabel);
    if (r && r.slot === 'consumable') return T('消耗格', 'Consumable slot');
    return T('文房槽', 'Trinket slot');
  }
  function relicGlyph(r) {
    if (!r) return '物';
    var k = r.kindKey || '';
    if (lang === 'en') {
      if (k === 'forbidden' || r.forbidden || r.rarity === 'forbidden') return 'F';
      if (k === 'consumable' || r.slot === 'consumable' || r.rarity === 'consumable') return 'X';
      if (k === 'heirloom' || r.rarity === 'heirloom') return 'H';
      if (k === 'hushan') return 'C';
      var enm = L(r.name) || L(r.short);
      return enm ? enm.charAt(0).toUpperCase() : 'T';
    }
    if (k === 'forbidden' || r.forbidden || r.rarity === 'forbidden') return '禁';
    if (k === 'consumable' || r.slot === 'consumable' || r.rarity === 'consumable') return '丹';
    if (k === 'heirloom' || r.rarity === 'heirloom') return '传';
    if (k === 'hushan') return '护';
    var nm = L(r.name) || L(r.short);
    return nm ? nm.charAt(0) : '物';
  }
  function relicIconHTML(r, extraCls) {
    if (!r) return '';
    var icon = r.icon || (r.id ? 'assets/art/v3/relics/' + r.id + '.svg' : '');
    return '<span class="kj3-ico kj3-ico--' + esc(r.rarity || 'common') + (extraCls ? ' ' + extraCls : '') + '" aria-hidden="true">' +
      '<span class="kj3-ico-fb">' + esc(relicGlyph(r)) + '</span>' +
      (icon ? '<img src="' + esc(icon) + '" alt="" loading="lazy" decoding="async" data-relic-ico="1">' : '') +
      '</span>';
  }
  function reviewIconHTML(rv) {
    var glyph = rv && rv.name ? (L(rv.name).charAt(0) || '评') : '评';
    return '<span class="kj3-review-seal kj3-review-seal--' + esc((rv && (rv.pool || rv.type)) || 'positive') + '" aria-hidden="true">' + esc(glyph) + '</span>';
  }

  function bandInfo(band) {
    var map = {
      perfect: { key: 'perfect', label: ['神来', 'Perfect'], mult: 2.5, cls: 'perfect' },
      great: { key: 'great', label: ['妙笔', 'Great'], mult: 2.0, cls: 'great' },
      good: { key: 'good', label: ['得中', 'Good'], mult: 1.5, cls: 'good' },
      fair: { key: 'fair', label: ['偏锋', 'Fair'], mult: 1.0, cls: 'fair' },
      edge: { key: 'fair', label: ['偏锋', 'Fair'], mult: 1.0, cls: 'fair' },
      miss: { key: 'miss', label: ['失手', 'Miss'], mult: 0.6, cls: 'miss' }
    };
    var b = map[band] || map.fair;
    return { key: b.key, label: T(b.label[0], b.label[1]), mult: b.mult, cls: b.cls };
  }
  UI.bandInfo = bandInfo;
  UI.slipLabel = slipLabel; UI.slipShort = slipShort; UI.slipData = slipData;
  UI.rarityLabel = rarityLabel; UI.kindLabel = kindLabel; UI.endingMeta = endingMeta; UI.linesFor = linesFor; UI.endingRange = endingRange;

  /* ======================================================================
   * 3. Shared HTML fragments
   * ==================================================================== */
  var ICON = {
    sound: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
    mute: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>',
    gear: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/></svg>',
    help: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.4 9.2a2.7 2.7 0 1 1 4.3 2.2c-.9.6-1.7 1.2-1.7 2.4"/><circle cx="12" cy="17.2" r=".9" fill="currentColor" stroke="none"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M8.5 5.5v13M15.5 5.5v13"/></svg>',
    flame: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c1.8 3 4.6 4.6 4.6 8.4A4.6 4.6 0 0 1 12 16a4.6 4.6 0 0 1-4.6-4.6C7.4 8.2 9.6 6.2 12 3z"/><path d="M12 16c1.3 1.3 1.3 2.8 0 4.2-1.3-1.4-1.3-2.9 0-4.2z"/></svg>',
    scroll: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6"/><path d="M6 4a2 2 0 0 0-2 2v1h3M6 20a2 2 0 0 1-2-2v-1h3"/><path d="M9 8h6M9 12h6M9 16h4"/></svg>',
    share: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4h8v5a4 4 0 0 1-8 0V4z"/><path d="M8 5H5v1.5A3.5 3.5 0 0 0 8.5 10M16 5h3v1.5A3.5 3.5 0 0 1 15.5 10"/><path d="M12 13v4M8.5 20h7M10 17h4"/></svg>',
    book: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5"/><path d="M8 7.5h8M8 11h6"/></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="10.8" cy="10.8" r="6.6"/><path d="M15.8 15.8L21 21"/></svg>',
    arrow: '<span class="kj3-arr" aria-hidden="true">→</span>',
    check: '<span class="kj3-checkmark" aria-hidden="true">✓</span>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  };

  function kbd(keys) {
    return (Array.isArray(keys) ? keys : [keys]).map(function (k) { return '<kbd class="kj3-kbd">' + esc(k) + '</kbd>'; }).join(' ');
  }

  function bgHTML(ctx) {
    var b = ctx.bg || { a: '', b: '', c: '' };
    var vars = '';
    if (b.a) vars += "--bg-a:url('" + asset(b.a) + "');";
    if (b.b) vars += "--bg-b:url('" + asset(b.b) + "');";
    if (b.c) vars += "--bg-c:url('" + asset(b.c) + "');";
    return '<div class="kj3-bg' + (ctx.rain ? ' is-rain' : '') + '" aria-hidden="true">' +
      '<div class="kj3-bg-img" style="' + vars + '"></div>' +
      '<div class="kj3-bg-glow"></div>' +
      '<div class="kj3-bg-rain"></div>' +
      (ctx.scrim ? '<div class="kj3-bg-scrim' + (ctx.bg && ctx.bg.title ? ' kj3-bg-scrim--title' : '') + '"></div>' : '') +
      '<div class="kj3-bg-vignette"></div>' +
      '<div class="kj3-bg-grain"></div>' +
      '</div>';
  }

  function linkTo(ctx, key, labelZh, labelEn) {
    var href = (ctx.links && ctx.links[key]) || '#';
    return '<a class="kj3-toplink" href="' + esc(href) + '">' + esc(T(labelZh, labelEn)) + '</a>';
  }

  function topbar(ctx) {
    var v = ctx.view || {};
    var inGame = ctx.ui && ctx.ui.screen === 'game';
    var title = !inGame;
    var stage = v.stage;
    var loc = '';
    if (inGame) {
      if (stage === 'paper' || stage === 'paper-end' || stage === 'event' || stage === 'qualify') {
        var sess = v.session || 1, day = v.day || 1, pidx = v.paperIndex || 1;
        if (stage === 'qualify') loc = T('入场 · 资格卷', 'Entry · Qualifying paper');
        else loc = TV('第 {s} 场 · 第 {d} 天 · 第 {p}/3 卷', 'Session {s} · Day {d} · Paper {p}/3', { s: sess, d: day, p: pidx });
      } else if (stage === 'session-end') loc = TV('第 {s} 场 · 交卷台', 'Session {s} · Submit desk', { s: v.session || 1 });
      else if (stage === 'shop') loc = TV('第 {s} 场后 · 场间', 'After session {s} · Interlude', { s: v.session || 1 });
      else if (stage === 'gui-bang' || stage === 'gui-bang-done' || stage === 'next-gate') loc = T('桂榜 · 放榜', 'Gui Bang · The list');
      else if (stage === 'huishi') loc = T('会试 · 制度剧本', 'Metropolitan examination');
      else if (stage === 'dianshi') loc = T('殿试 · 只排名', 'Palace examination');
      else if (stage === 'ending') loc = T('结局 · 放榜之后', 'Ending');
      else if (stage === 'prologue') loc = T('序章 · 入场', 'Prologue');
    }
    var muted = ctx.settings && (ctx.settings.muted || ctx.settings.sound === false);
    var soundIcon = muted ? ICON.mute : ICON.sound;
    var nav = title
      ? '<nav class="kj3-nav" aria-label="' + esc(T('站点导航', 'Site')) + '">' +
        linkTo(ctx, 'deepRead', '深读六章', 'Six Chapters') +
        linkTo(ctx, 'promo', '宣传片', 'Film') +
        linkTo(ctx, 'oldVersion', '旧版 V2', 'V2 archive') +
        linkTo(ctx, 'sources', '来源', 'Sources') +
        linkTo(ctx, 'about', '关于', 'About') +
        '</nav>'
      : '<div class="kj3-top-loc" aria-live="off">' +
        '<span class="kj3-top-where">' + esc(loc) + '</span>' +
        (v.elapsedMs ? '<span class="kj3-top-clock" title="' + esc(T('有效游玩时间', 'Active play time')) + '"><span class="kj3-clock-dot" aria-hidden="true"></span>' + esc(T('更漏', 'Clock')) + ' ' + esc(clock(v.elapsedMs)) + '</span>' : '') +
        '</div>';
    return '<header class="kj3-top' + (title ? ' kj3-top--title' : '') + '">' +
      '<a class="kj3-brand" href="#" data-act="go-title" aria-label="' + esc(T('科举模拟 · 回到标题', 'Keju Simulator · Back to title')) + '">' +
        '<span class="kj3-brand-seal" aria-hidden="true">考</span>' +
        '<span class="kj3-brand-txt"><span class="kj3-brand-name">' + esc(T('科举模拟', 'KEJU SIMULATOR')) + '</span>' + (lang === 'en' ? '' : '<span class="kj3-brand-en" lang="en">KEJU SIMULATOR</span>') + '</span>' +
      '</a>' +
      nav +
      '<div class="kj3-tools" role="group" aria-label="' + esc(T('工具', 'Tools')) + '">' +
        (title ? '' : '<button type="button" class="kj3-tool kj3-tool--icon" data-act="open-pause" aria-label="' + esc(T('暂停', 'Pause')) + '" title="' + esc(T('暂停', 'Pause')) + ' (Esc)">' + ICON.pause + '<span class="kj3-tool-txt">' + esc(T('暂停', 'Pause')) + '</span></button>') +
        '<button type="button" class="kj3-tool kj3-tool--icon" data-act="open-help" aria-label="' + esc(T('规则与口径', 'Rules & sources')) + '" title="' + esc(T('规则与口径', 'Rules & sources')) + '">' + ICON.help + '<span class="kj3-tool-txt">' + esc(T('规则', 'Rules')) + '</span></button>' +
        '<button type="button" class="kj3-tool kj3-tool--icon" data-act="toggle-sound" aria-pressed="' + (muted ? 'false' : 'true') + '" aria-label="' + esc(muted ? T('开启声音', 'Unmute') : T('静音', 'Mute')) + '" title="' + esc(T('声音', 'Sound')) + '">' + soundIcon + '<span class="kj3-tool-txt">' + esc(T('声音', 'Sound')) + '</span></button>' +
        '<button type="button" class="kj3-tool kj3-tool--icon" data-act="open-settings" aria-label="' + esc(T('设置', 'Settings')) + '" title="' + esc(T('设置', 'Settings')) + '">' + ICON.gear + '<span class="kj3-tool-txt">' + esc(T('设置', 'Settings')) + '</span></button>' +
        '<button type="button" class="kj3-tool kj3-tool--lang" data-act="toggle-lang" lang="' + (lang === 'zh' ? 'en' : 'zh') + '" aria-label="' + esc(T('切换语言', 'Switch language')) + '">' + (lang === 'zh' ? 'EN' : '中文') + '</button>' +
      '</div>' +
      '</header>';
  }

  /** cream paper card for a relic (9 fields; used in 图鉴/详情/三选一/商店 detail). */
  function relicCardHTML(r, opts) {
    opts = opts || {};
    if (!r) return '';
    var histRaw = r.history;
    var histLabelRaw = r.historyLabel || (typeof histRaw === 'string' ? histRaw : (histRaw && histRaw.label)) || '';
    var histNote = (histRaw && typeof histRaw === 'object' ? (histRaw.note || histRaw.text) : null) || r.historyNote || '';
    var tagLabels = Array.isArray(r.tags) ? r.tags : [];
    var synergy = [];
    if (Array.isArray(r.synergy)) {
      r.synergy.forEach(function (sy) {
        var sr = typeof sy === 'string' ? relicById(sy) : sy;
        if (sr && sr.name) synergy.push(L(sr.name));
        else if (typeof sy === 'string') { var cat = relicById(sy); if (cat) synergy.push(L(cat.name)); }
      });
    }
    var label = histLabelRaw || (r.approx ? '游戏化' : '');
    var hl = histLabelText(label);
    var rules = L(r.rules || r.triggerText || r.effect || '');
    var example = L(r.example || '');
    var risk = r.risk || {};
    var forbidden = r.forbidden || r.rarity === 'forbidden';
    var arch = Array.isArray(r.archetypes) ? r.archetypes : [];
    var fitLabels = tagLabels.concat(arch.filter(function (x) { return tagLabels.indexOf(x) < 0; }));
    var limitTxt = L(r.limit || r.risk || '');
    if (!limitTxt && !forbidden) limitTxt = T('见精确规则：每卷 / 每场 / 每局限制以规则为准', 'See exact rule: per-paper / per-session / per-run limits follow the rule');
    var lines = [];
    if (forbidden) {
      var catchTxt = L(risk.catchText || risk.consequence || r.note || '');
      var susp = risk.suspicion != null ? risk.suspicion : null;
      lines.push('<div class="kj3-relic-line kj3-relic-line--danger"><b>' + esc(T('风险 / 限制', 'Risk / limits')) + '</b>' + colon() +
        esc(T('高风险禁物，不作推荐；', 'High-risk forbidden item, never recommended. ') +
        (susp != null ? T('嫌疑 +' + susp + '；', 'Suspicion +' + susp + '; ') : '') +
        (catchTxt ? catchTxt : T('被查将受重罚或除名；未被查也 P 封顶中举线−1。', 'If caught: severe penalty or expulsion; even if not caught, P is capped at juren line −1.'))) + '</div>');
    } else if (r.limit || r.risk) {
      lines.push('<div class="kj3-relic-line"><b>' + esc(T('限制', 'Limit')) + '</b>' + colon() + esc(L(r.limit || r.risk)) + '</div>');
    }
    var histTxt = L(histNote || r.historyNote || '');
    return '<article class="kj3-relcard' + (forbidden ? ' is-forbidden' : '') + (opts.compact ? ' kj3-relcard--compact' : '') + '" data-rarity="' + esc(r.rarity || 'common') + '">' +
      '<header class="kj3-relcard-head">' +
        relicIconHTML(r, 'kj3-ico--lg') +
        '<div class="kj3-relcard-title">' +
          '<h3>' + esc(L(r.name)) + '</h3>' +
          '<p class="kj3-relcard-en" lang="en">' + esc((r.name && r.name.en) || (r.nameI18n && r.nameI18n.en) || '') + '</p>' +
          '<div class="kj3-relcard-meta">' +
            '<span class="kj3-rarity kj3-rarity--' + esc(r.rarity || 'common') + '">' + esc(rarityLabel(r)) + '</span>' +
            (kindLabel(r) ? '<span class="kj3-chip">' + esc(kindLabel(r)) + '</span>' : '') +
            (slotLabel(r) ? '<span class="kj3-chip kj3-chip--quiet">' + esc(slotLabel(r)) + '</span>' : '') +
            (r.cost != null && r.cost > 0 ? '<span class="kj3-chip kj3-chip--gold">' + esc(TV('{n} 两', '{n} silver', { n: r.cost })) + '</span>' : '') +
            (r.owned || r.count ? '<span class="kj3-chip kj3-chip--ok">' + esc(T('已拥有', 'Owned')) + (r.count ? ' ×' + r.count : '') + '</span>' : '') +
            (hl ? '<span class="kj3-tag kj3-tag--' + esc(label) + '">' + esc(hl) + '</span>' : '') +
          '</div>' +
        '</div>' +
      '</header>' +
      (r.summary ? '<p class="kj3-relcard-summary"><span class="kj3-relcard-sumlabel">' + esc(T('一句话', 'In one line')) + '</span>' + esc(L(r.summary)) + '</p>' : '') +
      '<dl class="kj3-relcard-fields">' +
        (rules ? '<div><dt>' + esc(T('精确规则', 'Exact rule')) + '</dt><dd>' + esc(rules) + '</dd></div>' : '') +
        (example ? '<div><dt>' + esc(T('例子', 'Example')) + '</dt><dd>' + esc(example) + '</dd></div>' : '') +
        (r.triggerText ? '<div><dt>' + esc(T('触发时机', 'When it triggers')) + '</dt><dd>' + esc(L(r.triggerText)) + '</dd></div>' : '') +
        (fitLabels.length ? '<div><dt>' + esc(T('适配', 'Fits')) + '</dt><dd>' + fitLabels.map(function (t) { return '<span class="kj3-chip kj3-chip--soft">' + esc(L(t)) + '</span>'; }).join(' ') + '</dd></div>' : '') +
        (synergy.length ? '<div><dt>' + esc(T('协同', 'Synergy')) + '</dt><dd>' + esc(synergy.join(lang === 'en' ? ', ' : '、')) + '</dd></div>' : '') +
        (limitTxt ? '<div><dt>' + esc(T('限制', 'Limit')) + '</dt><dd>' + esc(limitTxt) + '</dd></div>' : '') +
        (histTxt ? '<div><dt>' + esc(T('来源与标注', 'Source & label')) + '</dt><dd>' + esc(histTxt) + '</dd></div>' : '') +
      '</dl>' +
      (r.owned !== undefined || r.triggers !== undefined || r.sessionGain !== undefined || r.sellPrice != null ? '<footer class="kj3-relcard-now"><span class="kj3-relcard-nowlabel">' + esc(T('当前状态', 'Current state')) + '</span>' +
        (r.owned !== undefined ? '<span>' + esc(r.owned ? T('已装备', 'Equipped') : T('未装备', 'Not equipped')) + '</span>' : '') +
        (r.triggers != null ? '<span>' + esc(TV('本场已触发 {n} 次', 'Triggered {n}× this session', { n: typeof r.triggers === 'object' ? Object.keys(r.triggers).reduce(function (a, k) { return a + (Number(r.triggers[k]) || 0); }, 0) : (r.triggers || 0) })) + '</span>' : '') +
        (r.sessionGain != null ? '<span>' + esc(TV('本场贡献 {v}', 'Session gain {v}', { v: signed(r.sessionGain) })) + '</span>' : '') +
        (r.sellPrice != null ? '<span>' + esc(TV('可卖出 {v} 两', 'Sells for {v} silver', { v: r.sellPrice })) + '</span>' : '') +
      '</footer>' : '') +
      '</article>';
  }

  /** compact relic slot for the 文房栏 (opens detail card on click). */
  function relicSlotHTML(r, opts) {
    opts = opts || {};
    var used = !!r.used;
    var count = r.count != null ? r.count : (opts.count != null ? opts.count : null);
    var trig = 0;
    if (r.triggers && typeof r.triggers === 'object') trig = Object.keys(r.triggers).reduce(function (a, k) { return a + (Number(r.triggers[k]) || 0); }, 0);
    else if (typeof r.triggers === 'number') trig = r.triggers;
    return '<button type="button" class="kj3-slot' + (used ? ' is-used' : '') + (r.forbidden ? ' is-forbidden' : '') + '" data-act="open-relic" data-id="' + esc(r.id) + '" data-kind="' + esc(opts.kind || 'relic') + '"' +
      ' aria-label="' + esc(L(r.name) + ' — ' + (L(r.summary) || '') + (trig ? ' · ' + TV('已触发 {n} 次', 'triggered {n}×', { n: trig }) : '')) + '"' +
      ' title="' + esc(L(r.name) + ' · ' + (L(r.summary) || '')) + '">' +
      relicIconHTML(r) +
      '<span class="kj3-slot-name">' + esc(L(r.name)) + '</span>' +
      (count != null && count > 1 ? '<span class="kj3-slot-count">×' + esc(count) + '</span>' : '') +
      (trig ? '<span class="kj3-slot-trig" aria-hidden="true">' + esc(trig) + '</span>' : '') +
      (used ? '<span class="kj3-slot-used">' + esc(T('已用', 'Used')) + '</span>' : '') +
      '</button>';
  }

  function ticketMarkHTML(key, opts) {
    opts = opts || {};
    var s = slipData(key);
    return '<span class="kj3-mark kj3-mark--' + esc(s.tone) + (opts.cls ? ' ' + opts.cls : '') + '"' +
      (opts.title ? ' title="' + esc(opts.title) + '"' : '') +
      (opts.label ? ' aria-label="' + esc(opts.label) + '"' : ' aria-hidden="true"') + '>' +
      '<span class="kj3-mark-glyph">' + esc(s.glyph) + '</span>' +
      (opts.caption ? '<span class="kj3-mark-cap">' + esc(opts.caption) + '</span>' : '') +
      '</span>';
  }

  function probStripHTML(odds, opts) {
    opts = opts || {};
    odds = odds || {};
    return '<div class="kj3-probs' + (opts.compact ? ' kj3-probs--compact' : '') + '" role="list" aria-label="' + esc(T('朱批签概率', 'Vermilion slip odds')) + '">' +
      SLIP_ORDER.map(function (k) {
        var s = slipData(k);
        var p = Number(odds[k]) || 0;
        return '<div class="kj3-prob kj3-prob--' + esc(s.tone) + '" role="listitem" data-slip="' + esc(k) + '" title="' + esc(slipLabel(k) + ' ' + pct(p)) + '">' +
          '<span class="kj3-prob-sym" aria-hidden="true">' + esc(s.glyph) + '</span>' +
          '<span class="kj3-prob-name">' + esc(slipShort(k)) + '</span>' +
          '<span class="kj3-prob-val kj3-num">' + esc(pct(p)) + '</span>' +
          (opts.bars === false ? '' : '<span class="kj3-prob-bar" aria-hidden="true"><i style="width:' + Math.max(0, Math.min(100, p * 100)).toFixed(1) + '%"></i></span>') +
          '</div>';
      }).join('') +
      '</div>';
  }

  function dayTrackHTML(v) {
    var out = '';
    for (var s = 1; s <= 3; s++) {
      for (var d = 1; d <= 3; d++) {
        var n = (s - 1) * 3 + d;
        var cur = (v.session === s && v.day === d);
        var done = (v.session > s) || (v.session === s && v.day > d);
        var phase = d === 1 ? T('入', 'In') : d === 2 ? T('正', 'Mid') : T('出', 'Out');
        out += '<li class="kj3-day' + (cur ? ' is-now' : '') + (done ? ' is-done' : '') + '"' + (cur ? ' aria-current="step"' : '') +
          ' title="' + esc(TV('第 {s} 场 · 第 {d} 天', 'Session {s} · Day {d}', { s: s, d: d })) + '">' +
          '<span class="kj3-day-n kj3-num">' + n + '</span><span class="kj3-day-p">' + esc(phase) + '</span></li>';
      }
      if (s < 3) out += '<li class="kj3-day-sep" aria-hidden="true"></li>';
    }
    return '<ol class="kj3-daytrack" aria-label="' + esc(T('九天进度', 'Nine-day progress')) + '">' + out + '</ol>';
  }

  var EX_SCENE_FALLBACK = {
    'kuanhou': 'examiner-fa', 'yanke': 'examiner-fa', 'zhong-dianli': 'examiner-qi', 'zhong-pushi': 'examiner-fa',
    'ximu': 'examiner-fa', 'jicai': 'examiner-qi', 'lian-hansu': 'examiner-fa', 'zhong-jingyi': 'examiner-fa',
    'soujian-yan': 'examiner-fa', 'gei-zhu': 'examiner-fa', 'tenglu-yan': 'examiner-teng', 'zhong-gongzheng': 'examiner-teng', 'xi-chenyu': 'examiner-qi',
    'yuye': 'env-rain', 'kushu': 'env-heat', 'yeliang': 'env-candle', 'qiuliang': 'env-candle', 'env-rain': 'env-rain', 'env-heat': 'env-heat', 'env-candle': 'env-candle'
  };
  function exSceneName(ex) {
    if (!ex) return 'examiner-fa';
    var sc = ex.scene || ex.examinerScene || '';
    if (sc && /^env-|^examiner-/.test(sc)) return sc;
    if (sc && /^assets\//.test(sc)) { var m = /([a-z-]+)\.svg$/.exec(sc); if (m) return m[1]; }
    return EX_SCENE_FALLBACK[ex.id] || 'examiner-fa';
  }
  function envSceneName(env) {
    if (!env) return 'env-rain';
    var sc = env.scene || '';
    if (sc && /^env-|^examiner-/.test(sc)) return sc;
    if (sc && /^assets\//.test(sc)) { var m = /([a-z-]+)\.svg$/.exec(sc); if (m) return m[1]; }
    var id = env.id || '';
    if (/rain|yuye/.test(id)) return 'env-rain';
    if (/heat|kushu/.test(id)) return 'env-heat';
    return EX_SCENE_FALLBACK[id] || 'env-candle';
  }
  function exRole(ex) {
    var nm = L(ex.name) || '';
    var ti = L(ex.title || '');
    if (ti && nm && ti.indexOf(nm) === 0) ti = ti.slice(nm.length).replace(/^[\s·\-—:：]+/, '');
    return ti;
  }
  function examinerMiniHTML(ex, env, opts) {
    opts = opts || {};
    if (!ex && !env) return '';
    var exCard = '';
    if (ex) {
      var rules = Array.isArray(ex.rules) ? ex.rules.map(L) : (ex.rules ? [L(ex.rules)] : (ex.summary ? [L(ex.summary)] : []));
      exCard = '<div class="kj3-exam">' +
        '<div class="kj3-exam-art" style="--ex-bg:url(&quot;' + esc(asset('assets/art/v3/examiners/' + exSceneName(ex) + '.svg')) + '&quot;),url(&quot;' + esc(asset('assets/art/characters/candidate-official.svg')) + '&quot;)" aria-hidden="true"></div>' +
        '<div class="kj3-exam-txt">' +
          '<p class="kj3-exam-kicker">' + esc(T('本场主考', 'Examiner this session')) + (ex.history && ex.history.label ? ' <span class="kj3-tag">' + esc(histLabelText(ex.history.label)) + '</span>' : '') + '</p>' +
          '<p class="kj3-exam-name">' + esc(L(ex.name)) + (ex.title ? ' <span class="kj3-exam-role">' + esc(exRole(ex)) + '</span>' : '') + '</p>' +
          (rules.length ? '<ul class="kj3-exam-rules">' + rules.slice(0, 2).map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' : '') +
          (function () {
            var ct = ex.counterTips || ex.counterText || ex.counters || '';
            var parts = [];
            if (Array.isArray(ct)) parts = ct.map(function (x) { return (x && typeof x === 'object' && !x.zh && !x.en) ? L(x.text || x.tip || x) : L(x); }).filter(Boolean);
            else if (ct) parts = [L(ct)];
            var builds = Array.isArray(ex.counterBuilds) ? ex.counterBuilds.map(L).filter(Boolean) : [];
            if (builds.length) parts.push(T('适配', 'Fits') + colon() + builds.join(' / '));
            return parts.length ? '<p class="kj3-exam-tip"><b>' + esc(T('反制', 'Counter')) + '</b>' + colon() + esc(parts.join(' · ')) + '</p>' : '';
          })() +
        '</div>' +
      '</div>';
    }
    var envChip = '';
    if (env) {
      envChip = '<div class="kj3-env">' +
        '<span class="kj3-env-art" style="background-image:url(&quot;' + esc(asset('assets/art/v3/examiners/' + envSceneName(env) + '.svg')) + '&quot;),url(&quot;' + esc(asset('assets/art/cell/cell-rain.svg')) + '&quot;)" aria-hidden="true"></span>' +
        '<span class="kj3-env-txt"><b>' + esc(T('环境', 'Setting')) + '</b> ' + esc(L(env.name)) + (env.summary ? ' · ' + esc(L(env.summary)) : '') + '</span>' +
      '</div>';
    }
    return '<div class="kj3-exam-wrap' + (opts.compact ? ' kj3-exam-wrap--compact' : '') + '">' + exCard + envChip + '</div>';
  }

  function patternsHTML(patterns, opts) {
    opts = opts || {};
    var list = Array.isArray(patterns) ? patterns : [];
    if (!list.length) return '';
    return '<ul class="kj3-patterns' + (opts.compact ? ' kj3-patterns--compact' : '') + '" aria-label="' + esc(T('卷式进度', 'Pattern progress')) + '">' +
      list.map(function (p) {
        var pd = p.id ? (patternById(p.id) || {}) : {};
        var nm = p.name || pd.name || p.id || '';
        var cur = p.progress != null ? p.progress : (p.cur != null ? p.cur : null);
        var tgt = p.target != null ? p.target : (p.need != null ? p.need : null);
        var ready = p.ready != null ? p.ready : (p.done != null ? p.done : (cur != null && tgt != null && cur >= tgt));
        var progTxt = p.progressText ? L(p.progressText) : (cur != null && tgt != null ? cur + '/' + tgt : '');
        return '<li class="kj3-pattern' + (ready ? ' is-ready' : '') + '" title="' + esc(L(pd.summary || pd.rules || p.summary || '')) + '">' +
          '<span class="kj3-pattern-name">' + esc(L(nm)) + '</span>' +
          '<span class="kj3-pattern-prog kj3-num">' + esc(progTxt) + '</span>' +
          (ready ? '<span class="kj3-pattern-ready">' + esc(T('成式', 'Ready')) + '</span>' : '') +
          '</li>';
      }).join('') +
      '</ul>';
  }

  /** 文房 detail data used by open-relic modal: prefers live relic (with triggers) then catalog. */
  function relicForModal(ctx, id, kind) {
    var live = [];
    if (kind === 'consumable') live = (ctx.view && ctx.view.consumables) || [];
    else live = (ctx.view && ctx.view.relics) || [];
    var hit = null;
    for (var i = 0; i < live.length; i++) if (live[i] && live[i].id === id) { hit = live[i]; break; }
    var cat = relicById(id);
    if (!cat && ctx.data && Array.isArray(ctx.data.relics)) {
      for (var j = 0; j < ctx.data.relics.length; j++) if (ctx.data.relics[j].id === id) { cat = ctx.data.relics[j]; break; }
    }
    if (hit && cat) {
      var merged = {}; Object.keys(cat).forEach(function (k) { merged[k] = cat[k]; }); Object.keys(hit).forEach(function (k) { if (hit[k] !== undefined && hit[k] !== null) merged[k] = hit[k]; });
      if (typeof hit.history === 'string') { merged.historyLabel = hit.history; if (cat.history && typeof cat.history === 'object') merged.history = cat.history; }
      return merged;
    }
    return hit || cat || null;
  }

  UI.relicForModal = relicForModal;

  /* ======================================================================
   * 4. Title screen
   * ==================================================================== */
  function titleScreen(ctx) {
    var saved = ctx.saved;
    var board = ctx.board || {};
    var top = (board.entries || []).slice(0, 3);
    var entries = board.entries || [];
    var savedMeta = '';
    if (saved) {
      var sv = saved.meta || {};
      savedMeta = TV('续玩 · {p} · 第 {s} 场 第 {d} 天', 'Resume · {p} · Session {s}, Day {d}', {
        p: sv.profileLabel || sv.profileId || '', s: sv.session || 1, d: sv.day || 1
      });
    }
    var boardList = '';
    if (top.length) {
      boardList = '<ol class="kj3-miniboard">' + top.map(function (e, i) {
        var em = endingMeta(e.ending);
        return '<li><span class="kj3-miniboard-rank kj3-num">' + (e.rank || i + 1) + '</span>' +
          '<span class="kj3-miniboard-name">' + esc(e.name || T('匿名考生', 'Anonymous')) + '</span>' +
          '<span class="kj3-miniboard-ending">' + esc(em.name) + '</span>' +
          '<span class="kj3-miniboard-score kj3-num">' + esc(num(e.score)) + '</span></li>';
      }).join('') + '</ol>';
    } else {
      boardList = '<p class="kj3-miniboard-empty">' + esc(board.loading ? T('金榜读取中…', 'Reading the list…') : T('金榜虚位以待——第一个名字，还没有人写下。', 'The list is empty—no name has been written yet.')) + '</p>';
    }
    var ticks = '';
    for (var i = 0; i < 8; i++) ticks += ticketMarkHTML(['hold', 'success', 'great', 'damage', 'success', 'success', 'great'][i] || 'hold', { cls: 'kj3-mark--static' });
    var count = ctx.data && ctx.data.meta && ctx.data.meta.counts ? ctx.data.meta.counts : {};
    var nRelics = count.relics || (asArray(D().relics).length || 72);
    var nEndings = FB.endingOrder.length;
    return '<div class="kj3-screen kj3-screen--title">' +
      bgHTML(ctx) + topbar(ctx) +
      '<main id="kj3-main" class="kj3-title-main" tabindex="-1">' +
        '<div class="kj3-title-grid">' +
          '<div class="kj3-title-copy">' +
            '<p class="kj3-kicker"><span class="kj3-kicker-line" aria-hidden="true"></span>' + esc(T('V3 · 灯下铸卷', 'V3 · BY CANDLELIGHT')) + (lang === 'en' ? '' : ' <span class="kj3-kicker-en" lang="en">BY CANDLELIGHT, WE FORGE A PAPER</span>') + '</p>' +
            '<h1 class="kj3-title-h1">' + esc(T('科举模拟', 'KEJU SIMULATOR')) + '</h1>' +
            (lang === 'en' ? '' : '<p class="kj3-title-en" lang="en">KEJU SIMULATOR</p>') +
            '<p class="kj3-title-tag">' + esc(T('一千人入场，一张榜定终身', 'A thousand enter; one list decides a lifetime')) + '</p>' +
            '<p class="kj3-title-core">' + esc(T('它许诺人人可考，却注定绝大多数人落榜。', 'It promised that anyone might sit—and destined most to fail.')) + '<br><span>' + esc(T('这一次，你是那一千个人里的一个。', 'This time, you are one of the thousand.')) + '</span></p>' +
            '<div class="kj3-title-cta">' +
              '<button type="button" class="kj3-btn kj3-btn--primary kj3-btn--xl" data-act="start-game"><span>' + esc(T('开始科举模拟', 'Start the simulation')) + '</span>' + ICON.arrow + '</button>' +
              '<button type="button" class="kj3-btn kj3-btn--ghost kj3-btn--xl" data-act="open-tutorial">' + esc(T('怎么玩？', 'How to play?')) + '<small>' + esc(T('90 秒', '90 sec')) + '</small></button>' +
            '</div>' +
            (saved ? '<div class="kj3-resume-row"><button type="button" class="kj3-btn kj3-btn--gold" data-act="resume-run">' + esc(savedMeta) + ICON.arrow + '</button><button type="button" class="kj3-btn kj3-btn--quiet kj3-btn--sm" data-act="discard-run">' + esc(T('放弃上次进度', 'Discard saved run')) + '</button></div>' : '') +
            '<ul class="kj3-title-meta">' +
              '<li>' + esc(T('5–15 分钟', '5–15 min')) + '</li><li>' + esc(T('无需登录', 'No login')) + '</li><li>' + esc(T('可静音', 'Mute anytime')) + '</li><li>' + esc(T('键盘 / 触屏', 'Keyboard / touch')) + '</li><li>' + esc(T('无内购', 'No purchases')) + '</li>' +
            '</ul>' +
            '<div class="kj3-title-hooks">' +
              '<span><b>4</b>' + esc(T('个历史剧本', 'historical scripts')) + '</span>' +
              '<span><b>9</b>' + esc(T('卷 · 3 场 · 九天', 'papers · 3 sessions · 9 days')) + '</span>' +
              '<span><b>' + esc(nRelics) + '</b>' + esc(T('件文房', 'trinkets')) + '</span>' +
              '<span><b>' + esc(nEndings) + '</b>' + esc(T('种结局', 'endings')) + '</span>' +
            '</div>' +
          '</div>' +
          '<aside class="kj3-title-art">' +
            '<div class="kj3-title-seal" aria-hidden="true"><span>' + esc(T('灯下', 'By')) + '</span><span>' + esc(T('铸卷', 'candle')) + '</span></div>' +
            '<div class="kj3-title-scroll" aria-hidden="true">' +
              '<div class="kj3-title-scroll-head"><span>' + esc(T('朱卷 · 第 2 卷', 'VERMILION COPY · PAPER 2')) + '</span><span>' + esc(T('已落 8 笔', '8 strokes')) + '</span></div>' +
              '<div class="kj3-title-scroll-marks">' + ticks + '</div>' +
              '<div class="kj3-title-scroll-foot"><span class="kj3-title-scroll-tier">' + esc(T('卷阶', 'Tier')) + ' <b>+7</b></span><span class="kj3-title-scroll-val">' + esc(T('卷值', 'Value')) + ' <b>1,265</b></span><span class="kj3-title-scroll-seal">' + esc(lang === 'en' ? 'S' : T('佳', 'Success')) + '</span></div>' +
              '<p class="kj3-title-scroll-note">' + esc(T('见好就收，还是再贪一笔？', 'Stop while ahead—or risk one more stroke?')) + '</p>' +
            '</div>' +
            '<div class="kj3-title-board">' +
              '<div class="kj3-title-board-head"><h2>' + esc(T('金榜 · 玩家榜', 'The Golden List')) + ' <span>TOP 3</span></h2><button type="button" class="kj3-btn kj3-btn--quiet kj3-btn--sm" data-act="open-leaderboard">' + esc(T('完整金榜', 'Full list')) + ICON.arrow + '</button></div>' +
              boardList +
            '</div>' +
          '</aside>' +
        '</div>' +
        '<footer class="kj3-title-foot">' +
          '<p>' + esc(T('历史情境模拟，不是历史统计或预测；场额、签袋、卷阶、卷值、P 线均为游戏约定。历史参照率只作背景，见序章与史料卡。', 'A historical situation game, not a statistic or forecast; quota, slip bag, tier, value and pass lines are game conventions. Historical reference rates are context only—see the prologue and source cards.')) + '</p>' +
          '<p class="kj3-foot-links">' + linkTo(ctx, 'deepRead', '深读六章', 'Six Chapters') + ' · ' + linkTo(ctx, 'promo', '宣传片', 'Film') + ' · ' + linkTo(ctx, 'oldVersion', '旧版 V2', 'V2 archive') + ' · ' + linkTo(ctx, 'sources', '来源与方法', 'Sources') + ' · ' + linkTo(ctx, 'about', '关于', 'About') + '</p>' +
          '<p class="kj3-credit">CURATED BY EVAN · AI ' + esc(T('协作制作', 'collaborative production')) + '</p>' +
        '</footer>' +
      '</main>' +
      '</div>';
  }

  /* ======================================================================
   * 5. Prologue (engine-driven: view.prologue.step)
   * ==================================================================== */
  function stepsHTML(step) {
    var steps = [
      { k: 'profile', zh: '选考区', en: 'Script' },
      { k: 'family', zh: '抽家世', en: 'Household' },
      { k: 'starter', zh: '领文房', en: 'Starter kit' },
      { k: 'briefing', zh: '入场', en: 'Enter' }
    ];
    var cur = 0;
    for (var i = 0; i < steps.length; i++) if (steps[i].k === step) cur = i;
    return '<ol class="kj3-steps" aria-label="' + esc(T('序章步骤', 'Prologue steps')) + '">' + steps.map(function (s, i) {
      return '<li class="' + (i === cur ? 'is-now' : i < cur ? 'is-done' : '') + '"' + (i === cur ? ' aria-current="step"' : '') + '><span class="kj3-step-n kj3-num">' + (i + 1) + '</span><span>' + esc(T(s.zh, s.en)) + '</span></li>';
    }).join('') + '</ol>';
  }

  function profileNo(p) {
    var n = p && p.order != null ? Number(p.order) : 0;
    if (!isFinite(n)) n = 0;
    if (n < 1) n += 1;
    return String(n).padStart(2, '0');
  }
  function profileCardHTML(p, selected) {
    var mech = Array.isArray(p.mechanics) ? p.mechanics : (p.features || p.perks || []);
    if (!mech.length && p.unique) {
      mech = [];
      if (p.unique.title) mech.push(p.unique.title);
      if (p.unique.summary) mech.push(p.unique.summary);
      if (Array.isArray(p.unique.rules)) p.unique.rules.slice(0, 2).forEach(function (r) { mech.push(r); });
    }
    var ref = p.ref || p.historicalRef || p.historyRef || (p.refRate && (p.refRate.label || p.refRate.text)) || (p.history && (p.history.note || p.history.label)) || '';
    var diff = p.difficulty != null ? Number(p.difficulty) : 2;
    var dots = '';
    for (var i = 1; i <= 5; i++) dots += '<i class="' + (i <= diff ? 'on' : '') + '"></i>';
    return '<button type="button" class="kj3-pcard' + (selected ? ' is-selected' : '') + (p.featured ? ' is-featured' : '') + '" data-act="prologue-pick" data-kind="profile" data-id="' + esc(p.id) + '" aria-pressed="' + (selected ? 'true' : 'false') + '">' +
      '<span class="kj3-pcard-top"><span class="kj3-pcard-no kj3-num">' + esc(profileNo(p)) + '</span>' + (p.featured ? '<span class="kj3-tag kj3-tag--featured">' + esc(T('主打磨', 'Flagship')) + '</span>' : '') + '<span class="kj3-pcard-diff" title="' + esc(T('难度', 'Difficulty')) + '">' + dots + '</span></span>' +
      '<span class="kj3-pcard-name">' + esc(L(p.name)) + '</span>' +
      '<span class="kj3-pcard-en" lang="en">' + esc((p.name && p.name.en) || '') + '</span>' +
      '<span class="kj3-pcard-tag">' + esc(L(p.tagline || p.summary || '')) + '</span>' +
      (mech.length ? '<span class="kj3-pcard-mech">' + mech.slice(0, 3).map(function (m) { return '<span class="kj3-chip kj3-chip--soft">' + esc(L(m)) + '</span>'; }).join('') + '</span>' : '') +
      (ref ? '<span class="kj3-pcard-ref"><span class="kj3-pcard-reflabel">' + esc(T('历史参照', 'Reference')) + '</span>' + esc(L(ref)) + '</span>' : '') +
      '<span class="kj3-pcard-pick" aria-hidden="true">' + (selected ? ICON.check + ' ' + esc(T('已选', 'Selected')) : esc(T('选这个剧本', 'Choose this script'))) + '</span>' +
      '</button>';
  }

  function familyCardHTML(f, selected) {
    var heirloomName = '';
    var hv = f.heirloom || f.relic;
    if (hv) {
      if (typeof hv === 'string') { var hr = relicById(hv); heirloomName = hr ? L(hr.name) : hv; }
      else heirloomName = L(hv.name || hv);
    }
    var consTxt = (f.consumables || []).map(function (c) {
      if (typeof c === 'string') { var cr = relicById(c); return cr ? L(cr.name) : c; }
      var cr2 = c && c.id ? relicById(c.id) : null; return (cr2 ? L(cr2.name) : (c && c.name ? L(c.name) : '')) + (c && c.count ? ' ×' + c.count : '');
    }).filter(Boolean).join(' / ');
    var mech = Array.isArray(f.mechanics) ? f.mechanics : [];
    var perk = f.perk || (mech[0] && (mech[0].summary || mech[0].title || mech[0])) || '';
    var risk = f.risk || (f.costs && f.costs.length ? f.costs[0] : (f.cost || ''));
    return '<button type="button" class="kj3-fcard' + (selected ? ' is-selected' : '') + '" data-act="prologue-pick" data-kind="family" data-id="' + esc(f.id) + '" aria-pressed="' + (selected ? 'true' : 'false') + '">' +
      '<span class="kj3-fcard-head"><span class="kj3-fcard-name">' + esc(L(f.name)) + '</span><span class="kj3-fcard-en" lang="en">' + esc((f.name && f.name.en) || '') + '</span></span>' +
      '<span class="kj3-fcard-stats">' +
        '<span><b class="kj3-num">' + esc(f.silver != null ? f.silver : '—') + '</b>' + esc(T('银两', 'silver')) + '</span>' +
        '<span><b class="kj3-num">' + esc(f.body != null ? f.body : '—') + '</b>' + esc(T('体力', 'body')) + '</span>' +
        '<span><b class="kj3-num">' + esc(f.mind != null ? f.mind : '—') + '</b>' + esc(T('心神', 'mind')) + '</span>' +
      '</span>' +
      '<span class="kj3-fcard-line"><b>' + esc(T('传家宝', 'Heirloom')) + '</b> ' + esc(heirloomName || '—') + (consTxt ? ' · ' + esc(consTxt) : '') + '</span>' +
      (perk ? '<span class="kj3-fcard-line kj3-fcard-line--perk"><b>' + esc(T('优势', 'Perk')) + '</b> ' + esc(L(perk)) + '</span>' : '') +
      (risk ? '<span class="kj3-fcard-line kj3-fcard-line--risk"><b>' + esc(T('代价', 'Cost')) + '</b> ' + esc(L(risk)) + '</span>' : '') +
      ((f.note || f.starterLine || f.tagline) ? '<span class="kj3-fcard-note">' + esc(L(f.note || f.starterLine || f.tagline)) + '</span>' : '') +
      '<span class="kj3-pcard-pick" aria-hidden="true">' + (selected ? ICON.check + ' ' + esc(T('已选', 'Selected')) : esc(T('选这个家世', 'Choose this household'))) + '</span>' +
      '</button>';
  }

  function dotsHTML(seed) {
    var n = (Number(seed) || 1) % 997;
    var left = 12 + (n % 72);
    var top = 14 + ((n * 7) % 68);
    var dots = '';
    for (var i = 0; i < 1000; i++) {
      if (i === 420) { dots += '<i class="kj3-dot kj3-dot--you" style="left:' + left + '%;top:' + top + '%"></i>'; continue; }
      // deterministic pseudo-random delay so it feels alive, not noisy
      var jx = ((i * 37) % 100) / 100;
      var jy = ((i * 53) % 100) / 100;
      dots += '<i class="kj3-dot" style="left:' + (jx * 99).toFixed(2) + '%;top:' + (jy * 96).toFixed(2) + '%;opacity:' + (0.18 + ((i * 17) % 40) / 100).toFixed(2) + '"></i>';
    }
    return '<div class="kj3-thousand" role="img" aria-label="' + esc(T('一千名考生入场；红点是你', 'A thousand candidates enter; the red dot is you')) + '">' +
      '<div class="kj3-thousand-dots" aria-hidden="true">' + dots + '</div>' +
      '<p class="kj3-thousand-cap"><b class="kj3-thousand-you">' + esc(T('红点是你', 'Red dot = you')) + '</b> · ' + esc(T('一千人入场；榜上留几个名字。', 'A thousand enter; only a few names stay on the list.')) + '</p>' +
      '</div>';
  }

  function prologueScreen(ctx) {
    var v = ctx.view || {};
    var p = v.prologue || {};
    var uiP = (ctx.ui && ctx.ui.prologue) || {};
    var step = uiP.localStep || p.step || 'profile';
    var selP = uiP.profileId || p.profileId || null;
    var selF = uiP.familyId || p.familyId || null;
    var selS = uiP.starterId || null;
    var profs = asArray(p.profiles).length ? asArray(p.profiles) : profiles();
    var fams = asArray(p.families).length ? asArray(p.families) : families();
    var body = '';
    var actions = '';
    if (step === 'profile') {
      body = '<div class="kj3-prologue-head">' +
        '<p class="kj3-kicker">' + esc(T('序章 · 第 1 步', 'Prologue · Step 1')) + '</p>' +
        '<h1 class="kj3-h1">' + esc(T('你落在哪一年、哪一考区？', 'Which year, which examination region?')) + '</h1>' +
        '<p class="kj3-lead">' + esc(T('四个历史剧本，四种不同的压力：时间、灯烛、天气与搜检。剧本决定你的中举线（明 660 / 鲁 690 / 浙 730 / 江南 745）与面对的环境；家世不改变中举线。', 'Four historical scripts, four kinds of pressure: time, candles, weather and search. The script sets your juren line (660–745) and the conditions you face; household never changes the line.')) + '</p>' +
        '</div>' +
        '<div class="kj3-cards kj3-cards--profiles" role="group" aria-label="' + esc(T('四个历史剧本', 'Four historical scripts')) + '">' + profs.map(function (x) { return profileCardHTML(x, selP === x.id); }).join('') + '</div>';
      actions = '<div class="kj3-prologue-actions">' +
        '<button type="button" class="kj3-btn kj3-btn--primary kj3-btn--xl" data-act="prologue-next" data-step="profile"' + (selP ? '' : ' disabled') + '>' + esc(T('下一步：抽家世', 'Next: household')) + ICON.arrow + '</button>' +
        '<span class="kj3-prologue-hint">' + esc(T('可用数字键 1–4 选择，Enter 继续', 'Keys 1–4 select, Enter continues')) + '</span>' +
        '</div>';
    } else if (step === 'family') {
      body = '<div class="kj3-prologue-head">' +
        '<p class="kj3-kicker">' + esc(T('序章 · 第 2 步', 'Prologue · Step 2')) + '</p>' +
        '<h1 class="kj3-h1">' + esc(T('你带着什么进场？', 'What do you carry in?')) + '</h1>' +
        '<p class="kj3-lead">' + esc(T('家世只改起点资源、传家宝与风险，不改中举线、场额与签袋基础。寒素可以稳，门第也可能被“门路”拖下水。', 'Household changes starting resources, heirloom and risks—not the pass line, quota or bag. A plain house can pass; a great name can be dragged down by “back roads”.')) + '</p>' +
        '</div>' +
        '<div class="kj3-cards kj3-cards--families" role="group" aria-label="' + esc(T('三种家世', 'Three households')) + '">' + fams.map(function (x) { return familyCardHTML(x, selF === x.id); }).join('') + '</div>';
      actions = '<div class="kj3-prologue-actions">' +
        '<button type="button" class="kj3-btn kj3-btn--ghost" data-act="prologue-back">' + esc(T('返回选考区', 'Back to scripts')) + '</button>' +
        '<button type="button" class="kj3-btn kj3-btn--primary kj3-btn--xl" data-act="prologue-next" data-step="family"' + (selF ? '' : ' disabled') + '>' + esc(T('下一步：领开局文房', 'Next: starter kit')) + ICON.arrow + '</button>' +
        '</div>';
    } else if (step === 'starter') {
      var choices = asArray(p.starterChoices);
      if (!choices.length && ctx.ui && ctx.ui.prologue && ctx.ui.prologue.candidates) choices = ctx.ui.prologue.candidates;
      var fixed = p.fixedRelic || (ctx.ui && ctx.ui.prologue && ctx.ui.prologue.fixedRelic);
      var famRelic = p.familyRelic || (ctx.ui && ctx.ui.prologue && ctx.ui.prologue.familyRelic);
      var fixedData = fixed && typeof fixed === 'object' ? fixed : relicById(fixed);
      var famData = famRelic && typeof famRelic === 'object' ? famRelic : relicById(famRelic);
      if (!famData && p.familyId) { var famObj = lookup('family', p.familyId); if (famObj && famObj.relic) famData = relicById(famObj.relic); }
      if (!fixedData && p.profileId) { var profObj0 = lookup('profile', p.profileId); if (profObj0 && profObj0.fixedRelic) fixedData = relicById(profObj0.fixedRelic); }
      var rerolls = p.rerollsLeft != null ? p.rerollsLeft : 1;
      body = '<div class="kj3-prologue-head">' +
        '<p class="kj3-kicker">' + esc(T('序章 · 第 3 步', 'Prologue · Step 3')) + '</p>' +
        '<h1 class="kj3-h1">' + esc(T('领你的开局文房', 'Take your starter trinkets')) + '</h1>' +
        '<p class="kj3-lead">' + esc(T('三选一（必含护卷或灯温件）；另有剧本固定文房与家世传家宝。每卷开考前你都能看清它们怎么触发、触发几次、值多少。', 'Pick one of three (always includes a protection or lamp item); the script grants a fixed trinket and your household an heirloom. Before every paper you can see exactly what each does and how often it triggers.')) + '</p>' +
        '</div>' +
        dotsHTML(v.seed || 1) +
        '<div class="kj3-starter-fixed">' +
          (fixedData ? '<span class="kj3-starter-fixed-item">' + relicIconHTML(fixedData) + '<span><b>' + esc(T('剧本固定', 'Script gift')) + '</b> ' + esc(L(fixedData.name)) + '</span></span>' : '') +
          (famData ? '<span class="kj3-starter-fixed-item">' + relicIconHTML(famData) + '<span><b>' + esc(T('家世传家宝', 'Heirloom')) + '</b> ' + esc(L(famData.name)) + '</span></span>' : '') +
        '</div>' +
        '<div class="kj3-cards kj3-cards--starter" role="group" aria-label="' + esc(T('开局三选一', 'Starter choice')) + '">' + choices.map(function (r) { return relicChoiceCardHTML(r, selS === r.id, 'starter'); }).join('') + '</div>' +
        '<div class="kj3-starter-row">' +
          '<button type="button" class="kj3-btn kj3-btn--ghost" data-act="prologue-reroll"' + (rerolls > 0 ? '' : ' disabled') + '>' + esc(TV('换一批（免费 {n} 次）', 'Reroll (free ×{n})', { n: rerolls })) + '</button>' +
          '<span class="kj3-prologue-hint">' + esc(T('选定后可免费重抽 1 次；开局三选一不出现禁物', 'One free reroll before you commit; forbidden items never appear here')) + '</span>' +
        '</div>';
      actions = '<div class="kj3-prologue-actions">' +
        '<button type="button" class="kj3-btn kj3-btn--ghost" data-act="prologue-back">' + esc(T('返回选家世', 'Back to household')) + '</button>' +
        '<button type="button" class="kj3-btn kj3-btn--primary kj3-btn--xl" data-act="prologue-next" data-step="starter"' + (selS ? '' : ' disabled') + '>' + esc(T('下一步：主考预告', 'Next: examiner briefing')) + ICON.arrow + '</button>' +
        '</div>';
    } else {
      // briefing
      var ex = p.examinerPreview || p.examiner || null;
      var env = p.environmentPreview || p.environment || null;
      var chosenProfile = lookup('profile', selP) || (ctx.ui && ctx.ui.prologue && ctx.ui.prologue.profileObj) || null;
      var line = linesFor(selP);
      // world profiles expose refRate {label,text} and historicalRef; prefer the clean reference text
      var ref = chosenProfile ? ((chosenProfile.refRate && (chosenProfile.refRate.text || chosenProfile.refRate.label)) || chosenProfile.historicalRef || chosenProfile.ref || chosenProfile.historyRef || (chosenProfile.history && chosenProfile.history.note) || '') : '';
      var refText = L(ref);
      var isZhejiang = selP === 'qing-daoguang-zhejiang';
      var zero = '';
      if (isZhejiang) {
        zero = '<p>' + esc(T('约 0.94%——道光年间浙江乡试解额 94 名，伍跃按约一万名考生估算；这是估算，不是实录应试人数，不是全国平均，也不是你的个人概率。', 'About 0.94% — an estimate for Zhejiang’s provincial examination under Daoguang: 94 places on an assumed 10,000 candidates (Wu Yue 2016). It is not a count of actual candidates, a national average, or your personal odds.')) + '</p>';
      } else if (refText) {
        zero = '<p>' + esc(refText) + '</p>';
      }
      var starterName = (ctx.ui && ctx.ui.prologue && ctx.ui.prologue.starterId) || selS;
      var startRelic = starterName ? relicById(starterName) : null;
      body = '<div class="kj3-prologue-head">' +
        '<p class="kj3-kicker">' + esc(T('序章 · 入场', 'Prologue · Entry')) + '</p>' +
        '<h1 class="kj3-h1">' + esc(T('主考预告 · 入场', 'Examiner briefing · Enter the hall')) + '</h1>' +
        '<p class="kj3-lead">' + esc(T('每场开考前公开 1 个主考修正与 1 个环境修正；它们不改规则，只改这场卷子的“脾气”。', 'Before each session one examiner and one setting are announced; they do not change the rules, only the temper of the room.')) + '</p>' +
        '</div>' +
        '<div class="kj3-briefing-grid">' +
          '<div class="kj3-briefing-main">' +
            examinerMiniHTML(ex, env) +
            '<div class="kj3-briefing-facts">' +
              '<div class="kj3-bfact"><span>' + esc(T('本场场额', 'Session quota')) + '</span><b class="kj3-num">' + esc(num((p.quota != null ? p.quota : (v.quota || 1800)))) + '</b><small>' + esc(T('交 2 卷合计；压卷不计', '2 submitted papers; signature excluded')) + '</small></div>' +
              '<div class="kj3-bfact"><span>' + esc(T('中举线', 'Juren line')) + '</span><b class="kj3-num">' + esc(num(line.juren)) + '</b><small>' + esc(T('表现分 P ≥ 线即中举', 'P ≥ line passes')) + '</small></div>' +
              '<div class="kj3-bfact"><span>' + esc(T('结构', 'Structure')) + '</span><b class="kj3-num">3 × 3</b><small>' + esc(T('场 × 天 × 1 卷；每场留 1 压卷', 'sessions × days × 1 paper; 1 signature per session')) + '</small></div>' +
              '<div class="kj3-bfact"><span>' + esc(T('开场文房', 'Starting trinkets')) + '</span><b>' + esc((fixedDataName(p.fixedRelic) || '—') + (famRelicName(p.familyRelic) ? ' · ' + famRelicName(p.familyRelic) : '') + (startRelic ? ' · ' + L(startRelic.name) : '')) + '</b><small>' + esc(T('主考/环境为游戏化修正，不影射真实考官', 'Examiner/setting are game modifiers, not real officials')) + '</small></div>' +
            '</div>' +
            '<button type="button" class="kj3-btn kj3-btn--primary kj3-btn--xl kj3-btn--block" data-act="prologue-enter"><span>' + esc(T('进入号舍 · 开始第 1 场', 'Enter the cells · Start session 1')) + '</span>' + ICON.arrow + '</button>' +
            '<p class="kj3-fine">' + esc(T('入场：明先过科考资格卷（1 卷 3 笔，卷阶 ≥1 过；未过即止步）；清三剧本无资格卷，前情后直接进乡试三场。全程约 5–15 分钟，可随时暂停、刷新续玩。', 'Entry: Ming sits a qualifying paper first (3 strokes, tier ≥1 to pass; fail and you stop there); the three Qing scripts enter the provincial sessions directly. About 5–15 minutes; pause or refresh to resume anytime.')) + '</p>' +
          '</div>' +
          '<aside class="kj3-briefing-side">' +
            '<div class="kj3-refcard">' +
              '<p class="kj3-refcard-kicker">' + esc(T('历史参照 · 口径', 'Historical reference · scope')) + '</p>' +
              zero +
              '<p class="kj3-refcard-note">' + esc(T('场额、签袋、卷阶、卷值、P 线、主考修正均为游戏化约定，不是历史统计；历史参照率不参与任何判定。', 'Quota, slip bag, tier, value, pass lines and examiner modifiers are game conventions, not statistics; historical reference rates enter no calculation.')) + '</p>' +
            '</div>' +
            '<div class="kj3-refcard kj3-refcard--rules">' +
              '<p class="kj3-refcard-kicker">' + esc(T('这一局怎么走', 'How the run flows')) + '</p>' +
              '<ol class="kj3-flowlist">' +
                '<li>' + esc(T('入场：明有科考资格卷 3 笔；清直接入场 → 乡试 3 场 × 3 天 × 1 卷', 'Entry: Ming sits a qualifying paper (3 strokes); Qing enters directly → 3 sessions × 3 days × 1 paper')) + '</li>' +
                '<li>' + esc(T('每卷：选工笔/行笔 → 落笔抽签 → 文思满则反应条 → 收笔抽卷评', 'Each paper: choose Steady/Bold → stroke → surge bar when full → finish for reviews')) + '</li>' +
                '<li>' + esc(T('每场：3 卷留 1 压卷，2 卷合计 ≥ 场额；欠额 2 次榜外', 'Each session: 1 signature excluded, 2 submitted ≥ quota; 2 shortfalls = outside the list')) + '</li>' +
                '<li>' + esc(T('中举 → 桂榜 → 止步或赴京 → 会试 → 殿试 → 结局', 'Pass → Gui Bang → stop or go to the capital → metropolitan → palace → ending')) + '</li>' +
              '</ol>' +
            '</div>' +
          '</aside>' +
        '</div>';
      actions = '<div class="kj3-prologue-actions">' +
        '<button type="button" class="kj3-btn kj3-btn--ghost" data-act="prologue-back">' + esc(T('返回换文房', 'Back to trinkets')) + '</button>' +
        '<button type="button" class="kj3-btn kj3-btn--quiet" data-act="open-help">' + esc(T('先看规则与口径', 'Read rules & sources first')) + '</button>' +
        '</div>';
    }
    return '<div class="kj3-screen kj3-screen--prologue">' +
      bgHTML(ctx) + topbar(ctx) +
      '<main id="kj3-main" class="kj3-prologue" tabindex="-1">' +
        '<div class="kj3-prologue-inner">' +
          '<div class="kj3-prologue-top">' +
            '<div class="kj3-prologue-brand"><span class="kj3-kicker">' + esc(T('序章 · 抽一个无法选择的出身', 'Prologue · A birth you cannot choose')) + '</span></div>' +
            stepsHTML(step) +
          '</div>' +
          body + actions +
        '</div>' +
      '</main>' +
      '</div>';
  }
  function fixedDataName(x) {
    if (!x) return '';
    if (typeof x === 'string') { var r = relicById(x); return r ? L(r.name) : x; }
    return L(x.name || '');
  }
  function famRelicName(x) { return fixedDataName(x); }

  /** starter/reward/shop large choice card. */
  function relicChoiceCardHTML(r, selected, kind) {
    if (!r) return '';
    var hist = r.history || {};
    var tags = Array.isArray(r.tags) ? r.tags : [];
    var histLabel = hist.label || (r.approx ? '游戏化' : '');
    return '<button type="button" class="kj3-rcard' + (selected ? ' is-selected' : '') + (r.forbidden ? ' is-forbidden' : '') + '" data-act="' + (kind === 'shop' ? 'shop-buy' : kind === 'reward' ? 'shop-choose' : 'prologue-pick') + '" data-kind="' + (kind === 'starter' ? 'starter' : '') + '" data-id="' + esc(r.id) + '"' + (kind === 'shop' ? ' data-shop="1"' : '') + ' aria-pressed="' + (selected ? 'true' : 'false') + '">' +
      '<span class="kj3-rcard-top">' + relicIconHTML(r, 'kj3-ico--xl') + '<span class="kj3-rcard-titles"><span class="kj3-rcard-name">' + esc(L(r.name)) + '</span><span class="kj3-rcard-en" lang="en">' + esc((r.name && r.name.en) || '') + '</span><span class="kj3-rcard-meta"><span class="kj3-rarity kj3-rarity--' + esc(r.rarity || 'common') + '">' + esc(rarityLabel(r)) + '</span>' + (kindLabel(r) ? '<span class="kj3-chip">' + esc(kindLabel(r)) + '</span>' : '') + (r.price != null && kind !== 'starter' && kind !== 'reward' ? '<span class="kj3-chip kj3-chip--gold">' + esc(TV('{n} 两', '{n} silver', { n: r.price })) + '</span>' : '') + '</span></span></span>' +
      '<span class="kj3-rcard-summary">' + esc(L(r.summary || '')) + '</span>' +
      '<span class="kj3-rcard-rule"><b>' + esc(T('规则', 'Rule')) + '</b> ' + esc(L(r.rules || r.triggerText || '')) + '</span>' +
      (r.example ? '<span class="kj3-rcard-example"><b>' + esc(T('例', 'Ex')) + '</b> ' + esc(L(r.example)) + '</span>' : '') +
      '<span class="kj3-rcard-foot">' +
        (tags.length ? '<span class="kj3-rcard-tags">' + tags.slice(0, 3).map(function (t) { return '<span class="kj3-chip kj3-chip--soft">' + esc(L(t)) + '</span>'; }).join('') + '</span>' : '') +
        (histLabel ? '<span class="kj3-tag">' + esc(histLabelText(histLabel)) + '</span>' : '') +
        ((kind === 'starter' || kind === 'reward') ? '<span class="kj3-rcard-pick" aria-hidden="true">' + (selected ? ICON.check + ' ' + esc(T('已选', 'Selected')) : esc(T('选它', 'Take it'))) + '</span>' : '') +
      '</span>' +
      '</button>';
  }

  /* ======================================================================
   * 6. Paper main screen (the heart of V3)
   * ==================================================================== */
  function quotaInfo(v) {
    var qi = v.quotaInfo || {};
    var amount = qi.quota != null ? qi.quota : (v.quota != null ? v.quota : 0);
    var submitted = qi.submittedTotal != null ? qi.submittedTotal : (v.submitted != null ? v.submitted : 0);
    var sigId = qi.signatureId != null ? qi.signatureId : (v.signatureId != null ? v.signatureId : null);
    var shortfalls = qi.shortfalls != null ? qi.shortfalls : (v.shortfalls != null ? v.shortfalls : 0);
    var papers = qi.papers || v.sessionPapers || [];
    return { amount: Number(amount) || 0, submitted: Number(submitted) || 0, signatureId: sigId, shortfalls: Number(shortfalls) || 0, papers: papers, remaining: v.remaining != null ? v.remaining : null };
  }

  function nowText(v) {
    var stage = v.stage;
    var paper = v.paper || {};
    var w = v.wensi || {};
    if (stage === 'qualify') {
      var q = v.qualify || {};
      if (!q.paper || q.paper.posture == null) return T('选一种笔法，然后落笔；资格卷 3 笔，卷阶 ≥1 即过。', 'Pick a brush posture, then stroke. 3 strokes; tier ≥1 passes.');
      var qp = q.paper || {};
      if (qp.status === 'finished') return T('资格卷已收笔，看结果。', 'The qualifying paper is closed. Read the result.');
      return TV('落笔（还剩 {n} 笔）；收笔即判定资格卷。', 'Stroke (up to {n} more); finish to be judged.', { n: Math.max(0, (q.maxStrokes || 3) - (qp.strokes || 0)) });
    }
    if (stage === 'event') {
      var ev = v.event || {};
      if (ev.kind === 'night') return T('选一种夜歇（安睡 / 研墨 / 批卷 / 通宵）；它会影响明早的体力、心神与文思。', 'Choose a night rest (sleep / grind ink / review / all-nighter); it shapes tomorrow’s body, mind and inspiration.');
      return T('读完这件事，选一项（或跳过）；事件按顺序一件件处理，选完可能紧接着下一件。', 'Read the incident and choose one option (or skip); events are handled in order, so the next may follow at once.');
    }
    if (stage !== 'paper') return '';
    if (paper.status === 'finished') return T('本卷已定稿，继续下一段。', 'This paper is finished. Continue.');
    if (paper.status === 'ruined') return T('本卷已毁，继续下一卷或收场。', 'This paper is ruined. Continue.');
    if (paper.posture == null) return T('先选工笔（稳）或行笔（险）——开卷后整卷锁定。', 'Choose Steady Brush (safe) or Bold Brush (risky)—locked for the whole paper.');
    if (w.active || paper.needsReaction) return TV('文思泉涌：落笔前先按反应条（第 {i}/{n} 助笔），停在朱心；失手不毁卷。', 'Inspiration surge: press the reaction bar before stroking ({i}/{n}); missing never ruins the paper.', { i: (w.windowTotal || 3) - (w.windowLeft != null ? w.windowLeft : 0) + 1, n: w.windowTotal || 3 });
    var heatNow = Number((v.resources || {}).heat != null ? (v.resources || {}).heat : (v.resources || {}).lamp) || 0;
    if (!paper.canStroke && !paper.canFinish) return T('本卷无法继续落笔；添烛或收笔（看下方原因）。', 'No more strokes possible; reheat or finish (see the reasons below).');
    if (!paper.canStroke && paper.canFinish && heatNow <= 0) return T('灯温为 0：先按「添烛」（T）再落笔；或直接收笔（见好就收）。', 'Lamp at 0: press Reheat (T) before stroking—or finish the paper now.');
    if (paper.canStroke) {
      var free = (paper.maxStrokes != null ? paper.maxStrokes : 8) - (paper.strokes || 0);
      if (free <= 0) return T('本卷已写满；按「收笔」定稿并抽卷评。', 'The paper is full; press Finish to close it and draw reviews.');
      return T('按「落笔」抽 1 张朱批签；见好就收就按「收笔」定稿。', 'Press Stroke to draw a vermilion slip; when ahead, press Finish.');
    }
    return T('按「收笔」定稿并抽卷评。', 'Press Finish to close the paper and draw reviews.');
  }

  /** Derive the paper's slip marks from the engine log when the view has no `marks` array. */
  function deriveMarks(view) {
    var log = (view && view.log) || [];
    var isQ = view && view.stage === 'qualify';
    var lastStart = -1;
    for (var i = 0; i < log.length; i++) {
      var e = log[i];
      if (!e || typeof e !== 'object') continue;
      var txt = String(e.text || '');
      if (isQ) { if (e.type === 'qualify' && /(开始|begins?|starts?)/i.test(txt)) lastStart = i; }
      else if (e.type === 'paper-start') lastStart = i;
    }
    var marks = [];
    var inWindow = false;
    for (var j = lastStart + 1; j < log.length; j++) {
      var x = log[j];
      if (!x || typeof x !== 'object') continue;
      if (x.type === 'recopy') { marks = []; continue; }
      if (x.type === 'wensi-open') { inWindow = true; continue; }
      if (x.type === 'window-end') { inWindow = false; continue; }
      if (x.type === 'ruin') { marks.push({ slip: 'break', band: null, window: inWindow }); continue; }
      if (['stroke', 'great', 'break'].indexOf(x.type) >= 0 && x.ticket && ['break', 'damage', 'hold', 'success', 'great'].indexOf(x.ticket) >= 0) {
        var prev = log[j - 1];
        var band = prev && prev.type === 'reaction' && j - 1 > lastStart ? prev.band : null;
        marks.push({ slip: x.ticket, band: band, window: inWindow });
      }
    }
    return marks;
  }

  function marksHTML(paper, lastStroke, opts, view) {
    opts = opts || {};
    var max = paper.maxStrokes != null ? paper.maxStrokes : (opts.maxStrokes || 8);
    var marks = Array.isArray(paper.marks) ? paper.marks : null;
    if (!marks) marks = deriveMarks(view || (opts && opts.view));
    var normalCount = paper.strokes != null ? paper.strokes : marks.length;
    var out = '';
    marks.forEach(function (m, i) {
      var key = typeof m === 'string' ? m : (m.slip || m.key || m.tone || 'hold');
      if (key && typeof key === 'object') key = key.key || key.id || 'hold';
      var rawBand = m && (m.band || (m.reaction && m.reaction.band));
      var band = rawBand ? bandInfo(rawBand) : null;
      var cap = band && band.key !== 'fair' ? band.label : '';
      out += ticketMarkHTML(key, {
        cls: 'kj3-mark--in' + (i === marks.length - 1 ? ' is-last' : '') + (m && m.window ? ' kj3-mark--window' : ''),
        title: TV('第 {n} 笔：{s}', 'Stroke {n}: {s}', { n: i + 1, s: slipLabel(key) + (band ? ' · ' + band.label : '') }),
        label: TV('第 {n} 笔：{s}', 'Stroke {n}: {s}', { n: i + 1, s: slipLabel(key) + (band ? ' · ' + band.label : '') }),
        caption: cap || ''
      });
    });
    var empties = Math.max(0, max - normalCount);
    for (var j = 0; j < empties; j++) {
      out += '<span class="kj3-mark kj3-mark--empty' + (j === 0 ? ' is-next' : '') + '" aria-hidden="true"><span class="kj3-mark-glyph">' + (j === 0 ? '＋' : '') + '</span></span>';
    }
    return '<div class="kj3-marks" role="group" aria-label="' + esc(TV('卷面笔迹：已落 {n} 笔', 'Paper marks: {n} strokes', { n: marks.length })) + '">' + out + '</div>';
  }

  /** last stroke receipt (签 / 反应 / 文房 / 主考 / 卷阶 / 卷值). */
  function receiptHTML(v, ctx) {
    var ls = v.lastStroke;
    if (!ls) {
      if (v.stage === 'qualify') return '';
      return '<div class="kj3-receipt kj3-receipt--hint">' +
        '<span class="kj3-receipt-kicker">' + esc(T('朱批回执', 'Vermilion receipt')) + '</span>' +
        '<p>' + esc(T('本卷尚未落笔。落笔后这里会拆开每一笔：签、反应、文房、主考、卷阶、卷值。', 'No stroke yet. After each stroke this receipt breaks down slip, reaction, trinkets, examiner, tier and value.')) + '</p>' +
        '</div>';
    }
    var uiS = (ctx && ctx.ui) || {};
    var slipKey = ls.slipKey || ls.key || null;
    if (ls.slip && typeof ls.slip === 'string') slipKey = ls.slip;
    else if (ls.slip && typeof ls.slip === 'object') slipKey = ls.slip.key || ls.slip.id || ls.slip.tone || 'hold';
    if (!slipKey) slipKey = 'hold';
    if (['break', 'damage', 'hold', 'success', 'great'].indexOf(slipKey) < 0) slipKey = 'hold';
    var sTone = (slipData(slipKey) || {}).tone || 'hold';
    var react = ls.reaction;
    var reactHTML = '';
    if (react && react.band) {
      var b = bandInfo(react.band);
      reactHTML = '<span class="kj3-react-tag kj3-react-tag--' + esc(b.cls) + '">' + esc(T('反应', 'Bar')) + ' ' + esc(b.label) + ' ' + esc(mult(react.r != null ? react.r : b.mult)) +
        (react.assist ? ' · ' + esc(T('辅助', 'assist')) : '') + (react.upgraded || react.upgrade ? ' · ' + esc(T('升签', 'upgraded')) : '') + '</span>';
    }
    var rawKey = ls.rawTicket && typeof ls.rawTicket === 'string' ? ls.rawTicket : null;
    if (rawKey && rawKey !== slipKey && ['break', 'damage', 'hold', 'success', 'great'].indexOf(rawKey) >= 0) {
      reactHTML += '<span class="kj3-fxchip">' + esc(T('原签 ', 'raw ')) + esc(slipGlyph(rawKey)) + ' ' + esc(slipLabel(rawKey)) + ' → ' + esc(slipLabel(slipKey)) + '</span>';
    }
    var before = ls.before || uiS.prevAfter || {};
    var after = ls.after || {};
    var d = ls.deltas || uiS.lastDeltas || {};
    var deltas = [];
    function deltaLine(label, key, val) {
      var bv = before[key], av = after[key];
      var dv = val != null ? val : (d && d[key] != null ? d[key] : (bv != null && av != null ? av - bv : null));
      if (dv == null && av == null) return '';
      var txt = '';
      if (bv != null && av != null) txt = esc(num(bv)) + ' → ' + esc(num(av));
      else if (av != null) txt = esc(num(av));
      else if (dv != null) txt = esc(signed(dv));
      return '<span class="kj3-delta"><span class="kj3-delta-k">' + esc(label) + '</span><span class="kj3-delta-v kj3-num">' + txt + '</span>' + (dv != null ? '<span class="kj3-delta-d kj3-num ' + (dv > 0 ? 'is-up' : dv < 0 ? 'is-down' : '') + '">' + esc(signed(dv)) + '</span>' : '') + '</span>';
    }
    deltas.push(deltaLine(T('卷阶', 'Tier'), 'tier', d.tier));
    deltas.push(deltaLine(T('卷值', 'Value'), 'value', d.value));
    deltas.push(deltaLine(T('文思', 'Inspiration'), 'wensi', d.wensi));
    deltas.push(deltaLine(T('灯温', 'Lamp'), 'heat', d.heat));
    deltas.push(deltaLine(T('体力', 'Body'), 'body', d.body));
    var effects = [];
    if (Array.isArray(ls.effects)) ls.effects.forEach(function (e) { effects.push(e); });
    if (Array.isArray(uiS.lastTriggers)) uiS.lastTriggers.forEach(function (e) { effects.push(e); });
    var fxHTML = '';
    if (effects.length) {
      fxHTML = '<div class="kj3-receipt-fx"><span class="kj3-receipt-fxlabel">' + esc(T('触发', 'Triggers')) + '</span>' + effects.map(function (e) {
        var txt = typeof e === 'string' ? e : (L(e.text) || (L(e.name) + (e.delta != null ? ' ' + signed(e.delta) : '')));
        return '<span class="kj3-fxchip' + (e && e.delta != null && e.delta < 0 ? ' is-neg' : '') + '">' + esc(txt) + '</span>';
      }).join('') + '</div>';
    }
    var hits = Array.isArray(ls.patternHits) ? ls.patternHits : (Array.isArray(ls.patterns) ? ls.patterns : []);
    var hitHTML = hits.length ? '<div class="kj3-receipt-fx"><span class="kj3-receipt-fxlabel">' + esc(T('卷式', 'Pattern')) + '</span>' + hits.map(function (p) { return '<span class="kj3-fxchip kj3-fxchip--gold">' + esc(typeof p === 'string' ? p : L(p.name || p.id || '')) + '</span>'; }).join('') + '</div>' : '';
    var extras = [];
    if (ls.converted || ls.forced) extras.push('<span class="kj3-fxchip">' + esc(T('改判', 'Converted')) + '</span>');
    if (ls.redrawn) extras.push('<span class="kj3-fxchip">' + esc(T('重抽', 'Redrawn')) + '</span>');
    if (ls.window) extras.push('<span class="kj3-fxchip kj3-fxchip--gold">' + esc(T('文思助笔', 'Surge stroke')) + '</span>');
    if (ls.protected || ls.protectUsed) extras.push('<span class="kj3-fxchip">' + esc(T('护卷已用', 'Protection used')) + '</span>');
    var note = L(ls.note || ls.reason || (slipKey === 'break' ? T('破卷：本卷毁，卷值作废；仍可开下一卷。', 'Ruin: this paper is void; you may start the next one.') : ''));
    return '<div class="kj3-receipt kj3-receipt--' + esc(sTone) + '">' +
      '<div class="kj3-receipt-head">' +
        '<span class="kj3-receipt-kicker">' + esc(TV('上一笔 · 第 {n} 笔', 'Last stroke · #{n}', { n: ls.index || ls.strokeIndex || '' })) + '</span>' +
        '<span class="kj3-slip-tag kj3-slip-tag--' + esc(sTone) + '">' + esc(slipGlyph(slipKey)) + ' ' + esc(slipLabel(slipKey)) + '</span>' +
        reactHTML + extras.join('') +
      '</div>' +
      '<div class="kj3-receipt-deltas">' + deltas.join('') + '</div>' +
      (fxHTML || hitHTML ? '<div class="kj3-receipt-effects">' + fxHTML + hitHTML + '</div>' : '') +
      (note ? '<p class="kj3-receipt-note">' + esc(note) + '</p>' : '') +
      '</div>';
  }

  function oddsPanelHTML(ctx, v, opts) {
    opts = opts || {};
    var paper = v.paper || {};
    var w = v.wensi || {};
    var win = ((w.active || paper.needsReaction || (v.wensiWindow && v.wensiWindow.active)) && v.oddsWindow) ? v.oddsWindow : null;
    var odds = win || v.odds || {};
    var counts = win ? (v.oddsWindowCounts || odds.counts || {}) : (v.oddsCounts || odds.counts || {});
    var total = counts.total != null ? counts.total : (odds.total != null ? odds.total : null);
    var modeNote = win ? T('文思窗口签袋（破卷已移除）', 'Surge window bag (no ruin)') : (paper.posture === 'xing' ? T('行笔签袋', 'Bold Brush bag') : paper.posture === 'gong' ? T('工笔签袋', 'Steady Brush bag') : T('基础签袋', 'Base bag'));
    var rows = SLIP_ORDER.map(function (k) {
      var s = slipData(k);
      var p = Number(odds[k]) || 0;
      var c = counts[k];
      return '<li class="kj3-sliprow kj3-sliprow--' + esc(s.tone) + '">' +
        '<span class="kj3-sliprow-sym" aria-hidden="true">' + esc(s.glyph) + '</span>' +
        '<span class="kj3-sliprow-name">' + esc(slipLabel(k)) + '</span>' +
        '<span class="kj3-sliprow-count kj3-num">' + (c != null ? esc(c) + (total ? '/' + esc(total) : '') : '') + '</span>' +
        '<span class="kj3-sliprow-bar" aria-hidden="true"><i style="width:' + Math.max(0.6, p * 100).toFixed(1) + '%"></i></span>' +
        '<span class="kj3-sliprow-pct kj3-num">' + esc(pct(p)) + '</span>' +
        '</li>';
    }).join('');
    var special = '';
    var specials = Array.isArray(v.specialTickets) ? v.specialTickets : [];
    if (specials.length) {
      special = '<div class="kj3-slipbag-special"><p class="kj3-slipbag-sub">' + esc(T('特殊签', 'Special slips')) + '</p>' + specials.map(function (t) {
        return '<span class="kj3-special-tag" title="' + esc(L(t.summary || t.rules || '')) + '">' + esc(L(t.name || t)) + '</span>';
      }).join('') + '</div>';
    } else {
      special = '<p class="kj3-slipbag-note">' + esc(T('特殊签：本版（1.0）未启用，签袋仅五类朱批签 + 文房改签。', 'Special slips are not enabled in 1.0: five vermilion slips plus trinket modifiers only.')) + '</p>';
    }
    var sources = [];
    if (v.oddsSources) {
      if (Array.isArray(v.oddsSources)) sources = v.oddsSources.map(L);
      else if (typeof v.oddsSources === 'object') sources = Object.keys(v.oddsSources).map(function (k) { return L(v.oddsSources[k]); });
    }
    var srcHTML = sources.length ? '<details class="kj3-oddsrc"><summary>' + esc(T('概率构成来源', 'Where the odds come from')) + '</summary><ul>' + sources.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></details>' : '';
    return '<section class="kj3-panel kj3-slipbag" aria-label="' + esc(T('签袋概率', 'Slip bag odds')) + '">' +
      '<header class="kj3-panel-head"><h2>' + esc(T('朱批签袋', 'Vermilion slip bag')) + '</h2><span class="kj3-panel-meta">' + esc(modeNote) + (total ? ' · ' + esc(TV('{n} 签', '{n} slips', { n: total })) : '') + '</span></header>' +
      '<ul class="kj3-sliprows">' + rows + '</ul>' +
      '<div class="kj3-slipbag-legend"><span>' + esc(T('破卷：本卷毁（护卷可改判）', 'Ruin: paper destroyed (protection may convert)')) + '</span><span>' + esc(T('败 −1 阶 · 平 +1 文思 · 佳 +1 阶 · 神 +2 阶', 'Flaw −1 tier · Plain +1 insp · Fine +1 tier · Inspired +2 tiers')) + '</span></div>' +
      special + srcHTML +
      '</section>';
  }

  function relicsBarHTML(ctx, v) {
    var relics = Array.isArray(v.relics) ? v.relics : [];
    var consumables = Array.isArray(v.consumables) ? v.consumables : [];
    var slots = [];
    for (var i = 0; i < 6; i++) slots.push(relics[i] || null);
    var trigs = relics.map(function (r) {
      var n = 0;
      if (r.triggers && typeof r.triggers === 'object') n = Object.keys(r.triggers).reduce(function (a, k) { return a + (Number(r.triggers[k]) || 0); }, 0);
      else if (typeof r.triggers === 'number') n = r.triggers;
      return { name: L(r.name), n: n, gain: r.sessionGain };
    }).filter(function (x) { return x.n > 0 || x.gain; });
    return '<section class="kj3-panel kj3-relicbar" aria-label="' + esc(T('文房栏', 'Trinkets')) + '">' +
      '<header class="kj3-panel-head"><h2>' + esc(T('文房', 'Trinkets')) + '</h2><span class="kj3-panel-meta">' + esc(TV('{n}/6 槽', '{n}/6 slots', { n: relics.length })) + ' · ' + esc(T('点开看 9 项卡', 'tap for full card')) + '</span></header>' +
      '<div class="kj3-slots">' + slots.map(function (r) {
        if (r) return relicSlotHTML(r, { kind: 'relic' });
        return '<span class="kj3-slot kj3-slot--empty" aria-hidden="true"><span class="kj3-slot-empty-plus">＋</span></span>';
      }).join('') + '</div>' +
      (consumables.length ? '<div class="kj3-consbar"><span class="kj3-consbar-label">' + esc(T('消耗', 'Use')) + '</span>' + consumables.map(function (c) {
        return '<button type="button" class="kj3-cons" data-act="open-relic" data-kind="consumable" data-id="' + esc(c.id) + '" title="' + esc(L(c.name) + ' · ' + L(c.summary || '')) + '">' + relicIconHTML(c) + '<span>' + esc(L(c.name)) + '</span>' + (c.count != null ? '<b class="kj3-num">×' + esc(c.count) + '</b>' : '') + '</button>';
      }).join('') + '</div>' : '') +
      (trigs.length ? '<p class="kj3-relicbar-trigs">' + esc(T('本场触发：', 'This session: ')) + trigs.map(function (t) { return esc(t.name) + ' ' + (t.gain != null ? signed(t.gain) : '×' + t.n); }).join(' · ') + '</p>' : '') +
      '</section>';
  }

  function wensiPanelHTML(v) {
    var w = v.wensi || {};
    var ww = v.wensiWindow || {};
    var val = w.value != null ? w.value : 0;
    var thr = w.threshold != null ? w.threshold : 10;
    var pips = '';
    for (var i = 0; i < thr; i++) pips += '<i class="' + (i < val ? 'on' : '') + '"></i>';
    var active = !!(w.active || ww.active || (v.paper && v.paper.needsReaction));
    var rws = w.rwsPreview != null ? w.rwsPreview : w.rws;
    var combo = w.combo;
    var comboOn = combo === true || (combo && typeof combo === 'object' && combo.eligible);
    var winTotal = w.windowTotal != null ? w.windowTotal : (ww.total != null ? ww.total : 3);
    var winLeft = w.windowLeft != null ? w.windowLeft : (ww.left != null ? ww.left : 0);
    var hint;
    if (active) hint = '<b>' + esc(T('文思泉涌进行中', 'Surge in progress')) + '</b> · ' + esc(TV('剩余 {n} 助笔（先按反应条）', '{n} surge strokes left (bar first)', { n: winLeft }));
    else if (w.willOpen) hint = '<b>' + esc(T('文思已满：下一笔进入文思泉涌', 'Inspiration full: next stroke opens the surge')) + '</b> · ' + esc(TV('{n} 助笔 · 先按反应条', '{n} strokes · bar first', { n: winTotal }));
    else hint = esc(TV('满 {t} 点 → 下一笔进入文思泉涌（3 助笔，先按反应条）', 'At {t}: next stroke enters a 3-stroke surge (reaction bar first)', { t: thr }));
    return '<section class="kj3-panel kj3-wensipanel" aria-label="' + esc(T('文思与卷式', 'Inspiration & patterns')) + '">' +
      '<header class="kj3-panel-head"><h2>' + esc(T('文思', 'Inspiration')) + '</h2><span class="kj3-panel-meta kj3-num">' + esc(val + ' / ' + thr) + '</span></header>' +
      '<div class="kj3-wensibar' + (active ? ' is-active' : '') + '" role="img" aria-label="' + esc(TV('文思 {v}/{t}', 'Inspiration {v}/{t}', { v: val, t: thr })) + '">' + pips + '</div>' +
      '<p class="kj3-wensihint">' + hint + '</p>' +
      ((rws != null && rws !== 1) || comboOn ? '<div class="kj3-wensimeta">' + (rws != null ? '<span>' + esc(T('本卷笔意倍率', 'R_ws preview')) + ' <b class="kj3-num">' + esc(mult(rws)) + '</b></span>' : '') + (comboOn ? '<span>' + esc(T('连笔就绪：下一笔命中 r +0.25', 'Combo ready: next hit r +0.25')) + '</span>' : '') + '</div>' : '') +
      patternsHTML((v.paper && v.paper.progress) || []) +
      '</section>';
  }

  function actionsHTML(v, ctx) {
    var paper = v.paper || {};
    var w = v.wensi || {};
    var res = v.resources || {};
    var locked = paper.posture != null;
    var canStroke = paper.canStroke !== false;
    var canReheat = paper.canReheat !== false;
    var canFinish = paper.canFinish !== false;
    var heat = Number(res.heat != null ? res.heat : res.lamp) || 0;
    var silver = Number(res.silver) || 0;
    var body = Number(res.body) || 0;
    var rh = v.reheat || { silverCost: 1, bodyCost: 2, add: 30 };
    var rSilver = rh.silverCost != null ? Number(rh.silverCost) : 1;
    var rBody = rh.bodyCost != null ? Number(rh.bodyCost) : 2;
    var rAdd = rh.add != null ? Number(rh.add) : 30;
    var reheatOk = canReheat && heat < 100 && silver >= rSilver && body >= rBody;
    var reheatReason = '';
    if (!canReheat) reheatReason = T('当前不能添烛', 'Cannot reheat now');
    else if (heat >= 100) reheatReason = T('灯温已满（100）', 'Lamp already full (100)');
    else if (silver < rSilver) reheatReason = TV('银两不足（需 {n} 两）', 'Not enough silver (need {n})', { n: rSilver });
    else if (body < rBody) reheatReason = TV('体力不足（需 {n}）', 'Not enough body (need {n})', { n: rBody });
    var strokeReason = '';
    if (!canStroke) {
      if (!locked) strokeReason = T('先开卷选笔法', 'Choose a posture first');
      else if (heat <= 0) strokeReason = T('灯温为 0：先添烛或收笔', 'Lamp at 0: reheat or finish');
      else if (body <= 0 || Number(res.mind) <= 0) strokeReason = T('身心不支：先恢复或收笔', 'Body/mind exhausted: recover or finish');
      else if (paper.status !== 'open') strokeReason = T('本卷已定稿', 'Paper closed');
      else strokeReason = T('当前不能落笔（见原因）', 'Cannot stroke now');
    }
    var finishReason = canFinish ? '' : T('当前不能收笔', 'Cannot finish now');
    var needReact = paper.needsReaction || (v.needsReaction != null ? v.needsReaction : false) || !!(v.wensiWindow && v.wensiWindow.active);
    var free = (paper.maxStrokes != null ? paper.maxStrokes : 8) - (paper.strokes || 0);
    var strokeLabel = needReact ? T('落笔 · 文思泉涌（先按反应条）', 'Stroke · Surge (bar first)') : (free <= 1 ? T('落笔 · 最后一笔', 'Stroke · last stroke') : T('落笔（抽朱批签）', 'Stroke (draw a slip)'));
    var drain = paper.posture === 'xing' ? 7 : 4;
    var rhNotes = (rh.notes && rh.notes.length) ? ' · ' + rh.notes.map(L).join(' / ') : '';
    return '<div class="kj3-actions" role="group" aria-label="' + esc(T('落笔与收笔', 'Stroke actions')) + '">' +
      '<button type="button" class="kj3-btn kj3-btn--primary kj3-btn--xl kj3-action kj3-action--stroke' + (needReact ? ' is-surge' : '') + '" data-act="stroke"' + (canStroke ? '' : ' disabled') + ' title="' + esc(strokeReason || T('抽 1 张朱批签', 'Draw 1 vermilion slip')) + '">' +
        '<span class="kj3-action-main">' + esc(strokeLabel) + '</span>' +
        '<span class="kj3-action-sub">' + (needReact ? esc(T('文思泉涌 · 先按反应条再抽签', 'Surge: bar first, then draw')) : esc(TV('还剩 {n} 笔 · 每笔灯温 −{h}', '{n} strokes left · lamp −{h} each', { n: Math.max(0, free), h: drain }))) + '</span>' +
        '<span class="kj3-action-key">' + kbd('Space') + '</span>' +
      '</button>' +
      '<button type="button" class="kj3-btn kj3-btn--ghost kj3-action kj3-action--reheat" data-act="reheat"' + (reheatOk ? '' : ' disabled') + ' title="' + esc(reheatReason || TV('添烛：灯温 +{a}，银两 −{s}，体力 −{b}', 'Reheat: lamp +{a}, silver −{s}, body −{b}', { a: rAdd, s: rSilver, b: rBody })) + '">' +
        '<span class="kj3-action-main">' + esc(T('添烛', 'Reheat')) + '</span>' +
        '<span class="kj3-action-sub">' + esc(rSilver === 0 ? TV('灯温 +{a} · 体力 −{b} · 寒素免银两', 'Lamp +{a} · body −{b} · no silver (plain living)', { a: rAdd, b: rBody }) : TV('灯温 +{a} · 银两 −{s} · 体力 −{b}', 'Lamp +{a} · silver −{s} · body −{b}', { a: rAdd, s: rSilver, b: rBody }) + rhNotes) + '</span>' +
        '<span class="kj3-action-key">' + kbd('T') + '</span>' +
      '</button>' +
      '<button type="button" class="kj3-btn kj3-btn--ghost kj3-action kj3-action--finish" data-act="finish-paper"' + (canFinish ? '' : ' disabled') + ' title="' + esc(finishReason || T('收笔：本卷定稿，不可再落笔；抽 1–2 枚卷评', 'Finish: close the paper; draw 1–2 reviews')) + '">' +
        '<span class="kj3-action-main">' + esc(T('收笔（定稿 · 抽卷评）', 'Finish (close · draw reviews)')) + '</span>' +
        '<span class="kj3-action-sub">' + esc(T('见好就收：本卷定稿后不可再落笔', 'Lock the paper in; no more strokes')) + '</span>' +
        '<span class="kj3-action-key">' + kbd('S') + '</span>' +
      '</button>' +
      '</div>';
  }

  function paperMainHTML(ctx) {
    var v = ctx.view || {};
    var paper = v.paper || {};
    var res = v.resources || {};
    var w = v.wensi || {};
    var q = quotaInfo(v);
    var pv = v.preview || {};
    var posture = paper.posture;
    var isOpen = posture == null;
    var tier = paper.level != null ? paper.level : (paper.tier != null ? paper.tier : 0);
    var value = paper.value != null ? paper.value : 0;
    var max = paper.maxStrokes != null ? paper.maxStrokes : 8;
    var strokes = paper.strokes != null ? paper.strokes : 0;
    var allMarks = Array.isArray(paper.marks) ? paper.marks : deriveMarks(v);
    var windowMarks = allMarks.filter(function (m) { return m && m.window; }).length;
    var strokeTxt = TV('已落 {n}/{m} 笔', '{n}/{m} strokes', { n: strokes, m: max }) + (windowMarks ? ' · ' + TV('文思助笔 {k}', '+{k} surge', { k: windowMarks }) : '');
    var diff = q.amount - q.submitted;
    var compare = ctx.ui && ctx.ui.compare;
    return '<div class="kj3-paper-wrap">' +
      '<div class="kj3-paper-main">' +
        (isOpen ? openPaperHTML(ctx) : '') +
        '<div class="kj3-hero">' +
          '<div class="kj3-hero-left">' +
            '<p class="kj3-kicker"><span class="kj3-kicker-line" aria-hidden="true"></span>' + esc(TV('第 {s} 场 · 第 {d} 天', 'Session {s} · Day {d}', { s: v.session || 1, d: v.day || 1 })) + ' · ' + esc(TV('第 {i}/3 卷', 'Paper {i}/3', { i: v.paperIndex || paper.index || 1 })) + '</p>' +
            '<h1 class="kj3-hero-title">' + esc(TV('第 {i} 卷', 'Paper {i}', { i: v.paperIndex || paper.index || 1 })) + '</h1>' +
            '<p class="kj3-hero-posture">' +
              (posture === 'gong' ? '<span class="kj3-posture kj3-posture--gong">' + esc(T('工笔 · 稳', 'Steady Brush')) + '</span>' : posture === 'xing' ? '<span class="kj3-posture kj3-posture--xing">' + esc(T('行笔 · 险', 'Bold Brush')) + '</span>' : '<span class="kj3-posture kj3-posture--open">' + esc(T('开卷前 · 未定笔法', 'Open · posture not set')) + '</span>') +
              '<span class="kj3-hero-strokes">' + esc(strokeTxt) + '</span>' +
            '</p>' +
            '<div class="kj3-hero-stats">' +
              '<div class="kj3-stat"><span class="kj3-stat-k">' + esc(T('卷阶', 'Paper tier')) + '</span><span class="kj3-stat-v kj3-num">' + esc(tier > 0 ? '+' + tier : String(tier)) + '</span><span class="kj3-stat-sub">/ 30</span></div>' +
              '<div class="kj3-stat kj3-stat--value"><span class="kj3-stat-k">' + esc(T('卷值', 'Paper value')) + '</span><span class="kj3-stat-v kj3-num">' + esc(num(value)) + '</span><span class="kj3-stat-sub">' + esc(T('游戏化', 'game value')) + '</span></div>' +
              '<div class="kj3-stat kj3-stat--goal"><span class="kj3-stat-k">' + esc(T('本场场额差', 'Session gap')) + '</span><span class="kj3-stat-v kj3-num ' + (diff > 0 ? 'is-short' : 'is-ok') + '">' + (diff > 0 ? '−' + esc(num(diff)) : '+' + esc(num(-diff))) + '</span><span class="kj3-stat-sub">' + (diff > 0 ? esc(T('还差', 'to go')) : esc(T('已达标', 'met'))) + '</span></div>' +
            '</div>' +
            '<div class="kj3-gauges">' +
              '<div class="kj3-gauge' + (Number(res.heat) < 30 ? ' is-low' : Number(res.heat) >= 80 ? ' is-high' : '') + '"><span class="kj3-gauge-k">' + ICON.flame + esc(T('灯温', 'Lamp')) + '</span><span class="kj3-gauge-bar" role="img" aria-label="' + esc(TV('灯温 {n}/100', 'Lamp {n}/100', { n: Math.round(Number(res.heat) || 0) })) + '"><i style="width:' + Math.max(0, Math.min(100, Number(res.heat) || 0)) + '%"></i></span><span class="kj3-gauge-v kj3-num">' + esc(Math.round(Number(res.heat) || 0)) + '</span></div>' +
              '<div class="kj3-gauge' + (w.active ? ' is-wensi' : '') + '"><span class="kj3-gauge-k">' + esc(T('文思', 'Insp.')) + '</span><span class="kj3-gauge-bar kj3-gauge-bar--wensi" role="img" aria-label="' + esc(TV('文思 {v}/{t}', 'Inspiration {v}/{t}', { v: w.value != null ? w.value : 0, t: w.threshold != null ? w.threshold : 10 })) + '"><i style="width:' + Math.max(0, Math.min(100, 100 * (Number(w.value) || 0) / (Number(w.threshold) || 10))) + '%"></i></span><span class="kj3-gauge-v kj3-num">' + esc((w.value != null ? w.value : 0) + '/' + (w.threshold != null ? w.threshold : 10)) + '</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="kj3-hero-paper">' +
            '<div class="kj3-scroll">' +
              '<div class="kj3-scroll-head"><span class="kj3-scroll-title">' + esc(T('朱卷', 'Vermilion paper')) + ' · ' + esc(TV('第 {i} 卷', 'Paper {i}', { i: v.paperIndex || paper.index || 1 })) + '</span><span class="kj3-scroll-meta">' + esc(paper.status === 'finished' ? T('已定稿', 'Closed') : paper.status === 'ruined' ? T('已毁卷', 'Ruined') : T('书写中', 'In progress')) + ' · ' + esc(strokeTxt) + '</span></div>' +
              marksHTML(paper, v.lastStroke, { maxStrokes: max }, v) +
              '<div class="kj3-marks-legend" aria-hidden="true">' + SLIP_ORDER.map(function (k) { var sd = slipData(k); return '<span class="kj3-marks-legend-i kj3-marks-legend-i--' + esc(sd.tone) + '"><b>' + esc(sd.glyph) + '</b>' + esc(slipShort(k)) + '</span>'; }).join('') + '<span class="kj3-marks-legend-hint">' + esc(T('朱圈=佳 · 双圈=神 · 横线=平 · 斜笔=败 · 墨团=破', 'circle=Fine · double=Inspired · dash=Plain · slash=Flaw · blot=Ruin')) + '</span></div>' +
              (paper.reviews && paper.reviews.length ? '<div class="kj3-scroll-reviews">' + paper.reviews.map(function (rv) { var r = typeof rv === 'string' ? reviewById(rv) : rv; return '<span class="kj3-review-pill kj3-review-pill--' + esc((r && (r.pool || r.type)) || 'positive') + '">' + esc(r ? L(r.name) : L(rv)) + '</span>'; }).join('') + '</div>' : '') +
              '<div class="kj3-scroll-foot"><span>' + esc(T('卷式', 'Patterns')) + '</span>' + (patternsHTML(paper.progress || [], { compact: true }) || '<span class="kj3-scroll-foot-none">' + esc(T('尚无卷式进度', 'no pattern progress yet')) + '</span>') + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        (isOpen ? '' : actionsHTML(v, ctx)) +
        '<div class="kj3-paper-tools">' +
          '<button type="button" class="kj3-btn kj3-btn--quiet kj3-btn--sm" data-act="toggle-compare" aria-expanded="' + (compare ? 'true' : 'false') + '">' + esc(T('比较两套概率（工笔 / 行笔）', 'Compare both odds (Steady / Bold)')) + '</button>' +
          '<button type="button" class="kj3-btn kj3-btn--quiet kj3-btn--sm" data-act="open-log">' + esc(T('本局日志', 'Run log')) + '</button>' +
          '<button type="button" class="kj3-btn kj3-btn--quiet kj3-btn--sm" data-act="open-help">' + esc(T('规则与术语', 'Rules & terms')) + '</button>' +
          (ctx.ui && ctx.ui.showNow === false ? '' : '') +
        '</div>' +
        (compare ? comparePanelHTML(ctx) : '') +
        receiptHTML(v, ctx) +
      '</div>' +
      '<aside class="kj3-side">' +
        oddsPanelHTML(ctx, v) +
        relicsBarHTML(ctx, v) +
        wensiPanelHTML(v) +
        examinerMiniHTML(v.examiner, v.environment) +
      '</aside>' +
      '</div>';
  }

  function comparePanelHTML(ctx) {
    var v = ctx.view || {};
    var by = v.oddsByPosture || {};
    var gong = by.gong || (v.paper && v.paper.posture === 'gong' ? v.odds : null) || {};
    var xing = by.xing || (v.paper && v.paper.posture === 'xing' ? v.odds : null) || {};
    var pv = v.preview || {};
    var cur = v.paper && v.paper.posture;
    function col(title, sub, odds, cls, locked) {
      return '<div class="kj3-cmpcol kj3-cmpcol--' + cls + (cur === cls ? ' is-current' : '') + '">' +
        '<p class="kj3-cmpcol-head"><b>' + esc(title) + '</b>' + (cur === cls ? ' <span class="kj3-tag">' + esc(T('本卷已锁', 'locked this paper')) + '</span>' : '') + '</p>' +
        '<p class="kj3-cmpcol-sub">' + esc(sub) + '</p>' +
        probStripHTML(odds, { compact: true, bars: true }) +
        '</div>';
    }
    return '<div class="kj3-compare" role="region" aria-label="' + esc(T('两套概率对比', 'Odds comparison')) + '">' +
      col(T('工笔 · 稳', 'Steady Brush'), T('破/败低、平笔多；灯温 −4、体力 −1 每笔', 'Low ruin/flaw, many plain strokes; lamp −4, body −1 per stroke'), gong, 'gong') +
      col(T('行笔 · 险', 'Bold Brush'), T('佳/神多、破/败高；灯温 −7、体力 −2 每笔', 'More fine/inspired, higher ruin/flaw; lamp −7, body −2 per stroke'), xing, 'xing') +
      '<p class="kj3-compare-note">' + esc(T('开卷时二选一，整卷锁定；这里只做对比预览，不会改变笔法。', 'You choose once at open and it locks for the paper; this is a preview only.')) + '</p>' +
      '</div>';
  }

  function openPaperHTML(ctx) {
    var v = ctx.view || {};
    var paper = v.paper || {};
    var by = v.oddsByPosture || {};
    var pick = ctx.ui && ctx.ui.pickPosture;
    var pv = v.preview || {};
    var q = quotaInfo(v);
    var cfgPost = (root.KJ3Config && root.KJ3Config.posture) || { gong: { heat: 4, body: 1 }, xing: { heat: 7, body: 2 } };
    function card(kind) {
      var isGong = kind === 'gong';
      var odds = by[kind] || (paper.posture === kind ? v.odds : null) || {};
      var sel = pick === kind;
      var pc = cfgPost[kind] || { heat: isGong ? 4 : 7, body: isGong ? 1 : 2 };
      var total = odds.total != null ? odds.total : (odds.counts && odds.counts.total) || null;
      return '<button type="button" class="kj3-posturecard kj3-posturecard--' + kind + (sel ? ' is-selected' : '') + '" data-act="pick-posture" data-posture="' + kind + '" aria-pressed="' + (sel ? 'true' : 'false') + '">' +
        '<span class="kj3-posturecard-head"><span class="kj3-posturecard-title">' + (isGong ? esc(T('工笔 · 稳', 'Steady Brush')) : esc(T('行笔 · 险', 'Bold Brush'))) + '</span><span class="kj3-posturecard-en" lang="en">' + (isGong ? 'Steady Brush' : 'Bold Brush') + '</span></span>' +
        '<span class="kj3-posturecard-desc">' + (isGong ? esc(T('低破卷、多平笔：先保场额，再谈上限。', 'Low ruin, many plain strokes: secure the quota first.')) : esc(T('多佳笔与神来、少平笔：冲高卷值，但更容易破卷。', 'More fine and inspired, fewer plain: chase value, risk ruin.'))) + '</span>' +
        probStripHTML(odds, { compact: true }) +
        '<span class="kj3-posturecard-cost">' + esc(TV('每笔：灯温 −{h} · 体力 −{b}', 'Per stroke: lamp −{h} · body −{b}', { h: pc.heat, b: pc.body }) + (total ? ' · ' + TV('共 {n} 签（含火候/主考/文房修正）', '{n} slips incl. lamp/examiner/trinket mods', { n: total }) : '')) + '</span>' +
        '<span class="kj3-posturecard-pick" aria-hidden="true">' + (sel ? ICON.check + ' ' + esc(T('已选，按「开卷」锁定', 'Selected—press Open to lock')) : esc(T('选它', 'Choose'))) + '</span>' +
        '</button>';
    }
    return '<section class="kj3-open" aria-label="' + esc(T('开卷：选择笔法', 'Open the paper: choose a posture')) + '">' +
      '<div class="kj3-open-head">' +
        '<p class="kj3-kicker"><span class="kj3-kicker-line" aria-hidden="true"></span>' + esc(T('开卷 · 定笔法', 'Opening the paper · Lock the posture')) + '</p>' +
        '<h1 class="kj3-h1">' + esc(TV('第 {s} 场 · 第 {d} 天 · 第 {i} 卷', 'Session {s} · Day {d} · Paper {i}', { s: v.session || 1, d: v.day || 1, i: v.paperIndex || 1 })) + '</h1>' +
        '<p class="kj3-lead">' + esc(T('先看主考与本场规则，再选工笔或行笔——开卷后整卷锁定，本卷剩余落笔都按这套签袋与消耗计算。', 'Read the examiner and the session rules, then choose Steady or Bold—locked for the rest of this paper.')) + '</p>' +
        '<p class="kj3-open-now"><span class="kj3-hud-q" style="display:inline-flex;margin:0 8px 0 0"><span class="kj3-qn" aria-hidden="true">3</span>' + esc(T('现在做什么', 'What now')) + '</span>' + esc(T('看主考 → 选工笔/行笔（下方两套概率可对比）→ 按「开卷」锁定。', 'Read the examiner → choose Steady or Bold (compare both odds below) → press Open to lock.')) + '</p>' +
      '</div>' +
      '<div class="kj3-open-grid">' +
        '<div class="kj3-open-exam">' + examinerMiniHTML(v.examiner, v.environment) +
          '<div class="kj3-open-quota"><span>' + esc(T('本场场额', 'Session quota')) + '</span><b class="kj3-num">' + esc(num(q.amount)) + '</b><span>' + esc(T('已定稿', 'drafted')) + ' <b class="kj3-num">' + esc(num(q.submitted)) + '</b>' + (q.presigned ? '' : '') + ' · ' + esc(T('压卷不计场额', 'signature excluded')) + '</span></div>' +
        '</div>' +
        '<div class="kj3-open-cards">' + card('gong') + card('xing') + '</div>' +
      '</div>' +
      '<div class="kj3-open-actions">' +
        '<button type="button" class="kj3-btn kj3-btn--primary kj3-btn--xl" data-act="open-paper"' + (pick ? '' : ' disabled') + '>' + esc(pick === 'xing' ? T('以行笔开卷（锁定）', 'Open with Bold Brush (lock)') : T('以工笔开卷（锁定）', 'Open with Steady Brush (lock)')) + ICON.arrow + '</button>' +
        '<span class="kj3-prologue-hint">' + esc(T('数字键 1 / 2 选择笔法 · Enter 开卷', 'Keys 1/2 choose · Enter opens')) + '</span>' +
      '</div>' +
      '</section>';
  }

  function paperScreen(ctx) {
    var v = ctx.view || {};
    var paper = v.paper || {};
    var open = paper.posture == null && paper.status === 'open';
    if (open) {
      // Dedicated open-the-paper screen: choose Steady / Bold with both odds sets; no 0.0% slip-bag panel.
      return '<div class="kj3-screen kj3-screen--paper kj3-screen--open">' +
        bgHTML(ctx) + topbar(ctx) +
        '<main id="kj3-main" class="kj3-paper kj3-paper--open" tabindex="-1">' +
          '<div class="kj3-open-top">' + dayTrackHTML(v) + '<span class="kj3-open-quota-inline">' + esc(T('本场场额', 'Session quota')) + ' <b class="kj3-num">' + esc(num(quotaInfo(v).amount)) + '</b></span></div>' +
          openPaperHTML(ctx) +
          '<div class="kj3-open-side">' + relicsBarHTML(ctx, v) + '</div>' +
        '</main>' +
        '</div>';
    }
    return '<div class="kj3-screen kj3-screen--paper">' +
      bgHTML(ctx) + topbar(ctx) +
      '<main id="kj3-main" class="kj3-paper" tabindex="-1">' +
        hudHTML(ctx) +
        paperMainHTML(ctx) +
      '</main>' +
      '</div>';
  }

  /* ----------------------------------------------------------------------
   * 7. Qualify screen (entry qualification paper: 3 strokes, tier ≥1)
   * -------------------------------------------------------------------- */
  function qualifyScreen(ctx) {
    var v = ctx.view || {};
    var q = v.qualify || {};
    var qp = q.paper || {};
    var kind = q.kind || 'kekao';
    // Lead ruling: 明 = 科考资格卷 only; 清 has no qualifying paper. Legacy data may still say 'tongshi';
    // the screen always presents it as the qualifying paper (科考), never as 童试.
    var isTong = false;
    var name = T('科考资格卷', 'Qualifying paper');
    var odds = q.odds || v.odds || {};
    var counts = q.oddsCounts || {};
    var by = q.oddsByPosture || {};
    var pick = ctx.ui && ctx.ui.pickQualifyPosture;
    var open = qp.posture == null;
    var max = q.maxStrokes != null ? q.maxStrokes : 3;
    var minLevel = q.minLevel != null ? q.minLevel : 1;
    var strokes = qp.strokes != null ? qp.strokes : 0;
    var tier = qp.level != null ? qp.level : (qp.tier != null ? qp.tier : 0);
    var value = qp.value != null ? qp.value : 0;
    var finished = qp.status === 'finished' || qp.status === 'ruined';
    var oddsG = by.gong || odds, oddsX = by.xing || odds;
    var modeNote = !open ? (qp.posture === 'xing' ? T('行笔签袋', 'Bold Brush bag') : T('工笔签袋', 'Steady Brush bag')) : T('开卷前预览', 'Preview before opening');
    var curOdds = !open && qp.posture === 'xing' ? oddsX : (!open && qp.posture === 'gong' ? oddsG : odds);
    var body = '';
    if (open && !finished) {
      body = '<section class="kj3-open kj3-open--qualify" aria-label="' + esc(name) + '">' +
        '<div class="kj3-open-head">' +
          '<p class="kj3-kicker"><span class="kj3-kicker-line" aria-hidden="true"></span>' + esc(T('入场 · 资格卷', 'Entry · Qualifying paper')) + '</p>' +
          '<h1 class="kj3-h1">' + esc(name) + '</h1>' +
          '<p class="kj3-lead">' + esc(T('科考是乡试的资格考：1 卷 3 笔，卷阶 ≥1 即过；未过则止步于科考。明约 10% 为时段估算，清代无可靠统计（清三剧本不设资格卷、前情后直接入场）。', 'The qualifying test screened for the provincial hall: 3 strokes, tier ≥1 passes; otherwise you stop here. The Ming figure of c. 10% is a period estimate; the Qing record is silent (the three Qing scripts skip it and enter directly).')) + '</p>' +
        '</div>' +
        '<div class="kj3-open-grid">' +
          '<div class="kj3-open-exam">' + examinerMiniHTML(v.examiner, v.environment) +
            '<div class="kj3-open-quota"><span>' + esc(T('资格卷规则', 'Qualifying rules')) + '</span><b>' + esc(TV('3 笔 · 卷阶 ≥{n} 过', '3 strokes · tier ≥{n} passes', { n: minLevel })) + '</b><span>' + esc(T('不触发文思与反应条', 'No surge, no reaction bar')) + '</span></div>' +
            '<button type="button" class="kj3-btn kj3-btn--quiet kj3-btn--sm" data-act="q-skip">' + esc(T('没时间？自动完成资格卷（3 笔随机）', 'In a hurry? Auto-play the qualifying paper')) + '</button>' +
          '</div>' +
          '<div class="kj3-open-cards">' +
            (by.gong || by.xing
              ? '<button type="button" class="kj3-posturecard kj3-posturecard--gong' + (pick === 'gong' ? ' is-selected' : '') + '" data-act="q-pick" data-posture="gong" aria-pressed="' + (pick === 'gong' ? 'true' : 'false') + '"><span class="kj3-posturecard-head"><span class="kj3-posturecard-title">' + esc(T('工笔 · 稳', 'Steady Brush')) + '</span></span><span class="kj3-posturecard-desc">' + esc(T('低破卷、多平笔', 'Low ruin, many plain')) + '</span>' + probStripHTML(oddsG, { compact: true }) + '<span class="kj3-posturecard-cost">' + esc(TV('每笔：灯温 −{h} · 体力 −{b}', 'Per stroke: lamp −{h} · body −{b}', { h: ((root.KJ3Config && root.KJ3Config.posture && root.KJ3Config.posture.gong.heat) || 4), b: ((root.KJ3Config && root.KJ3Config.posture && root.KJ3Config.posture.gong.body) || 1) })) + '</span><span class="kj3-posturecard-pick">' + (pick === 'gong' ? ICON.check + ' ' + esc(T('已选', 'Selected')) : esc(T('选它', 'Choose'))) + '</span></button>' +
                '<button type="button" class="kj3-posturecard kj3-posturecard--xing' + (pick === 'xing' ? ' is-selected' : '') + '" data-act="q-pick" data-posture="xing" aria-pressed="' + (pick === 'xing' ? 'true' : 'false') + '"><span class="kj3-posturecard-head"><span class="kj3-posturecard-title">' + esc(T('行笔 · 险', 'Bold Brush')) + '</span></span><span class="kj3-posturecard-desc">' + esc(T('多佳笔与神来、更容易破卷', 'More fine/inspired, easier to ruin')) + '</span>' + probStripHTML(oddsX, { compact: true }) + '<span class="kj3-posturecard-cost">' + esc(TV('每笔：灯温 −{h} · 体力 −{b}', 'Per stroke: lamp −{h} · body −{b}', { h: ((root.KJ3Config && root.KJ3Config.posture && root.KJ3Config.posture.xing.heat) || 7), b: ((root.KJ3Config && root.KJ3Config.posture && root.KJ3Config.posture.xing.body) || 2) })) + '</span><span class="kj3-posturecard-pick">' + (pick === 'xing' ? ICON.check + ' ' + esc(T('已选', 'Selected')) : esc(T('选它', 'Choose'))) + '</span></button>'
              : '<div class="kj3-posturecard kj3-posturecard--single"><span class="kj3-posturecard-head"><span class="kj3-posturecard-title">' + esc(T('资格卷签袋', 'Qualifying bag')) + '</span></span>' + probStripHTML(oddsG, { compact: true }) + '<span class="kj3-posturecard-cost">' + esc(T('每笔：灯温 −4 · 体力 −1', 'Per stroke: lamp −4 · body −1')) + '</span></div>') +
          '</div>' +
        '</div>' +
        '<div class="kj3-open-actions">' +
          '<button type="button" class="kj3-btn kj3-btn--primary kj3-btn--xl" data-act="q-begin"' + ((pick || !(by.gong || by.xing)) ? '' : ' disabled') + '>' + esc(T('开卷 · 落首笔', 'Open · first stroke')) + ICON.arrow + '</button>' +
          '<span class="kj3-prologue-hint">' + esc(T('资格卷 3 笔，卷阶 ≥1 即过；未过即止步，不进入乡试。首局第一张卷首笔保底佳笔（教学）。', '3 strokes; tier ≥1 passes; otherwise the run ends here. First run: the first stroke of your first paper is guaranteed Fine.')) + '</span>' +
        '</div>' +
      '</section>';
    } else {
      var pv = v.preview || q.preview || {};
      body = '<div class="kj3-paper-wrap kj3-paper-wrap--qualify">' +
        '<div class="kj3-paper-main">' +
          '<div class="kj3-hero">' +
            '<div class="kj3-hero-left">' +
              '<p class="kj3-kicker"><span class="kj3-kicker-line" aria-hidden="true"></span>' + esc(T('入场 · 资格卷', 'Entry · Qualifying paper')) + '</p>' +
              '<h1 class="kj3-hero-title">' + esc(name) + '</h1>' +
              '<p class="kj3-hero-posture">' + (qp.posture === 'xing' ? '<span class="kj3-posture kj3-posture--xing">' + esc(T('行笔 · 险', 'Bold Brush')) + '</span>' : qp.posture === 'gong' ? '<span class="kj3-posture kj3-posture--gong">' + esc(T('工笔 · 稳', 'Steady Brush')) + '</span>' : '') + '<span class="kj3-hero-strokes">' + esc(TV('已落 {n}/{m} 笔', '{n}/{m} strokes', { n: strokes, m: max })) + '</span></p>' +
              '<div class="kj3-hero-stats">' +
                '<div class="kj3-stat"><span class="kj3-stat-k">' + esc(T('卷阶', 'Tier')) + '</span><span class="kj3-stat-v kj3-num">' + esc(tier > 0 ? '+' + tier : String(tier)) + '</span><span class="kj3-stat-sub">' + esc(TV('需 ≥{n}', 'need ≥{n}', { n: minLevel })) + '</span></div>' +
                '<div class="kj3-stat kj3-stat--value"><span class="kj3-stat-k">' + esc(T('卷值', 'Value')) + '</span><span class="kj3-stat-v kj3-num">' + esc(num(value)) + '</span><span class="kj3-stat-sub">' + esc(T('不计入乡试场额', 'not counted to session quota')) + '</span></div>' +
              '</div>' +
              '<p class="kj3-qualify-rule">' + esc(T('资格卷只判过与不过：卷阶 ≥1 即过；破卷或卷阶为 0 则止步。不触发文思窗口与反应条。', 'The qualifying paper only decides pass/fail: tier ≥1 passes; a ruin or tier 0 stops you here. No surge window or reaction bar.')) + '</p>' +
            '</div>' +
            '<div class="kj3-hero-paper"><div class="kj3-scroll">' +
              '<div class="kj3-scroll-head"><span class="kj3-scroll-title">' + esc(T('资格卷面', 'Qualifying sheet')) + '</span><span class="kj3-scroll-meta">' + (finished ? (qp.status === 'ruined' ? esc(T('已毁卷', 'Ruined')) : esc(T('已收笔', 'Closed'))) : esc(T('书写中', 'In progress'))) + '</span></div>' +
              marksHTML(qp, v.lastStroke, { maxStrokes: max }, v) +
            '</div></div>' +
          '</div>' +
          (finished
            ? '<div class="kj3-qualify-result">' + (qp.passed || tier >= minLevel
              ? '<p class="kj3-qualify-verdict is-pass">' + ICON.check + ' ' + esc(TV('资格卷已过：卷阶 +{t} ≥ {n}，准入乡试。', 'Passed: tier +{t} ≥ {n}; you enter the provincial sessions.', { t: tier, n: minLevel })) + '</p>'
              : '<p class="kj3-qualify-verdict is-fail">' + esc(TV('资格卷未过：卷阶 {t} < {n}，止步于此。', 'Not passed: tier {t} < {n}; the run stops here.', { t: tier, n: minLevel })) + '</p>') +
              '<button type="button" class="kj3-btn kj3-btn--primary kj3-btn--xl" data-act="q-finish">' + esc(T('确认资格卷结果', 'Confirm the result')) + ICON.arrow + '</button></div>'
            : '<div class="kj3-actions" role="group" aria-label="' + esc(T('资格卷操作', 'Qualifying actions')) + '">' +
              '<button type="button" class="kj3-btn kj3-btn--primary kj3-btn--xl kj3-action" data-act="q-stroke"' + (q.canStroke === false ? ' disabled' : '') + '><span class="kj3-action-main">' + esc(T('落笔（抽朱批签）', 'Stroke (draw a slip)')) + '</span><span class="kj3-action-sub">' + esc(TV('还剩 {n} 笔', '{n} strokes left', { n: Math.max(0, max - strokes) })) + '</span><span class="kj3-action-key">' + kbd('Space') + '</span></button>' +
              '<button type="button" class="kj3-btn kj3-btn--ghost kj3-btn--xl kj3-action" data-act="q-finish" title="' + esc(T('收笔：立即按当前卷阶判定', 'Finish: judge on the current tier')) + '"><span class="kj3-action-main">' + esc(T('收笔（立即判定）', 'Finish (judge now)')) + '</span><span class="kj3-action-sub">' + esc(TV('当前卷阶 +{t}；需 ≥{n}', 'Current tier +{t}; need ≥{n}', { t: tier, n: minLevel })) + '</span><span class="kj3-action-key">' + kbd('S') + '</span></button>' +
              '<button type="button" class="kj3-btn kj3-btn--quiet kj3-btn--sm" data-act="q-skip">' + esc(T('自动完成资格卷', 'Auto-play the qualifying paper')) + '</button>' +
            '</div>') +
          receiptHTML(v, ctx) +
        '</div>' +
        '<aside class="kj3-side">' +
          '<section class="kj3-panel kj3-slipbag" aria-label="' + esc(T('签袋概率', 'Slip bag odds')) + '">' +
            '<header class="kj3-panel-head"><h2>' + esc(T('朱批签袋', 'Vermilion slip bag')) + '</h2><span class="kj3-panel-meta">' + esc(modeNote) + '</span></header>' +
            probStripHTML(curOdds, { compact: false }) +
            '<div class="kj3-slipbag-legend"><span>' + esc(T('破卷：本卷毁，资格卷直接不过', 'Ruin: paper destroyed; qualifying fails')) + '</span><span>' + esc(T('败 −1 阶 · 平 +0 · 佳 +1 阶 · 神 +2 阶', 'Flaw −1 · Plain +0 · Fine +1 · Inspired +2')) + '</span></div>' +
          '</section>' +
          relicsBarHTML(ctx, v) +
          examinerMiniHTML(v.examiner, v.environment) +
        '</aside>' +
      '</div>';
    }
    return '<div class="kj3-screen kj3-screen--qualify">' +
      bgHTML(ctx) + topbar(ctx) +
      '<main id="kj3-main" class="kj3-qualify' + (open && !finished ? ' kj3-paper--open' : '') + '" tabindex="-1">' +
        '<div class="kj3-qualify-banner"><p class="kj3-kicker"><span class="kj3-kicker-line" aria-hidden="true"></span>' + esc(T('入场 · 第一道门', 'Entry · The first gate')) + '</p><span class="kj3-tag kj3-tag--game">' + esc(T('游戏化前情', 'Game prologue')) + '</span></div>' +
        body +
      '</main>' +
      '</div>';
  }

  /* ======================================================================
   * 8. HUD (five questions) — shared by paper / event / session
   * ==================================================================== */
  function hudHTML(ctx) {
    var v = ctx.view || {};
    var q = quotaInfo(v);
    var res = v.resources || {};
    var w = v.wensi || {};
    var paper = v.paper || {};
    var pv = v.preview || {};
    var odds = (w.active || paper.needsReaction) && v.oddsWindow ? v.oddsWindow : (v.odds || {});
    var diff = q.amount - q.submitted;
    var pctW = q.amount > 0 ? Math.max(0, Math.min(100, 100 * q.submitted / q.amount)) : 0;
    var nextS = pv.onSuccess || pv.onGreat || null;
    var great = pv.onGreat || pv.onSuccess || null;
    var protect = paper.protected != null ? paper.protected : (paper.protectionUsed != null ? paper.protectionUsed : null);
    var protectTxt = protect == null ? '' : (protect ? T('（护卷已用）', ' (protection used)') : T('（护卷未用）', ' (protection ready)'));
    var where = paper.status === 'finished' ? T('本卷已定稿', 'Paper closed') : '';
    var now = nowText(v);
    var examName = v.examiner ? L(v.examiner.name) : '—';
    var relicN = (v.relics || []).length;
    return '<section class="kj3-hud" aria-label="' + esc(T('五问 HUD：我在哪、目标、现在、下一笔、身上', 'Five-question HUD: where, target, now, next stroke, on you')) + '">' +
      '<div class="kj3-hud-cell kj3-hud-cell--where">' +
        '<p class="kj3-hud-q"><span class="kj3-qn" aria-hidden="true">1</span>' + esc(T('我在哪', 'Where')) + '</p>' +
        '<p class="kj3-hud-main">' + esc(TV('第 {s} 场 · 第 {d} 天', 'Session {s} · Day {d}', { s: v.session || 1, d: v.day || 1 })) + ' · <b>' + esc(TV('第 {i}/3 卷', 'Paper {i}/3', { i: v.paperIndex || paper.index || 1 })) + '</b></p>' +
        dayTrackHTML(v) +
      '</div>' +
      '<div class="kj3-hud-cell kj3-hud-cell--quota">' +
        '<p class="kj3-hud-q"><span class="kj3-qn" aria-hidden="true">2</span>' + esc(T('本场目标 · 场额差', 'Session target · gap')) + '</p>' +
        '<p class="kj3-hud-main kj3-num">' + esc(num(q.submitted)) + ' <small>/ ' + esc(num(q.amount)) + '</small></p>' +
        '<p class="kj3-hud-sub ' + (diff > 0 ? 'is-short' : 'is-ok') + '">' + (diff > 0 ? esc(TV('还差 {n} · 压卷不计', '{n} to go · signature excluded', { n: num(diff) })) : esc(TV('已达标 +{n}', 'Met +{n}', { n: num(-diff) }))) + (q.shortfalls ? ' · ' + esc(TV('欠额 {n}/2', 'shortfalls {n}/2', { n: q.shortfalls })) : '') + '</p>' +
        '<div class="kj3-qbar" role="img" aria-label="' + esc(TV('场额进度 {p}%', 'Quota progress {p}%', { p: Math.round(pctW) })) + '"><i style="width:' + pctW.toFixed(1) + '%" class="' + (diff > 0 ? '' : 'is-met') + '"></i></div>' +
      '</div>' +
      '<div class="kj3-hud-cell kj3-hud-cell--now">' +
        '<p class="kj3-hud-q"><span class="kj3-qn" aria-hidden="true">3</span>' + esc(T('现在做什么', 'What now')) + '</p>' +
        '<p class="kj3-now-text">' + esc(now) + '</p>' +
      '</div>' +
      '<div class="kj3-hud-cell kj3-hud-cell--next">' +
        '<p class="kj3-hud-q"><span class="kj3-qn" aria-hidden="true">4</span>' + esc(T('下一笔风险 / 收益', 'Next stroke: risk / reward')) + '</p>' +
        (v.odds && v.odds.total != null ? '<div class="kj3-miniprog" role="list" aria-label="' + esc(T('下一笔五类签概率', 'Next-stroke odds')) + '">' + SLIP_ORDER.map(function (k) {
          var s = slipData(k);
          return '<span class="kj3-miniprog-i kj3-miniprog-i--' + s.tone + '" role="listitem"><span class="kj3-miniprog-n">' + esc(slipShort(k)) + '</span><b class="kj3-num">' + esc(pct(odds[k] || 0)) + '</b></span>';
        }).join('') + '</div>' +
        '<p class="kj3-hud-sub">' + (nextS && nextS.value != null ? esc(TV('若佳笔 → 卷值 {v}', 'If Fine → value {v}', { v: num(nextS.value) })) : esc(T('看右侧签袋与预览', 'See slip bag & preview'))) + (great && great.value != null && nextS && great.value !== nextS.value ? ' · ' + esc(TV('神来 → {v}', 'Inspired → {v}', { v: num(great.value) })) : '') + ' · ' + esc(T('破卷：本卷毁', 'ruin: paper destroyed')) + esc(protectTxt) + '</p>'
          : '<p class="kj3-hud-sub">' + esc(T('开卷选定笔法后，这里显示下一笔的五类签概率与预计卷值。', 'Once the paper opens with a posture, next-stroke odds and value preview appear here.')) + '</p>') +
      '</div>' +
      '<div class="kj3-hud-cell kj3-hud-cell--have">' +
        '<p class="kj3-hud-q"><span class="kj3-qn" aria-hidden="true">5</span>' + esc(T('我身上', 'On you')) + '</p>' +
        '<div class="kj3-resrow">' +
          '<span class="kj3-res kj3-res--heat' + (Number(res.heat) < 30 ? ' is-low' : '') + '" title="' + esc(T('灯温', 'Lamp heat')) + '">' + ICON.flame + '<b class="kj3-num">' + esc(Math.round(Number(res.heat) || 0)) + '</b><small>' + esc(T('灯温', 'lamp')) + '</small></span>' +
          '<span class="kj3-res kj3-res--wensi' + (w.active ? ' is-active' : '') + '" title="' + esc(T('文思', 'Inspiration')) + '"><b class="kj3-num">' + esc((w.value != null ? w.value : 0) + '/' + (w.threshold != null ? w.threshold : 10)) + '</b><small>' + esc(T('文思', 'insp.')) + '</small></span>' +
          '<span class="kj3-res kj3-res--body' + (Number(res.body) <= 20 ? ' is-low' : '') + '" title="' + esc(T('体力', 'Body')) + '"><b class="kj3-num">' + esc(Math.round(Number(res.body) || 0)) + '</b><small>' + esc(T('体力', 'body')) + '</small></span>' +
          '<span class="kj3-res kj3-res--mind' + (Number(res.mind) <= 20 ? ' is-low' : '') + '" title="' + esc(T('心神', 'Mind')) + '"><b class="kj3-num">' + esc(Math.round(Number(res.mind) || 0)) + '</b><small>' + esc(T('心神', 'mind')) + '</small></span>' +
          '<span class="kj3-res kj3-res--silver" title="' + esc(T('银两', 'Silver')) + '"><b class="kj3-num">' + esc(num(res.silver || 0)) + '</b><small>' + esc(T('银两', 'silver')) + '</small></span>' +
        '</div>' +
        '<p class="kj3-hud-sub">' + esc(TV('主考：{e}', 'Examiner: {e}', { e: examName })) + ' · ' + esc(TV('文房 {n}/6', 'Trinkets {n}/6', { n: relicN })) + (res.suspicion ? ' · ' + esc(TV('嫌疑 {n}', 'Suspicion {n}', { n: res.suspicion })) : '') + '</p>' +
      '</div>' +
      '</section>';
  }

  /* ======================================================================
   * 9. Event / night screen
   * ==================================================================== */
  function eventScreen(ctx) {
    var v = ctx.view || {};
    var ev = v.event || (v.night ? { kind: 'night', name: T('夜歇', 'Night rest'), options: v.night.choices || [], text: '' } : null);
    if (!ev) {
      return '<div class="kj3-screen kj3-screen--event">' + bgHTML(ctx) + topbar(ctx) + '<main id="kj3-main" class="kj3-event" tabindex="-1"><div class="kj3-sheet kj3-sheet--event"><p>' + esc(T('事件加载中…', 'Loading event…')) + '</p></div></main></div>';
    }
    var isNight = ev.kind === 'night';
    var options = Array.isArray(ev.options) ? ev.options : (Array.isArray(ev.choices) ? ev.choices : []);
    var label = L(ev.label || '');
    var labelCls = /有据|documented/i.test(label) ? 'ok' : /游戏化|convention/i.test(label) ? 'game' : /合理推演|reasoned|inferred/i.test(label) ? 'inf' : '';
    var opts = options.map(function (o, i) {
      var fx = Array.isArray(o.effects) ? o.effects : [];
      var fxHTML = '';
      if (o.preview) {
        fxHTML = '<span class="kj3-opt-preview">' + esc(L(o.preview)) + '</span>';
      } else if (fx.length) {
        fxHTML = '<span class="kj3-opt-preview">' + fx.map(function (e) { return esc(typeof e === 'string' ? e : L(e)); }).join(' · ') + '</span>';
      }
      var risky = o.risky || o.risk;
      return '<button type="button" class="kj3-opt' + (risky ? ' is-risky' : '') + '" data-act="event-choose" data-id="' + esc(o.id) + '"' + (o.disabled ? ' disabled' : '') + '>' +
        '<span class="kj3-opt-key" aria-hidden="true">' + (i + 1) + '</span>' +
        '<span class="kj3-opt-body"><span class="kj3-opt-label">' + esc(L(o.label)) + '</span>' + (fxHTML || '') + (risky ? '<span class="kj3-opt-risk">' + esc(T('有风险', 'risky')) + '</span>' : '') + '</span>' +
        '<span class="kj3-opt-arr" aria-hidden="true">→</span>' +
        '</button>';
    }).join('');
    var srcs = Array.isArray(ev.sources) ? ev.sources : [];
    return '<div class="kj3-screen kj3-screen--event">' +
      bgHTML(ctx) + topbar(ctx) +
      '<main id="kj3-main" class="kj3-event" tabindex="-1">' +
        hudHTML(ctx) +
        '<div class="kj3-event-stage">' +
          ((ctx.ui && ctx.ui.lastEventChoice) ? '<div class="kj3-evreceipt" role="status"><span class="kj3-evreceipt-k">' + esc(T('上一件事', 'Last event')) + '</span><b>' + esc(ctx.ui.lastEventChoice.name || '') + '</b><span class="kj3-evreceipt-v">' + esc(ctx.ui.lastEventChoice.label || '') + (ctx.ui.lastEventChoice.preview ? ' · ' + esc(ctx.ui.lastEventChoice.preview) : '') + '</span></div>' : '') +
          '<article class="kj3-sheet kj3-sheet--event' + (isNight ? ' kj3-sheet--night' : '') + '">' +
            '<header class="kj3-event-head">' +
              '<p class="kj3-kicker">' + (isNight ? esc(T('夜歇 · NIGHT REST', 'Night rest')) : esc(T('号舍事件 · EVENT', 'Cell event'))) + ' · ' + esc(TV('第 {s} 场 · 第 {d} 天', 'Session {s} · Day {d}', { s: v.session || 1, d: v.day || 1 })) + (label ? ' <span class="kj3-tag kj3-tag--' + esc(labelCls) + '">' + esc(label) + '</span>' : '') + (isNight ? ' <span class="kj3-tag kj3-tag--game">' + esc(T('游戏化', 'Game convention')) + '</span>' : '') + '</p>' +
              '<h1 class="kj3-event-title">' + esc(L(ev.name) || (isNight ? T('夜歇', 'Night rest') : T('一件小事', 'An incident'))) + '</h1>' +
            '</header>' +
            (ev.text ? '<p class="kj3-event-text">' + esc(L(ev.text)) + '</p>' : '') +
            (isNight && !ev.text ? '<p class="kj3-event-text">' + esc(T('九天六夜，夜里怎么过，也是卷子的一部分。选一种夜歇；它会影响你明早的体力、心神与文思。', 'Nine days and six nights: how you spend the night is part of the paper. Choose a rest; it shapes tomorrow’s body, mind and inspiration.')) + '</p>' : '') +
            '<div class="kj3-event-opts" role="group" aria-label="' + esc(T('选项', 'Options')) + '">' + opts + '</div>' +
            '<div class="kj3-event-foot">' +
              (ev.canSkip !== false && !isNight ? '<button type="button" class="kj3-btn kj3-btn--quiet" data-act="event-skip">' + esc(T('跳过这件事（不选，不结算）', 'Skip this incident')) + '</button>' : '') +
              (!isNight ? '<span class="kj3-event-seq">' + esc(T('事件按顺序一件件处理：选完一件，下一件可能紧接着出现。', 'Events are handled one by one: the next may follow immediately.')) + '</span>' : '') +
              (ev.history && (ev.history.note || ev.history.text) ? '<details class="kj3-event-src"><summary>' + esc(T('史料与口径', 'Source & scope')) + '</summary><p>' + esc(L(ev.history.note || ev.history.text)) + '</p>' + (ev.history.label ? '<p class="kj3-event-srclabel">' + esc(histLabelText(ev.history.label)) + '</p>' : '') + '</details>' : '') +
              (srcs.length ? '<details class="kj3-event-src"><summary>' + esc(T('来源', 'Sources')) + '</summary><p>' + esc(srcs.map(L).join('; ')) + '</p></details>' : '') +
            '</div>' +
          '</article>' +
        '</div>' +
      '</main>' +
      '</div>';
  }

  /* ======================================================================
   * 10. Paper-end / reviews / paper summary
   * ==================================================================== */
  function reviewCardsHTML(reviews, opts) {
    opts = opts || {};
    var list = Array.isArray(reviews) ? reviews : [];
    if (!list.length) return '';
    return '<div class="kj3-reviewcards">' + list.map(function (rv) {
      var r = typeof rv === 'string' ? (reviewById(rv) || { id: rv, name: rv }) : rv;
      var pool = r.pool || r.type || 'positive';
      return '<article class="kj3-reviewcard kj3-reviewcard--' + esc(pool) + '">' +
        '<header class="kj3-reviewcard-head">' + reviewIconHTML(r) +
          '<div><h3>' + esc(L(r.name)) + '</h3><p class="kj3-reviewcard-en" lang="en">' + esc((r.name && r.name.en) || '') + '</p></div>' +
          '<span class="kj3-tag">' + esc(pool === 'negative' ? T('负面', 'Negative') : pool === 'double' ? T('双刃', 'Double-edged') : T('正面', 'Positive')) + '</span>' +
        '</header>' +
        (r.summary ? '<p class="kj3-reviewcard-summary">' + esc(L(r.summary)) + '</p>' : '') +
        (r.rules ? '<p class="kj3-reviewcard-rule">' + esc(L(r.rules)) + '</p>' : '') +
        (r.value != null ? '<p class="kj3-reviewcard-val kj3-num">' + (typeof r.value === 'number' ? (r.value >= 0 ? '+' : '') + num(r.value) : esc(L(r.value))) + '</p>' : '') +
        '</article>';
    }).join('') + '</div>';
  }

  function paperSummaryHTML(ctx, result) {
    var r = result || ctx.view.lastPaperResult || ctx.view.paper || {};
    var v = ctx.view || {};
    if (r && r.paper && typeof r.paper === 'object') {
      var innerP = r.paper;
      r = Object.assign({}, innerP, {
        reviews: r.reviews || innerP.reviews || [],
        patterns: r.patterns || innerP.patterns || [],
        value: r.value != null ? r.value : innerP.value,
        tier: r.tier != null ? r.tier : (innerP.tier != null ? innerP.tier : innerP.level),
        level: innerP.level != null ? innerP.level : (r.level != null ? r.level : (innerP.tier != null ? innerP.tier : r.tier)),
        status: r.status || innerP.status
      });
    }
    var papers = (v.sessionPapers || []).filter(function (p) { return p && p.session === (r.session || v.session) && p.totalStrokes !== 0 && !(p.blank); });
    var q = quotaInfo(v);
    var totalDone = 0;
    papers.forEach(function (p) { if (p && !p.isSignature && p.status !== 'ruined' && !p.zeroQuota && !p.blank) totalDone += Number(p.value) || 0; });
    if (!papers.length || (papers.length === 1 && r.status === 'open')) totalDone = 0;
    var diff = q.amount - totalDone;
    var reviews = r.reviews || [];
    var patterns = r.patterns || [];
    var idx = r.index != null ? r.index : (r.paperIndex != null ? r.paperIndex : ((ctx.ui && ctx.ui.finishIndex) || v.paperIndex || 1));
    var tier = Number(r.level != null ? r.level : r.tier) || 0;
    var val = Number(r.value) || 0;
    var ruined = r.status === 'ruined' || r.destroyed;
    var blank = r.blank || (r.totalStrokes === 0);
    return '<div class="kj3-sheet kj3-sheet--review">' +
      '<header class="kj3-review-head">' +
        '<p class="kj3-kicker">' + esc(T('收笔 · 卷评与卷式', 'Closed · Reviews & patterns')) + '</p>' +
        '<h1 class="kj3-review-title">' + esc(ruined ? TV('第 {i} 卷已毁卷', 'Paper {i} is ruined', { i: idx }) : blank ? TV('第 {i} 卷曳白', 'Paper {i} is blank', { i: idx }) : TV('第 {i} 卷已定稿', 'Paper {i} is closed', { i: idx })) + '</h1>' +
        '<p class="kj3-review-sub">' + (ruined ? esc(T('破卷：本卷卷值作废；仍可开下一卷或收场。', 'Ruined: value void; you may start the next paper or move on.')) : blank ? esc(T('未落一笔即收笔：本卷记曳白，不计场额。', 'Closed without a stroke: counted as blank, excluded from the quota.')) : esc(T('收笔后不可再落笔；本卷卷阶与卷值已锁定。', 'No more strokes; tier and value are locked.'))) + '</p>' +
      '</header>' +
      '<div class="kj3-review-stats">' +
        '<div class="kj3-rstat"><span>' + esc(T('卷阶', 'Tier')) + '</span><b class="kj3-num">' + esc(tier > 0 ? '+' + tier : String(tier)) + '</b></div>' +
        '<div class="kj3-rstat kj3-rstat--value"><span>' + esc(T('卷值', 'Value')) + '</span><b class="kj3-num">' + esc(ruined ? '—' : num(val)) + '</b></div>' +
        '<div class="kj3-rstat"><span>' + esc(T('本场累计（不含压卷）', 'Session total (excl. signature)')) + '</span><b class="kj3-num">' + esc(num(totalDone)) + ' / ' + esc(num(q.amount)) + '</b></div>' +
      '</div>' +
      (ruined || blank ? '' : '<div class="kj3-review-impact ' + (diff > 0 ? 'is-short' : 'is-ok') + '">' + (diff > 0
        ? esc(TV('本场已定稿合计 {t}，距场额还差 {d}；本场还剩 {left} 天可写。压卷不计场额。', 'Drafted {t}; {d} short of quota; {left} day(s) remain. The signature is excluded.', { t: num(totalDone), d: num(diff), left: Math.max(0, 3 - (v.day || 1)) }))
        : esc(TV('本场已定稿合计 {t}，已达标 +{d}。', 'Drafted {t}; quota met +{d}.', { t: num(totalDone), d: num(-diff) }))) + '</div>') +
      (reviews.length ? '<section class="kj3-review-sec"><h2>' + esc(T('卷评', 'Reviews')) + '</h2>' + reviewCardsHTML(reviews) + '</section>' : '<p class="kj3-review-none">' + esc(ruined ? T('毁卷不计卷评；仅保留残评功能。', 'No reviews on a ruined paper.') : T('本卷未抽到卷评。', 'No review drawn for this paper.')) + '</p>') +
      (patterns.length ? '<section class="kj3-review-sec"><h2>' + esc(T('卷式', 'Patterns')) + '</h2>' + patternsHTML(patterns) + '</section>' : '') +
      (r.note ? '<p class="kj3-review-note">' + esc(L(r.note)) + '</p>' : '') +
      '<div class="kj3-review-actions">' +
        '<button type="button" class="kj3-btn kj3-btn--primary kj3-btn--xl" data-act="review-continue">' + esc(T('继续', 'Continue')) + ICON.arrow + '</button>' +
        '<button type="button" class="kj3-btn kj3-btn--quiet kj3-btn--sm" data-act="open-log">' + esc(T('看本局日志', 'View run log')) + '</button>' +
      '</div>' +
      '</div>';
  }

  function paperEndScreen(ctx) {
    return '<div class="kj3-screen kj3-screen--paper-end">' +
      bgHTML(ctx) + topbar(ctx) +
      '<main id="kj3-main" class="kj3-paperend" tabindex="-1">' + hudHTML(ctx) +
        '<div class="kj3-paperend-stage">' + paperSummaryHTML(ctx, ctx.view.lastPaperResult || ctx.view.paper) + '</div>' +
      '</main>' +
      '</div>';
  }

  /* ======================================================================
   * 11. Session-end (交卷台)
   * ==================================================================== */
  function paperChipHTML(p, q, opts) {
    if (!p) return '';
    var isSig = q.signatureId === p.id || p.isSignature;
    var status = p.status || 'finished';
    var ruined = status === 'ruined' || !!p.destroyed;
    var blank = !!p.blank || p.zeroQuota || (p.totalStrokes === 0 && !ruined);
    var invalid = ruined || blank;
    var val = Number(p.value) || 0;
    var tier = p.level != null ? p.level : (p.tier != null ? p.tier : 0);
    var reviews = Array.isArray(p.reviews) ? p.reviews : [];
    return '<article class="kj3-papercard' + (isSig ? ' is-signature' : '') + (ruined ? ' is-ruined' : '') + (blank ? ' is-blank' : '') + '" data-paper="' + esc(p.id || '') + '">' +
      '<header class="kj3-papercard-head">' +
        '<span class="kj3-papercard-title">' + esc(TV('第 {i} 卷', 'Paper {i}', { i: p.index != null ? p.index : (p.paperIndex || '?') })) + '</span>' +
        '<span class="kj3-papercard-day">' + esc(TV('第 {d} 天', 'Day {d}', { d: p.day != null ? p.day : '?' })) + '</span>' +
        (ruined ? '<span class="kj3-tag kj3-tag--danger">' + esc(T('毁卷 · 不计', 'Ruined · void')) + '</span>' : '') +
        (blank && !ruined ? '<span class="kj3-tag kj3-tag--danger">' + esc(T('曳白 · 不计', 'Blank · void')) + '</span>' : '') +
        (isSig ? '<span class="kj3-tag kj3-tag--gold">' + esc(T('压卷 · 不计场额', 'Signature · not counted')) + '</span>' : '') +
      '</header>' +
      '<div class="kj3-papercard-body">' +
        '<div class="kj3-papercard-val"><span>' + esc(T('卷值', 'Value')) + '</span><b class="kj3-num">' + esc(invalid ? '—' : num(val)) + '</b></div>' +
        '<div class="kj3-papercard-meta"><span>' + esc(T('卷阶', 'Tier')) + ' <b class="kj3-num">' + esc(tier > 0 ? '+' + tier : String(tier)) + '</b></span><span>' + esc(p.posture === 'xing' ? T('行笔', 'Bold') : p.posture === 'gong' ? T('工笔', 'Steady') : '—') + '</span>' + (p.totalStrokes != null ? '<span>' + esc(TV('{n} 笔', '{n} strokes', { n: p.totalStrokes })) + '</span>' : '') + (p.burned ? '<span class="kj3-tag">' + esc(T('已焚', 'Burned')) + '</span>' : '') + '</div>' +
        (reviews.length ? '<div class="kj3-papercard-reviews">' + reviews.map(function (rv) { var r = typeof rv === 'string' ? reviewById(rv) : rv; return '<span class="kj3-review-pill kj3-review-pill--' + esc((r && (r.pool || r.type)) || 'positive') + '">' + esc(r ? L(r.name) : L(rv)) + '</span>'; }).join('') + '</div>' : '') +
      '</div>' +
      '<footer class="kj3-papercard-foot">' +
        (invalid || p.burned ? '<span class="kj3-papercard-note">' + esc(p.burned ? T('已焚稿换宝：不再作为压卷', 'Burned: no longer the signature') : T('本卷不计入场额与压卷候选', 'Not eligible for quota or signature')) + '</span>' : '<button type="button" class="kj3-btn kj3-btn--sm ' + (isSig ? 'kj3-btn--gold' : 'kj3-btn--ghost') + '" data-act="designate-signature" data-id="' + esc(p.id || '') + '" aria-pressed="' + (isSig ? 'true' : 'false') + '">' + (isSig ? ICON.check + ' ' + esc(T('已设为压卷', 'Set as signature')) : esc(T('设为压卷（不计场额）', 'Make signature (excluded)'))) + '</button>') +
      '</footer>' +
      '</article>';
  }

  function sessionEndScreen(ctx) {
    var v = ctx.view || {};
    var q = quotaInfo(v);
    var papers = Array.isArray(v.sessionPapers) ? v.sessionPapers : (Array.isArray(q.papers) ? q.papers : []);
    var sr = v.sessionResult || {};
    var shortfalls = q.shortfalls || 0;
    var diff = q.amount - q.submitted;
    var valid = papers.filter(function (p) { return p && !p.isSignature && p.status !== 'ruined' && !p.zeroQuota; });
    var sig = null;
    papers.forEach(function (p) { if (p && (p.id === q.signatureId || p.isSignature)) sig = p; });
    var met = diff <= 0;
    var nextShort = shortfalls + (met ? 0 : 1);
    var burn = ctx.ui && ctx.ui.burn ? ctx.ui.burn : { open: false, choice: 'silver', targetId: null, relicId: null };
    var canBurn = sig && sig.status !== 'ruined' && !q.burnUsed && !(burn.disabled);
    var warningHTML = '';
    if (!met) {
      warningHTML = '<div class="kj3-warn kj3-warn--danger" role="alert">' +
        '<b>' + esc(TV('交卷合计 {t} < 场额 {q}：本场欠额 {n}/2', 'Submitted {t} < quota {q}: shortfall {n}/2', { t: num(q.submitted), q: num(q.amount), n: Math.min(2, nextShort) })) + '</b>' +
        '<span>' + (nextShort >= 2
          ? esc(T('这是第 2 次欠额：交卷后将榜外（xiangshi-fail）。', 'This would be a second shortfall: submitting sends you outside the list (xiangshi-fail).'))
          : esc(T('第 1 次欠额：本场无银两、无文房三选一；第 2 次欠额将榜外。第 3 场未达也榜外。', 'First shortfall: no silver, no trinket choice; a second shortfall means outside the list. Missing in session 3 also sends you outside.'))) + '</span>' +
        '</div>';
    } else {
      warningHTML = '<div class="kj3-warn kj3-warn--ok" role="status"><b>' + esc(TV('交卷合计 {t} ≥ 场额 {q}：达标 +{d}', 'Submitted {t} ≥ quota {q}: met +{d}', { t: num(q.submitted), q: num(q.amount), d: num(-diff) })) + '</b><span>' + esc(T('交卷后进入场间：银两奖励、文房三选一与文房摊。', 'After submitting: silver reward, a trinket choice and the shop.')) + '</span></div>';
    }
    var burnPanel = '';
    if (canBurn) {
      burnPanel = '<section class="kj3-burn' + (burn.open ? ' is-open' : '') + '">' +
        '<div class="kj3-burn-head"><div><h2>' + esc(T('焚稿换宝（可选）', 'Burn a paper for treasure (optional)')) + '</h2><p>' + esc(TV('牺牲本场压卷「第 {i} 卷」（{v}）→ 失去会试加成 c 与殿试呈卷展示；每场 1 次。', 'Sacrifice signature paper {i} ({v}) → lose its metropolitan bonus c and palace reserve display; once per session.', { i: sig.index != null ? sig.index : '?', v: num(sig.value || 0) })) + '</p></div>' +
          '<button type="button" class="kj3-btn kj3-btn--ghost kj3-btn--sm" data-act="toggle-burn" aria-expanded="' + (burn.open ? 'true' : 'false') + '">' + (burn.open ? esc(T('收起', 'Close')) : esc(T('展开选项', 'Open'))) + '</button></div>' +
        (burn.open ? '<div class="kj3-burn-body">' +
          '<p class="kj3-burn-warn">' + esc(T('注意：压卷不计场额，焚掉它不会改变本次交卷合计；但会失去会试加成 c 与殿试呈卷展示（殿试 d 只由稳/搏决定）。', 'Note: the signature is excluded from the quota, so burning it does not change this submission; it does remove the metropolitan bonus c and the palace reserve display (palace d is set by steady/gamble only).')) + '</p>' +
          '<div class="kj3-burn-opts" role="radiogroup" aria-label="' + esc(T('换宝选项', 'Treasure options')) + '">' +
            '<button type="button" class="kj3-burn-opt' + (burn.choice === 'silver' ? ' is-selected' : '') + '" data-act="burn-choice" data-choice="silver" role="radio" aria-checked="' + (burn.choice === 'silver' ? 'true' : 'false') + '">' + esc(T('换 +5 银两', '+5 silver')) + '</button>' +
            '<button type="button" class="kj3-burn-opt' + (burn.choice === 'relic' ? ' is-selected' : '') + '" data-act="burn-choice" data-choice="relic" role="radio" aria-checked="' + (burn.choice === 'relic' ? 'true' : 'false') + '">' + esc(T('换 1 件普通/精良文房（随机）', '1 random common/fine trinket')) + '</button>' +
          '</div>' +
          '<p class="kj3-burn-note">' + esc(T('焚稿与交卷同时结算；换文房为随机获得 1 件普通/精良文房（文房栏满则改折算 +5 银两）；心神 −2。', 'Burn settles with submission; the trinket option grants one random common/fine trinket (or +5 silver if slots are full); mind −2.')) + '</p>' +
          '</div>' : '') +
        '</section>';
    }
    return '<div class="kj3-screen kj3-screen--submit">' +
      bgHTML(ctx) + topbar(ctx) +
      '<main id="kj3-main" class="kj3-submit" tabindex="-1">' +
        '<div class="kj3-submit-head">' +
          '<p class="kj3-kicker"><span class="kj3-kicker-line" aria-hidden="true"></span>' + esc(TV('第 {s} 场 · 交卷台', 'Session {s} · Submit desk', { s: v.session || 1 })) + '</p>' +
          '<h1 class="kj3-h1">' + esc(T('三卷留一压卷，其余两卷凑场额', 'Three papers: keep one as signature, submit two for the quota')) + '</h1>' +
          '<p class="kj3-lead">' + esc(T('把最强或最想留作会试加成的卷设为「压卷」——它不计入场额；其余两卷的卷值合计必须 ≥ 场额。确认交卷后不可更改。', 'Set the paper you most want as your “signature”—it does not count toward the quota. The other two must total at least the session quota. Submission cannot be changed afterwards.')) + '</p>' +
        '</div>' +
        '<div class="kj3-submit-board">' +
          '<div class="kj3-submit-total">' +
            '<div class="kj3-submit-big"><span class="kj3-submit-k">' + esc(T('交卷合计（2 卷）', 'Submitted total (2 papers)')) + '</span><b class="kj3-num ' + (met ? 'is-ok' : 'is-short') + '">' + esc(num(q.submitted)) + '</b><span class="kj3-submit-vs">/ ' + esc(T('场额', 'quota')) + ' <b class="kj3-num">' + esc(num(q.amount)) + '</b></span></div>' +
            '<div class="kj3-submit-diff ' + (met ? 'is-ok' : 'is-short') + '">' + (met ? esc(TV('达标 +{d}', 'Met +{d}', { d: num(-diff) })) : esc(TV('还差 {d}', '{d} short', { d: num(diff) }))) + '</div>' +
            '<div class="kj3-submit-side">' +
              '<div class="kj3-submit-sig"><span>' + esc(T('压卷（不计场额）', 'Signature (excluded)')) + '</span>' + (sig ? '<b>' + esc(TV('第 {i} 卷 · {v}', 'Paper {i} · {v}', { i: sig.index != null ? sig.index : '?', v: num(sig.value || 0) })) + '</b><small>' + esc(T('用于会试加成 c；殿试作呈卷展示（d 由稳/搏决定）', 'Used for metropolitan c; shown as the palace reserve (d is set by steady/gamble)')) + '</small>' : '<b>' + esc(T('尚未设定', 'Not set')) + '</b>') + '</div>' +
              '<div class="kj3-submit-sig kj3-submit-sig--short"><span>' + esc(T('欠额次数', 'Shortfalls so far')) + '</span><b class="kj3-num">' + esc(shortfalls) + ' / 2</b><small>' + esc(T('第 3 场未达也榜外', 'missing session 3 also fails')) + '</small></div>' +
            '</div>' +
          '</div>' +
          warningHTML +
          '<div class="kj3-papercards" role="group" aria-label="' + esc(T('本场三卷', 'This session’s three papers')) + '">' + papers.map(function (p) { return paperChipHTML(p, q); }).join('') + '</div>' +
          burnPanel +
          '<div class="kj3-submit-actions">' +
            '<button type="button" class="kj3-btn kj3-btn--primary kj3-btn--xl" data-act="submit-session"' + (ctx.ui && ctx.ui.busy ? ' disabled' : '') + '>' + esc(T('确认交卷', 'Submit session')) + ICON.arrow + '</button>' +
            '<button type="button" class="kj3-btn kj3-btn--ghost" data-act="open-help">' + esc(T('场额 / 压卷 / 欠额规则', 'Quota / signature / shortfall rules')) + '</button>' +
            '<button type="button" class="kj3-btn kj3-btn--quiet" data-act="open-log">' + esc(T('本局日志', 'Run log')) + '</button>' +
          '</div>' +
        '</div>' +
      '</main>' +
      '</div>';
  }

  /* ======================================================================
   * 12. Shop / interlude
   * ==================================================================== */
  function shopScreen(ctx) {
    var v = ctx.view || {};
    var shop = v.shop || {};
    var sr = v.sessionResult || v.lastSessionResult || shop.lastSessionResult || {};
    var items = Array.isArray(shop.items) ? shop.items : [];
    var choices = Array.isArray(shop.choices) ? shop.choices : [];
    var services = Array.isArray(shop.services) ? shop.services : [];
    var silver = shop.silver != null ? shop.silver : ((v.resources && v.resources.silver) || 0);
    var chooseLeft = shop.chooseLeft != null ? shop.chooseLeft : 0;
    var refreshCost = shop.refreshCost != null ? shop.refreshCost : 4;
    var owned = Array.isArray(v.relics) ? v.relics : [];
    var sell = shop.sell && Array.isArray(shop.sell.ownerRelics) ? shop.sell.ownerRelics.filter(function (r) { return r && r.sellable !== false; }) : [];
    var mainFull = owned.filter(function (r) { return r && r.slot !== 'consumable'; }).length >= 6;
    var passBanner = '';
    if (sr && (sr.passed != null || sr.shortfall != null)) {
      var passReward = sr.passReward != null ? sr.passReward : (sr.passRewardSilver != null ? sr.passRewardSilver : 0);
      passBanner = sr.passed
        ? '<div class="kj3-warn kj3-warn--ok"><b>' + esc(TV('第 {s} 场达标：银两 +{r}', 'Session {s} met: silver +{r}', { s: v.session || 1, r: passReward })) + (sr.excessBonus ? ' · ' + esc(TV('超额 +{b}', 'excess +{b}', { b: sr.excessBonus })) : '') + '</b><span>' + esc(T('场间可以：三选一、逛文房摊、刷新、焚稿换宝；准备好就进入下一场。', 'Interlude: pick a reward, browse the shop, refresh, or burn for treasure; then enter the next session.')) + '</span></div>'
        : '<div class="kj3-warn kj3-warn--danger"><b>' + esc(T('本场欠额：无银两、无文房三选一；第 2 次欠额将榜外。', 'Shortfall: no silver, no trinket choice; a second shortfall sends you outside the list.')) + (sr.warnings && sr.warnings.length ? ' · ' + esc(sr.warnings.map(L).join(' · ')) : '') + '</b><span>' + esc(T('仍可在文房摊用剩余银两；准备好就进入下一场。', 'You may still spend remaining silver in the shop; enter the next session when ready.')) + '</span></div>';
    }
    var choiceHTML = '';
    if (choices.length && chooseLeft > 0) {
      choiceHTML = '<section class="kj3-shop-sec kj3-shop-reward">' +
        '<header class="kj3-shop-head"><h2>' + esc(TV('场间三选一（剩 {n} 次）', 'Pick one reward ({n} left)', { n: chooseLeft })) + '</h2><p>' + esc(T('达标奖励：从三件中挑一件，立刻进入文房栏；主文房满 6 格时无法再选（可先卖出）。', 'A reward for meeting the quota: take one of three; it enters your trinkets. If your six main slots are full you must sell one first.')) + '</p></header>' +
        '<div class="kj3-cards kj3-cards--starter">' + choices.map(function (r) { return relicChoiceCardHTML(r, false, 'reward'); }).join('') + '</div>' +
        '</section>';
    }
    var itemHTML = items.map(function (r) {
      var price = r.price != null ? r.price : r.cost;
      var isCons = r.kind === 'consumable' || r.slot === 'consumable' || r.rarity === 'consumable';
      var ownedItem = !!r.owned;
      var canBuy = r.canBuy !== false && !ownedItem;
      var afford = price != null ? silver >= price : true;
      var reason = r.reason || (!afford ? T('银两不足', 'Not enough silver') : '');
      var key = r.key || r.id;
      var slotLabelTxt = isCons ? T('消耗品', 'Consumable') : kindLabel(r);
      return '<article class="kj3-shopitem' + (canBuy && afford ? '' : ' is-disabled') + (ownedItem ? ' is-owned' : '') + '" data-rarity="' + esc(r.rarity || 'common') + '">' +
        '<header class="kj3-shopitem-head">' + relicIconHTML(r, 'kj3-ico--lg') +
          '<div class="kj3-shopitem-title"><h3>' + esc(L(r.name)) + '</h3><p class="kj3-shopitem-meta"><span class="kj3-rarity kj3-rarity--' + esc(r.rarity || 'common') + '">' + esc(rarityLabel(r)) + '</span> ' + (slotLabelTxt ? '<span class="kj3-chip">' + esc(slotLabelTxt) + '</span> ' : '') + '<span class="kj3-shopitem-price kj3-num">' + (price != null ? esc(price) + ' ' + esc(T('两', 'silver')) : '—') + '</span></p></div>' +
        '</header>' +
        '<p class="kj3-shopitem-summary">' + esc(L(r.summary || '')) + '</p>' +
        '<p class="kj3-shopitem-rule"><b>' + esc(T('规则', 'Rule')) + '</b> ' + esc(L(r.rules || '')) + '</p>' +
        (r.example ? '<p class="kj3-shopitem-example"><b>' + esc(T('例', 'Ex')) + '</b> ' + esc(L(r.example)) + '</p>' : '') +
        '<div class="kj3-shopitem-foot">' +
          (ownedItem ? '<span class="kj3-tag kj3-tag--ok">' + esc(T('已拥有', 'Owned')) + '</span>' : '') +
          (mainFull && !isCons && !ownedItem ? '<span class="kj3-shopitem-replace">' + esc(T('主文房已满（6/6）：先卖出下方一件再买', 'Main slots full (6/6): sell one below first')) + '</span>' : '') +
          (reason && !ownedItem ? '<span class="kj3-shopitem-reason">' + esc(reason) + '</span>' : '') +
          '<button type="button" class="kj3-btn kj3-btn--sm ' + (canBuy && afford ? 'kj3-btn--primary' : 'kj3-btn--ghost') + '" data-act="shop-buy" data-id="' + esc(r.id) + '" data-key="' + esc(key) + '"' + (canBuy && afford ? '' : ' disabled') + '>' + esc(ownedItem ? T('已拥有', 'Owned') : T('购买', 'Buy')) + (price != null && !ownedItem ? ' · ' + esc(price) + ' ' + esc(T('两', 'silver')) : '') + '</button>' +
        '</div>' +
        '</article>';
    }).join('');
    var serviceHTML = services.length ? '<section class="kj3-shop-sec"><header class="kj3-shop-head"><h2>' + esc(T('号舍杂项', 'Cell services')) + '</h2><p>' + esc(T('药铺调养、灯烛、情报与旧评本：按需购买，明码标价。', 'Clinic rest, candles, intelligence and old reviews—priced plainly.')) + '</p></header><div class="kj3-services">' + services.map(function (sv) {
      var price = sv.price != null ? sv.price : sv.cost;
      var canUse = sv.canUse != null ? sv.canUse : (sv.available !== false && !sv.used);
      var reason = sv.reason || (sv.used ? T('本场已用', 'Used this session') : '');
      return '<button type="button" class="kj3-service" data-act="shop-service" data-id="' + esc(sv.id) + '"' + (canUse ? '' : ' disabled') + '><span class="kj3-service-name">' + esc(L(sv.name)) + (sv.used ? ' <span class="kj3-tag">' + esc(T('已用', 'Used')) + '</span>' : '') + '</span><span class="kj3-service-desc">' + esc(L(sv.summary || sv.desc || '') + (reason ? ' · ' + reason : '')) + '</span><span class="kj3-service-price kj3-num">' + (price != null ? esc(price) + ' ' + esc(T('两', 'silver')) : '') + '</span></button>';
    }).join('') + '</div></section>' : '';
    var sellHTML = '';
    if (sell.length && shop.sell) {
      sellHTML = '<section class="kj3-shop-sec"><header class="kj3-shop-head"><h2>' + esc(TV('卖出文房（本场 {u}/{m}）', 'Sell trinkets ({u}/{m} this session)', { u: shop.sell.used || 0, m: shop.sell.max || 2 })) + '</h2><p>' + esc(T('主文房满 6 格时先卖出一件；卖出价按原价折算，禁物不可卖。', 'Sell one before buying when all six slots are full; the price is a fraction of cost, and forbidden items cannot be sold.')) + '</p></header><div class="kj3-sellstrip">' + sell.map(function (r) {
        return '<button type="button" class="kj3-sellopt" data-act="shop-sell" data-id="' + esc(r.id) + '" title="' + esc(L(r.name) + ' · ' + L(r.summary || '')) + '">' + relicIconHTML(r) + '<span class="kj3-sellopt-name">' + esc(L(r.name)) + '</span><b class="kj3-num">' + esc(r.sellPrice != null ? r.sellPrice + ' ' + T('两', 'silver') : '') + '</b></button>';
      }).join('') + '</div></section>';
    }
    var burnShop = '';
    if (shop.burn && (shop.burn.available || shop.burn.allowed) && !shop.burn.used) {
      var burnOpts = Array.isArray(shop.burn.options) ? shop.burn.options.filter(function (o) { return o && o.canBurn !== false; }) : [];
      var bv = burnOpts.length ? burnOpts[0] : null;
      burnShop = '<section class="kj3-shop-sec"><header class="kj3-shop-head"><h2>' + esc(T('焚稿换宝（每场 1 次）', 'Burn for treasure (once per session)')) + '</h2><p>' + esc(T('牺牲本场压卷，换 +5 银两或随机 1 件普通/精良文房；心神 −2。压卷不计场额，故不影响已交卷结果。', 'Sacrifice this session’s signature for +5 silver or one random common/fine trinket; mind −2. The signature was excluded from the quota, so the submitted total is unchanged.')) + '</p></header>' +
        (bv ? '<button type="button" class="kj3-btn kj3-btn--ghost" data-act="shop-burn" data-paper="' + esc(bv.paperId || '') + '">' + esc(TV('焚掉压卷（第 {i} 卷 · {v}）换 +5 银两', 'Burn signature (paper {i} · {v}) for +5 silver', { i: '?' , v: num(bv.value || 0) })) + '</button>' : '') +
        '</section>';
    }
    var ownedStrip = '<div class="kj3-ownedstrip"><span class="kj3-ownedstrip-k">' + esc(T('已备文房', 'Your trinkets')) + '</span>' + (owned.length ? owned.map(function (r) { return '<span class="kj3-ownedchip" title="' + esc(L(r.summary || '')) + '">' + relicIconHTML(r) + esc(L(r.name)) + '</span>'; }).join('') : '<span class="kj3-ownedstrip-none">' + esc(T('暂无', 'none')) + '</span>') + '</div>';
    var replaceBar = '';
    if (ctx.ui && ctx.ui.replaceFor && ctx.isMock) {
      var buyItem = items.filter(function (x) { return x.id === ctx.ui.replaceFor; })[0];
      replaceBar = '<div class="kj3-replacebar" role="region" aria-label="' + esc(T('选择要替换的文房', 'Choose a trinket to replace')) + '">' +
        '<p class="kj3-replacebar-title"><b>' + esc(T('主文房已满（6/6）', 'Main trinket slots full (6/6)')) + '</b> — ' + esc(T('买入', 'Buying')) + ' 「' + esc(buyItem ? L(buyItem.name) : (ctx.ui.replaceFor || '')) + '」 ' + esc(T('需要替换掉一件：', 'requires replacing one:')) + '</p>' +
        '<div class="kj3-replacebar-opts">' + owned.filter(function (r) { return r && r.slot !== 'consumable'; }).map(function (r) {
          return '<button type="button" class="kj3-replaceopt" data-act="shop-replace-pick" data-id="' + esc(r.id) + '">' + relicIconHTML(r) + '<span>' + esc(L(r.name)) + '</span></button>';
        }).join('') + '</div>' +
        '<button type="button" class="kj3-btn kj3-btn--quiet kj3-btn--sm" data-act="shop-replace-cancel">' + esc(T('取消购买', 'Cancel purchase')) + '</button>' +
        '</div>';
    }
    return '<div class="kj3-screen kj3-screen--shop">' +
      bgHTML(ctx) + topbar(ctx) +
      '<main id="kj3-main" class="kj3-shop" tabindex="-1">' +
        '<div class="kj3-shop-top">' +
          '<div><p class="kj3-kicker"><span class="kj3-kicker-line" aria-hidden="true"></span>' + esc(TV('第 {s} 场后 · 场间', 'After session {s} · Interlude', { s: v.session || 1 })) + '</p><h1 class="kj3-h1">' + esc(T('场间 · 文房摊', 'Interlude · The trinket stall')) + '</h1></div>' +
          '<div class="kj3-shop-purse"><span>' + esc(T('银两', 'Silver')) + '</span><b class="kj3-num">' + esc(num(silver)) + '</b></div>' +
        '</div>' +
        passBanner + ownedStrip + choiceHTML +
        '<section class="kj3-shop-sec kj3-shop-stall">' +
          '<header class="kj3-shop-head"><h2>' + esc(TV('文房摊（{n} 件）', 'Trinket stall ({n} items)', { n: items.length })) + '</h2><p>' + esc(T('价格与效果明示；买入前可看精确规则、例子与替换提示。每件文房都会真实触发；禁物不入货架（暗摊不推荐）。', 'Prices and effects are explicit; read the exact rule and example before buying. Every trinket really triggers; forbidden items are never stocked here.')) + '</p></header>' +
          replaceBar +
          (itemHTML ? '<div class="kj3-shopgrid">' + itemHTML + '</div>' : '<p class="kj3-shop-empty">' + esc(T('货架空了。可以刷新或继续。', 'The stall is empty. Refresh or move on.')) + '</p>') +
          '<div class="kj3-shop-stallfoot">' +
            '<button type="button" class="kj3-btn kj3-btn--ghost" data-act="shop-refresh"' + (shop.canRefresh === false || silver < refreshCost ? ' disabled' : '') + '>' + esc(TV('刷新货架（{c} 两）', 'Refresh stall ({c} silver)', { c: refreshCost })) + '</button>' +
            '<span class="kj3-shop-stallnote">' + esc(T('刷新会换掉未买的货品；已买与已拥有不受影响。', 'Refreshing replaces unbought items; owned trinkets are unaffected.')) + '</span>' +
          '</div>' +
        '</section>' +
        serviceHTML + sellHTML + burnShop +
        '<div class="kj3-shop-actions">' +
          '<button type="button" class="kj3-btn kj3-btn--primary kj3-btn--xl" data-act="shop-skip">' + esc((v.session || 1) >= 3 ? T('进入桂榜 · 看榜', 'To Gui Bang · read the list') : T('进入下一场', 'Enter the next session')) + ICON.arrow + '</button>' +
          (chooseLeft > 0 ? '<span class="kj3-shop-remaining">' + esc(TV('还有 {n} 次三选一未选（可在进入下一场前选）', '{n} reward pick(s) left before moving on', { n: chooseLeft })) + '</span>' : '') +
        '</div>' +
      '</main>' +
      '</div>';
  }

  function demoEntries(playerName, passed, seed, count) {
    var pool = [
      ['沈汝舟', '杭州府'], ['周砚秋', '绍兴府'], ['陈之翰', '宁波府'], ['陆承恩', '嘉兴府'], ['顾惟俭', '湖州府'],
      ['张问渠', '金华府'], ['何知远', '温州府'], ['孙敬之', '台州府'], ['叶知秋', '处州府'], ['林慎行', '福州府'],
      ['徐文炳', '严州府'], ['赵崇礼', '衢州府'], ['钱守拙', '苏州府'], ['吴敬之', '松江府']
    ];
    var out = [];
    var n = count || 14;
    for (var i = 0; i < n; i++) {
      var pick = pool[(i + (Number(seed) || 0)) % pool.length];
      out.push({ name: pick[0], place: pick[1], mine: false });
    }
    if (passed) {
      var at = 3 + ((Number(seed) || 0) % 6);
      out.splice(at, 0, { name: playerName || T('某生', 'A candidate'), place: T('本考区', 'This region'), mine: true, rank: at + 1 });
    }
    return out;
  }

  function guiBangScreen(ctx) {
    var v = ctx.view || {};
    var gb = v.guiBang || v.nextGate || {};
    var stage = v.stage;
    var isGate = stage === 'next-gate';
    var passed = gb.passed != null ? gb.passed : true;
    var P = gb.P != null ? gb.P : (v.P != null ? v.P : 0);
    var profileId = (v.profile && v.profile.id) || 'qing-daoguang-zhejiang';
    var line = gb.line != null ? gb.line : (gb.jurenLine != null ? gb.jurenLine : linesFor(profileId).juren);
    var entries = Array.isArray(gb.entries) && gb.entries.length ? gb.entries : null;
    var isDemo = false;
    var me = null;
    if (entries) { entries.forEach(function (e) { if (e && (e.isPlayer || e.mine)) me = e; }); }
    var playerName = (me && me.name) || (ctx.ui && ctx.ui.nick) || T('某生', 'A candidate');
    if (!entries) { entries = demoEntries(playerName, passed, v.seed, 14); isDemo = true; entries.forEach(function (e) { if (e.mine) me = e; }); }
    else {
      entries = entries.map(function (e) {
        var isMe = !!(e && (e.isPlayer || e.mine));
        return Object.assign({}, e, { mine: isMe, name: e.name || '—' });
      });
    }
    var found = ctx.ui && ctx.ui.guibangFound;
    var canCapital = gb.canGoCapital != null ? gb.canGoCapital : true;
    var canStop = gb.canStop != null ? gb.canStop : true;
    var stopRec = !!gb.stopRecommended || profileId !== 'ming-wanli';
    var inst = !!gb.institutionalScript || profileId !== 'ming-wanli';
    var listHTML = entries.map(function (e, i) {
      var isMe = !!e.mine;
      var showMe = isMe && found;
      return '<li class="kj3-name' + (isMe ? ' is-me' : '') + (showMe ? ' is-found' : '') + (isMe && !found ? ' is-hidden' : '') + '">' +
        '<span class="kj3-name-rank kj3-num">' + (e.rank != null ? e.rank : i + 1) + '</span>' +
        '<span class="kj3-name-name">' + esc(showMe || !isMe ? (e.name || '—') : '—') + '</span>' +
        '<span class="kj3-name-place">' + esc(e.place || '') + '</span>' +
        '<span class="kj3-name-mark" aria-hidden="true">' + (isMe ? (showMe ? '◉' : '·') : '') + '</span>' +
        '</li>';
    }).join('');
    var rankLine = '';
    if (passed) {
      if (gb.rank != null) rankLine = TV('榜上第 {r} 名', 'No. {r} on the list', { r: gb.rank });
      else if (me && me.rank != null) rankLine = TV('榜上第 {r} 名', 'No. {r} on the list', { r: me.rank });
    }
    var verdict = passed
      ? '<div class="kj3-gb-verdict is-pass"><span class="kj3-gb-seal" aria-hidden="true">中举</span><div><p class="kj3-gb-vtitle">' + esc(T('榜上有名', 'Your name is on the list')) + (rankLine ? ' <span class="kj3-gb-rank">' + esc(rankLine) + '</span>' : '') + '</p><p class="kj3-gb-vtext">' + esc(TV('乡试表现分 P {p} ≥ 中举线 {l}。你中了举。', 'Provincial performance P {p} ≥ juren line {l}. You passed.', { p: num(P), l: num(line) })) + '</p></div></div>'
      : '<div class="kj3-gb-verdict is-fail"><span class="kj3-gb-seal" aria-hidden="true">榜外</span><div><p class="kj3-gb-vtitle">' + esc(T('榜上无名', 'No name on the list')) + '</p><p class="kj3-gb-vtext">' + esc(gb.menlu
        ? TV('重罪未被查，但门路标记生效：表现分 P 被压至中举线 {l} 之下，最终 P {p}，榜外。走门路不是科举的常态，也不是本作推荐路径。', 'You were not caught, but the back-road mark applies: performance was capped below the juren line {l} (final P {p}), outside the list. Back roads were never the norm of the examination, nor a recommended path here.', { p: num(P), l: num(line) })
        : TV('乡试表现分 P {p} < 中举线 {l}。本场共 {t} 人上榜，榜外是绝大多数。', 'Provincial performance P {p} < juren line {l}. {t} names made the list; most stayed outside.', { p: num(P), l: num(line), t: (gb.total != null ? gb.total : entries.length) })) + '</p></div></div>';
    var refRaw = gb.ref094 || gb.refXiangshi || null;
    if (lang === 'en' && typeof refRaw === 'string' && /[\u4e00-\u9fff]/.test(refRaw)) refRaw = null;
    var refText = '';
    if (refRaw) {
      if (typeof refRaw === 'string') refText = refRaw;
      else if (refRaw.text || refRaw.note) refText = L(refRaw.text || refRaw.note);
    }
    if (!refText && profileId === 'qing-daoguang-zhejiang') refText = T('约 0.94%——道光年间浙江乡试解额 94 名，伍跃按约一万名考生估算；这是估算，不是实录应试人数，不是全国平均，也不是你的个人概率。', 'About 0.94% — an estimate for Zhejiang under Daoguang: 94 places on an assumed 10,000 candidates (Wu Yue 2016). It is not a count of actual candidates, a national average, or your personal odds.');
    // 0.94% / regional reference rates are NOT shown on the list screen (red line: they live on the
    // prologue reference card, ending source cards, help and sources). Only the no-lottery rule stays.
    var refHTML = '<div class="kj3-refcard kj3-refcard--gb kj3-refcard--rule">' +
      '<p class="kj3-refcard-kicker">' + esc(T('放榜口径', 'How the list works')) + '</p>' +
      '<p>' + esc(T('放榜不抽签：中举由乡试表现分 P 与中举线决定；历史参照率不参与任何判定，也不在本屏展示（见序章参考卡、结局史料卡与来源页）。', 'No lottery at the list: passing is decided by provincial performance P against the juren line; reference rates enter no calculation and are not shown on this screen (see the prologue reference card, ending source cards and Sources page).')) + '</p>' +
      '</div>';
    var actions = '';
    var stopFirst = stopRec || !canCapital;
    var btnStop = '<button type="button" class="kj3-btn ' + (stopFirst ? 'kj3-btn--primary' : 'kj3-btn--ghost') + ' kj3-btn--xl" data-act="guibang-next" data-action="stop"><span>' + esc(stopFirst ? T('止步 · 以举人身份（推荐）', 'Stop as a juren (recommended)') : T('止步 · 以举人身份', 'Stop as a juren')) + '</span>' + (stopFirst ? ICON.arrow : '') + '</button>';
    var btnCapital = '<button type="button" class="kj3-btn ' + (stopFirst ? 'kj3-btn--ghost' : 'kj3-btn--primary') + ' kj3-btn--xl" data-act="guibang-next" data-action="capital"><span>' + esc(T('赴京 · 会试（制度剧本）', 'Go to the capital · Metropolitan (institutional script)')) + '</span>' + (stopFirst ? '' : ICON.arrow) + '</button>';
    if (isGate) {
      actions = '<div class="kj3-gb-actions">' + (stopFirst ? btnStop + btnCapital : btnCapital + btnStop) + '</div>' +
        '<p class="kj3-gb-hint">' + esc(inst ? T('清三剧本的赴京段为制度剧本与游戏化判定；清代会试无可靠录取统计，本作不编。止步为举人（juren-silence）。', 'For the three Qing scripts the capital stretch is an institutional script with game checks; no reliable Qing metropolitan statistic exists and we invent none. Stopping ends as juren-silence.') : T('明剧本可赴京会试：会试约 8.6% 为时段平均参照，仅作史料卡；止步亦为举人。', 'The Ming script may go to the capital: the c. 8.6% metropolitan figure is a period average for the source card only; stopping also ends as a juren.')) + '</p>';
    } else if (!passed) {
      actions = '<div class="kj3-gb-actions"><button type="button" class="kj3-btn kj3-btn--primary kj3-btn--xl" data-act="finish-ending">' + esc(T('看结局 · 榜外', 'See the ending')) + ICON.arrow + '</button></div>';
    } else {
      actions = '<div class="kj3-gb-actions">' + (canCapital ? (stopFirst ? btnStop + btnCapital : btnCapital + (canStop ? btnStop : '')) : (canStop ? btnStop : '')) + '</div>' +
        '<p class="kj3-gb-hint">' + esc(inst ? T('清三剧本的赴京段为制度剧本与游戏化判定；清代会试无可靠录取统计，本作不编。止步为举人（juren-silence），是默认推荐。', 'For the three Qing scripts the capital stretch is an institutional script with game checks; no reliable Qing metropolitan statistic exists and we invent none. Stopping as juren (juren-silence) is the recommended default.') : T('明剧本可赴京会试：会试约 8.6% 为时段平均参照，仅作史料卡；止步亦为举人。', 'The Ming script may go to the capital: the c. 8.6% metropolitan figure is a period average for the source card only; stopping also ends as a juren.')) + '</p>';
    }
    return '<div class="kj3-screen kj3-screen--guibang">' +
      bgHTML(ctx) + topbar(ctx) +
      '<main id="kj3-main" class="kj3-guibang" tabindex="-1">' +
        '<div class="kj3-gb-grid">' +
          '<section class="kj3-gb-main">' +
            '<p class="kj3-kicker"><span class="kj3-kicker-line" aria-hidden="true"></span>' + esc(isGate ? T('中举之后 · 赴京或止步', 'After passing · Capital or stop') : T('桂榜 · 乡试放榜', 'Gui Bang · The provincial list')) + ' <span class="kj3-tag kj3-tag--game">' + esc(T('游戏化', 'Game convention')) + '</span></p>' +
            '<h1 class="kj3-gb-title">' + esc(isGate ? T('去留', 'Go or stay') : T('桂榜', 'Gui Bang')) + '</h1>' +
            '<p class="kj3-gb-en" lang="en">' + esc(isGate ? 'To the Capital, or a Juren’s Seat' : 'The Osmanthus List') + '</p>' +
            '<p class="kj3-gb-lead">' + esc(isGate
              ? T('你已中举。往前是赴京会试：明有 8.6% 的时段平均可作史料参照；清三剧本无可靠录取统计，赴京段为制度剧本。止步也是举人：举人已是一种身份与出路，不是失败。', 'You have passed. Ahead lies the metropolitan examination: the Ming figure of c. 8.6% is historical context; for the Qing scripts no reliable statistic survives and the capital stretch is an institutional script. Stopping is also a juren: already a standing and a way forward, not a failure.')
              : T('三场九卷已毕。榜上留几个名字，榜外是绝大多数人。你的名字在不在上面，由表现分 P 与中举线决定——不是抽签。', 'Three sessions, nine papers. A few names stay on the list; most stay beyond it. Whether yours is here is decided by performance P against the juren line—not by a draw.')) + '</p>' +
            verdict +
            refHTML +
            '<div class="kj3-gb-score">' +
              '<div class="kj3-gb-scorecell"><span>' + esc(T('乡试表现分 P', 'Provincial P')) + '</span><b class="kj3-num">' + esc(num(P)) + '</b></div>' +
              '<div class="kj3-gb-scorecell"><span>' + esc(T('中举线', 'Juren line')) + '</span><b class="kj3-num">' + esc(num(line)) + '</b></div>' +
              '<div class="kj3-gb-scorecell"><span>' + esc(T('结果', 'Outcome')) + '</span><b class="' + (passed ? 'is-ok' : 'is-short') + '">' + esc(passed ? T('中举', 'Passed') : T('榜外', 'Outside')) + '</b></div>' +
            '</div>' +
            actions +
          '</section>' +
          '<aside class="kj3-gb-listwrap">' +
            '<div class="kj3-sheet kj3-gb-sheet">' +
              '<header class="kj3-gb-sheethead"><span>' + esc(TV('第 {s} 场 · 乡试榜', 'Session {s} · Provincial list', { s: v.session || 3 })) + '</span><span>' + esc(isDemo ? T('同科榜文（示意，非完整榜单）', 'Sample list (illustrative, not complete)') : T('同科榜文（示意）', 'Fellow candidates (sample)')) + '</span></header>' +
              '<ol class="kj3-namelist" aria-label="' + esc(T('榜上名单', 'Names on the list')) + '">' + listHTML + '</ol>' +
              '<footer class="kj3-gb-sheetfoot">' +
                (passed ? '<button type="button" class="kj3-btn kj3-btn--sm ' + (found ? 'kj3-btn--gold' : 'kj3-btn--primary') + '" data-act="guibang-find">' + (found ? ICON.check + ' ' + esc(T('已找到你的名字', 'Found your name')) : ICON.search + ' ' + esc(T('在榜上找我的名字', 'Find my name on the list'))) + '</button>' : '<span class="kj3-gb-sheetnote">' + esc(T('榜上无名——落第是常态，不是你的全部。', 'No name on the list—failure was the norm, and not the whole of you.')) + '</span>') +
                '<span class="kj3-gb-sheetnote">' + esc(T('榜文名单为游戏化示意；真实正榜按名次列中举者（另有副榜），与游戏内名次无关。', 'Names here are illustrative; a real main list ranked those who passed (with a separate supplementary list), unrelated to in-game ranks.')) + '</span>' +
              '</footer>' +
            '</div>' +
          '</aside>' +
        '</div>' +
      '</main>' +
      '</div>';
  }

  function huishiScreen(ctx) {
    var v = ctx.view || {};
    var h = v.huishi || {};
    var profileId = (v.profile && v.profile.id) || '';
    var isMing = profileId === 'ming-wanli';
    var passed = h.passed != null ? h.passed : (h.P_final != null && h.line != null ? h.P_final >= h.line : null);
    var P = h.P != null ? h.P : (v.P != null ? v.P : 0);
    var c = h.c != null ? h.c : 0;
    var Pf = h.P_final != null ? h.P_final : (P + c);
    var line = h.line != null ? h.line : (h.huishiLine != null ? h.huishiLine : linesFor(profileId).huishi);
    var reserves = Array.isArray(h.reserves) ? h.reserves : (v.sessionPapers ? [] : []);
    var refHTML = '';
    if (isMing) {
      refHTML = '<div class="kj3-refcard"><p class="kj3-refcard-kicker">' + esc(T('历史参照 · 会试', 'Historical reference · Metropolitan')) + '</p><p>' + esc(T('约 8.6%——洪武至万历中平均（郭培贵 2006）；时段平均，非单科，万历后期或更低。', 'c. 8.6% — Hongwu to mid-Wanli average (Guo Peigui 2006); a period average, not one sitting, possibly lower late in Wanli.')) + '</p></div>';
    } else {
      refHTML = '<div class="kj3-refcard"><p class="kj3-refcard-kicker">' + esc(T('制度剧本 · 史料沉默', 'Institutional script · The record is silent')) + '</p><p>' + esc(T('清代会试无可靠录取统计，本作不编；赴京段为制度剧本与游戏化判定，不显示录取率。', 'No reliable Qing metropolitan pass rate survives, and we invent none. The capital stretch is an institutional script with game checks and shows no pass rate.')) + '</p></div>';
    }
    var verdict = passed == null ? '' : (passed
      ? '<div class="kj3-gb-verdict is-pass"><span class="kj3-gb-seal" aria-hidden="true">贡士</span><div><p class="kj3-gb-vtitle">' + esc(T('会试通过', 'Metropolitan passed')) + '</p><p class="kj3-gb-vtext">' + esc(TV('P_final = P {p} + c {c} = {f} ≥ 会试线 {l}。你成为贡士，进入殿试。', 'P_final = P {p} + c {c} = {f} ≥ line {l}. You are a gongshi; on to the palace examination.', { p: num(P), c: num(c), f: num(Pf), l: num(line) })) + '</p></div></div>'
      : '<div class="kj3-gb-verdict is-fail"><span class="kj3-gb-seal" aria-hidden="true">举人</span><div><p class="kj3-gb-vtitle">' + esc(T('会试落第 · 仍是举人', 'Metropolitan failed — still a juren')) + '</p><p class="kj3-gb-vtext">' + esc(TV('P_final = P {p} + c {c} = {f} < 会试线 {l}。你仍是举人，不是回到原点。', 'P_final = P {p} + c {c} = {f} < line {l}. You are still a juren—not back where you started.', { p: num(P), c: num(c), f: num(Pf), l: num(line) })) + '</p></div></div>');
    return '<div class="kj3-screen kj3-screen--huishi">' +
      bgHTML(ctx) + topbar(ctx) +
      '<main id="kj3-main" class="kj3-huishi" tabindex="-1">' +
        '<div class="kj3-huishi-grid">' +
          '<section class="kj3-huishi-main">' +
            '<p class="kj3-kicker"><span class="kj3-kicker-line" aria-hidden="true"></span>' + esc(T('会试 · 春闱', 'Metropolitan examination')) + ' <span class="kj3-tag ' + (isMing ? 'kj3-tag--ok' : 'kj3-tag--game') + '">' + esc(isMing ? T('有据参照', 'Documented context') : T('制度剧本', 'Institutional script')) + '</span></p>' +
            '<h1 class="kj3-gb-title">' + esc(T('会试', 'Metropolitan')) + '</h1>' +
            '<p class="kj3-gb-en" lang="en">The Metropolitan Examination</p>' +
            '<p class="kj3-gb-lead">' + esc(T('三张压卷是你的“行卷”：它们的卷值均值决定会试加成 c（0–20）；压卷印再 +3。P_final = P + c，对着会试线判定。', 'Your three signatures are your portfolio: their mean value sets the metropolitan bonus c (0–20), plus +3 for the signature seal. P_final = P + c against the metropolitan line.')) + '</p>' +
            verdict +
            '<div class="kj3-huishi-formula">' +
              '<div class="kj3-hcell"><span>' + esc(T('乡试表现分 P', 'Provincial P')) + '</span><b class="kj3-num">' + esc(num(P)) + '</b></div>' +
              '<span class="kj3-hop" aria-hidden="true">+</span>' +
              '<div class="kj3-hcell"><span>' + esc(T('会试加成 c（压卷）', 'Reserve bonus c')) + '</span><b class="kj3-num">' + esc(num(c)) + '</b></div>' +
              '<span class="kj3-hop" aria-hidden="true">=</span>' +
              '<div class="kj3-hcell kj3-hcell--total"><span>' + esc(T('P_final', 'P_final')) + '</span><b class="kj3-num">' + esc(num(Pf)) + '</b></div>' +
              '<div class="kj3-hcell"><span>' + esc(T('会试线', 'Metropolitan line')) + '</span><b class="kj3-num">' + esc(num(line)) + '</b></div>' +
            '</div>' +
            (reserves.length ? '<div class="kj3-huishi-reserves"><p class="kj3-smallhead">' + esc(T('计入 c 的压卷', 'Signatures counted in c')) + '</p>' + reserves.map(function (r, i) { return '<span class="kj3-reserve">' + esc(TV('压卷 {i} · {v}', 'Signature {i} · {v}', { i: i + 1, v: num(r.value != null ? r.value : r) })) + '</span>'; }).join('') + '</div>' : '') +
            refHTML +
            '<div class="kj3-gb-actions"><button type="button" class="kj3-btn kj3-btn--primary kj3-btn--xl" data-act="huishi-continue">' + esc(passed === false ? T('接受结果 · 看结局', 'Accept · see the ending') : passed === true ? T('进入殿试', 'To the palace examination') : T('继续', 'Continue')) + ICON.arrow + '</button></div>' +
          '</section>' +
          '<aside class="kj3-huishi-side">' + examinerMiniHTML(v.examiner, v.environment) +
            '<div class="kj3-sheet kj3-huishi-note"><h2>' + esc(T('会试是什么', 'What the metropolitan exam is')) + '</h2><p>' + esc(T('会试在京城举行，由礼部主持；中式者称贡士，方可参加殿试。明清会试录取极窄；本作以压卷均值折算成 c（游戏化），并以会试线判定通过与否（游戏化）。', 'The metropolitan examination was held in the capital under the Ministry of Rites; those who passed became gongshi and sat the palace examination. Admissions were narrow; here a signature-value formula yields c (game convention), and a game line decides the outcome.')) + '</p></div>' +
            '<div class="kj3-sheet kj3-huishi-note"><h2>' + esc(T('仍是举人', 'Still a juren')) + '</h2><p>' + esc(T('会试落第不改变你已中举的事实：你仍是举人，仍有身份与出路。左宗棠三次会试不第，仍以举人身份入仕。', 'Failing the metropolitan does not undo your juren status: you remain a juren with standing and paths. Zuo Zongtang failed it three times and still entered office as a juren.')) + '</p></div>' +
          '</aside>' +
        '</div>' +
      '</main>' +
      '</div>';
  }

  function dianshiScreen(ctx) {
    var v = ctx.view || {};
    var d = v.dianshi || {};
    var profileId = (v.profile && v.profile.id) || '';
    var isMing = profileId === 'ming-wanli';
    var assigned = ctx.ui && ctx.ui.dianshiPick ? ctx.ui.dianshiPick : (d.choice || null);
    var papers = (v.sessionPapers || []).filter(function (p) { return p && p.status !== 'ruined'; });
    var reserve = d.signatureId || d.reserveId || null;
    var needBar = !!d.needsReaction;
    var result = d.result || null;
    var lines = d.lines || linesFor(profileId);
    var bands = [
      ['perfect', 9], ['great', 7], ['good', 5], ['fair', 2], ['miss', 0]
    ];
    var bandHTML = bands.map(function (b) { var bi = bandInfo(b[0]); return '<span class="kj3-dband kj3-dband--' + bi.cls + '"><b>' + esc(bi.label) + '</b> ' + esc(mult(bi.mult)) + ' → <b class="kj3-num">d ' + esc(b[1]) + '</b></span>'; }).join('');
    return '<div class="kj3-screen kj3-screen--dianshi">' +
      bgHTML(ctx) + topbar(ctx) +
      '<main id="kj3-main" class="kj3-dianshi" tabindex="-1">' +
        '<div class="kj3-dianshi-grid">' +
          '<section class="kj3-dianshi-main">' +
            '<p class="kj3-kicker"><span class="kj3-kicker-line" aria-hidden="true"></span>' + esc(T('殿试 · 金殿传胪', 'Palace examination · The proclamation')) + ' <span class="kj3-tag ' + (isMing ? 'kj3-tag--ok' : 'kj3-tag--game') + '">' + esc(isMing ? T('有据参照', 'Documented context') : T('制度剧本', 'Institutional script')) + '</span></p>' +
            '<h1 class="kj3-gb-title">' + esc(T('殿试', 'Palace Examination')) + '</h1>' +
            '<p class="kj3-gb-en" lang="en">Ranked, Never Eliminated</p>' +
            '<p class="kj3-gb-lead">' + esc(T('殿试不黜落，只排名（1057 年起）。你已至少是进士：这一笔 d 只决定你在金榜上的位置——二甲/三甲、一甲，还是状元。', 'At the palace examination no one is eliminated—only ranked (from 1057). You are at least a jinshi already; this d only sets your place on the list—third/second class, first class, or zhuangyuan.')) + '</p>' +
            (result
              ? '<div class="kj3-gb-verdict is-pass"><span class="kj3-gb-seal" aria-hidden="true">' + esc(endingMeta(result.endingId || 'jinshi').seal) + '</span><div><p class="kj3-gb-vtitle">' + esc(endingMeta(result.endingId || 'jinshi').name) + '</p><p class="kj3-gb-vtext">' + esc(TV('殿试 d = {d}，P_final = {f}。', 'Palace d = {d}, P_final = {f}.', { d: result.d != null ? result.d : 0, f: num(result.P_final != null ? result.P_final : 0) })) + '</p></div></div>'
              : '') +
            '<div class="kj3-choicecards" role="group" aria-label="' + esc(T('殿试策略', 'Palace strategy')) + '">' +
              '<button type="button" class="kj3-choicecard' + (assigned === 'steady' ? ' is-selected' : '') + '" data-act="dianshi-choice" data-choice="steady" aria-pressed="' + (assigned === 'steady' ? 'true' : 'false') + '">' +
                '<span class="kj3-choicecard-kicker">' + esc(T('稳', 'Steady')) + '</span>' +
                '<span class="kj3-choicecard-title">' + esc(T('稳写 · 不求神来', 'Steady · no gamble')) + '</span>' +
                '<span class="kj3-choicecard-desc">' + esc(T('不按反应条，固定 d = 3。保守，但不会失手。', 'No reaction bar; fixed d = 3. Safe, never misses.')) + '</span>' +
                '<span class="kj3-choicecard-num kj3-num">d = 3</span>' +
                '<span class="kj3-choicecard-pick">' + (assigned === 'steady' ? ICON.check + ' ' + esc(T('已选', 'Selected')) : esc(T('选稳', 'Choose steady'))) + '</span>' +
              '</button>' +
              '<button type="button" class="kj3-choicecard kj3-choicecard--gamble' + (assigned === 'gamble' ? ' is-selected' : '') + '" data-act="dianshi-choice" data-choice="gamble" aria-pressed="' + (assigned === 'gamble' ? 'true' : 'false') + '">' +
                '<span class="kj3-choicecard-kicker">' + esc(T('搏', 'Gamble')) + '</span>' +
                '<span class="kj3-choicecard-title">' + esc(T('搏 · 读卷反应条', 'Gamble · reaction bar')) + '</span>' +
                '<span class="kj3-choicecard-desc">' + esc(T('一次反应条（T=1.0s）：越靠朱心，d 越高；失手 d = 0，但不会把你踢出进士。', 'One reaction bar (T=1.0s): closer to the centre means higher d; a miss gives d = 0 but never removes your jinshi standing.')) + '</span>' +
                '<span class="kj3-choicecard-bands">' + bandHTML + '</span>' +
                '<span class="kj3-choicecard-num kj3-num">d 0–9</span>' +
                '<span class="kj3-choicecard-pick">' + (assigned === 'gamble' ? ICON.check + ' ' + esc(T('已选', 'Selected')) : esc(T('选搏', 'Choose gamble'))) + '</span>' +
              '</button>' +
            '</div>' +
            '<div class="kj3-dianshi-actions">' +
              '<button type="button" class="kj3-btn kj3-btn--primary kj3-btn--xl" data-act="dianshi-go"' + (assigned ? '' : ' disabled') + '>' + esc(assigned === 'gamble' ? T('搏 · 开始反应条', 'Gamble · start the reaction bar') : T('稳 · 呈卷', 'Steady · submit to the throne')) + ICON.arrow + '</button>' +
              '<span class="kj3-prologue-hint">' + esc(T('殿试只排名不黜落；辅助模式下「稳」仍 d = 3，「搏」固定 d = 5。', 'The palace ranks without eliminating; with assist, steady stays d = 3 and gamble is fixed at d = 5.')) + '</span>' +
            '</div>' +
            '<p class="kj3-dianshi-note">' + esc(T('明：会试约 8.6% 仅作史料参照；清：制度剧本，无可靠录取统计。本作不设“状元率/一甲率”。', 'Ming: c. 8.6% is historical context only; Qing: an institutional script with no reliable statistic. No “zhuangyuan rate” or “first-class rate” is set here.')) + '</p>' +
            (papers.length && !result ? '<div class="kj3-dianshi-reserves"><p class="kj3-smallhead">' + esc(T('压卷（殿试呈卷；d 只由稳/搏决定）', 'Signature paper (displayed at the palace; d is set by steady/gamble only)')) + '</p>' + papers.map(function (p) {
              var curSig = (ctx.ui && ctx.ui.dianshiSig) || reserve;
              var isSel = curSig ? (curSig === p.id) : false;
              return '<button type="button" class="kj3-reserve-btn' + (isSel ? ' is-selected' : '') + '" data-act="dianshi-signature" data-id="' + esc(p.id || '') + '"><span>' + esc(TV('第 {i} 卷', 'Paper {i}', { i: p.index != null ? p.index : '?' })) + '</span><b class="kj3-num">' + esc(num(p.value || 0)) + '</b>' + (isSel ? ' ' + ICON.check : '') + '</button>';
            }).join('') + '</div>' : '') +
          '</section>' +
          '<aside class="kj3-dianshi-side">' +
            '<div class="kj3-sheet kj3-dianshi-note"><h2>' + esc(T('殿试只排名', 'Ranking, not elimination')) + '</h2><p>' + esc(T('自北宋嘉祐二年（1057）起，殿试不黜落，只定名次。明清沿之：一甲三名（状元、榜眼、探花），二甲赐进士出身，三甲赐同进士出身。', 'From 1057 the palace examination ranked without eliminating; Ming and Qing kept it: three in the first class (zhuangyuan, bangyan, tanhua), the second class received jinshi standing, the third the same standing in a lower order.')) + '</p></div>' +
            '<div class="kj3-sheet kj3-dianshi-note"><h2>' + esc(T('分数线是游戏化的', 'Lines are game conventions')) + '</h2><p>' + esc(TV('本剧本线：一甲 {a} · 状元 {z}。P_final = P + c + d 对照这两条线，决定进士 / 一甲 / 状元。', 'Lines for this script: first class {a} · zhuangyuan {z}. P_final = P + c + d against them decides jinshi / yijia / zhuangyuan.', { a: num(lines.yijia), z: num(lines.zhuangyuan) })) + '</p></div>' +
            examinerMiniHTML(v.examiner, v.environment) +
          '</aside>' +
        '</div>' +
      '</main>' +
      '</div>';
  }

  /* ======================================================================
   * 14. Ending screen
   * ==================================================================== */
  function breakdownRows(breakdown, opts) {
    var b = breakdown || {};
    var defs = [
      { key: 'paper', zh: '场额与卷面', en: 'Quota & paper', cap: 250, desc: ['交卷/场额、整洁、完卷', 'quota met, neatness, completion'] },
      { key: 'quality', zh: '卷值与卷评', en: 'Value & reviews', cap: 350, desc: ['九卷均值与卷评质量', 'mean value & review quality'] },
      { key: 'presence', zh: '临场与反应', en: 'Presence & reactions', cap: 200, desc: ['文思反应、灯温、事件', 'surge reactions, lamp, events'] },
      { key: 'resilience', zh: '身心与余地', en: 'Body, mind & buffer', cap: 100, desc: ['终局身心、灯温、余银', 'end body/mind, lamp, silver buffer'] },
      { key: 'endingBonus', zh: '结局', en: 'Ending', cap: 100, desc: ['结局固定加成', 'fixed ending bonus'] }
    ];
    var total = 0;
    defs.forEach(function (d) { total += Number(b[d.key] || 0); });
    return '<div class="kj3-breakdown">' + defs.map(function (d) {
      var val = Number(b[d.key] || 0);
      var w = Math.max(0, Math.min(100, 100 * val / d.cap));
      return '<div class="kj3-bdrow kj3-bdrow--' + d.key + '">' +
        '<div class="kj3-bdrow-head"><span class="kj3-bdrow-name">' + esc(T(d.zh, d.en)) + '</span><span class="kj3-bdrow-val kj3-num"><b>' + esc(val) + '</b> / ' + d.cap + '</span></div>' +
        '<div class="kj3-bdrow-bar" role="img" aria-label="' + esc(TV('{n} {v}/{c}', '{n} {v}/{c}', { n: T(d.zh, d.en), v: val, c: d.cap })) + '"><i style="width:' + w.toFixed(1) + '%"></i></div>' +
        '<p class="kj3-bdrow-desc">' + esc(T(d.desc[0], d.desc[1])) + '</p>' +
        '</div>';
    }).join('') +
    (opts && opts.hideTotal ? '' : '<div class="kj3-bdrow-total"><span>' + esc(T('合计', 'Total')) + '</span><b class="kj3-num">' + esc(num(total)) + ' / 1000</b></div>') +
    '</div>';
  }

  function peopleForEnding(e) {
    var ids = [];
    if (Array.isArray(e.people)) ids = e.people.map(function (p) { return typeof p === 'string' ? p : (p && p.id); });
    if (!ids.length) ids = FB.endingPeople[e.id] || [];
    var out = [];
    ids.forEach(function (id) {
      if (id && FB.people[id]) out.push({ id: id, p: FB.people[id] });
      else if (id && e.people) {
        var hit = null;
        for (var i = 0; i < e.people.length; i++) { var x = e.people[i]; if (typeof x === 'object' && x.name) { hit = x; break; } }
        if (hit) out.push({ id: hit.id || id, p: hit });
      }
    });
    return out;
  }

  function peopleCardHTML(p) {
    if (!p) return '';
    return '<article class="kj3-person">' +
      '<span class="kj3-person-seal" aria-hidden="true">' + esc(p.seal || '人') + '</span>' +
      '<div class="kj3-person-body">' +
        '<p class="kj3-person-name">' + esc(L(p.name)) + ' <span class="kj3-person-era">' + esc(L(p.era || '')) + '</span></p>' +
        '<p class="kj3-person-role">' + esc(L(p.role || '')) + '</p>' +
        '<p class="kj3-person-story">' + esc(L(p.story || '')) + '</p>' +
        '<p class="kj3-person-src">' + esc(T('人物卡 · 史实有据（详见来源页）', 'People card · documented (see Sources)')) + '</p>' +
      '</div>' +
      '</article>';
  }

  var ENDING_SEALS = {
    'zhuangyuan': ['状', '元'], 'yijia': ['一', '甲'], 'jinshi': ['及', '第'], 'juren-silence': ['举', '人'],
    'huishi-fail': ['举', '人'], 'xiangshi-fail': ['榜', '外'], 'tongshi-fail': ['止', '步'], 'kekao-fail': ['止', '步'],
    'collapse-body': ['病', '倒'], 'collapse-mind': ['心', '竭'], 'paper-unfinished': ['未', '竟'], 'kechang-an': ['除', '名']
  };
  function endingSealChars(id, merged) {
    if (ENDING_SEALS[id]) return ENDING_SEALS[id];
    var raw = (merged && (merged.seal || (merged.visual && merged.visual.seal))) || '';
    raw = String(raw || '终');
    return raw.length <= 2 ? raw.split('') : [raw.charAt(0), raw.charAt(1)];
  }
  function endingEn(merged, ed) {
    // EN mode: the h1 already carries the English ending title; never echo the ZH original under lang="en".
    if (lang === 'en') return '';
    return (merged.name && merged.name.en) || (merged.nameI18n && merged.nameI18n.en) || (ed && ed.name && ed.name.en) || '';
  }
  function endingFrameAsset(id) {
    if (EARLY_ENDINGS.indexOf(id) >= 0) return 'assets/art/v3/endings/early.svg';
    return 'assets/art/v3/endings/' + id + '.svg';
  }
  var EARLY_ENDINGS = ['tongshi-fail', 'kekao-fail', 'collapse-body', 'collapse-mind', 'paper-unfinished'];
  var COLD_ENDINGS = ['xiangshi-fail', 'huishi-fail', 'paper-unfinished', 'collapse-body', 'collapse-mind', 'tongshi-fail', 'kekao-fail', 'kechang-an'];

  function endingScreen(ctx) {
    var v = ctx.view || {};
    var e = v.ending || {};
    var id = e.id || (v.endingId || 'xiangshi-fail');
    var md = endingMeta(id);
    var ed = endingData(id);
    var merged = {};
    Object.keys(ed).forEach(function (k) { merged[k] = ed[k]; });
    Object.keys(e).forEach(function (k) { if (e[k] !== undefined && e[k] !== null) merged[k] = e[k]; });
    merged.id = id;
    var name = L(merged.name) || md.name;
    var en = endingEn(merged, ed);
    var tagline = L(merged.tagline || merged.emotion || '');
    var body = L(merged.body || '');
    var histText = L(merged.historyCard || (merged.history && (merged.history.text || merged.history.note)) || '');
    if (merged.historyCardExtra) histText += (histText ? ' ' : '') + L(merged.historyCardExtra);
    var histLabel = histLabelText((merged.history && merged.history.label) || merged.label || '') || T('史料卡', 'Source card');
    var note = L(merged.note || '');
    // Red line: 0.94% / regional reference rates appear ONLY on the three post-provincial endings
    // (xiangshi-fail / juren-silence / huishi-fail) and the prologue reference card — never on
    // jinshi / yijia / zhuangyuan (those show 会试/殿试口径, non-probability), never on the list screen.
    var profileId = (v.profile && v.profile.id) || 'qing-daoguang-zhejiang';
    var isMingProfile = profileId === 'ming-wanli';
    var listRef = ['xiangshi-fail', 'juren-silence', 'huishi-fail'].indexOf(id) >= 0;
    var refRaw = merged.ref094 != null ? merged.ref094 : (listRef ? true : false);
    var ref094On = listRef && !!refRaw;
    var refs = merged.refRates || {};
    var refForProfile = refs && refs[profileId] ? refs[profileId] : null;
    var refText = '';
    if (ref094On) {
      if (typeof refRaw === 'string') refText = refRaw;
      else if (refForProfile) refText = L(refForProfile.text || refForProfile.note || refForProfile);
      if (!refText) {
        if (profileId === 'qing-daoguang-zhejiang') refText = T('约 0.94%——道光年间浙江乡试解额 94 名，伍跃按约一万名考生估算；这是估算，不是实录应试人数，不是全国平均，也不是你的个人概率。', 'About 0.94% — an estimate for Zhejiang under Daoguang: 94 places on an assumed 10,000 candidates (Wu Yue 2016). It is not a count of actual candidates, a national average, or your personal odds.');
        else if (profileId === 'qing-qianlong-shandong') refText = T('约 1.4%——乾隆二十四年（1759）山东乡试：4,800 人应考，取 69 人；单省单年个案。', 'About 1.4% — Shandong, 1759: 4,800 candidates, 69 passes; one province, one year.');
        else if (profileId === 'qing-qianlong-jiangnan') refText = T('约 0.7%——乾隆三年（1738）江南乡试：17,000 人应考，取 126 人；苏皖合闱，单考区单年个案。', 'About 0.7% — Jiangnan, 1738: 17,000 candidates, 126 passes; the Jiangsu–Anhui joint region, one year.');
        else refText = T('约 3.1%–3.95%——明代乡试实际平均：3.95%（成化至嘉靖三十七年）、3.1%（隆庆至明末）；时段平均，非单科、非个人概率。', 'c. 3.1%–3.95% — actual Ming provincial averages: 3.95% (Chenghua–1558) and 3.1% (Longqing–end of Ming); period averages, not one sitting, not personal odds.');
      }
    }
    // 会试/殿试口径 note (non-probability) for jinshi / yijia / zhuangyuan / huishi-fail + profileNotes from data
    var scopeNote = '';
    if (merged.profileNotes && merged.profileNotes[profileId]) scopeNote = L(merged.profileNotes[profileId]);
    else if (id === 'jinshi' || id === 'yijia' || id === 'zhuangyuan') scopeNote = isMingProfile
      ? T('会试/殿试口径：明会试约 8.6% 为时段平均参照（洪武至万历中，非单科、非个人概率）；殿试不黜落、只排名；本作不设一甲率或状元率，名次由游戏化判定。', 'Metropolitan/palace scope: the Ming metropolitan figure of c. 8.6% is a period average (Hongwu–mid-Wanli; not one sitting, not personal odds); the palace examination ranked without eliminating; no first-class or zhuangyuan rate is set here—ranks are game judgments.')
      : T('会试/殿试口径：清代会试无可靠录取统计（史料沉默），赴京与殿试为制度剧本与游戏化判定；殿试不黜落、只排名；本作不设一甲率或状元率。', 'Metropolitan/palace scope: no reliable Qing metropolitan statistic survives (the record is silent); the capital and palace stretch is an institutional script with game checks; the palace ranked without eliminating; no first-class or zhuangyuan rate is set here.');
    else if (id === 'huishi-fail') scopeNote = isMingProfile
      ? T('会试口径：明会试约 8.6% 为时段平均参照（非单科、非个人概率）；本作会试线由游戏化判定；落第仍是举人。', 'Metropolitan scope: the Ming figure of c. 8.6% is a period average (not one sitting, not personal odds); the pass line here is a game judgment; failing still leaves you a juren.')
      : T('会试口径：清代会试无可靠录取统计（史料沉默），赴京段为制度剧本与游戏化判定；落第仍是举人。', 'Metropolitan scope: no reliable Qing metropolitan statistic survives (the record is silent); the capital stretch is an institutional script with game checks; failing still leaves you a juren.');
    var score = v.score != null ? v.score : ((v.P != null && v.breakdown) ? v.P + (v.breakdown.endingBonus || 0) : 0);
    var P = v.P != null ? v.P : (score - (v.breakdown && v.breakdown.endingBonus != null ? v.breakdown.endingBonus : md.bonus));
    var br = v.breakdown || { paper: 0, quality: 0, presence: 0, resilience: 0, endingBonus: md.bonus };
    var range = endingRange(id, profileId);
    var lines = linesFor(profileId);
    var stats = v.stats || {};
    var people = peopleForEnding(merged);
    var sub = ctx.ui && ctx.ui.submitState;
    var submitted = ctx.ui && ctx.ui.submitted;
    var isNew = ctx.ui && ctx.ui.endingNew;
    var linesText = [];
    if (id === 'xiangshi-fail' || id === 'juren-silence' || id === 'huishi-fail') {
      linesText.push(TV('中举线 {n}', 'juren line {n}', { n: num(lines.juren) }));
      if (id !== 'xiangshi-fail') linesText.push(TV('会试线 {n}', 'metropolitan line {n}', { n: num(lines.huishi) }));
    }
    if (id === 'jinshi' || id === 'yijia' || id === 'zhuangyuan') {
      linesText.push(TV('会试线 {n}', 'metropolitan line {n}', { n: num(lines.huishi) }));
      linesText.push(TV('一甲线 {n}', 'first-class line {n}', { n: num(lines.yijia) }));
      linesText.push(TV('状元线 {n}', 'zhuangyuan line {n}', { n: num(lines.zhuangyuan) }));
    }
    var tagPill = '';
    if (ref094On) tagPill = '<span class="kj3-tag kj3-tag--game">' + esc((profileId === 'qing-daoguang-zhejiang' && id === 'xiangshi-fail') ? T('0.94% 仅作历史参照（估算）', '0.94% is context only (estimate)') : T('历史参照仅作背景（估算/个案，非个人概率）', 'Reference only (estimate/case, not personal odds)')) + '</span>';
    else if (id === 'jinshi' || id === 'yijia' || id === 'zhuangyuan') tagPill = '<span class="kj3-tag kj3-tag--game">' + esc(T('会试/殿试口径（非概率）', 'Metropolitan/palace scope (not odds)')) + '</span>';
    var earlyPill = merged.early ? '<span class="kj3-tag">' + esc(T('早退', 'Early exit')) + '</span>' : '';
    var menluPill = merged.menlu ? '<span class="kj3-tag kj3-tag--danger">' + esc(T('门路标记', 'Back-road mark')) + '</span>' : '';
    var variantPill = merged.variantName ? '<span class="kj3-tag">' + esc(L(merged.variantName)) + '</span>' : '';
    var histSources = (merged.history && Array.isArray(merged.history.sources)) ? merged.history.sources : (Array.isArray(merged.sources) ? merged.sources : []);
    var peopleHTML = people.length ? '<section class="kj3-ending-people" aria-label="' + esc(T('人物', 'People')) + '"><h2 class="kj3-ending-sec-h">' + esc(T('人物 · 榜外与金榜', 'People · beyond and on the list')) + '</h2>' + people.map(function (x) { return peopleCardHTML(x.p); }).join('') + '</section>' : '';
    var nickVal = (ctx.ui && ctx.ui.nick) || '';
    var anonVal = ctx.ui && ctx.ui.anon;
    var assistMark = (ctx.settings && (ctx.settings.assist || ctx.settings.auto)) ? '<span class="kj3-tag kj3-tag--game">' + esc(T('稳写辅助', 'Assisted')) + '</span>' : '';
    var submitHTML = '<section class="kj3-panel kj3-submitpanel">' +
      '<header class="kj3-submitpanel-head"><h2>' + esc(T('提交到金榜', 'Submit to the Golden List')) + '</h2>' + assistMark + '</header>' +
      (submitted
        ? '<div class="kj3-submitdone"><p class="kj3-submitdone-title">' + ICON.check + ' ' + esc(sub && sub.local ? T('已记入本机榜', 'Saved to the local list') : T('已记入金榜', 'Recorded on the list')) + '</p>' + (sub && sub.rank ? '<p class="kj3-submitdone-rank">' + esc(sub.local ? TV('本机第 {r} 名', 'Local #{r}', { r: sub.rank }) : TV('总榜第 {r} 名', 'Rank #{r} overall', { r: sub.rank })) + (sub.total ? ' · ' + esc(TV('共 {t} 条', '{t} entries', { t: sub.total })) : '') + (sub.profileRank ? ' · ' + esc(TV('本剧本第 {r} 名', 'Script rank #{r}', { r: sub.profileRank })) : '') + '</p>' : '') + (sub && sub.msg ? '<p class="kj3-fine">' + esc(sub.msg) + '</p>' : '') + '<button type="button" class="kj3-btn kj3-btn--gold kj3-btn--sm" data-act="open-leaderboard">' + esc(T('查看金榜', 'View the list')) + ICON.arrow + '</button></div>'
        : '<form class="kj3-submitform" data-form="submit" autocomplete="off">' +
            '<label class="kj3-field"><span>' + esc(T('署名（留空为匿名）', 'Name (leave blank for anonymous)')) + '</span><input id="kj3-nick" class="kj3-input" type="text" maxlength="16" name="nick" data-model="nick" value="' + esc(nickVal) + '" placeholder="' + esc(T('最多 16 字', 'up to 16 chars')) + '" autocomplete="off" spellcheck="false"></label>' +
            '<label class="kj3-check"><input type="checkbox" name="anon" data-model="anon"' + (anonVal ? ' checked' : '') + '><span>' + esc(T('匿名提交（显示为“匿名考生”）', 'Submit anonymously (“Anonymous Candidate”)')) + '</span></label>' +
            '<div class="kj3-submitform-actions">' +
              '<button type="submit" class="kj3-btn kj3-btn--primary" data-act="submit-score"' + (ctx.ui && ctx.ui.busy ? ' disabled' : '') + '>' + esc(T('提交到金榜', 'Submit to the list')) + '</button>' +
              '<button type="button" class="kj3-btn kj3-btn--ghost" data-act="local-score">' + esc(T('只记入本机榜', 'Save locally only')) + '</button>' +
            '</div>' +
            '<p class="kj3-fine">' + esc(T('只上传：署名/匿名、分数、结局、剧本、家世、语言、分数拆解、runId、seed、时长；不上传过程记录。失败时自动改记本机榜。', 'Uploads only: name/anonymous, score, ending, script, household, language, breakdown, runId, seed, duration; no process log. On failure it falls back to the local list.')) + (ctx.settings && (ctx.settings.assist || ctx.settings.auto) ? ' ' + esc(T('辅助标记：线上接口不接收该字段，故仅本机榜与分享卡标注。', 'Assist flag: the online endpoint does not accept it, so it is marked only on the local list and share card.')) : '') + '</p>' +
            (sub && sub.status === 'error' ? '<p class="kj3-formerr" role="alert">' + esc(T('提交失败：', 'Submission failed: ') + (sub.msg || '')) + '</p>' : '') +
          '</form>') +
      '</section>';
    var footNote = T('本作是历史情境游戏，不是历史模拟或预测：数值、事件、判定、榜名与结局均为游戏约定，不是历史统计。历史参照率仅为背景，不参与任何判定。来源、局限与待核项见来源页。', 'This is a historical situation game, not a simulation or forecast: numbers, events, judgments, names and endings are game conventions, not statistics. Historical reference rates are context only and enter no calculation. Sources, limits and unverified items are on the Sources page.');
    var sealChars = endingSealChars(id, merged);
    var sceneArr = [endingFrameAsset(id), 'assets/art/v3/key/' + (COLD_ENDINGS.indexOf(id) >= 0 ? 'key-ending-stage-cold.svg' : 'key-ending-stage.svg'), 'assets/art/v3/scenes/ending-ink.svg', 'assets/art/cell/' + endingCell(id) + '.svg'];
    var sceneStyle = '--scene:' + sceneArr.map(function (u) { return 'url(&quot;' + esc(asset(u)) + '&quot;)'; }).join(',');
    return '<div class="kj3-screen kj3-screen--ending" data-ending="' + esc(id) + '">' +
      bgHTML(ctx) + topbar(ctx) +
      '<main id="kj3-main" class="kj3-ending" tabindex="-1">' +
        '<div class="kj3-ending-grid">' +
          '<div class="kj3-ending-col kj3-ending-col--l">' +
          '<section class="kj3-ending-hero">' +
            '<p class="kj3-ending-kicker"><span class="kj3-kicker-line" aria-hidden="true"></span>' + esc(T('结局 · ENDING', 'ENDING')) + ' <span class="kj3-num">' + esc(String(md.nn).padStart(2, '0')) + ' / 11</span> ' + (isNew ? '<span class="kj3-tag kj3-tag--featured">' + esc(T('新结局', 'New ending')) + '</span>' : '') + earlyPill + menluPill + variantPill + tagPill + '</p>' +
            '<div class="kj3-ending-titlerow">' +
              '<span class="kj3-ending-seal" aria-hidden="true">' + sealChars.map(function (ch) { return '<span>' + esc(ch) + '</span>'; }).join('') + '</span>' +
              '<h1 class="kj3-ending-h1">' + esc(name) + '</h1>' +
            '</div>' +
            (en ? '<p class="kj3-ending-en" lang="en">' + esc(en) + '</p>' : '') +
            (tagline ? '<p class="kj3-ending-tag">' + esc(tagline) + '</p>' : '') +
            (body ? '<p class="kj3-ending-body">' + esc(body) + '</p>' : '') +
          '</section>' +
          '<section class="kj3-ending-extra">' +
            '<div class="kj3-history-card">' +
              '<p class="kj3-history-kicker">' + esc(histLabel) + ' · ' + esc(T('史料卡', 'SOURCE CARD')) + '</p>' +
              (histText ? '<p class="kj3-history-text">' + esc(histText) + '</p>' : '') +
              (ref094On && refText ? '<div class="kj3-history-ref"><p class="kj3-history-refk">' + esc(T('历史参照 · 口径', 'Historical reference · scope')) + '</p><p>' + esc(refText) + '</p>' + (refForProfile && refForProfile.note ? '<p class="kj3-history-refn">' + esc(L(refForProfile.note)) + '</p>' : '') + '</div>' : '') +
              (histSources.length ? '<p class="kj3-history-src">' + esc(T('来源编号：', 'Source refs: ')) + histSources.map(function (sr) { return '<span class="kj3-srcref">' + esc(typeof sr === 'string' ? sr : L(sr.label || sr)) + '</span>'; }).join(' ') + ' <a href="' + esc((ctx.links && ctx.links.sources) || '../zh/sources/') + '" class="kj3-link">' + esc(T('来源与方法 →', 'Sources & method →')) + '</a></p>' : '') +
            '</div>' +
            (scopeNote ? '<div class="kj3-scopecard"><p class="kj3-scopecard-k">' + esc(T('口径说明', 'Scope note')) + '</p><p>' + esc(scopeNote) + '</p></div>' : '') +
            (note ? '<p class="kj3-ending-note">' + esc(note) + '</p>' : '') +
            peopleHTML +
            '<div class="kj3-ending-actions">' +
              '<button type="button" class="kj3-btn kj3-btn--primary" data-act="ending-share">' + ICON.share + ' ' + esc(T('生成分享卡', 'Share card')) + '</button>' +
              '<button type="button" class="kj3-btn kj3-btn--ghost" data-act="ending-replay">' + ICON.scroll + ' ' + esc(T('查落卷 · 为什么是这个分', 'Open the papers · why this score')) + '</button>' +
              '<button type="button" class="kj3-btn kj3-btn--ghost" data-act="open-leaderboard">' + ICON.trophy + ' ' + esc(T('金榜 · 玩家榜', 'The Golden List')) + '</button>' +
              '<button type="button" class="kj3-btn kj3-btn--ghost" data-act="open-codex">' + ICON.book + ' ' + esc(T('图鉴', 'Codex')) + '</button>' +
            '</div>' +
          '</section>' +
          '</div>' +
          '<aside class="kj3-ending-col kj3-ending-col--r">' +
            '<figure class="kj3-ending-scene" style="' + sceneStyle + '"><figcaption><span>' + esc(TV('第 {nn} / 11 种结局', 'Ending {nn} of 11', { nn: md.nn })) + '</span><span>' + esc(T('游戏化场景示意', 'Illustrative scene')) + '</span></figcaption></figure>' +
            '<section class="kj3-scorecard" aria-label="' + esc(T('分数拆解', 'Score breakdown')) + '">' +
              '<div class="kj3-scorecard-top"><p class="kj3-kicker">' + esc(T('科举分', 'KEJU SCORE')) + '</p><span class="kj3-scorecard-mode">' + esc(merged.early ? T('早退结算', 'Early settlement') : T('结局达成', 'Ending reached')) + '</span></div>' +
              '<div class="kj3-scorebig"><b class="kj3-num">' + esc(num(score)) + '</b><span>/ 1000</span></div>' +
              '<p class="kj3-scoreline"><b class="kj3-num">P ' + esc(num(P)) + '</b> · ' + esc(linesText.length ? linesText.join(' · ') : T('表现分 P', 'performance P')) + (range ? ' · ' + esc(TV('本结局对应表现分区间 {a}–{b}', 'this ending corresponds to P {a}–{b}', { a: range.min, b: range.max })) : '') + '</p>' +
              breakdownRows(br) +
              (stats && (stats.strokes != null || stats.windowRws) ? '<div class="kj3-scoremeta">' +
                (stats.strokes != null ? '<span>' + esc(TV('落笔 {n}', '{n} strokes', { n: stats.strokes })) + '</span>' : '') +
                (stats.destroyed != null ? '<span>' + esc(TV('毁卷 {n}', '{n} ruined', { n: stats.destroyed })) + '</span>' : '') +
                (stats.greats != null ? '<span>' + esc(TV('神来 {n}', '{n} inspired', { n: stats.greats })) + '</span>' : '') +
                (stats.shortfalls != null ? '<span>' + esc(TV('欠额 {n}', '{n} shortfalls', { n: stats.shortfalls })) + '</span>' : '') +
                (stats.windowRws && stats.windowRws.length ? (function () {
                  var cnt = {}, order = [];
                  stats.windowRws.forEach(function (x) { var m = mult(x); if (cnt[m] == null) { cnt[m] = 0; order.push(m); } cnt[m]++; });
                  return '<span>' + esc(T('文思窗口 ', 'Surge windows ')) + stats.windowRws.length + ' · ' + esc(T('整卷倍率 ', 'R_ws ')) + esc(order.map(function (m) { return m + (cnt[m] > 1 ? ' ×' + cnt[m] : ''); }).join(' / ')) + '</span>';
                })() : '') +
              '</div>' : '') +
              '<p class="kj3-scorewhy">' + esc(T('为什么是这个分：点「查落卷」看逐场、逐笔与触发拆解。', 'Why this score: open “the papers” for session-by-session, stroke-by-stroke and trigger breakdowns.')) + '</p>' +
            '</section>' +
            submitHTML +
            '<div class="kj3-ending-again">' +
              '<button type="button" class="kj3-btn kj3-btn--primary" data-act="ending-retry">' + esc(T('重玩 · 同剧本同家世', 'Replay · same script & household')) + '</button>' +
              '<button type="button" class="kj3-btn kj3-btn--ghost" data-act="ending-new-profile">' + esc(T('换一个剧本', 'Try another script')) + '</button>' +
              '<button type="button" class="kj3-btn kj3-btn--quiet" data-act="go-title">' + esc(T('回到标题', 'Back to title')) + '</button>' +
            '</div>' +
            '<p class="kj3-ending-credit">' + esc(T('分享卡不泄露过程；seed 可复现同一起点，但抽签与反应仍看你这一局。', 'The share card reveals no process; the seed replays the starting point, not your choices.')) + '</p>' +
          '</aside>' +
        '</div>' +
        '<footer class="kj3-ending-foot"><p>' + esc(footNote) + '</p><p class="kj3-credit">CURATED BY EVAN · AI ' + esc(T('协作制作', 'collaborative production')) + '</p></footer>' +
      '</main>' +
      '</div>';
  }

  function endingCell(id) {
    var map = {
      'zhuangyuan': 'cell-collect', 'yijia': 'cell-collect', 'jinshi': 'cell-collect',
      'juren-silence': 'cell-dusk', 'huishi-fail': 'cell-rain', 'xiangshi-fail': 'cell-rain',
      'paper-unfinished': 'cell-rain', 'tongshi-fail': 'cell-dusk', 'kekao-fail': 'cell-dusk',
      'collapse-body': 'cell-sick', 'collapse-mind': 'cell-night-low'
    };
    return map[id] || 'cell-night';
  }

  /* ======================================================================
   * 15. Modals
   * ==================================================================== */
  function modalShell(ctx, inner, opts) {
    opts = opts || {};
    var titleId = 'kj3-modal-title';
    var size = opts.size || 'md';
    return '<div class="kj3-modal-backdrop" data-act="modal-backdrop">' +
      '<div class="kj3-modal kj3-modal--' + esc(size) + (opts.cls ? ' ' + opts.cls : '') + '" role="dialog" aria-modal="true" aria-labelledby="' + titleId + '" tabindex="-1">' +
        '<header class="kj3-modal-head">' +
          '<div><p class="kj3-modal-kicker">' + esc(opts.kicker || '') + '</p><h2 id="' + titleId + '" class="kj3-modal-title">' + esc(opts.title || '') + '</h2></div>' +
          '<button type="button" class="kj3-modal-close" data-act="close-modal" aria-label="' + esc(T('关闭', 'Close')) + '">' + ICON.close + '</button>' +
        '</header>' +
        '<div class="kj3-modal-body">' + inner + '</div>' +
      '</div>' +
      '</div>';
  }

  function confirmModal(ctx) {
    var c = ctx.ui && ctx.ui.confirm;
    if (!c) return '';
    var inner = '<div class="kj3-confirm">' +
      (c.preview ? '<div class="kj3-confirm-preview">' + c.preview + '</div>' : '') +
      (c.lines && c.lines.length ? '<ul class="kj3-confirm-lines">' + c.lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>' : '') +
      '<div class="kj3-confirm-actions">' +
        '<button type="button" class="kj3-btn ' + (c.danger ? 'kj3-btn--danger' : 'kj3-btn--primary') + ' kj3-btn--xl" data-act="confirm-yes">' + esc(c.yes || T('确认', 'Confirm')) + '</button>' +
        '<button type="button" class="kj3-btn kj3-btn--ghost kj3-btn--xl" data-act="confirm-no">' + esc(c.no || T('取消', 'Cancel')) + '</button>' +
      '</div>' +
      (c.foot ? '<p class="kj3-fine">' + esc(c.foot) + '</p>' : '') +
      '</div>';
    return modalShell(ctx, inner, { title: c.title || T('确认', 'Confirm'), kicker: c.kicker || T('请确认', 'Please confirm'), size: 'sm', cls: 'kj3-modal--confirm' });
  }

  function settingsModal(ctx) {
    var s = ctx.settings || {};
    var inner = '<div class="kj3-settings">' +
      '<section class="kj3-setsec"><h3>' + esc(T('语言', 'Language')) + '</h3><div class="kj3-seg" role="group" aria-label="' + esc(T('语言', 'Language')) + '">' +
        '<button type="button" class="kj3-segbtn' + (s.lang !== 'en' ? ' is-on' : '') + '" data-act="set-lang" data-lang="zh" aria-pressed="' + (s.lang !== 'en' ? 'true' : 'false') + '">中文</button>' +
        '<button type="button" class="kj3-segbtn' + (s.lang === 'en' ? ' is-on' : '') + '" data-act="set-lang" data-lang="en" aria-pressed="' + (s.lang === 'en' ? 'true' : 'false') + '" lang="en">English</button>' +
      '</div></section>' +
      '<section class="kj3-setsec"><h3>' + esc(T('声音', 'Sound')) + '</h3>' +
        '<label class="kj3-switch"><input type="checkbox" data-setting="sound"' + (s.sound !== false && !s.muted ? ' checked' : '') + '><span>' + esc(T('开启音效与音乐', 'Sound & music')) + '</span></label>' +
        '<label class="kj3-range"><span>' + esc(T('音量', 'Volume')) + '</span><input type="range" min="0" max="100" step="5" value="' + Math.round((s.volume != null ? s.volume : 0.7) * 100) + '" data-setting-range="volume" aria-label="' + esc(T('音量', 'Volume')) + '"><output>' + Math.round((s.volume != null ? s.volume : 0.7) * 100) + '%</output></label>' +
        '<p class="kj3-fine">' + esc(T('默认静音直到你第一次交互；无音频也能完整游玩。', 'Silent until your first interaction; the game is fully playable without audio.')) + '</p>' +
      '</section>' +
      '<section class="kj3-setsec"><h3>' + esc(T('辅助与反应条', 'Assist & reaction bar')) + '</h3>' +
        '<label class="kj3-switch"><input type="checkbox" data-setting="assist"' + (s.assist ? ' checked' : '') + '><span>' + esc(T('稳写辅助：反应条固定“得中”（文思倍率 ×1.375；殿试「搏」固定 d=5，「稳」仍 d=3）', 'Steady assist: bar always “Good” (R_ws 1.375; palace gamble is fixed at d=5; steady stays d=3)')) + '</span></label>' +
        '<label class="kj3-switch"><input type="checkbox" data-setting="auto"' + (s.auto ? ' checked' : '') + '><span>' + esc(T('自动落笔：不弹反应条，自动按“得中”结算', 'Auto stroke: skip the bar, settle as “Good”')) + '</span></label>' +
        '<label class="kj3-switch"><input type="checkbox" data-setting="wideWindow"' + (s.wideWindow ? ' checked' : '') + '><span>' + esc(T('放大判定区（半宽 ×1.35）', 'Wider hit zones (×1.35)')) + '</span></label>' +
        '<label class="kj3-switch"><input type="checkbox" data-setting="slowPointer"' + (s.slowPointer ? ' checked' : '') + '><span>' + esc(T('减速指针（单程 ×1.20）', 'Slower pointer (×1.20)')) + '</span></label>' +
        '<p class="kj3-fine">' + esc(T('辅助不扣分，但不占优；本机榜与分享卡会标注“稳写辅助”。线上金榜接口不接收辅助字段，故线上不显示该标记。', 'Assist costs no points but gives no edge; the local list and share card mark “Assisted”. The online leaderboard endpoint does not accept the flag, so it is not shown online.')) + '</p>' +
        '<div class="kj3-settings-row"><button type="button" class="kj3-btn kj3-btn--ghost kj3-btn--sm" data-act="practice-reaction">' + esc(T('练习反应条（不计成绩）', 'Practice the reaction bar')) + '</button>' +
        '<label class="kj3-range kj3-range--calib"><span>' + esc(T('校准时差', 'Calibration')) + '</span><input type="range" min="-100" max="100" step="5" value="' + Math.round(Number(s.calibrationMs) || 0) + '" data-setting-range="calibrationMs" aria-label="' + esc(T('校准时差（毫秒）', 'Calibration (ms)')) + '"><output>' + (((Number(s.calibrationMs) || 0) > 0 ? '+' : '') + Math.round(Number(s.calibrationMs) || 0) + ' ms') + '</output></label></div>' +
        '<p class="kj3-fine">' + esc(T('正补偿 = 你常按晚（判定时减去该校准值）。建议在练习条里找感觉再调。', 'Positive = you tend to press late (subtracted at judgement). Try the practice bar first.')) + '</p>' +
      '</section>' +
      '<section class="kj3-setsec"><h3>' + esc(T('动效与提示', 'Motion & hints')) + '</h3>' +
        '<div class="kj3-seg" role="group" aria-label="' + esc(T('减弱动效', 'Reduced motion')) + '">' +
          '<button type="button" class="kj3-segbtn' + ((s.reducedMotion || 'auto') === 'auto' ? ' is-on' : '') + '" data-act="set-reduced" data-value="auto" aria-pressed="' + ((s.reducedMotion || 'auto') === 'auto' ? 'true' : 'false') + '">' + esc(T('跟随系统', 'System')) + '</button>' +
          '<button type="button" class="kj3-segbtn' + (s.reducedMotion === 'on' ? ' is-on' : '') + '" data-act="set-reduced" data-value="on" aria-pressed="' + (s.reducedMotion === 'on' ? 'true' : 'false') + '">' + esc(T('开', 'On')) + '</button>' +
          '<button type="button" class="kj3-segbtn' + (s.reducedMotion === 'off' ? ' is-on' : '') + '" data-act="set-reduced" data-value="off" aria-pressed="' + (s.reducedMotion === 'off' ? 'true' : 'false') + '">' + esc(T('关', 'Off')) + '</button>' +
        '</div>' +
        '<label class="kj3-switch"><input type="checkbox" data-setting="showNow"' + (s.showNow !== false ? ' checked' : '') + '><span>' + esc(T('显示「现在做什么」提示（五问 HUD 第 3 问）', 'Show the “What now” prompt (HUD question 3)')) + '</span></label>' +
        '<label class="kj3-switch"><input type="checkbox" data-setting="colorblind"' + (s.colorblind ? ' checked' : '') + '><span>' + esc(T('色盲友好：签/反应档位加形状与文字（默认已带文字）', 'Colour-blind cues: shapes + text for slips/bands (text is already default)')) + '</span></label>' +
      '</section>' +
      '<section class="kj3-setsec"><h3>' + esc(T('教学与数据', 'Tutorial & data')) + '</h3>' +
        '<div class="kj3-settings-row">' +
          '<button type="button" class="kj3-btn kj3-btn--ghost kj3-btn--sm" data-act="open-tutorial">' + esc(T('重看 90 秒教程', 'Replay the 90-second tutorial')) + '</button>' +
          '<button type="button" class="kj3-btn kj3-btn--ghost kj3-btn--sm" data-act="open-codex">' + esc(T('打开图鉴', 'Open codex')) + '</button>' +
          '<button type="button" class="kj3-btn kj3-btn--ghost kj3-btn--sm" data-act="open-leaderboard">' + esc(T('查看金榜', 'View leaderboard')) + '</button>' +
        '</div>' +
        '<div class="kj3-settings-row kj3-settings-row--danger">' +
          '<button type="button" class="kj3-btn kj3-btn--danger kj3-btn--sm" data-act="clear-save"' + (ctx.saved ? '' : ' disabled') + '>' + esc(T('放弃本局存档', 'Discard saved run')) + '</button>' +
          '<button type="button" class="kj3-btn kj3-btn--danger kj3-btn--sm" data-act="clear-codex">' + esc(T('清空图鉴与本机榜', 'Clear codex & local list')) + '</button>' +
        '</div>' +
        '<p class="kj3-fine">' + esc(T('旧版 V2 的存档与记录不会被本作修改；本作只读旧本机榜作为 V2 归档。', 'V2 saves and records are never modified; this game only reads the old local list as the V2 archive.')) + '</p>' +
      '</section>' +
      '</div>';
    return modalShell(ctx, inner, { title: T('设置', 'Settings'), kicker: T('声音 · 辅助 · 动效 · 数据', 'Sound · assist · motion · data'), size: 'md', cls: 'kj3-modal--settings' });
  }

  function helpModal(ctx) {
    var kb = [
      ['Space / Enter', T('落笔（主屏）；继续/确认（弹窗、事件、结局）', 'Stroke (paper); continue/confirm (dialogs, events, ending)')],
      ['1 / 2', T('开卷选工笔 / 行笔；事件选项 1–3；结局后快捷', 'Choose Steady / Bold at open; event options 1–3')],
      ['T', T('添烛：灯温 +30，银两 −1，体力 −2', 'Reheat: lamp +30, silver −1, body −2')],
      ['S', T('收笔（定稿，需二次确认）', 'Finish paper (with confirmation)')],
      ['F', T('焚稿换宝（交卷台/场间）', 'Burn for treasure (submit desk/interlude)')],
      ['L', T('打开本局日志', 'Open run log')],
      ['?', T('打开规则与口径', 'Open rules & sources')],
      ['Esc', T('关闭弹层 / 暂停', 'Close modal / pause')],
      ['Tab', T('在可操作项间移动焦点', 'Move focus between controls')]
    ];
    var rules = [
      { zh: '一局怎么玩', en: 'The run', open: true, body:
        '<p><b>结构：</b>入场：明先过科考资格卷（1 卷 3 笔，卷阶 ≥1 过）；清三剧本无资格卷、前情直接入场 → 乡试 3 场 × 3 天 × 1 卷 = 9 卷 → 每场留 1 张压卷，其余 2 卷凑场额 → 中举后桂榜 → 止步或赴京会试 → 殿试稳/搏 → 结局。首局第一张卷（明：科考资格卷；清：乡试第 1 卷）首笔保底佳笔（教学）；首局第一次文思窗口为 1 笔试笔。</p>' +
        '<p><b>每卷：</b>开卷时二选一锁定笔法（工笔·稳 / 行笔·险）→ 落笔抽 1 张朱批签（常规 8 笔）→ 文思满 10 点则下一笔进入文思泉涌（3 助笔；每笔先按反应条、再抽签；无破卷）→ 随时可收笔（抽 1–2 枚卷评，20% 出 2 枚）。</p>' +
        '<p><b>场额：</b>1,800 / 2,400 / 3,000（游戏化场规，主考可 ±10–15%）。交卷 2 卷合计 ≥ 场额即达标：银两 +8/+10/+12，超额 +3，并进入场间（三选一 + 文房摊）。欠额 1 次：本场无银两、无三选一；第 2 次欠额或第 3 场未达 → 榜外（xiangshi-fail）。</p>' +
        '<p><b>压卷：</b>每场必留 1 张不计场额；会试加成 c 由 3 张压卷的均值决定（另加压卷印 +3）；殿试 d 只由稳/搏（与辅助）决定，压卷仅作呈卷展示。可焚稿换宝（每场 1 次，牺牲压卷换 +5 银两或随机一件普通/精良文房；心神 −2）。</p>' },
      { zh: '朱批签与概率', en: 'Vermilion slips & odds', body:
        '<p>常规签袋 30 签：破卷 2 / 败笔 4 / 平笔 7 / 佳笔 12 / 神来之笔 5。工笔 1/3/10/11/5；行笔 2/5/3/13/7。卷阶每 +4：破卷 +1、佳笔 −1（上限 +30）。所有修正按“签数增减”，面板永远显示精确到 0.1% 的当前概率。</p>' +
        '<p><b>签的效果：</b>破卷=本卷毁（护卷可改判）；败笔=卷阶 −1、卷值 ×(2/3)；平笔=文思 +1（卷值固定小幅）；佳笔=卷阶 +1、卷值 ×1.5、文思 +1；神来之笔=卷阶 +2、卷值 ×2.5、文思 +2。</p>' +
        '<p><b>卷阶：</b>L = 佳笔 + 2×神来 − 败笔（0–30）。<b>卷值：</b>V = 160 × 1.5^佳 × 2.5^神 × (2/3)^败 × 文房乘区(≤×1.6) × 文思倍率 R_ws + 固定加值 + 卷评；软上限 4,000、硬上限 6,000。</p>' +
        '<p><b>卷式：</b>连珠 / 回锋 / 点睛 / 醇厚 / 险中 / 完璧 / 三元。只看签序列与笔法，不考语文。</p>' },
      { zh: '文思泉涌与反应条', en: 'Surge & the reaction bar', body:
        '<p><b>充能：</b>佳笔 +1、神来 +2、平笔 +1、败笔 0；跨卷保留；满 10 → 下一笔进入 3 助笔窗口（每卷最多 1 次；不占 8 笔额度；窗口签袋 破 0 / 败 4 / 平 8 / 佳 12 / 神 6）。</p>' +
        '<p><b>反应条：</b>指针单程扫过，按 空格/Enter/点击/触屏停在朱心；首按锁定，不按/超时 = 失手。越近中心倍率越高：神来 ×2.5（±1.2%）/ 妙笔 ×2.0（±2.8%）/ 得中 ×1.5（±5.0%）/ 偏锋 ×1.0（±12.5%）/ 失手 ×0.6。神来可把该笔签升一档（每窗限 1 次）。</p>' +
        '<p><b>整卷文思倍率 R_ws：</b>clamp(1 + 0.25×Σ(r−1), 0.6, 1.75)，整卷只乘一次；连笔：连续 2 笔命中（得中及以上）后，下一笔命中 r +0.25（封顶 ×3.0），偏锋/失手断连；三笔全神来 → 文思贯通：回 2 文思 + 本卷 ×1.10。失手不毁卷。首局（含跳过教程）第一次文思窗口为 1 笔试笔（教学）。</p>' +
        '<p><b>辅助：</b>稳写 = 固定得中（文思倍率 ×1.375）；殿试辅助只影响「搏」（固定 d=5），「稳」仍固定 d=3；自动落笔 = 不弹条，按得中；另有放大判定区/减速指针/校准/练习条。辅助不扣分、不占优；本机榜与分享卡标注。</p>' },
      { zh: '灯温、身心与添烛', en: 'Lamp, body, mind & reheat', body:
        '<p><b>灯温</b> 0–100，初 100：每笔 工笔 −4 / 行笔 −7 / 文思助笔 −2；≥80 火候足（神来 +1 签、平笔 −1 签）；&lt;30 灯暗（破 +1、佳 −1）；&lt;15 灯将灭（破 +2、佳 −2）；0 不能落笔。</p>' +
        '<p><b>添烛</b>：灯温 +30，银两 1、体力 2（每卷不限次；寒素每卷首次添烛免银两（仍耗体力 2））。</p>' +
        '<p><b>体力/心神</b> ≤0 即病倒/心神耗尽（collapse-body / collapse-mind）；不自动回满，靠夜歇、事件、消耗品与场间恢复。<b>嫌疑</b> 0–5：禁物/越规累加；搜检与磨勘查验，被查率 = 嫌疑×15%（浙江 ×1.5）；被查重罪 → 科场案/止步；未被查也 P 封顶中举线−1 且结局榜外。禁物负期望，不推荐。</p>' },
      { zh: '场额、压卷、欠额与焚稿', en: 'Quota, signature, shortfall & burning', body:
        '<p>每场 3 卷留 1 压卷（不计场额），2 卷合计 ≥ 场额即达标。压卷用于会试加成 c（3 张压卷均值；cRef=10,000；压卷印 +3），并在殿试作为“呈卷”。</p>' +
        '<p>欠额 1 次：警告 + 本场无银两/无三选一 + 卷面折损；第 2 次欠额，或第 3 场未达 → 榜外。<b>焚稿换宝</b>：每场 1 次，牺牲压卷换 +5 银两或 1 件普通/精良文房；提前显示失去压卷的后果。</p>' +
        '<p><b>0.94% 不进主 HUD</b>：它只在序章参考卡、三个结局的史料卡/参照窗、来源与深读中出现，且永远是“估算、非全国平均、非个人概率”。</p>' },
      { zh: '主考、文房与禁物', en: 'Examiners, trinkets & forbidden items', body:
        '<p>每场开考前公开 1 个主考修正与 1 个环境修正（提前 1 场预告、不重复）；主考/环境均为游戏化抽象，不影射真实考官，也不引用真实考官的评分标准。</p>' +
        '<p>文房 6 槽 + 消耗品 3 格；每件点开都有 9 项卡：图标与名称 / 稀有度·类别·槽位 / 一句话效果 / 精确规则 / 例子 / 触发时机 / 适配与协同 / 限制 / 当前状态与来源标注。所有效果真实触发，触发时回执与日志可见。</p>' +
        '<p>禁物（高风险）：明示嫌疑与被查后果，不作推荐；被查重罪依据内容映射到止步/卷未完成变体；未被查也会 P 封顶中举线−1 并榜外。本版不提供作弊方法。</p>' },
      { zh: '会试、殿试、结局与分数', en: 'Metropolitan, palace, endings & score', body:
        '<p><b>桂榜：</b>三场毕按乡试 P 对中举线（明 660 / 鲁 690 / 浙 730 / 江南 745；剧本不同线不同，家世不改线）；中举后可止步（juren-silence）或赴京（明有 8.6% 史料参照；清三剧本为制度剧本、无可靠录取统计）。</p>' +
        '<p><b>会试：</b>c = clamp(round(20 × 压卷均值 / 10,000) + 压卷印(+3), 0, 20)；P_final = P + c；&lt; 会试线 → huishi-fail（仍是举人）。压卷只影响 c，不影响殿试 d。</p>' +
        '<p><b>殿试：</b>不黜落、只排名；稳 d=3；搏按反应条：神来 10 / 妙笔 8 / 得中 6 / 偏锋 3 / 失手 0（辅助「搏」固定 d=5；「稳」仍 3）。P_final = P + c + d → jinshi / yijia / zhuangyuan。</p>' +
        '<p><b>分数：</b>score = P_final + endingBonus（0–1000）；五段：场额与卷面 250 / 卷值与卷评 350 / 临场与反应 200 / 身心与余地 100 / 结局 100。P 与结局必须落在该剧本允许区间内（服务端校验）。</p>' },
      { zh: '历史口径与来源', en: 'Historical scope & sources', body:
        '<p><b>0.94%</b>：约 0.94%——道光年间浙江乡试解额 94 名，伍跃按约一万名考生估算；这是估算，不是实录应试人数，不是全国平均，也不是你的个人概率。</p>' +
        '<p><b>0.94% 与 1822</b>：道光二年（1822）壬午科另有林则徐监试实录：考生 10,552 人、号舍 10,826 间；这是另一口径，不用于改写 0.94%。山东参照约 1.4%（1759：4,800 人取 69 人）；江南约 0.7%（1738：17,000 人取 126 人）；明乡试约 3.1%–3.95%（时段平均）；明会试约 8.6%（时段平均）；清代会试史料沉默，本作不编。</p>' +
        '<p><b>反抽签句</b>：你没有被 0.94% 抽中或淘汰；你是在一个被放大的个体剧本里，走完了自己的九天。</p>' +
        '<p><b>游戏化明示：</b>场额、签袋、卷阶、卷值、卷式、主考修正、资格卷、压卷/c/d、P 线均为游戏约定，不是历史统计或录取率。殿试只排名、不黜落；落榜是常态，不简化因果；女性在历史上被排除在科举之外，本作只以母亲/妻子/姐妹/“某氏”出现，不做女考生；禁物被查为负向；人物卡均为史实有据。</p>' +
        '<p><a href="' + esc((ctx.links && ctx.links.sources) || '../zh/sources/') + '" class="kj3-link">' + esc(T('来源与方法 →', 'Sources & method →')) + '</a> · <a href="' + esc((ctx.links && ctx.links.deepRead) || '../zh/exhibition/') + '" class="kj3-link">' + esc(T('深读六章 →', 'Six chapters →')) + '</a></p>' }
    ];
    /* EN bodies for the 8 rule sections (ZH bodies above stay untouched; EN is written from the same facts). */
    var bodyEn = [
      '<p><b>Structure:</b> Entry: Ming first sits the qualifying paper (1 paper, 3 strokes; tier ≥1 passes); the three Qing scripts have no qualifying paper and enter the provincial sessions directly → 3 sessions × 3 days × 1 paper = 9 papers → each session keeps 1 signature paper (excluded from the quota), the other 2 total the session quota → pass → Gui Bang → stop or go to the capital → metropolitan → palace Steady/Gamble → ending. In your first run, the first stroke of your first paper (Ming: the qualifying paper; Qing: provincial paper 1) is guaranteed Success (tutorial); the first run’s first Inspiration window is a 1-stroke practice window.</p>' +
      '<p><b>Each paper:</b> at open, choose and lock one posture (Gongbi · steady / Xingbi · swift) → Stroke draws 1 vermilion slip (normally 8 strokes) → when Inspiration reaches 10, the next stroke opens an Inspiration surge (3 bonus strokes; each has the reaction bar first, then the slip; no Ruin) → Finish at any time (draws 1–2 review affixes; 20% chance of 2).</p>' +
      '<p><b>Quota:</b> 1,800 / 2,400 / 3,000 (a game convention; an examiner may shift it ±10–15%). Submitting 2 papers totalling ≥ the quota meets it: silver +8/+10/+12, excess +3, then the interlude (pick-one-of-three + trinket stall). One shortfall: no silver and no pick-one-of-three this session; a second shortfall, or missing session 3, sends you outside the list (xiangshi-fail).</p>' +
      '<p><b>Signature:</b> each session keeps 1 paper excluded from the quota; the metropolitan bonus c is set by the mean of the 3 signatures (plus the signature seal, +3); the palace d is set only by Steady/Gamble (and assist), and the signature is shown as the presented paper. You may Burn for treasure (once per session: sacrifice a signature for +5 silver or a random common/fine trinket; mind −2).</p>',
      '<p>A standard bag holds 30 slips: Ruin 2 / Setback 4 / Hold 7 / Success 12 / Stroke of Genius 5. Gongbi 1/3/10/11/5; Xingbi 2/5/3/13/7. Each +4 tier: Ruin +1, Success −1 (cap +30). Every modifier adds or removes slip counts; the panel always shows the exact current odds to 0.1%.</p>' +
      '<p><b>Slip effects:</b> Ruin = this paper is destroyed (protection may convert it); Setback = tier −1, value ×(2/3); Hold = Inspiration +1 (small fixed value); Success = tier +1, value ×1.5, Inspiration +1; Stroke of Genius = tier +2, value ×2.5, Inspiration +2.</p>' +
      '<p><b>Tier:</b> L = Success + 2×Genius − Setback (0–30). <b>Value:</b> V = 160 × 1.5^Success × 2.5^Genius × (2/3)^Setback × trinket multiplier (≤×1.6) × surge multiplier R_ws + flat bonuses + review affixes; soft cap 4,000, hard cap 6,000.</p>' +
      '<p><b>Patterns:</b> Chain of Pearls / Turn of the Brush / The Finishing Dot / Mellow Depth / Peril Within / Whole as Jade / Three Firsts. They read the slip sequence and posture only—no language quiz.</p>',
      '<p><b>Charging:</b> Success +1, Stroke of Genius +2, Hold +1, Setback 0; carries across papers; at 10 the next stroke opens a 3-bonus-stroke window (at most once per paper; does not count against the 8-stroke allowance; window bag: Ruin 0 / Setback 4 / Hold 8 / Success 12 / Stroke of Genius 6).</p>' +
      '<p><b>Reaction bar:</b> the pointer sweeps once; press Space/Enter, click or tap on the vermilion heart; the first press locks, and no press or a timeout counts as Miss. The closer to the centre, the higher the multiplier: Perfect ×2.5 (±1.2%) / Great ×2.0 (±2.8%) / Good ×1.5 (±5.0%) / Edge ×1.0 (±12.5%) / Miss ×0.6. Perfect may upgrade that stroke’s slip by one tier (once per window).</p>' +
      '<p><b>Whole-paper surge multiplier R_ws:</b> clamp(1 + 0.25×Σ(r−1), 0.6, 1.75), applied once to the paper; combo: after 2 consecutive hits (Good or better), the next hit gets r +0.25 (cap ×3.0), while Edge/Miss breaks the streak; all three strokes Perfect → Perfect chain: +2 Inspiration and this paper ×1.10. A miss never ruins the paper. In your first run (even if you skip the tutorial), the first Inspiration window is a 1-stroke practice window.</p>' +
      '<p><b>Assist:</b> Steady assist = fixed Good (surge multiplier ×1.375); at the palace, assist affects only Gamble (fixed d=5) while Steady stays d=3; Auto stroke = no bar, settle as Good; there are also wider hit zones, a slower pointer, calibration and a practice bar. Assist costs no points and gives no edge; the local list and share card mark it.</p>',
      '<p><b>Lamp heat</b> 0–100, starting at 100: per stroke Gongbi −4 / Xingbi −7 / surge bonus stroke −2; ≥80 is hot (Stroke of Genius +1 slip, Hold −1 slip); &lt;30 is dark (Ruin +1, Success −1); &lt;15 is dying (Ruin +2, Success −2); at 0 you cannot stroke.</p>' +
      '<p><b>Reheat:</b> lamp +30, silver 1, body 2 (unlimited per paper; a Commoner’s first reheat each paper costs no silver, still 2 body).</p>' +
      '<p><b>Body / mind</b> ≤0 → collapse-body / collapse-mind; they do not refill automatically—recover through night rest, events, consumables and the interlude. <b>Suspicion</b> 0–5 rises with forbidden items and rule-breaking; the entry search and the session-end review check you, with caught rate = suspicion × 15% (Zhejiang ×1.5); a caught major offence → examination scandal / stop; even if not caught, P is capped at the juren line −1 and the ending is outside the list. Forbidden items are negative expectation and never recommended.</p>',
      '<p>Each session has 3 papers: keep 1 signature (excluded from the quota); the other 2 must total ≥ the quota. Signatures set the metropolitan bonus c (mean of 3 signatures; cRef = 10,000; signature seal +3) and are shown as the “presented papers” at the palace.</p>' +
      '<p>A first shortfall: warning + no silver and no pick-one-of-three this session + paper damage; a second shortfall, or missing session 3 → outside the list. <b>Burn for treasure</b>: once per session, sacrifice a signature for +5 silver or 1 common/fine trinket; the cost of losing the signature is shown beforehand.</p>' +
      '<p><b>0.94% never enters the main HUD</b>: it appears only on the prologue reference card, the source cards / reference windows of the three post-provincial endings, Sources and Six Chapters—and always as “an estimate, not a national average, not personal odds”.</p>',
      '<p>Before each session, 1 examiner modifier and 1 setting modifier are announced (previewed one session ahead, never repeated); examiners and settings are game abstractions—they neither portray real officials nor quote any real examiner’s grading standards.</p>' +
      '<p>Trinkets have 6 slots + 3 consumable slots; each card has 9 fields: icon &amp; name / rarity · kind · slot / one-line effect / exact rule / example / when it triggers / fits &amp; synergy / limits / current state and source label. Every effect really triggers; receipts and the log show each trigger.</p>' +
      '<p>Forbidden items (high risk): suspicion and the consequences of being caught are stated; they are never recommended; a caught major offence maps to a stop or unfinished-paper variant; even if not caught, P is capped at the juren line −1 and the ending is outside the list. This build provides no cheating methods.</p>',
      '<p><b>Gui Bang:</b> after three sessions, provincial P is judged against the juren line (Ming 660 / Shandong 690 / Zhejiang 730 / Jiangnan 745; lines differ by script, and household never changes the line); after passing you may stop (juren-silence) or go to the capital (Ming has the 8.6% historical context; the three Qing scripts are institutional scripts with no reliable Qing statistic).</p>' +
      '<p><b>Metropolitan:</b> c = clamp(round(20 × mean signature / 10,000) + signature seal (+3), 0, 20); P_final = P + c; &lt; the metropolitan line → huishi-fail (still a juren). The signature affects c only, never the palace d.</p>' +
      '<p><b>Palace:</b> ranked, never eliminated; Steady d=3; Gamble uses the reaction bar: Perfect 10 / Great 8 / Good 6 / Edge 3 / Miss 0 (assist Gamble fixed at d=5; Steady stays 3). P_final = P + c + d → jinshi / yijia / zhuangyuan.</p>' +
      '<p><b>Score:</b> score = P_final + endingBonus (0–1000); five parts: quota &amp; paper 250 / value &amp; reviews 350 / presence &amp; reactions 200 / body, mind &amp; buffer 100 / ending 100. P and the ending must fall inside the range allowed for the script (server-validated).</p>',
      '<p><b>0.94%</b> — About 0.94%: 94 Zhejiang places under Daoguang, estimated by Wu Yue on an assumed 10,000 candidates. It is an estimate—not a count of actual candidates, not a national average, not an individual probability, not your chance.</p>' +
      '<p><b>0.94% and 1822</b> — The 1822 Lin Zexu proctoring record (10,552 candidates, 10,826 cells) is a separate count and is never used to rewrite 0.94%. Shandong c. 1.4% (1759: 4,800 candidates, 69 passes); Jiangnan c. 0.7% (1738: 17,000, 126); Ming provincial c. 3.1%–3.95% (period averages); Ming metropolitan c. 8.6% (period average); the Qing metropolitan record is silent and we invent nothing.</p>' +
      '<p><b>Anti-lottery</b> — You were not drawn in or screened out by 0.94%; you walked your own nine days inside an amplified individual script.</p>' +
      '<p><b>Game conventions</b> — Quota, slip bag, tier, value, patterns, examiner modifiers, qualifying paper, signature/c/d and P lines are game conventions, not statistics or admission rates. The palace ranks without eliminating; failure is the norm and causality is never simplified; women were excluded from the examinations and appear only as mother, wife, sister or “a certain lady”—no female candidate; forbidden items are negative; people cards are documented.</p>' +
      '<p><a href="' + esc((ctx.links && ctx.links.sources) || '../zh/sources/') + '" class="kj3-link">' + esc(T('来源与方法 →', 'Sources & method →')) + '</a> · <a href="' + esc((ctx.links && ctx.links.deepRead) || '../zh/exhibition/') + '" class="kj3-link">' + esc(T('深读六章 →', 'Six chapters →')) + '</a></p>'
    ];
    var inner = '<div class="kj3-help">' +
      '<div class="kj3-help-intro"><p>' + esc(T('本页把规则与口径分开写清楚：玩法短、可查；历史口径集中在末节与结局史料卡。所有规则与数字与游戏内实时显示一致。', 'Rules and historical scope are kept separate: gameplay is short and searchable; historical scope sits in the last section and on ending source cards. Every rule matches the live display.')) + '</p></div>' +
      rules.map(function (r, i) { return '<details class="kj3-rulesec"' + (r.open ? ' open' : '') + '><summary>' + esc(T(r.zh, r.en)) + '</summary><div class="kj3-rulesec-body">' + (lang === 'en' ? (bodyEn[i] || r.body) : r.body) + '</div></details>'; }).join('') +
      '<details class="kj3-rulesec"><summary>' + esc(T('快捷键', 'Keyboard shortcuts')) + '</summary><div class="kj3-rulesec-body"><dl class="kj3-kbdlist">' + kb.map(function (k) { return '<div><dt>' + esc(k[0]) + '</dt><dd>' + esc(k[1]) + '</dd></div>'; }).join('') + '</dl></div></details>' +
      '</div>';
    return modalShell(ctx, inner, { title: T('规则与口径', 'Rules & sources'), kicker: T('玩法 · 术语 · 历史口径', 'How to play · terms · historical scope'), size: 'lg', cls: 'kj3-modal--help' });
  }

  function tutorialModal(ctx) {
    var step = (ctx.ui && ctx.ui.tutorialStep) || 0;
    var steps = [
      { zh: '选笔法 → 看概率 → 落笔', en: 'Choose a posture → read the odds → stroke',
        body: T('每卷开卷时二选一：<b>工笔（稳）</b>或<b>行笔（险）</b>，整卷锁定。开卷前两套签袋概率都摆在你面前；选定后按「落笔」抽 1 张朱批签。</p><p>首局第一张卷（明：科考资格卷；清：乡试第 1 卷）的第 1 笔保底佳笔，不破卷、不败笔——先放心落一笔，感受卷阶与卷值的变化。</p>', 'At each paper you choose once: <b>Steady Brush</b> or <b>Bold Brush</b>, locked for the paper. Both odds are shown before you commit; then press Stroke to draw one vermilion slip.</p><p>In your first run, the first stroke of your first paper (Ming: qualifying paper; Qing: provincial paper 1) is guaranteed Fine—no ruin, no flaw. Stroke once and watch tier and value move.'),
        visual: '<div class="kj3-tut-visual"><div class="kj3-tut-odds">' + probStripHTML({ break: 0.033, damage: 0.1, hold: 0.333, success: 0.367, great: 0.167 }, { compact: true }) + '</div><div class="kj3-tut-marks">' + ticketMarkHTML('hold') + ticketMarkHTML('success') + ticketMarkHTML('great') + ticketMarkHTML('damage') + ticketMarkHTML('success') + ticketMarkHTML('empty', { cls: 'kj3-mark--empty' }) + '</div></div>' },
      { zh: '卷阶 / 卷值 / 场额差：见好就收', en: 'Tier, value, quota gap: know when to stop',
        body: T('卷值随佳笔/神来上涨，破卷则整卷作废。<b>收笔</b>随时可按：定稿后不可再落笔，并抽 1–2 枚卷评（固定加值或小倍率）。</p><p>每场 3 卷留 1 张<b>压卷</b>（不计场额），其余 2 卷合计要 ≥ <b>场额</b>（1,800 / 2,400 / 3,000）。顶部 HUD 永远告诉你还差多少、压卷不计。</p>', 'Value rises with Fine and Inspired strokes; a ruin voids the paper. You may <b>Finish</b> at any time: it locks the paper and draws 1–2 reviews (flat bonuses or small multipliers).</p><p>Each session keeps one <b>signature</b> paper (excluded from the quota); the other two must total at least the <b>quota</b> (1,800 / 2,400 / 3,000). The HUD always shows how far you are and “signature excluded”.'),
        visual: '<div class="kj3-tut-visual"><div class="kj3-tut-marks">' + ticketMarkHTML('success') + ticketMarkHTML('great') + ticketMarkHTML('success') + ticketMarkHTML('damage') + ticketMarkHTML('success') + ticketMarkHTML('hold') + ticketMarkHTML('success') + ticketMarkHTML('empty', { cls: 'kj3-mark--empty' }) + '</div><div class="kj3-tut-quota"><span>' + esc(T('交卷合计', 'Submitted')) + ' <b>2,180</b> / 2,400</span><span class="is-short">' + esc(T('还差 220', '220 to go')) + '</span></div></div>' },
      { zh: '文思满 → 反应条：按在朱心', en: 'Inspiration full → the reaction bar',
        body: T('文思满 10 点后，下一笔进入<b>文思泉涌</b>：连续 3 助笔，每笔先按反应条、再抽签（窗口内没有破卷）。指针单程扫过，按 空格 / 点击 / 触屏停在<b>朱心</b>：越靠中心，笔意倍率越高（神来 ×2.5 ～ 失手 ×0.6）。</p><p>失手不毁卷、不降阶，只降文思倍率。先在这里练两次，不计成绩；手感和误差可在设置里校准。</p>', 'When Inspiration reaches 10, the next stroke opens a <b>surge</b>: 3 bonus strokes, each with the reaction bar first, then the slip (no ruin inside the window). The pointer sweeps once; press Space / click / tap on the <b>vermilion heart</b>—the closer, the higher the multiplier (Inspired ×2.5 to Miss ×0.6).</p><p>A miss never ruins the paper or lowers the tier; it only lowers the surge multiplier. Practice twice here—it does not count—and calibrate in Settings if needed.'),
        visual: '<div class="kj3-tut-visual"><div class="kj3-tut-bar" aria-hidden="true"><span>' + esc(T('失手 ×0.6', 'Miss ×0.6')) + '</span><span>' + esc(T('偏锋 ×1.0', 'Fair ×1.0')) + '</span><span>' + esc(T('得中 ×1.5', 'Good ×1.5')) + '</span><span>' + esc(T('妙笔 ×2.0', 'Great ×2.0')) + '</span><b>' + esc(T('神来 ×2.5', 'Inspired ×2.5')) + '</b><span>' + esc(T('妙笔 ×2.0', 'Great ×2.0')) + '</span><span>' + esc(T('得中 ×1.5', 'Good ×1.5')) + '</span><span>' + esc(T('偏锋 ×1.0', 'Fair ×1.0')) + '</span><span>' + esc(T('失手 ×0.6', 'Miss ×0.6')) + '</span><i class="kj3-tut-pointer" aria-hidden="true"></i></div></div>',
        practice: true },
      { zh: '场末交卷 → 场间三选一 → 下一场', en: 'Submit → interlude pick → next session',
        body: T('每场 3 卷写完后进<b>交卷台</b>：选 1 张压卷，其余 2 卷合计对场额；达标后拿银两、参加<b>三选一</b>并逛<b>文房摊</b>（可刷新、可焚稿换宝）。欠额 1 次警告、第 2 次榜外。</p><p>三场后上<b>桂榜</b>：中举可止步或赴京会试；殿试只排名不黜落。结局页会拆开每一分、公开史料卡与人物卡——还有 11 种结局等你集齐。</p>', 'After three papers comes the <b>submit desk</b>: set one signature, total the other two against the quota; if met you gain silver, a <b>pick-one-of-three</b> and the <b>trinket stall</b> (refresh, or burn for treasure). One shortfall warns; a second sends you outside the list.</p><p>After three sessions comes <b>Gui Bang</b>: stop as a juren or go to the capital; the palace ranks without eliminating. The ending breaks down every point and opens source and people cards—11 endings to collect.'),
        visual: '<div class="kj3-tut-visual"><div class="kj3-tut-flow"><span>3 ' + esc(T('场', 'sessions')) + '</span><i>→</i><span>' + esc(T('压卷', 'Signature')) + '</span><i>→</i><span>' + esc(T('交卷台', 'Submit')) + '</span><i>→</i><span>' + esc(T('三选一', 'Pick')) + '</span><i>→</i><span>' + esc(T('桂榜', 'Gui Bang')) + '</span><i>→</i><span>' + esc(T('结局', 'Ending')) + '</span></div><div class="kj3-tut-review">' + reviewIconHTML(reviewById('gongzheng') || { name: { zh: '工整', en: 'Neat and Correct' }, pool: 'positive' }) + reviewIconHTML(reviewById('qiyun') || { name: { zh: '气韵', en: 'Spirit and Resonance' }, pool: 'positive' }) + reviewIconHTML(reviewById('qijue') || { name: { zh: '奇崛', en: 'Striking and Unusual' }, pool: 'positive' }) + '</div></div>' }
    ];
    var cur = steps[step] || steps[0];
    var inner = '<div class="kj3-tut">' +
      '<div class="kj3-tut-steps" aria-label="' + esc(TV('教程进度 {i}/{n}', 'Tutorial step {i}/{n}', { i: step + 1, n: steps.length })) + '">' + steps.map(function (s, i) { return '<span class="' + (i === step ? 'is-now' : i < step ? 'is-done' : '') + '"><i>' + (i + 1) + '</i>' + esc(T(s.zh.split('：')[0].split(' →')[0], s.en.split(':')[0].split(' →')[0])) + '</span>'; }).join('') + '</div>' +
      '<div class="kj3-tut-body">' +
        '<p class="kj3-tut-kicker">' + esc(TV('第 {i} / {n} 件 · 约 15 秒', 'Step {i} of {n} · about 15 sec', { i: step + 1, n: steps.length })) + '</p>' +
        '<h3 class="kj3-tut-title">' + esc(T(cur.zh, cur.en)) + '</h3>' +
        cur.visual +
        '<div class="kj3-tut-text">' + cur.body + '</div>' +
        (cur.practice ? '<div class="kj3-tut-practice"><button type="button" class="kj3-btn kj3-btn--gold" data-act="practice-reaction">' + esc(T('练习反应条（2 次，不计成绩）', 'Practice the bar (2 tries, not scored)')) + '</button><p class="kj3-fine">' + esc(T('练习结果只用于找手感与校准，不影响本局。', 'Practice only tunes feel and calibration; it never affects the run.')) + '</p></div>' : '') +
      '</div>' +
      '<div class="kj3-tut-actions">' +
        '<button type="button" class="kj3-btn kj3-btn--quiet" data-act="tutorial-skip">' + esc(T('跳过教程', 'Skip tutorial')) + '</button>' +
        '<span class="kj3-tut-nav">' +
          (step > 0 ? '<button type="button" class="kj3-btn kj3-btn--ghost" data-act="tutorial-prev">' + esc(T('上一步', 'Back')) + '</button>' : '') +
          (step < steps.length - 1
            ? '<button type="button" class="kj3-btn kj3-btn--primary kj3-btn--xl" data-act="tutorial-next">' + esc(T('下一步', 'Next')) + ICON.arrow + '</button>'
            : '<button type="button" class="kj3-btn kj3-btn--primary kj3-btn--xl" data-act="tutorial-done">' + esc(T('知道了 · 开始', 'Got it · start')) + ICON.arrow + '</button>') +
        '</span>' +
      '</div>' +
      '</div>';
    return modalShell(ctx, inner, { title: T('怎么玩 · 90 秒上手', 'How to play · 90 seconds'), kicker: T('只教 4 件事；其余按需在规则与文房卡里看', 'Four things only; everything else is on demand'), size: 'lg', cls: 'kj3-modal--tutorial' });
  }

  function codexModal(ctx) {
    var ui = ctx.ui || {};
    var tab = ui.codexTab || 'relics';
    var filter = ui.codexFilter || 'all';
    var codex = ctx.codex || { relics: {}, endings: {}, reviews: {}, events: {}, examiners: {}, patterns: {} };
    var d = D();
    var tabs = [
      ['relics', T('文房', 'Trinkets')], ['reviews', T('卷评', 'Reviews')], ['patterns', T('卷式', 'Patterns')],
      ['examiners', T('主考', 'Examiners')], ['events', T('事件', 'Events')], ['endings', T('结局', 'Endings')]
    ];
    var inner = '<div class="kj3-codex">' +
      '<div class="kj3-codex-tabs" role="tablist" aria-label="' + esc(T('图鉴分类', 'Codex categories')) + '">' + tabs.map(function (t) {
        return '<button type="button" role="tab" class="kj3-codex-tab' + (tab === t[0] ? ' is-on' : '') + '" data-act="codex-tab" data-tab="' + t[0] + '" aria-selected="' + (tab === t[0] ? 'true' : 'false') + '">' + esc(t[1]) + '</button>';
      }).join('') + '</div>';
    var body = '';
    if (tab === 'relics') {
      var relics = asArray(d.relics);
      if (!relics.length) relics = [];
      var unlockedCount = Object.keys(codex.relics || {}).filter(function (k) { return codex.relics[k]; }).length;
      var filters = [['all', T('全部', 'All')], ['common', T('普通', 'Common')], ['fine', T('精良', 'Fine')], ['rare', T('稀有', 'Rare')], ['epic', T('史诗', 'Epic')], ['legend', T('传说', 'Legendary')], ['forbidden', T('禁物', 'Forbidden')], ['consumable', T('消耗品', 'Consumable')]];
      var list = relics.filter(function (r) { return filter === 'all' || r.rarity === filter; });
      body = '<div class="kj3-codex-filters" role="group" aria-label="' + esc(T('按稀有度筛选', 'Filter by rarity')) + '">' + filters.map(function (f) {
        return '<button type="button" class="kj3-chipbtn' + (filter === f[0] ? ' is-on' : '') + '" data-act="codex-filter" data-filter="' + f[0] + '" aria-pressed="' + (filter === f[0] ? 'true' : 'false') + '">' + esc(f[1]) + '</button>';
      }).join('') + '</div>' +
        '<p class="kj3-codex-progress">' + esc(TV('已收录 {n} / {t} 件文房（在开局、商店、事件或结局中见过即收录）', 'Collected {n} / {t} trinkets (seen in starter, shop, events or endings)', { n: unlockedCount || Object.keys(codex.relics || {}).length, t: relics.length })) + '</p>' +
        '<div class="kj3-codex-grid kj3-codex-grid--relics">' + (list.length ? list.map(function (r) {
          var got = !!(codex.relics && codex.relics[r.id]);
          return '<button type="button" class="kj3-codex-rel' + (got ? '' : ' is-locked') + (r.forbidden || r.rarity === 'forbidden' ? ' is-forbidden' : '') + '" data-act="open-relic" data-id="' + esc(r.id) + '" data-kind="relic" data-rarity="' + esc(r.rarity || 'common') + '">' + relicIconHTML(r) + '<span class="kj3-codex-relname">' + esc(L(r.name)) + '</span><span class="kj3-codex-relmeta">' + esc(rarityLabel(r)) + (got ? '' : ' · ' + esc(T('未收录', 'locked'))) + '</span></button>';
        }).join('') : '<p class="kj3-codex-empty">' + esc(T('数据尚未载入。', 'Data not loaded yet.')) + '</p>') + '</div>';
    } else if (tab === 'reviews') {
      var revs = asArray(d.reviews);
      body = '<p class="kj3-codex-progress">' + esc(TV('卷评 {n} 条 · 已见 {m} 条', '{n} reviews · {m} seen', { n: revs.length, m: Object.keys(codex.reviews || {}).filter(function (k) { return codex.reviews[k]; }).length })) + '</p>' +
        '<div class="kj3-codex-grid kj3-codex-grid--cards">' + (revs.length ? revs.map(function (r) {
          var got = !!(codex.reviews && codex.reviews[r.id]);
          var pool = r.pool || r.type || 'positive';
          return '<article class="kj3-codex-card' + (got ? '' : ' is-locked') + '"><header>' + reviewIconHTML(r) + '<h4>' + esc(L(r.name)) + '</h4><span class="kj3-tag">' + esc(pool === 'negative' ? T('负面', 'Negative') : pool === 'double' ? T('双刃', 'Double') : T('正面', 'Positive')) + '</span></header>' + (got ? '<p>' + esc(L(r.summary || '')) + '</p><p class="kj3-codex-rule">' + esc(L(r.rules || '')) + '</p>' : '<p class="kj3-codex-locked">' + esc(T('未收录 · 收笔或毁卷时可能抽到。', 'Locked · drawn when finishing or ruining a paper.')) + '</p>') + '</article>';
        }).join('') : '<p class="kj3-codex-empty">' + esc(T('数据尚未载入。', 'Data not loaded yet.')) + '</p>') + '</div>';
    } else if (tab === 'patterns') {
      var pats = asArray(d.patterns);
      body = '<div class="kj3-codex-grid kj3-codex-grid--cards">' + (pats.length ? pats.map(function (p) {
        var got = !!(codex.patterns && codex.patterns[p.id]);
        return '<article class="kj3-codex-card' + (got ? '' : ' is-locked') + '"><header><span class="kj3-pattern-seal" aria-hidden="true">式</span><h4>' + esc(L(p.name)) + '</h4>' + (p.hidden ? '<span class="kj3-tag">' + esc(T('隐藏', 'Hidden')) + '</span>' : '') + '</header><p>' + esc(L(p.summary || '')) + '</p><p class="kj3-codex-rule">' + esc(L(p.rules || '')) + '</p>' + (got ? '' : '<p class="kj3-codex-locked">' + esc(T('未达成 · 在卷中打出对应组合即可收录。', 'Locked · build the combination in a paper to collect.')) + '</p>') + '</article>';
      }).join('') : '<p class="kj3-codex-empty">' + esc(T('数据尚未载入。', 'Data not loaded yet.')) + '</p>') + '</div>';
    } else if (tab === 'examiners') {
      var exs = asArray(d.examiners);
      body = '<div class="kj3-codex-grid kj3-codex-grid--cards">' + (exs.length ? exs.map(function (x) {
        var got = !!(codex.examiners && codex.examiners[x.id]);
        var rules = Array.isArray(x.rules) ? x.rules : (x.rules ? [x.rules] : []);
        return '<article class="kj3-codex-card' + (got ? '' : ' is-locked') + '"><header><span class="kj3-pattern-seal" aria-hidden="true">' + esc(L(x.name).charAt(0)) + '</span><h4>' + esc(L(x.name)) + ' <small>' + esc(L(x.title || '')) + '</small></h4><span class="kj3-tag">' + esc(x.pool === 'environment' || x.role === 'environment' ? T('环境', 'Setting') : T('主考', 'Examiner')) + '</span></header>' + (got || true ? '<p>' + esc(L(x.summary || '')) + '</p><ul class="kj3-codex-rules">' + rules.slice(0, 3).map(function (r) { return '<li>' + esc(L(r)) + '</li>'; }).join('') + '</ul>' : '') + '</article>';
      }).join('') : '<p class="kj3-codex-empty">' + esc(T('数据尚未载入。', 'Data not loaded yet.')) + '</p>') + '</div>';
    } else if (tab === 'events') {
      var evs = asArray(d.events);
      body = '<p class="kj3-codex-progress">' + esc(TV('事件 {n} 个 · 已遇 {m} 个', '{n} events · {m} encountered', { n: evs.length, m: Object.keys(codex.events || {}).filter(function (k) { return codex.events[k]; }).length })) + '</p>' +
        '<div class="kj3-codex-grid kj3-codex-grid--cards">' + (evs.length ? evs.map(function (ev) {
          var got = !!(codex.events && codex.events[ev.id]);
          return '<article class="kj3-codex-card' + (got ? '' : ' is-locked') + '"><header><span class="kj3-pattern-seal" aria-hidden="true">事</span><h4>' + esc(L(ev.name)) + '</h4><span class="kj3-tag">' + esc(histLabelText(ev.label || ev.when || '')) + '</span></header>' + (got ? '<p>' + esc(L(ev.text || '')) + '</p>' : '<p class="kj3-codex-locked">' + esc(T('尚未遇到 · 在号舍里随机或固定触发。', 'Not yet encountered · triggers in the cells.')) + '</p>') + '</article>';
        }).join('') : '<p class="kj3-codex-empty">' + esc(T('数据尚未载入。', 'Data not loaded yet.')) + '</p>') + '</div>';
    } else {
      var unlockedE = Object.keys(codex.endings || {}).filter(function (k) { return codex.endings[k]; });
      body = '<p class="kj3-codex-progress">' + esc(TV('结局 {n} / 11 · 已达成 {m}', 'Endings {n} of 11 · reached {m}', { n: FB.endingOrder.length, m: unlockedE.length })) + '</p>' +
        '<div class="kj3-codex-grid kj3-codex-grid--endings">' + FB.endingOrder.map(function (id) {
          var got = !!(codex.endings && codex.endings[id]);
          var md = endingMeta(id);
          return '<article class="kj3-codex-ending' + (got ? '' : ' is-locked') + '"><span class="kj3-codex-ending-seal" aria-hidden="true">' + esc(md.seal) + '</span><div><h4>' + esc(got ? md.name : T('？？？', '???')) + '</h4><p>' + esc(got ? (L(md.data.tagline) || '') : T('尚未达成', 'Not reached yet')) + '</p><p class="kj3-codex-ending-en" lang="en">' + esc(got ? md.en : '') + '</p></div>' + (got ? '<span class="kj3-tag kj3-tag--ok">' + esc(T('已达成', 'Reached')) + '</span>' : '') + '</article>';
        }).join('') + '</div>';
    }
    inner += body + '</div>';
    return modalShell(ctx, inner, { title: T('图鉴', 'Codex'), kicker: T('文房 · 卷评 · 卷式 · 主考 · 事件 · 结局', 'Trinkets · reviews · patterns · examiners · events · endings'), size: 'xl', cls: 'kj3-modal--codex' });
  }

  function leaderboardModal(ctx) {
    var ui = ctx.ui || {};
    var b = ctx.board || {};
    var tab = ui.boardTab || 'overall';
    var entries = b.entries || [];
    var localEntries = b.local || [];
    var v2Entries = b.v2 || [];
    var err = b.error;
    var loading = b.loading;
    var tabs = [['overall', T('金榜总榜', 'Overall')], ['profile', T('本剧本', 'This script')], ['local', T('本机 V3', 'Local V3')], ['v2', T('旧版 V2 归档', 'V2 archive')]];
    var rows = [];
    if (tab === 'local') rows = localEntries;
    else if (tab === 'v2') rows = v2Entries;
    else rows = entries;
    var listHTML = '';
    if (tab === 'v2') {
      listHTML = '<p class="kj3-board-note">' + esc(T('旧版 V2 的本机归档（只读自 keju.localBoard.v1 / keju.lastRun.v1，不改写）。V2 的线上记录仍留在同一个金榜接口里；当前接口不区分版本，故无法从线上单独筛出 V2。', 'Local V2 archive, read-only from keju.localBoard.v1 / keju.lastRun.v1. Online V2 records remain in the same endpoint; the API does not expose a version field, so online entries cannot be filtered by version.')) + '</p>';
    }
    if (loading) listHTML += '<p class="kj3-board-state">' + esc(T('金榜读取中…', 'Reading the list…')) + '</p>';
    if (err && tab !== 'local') listHTML += '<p class="kj3-board-state kj3-board-state--err">' + esc(T('线上金榜不可用：', 'Online list unavailable: ') + (typeof err === 'string' ? err : '') + ' — ' + T('已显示本机记录。', 'showing local records.')) + '</p>';
    if (!rows.length && !loading) {
      listHTML += '<p class="kj3-board-state">' + esc(tab === 'local' ? T('本机还没有记录。完成一局后可以“只记入本机榜”。', 'No local records yet. Finish a run to save locally.') : tab === 'v2' ? T('本机没有旧版 V2 归档。', 'No local V2 archive.') : T('金榜虚位以待。', 'The list is empty.')) + '</p>';
    } else if (rows.length) {
      listHTML += '<ol class="kj3-boardlist">' + rows.map(function (e, i) {
        var md = endingMeta(e.ending);
        var me = (ui.myRunId && (e.runId === ui.myRunId || e.id === ui.myEntryId)) || (b.myEntryId && e.id === b.myEntryId);
        var when = '';
        try { if (e.createdAt) { var dt = new Date(e.createdAt); when = dt.toLocaleDateString(lang === 'en' ? 'en-US' : 'zh-CN', { month: '2-digit', day: '2-digit' }); } } catch (x) { when = ''; }
        var prof = lookup('profile', e.profile);
        return '<li class="kj3-boardrow' + (me ? ' is-me' : '') + '"><span class="kj3-boardrank kj3-num">' + esc(e.rank != null ? e.rank : i + 1) + '</span><span class="kj3-boardname">' + esc(e.name || T('匿名考生', 'Anonymous')) + (me ? ' <span class="kj3-tag kj3-tag--gold">' + esc(T('你', 'You')) + '</span>' : '') + (e.assist ? ' <span class="kj3-tag">' + esc(T('辅助', 'Assist')) + '</span>' : '') + '</span><span class="kj3-boardending">' + esc(md.name) + '</span><span class="kj3-boardmeta">' + esc(prof ? L(prof.short || prof.name) : (e.profile || '')) + (when ? ' · ' + esc(when) : '') + '</span><span class="kj3-boardscore kj3-num">' + esc(num(e.score)) + '</span></li>';
      }).join('') + '</ol>';
    }
    var inner = '<div class="kj3-board">' +
      '<div class="kj3-board-tabs" role="tablist" aria-label="' + esc(T('榜单切换', 'Leaderboard tabs')) + '">' + tabs.map(function (t) { return '<button type="button" role="tab" class="kj3-codex-tab' + (tab === t[0] ? ' is-on' : '') + '" data-act="board-tab" data-tab="' + t[0] + '" aria-selected="' + (tab === t[0] ? 'true' : 'false') + '">' + esc(t[1]) + '</button>'; }).join('') + '</div>' +
      '<div class="kj3-board-top">' +
        '<p class="kj3-board-info">' + (tab === 'local' ? esc(TV('本机记录 {n} 条（存于 keju.v3.board.v3，不上传）。', '{n} local record(s) (keju.v3.board.v3, never uploaded).', { n: localEntries.length })) : tab === 'v2' ? esc(T('旧版 V2 · 本机归档（只读）', 'V2 archive · local, read-only')) : esc(TV('金榜共 {t} 条记录', '{t} entries on the list', { t: b.total != null ? b.total : entries.length })) + (b.updatedAt ? ' · ' + esc(T('更新于', 'updated') + ' ' + String(b.updatedAt).slice(11, 16) + ' UTC') : '')) + '</p>' +
        '<div class="kj3-board-actions"><button type="button" class="kj3-btn kj3-btn--ghost kj3-btn--sm" data-act="board-refresh"' + (loading ? ' disabled' : '') + '>' + esc(T('刷新', 'Refresh')) + '</button>' + (tab === 'v2' ? '<a class="kj3-btn kj3-btn--quiet kj3-btn--sm" href="' + esc((ctx.links && ctx.links.oldVersion) || '../play/') + '">' + esc(T('打开旧版 V2', 'Open V2')) + ICON.arrow + '</a>' : '') + '</div>' +
      '</div>' +
      listHTML +
      '<p class="kj3-fine">' + esc(T('线上金榜由同源接口 /api/leaderboard 提供；提交失败会自动改记本机榜。辅助模式不扣分，线上不显示辅助标记（接口不接收），本机榜与分享卡标注。', 'The online list comes from the same-origin /api/leaderboard endpoint; failed submissions fall back to the local list. Assist costs no points; it is marked on the local list and share card, not online (the endpoint does not accept the flag).')) + '</p>' +
      '</div>';
    return modalShell(ctx, inner, { title: T('金榜 · 玩家榜', 'The Golden List'), kicker: T('V3 榜 · 本机兜底 · 旧版归档', 'V3 board · local fallback · V2 archive'), size: 'lg', cls: 'kj3-modal--board' });
  }

  function logModal(ctx) {
    var v = ctx.view || {};
    var log = Array.isArray(v.log) ? v.log : [];
    var filter = (ctx.ui && ctx.ui.logFilter) || 'all';
    var groups = [['all', T('全部', 'All')], ['stroke', T('落笔', 'Strokes')], ['wensi', T('文思反应', 'Surge')], ['relic', T('文房', 'Trinkets')], ['review', T('卷评卷式', 'Reviews')], ['quota', T('场额', 'Quota')]];
    function typeOf(e) {
      var t = (e.type || e.kind || '').toLowerCase();
      if (/stroke|slip|great|break|damage|hold|success/.test(t)) return 'stroke';
      if (/wenshi|reaction|surge|perfect/.test(t)) return 'wensi';
      if (/relic|trigger|fx|effect/.test(t)) return 'relic';
      if (/review|pattern|affix/.test(t)) return 'review';
      if (/quota|submit|shortfall|session|shop|burn|silver/.test(t)) return 'quota';
      return 'other';
    }
    var items = log.map(function (e, i) {
      if (typeof e === 'string') return { text: e, type: 'other', n: i + 1 };
      return { text: e.text || e.t || e.msg || '', type: typeOf(e), n: i + 1, raw: e };
    });
    var shown = filter === 'all' ? items : items.filter(function (x) { return x.type === filter; });
    var list = shown.length ? shown.slice().reverse().map(function (x) {
      return '<li class="kj3-logrow kj3-logrow--' + esc(x.type) + '"><span class="kj3-logrow-n kj3-num">' + esc(x.n) + '</span><span class="kj3-logrow-t">' + esc(x.text) + '</span></li>';
    }).join('') : '<li class="kj3-logempty">' + esc(T('还没有日志。', 'No entries yet.')) + '</li>';
    var inner = '<div class="kj3-log">' +
      '<div class="kj3-codex-filters">' + groups.map(function (g) { return '<button type="button" class="kj3-chipbtn' + (filter === g[0] ? ' is-on' : '') + '" data-act="log-filter" data-filter="' + g[0] + '" aria-pressed="' + (filter === g[0] ? 'true' : 'false') + '">' + esc(g[1]) + '</button>'; }).join('') + '</div>' +
      '<ol class="kj3-loglist">' + list + '</ol>' +
      '<p class="kj3-fine">' + esc(T('日志按时间顺序记录每笔签、反应、文房触发、卷评、场额与结局；结局页「查落卷」会按同样数据展开。', 'The log records every slip, reaction, trinket trigger, review, quota event and ending; “the papers” on the ending screen unfolds the same data.')) + '</p>' +
      '</div>';
    return modalShell(ctx, inner, { title: T('本局日志', 'Run log'), kicker: T('逐笔可追溯', 'Every step on the record'), size: 'lg', cls: 'kj3-modal--log' });
  }

  function relicModal(ctx) {
    var ui = ctx.ui || {};
    var arg = ui.modalArg || {};
    var r = relicForModal(ctx, arg.id, arg.kind);
    if (!r) return modalShell(ctx, '<p>' + esc(T('未找到这件文房。', 'Trinket not found.')) + '</p>', { title: T('文房卡', 'Trinket card'), size: 'sm' });
    var inner = '<div class="kj3-relicmodal">' + relicCardHTML(r, {}) +
      (arg.kind === 'consumable' || r.slot === 'consumable' ? '<div class="kj3-relicmodal-actions"><button type="button" class="kj3-btn kj3-btn--primary" data-act="use-consumable" data-id="' + esc(r.id) + '"' + (r.usable === false ? ' disabled' : '') + '>' + esc(T('使用这件消耗品', 'Use this consumable')) + '</button>' + (r.reason ? '<span class="kj3-fine">' + esc(L(r.reason)) + '</span>' : '') + '</div>' : '') +
      '</div>';
    return modalShell(ctx, inner, { title: T('文房卡 · 9 项全解', 'Trinket card · all 9 fields'), kicker: T('点开看规则、例子、限制、协同与来源', 'Rule, example, limit, synergy, source'), size: 'md', cls: 'kj3-modal--relic' });
  }

  function replayModal(ctx) {
    var v = ctx.view || {};
    var ui = ctx.ui || {};
    var filter = ui.replayFilter || 'all';
    var log = Array.isArray(v.log) ? v.log : [];
    var e = v.ending || {};
    var id = e.id || '';
    var md = endingMeta(id);
    var profileId = (v.profile && v.profile.id) || '';
    var br = v.breakdown || {};
    var score = v.score != null ? v.score : 0;
    var P = v.P != null ? v.P : 0;
    var range = endingRange(id, profileId);
    var stats = v.stats || {};
    var papers = Array.isArray(v.allPapers) ? v.allPapers : (Array.isArray(v.papers) ? v.papers : []);
    var q = quotaInfo(v);
    function typeOf(entry) {
      var t = (entry.type || entry.kind || '').toLowerCase();
      if (/stroke|slip/.test(t)) return 'stroke';
      if (/wenshi|reaction|surge/.test(t)) return 'wensi';
      if (/relic|trigger|fx/.test(t)) return 'relic';
      if (/review|pattern/.test(t)) return 'review';
      if (/quota|submit|shortfall|session|shop|burn|silver/.test(t)) return 'quota';
      if (/ending|huishi|dianshi|guibang|ban|list/.test(t)) return 'gate';
      return 'other';
    }
    var entries = log.map(function (entry, i) { return typeof entry === 'string' ? { text: entry, type: 'other', n: i + 1 } : { text: entry.text || entry.t || '', type: typeOf(entry), n: i + 1, raw: entry }; });
    var filters = [['all', T('全部', 'All')], ['stroke', T('逐笔', 'Strokes')], ['wensi', T('文思反应', 'Surge')], ['relic', T('文房', 'Trinkets')], ['review', T('卷评卷式', 'Reviews')], ['quota', T('场额商店', 'Quota & shop')], ['gate', T('会试殿试', 'Gates')]];
    var shown = filter === 'all' ? entries : entries.filter(function (x) { return x.type === filter; });
    var logHTML = shown.length ? '<ol class="kj3-replaylog">' + shown.map(function (x) { return '<li class="kj3-logrow kj3-logrow--' + esc(x.type) + '"><span class="kj3-logrow-n kj3-num">' + esc(x.n) + '</span><span class="kj3-logrow-t">' + esc(x.text) + '</span></li>'; }).join('') + '</ol>' : '<p class="kj3-board-state">' + esc(T('此分类下暂无记录。', 'No entries in this category.')) + '</p>';
    var paperRows = papers.length ? papers.map(function (p) {
      var rv = Array.isArray(p.reviews) ? p.reviews : [];
      return '<tr><td>' + esc(TV('第 {s} 场 · 第 {d} 天 · 第 {i} 卷', 'S{s} D{d} P{i}', { s: p.session || '?', d: p.day || '?', i: p.index || '?' })) + '</td><td class="kj3-num">' + esc(p.status === 'ruined' ? T('毁卷', 'Ruined') : num(p.value || 0)) + '</td><td class="kj3-num">' + esc((p.level != null ? p.level : p.tier) != null ? (+(p.level != null ? p.level : p.tier) > 0 ? '+' : '') + (p.level != null ? p.level : p.tier) : '—') + '</td><td>' + esc(p.posture === 'xing' ? T('行笔', 'Bold') : p.posture === 'gong' ? T('工笔', 'Steady') : '—') + '</td><td>' + esc(rv.map(function (r) { var x = typeof r === 'string' ? reviewById(r) : r; return x ? L(x.name) : L(r); }).join(' / ') || '—') + '</td><td>' + esc(p.isSignature ? T('压卷', 'Signature') : T('交卷', 'Submitted')) + '</td></tr>';
    }).join('') : '';
    var inner = '<div class="kj3-replay">' +
      '<section class="kj3-replay-sec kj3-replay-sum">' +
        '<div class="kj3-replay-sumhead"><div><p class="kj3-kicker">' + esc(T('为什么是这个分', 'Why this score')) + '</p><h3>' + esc(md.name) + ' · <span class="kj3-num">' + esc(num(score)) + ' / 1000</span></h3></div><div class="kj3-replay-p"><span>' + esc(T('表现分 P', 'Performance P')) + '</span><b class="kj3-num">' + esc(num(P)) + '</b>' + (range ? '<small>' + esc(TV('本结局对应表现分区间 {a}–{b}', 'ending range P {a}–{b}', { a: range.min, b: range.max })) + '</small>' : '') + '</div></div>' +
        breakdownRows(br) +
        '<p class="kj3-replay-formula">' + esc(T('score = P_final + endingBonus；五段上限 250 / 350 / 200 / 100 / 100。P_final 由乡试 P、会试 c、殿试 d 组成；所有判定为游戏化，不是历史统计。', 'score = P_final + endingBonus; caps 250/350/200/100/100. P_final = provincial P + metropolitan c + palace d. All judgments are game conventions, not statistics.')) + '</p>' +
      '</section>' +
      (paperRows ? '<section class="kj3-replay-sec"><h3>' + esc(T('逐卷 · 卷值、卷阶、卷评与压卷', 'Papers · value, tier, reviews, signature')) + '</h3><div class="kj3-tablewrap"><table class="kj3-replaytable"><thead><tr><th>' + esc(T('卷', 'Paper')) + '</th><th>' + esc(T('卷值', 'Value')) + '</th><th>' + esc(T('卷阶', 'Tier')) + '</th><th>' + esc(T('笔法', 'Posture')) + '</th><th>' + esc(T('卷评', 'Reviews')) + '</th><th>' + esc(T('去向', 'Role')) + '</th></tr></thead><tbody>' + paperRows + '</tbody></table></div></section>' : '') +
      '<section class="kj3-replay-sec"><h3>' + esc(T('逐笔与触发 · 查落卷', 'Stroke by stroke & triggers')) + '</h3>' +
        '<div class="kj3-codex-filters">' + filters.map(function (g) { return '<button type="button" class="kj3-chipbtn' + (filter === g[0] ? ' is-on' : '') + '" data-act="replay-filter" data-filter="' + g[0] + '" aria-pressed="' + (filter === g[0] ? 'true' : 'false') + '">' + esc(g[1]) + '</button>'; }).join('') + '</div>' +
        logHTML +
      '</section>' +
      '<p class="kj3-fine">' + esc(T('查落卷只读本局记录；不改变任何结果。分享卡不含过程细节。', 'This view reads the run record only and changes nothing. The share card contains no process detail.')) + '</p>' +
      '</div>';
    return modalShell(ctx, inner, { title: T('查落卷 · 为什么是这个分', 'The papers · why this score'), kicker: T('分数拆解 · 逐卷 · 逐笔 · 触发', 'Breakdown · papers · strokes · triggers'), size: 'xl', cls: 'kj3-modal--replay' });
  }

  function shareModal(ctx) {
    var s = ctx.share || {};
    var inner = '<div class="kj3-share">' +
      '<div class="kj3-share-preview">' +
        (s.dataUrl ? '<img class="kj3-share-img" src="' + esc(s.dataUrl) + '" alt="' + esc(T('结局分享卡预览：含结局、分数、名次、剧本、家世、build 与 seed，不含过程', 'Share card preview: ending, score, rank, script, household, build and seed—no process detail')) + '">' : '<div class="kj3-share-placeholder"><p>' + esc(s.error || T('正在生成分享卡…', 'Generating share card…')) + '</p></div>') +
      '</div>' +
      '<div class="kj3-share-side">' +
        '<h3>' + esc(T('分享这一局', 'Share this run')) + '</h3>' +
        '<p>' + esc(T('分享卡只含：结局、分数、名次、剧本、家世、build 标签、seed 与日期——不泄露你的逐笔过程、选择与文房细节。', 'The card contains only ending, score, rank, script, household, build tags, seed and date—no stroke-by-stroke process or choices.')) + '</p>' +
        (s.assistMark ? '<p class="kj3-share-note">' + esc(T('本局使用了稳写辅助：分享卡会如实标注“Assisted”，不扣分、不占优。', 'This run used steady assist: the card marks “Assisted” honestly; no penalty, no edge.')) + '</p>' : '') +
        (s.localOnly ? '<p class="kj3-share-note">' + esc(T('未提交线上金榜：分享卡不显示线上名次。', 'Not submitted online: the card shows no online rank.')) + '</p>' : '') +
        '<div class="kj3-share-text"><label class="kj3-field"><span>' + esc(T('分享文案（可复制）', 'Share text (copyable)')) + '</span><textarea id="kj3-share-text" class="kj3-textarea" rows="' + (lang === 'en' ? 6 : 5) + '" readonly>' + esc(s.text || '') + '</textarea></label></div>' +
        '<div class="kj3-share-actions">' +
          (s.dataUrl ? '<a class="kj3-btn kj3-btn--primary" id="kj3-share-download" href="' + esc(s.dataUrl) + '" download="' + esc(s.filename || 'keju-v3-ending.png') + '">' + esc(T('下载 PNG', 'Download PNG')) + '</a>' : '') +
          '<button type="button" class="kj3-btn kj3-btn--ghost" data-act="share-copy">' + esc(T('复制文案', 'Copy text')) + '</button>' +
          '<button type="button" class="kj3-btn kj3-btn--quiet" data-act="close-modal">' + esc(T('关闭', 'Close')) + '</button>' +
        '</div>' +
        '<p class="kj3-fine">' + esc(T('分享卡由本机 canvas 生成，无外部请求；长按图片或下载按钮保存。', 'Generated locally on canvas, no external requests; long-press the image or use download.')) + '</p>' +
      '</div>' +
      '</div>';
    return modalShell(ctx, inner, { title: T('结局分享卡', 'Share card'), kicker: T('不泄露过程 · 中英双语', 'No process detail · safe to share'), size: 'lg', cls: 'kj3-modal--share' });
  }

  function pauseModal(ctx) {
    var v = ctx.view || {};
    var inner = '<div class="kj3-pause">' +
      '<p class="kj3-pause-lead">' + esc(T('本局已自动保存到本机；刷新或关掉页面后可从标题页续玩。有效计时已暂停。', 'Your run is auto-saved locally; refresh or close and resume from the title screen. Active play time is paused.')) + '</p>' +
      '<div class="kj3-pause-grid">' +
        '<button type="button" class="kj3-btn kj3-btn--primary kj3-btn--xl" data-act="close-modal">' + esc(T('继续这一局', 'Resume run')) + ICON.arrow + '</button>' +
        '<button type="button" class="kj3-btn kj3-btn--ghost" data-act="open-help">' + esc(T('规则与口径', 'Rules & sources')) + '</button>' +
        '<button type="button" class="kj3-btn kj3-btn--ghost" data-act="open-settings">' + esc(T('设置', 'Settings')) + '</button>' +
        '<button type="button" class="kj3-btn kj3-btn--ghost" data-act="open-codex">' + esc(T('图鉴', 'Codex')) + '</button>' +
        '<button type="button" class="kj3-btn kj3-btn--ghost" data-act="open-leaderboard">' + esc(T('金榜', 'Golden List')) + '</button>' +
        '<button type="button" class="kj3-btn kj3-btn--ghost" data-act="open-tutorial">' + esc(T('重看教程', 'Replay tutorial')) + '</button>' +
        '<button type="button" class="kj3-btn kj3-btn--danger" data-act="abandon-run">' + esc(T('放弃本局', 'Abandon this run')) + '</button>' +
        '<button type="button" class="kj3-btn kj3-btn--quiet" data-act="pause-home">' + esc(T('回到标题（保留存档）', 'Back to title (keep save)')) + '</button>' +
      '</div>' +
      (v.stage ? '<p class="kj3-fine">' + esc(TV('当前：{s}', 'Now: {s}', { s: stageLabel(v) })) + '</p>' : '') +
      '</div>';
    return modalShell(ctx, inner, { title: T('暂停', 'Paused'), kicker: T('已自动保存 · Esc 继续', 'Auto-saved · Esc to resume'), size: 'sm', cls: 'kj3-modal--pause' });
  }

  function stageLabel(v) {
    var st = v.stage || '';
    var map = { prologue: ['序章', 'Prologue'], qualify: ['资格卷', 'Qualifying paper'], event: ['号舍事件/夜歇', 'Event / night rest'], paper: ['乡试主屏', 'Paper'], 'paper-end': ['收笔卷评', 'Paper closed'], 'session-end': ['交卷台', 'Submit desk'], shop: ['场间', 'Interlude'], 'gui-bang': ['桂榜', 'Gui Bang'], 'gui-bang-done': ['桂榜', 'Gui Bang'], 'next-gate': ['中举后抉择', 'After passing'], huishi: ['会试', 'Metropolitan'], dianshi: ['殿试', 'Palace'], ending: ['结局', 'Ending'] };
    var m = map[st] || [st, st];
    return T(m[0], m[1]);
  }
  UI.stageLabel = stageLabel;

  /* ======================================================================
   * 16. Dispatcher
   * ==================================================================== */
  UI.screen = function (ctx) {
    var ui = ctx.ui || {};
    if (ui.screen === 'title') return titleScreen(ctx);
    var v = ctx.view || {};
    if (v.stage === 'prologue') return prologueScreen(ctx);
    if (v.stage === 'qualify') return qualifyScreen(ctx);
    if (v.stage === 'event') return eventScreen(ctx);
    if (v.stage === 'paper') return paperScreen(ctx);
    if (v.stage === 'paper-end') return paperEndScreen(ctx);
    if (v.stage === 'session-end') return sessionEndScreen(ctx);
    if (v.stage === 'shop') return shopScreen(ctx);
    if (v.stage === 'gui-bang' || v.stage === 'gui-bang-done' || v.stage === 'next-gate') return guiBangScreen(ctx);
    if (v.stage === 'huishi') return huishiScreen(ctx);
    if (v.stage === 'dianshi') return dianshiScreen(ctx);
    if (v.stage === 'ending') return endingScreen(ctx);
    if (!v.stage && ui.prologue) return prologueScreen(ctx);
    return '<div class="kj3-screen kj3-screen--fallback">' + bgHTML(ctx) + topbar(ctx) + '<main id="kj3-main" class="kj3-fallback" tabindex="-1"><div class="kj3-sheet"><h1>' + esc(T('状态同步中…', 'Syncing state…')) + '</h1><p>' + esc(T('如果长时间停留在此，请刷新页面（进度已自动保存）。', 'If this persists, refresh the page (your run is auto-saved).')) + '</p><button type="button" class="kj3-btn kj3-btn--primary" data-act="go-title">' + esc(T('回到标题', 'Back to title')) + '</button></div></main></div>';
  };

  UI.modal = function (ctx) {
    var ui = ctx.ui || {};
    if (ui.confirm) return confirmModal(ctx);
    var m = ui.modal;
    if (!m) return '';
    var type = typeof m === 'string' ? m : m.type;
    if (type === 'settings') return settingsModal(ctx);
    if (type === 'help' || type === 'rules') return helpModal(ctx);
    if (type === 'tutorial') return tutorialModal(ctx);
    if (type === 'codex') return codexModal(ctx);
    if (type === 'leaderboard') return leaderboardModal(ctx);
    if (type === 'log') return logModal(ctx);
    if (type === 'relic') return relicModal(ctx);
    if (type === 'replay') return replayModal(ctx);
    if (type === 'share') return shareModal(ctx);
    if (type === 'pause') return pauseModal(ctx);
    if (type === 'review') {
      var rv = (ctx.ui && ctx.ui.modalArg) || (ctx.view && ctx.view.lastPaperResult) || (ctx.view && ctx.view.paper) || {};
      return modalShell(ctx, paperSummaryHTML(ctx, rv), { title: T('收笔 · 卷评与卷式', 'Closed · Reviews & patterns'), kicker: T('本卷已定稿；看卷评、卷式与场额影响', 'Paper closed; read reviews, patterns and quota impact'), size: 'lg', cls: 'kj3-modal--review' });
    }
    return '';
  };

  /** Persistent overlays rendered outside the modal root (busy veil only). */
  UI.overlay = function (ctx) {
    var ui = ctx.ui || {};
    return '<div class="kj3-busy" aria-hidden="true"' + (ui.busy ? '' : ' hidden') + '><span class="kj3-busy-dot"></span></div>';
  };

  UI.modalType = function (ui) {
    if (!ui) return null;
    if (ui.confirm) return 'confirm';
    if (!ui.modal) return null;
    return typeof ui.modal === 'string' ? ui.modal : ui.modal.type;
  };

  UI.FB = FB;
  UI.ICON = ICON;
  root.KJ3UI = UI;
  if (typeof module !== 'undefined' && module.exports) module.exports = UI;
})(typeof window !== 'undefined' ? window : globalThis);
