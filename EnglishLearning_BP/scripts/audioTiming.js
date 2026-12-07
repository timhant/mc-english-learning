// audioTiming.js - Shared pacing constants for audio playback.
// Pure module, so Node tests can load it without @minecraft/server.
//
// Clips are trimmed, so a gap is added after each clip. The values are tuned
// for young learners: slow enough to repeat after the voice, fast enough to
// keep a phrase together.

/** Pause between two phonemes in a blend. */
export const GAP_PHONEME_MS = 250;

/** Pause between the last phoneme and the whole word. */
export const GAP_BEFORE_WORD_MS = 450;

/** Pause after a whole word before the next sound. */
export const GAP_AFTER_WORD_MS = 600;

/** Pause between the English clip and the Chinese clip. */
export const GAP_EN_CN_MS = 250;

/** Pause between two situation lines. */
export const GAP_LINE_MS = 500;

/** Sounds shorter than this are played twice, because one burst is easy to miss. */
export const SHORT_SOUND_MS = 180;

/** Pause between the two plays of a short sound. */
export const GAP_REPEAT_MS = 160;

/** Convert milliseconds to game ticks, rounded up. */
export function msToTicks(ms) {
  return Math.ceil((Math.max(0, ms) / 1000) * 20);
}
