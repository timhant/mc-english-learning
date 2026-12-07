// progressCodec.js - Compact progress serialization.
// Pure module. No @minecraft/server imports, so Node tests can load it.

import { bytesToBase64, base64ToBytes } from "./reviewLogic.js";
import {
  wordHash,
  phraseHash,
  situationHash,
  WORD_BY_HASH,
  PHRASE_BY_HASH,
  SITUATION_BY_HASH,
} from "./progressKeys.js";

const VERSION = 4;
const LEGACY_VERSION = 3;
const MAX_LEVEL = 5;

function defaultQuiz() {
  return { streak: 0, best: 0, lastDay: "", total: 0, lastCompletedAt: 0 };
}

export function emptyProgress() {
  return {
    level: 1,
    stage: 0,
    unlocked: { level1: [], level2: [], level3: [], level4: [], level5: [] },
    phrases: { level1: [], level2: [], level3: [], level4: [], level5: [] },
    sentences: { level1: [], level2: [], level3: [], level4: [], level5: [] },
    totalWords: 0,
    totalPhrases: 0,
    totalSentences: 0,
    quiz: defaultQuiz(),
    name: "",
    lastSeen: 0,
  };
}

function normalizeList(value) {
  return Array.isArray(value) ? value : [];
}

/** Normalize a parsed JSON progress object into the current in-memory shape. */
export function normalizeProgress(value) {
  const p = value && typeof value === "object" ? value : {};
  const out = emptyProgress();

  out.level = Math.max(1, Math.min(MAX_LEVEL, Math.floor(Number(p.level) || 1)));
  out.stage = Math.max(0, Math.min(3, Math.floor(Number(p.stage) || 0)));
  out.name = typeof p.name === "string" ? p.name : "";
  out.lastSeen = Number(p.lastSeen) || 0;

  out.unlocked = {};
  out.phrases = {};
  out.sentences = {};
  for (let i = 1; i <= MAX_LEVEL; i++) {
    const key = "level" + i;
    out.unlocked[key] = normalizeList(p.unlocked && p.unlocked[key]);
    out.phrases[key] = normalizeList(p.phrases && p.phrases[key]);
    out.sentences[key] = normalizeList(p.sentences && p.sentences[key]);
  }

  out.totalWords = Math.max(0, Math.floor(Number(p.totalWords) || 0));
  out.totalPhrases = Math.max(0, Math.floor(Number(p.totalPhrases) || 0));
  out.totalSentences = Math.max(0, Math.floor(Number(p.totalSentences) || 0));

  const quiz = p.quiz && typeof p.quiz === "object" ? p.quiz : {};
  out.quiz = {
    streak: Math.max(0, Math.floor(Number(quiz.streak) || 0)),
    best: Math.max(0, Math.floor(Number(quiz.best) || 0)),
    lastDay: typeof quiz.lastDay === "string" ? quiz.lastDay : "",
    total: Math.max(0, Math.floor(Number(quiz.total) || 0)),
    lastCompletedAt: Number(quiz.lastCompletedAt) || 0,
  };

  return out;
}

// --- byte helpers ---

function pushU16(bytes, value) {
  const v = Math.max(0, Math.min(0xffff, Math.floor(value) || 0));
  bytes.push((v >>> 8) & 255, v & 255);
}

function pushU32(bytes, value) {
  const v = Math.max(0, Math.min(0xffffffff, Math.floor(value) || 0));
  bytes.push((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255);
}

function readU16(bytes, offset) {
  return (bytes[offset] << 8) | bytes[offset + 1];
}

function readU32(bytes, offset) {
  return (
    ((bytes[offset] << 24) |
      (bytes[offset + 1] << 16) |
      (bytes[offset + 2] << 8) |
      bytes[offset + 3]) >>>
    0
  );
}

function pushText(bytes, text, maxBytes) {
  const encoded = utf8Encode(String(text == null ? "" : text));
  const length = Math.min(maxBytes, encoded.length);
  bytes.push(length);
  for (let i = 0; i < length; i++) bytes.push(encoded[i]);
}

function readText(bytes, offset, length) {
  return utf8Decode(bytes.slice(offset, offset + length));
}

function utf8Encode(text) {
  const out = [];
  for (const char of text) {
    const cp = char.codePointAt(0);
    if (cp < 0x80) {
      out.push(cp);
    } else if (cp < 0x800) {
      out.push(0xc0 | (cp >> 6), 0x80 | (cp & 63));
    } else if (cp < 0x10000) {
      out.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
    } else {
      out.push(
        0xf0 | (cp >> 18),
        0x80 | ((cp >> 12) & 63),
        0x80 | ((cp >> 6) & 63),
        0x80 | (cp & 63)
      );
    }
  }
  return out;
}

function utf8Decode(bytes) {
  let out = "";
  let i = 0;
  while (i < bytes.length) {
    const b = bytes[i++];
    if (b < 0x80) {
      out += String.fromCharCode(b);
    } else if (b < 0xe0) {
      out += String.fromCharCode(((b & 31) << 6) | (bytes[i++] & 63));
    } else if (b < 0xf0) {
      out += String.fromCharCode(
        ((b & 15) << 12) | ((bytes[i++] & 63) << 6) | (bytes[i++] & 63)
      );
    } else {
      const cp =
        ((b & 7) << 18) |
        ((bytes[i++] & 63) << 12) |
        ((bytes[i++] & 63) << 6) |
        (bytes[i++] & 63);
      out += String.fromCodePoint(cp);
    }
  }
  return out;
}

function collectHashes(progress) {
  const words = [];
  const phrases = [];
  const sentences = [];
  const seenWords = new Set();
  const seenPhrases = new Set();
  const seenSentences = new Set();
  for (let i = 1; i <= MAX_LEVEL; i++) {
    const key = "level" + i;
    for (const id of progress.unlocked[key] || []) {
      const hash = wordHash(id);
      if (seenWords.has(hash)) continue;
      seenWords.add(hash);
      words.push(hash);
    }
    for (const id of progress.phrases[key] || []) {
      const hash = phraseHash(id);
      if (seenPhrases.has(hash)) continue;
      seenPhrases.add(hash);
      phrases.push(hash);
    }
    for (const id of progress.sentences[key] || []) {
      const hash = situationHash(id);
      if (seenSentences.has(hash)) continue;
      seenSentences.add(hash);
      sentences.push(hash);
    }
  }
  return { words, phrases, sentences };
}

export function encodeProgress(progress) {
  const p = normalizeProgress(progress);
  const { words, phrases, sentences } = collectHashes(p);

  const bytes = [];
  bytes.push(VERSION);
  bytes.push(Math.max(0, Math.min(3, Math.floor(p.stage) || 0)));
  pushText(bytes, p.name, 255);
  pushU32(bytes, Math.floor(p.lastSeen / 60000));
  bytes.push(Math.max(1, Math.min(MAX_LEVEL, p.level)));
  pushU32(bytes, p.totalWords);
  pushU16(bytes, p.totalPhrases);
  pushU16(bytes, p.totalSentences);
  pushU16(bytes, p.quiz.streak);
  pushU16(bytes, p.quiz.best);
  pushText(bytes, p.quiz.lastDay, 32);
  pushU16(bytes, p.quiz.total);
  pushU32(bytes, Math.floor(p.quiz.lastCompletedAt / 60000));

  pushU16(bytes, words.length);
  pushU16(bytes, phrases.length);
  pushU16(bytes, sentences.length);
  for (const hash of words) pushU32(bytes, hash);
  for (const hash of phrases) pushU32(bytes, hash);
  for (const hash of sentences) pushU32(bytes, hash);

  return VERSION + ":" + bytesToBase64(bytes);
}

function bucketPut(bucket, level, value) {
  const key = "level" + Math.max(1, Math.min(MAX_LEVEL, level));
  if (!bucket[key].includes(value)) bucket[key].push(value);
}

export function decodeProgress(raw) {
  if (typeof raw !== "string") return null;
  const text = raw.trim();
  if (!text) return null;

  if (text.startsWith("{")) {
    try {
      return normalizeProgress(JSON.parse(text));
    } catch (e) {
      return null;
    }
  }

  const isCurrent = text.startsWith(VERSION + ":");
  const isLegacy = text.startsWith(LEGACY_VERSION + ":");
  if (!isCurrent && !isLegacy) return null;
  const version = isCurrent ? VERSION : LEGACY_VERSION;

  let bytes;
  try {
    bytes = base64ToBytes(text.slice(2));
  } catch (e) {
    return null;
  }

  let offset = 0;
  const need = (count) => {
    if (offset + count > bytes.length) throw new Error("truncated");
  };

  try {
    need(1);
    if (bytes[offset++] !== version) return null;

    let stage = 0;
    if (version >= 4) {
      need(1);
      stage = bytes[offset++];
    }

    need(1);
    const nameLength = bytes[offset++];
    need(nameLength);
    const name = readText(bytes, offset, nameLength);
    offset += nameLength;

    need(4);
    const lastSeen = readU32(bytes, offset) * 60000;
    offset += 4;

    need(1);
    const level = bytes[offset++];
    need(4);
    const totalWords = readU32(bytes, offset);
    offset += 4;
    need(2);
    const totalPhrases = readU16(bytes, offset);
    offset += 2;
    need(2);
    const totalSentences = readU16(bytes, offset);
    offset += 2;
    need(2);
    const streak = readU16(bytes, offset);
    offset += 2;
    need(2);
    const best = readU16(bytes, offset);
    offset += 2;
    need(1);
    const dayLength = bytes[offset++];
    need(dayLength);
    const lastDay = readText(bytes, offset, dayLength);
    offset += dayLength;
    need(2);
    const quizTotal = readU16(bytes, offset);
    offset += 2;
    need(4);
    const lastCompletedAt = readU32(bytes, offset) * 60000;
    offset += 4;

    need(2);
    const wordCount = readU16(bytes, offset);
    offset += 2;
    need(2);
    const phraseCount = readU16(bytes, offset);
    offset += 2;
    need(2);
    const sentenceCount = readU16(bytes, offset);
    offset += 2;

    const progress = emptyProgress();
    progress.name = name;
    progress.stage = Math.max(0, Math.min(3, stage));
    progress.lastSeen = lastSeen;
    progress.level = Math.max(1, Math.min(MAX_LEVEL, level || 1));
    progress.quiz = {
      streak,
      best,
      lastDay,
      total: quizTotal,
      lastCompletedAt,
    };

    for (let i = 0; i < wordCount; i++) {
      need(4);
      const info = WORD_BY_HASH.get(readU32(bytes, offset));
      offset += 4;
      if (info) bucketPut(progress.unlocked, info.level, info.id);
    }
    for (let i = 0; i < phraseCount; i++) {
      need(4);
      const info = PHRASE_BY_HASH.get(readU32(bytes, offset));
      offset += 4;
      if (info) bucketPut(progress.phrases, info.level, info.key);
    }
    for (let i = 0; i < sentenceCount; i++) {
      need(4);
      const info = SITUATION_BY_HASH.get(readU32(bytes, offset));
      offset += 4;
      if (info) bucketPut(progress.sentences, info.level, info.id);
    }

    progress.totalWords = countLists(progress.unlocked);
    progress.totalPhrases = countLists(progress.phrases);
    progress.totalSentences = countLists(progress.sentences);

    // Keep the stored totals if the catalog lost entries.
    if (progress.totalWords < totalWords) progress.totalWords = totalWords;
    if (progress.totalPhrases < totalPhrases) progress.totalPhrases = totalPhrases;
    if (progress.totalSentences < totalSentences) {
      progress.totalSentences = totalSentences;
    }

    return progress;
  } catch (e) {
    return null;
  }
}

function countLists(bucket) {
  let total = 0;
  for (let i = 1; i <= MAX_LEVEL; i++) total += (bucket["level" + i] || []).length;
  return total;
}
