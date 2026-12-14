/* Аудит контраста и обрезки текста (обе темы, все экраны).
   Запуск: node qa/contrast.mjs → qa/contrast.json */
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ROOT = 'C:\\Users\\User\\Desktop\\Проект\\site';
const URL_PAGE = 'file:///C:/Users/User/Desktop/%D0%9F%D1%80%D0%BE%D0%B5%D0%BA%D1%82/site/index.html';
const QA = join(ROOT, 'qa');
const PROFILE = join(tmpdir(), 'qa-contrast-' + Date.now());
mkdirSync(QA, { recursive: true });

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
  } catch (e) { /* ждём */ }
  if (!wsUrl) await sleep(200);
}
const ws = new WebSocket(wsUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let seq = 0;
const pending = new Map();
const consoleErrors = [];
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) {
    const p = pending.get(m.id); pending.delete(m.id);
    m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result);
    return;
  }
  if (m.method === 'Runtime.exceptionThrown') consoleErrors.push(m.params.exceptionDetails.text || 'exception');
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') consoleErrors.push('console.error');
};
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++seq; pending.set(id, { resolve, reject });
  ws.send(JSON.stringify({ id, method, params }));
});
const ev = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception?.description || '').split('\n')[0]);
  return r.result.value;
};
await send('Runtime.enable');
await send('Page.enable');
await sleep(1000);

const AUDIT = `(() => {
  const parse = (c) => {
    const m = String(c).match(/rgba?\\(([^)]+)\\)/);
    if (!m) return { r: 0, g: 0, b: 0, a: 0 };
    const p = m[1].split(',').map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const over = (s, d) => ({ r: s.r * s.a + d.r * (1 - s.a), g: s.g * s.a + d.g * (1 - s.a), b: s.b * s.a + d.b * (1 - s.a), a: 1 });
  const lum = (c) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  };
  const ratio = (a, b) => {
    const l1 = lum(a), l2 = lum(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };
  /* фон страницы под элементом: база .bg + ближайшее световое пятно.
     Раньше модель стартовала с белого и вообще не видела слой фона. */
  const pageBg = (el) => {
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const light = document.documentElement.dataset.theme === 'light';
    let base = light ? { r: 243, g: 246, b: 252, a: 1 } : { r: 7, g: 18, b: 40, a: 1 };
    document.querySelectorAll('.bg-light').forEach((sp) => {
      const b = sp.getBoundingClientRect();
      const R = b.width / 2;
      if (!R) return;
      const d = Math.hypot(cx - (b.left + R), cy - (b.top + R));
      if (d > R) return;
      const f = Math.max(0, 1 - Math.pow(d / R, 1.4));
      const cols = (getComputedStyle(sp).backgroundImage.match(/rgba?\\([^)]+\\)/g) || []).map(parse);
      if (!cols.length) return;
      const core = cols[0];
      base = over({ r: core.r, g: core.g, b: core.b, a: core.a * f }, base);
    });
    return base;
  };

  const bgOf = (el) => {
    const chain = [];
    let n = el;
    while (n) { chain.push(n); n = n.parentElement; }
    chain.reverse();
    let bg = pageBg(el);
    chain.forEach((node) => {
      const c = parse(getComputedStyle(node).backgroundColor);
      if (c.a > 0) bg = over(c, bg);
    });
    return bg;
  };
  /* слой рамки (background-clip: border-box) рисуется только в 1px кромки —
     его белые стопы нельзя брать как заливку под текстом */
  const splitLayers = (bi) => {
    const out = [];
    let depth = 0, cur = '';
    for (let i = 0; i < bi.length; i++) {
      const ch = bi[i];
      if (ch === '(') depth++;
      if (ch === ')') depth--;
      if (ch === ',' && depth === 0) { out.push(cur); cur = ''; continue; }
      cur += ch;
    }
    if (cur.trim()) out.push(cur);
    return out;
  };

  const stops = (el, base) => {
    const s = getComputedStyle(el);
    const bi = s.backgroundImage;
    if (!bi || bi === 'none' || bi.indexOf('gradient') < 0) return [base];
    const layers = splitLayers(bi);
    const clips = String(s.backgroundClip || s.webkitBackgroundClip || 'border-box')
      .split(',').map((x) => x.trim());
    const fillLayers = layers.filter((_, i) => (clips[i] || 'border-box') !== 'border-box');
    const use = fillLayers.length ? fillLayers : layers;
    const cols = use.join(',').match(/rgba?\\([^)]+\\)/g) || [];
    const parsed = cols.map(parse);
    if (!parsed.length) return [base];
    return [base].concat(parsed.map((c) => over(c, base)));
  };
  /* активный таб лежит на капсуле-индикаторе — это соседний элемент, не предок;
     для честного замера подмешиваем её худший (самый светлый) стоп */
  const pillUnder = (el) => {
    const item = el.closest('.nav-item.is-active, .bnav-item.is-active');
    if (!item) return null;
    const nav = item.closest('.nav, .bottom-nav');
    return nav ? nav.querySelector('.nav-pill, .bnav-pill') : null;
  };
  const withPill = (el, base) => {
    const pill = pillUnder(el);
    if (!pill) return base;
    const bi = getComputedStyle(pill).backgroundImage;
    const cols = (bi.match(/rgba?\\([^)]+\\)/g) || []).map(parse).map((c) => over(c, base));
    if (!cols.length) return base;
    return cols.reduce((best, c) => (lum(c) > lum(best) ? c : best), cols[0]);
  };
  const contrast = (el) => {
    let base = bgOf(el);
    let n = el;
    while (n && n !== document.body) {
      const s = stops(n, base);
      if (s.length > 1) { base = s.slice(1).reduce((best, c) => (lum(c) > lum(best) ? c : best), s[1]); break; }
      n = n.parentElement;
    }
    base = withPill(el, base);
    const fg = parse(getComputedStyle(el).color);
    const fgC = fg.a < 1 ? over(fg, base) : fg;
    return { r: ratio(fgC, base), base };
  };
  const pathOf = (el) => {
    const parts = [];
    let n = el;
    for (let i = 0; i < 3 && n && n !== document.body; i++) {
      parts.unshift(n.tagName.toLowerCase() + (n.className && typeof n.className === 'string' ? '.' + n.className.trim().split(/\\s+/).slice(0, 2).join('.') : ''));
      n = n.parentElement;
    }
    return parts.join('>');
  };

  const fails = [];
  const seen = new Set();
  const trunc = [];
  document.querySelectorAll('body *').forEach((el) => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;

    if (!el.closest('.feedback-live') && !el.closest('.sr-only') && el.children.length === 0 && el.scrollWidth - el.clientWidth > 2 &&
        cs.textOverflow !== 'ellipsis' && !/(auto|scroll)/.test(cs.overflowX)) {
      trunc.push(pathOf(el) + ' :: ' + el.textContent.trim().slice(0, 30));
    }

    if (el.children.length > 0) return;
    const text = (el.textContent || '').trim();
    if (!text) return;
    if (el.closest('.chart')) return;

    const fs = parseFloat(cs.fontSize);
    const bold = parseInt(cs.fontWeight, 10) >= 600;
    const large = fs >= 24 || (fs >= 18.66 && bold);
    const need = large ? 3 : 4.5;
    const c = contrast(el);
    const key = [cs.color, Math.round(c.base.r), Math.round(c.base.g), Math.round(c.base.b), fs, bold].join('|');
    if (c.r < need && !seen.has(key)) {
      seen.add(key);
      fails.push({ el: pathOf(el), text: text.slice(0, 34), fs, bold, ratio: +c.r.toFixed(2), need, color: cs.color, bg: 'rgb(' + [c.base.r, c.base.g, c.base.b].map(Math.round).join(',') + ')' });
    }
  });

  const nodes = Array.from(document.querySelectorAll('h1,h2,h3,p,button,.chip,.pill,.topic-name,.metric-v'))
    .filter((el) => el.offsetParent !== null && !el.closest('.hdr') && !el.closest('.bottom-nav') && !el.closest('.foot'))
    .map((el) => ({ el, r: el.getBoundingClientRect() }));
  const overlaps = [];
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i], b = nodes[j];
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
      const h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w > 6 && h > 6) overlaps.push(a.el.className + ' × ' + b.el.className);
    }
  }

  const SAMPLE = ['.hero-title', '.hero-sub', '.hero-metric-k', '.hero-metric-v', '.chip', '.topic-name', '.topic-blurb', '.topic-count', '.eyebrow', '.metric-k', '.metric-note', '.metric-v', '.brow-name', '.brow-num', '.pill--idle', '.foot-inner span', '.nav-item', '.segmented-item', '.kbd', '.continue-sub', '.continue-topic', '.task-text', '.acc-meta', '.chart-label', '.test-note', '.weak-name', '.weak-meta', '.score-all', '.bar-sub', '.ring-label', '.link', '.btn--primary .btn-text', '.btn--ghost .btn-text'];
  const samples = [];
  SAMPLE.forEach((sel) => {
    const el = document.querySelector(sel);
    if (!el) return;
    const c = contrast(el);
    samples.push({ sel, fs: parseFloat(getComputedStyle(el).fontSize), ratio: +c.r.toFixed(2) });
  });

  const debug = ['.topic-blurb', '.metric-k', '.foot-inner span', '.hero-sub'].map((sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const b = pageBg(el);
    const c = contrast(el);
    return { sel, pageBg: [b.r, b.g, b.b].map(Math.round), finalBg: [c.base.r, c.base.g, c.base.b].map(Math.round), ratio: +c.r.toFixed(2) };
  }).filter(Boolean);

  return { fails, trunc, samples, debug, overlaps: overlaps.slice(0, 6), theme: document.documentElement.dataset.theme };
})()`;

const results = {};
const clickText = async (sel, text) => ev(`(() => { const b = Array.from(document.querySelectorAll(${JSON.stringify(sel)})).find(x => x.textContent.trim() === ${JSON.stringify(text)}); if (b) b.click(); })()`);
const nav = async (name) => {
  await ev(`(() => { const b = Array.from(document.querySelectorAll('.nav-item')).find(x => x.textContent.trim().startsWith(${JSON.stringify(name)})); if (b) b.click(); })()`);
  await sleep(950); // переход экрана теперь идёт var(--d-view)=560ms + вход детей
};
const type = (val) => ev(`(() => { const el = document.querySelector('.field-input'); const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; s.call(el, ${JSON.stringify(val)}); el.dispatchEvent(new Event('input', {bubbles:true})); })()`);

await ev(`(() => { const b = Array.from(document.querySelectorAll('.segmented-item')).find(x => x.getAttribute('aria-label') === 'Светлая тема'); if (b) b.click(); })()`);
await sleep(350);
results['light/home'] = await ev(AUDIT);

await nav('Тренировка');
results['light/train'] = await ev(AUDIT);
await type('0');
await clickText('.btn', 'Проверить');
await sleep(450);
await ev(`(() => { const a = document.querySelector('.acc-head'); if (a) a.click(); })()`);
await sleep(350);
results['light/train-answered'] = await ev(AUDIT);

await nav('Тест');
for (let i = 0; i < 10; i++) {
  await type('0');
  await ev(`(() => { const b = Array.from(document.querySelectorAll('.btn')).find(x => /Дальше|Завершить/.test(x.textContent)); if (b) b.click(); })()`);
  await sleep(130);
}
await sleep(400);
results['light/result'] = await ev(AUDIT);
await ev(`(() => { const a = document.querySelector('.acc-head'); if (a) a.click(); })()`);
await sleep(300);
await nav('Статистика');
results['light/stats'] = await ev(AUDIT);

await ev(`(() => { const b = Array.from(document.querySelectorAll('.segmented-item')).find(x => x.getAttribute('aria-label') === 'Тёмная тема'); if (b) b.click(); })()`);
await sleep(400);
results['dark/stats'] = await ev(AUDIT);
await nav('Главная');
results['dark/home'] = await ev(AUDIT);
await nav('Тренировка');
results['dark/train'] = await ev(AUDIT);

const flat = { consoleErrors, byScreen: results, totalFails: 0, uniq: {} };
Object.entries(results).forEach(([screen, r]) => {
  r.fails.forEach((f) => {
    flat.totalFails += 1;
    flat.uniq[f.el + '|' + f.fs] = { screen, ...f };
  });
});
writeFileSync(join(QA, 'contrast.json'), JSON.stringify(flat, null, 2), 'utf8');
console.log('экранов:', Object.keys(results).length, 'провалов:', flat.totalFails, 'уникальных:', Object.keys(flat.uniq).length);
console.log(JSON.stringify(Object.values(flat.uniq), null, 1));
console.log('обрезано:', JSON.stringify(Object.fromEntries(Object.entries(results).map(([k, v]) => [k, v.trunc]))));
console.log('наложения:', JSON.stringify(Object.fromEntries(Object.entries(results).map(([k, v]) => [k, v.overlaps]))));
console.log('консоль:', JSON.stringify(consoleErrors));
ws.close(); chrome.kill(); await sleep(300);
try { rmSync(PROFILE, { recursive: true, force: true }); } catch (e) { /* занят */ }
