function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/* «101» — тренажёр ОГЭ по информатике.
   Собрано build.mjs из src/*.jsx. Руками не править. */
(function () {
  'use strict';

  /* ===== 01-data.jsx ===== */
  /* ============================================================
     01-data.jsx — данные и математика тренажёра
     Логика генераторов перенесена из _legacy/app.js без изменения
     результатов: те же диапазоны, те же формулы, те же ответы.
     Изменена только разметка условий: убраны <div>, class и style,
     формулы помечены <span class="fx">, блоки кода — <pre>.
     ============================================================ */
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

  /* проверка ответа: числа сравниваем численно, остальное — как строку.
     Перенесено из legacy дословно: разные формы записи принимаются. */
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

  /* ---------------- темы ---------------- */
  const TOPICS = {
    systems: {
      name: 'Системы счисления',
      short: 'Системы',
      icon: 'systems',
      blurb: 'Перевод, арифметика, основание'
    },
    coding: {
      name: 'Кодирование',
      short: 'Кодирование',
      icon: 'coding',
      blurb: 'Объём, алфавит, скорость'
    },
    logic: {
      name: 'Логика',
      short: 'Логика',
      icon: 'logic',
      blurb: 'Выражения, таблицы, X'
    },
    algo: {
      name: 'Алгоритмы',
      short: 'Алгоритмы',
      icon: 'algo',
      blurb: 'Ветвление, циклы, трассировка'
    }
  };
  const TOPIC_ORDER = ['systems', 'coding', 'logic', 'algo'];

  /* ============================================================
     1. СИСТЕМЫ СЧИСЛЕНИЯ (7 генераторов)
     ============================================================ */
  const G_systems = [/* 1.1 десятичная → двоичная */
  () => {
    const n = rnd(37, 254);
    const rows = divChain(n, 2);
    const ans = bin(n);
    const chain = rows.map(([c, q, r]) => `${c} : 2 = ${q}, остаток ${r}`).join('\n');
    const rev = rows.map(r => r[2]).reverse();
    return {
      topic: 'systems',
      sub: 'Перевод из десятичной в двоичную',
      prompt: `Переведите число <b>${n}</b> из десятичной системы в двоичную.<br>В ответ — только последовательность цифр.`,
      hint: 'Делите число на 2 столбиком, остатки читайте снизу вверх.',
      answer: ans,
      check: makeCheck(ans),
      solution: `Делим ${n} на 2 и запоминаем остатки:<br><pre>${chain}</pre>Остатки выписываем снизу вверх: <b>${rev.join('')}</b>.<br>Проверка: ${rev.map((d, i) => `${d}·2<sup>${rev.length - 1 - i}</sup>`).join(' + ')} = ${n}.`
    };
  }, /* 1.2 десятичная → восьмеричная / шестнадцатеричная */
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
      prompt: `Переведите число <b>${n}</b> из десятичной системы в <b>${names}</b>.<br>В ответ — только цифры, буквы A–F заглавные.`,
      hint: `Делите на ${base} и читайте остатки снизу вверх.`,
      answer: ans,
      check: makeCheck(ans),
      solution: `Делим ${n} на ${base}:<br><pre>${chain}</pre>Читаем остатки снизу вверх: <b>${rev.join('')}</b>${base === 16 ? ' (остатки 10–15 заменяем на A–F)' : ''}.`
    };
  }, /* 1.3 двоичная / восьмеричная / шестнадцатеричная → десятичная */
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
      solution: `Раскладываем по разрядам:<br><pre>${parts.join(' + ')}</pre>Сумма: <b>${value}</b>.`
    };
  }, /* 1.4 сравнение чисел в разных системах */
  () => {
    const used = new Set();
    const items = [];
    const bases = shuffle([2, 8, 10, 16]);
    while (items.length < 4) {
      const base = bases[items.length];
      let v;
      do {
        v = rnd(60, 220);
      } while (used.has(v));
      used.add(v);
      items.push({
        base,
        v,
        show: base === 10 ? String(v) : `${toBase(v, base)}${sub(base)}`
      });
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
      solution: `Переводим все числа в десятичную систему:<br><pre>${items.map((it, i) => `${'АБВГ'[i]}) ${it.show} → ${it.v}`).join('\n')}</pre>${need === 'наибольшее' ? 'Наибольшим' : 'Наименьшим'} является <b>${target.v}</b>.`
    };
  }, /* 1.5 сложение в двоичной системе */
  () => {
    const a = rnd(5, 45),
      b = rnd(5, 45);
    const sum = a + b;
    return {
      topic: 'systems',
      sub: 'Арифметика в двоичной системе',
      prompt: `Выполните сложение: <b>${bin(a)}${sub(2)} + ${bin(b)}${sub(2)}</b>.<br>Ответ — в двоичной системе, только цифры.`,
      hint: '1 + 1 = 10₂: в разряд пишем 0 и переносим 1 в следующий.',
      answer: bin(sum),
      check: makeCheck(bin(sum)),
      solution: `Можно сложить в столбик, а можно перевести в десятичную и вернуть обратно:<br><pre>${bin(a)}₂ = ${a}\n${bin(b)}₂ = ${b}\n${a} + ${b} = ${sum}\n${sum} (10-я) = ${bin(sum)} (2-я)</pre>Ответ: <b>${bin(sum)}</b>.`
    };
  }, /* 1.6 найти основание системы счисления */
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
      solution: `Запись «${k}${m}» в системе с основанием x означает ${k}·x + ${m}.<br>Уравнение: ${k}·x + ${m} = ${value}<br>${k}·x = ${value - m}, значит x = ${value - m} : ${k} = <b>${base}</b>.<br>Проверка: цифра ${m} меньше основания ${base} — запись корректна.`
    };
  }, /* 1.7 количество единиц в двоичной записи */
  () => {
    const n = rnd(60, 255);
    const b = bin(n);
    const ones = b.split('').filter(c => c === '1').length;
    return {
      topic: 'systems',
      sub: 'Двоичная запись числа',
      prompt: `Сколько <b>единиц</b> содержится в двоичной записи числа <b>${n}</b>?`,
      hint: 'Сначала переведите число в двоичную, затем посчитайте единицы.',
      answer: String(ones),
      check: makeCheck(ones),
      solution: `Переводим ${n} в двоичную: <b>${b}</b>.<br>Единиц — <b>${ones}</b>.`
    };
  }];

  /* ============================================================
     2. КОДИРОВАНИЕ ИНФОРМАЦИИ (6 генераторов)
     ============================================================ */
  const G_coding = [/* 2.1 объём текста: I = K · i */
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
      solution: `1) Вес символа: 2<sup>i</sup> = ${N}, значит i = ${i} бит.<br>2) Объём: I = K · i = ${K} · ${i} = <b>${bits}</b> бит.<br>${Number.isInteger(bytes) ? `В байтах: ${bits} : 8 = ${bytes}.` : `В байтах: ${bits} : 8 = ${(bits / 8).toFixed(1)}.`}`
    };
  }, /* 2.2 сколько символов в сообщении */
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
      solution: `1) 2<sup>i</sup> = ${2 ** i}, значит i = ${i} бит на символ.<br>2) K = I : i = ${bits} : ${i} = <b>${K}</b> символов.`
    };
  }, /* 2.3 мощность алфавита по объёму */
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
      solution: `1) Вес символа: i = ${bits} : ${K} = ${i} бит.<br>2) Мощность: N = 2<sup>${i}</sup> = <b>${2 ** i}</b> символов.`
    };
  }, /* 2.4 объём растрового изображения */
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
      solution: `1) Пикселей: ${w} · ${h} = ${w * h}.<br>2) Объём в битах: ${w * h} · ${depth} = ${bits}.<br>3) В байтах: ${bits} : 8 = <b>${bytes}</b> (это ${(bytes / 1024).toFixed(2).replace('.', ',')} Кбайт).`
    };
  }, /* 2.5 время передачи файла */
  () => {
    const speed = pick([2048, 4096, 8192]);
    const divisor = 8192 / speed;
    let t;
    do {
      t = rnd(4, 48);
    } while (t % divisor !== 0);
    const kb = t * speed / 8192;
    return {
      topic: 'coding',
      sub: 'Скорость передачи данных',
      prompt: `Файл <b>${kb} Кбайт</b> передаётся по каналу <b>${speed} бит/с</b>.<br>Сколько <b>секунд</b> займёт передача? 1 Кбайт = 1024 байта.`,
      hint: 'Кбайт → байты (×1024) → биты (×8), затем разделите на скорость.',
      answer: String(t),
      check: makeCheck(t),
      solution: `1) В байтах: ${kb} · 1024 = ${kb * 1024}.<br>2) В битах: ${kb * 1024} · 8 = ${kb * 8192}.<br>3) Время: ${kb * 8192} : ${speed} = <b>${t}</b> с.`
    };
  }, /* 2.6 сравнение двух сообщений */
  () => {
    const i1 = pick([4, 5, 6, 8]);
    const i2 = pick([4, 5, 6, 8].filter(x => x !== i1));
    const K = rnd(60, 400);
    const b1 = K * i1,
      b2 = K * i2;
    const diff = Math.abs(b1 - b2);
    return {
      topic: 'coding',
      sub: 'Сравнение объёмов',
      prompt: `Текст из <b>${K}</b> символов записали дважды: вес символа <b>${i1}</b> бит и <b>${i2}</b> бита.<br>На сколько <b>бит</b> отличаются объёмы? Ответ — положительное число.`,
      hint: 'Разница объёмов = K · |i₁ − i₂|.',
      answer: String(diff),
      check: makeCheck(diff),
      solution: `Первый: ${K} · ${i1} = ${b1} бит. Второй: ${K} · ${i2} = ${b2} бит.<br>Разница: |${b1} − ${b2}| = <b>${diff}</b> бит.`
    };
  }];

  /* ============================================================
     3. ЛОГИЧЕСКИЕ ВЫРАЖЕНИЯ (4 генератора)
     ============================================================ */
  const LOGIC_TPL = [{
    t: () => '(A ∨ B) ∧ ¬C',
    f: (a, b, c) => (a || b) && !c
  }, {
    t: () => '¬A ∧ (B ∨ C)',
    f: (a, b, c) => !a && (b || c)
  }, {
    t: () => '¬(A ∧ B) ∨ C',
    f: (a, b, c) => !(a && b) || c
  }, {
    t: () => '(A → B) ∧ C',
    f: (a, b, c) => (!a || b) && c
  }, {
    t: () => '¬(A ∨ B) ∧ C',
    f: (a, b, c) => !(a || b) && c
  }, {
    t: () => '¬A ∨ ¬B ∨ C',
    f: (a, b, c) => !a || !b || c
  }, {
    t: () => '(A ∨ ¬B) ∧ (B ∨ C)',
    f: (a, b, c) => (a || !b) && (b || c)
  }, {
    t: () => 'A → (B ∧ C)',
    f: (a, b, c) => !a || b && c
  }, {
    t: () => '¬(A → B) ∨ C',
    f: (a, b, c) => !(!a || b) || c
  }, {
    t: () => '(A ∧ ¬B) ∨ (C ∧ ¬A)',
    f: (a, b, c) => a && !b || c && !a
  }];
  const G_logic = [/* 3.1 вычислить значение выражения */
  () => {
    const tpl = pick(LOGIC_TPL);
    const A = rnd(0, 1),
      B = rnd(0, 1),
      C = rnd(0, 1);
    const val = tpl.f(A, B, C);
    const bool = v => v ? 1 : 0;
    return {
      topic: 'logic',
      sub: 'Значение логического выражения',
      prompt: `Вычислите выражение при A = ${A}, B = ${B}, C = ${C}:<br><span class="fx">${tpl.t()}</span>Ответ — <b>1</b>, если истинно, и <b>0</b>, если ложно.<br><span class="note">¬ — НЕ, ∧ — И, ∨ — ИЛИ, → — импликация.</span>`,
      hint: 'Подставьте значения и вычисляйте по действиям — от скобок к внешним связкам.',
      answer: String(bool(val)),
      check: makeCheck(bool(val)),
      solution: `Подставляем A = ${A}, B = ${B}, C = ${C} и считаем по шагам:<br><pre>¬A = ${bool(!A)}   ¬B = ${bool(!B)}   ¬C = ${bool(!C)}\nA ∧ B = ${bool(A && B)}   A ∨ B = ${bool(A || B)}\nA → B = ${bool(!A || B)}</pre>Выражение ${tpl.t()} принимает значение <b>${bool(val)}</b>.`
    };
  }, /* 3.2 количество наборов, при которых выражение истинно */
  () => {
    const tpl = pick(LOGIC_TPL);
    const rows = [];
    let cnt = 0;
    for (let a = 0; a <= 1; a++) for (let b = 0; b <= 1; b++) for (let c = 0; c <= 1; c++) {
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
      solution: `Строим таблицу истинности:<br><pre>A B C | F\n------+--\n${rows.join('\n')}</pre>Единиц в столбце F: <b>${cnt}</b>.`
    };
  }, /* 3.3 найти наименьшее целое X */
  () => {
    const patterns = [() => {
      const A = rnd(6, 20),
        B = rnd(0, A - 3);
      return {
        text: `НЕ (X ≥ ${A}) И (X > ${B})`,
        f: x => x < A && x > B,
        why: `«НЕ (X ≥ ${A})» означает X < ${A}. Вместе с X > ${B} получаем ${B} < X < ${A}, значит наименьшее целое — ${B + 1}.`
      };
    }, () => {
      const A = rnd(0, 12),
        B = A + rnd(2, 9);
      return {
        text: `(X > ${A}) И (X < ${B})`,
        f: x => x > A && x < B,
        why: `Получаем ${A} < X < ${B}, значит наименьшее целое — ${A + 1}.`
      };
    }, () => {
      const A = rnd(2, 15);
      return {
        text: `(X > ${A}) И (X кратно 2)`,
        f: x => x > A && x % 2 === 0,
        why: `Нужно чётное число, большее ${A}. Это ${A + (A % 2 === 0 ? 2 : 1)}.`
      };
    }, () => {
      const A = rnd(1, 10),
        B = A + rnd(3, 10);
      return {
        text: `(X ≥ ${A}) И (X < ${B}) И (X нечётное)`,
        f: x => x >= A && x < B && Math.abs(x % 2) === 1,
        why: `Нужно нечётное число в промежутке от ${A} до ${B - 1}. Наименьшее подходящее — ${(() => {
          for (let x = A; x < B; x++) if (Math.abs(x % 2) === 1) return x;
        })()}.`
      };
    }, () => {
      const A = rnd(3, 16);
      return {
        text: `(X > ${A}) И (X кратно 3)`,
        f: x => x > A && x % 3 === 0,
        why: `Нужно число, кратное 3 и большее ${A}. Это ${(() => {
          let x = A + 1;
          while (x % 3 !== 0) x++;
          return x;
        })()}.`
      };
    }, () => {
      const A = rnd(2, 12),
        B = A + rnd(4, 12);
      return {
        text: `НЕ (X < ${A}) И (X ≤ ${B})`,
        f: x => x >= A && x <= B,
        why: `«НЕ (X < ${A})» означает X ≥ ${A}. Вместе с X ≤ ${B} наименьшее целое — ${A}.`
      };
    }];
    const p = pick(patterns)();
    let ans = null;
    for (let x = -60; x <= 300; x++) {
      if (p.f(x)) {
        ans = x;
        break;
      }
    }
    if (ans === null) ans = 0;
    return {
      topic: 'logic',
      sub: 'Поиск значения переменной',
      prompt: `Для какого <b>наименьшего целого</b> X истинно высказывание<br><span class="fx">${p.text}</span>`,
      hint: 'Перепишите каждое условие простым неравенством и найдите пересечение.',
      answer: String(ans),
      check: makeCheck(ans),
      solution: `${p.why}<br>Проверка: при X = ${ans} истинно, при X = ${ans - 1} — уже нет.<br>Ответ: <b>${ans}</b>.`
    };
  }, /* 3.4 истинность высказывания для конкретного числа */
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
      val = X > T || X % 3 === 0;
      why = `X > ${T} — ${X > T ? 'истина' : 'ложь'}; X ${X % 3 === 0 ? 'кратно' : 'не кратно'} 3. Для «ИЛИ» достаточно одного истинного условия.`;
    } else {
      text = `(X < ${T}) И НЕ (X кратно 2)`;
      val = X < T && X % 2 !== 0;
      why = `X < ${T} — ${X < T ? 'истина' : 'ложь'}; X ${X % 2 !== 0 ? 'нечётное' : 'чётное'}, значит «НЕ (X кратно 2)» — ${X % 2 !== 0 ? 'истина' : 'ложь'}. Для «И» нужны оба условия.`;
    }
    return {
      topic: 'logic',
      sub: 'Истинность высказывания',
      prompt: `Для X = <b>${X}</b> определите истинность высказывания<br><span class="fx">${text}</span>Ответ — <b>1</b>, если истинно, и <b>0</b>, если ложно.`,
      hint: 'Проверьте каждое простое условие, затем примените И / ИЛИ / НЕ.',
      answer: String(val ? 1 : 0),
      check: makeCheck(val ? 1 : 0),
      solution: `${why}<br>Итог: высказывание <b>${val ? 'истинно' : 'ложно'}</b> → ответ <b>${val ? 1 : 0}</b>.`
    };
  }];

  /* ============================================================
     4. АЛГОРИТМЫ И ИСПОЛНИТЕЛИ (6 генераторов)
     ============================================================ */
  const G_algo = [/* 4.1 линейный алгоритм с переменными */
  () => {
    const a0 = rnd(2, 12),
      b0 = rnd(2, 9);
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
        solution: `Трассируем:<br><pre>a := ${a0}, b := ${b0}\na := ${a0} + ${b0}·2 = ${a1}\nb := ${a1} − ${b0} = ${b1}</pre>Ответ: <b>${b1}</b>.`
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
      solution: `Трассируем:<br><pre>a := ${a0}, b := ${b0}\na := ${a0}·3 − ${b0} = ${a1}\nb := ${a1} + ${b0}·2 = ${b1}\nc := ${a1} + ${b1} = ${c1}</pre>Ответ: <b>${c1}</b>.`
    };
  }, /* 4.2 цикл с параметром */
  () => {
    const N = rnd(4, 12),
      K = rnd(2, 6);
    const s = K * N * (N + 1) / 2;
    return {
      topic: 'algo',
      sub: 'Цикл с параметром',
      prompt: `Определите <b>s</b> после выполнения алгоритма:<pre>s := 0\nнц для i от 1 до ${N}\n  s := s + i · ${K}\nкц</pre>`,
      hint: 'Выпишите слагаемые для i = 1, 2, … N и сложите.',
      answer: String(s),
      check: makeCheck(s),
      solution: `Цикл выполняется ${N} раз, каждый шаг прибавляет i · ${K}:<br><pre>s = ${Array.from({
        length: N
      }, (_, i) => (i + 1) * K).join(' + ')} = ${s}</pre>По формуле суммы: ${K} · (1 + 2 + … + ${N}) = ${K} · ${N * (N + 1) / 2} = <b>${s}</b>.`
    };
  }, /* 4.3 исполнитель с фиксированными командами */
  () => {
    const cmds = Array.from({
      length: rnd(5, 7)
    }, () => rnd(1, 2));
    const plus = rnd(4, 7),
      minus = rnd(2, 4);
    let pos = 0;
    const trace = ['начало: 0'];
    cmds.forEach(c => {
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
      solution: `Программа ${cmds.join('')} = ${cmds.map(c => c === 1 ? `+${plus}` : `−${minus}`).join(', ')}.<br><pre>${trace.join('\n')}</pre>Ответ: <b>${pos}</b>.`
    };
  }, /* 4.4 алгоритм с ветвлением */
  () => {
    const T = rnd(5, 30),
      X = T + pick([-12, -8, -5, -3, 2, 4, 7, 11]);
    const K = rnd(2, 4),
      D = rnd(3, 15);
    const Y = X > T ? X * K : X + D;
    return {
      topic: 'algo',
      sub: 'Ветвление',
      prompt: `Дан алгоритм:<pre>если X > ${T}\n  то Y := X · ${K}\n  иначе Y := X + ${D}\nвсё</pre>При X = <b>${X}</b> определите Y.`,
      hint: 'Проверьте условие, затем выполните только одну ветвь.',
      answer: String(Y),
      check: makeCheck(Y),
      solution: `Проверяем: ${X} > ${T} — ${X > T ? 'истина' : 'ложь'}.<br>Выполняется ветвь «${X > T ? 'то' : 'иначе'}»: Y = ${X > T ? `${X} · ${K} = ${Y}` : `${X} + ${D} = ${Y}`}.<br>Ответ: <b>${Y}</b>.`
    };
  }, /* 4.5 цикл с предусловием (количество цифр) */
  () => {
    const N = rnd(120, 9999);
    let k = 0,
      n = N;
    const trace = [];
    while (n > 0) {
      trace.push(`${n} → ${Math.floor(n / 10)}`);
      n = Math.floor(n / 10);
      k++;
    }
    return {
      topic: 'algo',
      sub: 'Цикл с предусловием',
      prompt: `Определите <b>k</b> после выполнения алгоритма:<pre>n := ${N}\nk := 0\nпока n > 0\n  n := div(n, 10)\n  k := k + 1\nкц</pre><span class="note">div(a, b) — целая часть деления a на b.</span>`,
      hint: 'Каждое выполнение тела отбрасывает последнюю цифру числа.',
      answer: String(k),
      check: makeCheck(k),
      solution: `Трассировка:<br><pre>${trace.join('\n')}</pre>Цикл выполнился <b>${k}</b> раз — это количество цифр в числе ${N}.`
    };
  }, /* 4.6 алгоритм Евклида */
  () => {
    const A = rnd(24, 120),
      B = rnd(12, 90);
    const gcd = (x, y) => y === 0 ? x : gcd(y, x % y);
    const g = gcd(A, B);
    return {
      topic: 'algo',
      sub: 'Цикл с условием, трассировка',
      prompt: `Что напечатает алгоритм?<pre>a := ${A}\nb := ${B}\nпока a ≠ b\n  если a > b\n    то a := a − b\n    иначе b := b − a\n  всё\nкц\nвывод a</pre>`,
      hint: 'Повторяйте вычитание, пока числа не станут равными.',
      answer: String(g),
      check: makeCheck(g),
      solution: `Алгоритм вычитает меньшее из большего, пока числа не сравняются, — это НОД.<br>НОД(${A}, ${B}) = <b>${g}</b>. Именно это значение будет выведено.`
    };
  }];

  /* реестр генераторов */
  const GENERATORS = {
    systems: G_systems,
    coding: G_coding,
    logic: G_logic,
    algo: G_algo
  };

  /* индекс подтем: нужен для адаптивного выбора.
     Подтемы некоторых генераторов зависят от случайного основания,
     поэтому индекс наполняется зондированием при старте. */
  const SUB_INDEX = {
    systems: [],
    coding: [],
    logic: [],
    algo: []
  };
  function registerSub(topic, s) {
    if (!SUB_INDEX[topic]) SUB_INDEX[topic] = [];
    if (!SUB_INDEX[topic].includes(s)) SUB_INDEX[topic].push(s);
  }
  TOPIC_ORDER.forEach(topic => {
    GENERATORS[topic].forEach(gen => {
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
    if (acc < 0.6) return 1 + 2 * (0.6 - acc) / 0.6;
    if (acc < 0.85) return 0.9;
    return 0.45;
  };
  function chooseTask(topic, store, avoidPrompt) {
    const scope = topic === 'mix' || !GENERATORS[topic] ? TOPIC_ORDER : [topic];
    const subs = scope.reduce((acc, t) => acc.concat(SUB_INDEX[t] || []), []);
    if (!subs.length) return makeTask(topic);
    const weights = subs.map(s => subWeight(s, store));
    const total = weights.reduce((a, b) => a + b, 0);
    let roll = Math.random() * total;
    let target = subs[subs.length - 1];
    for (let i = 0; i < subs.length; i++) {
      roll -= weights[i];
      if (roll <= 0) {
        target = subs[i];
        break;
      }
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
    const add = t => {
      for (let k = 0; k < 14; k++) {
        const task = makeTask(t);
        if (!seen.has(task.prompt)) {
          seen.add(task.prompt);
          list.push(task);
          return;
        }
      }
      const task = makeTask(t);
      seen.add(task.prompt);
      list.push(task);
    };
    TOPIC_ORDER.forEach(t => {
      add(t);
      add(t);
    });
    add('mix');
    add('mix');
    const fixed = list.map(t => t.check(t.answer) ? t : makeTask('mix'));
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
      check: makeCheck(snap.answer)
    };
  }
  const SNAP_KEYS = ['topic', 'sub', 'prompt', 'hint', 'answer', 'solution'];
  function snapshotTask(task) {
    const out = {};
    SNAP_KEYS.forEach(k => {
      out[k] = task[k];
    });
    return out;
  }

  /* ===== 02-store.jsx ===== */
  /* ============================================================
     02-store.jsx — состояние, localStorage, статистика
     Новый ключ: oge101_v2. Миграция из oge_trainer_v1 (legacy).
     ============================================================ */

  const STORE_KEY = 'oge101_v2';
  const LEGACY_KEY = 'oge_trainer_v1';
  const SCHEMA = 2;
  const HISTORY_CAP = 500;
  const MISTAKES_CAP = 30;
  const TESTS_CAP = 50;
  const emptyState = () => ({
    v: SCHEMA,
    created: Date.now(),
    stats: {},
    // topic -> {att, ok}
    subs: {},
    // subtopic -> {att, ok, topic}
    history: [],
    // [{d, t, s, c}]
    tests: [],
    // [{d, score, total}]
    mistakes: [],
    // [{d, t, s, given, prompt, hint, answer, solution}]
    session: null,
    // {topic, sub, ok, total, d}
    streak: {
      cur: 0,
      best: 0
    },
    theme: 'dark'
  });
  const safeParse = raw => {
    try {
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  };

  /* Приводим любые (в том числе legacy) данные к актуальной схеме */
  function normalize(raw) {
    const base = emptyState();
    if (!raw || typeof raw !== 'object') return base;
    const s = Object.assign(base, {
      stats: raw.stats && typeof raw.stats === 'object' ? raw.stats : {},
      subs: raw.subs && typeof raw.subs === 'object' ? raw.subs : {},
      history: Array.isArray(raw.history) ? raw.history.filter(h => h && h.d && h.t).slice(-HISTORY_CAP) : [],
      tests: Array.isArray(raw.tests) ? raw.tests.filter(t => t && t.total).slice(-TESTS_CAP) : [],
      mistakes: Array.isArray(raw.mistakes) ? raw.mistakes.filter(m => m && m.prompt).slice(-MISTAKES_CAP) : [],
      session: raw.session && raw.session.topic ? raw.session : null,
      theme: raw.theme === 'light' || raw.theme === 'dark' || raw.theme === 'system' ? raw.theme : 'dark',
      streak: raw.streak && typeof raw.streak.cur === 'number' ? raw.streak : {
        cur: 0,
        best: 0
      }
    });
    // в legacy не было серии и тетради ошибок — восстановим серию из истории
    if (!raw.streak && s.history.length) {
      let cur = 0,
        best = 0,
        run = 0;
      s.history.forEach(h => {
        if (h.c) {
          run++;
          if (run > best) best = run;
        } else run = 0;
      });
      cur = run;
      s.streak = {
        cur,
        best: Math.max(best, cur)
      };
    }
    return s;
  }
  function loadInitialState() {
    let migrated = false;
    let state = null;
    try {
      const fresh = safeParse(localStorage.getItem(STORE_KEY));
      if (fresh) state = normalize(fresh);else {
        const legacy = safeParse(localStorage.getItem(LEGACY_KEY));
        if (legacy) {
          state = normalize(legacy);
          migrated = true;
        }
      }
    } catch (e) {
      state = null;
    }
    if (!state) state = emptyState();
    state._migrated = migrated;
    return state;
  }
  function persist(state) {
    try {
      const clean = Object.assign({}, state);
      delete clean._migrated;
      localStorage.setItem(STORE_KEY, JSON.stringify(clean));
    } catch (e) {
      // переполнение квоты — режем историю и пробуем ещё раз
      try {
        const slim = Object.assign({}, state, {
          history: state.history.slice(-120),
          mistakes: state.mistakes.slice(-8)
        });
        delete slim._migrated;
        localStorage.setItem(STORE_KEY, JSON.stringify(slim));
      } catch (e2) {/* приватный режим: работаем в памяти */}
    }
  }

  /* ---------------- производные метрики ---------------- */
  const pctOf = (att, ok) => att ? Math.round(ok / att * 100) : null;
  const fmtPct = p => p === null || p === undefined ? '—' : p + '%';
  const totalStats = s => {
    let att = 0,
      ok = 0;
    Object.values(s.stats || {}).forEach(v => {
      att += v.att || 0;
      ok += v.ok || 0;
    });
    return {
      att,
      ok,
      pct: att ? Math.round(ok / att * 100) : 0,
      empty: att === 0
    };
  };
  const topicStat = (s, topic) => {
    const v = s.stats[topic];
    return {
      att: v ? v.att : 0,
      ok: v ? v.ok : 0,
      pct: v && v.att ? pctOf(v.att, v.ok) : null
    };
  };
  const dayKey = ts => {
    const d = new Date(ts);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const DAY_SHORT = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];

  /* Активность за N дней: ответы + результаты мини-тестов, по локальным суткам */
  function activity(s, days) {
    const n = days || 14;
    const out = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const index = {};
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date(today.getTime() - i * 86400000);
      const key = dayKey(d.getTime());
      const item = {
        key,
        date: d,
        count: 0,
        ok: 0,
        label: DAY_SHORT[d.getDay()],
        num: d.getDate()
      };
      index[key] = item;
      out.push(item);
    }
    (s.history || []).forEach(h => {
      const item = index[dayKey(h.d)];
      if (item) {
        item.count++;
        if (h.c) item.ok++;
      }
    });
    return out;
  }
  function weakSubs(s, limit) {
    return Object.entries(s.subs || {}).filter(([, v]) => v && v.att >= 2).map(([k, v]) => ({
      sub: k,
      topic: v.topic,
      att: v.att,
      ok: v.ok,
      pct: pctOf(v.att, v.ok)
    })).sort((a, b) => a.pct - b.pct || b.att - a.att).slice(0, limit || 5);
  }
  function weakestTopic(s) {
    let best = null;
    TOPIC_ORDER.forEach(t => {
      const st = topicStat(s, t);
      const score = st.pct === null ? -1 : st.pct;
      if (!best || score < best.score) best = {
        topic: t,
        score
      };
    });
    return best && best.score >= 0 ? best.topic : 'mix';
  }
  const streakNow = s => s.streak && s.streak.cur || 0;

  /* ---------------- хук стора ---------------- */
  function useAppStore() {
    const [state, setState] = React.useState(loadInitialState);
    React.useEffect(() => {
      persist(state);
    }, [state]);
    const patch = React.useCallback(fn => {
      setState(prev => {
        const draft = {
          ...prev,
          stats: {
            ...prev.stats
          },
          subs: {
            ...prev.subs
          },
          history: prev.history.slice(),
          tests: prev.tests.slice(),
          mistakes: prev.mistakes.slice(),
          streak: {
            ...prev.streak
          }
        };
        fn(draft);
        return draft;
      });
    }, []);
    const api = React.useMemo(() => ({
      register(task, correct, given, source) {
        patch(d => {
          const st = d.stats[task.topic] || {
            att: 0,
            ok: 0
          };
          d.stats[task.topic] = {
            att: st.att + 1,
            ok: st.ok + (correct ? 1 : 0)
          };
          const sb = d.subs[task.sub] || {
            att: 0,
            ok: 0,
            topic: task.topic
          };
          d.subs[task.sub] = {
            att: sb.att + 1,
            ok: sb.ok + (correct ? 1 : 0),
            topic: task.topic
          };
          d.history.push({
            d: Date.now(),
            t: task.topic,
            s: task.sub,
            c: correct ? 1 : 0,
            k: source || 'train'
          });
          if (d.history.length > HISTORY_CAP) d.history = d.history.slice(-HISTORY_CAP);
          if (correct) {
            d.streak.cur += 1;
            if (d.streak.cur > d.streak.best) d.streak.best = d.streak.cur;
          } else {
            d.streak.cur = 0;
            const snap = snapshotTask(task);
            snap.d = Date.now();
            snap.given = String(given == null ? '' : given);
            const dupIdx = d.mistakes.findIndex(m => m.prompt === snap.prompt);
            if (dupIdx >= 0) d.mistakes.splice(dupIdx, 1);
            d.mistakes.push(snap);
            if (d.mistakes.length > MISTAKES_CAP) d.mistakes = d.mistakes.slice(-MISTAKES_CAP);
          }
          const was = d.session;
          const sameRun = was && was.topic === task.topic && Date.now() - (was.d || 0) < 6 * 3600 * 1000;
          d.session = {
            topic: task.topic,
            sub: task.sub,
            ok: (sameRun ? was.ok : 0) + (correct ? 1 : 0),
            total: (sameRun ? was.total : 0) + 1,
            d: Date.now()
          };
        });
      },
      rememberSession(topic) {
        patch(d => {
          d.session = {
            topic,
            sub: null,
            ok: 0,
            total: 0,
            d: Date.now()
          };
        });
      },
      saveTest(score, total) {
        patch(d => {
          d.tests.push({
            d: Date.now(),
            score,
            total
          });
          if (d.tests.length > TESTS_CAP) d.tests = d.tests.slice(-TESTS_CAP);
        });
      },
      dropMistake(prompt) {
        patch(d => {
          d.mistakes = d.mistakes.filter(m => m.prompt !== prompt);
        });
      },
      setTheme(theme) {
        patch(d => {
          d.theme = theme;
        });
      },
      reset() {
        const fresh = emptyState();
        fresh.theme = state.theme;
        setState(fresh);
        try {
          localStorage.removeItem(LEGACY_KEY);
        } catch (e) {/* ignore */}
      },
      exportJSON() {
        const summary = {
          app: '101 · ОГЭ информатика',
          date: new Date().toISOString(),
          total: totalStats(state),
          byTopic: Object.fromEntries(TOPIC_ORDER.map(k => {
            const st = topicStat(state, k);
            return [k, {
              name: TOPICS[k].name,
              attempts: st.att,
              correct: st.ok,
              percent: st.pct
            }];
          })),
          bySubtopic: state.subs,
          tests: state.tests,
          mistakes: state.mistakes
        };
        const blob = new Blob([JSON.stringify(summary, null, 2)], {
          type: 'application/json'
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `101-oge-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    }), [patch, state]);
    return [state, api];
  }

  /* ---------------- тема: light / dark / system ---------------- */
  function useTheme(theme, onChange) {
    React.useEffect(() => {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const apply = () => {
        const resolved = theme === 'system' ? mq.matches ? 'dark' : 'light' : theme;
        document.documentElement.dataset.theme = resolved;
        document.documentElement.style.colorScheme = resolved;
        const shade = resolved === 'dark' ? '#05070F' : '#F3F6FC';
        document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute('content', shade));
      };
      apply();
      if (theme !== 'system') return undefined;
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }, [theme]);
    const cycle = React.useCallback(() => {
      const next = theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light';
      onChange(next);
      return next;
    }, [theme, onChange]);
    return cycle;
  }

  /* ===== 03-icons.jsx ===== */
  /* ============================================================
     03-icons.jsx — рукописные SVG-иконки
     24×24, stroke 1.6, currentColor, round caps, без заливок
     (заливка только у точек-акцентов).
     Оптическая компенсация: круглые контуры крупнее квадратных на 0.3px
     (r = 10.3 против квадрата с полустороной 10 — см. clock/search).
     ============================================================ */

  function Svg({
    size,
    className,
    children,
    viewBox
  }) {
    return /*#__PURE__*/React.createElement("svg", {
      className: className ? 'ico ' + className : 'ico',
      width: size || 20,
      height: size || 20,
      viewBox: viewBox || '0 0 24 24',
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.6",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true",
      focusable: "false"
    }, children);
  }

  /* --- тематические --- */
  const IcoSystems = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("path", {
    d: "M9.2 3.5 7.4 20.5M17 3.5l-1.8 17"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M3.6 8.8h16.8M2.9 15.2h16.8"
  }));
  const IcoCoding = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("path", {
    d: "M8.4 7.6 4 12l4.4 4.4M15.6 7.6 20 12l-4.4 4.4"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M13.4 4.8 10.6 19.2"
  }));
  const IcoLogic = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("circle", {
    cx: "12",
    cy: "4.9",
    r: "2.4"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "6",
    cy: "18.6",
    r: "2.4"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "18",
    cy: "18.6",
    r: "2.4"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M12 7.3v3.6M12 10.9H6v5.3M12 10.9h6v5.3"
  }));
  const IcoAlgo = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("rect", {
    x: "3.2",
    y: "4",
    width: "7.6",
    height: "5.2",
    rx: "1.7"
  }), /*#__PURE__*/React.createElement("rect", {
    x: "13.2",
    y: "14.8",
    width: "7.6",
    height: "5.2",
    rx: "1.7"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M7 9.2v3.6a2 2 0 0 0 2 2h4.2"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M11.6 12.6 13.4 14.8l-1.8 2.2"
  }));

  /* --- UI --- */
  const IcoArrowRight = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("path", {
    d: "M4.5 12h14M13 6.4l5.6 5.6L13 17.6"
  }));
  const IcoArrowLeft = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("path", {
    d: "M19.5 12h-14M11 6.4 5.4 12l5.6 5.6"
  }));
  const IcoChevronDown = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("path", {
    d: "m6.4 9.4 5.6 5.4 5.6-5.4"
  }));
  const IcoChevronRight = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("path", {
    d: "m9.4 6.2 5.4 5.8-5.4 5.8"
  }));
  const IcoCheck = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("path", {
    d: "m4.8 12.6 4.7 4.6L19.2 7"
  }));
  const IcoCheckCircle = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("circle", {
    cx: "12",
    cy: "12",
    r: "9.3"
  }), /*#__PURE__*/React.createElement("path", {
    d: "m8 12.3 2.9 2.8 5.2-5.7"
  }));
  const IcoX = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("path", {
    d: "M6.3 6.3 17.7 17.7M17.7 6.3 6.3 17.7"
  }));
  const IcoFlame = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("path", {
    d: "M12.2 21c3.6 0 5.9-2.3 5.9-5.4 0-4.1-4.2-5.5-3.3-10.2-2.9 1.2-4.5 3.4-4.5 5.9 0-.9-.7-1.9-1.8-2.6-.5 3.2-2.3 4.4-2.3 7C6.2 18.7 8.5 21 12.2 21Z"
  }));
  const IcoClock = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("circle", {
    cx: "12",
    cy: "12",
    r: "8.6"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M12 7.4V12l3.2 2"
  }));
  const IcoChart = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("path", {
    d: "M3.6 20.4h16.8"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M6.6 20.4v-6.2M12 20.4V5.2M17.4 20.4v-9"
  }));
  const IcoMoon = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("path", {
    d: "M20.2 14.6A8.2 8.2 0 0 1 9.4 3.8a8.6 8.6 0 1 0 10.8 10.8Z"
  }));
  const IcoSun = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("circle", {
    cx: "12",
    cy: "12",
    r: "4.3"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M12 2.8v2.1M12 19.1v2.1M2.8 12h2.1M19.1 12h2.1M5.5 5.5l1.5 1.5M17 17l1.5 1.5M18.5 5.5 17 7M7 17l-1.5 1.5"
  }));
  const IcoMonitor = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("rect", {
    x: "3.2",
    y: "4.2",
    width: "17.6",
    height: "12.4",
    rx: "2.2"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M9.2 20.4h5.6M12 16.6v3.8"
  }));
  const IcoGear = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("circle", {
    cx: "12",
    cy: "12",
    r: "3.1"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M12 3.2v2.4M12 18.4v2.4M3.2 12h2.4M18.4 12h2.4M5.8 5.8l1.7 1.7M16.5 16.5l1.7 1.7M18.2 5.8l-1.7 1.7M7.5 16.5l-1.7 1.7"
  }));
  const IcoSearch = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("circle", {
    cx: "10.9",
    cy: "10.9",
    r: "6.3"
  }), /*#__PURE__*/React.createElement("path", {
    d: "m15.6 15.6 4.4 4.4"
  }));
  const IcoCopy = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("rect", {
    x: "8.6",
    y: "8.6",
    width: "11.4",
    height: "11.4",
    rx: "2.4"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M15.4 5.9a2.4 2.4 0 0 0-2.4-2.4H6.4A2.4 2.4 0 0 0 4 5.9v6.6a2.4 2.4 0 0 0 2.4 2.4"
  }));
  const IcoDownload = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("path", {
    d: "M12 3.6v11.2M7.9 10.9 12 15l4.1-4.1"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M4 16.9v1.6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1.6"
  }));
  const IcoRefresh = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("path", {
    d: "M20 12a8 8 0 1 1-2.6-5.9"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M20.2 4.4v4.8H15.4"
  }));
  const IcoBulb = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("path", {
    d: "M9.4 17.6h5.2M10.4 20.6h3.2"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M12 3.4a5.9 5.9 0 0 0-3.4 10.7c.6.4.9 1.1.9 1.8v.3h5v-.3c0-.7.3-1.4.9-1.8A5.9 5.9 0 0 0 12 3.4Z"
  }));
  const IcoMenu = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("path", {
    d: "M4 7.5h16M4 12h16M4 16.5h16"
  }));
  const IcoCommand = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("path", {
    d: "M9.2 9.2h5.6v5.6H9.2z"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M9.2 9.2V6.6a2.6 2.6 0 1 0-2.6 2.6zM14.8 9.2V6.6a2.6 2.6 0 1 1 2.6 2.6zM9.2 14.8v2.6a2.6 2.6 0 1 1-2.6-2.6zM14.8 14.8v2.6a2.6 2.6 0 1 0 2.6-2.6z"
  }));
  const IcoPlay = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("path", {
    d: "M8.4 5.6 18.4 12 8.4 18.4Z"
  }));
  const IcoTarget = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("circle", {
    cx: "12",
    cy: "12",
    r: "8.6"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "12",
    cy: "12",
    r: "4.6"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "12",
    cy: "12",
    r: "1.2",
    fill: "currentColor",
    stroke: "none"
  }));
  const IcoTrash = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("path", {
    d: "M4.4 7.2h15.2M9.6 7.2V5.4a1.4 1.4 0 0 1 1.4-1.4h2a1.4 1.4 0 0 1 1.4 1.4v1.8"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M6.4 7.2 7.3 19a1.6 1.6 0 0 0 1.6 1.5h6.2a1.6 1.6 0 0 0 1.6-1.5l.9-11.8"
  }));
  const IcoKeyboard = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("rect", {
    x: "2.6",
    y: "6.4",
    width: "18.8",
    height: "11.2",
    rx: "2.6"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M6.4 10.2h.1M9.8 10.2h.1M13.2 10.2h.1M16.6 10.2h.1M8.2 14h7.6"
  }));
  const IcoSpark = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("path", {
    d: "m12 3.4 1.6 4.7 4.7 1.6-4.7 1.6L12 16l-1.6-4.7L5.7 9.7l4.7-1.6z"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M18.4 16.4l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"
  }));
  const IcoBook = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("path", {
    d: "M4.6 5.2A1.6 1.6 0 0 1 6.2 3.6h12.2v16.8H6.2a1.6 1.6 0 0 0-1.6 1.6z"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M8.4 7.6h6.2M8.4 11h4.4"
  }));
  const IcoLayers = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("path", {
    d: "m12 3.6 8 4.2-8 4.2-8-4.2z"
  }), /*#__PURE__*/React.createElement("path", {
    d: "m4.4 12.4 7.6 4 7.6-4M4.4 16.6l7.6 4 7.6-4"
  }));
  const IcoDot = p => /*#__PURE__*/React.createElement(Svg, p, /*#__PURE__*/React.createElement("circle", {
    cx: "12",
    cy: "12",
    r: "3.4",
    fill: "currentColor",
    stroke: "none"
  }));
  const ICONS = {
    systems: IcoSystems,
    coding: IcoCoding,
    logic: IcoLogic,
    algo: IcoAlgo,
    arrowRight: IcoArrowRight,
    arrowLeft: IcoArrowLeft,
    chevronDown: IcoChevronDown,
    chevronRight: IcoChevronRight,
    check: IcoCheck,
    checkCircle: IcoCheckCircle,
    x: IcoX,
    flame: IcoFlame,
    clock: IcoClock,
    chart: IcoChart,
    moon: IcoMoon,
    sun: IcoSun,
    monitor: IcoMonitor,
    gear: IcoGear,
    search: IcoSearch,
    copy: IcoCopy,
    download: IcoDownload,
    refresh: IcoRefresh,
    bulb: IcoBulb,
    menu: IcoMenu,
    command: IcoCommand,
    play: IcoPlay,
    target: IcoTarget,
    trash: IcoTrash,
    keyboard: IcoKeyboard,
    spark: IcoSpark,
    book: IcoBook,
    layers: IcoLayers,
    dot: IcoDot
  };
  function Icon({
    name,
    size,
    className
  }) {
    const Cmp = ICONS[name] || IcoDot;
    return /*#__PURE__*/React.createElement(Cmp, {
      size: size,
      className: className
    });
  }

  /* Фирменный знак: файл из assets/img внутри тёмной плитки.
     Знак белый с голубым отливом — на светлой теме без плитки был бы невидим. */
  function Logo() {
    return /*#__PURE__*/React.createElement("span", {
      className: "brand-tile",
      "aria-hidden": "true"
    }, /*#__PURE__*/React.createElement("img", {
      className: "logo-img",
      src: "assets/img/logo-96.png",
      alt: "",
      width: "30",
      height: "30",
      draggable: "false"
    }));
  }

  /* Крупный знак-якорь на главной (один раз, над H1) */
  function LogoAnchor() {
    return /*#__PURE__*/React.createElement("span", {
      className: "hero-brand",
      "aria-hidden": "true"
    }, /*#__PURE__*/React.createElement("img", {
      src: "assets/img/logo-512.png",
      alt: "",
      width: "68",
      height: "68",
      draggable: "false"
    }));
  }

  /* ===== 04-motion.jsx ===== */
  /* ============================================================
     04-motion.jsx — моушн-примитивы без библиотек
     Только transform / opacity / filter / clip-path.
     Всё уважает prefers-reduced-motion.
     ============================================================ */

  const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';
  function useReducedMotion() {
    const [reduced, setReduced] = React.useState(() => typeof window !== 'undefined' && window.matchMedia(REDUCED_QUERY).matches);
    React.useEffect(() => {
      const mq = window.matchMedia(REDUCED_QUERY);
      const on = () => setReduced(mq.matches);
      mq.addEventListener('change', on);
      return () => mq.removeEventListener('change', on);
    }, []);
    return reduced;
  }

  /* blur-reveal: элемент входит с y+12, blur 14 → 0, стаггер по index */
  function Reveal({
    as,
    index,
    className,
    children,
    ...rest
  }) {
    const Tag = as || 'div';
    const cls = 'reveal' + (className ? ' ' + className : '');
    return /*#__PURE__*/React.createElement(Tag, _extends({
      className: cls,
      style: {
        '--i': index || 0
      }
    }, rest), children);
  }

  /* пружинный счётчик на requestAnimationFrame (интегратор, не CSS) */
  function useSpringNumber(target, opts) {
    const options = opts || {};
    const reduced = useReducedMotion();
    const from = options.from === undefined ? 0 : options.from;
    const stiffness = options.stiffness || 168;
    const damping = options.damping || 24;
    const [display, setDisplay] = React.useState(from);
    const value = React.useRef(from);
    const velocity = React.useRef(0);
    React.useEffect(() => {
      if (reduced) {
        value.current = target;
        setDisplay(target);
        return undefined;
      }
      let raf = 0;
      let last = performance.now();
      const tick = now => {
        const dt = Math.min((now - last) / 1000, 0.032);
        last = now;
        const force = stiffness * (target - value.current) - damping * velocity.current;
        velocity.current += force * dt;
        value.current += velocity.current * dt;
        if (Math.abs(target - value.current) < 0.01 && Math.abs(velocity.current) < 0.01) {
          value.current = target;
          setDisplay(target);
          return;
        }
        setDisplay(value.current);
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }, [target, reduced, stiffness, damping]);
    return display;
  }
  function SpringNumber({
    value,
    suffix,
    decimals
  }) {
    const v = useSpringNumber(value);
    const d = decimals || 0;
    const text = d ? v.toFixed(d) : String(Math.round(v));
    return /*#__PURE__*/React.createElement("span", {
      className: "num"
    }, text, suffix || '');
  }

  /* прогресс-кольцо: dashoffset с мягким «доездом» */
  function Ring({
    value,
    size,
    stroke,
    tone,
    label,
    sub,
    children
  }) {
    const s = size || 132;
    const sw = stroke || 9;
    const r = (s - sw) / 2;
    const C = 2 * Math.PI * r;
    const pct = value === null || value === undefined ? 0 : Math.max(0, Math.min(100, value));
    const [offset, setOffset] = React.useState(C);
    const reduced = useReducedMotion();
    React.useEffect(() => {
      const id = requestAnimationFrame(() => setOffset(C - C * pct / 100));
      return () => cancelAnimationFrame(id);
    }, [pct, C]);
    const state = tone || (pct >= 85 ? 'ok' : pct >= 60 ? 'warn' : 'err');
    const isEmpty = value === null || value === undefined;
    return /*#__PURE__*/React.createElement("div", {
      className: 'ring' + (isEmpty ? ' is-empty' : ''),
      "data-tone": state
    }, /*#__PURE__*/React.createElement("svg", {
      width: s,
      height: s,
      viewBox: `0 0 ${s} ${s}`,
      "aria-hidden": "true"
    }, /*#__PURE__*/React.createElement("circle", {
      className: "ring-track",
      cx: s / 2,
      cy: s / 2,
      r: r,
      fill: "none",
      strokeWidth: sw
    }), /*#__PURE__*/React.createElement("circle", {
      className: "ring-value",
      cx: s / 2,
      cy: s / 2,
      r: r,
      fill: "none",
      strokeWidth: sw,
      strokeLinecap: "round",
      strokeDasharray: C.toFixed(1),
      strokeDashoffset: reduced ? C - C * pct / 100 : offset.toFixed(1),
      transform: `rotate(-90 ${s / 2} ${s / 2})`
    })), /*#__PURE__*/React.createElement("div", {
      className: "ring-center"
    }, children || /*#__PURE__*/React.createElement("span", {
      className: "ring-num"
    }, isEmpty ? '—' : /*#__PURE__*/React.createElement(SpringNumber, {
      value: pct
    }), isEmpty ? null : /*#__PURE__*/React.createElement("small", null, "%")), label ? /*#__PURE__*/React.createElement("span", {
      className: "ring-label"
    }, label) : null, sub ? /*#__PURE__*/React.createElement("span", {
      className: "ring-sub"
    }, sub) : null));
  }

  /* сжатие стеклянного хедера по скроллу */
  function useScrolled(threshold) {
    const [scrolled, setScrolled] = React.useState(false);
    React.useEffect(() => {
      let raf = 0;
      const onScroll = () => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          setScrolled(window.scrollY > (threshold || 8));
          raf = 0;
        });
      };
      window.addEventListener('scroll', onScroll, {
        passive: true
      });
      onScroll();
      return () => window.removeEventListener('scroll', onScroll);
    }, [threshold]);
    return scrolled;
  }

  /* спекуляр по курсору: радиальный блик бежит за указателем с инерцией,
     гаснет при уходе. На тач/reduced — статичный блик в левом верхнем углу.
     Пишем CSS-переменные --sx/--sy/--so: React не перерисовывается на кадре. */
  function useSpecular(enabled) {
    const ref = React.useRef(null);
    React.useEffect(() => {
      const el = ref.current;
      if (!el || enabled === false) return undefined;
      const fine = window.matchMedia('(pointer: fine)').matches;
      const still = window.matchMedia(REDUCED_QUERY).matches;
      if (!fine || still) {
        el.style.setProperty('--sx', '26%');
        el.style.setProperty('--sy', '18%');
        el.style.setProperty('--so', still ? '0' : '0.55');
        return undefined;
      }
      let tx = 50;
      let ty = 0;
      let cx = 50;
      let cy = 0;
      let raf = 0;
      let lit = false;
      const tick = () => {
        /* инерция: позиция догоняет курсор, а не телепортируется */
        cx += (tx - cx) * 0.16;
        cy += (ty - cy) * 0.16;
        el.style.setProperty('--sx', cx.toFixed(2) + '%');
        el.style.setProperty('--sy', cy.toFixed(2) + '%');
        if (Math.abs(tx - cx) < 0.12 && Math.abs(ty - cy) < 0.12) {
          raf = 0;
          return;
        }
        raf = requestAnimationFrame(tick);
      };
      const kick = () => {
        if (!raf) raf = requestAnimationFrame(tick);
      };
      const move = e => {
        const rect = el.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        tx = (e.clientX - rect.left) / rect.width * 100;
        ty = (e.clientY - rect.top) / rect.height * 100;
        if (!lit) {
          lit = true;
          el.style.setProperty('--so', '1');
          el.classList.add('is-lit');
          cx = tx;
          cy = ty;
        }
        kick();
      };
      const leave = () => {
        lit = false;
        el.style.setProperty('--so', '0');
        el.classList.remove('is-lit');
      };
      el.addEventListener('pointermove', move, {
        passive: true
      });
      el.addEventListener('pointerleave', leave);
      el.addEventListener('pointercancel', leave);
      return () => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerleave', leave);
        el.removeEventListener('pointercancel', leave);
        if (raf) cancelAnimationFrame(raf);
      };
    }, [enabled]);
    return ref;
  }

  /* монтаж с анимацией закрытия: 180мс, потом размонтирование */
  function usePresence(open, exitMs) {
    const [mounted, setMounted] = React.useState(open);
    const [closing, setClosing] = React.useState(false);
    React.useEffect(() => {
      if (open) {
        setMounted(true);
        setClosing(false);
        return undefined;
      }
      if (!mounted) return undefined;
      setClosing(true);
      const t = setTimeout(() => {
        setMounted(false);
        setClosing(false);
      }, exitMs || 180);
      return () => clearTimeout(t);
    }, [open, mounted, exitMs]);
    return {
      mounted,
      closing
    };
  }

  /* переход между экранами: View Transitions API + graceful fallback */
  function useScreenTransition(reduced) {
    const [route, setRoute] = React.useState({
      name: 'home',
      nonce: 0
    });
    const go = React.useCallback((name, params) => {
      const doIt = () => setRoute({
        name,
        params: params || {},
        nonce: Date.now()
      });
      if (reduced || typeof document.startViewTransition !== 'function') {
        doIt();
        return;
      }
      try {
        document.startViewTransition(doIt);
      } catch (e) {
        doIt();
      }
    }, [reduced]);
    return [route, go];
  }

  /* блокировка прокрутки под модалкой */
  function useScrollLock(active) {
    React.useEffect(() => {
      if (!active) return undefined;
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prev;
      };
    }, [active]);
  }
  const prefersFinePointer = () => typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches;

  /* ============================================================
     Итерация 2: spring-индикатор навигации, split-flap,
     fold-reveal заголовков, mesh-«дыхание», WebGL-сетка кубов.
     Всё — без библиотек и с уважением к prefers-reduced-motion.
     ============================================================ */

  /* ---------- 2.1 двухмассовая пружина для капсулы навигации ---------- */
  function springStep(value, velocity, target, stiffness, damping, dt) {
    const accel = stiffness * (target - value) - damping * velocity;
    const v = velocity + accel * dt;
    return [value + v * dt, v];
  }

  /*
    Индикатор активного таба: lead-пружина везёт капсулу, trail отстаёт —
    разница даёт растяжение по скорости, в покое капсула сжимается в радиус.
    Пишем прямо в DOM: React не перерисовывается на каждом кадре.
  */
  function useSpringIndicator(activeIndex, reduced) {
    const navRef = React.useRef(null);
    const pillRef = React.useRef(null);
    const ready = React.useRef(false);
    const pos = React.useRef(null);
    React.useEffect(() => {
      const nav = navRef.current;
      const pill = pillRef.current;
      if (!nav || !pill) return undefined;
      const read = () => {
        const el = nav.querySelectorAll('.nav-item, .bnav-item')[activeIndex];
        return el ? {
          x: el.offsetLeft,
          w: el.offsetWidth
        } : null;
      };
      const paint = (x, w) => {
        pill.style.transform = 'translateX(' + Math.max(0, x).toFixed(2) + 'px)';
        pill.style.width = Math.max(28, w).toFixed(2) + 'px';
      };

      /* data-settled: пока капсула едет, подпись активного пункта остаётся
         светлой. Иначе на тёмном фоне появляется тёмный текст без золотой
         подложки — 200 мс нечитаемого пункта при каждом переходе. */
      const settle = on => {
        nav.setAttribute('data-settled', on ? '1' : '0');
      };
      const goal = read();
      if (!goal) return undefined;
      if (!ready.current) {
        ready.current = true;
        pill.classList.add('is-ready');
        paint(goal.x, goal.w);
        settle(true);
      }
      if (reduced) {
        pos.current = null;
        paint(goal.x, goal.w);
        settle(true);
        return undefined;
      }
      settle(false);
      const prev = pos.current;
      let lx = prev ? prev.lx : goal.x;
      let lvx = 0;
      let lw = prev ? prev.lw : goal.w;
      let lvw = 0;
      let tx = prev ? prev.tx : goal.x;
      let tvx = 0;
      let raf = 0;
      let last = performance.now();
      const tick = now => {
        const dt = Math.min((now - last) / 1000, 0.032);
        last = now;
        const ax = springStep(lx, lvx, goal.x, 420, 34, dt);
        lx = ax[0];
        lvx = ax[1];
        const aw = springStep(lw, lvw, goal.w, 320, 30, dt);
        lw = aw[0];
        lvw = aw[1];
        const at = springStep(tx, tvx, goal.x, 170, 24, dt);
        tx = at[0];
        tvx = at[1];
        const stretch = Math.min(26, Math.abs(lx - tx) * 0.85);
        paint(lx, lw + stretch);
        pos.current = {
          lx,
          lw,
          tx
        };
        const settled = Math.abs(goal.x - lx) < 0.4 && Math.abs(lvx) < 4 && Math.abs(goal.w - lw) < 0.4 && Math.abs(lvw) < 4;
        if (settled) {
          pos.current = {
            lx: goal.x,
            lw: goal.w,
            tx: goal.x
          };
          paint(goal.x, goal.w);
          settle(true);
          return;
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }, [activeIndex, reduced]);

    /* повторный замер при ресайзе или после загрузки шрифта */
    React.useEffect(() => {
      const nav = navRef.current;
      const pill = pillRef.current;
      if (!nav || !pill || typeof ResizeObserver === 'undefined') return undefined;
      const ro = new ResizeObserver(() => {
        const el = nav.querySelectorAll('.nav-item, .bnav-item')[activeIndex];
        if (!el) return;
        pos.current = null;
        pill.style.transform = 'translateX(' + el.offsetLeft + 'px)';
        pill.style.width = el.offsetWidth + 'px';
      });
      ro.observe(nav);
      return () => ro.disconnect();
    }, [activeIndex]);
    return [navRef, pillRef];
  }
  /* ---------- 2.2 split-flap: вторая строка H1 ---------- */
  function SplitFlap({
    words,
    interval
  }) {
    const reduced = useReducedMotion();
    const list = words && words.length ? words : ['БЕЗ ПОВТОРОВ'];
    const [idx, setIdx] = React.useState(0);
    const longest = list.reduce((a, b) => b.length > a.length ? b : a, '');
    const cells = longest.length;
    const current = reduced ? list[0] : list[idx];
    React.useEffect(() => {
      if (reduced || list.length < 2) return undefined;
      const id = setInterval(() => setIdx(i => (i + 1) % list.length), interval || 3200);
      return () => clearInterval(id);
    }, [reduced, interval, list.length]);
    const chars = current.split('');
    return /*#__PURE__*/React.createElement("span", {
      className: "sf",
      "data-cells": cells
    }, /*#__PURE__*/React.createElement("span", {
      className: "sf-row",
      "aria-hidden": "true",
      "aria-live": "off"
    }, Array.from({
      length: cells
    }).map((_, i) => {
      const ch = chars[i];
      const space = !ch || ch === ' ';
      return /*#__PURE__*/React.createElement("span", {
        key: i,
        className: 'sf-cell' + (space ? ' is-space' : '')
      }, space ? null : /*#__PURE__*/React.createElement("span", {
        className: "sf-glyph",
        key: current + '-' + i,
        style: {
          '--i': i
        }
      }, ch));
    })), /*#__PURE__*/React.createElement("span", {
      className: "sr-only"
    }, list[0].toLowerCase()));
  }

  /* ---------- 2.3 fold-reveal заголовка ---------- */
  function Fold({
    text,
    start
  }) {
    const words = String(text || '').split(' ');
    let step = start || 0;
    return /*#__PURE__*/React.createElement(React.Fragment, null, words.map((word, wi) => /*#__PURE__*/React.createElement(React.Fragment, {
      key: wi
    }, /*#__PURE__*/React.createElement("span", {
      className: "fold-word"
    }, word.split('').map((ch, ci) => {
      const i = step++;
      return /*#__PURE__*/React.createElement("span", {
        className: "fold-ch",
        key: ci,
        style: {
          '--i': i
        }
      }, ch);
    })), wi < words.length - 1 ? ' ' : null)));
  }

  /* ---------- 2.4 «дыхание цветов» ----------
     С итерации 3 живёт в едином слое .bg (index.html, CSS 11.1):
     один фон на все экраны вместо отдельного слоя на главной/итоге. */

  /* ---------- 2.5 «биты»: двоичная сетка героя ----------
     Заменила WebGL-сетку кубов: нулевой вес, нет риска потери контекста,
     одинаково на любом железе и на file://. Текст — фон, не контент:
     слой скрыт от скринридера и не перехватывает указатель.
     Дальний слой медленно дрейфует, ближний открывается круговой маской
     за курсором: --mx/--my пишем прямо в DOM, без ре-рендера React. */
  function bitsText(len, seed) {
    let s = seed >>> 0;
    let out = '';
    for (let i = 0; i < len; i += 1) {
      s = s * 1664525 + 1013904223 >>> 0;
      out += s >>> 29 & 1 ? '1' : '0';
    }
    return out;
  }
  function BitsField({
    hostRef
  }) {
    const nearRef = React.useRef(null);
    const text = React.useMemo(() => bitsText(5200, 20260901), []);
    React.useEffect(() => {
      const host = hostRef && hostRef.current;
      const layer = nearRef.current;
      if (!host || !layer) return undefined;
      if (!window.matchMedia('(pointer: fine)').matches) return undefined;
      if (window.matchMedia(REDUCED_QUERY).matches) return undefined;
      let raf = 0;
      let tx = 74;
      let ty = 26;
      const paint = () => {
        raf = 0;
        layer.style.setProperty('--mx', tx.toFixed(2) + '%');
        layer.style.setProperty('--my', ty.toFixed(2) + '%');
      };
      const move = e => {
        const rect = host.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        tx = (e.clientX - rect.left) / rect.width * 100;
        ty = (e.clientY - rect.top) / rect.height * 100;
        if (!raf) raf = requestAnimationFrame(paint);
      };
      host.addEventListener('pointermove', move, {
        passive: true
      });
      return () => {
        host.removeEventListener('pointermove', move);
        if (raf) cancelAnimationFrame(raf);
      };
    }, [hostRef]);
    return /*#__PURE__*/React.createElement("div", {
      className: "bits",
      "aria-hidden": "true"
    }, /*#__PURE__*/React.createElement("div", {
      className: "bits-layer bits-far"
    }, text), /*#__PURE__*/React.createElement("div", {
      className: "bits-layer bits-near",
      ref: nearRef
    }, text));
  }

  /* ===== 05-ui.jsx ===== */
  /* ============================================================
     05-ui.jsx — UI-кит: Button, Card, Field, Ring, Sheet, Dialog,
     Toast, Segmented, Chip, Meter, Accordion, Rich, Empty.
     ============================================================ */

  const cx = (...list) => list.filter(Boolean).join(' ');

  /* ---------- безопасный рендер нашей же разметки задания ---------- */
  function convertNode(node, key) {
    if (node.nodeType === 3) return node.nodeValue;
    if (node.nodeType !== 1) return null;
    const tag = node.tagName.toLowerCase();
    const kids = () => Array.from(node.childNodes).map((n, i) => convertNode(n, i));
    if (tag === 'br') return /*#__PURE__*/React.createElement("br", {
      key: key
    });
    if (tag === 'b' || tag === 'strong') return /*#__PURE__*/React.createElement("strong", {
      key: key
    }, kids());
    if (tag === 'sup') return /*#__PURE__*/React.createElement("sup", {
      key: key
    }, kids());
    if (tag === 'pre') return /*#__PURE__*/React.createElement("pre", {
      key: key,
      className: "code"
    }, node.textContent);
    if (tag === 'span') {
      if (node.className === 'fx') return /*#__PURE__*/React.createElement("span", {
        key: key,
        className: "fx"
      }, kids());
      if (node.className === 'note') return /*#__PURE__*/React.createElement("span", {
        key: key,
        className: "note"
      }, kids());
      return /*#__PURE__*/React.createElement(React.Fragment, {
        key: key
      }, kids());
    }
    return /*#__PURE__*/React.createElement(React.Fragment, {
      key: key
    }, kids());
  }
  function Rich({
    html,
    className
  }) {
    const nodes = React.useMemo(() => {
      const tpl = document.createElement('template');
      tpl.innerHTML = html || '';
      return Array.from(tpl.content.childNodes).map((n, i) => convertNode(n, i));
    }, [html]);
    return /*#__PURE__*/React.createElement("div", {
      className: cx('rich', className)
    }, nodes);
  }

  /* ---------- кнопки ---------- */
  function Button({
    variant,
    size,
    icon,
    iconRight,
    children,
    className,
    full,
    ...rest
  }) {
    return /*#__PURE__*/React.createElement("button", _extends({
      type: "button",
      className: cx('btn', 'btn--' + (variant || 'ghost'), size && size !== 'md' ? 'btn--' + size : null, full && 'btn--full', className)
    }, rest), icon ? /*#__PURE__*/React.createElement(Icon, {
      name: icon,
      size: size === 'sm' ? 16 : 18
    }) : null, /*#__PURE__*/React.createElement("span", {
      className: "btn-text"
    }, children), iconRight ? /*#__PURE__*/React.createElement(Icon, {
      name: iconRight,
      size: size === 'sm' ? 16 : 18
    }) : null);
  }
  function IconButton({
    icon,
    label,
    active,
    size,
    className,
    ...rest
  }) {
    return /*#__PURE__*/React.createElement("button", _extends({
      type: "button",
      className: cx('icon-btn', active && 'is-active', className),
      "aria-label": label,
      title: label
    }, rest), /*#__PURE__*/React.createElement(Icon, {
      name: icon,
      size: size || 20
    }));
  }

  /* ---------- поверхности ---------- */
  /* blur — реальный backdrop-filter (только крупные плоскости, бюджет §P1);
     sheen — спекуляр по курсору */
  function Card({
    as,
    className,
    glow,
    blur,
    interactive,
    children,
    ...rest
  }) {
    const Tag = as || 'div';
    const ref = useSpecular(!!glow);
    return /*#__PURE__*/React.createElement(Tag, _extends({
      ref: glow ? ref : undefined,
      className: cx('card', glow && 'card--sheen', blur && 'card--blur', interactive && 'card--interactive', className)
    }, rest), children);
  }
  function Chip({
    icon,
    children,
    tone,
    className
  }) {
    return /*#__PURE__*/React.createElement("span", {
      className: cx('chip', tone && 'chip--' + tone, className)
    }, icon ? /*#__PURE__*/React.createElement(Icon, {
      name: icon,
      size: 14
    }) : null, /*#__PURE__*/React.createElement("span", null, children));
  }
  function Pill({
    tone,
    children
  }) {
    return /*#__PURE__*/React.createElement("span", {
      className: cx('pill', 'pill--' + (tone || 'idle'))
    }, children);
  }
  function Kbd({
    children
  }) {
    return /*#__PURE__*/React.createElement("kbd", {
      className: "kbd"
    }, children);
  }

  /* ---------- поле ввода ---------- */
  function Field({
    value,
    onChange,
    onKeyDown,
    placeholder,
    status,
    suffix,
    disabled,
    inputRef,
    ariaLabel,
    id,
    describedBy,
    inputMode,
    autoFocus
  }) {
    const filled = String(value || '').length > 0;
    return /*#__PURE__*/React.createElement("div", {
      className: cx('field', filled && 'is-filled', status && 'is-' + status, disabled && 'is-disabled')
    }, /*#__PURE__*/React.createElement("input", {
      ref: inputRef,
      id: id,
      className: "field-input",
      type: "text",
      inputMode: inputMode || 'text',
      autoComplete: "off",
      autoCapitalize: "off",
      spellCheck: "false",
      enterKeyHint: "done",
      placeholder: placeholder || 'Ответ',
      value: value,
      disabled: disabled,
      onChange: onChange,
      onKeyDown: onKeyDown,
      "aria-label": ariaLabel,
      "aria-describedby": describedBy,
      autoFocus: autoFocus
    }), suffix ? /*#__PURE__*/React.createElement("span", {
      className: "field-suffix"
    }, suffix) : null);
  }

  /* ---------- сегментированный переключатель ---------- */
  function Segmented({
    items,
    value,
    onChange,
    label
  }) {
    const index = Math.max(0, items.findIndex(i => i.value === value));
    return /*#__PURE__*/React.createElement("div", {
      className: "segmented",
      role: "radiogroup",
      "aria-label": label,
      style: {
        '--i': index,
        '--n': items.length
      }
    }, /*#__PURE__*/React.createElement("span", {
      className: "segmented-thumb",
      "aria-hidden": "true"
    }), items.map(item => /*#__PURE__*/React.createElement("button", {
      key: item.value,
      type: "button",
      role: "radio",
      "aria-checked": item.value === value,
      "aria-label": item.label || item.text,
      className: cx('segmented-item', item.value === value && 'is-active'),
      onClick: () => onChange(item.value),
      title: item.label
    }, item.icon ? /*#__PURE__*/React.createElement(Icon, {
      name: item.icon,
      size: 16
    }) : null, /*#__PURE__*/React.createElement("span", null, item.text))));
  }
  function Switch({
    checked,
    onChange,
    label
  }) {
    return /*#__PURE__*/React.createElement("button", {
      type: "button",
      role: "switch",
      "aria-checked": checked,
      "aria-label": label,
      className: cx('switch', checked && 'is-on'),
      onClick: () => onChange(!checked)
    }, /*#__PURE__*/React.createElement("span", {
      className: "switch-thumb"
    }));
  }

  /* ---------- мини-бар ---------- */
  /* Единый порог тона для колец, полос и пилюль: цвет говорит о качестве,
     а не «об ошибке». Красный — только ниже 40 %, иначе на 56 % результата
     появлялась тревожная терракота вместо спокойного янтаря. */
  const toneOf = p => p === null || p === undefined ? 'idle' : p >= 85 ? 'ok' : p >= 40 ? 'warn' : 'err';
  function Meter({
    value,
    tone,
    label
  }) {
    const pct = value === null || value === undefined ? 0 : Math.max(2, Math.min(100, value));
    const t = tone || toneOf(value);
    return /*#__PURE__*/React.createElement("span", {
      className: "meter",
      "data-tone": t,
      title: label
    }, /*#__PURE__*/React.createElement("span", {
      className: "meter-fill",
      style: {
        '--w': pct + '%'
      }
    }));
  }

  /* ---------- аккордеон ---------- */
  function Accordion({
    title,
    meta,
    open,
    onToggle,
    children,
    tone
  }) {
    const id = React.useId ? React.useId() : 'acc-' + title;
    return /*#__PURE__*/React.createElement("div", {
      className: cx('acc', open && 'is-open', tone && 'acc--' + tone)
    }, /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "acc-head",
      onClick: onToggle,
      "aria-expanded": open,
      "aria-controls": id
    }, /*#__PURE__*/React.createElement("span", {
      className: "acc-title"
    }, title), meta ? /*#__PURE__*/React.createElement("span", {
      className: "acc-meta"
    }, meta) : null, /*#__PURE__*/React.createElement("span", {
      className: "acc-chev"
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "chevronDown",
      size: 16
    }))), /*#__PURE__*/React.createElement("div", {
      className: "acc-body",
      id: id,
      hidden: !open
    }, /*#__PURE__*/React.createElement("div", {
      className: "acc-inner"
    }, children)));
  }

  /* ---------- диалог / bottom sheet ---------- */
  function Sheet({
    open,
    onClose,
    title,
    children,
    footer,
    tone
  }) {
    const {
      mounted,
      closing
    } = usePresence(open, 180);
    const panelRef = React.useRef(null);
    const reduced = useReducedMotion();
    useScrollLock(mounted);
    React.useEffect(() => {
      if (!mounted) return undefined;
      const onKey = e => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          onClose();
        }
        if (e.key === 'Tab' && panelRef.current) {
          const nodes = panelRef.current.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
          if (!nodes.length) return;
          const first = nodes[0];
          const last = nodes[nodes.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      };
      document.addEventListener('keydown', onKey, true);
      const t = setTimeout(() => {
        if (!panelRef.current) return;
        const target = panelRef.current.querySelector('[data-autofocus]') || panelRef.current.querySelector('button');
        if (target) target.focus({
          preventScroll: true
        });
      }, reduced ? 0 : 60);
      return () => {
        document.removeEventListener('keydown', onKey, true);
        clearTimeout(t);
      };
    }, [mounted, onClose, reduced]);
    if (!mounted) return null;
    return /*#__PURE__*/React.createElement("div", {
      className: cx('sheet-wrap', closing && 'is-closing')
    }, /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "sheet-backdrop",
      "aria-label": "\u0417\u0430\u043A\u0440\u044B\u0442\u044C",
      onClick: onClose,
      tabIndex: -1
    }), /*#__PURE__*/React.createElement("div", {
      className: "sheet",
      role: "dialog",
      "aria-modal": "true",
      "aria-label": title,
      ref: panelRef,
      "data-tone": tone
    }, /*#__PURE__*/React.createElement("div", {
      className: "sheet-grab",
      "aria-hidden": "true"
    }), /*#__PURE__*/React.createElement("div", {
      className: "sheet-head"
    }, /*#__PURE__*/React.createElement("h2", {
      className: "sheet-title"
    }, title), /*#__PURE__*/React.createElement(IconButton, {
      icon: "x",
      label: "\u0417\u0430\u043A\u0440\u044B\u0442\u044C",
      onClick: onClose
    })), /*#__PURE__*/React.createElement("div", {
      className: "sheet-body"
    }, children), footer ? /*#__PURE__*/React.createElement("div", {
      className: "sheet-foot"
    }, footer) : null));
  }

  /* ---------- тосты ---------- */
  function ToastHost({
    items
  }) {
    return /*#__PURE__*/React.createElement("div", {
      className: "toast-host",
      role: "status",
      "aria-live": "polite"
    }, items.map(t => /*#__PURE__*/React.createElement("div", {
      key: t.id,
      className: cx('toast', t.tone && 'toast--' + t.tone)
    }, /*#__PURE__*/React.createElement(Icon, {
      name: t.tone === 'err' ? 'x' : t.icon || 'checkCircle',
      size: 16
    }), /*#__PURE__*/React.createElement("span", null, t.text))));
  }

  /* ---------- пустые состояния ---------- */
  function Empty({
    icon,
    title,
    text,
    children
  }) {
    return /*#__PURE__*/React.createElement("div", {
      className: "empty"
    }, /*#__PURE__*/React.createElement("span", {
      className: "empty-ico"
    }, /*#__PURE__*/React.createElement(Icon, {
      name: icon || 'layers',
      size: 22
    })), /*#__PURE__*/React.createElement("p", {
      className: "empty-title"
    }, title), text ? /*#__PURE__*/React.createElement("p", {
      className: "empty-text"
    }, text) : null, children);
  }
  function ErrorNote({
    text,
    onRetry
  }) {
    return /*#__PURE__*/React.createElement("div", {
      className: "error-note",
      role: "alert"
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "x",
      size: 16
    }), /*#__PURE__*/React.createElement("span", null, text), onRetry ? /*#__PURE__*/React.createElement(Button, {
      size: "sm",
      variant: "quiet",
      onClick: onRetry
    }, "\u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C") : null);
  }

  /* ===== 06-views.jsx ===== */
  /* ============================================================
     06-views.jsx — экраны: Home / Train / Test / Result / Stats
     ============================================================ */

  /* toneOf — в 05-ui.jsx (рядом с Meter), чтобы порог был один на всё приложение */
  const statusWord = p => p === null || p === undefined ? 'нет данных' : p >= 85 ? 'уверенно' : p >= 60 ? 'закрепить' : 'повторить';
  const monthNames = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];

  /* вторая строка H1 — табло. Ширина резервируется по самому длинному слову */
  /* вторая строка H1 — золотой курсив: строчные, потому что серифная
     антиква в капители на 66px читается как плакат, а не как заголовок */
  const FLAP_WORDS = ['без повторов', 'без зубрёжки', 'без воды'];
  const shortDate = ts => {
    const d = new Date(ts);
    return `${d.getDate()} ${monthNames[d.getMonth()]}`;
  };

  /* ============================================================
     ГЛАВНАЯ
     ============================================================ */
  function HomeView({
    store,
    totals,
    onStart,
    onTest,
    onResume,
    onNav
  }) {
    const session = store.session;
    const lastTopic = session && session.topic ? session.topic : 'mix';
    const lastTitle = lastTopic === 'mix' ? 'Все темы' : TOPICS[lastTopic].short;
    const streak = store.streak || {
      cur: 0,
      best: 0
    };
    const hasData = totals.att > 0;
    const reduced = useReducedMotion();
    const heroRef = React.useRef(null);
    return /*#__PURE__*/React.createElement("div", {
      className: "screen screen--home"
    }, /*#__PURE__*/React.createElement("section", {
      className: "hero",
      ref: heroRef
    }, /*#__PURE__*/React.createElement(BitsField, {
      hostRef: heroRef
    }), /*#__PURE__*/React.createElement("div", {
      className: "hero-copy"
    }, /*#__PURE__*/React.createElement(Reveal, {
      index: 0,
      className: "hero-brandline"
    }, /*#__PURE__*/React.createElement(LogoAnchor, null), /*#__PURE__*/React.createElement(Chip, {
      icon: "spark"
    }, "\u041E\u0413\u042D \xB7 \u0438\u043D\u0444\u043E\u0440\u043C\u0430\u0442\u0438\u043A\u0430 \xB7 9 \u043A\u043B\u0430\u0441\u0441")), /*#__PURE__*/React.createElement("h1", {
      className: "hero-title"
    }, /*#__PURE__*/React.createElement("span", {
      className: "fold-line"
    }, /*#__PURE__*/React.createElement(Fold, {
      text: "\u041E\u0413\u042D \u043F\u043E \u0438\u043D\u0444\u043E\u0440\u043C\u0430\u0442\u0438\u043A\u0435"
    })), /*#__PURE__*/React.createElement(SplitFlap, {
      words: FLAP_WORDS,
      interval: 3200
    })), /*#__PURE__*/React.createElement(Reveal, {
      index: 2,
      as: "p",
      className: "hero-sub"
    }, "\u041D\u043E\u0432\u044B\u0435 \u0447\u0438\u0441\u043B\u0430 \u0432 \u043A\u0430\u0436\u0434\u043E\u043C \u0437\u0430\u0434\u0430\u043D\u0438\u0438 \u2014 \u0437\u0430\u0443\u0447\u0438\u0442\u044C \u043E\u0442\u0432\u0435\u0442\u044B \u043D\u0435\u0432\u043E\u0437\u043C\u043E\u0436\u043D\u043E."), /*#__PURE__*/React.createElement(Reveal, {
      index: 3,
      className: "hero-actions"
    }, /*#__PURE__*/React.createElement(Button, {
      variant: "primary",
      size: "lg",
      iconRight: "arrowRight",
      onClick: () => onStart('mix')
    }, "\u0422\u0440\u0435\u043D\u0438\u0440\u043E\u0432\u043A\u0430"), /*#__PURE__*/React.createElement(Button, {
      variant: "glass",
      size: "lg",
      icon: "play",
      onClick: onTest
    }, "\u041C\u0438\u043D\u0438-\u0442\u0435\u0441\u0442")), /*#__PURE__*/React.createElement(Reveal, {
      index: 4,
      className: "hero-metrics"
    }, /*#__PURE__*/React.createElement("span", {
      className: "hero-metric"
    }, /*#__PURE__*/React.createElement("span", {
      className: "hero-metric-k"
    }, "\u0422\u043E\u0447\u043D\u043E\u0441\u0442\u044C"), /*#__PURE__*/React.createElement("span", {
      className: "hero-metric-v"
    }, hasData ? totals.pct + '%' : '—')), /*#__PURE__*/React.createElement("span", {
      className: "hero-div",
      "aria-hidden": "true"
    }), /*#__PURE__*/React.createElement("span", {
      className: "hero-metric"
    }, /*#__PURE__*/React.createElement("span", {
      className: "hero-metric-k"
    }, "\u041E\u0442\u0432\u0435\u0442\u043E\u0432"), /*#__PURE__*/React.createElement("span", {
      className: "hero-metric-v"
    }, totals.att)), /*#__PURE__*/React.createElement("span", {
      className: "hero-div",
      "aria-hidden": "true"
    }), /*#__PURE__*/React.createElement("span", {
      className: "hero-metric"
    }, /*#__PURE__*/React.createElement("span", {
      className: "hero-metric-k"
    }, "\u0421\u0435\u0440\u0438\u044F"), /*#__PURE__*/React.createElement("span", {
      className: "hero-metric-v"
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "flame",
      size: 15
    }), streak.cur)))), /*#__PURE__*/React.createElement(Reveal, {
      index: 2,
      className: "hero-aside"
    }, /*#__PURE__*/React.createElement(Card, {
      glow: true,
      blur: true,
      className: "continue-card"
    }, /*#__PURE__*/React.createElement("div", {
      className: "continue-head"
    }, /*#__PURE__*/React.createElement("span", {
      className: "eyebrow"
    }, "\u041F\u0440\u043E\u0434\u043E\u043B\u0436\u0438\u0442\u044C"), /*#__PURE__*/React.createElement(Chip, {
      icon: "flame",
      tone: "warm"
    }, streak.cur)), /*#__PURE__*/React.createElement("div", {
      className: "continue-main"
    }, /*#__PURE__*/React.createElement(Ring, {
      value: hasData ? totals.pct : null,
      size: 96,
      stroke: 8,
      label: "\u0442\u043E\u0447\u043D\u043E\u0441\u0442\u044C"
    }), /*#__PURE__*/React.createElement("div", {
      className: "continue-text"
    }, /*#__PURE__*/React.createElement("p", {
      className: "continue-topic"
    }, hasData ? lastTitle : 'Первая тема'), /*#__PURE__*/React.createElement("p", {
      className: "continue-sub"
    }, session && session.total ? `${session.ok} из ${session.total} верно` : 'без спешки и повторов'))), /*#__PURE__*/React.createElement("div", {
      className: "continue-foot"
    }, /*#__PURE__*/React.createElement(Button, {
      variant: hasData ? 'soft' : 'primary',
      full: true,
      iconRight: "arrowRight",
      onClick: () => onResume(lastTopic)
    }, hasData ? 'Продолжить' : 'Начать'))))), /*#__PURE__*/React.createElement("section", {
      className: "section",
      "aria-labelledby": "topics-title"
    }, /*#__PURE__*/React.createElement("div", {
      className: "section-head"
    }, /*#__PURE__*/React.createElement("h2", {
      id: "topics-title",
      className: "section-title"
    }, /*#__PURE__*/React.createElement(Fold, {
      text: "\u0422\u0435\u043C\u044B"
    })), /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "link",
      onClick: () => onNav('stats')
    }, "\u0421\u0442\u0430\u0442\u0438\u0441\u0442\u0438\u043A\u0430", /*#__PURE__*/React.createElement(Icon, {
      name: "chevronRight",
      size: 14
    }))), /*#__PURE__*/React.createElement("div", {
      className: "topic-grid"
    }, TOPIC_ORDER.map((key, i) => {
      const t = TOPICS[key];
      const st = topicStat(store, key);
      return /*#__PURE__*/React.createElement(Reveal, {
        index: i + 1,
        key: key
      }, /*#__PURE__*/React.createElement(Card, {
        as: "button",
        glow: true,
        interactive: true,
        className: "topic-card",
        onClick: () => onStart(key),
        "aria-label": `Тренировка: ${t.name}`
      }, /*#__PURE__*/React.createElement("span", {
        className: "topic-glyph"
      }, /*#__PURE__*/React.createElement(Icon, {
        name: t.icon,
        size: 20
      })), /*#__PURE__*/React.createElement("span", {
        className: "topic-body"
      }, /*#__PURE__*/React.createElement("span", {
        className: "topic-name"
      }, t.name), /*#__PURE__*/React.createElement("span", {
        className: "topic-blurb"
      }, t.blurb)), /*#__PURE__*/React.createElement("span", {
        className: "topic-ring"
      }, /*#__PURE__*/React.createElement(Ring, {
        value: st.pct,
        size: 54,
        stroke: 5
      }, /*#__PURE__*/React.createElement("span", {
        className: "ring-mini"
      }, st.pct === null ? /*#__PURE__*/React.createElement(Icon, {
        name: "dot",
        size: 12
      }) : st.pct + '%'))), /*#__PURE__*/React.createElement("span", {
        className: "topic-foot"
      }, /*#__PURE__*/React.createElement("span", {
        className: "topic-count"
      }, st.att ? `${st.ok} / ${st.att}` : 'нет данных'), /*#__PURE__*/React.createElement("span", {
        className: "topic-go"
      }, /*#__PURE__*/React.createElement(Icon, {
        name: "arrowRight",
        size: 16
      })))));
    }))), /*#__PURE__*/React.createElement(Reveal, {
      index: 2,
      className: "home-note"
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "clock",
      size: 16
    }), /*#__PURE__*/React.createElement("span", null, "\u041E\u0434\u043D\u0430 \u0441\u0435\u0441\u0441\u0438\u044F \u2014 5\u20137 \u043C\u0438\u043D\u0443\u0442, \u043F\u043E\u0442\u043E\u043C \u0440\u0430\u0437\u0431\u043E\u0440")));
  }

  /* ============================================================
     ТРЕНИРОВКА
     ============================================================ */
  function TrainView({
    train,
    onAnswer,
    onNext,
    onSkip,
    onExit,
    onOpenStats,
    onDock
  }) {
    const task = train.task;
    const [draft, setDraft] = React.useState('');
    const [hintOpen, setHintOpen] = React.useState(false);
    const [solOpen, setSolOpen] = React.useState(false);
    const [needAnswer, setNeedAnswer] = React.useState(false);
    const [dock, setDock] = React.useState(false);
    const inputRef = React.useRef(null);
    const rowRef = React.useRef(null);
    const taskKey = task ? task.prompt : '';

    /* нижняя панель ответа: появляется, когда поле ушло за верхний край
       (мобильный ввод «на ходу»), и уезжает, когда поле снова в кадре */
    React.useEffect(() => {
      let raf = 0;
      const check = () => {
        raf = 0;
        const el = rowRef.current;
        if (!el || !window.matchMedia('(max-width: 900px)').matches) {
          setDock(false);
          return;
        }
        const rect = el.getBoundingClientRect();
        setDock(rect.bottom < 96);
      };
      const onScroll = () => {
        if (!raf) raf = requestAnimationFrame(check);
      };
      window.addEventListener('scroll', onScroll, {
        passive: true
      });
      window.addEventListener('resize', onScroll);
      check();
      return () => {
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onScroll);
        if (raf) cancelAnimationFrame(raf);
        setDock(false);
      };
    }, [taskKey]);
    React.useEffect(() => {
      if (onDock) onDock(dock);
    }, [dock, onDock]);
    React.useEffect(() => {
      setDraft('');
      setHintOpen(false);
      setSolOpen(false);
      setNeedAnswer(false);
      const t = setTimeout(() => {
        if (inputRef.current) inputRef.current.focus({
          preventScroll: true
        });
      }, 60);
      return () => clearTimeout(t);
    }, [taskKey]);
    if (!task) {
      return /*#__PURE__*/React.createElement("div", {
        className: "screen"
      }, /*#__PURE__*/React.createElement(Empty, {
        icon: "layers",
        title: "\u0417\u0430\u0434\u0430\u043D\u0438\u0435 \u043D\u0435 \u0432\u044B\u0431\u0440\u0430\u043D\u043E",
        text: "\u0412\u0435\u0440\u043D\u0438\u0442\u0435\u0441\u044C \u043D\u0430 \u0433\u043B\u0430\u0432\u043D\u0443\u044E \u0438 \u0432\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0442\u0435\u043C\u0443."
      }, /*#__PURE__*/React.createElement(Button, {
        variant: "primary",
        onClick: onExit
      }, "\u041D\u0430 \u0433\u043B\u0430\u0432\u043D\u0443\u044E")));
    }
    const checked = train.checked;
    const ok = train.ok;
    const topic = TOPICS[task.topic];
    const submit = () => {
      if (checked) {
        onNext();
        return;
      }
      if (!String(draft).trim()) {
        setNeedAnswer(true);
        if (inputRef.current) inputRef.current.focus();
        return;
      }
      setNeedAnswer(false);
      onAnswer(draft);
    };
    const onKey = e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        submit();
      }
    };
    return /*#__PURE__*/React.createElement("div", {
      className: "screen screen--train"
    }, /*#__PURE__*/React.createElement("div", {
      className: "screen-bar"
    }, /*#__PURE__*/React.createElement(IconButton, {
      icon: "arrowLeft",
      label: "\u041D\u0430 \u0433\u043B\u0430\u0432\u043D\u0443\u044E",
      onClick: onExit
    }), /*#__PURE__*/React.createElement("div", {
      className: "bar-chips"
    }, /*#__PURE__*/React.createElement(Chip, {
      icon: topic.icon
    }, topic.short), /*#__PURE__*/React.createElement("span", {
      className: "bar-sub"
    }, task.sub)), /*#__PURE__*/React.createElement("div", {
      className: "score",
      title: "\u0412\u0435\u0440\u043D\u043E \u0438\u0437 \u0432\u0441\u0435\u0445"
    }, /*#__PURE__*/React.createElement("span", {
      className: "score-ok"
    }, train.okCount), /*#__PURE__*/React.createElement("span", {
      className: "score-sep"
    }, "/"), /*#__PURE__*/React.createElement("span", {
      className: "score-all"
    }, train.total))), /*#__PURE__*/React.createElement(Reveal, {
      key: taskKey,
      index: 0,
      className: "task-wrap"
    }, /*#__PURE__*/React.createElement(Card, {
      blur: true,
      className: "task-card",
      "data-state": checked ? ok ? 'ok' : 'err' : 'idle'
    }, /*#__PURE__*/React.createElement("div", {
      className: "task-top"
    }, /*#__PURE__*/React.createElement("span", {
      className: "eyebrow"
    }, checked ? ok ? 'Верно' : 'Мимо' : 'Задание'), /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "link link--quiet",
      onClick: onOpenStats
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "chart",
      size: 14
    }), "\u041F\u0440\u043E\u0433\u0440\u0435\u0441\u0441")), /*#__PURE__*/React.createElement(Rich, {
      html: task.prompt,
      className: "task-text"
    }), /*#__PURE__*/React.createElement("div", {
      className: "answer-row",
      ref: rowRef
    }, /*#__PURE__*/React.createElement(Field, {
      inputRef: inputRef,
      value: checked ? train.given : draft,
      onChange: e => {
        setDraft(e.target.value);
        if (needAnswer) setNeedAnswer(false);
      },
      onKeyDown: onKey,
      placeholder: "\u041E\u0442\u0432\u0435\u0442",
      ariaLabel: "\u041E\u0442\u0432\u0435\u0442 \u043D\u0430 \u0437\u0430\u0434\u0430\u043D\u0438\u0435",
      disabled: checked,
      status: checked ? ok ? 'ok' : 'err' : needAnswer ? 'err' : null,
      suffix: checked ? /*#__PURE__*/React.createElement(Icon, {
        name: ok ? 'check' : 'x',
        size: 18
      }) : null,
      describedBy: "train-feedback"
    }), /*#__PURE__*/React.createElement(Button, {
      variant: "primary",
      onClick: submit,
      iconRight: checked ? 'arrowRight' : null
    }, checked ? 'Дальше' : 'Проверить')), needAnswer ? /*#__PURE__*/React.createElement("p", {
      className: "field-error"
    }, "\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u043E\u0442\u0432\u0435\u0442 \u0438\u043B\u0438 \u043E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u043F\u043E\u0434\u0441\u043A\u0430\u0437\u043A\u0443") : null, /*#__PURE__*/React.createElement("div", {
      className: "task-tools"
    }, /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: cx('tool', hintOpen && 'is-open'),
      onClick: () => setHintOpen(v => !v),
      "aria-expanded": hintOpen,
      title: "Tab \u2014 \u043F\u043E\u0434\u0441\u043A\u0430\u0437\u043A\u0430"
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "bulb",
      size: 16
    }), "\u041F\u043E\u0434\u0441\u043A\u0430\u0437\u043A\u0430"), /*#__PURE__*/React.createElement("span", {
      className: "grow"
    }), !checked ? /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "tool",
      onClick: onSkip
    }, "\u041F\u0440\u043E\u043F\u0443\u0441\u0442\u0438\u0442\u044C") : null), hintOpen && !checked ? /*#__PURE__*/React.createElement("div", {
      className: "hint-block"
    }, /*#__PURE__*/React.createElement(Rich, {
      html: task.hint
    })) : null), /*#__PURE__*/React.createElement("div", {
      className: "feedback-live",
      "aria-live": "polite"
    }, checked ? ok ? 'Верно. ' + task.answer : 'Мимо. Правильный ответ: ' + task.answer : ''), checked ? /*#__PURE__*/React.createElement("div", {
      className: 'feedback feedback--' + (ok ? 'ok' : 'err'),
      id: "train-feedback"
    }, /*#__PURE__*/React.createElement("div", {
      className: "feedback-head"
    }, /*#__PURE__*/React.createElement("span", {
      className: "feedback-badge"
    }, /*#__PURE__*/React.createElement(Icon, {
      name: ok ? 'check' : 'x',
      size: 15
    })), /*#__PURE__*/React.createElement("span", {
      className: "feedback-title"
    }, ok ? 'Верно' : 'Мимо'), /*#__PURE__*/React.createElement("span", {
      className: "feedback-answer"
    }, "\u043E\u0442\u0432\u0435\u0442 ", /*#__PURE__*/React.createElement("b", null, task.answer))), /*#__PURE__*/React.createElement(Accordion, {
      title: "\u0420\u0430\u0437\u0431\u043E\u0440",
      meta: ok ? 'по шагам' : 'где ошибка',
      open: solOpen,
      onToggle: () => setSolOpen(v => !v),
      tone: ok ? 'ok' : 'err'
    }, /*#__PURE__*/React.createElement(Rich, {
      html: task.solution,
      className: "solution"
    }))) : null), /*#__PURE__*/React.createElement("div", {
      className: "train-hints",
      "aria-hidden": "true"
    }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement(Kbd, null, "Enter"), " \u043F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C"), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement(Kbd, null, "Tab"), " \u043F\u043E\u0434\u0441\u043A\u0430\u0437\u043A\u0430"), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement(Kbd, null, "Esc"), " \u0433\u043B\u0430\u0432\u043D\u0430\u044F")), dock ? /*#__PURE__*/React.createElement("div", {
      className: "dock is-open"
    }, /*#__PURE__*/React.createElement(Field, {
      value: checked ? train.given : draft,
      onChange: e => {
        setDraft(e.target.value);
        if (needAnswer) setNeedAnswer(false);
      },
      onKeyDown: onKey,
      placeholder: "\u041E\u0442\u0432\u0435\u0442",
      ariaLabel: "\u041E\u0442\u0432\u0435\u0442 \u043D\u0430 \u0437\u0430\u0434\u0430\u043D\u0438\u0435 (\u043F\u0430\u043D\u0435\u043B\u044C)",
      disabled: checked,
      status: checked ? ok ? 'ok' : 'err' : null
    }), checked ? /*#__PURE__*/React.createElement("span", {
      className: "dock-state"
    }, ok ? 'Верно' : 'Мимо') : null, /*#__PURE__*/React.createElement(Button, {
      variant: "primary",
      onClick: submit,
      iconRight: checked ? 'arrowRight' : null
    }, checked ? 'Дальше' : 'Проверить')) : null);
  }

  /* ============================================================
     МИНИ-ТЕСТ
     ============================================================ */
  function TestView({
    test,
    onAnswer,
    onQuit,
    onExit,
    askQuit,
    onAskQuit
  }) {
    const [draft, setDraft] = React.useState('');
    const [err, setErr] = React.useState('');
    const inputRef = React.useRef(null);
    const task = test.tasks[test.idx];
    React.useEffect(() => {
      setDraft('');
      setErr('');
      const t = setTimeout(() => {
        if (inputRef.current) inputRef.current.focus({
          preventScroll: true
        });
      }, 70);
      return () => clearTimeout(t);
    }, [test.idx]);
    if (!task) return null;
    const last = test.idx === test.tasks.length - 1;
    const submit = () => {
      if (!String(draft).trim()) {
        setErr('Пустой ответ');
        if (inputRef.current) inputRef.current.focus();
        return;
      }
      onAnswer(draft);
    };
    return /*#__PURE__*/React.createElement("div", {
      className: "screen screen--test"
    }, /*#__PURE__*/React.createElement("div", {
      className: "screen-bar"
    }, /*#__PURE__*/React.createElement(IconButton, {
      icon: "x",
      label: "\u041F\u0440\u0435\u0440\u0432\u0430\u0442\u044C \u0442\u0435\u0441\u0442",
      onClick: () => onAskQuit(true)
    }), /*#__PURE__*/React.createElement("div", {
      className: "bar-chips"
    }, /*#__PURE__*/React.createElement(Chip, {
      icon: "target"
    }, "\u041C\u0438\u043D\u0438-\u0442\u0435\u0441\u0442"), /*#__PURE__*/React.createElement("span", {
      className: "bar-sub"
    }, TOPICS[task.topic].short)), /*#__PURE__*/React.createElement("div", {
      className: "score"
    }, /*#__PURE__*/React.createElement("span", {
      className: "score-ok"
    }, test.idx + 1), /*#__PURE__*/React.createElement("span", {
      className: "score-sep"
    }, "/"), /*#__PURE__*/React.createElement("span", {
      className: "score-all"
    }, test.tasks.length))), /*#__PURE__*/React.createElement("div", {
      className: "dots",
      "aria-label": `Задание ${test.idx + 1} из ${test.tasks.length}`
    }, test.tasks.map((t, i) => {
      /* полоски кодируют исход: зелёная — верно, красная — мимо,
         золотая — текущее. Раньше все пройденные были одинаковыми. */
      const a = test.answers[i];
      return /*#__PURE__*/React.createElement("span", {
        key: i,
        className: cx('dot', i < test.idx && 'is-done', a && (a.ok ? 'is-ok' : 'is-err'), i === test.idx && 'is-current'),
        title: a ? `Задание ${i + 1}: ${a.ok ? 'верно' : 'мимо'}` : `Задание ${i + 1}`
      });
    })), /*#__PURE__*/React.createElement(Reveal, {
      key: test.idx,
      index: 0,
      className: "task-wrap"
    }, /*#__PURE__*/React.createElement(Card, {
      blur: true,
      className: "task-card"
    }, /*#__PURE__*/React.createElement("div", {
      className: "task-top"
    }, /*#__PURE__*/React.createElement("span", {
      className: "eyebrow"
    }, "\u0417\u0430\u0434\u0430\u043D\u0438\u0435 ", test.idx + 1), /*#__PURE__*/React.createElement("span", {
      className: "task-sub"
    }, task.sub)), /*#__PURE__*/React.createElement(Rich, {
      html: task.prompt,
      className: "task-text"
    }), /*#__PURE__*/React.createElement("div", {
      className: "answer-row"
    }, /*#__PURE__*/React.createElement(Field, {
      inputRef: inputRef,
      value: draft,
      onChange: e => {
        setDraft(e.target.value);
        if (err) setErr('');
      },
      onKeyDown: e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          submit();
        }
      },
      placeholder: "\u041E\u0442\u0432\u0435\u0442",
      ariaLabel: "\u041E\u0442\u0432\u0435\u0442 \u043D\u0430 \u0437\u0430\u0434\u0430\u043D\u0438\u0435",
      status: err ? 'err' : null
    }), /*#__PURE__*/React.createElement(Button, {
      variant: "primary",
      onClick: submit,
      iconRight: last ? 'check' : 'arrowRight'
    }, last ? 'Завершить' : 'Дальше')), /*#__PURE__*/React.createElement("p", {
      className: "test-note"
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "clock",
      size: 14
    }), "\u0420\u0430\u0437\u0431\u043E\u0440 \u2014 \u0432 \u043A\u043E\u043D\u0446\u0435 \u0442\u0435\u0441\u0442\u0430"), err ? /*#__PURE__*/React.createElement("p", {
      className: "field-error"
    }, err, " \u2014 \u0432\u0432\u0435\u0434\u0438\u0442\u0435 \u0447\u0438\u0441\u043B\u043E \u0438\u043B\u0438 \u0441\u043B\u043E\u0432\u043E") : null)), /*#__PURE__*/React.createElement("div", {
      className: "train-hints",
      "aria-hidden": "true"
    }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement(Kbd, null, "Enter"), " \u0434\u0430\u043B\u044C\u0448\u0435"), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement(Kbd, null, "Esc"), " \u0432\u044B\u0445\u043E\u0434")), /*#__PURE__*/React.createElement(Sheet, {
      open: askQuit,
      onClose: () => onAskQuit(false),
      title: "\u041F\u0440\u0435\u0440\u0432\u0430\u0442\u044C \u0442\u0435\u0441\u0442?",
      footer: /*#__PURE__*/React.createElement("div", {
        className: "row-actions"
      }, /*#__PURE__*/React.createElement(Button, {
        variant: "quiet",
        onClick: () => onAskQuit(false)
      }, "\u041F\u0440\u043E\u0434\u043E\u043B\u0436\u0438\u0442\u044C"), /*#__PURE__*/React.createElement(Button, {
        variant: "danger",
        onClick: () => {
          onAskQuit(false);
          onQuit();
        }
      }, "\u041F\u0440\u0435\u0440\u0432\u0430\u0442\u044C"))
    }, /*#__PURE__*/React.createElement("p", {
      className: "sheet-text"
    }, "\u041E\u0442\u0432\u0435\u0442\u044B \u044D\u0442\u043E\u0439 \u043F\u043E\u043F\u044B\u0442\u043A\u0438 \u043D\u0435 \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u0442\u0441\u044F.")));
  }

  /* ============================================================
     РЕЗУЛЬТАТ
     ============================================================ */
  function ResultView({
    result,
    onAgain,
    onStats
  }) {
    const [openIdx, setOpenIdx] = React.useState(-1);
    const pct = result.total ? Math.round(result.score / result.total * 100) : 0;
    const mistakes = result.answers.filter(a => !a.ok);
    const tone = toneOf(pct);
    return /*#__PURE__*/React.createElement("div", {
      className: "screen screen--result"
    }, /*#__PURE__*/React.createElement(Reveal, {
      index: 0
    }, /*#__PURE__*/React.createElement(Card, {
      blur: true,
      className: "result-hero",
      "data-tone": tone
    }, /*#__PURE__*/React.createElement("div", {
      className: "result-ring"
    }, /*#__PURE__*/React.createElement(Ring, {
      value: pct,
      size: 176,
      stroke: 11,
      label: "\u0432\u0435\u0440\u043D\u044B\u0445",
      tone: tone
    })), /*#__PURE__*/React.createElement("div", {
      className: "result-copy"
    }, /*#__PURE__*/React.createElement("span", {
      className: "eyebrow"
    }, "\u041C\u0438\u043D\u0438-\u0442\u0435\u0441\u0442 \u0437\u0430\u0432\u0435\u0440\u0448\u0451\u043D"), /*#__PURE__*/React.createElement("h1", {
      className: "result-title"
    }, result.score, " \u0438\u0437 ", result.total), /*#__PURE__*/React.createElement("p", {
      className: "result-sub"
    }, pct >= 85 ? 'Уверенный уровень.' : pct >= 60 ? 'База есть, часть тем закрепить.' : 'Начать стоит с тренировки.')), /*#__PURE__*/React.createElement("div", {
      className: "result-actions"
    }, /*#__PURE__*/React.createElement(Button, {
      variant: "primary",
      icon: "refresh",
      onClick: onAgain
    }, "\u0415\u0449\u0451 \u0440\u0430\u0437"), /*#__PURE__*/React.createElement(Button, {
      variant: "ghost",
      icon: "chart",
      onClick: onStats
    }, "\u041A \u0441\u0442\u0430\u0442\u0438\u0441\u0442\u0438\u043A\u0435")))), /*#__PURE__*/React.createElement("div", {
      className: "result-cols"
    }, /*#__PURE__*/React.createElement(Reveal, {
      index: 1,
      className: "section"
    }, /*#__PURE__*/React.createElement("div", {
      className: "section-head"
    }, /*#__PURE__*/React.createElement("h2", {
      className: "section-title"
    }, /*#__PURE__*/React.createElement(Fold, {
      text: "\u041F\u043E \u0442\u0435\u043C\u0430\u043C"
    })), /*#__PURE__*/React.createElement("span", {
      className: "section-note"
    }, mistakes.length ? mistakes.length + ' с ошибкой' : 'без ошибок')), /*#__PURE__*/React.createElement(Card, {
      className: "breakdown"
    }, Object.entries(result.byTopic).map(([key, v]) => {
      const p = Math.round(v.ok / v.att * 100);
      return /*#__PURE__*/React.createElement("div", {
        className: "brow",
        key: key
      }, /*#__PURE__*/React.createElement("span", {
        className: "brow-ico"
      }, /*#__PURE__*/React.createElement(Icon, {
        name: TOPICS[key].icon,
        size: 17
      })), /*#__PURE__*/React.createElement("span", {
        className: "brow-name"
      }, TOPICS[key].short), /*#__PURE__*/React.createElement(Meter, {
        value: p,
        tone: toneOf(p),
        label: `${p}%`
      }), /*#__PURE__*/React.createElement("span", {
        className: "brow-num"
      }, v.ok, "/", v.att));
    }))), /*#__PURE__*/React.createElement(Reveal, {
      index: 2,
      className: "section"
    }, /*#__PURE__*/React.createElement("div", {
      className: "section-head"
    }, /*#__PURE__*/React.createElement("h2", {
      className: "section-title"
    }, /*#__PURE__*/React.createElement(Fold, {
      text: "\u0420\u0430\u0437\u0431\u043E\u0440"
    })), /*#__PURE__*/React.createElement("span", {
      className: "section-note"
    }, "\u0442\u043E\u043B\u044C\u043A\u043E \u043E\u0448\u0438\u0431\u043A\u0438")), mistakes.length ? /*#__PURE__*/React.createElement("div", {
      className: "mistake-list"
    }, mistakes.map((a, i) => /*#__PURE__*/React.createElement(Reveal, {
      index: i,
      key: i
    }, /*#__PURE__*/React.createElement(Accordion, {
      title: `${i + 1}. ${TOPICS[a.task.topic].short}`,
      meta: a.given ? a.given + ' → ' + a.task.answer : '— → ' + a.task.answer,
      open: openIdx === i,
      onToggle: () => setOpenIdx(openIdx === i ? -1 : i),
      tone: "err"
    }, /*#__PURE__*/React.createElement(Rich, {
      html: a.task.prompt,
      className: "task-text task-text--compact"
    }), /*#__PURE__*/React.createElement("div", {
      className: "answer-line"
    }, /*#__PURE__*/React.createElement("span", null, "\u0412\u0430\u0448 \u043E\u0442\u0432\u0435\u0442"), /*#__PURE__*/React.createElement("b", null, a.given || '—'), /*#__PURE__*/React.createElement("span", null, "\u0412\u0435\u0440\u043D\u043E"), /*#__PURE__*/React.createElement("b", null, a.task.answer)), /*#__PURE__*/React.createElement(Rich, {
      html: a.task.solution,
      className: "solution"
    }))))) : /*#__PURE__*/React.createElement(Empty, {
      icon: "checkCircle",
      title: "\u041E\u0448\u0438\u0431\u043E\u043A \u043D\u0435\u0442",
      text: "\u0412\u0441\u0435 \u0434\u0435\u0441\u044F\u0442\u044C \u0437\u0430\u0434\u0430\u043D\u0438\u0439 \u0440\u0435\u0448\u0435\u043D\u044B \u0432\u0435\u0440\u043D\u043E."
    }))));
  }

  /* ============================================================
     СТАТИСТИКА
     ============================================================ */
  function ActivityChart({
    data
  }) {
    const max = Math.max(4, ...data.map(d => d.count));
    const W = 560;
    const H = 132;
    const padX = 4;
    const barW = (W - padX * 2) / data.length;
    const total = data.reduce((a, d) => a + d.count, 0);
    return /*#__PURE__*/React.createElement("div", {
      className: "chart"
    }, /*#__PURE__*/React.createElement("svg", {
      viewBox: `0 0 ${W} ${H}`,
      role: "img",
      "aria-label": `Активность за 14 дней: ${total} ответов`,
      preserveAspectRatio: "none"
    }, [0.25, 0.5, 0.75].map(k => /*#__PURE__*/React.createElement("line", {
      key: k,
      x1: "0",
      x2: W,
      y1: H - 22 - k * (H - 34),
      y2: H - 22 - k * (H - 34),
      className: "chart-grid"
    })), data.map((d, i) => {
      const h = Math.max(d.count ? 5 : 2, d.count / max * (H - 36));
      const x = padX + i * barW + barW * 0.2;
      const w = barW * 0.6;
      const isToday = i === data.length - 1;
      return /*#__PURE__*/React.createElement("g", {
        key: d.key,
        className: "chart-col"
      }, /*#__PURE__*/React.createElement("rect", {
        x: x,
        y: H - 22 - h,
        width: w,
        height: h,
        rx: Math.min(4, w / 2),
        className: cx('chart-bar', d.count === 0 && 'is-zero', isToday && 'is-today')
      }), /*#__PURE__*/React.createElement("title", null, `${d.num} ${monthNames[new Date(d.date).getMonth()]} · ${d.count}`));
    }), /*#__PURE__*/React.createElement("line", {
      x1: "0",
      x2: W,
      y1: H - 22,
      y2: H - 22,
      className: "chart-axis"
    })), /*#__PURE__*/React.createElement("div", {
      className: "chart-labels"
    }, data.map((d, i) => /*#__PURE__*/React.createElement("span", {
      key: d.key,
      className: cx('chart-label', i === data.length - 1 && 'is-today')
    }, i % 2 === 0 || i === data.length - 1 ? d.num : ''))));
  }
  function StatsView({
    store,
    totals,
    onStart,
    onRetryMistake,
    onExport,
    onReset,
    onBack
  }) {
    const activityData = React.useMemo(() => activity(store, 14), [store]);
    const weak = weakSubs(store, 5);
    const tests = store.tests || [];
    const best = tests.length ? Math.max(...tests.map(t => Math.round(t.score / t.total * 100))) : null;
    const [askReset, setAskReset] = React.useState(false);
    return /*#__PURE__*/React.createElement("div", {
      className: "screen screen--stats"
    }, /*#__PURE__*/React.createElement("div", {
      className: "screen-bar"
    }, /*#__PURE__*/React.createElement(IconButton, {
      icon: "arrowLeft",
      label: "\u041D\u0430 \u0433\u043B\u0430\u0432\u043D\u0443\u044E",
      onClick: onBack
    }), /*#__PURE__*/React.createElement("div", {
      className: "bar-chips"
    }, /*#__PURE__*/React.createElement("h1", {
      className: "bar-title"
    }, "\u0421\u0442\u0430\u0442\u0438\u0441\u0442\u0438\u043A\u0430")), /*#__PURE__*/React.createElement("div", {
      className: "bar-actions"
    }, /*#__PURE__*/React.createElement(IconButton, {
      icon: "download",
      label: "\u0421\u043A\u0430\u0447\u0430\u0442\u044C JSON",
      onClick: onExport
    }), /*#__PURE__*/React.createElement(IconButton, {
      icon: "trash",
      label: "\u0421\u0431\u0440\u043E\u0441\u0438\u0442\u044C \u0434\u0430\u043D\u043D\u044B\u0435",
      onClick: () => setAskReset(true)
    }))), /*#__PURE__*/React.createElement("div", {
      className: "metric-grid"
    }, /*#__PURE__*/React.createElement(Reveal, {
      index: 0,
      className: "metric"
    }, /*#__PURE__*/React.createElement("span", {
      className: "metric-k"
    }, "\u041E\u0442\u0432\u0435\u0442\u043E\u0432"), /*#__PURE__*/React.createElement("span", {
      className: "metric-v"
    }, /*#__PURE__*/React.createElement(SpringNumber, {
      value: totals.att
    })), /*#__PURE__*/React.createElement("span", {
      className: "metric-note"
    }, totals.empty ? 'пока пусто' : 'за всё время')), /*#__PURE__*/React.createElement(Reveal, {
      index: 1,
      className: "metric"
    }, /*#__PURE__*/React.createElement("span", {
      className: "metric-k"
    }, "\u0412\u0435\u0440\u043D\u044B\u0445"), /*#__PURE__*/React.createElement("span", {
      className: "metric-v"
    }, /*#__PURE__*/React.createElement(SpringNumber, {
      value: totals.ok
    })), /*#__PURE__*/React.createElement("span", {
      className: "metric-note"
    }, "\u0438\u0437 ", totals.att || 0)), /*#__PURE__*/React.createElement(Reveal, {
      index: 2,
      className: "metric"
    }, /*#__PURE__*/React.createElement("span", {
      className: "metric-k"
    }, "\u0422\u043E\u0447\u043D\u043E\u0441\u0442\u044C"), /*#__PURE__*/React.createElement("span", {
      className: "metric-v"
    }, /*#__PURE__*/React.createElement(SpringNumber, {
      value: totals.pct,
      suffix: "%"
    })), /*#__PURE__*/React.createElement("span", {
      className: "metric-note"
    }, statusWord(totals.empty ? null : totals.pct))), /*#__PURE__*/React.createElement(Reveal, {
      index: 3,
      className: "metric"
    }, /*#__PURE__*/React.createElement("span", {
      className: "metric-k"
    }, "\u0422\u0435\u0441\u0442\u044B"), /*#__PURE__*/React.createElement("span", {
      className: "metric-v"
    }, /*#__PURE__*/React.createElement(SpringNumber, {
      value: tests.length
    })), /*#__PURE__*/React.createElement("span", {
      className: "metric-note"
    }, best === null ? 'нет попыток' : 'лучший ' + best + '%'))), /*#__PURE__*/React.createElement(Reveal, {
      index: 1,
      className: "section"
    }, /*#__PURE__*/React.createElement("div", {
      className: "section-head"
    }, /*#__PURE__*/React.createElement("h2", {
      className: "section-title"
    }, /*#__PURE__*/React.createElement(Fold, {
      text: "\u0410\u043A\u0442\u0438\u0432\u043D\u043E\u0441\u0442\u044C"
    })), /*#__PURE__*/React.createElement("span", {
      className: "section-note"
    }, "14 \u0434\u043D\u0435\u0439")), /*#__PURE__*/React.createElement(Card, {
      blur: true,
      className: "chart-card"
    }, /*#__PURE__*/React.createElement(ActivityChart, {
      data: activityData
    }), /*#__PURE__*/React.createElement("div", {
      className: "chart-foot"
    }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("i", {
      className: "swatch"
    }), " \u043E\u0442\u0432\u0435\u0442\u044B"), /*#__PURE__*/React.createElement("span", {
      className: "grow"
    }), /*#__PURE__*/React.createElement("span", null, activityData.reduce((a, d) => a + d.count, 0), " \u0437\u0430 \u0434\u0432\u0435 \u043D\u0435\u0434\u0435\u043B\u0438")))), /*#__PURE__*/React.createElement(Reveal, {
      index: 2,
      className: "section"
    }, /*#__PURE__*/React.createElement("div", {
      className: "section-head"
    }, /*#__PURE__*/React.createElement("h2", {
      className: "section-title"
    }, /*#__PURE__*/React.createElement(Fold, {
      text: "\u041F\u043E \u0442\u0435\u043C\u0430\u043C"
    })), /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "link",
      onClick: () => onStart(weakestTopic(store))
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "target",
      size: 14
    }), "\u0421\u043B\u0430\u0431\u0430\u044F \u0442\u0435\u043C\u0430")), /*#__PURE__*/React.createElement(Card, {
      className: "breakdown"
    }, TOPIC_ORDER.map(key => {
      const st = topicStat(store, key);
      return /*#__PURE__*/React.createElement("div", {
        className: "brow brow--full",
        key: key
      }, /*#__PURE__*/React.createElement("span", {
        className: "brow-ico"
      }, /*#__PURE__*/React.createElement(Icon, {
        name: TOPICS[key].icon,
        size: 17
      })), /*#__PURE__*/React.createElement("span", {
        className: "brow-name"
      }, TOPICS[key].name), /*#__PURE__*/React.createElement(Meter, {
        value: st.pct,
        label: fmtPct(st.pct)
      }), /*#__PURE__*/React.createElement("span", {
        className: "brow-num"
      }, st.att ? `${st.ok}/${st.att}` : '—'), /*#__PURE__*/React.createElement(Pill, {
        tone: toneOf(st.pct)
      }, statusWord(st.pct)));
    }))), /*#__PURE__*/React.createElement(Reveal, {
      index: 3,
      className: "section"
    }, /*#__PURE__*/React.createElement("div", {
      className: "section-head"
    }, /*#__PURE__*/React.createElement("h2", {
      className: "section-title"
    }, /*#__PURE__*/React.createElement(Fold, {
      text: "\u0421\u043B\u0430\u0431\u044B\u0435 \u043F\u043E\u0434\u0442\u0435\u043C\u044B"
    })), /*#__PURE__*/React.createElement("span", {
      className: "section-note"
    }, "\u043F\u043E \u0442\u043E\u0447\u043D\u043E\u0441\u0442\u0438")), weak.length ? /*#__PURE__*/React.createElement(Card, {
      className: "weak-list"
    }, weak.map(w => /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "weak-row",
      key: w.sub,
      onClick: () => onStart(w.topic)
    }, /*#__PURE__*/React.createElement("span", {
      className: "weak-name"
    }, w.sub), /*#__PURE__*/React.createElement("span", {
      className: "weak-meta"
    }, w.ok, "/", w.att), /*#__PURE__*/React.createElement(Meter, {
      value: w.pct,
      tone: toneOf(w.pct)
    }), /*#__PURE__*/React.createElement("span", {
      className: "weak-pct"
    }, w.pct, "%"), /*#__PURE__*/React.createElement(Icon, {
      name: "chevronRight",
      size: 16
    })))) : /*#__PURE__*/React.createElement(Empty, {
      icon: "target",
      title: "\u041D\u0435\u0442 \u0441\u043B\u0430\u0431\u044B\u0445 \u043F\u043E\u0434\u0442\u0435\u043C",
      text: "\u0420\u0435\u0448\u0438\u0442\u0435 \u043F\u043E \u0434\u0432\u0430 \u0437\u0430\u0434\u0430\u043D\u0438\u044F \u0432 \u043F\u043E\u0434\u0442\u0435\u043C\u0435, \u0447\u0442\u043E\u0431\u044B \u0443\u0432\u0438\u0434\u0435\u0442\u044C \u0440\u0430\u0437\u0431\u0438\u0432\u043A\u0443."
    })), /*#__PURE__*/React.createElement(Reveal, {
      index: 4,
      className: "section"
    }, /*#__PURE__*/React.createElement("div", {
      className: "section-head"
    }, /*#__PURE__*/React.createElement("h2", {
      className: "section-title"
    }, /*#__PURE__*/React.createElement(Fold, {
      text: "\u0422\u0435\u0442\u0440\u0430\u0434\u044C \u043E\u0448\u0438\u0431\u043E\u043A"
    })), /*#__PURE__*/React.createElement("span", {
      className: "section-note"
    }, store.mistakes.length, " \u0437\u0430\u043F\u0438\u0441\u0435\u0439")), store.mistakes.length ? /*#__PURE__*/React.createElement(Card, {
      className: "mistakes"
    }, store.mistakes.slice().reverse().slice(0, 8).map(m => /*#__PURE__*/React.createElement("div", {
      className: "mistake-row",
      key: m.prompt
    }, /*#__PURE__*/React.createElement("div", {
      className: "mistake-main"
    }, /*#__PURE__*/React.createElement("span", {
      className: "mistake-sub"
    }, m.sub), /*#__PURE__*/React.createElement("span", {
      className: "mistake-line"
    }, /*#__PURE__*/React.createElement("b", null, m.given || '—'), /*#__PURE__*/React.createElement(Icon, {
      name: "arrowRight",
      size: 13
    }), /*#__PURE__*/React.createElement("b", null, m.answer))), /*#__PURE__*/React.createElement("span", {
      className: "mistake-date"
    }, shortDate(m.d)), /*#__PURE__*/React.createElement(Button, {
      size: "sm",
      variant: "quiet",
      onClick: () => onRetryMistake(m)
    }, "\u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C")))) : /*#__PURE__*/React.createElement(Empty, {
      icon: "book",
      title: "\u041F\u043E\u043A\u0430 \u0447\u0438\u0441\u0442\u043E",
      text: "\u041D\u0435\u0432\u0435\u0440\u043D\u044B\u0435 \u0437\u0430\u0434\u0430\u043D\u0438\u044F \u043F\u043E\u043F\u0430\u0434\u0443\u0442 \u0441\u044E\u0434\u0430 \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0438."
    })), /*#__PURE__*/React.createElement("div", {
      className: "stats-actions"
    }, /*#__PURE__*/React.createElement(Button, {
      variant: "ghost",
      icon: "download",
      onClick: onExport
    }, "\u0421\u043A\u0430\u0447\u0430\u0442\u044C JSON"), /*#__PURE__*/React.createElement(Button, {
      variant: "quiet",
      icon: "trash",
      onClick: () => setAskReset(true)
    }, "\u0421\u0431\u0440\u043E\u0441\u0438\u0442\u044C \u0434\u0430\u043D\u043D\u044B\u0435")), /*#__PURE__*/React.createElement(Sheet, {
      open: askReset,
      onClose: () => setAskReset(false),
      title: "\u0421\u0431\u0440\u043E\u0441\u0438\u0442\u044C \u0441\u0442\u0430\u0442\u0438\u0441\u0442\u0438\u043A\u0443?",
      footer: /*#__PURE__*/React.createElement("div", {
        className: "row-actions"
      }, /*#__PURE__*/React.createElement(Button, {
        variant: "quiet",
        onClick: () => setAskReset(false)
      }, "\u041E\u0442\u043C\u0435\u043D\u0430"), /*#__PURE__*/React.createElement(Button, {
        variant: "danger",
        onClick: () => {
          setAskReset(false);
          onReset();
        }
      }, "\u0421\u0431\u0440\u043E\u0441\u0438\u0442\u044C"))
    }, /*#__PURE__*/React.createElement("p", {
      className: "sheet-text"
    }, "\u041E\u0442\u0432\u0435\u0442\u044B, \u0441\u0435\u0440\u0438\u044F \u0438 \u0442\u0435\u0442\u0440\u0430\u0434\u044C \u043E\u0448\u0438\u0431\u043E\u043A \u0431\u0443\u0434\u0443\u0442 \u0443\u0434\u0430\u043B\u0435\u043D\u044B \u0431\u0435\u0437 \u0432\u043E\u0437\u043C\u043E\u0436\u043D\u043E\u0441\u0442\u0438 \u0432\u0435\u0440\u043D\u0443\u0442\u044C.")));
  }

  /* ===== 07-app.jsx ===== */
  /* ============================================================
     07-app.jsx — shell: навигация, роутинг, клавиатура,
     палитра команд, тосты, границы ошибок.
     ============================================================ */

  /* ---------- режим эффектов (BRIEF-3 §P1) ----------
     ≤4 потока или грубый указатель → data-fx="low" на <html>.
     CSS (раздел 11.4) снимает backdrop-filter с карточек: остаются
     полупрозрачная заливка, верхний блик и кромка — читаемость та же. */
  (function detectFx() {
    let low = false;
    try {
      const cores = navigator.hardwareConcurrency || 8;
      low = cores <= 4 || window.matchMedia('(pointer: coarse)').matches;
    } catch (e) {
      low = false;
    }
    if (low) document.documentElement.setAttribute('data-fx', 'low');
  })();
  const NAV_ITEMS = [{
    id: 'home',
    label: 'Главная',
    icon: 'spark'
  }, {
    id: 'train',
    label: 'Тренировка',
    icon: 'play'
  }, {
    id: 'test',
    label: 'Тест',
    icon: 'target'
  }, {
    id: 'stats',
    label: 'Статистика',
    icon: 'chart'
  }];
  const THEME_ITEMS = [{
    value: 'light',
    icon: 'sun',
    label: 'Светлая тема',
    text: 'Светлая'
  }, {
    value: 'dark',
    icon: 'moon',
    label: 'Тёмная тема',
    text: 'Тёмная'
  }, {
    value: 'system',
    icon: 'monitor',
    label: 'Системная тема',
    text: 'Система'
  }];

  /* ---------- палитра команд ---------- */
  function CommandPalette({
    open,
    onClose,
    commands
  }) {
    const {
      mounted,
      closing
    } = usePresence(open, 180);
    const [query, setQuery] = React.useState('');
    const [cursor, setCursor] = React.useState(0);
    const inputRef = React.useRef(null);
    useScrollLock(mounted);
    const filtered = React.useMemo(() => {
      const q = query.trim().toLowerCase();
      if (!q) return commands;
      return commands.filter(c => (c.label + ' ' + (c.group || '')).toLowerCase().indexOf(q) >= 0);
    }, [commands, query]);
    React.useEffect(() => {
      if (open) {
        setQuery('');
        setCursor(0);
        const t = setTimeout(() => {
          if (inputRef.current) inputRef.current.focus();
        }, 40);
        return () => clearTimeout(t);
      }
      return undefined;
    }, [open]);
    React.useEffect(() => {
      setCursor(0);
    }, [query]);
    React.useEffect(() => {
      if (!mounted) return undefined;
      const onKey = e => {
        if (e.key === 'Escape') {
          e.preventDefault();
          onClose();
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          setCursor(c => Math.min(c + 1, filtered.length - 1));
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          setCursor(c => Math.max(c - 1, 0));
        } else if (e.key === 'Enter') {
          e.preventDefault();
          const cmd = filtered[cursor];
          if (cmd) {
            onClose();
            cmd.run();
          }
        }
      };
      document.addEventListener('keydown', onKey, true);
      return () => document.removeEventListener('keydown', onKey, true);
    }, [mounted, filtered, cursor, onClose]);
    if (!mounted) return null;
    return /*#__PURE__*/React.createElement("div", {
      className: cx('palette-wrap', closing && 'is-closing')
    }, /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "sheet-backdrop",
      "aria-label": "\u0417\u0430\u043A\u0440\u044B\u0442\u044C",
      tabIndex: -1,
      onClick: onClose
    }), /*#__PURE__*/React.createElement("div", {
      className: "palette",
      role: "dialog",
      "aria-modal": "true",
      "aria-label": "\u041A\u043E\u043C\u0430\u043D\u0434\u044B"
    }, /*#__PURE__*/React.createElement("div", {
      className: "palette-field"
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "search",
      size: 18
    }), /*#__PURE__*/React.createElement("input", {
      ref: inputRef,
      className: "palette-input",
      value: query,
      onChange: e => setQuery(e.target.value),
      placeholder: "\u041A\u043E\u043C\u0430\u043D\u0434\u0430 \u0438\u043B\u0438 \u0442\u0435\u043C\u0430",
      "aria-label": "\u041F\u043E\u0438\u0441\u043A \u043A\u043E\u043C\u0430\u043D\u0434\u044B",
      autoComplete: "off",
      spellCheck: "false"
    }), /*#__PURE__*/React.createElement(Kbd, null, "esc")), /*#__PURE__*/React.createElement("div", {
      className: "palette-list",
      role: "listbox",
      "aria-label": "\u041A\u043E\u043C\u0430\u043D\u0434\u044B"
    }, filtered.length ? filtered.map((c, i) => /*#__PURE__*/React.createElement("button", {
      type: "button",
      key: c.id,
      role: "option",
      "aria-selected": i === cursor,
      className: cx('palette-item', i === cursor && 'is-active'),
      onMouseEnter: () => setCursor(i),
      onClick: () => {
        onClose();
        c.run();
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: c.icon || 'chevronRight',
      size: 18
    }), /*#__PURE__*/React.createElement("span", {
      className: "palette-label"
    }, c.label), c.hint ? /*#__PURE__*/React.createElement("span", {
      className: "palette-hint"
    }, c.hint) : null)) : /*#__PURE__*/React.createElement("div", {
      className: "palette-empty"
    }, "\u041D\u0438\u0447\u0435\u0433\u043E \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E"))));
  }

  /* ---------- границы ошибок ---------- */
  class ErrorBoundary extends React.Component {
    constructor(props) {
      super(props);
      this.state = {
        error: null
      };
    }
    static getDerivedStateFromError(error) {
      return {
        error
      };
    }
    render() {
      if (this.state.error) {
        return /*#__PURE__*/React.createElement("div", {
          className: "screen"
        }, /*#__PURE__*/React.createElement(Empty, {
          icon: "x",
          title: "\u0427\u0442\u043E-\u0442\u043E \u0441\u043B\u043E\u043C\u0430\u043B\u043E\u0441\u044C",
          text: "\u041F\u0435\u0440\u0435\u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0443 \u2014 \u0441\u0442\u0430\u0442\u0438\u0441\u0442\u0438\u043A\u0430 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0430."
        }, /*#__PURE__*/React.createElement(Button, {
          variant: "primary",
          onClick: () => window.location.reload()
        }, "\u041F\u0435\u0440\u0435\u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044C")));
      }
      return this.props.children;
    }
  }

  /* ---------- приложение ---------- */
  function App() {
    const [store, api] = useAppStore();
    const reduced = useReducedMotion();
    const [view, setView] = React.useState('home');
    const [train, setTrain] = React.useState(null);
    const [test, setTest] = React.useState(null);
    const [result, setResult] = React.useState(null);
    const [toasts, setToasts] = React.useState([]);
    const [paletteOpen, setPaletteOpen] = React.useState(false);
    const [testQuitAsk, setTestQuitAsk] = React.useState(false);
    const [dockActive, setDockActive] = React.useState(false);
    const scrolled = useScrolled(8);
    const toastSeq = React.useRef(0);
    const totals = React.useMemo(() => totalStats(store), [store]);

    /* индекс активного таба — общий для хедера и нижней навигации */
    const navIndex = view === 'result' ? 2 : view === 'train' ? 1 : view === 'stats' ? 3 : 0;
    const [navRef, navPillRef] = useSpringIndicator(navIndex, reduced);
    const [bnavRef, bnavPillRef] = useSpringIndicator(navIndex, reduced);
    const toast = React.useCallback((text, tone) => {
      const id = ++toastSeq.current;
      setToasts(list => list.concat({
        id,
        text,
        tone
      }));
      setTimeout(() => setToasts(list => list.filter(t => t.id !== id)), 2600);
    }, []);

    /* миграция старой статистики — сообщаем один раз */
    React.useEffect(() => {
      if (store._migrated) toast('Статистика перенесена');
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    const go = React.useCallback(next => {
      setPaletteOpen(false);
      const run = () => {
        setView(next);
        window.scrollTo(0, 0);
      };
      if (reduced || typeof document.startViewTransition !== 'function') {
        run();
        return;
      }
      try {
        document.startViewTransition(() => {
          ReactDOM.flushSync(run);
        });
      } catch (e) {
        run();
      }
    }, [reduced]);
    const startTrain = React.useCallback(topic => {
      const task = chooseTask(topic, store);
      api.rememberSession(topic);
      setTrain({
        topic,
        task,
        checked: false,
        ok: false,
        total: 0,
        okCount: 0,
        given: ''
      });
      go('train');
    }, [api, go, store]);
    const resumeTrain = React.useCallback(() => {
      if (train && train.task) {
        go('train');
        return;
      }
      startTrain(store.session && store.session.topic ? store.session.topic : 'mix');
    }, [train, go, startTrain, store.session]);
    const answerTrain = React.useCallback(value => {
      if (!train || train.checked) return;
      const ok = train.task.check(value);
      api.register(train.task, ok, value, 'train');
      setTrain(Object.assign({}, train, {
        checked: true,
        ok,
        given: value,
        total: train.total + 1,
        okCount: train.okCount + (ok ? 1 : 0)
      }));
      if (ok && (store.streak.cur + 1) % 5 === 0) toast('Серия ' + (store.streak.cur + 1), 'ok');
    }, [train, api, store.streak.cur, toast]);
    const nextTrain = React.useCallback(() => {
      if (!train) return;
      const task = chooseTask(train.topic, store, train.task.prompt);
      setTrain(Object.assign({}, train, {
        task,
        checked: false,
        ok: false,
        given: ''
      }));
      window.scrollTo({
        top: 0,
        behavior: reduced ? 'auto' : 'smooth'
      });
    }, [train, store, reduced]);
    const startTest = React.useCallback(() => {
      setTest({
        tasks: buildTestSet(store),
        idx: 0,
        answers: []
      });
      go('test');
    }, [go, store]);
    const answerTest = React.useCallback(value => {
      if (!test) return;
      const task = test.tasks[test.idx];
      const ok = task.check(value);
      const answers = test.answers.concat([{
        task,
        given: value,
        ok
      }]);
      api.register(task, ok, value, 'test');
      if (test.idx === test.tasks.length - 1) {
        const byTopic = {};
        answers.forEach(a => {
          const k = a.task.topic;
          if (!byTopic[k]) byTopic[k] = {
            att: 0,
            ok: 0
          };
          byTopic[k].att += 1;
          if (a.ok) byTopic[k].ok += 1;
        });
        const score = answers.filter(a => a.ok).length;
        setResult({
          score,
          total: test.tasks.length,
          byTopic,
          answers
        });
        setTest(null);
        api.saveTest(score, test.tasks.length);
        go('result');
      } else {
        setTest(Object.assign({}, test, {
          idx: test.idx + 1,
          answers
        }));
        window.scrollTo({
          top: 0,
          behavior: reduced ? 'auto' : 'smooth'
        });
      }
    }, [test, api, go, reduced]);
    const retryMistake = React.useCallback(snap => {
      const task = restoreTask(snap);
      setTrain({
        topic: task.topic,
        task,
        checked: false,
        ok: false,
        total: 0,
        okCount: 0,
        given: ''
      });
      go('train');
    }, [go]);
    const onNav = React.useCallback(id => {
      if (id === 'home') {
        go('home');
        return;
      }
      if (id === 'train') {
        resumeTrain();
        return;
      }
      if (id === 'test') {
        if (test) go('test');else startTest();
        return;
      }
      go('stats');
    }, [go, resumeTrain, startTest, test]);
    const cycleTheme = useTheme(store.theme, api.setTheme);
    const themeIcon = store.theme === 'dark' ? 'moon' : store.theme === 'light' ? 'sun' : 'monitor';
    const themeLabel = store.theme === 'dark' ? 'Тёмная тема' : store.theme === 'light' ? 'Светлая тема' : 'Системная тема';
    const commands = React.useMemo(() => {
      const list = [{
        id: 'home',
        label: 'Главная',
        group: 'Экран',
        icon: 'spark',
        run: () => go('home')
      }, {
        id: 'train',
        label: 'Тренировка',
        group: 'Экран',
        icon: 'play',
        run: resumeTrain
      }, {
        id: 'test',
        label: 'Мини-тест',
        group: 'Экран',
        icon: 'target',
        run: startTest
      }, {
        id: 'stats',
        label: 'Статистика',
        group: 'Экран',
        icon: 'chart',
        run: () => go('stats')
      }];
      TOPIC_ORDER.forEach(t => {
        list.push({
          id: 'topic-' + t,
          label: 'Тема · ' + TOPICS[t].name,
          group: 'Старт',
          icon: TOPICS[t].icon,
          run: () => startTrain(t)
        });
      });
      list.push({
        id: 'theme-light',
        label: 'Светлая тема',
        group: 'Оформление',
        icon: 'sun',
        run: () => api.setTheme('light')
      });
      list.push({
        id: 'theme-dark',
        label: 'Тёмная тема',
        group: 'Оформление',
        icon: 'moon',
        run: () => api.setTheme('dark')
      });
      list.push({
        id: 'theme-system',
        label: 'Системная тема',
        group: 'Оформление',
        icon: 'monitor',
        run: () => api.setTheme('system')
      });
      return list;
    }, [api, go, resumeTrain, startTest, startTrain]);

    /* клавиатура: Ctrl/Cmd+K, Esc, Enter */
    React.useEffect(() => {
      const onKey = e => {
        const meta = e.metaKey || e.ctrlKey;
        if (meta && (e.key === 'k' || e.key === 'K')) {
          e.preventDefault();
          setPaletteOpen(v => !v);
          return;
        }
        if (e.key === 'Escape') {
          if (paletteOpen) {
            setPaletteOpen(false);
            return;
          }
          if (view === 'test' && test) {
            setTestQuitAsk(true);
            return;
          }
          if (view === 'train' || view === 'result' || view === 'stats') {
            go('home');
            return;
          }
          return;
        }
        if (e.key === 'Enter' && view === 'train' && train && train.checked && !paletteOpen) {
          const el = document.activeElement;
          if (el && (el.tagName === 'BUTTON' || el.tagName === 'A' || el.tagName === 'INPUT')) return;
          e.preventDefault();
          nextTrain();
        }
      };
      document.addEventListener('keydown', onKey);
      return () => document.removeEventListener('keydown', onKey);
    }, [paletteOpen, view, train, test, go, nextTrain]);
    let screen = null;
    if (view === 'home') {
      screen = /*#__PURE__*/React.createElement(HomeView, {
        store: store,
        totals: totals,
        onStart: startTrain,
        onTest: startTest,
        onResume: resumeTrain,
        onNav: go
      });
    } else if (view === 'train') {
      screen = /*#__PURE__*/React.createElement(TrainView, {
        train: train || {
          task: null
        },
        onAnswer: answerTrain,
        onNext: nextTrain,
        onSkip: nextTrain,
        onExit: () => go('home'),
        onOpenStats: () => go('stats'),
        onDock: setDockActive
      });
    } else if (view === 'test' && test) {
      screen = /*#__PURE__*/React.createElement(TestView, {
        test: test,
        onAnswer: answerTest,
        onQuit: () => {
          setTestQuitAsk(false);
          setTest(null);
          go('home');
        },
        askQuit: testQuitAsk,
        onAskQuit: setTestQuitAsk,
        onExit: () => go('home')
      });
    } else if (view === 'result' && result) {
      screen = /*#__PURE__*/React.createElement(ResultView, {
        result: result,
        onAgain: startTest,
        onStats: () => go('stats')
      });
    } else if (view === 'stats') {
      screen = /*#__PURE__*/React.createElement(StatsView, {
        store: store,
        totals: totals,
        onStart: startTrain,
        onRetryMistake: retryMistake,
        onExport: api.exportJSON,
        onReset: () => {
          api.reset();
          toast('Данные удалены');
          go('home');
        },
        onBack: () => go('home')
      });
    } else {
      screen = /*#__PURE__*/React.createElement("div", {
        className: "screen"
      }, /*#__PURE__*/React.createElement(Empty, {
        icon: "layers",
        title: "\u042D\u043A\u0440\u0430\u043D \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D",
        text: "\u0412\u0435\u0440\u043D\u0438\u0442\u0435\u0441\u044C \u043D\u0430 \u0433\u043B\u0430\u0432\u043D\u0443\u044E."
      }, /*#__PURE__*/React.createElement(Button, {
        variant: "primary",
        onClick: () => go('home')
      }, "\u041D\u0430 \u0433\u043B\u0430\u0432\u043D\u0443\u044E")));
    }
    return /*#__PURE__*/React.createElement("div", {
      className: "app",
      "data-view": view
    }, /*#__PURE__*/React.createElement("header", {
      className: cx('hdr', scrolled && 'is-scrolled')
    }, /*#__PURE__*/React.createElement("div", {
      className: "hdr-inner page"
    }, /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "brand",
      onClick: () => go('home'),
      "aria-label": "101 \xB7 \u043D\u0430 \u0433\u043B\u0430\u0432\u043D\u0443\u044E"
    }, /*#__PURE__*/React.createElement(Logo, null), /*#__PURE__*/React.createElement("span", {
      className: "brand-text"
    }, /*#__PURE__*/React.createElement("span", {
      className: "brand-name"
    }, "101"), /*#__PURE__*/React.createElement("span", {
      className: "brand-sub"
    }, "\u041E\u0413\u042D \xB7 \u0438\u043D\u0444\u043E\u0440\u043C\u0430\u0442\u0438\u043A\u0430"))), /*#__PURE__*/React.createElement("nav", {
      className: "nav is-pilled",
      "aria-label": "\u041E\u0441\u043D\u043E\u0432\u043D\u0430\u044F \u043D\u0430\u0432\u0438\u0433\u0430\u0446\u0438\u044F",
      ref: navRef
    }, /*#__PURE__*/React.createElement("span", {
      className: "nav-pill",
      ref: navPillRef,
      "aria-hidden": "true"
    }), NAV_ITEMS.map(item => {
      const active = view === item.id || item.id === 'test' && view === 'result';
      return /*#__PURE__*/React.createElement("button", {
        key: item.id,
        type: "button",
        className: cx('nav-item', active && 'is-active'),
        "aria-current": active ? 'page' : undefined,
        onClick: () => onNav(item.id)
      }, /*#__PURE__*/React.createElement(Icon, {
        name: item.icon,
        size: 16
      }), /*#__PURE__*/React.createElement("span", null, item.label));
    })), /*#__PURE__*/React.createElement("div", {
      className: "hdr-actions"
    }, /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "cmdk",
      onClick: () => setPaletteOpen(true),
      title: "\u041F\u0430\u043B\u0438\u0442\u0440\u0430 \u043A\u043E\u043C\u0430\u043D\u0434"
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "search",
      size: 16
    }), /*#__PURE__*/React.createElement("span", {
      className: "cmdk-text"
    }, "\u041F\u043E\u0438\u0441\u043A"), /*#__PURE__*/React.createElement(Kbd, null, "Ctrl K")), /*#__PURE__*/React.createElement("div", {
      className: "theme-seg"
    }, /*#__PURE__*/React.createElement(Segmented, {
      items: THEME_ITEMS,
      value: store.theme,
      onChange: api.setTheme,
      label: "\u0422\u0435\u043C\u0430 \u043E\u0444\u043E\u0440\u043C\u043B\u0435\u043D\u0438\u044F"
    })), /*#__PURE__*/React.createElement("div", {
      className: "theme-cycle"
    }, /*#__PURE__*/React.createElement(IconButton, {
      icon: themeIcon,
      label: themeLabel,
      onClick: cycleTheme
    }))))), /*#__PURE__*/React.createElement("main", {
      id: "main",
      className: "main page"
    }, /*#__PURE__*/React.createElement(ErrorBoundary, null, screen)), /*#__PURE__*/React.createElement("footer", {
      className: "foot"
    }, /*#__PURE__*/React.createElement("div", {
      className: "page foot-inner"
    }, /*#__PURE__*/React.createElement("span", null, "\u0422\u0440\u0435\u043D\u0430\u0436\u0451\u0440 \u041E\u0413\u042D \xB7 \u0434\u0430\u043D\u043D\u044B\u0435 \u0432 \u0431\u0440\u0430\u0443\u0437\u0435\u0440\u0435"), /*#__PURE__*/React.createElement("button", {
      type: "button",
      className: "foot-key",
      onClick: () => setPaletteOpen(true)
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "command",
      size: 13
    }), " K"))), /*#__PURE__*/React.createElement("nav", {
      className: cx('bottom-nav', dockActive && 'is-away'),
      "aria-label": "\u041D\u0430\u0432\u0438\u0433\u0430\u0446\u0438\u044F",
      ref: bnavRef
    }, /*#__PURE__*/React.createElement("span", {
      className: "bnav-pill",
      ref: bnavPillRef,
      "aria-hidden": "true"
    }), NAV_ITEMS.map(item => {
      const active = view === item.id || item.id === 'test' && view === 'result';
      return /*#__PURE__*/React.createElement("button", {
        key: item.id,
        type: "button",
        className: cx('bnav-item', active && 'is-active'),
        "aria-current": active ? 'page' : undefined,
        onClick: () => onNav(item.id)
      }, /*#__PURE__*/React.createElement(Icon, {
        name: item.icon,
        size: 21
      }), /*#__PURE__*/React.createElement("span", null, item.label));
    })), /*#__PURE__*/React.createElement(ToastHost, {
      items: toasts
    }), /*#__PURE__*/React.createElement(CommandPalette, {
      open: paletteOpen,
      onClose: () => setPaletteOpen(false),
      commands: commands
    }));
  }
  const rootEl = document.getElementById('root');
  if (rootEl) {
    rootEl.innerHTML = '';
    ReactDOM.createRoot(rootEl).render(/*#__PURE__*/React.createElement(App, null));
  }
})();