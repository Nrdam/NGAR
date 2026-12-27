/**
 * NextGenAR — Portfolio
 * Shows every model of every industry folder (from catalog.json, see catalog.js), grouped by
 * industry, with filter buttons. Cards show a preview image; clicking one loads it in the
 * featured 3D viewer, with its own AR QR code. New models uploaded to a category folder
 * appear here automatically. If the catalog cannot be read, the models of models-data.js are shown.
 */
(function () {
  "use strict";

  var ORDER = ["food-beverage", "jewelry-watches", "furniture-decor", "fashion-accessories",
    "automotive", "retail-ecommerce", "art-collectibles", "real-estate"];

  var grid = document.getElementById("portfolio-grid");
  var featuredViewer = document.getElementById("featured-viewer");
  var featuredName = document.getElementById("featured-name");
  var featuredDesc = document.getElementById("featured-desc");
  if (!grid || !featuredViewer) return;

  function enc(p) { return p.split("/").map(encodeURIComponent).join("/"); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }

  /* one entry per model, with the files the page needs */
  function fromCatalog(c) {
    var groups = [];
    ORDER.concat(Object.keys(c.categories).filter(function (k) { return ORDER.indexOf(k) < 0; })).forEach(function (slug) {
      var cat = c.categories[slug]; if (!cat) return;
      var models = cat.models.filter(function (m) { return !m.error && (m.builtIn || m.poster); }).map(function (m) {
        var b = m.builtIn;
        return {
          key: m.key, name: m.name, type: m.type, desc: m.description || "", src: enc(m.file),
          thumb: b ? "assets/img/posters/" + m.key + "-thumb.webp" : enc(m.thumb || m.poster),
          poster: b ? "assets/img/posters/" + m.key + ".webp" : enc(m.poster),
          usdz: b ? "assets/models/" + m.key + ".usdz" : enc(m.usdz || "")
        };
      });
      if (models.length) groups.push({ slug: slug, name: cat.name, models: models });
    });
    return groups;
  }
  function fromStatic() {
    var list = (window.NGAR_MODELS || []).map(function (m) {
      return { key: m.key, name: m.name, type: "", desc: m.description, src: m.src,
        thumb: "assets/img/posters/" + m.key + "-thumb.webp", poster: "assets/img/posters/" + m.key + ".webp", usdz: "assets/models/" + m.key + ".usdz" };
    });
    return list.length ? [{ slug: "furniture-decor", name: "Furniture & Decor", models: list }] : [];
  }

  var all = [], cards = [];

  function loadFeatured(i, scroll) {
    var m = all[i]; if (!m) return;
    featuredViewer.setAttribute("poster", m.poster);
    featuredViewer.setAttribute("src", m.src);
    if (m.usdz) featuredViewer.setAttribute("ios-src", m.usdz); else featuredViewer.removeAttribute("ios-src");
    featuredViewer.setAttribute("alt", m.name + " — 3D model");
    featuredName.textContent = m.name;
    featuredDesc.textContent = m.desc || m.type;
    var qr = document.getElementById("featured-qr");
    if (qr && window.NGAR_AR) { qr.src = NGAR_AR.qrImg(m.key, 240); qr.alt = "QR code: view " + m.name + " in AR"; }
    cards.forEach(function (c, k) { c.classList.toggle("is-active", k === i); });
    if (scroll) document.getElementById("portfolio-featured").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function render(groups) {
    all = []; cards = []; grid.innerHTML = "";
    var total = groups.reduce(function (n, g) { return n + g.models.length; }, 0);

    /* filter buttons */
    var chips = document.createElement("div");
    chips.className = "col-12 pf-chips";
    chips.innerHTML = '<button type="button" class="is-on" data-f="all"><span data-i18n="ind.all">All models</span> <b>' + total + "</b></button>" +
      groups.map(function (g) {
        var k = window.NGAR_CATALOG && NGAR_CATALOG.i18nKey[g.slug];
        return '<button type="button" data-f="' + g.slug + '"><span' + (k ? ' data-i18n="usecases.' + k + '"' : "") + ">" + esc(g.name) + "</span> <b>" + g.models.length + "</b></button>";
      }).join("");
    grid.appendChild(chips);

    groups.forEach(function (g) {
      var k = window.NGAR_CATALOG && NGAR_CATALOG.i18nKey[g.slug];
      var head = document.createElement("div");
      head.className = "col-12 pf-head"; head.setAttribute("data-group", g.slug);
      head.innerHTML = "<h3><span" + (k ? ' data-i18n="usecases.' + k + '"' : "") + ">" + esc(g.name) + "</span> <small>" + g.models.length + "</small></h3>" +
        '<a href="industries/' + g.slug + '.html"><span data-i18n="ind.open_page">Open the industry page</span> <i class="bi bi-arrow-right"></i></a>';
      grid.appendChild(head);

      g.models.forEach(function (m) {
        var i = all.push(m) - 1;
        var col = document.createElement("div");
        col.className = "col-xl-3 col-lg-4 col-6"; col.setAttribute("data-group", g.slug);
        var card = document.createElement("div");
        card.className = "portfolio-card-item";
        card.setAttribute("role", "button"); card.setAttribute("tabindex", "0");
        card.setAttribute("aria-label", "Load " + m.name + " in the viewer");
        card.innerHTML = '<img class="pf-thumb" src="' + esc(m.thumb) + '" alt="" loading="lazy">' +
          '<div class="portfolio-card-info"><h4>' + esc(m.name) + "</h4>" + (m.type ? '<p class="text-muted">' + esc(m.type) + "</p>" : "") + "</div>";
        card.addEventListener("click", function () { loadFeatured(i, true); });
        card.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); loadFeatured(i, true); } });
        cards.push(card); col.appendChild(card); grid.appendChild(col);
      });
    });

    chips.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      chips.querySelectorAll("button").forEach(function (x) { x.classList.toggle("is-on", x === b); });
      var f = b.getAttribute("data-f");
      grid.querySelectorAll("[data-group]").forEach(function (el) { el.hidden = f !== "all" && el.getAttribute("data-group") !== f; });
    });

    if (window.NGAR_i18n) NGAR_i18n();
    /* ?m=<key> opens that model first */
    var want = new URLSearchParams(location.search).get("m"), first = 0;
    all.forEach(function (m, k) { if (m.key === want) first = k; });
    loadFeatured(first, false);
  }

  /* scripts after this one (catalog.js) are ready once the page has been parsed */
  document.addEventListener("DOMContentLoaded", function () {
    if (!window.NGAR_CATALOG) { render(fromStatic()); return; }
    NGAR_CATALOG.ready.then(function (c) {
      var groups = c ? fromCatalog(c) : [];
      render(groups.length ? groups : fromStatic());
    });
  });
})();
