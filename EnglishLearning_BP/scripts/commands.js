// commands.js - Custom command registration and parent progress view
import {
  system,
  CommandPermissionLevel,
  CustomCommandStatus,
  CustomCommandParamType,
} from "@minecraft/server";
import { showAlbum, getProgress } from "./progress.js";
import { levels, getTotalWordCount, getWordCount } from "./vocab/index.js";
import { getPhraseCount } from "./phraseData.js";
import { getActiveQuest } from "./quest.js";

function reply(player, text) {
  try {
    player.sendMessage(text);
  } catch (e) {}
}

function isPlayer(entity) {
  return !!entity && entity.typeId === "minecraft:player";
}

function pickPlayer(value) {
  if (!value) return undefined;
  if (Array.isArray(value)) return value.find(isPlayer);
  return isPlayer(value) ? value : undefined;
}

/**
 * Show one player's learning progress to another player.
 * `viewer` receives the messages, `target` is the player being inspected.
 */
export function showPlayerProgress(viewer, target) {
  const progress = getProgress(target);
  const maxWords = getTotalWordCount();
  const maxPhrases = getPhraseCount();

  reply(viewer, "§e§l📊 " + target.name + " 的学习进度§r");
  reply(viewer, "§a───────────────────────§r");

  const lvl = levels[progress.level - 1];
  const levelText = lvl
    ? "§fLv." + progress.level + " " + lvl.star + " " + lvl.nameCn + " " + lvl.name
    : "§fLv." + progress.level;
  reply(viewer, "§a等级: " + levelText + "§r");

  reply(viewer, "§a单词: §f" + progress.totalWords + " / " + maxWords + "§r");
  let levelLine = "";
  for (let i = 0; i < levels.length; i++) {
    const key = "level" + (i + 1);
    const unlocked = (progress.unlocked[key] || []).length;
    levelLine += "§7Lv" + (i + 1) + " §f" + unlocked + "/" + getWordCount(i + 1) + "  ";
  }
  reply(viewer, "  " + levelLine + "§r");

  reply(viewer, "§a短语: §f" + progress.totalPhrases + " / " + maxPhrases + "§r");
  reply(viewer, "§a任务: §f已完成 " + progress.questsCompleted + " 个§r");

  const quest = getActiveQuest(target.id);
  if (quest) {
    const typeText = quest.questType === "block" ? "DIG" : "FIND";
    reply(viewer, "§a当前任务: §f" + typeText + " " + quest.targetEn + " §7(" + quest.targetCn + ")§r");
  } else {
    reply(viewer, "§a当前任务: §7无§r");
  }
}

export function showHelp(player) {
  reply(player, "§e§l📘 English Learning 命令§r");
  reply(player, "§a───────────────────────§r");
  reply(player, "§b/eng:words §7— 查看自己的单词图鉴§r");
  reply(player, "§b/eng:album §7— 同 /eng:words§r");
  reply(player, "§b/eng:progress [玩家] §7— 查看学习进度与当前任务（需管理员，目标须在线）§r");
  reply(player, "§b/eng:commands §7— 显示本命令列表§r");
}

// Custom command callbacks run in read-only mode, so defer all world access.
function makeCallback(handler) {
  return (origin, ...args) => {
    const player = isPlayer(origin.sourceEntity) ? origin.sourceEntity : undefined;
    if (!player) {
      return { status: CustomCommandStatus.Failure, message: "Run this command as a player." };
    }
    system.runTimeout(() => {
      try {
        handler(player, ...args);
      } catch (e) {
        reply(player, "§cCommand failed: " + e);
      }
    }, 1);
    return { status: CustomCommandStatus.Success };
  };
}

export function registerCommands(registry) {
  registry.registerCommand(
    {
      name: "eng:words",
      description: "Show the English word album / 查看英语图鉴",
      permissionLevel: CommandPermissionLevel.Any,
      cheatsRequired: false,
    },
    makeCallback((player) => showAlbum(player))
  );

  registry.registerCommand(
    {
      name: "eng:album",
      description: "Show the English word album / 查看英语图鉴",
      permissionLevel: CommandPermissionLevel.Any,
      cheatsRequired: false,
    },
    makeCallback((player) => showAlbum(player))
  );

  registry.registerCommand(
    {
      name: "eng:progress",
      description: "Show a player's learning progress / 查看玩家学习进度",
      permissionLevel: CommandPermissionLevel.GameDirectors,
      cheatsRequired: false,
      optionalParameters: [
        { name: "player", type: CustomCommandParamType.PlayerSelector },
      ],
    },
    makeCallback((sender, playerArg) => {
      const target = pickPlayer(playerArg) || sender;
      showPlayerProgress(sender, target);
    })
  );

  registry.registerCommand(
    {
      name: "eng:commands",
      description: "List all English Learning commands / 查看命令列表",
      permissionLevel: CommandPermissionLevel.Any,
      cheatsRequired: false,
    },
    makeCallback((player) => showHelp(player))
  );
}
