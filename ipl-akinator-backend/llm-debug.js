/**
 * llm-debug.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Standalone LLM test — run from project root:
 *   node llm-debug.js
 *
 * Tests every layer independently so you can see exactly where it breaks:
 *   1. Raw env var reading
 *   2. Raw HTTP call to Groq/Gemini
 *   3. Question generator output (raw LLM text)
 *   4. JSON parsing of that output
 *   5. Filter validation
 *   6. Full generateNextQuestion() as the game would call it
 */

'use strict';

require('dotenv').config();

// ── ANSI colours ──────────────────────────────────────────────────────────────
const G = s => `\x1b[32m${s}\x1b[0m`;  // green
const R = s => `\x1b[31m${s}\x1b[0m`;  // red
const Y = s => `\x1b[33m${s}\x1b[0m`;  // yellow
const C = s => `\x1b[36m${s}\x1b[0m`;  // cyan
const B = s => `\x1b[1m${s}\x1b[0m`;   // bold

function pass(msg)  { console.log(G('✅ PASS') + ' ' + msg); }
function fail(msg)  { console.log(R('❌ FAIL') + ' ' + msg); }
function warn(msg)  { console.log(Y('⚠️  WARN') + ' ' + msg); }
function info(msg)  { console.log(C('ℹ️  INFO') + ' ' + msg); }
function label(msg) { console.log('\n' + B('── ' + msg + ' ' + '─'.repeat(Math.max(0, 50 - msg.length)))); }
function box(title, content) {
  console.log(Y('┌─ ' + title));
  String(content).split('\n').forEach(l => console.log(Y('│ ') + l));
  console.log(Y('└' + '─'.repeat(50)));
}

async function run() {
  console.log(B('\n╔══════════════════════════════════════════════════╗'));
  console.log(B(  '║        IPL AKINATOR — LLM DEBUG TOOL            ║'));
  console.log(B(  '╚══════════════════════════════════════════════════╝\n'));

  // ══════════════════════════════════════════════════════════════════════════
  // TEST 1: Environment variables
  // ══════════════════════════════════════════════════════════════════════════
  label('Test 1: Environment Variables');

  const provider = process.env.LLM_PROVIDER;
  const groqKey  = process.env.GROQ_API_KEY;
  const gemKey   = process.env.GEMINI_API_KEY;

  info(`LLM_PROVIDER    = "${provider || '(not set)'}"`);
  info(`GROQ_API_KEY    = ${groqKey  ? '"' + groqKey.slice(0,8)  + '…" (' + groqKey.length  + ' chars)' : R('(not set!)')}`);
  info(`GEMINI_API_KEY  = ${gemKey   ? '"' + gemKey.slice(0,8)   + '…" (' + gemKey.length   + ' chars)' : Y('(not set)')}`);

  if (!provider) {
    warn('LLM_PROVIDER not set — defaulting to "gemini"');
  }

  const activeProvider = (provider || 'gemini').toLowerCase();
  const activeKey = activeProvider === 'groq' ? groqKey : activeProvider === 'gemini' ? gemKey : process.env.ANTHROPIC_API_KEY;

  if (!activeKey) {
    fail(`No API key found for provider "${activeProvider}". Check your .env file.`);
    console.log(R('\n  Cannot continue without API key. Aborting.\n'));
    process.exit(1);
  } else {
    pass(`API key loaded for "${activeProvider}"`);
  }

  // ══════════════════════════════════════════════════════════════════════════
  // TEST 2: Raw HTTP call to the LLM API
  // ══════════════════════════════════════════════════════════════════════════
  label('Test 2: Raw HTTP Call to LLM API');

  const ENDPOINTS = {
    groq:   { url: 'https://api.groq.com/openai/v1/chat/completions',                        model: 'llama-3.3-70b-versatile' },
    gemini: { url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', model: 'gemini-2.0-flash' },
  };

  const ep = ENDPOINTS[activeProvider];
  if (!ep) {
    warn(`Provider "${activeProvider}" raw test not implemented here — skipping raw HTTP test`);
  } else {
    info(`Hitting: POST ${ep.url}`);
    info(`Model:   ${ep.model}`);

    const t0 = Date.now();
    let rawRes, rawText, rawData;
    try {
      rawRes = await fetch(ep.url, {
        method: 'POST',
        headers: {
          'Content-Type':  'application/json',
          'Authorization': `Bearer ${activeKey}`,
        },
        body: JSON.stringify({
          model:      ep.model,
          max_tokens: 50,
          messages: [
            { role: 'system', content: 'Reply with only: HELLO_WORLD' },
            { role: 'user',   content: 'Say the magic word.' },
          ],
        }),
      });

      rawText = await rawRes.text();
      const ms = Date.now() - t0;

      info(`HTTP status: ${rawRes.status} (${ms}ms)`);

      if (!rawRes.ok) {
        fail(`HTTP ${rawRes.status} error from ${activeProvider}`);
        box('Raw error response', rawText);
        console.log(R('\n  API call failed. Check your key and provider config.\n'));
        process.exit(1);
      }

      rawData = JSON.parse(rawText);
      const reply = rawData.choices?.[0]?.message?.content?.trim();
      info(`LLM replied: "${reply}"`);
      pass(`Raw HTTP call succeeded in ${ms}ms`);

    } catch (e) {
      fail(`Network/parse error: ${e.message}`);
      if (rawText) box('Raw response', rawText);
      process.exit(1);
    }
  }

  // ══════════════════════════════════════════════════════════════════════════
  // TEST 3: llmProvider.chat() module
  // ══════════════════════════════════════════════════════════════════════════
  label('Test 3: llmProvider.chat() Module');

  // Re-require AFTER dotenv loaded (this catches the module-load-time bug)
  const { chat, getProviderInfo } = require('./src/utils/llmProvider');
  const pInfo = getProviderInfo();

  info(`Provider info: ${JSON.stringify(pInfo)}`);

  if (!pInfo.hasKey) {
    fail('llmProvider reports hasKey=false even though key exists in env!');
    warn('This means the module was loaded BEFORE dotenv ran — classic Node.js module cache bug.');
    warn('Fix: ensure require("dotenv").config() runs before any other require() in server.js');
  } else {
    pass('llmProvider.hasKey = true');
  }

  const t1 = Date.now();
  let chatReply;
  try {
    chatReply = await chat(
      [{ role: 'user', content: 'Reply with only the word: WORKING' }],
      'You are a test bot. Reply with exactly one word as instructed.'
    );
    info(`chat() replied: "${chatReply}" in ${Date.now() - t1}ms`);
    pass('llmProvider.chat() works');
  } catch (e) {
    fail(`llmProvider.chat() threw: ${e.message}`);
    process.exit(1);
  }

  // ══════════════════════════════════════════════════════════════════════════
  // TEST 4: Raw question generation prompt — see exactly what LLM outputs
  // ══════════════════════════════════════════════════════════════════════════
  label('Test 4: Raw Question Generation Prompt');

  const SYSTEM = `You are the reasoning engine for an IPL Akinator game.
Generate the next yes/no question to identify a mystery IPL player.
Return ONLY a JSON object, no markdown, no extra text:
{"question": "...", "filter": {"attribute": "...", "operator": "equals", "value": ...}, "rationale": "..."}`;

  const USER = `CURRENT GAME STATE:
- Question number: 1 of 12
- Candidates remaining: 350
- Questions already asked: None

TOP 5 CANDIDATES:
1. V Kohli (0.29%) — batsman, India, Royal Challengers Bangalore
2. MS Dhoni (0.29%) — wicketkeeper, India, Chennai Super Kings
3. RG Sharma (0.29%) — batsman, India, Mumbai Indians
4. DA Warner (0.29%) — batsman, Australia, Sunrisers Hyderabad
5. AB de Villiers (0.29%) — wicketkeeper, South Africa, Royal Challengers Bangalore

USED FILTERS (DO NOT REPEAT): None

Generate the SINGLE BEST next question as JSON:`;

  info('Sending question-gen prompt to LLM...');
  const t2 = Date.now();
  let rawLLMOutput;
  try {
    rawLLMOutput = await chat([{ role: 'user', content: USER }], SYSTEM);
    info(`LLM responded in ${Date.now() - t2}ms`);
    box('RAW LLM OUTPUT (exactly what we receive)', rawLLMOutput);
    pass('LLM returned a response');
  } catch (e) {
    fail(`LLM call failed: ${e.message}`);
    process.exit(1);
  }

  // ══════════════════════════════════════════════════════════════════════════
  // TEST 5: JSON parsing of LLM output
  // ══════════════════════════════════════════════════════════════════════════
  label('Test 5: JSON Parsing of LLM Output');

  let parsed;
  try {
    const cleaned = rawLLMOutput
      .replace(/```json\s*/gi, '')
      .replace(/```\s*/g, '')
      .trim();

    const jsonMatch = cleaned.match(/\{[\s\S]+\}/);
    if (!jsonMatch) throw new Error('No JSON object found in output');

    parsed = JSON.parse(jsonMatch[0]);
    box('Parsed JSON', JSON.stringify(parsed, null, 2));
    pass('JSON parsed successfully');
  } catch (e) {
    fail(`JSON parse failed: ${e.message}`);
    warn('The LLM is not returning valid JSON. Check the system prompt.');
    process.exit(1);
  }

  // ══════════════════════════════════════════════════════════════════════════
  // TEST 6: Filter validation
  // ══════════════════════════════════════════════════════════════════════════
  label('Test 6: Filter Validation');

  const { parseFilter } = require('./src/engine/bayesianEngine');

  if (!parsed.filter) {
    fail('Missing "filter" field in LLM output');
  } else {
    const filter = parseFilter(parsed.filter);
    if (!filter) {
      fail(`Invalid filter: ${JSON.stringify(parsed.filter)}`);
      warn('Either the attribute or operator is not in the allowed list.');
      warn('Allowed attributes: overseas, nationality, role, batting_style, bowling_type, etc.');
    } else {
      info(`Filter: ${filter.attribute} ${filter.operator} ${JSON.stringify(filter.value)}`);
      pass('Filter is valid');
    }
  }

  if (!parsed.question) {
    fail('Missing "question" field in LLM output');
  } else {
    info(`Question: "${parsed.question}"`);
    pass('Question field present');
  }

  // ══════════════════════════════════════════════════════════════════════════
  // TEST 7: Full generateNextQuestion() as the game calls it
  // ══════════════════════════════════════════════════════════════════════════
  label('Test 7: Full generateNextQuestion() — Game Flow Simulation');

  const { generateNextQuestion } = require('./src/engine/questionGenerator');
  const { createGameState, buildLLMContext } = require('./src/engine/bayesianEngine');

  const gs = createGameState();
  info(`Game state created: ${gs.candidates.length} candidates`);

  if (gs.candidates.length === 0) {
    warn('Player DB empty — skipping full flow test (put ipl_players_new.json in data/)');
  } else {
    const ctx = buildLLMContext(gs);
    info('LLM context built:');
    box('LLM Context', JSON.stringify(ctx, null, 2));

    info('Calling generateNextQuestion()...');
    const t3 = Date.now();
    try {
      const q = await generateNextQuestion(ctx, 1);
      info(`Returned in ${Date.now() - t3}ms`);
      box('Question result', JSON.stringify(q, null, 2));

      // Check if it's a fallback or real LLM question
      const FALLBACK_Q = 'Is your player from India (not an overseas player)?';
      if (q.question === FALLBACK_Q) {
        warn('This is the FALLBACK question — LLM output was rejected or failed!');
        warn('Check Test 5 and 6 above to see why the LLM output was rejected.');
      } else {
        pass(`LLM-generated question: "${q.question}"`);
      }
    } catch (e) {
      fail(`generateNextQuestion() threw: ${e.message}`);
    }
  }

  // ══════════════════════════════════════════════════════════════════════════
  // TEST 8: Multi-turn — ensure Q2 is different from Q1
  // ══════════════════════════════════════════════════════════════════════════
  label('Test 8: Multi-turn — Q2 Must Differ from Q1');

  if (gs.candidates.length === 0) {
    warn('Skipping — no player data');
  } else {
    const { updateScores } = require('./src/engine/bayesianEngine');
    const { generateNextQuestion: genQ } = require('./src/engine/questionGenerator');

    // Simulate Q1 answer
    updateScores(gs,
      { attribute: 'overseas', operator: 'equals', value: false },
      'yes',
      'Is your player from India?'
    );

    const ctx2 = buildLLMContext(gs);
    info(`After Q1: ${gs.candidates.length} candidates, usedFilters: ${JSON.stringify(gs.usedFilters)}`);
    info(`ctx2.usedFilters: ${JSON.stringify(ctx2.usedFilters)}`);

    const t4 = Date.now();
    try {
      const q2 = await genQ(ctx2, 2);
      info(`Q2 in ${Date.now() - t4}ms`);
      box('Q2 result', JSON.stringify(q2, null, 2));

      const filterKey = `${q2.filter.attribute}|${q2.filter.operator}|${q2.filter.value}`;
      if (gs.usedFilters.includes(filterKey)) {
        fail(`Q2 is a DUPLICATE filter: ${filterKey}`);
      } else {
        pass(`Q2 uses a fresh filter: ${filterKey}`);
        pass(`Q2 question: "${q2.question}"`);
      }
    } catch (e) {
      fail(`Q2 generation failed: ${e.message}`);
    }
  }

  // ══════════════════════════════════════════════════════════════════════════
  // SUMMARY
  // ══════════════════════════════════════════════════════════════════════════
  console.log('\n' + B('═'.repeat(52)));
  console.log(B('  DEBUG COMPLETE'));
  console.log(B('═'.repeat(52)));
  console.log('If all tests passed and Q1/Q2 are NOT the fallback question,');
  console.log('the LLM pipeline is working correctly.\n');
}

run().catch(err => {
  console.error(R('\n[CRASH] Unhandled error:'), err);
  process.exit(1);
});
