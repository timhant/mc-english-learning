// progressKeys.js - Stable 32-bit hashes for progress entries.
// Pure module. No @minecraft/server imports, so Node tests can load it.

import { levels } from "./vocab/index.js";
import { phrasesByLevel } from "./phraseData.js";
import { allSituations } from "./sentenceData.js";
import { getPhraseProgressKey } from "./phraseKeys.js";

/** Stable 32-bit FNV-1a hash. Frozen once shipped. */
export function progressHash(text) {
  const value = String(text == null ? "" : text);
  let h = 0x811c9dc5 >>> 0;
  for (let i = 0; i < value.length; i++) {
    h = Math.imul(h ^ value.charCodeAt(i), 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export function wordHash(id) {
  return progressHash("w:" + id);
}

export function phraseHash(key) {
  return progressHash("p:" + key);
}

export function situationHash(id) {
  return progressHash("s:" + id);
}

export const HASH_COLLISIONS = [];

function register(map, hash, value, kind) {
  if (map.has(hash)) {
    const existing = map.get(hash);
    const sameEntry =
      (existing.id !== undefined && existing.id === value.id) ||
      (existing.key !== undefined && existing.key === value.key);
    if (!sameEntry) {
      HASH_COLLISIONS.push({ kind, hash, value, existing });
    }
    return;
  }
  map.set(hash, value);
}

export const WORD_BY_HASH = new Map();
export const PHRASE_BY_HASH = new Map();
export const SITUATION_BY_HASH = new Map();

for (let i = 0; i < levels.length; i++) {
  const level = i + 1;
  for (const category of ["entities", "blocks", "items"]) {
    for (const word of levels[i][category] || []) {
      register(
        WORD_BY_HASH,
        wordHash(word.id),
        { id: word.id, level, category },
        "word"
      );
    }
  }
}

for (let i = 0; i < levels.length; i++) {
  const level = i + 1;
  for (const phrase of phrasesByLevel["level" + level] || []) {
    const key = getPhraseProgressKey(phrase);
    register(PHRASE_BY_HASH, phraseHash(key), { key, level }, "phrase");
  }
}

for (const situation of allSituations) {
  register(
    SITUATION_BY_HASH,
    situationHash(situation.id),
    { id: situation.id, level: situation.level },
    "situation"
  );
}
