// main.js - English Learning Addon v3.1 Entry Point
import { world, system, CommandPermissionLevel, CustomCommandStatus } from "@minecraft/server";
import { startProximityDetection } from "./proximity.js";
import { startBlockLearning } from "./blockLearn.js";
import { startItemLearning } from "./itemLearn.js";
import { startQuestSystem } from "./quest.js";
import { startPhraseKill } from "./phraseKill.js";
import { startPhraseEvents } from "./phraseEvent.js";
import { showAlbum, getProgress } from "./progress.js";
import { levels, getTotalWordCount } from "./vocab/index.js";
import { getPhraseCount } from "./phraseData.js";

console.warn("[English Learning v3.1] Loading...");
try { startProximityDetection(); console.warn("[English Learning v3.1] Proximity OK"); } catch (e) { console.warn("[English Learning v3.1] Proximity FAIL: " + e); }
try { startBlockLearning(); console.warn("[English Learning v3.1] BlockLearn OK"); } catch (e) { console.warn("[English Learning v3.1] BlockLearn FAIL: " + e); }
try { startItemLearning(); console.warn("[English Learning v3.1] ItemLearn OK"); } catch (e) { console.warn("[English Learning v3.1] ItemLearn FAIL: " + e); }
try { startQuestSystem(); console.warn("[English Learning v3.1] Quest OK"); } catch (e) { console.warn("[English Learning v3.1] Quest FAIL: " + e); }
try { startPhraseKill(); console.warn("[English Learning v3.1] PhraseKill OK"); } catch (e) { console.warn("[English Learning v3.1] PhraseKill FAIL: " + e); }
try { startPhraseEvents(); console.warn("[English Learning v3.1] PhraseEvents OK"); } catch (e) { console.warn("[English Learning v3.1] PhraseEvents FAIL: " + e); }

// Custom commands: /eng:words or /eng:album
function registerAlbumCommand(registry, name, description) {
  registry.registerCommand(
    {
      name,
      description,
      permissionLevel: CommandPermissionLevel.Any,
      cheatsRequired: false,
    },
    (origin) => {
      const player = origin.sourceEntity;
      if (!player || player.typeId !== "minecraft:player") {
        return { status: CustomCommandStatus.Failure, message: "Run this command as a player." };
      }
      system.runTimeout(() => {
        try { showAlbum(player); } catch (e) {}
      }, 1);
      return { status: CustomCommandStatus.Success };
    }
  );
}

try {
  system.beforeEvents.startup.subscribe((event) => {
    const registry = event.customCommandRegistry;
    registerAlbumCommand(registry, "eng:words", "Show the English word album / 查看英语图鉴");
    registerAlbumCommand(registry, "eng:album", "Show the English word album / 查看英语图鉴");
  });
} catch (e) {
  console.warn("[English Learning v3.1] Command registration FAIL: " + e);
}

// Welcome message on first spawn
world.afterEvents.playerSpawn.subscribe((event) => {
  if (event.initialSpawn) {
    const p = event.player;
    system.runTimeout(() => {
      try {
        const dim = p.dimension;
        const sel = '@a[name="' + p.name + '"]';
        const progress = getProgress(p);
        const lvl = levels[progress.level - 1];
        const msg = JSON.stringify({ rawtext: [{ text:
          "§a§l🎓 英语启蒙 English Learning v3.1§r\n" +
          "§f当前等级: " + lvl.star + " Lv." + progress.level + " " + lvl.nameCn + "§r\n" +
          "§7靠近动物 · 挖/放方块 · 切换手持物品 · 击杀怪物 来学习英语§r\n" +
          "§7输入 /eng:words 查看图鉴§r"
        }] });
        dim.runCommand("tellraw " + sel + " " + msg);
      } catch (e) {}
    }, 40);
  }
});

console.warn("[English Learning v3.1] Addon loaded! 5 levels, " + getTotalWordCount() + " words, " + getPhraseCount() + " phrases");
