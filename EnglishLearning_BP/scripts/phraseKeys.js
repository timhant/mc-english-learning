// phraseKeys.js - Stable progress keys for phrases.
// Pure module, so tests and review data can share the same rule.

/**
 * The game target of a phrase: entity, block, item, or event.
 */
export function getPhraseTarget(phrase) {
  return phrase.entity || phrase.block || phrase.item || phrase.event;
}

/**
 * Progress key for a phrase. The optional keySuffix separates phrases that
 * share the same target but use different triggers, such as kill chicken and
 * hold raw chicken.
 */
export function getPhraseProgressKey(phrase) {
  const base = "phrase:" + getPhraseTarget(phrase);
  return phrase.keySuffix ? base + ":" + phrase.keySuffix : base;
}
