/* 科举模拟 / KEJU SIMULATOR + 金榜 deep read — app.js (classic script, no dependencies; one optional HEAD probe for the trailer) */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var reduceMotion = false;
  try {
    reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) {}

  var onReady = function (fn) {
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', fn, { once: true });
    else fn();
  };

  /* ---------------------------------------------------------------- */
  /* Language memory + switch links preserve hash / query              */
  /* ---------------------------------------------------------------- */
  function initLanguage() {
    try {
      // Remember a language chosen via a root-cover button.
      Array.prototype.forEach.call(doc.querySelectorAll('[data-root-lang]'), function (a) {
        a.addEventListener('click', function () {
          try {
            localStorage.setItem('jg-lang', a.getAttribute('data-root-lang'));
          } catch (e) {}
        });
      });
    } catch (e) {}

    // Switching language writes the preference; links carry current query/hash.
    var switches = doc.querySelectorAll('[data-lang-switch]');
    Array.prototype.forEach.call(switches, function (a) {
      var base = a.getAttribute('href');
      if (!base) return;
      a.setAttribute('data-base-href', base);
      try {
        var sp = new URLSearchParams(window.location.search);
        sp.delete('lang');
        var qs = sp.toString();
        a.setAttribute('href', base + (qs ? '?' + qs : '') + (window.location.hash || ''));
      } catch (e) {}
      a.addEventListener('click', function () {
        try {
          var target = a.getAttribute('data-lang-target');
          if (target) localStorage.setItem('jg-lang', target);
        } catch (e) {}
      });
    });
  }

  /* ---------------------------------------------------------------- */
  /* Header state + mobile menu                                        */
  /* ---------------------------------------------------------------- */
  function initHeader() {
    var header = doc.querySelector('[data-site-header]');
    if (header) {
      var onScroll = function () {
        header.classList.toggle('is-scrolled', window.scrollY > 10);
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    var toggle = doc.querySelector('[data-menu-toggle]');
    var nav = doc.querySelector('[data-site-nav]');
    if (!toggle || !nav) return;

    var openLabel = toggle.getAttribute('aria-label') || '打开菜单';
    var closeLabel = openLabel.indexOf('Close') === 0 || openLabel.indexOf('关闭') === 0 ? openLabel : null;
    // Derive the close label from the visible text / language.
    var isZh = /^zh/i.test(root.lang || '');
    if (!closeLabel) closeLabel = isZh ? '关闭菜单' : 'Close menu';
    var openLabelFinal = isZh ? '打开菜单' : 'Open menu';

    function setOpen(open, returnFocus) {
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? closeLabel : openLabelFinal);
      nav.classList.toggle('is-open', open);
      if (open && !reduceMotion) {
        var first = nav.querySelector('a');
        if (first) {
          window.requestAnimationFrame(function () {
            try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); }
          });
        }
      }
      if (!open && returnFocus) {
        try { toggle.focus({ preventScroll: true }); } catch (e) { toggle.focus(); }
      }
    }

    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      setOpen(!open, false);
    });

    doc.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false, true);
      }
    });

    nav.addEventListener('click', function (ev) {
      var link = ev.target && ev.target.closest ? ev.target.closest('a') : null;
      if (link && !link.hasAttribute('data-lang-switch')) setOpen(false, false);
    });

    doc.addEventListener('click', function (ev) {
      if (toggle.getAttribute('aria-expanded') !== 'true') return;
      if (header && !header.contains(ev.target)) setOpen(false, false);
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 900 && toggle.getAttribute('aria-expanded') === 'true') setOpen(false, false);
    });
  }

  /* ---------------------------------------------------------------- */
  /* Exhibition reading progress + active chapter                      */
  /* ---------------------------------------------------------------- */
  function initReadingProgress() {
    var chapters = Array.prototype.slice.call(doc.querySelectorAll('.chapter'));
    if (!chapters.length) return;
    var readBar = doc.querySelector('[data-read-progress]');
    var sideBar = doc.querySelector('[data-progress-bar]');
    var text = doc.querySelector('[data-progress-text]');
    var tocLinks = Array.prototype.slice.call(doc.querySelectorAll('[data-toc-link]'));
    var tocList = doc.querySelector('.ex-toc .toc-list');
    if (!readBar && !sideBar) return;

    var header = doc.querySelector('[data-site-header]');
    var headerH = header ? header.offsetHeight : 64;
    var lastActive = null;
    var ticking = false;

    function absTop(el) {
      return el.getBoundingClientRect().top + window.scrollY;
    }

    function update() {
      ticking = false;
      headerH = header ? header.offsetHeight : 64;
      var scrollY = window.scrollY || window.pageYOffset || 0;
      var first = chapters[0];
      var last = chapters[chapters.length - 1];
      var start = absTop(first) - 150;
      var end = absTop(last) + last.offsetHeight - window.innerHeight * 0.62;
      var p = (scrollY - start) / Math.max(1, end - start);
      p = Math.max(0, Math.min(1, p));
      var pct = Math.round(p * 100);
      if (readBar) readBar.style.width = pct + '%';
      if (sideBar) sideBar.style.width = pct + '%';
      if (text) text.textContent = pct + '%';

      var probe = scrollY + headerH + Math.min(180, window.innerHeight * 0.28);
      var active = null;
      for (var i = 0; i < chapters.length; i++) {
        if (absTop(chapters[i]) <= probe) active = chapters[i];
        else break;
      }
      var activeNum = active ? active.getAttribute('data-chapter') : null;
      if (activeNum !== lastActive) {
        lastActive = activeNum;
        tocLinks.forEach(function (a) {
          var on = activeNum && a.getAttribute('data-toc-link') === activeNum;
          a.classList.toggle('is-active', !!on);
          if (on) a.setAttribute('aria-current', 'location');
          else a.removeAttribute('aria-current');
        });
        // Bring the active chip into view in the mobile horizontal TOC.
        if (activeNum && tocList && tocList.scrollWidth > tocList.clientWidth + 4) {
          var activeLink = tocList.querySelector('[data-toc-link="' + activeNum + '"]');
          if (activeLink) {
            var left = activeLink.offsetLeft - (tocList.clientWidth - activeLink.offsetWidth) / 2;
            left = Math.max(0, Math.min(tocList.scrollWidth - tocList.clientWidth, left));
            try {
              tocList.scrollTo({ left: left, behavior: reduceMotion ? 'auto' : 'smooth' });
            } catch (e) {
              tocList.scrollLeft = left;
            }
          }
        }
      }
    }

    function requestUpdate() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
    window.addEventListener('load', requestUpdate);
    if (doc.fonts && doc.fonts.ready && doc.fonts.ready.then) {
      doc.fonts.ready.then(requestUpdate).catch(function () {});
    }
    update();
    // Late layout shifts (fonts/images) can move chapter offsets.
    window.setTimeout(requestUpdate, 600);
    window.setTimeout(requestUpdate, 1600);
  }

  /* ---------------------------------------------------------------- */
  /* Reveal on scroll (opt-in, safe fallbacks, off for reduced motion) */
  /* ---------------------------------------------------------------- */
  function initReveal() {
    var items = Array.prototype.slice.call(doc.querySelectorAll('.reveal'));
    if (!items.length) return;
    var showAll = function () {
      items.forEach(function (el) { el.classList.add('is-in'); });
    };
    if (reduceMotion || !('IntersectionObserver' in window)) {
      showAll();
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.06 }
    );
    items.forEach(function (el) { io.observe(el); });
    // Safety net: never leave content hidden if the observer misbehaves.
    window.setTimeout(showAll, 2200);
  }

  /* ---------------------------------------------------------------- */
  /* Deep links: re-anchor after fonts/interactions settle layout      */
  /* ---------------------------------------------------------------- */
  function initDeepLinkAnchor() {
    var hash = window.location.hash;
    if (!hash || hash.length < 2) return;
    var id = hash.slice(1);
    try { id = decodeURIComponent(id); } catch (e) {}
    var el = doc.getElementById(id);
    if (!el) return;

    var userMoved = false;
    var markMoved = function () { userMoved = true; };
    ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(function (evt) {
      window.addEventListener(evt, markMoved, { passive: true, once: true });
    });

    function targetY() {
      var header = doc.querySelector('[data-site-header]');
      var headerH = header ? header.offsetHeight : 64;
      var toc = doc.querySelector('.side-toc');
      var extra = 20;
      if (window.innerWidth <= 900 && toc && toc.offsetParent !== null) extra = toc.offsetHeight + 10;
      return Math.max(0, el.getBoundingClientRect().top + window.scrollY - headerH - extra);
    }

    function realign(force) {
      if (userMoved && !force) return;
      var y = targetY();
      if (Math.abs(window.scrollY - y) > 3) {
        // Force an instant realign even when the stylesheet sets scroll-behavior: smooth.
        var rootEl = doc.documentElement;
        var prev = rootEl.style.scrollBehavior;
        try {
          rootEl.style.scrollBehavior = 'auto';
          window.scrollTo(0, y);
        } catch (e) {
          window.scrollTo(0, y);
        } finally {
          rootEl.style.scrollBehavior = prev;
        }
      }
    }

    // Fonts, images and the interactive modules can shift content after load.
    window.setTimeout(function () { realign(false); }, 120);
    window.setTimeout(function () { realign(false); }, 420);
    window.setTimeout(function () { realign(false); }, 900);
    window.setTimeout(function () { realign(false); }, 1600);
    window.setTimeout(function () { realign(false); }, 2400);
    window.addEventListener('load', function () {
      window.setTimeout(function () { realign(false); }, 60);
      window.setTimeout(function () { realign(false); }, 500);
      window.setTimeout(function () { realign(false); }, 1200);
    });
    if (doc.fonts && doc.fonts.ready && doc.fonts.ready.then) {
      doc.fonts.ready.then(function () {
        window.setTimeout(function () { realign(false); }, 60);
      }).catch(function () {});
    }
  }


  /* ---------------------------------------------------------------- */
  /* Opening film layer (landing only)                                 */
  /* - opens from any [data-film-open]; without JS those links go to   */
  /*   the /promo/ page                                                */
  /* - HEAD-checks the new trailer and silently falls back to the      */
  /*   existing 54s promo film; never autoplays on page load; starts   */
  /*   muted; custom progress / time / sound / skip / Esc / focus trap */
  /* ---------------------------------------------------------------- */
  function initFilmLayer() {
    var layer = doc.querySelector('[data-film-layer]');
    if (!layer) return;
    var video = layer.querySelector('[data-film-video]');
    if (!video) return;

    var openers = Array.prototype.slice.call(doc.querySelectorAll('[data-film-open]'));
    var closers = Array.prototype.slice.call(layer.querySelectorAll('[data-film-close]'));
    var playBtn = layer.querySelector('[data-film-play]');
    var bigPlay = layer.querySelector('[data-film-playbig]');
    var seek = layer.querySelector('[data-film-seek]');
    var curEl = layer.querySelector('[data-film-cur]');
    var durEl = layer.querySelector('[data-film-dur]');
    var muteBtn = layer.querySelector('[data-film-mute]');
    var endBox = layer.querySelector('[data-film-end]');
    var errBox = layer.querySelector('[data-film-error]');
    var replayBtn = layer.querySelector('[data-film-replay]');

    var primarySrc = video.getAttribute('data-primary-src') || '';
    var fallbackSrc = video.getAttribute('data-fallback-src') || '';
    var resolvedSrc = '';
    var isOpen = false;
    var soundOn = false;
    var lastTrigger = null;
    var sourcePromise = null;

    function show(el, on) {
      if (!el) return;
      if (on) el.removeAttribute('hidden');
      else el.setAttribute('hidden', '');
    }

    function setEnd(on) {
      show(endBox, on);
      if (on) show(bigPlay, false);
    }

    function setError(on) {
      show(errBox, on);
    }

    function fmtTime(t) {
      if (!isFinite(t) || t < 0) t = 0;
      var m = Math.floor(t / 60);
      var s = Math.floor(t % 60);
      return m + ':' + (s < 10 ? '0' : '') + s;
    }

    function updateMute() {
      if (!muteBtn) return;
      var label = soundOn ? muteBtn.getAttribute('data-label-on') || '关闭声音' : muteBtn.getAttribute('data-label-off') || '开启声音';
      muteBtn.textContent = label;
      muteBtn.setAttribute('aria-label', label);
      muteBtn.setAttribute('data-state', soundOn ? 'on' : 'off');
    }

    function updatePlayBtn() {
      var playing = !video.paused && !video.ended;
      if (playBtn) {
        playBtn.classList.toggle('is-playing', playing);
        var lab = playing
          ? playBtn.getAttribute('data-label-play') || '暂停'
          : playBtn.getAttribute('data-label-pause') || '播放';
        playBtn.setAttribute('aria-label', lab);
      }
      if (playing && bigPlay) show(bigPlay, false);
    }

    function updateTime() {
      var d = video.duration;
      if (!isFinite(d) || d <= 0) d = 0;
      if (durEl) durEl.textContent = fmtTime(d);
      if (curEl) curEl.textContent = fmtTime(video.currentTime);
      if (seek && d > 0) {
        var v = Math.round((video.currentTime / d) * 1000);
        if (doc.activeElement !== seek) seek.value = String(v);
        seek.setAttribute('aria-valuetext', fmtTime(video.currentTime) + ' / ' + fmtTime(d));
      }
    }

    function pickSource() {
      if (sourcePromise) return sourcePromise;
      sourcePromise = new Promise(function (resolve) {
        if (!primarySrc || !fallbackSrc || primarySrc === fallbackSrc) {
          resolvedSrc = fallbackSrc || primarySrc;
          resolve(resolvedSrc);
          return;
        }
        var settled = false;
        function done(src) {
          if (settled) return;
          settled = true;
          resolvedSrc = src;
          resolve(src);
        }
        var primaryUrl;
        try { primaryUrl = new URL(primarySrc, window.location.href).href; } catch (e) { primaryUrl = primarySrc; }
        if (typeof fetch !== 'function') { done(fallbackSrc); return; }
        var timer = window.setTimeout(function () { done(fallbackSrc); }, 2600);
        try {
          fetch(primaryUrl, { method: 'HEAD', cache: 'no-store' })
            .then(function (res) {
              window.clearTimeout(timer);
              // Some static servers answer unknown paths with HTML; the video
              // 'error' handler below catches that case and swaps to fallback.
              if (res && res.ok) done(primarySrc);
              else done(fallbackSrc);
            })
            .catch(function () {
              window.clearTimeout(timer);
              done(fallbackSrc);
            });
        } catch (e) {
          window.clearTimeout(timer);
          done(fallbackSrc);
        }
      }).then(function (src) {
        if (!video.getAttribute('src')) {
          try {
            video.setAttribute('src', src);
            video.load();
          } catch (e) {}
        }
        return src;
      });
      return sourcePromise;
    }

    function tryPlay() {
      if (!isOpen) return;
      setError(false);
      var p;
      try { p = video.play(); } catch (e) { p = null; }
      if (p && typeof p.then === 'function') {
        p.then(function () {
          if (bigPlay) show(bigPlay, false);
          updatePlayBtn();
        }).catch(function () {
          // Autoplay was blocked or the source is not ready: show a play button.
          if (bigPlay) show(bigPlay, true);
          updatePlayBtn();
        });
      }
    }

    function togglePlay() {
      if (video.paused || video.ended) {
        if (video.ended) {
          try { video.currentTime = 0; } catch (e) {}
        }
        setEnd(false);
        setError(false);
        tryPlay();
      } else {
        try { video.pause(); } catch (e) {}
      }
    }

    function setSound(on) {
      soundOn = !!on;
      video.muted = !soundOn;
      if (soundOn) {
        try { video.volume = 1; } catch (e) {}
      }
      updateMute();
    }

    function openLayer(trigger) {
      lastTrigger = trigger || null;
      isOpen = true;
      setError(false);
      setEnd(false);
      if (!layer.hasAttribute('open')) {
        if (typeof layer.showModal === 'function') {
          try { layer.showModal(); } catch (e) {
            layer.setAttribute('open', '');
            layer.classList.add('is-open');
          }
        } else {
          layer.setAttribute('open', '');
          layer.classList.add('is-open');
        }
      }
      doc.body.classList.add('film-open');
      // Reopening after the end (or at the very end) starts from the top.
      if (video.ended || (isFinite(video.duration) && video.duration > 0 && video.currentTime >= video.duration - 0.08)) {
        try { video.currentTime = 0; } catch (e) {}
      }
      video.muted = !soundOn;
      updateMute();
      pickSource().then(function () {
        if (!isOpen) return;
        updateTime();
        updatePlayBtn();
        tryPlay();
      });
      window.setTimeout(function () {
        if (!isOpen) return;
        var target = bigPlay && !bigPlay.hidden ? bigPlay : playBtn || layer.querySelector('button, a[href]');
        if (target) {
          try { target.focus({ preventScroll: true }); } catch (e) { target.focus(); }
        }
      }, 50);
    }

    function closeLayer(returnFocus) {
      if (!isOpen) return;
      isOpen = false;
      try { video.pause(); } catch (e) {}
      if (typeof layer.close === 'function' && layer.hasAttribute('open')) {
        try { layer.close(); } catch (e) { layer.removeAttribute('open'); }
      } else {
        layer.removeAttribute('open');
      }
      layer.classList.remove('is-open');
      doc.body.classList.remove('film-open');
      if (returnFocus !== false && lastTrigger && typeof lastTrigger.focus === 'function') {
        try { lastTrigger.focus({ preventScroll: true }); } catch (e) { lastTrigger.focus(); }
      }
    }

    openers.forEach(function (btn) {
      btn.addEventListener('click', function (ev) {
        if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button === 1) return;
        ev.preventDefault();
        openLayer(btn);
      });
    });

    closers.forEach(function (btn) {
      btn.addEventListener('click', function () { closeLayer(true); });
    });

    if (playBtn) playBtn.addEventListener('click', togglePlay);
    if (bigPlay) bigPlay.addEventListener('click', togglePlay);
    video.addEventListener('click', togglePlay);

    if (muteBtn) {
      muteBtn.addEventListener('click', function () { setSound(!soundOn); });
    }
    if (replayBtn) {
      replayBtn.addEventListener('click', function () {
        setEnd(false);
        setError(false);
        try { video.currentTime = 0; } catch (e) {}
        video.muted = !soundOn;
        updateMute();
        tryPlay();
      });
    }
    if (seek) {
      seek.addEventListener('input', function () {
        var d = video.duration;
        if (isFinite(d) && d > 0) {
          try { video.currentTime = (Number(seek.value) / 1000) * d; } catch (e) {}
        }
      });
    }

    video.addEventListener('play', updatePlayBtn);
    video.addEventListener('playing', function () { show(bigPlay, false); updatePlayBtn(); });
    video.addEventListener('pause', function () {
      updatePlayBtn();
      if (isOpen && !video.ended) show(bigPlay, true);
    });
    video.addEventListener('timeupdate', updateTime);
    video.addEventListener('loadedmetadata', updateTime);
    video.addEventListener('durationchange', updateTime);
    video.addEventListener('ended', function () {
      updatePlayBtn();
      updateTime();
      setEnd(true);
      window.setTimeout(function () {
        if (!isOpen || !endBox || endBox.hidden) return;
        var cta = endBox.querySelector('a.btn, button');
        if (cta) {
          try { cta.focus({ preventScroll: true }); } catch (e) { cta.focus(); }
        }
      }, 30);
    });
    video.addEventListener('error', function () {
      if (resolvedSrc && fallbackSrc && resolvedSrc !== fallbackSrc) {
        resolvedSrc = fallbackSrc;
        try {
          video.setAttribute('src', fallbackSrc);
          video.load();
        } catch (e) {}
        if (isOpen) {
          video.muted = !soundOn;
          updateMute();
          tryPlay();
        }
        return;
      }
      setEnd(false);
      show(bigPlay, false);
      setError(true);
      if (isOpen) {
        var link = errBox ? errBox.querySelector('a') : null;
        if (link) { try { link.focus({ preventScroll: true }); } catch (e) { link.focus(); } }
      }
    });

    // Native <dialog> Esc / close
    layer.addEventListener('cancel', function (ev) {
      ev.preventDefault();
      closeLayer(true);
    });
    layer.addEventListener('close', function () {
      if (!isOpen) return;
      isOpen = false;
      try { video.pause(); } catch (e) {}
      doc.body.classList.remove('film-open');
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        try { lastTrigger.focus({ preventScroll: true }); } catch (e) { lastTrigger.focus(); }
      }
    });
    layer.addEventListener('click', function (ev) {
      if (ev.target === layer) closeLayer(true);
    });
    layer.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' || ev.key === 'Esc') {
        ev.preventDefault();
        closeLayer(true);
        return;
      }
      if (ev.key === 'Tab') {
        var focusables = Array.prototype.slice
          .call(layer.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'))
          .filter(function (el) { return !el.hidden && el.offsetParent !== null; });
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (ev.shiftKey && doc.activeElement === first) {
          ev.preventDefault();
          last.focus();
        } else if (!ev.shiftKey && doc.activeElement === last) {
          ev.preventDefault();
          first.focus();
        }
        return;
      }
      var t = ev.target;
      var tag = t && t.tagName ? t.tagName.toLowerCase() : '';
      var onButtonish = tag === 'button' || tag === 'a' || tag === 'textarea' || tag === 'select';
      var onInput = tag === 'input' && (!t || t.type !== 'range');
      if (ev.key === ' ' || ev.key === 'Spacebar' || ev.key === 'k' || ev.key === 'K') {
        if (onButtonish || onInput) return;
        ev.preventDefault();
        togglePlay();
      } else if (ev.key === 'm' || ev.key === 'M') {
        ev.preventDefault();
        setSound(!soundOn);
      } else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
        if (tag === 'input') return;
        ev.preventDefault();
        var d = video.duration;
        if (isFinite(d) && d > 0) {
          var step = ev.key === 'ArrowLeft' ? -5 : 5;
          try { video.currentTime = Math.max(0, Math.min(d, video.currentTime + step)); } catch (e) {}
        }
      }
    });

    // Update the mute label for the initial state without touching playback.
    updateMute();
  }

  onReady(function () {
    initLanguage();
    initHeader();
    initFilmLayer();
    initReadingProgress();
    initDeepLinkAnchor();
    initReveal();
  });
})();
