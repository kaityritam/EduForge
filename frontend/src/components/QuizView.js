import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Button, Radio, RadioGroup, FormControlLabel,
  CircularProgress, Alert, Divider, Paper, Chip
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import api from '../utils/api';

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
      <Box sx={{ textAlign: 'center', py: 5 }}>
        <CircularProgress />
        <Typography sx={{ mt: 2 }} color="text.secondary">
          Generating AI quiz questions...
        </Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ py: 2 }}>
        <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
        <Button variant="outlined" onClick={onClose}>Close</Button>
      </Box>
    );
  }

  if (result) {
    return (
      <Box>
        <Paper
          sx={{
            p: 3,
            mb: 3,
            textAlign: 'center',
            bgcolor: result.passed ? '#e8f5e9' : '#fff3e0',
          }}
        >
          <Typography
            variant="h4"
            sx={{ fontWeight: 'bold', color: result.passed ? '#2e7d32' : '#e65100' }}
          >
            Score: {result.score}% ({result.correct}/{result.total})
          </Typography>
          <Typography variant="body1" sx={{ mt: 1 }}>
            {result.passed
              ? 'Passed! This day has been automatically marked as completed.'
              : 'Score 60% or higher to complete this day.'}
          </Typography>
        </Paper>

        {result.details.map((d, i) => (
          <Paper key={i} variant="outlined" sx={{ p: 2, mb: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
              {d.is_correct ? (
                <CheckCircleIcon color="success" fontSize="small" />
              ) : (
                <CancelIcon color="error" fontSize="small" />
              )}
              <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                {i + 1}. {d.question}
              </Typography>
            </Box>
            <Typography variant="body2">
              Your answer: <strong>{d.your_answer}</strong>
            </Typography>
            {!d.is_correct && (
              <Typography variant="body2" color="success.main">
                Correct answer: <strong>{d.correct_answer}</strong>
              </Typography>
            )}
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1, fontStyle: 'italic' }}>
              {d.explanation}
            </Typography>
          </Paper>
        ))}

        <Button fullWidth variant="contained" onClick={onClose} sx={{ mt: 1, bgcolor: '#1a237e' }}>
          Done
        </Button>
      </Box>
    );
  }

  const allAnswered = answers.length > 0 && !answers.includes(-1);

  return (
    <Box>
      {topic && (
        <Chip label={topic} color="primary" size="small" sx={{ mb: 2 }} />
      )}
      {quiz?.map((q, qi) => (
        <Box key={qi} sx={{ mb: 3 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1 }}>
            {qi + 1}. {q.question}
          </Typography>
          <RadioGroup
            value={answers[qi]}
            onChange={(e) => {
              const next = [...answers];
              next[qi] = parseInt(e.target.value, 10);
              setAnswers(next);
            }}
          >
            {q.options.map((opt, oi) => (
              <FormControlLabel
                key={oi}
                value={oi}
                control={<Radio size="small" />}
                label={opt}
              />
            ))}
          </RadioGroup>
          {qi < quiz.length - 1 && <Divider sx={{ mt: 2 }} />}
        </Box>
      ))}

      <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
        <Button
          fullWidth
          variant="contained"
          disabled={!allAnswered || submitting || !attemptId}
          onClick={handleSubmit}
          sx={{ bgcolor: '#1a237e' }}
        >
          {submitting ? 'Grading...' : 'Submit Quiz'}
        </Button>
        <Button variant="outlined" onClick={onClose} disabled={submitting}>
          Cancel
        </Button>
      </Box>
    </Box>
  );
}