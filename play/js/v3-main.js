/* ============================================================================
 * 《科举模拟 / KEJU SIMULATOR》V3「灯下铸卷」— v3-main.js
 * Owner: ui-lead. Boot, state orchestration, engine adapter, actions, keyboard,
 * persistence, codex, tutorial, leaderboard, share card, audio cues.
 *
 * Rules do not live here: every number/state comes from `KJ3Engine.getView`.
 * A compact built-in mock engine (only when `?mock=1` or the real engine is
 * missing) follows the same public contract so the UI can be developed and
 * visually QA'd independently. The real engine always wins when present.
 * ========================================================================== */
(function (root) {
  'use strict';

  var UI = root.KJ3UI;
  if (!UI) { console.error('[KJ3App] v3-ui.js not loaded'); return; }
  var doc = root.document;

  /* ======================================================================
   * 1. Storage, misc helpers
   * ==================================================================== */
  var KEYS = {
    run: 'keju.v3.run',
    settings: 'keju.v3.settings',
    codex: 'keju.v3.codex',
    localBoard: 'keju.v3.board.v3',
    v2Board: 'keju.localBoard.v1',
    v2Last: 'keju.lastRun.v1'
  };
  function lsGet(key, fallback) {
    try { var raw = root.localStorage.getItem(key); if (raw == null) return fallback; return JSON.parse(raw); } catch (e) { return fallback; }
  }
  function lsSet(key, val) {
    try { root.localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
  }
  function lsDel(key) { try { root.localStorage.removeItem(key); } catch (e) { /* ignore */ } }
  function clone(o) { try { return JSON.parse(JSON.stringify(o)); } catch (e) { return o; } }
  function uid(prefix) {
    var rnd = '';
    try { var a = new Uint8Array(6); root.crypto.getRandomValues(a); for (var i = 0; i < a.length; i++) rnd += a[i].toString(16).padStart(2, '0'); } catch (e) { rnd = Math.random().toString(16).slice(2, 14); }
    return (prefix || 'run') + '-' + rnd;
  }
  function nowIso() { return new Date().toISOString(); }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function hashSeed(str) {
    var h = 2166136261 >>> 0;
    str = String(str == null ? '' : str);
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function rngFrom(seed) {
    var s = hashSeed(seed) || 1;
    return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }
  function data() { return root.KJ3Data || {}; }
  function asArray(v) {
    if (Array.isArray(v)) return v;
    if (v && typeof v === 'object') return Object.keys(v).map(function (k) { return v[k]; });
    return [];
  }
  function pickRelic(id) {
    var d = data();
    if (d.relicById && d.relicById[id]) return d.relicById[id];
    var arr = asArray(d.relics);
    for (var i = 0; i < arr.length; i++) if (arr[i] && arr[i].id === id) return arr[i];
    return null;
  }
  function pickExaminer(id) {
    var d = data();
    if (d.examinerById && d.examinerById[id]) return d.examinerById[id];
    var arr = asArray(d.examiners);
    for (var i = 0; i < arr.length; i++) if (arr[i] && arr[i].id === id) return arr[i];
    return null;
  }
  function linesFor(profileId) {
    var d = data();
    var p = d.profileById && d.profileById[profileId];
    if (p && p.line && p.line.juren != null) return p.line;
    return { juren: 660, huishi: 730, yijia: 800, zhuangyuan: 825 };
  }
  function endingLibrary() {
    var d = data();
    var out = {};
    asArray(d.endings).forEach(function (e) { if (e && e.id) out[e.id] = e; });
    return out;
  }
  var FALLBACK_ENDINGS = {
    'tongshi-fail': { name: { zh: '童试止步', en: 'Stopped at the Entry Gate' }, seal: '止', bonus: 10 },
    'kekao-fail': { name: { zh: '科考止步', en: 'Stopped at the Qualifying Test' }, seal: '止', bonus: 20 },
    'collapse-body': { name: { zh: '病倒号舍', en: 'Collapse in the Cell' }, seal: '病', bonus: 15 },
    'collapse-mind': { name: { zh: '心神耗尽', en: 'Mind Exhausted' }, seal: '心', bonus: 15 },
    'paper-unfinished': { name: { zh: '卷未完成', en: 'The Paper Stops Halfway' }, seal: '残', bonus: 25 },
    'xiangshi-fail': { name: { zh: '榜外 · 乡试落第', en: 'Outside the List' }, seal: '外', bonus: 40 },
    'juren-silence': { name: { zh: '举人 · 止步', en: 'Juren — Stopped' }, seal: '举', bonus: 65 },
    'huishi-fail': { name: { zh: '会试落第 · 仍是举人', en: 'Failed the Metropolitan — Still a Juren' }, seal: '举', bonus: 65 },
    'jinshi': { name: { zh: '进士', en: 'Jinshi' }, seal: '进', bonus: 85 },
    'yijia': { name: { zh: '一甲 · 榜眼/探花', en: 'First Class — Bangyan or Tanhua' }, seal: '一甲', bonus: 100 },
    'zhuangyuan': { name: { zh: '状元', en: 'Zhuangyuan' }, seal: '状元', bonus: 100 },
    'kechang-an': { name: { zh: '科场案 · 除名', en: 'Caught in an Examination Scandal' }, seal: '除', bonus: 0 }
  };
  var ENDING_LINES = {
    'ming-wanli': { juren: 660, huishi: 730, yijia: 800, zhuangyuan: 825 },
    'qing-qianlong-shandong': { juren: 690, huishi: 760, yijia: 810, zhuangyuan: 835 },
    'qing-daoguang-zhejiang': { juren: 730, huishi: 760, yijia: 810, zhuangyuan: 835 },
    'qing-qianlong-jiangnan': { juren: 745, huishi: 760, yijia: 810, zhuangyuan: 835 }
  };

  /* ======================================================================
   * 2. Settings / codex / local board
   * ==================================================================== */
  var DEFAULT_SETTINGS = {
    lang: null, sound: true, muted: false, volume: 0.7,
    assist: false, auto: false, wideWindow: false, slowPointer: false,
    reducedMotion: 'auto', showNow: true, colorblind: false,
    calibrationMs: 0, tutorialSeen: false, tutorialSkipped: false, nick: '', anon: false
  };
  function loadSettings() {
    var s = lsGet(KEYS.settings, null) || {};
    var out = {};
    Object.keys(DEFAULT_SETTINGS).forEach(function (k) { out[k] = s[k] !== undefined ? s[k] : DEFAULT_SETTINGS[k]; });
    return out;
  }
  function saveSettings() { lsSet(KEYS.settings, settings); }
  function loadCodex() {
    var c = lsGet(KEYS.codex, null) || {};
    return {
      relics: c.relics || {}, endings: c.endings || {}, reviews: c.reviews || {}, events: c.events || {},
      examiners: c.examiners || {}, patterns: c.patterns || {}, achievements: c.achievements || {}, runs: c.runs || 0
    };
  }
  function saveCodex() { lsSet(KEYS.codex, codex); }
  function loadLocalBoard() { var b = lsGet(KEYS.localBoard, []); return Array.isArray(b) ? b : []; }
  function saveLocalBoard() { lsSet(KEYS.localBoard, localBoard.slice(0, 200)); }
  function loadV2Archive() {
    var out = [];
    var lb = lsGet(KEYS.v2Board, null);
    if (Array.isArray(lb)) {
      lb.forEach(function (e) {
        if (e && typeof e === 'object') out.push({
          id: 'v2-' + (e.runId || e.id || out.length), name: e.name || (settings.lang === 'en' ? 'Anonymous Candidate' : '匿名考生'),
          score: Number(e.score) || 0, ending: e.ending || 'xiangshi-fail', profile: e.profile || e.profileId || '', family: e.family || e.familyId || '', lang: e.lang || 'zh', createdAt: e.createdAt || e.at || '', rank: e.rank, source: 'v2'
        });
      });
    }
    var last = lsGet(KEYS.v2Last, null);
    if (last && last.end && (!lb || !lb.length)) {
      var e2 = last.end;
      out.push({ id: 'v2-last', name: e2.name || (settings.lang === 'en' ? 'Anonymous Candidate' : '匿名考生'), score: Number(e2.score) || 0, ending: e2.ending || 'xiangshi-fail', profile: e2.profileId || e2.profile || '', family: e2.familyId || e2.family || '', lang: e2.lang || 'zh', createdAt: last.savedAt ? new Date(last.savedAt).toISOString() : '', source: 'v2' });
    }
    out.sort(function (a, b) { return b.score - a.score; });
    out.forEach(function (e, i) { e.rank = i + 1; });
    return out.slice(0, 50);
  }

  var settings = loadSettings();
  var codex = loadCodex();
  var localBoard = loadLocalBoard();
  var v2Archive = loadV2Archive();
  var savedRun = loadSavedRun();

  function loadSavedRun() {
    var raw = lsGet(KEYS.run, null);
    if (!raw || !raw.state || typeof raw.state !== 'string') return null;
    return raw;
  }

  /* ======================================================================
   * 3. Built-in mock engine (same contract as KJ3Engine; only for ?mock=1 / dev)
   * ==================================================================== */
  function createMockEngine() {
    var M = {};
    var BONUS = { 'tongshi-fail': 10, 'kekao-fail': 20, 'collapse-body': 15, 'collapse-mind': 15, 'paper-unfinished': 25, 'xiangshi-fail': 40, 'juren-silence': 65, 'huishi-fail': 65, jinshi: 85, yijia: 100, zhuangyuan: 100 };
    var QUOTAS = [1800, 2400, 3000];
    var BAG_GONG = { break: 1, damage: 3, hold: 10, success: 11, great: 5 };
    var BAG_XING = { break: 2, damage: 5, hold: 3, success: 13, great: 7 };
    var BAG_WIN = { break: 0, damage: 4, hold: 8, success: 12, great: 6 };
    var REVIEWS = [
      { id: 'gongzheng', name: { zh: '工整', en: 'Neat' }, pool: 'positive', type: 'flat', value: 60, summary: { zh: '卷面工整：卷值 +60。', en: 'Neat copy: value +60.' }, rules: { zh: '收笔时卷值 +60（固定加值，不吃倍率）。', en: 'At paper end, value +60 (flat).' } },
      { id: 'qiyun', name: { zh: '气韵', en: 'Spirit' }, pool: 'positive', type: 'flat', value: 80, summary: { zh: '气韵生动：卷值 +80。', en: 'Spirited: value +80.' }, rules: { zh: '收笔时卷值 +80。', en: 'At paper end, value +80.' } },
      { id: 'dianzhong', name: { zh: '典重', en: 'Weighty' }, pool: 'positive', type: 'mult', value: 0.08, summary: { zh: '典重：卷值 ×1.08。', en: 'Weighty: value ×1.08.' }, rules: { zh: '收笔时卷值 ×1.08（小倍率，合计 ≤+20%）。', en: 'At paper end, value ×1.08 (small mult, cap +20%).' } },
      { id: 'qijue', name: { zh: '奇崛', en: 'Bold' }, pool: 'double', type: 'double', value: 0.1, summary: { zh: '奇崛：神来更值，破卷更险（近似）。', en: 'Bold: inspired worth more, ruin riskier (approx).' }, rules: { zh: '卷值 +10%；破卷权重 +1（近似）。', en: 'Value +10%; break +1 slip (approx).' } },
      { id: 'kuse', name: { zh: '枯涩', en: 'Dry' }, pool: 'negative', type: 'negative', value: -0.08, summary: { zh: '枯涩：卷值 −8%。', en: 'Dry: value −8%.' }, rules: { zh: '收笔时卷值 ×0.92。', en: 'At paper end, value ×0.92.' } },
      { id: 'fuhua', name: { zh: '浮华', en: 'Showy' }, pool: 'negative', type: 'negative', value: -0.1, summary: { zh: '浮华：卷值 −10%。', en: 'Showy: value −10%.' }, rules: { zh: '收笔时卷值 ×0.90。', en: 'At paper end, value ×0.90.' } }
    ];
    function catalogCodex() {
      var out = {};
      REVIEWS.forEach(function (r) { out[r.id] = r; });
      asArray(data().reviews).forEach(function (r) { if (r && r.id) out[r.id] = r; });
      return out;
    }
    function relicPool() {
      var d = data();
      var arr = asArray(d.relics);
      if (arr.length) return arr;
      return [
        { id: 'songyan-mo', name: { zh: '松烟墨', en: 'Pine-Soot Ink' }, rarity: 'common', kind: '文房', slot: 'main', cost: 8, summary: { zh: '佳笔签 +2 张', en: 'Success +2' }, rules: { zh: '常规/工笔/行笔签袋 佳笔 +2；文思窗口不生效。', en: 'Normal bags: success +2; not in surge.' }, example: { zh: '原 12/30 → 14/32，佳笔 40%→43.8%。', en: '12/30 → 14/32, 40%→43.8%.' }, tags: ['签袋', '工笔'], icon: 'assets/art/v3/relics/songyan-mo.svg', history: { label: '合理推演' } },
        { id: 'youzhi', name: { zh: '油纸', en: 'Oiled Paper' }, rarity: 'common', kind: '护身', slot: 'main', cost: 8, summary: { zh: '每场首次雨漏/污卷无效', en: 'First leak/blot each session void' }, rules: { zh: '每场 1 次：本场首次卷面受损自动无效。', en: 'Once per session: first paper damage is void.' }, tags: ['护卷'], icon: 'assets/art/v3/relics/youzhi.svg', history: { label: '有据' } },
        { id: 'beiyong-zhu', name: { zh: '备用烛', en: 'Spare Candle' }, rarity: 'common', kind: '护身', slot: 'main', cost: 9, summary: { zh: '灯温首次低于 30 自动 +25', en: 'First lamp <30: +25' }, rules: { zh: '每场 1 次：灯温首次降至 <30 时自动 +25。', en: 'Once per session: first lamp drop below 30 gives +25.' }, tags: ['灯温'], icon: 'assets/art/v3/relics/beiyong-zhu.svg', history: { label: '有据' } },
        { id: 'haoshe-deng', name: { zh: '号舍灯', en: 'Cell Lamp' }, rarity: 'common', kind: '文房', slot: 'main', cost: 8, summary: { zh: '每卷起手灯温 +8', en: 'Lamp +8 at paper start' }, rules: { zh: '每卷第一笔前灯温 +8（上限 100）。', en: 'Before stroke 1 of each paper, lamp +8 (max 100).' }, tags: ['灯温'], icon: 'assets/art/v3/relics/haoshe-deng.svg', history: { label: '有据' } },
        { id: 'jiu-bi', name: { zh: '旧笔', en: 'Worn Brush' }, rarity: 'common', kind: '文房', slot: 'main', cost: 9, summary: { zh: '败笔后下一笔佳笔签 +3', en: 'After a flaw, next success +3' }, rules: { zh: '每卷 1 次：首次败笔后，下一笔佳笔签 +3。', en: 'Once per paper: after first flaw, next stroke success +3.' }, tags: ['工笔', '签袋'], icon: 'assets/art/v3/relics/jiu-bi.svg', history: { label: '合理推演' } },
        { id: 'sujian', name: { zh: '素笺', en: 'Plain Slip' }, rarity: 'common', kind: '文房', slot: 'main', cost: 8, summary: { zh: '每卷首次平笔文思额外 +2', en: 'First plain: inspiration +2 extra' }, rules: { zh: '每卷 1 次：非窗口期首次平笔额外 +2 文思。', en: 'Once per paper: first plain outside surge gives +2 extra inspiration.' }, tags: ['平笔', '文思'], icon: 'assets/art/v3/relics/sujian.svg', history: { label: '合理推演' } },
        { id: 'tong-zhenzhi', name: { zh: '铜镇纸', en: 'Brass Paperweight' }, rarity: 'common', kind: '文房', slot: 'main', cost: 8, summary: { zh: '平笔时卷值 +10%（每卷最多 3 次）', en: 'Plain: value +10% (max 3/paper)' }, rules: { zh: '每次平笔计 1 次加算 +10%，每卷最多 3 次。', en: 'Each plain gives +10%; up to 3 per paper.' }, tags: ['平笔'], icon: 'assets/art/v3/relics/tong-zhenzhi.svg', history: { label: '合理推演' } },
        { id: 'jiuzhan', name: { zh: '旧毡', en: 'Old Felt' }, rarity: 'fine', kind: '护身', slot: 'main', cost: 18, summary: { zh: '每场首次破卷改为败笔', en: 'First break each session → flaw' }, rules: { zh: '每场 1 次：本场首次破卷改为败笔（不毁卷）。', en: 'Once per session: first break becomes a flaw.' }, tags: ['护卷'], icon: 'assets/art/v3/relics/jiuzhan.svg', history: { label: '合理推演' } },
        { id: 'zhusilan', name: { zh: '朱丝栏格纸', en: 'Red-Ruled Grid Paper' }, rarity: 'fine', kind: '文房', slot: 'main', cost: 16, summary: { zh: '每卷起手记 1 次佳笔（卷阶 +1）', en: 'Paper starts with 1 success (+1 tier)' }, rules: { zh: '每卷第一笔前记 1 次佳笔：卷阶 +1、卷值 ×1.5。', en: 'Before stroke 1: +1 success; tier +1, value ×1.5.' }, tags: ['工笔', '起手'], icon: 'assets/art/v3/relics/zhusilan.svg', history: { label: '有据' } },
        { id: 'hu-bi', name: { zh: '湖笔', en: 'Huzhou Brush' }, rarity: 'fine', kind: '文房', slot: 'main', cost: 18, summary: { zh: '行笔卷中，神来之笔签 +2', en: 'Bold paper: inspired +2' }, rules: { zh: '仅行笔卷普通落笔：神来之笔 +2；文思窗口不生效。', en: 'Bold ordinary strokes only: inspired +2; not in surge.' }, tags: ['行笔'], icon: 'assets/art/v3/relics/hu-bi.svg', history: { label: '有据' } },
        { id: 'youyan-mo', name: { zh: '油烟墨', en: 'Lampblack Ink' }, rarity: 'fine', kind: '文房', slot: 'main', cost: 18, summary: { zh: '佳笔 +1、神来之笔 +1', en: 'Success +1, inspired +1' }, rules: { zh: '常规/工笔/行笔签袋 佳 +1、神 +1；文思窗口不生效。', en: 'Normal bags: success +1, inspired +1; not in surge.' }, tags: ['签袋'], icon: 'assets/art/v3/relics/youyan-mo.svg', history: { label: '有据' } },
        { id: 'ningshen-xiang', name: { zh: '凝神香', en: 'Calming Incense' }, rarity: 'rare', kind: '文房', slot: 'main', cost: 30, summary: { zh: '文思窗口 +1 助笔；窗口内神签 +2', en: 'Surge +1 stroke; inspired +2 in surge' }, rules: { zh: '文思窗口 3→4 助笔；窗口内神来之笔 +2。', en: 'Surge 3→4 strokes; inspired +2 inside window.' }, tags: ['文思'], icon: 'assets/art/v3/relics/ningshen-xiang.svg', history: { label: '合理推演' } },
        { id: 'shangshang-qian', name: { zh: '上上签', en: 'Lucky Slip' }, rarity: 'rare', kind: '文房', slot: 'main', cost: 30, summary: { zh: '每卷首笔不抽破/败', en: 'First stroke: no ruin/flaw' }, rules: { zh: '每卷第一笔普通落笔：破/败改为平笔。', en: 'First ordinary stroke each paper: ruin/flaw → plain.' }, tags: ['起手', '签袋'], icon: 'assets/art/v3/relics/shangshang-qian.svg', history: { label: '合理推演' } },
        { id: 'muqin-jiashu', name: { zh: '母亲家书', en: "Mother's Letter" }, rarity: 'common', kind: '传家宝', slot: 'main', cost: null, summary: { zh: '每场结束心神 +6', en: 'Session end: mind +6' }, rules: { zh: '每场结束心神 +6；未用禁物再 +2 文思。', en: 'Session end: mind +6; no forbidden → inspiration +2.' }, tags: ['护心'], icon: 'assets/art/v3/relics/muqin-jiashu.svg', history: { label: '合理推演' } },
        { id: 'shichuan-piyu', name: { zh: '师传批语', en: "Teacher's Marginalia" }, rarity: 'fine', kind: '传家宝', slot: 'main', cost: null, summary: { zh: '文思窗口 +1 助笔（3→4）', en: 'Surge +1 stroke (3→4)' }, rules: { zh: '文思泉涌窗口由 3 助笔增至 4。', en: 'Surge window 3→4 strokes.' }, tags: ['文思'], icon: 'assets/art/v3/relics/shichuan-piyu.svg', history: { label: '合理推演' } },
        { id: 'jiachuan-duanyan', name: { zh: '家传端砚', en: 'Heirloom Duan Inkstone' }, rarity: 'rare', kind: '传家宝', slot: 'main', cost: null, summary: { zh: '书写判定“神来”时，倍率 2.5→2.8', en: 'Perfect r 2.5→2.8' }, rules: { zh: '文思窗口内神来：r +0.3（2.5→2.8）；R_ws 上限 +0.2。', en: 'Surge perfect: r +0.3 (2.5→2.8); R_ws cap +0.2.' }, tags: ['文思', '反应'], icon: 'assets/art/v3/relics/jiachuan-duanyan.svg', history: { label: '有据' } },
        { id: 'tong-shoulu', name: { zh: '铜手炉', en: 'Brass Hand Warmer' }, rarity: 'fine', kind: '护身', slot: 'main', cost: 18, summary: { zh: '每卷起手灯温 +6；夜凉负面减半', en: 'Paper start lamp +6; cold halved' }, rules: { zh: '每卷第一笔前灯温 +6；夜凉类事件负面减半。', en: 'Lamp +6 at paper start; cold-event penalties halved.' }, tags: ['灯温'], icon: 'assets/art/v3/relics/tong-shoulu.svg', history: { label: '合理推演' } },
        { id: 'anshen-xiang', name: { zh: '安神香', en: 'Soothing Incense' }, rarity: 'consumable', kind: '消耗品', slot: 'consumable', cost: 8, summary: { zh: '使用：心神 +12', en: 'Use: mind +12' }, rules: { zh: '使用后心神 +12（上限 100）。', en: 'Restores 12 mind (max 100).' }, tags: ['消耗'], icon: 'assets/art/v3/relics/anshen-xiang.svg', history: { label: '合理推演' } },
        { id: 'dingshen-wan', name: { zh: '定神丸', en: 'Calming Pill' }, rarity: 'consumable', kind: '消耗品', slot: 'consumable', cost: 8, summary: { zh: '使用：心神 +10、体力 +6', en: 'Use: mind +10, body +6' }, rules: { zh: '使用后心神 +10、体力 +6。', en: 'Restores 10 mind and 6 body.' }, tags: ['消耗'], icon: 'assets/art/v3/relics/dingshen-wan.svg', history: { label: '合理推演' } }
      ];
    }
    var EVENT_POOL = [
      { id: 'fati', name: { zh: '发题', en: 'The Prompt' }, when: 'fixed', label: '有据', text: { zh: '号军把题纸贴在号舍门口。九天的第一道题，此刻才真正落到你眼前。', en: 'A guard pastes the prompt sheet at the cell door. On day one of nine, the first question finally lands before you.' }, canSkip: false, options: [
        { id: 'a', label: { zh: '稳心审题', en: 'Read it calmly' }, preview: { zh: '心神 +3', en: 'Mind +3' }, effects: { mind: 3 } },
        { id: 'b', label: { zh: '默记题旨', en: 'Commit it to memory' }, preview: { zh: '文思 +2 · 体力 −2', en: 'Inspiration +2 · Body −2' }, effects: { wensi: 2, body: -2 } },
        { id: 'c', label: { zh: '闭目深呼吸', en: 'Breathe' }, preview: { zh: '心神 +2 · 灯温 +3', en: 'Mind +2 · Lamp +3' }, effects: { mind: 2, heat: 3 } }
      ], history: { label: '有据', note: { zh: '发题、贴题纸于号舍门口有据；选项与数值为游戏化。', en: 'Posting prompt sheets at cell doors is documented; options and values are game conventions.' } } },
      { id: 'walu', name: { zh: '瓦漏夜雨', en: 'Rain Through the Tiles' }, when: 'random', label: '有据', text: { zh: '雨脚忽然密了，瓦缝里滴下一线水，正落在卷案边。', en: 'The rain thickens; a thread of water slips through the tiles and lands beside your desk.' }, canSkip: true, options: [
        { id: 'a', label: { zh: '挪卷避雨', en: 'Move the paper' }, preview: { zh: '体力 −3 · 灯温 −4', en: 'Body −3 · Lamp −4' }, effects: { body: -3, heat: -4 } },
        { id: 'b', label: { zh: '以油纸护卷', en: 'Shield it with oiled paper' }, preview: { zh: '银两 −1 · 心神 +2', en: 'Silver −1 · Mind +2' }, effects: { silver: -1, mind: 2 } },
        { id: 'c', label: { zh: '硬扛', en: 'Endure it' }, preview: { zh: '灯温 −8 · 心神 −1', en: 'Lamp −8 · Mind −1' }, effects: { heat: -8, mind: -1 } }
      ], history: { label: '合理推演', note: { zh: '瓦漏与油纸护卷有据；数值为游戏化。', en: 'Leaky cells and oiled-paper covers are documented; values are game conventions.' } } },
      { id: 'yeliang', name: { zh: '夜凉风寒', en: 'A Cold Night' }, when: 'random', label: '合理推演', text: { zh: '夜里起了风，号舍的薄板挡不住凉意。', en: 'Wind rises in the night; the thin boards of the cell do not hold it off.' }, canSkip: true, options: [
        { id: 'a', label: { zh: '裹紧旧衣', en: 'Wrap up' }, preview: { zh: '体力 −4', en: 'Body −4' }, effects: { body: -4 } },
        { id: 'b', label: { zh: '热茶暖手', en: 'Hot tea' }, preview: { zh: '银两 −1 · 体力 +5 · 心神 +2', en: 'Silver −1 · Body +5 · Mind +2' }, effects: { silver: -1, body: 5, mind: 2 } },
        { id: 'c', label: { zh: '咬牙硬撑', en: 'Grit your teeth' }, preview: { zh: '体力 −7 · 心神 −3', en: 'Body −7 · Mind −3' }, effects: { body: -7, mind: -3 } }
      ], history: { label: '合理推演', note: { zh: '秋凉与号舍薄板有据；数值为游戏化。', en: 'Autumn cold and thin cell boards are documented; values are game conventions.' } } },
      { id: 'xunchang', name: { zh: '巡场', en: 'The Patrol Passes' }, when: 'fixed', label: '有据', text: { zh: '号军与巡场由号巷那头过来。号舍里不许交谈，也不许替人代笔。', en: 'Guards and patrols come down the lane. No talking in the cells, and no writing for another.' }, canSkip: true, options: [
        { id: 'a', label: { zh: '停笔端坐', en: 'Stop and sit upright' }, preview: { zh: '灯温 −4 · 心神 +2', en: 'Lamp −4 · Mind +2' }, effects: { heat: -4, mind: 2 } },
        { id: 'b', label: { zh: '偷写不停', en: 'Keep writing' }, preview: { zh: '文思 +3 · 心神 −4', en: 'Inspiration +3 · Mind −4' }, effects: { wensi: 3, mind: -4 }, risky: true },
        { id: 'c', label: { zh: '闭目养神', en: 'Rest your eyes' }, preview: { zh: '心神 +3', en: 'Mind +3' }, effects: { mind: 3 } }
      ], history: { label: '有据', note: { zh: '巡场与号舍规约有据（林则徐规约）；选项与数值为游戏化。', en: 'Patrols and cell rules are documented (Lin Zexu’s regulations); options and values are game conventions.' } } },
      { id: 'linhao', name: { zh: '邻号病倒', en: 'A Neighbour Falls Ill' }, when: 'random', label: '有据', text: { zh: '隔壁传来压抑的咳嗽声，随后是低低的呻吟。号舍里不许交谈。', en: 'A stifled cough comes through the boards, then a low moan. Talking is forbidden in the cells.' }, canSkip: true, options: [
        { id: 'a', label: { zh: '分药相助', en: 'Share a remedy' }, preview: { zh: '银两 −1 · 心神 +5 · 体力 −2', en: 'Silver −1 · Mind +5 · Body −2' }, effects: { silver: -1, mind: 5, body: -2 } },
        { id: 'b', label: { zh: '唤差役', en: 'Call the guard' }, preview: { zh: '体力 −2 · 心神 +3', en: 'Body −2 · Mind +3' }, effects: { body: -2, mind: 3 } },
        { id: 'c', label: { zh: '闭门不理', en: 'Shut it out' }, preview: { zh: '心神 −4', en: 'Mind −4' }, effects: { mind: -4 } }
      ], history: { label: '有据', note: { zh: '道光二年“士子病者数人，于今晨扶出”有据；邻号互助为合理推演。', en: 'The 1822 diary records candidates taken ill and helped out; neighbourly help is a reasoned reconstruction.' } } },
      { id: 'zhongqiu', name: { zh: '中秋加饼', en: 'Mid-Autumn Cakes' }, when: 'fixed', label: '有据', text: { zh: '号军送来月饼四枚。中秋在号舍里过，月亮在墙外。', en: 'A guard brings four mooncakes. Mid-Autumn falls inside the cell; the moon stays beyond the wall.' }, canSkip: true, options: [
        { id: 'a', label: { zh: '望月舒怀', en: 'Look at the moon' }, preview: { zh: '心神 +8', en: 'Mind +8' }, effects: { mind: 8 } },
        { id: 'b', label: { zh: '加餐一顿', en: 'Eat well' }, preview: { zh: '银两 −1 · 体力 +6 · 心神 +3', en: 'Silver −1 · Body +6 · Mind +3' }, effects: { silver: -1, body: 6, mind: 3 } },
        { id: 'c', label: { zh: '苦读不辍', en: 'Keep studying' }, preview: { zh: '文思 +2 · 体力 −3', en: 'Inspiration +2 · Body −3' }, effects: { wensi: 2, body: -3 } }
      ], history: { label: '有据', note: { zh: '1822 年中秋号舍发月饼四枚（《壬午日记》）；数值为游戏化。', en: 'In 1822 each cell received four mooncakes (Lin Zexu’s diary); values are game conventions.' } } },
      { id: 'jiashu', name: { zh: '家书', en: 'A Letter from Home' }, when: 'random', label: '合理推演', text: { zh: '号军递来一封家书，封口还带着路上的潮气。', en: 'A guard hands you a letter from home; the seal still carries the damp of the road.' }, canSkip: true, options: [
        { id: 'a', label: { zh: '展信细读', en: 'Read it slowly' }, preview: { zh: '心神 +8 · 体力 +2', en: 'Mind +8 · Body +2' }, effects: { mind: 8, body: 2 } },
        { id: 'b', label: { zh: '焚信专注', en: 'Burn it and focus' }, preview: { zh: '文思 +3 · 心神 −3', en: 'Inspiration +3 · Mind −3' }, effects: { wensi: 3, mind: -3 } },
        { id: 'c', label: { zh: '置诸一旁', en: 'Set it aside' }, preview: { zh: '心神 −2', en: 'Mind −2' }, effects: { mind: -2 } }
      ], history: { label: '合理推演', note: { zh: '家书/送考为科举常态；数值为游戏化。', en: 'Letters home and seeing candidates off were common; values are game conventions.' } } }
    ];
    function nightPool() {
      var d = data();
      var nc = asArray(d.nightChoices);
      if (nc.length) {
        return nc.map(function (x) {
          var fx = {};
          if (x.id === 'sleep') fx = { body: 10, mind: 8 };
          else if (x.id === 'read') fx = { body: 6, mind: 4, wensi: 2 };
          else if (x.id === 'review') fx = { body: 4, mind: 2 };
          else if (x.id === 'burn') fx = { body: -8, mind: -6, wensi: 4 };
          return { id: x.id, label: x.name, preview: x.preview || { zh: '', en: '' }, summary: x.summary || '', effects: fx, icon: x.icon };
        });
      }
      return [
        { id: 'sleep', label: { zh: '安睡', en: 'Sleep' }, preview: { zh: '体力 +10 · 心神 +8', en: 'Body +10 · Mind +8' }, effects: { body: 10, mind: 8 } },
        { id: 'read', label: { zh: '研墨', en: 'Grind ink' }, preview: { zh: '体力 +6 · 心神 +4 · 文思 +2', en: 'Body +6 · Mind +4 · Inspiration +2' }, effects: { body: 6, mind: 4, wensi: 2 } },
        { id: 'review', label: { zh: '批卷', en: 'Review papers' }, preview: { zh: '体力 +4 · 心神 +2', en: 'Body +4 · Mind +2' }, effects: { body: 4, mind: 2 } },
        { id: 'burn', label: { zh: '通宵', en: 'All-nighter' }, preview: { zh: '体力 −8 · 心神 −6 · 文思 +4', en: 'Body −8 · Mind −6 · Inspiration +4' }, effects: { body: -8, mind: -6, wensi: 4 } }
      ];
    }
    var SLIP = { break: '破卷', damage: '败笔', hold: '平笔', success: '佳笔', great: '神来之笔' };

    function mkRun(opts) {
      opts = opts || {};
      var pid = opts.profileId || null, fid = opts.familyId || null;
      var seed = opts.seed != null ? String(opts.seed) : String(Math.floor(100000 + Math.random() * 899999));
      var base = { version: 3, mock: true, runId: uid('mock'), seed: seed, lang: opts.lang === 'en' ? 'en' : 'zh', assist: !!opts.assist, tutorial: !!opts.tutorial, startedAt: Date.now(), lastAt: Date.now(), elapsedMs: 0 };
      var state = Object.assign({}, base, {
        stage: 'prologue', prologueStep: pid && fid ? 'starter' : 'profile', profileId: pid, familyId: fid, starterId: null,
        starterChoices: [], rerollsLeft: 1, fixedRelicId: null, familyRelicId: null, consumables: [],
        session: 1, day: 1, paperIndex: 1, quota: QUOTAS[0], shortfalls: 0,
        resources: { heat: 100, body: 76, mind: 76, silver: 6, wensi: 0, suspicion: 0 },
        relics: [], paper: null, sessionPapers: [], allPapers: [], signatureId: null, burnUsed: false,
        examinerId: 'kuanhou', environmentId: 'env-rain',
        event: null, night: null, shop: null, guiBang: null, nextGate: null, huishi: null, dianshi: null,
        ending: null, breakdown: null, score: null, P: null,
        lastStroke: null, lastPaperResult: null, sessionResult: null,
        wensi: { value: 0, threshold: 10, active: false, windowLeft: 0, windowTotal: 3, rSum: 0, combo: 0, perfectCount: 0, windowsUsed: 0 },
        stats: { strokes: 0, normalStrokes: 0, windowStrokes: 0, breaks: 0, damages: 0, holds: 0, successes: 0, greats: 0, destroyed: 0, reactions: {}, windowRws: [], candles: 0, silverSpent: 0, silverEarned: 0, shortfalls: 0, events: 0, perfectWindows: 0 },
        log: [], rng: 0, flags: {},
        pending: null
      });
      state.rng = hashSeed(seed);
      if (pid && fid) { state.prologueStep = 'starter'; prepStarter(state); }
      return state;
    }
    function rnd(s) { s.rng = (Math.imul(s.rng || 1, 1664525) + 1013904223) >>> 0; return s.rng / 4294967296; }
    function rint(s, n) { return Math.floor(rnd(s) * n); }
    function startOfAction(s) { var now = Date.now(); var dt = Math.min(120000, Math.max(0, now - (s.lastAt || now))); s.elapsedMs = (s.elapsedMs || 0) + dt; s.lastAt = now; }
    function log(s, text, type) { s.log.push({ t: Date.now(), type: type || 'info', text: text }); if (s.log.length > 500) s.log = s.log.slice(-500); }
    function relicList() { return relicPool(); }
    function starterChoicesFor(s) {
      var d = data();
      var all = asArray(d.relics);
      var pool = [];
      if (all.length) {
        var st = d.starter || {};
        var ids = Array.isArray(st.poolIds) && st.poolIds.length ? st.poolIds : all.filter(function (r) { return r.starterEligible; }).map(function (r) { return r.id; });
        var guar = st.guaranteeRelics || ['youzhi', 'beiyong-zhu', 'haoshe-deng', 'jiu-bi', 'sujian'];
        pool = ids.map(function (id) { return pickRelic(id); }).filter(Boolean);
        if (!pool.length) pool = all.filter(function (r) { return r.starterEligible; });
        if (!pool.length) pool = all.filter(function (r) { return r.rarity === 'common' || r.rarity === 'fine'; });
        var g = pool.filter(function (r) { return guar.indexOf(r.id) >= 0; });
        var rest = pool.filter(function (r) { return guar.indexOf(r.id) < 0; });
        var out = [];
        if (g.length) out.push(g[rint(s, g.length)]);
        while (out.length < 3 && rest.length) { var i = rint(s, rest.length); out.push(rest.splice(i, 1)[0]); }
        while (out.length < 3 && g.length) { var j = rint(s, g.length); if (out.indexOf(g[j]) < 0) out.push(g[j]); }
        return out.slice(0, 3);
      }
      var mockPool = relicList().filter(function (r) { return r.starterEligible || ['youzhi', 'beiyong-zhu', 'haoshe-deng', 'songyan-mo', 'jiu-bi', 'sujian', 'tong-zhenzhi'].indexOf(r.id) >= 0; });
      var chosen = [];
      var guarM = ['youzhi', 'beiyong-zhu', 'haoshe-deng', 'jiu-bi', 'sujian'];
      var gM = mockPool.filter(function (r) { return guarM.indexOf(r.id) >= 0; });
      if (gM.length) chosen.push(gM[rint(s, gM.length)]);
      var restM = mockPool.filter(function (r) { return chosen.indexOf(r) < 0; });
      while (chosen.length < 3 && restM.length) { chosen.push(restM.splice(rint(s, restM.length), 1)[0]); }
      return chosen;
    }
    function prepStarter(s) {
      s.starterChoices = starterChoicesFor(s).map(function (r) { return r.id; });
    }
    function findRelic(s, id) { for (var i = 0; i < s.relics.length; i++) if (s.relics[i] && s.relics[i].id === id) return s.relics[i]; return null; }
    function hasRelic(s, id) { return !!findRelic(s, id); }
    function addRelic(s, relic) {
      if (!relic) return true;
      if (relic.slot === 'consumable' || relic.rarity === 'consumable') {
        for (var i = 0; i < s.relics.length; i++) if (s.relics[i].id === relic.id) { s.relics[i].count = (s.relics[i].count || 1) + 1; return true; }
        s.relics.push({ id: relic.id, count: 1, slot: 'consumable' });
        return true;
      }
      if (hasRelic(s, relic.id)) { s.resources.silver += 3; return true; }
      if (s.relics.filter(function (r) { return r.slot !== 'consumable'; }).length >= 6) return false;
      s.relics.push({ id: relic.id, slot: 'main' });
      return true;
    }
    function relicDef(s, id) { return pickRelic(id) || null; }
    function relicIds(s) { return s.relics.filter(function (r) { return r.slot !== 'consumable'; }).map(function (r) { return r.id; }); }
    function has(s, id) { return relicIds(s).indexOf(id) >= 0; }
    function consumableCount(s, id) { var r = findRelic(s, id); return r ? (r.count || 0) : 0; }
    function bagFor(s, posture, opts) {
      opts = opts || {};
      var bag = Object.assign({}, posture === 'xing' ? BAG_XING : BAG_GONG);
      if (opts.window) bag = Object.assign({}, BAG_WIN);
      var tier = opts.tier || 0;
      var steps = Math.min(8, Math.floor(tier / 4));
      bag.break = (bag.break || 0) + steps;
      bag.success = Math.max(0, (bag.success || 0) - steps);
      var heat = s.resources.heat;
      if (opts.window) {
        if (has(s, 'ningshen-xiang')) bag.great += 2;
      } else {
        if (has(s, 'songyan-mo')) bag.success += 2;
        if (has(s, 'youyan-mo')) { bag.success += 1; bag.great += 1; }
        if (has(s, 'jiu-bi') && s.flags.jiubiNext) bag.success += 3;
        if (has(s, 'hu-bi') && posture === 'xing') bag.great += 2;
      }
      if (heat >= 80) { bag.great += 1; bag.hold = Math.max(0, bag.hold - 1); }
      if (heat < 30) { bag.break += 1; bag.success = Math.max(0, bag.success - 1); }
      if (heat < 15) { bag.break += 2; bag.success = Math.max(0, bag.success - 2); }
      return bag;
    }
    function bagTotal(bag) { return ['break', 'damage', 'hold', 'success', 'great'].reduce(function (a, k) { return a + (bag[k] || 0); }, 0); }
    function oddsOf(bag) {
      var t = bagTotal(bag) || 1;
      return { break: (bag.break || 0) / t, damage: (bag.damage || 0) / t, hold: (bag.hold || 0) / t, success: (bag.success || 0) / t, great: (bag.great || 0) / t, total: t };
    }
    function windowBagFor(s) { return bagFor(s, (s.paper && s.paper.posture) || 'gong', { window: true }); }
    function computeTier(p) { return clamp((p.successes || 0) + 2 * (p.greats || 0) - (p.damages || 0), 0, 30); }
    function rwsOf(s) {
      var sum = s.wensi.rSum || 0;
      var capAdd = has(s, 'jiachuan-duanyan') ? 0.2 : 0;
      return clamp(1 + 0.25 * sum, 0.6, 1.75 + capAdd);
    }
    function computeValue(s, p) {
      if (p.destroyed) return 0;
      var base = 160 * Math.pow(1.5, p.successes || 0) * Math.pow(2.5, p.greats || 0) * Math.pow(2 / 3, p.damages || 0);
      var mult = 1;
      var value = base * mult * rwsOf(s);
      value += (p.holds || 0) * 4;
      // relic: 铜镇纸
      if (has(s, 'tong-zhenzhi')) value += Math.min(3, p.holds || 0) * 0.1 * value * 0.5;
      value = Math.round(value);
      return capValue(value, p);
    }
    function capValue(v, p) {
      var soft = 4000, hard = 6000;
      if (v > soft) v = Math.round(soft + (v - soft) * 0.5);
      v = Math.min(hard, v);
      if (p && p.flat) v = Math.round(v + p.flat);
      return Math.min(hard, v);
    }
    function applyResources(s, fx) {
      var r = s.resources;
      Object.keys(fx || {}).forEach(function (k) {
        if (k === 'heat') r.heat = clamp(r.heat + fx[k], 0, 100);
        else if (k === 'body') r.body = clamp(r.body + fx[k], 0, 100);
        else if (k === 'mind') r.mind = clamp(r.mind + fx[k], 0, 100);
        else if (k === 'silver') r.silver = Math.max(0, r.silver + fx[k]);
        else if (k === 'wensi') r.wensi = clamp(r.wensi + fx[k], 0, 10);
        else if (k === 'suspicion') r.suspicion = clamp(r.suspicion + fx[k], 0, 5);
      });
    }
    function examinerObj(s) {
      var ex = pickExaminer(s.examinerId) || { id: 'kuanhou', name: { zh: '宽厚主考', en: 'The Lenient Examiner' }, title: { zh: '宽厚', en: 'Lenient' }, summary: { zh: '破卷 −1、佳笔 +1。', en: 'Break −1, success +1.' }, rules: [] };
      return ex;
    }
    function environmentObj(s) {
      var d = data();
      var envs = asArray(d.environments);
      var hit = null;
      envs.forEach(function (e) { if (e && e.id === s.environmentId) hit = e; });
      if (!hit) {
        var byRole = asArray(d.examiners).filter(function (e) { return e && (e.role === 'environment' || e.pool === 'environment'); });
        if (byRole.length) hit = byRole[Math.min(byRole.length - 1, s.session - 1)] || byRole[0];
      }
      if (!hit) hit = { id: 'env-rain', name: { zh: '秋雨', en: 'Autumn rain' }, summary: { zh: '雨夜灯温每笔额外 −1。', en: 'Rainy night: lamp −1 extra per stroke.' } };
      return hit;
    }
    function examinerForSession(s, sess) {
      var d = data();
      var ex = asArray(d.examiners).filter(function (e) { return e && (e.role === 'examiner' || e.pool === 'main' || e.pool === 'profile' || e.pool === 'alternate') && e.role !== 'environment' && e.pool !== 'environment'; });
      if (ex.length) {
        var i = (sess - 1 + (hashSeed(s.seed) % 3)) % ex.length;
        return ex[i].id;
      }
      return ['kuanhou', 'zhong-dianli', 'zhong-gongzheng'][sess - 1] || 'kuanhou';
    }
    function envForSession(s, sess) {
      var d = data();
      var envs = asArray(d.environments);
      if (envs.length) return envs[Math.min(envs.length - 1, sess - 1)].id;
      return ['env-heat', 'env-candle', 'env-rain'][sess - 1] || 'env-rain';
    }
    function makePaper(s) {
      var idx = s.paperIndex;
      var p = {
        id: 'p-' + s.session + '-' + idx, index: idx, session: s.session, day: s.day,
        posture: null, status: 'open', strokes: 0, normalStrokes: 0, maxStrokes: 8,
        tier: 0, level: 0, value: 0, rawValue: 0,
        marks: [], reviews: [], patterns: [], progress: [],
        successes: 0, greats: 0, damages: 0, holds: 0, breaks: 0,
        protected: false, damaged: false, repaired: false,
        canStroke: true, canFinish: true, canReheat: true, needsReaction: false,
        freeReheatUsed: false, windowDone: false, firstStroke: true,
        startedAt: Date.now()
      };
      return p;
    }
    function makeProgress(s, p) {
      var seq = (p.marks || []).map(function (m) { return m.slip; });
      var lian = 0, bestLian = 0;
      seq.forEach(function (k) { if (k === 'success') { lian++; bestLian = Math.max(bestLian, lian); } else lian = 0; });
      var list = [
        { id: 'lianzhu', progress: Math.max(bestLian, p.successes || 0), target: 4, ready: (bestLian >= 3 || (p.successes || 0) >= 4), progressText: { zh: '连珠 ' + Math.max(bestLian, 0) + '/3 · 佳笔 ' + (p.successes || 0) + '/4', en: 'Chain ' + Math.max(bestLian, 0) + '/3 · Success ' + (p.successes || 0) + '/4' } },
        { id: 'huifeng', progress: 0, target: 1, ready: false, progressText: { zh: '回锋 0/1', en: 'Return 0/1' } },
        { id: 'dianjing', progress: 0, target: 1, ready: false, progressText: { zh: '点睛 0/1', en: 'Dot 0/1' } },
        { id: 'chunhou', progress: p.holds || 0, target: 3, ready: (p.holds || 0) >= 3, progressText: { zh: '醇厚 ' + (p.holds || 0) + '/3', en: 'Mellow ' + (p.holds || 0) + '/3' } },
        { id: 'xianzhong', progress: p.posture === 'xing' ? (p.normalStrokes || 0) : 0, target: 3, ready: p.posture === 'xing' && (p.normalStrokes || 0) >= 3 && !p.breaks, progressText: { zh: '险中 ' + (p.posture === 'xing' ? Math.min(3, p.normalStrokes || 0) : 0) + '/3', en: 'Risk ' + (p.posture === 'xing' ? Math.min(3, p.normalStrokes || 0) : 0) + '/3' } },
        { id: 'wanbi', progress: p.damages + p.breaks === 0 ? Math.min(5, p.successes || 0) : 0, target: 5, ready: (p.damages + p.breaks === 0 && (p.successes || 0) >= 4 && (p.normalStrokes || 0) >= 5), progressText: { zh: '完璧 ' + ((p.damages + p.breaks === 0) ? Math.min(5, p.successes || 0) : 0) + '/5', en: 'Intact ' + ((p.damages + p.breaks === 0) ? Math.min(5, p.successes || 0) : 0) + '/5' } },
        { id: 'sanyuan', progress: p.greats || 0, target: 3, ready: (p.greats || 0) >= 3, progressText: { zh: '三元 ' + (p.greats || 0) + '/3', en: 'Three Firsts ' + (p.greats || 0) + '/3' } }
      ];
      p.progress = list;
      return list;
    }
    function activeExaminer(s) { return examinerObj(s); }
    function bagModsFromExaminer(s, bag, window) {
      var ex = s.examinerId;
      if (ex === 'kuanhou') { bag.break = Math.max(0, bag.break - 1); bag.success += 1; }
      else if (ex === 'yanke') { if (!window) bag.break += 1; bag.success = Math.max(0, bag.success - 1); }
      else if (ex === 'zhong-dianli') { bag.great += 1; bag.hold = Math.max(0, bag.hold - 1); }
      else if (ex === 'zhong-pushi') { bag.hold += 1; bag.great = Math.max(0, bag.great - 1); }
      else if (ex === 'zhong-jingyi') { bag.success += 1; bag.damage = Math.max(0, bag.damage - 1); }
      else if (ex === 'jicai') { bag.success += 1; bag.hold = Math.max(0, bag.hold - 1); }
      return bag;
    }
    function currentBag(s) {
      var p = s.paper;
      if (!p) return { break: 0, damage: 0, hold: 0, success: 0, great: 0 };
      var window = s.wensi.active && s.wensi.windowLeft > 0;
      var bag = bagFor(s, p.posture || 'gong', { window: window, tier: computeTier(p) });
      bag = bagModsFromExaminer(s, bag, window);
      return bag;
    }
    function currentOdds(s) {
      return oddsOf(currentBag(s));
    }
    function needsReaction(s) {
      return !!(s && s.stage === 'paper' && s.paper && s.paper.status === 'open' && s.paper.posture && s.wensi.active && s.wensi.windowLeft > 0);
    }
    function getReactionSpec(s) {
      if (!s) return null;
      var p = s.paper || {};
      var w = s.wensi || {};
      if (s.stage === 'dianshi') {
        return { mode: 'dianshi', key: 'dianshi', tier: 'standard', session: 3, paperTier: computeTier(p), posture: 'dianshi', assistAllowed: true, autoAllowed: true, reduceMotion: false, lang: s.lang || 'zh', calibrationMs: 0, ms: 1000, label: { zh: '殿试 · 读卷', en: 'Palace · reading' } };
      }
      return {
        mode: 'window', key: 'window', tier: 'standard', session: s.session || 1, paperTier: computeTier(p), posture: p.posture || 'gong',
        assistAllowed: true, autoAllowed: true, reduceMotion: false, lang: s.lang || 'zh', calibrationMs: 0,
        strokeIndex: (w.windowTotal || 3) - (w.windowLeft || 0) + 1, windowStrokes: w.windowTotal || 3,
        rSum: w.rSum || 0, rws: rwsOf(s), rwsParams: { factor: 0.25, cap: has(s, 'jiachuan-duanyan') ? 1.95 : 1.75, floor: 0.6 },
        combo: (w.combo || 0) >= 2, upgradeAllowed: (w.perfectCount || 0) < 1, perfectUpgradeLimit: 1,
        label: { zh: '文思泉涌', en: 'Inspiration surge' }
      };
    }
    function previewFor(s, p) {
      function sim(kind) {
        var c = { successes: p.successes, greats: p.greats, damages: p.damages, holds: p.holds, destroyed: p.destroyed, flat: p.flat || 0 };
        if (kind === 'break') c.destroyed = true;
        else if (kind === 'damage') c.damages += 1;
        else if (kind === 'hold') c.holds += 1;
        else if (kind === 'success') c.successes += 1;
        else if (kind === 'great') c.greats += 2;
        var tier = clamp(c.successes + 2 * Math.floor(c.greats / 2) - c.damages, 0, 30);
        // note: successes/greats double-counted for tier above; compute correctly from separate counters
        var tier2 = clamp((kind === 'success' ? p.successes + 1 : p.successes) + 2 * (kind === 'great' ? p.greats + 1 : p.greats) - (kind === 'damage' ? p.damages + 1 : p.damages), 0, 30);
        var value = 0;
        if (kind !== 'break') {
          var base = 160 * Math.pow(1.5, (kind === 'success' ? p.successes + 1 : p.successes)) * Math.pow(2.5, (kind === 'great' ? p.greats + 1 : p.greats)) * Math.pow(2 / 3, (kind === 'damage' ? p.damages + 1 : p.damages));
          value = Math.round(base * rwsOf(s));
          value += ((kind === 'hold' ? p.holds + 1 : p.holds)) * 4;
          value = capValue(value, null);
        }
        return { tier: tier2, value: value, delta: value - (p.value || 0) };
      }
      return { onBreak: { tier: 0, value: 0, delta: -(p.value || 0) }, onDamage: sim('damage'), onHold: sim('hold'), onSuccess: sim('success'), onGreat: sim('great') };
    }
    function syncPaper(s, p) {
      p.tier = computeTier(p); p.level = p.tier;
      p.value = computeValue(s, p);
      p.rawValue = p.value;
      p.strokes = p.normalStrokes;
      p.canStroke = p.status === 'open' && (p.normalStrokes < p.maxStrokes || (s.wensi.active && s.wensi.windowLeft > 0)) && s.resources.heat > 0;
      p.canFinish = p.status === 'open' && !(s.wensi.active && s.wensi.windowLeft > 0);
      p.canReheat = p.status === 'open';
      p.needsReaction = needsReaction(s);
      makeProgress(s, p);
      return p;
    }
    function finishEnding(s, id, opts) {
      opts = opts || {};
      var profileId = s.profileId || 'qing-daoguang-zhejiang';
      var lines = linesFor(profileId);
      var lib = endingLibrary();
      var def = lib[id] || FALLBACK_ENDINGS[id] || FALLBACK_ENDINGS['xiangshi-fail'];
      var bonus = BONUS[id] || (def && def.bonus) || 0;
      var P = opts.P != null ? opts.P : computeP(s);
      // clamp P into the allowed server range for this ending
      var range = allowedRange(id, lines);
      if (range) P = clamp(P, range.min, range.max);
      P = Math.round(clamp(P, 0, 900));
      s.P = P;
      s.ending = { id: id, name: def.name || { zh: id, en: id }, subtitle: def.subtitle || def.tagline || '', seal: def.seal || (FALLBACK_ENDINGS[id] && FALLBACK_ENDINGS[id].seal) || '终', bonus: bonus, early: !!opts.early, earlyReason: opts.earlyReason || '' };
      s.breakdown = makeBreakdown(P, id, bonus);
      s.score = P + bonus;
      s.stage = 'ending';
      s.pending = 'ending';
      s.endedAt = Date.now();
      log(s, '结局：' + UI.L(def.name) + '（P ' + P + ' + 结局 ' + bonus + ' = ' + s.score + '）', 'ending');
    }
    function allowedRange(id, l) {
      switch (id) {
        case 'tongshi-fail': return { min: 0, max: 0 };
        case 'kekao-fail': return { min: 0, max: 50 };
        case 'collapse-body': case 'collapse-mind': case 'paper-unfinished': return { min: 0, max: 800 };
        case 'xiangshi-fail': return { min: 0, max: l.juren - 1 };
        case 'juren-silence': return { min: l.juren, max: 900 };
        case 'huishi-fail': return { min: l.juren, max: l.huishi - 1 };
        case 'jinshi': return { min: l.huishi - 20, max: l.yijia - 1 };
        case 'yijia': return { min: l.yijia - 40, max: l.zhuangyuan - 1 };
        case 'zhuangyuan': return { min: l.zhuangyuan - 40, max: 900 };
        default: return null;
      }
    }
    function makeBreakdown(P, endingId, bonus) {
      var caps = { paper: 250, quality: 350, presence: 200, resilience: 100 };
      var w = { paper: 0.28, quality: 0.36, presence: 0.22, resilience: 0.14 };
      var rem = clamp(Math.round(P), 0, 900);
      var out = {};
      ['paper', 'quality', 'presence', 'resilience'].forEach(function (k) { out[k] = Math.min(caps[k], Math.floor(rem * w[k])); });
      var used = out.paper + out.quality + out.presence + out.resilience;
      var left = rem - used;
      ['paper', 'quality', 'presence', 'resilience'].forEach(function (k) {
        if (left > 0) { var add = Math.min(left, caps[k] - out[k]); out[k] += add; left -= add; }
      });
      // remainder beyond caps (should not happen since caps sum to 900) → add to quality if possible
      if (left > 0) { out.quality = Math.min(caps.quality, out.quality + left); }
      out.endingBonus = bonus;
      return out;
    }
    function computeP(s) {
      var line = linesFor(s.profileId || 'qing-daoguang-zhejiang');
      var quotaRate = 0, qn = 0;
      for (var i = 1; i <= Math.max(1, Math.min(3, s.session)); i++) {
        var q = QUOTAS[i - 1];
        // estimate from allPapers
        var papers = (s.allPapers || []).filter(function (p) { return p.session === i; });
        if (!papers.length) continue;
        var sigId = s.session === i ? s.signatureId : (s.signatures && s.signatures[i]) || null;
        var sub = papers.filter(function (p) { return p.status !== 'ruined' && p.id !== sigId; }).reduce(function (a, p) { return a + (p.value || 0); }, 0);
        quotaRate += Math.min(1, sub / q); qn++;
      }
      quotaRate = qn ? quotaRate / qn : 0;
      var all = s.allPapers || [];
      var meanV = all.length ? all.reduce(function (a, p) { return a + (p.status === 'ruined' ? 0 : (p.value || 0)); }, 0) / Math.max(1, all.length) : 0;
      var neat = all.length ? 1 - 0.35 * ((s.stats.destroyed || 0) / Math.max(1, all.length)) - 0.08 * ((s.stats.damages || 0) / Math.max(1, all.length * 4)) : 0.8;
      neat = clamp(neat, 0, 1);
      var finish = all.length ? all.filter(function (p) { return p.status === 'finished' && p.normalStrokes > 0; }).length / Math.max(1, all.length) : 0;
      var endVital = (clamp(s.resources.body, 0, 100) + clamp(s.resources.mind, 0, 100)) / 2;
      var rwsArr = s.stats.windowRws || [];
      var meanRws = rwsArr.length ? rwsArr.reduce(function (a, b) { return a + b; }, 0) / rwsArr.length : 1;
      var rwsNorm = clamp((meanRws - 1) / 0.75, 0, 1);
      var P = 200 + 250 * quotaRate + 0.12 * Math.min(meanV, 3500) + 80 * neat + 30 * finish + 0.5 * endVital + 90 * rwsNorm;
      P += (s.stats.perfectWindows || 0) * 8;
      return Math.round(clamp(P, 0, 900));
    }
    function pickReview(s, p, n) {
      var lib = catalogCodex();
      var keys = Object.keys(lib);
      var out = [];
      var pool = keys.map(function (k) { return lib[k]; }).filter(function (r) { return r && r.id; });
      if (!pool.length) return out;
      var rng = function () { return rnd(s); };
      for (var i = 0; i < n; i++) {
        var pos = pool.filter(function (r) { return (r.pool || 'positive') === 'positive'; });
        var dbl = pool.filter(function (r) { return (r.pool || '') === 'double'; });
        var neg = pool.filter(function (r) { return (r.pool || '') === 'negative'; });
        var roll = rng();
        var arr = roll < 0.68 ? pos : roll < 0.86 ? dbl : neg;
        if (!arr.length) arr = pos.length ? pos : pool;
        var rv = arr[rint(s, arr.length)];
        out.push(rv);
      }
      return out;
    }
    function finishPaperInternal(s, p, opts) {
      opts = opts || {};
      p.status = opts.ruined ? 'ruined' : 'finished';
      p.finishedAt = Date.now();
      if (opts.ruined) {
        p.destroyed = true; p.value = 0; p.tier = 0; p.level = 0; p.marks = p.marks || [];
        s.stats.destroyed = (s.stats.destroyed || 0) + 1;
      }
      // patterns
      var pats = [];
      var seq = (p.marks || []).map(function (m) { return m.slip; });
      var hasPattern = function (id) { return pats.some(function (x) { return x.id === id; }); };
      var patDef = function (id) { var d = data(); return (d.patternById && d.patternById[id]) || { id: id, name: { zh: id, en: id } }; };
      var pMul = 1;
      if (!p.destroyed) {
        var consec = 0, bestConsec = 0; seq.forEach(function (k) { if (k === 'success') { consec++; bestConsec = Math.max(bestConsec, consec); } else consec = 0; });
        if (bestConsec >= 3 || (p.successes || 0) >= 4) { pats.push(patDef('lianzhu')); pMul *= 1.2; }
        if (seq.some(function (k, i) { return i > 0 && seq[i - 1] === 'damage' && (k === 'success' || k === 'great'); })) { pats.push(patDef('huifeng')); p.tier = clamp((p.tier || 0) + 1, 0, 30); p.level = p.tier; }
        if (seq.some(function (k, i) { return i > 0 && seq[i - 1] === 'great' && k === 'success'; })) { pats.push(patDef('dianjing')); pMul *= 1.15; }
        if ((p.holds || 0) >= 3) { pats.push(patDef('chunhou')); pMul *= 1.15; s.resources.wensi = clamp(s.resources.wensi + 2, 0, 10); }
        if (p.posture === 'xing' && (p.normalStrokes || 0) >= 3 && !p.breaks) { pats.push(patDef('xianzhong')); pMul *= 1.25; }
        if (p.damages + p.breaks === 0 && (p.successes || 0) >= 4 && (p.normalStrokes || 0) >= 5) { pats.push(patDef('wanbi')); pMul *= 1.3; }
        if ((p.greats || 0) >= 3) { pats.push(patDef('sanyuan')); pMul *= 1.5; }
        if (pMul !== 1) p.value = capValue(Math.round((p.value || 0) * pMul), null);
      }
      // reviews
      var count = rnd(s) < 0.2 ? 2 : 1;
      if (p.posture === 'gong' && rnd(s) < 0.12) count = Math.min(3, count + 1);
      var reviews = opts.ruined ? [] : pickReview(s, p, count);
      var flat = 0, mult = 1;
      reviews.forEach(function (rv) {
        var type = rv.type || (rv.pool === 'negative' ? 'negative' : 'flat');
        var val = Number(rv.value);
        if (type === 'flat' && isFinite(val)) flat += val;
        else if (type === 'mult' && isFinite(val)) mult *= (1 + val);
        else if ((type === 'double' || type === 'negative') && isFinite(val)) mult *= (1 + (val > 1 ? val / 100 : val));
      });
      if (!p.destroyed) {
        p.value = capValue(Math.round((p.value || 0) * Math.min(1.2, mult) + flat), null);
        p.tier = clamp(p.tier || 0, 0, 30); p.level = p.tier;
      }
      p.reviews = reviews;
      p.patterns = pats;
      p.progress = makeProgress(s, p);
      p.canStroke = false; p.canFinish = false; p.needsReaction = false;
      // log
      if (p.destroyed) log(s, '第 ' + s.session + ' 场第 ' + p.index + ' 卷毁卷：卷值作废' + (reviews.length ? '；残评：' + reviews.map(function (r) { return UI.L(r.name); }).join('、') : ''), 'break');
      else log(s, '收笔：第 ' + s.session + ' 场第 ' + p.index + ' 卷定稿，卷阶 +' + p.tier + '，卷值 ' + p.value + (pats.length ? '；卷式：' + pats.map(function (x) { return UI.L(x.name); }).join('、') : '') + (reviews.length ? '；卷评：' + reviews.map(function (r) { return UI.L(r.name); }).join('、') : ''), 'review');
      // store
      var summary = { id: p.id, session: p.session, day: p.day, index: p.index, value: p.value, rawValue: p.value, tier: p.tier, level: p.tier, status: p.status, posture: p.posture, reviews: reviews, patterns: pats, isSignature: false, zeroQuota: false, normalStrokes: p.normalStrokes, destroyed: p.destroyed };
      var existing = -1;
      for (var i = 0; i < s.sessionPapers.length; i++) if (s.sessionPapers[i].id === p.id) existing = i;
      if (existing >= 0) s.sessionPapers[existing] = summary; else s.sessionPapers.push(summary);
      var exA = -1;
      for (var j = 0; j < s.allPapers.length; j++) if (s.allPapers[j].id === p.id) exA = j;
      if (exA >= 0) s.allPapers[exA] = summary; else s.allPapers.push(summary);
      s.lastPaperResult = { paper: summary, reviews: reviews, patterns: pats, value: p.value, tier: p.tier, status: p.status, events: [] };
      s.paper = p;
      s.lastStroke = null;
      // advance
      if (p.destroyed || p.normalStrokes === 0) { /* still goes to night/next */ }
      s.pending = null;
      if (s.day < 3) {
        s.day += 1;
        s.paperIndex = p.index + 1;
        s.wensi.active = false; s.wensi.windowLeft = 0; s.wensi.rSum = 0; s.wensi.combo = 0; s.wensi.perfectCount = 0;
        s.flags.jiubiNext = false;
        prepNight(s);
      } else {
        prepSessionEnd(s);
      }
    }
    function prepNight(s) {
      s.event = { id: 'night-' + s.session + '-' + s.day, kind: 'night', name: { zh: '夜歇', en: 'Night rest' }, text: { zh: '九天六夜，夜里怎么过，也是卷子的一部分。选一种夜歇；它会影响你明早的体力、心神与文思。', en: 'Nine days and six nights: how you spend the night is part of the paper. Choose a rest; it shapes tomorrow’s body, mind and inspiration.' }, options: nightPool(), canSkip: false, label: '游戏化', sources: [] };
      s.night = { choices: s.event.options };
      s.stage = 'event';
      s.pending = 'event';
    }
    function pickEvent(s, kind, fixedId) {
      var ev = null;
      if (fixedId) { ev = EVENT_POOL.filter(function (e) { return e.id === fixedId; })[0]; }
      if (!ev) {
        var pool = EVENT_POOL.filter(function (e) { return e.when === kind; });
        if (pool.length) ev = pool[rint(s, pool.length)];
      }
      var copy = clone(ev || EVENT_POOL[0]);
      // adjust previews for cold etc. not needed in mock
      return { id: copy.id, kind: 'event', name: copy.name, text: copy.text, options: copy.options, canSkip: copy.canSkip !== false, label: copy.label, history: copy.history, sources: copy.sources || [] };
    }
    function prepEvent(s, kind, fixedId) {
      var ev = pickEvent(s, kind, fixedId);
      s.event = ev;
      s.stage = 'event';
      s.pending = 'event';
    }
    function prepSessionEnd(s) {
      s.stage = 'session-end';
      s.pending = 'submit';
      s.event = null; s.night = null;
      // default signature = highest value non-ruined paper (only if not already chosen)
      var papers = s.sessionPapers;
      var valid = papers.filter(function (p) { return p.status !== 'ruined' && !p.zeroQuota && p.normalStrokes > 0; });
      var sigId = s.signatureId;
      if (!sigId || !papers.some(function (p) { return p.id === sigId; })) {
        var best = valid.slice().sort(function (a, b) { return (b.value || 0) - (a.value || 0); })[0];
        sigId = best ? best.id : (papers[0] ? papers[0].id : null);
        s.signatureId = sigId;
      }
      papers.forEach(function (p) { p.isSignature = p.id === sigId; });
      syncQuota(s);
    }
    function syncQuota(s) {
      var papers = s.sessionPapers || [];
      var sigId = s.signatureId;
      var valid = papers.filter(function (p) { return p && p.status !== 'ruined' && !p.zeroQuota && p.normalStrokes > 0; });
      var sub = 0;
      valid.forEach(function (p) { if (p.id !== sigId) sub += (p.value || 0); });
      // if signature invalid, all valid papers count? keep sub from non-signature
      s.submitted = sub;
      papers.forEach(function (p) { p.isSignature = p.id === sigId; });
    }
    function quotaInfoFor(s) {
      var papers = s.sessionPapers || [];
      var sigId = s.signatureId;
      var sig = null, valid = [];
      papers.forEach(function (p) { if (p.id === sigId) sig = p; if (p && p.status !== 'ruined' && !p.zeroQuota && p.normalStrokes > 0) valid.push(p); });
      var sub = 0; valid.forEach(function (p) { if (p.id !== sigId) sub += (p.value || 0); });
      return {
        quota: s.quota, baseQuota: QUOTAS[(s.session || 1) - 1] || 1800, submittedTotal: sub, signature: sig || null, signatureId: sigId,
        shortfalls: s.shortfalls || 0, remaining: Math.max(0, s.quota - sub), papers: papers.map(function (p) { return Object.assign({}, p, { isSignature: p.id === sigId }); }),
        burnUsed: !!s.burnUsed, validCount: valid.length, quotaMods: []
      };
    }
    function shopRelicsFor(s) {
      var all = asArray(data().relics);
      if (!all.length) all = relicPool();
      var pool = all.filter(function (r) { return r && r.slot !== 'consumable' && r.rarity !== 'consumable' && r.rarity !== 'forbidden' && r.rarity !== 'heirloom' && r.kind !== '传家宝'; });
      return pool.length ? pool : all;
    }
    function mkShopItems(s) {
      var pool = shopRelicsFor(s).slice();
      var out = [];
      while (out.length < 4 && pool.length) { out.push(pool.splice(rint(s, pool.length), 1)[0]); }
      return out.map(function (r) { return Object.assign({}, r, { price: r.price != null ? r.price : (r.cost != null ? r.cost : 10), canBuy: true }); });
    }
    function mkShopChoices(s, tier) {
      var pool = shopRelicsFor(s).slice();
      var pref = tier === 1 ? ['common', 'fine'] : tier === 2 ? ['fine', 'rare'] : ['rare', 'epic'];
      var arr = pool.filter(function (r) { return pref.indexOf(r.rarity) >= 0; });
      if (arr.length < 3) arr = pool;
      var out = [];
      while (out.length < 3 && arr.length) { out.push(arr.splice(rint(s, arr.length), 1)[0]); }
      return out;
    }
    function enterShop(s, pass) {
      var sr = { passed: !!pass, quota: s.quota, submitted: s.submitted, excessBonus: 0, passReward: 0, shortfall: pass ? 0 : 1, warnings: [], burn: s.burnUsed };
      if (pass) {
        var reward = [8, 10, 12][(s.session || 1) - 1] || 8;
        sr.passReward = reward;
        s.resources.silver += reward; s.stats.silverEarned = (s.stats.silverEarned || 0) + reward;
        if (s.submitted >= s.quota * 1.2) { sr.excessBonus = 3; s.resources.silver += 3; s.stats.silverEarned += 3; }
        log(s, '第 ' + s.session + ' 场达标：交卷 ' + s.submitted + ' / 场额 ' + s.quota + '；银两 +' + (reward + sr.excessBonus), 'quota-pass');
      } else {
        s.shortfalls = (s.shortfalls || 0) + 1; s.stats.shortfalls = s.shortfalls;
        log(s, '第 ' + s.session + ' 场欠额：交卷 ' + s.submitted + ' / 场额 ' + s.quota + '（欠额 ' + s.shortfalls + '/2）', 'shortfall');
      }
      s.sessionResult = sr;
      s.shop = {
        silver: s.resources.silver,
        items: pass ? mkShopItems(s) : mkShopItems(s),
        choices: pass ? mkShopChoices(s, s.session) : [],
        chooseLeft: pass ? 1 : 0,
        refreshCost: 4, canRefresh: true, canSkip: true,
        services: [
          { id: 'clinic', name: { zh: '药铺调养', en: 'Clinic rest' }, summary: { zh: '体力 +12 · 心神 +12', en: 'Body +12 · Mind +12' }, price: 6, canUse: s.resources.silver >= 6 },
          { id: 'incense', name: { zh: '静心香', en: 'Calming incense' }, summary: { zh: '心神 +8', en: 'Mind +8' }, price: 3, canUse: s.resources.silver >= 3 }
        ],
        darkStall: [],
        burn: { allowed: false, used: s.burnUsed, options: [] },
        warning: pass ? null : 'shortfall'
      };
      s.stage = 'shop'; s.pending = 'shop'; s.event = null;
    }
    function currentReserves(s) {
      var out = [];
      (s.allPapers || []).forEach(function (p) { if (p && p.isSignature) out.push(p); });
      return out;
    }
    /* ------------ view ------------ */
    function viewOf(s) {
      var v = {
        version: 3, mock: true, stage: s.stage, pending: s.pending || null, canAct: true,
        runId: s.runId, seed: s.seed, lang: s.lang, elapsedMs: s.elapsedMs || 0,
        profile: (data().profileById && data().profileById[s.profileId]) || { id: s.profileId, name: { zh: s.profileId || '—', en: s.profileId || '—' } },
        family: (data().familyById && data().familyById[s.familyId]) || { id: s.familyId, name: { zh: s.familyId || '—', en: s.familyId || '—' } },
        session: s.session, day: s.day, paperIndex: s.paperIndex,
        quota: s.quota, submitted: s.submitted || 0, shortfalls: s.shortfalls || 0,
        quotaInfo: quotaInfoFor(s), sessionPapers: s.sessionPapers, allPapers: s.allPapers,
        signatureId: s.signatureId,
        resources: s.resources, wensi: s.wensi,
        relics: s.relics.filter(function (r) { return r.slot !== 'consumable'; }).map(function (r) {
          var d = relicDef(s, r.id) || { id: r.id, name: { zh: r.id, en: r.id } };
          return Object.assign({}, d, { id: r.id, used: !!r.used, triggers: r.triggers || {}, sessionGain: r.sessionGain || 0, owned: true });
        }),
        consumables: s.relics.filter(function (r) { return r.slot === 'consumable'; }).map(function (r) {
          var d = relicDef(s, r.id) || { id: r.id, name: { zh: r.id, en: r.id } };
          return Object.assign({}, d, { id: r.id, count: r.count || 1, usable: true });
        }),
        examiner: examinerObj(s), environment: environmentObj(s),
        shop: null, event: null, night: null, guiBang: null, nextGate: null, huishi: null, dianshi: null,
        ending: null, breakdown: null, score: null, P: null, qualify: null, prologue: null,
        stats: s.stats, log: s.log, lastStroke: s.lastStroke || null, lastPaperResult: s.lastPaperResult || null,
        sessionResult: s.sessionResult || null, warnings: []
      };
      if (s.stage === 'prologue') {
        var profs = asArray(data().profiles);
        var fams = asArray(data().families);
        var fixed = s.profileId && data().profileById && data().profileById[s.profileId] ? data().profileById[s.profileId].fixedRelic : null;
        var famRel = s.familyId && data().familyById && data().familyById[s.familyId] ? (data().familyById[s.familyId].relic || data().familyById[s.familyId].heirloom) : null;
        v.prologue = {
          step: s.prologueStep, profiles: profs.length ? profs : null, families: fams.length ? fams : null,
          starterChoices: (s.starterChoices || []).map(function (id) { return pickRelic(id); }).filter(Boolean),
          rerollsLeft: s.rerollsLeft, profileId: s.profileId, familyId: s.familyId, fixedRelic: fixed, familyRelic: famRel,
          consumables: [], examinerPreview: examinerForSession(s, 1) ? pickExaminer(examinerForSession(s, 1)) : null,
          environmentPreview: pickExaminer(envForSession(s, 1)), quota: QUOTAS[0], history: null
        };
        v.quota = QUOTAS[0];
      }
      if (s.stage === 'qualify') {
        var qp = s.paper || makePaper(s);
        qp.posture = qp.posture || s.qualifyPosture || null;
        syncPaper(s, qp);
        var qbag = bagFor(s, qp.posture || 'gong', { tier: computeTier(qp) });
        v.qualify = {
          kind: s.profileId === 'ming-wanli' ? 'kekao' : 'tongshi', paper: qp, odds: oddsOf(qbag), oddsCounts: qbag,
          oddsByPosture: { gong: oddsOf(bagFor(s, 'gong', { tier: computeTier(qp) })), xing: oddsOf(bagFor(s, 'xing', { tier: computeTier(qp) })) },
          maxStrokes: 3, minLevel: 1, canFinish: true, needsReaction: false, passed: qp.passed
        };
        v.paper = qp;
        v.odds = oddsOf(qbag);
        v.resources = s.resources;
        v.lastStroke = s.lastStroke || null;
      }
      if (s.stage === 'paper' && s.paper) {
        var p = syncPaper(s, s.paper);
        s.paper = p;
        var bag = currentBag(s);
        var odds = oddsOf(bag);
        var gbag = bagModsFromExaminer(s, bagFor(s, 'gong', { window: s.wensi.active && s.wensi.windowLeft > 0, tier: computeTier(p) }), !!s.wensi.active);
        var xbag = bagModsFromExaminer(s, bagFor(s, 'xing', { window: s.wensi.active && s.wensi.windowLeft > 0, tier: computeTier(p) }), !!s.wensi.active);
        v.paper = p;
        v.odds = odds; v.oddsCounts = bag;
        v.oddsByPosture = { gong: oddsOf(gbag), xing: oddsOf(xbag) };
        var wbag = bagModsFromExaminer(s, bagFor(s, p.posture || 'gong', { window: true, tier: computeTier(p) }), true);
        v.oddsWindow = oddsOf(wbag); v.oddsWindowCounts = wbag;
        v.preview = previewFor(s, p);
        v.needsReaction = needsReaction(s);
        v.wensi = Object.assign({}, s.wensi, { rwsPreview: rwsOf(s), rws: rwsOf(s), active: !!(s.wensi.active && s.wensi.windowLeft > 0) });
        v.lastStroke = s.lastStroke || null;
        v.ending = null;
      }
      if (s.stage === 'event') {
        v.event = s.event; v.night = s.night;
        v.paper = s.paper ? syncPaper(s, s.paper) : null;
        if (s.paper) { var b2 = currentBag(s); v.odds = oddsOf(b2); v.preview = previewFor(s, s.paper); }
      }
      if (s.stage === 'session-end') {
        v.quotaInfo = quotaInfoFor(s);
        v.sessionPapers = v.quotaInfo.papers;
        v.signatureId = s.signatureId;
        v.submitted = v.quotaInfo.submittedTotal;
        v.sessionPapers.forEach(function (p) { if (p) p.isSignature = p.id === s.signatureId; });
        v.burn = { used: !!s.burnUsed };
      }
      if (s.stage === 'shop') {
        v.shop = s.shop;
        v.sessionResult = s.sessionResult;
        v.quotaInfo = quotaInfoFor(s);
        if (s.shop) {
          var sessPapers = s.sessionPapers || [];
          var sig = sessPapers.filter(function (p) { return p.id === s.signatureId && p.status !== 'ruined'; })[0];
          v.shop.burn = { allowed: !!sig && !s.burnUsed, used: !!s.burnUsed, options: sig ? [{ paperId: sig.id, value: sig.value, tier: sig.tier, canBurn: true }] : [], furnace: false, choices: [] };
        }
      }
      if (s.stage === 'gui-bang' || s.stage === 'next-gate') {
        v.guiBang = s.guiBang; v.nextGate = s.nextGate;
      }
      if (s.stage === 'huishi') v.huishi = s.huishi;
      if (s.stage === 'dianshi') {
        v.dianshi = s.dianshi;
        v.huishi = s.huishi;
        v.examiner = examinerObj(s);
      }
      if (s.stage === 'ending') {
        v.ending = s.ending; v.breakdown = s.breakdown; v.score = s.score; v.P = s.P;
        v.allPapers = s.allPapers; v.sessionPapers = s.sessionPapers;
      }
      // previous/next examiner previews in paper view
      if (s.stage === 'paper' || s.stage === 'event') { v.examiner = examinerObj(s); v.environment = environmentObj(s); }
      // submission payload
      if (s.stage === 'ending') {
        v.submission = { lang: s.lang || 'zh', runId: s.runId, profile: s.profileId, family: s.familyId, ending: s.ending.id, score: s.score, breakdown: s.breakdown, seed: String(s.seed), durationMs: clamp(Math.round(s.elapsedMs || 60000), 30000, 1200000) };
      }
      return v;
    }
    /* ------------ actions ------------ */
    function ok(s, events) { startOfAction(s); return { ok: true, state: s, events: events || [] }; }
    function fail(s, error, code) { return { ok: false, error: error, code: code || 'error', state: s }; }
    function postAction(s, events) {
      // auto early endings after any action
      if (s.stage !== 'ending' && s.stage !== 'prologue') {
        if (s.resources.body <= 0) { finishEnding(s, 'collapse-body', { early: true, earlyReason: 'body', P: Math.min(computeP(s), 800) }); events.push({ type: 'ending' }); }
        else if (s.resources.mind <= 0) { finishEnding(s, 'collapse-mind', { early: true, earlyReason: 'mind', P: Math.min(computeP(s), 800) }); events.push({ type: 'ending' }); }
      }
      return ok(s, events);
    }
    M.createRun = function (opts) {
      opts = opts || {};
      var s = mkRun(opts);
      if (opts.profileId && opts.familyId) {
        var prof = data().profileById && data().profileById[opts.profileId];
        var fam = data().familyById && data().familyById[opts.familyId];
        if (prof) s.fixedRelicId = prof.fixedRelic;
        if (fam) { s.familyRelicId = fam.relic || fam.heirloom; s.resources.silver = fam.silver != null ? fam.silver : 6; s.resources.body = fam.body != null ? fam.body : 76; s.resources.mind = fam.mind != null ? fam.mind : 76; }
        if (opts.profileId === 'qing-daoguang-zhejiang') s.resources.body = Math.max(0, s.resources.body - 0);
      }
      return s;
    };
    M.chooseProfile = function (s, id) {
      s = clone(s); startOfAction(s);
      if (s.stage !== 'prologue') return fail(s, '已离开序章', 'wrong_stage');
      var p = data().profileById && data().profileById[id];
      if (!p) return fail(s, '未知剧本', 'bad_profile');
      s.profileId = id; s.prologueStep = 'family';
      s.fixedRelicId = p.fixedRelic;
      s.quota = QUOTAS[0];
      log(s, '选择剧本：' + UI.L(p.name), 'prologue');
      return ok(s);
    };
    M.chooseFamily = function (s, id) {
      s = clone(s); startOfAction(s);
      if (s.stage !== 'prologue') return fail(s, '已离开序章', 'wrong_stage');
      var f = data().familyById && data().familyById[id];
      if (!f) return fail(s, '未知家世', 'bad_family');
      s.familyId = id;
      s.familyRelicId = f.relic || f.heirloom;
      s.resources.silver = f.silver != null ? f.silver : 6;
      s.resources.body = f.body != null ? f.body : 76;
      s.resources.mind = f.mind != null ? f.mind : 76;
      s.prologueStep = 'starter';
      prepStarter(s);
      log(s, '选择家世：' + UI.L(f.name), 'prologue');
      return ok(s);
    };
    M.rerollStarter = function (s) {
      s = clone(s); startOfAction(s);
      if (s.stage !== 'prologue' || s.prologueStep !== 'starter') return fail(s, '当前不能重抽', 'wrong_stage');
      if ((s.rerollsLeft || 0) <= 0) return fail(s, '免费重抽次数已用完', 'no_rerolls');
      s.rerollsLeft -= 1;
      var old = (s.starterChoices || []).slice();
      for (var tries = 0; tries < 6; tries++) { prepStarter(s); if ((s.starterChoices || []).join(',') !== old.join(',')) break; }
      log(s, '重抽开局文房：' + (s.starterChoices || []).map(function (id) { var r = pickRelic(id); return r ? UI.L(r.name) : id; }).join('、'), 'prologue');
      return ok(s);
    };
    M.chooseStarter = function (s, id) {
      s = clone(s); startOfAction(s);
      if (s.stage !== 'prologue' || s.prologueStep !== 'starter') return fail(s, '当前不能选择开局文房', 'wrong_stage');
      if ((s.starterChoices || []).indexOf(id) < 0) return fail(s, '不在候选之列', 'bad_relic');
      s.starterId = id;
      s.prologueStep = 'briefing';
      log(s, '领取开局文房：' + (pickRelic(id) ? UI.L(pickRelic(id).name) : id), 'prologue');
      return ok(s);
    };
    M.startRun = function (s) {
      s = clone(s); startOfAction(s);
      if (s.stage !== 'prologue') return fail(s, '已经在局中', 'wrong_stage');
      if (!s.profileId || !s.familyId || !s.starterId) return fail(s, '请先完成剧本、家世与开局文房选择', 'incomplete');
      // assemble starting relics
      var prof = data().profileById && data().profileById[s.profileId];
      var fam = data().familyById && data().familyById[s.familyId];
      s.relics = [];
      if (s.starterId) addRelic(s, pickRelic(s.starterId));
      if (prof && prof.fixedRelic) addRelic(s, pickRelic(prof.fixedRelic));
      if (fam && (fam.relic || fam.heirloom)) addRelic(s, pickRelic(fam.relic || fam.heirloom));
      (fam && fam.consumables || []).forEach(function (c) { if (c && c.id) for (var i = 0; i < (c.count || 1); i++) addRelic(s, pickRelic(c.id)); });
      // initial resources
      s.resources.heat = 100;
      s.resources.wensi = 0;
      s.examinerId = examinerForSession(s, 1);
      s.environmentId = envForSession(s, 1);
      s.session = 1; s.day = 1; s.paperIndex = 1; s.quota = QUOTAS[0];
      s.sessionPapers = []; s.allPapers = []; s.shortfalls = 0; s.burnUsed = false; s.signatureId = null;
      s.stats = { strokes: 0, normalStrokes: 0, windowStrokes: 0, breaks: 0, damages: 0, holds: 0, successes: 0, greats: 0, destroyed: 0, reactions: {}, windowRws: [], candles: 0, silverSpent: 0, silverEarned: 0, shortfalls: 0, events: 0, perfectWindows: 0 };
      s.wensi = { value: 0, threshold: has(s, 'moquan-yan') ? 8 : 10, active: false, windowLeft: 0, windowTotal: 3 + (has(s, 'shichuan-piyu') ? 1 : 0) + (has(s, 'ningshen-xiang') ? 1 : 0), rSum: 0, combo: 0, perfectCount: 0, windowsUsed: 0 };
      log(s, '入场：' + (prof ? UI.L(prof.name) : s.profileId) + ' · ' + (fam ? UI.L(fam.name) : s.familyId), 'prologue');
      // qualify paper
      s.stage = 'qualify'; s.pending = null;
      s.paper = makePaper(s);
      s.paper.maxStrokes = 3;
      s.qualifyKey = 'kekao';
      s.event = null; s.shop = null;
      return ok(s);
    };
    function qualifyEnsure(s) {
      if (!s.paper || s.stage !== 'qualify') {
        s.paper = s.paper || makePaper(s);
        s.paper.maxStrokes = 3;
      }
      if (!s.qualifyKind) s.qualifyKind = 'kekao';
    }
    M.beginQualifyPaper = function (s, opts) {
      s = clone(s); startOfAction(s);
      if (s.stage !== 'qualify') return fail(s, '当前不是资格卷', 'wrong_stage');
      var posture = (opts && opts.posture) || 'gong';
      s.paper = s.paper || makePaper(s);
      s.paper.maxStrokes = 3;
      if (s.paper.status !== 'open') return fail(s, '资格卷已收笔', 'already_closed');
      if (s.paper.posture && s.paper.posture !== posture) return fail(s, '资格卷笔法已锁定', 'posture_locked');
      s.paper.posture = posture;
      s.qualifyPosture = posture;
      syncPaper(s, s.paper);
      log(s, '资格卷开卷：' + (posture === 'xing' ? '行笔' : '工笔'), 'stroke');
      return ok(s);
    };
    M.stroke = function (s, args) {
      s = clone(s); startOfAction(s);
      args = args || {};
      if (s.stage === 'qualify') return qualifyStroke(s, args);
      if (s.stage !== 'paper' || !s.paper) return fail(s, '当前不能落笔', 'wrong_stage');
      var p = s.paper;
      if (p.status !== 'open') return fail(s, '本卷已收笔', 'paper_closed');
      if (!p.posture) return fail(s, '请先开卷选择笔法', 'no_posture');
      if (s.resources.heat <= 0) return fail(s, '灯温为 0，无法落笔；请先添烛', 'no_lamp');
      var inWindow = s.wensi.active && s.wensi.windowLeft > 0;
      if (inWindow && !args.reaction) {
        // allow missing reaction as miss? engine contract: reaction required in window; UI always passes. For robustness treat as miss.
        args.reaction = { band: 'miss', r: 0.6, ms: null, d: 1, timeout: true, missing: true };
      }
      var reaction = args.reaction || null;
      var band = null, r = null;
      if (inWindow) {
        var rb = reaction || {};
        band = String(rb.band || 'miss').toLowerCase(); if (band === 'edge') band = 'fair';
        var validR = { perfect: 2.5, great: 2.0, good: 1.5, fair: 1.0, miss: 0.6 };
        if (!validR[band]) band = 'miss';
        r = validR[band];
        if (rb.assist && band === 'good') r = 1.5;
      }
      var events = [];
      var bag = currentBag(s);
      // choose slip
      var slipKey = null;
      var isFirstStrokeOfRun = (s.stats.normalStrokes === 0 && s.stats.windowStrokes === 0 && !s.flags.firstStrokeDone);
      var upgradeAvailable = inWindow && band === 'perfect' && (s.wensi.perfectCount || 0) < 1;
      if (inWindow) {
        var wbag = windowBagFor(s); wbag = bagModsFromExaminer(s, wbag, true);
        slipKey = drawFrom(s, wbag);
        if (upgradeAvailable) {
          var up = { damage: 'hold', hold: 'success', success: 'great' };
          if (up[slipKey]) { slipKey = up[slipKey]; s.wensi.perfectCount = (s.wensi.perfectCount || 0) + 1; s.flags.upgraded = true; }
        }
      } else {
        slipKey = drawFrom(s, bag);
        // first-run first-stroke guarantee
        if (isFirstStrokeOfRun && s.flags.firstStrokeGuaranteed !== false) {
          if (slipKey === 'break' || slipKey === 'damage') slipKey = 'success';
        }
        if (slipKey === 'break') {
          if (has(s, 'jiuzhan') && !s.flags.jiuzhanUsedSession) { slipKey = 'damage'; s.flags.jiuzhanUsedSession = true; events.push({ type: 'trigger', text: '旧毡：破卷改为败笔' }); }
          else if (has(s, 'youzhi') && !s.flags.youzhiUsedSession) { slipKey = 'damage'; s.flags.youzhiUsedSession = true; events.push({ type: 'trigger', text: '油纸：破卷改为败笔（本场首次）' }); }
        }
        if (slipKey === 'break' || slipKey === 'damage') {
          if (has(s, 'shangshang-qian') && p.normalStrokes === 0) { slipKey = 'hold'; events.push({ type: 'trigger', text: '上上签：首笔改平笔' }); }
        }
        if (has(s, 'jiu-bi') && slipKey === 'damage') s.flags.jiubiNext = true;
        if (has(s, 'sujian') && slipKey === 'hold' && !p.sujianUsed) { p.sujianUsed = true; events.push({ type: 'trigger', text: '素笺：首次平笔文思额外 +2' }); s.flags.sujianExtra = 2; }
      }
      // upgrade flag reset
      var upgraded = false;
      var pre = { tier: computeTier(p), value: p.value || 0, wensi: s.resources.wensi, heat: s.resources.heat, body: s.resources.body, mind: s.resources.mind };
      var flatBefore = p.flat || 0;
      // apply slip
      var wensiGain = 0;
      if (slipKey === 'break') {
        p.breaks += 1; p.destroyed = true;
        s.stats.breaks = (s.stats.breaks || 0) + 1;
        events.push({ type: 'break' });
      } else if (slipKey === 'damage') { p.damages += 1; s.stats.damages = (s.stats.damages || 0) + 1; }
      else if (slipKey === 'hold') { p.holds += 1; s.stats.holds = (s.stats.holds || 0) + 1; wensiGain = 1; }
      else if (slipKey === 'success') { p.successes += 1; s.stats.successes = (s.stats.successes || 0) + 1; wensiGain = 1; }
      else if (slipKey === 'great') { p.greats += 1; s.stats.greats = (s.stats.greats || 0) + 1; wensiGain = 2; if (inWindow) { s.wensi.combo = (s.wensi.combo || 0) + 1; } }
      if (inWindow && slipKey !== 'great') s.wensi.combo = (slipKey === 'success' || slipKey === 'hold') ? (s.wensi.combo || 0) : 0;
      // window / combo tracking
      if (inWindow) {
        var rEff = r;
        if ((s.wensi.comboBefore || 0) >= 2) rEff = Math.min(3.0, rEff + 0.25);
        if (band === 'perfect' && has(s, 'jiachuan-duanyan')) rEff = Math.min(3.0, rEff + 0.3);
        s.wensi.rSum = (s.wensi.rSum || 0) + (rEff - 1);
        s.wensi.windowLeft -= 1;
        s.wensi.windowStrokes = (s.wensi.windowStrokes || 0) + 1;
        s.stats.windowStrokes = (s.stats.windowStrokes || 0) + 1;
        s.stats.reactions[band] = (s.stats.reactions[band] || 0) + 1;
        if (s.wensi.windowLeft <= 0) {
          var rwsFinal = rwsOf(s);
          s.stats.windowRws.push(Math.round(rwsFinal * 100) / 100);
          if ((s.wensi.perfectCount || 0) >= 3) { s.stats.perfectWindows = (s.stats.perfectWindows || 0) + 1; s.resources.wensi = clamp(s.resources.wensi + 2, 0, 10); p.flat = (p.flat || 0) + Math.round((p.value || 0) * 0.1); }
          s.wensi.active = false;
          log(s, '文思窗口结束：R_ws ' + UI.mult(rwsFinal), 'wensi');
        }
        s.wensi.comboBefore = (band === 'perfect' || band === 'great') ? ((s.wensi.comboBefore || 0) + 1) : 0;
      } else {
        // wensi charge
        if (slipKey !== 'break' && slipKey !== 'damage') {
          var gain = wensiGain + (s.flags.sujianExtra || 0);
          s.flags.sujianExtra = 0;
          s.resources.wensi = clamp(s.resources.wensi + gain, 0, 10);
          if (s.resources.wensi >= (s.wensi.threshold || 10) && !s.wensi.active && (s.wensi.windowsUsed || 0) < 1) {
            s.wensi.active = true; s.wensi.windowLeft = s.wensi.windowTotal || 3; s.wensi.rSum = 0; s.wensi.comboBefore = 0; s.wensi.perfectCount = 0;
            s.wensi.windowsUsed = (s.wensi.windowsUsed || 0) + 1;
            s.resources.wensi = 0;
            events.push({ type: 'wenshi-open' });
            log(s, '文思泉涌：下一笔起 ' + (s.wensi.windowTotal || 3) + ' 助笔（先按反应条）', 'wensi');
          }
        }
        s.stats.normalStrokes = (s.stats.normalStrokes || 0) + 1;
      }
      if (!inWindow) { p.normalStrokes += 1; p.firstStroke = false; s.flags.firstStrokeDone = true; }
      s.stats.strokes = (s.stats.strokes || 0) + 1;
      // lamps & body
      var drainHeat = (p.posture === 'xing' ? 7 : 4) + (inWindow ? 2 : 0) + (s.environmentId === 'env-rain' ? 1 : 0);
      var drainBody = p.posture === 'xing' ? 2 : 1;
      var drainMind = 1;
      s.resources.heat = clamp(s.resources.heat - drainHeat, 0, 100);
      s.resources.body = clamp(s.resources.body - drainBody, 0, 100);
      s.resources.mind = clamp(s.resources.mind - drainMind, 0, 100);
      // marks
      var markObj = { slip: slipKey, band: band || null, r: r != null ? r : null, reaction: band ? { band: band, r: r } : null, n: (p.marks || []).length + 1 };
      p.marks.push(markObj);
      if (inWindow) p.windowDone = (s.wensi.windowLeft <= 0);
      // recalc
      syncPaper(s, p);
      // lastStroke
      var after = { tier: p.tier, value: p.value, wensi: s.resources.wensi, heat: s.resources.heat, body: s.resources.body, mind: s.resources.mind };
      var fx = [];
      events.filter(function (e) { return e.type === 'trigger'; }).forEach(function (e) { fx.push({ text: e.text }); });
      var reactOut = inWindow ? { band: band, r: r, assist: !!(reaction && reaction.assist), upgraded: upgraded, combo: (s.wensi.comboBefore || 0) >= 2, rEff: r } : null;
      s.lastStroke = {
        index: p.marks.length, posture: p.posture, slip: { key: slipKey, name: slipDataMock(slipKey) },
        reaction: reactOut,
        before: pre, after: after,
        deltas: { tier: after.tier - pre.tier, value: after.value - pre.value, wensi: after.wensi - pre.wensi, heat: after.heat - pre.heat, body: after.body - pre.body, mind: after.mind - pre.mind },
        effects: fx,
        note: slipKey === 'break' ? '破卷：本卷毁，卷值作废；仍可开下一卷。' : ''
      };
      log(s, '第 ' + p.marks.length + ' 笔：' + SLIP[slipKey] + (reactOut ? '（反应 ' + reactOut.band + ' ' + UI.mult(r) + '）' : '') + ' → 卷阶 ' + (p.tier > 0 ? '+' + p.tier : '0') + ' · 卷值 ' + p.value + ' · 文思 ' + s.resources.wensi + '/' + (s.wensi.threshold || 10) + ' · 灯温 ' + s.resources.heat, slipKey === 'break' ? 'break' : slipKey === 'great' ? 'great' : 'stroke');
      if (slipKey === 'break') { events.push({ type: 'ruin' }); }
      // if broken: marks and state keep open for finish? engine likely allows finishPaper or auto? We'll let player finish (收笔) to record ruined paper.
      window.__lastMockEvents = events;
      return postAction(s, events);
    };
    function slipDataMock(key) {
      var d = data();
      var t = d.tickets && d.tickets.base && d.tickets.base[key];
      if (t && t.name) return t.name;
      return { zh: SLIP[key] || key, en: key };
    }
    function drawFrom(s, bag) {
      var keys = ['break', 'damage', 'hold', 'success', 'great'];
      var total = keys.reduce(function (a, k) { return a + Math.max(0, bag[k] || 0); }, 0);
      if (total <= 0) return 'hold';
      var roll = rnd(s) * total;
      for (var i = 0; i < keys.length; i++) { roll -= Math.max(0, bag[keys[i]] || 0); if (roll < 0) return keys[i]; }
      return keys[keys.length - 1];
    }
    function qualifyStroke(s, args) {
      var p = s.paper;
      if (p.posture == null) return fail(s, '请先开卷选择笔法', 'no_posture');
      if (p.status !== 'open') return fail(s, '资格卷已收笔', 'paper_closed');
      if (p.normalStrokes >= 3) return fail(s, '资格卷已写满 3 笔，请收笔', 'paper_full');
      var events = [];
      var bag = bagFor(s, p.posture, { tier: computeTier(p) });
      var slipKey = drawFrom(s, bag);
      if (slipKey === 'break' && has(s, 'youzhi') && !s.flags.youzhiUsedSession) { slipKey = 'damage'; s.flags.youzhiUsedSession = true; events.push({ type: 'trigger', text: '油纸：破卷改为败笔' }); }
      var pre = { tier: computeTier(p), value: p.value || 0, wensi: s.resources.wensi, heat: s.resources.heat, body: s.resources.body, mind: s.resources.mind };
      if (slipKey === 'break') { p.breaks += 1; p.destroyed = true; events.push({ type: 'break' }); }
      else if (slipKey === 'damage') { p.damages += 1; }
      else if (slipKey === 'hold') { p.holds += 1; }
      else if (slipKey === 'success') { p.successes += 1; }
      else if (slipKey === 'great') { p.greats += 1; }
      p.normalStrokes += 1; p.firstStroke = false;
      s.stats.strokes = (s.stats.strokes || 0) + 1; s.stats.normalStrokes = (s.stats.normalStrokes || 0) + 1;
      s.resources.heat = clamp(s.resources.heat - (p.posture === 'xing' ? 7 : 4), 0, 100);
      s.resources.body = clamp(s.resources.body - (p.posture === 'xing' ? 2 : 1), 0, 100);
      s.resources.mind = clamp(s.resources.mind - 1, 0, 100);
      p.marks = p.marks || [];
      p.marks.push({ slip: slipKey, n: p.marks.length + 1 });
      p.tier = clamp(p.successes + 2 * p.greats - p.damages, 0, 30); p.level = p.tier;
      p.value = p.destroyed ? 0 : capValue(Math.round(160 * Math.pow(1.5, p.successes) * Math.pow(2.5, p.greats) * Math.pow(2 / 3, p.damages) + 4 * p.holds), null);
      p.strokes = p.normalStrokes;
      p.canStroke = p.status === 'open' && p.normalStrokes < 3;
      var after = { tier: p.tier, value: p.value, wensi: s.resources.wensi, heat: s.resources.heat, body: s.resources.body, mind: s.resources.mind };
      s.lastStroke = { index: p.marks.length, posture: p.posture, slip: { key: slipKey, name: slipDataMock(slipKey) }, reaction: null, before: pre, after: after, deltas: { tier: after.tier - pre.tier, value: after.value - pre.value, wensi: 0, heat: after.heat - pre.heat, body: after.body - pre.body, mind: after.mind - pre.mind }, effects: [], note: '' };
      log(s, '资格卷第 ' + p.marks.length + ' 笔：' + SLIP[slipKey] + ' → 卷阶 ' + (p.tier > 0 ? '+' + p.tier : '0'), 'stroke');
      s.paper = p;
      return postAction(s, events);
    }
    M.finishQualifyPaper = function (s) {
      s = clone(s); startOfAction(s);
      if (s.stage !== 'qualify') return fail(s, '当前不是资格卷', 'wrong_stage');
      var p = s.paper || makePaper(s);
      p.maxStrokes = 3;
      var tier = clamp((p.successes || 0) + 2 * (p.greats || 0) - (p.damages || 0), 0, 30);
      var passed = !p.destroyed && tier >= 1;
      p.status = p.destroyed ? 'ruined' : 'finished'; p.passed = passed; p.tier = tier; p.level = tier;
      p.canStroke = false; p.canFinish = false;
      s.paper = p; s.lastStroke = null;
      s.qualifyResult = { passed: passed, tier: tier };
      log(s, '资格卷收笔：卷阶 ' + (tier > 0 ? '+' + tier : '0') + ' → ' + (passed ? '通过' : '未通过'), 'review');
      if (!passed) {
        var kind = s.profileId === 'ming-wanli' ? 'kekao-fail' : 'tongshi-fail';
        finishEnding(s, kind, { early: true, earlyReason: 'qualify', P: kind === 'tongshi-fail' ? 0 : Math.min(computeP(s), 50) });
        return ok(s, [{ type: 'ending' }]);
      }
      // pass → first event
      prepEvent(s, 'fixed', 'fati');
      s.paper = null;
      return ok(s, [{ type: 'quota-pass' }]);
    };
    M.finishQualify = M.finishQualifyPaper;
    M.skipQualify = function (s) {
      s = clone(s); startOfAction(s);
      if (s.stage !== 'qualify') return fail(s, '当前不是资格卷', 'wrong_stage');
      if (!s.paper || s.paper.posture == null) { s.paper = s.paper || makePaper(s); s.paper.posture = 'gong'; s.qualifyPosture = 'gong'; }
      var p = s.paper; p.maxStrokes = 3;
      for (var i = 0; i < 3; i++) {
        var bag = bagFor(s, p.posture, { tier: computeTier(p) });
        var k = drawFrom(s, bag);
        if (k === 'break') { p.breaks++; p.destroyed = true; p.marks.push({ slip: k, n: p.marks.length + 1 }); break; }
        if (k === 'damage') p.damages++;
        else if (k === 'hold') p.holds++;
        else if (k === 'success') p.successes++;
        else if (k === 'great') p.greats++;
        p.normalStrokes++;
        p.marks.push({ slip: k, n: p.marks.length + 1 });
      }
      p.tier = clamp(p.successes + 2 * p.greats - p.damages, 0, 30);
      return M.finishQualifyPaper(s);
    };
    M.beginPaper = function (s, opts) {
      s = clone(s); startOfAction(s);
      if (s.stage !== 'paper') {
        // allow begin right after event? no
        if (s.stage !== 'paper') return fail(s, '当前不能开卷', 'wrong_stage');
      }
      opts = opts || {};
      var posture = opts.posture;
      if (posture !== 'gong' && posture !== 'xing') return fail(s, '请选择工笔或行笔', 'bad_posture');
      if (!s.paper) s.paper = makePaper(s);
      var p = s.paper;
      if (p.status !== 'open') return fail(s, '本卷已定稿', 'paper_closed');
      if (p.posture) return fail(s, '本卷笔法已锁定', 'posture_locked');
      p.posture = posture;
      p.maxStrokes = s.profileId === 'qing-qianlong-shandong' ? 7 : 8;
      // heirloom/trinket start-of-paper effects
      var msgs = [];
      if (has(s, 'haoshe-deng')) { s.resources.heat = clamp(s.resources.heat + 8, 0, 100); msgs.push('号舍灯：灯温 +8'); }
      if (has(s, 'tong-shoulu')) { s.resources.heat = clamp(s.resources.heat + 6, 0, 100); msgs.push('铜手炉：灯温 +6'); }
      if (has(s, 'zhusilan')) { p.successes += 1; p.tier = computeTier(p); msgs.push('朱丝栏：起手记 1 次佳笔'); }
      if (has(s, 'beiyong-zhu')) s.flags.beiyongUsed = false;
      syncPaper(s, p);
      s.paper = p;
      log(s, '开卷：第 ' + s.session + ' 场第 ' + p.index + ' 卷，' + (posture === 'xing' ? '行笔（险）' : '工笔（稳）') + (msgs.length ? '；' + msgs.join('；') : ''), 'stroke');
      var events = [];
      if (msgs.length) events.push({ type: 'trigger', text: msgs.join('；') });
      return ok(s, events);
    };
    M.reheat = function (s) {
      s = clone(s); startOfAction(s);
      if (s.stage !== 'paper' || !s.paper || s.paper.status !== 'open') return fail(s, '当前不能添烛', 'wrong_stage');
      if (s.resources.heat >= 100) return fail(s, '灯温已满', 'lamp_full');
      var free = s.profileId === 'commoner' && s.paper && !s.paper.freeReheatUsed;
      if (!free && s.resources.silver < 1) return fail(s, '银两不足（需 1 两）', 'not_enough_silver');
      if (s.resources.body < 2) return fail(s, '体力不足（需 2）', 'not_enough_body');
      var bodyCost = 2;
      if (!free) s.resources.silver -= 1;
      else { s.paper.freeReheatUsed = true; bodyCost = 3; }
      s.resources.body = clamp(s.resources.body - bodyCost, 0, 100);
      s.resources.heat = clamp(s.resources.heat + 30, 0, 100);
      s.stats.candles = (s.stats.candles || 0) + 1;
      syncPaper(s, s.paper);
      log(s, '添烛：灯温 +30 → ' + s.resources.heat + '；' + (free ? '寒素免银两' : '银两 −1') + '，体力 −' + bodyCost, 'stroke');
      return postAction(s, [{ type: 'candle' }]);
    };
    M.useConsumable = function (s, id) {
      s = clone(s); startOfAction(s);
      var r = findRelic(s, id);
      if (!r || r.slot !== 'consumable' || !(r.count > 0)) return fail(s, '没有这件消耗品', 'no_consumable');
      var def = relicDef(s, id) || {};
      if (id === 'anshen-xiang') { s.resources.mind = clamp(s.resources.mind + 12, 0, 100); }
      else if (id === 'dingshen-wan') { s.resources.mind = clamp(s.resources.mind + 10, 0, 100); s.resources.body = clamp(s.resources.body + 6, 0, 100); }
      else { s.resources.mind = clamp(s.resources.mind + 8, 0, 100); }
      r.count -= 1;
      if (r.count <= 0) s.relics = s.relics.filter(function (x) { return x !== r; });
      if (s.stage === 'paper' && s.paper) syncPaper(s, s.paper);
      log(s, '使用消耗品：' + UI.L(def.name || { zh: id, en: id }), 'relic');
      return postAction(s, [{ type: 'trigger', text: '使用 ' + UI.L(def.name || { zh: id, en: id }) }]);
    };
    M.finishPaper = function (s) {
      s = clone(s); startOfAction(s);
      if (s.stage !== 'paper' || !s.paper) return fail(s, '当前不能收笔', 'wrong_stage');
      var p = s.paper;
      if (p.status !== 'open') return fail(s, '本卷已收笔', 'paper_closed');
      if (s.wensi.active && s.wensi.windowLeft > 0) return fail(s, '文思泉涌尚未完成，请先按完助笔', 'window_open');
      if (p.normalStrokes === 0) { p.zeroQuota = true; }
      finishPaperInternal(s, p, { ruined: p.destroyed });
      var ev = [{ type: p.destroyed ? 'break' : 'review' }];
      return ok(s, ev);
    };
    M.eventChoose = function (s, optionId) {
      s = clone(s); startOfAction(s);
      if (s.stage !== 'event' || !s.event) return fail(s, '当前没有事件', 'wrong_stage');
      var ev = s.event;
      var opt = (ev.options || []).filter(function (o) { return o.id === optionId; })[0];
      if (!opt) return fail(s, '未知选项', 'bad_option');
      var fx = opt.effects || {};
      if (ev.kind === 'night') {
        // night options may carry summary; use embedded effects
        fx = opt.effects || {};
        applyResources(s, fx);
        s.stats.events = (s.stats.events || 0) + 1;
        log(s, '夜歇：' + UI.L(opt.label || opt.name) + (opt.preview ? '（' + UI.L(opt.preview) + '）' : ''), 'event');
        s.event = null; s.night = null;
        s.stage = 'paper';
        s.paper = makePaper(s);
        s.paperIndex = s.day;
        s.wensi.active = false; s.wensi.windowLeft = 0; s.wensi.rSum = 0; s.wensi.comboBefore = 0; s.wensi.perfectCount = 0;
        log(s, '第 ' + s.session + ' 场第 ' + s.day + ' 天开卷', 'stroke');
      } else {
        applyResources(s, fx);
        s.stats.events = (s.stats.events || 0) + 1;
        log(s, '事件「' + UI.L(ev.name) + '」：' + UI.L(opt.label) + (opt.preview ? '（' + UI.L(opt.preview) + '）' : ''), 'event');
        s.event = null;
        s.stage = 'paper';
        if (!s.paper || s.paper.status !== 'open') { s.paper = makePaper(s); s.paperIndex = s.day; }
      }
      return postAction(s, [{ type: 'event' }]);
    };
    M.nightChoose = M.eventChoose;
    M.eventSkip = function (s) {
      s = clone(s); startOfAction(s);
      if (s.stage !== 'event' || !s.event) return fail(s, '当前没有事件', 'wrong_stage');
      if (s.event.kind === 'night') return fail(s, '夜歇必须选一项', 'must_choose');
      log(s, '跳过事件：' + UI.L(s.event.name), 'event');
      s.event = null;
      s.stage = 'paper';
      if (!s.paper || s.paper.status !== 'open') s.paper = makePaper(s);
      return postAction(s, [{ type: 'event' }]);
    };
    M.designateSignature = function (s, paperId) {
      s = clone(s); startOfAction(s);
      if (s.stage !== 'session-end') return fail(s, '当前不在交卷台', 'wrong_stage');
      var papers = s.sessionPapers || [];
      var p = papers.filter(function (x) { return x.id === paperId; })[0];
      if (!p) return fail(s, '未找到这张卷', 'bad_paper');
      if (p.status === 'ruined' || p.zeroQuota) return fail(s, '毁卷或曳白卷不能作为压卷', 'invalid_signature');
      s.signatureId = paperId;
      papers.forEach(function (x) { x.isSignature = x.id === paperId; });
      syncQuota(s);
      log(s, '设定压卷：第 ' + s.session + ' 场第 ' + p.index + ' 卷（' + p.value + '，不计场额）', 'quota');
      return ok(s);
    };
    M.submitSession = function (s, args) {
      s = clone(s); startOfAction(s);
      args = args || {};
      if (s.stage !== 'session-end') return fail(s, '当前不在交卷台', 'wrong_stage');
      if (args.signatureId) {
        var r0 = M.designateSignature(s, args.signatureId);
        if (r0.ok) s = r0.state;
      }
      var papers = s.sessionPapers || [];
      var valid = papers.filter(function (p) { return p.status !== 'ruined' && !p.zeroQuota && p.normalStrokes > 0; });
      syncQuota(s);
      var sub = s.submitted || 0;
      // burn at submit
      if (args.burnPaperId) {
        var bp = papers.filter(function (p) { return p.id === args.burnPaperId; })[0];
        if (!bp || bp.id !== s.signatureId) return fail(s, '只能焚压卷', 'bad_burn');
        if (s.burnUsed) return fail(s, '本场已焚稿换宝', 'burn_used');
        s.burnUsed = true; s.signatureId = null; bp.isSignature = false;
        if (args.burnChoice === 'relic') {
          var choice = shopRelicsFor(s).filter(function (r) { return r.rarity === 'common' || r.rarity === 'fine'; })[0];
          if (choice && addRelic(s, choice)) log(s, '焚稿换宝：获得 ' + UI.L(choice.name), 'shop');
        } else { s.resources.silver += 5; s.stats.silverEarned = (s.stats.silverEarned || 0) + 5; log(s, '焚稿换宝：银两 +5', 'shop'); }
      }
      if (valid.length === 0) {
        finishEnding(s, 'paper-unfinished', { early: true, earlyReason: 'no_valid_papers', P: Math.min(computeP(s), 800) });
        return ok(s, [{ type: 'ending' }]);
      }
      var met = sub >= s.quota;
      if (!met) {
        var nextShort = (s.shortfalls || 0) + 1;
        if (nextShort >= 2 || s.session === 3) {
          s.shortfalls = nextShort; s.stats.shortfalls = nextShort;
          log(s, '交卷：' + sub + ' < 场额 ' + s.quota + '（欠额 ' + nextShort + ' 次）→ 榜外', 'shortfall');
          finishEnding(s, 'xiangshi-fail', { early: true, earlyReason: 'shortfall', P: Math.min(computeP(s), linesFor(s.profileId).juren - 1) });
          return ok(s, [{ type: 'shortfall' }, { type: 'ending' }]);
        }
        s.signatures = s.signatures || {};
        if (s.signatureId) s.signatures[s.session] = s.signatureId;
        enterShop(s, false);
        return ok(s, [{ type: 'shortfall' }, { type: 'shop' }]);
      }
      s.signatures = s.signatures || {};
      if (s.signatureId) s.signatures[s.session] = s.signatureId;
      log(s, '交卷：第 ' + s.session + ' 场交卷 ' + sub + ' / 场额 ' + s.quota + ' → 达标', 'quota-pass');
      enterShop(s, true);
      return ok(s, [{ type: 'quota-pass' }, { type: 'shop' }]);
    };
    M.shopChoose = function (s, id) {
      s = clone(s); startOfAction(s);
      if (s.stage !== 'shop' || !s.shop) return fail(s, '当前不在场间', 'wrong_stage');
      if ((s.shop.chooseLeft || 0) <= 0) return fail(s, '三选一已用完', 'no_choice');
      var pool = s.shop.choices || [];
      var item = pool.filter(function (r) { return r.id === id; })[0];
      if (!item) return fail(s, '不在候选之列', 'bad_choice');
      var filled = s.relics.filter(function (r) { return r.slot !== 'consumable'; }).length >= 6;
      if (filled && !has(s, id)) {
        // replace lowest-rarity non-heirloom auto in mock
        var order = { common: 0, fine: 1, rare: 2, epic: 3, legend: 4 };
        var cand = s.relics.filter(function (r) { return r.slot !== 'consumable'; }).map(function (r) { var d = relicDef(s, r.id) || {}; return { r: r, rank: d.kind === '传家宝' ? 99 : (order[d.rarity] != null ? order[d.rarity] : 0) }; }).sort(function (a, b) { return a.rank - b.rank; })[0];
        if (cand) { s.relics = s.relics.filter(function (x) { return x !== cand.r; }); log(s, '主文房已满：替换 ' + UI.L((relicDef(s, cand.r.id) || {}).name || { zh: cand.r.id, en: cand.r.id }), 'shop'); }
      }
      addRelic(s, item);
      s.shop.choices = pool.map(function (r) { return Object.assign({}, r, { chosen: r.id === id }); });
      s.shop.chooseLeft = Math.max(0, (s.shop.chooseLeft || 1) - 1);
      s.shop.silver = s.resources.silver;
      log(s, '三选一：选择 ' + UI.L(item.name), 'shop');
      return ok(s, [{ type: 'shop' }]);
    };
    M.shopBuy = function (s, id, opts) {
      s = clone(s); startOfAction(s);
      opts = opts || {};
      if (s.stage !== 'shop' || !s.shop) return fail(s, '当前不在场间', 'wrong_stage');
      var item = (s.shop.items || []).filter(function (r) { return r.id === id; })[0];
      if (!item) return fail(s, '货架上没有这件', 'bad_item');
      if (item.owned) return fail(s, '已拥有这件', 'already_owned');
      var price = item.price != null ? item.price : (item.cost || 0);
      if (s.resources.silver < price) return fail(s, '银两不足', 'not_enough_silver');
      var isCons = item.slot === 'consumable' || item.rarity === 'consumable';
      var mainFull = s.relics.filter(function (r) { return r.slot !== 'consumable'; }).length >= 6;
      if (!isCons && mainFull && !has(s, id) && !opts.replaceId) return fail(s, '主文房已满，请选择要替换的一件', 'inventory_full');
      if (!isCons && mainFull && !has(s, id) && opts.replaceId) {
        var old = findRelic(s, opts.replaceId);
        if (!old || old.slot === 'consumable') return fail(s, '替换目标无效', 'bad_replace');
        s.relics = s.relics.filter(function (x) { return x !== old; });
      }
      var def = relicDef(s, id) || item;
      if (!addRelic(s, def)) return fail(s, '无法加入文房栏', 'inventory_full');
      s.resources.silver -= price; s.stats.silverSpent = (s.stats.silverSpent || 0) + price;
      s.shop.items = (s.shop.items || []).map(function (r) { return r.id === id ? Object.assign({}, r, { owned: true, canBuy: false }) : r; });
      s.shop.silver = s.resources.silver;
      syncShopServices(s);
      log(s, '购买：' + UI.L(item.name) + '（' + price + ' 两）', 'shop');
      return ok(s, [{ type: 'shop' }]);
    };
    function syncShopServices(s) {
      if (!s.shop) return;
      (s.shop.services || []).forEach(function (sv) { sv.canUse = s.resources.silver >= (sv.price || 0); });
    }
    M.shopRefresh = function (s) {
      s = clone(s); startOfAction(s);
      if (s.stage !== 'shop' || !s.shop) return fail(s, '当前不在场间', 'wrong_stage');
      var cost = s.shop.refreshCost != null ? s.shop.refreshCost : 4;
      if (s.resources.silver < cost) return fail(s, '银两不足（刷新需 ' + cost + ' 两）', 'not_enough_silver');
      s.resources.silver -= cost; s.stats.silverSpent = (s.stats.silverSpent || 0) + cost;
      var owned = (s.shop.items || []).filter(function (r) { return r.owned; }).map(function (r) { return r.id; });
      var fresh = mkShopItems(s).filter(function (r) { return owned.indexOf(r.id) < 0; });
      s.shop.items = fresh;
      s.shop.silver = s.resources.silver; s.shop.canRefresh = true;
      syncShopServices(s);
      log(s, '刷新文房摊：银两 −' + cost, 'shop');
      return ok(s, [{ type: 'shop' }]);
    };
    M.shopService = function (s, id) {
      s = clone(s); startOfAction(s);
      if (s.stage !== 'shop' || !s.shop) return fail(s, '当前不在场间', 'wrong_stage');
      var sv = (s.shop.services || []).filter(function (x) { return x.id === id; })[0];
      if (!sv) return fail(s, '没有这项服务', 'bad_service');
      var price = sv.price != null ? sv.price : 3;
      if (s.resources.silver < price) return fail(s, '银两不足', 'not_enough_silver');
      s.resources.silver -= price; s.stats.silverSpent = (s.stats.silverSpent || 0) + price;
      if (id === 'clinic') { s.resources.body = clamp(s.resources.body + 12, 0, 100); s.resources.mind = clamp(s.resources.mind + 12, 0, 100); log(s, '药铺调养：体力 +12、心神 +12', 'shop'); }
      else { s.resources.mind = clamp(s.resources.mind + 8, 0, 100); log(s, '静心香：心神 +8', 'shop'); }
      s.shop.silver = s.resources.silver;
      syncShopServices(s);
      return ok(s, [{ type: 'shop' }]);
    };
    M.burnForTreasure = function (s, args) {
      s = clone(s); startOfAction(s);
      args = args || {};
      if (s.stage !== 'shop') return fail(s, '当前不在场间', 'wrong_stage');
      if (s.burnUsed) return fail(s, '本场已焚稿换宝', 'burn_used');
      var sig = (s.sessionPapers || []).filter(function (p) { return p.id === s.signatureId && p.status !== 'ruined'; })[0];
      if (!sig) return fail(s, '没有可焚的压卷', 'no_signature');
      s.burnUsed = true; s.signatureId = null; sig.isSignature = false; sig.burned = true;
      if (args.choice === 'relic') {
        var choice = (args.relicId && pickRelic(args.relicId)) || shopRelicsFor(s)[0];
        if (choice) { addRelic(s, choice); log(s, '焚稿换宝：获得 ' + UI.L(choice.name), 'shop'); }
      } else { s.resources.silver += 5; s.stats.silverEarned = (s.stats.silverEarned || 0) + 5; log(s, '焚稿换宝：银两 +5', 'shop'); }
      if (s.shop) { s.shop.silver = s.resources.silver; s.shop.burn = { allowed: false, used: true, options: [] }; }
      return ok(s, [{ type: 'shop' }]);
    };
    M.shopSkip = function (s) {
      s = clone(s); startOfAction(s);
      if (s.stage !== 'shop') return fail(s, '当前不在场间', 'wrong_stage');
      s.shop = null; s.sessionResult = null; s.signatureId = null; s.burnUsed = false;
      if ((s.session || 1) < 3) {
        s.session += 1; s.day = 1; s.paperIndex = 1;
        s.quota = QUOTAS[s.session - 1] || 2400;
        s.sessionPapers = [];
        s.examinerId = examinerForSession(s, s.session);
        s.environmentId = envForSession(s, s.session);
        s.flags.youzhiUsedSession = false; s.flags.jiuzhanUsedSession = false;
        log(s, '进入第 ' + s.session + ' 场：场额 ' + s.quota, 'quota');
        prepEvent(s, 'fixed', s.session === 3 ? 'zhongqiu' : 'fati');
        return ok(s, [{ type: 'quota-pass' }]);
      }
      // session 3 → Gui Bang
      var P = computeP(s);
      var lines = linesFor(s.profileId);
      var passed = P >= lines.juren;
      s.P = P;
      var prof = data().profileById && data().profileById[s.profileId];
      var entries = mockEntries(s, passed);
      s.guiBang = { passed: passed, P: P, line: lines.juren, lines: lines, jurenLine: lines.juren, entries: entries, canStop: true, canGoCapital: true, stopRecommended: s.profileId !== 'ming-wanli', institutionalScript: s.profileId !== 'ming-wanli', ref094: null, message: '' };
      if (!passed) {
        log(s, '桂榜：P ' + P + ' < 中举线 ' + lines.juren + ' → 榜外', 'gui-bang');
        finishEnding(s, 'xiangshi-fail', { P: Math.min(P, lines.juren - 1) });
        return ok(s, [{ type: 'gui-bang' }, { type: 'ending' }]);
      }
      log(s, '桂榜：P ' + P + ' ≥ 中举线 ' + lines.juren + ' → 中举', 'gui-bang');
      s.stage = 'gui-bang'; s.pending = 'guibang';
      return ok(s, [{ type: 'gui-bang' }]);
    };
    function mockEntries(s, passed) {
      var pool = [
        ['沈汝舟', '杭州府'], ['周砚秋', '绍兴府'], ['陈之翰', '宁波府'], ['陆承恩', '嘉兴府'], ['顾惟俭', '湖州府'],
        ['张问渠', '金华府'], ['何景明', '温州府'], ['孙应奎', '台州府'], ['叶梦熊', '处州府'], ['林慎行', '福州府'],
        ['徐文炳', '严州府'], ['赵崇礼', '衢州府'], ['钱惟善', '苏州府'], ['吴敬之', '松江府']
      ];
      var seed = Number(s.seed) || 1;
      var names = s.profileId === 'qing-daoguang-zhejiang' ? pool : [['沈汝舟', '本省'], ['周砚秋', '本省'], ['陈之翰', '本省'], ['陆承恩', '本省'], ['顾惟俭', '本省'], ['张问渠', '本省'], ['何知远', '本省'], ['孙敬之', '本省'], ['叶知秋', '本省'], ['林慎行', '本省']];
      var out = [];
      for (var i = 0; i < 14; i++) { var pick = names[(i + seed) % names.length]; out.push({ name: pick[0], place: pick[1], mine: false, rank: i + 1 }); }
      if (passed) { var at = 3 + (seed % 6); out.splice(at, 0, { name: UI.T('某生', 'A candidate'), place: UI.T('本考区', 'This region'), mine: true, rank: at + 1 }); out.forEach(function (e, i) { e.rank = i + 1; }); }
      return out;
    }
    M.guiBangNext = function (s, args) {
      s = clone(s); startOfAction(s);
      args = args || {};
      var action = args.action || 'stop';
      if (s.stage === 'gui-bang') {
        if (!s.guiBang || !s.guiBang.passed) { finishEnding(s, 'xiangshi-fail', { early: true }); return ok(s, [{ type: 'ending' }]); }
        if (action === 'stop') { finishEnding(s, 'juren-silence', { P: Math.max(computeP(s), linesFor(s.profileId).juren) }); return ok(s, [{ type: 'ending' }]); }
        s.nextGate = { P: s.P != null ? s.P : computeP(s), line: linesFor(s.profileId).juren, options: ['stop', 'capital'], stopRecommended: s.profileId !== 'ming-wanli', institutionalScript: s.profileId !== 'ming-wanli', ref094: null };
        s.stage = 'next-gate'; s.pending = 'next-gate';
        return ok(s, [{ type: 'gui-bang' }]);
      }
      if (s.stage === 'next-gate') {
        if (action === 'stop') { finishEnding(s, 'juren-silence', { P: Math.max(computeP(s), linesFor(s.profileId).juren) }); return ok(s, [{ type: 'ending' }]); }
        // capital → huishi
        var P = s.P != null ? s.P : computeP(s);
        var lines = linesFor(s.profileId);
        var rv = currentReserves(s);
        var vals = rv.map(function (p) { return p.value || 0; });
        var mean = vals.length ? vals.reduce(function (a, b) { return a + b; }, 0) / vals.length : 0;
        var c = clamp(Math.round(20 * mean / 10000) + 3, 0, 20);
        var Pf = P + c;
        var passed = Pf >= lines.huishi;
        s.huishi = { c: c, P: P, P_final: Pf, line: lines.huishi, huishiLine: lines.huishi, passed: passed, meanReserve: Math.round(mean), reserves: vals, cBonus: 3, institutionalScript: s.profileId !== 'ming-wanli', ref094: null };
        s.stage = 'huishi'; s.pending = 'huishi';
        log(s, '会试：P ' + P + ' + c ' + c + ' = ' + Pf + ' 对会试线 ' + lines.huishi + ' → ' + (passed ? '通过' : '落第'), 'huishi');
        return ok(s, [{ type: 'huishi' }]);
      }
      return fail(s, '当前不能处理桂榜', 'wrong_stage');
    };
    M.huishiContinue = function (s) {
      s = clone(s); startOfAction(s);
      if (s.stage !== 'huishi' || !s.huishi) return fail(s, '当前不在会试', 'wrong_stage');
      var h = s.huishi;
      if (!h.passed) { finishEnding(s, 'huishi-fail', { P: h.P_final }); return ok(s, [{ type: 'ending' }]); }
      var lines = linesFor(s.profileId);
      var rv = currentReserves(s);
      var best = rv.slice().sort(function (a, b) { return (b.value || 0) - (a.value || 0); })[0];
      s.dianshi = { choice: null, needsReaction: true, ms: 1000, lines: lines, P: h.P, c: h.c, P_final: h.P_final, reserves: rv, signatureId: best ? best.id : null, result: null };
      s.stage = 'dianshi'; s.pending = 'dianshi';
      return ok(s, [{ type: 'dianshi' }]);
    };
    M.dianshi = function (s, args) {
      s = clone(s); startOfAction(s);
      args = args || {};
      if (s.stage !== 'dianshi' || !s.dianshi) return fail(s, '当前不在殿试', 'wrong_stage');
      var d = s.dianshi;
      var choice = args.choice;
      if (choice !== 'steady' && choice !== 'gamble') return fail(s, '请选择稳或搏', 'bad_choice');
      var dd = 3, band = null, assist = false;
      if (choice === 'gamble') {
        if (!args.reaction) return fail(s, '搏需要先完成读卷反应条', 'reaction_required');
        band = String(args.reaction.band || 'miss').toLowerCase(); if (band === 'edge') band = 'fair';
        var map = { perfect: 9, great: 7, good: 5, fair: 2, miss: 0 };
        dd = map[band] != null ? map[band] : 0;
        assist = !!args.reaction.assist;
      }
      var lines = d.lines || linesFor(s.profileId);
      var Pf = (d.P || 0) + (d.c || 0) + dd;
      var eid;
      if (Pf >= lines.zhuangyuan) eid = 'zhuangyuan';
      else if (Pf >= lines.yijia) eid = 'yijia';
      else eid = 'jinshi';
      d.choice = choice; d.d = dd; d.band = band; d.assist = assist; d.P_final = Pf; d.result = { endingId: eid, P_final: Pf, d: dd, band: band };
      s.dianshi = d;
      log(s, '殿试：' + (choice === 'steady' ? '稳' : '搏') + ' d=' + dd + ' → P_final ' + Pf + '（一甲线 ' + lines.yijia + ' / 状元线 ' + lines.zhuangyuan + '）', 'dianshi');
      finishEnding(s, eid, { P: Pf });
      return ok(s, [{ type: 'dianshi' }, { type: 'ending' }]);
    };
    M.finish = function (s) {
      s = clone(s); startOfAction(s);
      if (s.stage !== 'ending') return fail(s, '尚未到达结局', 'wrong_stage');
      return ok(s);
    };
    M.abandon = function (s) {
      s = clone(s); startOfAction(s);
      if (s.stage === 'ending') return fail(s, '本局已结束', 'already_ended');
      var lines = linesFor(s.profileId || 'qing-daoguang-zhejiang');
      finishEnding(s, 'paper-unfinished', { early: true, earlyReason: 'abandon', P: Math.min(computeP(s), 800) });
      return ok(s, [{ type: 'ending' }]);
    };
    M.retry = function (s) {
      s = clone(s); startOfAction(s);
      var opts = { profileId: s.profileId, familyId: s.familyId, seed: String(Math.floor(100000 + Math.random() * 899999)), lang: s.lang, assist: s.assist };
      var ns = mkRun(opts);
      return { ok: true, state: ns, events: [] };
    };
    M.serialize = function (s) { return JSON.stringify(s); };
    M.deserialize = function (json) { return JSON.parse(json); };
    M.getView = function (s) { return viewOf(s); };
    M.needsReaction = needsReaction;
    M.getReactionSpec = getReactionSpec;
    M._debug = {
      finishEnding: function (s, id, opts) { s = clone(s); finishEnding(s, id, opts || {}); return s; },
      computeP: computeP,
      jumpPaper: function (s, patch) { s = clone(s); if (s.stage !== 'paper') { s.stage = 'paper'; s.paper = makePaper(s); } if (!s.paper) s.paper = makePaper(s); if (s.paper.posture == null) s.paper.posture = 'gong'; Object.assign(s.paper, patch || {}); return s; }
    };
    return M;
  }

  /* ======================================================================
   * 4. Boot / app state
   * ==================================================================== */
  var FORCE_MOCK = /[?&]mock=1\b/.test(root.location.search);
  var FORCE_MUTE = /[?&](?:mute=1|sound=0)\b/.test(root.location.search);
  var realEngine = root.KJ3Engine;
  var mockEngine = createMockEngine();
  var usingMock = FORCE_MOCK || !realEngine || typeof realEngine.createRun !== 'function';
  var engine = usingMock ? mockEngine : realEngine;

  var state = null;
  var ui = {
    screen: 'title', modal: null, modalArg: null, confirm: null, busy: false,
    pickPosture: null, pickQualifyPosture: null, compare: false,
    prologue: { profileId: null, familyId: null, starterId: null, localStep: null, candidates: null, fixedRelic: null, familyRelic: null },
    guibangFound: false,
    nick: settings.nick || '', anon: !!settings.anon,
    submitted: false, submitState: null, myRunId: null, myEntryId: null,
    share: null, codexTab: 'relics', codexFilter: 'all', boardTab: 'overall',
    burn: { open: false, choice: 'silver', targetId: null, relicId: null },
    replayFilter: 'all', logFilter: 'all', tutorialStep: 0, tutorialThen: null,
    endingNew: false, dianshiPick: null, dianshiSig: null, replaceFor: null,
    reviewPending: null, lastStage: null, focusSel: null, skipTutorialOnce: false
  };
  var board = { entries: [], local: localBoard, v2: v2Archive, total: null, updatedAt: null, loading: false, error: null, loaded: false };
  var audio = root.KJ3Audio || null;
  var reactions = root.KJ3Reactions || null;
  var reactionActive = false;

  function lang() { return settings.lang === 'en' ? 'en' : 'zh'; }
  function t(zh, en) { return UI.T(zh, en); }

  /* ---------------- URL / settings ---------------- */
  var DOC_LOCALE = {
    zh: {
      title: '科举模拟 · KEJU SIMULATOR — 灯下铸卷｜一千人入场，一张榜定终身',
      desc: '《科举模拟 / KEJU SIMULATOR》V3「灯下铸卷」：抽一个无法选择的出身，在号舍九天里落笔、添烛、收笔、压卷、交卷。朱批签袋、卷阶卷值、文思泉涌反应条、文房构筑与场额博弈；没有语文题，历史参照 0.94% 只作背景。5–15 分钟，无需登录，可静音。',
      ogTitle: '科举模拟 · KEJU SIMULATOR — 灯下铸卷',
      ogDesc: '一千人入场，一张榜定终身。抽一个无法选择的出身，在号舍九天里铸一张卷：朱批签袋、卷阶卷值、文思泉涌反应条、文房构筑、压卷与场额。没有语文题。',
      twDesc: '一千人入场，一张榜定终身。5–15 分钟的历史模拟：签袋、卷阶、文思反应条、文房构筑与场额博弈；没有语文题。'
    },
    en: {
      title: 'KEJU SIMULATOR — By Candlelight | A thousand enter, one list decides a lifetime',
      desc: 'KEJU SIMULATOR V3 “By Candlelight”: draw a birth you cannot choose, then spend nine days in the cells—stroking, reheating, finishing, signing, submitting. Vermilion slip bags, paper tier and value, the Inspiration surge reaction bar, trinkets and the session quota. No language quiz; the 0.94% historical reference is context only. 5–15 minutes, no login, mute anytime.',
      ogTitle: 'KEJU SIMULATOR — By Candlelight',
      ogDesc: 'A thousand enter; one list decides a lifetime. Draw a birth you cannot choose and forge one paper across nine days in the cells: vermilion slip bags, paper tier and value, the surge reaction bar, trinkets, signatures and the quota. No language quiz.',
      twDesc: 'A thousand enter; one list decides a lifetime. A 5–15 minute historical situation game: slip bags, paper tier, the Inspiration reaction bar, trinkets and the quota. No language quiz.'
    }
  };
  function applyDocumentLocale() {
    try {
      var L = DOC_LOCALE[lang()] || DOC_LOCALE.zh;
      if (doc) doc.title = L.title;
      if (!doc || !doc.querySelector) return;
      var setMeta = function (sel, val) { var el = doc.querySelector(sel); if (el) el.setAttribute('content', val); };
      setMeta('meta[name="description"]', L.desc);
      setMeta('meta[property="og:title"]', L.ogTitle);
      setMeta('meta[property="og:description"]', L.ogDesc);
      setMeta('meta[property="og:locale"]', lang() === 'en' ? 'en_US' : 'zh_CN');
      setMeta('meta[property="og:locale:alternate"]', lang() === 'en' ? 'zh_CN' : 'en_US');
      setMeta('meta[name="twitter:title"]', L.ogTitle);
      setMeta('meta[name="twitter:description"]', L.twDesc);
    } catch (e) { /* ignore */ }
  }
  function initLang() {
    var q = root.location.search || '';
    var m = /[?&]lang=(zh|en)\b/.exec(q);
    if (m) settings.lang = m[1];
    if (!settings.lang) settings.lang = (root.navigator && /^en/i.test(root.navigator.language || '')) ? 'en' : 'zh';
    UI.setLang(lang());
  }
  function syncUrlLang() {
    try {
      var u = new URL(root.location.href);
      if (u.searchParams.has('lang')) { u.searchParams.set('lang', lang()); root.history.replaceState(null, '', u.toString()); }
    } catch (e) { /* ignore */ }
  }
  function pushSetting(key, val) {
    settings[key] = val;
    saveSettings();
    applySettings();
  }
  function applySettings() {
    UI.setLang(lang());
    applyDocumentLocale();
    var reduce = settings.reducedMotion === 'on' || (settings.reducedMotion !== 'off' && root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (doc.documentElement) {
      doc.documentElement.classList.toggle('kj3-reduce', !!reduce);
      doc.documentElement.classList.toggle('kj3-colorblind', !!settings.colorblind);
      doc.documentElement.style.setProperty('--kj3-volume', String(settings.volume != null ? settings.volume : 0.7));
    }
    if (audio) {
      try {
        if (audio.setMuted) audio.setMuted(!!settings.muted || settings.sound === false);
        if (audio.setVolume) audio.setVolume(settings.volume != null ? settings.volume : 0.7);
      } catch (e) { /* ignore */ }
    }
    if (reactions && reactions.setSettings) {
      try {
        reactions.setSettings({
          assist: !!settings.assist, reducedMotion: settings.reducedMotion === 'auto' ? null : settings.reducedMotion === 'on',
          calibrationMs: Number(settings.calibrationMs) || 0, sound: settings.sound !== false && !settings.muted,
          lang: lang(), colorblind: !!settings.colorblind, wideWindow: !!settings.wideWindow, slowPointer: !!settings.slowPointer,
          showSkip: false
        });
      } catch (e) { /* ignore */ }
    }
  }
  function reloadIfLangChanged(prev) {
    if (prev !== lang()) {
      UI.setLang(lang());
      if (state) { try { state = engine.deserialize(engine.serialize(state)); } catch (e) { /* ignore */ } }
      if (state && state.lang !== lang()) { /* engine keeps its own lang for logs; UI lang is enough */ }
      syncUrlLang();
      applySettings();
    }
  }

  /* ---------------- audio ---------------- */
  function sfx(name) {
    if (!audio || !settings.sound || settings.muted) return;
    try { if (audio.sfx) audio.sfx(name); } catch (e) { /* ignore */ }
  }
  function bgm(name) {
    if (!audio) return;
    try { if (audio.bgm) audio.bgm(settings.sound && !settings.muted ? name : null); } catch (e) { /* ignore */ }
  }
  function mapEvents(events) {
    // Semantic names supported by audio-designer's KJ3Audio (aliases fall back silently).
    // NOTE: the reaction module plays its own band sounds; never double-trigger on `reaction`.
    var seen = {};
    (events || []).forEach(function (e) {
      if (!e) return;
      var type = e.type;
      var text = String(e.text || '');
      var name = null;
      if (type === 'great') name = /神来/.test(text) ? 'perfect' : 'great';
      else if (type === 'stroke') name = 'stroke';
      else if (type === 'ruin' || type === 'break') name = 'ruin';
      else if (type === 'wenshi-open') name = 'wenshi-enter';
      else if (type === 'review' || type === 'pattern') name = 'review';
      else if (type === 'quota-pass') name = 'quota-pass';
      else if (type === 'shortfall' || type === 'quota-miss') name = 'shortfall';
      else if (type === 'shop' || type === 'shop-buy') name = 'buy';
      else if (type === 'trigger') name = 'trigger';
      else if (type === 'event' || type === 'night') name = 'event';
      else if (type === 'gui-bang') name = 'gui-bang';
      else if (type === 'huishi') name = 'huishi';
      else if (type === 'dianshi') name = 'dianshi';
      else if (type === 'ending') name = 'ending';
      else if (type === 'session-start') name = 'examiner-change';
      else if (type === 'paper-start') name = 'paper-unroll';
      else if (type === 'paper-end') name = 'finish';
      else if (type === 'upgrade' || type === 'convert' || type === 'recopy') name = 'trigger';
      else if (type === 'reheat') name = 'reheat';
      else if (type === 'burn') name = 'burn';
      else if (type === 'shop-refresh') name = 'refresh';
      else if (type === 'shop-service' || type === 'shop-sell') name = 'buy';
      else if (type === 'reward') name = 'buy';
      else if (type === 'signature') name = 'seal';
      else if (type === 'use') name = 'use';
      else if (type === 'warning') name = 'low-heat';
      else if (type === 'ticket-grant') name = 'draw-slip';
      else if (type === 'perfect-window') name = 'perfect';
      else if (type === 'window-end') name = 'window-end';
      else if (type === 'reaction' || type === 'dianshi-reaction' || type === 'qualify' || type === 'qualify-result') name = null;
      if (name && !seen[name]) { seen[name] = true; sfx(name); }
      if (type === 'ending') bgm('ending');
    });
  }
  function bgmForView(v) {
    if (ui.modal === 'pause' || ui.modal === 'settings') return;
    if (!v) return bgm('title');
    if (v.stage === 'ending') return bgm('ending');
    if (v.stage === 'gui-bang' || v.stage === 'next-gate') return bgm('gui-bang');
    if (v.stage === 'paper' || v.stage === 'qualify' || v.stage === 'event') return bgm(v.wensi && v.wensi.active ? 'wenshi' : (v.day === 3 || v.environment && /rain|夜/.test(L(v.environment.name || '')) ? 'night' : 'day'));
    if (v.stage === 'shop') return bgm('shop');
    if (v.stage === 'huishi') return bgm('huishi');
    if (v.stage === 'dianshi') return bgm('dianshi');
    if (v.stage === 'prologue') return bgm('title');
    return bgm('day');
  }
  function L(x) { return UI.L(x); }

  /* ---------------- codex ---------------- */
  function syncCodex(v) {
    if (!v) return;
    var changed = false;
    function unlock(kind, id) { if (!id) return; if (!codex[kind]) codex[kind] = {}; if (!codex[kind][id]) { codex[kind][id] = true; changed = true; } }
    (v.relics || []).forEach(function (r) { unlock('relics', r.id); });
    (v.consumables || []).forEach(function (r) { unlock('relics', r.id); });
    if (v.prologue) {
      (v.prologue.starterChoices || []).forEach(function (r) { unlock('relics', r.id); });
      if (v.prologue.fixedRelic) unlock('relics', typeof v.prologue.fixedRelic === 'string' ? v.prologue.fixedRelic : v.prologue.fixedRelic.id);
      if (v.prologue.familyRelic) unlock('relics', typeof v.prologue.familyRelic === 'string' ? v.prologue.familyRelic : v.prologue.familyRelic.id);
    }
    if (v.shop) {
      (v.shop.items || []).forEach(function (r) { unlock('relics', r.id); });
      (v.shop.choices || []).forEach(function (r) { unlock('relics', r.id); });
    }
    if (v.examiner) unlock('examiners', v.examiner.id);
    if (v.environment) unlock('examiners', v.environment.id);
    if (v.paper && v.paper.reviews) v.paper.reviews.forEach(function (r) { unlock('reviews', r && (r.id || r)); });
    if (v.lastPaperResult) {
      (v.lastPaperResult.reviews || []).forEach(function (r) { unlock('reviews', r && (r.id || r)); });
      (v.lastPaperResult.patterns || []).forEach(function (p) { unlock('patterns', p && (p.id || p)); });
    }
    (v.sessionPapers || []).forEach(function (p) { (p.reviews || []).forEach(function (r) { unlock('reviews', r && (r.id || r)); }); (p.patterns || []).forEach(function (x) { unlock('patterns', x && (x.id || x)); }); });
    if (v.event) unlock('events', v.event.id);
    if (v.ending && v.ending.id) {
      if (!codex.endings[v.ending.id]) { codex.endings[v.ending.id] = true; ui.endingNew = true; changed = true; }
    }
    if (changed) saveCodex();
  }

  /* ---------------- hydrate & bg ---------------- */
  var SCENES = {
    title: ['assets/art/v3/key/key-title-clean.svg', 'assets/art/v3/key/key-title.svg', 'assets/art/v3/scenes/study-night.svg', 'assets/art/cell/cell-night.svg'],
    prologue: ['assets/art/v3/scenes/examination-hall.svg', 'assets/art/v3/key/key-desk-overlay.svg', 'assets/art/v3/scenes/study-night.svg', 'assets/art/cell/cell-night.svg'],
    qualify: ['assets/art/v3/scenes/examination-hall.svg', 'assets/art/v3/key/key-desk-overlay.svg', 'assets/art/v3/scenes/study-night.svg'],
    paper: ['assets/art/v3/scenes/study-night.svg', 'assets/art/cell/cell-night.svg'],
    'paper-end': ['assets/art/v3/scenes/study-night.svg', 'assets/art/cell/cell-night.svg'],
    event: ['assets/art/v3/scenes/study-night.svg', 'assets/art/cell/cell-night.svg'],
    'session-end': ['assets/art/v3/scenes/study-night.svg', 'assets/art/cell/cell-night.svg'],
    shop: ['assets/art/v3/scenes/shop.svg', 'assets/art/v3/key/key-desk-overlay.svg', 'assets/art/v3/scenes/study-night.svg'],
    'gui-bang': ['assets/art/v3/scenes/gui-bang.svg', 'assets/art/v3/key/key-ending-stage.svg', 'assets/art/v3/scenes/ending-ink.svg'],
    'next-gate': ['assets/art/v3/scenes/gui-bang.svg', 'assets/art/v3/key/key-ending-stage.svg', 'assets/art/v3/scenes/ending-ink.svg'],
    huishi: ['assets/art/v3/scenes/examination-hall.svg', 'assets/art/v3/key/key-desk-overlay.svg', 'assets/art/v3/scenes/study-night.svg'],
    dianshi: ['assets/art/v3/scenes/dianshi.svg', 'assets/art/v3/key/key-ending-stage.svg', 'assets/art/v3/scenes/ending-ink.svg'],
    ending: ['assets/art/v3/key/key-ending-stage.svg', 'assets/art/v3/scenes/ending-ink.svg', 'assets/art/cell/cell-night.svg']
  };
  var EARLY_ENDINGS = ['tongshi-fail', 'kekao-fail', 'collapse-body', 'collapse-mind', 'paper-unfinished'];
  var COLD_ENDINGS = ['xiangshi-fail', 'huishi-fail', 'paper-unfinished', 'collapse-body', 'collapse-mind', 'tongshi-fail', 'kekao-fail', 'kechang-an'];
  function bgFor(view) {
    var st = ui.screen === 'title' ? 'title' : (view && view.stage) || 'title';
    var arr = SCENES[st] || SCENES.paper;
    if (st === 'ending' && view && view.ending && view.ending.id) {
      // Full-bleed ending art first (scene-illustrator designs endings/<id>.svg as a full stage:
      // left/bottom darkened, focus centre-right). key-ending-stage* is the fallback, then ending-ink, then V2 cell.
      var eid = view.ending.id;
      var cold = COLD_ENDINGS.indexOf(eid) >= 0;
      // Full-page backdrop = the ceremonial stage (designed for left title/right scorecard); the dedicated
      // endings/<id>.svg scene is framed in the right column (see endingScreen), exactly 16:9.
      var sceneFile = EARLY_ENDINGS.indexOf(eid) >= 0 ? 'assets/art/v3/endings/early.svg' : 'assets/art/v3/endings/' + eid + '.svg';
      arr = [cold ? 'assets/art/v3/key/key-ending-stage-cold.svg' : 'assets/art/v3/key/key-ending-stage.svg', 'assets/art/v3/scenes/ending-ink.svg', sceneFile, 'assets/art/cell/cell-night.svg'];
    }
    if (st === 'paper' || st === 'event') {
      var envId = view && view.environment && view.environment.id;
      var rain = /rain/.test(envId || '') || (view && view.session === 3 && view.profile && view.profile.id === 'qing-daoguang-zhejiang' && view.stage === 'paper');
      if (rain) arr = ['assets/art/v3/scenes/study-night.svg', 'assets/art/cell/cell-rain.svg'];
    }
    return { a: arr[0] || '', b: arr[1] || '', c: arr[2] || '', arr: arr, scrim: true, title: st === 'title' };
  }
  var LINKS = (function () {
    var path = root.location.pathname || '';
    var inPlay = /\/play\//.test(path);
    var prefix = inPlay ? '../' : '../';
    var oldV = inPlay ? '../play-v2/' : '../play/';
    return {
      oldVersion: oldV,
      deepRead: '../' + (lang() === 'en' ? 'en' : 'zh') + '/exhibition/',
      promo: '../promo/',
      sources: '../' + (lang() === 'en' ? 'en' : 'zh') + '/sources/',
      about: '../' + (lang() === 'en' ? 'en' : 'zh') + '/about/'
    };
  })();
  function refreshLinks() {
    LINKS.deepRead = '../' + (lang() === 'en' ? 'en' : 'zh') + '/exhibition/';
    LINKS.sources = '../' + (lang() === 'en' ? 'en' : 'zh') + '/sources/';
    LINKS.about = '../' + (lang() === 'en' ? 'en' : 'zh') + '/about/';
  }

  function hydrate(raw) {
    if (!raw) return raw;
    var v = raw;
    // fill profiles/families from catalog if only ids
    try {
      var d = data();
      if (v.profile && !v.profile.name && v.profile.id && d.profileById && d.profileById[v.profile.id]) v.profile = Object.assign({}, d.profileById[v.profile.id], v.profile);
      if (v.family && !v.family.name && v.family.id && d.familyById && d.familyById[v.family.id]) v.family = Object.assign({}, d.familyById[v.family.id], v.family);
      // normalize reviews → objects
      function normReviews(arr) {
        if (!Array.isArray(arr)) return arr;
        return arr.map(function (r) {
          if (typeof r === 'string') { var cat = (d.reviewById && d.reviewById[r]) || null; if (!cat && Array.isArray(d.reviews)) cat = d.reviews.filter(function (x) { return x.id === r; })[0]; return cat || { id: r, name: { zh: r, en: r } }; }
          return r;
        });
      }
      if (v.paper && v.paper.reviews) v.paper.reviews = normReviews(v.paper.reviews);
      if (v.lastPaperResult && v.lastPaperResult.reviews) v.lastPaperResult.reviews = normReviews(v.lastPaperResult.reviews);
      if (Array.isArray(v.sessionPapers)) v.sessionPapers.forEach(function (p) { if (p && p.reviews) p.reviews = normReviews(p.reviews); });
      if (Array.isArray(v.allPapers)) v.allPapers.forEach(function (p) { if (p && p.reviews) p.reviews = normReviews(p.reviews); });
      // ending merge with catalog
      if (v.ending && v.ending.id) {
        var def = (d.endingById && d.endingById[v.ending.id]) || null;
        if (def) {
          var merged = {};
          Object.keys(def).forEach(function (k) { merged[k] = def[k]; });
          Object.keys(v.ending).forEach(function (k) { if (v.ending[k] !== undefined && v.ending[k] !== null) merged[k] = v.ending[k]; });
          v.ending = merged;
        }
      }
      // relic enrichment
      function enrichRelic(r) {
        if (!r || typeof r !== 'object') return r;
        var cat = (d.relicById && d.relicById[r.id]) || null;
        if (!cat && Array.isArray(d.relics)) cat = d.relics.filter(function (x) { return x.id === r.id; })[0];
        if (!cat) return r;
        var out = {};
        Object.keys(cat).forEach(function (k) { out[k] = cat[k]; });
        Object.keys(r).forEach(function (k) { if (r[k] !== undefined && r[k] !== null) out[k] = r[k]; });
        // engine view localises history to a label string; keep the catalog's rich history object for notes/sources
        if (typeof out.history === 'string') {
          out.historyLabel = out.history;
          if (cat.history && typeof cat.history === 'object') out.history = cat.history;
        }
        if (r.icon) out.icon = r.icon;
        return out;
      }
      if (Array.isArray(v.relics)) v.relics = v.relics.map(enrichRelic);
      if (Array.isArray(v.consumables)) v.consumables = v.consumables.map(enrichRelic);
      if (v.prologue) {
        // engine's prologue profiles/families are slim; merge the catalog for card copy (unique/mechanics/historicalRef)
        if (Array.isArray(v.prologue.profiles)) v.prologue.profiles = v.prologue.profiles.map(function (p) {
          var cat = p && p.id && d.profileById && d.profileById[p.id];
          if (!cat) return p;
          var out = {}; Object.keys(cat).forEach(function (k) { out[k] = cat[k]; }); Object.keys(p).forEach(function (k) { if (p[k] !== undefined && p[k] !== null) out[k] = p[k]; });
          if (!out.historicalRef && cat.historicalRef) out.historicalRef = cat.historicalRef;
          if (!out.unique && cat.unique) out.unique = cat.unique;
          return out;
        });
        if (Array.isArray(v.prologue.families)) v.prologue.families = v.prologue.families.map(function (f) {
          var cat = f && f.id && d.familyById && d.familyById[f.id];
          if (!cat) return f;
          var out = {}; Object.keys(cat).forEach(function (k) { out[k] = cat[k]; }); Object.keys(f).forEach(function (k) { if (f[k] !== undefined && f[k] !== null) out[k] = f[k]; });
          return out;
        });
        if (Array.isArray(v.prologue.starterChoices)) v.prologue.starterChoices = v.prologue.starterChoices.map(enrichRelic);
        if (typeof v.prologue.fixedRelic === 'string') v.prologue.fixedRelic = (d.relicById && d.relicById[v.prologue.fixedRelic]) || v.prologue.fixedRelic;
        if (typeof v.prologue.familyRelic === 'string') v.prologue.familyRelic = (d.relicById && d.relicById[v.prologue.familyRelic]) || v.prologue.familyRelic;
      }
      if (v.examiner && v.examiner.id && d.examinerById && d.examinerById[v.examiner.id]) {
        var exCat = d.examinerById[v.examiner.id];
        var exOut = Object.assign({}, exCat, v.examiner);
        Object.keys(exCat).forEach(function (k) { if (exOut[k] == null || exOut[k] === '' || (Array.isArray(exOut[k]) && exOut[k].length === 0)) exOut[k] = exCat[k]; });
        v.examiner = exOut;
      }
      if (v.environment && v.environment.id && d.examinerById && d.examinerById[v.environment.id]) {
        var envCat = d.examinerById[v.environment.id];
        var envOut = Object.assign({}, envCat, v.environment);
        Object.keys(envCat).forEach(function (k) { if (envOut[k] == null || envOut[k] === '' || (Array.isArray(envOut[k]) && envOut[k].length === 0)) envOut[k] = envCat[k]; });
        v.environment = envOut;
      }
      // guiBang lines fallback
      if (v.guiBang && !v.guiBang.lines) v.guiBang.lines = linesFor((v.profile && v.profile.id) || 'qing-daoguang-zhejiang');
      if (v.nextGate && !v.nextGate.lines) v.nextGate.lines = linesFor((v.profile && v.profile.id) || 'qing-daoguang-zhejiang');
      if (v.dianshi && !v.dianshi.lines) v.dianshi.lines = linesFor((v.profile && v.profile.id) || 'qing-daoguang-zhejiang');
      // ---- real-engine adaptations (all safe no-ops for the mock) ----
      // 1) sessionResult fallback (engine uses lastSessionResult; shop has its own copy)
      if (!v.sessionResult) v.sessionResult = v.lastSessionResult || (v.shop && v.shop.lastSessionResult) || null;
      if (v.shop) {
        var sh = v.shop;
        // reward choices come as ids in the engine; map to relic objects for cards
        if (Array.isArray(sh.choices)) sh.choices = sh.choices.map(function (c) {
          if (typeof c === 'string') { var rr = (d.relicById && d.relicById[c]) || null; return rr ? enrichRelic(Object.assign({}, rr)) : { id: c, name: c }; }
          return enrichRelic(c);
        });
        if (Array.isArray(sh.services)) sh.services = sh.services.map(function (sv) {
          return Object.assign({}, sv, { price: sv.price != null ? sv.price : sv.cost, canUse: sv.canUse != null ? sv.canUse : (sv.available !== false && !sv.used) });
        });
        if (Array.isArray(sh.items)) sh.items = sh.items.map(function (it) {
          var out = Object.assign({}, it);
          if (out.kind === 'consumable' || out.rarity === 'consumable') out.slot = 'consumable';
          return enrichRelic(out);
        });
        if (sh.burn && sh.burn.allowed == null) sh.burn.allowed = !!sh.burn.available && !sh.burn.used;
        if (sh.canSkip == null) sh.canSkip = true;
      }
      // 2) gui bang entries: engine uses isPlayer; map to UI shape
      if (v.guiBang) {
        if (Array.isArray(v.guiBang.entries)) v.guiBang.entries = v.guiBang.entries.map(function (e) {
          return Object.assign({}, e, { mine: !!(e && (e.isPlayer || e.mine)), name: (e && e.name) || '—' });
        });
        if (v.guiBang.lines == null) v.guiBang.lines = linesFor((v.profile && v.profile.id) || 'qing-daoguang-zhejiang');
        if (v.guiBang.total == null && Array.isArray(v.guiBang.entries)) v.guiBang.total = v.guiBang.entries.length;
      }
      if (v.nextGate && v.nextGate.lines == null) v.nextGate.lines = linesFor((v.profile && v.profile.id) || 'qing-daoguang-zhejiang');
      // 3) session papers: blank/zeroQuota mapping + review objects
      if (Array.isArray(v.sessionPapers)) v.sessionPapers.forEach(function (p) {
        if (!p) return;
        if (p.blank) p.zeroQuota = true;
        if (p.destroyed) p.status = p.status || 'ruined';
      });
      if (Array.isArray(v.papers)) v.papers.forEach(function (p) { if (p && p.blank) p.zeroQuota = true; });
      // 4) shop/last session passed flags for banner
      if (v.sessionResult && v.sessionResult.shortfall != null && v.sessionResult.passed == null) v.sessionResult.passed = !v.sessionResult.shortfall;
      // 5) ending: keep catalog nameI18n for EN subtitle; expose ending.share string as-is
      if (v.ending && v.ending.id) {
        if (!v.ending.nameI18n && d.endingById && d.endingById[v.ending.id] && d.endingById[v.ending.id].name) v.ending.nameI18n = d.endingById[v.ending.id].name;
      }
      // 6) gui-bang failed -> engine keeps us on gui-bang until guiBangNext; the UI offers "see ending"
      // quotaInfo fallbacks
      if (!v.quotaInfo) {
        var amount = v.quota != null ? v.quota : 0;
        var submitted = v.submitted != null ? v.submitted : 0;
        v.quotaInfo = { quota: amount, baseQuota: amount, submittedTotal: submitted, signature: null, signatureId: v.signatureId || null, shortfalls: v.shortfalls || 0, remaining: Math.max(0, amount - submitted), papers: v.sessionPapers || [], burnUsed: false };
      }
    } catch (e) { /* never break rendering for a hydration issue */ }
    return v;
  }

  function currentView() {
    if (!state) return null;
    try { return hydrate(engine.getView(state)); } catch (e) { console.error('[KJ3App] getView failed', e); return null; }
  }

  /* ======================================================================
   * 5. Persistence
   * ==================================================================== */
  var saveTimer = null;
  function saveRun(immediate) {
    if (!state) return;
    if (state.stage === 'ending') { lsDel(KEYS.run); savedRun = null; return; }
    try {
      var v = engine.getView(state);
      var meta = {
        profileId: state.profileId || (v.profile && v.profile.id) || null,
        familyId: state.familyId || (v.family && v.family.id) || null,
        profileLabel: v.profile ? L(v.profile.short || v.profile.name) : '',
        stage: v.stage, session: v.session || 1, day: v.day || 1,
        savedAt: Date.now()
      };
      var payload = { v: 3, savedAt: Date.now(), meta: meta, state: engine.serialize(state) };
      lsSet(KEYS.run, payload);
      savedRun = payload;
    } catch (e) { /* ignore */ }
  }
  function clearRun() { lsDel(KEYS.run); savedRun = null; }

  /* ======================================================================
   * 6. Render
   * ==================================================================== */
  var appEl = null, modalEl = null, toastEl = null, liveEl = null, reactionHost = null;
  var toastTimer = null;
  function toast(msg, kind) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.className = 'kj3-toast is-show' + (kind ? ' kj3-toast--' + kind : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.className = 'kj3-toast'; }, 3600);
  }
  function announce(msg) {
    if (!liveEl) return;
    liveEl.textContent = '';
    setTimeout(function () { if (liveEl) liveEl.textContent = msg; }, 30);
  }
  function buildCtx() {
    var v = ui.screen === 'title' ? (state ? currentView() : null) : currentView();
    refreshLinks();
    var ctx = {
      ui: ui, settings: settings, codex: codex, saved: savedRun,
      view: v, board: board, share: ui.share,
      links: LINKS, data: data(), isMock: usingMock,
      bg: bgFor(v), scrim: bgFor(v).scrim, rain: !!(v && v.environment && /rain/.test(v.environment.id || '')) || (v && v.stage === 'ending' && /rain|xiangshi|paper|huishi/.test((v.ending && v.ending.id) || ''))
    };
    return ctx;
  }
  function render(opts) {
    opts = opts || {};
    if (state && state.stage && state.stage !== 'event' && ui.lastEventChoice && Date.now() - (ui.lastEventChoice.at || 0) > 100) ui.lastEventChoice = null;
    var prevAct = null, prevId = null;
    try { var ae = doc.activeElement; if (ae && ae.getAttribute) { prevAct = ae.getAttribute('data-act'); prevId = ae.id; } } catch (e) { /* ignore */ }
    var prevStageKey = ui.lastStage;
    var ctx = buildCtx();
    var v = ctx.view;
    if (v) syncCodex(v);
    var stageKey = (ui.screen === 'title' ? 'title' : '') + '|' + ((v && v.stage) || '') + '|' + (v && v.ending ? v.ending.id : '') + '|e:' + ((v && v.event && v.event.id) || '') + '|p:' + ((v && v.paperIndex) || '') + '|' + (ui.modal ? (typeof ui.modal === 'string' ? ui.modal : ui.modal.type) : '') + '|' + (ui.confirm ? 'confirm' : '');
    var html;
    try { html = UI.screen(ctx); } catch (e) { console.error('[KJ3App] screen render failed', e); html = '<div class="kj3-screen"><main id="kj3-main" class="kj3-fallback"><div class="kj3-sheet"><h1>渲染出错 / Render error</h1><p>' + UI.esc(String(e && e.message || e)) + '</p><button type="button" class="kj3-btn kj3-btn--primary" data-act="go-title">回到标题</button></div></main></div>'; }
    if (appEl) {
      appEl.innerHTML = html + UI.overlay(ctx);
      appEl.setAttribute('aria-busy', 'false');
    }
    if (modalEl) {
      try { modalEl.innerHTML = UI.modal(ctx); } catch (e2) { console.error('[KJ3App] modal render failed', e2); modalEl.innerHTML = ''; }
    }
    var modalOpen = !!(ui.modal || ui.confirm);
    if (doc.body) doc.body.classList.toggle('kj3-modal-open', modalOpen);
    ui.lastStage = stageKey;
    var stageChanged = prevStageKey !== stageKey;
    if (stageChanged && !modalOpen && opts.scroll !== false) {
      try { root.scrollTo(0, 0); } catch (e) { /* ignore */ }
    }
    bgmForView(v);
    afterRender(stageChanged, prevAct, prevId, modalOpen);
  }
  function afterRender(stageChanged, prevAct, prevId, modalOpen) {
    // image load/error fallback for relic icons
    try {
      var imgs = appEl.querySelectorAll('img[data-relic-ico]');
      imgs.forEach(function (img) {
        if (img.complete) { if (img.naturalWidth > 0) img.parentNode.classList.add('is-loaded'); else img.parentNode.classList.add('is-broken'); }
        img.addEventListener('load', function () { img.parentNode.classList.add('is-loaded'); });
        img.addEventListener('error', function () { img.parentNode.classList.add('is-broken'); });
      });
    } catch (e) { /* ignore */ }
    // focus
    try {
      if (modalOpen) {
        trapFocusInit();
        return;
      }
      if (ui.focusSel) {
        var f = doc.querySelector(ui.focusSel);
        ui.focusSel = null;
        if (f && f.focus) { f.focus({ preventScroll: true }); return; }
      }
      if (!stageChanged && prevAct) {
        var same = doc.querySelector('[data-act="' + prevAct + '"]' + (prevId ? '#' + prevId : ''));
        if (same && !same.disabled && same.offsetParent !== null && same.getAttribute('data-act') !== 'open-relic') { same.focus({ preventScroll: true }); return; }
      }
      var auto = doc.querySelector('[data-autofocus="1"]:not([disabled])');
      if (auto) { auto.focus({ preventScroll: true }); return; }
      if (stageChanged) {
        var main = doc.getElementById('kj3-main');
        if (main) { main.focus({ preventScroll: true }); return; }
      }
      // paper stage: focus the primary stroke button so Space/Enter keeps working
      var st = doc.querySelector('[data-act="stroke"]:not([disabled]), [data-act="q-stroke"]:not([disabled])');
      if (st && (!doc.activeElement || doc.activeElement === doc.body)) { st.focus({ preventScroll: true }); return; }
    } catch (e) { /* ignore */ }
  }
  var lastFocusBeforeModal = null;
  function trapFocusInit() {
    var m = modalEl && modalEl.querySelector('.kj3-modal');
    if (!m) return;
    if (m.contains(doc.activeElement)) return;
    var target = m.querySelector('[data-autofocus="1"], .kj3-modal-close, button:not([disabled]), a[href], input, select, textarea');
    if (target && target.focus) { setTimeout(function () { try { target.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }, 0); }
  }
  function focusables(rootEl) {
    if (!rootEl) return [];
    return Array.prototype.slice.call(rootEl.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter(function (el) { return el.offsetParent !== null || el === doc.activeElement; });
  }

  /* ======================================================================
   * 7. Reaction orchestration
   * ==================================================================== */
  function buildReactionSpec(base) {
    var spec = Object.assign({}, base || {});
    spec.lang = lang();
    spec.assist = !!settings.assist;
    spec.auto = !!settings.auto;
    spec.reducedMotion = settings.reducedMotion === 'on' || (settings.reducedMotion !== 'off' && root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    spec.calibrationMs = Number(settings.calibrationMs) || 0;
    spec.colorblind = !!settings.colorblind;
    if (settings.wideWindow) spec.wideWindow = true;
    if (settings.slowPointer) spec.slowPointer = true;
    return spec;
  }
  function fallbackReaction(spec) {
    // Minimal no-module fallback: quick visual bar with Space/click; never blocks the flow.
    return new Promise(function (resolve) {
      if (settings.auto || !reactions) {
        var res = { band: 'good', r: 1.5, d: 0, ms: null, assist: true, fallback: true };
        if (settings.auto) res.auto = true;
        setTimeout(function () { resolve(res); }, 180);
        return;
      }
      resolve({ band: 'miss', r: 0.6, d: 1, ms: null, timeout: true, fallback: true });
    });
  }
  async function runReaction(spec) {
    if (reactionActive) return null;
    reactionActive = true;
    try { doc.body.classList.add('kj3-reacting'); } catch (e0) { /* ignore */ }
    var host = reactionHost || doc.getElementById('kj3-reaction-host');
    var app = doc.getElementById('app');
    var built = buildReactionSpec(spec);
    var result = null;
    try {
      if (app) app.inert = true;
      if (!host) {
        host = doc.createElement('div'); host.id = 'kj3-reaction-host'; doc.body.appendChild(host);
      }
      if (reactions && typeof reactions.run === 'function' && !(settings.auto && !reactions.geometry)) {
        if (reactions.setSettings) { try { reactions.setSettings({ assist: !!settings.assist, reducedMotion: settings.reducedMotion === 'auto' ? null : settings.reducedMotion === 'on', calibrationMs: Number(settings.calibrationMs) || 0, sound: settings.sound !== false && !settings.muted, lang: lang(), colorblind: !!settings.colorblind, wideWindow: !!settings.wideWindow, slowPointer: !!settings.slowPointer }); } catch (e) { /* ignore */ } }
        result = await reactions.run(built, { mount: host });
      } else if (settings.auto) {
        result = { band: 'good', r: 1.5, d: 0, ms: null, assist: true, auto: true, fallback: true };
      } else {
        result = await fallbackReaction(built);
      }
    } catch (e) {
      console.warn('[KJ3App] reaction failed; using fallback', e);
      result = { band: 'good', r: 1.5, d: 0, ms: null, assist: true, fallback: true };
    } finally {
      reactionActive = false;
      try { doc.body.classList.remove('kj3-reacting'); } catch (e1) { /* ignore */ }
      if (app) app.inert = false;
      if (host) host.innerHTML = '';
    }
    if (!result || typeof result !== 'object') result = { band: 'miss', r: 0.6, d: 1, ms: null };
    if (result.cancelled) return null;
    return result;
  }

  /* ======================================================================
   * 8. Engine call helper
   * ==================================================================== */
  function call(fn, args) {
    try {
      var res = fn.apply(engine, args || []);
      if (res && typeof res.then === 'function') return res;
      return Promise.resolve(res);
    } catch (e) {
      console.error('[KJ3App] engine call threw', e);
      return Promise.resolve({ ok: false, error: String(e && e.message || e), code: 'exception' });
    }
  }
  var engineMethods = null;
  function hasEngineMethod(name) {
    if (!engine) return false;
    if (engineMethods === null) {
      engineMethods = {};
      Object.keys(engine).forEach(function (k) { if (typeof engine[k] === 'function') engineMethods[k] = true; });
    }
    return !!engineMethods[name];
  }
  async function doAction(method, args, opts) {
    opts = opts || {};
    if (ui.busy) return { ok: false, error: t('操作进行中…', 'Working…') };
    if (!hasEngineMethod(method)) {
      toast(t('引擎暂不支持该操作：', 'Engine does not support: ') + method, 'error');
      return { ok: false, error: 'unsupported' };
    }
    ui.busy = true;
    try {
      // Engine actions are free functions: fn(state, ...args) (same for the built-in mock).
      var res = await call(engine[method], [state].concat(args || []));
      if (res && res.ok === false) {
        if (!opts.silent) { toast(res.error || t('操作不可用', 'Action unavailable'), 'error'); announce(res.error || 'error'); }
        if (res.code === 'inventory_full' && method === 'shopBuy') { ui.replaceFor = (args && args[0]) || null; }
        return res;
      }
      if (res && res.state) { state = res.state; }
      else if (res && res.stage) { state = res; }
      if (res && Array.isArray(res.events)) mapEvents(res.events);
      saveRun();
      return res || { ok: true };
    } catch (e) {
      console.error('[KJ3App] action failed', method, e);
      toast(t('操作出错：', 'Action failed: ') + String(e && e.message || e), 'error');
      return { ok: false, error: String(e && e.message || e) };
    } finally {
      ui.busy = false;
    }
  }

  /* ---- receipt snapshots (deltas are not in engine lastStroke; compute from before/after) ---- */
  function snapOf(v) {
    if (!v || !v.paper) return null;
    var p = v.paper, r = v.resources || {}, w = v.wensi || {};
    return {
      tier: p.level != null ? p.level : (p.tier != null ? p.tier : 0),
      value: Number(p.value) || 0,
      wensi: w.value != null ? Number(w.value) : (Number(r.wensi) || 0),
      heat: Number(r.heat != null ? r.heat : r.lamp) || 0,
      body: Number(r.body) || 0,
      mind: Number(r.mind) || 0,
      silver: Number(r.silver) || 0
    };
  }
  function afterSnapOf(v) {
    if (!v || !v.paper) return null;
    var p = v.paper, r = v.resources || {}, w = v.wensi || {};
    return {
      tier: p.level != null ? p.level : (p.tier != null ? p.tier : 0),
      value: Number(p.value) || 0,
      wensi: w.value != null ? Number(w.value) : (Number(r.wensi) || 0),
      heat: Number(r.heat != null ? r.heat : r.lamp) || 0,
      body: Number(r.body) || 0,
      mind: Number(r.mind) || 0,
      silver: Number(r.silver) || 0
    };
  }
  function recordStrokeDelta(before, res) {
    var v = currentView();
    var after = afterSnapOf(v);
    if (!before || !after) { ui.lastDeltas = null; ui.prevAfter = null; return; }
    ui.lastDeltas = { tier: after.tier - before.tier, value: after.value - before.value, wensi: after.wensi - before.wensi, heat: after.heat - before.heat, body: after.body - before.body, mind: after.mind - before.mind };
    ui.prevAfter = before;
    var triggers = [];
    (res && Array.isArray(res.events) ? res.events : []).forEach(function (e) {
      if (!e) return;
      if (e.type === 'trigger' && e.text) triggers.push({ text: e.text });
      else if (e.type === 'upgrade' && e.text) triggers.push({ text: e.text });
      else if (e.type === 'convert' && e.text) triggers.push({ text: e.text });
      else if (e.type === 'recopy' && e.text) triggers.push({ text: e.text });
    });
    ui.lastTriggers = triggers;
  }
  function clearStrokeDelta() { ui.lastDeltas = null; ui.prevAfter = null; ui.lastTriggers = null; }

  /* ======================================================================
   * 9. Actions
   * ==================================================================== */
  function closeModal(silent) {
    ui.modal = null; ui.modalArg = null; ui.confirm = null;
    if (!silent) render({ scroll: false });
  }
  function openModal(type, arg) {
    ui.modal = { type: type, arg: arg || null };
    ui.modalArg = arg || null;
    ui.confirm = null;
    render({ scroll: false });
  }
  function setConfirm(cfg) {
    ui.confirm = cfg;
    ui.modal = null;
    render({ scroll: false });
  }
  function noConfirm() { ui.confirm = null; render({ scroll: false }); }

  async function startNewRun(opts) {
    root.__KJ3_DEBUG_RUN = false;
    opts = opts || {};
    var prev = lang();
    var seed = opts.seed || null;
    if (!seed) {
      var q = root.location.search || '';
      var m = /[?&]seed=([^&]+)/.exec(q);
      if (m) seed = decodeURIComponent(m[1]);
    }
    var newState;
    try {
      var isFirst = opts.tutorial != null ? !!opts.tutorial : (!settings.tutorialSeen && !settings.tutorialSkipped);
      if (usingMock) {
        newState = mockEngine.createRun({ seed: seed || undefined, lang: lang(), assist: !!settings.assist, tutorial: isFirst });
      } else {
        newState = engine.createRun({ seed: seed || undefined, lang: lang(), assist: !!settings.assist, tutorial: isFirst });
      }
    } catch (e) {
      console.error('[KJ3App] createRun failed', e);
      toast(t('无法开始新局：', 'Could not start a run: ') + String(e && e.message || e), 'error');
      return;
    }
    state = newState;
    ui.screen = 'game'; ui.modal = null; ui.confirm = null; ui.submitted = false; ui.submitState = null; ui.myRunId = null; ui.myEntryId = null;
    ui.prologue = { profileId: null, familyId: null, starterId: null, localStep: null, candidates: null, fixedRelic: null, familyRelic: null };
    ui.pickPosture = null; ui.pickQualifyPosture = null; ui.compare = false; ui.guibangFound = false; ui.burn = { open: false, choice: 'silver', targetId: null, relicId: null }; ui.endingNew = false; ui.dianshiPick = null; ui.dianshiSig = null;
    saveRun();
    render();
  }
  async function resumeRun() {
    if (!savedRun) return;
    try {
      var st = usingMock ? mockEngine.deserialize(savedRun.state) : engine.deserialize(savedRun.state);
      var v = usingMock ? mockEngine.getView(st) : engine.getView(st);
      if (!v || !v.stage) throw new Error('invalid save');
      state = st; ui.screen = 'game';
      ui.prologue = { profileId: v.prologue ? v.prologue.profileId : null, familyId: v.prologue ? v.prologue.familyId : null, starterId: null, localStep: null, candidates: null, fixedRelic: null, familyRelic: null };
      ui.modal = null; ui.confirm = null;
      ui.submitted = false; ui.submitState = null; ui.endingNew = false;
      render();
      toast(t('已恢复上次进度', 'Run restored'));
    } catch (e) {
      console.error('[KJ3App] resume failed', e);
      clearRun();
      toast(t('存档无法读取，已清除；请开始新局。', 'Save could not be read and was cleared; start a new run.'), 'error');
      render();
    }
  }

  var ACTIONS = {
    /* ---------- global ---------- */
    'toggle-lang': function () {
      var prev = lang();
      settings.lang = prev === 'en' ? 'zh' : 'en';
      saveSettings();
      reloadIfLangChanged(prev);
      render({ scroll: false });
      if (ui.modal) { /* keep modal open in new lang */ }
    },
    'set-lang': function (el) {
      var l = el.getAttribute('data-lang');
      if (l !== 'zh' && l !== 'en') return;
      var prev = lang();
      settings.lang = l; saveSettings(); reloadIfLangChanged(prev); render({ scroll: false });
    },
    'toggle-sound': function () {
      var nowMuted = !(settings.muted || settings.sound === false);
      settings.muted = nowMuted; settings.sound = !nowMuted;
      saveSettings(); applySettings();
      if (!nowMuted) { try { if (audio && audio.init) audio.init(); } catch (e) { /* ignore */ } sfx('sfx-ui-click'); }
      render({ scroll: false });
      toast(nowMuted ? t('已静音', 'Muted') : t('声音已开启', 'Sound on'));
    },
    'open-settings': function () { openModal('settings'); },
    'open-help': function () { openModal('help'); },
    'open-codex': function () { openModal('codex'); },
    'open-leaderboard': function () { openModal('leaderboard'); loadBoard(ui.boardTab || 'overall'); },
    'open-log': function () { openModal('log'); },
    'open-pause': function () { openModal('pause'); },
    'close-modal': function () { closeModal(); },
    'modal-backdrop': function (el, ev) { if (ev && ev.target === el) closeModal(); },
    'confirm-no': function () { noConfirm(); },
    'confirm-yes': async function () {
      var c = ui.confirm;
      if (!c) return;
      ui.confirm = null;
      if (c.run) { await c.run(); }
      else render({ scroll: false });
    },
    'go-title': function () {
      if (ui.screen === 'game' && state && currentView() && currentView().stage !== 'ending') {
        openModal('pause');
        return;
      }
      ui.screen = 'title'; ui.modal = null; ui.confirm = null;
      render();
    },
    'pause-home': function () {
      ui.modal = null; ui.confirm = null; ui.screen = 'title';
      if (state && state.stage !== 'ending') saveRun(true);
      render();
    },
    'open-tutorial': function (el) {
      ui.tutorialStep = 0;
      if (ui.screen === 'title' && !ui.tutorialThen) ui.tutorialThen = null;
      openModal('tutorial');
    },
    'tutorial-next': function () { ui.tutorialStep = Math.min(3, (ui.tutorialStep || 0) + 1); render({ scroll: false }); },
    'tutorial-prev': function () { ui.tutorialStep = Math.max(0, (ui.tutorialStep || 0) - 1); render({ scroll: false }); },
    'tutorial-skip': async function () {
      settings.tutorialSeen = true; settings.tutorialSkipped = true; saveSettings();
      var then = ui.tutorialThen; var first = !!ui.firstRunPending; ui.tutorialThen = null; ui.firstRunPending = false; closeModal(true);
      if (then === 'start') await startNewRun({ tutorial: first }); else render({ scroll: false });
    },
    'tutorial-done': async function () {
      settings.tutorialSeen = true; saveSettings();
      var then = ui.tutorialThen; var first = !!ui.firstRunPending; ui.tutorialThen = null; ui.firstRunPending = false; closeModal(true);
      if (then === 'start') await startNewRun({ tutorial: first }); else render({ scroll: false });
      toast(t('教程完成 · 随时可在设置里重看', 'Tutorial done · replay it anytime in Settings'));
    },
    'set-reduced': function (el) {
      var v = el.getAttribute('data-value');
      settings.reducedMotion = v === 'on' ? 'on' : v === 'off' ? 'off' : 'auto';
      saveSettings(); applySettings(); render({ scroll: false });
    },
    /* ---------- title ---------- */
    'start-game': async function () {
      var isFirstRun = !settings.tutorialSeen && !settings.tutorialSkipped;
      if (isFirstRun && !ui.skipTutorialOnce) {
        // Snapshot the first-run flag BEFORE the tutorial marks itself seen, so the engine still grants
        // the first-run guarantee (first stroke guaranteed Fine, first surge window = 1 practice stroke).
        ui.firstRunPending = true;
        ui.tutorialStep = 0; ui.tutorialThen = 'start';
        openModal('tutorial');
        return;
      }
      await startNewRun({ tutorial: isFirstRun });
    },
    'resume-run': function () { resumeRun(); },
    'discard-run': function () {
      setConfirm({ title: t('放弃上次进度？', 'Discard the saved run?'), lines: [t('存档将被清除，无法恢复。', 'The saved run will be deleted and cannot be restored.')], yes: t('放弃存档', 'Discard'), no: t('保留', 'Keep'), danger: true, run: function () { clearRun(); ui.screen = 'title'; render(); toast(t('已清除存档', 'Save discarded')); } });
    },
    /* ---------- prologue ---------- */
    'prologue-pick': function (el) {
      var kind = el.getAttribute('data-kind'), id = el.getAttribute('data-id');
      var p = ui.prologue;
      if (kind === 'profile') { p.profileId = id; }
      else if (kind === 'family') { p.familyId = id; }
      else if (kind === 'starter') { p.starterId = id; }
      render({ scroll: false });
    },
    'prologue-back': function () {
      var v = currentView();
      var step = (ui.prologue.localStep || (v && v.prologue && v.prologue.step) || 'profile');
      if (step === 'family') { ui.prologue.localStep = 'profile'; }
      else if (step === 'starter') { ui.prologue.localStep = 'family'; }
      else if (step === 'briefing') { ui.prologue.localStep = 'starter'; }
      render({ scroll: false });
    },
    'prologue-next': async function () {
      var v = currentView();
      var p = v && v.prologue || {};
      var step = ui.prologue.localStep || p.step || 'profile';
      if (step === 'profile') {
        var pid = ui.prologue.profileId || p.profileId;
        if (!pid) return;
        var r = await doAction('chooseProfile', [pid]);
        if (r.ok) { ui.prologue.localStep = null; ui.prologue.profileId = pid; }
      } else if (step === 'family') {
        var fid = ui.prologue.familyId || p.familyId;
        if (!fid) return;
        var r2 = await doAction('chooseFamily', [fid]);
        if (r2.ok) { ui.prologue.localStep = null; ui.prologue.familyId = fid; var nv = currentView(); if (nv && nv.prologue) ui.prologue.candidates = nv.prologue.starterChoices || null; }
      } else if (step === 'starter') {
        var sid = ui.prologue.starterId;
        if (!sid) return;
        var r3 = await doAction('chooseStarter', [sid]);
        if (r3.ok) { ui.prologue.localStep = null; }
      }
      render();
    },
    'prologue-enter': async function () {
      var r = await doAction('startRun', []);
      if (r.ok) { ui.prologue.localStep = null; render(); }
      else render({ scroll: false });
    },
    'prologue-reroll': async function () {
      var r = await doAction('rerollStarter', []);
      if (r.ok) { ui.prologue.starterId = null; var nv = currentView(); if (nv && nv.prologue) ui.prologue.candidates = nv.prologue.starterChoices || null; sfx('sfx-ui-click'); }
      render({ scroll: false });
    },
    /* ---------- qualify ---------- */
    'q-pick': function (el) { ui.pickQualifyPosture = el.getAttribute('data-posture'); render({ scroll: false }); },
    'q-begin': async function () {
      var v = currentView();
      var posture = ui.pickQualifyPosture || 'gong';
      var r = await doAction('beginQualifyPaper', [{ posture: posture }]);
      if (r.ok) { ui.focusSel = '[data-act="q-stroke"]'; ui.pickQualifyPosture = null; }
      render();
    },
    'q-stroke': async function () {
      if (ui.busy) return;
      var before = snapOf(currentView());
      var r = await doAction('stroke', [{}]);
      if (r.ok) { sfx('sfx-brush-1'); recordStrokeDelta(before, r); ui.focusSel = '[data-act="q-stroke"]'; }
      render();
    },
    'q-finish': async function () {
      var v = currentView();
      var q = v && v.qualify || {};
      var tier = (q.paper && (q.paper.level != null ? q.paper.level : q.paper.tier)) || 0;
      setConfirm({
        title: t('收笔并判定资格卷？', 'Close and judge the qualifying paper?'),
        lines: [t('资格卷 3 笔，卷阶 ≥1 即过；破卷或卷阶为 0 则止步，不进入乡试。', '3 strokes; tier ≥1 passes. A ruin or tier 0 stops the run before the provincial sessions.')],
        preview: '<p>' + t('当前卷阶', 'Current tier') + ' <b>+' + tier + '</b> · ' + t('过线', 'pass line') + ' <b>≥1</b></p>',
        yes: t('收笔判定', 'Close & judge'), no: t('再想想', 'Wait'), danger: false,
        run: async function () { var r = await doAction('finishQualifyPaper', []); if (r.ok) { ui.focusSel = null; } render(); }
      });
    },
    'q-skip': function () {
      setConfirm({
        title: t('自动完成资格卷？', 'Auto-play the qualifying paper?'),
        lines: [t('系统会按当前笔法随机落 3 笔并立即收笔判定，结果照常计入本局。', 'Three random strokes are drawn with your current posture and judged immediately; the result counts normally.')],
        yes: t('自动完成', 'Auto-play'), no: t('我自己写', 'Write it myself'), danger: false,
        run: async function () { await doAction('skipQualify', []); render(); }
      });
    },
    /* ---------- paper ---------- */
    'pick-posture': function (el) { ui.pickPosture = el.getAttribute('data-posture'); sfx('sfx-ui-click'); render({ scroll: false }); },
    'open-paper': async function () {
      if (!ui.pickPosture) return;
      var r = await doAction('beginPaper', [{ posture: ui.pickPosture }]);
      if (r.ok) { ui.pickPosture = null; ui.focusSel = '[data-act="stroke"]'; }
      render();
    },
    'toggle-compare': function () { ui.compare = !ui.compare; render({ scroll: false }); },
    'stroke': async function () {
      if (ui.busy || reactionActive) return;
      var v = currentView();
      if (!v || v.stage !== 'paper' || !v.paper) return;
      if (v.paper.canStroke === false) { toast(t('现在不能落笔（看下方原因）', 'Cannot stroke right now (see reason)')); return; }
      if (v.paper.posture == null) { toast(t('请先开卷选择笔法', 'Choose a posture first')); return; }
      var needReaction = false;
      try { needReaction = typeof engine.needsReaction === 'function' ? !!engine.needsReaction(state) : !!(v.paper && v.paper.needsReaction); } catch (e) { needReaction = !!(v.paper && v.paper.needsReaction); }
      var reaction = null;
      if (needReaction) {
        var spec = null;
        try { spec = typeof engine.getReactionSpec === 'function' ? engine.getReactionSpec(state) : null; } catch (e2) { spec = null; }
        if (!spec) spec = { mode: 'window', key: 'window', session: v.session, paperTier: v.paper.level || 0, posture: v.paper.posture, assistAllowed: true, strokeIndex: (v.wensi && v.wensi.windowTotal || 3) - (v.wensi && v.wensi.windowLeft || 0) + 1, windowStrokes: v.wensi && v.wensi.windowTotal || 3, rSum: v.wensi && v.wensi.rSum || 0 };
        if (settings.auto) {
          reaction = { band: 'good', r: 1.5, d: 0, ms: null, assist: true, auto: true };
        } else {
          reaction = await runReaction(spec);
          if (reaction === null) return;
          if (reaction && reaction.band) { announce(t('反应结果：', 'Reaction: ') + UI.bandInfo(reaction.band).label); }
        }
      }
      var before = snapOf(currentView());
      var r = await doAction('stroke', [{ reaction: reaction || undefined }]);
      if (r.ok) {
        recordStrokeDelta(before, r);
        ui.focusSel = '[data-act="stroke"]';
      }
      render();
    },
    'reheat': async function () {
      if (ui.busy) return;
      var r = await doAction('reheat', []);
      if (r.ok) { ui.focusSel = '[data-act="stroke"]'; }
      render();
    },
    'finish-paper': function () {
      var v = currentView();
      if (!v || !v.paper) return;
      if (v.paper.canFinish === false) { toast(t('文思泉涌尚未完成，请先按完助笔', 'Finish the surge window first')); return; }
      if (v.wensi && v.wensi.active && v.wensi.windowLeft > 0) { toast(t('文思泉涌尚未完成，请先按完助笔', 'Finish the surge window first')); return; }
      var p = v.paper;
      var q = v.quotaInfo || {};
      var tier = p.level != null ? p.level : (p.tier != null ? p.tier : 0);
      var val = Number(p.value) || 0;
      var done = (v.sessionPapers || []).filter(function (x) { return x && x.status !== 'ruined' && !x.zeroQuota; }).reduce(function (a, x) { return a + (Number(x.value) || 0); }, 0);
      var totalAfter = done + (p.status === 'ruined' ? 0 : val);
      var diff = (q.quota || v.quota || 0) - totalAfter;
      var lines = [
        t('本卷当前：卷阶 +' + tier + ' · 卷值 ' + UI.num(val) + '。', 'Current: tier +' + tier + ' · value ' + UI.num(val) + '.'),
        t('收笔后不可再落笔；将抽 1–2 枚卷评（20% 出 2 枚），并结算卷式。', 'Once closed, no more strokes; 1–2 reviews are drawn (20% chance of 2) and patterns settle.'),
        t('本场已定稿合计（含本卷、不含压卷）约 ' + UI.num(totalAfter) + ' / 场额 ' + UI.num(q.quota || v.quota || 0) + '。', 'Session drafted total (incl. this paper, excl. signature) ≈ ' + UI.num(totalAfter) + ' / quota ' + UI.num(q.quota || v.quota || 0) + '.')
      ];
      if (diff > 0) lines.push(t('若其余卷不变，本场仍差 ' + UI.num(diff) + '；本场还剩 ' + Math.max(0, 3 - (v.day || 1)) + ' 天可写。', 'If other papers stay as they are, ' + UI.num(diff) + ' short; ' + Math.max(0, 3 - (v.day || 1)) + ' day(s) remain in this session.'));
      setConfirm({
        title: t('收笔定稿？', 'Close this paper?'),
        kicker: t('不可撤销', 'Cannot be undone'),
        lines: lines,
        preview: '<p><b>' + t('第', 'Paper ') + (v.paperIndex || p.index || '') + t(' 卷', '') + '</b> · ' + t('卷阶', 'Tier') + ' <b>+' + tier + '</b> · ' + t('卷值', 'Value') + ' <b>' + UI.num(val) + '</b></p>',
        yes: t('收笔定稿', 'Close the paper'), no: t('再写一笔', 'Keep writing'), danger: true,
        run: async function () {
          var idx = v.paperIndex || (v.paper && v.paper.index) || 1;
          var sess = v.session || 1;
          var r = await doAction('finishPaper', []);
          clearStrokeDelta();
          if (r.ok) {
            var nv = currentView();
            var res = nv && nv.lastPaperResult;
            if (res && nv.stage !== 'ending') {
              var arg = Object.assign({ index: idx, session: sess, paperIndex: idx }, res);
              ui.modal = { type: 'review', arg: arg }; ui.modalArg = arg;
            }
          }
          render();
        }
      });
    },
    'review-continue': async function () {
      ui.modal = null; ui.modalArg = null;
      var v = currentView();
      if (v && v.stage === 'paper-end' && hasEngineMethod('continueAfterPaper')) { await doAction('continueAfterPaper', []); }
      render();
    },
    'continue-paper': async function () {
      if (hasEngineMethod('continueAfterPaper')) await doAction('continueAfterPaper', []); 
      render();
    },
    'open-relic': function (el) {
      var id = el.getAttribute('data-id'), kind = el.getAttribute('data-kind') || 'relic';
      openModal('relic', { id: id, kind: kind });
    },
    'use-consumable': async function (el) {
      var id = el.getAttribute('data-id');
      var r = await doAction('useConsumable', [id]);
      if (r.ok) { closeModal(true); render(); }
    },
    /* ---------- event / night ---------- */
    'event-choose': async function (el) {
      var id = el.getAttribute('data-id');
      if (ui.busy) return;
      var v = currentView();
      var ev = (v && v.event) || {};
      var opt = (ev.options || []).filter(function (o) { return o && o.id === id; })[0] || {};
      var isNight = ev.kind === 'night';
      var r;
      if (isNight && hasEngineMethod('nightChoose')) r = await doAction('nightChoose', [id]);
      else r = await doAction('eventChoose', [id]);
      if (r && r.ok === false && isNight && hasEngineMethod('eventChoose')) r = await doAction('eventChoose', [id]);
      if (r && r.ok !== false) {
        ui.lastEventChoice = { name: L(ev.name) || '', label: L(opt.label) || '', preview: L(opt.preview) || '', at: Date.now() };
        sfx('sfx-event-card');
      }
      render();
    },
    'event-skip': async function () {
      var v = currentView();
      var ev = (v && v.event) || {};
      var r = await doAction('eventSkip', []);
      if (r && r.ok !== false) { ui.lastEventChoice = { name: L(ev.name) || '', label: t('跳过', 'Skipped'), preview: '', at: Date.now() }; }
      render();
    },
    /* ---------- session-end ---------- */
    'designate-signature': async function (el) {
      var id = el.getAttribute('data-id');
      var r = await doAction('designateSignature', [id]);
      render();
    },
    'toggle-burn': function () { ui.burn.open = !ui.burn.open; render({ scroll: false }); },
    'burn-choice': function (el) { ui.burn.choice = el.getAttribute('data-choice') || 'silver'; render({ scroll: false }); },
    'submit-session': function () {
      var v = currentView();
      if (!v) return;
      var q = v.quotaInfo || {};
      var diff = (q.quota || 0) - (q.submittedTotal || 0);
      var short = q.shortfalls || 0;
      var valid = (v.sessionPapers || []).filter(function (p) { return p && p.status !== 'ruined' && !p.destroyed && !p.zeroQuota && !p.blank && (p.totalStrokes == null ? (p.normalStrokes == null || p.normalStrokes > 0) : p.totalStrokes > 0); });
      var burning = ui.burn.open && ui.burn.targetId !== null && ui.burn.targetId !== undefined ? ui.burn.targetId : null;
      var sig = (v.sessionPapers || []).filter(function (p) { return p && p.id === q.signatureId; })[0] || null;
      var lines = [];
      var danger = false;
      if (valid.length === 0) {
        lines.push(t('本场没有有效成卷：交卷后将以「卷未完成」结束本局。', 'No valid paper this session: submitting ends the run as “paper unfinished”.'));
        danger = true;
      } else if (diff > 0) {
        var nextShort = short + 1;
        danger = true;
        if (nextShort >= 2 || (v.session || 1) === 3) {
          lines.push(t('交卷合计 ' + UI.num(q.submittedTotal || 0) + ' < 场额 ' + UI.num(q.quota || 0) + '：这是第 ' + Math.min(2, nextShort) + ' 次欠额' + ((v.session || 1) === 3 ? '（第 3 场未达）' : '') + '，交卷后将榜外。', 'Submitted ' + UI.num(q.submittedTotal || 0) + ' < quota ' + UI.num(q.quota || 0) + ': shortfall ' + Math.min(2, nextShort) + ((v.session || 1) === 3 ? ' (session 3 missed)' : '') + ' — submitting sends you outside the list .'));
        } else {
          lines.push(t('交卷合计 ' + UI.num(q.submittedTotal || 0) + ' < 场额 ' + UI.num(q.quota || 0) + '：本场欠额 1/2。本场无银两、无文房三选一；第 2 次欠额或第 3 场未达将榜外。', 'Submitted ' + UI.num(q.submittedTotal || 0) + ' < quota ' + UI.num(q.quota || 0) + ': shortfall 1/2. No silver, no trinket choice; a second shortfall or missing session 3 means outside the list.'));
        }
      } else {
        lines.push(t('交卷合计 ' + UI.num(q.submittedTotal || 0) + ' ≥ 场额 ' + UI.num(q.quota || 0) + '：达标 +' + UI.num(diff < 0 ? -diff : 0) + '，进入场间。', 'Submitted ' + UI.num(q.submittedTotal || 0) + ' ≥ quota ' + UI.num(q.quota || 0) + ': met +' + UI.num(diff < 0 ? -diff : 0) + ', on to the interlude.'));
      }
      lines.push(t('确认后本场交卷结果不可更改。', 'The submission cannot be changed afterwards.'));
      if (sig) lines.push(t('压卷：第 ' + (sig.index != null ? sig.index : '?') + ' 卷（' + UI.num(sig.value || 0) + '，不计场额）。', 'Signature: paper ' + (sig.index != null ? sig.index : '?') + ' (' + UI.num(sig.value || 0) + ', excluded from quota).'));
      setConfirm({
        title: t('确认交卷？', 'Submit this session?'),
        kicker: t('第 ' + (v.session || 1) + ' 场 · 交卷台', 'Session ' + (v.session || 1) + ' · Submit desk'),
        lines: lines,
        yes: t('确认交卷', 'Submit'), no: t('再检查一下', 'Review again'), danger: danger,
        run: async function () {
          var args = {};
          if (q.signatureId) args.signatureId = q.signatureId;
          if (ui.burn.open && sig && !(q.burnUsed)) { args.burnPaperId = sig.id; args.burnChoice = ui.burn.choice === 'relic' ? 'relic' : 'silver'; }
          var r = await doAction('submitSession', [args]);
          if (r.ok) { ui.burn = { open: false, choice: 'silver', targetId: null, relicId: null }; }
          render();
        }
      });
    },
    /* ---------- shop ---------- */
    'shop-choose': async function (el) {
      var id = el.getAttribute('data-id');
      var r = await doAction('shopChoose', [id]);
      render();
    },
    'shop-buy': async function (el) {
      var id = el.getAttribute('data-id');
      var key = el.getAttribute('data-key') || id;
      if (ui.replaceFor) return;
      var v = currentView();
      var owned = (v && v.relics || []).filter(function (r) { return r && r.slot !== 'consumable'; });
      var item = v && v.shop && (v.shop.items || []).filter(function (r) { return r.id === id || r.key === key; })[0];
      var isCons = item && (item.kind === 'consumable' || item.slot === 'consumable' || item.rarity === 'consumable');
      if (usingMock && item && !isCons && owned.length >= 6 && !(v.relics || []).some(function (r) { return r.id === id; })) {
        ui.replaceFor = id;
        render({ scroll: false });
        return;
      }
      var r = await doAction('shopBuy', [key]);
      if (r && r.ok === false) {
        if (r.code === 'inventory_full') toast(t('主文房已满（6/6）：先在下方卖出一件，再回来买。', 'Main slots full (6/6): sell one below first, then come back.'), 'warn');
        else if (r.code === 'no_item' && key !== id) { await doAction('shopBuy', [id]); }
      }
      render({ scroll: false });
    },
    'shop-sell': function (el) {
      var id = el.getAttribute('data-id');
      var v = currentView();
      var owners = v && v.shop && v.shop.sell && v.shop.sell.ownerRelics || [];
      var r0 = owners.filter(function (x) { return x && x.id === id; })[0];
      setConfirm({
        title: t('卖出一件文房？', 'Sell this trinket?'),
        lines: [t('卖出后不可撤回；主文房空出一格，可继续购买。', 'The sale is final; it frees one main slot for a purchase.')],
        preview: '<p>' + esc(r0 ? L(r0.name) : id) + ' → <b>+' + (r0 && r0.sellPrice != null ? r0.sellPrice : '?') + ' ' + t('两', 'silver') + '</b></p>',
        yes: t('卖出', 'Sell'), no: t('取消', 'Cancel'), danger: true,
        run: async function () { await doAction('shopSell', [id]); render({ scroll: false }); }
      });
    },
    'shop-replace-pick': async function (el) {
      var replaceId = el.getAttribute('data-id');
      var buyId = ui.replaceFor;
      ui.replaceFor = null;
      if (!buyId) return;
      var r = await doAction('shopBuy', [buyId, { replaceId: replaceId }]);
      render({ scroll: false });
    },
    'shop-replace-cancel': function () { ui.replaceFor = null; render({ scroll: false }); },
    'shop-refresh': async function () {
      var r = await doAction('shopRefresh', []);
      render({ scroll: false });
    },
    'shop-skip': async function () {
      if (ui.busy) return;
      var v = currentView();
      if (v && v.shop && (v.shop.chooseLeft || 0) > 0) {
        setConfirm({ title: t('还有三选一没选，直接进入下一场？', 'Leave the reward pick unchosen?'), lines: [t('未选的三选一奖励会作废。', 'An unchosen reward is forfeited.')], yes: t('直接继续', 'Continue'), no: t('回去选', 'Go back'), danger: false, run: async function () { await doAction('shopSkip', []); render(); } });
        return;
      }
      await doAction('shopSkip', []);
      render();
    },
    'shop-service': async function (el) {
      var id = el.getAttribute('data-id');
      var r = await doAction('shopService', [id]);
      render({ scroll: false });
    },
    'shop-clinic': async function () {
      var r = await doAction('shopClinic', []);
      render({ scroll: false });
    },
    'shop-burn': function (el) {
      var v = currentView();
      var opts = v && v.shop && v.shop.burn && v.shop.burn.options || [];
      var target = opts.filter(function (o) { return o && o.canBurn !== false; })[0];
      var pid = (el && el.getAttribute && el.getAttribute('data-paper')) || (target && target.paperId) || null;
      if (!pid) { toast(t('没有可焚的压卷或本场已焚稿', 'No burnable signature or already used')); return; }
      setConfirm({
        title: t('焚稿换宝：焚掉压卷？', 'Burn the signature paper?'),
        lines: [t('压卷将被焚毁，失去会试加成 c 与殿试呈卷；换来 +5 银两（每场 1 次），心神 −2。', 'The signature is destroyed, losing metropolitan bonus c and the palace reserve; in return +5 silver (once per session), mind −2.'), t('压卷不计场额，所以本次交卷结果不变。', 'The signature is excluded from the quota, so this submission’s total does not change.')],
        preview: '<p>' + t('压卷', 'Signature') + ' · ' + t('卷值', 'value') + ' <b>' + UI.num(target && target.value != null ? target.value : 0) + '</b></p>',
        yes: t('焚稿换 +5 银两', 'Burn for +5 silver'), no: t('取消', 'Cancel'), danger: true,
        run: async function () { await doAction('burnForTreasure', [{ paperId: pid, choice: 'silver' }]); render(); }
      });
    },
    /* ---------- gui bang / huishi / dianshi ---------- */
    'guibang-find': function () { ui.guibangFound = true; sfx('sfx-board-drum'); announce(t('已找到你的名字', 'Found your name')); render({ scroll: false }); },
    'guibang-next': function (el) {
      var action = el.getAttribute('data-action') || 'stop';
      var v = currentView();
      var stage = v && v.stage;
      if (action === 'stop') {
        setConfirm({
          title: t('止步 · 以举人身份结束？', 'Stop as a juren?'),
          lines: [t('止步后本局结束，结局为「举人 · 止步」。你仍可以重新开一局赴京会试。', 'The run ends as “Juren — Stopped”. You can start a new run to try the capital.'), (v && v.profile && v.profile.id !== 'ming-wanli') ? t('清三剧本的赴京段为制度剧本；止步是默认推荐。', 'For the Qing scripts the capital stretch is an institutional script; stopping is the recommended default.') : t('明剧本亦可赴京；止步同样为举人结局。', 'The Ming script may also go to the capital; stopping also ends as a juren.')],
          yes: t('止步 · 看结局', 'Stop · see ending'), no: t('再想想', 'Wait'), danger: false,
          run: async function () { await doAction('guiBangNext', [{ action: 'stop' }]); render(); }
        });
        return;
      }
      doAction('guiBangNext', [{ action: 'capital' }]).then(function () { render(); });
    },
    'huishi-continue': async function () {
      var r = await doAction('huishiContinue', []);
      render();
    },
    'dianshi-choice': function (el) { ui.dianshiPick = el.getAttribute('data-choice'); render({ scroll: false }); },
    'dianshi-signature': function (el) {
      ui.dianshiSig = el.getAttribute('data-id');
      render({ scroll: false });
    },
    'dianshi-go': async function () {
      if (ui.busy || reactionActive) return;
      var v = currentView();
      if (!v || v.stage !== 'dianshi') return;
      var choice = ui.dianshiPick;
      if (choice !== 'steady' && choice !== 'gamble') return;
      var sigId = ui.dianshiSig || (v.dianshi && v.dianshi.signatureId) || null;
      var args = { choice: choice };
      if (sigId) args.signatureId = sigId;
      if (choice === 'gamble') {
        var spec = null;
        try { spec = typeof engine.getReactionSpec === 'function' ? engine.getReactionSpec(state) : null; } catch (e) { spec = null; }
        if (!spec) spec = { mode: 'dianshi', key: 'dianshi', posture: 'dianshi', ms: 1000, assistAllowed: true, session: 3, tier: 'standard' };
        var reaction;
        if (settings.auto) reaction = { band: 'good', r: 1.5, d: 0, ms: null, assist: true, auto: true };
        else {
          reaction = await runReaction(spec);
          if (reaction === null) return;
          if (reaction && reaction.band) announce(t('读卷结果：', 'Reading: ') + UI.bandInfo(reaction.band).label);
        }
        args.reaction = reaction;
      }
      var r = await doAction('dianshi', [args]);
      if (r && r.ok === false && r.code === 'reaction_required') {
        toast(t('搏需要先完成读卷反应条', 'Gamble needs the reaction bar first'), 'error');
      }
      render();
    },
    'finish-ending': async function () {
      var v = currentView();
      if (v && (v.stage === 'gui-bang' || v.stage === 'next-gate') && hasEngineMethod('guiBangNext')) {
        // engine keeps the failed list on stage 'gui-bang'; guiBangNext({action:'stop'}) builds xiangshi-fail
        await doAction('guiBangNext', [{ action: 'stop' }]);
      } else if (hasEngineMethod('finish')) {
        await doAction('finish', []);
      }
      render();
    },
    /* ---------- ending ---------- */
    'ending-share': function () { buildShareAndOpen(); },
    'ending-replay': function () { openModal('replay'); },
    'ending-retry': async function () {
      if (!hasEngineMethod('retry')) { await startNewRun(); return; }
      var r = await doAction('retry', []);
      if (r && r.ok) {
        ui.screen = 'game'; ui.modal = null; ui.confirm = null;
        ui.submitted = false; ui.submitState = null; ui.myRunId = null; ui.myEntryId = null; ui.endingNew = false; ui.guibangFound = false;
        ui.prologue = { profileId: null, familyId: null, starterId: null, localStep: null, candidates: null, fixedRelic: null, familyRelic: null };
        ui.pickPosture = null; ui.dianshiPick = null; ui.dianshiSig = null; ui.burn = { open: false, choice: 'silver', targetId: null, relicId: null };
        clearStrokeDelta();
        var nv = currentView();
        if (nv && nv.prologue) { ui.prologue.profileId = nv.prologue.profileId || null; ui.prologue.familyId = nv.prologue.familyId || null; }
        saveRun(); render(); toast(t('已重开一局（同剧本同家世，新 seed）', 'New run started (same script & household, new seed)'));
      } else { await startNewRun(); }
    },
    'ending-new-profile': function () { startNewRun(); },
    'submit-score': async function (ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      await submitScore(false);
    },
    'local-score': async function () { await submitScore(true); },
    'copy-seed': function () {
      var v = currentView();
      copyText(String(v && v.seed || '')).then(function (ok) { toast(ok ? t('已复制 seed', 'Seed copied') : t('复制失败', 'Copy failed')); });
    },
    'ending-board': function () { openModal('leaderboard'); loadBoard('overall'); },
    /* ---------- board / codex / log / replay ---------- */
    'board-tab': function (el) {
      ui.boardTab = el.getAttribute('data-tab') || 'overall';
      if (ui.boardTab === 'v2') { v2Archive = loadV2Archive(); board.v2 = v2Archive; }
      loadBoard(ui.boardTab);
      render({ scroll: false });
    },
    'board-refresh': function () { loadBoard(ui.boardTab || 'overall').then(function () { render({ scroll: false }); }); },
    'codex-tab': function (el) { ui.codexTab = el.getAttribute('data-tab') || 'relics'; render({ scroll: false }); },
    'codex-filter': function (el) { ui.codexFilter = el.getAttribute('data-filter') || 'all'; render({ scroll: false }); },
    'log-filter': function (el) { ui.logFilter = el.getAttribute('data-filter') || 'all'; render({ scroll: false }); },
    'replay-filter': function (el) { ui.replayFilter = el.getAttribute('data-filter') || 'all'; render({ scroll: false }); },
    'share-copy': function () {
      var txt = ui.share && ui.share.text || '';
      copyText(txt).then(function (ok) { toast(ok ? t('分享文案已复制', 'Share text copied') : t('复制失败，请长按选择', 'Copy failed; select manually')); });
    },
    /* ---------- dangerous ---------- */
    'clear-save': function () {
      setConfirm({ title: t('放弃本局存档？', 'Discard the saved run?'), lines: [t('当前进度将被清除，无法恢复。', 'Current progress will be cleared and cannot be restored.')], yes: t('放弃存档', 'Discard'), no: t('取消', 'Cancel'), danger: true, run: function () { clearRun(); ui.modal = null; ui.confirm = null; if (ui.screen === 'game') { ui.screen = 'title'; state = null; } render(); toast(t('存档已清除', 'Save cleared')); } });
    },
    'clear-codex': function () {
      setConfirm({ title: t('清空图鉴与本机榜？', 'Clear codex & local list?'), lines: [t('图鉴、本机 V3 榜与旧版 V2 本机归档将被清空；线上金榜不受影响；旧 keju.* 键不会被删除。', 'Codex, local V3 list and the V2 local archive will be cleared; the online list is untouched; old keju.* keys are not deleted.')], yes: t('清空', 'Clear'), no: t('取消', 'Cancel'), danger: true, run: function () { codex = { relics: {}, endings: {}, reviews: {}, events: {}, examiners: {}, patterns: {}, achievements: {}, runs: 0 }; saveCodex(); localBoard = []; saveLocalBoard(); board.local = localBoard; ui.modal = null; ui.confirm = null; render({ scroll: false }); toast(t('已清空图鉴与本机榜', 'Codex & local list cleared')); } });
    },
    'abandon-run': function () {
      setConfirm({ title: t('放弃本局？', 'Abandon this run?'), lines: [t('将以「卷未完成」结束本局并记入结局；进度不可恢复。', 'The run ends as “paper unfinished” and is recorded as an ending; progress cannot be restored.')], yes: t('放弃本局', 'Abandon'), no: t('继续写', 'Keep writing'), danger: true, run: async function () {
        ui.modal = null; ui.confirm = null;
        if (hasEngineMethod('abandon')) { await doAction('abandon', []); }
        else { clearRun(); ui.screen = 'title'; }
        render();
      } });
    },
    'practice-reaction': async function () {
      var spec = { mode: 'window', key: 'window', tier: 'casual', session: 1, paperTier: 0, posture: 'gong', assistAllowed: true, strokeIndex: 1, windowStrokes: 3, rSum: 0, practice: true, practiceCount: 2, label: { zh: '练习 · 反应条', en: 'Practice · reaction bar' } };
      if (reactionActive) return;
      if (!reactions) { toast(t('练习条暂不可用（反应模块未加载）', 'Practice unavailable (reaction module missing)')); return; }
      var host = reactionHost || doc.getElementById('kj3-reaction-host');
      var app = doc.getElementById('app');
      reactionActive = true;
      try {
        if (app) app.inert = true;
        var built = buildReactionSpec(spec);
        var r = null;
        if (typeof reactions.practice === 'function') r = await reactions.practice(built, { mount: host });
        else if (typeof reactions.run === 'function') r = await reactions.run(Object.assign({}, built, { practice: true }), { mount: host });
        if (r) {
          var hit = r.stats && r.stats.hitRate != null ? Math.round(r.stats.hitRate * 100) + '%' : '';
          toast(t('练习完成：', 'Practice: ') + UI.bandInfo(r.band || 'good').label + (hit ? ' · ' + t('命中率 ', 'hit rate ') + hit : ''));
        }
      } catch (e) { console.warn('[KJ3App] practice failed', e); toast(t('练习条出错', 'Practice error'), 'error'); }
      finally { reactionActive = false; if (app) app.inert = false; if (host) host.innerHTML = ''; }
    }
  };

  /* ---------------- delegated events ---------------- */
  async function onAct(act, el, ev) {
    var fn = ACTIONS[act];
    if (!fn) { if (act) console.warn('[KJ3App] unknown action', act); return; }
    try { await fn(el, ev); } catch (e) { console.error('[KJ3App] action error', act, e); toast(t('操作出错', 'Action error'), 'error'); }
  }
  function bindEvents() {
    doc.addEventListener('click', function (ev) {
      var tgt = ev.target;
      if (!tgt || !tgt.closest) return;
      var el = tgt.closest('[data-act]');
      if (!el) return;
      var act = el.getAttribute('data-act');
      if (act === 'modal-backdrop') { if (ev.target === el) { ev.preventDefault(); onAct(act, el, ev); } return; }
      if (el.tagName === 'A' && el.getAttribute('href') && el.getAttribute('href') !== '#') return; // real link
      if (el.disabled) return;
      ev.preventDefault();
      onAct(act, el, ev);
    }, false);
    doc.addEventListener('submit', function (ev) {
      var f = ev.target;
      if (f && f.getAttribute && f.getAttribute('data-form') === 'submit') {
        ev.preventDefault();
        submitScore(false);
      }
    }, false);
    doc.addEventListener('change', function (ev) {
      var el = ev.target;
      if (!el || !el.getAttribute) return;
      if (el.getAttribute('data-model') === 'anon') { ui.anon = !!el.checked; settings.anon = ui.anon; saveSettings(); }
      else if (el.getAttribute('data-model') === 'nick') { ui.nick = String(el.value || '').slice(0, 16); settings.nick = ui.nick; saveSettings(); }
      else if (el.hasAttribute('data-setting')) {
        var key = el.getAttribute('data-setting');
        pushSetting(key, !!el.checked);
        render({ scroll: false });
      } else if (el.hasAttribute('data-setting-range')) {
        var key2 = el.getAttribute('data-setting-range');
        var val = Number(el.value);
        if (key2 === 'volume') { pushSetting('volume', clamp(val / 100, 0, 1)); var out = el.parentNode && el.parentNode.querySelector('output'); if (out) out.textContent = Math.round(val) + '%'; }
        else if (key2 === 'calibrationMs') { pushSetting('calibrationMs', clamp(val || 0, -100, 100)); var out2 = el.parentNode && el.parentNode.querySelector('output'); if (out2) out2.textContent = (val > 0 ? '+' : '') + Math.round(val) + ' ms'; }
        else render({ scroll: false });
      }
    }, false);
    doc.addEventListener('input', function (ev) {
      var el = ev.target;
      if (!el || !el.getAttribute) return;
      if (el.getAttribute('data-model') === 'nick') { ui.nick = String(el.value || '').slice(0, 16); }
      if (el.hasAttribute('data-setting-range')) {
        var key = el.getAttribute('data-setting-range');
        var out = el.parentNode && el.parentNode.querySelector('output');
        if (out && key === 'volume') out.textContent = Math.round(Number(el.value)) + '%';
        if (out && key === 'calibrationMs') { var v = Number(el.value) || 0; out.textContent = (v > 0 ? '+' : '') + v + ' ms'; }
      }
    }, false);
    doc.addEventListener('keydown', onKeydown, false);
    // image error fallback (capture, error doesn't bubble)
    doc.addEventListener('error', function (ev) {
      var el = ev.target;
      if (el && el.tagName === 'IMG' && el.hasAttribute('data-relic-ico')) {
        if (el.parentNode) el.parentNode.classList.add('is-broken');
      }
    }, true);
    doc.addEventListener('load', function (ev) {
      var el = ev.target;
      if (el && el.tagName === 'IMG' && el.hasAttribute('data-relic-ico')) {
        if (el.parentNode) el.parentNode.classList.add('is-loaded');
      }
    }, true);
    // auto-save on tab hide; pause reaction handled by module
    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden) { saveRun(true); if (audio && audio.pause) { try { audio.pause(); } catch (e) { /* ignore */ } } }
    });
    root.addEventListener('beforeunload', function () { saveRun(true); });
  }

  /* ---------------- keyboard ---------------- */
  function isTyping(el) {
    if (!el || !el.tagName) return false;
    var tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
  }
  function isInteractive(el) {
    if (!el || !el.tagName) return false;
    var tag = el.tagName;
    return tag === 'BUTTON' || tag === 'A' || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'SUMMARY' || el.isContentEditable;
  }
  function onKeydown(ev) {
    if (reactionActive) return; // reaction module owns the keyboard
    var key = ev.key;
    var modalOpen = !!(ui.modal || ui.confirm);
    // Esc
    if (key === 'Escape' || key === 'Esc') {
      if (modalOpen) {
        ev.preventDefault();
        if (ui.confirm) noConfirm(); else closeModal();
        return;
      }
      if (ui.screen === 'game' && state) { ev.preventDefault(); openModal('pause'); return; }
      return;
    }
    // modal focus trap + let native handle rest
    if (modalOpen) {
      if (key === 'Tab') { trapTab(ev); return; }
      return;
    }
    if (isTyping(ev.target)) return;
    var v = currentView();
    var low = key.length === 1 ? key.toLowerCase() : key;
    // global
    if (key === '?') { ev.preventDefault(); openModal('help'); return; }
    if (low === 'l' && ui.screen === 'game') { ev.preventDefault(); openModal('log'); return; }
    if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
    if (ui.screen === 'title') {
      if (key === 'Enter' && !isInteractive(ev.target)) { ev.preventDefault(); onAct('start-game'); }
      return;
    }
    var stage = v && v.stage;
    // prologue
    if (stage === 'prologue') {
      var p = v.prologue || {};
      var step = ui.prologue.localStep || p.step || 'profile';
      if (/^[1-4]$/.test(key)) {
        var n = Number(key) - 1;
        if (step === 'profile' && p.profiles && p.profiles[n]) { ui.prologue.profileId = p.profiles[n].id; ev.preventDefault(); render({ scroll: false }); return; }
        if (step === 'family' && p.families && p.families[n]) { ui.prologue.familyId = p.families[n].id; ev.preventDefault(); render({ scroll: false }); return; }
        if (step === 'starter' && p.starterChoices && p.starterChoices[n]) { ui.prologue.starterId = p.starterChoices[n].id; ev.preventDefault(); render({ scroll: false }); return; }
      }
      if ((key === 'Enter' || key === ' ') && !isInteractive(ev.target)) {
        ev.preventDefault();
        if (step === 'briefing') onAct('prologue-enter'); else onAct('prologue-next');
        return;
      }
      return;
    }
    if (stage === 'qualify') {
      var q = v.qualify || {};
      var qOpen = q.paper == null || q.paper.posture == null;
      if (qOpen) {
        if (key === '1') { ui.pickQualifyPosture = 'gong'; ev.preventDefault(); render({ scroll: false }); return; }
        if (key === '2') { ui.pickQualifyPosture = 'xing'; ev.preventDefault(); render({ scroll: false }); return; }
        if ((key === 'Enter' || key === ' ') && !isInteractive(ev.target)) { ev.preventDefault(); onAct('q-begin'); return; }
      } else {
        if (key === ' ' && !isInteractive(ev.target)) { ev.preventDefault(); onAct('q-stroke'); return; }
        if (low === 's') { ev.preventDefault(); onAct('q-finish'); return; }
        if (key === 'Enter' && !isInteractive(ev.target)) { ev.preventDefault(); var qp = q.paper || {}; if (qp.status === 'finished' || qp.status === 'ruined') onAct('q-finish'); else onAct('q-stroke'); return; }
      }
      return;
    }
    if (stage === 'paper') {
      var paper = v.paper || {};
      var open = paper.posture == null && paper.status === 'open';
      if (open) {
        if (key === '1') { ui.pickPosture = 'gong'; ev.preventDefault(); render({ scroll: false }); return; }
        if (key === '2') { ui.pickPosture = 'xing'; ev.preventDefault(); render({ scroll: false }); return; }
        if ((key === 'Enter' || key === ' ') && !isInteractive(ev.target)) { ev.preventDefault(); onAct('open-paper'); return; }
        return;
      }
      if (key === ' ' && !isInteractive(ev.target)) { ev.preventDefault(); onAct('stroke'); return; }
      if (low === 't') { ev.preventDefault(); onAct('reheat'); return; }
      if (low === 's') { ev.preventDefault(); onAct('finish-paper'); return; }
      if (low === 'c') { ui.compare = !ui.compare; ev.preventDefault(); render({ scroll: false }); return; }
      if (key === '1' && !isInteractive(ev.target)) { ui.compare = true; ev.preventDefault(); render({ scroll: false }); return; }
      if (key === '2' && !isInteractive(ev.target)) { ui.compare = false; ev.preventDefault(); render({ scroll: false }); return; }
      return;
    }
    if (stage === 'event') {
      if (/^[1-3]$/.test(key) && v.event && v.event.options && v.event.options[Number(key) - 1]) {
        ev.preventDefault();
        var o = v.event.options[Number(key) - 1];
        if (!o.disabled) onAct('event-choose', { getAttribute: function () { return o.id; } });
        return;
      }
      if ((key === 'Enter' || key === ' ') && !isInteractive(ev.target) && v.event && v.event.kind !== 'night' && v.event.canSkip !== false) {
        ev.preventDefault(); onAct('event-skip'); return;
      }
      return;
    }
    if (stage === 'session-end') {
      if (low === 'f' && !ui.burn.open) { ev.preventDefault(); onAct('toggle-burn'); return; }
      if ((key === 'Enter' || key === ' ') && !isInteractive(ev.target)) { ev.preventDefault(); onAct('submit-session'); return; }
      return;
    }
    if (stage === 'dianshi') {
      if (key === '1') { ui.dianshiPick = 'steady'; ev.preventDefault(); render({ scroll: false }); return; }
      if (key === '2') { ui.dianshiPick = 'gamble'; ev.preventDefault(); render({ scroll: false }); return; }
      if ((key === 'Enter' || key === ' ') && !isInteractive(ev.target)) { ev.preventDefault(); onAct('dianshi-go'); return; }
      return;
    }
    if (stage === 'gui-bang' || stage === 'next-gate') {
      if (low === 'f') { ev.preventDefault(); onAct('guibang-find'); return; }
      return;
    }
    if (stage === 'ending' || stage === 'shop' || stage === 'huishi') {
      return;
    }
  }
  function trapTab(ev) {
    var rootEl = modalEl && modalEl.querySelector('.kj3-modal');
    if (!rootEl) return;
    var f = focusables(rootEl);
    if (!f.length) { ev.preventDefault(); return; }
    var first = f[0], last = f[f.length - 1];
    if (ev.shiftKey && (doc.activeElement === first || !rootEl.contains(doc.activeElement))) { ev.preventDefault(); last.focus(); }
    else if (!ev.shiftKey && (doc.activeElement === last || !rootEl.contains(doc.activeElement))) { ev.preventDefault(); first.focus(); }
  }

  /* ======================================================================
   * 10. Leaderboard
   * ==================================================================== */
  function sortEntries(list) { return list.slice().sort(function (a, b) { return (b.score || 0) - (a.score || 0) || String(a.createdAt || '').localeCompare(String(b.createdAt || '')); }); }
  function withRanks(list) { return sortEntries(list).map(function (e, i) { return Object.assign({}, e, { rank: e.rank != null ? e.rank : i + 1 }); }); }
  async function loadBoard(tab) {
    tab = tab || 'overall';
    board.loading = true; board.error = null;
    if (tab === 'local') { board.local = withRanks(localBoard); board.loading = false; render({ scroll: false }); return; }
    if (tab === 'v2') { v2Archive = loadV2Archive(); board.v2 = v2Archive; board.loading = false; render({ scroll: false }); return; }
    var prof = null;
    if (tab === 'profile') { var v = currentView(); prof = v && v.profile && v.profile.id; if (!prof) { prof = 'qing-daoguang-zhejiang'; } }
    var url = '/api/leaderboard?limit=50' + (prof ? '&profile=' + encodeURIComponent(prof) : '');
    try {
      var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 7000);
      var res = await fetch(url, { method: 'GET', headers: { Accept: 'application/json' }, signal: ctrl ? ctrl.signal : undefined });
      clearTimeout(timer);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      var j = await res.json();
      var entries = (j.entries || []).map(function (e, i) { return Object.assign({}, e, { rank: e.rank != null ? e.rank : i + 1 }); });
      board.entries = entries; board.total = j.total != null ? j.total : entries.length; board.updatedAt = j.updatedAt || null;
      board.profile = prof || null;
      board.error = null; board.loaded = true;
      board.local = withRanks(localBoard);
    } catch (e) {
      board.error = String(e && e.message || e);
      board.entries = withRanks(localBoard); // local fallback shown
      board.total = localBoard.length;
      board.profile = prof || null;
    } finally {
      board.loading = false;
      if (ui.screen === 'title' || ui.modal) render({ scroll: false });
    }
  }
  function addLocalScore(entry) {
    var exists = localBoard.filter(function (e) { return e && e.runId && e.runId === entry.runId; })[0];
    if (exists) return exists;
    var rec = Object.assign({ id: 'local_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), createdAt: nowIso() }, entry);
    localBoard = sortEntries(localBoard.concat([rec])).slice(0, 100);
    saveLocalBoard(); board.local = withRanks(localBoard);
    return rec;
  }
  function submissionPayload(v) {
    var sub = v && v.submission ? Object.assign({}, v.submission) : null;
    if (!sub) {
      sub = {
        lang: lang(), runId: v && v.runId, profile: v && v.profile && v.profile.id, family: v && v.family && v.family.id,
        ending: v && v.ending && v.ending.id, score: v && v.score, breakdown: v && v.breakdown, seed: v && v.seed != null ? String(v.seed) : undefined,
        durationMs: clamp(Math.round((v && v.elapsedMs) || 60000), 30000, 1200000)
      };
    }
    var payload = { lang: sub.lang || lang(), runId: String(sub.runId || (v && v.runId) || uid('run')), profile: sub.profile, family: sub.family, ending: sub.ending, score: Math.round(Number(sub.score) || 0), breakdown: sub.breakdown };
    if (sub.seed != null && sub.seed !== '') payload.seed = String(sub.seed).slice(0, 64);
    var dur = Math.round(Number(sub.durationMs));
    if (!isFinite(dur)) dur = 60000;
    payload.durationMs = clamp(dur, 30000, 1200000);
    // name / anonymous
    if (ui.anon) payload.name = null;
    else { var nick = String(ui.nick || '').trim().slice(0, 16); if (nick) payload.name = nick; else payload.name = null; }
    return payload;
  }
  async function submitScore(localOnly) {
    var v = currentView();
    if (!v || v.stage !== 'ending') return;
    if (ui.busy) return;
    // SECURITY/QA: mock or debug-generated runs must never enter the online leaderboard.
    // (They can still be saved to the local board for QA/archival.)
    // Automated/headless QA (navigator.webdriver) must not pollute the official board; use ?allow-online=1 to override.
    var automatedQa = !!(root.navigator && root.navigator.webdriver && !/[?&]allow-online=1\b/.test(root.location.search));
    var debugRun = !!(root.__KJ3_DEBUG_RUN || usingMock || FORCE_MOCK || automatedQa || (state && (state.mock || state.__debug)));
    if (debugRun) {
      if (!localOnly) { toast(t('测试/调试图仅记入本机榜，不提交在线金榜', 'Debug/mock runs are saved locally only, not submitted online'), 'warn'); }
      localOnly = true;
    }
    if (ui.submitted) { toast(t('本局已记录', 'This run is already recorded')); return; }
    var payload = submissionPayload(v);
    var assist = !!(settings.assist || settings.auto);
    var nick = ui.anon || !payload.name ? t('匿名考生', 'Anonymous Candidate') : payload.name;
    var localRec = {
      name: nick, score: payload.score, ending: payload.ending, profile: payload.profile, family: payload.family, lang: payload.lang,
      breakdown: payload.breakdown, runId: payload.runId, seed: payload.seed, assist: assist, source: 'v3'
    };
    if (localOnly) {
      var rec = addLocalScore(localRec);
      ui.submitted = true; ui.myRunId = payload.runId; ui.myEntryId = rec.id;
      ui.submitState = { local: true, rank: rec.rank, total: localBoard.length, msg: '' };
      sfx('sfx-stamp-vermilion');
      toast(t('已记入本机榜', 'Saved to the local list'));
      render({ scroll: false });
      return;
    }
    ui.busy = true;
    ui.submitState = { status: 'sending' };
    render({ scroll: false });
    try {
      var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 8000);
      var res = await fetch('/api/scores', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload), signal: ctrl ? ctrl.signal : undefined });
      clearTimeout(timer);
      var j = null;
      try { j = await res.json(); } catch (e) { j = null; }
      if (res.ok && j && j.ok) {
        ui.submitted = true; ui.myRunId = payload.runId; ui.myEntryId = j.entry && j.entry.id || null;
        ui.submitState = { status: 'ok', rank: j.rank, total: j.total, profileRank: j.profileRank, profileTotal: j.profileTotal };
        addLocalScore(Object.assign({}, localRec, { id: undefined })); // keep a local copy for archive
        sfx('sfx-stamp-vermilion');
        toast(t('已提交到金榜', 'Submitted to the Golden List') + (j.rank ? ' · ' + t('第 ', '#') + j.rank + t(' 名', '') : ''));
        loadBoard('overall');
      } else if (res.status === 409) {
        ui.submitted = true; ui.myRunId = payload.runId;
        ui.submitState = { status: 'ok', rank: null, total: null, msg: t('这一局已经提交过（同一 runId）', 'This run was already submitted (same runId)') };
        toast(t('这一局已经提交过', 'Already submitted'), 'warn');
      } else {
        var msg = (j && (j.error || j.message)) ? (j.error + (j.message ? ': ' + j.message : '')) : ('HTTP ' + res.status);
        // fallback to local
        var rec2 = addLocalScore(localRec);
        ui.submitted = true; ui.myRunId = payload.runId; ui.myEntryId = rec2.id;
        ui.submitState = { local: true, status: 'error', rank: rec2.rank, total: localBoard.length, msg: msg };
        toast(t('线上提交失败，已改记本机榜：', 'Online submit failed; saved locally: ') + msg, 'warn');
      }
    } catch (e) {
      var rec3 = addLocalScore(localRec);
      ui.submitted = true; ui.myRunId = payload.runId; ui.myEntryId = rec3.id;
      ui.submitState = { local: true, status: 'error', rank: rec3.rank, total: localBoard.length, msg: String(e && e.message || e) };
      toast(t('金榜不可用，已改记本机榜', 'List unavailable; saved locally'), 'warn');
    } finally {
      ui.busy = false;
      render({ scroll: false });
    }
  }

  /* ======================================================================
   * 11. Share card (canvas, local only)
   * ==================================================================== */
  function wrapLines(g, text, maxWidth) {
    var lines = [], cur = '';
    var str = String(text || '');
    for (var i = 0; i < str.length; i++) {
      var ch = str[i];
      if (ch === '\n') { lines.push(cur); cur = ''; continue; }
      var test = cur + ch;
      if (g.measureText(test).width > maxWidth && cur) {
        // Prefer breaking at a space for Latin words (EN share card); CJK still wraps per character.
        var sp = cur.lastIndexOf(' ');
        if (sp > 0 && /[A-Za-z0-9]/.test(ch)) { lines.push(cur.slice(0, sp)); cur = cur.slice(sp + 1) + ch; }
        else { lines.push(cur); cur = ch; }
      } else cur = test;
    }
    if (cur) lines.push(cur);
    return lines;
  }
  function rrect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function drawShareCard(v, opts) {
    opts = opts || {};
    var enMode = lang() === 'en';
    var cv = doc.createElement('canvas');
    cv.width = 1080; cv.height = 1350;
    var g = cv.getContext('2d');
    var e = v.ending || {};
    var id = e.id || 'xiangshi-fail';
    var md = UI.endingMeta(id);
    var ed = (data().endingById && data().endingById[id]) || {};
    var name = L(e.name || ed.name || md.name) || id;
    var en = enMode ? '' : ((e.name && e.name.en) || (ed.name && ed.name.en) || (e.subtitle && typeof e.subtitle === 'object' ? e.subtitle.en : '') || '');
    var tagline = L(e.tagline || e.subtitle || ed.tagline || ed.subtitle || '');
    var score = Number(v.score) || 0;
    var P = Number(v.P) || 0;
    var br = v.breakdown || {};
    var profileName = v.profile ? L(v.profile.name) : '';
    var familyName = v.family ? L(v.family.name) : '';
    var seed = v.seed != null ? String(v.seed) : '';
    var rank = null, total = null;
    if (ui.submitState && ui.submitState.rank) { rank = ui.submitState.rank; total = ui.submitState.total; }
    else if (ui.submitted && ui.myRunId) {
      var hit = localBoard.filter(function (x) { return x.runId === ui.myRunId; })[0];
      if (hit) { rank = localBoard.indexOf(hit) + 1; total = localBoard.length; }
    }
    var assisted = !!(settings.assist || settings.auto);
    var relicNames = (v.relics || []).map(function (r) { return L(r.name); }).filter(Boolean).slice(0, 4);
    var buildTags = relicNames.length ? relicNames : [];
    // palette
    var C = { bg: '#0B0F10', bg2: '#131C1E', cream: '#F7EFDD', cream2: '#E9D9B9', gold: '#C9A45C', goldHi: '#F2C879', red: '#B8452F', redHi: '#D9644A', text: '#F4EBD8', text2: '#C9B99C', text3: '#A99B82' };
    // background
    g.fillStyle = C.bg; g.fillRect(0, 0, cv.width, cv.height);
    var grd = g.createRadialGradient(760, 330, 40, 760, 330, 900);
    grd.addColorStop(0, 'rgba(240,180,94,0.22)'); grd.addColorStop(0.45, 'rgba(240,180,94,0.06)'); grd.addColorStop(1, 'rgba(11,15,16,0)');
    g.fillStyle = grd; g.fillRect(0, 0, cv.width, cv.height);
    var grd2 = g.createLinearGradient(0, 900, 0, 1350);
    grd2.addColorStop(0, 'rgba(11,15,16,0)'); grd2.addColorStop(1, 'rgba(6,8,9,0.9)');
    g.fillStyle = grd2; g.fillRect(0, 0, cv.width, cv.height);
    // grain
    g.save();
    for (var i = 0; i < 1400; i++) {
      var px = (Math.imul(i + 7, 2654435761) >>> 0) % cv.width;
      var py = (Math.imul(i + 13, 40503) >>> 0) % cv.height;
      g.fillStyle = 'rgba(247,239,221,' + (0.015 + (i % 5) * 0.006) + ')';
      g.fillRect(px, py, 2, 2);
    }
    g.restore();
    // frame
    g.strokeStyle = 'rgba(201,164,92,0.55)'; g.lineWidth = 2;
    g.strokeRect(44, 44, cv.width - 88, cv.height - 88);
    g.strokeStyle = 'rgba(201,164,92,0.22)'; g.lineWidth = 1;
    g.strokeRect(58, 58, cv.width - 116, cv.height - 116);
    // corner red accents
    g.fillStyle = C.red;
    g.fillRect(44, 44, 64, 5); g.fillRect(44, 44, 5, 64);
    g.fillRect(cv.width - 108, 44, 64, 5); g.fillRect(cv.width - 49, 44, 5, 64);
    g.fillRect(44, cv.height - 49, 64, 5); g.fillRect(44, cv.height - 108, 5, 64);
    g.fillRect(cv.width - 108, cv.height - 49, 64, 5); g.fillRect(cv.width - 49, cv.height - 108, 5, 64);
    // top brand
    g.textBaseline = 'alphabetic';
    if (enMode) {
      g.fillStyle = C.cream; g.font = '900 34px "Newsreader", Georgia, serif';
      g.fillText('KEJU SIMULATOR', 84, 122);
      g.fillStyle = C.text3; g.font = '600 19px "IBM Plex Mono", monospace';
      g.fillText('V3  ·  BY CANDLELIGHT', 452, 120);
    } else {
      g.fillStyle = C.cream; g.font = '900 36px "Noto Serif SC", "Songti SC", serif';
      g.fillText('科举模拟', 84, 122);
      g.fillStyle = C.text3; g.font = '600 19px "IBM Plex Mono", monospace';
      g.fillText('KEJU SIMULATOR  ·  V3 灯下铸卷', 236, 120);
    }
    g.fillStyle = C.gold; g.font = '400 20px "IBM Plex Mono", monospace';
    g.textAlign = 'right'; g.fillText('ENDING ' + String(md.nn || 0).padStart(2, '0') + ' / 11', cv.width - 84, 120); g.textAlign = 'left';
    g.strokeStyle = 'rgba(201,164,92,0.35)'; g.beginPath(); g.moveTo(84, 146); g.lineTo(cv.width - 84, 146); g.stroke();
    // seal
    var sealX = 92, sealY = 200, sealS = 128;
    g.save();
    g.translate(sealX + sealS / 2, sealY + sealS / 2); g.rotate(-0.045);
    rrect(g, -sealS / 2, -sealS / 2, sealS, sealS, 8);
    g.fillStyle = C.red; g.fill();
    g.strokeStyle = 'rgba(247,239,221,0.55)'; g.lineWidth = 3; rrect(g, -sealS / 2 + 8, -sealS / 2 + 8, sealS - 16, sealS - 16, 5); g.stroke();
    var sealTxt = String((e.seal || md.seal || '终'));
    g.fillStyle = C.cream; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (sealTxt.length <= 1) { g.font = '900 78px "Noto Serif SC", "Songti SC", serif'; g.fillText(sealTxt, 0, 4); }
    else if (sealTxt.length === 2) { g.font = '900 48px "Noto Serif SC", "Songti SC", serif'; g.fillText(sealTxt[0], 0, -26); g.fillText(sealTxt[1], 0, 32); }
    else { g.font = '900 34px "Noto Serif SC", "Songti SC", serif'; g.fillText(sealTxt.slice(0, 2), 0, -18); g.fillText(sealTxt.slice(2), 0, 26); }
    g.restore();
    // ending title
    var titleSize = enMode ? (name.length <= 12 ? 82 : name.length <= 24 ? 64 : name.length <= 40 ? 48 : 38) : (name.length <= 2 ? 124 : name.length <= 4 ? 92 : 64);
    g.fillStyle = C.cream; g.font = '900 ' + titleSize + 'px ' + (enMode ? '"Newsreader", Georgia, serif' : '"Noto Serif SC", "Songti SC", serif');
    var titleLines = wrapLines(g, name, 760);
    var ty = 300;
    titleLines.slice(0, enMode ? 3 : 2).forEach(function (ln) { g.fillText(ln, 256, ty); ty += titleSize * 1.06; });
    if (en) {
      g.fillStyle = C.gold; g.font = 'italic 400 40px "Newsreader", Georgia, serif';
      g.fillText(en, 258, ty - 8);
      ty += 44;
    }
    g.fillStyle = C.text; g.font = '400 30px ' + (enMode ? '"Newsreader", Georgia, serif' : '"Noto Serif SC", "Songti SC", serif');
    wrapLines(g, tagline, 700).slice(0, 2).forEach(function (ln) { g.fillText(ln, 258, ty); ty += 44; });
    // score block
    var sy = 620;
    g.strokeStyle = 'rgba(201,164,92,0.28)'; g.beginPath(); g.moveTo(84, sy - 54); g.lineTo(cv.width - 84, sy - 54); g.stroke();
    g.fillStyle = C.text3; g.font = '600 19px "IBM Plex Mono", monospace'; g.fillText(enMode ? 'KEJU SCORE' : '科举分  KEJU SCORE', 84, sy - 14);
    g.fillStyle = C.cream; g.font = '900 176px "Newsreader", "Noto Serif SC", Georgia, serif';
    var scoreTxt = UI.num(score);
    g.fillText(scoreTxt, 76, sy + 150);
    var sw = g.measureText(scoreTxt).width;
    g.fillStyle = C.text3; g.font = '400 40px "IBM Plex Mono", monospace'; g.fillText('/ 1000', 76 + sw + 20, sy + 150);
    // right side: P / rank
    g.textAlign = 'right';
    g.fillStyle = C.text2; g.font = '600 20px "IBM Plex Mono", monospace'; g.fillText('P  ' + UI.num(P), cv.width - 84, sy + 24);
    if (rank) { g.fillStyle = C.goldHi; g.font = enMode ? '800 40px "IBM Plex Mono", monospace' : '800 48px "Noto Serif SC", "Songti SC", serif'; g.fillText(enMode ? 'RANK #' + rank : '第 ' + rank + ' 名', cv.width - 84, sy + 92); g.fillStyle = C.text3; g.font = '400 18px "IBM Plex Mono", monospace'; g.fillText(total ? 'of ' + total : '', cv.width - 84, sy + 122); }
    else { g.fillStyle = C.text3; g.font = '400 22px ' + (enMode ? '"IBM Plex Mono", monospace' : '"Noto Serif SC", "Songti SC", serif'); g.fillText(enMode ? (assisted ? 'ASSISTED · LOCAL' : 'LOCAL RECORD') : (assisted ? '稳写辅助 · 本机记录' : '本机记录'), cv.width - 84, sy + 88); }
    g.textAlign = 'left';
    // five bars
    var bars = enMode ? [
      ['Quota & paper', 'paper', 250], ['Value & reviews', 'quality', 350], ['Presence & reactions', 'presence', 200], ['Body, mind & buffer', 'resilience', 100], ['Ending', 'endingBonus', 100]
    ] : [
      ['场额与卷面', 'paper', 250], ['卷值与卷评', 'quality', 350], ['临场与反应', 'presence', 200], ['身心与余地', 'resilience', 100], ['结局', 'endingBonus', 100]
    ];
    var by = sy + 220;
    var barX = 84, barW = cv.width - 168;
    var barOff = enMode ? 230 : 170;
    var barWid = barW - (enMode ? 360 : 300);
    g.font = enMode ? '500 19px "Newsreader", Georgia, serif' : '500 21px "Noto Serif SC", "Songti SC", serif';
    bars.forEach(function (b, idx) {
      var val = Number(br[b[1]] || 0);
      var rr = Math.max(0, Math.min(1, val / b[2]));
      g.fillStyle = C.text2; g.fillText(b[0], barX, by + idx * 42 + 15);
      g.textAlign = 'right'; g.fillStyle = C.cream; g.font = '600 21px "IBM Plex Mono", monospace'; g.fillText(String(val) + '/' + b[2], barX + barW, by + idx * 42 + 15); g.textAlign = 'left';
      g.fillStyle = 'rgba(247,239,221,0.12)'; rrect(g, barX + barOff, by + idx * 42 - 2, barWid, 8, 4); g.fill();
      g.fillStyle = idx === 4 ? C.redHi : C.gold; rrect(g, barX + barOff, by + idx * 42 - 2, Math.max(4, barWid * rr), 8, 4); g.fill();
      g.font = enMode ? '500 19px "Newsreader", Georgia, serif' : '500 21px "Noto Serif SC", "Songti SC", serif';
    });
    // meta block
    var my = 1058;
    g.strokeStyle = 'rgba(201,164,92,0.28)'; g.beginPath(); g.moveTo(84, my - 30); g.lineTo(cv.width - 84, my - 30); g.stroke();
    g.fillStyle = C.text3; g.font = '600 18px "IBM Plex Mono", monospace'; g.fillText(enMode ? 'SCRIPT' : '剧本 / SCRIPT', 84, my);
    var xHouse = enMode ? 520 : 470;
    var xSeed = enMode ? 850 : 830;
    var metaValFont = enMode ? '500 22px "Newsreader", Georgia, serif' : '500 26px "Noto Serif SC", "Songti SC", serif';
    g.fillStyle = C.cream; g.font = metaValFont; g.fillText(profileName || '—', 84, my + 36);
    g.fillStyle = C.text3; g.font = '600 18px "IBM Plex Mono", monospace'; g.fillText(enMode ? 'HOUSEHOLD' : '家世 / HOUSEHOLD', xHouse, my);
    g.fillStyle = C.cream; g.font = metaValFont; g.fillText(familyName || '—', xHouse, my + 36);
    g.fillStyle = C.text3; g.font = '600 18px "IBM Plex Mono", monospace'; g.fillText('SEED', xSeed, my);
    g.fillStyle = C.cream; g.font = '600 26px "IBM Plex Mono", monospace'; g.fillText(seed || '—', xSeed, my + 36);
    if (buildTags.length) {
      g.fillStyle = C.text3; g.font = '600 18px "IBM Plex Mono", monospace'; g.fillText('BUILD', 84, my + 86);
      var cx = 160;
      g.font = enMode ? '500 20px "Newsreader", Georgia, serif' : '500 22px "Noto Serif SC", "Songti SC", serif';
      buildTags.forEach(function (tg) {
        var tw = g.measureText(tg).width + 28;
        if (cx + tw > cv.width - 84) return;
        g.strokeStyle = 'rgba(201,164,92,0.45)'; g.lineWidth = 1; rrect(g, cx, my + 64, tw, 34, 4); g.stroke();
        g.fillStyle = C.goldHi; g.fillText(tg, cx + 14, my + 88);
        cx += tw + 10;
      });
    }
    // footer
    g.fillStyle = C.text3; g.font = '400 18px "IBM Plex Mono", monospace';
    g.fillText(enMode ? 'A thousand enter; a few names stay on the list.' : '一千人入场，榜上留几个名字。', 84, 1272);
    g.textAlign = 'right';
    g.fillText('CURATED BY EVAN  ·  ' + (assisted ? 'ASSISTED  ·  ' : '') + 'KEJU V3', cv.width - 84, 1272);
    g.textAlign = 'left';
    var dataUrl = '';
    try { dataUrl = cv.toDataURL('image/png'); } catch (err) { dataUrl = ''; }
    return { dataUrl: dataUrl, filename: 'keju-v3-' + id + '-' + score + '.png', assisted: assisted, name: name, en: en, tagline: tagline, score: score, P: P, rank: rank, total: total, profileName: profileName, familyName: familyName, seed: seed, buildTags: buildTags };
  }
  function buildShareText(info, v) {
    var zh = '我在《科举模拟》V3「灯下铸卷」里走到了「' + info.name + '」：' + UI.num(info.score) + '/1000 分（P ' + UI.num(info.P) + '）' +
      (info.rank ? ' · 金榜第 ' + info.rank + ' 名' : '') +
      '。剧本：' + (info.profileName || '—') + '；家世：' + (info.familyName || '—') +
      (info.buildTags.length ? '；文房：' + info.buildTags.join('、') : '') +
      '；seed：' + (info.seed || '—') + '。' + (info.assisted ? '（稳写辅助）' : '') + ' #科举模拟 #灯下铸卷';
    var en = 'I reached “' + (info.en || info.name) + '” in KEJU SIMULATOR V3: ' + UI.num(info.score) + '/1000 (P ' + UI.num(info.P) + ')' +
      (info.rank ? ', rank #' + info.rank : '') +
      '. Script: ' + (info.profileName || '—') + '; household: ' + (info.familyName || '—') +
      (info.buildTags.length ? '; trinkets: ' + info.buildTags.join(', ') : '') +
      '; seed: ' + (info.seed || '—') + '.' + (info.assisted ? ' (assisted)' : '') + ' #KejuSimulator';
    return lang() === 'en' ? en : (zh + '\n' + en);
  }
  async function buildShareAndOpen() {
    var v = currentView();
    if (!v || v.stage !== 'ending') return;
    ui.share = { loading: true, text: t('正在生成分享卡…', 'Generating share card…') };
    openModal('share');
    try {
      if (doc.fonts && doc.fonts.ready) { try { await Promise.race([doc.fonts.ready, new Promise(function (r) { setTimeout(r, 900); })]); } catch (e) { /* ignore */ } }
      var info = drawShareCard(v);
      // reload ending? no
      ui.share = { dataUrl: info.dataUrl, filename: info.filename, text: buildShareText(info, v), assistMark: info.assisted, localOnly: !(ui.submitted && ui.submitState && ui.submitState.status === 'ok' && ui.submitState.rank), error: info.dataUrl ? null : t('浏览器不支持 canvas 导出', 'Canvas export unsupported') };
      if (ui.modal && ui.modal.type === 'share') render({ scroll: false });
    } catch (e) {
      console.error('[KJ3App] share card failed', e);
      ui.share = { error: t('分享卡生成失败：', 'Share card failed: ') + String(e && e.message || e), text: '' };
      if (ui.modal && ui.modal.type === 'share') render({ scroll: false });
    }
  }
  function copyText(txt) {
    return new Promise(function (resolve) {
      try {
        if (root.navigator && root.navigator.clipboard && root.navigator.clipboard.writeText) {
          root.navigator.clipboard.writeText(txt).then(function () { resolve(true); }).catch(function () { resolve(legacyCopy(txt)); });
          return;
        }
      } catch (e) { /* ignore */ }
      resolve(legacyCopy(txt));
    });
  }
  function legacyCopy(txt) {
    try {
      var ta = doc.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.left = '-9999px'; doc.body.appendChild(ta); ta.select();
      var ok = doc.execCommand('copy'); doc.body.removeChild(ta); return !!ok;
    } catch (e) { return false; }
  }

  /* ======================================================================
   * 12. Boot
   * ==================================================================== */
  function boot() {
    appEl = doc.getElementById('app');
    modalEl = doc.getElementById('kj3-modal-root');
    toastEl = doc.getElementById('kj3-toast');
    liveEl = doc.getElementById('kj3-live');
    reactionHost = doc.getElementById('kj3-reaction-host');
    if (!reactionHost) { reactionHost = doc.createElement('div'); reactionHost.id = 'kj3-reaction-host'; doc.body.appendChild(reactionHost); }
    initLang();
    if (FORCE_MUTE) { settings.muted = true; settings.sound = false; }
    applySettings();
    // init audio after first gesture (silent-safe)
    var unlock = function () {
      // ?mute=1 / ?sound=0 keeps audio locked until the user explicitly turns sound on.
      if (!settings.muted && settings.sound !== false) {
        try { if (audio && audio.init) audio.init(); } catch (e) { /* ignore */ }
      }
      doc.removeEventListener('pointerdown', unlock);
      doc.removeEventListener('keydown', unlock);
    };
    doc.addEventListener('pointerdown', unlock, { passive: true });
    doc.addEventListener('keydown', unlock);
    var q = root.location.search || '';
    if (usingMock && /[?&]mock=1/.test(q)) console.info('[KJ3App] mock engine active (?mock=1)');
    // board preload for title
    if (savedRun) {
      try { var sv = savedRun.meta || {}; if (sv.profileLabel) savedRun.meta.profileLabel = sv.profileLabel; } catch (e) { /* ignore */ }
    }
    bindEvents();
    render();
    loadBoard('overall');
  }

  /* ======================================================================
   * 13. Public API / debug
   * ==================================================================== */
  root.KJ3App = {
    version: '3.0.0',
    get engine() { return engine; },
    get usingMock() { return usingMock; },
    get state() { return state; },
    get ui() { return ui; },
    get settings() { return settings; },
    get codex() { return codex; },
    get board() { return board; },
    view: function () { return currentView(); },
    render: function () { render(); },
    act: function (name, el) { return onAct(name, el || doc.createElement('button'), null); },
    startNewRun: startNewRun,
    debug: {
      start: async function (opts) {
        root.__KJ3_DEBUG_RUN = true;
        usingMock = true; engine = mockEngine;
        await startNewRun(opts || {});
      },
      ending: function (id, opts) {
        root.__KJ3_DEBUG_RUN = true;
        if (!state || !usingMock) {
          // allow jumping to a mock ending even from title for visual QA
          usingMock = true; engine = mockEngine;
          state = mockEngine.createRun({ profileId: (opts && opts.profileId) || 'qing-daoguang-zhejiang', familyId: (opts && opts.familyId) || 'commoner', seed: (opts && opts.seed) || '482913', lang: lang() });
          state = mockEngine.startRun(state).state;
          // simulate some papers for a richer replay/score
        }
        state = mockEngine._debug.finishEnding(state, id, opts || {});
        try { state.__debug = true; } catch (e) {}
        ui.screen = 'game'; ui.modal = null; ui.confirm = null; ui.endingNew = true; ui.submitted = false; ui.submitState = null;
        render();
        return true;
      },
      mockState: function () { return state; },
      /** QA helper: drive the real engine directly to the paper screen (or open-paper) and render it. */
      realToPaper: function (opts) {
        root.__KJ3_DEBUG_RUN = true;
        opts = opts || {};
        try {
          usingMock = false; engine = realEngine;
          if (realEngine._setRng) realEngine._setRng(function () { return opts.rng != null ? opts.rng : 0.5; });
          var call = function (fn, s, a) { var r = realEngine[fn](s, a); if (!r || !r.ok) { console.warn('[debug] ' + fn + ' failed', r && r.error); return s; } return r.state; };
          var s = realEngine.createRun({ profileId: opts.profileId || 'qing-daoguang-zhejiang', familyId: opts.familyId || 'commoner', seed: opts.seed || '482913', lang: lang(), tutorial: false });
          var v0 = realEngine.getView(s);
          s = call('chooseStarter', s, v0.prologue.starterChoices[0].id);
          s = call('startRun', s);
          s = call('skipQualify', s);
          if (realEngine.getView(s).stage === 'qualify') s = call('skipQualify', s);
          var v = realEngine.getView(s), guard = 0;
          while (v.stage === 'event' && guard++ < 6) {
            s = call('eventSkip', s); v = realEngine.getView(s);
            if (v.stage === 'event' && v.event) {
              var opt = (v.event.options || []).filter(function (o) { return !o.risky && !/收下|偷写|按条/.test(o.label || ''); })[0] || (v.event.options || [])[0];
              if (opt) s = call('eventChoose', s, opt.id);
              v = realEngine.getView(s);
            }
          }
          if (v.stage !== 'paper') { console.warn('[debug] realToPaper ended at', v.stage); state = s; ui.screen = 'game'; render(); return v.stage; }
          if (opts.posture !== false) {
            s = call('beginPaper', s, { posture: opts.posture || 'gong' });
            if (opts.wensi != null) { try { s.wensi = opts.wensi; } catch (e) { /* ignore */ } }
            v = realEngine.getView(s);
            var n = opts.strokes || 0, i = 0;
            while (i < n && v.paper && v.paper.canStroke) {
              if (realEngine.needsReaction(s) && !opts.skipReaction) { s = call('stroke', s, { reaction: { band: opts.band || 'good', r: 1.5, d: 0.03, ms: 60, assist: false } }); }
              else { s = call('stroke', s, {}); }
              v = realEngine.getView(s); i++;
            }
          }
          s.__debug = true; state = s; ui.screen = 'game'; ui.modal = null; ui.confirm = null; ui.submitted = false; ui.submitState = null; ui.endingNew = false;
          ui.prologue = { profileId: null, familyId: null, starterId: null, localStep: null, candidates: null, fixedRelic: null, familyRelic: null };
          ui.pickPosture = null; ui.pickQualifyPosture = null; clearStrokeDelta();
          try { settings.assist = !!opts.assist; settings.auto = !!opts.auto; } catch (e) { /* ignore */ }
          render();
          return realEngine.getView(s).stage;
        } catch (e) { console.error('[debug] realToPaper failed', e); return 'error'; }
      },
      /** QA helper: jump the real engine to a late stage by auto-playing with a fixed RNG. */
      realAuto: function (opts) {
        root.__KJ3_DEBUG_RUN = true;
        opts = opts || {};
        try {
          usingMock = false; engine = realEngine;
          if (realEngine._setRng) realEngine._setRng(function () { return 0.5; });
          var call = function (fn, s, a) { var r = realEngine[fn](s, a); return (r && r.ok) ? r.state : s; };
          var s = realEngine.createRun({ profileId: opts.profileId || 'qing-daoguang-zhejiang', familyId: opts.familyId || 'commoner', seed: opts.seed || '482913', lang: lang(), tutorial: false });
          s = call('chooseStarter', s, realEngine.getView(s).prologue.starterChoices[0].id);
          s = call('startRun', s);
          s = call('skipQualify', s);
          if (realEngine.getView(s).stage === 'qualify') s = call('skipQualify', s);
          var target = opts.stopAt || 'ending';
          var guard = 0;
          while (guard++ < 400) {
            var v = realEngine.getView(s);
            if (v.stage === target || v.stage === 'ending') break;
            if (v.stage === 'event') {
              var ev = v.event || {};
              var o = ev.kind === 'night' ? ((ev.options || []).filter(function (x) { return x.id === 'sleep'; })[0] || (ev.options || [])[0]) : ((ev.options || []).filter(function (x) { return !x.risky && !/收下|偷写|按条/.test(x.label || ''); })[0] || (ev.options || [])[0]);
              s = call('eventChoose', s, o && o.id); continue;
            }
            if (v.stage === 'paper') {
              if (v.paper.posture == null) { s = call('beginPaper', s, { posture: 'gong' }); continue; }
              if (v.paper.canStroke) {
                if (realEngine.needsReaction(s)) s = call('stroke', s, { reaction: { band: 'perfect', r: 2.5, d: 0.005, ms: 10, assist: false } });
                else s = call('stroke', s, {});
                continue;
              }
              var heatNow = Number((v.resources && (v.resources.heat != null ? v.resources.heat : v.resources.lamp)) || 0);
              if (heatNow <= 0 && v.paper.canReheat && v.resources.silver >= 1 && v.resources.body >= 2) { s = call('reheat', s); continue; }
              s = call('finishPaper', s); continue;
            }
            if (v.stage === 'session-end') {
              var ps = v.sessionPapers || [];
              var best = ps.filter(function (p) { return p.status !== 'ruined' && !p.blank && (p.totalStrokes || 0) > 0; }).sort(function (a, b) { return (b.value || 0) - (a.value || 0); })[0];
              if (best && v.quotaInfo && v.quotaInfo.signatureId !== best.id) { s = call('designateSignature', s, best.id); continue; }
              s = call('submitSession', s, {}); continue;
            }
            if (v.stage === 'shop') {
              if ((v.shop.chooseLeft || 0) > 0 && v.shop.choices && v.shop.choices.length) { s = call('shopChoose', s, typeof v.shop.choices[0] === 'string' ? v.shop.choices[0] : v.shop.choices[0].id); continue; }
              s = call('shopSkip', s); continue;
            }
            if (v.stage === 'gui-bang') {
              if (!v.guiBang.passed) { s = call('guiBangNext', s, { action: 'stop' }); continue; }
              s = call('guiBangNext', s, { action: opts.action || 'capital' }); continue;
            }
            if (v.stage === 'next-gate') { s = call('guiBangNext', s, { action: 'capital' }); continue; }
            if (v.stage === 'huishi') { s = call('huishiContinue', s); continue; }
            if (v.stage === 'dianshi') { s = call('dianshi', s, { choice: opts.dianshi || 'steady' }); continue; }
            break;
          }
          s.__debug = true; state = s; ui.screen = 'game'; ui.modal = null; ui.confirm = null; ui.submitted = false; ui.submitState = null; ui.endingNew = false;
          ui.guibangFound = !!opts.found; ui.dianshiPick = opts.dianshiPick || null;
          clearStrokeDelta();
          render();
          return realEngine.getView(s).stage + ':' + ((realEngine.getView(s).ending && realEngine.getView(s).ending.id) || '');
        } catch (e) { console.error('[debug] realAuto failed', e); return 'error'; }
      },
      goto: async function (stage) {
        // tiny helpers for screenshots using the real engine / mock
        if (stage === 'prologue') { usingMock = true; engine = mockEngine; state = mockEngine.createRun({}); ui.screen = 'game'; render(); return; }
        if (stage === 'title') { ui.screen = 'title'; render(); return; }
      }
    }
  };

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot);
  else boot();
})(typeof window !== 'undefined' ? window : globalThis);
