/* QA-драйвер: headless Chrome через CDP (без зависимостей).
   Запуск: node qa/drive.mjs
   Делает скриншоты экранов, собирает ошибки консоли, проверяет переполнение. */
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ROOT = 'C:\\Users\\User\\Desktop\\Проект\\site';
const URL_PAGE = 'file:///C:/Users/User/Desktop/%D0%9F%D1%80%D0%BE%D0%B5%D0%BA%D1%82/site/index.html';
const QA = join(ROOT, 'qa');
const PROFILE = join(tmpdir(), 'qa-profile-' + Date.now());
mkdirSync(QA, { recursive: true });

const chrome = spawn(CHROME, [
  '--headless=new',
  '--remote-debugging-port=9333',
  '--user-data-dir=' + PROFILE,
  '--no-first-run',
  '--no-default-browser-check',
  '--disable-extensions',
  '--hide-scrollbars',
  '--allow-file-access-from-files',
  '--window-size=1440,1000',
  URL_PAGE,
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getWs() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch('http://127.0.0.1:9333/json/list');
      const list = await res.json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch (e) { /* ещё не поднялся */ }
    await sleep(200);
  }
  throw new Error('Chrome не отдал CDP');
}

const wsUrl = await getWs();
const ws = new WebSocket(wsUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

let seq = 0;
const pending = new Map();
const errors = [];
const warnings = [];

ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(JSON.stringify(msg.error)));
    else resolve(msg.result);
    return;
  }
  if (msg.method === 'Runtime.exceptionThrown') {
    errors.push('EXCEPTION: ' + (msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text));
  }
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    errors.push('CONSOLE: ' + msg.params.args.map((a) => a.value || a.description).join(' '));
  }
  if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
    errors.push('LOG: ' + msg.params.entry.text + ' ' + (msg.params.entry.url || ''));
  }
  if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'warning') {
    warnings.push('WARN: ' + msg.params.entry.text);
  }
};

const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++seq;
  pending.set(id, { resolve, reject });
  ws.send(JSON.stringify({ id, method, params }));
});

await send('Runtime.enable');
await send('Log.enable');
await send('Page.enable');
await send('Page.reload', { ignoreCache: true });
await sleep(1200);

const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.exceptionDetails) throw new Error('eval: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text) + '\n' + expression);
  return r.result.value;
};

const shot = async (name) => {
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  writeFileSync(join(QA, name + '.png'), Buffer.from(r.data, 'base64'));
};

const click = async (selector, textMatch) => evaluate(`(() => {
  const nodes = Array.from(document.querySelectorAll(${JSON.stringify(selector)}));
  const el = ${textMatch ? `nodes.find(n => n.textContent.trim().toLowerCase().includes(${JSON.stringify(textMatch.toLowerCase())}))` : 'nodes[0]'};
  if (!el) throw new Error('нет элемента: ' + ${JSON.stringify(selector)});
  el.click();
  return el.textContent.slice(0, 40);
})()`);

const typeAnswer = async (value) => evaluate(`(() => {
  const el = document.querySelector('.field-input');
  if (!el) throw new Error('нет поля');
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  setter.call(el, ${JSON.stringify(value)});
  el.dispatchEvent(new Event('input', { bubbles: true }));
  return el.value;
})()`);

const metrics = async (width, height, mobile) => {
  await send('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor: 1, mobile: !!mobile,
  });
};

const setTheme = async (name) => evaluate(`(() => {
  const btn = Array.from(document.querySelectorAll('.segmented-item')).find(b => b.getAttribute('aria-label') === ${JSON.stringify(name)});
  if (!btn) throw new Error('нет кнопки темы');
  btn.click();
  return document.documentElement.dataset.theme;
})()`);

const report = { steps: [], errors, warnings };

/* ---------- 1. главная, светлая ---------- */
report.steps.push('title: ' + await evaluate('document.title'));
report.steps.push('h1: ' + await evaluate('document.querySelector("h1") && document.querySelector("h1").textContent'));
await shot('01-home-light');

/* ---------- 2. тёмная ---------- */
await setTheme('Тёмная тема');
await sleep(500);
await shot('02-home-dark');
report.steps.push('theme after click: ' + await evaluate('document.documentElement.dataset.theme'));
await setTheme('Светлая тема');
await sleep(400);

/* ---------- 3. тренировка: пустой ответ ---------- */
await click('.nav-item', 'Тренировка');
await sleep(600);
await shot('03-train-before');
await click('.btn', 'Проверить');
await sleep(300);
report.steps.push('empty submit error visible: ' + await evaluate('!!document.querySelector(".field-error")'));

/* ---------- 4. неверный ответ ---------- */
await typeAnswer('0');
await sleep(100);
await click('.btn', 'Проверить');
await sleep(700);
report.steps.push('feedback: ' + await evaluate('(document.querySelector(".feedback-title")||{}).textContent'));
report.steps.push('answer shown: ' + await evaluate('(document.querySelector(".feedback-answer b")||{}).textContent'));
await shot('04-train-after');

/* ---------- 5. разбор ---------- */
await click('.acc-head', 'Разбор');
await sleep(500);
await shot('05-train-solution');
report.steps.push('solution text len: ' + await evaluate('(document.querySelector(".solution")||{textContent:""}).textContent.length'));

/* ---------- 6. подсказка на новом задании ---------- */
await click('.btn', 'Дальше');
await sleep(500);
await click('.tool', 'Подсказка');
await sleep(400);
await shot('06-train-hint');

/* ---------- 7. мини-тест ---------- */
await click('.nav-item', 'Тест');
await sleep(600);
await shot('07-test');
for (let i = 0; i < 10; i++) {
  await typeAnswer(String(i));
  await sleep(80);
  await click('.btn', 'Дальше').catch(async () => { await click('.btn', 'Завершить'); });
  await sleep(180);
}
await sleep(700);
report.steps.push('result title: ' + await evaluate('(document.querySelector(".result-title")||{}).textContent'));
await shot('08-result');
await click('.acc-head');
await sleep(400);
await shot('09-result-breakdown');

/* ---------- 8. статистика ---------- */
await click('.btn', 'К статистике');
await sleep(700);
await shot('10-stats');
report.steps.push('stats metrics: ' + await evaluate(`Array.from(document.querySelectorAll('.metric-v')).map(n=>n.textContent).join(' | ')`));

/* ---------- 9. палитра ---------- */
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'k', code: 'KeyK', windowsVirtualKeyCode: 75, modifiers: 2 });
await sleep(400);
await shot('11-palette');
report.steps.push('palette open: ' + await evaluate('!!document.querySelector(".palette")'));
await evaluate('document.querySelector(".palette-input").dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}))');
await sleep(300);

/* ---------- 10. мобайл 390×844 ---------- */
await metrics(390, 844, true);
await sleep(400);
await click('.bnav-item', 'Главная').catch(() => {});
await sleep(500);
await shot('12-mobile-home');
report.steps.push('mobile overflow home: ' + await evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth'));
await click('.bnav-item', 'Тренировка');
await sleep(600);
await shot('13-mobile-train');
report.steps.push('mobile overflow train: ' + await evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth'));
report.steps.push('small targets (mobile): ' + await evaluate(`(() => {
  const bad = [];
  document.querySelectorAll('button, input, a').forEach(el => {
    if (el.classList.contains('skip-link') || el.closest('.sheet-backdrop')) return;
    const r = el.getBoundingClientRect();
    if (r.width && r.height && (r.height < 44 || r.width < 44)) bad.push((el.getAttribute('aria-label')||el.className||el.tagName) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
  });
  return bad.join(' ; ') || 'нет';
})()`));
await metrics(390, 844, true);
await click('.bnav-item', 'Статистика');
await sleep(600);
await shot('14-mobile-stats');
report.steps.push('mobile overflow stats: ' + await evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth'));
await click('.theme-cycle .icon-btn').catch(() => {});
await sleep(400);
await click('.bnav-item', 'Главная').catch(() => {});
await sleep(500);
await shot('15-mobile-home-dark');
report.steps.push('mobile theme: ' + await evaluate('document.documentElement.dataset.theme'));
report.steps.push('view transitions: ' + await evaluate('typeof document.startViewTransition'));
report.steps.push('reduced-motion css: ' + await evaluate('!!Array.from(document.styleSheets[0].cssRules).find(r => r.conditionText && r.conditionText.includes("reduced-motion"))'));

/* ---------- 11. остатки ---------- */
report.steps.push('fonts: ' + await evaluate('document.fonts.check("16px \'Inter var\'")'));
report.steps.push('localStorage keys: ' + await evaluate('Object.keys(localStorage).join(",")'));

writeFileSync(join(QA, 'report.json'), JSON.stringify(report, null, 2), 'utf8');
console.log(JSON.stringify(report, null, 2));

ws.close();
chrome.kill();
await sleep(400);
try { rmSync(PROFILE, { recursive: true, force: true }); } catch (e) { /* профиль может быть занят */ }
