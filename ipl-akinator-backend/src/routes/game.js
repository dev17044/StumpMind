/**
 * routes/game.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Express router for all game endpoints.
 *
 * ENDPOINTS:
 *   POST /api/game/start          → Start a new game
 *   POST /api/game/answer         → Submit an answer
 *   POST /api/game/feedback       → Submit feedback on final guess
 *   GET  /api/game/status/:id     → Get current game state
 *   GET  /api/health              → Health check
 *   GET  /api/stats               → Learning + server stats
 *   GET  /api/players/search      → Search for a player by name
 */

'use strict';

const express = require('express');
const router  = express.Router();

const { startGame, answerQuestion,
        submitFeedback, getGameStatus }  = require('../engine/gameController');
const { getStats: getSessionStats }      = require('../engine/sessionManager');
const { getLearningStats }               = require('../engine/learningEngine');
const { getDatabaseStats, getPlayerByName,
        buildPlayerSummary }             = require('../utils/playerDb');
const { getProviderInfo }                = require('../utils/llmProvider');

// ── POST /api/game/start ─────────────────────────────────────────────────────
/**
 * Start a new Akinator game session.
 *
 * Request body: (none required)
 *
 * Response:
 * {
 *   success: true,
 *   sessionId: "uuid",
 *   questionNumber: 1,
 *   maxQuestions: 12,
 *   question: "Is your player from India?",
 *   candidatesLeft: 350,
 *   phase: "questioning",
 *   message: "Think of any IPL player..."
 * }
 */
router.post('/game/start', async (req, res) => {
  try {
    const result = await startGame();
    const status = result.success ? 200 : 503;
    res.status(status).json(result);
  } catch (err) {
    console.error('[POST /game/start]', err);
    res.status(500).json({
      success: false,
      error:   'Failed to start game. Check server logs.',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined,
    });
  }
});

// ── POST /api/game/answer ────────────────────────────────────────────────────
/**
 * Submit an answer to the current question.
 *
 * Request body:
 * {
 *   sessionId: "uuid",
 *   answer: "yes" | "no" | "maybe" | "dont_know"
 * }
 *
 * Response when still questioning:
 * {
 *   success: true,
 *   phase: "questioning",
 *   sessionId, questionNumber, question, candidatesLeft, confidence, ...
 * }
 *
 * Response when making final guess:
 * {
 *   success: true,
 *   phase: "guessing",
 *   sessionId, questionsAsked, confidence,
 *   guess: { playerName, probability, message, playerDetails, alternatives }
 * }
 */
router.post('/game/answer', async (req, res) => {
  try {
    const { sessionId, answer } = req.body;

    if (!sessionId) {
      return res.status(400).json({ success: false, error: 'sessionId is required' });
    }
    if (!answer) {
      return res.status(400).json({ success: false, error: 'answer is required' });
    }

    const result = await answerQuestion(sessionId, answer);
    const status = result.success ? 200 : (result.error?.includes('not found') ? 404 : 400);
    res.status(status).json(result);
  } catch (err) {
    console.error('[POST /game/answer]', err);
    res.status(500).json({
      success: false,
      error:   'Failed to process answer.',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined,
    });
  }
});

// ── POST /api/game/feedback ──────────────────────────────────────────────────
/**
 * Submit feedback after the final guess.
 *
 * Request body:
 * {
 *   sessionId: "uuid",
 *   correct: true | false,
 *   correctPlayer: "Virat Kohli"  // required if correct=false
 * }
 *
 * Response:
 * {
 *   success: true,
 *   result: "correct" | "wrong",
 *   message: "...",
 *   stats: { questionsAsked, finalConfidence, playerDetails }  // if correct
 *   lesson: { id, learnedAt }                                  // if wrong
 * }
 */
router.post('/game/feedback', async (req, res) => {
  try {
    const { sessionId, correct, correctPlayer } = req.body;

    if (!sessionId) {
      return res.status(400).json({ success: false, error: 'sessionId is required' });
    }
    if (correct === undefined || correct === null) {
      return res.status(400).json({ success: false, error: 'correct (boolean) is required' });
    }

    const result = await submitFeedback(sessionId, correct, correctPlayer);
    const status = result.success ? 200 : 400;
    res.status(status).json(result);
  } catch (err) {
    console.error('[POST /game/feedback]', err);
    res.status(500).json({
      success: false,
      error:   'Failed to submit feedback.',
    });
  }
});

// ── GET /api/game/status/:sessionId ─────────────────────────────────────────
/**
 * Get current game state (for state sync / debugging).
 */
router.get('/game/status/:sessionId', (req, res) => {
  try {
    const result = getGameStatus(req.params.sessionId);
    const status = result.success ? 200 : 404;
    res.status(status).json(result);
  } catch (err) {
    console.error('[GET /game/status]', err);
    res.status(500).json({ success: false, error: 'Failed to get game status.' });
  }
});

// ── GET /api/health ──────────────────────────────────────────────────────────
/**
 * Health check endpoint.
 */
router.get('/health', (req, res) => {
  const dbStats  = getDatabaseStats();
  const llmInfo  = getProviderInfo();
  const sessions = getSessionStats();

  res.json({
    status:    'ok',
    timestamp: new Date().toISOString(),
    database: {
      players:       dbStats.total,
      loaded:        dbStats.total > 0,
    },
    llm:      llmInfo,
    sessions,
    version: '1.0.0',
  });
});

// ── GET /api/stats ───────────────────────────────────────────────────────────
/**
 * Learning + DB stats (useful for dashboard).
 */
router.get('/stats', (req, res) => {
  try {
    const learning = getLearningStats();
    const sessions = getSessionStats();
    const db       = getDatabaseStats();

    res.json({
      success: true,
      learning,
      sessions,
      database: db,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to get stats.' });
  }
});

// ── GET /api/players/search?q=kohli ─────────────────────────────────────────
/**
 * Search for a player by name (useful for feedback autocomplete).
 */
router.get('/players/search', (req, res) => {
  const query = req.query.q;
  if (!query || query.trim().length < 2) {
    return res.status(400).json({ success: false, error: 'Query must be at least 2 characters.' });
  }

  const player = getPlayerByName(query.trim());
  if (!player) {
    return res.json({ success: true, found: false, player: null });
  }

  res.json({
    success: true,
    found:   true,
    player:  buildPlayerSummary(player),
  });
});

module.exports = router;
