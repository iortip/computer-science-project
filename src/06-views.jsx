/* ============================================================
   06-views.jsx — экраны: Home / Train / Test / Result / Stats
   ============================================================ */

/* toneOf — в 05-ui.jsx (рядом с Meter), чтобы порог был один на всё приложение */
const statusWord = (p) => (p === null || p === undefined ? 'нет данных' : p >= 85 ? 'уверенно' : p >= 60 ? 'закрепить' : 'повторить');

const monthNames = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];

/* вторая строка H1 — табло. Ширина резервируется по самому длинному слову */
/* вторая строка H1 — золотой курсив: строчные, потому что серифная
   антиква в капители на 66px читается как плакат, а не как заголовок */
const FLAP_WORDS = ['без повторов', 'без зубрёжки', 'без воды'];
const shortDate = (ts) => {
  const d = new Date(ts);
  return `${d.getDate()} ${monthNames[d.getMonth()]}`;
};

/* ============================================================
   ГЛАВНАЯ
   ============================================================ */
function HomeView({ store, totals, onStart, onTest, onResume, onNav }) {
  const session = store.session;
  const lastTopic = session && session.topic ? session.topic : 'mix';
  const lastTitle = lastTopic === 'mix' ? 'Все темы' : TOPICS[lastTopic].short;
  const streak = store.streak || { cur: 0, best: 0 };
  const hasData = totals.att > 0;
  const reduced = useReducedMotion();
  const heroRef = React.useRef(null);

  return (
    <div className="screen screen--home">
      <section className="hero" ref={heroRef}>
        <BitsField hostRef={heroRef} />
        <div className="hero-copy">
          <Reveal index={0} className="hero-brandline">
            <LogoAnchor />
            <Chip icon="spark">ОГЭ · информатика · 9 класс</Chip>
          </Reveal>
          <h1 className="hero-title">
            <span className="fold-line"><Fold text="ОГЭ по информатике" /></span>
            <SplitFlap words={FLAP_WORDS} interval={3200} />
          </h1>
          <Reveal index={2} as="p" className="hero-sub">
            Новые числа в каждом задании — заучить ответы невозможно.
          </Reveal>
          <Reveal index={3} className="hero-actions">
            <Button variant="primary" size="lg" iconRight="arrowRight" onClick={() => onStart('mix')}>
              Тренировка
            </Button>
            <Button variant="glass" size="lg" icon="play" onClick={onTest}>
              Мини-тест
            </Button>
          </Reveal>
          <Reveal index={4} className="hero-metrics">
            <span className="hero-metric">
              <span className="hero-metric-k">Точность</span>
              <span className="hero-metric-v">{hasData ? totals.pct + '%' : '—'}</span>
            </span>
            <span className="hero-div" aria-hidden="true" />
            <span className="hero-metric">
              <span className="hero-metric-k">Ответов</span>
              <span className="hero-metric-v">{totals.att}</span>
            </span>
            <span className="hero-div" aria-hidden="true" />
            <span className="hero-metric">
              <span className="hero-metric-k">Серия</span>
              <span className="hero-metric-v">
                <Icon name="flame" size={15} />
                {streak.cur}
              </span>
            </span>
          </Reveal>
        </div>

        <Reveal index={2} className="hero-aside">
          <Card glow blur className="continue-card">
            <div className="continue-head">
              <span className="eyebrow">Продолжить</span>
              <Chip icon="flame" tone="warm">{streak.cur}</Chip>
            </div>
            <div className="continue-main">
              <Ring value={hasData ? totals.pct : null} size={96} stroke={8} label="точность" />
              <div className="continue-text">
                <p className="continue-topic">{hasData ? lastTitle : 'Первая тема'}</p>
                <p className="continue-sub">
                  {session && session.total ? `${session.ok} из ${session.total} верно` : 'без спешки и повторов'}
                </p>
              </div>
            </div>
            <div className="continue-foot">
              <Button variant={hasData ? 'soft' : 'primary'} full iconRight="arrowRight" onClick={() => onResume(lastTopic)}>
                {hasData ? 'Продолжить' : 'Начать'}
              </Button>
            </div>
          </Card>
        </Reveal>
      </section>

      <section className="section" aria-labelledby="topics-title">
        <div className="section-head">
          <h2 id="topics-title" className="section-title"><Fold text="Темы" /></h2>
          <button type="button" className="link" onClick={() => onNav('stats')}>
            Статистика
            <Icon name="chevronRight" size={14} />
          </button>
        </div>
        <div className="topic-grid">
          {TOPIC_ORDER.map((key, i) => {
            const t = TOPICS[key];
            const st = topicStat(store, key);
            return (
              <Reveal index={i + 1} key={key}>
                <Card as="button" glow interactive className="topic-card" onClick={() => onStart(key)} aria-label={`Тренировка: ${t.name}`}>
                  <span className="topic-glyph"><Icon name={t.icon} size={20} /></span>
                  <span className="topic-body">
                    <span className="topic-name">{t.name}</span>
                    <span className="topic-blurb">{t.blurb}</span>
                  </span>
                  <span className="topic-ring">
                    <Ring value={st.pct} size={54} stroke={5}>
                      <span className="ring-mini">{st.pct === null ? <Icon name="dot" size={12} /> : st.pct + '%'}</span>
                    </Ring>
                  </span>
                  <span className="topic-foot">
                    <span className="topic-count">{st.att ? `${st.ok} / ${st.att}` : 'нет данных'}</span>
                    <span className="topic-go"><Icon name="arrowRight" size={16} /></span>
                  </span>
                </Card>
              </Reveal>
            );
          })}
        </div>
      </section>

      <Reveal index={2} className="home-note">
        <Icon name="clock" size={16} />
        <span>Одна сессия — 5–7 минут, потом разбор</span>
      </Reveal>
    </div>
  );
}

/* ============================================================
   ТРЕНИРОВКА
   ============================================================ */
function TrainView({ train, onAnswer, onNext, onSkip, onExit, onOpenStats, onDock }) {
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
      if (!el || !window.matchMedia('(max-width: 900px)').matches) { setDock(false); return; }
      const rect = el.getBoundingClientRect();
      setDock(rect.bottom < 96);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(check); };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    check();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
      setDock(false);
    };
  }, [taskKey]);

  React.useEffect(() => { if (onDock) onDock(dock); }, [dock, onDock]);

  React.useEffect(() => {
    setDraft('');
    setHintOpen(false);
    setSolOpen(false);
    setNeedAnswer(false);
    const t = setTimeout(() => {
      if (inputRef.current) inputRef.current.focus({ preventScroll: true });
    }, 60);
    return () => clearTimeout(t);
  }, [taskKey]);

  if (!task) {
    return (
      <div className="screen">
        <Empty icon="layers" title="Задание не выбрано" text="Вернитесь на главную и выберите тему.">
          <Button variant="primary" onClick={onExit}>На главную</Button>
        </Empty>
      </div>
    );
  }

  const checked = train.checked;
  const ok = train.ok;
  const topic = TOPICS[task.topic];

  const submit = () => {
    if (checked) { onNext(); return; }
    if (!String(draft).trim()) {
      setNeedAnswer(true);
      if (inputRef.current) inputRef.current.focus();
      return;
    }
    setNeedAnswer(false);
    onAnswer(draft);
  };

  const onKey = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div className="screen screen--train">
      <div className="screen-bar">
        <IconButton icon="arrowLeft" label="На главную" onClick={onExit} />
        <div className="bar-chips">
          <Chip icon={topic.icon}>{topic.short}</Chip>
          <span className="bar-sub">{task.sub}</span>
        </div>
        <div className="score" title="Верно из всех">
          <span className="score-ok">{train.okCount}</span>
          <span className="score-sep">/</span>
          <span className="score-all">{train.total}</span>
        </div>
      </div>

      <Reveal key={taskKey} index={0} className="task-wrap">
        <Card blur className="task-card" data-state={checked ? (ok ? 'ok' : 'err') : 'idle'}>
          <div className="task-top">
            <span className="eyebrow">{checked ? (ok ? 'Верно' : 'Мимо') : 'Задание'}</span>
            <button type="button" className="link link--quiet" onClick={onOpenStats}>
              <Icon name="chart" size={14} />
              Прогресс
            </button>
          </div>

          <Rich html={task.prompt} className="task-text" />

          <div className="answer-row" ref={rowRef}>
            <Field
              inputRef={inputRef}
              value={checked ? train.given : draft}
              onChange={(e) => { setDraft(e.target.value); if (needAnswer) setNeedAnswer(false); }}
              onKeyDown={onKey}
              placeholder="Ответ"
              ariaLabel="Ответ на задание"
              disabled={checked}
              status={checked ? (ok ? 'ok' : 'err') : needAnswer ? 'err' : null}
              suffix={checked ? <Icon name={ok ? 'check' : 'x'} size={18} /> : null}
              describedBy="train-feedback"
            />
            <Button variant="primary" onClick={submit} iconRight={checked ? 'arrowRight' : null}>
              {checked ? 'Дальше' : 'Проверить'}
            </Button>
          </div>
          {needAnswer ? <p className="field-error">Введите ответ или откройте подсказку</p> : null}

          <div className="task-tools">
            <button
              type="button"
              className={cx('tool', hintOpen && 'is-open')}
              onClick={() => setHintOpen((v) => !v)}
              aria-expanded={hintOpen}
              title="Tab — подсказка"
            >
              <Icon name="bulb" size={16} />
              Подсказка
            </button>
            <span className="grow" />
            {!checked ? (
              <button type="button" className="tool" onClick={onSkip}>
                Пропустить
              </button>
            ) : null}
          </div>

          {hintOpen && !checked ? (
            <div className="hint-block">
              <Rich html={task.hint} />
            </div>
          ) : null}
        </Card>

        <div className="feedback-live" aria-live="polite">
          {checked ? (ok ? 'Верно. ' + task.answer : 'Мимо. Правильный ответ: ' + task.answer) : ''}
        </div>

        {checked ? (
          <div className={'feedback feedback--' + (ok ? 'ok' : 'err')} id="train-feedback">
            <div className="feedback-head">
              <span className="feedback-badge"><Icon name={ok ? 'check' : 'x'} size={15} /></span>
              <span className="feedback-title">{ok ? 'Верно' : 'Мимо'}</span>
              <span className="feedback-answer">
                ответ <b>{task.answer}</b>
              </span>
            </div>
            <Accordion
              title="Разбор"
              meta={ok ? 'по шагам' : 'где ошибка'}
              open={solOpen}
              onToggle={() => setSolOpen((v) => !v)}
              tone={ok ? 'ok' : 'err'}
            >
              <Rich html={task.solution} className="solution" />
            </Accordion>
          </div>
        ) : null}
      </Reveal>

      <div className="train-hints" aria-hidden="true">
        <span><Kbd>Enter</Kbd> проверить</span>
        <span><Kbd>Tab</Kbd> подсказка</span>
        <span><Kbd>Esc</Kbd> главная</span>
      </div>

      {dock ? (
        <div className="dock is-open">
          <Field
            value={checked ? train.given : draft}
            onChange={(e) => { setDraft(e.target.value); if (needAnswer) setNeedAnswer(false); }}
            onKeyDown={onKey}
            placeholder="Ответ"
            ariaLabel="Ответ на задание (панель)"
            disabled={checked}
            status={checked ? (ok ? 'ok' : 'err') : null}
          />
          {checked ? <span className="dock-state">{ok ? 'Верно' : 'Мимо'}</span> : null}
          <Button variant="primary" onClick={submit} iconRight={checked ? 'arrowRight' : null}>
            {checked ? 'Дальше' : 'Проверить'}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

/* ============================================================
   МИНИ-ТЕСТ
   ============================================================ */
function TestView({ test, onAnswer, onQuit, onExit, askQuit, onAskQuit }) {
  const [draft, setDraft] = React.useState('');
  const [err, setErr] = React.useState('');
  const inputRef = React.useRef(null);
  const task = test.tasks[test.idx];

  React.useEffect(() => {
    setDraft('');
    setErr('');
    const t = setTimeout(() => {
      if (inputRef.current) inputRef.current.focus({ preventScroll: true });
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

  return (
    <div className="screen screen--test">
      <div className="screen-bar">
        <IconButton icon="x" label="Прервать тест" onClick={() => onAskQuit(true)} />
        <div className="bar-chips">
          <Chip icon="target">Мини-тест</Chip>
          <span className="bar-sub">{TOPICS[task.topic].short}</span>
        </div>
        <div className="score">
          <span className="score-ok">{test.idx + 1}</span>
          <span className="score-sep">/</span>
          <span className="score-all">{test.tasks.length}</span>
        </div>
      </div>

      <div className="dots" aria-label={`Задание ${test.idx + 1} из ${test.tasks.length}`}>
        {test.tasks.map((t, i) => {
          /* полоски кодируют исход: зелёная — верно, красная — мимо,
             золотая — текущее. Раньше все пройденные были одинаковыми. */
          const a = test.answers[i];
          return (
            <span
              key={i}
              className={cx(
                'dot',
                i < test.idx && 'is-done',
                a && (a.ok ? 'is-ok' : 'is-err'),
                i === test.idx && 'is-current'
              )}
              title={a ? `Задание ${i + 1}: ${a.ok ? 'верно' : 'мимо'}` : `Задание ${i + 1}`}
            />
          );
        })}
      </div>

      <Reveal key={test.idx} index={0} className="task-wrap">
        <Card blur className="task-card">
          <div className="task-top">
            <span className="eyebrow">Задание {test.idx + 1}</span>
            <span className="task-sub">{task.sub}</span>
          </div>
          <Rich html={task.prompt} className="task-text" />
          <div className="answer-row">
            <Field
              inputRef={inputRef}
              value={draft}
              onChange={(e) => { setDraft(e.target.value); if (err) setErr(''); }}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }}
              placeholder="Ответ"
              ariaLabel="Ответ на задание"
              status={err ? 'err' : null}
            />
            <Button variant="primary" onClick={submit} iconRight={last ? 'check' : 'arrowRight'}>
              {last ? 'Завершить' : 'Дальше'}
            </Button>
          </div>
          <p className="test-note">
            <Icon name="clock" size={14} />
            Разбор — в конце теста
          </p>
          {err ? <p className="field-error">{err} — введите число или слово</p> : null}
        </Card>
      </Reveal>

      <div className="train-hints" aria-hidden="true">
        <span><Kbd>Enter</Kbd> дальше</span>
        <span><Kbd>Esc</Kbd> выход</span>
      </div>

      <Sheet
        open={askQuit}
        onClose={() => onAskQuit(false)}
        title="Прервать тест?"
        footer={
          <div className="row-actions">
            <Button variant="quiet" onClick={() => onAskQuit(false)}>Продолжить</Button>
            <Button variant="danger" onClick={() => { onAskQuit(false); onQuit(); }}>Прервать</Button>
          </div>
        }
      >
        <p className="sheet-text">Ответы этой попытки не сохранятся.</p>
      </Sheet>
    </div>
  );
}

/* ============================================================
   РЕЗУЛЬТАТ
   ============================================================ */
function ResultView({ result, onAgain, onStats }) {
  const [openIdx, setOpenIdx] = React.useState(-1);
  const pct = result.total ? Math.round((result.score / result.total) * 100) : 0;
  const mistakes = result.answers.filter((a) => !a.ok);
  const tone = toneOf(pct);

  return (
    <div className="screen screen--result">
      <Reveal index={0}>
        <Card blur className="result-hero" data-tone={tone}>
          <div className="result-ring">
            <Ring value={pct} size={176} stroke={11} label="верных" tone={tone} />
          </div>
          <div className="result-copy">
            <span className="eyebrow">Мини-тест завершён</span>
            <h1 className="result-title">
              {result.score} из {result.total}
            </h1>
            <p className="result-sub">
              {pct >= 85 ? 'Уверенный уровень.' : pct >= 60 ? 'База есть, часть тем закрепить.' : 'Начать стоит с тренировки.'}
            </p>
          </div>
          <div className="result-actions">
            <Button variant="primary" icon="refresh" onClick={onAgain}>Ещё раз</Button>
            <Button variant="ghost" icon="chart" onClick={onStats}>К статистике</Button>
          </div>
        </Card>
      </Reveal>

      {/* сводка по темам и разбор — в две колонки: на широком экране
          итог не растягивается одной узкой полосой в пустоте */}
      <div className="result-cols">
      <Reveal index={1} className="section">
        <div className="section-head">
          <h2 className="section-title"><Fold text="По темам" /></h2>
          <span className="section-note">{mistakes.length ? mistakes.length + ' с ошибкой' : 'без ошибок'}</span>
        </div>
        <Card className="breakdown">
          {Object.entries(result.byTopic).map(([key, v]) => {
            const p = Math.round((v.ok / v.att) * 100);
            return (
              <div className="brow" key={key}>
                <span className="brow-ico"><Icon name={TOPICS[key].icon} size={17} /></span>
                <span className="brow-name">{TOPICS[key].short}</span>
                <Meter value={p} tone={toneOf(p)} label={`${p}%`} />
                <span className="brow-num">{v.ok}/{v.att}</span>
              </div>
            );
          })}
        </Card>
      </Reveal>

      <Reveal index={2} className="section">
        <div className="section-head">
          <h2 className="section-title"><Fold text="Разбор" /></h2>
          <span className="section-note">только ошибки</span>
        </div>
        {mistakes.length ? (
          <div className="mistake-list">
            {mistakes.map((a, i) => (
              <Reveal index={i} key={i}>
                <Accordion
                  title={`${i + 1}. ${TOPICS[a.task.topic].short}`}
                  meta={a.given ? a.given + ' → ' + a.task.answer : '— → ' + a.task.answer}
                  open={openIdx === i}
                  onToggle={() => setOpenIdx(openIdx === i ? -1 : i)}
                  tone="err"
                >
                  <Rich html={a.task.prompt} className="task-text task-text--compact" />
                  <div className="answer-line">
                    <span>Ваш ответ</span>
                    <b>{a.given || '—'}</b>
                    <span>Верно</span>
                    <b>{a.task.answer}</b>
                  </div>
                  <Rich html={a.task.solution} className="solution" />
                </Accordion>
              </Reveal>
            ))}
          </div>
        ) : (
          <Empty icon="checkCircle" title="Ошибок нет" text="Все десять заданий решены верно." />
        )}
      </Reveal>
      </div>
    </div>
  );
}

/* ============================================================
   СТАТИСТИКА
   ============================================================ */
function ActivityChart({ data }) {
  const max = Math.max(4, ...data.map((d) => d.count));
  const W = 560;
  const H = 132;
  const padX = 4;
  const barW = (W - padX * 2) / data.length;
  const total = data.reduce((a, d) => a + d.count, 0);
  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Активность за 14 дней: ${total} ответов`} preserveAspectRatio="none">
        {[0.25, 0.5, 0.75].map((k) => (
          <line key={k} x1="0" x2={W} y1={H - 22 - k * (H - 34)} y2={H - 22 - k * (H - 34)} className="chart-grid" />
        ))}
        {data.map((d, i) => {
          const h = Math.max(d.count ? 5 : 2, (d.count / max) * (H - 36));
          const x = padX + i * barW + barW * 0.2;
          const w = barW * 0.6;
          const isToday = i === data.length - 1;
          return (
            <g key={d.key} className="chart-col">
              <rect
                x={x}
                y={H - 22 - h}
                width={w}
                height={h}
                rx={Math.min(4, w / 2)}
                className={cx('chart-bar', d.count === 0 && 'is-zero', isToday && 'is-today')}
              />
              <title>{`${d.num} ${monthNames[new Date(d.date).getMonth()]} · ${d.count}`}</title>
            </g>
          );
        })}
        <line x1="0" x2={W} y1={H - 22} y2={H - 22} className="chart-axis" />
      </svg>
      <div className="chart-labels">
        {data.map((d, i) => (
          <span key={d.key} className={cx('chart-label', i === data.length - 1 && 'is-today')}>
            {i % 2 === 0 || i === data.length - 1 ? d.num : ''}
          </span>
        ))}
      </div>
    </div>
  );
}

function StatsView({ store, totals, onStart, onRetryMistake, onExport, onReset, onBack }) {
  const activityData = React.useMemo(() => activity(store, 14), [store]);
  const weak = weakSubs(store, 5);
  const tests = store.tests || [];
  const best = tests.length ? Math.max(...tests.map((t) => Math.round((t.score / t.total) * 100))) : null;
  const [askReset, setAskReset] = React.useState(false);

  return (
    <div className="screen screen--stats">
      <div className="screen-bar">
        <IconButton icon="arrowLeft" label="На главную" onClick={onBack} />
        <div className="bar-chips">
          <h1 className="bar-title">Статистика</h1>
        </div>
        <div className="bar-actions">
          <IconButton icon="download" label="Скачать JSON" onClick={onExport} />
          <IconButton icon="trash" label="Сбросить данные" onClick={() => setAskReset(true)} />
        </div>
      </div>

      <div className="metric-grid">
        <Reveal index={0} className="metric">
          <span className="metric-k">Ответов</span>
          <span className="metric-v"><SpringNumber value={totals.att} /></span>
          <span className="metric-note">{totals.empty ? 'пока пусто' : 'за всё время'}</span>
        </Reveal>
        <Reveal index={1} className="metric">
          <span className="metric-k">Верных</span>
          <span className="metric-v"><SpringNumber value={totals.ok} /></span>
          <span className="metric-note">из {totals.att || 0}</span>
        </Reveal>
        <Reveal index={2} className="metric">
          <span className="metric-k">Точность</span>
          <span className="metric-v"><SpringNumber value={totals.pct} suffix="%" /></span>
          <span className="metric-note">{statusWord(totals.empty ? null : totals.pct)}</span>
        </Reveal>
        <Reveal index={3} className="metric">
          <span className="metric-k">Тесты</span>
          <span className="metric-v"><SpringNumber value={tests.length} /></span>
          <span className="metric-note">{best === null ? 'нет попыток' : 'лучший ' + best + '%'}</span>
        </Reveal>
      </div>

      <Reveal index={1} className="section">
        <div className="section-head">
          <h2 className="section-title"><Fold text="Активность" /></h2>
          <span className="section-note">14 дней</span>
        </div>
        <Card blur className="chart-card">
          <ActivityChart data={activityData} />
          <div className="chart-foot">
            <span><i className="swatch" /> ответы</span>
            <span className="grow" />
            <span>{activityData.reduce((a, d) => a + d.count, 0)} за две недели</span>
          </div>
        </Card>
      </Reveal>

      <Reveal index={2} className="section">
        <div className="section-head">
          <h2 className="section-title"><Fold text="По темам" /></h2>
          <button type="button" className="link" onClick={() => onStart(weakestTopic(store))}>
            <Icon name="target" size={14} />
            Слабая тема
          </button>
        </div>
        <Card className="breakdown">
          {TOPIC_ORDER.map((key) => {
            const st = topicStat(store, key);
            return (
              <div className="brow brow--full" key={key}>
                <span className="brow-ico"><Icon name={TOPICS[key].icon} size={17} /></span>
                <span className="brow-name">{TOPICS[key].name}</span>
                <Meter value={st.pct} label={fmtPct(st.pct)} />
                <span className="brow-num">{st.att ? `${st.ok}/${st.att}` : '—'}</span>
                <Pill tone={toneOf(st.pct)}>{statusWord(st.pct)}</Pill>
              </div>
            );
          })}
        </Card>
      </Reveal>

      <Reveal index={3} className="section">
        <div className="section-head">
          <h2 className="section-title"><Fold text="Слабые подтемы" /></h2>
          <span className="section-note">по точности</span>
        </div>
        {weak.length ? (
          <Card className="weak-list">
            {weak.map((w) => (
              <button type="button" className="weak-row" key={w.sub} onClick={() => onStart(w.topic)}>
                <span className="weak-name">{w.sub}</span>
                <span className="weak-meta">{w.ok}/{w.att}</span>
                <Meter value={w.pct} tone={toneOf(w.pct)} />
                <span className="weak-pct">{w.pct}%</span>
                <Icon name="chevronRight" size={16} />
              </button>
            ))}
          </Card>
        ) : (
          <Empty icon="target" title="Нет слабых подтем" text="Решите по два задания в подтеме, чтобы увидеть разбивку." />
        )}
      </Reveal>

      <Reveal index={4} className="section">
        <div className="section-head">
          <h2 className="section-title"><Fold text="Тетрадь ошибок" /></h2>
          <span className="section-note">{store.mistakes.length} записей</span>
        </div>
        {store.mistakes.length ? (
          <Card className="mistakes">
            {store.mistakes.slice().reverse().slice(0, 8).map((m) => (
              <div className="mistake-row" key={m.prompt}>
                <div className="mistake-main">
                  <span className="mistake-sub">{m.sub}</span>
                  <span className="mistake-line">
                    <b>{m.given || '—'}</b>
                    <Icon name="arrowRight" size={13} />
                    <b>{m.answer}</b>
                  </span>
                </div>
                <span className="mistake-date">{shortDate(m.d)}</span>
                <Button size="sm" variant="quiet" onClick={() => onRetryMistake(m)}>Повторить</Button>
              </div>
            ))}
          </Card>
        ) : (
          <Empty icon="book" title="Пока чисто" text="Неверные задания попадут сюда автоматически." />
        )}
      </Reveal>

      <div className="stats-actions">
        <Button variant="ghost" icon="download" onClick={onExport}>Скачать JSON</Button>
        <Button variant="quiet" icon="trash" onClick={() => setAskReset(true)}>Сбросить данные</Button>
      </div>

      <Sheet
        open={askReset}
        onClose={() => setAskReset(false)}
        title="Сбросить статистику?"
        footer={
          <div className="row-actions">
            <Button variant="quiet" onClick={() => setAskReset(false)}>Отмена</Button>
            <Button variant="danger" onClick={() => { setAskReset(false); onReset(); }}>Сбросить</Button>
          </div>
        }
      >
        <p className="sheet-text">Ответы, серия и тетрадь ошибок будут удалены без возможности вернуть.</p>
      </Sheet>
    </div>
  );
}
