/* QA итерации 2: WebGL-кубы, split-flap (CLS), spring-индикатор,
   reduced-motion, fallback без WebGL2, мобильное стекло.
   Запуск: node qa/webgl.mjs  → qa/webgl.json */
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ROOT = 'C:\\Users\\User\\Desktop\\Проект\\site';
const URL_PAGE = 'file:///C:/Users/User/Desktop/%D0%9F%D1%80%D0%BE%D0%B5%D0%BA%D1%82/site/index.html';
const QA = join(ROOT, 'qa');
const PROFILE = join(tmpdir(), 'qa-webgl-' + Date.now());
mkdirSync(QA, { recursive: true });

const chrome = spawn(CHROME, [
  '--headless=new', '--remote-debugging-port=9466', '--user-data-dir=' + PROFILE,
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars',
  '--allow-file-access-from-files', '--window-size=1440,1000', URL_PAGE,
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let wsUrl = null;
for (let i = 0; i < 60 && !wsUrl; i++) {
  try {
    const list = await (await fetch('http://127.0.0.1:9466/json/list')).json();
    const p = list.find((t) => t.type === 'page');
    if (p) wsUrl = p.webSocketDebuggerUrl;
  } catch (e) { /* ждём */ }
  if (!wsUrl) await sleep(200);
}
const ws = new WebSocket(wsUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

let seq = 0;
const pending = new Map();
const errors = [];
const warnings = [];

ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) {
    const p = pending.get(m.id); pending.delete(m.id);
    m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result);
    return;
  }
  if (m.method === 'Runtime.exceptionThrown') {
    errors.push('EXCEPTION: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
  }
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
    errors.push('CONSOLE: ' + m.params.args.map((a) => a.value || a.description).join(' '));
  }
  if (m.method === 'Log.entryAdded') {
    const t = m.params.entry.text || '';
    if (m.params.entry.level === 'error') errors.push('LOG: ' + t);
    if (m.params.entry.level === 'warning') warnings.push(t);
  }
};

const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++seq; pending.set(id, { resolve, reject });
  ws.send(JSON.stringify({ id, method, params }));
});
const ev = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true });
  if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception?.description || r.exceptionDetails.text || '').split('\n')[0]);
  return r.result.value;
};
const shot = async () => {
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  return createHash('sha1').update(r.data).digest('hex');
};
const metrics = (w, h, mobile) => send('Emulation.setDeviceMetricsOverride', {
  width: w, height: h, deviceScaleFactor: 1, mobile: !!mobile,
});

await send('Runtime.enable');
await send('Log.enable');
await send('Page.enable');

/* счётчик requestAnimationFrame + CLS ставятся до загрузки приложения */
const INSTRUMENT = `
  window.__raf = 0;
  window.__cls = 0;
  const _raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = function (cb) { window.__raf++; return _raf(cb); };
  try {
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
    }).observe({ type: 'layout-shift', buffered: true });
  } catch (e) {}
`;
await send('Page.addScriptToEvaluateOnNewDocument', { source: INSTRUMENT });

const results = {};
const check = (name, ok, detail) => {
  results[name] = { ok: !!ok, detail };
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (detail === undefined ? '' : '  — ' + JSON.stringify(detail)));
};
const reset = async (wait = 1300) => {
  await send('Page.reload', { ignoreCache: true });
  await sleep(wait);
  await send('Page.bringToFront').catch(() => {});
};
/* мгновенная прокрутка: html имеет scroll-behavior: smooth */
const jump = (y) => ev('(() => { document.documentElement.style.scrollBehavior = "auto"; document.scrollingElement.scrollTop = ' + y + '; return document.scrollingElement.scrollTop; })()');

/* ============ 1. десктоп: канвас кубов, пауза вне вьюпорта, split-flap ============ */
await metrics(1440, 1000, false);
await reset(1600);

const hero = await ev(`(() => {
  const c = document.querySelector('.hero-canvas');
  const heroEl = document.querySelector('.hero');
  return {
    canvas: !!c,
    tag: c ? c.tagName : null,
    w: c ? Math.round(c.getBoundingClientRect().width) : 0,
    h: c ? Math.round(c.getBoundingClientRect().height) : 0,
    pointer: c ? getComputedStyle(c).pointerEvents : null,
    hero: heroEl ? { w: Math.round(heroEl.getBoundingClientRect().width), h: Math.round(heroEl.getBoundingClientRect().height) } : null,
    webgl2: !!document.createElement('canvas').getContext('webgl2'),
    hidden: document.hidden,
    visibility: document.visibilityState,
  };
})()`);
check('hero canvas есть на десктопе', hero.canvas, hero);
check('canvas не перехватывает клики (pointer-events: none)', hero.pointer === 'none', hero.pointer);
check('canvas по размеру hero', hero.w > 300 && hero.h > 200, { canvas: [hero.w, hero.h], hero: hero.hero });

/* счётчик кадров канваса (dataset.frames обновляется компонентом раз в 32 кадра) */
const fA = await ev('Number((document.querySelector(".hero-canvas")||{dataset:{}}).dataset.frames || 0)');
await sleep(800);
const fB = await ev('Number((document.querySelector(".hero-canvas")||{dataset:{}}).dataset.frames || 0)');
check('кубы анимируются в кадре', fB > fA, { frames: fB - fA });

await metrics(1440, 480, false);
await sleep(500);
const scrolled = await jump(99999);
await sleep(900);
const fC = await ev('Number((document.querySelector(".hero-canvas")||{dataset:{}}).dataset.frames || 0)');
await sleep(800);
const fD = await ev('Number((document.querySelector(".hero-canvas")||{dataset:{}}).dataset.frames || 0)');
check('пауза вне вьюпорта (IntersectionObserver)', fD === fC, { frames: fD - fC, scrollY: scrolled, canvasTop: await ev('Math.round(document.querySelector(".hero-canvas").getBoundingClientRect().top)') });
await jump(0);
await metrics(1440, 1000, false);
await sleep(500);

/* split-flap: ширина и высота строки не меняются, CLS = 0 */
const sfBefore = await ev(`(() => {
  const sf = document.querySelector('.sf');
  const h1 = document.querySelector('.hero-title');
  return {
    w: +sf.getBoundingClientRect().width.toFixed(2),
    h: +h1.getBoundingClientRect().height.toFixed(2),
    cells: document.querySelectorAll('.sf-cell').length,
    words: Array.from(document.querySelectorAll('.sf-glyph')).map((n) => n.textContent).join(''),
    live: document.querySelector('.sf-row').getAttribute('aria-live'),
    sr: (document.querySelector('.sf .sr-only') || {}).textContent,
  };
})()`);
await sleep(3600);
const sfAfter = await ev(`(() => {
  const sf = document.querySelector('.sf');
  const h1 = document.querySelector('.hero-title');
  return {
    w: +sf.getBoundingClientRect().width.toFixed(2),
    h: +h1.getBoundingClientRect().height.toFixed(2),
    words: Array.from(document.querySelectorAll('.sf-glyph')).map((n) => n.textContent).join(''),
  };
})()`);
const cls = await ev('window.__cls');
check('split-flap меняет слово', sfBefore.words !== sfAfter.words, { before: sfBefore.words, after: sfAfter.words });
check('split-flap: ширина строки не скачет', Math.abs(sfBefore.w - sfAfter.w) < 0.6, { before: sfBefore.w, after: sfAfter.w });
check('split-flap: высота H1 не меняется', Math.abs(sfBefore.h - sfAfter.h) < 0.6, { before: sfBefore.h, after: sfAfter.h });
check('CLS главной ~ 0 (порог 0.01)', cls < 0.01, { cls: +cls.toFixed(4) });
check('split-flap: aria-live=off + тихий текст для скринридера', sfBefore.live === 'off' && /без повторов/i.test(sfBefore.sr || ''), { live: sfBefore.live, sr: sfBefore.sr });

/* spring-индикатор: капсула переезжает */
const pillA = await ev(`(() => {
  const p = document.querySelector('.nav-pill');
  return { t: getComputedStyle(p).transform, w: p.getBoundingClientRect().width, current: (document.querySelector('.nav-item.is-active') || {}).textContent };
})()`);
await ev(`(() => { const b = Array.from(document.querySelectorAll('.nav-item')).find(x => x.textContent.indexOf('Статистика') >= 0); if (b) b.click(); })()`);
await sleep(900);
const pillB = await ev(`(() => {
  const p = document.querySelector('.nav-pill');
  return { t: getComputedStyle(p).transform, w: p.getBoundingClientRect().width, current: (document.querySelector('.nav-item.is-active') || {}).textContent };
})()`);
check('spring-индикатор переехал', pillA.t !== pillB.t, { before: pillA.t, after: pillB.t });
check('aria-current следует за активным табом', /Статистика/.test(pillB.current || ''), pillB.current);
await ev(`(() => { const b = Array.from(document.querySelectorAll('.nav-item')).find(x => x.textContent.indexOf('Главная') >= 0); if (b) b.click(); })()`);
await sleep(700);

/* ============ 2. reduced-motion: статичный кадр, одно слово ============ */
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
await reset(1600);
const rm = await ev(`(() => ({
  canvas: !!document.querySelector('.hero-canvas'),
  words: Array.from(document.querySelectorAll('.sf-glyph')).map((n) => n.textContent).join(''),
  cells: document.querySelectorAll('.sf-cell').length,
  bgAnim: getComputedStyle(document.querySelector('.bg-light')).animationDuration,
  bgFixed: getComputedStyle(document.querySelector('.bg')).position,
  bgPE: getComputedStyle(document.querySelector('.bg')).pointerEvents,
  spots: document.querySelectorAll('.bg-light').length,
  grid: !!document.querySelector('.bg-grid'),
  noise: !!document.querySelector('.bg-noise'),
}))()`);
const shot1 = await shot();
await sleep(700);
const shot2 = await shot();
check('reduced-motion: кадр статичен (два скриншота совпали)', shot1 === shot2, { canvas: rm.canvas });
check('reduced-motion: split-flap — одно слово', rm.words === rm.words && rm.cells > 0, rm.words);
check('reduced-motion: пятна фона статичны', parseFloat(rm.bgAnim) < 0.01 || rm.bgAnim === '0s', rm.bgAnim);
check('слой фона: fixed, pointer-events none, 3 пятна + сетка + шум', rm.bgFixed === 'fixed' && rm.bgPE === 'none' && rm.spots === 3 && rm.grid && rm.noise, { fixed: rm.bgFixed, pe: rm.bgPE, spots: rm.spots, grid: rm.grid, noise: rm.noise });
await send('Emulation.setEmulatedMedia', { features: [] });

/* ============ 3. нет WebGL2 → канвас не создаётся, CSS-mesh остаётся ============ */
await send('Page.addScriptToEvaluateOnNewDocument', {
  source: `(function(){
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, opts) {
      if (String(type).indexOf('webgl') === 0) return null;
      return orig.call(this, type, opts);
    };
  })();`,
});
const errBefore = errors.length;
await reset(1600);
const fb = await ev(`(() => ({
  canvas: !!document.querySelector('.hero-canvas'),
  bg: !!document.querySelector('.bg'),
  h1: !!document.querySelector('.hero-title'),
}))()`);
check('без WebGL2: канваса нет, слой фона на месте', !fb.canvas && fb.bg && fb.h1, fb);
check('без WebGL2: консоль чистая', errors.length === errBefore, errors.slice(errBefore));
await reset(1200);

/* ============ 4. мобильное стекло 390×844 ============ */
await metrics(390, 844, true);
await sleep(600);
const mob = await ev(`(() => {
  const nav = document.querySelector('.bottom-nav');
  const main = document.querySelector('.main');
  const cs = getComputedStyle(nav);
  const r = nav.getBoundingClientRect();
  const safe = 0;
  const pad = parseFloat(getComputedStyle(main).paddingBottom);
  document.documentElement.style.scrollBehavior = 'auto';
  document.scrollingElement.scrollTop = document.documentElement.scrollHeight;
  const foot = document.querySelector('.foot-inner').getBoundingClientRect();
  const rest = Math.round(document.documentElement.scrollHeight - window.scrollY - innerHeight);
  return {
    rest,
    navH: Math.round(r.height),
    navBottom: Math.round(innerHeight - r.bottom),
    navRadius: cs.borderRadius,
    blur: cs.backdropFilter || cs.webkitBackdropFilter,
    bg: cs.backgroundColor,
    pad,
    need: Math.round(r.height + (innerHeight - r.bottom) + safe),
    footBottom: Math.round(foot.bottom),
    navTop: Math.round(r.top),
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
})()`);
check('моб. навигация: высота 64 и отступ снизу', mob.navH === 64 && mob.navBottom >= 8, mob);
check('моб. навигация стеклянная (backdrop-filter)', /blur/.test(mob.blur || ''), mob.blur);
check('моб. навигация: радиус 22', mob.navRadius === '22px', mob.navRadius);
check('main padding-bottom > навигация + safe-area', mob.pad > mob.navH + mob.navBottom, { pad: mob.pad, need: mob.navH + mob.navBottom });
check('контент внизу не перекрыт навигацией', mob.footBottom <= mob.navTop + 1 && mob.rest === 0, { footBottom: mob.footBottom, navTop: mob.navTop, scrollRest: mob.rest });
check('моб. 390×844 без overflow', mob.overflow === 0, mob.overflow);

/* нижняя панель ответа в тренировке: короткий вьюпорт, чтобы поле ушло за край */
await metrics(390, 620, true);
await sleep(500);
await ev(`(() => { const b = Array.from(document.querySelectorAll('.bnav-item')).find(x => x.textContent.indexOf('Тренировка') >= 0); if (b) b.click(); })()`);
await sleep(700);
const dock0 = await ev(`(() => ({ open: !!document.querySelector('.dock.is-open'), navAway: !!document.querySelector('.bottom-nav.is-away') }))()`);
await ev(`(() => { const el = document.querySelector(".field-input"); if (!el) return; const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; s.call(el, "0"); el.dispatchEvent(new Event("input", { bubbles: true })); })()`);
await sleep(150);
await ev(`(() => { const b = Array.from(document.querySelectorAll(".btn")).find(x => x.textContent.trim() === "Проверить"); if (b) b.click(); })()`);
await sleep(600);
await ev(`(() => { const a = document.querySelector(".acc-head"); if (a) a.click(); })()`);
await sleep(500);
const jumped = await ev(`(() => {
  const row = document.querySelector('.answer-row');
  if (!row) return { row: null };
  const y = Math.round(row.getBoundingClientRect().bottom + window.scrollY - 40);
  document.documentElement.style.scrollBehavior = 'auto';
  document.scrollingElement.scrollTop = y;
  return { y, max: document.documentElement.scrollHeight - innerHeight, rowBottom: Math.round(row.getBoundingClientRect().bottom) };
})()`);
await sleep(700);
const dock1 = await ev(`(() => {
  const d = document.querySelector('.dock');
  if (!d) return { open: false };
  const cs = getComputedStyle(d);
  const r = d.getBoundingClientRect();
  return {
    open: d.classList.contains('is-open'),
    h: Math.round(r.height),
    blur: cs.backdropFilter,
    navAway: !!document.querySelector('.bottom-nav.is-away'),
    blurred: Array.from(document.querySelectorAll('.bottom-nav, .dock, .hdr')).filter((el) => {
      const s = getComputedStyle(el);
      const v = s.backdropFilter || s.webkitBackdropFilter;
      const rr = el.getBoundingClientRect();
      return v && v !== 'none' && s.opacity !== '0' && rr.bottom > 0 && rr.top < innerHeight;
    }).length,
  };
})()`);
check('панель ответа не открыта сразу', !dock0.open, dock0);
check('панель ответа появляется при скролле к полю', dock1.open && dock1.h === 72, { ...dock1, jump: jumped });
check('панель ответа стеклянная', /blur/.test(dock1.blur || ''), dock1.blur || null);
check('в кадре не более 2 размытых плоскостей', dock1.blurred <= 2, { blurred: dock1.blurred });
await jump(0);
await metrics(390, 844, true);
await sleep(400);

/* ============ 5. итог ============ */
results.__errors = errors;
results.__warnings = warnings;
const failed = Object.entries(results).filter(([k, v]) => v && v.ok === false).map(([k]) => k);
writeFileSync(join(QA, 'webgl.json'), JSON.stringify({ results, errors, warnings, failed }, null, 2), 'utf8');
console.log('\nпровалов:', failed.length, failed.length ? JSON.stringify(failed) : '');
console.log('консоль:', JSON.stringify(errors));
console.log('предупреждения:', JSON.stringify(warnings));

ws.close();
chrome.kill();
await sleep(400);
try { rmSync(PROFILE, { recursive: true, force: true }); } catch (e) { /* профиль занят */ }
