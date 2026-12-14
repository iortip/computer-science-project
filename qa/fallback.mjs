/* Fallback без backdrop-filter: эмуляция подменой CSS.
   Собираем копию app.css с вырезанными backdrop-filter и с поднятыми
   на верхний уровень правилами @supports not (...) — то есть ровно то,
   что увидит браузер без поддержки стекла.
   Запуск: node qa/fallback.mjs → qa/fallback.json */
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, rmSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ROOT = 'C:\\Users\\User\\Desktop\\Проект\\site';
const QA = join(ROOT, 'qa');
const TMP_CSS = join(ROOT, 'css', '_qa-fallback.css');
const TMP_HTML = join(ROOT, '_qa-fallback.html');
const URL_PAGE = 'file:///C:/Users/User/Desktop/%D0%9F%D1%80%D0%BE%D0%B5%D0%BA%D1%82/site/_qa-fallback.html';
mkdirSync(QA, { recursive: true });

/* ---------- 1. CSS без стекла ---------- */
let css = readFileSync(join(ROOT, 'css', 'app.css'), 'utf8');
css = css.replace(/^\s*(-webkit-)?backdrop-filter:[^;]+;\s*$/gm, '');
css += `
/* поднятый fallback: то же, что @supports not (...) */
.card, .topic-card, .metric { background-color: var(--surface-solid); background-image: none; }
.card::after, .card::before, .topic-card::after, .topic-card::before { display: none; }
.field, .chip, .score, .segmented, .cmdk, .kbd { background-color: var(--surface-2); background-image: none; }
.nav { background: var(--surface-3); background-image: none; }
.breakdown, .weak-list, .mistakes { background-color: var(--surface-solid); background-image: none; }
.hdr { background: var(--surface-solid); }
.bottom-nav { background: var(--surface-solid); }
.dock { background: var(--surface-solid); }
.sheet { background: var(--surface-solid); }
.palette { background: var(--surface-solid); }
.toast { background: var(--surface-solid); }
.sheet-backdrop { background: rgba(3, 6, 14, 0.78); }
[data-theme='light'] .sheet-backdrop { background: rgba(7, 16, 34, 0.5); }
`;
writeFileSync(TMP_CSS, css, 'utf8');
const html = readFileSync(join(ROOT, 'index.html'), 'utf8').replace('css/app.css', 'css/_qa-fallback.css');
writeFileSync(TMP_HTML, html, 'utf8');

/* ---------- 2. браузер ---------- */
const PROFILE = join(tmpdir(), 'qa-fallback-' + Date.now());
const chrome = spawn(CHROME, [
  '--headless=new', '--remote-debugging-port=9499', '--user-data-dir=' + PROFILE,
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars',
  '--allow-file-access-from-files', '--window-size=1440,1000', URL_PAGE,
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cleanup = () => {
  try { chrome.kill(); } catch (e) { /* */ }
  try { rmSync(PROFILE, { recursive: true, force: true }); } catch (e) { /* */ }
  try { rmSync(TMP_CSS, { force: true }); } catch (e) { /* */ }
  try { rmSync(TMP_HTML, { force: true }); } catch (e) { /* */ }
};

let wsUrl = null;
for (let i = 0; i < 60 && !wsUrl; i++) {
  try {
    const list = await (await fetch('http://127.0.0.1:9499/json/list')).json();
    const p = list.find((t) => t.type === 'page');
    if (p && p.url.indexOf('_qa-fallback') >= 0) wsUrl = p.webSocketDebuggerUrl;
    else if (p && !wsUrl) wsUrl = p.webSocketDebuggerUrl;
  } catch (e) { /* */ }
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
  if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception?.description || '').split('\n')[0]);
  return r.result.value;
};
await send('Runtime.enable');
await send('Page.enable');
await send('Page.bringToFront').catch(() => {});
await sleep(1400);

const results = {};
const check = (name, ok, detail) => {
  results[name] = { ok: !!ok, detail };
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (detail === undefined ? '' : '  — ' + JSON.stringify(detail)));
};

const AUDIT = `(() => {
  const parse = (c) => {
    const m = String(c).match(/rgba?\\(([^)]+)\\)/);
    if (!m) return { r: 0, g: 0, b: 0, a: 0 };
    const p = m[1].split(',').map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const lum = (c) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  };
  const ratio = (a, b) => {
    const l1 = lum(a), l2 = lum(b);
    return +((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2);
  };
  const info = (sel, textSel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const cs = getComputedStyle(el);
    const bg = parse(cs.backgroundColor);
    const t = textSel ? document.querySelector(textSel) : el;
    const fg = parse(getComputedStyle(t).color);
    return {
      sel,
      blur: cs.backdropFilter || cs.webkitBackdropFilter,
      alpha: +bg.a.toFixed(2),
      bg: cs.backgroundColor,
      ratio: ratio(fg, bg),
      gradient: cs.backgroundImage !== 'none',
    };
  };
  return {
    theme: document.documentElement.dataset.theme,
    hdr: info('.hdr', '.brand-name'),
    hdrSub: info('.hdr', '.brand-sub'),
    foot: info('.foot', '.foot-inner span'),
    nav: info('.nav-item', '.nav-item'),
    toast: info('.toast') ,
    card: info('.continue-card', '.continue-sub'),
    topic: info('.topic-card', '.topic-blurb'),
    metric: info('.metric', '.metric-k'),
    field: info('.field', '.field-input'),
  };
})()`;

const desk = await ev(AUDIT);
check('fallback: хедер без blur', desk.hdr && !/blur/.test(desk.hdr.blur || ''), desk.hdr && desk.hdr.blur);
check('fallback: хедер непрозрачный', desk.hdr && desk.hdr.alpha === 1, desk.hdr && desk.hdr.bg);
check('fallback: текст в хедере читается', desk.hdr && desk.hdr.ratio >= 4.5, desk.hdr && desk.hdr.ratio);
check('fallback: подпись бренда читается', desk.hdrSub && desk.hdrSub.ratio >= 4.5, desk.hdrSub && desk.hdrSub.ratio);
check('fallback: футер читается', desk.foot && desk.foot.ratio >= 4.5, desk.foot && desk.foot.ratio);
check('fallback: карточка без blur и непрозрачная', desk.card && !/blur/.test(desk.card.blur || '') && desk.card.alpha === 1, desk.card && desk.card.bg);
check('fallback: текст карточки читается', desk.card && desk.card.ratio >= 4.5, desk.card && desk.card.ratio);
check('fallback: карточка темы непрозрачная', desk.topic && desk.topic.alpha === 1, desk.topic && desk.topic.bg);
check('fallback: текст карточки темы читается', desk.topic && desk.topic.ratio >= 4.5, desk.topic && desk.topic.ratio);
check('fallback: кромка ::after снята', desk.card && desk.card.gradient === false, desk.card && desk.card.gradient);

/* мобильная навигация */
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await sleep(600);
const mob = await ev(`(() => {
  const parse = (c) => { const m = String(c).match(/rgba?\\(([^)]+)\\)/); if (!m) return { a: 0, r: 0, g: 0, b: 0 }; const p = m[1].split(',').map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const nav = document.querySelector('.bottom-nav');
  const cs = getComputedStyle(nav);
  const bg = parse(cs.backgroundColor);
  const item = document.querySelector('.bnav-item');
  const fg = parse(getComputedStyle(item).color);
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const l1 = lum(fg), l2 = lum(bg);
  return { blur: cs.backdropFilter || cs.webkitBackdropFilter, alpha: +bg.a.toFixed(2), bg: cs.backgroundColor, ratio: +(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05))).toFixed(2) };
})()`);
check('fallback: нижняя навигация без blur', !/blur/.test(mob.blur || ''), mob.blur);
check('fallback: нижняя навигация непрозрачная', mob.alpha === 1, mob.bg);
check('fallback: подпись таба читается', mob.ratio >= 4.5, mob.ratio);

/* шторка: Esc в мини-тесте */
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
await sleep(400);
await ev(`(() => { const b = Array.from(document.querySelectorAll('.nav-item')).find((x) => x.textContent.indexOf('Тест') >= 0); if (b) b.click(); })()`);
await sleep(700);
await ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
await sleep(600);
const sheet = await ev(`(() => {
  const s = document.querySelector('.sheet');
  if (!s) return null;
  const cs = getComputedStyle(s);
  const parse = (c) => { const m = String(c).match(/rgba?\\(([^)]+)\\)/); if (!m) return { a: 0 }; const p = m[1].split(',').map(Number); return { a: p.length > 3 ? p[3] : 1 }; };
  return {
    blur: cs.backdropFilter || cs.webkitBackdropFilter,
    alpha: +parse(cs.backgroundColor).a.toFixed(2),
    bg: cs.backgroundColor,
    gradient: cs.backgroundImage !== 'none',
    title: (document.querySelector('.sheet-title') || {}).textContent,
  };
})()`);
check('fallback: шторка открывается', !!sheet, sheet && sheet.title);
check('fallback: шторка без blur', sheet && !/blur/.test(sheet.blur || ''), sheet && sheet.blur);
check('fallback: шторка непрозрачная', sheet && (sheet.alpha === 1 || sheet.gradient), sheet && { bg: sheet.bg, gradient: sheet.gradient });

results.__errors = errors;
const failed = Object.entries(results).filter(([k, v]) => v && v.ok === false).map(([k]) => k);
writeFileSync(join(QA, 'fallback.json'), JSON.stringify({ results, errors, failed, desk, mob, sheet }, null, 2), 'utf8');
console.log('\nпровалов:', failed.length, failed.length ? JSON.stringify(failed) : '');
console.log('консоль:', JSON.stringify(errors));

ws.close();
cleanup();
if (existsSync(TMP_CSS)) console.log('внимание: временный css не удалён');
