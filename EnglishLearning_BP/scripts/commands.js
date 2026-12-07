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
  getEffectiveStage,
  setPlayerStage,
  setStageById,
  findPlayerRecord,
} from "./progress.js";
import { startQuiz, getReviewSummary } from "./quizCore.js";
import { giveLearnCard, hasLearnCard, normalizeLearningItems } from "./bookMenu.js";
import { openPhonicsMenu } from "./phonicsCore.js";
import { levels, getTotalWordCount, getWordCount } from "./vocab/index.js";
import { getPhraseCount } from "./phraseData.js";
import { getSituationCount, getLevelSituationCount } from "./sentenceData.js";
import { CONFIG } from "./config.js";
import {
  STAGE_FOLLOW_CONFIG,
  effectiveStage,
  stageLabel,
  stageDescription,
  parseStage,
} from "./stage.js";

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

function formatDue(timestamp) {
  if (!timestamp) return "无";
  const minutes = Math.ceil(Math.max(0, timestamp - Date.now()) / 60000);
  if (minutes <= 1) return "即将到期";
  if (minutes < 60) return minutes + " 分钟后";
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours + " 小时后";
  return Math.floor(hours / 24) + " 天后";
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
  reply(viewer, "§a阶段: §f" + stageLabel(getEffectiveStage(progress)) + "§r");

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

  const review = getReviewSummary(target.id, progress);
  reply(viewer, "§a待复习: §f" + review.due + "§r");
  reply(viewer, "§a连续复习: §f" + review.stats.streak + " 天（最佳 " + review.stats.best + " 天）§r");
}

export function showReviewSummary(viewer, target) {
  const progress = target.progress;
  const summary = getReviewSummary(target.id, progress);
  const stats = summary.stats;

  reply(viewer, "§e§l📚 Review for " + target.name + "§r");
  reply(viewer, "§a───────────────────────§r");
  reply(viewer, "§a已学: §f" + progress.totalWords + " 词 / " + progress.totalPhrases + " 短语§r");
  reply(viewer, "§a待复习: §f" + summary.due + "§r");
  reply(viewer, "§a连续: §f" + stats.streak + " 天 · 最佳 " + stats.best + " 天§r");
  reply(viewer, "§a最近复习: §f" + (stats.lastDay || "无") + "§r");
  reply(viewer, "§a最近到期: §f" + formatDue(summary.nextDueMs) + "§r");

  if (summary.items.length > 0) {
    reply(viewer, "§a───────────────────────§r");
    for (let i = 0; i < summary.items.length; i++) {
      const item = summary.items[i];
      reply(viewer, "§7" + (i + 1) + ". §f" + item.en + " §7/ " + item.cn + "§r");
    }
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
  reply(player, "§7右键英语学习万能卡可以打开下面的全部功能。§r");
  reply(player, "§a───────────────────────§r");
  reply(player, "§b/eng:words §7— 查看自己的单词图鉴§r");
  reply(player, "§b/eng:sentences §7— 查看情景对话收集§r");
  reply(player, "§b/eng:quiz §7— 开始英语复习§r");
  reply(player, "§b/eng:book §7— 领取英语学习万能卡§r");
  reply(player, "§b/eng:phonics §7— 打开自然拼读课程§r");
  reply(player, "§b/eng:review [玩家] §7— 查看复习摘要，支持离线玩家（查看他人需管理员）§r");
  reply(player, "§b/eng:progress [玩家] §7— 查看学习进度与当前任务，支持离线玩家（需管理员）§r");
  reply(player, "§b/eng:level [阶段] [玩家] §7— 查看或设置学习阶段（auto/nouns/phrases/all）§r");
  reply(player, "§b/eng:commands §7— 显示本命令列表§r");
}

/** Print the effective stage and where it comes from. */
function showStage(viewer, target) {
  const progress = target.progress;
  const stage = getEffectiveStage(progress);
  let source = "默认";
  if (progress.stage >= 1) source = "个人设置";
  else if (CONFIG.childAge > 0) source = "跟随配置 " + CONFIG.childAge + " 岁";
  reply(viewer, "§a学习阶段: §f" + stageLabel(stage) + "§7（" + source + "）§r");
  reply(viewer, "§7" + stageDescription(stage) + "§r");
}

function stageForMessage(stage) {
  return stage === STAGE_FOLLOW_CONFIG ? effectiveStage(0, CONFIG.childAge) : stage;
}

function stageMessage(stage) {
  const resolved = stageForMessage(stage);
  const prefix =
    stage === STAGE_FOLLOW_CONFIG ? "§a阶段已改为跟随配置：§f" : "§a阶段已设为：§f";
  return prefix + stageLabel(resolved) + "§r\n§7" + stageDescription(resolved) + "§r";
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
      player: online,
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
      name: "eng:quiz",
      description: "Start the review quiz / 开始英语复习",
      permissionLevel: CommandPermissionLevel.Any,
      cheatsRequired: false,
    },
    makeCallback((player) => startQuiz(player))
  );

  registry.registerCommand(
    {
      name: "eng:book",
      description: "Get the learning card / 领取英语学习万能卡",
      permissionLevel: CommandPermissionLevel.Any,
      cheatsRequired: false,
    },
    makeCallback((player) => {
      normalizeLearningItems(player);
      if (hasLearnCard(player)) {
        reply(player, "§e你已经有英语学习万能卡了。§r");
        return;
      }
      if (!giveLearnCard(player, true)) {
        reply(player, "§c卡片无法发放，请清理背包后再试。§r");
      }
    })
  );

  registry.registerCommand(
    {
      name: "eng:phonics",
      description: "Open phonics lessons / 打开自然拼读课程",
      permissionLevel: CommandPermissionLevel.Any,
      cheatsRequired: false,
    },
    makeCallback((player) => {
      openPhonicsMenu(player);
    })
  );

  registry.registerCommand(
    {
      name: "eng:review",
      description: "Show a review summary / 查看复习摘要",
      permissionLevel: CommandPermissionLevel.Any,
      cheatsRequired: false,
      optionalParameters: [
        { name: "player", type: CustomCommandParamType.String },
      ],
    },
    makeCallback((sender, nameArg) => {
      const query = nameArg == null ? "" : String(nameArg).trim();
      if (!query) {
        showReviewSummary(sender, {
          id: sender.id,
          name: sender.name,
          online: true,
          progress: getProgress(sender),
        });
        return;
      }

      if (sender.commandPermissionLevel < CommandPermissionLevel.GameDirectors) {
        reply(sender, "§c只有管理员可以查看其他玩家。§r");
        return;
      }

      const target = resolveTarget(query);
      if (!target) {
        reply(sender, "§c找不到玩家: " + query + "§r");
        return;
      }
      showReviewSummary(sender, target);
    })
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
      name: "eng:level",
      description: "Show or set the learning stage / 查看或设置学习阶段",
      permissionLevel: CommandPermissionLevel.Any,
      cheatsRequired: false,
      optionalParameters: [
        { name: "stage", type: CustomCommandParamType.String },
        { name: "player", type: CustomCommandParamType.String },
      ],
    },
    makeCallback((sender, stageArg, nameArg) => {
      const stageText = stageArg == null ? "" : String(stageArg).trim();
      const name = nameArg == null ? "" : String(nameArg).trim();

      if (!stageText) {
        showStage(sender, {
          id: sender.id,
          name: sender.name,
          online: true,
          player: sender,
          progress: getProgress(sender),
        });
        return;
      }

      const stage = parseStage(stageText);
      if (stage == null) {
        reply(sender, "§c无效的阶段。可用: auto, nouns, phrases, all§r");
        return;
      }

      if (!name) {
        setPlayerStage(sender, stage);
        reply(sender, stageMessage(stage));
        return;
      }

      if (sender.commandPermissionLevel < CommandPermissionLevel.GameDirectors) {
        reply(sender, "§c只有管理员可以修改其他玩家的阶段。§r");
        return;
      }

      const target = resolveTarget(name);
      if (!target) {
        reply(sender, "§c找不到玩家: " + name + "§r");
        return;
      }

      if (target.player) setPlayerStage(target.player, stage);
      else setStageById(target.id, stage);

      reply(sender, "§a已将 " + target.name + " 的阶段设为：§f" + stageLabel(stageForMessage(stage)) + "§r");
      if (target.player && target.player.id !== sender.id) {
        reply(target.player, stageMessage(stage));
      }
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
