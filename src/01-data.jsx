/* ============================================================
   01-data.jsx — данные и математика тренажёра
   Логика генераторов перенесена из _legacy/app.js без изменения
   результатов: те же диапазоны, те же формулы, те же ответы.
   Изменена только разметка условий: убраны <div>, class и style,
   формулы помечены <span class="fx">, блоки кода — <pre>.
   ============================================================ */

const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const DIG = '0123456789ABCDEF';
const SUBS = '₀₁₂₃₄₅₆₇₈₉';
const sub = (n) => String(n).split('').map((d) => SUBS[+d]).join('');
const toBase = (n, b) => n.toString(b).toUpperCase();
const bin = (n) => n.toString(2);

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

/* проверка ответа: числа сравниваем численно, остальное — как строку.
   Перенесено из legacy дословно: разные формы записи принимаются. */
function makeCheck(answer) {
  const canon = String(answer).toLowerCase().replace(/\s+/g, '').replace(/,/g, '.');
  const isNum = /^-?\d+(\.\d+)?$/.test(canon);
  return (input) => {
    let s = String(input).trim().toLowerCase().replace(/\s+/g, '').replace(/,/g, '.');
    if (!s) return false;
    s = s.replace(/\.$/, '');
    s = s.replace(/[₀-₉]/g, (ch) => String(SUBS.indexOf(ch)));
    s = s.replace(/[^0-9a-z.\-]/g, '');
    if (!s) return false;
    if (isNum && /^-?\d+(\.\d+)?$/.test(s)) {
      return Math.abs(parseFloat(s) - parseFloat(canon)) < 1e-9;
    }
    return s === canon;
  };
}

/* ---------------- темы ---------------- */
const TOPICS = {
  systems: {
    name: 'Системы счисления',
    short: 'Системы',
    icon: 'systems',
    blurb: 'Перевод, арифметика, основание',
  },
  coding: {
    name: 'Кодирование',
    short: 'Кодирование',
    icon: 'coding',
    blurb: 'Объём, алфавит, скорость',
  },
  logic: {
    name: 'Логика',
    short: 'Логика',
    icon: 'logic',
    blurb: 'Выражения, таблицы, X',
  },
  algo: {
    name: 'Алгоритмы',
    short: 'Алгоритмы',
    icon: 'algo',
    blurb: 'Ветвление, циклы, трассировка',
  },
};
const TOPIC_ORDER = ['systems', 'coding', 'logic', 'algo'];

/* ============================================================
   1. СИСТЕМЫ СЧИСЛЕНИЯ (7 генераторов)
   ============================================================ */
const G_systems = [
  /* 1.1 десятичная → двоичная */
  () => {
    const n = rnd(37, 254);
    const rows = divChain(n, 2);
    const ans = bin(n);
    const chain = rows.map(([c, q, r]) => `${c} : 2 = ${q}, остаток ${r}`).join('\n');
    const rev = rows.map((r) => r[2]).reverse();
    return {
      topic: 'systems',
      sub: 'Перевод из десятичной в двоичную',
      prompt: `Переведите число <b>${n}</b> из десятичной системы в двоичную.<br>В ответ — только последовательность цифр.`,
      hint: 'Делите число на 2 столбиком, остатки читайте снизу вверх.',
      answer: ans,
      check: makeCheck(ans),
      solution: `Делим ${n} на 2 и запоминаем остатки:<br><pre>${chain}</pre>Остатки выписываем снизу вверх: <b>${rev.join('')}</b>.<br>Проверка: ${rev.map((d, i) => `${d}·2<sup>${rev.length - 1 - i}</sup>`).join(' + ')} = ${n}.`,
    };
  },

  /* 1.2 десятичная → восьмеричная / шестнадцатеричная */
  () => {
    const base = pick([8, 16]);
    const n = base === 8 ? rnd(70, 900) : rnd(90, 1200);
    const rows = divChain(n, base);
    const ans = toBase(n, base);
    const chain = rows.map(([c, q, r]) => `${c} : ${base} = ${q}, остаток ${DIG[r]}`).join('\n');
    const rev = rows.map((r) => DIG[r[2]]).reverse();
    const names = base === 8 ? 'восьмеричную' : 'шестнадцатеричную';
    return {
      topic: 'systems',
      sub: `Перевод из десятичной в ${names}`,
      prompt: `Переведите число <b>${n}</b> из десятичной системы в <b>${names}</b>.<br>В ответ — только цифры, буквы A–F заглавные.`,
      hint: `Делите на ${base} и читайте остатки снизу вверх.`,
      answer: ans,
      check: makeCheck(ans),
      solution: `Делим ${n} на ${base}:<br><pre>${chain}</pre>Читаем остатки снизу вверх: <b>${rev.join('')}</b>${base === 16 ? ' (остатки 10–15 заменяем на A–F)' : ''}.`,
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
      prompt: `Переведите число <b>${digits}${sub(base)}</b> в десятичную систему.<br>В ответ запишите число.`,
      hint: 'Раскладывайте по разрядам: цифра × основание в степени номера разряда.',
      answer: String(value),
      check: makeCheck(value),
      solution: `Раскладываем по разрядам:<br><pre>${parts.join(' + ')}</pre>Сумма: <b>${value}</b>.`,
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
      prompt: `Даны четыре числа:<br>${list.replace(/ — \d+/g, '')}<br><br>Найдите <b>${need}</b> и запишите его <b>в десятичной системе</b>.`,
      hint: 'Переведите все числа в десятичную и сравните.',
      answer: String(target.v),
      check: makeCheck(target.v),
      solution: `Переводим все числа в десятичную систему:<br><pre>${items.map((it, i) => `${'АБВГ'[i]}) ${it.show} → ${it.v}`).join('\n')}</pre>${need === 'наибольшее' ? 'Наибольшим' : 'Наименьшим'} является <b>${target.v}</b>.`,
    };
  },

  /* 1.5 сложение в двоичной системе */
  () => {
    const a = rnd(5, 45), b = rnd(5, 45);
    const sum = a + b;
    return {
      topic: 'systems',
      sub: 'Арифметика в двоичной системе',
      prompt: `Выполните сложение: <b>${bin(a)}${sub(2)} + ${bin(b)}${sub(2)}</b>.<br>Ответ — в двоичной системе, только цифры.`,
      hint: '1 + 1 = 10₂: в разряд пишем 0 и переносим 1 в следующий.',
      answer: bin(sum),
      check: makeCheck(bin(sum)),
      solution: `Можно сложить в столбик, а можно перевести в десятичную и вернуть обратно:<br><pre>${bin(a)}₂ = ${a}\n${bin(b)}₂ = ${b}\n${a} + ${b} = ${sum}\n${sum} (10-я) = ${bin(sum)} (2-я)</pre>Ответ: <b>${bin(sum)}</b>.`,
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
      prompt: `В системе с некоторым основанием число <b>${value}</b> записывается как <b>${k}${m}</b>.<br>Определите основание.`,
      hint: `Двузначная запись «${k}${m}» в системе с основанием x равна ${k}·x + ${m}.`,
      answer: String(base),
      check: makeCheck(base),
      solution: `Запись «${k}${m}» в системе с основанием x означает ${k}·x + ${m}.<br>Уравнение: ${k}·x + ${m} = ${value}<br>${k}·x = ${value - m}, значит x = ${value - m} : ${k} = <b>${base}</b>.<br>Проверка: цифра ${m} меньше основания ${base} — запись корректна.`,
    };
  },

  /* 1.7 количество единиц в двоичной записи */
  () => {
    const n = rnd(60, 255);
    const b = bin(n);
    const ones = b.split('').filter((c) => c === '1').length;
    return {
      topic: 'systems',
      sub: 'Двоичная запись числа',
      prompt: `Сколько <b>единиц</b> содержится в двоичной записи числа <b>${n}</b>?`,
      hint: 'Сначала переведите число в двоичную, затем посчитайте единицы.',
      answer: String(ones),
      check: makeCheck(ones),
      solution: `Переводим ${n} в двоичную: <b>${b}</b>.<br>Единиц — <b>${ones}</b>.`,
    };
  },
];

/* ============================================================
   2. КОДИРОВАНИЕ ИНФОРМАЦИИ (6 генераторов)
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
      prompt: `Алфавит содержит <b>${N}</b> символов, каждый кодируется минимально возможным одинаковым числом бит. Сообщение — <b>${K}</b> символов.<br>Найдите объём <b>в битах</b>.`,
      hint: 'Сначала вес символа: 2^i = N. Затем умножьте на число символов.',
      answer: String(bits),
      check: makeCheck(bits),
      solution: `1) Вес символа: 2<sup>i</sup> = ${N}, значит i = ${i} бит.<br>2) Объём: I = K · i = ${K} · ${i} = <b>${bits}</b> бит.<br>${Number.isInteger(bytes) ? `В байтах: ${bits} : 8 = ${bytes}.` : `В байтах: ${bits} : 8 = ${(bits / 8).toFixed(1)}.`}`,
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
      prompt: `Алфавит содержит <b>${2 ** i}</b> символов, вес символа одинаковый. Объём сообщения — <b>${bits}</b> бит.<br>Сколько символов в сообщении?`,
      hint: 'K = I : i, где i — вес одного символа.',
      answer: String(K),
      check: makeCheck(K),
      solution: `1) 2<sup>i</sup> = ${2 ** i}, значит i = ${i} бит на символ.<br>2) K = I : i = ${bits} : ${i} = <b>${K}</b> символов.`,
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
      prompt: `Сообщение из <b>${K}</b> символов имеет объём <b>${bits}</b> бит. Вес символов одинаковый.<br>Определите <b>мощность алфавита</b>.`,
      hint: 'Вес символа i = I : K, мощность N = 2^i.',
      answer: String(2 ** i),
      check: makeCheck(2 ** i),
      solution: `1) Вес символа: i = ${bits} : ${K} = ${i} бит.<br>2) Мощность: N = 2<sup>${i}</sup> = <b>${2 ** i}</b> символов.`,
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
      prompt: `Рисунок <b>${w} × ${h}</b> пикселей, цвет пикселя — <b>${depth}</b> бита (${colors} цветов).<br>Определите размер файла <b>в байтах</b>.`,
      hint: 'Ширина × высота × глубина цвета, затем переведите в байты.',
      answer: String(bytes),
      check: makeCheck(bytes),
      solution: `1) Пикселей: ${w} · ${h} = ${w * h}.<br>2) Объём в битах: ${w * h} · ${depth} = ${bits}.<br>3) В байтах: ${bits} : 8 = <b>${bytes}</b> (это ${(bytes / 1024).toFixed(2).replace('.', ',')} Кбайт).`,
    };
  },

  /* 2.5 время передачи файла */
  () => {
    const speed = pick([2048, 4096, 8192]);
    const divisor = 8192 / speed;
    let t;
    do { t = rnd(4, 48); } while (t % divisor !== 0);
    const kb = (t * speed) / 8192;
    return {
      topic: 'coding',
      sub: 'Скорость передачи данных',
      prompt: `Файл <b>${kb} Кбайт</b> передаётся по каналу <b>${speed} бит/с</b>.<br>Сколько <b>секунд</b> займёт передача? 1 Кбайт = 1024 байта.`,
      hint: 'Кбайт → байты (×1024) → биты (×8), затем разделите на скорость.',
      answer: String(t),
      check: makeCheck(t),
      solution: `1) В байтах: ${kb} · 1024 = ${kb * 1024}.<br>2) В битах: ${kb * 1024} · 8 = ${kb * 8192}.<br>3) Время: ${kb * 8192} : ${speed} = <b>${t}</b> с.`,
    };
  },

  /* 2.6 сравнение двух сообщений */
  () => {
    const i1 = pick([4, 5, 6, 8]);
    const i2 = pick([4, 5, 6, 8].filter((x) => x !== i1));
    const K = rnd(60, 400);
    const b1 = K * i1, b2 = K * i2;
    const diff = Math.abs(b1 - b2);
    return {
      topic: 'coding',
      sub: 'Сравнение объёмов',
      prompt: `Текст из <b>${K}</b> символов записали дважды: вес символа <b>${i1}</b> бит и <b>${i2}</b> бита.<br>На сколько <b>бит</b> отличаются объёмы? Ответ — положительное число.`,
      hint: 'Разница объёмов = K · |i₁ − i₂|.',
      answer: String(diff),
      check: makeCheck(diff),
      solution: `Первый: ${K} · ${i1} = ${b1} бит. Второй: ${K} · ${i2} = ${b2} бит.<br>Разница: |${b1} − ${b2}| = <b>${diff}</b> бит.`,
    };
  },
];

/* ============================================================
   3. ЛОГИЧЕСКИЕ ВЫРАЖЕНИЯ (4 генератора)
   ============================================================ */
const LOGIC_TPL = [
  { t: () => '(A ∨ B) ∧ ¬C', f: (a, b, c) => (a || b) && !c },
  { t: () => '¬A ∧ (B ∨ C)', f: (a, b, c) => !a && (b || c) },
  { t: () => '¬(A ∧ B) ∨ C', f: (a, b, c) => !(a && b) || c },
  { t: () => '(A → B) ∧ C', f: (a, b, c) => (!a || b) && c },
  { t: () => '¬(A ∨ B) ∧ C', f: (a, b, c) => !(a || b) && c },
  { t: () => '¬A ∨ ¬B ∨ C', f: (a, b, c) => !a || !b || c },
  { t: () => '(A ∨ ¬B) ∧ (B ∨ C)', f: (a, b, c) => (a || !b) && (b || c) },
  { t: () => 'A → (B ∧ C)', f: (a, b, c) => !a || (b && c) },
  { t: () => '¬(A → B) ∨ C', f: (a, b, c) => !(!a || b) || c },
  { t: () => '(A ∧ ¬B) ∨ (C ∧ ¬A)', f: (a, b, c) => (a && !b) || (c && !a) },
];

const G_logic = [
  /* 3.1 вычислить значение выражения */
  () => {
    const tpl = pick(LOGIC_TPL);
    const A = rnd(0, 1), B = rnd(0, 1), C = rnd(0, 1);
    const val = tpl.f(A, B, C);
    const bool = (v) => (v ? 1 : 0);
    return {
      topic: 'logic',
      sub: 'Значение логического выражения',
      prompt: `Вычислите выражение при A = ${A}, B = ${B}, C = ${C}:<br><span class="fx">${tpl.t()}</span>Ответ — <b>1</b>, если истинно, и <b>0</b>, если ложно.<br><span class="note">¬ — НЕ, ∧ — И, ∨ — ИЛИ, → — импликация.</span>`,
      hint: 'Подставьте значения и вычисляйте по действиям — от скобок к внешним связкам.',
      answer: String(bool(val)),
      check: makeCheck(bool(val)),
      solution: `Подставляем A = ${A}, B = ${B}, C = ${C} и считаем по шагам:<br><pre>¬A = ${bool(!A)}   ¬B = ${bool(!B)}   ¬C = ${bool(!C)}\nA ∧ B = ${bool(A && B)}   A ∨ B = ${bool(A || B)}\nA → B = ${bool(!A || B)}</pre>Выражение ${tpl.t()} принимает значение <b>${bool(val)}</b>.`,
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
      prompt: `Сколько наборов A, B, C дают истину в выражении<br><span class="fx">${tpl.t()}</span>`,
      hint: 'В таблице для трёх переменных 8 строк. Можно рассуждать по случаям.',
      answer: String(cnt),
      check: makeCheck(cnt),
      solution: `Строим таблицу истинности:<br><pre>A B C | F\n------+--\n${rows.join('\n')}</pre>Единиц в столбце F: <b>${cnt}</b>.`,
    };
  },

  /* 3.3 найти наименьшее целое X */
  () => {
    const patterns = [
      () => { const A = rnd(6, 20), B = rnd(0, A - 3);
        return { text: `НЕ (X ≥ ${A}) И (X > ${B})`, f: (x) => x < A && x > B,
          why: `«НЕ (X ≥ ${A})» означает X < ${A}. Вместе с X > ${B} получаем ${B} < X < ${A}, значит наименьшее целое — ${B + 1}.` }; },
      () => { const A = rnd(0, 12), B = A + rnd(2, 9);
        return { text: `(X > ${A}) И (X < ${B})`, f: (x) => x > A && x < B,
          why: `Получаем ${A} < X < ${B}, значит наименьшее целое — ${A + 1}.` }; },
      () => { const A = rnd(2, 15);
        return { text: `(X > ${A}) И (X кратно 2)`, f: (x) => x > A && x % 2 === 0,
          why: `Нужно чётное число, большее ${A}. Это ${A + (A % 2 === 0 ? 2 : 1)}.` }; },
      () => { const A = rnd(1, 10), B = A + rnd(3, 10);
        return { text: `(X ≥ ${A}) И (X < ${B}) И (X нечётное)`, f: (x) => x >= A && x < B && Math.abs(x % 2) === 1,
          why: `Нужно нечётное число в промежутке от ${A} до ${B - 1}. Наименьшее подходящее — ${(() => { for (let x = A; x < B; x++) if (Math.abs(x % 2) === 1) return x; })()}.` }; },
      () => { const A = rnd(3, 16);
        return { text: `(X > ${A}) И (X кратно 3)`, f: (x) => x > A && x % 3 === 0,
          why: `Нужно число, кратное 3 и большее ${A}. Это ${(() => { let x = A + 1; while (x % 3 !== 0) x++; return x; })()}.` }; },
      () => { const A = rnd(2, 12), B = A + rnd(4, 12);
        return { text: `НЕ (X < ${A}) И (X ≤ ${B})`, f: (x) => x >= A && x <= B,
          why: `«НЕ (X < ${A})» означает X ≥ ${A}. Вместе с X ≤ ${B} наименьшее целое — ${A}.` }; },
    ];
    const p = pick(patterns)();
    let ans = null;
    for (let x = -60; x <= 300; x++) { if (p.f(x)) { ans = x; break; } }
    if (ans === null) ans = 0;
    return {
      topic: 'logic',
      sub: 'Поиск значения переменной',
      prompt: `Для какого <b>наименьшего целого</b> X истинно высказывание<br><span class="fx">${p.text}</span>`,
      hint: 'Перепишите каждое условие простым неравенством и найдите пересечение.',
      answer: String(ans),
      check: makeCheck(ans),
      solution: `${p.why}<br>Проверка: при X = ${ans} истинно, при X = ${ans - 1} — уже нет.<br>Ответ: <b>${ans}</b>.`,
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
      why = `X > ${T} — ${X > T ? 'истина' : 'ложь'}, значит «НЕ (X > ${T})» — ${!(X > T) ? 'истина' : 'ложь'}. X ${X % 2 === 0 ? 'чётное' : 'нечётное'}, второе условие — ${X % 2 === 0 ? 'истина' : 'ложь'}.`;
    } else if (kind === 'b') {
      text = `(X > ${T}) ИЛИ (X кратно 3)`;
      val = (X > T) || X % 3 === 0;
      why = `X > ${T} — ${X > T ? 'истина' : 'ложь'}; X ${X % 3 === 0 ? 'кратно' : 'не кратно'} 3. Для «ИЛИ» достаточно одного истинного условия.`;
    } else {
      text = `(X < ${T}) И НЕ (X кратно 2)`;
      val = (X < T) && X % 2 !== 0;
      why = `X < ${T} — ${X < T ? 'истина' : 'ложь'}; X ${X % 2 !== 0 ? 'нечётное' : 'чётное'}, значит «НЕ (X кратно 2)» — ${X % 2 !== 0 ? 'истина' : 'ложь'}. Для «И» нужны оба условия.`;
    }
    return {
      topic: 'logic',
      sub: 'Истинность высказывания',
      prompt: `Для X = <b>${X}</b> определите истинность высказывания<br><span class="fx">${text}</span>Ответ — <b>1</b>, если истинно, и <b>0</b>, если ложно.`,
      hint: 'Проверьте каждое простое условие, затем примените И / ИЛИ / НЕ.',
      answer: String(val ? 1 : 0),
      check: makeCheck(val ? 1 : 0),
      solution: `${why}<br>Итог: высказывание <b>${val ? 'истинно' : 'ложно'}</b> → ответ <b>${val ? 1 : 0}</b>.`,
    };
  },
];

/* ============================================================
   4. АЛГОРИТМЫ И ИСПОЛНИТЕЛИ (6 генераторов)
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
        prompt: `Дан алгоритм:<pre>a := ${a0}\nb := ${b0}\na := a + b · 2\nb := a − b</pre>Чему равно <b>b</b> после выполнения?`,
        hint: 'Выполняйте команды по порядку и записывайте новые значения.',
        answer: String(b1),
        check: makeCheck(b1),
        solution: `Трассируем:<br><pre>a := ${a0}, b := ${b0}\na := ${a0} + ${b0}·2 = ${a1}\nb := ${a1} − ${b0} = ${b1}</pre>Ответ: <b>${b1}</b>.`,
      };
    }
    const a1 = a0 * 3 - b0;
    const b1 = a1 + b0 * 2;
    const c1 = a1 + b1;
    return {
      topic: 'algo',
      sub: 'Линейный алгоритм',
      prompt: `Дан алгоритм:<pre>a := ${a0}\nb := ${b0}\na := a · 3 − b\nb := a + b · 2\nc := a + b</pre>Чему равно <b>c</b> после выполнения?`,
      hint: 'На следующем шаге используйте уже новое значение a.',
      answer: String(c1),
      check: makeCheck(c1),
      solution: `Трассируем:<br><pre>a := ${a0}, b := ${b0}\na := ${a0}·3 − ${b0} = ${a1}\nb := ${a1} + ${b0}·2 = ${b1}\nc := ${a1} + ${b1} = ${c1}</pre>Ответ: <b>${c1}</b>.`,
    };
  },

  /* 4.2 цикл с параметром */
  () => {
    const N = rnd(4, 12), K = rnd(2, 6);
    const s = K * N * (N + 1) / 2;
    return {
      topic: 'algo',
      sub: 'Цикл с параметром',
      prompt: `Определите <b>s</b> после выполнения алгоритма:<pre>s := 0\nнц для i от 1 до ${N}\n  s := s + i · ${K}\nкц</pre>`,
      hint: 'Выпишите слагаемые для i = 1, 2, … N и сложите.',
      answer: String(s),
      check: makeCheck(s),
      solution: `Цикл выполняется ${N} раз, каждый шаг прибавляет i · ${K}:<br><pre>s = ${Array.from({ length: N }, (_, i) => (i + 1) * K).join(' + ')} = ${s}</pre>По формуле суммы: ${K} · (1 + 2 + … + ${N}) = ${K} · ${N * (N + 1) / 2} = <b>${s}</b>.`,
    };
  },

  /* 4.3 исполнитель с фиксированными командами */
  () => {
    const cmds = Array.from({ length: rnd(5, 7) }, () => rnd(1, 2));
    const plus = rnd(4, 7), minus = rnd(2, 4);
    let pos = 0;
    const trace = ['начало: 0'];
    cmds.forEach((c) => {
      pos += c === 1 ? plus : -minus;
      trace.push(`${c === 1 ? `+${plus}` : `−${minus}`} → ${pos}`);
    });
    return {
      topic: 'algo',
      sub: 'Исполнитель и программа',
      prompt: `У исполнителя две команды: <b>1</b> — прибавь ${plus}, <b>2</b> — вычти ${minus}. Он стоит в точке 0 и выполняет программу <b>${cmds.join('')}</b>.<br>В какой точке он окажется?`,
      hint: 'Раскройте каждую цифру в команду и ведите счёт по шагам.',
      answer: String(pos),
      check: makeCheck(pos),
      solution: `Программа ${cmds.join('')} = ${cmds.map((c) => (c === 1 ? `+${plus}` : `−${minus}`)).join(', ')}.<br><pre>${trace.join('\n')}</pre>Ответ: <b>${pos}</b>.`,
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
      prompt: `Дан алгоритм:<pre>если X > ${T}\n  то Y := X · ${K}\n  иначе Y := X + ${D}\nвсё</pre>При X = <b>${X}</b> определите Y.`,
      hint: 'Проверьте условие, затем выполните только одну ветвь.',
      answer: String(Y),
      check: makeCheck(Y),
      solution: `Проверяем: ${X} > ${T} — ${X > T ? 'истина' : 'ложь'}.<br>Выполняется ветвь «${X > T ? 'то' : 'иначе'}»: Y = ${X > T ? `${X} · ${K} = ${Y}` : `${X} + ${D} = ${Y}`}.<br>Ответ: <b>${Y}</b>.`,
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
      prompt: `Определите <b>k</b> после выполнения алгоритма:<pre>n := ${N}\nk := 0\nпока n > 0\n  n := div(n, 10)\n  k := k + 1\nкц</pre><span class="note">div(a, b) — целая часть деления a на b.</span>`,
      hint: 'Каждое выполнение тела отбрасывает последнюю цифру числа.',
      answer: String(k),
      check: makeCheck(k),
      solution: `Трассировка:<br><pre>${trace.join('\n')}</pre>Цикл выполнился <b>${k}</b> раз — это количество цифр в числе ${N}.`,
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
      prompt: `Что напечатает алгоритм?<pre>a := ${A}\nb := ${B}\nпока a ≠ b\n  если a > b\n    то a := a − b\n    иначе b := b − a\n  всё\nкц\nвывод a</pre>`,
      hint: 'Повторяйте вычитание, пока числа не станут равными.',
      answer: String(g),
      check: makeCheck(g),
      solution: `Алгоритм вычитает меньшее из большего, пока числа не сравняются, — это НОД.<br>НОД(${A}, ${B}) = <b>${g}</b>. Именно это значение будет выведено.`,
    };
  },
];

/* реестр генераторов */
const GENERATORS = { systems: G_systems, coding: G_coding, logic: G_logic, algo: G_algo };

/* индекс подтем: нужен для адаптивного выбора.
   Подтемы некоторых генераторов зависят от случайного основания,
   поэтому индекс наполняется зондированием при старте. */
const SUB_INDEX = { systems: [], coding: [], logic: [], algo: [] };

function registerSub(topic, s) {
  if (!SUB_INDEX[topic]) SUB_INDEX[topic] = [];
  if (!SUB_INDEX[topic].includes(s)) SUB_INDEX[topic].push(s);
}

TOPIC_ORDER.forEach((topic) => {
  GENERATORS[topic].forEach((gen) => {
    for (let i = 0; i < 10; i++) {
      const t = gen();
      registerSub(t.topic, t.sub);
    }
  });
});

function subsFor(topic) {
  if (topic === 'mix') {
    return TOPIC_ORDER.reduce((acc, t) => acc.concat(SUB_INDEX[t] || []), []);
  }
  return (SUB_INDEX[topic] || []).slice();
}

function makeTask(topic) {
  let key = topic;
  if (key === 'mix' || !GENERATORS[key]) {
    const keys = Object.keys(GENERATORS);
    key = keys[Math.floor(Math.random() * keys.length)];
  }
  const pool = GENERATORS[key];
  const task = pool[Math.floor(Math.random() * pool.length)]();
  registerSub(task.topic, task.sub);
  return task;
}

/* ------------------------------------------------------------
   Адаптивность (описана детерминированно).

   Для каждой подтемы берём точность acc = ok / att из стора.
   Вес подтемы:
     нет попыток            → 1.15  (чуть выше среднего: надо собрать данные)
     acc < 0.60             → 1 + 2 · (0.60 − acc) / 0.60  ∈ (1, 3]
     0.60 ≤ acc < 0.85      → 0.90
     acc ≥ 0.85             → 0.45
   Сумма весов нормируется, подтема выбирается колесом фортуны
   (Math.random() · Σw), затем из её генераторов берётся случайный.
   Если сгенерированное задание не совпало с целью (подтема зависит
   от случайного основания), повторяем до 24 раз и в крайнем случае
   возвращаем любое задание темы. Так слабые подтемы получают
   до ~6.7× больше шансов, чем сильные, но сильные не исчезают.
   ------------------------------------------------------------ */
const subWeight = (subName, store) => {
  const s = store && store.subs ? store.subs[subName] : null;
  if (!s || !s.att) return 1.15;
  const acc = s.ok / s.att;
  if (acc < 0.6) return 1 + (2 * (0.6 - acc)) / 0.6;
  if (acc < 0.85) return 0.9;
  return 0.45;
};

function chooseTask(topic, store, avoidPrompt) {
  const scope = topic === 'mix' || !GENERATORS[topic] ? TOPIC_ORDER : [topic];
  const subs = scope.reduce((acc, t) => acc.concat(SUB_INDEX[t] || []), []);
  if (!subs.length) return makeTask(topic);

  const weights = subs.map((s) => subWeight(s, store));
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = Math.random() * total;
  let target = subs[subs.length - 1];
  for (let i = 0; i < subs.length; i++) {
    roll -= weights[i];
    if (roll <= 0) { target = subs[i]; break; }
  }

  let fallback = null;
  for (let i = 0; i < 24; i++) {
    const t = makeTask(topic);
    if (!fallback) fallback = t;
    if (t.sub === target && (!avoidPrompt || t.prompt !== avoidPrompt)) return t;
  }
  return fallback || makeTask(topic);
}

/* мини-тест: 2 задания на каждую тему + 2 смешанных, условия уникальны */
function buildTestSet(store) {
  const seen = new Set();
  const list = [];
  const add = (t) => {
    for (let k = 0; k < 14; k++) {
      const task = makeTask(t);
      if (!seen.has(task.prompt)) { seen.add(task.prompt); list.push(task); return; }
    }
    const task = makeTask(t);
    seen.add(task.prompt);
    list.push(task);
  };
  TOPIC_ORDER.forEach((t) => { add(t); add(t); });
  add('mix'); add('mix');
  const fixed = list.map((t) => (t.check(t.answer) ? t : makeTask('mix')));
  return shuffle(fixed);
}

/* задание по сохранённому снимку (тетрадь ошибок, повтор) */
function restoreTask(snap) {
  return {
    topic: snap.topic,
    sub: snap.sub,
    prompt: snap.prompt,
    hint: snap.hint || '',
    answer: snap.answer,
    solution: snap.solution || '',
    check: makeCheck(snap.answer),
  };
}

const SNAP_KEYS = ['topic', 'sub', 'prompt', 'hint', 'answer', 'solution'];
function snapshotTask(task) {
  const out = {};
  SNAP_KEYS.forEach((k) => { out[k] = task[k]; });
  return out;
}
