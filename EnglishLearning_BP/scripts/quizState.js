// quizState.js - Shared activity flags for quiz and phonics UI.
// Kept dependency-free so other playback modules can import it without cycles.

const active = new Set();
const phonicsActive = new Set();

export function setQuizActive(playerId, value) {
  if (!playerId) return;
  if (value) active.add(playerId);
  else active.delete(playerId);
}

export function setPhonicsActive(playerId, value) {
  if (!playerId) return;
  if (value) phonicsActive.add(playerId);
  else phonicsActive.delete(playerId);
}

/** True while a quiz or phonics screen owns the player's audio. */
export function isQuizActive(playerId) {
  return active.has(playerId) || phonicsActive.has(playerId);
}

export function isPhonicsActive(playerId) {
  return phonicsActive.has(playerId);
}

export function clearQuizActive() {
  active.clear();
  phonicsActive.clear();
}
