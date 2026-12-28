/* NextGenAR — 3D model selector hero.
   Still images (assets/posters) are used for thumbnails and while a model loads;
   only the model on screen is downloaded in 3D, and only once the visitor interacts
   (the opening model loads straight away). The models change by themselves every 5 seconds;
   the mouse wheel scrolls the page and no longer changes the model. */
(function () {
  'use strict';

  var hero = document.getElementById('hero3');
  if (!hero) return;

  // one model per industry. y1 = bottom of the object in its still image (fraction), used to put every object on the same floor line
  var P = 'assets/img/posters/';
  var M = [
    { name: 'Gaming Chair',     cat: 'Furniture', type: 'Gaming',   key: 'gaming-chair', theme: 'Glacier',   y1: 0.952,
      src: 'Furniture%20%26%20Decor/gaming_chair.glb', poster: P + 'gaming-chair.webp', thumb: P + 'gaming-chair-thumb.webp' },
    { name: 'Margherita Pizza', cat: 'Food',      type: 'Pizza',    key: 'pizza',        theme: 'Ember',     y1: 0.750,
      src: 'Food%20%26%20Beverage/Pizza.glb', poster: P + 'pizza.webp', thumb: P + 'pizza-thumb.webp' },
    { name: 'Nike Snkr',        cat: 'Fashion',   type: 'Sneakers', key: 'nike-snkr',    theme: 'Aqua',      y1: 0.820,
      src: 'Fashion%20%26%20Accessories/nike_snkr.glb', poster: 'ar-files/fashion-accessories/nike-snkr.webp', thumb: 'ar-files/fashion-accessories/nike-snkr-thumb.webp' },
    { name: 'Luxury Watch',     cat: 'Jewelry',   type: 'Watch',    key: 'luxury-watch', theme: 'Sandstone', y1: 0.924,
      src: 'Jewelry%20%26%20Watches/Luxury%20Watch.glb', poster: 'ar-files/jewelry-watches/luxury-watch.webp', thumb: 'ar-files/jewelry-watches/luxury-watch-thumb.webp' }
  ];
  var AUTO_MS = 5000;    // time each model stays on screen once its 3D version is shown
  var LOAD_MAX = 25000;  // longest wait for a 3D file before moving on with the still image
  // Computers load every model in 3D. Phones (and data-saver mode) show still images until touched,
  // because the four files weigh about 80 MB together.
  var eager3D = matchMedia('(pointer: fine)').matches && !(navigator.connection && navigator.connection.saveData);
  var START = 0;
  var N = M.length;
  var FLOOR = 0.95;
  var ORBIT = ['-32deg 76deg auto', '-32.001deg 76deg auto']; // alternated so a reset always registers

  var KEYS = ['bgA', 'bgB', 'bgDeep', 'glow', 'ink', 'sub', 'esp', 'gold', 'burnt', 'tip', 'pale', 'sh', 'disc', 'keyInk', 'hexS'];
  var THEMES = {
    Glacier:   ['#9AA8BD', '#E2E8F1', '#6F7F99', '#F2F6FB', '#1E2A44', '#3E4E6A', '#1E2A44', '#A9C3E6', '#5E7690', '#7FA6D6', '#EEF2F8', '#1E2A44', '#EAF0F7', '#1E2A44', '#1E2A44'],
    Aqua:      ['#7DB4D6', '#DDEFF8', '#4C8DB8', '#F0FAFF', '#12304A', '#2D5470', '#12304A', '#6FE0DE', '#1E6E74', '#3CC1C0', '#EAF6FC', '#12304A', '#E6F4FA', '#12304A', '#12304A'],
    Sandstone: ['#D2A47A', '#F4DEC4', '#B07E52', '#FFF0DE', '#3B2416', '#6A4630', '#3B2416', '#E8BE8C', '#7A4A2A', '#C98A55', '#FBEBDA', '#5A3418', '#F6ECE2', '#3B2416', '#3B2416'],
    Ember:     ['#EC8961', '#FBCDAA', '#CD5C34', '#FFE2C8', '#2A1A14', '#5A3426', '#3A1D0E', '#F6A35C', '#C2461A', '#FF8A3C', '#FCE4D4', '#78280E', '#F4E9E2', '#2A1A14', '#3A1D0E'],
    Lavender:  ['#AA97DD', '#E8DFF8', '#8670C4', '#F6F1FF', '#2A1E52', '#4C3E7A', '#2A1E52', '#C9B8F2', '#6A4FB8', '#9A80E0', '#F1ECFC', '#2A1E52', '#F1ECFA', '#2A1E52', '#2A1E52']
  };

  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var smallMQ = matchMedia('(max-width: 820px), (max-aspect-ratio: 1/1)');
  var fineMQ = matchMedia('(pointer: fine)');
  var $ = function (s, r) { return (r || hero).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || hero).querySelectorAll(s)); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var poster = function (i) { return M[i].poster; };
  var thumbSrc = function (i) { return M[i].thumb; };
  var label = function (i) { return M[i].cat + ' · ' + M[i].type; };

  var giant = $('.giant'), shadowIn = $('.floor > i'), shoeWrap = $('.shoeWrap'), shoeFloat = $('.shoeFloat');
  var layers = $$('.shoe'), track = $('.track'), rail = $('.rail'), pill = $('.pill');
  var nameEl = $('[data-f="name"]'), numEl = $('[data-f="num"]'), typeEl = $('[data-f="type"]');
  var avatar = $('.acct .avatar'), fill = $('.bar .fill'), valEl = $('.bar .val');
  var btnPrev = $('.arrow.prev'), btnNext = $('.arrow.next');
  var keyB = $('#actSave .key'), badge = $('#actSave .badge3');
  var arPop = $('#arPop');

  var cur = START, act = 0, busy = false, queued = null, saved = 0;
  var autoTimer = null, interacted = eager3D, introDone = false, heroVisible = true;

  /* ---------- theme ---------- */
  var metaTheme = document.querySelector('meta[name="theme-color"]');
  function setTheme(name, instant) {
    var root = document.documentElement, v = THEMES[name];
    if (instant) root.classList.add('notr');
    for (var k = 0; k < KEYS.length; k++) root.style.setProperty('--' + KEYS[k], v[k]);
    if (metaTheme) metaTheme.setAttribute('content', v[0]);
    if (instant) { void root.offsetWidth; requestAnimationFrame(function () { root.classList.remove('notr'); }); }
  }

  /* ---------- header height (hero fills the rest of the screen) ---------- */
  var header = document.getElementById('header');
  function measureHeader() { document.documentElement.style.setProperty('--hh', (header ? header.offsetHeight : 0) + 'px'); }
  measureHeader();

  /* ---------- giant name ---------- */
  var gkRef = 0, gk = [];
  function wordsHTML(name) {
    return name.split(' ').map(function (w) {
      return '<span class="w">' + Array.from(w).map(function (c) { return '<span class="ch">' + c + '</span>'; }).join('') + '</span>';
    }).join('<span class="gap"></span>');
  }
  function measureNames() {
    var probe = document.createElement('div');
    probe.className = 'giant';
    probe.style.cssText = 'position:absolute;visibility:hidden;left:-9999px;top:0;font-size:100px;';
    giant.parentNode.appendChild(probe);
    var em = M.map(function (m) { probe.innerHTML = wordsHTML(m.name); return probe.getBoundingClientRect().width / 100; });
    gkRef = 900 / 175;   // widest allowed name, in em at the 175u base size
    probe.remove();
    gk = em.map(function (e) { return Math.min(1, gkRef / e); });
  }
  function buildGiant(i) {
    giant.innerHTML = wordsHTML(M[i].name);
    giant.style.setProperty('--gk', gk[i] || 1);
  }
  var gTok = 0;
  function swapGiant(i) {
    var tok = ++gTok, chs = $$('.ch', giant);
    if (reduce || !chs.length) { buildGiant(i); return; }
    chs.forEach(function (c, k) {
      c.animate([{ transform: getComputedStyle(c).transform }, { transform: 'translateY(105%)' }],
        { duration: 320, delay: k * 16, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
    });
    setTimeout(function () {
      if (tok !== gTok) return;
      buildGiant(i);
      $$('.ch', giant).forEach(function (c, k) {
        c.animate([{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }],
          { duration: 820, delay: k * 34, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
      });
    }, 320 + (chs.length - 1) * 16);
  }

  /* ---------- sliding labels ---------- */
  function slideText(el, text) {
    if (reduce) { el.textContent = text; return; }
    el.getAnimations().forEach(function (a) { a.cancel(); });
    var out = el.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-100%)', opacity: 0 }],
      { duration: 260, easing: 'ease-in', fill: 'forwards' });
    out.onfinish = function () {
      el.textContent = text;
      out.cancel();
      el.animate([{ transform: 'translateY(100%)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }],
        { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
    };
  }

  /* ---------- thumbnails, pill, rail ---------- */
  var thumbs = [];
  M.forEach(function (m, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'thumb';
    b.setAttribute('aria-label', m.name);
    b.innerHTML = '<span class="disc"><img src="' + thumbSrc(i) + '" alt="" draggable="false"></span>';
    b.addEventListener('click', function () { userAct(); go(i, true); });
    track.appendChild(b);
    thumbs.push(b);
  });
  var VIS = Math.min(7, N);
  rail.style.setProperty('--vis', VIS);

  function thumbCentre(i) { var t = thumbs[i]; return t.offsetLeft + t.offsetWidth / 2; }
  function placeSelector(i, instant) {
    thumbs.forEach(function (t, k) { t.classList.toggle('sel-on', k === i); t.setAttribute('aria-pressed', k === i); });
    var view = rail.clientWidth - parseFloat(getComputedStyle(rail).paddingLeft) * 2;
    var off = Math.max(0, Math.min(thumbCentre(i) - view / 2, track.scrollWidth - view));
    track.style.transform = 'translateX(' + (-off) + 'px)';
    var x = thumbCentre(i) - pill.offsetWidth / 2;
    pill.getAnimations().forEach(function (a) { if (a.id === 'slide') a.cancel(); });
    if (instant || reduce) { pill.style.transform = 'translateX(' + x + 'px)'; return; }
    var from = pill.style.transform || 'translateX(' + x + 'px)';
    var a = pill.animate([{ transform: from }, { transform: 'translateX(' + x + 'px)' }], { duration: 750, easing: 'cubic-bezier(.22,1,.36,1)' });
    a.id = 'slide';
    pill.style.transform = 'translateX(' + x + 'px)';
  }

  /* ---------- 3D layers ---------- */
  var orbitFlip = 0;
  function prepLayer(L, i, load3D) {
    var mv = L.querySelector('model-viewer');
    mv.removeAttribute('src');
    mv.setAttribute('poster', poster(i));
    mv.setAttribute('alt', M[i].name + ' — 3D model');
    mv.style.setProperty('--dy', ((FLOOR - M[i].y1) * 100).toFixed(2) + '%');
    orbitFlip ^= 1;
    mv.setAttribute('camera-orbit', ORBIT[orbitFlip]);
    if (typeof mv.showPoster === 'function') mv.showPoster();
    if (load3D) mv.setAttribute('src', M[i].src);
    L.dataset.i = i;
    syncLoading();
  }
  function ensure3D() {
    var mv = layers[act].querySelector('model-viewer');
    if (!mv.getAttribute('src')) mv.setAttribute('src', M[cur].src);
    syncLoading();
  }
  // spinner on the Select pill while the model on screen is still downloading
  function syncLoading() {
    var mv = layers[act].querySelector('model-viewer');
    hero.classList.toggle('loading', !!mv.getAttribute('src') && !mv.loaded);
  }
  layers.forEach(function (L) { var mv = L.querySelector('model-viewer'); mv.addEventListener('load', syncLoading); mv.addEventListener('error', syncLoading); });
  function setRotate(L, on) {
    var mv = L.querySelector('model-viewer');
    if (on && !reduce) mv.setAttribute('auto-rotate', ''); else mv.removeAttribute('auto-rotate');
  }

  /* ---------- progress bar ---------- */
  function setProgress(i) {
    fill.style.width = (40 + 60 * (N > 1 ? i / (N - 1) : 1)) + '%';   // 40 % at the first model, full at the last
    valEl.innerHTML = pad(i + 1) + ' / <b>' + pad(N) + '</b>';
  }

  /* ---------- switching ---------- */
  function go(i, user) {
    i = Math.max(0, Math.min(N - 1, i));
    if (i === cur && !busy) { if (user) ensure3D(); return; }
    if (busy) { queued = { i: i, user: user }; return; }
    if (i === cur) return;
    busy = true;
    var dir = i > cur ? 1 : -1;
    var outL = layers[act], inL = layers[1 - act];
    cur = i; act = 1 - act;
    if (!arPop.hidden) arQR();

    prepLayer(inL, i, user || interacted);
    setTheme(M[i].theme, reduce);
    swapGiant(i);
    slideText(nameEl, M[i].name);
    slideText(numEl, pad(i + 1));
    slideText(typeEl, label(i));
    document.title = M[i].name + ' — NextGenAR';
    placeSelector(i);
    setProgress(i);
    avatar.src = thumbSrc(i);
    setRotate(outL, false);

    var done = function () {
      busy = false;
      setRotate(inL, true);
      if (queued) { var q = queued; queued = null; go(q.i, q.user); }
    };

    if (reduce) {
      outL.classList.remove('on'); inL.classList.add('on'); done(); return;
    }
    outL.getAnimations().forEach(function (a) { a.cancel(); });
    inL.getAnimations().forEach(function (a) { a.cancel(); });
    var o = outL.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateX(' + (-dir * 34) + '%) rotate(' + (-dir * 7) + 'deg)', opacity: 0 }],
      { duration: 380, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'forwards' });
    o.onfinish = function () { outL.classList.remove('on'); o.cancel(); };
    inL.classList.add('on');
    var n = inL.animate([{ transform: 'translateX(' + (dir * 34) + '%) rotate(' + (dir * 7) + 'deg)', opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: 820, delay: 380, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
    n.onfinish = done;
    shadowIn.animate([{ opacity: 1 }, { opacity: 0.35 }, { opacity: 1 }], { duration: 1100, easing: 'ease-in-out' });
  }
  function target() { return queued ? queued.i : cur; }
  function step(d) { go((target() + d + N) % N, true); }

  /* ---------- autoplay: next model every 5 s, looping ----------
     It keeps running after the visitor clicks; a manual change restarts the countdown,
     and it waits while the pointer is on the model (someone turning it). */
  var hoverModel = false, shownAt = 0, cueAt = 0;
  function startAuto() {
    if (reduce || !introDone) return;
    shownAt = 0; cueAt = performance.now();
    if (autoTimer) return;
    autoTimer = setInterval(function () {
      var now = performance.now();
      if (!heroVisible || document.hidden || busy || hoverModel || !arPop.hidden) { shownAt = 0; cueAt = now; return; }
      var mv = layers[act].querySelector('model-viewer');
      var ready = !mv.getAttribute('src') || mv.loaded || now - cueAt > LOAD_MAX;
      if (!ready) return;                       // still downloading: the 5 s start when it appears
      if (!shownAt) { shownAt = now; preloadNext(); }
      if (now - shownAt >= AUTO_MS) { go((cur + 1) % N, false); shownAt = 0; cueAt = now; }
    }, 200);
  }
  // fetch the next model's file in the background so it is ready when its turn comes
  var preloaded = {};
  function preloadNext() {
    if (!interacted) return;
    var n = M[(cur + 1) % N].src;
    if (preloaded[n]) return; preloaded[n] = 1;
    fetch(n, { priority: 'low' }).catch(function () { preloaded[n] = 0; });
  }
  function userAct() {
    if (!interacted) { interacted = true; ensure3D(); }
    startAuto();
  }
  shoeWrap.addEventListener('pointerenter', function () { hoverModel = true; });
  shoeWrap.addEventListener('pointerleave', function () { hoverModel = false; startAuto(); });

  /* ---------- arrows, keys, swipe ---------- */
  btnPrev.addEventListener('click', function () { userAct(); step(-1); });
  btnNext.addEventListener('click', function () { userAct(); step(1); });
  document.addEventListener('keydown', function (e) {
    if (!heroVisible || e.altKey || e.ctrlKey || e.metaKey) return;
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable) return;
    if (e.key === 'ArrowLeft') { userAct(); step(-1); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { userAct(); step(1); e.preventDefault(); }
    else if (e.key === 'b' || e.key === 'B') { saveModel(); }
    else if (e.key === 'Escape') { arPop.hidden = true; }
  });
  var tx = 0, ty = 0, tOn = false;
  hero.addEventListener('touchstart', function (e) {
    tOn = !e.target.closest('model-viewer, .rail');   // dragging on the model rotates it instead
    tx = e.touches[0].clientX; ty = e.touches[0].clientY;
  }, { passive: true });
  hero.addEventListener('touchend', function (e) {
    if (!tOn) return;
    var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { userAct(); step(dx < 0 ? 1 : -1); }
  }, { passive: true });
  shoeWrap.addEventListener('pointerdown', userAct);

  /* ---------- parallax + float (one rAF loop) ---------- */
  var pxEls = $$('.px').map(function (el) { return { el: el, d: +el.dataset.d || 0 }; });
  var mx = 0, my = 0, tmx = 0, tmy = 0, bobOn = false, t0 = 0, raf = 0, lastTf = '', lastSc = '';
  window.addEventListener('pointermove', function (e) {
    if (!fineMQ.matches || e.pointerType !== 'mouse') return;
    var r = hero.getBoundingClientRect();
    tmx = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width * 2 - 1));
    tmy = Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height * 2 - 1));
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', function () { tmx = 0; tmy = 0; });
  function frame(t) {
    raf = 0;
    if (!heroVisible) return;
    var small = smallMQ.matches;
    var u = small ? 0 : Math.min(hero.clientWidth / 1440, hero.clientHeight / 900);
    mx += ((small ? 0 : tmx) - mx) * 0.07;
    my += ((small ? 0 : tmy) - my) * 0.07;
    // write a style only when its rounded value changed (no needless style recalculation)
    pxEls.forEach(function (p) {
      var v = small ? '' : (-mx * p.d * u).toFixed(1) + 'px ' + (-my * p.d * 0.6 * u).toFixed(1) + 'px';
      if (v !== p.v) { p.el.style.translate = v; p.v = v; }
    });
    var bob = bobOn ? Math.sin((t - t0) * 2 * Math.PI / 4200) : 0;
    var uu = small ? Math.min(hero.clientWidth / 430, 1.2) : u;
    var tf = 'translate3d(' + (mx * 8 * uu).toFixed(1) + 'px,' + (bob * -7 * uu).toFixed(1) + 'px,0) rotateY(' + (mx * 9).toFixed(2) + 'deg) rotateX(' + (-my * 5).toFixed(2) + 'deg)';
    if (tf !== lastTf) { shoeFloat.style.transform = tf; lastTf = tf; }
    var sc = (1 + bob * 0.05).toFixed(3) + ' 1';
    if (sc !== lastSc) { shadowIn.style.scale = sc; lastSc = sc; }
    raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && !reduce && heroVisible) raf = requestAnimationFrame(frame); }
  new IntersectionObserver(function (en) { heroVisible = en[0].isIntersecting; kick(); }).observe(hero);

  /* ---------- save (fly to the B key) ---------- */
  function saveModel() {
    userAct();
    if (reduce) { landSave(); return; }
    var r = shoeWrap.getBoundingClientRect(), k = keyB.getBoundingClientRect();
    var dyPct = FLOOR - M[cur].y1;
    var f = document.createElement('div');
    f.className = 'flyer';
    f.style.cssText = 'left:' + r.left + 'px;top:' + (r.top + dyPct * r.height) + 'px;width:' + r.width + 'px;height:' + r.height + 'px;';
    f.innerHTML = '<img src="' + poster(cur) + '" alt="">';
    document.body.appendChild(f);
    var sx = 0, sy = 0, ex = k.left + k.width / 2 - (r.left + r.width / 2), ey = k.top + k.height / 2 - (r.top + dyPct * r.height + r.height / 2);
    var cx = ex / 2 + ex * 0.1, cy = Math.min(sy, ey) - 160;
    var frames = [];
    for (var s = 0; s <= 16; s++) {
      var t = s / 16, it = 1 - t;
      var x = it * it * sx + 2 * it * t * cx + t * t * ex, y = it * it * sy + 2 * it * t * cy + t * t * ey;
      frames.push({ transform: 'translate(' + x + 'px,' + y + 'px) scale(' + (1 - 0.9 * t) + ') rotate(' + (-18 * t) + 'deg)', opacity: t > 0.92 ? 0 : 1 });
    }
    var a = f.animate(frames, { duration: 950, easing: 'cubic-bezier(.45,0,.35,1)', fill: 'forwards' });
    a.onfinish = function () { f.remove(); landSave(); };
  }
  function landSave() {
    saved += 1;
    badge.textContent = saved;
    if (reduce) { badge.style.scale = '1'; return; }
    badge.animate([{ scale: saved === 1 ? '0' : '1' }, { scale: '1.35' }, { scale: '1' }], { duration: 480, easing: 'cubic-bezier(.34,1.56,.64,1)' });
    badge.style.scale = '1';
    keyB.animate([{ scale: '1 1' }, { scale: '1.28 0.8' }, { scale: '0.9 1.1' }, { scale: '1 1' }], { duration: 520, easing: 'ease-out' });
  }
  $('#actSave').addEventListener('click', saveModel);

  /* ---------- View in AR ---------- */
  /* a QR code opens ar.html, which starts the phone's AR camera on this model */
  function arQR() {
    var img = arPop.querySelector('img'), k = M[cur].key;
    if (window.NGAR_AR) img.src = NGAR_AR.qrImg(k, 264);
    img.alt = 'QR code: view ' + M[cur].name + ' in AR';
  }
  $('#actAR').addEventListener('click', function (e) {
    e.stopPropagation();
    userAct();
    if (window.NGAR_AR && NGAR_AR.isPhone()) { location.href = 'ar/' + encodeURIComponent(M[cur].key); return; }
    arQR();
    arPop.hidden = !arPop.hidden;
  });
  document.addEventListener('click', function (e) { if (!arPop.hidden && !arPop.contains(e.target)) arPop.hidden = true; });

  /* ---------- intro ---------- */
  function ease(a, kf, o) { return a.animate(kf, Object.assign({ fill: 'backwards' }, o)); }
  function intro() {
    setTheme(M[cur].theme, true);
    hero.classList.remove('pre');
    if (reduce) { introDone = true; return; }
    var u = smallMQ.matches ? Math.min(hero.clientWidth / 430, 1.2) : Math.min(hero.clientWidth / 1440, hero.clientHeight / 900);
    var all = [];
    var up = function (el, delay, dist) {
      all.push(ease(el, [{ opacity: 0, transform: 'translateY(' + (dist || 14) * u + 'px)' }, { opacity: 1, transform: 'none' }],
        { duration: 800, delay: delay, easing: 'cubic-bezier(.22,1,.36,1)' }));
    };
    $$('.ch', giant).forEach(function (c, k) {
      all.push(ease(c, [{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }], { duration: 1000, delay: 120 + k * 45, easing: 'cubic-bezier(.16,1,.3,1)' }));
    });
    all.push(ease($('.shoeIntro'), [
      { opacity: 0, transform: 'translateY(-14%) scale(.94) rotate(-4deg)' },
      { opacity: 1, offset: 0.35 },
      { transform: 'translateY(1.2%) scale(1.005) rotate(.4deg)', offset: 0.72 },
      { opacity: 1, transform: 'none' }], { duration: 1500, delay: 380, easing: 'cubic-bezier(.33,1,.68,1)' }));
    all.push(ease(shadowIn, [{ opacity: 0, transform: 'scale(.5,.6)' }, { opacity: 1, transform: 'none' }], { duration: 1300, delay: 520, easing: 'cubic-bezier(.22,1,.36,1)' }));
    up($('.acct'), 650);
    up($('.prod .kicker'), 720);
    $$('.prod .prow').forEach(function (r, k) { up(r, 800 + k * 90, 12); });
    up($('.desc'), 1000);
    up($('.ship'), 1080);
    $$('.act').forEach(function (a, k) { up(a, 1120 + k * 70, 10); });
    var lift = smallMQ.matches ? -17 : -31;
    [btnPrev].concat(thumbs, [btnNext]).forEach(function (el, k) {
      var on = el.classList && el.classList.contains('sel-on');
      var base = on ? 'translateY(' + lift * u + 'px) ' : '';
      all.push(ease(el, [{ opacity: 0, transform: base + 'scale(.55)' }, { opacity: 1, transform: base + 'scale(1)' }],
        { duration: 700, delay: 760 + k * 55, easing: 'cubic-bezier(.34,1.56,.64,1)' }));
    });
    all.push(ease(pill, [{ opacity: 1, clipPath: 'inset(60% 0 0 0 round 999px)' }, { opacity: 1, clipPath: 'inset(0 round 999px)' }],
      { duration: 700, delay: 980, easing: 'cubic-bezier(.22,1,.36,1)', composite: 'replace' }));
    Promise.all(all.map(function (a) { return a.finished; })).then(function () {
      introDone = true; bobOn = true; t0 = performance.now();
      setRotate(layers[act], true);
      startAuto();
    });
  }

  /* ---------- init ---------- */
  measureNames();
  buildGiant(cur);
  layers[0].classList.add('on');
  prepLayer(layers[0], cur, true);
  prepLayer(layers[1], cur, false);
  numEl.textContent = pad(cur + 1);
  nameEl.textContent = M[cur].name;
  typeEl.textContent = label(cur);
  avatar.src = thumbSrc(cur);
  setProgress(cur);
  $('.acct .big').textContent = pad(N) + ' models';
  placeSelector(cur, true);
  kick();

  var fontsReady = document.fonts && document.fonts.load ? document.fonts.load('900 100px SG').catch(function () {}) : Promise.resolve();
  var imgs = [avatar].concat($$('img', track)).map(function (im) { return im.decode ? im.decode().catch(function () {}) : Promise.resolve(); });
  var started = false;
  function go1() {
    if (started) return; started = true;
    measureNames(); buildGiant(cur); placeSelector(cur, true);
    intro();
  }
  Promise.race([Promise.all([fontsReady].concat(imgs)), new Promise(function (r) { setTimeout(r, 2500); })]).then(go1);
  setTimeout(go1, 4000);

  var rz;
  window.addEventListener('resize', function () {
    clearTimeout(rz);
    rz = setTimeout(function () { measureHeader(); measureNames(); giant.style.setProperty('--gk', gk[cur] || 1); placeSelector(cur, true); }, 120);
  });
})();
