// reviewLogic.js - Pure review state, hashing, scheduling and streak logic.
// This module must not import @minecraft/server. Tests load it in Node.js.

export const STATE_VERSION = 1;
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

/**
 * Decode a stored state string. Every failure mode returns an empty state.
 */
export function decodeState(raw) {
  const empty = createState();
  if (typeof raw !== "string") return empty;

  const text = raw.trim();
  if (!text) return empty;

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    return empty;
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return empty;
  if (parsed.v !== STATE_VERSION) return empty;
  if (!parsed.s || typeof parsed.s !== "object" || Array.isArray(parsed.s)) return empty;

  const s = new Map();
  for (const hash of Object.keys(parsed.s)) {
    if (!hash || hash.length > 16) continue;
    const entry = parseEntry(parsed.s[hash]);
    if (!entry) continue;
    s.set(hash, entry);
  }

  return { v: STATE_VERSION, s };
}

export function encodeState(state) {
  const s = {};
  const hashes = Array.from(state.s.keys()).sort();
  for (const hash of hashes) {
    const entry = state.s.get(hash);
    s[hash] = entry.box + ":" + Math.floor(entry.dueMs / 60000);
  }
  return JSON.stringify({ v: STATE_VERSION, s });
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
    const item = byKey.get(key);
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
