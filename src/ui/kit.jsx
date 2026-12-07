import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icon.jsx';
import { cx } from '../lib/util.js';

/* ---------- Presence: keeps an element mounted through its exit animation ---------- */
export function usePresence(open, ms = 220) {
  const [mounted, setMounted] = useState(open);
  const [phase, setPhase] = useState(open ? 'in' : 'out');
  useEffect(() => {
    if (open) {
      setMounted(true);
      const r = requestAnimationFrame(() => requestAnimationFrame(() => setPhase('in')));
      return () => cancelAnimationFrame(r);
    }
    setPhase('out');
    const t = setTimeout(() => setMounted(false), ms);
    return () => clearTimeout(t);
  }, [open, ms]);
  return { mounted, phase };
}

/* ---------- Buttons ---------- */
export function Button({ variant = 'default', size, icon, iconRight, children, className, loading, ...rest }) {
  return (
    <button type="button" className={cx('btn', `btn-${variant}`, size && `btn-${size}`, loading && 'is-loading', className)} disabled={loading || rest.disabled} {...rest}>
      {icon && <Icon name={icon} size={size === 'sm' ? 16 : 18} />}
      {children && <span>{children}</span>}
      {iconRight && <Icon name={iconRight} size={size === 'sm' ? 16 : 18} />}
      {loading && <span className="btn-spin" aria-hidden="true" />}
    </button>
  );
}

export function IconButton({ icon, label, className, size = 18, variant = 'ghost', ...rest }) {
  return (
    <button type="button" className={cx('ibtn', `ibtn-${variant}`, className)} aria-label={label} title={label} {...rest}>
      <Icon name={icon} size={size} />
    </button>
  );
}

/* ---------- Form fields ---------- */
export function Field({ label, hint, error, children, className, optional }) {
  const id = useId();
  const child = typeof children === 'function' ? children(id) : children;
  return (
    <div className={cx('field', error && 'has-error', className)}>
      {label && (
        <label className="field-label" htmlFor={id}>
          {label}
          {optional && <span className="field-opt">Optional</span>}
        </label>
      )}
      {child}
      {error ? (
        <p className="field-error" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="field-hint">{hint}</p>
      ) : null}
    </div>
  );
}

export function Switch({ checked, onChange, label, description }) {
  const id = useId();
  return (
    <label className="switch-row" htmlFor={id}>
      <span className="switch-text">
        <span className="switch-label">{label}</span>
        {description && <span className="switch-desc">{description}</span>}
      </span>
      <input id={id} type="checkbox" role="switch" className="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

/* ---------- Segmented control with sliding indicator ---------- */
export function Segmented({ value, onChange, options, className, size, label }) {
  const ref = useRef(null);
  const [ind, setInd] = useState(null);
  useLayoutEffect(() => {
    const el = ref.current?.querySelector('[aria-checked="true"]');
    if (el) setInd({ left: el.offsetLeft, width: el.offsetWidth });
  }, [value, options.length]);
  return (
    <div ref={ref} className={cx('seg', size && `seg-${size}`, className)} role="radiogroup" aria-label={label}>
      {ind && <span className="seg-ind" style={{ transform: `translateX(${ind.left}px)`, width: ind.width }} />}
      {options.map((o) => (
        <button type="button" key={o.value} role="radio" aria-checked={value === o.value} className="seg-opt" onClick={() => onChange(o.value)}>
          {o.icon && <Icon name={o.icon} size={16} />}
          {o.label && <span>{o.label}</span>}
          {o.count != null && <em className="num">{o.count}</em>}
        </button>
      ))}
    </div>
  );
}

/* ---------- Overlay primitives ---------- */
function useEscape(open, onClose) {
  useEffect(() => {
    if (!open) return;
    const h = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
}

function useFocusTrap(ref, active) {
  useEffect(() => {
    if (!active || !ref.current) return;
    const prev = document.activeElement;
    const node = ref.current;
    const first = node.querySelector('[data-autofocus]') || node.querySelector('input,textarea,select,button:not([disabled])');
    first?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key !== 'Tab') return;
      const f = [...node.querySelectorAll('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])')].filter((x) => x.offsetParent !== null);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) {
        e.preventDefault();
        f[f.length - 1].focus();
      } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) {
        e.preventDefault();
        f[0].focus();
      }
    };
    node.addEventListener('keydown', onKey);
    return () => {
      node.removeEventListener('keydown', onKey);
      prev?.focus?.({ preventScroll: true });
    };
  }, [active, ref]);
}

export function Modal({ open, onClose, title, subtitle, children, footer, size = 'md', className }) {
  const { mounted, phase } = usePresence(open, 240);
  const ref = useRef(null);
  useEscape(open, onClose);
  useFocusTrap(ref, open && mounted);
  if (!mounted) return null;
  return createPortal(
    <div className={cx('overlay', `is-${phase}`)} onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div ref={ref} className={cx('modal', `modal-${size}`, className)} role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined}>
        <header className="modal-head">
          <div>
            <h2 className="modal-title">{title}</h2>
            {subtitle && <p className="modal-sub">{subtitle}</p>}
          </div>
          <IconButton icon="x" label="Close" onClick={onClose} />
        </header>
        {children && <div className="modal-body">{children}</div>}
        {footer && <footer className="modal-foot">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}

export function Drawer({ open, onClose, children, label, className }) {
  const { mounted, phase } = usePresence(open, 280);
  const ref = useRef(null);
  useEscape(open, onClose);
  useFocusTrap(ref, open && mounted);
  if (!mounted) return null;
  return createPortal(
    <div className={cx('overlay overlay-drawer', `is-${phase}`)} onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <aside ref={ref} className={cx('drawer', className)} role="dialog" aria-modal="true" aria-label={label}>
        {children}
      </aside>
    </div>,
    document.body,
  );
}

/* ---------- Menu (dropdown) ---------- */
export function Menu({ trigger, items, align = 'start', className, width }) {
  const [open, setOpen] = useState(false);
  const { mounted, phase } = usePresence(open, 160);
  const ref = useRef(null);
  const listRef = useRef(null);
  useEffect(() => {
    if (!open) return;
    const h = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const k = (e) => {
      if (e.key === 'Escape') setOpen(false);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const f = [...(listRef.current?.querySelectorAll('[role="menuitem"]:not([disabled])') || [])];
        const i = f.indexOf(document.activeElement);
        const n = e.key === 'ArrowDown' ? (i + 1) % f.length : (i - 1 + f.length) % f.length;
        f[n]?.focus();
      }
    };
    document.addEventListener('mousedown', h);
    document.addEventListener('keydown', k);
    return () => {
      document.removeEventListener('mousedown', h);
      document.removeEventListener('keydown', k);
    };
  }, [open]);
  useEffect(() => {
    if (open && phase === 'in') listRef.current?.querySelector('[role="menuitem"]')?.focus({ preventScroll: true });
  }, [open, phase]);
  return (
    <div className={cx('menu', className)} ref={ref}>
      {trigger({ open, toggle: () => setOpen((o) => !o), props: { 'aria-haspopup': 'menu', 'aria-expanded': open } })}
      {mounted && (
        <div ref={listRef} className={cx('menu-pop', `menu-${align}`, `is-${phase}`)} role="menu" style={{ width }}>
          {items.filter(Boolean).map((it, i) =>
            it.divider ? (
              <div key={`d${i}`} className="menu-div" />
            ) : it.heading ? (
              <div key={`h${i}`} className="menu-heading">
                {it.heading}
              </div>
            ) : (
              <button
                type="button"
                key={it.label + i}
                role="menuitem"
                className={cx('menu-item', it.danger && 'is-danger', it.active && 'is-active')}
                disabled={it.disabled}
                onClick={() => {
                  setOpen(false);
                  it.onSelect?.();
                }}
              >
                {it.render ? it.render() : (
                  <>
                    {it.icon && <Icon name={it.icon} size={17} />}
                    <span className="menu-label">{it.label}</span>
                    {it.hint && <span className="menu-hint">{it.hint}</span>}
                    {it.active && <Icon name="check" size={16} className="menu-check" />}
                  </>
                )}
              </button>
            ),
          )}
        </div>
      )}
    </div>
  );
}

/* ---------- Toasts ---------- */
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const dismiss = useCallback((id) => {
    setToasts((t) => t.map((x) => (x.id === id ? { ...x, leaving: true } : x)));
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 220);
  }, []);
  const push = useCallback(
    (msg, opts = {}) => {
      const id = Math.random().toString(36).slice(2);
      setToasts((t) => [...t.slice(-2), { id, msg, ...opts }]);
      setTimeout(() => dismiss(id), opts.duration || (opts.action ? 6000 : 3200));
    },
    [dismiss],
  );
  return (
    <ToastCtx.Provider value={push}>
      {children}
      {createPortal(
        <div className="toasts" role="status" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className={cx('toast', t.leaving && 'is-leaving', t.tone && `toast-${t.tone}`)}>
              <span className="toast-mark">
                <Icon name={t.tone === 'danger' ? 'x' : 'check'} size={14} stroke={2.4} />
              </span>
              <span className="toast-msg">{t.msg}</span>
              {t.action && (
                <button
                  type="button"
                  className="toast-action"
                  onClick={() => {
                    t.action.onClick();
                    dismiss(t.id);
                  }}
                >
                  {t.action.label}
                </button>
              )}
            </div>
          ))}
        </div>,
        document.body,
      )}
    </ToastCtx.Provider>
  );
}

/* ---------- Empty and loading states ---------- */
export function Empty({ title, children, action, art = 'ticks', compact }) {
  return (
    <div className={cx('empty', compact && 'empty-compact')}>
      <div className={cx('empty-art', `empty-${art}`)} aria-hidden="true">
        {Array.from({ length: 7 }).map((_, i) => (
          <i key={i} style={{ '--i': i }} />
        ))}
      </div>
      <p className="empty-title">{title}</p>
      {children && <p className="empty-body">{children}</p>}
      {action}
    </div>
  );
}

export function Loader({ label = 'Loading' }) {
  return (
    <div className="loader" role="status" aria-label={label}>
      {Array.from({ length: 5 }).map((_, i) => (
        <i key={i} style={{ '--i': i }} />
      ))}
    </div>
  );
}

export function Pill({ tone = 'neutral', children, className, dot }) {
  return (
    <span className={cx('pill', `pill-${tone}`, className)}>
      {dot && <i className="pill-dot" />}
      {children}
    </span>
  );
}

export function Kbd({ children }) {
  return <kbd className="kbd">{children}</kbd>;
}

/* Animated number that eases to its new value */
export function Count({ value, className }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    const b = value;
    if (a === b) return;
    let raf;
    const step = (t) => {
      const p = Math.min(1, (t - start) / 420);
      const e = 1 - Math.pow(1 - p, 3);
      setShown(Math.round(a + (b - a) * e));
      if (p < 1) raf = requestAnimationFrame(step);
      else from.current = b;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <span className={cx('num', className)}>{shown}</span>;
}
