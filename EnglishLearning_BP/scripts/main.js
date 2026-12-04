// main.js - English Learning Addon v4.0 Entry Point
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

console.warn("[English Learning v4.0] Loading...");
try { startProximityDetection(); console.warn("[English Learning v4.0] Proximity OK"); } catch (e) { console.warn("[English Learning v4.0] Proximity FAIL: " + e); }
try { startSentenceTriggers(); console.warn("[English Learning v4.0] Sentences OK"); } catch (e) { console.warn("[English Learning v4.0] Sentences FAIL: " + e); }
try { startBlockLearning(); console.warn("[English Learning v4.0] BlockLearn OK"); } catch (e) { console.warn("[English Learning v4.0] BlockLearn FAIL: " + e); }
try { startItemLearning(); console.warn("[English Learning v4.0] ItemLearn OK"); } catch (e) { console.warn("[English Learning v4.0] ItemLearn FAIL: " + e); }
try { startQuestSystem(); console.warn("[English Learning v4.0] Quest OK"); } catch (e) { console.warn("[English Learning v4.0] Quest FAIL: " + e); }
try { startPhraseKill(); console.warn("[English Learning v4.0] PhraseKill OK"); } catch (e) { console.warn("[English Learning v4.0] PhraseKill FAIL: " + e); }
try { startPhraseEvents(); console.warn("[English Learning v4.0] PhraseEvents OK"); } catch (e) { console.warn("[English Learning v4.0] PhraseEvents FAIL: " + e); }

// Custom commands: /eng:words, /eng:progress, /eng:commands
try {
  system.beforeEvents.startup.subscribe((event) => {
    registerCommands(event.customCommandRegistry);
  });
} catch (e) {
  console.warn("[English Learning v4.0] Command registration FAIL: " + e);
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
          "§a§l🎓 英语启蒙 English Learning v4.0§r\n" +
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

console.warn("[English Learning v4.0] Addon loaded! 5 levels, " + getTotalWordCount() + " words, " + getPhraseCount() + " phrases, " + getSituationCount() + " situations");
