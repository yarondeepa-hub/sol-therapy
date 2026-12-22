/* ===== 25-blocks.js ===== */
/* שכבה 9 - כריכה משלנו לסרטון. הנגן מקבל את הכתובת שלו רק בלחיצה (עם הפעלה אוטומטית; נקודת הפתיחה בשנייה 45 נשמרת).
   הנגן עצלן ורחוק מראש העמוד, ולכן בשלב הזה הוא עוד לא התחיל להיטען. נגן עצלן שומר טעינה ממתינה גם אחרי שמסירים ממנו
   את הכתובת, ולכן מחליפים אותו בעותק בלי כתובת. בלי המחלקה ad-video על <html> התסריט לא עושה דבר. */
(function () {
  if (!document.documentElement.classList.contains('ad-video')) return;
  var wrap = document.querySelector('.video-feature__wrapper');
  var frame = wrap && wrap.querySelector('iframe');
  var cover = wrap && wrap.querySelector('.video-cover');
  if (!frame || !cover) return;
  wrap.classList.add('has-cover');
  if (getComputedStyle(cover).display === 'none') { wrap.classList.remove('has-cover'); return; }   // קובץ העיצוב לא נטען: הכריכה מוסתרת, והנגן נשאר כמו שהוא
  var SRC = frame.getAttribute('src');
  var bare = frame.cloneNode(false);
  bare.removeAttribute('src');
  frame.parentNode.replaceChild(bare, frame);
  frame = bare;
  cover.addEventListener('click', function () {
    frame.setAttribute('src', SRC + (SRC.indexOf('?') < 0 ? '?' : '&') + 'autoplay=1');
    wrap.classList.add('is-playing');
    try { frame.focus(); } catch (e) {}
  });
})();

/* ===== 30-frame.js ===== */
/* Page frame behaviour for layers ad-nav / ad-chrome (the unified top bar and its mobile menu).
   Touches only the .adf-* elements added by patches/20-frame.py - with the layers off they are display:none and nothing here is visible.
   1. ground: copies data-ground of the block under the bar onto the bar (clear / ink / washi)
   2. home: the bar appears together with the old one, at the end of the opening animation
   3. mobile menu: open, close, scroll lock, focus handling, Escape
   4. home: a link with an anchor that arrives from another page lands on its block (and "אירועים" on the Cloud block while no event is listed)
   5. cloud: "#next" (the menu button "למועדים הקרובים") lands on the dates */
(function () {
  var root = document.documentElement;
  var bar = document.querySelector('.adf-bar');
  if (!bar) return;

  /* 1. ground state --------------------------------------------------------------------------- */
  if (!bar.hasAttribute('data-ground-fixed')) {
    var queued = false;
    var setGround = function () {
      queued = false;
      var y = (bar.offsetHeight || (window.innerWidth >= 1024 ? 64 : 56)) - 1;   // the bar's bottom edge
      // Blocks overlap each other (negative margins, one block covering the top of the next), so ask the browser what is
      // actually painted at that point instead of comparing rectangles. The first hit that belongs to a block wins.
      var stack = document.elementsFromPoint(Math.round(window.innerWidth / 2), y);
      var found = null;
      for (var i = 0; i < stack.length && !found; i++) {
        if (bar.contains(stack[i])) continue;
        var block = stack[i].closest('[data-ground]');
        if (block && block !== bar) found = block.getAttribute('data-ground');
      }
      if (found && bar.getAttribute('data-ground') !== found) bar.setAttribute('data-ground', found);
    };
    var queue = function () { if (!queued) { queued = true; requestAnimationFrame(setGround); } };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    window.addEventListener('load', queue);
    setGround();
  }

  /* 2. home: appear with the opening animation -------------------------------------------------- */
  if (bar.hasAttribute('data-adf-intro')) {
    var old = document.querySelector('[data-adf-old="ad-nav"]');
    var reveal = function () { bar.classList.add('adf-bar--in'); };
    var watch = old && new MutationObserver(function () {
      if (old.classList.contains('nav--visible') || parseFloat(old.style.opacity) > 0) { reveal(); watch.disconnect(); }
    });
    if (watch) watch.observe(old, { attributes: true, attributeFilter: ['style', 'class'] });
    if (!old || old.classList.contains('nav--visible') || window.scrollY > 40) reveal();
    window.addEventListener('scroll', reveal, { passive: true, once: true });
    setTimeout(reveal, 3500);
  }

  /* 3. mobile menu ------------------------------------------------------------------------------ */
  var menu = document.querySelector('.adf-menu');
  var burger = bar.querySelector('.adf-burger');
  if (menu && burger) {
    var closeBtn = menu.querySelector('.adf-menu__close');
    var isOpen = function () { return menu.classList.contains('adf-menu--open'); };
    var openMenu = function () {
      menu.classList.add('adf-menu--open');
      menu.setAttribute('aria-modal', 'true');
      burger.setAttribute('aria-expanded', 'true');
      root.classList.add('adf-lock');
      closeBtn.focus();
    };
    var closeMenu = function (refocus) {
      if (!isOpen()) return;
      menu.classList.remove('adf-menu--open');
      menu.removeAttribute('aria-modal');
      burger.setAttribute('aria-expanded', 'false');
      root.classList.remove('adf-lock');
      if (refocus !== false) burger.focus();
    };
    burger.addEventListener('click', function () { if (isOpen()) closeMenu(); else openMenu(); });
    closeBtn.addEventListener('click', function () { closeMenu(); });
    menu.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a[href]')) closeMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (!isOpen()) return;
      if (e.key === 'Escape') { closeMenu(); return; }
      if (e.key !== 'Tab') return;
      var f = menu.querySelectorAll('a[href], button');
      var first = f[0], last = f[f.length - 1];
      if (!menu.contains(document.activeElement)) { e.preventDefault(); first.focus(); }      // focus never wanders behind the open menu
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  /* 4. home: landing on an anchor when arriving from another page ------------------------------------
     The page's scroll library (ScrollTrigger) resets the scroll while it measures the page during load, and the browser's own
     jump to the anchor is lost in roughly two entries out of three (measured 21.12.2026: /#contact, /#cloud-space).
     So for about three seconds after load the jump is repeated, instantly, until the target stays in place.
     Any input from the visitor (wheel, touch, key, pointer) ends it at once. Home only; nothing runs without a hash.
     "#events" while no event is listed (the block is hidden) lands on the Cloud block, as the links inside the page do. */
  (function () {
    if (!root.classList.contains('fx-home') || !location.hash || location.hash.length < 2) return;
    var hash = location.hash, done = false;
    var target = function () {
      var el = null;
      try { el = document.getElementById(decodeURIComponent(hash.slice(1))); } catch (e) {}
      if (el && hash === '#events' && !el.offsetHeight) el = document.getElementById('cloud-space');
      return el;
    };
    var stop = function () { done = true; };
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (t) {
      window.addEventListener(t, stop, { passive: true, once: true, capture: true });
    });
    var land = function () {
      if (done || location.hash !== hash) return;
      var el = target();
      if (el) el.scrollIntoView({ block: 'start', behavior: 'instant' });
    };
    var run = function () {
      [60, 400, 1000, 1800, 2800].forEach(function (ms) { setTimeout(land, ms); });
      setTimeout(stop, 3000);
      if (window.ScrollTrigger && ScrollTrigger.addEventListener) {
        ScrollTrigger.addEventListener('refresh', function () { setTimeout(land, 30); });
      }
    };
    if (document.readyState === 'complete') run(); else window.addEventListener('load', run);
  })();

  /* 5. cloud: "#next" lands on the dates ------------------------------------------------------------
     The menu button "למועדים הקרובים" leads to /cloud#next, and the page has no element with that id, so the visitor
     stayed at the top of the page. On the Cloud pages only, and only with that exact hash: jump to the dates (#tickets).
     Repeated briefly while the page settles (images above the dates load late); any input from the visitor ends it. */
  (function () {
    if (!root.classList.contains('fx-cloud') || location.hash !== '#next') return;
    var done = false;
    var stop = function () { done = true; };
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (t) {
      window.addEventListener(t, stop, { passive: true, once: true, capture: true });
    });
    var land = function () {
      if (done || location.hash !== '#next') return;
      var el = document.getElementById('tickets');
      if (el) el.scrollIntoView({ block: 'start', behavior: 'instant' });
    };
    land();
    var run = function () { [60, 400, 1000].forEach(function (ms) { setTimeout(land, ms); }); setTimeout(stop, 1500); };
    if (document.readyState === 'complete') run(); else window.addEventListener('load', run);
  })();
})();

/* ===== 40-fx.js ===== */
/* תוספות דצמבר 2026.
   1. עמוד קלאוד: הקישור /cloud#next ("למועדים הקרובים" בתפריט) מגיע לכרטיס הפתוח הראשון בלוח. אין כרטיס פתוח - לראש הלוח.
      אותו כלל כמו הכפתור הצף של העמוד (קומיט d608f06): כפתור איוונטר חי, לא אזל, לא רשימת המתנה, לא הסתיים. */
(function () {
  var root = document.documentElement;
  if (!root.classList.contains('fx-cloud')) return;
  function firstOpenCard() {
    var tickets = document.getElementById('tickets');
    if (!tickets) return null;
    var cards = tickets.querySelectorAll('.lp-card');
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i], b = c.querySelector('a.lp-card__btn');
      if (!b || c.classList.contains('is-past') || c.querySelector('.lp-soldout')) continue;
      if (/lp-card__btn--(?:wait|sold|ended)/.test(b.className)) continue;
      var url = b.getAttribute('href') || b.getAttribute('data-ticket-url') || '';
      if (!/^https?:\/\/(?:www\.)?eventer\.co\.il\//i.test(url)) continue;
      if (!c.getClientRects().length) continue;
      return c;
    }
    return null;
  }
  function go() {
    if (location.hash !== '#next') return;
    var target = firstOpenCard() || document.getElementById('tickets');
    if (target) target.scrollIntoView({ block: 'start' });
  }
  window.addEventListener('load', function () { setTimeout(go, 400); });
  window.addEventListener('hashchange', go);
})();
