// bookMenu.js - Learning card menu, sub pages and card inventory helpers.
// One card opens every feature, so players do not need to memorise commands.
import { system, ItemStack } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { CONFIG } from "./config.js";
import {
  getProgress,
  setPlayerStage,
} from "./progress.js";
import {
  startQuiz,
  getReviewSummary,
  isQuizSessionActive,
} from "./quizCore.js";
import { openPhonicsMenu } from "./phonicsCore.js";
import { isPhonicsActive } from "./quizState.js";
import { getMode, setMode } from "./phonicsProgress.js";
import { MODE_ADULT } from "./phonicsCodec.js";
import { levels, getWordCount, getTotalWordCount } from "./vocab/index.js";
import { getPhraseCount } from "./phraseData.js";
import { getSituationCount, getLevelSituationCount, allSituations } from "./sentenceData.js";
import {
  effectiveStage,
  stageLabel,
  stageDescription,
} from "./stage.js";
import {
  pageItems,
  formatWordLine,
  formatSituationTitle,
  formatLevelLabel,
  stageOptions,
  modeOptions,
} from "./bookMenuModel.js";
import {
  LEARN_CARD_TYPE,
  LEARN_CARD_NAME,
  LEARN_CARD_LORE,
  isLearnCardItem,
  isLegacyLearningItem,
  needsCardRefresh,
} from "./learnCard.js";

const WORD_PAGE_SIZE = 24;
const SITUATION_PAGE_SIZE = 9;
const FORM_BUSY_RETRY_TICKS = 20;
const FORM_BUSY_RETRIES = 3;

const menuCooldowns = new Map();
const menuDrivers = new Map();
let defaultMenuDriver = null;

/**
 * Test hook. When set, the card menu is answered by this function instead of
 * being shown to a client. Production never sets it.
 */
export function setBookMenuDriver(driver, playerId) {
  const value = typeof driver === "function" ? driver : null;
  if (playerId) {
    if (value) menuDrivers.set(playerId, value);
    else menuDrivers.delete(playerId);
    return;
  }
  defaultMenuDriver = value;
  if (!value) menuDrivers.clear();
}

export function clearBookMenuDriver(playerId) {
  setBookMenuDriver(null, playerId);
}

/** Drop cooldowns and test drivers for a player that left. */
export function clearBookMenuState(playerId) {
  clearBookMenuDriver(playerId);
  if (playerId) menuCooldowns.delete(playerId);
  else menuCooldowns.clear();
}

function getMenuDriver(player) {
  if (!player || !player.id) return defaultMenuDriver;
  return menuDrivers.get(player.id) || defaultMenuDriver;
}

function reply(player, text) {
  try {
    player.sendMessage(text);
  } catch (e) {}
}

function ready(player) {
  return Boolean(player && player.isValid);
}

function nextTick(fn) {
  system.runTimeout(() => {
    try {
      fn();
    } catch (e) {}
  }, 1);
}

/**
 * Show one form. When the client is still busy with the previous screen, retry
 * a few times before giving up.
 */
function showForm(player, form, attempt) {
  const driver = getMenuDriver(player);
  if (driver) {
    try {
      return Promise.resolve(driver(player, { kind: "bookMenu" }));
    } catch (e) {
      return Promise.resolve({ canceled: true, cancelationReason: "Error" });
    }
  }

  const tries = attempt || 0;
  let pending;
  try {
    pending = form.show(player);
  } catch (e) {
    return Promise.resolve({ canceled: true, cancelationReason: "Error" });
  }
  return pending.then(
    (response) => {
      const busy = response && response.canceled && response.cancelationReason === "UserBusy";
      if (busy && tries < FORM_BUSY_RETRIES && ready(player)) {
        return new Promise((resolve) => {
          system.runTimeout(() => {
            resolve(showForm(player, form, tries + 1));
          }, FORM_BUSY_RETRY_TICKS);
        });
      }
      return response;
    },
    () => ({ canceled: true, cancelationReason: "Error" })
  );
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

// ---------------------------------------------------------------- card item

function containerOf(player) {
  try {
    const inventory = player.getComponent("minecraft:inventory");
    return inventory ? inventory.container : null;
  } catch (e) {
    return null;
  }
}

export function createLearnCard() {
  const card = new ItemStack(LEARN_CARD_TYPE, 1);
  card.nameTag = LEARN_CARD_NAME;
  card.setLore(LEARN_CARD_LORE);
  return card;
}

export function hasLearnCard(player) {
  const container = containerOf(player);
  if (!container) return false;
  try {
    for (let i = 0; i < container.size; i++) {
      if (isLearnCardItem(container.getItem(i))) return true;
    }
  } catch (e) {}
  return false;
}

export function giveLearnCard(player, force) {
  if (!CONFIG.learnCardEnabled) return false;
  if (!force && hasLearnCard(player)) return false;

  try {
    const card = createLearnCard();
    const container = containerOf(player);
    if (container) {
      const leftover = container.addItem(card);
      if (leftover) {
        player.dimension.spawnItem(leftover, player.location);
        console.warn("[English Learning] card did not fit in the inventory, dropped for " + player.name);
      }
    } else {
      player.dimension.spawnItem(card, player.location);
    }
    reply(player, "§a获得英语学习万能卡。右键打开学习菜单。§r");
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Replace old learning items with the card and make sure the player has one.
 * Returns true when the player holds a card afterwards.
 */
export function normalizeLearningItems(player) {
  if (!CONFIG.learnCardEnabled) return false;
  const container = containerOf(player);
  if (!container) return false;

  let found = false;
  try {
    for (let i = 0; i < container.size; i++) {
      const item = container.getItem(i);
      if (!item) continue;
      if (isLegacyLearningItem(item)) {
        container.setItem(i, undefined);
        continue;
      }
      if (!isLearnCardItem(item)) continue;
      if (needsCardRefresh(item)) {
        container.setItem(i, createLearnCard());
      }
      found = true;
    }
  } catch (e) {}

  if (!found) {
    try {
      const leftover = container.addItem(createLearnCard());
      if (leftover) {
        player.dimension.spawnItem(leftover, player.location);
        return false;
      }
      found = true;
    } catch (e) {
      return false;
    }
  }
  return found;
}

// ---------------------------------------------------------------- main menu

/** Open the learning card menu. Used by the custom item component. */
export function openBookMenu(player) {
  if (!ready(player)) return false;

  if (isQuizSessionActive(player.id)) {
    reply(player, "§e复习正在进行中。");
    return true;
  }
  if (isPhonicsActive(player.id)) {
    reply(player, "§e先完成正在进行的拼读练习。");
    return true;
  }

  const now = Date.now();
  if ((menuCooldowns.get(player.id) || 0) > now) return true;
  menuCooldowns.set(player.id, now + CONFIG.cardCooldownSeconds * 1000);

  nextTick(() => {
    if (ready(player)) showMainMenu(player);
  });
  return true;
}

function showMainMenu(player) {
  if (!ready(player)) return;
  const progress = getProgress(player);
  const review = getReviewSummary(player.id, progress);
  const body =
    "§7等级 §f" + progress.level + " §7· 阶段 §f" + stageLabel(effectiveStage(progress.stage, CONFIG.childAge)) + "\n" +
    "§7待复习 §f" + review.due + " §7· 连续 §f" + review.stats.streak + " 天§r";

  const form = new ActionFormData()
    .title("§l英语学习万能卡")
    .body(body);

  const entries = [];
  const add = (kind, label) => {
    form.button(label);
    entries.push(kind);
  };

  add("review", "开始复习");
  add("phonics", "自然拼读");
  add("records", "我的记录");
  add("settings", "设置");
  add("close", "关闭");

  showForm(player, form).then((response) => {
    if (!ready(player) || response.canceled) return;
    const kind = entries[response.selection];
    if (kind === "review") {
      startQuiz(player, { fromBook: true });
    } else if (kind === "phonics") {
      nextTick(() => {
        if (!ready(player)) return;
        openPhonicsMenu(player, {
          onBack: () => showMainMenu(player),
          onSettings: () => showSettings(player),
        });
      });
    } else if (kind === "records") {
      nextTick(() => showRecords(player));
    } else if (kind === "settings") {
      nextTick(() => showSettings(player));
    }
  });
}

// ---------------------------------------------------------------- records

function showRecords(player) {
  const form = new ActionFormData()
    .title("§l我的记录")
    .body("§7查看学过的内容和复习情况。§r")
    .button("复习摘要")
    .button("学习进度")
    .button("单词图鉴")
    .button("情景收集")
    .button("返回")
    .button("关闭");

  showForm(player, form).then((response) => {
    if (!ready(player) || response.canceled) return;
    if (response.selection === 0) nextTick(() => showReviewSummaryForm(player));
    else if (response.selection === 1) nextTick(() => showProgressForm(player));
    else if (response.selection === 2) nextTick(() => showAlbumLevels(player));
    else if (response.selection === 3) nextTick(() => showSentenceLevels(player));
    else if (response.selection === 4) nextTick(() => showMainMenu(player));
  });
}

function showReviewSummaryForm(player) {
  const progress = getProgress(player);
  const summary = getReviewSummary(player.id, progress);
  const stats = summary.stats;

  let body =
    "§7已学 §f" + progress.totalWords + " 词§7 / §f" + progress.totalPhrases + " 短语\n" +
    "§7待复习 §f" + summary.due + "\n" +
    "§7连续 §f" + stats.streak + " 天§7 · 最佳 §f" + stats.best + " 天\n" +
    "§7最近复习 §f" + (stats.lastDay || "无") + "\n" +
    "§7最近到期 §f" + formatDue(summary.nextDueMs) + "\n";

  if (summary.items.length > 0) {
    body += "\n§7到期内容：\n";
    for (let i = 0; i < summary.items.length; i++) {
      const item = summary.items[i];
      body += "§f" + (i + 1) + ". " + item.en + " §7/ " + item.cn + "\n";
    }
  } else {
    body += "\n§7现在没有到期内容。§r";
  }

  const form = new ActionFormData()
    .title("§l复习摘要")
    .body(body)
    .button("开始复习")
    .button("返回")
    .button("关闭");

  showForm(player, form).then((response) => {
    if (!ready(player) || response.canceled) return;
    if (response.selection === 0) {
      startQuiz(player, { fromBook: true });
    } else if (response.selection === 1) {
      nextTick(() => showRecords(player));
    }
  });
}

function showProgressForm(player) {
  const progress = getProgress(player);
  const review = getReviewSummary(player.id, progress);
  const lvl = levels[progress.level - 1];
  const levelText = lvl
    ? "Lv." + progress.level + " " + lvl.nameCn + " " + lvl.name
    : "Lv." + progress.level;

  let body =
    "§7等级 §f" + levelText + "\n" +
    "§7阶段 §f" + stageLabel(effectiveStage(progress.stage, CONFIG.childAge)) + "\n" +
    "§7单词 §f" + progress.totalWords + " / " + getTotalWordCount() + "\n";

  for (let i = 0; i < levels.length; i++) {
    const key = "level" + (i + 1);
    const unlocked = (progress.unlocked[key] || []).length;
    body += "  §7" + (i + 1) + " 级 §f" + unlocked + "/" + getWordCount(i + 1) + "\n";
  }

  body +=
    "§7短语 §f" + progress.totalPhrases + " / " + getPhraseCount() + "\n" +
    "§7情景 §f" + progress.totalSentences + " / " + getSituationCount() + "\n" +
    "§7待复习 §f" + review.due + "\n" +
    "§7连续 §f" + review.stats.streak + " 天§7（最佳 §f" + review.stats.best + " 天§7）§r";

  const form = new ActionFormData()
    .title("§l学习进度")
    .body(body)
    .button("单词图鉴")
    .button("情景收集")
    .button("复习摘要")
    .button("返回")
    .button("关闭");

  showForm(player, form).then((response) => {
    if (!ready(player) || response.canceled) return;
    if (response.selection === 0) nextTick(() => showAlbumLevels(player));
    else if (response.selection === 1) nextTick(() => showSentenceLevels(player));
    else if (response.selection === 2) nextTick(() => showReviewSummaryForm(player));
    else if (response.selection === 3) nextTick(() => showRecords(player));
  });
}

// ---------------------------------------------------------------- word album

function showAlbumLevels(player) {
  const progress = getProgress(player);
  const form = new ActionFormData()
    .title("§l单词图鉴")
    .body(
      "§7已学 §f" + progress.totalWords + "§7/§f" + getTotalWordCount() + "\n" +
      "§7选择等级查看单词。§r"
    );

  const entries = [];
  for (let i = 0; i < levels.length; i++) {
    const lvl = levels[i];
    const num = i + 1;
    const unlocked = (progress.unlocked["level" + num] || []).length;
    const locked = num > progress.level;
    form.button(formatLevelLabel(num, lvl.nameCn, locked ? null : unlocked, getWordCount(num)));
    entries.push(num);
  }
  form.button("返回");
  form.button("关闭");

  showForm(player, form).then((response) => {
    if (!ready(player) || response.canceled) return;
    if (response.selection === entries.length) nextTick(() => showRecords(player));
    else if (response.selection < entries.length) {
      nextTick(() => showWordPage(player, entries[response.selection], 0));
    }
  });
}

function showWordPage(player, levelNum, page) {
  const progress = getProgress(player);
  const lvl = levels[levelNum - 1];
  if (!lvl) return;

  const unlocked = new Set(progress.unlocked["level" + levelNum] || []);
  const words = lvl.entities.concat(lvl.blocks).concat(lvl.items || []);
  const result = pageItems(words, page, WORD_PAGE_SIZE);
  const current = result.page;
  const totalPages = result.totalPages;

  const lines = [];
  for (const word of result.items) {
    lines.push(formatWordLine(word, unlocked.has(word.id)));
  }
  if (levelNum > progress.level) lines.push("§8这个等级还没有解锁。");

  const form = new ActionFormData()
    .title("§l" + levelNum + " 级 " + lvl.nameCn + " " + (current + 1) + "/" + totalPages)
    .body(lines.join("\n"));

  const actions = [];
  if (current > 0) {
    form.button("上一页");
    actions.push("prev");
  }
  if (current < totalPages - 1) {
    form.button("下一页");
    actions.push("next");
  }
  form.button("返回等级");
  actions.push("levels");
  form.button("返回记录");
  actions.push("records");

  showForm(player, form).then((response) => {
    if (!ready(player) || response.canceled) return;
    const action = actions[response.selection];
    if (action === "prev") nextTick(() => showWordPage(player, levelNum, current - 1));
    else if (action === "next") nextTick(() => showWordPage(player, levelNum, current + 1));
    else if (action === "levels") nextTick(() => showAlbumLevels(player));
    else if (action === "records") nextTick(() => showRecords(player));
  });
}

// ---------------------------------------------------------------- situations

function showSentenceLevels(player) {
  const progress = getProgress(player);
  const form = new ActionFormData()
    .title("§l情景收集")
    .body(
      "§7已收集 §f" + progress.totalSentences + "§7/§f" + getSituationCount() + "\n" +
      "§7选择等级查看情景。§r"
    );

  const entries = [];
  for (let i = 0; i < levels.length; i++) {
    const lvl = levels[i];
    const num = i + 1;
    const unlocked = (progress.sentences["level" + num] || []).length;
    const locked = num > progress.level;
    form.button(
      formatLevelLabel(num, lvl.nameCn, locked ? null : unlocked, getLevelSituationCount(num))
    );
    entries.push(num);
  }
  form.button("返回");
  form.button("关闭");

  showForm(player, form).then((response) => {
    if (!ready(player) || response.canceled) return;
    if (response.selection === entries.length) nextTick(() => showRecords(player));
    else if (response.selection < entries.length) {
      nextTick(() => showSituationPage(player, entries[response.selection], 0));
    }
  });
}

function situationsForLevel(levelNum) {
  return allSituations.filter((situation) => situation.level === levelNum);
}

function showSituationPage(player, levelNum, page) {
  const progress = getProgress(player);
  const lvl = levels[levelNum - 1];
  if (!lvl) return;

  const unlocked = new Set(progress.sentences["level" + levelNum] || []);
  const situations = situationsForLevel(levelNum);
  const result = pageItems(situations, page, SITUATION_PAGE_SIZE);
  const current = result.page;
  const totalPages = result.totalPages;
  const slice = result.items;
  const unlockedCount = situations.filter((situation) => unlocked.has(situation.id)).length;

  const form = new ActionFormData()
    .title("§l" + levelNum + " 级 " + lvl.nameCn + " " + (current + 1) + "/" + totalPages)
    .body("§7已解锁 §f" + unlockedCount + "§7/§f" + situations.length + "§r");

  const actions = [];
  for (const situation of slice) {
    const isUnlocked = unlocked.has(situation.id);
    form.button(isUnlocked ? "§f" + formatSituationTitle(situation, 34) : "§8??? 未解锁");
    actions.push({ kind: "detail", situation, isUnlocked });
  }
  if (current > 0) {
    form.button("上一页");
    actions.push({ kind: "prev" });
  }
  if (current < totalPages - 1) {
    form.button("下一页");
    actions.push({ kind: "next" });
  }
  form.button("返回等级");
  actions.push({ kind: "levels" });
  form.button("返回记录");
  actions.push({ kind: "records" });

  showForm(player, form).then((response) => {
    if (!ready(player) || response.canceled) return;
    const action = actions[response.selection];
    if (!action) return;
    if (action.kind === "detail") {
      if (!action.isUnlocked) {
        reply(player, "§7这个情景还没有遇到。继续探索世界吧。");
        nextTick(() => showSituationPage(player, levelNum, current));
        return;
      }
      nextTick(() => showSituationDetail(player, levelNum, current, action.situation));
    } else if (action.kind === "prev") nextTick(() => showSituationPage(player, levelNum, current - 1));
    else if (action.kind === "next") nextTick(() => showSituationPage(player, levelNum, current + 1));
    else if (action.kind === "levels") nextTick(() => showSentenceLevels(player));
    else if (action.kind === "records") nextTick(() => showRecords(player));
  });
}

function showSituationDetail(player, levelNum, page, situation) {
  const lines = situation.lines || [];
  const body = lines
    .map((line) => "§7" + (line.speaker || "") + "§r\n§f" + line.en + "\n§7" + line.cn)
    .join("\n\n");

  const form = new ActionFormData()
    .title("§l情景对话")
    .body(body || "§7没有内容。")
    .button("返回列表")
    .button("返回记录")
    .button("关闭");

  showForm(player, form).then((response) => {
    if (!ready(player) || response.canceled) return;
    if (response.selection === 0) nextTick(() => showSituationPage(player, levelNum, page));
    else if (response.selection === 1) nextTick(() => showRecords(player));
  });
}

// ---------------------------------------------------------------- settings

function showSettings(player) {
  const progress = getProgress(player);
  const stage = effectiveStage(progress.stage, CONFIG.childAge);
  const mode = getMode(player.id);
  const modeName = modeOptions(mode).find((option) => option.mode === mode).label.replace("（当前）", "");

  const form = new ActionFormData()
    .title("§l设置")
    .body("§7在这里调整学习方式。修改后立即生效。§r")
    .button("学习模式：" + modeName)
    .button("学习阶段：" + stageLabel(stage))
    .button("命令一览")
    .button("返回")
    .button("关闭");

  showForm(player, form).then((response) => {
    if (!ready(player) || response.canceled) return;
    if (response.selection === 0) nextTick(() => showModeForm(player));
    else if (response.selection === 1) nextTick(() => showStageForm(player));
    else if (response.selection === 2) nextTick(() => showHelpForm(player));
    else if (response.selection === 3) nextTick(() => showMainMenu(player));
  });
}

function showModeForm(player) {
  const current = getMode(player.id);
  const options = modeOptions(current);

  let body = "§7这个设置只影响自然拼读。\n";
  for (const option of options) {
    body += "\n§f" + option.label.replace("（当前）", "") + "\n§7" + option.description + "\n";
  }
  body += "\n§7选好后马上生效。§r";

  const form = new ActionFormData()
    .title("§l学习模式")
    .body(body);
  for (const option of options) form.button(option.label);
  form.button("返回设置");
  form.button("关闭");

  showForm(player, form).then((response) => {
    if (!ready(player) || response.canceled) return;
    if (response.selection >= 0 && response.selection < options.length) {
      const chosen = options[response.selection];
      if (chosen.mode !== current) {
        setMode(player.id, chosen.mode);
        const name = chosen.mode === MODE_ADULT ? "成人模式" : "儿童模式";
        reply(player, "§a学习模式已改为 §f" + name + "§a。§r");
      }
      nextTick(() => showModeForm(player));
    } else if (response.selection === options.length) {
      nextTick(() => showSettings(player));
    }
  });
}

function showStageForm(player) {
  const progress = getProgress(player);
  const current = effectiveStage(progress.stage, CONFIG.childAge);

  const body =
    "§7当前阶段 §f" + stageLabel(current) + "\n" +
    "§7" + stageDescription(current) + "\n\n" +
    "§7跟随配置会按世界设置的孩子年龄自动选择。\n" +
    "§7选好后马上生效。§r";

  const options = stageOptions(current);
  const form = new ActionFormData()
    .title("§l学习阶段")
    .body(body);
  for (const option of options) form.button(option.label);
  form.button("返回设置");
  form.button("关闭");

  showForm(player, form).then((response) => {
    if (!ready(player) || response.canceled) return;
    if (response.selection >= 0 && response.selection < options.length) {
      const stage = options[response.selection].stage;
      setPlayerStage(player, stage);
      reply(player, "§a学习阶段已设为 §f" + stageLabel(effectiveStage(stage, CONFIG.childAge)) + "§a。§r");
      nextTick(() => showStageForm(player));
    } else if (response.selection === options.length) {
      nextTick(() => showSettings(player));
    }
  });
}

// ---------------------------------------------------------------- help

function showHelpForm(player) {
  const body =
    "§b/eng:words §7— 单词图鉴\n" +
    "§b/eng:sentences §7— 情景收集\n" +
    "§b/eng:quiz §7— 开始复习\n" +
    "§b/eng:book §7— 领取万能卡\n" +
    "§b/eng:phonics §7— 自然拼读\n" +
    "§b/eng:review §7— 复习摘要\n" +
    "§b/eng:progress §7— 学习进度\n" +
    "§b/eng:level §7— 学习阶段\n" +
    "§b/eng:commands §7— 命令列表\n\n" +
    "§7以上功能都可以从这张卡的菜单打开。§r";

  const form = new ActionFormData()
    .title("§l命令一览")
    .body(body)
    .button("返回设置")
    .button("关闭");

  showForm(player, form).then((response) => {
    if (!ready(player) || response.canceled) return;
    if (response.selection === 0) nextTick(() => showSettings(player));
  });
}

// ---------------------------------------------------------------- registration

function migrateFromLegacyItem(player) {
  if (!ready(player)) return;
  normalizeLearningItems(player);
  reply(player, "§e复习书已换成英语学习万能卡。右键万能卡打开学习菜单。§r");
}

/** Register the custom item components during startup. */
export function registerLearnCardComponent(registry) {
  if (!registry) return false;
  try {
    registry.registerCustomComponent("eng:phonics_card_use", {
      onUse(event) {
        openBookMenu(event.source);
      },
      onUseOn(event) {
        openBookMenu(event.source);
      },
    });
    registry.registerCustomComponent("eng:quiz_book_use", {
      onUse(event) {
        migrateFromLegacyItem(event.source);
      },
      onUseOn(event) {
        migrateFromLegacyItem(event.source);
      },
    });
    return true;
  } catch (e) {
    console.warn("[English Learning] learn card component failed: " + e);
    return false;
  }
}
