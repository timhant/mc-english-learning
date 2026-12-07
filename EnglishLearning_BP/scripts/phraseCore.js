// phraseCore.js - Shared phrase display and audio logic
import { system } from "@minecraft/server";
import { getEffectiveStage, getProgress, unlockPhrase } from "./progress.js";
import { STAGE_PHRASES } from "./stage.js";
import { isOnCooldown, setCooldown } from "./cooldown.js";
import { CONFIG } from "./config.js";
import { isQuizActive } from "./quizState.js";
import { audioMs } from "./audioDurations.js";
import { GAP_EN_CN_MS, msToTicks } from "./audioTiming.js";

/**
 * Check if the prerequisite noun has been learned by this player.
 * requiresId: the minecraft ID of the noun, or null (no prereq)
 */
export function hasLearnedNoun(player, requiresId) {
  if (!requiresId) return true;
  const progress = getProgress(player);
  for (let i = 1; i <= 5; i++) {
    const key = "level" + i;
    if (progress.unlocked[key] && progress.unlocked[key].includes(requiresId)) {
      return true;
    }
  }
  return false;
}

import { getPhraseAudioKey } from "./phraseAudio.js";
import { getPhraseProgressKey } from "./phraseKeys.js";

export { getPhraseAudioKey };

/**
 * Display phrase on ActionBar + play audio.
 * Returns true if displayed, false if blocked.
 */
export function showPhrase(player, phrase, phraseLevel) {
  if (isQuizActive(player.id)) return false;

  const progress = getProgress(player);
  if (getEffectiveStage(progress) < STAGE_PHRASES) return false;
  const playerLevel = progress.level;
  const inLevel = phraseLevel <= playerLevel;

  // Phrase progress key: target plus an optional trigger suffix.
  const cooldownId = getPhraseProgressKey(phrase);

  if (isOnCooldown(player.id, cooldownId, true)) return false;
  setCooldown(player.id, cooldownId);

  // Also set cooldown on the noun to prevent noun from firing right after
  const nounId = phrase.requires;
  if (nounId) {
    setCooldown(player.id, nounId);
  }

  try {
    const dim = player.dimension;
    const sel = '@a[name="' + player.name + '"]';
    const pos = player.location;
    const x = pos.x.toFixed(1);
    const y = pos.y.toFixed(1);
    const z = pos.z.toFixed(1);

    // ActionBar display
    const isNew = inLevel ? unlockPhrase(player, cooldownId, phraseLevel) : false;

    if (isNew) {
      // New phrase: celebration
      dim.runCommand("titleraw " + sel + " actionbar " + JSON.stringify({
        rawtext: [{ text: "§e✨ §a§l" + phrase.en + " §f" + phrase.cn + " §e✨§r" }]
      }));
      dim.runCommand("playsound random.orb " + sel + " " + x + " " + y + " " + z + " 0.5 1.2");
      dim.runCommand("xp 2 " + sel);
    } else if (inLevel) {
      // Known phrase: normal display
      dim.runCommand("titleraw " + sel + " actionbar " + JSON.stringify({
        rawtext: [{ text: "§a§l" + phrase.en + " §f" + phrase.cn + "§r" }]
      }));
    } else {
      // Out-of-level: dimmed display
      dim.runCommand("titleraw " + sel + " actionbar " + JSON.stringify({
        rawtext: [{ text: "§7" + phrase.en + " §8| §7" + phrase.cn + "§r" }]
      }));
    }

    // Play phrase audio (EN then CN)
    if (CONFIG.voiceEnabled) {
      const audioKey = getPhraseAudioKey(phrase.en);
      dim.runCommand("playsound eng." + audioKey + "_en " + sel + " " + x + " " + y + " " + z + " 1 1");
      system.runTimeout(() => {
        try {
          const p = player.location;
          dim.runCommand("playsound eng." + audioKey + "_cn " + sel + " " + p.x.toFixed(1) + " " + p.y.toFixed(1) + " " + p.z.toFixed(1) + " 1 1");
        } catch (e) {}
      }, msToTicks(audioMs(audioKey + "_en", 1200) + GAP_EN_CN_MS));
    }
  } catch (e) {}

  return true;
}
