/* Независимая проверка: темы, контраст текста, отсутствие ошибок.
   Модель фона: композиция всех предков + стопы градиентов + капсула навигации.
   Запуск: node qa/verify.mjs */
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const URL_PAGE = 'file:///C:/Users/User/Desktop/%D0%9F%D1%80%D0%BE%D0%B5%D0%BA%D1%82/site/index.html';
const PROFILE = join(tmpdir(), 'qa-verify-' + Date.now());

const chrome = spawn(CHROME, [
  '--headless=new', '--remote-debugging-port=9455', '--user-data-dir=' + PROFILE,
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars',
  '--allow-file-access-from-files', '--window-size=1440,1000', URL_PAGE,
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let wsUrl = null;
for (let i = 0; i < 60 && !wsUrl; i++) {
  try {
    const list = await (await fetch('http://127.0.0.1:9455/json/list')).json();
    const p = list.find((t) => t.type === 'page');
    if (p) wsUrl = p.webSocketDebuggerUrl;
  } catch (e) { /* not ready */ }
  if (!wsUrl) await sleep(200);
}
const ws = new WebSocket(wsUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let seq = 0; const pending = new Map(); const errors = [];
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result); return; }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text || 'exception');
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('console.error');
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const ev = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true });
  if (r.exceptionDetails) return 'ERR ' + (r.exceptionDetails.exception?.description || '').split('\n')[0];
  return r.result.value;
};
await send('Runtime.enable');
await send('Page.enable');
await send('Page.bringToFront').catch(() => {});
await sleep(1200);

const REPORT = `(() => {
  const parse = (c) => {
    const m = String(c).match(/rgba?\\(([^)]+)\\)/);
    if (!m) return { r: 0, g: 0, b: 0, a: 0 };
    const p = m[1].split(',').map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const over = (s, d) => ({
    r: s.r * s.a + d.r * (1 - s.a),
    g: s.g * s.a + d.g * (1 - s.a),
    b: s.b * s.a + d.b * (1 - s.a),
    a: 1,
  });
  const lum = (c) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  };
  const ratio = (a, b) => {
    const l1 = lum(a), l2 = lum(b);
    return +((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2);
  };

  /* композиция всех предков от корня к элементу */
  const bgOf = (el) => {
    const chain = [];
    let n = el;
    while (n) { chain.push(n); n = n.parentElement; }
    chain.reverse();
    let bg = { r: 255, g: 255, b: 255, a: 1 };
    chain.forEach((node) => {
      const c = parse(getComputedStyle(node).backgroundColor);
      if (c.a > 0) bg = over(c, bg);
    });
    return bg;
  };

  /* градиенты: берём самый светлый стоп — худший случай для белого текста,
     для тёмного текста худший — самый тёмный; считаем оба и берём минимум */
  const stopsOf = (el, base) => {
    const bi = getComputedStyle(el).backgroundImage;
    if (!bi || bi.indexOf('gradient') < 0) return [];
    return (bi.match(/rgba?\\([^)]+\\)/g) || []).map(parse).map((c) => over(c, base));
  };

  const resolveBg = (el) => {
    let base = bgOf(el);
    let n = el;
    let own = null;
    while (n && n !== document.body) {
      const s = stopsOf(n, base);
      if (s.length) {
        if (n === el) own = s;
        else { base = s.reduce((best, c) => (lum(c) > lum(best) ? c : best), s[0]); }
        break;
      }
      n = n.parentElement;
    }
    /* капсула активного таба — соседний элемент */
    const item = el.closest && el.closest('.nav-item.is-active, .bnav-item.is-active');
    if (item) {
      const nav = item.closest('.nav, .bottom-nav');
      const pill = nav && nav.querySelector('.nav-pill, .bnav-pill');
      if (pill) {
        const s = stopsOf(pill, base);
        if (s.length) base = s.reduce((best, c) => (lum(c) > lum(best) ? c : best), s[0]);
      }
    }
    return { base, own };
  };

  const res = { theme: document.documentElement.dataset.theme, bodyBg: getComputedStyle(document.body).backgroundColor, rows: [], fails: [] };
  const sample = ['h1', '.chip', '.hero-sub', '.card p', '.btn--primary', '.pill', '.topic-blurb', '.foot', '.nav-item', '.field input'];
  sample.forEach((sel) => {
    const el = document.querySelector(sel);
    if (!el) return;
    const cs = getComputedStyle(el);
    const fg = parse(cs.color);
    const box = resolveBg(el);
    const bg = fg.a < 1 ? over(fg, box.base) : fg;
    const candidates = box.own ? box.own : [box.base];
    /* худший из стопов своего градиента */
    const worst = candidates.reduce((acc, c) => Math.min(acc, ratio(bg.a === 1 ? bg : fg, c)), 99);
    const size = parseFloat(cs.fontSize);
    const bold = parseInt(cs.fontWeight, 10) >= 600;
    const need = size >= 24 || (size >= 18.66 && bold) ? 3 : 4.5;
    res.rows.push({ sel, size: +size.toFixed(1), ratio: worst, need, ok: worst >= need });
    if (worst < need) res.fails.push(sel + ' ' + worst);
  });
  return res;
})()`;

async function themeRound(name, theme) {
  await ev(`(() => { const k='oge101_v2'; let d={}; try{d=JSON.parse(localStorage.getItem(k))||{}}catch(e){}; d.theme='${theme}'; localStorage.setItem(k, JSON.stringify(d)); })()`);
  await send('Page.reload', { ignoreCache: false });
  await sleep(1400);
  await send('Page.bringToFront').catch(() => {});
  return { name, ...(await ev(REPORT)) };
}

const light = await themeRound('light', 'light');
const dark = await themeRound('dark', 'dark');
const out = { light, dark, errors };
console.log(JSON.stringify(out, null, 1));
console.log('провалы:', JSON.stringify({ light: light.fails, dark: dark.fails }), 'консоль:', JSON.stringify(errors));
chrome.kill();
await sleep(300);
try { rmSync(PROFILE, { recursive: true, force: true }); } catch (e) { /* ignore */ }
