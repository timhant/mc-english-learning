// reviewLogic.js - Pure review state, hashing, scheduling and streak logic.
// This module must not import @minecraft/server. Tests load it in Node.js.

export const STATE_VERSION = 3;
export const BOX_MAX = 5;

export const BOX_INTERVALS_MS = Object.freeze([
  10 * 60 * 1000,           // box 0: 10 minutes, also the first delay
  60 * 60 * 1000,           // box 1: 1 hour
  24 * 60 * 60 * 1000,      // box 2: 1 day
  3 * 24 * 60 * 60 * 1000,  // box 3: 3 days
  7 * 24 * 60 * 60 * 1000,  // box 4: 7 days
  30 * 24 * 60 * 60 * 1000, // box 5: 30 days
]);

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Stable 53-bit hash, encoded as base36.
 * The function is frozen once shipped. Changing it invalidates every player state.
 */
export function hashKey(key) {
  const text = String(key);
  let h1 = 0x811c9dc5 >>> 0;
  let h2 = 0x9e3779b9 >>> 0;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ c, 0x85ebca6b) >>> 0;
  }
  return (h1 * 0x200000 + (h2 & 0x1fffff)).toString(36);
}

/**
 * Compact 40-bit state key derived from the frozen 53-bit hash.
 * 10 hex characters, so five bytes fit in the packed format. The mapping is
 * deterministic, which lets old JSON states migrate without the original keys.
 */
export function stateHash(hashText) {
  const text = String(hashText == null ? "" : hashText);
  let a = 0x811c9dc5 >>> 0;
  let b = 0x9e3779b9 >>> 0;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193) >>> 0;
    b = Math.imul(b ^ c, 0x85ebca6b) >>> 0;
  }
  return (b & 0xff).toString(16).padStart(2, "0") + a.toString(16).padStart(8, "0");
}

const BASE64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

export function bytesToBase64(bytes) {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const n = (b0 << 16) | (b1 << 8) | b2;
    out += BASE64[(n >> 18) & 63];
    out += BASE64[(n >> 12) & 63];
    out += BASE64[(n >> 6) & 63];
    out += BASE64[n & 63];
  }
  const remainder = bytes.length % 3;
  if (remainder === 1) return out.slice(0, -2) + "==";
  if (remainder === 2) return out.slice(0, -1) + "=";
  return out;
}

export function base64ToBytes(text) {
  const clean = String(text).replace(/=+$/, "");
  const bytes = [];
  let buffer = 0;
  let bits = 0;
  for (let i = 0; i < clean.length; i++) {
    const value = BASE64.indexOf(clean[i]);
    if (value < 0) throw new Error("invalid base64");
    buffer = ((buffer << 6) | value) & 0xffffff;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 255);
    }
  }
  return bytes;
}

export function createState() {
  return { v: STATE_VERSION, s: new Map() };
}

function parseEntry(value) {
  let box;
  let dueMs;

  if (typeof value === "string") {
    const parts = value.split(":");
    if (parts.length !== 2) return null;
    box = Number(parts[0]);
    const dueMin = Number(parts[1]);
    if (!Number.isFinite(box) || !Number.isFinite(dueMin)) return null;
    dueMs = dueMin * 60000;
  } else if (Array.isArray(value) && value.length === 2) {
    // Legacy prototype shape: [box, dueMs]
    box = Number(value[0]);
    dueMs = Number(value[1]);
    if (!Number.isFinite(box) || !Number.isFinite(dueMs)) return null;
  } else {
    return null;
  }

  return {
    box: Math.max(0, Math.min(BOX_MAX, Math.floor(box))),
    dueMs,
  };
}

function decodeJsonState(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    return null;
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
  if (parsed.v !== 1 && parsed.v !== 2) return null;
  if (!parsed.s || typeof parsed.s !== "object" || Array.isArray(parsed.s)) return null;

  const s = new Map();
  for (const hash of Object.keys(parsed.s)) {
    if (!hash || hash.length > 32) continue;
    const entry = parseEntry(parsed.s[hash]);
    if (!entry) continue;
    s.set(stateHash(hash), entry);
  }
  return { v: STATE_VERSION, s };
}

function decodePackedState(text) {
  const bytes = base64ToBytes(text.slice(2));
  const s = new Map();
  const entrySize = 10;
  const count = Math.floor(bytes.length / entrySize);

  for (let i = 0; i < count; i++) {
    const offset = i * entrySize;
    let hash = "";
    for (let j = 0; j < 5; j++) {
      hash += bytes[offset + j].toString(16).padStart(2, "0");
    }
    const dueMin =
      ((bytes[offset + 5] << 24) |
        (bytes[offset + 6] << 16) |
        (bytes[offset + 7] << 8) |
        bytes[offset + 8]) >>>
      0;
    const box = Math.max(0, Math.min(BOX_MAX, bytes[offset + 9]));
    s.set(hash, { box, dueMs: dueMin * 60000 });
  }

  return { v: STATE_VERSION, s };
}

/**
 * Decode a stored state string. Every failure mode returns an empty state.
 * Accepts packed v3, JSON v1/v2, and old array entries.
 */
export function decodeState(raw) {
  const empty = createState();
  if (typeof raw !== "string") return empty;

  const text = raw.trim();
  if (!text) return empty;

  if (text.startsWith("3:")) {
    try {
      return decodePackedState(text);
    } catch (e) {
      return empty;
    }
  }

  if (text.startsWith("{")) {
    const decoded = decodeJsonState(text);
    return decoded || empty;
  }

  return empty;
}

export function encodeState(state) {
  const hashes = Array.from(state.s.keys())
    .filter((hash) => /^[0-9a-f]{10}$/.test(hash))
    .sort();

  const bytes = [];
  for (const hash of hashes) {
    const entry = state.s.get(hash);
    const dueMin = Math.max(
      0,
      Math.min(0xffffffff, Math.floor(entry.dueMs / 60000))
    );
    const box = Math.max(0, Math.min(255, Math.floor(entry.box)));
    for (let i = 0; i < 10; i += 2) {
      bytes.push(parseInt(hash.slice(i, i + 2), 16));
    }
    bytes.push(
      (dueMin >>> 24) & 255,
      (dueMin >>> 16) & 255,
      (dueMin >>> 8) & 255,
      dueMin & 255,
      box
    );
  }

  return "3:" + bytesToBase64(bytes);
}

/**
 * Remove state entries that are no longer in the catalog, then add newly learned keys.
 * New entries start at box 0 and are due after the first interval.
 */
export function syncLearned(state, catalog, learnedKeys, now, firstDelayMs) {
  const byKey = new Map();
  const validHashes = new Set();
  for (const item of catalog) {
    byKey.set(item.key, item);
    validHashes.add(item.hash);
  }

  let removed = 0;
  for (const hash of Array.from(state.s.keys())) {
    if (!validHashes.has(hash)) {
      state.s.delete(hash);
      removed++;
    }
  }

  let added = 0;
  const delay = Number.isFinite(firstDelayMs) ? firstDelayMs : BOX_INTERVALS_MS[0];
  const dueMs = now + delay;
  for (const key of learnedKeys) {
    const item = byKey.get(String(key));
    if (!item) continue;
    if (state.s.has(item.hash)) continue;
    state.s.set(item.hash, { box: 0, dueMs });
    added++;
  }

  return { added, removed };
}

function catalogIndex(catalog) {
  const byHash = new Map();
  for (const item of catalog) byHash.set(item.hash, item);
  return byHash;
}

/**
 * Due entries sorted by due time, then by key for stable ordering.
 */
export function selectDue(state, catalog, now, limit) {
  const byHash = catalogIndex(catalog);
  const due = [];

  for (const [hash, entry] of state.s) {
    if (entry.dueMs > now) continue;
    const item = byHash.get(hash);
    if (!item) continue;
    due.push({ item, box: entry.box, dueMs: entry.dueMs });
  }

  due.sort((a, b) => {
    if (a.dueMs !== b.dueMs) return a.dueMs - b.dueMs;
    if (a.item.key < b.item.key) return -1;
    if (a.item.key > b.item.key) return 1;
    return 0;
  });

  if (limit == null || limit === Infinity) return due;
  return due.slice(0, limit);
}

export function countDue(state, catalog, now) {
  const validHashes = new Set();
  for (const item of catalog) validHashes.add(item.hash);

  let count = 0;
  for (const [hash, entry] of state.s) {
    if (entry.dueMs <= now && validHashes.has(hash)) count++;
  }
  return count;
}

/**
 * Apply one first-attempt answer. Retries must not call this function.
 */
export function applyAnswer(state, item, correct, now) {
  const current = state.s.get(item.hash);
  const previousBox = current ? current.box : 0;
  const box = correct ? Math.min(previousBox + 1, BOX_MAX) : 0;
  const dueMs = now + BOX_INTERVALS_MS[box];
  state.s.set(item.hash, { box, dueMs });
  return { box, dueMs, previousBox };
}

export function dueSummary(state, catalog, now, limit) {
  const due = selectDue(state, catalog, now, limit);
  const total = countDue(state, catalog, now);
  const validHashes = new Set();
  for (const item of catalog) validHashes.add(item.hash);

  let nextDueMs = 0;
  for (const [hash, entry] of state.s) {
    if (!validHashes.has(hash)) continue;
    if (entry.dueMs <= now) continue;
    if (nextDueMs === 0 || entry.dueMs < nextDueMs) nextDueMs = entry.dueMs;
  }

  return { total, nextDueMs, items: due };
}

export function dayString(ms) {
  const d = new Date(ms);
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return d.getFullYear() + "-" + month + "-" + day;
}

/**
 * Update streak counters for a completed review session.
 * stats: { streak, best, lastDay }
 */
export function applyStreak(stats, now) {
  const current = stats || {};
  const today = dayString(now);
  const previousStreak = Math.max(0, Math.floor(current.streak || 0));
  const isNewDay = current.lastDay !== today;

  let streak;
  if (!isNewDay) {
    streak = Math.max(1, previousStreak);
  } else if (current.lastDay === dayString(now - DAY_MS)) {
    streak = previousStreak + 1;
  } else {
    streak = 1;
  }

  return {
    streak,
    best: Math.max(streak, Math.floor(current.best || 0)),
    lastDay: today,
    isNewDay,
  };
}

export function isStreakMilestone(streak, every) {
  if (!Number.isFinite(streak) || streak <= 0) return false;
  if (!Number.isFinite(every) || every <= 0) return false;
  return streak % every === 0;
}
