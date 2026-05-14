/**
 * questionGenerator.js — REBUILT (drop-in replacement)
 *
 * ═══════════════════════════════════════════════════════════════
 * ARCHITECTURE FIX
 * ─────────────────────────────────────────────────────────────
 * BEFORE (broken):
 *   LLM picks WHAT attribute to ask → LLM ignores computed bestFilters
 *   → Wrong/suboptimal questions, duplicates, filter mismatches
 *
 * AFTER (correct):
 *   1. bayesianEngine.computeBestFilters() picks the OPTIMAL filter
 *      (mathematically: max expected information gain)
 *   2. LLM ONLY phrases the pre-chosen filter as a natural question
 *   3. Return { question, filter } — filter is always correct + non-duplicate
 * ═══════════════════════════════════════════════════════════════
 */
'use strict';

const { chat }        = require('../utils/llmProvider');
const { parseFilter } = require('./bayesianEngine');

// ── Phrasing-only system prompt ───────────────────────────────────────────────
// The LLM receives a FIXED filter and must ONLY rephrase it naturally.
const PHRASING_SYSTEM = `You are the voice of an IPL Akinator game — a fun, friendly cricket quiz.
Your ONLY job is to rephrase a given data filter into a single, natural yes/no question.

RULES:
1. Output ONLY a JSON object: {"question": "..."}. No markdown, no explanation.
2. The question must be answerable with YES or NO.
3. Make it conversational and cricket-specific (under 20 words).
4. Do NOT add information beyond what the filter states.

FILTER → QUESTION EXAMPLES:
overseas=true              → "Is your player an overseas (non-Indian) cricketer?"
role=batsman               → "Is your player primarily a batsman?"
role=bowler                → "Is your player mainly a bowler?"
role=allrounder            → "Is your player an all-rounder?"
role=wicketkeeper          → "Does your player keep wickets?"
batting_style=Left-hand bat→ "Is your player a left-handed batsman?"
bowling_type=spin          → "Does your player bowl spin?"
bowling_type=pace          → "Is your player a pace bowler?"
current_status=active      → "Is your player still active in the IPL?"
ipl_captain=true           → "Has your player captained an IPL team?"
title_winner=true          → "Has your player won an IPL title?"
opener=true                → "Does your player open the batting?"
finisher=true              → "Is your player known as a finisher?"
death_over_specialist=true → "Does your player specialize in death over bowling?"
known_for_sixes=true       → "Is your player famous for hitting big sixes?"
total_matches>100          → "Has your player played more than 100 IPL matches?"
total_matches>150          → "Has your player played more than 150 IPL matches?"
total_runs>2000            → "Has your player scored more than 2000 IPL runs?"
total_runs>4000            → "Has your player crossed 4000 IPL runs?"
total_wickets>30           → "Has your player taken more than 30 IPL wickets?"
total_wickets>80           → "Has your player taken more than 80 IPL wickets?"
nationality=Australia      → "Is your player Australian?"
nationality=West Indies    → "Is your player from the West Indies?"
nationality=South Africa   → "Is your player South African?"
nationality=England        → "Is your player English?"
nationality=New Zealand    → "Is your player from New Zealand?"
nationality=Sri Lanka      → "Is your player Sri Lankan?"
nationality=Afghanistan    → "Is your player from Afghanistan?"
teams contains CSK         → "Has your player ever played for Chennai Super Kings?"
teams contains MI          → "Has your player ever played for Mumbai Indians?"
debut_season<=2010         → "Did your player debut in the IPL before 2011?"
debut_season>2015          → "Did your player debut in the IPL after 2015?"
player_of_match_count>5   → "Has your player won more than 5 Player of the Match awards?"`;

// ── Default phrasings (used if LLM fails) ────────────────────────────────────
const DEFAULT_PHRASINGS = {
  'overseas|equals|true':                        'Is your player an overseas (non-Indian) cricketer?',
  'role|equals|batsman':                         'Is your player primarily a batsman?',
  'role|equals|bowler':                          'Is your player mainly a bowler?',
  'role|equals|allrounder':                      'Is your player an all-rounder?',
  'role|equals|wicketkeeper':                    'Does your player keep wickets?',
  'batting_style|equals|Left-hand bat':          'Is your player a left-handed batsman?',
  'bowling_type|equals|spin':                    'Does your player bowl spin?',
  'bowling_type|equals|pace':                    'Is your player a pace bowler?',
  'current_status|equals|active':               'Is your player still active in the IPL?',
  'ipl_captain|equals|true':                    'Has your player ever captained an IPL team?',
  'title_winner|equals|true':                   'Has your player won an IPL title?',
  'opener|equals|true':                         'Does your player open the batting?',
  'finisher|equals|true':                       'Is your player known as a finisher?',
  'death_over_specialist|equals|true':          'Does your player specialize in death over bowling?',
  'powerplay_specialist|equals|true':           'Is your player a powerplay bowling specialist?',
  'known_for_sixes|equals|true':               'Is your player famous for hitting sixes?',
  'total_matches|gt|50':                        'Has your player played more than 50 IPL matches?',
  'total_matches|gt|100':                       'Has your player played more than 100 IPL matches?',
  'total_matches|gt|150':                       'Has your player played more than 150 IPL matches?',
  'total_runs|gt|500':                          'Has your player scored more than 500 IPL runs?',
  'total_runs|gt|2000':                         'Has your player scored more than 2000 IPL runs?',
  'total_runs|gt|4000':                         'Has your player crossed 4000 IPL runs?',
  'total_wickets|gt|30':                        'Has your player taken more than 30 IPL wickets?',
  'total_wickets|gt|80':                        'Has your player taken more than 80 IPL wickets?',
  'nationality|equals|Australia':               'Is your player Australian?',
  'nationality|equals|West Indies':             'Is your player from the West Indies?',
  'nationality|equals|South Africa':            'Is your player South African?',
  'nationality|equals|England':                 'Is your player English?',
  'nationality|equals|New Zealand':             'Is your player from New Zealand?',
  'nationality|equals|Sri Lanka':               'Is your player Sri Lankan?',
  'nationality|equals|Afghanistan':             'Is your player from Afghanistan?',
  'teams|contains|Chennai Super Kings':         'Has your player ever played for Chennai Super Kings?',
  'teams|contains|Mumbai Indians':              'Has your player ever played for Mumbai Indians?',
  'teams|contains|Royal Challengers Bangalore': 'Has your player played for Royal Challengers Bangalore?',
  'teams|contains|Kolkata Knight Riders':       'Has your player played for Kolkata Knight Riders?',
  'teams|contains|Sunrisers Hyderabad':         'Has your player played for Sunrisers Hyderabad?',
  'teams|contains|Rajasthan Royals':            'Has your player played for Rajasthan Royals?',
  'teams|contains|Delhi Daredevils':            'Has your player played for Delhi Capitals/Daredevils?',
  'teams|contains|Kings XI Punjab':             'Has your player played for Punjab Kings (Kings XI)?',
  'debut_season|lte|2010':                      'Did your player debut in the IPL before 2011?',
  'debut_season|gt|2015':                       'Did your player debut in the IPL after 2015?',
  'player_of_match_count|gt|5':               'Has your player won more than 5 Player of the Match awards?',
};

function filterKey(f) {
  return `${f.attribute}|${f.operator}|${f.value}`;
}

function buildFilterDescription(filter) {
  const { attribute, operator, value } = filter;
  const opMap = {
    equals: '=', not_equals: '!=', contains: 'contains',
    gt: '>', gte: '>=', lt: '<', lte: '<=',
  };
  return `${attribute} ${opMap[operator] || operator} ${value}`;
}

function buildBasicQuestion(filter) {
  const { attribute, operator, value } = filter;
  if (operator === 'equals' && value === true)  return `Does your player have ${attribute.replace(/_/g, ' ')}?`;
  if (operator === 'equals' && value === false) return `Does your player NOT have ${attribute.replace(/_/g, ' ')}?`;
  if (operator === 'equals')  return `Is your player's ${attribute.replace(/_/g, ' ')} "${value}"?`;
  if (operator === 'gt')      return `Does your player have more than ${value} ${attribute.replace(/_/g, ' ')}?`;
  if (operator === 'contains') return `Has your player played for ${value}?`;
  if (operator === 'lte')     return `Did your player start on or before ${value}?`;
  return `Does your player satisfy: ${attribute} ${operator} ${value}?`;
}

/**
 * Ask LLM to phrase a pre-chosen filter as a natural cricket question.
 * Falls back to DEFAULT_PHRASINGS → buildBasicQuestion if LLM fails.
 */
async function phraseFilter(filter, context = {}) {
  const key         = filterKey(filter);
  const filterDesc  = buildFilterDescription(filter);

  const userMsg = `Rephrase this cricket data filter as a natural yes/no question:
FILTER: ${filterDesc}
Context: ${context.candidatesLeft || '?'} candidates remain. Top candidate: ${context.top5Candidates?.[0]?.name || 'unknown'}.
Output ONLY: {"question": "..."}`;

  try {
    const raw     = await chat([{ role: 'user', content: userMsg }], PHRASING_SYSTEM);
    const cleaned = raw.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
    const match   = cleaned.match(/\{[\s\S]+?\}/);
    if (!match) throw new Error('No JSON');
    const obj = JSON.parse(match[0]);
    if (!obj.question || typeof obj.question !== 'string') throw new Error('Missing question');
    const question = obj.question.trim();
    console.log(`[Q-Gen] LLM phrased "${key}" → "${question}"`);
    return question;
  } catch (err) {
    console.warn(`[Q-Gen] LLM phrasing failed for "${key}": ${err.message}`);
    return DEFAULT_PHRASINGS[key] || buildBasicQuestion(filter);
  }
}

/**
 * ─────────────────────────────────────────────────────────────
 * Main export: generate the next question.
 *
 * NEW FLOW (vs old broken flow):
 *   1. llmContext.bestFilters already has top-N filters sorted by info gain
 *      (computed by bayesianEngine.buildLLMContext → computeBestFilters)
 *   2. Pick the top unused filter (guaranteed non-duplicate)
 *   3. LLM phrases it → natural question
 *   4. Return { question, filter } with the CORRECT, pre-validated filter
 *
 * OLD BROKEN FLOW was:
 *   - Build a 500-token prompt with ALL attributes, stages, rules
 *   - Ask LLM to CHOOSE the attribute and value from scratch
 *   - LLM often chose already-used attributes, wrong operators, hallucinated values
 *   - bestFilters computed by bayesianEngine was never actually used
 * ─────────────────────────────────────────────────────────────
 *
 * @param {Object} llmContext  - result of bayesianEngine.buildLLMContext(gameState)
 * @param {number} questionNumber
 * @returns {Promise<{ question: string, filter: Object }>}
 */
async function generateNextQuestion(llmContext, questionNumber) {
  const { bestFilters = [], usedFilters = [], top5Candidates = [] } = llmContext;

  // 1. Pick highest-gain unused filter
  const chosen = bestFilters.find(bf => !usedFilters.includes(filterKey(bf.filter)));

  if (chosen) {
    const { filter, gain, pYes, pNo } = chosen;
    const key = filterKey(filter);
    console.log(`[Q-Gen] Q${questionNumber}: best filter "${key}" (gain=${gain.toFixed(3)}, yes=${pYes}%, no=${pNo}%)`);

    const question = await phraseFilter(filter, llmContext);
    return { question, filter };
  }

  // 2. Fallback: scan DEFAULT_PHRASINGS for an unused filter
  const usedSet = new Set(usedFilters);
  for (const [key, defaultQ] of Object.entries(DEFAULT_PHRASINGS)) {
    if (!usedSet.has(key)) {
      const [attribute, operator, rawValue] = key.split('|');
      const value = rawValue === 'true'  ? true
                  : rawValue === 'false' ? false
                  : isNaN(Number(rawValue)) ? rawValue : Number(rawValue);
      const filter = { attribute, operator, value };
      console.warn(`[Q-Gen] Q${questionNumber}: no bestFilters left — fallback "${key}"`);
      // Still try to phrase it dynamically
      const question = await phraseFilter(filter, llmContext).catch(() => defaultQ);
      return { question, filter };
    }
  }

  // 3. Absolute last resort
  console.error('[Q-Gen] All filters exhausted — using hardcoded fallback');
  return {
    question: 'Is your player from India?',
    filter:   { attribute: 'overseas', operator: 'equals', value: false },
  };
}

/**
 * Build the final guess message (unchanged from original — works fine).
 */
function buildFinalGuessMessage(topCandidate, reason) {
  const { player, probability } = topCandidate;
  const name = player.full_name || player.name;
  let msg = `I think you're thinking of **${name}**`;
  if (player.role)        msg += `, the ${player.role}`;
  if (player.nationality) msg += ` from ${player.nationality}`;
  if (player.current_team && player.current_team !== 'unknown') {
    msg += `, who plays for ${player.current_team}`;
  }
  msg += '!';
  if      (probability >= 90) msg += " I'm very confident!";
  else if (probability >= 70) msg += ` I'm ${probability}% confident.`;
  else                        msg += ` This is my best guess (${probability}% confidence).`;
  return msg;
}

module.exports = { generateNextQuestion, buildFinalGuessMessage, phraseFilter };
