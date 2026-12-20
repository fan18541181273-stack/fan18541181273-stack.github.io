/* ============================================================================
 * 《科举模拟 / KEJU SIMULATOR》— engine (pure logic + persistence)
 * Owner: game-engineer. Classic script: window.KJEngine.
 * Implements GDD §5, §8, §9 (score / ending lines), §10–§11, §13.2.
 * All randomness derives from run.seed (mulberry32); no Math.random().
 * ========================================================================== */
(function () {
  'use strict';

  var E = {};

  /* ============================================================ constants */
  E.ENDING_IDS = ['tongshi-fail', 'kekao-fail', 'collapse-body', 'collapse-mind', 'paper-unfinished', 'xiangshi-fail', 'juren-silence', 'huishi-fail', 'jinshi', 'yijia', 'zhuangyuan'];
  E.ENDING_BONUS = { 'tongshi-fail': 10, 'kekao-fail': 20, 'collapse-body': 15, 'collapse-mind': 15, 'paper-unfinished': 25, 'xiangshi-fail': 40, 'juren-silence': 65, 'huishi-fail': 65, jinshi: 85, yijia: 100, zhuangyuan: 100 };
  E.PROFILE_LINES = {
    'ming-wanli': { juren: 660, huishi: 730, yijia: 800, zhuangyuan: 825 },
    'qing-qianlong-shandong': { juren: 690, huishi: 760, yijia: 810, zhuangyuan: 835 },
    'qing-daoguang-zhejiang': { juren: 730, huishi: 760, yijia: 810, zhuangyuan: 835 },
    'qing-qianlong-jiangnan': { juren: 745, huishi: 760, yijia: 810, zhuangyuan: 835 }
  };
  E.ENDING_TONE = { 'tongshi-fail': 'fail', 'kekao-fail': 'fail', 'collapse-body': 'fail', 'collapse-mind': 'fail', 'paper-unfinished': 'fail', 'xiangshi-fail': 'fail', 'juren-silence': 'juren', 'huishi-fail': 'juren', jinshi: 'jinshi', yijia: 'jinshi', zhuangyuan: 'jinshi' };
  E.CAPS = { paper: 250, quality: 350, presence: 200, resilience: 100, endingBonus: 100 };
  E.COMPLETION_LINE = 60;
  E.SESSION_TARGETS = [20, 40, 60];
  E.HARD_CAP_MS = 1200000; // 20 min effective play time (paused while hidden / modal / away)

  E.SLOTS = ['D1D', 'D1N', 'D2D', 'D2N', 'D3D', 'D3N', 'D4D', 'D4N', 'D5D', 'D5N', 'D6D', 'D6N', 'D7D', 'D7N', 'D8D', 'D8N', 'D9D', 'D9N'];
  E.SLOT_META = {};
  E.SLOTS.forEach(function (s) {
    var d = parseInt(s.slice(1, 2), 10), p = s.slice(2);
    E.SLOT_META[s] = { day: d, phase: p === 'D' ? 'day' : 'night', session: Math.ceil(d / 3), isEntry: d % 3 === 1, isMain: d % 3 === 2, isExit: d % 3 === 0 };
  });
  E.RANDOM_SLOTS = ['D1N', 'D3D', 'D4N', 'D6D', 'D7N'];
  E.FIXED_IDS = { 'entrance-search': 'D1D', 'rain-leak': 'D2N', 'patrol-sit': 'D5D', 'cold-night': 'D5N', 'mid-autumn': 'D8N', 'candle-wind': 'D8N', 'paper-call': 'D9D', 'seal-copy': 'D9N' };
  E.FIXED_SLOT_IDS = { D1D: ['entrance-search'], D2N: ['rain-leak'], D5D: ['patrol-sit'], D5N: ['cold-night'], D8N: ['candle-wind', 'mid-autumn'], D9D: ['paper-call'], D9N: ['seal-copy'] };
  E.FIXED_ALIASES = { 'cold-night': ['cold-night', 'chill', 'night-cold'], 'entrance-search': ['entrance-search'], 'rain-leak': ['rain-leak'], 'patrol-sit': ['patrol-sit'], 'mid-autumn': ['mid-autumn'], 'candle-wind': ['candle-wind'], 'paper-call': ['paper-call'], 'seal-copy': ['seal-copy'] };

  E.ACTION_GROUPS = {
    day: ['write', 'think', 'rest', 'eat', 'doctor', 'social'],
    nightQi: ['sleep', 'quiet', 'read'],
    nightWing: ['sleep', 'write', 'quiet'],
    nightHome: ['sleep', 'quiet', 'letter', 'read']
  };

  /* ============================================================ PRNG */
  function xmur3(str) {
    var h = 1779033703 ^ str.length;
    for (var i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^ (h >>> 16)) >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  E.rngFor = function (seed, label) { var r = mulberry32(xmur3(String(seed) + '|' + String(label))); return r; };
  E.newSeed = function () {
    try {
      if (window.crypto && window.crypto.getRandomValues) {
        var a = new Uint32Array(1); window.crypto.getRandomValues(a);
        return String(100000 + (a[0] % 900000));
      }
    } catch (e) { /* ignore */ }
    return String(100000 + Math.floor((Date.now() % 900000)));
  };
  E.newRunId = function () {
    try { if (window.crypto && window.crypto.randomUUID) return 'run-' + window.crypto.randomUUID(); } catch (e) { /* ignore */ }
    var r = E.rngFor(String(Date.now()), 'runid'); var s = 'run-';
    for (var i = 0; i < 4; i++) s += Math.floor(r() * 0xffffffff).toString(16).padStart(8, '0');
    return s;
  };

  /* ============================================================ small utils */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  E.clamp = clamp;
  function isObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }
  function deepMerge(base, over) {
    if (Array.isArray(base) && Array.isArray(over)) return over.slice();
    if (!isObj(base) || !isObj(over)) return over === undefined ? base : over;
    var out = {};
    Object.keys(base).forEach(function (k) { out[k] = base[k]; });
    Object.keys(over).forEach(function (k) {
      if (isObj(base[k]) && isObj(over[k])) out[k] = deepMerge(base[k], over[k]);
      else out[k] = over[k];
    });
    return out;
  }
  function mergeById(base, over, key) {
    key = key || 'id';
    var out = (base || []).map(function (x) { return x; });
    (over || []).forEach(function (o) {
      if (!o || !o[key]) { out.push(o); return; }
      var idx = -1;
      for (var i = 0; i < out.length; i++) { if (out[i] && out[i][key] === o[key]) { idx = i; break; } }
      if (idx >= 0) out[idx] = deepMerge(out[idx], o); else out.push(o);
    });
    return out;
  }
  E.mergeContent = function (fb, co) {
    var out = {};
    Object.keys(fb || {}).forEach(function (k) { out[k] = fb[k]; });
    if (!co || typeof co !== 'object') return out;
    Object.keys(co).forEach(function (k) { if (co[k] !== undefined && co[k] !== null) out[k] = co[k]; });
    // per-id / per-key merges
    ['profiles', 'families', 'people', 'poti', 'taboo', 'items'].forEach(function (k) { if (Array.isArray(co[k]) && co[k].length) out[k] = mergeById(fb[k], co[k]); });
    if (co.endings) {
      if (Array.isArray(co.endings)) { out.endings = mergeById(fb.endings, co.endings); }
      else { out.endings = mergeById(fb.endings, Object.keys(co.endings).map(function (id) { var e = co.endings[id]; e = e || {}; e.id = e.id || id; return e; })); }
    }
    if (isObj(co.gates)) out.gates = deepMerge(fb.gates || {}, co.gates);
    if (Array.isArray(co.events) && co.events.length) out.events = co.events; // events whole-table replace
    if (Array.isArray(co.huishi) && co.huishi.length) out.huishi = co.huishi;
    if (Array.isArray(co.dianshi) && co.dianshi.length) out.dianshi = co.dianshi;
    ['meta', 'actions', 'rules', 'list', 'share', 'sources', 'ui', 'familyWeights'].forEach(function (k) { if (isObj(co[k])) out[k] = deepMerge(fb[k] || {}, co[k]); });
    return out;
  };

  E.endingDef = function (C, id) {
    var list = (C.endings || []);
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return { id: id, name: { zh: id, en: id }, seal: '?', bonus: E.ENDING_BONUS[id] || 0 };
  };
  /** Ending definition with per-profile variants merged over the base (GDD: profile-specific framing). */
  E.endingForProfile = function (C, id, profileId) {
    var def = E.endingDef(C, id);
    if (def && def.variants && profileId && def.variants[profileId]) {
      var merged = deepMerge(def, def.variants[profileId]);
      return merged;
    }
    return def;
  };
  E.profile = function (C, id) {
    var list = (C && C.profiles) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return list[0];
  };
  E.family = function (C, id) {
    var list = (C && C.families) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return list[0];
  };
  E.linesFor = function (C, profileId) {
    var p = E.profile(C, profileId);
    var base = E.PROFILE_LINES[profileId] || E.PROFILE_LINES['qing-daoguang-zhejiang'];
    if (p && p.lines) return { juren: p.lines.juren || base.juren, huishi: p.lines.huishi || base.huishi, yijia: p.lines.yijia || base.yijia, zhuangyuan: p.lines.zhuangyuan || base.zhuangyuan };
    return { juren: base.juren, huishi: base.huishi, yijia: base.yijia, zhuangyuan: base.zhuangyuan };
  };
  E.passCountFor = function (C, profileId) {
    var p = E.profile(C, profileId);
    if (p && p.dotsPass) return p.dotsPass;
    return ({ 'qing-daoguang-zhejiang': 9, 'qing-qianlong-jiangnan': 7, 'qing-qianlong-shandong': 14, 'ming-wanli': 35 })[profileId] || 9;
  };
  E.profileProvinces = function (C, profileId) {
    var p = E.profile(C, profileId);
    return (p && p.provinces && p.provinces.length) ? p.provinces : [];
  };

  /* ============================================================ actions (GDD §5.3 / v1.1) */
  E.actionMeta = function (C, id) {
    var groups = (C.actions || {});
    var all = [];
    Object.keys(groups).forEach(function (k) { if (Array.isArray(groups[k])) all = all.concat(groups[k]); });
    for (var i = 0; i < all.length; i++) if (all[i] && all[i].id === id) return all[i];
    return null;
  };
  E.actionGroupFor = function (slot) {
    var m = E.SLOT_META[slot];
    if (m.isEntry) return 'settle';
    if (m.isMain) return m.phase === 'day' ? 'day' : 'nightWing';
    if (m.isExit) return m.phase === 'day' ? 'day' : 'nightHome';
    return m.phase === 'day' ? 'day' : 'nightQi';
  };

  /** Describe an action's expected numeric effects for the card preview (no mutation). */
  E.previewAction = function (run, id, group) {
    group = group || 'day';
    var p = { body: 0, mind: 0, paper: 0, ideas: 0, silver: 0, messages: 0 };
    var note = null;
    switch (id) {
      case 'write': p.body = -10; p.mind = -7; note = 'minigame'; break;
      case 'think': p.body = -4; if (run.ideas < 4) { p.mind = 2; p.ideas = 1; } else { p.mind = 4; } p.paper = 3; break;
      case 'rest': p.body = 13; p.mind = 6; break;
      case 'eat': if (run.silver >= 2) { p.silver = -2; p.body = 9; p.mind = 4; } else { p.body = 3; p.mind = -2; note = 'coldMeal'; } break;
      case 'doctor': if (run.silver >= 3) { p.silver = -3; p.body = run.sick > 0 ? 8 : 5; p.mind = 2; note = run.sick > 0 ? 'clearSick' : null; } break;
      case 'social': p.body = -2; p.mind = 4; if (run.messages < 2) p.messages = 1; note = 'riskSocial'; break;
      case 'sleep': p.body = group === 'nightHome' ? 16 : 14; p.mind = group === 'nightHome' ? 10 : 8; break;
      case 'quiet':
        if (group === 'nightHome') { p.body = 4; p.mind = 10; }
        else { p.body = 3; p.mind = 11; }
        break;
      case 'read': case 'study': p.body = -3; p.mind = -2; if (run.ideas < 4) p.ideas = 1; break;
      case 'letter': p.body = -1; p.mind = 6; break;
      default: break;
    }
    return { fx: p, note: note };
  };

  E.actionAvailable = function (run, id) {
    if (id === 'doctor') return run.silver >= 3 ? { ok: true } : { ok: false, reason: 'silver3' };
    if (id === 'letter') return run.letterUses < 2 ? { ok: true } : { ok: false, reason: 'letterMax' };
    return { ok: true };
  };

  /** Apply a non-write action. Returns fx. Caller handles write via minigame. */
  E.applySimpleAction = function (run, id, group) {
    group = group || 'day';
    var fx = {};
    switch (id) {
      case 'think':
        fx.body = -4;
        if (run.ideas < 4) { fx.mind = 2; fx.ideas = 1; } else { fx.mind = 4; }
        fx.paper = 3; break;
      case 'rest': fx.body = 13; fx.mind = 6; break;
      case 'eat':
        if (run.silver >= 2) { fx.silver = -2; fx.body = 9; fx.mind = 4; }
        else { fx.body = 3; fx.mind = -2; run.coldMeals = (run.coldMeals || 0) + 1; fx._cold = true; }
        break;
      case 'doctor':
        fx.silver = -3;
        if (run.sick > 0) { fx.body = 8; fx.mind = 2; fx.sick = 0; }
        else { fx.body = 5; fx.mind = 2; }
        break;
      case 'social': {
        // talking in the cells was forbidden: 30% patrol reprimand (deterministic per seed+slot)
        var sCaught = E.rngFor(run.seed, 'social:' + run.slot)() < 0.3;
        fx.body = -2;
        if (sCaught) { fx.mind = -4; fx._caughtSocial = true; }
        else { fx.mind = 4; if (run.messages < 2) fx.messages = 1; }
        break;
      }
      case 'sleep':
        if (group === 'nightHome') { fx.body = 16; fx.mind = 10; } else { fx.body = 14; fx.mind = 8; }
        break;
      case 'quiet':
        if (group === 'nightHome') { fx.body = 4; fx.mind = 10; }
        else { fx.body = 3; fx.mind = 11; }
        break;
      case 'read': case 'study': fx.body = -3; fx.mind = -2; if (run.ideas < 4) fx.ideas = 1; break;
      case 'letter': fx.body = -1; fx.mind = 6; run.letterUses = (run.letterUses || 0) + 1; break;
      case 'settle-body': fx.body = 2; break;
      case 'settle-idea': fx.body = -2; fx.ideas = 1; break;
      case 'settle-msg': {
        var gCaught = E.rngFor(run.seed, 'settleMsg:' + run.slot)() < 0.3;
        if (gCaught) { fx.mind = -3; fx._caughtSettle = true; }
        else { fx.mind = 2; fx.messages = 1; }
        break;
      }
      default: break;
    }
    E.applyFx(run, fx);
    return fx;
  };

  E.applyFx = function (run, fx) {
    if (!fx) return;
    ['body', 'mind', 'paper', 'neat'].forEach(function (k) { if (typeof fx[k] === 'number') run[k] = clamp(run[k] + fx[k], 0, 100); });
    if (typeof fx.silver === 'number') run.silver = Math.max(0, run.silver + fx.silver);
    if (typeof fx.ideas === 'number') run.ideas = clamp(run.ideas + fx.ideas, 0, 4);
    if (typeof fx.messages === 'number') run.messages = clamp(run.messages + fx.messages, 0, 2);
    if (typeof fx.hints === 'number') run.hints = clamp(run.hints + fx.hints, 0, 2);
    if (typeof fx.oilPaper === 'number') run.oilPaper = clamp(run.oilPaper + fx.oilPaper, 0, 2);
    if (typeof fx.oilcloth === 'number') run.oilPaper = clamp(run.oilPaper + fx.oilcloth, 0, 2);
    if (typeof fx.spareCandle === 'number') run.spareCandle = clamp(run.spareCandle + fx.spareCandle, 0, 2);
    if (typeof fx.sick === 'number') run.sick = clamp(fx.sick, 0, 2);
    if (typeof fx.nextWriteProgress === 'number') run.nextWriteProgress = clamp((run.nextWriteProgress || 0) + fx.nextWriteProgress, -10, 10);
    if (typeof fx.nextWriteStability === 'number') run.nextWriteStability = clamp((run.nextWriteStability || 0) + fx.nextWriteStability, -30, 30);
    if (typeof fx.letterUses === 'number') run.letterUses = clamp((run.letterUses || 0) + fx.letterUses, 0, 2);
  };
  E.fxKeys = function (fx) {
    if (!fx) return [];
    return ['body', 'mind', 'paper', 'silver', 'ideas', 'neat', 'messages', 'hints', 'oilPaper', 'spareCandle', 'sick'].filter(function (k) { return typeof fx[k] === 'number' && fx[k] !== 0; });
  };

  /* ============================================================ events */
  E.eventById = function (C, id) {
    var list = C.events || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  };
  E.requiresOk = function (run, req) {
    if (!req) return true;
    for (var k in req) {
      if (!Object.prototype.hasOwnProperty.call(req, k)) continue;
      var v = req[k];
      if (k === 'sick') { if (run.sick !== v) return false; }
      else if (k === 'flag') { if (!run.flags || !run.flags[v]) return false; }
      else { var cur = run[k]; if (typeof cur !== 'number') cur = 0; if (cur < v) return false; }
    }
    return true;
  };

  /** Fixed events for a slot, in order (alias-tolerant; works with content.js or fallback). */
  E.fixedEventsForSlot = function (C, slot) {
    var want = E.FIXED_SLOT_IDS[slot] || [];
    var out = [];
    want.forEach(function (key) {
      var aliases = E.FIXED_ALIASES[key] || [key];
      var found = null, i, j;
      for (i = 0; i < aliases.length && !found; i++) { found = E.eventById(C, aliases[i]); }
      if (!found) {
        var list = C.events || [];
        for (j = 0; j < list.length; j++) {
          var ev = list[j];
          if (!ev || out.indexOf(ev) >= 0) continue;
          if (ev.slot === slot || (ev.slots && ev.slots.indexOf(slot) >= 0)) {
            if (key === 'candle-wind' && ev.variant !== 'candle' && ev.id !== 'candle-wind') continue;
            if (key === 'mid-autumn' && ev.id !== 'mid-autumn') continue;
            found = ev; break;
          }
        }
      }
      if (found && out.indexOf(found) < 0) out.push(found);
    });
    return out;
  };

  E.isEmergencyEvent = function (ev) { return ev && (ev.kind === 'emergency' || ev.variant === 'rain' || ev.variant === 'candle' || ev.variant === 'patrol'); };
  E.isAutoEvent = function (ev) { return ev && ev.kind === 'auto'; };
  E.isFixedEvent = function (ev) { return ev && (ev.slots && ev.slots.indexOf('FIXED') >= 0) || (ev && E.FIXED_IDS[ev.id]); };

  /** Pick a random event for one of the 5 random slots (deterministic from seed + slot). */
  E.pickRandomEvent = function (C, run, slot) {
    if (run.slotEvents && run.slotEvents[slot]) {
      var pre = E.eventById(C, run.slotEvents[slot]);
      if (pre) return pre;
    }
    var profile = E.profile(C, run.profileId);
    var weights = (profile && profile.eventWeights) || {};
    var day = E.SLOT_META[slot].day;
    function eligible(ev, relaxSlot) {
      if (!ev) return false;
      if (E.FIXED_IDS[ev.id] || ev.id === 'chill' || ev.id === 'cold-night') return false;
      var kind = ev.kind;
      if (kind === 'fixed' || kind === 'emergency' || kind === 'auto' || kind === 'scene') return false;
      if (ev.id === 'seal-copy' || ev.id === 'baojie' || ev.id === 'niti' || ev.id === 'fubang' || ev.id === 'gui-list' || ev.id === 'review-paper' || ev.id === 'gongche') return false;
      if (!relaxSlot) {
        var slots = ev.slots || (ev.slot ? [ev.slot] : null);
        if (slots && slots.length) { if (slots.indexOf(slot) < 0 && slots.indexOf('*') < 0) return false; }
        else if (ev.days && ev.days.length) { if (ev.days.indexOf(day) < 0) return false; }
        else if (ev.minDay && day < ev.minDay) return false;
      }
      if (ev.profiles && ev.profiles.length && ev.profiles.indexOf('*') < 0 && ev.profiles.indexOf(run.profileId) < 0) return false;
      if (ev.profile && ev.profile !== run.profileId) return false;
      if ((run.usedEventIds || []).indexOf(ev.id) >= 0) return false;
      if (ev.requires && !E.requiresOk(run, ev.requires)) return false;
      return true;
    }
    var all = C.events || [];
    var pool = all.filter(function (ev) { return eligible(ev, false); });
    if (!pool.length) pool = all.filter(function (ev) { return eligible(ev, true); });
    if (!pool.length) return null;
    // tone guard: 2 consecutive negative -> neutral/positive; by D6D no positive seen -> force on D7N
    var neg = run.negStreak || 0;
    var filter = null;
    if (slot === 'D7N' && !run.positiveSeen) filter = function (ev) { return ev.tone !== 'negative'; };
    else if (neg >= 2) filter = function (ev) { return ev.tone !== 'negative'; };
    if (filter) { var f2 = pool.filter(filter); if (f2.length) pool = f2; }
    var rnd = E.rngFor(run.seed, 'event:' + slot);
    var total = 0;
    var WALIAS = { 'cold-night': 'chill', 'water-short': 'rain-damp', 'first-night': 'drum', 'neighbor-talk': 'rumor', 'food-fire': 'food-bad', 'ink-blot': 'paper-wet' };
    var ws = pool.map(function (ev) { var w = (ev.weight != null ? ev.weight : 1) * (weights[ev.id] || weights[WALIAS[ev.id] || ''] || 1); total += w; return w; });
    var r = rnd() * total, acc = 0, chosen = pool[pool.length - 1];
    for (var i = 0; i < pool.length; i++) { acc += ws[i]; if (r <= acc) { chosen = pool[i]; break; } }
    run.slotEvents = run.slotEvents || {};
    run.slotEvents[slot] = chosen.id;
    return chosen;
  };
  /** Record that an event has been shown; updates tone guards. */
  E.markEventUsed = function (run, ev, slot) {
    if (!ev) return;
    run.usedEventIds = run.usedEventIds || [];
    if (run.usedEventIds.indexOf(ev.id) < 0) run.usedEventIds.push(ev.id);
    if (slot) { run.usedEvents = run.usedEvents || []; if (run.usedEvents.indexOf('slot:' + slot) < 0) run.usedEvents.push('slot:' + slot); }
    if (ev.tone === 'negative') run.negStreak = (run.negStreak || 0) + 1;
    else { run.negStreak = 0; run.positiveSeen = true; }
  };

  /** Normalize taboo entries so both GDD segment shape and 【】 shape work. */
  E.normalizeTaboo = function (t) {
    if (!t) return null;
    if (t._norm) return t;
    var out = JSON.parse(JSON.stringify(t));
    if (!out.instruction) out.instruction = out.prompt || { zh: '圈出草稿中的问题。', en: 'Mark the problems in the draft.' };
    if (out.text && typeof out.text === 'string') out.text = [{ line: 1, segments: [{ t: out.text, mark: 'none' }] }];
    if (Array.isArray(out.text) && out.text.length && typeof out.text[0] === 'string') {
      out.text = out.text.map(function (line, i) { return { line: i + 1, segments: [{ t: line, mark: 'none' }] }; });
    }
    out.candidates = [];
    (out.text || []).forEach(function (ln, li) {
      (ln.segments || []).forEach(function (seg, si) {
        if (seg.mark === 'real' || seg.mark === 'decoy') out.candidates.push({ line: li, seg: si, t: seg.t, mark: seg.mark, why: seg.why, fix: seg.fix });
        // parse 【…】 inside plain segments
        if (!seg.mark && seg.t && seg.t.indexOf('【') >= 0) {
          var parts = seg.t.split(/(【[^】]*】)/);
          var newSegs = [];
          parts.forEach(function (p) {
            if (!p) return;
            if (p.charAt(0) === '【') {
              var txt = p.slice(1, -1);
              var issue = (out.issues || []).filter(function (it) { return it.token === txt || (it.token && txt.indexOf(it.token) >= 0) || (it.token && it.token.indexOf(txt) >= 0); })[0];
              newSegs.push({ t: txt, mark: issue ? 'real' : 'decoy', why: issue && issue.why, fix: issue && issue.fix });
            } else newSegs.push({ t: p, mark: 'none' });
          });
          ln.segments.splice.apply(ln.segments, [si, 1].concat(newSegs));
        }
      });
    });
    // recompute candidates after 【】 parse
    out.candidates = [];
    (out.text || []).forEach(function (ln, li) {
      (ln.segments || []).forEach(function (seg, si) {
        if (seg.mark === 'real' || seg.mark === 'decoy') out.candidates.push({ key: li + ':' + si, line: li, seg: si, t: seg.t, mark: seg.mark, why: seg.why, fix: seg.fix });
      });
    });
    out._norm = true;
    return out;
  };

  /* ============================================================ scoring (GDD §9.2) */
  function mean3(arr) { var a = arr || []; var s = 0; for (var i = 0; i < 3; i++) s += (typeof a[i] === 'number' ? a[i] : 0); return s / 3; }
  E.gateScore = function (run) {
    var a = run.act1 || {};
    var duiju = typeof a.duijuScore === 'number' ? a.duijuScore : 0;
    var kekaoPoti = typeof a.kekaoPotiScore === 'number' ? a.kekaoPotiScore : 0;
    var kekaoTaboo = typeof a.kekaoTabooScore === 'number' ? a.kekaoTabooScore : 0;
    return 0.35 * duiju + 0.35 * kekaoPoti + 0.30 * kekaoTaboo;
  };
  E.allowedPRange = function (endingId, profileId) {
    var L = E.PROFILE_LINES[profileId] || E.PROFILE_LINES['qing-daoguang-zhejiang'];
    switch (endingId) {
      case 'tongshi-fail': return [0, 0];
      case 'kekao-fail': return [0, 50];
      case 'collapse-body': case 'collapse-mind': return [0, 800];
      case 'paper-unfinished': return [0, 800];
      case 'xiangshi-fail': return [0, L.juren - 1];
      case 'juren-silence': return [L.juren, 900];
      case 'huishi-fail': return [L.juren, L.huishi - 1];
      case 'jinshi': return [L.huishi - 20, L.yijia - 1];
      case 'yijia': return [L.yijia - 40, L.zhuangyuan - 1];
      case 'zhuangyuan': return [L.zhuangyuan - 40, 900];
      default: return [0, 900];
    }
  };

  /** Full score breakdown for an ending. Returns {score, breakdown, P, raw, details, adjusted}. */
  E.computeScore = function (C, run, endingId) {
    var rawMode = endingId === '__raw';
    var bonus = rawMode ? 0 : E.ENDING_BONUS[endingId];
    var L = E.linesFor(C, run.profileId);
    var raw = {};
    var out;
    if (!rawMode && endingId === 'tongshi-fail') {
      out = { breakdown: { paper: 0, quality: 0, presence: 0, resilience: 0, endingBonus: 10 }, score: 10, P: 0 };
      out.details = { note: 'tongshi-fail: P = 0, score = 10 (GDD §9.2)' };
      return out;
    }
    var gs = E.gateScore(run);
    if (!rawMode && endingId === 'kekao-fail') {
      var Pk = Math.round(0.5 * gs);
      var bk = { paper: 0, quality: 0, presence: Pk, resilience: 0, endingBonus: 20 };
      out = { breakdown: bk, score: 20 + Pk, P: Pk, raw: { gateScore: gs } };
      out.details = { gateScore: gs, note: 'kekao-fail: P = round(0.5 × gateScore), score = 20 + P' };
      return out;
    }
    var paperC = clamp(run.paper, 0, 100), neatC = clamp(run.neat, 0, 100);
    var sessArr = run.sessions || {};
    var okArr = sessArr.sessionOk || [];
    var okCount = 0; for (var i = 0; i < 3; i++) if (okArr[i]) okCount++;
    var sessionOk = 100 * (okCount / 3);
    var sPaper = 0.50 * paperC + 0.25 * neatC + 0.25 * sessionOk;
    var paperPts = Math.round(2.5 * sPaper);

    var themeAvg = mean3(sessArr.potiScores);
    var writes = sessArr.writes || [];
    var writeAvg = writes.length ? writes.reduce(function (s, w) { return s + (w.writeScore || 0); }, 0) / writes.length : 0;
    var ideasUsed = sessArr.ideasUsedTotal || 0;
    var ideaBonus = Math.min(100, 25 * ideasUsed);
    var sQuality = 0.45 * themeAvg + 0.45 * writeAvg + 0.10 * ideaBonus;
    var qualityPts = Math.round(3.5 * sQuality);

    var auditAvg = mean3(sessArr.tabooScores);
    var emergencyAvg = mean3(sessArr.emergencyScores);
    var sPresence = 0.40 * auditAvg + 0.35 * emergencyAvg + 0.25 * gs;
    var presencePts = Math.round(2.0 * sPresence);

    var bodyEnd = run.body, mindEnd = run.mind;
    if (endingId === 'collapse-body') bodyEnd = 0;
    if (endingId === 'collapse-mind') mindEnd = 0;
    var endVital = (clamp(bodyEnd, 0, 100) + clamp(mindEnd, 0, 100)) / 2;
    var health = clamp(100 - 15 * (run.sickDaysEnded || 0), 0, 100);
    var resource = clamp(100 - 12 * (run.coldMeals || 0) - 8 * Math.max(0, 2 - (run.silver || 0)), 0, 100);
    var sResilience = 0.50 * endVital + 0.25 * health + 0.25 * resource;
    var resiliencePts = Math.round(sResilience);

    var b = { paper: paperPts, quality: qualityPts, presence: presencePts, resilience: resiliencePts, endingBonus: bonus };
    var P = b.paper + b.quality + b.presence + b.resilience;
    // Guard: keep P inside the server-validated range for this ending/profile.
    var range = rawMode ? [0, 900] : E.allowedPRange(endingId, run.profileId);
    var rawP = P; var adjusted = null;
    var order = ['presence', 'quality', 'paper', 'resilience'];
    if (!rawMode && P > range[1]) {
      var excess = P - range[1];
      for (var k = 0; k < order.length && excess > 0; k++) {
        var key = order[k]; var cut = Math.min(excess, b[key]);
        b[key] -= cut; excess -= cut; P -= cut;
      }
      adjusted = { direction: 'cap', from: rawP, to: P, reason: 'early-exit cap (server consistency)' };
    } else if (!rawMode && P < range[0]) {
      var need = range[0] - P;
      var addOrder = ['presence', 'quality'];
      for (var k2 = 0; k2 < addOrder.length && need > 0; k2++) {
        var key2 = addOrder[k2]; var room = E.CAPS[key2] - b[key2]; var add = Math.min(need, room);
        b[key2] += add; need -= add; P += add;
      }
      if (need > 0) { var addR = Math.min(need, E.CAPS.resilience - b.resilience); b.resilience += addR; need -= addR; P += addR; }
      adjusted = { direction: 'floor', from: rawP, to: P, reason: 'ending consistency floor (server consistency)' };
    }
    var score = b.paper + b.quality + b.presence + b.resilience + b.endingBonus;
    out = {
      score: score, P: P, breakdown: b, adjusted: adjusted,
      raw: {
        paper: { state: Math.round(paperC), neat: Math.round(neatC), sessionOk: okCount + '/3', sPaper: +sPaper.toFixed(2) },
        quality: { themeAvg: +themeAvg.toFixed(1), writeAvg: +writeAvg.toFixed(1), ideasUsed: ideasUsed, ideaBonus: ideaBonus, writes: writes.length, sQuality: +sQuality.toFixed(2) },
        presence: { auditAvg: +auditAvg.toFixed(1), emergencyAvg: +emergencyAvg.toFixed(1), gateScore: +gs.toFixed(1), duiju: run.act1 && run.act1.duijuScore, kekaoPoti: run.act1 && run.act1.kekaoPotiScore, kekaoTaboo: run.act1 && run.act1.kekaoTabooScore, sPresence: +sPresence.toFixed(2) },
        resilience: { bodyEnd: Math.round(bodyEnd), mindEnd: Math.round(mindEnd), endVital: +endVital.toFixed(1), sickDays: run.sickDaysEnded || 0, health: health, coldMeals: run.coldMeals || 0, silverEnd: run.silver || 0, resource: resource, sResilience: +sResilience.toFixed(1) },
        endingBonus: bonus
      }
    };
    out.details = {
      note: 'P = paper + quality + presence + resilience; score = P + endingBonus',
      lines: L, endingLines: range
    };
    return out;
  };

  /* ============================================================ ending determination */
  E.checkCollapse = function (run) {
    if (run.body <= 0) return 'collapse-body';
    if (run.mind <= 0) return 'collapse-mind';
    return null;
  };
  E.gradeToThemeScore = function (grade) {
    if (grade === 'good' || grade === 'upper' || grade === 'excellent') return 100;
    if (grade === 'fair' || grade === 'middle' || grade === 'ok') return 65;
    return 30;
  };
  E.gradeToGateScore = function (grade) {
    if (grade === 'good' || grade === 'upper' || grade === 'excellent') return 100;
    if (grade === 'fair' || grade === 'middle' || grade === 'ok') return 65;
    return 30;
  };
  E.duijuScoreOf = function (grade) { return grade === 'excellent' ? 100 : grade === 'good' ? 70 : 0; };

  /** Provincial outcome from P. */
  E.provincialOutcome = function (C, run, P) {
    var L = E.linesFor(C, run.profileId);
    var N = E.passCountFor(C, run.profileId);
    var passed = P >= L.juren;
    var rank = null;
    if (passed) {
      var span = Math.max(1, 900 - L.juren);
      var frac = (P - L.juren) / span;
      rank = 1 + Math.round((1 - frac) * (N - 1));
      rank = clamp(rank, 1, N);
    }
    return { passed: passed, rank: rank, P: P, line: L.juren, passCount: N };
  };

  /** Higher-gate resolution given P + huishi bonus + dianshi bonus. */
  E.higherOutcome = function (C, run, P, c, d) {
    var L = E.linesFor(C, run.profileId);
    var huishiTotal = P + (c || 0);
    if (huishiTotal < L.huishi) return { ending: 'huishi-fail', huishiTotal: huishiTotal, dianshiTotal: null, c: c || 0, d: 0 };
    var dianshiTotal = huishiTotal + (d || 0);
    var ending = 'jinshi';
    if (dianshiTotal >= L.zhuangyuan) ending = 'zhuangyuan';
    else if (dianshiTotal >= L.yijia) ending = 'yijia';
    return { ending: ending, huishiTotal: huishiTotal, dianshiTotal: dianshiTotal, c: c || 0, d: d || 0 };
  };

  /* ============================================================ run creation */
  E.createRun = function (C, opts) {
    opts = opts || {};
    var seed = String(opts.seed || E.newSeed());
    if (!/^\d{5,12}$/.test(seed)) seed = String(seed).replace(/[^0-9]/g, '').slice(0, 8) || E.newSeed();
    var profileId = opts.profileId || 'qing-daoguang-zhejiang';
    if (!E.PROFILE_LINES[profileId]) profileId = 'qing-daoguang-zhejiang';
    var run = {
      version: '1.1.0', runId: E.newRunId(), seed: seed, profileId: profileId,
      startedAt: Date.now(), elapsedMs: 0,
      huishiPick: null, dianshiPick: null, appliedBeats: {},
      stage: 'act1', act1: { step: 'duiju' },
      slot: 'D1D', beatIndex: 0,
      familyId: opts.familyId || null, regionId: opts.regionId || null,
      examName: null, examNo: null,
      body: 78, mind: 78, paper: 0, neat: 100, silver: 10,
      ideas: 0, hints: 0, messages: 0, oilPaper: 0, spareCandle: 0,
      sick: 0, sickDaysEnded: 0, coldMeals: 0, letterUses: 0,
      nextWriteProgress: 0, nextWriteStability: 0, candleOut: false,
      usedEventIds: [], usedEvents: [], slotEvents: {}, negStreak: 0, positiveSeen: false,
      flags: {},
      sessions: { potiScores: [null, null, null], tabooScores: [null, null, null], emergencyScores: [null, null, null], writes: [], ideasUsedTotal: 0, sessionOk: [false, false, false], handIn: [false, false, false] },
      log: [],
      house: { introSeen: false },
      tutorialSeen: false
    };
    // family start
    var famId = run.familyId || E.drawFamily(C, run).id;
    run.familyId = famId;
    var fam = E.family(C, famId);
    var st = fam.start || ({ commoner: { silver: 6, body: 76, mind: 76, hints: 0, oilPaper: 0, spareCandle: 0 }, gentry: { silver: 11, body: 78, mind: 78, hints: 1, oilPaper: 1, spareCandle: 0 }, official: { silver: 18, body: 80, mind: 82, hints: 2, oilPaper: 1, spareCandle: 1 } })[famId] || { silver: 10, body: 78, mind: 78, hints: 0, oilPaper: 0, spareCandle: 0 };
    run.silver = st.silver; run.body = st.body; run.mind = st.mind; run.hints = st.hints || 0;
    run.oilPaper = st.oilPaper || 0; run.spareCandle = st.spareCandle || 0;
    // profile silver modifier (GDD §3.1): jiangnan +2, shandong -2
    if (profileId === 'qing-qianlong-jiangnan') run.silver += 2;
    if (profileId === 'qing-qianlong-shandong') run.silver -= 2;
    if (run.silver < 1) run.silver = 1;
    // region
    var provinces = E.profileProvinces(C, profileId);
    var region = null;
    if (run.regionId) region = provinces.filter(function (p) { return p.id === run.regionId; })[0];
    if (!region) {
      region = E.drawRegion(C, run, 0, null);
      run.regionId = region.id;
    }
    run.regionName = region.name;
    // travelling fee
    var fee = region.fee || 2;
    run.silver = Math.max(1, run.silver - fee);
    run.travelFee = fee;
    // exam name + number
    var nm = E.makeExamName(C, run);
    run.examName = nm.name; run.examNo = nm.no;
    // precompute random events for the 5 slots is deferred to pickRandomEvent so state stays in order
    return run;
  };

  E.drawRegion = function (C, run, attempt, intendedId) {
    var provinces = E.profileProvinces(C, run.profileId);
    if (!provinces.length) return { id: 'default', name: { zh: '本省', en: 'This province' }, fee: 2 };
    var rnd = E.rngFor(run.seed, 'region:' + attempt + ':' + (intendedId || ''));
    var idx;
    if (intendedId) {
      var wanted = -1;
      for (var i = 0; i < provinces.length; i++) if (provinces[i].id === intendedId) { wanted = i; break; }
      if (wanted >= 0 && rnd() < 0.5) idx = wanted;
    }
    if (idx === undefined) {
      // weight: closer prefectures slightly more likely; deterministic
      var weights = provinces.map(function (p) { return p.fee === 2 ? 2 : p.fee === 3 ? 1.6 : p.fee === 4 ? 1.2 : p.fee === 5 ? 0.9 : 0.7; });
      var total = weights.reduce(function (a, b) { return a + b; }, 0);
      var r = rnd() * total, acc = 0; idx = provinces.length - 1;
      for (var k = 0; k < provinces.length; k++) { acc += weights[k]; if (r <= acc) { idx = k; break; } }
    }
    return provinces[idx];
  };
  E.drawFamily = function (C, run) {
    var w = (C.familyWeights) || { commoner: 0.55, gentry: 0.33, official: 0.12 };
    var ids = ['commoner', 'gentry', 'official'];
    var rnd = E.rngFor(run.seed, 'family:' + (run.familyAttempt || 0));
    var r = rnd(), acc = 0, picked = 'commoner';
    for (var i = 0; i < ids.length; i++) { acc += (w[ids[i]] || 0); if (r <= acc) { picked = ids[i]; break; } }
    return E.family(C, picked);
  };

  E.makeExamName = function (C, run) {
    var list = C.list || {};
    var surnames = (list.surnames && list.surnames.length) ? list.surnames : ['沈', '陈', '周', '顾', '陆', '俞', '张', '王', '李', '赵'];
    var givens = (list.givenNames && list.givenNames.length) ? list.givenNames : ['砚秋', '慕云', '清和', '景明', '之澜', '怀瑾'];
    var rnd = E.rngFor(run.seed, 'examname');
    var sur = surnames[Math.floor(rnd() * surnames.length)];
    var giv = givens[Math.floor(rnd() * givens.length)];
    var p = E.profile(C, run.profileId);
    var prefix = (p && p.short && p.short.zh) ? ({ '浙江': '浙', '山东': '鲁', '江南': '江', '明万历': '明' })[p.short.zh] || p.short.zh.charAt(0) : '考';
    var no = prefix + '字第' + (20 + Math.floor(rnd() * 180)) + '号';
    return { name: sur + giv, no: no };
  };

  /** Generate the provincial list names (N = passCount), inserting player's name at rank when passed. */
  E.makeList = function (C, run, outcome) {
    var list = C.list || {};
    var surnames = (list.surnames && list.surnames.length) ? list.surnames : ['沈', '陈', '周', '顾', '陆', '俞', '张', '王', '李', '赵'];
    var givens = (list.givenNames && list.givenNames.length) ? list.givenNames : ['砚秋', '慕云', '清和', '景明', '之澜', '怀瑾'];
    var N = outcome.passCount || E.passCountFor(C, run.profileId);
    var rnd = E.rngFor(run.seed, 'listnames');
    var used = {}; used[run.examName] = true;
    var names = [];
    for (var i = 0; i < N; i++) {
      var full = '', guard = 0;
      do { full = surnames[Math.floor(rnd() * surnames.length)] + givens[Math.floor(rnd() * givens.length)]; guard++; } while (used[full] && guard < 60);
      used[full] = true; names.push(full);
    }
    var playerIndex = -1;
    if (outcome.passed && outcome.rank) { playerIndex = clamp(outcome.rank - 1, 0, N - 1); names[playerIndex] = run.examName; }
    var provinces = E.profileProvinces(C, run.profileId);
    var rows = names.map(function (nm, i) {
      var prov = provinces.length ? provinces[Math.floor(rnd() * provinces.length)] : null;
      var isPlayer = outcome.passed && i === playerIndex;
      return { rank: i + 1, name: nm, place: prov ? prov.name : null, isPlayer: isPlayer };
    });
    return { rows: rows, N: N, playerIndex: playerIndex, playerName: run.examName };
  };

  /* ============================================================ session / day helpers */
  E.dayStart = function (run) {
    // sickness drains body at start of day (GDD: 每日开始体力 −3)
    if (run.sick > 0) {
      run.body = clamp(run.body - 3, 0, 100);
      run.log.push({ slot: run.slot, kind: 'sick', text: 'sickDayStart' });
    }
  };
  E.endOfDay = function (run) {
    if (run.sick > 0) {
      run.sickDaysEnded = (run.sickDaysEnded || 0) + 1;
      run.sick = Math.max(0, run.sick - 1);
    }
  };
  E.nextSlot = function (slot) {
    var i = E.SLOTS.indexOf(slot);
    if (i < 0 || i >= E.SLOTS.length - 1) return null;
    return E.SLOTS[i + 1];
  };
  E.isWriteAllowedInSlot = function (slot) { return ['D2D', 'D3D', 'D5D', 'D6D', 'D8D', 'D9D', 'D2N', 'D5N', 'D8N'].indexOf(slot) >= 0; };

  /** Build the ordered beats for a slot (deterministic; engine executes run.beatIndex onwards). */
  E.beatsForSlot = function (C, run, slot) {
    var m = E.SLOT_META[slot];
    var beats = [];
    function fixed(key) {
      var aliases = E.FIXED_ALIASES[key] || [key];
      var ev = null;
      for (var i = 0; i < aliases.length && !ev; i++) ev = E.eventById(C, aliases[i]);
      if (!ev) {
        var list = C.events || [];
        for (var j = 0; j < list.length; j++) {
          if (list[j] && list[j].slot === slot && (list[j].kind === 'fixed' || list[j].kind === 'emergency' || list[j].kind === 'auto')) { ev = list[j]; break; }
        }
      }
      if (ev) {
        var type = E.isEmergencyEvent(ev) ? 'emergency' : E.isAutoEvent(ev) ? 'auto' : 'choice';
        beats.push({ type: type, ev: ev });
      } else if (key === 'mid-autumn') {
        // mid-autumn may be optional if content omits it
      }
      return ev;
    }
    if (slot === 'D1D') {
      fixed('entrance-search');
      beats.push({ type: 'settle' });
    } else if (slot === 'D1N') {
      var ev1 = E.pickRandomEvent(C, run, 'D1N'); if (ev1) beats.push({ type: 'choice', ev: ev1 });
      beats.push({ type: 'action', group: 'nightQi' });
    } else if (/^D[258]D$/.test(slot)) {
      var sess = m.session;
      var poti = E.potiForSession(C, run, sess);
      beats.push({ type: 'poti', poti: poti, session: sess });
      var taboo = E.tabooForSession(C, run, sess);
      if (taboo) beats.push({ type: 'taboo', taboo: taboo, session: sess, cycle: sess });
      if (slot === 'D5D') fixed('patrol-sit');
      beats.push({ type: 'action', group: 'day' });
    } else if (slot === 'D2N') {
      fixed('rain-leak');
      beats.push({ type: 'action', group: 'nightWing' });
    } else if (slot === 'D5N') {
      fixed('cold-night');
      beats.push({ type: 'action', group: 'nightWing' });
    } else if (slot === 'D8N') {
      fixed('candle-wind');
      fixed('mid-autumn');
      beats.push({ type: 'action', group: 'nightWing' });
    } else if (slot === 'D3D' || slot === 'D6D') {
      var evr = E.pickRandomEvent(C, run, slot); if (evr) beats.push({ type: 'choice', ev: evr });
      beats.push({ type: 'action', group: 'day' });
      beats.push({ type: 'handin', session: m.session });
    } else if (slot === 'D9D') {
      fixed('paper-call');
      beats.push({ type: 'action', group: 'day' });
      beats.push({ type: 'handin', session: 3 });
    } else if (slot === 'D3N' || slot === 'D6N') {
      beats.push({ type: 'action', group: 'nightHome' });
    } else if (slot === 'D4D' || slot === 'D7D') {
      beats.push({ type: 'settle', reentry: true });
    } else if (slot === 'D4N' || slot === 'D7N') {
      var evn = E.pickRandomEvent(C, run, slot); if (evn) beats.push({ type: 'choice', ev: evn });
      beats.push({ type: 'action', group: 'nightQi' });
    } else if (slot === 'D9N') {
      fixed('seal-copy');
      beats.push({ type: 'list' });
    }
    return beats;
  };

  E.potiForSession = function (C, run, session) {
    var prof = E.profile(C, run.profileId);
    var ex = (prof.exams || [])[session - 1];
    var list = C.poti || [];
    var id = ex && ex.potiId;
    var found = null;
    if (id) { for (var i = 0; i < list.length; i++) if (list[i] && list[i].id === id) { found = list[i]; break; } }
    if (!found) {
      for (var j = 0; j < list.length; j++) {
        var p = list[j]; if (!p || p.session !== session || p.id === 'kekao') continue;
        var profs = p.profiles || (p.profile ? [p.profile] : ['*']);
        if (profs.indexOf('*') >= 0 || profs.indexOf(run.profileId) >= 0) { found = p; break; }
      }
    }
    return found;
  };
  E.kekaoPoti = function (C) {
    if (C.gates && C.gates.kekao && C.gates.kekao.blocks) return C.gates.kekao;
    var list = C.poti || [];
    for (var i = 0; i < list.length; i++) if (list[i] && (list[i].id === 'kekao' || list[i].session === 0)) return list[i];
    return null;
  };
  E.tabooForSession = function (C, run, session) {
    var prof = E.profile(C, run.profileId);
    var ex = (prof.exams || [])[session - 1];
    var list = C.taboo || [];
    var id = ex && ex.tabooId;
    var found = null;
    if (id) { for (var i = 0; i < list.length; i++) if (list[i] && list[i].id === id) { found = list[i]; break; } }
    if (!found) {
      for (var j = 0; j < list.length; j++) {
        var t = list[j]; if (!t || t.cycle !== session) continue;
        var profs = t.profiles || ['*'];
        if (profs.indexOf('*') >= 0 || profs.indexOf(run.profileId) >= 0) { found = t; break; }
      }
    }
    return E.normalizeTaboo(found);
  };
  E.tabooKekao = function (C) {
    var list = C.taboo || [];
    for (var i = 0; i < list.length; i++) if (list[i] && (list[i].id === 'taboo-r0' || list[i].cycle === 0 || list[i].ctx === 'kekao')) return E.normalizeTaboo(list[i]);
    return E.normalizeTaboo(list[0] || null);
  };
  E.duijuRound = function (C) {
    var d = (C.gates && C.gates.duiju) || C.duiju;
    if (Array.isArray(d)) return d;
    if (d && Array.isArray(d.rounds)) return d.rounds;
    if (d && d.options) return [d];
    return [];
  };
  E.huishiFor = function (C, run) {
    var set = (E.profile(C, run.profileId) || {}).huishiSet || (run.profileId === 'ming-wanli' ? 'ming' : 'qing');
    var list = C.huishi || [];
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].set === set) return list[i];
    for (var j = 0; j < list.length; j++) if (list[j] && (list[j].set === '*' || !list[j].set)) return list[j];
    return list[0] || null;
  };
  E.dianshiFor = function (C, run) {
    var set = (E.profile(C, run.profileId) || {}).dianshiSet || (run.profileId === 'ming-wanli' ? 'ming' : 'qing');
    var list = C.dianshi || [];
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].set === set) return list[i];
    for (var j = 0; j < list.length; j++) if (list[j] && (list[j].set === '*' || !list[j].set)) return list[j];
    return list[0] || null;
  };

  /* ============================================================ write result application */
  E.applyWriteResult = function (run, res, opts) {
    opts = opts || {};
    var slot = opts.slot || run.slot;
    var m = E.SLOT_META[slot] || { phase: 'day' };
    var night = m.phase === 'night';
    var progMod = run.nextWriteProgress || 0;
    var stabMod = run.nextWriteStability || 0;
    var stability = clamp(Math.round(res.stability != null ? res.stability : 70) + stabMod, 0, 100);
    var ideasUsed = res.ideasUsed != null ? clamp(res.ideasUsed, 0, 1) : 0;
    var ideasRemaining = Math.max(0, 4 - (run.sessions.ideasUsedTotal || 0));
    if (ideasUsed > ideasRemaining) ideasUsed = 0;
    if (ideasUsed > run.ideas) ideasUsed = 0;
    var progress = Math.max(0, Math.round(res.progress != null ? res.progress : (res.paper || 10)) + progMod);
    var writeScore = clamp(Math.min(100, stability + 6 * ideasUsed), 0, 100);
    // costs
    var cost = { body: night ? -9 : -10, mind: night ? -10 : -7 };
    if (run.sick > 0) cost.body -= 2;
    run.nextWriteProgress = 0; run.nextWriteStability = 0;
    E.applyFx(run, { body: cost.body, mind: cost.mind, paper: progress });
    if (ideasUsed) { run.ideas = clamp(run.ideas - ideasUsed, 0, 4); run.sessions.ideasUsedTotal += ideasUsed; }
    run.sessions.writes.push({ slot: slot, stability: stability, progress: progress, writeScore: writeScore, ideasUsed: ideasUsed, stance: res.stance || null, day: m.day, session: m.session });
    return { progress: progress, writeScore: writeScore, stability: stability, ideasUsed: ideasUsed, stance: res.stance || null, bodyCost: cost.body, mindCost: cost.mind };
  };

  /* ============================================================ ending finalize */
  E.finalizeEnding = function (C, run, endingId, extra) {
    extra = extra || {};
    var scoreObj = E.computeScore(C, run, endingId);
    var def = E.endingForProfile(C, endingId, run.profileId);
    var L = E.linesFor(C, run.profileId);
    var score = scoreObj.score;
    var end = {
      id: endingId, endingId: endingId, score: score, breakdown: scoreObj.breakdown, P: scoreObj.P,
      raw: scoreObj.raw, adjusted: scoreObj.adjusted, details: scoreObj.details,
      profileId: run.profileId, familyId: run.familyId, regionId: run.regionId,
      seed: run.seed, runId: run.runId, durationMs: Math.max(30000, Math.min(1200000, Math.round(run.elapsedMs || 0))),
      examName: run.examName, examNo: run.examNo,
      lines: L, ending: def,
      passed: !!extra.passed, rank: extra.rank || null, passCount: extra.passCount || E.passCountFor(C, run.profileId),
      huishi: extra.huishi || null, dianshi: extra.dianshi || null,
      completedSlots: extra.completedSlots || 0,
      finishedAt: Date.now()
    };
    return end;
  };

  /* ============================================================ storage */
  var KEYS = { settings: 'keju.settings.v1', save: 'keju.save.v1', localBoard: 'keju.localBoard.v1', gallery: 'keju.gallery.v1', lastRun: 'keju.lastRun.v1' };
  E.KEYS = KEYS;
  function lsGet(key, fallback) {
    try { var raw = window.localStorage.getItem(key); if (!raw) return fallback; var v = JSON.parse(raw); return v == null ? fallback : v; } catch (e) { return fallback; }
  }
  function lsSet(key, val) { try { window.localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; } }
  function lsDel(key) { try { window.localStorage.removeItem(key); } catch (e) { /* ignore */ } }
  E.settingsDefaults = function () {
    var prefersReduce = false;
    try { prefersReduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* ignore */ }
    return { lang: null, sfx: true, music: true, reduceMotion: prefersReduce, timingGames: !prefersReduce, skipRead: false, verboseTips: true, nickname: '', autoSubmit: false };
  };
  E.getSettings = function () { return Object.assign(E.settingsDefaults(), lsGet(KEYS.settings, {})); };
  E.saveSettings = function (s) { lsSet(KEYS.settings, s); return s; };
  E.saveRun = function (run) { if (!run) return; try { lsSet(KEYS.save, { version: '1.1.0', savedAt: Date.now(), run: run }); } catch (e) { /* ignore */ } };
  E.loadRun = function () { var s = lsGet(KEYS.save, null); return s && s.run ? s.run : null; };
  E.clearRun = function () { lsDel(KEYS.save); };
  E.getGallery = function () { return lsGet(KEYS.gallery, { endings: {}, people: {} }); };
  E.saveGallery = function (g) { lsSet(KEYS.gallery, g); };
  E.unlockEnding = function (end) {
    var g = E.getGallery();
    g.endings = g.endings || {}; g.people = g.people || {};
    var cur = g.endings[end.id] || { count: 0, bestScore: 0 };
    cur.unlockedAt = cur.unlockedAt || new Date().toISOString();
    cur.count = (cur.count || 0) + 1;
    cur.bestScore = Math.max(cur.bestScore || 0, end.score);
    cur.firstRunId = cur.firstRunId || end.runId;
    g.endings[end.id] = cur;
    var def = end.ending || {};
    (def.people || []).forEach(function (pid) { if (!g.people[pid]) g.people[pid] = new Date().toISOString(); });
    E.saveGallery(g);
    return { gallery: g, isNew: cur.count === 1 };
  };
  E.getLocalBoard = function () { var b = lsGet(KEYS.localBoard, []); return Array.isArray(b) ? b : []; };
  E.saveLocalBoard = function (b) { lsSet(KEYS.localBoard, b.slice(0, 100)); };
  E.addLocalEntry = function (entry) {
    var b = E.getLocalBoard();
    if (b.some(function (e) { return e.runId === entry.runId; })) return b;
    b.push(entry);
    b.sort(function (a, c) { return c.score - a.score || (a.createdAt || '').localeCompare(c.createdAt || ''); });
    E.saveLocalBoard(b);
    return b;
  };
  E.makeEntry = function (end, name, lang) {
    return {
      id: 'local_' + (end.runId || '').slice(-10), runId: end.runId, name: name || (lang === 'en' ? 'Anonymous Candidate' : '匿名考生'),
      score: end.score, ending: end.id, profile: end.profileId, family: end.familyId, lang: lang || 'zh',
      createdAt: new Date().toISOString(), breakdown: end.breakdown, seed: end.seed, durationMs: end.durationMs, local: true
    };
  };
  E.lastRunKey = 'keju.lastRun.v1';
  E.saveLastRun = function (end) { try { lsSet(KEYS.lastRun, { savedAt: Date.now(), end: end }); } catch (e) { /* ignore */ } };
  E.getLastRun = function () { var l = lsGet(KEYS.lastRun, null); return l && l.end ? l.end : null; };

  /* ============================================================ leaderboard helpers */
  E.percentile = function (rank, total) {
    if (!rank || !total || total < 2) return null;
    return clamp(Math.round(((total - rank) / Math.max(1, total - 1)) * 100), 0, 100);
  };
  E.localRank = function (runId, profileId) {
    var b = E.getLocalBoard();
    var sorted = b.slice().sort(function (a, c) { return c.score - a.score || String(a.createdAt).localeCompare(String(c.createdAt)); });
    var overall = -1, same = -1, sameTotal = 0;
    sorted.forEach(function (e, i) { if (!profileId || e.profile === profileId) { sameTotal++; if (e.runId === runId && same < 0) same = sameTotal; } if (e.runId === runId && overall < 0) overall = i + 1; });
    return { rank: overall > 0 ? overall : null, total: sorted.length, profileRank: same > 0 ? same : null, profileTotal: sameTotal };
  };

  /* ============================================================ share text */
  E.shareText = function (C, end, lang) {
    var L = lang === 'en' ? 'en' : 'zh';
    var def = end.ending || E.endingDef(C, end.id);
    var p = E.profile(C, end.profileId);
    var f = E.family(C, end.familyId);
    var t = function (o) { return o ? (o[L] || o.zh || o.en || '') : ''; };
    if (L === 'en') {
      return [
        'KEJU SIMULATOR — my nine days',
        'Ending: ' + t(def.name) + ' — ' + t(def.tagline),
        'Score: ' + end.score + '/1000  (paper ' + end.breakdown.paper + ' · quality ' + end.breakdown.quality + ' · presence ' + end.breakdown.presence + ' · resilience ' + end.breakdown.resilience + ' · ending ' + end.breakdown.endingBonus + ')',
        'Region: ' + t(p && p.name) + ' · Household: ' + t(f && f.name) + ' · Seed: ' + end.seed,
        t(def.share && def.share.fact),
        '0.94% is historical context (Zhejiang under Daoguang, assumed 10,000 candidates), not personal odds. Play: /play/'
      ].join('\n');
    }
    return [
      '《科举模拟》——我的九天',
      '结局：' + t(def.name) + ' · ' + t(def.tagline),
      '科举分：' + end.score + '/1000（卷面 ' + end.breakdown.paper + ' · 卷质 ' + end.breakdown.quality + ' · 临场 ' + end.breakdown.presence + ' · 身心策略 ' + end.breakdown.resilience + ' · 结局 ' + end.breakdown.endingBonus + '）',
      '考区：' + t(p && p.name) + ' · 家世：' + t(f && f.name) + ' · 签号：' + end.seed,
      t(def.share && def.share.fact),
      '0.94% 为历史参照（道光浙江，按约一万人估算），非个人概率。来抽一次身份：/play/'
    ].join('\n');
  };

  window.KJEngine = E;
})();
