/* NextGenAR — industry pages.
   Each model card shows a still image first; the 3D model (14–24 MB) downloads
   only when the visitor taps the card or "View in AR".
   "View in AR" opens AR on supported phones; elsewhere it shows a QR code
   that opens this model on a phone. A link to #model-id preloads that model. */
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

  var cards = Array.prototype.slice.call(document.querySelectorAll('.product-card-ar[data-model]'));
  cards.forEach(function (card) {
    var btn = card.querySelector('.load3d');
    if (btn) btn.addEventListener('click', function (e) { e.preventDefault(); load(card); });

    var ar = card.querySelector('.btn-ar');
    if (ar) ar.addEventListener('click', function (e) {
      e.preventDefault();
      if (window.NGAR_AR && NGAR_AR.isPhone() && NGAR_AR.models[card.id]) {
        location.href = '../ar.html?m=' + encodeURIComponent(card.id); return;
      }
      var mv = load(card);
      if (mv && mv.canActivateAR) { mv.activateAR(); return; }
      var qr = card.querySelector('.btn-qr');
      if (qr) qr.click();
    });
  });

  /* arriving from a QR code (#model-id): bring that model into view and load it */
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
})();
