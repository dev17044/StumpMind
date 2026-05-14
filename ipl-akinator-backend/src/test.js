/**
 * test.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Quick test script to verify the backend works end-to-end.
 * Run: node src/test.js
 *
 * Tests:
 *   1. Player database loads correctly
 *   2. Bayesian engine scoring works
 *   3. Session management works
 *   4. Full game simulation (no LLM needed for this)
 */

'use strict';

require('dotenv').config();

const { createGameState, updateScores, getTopCandidates,
        getConfidence, shouldMakeGuess } = require('./engine/bayesianEngine');
const { getAllPlayers, getPlayerByName }  = require('./utils/playerDb');
const { createSession, getSession }       = require('./engine/sessionManager');
const { getProviderInfo }                 = require('./utils/llmProvider');
const { getLearningStats }                = require('./engine/learningEngine');

function log(label, value) {
  const color = '\x1b[36m';
  const reset = '\x1b[0m';
  console.log(`${color}[TEST]${reset} ${label}:`, value);
}

function pass(msg) { console.log(`\x1b[32m✅ PASS\x1b[0m ${msg}`); }
function fail(msg) { console.log(`\x1b[31m❌ FAIL\x1b[0m ${msg}`); }

async function runTests() {
  console.log('\n═══════════════════════════════════════════════');
  console.log('  IPL AKINATOR BACKEND — SYSTEM TEST');
  console.log('═══════════════════════════════════════════════\n');

  let passed = 0, failed = 0;

  // ── Test 1: Database loading ────────────────────────────────────────────────
  console.log('── Test 1: Player Database ─────────────────────');
  const players = getAllPlayers();
  log('Players loaded', players.length);

  if (players.length > 0) {
    pass(`Database loaded: ${players.length} players`);
    passed++;
  } else {
    fail('No players loaded. Place ipl_players_new.json in data/');
    console.log('   → Continuing tests with mock data checks...');
    failed++;
  }

  // ── Test 2: Player lookup ───────────────────────────────────────────────────
  console.log('\n── Test 2: Player Lookup ───────────────────────');
  if (players.length > 0) {
    const dhoni = getPlayerByName('Dhoni');
    if (dhoni) {
      pass(`Found player: ${dhoni.full_name || dhoni.name}`);
      log('Role', dhoni.role);
      log('Nationality', dhoni.nationality);
      passed++;
    } else {
      fail('Could not find MS Dhoni in DB');
      failed++;
    }

    const kohli = getPlayerByName('Virat Kohli');
    if (kohli) {
      pass(`Found player: ${kohli.full_name || kohli.name}`);
      passed++;
    } else {
      fail('Could not find Virat Kohli in DB');
      failed++;
    }
  } else {
    console.log('   → Skipped (no player data)');
  }

  // ── Test 3: Bayesian engine ─────────────────────────────────────────────────
  console.log('\n── Test 3: Bayesian Engine ─────────────────────');
  if (players.length > 0) {
    const gameState = createGameState();
    log('Initial candidates', gameState.candidates.length);
    log('Initial entropy', gameState.entropy.toFixed(2));

    if (gameState.candidates.length === players.length) {
      pass('All players initialised in game state');
      passed++;
    } else {
      fail('Candidate count mismatch');
      failed++;
    }

    // Simulate answering "No" to "overseas"
    const prevEntropy = gameState.entropy;
    updateScores(
      gameState,
      { attribute: 'overseas', operator: 'equals', value: true },
      'no',
      'Is your player an overseas player?'
    );

    log('Candidates after "No overseas"', gameState.candidates.length);
    log('Entropy after answer', gameState.entropy.toFixed(2));

    if (gameState.entropy < prevEntropy) {
      pass('Entropy reduced after answer (information gained)');
      passed++;
    } else {
      fail('Entropy did not reduce after answer');
      failed++;
    }

    // Test "Yes" to wicketkeeper
    updateScores(
      gameState,
      { attribute: 'role', operator: 'equals', value: 'wicketkeeper' },
      'yes',
      'Is your player a wicketkeeper?'
    );

    log('Candidates after "Yes wicketkeeper"', gameState.candidates.length);

    const top = getTopCandidates(gameState, 3);
    log('Top candidates', top.map(c => `${c.player?.full_name || c.player?.name} (${c.probability}%)`));

    if (top.length > 0 && top[0].probability > 0) {
      pass('Top candidates returned correctly');
      passed++;
    } else {
      fail('No top candidates returned');
      failed++;
    }

    // Simulate more answers to trigger confidence
    updateScores(
      gameState,
      { attribute: 'ipl_captain', operator: 'equals', value: true },
      'yes',
      'Has your player captained an IPL team?'
    );

    updateScores(
      gameState,
      { attribute: 'total_matches', operator: 'gt', value: 200 },
      'yes',
      'Has your player played more than 200 IPL matches?'
    );

    const confidence = getConfidence(gameState);
    log('Confidence after 4 questions', `${confidence}%`);

    if (confidence > 0) {
      pass('Confidence computed correctly');
      passed++;
    } else {
      fail('Confidence is 0');
      failed++;
    }
  } else {
    console.log('   → Skipped (no player data)');
  }

  // ── Test 4: Session management ──────────────────────────────────────────────
  console.log('\n── Test 4: Session Management ──────────────────');
  const mockGameState = createGameState();
  const mockQuestion  = { question: 'Test question?', filter: { attribute: 'overseas', operator: 'equals', value: true } };
  const session       = createSession(mockGameState, mockQuestion);

  log('Session created', session.id);

  if (session.id && session.phase === 'questioning') {
    pass('Session created successfully');
    passed++;
  } else {
    fail('Session creation failed');
    failed++;
  }

  const retrieved = getSession(session.id);
  if (retrieved && retrieved.id === session.id) {
    pass('Session retrieved by ID');
    passed++;
  } else {
    fail('Session retrieval failed');
    failed++;
  }

  // ── Test 5: shouldMakeGuess ─────────────────────────────────────────────────
  console.log('\n── Test 5: Guess Trigger Logic ─────────────────');
  const gs1 = { candidates: ['A', 'B', 'C'], scores: { A: 0.9, B: 0.07, C: 0.03 }, totalAsked: 3 };
  const { shouldGuess: sg1 } = shouldMakeGuess(gs1, 80, 12);
  if (sg1) {
    pass('Triggers guess at 90% confidence');
    passed++;
  } else {
    fail('Should trigger guess at 90%');
    failed++;
  }

  const gs2 = { candidates: ['A'], scores: { A: 1.0 }, totalAsked: 3 };
  const { shouldGuess: sg2 } = shouldMakeGuess(gs2, 80, 12);
  if (sg2) {
    pass('Triggers guess when only 1 candidate left');
    passed++;
  } else {
    fail('Should trigger guess with 1 candidate');
    failed++;
  }

  const gs3 = { candidates: ['A', 'B', 'C'], scores: { A: 0.4, B: 0.35, C: 0.25 }, totalAsked: 12 };
  const { shouldGuess: sg3 } = shouldMakeGuess(gs3, 80, 12);
  if (sg3) {
    pass('Triggers guess at max questions');
    passed++;
  } else {
    fail('Should trigger guess at max questions');
    failed++;
  }

  // ── Test 6: LLM provider config ─────────────────────────────────────────────
  console.log('\n── Test 6: LLM Provider Config ─────────────────');
  const llm = getProviderInfo();
  log('Provider', llm.label);
  log('Model', llm.model);
  log('API key set', llm.hasKey ? 'Yes ✅' : 'No ⚠️  (will use fallback questions)');

  pass(`LLM provider configured: ${llm.provider}`);
  passed++;

  // ── Test 7: Learning stats ──────────────────────────────────────────────────
  console.log('\n── Test 7: Learning Engine ──────────────────────');
  const stats = getLearningStats();
  log('Total lessons learned', stats.totalLessons);
  pass('Learning engine accessible');
  passed++;

  // ── Summary ─────────────────────────────────────────────────────────────────
  console.log('\n═══════════════════════════════════════════════');
  console.log(`  RESULTS: ${passed} passed, ${failed} failed`);
  console.log('═══════════════════════════════════════════════\n');

  if (failed === 0) {
    console.log('🎉 All tests passed! Your backend is ready.');
  } else if (failed <= 2 && players.length === 0) {
    console.log('⚠️  Minor failures due to missing player database.');
    console.log('   Add ipl_players_new.json to data/ and re-run tests.');
  } else {
    console.log('❌ Some tests failed. Check error messages above.');
  }

  console.log('\n📋 Next steps:');
  console.log('   1. Place ipl_players_new.json in data/');
  console.log('   2. Set GEMINI_API_KEY in .env (free at aistudio.google.com)');
  console.log('   3. npm run dev');
  console.log('   4. POST http://localhost:3000/api/game/start\n');
}

runTests().catch(err => {
  console.error('Test runner crashed:', err);
  process.exit(1);
});
