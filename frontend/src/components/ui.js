import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCountUp } from '../utils/animations';

/* -------------------------------------------------------------------------- */
/*  Style tokens                                                               */
/* -------------------------------------------------------------------------- */

export const BTN_PRIMARY =
  'group inline-flex items-center justify-center gap-2 rounded-full bg-coral px-7 py-3.5 text-base font-bold text-white shadow-cta transition-all duration-300 hover:-translate-y-1 hover:scale-[1.03] hover:bg-coral-dark active:translate-y-0 active:scale-[0.98] focus:outline-none focus-visible:ring-4 focus-visible:ring-coral/30 disabled:pointer-events-none disabled:opacity-60';

export const BTN_SECONDARY =
  'inline-flex items-center justify-center gap-2 rounded-full border border-black/10 bg-white px-6 py-3 text-sm font-bold text-ink shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:scale-[1.02] hover:shadow-lift active:translate-y-0 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60';

export const BTN_GHOST =
  'inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold text-ink-soft transition-all duration-200 hover:bg-black/[0.05] hover:text-ink active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50';

export const BTN_DARK =
  'inline-flex items-center justify-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-bold text-white shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:scale-[1.02] hover:bg-slate-800 active:translate-y-0 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60';

export const INPUT =
  'w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-base text-ink shadow-sm transition-all duration-200 placeholder:text-slate-400 focus:border-electric focus:outline-none focus:ring-4 focus:ring-electric/15 disabled:bg-surface disabled:text-ink-muted';

export const CARD = 'rounded-3xl border border-black/[0.06] bg-white shadow-card';

/* -------------------------------------------------------------------------- */
/*  Icons                                                                      */
/* -------------------------------------------------------------------------- */

const ICON_PATHS = {
  bolt: <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" />,
  sparkles: (
    <>
      <path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3z" />
      <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z" />
    </>
  ),
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  close: (
    <>
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </>
  ),
  eye: (
    <>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  eyeOff: (
    <>
      <path d="M3 3l18 18" />
      <path d="M10.6 6.1A9.8 9.8 0 0112 6c6.5 0 10 6 10 6a17 17 0 01-3.2 3.9" />
      <path d="M6.6 6.6A17 17 0 002 12s3.5 6 10 6a9.7 9.7 0 004.4-1" />
      <path d="M9.9 9.9a3 3 0 004.2 4.2" />
    </>
  ),
  arrowLeft: (
    <>
      <path d="M19 12H5" />
      <path d="M11 6l-6 6 6 6" />
    </>
  ),
  arrowRight: (
    <>
      <path d="M5 12h14" />
      <path d="M13 6l6 6-6 6" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </>
  ),
  chevronDown: <path d="M6 9l6 6 6-6" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  play: <path d="M8 5v14l11-7-11-7z" />,
  quiz: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9 9a3 3 0 115 2c-1 .8-2 1.2-2 3" />
      <path d="M12 18h.01" />
    </>
  ),
  alertCircle: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v5" />
      <path d="M12 16h.01" />
    </>
  ),
  checkCircle: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12.5l2.7 2.7L16 9.5" />
    </>
  ),
  xCircle: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9 9l6 6" />
      <path d="M15 9l-6 6" />
    </>
  ),
  book: (
    <>
      <path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2V5z" />
      <path d="M4 19a2 2 0 012-2h13" />
    </>
  ),
  school: (
    <>
      <path d="M2 9l10-5 10 5-10 5L2 9z" />
      <path d="M6 11.5V16c0 1.5 3 3 6 3s6-1.5 6-3v-4.5" />
    </>
  ),
  trendingUp: (
    <>
      <path d="M3 17l6-6 4 4 8-8" />
      <path d="M15 7h6v6" />
    </>
  ),
  compass: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M15.5 8.5l-2 5-5 2 2-5 5-2z" />
    </>
  ),
  logout: (
    <>
      <path d="M9 4H5a2 2 0 00-2 2v12a2 2 0 002 2h4" />
      <path d="M16 17l5-5-5-5" />
      <path d="M21 12H9" />
    </>
  ),
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  pencil: <path d="M4 20l4-1 11-11-3-3L5 16l-1 4z" />,
  refresh: (
    <>
      <path d="M21 12a9 9 0 11-3-6.7" />
      <path d="M21 4v5h-5" />
    </>
  ),
  flame: (
    <path d="M12 3c1 3 4 4.5 4 8.5a4 4 0 01-8 0c0-1.5.6-2.5 1.5-3.5.2 1 .8 1.5 1.5 1.5C11 7.5 11 5 12 3z" />
  ),
};

export const Icon = ({ name, className = 'h-5 w-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    {ICON_PATHS[name]}
  </svg>
);

export const GoogleIcon = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 01-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z" />
    <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0012 24z" />
    <path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 010-4.8V6.5H1.4a12 12 0 000 11l4-3.1z" />
    <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 001.4 6.5l4 3.1C6.3 6.9 8.9 4.8 12 4.8z" />
  </svg>
);

/* -------------------------------------------------------------------------- */
/*  Small primitives                                                           */
/* -------------------------------------------------------------------------- */

export const PulseDot = ({ color = 'bg-emerald-500' }) => (
  <span className="relative flex h-2.5 w-2.5">
    <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${color}`} />
    <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${color}`} />
  </span>
);

export const Spinner = ({ className = 'h-4 w-4', tone = 'border-coral' }) => (
  <span
    className={`inline-block animate-spin rounded-full border-2 border-t-transparent ${tone} ${className}`}
    aria-hidden="true"
  />
);

export const FullPageSpinner = ({ label = 'Loading...' }) => (
  <div className="grid min-h-screen place-items-center bg-surface">
    <div className="flex items-center gap-3 rounded-full border border-black/[0.06] bg-white px-5 py-3 text-sm font-semibold text-ink-soft shadow-card">
      <Spinner />
      {label}
    </div>
  </div>
);

const ALERT_TONES = {
  error: 'border-red-200 bg-red-50 text-red-700',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  info: 'border-electric/20 bg-electric-soft text-electric-dark',
};

export const Alert = ({ tone = 'error', children, className = '' }) => (
  <div
    role={tone === 'error' ? 'alert' : 'status'}
    className={`flex animate-pop-in items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm font-semibold ${ALERT_TONES[tone]} ${className}`}
  >
    <Icon name={tone === 'success' ? 'checkCircle' : 'alertCircle'} className="mt-0.5 h-4 w-4 shrink-0" />
    <div className="min-w-0">{children}</div>
  </div>
);

export const Field = ({ label, htmlFor, hint, children }) => (
  <div>
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-bold text-ink">
      {label}
    </label>
    {children}
    {hint && <p className="mt-1.5 text-xs text-ink-muted">{hint}</p>}
  </div>
);

export const PasswordInput = ({
  id,
  name,
  value,
  onChange,
  show,
  onToggle,
  required,
  disabled,
  autoComplete,
}) => (
  <div className="relative">
    <input
      id={id}
      name={name}
      type={show ? 'text' : 'password'}
      value={value}
      onChange={onChange}
      required={required}
      disabled={disabled}
      autoComplete={autoComplete}
      className={`${INPUT} pr-12`}
    />
    <button
      type="button"
      onClick={onToggle}
      aria-label={show ? 'Hide password' : 'Show password'}
      className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-ink-muted transition-all duration-200 hover:bg-black/[0.05] hover:text-ink active:scale-90"
    >
      <Icon name={show ? 'eyeOff' : 'eye'} className="h-5 w-5" />
    </button>
  </div>
);

export const Logo = ({ to = '/' }) => (
  <Link to={to} className="inline-flex items-center gap-2.5">
    <span className="grid h-9 w-9 place-items-center rounded-xl bg-coral text-white shadow-cta">
      <Icon name="bolt" />
    </span>
    <span className="font-display text-xl font-extrabold tracking-tight text-ink">EduForge</span>
  </Link>
);

/* Back bar used at the top of inner pages */
export const BackBar = ({ label, onClick }) => (
  <div className="sticky top-0 z-30 border-b border-black/[0.06] bg-white/80 backdrop-blur-xl">
    <div className="mx-auto flex max-w-7xl items-center px-5 py-3 sm:px-8">
      <button type="button" onClick={onClick} className={`${BTN_GHOST} group -ml-3`}>
        <Icon name="arrowLeft" className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-1" />
        {label}
      </button>
    </div>
  </div>
);

/* -------------------------------------------------------------------------- */
/*  Modal (replaces MUI Dialog)                                                */
/* -------------------------------------------------------------------------- */

export const Modal = ({ open, onClose, title, children, footer, maxWidth = 'max-w-md' }) => {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape' && onClose) onClose();
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto" role="dialog" aria-modal="true" aria-label={title}>
      <div className="fixed inset-0 bg-ink/50 backdrop-blur-sm" aria-hidden="true" />
      <div
        className="relative flex min-h-full items-center justify-center p-4"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget && onClose) onClose();
        }}
      >
        <div
          className={`relative w-full ${maxWidth} animate-pop-in rounded-3xl border border-black/[0.06] bg-white shadow-float`}
        >
          <div className="flex items-start justify-between gap-4 px-6 pt-6">
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-ink">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-muted transition-all duration-200 hover:bg-black/[0.05] hover:text-ink active:scale-90"
            >
              <Icon name="close" className="h-5 w-5" />
            </button>
          </div>
          <div className="px-6 py-5">{children}</div>
          {footer && (
            <div className="flex justify-end gap-3 border-t border-black/[0.06] px-6 py-4">{footer}</div>
          )}
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  Auth page shell (Login / Signup)                                           */
/* -------------------------------------------------------------------------- */

export const AuthShell = ({ children, asideTitle, asideText }) => (
  <div className="grid min-h-screen bg-white lg:grid-cols-2">
    <div className="flex flex-col px-5 py-8 sm:px-10">
      <Logo />
      <div className="mx-auto flex w-full max-w-md flex-1 animate-fade-up flex-col justify-center py-10">
        {children}
      </div>
      <p className="text-center text-xs text-ink-muted">© 2026 EduForge | Brainware AI Hackathon 2026</p>
    </div>

    <div className="relative hidden items-center justify-center overflow-hidden bg-surface lg:flex">
      <div className="ef-dots ef-radial-fade pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute -right-20 -top-20 h-96 w-96 rounded-full bg-coral/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-20 h-96 w-96 rounded-full bg-electric/10 blur-3xl" />

      <div className="relative w-full max-w-md px-8">
        <h2 className="font-display text-4xl font-extrabold uppercase leading-[0.98] tracking-tighter text-ink">
          {asideTitle}
        </h2>
        <p className="mt-4 text-lg leading-relaxed text-ink-muted">{asideText}</p>

        <div className="relative mt-12">
          <div className="rounded-3xl border border-black/[0.06] bg-white p-5 shadow-float">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-ink">Roadmap progress</p>
              <span className="flex items-center gap-2 text-xs font-bold text-ink-muted">
                <PulseDot color="bg-coral" /> Today: Day 10
              </span>
            </div>
            <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-surface">
              <div className="h-full w-[62%] rounded-full bg-gradient-to-r from-coral to-amber-400" />
            </div>
            <div className="mt-5 grid grid-cols-3 gap-3 text-center">
              {[
                { v: '62%', l: 'Complete' },
                { v: '12', l: 'Day streak' },
                { v: '86%', l: 'Avg. quiz' },
              ].map((s) => (
                <div
                  key={s.l}
                  className="rounded-2xl border border-black/[0.06] bg-surface p-3 transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow-card"
                >
                  <p className="font-display text-xl font-extrabold tracking-tight text-ink">{s.v}</p>
                  <p className="text-xs font-semibold text-ink-muted">{s.l}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="absolute -right-6 -top-6 animate-float">
            <div className="flex items-center gap-3 rounded-2xl border border-black/[0.06] bg-white/90 p-3 pr-4 shadow-float backdrop-blur-md">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
                <Icon name="check" />
              </span>
              <div>
                <p className="text-sm font-bold text-ink">Quiz passed</p>
                <p className="text-xs text-ink-muted">Day completed</p>
              </div>
            </div>
          </div>

          <div className="absolute -bottom-6 -left-6 animate-float-slow">
            <div className="flex items-center gap-3 rounded-2xl border border-black/[0.06] bg-white/90 p-3 pr-4 shadow-float backdrop-blur-md">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-coral-soft text-coral">
                <Icon name="flame" />
              </span>
              <div>
                <p className="text-sm font-bold text-ink">12 day streak</p>
                <p className="text-xs text-ink-muted">Keep it going</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

/* -------------------------------------------------------------------------- */
/*  Progress ring                                                              */
/* -------------------------------------------------------------------------- */

export const ProgressRing = ({ value = 0, size = 132, stroke = 12, tone = '#FF5A36', track = '#EEF2F7' }) => {
  const [shown, setShown] = useState(0);
  const counted = useCountUp(value, { duration: 1200 });

  useEffect(() => {
    const t = setTimeout(() => setShown(value), 60);
    return () => clearTimeout(t);
  }, [value]);

  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={tone}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (c * shown) / 100}
          style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <span className="font-display text-3xl font-extrabold tracking-tight text-ink">{counted}%</span>
      </div>
    </div>
  );
};