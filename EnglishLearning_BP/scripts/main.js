// main.js - English Learning Addon v4.1 Entry Point
import { world, system } from "@minecraft/server";
import { startProximityDetection } from "./proximity.js";
import { startSentenceTriggers } from "./sentenceTrigger.js";
import { startBlockLearning } from "./blockLearn.js";
import { startItemLearning } from "./itemLearn.js";
import { startQuestSystem } from "./quest.js";
import { startPhraseKill } from "./phraseKill.js";
import { startPhraseEvents } from "./phraseEvent.js";
import { getProgress, rememberPlayer, markPlayerOffline } from "./progress.js";
import { registerCommands } from "./commands.js";
import { levels, getTotalWordCount } from "./vocab/index.js";
import { getPhraseCount } from "./phraseData.js";
import { getSituationCount } from "./sentenceData.js";

console.warn("[English Learning v4.1] Loading...");
try { startProximityDetection(); console.warn("[English Learning v4.1] Proximity OK"); } catch (e) { console.warn("[English Learning v4.1] Proximity FAIL: " + e); }
try { startSentenceTriggers(); console.warn("[English Learning v4.1] Sentences OK"); } catch (e) { console.warn("[English Learning v4.1] Sentences FAIL: " + e); }
try { startBlockLearning(); console.warn("[English Learning v4.1] BlockLearn OK"); } catch (e) { console.warn("[English Learning v4.1] BlockLearn FAIL: " + e); }
try { startItemLearning(); console.warn("[English Learning v4.1] ItemLearn OK"); } catch (e) { console.warn("[English Learning v4.1] ItemLearn FAIL: " + e); }
try { startQuestSystem(); console.warn("[English Learning v4.1] Quest OK"); } catch (e) { console.warn("[English Learning v4.1] Quest FAIL: " + e); }
try { startPhraseKill(); console.warn("[English Learning v4.1] PhraseKill OK"); } catch (e) { console.warn("[English Learning v4.1] PhraseKill FAIL: " + e); }
try { startPhraseEvents(); console.warn("[English Learning v4.1] PhraseEvents OK"); } catch (e) { console.warn("[English Learning v4.1] PhraseEvents FAIL: " + e); }

// Custom commands: /eng:words, /eng:progress, /eng:commands
try {
  system.beforeEvents.startup.subscribe((event) => {
    registerCommands(event.customCommandRegistry);
  });
} catch (e) {
  console.warn("[English Learning v4.1] Command registration FAIL: " + e);
}

// Welcome message on first spawn
world.afterEvents.playerSpawn.subscribe((event) => {
  try { rememberPlayer(event.player); } catch (e) {}
  if (event.initialSpawn) {
    const p = event.player;
    system.runTimeout(() => {
      try {
        const dim = p.dimension;
        const sel = '@a[name="' + p.name + '"]';
        const progress = getProgress(p);
        const lvl = levels[progress.level - 1];
        const msg = JSON.stringify({ rawtext: [{ text:
          "§a§l🎓 英语启蒙 English Learning v4.1§r\n" +
          "§f当前等级: " + lvl.star + " Lv." + progress.level + " " + lvl.nameCn + "§r\n" +
          "§7靠近动物 · 挖/放方块 · 切换手持物品 · 击杀怪物 来学习英语§r\n" +
          "§7输入 /eng:words 查看图鉴 · /eng:sentences 情景对话 · /eng:commands 查看命令§r"
        }] });
        dim.runCommand("tellraw " + sel + " " + msg);
      } catch (e) {}
    }, 40);
  }
});

// Keep the offline name index up to date
world.afterEvents.playerLeave.subscribe((event) => {
  try { markPlayerOffline(event.playerName, event.playerId); } catch (e) {}
});

console.warn("[English Learning v4.1] Addon loaded! 5 levels, " + getTotalWordCount() + " words, " + getPhraseCount() + " phrases, " + getSituationCount() + " situations");
