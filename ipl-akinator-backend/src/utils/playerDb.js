/**
 * playerDb.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Loads ipl_players_new.json and builds queryable indexes for fast filtering.
 *
 * The JSON is the output of the Python builder script (27k lines).
 * Each player object looks like:
 * {
 *   name, full_name, nationality, overseas, batting_style, bowling_style,
 *   bowling_type, role, batting_position, total_matches, total_runs,
 *   total_wickets, batting_sr, bowling_economy, fours, sixes, teams,
 *   current_team, active_seasons, debut_season, last_season, current_status,
 *   opener, finisher, death_over_specialist, powerplay_specialist,
 *   known_for_sixes, title_winner, title_winning_years, player_of_match_count,
 *   orange_cap_seasons, purple_cap_seasons, ipl_captain
 * }
 */

'use strict';

const fs   = require('fs');
const path = require('path');

let _players = null; // cached after first load

/**
 * Load player database from JSON file.
 * Falls back to an empty array if file not found (dev mode).
 */
function loadPlayers() {
  if (_players) return _players;

  const dbPath = path.resolve(process.env.PLAYER_DB_PATH || './data/ipl_players_new.json');

  if (!fs.existsSync(dbPath)) {
    console.warn(`⚠️  Player DB not found at ${dbPath}. Using empty dataset.`);
    console.warn('   Place ipl_players_new.json in the data/ directory.');
    _players = [];
    return _players;
  }

  try {
    const raw  = fs.readFileSync(dbPath, 'utf8');
    const data = JSON.parse(raw);

    // Validate structure
    if (!Array.isArray(data)) throw new Error('Player DB must be a JSON array');

    _players = data;
    console.log(`✅ Loaded ${_players.length} players from DB`);
    return _players;
  } catch (err) {
    console.error(`❌ Failed to load player DB: ${err.message}`);
    _players = [];
    return _players;
  }
}

/**
 * Get all players (full array).
 */
function getAllPlayers() {
  return loadPlayers();
}

/**
 * Get player by name (fuzzy match on name or full_name).
 */
function getPlayerByName(name) {
  const players = loadPlayers();
  const q = name.toLowerCase();
  return players.find(p =>
    p.name?.toLowerCase() === q ||
    p.full_name?.toLowerCase() === q ||
    p.name?.toLowerCase().includes(q) ||
    p.full_name?.toLowerCase().includes(q)
  ) || null;
}

/**
 * Build a compact summary of a player for LLM context.
 * Avoids sending the entire 27k-line DB in every prompt.
 */
function buildPlayerSummary(player) {
  return {
    name:             player.full_name || player.name,
    nationality:      player.nationality,
    overseas:         player.overseas,
    role:             player.role,
    batting_style:    player.batting_style,
    bowling_style:    player.bowling_style,
    bowling_type:     player.bowling_type,
    batting_position: player.batting_position,
    teams:            player.teams,
    current_team:     player.current_team,
    debut_season:     player.debut_season,
    last_season:      player.last_season,
    current_status:   player.current_status,
    total_matches:    player.total_matches,
    total_runs:       player.total_runs,
    total_wickets:    player.total_wickets,
    batting_sr:       player.batting_sr,
    sixes:            player.sixes,
    title_winner:     player.title_winner,
    ipl_captain:      player.ipl_captain,
    orange_cap:       player.orange_cap_seasons?.length > 0,
    purple_cap:       player.purple_cap_seasons?.length > 0,
    known_for_sixes:  player.known_for_sixes,
    opener:           player.opener,
    finisher:         player.finisher,
    death_specialist: player.death_over_specialist,
    powerplay_spec:   player.powerplay_specialist,
  };
}

/**
 * Get available attributes for question generation.
 * Returns unique values across all players for key categorical fields.
 */
function getDatabaseStats() {
  const players = loadPlayers();

  const nationalities = [...new Set(players.map(p => p.nationality).filter(Boolean))];
  const roles         = [...new Set(players.map(p => p.role).filter(Boolean))];
  const teams         = [...new Set(players.flatMap(p => p.teams || []).filter(Boolean))];

  return {
    total:         players.length,
    nationalities: nationalities.sort(),
    roles:         roles.sort(),
    teams:         teams.sort(),
    seasons: {
      first: '2008',
      last:  '2024',
    },
  };
}

module.exports = {
  getAllPlayers,
  getPlayerByName,
  buildPlayerSummary,
  getDatabaseStats,
};
