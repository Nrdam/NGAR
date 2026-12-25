/* NextGenAR — site-wide theme and motion (pairs with assets/css/ngar-theme.css).
   - Each page has its own colour theme from the home hero's palette set.
   - Colours glide from the previous page's theme to this page's theme.
   - Page titles and the big section words are split into letters that rise out of masks.
   - The big page title drifts gently away from the pointer.
   - Internal links fade the page out before leaving.
   Honours prefers-reduced-motion. Re-splits text after a language switch (i18n.js). */
(function () {
  'use strict';

  var KEYS = ['bgA', 'bgB', 'bgDeep', 'glow', 'ink', 'sub', 'esp', 'gold', 'burnt', 'tip', 'pale', 'sh', 'disc', 'keyInk', 'hexS'];
  var THEMES = {
    Glacier:   ['#9AA8BD', '#E2E8F1', '#6F7F99', '#F2F6FB', '#1E2A44', '#3E4E6A', '#1E2A44', '#A9C3E6', '#5E7690', '#7FA6D6', '#EEF2F8', '#1E2A44', '#EAF0F7', '#1E2A44', '#1E2A44'],
    Aqua:      ['#7DB4D6', '#DDEFF8', '#4C8DB8', '#F0FAFF', '#12304A', '#2D5470', '#12304A', '#6FE0DE', '#1E6E74', '#3CC1C0', '#EAF6FC', '#12304A', '#E6F4FA', '#12304A', '#12304A'],
    Olive:     ['#BFAF78', '#EFE6C6', '#9A8A50', '#FBF6E2', '#33300F', '#57532A', '#33300F', '#D9D08A', '#5F6A2E', '#A3B04E', '#F8F3DE', '#3D3510', '#F3EEDB', '#33300F', '#33300F'],
    Sandstone: ['#D2A47A', '#F4DEC4', '#B07E52', '#FFF0DE', '#3B2416', '#6A4630', '#3B2416', '#E8BE8C', '#7A4A2A', '#C98A55', '#FBEBDA', '#5A3418', '#F6ECE2', '#3B2416', '#3B2416'],
    Ember:     ['#EC8961', '#FBCDAA', '#CD5C34', '#FFE2C8', '#2A1A14', '#5A3426', '#3A1D0E', '#F6A35C', '#C2461A', '#FF8A3C', '#FCE4D4', '#78280E', '#F4E9E2', '#2A1A14', '#3A1D0E'],
    Coral:     ['#E9705F', '#FCCBC0', '#C94A3C', '#FFE4DC', '#4A1410', '#7A2C24', '#4A1410', '#FF9C88', '#B8322A', '#FF6F5B', '#FDE3DC', '#7A1E14', '#FAEAE6', '#4A1410', '#4A1410'],
    Rose:      ['#E99CB1', '#FBDDE6', '#CC6F8A', '#FFF0F4', '#4A1626', '#7A3A4E', '#4A1626', '#F7A9BE', '#D0607A', '#E57D98', '#FDEAF0', '#6E2238', '#FBEFF3', '#4A1626', '#4A1626'],
    Burgundy:  ['#B5586B', '#EDB5C0', '#8E3446', '#F8DDE3', '#3A0E18', '#5E2232', '#3A0E18', '#F3C3C8', '#6E1F2E', '#D9707F', '#F6DCE1', '#4A0E1C', '#F6E8EB', '#3A0E18', '#3A0E18'],
    Lavender:  ['#AA97DD', '#E8DFF8', '#8670C4', '#F6F1FF', '#2A1E52', '#4C3E7A', '#2A1E52', '#C9B8F2', '#6A4FB8', '#9A80E0', '#F1ECFC', '#2A1E52', '#F1ECFA', '#2A1E52', '#2A1E52'],
    Panda:     ['#A9A9A9', '#EFEFEF', '#858585', '#FFFFFF', '#151515', '#444444', '#151515', '#E6E6E6', '#151515', '#5A5A5A', '#F4F4F4', '#111111', '#F2F2F2', '#151515', '#151515']
  };
  /* one theme per page (file name → theme) */
  var PAGES = {
    'about': 'Lavender', 'services': 'Aqua', 'service-details': 'Glacier', 'demo': 'Ember',
    'portfolio-details': 'Sandstone', 'contact': 'Coral', 'starter-page': 'Glacier',
    'food-beverage': 'Ember', 'jewelry-watches': 'Lavender', 'furniture-decor': 'Sandstone', 'fashion-accessories': 'Rose',
    'automotive': 'Panda', 'retail-ecommerce': 'Aqua', 'art-collectibles': 'Burgundy', 'real-estate': 'Olive'
  };
  var STORE = 'ngar-theme-v1';

  var root = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(pointer: fine)').matches;
  var isHome = !!document.getElementById('hero3');
  var page = (location.pathname.split('/').pop() || 'index.html').replace(/\.html?$/, '') || 'index';

  function apply(vals) {
    for (var i = 0; i < KEYS.length; i++) root.style.setProperty('--' + KEYS[i], vals[i]);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.appendChild(meta); }
    meta.content = vals[0];
  }
  function current() {
    var cs = getComputedStyle(root);
    return KEYS.map(function (k) { return cs.getPropertyValue('--' + k).trim(); });
  }

  /* ---------- theme: glide from the last page's colours ---------- */
  if (!isHome) {
    var target = THEMES[root.getAttribute('data-theme')] || THEMES[PAGES[page]] || THEMES.Glacier;
    var prev = null;
    try { prev = JSON.parse(sessionStorage.getItem(STORE) || 'null'); } catch (e) { /* storage blocked */ }
    if (prev && prev.length === KEYS.length && !reduce && prev.join() !== target.join()) {
      root.classList.add('notr'); apply(prev);
      void root.offsetWidth;
      requestAnimationFrame(function () { root.classList.remove('notr'); requestAnimationFrame(function () { apply(target); }); });
    } else {
      root.classList.add('notr'); apply(target); void root.offsetWidth; root.classList.remove('notr');
    }
  }
  window.addEventListener('pagehide', function () {
    try { sessionStorage.setItem(STORE, JSON.stringify(current())); } catch (e) { /* ignore */ }
  });

  /* ---------- letter splitting ---------- */
  var watched = [];
  var mo = 'MutationObserver' in window ? new MutationObserver(function (recs) {
    recs.forEach(function (r) {
      var el = r.target.nodeType === 1 ? r.target : r.target.parentNode;
      while (el && watched.indexOf(el) < 0) el = el.parentNode;
      if (el && !el.querySelector('.ng-split')) split(el, true);
    });
  }) : null;

  function split(el, animate) {
    var text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!text) return [];
    if (mo) mo.disconnect();
    el.setAttribute('aria-label', text);
    var wrap = document.createElement('span');
    wrap.className = 'ng-split'; wrap.setAttribute('aria-hidden', 'true');
    /* Arabic letters join, so Arabic text rises word by word, right to left */
    var joined = /[\u0590-\u08FF\uFB1D-\uFEFC]/.test(text);
    wrap.dir = joined ? 'rtl' : 'ltr';
    var chars = [];
    text.split(' ').forEach(function (word) {
      var w = document.createElement('span'); w.className = 'w';
      (joined ? [word] : Array.from(word)).forEach(function (c) {
        var ch = document.createElement('span'); ch.className = 'ch'; ch.textContent = c;
        w.appendChild(ch); chars.push(ch);
      });
      wrap.appendChild(w);
    });
    el.textContent = ''; el.appendChild(wrap);
    if (mo) watched.forEach(function (n) { mo.observe(n, { childList: true, characterData: true, subtree: true }); });
    if (animate) rise(chars, 0, 28);
    return chars;
  }
  function rise(chars, delay, step) {
    if (reduce || !chars.length || !chars[0].animate) return;
    chars.forEach(function (ch, k) {
      ch.animate([{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }],
        { duration: 1000, delay: delay + k * step, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
    });
  }
  function hide(chars) { if (!reduce) chars.forEach(function (ch) { ch.style.transform = 'translateY(105%)'; }); }
  function show(chars, delay, step) { chars.forEach(function (ch) { ch.style.transform = ''; }); rise(chars, delay, step); }

  /* ---------- page title band ---------- */
  var band = document.querySelector('.page-title');
  var h1 = band && band.querySelector('h1');
  if (h1) {
    var kicker = document.createElement('span');
    kicker.className = 'pt-kicker'; kicker.textContent = 'NextGenAR'; kicker.setAttribute('aria-hidden', 'true');
    h1.parentNode.insertBefore(kicker, h1);
    var floor = document.createElement('i'); floor.className = 'pt-floor'; band.appendChild(floor);
    watched.push(h1);
    var titleChars = split(h1, false);
    rise(titleChars, 120, 45);
    if (!reduce && kicker.animate) {
      kicker.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
        { duration: 800, delay: 60, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
      var crumbs = band.querySelector('.breadcrumbs');
      if (crumbs) crumbs.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
        { duration: 800, delay: 520, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
      floor.animate([{ opacity: 0, transform: 'scale(.5,.6)' }, { opacity: 1, transform: 'none' }],
        { duration: 1300, delay: 400, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
    }
  }

  /* ---------- big section words rise when they scroll into view ---------- */
  var words = Array.prototype.slice.call(document.querySelectorAll('.section-title .description-title'));
  var io = ('IntersectionObserver' in window && !reduce) ? new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      show(Array.prototype.slice.call(e.target.querySelectorAll('.ch')), 0, 34);
    });
  }, { threshold: 0.35 }) : null;
  words.forEach(function (el) {
    watched.push(el);
    var chars = split(el, false);
    if (io) { hide(chars); io.observe(el); }
  });
  if (mo) watched.forEach(function (n) { mo.observe(n, { childList: true, characterData: true, subtree: true }); });

  /* ---------- pointer parallax on the page title ---------- */
  if (h1 && fine && !reduce) {
    var tx = 0, ty = 0, mx = 0, my = 0, raf = 0, last = '';
    var tick = function () {
      mx += (tx - mx) * 0.07; my += (ty - my) * 0.07;
      var v = 'translate(' + (-mx * 14).toFixed(2) + 'px,' + (-my * 8).toFixed(2) + 'px)';
      if (v !== last) { h1.style.transform = v; last = v; }
      raf = (Math.abs(tx - mx) > 0.001 || Math.abs(ty - my) > 0.001) ? requestAnimationFrame(tick) : 0;
    };
    var kick = function () { if (!raf) raf = requestAnimationFrame(tick); };
    band.addEventListener('pointermove', function (e) {
      var r = band.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width) * 2 - 1; ty = ((e.clientY - r.top) / r.height) * 2 - 1; kick();
    });
    band.addEventListener('pointerleave', function () { tx = ty = 0; kick(); });
  }

  /* ---------- leave transition for links to other pages of the site ---------- */
  if (!reduce) {
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      var url = new URL(a.href, location.href);
      if (url.origin !== location.origin || !/\.html?$|\/$/.test(url.pathname)) return;
      if (url.pathname === location.pathname && url.search === location.search) return;
      e.preventDefault();
      document.body.classList.add('ng-leaving');
      setTimeout(function () { location.href = url.href; }, 260);
    });
    window.addEventListener('pageshow', function (e) { if (e.persisted) document.body.classList.remove('ng-leaving'); });
  }
})();
