/*!
 * 金榜 / The Golden List — 金榜与落榜者（classic IIFE，无依赖、无 fetch）
 * - 故事默认展开（无 JS）；JS 初始化后收起，点名字展开/收起（aria-expanded）
 * - 并置 / 只看金榜 / 只看落榜（原生 radio，键盘可用；URL ?view=both|gold|out）
 * - 无 JS：CSS :has() 仍可筛选；折叠与“全部展开”隐藏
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
    var root = document.querySelector('[data-interaction="list"]');
    if (!root || root.getAttribute('data-ix-ready') === '1') return;

    var cfgEl = root.querySelector('script.interaction-data[data-list-config]');
    if (!cfgEl) return;

    var cfg;
    try {
      cfg = JSON.parse(cfgEl.textContent || '{}');
    } catch (e) {
      return;
    }
    if (!cfg || !Array.isArray(cfg.views)) return;

    var radios = Array.prototype.slice.call(root.querySelectorAll('input[name="jg-list-view"]'));
    var persons = Array.prototype.slice.call(root.querySelectorAll('[data-person]'));
    var groups = Array.prototype.slice.call(root.querySelectorAll('[data-list-group]'));
    var toggleAllBtn = root.querySelector('[data-list-toggle-all]');
    var statusEl = root.querySelector('[data-list-status]');
    if (!radios.length || !persons.length) return;

    var views = cfg.views;
    var defaultView = cfg.defaultView && views.indexOf(cfg.defaultView) !== -1 ? cfg.defaultView : 'both';
    var view = defaultView;

    function getBtn(person) {
      return person.querySelector('[data-person-toggle]');
    }
    function getBody(person) {
      return person.querySelector('[data-person-body]');
    }
    function getHint(person) {
      return person.querySelector('[data-person-hint]');
    }

    function isExpanded(person) {
      var btn = getBtn(person);
      return !!(btn && btn.getAttribute('aria-expanded') === 'true');
    }

    function setExpanded(person, open) {
      var btn = getBtn(person);
      var body = getBody(person);
      var hint = getHint(person);
      if (!btn || !body) return;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) body.removeAttribute('hidden');
      else body.setAttribute('hidden', '');
      if (hint) hint.textContent = open ? cfg.hints.collapse : cfg.hints.expand;
    }

    function groupForSide(side) {
      for (var i = 0; i < groups.length; i++) {
        if (groups[i].getAttribute('data-list-group') === side) return groups[i];
      }
      return null;
    }

    function visiblePersons() {
      return persons.filter(function (p) {
        var side = p.getAttribute('data-side');
        var group = groupForSide(side);
        return group && !group.hidden;
      });
    }

    function allVisibleExpanded() {
      var list = visiblePersons();
      if (!list.length) return false;
      return list.every(isExpanded);
    }

    function updateToggleAll() {
      if (!toggleAllBtn) return;
      var allOpen = allVisibleExpanded();
      toggleAllBtn.setAttribute('aria-expanded', allOpen ? 'true' : 'false');
      toggleAllBtn.textContent = allOpen ? cfg.toggleAll.collapse : cfg.toggleAll.expand;
    }

    function applyFilter() {
      groups.forEach(function (g) {
        var side = g.getAttribute('data-list-group');
        var show = view === 'both' || view === side;
        if (show) g.removeAttribute('hidden');
        else g.setAttribute('hidden', '');
      });
      updateToggleAll();
    }

    function isDefault() {
      return view === defaultView;
    }

    function readUrl() {
      var params = new URLSearchParams(window.location.search);
      var v = params.get('view');
      if (v && views.indexOf(v) !== -1) view = v;
    }

    function applyUrl() {
      if (!window.history || typeof window.history.replaceState !== 'function') return;
      var params = new URLSearchParams(window.location.search);
      if (isDefault()) {
        params.delete('view');
      } else {
        params.set('view', view);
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

    function syncRadios() {
      radios.forEach(function (r) {
        r.checked = r.value === view;
      });
    }

    function setStatus(base, note) {
      if (!statusEl) return;
      var text = cfg.status[view] || '';
      if (note) text = text + ' ' + note;
      statusEl.textContent = text;
    }

    function statusFor(base) {
      return cfg.status[view] || base || '';
    }

    radios.forEach(function (r) {
      r.addEventListener('change', function () {
        if (!r.checked) return;
        if (r.value === view) return;
        view = r.value;
        syncRadios();
        applyUrl();
        applyFilter();
        setStatus(statusFor());
      });
    });

    persons.forEach(function (person) {
      var btn = getBtn(person);
      if (!btn) return;
      btn.addEventListener('click', function () {
        var open = !isExpanded(person);
        setExpanded(person, open);
        updateToggleAll();
      });
    });

    if (toggleAllBtn) {
      toggleAllBtn.addEventListener('click', function () {
        var list = visiblePersons();
        if (!list.length) return;
        var expand = !allVisibleExpanded();
        list.forEach(function (p) { setExpanded(p, expand); });
        updateToggleAll();
        setStatus(statusFor(), expand ? cfg.notes.allExpanded : cfg.notes.allCollapsed);
      });
    }

    root.classList.add('is-enhanced');
    root.setAttribute('data-ix-ready', '1');

    /* 初始化：全部收起（无 JS 时默认展开） */
    persons.forEach(function (p) { setExpanded(p, false); });

    readUrl();
    syncRadios();
    applyFilter();
    setStatus(statusFor());
    applyUrl();
  }

  ready(init);
})();
