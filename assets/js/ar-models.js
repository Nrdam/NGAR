/* NextGenAR — every model that can be opened in AR.
   glb  = Android (Google Scene Viewer) and the 3D viewers
   usdz = iPhone / iPad (Apple AR Quick Look), hosted on this site
   Original models are in the category folders at the root of this repo; real-size AR copies in assets/models/,
   a still image to assets/img/posters/, then one line here. */
(function () {
  /* glb = original model; arGlb / usdz = copies at real-world size for phone AR (Android / iPhone) */
  var R = 'https://nrdam.github.io/NGAR/';
  var F = R + 'Furniture%20%26%20Decor/';
  var FOOD = 'industries/food-beverage.html', FURN = 'industries/furniture-decor.html';
  function m(name, glb, page) { return { name: name, glb: glb, page: page }; }
  var list = {
    'chair':        m('Modern Chair', F + 'chair.glb', FURN),
    'chair-07':     m('Chair N°07', F + 'furniture__no-07%20chaire.glb', FURN),
    'gaming-chair': m('Gaming Chair', F + 'gaming_chair.glb', FURN),
    'luxury-couch': m('Luxury Couch', F + 'luxury_modern_couch_-_black.glb', FURN),
    'bed':          m('Realistic Bed', F + 'realistic_bed_3d_model.glb', FURN),
    'burger':       m('Classic Burger', R + 'Food%20%26%20Beverage/Burger.glb', FOOD),
    'couscous':     m('Moroccan Couscous', R + 'Food%20%26%20Beverage/couscous.glb', FOOD),
    'pizza':        m('Margherita Pizza', R + 'Food%20%26%20Beverage/Pizza.glb', FOOD),
    'pizza-2':      m('Cheese Pizza', R + 'Food%20%26%20Beverage/pizza%202.glb', FOOD),
    'dish':         m('Fries Bowl', R + 'Food%20%26%20Beverage/dish.glb', FOOD)
  };
  Object.keys(list).forEach(function (k) {
    list[k].key = k;
    list[k].usdz = 'assets/models/' + k + '.usdz'; list[k].arGlb = 'assets/models/' + k + '.glb';
    list[k].poster = 'assets/img/posters/' + k + '.webp';
  });
  window.NGAR_AR = {
    LIVE: 'https://nrdam.github.io/NGAR/',
    models: list,
    /* the address a QR code should hold: scanning it opens the phone's AR camera */
    arUrl: function (key) { return 'https://nrdam.github.io/NGAR/ar.html?m=' + encodeURIComponent(key); },
    qrImg: function (key, size) {
      return 'https://api.qrserver.com/v1/create-qr-code/?size=' + (size || 240) + 'x' + (size || 240) + '&margin=8&data=' + encodeURIComponent(this.arUrl(key));
    },
    isPhone: function () {
      var ua = navigator.userAgent;
      return /Android|iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    }
  };
})();
