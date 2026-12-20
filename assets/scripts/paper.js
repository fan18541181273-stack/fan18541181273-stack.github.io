/*!
 * 金榜 / The Golden List — 一张朱卷的解剖（classic IIFE，无依赖、无 fetch）
 * - 字段按钮：aria-pressed + 原生 button（Tab / Enter / Space 可用）
 * - 面板容器 aria-live="polite"；切换时只显示当前字段的三段解读
 * - URL 状态：?field=<id>（replaceState，保留其他参数与 hash）
 * - 无 JS：七个面板全部展开（由 CSS :not(.is-enhanced) 保证）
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
    var root = document.querySelector('[data-interaction="paper"]');
    if (!root || root.getAttribute('data-ix-ready') === '1') return;

    var cfgEl = root.querySelector('script.interaction-data[data-paper-config]');
    var buttons = Array.prototype.slice.call(root.querySelectorAll('[data-paper-field]'));
    var panels = Array.prototype.slice.call(root.querySelectorAll('[data-paper-panel]'));
    var panelWrap = root.querySelector('[data-paper-panels]');
    if (!cfgEl || !buttons.length || !panels.length) return;

    var cfg;
    try {
      cfg = JSON.parse(cfgEl.textContent || '{}');
    } catch (e) {
      return;
    }

    var ids = buttons.map(function (b) { return b.getAttribute('data-paper-field'); });
    var defaultField = cfg && ids.indexOf(cfg.defaultField) !== -1 ? cfg.defaultField : ids[0];
    var active = defaultField;

    function isDefault() {
      return active === defaultField;
    }

    function readUrl() {
      var params = new URLSearchParams(window.location.search);
      var field = params.get('field');
      if (field && ids.indexOf(field) !== -1) active = field;
    }

    function applyUrl() {
      if (!window.history || typeof window.history.replaceState !== 'function') return;
      var params = new URLSearchParams(window.location.search);
      if (isDefault()) {
        params.delete('field');
      } else {
        params.set('field', active);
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

    function setActive(id, opts) {
      if (ids.indexOf(id) === -1) return;
      var changed = id !== active;
      active = id;
      buttons.forEach(function (btn) {
        var on = btn.getAttribute('data-paper-field') === id;
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.classList.toggle('is-active', on);
      });
      panels.forEach(function (panel) {
        var on = panel.getAttribute('data-paper-panel') === id;
        panel.classList.toggle('is-active', on);
        if (on) panel.removeAttribute('hidden');
        else panel.setAttribute('hidden', '');
      });
      root.setAttribute('data-active-field', id);
      if (!opts || opts.syncUrl !== false) applyUrl();
      return changed;
    }

    function maybeScrollPanel() {
      if (!panelWrap) return;
      if (!window.matchMedia || !window.matchMedia('(max-width: 700px)').matches) return;
      var rect = panelWrap.getBoundingClientRect();
      var vh = window.innerHeight || document.documentElement.clientHeight || 0;
      if (!vh) return;
      if (rect.top > vh * 0.72 || rect.bottom < 48) {
        var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        try {
          panelWrap.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        } catch (e) {
          panelWrap.scrollIntoView();
        }
      }
    }

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function (ev) {
        var id = btn.getAttribute('data-paper-field');
        if (!id) return;
        var changed = setActive(id);
        if (changed && ev && ev.detail > 0) maybeScrollPanel();
      });
    });

    root.classList.add('is-enhanced');
    root.setAttribute('data-ix-ready', '1');

    readUrl();
    setActive(active, { syncUrl: false });
    applyUrl();
  }

  ready(init);
})();
