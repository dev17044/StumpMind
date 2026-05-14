/**
 * server.js
 * ─────────────────────────────────────────────────────────────────────────────
 * IPL Akinator Backend — Entry Point
 *
 * Starts the Express server, applies middleware and routes.
 *
 * To run:
 *   cp .env.example .env
 *   # Add your GEMINI_API_KEY (free at aistudio.google.com)
 *   npm install
 *   npm start           # production
 *   npm run dev         # development with auto-reload
 */

'use strict';

require('dotenv').config();

const express = require('express');
const path    = require('path');

const { applyMiddleware, applyErrorHandler } = require('./middleware');
const gameRoutes                              = require('./routes/game');
const { getProviderInfo }                     = require('./utils/llmProvider');
const { getDatabaseStats }                    = require('./utils/playerDb');

const app  = express();
const PORT = parseInt(process.env.PORT || '3000', 10);

// ── Apply middleware ──────────────────────────────────────────────────────────
applyMiddleware(app);

// ── Mount routes ──────────────────────────────────────────────────────────────
app.use('/api', gameRoutes);

// ── Root route ────────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    name:        'IPL Akinator Backend',
    version:     '1.0.0',
    description: 'AI-powered IPL player guessing game using Bayesian reasoning + LLM',
    endpoints: {
      'POST /api/game/start':           'Start a new game session',
      'POST /api/game/answer':          'Submit answer to current question',
      'POST /api/game/feedback':        'Submit feedback on final guess',
      'GET  /api/game/status/:id':      'Get current game state',
      'GET  /api/health':               'Server health check',
      'GET  /api/stats':                'Learning and server statistics',
      'GET  /api/players/search?q=':   'Search player by name',
    },
    docs: 'See README.md for full API documentation',
  });
});

// ── Error handler (must be last) ──────────────────────────────────────────────
applyErrorHandler(app);

// ── Start server ──────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  const llm = getProviderInfo();
  const db  = getDatabaseStats();

  console.log('');
  console.log('╔══════════════════════════════════════════════════╗');
  console.log('║          IPL AKINATOR BACKEND  v1.0.0            ║');
  console.log('╚══════════════════════════════════════════════════╝');
  console.log('');
  console.log(`🚀  Server running at  http://localhost:${PORT}`);
  console.log(`🏏  Player database    ${db.total > 0 ? `${db.total} players loaded ✅` : '⚠️  No players — add ipl_players_new.json to data/'}`);
  console.log(`🤖  LLM provider       ${llm.label}`);
  console.log(`🔑  API key            ${llm.hasKey ? '✅  Configured' : '❌  MISSING — set in .env'}`);
  console.log('');

  if (!llm.hasKey) {
    console.warn(`⚠️  WARNING: No API key for "${llm.provider}". Questions will fall back to static questions.`);
    console.warn(`   Set ${llm.provider.toUpperCase()}_API_KEY in your .env file.`);
    console.warn('   Free options:');
    console.warn('   → Google Gemini:  https://aistudio.google.com (1500 req/day FREE)');
    console.warn('   → Groq:           https://console.groq.com    (14400 req/day FREE)');
    console.warn('');
  }
});

module.exports = app; // For testing
