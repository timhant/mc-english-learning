// tests/indexes.test.mjs - Unit tests for lookup indexes used by hot paths.

import test from "node:test";
import assert from "node:assert/strict";

import { allSituations, SITUATIONS_BY_TRIGGER } from "../EnglishLearning_BP/scripts/sentenceData.js";
import {
  weatherPhrases,
  statusPhrases,
  weatherPhraseByEvent,
  statusPhraseByEvent,
} from "../EnglishLearning_BP/scripts/phraseData.js";

test("situation trigger index preserves catalog order", () => {
  const triggers = new Set(allSituations.map((situation) => situation.trigger));
  assert.equal(SITUATIONS_BY_TRIGGER.size, triggers.size);

  let indexed = 0;
  for (const trigger of triggers) {
    const fromCatalog = allSituations.filter((situation) => situation.trigger === trigger);
    const fromIndex = SITUATIONS_BY_TRIGGER.get(trigger) || [];
    assert.equal(fromIndex.length, fromCatalog.length, trigger + " count mismatch");
    for (let i = 0; i < fromCatalog.length; i++) {
      assert.equal(fromIndex[i].id, fromCatalog[i].id, trigger + " order mismatch at " + i);
    }
    indexed += fromIndex.length;
  }
  assert.equal(indexed, allSituations.length);
});

test("weather and status phrase maps keep the first matching entry", () => {
  for (const [event, phrase] of weatherPhraseByEvent) {
    const first = weatherPhrases.find((entry) => entry.event === event);
    assert.equal(phrase, first, "weather " + event);
  }
  for (const [event, phrase] of statusPhraseByEvent) {
    const first = statusPhrases.find((entry) => entry.event === event);
    assert.equal(phrase, first, "status " + event);
  }
  assert.equal(weatherPhraseByEvent.size, new Set(weatherPhrases.map((entry) => entry.event)).size);
  assert.equal(statusPhraseByEvent.size, new Set(statusPhrases.map((entry) => entry.event)).size);
});
