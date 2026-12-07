// quizText.js - Display helpers for quiz text.
// Pure module, so Node tests can load it without @minecraft/server.

// Acronyms and names that must keep their capital letters.
const KEEP_UPPER = new Set(["TNT"]);

export const REPLAY_BUTTON_LABEL = "再听一次";

/**
 * Convert stored all-caps word data into normal reading case.
 * "COW" -> "cow", "OAK LOG" -> "oak log", "TNT" -> "TNT".
 */
export function displayWord(text) {
  const value = String(text == null ? "" : text).trim();
  if (!value) return "";
  return value
    .split(/\s+/)
    .map((token) => {
      const upper = token.toUpperCase();
      return KEEP_UPPER.has(upper) ? upper : token.toLowerCase();
    })
    .join(" ");
}

/**
 * Display English for a catalog item. Phrases and situation lines are authored
 * in sentence case.
 */
export function displayItemEn(item) {
  if (!item) return "";
  if (item.type === "phrase" || item.type === "sentence") return String(item.en);
  return displayWord(item.en);
}
