import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../utils/api';
import {
  Icon, Alert, Spinner, BackBar, FullPageSpinner, INPUT, BTN_PRIMARY, BTN_SECONDARY, CARD,
} from './ui';

const DIFFICULTY_STYLES = {
  Beginner: 'bg-emerald-50 text-emerald-700',
  Intermediate: 'bg-electric-soft text-electric',
  Advanced: 'bg-coral-soft text-coral',
};

const PACE_OPTIONS = [
  { value: 'slow', title: 'Slow', note: 'Extra time & revision' },
  { value: 'medium', title: 'Medium', note: 'Balanced approach' },
  { value: 'advanced', title: 'Advanced', note: 'Fast track' },
];

const CourseDetail = () => {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pace, setPace] = useState('medium');
  const [programmingLanguage, setProgrammingLanguage] = useState('C++');
  const [enrolling, setEnrolling] = useState(false);

  useEffect(() => {
  if (courseId && courseId !== 'undefined') {
    fetchCourseDetail();
  }
}, [courseId]);

  const fetchCourseDetail = async () => {
    try {
      const response = await api.get(`/courses/${courseId}`);
      setCourse(response.data);
    } catch (err) {
      setError('Failed to load course details');
    } finally {
      setLoading(false);
    }
  };

  const handleEnroll = async () => {
    setEnrolling(true);
    setError('');

    try {
      const response = await api.post('/courses/enroll', {
        course_id: parseInt(courseId),
        pace: pace,
        programming_language: programmingLanguage
      });

      if (response.data.success) {
        // Generate roadmap
        const roadmapResponse = await api.post('/roadmap/generate', {
          user_course_id: response.data.user_course_id,
          hours_per_day: 2,
          days_per_week: 5,
          total_weeks: 8
        });

        // Navigate to roadmap view
        navigate(`/roadmap/${roadmapResponse.data.id}`);
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Enrollment failed');
    } finally {
      setEnrolling(false);
    }
  };

  if (loading) {
    return <FullPageSpinner label="Loading course..." />;
  }

  if (error && !course) {
    return (
      <div className="min-h-screen bg-surface">
        <div className="mx-auto max-w-2xl px-5 py-16">
          <Alert>{error}</Alert>
          <button type="button" onClick={() => navigate('/courses')} className={`${BTN_SECONDARY} mt-5`}>
            <Icon name="arrowLeft" className="h-4 w-4" />
            Back to Courses
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface">
      <BackBar label="Back to Courses" onClick={() => navigate('/courses')} />

      <main className="mx-auto grid max-w-7xl gap-6 px-5 py-10 sm:px-8 lg:grid-cols-12">
        {/* Left: Course Info */}
        <section className={`${CARD} animate-fade-up p-6 sm:p-10 lg:col-span-7`}>
          <span
            className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${
              DIFFICULTY_STYLES[course?.difficulty] || 'bg-surface text-ink-muted'
            }`}
          >
            {course?.difficulty}
          </span>
          <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tighter text-ink sm:text-5xl">
            {course?.name}
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-ink-muted">{course?.description}</p>

          <div className="mt-8 grid grid-cols-2 gap-4">
            <div className="rounded-3xl border border-black/[0.06] bg-surface p-5 transition-all duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-lift">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-coral-soft text-coral">
                <Icon name="clock" />
              </span>
              <p className="mt-4 font-display text-3xl font-extrabold tracking-tight text-ink">
                {course?.duration_hours}h
              </p>
              <p className="text-sm font-semibold text-ink-muted">Total Duration</p>
            </div>
            <div className="rounded-3xl border border-black/[0.06] bg-surface p-5 transition-all duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-lift">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-electric-soft text-electric">
                <Icon name="book" />
              </span>
              <p className="mt-4 font-display text-3xl font-extrabold tracking-tight text-ink">
                {course?.difficulty}
              </p>
              <p className="text-sm font-semibold text-ink-muted">Difficulty Level</p>
            </div>
          </div>
        </section>

        {/* Right: Enrollment */}
        <section
          className={`${CARD} animate-fade-up p-6 sm:p-8 lg:col-span-5 lg:self-start`}
          style={{ animationDelay: '100ms' }}
        >
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-ink">
            Personalize Your Learning
          </h2>

          {error && <Alert className="mt-5">{error}</Alert>}

          <fieldset className="mt-6">
            <legend className="mb-3 text-sm font-bold text-ink">Select Your Learning Pace</legend>
            <div className="space-y-2.5">
              {PACE_OPTIONS.map((o) => (
                <label
                  key={o.value}
                  className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 transition-all duration-200 hover:-translate-y-0.5 focus-within:ring-4 focus-within:ring-coral/20 ${
                    pace === o.value
                      ? 'border-coral bg-coral-soft shadow-card'
                      : 'border-black/[0.08] bg-white hover:shadow-card'
                  }`}
                >
                  <input
                    type="radio"
                    name="pace"
                    value={o.value}
                    checked={pace === o.value}
                    onChange={(e) => setPace(e.target.value)}
                    className="sr-only"
                  />
                  <span
                    className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 transition-colors duration-200 ${
                      pace === o.value ? 'border-coral' : 'border-slate-300'
                    }`}
                  >
                    <span
                      className={`h-2.5 w-2.5 rounded-full bg-coral transition-transform duration-200 ${
                        pace === o.value ? 'scale-100' : 'scale-0'
                      }`}
                    />
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-ink">{o.title}</span>
                    <span className="block text-sm text-ink-muted">{o.note}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="mt-6">
            <label htmlFor="course-language" className="mb-3 block text-sm font-bold text-ink">
              Preferred Programming Language
            </label>
            <div className="relative">
              <select
                id="course-language"
                className={`${INPUT} appearance-none pr-10`}
                value={programmingLanguage}
                onChange={(e) => setProgrammingLanguage(e.target.value)}
              >
                <option value="C++">C++</option>
                <option value="Python">Python</option>
                <option value="Java">Java</option>
                <option value="JavaScript">JavaScript</option>
              </select>
              <Icon
                name="chevronDown"
                className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted"
              />
            </div>
          </div>

          <button type="button" onClick={handleEnroll} disabled={enrolling} className={`${BTN_PRIMARY} mt-8 w-full`}>
            {enrolling ? (
              <>
                <Spinner tone="border-white" />
                Enrolling &amp; Generating...
              </>
            ) : (
              <>
                Enroll &amp; Generate Roadmap
                <Icon name="arrowRight" className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1" />
              </>
            )}
          </button>
        </section>
      </main>
    </div>
  );
};

export default CourseDetail;