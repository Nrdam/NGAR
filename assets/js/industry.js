/* NextGenAR — industry pages.
   Each model card shows a still image first; the 3D model downloads only when the visitor taps
   the card or "View in AR". "View in AR" opens the AR camera on phones; on a computer it shows a
   QR code. A link to #model-id preloads that model.
   Models uploaded later to the matching category folder of this repository are added from the
   catalog (see catalog.js), so the page grows without being edited. */
(function () {
  'use strict';

  function viewerOf(card) { return card.querySelector('model-viewer'); }

  function load(card) {
    var mv = viewerOf(card);
    if (!mv || mv.getAttribute('src')) return mv;
    card.classList.add('is-loading');
    mv.addEventListener('load', function () {
      card.classList.remove('is-loading'); card.classList.add('is-loaded');
    }, { once: true });
    mv.addEventListener('error', function () { card.classList.remove('is-loading'); }, { once: true });
    mv.setAttribute('src', mv.getAttribute('data-src'));
    return mv;
  }

  function setup(card) {
    var btn = card.querySelector('.load3d');
    if (btn) btn.addEventListener('click', function (e) { e.preventDefault(); load(card); });

    var ar = card.querySelector('.btn-ar');
    if (ar) ar.addEventListener('click', function (e) {
      e.preventDefault();
      if (window.NGAR_AR && NGAR_AR.isPhone()) {
        location.href = '../ar.html?m=' + encodeURIComponent(card.id); return;
      }
      var mv = load(card);
      if (mv && mv.canActivateAR) { mv.activateAR(); return; }
      var qr = card.querySelector('.btn-qr');
      if (qr) qr.click();
    });
  }

  var cards = Array.prototype.slice.call(document.querySelectorAll('.product-card-ar[data-model]'));
  cards.forEach(setup);

  /* arriving from a QR code or a link (#model-id): bring that model into view and load it */
  function fromHash() {
    if (location.hash.length < 2) return;
    var target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!target || !target.matches('.product-card-ar[data-model]')) return;
    cards.forEach(function (c) { c.classList.remove('is-target'); });
    load(target); target.classList.add('is-target');
    setTimeout(function () { target.scrollIntoView({ block: 'center' }); }, 300);
  }
  fromHash();
  window.addEventListener('hashchange', fromHash);

  /* ---------- models from the catalog ---------- */
  var slug = (location.pathname.match(/industries\/([a-z-]+)\.html/) || [])[1];
  if (!slug || !window.NGAR_CATALOG) return;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function slugify(s) { return String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

  function makeCard(m) {
    var abs = NGAR_CATALOG.abs, d = document.createElement('div');
    d.className = 'product-card-ar'; d.id = m.key; d.setAttribute('data-model', ''); d.setAttribute('data-category', slugify(m.type));
    d.innerHTML =
      '<div class="product-viewer">' +
        '<span class="product-badge">3D + AR</span>' +
        '<model-viewer data-src="' + esc(abs(m.file)) + '" poster="' + esc(abs(m.poster)) + '" alt="' + esc(m.name) + ' — 3D model" camera-controls auto-rotate ar ar-modes="webxr scene-viewer quick-look" ios-src="' + esc(abs(m.usdz)) + '" touch-action="pan-y" interaction-prompt="none" camera-orbit="-30deg 70deg auto" field-of-view="30deg" shadow-intensity="1" loading="lazy" style="width:100%;height:250px;"></model-viewer>' +
        '<button class="load3d" type="button"><span class="k"><i class="bi bi-box"></i></span><span class="t-load" data-i18n="ind.tap_load">Tap to load in 3D</span><span class="t-loading" data-i18n="ind.loading">Loading 3D…</span></button>' +
      '</div>' +
      '<div class="product-body">' +
        '<span class="product-category">' + esc(m.type) + '</span>' +
        '<h4>' + esc(m.name) + '</h4>' +
        (m.description ? '<p class="product-desc">' + esc(m.description) + '</p>' : '') +
        '<div class="product-actions">' +
          '<a href="#" class="btn-ar"><i class="bi bi-phone me-1"></i> <span data-i18n="common.view_ar">View in AR</span></a>' +
          '<button class="btn-qr" type="button" title="QR code" aria-label="Show QR code"><i class="bi bi-qr-code"></i></button>' +
        '</div>' +
      '</div>';
    return d;
  }

  /* an industry page that had no models yet: swap the "in production" message for the model grid */
  function buildLayout() {
    var wip = document.querySelector('.ind-wip'); if (!wip) return null;
    var url = 'https://nrdam.github.io/NGAR/industries/' + slug + '.html';
    var row = document.createElement('div'); row.className = 'row g-4 mt-2';
    row.innerHTML =
      '<div class="col-lg-3"><div class="client-sidebar mb-4"><h5 data-i18n="ind.categories">Categories</h5><ul class="filter-list"></ul></div>' +
      '<div class="qr-section mb-4"><h5 style="font-weight:800;margin-bottom:15px;" data-i18n="ind.scan_title">Scan to Explore</h5>' +
      '<img class="qr-image" width="160" height="160" alt="QR code for this collection" src="https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=' + encodeURIComponent(url) + '">' +
      '<p style="font-size:0.85rem;margin-top:10px;" data-i18n="ind.scan_desc">Scan with your phone to open this collection and view it in AR</p></div></div>' +
      '<div class="col-lg-9"><div class="product-grid"></div></div>';
    wip.parentNode.insertBefore(row, wip);
    wip.remove();
    var live = document.querySelector('.ind-live'); if (live) live.remove();
    return row.querySelector('.product-grid');
  }

  /* category list on the left, with counts, from the cards on the page */
  function refreshSidebar() {
    var ul = document.querySelector('.client-sidebar .filter-list'); if (!ul) return;
    var groups = {}, order = [];
    cards.forEach(function (c) {
      var k = c.getAttribute('data-category'), el = c.querySelector('.product-category');
      if (!groups[k]) { groups[k] = { label: el ? el.textContent : k, n: 0 }; order.push(k); }
      groups[k].n++;
    });
    var cur = ul.querySelector('li.active'), active = cur ? cur.getAttribute('data-filter') : 'all';
    ul.innerHTML = '<li data-filter="all"><span data-i18n="ind.all">All models</span> <span class="count">' + cards.length + '</span></li>' +
      order.map(function (k) { return '<li data-filter="' + esc(k) + '">' + esc(groups[k].label) + ' <span class="count">' + groups[k].n + '</span></li>'; }).join('');
    (ul.querySelector('li[data-filter="' + active + '"]') || ul.firstChild).classList.add('active');
  }

  NGAR_CATALOG.models(slug).then(function (list) {
    var have = {}; cards.forEach(function (c) { have[c.id] = true; });
    var add = list.filter(function (m) { return !m.builtIn && !have[m.key] && m.poster; });
    if (!add.length) return;
    var grid = document.querySelector('.product-grid') || buildLayout();
    if (!grid) return;
    add.forEach(function (m) { var card = makeCard(m); grid.appendChild(card); setup(card); cards.push(card); });
    refreshSidebar();
    if (window.NGAR_i18n) NGAR_i18n();
    fromHash();
  });
})();
