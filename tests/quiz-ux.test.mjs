// tests/quiz-ux.test.mjs - Unit tests for the v4.3.1 quiz UX changes.
// Run with: node --test tests/quiz-ux.test.mjs

import test from "node:test";
import assert from "node:assert/strict";

import {
  REVIEW_ITEMS,
  WORD_ITEMS,
  PHRASE_ITEMS,
  REVIEW_BY_KEY,
} from "../EnglishLearning_BP/scripts/reviewData.js";
import {
  Q,
  buildQuestion,
  mulberry32,
} from "../EnglishLearning_BP/scripts/quizQuestions.js";
import {
  displayWord,
  displayItemEn,
  REPLAY_BUTTON_LABEL,
} from "../EnglishLearning_BP/scripts/quizText.js";
import {
  REWARD_TYPES,
  REWARD_AMOUNT,
  findRewardType,
  pickReward,
} from "../EnglishLearning_BP/scripts/quizRewards.js";
import {
  BED_TIME_START,
  BED_TIME_END,
  shouldStartBedReview,
} from "../EnglishLearning_BP/scripts/bedTrigger.js";
import {
  LEARN_CARD_TYPE,
  LEARN_CARD_NAME,
  LEGACY_BOOK_TYPE,
  isLearnCardItem,
  isLegacyLearningItem,
} from "../EnglishLearning_BP/scripts/learnCard.js";
import { phrasesByLevel } from "../EnglishLearning_BP/scripts/phraseData.js";
import { getPhraseProgressKey } from "../EnglishLearning_BP/scripts/phraseKeys.js";

const ALL_KEYS = new Set(REVIEW_ITEMS.map((item) => item.key));

function ctxFor(item, seed) {
  return {
    catalog: REVIEW_ITEMS,
    learnedSet: new Set(ALL_KEYS),
    level: item.level,
    optionCount: item.level <= 2 ? 3 : 4,
    rng: mulberry32(seed),
    index: 1,
    total: 5,
  };
}

// ---------------------------------------------------------------- text case

test("word display uses normal case, not all caps", () => {
  assert.equal(displayWord("COW"), "cow");
  assert.equal(displayWord("OAK LOG"), "oak log");
  assert.equal(displayWord("TNT"), "TNT");
  assert.equal(displayWord("COOKED CHICKEN"), "cooked chicken");
});

test("phrase display keeps the authored sentence case", () => {
  const phrase = REVIEW_BY_KEY.get("phrase:minecraft:zombie");
  assert.ok(phrase);
  assert.equal(displayItemEn(phrase), phrase.en);
});

test("word options are not all caps", () => {
  for (const item of WORD_ITEMS) {
    for (const type of [Q.MEANING_WORD, Q.LISTEN_WORD]) {
      const question = buildQuestion(item, type, ctxFor(item, 42));
      assert.ok(question, `${item.key} ${type}: question is null`);
      for (const option of question.options) {
        assert.equal(option, displayWord(option), `${item.key} ${type}: option ${option} is not display case`);
      }
      assert.equal(question.options[question.correctIndex], displayWord(item.en));
    }
  }
});

test("letter questions show lower-case letters that match the word", () => {
  for (const item of WORD_ITEMS) {
    if (item.en.includes(" ")) continue;

    const first = buildQuestion(item, Q.FIRST_LETTER, ctxFor(item, 7));
    assert.ok(first);
    for (const option of first.options) {
      assert.match(option, /^[a-z]$/);
    }
    assert.equal(first.options[first.correctIndex], item.tokens[0][0].toLowerCase());

    const missing = buildQuestion(item, Q.MISSING_LETTER, ctxFor(item, 7));
    if (!missing) {
      assert.ok(!/[AEIOU]/.test(item.en), `${item.key}: unexpected null`);
      continue;
    }
    const letters = missing.prompt.split(" ");
    const index = letters.indexOf("_");
    letters[index] = missing.options[missing.correctIndex];
    assert.equal(letters.join(""), item.en.toLowerCase());
  }
});

test("multi-word entries never get single-letter questions", () => {
  for (const item of WORD_ITEMS) {
    if (!item.en.includes(" ")) continue;
    for (const type of [Q.FIRST_LETTER, Q.MISSING_LETTER]) {
      assert.equal(
        buildQuestion(item, type, ctxFor(item, 1)),
        null,
        `${item.key} ${type}: multi-word entry got a single-letter question`
      );
    }
  }
});

test("replay button label has no unsupported emoji", () => {
  assert.equal(REPLAY_BUTTON_LABEL, "再听一次");
  assert.ok(!REPLAY_BUTTON_LABEL.includes("🔁"));
});

// ---------------------------------------------------------------- audio

test("meaning-to-word questions play the Chinese prompt", () => {
  const item = REVIEW_BY_KEY.get("word:minecraft:cow");
  const question = buildQuestion(item, Q.MEANING_WORD, ctxFor(item, 3));
  assert.ok(question);
  assert.equal(question.audioKey, item.audio);
  assert.equal(question.audioLang, "cn");
  assert.ok(question.audioRepeat >= 1);
});

test("listening questions still play English", () => {
  const item = REVIEW_BY_KEY.get("word:minecraft:cow");
  for (const type of [Q.LISTEN_WORD, Q.LISTEN_MEANING, Q.FIRST_LETTER, Q.MISSING_LETTER]) {
    const question = buildQuestion(item, type, ctxFor(item, 3));
    assert.ok(question, `${type}: question is null`);
    assert.equal(question.audioLang, "en");
  }
});

// ---------------------------------------------------------------- rewards

test("reward catalog has food, rare mineral and fuel pools", () => {
  assert.deepEqual(REWARD_TYPES.map((type) => type.id), ["food", "rare_mineral", "fuel"]);
  for (const type of REWARD_TYPES) {
    assert.ok(type.items.length >= 3, `${type.id}: pool too small`);
    for (const itemId of type.items) {
      assert.match(itemId, /^minecraft:[a-z0-9_]+$/, `${type.id}: bad item ${itemId}`);
    }
  }
});

test("reward selection is deterministic and gives five items", () => {
  for (const type of REWARD_TYPES) {
    const first = pickReward(type.id, mulberry32(9));
    const second = pickReward(type.id, mulberry32(9));
    assert.deepEqual(first, second);
    assert.equal(first.typeId, type.id);
    assert.equal(first.amount, REWARD_AMOUNT);
    assert.equal(first.amount, 5);
    assert.ok(type.items.includes(first.itemId));
  }
  assert.equal(pickReward("missing", mulberry32(1)), null);
  assert.equal(findRewardType("fuel").id, "fuel");
});

// ---------------------------------------------------------------- bed trigger

test("bed review only starts at night in the overworld with due items", () => {
  const base = {
    enabled: true,
    blockId: "minecraft:bed",
    dimensionId: "minecraft:overworld",
    isSneaking: false,
    hasSession: false,
    due: 3,
    learned: 5,
    minLearned: 3,
    timeOfDay: BED_TIME_START + 100,
    graceActive: false,
  };
  assert.equal(shouldStartBedReview(base), true);

  assert.equal(shouldStartBedReview({ ...base, blockId: "minecraft:chest" }), false);
  assert.equal(shouldStartBedReview({ ...base, dimensionId: "minecraft:nether" }), false);
  assert.equal(shouldStartBedReview({ ...base, isSneaking: true }), false);
  assert.equal(shouldStartBedReview({ ...base, hasSession: true }), false);
  assert.equal(shouldStartBedReview({ ...base, due: 0 }), false);
  assert.equal(shouldStartBedReview({ ...base, learned: 2 }), false);
  assert.equal(shouldStartBedReview({ ...base, timeOfDay: BED_TIME_START - 1 }), false);
  assert.equal(shouldStartBedReview({ ...base, timeOfDay: BED_TIME_END }), false);
  assert.equal(shouldStartBedReview({ ...base, graceActive: true }), false);
  assert.equal(shouldStartBedReview({ ...base, enabled: false }), false);
});

// ---------------------------------------------------------------- quiz book

test("learning card identity uses the custom item type", () => {
  assert.equal(LEARN_CARD_TYPE, "eng:phonics_card");
  assert.equal(isLearnCardItem({ typeId: LEARN_CARD_TYPE }), true);
  assert.equal(isLearnCardItem({ typeId: LEGACY_BOOK_TYPE }), false);
  assert.equal(isLearnCardItem({ typeId: "minecraft:written_book", nameTag: LEARN_CARD_NAME }), false);
  assert.equal(isLearnCardItem(null), false);
  assert.equal(isLearnCardItem(undefined), false);
});

test("legacy learning items are detected for replacement", () => {
  assert.equal(isLegacyLearningItem({ typeId: LEGACY_BOOK_TYPE }), true);
  assert.equal(isLegacyLearningItem({ typeId: "minecraft:written_book", nameTag: "§a英语复习书" }), true);
  assert.equal(isLegacyLearningItem({ typeId: "minecraft:written_book", nameTag: "§b自然拼读卡" }), true);
  assert.equal(isLegacyLearningItem({ typeId: "minecraft:written_book", nameTag: "日记" }), false);
  assert.equal(isLegacyLearningItem({ typeId: LEARN_CARD_TYPE }), false);
  assert.equal(isLegacyLearningItem(null), false);
});


// ---------------------------------------------------------------- phrase keys

test("phrase progress keys are unique", () => {
  const keys = new Set();
  const glowstone = [];
  for (const level of Object.keys(phrasesByLevel)) {
    for (const phrase of phrasesByLevel[level]) {
      const key = getPhraseProgressKey(phrase);
      assert.ok(!keys.has(key), `duplicate phrase progress key: ${key}`);
      keys.add(key);
      if (phrase.block === "minecraft:glowstone") glowstone.push(phrase);
    }
  }

  assert.equal(glowstone.length, 1);
  assert.equal(keys.size, PHRASE_ITEMS.length);
  assert.equal(keys.has("phrase:minecraft:chicken"), true);
  assert.equal(keys.has("phrase:minecraft:chicken:food"), true);
  assert.equal(keys.has("phrase:minecraft:cobblestone"), true);
  assert.equal(keys.has("phrase:minecraft:cobblestone:place"), true);
});
