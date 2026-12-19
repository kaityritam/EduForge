import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../utils/api';
import QuizView from '../components/QuizView';
import {
  Icon, Alert, BackBar, FullPageSpinner, Modal, PulseDot, ProgressRing,
  BTN_SECONDARY, BTN_DARK, CARD,
} from './ui';

const RoadmapView = () => {
  const { roadmapId } = useParams();
  const navigate = useNavigate();
  const [roadmap, setRoadmap] = useState(null);
  const [progress, setProgress] = useState(null);
  const [videosByDay, setVideosByDay] = useState({});
  const [selectedVideoByDay, setSelectedVideoByDay] = useState({});
  const [activeQuizDayId, setActiveQuizDayId] = useState(null);
  const [openDays, setOpenDays] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (roadmapId && roadmapId !== 'undefined') {
      fetchRoadmap();
    }
  }, [roadmapId]);

  const fetchRoadmap = async () => {
    try {
      const response = await api.get('/roadmap/my');
      const found = response.data.find(r => r.id === parseInt(roadmapId));

      if (found) {
        setRoadmap(found);
      } else {
        setError('Roadmap not found');
      }

      const [progressResponse, videosResponse] = await Promise.all([
        api.get(`/roadmap/${roadmapId}/progress`),
        api.get(`/roadmap/${roadmapId}/videos`).catch(() => ({ data: [] })),
      ]);

      setProgress(progressResponse.data);

      // Group cached videos by day_id
      const grouped = {};
      videosResponse.data.forEach(v => {
        if (!grouped[v.day_id]) grouped[v.day_id] = [];
        grouped[v.day_id].push(v);
      });
      setVideosByDay(grouped);
    } catch (err) {
      console.error('Roadmap fetch error:', err);
      setError('Failed to load roadmap');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleDay = async (dayId, currentStatus) => {
    try {
      await api.post('/roadmap/complete-day', {
        day_id: dayId,
        is_completed: !currentStatus
      });

      setRoadmap(prev => ({
        ...prev,
        days: prev.days.map(d =>
          d.id === dayId ? { ...d, is_completed: !currentStatus } : d
        )
      }));

      const progressResponse = await api.get(`/roadmap/${roadmapId}/progress`);
      setProgress(progressResponse.data);
    } catch (err) {
      console.error('Toggle error:', err);
    }
  };

  const toggleOpen = (dayId) =>
    setOpenDays(prev => ({ ...prev, [dayId]: !prev[dayId] }));

  if (loading) {
    return <FullPageSpinner label="Loading your roadmap..." />;
  }

  if (error && !roadmap) {
    return (
      <div className="min-h-screen bg-surface">
        <div className="mx-auto max-w-2xl px-5 py-16">
          <Alert>{error}</Alert>
          <button type="button" onClick={() => navigate('/dashboard')} className={`${BTN_SECONDARY} mt-5`}>
            <Icon name="arrowLeft" className="h-4 w-4" />
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const weeks = roadmap?.days?.reduce((acc, day) => {
    const week = day.week_number;
    if (!acc[week]) acc[week] = [];
    acc[week].push(day);
    return acc;
  }, {}) || {};

  const percentage = progress?.progress_percentage || 0;

  return (
    <div className="min-h-screen bg-surface">
      <BackBar label="Back to Dashboard" onClick={() => navigate('/dashboard')} />

      <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        {/* Progress card */}
        <section className={`${CARD} animate-fade-up p-6 sm:p-8`}>
          <div className="grid items-center gap-8 md:grid-cols-12">
            <div className="md:col-span-8">
              <h1 className="font-display text-3xl font-extrabold tracking-tighter text-ink sm:text-4xl">
                Your Learning Roadmap
              </h1>
              <div className="mt-4 flex flex-wrap gap-2">
                {[
                  `${roadmap?.total_days} days`,
                  `${roadmap?.hours_per_day}h/day`,
                  `${roadmap?.days_per_week} days/week`,
                ].map((label) => (
                  <span
                    key={label}
                    className="rounded-full border border-black/[0.06] bg-surface px-4 py-2 text-sm font-bold text-ink-soft"
                  >
                    {label}
                  </span>
                ))}
              </div>
              <div className="mt-6">
                <div className="h-3 overflow-hidden rounded-full bg-surface">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-coral to-amber-400 transition-[width] duration-1000 ease-out"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-start gap-5 md:col-span-4 md:justify-end">
              <ProgressRing value={percentage} />
              <div>
                <p className="font-display text-2xl font-extrabold tracking-tight text-ink">
                  {progress?.completed_days || 0} / {progress?.total_days || 0}
                </p>
                <p className="text-sm font-semibold text-ink-muted">days completed</p>
              </div>
            </div>
          </div>
        </section>

        {/* Weeks */}
        <div className="mt-8 space-y-6">
          {Object.keys(weeks).sort((a, b) => a - b).map(weekNum => {
            const doneInWeek = weeks[weekNum].filter(d => d.is_completed).length;
            return (
              <section key={weekNum} className={`${CARD} p-5 sm:p-7`}>
                <div className="mb-5 flex flex-wrap items-center gap-3">
                  <span className="rounded-full bg-ink px-4 py-1.5 text-sm font-bold text-white">
                    Week {weekNum}
                  </span>
                  <h2 className="font-display text-xl font-extrabold tracking-tight text-ink">
                    {weeks[weekNum].length} days
                  </h2>
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                    {doneInWeek} completed
                  </span>
                </div>

                <div className="space-y-3">
                  {weeks[weekNum].map(day => {
                    const dayVideos = videosByDay[day.id] || [];
                    const activeYoutubeId = selectedVideoByDay[day.id] || day.video_youtube_id;
                    const isOpen = Boolean(openDays[day.id]);

                    return (
                      <div
                        key={day.id}
                        className={`overflow-hidden rounded-2xl border transition-all duration-300 ${
                          isOpen
                            ? 'border-black/10 bg-white shadow-lift'
                            : 'border-black/[0.06] bg-white hover:-translate-y-0.5 hover:shadow-card'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleOpen(day.id)}
                          aria-expanded={isOpen}
                          className="flex w-full items-center gap-4 p-4 text-left focus:outline-none focus-visible:ring-4 focus-visible:ring-coral/30 sm:p-5"
                        >
                          {day.is_completed ? (
                            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-emerald-500 text-white">
                              <Icon name="check" className="h-5 w-5" />
                            </span>
                          ) : (
                            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-slate-200 bg-white" />
                          )}

                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-bold text-ink">
                              Day {day.day_number}: {day.topic}
                            </span>
                            <span className="flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
                              <Icon name="clock" className="h-3.5 w-3.5" />
                              {day.estimated_minutes} minutes estimated
                            </span>
                          </span>

                          <span
                            className={`hidden items-center gap-2 rounded-full px-3 py-1 text-xs font-bold sm:inline-flex ${
                              day.is_completed
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-surface text-ink-muted'
                            }`}
                          >
                            {!day.is_completed && <PulseDot color="bg-slate-400" />}
                            {day.is_completed ? 'Completed' : 'Pending'}
                          </span>

                          <Icon
                            name="chevronDown"
                            className={`h-5 w-5 shrink-0 text-ink-muted transition-transform duration-300 ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>

                        {isOpen && (
                          <div className="animate-fade-up space-y-6 border-t border-black/[0.06] p-4 sm:p-6">
                            {day.subtopics && (
                              <div>
                                <h3 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-ink">
                                  <Icon name="book" className="h-4 w-4 text-electric" />
                                  Topics Covered
                                </h3>
                                <div className="flex flex-wrap gap-2">
                                  {JSON.parse(day.subtopics).map((sub, i) => (
                                    <span
                                      key={i}
                                      className="rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-semibold text-ink-soft transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card"
                                    >
                                      {sub}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}

                            {(activeYoutubeId || day.video_title) && (
                              <div>
                                <h3 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-ink">
                                  <Icon name="play" className="h-4 w-4 text-coral" />
                                  Recommended Video
                                </h3>
                                <p className="mb-3 text-sm text-ink-muted">
                                  {day.video_title} {day.video_duration_minutes ? `(${day.video_duration_minutes} min)` : ''}
                                </p>

                                {activeYoutubeId && (
                                  <div className="relative mb-3 aspect-video max-w-2xl overflow-hidden rounded-2xl border border-black/[0.06] bg-ink shadow-card">
                                    <iframe
                                      className="absolute inset-0 h-full w-full border-0"
                                      src={`https://www.youtube.com/embed/${activeYoutubeId}`}
                                      title={day.video_title || day.topic}
                                      allowFullScreen
                                    />
                                  </div>
                                )}

                                {dayVideos.length > 1 && (
                                  <div className="flex flex-wrap gap-2">
                                    {dayVideos.map((v, idx) => (
                                      <button
                                        key={v.youtube_id}
                                        type="button"
                                        aria-pressed={activeYoutubeId === v.youtube_id}
                                        onClick={() =>
                                          setSelectedVideoByDay(prev => ({ ...prev, [day.id]: v.youtube_id }))
                                        }
                                        className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all duration-200 hover:-translate-y-0.5 active:scale-95 ${
                                          activeYoutubeId === v.youtube_id
                                            ? 'border-ink bg-ink text-white shadow-card'
                                            : 'border-black/10 bg-white text-ink-soft hover:shadow-card'
                                        }`}
                                      >
                                        Video {idx + 1}: {v.channel || v.title.slice(0, 25)}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}

                            {day.practice_problems && (
                              <div>
                                <h3 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-ink">
                                  <Icon name="pencil" className="h-4 w-4 text-electric" />
                                  Practice Problems
                                </h3>
                                <div className="flex flex-wrap gap-2">
                                  {JSON.parse(day.practice_problems).map((prob, i) => (
                                    <span
                                      key={i}
                                      className="rounded-full border border-electric/20 bg-electric-soft px-3 py-1.5 text-xs font-bold text-electric transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card"
                                    >
                                      {prob}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}

                            {day.revision_topic && (
                              <div className="rounded-2xl border border-coral/20 bg-coral-soft p-4">
                                <h3 className="mb-1 flex items-center gap-2 text-sm font-bold text-ink">
                                  <Icon name="refresh" className="h-4 w-4 text-coral" />
                                  Revision
                                </h3>
                                <p className="text-sm text-ink-soft">{day.revision_topic}</p>
                              </div>
                            )}

                            <div className="grid gap-3 sm:grid-cols-2">
                              <button type="button" onClick={() => setActiveQuizDayId(day.id)} className={BTN_DARK}>
                                <Icon name="quiz" className="h-4 w-4" />
                                Take AI Quiz
                              </button>

                              <button
                                type="button"
                                onClick={() => handleToggleDay(day.id, day.is_completed)}
                                className={
                                  day.is_completed
                                    ? 'inline-flex items-center justify-center rounded-full border border-red-200 bg-white px-6 py-3 text-sm font-bold text-red-600 transition-all duration-300 hover:-translate-y-0.5 hover:scale-[1.02] hover:bg-red-50 active:scale-[0.98]'
                                    : 'inline-flex items-center justify-center gap-2 rounded-full bg-emerald-500 px-6 py-3 text-sm font-bold text-white shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:scale-[1.02] hover:bg-emerald-600 active:scale-[0.98]'
                                }
                              >
                                {!day.is_completed && <Icon name="check" className="h-4 w-4" />}
                                {day.is_completed ? 'Mark as Incomplete' : 'Mark as Completed'}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </main>

      {/* AI Quiz Modal */}
      <Modal
        open={Boolean(activeQuizDayId)}
        onClose={() => setActiveQuizDayId(null)}
        title="Daily Concept Quiz"
        maxWidth="max-w-3xl"
      >
        {activeQuizDayId && (
          <QuizView
            roadmapDayId={activeQuizDayId}
            onClose={() => setActiveQuizDayId(null)}
            onQuizComplete={fetchRoadmap}
          />
        )}
      </Modal>
    </div>
  );
};

export default RoadmapView;