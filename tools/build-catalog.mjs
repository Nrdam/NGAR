// Builds catalog.json from the category folders, and for each new or changed model
// makes a preview image and the phone AR files (Android .glb + iPhone .usdz at real size).
// Run by GitHub Actions on every push (.github/workflows/catalog.yml) of the NGAR repository; can also run locally:
//   cd tools && npm install && node build-catalog.mjs
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = 'ar-files';                       // generated files (no leading "_": GitHub Pages would hide it)
const BASE = 'https://nrdam.github.io/NGAR/';
export const CATEGORIES = [
  ['food-beverage', 'Food & Beverage'], ['jewelry-watches', 'Jewelry & Watches'], ['furniture-decor', 'Furniture & Decor'],
  ['fashion-accessories', 'Fashion & Accessories'], ['automotive', 'Automotive'], ['retail-ecommerce', 'Retail & E-Commerce'],
  ['art-collectibles', 'Art & Collectibles'], ['real-estate', 'Real Estate']];

const slug = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'model';
const title = s => s.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/\b\w/g, c => c.toUpperCase());
const sha = f => crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex');
const rel = p => p.split(path.sep).join('/');

const old = fs.existsSync(path.join(ROOT, 'catalog.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT, 'catalog.json'), 'utf8')) : { categories: {} };
const oldBy = {}; for (const c of Object.values(old.categories || {})) for (const m of c.models || []) oldBy[m.file] = m;

// 1. scan the folders
const jobs = [], catalog = { updated: new Date().toISOString(), base: BASE, categories: {} }, keys = new Set(), problems = [];
for (const [cs, folder] of CATEGORIES) {
  const dir = path.join(ROOT, folder); const models = [];
  catalog.categories[cs] = { name: folder, folder, models };
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir).filter(f => /\.glb$/i.test(f)).sort((a, b) => a.localeCompare(b))) {
    const file = rel(path.join(folder, f)), base = f.replace(/\.glb$/i, '');
    let info = {}; const side = path.join(dir, base + '.json');
    if (fs.existsSync(side)) { try { info = JSON.parse(fs.readFileSync(side, 'utf8')); } catch (e) { problems.push(`${folder}/${base}.json is not valid JSON (${e.message})`); } }
    let key = slug(info.key || base); if (keys.has(key)) key = cs + '-' + key; keys.add(key);
    const m = { key, name: info.name || title(base), type: info.type || folder, description: info.description || '', file,
      hash: sha(path.join(dir, f)), size: info.size || null };
    if (info.builtIn) m.builtIn = true;          // already prepared on the website by hand
    const prev = oldBy[file];
    const prevSame = prev && prev.hash === m.hash && JSON.stringify(prev.size) === JSON.stringify(m.size);
    if (m.builtIn) { /* nothing to generate */ }
    else if (prevSame && prev.poster && [prev.poster, prev.thumb, prev.usdz, prev.arGlb].every(p => fs.existsSync(path.join(ROOT, p)))) {
      Object.assign(m, { poster: prev.poster, thumb: prev.thumb, usdz: prev.usdz, arGlb: prev.arGlb, dims: prev.dims, scale: prev.scale });
      if (prev.warning) m.warning = prev.warning;
    } else jobs.push(m);
    models.push(m);
  }
}

// 2. glTF scaling without re-encoding: wrap the scene in a scaled root node
function scaleGlb(buf, s) {
  const jsonLen = buf.readUInt32LE(12), json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8')), rest = buf.subarray(20 + jsonLen);
  json.nodes ||= [];
  for (const sc of json.scenes || []) { const i = json.nodes.length; json.nodes.push({ name: 'real_world_scale', scale: [s, s, s], children: sc.nodes || [] }); sc.nodes = [i]; }
  let j = Buffer.from(JSON.stringify(json)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 0x20)]);
  const h = Buffer.alloc(20); h.writeUInt32LE(0x46546C67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(20 + j.length + rest.length, 8); h.writeUInt32LE(j.length, 12); h.writeUInt32LE(0x4E4F534A, 16);
  return Buffer.concat([h, j, rest]);
}

// 3. render previews and export USDZ in a headless browser
if (jobs.length) {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT)) { r.writeHead(403); r.end(); return; }
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'access-control-allow-origin': '*' }); r.end(d); }); }).listen(0);
  const port = srv.address().port;
  const browser = await chromium.launch(process.env.CI ? { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }
    : { channel: 'msedge', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 900, height: 900 } })).newPage();
  page.on('pageerror', e => console.log('  [page]', e.message));
  const parts = {};
  await page.exposeFunction('save', (name, b64, last) => { (parts[name] ||= []).push(Buffer.from(b64, 'base64')); if (last) { const f = path.join(ROOT, name); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.concat(parts[name])); delete parts[name]; } });
  await page.setContent(`<html><body style="margin:0;background:transparent">
<script type="module" src="https://unpkg.com/@google/model-viewer@4/dist/model-viewer.min.js"></script>
<script type="importmap">{"imports":{"three":"https://unpkg.com/three@0.170.0/build/three.module.js","three/addons/":"https://unpkg.com/three@0.170.0/examples/jsm/"}}</script>
<model-viewer id="mv" camera-orbit="-30deg 70deg auto" field-of-view="28deg" interaction-prompt="none" shadow-intensity="0" exposure="1.05" style="width:900px;height:900px;background:transparent"></model-viewer>
<script type="module">
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { USDZExporter } from 'three/addons/exporters/USDZExporter.js';
async function send(name, blobOrBytes) {
  const data = blobOrBytes instanceof Uint8Array ? blobOrBytes : new Uint8Array(await blobOrBytes.arrayBuffer());
  const CH = 4 << 20; if (!data.length) throw new Error('empty ' + name);
  for (let i = 0; i < data.length; i += CH) { const p = data.subarray(i, i + CH); let s = ''; for (let j = 0; j < p.length; j += 0x8000) s += String.fromCharCode.apply(null, p.subarray(j, j + 0x8000)); await window.save(name, btoa(s), i + CH >= data.length); }
}
const blob = (c, w) => { const k = document.createElement('canvas'); k.width = w; k.height = Math.round(c.height * w / c.width); k.getContext('2d').drawImage(c, 0, 0, k.width, k.height);
  return new Promise(r => k.toBlob(r, 'image/webp', 0.86)); };
window.build = async (url, size, out) => {
  // dimensions + USDZ with three.js
  const loader = new GLTFLoader(); const draco = new DRACOLoader(); draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
  loader.setDRACOLoader(draco); loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync(url);
  const v = new THREE.Box3().setFromObject(gltf.scene).getSize(new THREE.Vector3());
  let s = 1;
  if (size) { const [axis, metres] = Object.entries(size)[0]; const d = { width: v.x, height: v.y, depth: v.z, max: Math.max(v.x, v.y, v.z) }[axis];
    if (!d || !(metres > 0)) throw new Error('size must be like {"height": 0.85} (width, height, depth or max, in metres)'); s = metres / d; }
  const root = new THREE.Group(); root.scale.setScalar(s); root.add(gltf.scene); root.updateMatrixWorld(true);
  const big = Math.max(v.x, v.y, v.z) * s;
  await send(out.usdz, await new USDZExporter().parseAsync(root, { quickLookCompatible: true, maxTextureSize: big > 0.6 ? 1024 : 2048 }));
  // preview images with model-viewer
  const mv = document.getElementById('mv');
  await new Promise((ok, no) => { mv.addEventListener('load', ok, { once: true }); mv.addEventListener('error', () => no(new Error('model-viewer could not load the model')), { once: true }); mv.src = url; });
  await new Promise(r => setTimeout(r, 1200));
  const full = await mv.toBlob({ mimeType: 'image/png' }); const img = await createImageBitmap(full);
  const k = document.createElement('canvas'); k.width = img.width; k.height = img.height; k.getContext('2d').drawImage(img, 0, 0);
  await send(out.poster, await blob(k, 900)); await send(out.thumb, await blob(k, 420));
  return { scale: s, dims: [v.x, v.y, v.z].map(x => +(x * s).toFixed(3)) };
};
window.ready = true;
</script></body></html>`);
  await page.waitForFunction(() => window.ready && customElements.get('model-viewer'), null, { timeout: 180000 });
  for (const m of jobs) {
    const cs = Object.keys(catalog.categories).find(k => catalog.categories[k].models.includes(m));
    const dir = `${OUT}/${cs}/${m.key}`;
    const out = { poster: dir + '.webp', thumb: dir + '-thumb.webp', usdz: dir + '.usdz' };
    const t = Date.now();
    try {
      const r = await page.evaluate(a => window.build(...a), [`http://localhost:${port}/${m.file.split('/').map(encodeURIComponent).join('/')}`, m.size, out]);
      m.scale = +r.scale.toPrecision(6); m.dims = r.dims;
      if (Math.abs(r.scale - 1) > 1e-6) { m.arGlb = dir + '.glb'; fs.writeFileSync(path.join(ROOT, m.arGlb), scaleGlb(fs.readFileSync(path.join(ROOT, m.file)), r.scale)); }
      else m.arGlb = m.file;
      Object.assign(m, out);
      const big = Math.max(...r.dims);
      if (big > 6 || big < 0.02) m.warning = `In AR this model will be ${big.toFixed(2)} m on its longest side. If that is wrong, add a "size" to its .json file.`;
      console.log(`${m.file}: ok, ${r.dims.join(' x ')} m${m.warning ? ' (check size)' : ''}, ${((Date.now() - t) / 1000).toFixed(0)} s`);
    } catch (e) { m.error = e.message.split('\n')[0]; problems.push(`${m.file}: ${m.error}`); console.log(`${m.file}: FAILED ${m.error}`); }
  }
  await browser.close(); srv.close();
}

// 4. remove generated files that no model uses any more, then save
const used = new Set(); for (const c of Object.values(catalog.categories)) for (const m of c.models) for (const p of [m.poster, m.thumb, m.usdz, m.arGlb]) if (p) used.add(p);
const walk = d => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]) : [];
for (const f of walk(path.join(ROOT, OUT))) if (!used.has(rel(path.relative(ROOT, f)))) fs.rmSync(f);
if (problems.length) catalog.problems = problems;
// keep the old date when nothing else changed, so an unchanged catalog is not committed again
const strip = c => JSON.stringify({ ...c, updated: 0 });
if (old.updated && strip(old) === strip(catalog)) catalog.updated = old.updated;
fs.writeFileSync(path.join(ROOT, 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n');
const n = Object.values(catalog.categories).reduce((a, c) => a + c.models.length, 0);
console.log(`catalog.json: ${n} models, ${jobs.length} prepared now${problems.length ? ', problems:\n - ' + problems.join('\n - ') : ''}`);
