import { useState, useCallback } from 'react';
import { startGame, submitAnswer, submitFeedback } from '../utils/api';

const INITIAL_STATE = {
  phase: 'idle', // idle | questioning | guessing | ended
  sessionId: null,
  question: null,
  questionNumber: 0,
  maxQuestions: 12,
  candidatesLeft: 350,
  confidence: 0,
  topCandidates: [],
  progressPercent: 0,
  guess: null,
  questionsAsked: 0,
  error: null,
  loading: false,
  stats: null,
};

export const useGame = () => {
  const [game, setGame] = useState(INITIAL_STATE);

  const update = (partial) => setGame(prev => ({ ...prev, ...partial }));

  const handleStart = useCallback(async () => {
    update({ loading: true, error: null });
    try {
      const data = await startGame();
      update({
        loading: false,
        phase: 'questioning',
        sessionId: data.sessionId,
        question: data.question,
        questionNumber: data.questionNumber,
        maxQuestions: data.maxQuestions,
        candidatesLeft: data.candidatesLeft,
        confidence: 0,
        topCandidates: [],
        progressPercent: 0,
        guess: null,
        questionsAsked: 0,
      });
    } catch (e) {
      update({ loading: false, error: e.message });
    }
  }, []);

  const handleAnswer = useCallback(async (answer) => {
    if (!game.sessionId || game.loading) return;
    update({ loading: true, error: null });
    try {
      const data = await submitAnswer(game.sessionId, answer);
      if (data.phase === 'questioning') {
        update({
          loading: false,
          phase: 'questioning',
          question: data.question,
          questionNumber: data.questionNumber,
          candidatesLeft: data.candidatesLeft,
          confidence: data.confidence,
          topCandidates: data.topCandidates || [],
          progressPercent: data.progressPercent || 0,
          questionsAsked: data.questionsAsked,
        });
      } else if (data.phase === 'guessing') {
        update({
          loading: false,
          phase: 'guessing',
          guess: data.guess,
          questionsAsked: data.questionsAsked,
          confidence: data.confidence,
        });
      }
    } catch (e) {
      update({ loading: false, error: e.message });
    }
  }, [game.sessionId, game.loading]);

  const handleFeedback = useCallback(async (correct, correctPlayer = null) => {
    if (!game.sessionId) return;
    update({ loading: true });
    try {
      const data = await submitFeedback(game.sessionId, correct, correctPlayer);
      update({
        loading: false,
        phase: 'ended',
        stats: data.stats,
      });
    } catch (e) {
      update({ loading: false, error: e.message });
    }
  }, [game.sessionId]);

  const handleReset = useCallback(() => {
    setGame(INITIAL_STATE);
  }, []);

  return {
    game,
    handleStart,
    handleAnswer,
    handleFeedback,
    handleReset,
  };
};
