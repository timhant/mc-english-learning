// quizCore.js - Interactive review quiz runtime (v4.3)
import { world, system, ItemStack } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { CONFIG } from "./config.js";
import { REVIEW_ITEMS, REVIEW_BY_KEY } from "./reviewData.js";
import {
  decodeState,
  encodeState,
  syncLearned,
  selectDue,
  countDue,
  dueSummary,
  applyAnswer,
  isStreakMilestone,
} from "./reviewLogic.js";
import { planSession, ENGLISH_OPTION_TYPES } from "./quizQuestions.js";
import { REPLAY_BUTTON_LABEL } from "./quizText.js";
import {
  QUIZ_BOOK_TYPE,
  QUIZ_BOOK_NAME,
  QUIZ_BOOK_LORE,
  isQuizBookItem,
} from "./quizBook.js";
import {
  REWARD_TYPES,
  REWARD_ITEM_NAMES,
  pickReward,
} from "./quizRewards.js";
import { shouldStartBedReview } from "./bedTrigger.js";
import {
  getProgress,
  getProgressById,
  recordQuizCompletion,
  getQuizStats,
} from "./progress.js";
import { setQuizActive } from "./quizState.js";

const PROP_PREFIX = "eng_review_";
const QUESTION_RETRY_LIMIT = 2;
const FEEDBACK_DELAY_TICKS = 10;
const FORM_BUSY_RETRY_TICKS = 20;

const sessions = new Map();
const stateCache = new Map();
const bedGrace = new Map();
const bookCooldowns = new Map();
let nextSessionId = 1;
let formDriver = null;
const formDrivers = new Map();

/**
 * Test hook. When set, quiz forms are answered by this function instead of
 * being shown to a client. Production never sets it.
 * driver(player, context) -> { canceled, selection }
 * Pass playerId to scope the driver to one player.
 */
export function setQuizFormDriver(driver, playerId) {
  const value = typeof driver === "function" ? driver : null;
  if (playerId) {
    if (value) formDrivers.set(playerId, value);
    else formDrivers.delete(playerId);
    return;
  }
  formDriver = value;
}

export function clearQuizFormDriver(playerId) {
  if (playerId) {
    formDrivers.delete(playerId);
    return;
  }
  formDriver = null;
}

function getQuizFormDriver(player) {
  return formDrivers.get(player.id) || formDriver;
}

/** Test hook: force the learned-item sync before a bed interaction. */
export function syncQuizState(playerId) {
  try {
    loadState(playerId, true);
    return true;
  } catch (e) {
    return false;
  }
}

/** Test hook: read one review entry after a session. */
export function getQuizReviewEntry(playerId, key) {
  try {
    const item = REVIEW_BY_KEY.get(key);
    if (!item) return null;
    const state = loadState(playerId, false);
    const entry = state.s.get(item.hash);
    return entry ? { box: entry.box, dueMs: entry.dueMs } : null;
  } catch (e) {
    return null;
  }
}

export function createQuizBook() {
  const book = new ItemStack(QUIZ_BOOK_TYPE, 1);
  book.nameTag = QUIZ_BOOK_NAME;
  book.setLore(QUIZ_BOOK_LORE);
  return book;
}

export function hasQuizBook(player) {
  try {
    const inventory = player.getComponent("minecraft:inventory");
    const container = inventory ? inventory.container : null;
    if (!container) return false;
    for (let i = 0; i < container.size; i++) {
      if (isQuizBookItem(container.getItem(i))) return true;
    }
  } catch (e) {}
  return false;
}

export function giveQuizBook(player, force) {
  if (!CONFIG.quizBookEnabled) return false;
  removeLegacyQuizBooks(player);
  if (!force && hasQuizBook(player)) return false;

  try {
    const book = createQuizBook();
    const inventory = player.getComponent("minecraft:inventory");
    const container = inventory ? inventory.container : null;

    if (container) {
      const leftover = container.addItem(book);
      if (leftover) {
        player.dimension.spawnItem(leftover, player.location);
        console.warn("[English Learning] quiz book did not fit in the inventory, dropped for " + player.name);
      } else {
        console.warn("[English Learning] quiz book added to the inventory of " + player.name);
      }
    } else {
      player.dimension.spawnItem(book, player.location);
      console.warn("[English Learning] no inventory container, quiz book dropped for " + player.name);
    }

    reply(player, "§a获得英语复习书。右键使用。§r");
    return true;
  } catch (e) {
    return false;
  }
}

/** Remove the old written-book version from existing inventories. */
export function removeLegacyQuizBooks(player) {
  try {
    const inventory = player.getComponent("minecraft:inventory");
    const container = inventory ? inventory.container : null;
    if (!container) return;
    for (let i = 0; i < container.size; i++) {
      const item = container.getItem(i);
      if (!item) continue;
      if (item.typeId !== "minecraft:written_book") continue;
      if (String(item.nameTag || "") !== QUIZ_BOOK_NAME) continue;
      container.setItem(i, undefined);
    }
  } catch (e) {}
}

/**
 * Start a review from the custom quiz book. The custom item has no vanilla
 * UI, so use on a block and use in air both go through here.
 */
export function startQuizFromBook(player) {
  try {
    if (!player || !player.isValid) return false;

    if (sessions.has(player.id)) {
      reply(player, "§e复习正在进行中。");
      return true;
    }

    const now = Date.now();
    if ((bookCooldowns.get(player.id) || 0) > now) return true;
    bookCooldowns.set(player.id, now + CONFIG.quizBookCooldownSeconds * 1000);

    system.runTimeout(() => {
      try {
        if (!player.isValid) return;
        startQuiz(player, { fromBook: true });
      } catch (e) {}
    }, 1);

    return true;
  } catch (e) {
    return false;
  }
}

/** Register the custom item component during startup. */
export function registerQuizBookComponent(registry) {
  if (!registry) return false;
  try {
    registry.registerCustomComponent("eng:quiz_book_use", {
      onUse(event) {
        startQuizFromBook(event.source);
      },
      onUseOn(event) {
        startQuizFromBook(event.source);
      },
    });
    return true;
  } catch (e) {
    console.warn("[English Learning] quiz book component failed: " + e);
    return false;
  }
}

export function isQuizSessionActive(playerId) {
  const session = sessions.get(playerId);
  return Boolean(session && session.active);
}

export function getQuizSessionState(playerId) {
  const session = sessions.get(playerId);
  if (!session) return null;
  return {
    active: session.active,
    index: session.index,
    score: session.score,
    isReview: session.isReview,
    fromBed: session.fromBed,
    fromBook: session.fromBook,
    queueLength: session.queue.length,
    retries: session.retries,
  };
}

function reply(player, text) {
  try {
    player.sendMessage(text);
  } catch (e) {}
}

function learnedItemsFromProgress(progress) {
  const keys = new Set();
  for (let i = 1; i <= 5; i++) {
    for (const id of progress.unlocked["level" + i] || []) keys.add("word:" + id);
    for (const key of progress.phrases["level" + i] || []) keys.add(String(key));
  }

  const items = [];
  for (const key of keys) {
    const item = REVIEW_BY_KEY.get(key);
    if (item) items.push(item);
  }
  return items;
}

function saveState(playerId) {
  const cached = stateCache.get(playerId);
  if (!cached) return;
  try {
    world.setDynamicProperty(PROP_PREFIX + playerId, encodeState(cached.state));
  } catch (e) {}
}

function loadState(playerId, forceSync) {
  let cached = stateCache.get(playerId);
  if (!cached) {
    let raw;
    try {
      raw = world.getDynamicProperty(PROP_PREFIX + playerId);
    } catch (e) {}
    cached = { state: decodeState(raw), syncedAt: 0 };
    stateCache.set(playerId, cached);
  }

  const now = Date.now();
  if (forceSync || now - cached.syncedAt >= CONFIG.quizSyncIntervalSeconds * 1000) {
    const progress = getProgressById(playerId);
    const learned = learnedItemsFromProgress(progress);
    syncLearned(
      cached.state,
      REVIEW_ITEMS,
      learned.map((item) => item.key),
      now,
      CONFIG.quizFirstDelayMinutes * 60000
    );
    saveState(playerId);
    cached.syncedAt = now;
  }

  return cached.state;
}

// Read-only due count for the before-event path. It never saves state.
function peekDueCount(playerId) {
  try {
    const cached = stateCache.get(playerId);
    const state = cached
      ? cached.state
      : decodeState(world.getDynamicProperty(PROP_PREFIX + playerId));
    return countDue(state, REVIEW_ITEMS, Date.now());
  } catch (e) {
    return 0;
  }
}

function markBedGrace(playerId) {
  if (!playerId) return;
  bedGrace.set(playerId, Date.now() + CONFIG.quizBedGraceSeconds * 1000);
}

function hasBedGrace(playerId) {
  const until = bedGrace.get(playerId) || 0;
  if (until <= Date.now()) {
    bedGrace.delete(playerId);
    return false;
  }
  return true;
}

export function getReviewSummary(playerId, progress) {
  const state = loadState(playerId, false);
  const summary = dueSummary(state, REVIEW_ITEMS, Date.now(), 5);
  return {
    due: summary.total,
    nextDueMs: summary.nextDueMs,
    items: summary.items.map((entry) => entry.item),
    stats: getQuizStats(progress),
  };
}

/**
 * True when no solid block blocks the straight line from the player's eye to
 * the entity's head. Used so monsters behind walls or under the floor do not
 * block a review.
 */
function hasClearLineOfSight(player, entity) {
  try {
    const eye = {
      x: player.location.x,
      y: player.location.y + 1.62,
      z: player.location.z,
    };
    const loc = entity.location;
    const dx = loc.x - eye.x;
    const dy = loc.y + 1.0 - eye.y;
    const dz = loc.z - eye.z;
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (distance <= 1.5) return true;

    const hit = player.dimension.getBlockFromRay(
      eye,
      { x: dx / distance, y: dy / distance, z: dz / distance },
      {
        maxDistance: Math.max(0.5, distance - 0.5),
        includeLiquidBlocks: false,
        includePassableBlocks: false,
      }
    );
    return !hit;
  } catch (e) {
    return true;
  }
}

function checkSafety(player, fromBed) {
  if (!CONFIG.quizEnabled) return "复习功能已关闭。";

  try {
    if (player.isSleeping) return "你正在睡觉，先醒来再复习。";
  } catch (e) {}

  try {
    const health = player.getComponent("minecraft:health");
    if (!health || health.currentValue <= 6) return "生命值太低，先保证安全。";
  } catch (e) {}

  try {
    const fire = player.getComponent("minecraft:onfire");
    if (fire && fire.onFireTicksRemaining > 0) return "你身上着火了，先灭火。";
  } catch (e) {}

  if (!fromBed) {
    try {
      const nearby = player.dimension.getEntities({
        location: player.location,
        maxDistance: 8,
        families: ["monster"],
        excludeTypes: ["minecraft:player"],
      });

      const visible = [];
      for (let i = 0; i < nearby.length; i++) {
        const entity = nearby[i];
        if (hasClearLineOfSight(player, entity)) visible.push(entity);
      }

      if (visible.length > 0) {
        let detail = "";
        try {
          detail = visible
            .map((entity) => {
              const dx = entity.location.x - player.location.x;
              const dy = entity.location.y - player.location.y;
              const dz = entity.location.z - player.location.z;
              return entity.typeId + "@" + Math.round(Math.sqrt(dx * dx + dy * dy + dz * dz));
            })
            .join(", ");
        } catch (e) {}
        console.warn("[English Learning] review blocked by monsters: " + detail);
        return "附近 8 格内有怪物（" + visible.length + " 只），先找一个安全的地方。";
      }
    } catch (e) {}
  }

  return null;
}

/** Test hook: read the review safety result without starting a session. */
export function checkReviewSafety(player, fromBed) {
  try {
    return checkSafety(player, fromBed);
  } catch (e) {
    return "safety check failed";
  }
}

function playAudio(player, question) {
  if (!CONFIG.voiceEnabled || !question || !question.audioKey) return;

  const lang = question.audioLang === "cn" ? "cn" : "en";
  const run = () => {
    try {
      const dim = player.dimension;
      const pos = player.location;
      const sel = '@a[name="' + player.name + '"]';
      dim.runCommand(
        "playsound eng." + question.audioKey + "_" + lang + " " + sel + " " +
        pos.x.toFixed(1) + " " + pos.y.toFixed(1) + " " + pos.z.toFixed(1) + " 1 1"
      );
    } catch (e) {}
  };

  run();
  if ((question.audioRepeat || 1) > 1) system.runTimeout(run, 20);
}

function showForm(player, form, context) {
  const driver = getQuizFormDriver(player);
  if (driver) {
    try {
      return Promise.resolve(driver(player, context || {}));
    } catch (e) {
      return Promise.resolve({ canceled: true, cancelationReason: "Error" });
    }
  }
  try {
    return form.show(player).catch(() => ({
      canceled: true,
      cancelationReason: "Error",
    }));
  } catch (e) {
    return Promise.resolve({ canceled: true, cancelationReason: "Error" });
  }
}

function feedbackBody(question, correct) {
  let body = question.feedback;
  if (!correct) {
    body += "\n\n§7正确答案: §f" + question.options[question.correctIndex];
  }
  return body;
}

function endSession(player, reason) {
  const session = sessions.get(player.id);
  if (!session) return;

  session.active = false;
  sessions.delete(player.id);
  setQuizActive(player.id, false);
  if (session.fromBed) markBedGrace(player.id);

  if (reason === "canceled") reply(player, "§7复习已结束。");
  else if (reason === "hurt") reply(player, "§c复习已中断，先保证安全。");
}

function nextQuestion(player, session) {
  if (!session.active) return;
  session.index++;
  session.lastActivityAt = Date.now();
  if (session.index >= session.queue.length) {
    system.runTimeout(() => {
      if (session.active) finishSession(player, session);
    }, FEEDBACK_DELAY_TICKS);
    return;
  }
  system.runTimeout(() => {
    if (session.active) askQuestion(player, session);
  }, FEEDBACK_DELAY_TICKS);
}

function showFeedback(player, session, question, correct) {
  if (ENGLISH_OPTION_TYPES.includes(question.type)) {
    system.runTimeout(() => {
      if (session.active) {
        playAudio(player, { ...question, audioLang: "en", audioRepeat: 1 });
      }
    }, FEEDBACK_DELAY_TICKS);
  }

  const form = new ActionFormData()
    .title(correct ? "§l正确！" : "§l再想一想")
    .body(feedbackBody(question, correct))
    .button("继续");

  showForm(player, form, { kind: "feedback", question, correct }).then(() => {
    if (session.active) nextQuestion(player, session);
  });
}

function answerQuestion(player, session, question, selection) {
  const correct = selection === question.correctIndex;
  const firstAttempt = !session.answered.has(question.key);

  if (firstAttempt) {
    session.answered.add(question.key);
    if (correct) session.score++;

    const state = loadState(player.id, false);
    applyAnswer(state, question.item, correct, Date.now());
    saveState(player.id);

    if (!correct && session.retries < QUESTION_RETRY_LIMIT) {
      session.retries++;
      session.queue.push({ ...question, retry: true });
    }
  }

  session.lastActivityAt = Date.now();
  showFeedback(player, session, question, correct);
}

function askQuestion(player, session, attempt) {
  if (!session.active) return;
  const question = session.queue[session.index];
  if (!question) {
    finishSession(player, session);
    return;
  }

  session.seq++;
  const seq = session.seq;
  playAudio(player, question);

  const form = new ActionFormData().title(question.title).body(question.body);
  for (const option of question.options) form.button(option);
  if (question.audioKey) form.button(REPLAY_BUTTON_LABEL);

  showForm(player, form, { kind: "question", question, session }).then((response) => {
    if (!session.active || session.seq !== seq) return;
    session.lastActivityAt = Date.now();

    if (response.canceled) {
      const busy = response.cancelationReason === "UserBusy";
      if (busy && !attempt) {
        system.runTimeout(() => {
          if (session.active && session.seq === seq) {
            askQuestion(player, session, true);
          }
        }, FORM_BUSY_RETRY_TICKS);
        return;
      }
      endSession(player, "canceled");
      return;
    }

    const selection = response.selection;
    if (question.audioKey && selection === question.options.length) {
      playAudio(player, question);
      system.runTimeout(() => {
        if (session.active) askQuestion(player, session, false);
      }, FORM_BUSY_RETRY_TICKS);
      return;
    }

    if (typeof selection !== "number") return;
    if (selection < 0 || selection >= question.options.length) return;
    answerQuestion(player, session, question, selection);
  });
}

function grantReward(player, typeId) {
  let reward = pickReward(typeId, Math.random);
  if (!reward) reward = pickReward("food", Math.random);
  if (!reward) return null;

  const name = REWARD_ITEM_NAMES[reward.itemId] || reward.itemId;
  try {
    const stack = new ItemStack(reward.itemId, reward.amount);
    const inventory = player.getComponent("minecraft:inventory");
    const container = inventory ? inventory.container : null;

    if (container) {
      const leftover = container.addItem(stack);
      if (leftover) player.dimension.spawnItem(leftover, player.location);
    } else {
      player.dimension.spawnItem(stack, player.location);
    }

    reply(player, "§a🎁 奖励: " + name + " x" + reward.amount + "§r");
  } catch (e) {
    try {
      player.dimension.spawnItem(new ItemStack(reward.itemId, reward.amount), player.location);
      reply(player, "§a🎁 奖励: " + name + " x" + reward.amount + "（已放在脚边）§r");
    } catch (e2) {
      reply(player, "§c奖励发放失败，请清理背包后再试。");
    }
  }

  return reward;
}

function showRewardForm(player) {
  const form = new ActionFormData()
    .title("§l选择奖励")
    .body("选一种奖励带回家。\n\n§7关闭本页会默认发放食物。§r");

  for (const type of REWARD_TYPES) form.button(type.button);
  form.button("关闭");

  showForm(player, form, { kind: "reward" }).then((response) => {
    let typeId = "food";
    if (
      !response.canceled &&
      typeof response.selection === "number" &&
      response.selection >= 0 &&
      response.selection < REWARD_TYPES.length
    ) {
      typeId = REWARD_TYPES[response.selection].id;
    }
    grantReward(player, typeId);
  });
}

function finishSession(player, session) {
  if (!session.active) return;
  session.active = false;
  sessions.delete(player.id);
  setQuizActive(player.id, false);
  if (session.fromBed) markBedGrace(player.id);

  const total = session.questions.length;
  const correct = session.score;
  const isReview = session.isReview;

  let streak = 0;
  let best = 0;
  let xp = 0;

  try {
    const result = recordQuizCompletion(player, { total, correct, isReview });
    streak = result.streak;
    best = result.best;

    if (isReview) {
      xp = CONFIG.quizXpPerSession;
      if (correct === total) xp += CONFIG.quizXpPerfectBonus;
      if (isStreakMilestone(streak, CONFIG.quizStreakBonusDays)) xp += CONFIG.quizStreakBonusXp;
      if (xp > 0) player.addExperience(xp);
    }
  } catch (e) {}

  const lines = ["得分: " + correct + "/" + total];
  if (isReview) {
    lines.push("连续: " + streak + " 天（最佳 " + best + " 天）");
    lines.push("获得: " + xp + " XP");
    if (correct === total) lines.push("§a满分！§r");
  } else {
    lines.push("§7本次为自由练习，不改变复习间隔。§r");
  }

  if (isReview) {
    const form = new ActionFormData()
      .title("§l复习完成")
      .body(lines.join("\n") + "\n\n§e领一份奖励吧。§r")
      .button("选择奖励")
      .button("关闭");

    showForm(player, form, { kind: "summary", session, isReview, correct, total }).then((response) => {
      if (!response.canceled && response.selection === 0) {
        system.runTimeout(() => showRewardForm(player), FORM_BUSY_RETRY_TICKS);
      } else {
        grantReward(player, "food");
      }
    });
    return;
  }

  const form = new ActionFormData()
    .title("§l练习完成")
    .body(lines.join("\n"))
    .button("再练一次")
    .button("关闭");

  showForm(player, form, { kind: "practice", session, correct, total }).then((response) => {
    if (!response.canceled && response.selection === 0) {
      system.runTimeout(() => startQuiz(player), FORM_BUSY_RETRY_TICKS);
    }
  });
}

export function startQuiz(player, options) {
  if (!CONFIG.quizEnabled) {
    reply(player, "§c复习功能已关闭。");
    return;
  }
  if (sessions.has(player.id)) {
    reply(player, "§e复习正在进行中。");
    return;
  }

  const fromBed = Boolean(options && options.fromBed);
  const fromBook = Boolean(options && options.fromBook);
  const reason = checkSafety(player, fromBed);
  if (reason) {
    reply(player, "§c" + reason);
    return;
  }

  const progress = getProgress(player);
  const learned = learnedItemsFromProgress(progress);
  if (learned.length < CONFIG.quizMinSessionSize) {
    reply(player, "§c先学习至少 " + CONFIG.quizMinSessionSize + " 个内容再来复习。");
    return;
  }

  const learnedSet = new Set(learned.map((item) => item.key));
  const state = loadState(player.id, true);
  const dueItems = selectDue(state, REVIEW_ITEMS, Date.now())
    .map((entry) => entry.item)
    .filter((item) => learnedSet.has(item.key));

  const questions = planSession({
    catalog: REVIEW_ITEMS,
    learnedItems: learned,
    dueItems,
    level: progress.level,
    size: CONFIG.quizSessionSize,
    optionCount: progress.level <= 2 ? CONFIG.quizOptionCountLow : CONFIG.quizOptionCountHigh,
    learnedSet,
    rng: Math.random,
  });

  if (!questions) {
    reply(player, "§c先多学几个单词再来复习。");
    return;
  }

  const session = {
    id: nextSessionId++,
    playerId: player.id,
    playerName: player.name,
    queue: questions.slice(),
    questions,
    index: 0,
    seq: 0,
    score: 0,
    retries: 0,
    answered: new Set(),
    isReview: dueItems.length > 0,
    fromBed,
    fromBook,
    active: true,
    startedAt: Date.now(),
    lastActivityAt: Date.now(),
  };

  sessions.set(player.id, session);
  setQuizActive(player.id, true);
  askQuestion(player, session, false);
}

/**
 * Bed interaction handler. Exported so the e2e harness can drive it with a
 * synthetic event, because simulated players do not fire block interaction
 * events on Bedrock 1.26.
 */
export function handleBedInteraction(event) {
  try {
    if (!event || !event.isFirstEvent) return false;
    const player = event.player;
    const block = event.block;
    if (!player || !player.isValid || !block) return false;

    const progress = getProgressById(player.id);
    const learned = learnedItemsFromProgress(progress).length;
    const due = peekDueCount(player.id);

    const start = shouldStartBedReview({
      enabled: CONFIG.quizEnabled,
      blockId: block.typeId,
      dimensionId: player.dimension.id,
      isSneaking: player.isSneaking,
      hasSession: sessions.has(player.id),
      due,
      learned,
      minLearned: CONFIG.quizMinSessionSize,
      timeOfDay: world.getTimeOfDay(),
      graceActive: hasBedGrace(player.id),
    });
    if (!start) return false;

    event.cancel = true;
    markBedGrace(player.id);
    system.runTimeout(() => {
      try {
        if (!player.isValid) return;
        reply(player, "§e📚 睡前复习 " + (due > 9 ? "9+" : String(due)) + " 条内容。");
        startQuiz(player, { fromBed: true });
      } catch (e) {}
    }, 1);
    return true;
  } catch (e) {
    return false;
  }
}

export function startQuizSystem() {
  world.afterEvents.entityHurt.subscribe((event) => {
    try {
      const entity = event.hurtEntity;
      if (!entity || entity.typeId !== "minecraft:player") return;
      const session = sessions.get(entity.id);
      if (session && session.active) endSession(entity, "hurt");
    } catch (e) {}
  });

  // Diagnostic: record when the quiz book leaves a slot, so a missing book
  // can be traced in the server log.
  world.afterEvents.playerInventoryItemChange.subscribe((event) => {
    try {
      const before = event.beforeItemStack;
      if (!before || before.typeId !== QUIZ_BOOK_TYPE) return;
      const after = event.itemStack;
      if (after && after.typeId === QUIZ_BOOK_TYPE) return;
      console.warn(
        "[English Learning] quiz book left slot " + event.slot +
        " inventory=" + event.inventoryType +
        " player=" + event.player.name +
        " new=" + (after ? after.typeId : "empty")
      );
    } catch (e) {}
  });

  world.afterEvents.entityDie.subscribe((event) => {
    try {
      const entity = event.deadEntity;
      if (!entity || entity.typeId !== "minecraft:player") return;
      endSession(entity, "died");
    } catch (e) {}
  });

  world.afterEvents.playerLeave.subscribe((event) => {
    sessions.delete(event.playerId);
    stateCache.delete(event.playerId);
    bedGrace.delete(event.playerId);
    bookCooldowns.delete(event.playerId);
    setQuizActive(event.playerId, false);
  });

  world.afterEvents.playerSpawn.subscribe((event) => {
    const player = event.player;

    // Always restore the quiz book if the player no longer has one.
    system.runTimeout(() => {
      try {
        if (!player.isValid) return;
        if (CONFIG.quizBookEnabled) giveQuizBook(player, false);
      } catch (e) {}
    }, 40);

    if (!event.initialSpawn) return;
    system.runTimeout(() => {
      try {
        if (!player.isValid) return;
        loadState(player.id, true);
      } catch (e) {}
    }, CONFIG.quizReminderDelaySeconds * 20);
  });

  // Review starts when a player clicks a bed at night, just before sleeping.
  world.beforeEvents.playerInteractWithBlock.subscribe((event) => {
    handleBedInteraction(event);
  });

  system.runInterval(() => {
    const now = Date.now();
    for (const [playerId, session] of Array.from(sessions)) {
      if (now - session.lastActivityAt <= CONFIG.quizSessionIdleSeconds * 1000) continue;
      const player = world.getAllPlayers().find((entry) => entry.id === playerId);
      if (player) endSession(player, "idle");
      else {
        sessions.delete(playerId);
        setQuizActive(playerId, false);
      }
    }
  }, 20 * 60);
}
