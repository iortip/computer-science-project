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
  stats: {},        // topic -> {att, ok}
  subs: {},         // subtopic -> {att, ok, topic}
  history: [],      // [{d, t, s, c}]
  tests: [],        // [{d, score, total}]
  mistakes: [],     // [{d, t, s, given, prompt, hint, answer, solution}]
  session: null,    // {topic, sub, ok, total, d}
  streak: { cur: 0, best: 0 },
  theme: 'dark',
});

const safeParse = (raw) => {
  try { return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
};

/* Приводим любые (в том числе legacy) данные к актуальной схеме */
function normalize(raw) {
  const base = emptyState();
  if (!raw || typeof raw !== 'object') return base;
  const s = Object.assign(base, {
    stats: raw.stats && typeof raw.stats === 'object' ? raw.stats : {},
    subs: raw.subs && typeof raw.subs === 'object' ? raw.subs : {},
    history: Array.isArray(raw.history) ? raw.history.filter((h) => h && h.d && h.t).slice(-HISTORY_CAP) : [],
    tests: Array.isArray(raw.tests) ? raw.tests.filter((t) => t && t.total).slice(-TESTS_CAP) : [],
    mistakes: Array.isArray(raw.mistakes) ? raw.mistakes.filter((m) => m && m.prompt).slice(-MISTAKES_CAP) : [],
    session: raw.session && raw.session.topic ? raw.session : null,
    theme: raw.theme === 'light' || raw.theme === 'dark' || raw.theme === 'system' ? raw.theme : 'dark',
    streak: raw.streak && typeof raw.streak.cur === 'number' ? raw.streak : { cur: 0, best: 0 },
  });
  // в legacy не было серии и тетради ошибок — восстановим серию из истории
  if (!raw.streak && s.history.length) {
    let cur = 0, best = 0, run = 0;
    s.history.forEach((h) => {
      if (h.c) { run++; if (run > best) best = run; } else run = 0;
    });
    cur = run;
    s.streak = { cur, best: Math.max(best, cur) };
  }
  return s;
}

function loadInitialState() {
  let migrated = false;
  let state = null;
  try {
    const fresh = safeParse(localStorage.getItem(STORE_KEY));
    if (fresh) state = normalize(fresh);
    else {
      const legacy = safeParse(localStorage.getItem(LEGACY_KEY));
      if (legacy) { state = normalize(legacy); migrated = true; }
    }
  } catch (e) { state = null; }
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
      const slim = Object.assign({}, state, { history: state.history.slice(-120), mistakes: state.mistakes.slice(-8) });
      delete slim._migrated;
      localStorage.setItem(STORE_KEY, JSON.stringify(slim));
    } catch (e2) { /* приватный режим: работаем в памяти */ }
  }
}

/* ---------------- производные метрики ---------------- */
const pctOf = (att, ok) => (att ? Math.round((ok / att) * 100) : null);
const fmtPct = (p) => (p === null || p === undefined ? '—' : p + '%');

const totalStats = (s) => {
  let att = 0, ok = 0;
  Object.values(s.stats || {}).forEach((v) => { att += v.att || 0; ok += v.ok || 0; });
  return { att, ok, pct: att ? Math.round((ok / att) * 100) : 0, empty: att === 0 };
};

const topicStat = (s, topic) => {
  const v = s.stats[topic];
  return { att: v ? v.att : 0, ok: v ? v.ok : 0, pct: v && v.att ? pctOf(v.att, v.ok) : null };
};

const dayKey = (ts) => {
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
    const item = { key, date: d, count: 0, ok: 0, label: DAY_SHORT[d.getDay()], num: d.getDate() };
    index[key] = item;
    out.push(item);
  }
  (s.history || []).forEach((h) => {
    const item = index[dayKey(h.d)];
    if (item) { item.count++; if (h.c) item.ok++; }
  });
  return out;
}

function weakSubs(s, limit) {
  return Object.entries(s.subs || {})
    .filter(([, v]) => v && v.att >= 2)
    .map(([k, v]) => ({ sub: k, topic: v.topic, att: v.att, ok: v.ok, pct: pctOf(v.att, v.ok) }))
    .sort((a, b) => a.pct - b.pct || b.att - a.att)
    .slice(0, limit || 5);
}

function weakestTopic(s) {
  let best = null;
  TOPIC_ORDER.forEach((t) => {
    const st = topicStat(s, t);
    const score = st.pct === null ? -1 : st.pct;
    if (!best || score < best.score) best = { topic: t, score };
  });
  return best && best.score >= 0 ? best.topic : 'mix';
}

const streakNow = (s) => (s.streak && s.streak.cur) || 0;

/* ---------------- хук стора ---------------- */
function useAppStore() {
  const [state, setState] = React.useState(loadInitialState);

  React.useEffect(() => { persist(state); }, [state]);

  const patch = React.useCallback((fn) => {
    setState((prev) => {
      const draft = {
        ...prev,
        stats: { ...prev.stats },
        subs: { ...prev.subs },
        history: prev.history.slice(),
        tests: prev.tests.slice(),
        mistakes: prev.mistakes.slice(),
        streak: { ...prev.streak },
      };
      fn(draft);
      return draft;
    });
  }, []);

  const api = React.useMemo(() => ({
    register(task, correct, given, source) {
      patch((d) => {
        const st = d.stats[task.topic] || { att: 0, ok: 0 };
        d.stats[task.topic] = { att: st.att + 1, ok: st.ok + (correct ? 1 : 0) };
        const sb = d.subs[task.sub] || { att: 0, ok: 0, topic: task.topic };
        d.subs[task.sub] = { att: sb.att + 1, ok: sb.ok + (correct ? 1 : 0), topic: task.topic };
        d.history.push({ d: Date.now(), t: task.topic, s: task.sub, c: correct ? 1 : 0, k: source || 'train' });
        if (d.history.length > HISTORY_CAP) d.history = d.history.slice(-HISTORY_CAP);
        if (correct) {
          d.streak.cur += 1;
          if (d.streak.cur > d.streak.best) d.streak.best = d.streak.cur;
        } else {
          d.streak.cur = 0;
          const snap = snapshotTask(task);
          snap.d = Date.now();
          snap.given = String(given == null ? '' : given);
          const dupIdx = d.mistakes.findIndex((m) => m.prompt === snap.prompt);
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
          d: Date.now(),
        };
      });
    },
    rememberSession(topic) {
      patch((d) => {
        d.session = { topic, sub: null, ok: 0, total: 0, d: Date.now() };
      });
    },
    saveTest(score, total) {
      patch((d) => {
        d.tests.push({ d: Date.now(), score, total });
        if (d.tests.length > TESTS_CAP) d.tests = d.tests.slice(-TESTS_CAP);
      });
    },
    dropMistake(prompt) {
      patch((d) => { d.mistakes = d.mistakes.filter((m) => m.prompt !== prompt); });
    },
    setTheme(theme) {
      patch((d) => { d.theme = theme; });
    },
    reset() {
      const fresh = emptyState();
      fresh.theme = state.theme;
      setState(fresh);
      try { localStorage.removeItem(LEGACY_KEY); } catch (e) { /* ignore */ }
    },
    exportJSON() {
      const summary = {
        app: '101 · ОГЭ информатика',
        date: new Date().toISOString(),
        total: totalStats(state),
        byTopic: Object.fromEntries(TOPIC_ORDER.map((k) => {
          const st = topicStat(state, k);
          return [k, { name: TOPICS[k].name, attempts: st.att, correct: st.ok, percent: st.pct }];
        })),
        bySubtopic: state.subs,
        tests: state.tests,
        mistakes: state.mistakes,
      };
      const blob = new Blob([JSON.stringify(summary, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `101-oge-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
  }), [patch, state]);

  return [state, api];
}

/* ---------------- тема: light / dark / system ---------------- */
function useTheme(theme, onChange) {
  React.useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const resolved = theme === 'system' ? (mq.matches ? 'dark' : 'light') : theme;
      document.documentElement.dataset.theme = resolved;
      document.documentElement.style.colorScheme = resolved;
      const shade = resolved === 'dark' ? '#05070F' : '#F3F6FC';
      document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', shade));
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
