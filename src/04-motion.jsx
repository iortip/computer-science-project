/* ============================================================
   04-motion.jsx — моушн-примитивы без библиотек
   Только transform / opacity / filter / clip-path.
   Всё уважает prefers-reduced-motion.
   ============================================================ */

const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';

function useReducedMotion() {
  const [reduced, setReduced] = React.useState(
    () => typeof window !== 'undefined' && window.matchMedia(REDUCED_QUERY).matches
  );
  React.useEffect(() => {
    const mq = window.matchMedia(REDUCED_QUERY);
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

/* blur-reveal: элемент входит с y+12, blur 14 → 0, стаггер по index */
function Reveal({ as, index, className, children, ...rest }) {
  const Tag = as || 'div';
  const cls = 'reveal' + (className ? ' ' + className : '');
  return (
    <Tag className={cls} style={{ '--i': index || 0 }} {...rest}>
      {children}
    </Tag>
  );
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
    if (reduced) { value.current = target; setDisplay(target); return undefined; }
    let raf = 0;
    let last = performance.now();
    const tick = (now) => {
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

function SpringNumber({ value, suffix, decimals }) {
  const v = useSpringNumber(value);
  const d = decimals || 0;
  const text = d ? v.toFixed(d) : String(Math.round(v));
  return <span className="num">{text}{suffix || ''}</span>;
}

/* прогресс-кольцо: dashoffset с мягким «доездом» */
function Ring({ value, size, stroke, tone, label, sub, children }) {
  const s = size || 132;
  const sw = stroke || 9;
  const r = (s - sw) / 2;
  const C = 2 * Math.PI * r;
  const pct = value === null || value === undefined ? 0 : Math.max(0, Math.min(100, value));
  const [offset, setOffset] = React.useState(C);
  const reduced = useReducedMotion();

  React.useEffect(() => {
    const id = requestAnimationFrame(() => setOffset(C - (C * pct) / 100));
    return () => cancelAnimationFrame(id);
  }, [pct, C]);

  const state = tone || (pct >= 85 ? 'ok' : pct >= 60 ? 'warn' : 'err');
  const isEmpty = value === null || value === undefined;

  return (
    <div className={'ring' + (isEmpty ? ' is-empty' : '')} data-tone={state}>
      <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`} aria-hidden="true">
        <circle className="ring-track" cx={s / 2} cy={s / 2} r={r} fill="none" strokeWidth={sw} />
        <circle
          className="ring-value"
          cx={s / 2}
          cy={s / 2}
          r={r}
          fill="none"
          strokeWidth={sw}
          strokeLinecap="round"
          strokeDasharray={C.toFixed(1)}
          strokeDashoffset={reduced ? C - (C * pct) / 100 : offset.toFixed(1)}
          transform={`rotate(-90 ${s / 2} ${s / 2})`}
        />
      </svg>
      <div className="ring-center">
        {children || (
          <span className="ring-num">
            {isEmpty ? '—' : <SpringNumber value={pct} />}
            {isEmpty ? null : <small>%</small>}
          </span>
        )}
        {label ? <span className="ring-label">{label}</span> : null}
        {sub ? <span className="ring-sub">{sub}</span> : null}
      </div>
    </div>
  );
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
    window.addEventListener('scroll', onScroll, { passive: true });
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
      if (Math.abs(tx - cx) < 0.12 && Math.abs(ty - cy) < 0.12) { raf = 0; return; }
      raf = requestAnimationFrame(tick);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
    const move = (e) => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      tx = ((e.clientX - rect.left) / rect.width) * 100;
      ty = ((e.clientY - rect.top) / rect.height) * 100;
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
    el.addEventListener('pointermove', move, { passive: true });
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
    const t = setTimeout(() => { setMounted(false); setClosing(false); }, exitMs || 180);
    return () => clearTimeout(t);
  }, [open, mounted, exitMs]);
  return { mounted, closing };
}

/* переход между экранами: View Transitions API + graceful fallback */
function useScreenTransition(reduced) {
  const [route, setRoute] = React.useState({ name: 'home', nonce: 0 });
  const go = React.useCallback((name, params) => {
    const doIt = () => setRoute({ name, params: params || {}, nonce: Date.now() });
    if (reduced || typeof document.startViewTransition !== 'function') {
      doIt();
      return;
    }
    try { document.startViewTransition(doIt); } catch (e) { doIt(); }
  }, [reduced]);
  return [route, go];
}

/* блокировка прокрутки под модалкой */
function useScrollLock(active) {
  React.useEffect(() => {
    if (!active) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [active]);
}

const prefersFinePointer = () =>
  typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches;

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
      return el ? { x: el.offsetLeft, w: el.offsetWidth } : null;
    };
    const paint = (x, w) => {
      pill.style.transform = 'translateX(' + Math.max(0, x).toFixed(2) + 'px)';
      pill.style.width = Math.max(28, w).toFixed(2) + 'px';
    };

    /* data-settled: пока капсула едет, подпись активного пункта остаётся
       светлой. Иначе на тёмном фоне появляется тёмный текст без золотой
       подложки — 200 мс нечитаемого пункта при каждом переходе. */
    const settle = (on) => { nav.setAttribute('data-settled', on ? '1' : '0'); };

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
    const tick = (now) => {
      const dt = Math.min((now - last) / 1000, 0.032);
      last = now;
      const ax = springStep(lx, lvx, goal.x, 420, 34, dt);
      lx = ax[0]; lvx = ax[1];
      const aw = springStep(lw, lvw, goal.w, 320, 30, dt);
      lw = aw[0]; lvw = aw[1];
      const at = springStep(tx, tvx, goal.x, 170, 24, dt);
      tx = at[0]; tvx = at[1];

      const stretch = Math.min(26, Math.abs(lx - tx) * 0.85);
      paint(lx, lw + stretch);
      pos.current = { lx, lw, tx };

      const settled = Math.abs(goal.x - lx) < 0.4 && Math.abs(lvx) < 4 &&
        Math.abs(goal.w - lw) < 0.4 && Math.abs(lvw) < 4;
      if (settled) {
        pos.current = { lx: goal.x, lw: goal.w, tx: goal.x };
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
function SplitFlap({ words, interval }) {
  const reduced = useReducedMotion();
  const list = words && words.length ? words : ['БЕЗ ПОВТОРОВ'];
  const [idx, setIdx] = React.useState(0);
  const longest = list.reduce((a, b) => (b.length > a.length ? b : a), '');
  const cells = longest.length;
  const current = reduced ? list[0] : list[idx];

  React.useEffect(() => {
    if (reduced || list.length < 2) return undefined;
    const id = setInterval(() => setIdx((i) => (i + 1) % list.length), interval || 3200);
    return () => clearInterval(id);
  }, [reduced, interval, list.length]);

  const chars = current.split('');
  return (
    <span className="sf" data-cells={cells}>
      <span className="sf-row" aria-hidden="true" aria-live="off">
        {Array.from({ length: cells }).map((_, i) => {
          const ch = chars[i];
          const space = !ch || ch === ' ';
          return (
            <span key={i} className={'sf-cell' + (space ? ' is-space' : '')}>
              {space ? null : (
                <span className="sf-glyph" key={current + '-' + i} style={{ '--i': i }}>{ch}</span>
              )}
            </span>
          );
        })}
      </span>
      {/* скринридеру — статичный текст, без «табло» */}
      <span className="sr-only">{list[0].toLowerCase()}</span>
    </span>
  );
}

/* ---------- 2.3 fold-reveal заголовка ---------- */
function Fold({ text, start }) {
  const words = String(text || '').split(' ');
  let step = start || 0;
  return (
    <React.Fragment>
      {words.map((word, wi) => (
        <React.Fragment key={wi}>
          <span className="fold-word">
            {word.split('').map((ch, ci) => {
              const i = step++;
              return <span className="fold-ch" key={ci} style={{ '--i': i }}>{ch}</span>;
            })}
          </span>
          {wi < words.length - 1 ? ' ' : null}
        </React.Fragment>
      ))}
    </React.Fragment>
  );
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
    s = (s * 1664525 + 1013904223) >>> 0;
    out += (s >>> 29) & 1 ? '1' : '0';
  }
  return out;
}

function BitsField({ hostRef }) {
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
    const move = (e) => {
      const rect = host.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      tx = ((e.clientX - rect.left) / rect.width) * 100;
      ty = ((e.clientY - rect.top) / rect.height) * 100;
      if (!raf) raf = requestAnimationFrame(paint);
    };
    host.addEventListener('pointermove', move, { passive: true });
    return () => {
      host.removeEventListener('pointermove', move);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [hostRef]);

  return (
    <div className="bits" aria-hidden="true">
      <div className="bits-layer bits-far">{text}</div>
      <div className="bits-layer bits-near" ref={nearRef}>{text}</div>
    </div>
  );
}
