// main.js - English Learning Addon v4.8.0 Entry Point
import { world, system, ItemStack } from "@minecraft/server";
import { startProximityDetection } from "./proximity.js";
import { startSentenceTriggers } from "./sentenceTrigger.js";
import { startBlockLearning } from "./blockLearn.js";
import { startItemLearning } from "./itemLearn.js";
import { startPhraseKill } from "./phraseKill.js";
import { startPhraseEvents } from "./phraseEvent.js";
import { startQuizSystem } from "./quizCore.js";
import {
  registerLearnCardComponent,
  clearBookMenuState,
  normalizeLearningItems,
  hasLearnCard,
} from "./bookMenu.js";
import { clearPhonicsSession } from "./phonicsCore.js";
import { PHONICS_LESSONS, PHONICS_WORDS } from "./phonicsData.js";
import { LEARN_CARD_TYPE } from "./learnCard.js";
import { getProgress, getEffectiveStage, rememberPlayer, markPlayerOffline, clearProgressCache } from "./progress.js";
import { stageLabel } from "./stage.js";
import { registerCommands } from "./commands.js";
import { levels, getTotalWordCount } from "./vocab/index.js";
import { getPhraseCount } from "./phraseData.js";
import { getSituationCount } from "./sentenceData.js";

console.warn("[English Learning v4.10.0] Loading...");
try { startProximityDetection(); console.warn("[English Learning v4.10.0] Proximity OK"); } catch (e) { console.warn("[English Learning v4.10.0] Proximity FAIL: " + e); }
try { startSentenceTriggers(); console.warn("[English Learning v4.10.0] Sentences OK"); } catch (e) { console.warn("[English Learning v4.10.0] Sentences FAIL: " + e); }
try { startBlockLearning(); console.warn("[English Learning v4.10.0] BlockLearn OK"); } catch (e) { console.warn("[English Learning v4.10.0] BlockLearn FAIL: " + e); }
try { startItemLearning(); console.warn("[English Learning v4.10.0] ItemLearn OK"); } catch (e) { console.warn("[English Learning v4.10.0] ItemLearn FAIL: " + e); }
try { startPhraseKill(); console.warn("[English Learning v4.10.0] PhraseKill OK"); } catch (e) { console.warn("[English Learning v4.10.0] PhraseKill FAIL: " + e); }
try { startPhraseEvents(); console.warn("[English Learning v4.10.0] PhraseEvents OK"); } catch (e) { console.warn("[English Learning v4.10.0] PhraseEvents FAIL: " + e); }
try { startQuizSystem(); console.warn("[English Learning v4.10.0] Quiz OK"); } catch (e) { console.warn("[English Learning v4.10.0] Quiz FAIL: " + e); }

// Custom commands: /eng:words, /eng:sentences, /eng:quiz, /eng:review, /eng:progress, /eng:commands
try {
  system.beforeEvents.startup.subscribe((event) => {
    registerLearnCardComponent(event.itemComponentRegistry);
    registerCommands(event.customCommandRegistry);
  });
} catch (e) {
  console.warn("[English Learning v4.10.0] Command registration FAIL: " + e);
}

// Welcome message on first spawn
world.afterEvents.playerSpawn.subscribe((event) => {
  try { rememberPlayer(event.player); } catch (e) {}
  system.runTimeout(() => {
    try {
      if (!event.player.isValid) return;
      const had = hasLearnCard(event.player);
      normalizeLearningItems(event.player);
      if (!had) console.warn("[English Learning] learning card ready for " + event.player.name);
    } catch (e) {}
  }, 45);
  if (event.initialSpawn) {
    const p = event.player;
    system.runTimeout(() => {
      try {
        const dim = p.dimension;
        const sel = '@a[name="' + p.name + '"]';
        const progress = getProgress(p);
        const lvl = levels[progress.level - 1];
        const msg = JSON.stringify({ rawtext: [{ text:
          "§a§l🎓 英语启蒙 English Learning v4.10.0§r\n" +
          "§f当前等级: " + lvl.star + " Lv." + progress.level + " " + lvl.nameCn + "§r\n" +
          "§7靠近动物 · 挖/放方块 · 切换手持物品 · 击杀怪物 来学习英语§r\n" +
          "§7学习阶段: " + stageLabel(getEffectiveStage(progress)) + " · /eng:level 修改§r\n" +
          "§7右键英语学习万能卡打开学习菜单 · 夜里点床开始复习§r\n" +
          "§7右键拼读卡 · /eng:phonics 自然拼读§r\n" +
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
  try { clearPhonicsSession(event.playerId); } catch (e) {}
  try { clearProgressCache(event.playerId); } catch (e) {}
  try { clearBookMenuState(event.playerId); } catch (e) {}
});

system.run(() => {
  try {
    const probe = new ItemStack(LEARN_CARD_TYPE, 1);
    console.warn("[English Learning v4.10.0] Learn card item OK: " + probe.typeId);
  } catch (e) {
    console.warn("[English Learning v4.10.0] Quiz book item FAIL: " + e);
  }
  try {
    const probe = new ItemStack("eng:quiz_book", 1);
    console.warn("[English Learning v4.10.0] Legacy book item OK: " + probe.typeId);
  } catch (e) {
    console.warn("[English Learning v4.10.0] Legacy book item FAIL: " + e);
  }
});

console.warn("[English Learning v4.10.0] Addon loaded! 5 levels, " + getTotalWordCount() + " words, " + getPhraseCount() + " phrases, " + getSituationCount() + " situations, " + PHONICS_LESSONS.length + " phonics lessons, " + PHONICS_WORDS.length + " phonics words");
