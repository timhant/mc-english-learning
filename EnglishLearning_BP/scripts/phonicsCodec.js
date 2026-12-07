// phonicsCodec.js - Packed phonics progress state.
// Pure module, so Node tests can load it without @minecraft/server.

import { bytesToBase64, base64ToBytes } from "./reviewLogic.js";

export const PHONICS_STATE_VERSION = 2;
export const MODE_CHILD = 0;
export const MODE_ADULT = 1;

/** Bit flags stored in the state. */
export const FLAG_INTRO_DONE = 1;
export const FLAG_PARENT_READ = 2;

export function bytesForBits(count) {
  return Math.ceil(Math.max(0, count) / 8);
}

export function createPhonicsState(lessonCount, wordCount) {
  return {
    version: PHONICS_STATE_VERSION,
    mode: MODE_CHILD,
    flags: 0,
    done: new Uint8Array(bytesForBits(lessonCount)),
    seen: new Uint8Array(bytesForBits(wordCount)),
    lessonCount,
    wordCount,
  };
}

export function hasFlag(state, flag) {
  return Boolean(state && ((state.flags || 0) & flag) !== 0);
}

export function setFlag(state, flag, value) {
  if (!state) return state;
  const current = state.flags || 0;
  state.flags = value ? (current | flag) : (current & ~flag);
  return state;
}

export function isBitSet(bytes, index) {
  const byte = index >> 3;
  if (!bytes || byte < 0 || byte >= bytes.length) return false;
  return (bytes[byte] & (1 << (index & 7))) !== 0;
}

export function setBit(bytes, index, value) {
  const byte = index >> 3;
  if (!bytes || byte < 0 || byte >= bytes.length) return bytes;
  const mask = 1 << (index & 7);
  if (value) bytes[byte] |= mask;
  else bytes[byte] &= ~mask;
  return bytes;
}

export function countBits(bytes, limit) {
  let total = 0;
  const max = Number.isFinite(limit) ? limit : bytes.length * 8;
  for (let i = 0; i < max; i++) {
    if (isBitSet(bytes, i)) total++;
  }
  return total;
}

function cloneBytes(source, length) {
  const out = new Uint8Array(length);
  const copy = Math.min(source.length, length);
  for (let i = 0; i < copy; i++) out[i] = source[i];
  return out;
}

/** Normalize a state to the current curriculum size. */
export function normalizePhonicsState(state, lessonCount, wordCount) {
  const base = createPhonicsState(lessonCount, wordCount);
  if (!state) return base;
  base.mode = state.mode === MODE_ADULT ? MODE_ADULT : MODE_CHILD;
  base.flags = Math.max(0, Math.floor(Number(state.flags) || 0));
  base.done = cloneBytes(state.done || new Uint8Array(0), base.done.length);
  base.seen = cloneBytes(state.seen || new Uint8Array(0), base.seen.length);
  return base;
}

export function encodePhonicsState(state, lessonCount, wordCount) {
  const normalized = normalizePhonicsState(state, lessonCount, wordCount);
  // Layout: version, mode, flags, done byte count, done bits, seen bits.
  const bytes = [normalized.version, normalized.mode, normalized.flags, normalized.done.length].concat(
    Array.from(normalized.done),
    Array.from(normalized.seen)
  );
  return normalized.version + ":" + bytesToBase64(bytes);
}

export function decodePhonicsState(raw, lessonCount, wordCount) {
  const fallback = createPhonicsState(lessonCount, wordCount);
  if (typeof raw !== "string") return fallback;
  const colon = raw.indexOf(":");
  if (colon <= 0) return fallback;
  const version = Number(raw.slice(0, colon));
  if (version !== 1 && version !== PHONICS_STATE_VERSION) return fallback;

  let bytes;
  try {
    bytes = base64ToBytes(raw.slice(colon + 1));
  } catch (e) {
    return fallback;
  }

  // Version 1: version, mode, done byte count, done bits, seen bits.
  // Version 2: version, mode, flags, done byte count, done bits, seen bits.
  // The explicit done length keeps old data readable after lessons are added.
  const header = version === 1 ? 3 : 4;
  if (bytes.length < header) return fallback;
  const doneBytes = bytes[header - 1];
  const seenStart = header + doneBytes;
  if (doneBytes < 0 || seenStart > bytes.length) return fallback;

  fallback.mode = bytes[1] === MODE_ADULT ? MODE_ADULT : MODE_CHILD;
  fallback.flags = version === 1 ? 0 : Math.max(0, Math.floor(Number(bytes[2]) || 0));
  const doneCopy = Math.min(doneBytes, fallback.done.length);
  for (let i = 0; i < doneCopy; i++) fallback.done[i] = bytes[header + i];
  const seenCopy = Math.min(bytes.length - seenStart, fallback.seen.length);
  for (let i = 0; i < seenCopy; i++) fallback.seen[i] = bytes[seenStart + i];
  return fallback;
}
