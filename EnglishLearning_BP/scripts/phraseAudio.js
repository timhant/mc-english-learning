// phraseAudio.js - Pure mapping from phrase text to audio key.
// Kept free of @minecraft/server imports so tests can load it in Node.js.

/**
 * Get the phrase audio key from the English text.
 * e.g. "Kill a zombie" -> "phrase.kill_a_zombie"
 */
export function getPhraseAudioKey(en) {
  return "phrase." + String(en).toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/_+$/, "");
}
