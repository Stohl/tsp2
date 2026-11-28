import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Level } from '../lib/learning';
import { Icon } from './Icon';

export const LEVEL_LABELS: Record<Level, string> = {
  0: 'Inte tillagd',
  1: 'Lär mig',
  2: 'Kan',
};

/** Liten färgprick för ett ords status, där det inte finns plats för text. Ord som inte är tillagda får ingen prick. */
export function StatusDot({ level, title }: { level: Level; title?: string }) {
  if (level === 0) return null;
  return (
    <span className={`dot dot--${level}`} role="img" aria-label={title ?? LEVEL_LABELS[level]}>
      {level === 2 && <Icon name="check" size={10} />}
    </span>
  );
}

/** Etikett för ett ords status i listor: gul "Lär mig" eller grön "Kan". Ord som inte är tillagda får ingen etikett. */
export function StatusTag({ level }: { level: Level }) {
  if (level === 0) return null;
  return (
    <span className={`tag ${level === 1 ? 'tag--learning' : 'tag--learned'}`}>
      {level === 2 && <Icon name="check" size={12} />}
      {LEVEL_LABELS[level]}
    </span>
  );
}

/** Hur nära ett ord är att flyttas till Kan, utan siffror. */
export function Progress({ value, max, label }: { value: number; max: number; label: string }) {
  return (
    <span className="meter" role="img" aria-label={label}>
      <span className="meter__fill" style={{ width: `${Math.round((Math.min(value, max) / max) * 100)}%` }} />
    </span>
  );
}

/** Sidhuvud med tillbaka-knapp. */
export function PageHeader({ title, back, children }: { title: string; back?: string | true; children?: ReactNode }) {
  const navigate = useNavigate();
  return (
    <header className="page-header">
      {back && (
        <button
          type="button"
          className="icon-btn"
          aria-label="Tillbaka"
          onClick={() => (back === true ? navigate(-1) : navigate(back))}
        >
          <Icon name="back" />
        </button>
      )}
      <h1 className="page-header__title">{title}</h1>
      {children && <div className="page-header__actions">{children}</div>}
    </header>
  );
}

/** Förloppsmätare i övningar: ett streck per fråga, färgat efter svaret. */
export function Segments({ results, current }: { results: (boolean | null)[]; current: number }) {
  const total = results.length;
  if (total > 20) {
    return (
      <div className="counter" aria-live="polite">
        {Math.min(current + 1, total)} av {total}
      </div>
    );
  }
  return (
    <div className="segments" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={current} aria-label="Förlopp">
      {results.map((r, i) => (
        <span key={i} className={`segments__bar${r === true ? ' is-right' : r === false ? ' is-wrong' : i === current ? ' is-current' : ''}`} />
      ))}
    </div>
  );
}

/** Av/på-reglage. */
export function Switch({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: ReactNode;
}) {
  const id = useId();
  return (
    <div className="setting">
      <label className="setting__text" htmlFor={id}>
        <span className="setting__label">{label}</span>
        {description && <span className="setting__description">{description}</span>}
      </label>
      <input id={id} type="checkbox" role="switch" className="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </div>
  );
}

/** Skjutreglage med steg och etiketter. */
export function Slider({
  value,
  min,
  max,
  onChange,
  label,
  description,
  format = String,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  label: string;
  description?: ReactNode;
  format?: (v: number) => string;
}) {
  const id = useId();
  const steps = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  return (
    <div className="setting setting--stacked">
      <label className="setting__text" htmlFor={id}>
        <span className="setting__label">
          {label} <output className="setting__value">{format(value)}</output>
        </span>
        {description && <span className="setting__description">{description}</span>}
      </label>
      <input
        id={id}
        type="range"
        className="range"
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ ['--fill' as string]: `${((value - min) / (max - min)) * 100}%` }}
      />
      <div className="range__marks" aria-hidden="true">
        {steps.map((s) => (
          <span key={s}>{s}</span>
        ))}
      </div>
    </div>
  );
}

/**
 * Dialog/ark. På mobil glider den upp från botten, på dator visas den i mitten.
 * Stängs med Esc, med stängknappen eller genom att trycka utanför.
 */
export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={`sheet${wide ? ' sheet--wide' : ''}`}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {open && (
        <div className="sheet__body">
          <header className="sheet__header">
            <h2 id={titleId} className="sheet__title">
              {title}
            </h2>
            <button type="button" className="icon-btn" aria-label="Stäng" onClick={onClose}>
              <Icon name="close" />
            </button>
          </header>
          <div className="sheet__content">{children}</div>
          {footer && <footer className="sheet__footer">{footer}</footer>}
        </div>
      )}
    </dialog>
  );
}

/** Fråga innan något oåterkalleligt görs. */
export function Confirm({
  open,
  title,
  children,
  confirmLabel,
  danger,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Sheet
      open={open}
      onClose={onCancel}
      title={title}
      footer={
        <>
          <button type="button" className="btn btn--quiet" onClick={onCancel}>
            Avbryt
          </button>
          <button type="button" className={`btn ${danger ? 'btn--bad' : ''}`} onClick={onConfirm}>
            {confirmLabel}
          </button>
        </>
      }
    >
      {children}
    </Sheet>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty">
      <h2 className="empty__title">{title}</h2>
      {children && <div className="empty__text">{children}</div>}
      {action && <div className="empty__action">{action}</div>}
    </div>
  );
}

export function Spinner({ label = 'Laddar' }: { label?: string }) {
  return (
    <div className="loading" role="status">
      <span className="spinner" />
      <span>{label}</span>
    </div>
  );
}

export function LoadError({ message, retry }: { message: string; retry: () => void }) {
  return (
    <EmptyState
      title="Något gick inte att ladda"
      action={
        <button type="button" className="btn" onClick={retry}>
          Försök igen
        </button>
      }
    >
      <p>{message}. Kontrollera internetanslutningen och försök igen.</p>
    </EmptyState>
  );
}

/** Tack till källorna. Materialet används under Creative Commons-licens. */
export function Attribution({ source = 'lexikon' }: { source?: 'lexikon' | 'korpus' }) {
  return (
    <p className="attribution">
      {source === 'korpus' ? (
        <>
          Filmerna kommer från <a href="https://teckensprakskorpus.su.se" target="_blank" rel="noreferrer">STS-korpus</a> vid
          Stockholms universitet
        </>
      ) : (
        <>
          Tecken och meningar kommer från{' '}
          <a href="https://teckensprakslexikon.su.se" target="_blank" rel="noreferrer">
            Teckenspråkslexikon
          </a>{' '}
          vid Stockholms universitet
        </>
      )}{' '}
      och används under{' '}
      <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.sv" target="_blank" rel="noreferrer">
        CC BY-NC-SA 4.0
      </a>
      . Tack för att ni gör materialet tillgängligt.
    </p>
  );
}

/** En rad i en lista som leder vidare. */
export function NavRow({ to, icon, title, detail, meta }: { to: string; icon?: Parameters<typeof Icon>[0]['name']; title: string; detail?: ReactNode; meta?: ReactNode }) {
  return (
    <Link to={to} className="nav-row">
      {icon && (
        <span className="nav-row__icon">
          <Icon name={icon} />
        </span>
      )}
      <span className="nav-row__text">
        <span className="nav-row__title">{title}</span>
        {detail && <span className="nav-row__detail">{detail}</span>}
      </span>
      {meta && <span className="nav-row__meta">{meta}</span>}
      <Icon name="forward" size={18} className="nav-row__chevron" />
    </Link>
  );
}

export const SPEEDS = [1, 0.75, 0.5];
export const speedLabel = (s: number) => `${String(s).replace('.', ',')}×`;

/** Knapp som växlar videons hastighet: 1× → 0,75× → 0,5×. */
export function SpeedButton({ value, onChange }: { value: number; onChange: (speed: number) => void }) {
  const next = SPEEDS[(SPEEDS.indexOf(value) + 1) % SPEEDS.length] ?? 1;
  return (
    <button
      type="button"
      className="speed-toggle"
      aria-label={`Hastighet ${speedLabel(value)}. Byt till ${speedLabel(next)}`}
      onClick={() => onChange(next)}
    >
      {speedLabel(value)}
    </button>
  );
}
