// main.js - English Learning Addon v4.5.4 Entry Point
import { world, system, ItemStack } from "@minecraft/server";
import { startProximityDetection } from "./proximity.js";
import { startSentenceTriggers } from "./sentenceTrigger.js";
import { startBlockLearning } from "./blockLearn.js";
import { startItemLearning } from "./itemLearn.js";
import { startPhraseKill } from "./phraseKill.js";
import { startPhraseEvents } from "./phraseEvent.js";
import { startQuizSystem, registerQuizBookComponent } from "./quizCore.js";
import { QUIZ_BOOK_TYPE } from "./quizBook.js";
import { getProgress, rememberPlayer, markPlayerOffline } from "./progress.js";
import { registerCommands } from "./commands.js";
import { levels, getTotalWordCount } from "./vocab/index.js";
import { getPhraseCount } from "./phraseData.js";
import { getSituationCount } from "./sentenceData.js";

console.warn("[English Learning v4.5.4] Loading...");
try { startProximityDetection(); console.warn("[English Learning v4.5.4] Proximity OK"); } catch (e) { console.warn("[English Learning v4.5.4] Proximity FAIL: " + e); }
try { startSentenceTriggers(); console.warn("[English Learning v4.5.4] Sentences OK"); } catch (e) { console.warn("[English Learning v4.5.4] Sentences FAIL: " + e); }
try { startBlockLearning(); console.warn("[English Learning v4.5.4] BlockLearn OK"); } catch (e) { console.warn("[English Learning v4.5.4] BlockLearn FAIL: " + e); }
try { startItemLearning(); console.warn("[English Learning v4.5.4] ItemLearn OK"); } catch (e) { console.warn("[English Learning v4.5.4] ItemLearn FAIL: " + e); }
try { startPhraseKill(); console.warn("[English Learning v4.5.4] PhraseKill OK"); } catch (e) { console.warn("[English Learning v4.5.4] PhraseKill FAIL: " + e); }
try { startPhraseEvents(); console.warn("[English Learning v4.5.4] PhraseEvents OK"); } catch (e) { console.warn("[English Learning v4.5.4] PhraseEvents FAIL: " + e); }
try { startQuizSystem(); console.warn("[English Learning v4.5.4] Quiz OK"); } catch (e) { console.warn("[English Learning v4.5.4] Quiz FAIL: " + e); }

// Custom commands: /eng:words, /eng:sentences, /eng:quiz, /eng:review, /eng:progress, /eng:commands
try {
  system.beforeEvents.startup.subscribe((event) => {
    registerQuizBookComponent(event.itemComponentRegistry);
    registerCommands(event.customCommandRegistry);
  });
} catch (e) {
  console.warn("[English Learning v4.5.4] Command registration FAIL: " + e);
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
          "§a§l🎓 英语启蒙 English Learning v4.5.4§r\n" +
          "§f当前等级: " + lvl.star + " Lv." + progress.level + " " + lvl.nameCn + "§r\n" +
          "§7靠近动物 · 挖/放方块 · 切换手持物品 · 击杀怪物 来学习英语§r\n" +
          "§7右键复习书或夜里点床开始复习 · /eng:words 图鉴 · /eng:sentences 情景§r\n" +
          "§7/eng:progress 学习进度 · /eng:commands 命令§r"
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

system.run(() => {
  try {
    const probe = new ItemStack(QUIZ_BOOK_TYPE, 1);
    console.warn("[English Learning v4.5.4] Quiz book item OK: " + probe.typeId);
  } catch (e) {
    console.warn("[English Learning v4.5.4] Quiz book item FAIL: " + e);
  }
});

console.warn("[English Learning v4.5.4] Addon loaded! 5 levels, " + getTotalWordCount() + " words, " + getPhraseCount() + " phrases, " + getSituationCount() + " situations");
