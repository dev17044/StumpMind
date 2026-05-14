/**
 * gameController.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Orchestrates the full game loop:
 *   1. Start game → create session, generate first question
 *   2. Answer question → update Bayesian scores, check confidence, next question
 *   3. Make guess → return final prediction
 *   4. Receive feedback → log lesson, optionally restart
 *
 * This is the central module that all route handlers call.
 */

'use strict';

require('dotenv').config();

const { createGameState, updateScores, registerFilter, getTopCandidates,
        getConfidence, shouldMakeGuess, buildLLMContext } = require('./bayesianEngine');
const { generateNextQuestion, buildFinalGuessMessage }    = require('./questionGenerator');
const { createSession, getSession, updateSession,
        deleteSession, addFeedback }                      = require('./sessionManager');
const { recordWrongGuess, getRelevantLessons }            = require('./learningEngine');
const { getPlayerByName, buildPlayerSummary }             = require('../utils/playerDb');

const CONFIDENCE_THRESHOLD = parseInt(process.env.CONFIDENCE_THRESHOLD || '80', 10);
const MAX_QUESTIONS        = parseInt(process.env.MAX_QUESTIONS || '12', 10);

// ── START GAME ────────────────────────────────────────────────────────────────

/**
 * Start a new game session.
 * @returns {Promise<Object>} API response
 */
async function startGame() {
  const gameState = createGameState();

  if (gameState.candidates.length === 0) {
    return {
      success: false,
      error:   'Player database is empty. Please load ipl_players_new.json into data/ directory.',
    };
  }

  // Generate the very first question
  const llmContext    = buildLLMContext(gameState);
  const firstQuestion = await generateNextQuestion(llmContext, 1);

  // Register Q1's filter immediately so it is never repeated
  registerFilter(gameState, firstQuestion.filter);

  const session = createSession(gameState, firstQuestion);

  return {
    success:        true,
    sessionId:      session.id,
    questionNumber: 1,
    maxQuestions:   MAX_QUESTIONS,
    question:       firstQuestion.question,
    candidatesLeft: gameState.candidates.length,
    phase:          'questioning',
    message:        `Think of any IPL player. I'll try to guess in ${MAX_QUESTIONS} questions!`,
  };
}

// ── ANSWER QUESTION ───────────────────────────────────────────────────────────

/**
 * Process a user's answer and advance the game.
 * @param {string} sessionId
 * @param {string} answer   "yes" | "no" | "maybe" | "dont_know"
 * @returns {Promise<Object>} API response
 */
async function answerQuestion(sessionId, answer) {
  const session = getSession(sessionId);
  if (!session) {
    return { success: false, error: 'Session not found or expired. Start a new game.' };
  }

  if (session.phase !== 'questioning') {
    return { success: false, error: `Game is in "${session.phase}" phase, not "questioning".` };
  }

  const validAnswers = ['yes', 'no', 'maybe', 'dont_know'];
  const normAnswer   = answer?.toLowerCase()?.replace(/[\s-]/g, '_');
  if (!validAnswers.includes(normAnswer)) {
    return {
      success: false,
      error:   `Invalid answer. Use one of: ${validAnswers.join(', ')}`,
    };
  }

  // Apply answer to Bayesian engine
  const { nextQuestion } = session;
  updateScores(
    session.gameState,
    nextQuestion.filter,
    normAnswer,
    nextQuestion.question
  );

  const questionsAsked = session.gameState.totalAsked;
  const confidence     = getConfidence(session.gameState);
  const { shouldGuess, reason } = shouldMakeGuess(
    session.gameState,
    CONFIDENCE_THRESHOLD,
    MAX_QUESTIONS
  );

  // ── Make final guess? ────────────────────────────────────────────────────────
  if (shouldGuess) {
    const topCandidates = getTopCandidates(session.gameState, 3);
    if (topCandidates.length === 0) {
      return {
        success: false,
        error:   'Could not determine any candidate. Try again with a more common IPL player.',
      };
    }

    const top        = topCandidates[0];
    const guessText  = buildFinalGuessMessage(top, reason);

    updateSession(sessionId, {
      phase:      'guessing',
      finalGuess: {
        player:      top.player,
        probability: top.probability,
        guessText,
        reason,
        alternatives: topCandidates.slice(1).map(c => ({
          name:        c.player?.full_name || c.player?.name,
          probability: c.probability,
        })),
      },
    });

    return {
      success:        true,
      phase:          'guessing',
      sessionId,
      questionsAsked,
      confidence,
      guess: {
        playerName:   top.player?.full_name || top.player?.name,
        probability:  top.probability,
        message:      guessText,
        playerDetails: buildPlayerSummary(top.player),
        alternatives: topCandidates.slice(1).map(c => ({
          name:        c.player?.full_name || c.player?.name,
          probability: c.probability,
        })),
      },
      guessReason: reason,
    };
  }

  // ── Ask next question ────────────────────────────────────────────────────────
  const llmContext   = buildLLMContext(session.gameState);
  const nextQ        = await generateNextQuestion(llmContext, questionsAsked + 1);

  updateSession(sessionId, {
    nextQuestion: nextQ,
    gameState:    session.gameState,
  });

  const topCandidates = getTopCandidates(session.gameState, 3);

  return {
    success:         true,
    phase:           'questioning',
    sessionId,
    questionNumber:  questionsAsked + 1,
    maxQuestions:    MAX_QUESTIONS,
    question:        nextQ.question,
    questionsAsked,
    candidatesLeft:  session.gameState.candidates.length,
    confidence,
    // Hint for frontend (optional to show)
    topCandidates:   topCandidates.map(c => ({
      name:        c.player?.full_name || c.player?.name,
      probability: c.probability,
    })),
    progressPercent: Math.round((1 - session.gameState.entropy / Math.log2(session.gameState.candidates.length + 1)) * 100),
  };
}

// ── FEEDBACK ─────────────────────────────────────────────────────────────────

/**
 * Process user feedback after a guess.
 * @param {string} sessionId
 * @param {boolean} correct          - was the guess correct?
 * @param {string|null} correctPlayer - if wrong, what was the correct player?
 * @returns {Promise<Object>}
 */
async function submitFeedback(sessionId, correct, correctPlayer = null) {
  const session = getSession(sessionId);
  if (!session) {
    return { success: false, error: 'Session not found.' };
  }

  if (session.phase !== 'guessing') {
    return { success: false, error: 'No guess has been made yet.' };
  }

  const guessedName = session.finalGuess?.player?.full_name || session.finalGuess?.player?.name;

  if (correct) {
    // ✅ Correct guess
    updateSession(sessionId, { phase: 'ended' });
    return {
      success: true,
      result:  'correct',
      message: `🎉 I got it right! ${guessedName} in ${session.gameState.totalAsked} questions.`,
      stats: {
        questionsAsked: session.gameState.totalAsked,
        finalConfidence: session.finalGuess?.probability,
        playerDetails:   buildPlayerSummary(session.finalGuess?.player),
      },
    };
  } else {
    // ❌ Wrong guess — trigger learning
    if (!correctPlayer) {
      return {
        success: false,
        error:   'Please provide the correct player name so I can learn from this.',
      };
    }

    // Record lesson for future improvement
    const lesson = recordWrongGuess(
      guessedName,
      correctPlayer,
      session.gameState.history,
      getTopCandidates(session.gameState, 5)
    );

    addFeedback(sessionId, guessedName, correctPlayer);
    updateSession(sessionId, { phase: 'ended' });

    // Check if correct player is in DB
    const correctPlayerData = getPlayerByName(correctPlayer);

    return {
      success: true,
      result:  'wrong',
      message: `I was wrong! I guessed ${guessedName} but you meant ${correctPlayer}. I've learned from this for next time!`,
      lesson: {
        id:        lesson.id,
        learnedAt: lesson.timestamp,
      },
      correctPlayerFound: !!correctPlayerData,
      correctPlayerDetails: correctPlayerData ? buildPlayerSummary(correctPlayerData) : null,
    };
  }
}

// ── GET STATUS ────────────────────────────────────────────────────────────────

/**
 * Get current game status (useful for debugging / frontend state sync).
 * @param {string} sessionId
 * @returns {Object}
 */
function getGameStatus(sessionId) {
  const session = getSession(sessionId);
  if (!session) {
    return { success: false, error: 'Session not found.' };
  }

  const topCandidates = getTopCandidates(session.gameState, 5);

  return {
    success: true,
    sessionId,
    phase:          session.phase,
    questionsAsked: session.gameState.totalAsked,
    maxQuestions:   MAX_QUESTIONS,
    candidatesLeft: session.gameState.candidates.length,
    confidence:     getConfidence(session.gameState),
    entropy:        Math.round(session.gameState.entropy * 100) / 100,
    topCandidates:  topCandidates.map(c => ({
      name:        c.player?.full_name || c.player?.name,
      probability: c.probability,
    })),
    currentQuestion: session.phase === 'questioning' ? session.nextQuestion?.question : null,
    finalGuess:      session.phase === 'guessing' ? {
      playerName:  session.finalGuess?.player?.full_name || session.finalGuess?.player?.name,
      probability: session.finalGuess?.probability,
    } : null,
    history: session.gameState.history.map(h => ({
      question: h.question,
      answer:   h.answer,
    })),
  };
}

module.exports = { startGame, answerQuestion, submitFeedback, getGameStatus };
