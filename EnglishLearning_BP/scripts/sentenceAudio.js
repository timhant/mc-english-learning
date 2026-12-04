// sentenceAudio.js - Audio key naming for situational sentences.
// Kept free of @minecraft/server imports so tests can load it in Node.js.

/**
 * Build the sound key for one spoken line.
 * Example: sentence.first_diamond.0_en
 */
export function getSentenceAudioKey(situationId, lineIndex, lang) {
  return "sentence." + situationId + "." + lineIndex + "_" + lang;
}
