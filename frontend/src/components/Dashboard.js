import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../utils/api';
import { CountUp } from '../utils/animations';
import {
  Icon, Spinner, ProgressRing, PulseDot, Logo, BTN_PRIMARY, BTN_SECONDARY, CARD,
} from './ui';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [enrolledCourses, setEnrolledCourses] = useState([]);
  const [roadmaps, setRoadmaps] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const enrolledRes = await api.get('/courses/my/enrolled');
      setEnrolledCourses(enrolledRes.data);

      const roadmapRes = await api.get('/roadmap/my');
      setRoadmaps(roadmapRes.data);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleContinueLearning = (course) => {
    const roadmap = roadmaps.find(r => r.course_id === course.course_id);
    if (roadmap) {
      navigate(`/roadmap/${roadmap.id}`);
    } else {
      navigate(`/course/${course.course_id}`);
    }
  };

  const totalCourses = enrolledCourses.length;
  const totalRoadmaps = roadmaps.length;

  // Derive progress metrics from roadmap data (graceful fallback to 0)
  const overallProgress = (() => {
    if (!roadmaps.length) return 0;
    const totalDays = roadmaps.reduce((sum, r) => sum + (r.total_days || 0), 0);
    const completedDays = roadmaps.reduce((sum, r) => sum + (r.completed_days || 0), 0);
    return totalDays ? Math.round((completedDays / totalDays) * 100) : 0;
  })();

  const completedDaysTotal = roadmaps.reduce(
    (sum, r) => sum + (r.completed_days || 0), 0
  );

  const studyStreak = (() => {
    // Use explicit streak field if backend provides it; otherwise derive
    if (typeof user?.study_streak === 'number') return user.study_streak;
    return 0;
  })();

  const kpis = [
    {
      label: 'Courses Enrolled',
      value: totalCourses,
      suffix: '',
      icon: 'school',
      tone: 'bg-electric-soft text-electric',
    },
    {
      label: 'Overall Progress',
      value: overallProgress,
      suffix: '%',
      icon: 'trendingUp',
      tone: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Completed Days',
      value: completedDaysTotal,
      suffix: '',
      icon: 'checkCircle',
      tone: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Study Streak',
      value: studyStreak,
      suffix: '',
      icon: 'flame',
      tone: 'bg-coral-soft text-coral',
    },
  ];

  const getPaceClasses = (pace) => {
    const p = (pace || '').toLowerCase();
    if (p.includes('slow')) return 'bg-emerald-50 text-emerald-700';
    if (p.includes('advanced') || p.includes('fast')) return 'bg-coral-soft text-coral';
    return 'bg-electric-soft text-electric'; // medium default
  };

  const getRoadmapProgress = (course) => {
    const roadmap = roadmaps.find(r => r.course_id === course.course_id);
    if (!roadmap) return { percent: 0, completed: 0, total: 0, roadmapId: null };
    const total = roadmap.total_days || 0;
    const completed = roadmap.completed_days || 0;
    const percent = total ? Math.round((completed / total) * 100) : 0;
    return { percent, completed, total, roadmapId: roadmap.id };
  };

  const displayName = user?.full_name || 'Student';

  return (
    <div className="min-h-screen bg-surface">
      {/* Sticky top navigation */}
      <header className="sticky top-0 z-40 border-b border-black/[0.06] bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-5 py-3 sm:px-8">
          <div className="flex-1">
            <Logo to="/dashboard" />
          </div>

          {/* Quick nav links (desktop) */}
          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              aria-current="page"
              className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-bold text-white shadow-card transition-all duration-200 hover:-translate-y-0.5 active:scale-95"
            >
              <Icon name="grid" className="h-4 w-4" />
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => navigate('/courses')}
              className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold text-ink-soft transition-all duration-200 hover:-translate-y-0.5 hover:bg-black/[0.05] hover:text-ink active:scale-95"
            >
              <Icon name="compass" className="h-4 w-4" />
              Explore Courses
            </button>
          </nav>

          {/* User profile + logout */}
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2.5 sm:flex">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-coral-soft text-sm font-bold text-coral">
                {displayName.charAt(0).toUpperCase()}
              </span>
              <span className="hidden text-sm font-bold text-ink lg:block">{displayName}</span>
            </div>
            <span className="hidden h-6 w-px bg-black/10 sm:block" />
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-2 text-sm font-bold text-ink-soft transition-all duration-200 hover:-translate-y-0.5 hover:border-red-300 hover:bg-red-50 hover:text-red-600 active:scale-95"
            >
              <Icon name="logout" className="h-4 w-4" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8 md:py-10">
        {/* Welcome bento row */}
        <div className="grid gap-5 lg:grid-cols-12">
          <section className={`${CARD} relative animate-fade-up overflow-hidden p-6 sm:p-10 lg:col-span-8`}>
            <div className="ef-dots ef-radial-fade pointer-events-none absolute inset-0 opacity-70" />
            <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-coral/15 blur-3xl" />

            <div className="relative">
              <div className="inline-flex items-center gap-2.5 rounded-full border border-black/[0.06] bg-white px-4 py-2 text-sm font-semibold text-ink-soft shadow-card">
                <PulseDot />
                Your roadmap is ready when you are
              </div>
              <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.02] tracking-tighter text-ink sm:text-5xl">
                Welcome back, {displayName}!
              </h1>
              <p className="mt-4 max-w-xl text-lg leading-relaxed text-ink-muted">
                Your adaptive learning journey is waiting. Pick up where you left off or forge a new path.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <button type="button" onClick={() => navigate('/courses')} className={BTN_PRIMARY}>
                  <Icon name="sparkles" className="h-5 w-5" />
                  Explore / Create Custom Path
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (enrolledCourses.length > 0) {
                      handleContinueLearning(enrolledCourses[0]);
                    } else {
                      navigate('/courses');
                    }
                  }}
                  className={`${BTN_SECONDARY} !px-7 !py-3.5 !text-base`}
                >
                  <Icon name="play" className="h-5 w-5" />
                  Continue Learning
                </button>
              </div>
            </div>
          </section>

          {/* Overall progress card */}
          <section
            className={`${CARD} flex animate-fade-up flex-col items-center justify-center p-6 text-center transition-all duration-300 hover:-translate-y-1 hover:shadow-lift sm:p-8 lg:col-span-4`}
            style={{ animationDelay: '100ms' }}
          >
            <ProgressRing value={overallProgress} size={150} stroke={14} />
            <p className="mt-5 font-display text-xl font-extrabold tracking-tight text-ink">Overall progress</p>
            <p className="mt-1 text-sm text-ink-muted">
              {loading
                ? 'Loading your roadmaps...'
                : `${completedDaysTotal} days completed across ${totalRoadmaps} roadmap${totalRoadmaps === 1 ? '' : 's'}`}
            </p>
          </section>
        </div>

        {/* KPI stats row */}
        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map((kpi, i) => (
            <div
              key={kpi.label}
              style={{ animationDelay: `${150 + i * 60}ms` }}
              className={`${CARD} flex animate-fade-up items-center gap-4 p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-lift`}
            >
              <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${kpi.tone}`}>
                <Icon name={kpi.icon} className="h-6 w-6" />
              </span>
              <div>
                <p className="font-display text-3xl font-extrabold leading-none tracking-tighter text-ink">
                  {loading ? '—' : <CountUp end={kpi.value} suffix={kpi.suffix} duration={1200} />}
                </p>
                <p className="mt-1.5 text-sm font-semibold text-ink-muted">{kpi.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Active roadmaps */}
        <div className="mb-5 mt-12 flex items-center justify-between">
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-ink">Active Roadmaps</h2>
          {!loading && enrolledCourses.length > 0 && (
            <button
              type="button"
              onClick={() => navigate('/courses')}
              className="group inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold text-electric transition-all duration-200 hover:bg-electric-soft active:scale-95"
            >
              View All
              <Icon name="arrowRight" className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Spinner className="h-9 w-9" />
          </div>
        ) : enrolledCourses.length === 0 ? (
          /* Empty state */
          <div className="rounded-3xl border border-dashed border-black/10 bg-white px-6 py-16 text-center sm:py-20">
            <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-coral-soft text-coral">
              <Icon name="book" className="h-9 w-9" />
            </span>
            <h3 className="mt-6 font-display text-2xl font-extrabold tracking-tight text-ink">No courses yet</h3>
            <p className="mx-auto mt-2 max-w-md leading-relaxed text-ink-muted">
              Start your learning journey by enrolling in a course or creating your first custom AI-powered roadmap.
            </p>
            <button type="button" onClick={() => navigate('/courses')} className={`${BTN_PRIMARY} mt-8`}>
              <Icon name="sparkles" className="h-5 w-5" />
              Browse Courses &amp; Create Custom AI Roadmap
            </button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {enrolledCourses.map((course, i) => {
              const { percent, completed, total } = getRoadmapProgress(course);
              return (
                <article
                  key={course.enrollment_id}
                  style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}
                  className={`${CARD} flex h-full animate-fade-up flex-col p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-lift`}
                >
                  <h3 className="min-h-[3.25rem] font-display text-xl font-extrabold leading-snug tracking-tight text-ink">
                    {course.course_name}
                  </h3>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <span className={`rounded-full px-3 py-1 text-xs font-bold ${getPaceClasses(course.pace)}`}>
                      {course.pace}
                    </span>
                    {course.programming_language && (
                      <span className="rounded-full border border-black/10 bg-white px-3 py-1 text-xs font-semibold text-ink-soft">
                        {course.programming_language}
                      </span>
                    )}
                  </div>

                  {/* Progress */}
                  <div className="mt-auto pt-6">
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-semibold text-ink-muted">
                        {completed} / {total || '—'} days completed
                      </span>
                      <span className="font-bold text-ink">{percent}%</span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-surface">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-coral to-amber-400 transition-[width] duration-1000 ease-out"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleContinueLearning(course)}
                    className="group mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-bold text-white shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:scale-[1.02] hover:bg-coral active:translate-y-0 active:scale-[0.98]"
                  >
                    <Icon name="play" className="h-4 w-4" />
                    Resume Roadmap
                    <Icon name="arrowRight" className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};

export default Dashboard;