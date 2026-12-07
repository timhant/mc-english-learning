// tests/sentence.test.mjs - Unit tests for the situation catalog.
// Run with: node --test tests/sentence.test.mjs

import test from "node:test";
import assert from "node:assert/strict";

import {
  allSituations,
  getSituationCount,
  getSentenceLineCount,
} from "../EnglishLearning_BP/scripts/sentenceData.js";
import { AUDIO_MS } from "../EnglishLearning_BP/scripts/audioDurations.js";
import { getSentenceAudioKey } from "../EnglishLearning_BP/scripts/sentenceAudio.js";

const V44_IDS = [
  "feed_pig", "ride_horse", "place_sapling", "place_ladder", "ring_bell",
  "use_composter", "place_campfire", "place_lantern", "harvest_carrot",
  "harvest_potato", "meet_wandering_trader", "tame_parrot", "feed_wolf",
  "use_compass", "use_clock", "use_spyglass", "place_redstone_torch",
  "place_oak_stairs", "place_stone_bricks", "use_honey",
];

test("situation catalog includes the v4.4 batch", () => {
  assert.equal(getSituationCount(), 140);
  assert.equal(getSentenceLineCount(), 172);

  const ids = new Set(allSituations.map((situation) => situation.id));
  for (const id of V44_IDS) {
    assert.ok(ids.has(id), `missing situation ${id}`);
  }
});

const V46_IDS = [
  "place_birch_planks", "place_spruce_planks", "use_bee_nest",
  "harvest_beetroot_seeds", "use_sugar", "wear_leather_boots",
  "write_a_book", "mine_deepslate_diamond", "mine_deepslate_gold",
  "mine_raw_iron_block", "pickup_glow_frame", "place_nether_brick_fence",
  "place_ochre_froglight", "place_verdant_froglight",
  "place_pearlescent_froglight", "place_purpur_stairs",
  "pickup_firework_star", "pickup_turtle_scute", "pickup_breeze_rod",
  "pickup_armadillo_scute",
];

test("situation catalog includes the v4.6 batch", () => {
  const ids = new Set(allSituations.map((situation) => situation.id));
  for (const id of V46_IDS) {
    assert.ok(ids.has(id), `missing situation ${id}`);
  }
});

test("every situation line has a clip length for both languages", () => {
  for (const situation of allSituations) {
    situation.lines.forEach((line, index) => {
      for (const lang of ["en", "cn"]) {
        const key = getSentenceAudioKey(situation.id, index, lang);
        assert.equal(typeof AUDIO_MS[key], "number", `${situation.id}.${index} ${lang}: missing clip length`);
      }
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
