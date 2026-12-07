// itemLearn.js - Learn words when switching held items
import { world, system } from "@minecraft/server";
import { itemMap } from "./vocab/index.js";
import { foodPhraseMap } from "./phraseData.js";
import { hasLearnedNoun, showPhrase } from "./phraseCore.js";
import { unlockWord, getPlayerLevel } from "./progress.js";
import { celebrateLevelUp } from "./levelUp.js";
import { playWordAudio } from "./voice.js";
import { isOnCooldown, setCooldown } from "./cooldown.js";
import { CONFIG } from "./config.js";
import { isQuizActive } from "./quizState.js";

const lastHeldItem = new Map();  // playerId -> itemTypeId
const CHECK_INTERVAL = 20; // every 1 second

function showFullExperience(player, word, isNew) {
  try {
    const dim = player.dimension;
    const sel = '@a[name="' + player.name + '"]';
    if (isNew) {
      dim.runCommand("titleraw " + sel + " times 10 40 10");
      dim.runCommand("titleraw " + sel + " title " + JSON.stringify({ rawtext: [{ text: "§a§l" + word.en + "§r" }] }));
      dim.runCommand("titleraw " + sel + " subtitle " + JSON.stringify({ rawtext: [{ text: "§f" + word.cn + "  §7" + word.phonetic + "§r" }] }));
      dim.runCommand("playsound random.levelup " + sel);
      dim.runCommand("xp 3 " + sel);
      dim.runCommand("titleraw " + sel + " actionbar " + JSON.stringify({ rawtext: [{ text: "§e✨ New Word Unlocked! ✨§r" }] }));
    } else {
      dim.runCommand("titleraw " + sel + " actionbar " + JSON.stringify({ rawtext: [{ text: "§d🎒 " + word.en + "  §f" + word.cn + "  §7" + word.phonetic + "§r" }] }));
    }
  } catch (e) {}
}

function showLightExperience(player, word) {
  try {
    const dim = player.dimension;
    const sel = '@a[name="' + player.name + '"]';
    dim.runCommand("titleraw " + sel + " actionbar " + JSON.stringify({ rawtext: [{ text: "§7" + word.en + " §8| §7" + word.cn + "§r" }] }));
  } catch (e) {}
}

export function startItemLearning() {
  system.runInterval(() => {
    let players;
    try { players = world.getAllPlayers(); } catch (e) { return; }

    for (const player of players) {
      try {
        if (isQuizActive(player.id)) continue;
        const inventory = player.getComponent("minecraft:inventory");
        if (!inventory) continue;
        const container = inventory.container;
        if (!container) continue;

        const slot = container.getItem(player.selectedSlotIndex);
        const currentItemId = slot ? slot.typeId : null;
        const lastId = lastHeldItem.get(player.id);

        if (currentItemId === lastId) continue;

        // DEBUG: log every item switch

        if (!currentItemId) {
          lastHeldItem.set(player.id, currentItemId);
          continue;
        }

        const word = itemMap.get(currentItemId);
        if (!word) {
          lastHeldItem.set(player.id, currentItemId);
          continue;
        }
        const id = word.id;

        const playerLevel = getPlayerLevel(player);
        const inLevel = word.level <= playerLevel;

        if (!inLevel && !CONFIG.outOfLevelEnabled) {
          lastHeldItem.set(player.id, currentItemId);
          continue;
        }

        const onCooldown = isOnCooldown(player.id, id, inLevel);
        if (onCooldown) {
          lastHeldItem.set(player.id, currentItemId);
          continue;
        }

        lastHeldItem.set(player.id, currentItemId);

        // v3.0: phrase check
        if (inLevel && hasLearnedNoun(player, id)) {
          const phraseEntry = foodPhraseMap.get(id);
          if (phraseEntry) {
            setCooldown(player.id, id);
            showPhrase(player, phraseEntry, phraseEntry.level);
            continue;
          }
        }

        setCooldown(player.id, id);
        playWordAudio(player, id, "items");


        if (inLevel) {
          const result = unlockWord(player, "items", id, word.level);
          showFullExperience(player, word, result.isNew);
          if (result.leveledUp) {
            system.runTimeout(() => { celebrateLevelUp(player, result.newLevel); }, 40);
          }
        } else {
          showLightExperience(player, word);
        }
      } catch (e) {
        console.warn("[ItemLearn ERROR] " + e);
      }
    }
  }, CHECK_INTERVAL);
}
