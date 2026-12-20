/* ============================================================================
 * 《科举模拟 / KEJU SIMULATOR》— audio manager (window.KJA)
 * Owner: game-engineer. Zero external dependencies.
 * - Unlocks only on a real user gesture (pointerdown / keydown / touchstart):
 *   never autoplays, and synthetic/test clicks stay silent.
 * - With assets/audio/manifest.json + MP3s (audio-engineer): WebAudio
 *   fetch → decodeAudioData → BufferSource (gapless loops; no HTMLAudio).
 * - Without files (or on any fetch/decode failure): built-in WebAudio synth.
 * - Respects sfx / music settings; pause when tab hidden.
 * ========================================================================== */
(function () {
  'use strict';
  var K = window.KJA = {};
  var ctx = null, master = null, sfxGain = null, musicGain = null, ambGain = null;
  var settings = { sfx: true, music: true };
  var unlocked = false, hidden = false;
  var assetMode = false, manifestTried = false, assetMap = {};
  var buffers = {}, loading = {}, failed = {};
  var currentBgm = null, currentAmb = null, wantBgm = 'none', wantAmb = 'none';
  var synthNodes = {}, synthTimers = [];

  var ALIAS = {
    tap: 'sfx-ui-click', confirm: 'sfx-ui-confirm', back: 'sfx-ui-click', tick: 'sfx-ui-tick', hover: null,
    paper: 'sfx-paper-page', unroll: 'sfx-paper-unroll', collect: 'sfx-paper-collect', event: 'sfx-event-card',
    dip: 'sfx-ink-dip', brush: 'sfx-brush-1', lift: 'sfx-brush-lift', spread: 'sfx-ink-spread',
    steady: 'sfx-write-steady', good: 'sfx-write-good', miss: 'sfx-write-miss',
    stamp: 'sfx-stamp-vermilion', seal: 'sfx-seal-final', mark: 'sfx-vermilion-mark',
    raindrop: 'sfx-raindrop', candle: 'sfx-candle-blow', cough: 'sfx-cough', patrol: 'sfx-footsteps-patrol',
    drum: 'sfx-night-watch', heartbeat: 'sfx-heartbeat', board: 'sfx-board-drum', gong: 'sfx-gong',
    bell: 'sfx-bell-far', win: 'sfx-success', fail: 'sfx-fail', rank: 'sfx-rank-up', reveal: 'sfx-leaderboard-reveal',
    coin: 'sfx-coin', warn: 'sfx-warning', ink: 'sfx-ink-dip', 'paper-page': 'sfx-paper-page', draft: 'sfx-ink-dip'
  };
  var BGM_FILE = { day: 'bgm-day', night: 'bgm-night', reveal: 'bgm-reveal', ending: 'bgm-ending' };
  var AMB_FILE = { day: 'amb-day', night: 'amb-night', rain: 'amb-rain', 'rain-heavy': 'amb-rain-heavy', wind: 'amb-wind', candle: 'amb-candle', crowd: 'amb-crowd' };
  var BGM_GAIN = 0.36, AMB_GAIN = 0.34, SFX_GAIN = 0.55;

  function ensureCtx() {
    if (ctx) return ctx;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 1; master.connect(ctx.destination);
      sfxGain = ctx.createGain(); sfxGain.gain.value = SFX_GAIN; sfxGain.connect(master);
      musicGain = ctx.createGain(); musicGain.gain.value = BGM_GAIN; musicGain.connect(master);
      ambGain = ctx.createGain(); ambGain.gain.value = AMB_GAIN; ambGain.connect(master);
    } catch (e) { ctx = null; }
    return ctx;
  }
  function resume() { try { if (ctx && ctx.state === 'suspended' && !hidden) ctx.resume(); } catch (e) { /* ignore */ } }
  function now() { return ctx ? ctx.currentTime : 0; }
  function noiseBuffer(sec) {
    sec = sec || 2;
    var len = Math.floor(ctx.sampleRate * sec);
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }
  var _noise = null;
  function noise() { if (!_noise || _noise.sampleRate !== ctx.sampleRate) _noise = noiseBuffer(2); return _noise; }
  function canPlay() { return !!(settings.sfx && unlocked && ctx && !hidden); }

  /* ------------------------------------------------------------ synth fallback */
  function tone(freq, dur, type, gain, when, dest) {
    if (!canPlay()) return;
    try {
      var t = when || now();
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain || 0.18), t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(dest || sfxGain || master);
      o.start(t); o.stop(t + dur + 0.03);
    } catch (e) { /* ignore */ }
  }
  function noiseBurst(dur, gain, filterFreq, q, when, dest) {
    if (!canPlay()) return;
    try {
      var t = when || now();
      var src = ctx.createBufferSource(); src.buffer = noise();
      var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = filterFreq || 1200; f.Q.value = q || 0.8;
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain || 0.12), t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(g); g.connect(dest || sfxGain || master);
      src.start(t); src.stop(t + dur + 0.05);
    } catch (e) { /* ignore */ }
  }
  var SYNTH = {
    tap: function () { tone(620, 0.05, 'sine', 0.08); },
    tick: function () { tone(880, 0.035, 'sine', 0.05); },
    confirm: function () { tone(523, 0.09, 'sine', 0.11); tone(784, 0.14, 'sine', 0.10, now() + 0.07); },
    back: function () { tone(392, 0.08, 'sine', 0.08); },
    paper: function () { noiseBurst(0.16, 0.13, 2400, 0.7); },
    unroll: function () { noiseBurst(0.28, 0.11, 1500, 0.6); },
    collect: function () { noiseBurst(0.2, 0.11, 1900, 0.8); tone(300, 0.09, 'sine', 0.06); },
    event: function () { tone(196, 0.16, 'sine', 0.13); noiseBurst(0.1, 0.06, 900, 1); },
    dip: function () { noiseBurst(0.12, 0.08, 500, 1.2); },
    brush: function () { noiseBurst(0.06, 0.06, 2800, 1.4); },
    lift: function () { noiseBurst(0.09, 0.07, 2000, 1.2); tone(440, 0.06, 'sine', 0.04); },
    spread: function () { noiseBurst(0.2, 0.07, 900, 0.8); },
    steady: function () { tone(880, 0.10, 'sine', 0.13); tone(1320, 0.12, 'sine', 0.08, now() + 0.04); },
    good: function () { tone(700, 0.09, 'sine', 0.11); },
    miss: function () { tone(220, 0.16, 'triangle', 0.12); noiseBurst(0.08, 0.06, 400, 1); },
    stamp: function () { tone(120, 0.16, 'sine', 0.22); noiseBurst(0.07, 0.12, 300, 0.8); },
    seal: function () { tone(92, 0.3, 'sine', 0.26); noiseBurst(0.11, 0.14, 260, 0.7); tone(660, 0.3, 'sine', 0.04, now() + 0.05); },
    mark: function () { noiseBurst(0.07, 0.07, 3200, 1.6); },
    raindrop: function () { tone(1100, 0.08, 'sine', 0.07); tone(700, 0.1, 'sine', 0.05, now() + 0.05); },
    candle: function () { noiseBurst(0.22, 0.09, 700, 0.8); },
    cough: function () { noiseBurst(0.16, 0.1, 420, 1.2); },
    patrol: function () { for (var i = 0; i < 4; i++) tone(120 + (i % 2) * 20, 0.07, 'sine', 0.09, now() + i * 0.16); noiseBurst(0.07, 0.05, 600, 1, now() + 0.16); },
    drum: function () { tone(84, 0.34, 'sine', 0.24); tone(126, 0.2, 'sine', 0.1, now() + 0.02); noiseBurst(0.06, 0.08, 240, 0.8); },
    heartbeat: function () { tone(72, 0.14, 'sine', 0.18); tone(64, 0.14, 'sine', 0.14, now() + 0.18); },
    board: function () { for (var i = 0; i < 5; i++) tone(86, 0.22, 'sine', 0.2, now() + i * 0.12); noiseBurst(0.12, 0.08, 260, 0.8, now() + 0.02); },
    gong: function () { tone(196, 1.4, 'sine', 0.16); tone(294, 1.2, 'sine', 0.1, now() + 0.01); tone(392, 1.0, 'sine', 0.08, now() + 0.02); tone(523, 0.8, 'sine', 0.05, now() + 0.03); },
    bell: function () { tone(1174, 1.2, 'sine', 0.09); tone(1568, 0.9, 'sine', 0.05, now() + 0.02); },
    win: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.32, 'sine', 0.11, now() + i * 0.11); }); },
    fail: function () { [392, 330, 262, 196].forEach(function (f, i) { tone(f, 0.34, 'sine', 0.1, now() + i * 0.13); }); },
    rank: function () { [659, 784, 988].forEach(function (f, i) { tone(f, 0.22, 'sine', 0.1, now() + i * 0.09); }); },
    reveal: function () { tone(523, 0.3, 'sine', 0.1); tone(784, 0.4, 'sine', 0.1, now() + 0.12); },
    coin: function () { tone(1318, 0.06, 'sine', 0.08); tone(1760, 0.09, 'sine', 0.07, now() + 0.05); },
    warn: function () { tone(330, 0.12, 'triangle', 0.1); tone(330, 0.12, 'triangle', 0.1, now() + 0.18); },
    ink: function () { noiseBurst(0.14, 0.07, 700, 1); }
  };
  function synthSfx(name) { try { (SYNTH[name] || SYNTH.tap)(); } catch (e) { /* ignore */ } }
  function synthStopAll() {
    Object.keys(synthNodes).forEach(function (k) { try { synthNodes[k].stop ? synthNodes[k].stop() : synthNodes[k].disconnect(); } catch (e) { } try { synthNodes[k].disconnect && synthNodes[k].disconnect(); } catch (e2) { } delete synthNodes[k]; });
    synthTimers.forEach(function (t) { clearTimeout(t); }); synthTimers = [];
  }
  function startNoiseLoop(kind, freq, q, gain, lfoRate) {
    if (!canPlay() || synthNodes[kind]) return;
    try {
      var src = ctx.createBufferSource(); src.buffer = noise(); src.loop = true;
      var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q || 0.6;
      var g = ctx.createGain(); g.gain.value = gain;
      var lfo = null, lg = null;
      if (lfoRate) { lfo = ctx.createOscillator(); lg = ctx.createGain(); lfo.frequency.value = lfoRate; lg.gain.value = gain * 0.35; lfo.connect(lg); lg.connect(g.gain); lfo.start(); }
      src.connect(f); f.connect(g); g.connect(ambGain || master);
      src.start();
      synthNodes[kind] = { stop: function () { try { src.stop(); } catch (e) { } try { if (lfo) lfo.stop(); } catch (e2) { } } };
    } catch (e) { /* ignore */ }
  }
  function startPad(kind, root, gain) {
    if (!canPlay() || synthNodes[kind]) return;
    try {
      var g = ctx.createGain(); g.gain.value = 1; g.connect(musicGain || master);
      var freqs = kind === 'night' ? [root, root * 1.5, root * 2.01] : [root, root * 1.25, root * 1.5];
      var st = [];
      freqs.forEach(function (f, i) {
        var o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
        var og = ctx.createGain(); og.gain.value = (i === 0 ? 1 : 0.55) * (gain || 0.035);
        var lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.08 + i * 0.03; lg.gain.value = 0.35; lfo.connect(lg); lg.connect(og.gain); lfo.start();
        o.connect(og); og.connect(g); o.start();
        st.push({ stop: function () { try { o.stop(); lfo.stop(); } catch (e) { } } });
      });
      synthNodes[kind] = { stop: function () { st.forEach(function (s) { s.stop(); }); try { g.disconnect(); } catch (e) { } } };
    } catch (e) { /* ignore */ }
  }
  function synthAmb(name) {
    if (!canPlay() || !name || name === 'none') return;
    if (name === 'rain' || name === 'rain-heavy') { startNoiseLoop('rain', name === 'rain-heavy' ? 1800 : 2600, 0.5, 0.11, 0.4); startNoiseLoop('rain2', 700, 0.8, 0.06, 0.2); }
    else if (name === 'wind') startNoiseLoop('wind', 420, 0.9, 0.1, 0.18);
    else if (name === 'candle') startNoiseLoop('candle', 900, 1.2, 0.025, 0.6);
    else if (name === 'crowd') startNoiseLoop('crowd', 520, 0.5, 0.07, 0.25);
    else if (name === 'night') startNoiseLoop('night', 320, 0.7, 0.035, 0.12);
    else if (name === 'day') startNoiseLoop('day', 1400, 0.5, 0.025, 0.10);
  }
  function synthBgm(name) {
    if (!canPlay() || !name || name === 'none') return;
    if (name === 'day') startPad('bgmday', 146.83, 0.03);
    else if (name === 'night') startPad('bgmnight', 110, 0.032);
    else if (name === 'ending') startPad('bgmending', 146.83, 0.034);
    else if (name === 'reveal') startPad('bgmreveal', 130.81, 0.03);
  }

  /* ------------------------------------------------------------ asset buffers (WebAudio) */
  function loadManifest() {
    if (manifestTried) return; manifestTried = true;
    try {
      fetch('assets/audio/manifest.json', { cache: 'force-cache' }).then(function (r) { if (!r.ok) throw new Error('manifest'); return r.json(); }).then(function (m) {
        var files = m && m.files;
        if (!files || typeof files !== 'object') throw new Error('no files');
        Object.keys(files).forEach(function (id) {
          var v = files[id]; var fn = typeof v === 'string' ? v : (v && (v.file || v.src));
          if (fn) assetMap[id] = 'assets/audio/' + String(fn).replace(/^assets\/audio\//, '');
        });
        assetMode = Object.keys(assetMap).length > 0;
        if (wantBgm && wantBgm !== 'none') playBgm(wantBgm, true);
        if (wantAmb && wantAmb !== 'none') playAmb(wantAmb, true);
      }).catch(function () { assetMode = false; });
    } catch (e) { assetMode = false; }
  }
  function getBuffer(key, cb) {
    if (buffers[key]) { cb(buffers[key]); return; }
    if (failed[key] || !ctx) { cb(null); return; }
    var url = assetMap[key];
    if (!url) { cb(null); return; }
    if (loading[key]) { loading[key].push(cb); return; }
    loading[key] = [cb];
    try {
      fetch(url).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.arrayBuffer(); }).then(function (ab) {
        return new Promise(function (res, rej) { try { ctx.decodeAudioData(ab, res, rej); } catch (e) { rej(e); } });
      }).then(function (buf) {
        buffers[key] = buf; var cbs = loading[key] || []; delete loading[key];
        cbs.forEach(function (fn) { try { fn(buf); } catch (e) { } });
      }).catch(function () {
        failed[key] = true; var cbs = loading[key] || []; delete loading[key];
        cbs.forEach(function (fn) { try { fn(null); } catch (e) { } });
      });
    } catch (e) { failed[key] = true; delete loading[key]; cb(null); }
  }
  function playBuffer(key, opts, cb) {
    if (!canPlay()) { if (cb) cb(null); return; }
    getBuffer(key, function (buf) {
      if (!canPlay()) { if (cb) cb(null); return; }
      if (!buf) { if (cb) cb(null); return; }
      try {
        var src = ctx.createBufferSource(); src.buffer = buf; src.loop = !!opts.loop;
        var g = ctx.createGain(); g.gain.value = opts.gain != null ? opts.gain : 1;
        src.connect(g); g.connect(opts.bus || sfxGain || master);
        src.start(0);
        if (cb) cb({ src: src, gain: g });
      } catch (e) { if (cb) cb(null); }
    });
  }
  function stopNode(n) { if (!n) return; try { n.src.stop(); } catch (e) { } try { n.src.disconnect(); n.gain.disconnect(); } catch (e2) { } }

  /* ------------------------------------------------------------ amb / bgm */
  function playBgm(name, force) {
    wantBgm = name || 'none';
    if (!canPlay()) return;
    if (!force) { synthStopAll(); }
    if (currentBgm) { stopNode(currentBgm); currentBgm = null; }
    if (!wantBgm || wantBgm === 'none') return;
    if (assetMode && BGM_FILE[wantBgm]) {
      playBuffer(BGM_FILE[wantBgm], { loop: true, gain: 1, bus: musicGain }, function (node) {
        if (node) { currentBgm = node; return; }
        synthBgm(wantBgm);
      });
    } else synthBgm(wantBgm);
  }
  function playAmb(name, force) {
    wantAmb = name || 'none';
    if (!canPlay()) return;
    if (currentAmb) { stopNode(currentAmb); currentAmb = null; }
    if (!wantAmb || wantAmb === 'none') return;
    if (assetMode && AMB_FILE[wantAmb]) {
      playBuffer(AMB_FILE[wantAmb], { loop: true, gain: 1, bus: ambGain }, function (node) {
        if (node) { currentAmb = node; return; }
        synthAmb(wantAmb);
      });
    } else synthAmb(wantAmb);
  }

  /* ------------------------------------------------------------ public API */
  K.init = function (s) {
    if (s) { settings.sfx = s.sfx !== false; settings.music = s.music !== false; }
  };
  K.apply = function (s) {
    if (!s) return;
    settings.sfx = s.sfx !== false; settings.music = s.music !== false;
    if (!settings.sfx || !settings.music) { K.stopAll(); }
  };
  K.setLang = function () { };
  K.onVisibility = function (visible) {
    hidden = !visible;
    try {
      if (hidden) { if (ctx && ctx.state === 'running') ctx.suspend(); }
      else if (unlocked) { resume(); if (wantBgm !== 'none' && !currentBgm) playBgm(wantBgm, true); if (wantAmb !== 'none' && !currentAmb) playAmb(wantAmb, true); }
    } catch (e) { /* ignore */ }
  };
  K.unlock = function () {
    if (unlocked) { resume(); return; }
    unlocked = true;
    ensureCtx(); resume(); loadManifest();
    if (wantBgm !== 'none' && !currentBgm) playBgm(wantBgm, true);
    if (wantAmb !== 'none' && !currentAmb) playAmb(wantAmb, true);
  };
  K.sfx = function (name) {
    if (!settings.sfx || !name) return;
    if (!unlocked) return; // wait for a real user gesture
    if (!ctx) ensureCtx();
    resume();
    if (assetMode) {
      var key = ALIAS[name] || name;
      if (key && assetMap[key]) {
        playBuffer(key, { loop: false, gain: 1, bus: sfxGain }, function (node) { if (!node) synthSfx(name); });
        return;
      }
    }
    synthSfx(name);
  };
  K.play = K.sfx;
  K.amb = function (name) {
    wantAmb = name || 'none';
    if (!settings.sfx || !settings.music || wantAmb === 'none') { if (currentAmb) { stopNode(currentAmb); currentAmb = null; } return; }
    if (!unlocked) return;
    playAmb(wantAmb, true);
  };
  K.bgm = function (name) {
    wantBgm = name || 'none';
    if (!settings.sfx || !settings.music || wantBgm === 'none') { if (currentBgm) { stopNode(currentBgm); currentBgm = null; } return; }
    if (!unlocked) return;
    playBgm(wantBgm, true);
  };
  K.stopMusic = function () {
    wantBgm = 'none'; wantAmb = 'none';
    if (currentBgm) { stopNode(currentBgm); currentBgm = null; }
    if (currentAmb) { stopNode(currentAmb); currentAmb = null; }
    synthStopAll();
  };
  K.stopAll = function () { K.stopMusic(); };
  K.isUnlocked = function () { return unlocked; };
  K.isAssetMode = function () { return assetMode; };

  function firstGesture() {
    K.unlock();
    document.removeEventListener('pointerdown', firstGesture, true);
    document.removeEventListener('keydown', firstGesture, true);
    document.removeEventListener('touchstart', firstGesture, true);
  }
  try {
    document.addEventListener('pointerdown', firstGesture, true);
    document.addEventListener('keydown', firstGesture, true);
    document.addEventListener('touchstart', firstGesture, true);
  } catch (e) { /* ignore */ }
})();
