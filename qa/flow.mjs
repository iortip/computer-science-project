/* Функциональные проверки клавиатуры, палитры, пропуска, выхода,
   экспорта, сброса и серии. Запуск: node qa/flow.mjs → qa/flow.json */
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, rmSync, existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ROOT = 'C:\\Users\\User\\Desktop\\Проект\\site';
const URL_PAGE = 'file:///C:/Users/User/Desktop/%D0%9F%D1%80%D0%BE%D0%B5%D0%BA%D1%82/site/index.html';
const QA = join(ROOT, 'qa');
const DL = join(QA, 'downloads');
const PROFILE = join(tmpdir(), 'qa-flow-' + Date.now());
mkdirSync(DL, { recursive: true });

const chrome = spawn(CHROME, [
  '--headless=new', '--remote-debugging-port=9477', '--user-data-dir=' + PROFILE,
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars',
  '--allow-file-access-from-files', '--window-size=1440,1000', URL_PAGE,
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let wsUrl = null;
for (let i = 0; i < 60 && !wsUrl; i++) {
  try {
    const list = await (await fetch('http://127.0.0.1:9477/json/list')).json();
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
  let r;
  try {
    r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true });
  } catch (e) {
    throw new Error('EVAL FAIL: ' + expression.replace(/\s+/g, ' ').slice(0, 90) + ' :: ' + e.message);
  }
  if (r.exceptionDetails) return 'ERR ' + (r.exceptionDetails.exception?.description || '').split('\n')[0];
  return r.result.value;
};
await send('Runtime.enable');
await send('Page.enable');
await send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: DL }).catch(() => {});

const KEY = {
  Enter: { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 },
  Escape: { key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 },
  k: { key: 'k', code: 'KeyK', windowsVirtualKeyCode: 75 },
  s: { key: 's', code: 'KeyS', windowsVirtualKeyCode: 83 },
};
const key = async (name, modifiers = 0) => {
  const k = KEY[name];
  await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', modifiers, ...k });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', modifiers, ...k });
  await sleep(260);
};
const clickText = async (sel, text) => ev(`(() => { const b = Array.from(document.querySelectorAll(${JSON.stringify(sel)})).find(x => x.textContent.trim() === ${JSON.stringify(text)}); if (!b) return 'НЕТ'; b.click(); return 'ok'; })()`);
const nav = async (name) => { await ev(`(() => { const b = Array.from(document.querySelectorAll('.nav-item')).find(x => x.textContent.trim().startsWith(${JSON.stringify(name)})); if (b) b.click(); })()`); await sleep(600); };
const typeText = (v) => ev(`(() => { const el = document.activeElement && document.activeElement.classList.contains('field-input') ? document.activeElement : document.querySelector('.field-input'); if (!el) return 'нет поля'; const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; s.call(el, ${JSON.stringify(v)}); el.dispatchEvent(new Event('input', {bubbles:true})); return el.value; })()`);
const store = () => ev(`JSON.parse(localStorage.getItem('oge101_v2') || '{}')`);
const promptOf = () => ev(`(document.querySelector('.task-text') || {}).innerText || ''`);
const R = [];
const check = (step, ok, detail) => { R.push({ step, ok: !!ok, detail }); console.log((ok ? 'OK   ' : 'FAIL ') + step + (detail ? ' — ' + detail : '')); };

await sleep(1200);
await ev(`localStorage.clear()`);
await send('Page.reload', { ignoreCache: true });
await sleep(1300);

/* 1. Enter в пустом поле не отправляет, показывает ошибку */
await nav('Тренировка');
const p0 = await promptOf();
await ev(`document.querySelector('.field-input').focus()`);
await key('Enter');
check('Enter по пустому полю не засчитывает ответ', (await ev(`!!document.querySelector('.field-error')`)) === true && (await store()).stats && Object.keys((await store()).stats).length === 0);

/* 2. Enter проверяет ответ */
await typeText('0');
await key('Enter');
const s1 = await store();
check('Enter в поле проверяет ответ', (await ev(`!!document.querySelector('.feedback-title')`)) === true, 'feedback=' + await ev(`(document.querySelector('.feedback-title')||{}).textContent`));
check('ответ попал в статистику', s1.stats && Object.values(s1.stats).reduce((a, v) => a + v.att, 0) === 1, JSON.stringify(s1.stats));
check('неверный ответ сбрасывает серию в 0', s1.streak && s1.streak.cur === 0, JSON.stringify(s1.streak));

/* 3. Enter (фокус на body) ведёт к следующему заданию */
await ev(`document.activeElement.blur()`);
await key('Enter');
await sleep(350);
const p1 = await promptOf();
check('Enter листает на следующее задание', p1 && p1 !== p0, 'длина условия ' + p1.length);

/* 4. Esc → главная */
await key('Escape');
await sleep(450);
check('Esc возвращает на главную', (await ev(`!!document.querySelector('.hero-title')`)) === true);

/* 5. Пропустить не пишет в статистику */
await nav('Тренировка');
const beforeSkip = (await store()).stats;
const pBefore = await promptOf();
await clickText('.tool', 'Пропустить');
await sleep(500);
const afterSkip = (await store()).stats;
const pAfter = await promptOf();
check('«Пропустить» меняет задание', pAfter && pAfter !== pBefore);
check('«Пропустить» не пишет ответ', JSON.stringify(beforeSkip) === JSON.stringify(afterSkip));

/* 6. Ctrl+K: смена темы командой */
await key('k', 2);
await sleep(400);
check('Ctrl+K открывает палитру', (await ev(`!!document.querySelector('.palette')`)) === true);
await send('Input.insertText', { text: 'Тёмная' });
await sleep(300);
const filtered = await ev(`document.querySelectorAll('.palette-item').length`);
await key('Enter');
await sleep(500);
check('палитра фильтрует команды', filtered === 1, 'найдено ' + filtered);
check('команда включает тёмную тему', (await ev(`document.documentElement.dataset.theme`)) === 'dark');
check('палитра закрывается после команды', (await ev(`!document.querySelector('.palette')`)) === true);

/* 7. Ctrl+K: переход по экрану */
await key('k', 2);
await send('Input.insertText', { text: 'Статистика' });
await sleep(300);
await key('Enter');
await sleep(600);
check('палитра переводит на статистику', (await ev(`!!document.querySelector('.metric-grid')`)) === true);

/* 8. Серия: повтор ошибки с верным ответом */
await nav('Главная');
await ev(`(() => { const b = Array.from(document.querySelectorAll('.segmented-item')).find(x => x.getAttribute('aria-label') === 'Светлая тема'); if (b) b.click(); })()`);
await nav('Тренировка');
await typeText('0');
await key('Enter');
await sleep(400);
const st2 = await store();
const answer = st2.mistakes && st2.mistakes.length ? st2.mistakes[st2.mistakes.length - 1].answer : null;
check('ошибка попала в тетрадь', !!answer, 'верный ответ ' + answer);
await nav('Статистика');
const retry = await clickText('.mistake-row .btn', 'Повторить');
await sleep(700);
check('«Повторить» открывает задание из тетради', retry === 'ok' && !!(await promptOf()));
await typeText(String(answer));
await key('Enter');
await sleep(500);
const st3 = await store();
const lastHist = st3.history[st3.history.length - 1];
check('верный ответ увеличивает серию', st3.streak.cur >= 1 && lastHist.c === 1, 'streak=' + st3.streak.cur + ' best=' + st3.streak.best);

/* 9. Экспорт JSON */
await nav('Статистика');
await ev(`(() => { const b = document.querySelector('[aria-label="Скачать JSON"]'); if (b) b.click(); })()`);
await sleep(900);
const files = readdirSync(DL).filter((f) => f.endsWith('.json'));
let exportOk = false, exportDetail = 'файлов нет';
if (files.length) {
  try {
    const data = JSON.parse(readFileSync(join(DL, files[0]), 'utf8'));
    exportOk = !!data.total && !!data.byTopic;
    exportDetail = files[0] + ', total=' + JSON.stringify(data.total);
  } catch (e) { exportDetail = 'битый JSON: ' + e.message; }
}
check('экспорт JSON скачивается', exportOk, exportDetail);

/* 10. Выход из теста через диалог */
await nav('Тест');
await sleep(400);
await key('Escape');
await sleep(400);
const dlg = await ev(`document.querySelector('.sheet-title') ? document.querySelector('.sheet-title').textContent : ''`);
check('Esc в тесте открывает свой диалог', dlg.indexOf('Прервать') >= 0, 'title=' + dlg);
await clickText('.btn', 'Продолжить');
await sleep(300);
check('диалог закрывается по «Продолжить»', (await ev(`!document.querySelector('.sheet')`)) === true);
await key('Escape');
await sleep(350);
await clickText('.btn', 'Прервать');
await sleep(500);
check('«Прервать» выводит на главную', (await ev(`!!document.querySelector('.hero-title')`)) === true);

/* 11. Сброс через диалог */
await nav('Статистика');
await ev(`(() => { const b = document.querySelector('[aria-label="Сбросить данные"]'); if (b) b.click(); })()`);
await sleep(300);
await clickText('.btn', 'Сбросить');
await sleep(600);
const st4 = await store();
check('сброс очищает статистику', Object.keys(st4.stats || {}).length === 0 && (st4.history || []).length === 0, JSON.stringify(st4.stats));
check('после сброса возврат на главную', (await ev(`!!document.querySelector('.hero-title')`)) === true);

/* 12. В поле можно печатать латиницу: одиночные буквы не перехватываются */
await nav('Главная');
await ev(`(() => { const b = Array.from(document.querySelectorAll('.topic-card')).find(x => x.getAttribute('aria-label')); if (b) b.click(); })()`);
await sleep(700);
await ev(`(() => { const el = document.querySelector('.field-input'); if (el) el.focus(); })()`);
await send('Input.insertText', { text: 'ab12' });
await sleep(250);
const typed = await ev(`document.querySelector('.field-input') ? document.querySelector('.field-input').value : 'нет поля'`);
check('одиночные буквы печатаются в поле', typed === 'ab12', 'value=' + typed);

writeFileSync(join(QA, 'flow.json'), JSON.stringify({ results: R, consoleErrors }, null, 2), 'utf8');
console.log('---');
console.log('провалов:', R.filter((r) => !r.ok).length, 'из', R.length);
console.log('консоль:', JSON.stringify(consoleErrors));
ws.close(); chrome.kill(); await sleep(300);
try { rmSync(PROFILE, { recursive: true, force: true }); } catch (e) { /* */ }
