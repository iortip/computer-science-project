/* Экспериментальный стенд: подбираем параметры слоя фона под числа BRIEF-3 §5.
   Для каждого варианта: снимок + уникальные цвета + sd области (8,420,120).
   Запуск: node qa/exp-bg.mjs --target=dark|light */
import { spawn } from 'node:child_process';
import { rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const argv = Object.fromEntries(process.argv.slice(2).map((a) => {
  const s = a.replace(/^--/, ''); const i = s.indexOf('=');
  return i < 0 ? [s, '1'] : [s.slice(0, i), s.slice(i + 1)];
}));
const theme = argv.target || 'dark';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PAGE = 'file:///C:/Users/User/Desktop/%D0%9F%D1%80%D0%BE%D0%B5%D0%BA%D1%82/site/index.html';
const ROOT = 'C:\\Users\\User\\Desktop\\Проект\\site';
const PORT = 9494;
const PROFILE = join(tmpdir(), 'qa-exp-' + Date.now());
mkdirSync(join(ROOT, 'qa', 'shots'), { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE,
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars',
  '--allow-file-access-from-files', '--force-device-scale-factor=1',
  '--window-size=1440,900', PAGE,
], { stdio: 'ignore' });

let wsUrl = null;
for (let i = 0; i < 80 && !wsUrl; i++) {
  try {
    const l = await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json();
    const p = l.find((t) => t.type === 'page');
    if (p) wsUrl = p.webSocketDebuggerUrl;
  } catch (e) { /* */ }
  if (!wsUrl) await sleep(200);
}
const ws = new WebSocket(wsUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pend = new Map();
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
await send('Runtime.enable'); await send('Page.enable');
await sleep(1500);
await ev(`(() => { const b = Array.from(document.querySelectorAll('.segmented-item')).find(x => x.getAttribute('aria-label') === '${theme === 'dark' ? 'Тёмная тема' : 'Светлая тема'}'); if (b) b.click(); })()`);
await sleep(500);

const MEASURE = `async (dataUrl) => {
  const img = new Image(); img.src = dataUrl;
  await new Promise((r, j) => { img.onload = r; img.onerror = j; });
  const W = img.naturalWidth, H = img.naturalHeight;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, W, H).data;
  const uniq = new Set(); const exact = new Set();
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) {
    const i = (y * W + x) * 4; uniq.add((d[i] >> 2) + ',' + (d[i + 1] >> 2) + ',' + (d[i + 2] >> 2));
    exact.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]);
  }
  const patch = (px, py, s) => {
    const vals = [];
    for (let y = py; y < py + s && y < H; y++) for (let x = px; x < px + s && x < W; x++) {
      const i = (y * W + x) * 4;
      vals.push(0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]);
    }
    const m = vals.reduce((a, b) => a + b, 0) / vals.length;
    let v = 0; for (const q of vals) v += (q - m) * (q - m);
    return { luma: +m.toFixed(1), sd: +Math.sqrt(v / vals.length).toFixed(2) };
  };
  return { size: W + 'x' + H, uniq: uniq.size, exact: exact.size, mid: patch(8, 420, 120), blank: patch(Math.max(0, W - 220), H - 220, 120) };
}`;

const VARIANTS = {
  v0: '',
  v1: `.bg::after { display: none; }`,
  v2: `.bg-light--a { width: 900px; height: 900px; } .bg-light--b { width: 780px; height: 780px; left: -8%; top: 26%; } .bg-light--c { width: 820px; height: 820px; }`,
  v3: `.bg-grid { background-size: 32px 32px, 32px 32px; --bg-grid-line: rgba(122,168,255,.09); -webkit-mask-image: radial-gradient(140% 120% at 46% 10%, #000 0%, rgba(0,0,0,.5) 55%, transparent 92%) !important; mask-image: radial-gradient(140% 120% at 46% 10%, #000 0%, rgba(0,0,0,.5) 55%, transparent 92%) !important; }`,
  v4: `.bg-noise { opacity: .07; mix-blend-mode: soft-light; }`,
  v5: `.bg::after { display: none; } .bg-light--a { width: 900px; height: 900px; } .bg-light--b { width: 780px; height: 780px; left: -8%; top: 26%; } .bg-light--c { width: 820px; height: 820px; } .bg-noise { opacity: .07; mix-blend-mode: soft-light; } .bg-grid { -webkit-mask-image: radial-gradient(140% 120% at 46% 10%, #000 0%, rgba(0,0,0,.5) 55%, transparent 92%) !important; mask-image: radial-gradient(140% 120% at 46% 10%, #000 0%, rgba(0,0,0,.5) 55%, transparent 92%) !important; }`,
  v6: `[data-theme='light'] .bg-light { mix-blend-mode: normal; } [data-theme='light'] .bg::after { background: radial-gradient(72% 58% at 50% 44%, rgba(255,255,255,.55), transparent 80%); }`,
  v7: `.bg-noise { opacity: .5; mix-blend-mode: normal; }`,
  v8: `.bg::before { content: ''; position: absolute; inset: 0; background: radial-gradient(60% 50% at 20% 22%, rgba(46,107,255,.4), transparent 70%), radial-gradient(50% 60% at 78% 38%, rgba(122,86,255,.28), transparent 70%), radial-gradient(60% 55% at 58% 86%, rgba(86,166,255,.34), transparent 72%), radial-gradient(40% 40% at 44% 58%, rgba(20,90,220,.3), transparent 70%); }`,
  v9: `.bg-noise { opacity: .18; mix-blend-mode: soft-light; }`,
  v10: `.bg { background: radial-gradient(70% 60% at 6% 0%, #16459f 0%, rgba(20,60,140,0) 62%), radial-gradient(60% 55% at 96% 8%, #1a3f9a 0%, rgba(26,63,154,0) 60%), radial-gradient(70% 65% at 52% 108%, #0a2f7e 0%, rgba(10,47,126,0) 62%), radial-gradient(50% 45% at 44% 48%, #0d2a63 0%, rgba(13,42,99,0) 70%), linear-gradient(160deg, #0a1f4a 0%, #06122c 46%, #05070f 100%); }`,
  v11: `.bg { background: radial-gradient(70% 60% at 6% 0%, #16459f 0%, rgba(20,60,140,0) 62%), radial-gradient(60% 55% at 96% 8%, #1a3f9a 0%, rgba(26,63,154,0) 60%), radial-gradient(70% 65% at 52% 108%, #0a2f7e 0%, rgba(10,47,126,0) 62%), radial-gradient(50% 45% at 44% 48%, #0d2a63 0%, rgba(13,42,99,0) 70%), linear-gradient(160deg, #0a1f4a 0%, #06122c 46%, #05070f 100%); } .bg-noise { opacity: .12; mix-blend-mode: normal; }`,
  v12: `.bg-noise { opacity: .3; mix-blend-mode: color-dodge; }`,
  v13: `.bg-grid { background-size: 8px 8px, 8px 8px; -webkit-mask-image: none; mask-image: none; }`,
  v14: `.bg-noise { background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23n)'/%3E%3C/svg%3E"); opacity: .035; mix-blend-mode: overlay; }`,
  v15: `.bg-noise { background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23n)'/%3E%3C/svg%3E"); opacity: .09; mix-blend-mode: soft-light; }`,
  v16: `.bg-noise { background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23n)'/%3E%3C/svg%3E"); opacity: .2; mix-blend-mode: overlay; }`,
  /* калибровка: что вообще даёт много «уникальных цветов» */
  v17: `.bg { background: conic-gradient(from 0deg at 40% 40%, #0a2a6a, #1a5cff, #4fd0ff, #6a3cff, #0a2a6a); }`,
  v18: `.bg { background: radial-gradient(circle at 30% 20%, #7fd0ff 0%, #1a5cff 25%, #071026 60%, #05070f 100%); }`,
  v19: `.bg-light--a { background: radial-gradient(circle, rgba(150,220,255,.8), transparent 70%); filter: blur(40px); }`,
  /* t*: крутое пятно у лево-центра + зерно + сетка без маски */
  t1: `.bg-light--b { width: 380px; height: 380px; left: -6%; top: 40%; background: radial-gradient(circle, rgba(56,176,235,.5), rgba(30,110,190,.22) 55%, transparent 72%); }`,
  t2: `.bg-light--b { width: 380px; height: 380px; left: -6%; top: 40%; background: radial-gradient(circle, rgba(56,176,235,.5), rgba(30,110,190,.22) 55%, transparent 72%); } .bg-noise { opacity: .14; mix-blend-mode: color-dodge; }`,
  t3: `.bg-light--b { width: 380px; height: 380px; left: -6%; top: 40%; background: radial-gradient(circle, rgba(56,176,235,.5), rgba(30,110,190,.22) 55%, transparent 72%); } .bg-noise { opacity: .14; mix-blend-mode: color-dodge; } .bg-grid { -webkit-mask-image: radial-gradient(135% 115% at 42% 12%, #000 0%, rgba(0,0,0,.55) 52%, transparent 90%) !important; mask-image: radial-gradient(135% 115% at 42% 12%, #000 0%, rgba(0,0,0,.55) 52%, transparent 90%) !important; }`,
};

for (const [name, css] of Object.entries(VARIANTS)) {
  if (argv.only && !argv.only.split(',').includes(name)) continue;
  await ev(`(() => { let s = document.getElementById('exp-style'); if (!s) { s = document.createElement('style'); s.id = 'exp-style'; document.head.appendChild(s); } s.textContent = ${JSON.stringify(css)}; })()`);
  await sleep(400);
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(ROOT, 'qa', 'shots', 'exp-' + theme + '-' + name + '.png'), Buffer.from(shot.data, 'base64'));
  const m = await ev(`(${MEASURE})('data:image/png;base64,${shot.data}')`);
  console.log(name.padEnd(4), JSON.stringify(m));
}

ws.close(); chrome.kill(); await sleep(250);
try { rmSync(PROFILE, { recursive: true, force: true }); } catch (e) { /* */ }

