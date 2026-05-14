/**
 * learningEngine.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Bonus requirement: learn from incorrect guesses.
 *
 * STRATEGY:
 * When the system guesses wrong and the user provides the correct player,
 * we:
 *   1. Log the session's question history and where the Bayesian engine went wrong
 *   2. Build a "lesson" that explains which questions SHOULD have been asked
 *   3. Store lessons and inject them into future question generation prompts
 *
 * STORAGE: File-based JSON (feedback.json) for simplicity.
 * Swap with Firestore/MongoDB in production for persistence + scale.
 *
 * HOW LESSONS IMPROVE FUTURE GAMES:
 * The lessonStore is injected into the question generation system prompt,
 * giving the LLM explicit examples of "when X and Y → ask about Z next".
 */

'use strict';

const fs   = require('fs');
const path = require('path');

const FEEDBACK_FILE = path.resolve('./data/feedback.json');

// In-memory lesson store (also persisted to feedback.json)
let lessonStore = [];

// Load existing lessons on startup
function loadLessons() {
  try {
    if (fs.existsSync(FEEDBACK_FILE)) {
      const raw = fs.readFileSync(FEEDBACK_FILE, 'utf8');
      lessonStore = JSON.parse(raw);
      console.log(`📚 Loaded ${lessonStore.length} learning lessons from feedback.json`);
    }
  } catch (err) {
    console.warn('Could not load feedback.json:', err.message);
    lessonStore = [];
  }
}

function saveLessons() {
  try {
    // Ensure data directory exists
    const dir = path.dirname(FEEDBACK_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(FEEDBACK_FILE, JSON.stringify(lessonStore, null, 2), 'utf8');
  } catch (err) {
    console.error('Could not save feedback.json:', err.message);
  }
}

/**
 * Record a wrong guess and generate a lesson from the game session.
 *
 * @param {string} guessedPlayer     - What the AI guessed
 * @param {string} correctPlayer     - What the user said it actually was
 * @param {Array}  questionHistory   - Array of {question, filter, answer} objects
 * @param {Object} finalScores       - Top candidates at time of wrong guess
 */
function recordWrongGuess(guessedPlayer, correctPlayer, questionHistory, finalScores) {
  // Find which questions got the correct player penalised unfairly
  const lesson = {
    id:              Date.now(),
    timestamp:       new Date().toISOString(),
    guessedPlayer,
    correctPlayer,
    questionCount:   questionHistory.length,
    // Which question-answers were misleading?
    criticalMistakes: identifyMistakes(questionHistory, correctPlayer),
    // Compact question history
    history:         questionHistory.map(h => ({
      q: h.question,
      a: h.answer,
    })),
  };

  lessonStore.push(lesson);

  // Keep only last 500 lessons
  if (lessonStore.length > 500) {
    lessonStore = lessonStore.slice(-500);
  }

  saveLessons();

  console.log(`📝 Recorded lesson: guessed ${guessedPlayer}, was ${correctPlayer}`);
  return lesson;
}

/**
 * Identify which answers likely caused the wrong guess.
 * These are answers where the correct player's attribute contradicted the answer.
 * (Simplified heuristic — would need live player data for full analysis)
 */
function identifyMistakes(history, correctPlayer) {
  // For now, just note which questions had "maybe" or "dont_know" answers
  // These are the ambiguous ones that should be re-asked differently
  return history
    .filter(h => h.answer === 'maybe' || h.answer === 'dont_know')
    .map(h => ({
      question:    h.question,
      answer:      h.answer,
      suggestion:  `Consider rephrasing: "${h.question}" was ambiguous`,
    }));
}

/**
 * Get lessons relevant to the current game context.
 * Used to inject into the LLM system prompt for better questions.
 *
 * @param {number} limit  - Max lessons to return
 * @returns {string}      - Formatted lessons for LLM injection
 */
function getRelevantLessons(limit = 5) {
  if (lessonStore.length === 0) return '';

  const recent = lessonStore.slice(-limit);

  const lines = recent.map(lesson =>
    `- When the AI guessed "${lesson.guessedPlayer}" but the answer was "${lesson.correctPlayer}" ` +
    `(after ${lesson.questionCount} questions), lesson: ` +
    (lesson.criticalMistakes.length > 0
      ? lesson.criticalMistakes.map(m => m.suggestion).join('; ')
      : 'Improve disambiguation between these two players')
  );

  return `\nLEARNED LESSONS FROM PAST GAMES:\n${lines.join('\n')}\n`;
}

/**
 * Get aggregate stats about wrong guesses.
 */
function getLearningStats() {
  const totalWrongGuesses = lessonStore.length;
  const avgQuestionsOnWrong = totalWrongGuesses > 0
    ? Math.round(lessonStore.reduce((s, l) => s + l.questionCount, 0) / totalWrongGuesses)
    : 0;

  const wrongGuessCounts = {};
  lessonStore.forEach(l => {
    wrongGuessCounts[l.guessedPlayer] = (wrongGuessCounts[l.guessedPlayer] || 0) + 1;
  });

  const mostConfused = Object.entries(wrongGuessCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([name, count]) => ({ name, wrongGuessCount: count }));

  return {
    totalLessons:        totalWrongGuesses,
    avgQuestionsOnWrong,
    mostConfusedPlayers: mostConfused,
  };
}

// Load on module init
loadLessons();

module.exports = {
  recordWrongGuess,
  getRelevantLessons,
  getLearningStats,
};
