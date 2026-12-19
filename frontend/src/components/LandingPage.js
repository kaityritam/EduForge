import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Reveal, CountUp, useInView, useCountUp } from '../utils/animations';

/* -------------------------------------------------------------------------- */
/*  Small shared pieces                                                        */
/* -------------------------------------------------------------------------- */

const ICON_PATHS = {
  sparkles: (
    <>
      <path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3z" />
      <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z" />
    </>
  ),
  bolt: <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" />,
  target: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.5" />
    </>
  ),
  refresh: (
    <>
      <path d="M21 12a9 9 0 11-3-6.7" />
      <path d="M21 4v5h-5" />
    </>
  ),
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  arrow: (
    <>
      <path d="M5 12h14" />
      <path d="M13 6l6 6-6 6" />
    </>
  ),
  flame: (
    <path d="M12 3c1 3 4 4.5 4 8.5a4 4 0 01-8 0c0-1.5.6-2.5 1.5-3.5.2 1 .8 1.5 1.5 1.5C11 7.5 11 5 12 3z" />
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  map: (
    <>
      <path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2z" />
      <path d="M9 4v14" />
      <path d="M15 6v14" />
    </>
  ),
  quiz: (
    <>
      <path d="M9 9a3 3 0 115 2c-1 .8-2 1.2-2 3" />
      <path d="M12 18h.01" />
      <circle cx="12" cy="12" r="9" />
    </>
  ),
  play: <path d="M8 5v14l11-7-11-7z" />,
  menu: (
    <>
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
    </>
  ),
  close: (
    <>
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </>
  ),
};

const Icon = ({ name, className = 'h-5 w-5' }) => (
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

const Star = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8L12 2.5z" />
  </svg>
);

const PulseDot = ({ color = 'bg-emerald-500' }) => (
  <span className="relative flex h-2.5 w-2.5">
    <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${color}`} />
    <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${color}`} />
  </span>
);

const BTN_PRIMARY =
  'group inline-flex items-center justify-center gap-2 rounded-full bg-coral px-7 py-4 text-base font-bold text-white shadow-cta transition-all duration-300 hover:-translate-y-1 hover:scale-[1.03] hover:bg-coral-dark active:translate-y-0 active:scale-[0.98] focus:outline-none focus-visible:ring-4 focus-visible:ring-coral/30';

const BTN_SECONDARY =
  'inline-flex items-center justify-center gap-2 rounded-full border border-black/10 bg-white px-7 py-4 text-base font-bold text-ink shadow-card transition-all duration-300 hover:-translate-y-1 hover:scale-[1.03] hover:shadow-lift active:translate-y-0 active:scale-[0.98]';

const CARD =
  'group relative h-full overflow-hidden rounded-3xl border border-black/[0.06] bg-white p-6 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lift sm:p-8';

const FloatCard = ({ className = '', children }) => (
  <div className={`absolute z-20 ${className}`}>
    <div className="rounded-2xl border border-black/[0.06] bg-white/90 p-3 pr-4 shadow-float backdrop-blur-md transition-transform duration-300 hover:scale-105">
      {children}
    </div>
  </div>
);

const SectionHeading = ({ title, subtitle }) => (
  <Reveal className="mx-auto max-w-2xl text-center">
    <h2 className="font-display text-4xl font-extrabold tracking-tighter text-ink sm:text-5xl">
      {title}
    </h2>
    <p className="mt-4 text-lg leading-relaxed text-ink-muted">{subtitle}</p>
  </Reveal>
);

/* -------------------------------------------------------------------------- */
/*  Navigation                                                                 */
/* -------------------------------------------------------------------------- */

const NAV_LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'How it works', href: '#how-it-works' },
];

const Nav = ({ onLogin, onSignup }) => {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'border-b border-black/[0.06] bg-white/80 shadow-[0_8px_24px_-16px_rgba(15,23,42,0.18)] backdrop-blur-xl'
          : 'border-b border-transparent bg-transparent'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
        <a href="#top" className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-coral text-white shadow-cta">
            <Icon name="bolt" className="h-5 w-5" />
          </span>
          <span className="font-display text-xl font-extrabold tracking-tight text-ink">EduForge</span>
        </a>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-full px-4 py-2 text-sm font-semibold text-ink-soft transition-colors duration-200 hover:bg-black/[0.04] hover:text-ink"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onLogin}
            className="hidden rounded-full px-5 py-2.5 text-sm font-bold text-ink transition-all duration-200 hover:bg-black/[0.05] sm:inline-flex"
          >
            Login
          </button>
          <button
            type="button"
            onClick={onSignup}
            className="rounded-full bg-coral px-5 py-2.5 text-sm font-bold text-white shadow-cta transition-all duration-300 hover:-translate-y-0.5 hover:scale-[1.04] hover:bg-coral-dark active:scale-[0.97]"
          >
            Sign Up
          </button>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            className="grid h-10 w-10 place-items-center rounded-full border border-black/[0.08] bg-white text-ink transition-transform duration-200 hover:scale-105 md:hidden"
          >
            <Icon name={open ? 'close' : 'menu'} />
          </button>
        </div>
      </div>

      {open && (
        <div className="animate-fade-up border-t border-black/[0.06] bg-white/95 px-5 py-4 backdrop-blur-xl md:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-xl px-4 py-3 text-base font-semibold text-ink-soft hover:bg-surface"
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={onLogin}
              className="rounded-xl px-4 py-3 text-left text-base font-semibold text-ink-soft hover:bg-surface"
            >
              Login
            </button>
          </div>
        </div>
      )}
    </header>
  );
};

/* -------------------------------------------------------------------------- */
/*  Hero                                                                       */
/* -------------------------------------------------------------------------- */

const PREVIEW_TABS = [
  { id: 'roadmap', label: 'Roadmap' },
  { id: 'quiz', label: 'AI Quiz' },
  { id: 'progress', label: 'Progress' },
];

const ROADMAP_ROWS = [
  { day: 8, topic: 'Two pointers', mins: 45, status: 'done' },
  { day: 9, topic: 'Sliding window', mins: 50, status: 'done' },
  { day: 10, topic: 'Hash maps', mins: 60, status: 'active' },
  { day: 11, topic: 'Revision and quiz', mins: 40, status: 'todo' },
];

const QUIZ_OPTIONS = ['O(n)', 'O(log n)', 'O(n log n)', 'O(1)'];
const QUIZ_CORRECT = 1;

const ProgressRing = ({ value, size = 132, stroke = 12 }) => {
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
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#EEF2F7" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#FF5A36"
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

const ProductPreview = () => {
  const [tab, setTab] = useState('roadmap');
  const [picked, setPicked] = useState(null);
  const tabIndex = PREVIEW_TABS.findIndex((t) => t.id === tab);

  return (
    <div className="relative z-10 w-full max-w-md rounded-3xl border border-black/[0.06] bg-white p-4 shadow-float sm:p-5">
      {/* Window chrome */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-coral/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
        </div>
        <span className="rounded-full bg-surface px-3 py-1 text-xs font-semibold text-ink-muted">
          DSA in C++
        </span>
      </div>

      {/* Tabs with sliding indicator */}
      <div
        role="tablist"
        aria-label="Product preview"
        className="relative mb-4 grid grid-cols-3 rounded-full border border-black/[0.06] bg-surface p-1"
      >
        <span
          aria-hidden="true"
          className="absolute bottom-1 left-1 top-1 w-[calc((100%-0.5rem)/3)] rounded-full bg-white shadow-card transition-transform duration-300 ease-out"
          style={{ transform: `translateX(${tabIndex * 100}%)` }}
        />
        {PREVIEW_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`relative z-10 rounded-full py-2 text-sm font-bold transition-colors duration-200 ${
              tab === t.id ? 'text-ink' : 'text-ink-muted hover:text-ink'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div key={tab} className="min-h-[300px] animate-pop-in">
        {tab === 'roadmap' && (
          <div>
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-bold text-ink">Week 2: Arrays and strings</p>
              <span className="text-xs font-semibold text-ink-muted">5 days a week</span>
            </div>
            <ul className="space-y-2">
              {ROADMAP_ROWS.map((row) => (
                <li
                  key={row.day}
                  className={`flex items-center gap-3 rounded-2xl border p-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card ${
                    row.status === 'active'
                      ? 'border-coral/25 bg-coral-soft'
                      : 'border-black/[0.06] bg-white'
                  }`}
                >
                  <span
                    className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${
                      row.status === 'done'
                        ? 'bg-emerald-500 text-white'
                        : row.status === 'active'
                        ? 'border-2 border-coral bg-white'
                        : 'border-2 border-slate-200 bg-white'
                    }`}
                  >
                    {row.status === 'done' && <Icon name="check" className="h-4 w-4" />}
                    {row.status === 'active' && <PulseDot color="bg-coral" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-ink">
                      Day {row.day}: {row.topic}
                    </span>
                    <span className="text-xs text-ink-muted">{row.mins} minutes estimated</span>
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                      row.status === 'done'
                        ? 'bg-emerald-50 text-emerald-700'
                        : row.status === 'active'
                        ? 'bg-coral text-white'
                        : 'bg-surface text-ink-muted'
                    }`}
                  >
                    {row.status === 'done' ? 'Completed' : row.status === 'active' ? 'Today' : 'Pending'}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-4">
              <div className="mb-1.5 flex justify-between text-xs font-semibold text-ink-muted">
                <span>Roadmap progress</span>
                <span>62%</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-surface">
                <div className="h-full w-[62%] rounded-full bg-gradient-to-r from-coral to-amber-400" />
              </div>
            </div>
          </div>
        )}

        {tab === 'quiz' && (
          <div>
            <p className="mb-1 text-xs font-semibold text-ink-muted">Question 3 of 5</p>
            <p className="mb-4 font-display text-lg font-bold leading-snug tracking-tight text-ink">
              What is the time complexity of binary search on a sorted array?
            </p>
            <div className="space-y-2">
              {QUIZ_OPTIONS.map((opt, i) => {
                const isPicked = picked === i;
                const showCorrect = picked !== null && i === QUIZ_CORRECT;
                const showWrong = isPicked && i !== QUIZ_CORRECT;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setPicked(i)}
                    className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 ${
                      showCorrect
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                        : showWrong
                        ? 'border-red-400 bg-red-50 text-red-700'
                        : 'border-black/[0.08] bg-white text-ink hover:border-ink/30 hover:shadow-card'
                    }`}
                  >
                    <span>{opt}</span>
                    {showCorrect && <Icon name="check" className="h-4 w-4" />}
                  </button>
                );
              })}
            </div>
            <p className="mt-3 min-h-[20px] text-sm font-semibold text-ink-muted">
              {picked === null
                ? 'Pick an answer to try it.'
                : picked === QUIZ_CORRECT
                ? 'Correct. Each step halves the search range.'
                : 'Not quite. Binary search halves the range each step.'}
            </p>
          </div>
        )}

        {tab === 'progress' && (
          <div>
            <div className="flex items-center gap-5">
              <ProgressRing value={72} />
              <div>
                <p className="font-display text-xl font-extrabold tracking-tight text-ink">
                  Ahead of plan
                </p>
                <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                  18 of 25 days completed. Keep your streak going to finish early.
                </p>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-3 gap-3">
              {[
                { label: 'Day streak', value: '12' },
                { label: 'Avg. quiz', value: '86%' },
                { label: 'Hours', value: '14' },
              ].map((s) => (
                <div
                  key={s.label}
                  className="rounded-2xl border border-black/[0.06] bg-surface p-3 text-center transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow-card"
                >
                  <p className="font-display text-2xl font-extrabold tracking-tight text-ink">{s.value}</p>
                  <p className="text-xs font-semibold text-ink-muted">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const AVATARS = [
  { letter: 'A', color: 'bg-coral' },
  { letter: 'R', color: 'bg-electric' },
  { letter: 'S', color: 'bg-ink' },
  { letter: 'M', color: 'bg-emerald-500' },
];

const Hero = ({ onSignup }) => (
  <section id="top" className="relative overflow-hidden bg-white pb-20 pt-32 sm:pt-36">
    {/* Background texture + glows */}
    <div className="ef-dots ef-radial-fade pointer-events-none absolute inset-0" />
    <div className="pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full bg-coral/15 blur-3xl" />
    <div className="pointer-events-none absolute -left-32 top-1/2 h-[380px] w-[380px] rounded-full bg-electric/10 blur-3xl" />

    <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-5 sm:px-8 lg:grid-cols-12">
      {/* Copy */}
      <div className="animate-fade-up lg:col-span-6">
        <div className="inline-flex items-center gap-2.5 rounded-full border border-black/[0.06] bg-white px-4 py-2 text-sm font-semibold text-ink-soft shadow-card">
          <PulseDot color="bg-emerald-500" />
          Built for slow and advanced learners
        </div>

        <h1 className="mt-6 font-display text-5xl font-extrabold uppercase leading-[0.95] tracking-tighter text-ink sm:text-6xl lg:text-7xl">
          Learn at your pace.
          <span className="block text-coral">Finish ahead of plan.</span>
        </h1>

        <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-muted">
          EduForge is your adaptive learning coach. Tell it what you want to learn and it builds a
          day-by-day roadmap around your pace, your schedule, and what you already know.
        </p>

        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
          <button type="button" onClick={onSignup} className={BTN_PRIMARY}>
            Get Started Free
            <Icon name="arrow" className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1" />
          </button>
          <a href="#how-it-works" className={BTN_SECONDARY}>
            See how it works
          </a>
        </div>

        {/* Social proof */}
        <div className="mt-10 flex flex-wrap items-center gap-4">
          <div className="flex -space-x-2.5">
            {AVATARS.map((a) => (
              <span
                key={a.letter}
                className={`grid h-10 w-10 place-items-center rounded-full text-sm font-bold text-white ring-2 ring-white transition-transform duration-200 hover:-translate-y-1 ${a.color}`}
              >
                {a.letter}
              </span>
            ))}
          </div>
          <div>
            <div className="flex items-center gap-1 text-amber-400">
              {[0, 1, 2, 3, 4].map((i) => (
                <Star key={i} />
              ))}
              <span className="ml-2 text-sm font-bold text-ink">4.9 / 5</span>
            </div>
            <p className="text-sm text-ink-muted">Rated by 1,200+ early learners</p>
          </div>
        </div>
      </div>

      {/* Focal visual with floating cards */}
      <div className="relative flex justify-center lg:col-span-6 lg:justify-end">
        <div className="pointer-events-none absolute inset-6 -z-0 rounded-[3rem] bg-gradient-to-br from-coral/10 via-transparent to-electric/10 blur-2xl" />

        <ProductPreview />

        <FloatCard className="-top-5 left-0 animate-float sm:-left-8">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
              <Icon name="check" className="h-5 w-5" />
            </span>
            <div>
              <p className="flex items-center gap-2 text-sm font-bold text-ink">
                Quiz passed <PulseDot />
              </p>
              <p className="text-xs text-ink-muted">Score 86%, day completed</p>
            </div>
          </div>
        </FloatCard>

        <FloatCard className="right-0 top-24 animate-float-slow sm:-right-6">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-coral-soft text-coral">
              <Icon name="flame" className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-ink">12 day streak</p>
              <p className="text-xs text-ink-muted">Your best yet</p>
            </div>
          </div>
        </FloatCard>

        <FloatCard className="-bottom-6 left-3 animate-float-delay sm:left-6">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-electric-soft text-electric">
              <Icon name="clock" className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-ink">Up next: Hash maps</p>
              <p className="text-xs text-ink-muted">60 minutes today</p>
            </div>
          </div>
        </FloatCard>
      </div>
    </div>
  </section>
);

/* -------------------------------------------------------------------------- */
/*  Topic marquee                                                              */
/* -------------------------------------------------------------------------- */

const TOPICS = [
  'DSA in C++',
  'DSA in Python',
  'Advanced DSA',
  'Python Programming',
  'Java Programming',
  'C++ Programming',
  'Machine Learning Basics',
  'Deep Learning',
  'Any goal you can describe',
];

const TopicMarquee = () => (
  <section className="border-y border-black/[0.06] bg-white py-6" aria-label="Popular topics">
    <div className="ef-marquee ef-edge-fade overflow-hidden">
      <div className="ef-marquee-track flex w-max animate-marquee gap-3">
        {[...TOPICS, ...TOPICS].map((topic, i) => (
          <span
            key={`${topic}-${i}`}
            className="whitespace-nowrap rounded-full border border-black/[0.06] bg-surface px-5 py-2.5 text-sm font-semibold text-ink-soft transition-all duration-200 hover:-translate-y-0.5 hover:border-coral/30 hover:bg-coral-soft hover:text-coral"
          >
            {topic}
          </span>
        ))}
      </div>
    </div>
  </section>
);

/* -------------------------------------------------------------------------- */
/*  Bento features                                                             */
/* -------------------------------------------------------------------------- */

const DAY_GRID_WEEKS = [0, 1, 2, 3];
const dayState = (week, day) => {
  const index = week * 5 + day;
  if (index < 11) return 'done';
  if (index === 11) return 'current';
  return 'todo';
};

const SkillBar = ({ label, value, color }) => {
  const [ref, inView] = useInView({ threshold: 0.5 });
  return (
    <div ref={ref}>
      <div className="mb-1.5 flex justify-between text-sm font-semibold">
        <span className="text-ink">{label}</span>
        <span className="text-ink-muted">{value}%</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-surface">
        <div
          className={`h-full rounded-full ${color} transition-[width] duration-1000 ease-out`}
          style={{ width: inView ? `${value}%` : '0%' }}
        />
      </div>
    </div>
  );
};

const PassMeter = () => {
  const [ref, inView] = useInView({ threshold: 0.5 });
  return (
    <div ref={ref} className="mt-6">
      <div className="relative h-3 overflow-hidden rounded-full bg-surface">
        <div
          className="h-full rounded-full bg-gradient-to-r from-electric to-emerald-500 transition-[width] duration-1000 ease-out"
          style={{ width: inView ? '80%' : '0%' }}
        />
      </div>
      <div className="relative mt-1 h-5 text-xs font-semibold text-ink-muted">
        <span className="absolute left-[60%] -translate-x-1/2">Pass mark 60%</span>
      </div>
      <div
        className={`mt-2 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 transition-all duration-700 ${
          inView ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
        }`}
        style={{ transitionDelay: inView ? '900ms' : '0ms' }}
      >
        <Icon name="check" className="h-3.5 w-3.5" />
        Day marked complete
      </div>
    </div>
  );
};

const PACES = [
  { id: 'slow', label: 'Slow', note: 'Extra time and revision' },
  { id: 'medium', label: 'Medium', note: 'Balanced approach' },
  { id: 'advanced', label: 'Advanced', note: 'Fast track' },
];

const REVISIONS = [
  { topic: 'Recursion', due: 'Due today', hot: true },
  { topic: 'Hash maps', due: 'In 2 days', hot: false },
  { topic: 'Sorting', due: 'In 5 days', hot: false },
];

const IconBadge = ({ name, tone }) => (
  <span className={`grid h-11 w-11 place-items-center rounded-2xl ${tone}`}>
    <Icon name={name} className="h-5 w-5" />
  </span>
);

const BentoFeatures = () => {
  const [pace, setPace] = useState('medium');
  const activePace = PACES.find((p) => p.id === pace);
  const paceIndex = PACES.findIndex((p) => p.id === pace);

  return (
    <section id="features" className="scroll-mt-20 bg-surface py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading
          title="Everything you need to stay on track"
          subtitle="One plan that adapts as you learn: schedule, practice, quizzes, and revision in a single place."
        />

        <div className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-6 lg:gap-5">
          {/* Smart roadmaps */}
          <Reveal className="md:col-span-4">
            <div className={CARD}>
              <div className="flex items-start justify-between gap-4">
                <div className="max-w-sm">
                  <IconBadge name="map" tone="bg-coral-soft text-coral" />
                  <h3 className="mt-5 font-display text-2xl font-extrabold tracking-tight text-ink">
                    Smart Roadmaps
                  </h3>
                  <p className="mt-2 leading-relaxed text-ink-muted">
                    Day-by-day learning plans tailored just for you.
                  </p>
                </div>
                <span className="hidden items-center gap-2 rounded-full border border-black/[0.06] bg-white px-3 py-1.5 text-xs font-bold text-ink shadow-card sm:inline-flex">
                  <PulseDot color="bg-coral" />
                  Day 12 of 20
                </span>
              </div>

              <div className="mt-7 space-y-2.5">
                {DAY_GRID_WEEKS.map((w) => (
                  <div key={w} className="flex items-center gap-3">
                    <span className="w-14 shrink-0 text-xs font-semibold text-ink-muted">Week {w + 1}</span>
                    <div className="grid flex-1 grid-cols-5 gap-2">
                      {[0, 1, 2, 3, 4].map((d) => {
                        const s = dayState(w, d);
                        return (
                          <span
                            key={d}
                            className={`grid h-9 place-items-center rounded-xl transition-all duration-300 hover:-translate-y-0.5 hover:scale-105 ${
                              s === 'done'
                                ? 'bg-coral text-white'
                                : s === 'current'
                                ? 'border-2 border-coral bg-coral-soft'
                                : 'border border-black/[0.06] bg-surface'
                            }`}
                          >
                            {s === 'done' && <Icon name="check" className="h-4 w-4" />}
                            {s === 'current' && <PulseDot color="bg-coral" />}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>

          {/* Mastery tracking */}
          <Reveal className="md:col-span-2" delay={100}>
            <div className={CARD}>
              <IconBadge name="target" tone="bg-electric-soft text-electric" />
              <h3 className="mt-5 font-display text-2xl font-extrabold tracking-tight text-ink">
                Mastery Tracking
              </h3>
              <p className="mt-2 leading-relaxed text-ink-muted">
                Know your strengths and weaknesses in real time.
              </p>
              <div className="mt-6 space-y-4">
                <SkillBar label="Arrays" value={92} color="bg-electric" />
                <SkillBar label="Recursion" value={64} color="bg-electric" />
                <SkillBar label="Graphs" value={38} color="bg-coral" />
              </div>
            </div>
          </Reveal>

          {/* Personalization */}
          <Reveal className="md:col-span-2" delay={0}>
            <div className={CARD}>
              <IconBadge name="sparkles" tone="bg-coral-soft text-coral" />
              <h3 className="mt-5 font-display text-2xl font-extrabold tracking-tight text-ink">
                AI Personalization
              </h3>
              <p className="mt-2 leading-relaxed text-ink-muted">
                Content adapts to your learning pace and style.
              </p>

              <div
                role="tablist"
                aria-label="Learning pace"
                className="relative mt-6 grid grid-cols-3 rounded-full border border-black/[0.06] bg-surface p-1"
              >
                <span
                  aria-hidden="true"
                  className="absolute bottom-1 left-1 top-1 w-[calc((100%-0.5rem)/3)] rounded-full bg-ink shadow-card transition-transform duration-300 ease-out"
                  style={{ transform: `translateX(${paceIndex * 100}%)` }}
                />
                {PACES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    role="tab"
                    aria-selected={pace === p.id}
                    onClick={() => setPace(p.id)}
                    className={`relative z-10 rounded-full py-2 text-xs font-bold transition-colors duration-200 sm:text-sm ${
                      pace === p.id ? 'text-white' : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <p key={pace} className="mt-4 animate-pop-in text-sm font-semibold text-ink-soft">
                {activePace.note}
              </p>
            </div>
          </Reveal>

          {/* Revision */}
          <Reveal className="md:col-span-2" delay={100}>
            <div className={CARD}>
              <IconBadge name="refresh" tone="bg-electric-soft text-electric" />
              <h3 className="mt-5 font-display text-2xl font-extrabold tracking-tight text-ink">
                Intelligent Revision
              </h3>
              <p className="mt-2 leading-relaxed text-ink-muted">
                Spaced repetition that focuses on what you forgot.
              </p>
              <ul className="mt-6 space-y-2">
                {REVISIONS.map((r) => (
                  <li
                    key={r.topic}
                    className={`flex items-center justify-between rounded-2xl border px-4 py-2.5 text-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card ${
                      r.hot ? 'border-coral/25 bg-coral-soft' : 'border-black/[0.06] bg-white'
                    }`}
                  >
                    <span className="font-bold text-ink">{r.topic}</span>
                    <span
                      className={`flex items-center gap-2 text-xs font-bold ${
                        r.hot ? 'text-coral' : 'text-ink-muted'
                      }`}
                    >
                      {r.hot && <PulseDot color="bg-coral" />}
                      {r.due}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>

          {/* Quizzes */}
          <Reveal className="md:col-span-2" delay={200}>
            <div className={CARD}>
              <IconBadge name="quiz" tone="bg-coral-soft text-coral" />
              <h3 className="mt-5 font-display text-2xl font-extrabold tracking-tight text-ink">
                Quizzes That Count
              </h3>
              <p className="mt-2 leading-relaxed text-ink-muted">
                Score 60% or higher on the daily AI quiz and the day is marked complete for you.
              </p>
              <PassMeter />
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/*  Stats band                                                                 */
/* -------------------------------------------------------------------------- */

const STATS = [
  { end: 52, label: 'Weeks of planning supported' },
  { end: 7, label: 'Study days you can schedule' },
  { end: 8, label: 'Course categories to explore' },
  { end: 2, label: 'Teaching languages: English and Hindi' },
];

const StatsBand = () => (
  <section className="bg-white py-20">
    <div className="mx-auto max-w-7xl px-5 sm:px-8">
      <Reveal>
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-black/[0.06] bg-black/[0.06] shadow-card lg:grid-cols-4">
          {STATS.map((s) => (
            <div
              key={s.label}
              className="bg-white p-6 transition-colors duration-300 hover:bg-coral-soft sm:p-8"
            >
              <CountUp
                end={s.end}
                className="font-display text-5xl font-extrabold tracking-tighter text-ink sm:text-6xl"
              />
              <p className="mt-2 text-sm font-semibold leading-snug text-ink-muted">{s.label}</p>
            </div>
          ))}
        </div>
      </Reveal>
    </div>
  </section>
);

/* -------------------------------------------------------------------------- */
/*  How it works                                                               */
/* -------------------------------------------------------------------------- */

const STEPS = [
  {
    title: 'Pick a goal',
    body: 'Choose a course from the catalog, or describe anything you want to learn and let the AI shape a custom path.',
  },
  {
    title: 'Set your schedule',
    body: 'Choose the days you can study, how many minutes each day, and how many weeks you want to take.',
  },
  {
    title: 'Follow your roadmap',
    body: 'Watch the recommended video, work through practice problems, then take the AI quiz to finish the day.',
  },
];

const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const HowItWorks = () => {
  const [active, setActive] = useState(0);
  const [studyDays, setStudyDays] = useState([true, true, true, true, true, false, false]);

  const toggleStudyDay = (i) =>
    setStudyDays((prev) => prev.map((v, idx) => (idx === i ? !v : v)));

  const enabledCount = studyDays.filter(Boolean).length;

  return (
    <section id="how-it-works" className="scroll-mt-20 bg-surface py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading
          title="From goal to daily plan in three steps"
          subtitle="No spreadsheets and no guesswork. Tell EduForge what you want and when you can study."
        />

        <div className="mt-14 grid items-stretch gap-6 lg:grid-cols-12">
          {/* Step list */}
          <div className="space-y-3 lg:col-span-5">
            {STEPS.map((step, i) => (
              <Reveal key={step.title} delay={i * 80}>
                <button
                  type="button"
                  onClick={() => setActive(i)}
                  aria-pressed={active === i}
                  className={`flex w-full items-start gap-4 rounded-3xl border p-5 text-left transition-all duration-300 hover:-translate-y-1 ${
                    active === i
                      ? 'border-coral/30 bg-white shadow-lift'
                      : 'border-black/[0.06] bg-white/60 shadow-card hover:bg-white'
                  }`}
                >
                  <span
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-full font-display text-lg font-extrabold transition-colors duration-300 ${
                      active === i ? 'bg-coral text-white' : 'bg-surface text-ink-muted'
                    }`}
                  >
                    {i + 1}
                  </span>
                  <span>
                    <span className="block font-display text-xl font-extrabold tracking-tight text-ink">
                      {step.title}
                    </span>
                    <span
                      className={`mt-1 block leading-relaxed transition-colors duration-300 ${
                        active === i ? 'text-ink-soft' : 'text-ink-muted'
                      }`}
                    >
                      {step.body}
                    </span>
                  </span>
                </button>
              </Reveal>
            ))}
          </div>

          {/* Step visual */}
          <Reveal className="lg:col-span-7" direction="left">
            <div className="relative h-full min-h-[360px] overflow-hidden rounded-4xl border border-black/[0.06] bg-white p-6 shadow-float sm:p-8">
              <div className="ef-dots ef-radial-fade pointer-events-none absolute inset-0 opacity-60" />
              <div key={active} className="relative animate-pop-in">
                {active === 0 && (
                  <div>
                    <p className="mb-3 text-sm font-bold text-ink-muted">What do you want to learn?</p>
                    <div className="flex items-center gap-3 rounded-2xl border border-black/10 bg-white p-4 shadow-card">
                      <Icon name="sparkles" className="h-5 w-5 shrink-0 text-coral" />
                      <span className="flex-1 text-sm font-semibold text-ink sm:text-base">
                        Learn React and Node.js from scratch
                      </span>
                      <span className="hidden rounded-full bg-coral px-4 py-2 text-xs font-bold text-white sm:inline-flex">
                        Create custom path
                      </span>
                    </div>
                    <p className="mb-3 mt-7 text-sm font-bold text-ink-muted">Or start from the catalog</p>
                    <div className="flex flex-wrap gap-2">
                      {['DSA in C++', 'Python Programming', 'Machine Learning Basics'].map((c) => (
                        <span
                          key={c}
                          className="rounded-full border border-black/[0.06] bg-surface px-4 py-2 text-sm font-semibold text-ink-soft transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow-card"
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {active === 1 && (
                  <div>
                    <p className="mb-3 text-sm font-bold text-ink-muted">Tap the days you can study</p>
                    <div className="grid grid-cols-7 gap-2">
                      {WEEK_DAYS.map((d, i) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => toggleStudyDay(i)}
                          aria-pressed={studyDays[i]}
                          className={`rounded-2xl border py-3 text-xs font-bold transition-all duration-200 hover:-translate-y-0.5 active:scale-95 sm:text-sm ${
                            studyDays[i]
                              ? 'border-coral bg-coral text-white shadow-cta'
                              : 'border-black/[0.08] bg-white text-ink-muted hover:text-ink'
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                    <div className="mt-7 grid grid-cols-3 gap-3">
                      {[
                        { label: 'Days per week', value: enabledCount },
                        { label: 'Minutes per week', value: enabledCount * 60 },
                        { label: 'Study days in 4 weeks', value: enabledCount * 4 },
                      ].map((s) => (
                        <div
                          key={s.label}
                          className="rounded-2xl border border-black/[0.06] bg-surface p-4 text-center"
                        >
                          <p className="font-display text-3xl font-extrabold tracking-tight text-ink">
                            {s.value}
                          </p>
                          <p className="mt-1 text-xs font-semibold text-ink-muted">{s.label}</p>
                        </div>
                      ))}
                    </div>
                    <p className="mt-3 text-xs text-ink-muted">Example based on 60 minutes per study day.</p>
                  </div>
                )}

                {active === 2 && (
                  <div>
                    <div className="flex items-center justify-between">
                      <p className="font-display text-lg font-extrabold tracking-tight text-ink">
                        Day 10: Hash maps
                      </p>
                      <span className="rounded-full bg-coral px-3 py-1 text-xs font-bold text-white">Today</span>
                    </div>
                    <div className="mt-4 grid aspect-video place-items-center rounded-2xl bg-gradient-to-br from-ink to-slate-700">
                      <span className="grid h-14 w-14 place-items-center rounded-full bg-white/95 text-coral shadow-float transition-transform duration-300 hover:scale-110">
                        <Icon name="play" className="h-6 w-6" />
                      </span>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      {['Two sum', 'Group anagrams', 'First unique character'].map((p) => (
                        <span
                          key={p}
                          className="rounded-full border border-electric/20 bg-electric-soft px-3 py-1.5 text-xs font-bold text-electric"
                        >
                          {p}
                        </span>
                      ))}
                    </div>
                    <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-white">
                      <Icon name="quiz" className="h-4 w-4" />
                      Take AI quiz
                    </div>
                  </div>
                )}
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/*  Final CTA                                                                  */
/* -------------------------------------------------------------------------- */

const FinalCta = ({ onSignup, onLogin }) => (
  <section className="bg-white px-5 py-24 sm:px-8">
    <Reveal>
      <div className="relative mx-auto max-w-5xl overflow-hidden rounded-4xl bg-ink px-6 py-16 text-center shadow-lift sm:px-12 sm:py-20">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-coral/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-electric/40 blur-3xl" />

        <div className="relative">
          <h2 className="mx-auto max-w-2xl font-display text-4xl font-extrabold tracking-tighter text-white sm:text-5xl">
            Your roadmap is one goal away.
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-white/70">
            Create your free account, describe what you want to learn, and get a plan you can start today.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button type="button" onClick={onSignup} className={BTN_PRIMARY}>
              Get Started Free
              <Icon name="arrow" className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1" />
            </button>
            <button
              type="button"
              onClick={onLogin}
              className="inline-flex items-center justify-center rounded-full border border-white/20 bg-white/5 px-7 py-4 text-base font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:scale-[1.03] hover:bg-white/10 active:scale-[0.98]"
            >
              I already have an account
            </button>
          </div>
        </div>
      </div>
    </Reveal>
  </section>
);

/* -------------------------------------------------------------------------- */
/*  Page                                                                       */
/* -------------------------------------------------------------------------- */

const LandingPage = () => {
  const navigate = useNavigate();
  const goLogin = () => navigate('/login');
  const goSignup = () => navigate('/signup');

  return (
    <div className="min-h-screen bg-white text-ink">
      <Nav onLogin={goLogin} onSignup={goSignup} />

      <main>
        <Hero onSignup={goSignup} />
        <TopicMarquee />
        <BentoFeatures />
        <StatsBand />
        <HowItWorks />
        <FinalCta onSignup={goSignup} onLogin={goLogin} />
      </main>

      <footer className="border-t border-black/[0.06] bg-white py-8 text-center">
        <p className="text-sm font-medium text-ink-muted">
          © 2026 EduForge | Brainware AI Hackathon 2026
        </p>
      </footer>
    </div>
  );
};

export default LandingPage;
