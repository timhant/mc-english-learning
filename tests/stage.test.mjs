// tests/stage.test.mjs - Unit tests for age-based content stages.
// Run with: node --test tests/stage.test.mjs

import test from "node:test";
import assert from "node:assert/strict";

import {
  STAGE_FOLLOW_CONFIG,
  STAGE_NOUNS,
  STAGE_PHRASES,
  STAGE_SENTENCES,
  stageFromAge,
  effectiveStage,
  stageLabel,
  stageDescription,
  parseStage,
} from "../EnglishLearning_BP/scripts/stage.js";
import {
  encodeProgress,
  decodeProgress,
  emptyProgress,
} from "../EnglishLearning_BP/scripts/progressCodec.js";

// v4.7.2 encoder output: version 3, one word, one phrase, one sentence.
const V3_FIXTURE =
  "3:AwFQAcjbAAIAAAABAAEAAQADAAUKMjAyNi0xMi0wNQAHAcjbAAABAAEAAX9lXhbrtYxNlN238w==";

test("child ages map to the three stages", () => {
  assert.equal(stageFromAge(5), STAGE_NOUNS);
  assert.equal(stageFromAge(7), STAGE_NOUNS);
  assert.equal(stageFromAge(8), STAGE_PHRASES);
  assert.equal(stageFromAge(10), STAGE_PHRASES);
  assert.equal(stageFromAge(11), STAGE_SENTENCES);
  assert.equal(stageFromAge(12), STAGE_SENTENCES);
});

test("disabled or invalid ages follow the default", () => {
  assert.equal(stageFromAge(0), STAGE_FOLLOW_CONFIG);
  assert.equal(stageFromAge(-1), STAGE_FOLLOW_CONFIG);
  assert.equal(stageFromAge("abc"), STAGE_FOLLOW_CONFIG);
  assert.equal(stageFromAge(undefined), STAGE_FOLLOW_CONFIG);
});

test("an explicit stage overrides the configured age", () => {
  assert.equal(effectiveStage(2, 6), STAGE_PHRASES);
  assert.equal(effectiveStage(1, 11), STAGE_NOUNS);
  assert.equal(effectiveStage(0, 6), STAGE_NOUNS);
  assert.equal(effectiveStage(0, 9), STAGE_PHRASES);
  assert.equal(effectiveStage(0, 11), STAGE_SENTENCES);
  assert.equal(effectiveStage(0, 0), STAGE_SENTENCES);
  assert.equal(effectiveStage(9, 11), STAGE_SENTENCES);
});

test("stage labels and descriptions are defined", () => {
  assert.equal(stageLabel(STAGE_NOUNS), "名词");
  assert.equal(stageLabel(STAGE_PHRASES), "名词 + 短语");
  assert.equal(stageLabel(STAGE_SENTENCES), "全部内容");
  assert.ok(stageDescription(STAGE_NOUNS).includes("不触发短语"));
  assert.ok(stageDescription(STAGE_PHRASES).includes("不触发情景"));
});

test("command text parses to a stage", () => {
  assert.equal(parseStage("auto"), STAGE_FOLLOW_CONFIG);
  assert.equal(parseStage("0"), STAGE_FOLLOW_CONFIG);
  assert.equal(parseStage("nouns"), STAGE_NOUNS);
  assert.equal(parseStage("1"), STAGE_NOUNS);
  assert.equal(parseStage("名词"), STAGE_NOUNS);
  assert.equal(parseStage("phrases"), STAGE_PHRASES);
  assert.equal(parseStage("2"), STAGE_PHRASES);
  assert.equal(parseStage("all"), STAGE_SENTENCES);
  assert.equal(parseStage("3"), STAGE_SENTENCES);
  assert.equal(parseStage("全部"), STAGE_SENTENCES);
  assert.equal(parseStage("nonsense"), null);
  assert.equal(parseStage(""), null);
  assert.equal(parseStage(undefined), null);
});

test("packed progress carries the stage and defaults to follow config", () => {
  const progress = emptyProgress();
  progress.name = "P";
  progress.level = 2;
  progress.stage = STAGE_PHRASES;
  progress.lastSeen = Date.UTC(2026, 11, 5);
  progress.unlocked.level1.push("minecraft:cow");

  const encoded = encodeProgress(progress);
  assert.ok(encoded.startsWith("4:"), encoded);
  const decoded = decodeProgress(encoded);
  assert.ok(decoded);
  assert.equal(decoded.stage, STAGE_PHRASES);
  assert.deepEqual(decoded.unlocked.level1, ["minecraft:cow"]);
});

test("v3 packed progress migrates to the follow-config stage", () => {
  const decoded = decodeProgress(V3_FIXTURE);
  assert.ok(decoded);
  assert.equal(decoded.stage, STAGE_FOLLOW_CONFIG);
  assert.equal(decoded.level, 2);
  assert.equal(decoded.name, "P");
  assert.equal(decoded.totalWords, 1);
  assert.equal(decoded.totalPhrases, 1);
  assert.equal(decoded.totalSentences, 1);
  assert.deepEqual(decoded.unlocked.level1, ["minecraft:cow"]);
  assert.deepEqual(decoded.phrases.level1, ["phrase:minecraft:zombie"]);
  assert.deepEqual(decoded.sentences.level1, ["join_welcome"]);
});

test("legacy JSON progress migrates to the follow-config stage", () => {
  const decoded = decodeProgress(
    JSON.stringify({
      level: 3,
      name: "P",
      unlocked: { level1: ["minecraft:cow"] },
      phrases: {},
      sentences: {},
      totalWords: 1,
      quiz: { streak: 2 },
    })
  );
  assert.ok(decoded);
  assert.equal(decoded.stage, STAGE_FOLLOW_CONFIG);
  assert.equal(decoded.level, 3);
  assert.equal(decoded.quiz.streak, 2);
});

test("out-of-range stages are clamped to the highest stage", () => {
  const progress = emptyProgress();
  progress.stage = 9;
  const decoded = decodeProgress(encodeProgress(progress));
  assert.equal(decoded.stage, STAGE_SENTENCES);
});
