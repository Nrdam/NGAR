// NextGenAR: QR code -> AR camera, with no page in between.
// A product QR code holds https://ngar.vercel.app/ar/<model-key> (see vercel.json).
// This function answers with a redirect chosen for the phone that scanned it:
//   Android -> Google Scene Viewer in AR (intent URL; falls back to the 3D viewer page)
//   iPhone  -> the model's .usdz file, which Safari opens in AR Quick Look
//   other   -> ar.html, which shows the 3D viewer and the QR code
// A redirect sent at the start of the navigation lets the phone open the AR app at once;
// a script on a page cannot do that without a tap.
module.exports = async function (req, res) {
  const key = String((req.query && req.query.m) || '').toLowerCase().replace(/[^a-z0-9-]/g, '');
  const host = 'https://' + (req.headers['x-forwarded-host'] || req.headers.host);
  const ua = String(req.headers['user-agent'] || '');
  const page = host + '/ar.html?m=' + encodeURIComponent(key);
  const go = (url) => { res.statusCode = 302; res.setHeader('Location', url); res.setHeader('Cache-Control', 'no-store'); res.end(); };

  // find the model in catalog.json (every model of every industry folder)
  let model = null, slug = '';
  try {
    const r = await fetch(host + '/catalog.json', { headers: { 'cache-control': 'no-cache' } });
    const c = await r.json();
    for (const s of Object.keys(c.categories || {})) {
      const m = (c.categories[s].models || []).find((x) => x.key === key && !x.error);
      if (m) { model = m; slug = s; break; }
    }
  } catch (e) { /* unknown model or catalog unavailable: ar.html explains */ }
  if (!model) return go(page);

  const enc = (p) => p.split('/').map(encodeURIComponent).join('/');
  // models prepared by hand keep their real-size AR copies in assets/models/
  const glb = host + '/' + (model.builtIn ? 'assets/models/' + key + '.glb' : enc(model.arGlb || model.file));
  const usdz = model.builtIn ? host + '/assets/models/' + key + '.usdz' : (model.usdz ? host + '/' + enc(model.usdz) : '');
  const back = host + '/industries/' + slug + '.html#' + key;

  if (/Android/i.test(ua)) {
    const fallback = page + '&web=1';     // no AR app / unsupported phone: interactive 3D viewer
    return go('intent://arvr.google.com/scene-viewer/1.0?file=' + encodeURIComponent(glb) +
      '&mode=ar_preferred&resizable=true&title=' + encodeURIComponent(model.name) + '&link=' + encodeURIComponent(back) +
      '#Intent;scheme=https;package=com.google.android.googlequicksearchbox;action=android.intent.action.VIEW;' +
      'S.browser_fallback_url=' + encodeURIComponent(fallback) + ';end;');
  }
  if (/iPhone|iPad|iPod/i.test(ua) && usdz) return go(usdz + '#allowsContentScaling=1');
  return go(page);   // computers, and iPads that present themselves as a Mac: ar.html decides
};
