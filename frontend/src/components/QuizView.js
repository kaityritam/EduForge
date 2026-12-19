import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { Icon, Alert, Spinner, BTN_PRIMARY, BTN_SECONDARY, BTN_DARK } from './ui';

export default function QuizView({ roadmapDayId, onClose, onQuizComplete }) {
  const [attemptId, setAttemptId] = useState(null);
  const [quiz, setQuiz] = useState(null);
  const [topic, setTopic] = useState('');
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    const loadQuiz = async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.post(`/quiz/generate/${roadmapDayId}`, null, {
          signal: controller.signal,
        });
        setAttemptId(data.attempt_id);
        setTopic(data.topic || '');
        setQuiz(data.questions || []);
        setAnswers(new Array((data.questions || []).length).fill(-1));
      } catch (err) {
        if (err.name !== 'CanceledError' && err.code !== 'ERR_CANCELED') {
          setError(err.response?.data?.detail || 'Failed to generate quiz. Try again.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadQuiz();
    return () => controller.abort();
  }, [roadmapDayId]);

  const handleSubmit = async () => {
    if (answers.includes(-1) || submitting || !attemptId) return;
    setSubmitting(true);
    setError('');
    try {
      const payload = {
        attempt_id: attemptId,
        roadmap_day_id: roadmapDayId,
        answers: answers.map((sel, i) => ({ question_index: i, selected_index: sel })),
      };
      const { data } = await api.post('/quiz/submit', payload);
      setResult(data);
      if (data.passed && onQuizComplete) {
        onQuizComplete();
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to submit quiz.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center py-14 text-center">
        <Spinner className="h-9 w-9" />
        <p className="mt-4 font-semibold text-ink-muted">Generating AI quiz questions...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-2">
        <Alert>{error}</Alert>
        <button type="button" onClick={onClose} className={`${BTN_SECONDARY} mt-4`}>
          Close
        </button>
      </div>
    );
  }

  if (result) {
    return (
      <div className="animate-pop-in">
        <div
          className={`rounded-3xl border p-6 text-center ${
            result.passed ? 'border-emerald-200 bg-emerald-50' : 'border-amber-200 bg-amber-50'
          }`}
        >
          <p
            className={`font-display text-4xl font-extrabold tracking-tighter ${
              result.passed ? 'text-emerald-700' : 'text-orange-700'
            }`}
          >
            Score: {result.score}% ({result.correct}/{result.total})
          </p>
          <p className="mt-2 font-semibold text-ink-soft">
            {result.passed
              ? 'Passed! This day has been automatically marked as completed.'
              : 'Score 60% or higher to complete this day.'}
          </p>
        </div>

        <div className="mt-5 space-y-3">
          {result.details.map((d, i) => (
            <div
              key={i}
              className={`rounded-2xl border p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card ${
                d.is_correct ? 'border-emerald-200 bg-white' : 'border-red-200 bg-white'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <Icon
                  name={d.is_correct ? 'checkCircle' : 'xCircle'}
                  className={`mt-0.5 h-5 w-5 shrink-0 ${d.is_correct ? 'text-emerald-600' : 'text-red-500'}`}
                />
                <p className="font-bold text-ink">
                  {i + 1}. {d.question}
                </p>
              </div>
              <p className="mt-2 pl-7 text-sm text-ink-soft">
                Your answer: <strong className="text-ink">{d.your_answer}</strong>
              </p>
              {!d.is_correct && (
                <p className="pl-7 text-sm text-emerald-700">
                  Correct answer: <strong>{d.correct_answer}</strong>
                </p>
              )}
              <p className="mt-2 pl-7 text-sm italic text-ink-muted">{d.explanation}</p>
            </div>
          ))}
        </div>

        <button type="button" onClick={onClose} className={`${BTN_DARK} mt-5 w-full`}>
          Done
        </button>
      </div>
    );
  }

  const allAnswered = answers.length > 0 && !answers.includes(-1);
  const answeredCount = answers.filter((a) => a !== -1).length;

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        {topic ? (
          <span className="rounded-full bg-electric-soft px-3 py-1.5 text-xs font-bold text-electric">
            {topic}
          </span>
        ) : (
          <span />
        )}
        <span className="text-xs font-bold text-ink-muted">
          {answeredCount} of {answers.length} answered
        </span>
      </div>

      <div className="mb-6 h-2 overflow-hidden rounded-full bg-surface" aria-hidden="true">
        <div
          className="h-full rounded-full bg-gradient-to-r from-coral to-amber-400 transition-[width] duration-500 ease-out"
          style={{ width: answers.length ? `${(answeredCount / answers.length) * 100}%` : '0%' }}
        />
      </div>

      <div className="space-y-7">
        {quiz?.map((q, qi) => (
          <fieldset key={qi}>
            <legend className="mb-3 font-display text-lg font-extrabold leading-snug tracking-tight text-ink">
              {qi + 1}. {q.question}
            </legend>
            <div className="space-y-2">
              {q.options.map((opt, oi) => {
                const selected = answers[qi] === oi;
                return (
                  <label
                    key={oi}
                    className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 transition-all duration-200 hover:-translate-y-0.5 focus-within:ring-4 focus-within:ring-coral/20 ${
                      selected
                        ? 'border-coral bg-coral-soft shadow-card'
                        : 'border-black/[0.08] bg-white hover:border-ink/25 hover:shadow-card'
                    }`}
                  >
                    <input
                      type="radio"
                      name={`question-${qi}`}
                      value={oi}
                      checked={selected}
                      onChange={(e) => {
                        const next = [...answers];
                        next[qi] = parseInt(e.target.value, 10);
                        setAnswers(next);
                      }}
                      className="sr-only"
                    />
                    <span
                      className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 transition-colors duration-200 ${
                        selected ? 'border-coral' : 'border-slate-300'
                      }`}
                    >
                      <span
                        className={`h-2.5 w-2.5 rounded-full bg-coral transition-transform duration-200 ${
                          selected ? 'scale-100' : 'scale-0'
                        }`}
                      />
                    </span>
                    <span className="text-sm font-semibold text-ink sm:text-base">{opt}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>

      <div className="mt-8 flex gap-3">
        <button
          type="button"
          disabled={!allAnswered || submitting || !attemptId}
          onClick={handleSubmit}
          className={`${BTN_PRIMARY} flex-1 !py-3`}
        >
          {submitting ? (
            <>
              <Spinner tone="border-white" />
              Grading...
            </>
          ) : (
            'Submit Quiz'
          )}
        </button>
        <button type="button" onClick={onClose} disabled={submitting} className={BTN_SECONDARY}>
          Cancel
        </button>
      </div>
    </div>
  );
}