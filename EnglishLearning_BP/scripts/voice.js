// voice.js - Voice playback with global playback lock
import { system } from "@minecraft/server";
import { CONFIG } from "./config.js";
import { getAudioKey } from "./audioKeys.js";
import { isQuizActive } from "./quizState.js";
import { audioMs } from "./audioDurations.js";
import { GAP_EN_CN_MS, msToTicks } from "./audioTiming.js";

// --- Playback Lock ---
// Prevents audio overlap when multiple words trigger simultaneously
const playerLocks = new Map(); // playerId -> true/false

function isLocked(playerId) {
  return playerLocks.get(playerId) === true;
}

function setLock(playerId) {
  playerLocks.set(playerId, true);
  system.runTimeout(() => {
    playerLocks.set(playerId, false);
  }, CONFIG.playLockTicks);
}

/**
 * Play English + Chinese audio for a word.
 * `category` selects category-specific audio keys for shared ids.
 * Returns true if played, false if blocked by lock.
 */
export function playWordAudio(player, minecraftId, category) {
  if (!CONFIG.voiceEnabled) return false;
  if (isQuizActive(player.id)) return false;
  if (isLocked(player.id)) return false;

  const key = getAudioKey(minecraftId, category);
  setLock(player.id);

  try {
    const dim = player.dimension;
    const sel = '@a[name="' + player.name + '"]';
    const pos = player.location;
    const x = pos.x.toFixed(1);
    const y = pos.y.toFixed(1);
    const z = pos.z.toFixed(1);

    dim.runCommand("playsound eng." + key + "_en " + sel + " " + x + " " + y + " " + z + " 1 1");

    system.runTimeout(() => {
      try {
        const p = player.location;
        dim.runCommand("playsound eng." + key + "_cn " + sel + " " + p.x.toFixed(1) + " " + p.y.toFixed(1) + " " + p.z.toFixed(1) + " 1 1");
      } catch (e) {}
    }, msToTicks(audioMs(key + "_en", 800) + GAP_EN_CN_MS));
  } catch (e) {}

  return true;
}
