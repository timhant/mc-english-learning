// commands.js - Custom command registration and parent progress view
import {
  world,
  system,
  CommandPermissionLevel,
  CustomCommandStatus,
  CustomCommandParamType,
} from "@minecraft/server";
import {
  showAlbum,
  getProgress,
  getProgressById,
  findPlayerRecord,
} from "./progress.js";
import { levels, getTotalWordCount, getWordCount } from "./vocab/index.js";
import { getPhraseCount } from "./phraseData.js";
import { getSituationCount, getLevelSituationCount } from "./sentenceData.js";
import { getActiveQuest } from "./quest.js";

function reply(player, text) {
  try {
    player.sendMessage(text);
  } catch (e) {}
}

function isPlayer(entity) {
  return !!entity && entity.typeId === "minecraft:player";
}

function timeAgo(timestamp) {
  if (!timestamp) return "未知";
  const diff = Math.max(0, Date.now() - timestamp);
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return minutes + " 分钟前";
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours + " 小时前";
  return Math.floor(hours / 24) + " 天前";
}

/**
 * Show one player's learning progress to another player.
 * `target` is { id, name, online, lastSeen, progress }.
 */
export function showPlayerProgress(viewer, target) {
  const progress = target.progress;
  const maxWords = getTotalWordCount();
  const maxPhrases = getPhraseCount();

  reply(viewer, "§e§l📊 " + target.name + " 的学习进度§r");
  reply(viewer, "§a───────────────────────§r");

  if (target.online) {
    reply(viewer, "§a状态: §f在线§r");
  } else {
    reply(viewer, "§7状态: 离线 · 上次在线 " + timeAgo(target.lastSeen) + "§r");
  }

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
  reply(viewer, "§a情景: §f" + progress.totalSentences + " / " + getSituationCount() + "§r");
  reply(viewer, "§a任务: §f已完成 " + progress.questsCompleted + " 个§r");

  const quest = target.online ? getActiveQuest(target.id) : null;
  if (quest) {
    const typeText = quest.questType === "block" ? "DIG" : "FIND";
    reply(viewer, "§a当前任务: §f" + typeText + " " + quest.targetEn + " §7(" + quest.targetCn + ")§r");
  } else {
    reply(viewer, "§a当前任务: §7无§r");
  }
}

export function showSentenceAlbum(player) {
  const progress = getProgress(player);
  const total = progress.totalSentences;
  const max = getSituationCount();

  reply(player, "§e§l💬 情景对话 (" + total + "/" + max + ") §dLv." + progress.level + "§r");
  reply(player, "§a───────────────────────§r");

  for (let i = 0; i < levels.length; i++) {
    const num = i + 1;
    const lvl = levels[i];
    const unlocked = (progress.sentences["level" + num] || []).length;
    const count = getLevelSituationCount(num);
    if (num > progress.level) {
      reply(player, "§7" + lvl.star + " " + lvl.nameCn + " 🔒§r");
    } else {
      reply(player, "§b" + lvl.star + " " + lvl.nameCn + " (" + unlocked + "/" + count + ")§r");
    }
  }

  reply(player, "§a───────────────────────§r");
  reply(player, "§e🏆 Total: " + total + " / " + max + "§r");
}

export function showHelp(player) {
  reply(player, "§e§l📘 English Learning 命令§r");
  reply(player, "§a───────────────────────§r");
  reply(player, "§b/eng:words §7— 查看自己的单词图鉴§r");
  reply(player, "§b/eng:sentences §7— 查看情景对话收集§r");
  reply(player, "§b/eng:progress [玩家] §7— 查看学习进度与当前任务，支持离线玩家（需管理员）§r");
  reply(player, "§b/eng:commands §7— 显示本命令列表§r");
}

/** Find an online player by name, then fall back to the saved offline record. */
function resolveTarget(query) {
  const text = String(query == null ? "" : query).trim();
  if (!text) return null;

  const lower = text.toLowerCase();
  let online;
  try {
    online = world.getAllPlayers().find((p) => p.name.toLowerCase() === lower);
  } catch (e) {}
  if (online) {
    return {
      id: online.id,
      name: online.name,
      online: true,
      progress: getProgress(online),
    };
  }

  const record = findPlayerRecord(text);
  if (!record) return null;
  return {
    id: record.id,
    name: record.name,
    online: false,
    lastSeen: record.lastSeen,
    progress: getProgressById(record.id),
  };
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
      name: "eng:sentences",
      description: "Show the situational dialogue collection / 查看情景对话收集",
      permissionLevel: CommandPermissionLevel.Any,
      cheatsRequired: false,
    },
    makeCallback((player) => showSentenceAlbum(player))
  );

  registry.registerCommand(
    {
      name: "eng:progress",
      description: "Show an online or offline player's progress / 查看玩家学习进度",
      permissionLevel: CommandPermissionLevel.GameDirectors,
      cheatsRequired: false,
      optionalParameters: [
        { name: "player", type: CustomCommandParamType.String },
      ],
    },
    makeCallback((sender, nameArg) => {
      const query = nameArg == null ? "" : String(nameArg).trim();
      if (!query) {
        showPlayerProgress(sender, {
          id: sender.id,
          name: sender.name,
          online: true,
          progress: getProgress(sender),
        });
        return;
      }

      const target = resolveTarget(query);
      if (!target) {
        reply(sender, "§c找不到玩家: " + query + "§r");
        reply(sender, "§7请检查名字拼写。带空格的玩家名要用引号，例如 /eng:progress \"Tim Hant\"§r");
        return;
      }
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
