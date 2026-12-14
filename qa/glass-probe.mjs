/* Замер стекла по экранам и темам (BRIEF-3 §5).
   Считает: background-color/alpha, backdrop-filter, число blur-слоёв в кадре,
   двигается ли спекуляр. Делает скриншоты для shot-stat.mjs.

   Запуск:
     node qa/glass-probe.mjs                 — все экраны, обе темы, десктоп + мобайл
     node qa/glass-probe.mjs --theme=dark    — только тёмная
     node qa/glass-probe.mjs --screen=home   — только главная
     node qa/glass-probe.mjs --low=1         — эмуляция data-fx="low"
     node qa/glass-probe.mjs --width=1440 --height=900
   Результат: qa/glass.json + скриншоты qa/shots/<screen>-<theme>[-m][-low].png */
import { spawn } from 'node:child_process';
import { rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const argv = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const s = a.replace(/^--/, '');
    const i = s.indexOf('=');
    return i < 0 ? [s, '1'] : [s.slice(0, i), s.slice(i + 1)];
  })
);

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PAGE = 'file:///C:/Users/User/Desktop/%D0%9F%D1%80%D0%BE%D0%B5%D0%BA%D1%82/site/index.html';
const ROOT = 'C:\\Users\\User\\Desktop\\Проект\\site';
const SHOTS = join(ROOT, 'qa', 'shots');
const PORT = 9491;
const PROFILES = [];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- подключение к Chrome по CDP ---------- */
async function open(width, height) {
  const PROFILE = join(tmpdir(), 'qa-glass-' + Date.now() + '-' + Math.random().toString(16).slice(2));
  PROFILES.push(PROFILE);
  const chrome = spawn(CHROME, [
    '--headless=new', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE,
    '--no-first-run', '--no-default-browser-check', '--hide-scrollbars',
    '--allow-file-access-from-files', '--force-device-scale-factor=1',
    '--window-size=' + width + ',' + height, PAGE,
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
  if (!wsUrl) throw new Error('Chrome не поднялся');

  const ws = new WebSocket(wsUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let seq = 0;
  const pend = new Map();
  const consoleErrors = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pend.has(m.id)) {
      const p = pend.get(m.id); pend.delete(m.id);
      m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result);
      return;
    }
    if (m.method === 'Runtime.exceptionThrown') consoleErrors.push(m.params.exceptionDetails.text || 'exception');
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') consoleErrors.push('console.error');
  };
  const send = (method, params = {}) => new Promise((res, rej) => {
    const id = ++seq; pend.set(id, { resolve: res, reject: rej });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const ev = async (x) => {
    const r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true, userGesture: true });
    if (r.exceptionDetails) return 'ERR ' + (r.exceptionDetails.exception?.description || '').split('\n')[0];
    return r.result.value;
  };
  await send('Runtime.enable');
  await send('Page.enable');
  await sleep(1300);
  return { ws, send, ev, consoleErrors, chrome };
}

/* ---------- снимок метрик ---------- */
const PROBE = `(() => {
  const alpha = (c) => {
    const m = String(c).match(/rgba?\\(([^)]+)\\)/);
    if (!m) return 1;
    const p = m[1].split(',').map((s) => parseFloat(s));
    return p.length > 3 ? +p[3].toFixed(3) : 1;
  };
  const blurOf = (s) => (s.backdropFilter && s.backdropFilter !== 'none')
    ? s.backdropFilter : ((s.webkitBackdropFilter && s.webkitBackdropFilter !== 'none') ? s.webkitBackdropFilter : 'none');

  const rows = [];
  const seen = new Set();
  document.querySelectorAll('.card, .topic-card, .metric, .field, .chip').forEach((el) => {
    const key = el.className + '|' + el.tagName;
    if (seen.has(key) || rows.length > 12) return;
    seen.add(key);
    const s = getComputedStyle(el);
    rows.push({
      cls: String(el.className).slice(0, 46),
      bg: s.backgroundColor,
      alpha: alpha(s.backgroundColor),
      blur: blurOf(s),
      border: s.borderTopColor,
      shadow: String(s.boxShadow).slice(0, 64),
    });
  });

  const blurLayers = Array.from(document.querySelectorAll('body *')).filter((el) => {
    const s = getComputedStyle(el);
    if (blurOf(s) === 'none') return false;
    const r = el.getBoundingClientRect();
    return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.01 &&
      r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  }).map((el) => (el.className && typeof el.className === 'string' ? el.className : el.tagName));

  const bgLayer = document.querySelector('.bg');
  return {
    viewport: innerWidth + 'x' + innerHeight,
    theme: document.documentElement.dataset.theme,
    fx: document.documentElement.dataset.fx || 'high',
    rows,
    blurCount: blurLayers.length,
    blurLayers,
    bgLayer: bgLayer ? {
      position: getComputedStyle(bgLayer).position,
      zIndex: getComputedStyle(bgLayer).zIndex,
      pointerEvents: getComputedStyle(bgLayer).pointerEvents,
      ariaHidden: bgLayer.getAttribute('aria-hidden'),
      spots: document.querySelectorAll('.bg-light').length,
      spotBlur: document.querySelector('.bg-light') ? getComputedStyle(document.querySelector('.bg-light')).filter : null,
      spotAnim: document.querySelector('.bg-light') ? getComputedStyle(document.querySelector('.bg-light')).animationDuration : null,
      grid: !!document.querySelector('.bg-grid'),
      noise: !!document.querySelector('.bg-noise'),
    } : null,
    sheen: (() => {
      const el = document.querySelector('.card--sheen');
      if (!el) return null;
      const s0 = (el.style.getPropertyValue('--sx') || getComputedStyle(el).getPropertyValue('--sx')).trim();
      return { has: true, sx: s0 };
    })(),
  };
})()`;

async function shot(send, name) {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(SHOTS, name + '.png'), Buffer.from(r.data, 'base64'));
}

/* ---------- навигация ---------- */
const nav = (ev, name) => ev(`(() => { const b = Array.from(document.querySelectorAll('.nav-item, .bnav-item')).find(x => x.textContent.trim().startsWith(${JSON.stringify(name)})); if (b) { b.click(); return true; } return false; })()`);
const clickBtn = (ev, re) => ev(`(() => { const b = Array.from(document.querySelectorAll('.btn')).find(x => ${re}.test(x.textContent)); if (b) b.click(); })()`);
const typeVal = (ev, v) => ev(`(() => { const el = document.querySelector('.field-input'); if (!el) return 'нет'; const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; s.call(el, ${JSON.stringify(v)}); el.dispatchEvent(new Event('input', {bubbles:true})); })()`);

async function runTest(ev) {
  await nav(ev, 'Тест');
  await sleep(450);
  for (let i = 0; i < 10; i++) {
    await typeVal(ev, '0');
    await clickBtn(ev, /Дальше|Завершить/);
    await sleep(120);
  }
  await sleep(500);
}

/* ---------- прогон ---------- */
mkdirSync(SHOTS, { recursive: true });
const onlyTheme = argv.theme || null;
const onlyScreen = argv.screen || null;
const low = argv.low === '1';
const width = +argv.width || 1440;
const height = +argv.height || 900;
const out = { generatedAt: new Date().toISOString(), low, viewport: width + 'x' + height, screens: {}, console: [] };

const browser = await open(width, height);
const { send, ev, consoleErrors } = browser;

if (low) await ev(`document.documentElement.setAttribute('data-fx','low')`);

for (const theme of ['dark', 'light']) {
  if (onlyTheme && onlyTheme !== theme) continue;
  await ev(`(() => { const b = Array.from(document.querySelectorAll('.segmented-item')).find(x => x.getAttribute('aria-label') === '${theme === 'dark' ? 'Тёмная тема' : 'Светлая тема'}'); if (b) b.click(); })()`);
  await sleep(420);

  /* главная — сразу после переключения темы */
  if (!onlyScreen || onlyScreen === 'home') {
    await nav(ev, 'Главная');
    await sleep(500);
    const name = 'home-' + theme + (low ? '-low' : '');
    await shot(send, name);
    const probe = await ev(PROBE);
    /* спекуляр: сдвигаем курсор и смотрим, меняется ли позиция блика */
    if (!low) {
      const moved = await ev(`(async () => {
        const el = document.querySelector('.continue-card');
        if (!el) return null;
        const r = el.getBoundingClientRect();
        el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: r.left + r.width * 0.2, clientY: r.top + r.height * 0.25, pointerType: 'mouse' }));
        await new Promise((z) => setTimeout(z, 260));
        const a = parseFloat(el.style.getPropertyValue('--sx')) || 0;
        el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: r.left + r.width * 0.8, clientY: r.top + r.height * 0.7, pointerType: 'mouse' }));
        await new Promise((z) => setTimeout(z, 420));
        const b = parseFloat(el.style.getPropertyValue('--sx')) || 0;
        const lit = el.classList.contains('is-lit');
        el.dispatchEvent(new PointerEvent('pointerleave', { bubbles: true }));
        await new Promise((z) => setTimeout(z, 300));
        const op = getComputedStyle(el).getPropertyValue('--so').trim();
        return { a: +a.toFixed(1), b: +b.toFixed(1), moved: Math.abs(b - a) > 1, lit, afterLeave: op };
      })()`);
      probe.specular = moved;
    }
    out.screens['desktop/' + name] = probe;
  }

  if (!onlyScreen || onlyScreen === 'train') {
    await nav(ev, 'Тренировка');
    await sleep(600);
    await typeVal(ev, '0');
    await clickBtn(ev, /Проверить/);
    await sleep(450);
    await ev(`(() => { const a = document.querySelector('.acc-head'); if (a) a.click(); })()`);
    await sleep(300);
    const name = 'train-' + theme + (low ? '-low' : '');
    await shot(send, name);
    out.screens['desktop/' + name] = await ev(PROBE);
  }

  if (!onlyScreen || onlyScreen === 'result') {
    await runTest(ev);
    const name = 'result-' + theme + (low ? '-low' : '');
    await shot(send, name);
    out.screens['desktop/' + name] = await ev(PROBE);
  }

  if (!onlyScreen || onlyScreen === 'stats') {
    await nav(ev, 'Статистика');
    await sleep(550);
    const name = 'stats-' + theme + (low ? '-low' : '');
    await shot(send, name);
    out.screens['desktop/' + name] = await ev(PROBE);
  }
}

/* ---------- мобильный проход 390×844 ---------- */
if (!onlyScreen) {
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await sleep(600);
  for (const theme of ['dark', 'light']) {
    if (onlyTheme && onlyTheme !== theme) continue;
    await ev(`(() => { const b = Array.from(document.querySelectorAll('.segmented-item, .theme-cycle .icon-btn')); if (b[0]) b[0].click(); })()`);
    await sleep(200);
    await ev(`(() => { const k='oge101_v2'; let d={}; try{d=JSON.parse(localStorage.getItem(k))||{}}catch(e){}; d.theme='${theme}'; localStorage.setItem(k, JSON.stringify(d)); })()`);
    await send('Page.reload');
    await sleep(1500);
    if (low) await ev(`document.documentElement.setAttribute('data-fx','low')`);
    for (const [label, name] of [['Главная', 'm-home'], ['Тренировка', 'm-train'], ['Статистика', 'm-stats']]) {
      await nav(ev, label);
      await sleep(550);
      const file = name + '-' + theme + (low ? '-low' : '');
      await shot(send, file);
      out.screens['mobile/' + file] = await ev(PROBE);
    }
  }
}

out.console = consoleErrors;
writeFileSync(join(ROOT, 'qa', 'glass.json'), JSON.stringify(out, null, 2), 'utf8');

/* ---------- отчёт в консоль ---------- */
for (const [k, v] of Object.entries(out.screens)) {
  const cards = v.rows.filter((r) => /card|metric/.test(r.cls));
  const maxA = cards.length ? Math.max(...cards.map((r) => r.alpha)) : 0;
  const blurred = v.rows.filter((r) => r.blur !== 'none').length;
  console.log(
    k.padEnd(26),
    'fx=' + v.fx,
    'blur-слоёв=' + v.blurCount,
    'alpha карточек max=' + maxA,
    'blur у поверхностей=' + blurred
  );
  console.log('   слои:', JSON.stringify(v.blurLayers));
}
console.log('bg:', JSON.stringify(out.screens['desktop/home-dark'] && out.screens['desktop/home-dark'].bgLayer));
console.log('спекуляр:', JSON.stringify(out.screens['desktop/home-dark'] && out.screens['desktop/home-dark'].specular));
console.log('консоль:', JSON.stringify(consoleErrors));

browser.ws.close();
try { browser.chrome.kill(); } catch (e) { /* */ }
await sleep(300);
for (const p of PROFILES) { try { rmSync(p, { recursive: true, force: true }); } catch (e) { /* занят */ } }
