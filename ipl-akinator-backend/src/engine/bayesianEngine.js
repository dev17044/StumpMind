'use strict';

const { getAllPlayers } = require('../utils/playerDb');

const BOOST_YES           = 10.0;
const PENALTY_NO          = 0.02;
const BOOST_MAYBE         = 2.0;
const PENALTY_MAYBE       = 0.6;
const CANDIDATE_THRESHOLD = 0.0001;

const ALL_FILTERS = [
  { attribute: 'overseas',              operator: 'equals',   value: true           },
  { attribute: 'role',                  operator: 'equals',   value: 'batsman'      },
  { attribute: 'role',                  operator: 'equals',   value: 'bowler'       },
  { attribute: 'role',                  operator: 'equals',   value: 'allrounder'   },
  { attribute: 'role',                  operator: 'equals',   value: 'wicketkeeper' },
  { attribute: 'batting_style',         operator: 'equals',   value: 'Left-hand bat'},
  { attribute: 'bowling_type',          operator: 'equals',   value: 'spin'         },
  { attribute: 'bowling_type',          operator: 'equals',   value: 'pace'         },
  { attribute: 'current_status',        operator: 'equals',   value: 'active'       },
  { attribute: 'ipl_captain',           operator: 'equals',   value: true           },
  { attribute: 'title_winner',          operator: 'equals',   value: true           },
  { attribute: 'opener',                operator: 'equals',   value: true           },
  { attribute: 'finisher',              operator: 'equals',   value: true           },
  { attribute: 'death_over_specialist', operator: 'equals',   value: true           },
  { attribute: 'powerplay_specialist',  operator: 'equals',   value: true           },
  { attribute: 'known_for_sixes',       operator: 'equals',   value: true           },
  { attribute: 'total_matches',         operator: 'gt',       value: 50             },
  { attribute: 'total_matches',         operator: 'gt',       value: 100            },
  { attribute: 'total_matches',         operator: 'gt',       value: 150            },
  { attribute: 'total_runs',            operator: 'gt',       value: 500            },
  { attribute: 'total_runs',            operator: 'gt',       value: 2000           },
  { attribute: 'total_runs',            operator: 'gt',       value: 4000           },
  { attribute: 'total_wickets',         operator: 'gt',       value: 30             },
  { attribute: 'total_wickets',         operator: 'gt',       value: 80             },
  { attribute: 'nationality',           operator: 'equals',   value: 'Australia'    },
  { attribute: 'nationality',           operator: 'equals',   value: 'West Indies'  },
  { attribute: 'nationality',           operator: 'equals',   value: 'South Africa' },
  { attribute: 'nationality',           operator: 'equals',   value: 'England'      },
  { attribute: 'nationality',           operator: 'equals',   value: 'New Zealand'  },
  { attribute: 'nationality',           operator: 'equals',   value: 'Sri Lanka'    },
  { attribute: 'nationality',           operator: 'equals',   value: 'Afghanistan'  },
  { attribute: 'teams',                 operator: 'contains', value: 'Chennai Super Kings'         },
  { attribute: 'teams',                 operator: 'contains', value: 'Mumbai Indians'              },
  { attribute: 'teams',                 operator: 'contains', value: 'Royal Challengers Bangalore' },
  { attribute: 'teams',                 operator: 'contains', value: 'Kolkata Knight Riders'       },
  { attribute: 'teams',                 operator: 'contains', value: 'Sunrisers Hyderabad'         },
  { attribute: 'teams',                 operator: 'contains', value: 'Rajasthan Royals'            },
  { attribute: 'teams',                 operator: 'contains', value: 'Delhi Daredevils'            },
  { attribute: 'teams',                 operator: 'contains', value: 'Kings XI Punjab'             },
  { attribute: 'debut_season',          operator: 'lte',      value: '2010'         },
  { attribute: 'debut_season',          operator: 'gt',       value: '2015'         },
  { attribute: 'player_of_match_count', operator: 'gt',       value: 5              },
];

// Attributes that should be suppressed when a role answer rules them out
const BOWLER_ATTRS = new Set(['bowling_type', 'death_over_specialist', 'powerplay_specialist']);
const BATTER_ATTRS = new Set(['batting_style', 'finisher', 'opener', 'known_for_sixes']);

function filterKey(f) {
  return `${f.attribute}|${f.operator}|${f.value}`;
}

function createGameState() {
  const players = getAllPlayers();
  if (players.length === 0) {
    return { candidates: [], scores: {}, totalAsked: 0, history: [], usedFilters: [], entropy: 0 };
  }
  const init = 1 / players.length;
  const scores = {};
  players.forEach(p => { scores[p.name] = init; });
  return {
    candidates:  players.map(p => p.name),
    scores,
    totalAsked:  0,
    history:     [],
    usedFilters: [],
    entropy:     computeEntropy(scores),
  };
}

function computeEntropy(scores) {
  let H = 0;
  Object.values(scores).forEach(p => { if (p > 0) H -= p * Math.log2(p); });
  return H;
}

function normalise(scores) {
  const total = Object.values(scores).reduce((s, v) => s + v, 0);
  if (total === 0) return scores;
  const r = {};
  Object.entries(scores).forEach(([k, v]) => { r[k] = v / total; });
  return r;
}

function matchesFilter(player, filter) {
  const { attribute, operator, value } = filter;
  const pv = attribute.split('.').reduce((a, k) => a?.[k], player);
  switch (operator) {
    case 'equals':
      if (typeof value === 'boolean') return Boolean(pv) === value;
      return String(pv ?? '').toLowerCase() === String(value).toLowerCase();
    case 'not_equals':
      return String(pv ?? '').toLowerCase() !== String(value).toLowerCase();
    case 'contains':
      if (Array.isArray(pv)) return pv.some(v => String(v).toLowerCase().includes(String(value).toLowerCase()));
      return String(pv ?? '').toLowerCase().includes(String(value).toLowerCase());
    case 'gt':  return Number(pv) >  Number(value);
    case 'gte': return Number(pv) >= Number(value);
    case 'lt':  return Number(pv) <  Number(value);
    case 'lte': return Number(pv) <= Number(value);
    default:    return false;
  }
}

/**
 * FIX 1: Correct information gain = H(parent) - weighted_H(children)
 * The old formula computed entropy of the split proportions, NOT reduction in candidate entropy.
 */
function computeInfoGain(filter, activeScores, playerMap) {
  const yesScores = {};
  const noScores  = {};
  let pYes = 0, pNo = 0;

  Object.entries(activeScores).forEach(([name, score]) => {
    const player = playerMap[name];
    if (!player) return;
    if (matchesFilter(player, filter)) {
      yesScores[name] = score;
      pYes += score;
    } else {
      noScores[name] = score;
      pNo += score;
    }
  });

  // FIX 5: Raise threshold to 10% to filter out near-irrelevant questions
  if (pYes < 0.10 || pNo < 0.10) return -1;

  function branchEntropy(bucketScores, total) {
    if (total === 0) return 0;
    let H = 0;
    Object.values(bucketScores).forEach(s => {
      const p = s / total;
      if (p > 0) H -= p * Math.log2(p);
    });
    return H;
  }

  const H_parent = computeEntropy(activeScores);
  const H_after  = pYes * branchEntropy(yesScores, pYes)
                 + pNo  * branchEntropy(noScores,  pNo);

  return H_parent - H_after;
}

/**
 * FIX 2: Semantic dependency blocking — after role answers, suppress correlated attributes.
 * FIX 3: topN raised to 15 so the fallback in questionGenerator is almost never hit.
 */
function computeBestFilters(gameState, usedFilters = [], topN = 15) {
  const players   = getAllPlayers();
  const playerMap = {};
  players.forEach(p => { playerMap[p.name] = p; });

  const activeScores = {};
  let activeTotal = 0;
  gameState.candidates.forEach(name => {
    activeScores[name] = gameState.scores[name] || 0;
    activeTotal       += activeScores[name];
  });
  if (activeTotal > 0) {
    Object.keys(activeScores).forEach(k => { activeScores[k] /= activeTotal; });
  }

  const MULTI_VALUE_ATTRS = new Set(['nationality', 'teams', 'total_runs', 'total_wickets', 'total_matches']);
  const usedAttributes = new Set(
    usedFilters
      .map(f => f.split('|')[0])
      .filter(attr => !MULTI_VALUE_ATTRS.has(attr))
  );

  // FIX 2: Detect role answers and suppress semantically dependent attributes
  const history = gameState.history || [];

  const definitelyNotBowler = history.some(
    h => h.filter?.attribute === 'role' && h.filter?.value === 'bowler' && h.answer === 'no'
  ) || history.some(
    h => h.filter?.attribute === 'role' && h.filter?.value === 'batsman' && h.answer === 'yes'
  ) || history.some(
    h => h.filter?.attribute === 'role' && h.filter?.value === 'wicketkeeper' && h.answer === 'yes'
  );

  const definitelyNotBatter = history.some(
    h => h.filter?.attribute === 'role' && h.filter?.value === 'batsman' && h.answer === 'no'
  ) || history.some(
    h => h.filter?.attribute === 'role' && h.filter?.value === 'bowler' && h.answer === 'yes'
  );

  const results = ALL_FILTERS
    .filter(f => {
      if (usedFilters.includes(filterKey(f))) return false;
      if (usedAttributes.has(f.attribute))   return false;
      // Suppress bowling-related questions if player is confirmed not a bowler
      if (definitelyNotBowler && BOWLER_ATTRS.has(f.attribute)) return false;
      // Suppress batting-related questions if player is confirmed not a batter
      if (definitelyNotBatter && BATTER_ATTRS.has(f.attribute)) return false;
      return true;
    })
    .map(f => {
      let pYes = 0;
      Object.entries(activeScores).forEach(([name, score]) => {
        const player = playerMap[name];
        if (player && matchesFilter(player, f)) pYes += score;
      });
      const pNo  = 1 - pYes;
      const gain = computeInfoGain(f, activeScores, playerMap);
      return { filter: f, gain, pYes: Math.round(pYes * 100), pNo: Math.round(pNo * 100) };
    })
    .filter(x => x.gain > 0)
    .sort((a, b) => b.gain - a.gain);

  return results.slice(0, topN);
}

function registerFilter(gameState, filter) {
  if (!gameState.usedFilters) gameState.usedFilters = [];
  const key = filterKey(filter);
  if (!gameState.usedFilters.includes(key)) gameState.usedFilters.push(key);
}

function updateScores(gameState, filter, answer, questionText) {
  const players   = getAllPlayers();
  const playerMap = {};
  players.forEach(p => { playerMap[p.name] = p; });

  const ans = answer.toLowerCase().replace(/[^a-z_]/g, '');

  registerFilter(gameState, filter);

  if (ans === 'dont_know' || ans === 'dontknow' || ans === 'unknown') {
    gameState.history.push({ question: questionText, filter, answer, effect: 'skipped' });
    return gameState;
  }

  const newScores = { ...gameState.scores };
  Object.entries(newScores).forEach(([name, score]) => {
    const player  = playerMap[name];
    if (!player) return;
    const matches = matchesFilter(player, filter);
    if      (ans === 'yes')   newScores[name] = matches ? score * BOOST_YES   : score * PENALTY_NO;
    else if (ans === 'no')    newScores[name] = matches ? score * PENALTY_NO  : score * BOOST_YES;
    else if (ans === 'maybe') newScores[name] = matches ? score * BOOST_MAYBE : score * PENALTY_MAYBE;
  });

  gameState.scores     = normalise(newScores);
  gameState.totalAsked += 1;
  gameState.candidates = Object.entries(gameState.scores)
    .filter(([, s]) => s > CANDIDATE_THRESHOLD)
    .sort(([, a], [, b]) => b - a)
    .map(([name]) => name);
  gameState.entropy = computeEntropy(gameState.scores);
  gameState.history.push({
    question: questionText, filter, answer,
    candidatesAfter: gameState.candidates.length,
    topCandidate:    gameState.candidates[0],
  });
  return gameState;
}

function getTopCandidates(gameState, n = 10) {
  const players   = getAllPlayers();
  const playerMap = {};
  players.forEach(p => { playerMap[p.name] = p; });
  return gameState.candidates.slice(0, n).map(name => ({
    player:      playerMap[name],
    score:       gameState.scores[name],
    probability: Math.round(gameState.scores[name] * 10000) / 100,
  }));
}

function getConfidence(gameState) {
  if (!gameState.candidates.length) return 0;
  return Math.round((gameState.scores[gameState.candidates[0]] || 0) * 10000) / 100;
}

function shouldMakeGuess(gameState, confidenceThreshold = 80, maxQuestions = 12) {
  const confidence = getConfidence(gameState);
  if (gameState.candidates.length === 1)    return { shouldGuess: true,  reason: 'only_one_candidate'       };
  if (confidence >= confidenceThreshold)    return { shouldGuess: true,  reason: 'confidence_threshold_met' };
  if (gameState.totalAsked >= maxQuestions) return { shouldGuess: true,  reason: 'max_questions_reached'    };
  return { shouldGuess: false, reason: null };
}

function buildLLMContext(gameState) {
  const players   = getAllPlayers();
  const playerMap = {};
  players.forEach(p => { playerMap[p.name] = p; });

  const top5 = gameState.candidates.slice(0, 5).map(name => {
    const p = playerMap[name];
    return {
      name:         p?.full_name || name,
      probability:  Math.round((gameState.scores[name] || 0) * 10000) / 100,
      role:         p?.role,
      nationality:  p?.nationality,
      current_team: p?.current_team,
    };
  });

  // FIX 3: topN=15 so questionGenerator always has plenty of ranked options
  const bestFilters = computeBestFilters(gameState, gameState.usedFilters || [], 15);

  return {
    questionsAsked:    gameState.totalAsked,
    candidatesLeft:    gameState.candidates.length,
    currentConfidence: getConfidence(gameState),
    entropy:           Math.round(gameState.entropy * 100) / 100,
    top5Candidates:    top5,
    askedAbout:        gameState.history.map(h => h.question),
    usedFilters:       gameState.usedFilters || [],
    bestFilters,
  };
}

function parseFilter(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const validOperators  = ['equals', 'not_equals', 'contains', 'gt', 'gte', 'lt', 'lte'];
  const validAttributes = [
    'overseas', 'nationality', 'role', 'batting_style', 'bowling_style',
    'bowling_type', 'batting_position', 'current_status', 'ipl_captain',
    'title_winner', 'opener', 'finisher', 'death_over_specialist',
    'powerplay_specialist', 'known_for_sixes', 'total_runs', 'total_wickets',
    'total_matches', 'batting_sr', 'bowling_economy', 'sixes', 'fours',
    'teams', 'current_team', 'debut_season', 'last_season', 'player_of_match_count',
  ];
  const { attribute, operator, value } = raw;
  if (!validAttributes.includes(attribute)) return null;
  if (!validOperators.includes(operator))   return null;
  if (value === undefined || value === null) return null;
  return { attribute, operator, value };
}

module.exports = {
  createGameState, updateScores, registerFilter,
  getTopCandidates, getConfidence, shouldMakeGuess,
  buildLLMContext, parseFilter, computeEntropy,
  computeBestFilters, filterKey,
};