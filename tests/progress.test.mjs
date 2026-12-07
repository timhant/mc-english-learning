// tests/progress.test.mjs - Unit tests for compact progress serialization.
// Run with: node --test tests/progress.test.mjs

import test from "node:test";
import assert from "node:assert/strict";

import { levels } from "../EnglishLearning_BP/scripts/vocab/index.js";
import { phrasesByLevel } from "../EnglishLearning_BP/scripts/phraseData.js";
import { allSituations } from "../EnglishLearning_BP/scripts/sentenceData.js";
import { getPhraseProgressKey } from "../EnglishLearning_BP/scripts/phraseKeys.js";
import {
  progressHash,
  wordHash,
  phraseHash,
  situationHash,
  HASH_COLLISIONS,
} from "../EnglishLearning_BP/scripts/progressKeys.js";
import {
  encodeProgress,
  decodeProgress,
} from "../EnglishLearning_BP/scripts/progressCodec.js";

function fullProgress() {
  const p = {
    level: 5,
    unlocked: {},
    phrases: {},
    sentences: {},
    totalWords: 0,
    totalPhrases: 0,
    totalSentences: 0,
    quiz: {
      streak: 12,
      best: 20,
      lastDay: "2026-12-05",
      total: 34,
      lastCompletedAt: Date.UTC(2026, 11, 5),
    },
    name: "Tim Hant",
    lastSeen: Date.UTC(2026, 11, 5),
  };
  for (let i = 1; i <= 5; i++) {
    p.unlocked["level" + i] = [];
    p.phrases["level" + i] = [];
    p.sentences["level" + i] = [];
  }
  levels.forEach((level, index) => {
    for (const category of ["entities", "blocks", "items"]) {
      for (const word of level[category] || []) {
        p.unlocked["level" + (index + 1)].push(word.id);
      }
    }
  });
  for (let i = 1; i <= 5; i++) {
    for (const phrase of phrasesByLevel["level" + i] || []) {
      p.phrases["level" + i].push(getPhraseProgressKey(phrase));
    }
  }
  for (const situation of allSituations) {
    p.sentences["level" + situation.level].push(situation.id);
  }
  p.totalWords = Object.values(p.unlocked).reduce((n, list) => n + list.length, 0);
  p.totalPhrases = Object.values(p.phrases).reduce((n, list) => n + list.length, 0);
  p.totalSentences = Object.values(p.sentences).reduce((n, list) => n + list.length, 0);
  return p;
}

test("progress hashes are stable and collision free", () => {
  assert.equal(progressHash("w:minecraft:cow"), progressHash("w:minecraft:cow"));
  assert.match(progressHash("w:minecraft:cow").toString(16), /^[0-9a-f]{1,8}$/);
  assert.notEqual(wordHash("minecraft:cow"), wordHash("minecraft:pig"));
  assert.equal(HASH_COLLISIONS.length, 0, JSON.stringify(HASH_COLLISIONS));
});

test("full progress round trips through the packed format", () => {
  const progress = fullProgress();
  const encoded = encodeProgress(progress);
  assert.ok(encoded.startsWith("4:"));

  const size = Buffer.byteLength(encoded, "utf8");
  assert.ok(size < 6000, `packed progress is ${size} bytes`);
  assert.ok(size < Buffer.byteLength(JSON.stringify(progress), "utf8"));

  const decoded = decodeProgress(encoded);
  assert.ok(decoded);
  assert.equal(decoded.name, "Tim Hant");
  assert.equal(decoded.lastSeen, progress.lastSeen);
  assert.equal(decoded.level, 5);
  assert.equal(decoded.totalWords, progress.totalWords);
  assert.equal(decoded.totalPhrases, progress.totalPhrases);
  assert.equal(decoded.totalSentences, progress.totalSentences);
  assert.deepEqual(decoded.quiz, progress.quiz);

  assert.ok(decoded.unlocked.level1.includes("minecraft:cow"));
  assert.equal(decoded.phrases.level1.length, progress.phrases.level1.length);
  assert.equal(decoded.sentences.level1.length, progress.sentences.level1.length);
});

test("the chicken entity and item share one progress entry", () => {
  const progress = {
    level: 1,
    unlocked: { level1: ["minecraft:chicken", "minecraft:chicken"] },
    phrases: {},
    sentences: {},
    totalWords: 2,
    totalPhrases: 0,
    totalSentences: 0,
    quiz: {},
    name: "P",
    lastSeen: 0,
  };
  const decoded = decodeProgress(encodeProgress(progress));
  assert.equal(decoded.unlocked.level1.filter((id) => id === "minecraft:chicken").length, 1);
});

test("current JSON progress migrates without losing entries", () => {
  const progress = fullProgress();
  const decoded = decodeProgress(JSON.stringify(progress));
  assert.ok(decoded);
  assert.equal(decoded.totalWords, progress.totalWords);
  assert.equal(decoded.totalPhrases, progress.totalPhrases);
  assert.equal(decoded.totalSentences, progress.totalSentences);
  assert.equal(decoded.quiz.streak, 12);
});

test("unknown ids are dropped by the packed format", () => {
  const progress = {
    level: 1,
    unlocked: { level1: ["minecraft:cow", "minecraft:not_a_word"] },
    phrases: {},
    sentences: {},
    totalWords: 2,
    totalPhrases: 0,
    totalSentences: 0,
    quiz: {},
    name: "P",
    lastSeen: 0,
  };
  const decoded = decodeProgress(encodeProgress(progress));
  assert.deepEqual(decoded.unlocked.level1, ["minecraft:cow"]);
});

test("decode rejects bad progress input", () => {
  assert.equal(decodeProgress(undefined), null);
  assert.equal(decodeProgress(""), null);
  assert.equal(decodeProgress("not progress"), null);
  assert.equal(decodeProgress("3:!!!!"), null);
  assert.equal(decodeProgress("3:"), null);
});

test("phrase and situation hashes are distinct namespaces", () => {
  assert.notEqual(phraseHash("phrase:minecraft:zombie"), situationHash("phrase:minecraft:zombie"));
  assert.notEqual(wordHash("minecraft:cow"), phraseHash("minecraft:cow"));
});
