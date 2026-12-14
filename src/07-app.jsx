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

const NAV_ITEMS = [
  { id: 'home', label: 'Главная', icon: 'spark' },
  { id: 'train', label: 'Тренировка', icon: 'play' },
  { id: 'test', label: 'Тест', icon: 'target' },
  { id: 'stats', label: 'Статистика', icon: 'chart' },
];

const THEME_ITEMS = [
  { value: 'light', icon: 'sun', label: 'Светлая тема', text: 'Светлая' },
  { value: 'dark', icon: 'moon', label: 'Тёмная тема', text: 'Тёмная' },
  { value: 'system', icon: 'monitor', label: 'Системная тема', text: 'Система' },
];

/* ---------- палитра команд ---------- */
function CommandPalette({ open, onClose, commands }) {
  const { mounted, closing } = usePresence(open, 180);
  const [query, setQuery] = React.useState('');
  const [cursor, setCursor] = React.useState(0);
  const inputRef = React.useRef(null);
  useScrollLock(mounted);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter((c) => (c.label + ' ' + (c.group || '')).toLowerCase().indexOf(q) >= 0);
  }, [commands, query]);

  React.useEffect(() => {
    if (open) {
      setQuery('');
      setCursor(0);
      const t = setTimeout(() => { if (inputRef.current) inputRef.current.focus(); }, 40);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [open]);

  React.useEffect(() => { setCursor(0); }, [query]);

  React.useEffect(() => {
    if (!mounted) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); setCursor((c) => Math.min(c + 1, filtered.length - 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setCursor((c) => Math.max(c - 1, 0)); }
      else if (e.key === 'Enter') {
        e.preventDefault();
        const cmd = filtered[cursor];
        if (cmd) { onClose(); cmd.run(); }
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [mounted, filtered, cursor, onClose]);

  if (!mounted) return null;

  return (
    <div className={cx('palette-wrap', closing && 'is-closing')}>
      <button type="button" className="sheet-backdrop" aria-label="Закрыть" tabIndex={-1} onClick={onClose} />
      <div className="palette" role="dialog" aria-modal="true" aria-label="Команды">
        <div className="palette-field">
          <Icon name="search" size={18} />
          <input
            ref={inputRef}
            className="palette-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Команда или тема"
            aria-label="Поиск команды"
            autoComplete="off"
            spellCheck="false"
          />
          <Kbd>esc</Kbd>
        </div>
        <div className="palette-list" role="listbox" aria-label="Команды">
          {filtered.length ? filtered.map((c, i) => (
            <button
              type="button"
              key={c.id}
              role="option"
              aria-selected={i === cursor}
              className={cx('palette-item', i === cursor && 'is-active')}
              onMouseEnter={() => setCursor(i)}
              onClick={() => { onClose(); c.run(); }}
            >
              <Icon name={c.icon || 'chevronRight'} size={18} />
              <span className="palette-label">{c.label}</span>
              {c.hint ? <span className="palette-hint">{c.hint}</span> : null}
            </button>
          )) : (
            <div className="palette-empty">Ничего не найдено</div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- границы ошибок ---------- */
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (this.state.error) {
      return (
        <div className="screen">
          <Empty icon="x" title="Что-то сломалось" text="Перезагрузите страницу — статистика сохранена.">
            <Button variant="primary" onClick={() => window.location.reload()}>Перезагрузить</Button>
          </Empty>
        </div>
      );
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
    setToasts((list) => list.concat({ id, text, tone }));
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 2600);
  }, []);

  /* миграция старой статистики — сообщаем один раз */
  React.useEffect(() => {
    if (store._migrated) toast('Статистика перенесена');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const go = React.useCallback((next) => {
    setPaletteOpen(false);
    const run = () => {
      setView(next);
      window.scrollTo(0, 0);
    };
    if (reduced || typeof document.startViewTransition !== 'function') { run(); return; }
    try {
      document.startViewTransition(() => {
        ReactDOM.flushSync(run);
      });
    } catch (e) { run(); }
  }, [reduced]);

  const startTrain = React.useCallback((topic) => {
    const task = chooseTask(topic, store);
    api.rememberSession(topic);
    setTrain({ topic, task, checked: false, ok: false, total: 0, okCount: 0, given: '' });
    go('train');
  }, [api, go, store]);

  const resumeTrain = React.useCallback(() => {
    if (train && train.task) { go('train'); return; }
    startTrain(store.session && store.session.topic ? store.session.topic : 'mix');
  }, [train, go, startTrain, store.session]);

  const answerTrain = React.useCallback((value) => {
    if (!train || train.checked) return;
    const ok = train.task.check(value);
    api.register(train.task, ok, value, 'train');
    setTrain(Object.assign({}, train, {
      checked: true,
      ok,
      given: value,
      total: train.total + 1,
      okCount: train.okCount + (ok ? 1 : 0),
    }));
    if (ok && (store.streak.cur + 1) % 5 === 0) toast('Серия ' + (store.streak.cur + 1), 'ok');
  }, [train, api, store.streak.cur, toast]);

  const nextTrain = React.useCallback(() => {
    if (!train) return;
    const task = chooseTask(train.topic, store, train.task.prompt);
    setTrain(Object.assign({}, train, { task, checked: false, ok: false, given: '' }));
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  }, [train, store, reduced]);

  const startTest = React.useCallback(() => {
    setTest({ tasks: buildTestSet(store), idx: 0, answers: [] });
    go('test');
  }, [go, store]);

  const answerTest = React.useCallback((value) => {
    if (!test) return;
    const task = test.tasks[test.idx];
    const ok = task.check(value);
    const answers = test.answers.concat([{ task, given: value, ok }]);
    api.register(task, ok, value, 'test');
    if (test.idx === test.tasks.length - 1) {
      const byTopic = {};
      answers.forEach((a) => {
        const k = a.task.topic;
        if (!byTopic[k]) byTopic[k] = { att: 0, ok: 0 };
        byTopic[k].att += 1;
        if (a.ok) byTopic[k].ok += 1;
      });
      const score = answers.filter((a) => a.ok).length;
      setResult({ score, total: test.tasks.length, byTopic, answers });
      setTest(null);
      api.saveTest(score, test.tasks.length);
      go('result');
    } else {
      setTest(Object.assign({}, test, { idx: test.idx + 1, answers }));
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    }
  }, [test, api, go, reduced]);

  const retryMistake = React.useCallback((snap) => {
    const task = restoreTask(snap);
    setTrain({ topic: task.topic, task, checked: false, ok: false, total: 0, okCount: 0, given: '' });
    go('train');
  }, [go]);

  const onNav = React.useCallback((id) => {
    if (id === 'home') { go('home'); return; }
    if (id === 'train') { resumeTrain(); return; }
    if (id === 'test') { if (test) go('test'); else startTest(); return; }
    go('stats');
  }, [go, resumeTrain, startTest, test]);

  const cycleTheme = useTheme(store.theme, api.setTheme);
  const themeIcon = store.theme === 'dark' ? 'moon' : store.theme === 'light' ? 'sun' : 'monitor';
  const themeLabel = store.theme === 'dark' ? 'Тёмная тема' : store.theme === 'light' ? 'Светлая тема' : 'Системная тема';

  const commands = React.useMemo(() => {
    const list = [
      { id: 'home', label: 'Главная', group: 'Экран', icon: 'spark', run: () => go('home') },
      { id: 'train', label: 'Тренировка', group: 'Экран', icon: 'play', run: resumeTrain },
      { id: 'test', label: 'Мини-тест', group: 'Экран', icon: 'target', run: startTest },
      { id: 'stats', label: 'Статистика', group: 'Экран', icon: 'chart', run: () => go('stats') },
    ];
    TOPIC_ORDER.forEach((t) => {
      list.push({ id: 'topic-' + t, label: 'Тема · ' + TOPICS[t].name, group: 'Старт', icon: TOPICS[t].icon, run: () => startTrain(t) });
    });
    list.push({ id: 'theme-light', label: 'Светлая тема', group: 'Оформление', icon: 'sun', run: () => api.setTheme('light') });
    list.push({ id: 'theme-dark', label: 'Тёмная тема', group: 'Оформление', icon: 'moon', run: () => api.setTheme('dark') });
    list.push({ id: 'theme-system', label: 'Системная тема', group: 'Оформление', icon: 'monitor', run: () => api.setTheme('system') });
    return list;
  }, [api, go, resumeTrain, startTest, startTrain]);

  /* клавиатура: Ctrl/Cmd+K, Esc, Enter */
  React.useEffect(() => {
    const onKey = (e) => {
      const meta = e.metaKey || e.ctrlKey;
      if (meta && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setPaletteOpen((v) => !v);
        return;
      }
      if (e.key === 'Escape') {
        if (paletteOpen) { setPaletteOpen(false); return; }
        if (view === 'test' && test) { setTestQuitAsk(true); return; }
        if (view === 'train' || view === 'result' || view === 'stats') { go('home'); return; }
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
    screen = (
      <HomeView
        store={store}
        totals={totals}
        onStart={startTrain}
        onTest={startTest}
        onResume={resumeTrain}
        onNav={go}
      />
    );
  } else if (view === 'train') {
    screen = (
      <TrainView
        train={train || { task: null }}
        onAnswer={answerTrain}
        onNext={nextTrain}
        onSkip={nextTrain}
        onExit={() => go('home')}
        onOpenStats={() => go('stats')}
        onDock={setDockActive}
      />
    );
  } else if (view === 'test' && test) {
    screen = (
      <TestView
        test={test}
        onAnswer={answerTest}
        onQuit={() => { setTestQuitAsk(false); setTest(null); go('home'); }}
        askQuit={testQuitAsk}
        onAskQuit={setTestQuitAsk}
        onExit={() => go('home')}
      />
    );
  } else if (view === 'result' && result) {
    screen = <ResultView result={result} onAgain={startTest} onStats={() => go('stats')} />;
  } else if (view === 'stats') {
    screen = (
      <StatsView
        store={store}
        totals={totals}
        onStart={startTrain}
        onRetryMistake={retryMistake}
        onExport={api.exportJSON}
        onReset={() => { api.reset(); toast('Данные удалены'); go('home'); }}
        onBack={() => go('home')}
      />
    );
  } else {
    screen = (
      <div className="screen">
        <Empty icon="layers" title="Экран не найден" text="Вернитесь на главную.">
          <Button variant="primary" onClick={() => go('home')}>На главную</Button>
        </Empty>
      </div>
    );
  }

  return (
    <div className="app" data-view={view}>
      <header className={cx('hdr', scrolled && 'is-scrolled')}>
        <div className="hdr-inner page">
          <button type="button" className="brand" onClick={() => go('home')} aria-label="101 · на главную">
            <Logo />
            <span className="brand-text">
              <span className="brand-name">101</span>
              <span className="brand-sub">ОГЭ · информатика</span>
            </span>
          </button>

          <nav className="nav is-pilled" aria-label="Основная навигация" ref={navRef}>
            <span className="nav-pill" ref={navPillRef} aria-hidden="true" />
            {NAV_ITEMS.map((item) => {
              const active = view === item.id || (item.id === 'test' && view === 'result');
              return (
                <button
                  key={item.id}
                  type="button"
                  className={cx('nav-item', active && 'is-active')}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => onNav(item.id)}
                >
                  <Icon name={item.icon} size={16} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="hdr-actions">
            <button type="button" className="cmdk" onClick={() => setPaletteOpen(true)} title="Палитра команд">
              <Icon name="search" size={16} />
              <span className="cmdk-text">Поиск</span>
              <Kbd>Ctrl K</Kbd>
            </button>
            <div className="theme-seg">
              <Segmented items={THEME_ITEMS} value={store.theme} onChange={api.setTheme} label="Тема оформления" />
            </div>
            <div className="theme-cycle">
              <IconButton icon={themeIcon} label={themeLabel} onClick={cycleTheme} />
            </div>
          </div>
        </div>
      </header>

      <main id="main" className="main page">
        <ErrorBoundary>{screen}</ErrorBoundary>
      </main>

      <footer className="foot">
        <div className="page foot-inner">
          <span>Тренажёр ОГЭ · данные в браузере</span>
          <button type="button" className="foot-key" onClick={() => setPaletteOpen(true)}>
            <Icon name="command" size={13} /> K
          </button>
        </div>
      </footer>

      <nav className={cx('bottom-nav', dockActive && 'is-away')} aria-label="Навигация" ref={bnavRef}>
        <span className="bnav-pill" ref={bnavPillRef} aria-hidden="true" />
        {NAV_ITEMS.map((item) => {
          const active = view === item.id || (item.id === 'test' && view === 'result');
          return (
            <button
              key={item.id}
              type="button"
              className={cx('bnav-item', active && 'is-active')}
              aria-current={active ? 'page' : undefined}
              onClick={() => onNav(item.id)}
            >
              <Icon name={item.icon} size={21} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <ToastHost items={toasts} />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} commands={commands} />
    </div>
  );
}

const rootEl = document.getElementById('root');
if (rootEl) {
  rootEl.innerHTML = '';
  ReactDOM.createRoot(rootEl).render(<App />);
}
