/* ============================================================
   ОГЭ-тренажёр по информатике — логика приложения
   Генераторы заданий, проверка ответов, статистика, мини-тест
   ============================================================ */

/* ------------------ утилиты ------------------ */
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const shuffle = arr => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const DIG = '0123456789ABCDEF';
const SUBS = '₀₁₂₃₄₅₆₇₈₉';
const sub = n => String(n).split('').map(d => SUBS[+d]).join('');
const toBase = (n, b) => n.toString(b).toUpperCase();
const inBase = (n, b) => `${toBase(n, b)}${sub(b)}`;
const bin = n => n.toString(2);

/* цепочка делений для разбора перевода из 10-й системы */
function divChain(n, base) {
  const rows = [];
  let cur = n;
  while (cur > 0) {
    rows.push([cur, Math.floor(cur / base), cur % base]);
    cur = Math.floor(cur / base);
  }
  return rows;
}

/* проверка ответа: числа сравниваем численно, остальное — как строку */
function makeCheck(answer) {
  const canon = String(answer).toLowerCase().replace(/\s+/g, '').replace(/,/g, '.');
  const isNum = /^-?\d+(\.\d+)?$/.test(canon);
  return input => {
    let s = String(input).trim().toLowerCase().replace(/\s+/g, '').replace(/,/g, '.');
    if (!s) return false;
    s = s.replace(/\.$/, '');
    s = s.replace(/[₀-₉]/g, ch => String(SUBS.indexOf(ch)));
    s = s.replace(/[^0-9a-z.\-]/g, '');
    if (!s) return false;
    if (isNum && /^-?\d+(\.\d+)?$/.test(s)) {
      return Math.abs(parseFloat(s) - parseFloat(canon)) < 1e-9;
    }
    return s === canon;
  };
}

const TOPICS = {
  systems: { name: 'Системы счисления', icon: '🔢', color: '#4f46e5' },
  coding:  { name: 'Кодирование информации', icon: '📦', color: '#0ea5e9' },
  logic:   { name: 'Логические выражения', icon: '🧩', color: '#8b5cf6' },
  algo:    { name: 'Алгоритмы и исполнители', icon: '⚙️', color: '#f59e0b' }
};

/* ============================================================
   1. СИСТЕМЫ СЧИСЛЕНИЯ
   ============================================================ */
const G_systems = [

  /* 1.1 десятичная → двоичная */
  () => {
    const n = rnd(37, 254);
    const rows = divChain(n, 2);
    const ans = bin(n);
    const chain = rows.map(([c, q, r]) => `${c} : 2 = ${q}, остаток ${r}`).join('\n');
    const rev = rows.map(r => r[2]).reverse();
    return {
      topic: 'systems',
      sub: 'Перевод из десятичной в двоичную',
      prompt: `Переведите число <b>${n}</b> из десятичной системы счисления в двоичную.<br>В ответ запишите только последовательность цифр.`,
      hint: 'Делите число на 2 столбиком и записывайте остатки, а затем прочитайте их снизу вверх.',
      answer: ans,
      check: makeCheck(ans),
      solution: `<b>Решение.</b> Делим ${n} на 2 и запоминаем остатки:<br>
<pre class="mono">${chain}</pre>
Остатки выписываем в обратном порядке (снизу вверх): <b>${rev.join('')}</b>.<br>
Проверка: ${rev.map((d, i) => `${d}·2<sup>${rev.length - 1 - i}</sup>`).join(' + ')} = ${n}.`
    };
  },

  /* 1.2 десятичная → восьмеричная / шестнадцатеричная */
  () => {
    const base = pick([8, 16]);
    const n = base === 8 ? rnd(70, 900) : rnd(90, 1200);
    const rows = divChain(n, base);
    const ans = toBase(n, base);
    const chain = rows.map(([c, q, r]) => `${c} : ${base} = ${q}, остаток ${DIG[r]}`).join('\n');
    const rev = rows.map(r => DIG[r[2]]).reverse();
    const names = base === 8 ? 'восьмеричную' : 'шестнадцатеричную';
    return {
      topic: 'systems',
      sub: `Перевод из десятичной в ${names}`,
      prompt: `Переведите число <b>${n}</b> из десятичной системы счисления в <b>${names}</b>.<br>В ответ запишите только цифры (для ${base}-й системы буквы A–F — заглавные).`,
      hint: `Делите на ${base} и читайте остатки снизу вверх.`,
      answer: ans,
      check: makeCheck(ans),
      solution: `<b>Решение.</b> Делим ${n} на ${base}:<br>
<pre class="mono">${chain}</pre>
Читаем остатки снизу вверх: <b>${rev.join('')}</b>${base === 16 ? ' (остатки 10–15 заменяем на A–F)' : ''}.`
    };
  },

  /* 1.3 двоичная / восьмеричная / шестнадцатеричная → десятичная */
  () => {
    const base = pick([2, 8, 16]);
    const value = base === 2 ? rnd(45, 320) : base === 8 ? rnd(80, 700) : rnd(120, 1500);
    const digits = toBase(value, base);
    const parts = digits.split('').map((d, i) => {
      const p = digits.length - 1 - i;
      return `${DIG.indexOf(d)}·${base}<sup>${p}</sup>`;
    });
    return {
      topic: 'systems',
      sub: `Перевод из ${base}-й системы в десятичную`,
      prompt: `Переведите число <b>${digits}${sub(base)}</b> в десятичную систему счисления.<br>В ответ запишите число.`,
      hint: 'Раскладывайте по разрядам: цифра × основание в степени номера разряда (справа налево от 0).',
      answer: String(value),
      check: makeCheck(value),
      solution: `<b>Решение.</b> Раскладываем по разрядам:<br>
<pre class="mono">${parts.join(' + ')}</pre>
Считаем сумму: <b>${value}</b>.`
    };
  },

  /* 1.4 сравнение чисел в разных системах */
  () => {
    const used = new Set();
    const items = [];
    const bases = shuffle([2, 8, 10, 16]);
    while (items.length < 4) {
      const base = bases[items.length];
      let v;
      do { v = rnd(60, 220); } while (used.has(v));
      used.add(v);
      items.push({ base, v, show: base === 10 ? String(v) : `${toBase(v, base)}${sub(base)}` });
    }
    const need = pick(['наибольшее', 'наименьшее']);
    const sorted = items.slice().sort((a, b) => a.v - b.v);
    const target = need === 'наибольшее' ? sorted[sorted.length - 1] : sorted[0];
    const list = items.map((it, i) => `${'АБВГ'[i]}) ${it.show} — ${it.v}`).join('<br>');
    return {
      topic: 'systems',
      sub: 'Сравнение чисел в разных системах',
      prompt: `Даны четыре числа:<br>${list.replace(/ — \d+/g, '')}<br><br>Найдите <b>${need}</b> из них и запишите его <b>в десятичной системе</b>.`,
      hint: 'Переведите все числа в одну систему (удобнее в десятичную) и сравните.',
      answer: String(target.v),
      check: makeCheck(target.v),
      solution: `<b>Решение.</b> Переводим все числа в десятичную систему:<br><pre class="mono">${items.map((it, i) => `${'АБВГ'[i]}) ${it.show} → ${it.v}`).join('\n')}</pre>
${need === 'наибольшее' ? 'Наибольшим' : 'Наименьшим'} является <b>${target.v}</b>.`
    };
  },

  /* 1.5 сложение в двоичной системе */
  () => {
    const a = rnd(5, 45), b = rnd(5, 45);
    const sum = a + b;
    return {
      topic: 'systems',
      sub: 'Арифметика в двоичной системе',
      prompt: `Выполните сложение: <b>${bin(a)}${sub(2)} + ${bin(b)}${sub(2)}</b>.<br>Ответ запишите в двоичной системе (только цифры).`,
      hint: 'Складывайте поразрядно, помня, что 1 + 1 = 10₂, то есть в текущий разряд пишем 0 и переносим 1 в следующий.',
      answer: bin(sum),
      check: makeCheck(bin(sum)),
      solution: `<b>Решение.</b> Можно сложить «в столбик» в двоичной системе, а можно перевести в десятичную и вернуть обратно:<br>
<pre class="mono">${bin(a)}₂ = ${a}
${bin(b)}₂ = ${b}
${a} + ${b} = ${sum}
${sum} (10-я) = ${bin(sum)} (2-я)</pre>
Ответ: <b>${bin(sum)}</b>.`
    };
  },

  /* 1.6 найти основание системы счисления */
  () => {
    const base = rnd(4, 9);
    const k = rnd(2, 5);
    const m = rnd(1, base - 1);
    const value = k * base + m;
    return {
      topic: 'systems',
      sub: 'Поиск основания системы счисления',
      prompt: `В системе счисления с некоторым основанием число <b>${value}</b> записывается как <b>${k}${m}</b>.<br>Определите это основание.`,
      hint: 'Двузначная запись «' + k + m + '» в системе с основанием x равна ' + k + '·x + ' + m + '.',
      answer: String(base),
      check: makeCheck(base),
      solution: `<b>Решение.</b> Запись «${k}${m}» в системе с основанием x означает ${k}·x + ${m}.<br>
Составляем уравнение: ${k}·x + ${m} = ${value}<br>
${k}·x = ${value - m}, значит x = ${value - m} : ${k} = <b>${base}</b>.<br>
Проверка: цифра ${m} меньше основания ${base} — запись корректна.`
    };
  },

  /* 1.7 количество единиц в двоичной записи */
  () => {
    const n = rnd(60, 255);
    const b = bin(n);
    const ones = b.split('').filter(c => c === '1').length;
    return {
      topic: 'systems',
      sub: 'Двоичная запись числа',
      prompt: `Сколько <b>единиц</b> содержится в двоичной записи числа <b>${n}</b>?`,
      hint: 'Сначала переведите число в двоичную систему, затем посчитайте единицы.',
      answer: String(ones),
      check: makeCheck(ones),
      solution: `<b>Решение.</b> Переводим ${n} в двоичную систему: <b>${b}</b>.<br>
Считаем единицы: их <b>${ones}</b>.`
    };
  }
];

/* ============================================================
   2. КОДИРОВАНИЕ ИНФОРМАЦИИ
   ============================================================ */
const G_coding = [

  /* 2.1 объём текста: I = K · i */
  () => {
    const i = pick([5, 6, 7, 8]);
    const N = 2 ** i;
    const K = rnd(30, 400);
    const bits = K * i;
    const bytes = bits / 8;
    return {
      topic: 'coding',
      sub: 'Объём текста (I = K · i)',
      prompt: `Сообщение записано с помощью алфавита, содержащего <b>${N}</b> символов. Каждый символ кодируется одинаковым минимально возможным числом бит. Сообщение содержит <b>${K}</b> символов.<br>Определите информационный объём сообщения <b>в битах</b>.`,
      hint: 'Сначала найдите вес одного символа: 2^i = N. Затем умножьте на количество символов.',
      answer: String(bits),
      check: makeCheck(bits),
      solution: `<b>Решение.</b><br>
1) Вес одного символа: 2<sup>i</sup> = ${N}, значит i = ${i} бит.<br>
2) Объём: I = K · i = ${K} · ${i} = <b>${bits}</b> бит.<br>
${Number.isInteger(bytes) ? `Это же значение в байтах: ${bits} : 8 = ${bytes} байт.` : `В байтах: ${bits} : 8 = ${(bits / 8).toFixed(1)} байт.`}`
    };
  },

  /* 2.2 сколько символов в сообщении */
  () => {
    const i = pick([4, 5, 6, 7, 8]);
    const K = rnd(25, 300);
    const bits = K * i;
    return {
      topic: 'coding',
      sub: 'Количество символов по объёму',
      prompt: `Алфавит содержит <b>${2 ** i}</b> символов, каждый символ кодируется одинаковым числом бит. Информационный объём сообщения — <b>${bits}</b> бит.<br>Сколько символов содержит сообщение?`,
      hint: 'K = I : i, где i — вес одного символа.',
      answer: String(K),
      check: makeCheck(K),
      solution: `<b>Решение.</b><br>
1) 2<sup>i</sup> = ${2 ** i}, значит i = ${i} бит на символ.<br>
2) K = I : i = ${bits} : ${i} = <b>${K}</b> символов.`
    };
  },

  /* 2.3 мощность алфавита по объёму */
  () => {
    const i = pick([4, 5, 6, 7, 8]);
    const K = rnd(20, 200);
    const bits = K * i;
    return {
      topic: 'coding',
      sub: 'Мощность алфавита',
      prompt: `Сообщение из <b>${K}</b> символов имеет информационный объём <b>${bits}</b> бит. Все символы кодируются одинаковым числом бит.<br>Определите <b>мощность алфавита</b> (сколько разных символов в нём).`,
      hint: 'Сначала найдите вес одного символа: i = I : K. Потом мощность N = 2^i.',
      answer: String(2 ** i),
      check: makeCheck(2 ** i),
      solution: `<b>Решение.</b><br>
1) Вес одного символа: i = ${bits} : ${K} = ${i} бит.<br>
2) Мощность алфавита: N = 2<sup>${i}</sup> = <b>${2 ** i}</b> символов.`
    };
  },

  /* 2.4 объём растрового изображения */
  () => {
    const w = rnd(4, 18) * 16;
    const h = rnd(4, 14) * 16;
    const depth = pick([4, 8]);
    const colors = 2 ** depth;
    const bits = w * h * depth;
    const bytes = bits / 8;
    return {
      topic: 'coding',
      sub: 'Объём растрового изображения',
      prompt: `Рисунок размером <b>${w} × ${h}</b> пикселей сохранили в виде файла, в котором цвет каждого пикселя кодируется <b>${depth}</b> битами (${colors} цветов).<br>Определите размер файла <b>в байтах</b>.`,
      hint: 'Объём = ширина × высота × глубина цвета (в битах), затем переведите в байты.',
      answer: String(bytes),
      check: makeCheck(bytes),
      solution: `<b>Решение.</b><br>
1) Всего пикселей: ${w} · ${h} = ${w * h}.<br>
2) Объём в битах: ${w * h} · ${depth} = ${bits} бит.<br>
3) В байтах: ${bits} : 8 = <b>${bytes}</b> байт (это ${(bytes / 1024).toFixed(2).replace('.', ',')} Кбайт).`
    };
  },

  /* 2.5 время передачи файла */
  () => {
    const speed = pick([2048, 4096, 8192]);
    const divisor = 8192 / speed;        // чтобы объём в Кбайт получался целым
    let t;
    do { t = rnd(4, 48); } while (t % divisor !== 0);
    const kb = (t * speed) / 8192;
    return {
      topic: 'coding',
      sub: 'Скорость передачи данных',
      prompt: `Файл размером <b>${kb} Кбайт</b> передаётся по каналу со скоростью <b>${speed} бит/с</b>.<br>Сколько <b>секунд</b> займёт передача? (1 Кбайт = 1024 байта)`,
      hint: 'Переведите объём в биты: Кбайт → байты (×1024) → биты (×8). Затем разделите на скорость.',
      answer: String(t),
      check: makeCheck(t),
      solution: `<b>Решение.</b><br>
1) Объём в байтах: ${kb} · 1024 = ${kb * 1024} байт.<br>
2) Объём в битах: ${kb * 1024} · 8 = ${kb * 8192} бит.<br>
3) Время: ${kb * 8192} : ${speed} = <b>${t}</b> с.`
    };
  },

  /* 2.6 сравнение двух сообщений */
  () => {
    const i1 = pick([4, 5, 6, 8]);
    const i2 = pick([4, 5, 6, 8].filter(x => x !== i1));
    const K = rnd(60, 400);
    const b1 = K * i1, b2 = K * i2;
    const diff = Math.abs(b1 - b2);
    return {
      topic: 'coding',
      sub: 'Сравнение объёмов',
      prompt: `Один и тот же текст из <b>${K}</b> символов записали дважды: в первой кодировке вес символа — <b>${i1}</b> бит, во второй — <b>${i2}</b> бит.<br>На сколько <b>бит</b> отличаются объёмы этих двух файлов? (ответ — положительное число)`,
      hint: 'Разница объёмов = K · |i₁ − i₂|.',
      answer: String(diff),
      check: makeCheck(diff),
      solution: `<b>Решение.</b><br>
Объём первого: ${K} · ${i1} = ${b1} бит. Объём второго: ${K} · ${i2} = ${b2} бит.<br>
Разница: |${b1} − ${b2}| = <b>${diff}</b> бит.`
    };
  }
];

/* ============================================================
   3. ЛОГИЧЕСКИЕ ВЫРАЖЕНИЯ
   ============================================================ */
const LOGIC_TPL = [
  { t: () => '(A ∨ B) ∧ ¬C',            f: (a, b, c) => (a || b) && !c },
  { t: () => '¬A ∧ (B ∨ C)',            f: (a, b, c) => !a && (b || c) },
  { t: () => '¬(A ∧ B) ∨ C',            f: (a, b, c) => !(a && b) || c },
  { t: () => '(A → B) ∧ C',             f: (a, b, c) => (!a || b) && c },
  { t: () => '¬(A ∨ B) ∧ C',            f: (a, b, c) => !(a || b) && c },
  { t: () => '¬A ∨ ¬B ∨ C',             f: (a, b, c) => !a || !b || c },
  { t: () => '(A ∨ ¬B) ∧ (B ∨ C)',      f: (a, b, c) => (a || !b) && (b || c) },
  { t: () => 'A → (B ∧ C)',             f: (a, b, c) => !a || (b && c) },
  { t: () => '¬(A → B) ∨ C',            f: (a, b, c) => !(!a || b) || c },
  { t: () => '(A ∧ ¬B) ∨ (C ∧ ¬A)',     f: (a, b, c) => (a && !b) || (c && !a) }
];

const G_logic = [

  /* 3.1 вычислить значение выражения */
  () => {
    const tpl = pick(LOGIC_TPL);
    const A = rnd(0, 1), B = rnd(0, 1), C = rnd(0, 1);
    const val = tpl.f(A, B, C);
    const rows = [];
    const bool = v => (v ? 1 : 0);
    return {
      topic: 'logic',
      sub: 'Значение логического выражения',
      prompt: `Вычислите значение логического выражения при A&nbsp;=&nbsp;${A}, B&nbsp;=&nbsp;${B}, C&nbsp;=&nbsp;${C}:<br><br>
<b style="font-size:19px">${tpl.t()}</b><br><br>
В ответ запишите <b>1</b>, если выражение истинно, и <b>0</b>, если ложно.
<div class="hintline">Обозначения: ¬ — НЕ (инверсия), ∧ — И (конъюнкция), ∨ — ИЛИ (дизъюнкция), → — импликация (A → B ложно только при A = 1, B = 0).</div>`,
      hint: 'Подставьте значения и вычисляйте по действиям — от внутренних скобок к внешним.',
      answer: String(bool(val)),
      check: makeCheck(bool(val)),
      solution: `<b>Решение.</b> Подставляем A = ${A}, B = ${B}, C = ${C} и считаем по шагам:<br>
<pre class="mono">¬A = ${bool(!A)}   ¬B = ${bool(!B)}   ¬C = ${bool(!C)}
A ∧ B = ${bool(A && B)}   A ∨ B = ${bool(A || B)}
A → B = ${bool(!A || B)}</pre>
Выражение ${tpl.t()} принимает значение <b>${bool(val)}</b>.`
    };
  },

  /* 3.2 количество наборов, при которых выражение истинно */
  () => {
    const tpl = pick(LOGIC_TPL);
    const rows = [];
    let cnt = 0;
    for (let a = 0; a <= 1; a++)
      for (let b = 0; b <= 1; b++)
        for (let c = 0; c <= 1; c++) {
          const v = tpl.f(!!a, !!b, !!c);
          if (v) cnt++;
          rows.push(`${a} ${b} ${c} | ${v ? 1 : 0}`);
        }
    return {
      topic: 'logic',
      sub: 'Таблицы истинности',
      prompt: `Сколько существует различных наборов значений A, B, C, при которых логическое выражение<br><br>
<b style="font-size:19px">${tpl.t()}</b><br><br>истинно?`,
      hint: 'В таблице истинности для трёх переменных 8 строк. Можно построить её целиком или рассуждать по случаям.',
      answer: String(cnt),
      check: makeCheck(cnt),
      solution: `<b>Решение.</b> Строим таблицу истинности для всех 8 наборов:<br>
<pre class="mono">A B C | F
------+--
${rows.join('\n')}</pre>
Единиц в столбце F: <b>${cnt}</b> — столько наборов и дают истинное значение.`
    };
  },

  /* 3.3 найти наименьшее целое X */
  () => {
    const patterns = [
      () => { const A = rnd(6, 20), B = rnd(0, A - 3);
        return { text: `НЕ (X ≥ ${A}) И (X > ${B})`, f: x => x < A && x > B,
          why: `Условие «НЕ (X ≥ ${A})» означает X < ${A}. Вместе с X > ${B} получаем ${B} < X < ${A}, значит наименьшее целое — ${B + 1}.` }; },
      () => { const A = rnd(0, 12), B = A + rnd(2, 9);
        return { text: `(X > ${A}) И (X < ${B})`, f: x => x > A && x < B,
          why: `Получаем ${A} < X < ${B}, значит наименьшее целое — ${A + 1}.` }; },
      () => { const A = rnd(2, 15);
        return { text: `(X > ${A}) И (X кратно 2)`, f: x => x > A && x % 2 === 0,
          why: `Нужно чётное число, большее ${A}. Это ${A + (A % 2 === 0 ? 2 : 1)}.` }; },
      () => { const A = rnd(1, 10), B = A + rnd(3, 10);
        return { text: `(X ≥ ${A}) И (X < ${B}) И (X нечётное)`, f: x => x >= A && x < B && Math.abs(x % 2) === 1,
          why: `Нужно нечётное число в промежутке от ${A} до ${B - 1}. Наименьшее подходящее — ${(() => { for (let x = A; x < B; x++) if (Math.abs(x % 2) === 1) return x; })()}.` }; },
      () => { const A = rnd(3, 16);
        return { text: `(X > ${A}) И (X кратно 3)`, f: x => x > A && x % 3 === 0,
          why: `Нужно число, кратное 3 и большее ${A}. Это ${(() => { let x = A + 1; while (x % 3 !== 0) x++; return x; })()}.` }; },
      () => { const A = rnd(2, 12), B = A + rnd(4, 12);
        return { text: `НЕ (X < ${A}) И (X ≤ ${B})`, f: x => x >= A && x <= B,
          why: `«НЕ (X < ${A})» означает X ≥ ${A}. Вместе с X ≤ ${B} наименьшее целое — ${A}.` }; }
    ];
    const p = pick(patterns)();
    let ans = null;
    for (let x = -60; x <= 300; x++) { if (p.f(x)) { ans = x; break; } }
    if (ans === null) ans = 0;
    return {
      topic: 'logic',
      sub: 'Поиск значения переменной',
      prompt: `Для какого <b>наименьшего целого</b> числа X истинно высказывание:<br><br>
<b style="font-size:19px">${p.text}</b>`,
      hint: 'Перепишите каждое условие в виде простого неравенства и найдите пересечение.',
      answer: String(ans),
      check: makeCheck(ans),
      solution: `<b>Решение.</b> ${p.why}<br>Проверка: при X = ${ans} высказывание истинно, при X = ${ans - 1} — уже нет.<br>Ответ: <b>${ans}</b>.`
    };
  },

  /* 3.4 истинность высказывания для конкретного числа */
  () => {
    const X = rnd(5, 60);
    const T = X + pick([-8, -5, -3, 3, 5, 8]);
    const kind = pick(['a', 'b', 'c']);
    let text, val, why;
    if (kind === 'a') {
      text = `НЕ (X > ${T}) И (X чётное)`;
      val = !(X > T) && X % 2 === 0;
      why = `X > ${T} — это ${X > T ? 'истина' : 'ложь'}, значит «НЕ (X > ${T})» — ${!(X > T) ? 'истина' : 'ложь'}. X ${X % 2 === 0 ? 'чётное' : 'нечётное'}, поэтому второе условие — ${X % 2 === 0 ? 'истина' : 'ложь'}.`;
    } else if (kind === 'b') {
      text = `(X > ${T}) ИЛИ (X кратно 3)`;
      val = (X > T) || X % 3 === 0;
      why = `X > ${T} — ${X > T ? 'истина' : 'ложь'}; X ${X % 3 === 0 ? 'кратно' : 'не кратно'} 3. Для «ИЛИ» достаточно одного истинного условия.`;
    } else {
      text = `(X < ${T}) И НЕ (X кратно 2)`;
      val = (X < T) && X % 2 !== 0;
      why = `X < ${T} — ${X < T ? 'истина' : 'ложь'}; X ${X % 2 !== 0 ? 'нечётное' : 'чётное'}, значит «НЕ (X кратно 2)» — ${X % 2 !== 0 ? 'истина' : 'ложь'}. Для «И» нужны истинными оба условия.`;
    }
    return {
      topic: 'logic',
      sub: 'Истинность высказывания',
      prompt: `Для числа X = <b>${X}</b> определите истинность высказывания:<br><br>
<b style="font-size:19px">${text}</b><br><br>
Запишите <b>1</b>, если высказывание истинно, и <b>0</b>, если ложно.`,
      hint: 'Проверьте каждое простое условие отдельно, затем примените И / ИЛИ / НЕ.',
      answer: String(val ? 1 : 0),
      check: makeCheck(val ? 1 : 0),
      solution: `<b>Решение.</b> ${why}<br>Итог: высказывание <b>${val ? 'истинно' : 'ложно'}</b> → ответ <b>${val ? 1 : 0}</b>.`
    };
  }
];

/* ============================================================
   4. АЛГОРИТМЫ И ИСПОЛНИТЕЛИ
   ============================================================ */
const G_algo = [

  /* 4.1 линейный алгоритм с переменными */
  () => {
    const a0 = rnd(2, 12), b0 = rnd(2, 9);
    const variant = pick([1, 2]);
    if (variant === 1) {
      const a1 = a0 + b0 * 2;
      const b1 = a1 - b0;
      return {
        topic: 'algo',
        sub: 'Линейный алгоритм',
        prompt: `Дан алгоритм:<br><pre class="mono">a := ${a0}
b := ${b0}
a := a + b · 2
b := a − b</pre>Чему будет равно значение переменной <b>b</b> после его выполнения?`,
        hint: 'Выполняйте команды строго по порядку и после каждой записывайте новые значения переменных.',
        answer: String(b1),
        check: makeCheck(b1),
        solution: `<b>Решение.</b> Трассируем по шагам:<br>
<pre class="mono">a := ${a0}, b := ${b0}
a := ${a0} + ${b0}·2 = ${a1}
b := ${a1} − ${b0} = ${b1}</pre>
Ответ: <b>${b1}</b>.`
      };
    }
    const a1 = a0 * 3 - b0;
    const b1 = a1 + b0 * 2;
    const c1 = a1 + b1;
    return {
      topic: 'algo',
      sub: 'Линейный алгоритм',
      prompt: `Дан алгоритм:<br><pre class="mono">a := ${a0}
b := ${b0}
a := a · 3 − b
b := a + b · 2
c := a + b</pre>Чему будет равно значение переменной <b>c</b> после его выполнения?`,
      hint: 'Значения переменных меняются последовательно — используйте уже новое значение a на следующем шаге.',
      answer: String(c1),
      check: makeCheck(c1),
      solution: `<b>Решение.</b><br>
<pre class="mono">a := ${a0}, b := ${b0}
a := ${a0}·3 − ${b0} = ${a1}
b := ${a1} + ${b0}·2 = ${b1}
c := ${a1} + ${b1} = ${c1}</pre>
Ответ: <b>${c1}</b>.`
    };
  },

  /* 4.2 цикл с параметром */
  () => {
    const N = rnd(4, 12), K = rnd(2, 6);
    const s = K * N * (N + 1) / 2;
    return {
      topic: 'algo',
      sub: 'Цикл с параметром',
      prompt: `Определите значение переменной <b>s</b> после выполнения алгоритма:<br><pre class="mono">s := 0
нц для i от 1 до ${N}
  s := s + i · ${K}
кц</pre>`,
      hint: 'Выпишите слагаемые для i = 1, 2, … N и сложите их.',
      answer: String(s),
      check: makeCheck(s),
      solution: `<b>Решение.</b> Цикл выполняется ${N} раз, на каждом шаге к s прибавляется i · ${K}:<br>
<pre class="mono">s = ${Array.from({ length: N }, (_, i) => (i + 1) * K).join(' + ')} = ${s}</pre>
(то же самое по формуле суммы: ${K} · (1 + 2 + … + ${N}) = ${K} · ${N * (N + 1) / 2} = <b>${s}</b>).`
    };
  },

  /* 4.3 исполнитель с фиксированными командами */
  () => {
    const cmds = Array.from({ length: rnd(5, 7) }, () => rnd(1, 2));
    const plus = rnd(4, 7), minus = rnd(2, 4);
    let pos = 0;
    const trace = [`начало: 0`];
    cmds.forEach(c => {
      pos += c === 1 ? plus : -minus;
      trace.push(`${c === 1 ? `+${plus}` : `−${minus}`} → ${pos}`);
    });
    return {
      topic: 'algo',
      sub: 'Исполнитель и программа',
      prompt: `У исполнителя две команды:<br>
<b>1</b> — прибавь ${plus};<br>
<b>2</b> — вычти ${minus}.<br><br>
Исполнитель стоит в точке 0 и выполняет программу <b>${cmds.join('')}</b> (последовательно, слева направо).<br>
В какой точке он окажется?`,
      hint: 'Раскройте каждую цифру программы в команду и ведите счёт по шагам.',
      answer: String(pos),
      check: makeCheck(pos),
      solution: `<b>Решение.</b> Программа ${cmds.join('')} = ${cmds.map(c => (c === 1 ? `+${plus}` : `−${minus}`)).join(', ')}.<br>
<pre class="mono">${trace.join('\n')}</pre>
Ответ: <b>${pos}</b>.`
    };
  },

  /* 4.4 алгоритм с ветвлением */
  () => {
    const T = rnd(5, 30), X = T + pick([-12, -8, -5, -3, 2, 4, 7, 11]);
    const K = rnd(2, 4), D = rnd(3, 15);
    const Y = X > T ? X * K : X + D;
    return {
      topic: 'algo',
      sub: 'Ветвление',
      prompt: `Дан алгоритм:<br><pre class="mono">если X > ${T}
  то Y := X · ${K}
  иначе Y := X + ${D}
всё</pre>При X = <b>${X}</b> определите значение Y.`,
      hint: 'Сначала проверьте условие, затем выполните только одну из двух ветвей.',
      answer: String(Y),
      check: makeCheck(Y),
      solution: `<b>Решение.</b> Проверяем условие: ${X} > ${T} — ${X > T ? 'истина' : 'ложь'}.<br>
Значит выполняется ветвь «${X > T ? 'то' : 'иначе'}»: Y = ${X > T ? `${X} · ${K} = ${Y}` : `${X} + ${D} = ${Y}`}.<br>
Ответ: <b>${Y}</b>.`
    };
  },

  /* 4.5 цикл с предусловием (количество цифр) */
  () => {
    const N = rnd(120, 9999);
    let k = 0, n = N;
    const trace = [];
    while (n > 0) { trace.push(`${n} → ${Math.floor(n / 10)}`); n = Math.floor(n / 10); k++; }
    return {
      topic: 'algo',
      sub: 'Цикл с предусловием',
      prompt: `Определите значение переменной <b>k</b> после выполнения алгоритма:<br><pre class="mono">n := ${N}
k := 0
пока n > 0
  n := div(n, 10)
  k := k + 1
кц</pre><div class="hintline">div(a, b) — целая часть от деления a на b.</div>`,
      hint: 'Каждое выполнение тела цикла «отбрасывает» последнюю цифру числа. Посчитайте, сколько раз это произойдёт.',
      answer: String(k),
      check: makeCheck(k),
      solution: `<b>Решение.</b> Трассировка:<br><pre class="mono">${trace.join('\n')}</pre>
Цикл выполнился <b>${k}</b> раз — это количество цифр в числе ${N}.`
    };
  },

  /* 4.6 алгоритм Евклида */
  () => {
    const A = rnd(24, 120), B = rnd(12, 90);
    const gcd = (x, y) => (y === 0 ? x : gcd(y, x % y));
    const g = gcd(A, B);
    return {
      topic: 'algo',
      sub: 'Цикл с условием, трассировка',
      prompt: `Определите, что будет напечатано в результате работы алгоритма:<br><pre class="mono">a := ${A}
b := ${B}
пока a ≠ b
  если a > b
    то a := a − b
    иначе b := b − a
  всё
кц
вывод a</pre>`,
      hint: 'Повторяйте вычитание, пока числа не станут равными. Это алгоритм Евклида.',
      answer: String(g),
      check: makeCheck(g),
      solution: `<b>Решение.</b> Алгоритм вычитает меньшее из большего, пока числа не сравняются, — это нахождение наибольшего общего делителя.<br>
НОД(${A}, ${B}) = <b>${g}</b>. Именно это значение будет выведено.`
    };
  }
];

/* ============================================================
   Реестр генераторов
   ============================================================ */
const GENERATORS = { systems: G_systems, coding: G_coding, logic: G_logic, algo: G_algo };

function makeTask(topic) {
  if (topic === 'mix') {
    const keys = Object.keys(GENERATORS);
    topic = keys[Math.floor(Math.random() * keys.length)];
  }
  const pool = GENERATORS[topic];
  return pool[Math.floor(Math.random() * pool.length)]();
}

/* ============================================================
   Хранилище и статистика
   ============================================================ */
const STORE_KEY = 'oge_trainer_v1';
const emptyState = () => ({
  stats: {},      // topic -> {att, ok}
  subs: {},       // subtopic -> {att, ok, topic}
  history: [],    // последние ответы
  tests: []       // результаты мини-тестов
});
let S = emptyState();

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) S = Object.assign(emptyState(), JSON.parse(raw));
  } catch (e) { S = emptyState(); }
}
function saveState() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) {}
}
function registerAnswer(task, correct) {
  if (!S.stats[task.topic]) S.stats[task.topic] = { att: 0, ok: 0 };
  S.stats[task.topic].att++;
  if (correct) S.stats[task.topic].ok++;

  if (!S.subs[task.sub]) S.subs[task.sub] = { att: 0, ok: 0, topic: task.topic };
  S.subs[task.sub].att++;
  if (correct) S.subs[task.sub].ok++;

  S.history.push({ d: Date.now(), t: task.topic, s: task.sub, c: correct ? 1 : 0 });
  if (S.history.length > 500) S.history = S.history.slice(-500);
  saveState();
}
function totalStats() {
  let att = 0, ok = 0;
  Object.values(S.stats).forEach(v => { att += v.att; ok += v.ok; });
  return { att, ok, pct: att ? Math.round(ok / att * 100) : 0 };
}
function topicPct(topic) {
  const v = S.stats[topic];
  if (!v || !v.att) return null;
  return Math.round(v.ok / v.att * 100);
}
function recommendations() {
  const res = [];
  if (totalStats().att === 0) {
    return [{ topic: 'mix', level: 'idle', text: 'Статистики пока нет. Начните с тренировки по любой теме — после 5–10 заданий здесь появятся персональные рекомендации.' }];
  }
  Object.keys(GENERATORS).forEach(t => {
    const p = topicPct(t);
    if (p === null) res.push({ topic: t, level: 'idle', text: `Тема «${TOPICS[t].name}» ещё не проработана — начните с короткой тренировки.` });
    else if (p < 60) res.push({ topic: t, level: 'err', text: `«${TOPICS[t].name}»: ${p}% верных. Тема требует повторения — вернитесь к теории и разберите разборы решений.` });
    else if (p < 85) res.push({ topic: t, level: 'warn', text: `«${TOPICS[t].name}»: ${p}% верных. Основа есть, но нужна практика — решите ещё 5–7 заданий подряд.` });
    else res.push({ topic: t, level: 'ok', text: `«${TOPICS[t].name}»: ${p}% верных. Уверенный результат, поддерживайте уровень.` });
  });
  // самые слабые подтемы
  const weak = Object.entries(S.subs)
    .filter(([, v]) => v.att >= 2)
    .map(([k, v]) => ({ k, ...v, pct: Math.round(v.ok / v.att * 100) }))
    .sort((a, b) => a.pct - b.pct)
    .slice(0, 2);
  weak.forEach(w => {
    if (w.pct < 70) res.push({ topic: w.topic, level: w.pct < 50 ? 'err' : 'warn', text: `Слабое место внутри темы: «${w.k}» — ${w.pct}% верных из ${w.att} попыток.` });
  });
  return res;
}

/* ============================================================
   ИНТЕРФЕЙС
   ============================================================ */
const $ = id => document.getElementById(id);
const appEl = () => $('app');
const boolTxt = v => (v ? '1' : '0');

let VIEW = 'home';
let session = { topic: 'mix', task: null, total: 0, ok: 0, checked: false, lastInput: '' };
let test = { tasks: [], idx: 0, answers: [], active: false };
let lastResult = null;

function go(view) {
  VIEW = view;
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function render() {
  document.querySelectorAll('nav.tabs button').forEach(b => {
    const v = b.dataset.view;
    b.classList.toggle('active', v === VIEW || (VIEW === 'result' && v === 'test'));
  });
  const el = appEl();
  if (VIEW === 'home') renderHome(el);
  else if (VIEW === 'train') renderTrain(el);
  else if (VIEW === 'test') renderTest(el);
  else if (VIEW === 'result') renderResult(el);
  else if (VIEW === 'stats') renderStats(el);
}

/* ------------------ главная ------------------ */
function renderHome(el) {
  const t = totalStats();
  const topicDescr = {
    systems: 'Перевод между 2, 8, 10 и 16 системами, арифметика, поиск основания',
    coding: 'Объём текста и изображения, мощность алфавита, скорость передачи',
    logic: 'Значения выражений, таблицы истинности, поиск наименьшего X',
    algo: 'Линейные алгоритмы, циклы, исполнители, трассировка'
  };
  const cards = Object.entries(TOPICS).map(([key, v]) => {
    const p = topicPct(key);
    return `<button class="topic" data-topic="${key}">
      <span class="ico">${v.icon}</span>
      <b>${v.name}</b>
      <span>${topicDescr[key]}</span>
      <span class="acc">${p === null ? 'начать тренировку →' : `точность ${p}% →`}</span>
    </button>`;
  }).join('');

  el.innerHTML = `
  <section class="hero">
    <span class="tag">Тренажёр · ОГЭ по информатике</span>
    <h1>Каждый раз новое задание — и разбор каждого решения</h1>
    <p class="lead">Числа в заданиях генерируются заново, поэтому варианты невозможно заучить.
    После ответа тренажёр проверяет его, показывает пошаговое решение и запоминает,
    какие темы у вас проседают.</p>
    <div class="hero-actions">
      <button class="btn primary" id="start-mix">Начать тренировку</button>
      <button class="btn ghost" id="start-test">Мини-тест на 10 заданий</button>
      ${t.att ? `<button class="btn ghost" id="see-stats">Моя статистика · ${t.pct}% верных</button>` : ''}
    </div>
  </section>

  <h2 style="margin-top:34px">Выберите тему</h2>
  <div class="topic-grid">${cards}</div>

  <div class="card pad" style="margin-top:28px">
    <h3>Как устроен тренажёр</h3>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px;margin-top:6px">
      <div><b>1. Генератор</b><div class="muted" style="font-size:14px">Для каждой темы свой шаблон задания: подставляются случайные числа и собирается условие.</div></div>
      <div><b>2. Проверка</b><div class="muted" style="font-size:14px">Ответ сравнивается с эталоном, допускаются разные формы записи. Сразу показывается разбор.</div></div>
      <div><b>3. Статистика</b><div class="muted" style="font-size:14px">Каждый ответ попадает в личную статистику по темам и подтемам, на её основе строятся рекомендации.</div></div>
    </div>
  </div>`;

  el.querySelectorAll('.topic').forEach(b => b.onclick = () => startTrain(b.dataset.topic));
  $('start-mix').onclick = () => startTrain('mix');
  $('start-test').onclick = startTest;
  if ($('see-stats')) $('see-stats').onclick = () => go('stats');
}

/* ------------------ тренировка ------------------ */
function startTrain(topic) {
  session = { topic, task: makeTask(topic), total: 0, ok: 0, checked: false, lastInput: '' };
  go('train');
}

function topicLabel(topic) {
  return topic === 'mix' ? 'Все темы' : TOPICS[topic].name;
}

function renderTrain(el) {
  const s = session;
  const t = s.task;
  const checked = s.checked;

  el.innerHTML = `
  <section style="padding:26px 0 4px">
    <div class="task-head">
      <span class="chip live">${TOPICS[t.topic].icon} ${TOPICS[t.topic].name}</span>
      <span class="chip">${t.sub}</span>
      <span class="chip">верно ${s.ok} из ${s.total}</span>
      <button class="btn small ghost" id="to-home" style="margin-left:auto">Завершить</button>
    </div>

    <div class="card pad">
      <div class="task-text">${t.prompt}</div>
      <div class="answer-row">
        <input id="answer" type="text" autocomplete="off" spellcheck="false"
               placeholder="Введите ответ" value="${checked ? String(s.lastInput).replace(/"/g, '&quot;') : ''}"
               ${checked ? 'readonly' : ''}>
        <button class="btn ${checked ? 'ghost' : 'primary'}" id="btn-main">${checked ? 'Следующее задание →' : 'Проверить'}</button>
      </div>
      <div class="hintline" id="hintline">${checked ? '' : 'Подсказка: ' + t.hint}</div>
      <div id="feedback">${checked ? feedbackHTML(t) : ''}</div>
    </div>
  </section>`;

  const input = $('answer');
  if (!checked) input.focus();

  $('btn-main').onclick = () => (s.checked ? nextTask() : checkTrain());
  $('to-home').onclick = () => go('home');
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); $('btn-main').click(); }
  });
}

function feedbackHTML(t) {
  const ok = session.lastOk;
  return `<div class="feedback ${ok ? 'ok' : 'err'}">
    <div class="fb-title">${ok ? '✓ Верно' : '✗ Пока неверно'}</div>
    <div>Правильный ответ: <b class="mono">${t.answer}</b></div>
    <div class="solution">${t.solution}</div>
  </div>`;
}

function checkTrain() {
  const input = $('answer');
  const val = input.value;
  if (!String(val).trim()) {
    $('hintline').textContent = 'Сначала введите ответ — или посмотрите подсказку выше.';
    input.focus();
    return;
  }
  const ok = session.task.check(val);
  session.checked = true;
  session.lastOk = ok;
  session.lastInput = val;
  session.total++;
  if (ok) session.ok++;
  registerAnswer(session.task, ok);
  renderTrain(appEl());
}

function nextTask() {
  session.task = makeTask(session.topic);
  session.checked = false;
  session.lastInput = '';
  renderTrain(appEl());
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ------------------ мини-тест ------------------ */
function buildTestSet() {
  const topics = ['systems', 'coding', 'logic', 'algo'];
  const seen = new Set();
  const list = [];
  const add = t => {
    for (let k = 0; k < 12; k++) {
      const task = makeTask(t);
      if (!seen.has(task.prompt)) { seen.add(task.prompt); list.push(task); return; }
    }
    list.push(makeTask(t));
  };
  topics.forEach(t => { add(t); add(t); });
  add('mix'); add('mix');
  return shuffle(list);
}

function startTest() {
  test = { tasks: buildTestSet(), idx: 0, answers: [], active: true };
  go('test');
}

function renderTest(el) {
  const i = test.idx;
  const t = test.tasks[i];
  const pct = Math.round(i / test.tasks.length * 100);

  el.innerHTML = `
  <section style="padding:26px 0 4px">
    <div class="task-head">
      <span class="chip live">Мини-тест · ${i + 1} из ${test.tasks.length}</span>
      <span class="chip">${TOPICS[t.topic].name}</span>
      <button class="btn small ghost" id="quit" style="margin-left:auto">Прервать</button>
    </div>
    <div class="bar" style="margin-bottom:18px"><i style="width:${pct}%"></i></div>

    <div class="card pad">
      <div class="muted" style="font-size:13px;margin-bottom:4px">Задание ${i + 1}</div>
      <div class="task-text">${t.prompt}</div>
      <div class="answer-row">
        <input id="answer" type="text" autocomplete="off" spellcheck="false" placeholder="Введите ответ">
        <button class="btn primary" id="btn-main">${i === test.tasks.length - 1 ? 'Завершить тест' : 'Ответить →'}</button>
      </div>
      <div class="hintline">В режиме теста разбор не показывается — он будет доступен в итогах.</div>
    </div>
  </section>`;

  const input = $('answer');
  input.focus();
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); $('btn-main').click(); }
  });
  $('btn-main').onclick = answerTest;
  $('quit').onclick = () => { if (confirm('Прервать тест? Ответы не сохранятся.')) go('home'); };
}

function answerTest() {
  const input = $('answer');
  const val = input.value;
  if (!String(val).trim() && !confirm('Вы не ввели ответ. Перейти к следующему заданию без ответа?')) {
    input.focus();
    return;
  }
  const t = test.tasks[test.idx];
  const ok = t.check(val);
  test.answers.push({ task: t, given: val, ok });
  registerAnswer(t, ok);

  if (test.idx === test.tasks.length - 1) finishTest();
  else { test.idx++; renderTest(appEl()); window.scrollTo({ top: 0, behavior: 'smooth' }); }
}

function finishTest() {
  const score = test.answers.filter(a => a.ok).length;
  const byTopic = {};
  test.answers.forEach(a => {
    const k = a.task.topic;
    if (!byTopic[k]) byTopic[k] = { att: 0, ok: 0 };
    byTopic[k].att++;
    if (a.ok) byTopic[k].ok++;
  });
  lastResult = { score, total: test.tasks.length, byTopic, answers: test.answers };
  S.tests.push({ d: Date.now(), score, total: test.tasks.length });
  if (S.tests.length > 50) S.tests = S.tests.slice(-50);
  saveState();
  test.active = false;
  go('result');
}

function ringHTML(pct, label) {
  const C = 2 * Math.PI * 54;
  const off = C * (1 - pct / 100);
  const color = pct >= 85 ? '#0f9d76' : pct >= 60 ? '#f59e0b' : '#e04747';
  return `<div class="ring">
    <svg width="132" height="132" viewBox="0 0 132 132">
      <circle cx="66" cy="66" r="54" fill="none" stroke="#eceef6" stroke-width="12"/>
      <circle cx="66" cy="66" r="54" fill="none" stroke="${color}" stroke-width="12"
              stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"/>
    </svg>
    <div class="center"><div><b>${pct}%</b><small>${label}</small></div></div>
  </div>`;
}

function renderResult(el) {
  const r = lastResult;
  const pct = Math.round(r.score / r.total * 100);
  const rows = Object.entries(r.byTopic).map(([k, v]) => {
    const p = Math.round(v.ok / v.att * 100);
    const cls = p >= 85 ? 'ok' : p >= 60 ? 'warn' : 'err';
    return `<tr><td>${TOPICS[k].icon} ${TOPICS[k].name}</td><td>${v.att}</td><td>${v.ok}</td>
      <td><span class="pill ${cls}">${p}%</span></td></tr>`;
  }).join('');

  const mistakes = r.answers.filter(a => !a.ok);
  const mistakesHTML = mistakes.length ? mistakes.map((a, i) => `
    <div class="mistake">
      <div class="q">${i + 1}. ${a.task.prompt}</div>
      <div class="a">Ваш ответ: <b>${a.given ? a.given : '— (пропущено)'}</b> · Правильный: <b class="mono">${a.task.answer}</b></div>
      <div class="solution">${a.task.solution}</div>
    </div>`).join('') : '<p class="muted">Ошибок нет — отличный результат.</p>';

  el.innerHTML = `
  <section style="padding:26px 0 4px">
    <div class="card pad">
      <div class="result-hero">
        ${ringHTML(pct, 'верных')}
        <div style="flex:1 1 260px">
          <span class="tag">Итог мини-теста</span>
          <h1 style="margin:8px 0 6px">${r.score} из ${r.total} баллов</h1>
          <p class="muted" style="margin:0">${pct >= 85 ? 'Уровень уверенный — можно переходить к полным вариантам ОГЭ.' : pct >= 60 ? 'Есть база, но часть тем нужно закрепить. Смотрите разборы ошибок ниже.' : 'Пока тяжело: начните с тренировки по темам, где ошибок больше всего.'}</p>
        </div>
      </div>
      <table class="tbl" style="margin-top:14px">
        <thead><tr><th>Тема</th><th>Заданий</th><th>Верно</th><th>Результат</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="hero-actions">
        <button class="btn primary" id="again">Пройти ещё раз</button>
        <button class="btn ghost" id="to-stats">Статистика и рекомендации</button>
        <button class="btn ghost" id="to-home2">На главную</button>
      </div>
    </div>

    <h2 style="margin-top:30px">Разбор ошибок</h2>
    ${mistakesHTML}
  </section>`;

  $('again').onclick = startTest;
  $('to-stats').onclick = () => go('stats');
  $('to-home2').onclick = () => go('home');
}

/* ------------------ статистика ------------------ */
function renderStats(el) {
  const t = totalStats();
  const rows = Object.entries(TOPICS).map(([key, v]) => {
    const st = S.stats[key];
    const p = topicPct(key);
    const cls = p === null ? 'idle' : p >= 85 ? 'ok' : p >= 60 ? 'warn' : 'err';
    const label = p === null ? 'нет данных' : p >= 85 ? 'хорошо' : p >= 60 ? 'закрепить' : 'повторить';
    return `<tr>
      <td><b>${v.icon} ${v.name}</b></td>
      <td>${st ? st.att : 0}</td>
      <td>${st ? st.ok : 0}</td>
      <td><div class="meter"><div class="bar ${cls === 'idle' ? '' : cls}"><i style="width:${p === null ? 0 : p}%"></i></div><span>${p === null ? '—' : p + '%'}</span></div></td>
      <td><span class="pill ${cls}">${label}</span></td>
    </tr>`;
  }).join('');

  const subs = Object.entries(S.subs)
    .map(([k, v]) => ({ k, ...v, pct: Math.round(v.ok / v.att * 100) }))
    .sort((a, b) => a.pct - b.pct)
    .slice(0, 6)
    .map(s => `<div style="display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid #f1f2f8;font-size:14px">
        <span>${s.k}</span>
        <span class="muted" style="white-space:nowrap">${s.ok}/${s.att} · <b style="color:${s.pct >= 70 ? 'var(--ok)' : s.pct >= 45 ? 'var(--warn)' : 'var(--err)'}">${s.pct}%</b></span>
      </div>`).join('') || '<p class="muted" style="font-size:14px">Пока нет данных — решите несколько заданий.</p>';

  const recs = recommendations().map((r, i) => `<li><span class="num">${i + 1}</span><span>${r.text}</span></li>`).join('');
  const testsCount = S.tests.length;
  const bestScore = testsCount ? Math.max(...S.tests.map(x => Math.round(x.score / x.total * 100))) : 0;

  el.innerHTML = `
  <section style="padding:26px 0 4px">
    <h1 style="font-size:28px">Статистика и рекомендации</h1>
    <p class="muted" style="margin-top:-4px">Данные хранятся только в этом браузере и не отправляются на сервер.</p>

    <div class="stat-cards">
      <div class="stat"><div class="v">${t.att}</div><div class="k">всего ответов</div></div>
      <div class="stat"><div class="v">${t.ok}</div><div class="k">верных</div></div>
      <div class="stat"><div class="v">${t.pct}%</div><div class="k">точность</div></div>
      <div class="stat"><div class="v">${testsCount}</div><div class="k">мини-тестов${testsCount ? ` · лучший ${bestScore}%` : ''}</div></div>
    </div>

    <div class="card pad">
      <h2>По темам</h2>
      <table class="tbl stats-table">
        <thead><tr><th>Тема</th><th>Заданий</th><th>Верно</th><th>Точность</th><th>Статус</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>

    <div class="card pad" style="margin-top:16px">
      <h2>Что повторить</h2>
      <ul class="rec-list">${recs}</ul>
    </div>

    <div class="card pad" style="margin-top:16px">
      <h2>Подтемы с наибольшим числом ошибок</h2>
      ${subs}
    </div>

    <div class="hero-actions" style="margin-top:18px">
      <button class="btn primary" id="train-weak">Тренировать слабую тему</button>
      <button class="btn ghost" id="export">Скачать результаты (JSON)</button>
      <button class="btn ghost" id="reset">Сбросить статистику</button>
    </div>
  </section>`;

  $('train-weak').onclick = () => {
    const weakest = Object.keys(TOPICS)
      .map(k => ({ k, p: topicPct(k) }))
      .sort((a, b) => (a.p === null ? -1 : a.p) - (b.p === null ? -1 : b.p))[0];
    startTrain(weakest.p === null ? 'mix' : weakest.k);
  };
  $('export').onclick = exportStats;
  $('reset').onclick = () => {
    if (confirm('Удалить всю статистику? Действие необратимо.')) {
      S = emptyState();
      saveState();
      render();
    }
  };
}

function exportStats() {
  const summary = {
    date: new Date().toISOString().slice(0, 10),
    total: totalStats(),
    byTopic: Object.fromEntries(Object.keys(TOPICS).map(k => [k, { attempts: (S.stats[k] || {}).att || 0, correct: (S.stats[k] || {}).ok || 0, percent: topicPct(k) }])),
    bySubtopic: S.subs,
    tests: S.tests
  };
  const blob = new Blob([JSON.stringify(summary, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `oge-trainer-results-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

/* ------------------ запуск ------------------ */
function init() {
  loadState();
  document.querySelectorAll('nav.tabs button').forEach(b => {
    b.onclick = () => {
      const v = b.dataset.view;
      if (v === 'train') {
        if (!session.task) session = { topic: 'mix', task: makeTask('mix'), total: 0, ok: 0, checked: false, lastInput: '' };
        go('train');
      } else if (v === 'test') {
        if (lastResult && !test.active && test.answers.length) go('result');
        else startTest();
      } else go(v);
    };
  });
  render();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}
if (typeof module !== 'undefined') module.exports = { GENERATORS, TOPICS, makeTask, makeCheck };
