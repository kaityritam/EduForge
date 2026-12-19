import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../utils/api';
import { Icon, Alert, Spinner, BackBar, Field, INPUT, BTN_PRIMARY, CARD } from './ui';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const StepTitle = ({ n, children }) => (
  <div className="mb-4 flex items-center gap-3">
    <span className="grid h-8 w-8 place-items-center rounded-full bg-coral font-display text-sm font-extrabold text-white">
      {n}
    </span>
    <h2 className="font-display text-xl font-extrabold tracking-tight text-ink">{children}</h2>
  </div>
);

const SELECT_CLASS = `${INPUT} appearance-none pr-10`;

const SelectWrap = ({ children }) => (
  <div className="relative">
    {children}
    <Icon
      name="chevronDown"
      className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted"
    />
  </div>
);

const CustomCourseSetup = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state || {};

  // mode = "catalog" (came from clicking a catalog course) or "prompt" (from search)
  const mode = state.mode || 'prompt';
  const catalogCourse = state.course || null;

  const [goalPrompt, setGoalPrompt] = useState(
    mode === 'prompt' ? (state.initialPrompt || '') : (catalogCourse?.name || '')
  );

  const [durationWeeks, setDurationWeeks] = useState(4);
  const [teachingLanguage, setTeachingLanguage] = useState('English');
  const [priorKnowledge, setPriorKnowledge] = useState('');
  const [schedule, setSchedule] = useState(
    // Default: Mon–Fri, 60 min each
    DAYS.reduce((acc, day) => {
      acc[day] = { enabled: ['Monday','Tuesday','Wednesday','Thursday','Friday'].includes(day), minutes: 60 };
      return acc;
    }, {})
  );

  // Catalog mode extras
  const [pace, setPace] = useState('medium');
  const [programmingLanguage, setProgrammingLanguage] = useState('C++');

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // If the user landed here without state, send them back to /courses.
  useEffect(() => {
    if (!state.mode) {
      navigate('/courses', { replace: true });
    }
  }, [state.mode, navigate]);

  const toggleDay = (day) => {
    setSchedule((prev) => ({
      ...prev,
      [day]: { ...prev[day], enabled: !prev[day].enabled },
    }));
  };

  const setDayMinutes = (day, value) => {
    const n = Math.max(0, Math.min(600, parseInt(value || '0', 10) || 0));
    setSchedule((prev) => ({
      ...prev,
      [day]: { ...prev[day], minutes: n },
    }));
  };

  const enabledDays = DAYS.filter((d) => schedule[d].enabled);

  const validate = () => {
    if (mode === 'prompt' && goalPrompt.trim().length < 5) {
      return 'Please describe your goal in at least 5 characters.';
    }
    if (enabledDays.length === 0) {
      return 'Pick at least one study day per week.';
    }
    for (const d of enabledDays) {
      if (!schedule[d].minutes || schedule[d].minutes < 10) {
        return `${d}: please enter at least 10 minutes.`;
      }
    }
    if (durationWeeks < 1 || durationWeeks > 52) {
      return 'Duration must be between 1 and 52 weeks.';
    }
    return '';
  };

  const handleSubmit = async () => {
    const v = validate();
    if (v) {
      setError(v);
      return;
    }
    setError('');
    setSubmitting(true);

    try {
      if (mode === 'prompt') {
        // Custom prompt -> POST /roadmap/generate-custom
        const payload = {
          goal_prompt: goalPrompt.trim(),
          duration_weeks: durationWeeks,
          teaching_language: teachingLanguage,
          weekly_schedule: enabledDays.map((day) => ({
            day_name: day,
            minutes: schedule[day].minutes,
          })),
          prior_knowledge: priorKnowledge || '',
        };
        const res = await api.post('/roadmap/generate-custom', payload);
        navigate(`/roadmap/${res.data.id}`);
      } else {
        // Catalog course -> enroll, then /roadmap/generate
        const enrollRes = await api.post('/courses/enroll', {
          course_id: catalogCourse.id,
          pace,
          programming_language: programmingLanguage,
        });
        if (!enrollRes.data.success) {
          throw new Error(enrollRes.data.message || 'Enrollment failed');
        }

        const totalDays = durationWeeks * enabledDays.length;
        const avgMinutes =
          enabledDays.reduce((sum, d) => sum + schedule[d].minutes, 0) / enabledDays.length;
        const hoursPerDay = Math.max(1, Math.round(avgMinutes / 60));

        const roadmapRes = await api.post('/roadmap/generate', {
          user_course_id: enrollRes.data.user_course_id,
          hours_per_day: hoursPerDay,
          days_per_week: enabledDays.length,
          total_days: totalDays,
        });
        navigate(`/roadmap/${roadmapRes.data.id}`);
      }
    } catch (err) {
      const detail = err.response?.data?.detail;
      const message =
        typeof detail === 'string'
          ? detail
          : detail?.message || err.message || 'Something went wrong.';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const totalMinutes = enabledDays.reduce((s, d) => s + schedule[d].minutes, 0);
  const totalDaysPlanned = durationWeeks * enabledDays.length;

  return (
    <div className="min-h-screen bg-surface">
      <BackBar label="Back to Courses" onClick={() => navigate('/courses')} />

      <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        {/* Page header */}
        <div className={`${CARD} animate-fade-up p-6 sm:p-8`}>
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-coral-soft text-coral">
              <Icon name="sparkles" />
            </span>
            <h1 className="font-display text-3xl font-extrabold tracking-tighter text-ink sm:text-4xl">
              {mode === 'prompt' ? 'Custom AI Roadmap Setup' : 'Personalize Your Learning'}
            </h1>
          </div>
          <p className="mt-3 text-ink-muted">
            {mode === 'prompt'
              ? 'Describe your goal and set your study schedule. Our AI will build a day-by-day plan.'
              : `Setting up: ${catalogCourse?.name}`}
          </p>
        </div>

        {error && <Alert className="mt-5">{error}</Alert>}

        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Left column: goal + prior knowledge */}
          <div className="space-y-6 lg:col-span-7">
            <section className={`${CARD} p-6 sm:p-8`}>
              <StepTitle n={1}>Your Goal</StepTitle>
              <Field
                label={mode === 'prompt' ? 'What do you want to learn?' : 'Course'}
                htmlFor="goal-prompt"
                hint={
                  mode === 'catalog'
                    ? 'Catalog course selected. Go back to choose a different one.'
                    : 'Be specific — mention tech stack, topics, or outcomes.'
                }
              >
                <textarea
                  id="goal-prompt"
                  rows={3}
                  className={`${INPUT} resize-y`}
                  value={goalPrompt}
                  onChange={(e) => setGoalPrompt(e.target.value)}
                  disabled={mode === 'catalog'}
                />
              </Field>
            </section>

            <section className={`${CARD} p-6 sm:p-8`}>
              <StepTitle n={2}>
                Prior Knowledge <span className="text-sm font-semibold text-ink-muted">(optional)</span>
              </StepTitle>
              <p className="mb-4 text-sm text-ink-muted">
                What do you already know? The AI will skip or briefly recap these topics.
              </p>
              <textarea
                rows={3}
                aria-label="Prior knowledge"
                className={`${INPUT} resize-y`}
                placeholder="e.g., I know basic HTML and CSS, zero knowledge of React or MongoDB."
                value={priorKnowledge}
                onChange={(e) => setPriorKnowledge(e.target.value)}
              />
            </section>

            {mode === 'catalog' && (
              <section className={`${CARD} p-6 sm:p-8`}>
                <h2 className="mb-4 font-display text-xl font-extrabold tracking-tight text-ink">
                  Learning Style
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Pace" htmlFor="pace">
                    <SelectWrap>
                      <select
                        id="pace"
                        className={SELECT_CLASS}
                        value={pace}
                        onChange={(e) => setPace(e.target.value)}
                      >
                        <option value="slow">Slow — extra time &amp; revision</option>
                        <option value="medium">Medium — balanced</option>
                        <option value="advanced">Advanced — fast track</option>
                      </select>
                    </SelectWrap>
                  </Field>
                  <Field label="Preferred Programming Language" htmlFor="programming-language">
                    <SelectWrap>
                      <select
                        id="programming-language"
                        className={SELECT_CLASS}
                        value={programmingLanguage}
                        onChange={(e) => setProgrammingLanguage(e.target.value)}
                      >
                        <option value="C++">C++</option>
                        <option value="Python">Python</option>
                        <option value="Java">Java</option>
                        <option value="JavaScript">JavaScript</option>
                      </select>
                    </SelectWrap>
                  </Field>
                </div>
              </section>
            )}
          </div>

          {/* Right column: duration + schedule */}
          <div className="space-y-6 lg:col-span-5">
            <section className={`${CARD} p-6 sm:p-8`}>
              <StepTitle n={3}>Duration &amp; Language</StepTitle>
              <div className="space-y-4">
                <Field label="Duration (weeks)" htmlFor="duration-weeks">
                  <input
                    id="duration-weeks"
                    type="number"
                    min={1}
                    max={52}
                    className={INPUT}
                    value={durationWeeks}
                    onChange={(e) => setDurationWeeks(parseInt(e.target.value || '1', 10))}
                  />
                </Field>
                <Field label="Teaching Language" htmlFor="teaching-language">
                  <SelectWrap>
                    <select
                      id="teaching-language"
                      className={SELECT_CLASS}
                      value={teachingLanguage}
                      onChange={(e) => setTeachingLanguage(e.target.value)}
                    >
                      <option value="English">English</option>
                      <option value="Hindi">Hindi</option>
                    </select>
                  </SelectWrap>
                </Field>
              </div>
            </section>

            <section className={`${CARD} p-6 sm:p-8`}>
              <StepTitle n={4}>Weekly Schedule</StepTitle>
              <p className="mb-4 text-sm text-ink-muted">
                Check the days you can study and set minutes for each.
              </p>

              <div className="space-y-2">
                {DAYS.map((day) => {
                  const enabled = schedule[day].enabled;
                  return (
                    <div
                      key={day}
                      className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 transition-all duration-200 ${
                        enabled
                          ? 'border-coral/30 bg-coral-soft'
                          : 'border-black/[0.06] bg-white hover:bg-surface'
                      }`}
                    >
                      <label className="flex cursor-pointer items-center gap-3">
                        <input
                          type="checkbox"
                          className="peer sr-only"
                          checked={enabled}
                          onChange={() => toggleDay(day)}
                        />
                        <span className="grid h-6 w-6 place-items-center rounded-lg border-2 border-slate-300 bg-white text-white transition-all duration-200 peer-checked:border-coral peer-checked:bg-coral peer-focus-visible:ring-4 peer-focus-visible:ring-coral/30">
                          <Icon name="check" className="h-3.5 w-3.5" />
                        </span>
                        <span className="text-sm font-bold text-ink">{day}</span>
                      </label>

                      {enabled && (
                        <div className="flex animate-pop-in items-center gap-2">
                          <input
                            type="number"
                            min={10}
                            max={600}
                            aria-label={`${day} minutes`}
                            value={schedule[day].minutes}
                            onChange={(e) => setDayMinutes(day, e.target.value)}
                            className="w-20 rounded-xl border border-black/10 bg-white px-3 py-2 text-sm font-semibold text-ink transition-all duration-200 focus:border-electric focus:outline-none focus:ring-4 focus:ring-electric/15"
                          />
                          <span className="text-xs font-semibold text-ink-muted">min</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 flex flex-wrap gap-2 border-t border-black/[0.06] pt-5">
                {[
                  `${enabledDays.length} day(s)/week`,
                  `${totalMinutes} min/week`,
                  `${totalDaysPlanned} total study days`,
                ].map((label) => (
                  <span
                    key={label}
                    className="rounded-full bg-electric-soft px-3 py-1.5 text-xs font-bold text-electric"
                  >
                    {label}
                  </span>
                ))}
              </div>
            </section>
          </div>
        </div>

        {/* Submit */}
        <div className="mt-10 flex justify-center">
          <button type="button" onClick={handleSubmit} disabled={submitting} className={`${BTN_PRIMARY} px-10 py-4 text-lg`}>
            {submitting ? (
              <>
                <Spinner tone="border-white" className="h-5 w-5" />
                Analyzing your background &amp; building your custom schedule...
              </>
            ) : (
              <>
                <Icon name="sparkles" className="h-5 w-5" />
                {mode === 'prompt' ? 'Generate My Custom Roadmap' : 'Enroll & Generate Roadmap'}
              </>
            )}
          </button>
        </div>
      </main>
    </div>
  );
};

export default CustomCourseSetup;