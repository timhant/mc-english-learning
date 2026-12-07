// phonicsAudio.js - Phonics playback with measured clip lengths.

import { system } from "@minecraft/server";
import { getSound } from "./phonicsData.js";
import { audioMs } from "./audioDurations.js";
import {
  GAP_PHONEME_MS,
  GAP_BEFORE_WORD_MS,
  GAP_AFTER_WORD_MS,
  SHORT_SOUND_MS,
  GAP_REPEAT_MS,
  msToTicks,
} from "./audioTiming.js";

function playKey(player, key) {
  try {
    const dim = player.dimension;
    const sel = '@a[name="' + player.name + '"]';
    const pos = player.location;
    dim.runCommand(
      "playsound eng." + key + " " + sel + " " +
      pos.x.toFixed(1) + " " + pos.y.toFixed(1) + " " + pos.z.toFixed(1) + " 1 1"
    );
    return true;
  } catch (e) {
    return false;
  }
}

export function playSoundKey(player, key) {
  return playKey(player, key);
}

export function playPhoneme(player, soundId) {
  const sound = getSound(soundId);
  if (!sound) return false;
  return playKey(player, sound.audio);
}

export function playWord(player, word) {
  if (!word || !word.audio) return false;
  return playKey(player, word.audio + "_en");
}

export function phonemeMs(soundId) {
  const sound = getSound(soundId);
  return audioMs(sound ? sound.audio : "", 250);
}

export function wordMs(word) {
  if (!word || !word.audio) return 800;
  return audioMs(word.audio + "_en", 800);
}

/** Play a list of phonemes with fixed gaps. Returns the total length in ticks. */
export function playPhonemeList(player, soundIds, gapMs = GAP_PHONEME_MS) {
  let at = 0;
  for (const id of soundIds || []) {
    const delay = at;
    system.runTimeout(() => {
      try {
        playPhoneme(player, id);
      } catch (e) {}
    }, delay);
    at += msToTicks(phonemeMs(id)) + msToTicks(gapMs);
  }
  return at;
}

/** Play a list of phonemes, repeating the very short ones. */
export function playPhonemeListClear(player, soundIds, gapMs = GAP_PHONEME_MS) {
  let at = 0;
  for (const id of soundIds || []) {
    const delay = at;
    system.runTimeout(() => {
      try {
        playPhonemeClear(player, id);
      } catch (e) {}
    }, delay);
    const ms = phonemeMs(id);
    const length = ms < SHORT_SOUND_MS ? ms * 2 + GAP_REPEAT_MS : ms;
    at += msToTicks(length) + msToTicks(gapMs);
  }
  return at;
}

/** Play the segmented sounds, then the whole word. */
export function playBlend(player, word, gapMs = GAP_PHONEME_MS) {
  if (!word) return 0;
  let at = playPhonemeList(player, word.phonemes, gapMs);
  at += msToTicks(GAP_BEFORE_WORD_MS);
  const wordAt = at;
  system.runTimeout(() => {
    try {
      playWord(player, word);
    } catch (e) {}
  }, wordAt);
  return wordAt + msToTicks(wordMs(word)) + msToTicks(GAP_AFTER_WORD_MS);
}

export function playWordOnly(player, word) {
  playWord(player, word);
  return msToTicks(wordMs(word));
}

/**
 * Play one sound so a learner can hear it clearly. Very short sounds play
 * twice, because a single burst is easy to miss.
 */
export function playPhonemeClear(player, soundId) {
  const first = playPhoneme(player, soundId);
  const ms = phonemeMs(soundId);
  if (ms >= SHORT_SOUND_MS) return msToTicks(ms);
  const gap = msToTicks(ms) + msToTicks(GAP_REPEAT_MS);
  system.runTimeout(() => {
    try {
      playPhoneme(player, soundId);
    } catch (e) {}
  }, gap);
  return gap + msToTicks(ms);
}

/** Play a phoneme twice, which helps very short sounds. */
export function playPhonemeTwice(player, soundId) {
  playPhoneme(player, soundId);
  const gap = msToTicks(phonemeMs(soundId)) + msToTicks(GAP_REPEAT_MS);
  system.runTimeout(() => {
    try {
      playPhoneme(player, soundId);
    } catch (e) {}
  }, gap);
  return gap + msToTicks(phonemeMs(soundId));
}

/** Play one sound, then each example word with a small gap. */
export function playSoundExamples(player, soundId, words) {
  let at = msToTicks(phonemeMs(soundId)) + msToTicks(GAP_PHONEME_MS);
  playPhoneme(player, soundId);
  for (const word of words || []) {
    const delay = at;
    system.runTimeout(() => {
      try {
        playWord(player, word);
      } catch (e) {}
    }, delay);
    at += msToTicks(wordMs(word)) + msToTicks(GAP_PHONEME_MS);
  }
  return at;
}
