/* NextGenAR — model catalog.
   Models are uploaded to the category folders at the root of this repository (Nrdam/NGAR). A GitHub Action
   builds catalog.json (with previews and AR files); this script reads it so new models appear on the
   site without editing it, and opens "Coming Soon" industries as soon as they have a model. */
(function () {
  'use strict';
  var BASE = new URL('../../', document.currentScript.src).href, URL_ = BASE + 'catalog.json', CK = 'ngar-catalog-v1', TTL = 5 * 60 * 1000;
  var I18N = { 'food-beverage': 'restaurants', 'jewelry-watches': 'jewelry', 'furniture-decor': 'furniture', 'fashion-accessories': 'fashion',
    'automotive': 'automotive', 'retail-ecommerce': 'ecommerce', 'art-collectibles': 'art', 'real-estate': 'realestate' };

  function abs(p) { return p ? BASE + p.split('/').map(encodeURIComponent).join('/') : ''; }
  function load() {
    try { var c = JSON.parse(sessionStorage.getItem(CK)); if (c && Date.now() - c.t < TTL) return Promise.resolve(c.d); } catch (e) {}
    return fetch(URL_, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (d) { try { sessionStorage.setItem(CK, JSON.stringify({ t: Date.now(), d: d })); } catch (e) {} }
      return d;
    }).catch(function () { return null; });
  }
  var ready = load();
  function usable(m) { return !m.error; }

  window.NGAR_CATALOG = {
    ready: ready, abs: abs, i18nKey: I18N,
    /* models of one industry (slug such as "food-beverage") */
    models: function (slug) { return ready.then(function (c) { return c && c.categories[slug] ? c.categories[slug].models.filter(usable) : []; }); },
    /* one model by its key, with the industry it belongs to */
    find: function (key) {
      return ready.then(function (c) {
        if (!c) return null;
        for (var s in c.categories) { var l = c.categories[s].models; for (var i = 0; i < l.length; i++) if (l[i].key === key && usable(l[i])) return { slug: s, model: l[i] }; }
        return null;
      });
    }
  };

  /* open the industries that now have models */
  ready.then(function (c) {
    if (!c) return;
    var inSub = /\/industries\//.test(location.pathname);
    Object.keys(c.categories).forEach(function (slug) {
      if (!c.categories[slug].models.some(usable)) return;
      var k = 'usecases.' + I18N[slug];
      document.querySelectorAll('.nav-soon').forEach(function (li) {
        if (!li.querySelector('[data-i18n="' + k + '"]')) return;
        var a = li.querySelector('a'); a.href = (inSub ? '../' : '') + 'industries/' + slug + '.html'; a.removeAttribute('aria-disabled');
        var t = li.querySelector('.soon-tag'); if (t) t.remove();
        li.classList.remove('nav-soon');
      });
      document.querySelectorAll('.usecase-link.is-soon').forEach(function (d) {
        if (!d.querySelector('[data-i18n="' + k + '"]')) return;
        var a = document.createElement('a'); a.className = 'usecase-link'; a.href = 'industries/' + slug + '.html';
        while (d.firstChild) a.appendChild(d.firstChild);
        d.replaceWith(a);
        var card = a.querySelector('.usecase-card'); if (card) card.classList.remove('is-coming');
        var b = a.querySelector('.badge-coming-soon'); if (b) b.remove();
      });
      if (inSub && location.pathname.indexOf('/' + slug + '.html') > -1) { var s = document.querySelector('.client-badge .soon'); if (s) s.remove(); }
    });
  });
})();
