/*!
 * 金榜 / The Golden List — 五道闸门（classic IIFE，无依赖、无 fetch）
 * - 数据：服务端渲染的默认档案 + 每个非默认时代的 <template data-gates-template="era"> 骨架；
 *   家世（不改变已刊录取率）只填充档案里的四个槽位（data-fam）。这样 HTML 体积可控。
 * - 状态写入 URL：?era=<id>&family=<id>（replaceState，保留其他参数与 hash）
 * - 复制档案链接（Clipboard API + textarea 回退）；重置；结果区 aria-live
 */
(function () {
  'use strict';

  function ready(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn, { once: true });
    } else {
      fn();
    }
  }

  function init() {
    var root = document.querySelector('[data-interaction="gates"]');
    if (!root || root.getAttribute('data-ix-ready') === '1') return;

    var result = root.querySelector('[data-gates-result]');
    var copyBtn = root.querySelector('[data-gates-copy]');
    var resetBtn = root.querySelector('[data-gates-reset]');
    var shareEl = root.querySelector('[data-gates-share]');
    var statusEl = root.querySelector('[data-gates-status]');
    var cfgEl = root.querySelector('script.interaction-data[data-gates-config]');
    if (!result || !cfgEl) return;

    var cfg;
    try {
      cfg = JSON.parse(cfgEl.textContent || '{}');
    } catch (e) {
      return;
    }
    if (!cfg || !cfg.defaults || !Array.isArray(cfg.eras) || !Array.isArray(cfg.families)) return;
    if (!cfg.families.length || typeof cfg.families[0] !== 'object') return;

    var radios = Array.prototype.slice.call(
      root.querySelectorAll('input[name="jg-era"], input[name="jg-family"]')
    );
    if (!radios.length) return;

    var famById = {};
    cfg.families.forEach(function (f) { if (f && f.id) famById[f.id] = f; });

    var state = { era: cfg.defaults.era, family: cfg.defaults.family };
    var defaultHtml = result.innerHTML;
    var renderedEra = cfg.defaults.era;
    var renderedFamily = cfg.defaults.family;
    var copyTimer = null;

    function isDefault() {
      return state.era === cfg.defaults.era && state.family === cfg.defaults.family;
    }

    function readUrl() {
      var params = new URLSearchParams(window.location.search);
      var era = params.get('era');
      var family = params.get('family');
      if (era && cfg.eras.indexOf(era) !== -1) state.era = era;
      if (family && famById[family]) state.family = family;
    }

    function applyUrl() {
      if (!window.history || typeof window.history.replaceState !== 'function') return;
      var params = new URLSearchParams(window.location.search);
      if (isDefault()) {
        params.delete('era');
        params.delete('family');
      } else {
        params.set('era', state.era);
        params.set('family', state.family);
      }
      var qs = params.toString();
      var next = window.location.pathname + (qs ? '?' + qs : '') + window.location.hash;
      var current = window.location.pathname + window.location.search + window.location.hash;
      if (next !== current) {
        try {
          window.history.replaceState(null, '', next);
        } catch (e) {
          /* ignore */
        }
      }
    }

    function shareQuery() {
      return '?era=' + encodeURIComponent(state.era) + '&family=' + encodeURIComponent(state.family) + '#gates';
    }

    function fullShareUrl() {
      var params = new URLSearchParams(window.location.search);
      params.set('era', state.era);
      params.set('family', state.family);
      var origin = window.location.origin && window.location.origin !== 'null' ? window.location.origin : '';
      return origin + window.location.pathname + '?' + params.toString() + '#gates';
    }

    function syncRadios() {
      radios.forEach(function (r) {
        if (r.name === 'jg-era') r.checked = r.value === state.era;
        else if (r.name === 'jg-family') r.checked = r.value === state.family;
      });
    }

    function updateShare() {
      if (shareEl) shareEl.textContent = shareQuery();
    }

    function fillFamily(fam) {
      if (!fam) return;
      var tail = String(cfg.familyTail || '')
        .replace('{desc}', fam.desc || '')
        .replace('{note}', fam.note || '');
      var nodes = result.querySelectorAll('[data-fam]');
      for (var i = 0; i < nodes.length; i++) {
        var key = nodes[i].getAttribute('data-fam');
        if (key === 'box-name' || key === 'you-name') nodes[i].textContent = fam.name || '';
        else if (key === 'box-desc') nodes[i].textContent = fam.desc || '';
        else if (key === 'facets') nodes[i].textContent = fam.facets || '';
        else if (key === 'you-tail') nodes[i].textContent = tail;
      }
    }

    function render(opts) {
      opts = opts || {};
      var eraChanged = state.era !== renderedEra;
      if (eraChanged) {
        if (state.era === cfg.defaults.era) {
          result.innerHTML = defaultHtml;
        } else {
          var tpls = root.querySelectorAll('template[data-gates-template]');
          var tpl = null;
          for (var i = 0; i < tpls.length; i++) {
            if (tpls[i].getAttribute('data-gates-template') === state.era) { tpl = tpls[i]; break; }
          }
          if (!tpl || !tpl.content) return false;
          result.innerHTML = '';
          result.appendChild(tpl.content.cloneNode(true));
        }
        renderedEra = state.era;
      }
      if (eraChanged || state.family !== renderedFamily) {
        fillFamily(famById[state.family] || cfg.families[0]);
        renderedFamily = state.family;
      }
      updateShare();
      if (opts.animate && result.classList) {
        result.classList.remove('is-swapping');
        /* force reflow so the animation restarts */
        void result.offsetWidth;
        result.classList.add('is-swapping');
      }
      return true;
    }

    function announce(text) {
      if (statusEl) statusEl.textContent = text || '';
    }

    function clearCopyTimer() {
      if (copyTimer) {
        window.clearTimeout(copyTimer);
        copyTimer = null;
      }
    }

    function resetCopyButton() {
      clearCopyTimer();
      if (copyBtn) copyBtn.textContent = cfg.copy.copyBtn;
    }

    function legacyCopy(text) {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.setAttribute('aria-hidden', 'true');
        ta.style.position = 'fixed';
        ta.style.top = '-1000px';
        ta.style.left = '0';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        if (ta.setSelectionRange) ta.setSelectionRange(0, text.length);
        var ok = false;
        try {
          ok = document.execCommand('copy');
        } catch (e) {
          ok = false;
        }
        document.body.removeChild(ta);
        return !!ok;
      } catch (e) {
        return false;
      }
    }

    function copyText(text) {
      if (
        navigator.clipboard &&
        typeof navigator.clipboard.writeText === 'function' &&
        window.isSecureContext !== false
      ) {
        return navigator.clipboard.writeText(text).then(
          function () { return true; },
          function () { return legacyCopy(text); }
        );
      }
      return Promise.resolve(legacyCopy(text));
    }

    function onChange() {
      var nextEra = state.era;
      var nextFamily = state.family;
      radios.forEach(function (r) {
        if (!r.checked) return;
        if (r.name === 'jg-era') nextEra = r.value;
        else if (r.name === 'jg-family') nextFamily = r.value;
      });
      if (nextEra === state.era && nextFamily === state.family) return;
      state.era = nextEra;
      state.family = nextFamily;
      resetCopyButton();
      announce('');
      syncRadios();
      applyUrl();
      render({ animate: true });
    }

    radios.forEach(function (r) {
      r.addEventListener('change', onChange);
    });

    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var url = fullShareUrl();
        copyText(url).then(function (ok) {
          if (ok) {
            announce(cfg.copy.copyOk);
            copyBtn.textContent = cfg.copy.copied;
            clearCopyTimer();
            copyTimer = window.setTimeout(function () {
              copyBtn.textContent = cfg.copy.copyBtn;
              copyTimer = null;
            }, 2600);
          } else {
            announce(cfg.copy.copyFail + ' ' + url);
          }
        });
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        resetCopyButton();
        state.era = cfg.defaults.era;
        state.family = cfg.defaults.family;
        syncRadios();
        applyUrl();
        render({ animate: true });
        announce(cfg.copy.resetDone);
      });
    }

    root.setAttribute('data-ix-ready', '1');
    root.classList.add('is-enhanced');

    /* 初始化：读取 URL；非法参数清理；仅在状态与默认档案不同时更新 DOM */
    readUrl();
    applyUrl();
    syncRadios();
    if (state.era !== renderedEra) {
      render({ animate: false });
    } else if (state.family !== renderedFamily) {
      fillFamily(famById[state.family] || cfg.families[0]);
      renderedFamily = state.family;
      updateShare();
    } else {
      updateShare();
    }
  }

  ready(init);
})();
