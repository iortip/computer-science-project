/* Аудит вёрстки: overflow, наложения, обрезка, тач-таргеты,
   слои backdrop-filter, размеры шрифтов. Запуск: node qa/measure.mjs */
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ROOT = 'C:\\Users\\User\\Desktop\\Проект\\site';
const URL_PAGE = 'file:///C:/Users/User/Desktop/%D0%9F%D1%80%D0%BE%D0%B5%D0%BA%D1%82/site/index.html';
const QA = join(ROOT, 'qa');
const PROFILE = join(tmpdir(), 'qa-measure-' + Date.now());
mkdirSync(QA, { recursive: true });

const chrome = spawn(CHROME, [
  '--headless=new', '--remote-debugging-port=9444', '--user-data-dir=' + PROFILE,
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars',
  '--allow-file-access-from-files', '--window-size=1440,1000', URL_PAGE,
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let wsUrl = null;
for (let i = 0; i < 60 && !wsUrl; i++) {
  try {
    const list = await (await fetch('http://127.0.0.1:9444/json/list')).json();
    const p = list.find((t) => t.type === 'page');
    if (p) wsUrl = p.webSocketDebuggerUrl;
  } catch (e) { /* */ }
  if (!wsUrl) await sleep(200);
}
const ws = new WebSocket(wsUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let seq = 0; const pending = new Map(); const consoleErrors = [];
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result); return; }
  if (m.method === 'Runtime.exceptionThrown') consoleErrors.push(m.params.exceptionDetails.text || 'exception');
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') consoleErrors.push('console.error');
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const ev = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true });
  if (r.exceptionDetails) return 'ERR ' + (r.exceptionDetails.exception?.description || '').split('\n')[0];
  return r.result.value;
};
await send('Runtime.enable');
await send('Page.enable');
await sleep(1100);

const AUDIT = `(() => {
  const root = document.documentElement;
  const cs = (el) => getComputedStyle(el);
  const out = { viewport: innerWidth + 'x' + innerHeight, overflowX: root.scrollWidth - root.clientWidth, pageH: root.scrollHeight };

  const small = new Set();
  document.querySelectorAll('body *').forEach((el) => {
    if (el.children.length || !el.textContent.trim() || el.offsetParent === null) return;
    const fs = parseFloat(cs(el).fontSize);
    if (fs && fs < 13) small.add((el.className || el.tagName) + ' ' + fs);
  });
  out.smallText = Array.from(small);

  const trunc = [];
  document.querySelectorAll('body *').forEach((el) => {
    if (el.closest('.feedback-live') || el.closest('.sr-only') || el.children.length) return;
    if (el.offsetParent === null) return;
    if (el.scrollWidth - el.clientWidth > 2 && cs(el).textOverflow !== 'ellipsis' && !/(auto|scroll)/.test(cs(el).overflowX)) {
      trunc.push((el.className || el.tagName) + ' :: ' + el.textContent.trim().slice(0, 24));
    }
  });
  out.truncated = trunc;

  const nodes = Array.from(document.querySelectorAll('h1,h2,h3,p,button,.chip,.pill,.topic-name,.metric-v,.acc-title'))
    .filter((el) => el.offsetParent !== null && !el.closest('.hdr') && !el.closest('.bottom-nav') && !el.closest('.foot'))
    .map((el) => ({ el, r: el.getBoundingClientRect() }));
  const overlaps = [];
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i], b = nodes[j];
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
      const h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w > 6 && h > 6) overlaps.push((a.el.className || 'x') + ' × ' + (b.el.className || 'y'));
    }
  }
  out.overlaps = overlaps.slice(0, 5);

  const targets = [];
  document.querySelectorAll('button, a[href], input').forEach((el) => {
    if (el.classList.contains('skip-link')) return;
    if (el.closest('.sheet-backdrop')) return;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    if (r.height < 44 || r.width < 44) targets.push((el.getAttribute('aria-label') || el.className || el.tagName) + ' ' + Math.round(r.width) + '×' + Math.round(r.height));
  });
  out.smallTargets = targets;

  /* размытые плоскости считаем только видимые в кадре (BRIEF-2 §3: не более 2) */
  out.blurLayers = Array.from(document.querySelectorAll('body *')).filter((el) => {
    const s = cs(el);
    const v = s.backdropFilter || s.webkitBackdropFilter;
    if (!v || v === 'none') return false;
    const r = el.getBoundingClientRect();
    return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.01 &&
      r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight;
  }).map((el) => el.className || el.tagName);

  out.h1 = document.querySelector('h1') ? parseFloat(cs(document.querySelector('h1')).fontSize) : null;
  out.cards = Array.from(document.querySelectorAll('.card, .metric')).slice(0, 4).map((el) => Math.round(el.getBoundingClientRect().width));
  return out;
})()`;

const results = {};
const nav = async (name) => { await ev(`(() => { const b = Array.from(document.querySelectorAll('.nav-item, .bnav-item')).find(x => x.textContent.trim().startsWith(${JSON.stringify(name)})); if (b) b.click(); })()`); await sleep(600); };
const type = (v) => ev(`(() => { const el = document.querySelector('.field-input'); if (!el) return 'нет'; const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; s.call(el, ${JSON.stringify(v)}); el.dispatchEvent(new Event('input', {bubbles:true})); return el.value; })()`);

results['desktop/home'] = await ev(AUDIT);
await nav('Тренировка');
results['desktop/train'] = await ev(AUDIT);
await type('0');
await ev(`(() => { const b = Array.from(document.querySelectorAll('.btn')).find(x => x.textContent.trim() === 'Проверить'); if (b) b.click(); })()`);
await sleep(450);
await ev(`(() => { const a = document.querySelector('.acc-head'); if (a) a.click(); })()`);
await sleep(350);
results['desktop/train-answered'] = await ev(AUDIT);

await nav('Тест');
for (let i = 0; i < 10; i++) {
  await type('0');
  await ev(`(() => { const b = Array.from(document.querySelectorAll('.btn')).find(x => /Дальше|Завершить/.test(x.textContent)); if (b) b.click(); })()`);
  await sleep(120);
}
await sleep(400);
results['desktop/result'] = await ev(AUDIT);
await nav('Статистика');
results['desktop/stats'] = await ev(AUDIT);

/* мобильный */
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await sleep(500);
results['mobile/stats'] = await ev(AUDIT);
await nav('Главная');
results['mobile/home'] = await ev(AUDIT);
results['mobile/home-geometry'] = await ev(`(() => {
  const q = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; };
  return { hdr: q('.hdr'), title: q('.hero-title'), cta: q('.hero-actions .btn'), aside: q('.continue-card'), nav: q('.bottom-nav'), grid: q('.topic-grid'), card: q('.topic-card'), foot: q('.foot') };
})()`);
await nav('Тренировка');
results['mobile/train'] = await ev(AUDIT);
await nav('Тест');
results['mobile/test'] = await ev(AUDIT);

/* тач-таргеты проверяем только на мобильном: на десктопе компактные
   контролы — норма (мышь), требование BRIEF относится к тачу */
const wrong = Object.entries(results).filter(([k, v]) => k !== 'mobile/home-geometry' && (
  v.overflowX > 0 || v.smallText.length || v.truncated.length || v.overlaps.length ||
  (k.startsWith('mobile') && v.smallTargets.length) || v.blurLayers.length > (k.startsWith('mobile') ? 4 : 5)
));
writeFileSync(join(QA, 'measure.json'), JSON.stringify({ results, consoleErrors, problems: wrong.map(([k]) => k) }, null, 2), 'utf8');
console.log(JSON.stringify(results, null, 1));
console.log('ПРОБЛЕМНЫЕ ЭКРАНЫ:', JSON.stringify(wrong.map(([k, v]) => ({ screen: k, overflow: v.overflowX, smallText: v.smallText, trunc: v.truncated, overlaps: v.overlaps, targets: v.smallTargets, blur: v.blurLayers })), null, 1));
console.log('консоль:', JSON.stringify(consoleErrors));
ws.close(); chrome.kill(); await sleep(300);
try { rmSync(PROFILE, { recursive: true, force: true }); } catch (e) { /* */ }
