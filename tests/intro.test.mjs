// tests/intro.test.mjs - Unit tests for the getting started guide data.

import test from "node:test";
import assert from "node:assert/strict";

import {
  INTRO_PAGES,
  PARENT_PAGES,
  TRY_SOUND_IDS,
  SOUND_TABLE_PAGE_SIZE,
  narrationKeys,
  exampleWordsForSound,
  findPhonicsWord,
} from "../EnglishLearning_BP/scripts/phonicsIntroData.js";
import { PHONICS_SOUNDS, PHONICS_WORDS } from "../EnglishLearning_BP/scripts/phonicsData.js";

test("the guide has seven pages with unique ids", () => {
  assert.equal(INTRO_PAGES.length, 7);
  const ids = INTRO_PAGES.map((page) => page.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(ids[0], "what");
  assert.equal(ids[ids.length - 1], "done");
});

test("every guide page has text, narration and a spoken line", () => {
  for (const page of INTRO_PAGES.concat(PARENT_PAGES)) {
    assert.ok(page.title, page.id + " has no title");
    assert.ok(page.lines.length > 0, page.id + " has no lines");
    assert.ok(page.narration, page.id + " has no narration key");
    assert.ok(page.say && page.say.length > 10, page.id + " has no spoken line");
  }
});

test("narration keys are unique and cover every page", () => {
  const keys = narrationKeys();
  assert.equal(keys.length, INTRO_PAGES.length + PARENT_PAGES.length);
  assert.equal(new Set(keys).size, keys.length);
  for (const key of keys) assert.match(key, /^tutorial\.[a-z_]+_cn$/);
});

test("the try step uses the first three sounds", () => {
  assert.deepEqual(Array.from(TRY_SOUND_IDS), ["s", "a", "t"]);
  const tryPage = INTRO_PAGES.find((page) => page.demo && page.demo.kind === "try");
  assert.ok(tryPage, "no try page");
  assert.deepEqual(tryPage.demo.ids, ["s", "a", "t"]);
});

test("demo references exist in the curriculum", () => {
  for (const page of INTRO_PAGES) {
    const demo = page.demo;
    if (!demo) continue;
    if (demo.kind === "sounds" || demo.kind === "try") {
      for (const id of demo.ids) {
        assert.ok(PHONICS_SOUNDS.some((sound) => sound.id === id), page.id + " uses unknown sound " + id);
      }
    }
    if (demo.kind === "words" || demo.kind === "blend") {
      const words = demo.kind === "words" ? demo.words : [demo.word];
      for (const en of words) {
        assert.ok(findPhonicsWord(en), page.id + " uses unknown word " + en);
      }
    }
  }
});

test("example words really contain the sound", () => {
  for (const sound of PHONICS_SOUNDS) {
    const words = exampleWordsForSound(sound.id, 3);
    for (const word of words) {
      assert.ok(word.phonemes.includes(sound.id), sound.id + " example " + word.en + " does not contain it");
    }
  }
  assert.equal(exampleWordsForSound("s", 2).length, 2);
  assert.equal(exampleWordsForSound("no_such_sound", 3).length, 0);
});

test("findPhonicsWord is case insensitive and safe", () => {
  assert.equal(findPhonicsWord("SAT").en, "sat");
  assert.equal(findPhonicsWord("moon").en, "moon");
  assert.equal(findPhonicsWord("not_a_word"), null);
  assert.ok(PHONICS_WORDS.length > 100);
});

test("the sound table page size covers every sound", () => {
  const pages = Math.ceil(PHONICS_SOUNDS.length / SOUND_TABLE_PAGE_SIZE);
  assert.ok(pages >= 4 && pages <= 6, "sound table has " + pages + " pages");
});
