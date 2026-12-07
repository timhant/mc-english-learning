// phonicsProgress.js - Per-player phonics progress stored in a dynamic property.
// Property: eng_phonics_<playerId>
// Format:   "1:" + base64(version, mode, lesson bits, seen-word bits)

import { world } from "@minecraft/server";
import {
  PHONICS_LESSONS,
  PHONICS_WORDS,
  reviewKeyForWord,
} from "./phonicsData.js";
import {
  decodePhonicsState,
  encodePhonicsState,
  normalizePhonicsState,
  isBitSet,
  setBit,
  countBits,
  hasFlag,
  setFlag,
  FLAG_INTRO_DONE,
  FLAG_PARENT_READ,
  MODE_ADULT,
  MODE_CHILD,
} from "./phonicsCodec.js";

const PROP_PREFIX = "eng_phonics_";
const cache = new Map();

function lessonCount() {
  return PHONICS_LESSONS.length;
}

function wordCount() {
  return PHONICS_WORDS.length;
}

function readProperty(playerId) {
  try {
    return world.getDynamicProperty(PROP_PREFIX + playerId);
  } catch (e) {
    return undefined;
  }
}

export function getPhonicsState(playerId) {
  if (!playerId) return normalizePhonicsState(null, lessonCount(), wordCount());
  const cached = cache.get(playerId);
  if (cached) return cached;
  const decoded = decodePhonicsState(readProperty(playerId), lessonCount(), wordCount());
  cache.set(playerId, decoded);
  return decoded;
}

/** Read without touching the cache, for offline players and tests. */
export function getPhonicsStateById(playerId) {
  return decodePhonicsState(readProperty(playerId), lessonCount(), wordCount());
}

export function savePhonicsState(playerId, state) {
  if (!playerId) return false;
  const normalized = normalizePhonicsState(state, lessonCount(), wordCount());
  try {
    world.setDynamicProperty(
      PROP_PREFIX + playerId,
      encodePhonicsState(normalized, lessonCount(), wordCount())
    );
    cache.set(playerId, normalized);
    return true;
  } catch (e) {
    return false;
  }
}

export function clearPhonicsCache(playerId) {
  if (playerId) cache.delete(playerId);
  else cache.clear();
}

export function isLessonComplete(playerId, lesson) {
  if (!lesson) return false;
  const state = getPhonicsState(playerId);
  return isBitSet(state.done, lesson.bit);
}

export function markLessonComplete(playerId, lesson) {
  if (!playerId || !lesson) return false;
  const state = getPhonicsState(playerId);
  if (isBitSet(state.done, lesson.bit)) return false;
  setBit(state.done, lesson.bit, true);
  return savePhonicsState(playerId, state);
}

export function markWordsSeen(playerId, words) {
  if (!playerId || !words || !words.length) return false;
  const state = getPhonicsState(playerId);
  let changed = false;
  for (const word of words) {
    if (!word || word.index == null) continue;
    if (isBitSet(state.seen, word.index)) continue;
    setBit(state.seen, word.index, true);
    changed = true;
  }
  if (changed) savePhonicsState(playerId, state);
  return changed;
}

export function isWordSeen(playerId, word) {
  if (!word || word.index == null) return false;
  return isBitSet(getPhonicsState(playerId).seen, word.index);
}

/** Review catalog keys for every phonics word the player has met. */
export function getPhonicsLearnedKeys(playerId) {
  if (!playerId) return [];
  const state = getPhonicsState(playerId);
  const keys = [];
  for (const word of PHONICS_WORDS) {
    if (isBitSet(state.seen, word.index)) keys.push(reviewKeyForWord(word));
  }
  return keys;
}

export function setMode(playerId, mode) {
  if (!playerId) return false;
  const state = getPhonicsState(playerId);
  const next = mode === MODE_ADULT ? MODE_ADULT : MODE_CHILD;
  if (state.mode === next) return false;
  state.mode = next;
  return savePhonicsState(playerId, state);
}

export function toggleMode(playerId) {
  const state = getPhonicsState(playerId);
  return setMode(playerId, state.mode === MODE_ADULT ? MODE_CHILD : MODE_ADULT);
}

export function getMode(playerId) {
  return getPhonicsState(playerId).mode;
}

/** True when the player has finished or skipped the getting started guide. */
export function isIntroDone(playerId) {
  return hasFlag(getPhonicsState(playerId), FLAG_INTRO_DONE);
}

export function markIntroDone(playerId) {
  if (!playerId) return false;
  const state = getPhonicsState(playerId);
  if (hasFlag(state, FLAG_INTRO_DONE)) return false;
  setFlag(state, FLAG_INTRO_DONE, true);
  return savePhonicsState(playerId, state);
}

/** True when the parent guide has been opened. */
export function isParentRead(playerId) {
  return hasFlag(getPhonicsState(playerId), FLAG_PARENT_READ);
}

export function markParentRead(playerId) {
  if (!playerId) return false;
  const state = getPhonicsState(playerId);
  if (hasFlag(state, FLAG_PARENT_READ)) return false;
  setFlag(state, FLAG_PARENT_READ, true);
  return savePhonicsState(playerId, state);
}

export function getPhonicsSummary(playerId) {
  const state = getPhonicsState(playerId);
  return {
    doneLessons: countBits(state.done, lessonCount()),
    totalLessons: lessonCount(),
    seenWords: countBits(state.seen, wordCount()),
    totalWords: wordCount(),
    mode: state.mode,
    introDone: hasFlag(state, FLAG_INTRO_DONE),
  };
}

/** Test hook: a compact view of stored bits. */
export function getPhonicsStateSnapshot(playerId) {
  const state = getPhonicsState(playerId);
  return {
    mode: state.mode,
    done: Array.from(state.done),
    seen: Array.from(state.seen),
    doneBits: Array.from({ length: lessonCount() }, (_, i) => isBitSet(state.done, i)),
    seenBits: Array.from({ length: wordCount() }, (_, i) => isBitSet(state.seen, i)),
  };
}
