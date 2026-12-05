// tests/sentence.test.mjs - Unit tests for the situation catalog.
// Run with: node --test tests/sentence.test.mjs

import test from "node:test";
import assert from "node:assert/strict";

import {
  allSituations,
  getSituationCount,
  getSentenceLineCount,
} from "../EnglishLearning_BP/scripts/sentenceData.js";
import { sentenceDurations } from "../EnglishLearning_BP/scripts/sentenceDurations.js";

const V44_IDS = [
  "feed_pig", "ride_horse", "place_sapling", "place_ladder", "ring_bell",
  "use_composter", "place_campfire", "place_lantern", "harvest_carrot",
  "harvest_potato", "meet_wandering_trader", "tame_parrot", "feed_wolf",
  "use_compass", "use_clock", "use_spyglass", "place_redstone_torch",
  "place_oak_stairs", "place_stone_bricks", "use_honey",
];

test("situation catalog includes the v4.4 batch", () => {
  assert.equal(getSituationCount(), 120);
  assert.equal(getSentenceLineCount(), 146);

  const ids = new Set(allSituations.map((situation) => situation.id));
  for (const id of V44_IDS) {
    assert.ok(ids.has(id), `missing situation ${id}`);
  }
});

test("every situation line has audio durations", () => {
  for (const situation of allSituations) {
    situation.lines.forEach((line, index) => {
      const duration = sentenceDurations[situation.id + "." + index];
      assert.ok(duration, `${situation.id}.${index}: missing duration`);
      assert.equal(typeof duration.en, "number");
      assert.equal(typeof duration.cn, "number");
    });
  }
});

test("new situation IDs are unique", () => {
  const ids = new Set();
  for (const situation of allSituations) {
    assert.ok(!ids.has(situation.id), `duplicate situation ${situation.id}`);
    ids.add(situation.id);
  }
});

// --- pickup event payload ---

import { normalizePickupItems } from "../EnglishLearning_BP/scripts/pickupItems.js";

function nativeArrayLike(entries) {
  // Mimics the Bedrock native array: numeric length and indices, but no
  // Symbol.iterator. for...of throws "value is not iterable" on it.
  const list = { length: entries.length };
  entries.forEach((entry, index) => {
    list[index] = entry;
  });
  return list;
}

test("pickup payload accepts a plain array", () => {
  const item = { typeId: "minecraft:stone" };
  assert.deepEqual(normalizePickupItems([item]), [item]);
});

test("pickup payload accepts a native array-like without an iterator", () => {
  const first = { typeId: "minecraft:cobblestone" };
  const second = { typeId: "minecraft:coal" };
  const payload = nativeArrayLike([first, second]);
  assert.throws(() => {
    for (const entry of payload) void entry;
  }, "the fixture must not be iterable");
  assert.deepEqual(normalizePickupItems(payload), [first, second]);
});

test("pickup payload accepts a single item stack", () => {
  const item = { typeId: "minecraft:dirt" };
  assert.deepEqual(normalizePickupItems(item), [item]);
});

test("pickup payload ignores empty values", () => {
  assert.deepEqual(normalizePickupItems(undefined), []);
  assert.deepEqual(normalizePickupItems(null), []);
  assert.deepEqual(normalizePickupItems([]), []);
  assert.deepEqual(normalizePickupItems(nativeArrayLike([])), []);
});
