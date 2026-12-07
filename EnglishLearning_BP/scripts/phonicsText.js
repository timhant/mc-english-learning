// phonicsText.js - Display and input helpers for phonics.
// Pure module, so Node tests can load it without @minecraft/server.

import { SOUND_BY_ID } from "./phonicsData.js";

/** Reduce free text to lowercase a-z for dictation comparison. */
export function normalizeSpelling(value) {
  return String(value == null ? "" : value)
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
}

/** True when the typed answer matches the word, ignoring case and punctuation. */
export function spellingMatches(input, word) {
  const target = typeof word === "string" ? word : word && word.en;
  return normalizeSpelling(input) === normalizeSpelling(target);
}

/** Grapheme sequence used for display, for example "s a t". */
export function graphemeSequence(phonemeIds) {
  return (phonemeIds || [])
    .map((id) => {
      const sound = SOUND_BY_ID.get(String(id));
      return sound ? sound.grapheme : String(id);
    })
    .join(" ");
}

/** IPA sequence used in adult mode. */
export function ipaSequence(phonemeIds) {
  return (phonemeIds || [])
    .map((id) => {
      const sound = SOUND_BY_ID.get(String(id));
      return sound ? sound.ipa : "";
    })
    .filter(Boolean)
    .join(" ");
}

/**
 * Concatenate phoneme graphemes and compare with the spelling.
 * Returns the pieces when they match, otherwise null.
 * Example: cat -> ["c","a","t"] and "cat" match.
 * Example: chair -> ["ch","e","r"] gives "cher" and does not match.
 */
export function spellingPieces(word) {
  const pieces = (word.phonemes || []).map((id) => {
    const sound = SOUND_BY_ID.get(String(id));
    return sound ? sound.grapheme : "";
  });
  if (pieces.some((piece) => !piece)) return null;
  if (pieces.join("") !== word.en) return null;
  return pieces;
}

/** Position and length of the first matching piece, or -1. */
export function pieceOffset(word, pieceIndex, pieces) {
  let offset = 0;
  for (let i = 0; i < pieceIndex; i++) offset += pieces[i].length;
  if (offset < 0 || offset + pieces[pieceIndex].length > word.en.length) return -1;
  return offset;
}

/** Build a blanked spelling such as "c _ t". */
export function blankedSpelling(text, offset, length) {
  const masked = text.slice(0, offset) + "_" + text.slice(offset + length);
  return masked.split("").join(" ");
}

/** Sound label used in option buttons. */
export function soundLabel(id) {
  const sound = SOUND_BY_ID.get(String(id));
  return sound ? sound.grapheme : String(id);
}

/** Longest line count guard for form bodies. */
export function clampBody(text, maxLines) {
  const lines = String(text == null ? "" : text).split("\n");
  const limit = Number.isFinite(maxLines) ? maxLines : 10;
  if (lines.length <= limit) return lines.join("\n");
  return lines.slice(0, limit).join("\n") + "\n…";
}
