// sentenceCore.js - Display, audio, cooldown, and unlock logic for situations
import { world, system } from "@minecraft/server";
import { CONFIG } from "./config.js";
import { setCooldown } from "./cooldown.js";
import { getPlayerLevel, hasSituation, unlockSentence } from "./progress.js";
import { getSentenceAudioKey } from "./sentenceAudio.js";
import { sentenceDurations } from "./sentenceDurations.js";
import { isQuizActive } from "./quizState.js";

const SITUATION_COOLDOWN_TICKS = 200;
const lastShown = new Map(); // "playerId:situationId" -> tick

// The phrase system reacts to some of the same events. Suppress its
// one-line phrase when a longer situation speaks for the same event.
const PHRASE_SUPPRESS = {
  death: ["player_death"],
  respawn: ["respawn"],
  lowHealth: ["low_health"],
  onFire: ["fire"],
};
const WEATHER_PHRASE = { Rain: "rain", Thunder: "thunder", Clear: "clear" };

function speakerPrefix(speaker) {
  if (speaker === "You") return "§b[You] ";
  if (speaker === "Villager") return "§6[Villager] ";
  return "§e[Narrator] ";
}

function playLineAudio(player, situation, lineIndex, lang) {
  try {
    const dim = player.dimension;
    const sel = '@a[name="' + player.name + '"]';
    const pos = player.location;
    const key = getSentenceAudioKey(situation.id, lineIndex, lang);
    dim.runCommand(
      "playsound eng." + key + " " + sel + " " +
      pos.x.toFixed(1) + " " + pos.y.toFixed(1) + " " + pos.z.toFixed(1) + " 1 1"
    );
  } catch (e) {}
}

function playLines(player, situation, index, inLevel) {
  if (index >= situation.lines.length) return;

  const line = situation.lines[index];
  const textColor = inLevel ? "§f" : "§7";
  try {
    player.sendMessage(speakerPrefix(line.speaker) + textColor + line.en + " §7" + line.cn);
  } catch (e) {}

  if (!CONFIG.voiceEnabled) {
    system.runTimeout(() => playLines(player, situation, index + 1, inLevel), 40);
    return;
  }

  const duration = sentenceDurations[situation.id + "." + index] || { en: 2, cn: 2 };
  const enTicks = Math.ceil(duration.en * 20) + 4;
  const cnTicks = Math.ceil(duration.cn * 20) + 4;

  playLineAudio(player, situation, index, "en");
  system.runTimeout(() => playLineAudio(player, situation, index, "cn"), enTicks);
  system.runTimeout(() => playLines(player, situation, index + 1, inLevel), enTicks + cnTicks + 10);
}

/**
 * Try to show a situation to a player.
 * Returns true when the situation is shown.
 */
export function showSituation(player, situation, matchedTarget) {
  if (isQuizActive(player.id)) return false;

  const playerLevel = getPlayerLevel(player);
  const inLevel = situation.level <= playerLevel;

  // Discoveries are shown even out of level, without progress. Other
  // situations wait until the player reaches the matching level.
  if (!inLevel && situation.trigger !== "pickup") return false;

  if (situation.dimension && player.dimension.id !== situation.dimension) return false;

  // `time` is a gate for interaction situations, but a trigger match for
  // situations fired by the world clock.
  if (situation.time !== undefined && situation.trigger !== "time") {
    let time = 0;
    try { time = world.getTimeOfDay(); } catch (e) {}
    const isNight = time >= 12500 && time <= 23500;
    const isDawn = time >= 23000 || time <= 1000;
    const isMidnight = time >= 18000 && time < 23000;
    if (situation.time === "night" && !isNight) return false;
    if (situation.time === "dawn" && !isDawn) return false;
    if (situation.time === "midnight" && !isMidnight) return false;
  }

  if (situation.once && hasSituation(player, situation.id)) return false;

  const cooldownKey = player.id + ":" + situation.id;
  const last = lastShown.get(cooldownKey);
  const cooldown = situation.cooldown || SITUATION_COOLDOWN_TICKS;
  if (last !== undefined && system.currentTick - last < cooldown) return false;
  lastShown.set(cooldownKey, system.currentTick);

  // Replace the matching one-line phrase and noun audio on the same event.
  if (matchedTarget && (situation.trigger === "kill" || situation.trigger === "place" || situation.trigger === "break")) {
    setCooldown(player.id, "phrase:" + matchedTarget);
    setCooldown(player.id, matchedTarget);
  }

  for (const phraseId of PHRASE_SUPPRESS[situation.trigger] || []) {
    setCooldown(player.id, "phrase:" + phraseId);
  }
  if (situation.trigger === "time" && situation.time === "night") {
    setCooldown(player.id, "phrase:night");
  }
  if (situation.trigger === "weather") {
    const phraseId = WEATHER_PHRASE[situation.weather];
    if (phraseId) setCooldown(player.id, "phrase:" + phraseId);
  }

  const isNew = inLevel ? unlockSentence(player, situation.id, situation.level) : false;
  if (isNew) {
    try {
      const sel = '@a[name="' + player.name + '"]';
      player.dimension.runCommand("playsound random.orb " + sel);
    } catch (e) {}
  }

  playLines(player, situation, 0, inLevel);
  return true;
}
