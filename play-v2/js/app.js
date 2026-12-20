/* ============================================================================
 * 《科举模拟 / KEJU SIMULATOR》— application controller + fallback interactions
 * Owner: game-engineer. Classic script. Depends on state.js, ui.js, audio.js,
 * optional data/content.js and js/minigames.js.
 * ========================================================================== */
(function () {
  'use strict';
  var E = window.KJEngine, UI = window.KJUI;
  if (!E || !UI) { console.error('[KEJU] engine/ui missing'); return; }

  var C = null, lang = 'zh', settings = null;
  var root, modalRoot, toastEl;

  var state = {
    view: 'title', modal: null, setup: null, run: null, end: null,
    eventOutcome: null, actionOutcome: null, emgOutcome: null, handinOutcome: null,
    huishi: null, dianshi: null, submit: null, reviewOpen: false,
    board: { tab: 'overall', data: null, mode: null, loading: false, error: null, selfRunId: null, selfEntryId: null },
    share: null, galleryTab: 'endings', sharePct: null,
    toast: null, pendingEndingAfterOutcome: false, fastForward: false, modalReturnFocus: null, writePending: false
  };
  var gameHandle = null, gameKey = null, timers = [], clockTimer = null, toastTimer = null;
  var SAVE_TIMER = null;

  /* ------------------------------------------------------------ helpers */
  function $(sel, el) { return (el || document).querySelector(sel); }
  function $all(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }
  function esc(s) { return UI.esc(s); }
  function L(o) { return UI.L(o, lang); }
  function t(key, vars) { return UI.t(C, lang, key, vars); }
  function nowISO() { return new Date().toISOString(); }
  function fmtDate(iso) { if (!iso) return ''; return String(iso).slice(0, 10); }
  function addTimer(fn, ms) { var id = setTimeout(fn, ms); timers.push(id); return id; }
  function clearTimers() { timers.forEach(function (id) { clearTimeout(id); }); timers = []; }
  function toast(msg, kind) { state.toast = { msg: msg, kind: kind || 'info' }; if (toastEl) { toastEl.textContent = msg; toastEl.className = 'kj-toast is-shown ' + (kind || 'info'); clearTimeout(toastTimer); toastTimer = setTimeout(function () { if (toastEl) toastEl.className = 'kj-toast'; state.toast = null; }, 2600); } }
  function setLang(next) {
    lang = next === 'en' ? 'en' : 'zh';
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
    if (window.KJA && KJA.setLang) KJA.setLang(lang);
    settings.lang = lang; E.saveSettings(settings);
    render();
  }
  function applyPrefs() {
    document.documentElement.classList.toggle('kj-reduce', !!settings.reduceMotion);
    document.documentElement.classList.toggle('kj-timing-off', settings.timingGames === false);
    document.documentElement.classList.toggle('kj-large', false);
    if (window.KJA && KJA.apply) KJA.apply(settings);
  }
  function clockElapsed(run) { return Math.max(0, (run.elapsedMs || 0) + (run._activeStart ? Math.max(0, Date.now() - run._activeStart) : 0)); }
  function clockPause(run) { if (!run) return; if (run._activeStart != null) { run.elapsedMs = clockElapsed(run); run._activeStart = null; } }
  function clockResume(run) { if (!run || run._activeStart != null) return; if (state.modal || document.hidden) return; run._activeStart = Date.now(); run.startedAt = Date.now(); }
  function saveRun() { if (state.run && state.run.stage !== 'ending') { var wasActive = state.run._activeStart != null; clockPause(state.run); E.saveRun(state.run); if (wasActive) clockResume(state.run); } }
  function beatKeyOf(run) { return (run.slot || '') + ':' + (run.beatIndex || 0); }
  function markBeatApplied(run) { run.appliedBeats = run.appliedBeats || {}; run.appliedBeats[beatKeyOf(run)] = 1; }
  function isBeatApplied(run) { return !!(run && run.appliedBeats && run.appliedBeats[beatKeyOf(run)]); }
  function profileOf(id) { return E.profile(C, id || (state.run && state.run.profileId) || 'qing-daoguang-zhejiang'); }
  function familyOf(id) { return E.family(C, id || (state.run && state.run.familyId) || 'commoner'); }
  function endingDef(id) { return E.endingDef(C, id); }
  function personById(id) { var l = C.people || []; for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  function sourceLabel(key) {
    var s = C.sources && C.sources[key];
    if (s && s.label) return L(s.label);
    return key;
  }
  function sourceLink(key) {
    return '<a class="kj-src" href="../' + lang + '/sources/#src-' + esc(key) + '" target="_blank" rel="noopener">' + esc(sourceLabel(key)) + '</a>';
  }
  function sourceChips(keys, max) {
    if (!keys || !keys.length) return '';
    return '<div class="kj-srcs">' + keys.slice(0, max || 4).map(function (k) { return sourceLink(k); }).join('') + '</div>';
  }
  function profileName(p) { return L(p && p.name); }
  function shortProfile(p) { return L(p && (p.short || p.name)); }
  function gameState(extra) {
    var r = state.run || {};
    var o = {
      seed: r.seed, lang: lang, profileId: r.profileId, familyId: r.familyId, regionId: r.regionId,
      day: E.SLOT_META[r.slot] ? E.SLOT_META[r.slot].day : 1, slot: r.slot, session: E.SLOT_META[r.slot] ? E.SLOT_META[r.slot].session : 1,
      body: r.body, mind: r.mind, paper: r.paper, neat: r.neat, ideas: r.ideas, sick: r.sick, silver: r.silver,
      hints: r.hints, messages: r.messages,
      items: { oilcloth: r.oilPaper || 0, spareCandle: r.spareCandle || 0 },
      oilPaper: r.oilPaper || 0, spareCandle: r.spareCandle || 0,
      candleOut: !!r.candleOut, assist: settings.timingGames === false || !!settings.reduceMotion,
      reducedMotion: !!settings.reduceMotion,
      action: null, ctx: null, name: r.examName, rank: null, passed: false, passCount: E.passCountFor(C, r.profileId)
    };
    if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
    return o;
  }
  function profileRefShort(profileId) {
    var p = profileOf(profileId || (state.run && state.run.profileId) || 'qing-daoguang-zhejiang');
    var zh = (p && p.refLabel && p.refLabel.zh) || '0.94%';
    var en = (p && p.refLabel && p.refLabel.en) || '0.94%';
    return { zh: zh, en: en };
  }
  function primaryBtn(act, label, opts) {
    opts = opts || {};
    return '<button type="button" class="kj-btn ' + (opts.cls || 'kj-btn--primary') + '" data-act="' + act + '"' + (opts.attrs || '') + '>' + label + '</button>';
  }

  /* ============================================================ title */
  function titleSceneHTML() {
    if (UI.asset.ready && UI.asset.cell && UI.asset.cell.night) {
      return '<div class="kj-title-art"><img src="assets/art/cell/cell-night.svg" alt="" onerror="this.style.display=\'none\'"><div class="kj-title-art-fb">' + UI.cellSVG({ time: 'night', weather: 'rain', pose: 'write', paper: 70 }) + '</div></div>';
    }
    return '<div class="kj-title-art"><div class="kj-title-art-fb">' + UI.cellSVG({ time: 'night', weather: 'rain', pose: 'write', paper: 70 }) + '</div></div>';
  }
  function topBarHTML() {
    return '<header class="kj-top">' +
      '<a class="kj-brand" href="#title" data-act="home" aria-label="' + esc(L(C.meta.title)) + '"><span class="kj-brand-seal" aria-hidden="true">' + esc(C.meta.seal || '考') + '</span><span class="kj-brand-name">' + esc(L(C.meta.title)) + '</span><span class="kj-brand-en">KEJU SIMULATOR</span></a>' +
      '<nav class="kj-topnav" aria-label="' + esc(lang === 'en' ? 'Site' : '站点') + '">' +
      '<a href="../' + lang + '/exhibition/">' + esc(t('deepRead')) + '</a>' +
      '<a href="../promo/">' + esc(t('promo')) + '</a>' +
      '<a href="../' + lang + '/sources/">' + esc(t('sources')) + '</a>' +
      '<a href="../' + lang + '/about/">' + esc(t('about')) + '</a>' +
      '</nav>' +
      '<div class="kj-tools">' +
      '<button type="button" class="kj-tool" data-act="rules" aria-label="' + esc(t('rules')) + '" title="' + esc(t('rules')) + '">' + UI.icon('info') + '<span class="kj-tool-t">' + esc(t('rules')) + '</span></button>' +
      '<button type="button" class="kj-tool" data-act="sound" aria-label="' + esc(settings.sfx ? t('soundOn') : t('soundOff')) + '" aria-pressed="' + (settings.sfx ? 'true' : 'false') + '">' + UI.icon(settings.sfx ? 'sound' : 'mute') + '<span class="kj-tool-t">' + esc(settings.sfx ? t('soundOn') : t('soundOff')) + '</span></button>' +
      '<button type="button" class="kj-tool" data-act="settings" aria-label="' + esc(t('settings')) + '">' + UI.icon('gear') + '<span class="kj-tool-t">' + esc(t('settings')) + '</span></button>' +
      '<button type="button" class="kj-tool kj-tool--lang" data-act="lang" aria-label="' + esc(t('langToggleLabel')) + '">' + esc(t('langToggle')) + '</button>' +
      '</div></header>';
  }
  function footerHTML() {
    return '<footer class="kj-foot"><p>' + esc(L(C.meta.disclaimer || L({ zh: '', en: '' }))) + '</p><p class="kj-foot-links"><a href="../' + lang + '/exhibition/">' + esc(t('deepRead')) + '</a> · <a href="../' + lang + '/sources/">' + esc(t('sources')) + '</a> · <a href="../' + lang + '/about/">' + esc(t('about')) + '</a> · <a href="../promo/">' + esc(t('promo')) + '</a> · <a href="../' + lang + '/">' + esc(t('home')) + '</a></p><p class="kj-foot-credit">' + esc(L(C.meta.credit || { zh: 'Curated by Evan', en: 'Curated by Evan' })) + ' · ' + esc(t('aiNote')) + '</p></footer>';
  }
  function titleHTML() {
    var save = E.loadRun();
    var gallery = E.getGallery();
    var galN = Object.keys(gallery.endings || {}).length;
    var p = profileOf('qing-daoguang-zhejiang');
    return '<div class="kj-title">' +
      topBarHTML() +
      '<main id="kj-main" class="kj-title-main">' +
      '<div class="kj-title-grid">' +
      '<div class="kj-poster paper-surface">' +
      '<p class="kj-kicker">' + esc(t('titleKicker')) + '</p>' +
      '<h1 class="kj-poster-title" id="kj-main-title" tabindex="-1"><span class="kj-seal-inline" aria-hidden="true">考</span><span class="kj-poster-zh">' + esc(L(C.meta.title)) + '</span><span class="kj-poster-en">KEJU SIMULATOR</span></h1>' +
      '<p class="kj-poster-tag">' + esc(L(C.meta.tagline)) + '</p>' +
      '<p class="kj-poster-thesis">' + esc(L(C.meta.thesis)) + '</p>' +
      '<p class="kj-poster-sub">' + esc(t('titleSub')) + '</p>' +
      '<div class="kj-poster-cta">' +
      '<button type="button" class="kj-btn kj-btn--primary kj-btn--xl" data-act="begin">' + esc(t('begin')) + ' <span class="kj-arr" aria-hidden="true">→</span></button>' +
      (save ? '<button type="button" class="kj-btn kj-btn--secondary kj-btn--xl" data-act="continue-run">' + esc(t('continueRun')) + ' <small>' + esc(t('continueDetail', { day: (E.SLOT_META[save.slot] || { day: 1 }).day, stage: slotLabel(save.slot) })) + '</small></button>' : '') +
      '</div>' +
      '<div class="kj-poster-meta">' +
      '<button type="button" class="kj-poster-link" data-act="tutorial">' + esc(t('howto')) + '</button>' +
      '<button type="button" class="kj-poster-link" data-act="gallery">' + esc(t('galleryProgress', { n: galN })) + '</button>' +
      '<button type="button" class="kj-poster-link" data-act="leaderboard">' + esc(t('boardPreview')) + '</button>' +
      '</div>' +
      '<p class="kj-poster-ref"><span class="kj-tag">' + esc(t('historicalRef')) + '</span> ' + esc(L(p.refLabel)) + ' · ' + esc(t('notYourOdds')) + ' · ' + esc(L(p.dotsLabel || { zh: '', en: '' })) + '</p>' +
      '<ul class="kj-poster-points"><li>' + esc(t('titleMeta1')) + '</li><li>' + esc(t('titleMeta2')) + '</li><li>' + esc(t('titleMeta3')) + '</li><li>' + esc(t('titleMeta4')) + '</li></ul>' +
      '</div>' +
      titleSceneHTML() +
      '</div>' +
      '<div class="kj-title-strip"><span>' + esc(L({ zh: '抽身份 · 九天六夜 · 桂榜 · 金榜', en: 'Draw a start · nine days · the Cassia List · the Golden List' })) + '</span><span class="kj-title-strip-rule" aria-hidden="true"></span><span>' + esc(t('enterHint')) + '</span></div>' +
      '</main>' +
      footerHTML() +
      '</div>';
  }
  function slotLabel(slot) {
    var m = E.SLOT_META[slot] || { day: 1, phase: 'day', session: 1, isEntry: true };
    var type = m.isEntry ? t('dayEntry') : m.isMain ? t('dayMain') : t('dayExit');
    return t('dayN', { n: m.day }) + ' · ' + type + ' · ' + (m.phase === 'day' ? t('phaseDay') : t('phaseNight'));
  }

  /* ============================================================ setup (prologue) */
  function beginNew(profileId, opts) {
    opts = opts || {};
    var params = new URLSearchParams(location.search);
    var seed = opts.seed || params.get('seed') || E.newSeed();
    var profId = profileId || params.get('profile') || 'qing-daoguang-zhejiang';
    if (!E.PROFILE_LINES[profId]) profId = 'qing-daoguang-zhejiang';
    state.setup = { step: 1, seed: String(seed), profileId: profId, intended: null, regionDraw: null, regionAttempt: 0, originConfirmed: false, familyDraw: null, familyAttempt: 0, familyConfirmed: false, previewFamily: null };
    state.run = null; state.end = null; state.view = 'setup'; state.modal = null;
    state.huishi = null; state.dianshi = null; state.writePending = false; state._forced = false; state._warned = false; state.eventOutcome = null; state.actionOutcome = null; state.emgOutcome = null; state.handinOutcome = null;
    E.clearRun();
    render();
    window.scrollTo(0, 0);
  }
  function setupDrawRegion() {
    var s = state.setup;
    var r = E.drawRegion(C, { seed: s.seed, profileId: s.profileId }, s.regionAttempt, s.intended);
    s.regionDraw = r; s.originConfirmed = false; s.familyDraw = null; s.familyAttempt = 0; s.familyConfirmed = false;
    if (window.KJA) KJA.sfx('paper');
    render();
  }
  function setupRedrawRegion() {
    var s = state.setup;
    if (s.regionAttempt >= 2 || !s.regionDraw) return;
    s.regionAttempt += 1;
    setupDrawRegion();
  }
  function setupDrawFamily() {
    var s = state.setup;
    var r = E.drawFamily(C, { seed: s.seed, familyAttempt: s.familyAttempt });
    s.familyDraw = r; s.familyConfirmed = false;
    if (window.KJA) KJA.sfx('paper');
    render();
  }
  function setupRedrawFamily() {
    var s = state.setup;
    if (s.familyAttempt >= 1 || !s.familyDraw) return;
    s.familyAttempt += 1;
    setupDrawFamily();
  }
  function setupConfirmOrigin() {
    var s = state.setup;
    if (!s.regionDraw) return;
    s.originConfirmed = true;
    if (!s.familyDraw) s.familyDraw = E.drawFamily(C, { seed: s.seed, familyAttempt: 0 });
    render();
    var el = $('#kj-family-sec'); if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function setupConfirmFamily() {
    var s = state.setup;
    if (!s.regionDraw || !s.familyDraw) return;
    var run = E.createRun(C, { seed: s.seed, profileId: s.profileId, familyId: s.familyDraw.id, regionId: s.regionDraw.id });
    state.run = run;
    if (window.KJA) KJA.sfx('confirm');
    s.step = 3; s.originConfirmed = true; s.familyConfirmed = true;
    E.saveRun(run);
    render();
    window.scrollTo(0, 0);
  }
  function setupEnterHall() {
    var run = state.run;
    if (!run) return;
    run.stage = 'act1'; run.act1 = { step: 'duiju' };
    run.elapsedMs = 0; run._activeStart = Date.now(); run.startedAt = Date.now(); state._forced = false; state._warned = false;
    state.view = 'act1';
    saveRun();
    if (window.KJA) { KJA.sfx('confirm'); KJA.amb('day'); KJA.bgm('day'); }
    render();
    window.scrollTo(0, 0);
  }
  function setupHTML() {
    var s = state.setup;
    if (!s) { state.view = 'title'; return titleHTML(); }
    var prof = profileOf(s.profileId);
    var step = s.step;
    var head = topBarHTML() + '<main id="kj-main" class="kj-setup paper-surface">' +
      '<div class="kj-setup-head"><p class="kj-kicker">' + esc(t('act1Kicker').replace(/第一幕.*/, lang === 'en' ? 'Prologue' : '序章 · 抽身')) + '</p>' +
      '<h1 id="kj-main-title" tabindex="-1" class="kj-h1">' + esc(step === 1 ? t('stepRegion') : step === 2 ? t('originTitle') : (state.run ? t('dotsTitle', { n: E.passCountFor(C, state.run.profileId) }) : t('stepDots'))) + '</h1>' +
      '<div class="kj-steps" aria-label="' + esc(t('stepOf', { n: step })) + '">' + [1, 2, 3].map(function (n) { return '<span class="kj-step' + (n === step ? ' is-now' : n < step ? ' is-done' : '') + '">' + n + '</span>'; }).join('') + '<span class="kj-step-label">' + esc(t('stepOf', { n: step })) + '</span></div></div>';
    var body = '';
    if (step === 1) {
      body = '<section class="kj-panel" aria-labelledby="kj-main-title">' +
        '<p class="kj-lead">' + esc(t('chooseEraLead')) + '</p>' +
        '<div class="kj-profiles" role="radiogroup" aria-label="' + esc(t('chooseEra')) + '">' + C.profiles.map(function (p) {
          var sel = p.id === s.profileId;
          var isMain = p.id === 'qing-daoguang-zhejiang';
          return '<button type="button" class="kj-profile' + (sel ? ' is-selected' : '') + '" data-act="pick-profile" data-id="' + esc(p.id) + '" role="radio" aria-checked="' + (sel ? 'true' : 'false') + '">' +
            '<span class="kj-profile-top"><span class="kj-profile-name">' + esc(L(p.name)) + '</span>' + (isMain ? '<span class="kj-badge kj-badge--red">' + esc(t('mainScenario')) + '</span>' : '') + '</span>' +
            '<span class="kj-profile-era">' + esc(L(p.era || p.meta || '')) + '</span>' +
            '<span class="kj-profile-row"><span>' + esc(t('refLabel')) + '</span><b>' + esc(L(p.refLabel)) + '</b></span>' +
            '<span class="kj-profile-row"><span>' + esc(t('passLine')) + '</span><b>' + esc('P ≥ ' + (p.lines && p.lines.juren || E.linesFor(C, p.id).juren)) + '</b></span>' +
            '<span class="kj-profile-row"><span>' + esc(t('dotsPass')) + '</span><b>' + esc((p.dotsPass || E.passCountFor(C, p.id)) + ' / 1,000') + '</b></span>' +
            '<span class="kj-profile-note">' + esc(L(p.refNote || '')) + '</span>' +
            (p.intro ? '<span class="kj-profile-intro">' + esc(L(p.intro)) + '</span>' : '') +
            '<span class="kj-profile-cta">' + esc(sel ? t('selected') : t('selectRegion')) + '</span>' +
            '</button>';
        }).join('') + '</div>' +
        '<p class="kj-fine">' + esc(t('passLineNote')) + '</p>' +
        '<div class="kj-actions-row">' + '<button type="button" class="kj-btn kj-btn--primary kj-btn--xl" data-act="setup-to-origin">' + esc(lang === 'en' ? 'Next: draw your origin' : '下一步 · 抽籍贯与家世') + ' <span class="kj-arr" aria-hidden="true">→</span></button><button type="button" class="kj-btn kj-btn--quiet" data-act="home">' + esc(t('back')) + '</button></div>' +
        '</section>';
    } else if (step === 2) {
      body = originHTML();
    } else {
      body = dotsHTML();
    }
    return '<div class="kj-setupwrap">' + head + body + '</main>' + footerHTML() + '</div>';
  }
  function originHTML() {
    var s = state.setup, prof = profileOf(s.profileId);
    var provinces = E.profileProvinces(C, prof.id);
    var ming = prof.id === 'ming-wanli';
    var focal = prof.focal || [];
    var mapHTML = '';
    var artMap = UI.asset.ready && UI.asset.map && UI.asset.map[prof.id] && window.KJ_MAP_DATA ? UI.mapArtHTML(C, prof.id, ming ? s.intended : null) : null;
    if (artMap) mapHTML = artMap;
    else mapHTML = UI.mapFallbackSVG(C, prof.id, ming ? s.intended : null);
    var chips = provinces.map(function (p) {
      var sel = ming ? s.intended === p.id : s.intended === p.id;
      return '<button type="button" class="kj-chipbtn' + (sel ? ' is-selected' : '') + '" data-act="pick-intended" data-id="' + esc(p.id) + '" aria-pressed="' + (sel ? 'true' : 'false') + '">' + esc(L(p.name)) + (p.roll ? ' <small>' + esc(L(p.roll)) + '</small>' : '') + (p.fee ? ' <small>· ' + p.fee + (lang === 'en' ? ' taels' : ' 两') + '</small>' : '') + '</button>';
    }).join('');
    var fd = s.familyDraw;
    var famSection = '';
    if (s.originConfirmed) {
      var familyHTML = C.families.map(function (f) {
        var drawn = fd && fd.id === f.id;
        return '<div class="kj-family' + (drawn ? ' is-drawn' : '') + '">' +
          '<div class="kj-family-top"><h3>' + esc(L(f.name)) + '</h3>' + (drawn ? '<span class="kj-badge kj-badge--red">' + esc(t('familyDrawn')) + '</span>' : '') + '</div>' +
          '<p class="kj-family-desc">' + esc(L(f.desc)) + '</p>' +
          '<p class="kj-family-facets">' + esc(L(f.facets)) + '</p>' +
          (f.perk ? '<p class="kj-family-perk">' + esc(L(f.perk)) + '</p>' : '') +
          (drawn ? '<p class="kj-family-note">' + esc(L(f.note || '')) + '</p><p class="kj-family-retreat">' + esc(L(f.retreat || '')) + '</p>' : '') +
          '</div>';
      }).join('');
      famSection = '<section class="kj-panel kj-family-sec" id="kj-family-sec" aria-labelledby="kj-fam-title">' +
        '<div class="kj-sec-head"><h2 id="kj-fam-title" class="kj-h2">' + esc(t('familyTitle')) + '</h2><span class="kj-tag">' + esc(t('gameConvention')) + '</span></div>' +
        '<div class="kj-families">' + familyHTML + '</div>' +
        '<div class="kj-origin-actions">' +
        (!fd ? '<button type="button" class="kj-btn kj-btn--primary" data-act="draw-family">' + esc(t('familyDraw')) + '</button>' : '') +
        (fd ? '<button type="button" class="kj-btn kj-btn--secondary" data-act="redraw-family"' + (s.familyAttempt >= 1 ? ' disabled' : '') + '>' + esc(t('familyRedraw')) + (s.familyAttempt >= 1 ? ' · ' + esc(lang === 'en' ? 'used' : '已用') : '') + '</button>' : '') +
        (fd ? '<button type="button" class="kj-btn kj-btn--primary kj-btn--xl" data-act="confirm-family">' + esc(t('startConfirm')) + ' <span class="kj-arr" aria-hidden="true">→</span></button>' : '') +
        '</div>' +
        '<p class="kj-fine">' + esc(t('familyFrame')) + ' ' + esc(t('familyNote')) + '</p>' +
        '</section>';
    }
    var draw = s.regionDraw;
    var intentBlock = '<div class="kj-intend"><p class="kj-label">' + esc(t('intended')) + '</p><div class="kj-chips">' +
      '<button type="button" class="kj-chipbtn' + (!s.intended ? ' is-selected' : '') + '" data-act="pick-intended" data-id="" aria-pressed="' + (!s.intended ? 'true' : 'false') + '">' + esc(t('intendedNone')) + '</button>' + chips + '</div></div>';
    var resultBlock = '';
    if (draw) {
      resultBlock = '<div class="kj-lot" role="status" aria-live="polite">' +
        '<div class="kj-lot-head"><span class="kj-lot-k">' + esc(t('lotOf')) + '</span><span class="kj-tag">' + esc(t('lotDrawn')) + '</span></div>' +
        '<p class="kj-lot-name">' + esc(L(draw.name)) + (draw.roll ? ' <span class="kj-lot-roll">' + esc(L(draw.roll)) + '</span>' : '') + '</p>' +
        '<div class="kj-lot-rows">' +
        '<span><b>' + esc(t('fee')) + '</b> ' + esc(draw.fee || 2) + ' ' + esc(t('feeUnit')) + '</span>' +
        (draw.style ? '<span><b>' + esc(t('style')) + '</b> ' + esc(L(draw.style)) + '</span>' : '') +
        '</div>' +
        (draw.lore ? '<p class="kj-lot-lore">' + esc(L(draw.lore)) + '</p>' : '') +
        '<div class="kj-origin-actions">' +
        (!s.originConfirmed ? '<button type="button" class="kj-btn kj-btn--primary" data-act="confirm-origin">' + esc(t('confirmOrigin')) + ' <span class="kj-arr" aria-hidden="true">→</span></button>' : '') +
        (!s.originConfirmed ? '<button type="button" class="kj-btn kj-btn--secondary" data-act="redraw-origin"' + (s.regionAttempt >= 2 ? ' disabled' : '') + '>' + esc(t('redrawOrigin')) + ' · ' + esc(t('redrawLeft', { n: Math.max(0, 2 - s.regionAttempt) })) + '</button>' : '') +
        '</div></div>';
    }
    return '<section class="kj-panel kj-origin" aria-labelledby="kj-main-title">' +
      '<p class="kj-lead">' + esc(t('originLead')) + '</p>' +
      '<div class="kj-origin-grid">' +
      '<div class="kj-map-col">' +
      '<div class="kj-map-head"><h2 class="kj-h3">' + esc(t('mapTitle')) + '</h2><span class="kj-tag">' + esc(t('mapSchematic')) + '</span></div>' +
      '<div class="kj-map">' + mapHTML + '</div>' +
      '<p class="kj-map-note">' + esc(L(prof.mapNote || prof.refNote || '')) + '</p>' +
      '<p class="kj-fine">' + esc(L({ zh: '历史政区为示意性重构，非精确测绘；不用于地理考证。', en: 'Historical boundaries are schematic, not a survey; not for geographic reference.' })) + '</p>' +
      '</div>' +
      '<div class="kj-origin-col">' +
      '<p class="kj-kicker">' + esc(t('originTitle')) + '</p>' +
      intentBlock +
      '<div class="kj-origin-actions">' +
      (!s.originConfirmed ? '<button type="button" class="kj-btn kj-btn--primary" data-act="draw-origin">' + esc(t('drawOrigin')) + '</button>' : '') +
      '</div>' +
      resultBlock +
      (!s.originConfirmed ? '<p class="kj-fine">' + esc(L({ zh: '选一个意向府，签有 50% 落在该府；否则按全考区抽。每局可重抽 2 次。抽签由签号（seed）确定，可复现。', en: 'Name a preferred prefecture and the lot has a 50% chance to land there; otherwise it is drawn across the region. You may redraw twice. Draws are seed-determined and reproducible.' })) + '</p>' : '') +
      '</div></div>' +
      famSection +
      '<div class="kj-actions-row"><button type="button" class="kj-btn kj-btn--quiet" data-act="setup-back">' + esc(lang === 'en' ? 'Back: region' : '上一步 · 选考区') + '</button></div>' +
      '</section>';
  }
  function dotsHTML() {
    var run = state.run || {};
    var prof = profileOf(run.profileId);
    var fam = familyOf(run.familyId);
    var region = null; (E.profileProvinces(C, run.profileId) || []).forEach(function (p) { if (p.id === run.regionId) region = p; });
    var n = E.passCountFor(C, run.profileId);
    var steps = C.tutorial || [];
    if (!Array.isArray(steps)) steps = steps.steps || [];
    return '<section class="kj-panel kj-dots-panel" aria-labelledby="kj-main-title">' +
      '<p class="kj-lead kj-lead--first">' + esc(t('dotsLead')) + '</p>' +
      '<div class="kj-dots-wrap"><canvas id="kj-dots" class="kj-dots-canvas" role="img" aria-label="' + esc(t('dotsTitle', { n: n }) + '：' + t('dotsLead')) + '"></canvas></div>' +
      '<p class="kj-dots-note"><span class="kj-tag kj-tag--red">' + esc(t('historicalRef')) + '</span> ' + esc(t('dotsPassNote', { n: n })) + '</p>' +
      '<div class="kj-origin-summary">' +
      '<div><span class="kj-os-k">' + esc(lang === 'en' ? 'Region' : '考区') + '</span><b>' + esc(profileName(prof)) + '</b></div>' +
      '<div><span class="kj-os-k">' + esc(lang === 'en' ? 'Native place' : '籍贯') + '</span><b>' + esc(L(region && region.name)) + ' · ' + esc(run.examName || '') + '</b><small>' + esc(run.examNo || '') + '</small></div>' +
      '<div><span class="kj-os-k">' + esc(lang === 'en' ? 'Household' : '家世') + '</span><b>' + esc(L(fam.name)) + '</b><small>' + esc(L(fam.facets)) + '</small></div>' +
      '<div><span class="kj-os-k">' + esc(lang === 'en' ? 'Starting' : '起始') + '</span><b>' + esc((lang === 'en' ? 'Body ' : '体力 ') + run.body + ' · ' + (lang === 'en' ? 'Mind ' : '心神 ') + run.mind + ' · ' + (lang === 'en' ? 'Silver ' : '银两 ') + run.silver + ' · ' + (lang === 'en' ? 'Hints ' : '提示 ') + (run.hints || 0) + (run.oilPaper ? ' · ' + (lang === 'en' ? 'Oil paper ' : '油纸 ') + run.oilPaper : '') + (run.spareCandle ? ' · ' + (lang === 'en' ? 'Spare candle ' : '备烛 ') + run.spareCandle : '')) + '</b><small>' + esc(lang === 'en' ? 'Travel fee deducted; household changes resources only, never the pass line.' : '已扣路费；家世只改资源，不改中举线。') + '</small></div>' +
      '</div>' +
      '<div class="kj-actions-row kj-dots-cta">' +
      '<button type="button" class="kj-btn kj-btn--primary kj-btn--xl" data-act="enter-hall">' + esc(t('enterHall')) + ' <span class="kj-arr" aria-hidden="true">→</span></button>' +
      '<button type="button" class="kj-btn kj-btn--secondary" data-act="setup-back">' + esc(lang === 'en' ? 'Back: redraw origin' : '上一步 · 重抽出身') + '</button>' +
      '<span class="kj-cta-note">' + esc(lang === 'en' ? 'Nine days begin at the entry test; rules below can be expanded.' : '九天后放榜；规则可在下方展开。') + '</span>' +
      '</div>' +
      '<details class="kj-rules-mini"><summary>' + esc(t('rulesTitle')) + ' · ' + esc(lang === 'en' ? 'tap to expand' : '点击展开') + '</summary>' + rulesListHTML() + '</details>' +
      '<div class="kj-tut-strip"><div class="kj-tut-strip-head"><h3>' + esc(t('tutorialTitle')) + '</h3><button type="button" class="kj-btn kj-btn--quiet kj-btn--sm" data-act="tutorial">' + esc(t('howto')) + '</button></div>' +
      '<ol class="kj-tut-steps">' + steps.map(function (st) { return '<li><b>' + esc(L(st.kicker || '')) + '</b> ' + esc(L(st.title || '')) + '<span>' + esc(L(st.body || '')) + '</span></li>'; }).join('') + '</ol></div>' +
      '</section>';
  }
  function rulesListHTML() {
    var r = C.rules || {};
    var items = r.items || [];
    return '<ul class="kj-rules-list">' + items.map(function (it) { return '<li><b>' + esc(L(it.k || it.name || '')) + '</b><span>' + esc(L(it.v || it.text || '')) + '</span></li>'; }).join('') + '</ul>' + (r.caveat ? '<p class="kj-fine">' + esc(L(r.caveat)) + '</p>' : '');
  }

  /* ============================================================ act 1 (duiju -> kekao poti -> kekao taboo) */
  function renderAct1() {
    var run = state.run;
    var step = run.act1 && run.act1.step || 'duiju';
    if (step === 'done') return act1PassHTML();
    var label = step === 'duiju' ? t('gate1') : step === 'kekao-poti' ? t('gate2') : t('gate0');
    return '<div class="kj-act1 paper-surface">' + topBarHTML() + '<main id="kj-main" class="kj-act1-main">' +
      '<div class="kj-act1-head"><p class="kj-kicker">' + esc(t('act1Kicker')) + '</p><h1 id="kj-main-title" tabindex="-1" class="kj-h2">' + esc(label) + '</h1>' +
      '<p class="kj-lead">' + esc(run.profileId === 'ming-wanli' ? t('act1LeadMing') : t('act1Lead')) + '</p></div>' +
      '<div id="kj-game-host" class="kj-game-host" data-game="' + esc(step) + '"></div>' +
      '</main>' + footerHTML() + '</div>';
  }
  function mountAct1() {
    var run = state.run;
    var step = run.act1 && run.act1.step || 'duiju';
    var host = $('#kj-game-host'); if (!host) return;
    if (step === 'duiju') {
      var rounds = E.duijuRound(C);
      var data = { rounds: rounds, passLine: 2 };
      runGame('duiju', data, function (res) {
        var dq = res.duijuScore;
        if (dq == null) {
          if (res.roundScores && res.roundScores.length) {
            var passedR = res.roundScores.filter(function (s) { return s >= 70; });
            var allScores = res.roundScores.map(function (s) { return s; });
            dq = (res.passed || res.success) ? Math.round(allScores.reduce(function (a, b) { return a + b; }, 0) / Math.max(1, allScores.filter(function (s) { return s >= 70; }).length)) : 0;
            if (!(res.passed || res.success)) dq = 0;
          } else { dq = (res.passed || res.success) ? Math.round(60 + 40 * (res.score || 0)) : 0; if ((res.passed || res.success) && res.score >= 1) dq = 100; }
        }
        run.act1.duijuScore = E.clamp(Math.round(dq), 0, 100);
        var passed = res.passed != null ? res.passed : res.success;
        run.act1.duijuPassed = !!passed;
        if (!passed) { finishRun('tongshi-fail', { completedSlots: 0 }); return; }
        run.act1.step = 'kekao-poti';
        saveRun(); render(); window.scrollTo(0, 0);
      }, { ctx: 'duiju', stateExtra: {} });
    } else if (step === 'kekao-poti') {
      var poti = E.kekaoPoti(C);
      runGame('poti', poti, function (res) {
        run.act1.kekaoPotiScore = E.gradeToGateScore(res.grade || (res.success ? 'good' : 'poor'));
        run.act1.kekaoPotiGrade = res.grade || null;
        if (res.grade === 'poor' || res.success === false) { finishRun('kekao-fail', { completedSlots: 0 }); return; }
        run.act1.step = 'kekao-taboo';
        saveRun(); render(); window.scrollTo(0, 0);
      }, { ctx: 'kekao', stateExtra: { hints: 0, messages: 0 } });
    } else {
      var taboo = E.tabooKekao(C);
      runGame('taboo', taboo, function (res) {
        run.act1.kekaoTabooScore = res.score100 != null ? res.score100 : Math.round((res.score || 0) * 100);
        run.act1.step = 'done';
        saveRun();
        state.view = 'act1-pass'; render(); window.scrollTo(0, 0);
      }, { ctx: 'kekao', stateExtra: { messages: 0 } });
    }
  }
  function act1PassHTML() {
    var run = state.run;
    var prof = profileOf(run.profileId);
    var gs = E.gateScore(run);
    return '<div class="kj-act1 paper-surface">' + topBarHTML() + '<main id="kj-main" class="kj-act1-main kj-pass">' +
      '<div class="kj-pass-card paper-card">' + UI.sealHTML('过', 84) +
      '<p class="kj-kicker">' + esc(t('act1Kicker')) + ' · ' + esc(lang === 'en' ? 'Gates passed' : '两关已过') + '</p>' +
      '<h1 id="kj-main-title" tabindex="-1" class="kj-h2">' + esc(t('act1Pass')) + '</h1>' +
      '<p class="kj-lead">' + esc(L(prof.intro || '')) + '</p>' +
      '<div class="kj-mini-stats"><span>' + esc(lang === 'en' ? 'Couplets' : '对句') + ' <b>' + esc(run.act1.duijuScore) + '</b></span><span>' + esc(lang === 'en' ? 'Opening' : '破题') + ' <b>' + esc(run.act1.kekaoPotiScore) + '</b></span><span>' + esc(lang === 'en' ? 'Checking' : '避讳') + ' <b>' + esc(run.act1.kekaoTabooScore) + '</b></span><span>' + esc(lang === 'en' ? 'Gate score' : '入门分') + ' <b>' + esc(Math.round(gs * 10) / 10) + '</b></span></div>' +
      '<p class="kj-fine">' + esc(L({ zh: '入门两关计入“临场 200”的 25%；它们不是知识问答，也不是历史概率。', en: 'The two gates make up 25% of the Presence 200; they are neither a quiz nor a historical probability.' })) + '</p>' +
      '<div class="kj-actions-row kj-actions-row--end"><button type="button" class="kj-btn kj-btn--primary kj-btn--xl" data-act="enter-provincial">' + esc(t('enterProvincial')) + ' <span class="kj-arr" aria-hidden="true">→</span></button></div>' +
      '</div></main>' + footerHTML() + '</div>';
  }

  /* ============================================================ xiangshi engine */
  function startXiangshi() {
    var run = state.run;
    run.stage = 'slot'; run.slot = 'D1D'; run.beatIndex = 0; run.slotsDone = 0;
    state.view = 'xiangshi'; state.eventOutcome = null; state.actionOutcome = null; state.emgOutcome = null; state.handinOutcome = null; state.writePending = false; state.huishi = null; state.dianshi = null;
    state._forced = false; state._warned = false;
    clockPause(run); if ((run.elapsedMs || 0) > E.HARD_CAP_MS - 60000) run.elapsedMs = 0; run._activeStart = Date.now(); run.startedAt = Date.now();
    if (window.KJA) { KJA.amb('day'); KJA.bgm('day'); }
    saveRun(); render(); window.scrollTo(0, 0);
  }
  function currentBeats() { return E.beatsForSlot(C, state.run, state.run.slot); }
  function currentBeat() { var bs = currentBeats(); return bs[state.run.beatIndex] || null; }
  function beatComplete() {
    var run = state.run;
    if (!run) return;
    var _b = currentBeat();
    if (run.slot === 'D9N' && _b && _b.type === 'list') { state.eventOutcome = null; state.actionOutcome = null; state.emgOutcome = null; state.handinOutcome = null; saveRun(); finishSlotOutcome(); return; }
    run.beatIndex += 1;
    state.eventOutcome = null; state.actionOutcome = null; state.emgOutcome = null; state.handinOutcome = null; state.writePending = false;
    saveRun();
    var bs = currentBeats();
    if (run.beatIndex >= bs.length) { finishSlot(); return; }
    render(); window.scrollTo(0, 0);
  }
  function finishSlot() {
    var run = state.run;
    var slot = run.slot;
    var m = E.SLOT_META[slot];
    if (m.phase === 'night') E.endOfDay(run);
    run.slotsDone = (run.slotsDone || 0) + 1;
    if (slot === 'D9N') { finishSlotOutcome(); return; }
    var next = E.nextSlot(slot);
    if (!next) { finishSlotOutcome(); return; }
    run.slot = next; run.beatIndex = 0;
    var nm = E.SLOT_META[next];
    if (nm.phase === 'day') {
      E.dayStart(run);
      if (next === 'D4D' || next === 'D7D') { E.applyFx(run, { mind: -1 }); run.log.push({ slot: next, kind: 'reentry' }); }
    }
    saveRun();
    // collapse check after day-start sickness drain
    var col = E.checkCollapse(run);
    if (col) { finishRun(col, { completedSlots: run.slotsDone }); return; }
    // joint-cheat caught next morning
    if (run.flags && run.flags.joint && (next === 'D5D' || next === 'D8D')) {
      finishRun('paper-unfinished', { completedSlots: run.slotsDone, caught: true });
      return;
    }
    render(); window.scrollTo(0, 0);
  }
  function finishSlotOutcome() {
    var run = state.run;
    var out = run.outcome || {};
    if (out.passed) {
      run.stage = 'next-gate';
      state.view = 'next-gate'; saveRun(); render(); window.scrollTo(0, 0);
    } else {
      finishRun('xiangshi-fail', { passed: false, rank: null, P: out.P, completedSlots: 18 });
    }
  }
  function xiangshiHeaderHTML() {
    var run = state.run;
    var m = E.SLOT_META[run.slot] || { day: 1, phase: 'day', session: 1 };
    var prof = profileOf(run.profileId);
    var qPrev = E.computeQualityPreview ? E.computeQualityPreview(run) : qualityNow(run);
    var low = run.body <= 30 || run.mind <= 30;
    return '<header class="kj-hud">' +
      '<div class="kj-hud-top">' +
      '<div class="kj-hud-brand"><span class="kj-brand-seal kj-brand-seal--sm" aria-hidden="true">考</span><h1 class="kj-hud-title">' + esc(shortProfile(prof)) + ' · ' + esc(t('dayN', { n: m.day })) + ' · ' + esc(m.isEntry ? t('dayEntry') : m.isMain ? t('dayMain') : t('dayExit')) + ' · ' + esc(m.phase === 'day' ? t('phaseDay') : t('phaseNight')) + '</h1></div>' +
      '<div class="kj-hud-tools"><span class="kj-clock" id="kj-clock" aria-label="' + esc(t('timeLeft', { mm: '20', ss: '00' })) + '"></span>' + '<button type="button" class="kj-tool kj-tool--icon" data-act="rules" aria-label="' + esc(t('rules')) + '">' + UI.icon('info') + '</button><button type="button" class="kj-tool kj-tool--icon" data-act="sound" aria-label="' + esc(settings.sfx ? t('soundOn') : t('soundOff')) + '">' + UI.icon(settings.sfx ? 'sound' : 'mute') + '</button><button type="button" class="kj-tool kj-tool--icon" data-act="settings" aria-label="' + esc(t('settings')) + '">' + UI.icon('gear') + '</button><button type="button" class="kj-tool kj-tool--icon kj-tool--lang" data-act="lang" aria-label="' + esc(t('langToggleLabel')) + '">' + esc(t('langToggle')) + '</button></div>' +
      '</div>' +
      '<div class="kj-hud-stats" role="group" aria-label="' + esc(lang === 'en' ? 'Resources' : '状态') + '">' +
      statBar('body', run.body, low && run.body <= 30) + statBar('mind', run.mind, low && run.mind <= 30) +
      '<div class="kj-stat kj-stat--paper' + (run.paper < E.SESSION_TARGETS[m.session - 1] ? ' is-short' : '') + '"><span class="kj-stat-k">' + UI.icon('paper') + esc(t('statPaper')) + '</span><span class="kj-stat-v">' + run.paper + '<small>/60</small></span><span class="kj-meter"><i style="width:' + run.paper + '%"></i><b class="kj-mark" style="left:60%"></b></span><span class="kj-stat-sub">' + esc(t('sessionTarget', { n: E.SESSION_TARGETS[m.session - 1] })) + '</span></div>' +
      '<div class="kj-stat kj-stat--quality"><span class="kj-stat-k">' + UI.icon('quality') + esc(t('statQuality')) + '</span><span class="kj-stat-v">' + qPrev + '</span><span class="kj-meter"><i style="width:' + qPrev + '%"></i></span></div>' +
      '<div class="kj-stat kj-stat--silver"><span class="kj-stat-k">' + UI.icon('silver') + esc(t('statSilver')) + '</span><span class="kj-stat-v">' + run.silver + '</span></div>' +
      '<div class="kj-stat kj-stat--small"><span class="kj-pill" title="' + esc(t('statIdeas')) + '">' + UI.icon('ideas') + ' ' + run.ideas + '/4</span><span class="kj-pill" title="' + esc(t('statMessages')) + '">' + UI.icon('msg') + ' ' + run.messages + '/2</span>' + (run.hints ? '<span class="kj-pill" title="' + esc(t('statHints')) + '">' + UI.icon('hint') + ' ' + run.hints + '</span>' : '') + (run.oilPaper ? '<span class="kj-pill" title="' + esc(t('statOil')) + '">' + UI.icon('rain') + ' ' + run.oilPaper + '</span>' : '') + (run.spareCandle ? '<span class="kj-pill" title="' + esc(t('statCandle')) + '">' + UI.icon('candle') + ' ' + run.spareCandle + '</span>' : '') + (run.sick ? '<span class="kj-pill kj-pill--bad">' + UI.icon('body') + ' ' + esc(t('statSick')) + ' ' + run.sick + '</span>' : '') + '</div>' +
      '</div>' +
      '<div class="kj-hud-progress" aria-hidden="true">' + E.SLOTS.map(function (sl) {
        var sm = E.SLOT_META[sl]; var cls = 'kj-hp'; if (sl === run.slot) cls += ' is-now'; else if (E.SLOTS.indexOf(sl) < E.SLOTS.indexOf(run.slot)) cls += ' is-done';
        return '<span class="' + cls + '" title="' + esc(slotLabel(sl)) + '">' + (sm.phase === 'D' ? sm.day : '·') + '</span>';
      }).join('') + '</div>' +
      '</header>';
  }
  function qualityNow(run) {
    var s = run.sessions || {};
    var p = s.potiScores || []; var w = s.writes || [];
    var th = (p[0] || 0) + (p[1] || 0) + (p[2] || 0);
    var themeAvg = th / 3;
    var writeAvg = w.length ? w.reduce(function (a, b) { return a + (b.writeScore || 0); }, 0) / w.length : 0;
    var ideaBonus = Math.min(100, 25 * (s.ideasUsedTotal || 0));
    var q = 0.45 * themeAvg + 0.45 * writeAvg + 0.10 * ideaBonus;
    if (!w.length && !th) return 0;
    return Math.round(q);
  }
  function statBar(k, v, warn) {
    return '<div class="kj-stat' + (warn ? ' is-low' : '') + '" data-stat="' + k + '"><span class="kj-stat-k">' + UI.icon(k) + esc(t(k === 'body' ? 'statBody' : 'statMind')) + '</span><span class="kj-stat-v">' + v + '</span><span class="kj-meter"><i style="width:' + v + '%"></i></span></div>';
  }
  /* ---- cinema stage helpers (Pass 1 visual layer only; no game logic) ---- */
  var CINE_LOOK = {
    day: { zi: '日', en: 'DAY' }, night: { zi: '夜', en: 'NIGHT' }, rain: { zi: '雨', en: 'RAIN' },
    write: { zi: '写', en: 'WRITE' }, sick: { zi: '病', en: 'SICK' }, sleep: { zi: '眠', en: 'SLEEP' },
    dusk: { zi: '暮', en: 'DUSK' }, collect: { zi: '收', en: 'HAND-IN' }
  };
  function cineStateOf(run, beat) {
    var st = UI.cellStateFor(run, {});
    if (beat && beat.type === 'action' && (state.writePending || (state.actionOutcome && state.actionOutcome.actionId === 'write'))) {
      st = UI.cellStateFor(run, { pose: 'write', action: 'write' });
    } else if (beat && beat.type === 'handin') {
      st = { state: 'collect', img: 'collect', time: 'day', pose: 'rest', weather: 'none' };
    } else if (beat && beat.type === 'emergency') {
      var v = (beat.ev && (beat.ev.variant || (beat.ev.id === 'rain-leak' ? 'rain' : beat.ev.id === 'patrol-sit' ? 'patrol' : 'candle'))) || 'candle';
      if (v === 'rain' && !(run.sick > 0)) st = { state: 'rain', img: 'rain', time: 'day', pose: 'rest', weather: 'rain' };
    }
    return st;
  }
  /* full-bleed dark stage: cell scene + candle pool / scrim / vignette / grain / rain */
  function cineBackdropHTML(st, extraCls) {
    var img = 'assets/art/cell/cell-' + st.img + '.svg';
    var ready = UI.asset.ready && UI.asset.cell && UI.asset.cell[st.img];
    var fb = ready ? '' : '<div class="kj-cine-bg-fb">' + UI.cellSVG({ time: st.time || 'day', weather: st.weather || 'none', pose: st.pose || 'rest', sick: st.sick || st.state === 'sick', paper: state.run ? state.run.paper : 40 }) + '</div>';
    var rain = st.weather === 'rain' || st.state === 'rain';
    return '<div class="kj-cine-bg' + (extraCls ? ' ' + extraCls : '') + '" aria-hidden="true" data-state="' + esc(st.state) + '" data-weather="' + esc(st.weather || 'none') + '">' +
      (ready ? '<img class="kj-cine-bg-img" src="' + img + '" alt="">' : fb) +
      '<div class="kj-cine-glow"></div>' + (rain ? '<div class="kj-cine-rain"></div>' : '') +
      '<div class="kj-cine-scrim"></div><div class="kj-cine-vignette"></div><div class="kj-cine-grain"></div></div>';
  }
  /* trailer-style left hero: giant 日/夜/雨/写, day typography, session/state chips */
  function sceneColHTML(opts, beat) {
    var run = state.run;
    var m = E.SLOT_META[run.slot] || { day: 1, phase: 'day', session: 1 };
    var st = cineStateOf(run, beat);
    var look = CINE_LOOK[st.state] || CINE_LOOK.day;
    var typeLabel = m.isEntry ? t('dayEntry') : m.isMain ? t('dayMain') : t('dayExit');
    var enType = m.isEntry ? 'Entry day' : m.isMain ? 'Examination day' : 'Hand-in day';
    var enPhase = m.phase === 'day' ? 'Day' : 'Night';
    var dayTitle = t('dayN', { n: m.day }) + ' · ' + typeLabel;
    var mirror = lang === 'en'
      ? (t('dayN', { n: m.day }) + ' · ' + typeLabel + ' · ' + t(m.phase === 'day' ? 'phaseDay' : 'phaseNight'))
      : ('Day ' + m.day + ' · ' + enType + ' · ' + enPhase);
    var stateLabel = lang === 'en' ? (look.en + ' · ' + look.zi) : (look.zi + ' · ' + look.en);
    var kickZh = '第二幕 · 号舍九天', kickEn = 'ACT II · NINE DAYS';
    var kick = lang === 'en'
      ? '<span class="kj-cine-kick-en">' + esc(kickEn) + '</span><span class="kj-cine-kick-zh">' + esc(kickZh) + '</span>'
      : '<span class="kj-cine-kick-zh">' + esc(kickZh) + '</span><span class="kj-cine-kick-en">' + esc(kickEn) + '</span>';
    return '<div class="kj-scene-col kj-cine-hero">' +
      '<div class="kj-cine-kicker"><i aria-hidden="true"></i>' + kick + '</div>' +
      '<div class="kj-cine-day"><span class="kj-cine-dayzi" aria-hidden="true">' + esc(look.zi) + '</span><span class="kj-cine-dayen" aria-hidden="true">' + esc(look.en) + '</span></div>' +
      '<h2 class="kj-cine-daytitle">' + esc(dayTitle) + '</h2>' +
      '<p class="kj-cine-daysub">' + esc(mirror) + '</p>' +
      '<div class="kj-cine-tags"><span class="kj-chip kj-chip--red">' + esc(t('sessionN', { n: m.session })) + ' · ' + esc(m.phase === 'day' ? t('phaseDay') : t('phaseNight')) + '</span><span class="kj-chip">' + esc(stateLabel) + '</span>' + (run.sick ? '<span class="kj-chip kj-chip--bad">' + esc(t('statSick')) + ' ' + run.sick + '</span>' : '') + '</div>' +
      '<p class="kj-cine-note">' + esc(L({ zh: '号舍约 1.3–1.4 平方米，朝南、三面有墙、无门；九天六夜吃睡写都在这一格。原创示意插画。', en: 'A cell of about 1.3–1.4 m², open to the south, walled on three sides, no door; nine days and six nights of eating, sleeping and writing. Original illustration.' })) + '</p>' +
      '</div>';
  }
  function logHTML(n) {
    var run = state.run; var log = run.log || [];
    var items = log.slice(-(n || 4)).reverse();
    if (!items.length) return '';
    return '<div class="kj-log" aria-live="polite">' + items.map(function (l) { return '<p class="kj-log-line">' + esc(logLine(l)) + '</p>'; }).join('') + '</div>';
  }
  function logLine(l) {
    if (!l) return '';
    if (l.text === 'sickDayStart') return L({ zh: '抱病：日初体力 −3', en: 'Sick: body −3 at daybreak' });
    if (l.kind === 'reentry') return L({ zh: '再入场：搜检、领卷、按号入舍，心神 −1', en: 'Re-entering: search, paper, cell; mind −1' });
    return l.text || '';
  }
  function renderXiangshi() {
    var run = state.run;
    var beats = currentBeats();
    var beat = beats[run.beatIndex];
    if (!beat) { render(); return; }
    var inner = '';
    if (beat.type === 'action') inner = (state.writePending && !state.actionOutcome) ? writeBeatHTML(beat) : actionBeatHTML(beat);
    else if (beat.type === 'choice') inner = choiceBeatHTML(beat);
    else if (beat.type === 'emergency') inner = emergencyBeatHTML(beat);
    else if (beat.type === 'settle') inner = settleBeatHTML(beat);
    else if (beat.type === 'handin') inner = handinBeatHTML(beat);
    else if (beat.type === 'auto') inner = autoBeatHTML(beat);
    else if (beat.type === 'poti') inner = potiBeatHTML(beat);
    else if (beat.type === 'taboo') inner = tabooBeatHTML(beat);
    else if (beat.type === 'list') inner = listBeatHTML(beat);
    else inner = '<section class="kj-panel"><button type="button" class="kj-btn" data-act="beat-continue">' + esc(t('next')) + '</button></section>';
    var st = cineStateOf(run, beat);
    // Pass 1 cinema frame: action/write beats own the dark stage; other beats sit on a
    // paper sheet (like the trailer caption bar) or a dark glass panel with a paper instrument inside.
    var wrap = '';
    if (beat.type === 'choice' || beat.type === 'settle' || beat.type === 'handin' || beat.type === 'auto') wrap = 'sheet';
    else if (beat.type === 'emergency' || beat.type === 'poti' || beat.type === 'taboo' || beat.type === 'list') wrap = 'panel';
    var body = wrap === 'sheet' ? '<div class="kj-cine-sheet paper-surface">' + inner + '</div>'
      : wrap === 'panel' ? '<div class="kj-cine-panel kj-cine-panel--stage">' + inner + '</div>' : inner;
    return '<div class="kj-game paper-surface kj-cinema" data-scene="' + esc(st.state) + '" data-weather="' + esc(st.weather || 'none') + '">' +
      cineBackdropHTML(st) +
      '<div class="kj-cine-frame" aria-hidden="true"></div>' +
      xiangshiHeaderHTML() +
      '<main id="kj-main" class="kj-xiangshi">' +
      '<div class="kj-daybar">' + daybarHTML() + '</div>' +
      (run.candleOut && beat.type === 'action' ? '<p class="kj-warn kj-warn--candle kj-cine-warn" role="status">' + esc(t('candleOutNote')) + '</p>' : '') +
      '<div class="kj-beat' + (wrap ? ' kj-beat--' + wrap : '') + '" id="kj-beat" data-beat="' + esc(beat.type) + '">' + body + '</div>' +
      '</main>' + footerHTML() + '</div>';
  }
  function daybarHTML() {
    var run = state.run;
    var roles = lang === 'en' ? ['In', 'Ex', 'Out'] : ['入', '正', '出'];
    var out = '<div class="kj-daybar-head"><span class="kj-daybar-zh">' + esc(lang === 'en' ? 'Nine days, six nights' : '九天六夜') + '</span><span class="kj-daybar-en">' + esc(lang === 'en' ? '3 sessions × 3 days' : '3 场 × 3 天') + '</span><span class="kj-daybar-title">' + esc(lang === 'en' ? 'DAY COUNTER' : '九日 · DAY COUNTER') + '</span></div><div class="kj-daybar-groups">';
    for (var s = 1; s <= 3; s++) {
      out += '<div class="kj-sess"><span class="kj-sess-k">' + esc(t('sessionN', { n: s })) + ' · ' + esc(t('dayN', { n: 0 }).replace(' 0', ' ' + (s * 3 - 2) + '–' + (s * 3))) + '</span><div class="kj-sess-days">';
      for (var d = (s - 1) * 3 + 1; d <= s * 3; d++) {
        var cur = E.SLOT_META[run.slot].day;
        var cls = 'kj-dcell'; if (d < cur) cls += ' is-done'; else if (d === cur) cls += ' is-now';
        var role = roles[(d - 1) % 3];
        out += '<span class="' + cls + '" aria-current="' + (d === cur ? 'step' : 'false') + '" title="' + esc(t('dayN', { n: d }) + ' · ' + (d % 3 === 1 ? t('dayEntry') : d % 3 === 2 ? t('dayMain') : t('dayExit'))) + '"><i>' + d + '</i><em>' + esc(role) + '</em></span>';
      }
      out += '</div></div>';
    }
    return out + '</div>';
  }
  /* ---- choice event beat ---- */
  function choiceBeatHTML(beat) {
    var run = state.run, ev = beat.ev;
    if (!ev) return '<section class="kj-panel"><button type="button" class="kj-btn" data-act="beat-continue">' + esc(t('next')) + '</button></section>';
    var isEmerg = E.isEmergencyEvent(ev) || ev.kind === 'emergency';
    // apply autoEffects once (mid-autumn) and mark used
    if (run._beatAutoKey !== run.slot + ':' + run.beatIndex) {
      if (ev.autoEffects) { E.applyFx(run, ev.autoEffects); }
      else if (ev.effects && !ev.options) { E.applyFx(run, ev.effects); }
      E.markEventUsed(run, ev, E.SLOT_META[run.slot] ? run.slot : null);
      run._beatAutoKey = run.slot + ':' + run.beatIndex;
      saveRun();
    }
    var oc = state.eventOutcome;
    var basis = UI.basisInfo(ev, lang, C);
    var head = '<div class="kj-event-head"><div><p class="kj-kicker">' + esc(E.SLOT_META[run.slot].phase === 'night' ? t('eventKicker') + ' · ' + t('phaseNight') : t('eventKicker') + ' · ' + t('phaseDay')) + '</p><h2 class="kj-h2" id="kj-main-title" tabindex="-1">' + esc(L(ev.name)) + '</h2></div><div class="kj-event-tags">' + eventTagsHTML(ev) + '</div></div>';
    var scene = '<div class="kj-event-split"><div class="kj-event-scene">' + UI.sceneHTML(run, {}) + '</div><div class="kj-event-body">';
    var trigger = '<p class="kj-event-trigger">' + esc(L(ev.trigger || ev.body || '')) + '</p>';
    if (ev.autoEffects) trigger += '<p class="kj-auto-fx"><span class="kj-tag">' + esc(t('autoApplied')) + '</span> ' + UI.fxChips(ev.autoEffects, lang, C) + '</p>';
    var body = '';
    if (oc) {
      body = '<div class="kj-result" role="status" aria-live="polite"><p class="kj-result-k">' + esc(t('eventResult')) + '</p><p class="kj-result-text">' + esc(L(oc.result)) + '</p>' + (oc.fx ? '<div class="kj-fxrow">' + UI.fxChips(oc.fx, lang, C) + '</div>' : '') + '</div>' +
        '<div class="kj-actions-row"><button type="button" class="kj-btn kj-btn--primary" data-act="event-continue" id="kj-continue">' + esc(t('continueBtn')) + ' <span class="kj-arr" aria-hidden="true">→</span></button></div>';
    } else {
      body = '<div class="kj-options" role="group" aria-label="' + esc(t('chooseOne')) + '">' + (ev.options || []).map(function (op, i) {
        var reqOk = E.requiresOk(run, op.requires);
        var fx = op.effects || {};
        var show = op.show ? L(op.show) : '';
        return '<button type="button" class="kj-option" data-act="event-option" data-idx="' + i + '"' + (!reqOk ? ' disabled aria-disabled="true"' : '') + '>' +
          '<span class="kj-option-key">' + (i + 1) + '</span>' +
          '<span class="kj-option-main"><span class="kj-option-label">' + esc(L(op.label)) + '</span>' +
          '<span class="kj-option-show">' + (show ? esc(show) : UI.fxChips(fx, lang, C)) + (!reqOk ? ' · <b>' + esc(t('notEnoughSilver')) + '</b>' : '') + '</span></span>' +
          '<span class="kj-option-arr" aria-hidden="true">→</span></button>';
      }).join('') + '</div>';
    }
    var basisHTML = basis ? '<div class="kj-basis"><span class="kj-basis-tag">' + esc(basisLabelText(basis)) + '</span>' + (basis.note ? '<span class="kj-basis-note">' + esc(L(basis.note)) + '</span>' : '') + sourceChips(basis.sources) + '</div>' : '';
    return '<section class="kj-event">' + head + scene + trigger + body + basisHTML + '</div></div></section>';
  }
  function eventTagsHTML(ev) {
    var out = '';
    if (ev.briefRef) out += '<span class="kj-tag">' + esc(ev.briefRef) + '</span>';
    var lab = ev.label || (ev.basis && ev.basis.kind) || 'game-convention';
    var map = { documented: 'basisDocumented', estimate: 'basisEstimate', 'game-convention': 'basisGame', game: 'basisGame', mixed: 'basisMixed' };
    out += '<span class="kj-tag ' + (lab === 'documented' ? 'kj-tag--doc' : 'kj-tag--game') + '">' + esc(t(map[lab] || 'basisGame')) + '</span>';
    return out;
  }
  function basisLabelText(basis) {
    var parts = basis.parts || [basis.label];
    var map = { documented: 'basisDocumented', estimate: 'basisEstimate', 'game-convention': 'basisGame', game: 'basisGame', mixed: 'basisMixed' };
    return parts.map(function (p) { return t(map[p] || 'basisGame'); }).join(' + ');
  }
  function onEventOption(idx) {
    var run = state.run, beat = currentBeat();
    if (!beat || beat.type !== 'choice' || state.eventOutcome) return;
    if (isBeatApplied(run)) return;
    var ev = beat.ev; var op = (ev.options || [])[idx];
    if (!op) return;
    if (!E.requiresOk(run, op.requires)) return;
    var fx = Object.assign({}, op.effects || {});
    // flags: flag:* keys
    Object.keys(fx).forEach(function (k) {
      if (k.indexOf('flag:') === 0) { run.flags = run.flags || {}; run.flags[k.slice(5)] = fx[k]; delete fx[k]; }
    });
    E.applyFx(run, fx);
    var result = op.result || { zh: '', en: '' };
    if (op.roll) {
      var rnd = E.rngFor(run.seed, 'roll:' + run.slot + ':' + ev.id + ':' + (op.id || idx));
      if (rnd() < (op.roll.p != null ? op.roll.p : 0.5)) {
        E.applyFx(run, op.roll.effects || {});
        var rfx = Object.assign({}, op.roll.effects || {});
        Object.keys(rfx).forEach(function (k) { if (k.indexOf('flag:') === 0) { run.flags = run.flags || {}; run.flags[k.slice(5)] = rfx[k]; } });
        result = op.roll.result || result;
        fx = Object.assign(fx, op.roll.effects || {});
      }
    }
    run.log.push({ slot: run.slot, kind: 'event', text: L(ev.name) + ' · ' + L(op.label) });
    state.eventOutcome = { evId: ev.id, optId: op.id || idx, result: result, fx: fx, text: L(op.label) };
    markBeatApplied(run);
    if (window.KJA) KJA.sfx(op.roll ? 'drum' : 'event');
    saveRun();
    render();
    var c = $('#kj-continue'); if (c) c.focus();
    // collapse check after continue (handled in onEventContinue)
  }
  function onEventContinue() {
    var run = state.run;
    var col = E.checkCollapse(run);
    state.eventOutcome = null;
    if (col) { finishRun(col, { completedSlots: run.slotsDone || 0 }); return; }
    beatComplete();
  }
  /* ---- settle beat (entry day) ---- */
  function settleBeatHTML(beat) {
    var run = state.run;
    if (run._beatAutoKey !== run.slot + ':' + run.beatIndex) {
      if (beat.reentry) { run.log.push({ slot: run.slot, kind: 'reentry' }); E.markEventUsed(run, { id: 'reentry' }); }
      run._beatAutoKey = run.slot + ':' + run.beatIndex; saveRun();
    }
    var opts = [
      { id: 'settle-body', name: t('settleBody'), sub: t('settleBodySub'), icon: 'body' },
      { id: 'settle-idea', name: t('settleIdea'), sub: t('settleIdeaSub'), icon: 'ideas' },
      { id: 'settle-msg', name: t('settleMsg'), sub: t('settleMsgSub'), icon: 'msg' }
    ];
    return '<section class="kj-settle"><div class="kj-event-head"><div><p class="kj-kicker">' + esc(t('dayEntry')) + ' · ' + esc(t('settleTitle')) + '</p><h2 class="kj-h2" id="kj-main-title" tabindex="-1">' + esc(t('settleTitle')) + '</h2></div></div>' +
      (beat.reentry ? '<p class="kj-warn">' + esc(t('reentryNote')) + '</p>' : '') +
      '<p class="kj-lead">' + esc(t('settleLead')) + '</p>' +
      '<div class="kj-settle-grid">' + opts.map(function (o, i) {
        return '<button type="button" class="kj-settle-card" data-act="settle-opt" data-id="' + o.id + '"><span class="kj-settle-ico">' + UI.icon(o.icon) + '</span><span class="kj-settle-name">' + esc(o.name) + '</span><span class="kj-settle-sub">' + esc(o.sub) + '</span><span class="kj-option-key">' + (i + 1) + '</span></button>';
      }).join('') + '</div>' +
      '<div class="kj-settle-scene">' + UI.sceneHTML(run, {}) + '</div>' +
      '</section>';
  }
  function onSettle(id) {
    var run = state.run;
    var fx = E.applySimpleAction(run, id, 'settle');
    run.log.push({ slot: run.slot, kind: 'settle', text: 'settle:' + id + (fx && fx._caughtSettle ? ' (caught)' : '') });
    if (window.KJA) KJA.sfx(fx && fx._caughtSettle ? 'drum' : 'paper');
    if (id === 'settle-msg') toast(fx && fx._caughtSettle ? t('settleCaught') : t('settleMsgOk'), fx && fx._caughtSettle ? 'warn' : 'info');
    beatComplete();
  }
  /* ---- action beat ---- */
  function actionBeatHTML(beat) {
    var run = state.run;
    var group = beat.group;
    var ids = E.ACTION_GROUPS[group] || E.ACTION_GROUPS.day;
    var oc = state.actionOutcome;
    if (oc) {
      return '<section class="kj-action-beat kj-action-beat--result"><div class="kj-action-grid">' + sceneColHTML(oc.actionId === 'write' ? { pose: 'write', action: 'write' } : {}, beat) + '<div class="kj-action-col kj-cine-panel">' +
        '<div class="kj-cine-panel-kicker"><span>' + esc(lang === 'en' ? 'Action · 行动' : '行动 · ACTION') + '</span><span class="kj-cine-panel-meta">' + esc(slotLabel(run.slot)) + '</span></div>' +
        '<div class="kj-result" role="status" aria-live="polite"><p class="kj-result-k">' + esc(L({ zh: '行动结算', en: 'Action resolved' })) + '</p><h2 class="kj-h2" id="kj-main-title" tabindex="-1">' + esc(oc.title || '') + '</h2>' +
        (oc.write ? writeResultHTML(oc.write) : '') +
        (oc.text ? '<p class="kj-result-text">' + esc(oc.text) + '</p>' : '') +
        (oc.fx ? '<div class="kj-fxrow">' + UI.fxChips(oc.fx, lang, C) + '</div>' : '') +
        '</div>' +
        (run.body <= 0 || run.mind <= 0 ? '<p class="kj-warn kj-warn--bad">' + esc(run.body <= 0 ? t('lowBody') : t('lowMind')) + '</p>' : '') +
        '<div class="kj-actions-row"><button type="button" class="kj-btn kj-btn--primary" data-act="action-continue" id="kj-continue">' + esc(t('continueBtn')) + ' <span class="kj-arr" aria-hidden="true">→</span></button></div>' +
        '</div></div></section>';
    }
    var lead = group === 'day' ? t('actionDayLead') : group === 'nightWing' ? t('actionNightWingLead') : group === 'nightHome' ? t('actionNightHomeLead') : t('actionNightQiLead');
    var cards = ids.map(function (id, i) {
      var meta = E.actionMeta(C, id) || { name: { zh: id, en: id }, desc: { zh: '', en: '' } };
      var prev = E.previewAction(run, id, group);
      var avail = E.actionAvailable(run, id);
      var disabled = !avail.ok;
      var reason = disabled ? (avail.reason === 'silver3' ? t('disabledSilver3') : avail.reason === 'letterMax' ? t('disabledLetterMax') : t('notEnoughSilver')) : '';
      var fxLine = UIFxLine(prev.fx, prev.note);
      return '<button type="button" class="kj-action' + (disabled ? ' is-disabled' : '') + '" data-act="action" data-id="' + id + '"' + (disabled ? ' disabled aria-disabled="true"' : '') + '>' +
        '<span class="kj-action-key">' + (i + 1) + '</span>' +
        '<span class="kj-action-arr" aria-hidden="true">→</span>' +
        '<span class="kj-action-name">' + esc(L(meta.name)) + '</span>' +
        '<span class="kj-action-desc">' + esc(L(meta.desc)) + '</span>' +
        '<span class="kj-action-fx">' + esc(fxLine) + '</span>' +
        (disabled ? '<span class="kj-action-reason">' + esc(reason) + '</span>' : '') +
        (id === 'write' && run.sick ? '<span class="kj-action-reason">' + esc(t('sickNote')) + '</span>' : '') +
        '</button>';
    }).join('');
    return '<section class="kj-action-beat">' +
      (run.body <= 15 || run.mind <= 15 ? '<p class="kj-warn kj-warn--bad kj-cine-warn" role="status">' + esc(t('lowWarn')) + '</p>' : '') +
      '<div class="kj-action-grid">' + sceneColHTML({}, beat) + '<div class="kj-action-col kj-cine-panel">' +
      '<div class="kj-action-head kj-cine-panel-head"><div class="kj-cine-panel-kicker"><span>' + esc(lang === 'en' ? 'Action · 行动' : '行动 · ACTION') + '</span><span class="kj-cine-panel-meta">' + esc(slotLabel(run.slot)) + '</span></div><h2 class="kj-h2" id="kj-main-title" tabindex="-1">' + esc(t('actionTitle')) + '</h2><p class="kj-lead">' + esc(lead) + '</p></div>' +
      '<div class="kj-actions" role="group" aria-label="' + esc(t('actionTitle')) + '">' + cards + '</div>' +
      logHTML(3) +
      '</div></div></section>';
  }
  function UIFxLine(fx, note) {
    var parts = [];
    var map = { body: '体力', mind: '心神', paper: '卷面', silver: '银两', ideas: '构思', messages: '消息' };
    Object.keys(map).forEach(function (k) { if (typeof fx[k] === 'number' && fx[k] !== 0) parts.push((lang === 'en' ? ({ body: 'Body', mind: 'Mind', paper: 'Paper', silver: 'Silver', ideas: 'Idea', messages: 'Msg' })[k] : map[k]) + ' ' + (fx[k] > 0 ? '+' : '−') + Math.abs(fx[k])); });
    if (note === 'minigame') parts.push(lang === 'en' ? 'opens the writing rhythm' : '进入写卷');
    if (note === 'riskSocial') parts.push(t('riskSocial'));
    if (note === 'coldMeal') parts.push(t('coldMeal'));
    if (note === 'clearSick') parts.push(t('clearSick'));
    return parts.join(' · ');
  }
  function onAction(id) {
    var run = state.run, beat = currentBeat();
    if (!beat || beat.type !== 'action') return;
    if (isBeatApplied(run)) return;
    var group = beat.group;
    var avail = E.actionAvailable(run, id);
    if (!avail.ok) return;
    if (id === 'write') {
      if (!E.isWriteAllowedInSlot(run.slot) && group !== 'day') return;
      state.writePending = true;
      if (window.KJA) KJA.sfx('paper');
      render();
      window.scrollTo(0, 0);
      return;
    }
    var fx = E.applySimpleAction(run, id, group);
    // candle-out penalty: if this night's candle went out and you did NOT write, mind -3 (GDD §7.1)
    if (run.candleOut && id !== 'write') {
      var cpen = run._candleMindPenalty != null ? run._candleMindPenalty : -3;
      E.applyFx(run, { mind: cpen });
      fx.mind = (fx.mind || 0) + cpen;
      run.candleOut = false; run._candleMindPenalty = 0;
    }
    var title = L((E.actionMeta(C, id) || {}).name || { zh: id, en: id });
    var text = actionFlavor(id, fx);
    run.log.push({ slot: run.slot, kind: 'action', text: title + (text ? ' · ' + text : '') });
    if (window.KJA) KJA.sfx(id === 'eat' || id === 'doctor' ? 'coin' : id === 'social' ? 'paper' : 'tap');
    state.actionOutcome = { actionId: id, title: title, text: text, fx: Object.assign({}, fx) };
    markBeatApplied(run);
    saveRun(); render();
    var c = $('#kj-continue'); if (c) c.focus();
  }
  function actionFlavor(id, fx) {
    if (id === 'eat' && fx._cold) return t('coldMeal');
    if (id === 'doctor' && fx.sick === 0) return t('clearSick');
    if (id === 'social' && fx._caughtSocial) return t('socialCaught');
    return '';
  }
  function writeResultHTML(w) {
    if (!w) return '';
    return '<div class="kj-write-res"><div class="kj-write-res-grid">' +
      '<span>' + esc(t('writeStability')) + ' <b>' + w.stability + '</b></span>' +
      '<span>' + esc(t('writeProgress')) + ' <b>+' + w.progress + '</b></span>' +
      '<span>' + esc(t('writeQuality')) + ' <b>' + w.writeScore + '</b></span>' +
      (w.ideasUsed ? '<span>' + esc(t('writeIdeaUsed')) + '</span>' : '') +
      (w.sickPenalty ? '<span class="kj-neg">' + esc(t('writeSickPenalty')) + '</span>' : '') +
      (w.candlePenalty ? '<span class="kj-neg">' + esc(t('writeCandlePenalty')) + '</span>' : '') +
      '</div></div>';
  }
  function onActionContinue() {
    var run = state.run;
    var col = E.checkCollapse(run);
    state.actionOutcome = null;
    if (col) { finishRun(col, { completedSlots: run.slotsDone || 0 }); return; }
    beatComplete();
  }
  /* ---- write beat (I3) ---- */
  function mountWriteBeat() {
    var run = state.run;
    var host = $('#kj-write-host');
    if (!host) { state.writePending = false; render(); return; }
    var candleOut = !!run.candleOut;
    var data = { day: E.SLOT_META[run.slot].day, slot: run.slot, night: E.SLOT_META[run.slot].phase === 'night' };
    runGame('write', data, function (res) {
      state.writePending = false;
      if (!run.candleOut) candleOut = false;
      var applied = E.applyWriteResult(run, {
        stability: res.stability != null ? res.stability : 70,
        progress: res.progress != null ? res.progress : (res.paper != null ? res.paper : 10),
        ideasUsed: res.ideasUsed != null ? res.ideasUsed : 0,
        stance: res.stance || null
      }, { slot: run.slot });
      run.candleOut = false; run._candleMindPenalty = 0;
      run.log.push({ slot: run.slot, kind: 'write', text: L({ zh: '写卷', en: 'Write' }) + ' · ' + t('writeStability') + ' ' + applied.stability + ' · ' + t('writeProgress') + ' +' + applied.progress + (applied.ideasUsed ? ' · 腹稿 −1' : '') });
      if (window.KJA) KJA.sfx('ink');
      state.actionOutcome = {
        actionId: 'write', title: t('writeTitle'), text: '', fx: { body: applied.bodyCost, mind: applied.mindCost, paper: applied.progress },
        write: { stability: applied.stability, progress: applied.progress, writeScore: applied.writeScore, ideasUsed: applied.ideasUsed, sickPenalty: run.sick > 0, candlePenalty: candleOut }
      };
      markBeatApplied(run);
      saveRun(); render();
      var c = $('#kj-continue'); if (c) { c.focus(); }
    }, {
      stateExtra: { ideas: Math.min(run.ideas, Math.max(0, 4 - (run.sessions.ideasUsedTotal || 0))), sick: run.sick, candleOut: candleOut },
      onCancel: function () { state.writePending = false; render(); window.scrollTo(0, 0); }
    });
  }
  function writeBeatHTML(beat) {
    var run = state.run;
    var m = E.SLOT_META[run.slot] || { day: 1, phase: 'day' };
    return '<section class="kj-action-beat kj-write-beat"><div class="kj-action-grid">' +
      sceneColHTML({ pose: 'write', action: 'write' }, beat) +
      '<div class="kj-action-col kj-cine-col kj-cine-col--bare">' +
      '<div class="kj-action-head kj-cine-panel-head"><div class="kj-cine-panel-kicker"><span>' + esc(lang === 'en' ? 'Write · 写卷' : '写卷 · WRITE') + '</span><span class="kj-cine-panel-meta">' + esc(slotLabel(run.slot)) + '</span></div><h2 class="kj-h2" id="kj-main-title" tabindex="-1">' + esc(t('writeTitle')) + '</h2></div>' +
      (run.body <= 15 || run.mind <= 15 ? '<p class="kj-warn kj-warn--bad" role="status">' + esc(t('lowWarn')) + '</p>' : '') +
      (run.sick ? '<p class="kj-warn">' + esc(t('sickNote')) + '</p>' : '') +
      (run.candleOut ? '<p class="kj-warn kj-warn--candle">' + esc(t('candleOutNote')) + '</p>' : '') +
      '<div id="kj-write-host" class="kj-game-host kj-write-host" data-game="write"></div>' +
      '</div></div></section>';
  }
  /* ---- emergency beat ---- */
  function emergencyBeatHTML(beat) {
    var run = state.run, ev = beat.ev || {};
    var variant = ev.variant || (ev.id === 'rain-leak' ? 'rain' : ev.id === 'patrol-sit' ? 'patrol' : 'candle');
    var oc = state.emgOutcome;
    var title = variant === 'rain' ? t('emgRainTitle') : variant === 'patrol' ? t('emgPatrolTitle') : t('emgCandleTitle');
    var lead = variant === 'rain' ? t('emgRainLead') : variant === 'patrol' ? t('emgPatrolLead') : t('emgCandleLead');
    if (oc) {
      var pts = oc.points != null ? oc.points : Math.round((oc.score || 0) * 100);
      return '<section class="kj-emg"><div class="kj-event-head"><div><p class="kj-kicker">' + esc(t('eventEmergency')) + ' · ' + esc(L(ev.name || title)) + '</p><h2 class="kj-h2" id="kj-main-title" tabindex="-1">' + esc(title) + '</h2></div></div>' +
        '<div class="kj-emg-result paper-card"><div class="kj-emg-pts"><span>' + esc(t('emgPoints')) + '</span><b>' + pts + '<small>/100</small></b></div>' +
        '<p class="kj-emg-ok">' + esc(oc.summary || '') + '</p>' +
        (oc.notes && oc.notes.length ? '<div class="kj-fxrow">' + oc.notes.map(function (n) { return '<span class="kj-chip ' + (n.neg ? 'neg' : 'pos') + '">' + esc(n.text) + '</span>'; }).join('') + '</div>' : '') +
        '<div class="kj-actions-row"><button type="button" class="kj-btn kj-btn--primary" data-act="emg-continue" id="kj-continue">' + esc(t('emgContinue')) + ' <span class="kj-arr" aria-hidden="true">→</span></button></div></div></section>';
    }
    return '<section class="kj-emg"><div class="kj-event-head"><div><p class="kj-kicker">' + esc(t('eventEmergency')) + ' · ' + esc(L(ev.name || title)) + '</p><h2 class="kj-h2" id="kj-main-title" tabindex="-1">' + esc(title) + '</h2></div></div>' +
      '<p class="kj-lead">' + esc(lead) + '</p>' +
      '<div id="kj-emg-host" class="kj-game-host kj-emg-host" data-variant="' + esc(variant) + '"></div>' +
      '</section>';
  }
  function mountEmergency(variant, ev) {
    var host = $('#kj-emg-host'); if (!host) return;
    var run = state.run;
    var data = Object.assign({}, ev || {}, { variant: variant });
    runGame('emergency', data, function (res) {
      applyEmergency(run, variant, res);
      state.emgOutcome = res;
      var notes = [];
      if (res.penalty) {
        if (res.penalty.neat) notes.push({ text: t('statNeat') + ' −' + Math.abs(res.penalty.neat), neg: true });
        if (variant !== 'candle' && res.penalty.mind) notes.push({ text: t('statMind') + ' −' + Math.abs(res.penalty.mind), neg: true });
      }
      if (res.bonus && res.bonus.mind) notes.push({ text: t('statMind') + ' +' + res.bonus.mind, neg: false });
      if (res.oilclothUsed) notes.push({ text: t('statOil') + ' −1', neg: true });
      if (res.spareUsed) notes.push({ text: t('statCandle') + ' −1', neg: true });
      if (res.saved) notes.push({ text: t('emgCandleSaved'), neg: false });
      if (res.candleOut) notes.push({ text: t('emgCandleOut'), neg: true });
      res.notes = notes;
      var hits = res.detail && res.detail.successes != null ? res.detail.successes : null;
      res.summary = variant === 'rain' ? t('emgHeld', { n: hits != null ? hits : 0 }) : variant === 'patrol' ? (hits != null ? t('emgHeld', { n: hits }) : '') : (hits != null ? t('emgHeld', { n: hits }) : '');
      saveRun(); render();
      var c = $('#kj-continue'); if (c) c.focus();
    }, { stateExtra: { items: { oilcloth: run.oilPaper || 0, spareCandle: run.spareCandle || 0 }, oilPaper: run.oilPaper || 0, spareCandle: run.spareCandle || 0, candleOut: false } });
  }
  function applyEmergency(run, variant, res) {
    var pts = res.points != null ? res.points : Math.round((res.score || 0) * 100);
    pts = E.clamp(Math.round(pts), 0, 100);
    if (variant === 'rain') {
      run.sessions.emergencyScores[0] = pts;
      if (res.oilclothUsed) run.oilPaper = Math.max(0, (run.oilPaper || 0) - 1);
      var neatPen = res.penalty && typeof res.penalty.neat === 'number' ? res.penalty.neat : 0;
      if (neatPen) E.applyFx(run, { neat: neatPen });
      run.log.push({ slot: run.slot, kind: 'emg', text: t('emgRainTitle') + ' · ' + t('emgHeld', { n: (res.detail && res.detail.successes) || 0 }) });
    } else if (variant === 'patrol') {
      run.sessions.emergencyScores[1] = pts;
      if (res.penalty) E.applyFx(run, { mind: res.penalty.mind || 0, neat: res.penalty.neat || 0 });
      if (res.bonus && res.bonus.mind) E.applyFx(run, { mind: res.bonus.mind });
      run.log.push({ slot: run.slot, kind: 'emg', text: t('emgPatrolTitle') + ' · ' + t('emgHeld', { n: (res.detail && res.detail.successes) || 0 }) });
    } else {
      run.sessions.emergencyScores[2] = pts;
      if (res.spareUsed) run.spareCandle = Math.max(0, (run.spareCandle || 0) - 1);
      if (res.candleOut) {
        run.candleOut = true;
        run._candleMindPenalty = (res.penalty && typeof res.penalty.mind === 'number') ? res.penalty.mind : -3;
      } else {
        run.candleOut = false;
        if (res.penalty && res.penalty.mind) E.applyFx(run, { mind: res.penalty.mind });
      }
      run.log.push({ slot: run.slot, kind: 'emg', text: t('emgCandleTitle') + ' · ' + t('emgHeld', { n: (res.detail && res.detail.successes) || 0 }) });
    }
    markBeatApplied(run);
  }
  function onEmgContinue() {
    var run = state.run;
    var col = E.checkCollapse(run);
    state.emgOutcome = null;
    if (col) { finishRun(col, { completedSlots: run.slotsDone || 0 }); return; }
    beatComplete();
  }
  /* ---- poti beat ---- */
  function potiBeatHTML(beat) {
    var run = state.run;
    var poti = beat.poti;
    var title = t('potiTitle') + ' · ' + t('sessionN', { n: beat.session });
    return '<section class="kj-poti-beat"><div class="kj-event-head"><div><p class="kj-kicker">' + esc(t('dayMain')) + ' · ' + esc(t('sessionN', { n: beat.session })) + ' · ' + esc(lang === 'en' ? 'Four Books / Five Classics' : '四书文 / 五经义') + '</p><h2 class="kj-h2" id="kj-main-title" tabindex="-1">' + esc(title) + '</h2></div></div>' +
      '<div id="kj-game-host" class="kj-game-host" data-game="poti"></div></section>';
  }
  /* ---- taboo beat ---- */
  function tabooBeatHTML(beat) {
    var title = t('tabooTitle') + ' · ' + t('sessionN', { n: beat.session });
    return '<section class="kj-taboo-beat"><div class="kj-event-head"><div><p class="kj-kicker">' + esc(t('dayMain')) + ' · ' + esc(t('sessionN', { n: beat.session })) + '</p><h2 class="kj-h2" id="kj-main-title" tabindex="-1">' + esc(title) + '</h2></div></div>' +
      '<div id="kj-game-host" class="kj-game-host" data-game="taboo"></div></section>';
  }
  /* ---- handin beat ---- */
  function handinBeatHTML(beat) {
    var run = state.run;
    var sess = beat.session;
    var target = E.SESSION_TARGETS[sess - 1];
    var done = run.paper >= target;
    var oc = state.handinOutcome;
    if (oc) {
      return '<section class="kj-handin"><div class="kj-event-head"><div><p class="kj-kicker">' + esc(t('handinTitle', { n: sess })) + '</p><h2 class="kj-h2" id="kj-main-title" tabindex="-1">' + esc(done ? t('handinOk') : t('handinShort')) + '</h2></div></div>' +
        '<div class="kj-handin-card paper-card">' +
        '<div class="kj-handin-row"><span>' + esc(t('statPaper')) + '</span><b>' + run.paper + ' / ' + target + '</b><span class="kj-tag ' + (done ? 'kj-tag--doc' : 'kj-tag--red') + '">' + esc(done ? t('handinOk') : t('handinShort')) + '</span></div>' +
        '<div class="kj-handin-row"><span>' + esc(lang === 'en' ? 'Writes this session' : '本场写卷') + '</span><b>' + ((run.sessions.writes || []).filter(function (w) { return w.session === sess; }).length) + '</b></div>' +
        '<div class="kj-handin-row"><span>' + esc(lang === 'en' ? 'Theme grade' : '破题等第') + '</span><b>' + esc(potiGradeText(run.sessions.potiScores[sess - 1])) + '</b></div>' +
        '<div class="kj-handin-row"><span>' + esc(lang === 'en' ? 'Checking score' : '避讳得分') + '</span><b>' + esc(run.sessions.tabooScores[sess - 1] != null ? run.sessions.tabooScores[sess - 1] : '—') + '</b></div>' +
        (sess === 3 && run.paper < 60 ? '<p class="kj-warn kj-warn--bad">' + esc(L({ zh: '卷面未达完卷线 60：卷子不誊录、不入榜，结局为“卷未完成”。', en: 'Below the completion line 60: the paper is not copied or ranked; the ending is “paper unfinished.”' })) + '</p>' : '') +
        (sess === 3 && run.paper >= 60 ? '<p class="kj-note">' + esc(L({ zh: '卷面已达完卷线 60，卷子将弥封誊录，进入桂榜。', en: 'You reached the completion line 60. The paper will be sealed and copied for the Cassia List.' })) + '</p>' : '') +
        (sess < 3 ? '<p class="kj-fine">' + esc(t('handinNote')) + '</p>' : '') +
        '<div class="kj-actions-row"><button type="button" class="kj-btn kj-btn--primary" data-act="handin-continue" id="kj-continue">' + esc(sess === 3 ? (run.paper < 60 ? t('highContinue') : t('sealGo')) : t('continueBtn')) + ' <span class="kj-arr" aria-hidden="true">→</span></button></div>' +
        '</div></section>';
    }
    /* compute hand-in state once */
    var r = run.sessions;
    r.sessionOk[sess - 1] = !!done;
    r.handIn[sess - 1] = true;
    if (sess === 3) {
      if (run.paper < E.COMPLETION_LINE) {
        run._pendingOutcome = { ending: 'paper-unfinished' };
      } else {
        var P = E.computeScore(C, run, 'juren-silence').P; // provisional P (ending-independent first four components)
        // Better: compute P via helper on ending-independent components
        P = provisionalP(run);
        run.outcome = E.provincialOutcome(C, run, P);
        run.P = P;
        run._pendingOutcome = { ending: run.outcome.passed ? 'passed' : 'xiangshi-fail' };
      }
      run.slotsDone = Math.max(run.slotsDone || 0, 17);
      saveRun();
    } else {
      saveRun();
    }
    // avoid re-render loop: set handinOutcome as marker, then render once
    state.handinOutcome = { done: done, target: target, session: sess, first: true };
    return handinBeatHTML(beat);
  }
  function provisionalP(run) {
    var s = E.computeScore(C, run, '__raw');
    return s.P;
  }
  function potiGradeText(score) { if (score == null) return '—'; if (score >= 100) return t('potiGradeUpper'); if (score >= 65) return t('potiGradeMiddle'); return t('potiGradeLower'); }
  function onHandinContinue() {
    var run = state.run;
    var sess = state.handinOutcome ? state.handinOutcome.session : 3;
    state.handinOutcome = null;
    if (sess === 3 && run._pendingOutcome && run._pendingOutcome.ending === 'paper-unfinished') {
      finishRun('paper-unfinished', { completedSlots: 17 });
      return;
    }
    if (sess === 3 && run.outcome && run.outcome.passed) {
      // continue to D9N seal/list
      run.slot = 'D9N'; run.beatIndex = 0; saveRun(); render(); window.scrollTo(0, 0);
      return;
    }
    if (sess === 3 && run.outcome && !run.outcome.passed) {
      run.slot = 'D9N'; run.beatIndex = 0; saveRun(); render(); window.scrollTo(0, 0);
      return;
    }
    beatComplete();
  }
  /* ---- auto beat (seal-copy) ---- */
  function autoBeatHTML(beat) {
    var run = state.run, ev = beat.ev || {};
    if (run._beatAutoKey !== run.slot + ':' + run.beatIndex) { E.markEventUsed(run, ev, run.slot); run._beatAutoKey = run.slot + ':' + run.beatIndex; saveRun(); }
    var basis = UI.basisInfo(ev, lang, C);
    return '<section class="kj-seal"><div class="kj-seal-card paper-card">' + UI.sealHTML('弥封', 84, 'seal-mifeng') +
      '<p class="kj-kicker">' + esc(t('eventAuto')) + ' · ' + esc(t('sealTitle')) + '</p>' +
      '<h2 class="kj-h2" id="kj-main-title" tabindex="-1">' + esc(L(ev.name || t('sealTitle'))) + '</h2>' +
      '<p class="kj-lead">' + esc(L(ev.trigger || t('sealBody'))) + '</p>' +
      (basis ? '<div class="kj-basis">' + (basis.note ? '<span class="kj-basis-note">' + esc(L(basis.note)) + '</span>' : '') + sourceChips(basis.sources) + '</div>' : '') +
      '<div class="kj-actions-row"><button type="button" class="kj-btn kj-btn--primary kj-btn--xl" data-act="beat-continue" id="kj-continue">' + esc(t('sealGo')) + ' <span class="kj-arr" aria-hidden="true">→</span></button></div></div></section>';
  }
  /* ---- list beat ---- */
  function listBeatHTML(beat) {
    var run = state.run;
    if (!run.listRows) {
      var out = run.outcome || E.provincialOutcome(C, run, run.P || provisionalP(run));
      run.outcome = out;
      run.list = E.makeList(C, run, out);
      run.listRows = run.list.rows;
      saveRun();
    }
    var passed = !!(run.outcome && run.outcome.passed);
    return '<section class="kj-list-beat"><div class="kj-event-head"><div><p class="kj-kicker">' + esc(L(C.list.kicker || { zh: '乡试 · 桂榜', en: 'Provincial examination · the Cassia List' })) + '</p><h2 class="kj-h2" id="kj-main-title" tabindex="-1">' + esc(L(C.list.title || { zh: '放榜', en: 'The List' })) + '</h2></div><div class="kj-event-tags"><span class="kj-tag">' + esc(t('gameConvention')) + '</span></div></div>' +
      '<p class="kj-lead">' + esc(L(C.list.subtitle || '')) + '</p>' +
      '<div id="kj-game-host" class="kj-game-host kj-list-host" data-game="list"></div>' +
      '<p class="kj-fine">' + esc(L(C.list.note || '')) + '</p></section>';
  }
  function mountList() {
    var host = $('#kj-game-host'); if (!host) return;
    var run = state.run;
    var passed = !!(run.outcome && run.outcome.passed);
    var rows = run.listRows || [];
    var data = Object.assign({}, C.list || {}, { rows: rows, passCount: (run.outcome && run.outcome.passCount) || E.passCountFor(C, run.profileId), passed: passed, rank: run.outcome && run.outcome.rank, playerName: run.examName });
    runGame('list', data, function (res) {
      run.listFound = res && res.found;
      run.listDirect = res && res.directReveal;
      saveRun();
      beatComplete();
    }, { stateExtra: { name: run.examName, rank: passed ? run.outcome.rank : null, passed: passed, passCount: (run.outcome && run.outcome.passCount) || E.passCountFor(C, run.profileId), listNames: rows.map(function (r) { return r.name; }), listRows: rows } });
  }

  /* ============================================================ next gate / huishi / dianshi */
  function nextGateHTML() {
    var run = state.run;
    var prof = profileOf(run.profileId);
    var out = run.outcome || {};
    var L2 = E.linesFor(C, run.profileId);
    var isMing = run.profileId === 'ming-wanli';
    var rankTitle = out.rank === 1 ? t('listJieyuan') : out.rank <= 5 ? t('listJingkui') : t('listWenkui');
    return '<div class="kj-game paper-surface">' + topBarHTML() + '<main id="kj-main" class="kj-nextgate">' +
      '<div class="kj-ng-card paper-card">' +
      '<div class="kj-ng-top">' + UI.sealHTML('举人', 96) + '<div><p class="kj-kicker">' + esc(t('nextGateKicker')) + '</p><h1 id="kj-main-title" tabindex="-1" class="kj-h2">' + esc(t('nextGateTitle')) + '</h1>' +
      '<p class="kj-ng-rank">' + esc(t('nextGateRank', { rank: out.rank, title: rankTitle })) + ' · ' + esc(L({ zh: '桂榜取中 ' + out.passCount + ' 人（1,000 人示意）', en: 'Passes on the Cassia List: ' + out.passCount + ' (of 1,000 illustrative candidates)' })) + '</p></div></div>' +
      '<p class="kj-lead">' + esc(t('nextGateJuren')) + '</p>' +
      '<div class="kj-ng-badge"><span class="kj-badge ' + (isMing ? 'kj-badge--gold' : 'kj-badge--red') + '">' + esc(isMing ? t('nextGateBadgeMing') : t('nextGateBadgeQing')) + '</span></div>' +
      '<p class="kj-ng-frame">' + esc(isMing ? t('nextGateMing') : t('nextGateQing')) + '</p>' +
      '<p class="kj-fine">' + esc(t('nextGateNote', { h: L2.huishi, y: L2.yijia, z: L2.zhuangyuan })) + ' · ' + esc(t('nextGateLuming')) + '</p>' +
      '<div class="kj-ng-choices">' +
      '<button type="button" class="kj-choice-card" data-act="gate-stop"><span class="kj-choice-ico">' + UI.sealHTML('止', 40) + '</span><span class="kj-choice-main"><span class="kj-choice-title">' + esc(t('nextGateStop')) + '</span><span class="kj-choice-desc">' + esc(isMing ? t('nextGateStopDescMing') : t('nextGateStopDesc')) + '</span></span><span class="kj-option-arr" aria-hidden="true">→</span></button>' +
      '<button type="button" class="kj-choice-card kj-choice-card--primary" data-act="gate-go"><span class="kj-choice-ico">' + UI.sealHTML('贡', 40) + '</span><span class="kj-choice-main"><span class="kj-choice-title">' + esc(t('nextGateGo')) + '</span><span class="kj-choice-desc">' + esc(t('nextGateGoDesc')) + '</span></span><span class="kj-option-arr" aria-hidden="true">→</span></button>' +
      '</div>' +
      '<p class="kj-fine">' + esc(L({ zh: '止步举人也是完整结局（juren-silence）：举人已具备选官资格；左宗棠三次会试不第，后以举人入仕。', en: 'Stopping as a juren is a full ending too (juren-silence): a juren already held a route to office; Zuo Zongtang failed three times and entered office as a juren.' })) + '</p>' +
      '</div></main>' + footerHTML() + '</div>';
  }
  function huishiHTML() {
    var run = state.run, q = E.huishiFor(C, run);
    var isMing = run.profileId === 'ming-wanli';
    var st = state.huishi || {};
    var head = '<div class="kj-hi-head"><p class="kj-kicker">' + esc(t('nextGateKicker')) + ' · ' + esc(lang === 'en' ? 'Gate 4' : '门 4') + '</p><h1 id="kj-main-title" tabindex="-1" class="kj-h2">' + esc(L(q && q.title) || t('huishiTitle')) + '</h1>' +
      '<div class="kj-ng-badge"><span class="kj-badge ' + (isMing ? 'kj-badge--gold' : 'kj-badge--red') + '">' + esc(isMing ? t('nextGateBadgeMing') : t('nextGateBadgeQing')) + '</span></div>' +
      '<p class="kj-lead">' + esc(isMing ? t('huishiLeadMing') : t('huishiLeadQing')) + '</p></div>';
    if (!q) return '<div class="kj-game paper-surface">' + topBarHTML() + '<main id="kj-main" class="kj-hi">' + head + '<button type="button" class="kj-btn kj-btn--primary" data-act="huishi-skip">' + esc(t('next')) + '</button></main></div>';
    if (st.selected != null) {
      var op = q.options[st.selected];
      var bonus = op.bonus != null ? op.bonus : ({ upper: 20, middle: 12, lower: 4 })[op.grade] || 4;
      var P = run.P || 0;
      return '<div class="kj-game paper-surface">' + topBarHTML() + '<main id="kj-main" class="kj-hi">' + head +
        '<div class="kj-hi-card paper-card"><p class="kj-result-k">' + esc(t('potiGrade')) + ' · ' + esc(op.grade === 'upper' ? t('potiGradeUpper') : op.grade === 'middle' ? t('potiGradeMiddle') : t('potiGradeLower')) + '</p>' +
        '<p class="kj-result-text">' + esc(L(op.feedback || '')) + '</p>' +
        '<div class="kj-hi-total"><span>' + esc(t('huishiBonus')) + '</span><b>+' + bonus + '</b></div>' +
        '<p class="kj-note">' + esc(t('huishiTotal', { p: P, c: bonus, t: P + bonus })) + ' · ' + esc(lang === 'en' ? 'Metropolitan line ' : '会试线 ') + E.linesFor(C, run.profileId).huishi + '</p>' +
        '<div class="kj-actions-row"><button type="button" class="kj-btn kj-btn--primary" data-act="huishi-continue" id="kj-continue">' + esc(t('next')) + ' <span class="kj-arr" aria-hidden="true">→</span></button></div></div></main>' + footerHTML() + '</div>';
    }
    return '<div class="kj-game paper-surface">' + topBarHTML() + '<main id="kj-main" class="kj-hi">' + head +
      '<div class="kj-hi-card paper-card"><p class="kj-hi-prompt">' + esc(L(q.prompt || '')) + '</p>' + (q.hint ? '<p class="kj-fine">' + esc(L(q.hint)) + '</p>' : '') +
      '<div class="kj-options" role="group">' + (q.options || []).map(function (op, i) {
        return '<button type="button" class="kj-option" data-act="huishi-opt" data-idx="' + i + '"><span class="kj-option-key">' + (i + 1) + '</span><span class="kj-option-main"><span class="kj-option-label">' + esc(L(op.text)) + '</span></span><span class="kj-option-arr" aria-hidden="true">→</span></button>';
      }).join('') + '</div>' +
      (q.source ? sourceChips([q.source]) : '') +
      '</div></main>' + footerHTML() + '</div>';
  }
  function dianshiHTML() {
    var run = state.run, q = E.dianshiFor(C, run);
    var isMing = run.profileId === 'ming-wanli';
    var st = state.dianshi || {};
    var hs = state.huishi || {};
    var head = '<div class="kj-hi-head"><p class="kj-kicker">' + esc(t('nextGateKicker')) + ' · ' + esc(lang === 'en' ? 'Gate 5' : '门 5') + '</p><h1 id="kj-main-title" tabindex="-1" class="kj-h2">' + esc(L(q && q.title) || t('dianshiTitle')) + '</h1>' +
      '<div class="kj-ng-badge"><span class="kj-badge ' + (isMing ? 'kj-badge--gold' : 'kj-badge--red') + '">' + esc(isMing ? t('nextGateBadgeMing') : t('nextGateBadgeQing')) + '</span></div>' +
      '<p class="kj-lead">' + esc(t('dianshiLead')) + '</p></div>';
    if (!q) return '<div class="kj-game paper-surface">' + topBarHTML() + '<main id="kj-main" class="kj-hi">' + head + '<button type="button" class="kj-btn kj-btn--primary" data-act="dianshi-skip">' + esc(t('next')) + '</button></main></div>';
    if (st.selected != null) {
      var op = q.options[st.selected];
      var d = op.bonus != null ? op.bonus : ({ upper: 20, middle: 12, lower: 4 })[op.grade] || 4;
      // c must survive a reload: state.huishi may be restored from run.huishiPick without a cached c
      var c = hs.c;
      if (c == null) {
        var qhD = E.huishiFor(C, run);
        var selHD = hs.selected != null ? hs.selected : run.huishiPick;
        var ophD = (qhD && selHD != null && qhD.options) ? qhD.options[selHD] : null;
        c = ophD ? (ophD.bonus != null ? ophD.bonus : ({ upper: 20, middle: 12, lower: 4 })[ophD.grade] || 4) : 0;
        hs.c = c;
      }
      var P = run.P || 0;
      var out = E.higherOutcome(C, run, P, c, d);
      var rankLine = out.ending === 'zhuangyuan' ? (lang === 'en' ? 'Zhuangyuan · No. 1' : '状元 · 第 1 名') : out.ending === 'yijia' ? (lang === 'en' ? 'First class · No. 2 or 3' : '一甲 · 第 2 或第 3 名') : t('dianshiRankJinshi', { n: 8 + ((d + c) % 20) });
      return '<div class="kj-game paper-surface">' + topBarHTML() + '<main id="kj-main" class="kj-hi">' + head +
        '<div class="kj-hi-card paper-card"><p class="kj-result-k">' + esc(t('potiGrade')) + ' · ' + esc(op.grade === 'upper' ? t('potiGradeUpper') : op.grade === 'middle' ? t('potiGradeMiddle') : t('potiGradeLower')) + '</p>' +
        '<p class="kj-result-text">' + esc(L(op.feedback || '')) + '</p>' +
        '<div class="kj-hi-total"><span>' + esc(t('dianshiBonus')) + '</span><b>+' + d + '</b></div>' +
        '<p class="kj-note">' + esc(t('dianshiTotal', { h: (P + c), d: d, t: out.dianshiTotal })) + ' · ' + esc(lang === 'en' ? 'First-class line ' : '一甲线 ') + E.linesFor(C, run.profileId).yijia + ' · ' + esc(lang === 'en' ? 'Zhuangyuan line ' : '状元线 ') + E.linesFor(C, run.profileId).zhuangyuan + '</p>' +
        '<div class="kj-goldlist"><p class="kj-kicker">' + esc(t('dianshiGoldList')) + '</p><p class="kj-goldlist-row"><span>' + esc(rankLine) + '</span><b>' + esc(run.examName) + '</b></div>' +
        '<div class="kj-actions-row"><button type="button" class="kj-btn kj-btn--primary" data-act="dianshi-continue" id="kj-continue">' + esc(t('highContinue')) + ' <span class="kj-arr" aria-hidden="true">→</span></button></div></div></main>' + footerHTML() + '</div>';
    }
    return '<div class="kj-game paper-surface">' + topBarHTML() + '<main id="kj-main" class="kj-hi">' + head +
      '<div class="kj-hi-card paper-card"><p class="kj-hi-prompt">' + esc(L(q.prompt || '')) + '</p>' + (q.hint ? '<p class="kj-fine">' + esc(L(q.hint)) + '</p>' : '') +
      '<div class="kj-options" role="group">' + (q.options || []).map(function (op, i) {
        return '<button type="button" class="kj-option" data-act="dianshi-opt" data-idx="' + i + '"><span class="kj-option-key">' + (i + 1) + '</span><span class="kj-option-main"><span class="kj-option-label">' + esc(L(op.text)) + '</span></span><span class="kj-option-arr" aria-hidden="true">→</span></button>';
      }).join('') + '</div>' + (q.source ? sourceChips([q.source]) : '') +
      '</div></main>' + footerHTML() + '</div>';
  }

  /* ============================================================ ending */
  function finishRun(endingId, extra) {
    extra = extra || {};
    var run = state.run;
    if (!run) return;
    destroyGame();
    clockPause(run);
    var P = run.P != null ? run.P : null;
    if (P == null && endingId !== 'tongshi-fail' && endingId !== 'kekao-fail') P = provisionalP(run);
    var end = E.finalizeEnding(C, run, endingId, {
      passed: !!extra.passed, rank: extra.rank || (run.outcome && run.outcome.passed ? run.outcome.rank : null),
      P: P, passCount: E.passCountFor(C, run.profileId),
      completedSlots: extra.completedSlots != null ? extra.completedSlots : (run.slotsDone || 0),
      huishi: extra.huishi || null, dianshi: extra.dianshi || null
    });
    end.caught = !!extra.caught;
    end.fubang = (endingId === 'xiangshi-fail' && P != null && P >= E.linesFor(C, run.profileId).juren - 35);
    end.writes = (run.sessions && run.sessions.writes || []).slice();
    end.potiScores = (run.sessions && run.sessions.potiScores || []).slice();
    end.tabooScores = (run.sessions && run.sessions.tabooScores || []).slice();
    end.emergencyScores = (run.sessions && run.sessions.emergencyScores || []).slice();
    end.duijuScore = run.act1 && run.act1.duijuScore;
    end.kekaoPotiScore = run.act1 && run.act1.kekaoPotiScore;
    end.kekaoTabooScore = run.act1 && run.act1.kekaoTabooScore;
    end.sickDays = run.sickDaysEnded || 0;
    end.coldMeals = run.coldMeals || 0;
    end.finalBody = run.body; end.finalMind = run.mind; end.finalSilver = run.silver;
    end.regionName = run.regionName;
    // unlock gallery + save last run
    var unlocked = E.unlockEnding(end);
    end.isNew = unlocked.isNew;
    E.saveLastRun(end);
    E.clearRun();
    run.stage = 'ending';
    state.run = run; state.end = end; state.view = 'ending';
    state._forced = false; state._warned = false;
    state.submit = null; state.reviewOpen = false; state.writePending = false; state.eventOutcome = null; state.actionOutcome = null; state.emgOutcome = null; state.handinOutcome = null; state.board = { tab: 'overall', data: null, mode: null, loading: false, error: null, selfRunId: end.runId };
    state.sharePct = null; state.share = null;
    // local board percentile preview
    var lb = E.getLocalBoard();
    var same = lb.filter(function (e) { return e.profile === end.profileId; });
    if (same.length >= 5) {
      var r = E.localRank(end.runId, end.profileId);
      state.sharePct = null;
    }
    if (window.KJA) { KJA.bgm('ending'); KJA.amb('none'); KJA.sfx(end.id === 'xiangshi-fail' || end.id === 'tongshi-fail' || end.id === 'kekao-fail' || end.id === 'collapse-body' || end.id === 'collapse-mind' || end.id === 'paper-unfinished' ? 'fail' : 'win'); }
    render();
    window.scrollTo(0, 0);
    setTimeout(function () { var h = $('#kj-main-title'); if (h) h.focus(); }, 40);
  }
  function scoreBar(label, val, max, key) {
    return '<div class="kj-bd-row"><div class="kj-bd-head"><span>' + esc(label) + '</span><b>' + val + '<small>/' + max + '</small></b></div><div class="kj-bd-bar"><i style="width:' + Math.round(val / max * 100) + '%"></i></div></div>';
  }
  function reviewHTML(end) {
    var raw = end.raw || {};
    var rp = raw.paper || {}, rq = raw.quality || {}, rpr = raw.presence || {}, rr = raw.resilience || {};
    var L2 = E.linesFor(C, end.profileId);
    var grades = (end.potiScores || []).map(function (s) { return potiGradeText(s); }).join(' / ') || '—';
    var writes = (end.writes || []);
    var writeList = writes.length ? writes.map(function (w, i) { return (lang === 'en' ? 'W' : '写') + (i + 1) + ' ' + w.stability + '→' + w.writeScore + (w.ideasUsed ? ' +idea' : ''); }).join(' · ') : '—';
    return '<div class="kj-review paper-card" id="kj-review">' +
      '<h3 class="kj-h3">' + esc(t('whyScore')) + '</h3>' +
      '<p class="kj-fine">' + esc(t('whyIntro')) + '</p>' +
      (end.fubang ? '<p class="kj-note kj-note--fubang">' + esc(t('endingFubang')) + '</p>' : '') +
      (end.caught ? '<p class="kj-warn kj-warn--bad">' + esc(L({ zh: '科场案：关节败露，卷子被贴出/除名；不是推荐路径，也不代表科举常态。', en: 'Examination scandal: the connection was exposed and your paper was posted out. Not a recommended path, nor the norm.' })) + '</p>' : '') +
      (end.adjusted ? '<p class="kj-note">' + esc(t('whyFit')) + '</p>' : '') +
      '<div class="kj-review-grid">' +
      '<div class="kj-review-col"><h4>' + esc(t('whyInputs')) + '</h4><dl class="kj-dl">' +
      '<dt>' + esc(t('breakdownPaper')) + '</dt><dd>' + esc(lang === 'en' ? 'paper ' + rp.state + '/100 · neat ' + rp.neat + '/100 · sessions ' + (rp.sessionOk || '0/3') + ' → sPaper ' + (rp.sPaper != null ? rp.sPaper : '—') : '卷面 ' + rp.state + '/100 · 整洁 ' + rp.neat + '/100 · 达标 ' + (rp.sessionOk || '0/3') + ' → sPaper ' + (rp.sPaper != null ? rp.sPaper : '—')) + '</dd>' +
      '<dt>' + esc(t('breakdownQuality')) + '</dt><dd>' + esc((lang === 'en' ? 'prompt grades ' : '破题 ') + grades + ' · themeAvg ' + (rq.themeAvg != null ? rq.themeAvg : '—') + ' · writeAvg ' + (rq.writeAvg != null ? rq.writeAvg : '—') + ' · ideas ' + (rq.ideasUsed || 0) + ' → sQuality ' + (rq.sQuality != null ? rq.sQuality : '—')) + '</dd>' +
      '<dt>' + esc(t('breakdownPresence')) + '</dt><dd>' + esc((lang === 'en' ? 'checking ' : '避讳 ') + (rpr.auditAvg != null ? rpr.auditAvg : '—') + ' · coping ' + (rpr.emergencyAvg != null ? rpr.emergencyAvg : '—') + ' · gates ' + (rpr.gateScore != null ? rpr.gateScore : '—') + ' → sPresence ' + (rpr.sPresence != null ? rpr.sPresence : '—')) + '</dd>' +
      '<dt>' + esc(t('breakdownResilience')) + '</dt><dd>' + esc((lang === 'en' ? 'body ' : '体力 ') + (rr.bodyEnd != null ? rr.bodyEnd : end.finalBody) + ' · ' + (lang === 'en' ? 'mind ' : '心神 ') + (rr.mindEnd != null ? rr.mindEnd : end.finalMind) + ' · sick days ' + (rr.sickDays || 0) + ' · cold meals ' + (rr.coldMeals || 0) + ' · silver ' + (rr.silverEnd != null ? rr.silverEnd : end.finalSilver) + ' → sResilience ' + (rr.sResilience != null ? rr.sResilience : '—')) + '</dd>' +
      '<dt>' + esc(lang === 'en' ? 'Score' : '科举分') + '</dt><dd>' + esc(end.breakdown.paper + ' + ' + end.breakdown.quality + ' + ' + end.breakdown.presence + ' + ' + end.breakdown.resilience + ' + ' + end.breakdown.endingBonus + ' = ' + end.score + ' · P ' + end.P + ' · ' + (lang === 'en' ? 'pass line ' : '中举线 ') + L2.juren) + '</dd>' +
      '</dl></div>' +
      '<div class="kj-review-col"><h4>' + esc(lang === 'en' ? 'Your paper (game-generated)' : '你的卷子 · 朱批（游戏化生成）') + '</h4>' +
      '<div class="kj-zhujuan"><div class="kj-zhujuan-col"><span class="kj-zhujuan-k">' + esc(lang === 'en' ? 'Couplets' : '童试对句') + '</span><b>' + esc(end.duijuScore != null ? end.duijuScore : '—') + '</b></div>' +
      '<div class="kj-zhujuan-col"><span class="kj-zhujuan-k">' + esc(lang === 'en' ? 'Opening' : '科考破题') + '</span><b>' + esc(end.kekaoPotiScore != null ? end.kekaoPotiScore : '—') + '</b></div>' +
      '<div class="kj-zhujuan-col"><span class="kj-zhujuan-k">' + esc(lang === 'en' ? 'Checking' : '科考避讳') + '</span><b>' + esc(end.kekaoTabooScore != null ? end.kekaoTabooScore : '—') + '</b></div></div>' +
      '<p class="kj-fine"><b>' + esc(lang === 'en' ? 'Prompt grades: ' : '破题等第：') + '</b>' + esc(grades) + '</p>' +
      '<p class="kj-fine"><b>' + esc(lang === 'en' ? 'Writes: ' : '写卷稳定→卷质：') + '</b>' + esc(writeList) + '</p>' +
      '<p class="kj-fine"><b>' + esc(lang === 'en' ? 'Checking: ' : '避讳得分：') + '</b>' + esc((end.tabooScores || []).map(function (x) { return x == null ? '—' : x; }).join(' / ')) + ' · <b>' + esc(lang === 'en' ? 'Coping: ' : '应急得分：') + '</b>' + esc((end.emergencyScores || []).map(function (x) { return x == null ? '—' : x; }).join(' / ')) + '</p>' +
      '<p class="kj-fine">' + esc(t('endingReviewCard')) + '</p>' +
      '</div></div></div>';
  }
  function endingHTML() {
    var end = state.end, run = state.run;
    if (!end) { state.view = 'title'; return titleHTML(); }
    var def = end.ending || endingDef(end.id);
    var prof = profileOf(end.profileId), fam = familyOf(end.familyId);
    var L2 = end.lines || E.linesFor(C, end.profileId);
    var rate = { rate: L(prof.refLabel), note: L(prof.refNote) };
    var refLineText = def.refLine ? L(def.refLine).replace(/^(历史参照|Historical reference)\s*[:：]\s*/i, '') : null;
    var refLineHTML = def.refLine
      ? '<p class="kj-dots-note kj-dots-note--ref"><span class="kj-tag">' + esc(t('historicalRef')) + '</span> ' + esc(refLineText) + '</p>'
      : '<p class="kj-dots-note kj-dots-note--ref"><span class="kj-tag">' + esc(t('historicalRef')) + '</span> ' + esc(t('endingRefLine', { rate: rate.rate, note: rate.note })) + '</p>';
    var isWin = end.id === 'zhuangyuan' || end.id === 'yijia' || end.id === 'jinshi';
    var isJuren = end.id === 'juren-silence' || end.id === 'huishi-fail';
    var isEarly = end.id === 'collapse-body' || end.id === 'collapse-mind' || end.id === 'paper-unfinished';
    var isOut = end.id === 'tongshi-fail' || end.id === 'kekao-fail';
    var ppl = (def.people || []).map(personById).filter(Boolean);
    var outsidePpl = ppl.filter(function (p) { return p.kind === 'outside' || p.kind === 'blank'; });
    var goldPpl = ppl.filter(function (p) { return p.kind === 'gold' || !p.kind; });
    var dotsMode = isWin || isJuren ? 'pass' : end.id === 'xiangshi-fail' ? 'fail' : isEarly ? 'early' : 'out';
    var dotsText = dotsMode === 'pass' ? t('endingDotsPass', { n: end.passCount }) : dotsMode === 'fail' ? t('endingDotsFail', { n: end.passCount, dark: 1000 - end.passCount }) : isEarly ? t('endingDotsEarly') : t('endingDotsOut');
    var donePct = Math.round((end.completedSlots || 0) / 18 * 100);
    var sub = state.submit || {};
    var localBoard = E.getLocalBoard();
    var pctInfo = null;
    if (sub.status === 'ok' && sub.profileTotal) {
      var p = E.percentile(sub.profileRank, sub.profileTotal);
      if (p != null && sub.profileTotal >= 5) pctInfo = { x: p, total: sub.profileTotal, rank: sub.profileRank, scope: lang === 'en' ? 'same-year list' : '同年榜' };
      else pctInfo = { low: true, rank: sub.profileRank, total: sub.profileTotal };
    } else if (sub.status === 'local') {
      var lr = E.localRank(end.runId, end.profileId);
      if (lr.profileTotal >= 5 && lr.profileRank) pctInfo = { x: E.percentile(lr.profileRank, lr.profileTotal), total: lr.profileTotal, rank: lr.profileRank, scope: lang === 'en' ? 'local board' : '本机榜' };
      else if (lr.profileTotal >= 1) pctInfo = { low: true, rank: lr.profileRank || 1, total: lr.profileTotal };
    } else {
      var lbSame = localBoard.filter(function (e) { return e.profile === end.profileId; });
      if (lbSame.length >= 5) {
        var sorted = lbSame.slice().sort(function (a, c) { return c.score - a.score || String(a.createdAt).localeCompare(String(c.createdAt)); });
        var rankIdx = 1; for (var i = 0; i < sorted.length; i++) { if (sorted[i].score > end.score || (sorted[i].score === end.score && String(sorted[i].createdAt) < nowISO())) rankIdx++; }
        rankIdx = Math.max(1, Math.min(lbSame.length, rankIdx));
        pctInfo = { x: E.percentile(rankIdx, lbSame.length), total: lbSame.length, rank: rankIdx, scope: lang === 'en' ? 'local board' : '本机榜' };
      }
    }
    var pctHTML = pctInfo ? (pctInfo.low ? '<p class="kj-pct">' + esc(t('endingPercentileLow', { rank: pctInfo.rank, total: pctInfo.total })) + '</p>' : '<p class="kj-pct">' + esc(t('endingPercentile', { total: pctInfo.total, x: pctInfo.x, scope: pctInfo.scope })) + '</p>') : '<p class="kj-pct kj-pct--pending">' + esc(t('endingPendingPct')) + '</p>';
    var profileNote = def.note ? '<p class="kj-note' + (end.profileId !== 'ming-wanli' ? ' kj-note--qing' : '') + '">' + esc(L(def.note)) + '</p>'
      : end.profileId !== 'ming-wanli' && (isWin || end.id === 'huishi-fail' || end.id === 'juren-silence') ? '<p class="kj-note kj-note--qing">' + esc(t('endingQingNote')) + '</p>'
      : (end.profileId === 'ming-wanli' && (isWin || end.id === 'huishi-fail')) ? '<p class="kj-note">' + esc(t('endingMingNote')) + '</p>'
      : (end.profileId === 'ming-wanli' && end.id === 'juren-silence') ? '<p class="kj-note">' + esc(L({ zh: '会试有据参照：洪武至万历中平均约 8.6%（郭培贵 2006）；你选择不再赴京。举人已是功名，人生并非只有一条路。', en: 'Documented reference: the Ming metropolitan examination averaged about 8.6% (Hongwu–mid-Wanli; Guo Peigui 2006). You chose not to go; a juren is already a degree, and a life has more than one road.' })) + '</p>' : '';
    var peopleHTML = '';
    if (outsidePpl.length) {
      peopleHTML += '<div class="kj-people"><h3 class="kj-h3">' + esc(t('endingPeople')) + '</h3><div class="kj-people-grid">' + outsidePpl.map(personCardHTML).join('') + '</div><p class="kj-fine">' + esc(t('endingPeopleNote')) + '</p></div>';
    }
    if (goldPpl.length && !isOut) {
      peopleHTML += '<div class="kj-people"><h3 class="kj-h3">' + esc(t('endingPeopleGold')) + '</h3><div class="kj-people-grid">' + goldPpl.map(personCardHTML).join('') + '</div><p class="kj-fine">' + esc(t('endingPeopleNote')) + '</p></div>';
    }
    var shareBtn = '<button type="button" class="kj-btn kj-btn--secondary" data-act="share-open">' + UI.icon('share') + ' ' + esc(t('shareOpen')) + '</button>';
    var submitHTML = renderSubmitHTML(end, sub, pctInfo, pctHTML);
    var tone = def.tone || (isWin ? 'jinshi' : isJuren ? 'juren' : 'fail');
    var art = endingArtInfo(end);
    var endIdx = E.ENDING_IDS.indexOf(end.id) + 1;
    var endNo = (endIdx > 0 ? (endIdx < 10 ? '0' + endIdx : String(endIdx)) : '—') + ' / ' + E.ENDING_IDS.length;
    var altName = lang === 'en' ? def.name.zh : def.name.en;
    var nameStr = L(def.name);
    var bigTitle = (lang === 'en' ? nameStr.length <= 6 : nameStr.length <= 4);
    return '<div class="kj-ending paper-surface kj-cine-ending kj-ending--' + esc(tone) + '" data-ending="' + esc(end.id) + '" data-tone="' + esc(tone) + '" data-art="' + esc(art.img) + '">' +
      cineBackdropHTML(art, 'kj-cine-bg--end') +
      '<div class="kj-cine-frame" aria-hidden="true"></div>' +
      topBarHTML() +
      '<main id="kj-main" class="kj-end-main kj-cine-end-main">' +
      '<section class="kj-end-hero kj-cine-end-hero">' +
      '<div class="kj-end-hero-main">' +
      '<div class="kj-cine-end-kicker"><i aria-hidden="true"></i><span>' + esc(t('endingKicker')) + (end.isNew ? ' · <span class="kj-new">' + esc(t('endingNew')) + '</span>' : '') + '</span><span class="kj-cine-end-no" aria-hidden="true">ENDING ' + esc(endNo) + '</span></div>' +
      '<div class="kj-end-head">' +
      '<div class="kj-end-seal">' + UI.sealHTML(def.seal || '榜', 112, 'kj-end-sealimg') + '</div>' +
      '<h1 id="kj-main-title" tabindex="-1" class="kj-end-title' + (bigTitle ? ' is-big' : '') + '">' + esc(nameStr) + '</h1>' +
      '<p class="kj-end-alt" lang="' + (lang === 'en' ? 'zh-CN' : 'en') + '">' + esc(altName) + '</p>' +
      '<p class="kj-end-tag">' + esc(L(def.tagline)) + '</p></div>' +
      '<p class="kj-end-body">' + esc(L(def.body)) + '</p>' +
      (end.caught && def.variantCaught ? '<p class="kj-end-next kj-end-next--caught"><b>' + esc(lang === 'en' ? 'Examination scandal variant: ' : '科场案变体：') + '</b>' + esc(L(def.variantCaught)) + '</p>' : '') +
      (def.history ? '<div class="kj-end-history"><span class="kj-tag">' + esc(lang === 'en' ? 'Historical note' : '史料卡') + '</span><p>' + esc(L(def.history)) + '</p>' + sourceChips(def.sources || []) + '</div>' : '') +
      (def.next ? '<p class="kj-end-next"><b>' + esc(lang === 'en' ? 'Next time: ' : '') + '</b>' + esc(L(def.next)) + '</p>' : '') +
      profileNote +
      '<p class="kj-end-amplified">' + esc(t('endingAmplified')) + '</p>' +
      '<div class="kj-end-actions">' + shareBtn + '<button type="button" class="kj-btn kj-btn--secondary" data-act="review-toggle" aria-expanded="' + (state.reviewOpen ? 'true' : 'false') + '">' + esc(state.reviewOpen ? t('whyHide') : t('whyScore')) + '</button><button type="button" class="kj-btn kj-btn--secondary" data-act="leaderboard">' + UI.icon('trophy') + ' ' + esc(t('leaderboard')) + '</button></div>' +
      '</div>' +
      '<div class="kj-end-hero-scene">' + endingMotifHTML(end, def) + '</div>' +
      '</section>' +
      (state.reviewOpen ? reviewHTML(end) : '') +
      '<section class="kj-end-grid">' +
      '<div class="kj-end-score paper-card">' +
      '<div class="kj-score-head"><div><p class="kj-kicker">' + esc(t('endingScore')) + '<span class="kj-cine-micro" aria-hidden="true">' + esc(lang === 'en' ? 'Keju score' : 'KEJU SCORE') + '</span></p><div class="kj-score-big"><span id="kj-score-num">' + end.score + '</span><small>/ 1000</small></div></div>' +
      '<div class="kj-score-meta"><p><b>P ' + end.P + '</b> · ' + esc(t('endingLine')) + ' ' + L2.juren + ' → <b class="' + ((end.P >= L2.juren && !isEarly && !isOut) ? 'kj-pos' : 'kj-neg') + '">' + esc(isEarly || isOut ? (lang === 'en' ? 'early exit' : '早退 / 止步') : (end.P >= L2.juren ? t('endingPassed') : t('endingFailed'))) + '</b></p><p class="kj-fine">' + esc(t('endingYourLine', { p: end.P, line: L2.juren, res: end.P >= L2.juren ? t('endingPassed') : t('endingFailed'), score: end.score })) + '</p></div></div>' +
      '<div class="kj-bd">' +
      scoreBar(t('breakdownPaper'), end.breakdown.paper, 250) + scoreBar(t('breakdownQuality'), end.breakdown.quality, 350) + scoreBar(t('breakdownPresence'), end.breakdown.presence, 200) + scoreBar(t('breakdownResilience'), end.breakdown.resilience, 100) + scoreBar(t('breakdownEnding'), end.breakdown.endingBonus, 100) +
      '</div>' +
      '<div class="kj-dots-wrap kj-dots-wrap--end"><canvas id="kj-dots" class="kj-dots-canvas" role="img" aria-label="' + esc(dotsText) + '"></canvas></div>' +
      '<p class="kj-dots-note">' + esc(dotsText) + '</p>' +
      refLineHTML +
      (isEarly ? '<p class="kj-fine">' + esc(t('endingCompleted', { n: donePct, done: end.completedSlots || 0 })) + '</p>' : '') +
      '<p class="kj-fine">' + esc(t('endingProfileNote', { profile: profileName(prof), family: L(fam.name) })) + ' · ' + esc(t('endingTime', { mm: UI.mmss(end.durationMs).split(':')[0], ss: UI.mmss(end.durationMs).split(':')[1] })) + ' · ' + esc(t('endingSeed', { seed: end.seed })) + '</p>' +
      '</div>' +
      '<div class="kj-end-side">' +
      submitHTML +
      '<div class="kj-end-again paper-card"><h3 class="kj-h3">' + esc(t('endingAgain')) + '</h3><div class="kj-again-grid">' +
      '<button type="button" class="kj-again-btn" data-act="again-same"><b>' + esc(t('againSame')) + '</b><span>' + esc(t('againSameDesc')) + '</span></button>' +
      '<button type="button" class="kj-again-btn" data-act="again-new"><b>' + esc(t('againNew')) + '</b><span>' + esc(t('againNewDesc')) + '</span></button>' +
      '<button type="button" class="kj-again-btn" data-act="again-region"><b>' + esc(t('againRegion')) + '</b><span>' + esc(t('againRegionDesc')) + '</span></button>' +
      '</div>' +
      '<div class="kj-end-again-row"><button type="button" class="kj-btn kj-btn--quiet kj-btn--sm" data-act="copy-seed">' + esc(t('copySeed')) + '</button><button type="button" class="kj-btn kj-btn--quiet kj-btn--sm" data-act="gallery">' + esc(t('galleryProgress', { n: Object.keys(E.getGallery().endings || {}).length })) + '</button></div>' +
      '</div>' +
      '<div class="kj-end-links paper-card"><a href="../' + lang + '/exhibition/">' + esc(t('deepRead')) + ' →</a><a href="../' + lang + '/sources/">' + esc(t('sources')) + ' →</a><a href="../' + lang + '/about/">' + esc(t('about')) + ' →</a></div>' +
      '</div>' +
      '</section>' +
      peopleHTML +
      '<p class="kj-end-foot">' + esc(t('footerNote')) + '</p>' +
      '</main>' + footerHTML() + '</div>';
  }
  function endingArtInfo(end) {
    // P1-6: distinct cell state / light per ending class (win = collect/day, outside & juren = night/rain, early = sick/night, gates = dusk)
    var MAP = {
      zhuangyuan: ['collect', 'day', 'none', 'write'], yijia: ['collect', 'day', 'none', 'write'], jinshi: ['collect', 'day', 'none', 'write'],
      'juren-silence': ['night', 'night', 'none', 'rest'], 'huishi-fail': ['rain', 'night', 'rain', 'rest'],
      'xiangshi-fail': ['rain', 'night', 'rain', 'rest'],
      'collapse-body': ['sick', 'day', 'none', 'rest'], 'collapse-mind': ['sick', 'night', 'none', 'rest'],
      'paper-unfinished': ['sleep', 'night', 'none', 'sleep'],
      'tongshi-fail': ['dusk', 'dusk', 'none', 'rest'], 'kekao-fail': ['dusk', 'dusk', 'none', 'rest']
    };
    var m = MAP[end.id] || ['night', 'night', 'none', 'rest'];
    return { img: m[0], state: m[0], time: m[1], weather: m[2], pose: m[3], sick: m[0] === 'sick', paper: m[0] === 'collect' ? 92 : 60 };
  }
  function endingMotifHTML(end, def) {
    var m = endingArtInfo(end);
    var img = 'assets/art/cell/cell-' + m.img + '.svg';
    var fb = UI.cellSVG({ time: m.time, weather: m.weather, pose: m.pose, sick: m.sick, paper: m.paper });
    return '<div class="kj-end-art kj-end-art--' + esc(m.img) + '" data-art="' + esc(m.img) + '"><img src="' + img + '" alt="" onerror="this.style.display=\'none\';this.nextElementSibling.classList.add(\'is-shown\')"><div class="kj-scene-fb">' + fb + '</div><div class="kj-end-art-cap"><span>' + esc(L({ zh: '被放大的个体', en: 'An amplified individual' })) + '</span><span>' + esc(L({ zh: '游戏化场景示意', en: 'Illustrative game scene' })) + '</span></div></div>';
  }
  function personCardHTML(p) {
    return '<article class="kj-person paper-card"><div class="kj-person-head">' + UI.sealHTML(p.seal || (p.kind === 'gold' ? '第' : '外'), 44) + '<div><h4>' + esc(L(p.name)) + '</h4><p class="kj-person-era">' + esc(L(p.era || '')) + ' · ' + esc(L(p.role || '')) + '</p></div></div><p class="kj-person-story">' + esc(L(p.story || '')) + '</p>' + sourceChips(p.sources || [], 3) + '<p class="kj-person-note">' + esc(L({ zh: '示意呈现，非肖像、非史料原文；不简化因果。', en: 'Illustrative presentation, not a portrait or a primary source; no simple causation is claimed.' })) + '</p></article>';
  }
  function renderSubmitHTML(end, sub, pctInfo, pctHTML) {
    var online = state.board.mode !== 'local';
    var savedNick = (settings.nickname || '').trim();
    var uname = sub.name != null ? sub.name : (sub.status ? '' : savedNick);
    var anon = sub.anonymous != null ? sub.anonymous : false;
    var status = sub.status || 'idle';
    var html = '<div class="kj-submit paper-card" id="kj-submit">' +
      '<h3 class="kj-h3">' + esc(t('submitTitle')) + '</h3>' +
      '<p class="kj-fine">' + esc(t('submitNote')) + '</p>';
    if (status === 'ok') {
      html += '<p class="kj-submit-ok" role="status">' + esc(t('submittedOk', { rank: sub.rank || '—', total: sub.total || '—', prank: sub.profileRank || '—', ptotal: sub.profileTotal || '—' })) + '</p>';
      html += '<div class="kj-actions-row"><button type="button" class="kj-btn kj-btn--secondary" data-act="leaderboard">' + esc(t('boardSeeAll')) + '</button><button type="button" class="kj-btn kj-btn--quiet" data-act="submit-again">' + esc(lang === 'en' ? 'Resubmit' : '重新提交') + '</button></div>';
    } else if (status === 'local') {
      html += '<p class="kj-submit-ok" role="status">' + esc(t('submittedLocal')) + '</p>';
      html += '<div class="kj-actions-row"><button type="button" class="kj-btn kj-btn--secondary" data-act="leaderboard">' + esc(t('boardSeeAll')) + '</button></div>';
    } else {
      html += '<div class="kj-form" role="group" aria-label="' + esc(t('submitTitle')) + '">' +
        '<label class="kj-field"><span>' + esc(t('nickname')) + '</span><input type="text" id="kj-nick" maxlength="16" value="' + esc(anon ? '' : uname) + '" placeholder="' + esc(t('nicknamePlaceholder')) + '" ' + (anon ? 'disabled' : '') + ' autocomplete="off" spellcheck="false"></label>' +
        '<label class="kj-check"><input type="checkbox" id="kj-anon" ' + (anon ? 'checked' : '') + '><span>' + esc(t('anonymous')) + '</span></label>' +
        '<div class="kj-actions-row"><button type="button" class="kj-btn kj-btn--primary" data-act="submit-score"' + (status === 'submitting' ? ' disabled' : '') + '>' + esc(status === 'submitting' ? t('submitting') : (online ? t('submitBtn') : t('submitLocalBtn'))) + '</button>' + (online ? '<button type="button" class="kj-btn kj-btn--quiet" data-act="submit-local">' + esc(t('submitLocalBtn')) + '</button>' : '') + '</div>' +
        (sub.error ? '<p class="kj-error" role="alert">' + esc(sub.error) + '</p>' : '') +
        '</div>';
    }
    html += pctHTML + '<p class="kj-fine">' + esc(t('lbPrivacy')) + '</p>' +
      '<p class="kj-fine">' + esc(t('lbDisclosure')) + '</p></div>';
    return html;
  }

  /* ============================================================ leaderboard */
  function boardModalHTML() {
    var b = state.board;
    var end = state.end;
    var profileId = end ? end.profileId : (state.setup ? state.setup.profileId : 'qing-daoguang-zhejiang');
    var entries = b.data || [];
    var rows = entries.slice();
    var selfRunId = b.selfRunId || (end && end.runId) || null;
    var selfEntryId = b.selfEntryId || (state.submit && state.submit.entry && state.submit.entry.id) || null;
    var empty = !b.loading && !b.error && rows.length === 0;
    var rowsHTML = rows.map(function (e, i) {
      var rank = e.rank || i + 1;
      var def = endingDef(e.ending);
      var isSelf = !!((selfEntryId && e.id === selfEntryId) || (selfRunId && e.runId === selfRunId));
      var _nm = L(def.name), _sl = L(def.seal || '');
      var _lab = (_sl && _nm.indexOf(_sl) === 0) ? _nm : (_sl ? _sl + ' · ' + _nm : _nm);
      return '<tr class="' + (isSelf ? 'is-self' : '') + '"' + (isSelf ? ' aria-current="true"' : '') + '><td class="kj-lb-rank">' + rank + '</td><td class="kj-lb-name">' + esc(e.name || (lang === 'en' ? 'Anonymous Candidate' : '匿名考生')) + (isSelf ? ' <span class="kj-you">' + esc(t('lbYou')) + '</span>' : '') + '</td><td class="kj-lb-score">' + e.score + '</td><td class="kj-lb-ending"><span class="kj-chip kj-chip--mini">' + esc(_lab) + '</span></td><td class="kj-lb-meta">' + esc(shortProfile(profileOf(e.profile))) + ' · ' + esc(L(familyOf(e.family).name)) + '</td><td class="kj-lb-date">' + esc(fmtDate(e.createdAt)) + '</td></tr>';
    }).join('');
    return '<div class="kj-modal-back" data-act="modal-close"></div><div class="kj-modal kj-modal--wide" role="dialog" aria-modal="true" aria-labelledby="kj-modal-title">' +
      '<div class="kj-modal-head"><div><p class="kj-kicker">' + esc(t('lbNote')) + '</p><h2 id="kj-modal-title" class="kj-h2">' + esc(t('lbTitle')) + '</h2></div><button type="button" class="kj-modal-x" data-act="modal-close" aria-label="' + esc(t('close')) + '">' + UI.icon('close') + '</button></div>' +
      '<div class="kj-lb-bar"><div class="kj-tabs" role="tablist"><button type="button" role="tab" class="kj-tab' + (b.tab === 'overall' ? ' is-on' : '') + '" aria-selected="' + (b.tab === 'overall') + '" data-act="lb-tab" data-tab="overall">' + esc(t('lbTabOverall')) + '</button><button type="button" role="tab" class="kj-tab' + (b.tab === 'profile' ? ' is-on' : '') + '" aria-selected="' + (b.tab === 'profile') + '" data-act="lb-tab" data-tab="profile">' + esc(t('lbTabProfile')) + ' · ' + esc(shortProfile(profileOf(profileId))) + '</button></div>' +
      '<div class="kj-lb-status"><span class="kj-badge ' + (b.mode === 'local' ? 'kj-badge--local' : 'kj-badge--online') + '">' + esc(b.mode === 'local' ? t('lbOffline') : t('lbOnline')) + '</span><button type="button" class="kj-btn kj-btn--quiet kj-btn--sm" data-act="lb-refresh">' + esc(t('lbRefresh')) + '</button></div></div>' +
      (b.error ? '<p class="kj-error" role="alert">' + esc(b.error) + '</p>' : '') +
      (b.loading ? '<p class="kj-loading">' + esc(t('lbLoading')) + '</p>' : '') +
      (empty ? '<p class="kj-empty">' + esc(t('lbEmpty')) + '</p>' : '') +
      (!b.loading && rows.length ? '<p class="kj-fine">' + esc(t('lbTotal', { n: b.total || rows.length })) + (b.updatedAt ? ' · ' + esc(fmtDate(b.updatedAt)) : '') + '</p><div class="kj-lb-wrap"><table class="kj-lb"><thead><tr><th>' + esc(t('lbRank')) + '</th><th>' + esc(t('lbName')) + '</th><th>' + esc(t('lbScore')) + '</th><th>' + esc(t('lbEnding')) + '</th><th>' + esc(t('lbRegion')) + ' · ' + esc(t('lbFamily')) + '</th><th>' + esc(t('lbDate')) + '</th></tr></thead><tbody>' + rowsHTML + '</tbody></table></div>' : '') +
      '<p class="kj-fine">' + esc(t('lbDisclaimerFoot')) + ' ' + esc(t('lbDisclosure')) + '</p>' +
      '</div>';
  }
  function fetchBoard(profileId) {
    var b = state.board;
    b.loading = true; b.error = null;
    var p = profileId || (state.end && state.end.profileId) || (state.setup && state.setup.profileId) || '';
    var url = '/api/leaderboard?limit=50' + (b.tab === 'profile' && p ? '&profile=' + encodeURIComponent(p) : '');
    var ctrl = null; var timer = null;
    try { ctrl = new AbortController(); timer = setTimeout(function () { try { ctrl.abort(); } catch (e) { } }, 2500); } catch (e) { }
    fetch(url, { headers: { Accept: 'application/json' }, signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (data) {
        if (timer) clearTimeout(timer);
        if (!data || !data.ok) throw new Error('bad payload');
        b.loading = false; b.mode = 'online'; b.data = data.entries || []; b.total = data.total || (data.entries || []).length; b.updatedAt = data.updatedAt; b.error = null;
        if (state.modal && state.modal.type === 'board') renderModal();
      })
      .catch(function (err) {
        if (timer) clearTimeout(timer);
        b.loading = false; b.mode = 'local'; b.error = null;
        var local = E.getLocalBoard();
        if (b.tab === 'profile' && p) local = local.filter(function (e) { return e.profile === p; });
        local = local.slice().sort(function (a, c) { return c.score - a.score || String(a.createdAt).localeCompare(String(c.createdAt)); }).map(function (e, i) { return Object.assign({ rank: i + 1 }, e); });
        b.data = local; b.total = local.length; b.updatedAt = null;
        if (state.modal && state.modal.type === 'board') renderModal();
      });
  }
  function openBoard(tab) {
    state.board = { tab: tab || 'overall', data: state.board.data || null, mode: state.board.mode || null, loading: false, error: null, selfRunId: (state.end && state.end.runId) || state.board.selfRunId || null, selfEntryId: state.board.selfEntryId || (state.submit && state.submit.entry && state.submit.entry.id) || null };
    state.modal = { type: 'board' };
    renderModal();
    fetchBoard();
  }
  function submitScore(forceLocal) {
    var end = state.end; if (!end) return;
    var anonEl = $('#kj-anon'), nickEl = $('#kj-nick');
    var anonymous = anonEl ? !!anonEl.checked : false;
    var name = anonymous ? '' : (nickEl ? nickEl.value.trim().slice(0, 16) : '');
    if (nickEl) settings.nickname = name;
    if (anonymous) settings.nickname = settings.nickname || '';
    E.saveSettings(settings);
    if (state.submit && state.submit.status === 'ok' && !forceLocal) return;
    var st = { status: 'submitting', name: name, anonymous: anonymous, error: null };
    state.submit = st;
    var localEntry = E.makeEntry(end, anonymous || !name ? (lang === 'en' ? 'Anonymous Candidate' : '匿名考生') : name, lang);
    function recordLocal(online, extra) {
      var e = Object.assign({}, localEntry, extra || {});
      if (online) { e.online = true; e.local = false; } else { e.local = true; }
      E.addLocalEntry(e);
    }
    if (forceLocal) {
      recordLocal(false);
      state.submit = { status: 'local', name: name, anonymous: anonymous };
      if (window.KJA) KJA.sfx('confirm');
      render(); return;
    }
    var payload = {
      name: anonymous ? null : (name || null), score: end.score, ending: end.id, profile: end.profileId, family: end.familyId, lang: lang,
      seed: String(end.seed), runId: end.runId, breakdown: end.breakdown, durationMs: Math.max(30000, Math.round(end.durationMs || 60000))
    };
    var timedOut = false;
    var ctrl = null, timer = null;
    try { ctrl = new AbortController(); timer = setTimeout(function () { timedOut = true; try { ctrl.abort(); } catch (e) { } }, 5000); } catch (e) { }
    fetch('/api/scores', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload), signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { return r.json().then(function (j) { return { status: r.status, json: j }; }).catch(function () { return { status: r.status, json: null }; }); })
      .then(function (res) {
        if (timer) clearTimeout(timer);
        var j = res.json || {};
        if (res.status === 201 && j.ok) {
          recordLocal(true, { rank: j.rank, total: j.total, profileRank: j.profileRank, profileTotal: j.profileTotal, id: (j.entry && j.entry.id) || localEntry.id });
          state.submit = { status: 'ok', name: name, anonymous: anonymous, rank: j.rank, total: j.total, profileRank: j.profileRank, profileTotal: j.profileTotal, entry: j.entry || null };
          state.board.selfRunId = end.runId; state.board.selfEntryId = (j.entry && j.entry.id) || null;
          if (window.KJA) KJA.sfx('rank');
          render();
        } else if (res.status === 409) {
          recordLocal(true, {});
          state.submit = { status: 'ok', name: name, anonymous: anonymous, rank: null, total: null, profileRank: null, profileTotal: null, already: true };
          state.board.selfRunId = end.runId;
          render();
        } else if (res.status >= 400 && res.status < 500 && j && j.error) {
          var msg = j.error || ('HTTP ' + res.status);
          recordLocal(false);
          state.submit = { status: 'error', name: name, anonymous: anonymous, error: t('submitError', { msg: msg }) };
          state.board.mode = 'local';
          render();
        } else {
          // 5xx / non-JSON (e.g. static hosting with no API): graceful local fallback
          recordLocal(false);
          state.board.mode = 'local';
          state.submit = { status: 'local', name: name, anonymous: anonymous };
          render();
        }
      })
      .catch(function (err) {
        if (timer) clearTimeout(timer);
        recordLocal(false);
        state.board.mode = 'local';
        state.submit = { status: 'local', name: name, anonymous: anonymous };
        if (window.KJA) KJA.sfx('confirm');
        render();
      });
    render();
  }

  /* ============================================================ gallery / rules / settings / tutorial / share */
  function galleryModalHTML() {
    var g = E.getGallery();
    var unlocked = g.endings || {};
    var hints = {
      'tongshi-fail': { zh: '在童试对句里失对', en: 'Miss a couplet at the entry test' },
      'kekao-fail': { zh: '科考破题落了下等', en: 'Open the qualifying prompt poorly' },
      'collapse-body': { zh: '把体力耗到 0', en: 'Let body reach zero' },
      'collapse-mind': { zh: '把心神耗到 0', en: 'Let mind reach zero' },
      'paper-unfinished': { zh: '撑到交卷，卷面不到 60', en: 'Reach hand-in with paper below 60' },
      'xiangshi-fail': { zh: '完卷，但表现分未到中举线', en: 'Finish the paper, but fall short of the pass line' },
      'juren-silence': { zh: '中举后选择止步', en: 'Pass, then choose to stop' },
      'huishi-fail': { zh: '中举后赴会试，总分未过会试线', en: 'Go to the capital and miss the metropolitan line' },
      jinshi: { zh: '会试过线，殿试非一甲', en: 'Pass the metropolitan exam and rank outside the first class' },
      yijia: { zh: '会试过线，殿试达一甲线', en: 'Pass and reach the first-class line' },
      zhuangyuan: { zh: '会试过线，殿试达状元线', en: 'Pass and reach the zhuangyuan line' }
    };
    var cards = E.ENDING_IDS.map(function (id) {
      var def = endingDef(id), u = unlocked[id];
      var hint = hints[id] ? L(hints[id]) : '';
      if (u) {
        return '<div class="kj-gcard is-unlocked"><div class="kj-gcard-head">' + UI.sealHTML(def.seal || '榜', 40) + '<div><h3>' + esc(L(def.name)) + '</h3><p class="kj-gcard-tag">' + esc(L(def.tagline || '')) + '</p></div></div><p class="kj-gcard-meta">' + esc(t('galCount', { n: u.count || 1, s: u.bestScore || 0 })) + '</p></div>';
      }
      return '<div class="kj-gcard is-locked"><div class="kj-gcard-head">' + UI.sealHTML('？', 40) + '<div><h3>' + esc(t('galLocked')) + '</h3><p class="kj-gcard-tag">' + esc(t('galHint')) + '：' + esc(hint) + '</p></div></div></div>';
    }).join('');
    var people = C.people || [];
    var peopleCards = people.map(function (p) {
      var known = g.people && g.people[p.id];
      if (!known) return '<div class="kj-gperson is-locked"><span class="kj-gperson-q">？</span><span>' + esc(t('galPeopleLocked')) + '</span></div>';
      return '<div class="kj-gperson"><span class="kj-gperson-seal">' + esc(p.seal || '外') + '</span><span><b>' + esc(L(p.name)) + '</b><small>' + esc(L(p.role || '')) + '</small></span></div>';
    }).join('');
    return '<div class="kj-modal-back" data-act="modal-close"></div><div class="kj-modal kj-modal--wide" role="dialog" aria-modal="true" aria-labelledby="kj-modal-title">' +
      '<div class="kj-modal-head"><div><p class="kj-kicker">' + esc(t('galProgress', { n: Object.keys(unlocked).length })) + '</p><h2 id="kj-modal-title" class="kj-h2">' + esc(t('galTitle')) + '</h2></div><button type="button" class="kj-modal-x" data-act="modal-close" aria-label="' + esc(t('close')) + '">' + UI.icon('close') + '</button></div>' +
      '<div class="kj-gallery">' + cards + '</div>' +
      '<h3 class="kj-h3">' + esc(t('galPeople')) + '</h3><div class="kj-gpeople">' + peopleCards + '</div>' +
      '<div class="kj-actions-row"><button type="button" class="kj-btn kj-btn--secondary" data-act="modal-close">' + esc(t('galClose')) + '</button></div></div>';
  }
  function rulesModalHTML() {
    var r = C.rules || {};
    return '<div class="kj-modal-back" data-act="modal-close"></div><div class="kj-modal" role="dialog" aria-modal="true" aria-labelledby="kj-modal-title">' +
      '<div class="kj-modal-head"><div><p class="kj-kicker">' + esc(t('rules')) + '</p><h2 id="kj-modal-title" class="kj-h2">' + esc(L(r.title || { zh: '规则与口径', en: 'Rules & framing' })) + '</h2></div><button type="button" class="kj-modal-x" data-act="modal-close" aria-label="' + esc(t('close')) + '">' + UI.icon('close') + '</button></div>' +
      (r.lead ? '<p class="kj-lead">' + esc(L(r.lead)) + '</p>' : '') +
      rulesListHTML() +
      (r.rates && r.rates.length ? '<h3 class="kj-h3">' + esc(t('historicalRef')) + '</h3><ul class="kj-rates">' + r.rates.map(function (x) { return '<li><b>' + esc(L(x.label)) + '</b> <span>' + esc(L(x.value)) + '</span><small>' + esc(L(x.note || '')) + '</small></li>'; }).join('') + '</ul>' : '') +
      '<p class="kj-fine">' + esc(t('ruleHelp')) + '</p>' +
      '<p class="kj-fine">' + esc(t('footerNote')) + '</p>' +
      '<div class="kj-actions-row"><button type="button" class="kj-btn kj-btn--secondary" data-act="modal-close">' + esc(t('close')) + '</button><a class="kj-btn kj-btn--quiet" href="../' + lang + '/sources/">' + esc(t('sources')) + ' →</a></div></div>';
  }
  function settingsModalHTML() {
    function sw(key, label, sub) {
      var on = key === 'reduceMotion' ? !!settings.reduceMotion : key === 'timingGames' ? settings.timingGames !== false : key === 'music' ? settings.music !== false : key === 'skipRead' ? !!settings.skipRead : key === 'verboseTips' ? settings.verboseTips !== false : key === 'autoSubmit' ? !!settings.autoSubmit : !!settings[key];
      return '<label class="kj-switch"><span class="kj-switch-main"><b>' + esc(label) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span><input type="checkbox" data-setting="' + key + '" ' + (on ? 'checked' : '') + '><span class="kj-switch-ui" aria-hidden="true"></span></label>';
    }
    return '<div class="kj-modal-back" data-act="modal-close"></div><div class="kj-modal" role="dialog" aria-modal="true" aria-labelledby="kj-modal-title">' +
      '<div class="kj-modal-head"><div><p class="kj-kicker">' + esc(t('settings')) + '</p><h2 id="kj-modal-title" class="kj-h2">' + esc(t('setTitle')) + '</h2></div><button type="button" class="kj-modal-x" data-act="modal-close" aria-label="' + esc(t('close')) + '">' + UI.icon('close') + '</button></div>' +
      '<div class="kj-setting-row"><span>' + esc(t('setLang')) + '</span><div class="kj-seg"><button type="button" class="' + (lang === 'zh' ? 'is-on' : '') + '" data-act="set-lang" data-lang="zh">中文</button><button type="button" class="' + (lang === 'en' ? 'is-on' : '') + '" data-act="set-lang" data-lang="en">English</button></div></div>' +
      sw('sfx', t('setSfx')) + sw('music', t('setMusic')) + sw('reduceMotion', t('setReduce'), t('reduceMotion')) + sw('timingGames', t('setTiming'), t('setTimingOff')) + sw('skipRead', t('setSkip')) + sw('verboseTips', t('setTips')) + sw('autoSubmit', t('setAuto')) +
      '<label class="kj-field"><span>' + esc(t('setNick')) + '</span><input type="text" id="kj-set-nick" maxlength="16" value="' + esc(settings.nickname || '') + '" placeholder="' + esc(t('nicknamePlaceholder')) + '" autocomplete="off"></label>' +
      '<div class="kj-actions-row"><button type="button" class="kj-btn kj-btn--secondary" data-act="save-nick">' + esc(t('confirm')) + '</button><button type="button" class="kj-btn kj-btn--danger" data-act="reset-data">' + esc(t('setReset')) + '</button><button type="button" class="kj-btn kj-btn--quiet" data-act="modal-close">' + esc(t('close')) + '</button></div>' +
      '<p class="kj-fine">' + esc(t('closeEsc')) + '</p></div>';
  }
  function tutorialModalHTML() {
    var steps = C.tutorial || []; if (!Array.isArray(steps)) steps = steps.steps || [];
    var idx = state.modal && state.modal.step || 0;
    var st = steps[idx] || {};
    return '<div class="kj-modal-back" data-act="modal-close"></div><div class="kj-modal" role="dialog" aria-modal="true" aria-labelledby="kj-modal-title">' +
      '<div class="kj-modal-head"><div><p class="kj-kicker">' + esc(t('tutorial')) + ' · ' + (idx + 1) + ' / ' + steps.length + '</p><h2 id="kj-modal-title" class="kj-h2">' + esc(L(st.title || '')) + '</h2></div><button type="button" class="kj-modal-x" data-act="modal-close" aria-label="' + esc(t('close')) + '">' + UI.icon('close') + '</button></div>' +
      '<p class="kj-tut-kicker">' + esc(L(st.kicker || '')) + '</p><p class="kj-tut-body">' + esc(L(st.body || '')) + '</p>' +
      '<div class="kj-tut-dots" aria-hidden="true">' + steps.map(function (_, i) { return '<span class="' + (i === idx ? 'is-on' : '') + '"></span>'; }).join('') + '</div>' +
      '<div class="kj-actions-row"><button type="button" class="kj-btn kj-btn--quiet" data-act="tut-prev"' + (idx === 0 ? ' disabled' : '') + '>' + esc(t('prev')) + '</button>' + (idx < steps.length - 1 ? '<button type="button" class="kj-btn kj-btn--primary" data-act="tut-next">' + esc(t('next')) + ' →</button>' : '<button type="button" class="kj-btn kj-btn--primary" data-act="modal-close">' + esc(t('close')) + '</button>') + '<button type="button" class="kj-btn kj-btn--quiet" data-act="modal-close">' + esc(t('skip')) + '</button></div></div>';
  }
  function shareModalHTML() {
    var end = state.end; if (!end) return '';
    return '<div class="kj-modal-back" data-act="modal-close"></div><div class="kj-modal kj-modal--share" role="dialog" aria-modal="true" aria-labelledby="kj-modal-title">' +
      '<div class="kj-modal-head"><div><p class="kj-kicker">' + esc(t('shareLead')) + '</p><h2 id="kj-modal-title" class="kj-h2">' + esc(t('shareTitle')) + '</h2></div><button type="button" class="kj-modal-x" data-act="modal-close" aria-label="' + esc(t('close')) + '">' + UI.icon('close') + '</button></div>' +
      '<div class="kj-share-preview"><canvas id="kj-share-canvas" class="kj-share-canvas" width="1080" height="1350" role="img" aria-label="' + esc(t('sharePreview')) + '"></canvas></div>' +
      '<div class="kj-actions-row"><button type="button" class="kj-btn kj-btn--primary" data-act="share-download">' + esc(t('shareDownload')) + '</button><button type="button" class="kj-btn kj-btn--secondary" data-act="share-copy">' + esc(t('shareCopy')) + '</button><button type="button" class="kj-btn kj-btn--quiet" data-act="share-platform">' + esc(t('sharePlatform')) + '</button></div>' +
      '<p class="kj-fine">' + esc(t('sharePrivacy')) + '</p></div>';
  }

  /* ============================================================ modal render */
  function renderModal() {
    if (!modalRoot) return;
    var m = state.modal;
    if (!m) { modalRoot.innerHTML = ''; modalRoot.classList.remove('is-open'); document.body.classList.remove('kj-modal-open'); return; }
    var html = '';
    if (m.type === 'rules') html = rulesModalHTML();
    else if (m.type === 'settings') html = settingsModalHTML();
    else if (m.type === 'tutorial') html = tutorialModalHTML();
    else if (m.type === 'gallery') html = galleryModalHTML();
    else if (m.type === 'board') html = boardModalHTML();
    else if (m.type === 'share') html = shareModalHTML();
    modalRoot.innerHTML = html;
    modalRoot.classList.add('is-open');
    document.body.classList.add('kj-modal-open');
    var focusEl = modalRoot.querySelector('.kj-modal-x, button, input, a');
    if (focusEl) setTimeout(function () { try { focusEl.focus(); } catch (e) { } }, 30);
    if (m.type === 'share') {
      setTimeout(function () {
        var cv = $('#kj-share-canvas');
        if (cv && state.end) {
          try {
            var pct = state.sharePct;
            if (pct == null && state.submit && state.submit.status === 'ok' && state.submit.profileTotal) pct = E.percentile(state.submit.profileRank, state.submit.profileTotal);
            UI.drawShareCard(cv, C, state.end, lang, { percentile: pct });
          } catch (e) { console.warn('[KEJU] share card failed', e); }
        }
      }, 60);
    }
  }
  function openModal(type, extra) {
    var prevFocus = document.activeElement;
    state.modal = Object.assign({ type: type, prevFocus: prevFocus }, extra || {});
    clockPause(state.run);
    renderModal();
  }
  function closeModal() {
    var pf = state.modal && state.modal.prevFocus;
    state.modal = null;
    clockResume(state.run);
    renderModal();
    if (pf && pf.focus) { try { pf.focus(); } catch (e) { } }
  }

  /* ============================================================ after-render */
  function afterRender() {
    if (state.view === 'setup' && state.setup && state.setup.step === 3 && state.run) {
      var cv = $('#kj-dots');
      if (cv) UI.drawDots(cv, { seed: state.run.seed, passCount: E.passCountFor(C, state.run.profileId), mode: 'setup', dark: false });
    }
    if (state.view === 'ending' && state.end) {
      var cv2 = $('#kj-dots');
      if (cv2) {
        var end = state.end; var isWin = end.id === 'zhuangyuan' || end.id === 'yijia' || end.id === 'jinshi' || end.id === 'juren-silence' || end.id === 'huishi-fail';
        var mode = isWin ? 'pass' : end.id === 'xiangshi-fail' ? 'fail' : (end.id === 'tongshi-fail' || end.id === 'kekao-fail') ? 'out' : 'early';
        UI.drawDots(cv2, { seed: end.seed, passCount: end.passCount, mode: mode, rank: end.rank || 1, dark: true });
      }
      updateClock(true);
    }
    // bind setting switches / nick inputs via delegation already; set focus on headings
  }
  function updateClock(force) {
    var el = $('#kj-clock'); if (!el || !state.run) return;
    var elapsed = clockElapsed(state.run);
    var left = Math.max(0, E.HARD_CAP_MS - elapsed);
    el.textContent = t('timeLeft', { mm: UI.pad2(Math.floor(left / 60000)), ss: UI.pad2(Math.floor((left % 60000) / 1000)) });
    el.classList.toggle('is-low', left < 120000);
    if (left > 0 && left < 120000 && !state._warned) { state._warned = true; toast(t('hardCapWarn')); }
  }

  /* ============================================================ fallback minigames */
  var Games = {};
  function gameKey(type, data) { return type + ':' + (data && (data.id || data.variant || (data.prompt && L(data.prompt)))) + ':' + (state.run ? state.run.slot + ':' + state.run.beatIndex : ''); }
  function destroyGame() { if (gameHandle && gameHandle.destroy) { try { gameHandle.destroy(); } catch (e) { } } gameHandle = null; gameKey = null; }
  function runGame(type, data, onDone, opts) {
    opts = opts || {};
    destroyGame();
    var host = $('#kj-write-host') || $('#kj-emg-host') || $('#kj-game-host');
    if (!host) { console.warn('[KEJU] no host for game', type); onDone(safetyDefault(type)); return; }
    var done = false; var safety = null;
    function finish(res) {
      if (done) return; done = true;
      if (safety) clearTimeout(safety);
      destroyGame();
      try { onDone(res || safetyDefault(type)); } catch (e) { console.error('[KEJU] onDone error', e); }
    }
    var st = gameState(opts.stateExtra || {});
    if (opts.stateExtra) Object.keys(opts.stateExtra).forEach(function (k) { st[k] = opts.stateExtra[k]; });
    var mg = window.KJMinigames;
    var dataForMg = data;
    if (type === 'duiju' && data && data.rounds) dataForMg = { rounds: data.rounds, passLine: data.passLine != null ? data.passLine : 2 };
    if (type === 'list' && data) dataForMg = Object.assign({}, data, { rows: data.rows || st.listRows || [], passCount: st.passCount, passed: st.passed, rank: st.rank, playerName: st.name });
    if (mg && typeof mg.mount === 'function') {
      try {
        var handle = mg.mount(host, { type: type, lang: lang, state: st, data: dataForMg, config: dataForMg, onDone: finish, onCancel: opts.onCancel || undefined });
        if (handle && (handle.destroy || handle.node || handle.el || handle.then)) { gameHandle = handle; }
      } catch (e) {
        console.warn('[KEJU] minigame mount failed, using fallback:', type, e);
        try { host.innerHTML = ''; } catch (e2) { }
        gameHandle = null;
      }
    }
    if (!gameHandle) {
      var fb = Games[type] || Games.poti;
      try {
        gameHandle = fb(host, { data: data, state: st, onDone: finish, onCancel: opts.onCancel || null, lang: lang }) || { destroy: function () { } };
      } catch (e) { console.error('[KEJU] fallback game failed', type, e); finish(safetyDefault(type)); return; }
    }
    var safetyMs = type === 'list' ? 240000 : 65000;
    safety = setTimeout(function () {
      if (done) return;
      console.warn('[KEJU] minigame timeout, using safety result:', type);
      finish(safetyDefault(type));
    }, safetyMs);
  }
  function safetyDefault(type) {
    switch (type) {
      case 'duiju': return { passed: true, success: true, correct: 2, rounds: 3, score: 0.67, duijuScore: 70 };
      case 'poti': return { grade: 'fair', success: true, score: 0.65, quality: 5, presence: 8, hintsUsed: 0, messagesUsed: 0 };
      case 'write': return { success: true, score: 0.7, paper: 10, quality: 70, stability: 70, writeScore: 70, progress: 10, ideasUsed: 0, stance: 'gong' };
      case 'emergency': return { success: false, score: 0.4, points: 40, saved: false, candleOut: false, oilclothUsed: false, spareUsed: false, penalty: {}, bonus: {}, detail: { successes: 1 } };
      case 'taboo': return { success: false, score: 0.3, score100: 30, found: 0, total: 2, fp: 0, messagesUsed: 0 };
      case 'list': return { found: !!(state.run && state.run.outcome && state.run.outcome.passed), rank: state.run && state.run.outcome ? state.run.outcome.rank : null, name: state.run && state.run.examName, directReveal: true };
      default: return { success: true };
    }
  }

  /* ---- fallback: duiju ---- */
  Games.duiju = function (host, opts) {
    var data = opts.data || {}; var rounds = data.rounds || (Array.isArray(data) ? data : []) || [];
    var passLine = data.passLine != null ? data.passLine : 2;
    var idx = 0, selected = null, phase = 'pick', retried = false;
    var results = [];
    var destroyed = false;
    function keydown(e) {
      if (destroyed) return;
      if (e.key >= '1' && e.key <= '4') { var k = parseInt(e.key, 10) - 1; if (phase === 'pick' && rounds[idx] && rounds[idx].options[k]) { selected = k; renderRound(); } }
      else if (e.key === 'Enter') { if (phase === 'pick' && selected != null) submit(); else if (phase === 'feedback') next(); }
    }
    document.addEventListener('keydown', keydown);
    function optionGrade(op) { if (op.grade) return op.grade; if (op.ok === true) return 'excellent'; return 'bad'; }
    function renderRound() {
      var r = rounds[idx]; if (!r) return;
      var list = r.options || [];
      host.innerHTML = '<div class="kj-fb kj-fb--duiju">' +
        '<div class="kj-fb-head"><span class="kj-tag">' + esc(t('duijuRound', { n: idx + 1, total: rounds.length })) + '</span>' + (r.basis || r.source ? sourceChips(r.source ? [r.source] : [], 1) : '') + '</div>' +
        '<p class="kj-fb-stem">' + esc(L(r.stem)) + '</p>' + (r.note ? '<p class="kj-fb-note">' + esc(L(r.note)) + '</p>' : '') +
        '<div class="kj-fb-options" role="group">' + list.map(function (op, i) {
          return '<button type="button" class="kj-fb-opt' + (selected === i ? ' is-selected' : '') + '" data-i="' + i + '" aria-pressed="' + (selected === i ? 'true' : 'false') + '"><span class="kj-option-key">' + (i + 1) + '</span><span class="kj-fb-opt-text">' + esc(L(op.text || op.label)) + '</span>' + (selected === i ? '<span class="kj-fb-opt-ok">✓</span>' : '') + '</button>';
        }).join('') + '</div>' +
        '<div class="kj-fb-actions"><button type="button" class="kj-btn kj-btn--primary" data-a="submit"' + (selected == null ? ' disabled' : '') + '>' + esc(t('duijuSubmit')) + '</button></div>' +
        '</div>';
      $all('.kj-fb-opt', host).forEach(function (b) { b.addEventListener('click', function () { selected = parseInt(b.getAttribute('data-i'), 10); renderRound(); }); });
      var sb = $('[data-a="submit"]', host); if (sb) sb.addEventListener('click', function () { if (selected != null) submit(); });
      var first = $('.kj-fb-opt', host); if (first) first.focus();
    }
    function submit() {
      var r = rounds[idx], op = (r.options || [])[selected];
      var grade = optionGrade(op); var score = grade === 'excellent' ? 100 : grade === 'good' ? 70 : 0;
      if (grade === 'bad' && !retried) {
        phase = 'feedback';
        host.innerHTML = '<div class="kj-fb kj-fb--duiju"><div class="kj-fb-feedback is-bad" role="status"><p class="kj-fb-grade">' + esc(t('duijuFail')) + '</p><p>' + esc(L(op.comment || r.explain || '')) + '</p></div>' +
          '<div class="kj-fb-actions"><button type="button" class="kj-btn kj-btn--primary" data-a="retry">' + esc(t('duijuRetry')) + '</button><button type="button" class="kj-btn kj-btn--quiet" data-a="accept">' + esc(lang === 'en' ? 'Accept the miss' : '就这样交卷') + '</button></div></div>';
        $('[data-a="retry"]', host).addEventListener('click', function () { retried = true; selected = null; phase = 'pick'; renderRound(); });
        $('[data-a="accept"]', host).addEventListener('click', function () { results.push({ grade: 'bad', score: 0, retried: true }); next(); });
        return;
      }
      results.push({ grade: grade, score: score, retried: retried });
      if (grade === 'bad') retried = false;
      phase = 'feedback';
      host.innerHTML = '<div class="kj-fb kj-fb--duiju"><div class="kj-fb-feedback ' + (grade === 'bad' ? 'is-bad' : 'is-ok') + '" role="status"><p class="kj-fb-grade">' + esc(grade === 'excellent' ? (lang === 'en' ? 'Well matched (excellent)' : '工对') : grade === 'good' ? (lang === 'en' ? 'Acceptable (broad)' : '宽对') : (lang === 'en' ? 'Failed' : '失对')) + '</p><p>' + esc(L(op.comment || r.explain || '')) + '</p>' + (r.explain ? '<p class="kj-fine">' + esc(L(r.explain)) + '</p>' : '') + '</div>' +
        '<div class="kj-fb-actions"><button type="button" class="kj-btn kj-btn--primary" data-a="next">' + esc(idx >= rounds.length - 1 ? (lang === 'en' ? 'See result' : '看结果') : t('next')) + ' →</button></div></div>';
      $('[data-a="next"]', host).addEventListener('click', function () { next(); });
    }
    function next() {
      idx++;
      selected = null; phase = 'pick'; retried = false;
      if (idx < rounds.length) { renderRound(); return; }
      var passedRounds = results.filter(function (r) { return r.grade !== 'bad'; }).length;
      var passed = passedRounds >= passLine;
      var goodScores = results.filter(function (r) { return r.grade !== 'bad'; }).map(function (r) { return r.score; });
      var duijuScore = passed ? Math.round(goodScores.reduce(function (a, b) { return a + b; }, 0) / Math.max(1, goodScores.length)) : 0;
      var res = { type: 'duiju', passed: passed, success: passed, correct: passedRounds, rounds: rounds.length, score: passedRounds / Math.max(1, rounds.length), duijuScore: duijuScore, roundScores: results.map(function (r) { return r.score; }) };
      host.innerHTML = '<div class="kj-fb kj-fb--duiju"><div class="kj-fb-final ' + (passed ? 'is-ok' : 'is-bad') + '" role="status"><p class="kj-fb-grade">' + esc(passed ? t('duijuPass') : t('duijuFail')) + '</p><p>' + esc(lang === 'en' ? 'Rounds passed: ' + passedRounds + ' / ' + rounds.length : '过 ' + passedRounds + ' / ' + rounds.length + ' 联') + '</p>' + (passed ? '<p class="kj-fine">' + esc(lang === 'en' ? 'Each matched round scored 70–100; the average goes into the entry-gate score.' : '每过一联计 70–100 分；平均分计入入门分。') + '</p>' : '<p class="kj-fine">' + esc(lang === 'en' ? 'Two missed couplets stop the entry test; you can sit it again.' : '失对两联，止步童试；可以再考一次。') + '</p>') + '</div>' +
        '<div class="kj-fb-actions"><button type="button" class="kj-btn kj-btn--primary kj-btn--xl" data-a="done">' + esc(lang === 'en' ? 'Finish' : '结束童试') + ' →</button></div></div>';
      $('[data-a="done"]', host).addEventListener('click', function () { opts.onDone(res); });
    }
    renderRound();
    return { destroy: function () { destroyed = true; document.removeEventListener('keydown', keydown); } };
  };

  /* ---- fallback: poti ---- */
  Games.poti = function (host, opts) {
    var data = opts.data || {}; var blocks = data.blocks || [];
    var ctx = opts.state && opts.state.ctx || 'xiangshi';
    var hintsLeft = (opts.state && opts.state.hints) || 0;
    var messagesLeft = (opts.state && opts.state.messages) || 0;
    var selected = []; var struck = {}; var retriesLeft = 1; var hintsUsed = 0, messagesUsed = 0;
    var phase = 'pick'; var lastResult = null; var destroyed = false;
    function keydown(e) {
      if (destroyed) return;
      if (phase !== 'pick') { if (e.key === 'Enter') { var b = $('[data-a="' + (retriesLeft > 0 ? 'retry' : 'done') + '"]', host) || $('[data-a="done"]', host); if (b) b.click(); } return; }
      if (e.key >= '1' && e.key <= '6') { var i = parseInt(e.key, 10) - 1; var b = blocks[i]; if (b && !struck[b.id]) toggle(b.id); }
      else if (e.key === 'Enter') { if (selected.length === 2) submit(); }
    }
    document.addEventListener('keydown', keydown);
    function toggle(id) {
      if (struck[id]) return;
      var i = selected.indexOf(id);
      if (i >= 0) selected.splice(i, 1);
      else if (selected.length < 2) selected.push(id);
      render();
    }
    function render() {
      var note = data.note ? L(data.note) : '';
      var slotHTML = '<div class="kj-poti-slots"><span class="kj-poti-slot"><b>' + esc(t('potiSlot1')) + '</b> ' + esc(selected[0] ? L(blocks.filter(function (b) { return b.id === selected[0]; })[0].text) : '—') + '</span><span class="kj-poti-slot"><b>' + esc(t('potiSlot2')) + '</b> ' + esc(selected[1] ? L(blocks.filter(function (b) { return b.id === selected[1]; })[0].text) : '—') + '</span></div>';
      host.innerHTML = '<div class="kj-fb kj-fb--poti">' +
        '<div class="kj-fb-head"><span class="kj-tag">' + esc(t('potiPick')) + '</span>' + (data.source || (data.evidence && data.evidence.refs) ? sourceChips(data.source ? [data.source] : (data.evidence && data.evidence.refs || []), 2) : '') + '</div>' +
        '<div class="kj-poti-prompt"><p class="kj-poti-q">' + esc(L(data.prompt || '')) + '</p>' + (note ? '<p class="kj-poti-note"><b>' + esc(t('potiNote')) + '</b> ' + esc(note) + '</p>' : '') + '</div>' +
        slotHTML +
        '<div class="kj-poti-blocks" role="group" aria-label="' + esc(t('potiPick')) + '">' + blocks.map(function (b, i) {
          var isStruck = !!struck[b.id];
          var sel = selected.indexOf(b.id) >= 0;
          return '<button type="button" class="kj-poti-block' + (sel ? ' is-selected' : '') + (isStruck ? ' is-struck' : '') + '" data-id="' + esc(b.id) + '" aria-pressed="' + (sel ? 'true' : 'false') + '"' + (isStruck ? ' disabled' : '') + '><span class="kj-option-key">' + (i + 1) + '</span><span>' + esc(L(b.text)) + '</span>' + (isStruck ? '<span class="kj-struck-tag">' + esc(t('potiStruck')) + '</span>' : '') + '</button>';
        }).join('') + '</div>' +
        '<div class="kj-poti-tools">' +
        '<button type="button" class="kj-btn kj-btn--quiet kj-btn--sm" data-a="hint"' + (hintsLeft <= 0 ? ' disabled' : '') + '>' + esc(t('potiHint')) + ' (' + hintsLeft + ')</button>' +
        '<button type="button" class="kj-btn kj-btn--quiet kj-btn--sm" data-a="msg"' + (messagesLeft <= 0 ? ' disabled' : '') + '>' + esc(t('potiMessage')) + ' (' + messagesLeft + ')</button>' +
        '</div>' +
        '<div class="kj-fb-actions"><button type="button" class="kj-btn kj-btn--primary" data-a="submit"' + (selected.length !== 2 ? ' disabled' : '') + '>' + esc(t('potiSubmit')) + ' (' + selected.length + '/2)</button></div>' +
        '</div>';
      $all('.kj-poti-block', host).forEach(function (b) { b.addEventListener('click', function () { toggle(b.getAttribute('data-id')); }); });
      var sb = $('[data-a="submit"]', host); if (sb) sb.addEventListener('click', submit);
      var hb = $('[data-a="hint"]', host); if (hb) hb.addEventListener('click', useHint);
      var mb = $('[data-a="msg"]', host); if (mb) mb.addEventListener('click', useMsg);
    }
    function strikeBad() {
      for (var i = 0; i < blocks.length; i++) { var b = blocks[i]; if (b.tier === 'bad' && !struck[b.id]) { struck[b.id] = true; selected = selected.filter(function (x) { return x !== b.id; }); return true; } }
      return false;
    }
    function useHint() { if (hintsLeft <= 0) return; if (strikeBad()) { hintsLeft--; hintsUsed = 1; if (window.KJA) KJA.sfx('tap'); render(); toast(t('potiHintUsed')); } }
    function useMsg() { if (messagesLeft <= 0) return; if (strikeBad()) { messagesLeft--; messagesUsed = 1; if (window.KJA) KJA.sfx('tap'); render(); toast(t('potiMsgUsed')); } }
    function submit() {
      if (selected.length !== 2) return;
      var chosen = selected.map(function (id) { return blocks.filter(function (b) { return b.id === id; })[0]; });
      var tiers = chosen.map(function (b) { return b.tier; });
      var grade = tiers.every(function (x) { return x === 'best'; }) ? 'good' : (tiers.indexOf('bad') < 0 && tiers.indexOf('best') >= 0 ? 'fair' : 'poor');
      lastResult = { grade: grade, success: grade !== 'poor', score: grade === 'good' ? 1 : grade === 'fair' ? 0.65 : 0.3, quality: grade === 'good' ? 9 : grade === 'fair' ? 6 : 2, presence: grade === 'good' ? 14 : grade === 'fair' ? 8 : 2, hintsUsed: hintsUsed, messagesUsed: messagesUsed };
      phase = 'feedback';
      var fbKey = grade === 'good' ? 'upper' : grade === 'fair' ? 'middle' : 'lower';
      var fbText = (data.feedback && data.feedback[fbKey]) ? L(data.feedback[fbKey]) : '';
      host.innerHTML = '<div class="kj-fb kj-fb--poti"><div class="kj-fb-feedback ' + (grade === 'poor' ? 'is-bad' : 'is-ok') + '" role="status">' +
        '<p class="kj-fb-grade">' + esc(t('potiGrade') + '：') + (grade === 'good' ? t('potiGradeUpper') : grade === 'fair' ? t('potiGradeMiddle') : t('potiGradeLower')) + ' · ' + esc(t('potiTheme')) + ' ' + (grade === 'good' ? 100 : grade === 'fair' ? 65 : 30) + '</p>' +
        '<p class="kj-fb-chosen">' + esc(chosen.map(function (b) { return L(b.text); }).join(' ／ ')) + '</p>' +
        '<p>' + esc(fbText) + '</p>' +
        (chosen.filter(function (b) { return b.why; }).length ? '<p class="kj-fine"><b>' + esc(lang === 'en' ? 'Why: ' : '为什么：') + '</b>' + esc(chosen.filter(function (b) { return b.why; }).map(function (b) { return L(b.why); }).join(' ')) + '</p>' : '') +
        '</div>' +
        '<div class="kj-fb-actions">' + (retriesLeft > 0 ? '<button type="button" class="kj-btn kj-btn--secondary" data-a="retry">' + esc(t('potiRetry')) + '</button>' : '') + '<button type="button" class="kj-btn kj-btn--primary" data-a="done">' + esc(lang === 'en' ? 'Continue' : '继续') + ' →</button></div></div>';
      var rb = $('[data-a="retry"]', host); if (rb) rb.addEventListener('click', function () { retriesLeft--; selected = []; phase = 'pick'; render(); });
      var db = $('[data-a="done"]', host); if (db) db.addEventListener('click', function () { opts.onDone(lastResult); });
      var focusB = $('[data-a="done"]', host); if (focusB) focusB.focus();
    }
    render();
    return { destroy: function () { destroyed = true; document.removeEventListener('keydown', keydown); } };
  };

  /* ---- fallback: write ---- */
  Games.write = function (host, opts) {
    var st = opts.state || {};
    var ideas = st.ideas || 0, sick = !!st.sick, candleOut = !!st.candleOut, assistDefault = !!st.assist;
    var stance = 'gong'; var withIdea = ideas > 0; var assist = assistDefault || (settings.timingGames === false);
    var phase = 'prepare'; var destroyed = false;
    var beats = 0, beatIdx = 0, steady = 0, good = 0, miss = 0, raf = 0, beatStart = 0, beatDur = 1800, beatActive = false, beatDone = false, lastTs = 0, markerP = 0;
    var barEl = null, markerEl = null;
    function cleanup() { destroyed = true; if (raf) cancelAnimationFrame(raf); document.removeEventListener('keydown', keydown); clearTimers(); }
    function keydown(e) {
      if (destroyed) return;
      if (phase === 'prepare') {
        if (e.key === '1') { stance = 'gong'; renderPrepare(); }
        else if (e.key === '2') { stance = 'xing'; renderPrepare(); }
        else if (e.key === 'Enter') { e.preventDefault(); start(); }
        else if (e.key === 'Escape') { if (opts.onCancel) opts.onCancel(); }
        return;
      }
      if (phase === 'beats') {
        if (e.code === 'Space' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); strike(); }
        return;
      }
      if (phase === 'result') { if (e.key === 'Enter') { var b = $('[data-a="done"]', host); if (b) b.click(); } }
    }
    document.addEventListener('keydown', keydown);
    function renderPrepare() {
      host.innerHTML = '<div class="kj-fb kj-fb--write">' +
        '<div class="kj-fb-head"><span class="kj-tag">' + esc(t('writeTitle')) + '</span><span class="kj-fine">' + esc(lang === 'en' ? 'Base progress 8–15; stability 0–100' : '基础进度 8–15；稳定 0–100') + '</span></div>' +
        '<p class="kj-lead">' + esc(t('writeLead')) + '</p>' +
        '<div class="kj-write-stances" role="radiogroup" aria-label="' + esc(t('writeTitle')) + '">' +
        '<button type="button" class="kj-stance' + (stance === 'gong' ? ' is-selected' : '') + '" data-stance="gong" role="radio" aria-checked="' + (stance === 'gong') + '"><b>' + esc(t('writeStanceGong')) + '</b><span>' + esc(t('writeStanceGongDesc')) + '</span></button>' +
        '<button type="button" class="kj-stance' + (stance === 'xing' ? ' is-selected' : '') + '" data-stance="xing" role="radio" aria-checked="' + (stance === 'xing') + '"><b>' + esc(t('writeStanceXing')) + '</b><span>' + esc(t('writeStanceXingDesc')) + '</span></button>' +
        '</div>' +
        '<div class="kj-write-opts">' +
        (ideas > 0 ? '<label class="kj-check"><input type="checkbox" id="kj-idea" ' + (withIdea ? 'checked' : '') + '><span>' + esc(t('writeWithIdea')) + '</span></label>' : '<p class="kj-fine">' + esc(t('writeNoIdea')) + '</p>') +
        '<label class="kj-check"><input type="checkbox" id="kj-assist" ' + (assist ? 'checked' : '') + '><span>' + esc(t('writeAssist')) + ' — ' + esc(t('writeAssistDesc')) + '</span></label>' +
        '</div>' +
        '<p class="kj-fine">' + (sick ? esc(t('sickNote')) + ' · ' : '') + (candleOut ? esc(t('candleOutNote')) + ' · ' : '') + esc(t('writeTapHint')) + '</p>' +
        '<div class="kj-fb-actions">' + (opts.onCancel ? '<button type="button" class="kj-btn kj-btn--quiet" data-a="cancel">' + esc(t('writeReconsider')) + '</button>' : '') + '<button type="button" class="kj-btn kj-btn--primary kj-btn--xl" data-a="start" id="kj-continue">' + esc(t('writeStart')) + ' <span class="kj-arr" aria-hidden="true">→</span></button></div>' +
        '</div>';
      $all('[data-stance]', host).forEach(function (b) { b.addEventListener('click', function () { stance = b.getAttribute('data-stance'); renderPrepare(); }); });
      var ideaEl = $('#kj-idea'); if (ideaEl) ideaEl.addEventListener('change', function () { withIdea = ideaEl.checked; });
      var assistEl = $('#kj-assist'); if (assistEl) assistEl.addEventListener('change', function () { assist = assistEl.checked; });
      var cancel = $('[data-a="cancel"]', host); if (cancel) cancel.addEventListener('click', function () { if (opts.onCancel) opts.onCancel(); });
      var startBtn = $('[data-a="start"]', host); if (startBtn) startBtn.addEventListener('click', start);
    }
    function start() {
      if (phase !== 'prepare') return;
      ideas = Math.max(0, ideas); withIdea = ideas > 0 && withIdea;
      var baseProg = stance === 'gong' ? 8 : 11;
      var baseStab;
      if (assist) {
        baseStab = stance === 'gong' ? 85 : 76;
        var xingPen = stance === 'xing' ? 6 : 0;
        var progA = (stance === 'gong' ? 10 : 13) + (withIdea ? 2 : 0);
        var stabA = Math.max(0, baseStab - xingPen - (sick ? 10 : 0) - (candleOut ? 15 : 0));
        var wsA = Math.min(100, stabA + (withIdea ? 6 : 0));
        finish({ stability: stabA, progress: progA, ideasUsed: withIdea ? 1 : 0, stance: stance, writeScore: wsA, sickPenalty: sick, candlePenalty: candleOut });
        return;
      }
      beats = stance === 'gong' ? 4 : 5; beatDur = stance === 'gong' ? 1800 : 1400;
      beatIdx = 0; steady = 0; good = 0; miss = 0; phase = 'beats';
      renderBeats();
      startBeat();
    }
    function renderBeats() {
      host.innerHTML = '<div class="kj-fb kj-fb--write"><div class="kj-fb-head"><span class="kj-tag">' + esc(t('writeBeat', { n: Math.min(beatIdx + 1, beats), total: beats })) + '</span><span class="kj-fine">' + esc(stance === 'gong' ? t('writeStanceGong') : t('writeStanceXing')) + (withIdea ? ' · ' + esc(t('writeWithIdea')) : '') + '</span></div>' +
        '<div class="kj-write-bar" id="kj-wbar" role="button" tabindex="0" aria-label="' + esc(t('writePress')) + '"><span class="kj-zone kj-zone--good"></span><span class="kj-zone kj-zone--steady"></span><span class="kj-marker" id="kj-marker"></span></div>' +
        '<p class="kj-write-hint" id="kj-whint">' + esc(t('writePress')) + '</p>' +
        '<div class="kj-write-feedback" id="kj-wfeed" aria-live="polite"></div>' +
        '<p class="kj-fine">' + (sick ? esc(t('sickNote')) + ' · ' : '') + (candleOut ? esc(t('writeCandlePenalty')) + ' · ' : '') + esc(t('writeTapHint')) + '</p>' +
        '</div>';
      barEl = $('#kj-wbar'); markerEl = $('#kj-marker');
      if (barEl) { barEl.addEventListener('click', strike); barEl.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); strike(); } }); }
    }
    function startBeat() {
      if (destroyed) return;
      beatActive = true; beatDone = false; beatStart = 0; lastTs = 0; markerP = 0;
      if (markerEl) markerEl.style.left = '0%';
      var wf = $('#kj-wfeed'); if (wf) wf.innerHTML = '';
      raf = requestAnimationFrame(tick);
    }
    function tick(ts) {
      if (destroyed || !beatActive) return;
      if (!beatStart) beatStart = ts;
      var p = Math.min(1, (ts - beatStart) / beatDur);
      markerP = p;
      if (markerEl) markerEl.style.left = (p * 100) + '%';
      if (p >= 1) { beatActive = false; judge(1.2, true); return; }
      raf = requestAnimationFrame(tick);
    }
    function strike() {
      if (phase !== 'beats' || !beatActive) return;
      var p = markerP; beatActive = false; if (raf) cancelAnimationFrame(raf);
      judge(p, false);
    }
    function judge(p, autoMiss) {
      if (beatDone) return; beatDone = true;
      var steadyZone = stance === 'gong' ? 0.225 : 0.19, goodZone = stance === 'gong' ? 0.40 : 0.38;
      var d = Math.abs(p - 0.5);
      var kind = autoMiss ? 'miss' : d <= steadyZone ? 'steady' : d <= goodZone ? 'good' : 'miss';
      if (kind === 'steady') steady++; else if (kind === 'good') good++; else miss++;
      if (window.KJA) KJA.sfx(kind === 'steady' ? 'steady' : kind === 'good' ? 'good' : 'miss');
      var wf = $('#kj-wfeed');
      if (wf) wf.innerHTML = '<span class="kj-judge kj-judge--' + kind + '">' + esc(kind === 'steady' ? t('writeSteady') : kind === 'good' ? t('writeGood') : t('writeMiss')) + '</span>';
      setTimeout(function () {
        if (destroyed || phase !== 'beats') return;
        beatIdx++;
        if (beatIdx >= beats) { finishBeats(); return; }
        renderBeats(); startBeat();
      }, 420);
    }
    function finishBeats() {
      var baseProg = stance === 'gong' ? 8 : 11;
      var stability = Math.round(100 * (2 * steady + good) / (2 * beats));
      stability = Math.max(0, Math.min(100, stability - (stance === 'xing' ? 6 : 0) - (sick ? 10 : 0) - (candleOut ? 15 : 0)));
      var progress = baseProg + Math.round(2 * steady / beats) + (withIdea ? 2 : 0);
      var writeScore = Math.min(100, stability + (withIdea ? 6 : 0));
      finish({ stability: stability, progress: progress, ideasUsed: withIdea ? 1 : 0, stance: stance, writeScore: writeScore, sickPenalty: sick, candlePenalty: candleOut, steady: steady, good: good, miss: miss, beats: beats });
    }
    function finish(r) {
      phase = 'result';
      var stTxt = r.stability != null ? r.stability : 0;
      host.innerHTML = '<div class="kj-fb kj-fb--write"><div class="kj-fb-feedback is-ok" role="status"><p class="kj-fb-grade">' + esc(t('writeResult')) + '</p>' +
        (r.beats ? '<p class="kj-write-counts">' + esc(t('writeSteady')) + ' ' + r.steady + ' · ' + esc(t('writeGood')) + ' ' + r.good + ' · ' + esc(t('writeMiss')) + ' ' + r.miss + '</p>' : '<p class="kj-fine">' + esc(t('writeAssist')) + '</p>') +
        '<div class="kj-write-res-grid"><span>' + esc(t('writeStability')) + ' <b>' + r.stability + '</b></span><span>' + esc(t('writeProgress')) + ' <b>+' + r.progress + '</b></span><span>' + esc(t('writeQuality')) + ' <b>' + r.writeScore + '</b></span>' + (r.ideasUsed ? '<span>' + esc(t('writeIdeaUsed')) + '</span>' : '') + '</div>' +
        (sick ? '<p class="kj-fine kj-neg">' + esc(t('writeSickPenalty')) + '</p>' : '') + (candleOut ? '<p class="kj-fine kj-neg">' + esc(t('writeCandlePenalty')) + '</p>' : '') +
        '</div><div class="kj-fb-actions"><button type="button" class="kj-btn kj-btn--primary" data-a="done" id="kj-continue">' + esc(t('writeDone')) + ' →</button></div></div>';
      var db = $('[data-a="done"]', host); if (db) db.addEventListener('click', function () { opts.onDone(r); if (db) db.focus(); });
      var b2 = $('[data-a="done"]', host); if (b2) b2.focus();
    }
    renderPrepare();
    return { destroy: cleanup };
  };

  /* ---- fallback: emergency ---- */
  Games.emergency = function (host, opts) {
    var data = opts.data || {}; var st = opts.state || {};
    var variant = data.variant || st.emergencyVariant || (data.kind === 'rain' ? 'rain' : data.kind === 'candle' ? 'candle' : data.kind === 'patrol' ? 'patrol' : 'rain');
    var assist = !!st.assist;
    var oil = st.items && typeof st.items.oilcloth === 'number' ? st.items.oilcloth : (st.oilPaper || 0);
    var spare = st.items && typeof st.items.spareCandle === 'number' ? st.items.spareCandle : (st.spareCandle || 0);
    var destroyed = false, phase = 'prepare', round = 0, successes = 0, misses = 0, oilUsed = 0, spareUsed = 0, saved = false, candleOut = false;
    var timer1 = null, timer2 = null, raf = 0, roundStart = 0, windowOpen = false, windowLen = 1500;
    var dropPos = 'mid', paperPos = 'mid', blocked = false, dropPositions = [];
    var rnd = window.KJEngine ? E.rngFor(String(st.seed || '1'), 'emg:' + variant + ':' + (st.slot || 'x')) : function () { return 0.5; };
    var positions = ['left', 'mid', 'right'];
    var seq = []; for (var i = 0; i < 3; i++) seq.push(positions[Math.floor(rnd() * 3)]);
    if (seq[0] === seq[1] && seq[1] === seq[2]) seq[2] = seq[2] === 'left' ? 'right' : 'left';
    function cleanup() { destroyed = true; if (timer1) clearTimeout(timer1); if (timer2) clearTimeout(timer2); if (raf) cancelAnimationFrame(raf); clearTimers(); document.removeEventListener('keydown', keydown); }
    function keydown(e) {
      if (destroyed) return;
      if (phase === 'prepare') { if (e.key === 'Enter') { e.preventDefault(); start(); } return; }
      if (phase === 'assist') { if (e.key === '1') chooseAssist(0); else if (e.key === '2') chooseAssist(1); else if (e.key === '3') chooseAssist(2); return; }
      if (phase === 'round') {
        if (variant === 'rain') {
          if (e.key === 'ArrowLeft' || e.key === '1') { paperPos = 'left'; renderRound(); }
          else if (e.key === 'ArrowRight' || e.key === '3') { paperPos = 'right'; renderRound(); }
          else if (e.key === 'ArrowDown' || e.key === '2') { paperPos = 'mid'; renderRound(); }
          else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); useOil(); }
        } else {
          if (e.code === 'Space' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); act(); }
        }
      }
      if (phase === 'result') { if (e.key === 'Enter') { var b = $('[data-a="done"]', host); if (b) b.click(); } }
    }
    document.addEventListener('keydown', keydown);
    function title() { return variant === 'rain' ? t('emgRainTitle') : variant === 'patrol' ? t('emgPatrolTitle') : t('emgCandleTitle'); }
    function lead() { return variant === 'rain' ? t('emgRainLead') : variant === 'patrol' ? t('emgPatrolLead') : t('emgCandleLead'); }
    function renderPrepare() {
      host.innerHTML = '<div class="kj-fb kj-fb--emg"><div class="kj-fb-head"><span class="kj-tag">' + esc(t('eventEmergency') + ' · ' + title()) + '</span><span class="kj-fine">' + esc(lang === 'en' ? '3 rounds · each 1.4–1.6 s · forgiving' : '3 轮 · 每轮 1.4–1.6 秒 · 可挽回') + '</span></div>' +
        '<p class="kj-lead">' + esc(lead()) + '</p>' +
        (assist ? '' : '<div class="kj-emg-rules"><p>' + esc(variant === 'rain' ? (lang === 'en' ? '← / → or tap a zone to move the paper; Space/Enter or “oil paper” catches the drop.' : '← / → 或点选区移动卷子；Space/Enter 或“用油纸”挡住这一滴。') : variant === 'patrol' ? (lang === 'en' ? 'When the patrol is “coming/passing,” press Space/Enter or the button to sit upright.' : '“巡场将至/经过”时按 Space/Enter 或按钮停笔端坐。') : (lang === 'en' ? 'When a gust rises, press Space/Enter or the button to shield the flame.' : '“风起”时按 Space/Enter 或按钮挡风。')) + '</p></div>') +
        '<label class="kj-check"><input type="checkbox" id="kj-emg-assist" ' + (assist ? 'checked' : '') + '><span>' + esc(t('emgAssist')) + '（' + esc(t('writeAssist')) + '）</span></label>' +
        '<div class="kj-fb-actions"><button type="button" class="kj-btn kj-btn--primary kj-btn--xl" data-a="start" id="kj-continue">' + esc(lang === 'en' ? 'Begin' : '开始应对') + ' →</button></div></div>';
      var c = $('#kj-emg-assist'); if (c) c.addEventListener('change', function () { assist = c.checked; renderPrepare(); });
      var b = $('[data-a="start"]', host); if (b) b.addEventListener('click', start);
    }
    function start() {
      if (assist) { phase = 'assist'; renderAssist(); return; }
      phase = 'round'; round = 0; successes = 0; misses = 0; oilUsed = 0; spareUsed = 0; saved = false; candleOut = false; paperPos = 'mid'; blocked = false; dropPos = seq[0];
      renderRound(); beginRound();
    }
    function renderAssist() {
      var labels = variant === 'rain' ? t('emgAssistRain') : variant === 'patrol' ? t('emgAssistPatrol') : t('emgAssistCandle');
      var arr = labels && labels.zh ? (lang === 'en' ? labels.en : labels.zh) : labels;
      if (!Array.isArray(arr)) arr = [String(arr)];
      host.innerHTML = '<div class="kj-fb kj-fb--emg"><div class="kj-fb-head"><span class="kj-tag">' + esc(t('emgAssist')) + '</span></div><p class="kj-lead">' + esc(lead()) + '</p>' +
        '<div class="kj-assist-options">' + arr.map(function (lab, i) { return '<button type="button" class="kj-assist-opt" data-a="assist" data-i="' + i + '"><span class="kj-option-key">' + (i + 1) + '</span><span>' + esc(lab) + '</span></button>'; }).join('') + '</div>' +
        '<p class="kj-fine">' + esc(lang === 'en' ? 'Assist: choose one outcome; no reaction needed. Matches the average player, not a bonus.' : '辅助模式：三选一直接结算，不依赖反应；与普通玩家平均水平相当，不占优。') + '</p></div>';
      $all('[data-a="assist"]', host).forEach(function (b) { b.addEventListener('click', function () { chooseAssist(parseInt(b.getAttribute('data-i'), 10)); }); });
    }
    function chooseAssist(i) {
      if (variant === 'rain') {
        if (i === 1 && oil > 0) { oilUsed = 1; finishWith({ successes: 3, points: 100 }); }
        else if (i === 0) finishWith({ successes: 3, points: 100 });
        else if (i === 1) finishWith({ successes: 2, points: 70 });
        else finishWith({ successes: 1, points: 40 });
      } else if (variant === 'patrol') {
        if (i === 0) finishWith({ successes: 3, points: 100 });
        else if (i === 1) finishWith({ successes: 2, points: 70 });
        else finishWith({ successes: 1, points: 40 });
      } else {
        if (i === 0) finishWith({ successes: 3, points: 100 });
        else if (i === 1) {
          if (spare > 0) { spareUsed = 1; saved = true; finishWith({ successes: 2, points: 70 }); }
          else finishWith({ successes: 1, points: 40 });
        } else finishWith({ successes: 0, points: 0 });
      }
    }
    function note(msg) { var el = $('#kj-emg-msg'); if (el) el.textContent = msg; }
    function renderRound() {
      if (variant === 'rain') {
        host.innerHTML = '<div class="kj-fb kj-fb--emg"><div class="kj-fb-head"><span class="kj-tag">' + esc(t('emgRainDrop', { n: Math.min(round + 1, 3) })) + '</span><span class="kj-fine">' + esc(lang === 'en' ? 'Move the paper clear of the falling drop' : '在雨滴落下前把卷移开') + '</span></div>' +
          '<div class="kj-rain-scene"><div class="kj-rain-zones">' + ['left', 'mid', 'right'].map(function (p) {
            var isDrop = dropPos === p, isPaper = paperPos === p;
            return '<button type="button" class="kj-zone-btn' + (isDrop ? ' is-drop' : '') + (isPaper ? ' is-paper' : '') + '" data-zone="' + p + '"><span class="kj-zone-label">' + esc(p === 'left' ? t('emgRainLeft') : p === 'mid' ? t('emgRainMid') : t('emgRainRight')) + '</span>' + (isDrop ? '<span class="kj-drop" aria-hidden="true">💧</span>' : '') + (isPaper ? '<span class="kj-paper-token">' + esc(lang === 'en' ? 'PAPER' : '卷') + '</span>' : '') + '</button>';
          }).join('') + '</div>' +
          '<div class="kj-emg-timer"><i id="kj-emg-bar"></i></div>' +
          '<p class="kj-emg-msg" id="kj-emg-msg" aria-live="polite">' + esc(dropPos === paperPos ? (lang === 'en' ? 'The paper is under the leak! Move it (←/→).' : '卷正在漏水处！快移开（←/→）。') : (lang === 'en' ? 'The paper is clear.' : '卷已避开落点。')) + '</p>' +
          '<div class="kj-fb-actions"><button type="button" class="kj-btn kj-btn--secondary" data-a="oil"' + (oil > 0 && !blocked ? '' : ' disabled') + '>' + esc(t('emgRainOil', { n: Math.max(0, oil) })) + '</button></div></div></div>';
        $all('.kj-zone-btn', host).forEach(function (b) { b.addEventListener('click', function () { paperPos = b.getAttribute('data-zone'); renderRound(); }); });
        var ob = $('[data-a="oil"]', host); if (ob) ob.addEventListener('click', useOil);
      } else if (variant === 'patrol') {
        host.innerHTML = '<div class="kj-fb kj-fb--emg"><div class="kj-fb-head"><span class="kj-tag">' + esc(t('emgPatrolTimes', { n: Math.min(round + 1, 3) })) + '</span></div>' +
          '<div class="kj-patrol-scene"><p class="kj-emg-big" id="kj-emg-big">' + esc(round === 0 ? (lang === 'en' ? 'Listen for footsteps…' : '听脚步声…') : '') + '</p><div class="kj-emg-timer"><i id="kj-emg-bar"></i></div>' +
          '<button type="button" class="kj-btn kj-btn--primary kj-btn--xl kj-patrol-btn" data-a="act">' + esc(t('emgPatrolBtn')) + ' <small>Space / Enter</small></button>' +
          '<p class="kj-emg-msg" id="kj-emg-msg" aria-live="polite"></p></div></div>';
        var ab = $('[data-a="act"]', host); if (ab) ab.addEventListener('click', act);
      } else {
        host.innerHTML = '<div class="kj-fb kj-fb--emg"><div class="kj-fb-head"><span class="kj-tag">' + esc(t('emgCandleWind', { n: Math.min(round + 1, 3) })) + '</span></div>' +
          '<div class="kj-candle-scene"><div class="kj-candle-flame" id="kj-emg-flame" aria-hidden="true"><span></span></div><p class="kj-emg-big" id="kj-emg-big">' + esc(lang === 'en' ? 'Quiet…' : '风还没起…') + '</p><div class="kj-emg-timer"><i id="kj-emg-bar"></i></div>' +
          '<button type="button" class="kj-btn kj-btn--primary kj-btn--xl kj-patrol-btn" data-a="act">' + esc(lang === 'en' ? 'Shield the flame' : '挡风') + ' <small>Space / Enter</small></button>' +
          '<p class="kj-emg-msg" id="kj-emg-msg" aria-live="polite"></p></div></div>';
        var cb = $('[data-a="act"]', host); if (cb) cb.addEventListener('click', act);
      }
    }
    function useOil() {
      if (variant !== 'rain' || phase !== 'round' || blocked || oil <= 0) return;
      blocked = true; oilUsed = 1;
      note(t('emgRainBlocked'));
      windowOpen = true;
    }
    function setBar(pct) { var b = $('#kj-emg-bar'); if (b) b.style.width = Math.max(0, Math.min(100, pct)) + '%'; }
    function beginRound() {
      if (destroyed) return;
      windowOpen = false; blocked = false;
      if (variant === 'rain') {
        dropPos = seq[round] || 'mid'; paperPos = 'mid';
        renderRound();
        roundStart = Date.now(); windowLen = 1600;
        var t0 = Date.now();
        (function loop() {
          if (destroyed || phase !== 'round') return;
          var el = Date.now() - t0, p = el / windowLen; setBar(100 - p * 100);
          if (p >= 1) { resolveRound(blocked || paperPos !== dropPos, 'rain'); return; }
          raf = requestAnimationFrame(loop);
        })();
      } else if (variant === 'patrol') {
        renderRound();
        windowLen = 3200; roundStart = Date.now();
        var t1 = Date.now();
        (function loopP() {
          if (destroyed || phase !== 'round') return;
          var el = Date.now() - t1; var p = el / windowLen; setBar(p * 100);
          var big = $('#kj-emg-big');
          if (p < 0.32) { windowOpen = false; if (big) big.textContent = t('emgPatrolComing'); }
          else if (p < 0.85) { windowOpen = true; if (big) big.textContent = t('emgPatrolPass'); }
          else { windowOpen = false; if (big) big.textContent = '…'; }
          if (p >= 1) { resolveRound(false, 'patrol'); return; }
          raf = requestAnimationFrame(loopP);
        })();
      } else {
        renderRound();
        windowLen = 2400; roundStart = Date.now();
        var t2 = Date.now(); var windOpen = false;
        (function loopC() {
          if (destroyed || phase !== 'round') return;
          var el = Date.now() - t2; var p = el / windowLen; setBar(p * 100);
          var big = $('#kj-emg-big');
          if (p >= 0.34 && !windOpen) { windOpen = true; windowOpen = true; if (big) big.textContent = t('emgCandleGust'); var fl = $('#kj-emg-flame'); if (fl) fl.classList.add('is-gust'); }
          if (p >= 0.34 + 0.52) { windowOpen = false; }
          if (p >= 1) { resolveRound(false, 'candle'); return; }
          raf = requestAnimationFrame(loopC);
        })();
      }
    }
    function act() {
      if (phase !== 'round') return;
      if (variant === 'rain') { useOil(); return; }
      if (windowOpen) { windowOpen = false; resolveRound(true, variant); }
      else { note(variant === 'patrol' ? (lang === 'en' ? 'Too early—wait for the patrol.' : '太早了——等巡场走近。') : (lang === 'en' ? 'No gust yet.' : '风还没起。')); }
    }
    function resolveRound(ok, v) {
      if (destroyed) return;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      windowOpen = false;
      if (ok) successes++; else misses++;
      if (v === 'rain' && !ok) { /* neat penalty applied later from misses */ }
      var msg = v === 'rain' ? (ok ? (blocked ? t('emgRainBlocked') : t('emgRainSafe')) : t('emgRainHit')) : v === 'patrol' ? (ok ? t('emgPatrolOk') : t('emgPatrolFail')) : (ok ? t('emgCandleOk') : t('emgCandleFail'));
      note(msg);
      if (window.KJA) KJA.sfx(v === 'rain' ? 'raindrop' : v === 'patrol' ? 'patrol' : 'candle');
      phase = 'between';
      timer1 = setTimeout(function () {
        if (destroyed) return;
        round++;
        if (round >= 3) {
          if (v === 'candle') {
            var pts = [0, 40, 70, 100][successes];
            if (misses >= 2) {
              if (spare > 0) { spareUsed = 1; saved = true; finishWith({ successes: successes, points: 70 }); return; }
              candleOut = true; finishWith({ successes: successes, points: pts });
              return;
            }
            finishWith({ successes: successes, points: pts });
            return;
          }
          finishWith({ successes: successes, points: [0, 40, 70, 100][successes] });
          return;
        }
        phase = 'round'; renderRound(); beginRound();
      }, 800);
    }
    function finishWith(o) {
      if (destroyed) return;
      phase = 'result';
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      var points = o.points != null ? o.points : [0, 40, 70, 100][successes];
      var res = { type: 'emergency', variant: variant, success: points >= 70, score: points / 100, points: points, saved: saved, candleOut: candleOut, oilclothUsed: oilUsed, spareUsed: spareUsed, penalty: {}, bonus: {}, detail: { variant: variant, successes: o.successes != null ? o.successes : successes } };
      if (variant === 'rain') { res.penalty = { neat: -8 * misses }; }
      else if (variant === 'patrol') { res.penalty = { mind: -5 * misses, neat: -4 * misses }; if (misses === 0) res.bonus = { mind: 2 }; }
      else { if (candleOut) res.penalty = { mind: -3 }; }
      host.innerHTML = '<div class="kj-fb kj-fb--emg"><div class="kj-fb-feedback ' + (points >= 70 ? 'is-ok' : 'is-bad') + '" role="status"><p class="kj-fb-grade">' + esc(t('emgResult')) + ' · ' + points + '/100</p>' +
        '<p>' + esc(variant === 'rain' ? t('emgHeld', { n: o.successes }) : variant === 'patrol' ? t('emgHeld', { n: o.successes }) : (candleOut ? t('emgCandleOut') : saved ? t('emgCandleSaved') : t('emgHeld', { n: o.successes }))) + '</p>' +
        '<div class="kj-fxrow">' + (res.penalty.neat ? '<span class="kj-chip neg">' + esc(t('statNeat')) + ' ' + res.penalty.neat + '</span>' : '') + (res.penalty.mind && variant !== 'candle' ? '<span class="kj-chip neg">' + esc(t('statMind')) + ' ' + res.penalty.mind + '</span>' : '') + (res.bonus.mind ? '<span class="kj-chip pos">' + esc(t('statMind')) + ' +' + res.bonus.mind + '</span>' : '') + (oilUsed ? '<span class="kj-chip neg">' + esc(t('statOil')) + ' −1</span>' : '') + (spareUsed ? '<span class="kj-chip neg">' + esc(t('statCandle')) + ' −1</span>' : '') + '</div>' +
        '</div><div class="kj-fb-actions"><button type="button" class="kj-btn kj-btn--primary" data-a="done" id="kj-continue">' + esc(t('emgContinue')) + ' →</button></div></div>';
      var db = $('[data-a="done"]', host); if (db) db.addEventListener('click', function () { opts.onDone(res); });
      var fb = $('[data-a="done"]', host); if (fb) fb.focus();
    }
    renderPrepare();
    return { destroy: cleanup };
  };

  /* ---- fallback: taboo ---- */
  Games.taboo = function (host, opts) {
    var data = opts.data || {};
    var cands = data.candidates || [];
    var messagesLeft = (opts.state && opts.state.messages) || 0;
    var selected = {}; var messagesUsed = 0; var phase = 'pick'; var destroyed = false;
    function keydown(e) {
      if (destroyed) return;
      if (phase === 'pick' && e.key === 'Enter') { submit(); return; }
      if (phase === 'feedback' && e.key === 'Enter') { var b = $('[data-a="done"]', host); if (b) b.click(); }
    }
    document.addEventListener('keydown', keydown);
    function selectedCount() { return Object.keys(selected).filter(function (k) { return selected[k]; }).length; }
    function toggle(key) {
      if (phase !== 'pick') return;
      if (selected[key]) { delete selected[key]; }
      else { if (selectedCount() >= 3) { toast(t('tabooMax')); return; } selected[key] = true; }
      render(); 
    }
    function render() {
      var text = data.text || [];
      var linesHTML = text.map(function (ln, li) {
        var segs = ln.segments || [{ t: '', mark: 'none' }];
        return '<p class="kj-taboo-line"><span class="kj-taboo-ln">' + (li + 1) + '</span>' + segs.map(function (seg) {
          if (seg.mark === 'real' || seg.mark === 'decoy') {
            var key = li + ':' + segs.indexOf(seg);
            var on = !!selected[key];
            return '<button type="button" class="kj-taboo-seg' + (on ? ' is-marked' : '') + '" data-key="' + key + '" aria-pressed="' + on + '">' + esc(seg.t) + '</button>';
          }
          return '<span class="kj-taboo-plain">' + esc(seg.t) + '</span>';
        }).join('') + '</p>';
      }).join('');
      var assistHint = data.assistHint ? L(data.assistHint) : (data.kind === 'format' ? (lang === 'en' ? 'This round checks format: miswritten prompt, overrunning lines, blots, blanks, unmarked corrections.' : '本轮检查格式：题目误写、越幅、污卷、漏写留白、涂改未注明。') : '');
      host.innerHTML = '<div class="kj-fb kj-fb--taboo">' +
        '<div class="kj-fb-head"><span class="kj-tag">' + esc(t('tabooHint')) + '</span><span class="kj-fine">' + esc(t('tabooMarked', { n: selectedCount() })) + '</span></div>' +
        '<p class="kj-lead">' + esc(L(data.instruction || data.prompt || t('tabooHint'))) + '</p>' +
        (assistHint ? '<p class="kj-taboo-assist"><b>' + esc(t('tabooCheck')) + '：</b>' + esc(assistHint) + '</p>' : '') +
        '<div class="kj-taboo-sheet paper-card">' + linesHTML + '</div>' +
        '<div class="kj-taboo-tools">' +
        '<button type="button" class="kj-btn kj-btn--quiet kj-btn--sm" data-a="msg"' + (messagesLeft <= 0 || phase !== 'pick' ? ' disabled' : '') + '>' + esc(t('tabooMsg')) + ' (' + messagesLeft + ')</button>' +
        '</div>' +
        '<div class="kj-fb-actions"><button type="button" class="kj-btn kj-btn--primary" data-a="submit" id="kj-continue">' + esc(t('tabooSubmit')) + '</button></div>' +
        '</div>';
      $all('.kj-taboo-seg', host).forEach(function (b) { b.addEventListener('click', function () { toggle(b.getAttribute('data-key')); }); });
      var mb = $('[data-a="msg"]', host); if (mb) mb.addEventListener('click', useMsg);
      var sb = $('[data-a="submit"]', host); if (sb) sb.addEventListener('click', submit);
    }
    function useMsg() {
      if (messagesLeft <= 0 || phase !== 'pick') return;
      for (var i = 0; i < cands.length; i++) {
        var c = cands[i];
        if (c.mark === 'real' && !selected[c.key]) { selected[c.key] = true; messagesLeft--; messagesUsed = 1; if (window.KJA) KJA.sfx('tap'); render(); toast(t('tabooMsg') + ' · 消息 −1'); return; }
      }
      toast(lang === 'en' ? 'No unmarked real issue to point out.' : '没有可再标出的真问题了。');
    }
    function submit() {
      if (phase !== 'pick') return;
      phase = 'feedback';
      var TP = 0, FP = 0; var missed = [], wrong = [];
      cands.forEach(function (c) {
        var on = !!selected[c.key];
        if (c.mark === 'real') { if (on) TP++; else missed.push(c); }
        else if (c.mark === 'decoy') { if (on) { FP++; wrong.push(c); } }
      });
      var score100 = Math.max(0, Math.min(100, 30 + 35 * TP - 20 * FP));
      var total = cands.filter(function (c) { return c.mark === 'real'; }).length;
      var res = { type: 'taboo', success: score100 >= 65, score: score100 / 100, score100: score100, found: TP, total: total, fp: FP, messagesUsed: messagesUsed, penalty: {}, bonus: {}, detail: { missed: missed, wrong: wrong } };
      host.innerHTML = '<div class="kj-fb kj-fb--taboo"><div class="kj-fb-feedback ' + (score100 >= 65 ? 'is-ok' : 'is-bad') + '" role="status">' +
        '<p class="kj-fb-grade">' + esc(t('tabooScore')) + '：' + score100 + ' / 100 · ' + esc(t('tabooFound')) + ' ' + TP + '/' + total + (FP ? ' · ' + esc(t('tabooWrong')) + ' ' + FP : '') + '</p>' +
        '<p class="kj-fine">' + esc(t('tabooFormula')) + '</p>' +
        '<ul class="kj-taboo-review">' +
        cands.filter(function (c) { return c.mark === 'real'; }).map(function (c) {
          var hit = !!selected[c.key];
          return '<li class="' + (hit ? 'is-ok' : 'is-miss') + '"><b>' + esc(hit ? t('tabooFound') : t('tabooMissed')) + '：</b>「' + esc(c.t) + '」 — ' + esc(L(c.why || '')) + ' <em>' + esc(t('tabooNeedFix')) + '：' + esc(L(c.fix || '')) + '</em></li>';
        }).join('') +
        cands.filter(function (c) { return c.mark === 'decoy'; }).map(function (c) {
          var hit = !!selected[c.key];
          return '<li class="' + (hit ? 'is-wrong' : 'is-ok') + '"><b>' + esc(hit ? t('tabooWrong') : t('tabooCorrect')) + '：</b>「' + esc(c.t) + '」 — ' + esc(L(c.why || '')) + '</li>';
        }).join('') + '</ul>' +
        (data.assistHint ? '<p class="kj-fine"><b>' + esc(t('tabooCheck')) + '：</b>' + esc(L(data.assistHint)) + '</p>' : '') +
        (data.labelNote ? '<p class="kj-fine">' + esc(L(data.labelNote)) + '</p>' : '') +
        '</div><div class="kj-fb-actions"><button type="button" class="kj-btn kj-btn--primary" data-a="done" id="kj-continue">' + esc(lang === 'en' ? 'Continue' : '继续') + ' →</button></div></div>';
      var db = $('[data-a="done"]', host); if (db) db.addEventListener('click', function () { opts.onDone(res); });
      var fb = $('[data-a="done"]', host); if (fb) fb.focus();
    }
    render();
    return { destroy: function () { destroyed = true; document.removeEventListener('keydown', keydown); } };
  };

  /* ---- fallback: list ---- */
  Games.list = function (host, opts) {
    var data = opts.data || {}; var st = opts.state || {};
    var rows = data.rows || st.listRows || [];
    var passed = st.passed != null ? !!st.passed : (st.rank > 0);
    var rank = st.rank || data.rank || null;
    var playerName = st.name || data.playerName || '';
    var passCount = st.passCount || data.passCount || rows.length || 9;
    var assist = !!(st.assist || settings.timingGames === false || settings.reduceMotion);
    var phase = 'browse'; var directReveal = false; var filter = ''; var destroyed = false;
    function titleFor(r) { return r === 1 ? t('listJieyuan') : r <= 5 ? t('listJingkui') : t('listWenkui'); }
    function keydown(e) {
      if (destroyed) return;
      if (phase === 'found' || phase === 'notfound') { if (e.key === 'Enter') { var b = $('[data-a="continue"]', host); if (b) b.click(); } }
      if (phase === 'browse' && e.key === 'Escape') { revealDirect(); }
    }
    document.addEventListener('keydown', keydown);
    function renderList() {
      var shown = rows.filter(function (r) { if (!filter) return true; var q = filter.toLowerCase(); return (r.name && r.name.indexOf(filter) >= 0) || String(r.rank) === filter || (r.place && L(r.place).toLowerCase().indexOf(q) >= 0); });
      var listHTML = shown.map(function (r) {
        var isMe = passed && r.rank === rank;
        var cls = 'kj-list-row' + (isMe ? ' is-me' : '') + (isMe && assist ? ' is-assist' : '');
        return '<li><button type="button" class="' + cls + '" data-rank="' + r.rank + '"><span class="kj-list-rank">' + r.rank + '</span><span class="kj-list-name">' + esc(r.name) + (isMe && assist ? ' <span class="kj-assist-dot" aria-hidden="true">●</span>' : '') + '</span><span class="kj-list-title">' + esc(r.rank === 1 ? t('listJieyuan') : r.rank <= 5 ? t('listJingkui') : t('listWenkui')) + '</span><span class="kj-list-place">' + esc(L(r.place || '')) + '</span></button></li>';
      }).join('');
      host.innerHTML = '<div class="kj-fb kj-fb--list">' +
        '<div class="kj-list-head"><div><p class="kj-kicker">' + esc(L(data.kicker || t('listTitle'))) + ' · ' + esc(lang === 'en' ? passCount + ' passes of 1,000 (illustrative)' : '取中 ' + passCount + ' 人 · 1,000 人应试（示意）') + '</p><h3 class="kj-h3">' + esc(L(data.title || t('listTitle'))) + '</h3></div>' +
        '<div class="kj-list-tools"><label class="kj-field kj-field--inline"><span class="sr-only">' + esc(t('listSearch')) + '</span><input type="search" id="kj-list-filter" placeholder="' + esc(t('listSearch')) + '" value="' + esc(filter) + '"></label>' +
        '<button type="button" class="kj-btn kj-btn--quiet kj-btn--sm" data-a="direct">' + esc(t('listDirect')) + '</button></div></div>' +
        '<p class="kj-lead">' + esc(t('listFind', { name: playerName })) + (assist && passed ? ' · ' + esc(t('listAssistHint')) : '') + '</p>' +
        '<ol class="kj-list" id="kj-gui-list">' + listHTML + '</ol>' +
        '<div class="kj-list-foot"><p class="kj-fine">' + esc(L(data.note || '')) + '</p>' +
        (!passed ? '<button type="button" class="kj-btn kj-btn--primary" data-a="notfound">' + esc(t('listNoName')) + '</button>' : '') +
        '</div></div>';
      $all('.kj-list-row', host).forEach(function (b) {
        b.addEventListener('click', function () {
          var rk = parseInt(b.getAttribute('data-rank'), 10);
          if (passed && rk === rank) { phase = 'found'; renderResult(); }
          else { toast(t('listNotMe')); if (window.KJA) KJA.sfx('tap'); }
        });
      });
      var f = $('#kj-list-filter'); if (f) f.addEventListener('input', function () { filter = f.value.trim(); renderList(); var f2 = $('#kj-list-filter'); if (f2) { f2.focus(); f2.setSelectionRange(filter.length, filter.length); } });
      var db = $('[data-a="direct"]', host); if (db) db.addEventListener('click', revealDirect);
      var nb = $('[data-a="notfound"]', host); if (nb) nb.addEventListener('click', function () { directReveal = true; phase = 'notfound'; renderResult(); });
    }
    function revealDirect() {
      directReveal = true;
      if (passed) { phase = 'found'; renderResult(); }
      else { phase = 'notfound'; renderResult(); }
    }
    function renderResult() {
      var found = phase === 'found';
      if (found) {
        var row = rows.filter(function (r) { return r.rank === rank; })[0] || { rank: rank, name: playerName, place: null };
        host.innerHTML = '<div class="kj-fb kj-fb--list"><div class="kj-list-reveal is-found" role="status" aria-live="polite">' + UI.sealHTML('及第', 84) +
          '<p class="kj-result-k">' + esc(L(data.found || t('listFound'))) + '</p>' +
          '<p class="kj-list-me">' + esc(t('listFoundSub', { name: row.name, rank: row.rank, title: row.rank === 1 ? t('listJieyuan') : row.rank <= 5 ? t('listJingkui') : t('listWenkui') })) + '</p>' +
          '<p class="kj-fine">' + esc(L({ zh: '乡试榜称桂榜（乙榜），不叫金榜；榜上为游戏化拟名。', en: 'The provincial list was the Gui list, not the Golden List; all names are game-composed.' })) + '</p>' +
          '<div class="kj-fb-actions"><button type="button" class="kj-btn kj-btn--primary kj-btn--xl" data-a="continue" id="kj-continue">' + esc(t('listContinue')) + ' →</button></div></div></div>';
        if (window.KJA) { KJA.sfx('board'); KJA.sfx('gong'); }
      } else {
        host.innerHTML = '<div class="kj-fb kj-fb--list"><div class="kj-list-reveal is-miss" role="status" aria-live="polite">' + UI.sealHTML('落第', 84) +
          '<p class="kj-result-k">' + esc(L(data.notFound || t('listNotFound'))) + '</p>' +
          '<p class="kj-list-me">' + esc(t('listNotFoundSub', { n: passCount })) + '</p>' +
          '<p class="kj-fine">' + esc(L({ zh: '落第是绝大多数人的结局；它不是你的全部。' + profileRefShort(run.profileId).zh + ' 只是历史参照，不是你的概率。', en: 'Failure is most people’s ending; it is not the whole of you. ' + profileRefShort(run.profileId).en + ' is historical context, not your odds.' })) + '</p>' +
          '<div class="kj-fb-actions"><button type="button" class="kj-btn kj-btn--primary kj-btn--xl" data-a="continue" id="kj-continue">' + esc(t('listContinue')) + ' →</button></div></div></div>';
        if (window.KJA) KJA.sfx('fail');
      }
      var cb = $('[data-a="continue"]', host); if (cb) cb.addEventListener('click', function () { opts.onDone({ found: found, rank: found ? rank : null, name: playerName, score: found ? 1 : 0.6, directReveal: directReveal }); });
      var fb = $('[data-a="continue"]', host); if (fb) fb.focus();
    }
    renderList();
    return { destroy: function () { destroyed = true; document.removeEventListener('keydown', keydown); } };
  };

  /* ============================================================ global event delegation */
  function handleAct(act, el, e) {
    var run = state.run;
    switch (act) {
      case 'home': {
        if (state.view !== 'title') { state.view = 'title'; state.modal = null; render(); window.scrollTo(0, 0); }
        break;
      }
      case 'lang': setLang(lang === 'zh' ? 'en' : 'zh'); break;
      case 'sound': {
        settings.sfx = !settings.sfx; settings.music = settings.sfx; E.saveSettings(settings); applyPrefs();
        if (window.KJA) { if (settings.sfx) { KJA.sfx('tap'); KJA.amb('day'); } else KJA.stopAll(); }
        if (gameHandle) {
          $all('[data-act="sound"]').forEach(function (b) { b.innerHTML = UI.icon(settings.sfx ? 'sound' : 'mute') + (b.classList.contains('kj-tool--icon') ? '' : '<span class="kj-tool-t">' + esc(settings.sfx ? t('soundOn') : t('soundOff')) + '</span>'); b.setAttribute('aria-label', settings.sfx ? t('soundOn') : t('soundOff')); });
        } else render();
        break;
      }
      case 'settings': openModal('settings'); break;
      case 'rules': openModal('rules'); break;
      case 'tutorial': openModal('tutorial', { step: 0 }); break;
      case 'gallery': openModal('gallery'); break;
      case 'leaderboard': openBoard('overall'); break;
      case 'modal-close': closeModal(); break;
      case 'tut-next': if (state.modal && state.modal.type === 'tutorial') { state.modal.step = Math.min((state.modal.step || 0) + 1, (C.tutorial || []).length - 1); renderModal(); } break;
      case 'tut-prev': if (state.modal && state.modal.type === 'tutorial') { state.modal.step = Math.max(0, (state.modal.step || 0) - 1); renderModal(); } break;
      case 'set-lang': setLang(el.getAttribute('data-lang')); break;
      case 'save-nick': { var n = $('#kj-set-nick'); if (n) { settings.nickname = n.value.trim().slice(0, 16); E.saveSettings(settings); toast(t('saved')); } break; }
      case 'reset-data': {
        if (el.getAttribute('data-confirm') === '1') {
          try { [E.KEYS.settings, E.KEYS.save, E.KEYS.localBoard, E.KEYS.gallery, E.KEYS.lastRun].forEach(function (k) { try { localStorage.removeItem(k); } catch (e2) { } }); } catch (e3) { }
          settings = E.getSettings(); applyPrefs(); closeModal(); state.view = 'title'; state.run = null; state.end = null; render(); toast(t('setResetDone'));
        } else { el.setAttribute('data-confirm', '1'); el.textContent = t('setResetConfirm'); }
        break;
      }
      /* title */
      case 'begin': beginNew(); break;
      case 'continue-run': {
        var saved = E.loadRun();
        if (saved) {
          state.run = saved; state.setup = null; state.end = null;
          saved.elapsedMs = saved.elapsedMs || 0;
          saved._activeStart = null; saved.startedAt = Date.now();
          state._forced = false; state._warned = false;
          state.eventOutcome = null; state.actionOutcome = null; state.emgOutcome = null; state.handinOutcome = null; state.writePending = false;
          state.huishi = null; state.dianshi = null;
          if (saved.stage === 'next-gate') { state.view = 'next-gate'; }
          else if (saved.stage === 'huishi') { state.view = 'huishi'; state.huishi = saved.huishiPick != null ? { selected: saved.huishiPick } : {}; }
          else if (saved.stage === 'dianshi') { state.view = 'dianshi'; state.huishi = saved.huishiPick != null ? { selected: saved.huishiPick } : {}; state.dianshi = saved.dianshiPick != null ? { selected: saved.dianshiPick } : {}; }
          else if (saved.stage === 'ending') { state.view = 'title'; }
          else if (saved.stage === 'act1') { state.view = (saved.act1 && saved.act1.step === 'done') ? 'act1-pass' : 'act1'; }
          else { state.view = 'xiangshi'; if (saved.slot === 'D9N' && saved.beatIndex >= 2) { saved.beatIndex = 0; } }
          saved._activeStart = Date.now();
          if (window.KJA) { KJA.amb('day'); KJA.bgm('day'); }
          render(); window.scrollTo(0, 0);
        }
        break;
      }
      /* setup */
      case 'pick-profile': {
        if (state.setup) { state.setup.profileId = el.getAttribute('data-id'); state.setup.intended = null; state.setup.regionDraw = null; state.setup.originConfirmed = false; state.setup.familyDraw = null; render(); }
        break;
      }
      case 'setup-to-origin': if (state.setup) { state.setup.step = 2; render(); window.scrollTo(0, 0); } break;
      case 'setup-back': {
        if (!state.setup) break;
        if (state.setup.step === 3) { state.setup.step = 2; state.setup.originConfirmed = true; }
        else if (state.setup.step === 2 && state.setup.originConfirmed) { state.setup.originConfirmed = false; }
        else if (state.setup.step === 2) { state.setup.step = 1; }
        render(); window.scrollTo(0, 0); break;
      }
      case 'pick-intended': {
        if (state.setup) { var id = el.getAttribute('data-id'); state.setup.intended = id || null; state.setup.regionDraw = null; state.setup.originConfirmed = false; state.setup.familyDraw = null; render(); }
        break;
      }
      case 'draw-origin': setupDrawRegion(); break;
      case 'redraw-origin': setupRedrawRegion(); break;
      case 'confirm-origin': setupConfirmOrigin(); break;
      case 'draw-family': setupDrawFamily(); break;
      case 'redraw-family': setupRedrawFamily(); break;
      case 'confirm-family': setupConfirmFamily(); break;
      case 'enter-hall': setupEnterHall(); break;
      case 'enter-provincial': startXiangshi(); break;
      /* event/settle/action */
      case 'event-option': onEventOption(parseInt(el.getAttribute('data-idx'), 10)); break;
      case 'event-continue': onEventContinue(); break;
      case 'settle-opt': onSettle(el.getAttribute('data-id')); break;
      case 'action': onAction(el.getAttribute('data-id')); break;
      case 'action-continue': onActionContinue(); break;
      case 'emg-continue': onEmgContinue(); break;
      case 'handin-continue': onHandinContinue(); break;
      case 'beat-continue': beatComplete(); break;
      /* next gate */
      case 'gate-stop': {
        if (!run) break;
        finishRun('juren-silence', { passed: true, rank: run.outcome && run.outcome.rank, P: run.P, completedSlots: 18 });
        break;
      }
      case 'gate-go': {
        if (!run) break;
        run.stage = 'huishi'; run.huishiPick = null; run.dianshiPick = null; state.huishi = {}; state.dianshi = null; state.view = 'huishi'; saveRun(); render(); window.scrollTo(0, 0);
        break;
      }
      case 'huishi-opt': {
        if (!run) break;
        var qi = parseInt(el.getAttribute('data-idx'), 10);
        state.huishi = { selected: qi }; run.huishiPick = qi; saveRun(); render();
        var b = $('#kj-continue'); if (b) b.focus();
        break;
      }
      case 'huishi-continue': {
        if (!run) break;
        var selH = state.huishi && state.huishi.selected; if (selH == null && run.huishiPick != null) selH = run.huishiPick;
        var q = E.huishiFor(C, run);
        if (!q || selH == null || !q.options || !q.options[selH]) {
          // resumed with no persisted choice: never crash or silently score 0 — ask again
          state.view = 'huishi'; state.huishi = selH != null ? { selected: selH } : {}; state.dianshi = null; render(); break;
        }
        var op = q.options[selH];
        var c = op.bonus != null ? op.bonus : ({ upper: 20, middle: 12, lower: 4 })[op.grade] || 4;
        run.huishiPick = selH; run.huishiBonus = c;
        var P = run.P || 0;
        var L2 = E.linesFor(C, run.profileId);
        if (P + c < L2.huishi) {
          finishRun('huishi-fail', { passed: true, rank: run.outcome.rank, P: P, completedSlots: 18, huishi: { c: c, total: P + c } });
          break;
        }
        run.stage = 'dianshi'; run.dianshiPick = null; state.dianshi = {}; state.huishi = { selected: selH }; state.view = 'dianshi'; saveRun(); render(); window.scrollTo(0, 0);
        break;
      }
      case 'dianshi-opt': {
        if (!run) break;
        var di = parseInt(el.getAttribute('data-idx'), 10);
        state.dianshi = { selected: di }; run.dianshiPick = di; saveRun(); render();
        var b2 = $('#kj-continue'); if (b2) b2.focus();
        break;
      }
      case 'dianshi-continue': {
        if (!run) break;
        var selD = state.dianshi && state.dianshi.selected; if (selD == null && run.dianshiPick != null) selD = run.dianshiPick;
        var selH2 = state.huishi && state.huishi.selected; if (selH2 == null && run.huishiPick != null) selH2 = run.huishiPick;
        var qd = E.dianshiFor(C, run);
        var qh = E.huishiFor(C, run);
        if (!qd || selD == null || !qd.options || !qd.options[selD]) {
          state.view = 'dianshi'; state.huishi = selH2 != null ? { selected: selH2 } : null; state.dianshi = selD != null ? { selected: selD } : {}; render(); break;
        }
        if (!qh || selH2 == null || !qh.options || !qh.options[selH2]) {
          state.view = 'huishi'; state.huishi = selH2 != null ? { selected: selH2 } : {}; state.dianshi = null; render(); break;
        }
        var opd = qd.options[selD];
        var d = opd.bonus != null ? opd.bonus : ({ upper: 20, middle: 12, lower: 4 })[opd.grade] || 4;
        var oph = qh.options[selH2];
        var c2 = oph.bonus != null ? oph.bonus : ({ upper: 20, middle: 12, lower: 4 })[oph.grade] || 4;
        run.huishiPick = selH2; run.dianshiPick = selD;
        var P2 = run.P || 0;
        var out = E.higherOutcome(C, run, P2, c2, d);
        finishRun(out.ending, { passed: true, rank: run.outcome.rank, P: P2, completedSlots: 18, huishi: { c: c2, total: out.huishiTotal }, dianshi: { d: d, total: out.dianshiTotal } });
        break;
      }
      /* ending */
      case 'review-toggle': state.reviewOpen = !state.reviewOpen; render(); { var rv = $('#kj-review'); if (rv) rv.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } break;
      case 'share-open': openModal('share'); break;
      case 'share-download': {
        try {
          var cv = $('#kj-share-canvas');
          if (cv && cv.toBlob) {
            cv.toBlob(function (blob) {
              if (!blob) { toast(t('shareFailed')); return; }
              var url = URL.createObjectURL(blob);
              var a = document.createElement('a'); a.href = url; a.download = 'keju-score-' + (state.end ? state.end.seed : 'card') + '-' + (state.end ? state.end.id : 'ending') + '.png'; document.body.appendChild(a); a.click(); setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 500);
              toast(lang === 'en' ? 'Scorecard downloaded' : '分享卡已下载');
            }, 'image/png');
          } else { toast(t('shareFailed')); }
        } catch (e) { toast(t('shareFailed')); }
        break;
      }
      case 'share-copy': copyShareText(); break;
      case 'share-platform': sharePlatform(); break;
      case 'copy-seed': {
        var link = location.origin + location.pathname + '?seed=' + encodeURIComponent(state.end.seed) + '&profile=' + encodeURIComponent(state.end.profileId) + '&family=' + encodeURIComponent(state.end.familyId) + '&lang=' + lang;
        copyText(link, t('copied') + ' · ' + link); break;
      }
      case 'again-same': {
        if (!state.end) break;
        var e0 = state.end;
        beginNew(e0.profileId, { seed: e0.seed });
        // preset family & region: create run immediately with same origin
        state.setup.regionId = e0.regionId; state.setup.familyId = e0.familyId;
        var runS = E.createRun(C, { seed: e0.seed, profileId: e0.profileId, familyId: e0.familyId, regionId: e0.regionId });
        state.run = runS; state.setup.step = 3; state.setup.originConfirmed = true; state.setup.familyConfirmed = true; state.setup.regionDraw = null; state.setup.familyDraw = null;
        render(); window.scrollTo(0, 0); break;
      }
      case 'again-new': {
        if (!state.end) break;
        var e1 = state.end;
        state.setup = { step: 2, seed: E.newSeed(), profileId: e1.profileId, intended: null, regionDraw: null, regionAttempt: 0, originConfirmed: false, familyDraw: null, familyAttempt: 0, familyConfirmed: false };
        state.run = null; state.end = null; state.view = 'setup'; state.modal = null; E.clearRun(); render(); window.scrollTo(0, 0); break;
      }
      case 'again-region': {
        state.setup = { step: 1, seed: E.newSeed(), profileId: state.end ? state.end.profileId : 'qing-daoguang-zhejiang', intended: null, regionDraw: null, regionAttempt: 0, originConfirmed: false, familyDraw: null, familyAttempt: 0, familyConfirmed: false };
        state.run = null; state.end = null; state.view = 'setup'; state.modal = null; E.clearRun(); render(); window.scrollTo(0, 0); break;
      }
      case 'submit-score': submitScore(false); break;
      case 'submit-local': submitScore(true); break;
      case 'submit-again': state.submit = null; render(); break;
      case 'lb-tab': {
        state.board.tab = el.getAttribute('data-tab') || 'overall';
        state.board.loading = true; state.board.data = null;
        if (state.modal && state.modal.type === 'board') renderModal();
        fetchBoard();
        break;
      }
      case 'lb-refresh': state.board.loading = true; state.board.error = null; if (state.modal && state.modal.type === 'board') renderModal(); fetchBoard(); break;
      default: break;
    }
  }
  function copyText(text, msg) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { toast(msg || t('copied')); }, function () { fallbackCopy(text, msg); });
      } else fallbackCopy(text, msg);
    } catch (e) { fallbackCopy(text, msg); }
  }
  function fallbackCopy(text, msg) {
    try {
      var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); toast(msg || t('copied'));
    } catch (e) { toast(msg || t('copied')); }
  }
  function copyShareText() {
    if (!state.end) return;
    copyText(E.shareText(C, state.end, lang), t('shareCopied'));
  }
  function sharePlatform() {
    if (!state.end) return;
    var cv = $('#kj-share-canvas');
    var text = E.shareText(C, state.end, lang);
    if (navigator.share && cv && cv.toBlob) {
      cv.toBlob(function (blob) {
        var file = null;
        try { file = new File([blob], 'keju-score.png', { type: 'image/png' }); } catch (e) { }
        var payload = file && navigator.canShare && navigator.canShare({ files: [file] }) ? { files: [file], title: t('shareTitle'), text: text } : { title: t('shareTitle'), text: text };
        navigator.share(payload).catch(function () { copyShareText(); });
      }, 'image/png');
    } else copyShareText();
  }

  /* ============================================================ global listeners */
  function onDocClick(e) {
    var el = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el) return;
    var act = el.getAttribute('data-act');
    if (!act) return;
    // ignore clicks on modal backdrop unless it's the backdrop itself (data-act modal-close handled)
    try { handleAct(act, el, e); } catch (err) { console.error('[KEJU] action failed', act, err); }
  }
  function onDocChange(e) {
    var el = e.target;
    if (!el || !el.getAttribute) return;
    var key = el.getAttribute('data-setting');
    if (key) {
      var v = !!el.checked;
      if (key === 'timingGames') { settings.timingGames = v; }
      else if (key === 'reduceMotion') { settings.reduceMotion = v; if (v) { settings.timingGames = false; } }
      else if (key === 'music') { settings.music = v; if (!v && window.KJA) KJA.stopMusic(); }
      else if (key === 'sfx') { settings.sfx = v; if (window.KJA) { if (v) KJA.sfx('tap'); else KJA.stopAll(); } }
      else settings[key] = v;
      E.saveSettings(settings); applyPrefs();
      if (state.modal && state.modal.type === 'settings') renderModal();
      else if (state.view === 'title' || state.view === 'xiangshi') { /* keep */ }
      return;
    }
    if (el.id === 'kj-anon') { var nick = $('#kj-nick'); if (nick) { nick.disabled = el.checked; if (el.checked) { nick.value = ''; } } }
    if (el.id === 'kj-timing') { settings.timingGames = el.checked; E.saveSettings(settings); }
  }
  function onDocKey(e) {
    if (state.modal) {
      if (e.key === 'Escape') { e.preventDefault(); closeModal(); return; }
      if (e.key === 'Tab') {
        var m = modalRoot && modalRoot.querySelector('.kj-modal'); if (!m) return;
        var f = $all('button:not([disabled]), a[href], input:not([disabled]), [tabindex="0"]', m).filter(function (x) { return x.offsetParent !== null; });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
      return;
    }
    var tag = (e.target && e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (e.key === 'm' || e.key === 'M') { handleAct('sound', document.body, e); }
    else if (e.key === 's' || e.key === 'S') { openModal('settings'); }
    else if (e.key === '?' || (e.key === '/' && e.shiftKey)) { openModal('rules'); }
    else if (e.key === 'Escape') { if (state.modal) closeModal(); }
    // numeric shortcuts for event options / actions / huishi / dianshi / settle
    if (e.key >= '1' && e.key <= '9' && state.view !== 'act1') {
      var n = parseInt(e.key, 10);
      if (state.view === 'xiangshi' && state.run && !gameHandle) {
        var beat = currentBeat();
        if (beat && beat.type === 'choice' && !state.eventOutcome) { var opts = (beat.ev.options || []); if (opts[n - 1] && E.requiresOk(state.run, opts[n - 1].requires)) { e.preventDefault(); onEventOption(n - 1); } }
        else if (beat && beat.type === 'action' && !state.actionOutcome) { var ids = E.ACTION_GROUPS[beat.group] || []; var id = ids[n - 1]; if (id) { e.preventDefault(); onAction(id); if (id === 'write') { /* game handles keys */ } } }
        else if (beat && beat.type === 'settle') { var so = ['settle-body', 'settle-idea', 'settle-msg'][n - 1]; if (so) { e.preventDefault(); onSettle(so); } }
      } else if (state.view === 'huishi' && (!state.huishi || state.huishi.selected == null)) {
        var q = E.huishiFor(C, state.run); if (q && q.options[n - 1]) { e.preventDefault(); handleAct('huishi-opt', { getAttribute: function () { return String(n - 1); } }, e); }
      } else if (state.view === 'dianshi' && (!state.dianshi || state.dianshi.selected == null)) {
        var qd = E.dianshiFor(C, state.run); if (qd && qd.options[n - 1]) { e.preventDefault(); handleAct('dianshi-opt', { getAttribute: function () { return String(n - 1); } }, e); }
      }
    }
  }

  /* ============================================================ render dispatcher */
  function render() {
    destroyGame();
    if (!C) return;
    var html = '';
    if (state.view === 'title') html = titleHTML();
    else if (state.view === 'setup') html = setupHTML();
    else if (state.view === 'act1') html = renderAct1();
    else if (state.view === 'act1-pass') html = act1PassHTML();
    else if (state.view === 'xiangshi') html = renderXiangshi();
    else if (state.view === 'next-gate') html = nextGateHTML();
    else if (state.view === 'huishi') html = huishiHTML();
    else if (state.view === 'dianshi') html = dianshiHTML();
    else if (state.view === 'ending') html = endingHTML();
    else html = titleHTML();
    if (state.view !== 'act1' && state.view !== 'xiangshi') { try { destroyGame(); } catch (e) { } }
    root.innerHTML = html;
    renderModal();
    afterRender();
    // mount beat game if needed
    if (state.view === 'act1') mountAct1();
    else if (state.view === 'xiangshi' && state.run) {
      var beat = currentBeat();
      if (beat && (beat.type === 'choice' || beat.type === 'action' || beat.type === 'emergency') && isBeatApplied(state.run) && !state.eventOutcome && !state.actionOutcome && !state.emgOutcome && !state.writePending) {
        // resumed after an effect was already applied: never re-apply — advance to the next beat
        setTimeout(function () {
          if (state.view !== 'xiangshi' || !state.run) return;
          var _col = E.checkCollapse(state.run);
          if (_col) { finishRun(_col, { completedSlots: state.run.slotsDone || 0 }); return; }
          beatComplete();
        }, 0);
      }
      else if (beat && beat.type === 'action' && state.writePending && !state.actionOutcome) mountWriteBeat();
      else if (beat && beat.type === 'emergency' && !state.emgOutcome) mountEmergency(beat.ev.variant || (beat.ev.id === 'rain-leak' ? 'rain' : beat.ev.id === 'patrol-sit' ? 'patrol' : 'candle'), beat.ev);
      else if (beat && beat.type === 'poti') mountPotiBeat(beat);
      else if (beat && beat.type === 'taboo') mountTabooBeat(beat);
      else if (beat && beat.type === 'list') mountList();
    }
    updateClock(true);
    startClock();
    if (!state.modal && state.view !== 'ending' && state.view !== 'setup' && document.activeElement === document.body) {
      var _h = document.getElementById('kj-main-title');
      if (_h) { try { _h.focus({ preventScroll: true }); } catch (e) { try { _h.focus(); } catch (e2) { } } }
    }
  }
  function mountPotiBeat(beat) {
    if (!beat.poti) { beatComplete(); return; }
    var run = state.run;
    runGame('poti', beat.poti, function (res) {
      run.sessions.potiScores[beat.session - 1] = E.gradeToThemeScore(res.grade || (res.success ? 'good' : 'poor'));
      run.sessions.potiGrades = run.sessions.potiGrades || [];
      run.sessions.potiGrades[beat.session - 1] = res.grade || null;
      if (res.hintsUsed) run.hints = Math.max(0, (run.hints || 0) - res.hintsUsed);
      if (res.messagesUsed) run.messages = Math.max(0, (run.messages || 0) - res.messagesUsed);
      run.log.push({ slot: run.slot, kind: 'poti', text: t('potiTitle') + ' · ' + (res.grade === 'good' ? t('potiGradeUpper') : res.grade === 'fair' ? t('potiGradeMiddle') : t('potiGradeLower')) });
      beatComplete();
    }, { ctx: 'xiangshi', stateExtra: { hints: run.hints || 0, messages: run.messages || 0 } });
  }
  function mountTabooBeat(beat) {
    if (!beat.taboo) { beatComplete(); return; }
    var run = state.run;
    runGame('taboo', beat.taboo, function (res) {
      var sc = res.score100 != null ? res.score100 : Math.round((res.score || 0) * 100);
      run.sessions.tabooScores[beat.session - 1] = E.clamp(Math.round(sc), 0, 100);
      if (res.messagesUsed) run.messages = Math.max(0, (run.messages || 0) - res.messagesUsed);
      run.log.push({ slot: run.slot, kind: 'taboo', text: t('tabooTitle') + ' · ' + run.sessions.tabooScores[beat.session - 1] + '/100' });
      beatComplete();
    }, { ctx: 'xiangshi', stateExtra: { messages: run.messages || 0 } });
  }
  function startClock() {
    if (clockTimer) clearInterval(clockTimer);
    clockTimer = setInterval(function () {
      updateClock();
      if (!state.run || state.view === 'ending' || state.view === 'title') return;
      // Only the 9-day provincial loop is subject to the hard cap; never during act 1,
      // and never while a modal / minigame / write action is in progress (let the beat finish).
      if (state.view === 'xiangshi' && state.run.stage === 'slot' && !state.modal && !document.hidden && !state.writePending && !gameHandle && !document.querySelector('.kjmg')) {
        var elapsed = clockElapsed(state.run);
        if (elapsed > E.HARD_CAP_MS && !state._forced) {
          state._forced = true;
          forceSettle();
        }
      }
    }, 1000);
  }
  function forceSettle() {
    var run = state.run; if (!run) return;
    if (state.view !== 'xiangshi' || run.stage !== 'slot') return; // act 1 / gates are not timed into paper-unfinished
    if (state.modal || document.hidden || state.writePending || gameHandle || document.querySelector('.kjmg')) return;
    if (state.view === 'xiangshi') {
      var paper = run.paper;
      if (paper < E.COMPLETION_LINE) { finishRun('paper-unfinished', { completedSlots: run.slotsDone || 0 }); return; }
      var P = provisionalP(run);
      var out = E.provincialOutcome(C, run, P);
      run.outcome = out; run.P = P;
      if (out.passed) finishRun('juren-silence', { passed: true, rank: out.rank, P: P, completedSlots: run.slotsDone || 0 });
      else finishRun('xiangshi-fail', { passed: false, rank: null, P: P, completedSlots: run.slotsDone || 0 });
    } else if (state.view === 'huishi') {
      finishRun('huishi-fail', { passed: true, rank: run.outcome && run.outcome.rank, P: run.P || 0, completedSlots: 18, huishi: { c: 0, total: run.P || 0 } });
    } else if (state.view === 'dianshi') {
      finishRun('jinshi', { passed: true, rank: run.outcome && run.outcome.rank, P: run.P || 0, completedSlots: 18 });
    }
  }

  /* ============================================================ boot */
  function boot() {
    root = document.getElementById('app');
    modalRoot = document.getElementById('kj-modal-root');
    toastEl = document.getElementById('kj-toast');
    C = E.mergeContent(window.KJFallbackContent || {}, window.KJContent || {});
    settings = E.getSettings();
    var params = new URLSearchParams(location.search);
    var urlLang = params.get('lang');
    var savedLang = settings.lang;
    var navLang = (navigator.language || 'zh').toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
    lang = urlLang === 'en' || urlLang === 'zh' ? urlLang : (savedLang === 'en' || savedLang === 'zh' ? savedLang : navLang);
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
    settings.lang = lang; E.saveSettings(settings);
    applyPrefs();
    if (window.KJA && KJA.init) KJA.init(settings);
    // event wiring
    document.addEventListener('click', onDocClick);
    document.addEventListener('pointerdown', function () { document.documentElement.classList.add('kj-pointer'); }, true);
    document.addEventListener('keydown', function () { document.documentElement.classList.remove('kj-pointer'); }, true);
    document.addEventListener('change', onDocChange);
    document.addEventListener('keydown', onDocKey);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) clockPause(state.run); else clockResume(state.run);
      if (window.KJA) KJA.onVisibility && KJA.onVisibility(!document.hidden);
    });
    // optional map data
    UI.probeAssets(function () {
      if (state.view === 'setup' || state.view === 'title') render();
    });
    // URL direct entry: ?profile=&family=&seed=
    var pProfile = params.get('profile'), pFamily = params.get('family'), pSeed = params.get('seed');
    if (pProfile && pFamily && pSeed && E.PROFILE_LINES[pProfile] && ['commoner', 'gentry', 'official'].indexOf(pFamily) >= 0) {
      var run = E.createRun(C, { seed: pSeed, profileId: pProfile, familyId: pFamily });
      state.run = run;
      state.setup = { step: 3, seed: String(run.seed), profileId: pProfile, intended: null, regionDraw: null, regionAttempt: 0, originConfirmed: true, familyDraw: null, familyAttempt: 0, familyConfirmed: true };
      state.view = 'setup';
      E.saveRun(run);
    } else if (pProfile && pSeed) {
      state.view = 'title';
    }
    render();
    // debug hooks
    window.KJGame = {
      state: state, get content() { return C; }, get lang() { return lang; }, engine: E, ui: UI,
      begin: function (profile, seed) { beginNew(profile, { seed: seed }); },
      debugStart: function (profileId, familyId, seed) {
        destroyGame(); state._forced = false; state._warned = false; state.modal = null; state.huishi = null; state.dianshi = null; state.writePending = false; state.eventOutcome = null; state.actionOutcome = null; state.emgOutcome = null; state.handinOutcome = null;
        var run = E.createRun(C, { seed: seed || E.newSeed(), profileId: profileId || 'qing-daoguang-zhejiang', familyId: familyId || 'commoner' });
        state.run = run; state.setup = { step: 3, seed: String(run.seed), profileId: run.profileId, intended: null, regionDraw: null, regionAttempt: 0, originConfirmed: true, familyDraw: null, familyAttempt: 0, familyConfirmed: true };
        state.view = 'setup'; render(); return run;
      },
      forceEnding: function (id) { if (state.run) finishRun(id, { completedSlots: state.run.slotsDone || 0 }); },
      finishRun: finishRun,
      skipToSlot: function (slot) { if (!state.run) return; state.run.stage = 'slot'; state.run.slot = slot; state.run.beatIndex = 0; state.view = 'xiangshi'; render(); },
      settleToEnding: function (ending) {
        if (!state.run) return;
        var run = state.run;
        var L2 = E.linesFor(C, run.profileId);
        // synthetic end-state so the computed P is consistent with the ending
        run.paper = 86; run.neat = 92; run.body = 52; run.mind = 54; run.silver = 5;
        run.sessions.potiScores = [100, 100, 65];
        run.sessions.tabooScores = [100, 80, 65];
        run.sessions.emergencyScores = [100, 70, 100];
        run.sessions.writes = [
          { writeScore: 92, stability: 86, progress: 15, ideasUsed: 1 }, { writeScore: 88, stability: 82, progress: 15, ideasUsed: 1 },
          { writeScore: 91, stability: 85, progress: 15, ideasUsed: 1 }, { writeScore: 86, stability: 80, progress: 15, ideasUsed: 1 },
          { writeScore: 90, stability: 84, progress: 13, ideasUsed: 0 }, { writeScore: 84, stability: 78, progress: 13, ideasUsed: 0 }
        ];
        run.sessions.ideasUsedTotal = 4; run.sessions.sessionOk = [true, true, true];
        run.act1.duijuScore = 100; run.act1.kekaoPotiScore = 100; run.act1.kekaoTabooScore = 100;
        run.slotsDone = 18; run.sickDaysEnded = 0; run.coldMeals = 0;
        if (ending === 'xiangshi-fail') { run.paper = 72; run.sessions.potiScores = [65, 65, 65]; run.sessions.writes = run.sessions.writes.map(function (w) { return Object.assign({}, w, { writeScore: 70, stability: 64 }); }); run.sessions.emergencyScores = [70, 40, 70]; run.sessions.tabooScores = [65, 65, 65]; run.body = 40; run.mind = 38; }
        if (ending === 'huishi-fail') { run.sessions.potiScores = [100, 65, 65]; run.body = 44; run.mind = 46; }
        if (ending === 'juren-silence' || ending === 'huishi-fail') { run.paper = 80; }
        if (ending === 'paper-unfinished') { run.paper = 54; run.sessions.sessionOk = [true, true, false]; }
        if (ending === 'collapse-body') { run.body = 0; run.mind = 46; run.slotsDone = 9; }
        if (ending === 'collapse-mind') { run.mind = 0; run.body = 44; run.slotsDone = 9; }
        if (ending === 'tongshi-fail') { run.act1.duijuScore = 0; }
        if (ending === 'kekao-fail') { run.act1.kekaoPotiScore = 30; }
        var passed = ending === 'juren-silence' || ending === 'huishi-fail' || ending === 'jinshi' || ending === 'yijia' || ending === 'zhuangyuan';
        var rank = passed ? (ending === 'zhuangyuan' ? 1 : ending === 'yijia' ? 2 : ending === 'jinshi' ? 8 : ending === 'huishi-fail' ? 3 : 12) : null;
        run.outcome = { passed: passed, rank: rank, passCount: E.passCountFor(C, run.profileId) };
        var P = E.computeScore(C, run, '__raw').P;
        var extra = { passed: passed, rank: rank, P: P, completedSlots: ending === 'tongshi-fail' || ending === 'kekao-fail' ? 0 : (ending === 'collapse-body' || ending === 'collapse-mind' ? 9 : (ending === 'paper-unfinished' ? 17 : 18)) };
        if (ending === 'jinshi' || ending === 'yijia' || ending === 'zhuangyuan') {
          // ensure P is in the ending's allowed band for this profile (game-consistent)
          var need = ending === 'zhuangyuan' ? L2.zhuangyuan - 36 : ending === 'yijia' ? L2.yijia - 36 : Math.max(L2.huishi - 18, L2.juren + 2);
          if (P < need) { run.sessions.potiScores = [100, 100, 100]; run.sessions.writes = run.sessions.writes.map(function (w) { return Object.assign({}, w, { writeScore: 96, stability: 92 }); }); P = E.computeScore(C, run, '__raw').P; extra.P = P; }
          if (ending === 'jinshi' && P > L2.yijia - 6) { run.sessions.potiScores = [100, 65, 65]; run.body = 42; P = E.computeScore(C, run, '__raw').P; extra.P = P; }
          if (ending === 'yijia' && P > L2.zhuangyuan - 6) { run.sessions.potiScores = [100, 100, 65]; P = E.computeScore(C, run, '__raw').P; extra.P = P; }
        }
        finishRun(ending, extra);
      },
      setP: function (p) { if (state.run) state.run.P = p; },
      render: render
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
