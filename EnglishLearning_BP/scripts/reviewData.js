// reviewData.js - Review catalog for words and phrases.
// Pure data module. No @minecraft/server imports, so Node tests can load it.

import { levels } from "./vocab/index.js";
import { phrasesByLevel } from "./phraseData.js";
import { getAudioKey } from "./audioKeys.js";
import { getPhraseAudioKey } from "./phraseAudio.js";
import { getPhraseProgressKey } from "./phraseKeys.js";
import { hashKey } from "./reviewLogic.js";

export const WORD_LEVELS = ["entities", "blocks", "items"];

function makeWordItem(word, level, category) {
  const key = "word:" + word.id;
  return Object.freeze({
    key,
    progressId: word.id,
    hash: hashKey(key),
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
    hash: hashKey(key),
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

  return items;
}

export const REVIEW_ITEMS = Object.freeze(buildCatalog());

export const WORD_ITEMS = Object.freeze(REVIEW_ITEMS.filter((item) => item.type === "word"));

export const PHRASE_ITEMS = Object.freeze(REVIEW_ITEMS.filter((item) => item.type === "phrase"));

export const REVIEW_BY_KEY = new Map(REVIEW_ITEMS.map((item) => [item.key, item]));

export const REVIEW_BY_HASH = new Map(REVIEW_ITEMS.map((item) => [item.hash, item]));

export function getReviewItem(key) {
  return REVIEW_BY_KEY.get(String(key)) || null;
}

export function getReviewCount() {
  return REVIEW_ITEMS.length;
}
