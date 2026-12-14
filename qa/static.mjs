/* Статические проверки исходников: эмодзи, alert/confirm/prompt,
   инлайновые style={{…}}, внешние ресурсы. Запуск: node qa/static.mjs */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = 'C:\\Users\\User\\Desktop\\Проект\\site';
const files = [
  ...readdirSync(join(ROOT, 'src')).filter((f) => f.endsWith('.jsx')).map((f) => join('src', f)),
  join('css', 'app.css'),
  'index.html',
  'build.mjs',
];

const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/gu;
const FORBIDDEN = /(^|[^.\w])(alert|confirm|prompt)\s*\(/g;
const results = [];

for (const rel of files) {
  const text = readFileSync(join(ROOT, rel), 'utf8');
  const lines = text.split('\n');
  const emoji = [];
  const forbidden = [];
  const inlineStyles = [];
  lines.forEach((line, i) => {
    if (EMOJI.test(line)) emoji.push((i + 1) + ': ' + line.trim().slice(0, 80));
    EMOJI.lastIndex = 0;
    if (FORBIDDEN.test(line)) forbidden.push((i + 1) + ': ' + line.trim().slice(0, 80));
    FORBIDDEN.lastIndex = 0;
    if (line.includes('style={{')) inlineStyles.push((i + 1) + ': ' + line.trim().slice(0, 110));
  });
  const externals = (text.match(/https?:\/\/[^\s"')]+/g) || []).filter((u) => !u.includes('w3.org'));
  results.push({ file: rel, emoji, forbidden, inlineStyles, externals });
}

let failed = false;
results.forEach((r) => {
  if (r.emoji.length || r.forbidden.length) failed = true;
  console.log(`\n=== ${r.file}`);
  console.log('  эмодзи: ' + (r.emoji.length ? '\n    ' + r.emoji.join('\n    ') : 'нет'));
  console.log('  alert/confirm/prompt: ' + (r.forbidden.length ? '\n    ' + r.forbidden.join('\n    ') : 'нет'));
  console.log('  style={{…}}: ' + (r.inlineStyles.length ? '\n    ' + r.inlineStyles.join('\n    ') : 'нет'));
  console.log('  внешние URL: ' + (r.externals.length ? r.externals.join(', ') : 'нет'));
});
console.log('\nИТОГ: ' + (failed ? 'ЕСТЬ НАРУШЕНИЯ' : 'нарушений нет'));
process.exit(failed ? 1 : 0);
