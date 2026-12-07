import test from "node:test";
import assert from "node:assert/strict";

import {
  PHONICS_SOUNDS,
  PHONICS_LESSONS,
  PHONICS_WORDS,
  SOUND_BY_ID,
  getLesson,
  getSound,
  nextLesson,
  reviewKeyForWord,
} from "../EnglishLearning_BP/scripts/phonicsData.js";
import {
  createPhonicsState,
  decodePhonicsState,
  encodePhonicsState,
  isBitSet,
  setBit,
  hasFlag,
  setFlag,
  FLAG_INTRO_DONE,
  FLAG_PARENT_READ,
  MODE_ADULT,
  MODE_CHILD,
} from "../EnglishLearning_BP/scripts/phonicsCodec.js";
import {
  normalizeSpelling,
  spellingMatches,
  graphemeSequence,
  ipaSequence,
  blankedSpelling,
} from "../EnglishLearning_BP/scripts/phonicsText.js";
import {
  PQ,
  buildSoundQuestion,
  buildFirstQuestion,
  buildBlendQuestion,
  buildMissingQuestion,
  buildDictationQuestion,
  buildLessonQuestions,
  buildDictationSession,
  seeded,
} from "../EnglishLearning_BP/scripts/phonicsQuestions.js";
import { REVIEW_BY_KEY } from "../EnglishLearning_BP/scripts/reviewData.js";
import { bytesToBase64 } from "../EnglishLearning_BP/scripts/reviewLogic.js";

test("42 letter sounds are complete and unique", () => {
  assert.equal(PHONICS_SOUNDS.length, 42);
  const ids = new Set();
  const audios = new Set();
  for (const sound of PHONICS_SOUNDS) {
    assert.ok(sound.id, "sound id is missing");
    assert.ok(!ids.has(sound.id), "duplicate sound id " + sound.id);
    ids.add(sound.id);
    assert.ok(sound.grapheme, "grapheme is missing for " + sound.id);
    assert.match(sound.ipa, /^\/.+\/$/, "bad IPA for " + sound.id);
    assert.ok(sound.audio.startsWith("ph_"), "bad audio key for " + sound.id);
    assert.ok(!audios.has(sound.audio), "duplicate audio " + sound.audio);
    audios.add(sound.audio);
    assert.ok(sound.group >= 1 && sound.group <= 7, "bad group for " + sound.id);
    assert.ok(sound.tip && sound.tip.length > 4, "missing tip for " + sound.id);
  }
  assert.equal(SOUND_BY_ID.size, 42);
});

test("curriculum has 12 lessons and 164 unique words", () => {
  assert.equal(PHONICS_LESSONS.length, 12);
  assert.equal(PHONICS_WORDS.length, 164);
  const indexes = new Set();
  for (const word of PHONICS_WORDS) {
    assert.ok(word.en, "word is missing");
    assert.ok(word.cn, "Chinese meaning is missing for " + word.en);
    assert.ok(!indexes.has(word.index), "duplicate index " + word.index);
    indexes.add(word.index);
    assert.ok(Array.isArray(word.phonemes) && word.phonemes.length >= 2, "bad phonemes for " + word.en);
    for (const phoneme of word.phonemes) {
      assert.ok(SOUND_BY_ID.has(phoneme), "unknown phoneme " + phoneme + " in " + word.en);
    }
  }
  assert.equal(indexes.size, PHONICS_WORDS.length);
});

test("every lesson has valid sounds and words", () => {
  for (const lesson of PHONICS_LESSONS) {
    assert.ok(lesson.id && lesson.title && lesson.tip, "bad lesson");
    assert.ok(lesson.words.length >= 10, lesson.id + " has too few words");
    for (const id of lesson.sounds) {
      assert.ok(SOUND_BY_ID.has(id), lesson.id + " has unknown sound " + id);
    }
    for (const word of lesson.words) {
      assert.ok(word.index != null, "word has no index: " + word.en);
      assert.ok(word.phonemes.length >= 2, "bad phonemes: " + word.en);
    }
  }
});

test("review keys are stable and unique per word", () => {
  const keys = new Set();
  for (const word of PHONICS_WORDS) {
    const key = reviewKeyForWord(word);
    assert.match(key, /^word:/);
    assert.ok(!keys.has(key), "duplicate review key " + key);
    keys.add(key);
  }
  assert.equal(keys.size, PHONICS_WORDS.length);
});

test("phonics words exist in the review catalog", () => {
  for (const word of PHONICS_WORDS) {
    const key = reviewKeyForWord(word);
    const item = REVIEW_BY_KEY.get(key);
    assert.ok(item, "missing review item " + key);
    assert.equal(item.type, "word");
    assert.equal(item.en.toLowerCase(), word.en.toLowerCase());
    if (!word.vocabId) assert.equal(item.category, "phonics");
  }
});

test("packed phonics state round trips", () => {
  const state = createPhonicsState(PHONICS_LESSONS.length, PHONICS_WORDS.length);
  setBit(state.done, 0, true);
  setBit(state.done, 7, true);
  setBit(state.seen, 3, true);
  setBit(state.seen, 160, true);
  state.mode = MODE_ADULT;

  const encoded = encodePhonicsState(state, PHONICS_LESSONS.length, PHONICS_WORDS.length);
  assert.match(encoded, /^2:/);
  const decoded = decodePhonicsState(encoded, PHONICS_LESSONS.length, PHONICS_WORDS.length);
  assert.equal(decoded.version, 2);
  assert.equal(decoded.mode, MODE_ADULT);
  assert.ok(isBitSet(decoded.done, 0));
  assert.ok(isBitSet(decoded.done, 7));
  assert.ok(!isBitSet(decoded.done, 1));
  assert.ok(isBitSet(decoded.seen, 3));
  assert.ok(isBitSet(decoded.seen, 160));
  assert.ok(!isBitSet(decoded.seen, 161));
});

test("intro and parent flags round trip", () => {
  const state = createPhonicsState(PHONICS_LESSONS.length, PHONICS_WORDS.length);
  assert.equal(hasFlag(state, FLAG_INTRO_DONE), false);
  setFlag(state, FLAG_INTRO_DONE, true);
  assert.equal(hasFlag(state, FLAG_INTRO_DONE), true);
  assert.equal(hasFlag(state, FLAG_PARENT_READ), false);

  const encoded = encodePhonicsState(state, PHONICS_LESSONS.length, PHONICS_WORDS.length);
  const decoded = decodePhonicsState(encoded, PHONICS_LESSONS.length, PHONICS_WORDS.length);
  assert.equal(hasFlag(decoded, FLAG_INTRO_DONE), true);
  assert.equal(hasFlag(decoded, FLAG_PARENT_READ), false);

  setFlag(decoded, FLAG_INTRO_DONE, false);
  assert.equal(hasFlag(decoded, FLAG_INTRO_DONE), false);
});

test("version 1 state still decodes", () => {
  const count = PHONICS_LESSONS.length;
  const words = PHONICS_WORDS.length;
  const state = createPhonicsState(count, words);
  setBit(state.done, 0, true);
  setBit(state.seen, 5, true);
  state.mode = MODE_ADULT;

  // Build a version 1 payload: version, mode, done byte count, done, seen.
  const bytes = [1, MODE_ADULT, state.done.length]
    .concat(Array.from(state.done), Array.from(state.seen));
  const raw = "1:" + bytesToBase64(bytes);

  const decoded = decodePhonicsState(raw, count, words);
  assert.equal(decoded.mode, MODE_ADULT);
  assert.equal(hasFlag(decoded, FLAG_INTRO_DONE), false);
  assert.ok(isBitSet(decoded.done, 0));
  assert.ok(isBitSet(decoded.seen, 5));
});

test("phonics state survives curriculum growth", () => {
  const state = createPhonicsState(PHONICS_LESSONS.length, PHONICS_WORDS.length);
  setBit(state.done, 0, true);
  setBit(state.done, 11, true);
  setBit(state.seen, 2, true);
  setBit(state.seen, 160, true);
  state.mode = MODE_ADULT;

  const encoded = encodePhonicsState(state, PHONICS_LESSONS.length, PHONICS_WORDS.length);
  const grown = decodePhonicsState(encoded, 24, 320);
  assert.equal(grown.mode, MODE_ADULT);
  assert.ok(isBitSet(grown.done, 0));
  assert.ok(isBitSet(grown.done, 11));
  assert.ok(!isBitSet(grown.done, 12));
  assert.ok(isBitSet(grown.seen, 2));
  assert.ok(isBitSet(grown.seen, 160));
  assert.ok(!isBitSet(grown.seen, 200));
});

test("missing or corrupt phonics state falls back to defaults", () => {
  const count = PHONICS_LESSONS.length;
  const words = PHONICS_WORDS.length;
  for (const raw of [undefined, null, "", "2:AAAA", "1:!!!!", "1:", "abc", "9:AAAA"]) {
    const state = decodePhonicsState(raw, count, words);
    assert.equal(state.version, 2);
    assert.equal(state.mode, MODE_CHILD);
    assert.equal(Array.from(state.done).every((value) => value === 0), true);
    assert.equal(Array.from(state.seen).every((value) => value === 0), true);
  }
});

test("nextLesson follows completion bits", () => {
  const done = new Uint8Array(2);
  assert.equal(nextLesson(done).id, PHONICS_LESSONS[0].id);
  setBit(done, 0, true);
  assert.equal(nextLesson(done).id, PHONICS_LESSONS[1].id);
  for (let i = 0; i < PHONICS_LESSONS.length; i++) setBit(done, i, true);
  assert.equal(nextLesson(done).id, PHONICS_LESSONS[PHONICS_LESSONS.length - 1].id);
});

test("dictation input is normalized", () => {
  assert.equal(normalizeSpelling("  Cat! "), "cat");
  assert.equal(normalizeSpelling("R A I N"), "rain");
  assert.equal(normalizeSpelling("café"), "caf");
  assert.ok(spellingMatches(" Cat ", "cat"));
  assert.ok(!spellingMatches("kat", "cat"));
});

test("display helpers build graphemes and blanks", () => {
  const cat = PHONICS_WORDS.find((word) => word.en === "cat");
  const sat = PHONICS_WORDS.find((word) => word.en === "sat");
  assert.equal(graphemeSequence(sat.phonemes), "s a t");
  assert.equal(ipaSequence(cat.phonemes), "/k/ /æ/ /t/");
  assert.equal(blankedSpelling("cat", 1, 1), "c _ t");
});

test("sound questions offer three unique options", () => {
  const rng = seeded(7);
  for (const sound of PHONICS_SOUNDS) {
    const question = buildSoundQuestion(sound, rng);
    assert.ok(question, "no question for " + sound.id);
    assert.equal(question.options.length, 3);
    assert.equal(new Set(question.options).size, 3);
    assert.equal(question.options[question.correctIndex], sound.grapheme);
    assert.equal(question.audio.kind, "phoneme");
    assert.equal(question.audio.id, sound.id);
  }
});

test("word question types always have a valid answer", () => {
  const rng = seeded(11);
  for (const word of PHONICS_WORDS) {
    const first = buildFirstQuestion(word, rng);
    assert.ok(first);
    assert.equal(first.options.length, 3);
    assert.ok(first.correctIndex >= 0 && first.correctIndex < first.options.length);

    const blend = buildBlendQuestion(word, PHONICS_WORDS, rng);
    assert.ok(blend);
    assert.equal(blend.options.length, 3);
    assert.equal(blend.options[blend.correctIndex], word.en);

    const missing = buildMissingQuestion(word, rng);
    if (missing) {
      assert.equal(missing.options.length, 3);
      assert.ok(missing.correctIndex >= 0);
    }

    const dictation = buildDictationQuestion(word);
    assert.equal(dictation.answer, word.en);
  }
});

test("each lesson builds five questions in both modes", () => {
  const rng = seeded(23);
  for (const lesson of PHONICS_LESSONS) {
    for (const mode of [MODE_CHILD, MODE_ADULT]) {
      const questions = buildLessonQuestions(lesson, mode, rng);
      assert.equal(questions.length, 5, lesson.id + " mode " + mode);
      for (const question of questions) {
        assert.ok(question.type);
        assert.ok(question.body);
        if (question.type === PQ.DICTATION) {
          assert.ok(question.answer);
        } else {
          assert.equal(question.options.length, 3);
          assert.equal(new Set(question.options).size, 3);
          assert.ok(question.correctIndex >= 0);
          assert.ok(question.correctIndex < question.options.length);
        }
      }
    }
  }
});

test("adult lessons include exactly one dictation question", () => {
  for (const lesson of PHONICS_LESSONS) {
    const questions = buildLessonQuestions(lesson, MODE_ADULT, seeded(3));
    assert.equal(questions.filter((question) => question.type === PQ.DICTATION).length, 1, lesson.id);
  }
});

test("lesson questions do not repeat a word", () => {
  for (const lesson of PHONICS_LESSONS) {
    for (const mode of [MODE_CHILD, MODE_ADULT]) {
      const questions = buildLessonQuestions(lesson, mode, seeded(17));
      const words = questions.map((question) => question.word && question.word.en).filter(Boolean);
      assert.equal(new Set(words).size, words.length, lesson.id + " repeats a word");
    }
  }
});

test("dictation sessions use five distinct words", () => {
  const questions = buildDictationSession(PHONICS_WORDS, seeded(5));
  assert.equal(questions.length, 5);
  const answers = new Set(questions.map((question) => question.answer));
  assert.equal(answers.size, 5);
});

test("seeded question generation is reproducible", () => {
  const lesson = getLesson("short_a");
  const a = buildLessonQuestions(lesson, MODE_CHILD, seeded(99));
  const b = buildLessonQuestions(lesson, MODE_CHILD, seeded(99));
  assert.deepEqual(
    a.map((question) => ({ type: question.type, options: question.options })),
    b.map((question) => ({ type: question.type, options: question.options }))
  );
});

test("curriculum lookup helpers work", () => {
  assert.equal(getSound("sh").grapheme, "sh");
  assert.equal(getSound("nope"), null);
  assert.equal(getLesson("g1").level, 1);
  assert.equal(getLesson("nope"), null);
});
