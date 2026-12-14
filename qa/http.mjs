/* http-режим: загрузка без 404, консоль без ошибок, сохранение темы
   после перезагрузки. Запуск: node qa/http.mjs */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
import { tmpdir } from 'node:os';

const ROOT = 'C:\\Users\\User\\Desktop\\Проект\\site';
const PORT = 8199;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };

const server = createServer(async (req, res) => {
  try {
    const url = decodeURIComponent(req.url.split('?')[0]);
    const rel = url === '/' ? '/index.html' : url;
    const file = normalize(join(ROOT, rel));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch (e) {
    res.writeHead(404, { 'content-type': 'text/plain' }).end('404');
  }
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

const PROFILE = join(tmpdir(), 'qa-http-' + Date.now());
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new', '--remote-debugging-port=9488', '--user-data-dir=' + PROFILE,
  '--no-first-run', '--hide-scrollbars', '--window-size=1440,1000',
  `http://127.0.0.1:${PORT}/`,
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let wsUrl = null;
for (let i = 0; i < 60 && !wsUrl; i++) {
  try {
    const list = await (await fetch('http://127.0.0.1:9488/json/list')).json();
    const p = list.find((t) => t.type === 'page');
    if (p) wsUrl = p.webSocketDebuggerUrl;
  } catch (e) { /* */ }
  if (!wsUrl) await sleep(200);
}
const ws = new WebSocket(wsUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let seq = 0; const pending = new Map();
const problems = []; const failed = [];
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result); return; }
  if (m.method === 'Runtime.exceptionThrown') problems.push('exception: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') problems.push('console.error');
  if (m.method === 'Network.loadingFailed') failed.push(m.params.errorText);
  if (m.method === 'Network.responseReceived' && m.params.response.status >= 400) failed.push(m.params.response.status + ' ' + m.params.response.url);
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true }); return r.exceptionDetails ? 'ERR ' + r.exceptionDetails.text : r.result.value; };

await send('Runtime.enable');
await send('Network.enable');
await send('Page.enable');
await send('Page.reload', { ignoreCache: true });
await sleep(1400);

const out = {};
out.h1 = await ev(`(document.querySelector('h1')||{}).textContent`);
out.requests404 = failed;
out.console = problems;
out.fonts = await ev(`document.fonts.check("16px 'Inter var'")`);
await ev(`(() => { const b = Array.from(document.querySelectorAll('.segmented-item')).find(x => x.getAttribute('aria-label') === 'Тёмная тема'); if (b) b.click(); })()`);
await sleep(450);
out.themeBeforeReload = await ev(`document.documentElement.dataset.theme`);
await send('Page.reload', { ignoreCache: true });
await sleep(1300);
out.themeAfterReload = await ev(`document.documentElement.dataset.theme`);
out.themeStored = await ev(`JSON.parse(localStorage.getItem('oge101_v2')||'{}').theme`);
out.consoleAfterReload = problems;

console.log(JSON.stringify(out, null, 2));
ws.close(); chrome.kill(); server.close();
await sleep(300);
try { rmSync(PROFILE, { recursive: true, force: true }); } catch (e) { /* */ }
