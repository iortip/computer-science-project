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
  if (tag === 'br') return <br key={key} />;
  if (tag === 'b' || tag === 'strong') return <strong key={key}>{kids()}</strong>;
  if (tag === 'sup') return <sup key={key}>{kids()}</sup>;
  if (tag === 'pre') return <pre key={key} className="code">{node.textContent}</pre>;
  if (tag === 'span') {
    if (node.className === 'fx') return <span key={key} className="fx">{kids()}</span>;
    if (node.className === 'note') return <span key={key} className="note">{kids()}</span>;
    return <React.Fragment key={key}>{kids()}</React.Fragment>;
  }
  return <React.Fragment key={key}>{kids()}</React.Fragment>;
}

function Rich({ html, className }) {
  const nodes = React.useMemo(() => {
    const tpl = document.createElement('template');
    tpl.innerHTML = html || '';
    return Array.from(tpl.content.childNodes).map((n, i) => convertNode(n, i));
  }, [html]);
  return <div className={cx('rich', className)}>{nodes}</div>;
}

/* ---------- кнопки ---------- */
function Button({ variant, size, icon, iconRight, children, className, full, ...rest }) {
  return (
    <button
      type="button"
      className={cx('btn', 'btn--' + (variant || 'ghost'), size && size !== 'md' ? 'btn--' + size : null, full && 'btn--full', className)}
      {...rest}
    >
      {icon ? <Icon name={icon} size={size === 'sm' ? 16 : 18} /> : null}
      <span className="btn-text">{children}</span>
      {iconRight ? <Icon name={iconRight} size={size === 'sm' ? 16 : 18} /> : null}
    </button>
  );
}

function IconButton({ icon, label, active, size, className, ...rest }) {
  return (
    <button
      type="button"
      className={cx('icon-btn', active && 'is-active', className)}
      aria-label={label}
      title={label}
      {...rest}
    >
      <Icon name={icon} size={size || 20} />
    </button>
  );
}

/* ---------- поверхности ---------- */
/* blur — реальный backdrop-filter (только крупные плоскости, бюджет §P1);
   sheen — спекуляр по курсору */
function Card({ as, className, glow, blur, interactive, children, ...rest }) {
  const Tag = as || 'div';
  const ref = useSpecular(!!glow);
  return (
    <Tag
      ref={glow ? ref : undefined}
      className={cx('card', glow && 'card--sheen', blur && 'card--blur', interactive && 'card--interactive', className)}
      {...rest}
    >
      {children}
    </Tag>
  );
}

function Chip({ icon, children, tone, className }) {
  return (
    <span className={cx('chip', tone && 'chip--' + tone, className)}>
      {icon ? <Icon name={icon} size={14} /> : null}
      <span>{children}</span>
    </span>
  );
}

function Pill({ tone, children }) {
  return <span className={cx('pill', 'pill--' + (tone || 'idle'))}>{children}</span>;
}

function Kbd({ children }) {
  return <kbd className="kbd">{children}</kbd>;
}

/* ---------- поле ввода ---------- */
function Field({ value, onChange, onKeyDown, placeholder, status, suffix, disabled, inputRef, ariaLabel, id, describedBy, inputMode, autoFocus }) {
  const filled = String(value || '').length > 0;
  return (
    <div className={cx('field', filled && 'is-filled', status && 'is-' + status, disabled && 'is-disabled')}>
      <input
        ref={inputRef}
        id={id}
        className="field-input"
        type="text"
        inputMode={inputMode || 'text'}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck="false"
        enterKeyHint="done"
        placeholder={placeholder || 'Ответ'}
        value={value}
        disabled={disabled}
        onChange={onChange}
        onKeyDown={onKeyDown}
        aria-label={ariaLabel}
        aria-describedby={describedBy}
        autoFocus={autoFocus}
      />
      {suffix ? <span className="field-suffix">{suffix}</span> : null}
    </div>
  );
}

/* ---------- сегментированный переключатель ---------- */
function Segmented({ items, value, onChange, label }) {
  const index = Math.max(0, items.findIndex((i) => i.value === value));
  return (
    <div className="segmented" role="radiogroup" aria-label={label} style={{ '--i': index, '--n': items.length }}>
      <span className="segmented-thumb" aria-hidden="true" />
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          role="radio"
          aria-checked={item.value === value}
          aria-label={item.label || item.text}
          className={cx('segmented-item', item.value === value && 'is-active')}
          onClick={() => onChange(item.value)}
          title={item.label}
        >
          {item.icon ? <Icon name={item.icon} size={16} /> : null}
          <span>{item.text}</span>
        </button>
      ))}
    </div>
  );
}

function Switch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={cx('switch', checked && 'is-on')}
      onClick={() => onChange(!checked)}
    >
      <span className="switch-thumb" />
    </button>
  );
}

/* ---------- мини-бар ---------- */
/* Единый порог тона для колец, полос и пилюль: цвет говорит о качестве,
   а не «об ошибке». Красный — только ниже 40 %, иначе на 56 % результата
   появлялась тревожная терракота вместо спокойного янтаря. */
const toneOf = (p) => (p === null || p === undefined ? 'idle' : p >= 85 ? 'ok' : p >= 40 ? 'warn' : 'err');

function Meter({ value, tone, label }) {
  const pct = value === null || value === undefined ? 0 : Math.max(2, Math.min(100, value));
  const t = tone || toneOf(value);
  return (
    <span className="meter" data-tone={t} title={label}>
      <span className="meter-fill" style={{ '--w': pct + '%' }} />
    </span>
  );
}

/* ---------- аккордеон ---------- */
function Accordion({ title, meta, open, onToggle, children, tone }) {
  const id = React.useId ? React.useId() : 'acc-' + title;
  return (
    <div className={cx('acc', open && 'is-open', tone && 'acc--' + tone)}>
      <button type="button" className="acc-head" onClick={onToggle} aria-expanded={open} aria-controls={id}>
        <span className="acc-title">{title}</span>
        {meta ? <span className="acc-meta">{meta}</span> : null}
        <span className="acc-chev"><Icon name="chevronDown" size={16} /></span>
      </button>
      <div className="acc-body" id={id} hidden={!open}>
        <div className="acc-inner">{children}</div>
      </div>
    </div>
  );
}

/* ---------- диалог / bottom sheet ---------- */
function Sheet({ open, onClose, title, children, footer, tone }) {
  const { mounted, closing } = usePresence(open, 180);
  const panelRef = React.useRef(null);
  const reduced = useReducedMotion();
  useScrollLock(mounted);

  React.useEffect(() => {
    if (!mounted) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
      if (e.key === 'Tab' && panelRef.current) {
        const nodes = panelRef.current.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
        if (!nodes.length) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey, true);
    const t = setTimeout(() => {
      if (!panelRef.current) return;
      const target = panelRef.current.querySelector('[data-autofocus]') || panelRef.current.querySelector('button');
      if (target) target.focus({ preventScroll: true });
    }, reduced ? 0 : 60);
    return () => { document.removeEventListener('keydown', onKey, true); clearTimeout(t); };
  }, [mounted, onClose, reduced]);

  if (!mounted) return null;

  return (
    <div className={cx('sheet-wrap', closing && 'is-closing')}>
      <button type="button" className="sheet-backdrop" aria-label="Закрыть" onClick={onClose} tabIndex={-1} />
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} ref={panelRef} data-tone={tone}>
        <div className="sheet-grab" aria-hidden="true" />
        <div className="sheet-head">
          <h2 className="sheet-title">{title}</h2>
          <IconButton icon="x" label="Закрыть" onClick={onClose} />
        </div>
        <div className="sheet-body">{children}</div>
        {footer ? <div className="sheet-foot">{footer}</div> : null}
      </div>
    </div>
  );
}

/* ---------- тосты ---------- */
function ToastHost({ items }) {
  return (
    <div className="toast-host" role="status" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={cx('toast', t.tone && 'toast--' + t.tone)}>
          <Icon name={t.tone === 'err' ? 'x' : t.icon || 'checkCircle'} size={16} />
          <span>{t.text}</span>
        </div>
      ))}
    </div>
  );
}

/* ---------- пустые состояния ---------- */
function Empty({ icon, title, text, children }) {
  return (
    <div className="empty">
      <span className="empty-ico"><Icon name={icon || 'layers'} size={22} /></span>
      <p className="empty-title">{title}</p>
      {text ? <p className="empty-text">{text}</p> : null}
      {children}
    </div>
  );
}

function ErrorNote({ text, onRetry }) {
  return (
    <div className="error-note" role="alert">
      <Icon name="x" size={16} />
      <span>{text}</span>
      {onRetry ? <Button size="sm" variant="quiet" onClick={onRetry}>Повторить</Button> : null}
    </div>
  );
}
