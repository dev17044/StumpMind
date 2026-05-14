// API utility — connects to backend at localhost:3000/api
// Endpoints mirror the backend routes exactly

const BASE_URL = '/api';

const request = async (method, path, body = null) => {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  if (body) opts.body = JSON.stringify(body);

  const res = await fetch(BASE_URL + path, opts);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
};

// POST /api/game/start — Start a new game session
export const startGame = () => request('POST', '/game/start');

// POST /api/game/answer — Submit an answer
// answer: 'yes' | 'no' | 'maybe' | 'dont_know'
export const submitAnswer = (sessionId, answer) =>
  request('POST', '/game/answer', { sessionId, answer });

// POST /api/game/feedback — Tell AI if guess was correct
export const submitFeedback = (sessionId, correct, correctPlayer = null) =>
  request('POST', '/game/feedback', { sessionId, correct, correctPlayer });

// GET /api/game/status/:sessionId — Get current game state
export const getStatus = (sessionId) =>
  request('GET', `/game/status/${sessionId}`);

// GET /api/health — Health check
export const healthCheck = () => request('GET', '/health');

// GET /api/stats — Learning statistics
export const getStats = () => request('GET', '/stats');

// GET /api/players/search?q=name — Search players
export const searchPlayers = (q) =>
  request('GET', `/players/search?q=${encodeURIComponent(q)}`);
