// tests/quiz.test.mjs - Unit tests for v4.3 review catalog, state and question generation.
// Run with: node --test tests/quiz.test.mjs

import test from "node:test";
import assert from "node:assert/strict";

import {
  REVIEW_ITEMS,
  WORD_ITEMS,
  PHRASE_ITEMS,
  SENTENCE_ITEMS,
  SENTENCE_BY_SITUATION,
  REVIEW_BY_KEY,
} from "../EnglishLearning_BP/scripts/reviewData.js";
import {
  BOX_INTERVALS_MS,
  hashKey,
  stateHash,
  createState,
  decodeState,
  encodeState,
  syncLearned,
  selectDue,
  countDue,
  applyAnswer,
  dueSummary,
  dayString,
  applyStreak,
  isStreakMilestone,
} from "../EnglishLearning_BP/scripts/reviewLogic.js";
import {
  Q,
  ENGLISH_OPTION_TYPES,
  LISTENING_TYPES,
  CHINESE_OPTION_TYPES,
  buildQuestion,
  planSession,
  mulberry32,
} from "../EnglishLearning_BP/scripts/quizQuestions.js";
import { displayWord } from "../EnglishLearning_BP/scripts/quizText.js";

const ALL_KEYS = new Set(REVIEW_ITEMS.map((item) => item.key));

function optionCount(item) {
  if (item.type === "phrase" || item.type === "sentence") return 3;
  return item.level <= 2 ? 3 : 4;
}

function ctxFor(item, seed, learnedSet) {
  return {
    catalog: REVIEW_ITEMS,
    learnedSet: learnedSet || new Set(ALL_KEYS),
    level: item.level,
    optionCount: optionCount(item),
    rng: mulberry32(seed),
    index: 1,
    total: 5,
  };
}

function countType(questions, types) {
  return questions.filter((question) => types.includes(question.type)).length;
}

function assertQuestionShape(question, item, type) {
  assert.ok(question, `${item.key} ${type}: question is null`);
  assert.equal(question.key, item.key);
  assert.equal(question.type, type);
  assert.ok(Array.isArray(question.options));
  assert.equal(question.options.length, optionCount(item));
  assert.ok(question.correctIndex >= 0 && question.correctIndex < question.options.length);
  assert.equal(new Set(question.options).size, question.options.length);
  assert.equal(question.options.filter((option) => option === question.options[question.correctIndex]).length, 1);

  if (type === Q.MEANING_WORD || type === Q.LISTEN_WORD) {
    assert.equal(question.options[question.correctIndex], displayWord(item.en));
  }
  if (
    type === Q.LISTEN_MEANING ||
    type === Q.PHRASE_MEANING ||
    type === Q.LISTEN_PHRASE ||
    type === Q.SENTENCE_MEANING
  ) {
    assert.equal(question.options[question.correctIndex], item.cn);
  }
  if (type === Q.SENTENCE_WORD) {
    assert.ok(question.prompt.includes("____"), `${item.key}: blank is missing`);
    assert.match(question.options[question.correctIndex], /^[a-z']{3,}$/);
  }
  if (type === Q.FIRST_LETTER) {
    assert.equal(question.options[question.correctIndex], item.tokens[0][0].toLowerCase());
  }
}

// ---------------------------------------------------------------- catalog

test("catalog has the expected size and types", () => {
  assert.equal(REVIEW_ITEMS.length, 1060);
  assert.equal(WORD_ITEMS.length, 733);
  assert.equal(PHRASE_ITEMS.length, 155);
  assert.equal(SENTENCE_ITEMS.length, 172);
});

test("catalog keys and hashes are unique", () => {
  const keys = new Set();
  const hashes = new Set();
  for (const item of REVIEW_ITEMS) {
    assert.ok(!keys.has(item.key), `duplicate key ${item.key}`);
    keys.add(item.key);
    assert.ok(!hashes.has(item.hash), `duplicate hash ${item.hash}`);
    hashes.add(item.hash);
  }
});

test("every catalog item has the required fields", () => {
  for (const item of REVIEW_ITEMS) {
    for (const field of ["key", "progressId", "hash", "type", "level", "en", "cn", "audio", "tokens"]) {
      assert.ok(item[field] !== undefined && item[field] !== null, `${item.key}: missing ${field}`);
    }
    assert.ok(item.level >= 1 && item.level <= 5);
    assert.ok(item.tokens.length >= 1);
    if (item.type === "word") {
      assert.ok(item.phonetic, `${item.key}: missing phonetic`);
      assert.ok(item.category, `${item.key}: missing category`);
    }
    if (item.type === "phrase" || item.type === "sentence") {
      assert.equal(item.phonetic, "");
    }
  }
});

test("chicken keeps the entity audio, not raw chicken", () => {
  const chicken = REVIEW_BY_KEY.get("word:minecraft:chicken");
  assert.ok(chicken);
  assert.equal(chicken.en, "CHICKEN");
  assert.equal(chicken.audio, "chicken");
});

test("hash function is frozen", () => {
  assert.equal(hashKey("word:minecraft:cow"), "1bhwj0rn0jd");
  assert.equal(hashKey("phrase:minecraft:zombie"), "20r8zxektwn");
  assert.equal(hashKey("word:minecraft:oak_log"), "1dwhdq0j52");
});

// ---------------------------------------------------------------- state

test("state encode and decode round trip", () => {
  const state = createState();
  const now = Date.UTC(2026, 11, 5, 0, 0, 0);
  state.s.set(stateHash("abc"), { box: 2, dueMs: now + 123 * 60000 });
  state.s.set(stateHash("def"), { box: 5, dueMs: now + 456 * 60000 });

  const encoded = encodeState(state);
  assert.ok(encoded.startsWith("3:"));
  const decoded = decodeState(encoded);
  assert.equal(decoded.v, 3);
  assert.equal(decoded.s.size, 2);
  assert.equal(decoded.s.get(stateHash("abc")).box, 2);
  assert.equal(decoded.s.get(stateHash("abc")).dueMs, now + 123 * 60000);
});

test("packed state is smaller than the old JSON format", () => {
  const state = createState();
  const now = Date.UTC(2026, 11, 5, 0, 0, 0);
  for (const item of REVIEW_ITEMS) {
    state.s.set(item.hash, { box: 5, dueMs: now + 30 * 24 * 60 * 60000 });
  }
  const packed = encodeState(state);
  const json = JSON.stringify({
    v: 1,
    s: Object.fromEntries(
      REVIEW_ITEMS.map((item) => [item.hash, "5:" + Math.floor((now + 30 * 24 * 60 * 60000) / 60000)])
    ),
  });
  assert.ok(Buffer.byteLength(packed, "utf8") < 16000, `packed size ${Buffer.byteLength(packed, "utf8")}`);
  assert.ok(Buffer.byteLength(packed, "utf8") < Buffer.byteLength(json, "utf8"));
  assert.equal(decodeState(packed).s.size, REVIEW_ITEMS.length);
});

test("decode tolerates bad input", () => {
  assert.equal(decodeState(undefined).s.size, 0);
  assert.equal(decodeState(null).s.size, 0);
  assert.equal(decodeState("").s.size, 0);
  assert.equal(decodeState("not json").s.size, 0);
  assert.equal(decodeState("{}").s.size, 0);
  assert.equal(decodeState(JSON.stringify({ v: 99, s: {} })).s.size, 0);
  assert.equal(decodeState(JSON.stringify({ v: 1, s: [] })).s.size, 0);
  assert.equal(decodeState(JSON.stringify({ v: 1, s: { a: "x" } })).s.size, 0);
});

test("decode clamps box and accepts the legacy array shape", () => {
  const clamped = decodeState(JSON.stringify({ v: 1, s: { a: "9:100" } }));
  assert.equal(clamped.s.get(stateHash("a")).box, 5);

  const legacy = decodeState(JSON.stringify({ v: 1, s: { a: [2, 120000] } }));
  assert.equal(legacy.s.get(stateHash("a")).box, 2);
  assert.equal(legacy.s.get(stateHash("a")).dueMs, 120000);
});

test("legacy JSON state migrates every catalog item", () => {
  const now = Date.UTC(2026, 11, 5);
  const legacy = { v: 1, s: {} };
  for (const item of REVIEW_ITEMS) {
    legacy.s[hashKey(item.key)] = "5:" + Math.floor((now + 30 * 86400000) / 60000);
  }
  const decoded = decodeState(JSON.stringify(legacy));
  assert.equal(decoded.s.size, REVIEW_ITEMS.length);
  for (const item of REVIEW_ITEMS) {
    assert.ok(decoded.s.has(item.hash), `${item.key}: migration lost the entry`);
  }
});

test("state hash is deterministic and 40-bit", () => {
  assert.match(stateHash("1bhwj0rn0jd"), /^[0-9a-f]{10}$/);
  assert.equal(stateHash("1bhwj0rn0jd"), stateHash("1bhwj0rn0jd"));
  assert.notEqual(stateHash("1bhwj0rn0jd"), stateHash("1bhwj0rn0je"));
});

test("syncLearned adds learned keys and removes stale hashes", () => {
  const state = createState();
  state.s.set("stale", { box: 0, dueMs: 0 });
  const now = 1_000_000_000;
  const cow = REVIEW_BY_KEY.get("word:minecraft:cow");
  const zombie = REVIEW_BY_KEY.get("phrase:minecraft:zombie");
  assert.ok(cow && zombie);

  const result = syncLearned(state, REVIEW_ITEMS, [cow.key, zombie.key, "word:missing"], now);
  assert.equal(result.added, 2);
  assert.equal(result.removed, 1);
  assert.equal(state.s.size, 2);
  assert.equal(state.s.get(cow.hash).box, 0);
  assert.equal(state.s.get(cow.hash).dueMs, now + BOX_INTERVALS_MS[0]);
  assert.equal(state.s.has("stale"), false);
});

test("selectDue sorts by due time and respects the limit", () => {
  const state = createState();
  const now = 10_000_000;
  const cow = REVIEW_BY_KEY.get("word:minecraft:cow");
  const pig = REVIEW_BY_KEY.get("word:minecraft:pig");
  const cat = REVIEW_BY_KEY.get("word:minecraft:cat");
  assert.ok(cow && pig && cat);

  state.s.set(cow.hash, { box: 0, dueMs: now - 1000 });
  state.s.set(pig.hash, { box: 0, dueMs: now - 3000 });
  state.s.set(cat.hash, { box: 0, dueMs: now + 5000 });
  state.s.set("unknown", { box: 0, dueMs: now - 9999 });

  const due = selectDue(state, REVIEW_ITEMS, now, 10);
  assert.deepEqual(due.map((entry) => entry.item.key), [pig.key, cow.key]);
  assert.equal(countDue(state, REVIEW_ITEMS, now), 2);

  const limited = selectDue(state, REVIEW_ITEMS, now, 1);
  assert.equal(limited.length, 1);
  assert.equal(limited[0].item.key, pig.key);
});

test("applyAnswer advances on correct and resets on wrong", () => {
  const state = createState();
  const now = 5_000_000;
  const cow = REVIEW_BY_KEY.get("word:minecraft:cow");
  assert.ok(cow);

  const first = applyAnswer(state, cow, true, now);
  assert.equal(first.box, 1);
  assert.equal(first.dueMs, now + BOX_INTERVALS_MS[1]);

  state.s.set(cow.hash, { box: 5, dueMs: now });
  const capped = applyAnswer(state, cow, true, now);
  assert.equal(capped.box, 5);

  const wrong = applyAnswer(state, cow, false, now);
  assert.equal(wrong.box, 0);
  assert.equal(wrong.dueMs, now + BOX_INTERVALS_MS[0]);
});

test("dueSummary reports due count and the next due time", () => {
  const state = createState();
  const now = 7_000_000;
  const cow = REVIEW_BY_KEY.get("word:minecraft:cow");
  const pig = REVIEW_BY_KEY.get("word:minecraft:pig");
  assert.ok(cow && pig);

  state.s.set(cow.hash, { box: 0, dueMs: now - 1 });
  state.s.set(pig.hash, { box: 0, dueMs: now + 60_000 });

  const summary = dueSummary(state, REVIEW_ITEMS, now, 5);
  assert.equal(summary.total, 1);
  assert.equal(summary.items[0].item.key, cow.key);
  assert.equal(summary.nextDueMs, now + 60_000);
});

test("streak advances once per day and resets after a gap", () => {
  const day1 = new Date(2026, 11, 5, 9, 0, 0).getTime();
  const day2 = day1 + 24 * 60 * 60 * 1000;
  const day4 = day1 + 3 * 24 * 60 * 60 * 1000;

  const first = applyStreak({ streak: 0, best: 0, lastDay: "" }, day1);
  assert.equal(first.streak, 1);
  assert.equal(first.best, 1);
  assert.equal(first.isNewDay, true);

  const sameDay = applyStreak({ streak: 1, best: 1, lastDay: dayString(day1) }, day1);
  assert.equal(sameDay.streak, 1);
  assert.equal(sameDay.isNewDay, false);

  const nextDay = applyStreak({ streak: 1, best: 1, lastDay: dayString(day1) }, day2);
  assert.equal(nextDay.streak, 2);
  assert.equal(nextDay.best, 2);

  const gap = applyStreak({ streak: 2, best: 2, lastDay: dayString(day1) }, day4);
  assert.equal(gap.streak, 1);

  assert.equal(isStreakMilestone(7, 7), true);
  assert.equal(isStreakMilestone(8, 7), false);
});

// ---------------------------------------------------------------- questions

test("every word supports the applicable word question types", () => {
  const wordTypes = [
    Q.LISTEN_MEANING,
    Q.MEANING_WORD,
    Q.LISTEN_WORD,
    Q.FIRST_LETTER,
    Q.MISSING_LETTER,
  ];

  for (const item of WORD_ITEMS) {
    for (const type of wordTypes) {
      const isLetter = type === Q.FIRST_LETTER || type === Q.MISSING_LETTER;
      if (isLetter && item.en.includes(" ")) {
        assert.equal(
          buildQuestion(item, type, ctxFor(item, 1234)),
          null,
          `${item.key}: multi-word entry got a letter question`
        );
        continue;
      }

      const question = buildQuestion(item, type, ctxFor(item, 1234));
      if (!question && type === Q.MISSING_LETTER) {
        assert.ok(
          !/[AEIOU]/.test(item.en),
          `${item.key}: MISSING_LETTER returned null for a word with vowels`
        );
        continue;
      }
      assertQuestionShape(question, item, type);
      if (type === Q.MISSING_LETTER) {
        assert.equal(question.options[question.correctIndex].length, 1);
        assert.equal(question.options[question.correctIndex], question.options[question.correctIndex].toLowerCase());
      }
    }
  }
});

test("every phrase supports all phrase question types", () => {
  for (const item of PHRASE_ITEMS) {
    for (const type of [Q.PHRASE_MEANING, Q.LISTEN_PHRASE]) {
      assertQuestionShape(buildQuestion(item, type, ctxFor(item, 99)), item, type);
    }
  }
});

test("missing letter questions reconstruct the original word", () => {
  for (const item of WORD_ITEMS) {
    if (item.en.includes(" ")) continue;
    const question = buildQuestion(item, Q.MISSING_LETTER, ctxFor(item, 77));
    if (!question) {
      assert.ok(!/[AEIOU]/.test(item.en), `${item.key}: unexpected null`);
      continue;
    }

    const letters = question.prompt.split(" ");
    assert.equal(letters.length, item.en.length);
    assert.equal(letters.filter((letter) => letter === "_").length, 1);

    const index = letters.indexOf("_");
    letters[index] = question.options[question.correctIndex];
    assert.equal(letters.join(""), item.en.toLowerCase());

    if (item.en.endsWith("E") && /[AEIOU]/.test(item.en.slice(0, -1))) {
      assert.notEqual(index, item.en.length - 1, `${item.key}: blanked the silent final E`);
    }
  }
});

test("letter questions use only single letters", () => {
  for (const item of WORD_ITEMS) {
    for (const type of [Q.FIRST_LETTER, Q.MISSING_LETTER]) {
      const question = buildQuestion(item, type, ctxFor(item, 5));
      if (!question) continue;
      for (const option of question.options) {
        assert.match(option, /^[a-z]$/);
      }
    }
  }
});

test("every situation line supports both sentence question types", () => {
  for (const item of SENTENCE_ITEMS) {
    assert.equal(item.situationId !== undefined, true, `${item.key}: missing situation id`);
    for (const type of [Q.SENTENCE_MEANING, Q.SENTENCE_WORD]) {
      assertQuestionShape(buildQuestion(item, type, ctxFor(item, 31)), item, type);
    }
  }
});

test("sentence items map back to their situation", () => {
  for (const item of SENTENCE_ITEMS) {
    const list = SENTENCE_BY_SITUATION.get(item.situationId);
    assert.ok(list && list.some((entry) => entry.key === item.key), `${item.key}: missing map entry`);
  }
  assert.equal(
    [...SENTENCE_BY_SITUATION.values()].reduce((sum, list) => sum + list.length, 0),
    SENTENCE_ITEMS.length
  );
});

test("five-question sessions include one sentence when sentences are learned", () => {
  const learned = learnedForLevel(1);
  const learnedSet = new Set(learned.map((item) => item.key));
  for (let seed = 0; seed < 50; seed++) {
    const questions = planSession({
      catalog: REVIEW_ITEMS,
      learnedItems: learned,
      dueItems: [],
      level: 1,
      size: 5,
      optionCount: 3,
      learnedSet,
      rng: mulberry32(seed),
    });
    assert.ok(questions);
    assert.equal(questions.length, 5);
    assert.equal(questions.filter((question) => question.item.type === "sentence").length, 1);
  }
});

test("question builders do not mutate the catalog", () => {
  const before = REVIEW_ITEMS.map((item) => item.key).join(",");
  const item = REVIEW_BY_KEY.get("word:minecraft:cow");
  for (const type of [Q.LISTEN_MEANING, Q.MEANING_WORD, Q.LISTEN_WORD, Q.FIRST_LETTER]) {
    buildQuestion(item, type, ctxFor(item, 3));
  }
  assert.equal(REVIEW_ITEMS.map((entry) => entry.key).join(","), before);
});

// ---------------------------------------------------------------- sessions

function learnedForLevel(level) {
  return REVIEW_ITEMS.filter((item) => item.level === level);
}

test("planSession builds five questions with the required mix for every level", () => {
  for (let level = 1; level <= 5; level++) {
    const learned = learnedForLevel(level);
    const learnedSet = new Set(learned.map((item) => item.key));

    for (let seed = 0; seed < 200; seed++) {
      const rng = mulberry32(seed + level * 1000);
      const due = learned.filter((item) => item.type === "word").slice(0, 2);
      const questions = planSession({
        catalog: REVIEW_ITEMS,
        learnedItems: learned,
        dueItems: due,
        level,
        size: 5,
        optionCount: level <= 2 ? 3 : 4,
        learnedSet,
        rng,
      });

      assert.ok(questions, `level ${level} seed ${seed}: null session`);
      assert.equal(questions.length, 5, `level ${level} seed ${seed}: size`);

      const keys = new Set(questions.map((question) => question.key));
      assert.equal(keys.size, 5, `level ${level} seed ${seed}: duplicate item`);

      assert.ok(countType(questions, ENGLISH_OPTION_TYPES) >= 2, `level ${level} seed ${seed}: English options`);
      assert.ok(countType(questions, LISTENING_TYPES) >= 1, `level ${level} seed ${seed}: listening`);
      assert.ok(countType(questions, CHINESE_OPTION_TYPES) >= 1, `level ${level} seed ${seed}: Chinese options`);

      for (const question of questions) {
        const size =
          question.item.type === "phrase" || question.item.type === "sentence"
            ? 3
            : level <= 2
              ? 3
              : 4;
        assert.ok(question.options.length === size);
        assert.ok(question.correctIndex >= 0 && question.correctIndex < question.options.length);
      }
    }
  }
});

test("planSession still works with only three learned items", () => {
  const learned = WORD_ITEMS.filter((item) => item.level === 1).slice(0, 3);
  const learnedSet = new Set(learned.map((item) => item.key));
  const questions = planSession({
    catalog: REVIEW_ITEMS,
    learnedItems: learned,
    dueItems: learned,
    level: 1,
    size: 5,
    optionCount: 3,
    learnedSet,
    rng: mulberry32(11),
  });

  assert.ok(questions);
  assert.equal(questions.length, 3);
  assert.ok(countType(questions, ENGLISH_OPTION_TYPES) >= 2);
  assert.ok(countType(questions, LISTENING_TYPES) >= 1);
  assert.ok(countType(questions, CHINESE_OPTION_TYPES) >= 1);
});

test("planSession refuses sessions without enough words", () => {
  const phrases = PHRASE_ITEMS.slice(0, 5);
  const words = WORD_ITEMS.slice(0, 1);
  const learned = words.concat(phrases);
  const learnedSet = new Set(learned.map((item) => item.key));

  const questions = planSession({
    catalog: REVIEW_ITEMS,
    learnedItems: learned,
    dueItems: [],
    level: 1,
    size: 5,
    optionCount: 3,
    learnedSet,
    rng: mulberry32(1),
  });
  assert.equal(questions, null);

  const none = planSession({
    catalog: REVIEW_ITEMS,
    learnedItems: [],
    dueItems: [],
    level: 1,
    size: 5,
    optionCount: 3,
    learnedSet: new Set(),
    rng: mulberry32(1),
  });
  assert.equal(none, null);
});

test("planSession is deterministic for a fixed seed", () => {
  const learned = learnedForLevel(2);
  const learnedSet = new Set(learned.map((item) => item.key));
  const args = () => ({
    catalog: REVIEW_ITEMS,
    learnedItems: learned,
    dueItems: learned.slice(0, 3),
    level: 2,
    size: 5,
    optionCount: 3,
    learnedSet,
    rng: mulberry32(2026),
  });

  const a = planSession(args()).map((question) => question.key + question.type + question.options.join("|"));
  const b = planSession(args()).map((question) => question.key + question.type + question.options.join("|"));
  assert.deepEqual(a, b);
});
