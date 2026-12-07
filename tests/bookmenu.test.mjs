// tests/bookmenu.test.mjs - Unit tests for the learning card menu view helpers.

import test from "node:test";
import assert from "node:assert/strict";

import {
  pageCount,
  clampPage,
  pageItems,
  formatWordLine,
  formatSituationTitle,
  formatLevelLabel,
  markCurrent,
  stageOptions,
  modeOptions,
} from "../EnglishLearning_BP/scripts/bookMenuModel.js";
import {
  STAGE_FOLLOW_CONFIG,
  STAGE_NOUNS,
  STAGE_PHRASES,
  STAGE_SENTENCES,
} from "../EnglishLearning_BP/scripts/stage.js";
import { MODE_CHILD, MODE_ADULT } from "../EnglishLearning_BP/scripts/phonicsCodec.js";
import { needsCardRefresh, LEARN_CARD_NAME, LEARN_CARD_LORE } from "../EnglishLearning_BP/scripts/learnCard.js";

test("pageCount never returns zero pages", () => {
  assert.equal(pageCount(0, 24), 1);
  assert.equal(pageCount(1, 24), 1);
  assert.equal(pageCount(24, 24), 1);
  assert.equal(pageCount(25, 24), 2);
  assert.equal(pageCount(117, 24), 5);
});

test("clampPage keeps the page inside the list", () => {
  assert.equal(clampPage(-3, 4), 0);
  assert.equal(clampPage(0, 4), 0);
  assert.equal(clampPage(3, 4), 3);
  assert.equal(clampPage(9, 4), 3);
});

test("pageItems slices each page and reports its position", () => {
  const items = Array.from({ length: 50 }, (_, i) => i);

  const first = pageItems(items, 0, 24);
  assert.equal(first.items.length, 24);
  assert.equal(first.items[0], 0);
  assert.equal(first.items[23], 23);
  assert.equal(first.page, 0);
  assert.equal(first.totalPages, 3);

  const last = pageItems(items, 2, 24);
  assert.deepEqual(last.items, [48, 49]);
  assert.equal(last.page, 2);
  assert.equal(last.start, 48);

  const overflow = pageItems(items, 99, 24);
  assert.equal(overflow.page, 2);
  assert.deepEqual(overflow.items, [48, 49]);
});

test("pageItems handles empty lists with one empty page", () => {
  const result = pageItems([], 0, 9);
  assert.deepEqual(result.items, []);
  assert.equal(result.page, 0);
  assert.equal(result.totalPages, 1);
});

test("formatWordLine hides locked words and shows learned words", () => {
  assert.equal(formatWordLine({ en: "COW", cn: "奶牛" }, true), "§aCOW §7奶牛");
  assert.equal(formatWordLine({ en: "COW", cn: "奶牛" }, false), "§8???");
  assert.equal(formatWordLine({ en: "COW" }, true), "§aCOW");
  assert.equal(formatWordLine(null, true), "§8???");
});

test("formatSituationTitle uses the first line and truncates long text", () => {
  assert.equal(
    formatSituationTitle({ lines: [{ en: "An apple! I'm hungry." }] }, 34),
    "An apple! I'm hungry."
  );
  const long = formatSituationTitle({ lines: [{ en: "x".repeat(50) }] }, 10);
  assert.equal(long.length, 10);
  assert.ok(long.endsWith("…"));
  assert.equal(formatSituationTitle({ id: "join_welcome" }, 34), "join_welcome");
});

test("formatLevelLabel shows counts for open levels and a word for locked ones", () => {
  assert.equal(formatLevelLabel(1, "第一天", 10, 40), "§b1 级 §f第一天 §710/40");
  assert.equal(formatLevelLabel(3, "第三天", null, 40), "§f3 级 §7第三天 §8未解锁");
  assert.equal(formatLevelLabel(2, "", 0, 5), "§b2 级 §f §70/5");
});

test("markCurrent appends a plain current marker", () => {
  assert.equal(markCurrent("儿童模式", true), "儿童模式（当前）");
  assert.equal(markCurrent("儿童模式", false), "儿童模式");
});

test("stageOptions lists every stage and marks the current one", () => {
  const options = stageOptions(STAGE_NOUNS);
  assert.deepEqual(
    options.map((option) => option.stage),
    [STAGE_FOLLOW_CONFIG, STAGE_NOUNS, STAGE_PHRASES, STAGE_SENTENCES]
  );
  assert.ok(options[1].label.endsWith("（当前）"));
  assert.ok(!options[0].label.endsWith("（当前）"));
});

test("modeOptions lists child first, adult second, with a description", () => {
  const options = modeOptions(MODE_CHILD);
  assert.deepEqual(
    options.map((option) => option.mode),
    [MODE_CHILD, MODE_ADULT]
  );
  assert.equal(options[0].label, "儿童模式（当前）");
  assert.equal(options[1].label, "成人模式");
  assert.ok(options[0].description.length > 0);
  assert.ok(options[1].description.length > 0);
});

test("needsCardRefresh detects old names and lore", () => {
  const fresh = {
    typeId: "eng:phonics_card",
    nameTag: LEARN_CARD_NAME,
    getLore: () => LEARN_CARD_LORE.slice(),
  };
  assert.equal(needsCardRefresh(fresh), false);
  assert.equal(needsCardRefresh({ ...fresh, nameTag: "§b自然拼读卡" }), true);
  assert.equal(needsCardRefresh({ ...fresh, getLore: () => ["§7右键打开拼读课程"] }), true);
  assert.equal(needsCardRefresh({ ...fresh, getLore: undefined }), true);
  assert.equal(needsCardRefresh({ typeId: "eng:quiz_book" }), false);
  assert.equal(needsCardRefresh(null), false);
});
