/**
 * sessionManager.js
 * ─────────────────────────────────────────────────────────────────────────────
 * In-memory session store for game sessions.
 * Each session holds the full game state (Bayesian scores, history, etc.)
 *
 * In production, replace with Redis for multi-instance deployments.
 * For Firebase/Firestore integration, swap the Map with Firestore calls.
 *
 * SESSION STRUCTURE:
 * {
 *   id:          string (UUID)
 *   gameState:   Object (from bayesianEngine.createGameState)
 *   phase:       "questioning" | "guessing" | "ended"
 *   nextQuestion: { question, filter } | null
 *   finalGuess:  { player, probability, guessText } | null
 *   createdAt:   Date
 *   lastActive:  Date
 *   feedback:    Array<{ guessedPlayer, correctPlayer, timestamp }>
 * }
 */

'use strict';

const { v4: uuidv4 } = require('uuid');

const SESSION_TTL_MS = parseInt(process.env.SESSION_TTL_MS || '1800000', 10); // 30min default

// In-memory store: sessionId → session object
const sessions = new Map();

// ── Cleanup stale sessions every 10 minutes ───────────────────────────────────
setInterval(() => {
  const now = Date.now();
  let cleaned = 0;
  for (const [id, session] of sessions.entries()) {
    if (now - session.lastActive.getTime() > SESSION_TTL_MS) {
      sessions.delete(id);
      cleaned++;
    }
  }
  if (cleaned > 0) {
    console.log(`[Session GC] Removed ${cleaned} stale sessions. Active: ${sessions.size}`);
  }
}, 10 * 60 * 1000);

// ── CRUD operations ───────────────────────────────────────────────────────────

/**
 * Create a new session.
 * @param {Object} gameState
 * @param {Object} firstQuestion  { question, filter }
 * @returns {Object} session
 */
function createSession(gameState, firstQuestion) {
  const session = {
    id:           uuidv4(),
    gameState,
    phase:        'questioning',
    nextQuestion: firstQuestion,
    finalGuess:   null,
    createdAt:    new Date(),
    lastActive:   new Date(),
    feedback:     [],
  };

  sessions.set(session.id, session);
  return session;
}

/**
 * Get session by ID.
 * @param {string} id
 * @returns {Object|null}
 */
function getSession(id) {
  const session = sessions.get(id);
  if (!session) return null;

  // Update last active
  session.lastActive = new Date();
  return session;
}

/**
 * Update session (after each answer).
 * @param {string} id
 * @param {Partial<Object>} updates
 * @returns {Object|null}
 */
function updateSession(id, updates) {
  const session = sessions.get(id);
  if (!session) return null;

  Object.assign(session, updates, { lastActive: new Date() });
  return session;
}

/**
 * Delete session (game ended, cleanup).
 * @param {string} id
 */
function deleteSession(id) {
  sessions.delete(id);
}

/**
 * Append feedback to session (wrong guess learning).
 * @param {string} id
 * @param {string} guessedPlayer
 * @param {string} correctPlayer
 */
function addFeedback(id, guessedPlayer, correctPlayer) {
  const session = sessions.get(id);
  if (!session) return;

  session.feedback.push({
    guessedPlayer,
    correctPlayer,
    timestamp:      new Date(),
    questionHistory: session.gameState.history,
  });

  session.lastActive = new Date();
}

/**
 * Get active session count (for monitoring).
 */
function getStats() {
  return {
    activeSessions: sessions.size,
    uptime:         process.uptime(),
  };
}

module.exports = {
  createSession,
  getSession,
  updateSession,
  deleteSession,
  addFeedback,
  getStats,
};
