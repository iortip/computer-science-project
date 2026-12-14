/* «Живость» фона по скриншоту: уникальные цвета и sd яркости по регионам.
   Главная метрика BRIEF-3 §5: ≥8000 цветов, sd фоновой области ≥6.

   Запуск:
     node qa/shot-stat.mjs                        — qa/shots/home-dark.png
     node qa/shot-stat.mjs --img=qa/shots/stats-dark.png
     node qa/shot-stat.mjs --img=... --json=qa/shot-stat.json
     node qa/shot-stat.mjs --all                  — все qa/shots/*.png, строка на файл
     node qa/shot-stat.mjs --region=8,420,120     — своя область фона
   Печатает: размер, уникальные цвета (квантование >>2), sd по 4 регионам, ASCII-карту. */
import { spawn } from 'node:child_process';
import { rmSync, readdirSync, writeFileSync } from 'node:fs';
import { join, basename } from 'node:path';
import { tmpdir } from 'node:os';

const argv = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const s = a.replace(/^--/, '');
    const i = s.indexOf('=');
    return i < 0 ? [s, '1'] : [s.slice(0, i), s.slice(i + 1)];
  })
);

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ROOT = 'C:\\Users\\User\\Desktop\\Проект\\site';
const SHOTS = join(ROOT, 'qa', 'shots');
const PORT = 9492;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const region = (argv.region || '8,420,120').split(',').map(Number);

const targets = argv.all
  ? readdirSync(SHOTS).filter((f) => f.endsWith('.png')).map((f) => join(SHOTS, f))
  : [argv.img ? join(ROOT, argv.img) : join(SHOTS, 'home-dark.png')];

const PROFILE = join(tmpdir(), 'qa-stat-' + Date.now());
const chrome = spawn(CHROME, [
  '--headless=new', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE,
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars',
  '--allow-file-access-from-files', '--window-size=1440,900',
  'file:///' + targets[0].replace(/\\/g, '/').replace(/ /g, '%20').replace(/[А-Яа-яЁё]/g, (c) => encodeURIComponent(c)),
], { stdio: 'ignore' });

let wsUrl = null;
for (let i = 0; i < 80 && !wsUrl; i++) {
  try {
    const l = await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json();
    const p = l.find((t) => t.type === 'page');
    if (p) wsUrl = p.webSocketDebuggerUrl;
  } catch (e) { /* ждём */ }
  if (!wsUrl) await sleep(200);
}
const ws = new WebSocket(wsUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0;
const pend = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pend.has(m.id)) {
    const p = pend.get(m.id); pend.delete(m.id);
    m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result);
  }
};
const send = (method, params = {}) => new Promise((res, rej) => {
  const id = ++seq; pend.set(id, { resolve: res, reject: rej });
  ws.send(JSON.stringify({ id, method, params }));
});
const ev = async (x) => {
  const r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) return 'ERR ' + (r.exceptionDetails.exception?.description || '').split('\n')[0];
  return r.result.value;
};
await send('Runtime.enable');
await send('Page.enable');
await sleep(700);

const MEASURE = (src) => `(async () => {
  const img = new Image();
  img.src = ${JSON.stringify(src)};
  await new Promise((r, j) => { img.onload = r; img.onerror = j; });
  const W = img.naturalWidth, H = img.naturalHeight;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, W, H).data;
  const uniq = new Set();
  const exact = new Set();
  /* тон: 12 секторов, считаем покрытие только по заметно цветным пикселям */
  const hueBuckets = new Array(12).fill(0);
  let colored = 0;
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) {
    const i = (y * W + x) * 4;
    const r = d[i], g = d[i + 1], b = d[i + 2];
    uniq.add((r >> 2) + ',' + (g >> 2) + ',' + (b >> 2));
    exact.add(r + ',' + g + ',' + b);
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    const sat = mx ? (mx - mn) / mx : 0;
    if (sat > 0.18 && mx > 28) {
      colored++;
      let h;
      const dd = mx - mn;
      if (mx === r) h = 60 * (((g - b) / dd) % 6);
      else if (mx === g) h = 60 * ((b - r) / dd + 2);
      else h = 60 * ((r - g) / dd + 4);
      if (h < 0) h += 360;
      hueBuckets[Math.floor(h / 30) % 12] += 1;
    }
  }
  const huesAll = hueBuckets.map((n, k) => ({ deg: k * 30, share: +(100 * n / Math.max(1, colored)).toFixed(1) }));
  const hues = hueBuckets
    .map((n, k) => ({ deg: k * 30, share: +(100 * n / Math.max(1, colored)).toFixed(1) }))
    .filter((h) => h.share >= 2)
    .sort((a, b) => b.share - a.share);
  const patch = (px, py, s) => {
    let cnt = 0, vals = [], sr = 0, sg = 0, sb = 0;
    for (let y = py; y < py + s && y < H; y++) for (let x = px; x < px + s && x < W; x++) {
      const i = (y * W + x) * 4;
      sr += d[i]; sg += d[i + 1]; sb += d[i + 2];
      vals.push(0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]);
      cnt++;
    }
    const m = vals.reduce((a, b) => a + b, 0) / (cnt || 1);
    let v = 0;
    for (const q of vals) v += (q - m) * (q - m);
    const sd = Math.sqrt(v / (cnt || 1));
    return { luma: +m.toFixed(1), sd: +sd.toFixed(2), rgb: [Math.round(sr / (cnt || 1)), Math.round(sg / (cnt || 1)), Math.round(sb / (cnt || 1))] };
  };
  const regions = {
    /* три точки приёмки: лево-центр (чистый фон), право-низ, центр */
    leftCenter: patch(${region[0]}, ${region[1]}, ${region[2]}),
    rightBottom: patch(Math.max(0, W - 220), Math.max(0, H - 220), 120),
    center: patch(Math.max(0, Math.round(W / 2) - 60), Math.max(0, Math.round(H / 2) - 60), 120),
    topLeft: patch(8, 120, 120),
    topRight: patch(Math.max(0, W - 128), 120, 120),
    bottomMid: patch(Math.max(0, Math.round(W / 2) - 60), Math.max(0, H - 160), 120),
  };
  regions.background = regions.leftCenter;
  const ramp = ' .,:;i1tfLCG08@';
  const rows = 22, cols = 54, art = [];
  for (let r = 0; r < rows; r++) {
    let line = '';
    for (let col = 0; col < cols; col++) {
      const x0 = Math.floor(col * W / cols), x1 = Math.floor((col + 1) * W / cols);
      const y0 = Math.floor(r * H / rows), y1 = Math.floor((r + 1) * H / rows);
      let s = 0, k = 0;
      for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) {
        const i = (y * W + x) * 4;
        s += (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255; k++;
      }
      line += ramp[Math.min(14, Math.round((s / k) * 14))];
    }
    art.push(line);
  }
  return { size: W + 'x' + H, uniqueColors: uniq.size, exactColors: exact.size, hues, huesAll, colored, regions, art };
})()`;

const results = {};
for (const file of targets) {
  const src = 'file:///' + file.replace(/\\/g, '/').replace(/[А-Яа-яЁё]/g, (c) => encodeURIComponent(c));
  const o = await ev(MEASURE(src));
  if (typeof o === 'string') { console.log(basename(file), o); continue; }
  results[basename(file)] = o;
  console.log(
    basename(file).padEnd(24),
    o.size.padEnd(10),
    'точных', String(o.exactColors).padStart(6),
    '| >>2', String(o.uniqueColors).padStart(6),
    '| sd L/R/C', [o.regions.leftCenter.sd, o.regions.rightBottom.sd, o.regions.center.sd].join('/'),
    '| тона', o.hues.length
  );
  if (!argv.all) {
    console.log('регионы:', JSON.stringify(o.regions));
    console.log('тона (≥2%):', JSON.stringify(o.hues));
    console.log('все тона:', JSON.stringify(o.huesAll), 'цветных пикселей', o.colored);
    o.art.forEach((l) => console.log('|' + l + '|'));
  }
}

if (argv.json) writeFileSync(join(ROOT, argv.json), JSON.stringify(results, null, 2), 'utf8');
ws.close();
chrome.kill();
await sleep(250);
try { rmSync(PROFILE, { recursive: true, force: true }); } catch (e) { /* занят */ }


