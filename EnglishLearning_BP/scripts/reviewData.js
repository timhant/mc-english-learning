// reviewData.js - Review catalog for words, phrases, and situation lines.
// Pure data module. No @minecraft/server imports, so Node tests can load it.

import { levels } from "./vocab/index.js";
import { phrasesByLevel } from "./phraseData.js";
import { allSituations } from "./sentenceData.js";
import { getAudioKey } from "./audioKeys.js";
import { getPhraseAudioKey } from "./phraseAudio.js";
import { getPhraseProgressKey } from "./phraseKeys.js";
import { hashKey, stateHash } from "./reviewLogic.js";
import { PHONICS_WORDS, SOUND_BY_ID, reviewKeyForWord } from "./phonicsData.js";

export const WORD_LEVELS = ["entities", "blocks", "items"];

function makeWordItem(word, level, category) {
  const key = "word:" + word.id;
  return Object.freeze({
    key,
    progressId: word.id,
    hash: stateHash(hashKey(key)),
    type: "word",
    level,
    en: word.en,
    cn: word.cn,
    phonetic: word.phonetic || "",
    audio: getAudioKey(word.id, category),
    category,
    tokens: Object.freeze(String(word.en).split(" ")),
  });
}

function makePhraseItem(phrase, level) {
  const key = getPhraseProgressKey(phrase);
  return Object.freeze({
    key,
    progressId: key,
    hash: stateHash(hashKey(key)),
    type: "phrase",
    level,
    en: phrase.en,
    cn: phrase.cn,
    phonetic: "",
    audio: getPhraseAudioKey(phrase.en),
    category: "",
    tokens: Object.freeze(String(phrase.en).toUpperCase().split(/\s+/)),
  });
}

function makePhonicsWordItem(word, level) {
  const key = reviewKeyForWord(word);
  return Object.freeze({
    key,
    progressId: key,
    hash: stateHash(hashKey(key)),
    type: "word",
    level,
    en: word.en,
    cn: word.cn,
    phonetic: word.phonemes
      .map((id) => (SOUND_BY_ID.get(id) || { grapheme: id }).grapheme)
      .join(" "),
    audio: word.audio,
    category: "phonics",
    tokens: Object.freeze(String(word.en).toUpperCase().split(/\s+/)),
  });
}

function makeSentenceItem(situation, line, index) {
  const key = "sentence:" + situation.id + ":" + index;
  return Object.freeze({
    key,
    progressId: key,
    hash: stateHash(hashKey(key)),
    type: "sentence",
    level: situation.level,
    en: line.en,
    cn: line.cn,
    phonetic: "",
    audio: "sentence." + situation.id + "." + index,
    category: "",
    tokens: Object.freeze(String(line.en).toUpperCase().split(/\s+/)),
    situationId: situation.id,
    speaker: line.speaker || "Narrator",
  });
}

function buildCatalog() {
  const items = [];

  const seenWords = new Set();
  for (let i = 0; i < levels.length; i++) {
    const level = i + 1;
    const lvl = levels[i];
    for (const category of WORD_LEVELS) {
      for (const word of lvl[category] || []) {
        if (seenWords.has(word.id)) continue;
        seenWords.add(word.id);
        items.push(makeWordItem(word, level, category));
      }
    }
  }

  const seenPhrases = new Set();
  for (let i = 0; i < levels.length; i++) {
    const level = i + 1;
    for (const phrase of phrasesByLevel["level" + level] || []) {
      const key = getPhraseProgressKey(phrase);
      if (seenPhrases.has(key)) continue;
      seenPhrases.add(key);
      items.push(makePhraseItem(phrase, level));
    }
  }

  for (const situation of allSituations) {
    for (let i = 0; i < situation.lines.length; i++) {
      items.push(makeSentenceItem(situation, situation.lines[i], i));
    }
  }

  // Phonics-only words join the review catalog. Words already present in the
  // vocab keep their original item, so hashes and review history stay stable.
  const seenKeys = new Set(items.map((item) => item.key));
  for (const word of PHONICS_WORDS) {
    const key = reviewKeyForWord(word);
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    items.push(makePhonicsWordItem(word, word.level));
  }

  return items;
}

export const REVIEW_ITEMS = Object.freeze(buildCatalog());

export const WORD_ITEMS = Object.freeze(REVIEW_ITEMS.filter((item) => item.type === "word"));

export const PHRASE_ITEMS = Object.freeze(REVIEW_ITEMS.filter((item) => item.type === "phrase"));

export const SENTENCE_ITEMS = Object.freeze(
  REVIEW_ITEMS.filter((item) => item.type === "sentence")
);

export const SENTENCE_BY_SITUATION = new Map();
for (const item of SENTENCE_ITEMS) {
  let list = SENTENCE_BY_SITUATION.get(item.situationId);
  if (!list) {
    list = [];
    SENTENCE_BY_SITUATION.set(item.situationId, list);
  }
  list.push(item);
}
for (const [id, list] of SENTENCE_BY_SITUATION) {
  SENTENCE_BY_SITUATION.set(id, Object.freeze(list));
}

export const REVIEW_BY_KEY = new Map(REVIEW_ITEMS.map((item) => [item.key, item]));

export const REVIEW_BY_HASH = new Map(REVIEW_ITEMS.map((item) => [item.hash, item]));

export function getReviewItem(key) {
  return REVIEW_BY_KEY.get(String(key)) || null;
}

export function getReviewCount() {
  return REVIEW_ITEMS.length;
}
