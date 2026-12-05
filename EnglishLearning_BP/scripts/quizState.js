// quizState.js - Shared quiz activity flag.
// Kept dependency-free so other playback modules can import it without cycles.

const active = new Set();

export function setQuizActive(playerId, value) {
  if (!playerId) return;
  if (value) active.add(playerId);
  else active.delete(playerId);
}

export function isQuizActive(playerId) {
  return active.has(playerId);
}

export function clearQuizActive() {
  active.clear();
}
