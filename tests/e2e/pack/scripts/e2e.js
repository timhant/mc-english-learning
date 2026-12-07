// tests/e2e/pack/scripts/e2e.js - In-game end-to-end tests for the quiz addon.
// This file is copied into a test build of the addon. It is not shipped.

import { registerAsync } from "@minecraft/server-gametest";
import { world, GameMode, ItemStack } from "@minecraft/server";
import { CONFIG } from "./config.js";
import {
  setQuizFormDriver,
  clearQuizFormDriver,
  isQuizSessionActive,
  getQuizSessionState,
  syncQuizState,
  getQuizReviewEntry,
  handleBedInteraction,
  checkReviewSafety,
  startQuiz,
} from "./quizCore.js";
import { unlockWord, unlockSentence, getProgress, getEffectiveStage, setPlayerStage, hasSituation } from "./progress.js";
import {
  setBookMenuDriver,
  clearBookMenuDriver,
  giveLearnCard,
  hasLearnCard,
  normalizeLearningItems,
  createLearnCard,
} from "./bookMenu.js";
import {
  isLearnCardItem,
  isLegacyLearningItem,
  LEARN_CARD_TYPE,
  LEARN_CARD_NAME,
  LEARN_CARD_LORE,
  LEGACY_BOOK_TYPE,
} from "./learnCard.js";
import { STAGE_NOUNS, STAGE_PHRASES, STAGE_SENTENCES } from "./stage.js";
import { showPhrase } from "./phraseCore.js";
import { showSituation } from "./sentenceCore.js";
import { allSituations } from "./sentenceData.js";
import { buildQuestion, Q, mulberry32 } from "./quizQuestions.js";
import { REVIEW_BY_KEY, REVIEW_ITEMS } from "./reviewData.js";
import { REWARD_TYPES } from "./quizRewards.js";
import { playWordAudio } from "./voice.js";
import {
  openPhonicsMenu,
  setPhonicsFormDriver,
  clearPhonicsFormDriver,
  clearPhonicsSession,
  getPhonicsSessionState,
} from "./phonicsCore.js";
import {
  getPhonicsStateSnapshot,
  markWordsSeen,
  setMode,
  getMode,
  isIntroDone,
  markIntroDone,
  isParentRead,
} from "./phonicsProgress.js";
import {
  setIntroFormDriver,
  clearIntroFormDriver,
} from "./phonicsIntro.js";
import { getLesson, reviewKeyForWord } from "./phonicsData.js";
import { MODE_ADULT } from "./phonicsCodec.js";

const TEST_WORDS = [
  ["entities", "minecraft:cow", 1],
  ["entities", "minecraft:pig", 1],
  ["entities", "minecraft:sheep", 1],
  ["blocks", "minecraft:stone", 1],
  ["blocks", "minecraft:dirt", 1],
];

const PLAYER_LOCATION = { x: 4, y: 1, z: 4 };

// The dedicated e2e world uses immediate review scheduling.
CONFIG.quizFirstDelayMinutes = 0;

world.afterEvents.entityHurt.subscribe((event) => {
  try {
    const name = event.hurtEntity ? event.hurtEntity.name : "";
    if (!name || !name.startsWith("E2E")) return;
    console.warn(
      "[E2E] hurt " + name +
      " damage=" + event.damage +
      " cause=" + (event.damageSource ? event.damageSource.cause : "?") +
      " loc=" + JSON.stringify(event.hurtEntity.location)
    );
  } catch (e) {}
});

world.afterEvents.entityDie.subscribe((event) => {
  try {
    const name = event.deadEntity ? event.deadEntity.name : "";
    if (!name || !name.startsWith("E2E")) return;
    console.warn("[E2E] died " + name);
  } catch (e) {}
});

function setupLearned(player) {
  for (const [category, id, level] of TEST_WORDS) {
    unlockWord(player, category, id, level);
  }
}

async function waitFor(test, predicate, ticks) {
  for (let elapsed = 0; elapsed < ticks; elapsed += 2) {
    if (predicate()) return true;
    await test.idle(2);
  }
  return predicate();
}

function countInventory(player) {
  const inventory = player.getComponent("minecraft:inventory");
  const container = inventory ? inventory.container : null;
  if (!container) return { total: 0, items: [] };

  const items = [];
  let total = 0;
  for (let i = 0; i < container.size; i++) {
    const item = container.getItem(i);
    if (!item) continue;
    items.push({ typeId: item.typeId, amount: item.amount });
    total += item.amount;
  }
  return { total, items };
}

function findInventorySlot(player, predicate) {
  const inventory = player.getComponent("minecraft:inventory");
  const container = inventory ? inventory.container : null;
  if (!container) return -1;
  for (let i = 0; i < container.size; i++) {
    if (predicate(container.getItem(i))) return i;
  }
  return -1;
}

function removeCards(player) {
  const inventory = player.getComponent("minecraft:inventory");
  const container = inventory ? inventory.container : null;
  if (!container) return;
  for (let i = 0; i < container.size; i++) {
    if (isLearnCardItem(container.getItem(i))) container.setItem(i, undefined);
  }
}

function countCards(player) {
  const inventory = player.getComponent("minecraft:inventory");
  const container = inventory ? inventory.container : null;
  if (!container) return 0;
  let total = 0;
  for (let i = 0; i < container.size; i++) {
    if (isLearnCardItem(container.getItem(i))) total++;
  }
  return total;
}

function cleanupOnFinish(test, player) {
  test.runOnFinish(() => {
    clearQuizFormDriver(player.id);
    clearBookMenuDriver(player.id);
    clearPhonicsFormDriver(player.id);
    clearIntroFormDriver(player.id);
    clearPhonicsSession(player.id);
    try {
      player.disconnect();
    } catch (e) {}
  });
}

registerAsync("E2E", "coal_ore_has_no_letter_question", async (test) => {
  const item = REVIEW_BY_KEY.get("word:minecraft:coal_ore");
  test.assert(!!item, "coal ore is missing from the review catalog");

  const ctx = {
    catalog: REVIEW_ITEMS,
    learnedSet: new Set(REVIEW_ITEMS.map((entry) => entry.key)),
    level: item.level,
    optionCount: 3,
    rng: mulberry32(1),
    index: 1,
    total: 5,
  };

  test.assert(
    buildQuestion(item, Q.FIRST_LETTER, ctx) === null,
    "coal ore got a first-letter question"
  );
  test.assert(
    buildQuestion(item, Q.MISSING_LETTER, ctx) === null,
    "coal ore got a missing-letter question"
  );

  const meaning = buildQuestion(item, Q.MEANING_WORD, ctx);
  test.assert(!!meaning, "coal ore got no meaning-word question");
  test.assert(
    meaning.options.every((option) => option === option.toLowerCase()),
    "coal ore has an uppercase option"
  );

  test.succeed();
}).maxTicks(40).structureName("e2e:arena").tag("e2e");

registerAsync("E2E", "bed_at_night_starts_review_and_rewards", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2EBedNight", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(5);
  setupLearned(player);
  CONFIG.quizFirstDelayMinutes = 0;
  syncQuizState(player.id);
  world.setTimeOfDay(18000);

  const health = player.getComponent("minecraft:health");
  const block = player.dimension.getBlock(player.location);
  console.warn(
    "[E2E] spawn loc=" + JSON.stringify(player.location) +
    " block=" + (block ? block.typeId : "?") +
    " health=" + (health ? health.currentValue : "?") +
    " mode=" + player.getGameMode()
  );

  const driver = {
    rewardSelected: false,
    sawQuestion: false,
    sawEnglishLowercase: true,
  };

  setQuizFormDriver((formPlayer, ctx) => {
    console.warn("[E2E] main driver kind=" + ctx.kind);
    if (ctx.kind === "question") {
      driver.sawQuestion = true;
      for (const option of ctx.question.options) {
        if (ctx.question.type === Q.MEANING_WORD || ctx.question.type === Q.LISTEN_WORD) {
          if (option !== "TNT" && option !== option.toLowerCase()) {
            driver.sawEnglishLowercase = false;
          }
        }
      }
      return { canceled: false, selection: ctx.question.correctIndex };
    }
    if (ctx.kind === "feedback") return { canceled: false, selection: 0 };
    if (ctx.kind === "summary") return { canceled: false, selection: 0 };
    if (ctx.kind === "reward") {
      driver.rewardSelected = true;
      return { canceled: false, selection: 1 };
    }
    return { canceled: true };
  }, player.id);

  const event = {
    isFirstEvent: true,
    player,
    block: { typeId: "minecraft:bed" },
    cancel: false,
  };
  const handled = handleBedInteraction(event);
  test.assert(handled, "bed handler refused to start a review");
  test.assert(event.cancel === true, "bed interaction was not canceled");

  const started = await waitFor(test, () => isQuizSessionActive(player.id), 80);
  test.assert(started, "bed interaction did not start a quiz session");

  const state = getQuizSessionState(player.id);
  test.assert(!!state, "quiz session state is missing");
  test.assert(state.fromBed === true, "quiz session did not come from the bed");
  test.assert(state.isReview === true, "quiz session was not a review");
  test.assert(
    playWordAudio(player, "minecraft:cow", "entities") === false,
    "word audio played during a quiz"
  );

  const finished = await waitFor(test, () => !isQuizSessionActive(player.id), 800);
  test.assert(finished, "quiz session did not finish");
  test.assert(driver.sawQuestion, "quiz asked no questions");
  console.warn(
    "[E2E] finished xp=" + player.getTotalXp() +
    " inv=" + countInventory(player).total +
    " rewardSelected=" + driver.rewardSelected
  );

  const rewarded = await waitFor(test, () => driver.rewardSelected, 300);
  test.assert(rewarded, "reward form was not shown");
  await test.idle(5);

  test.assert(player.getTotalXp() > 0, "no XP was granted");

  const inventory = countInventory(player);
  const rareMinerals = new Set(
    REWARD_TYPES.find((type) => type.id === "rare_mineral").items
  );
  const reward = inventory.items.find((item) => rareMinerals.has(item.typeId));
  test.assert(!!reward, "rare mineral reward is missing");
  test.assert(reward.amount === 5, "expected 5 reward items, got " + reward.amount);
  test.assert(driver.sawEnglishLowercase, "an English option was uppercase");

  test.succeed();
}).maxTicks(1000).structureName("e2e:arena").tag("e2e");

registerAsync("E2E", "bed_at_day_does_not_start", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2EBedDay", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(5);
  setupLearned(player);
  CONFIG.quizFirstDelayMinutes = 0;
  syncQuizState(player.id);
  world.setTimeOfDay(6000);

  const event = {
    isFirstEvent: true,
    player,
    block: { typeId: "minecraft:bed" },
    cancel: false,
  };
  const handled = handleBedInteraction(event);

  test.assert(!handled, "bed handler accepted a daytime interaction");
  test.assert(event.cancel === false, "daytime bed interaction was canceled");

  await test.idle(20);
  test.assert(!isQuizSessionActive(player.id), "daytime bed interaction started a quiz");

  test.succeed();
}).maxTicks(120).structureName("e2e:arena").tag("e2e");

registerAsync("E2E", "bed_while_sneaking_does_not_start", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2EBedSneak", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(5);
  setupLearned(player);
  CONFIG.quizFirstDelayMinutes = 0;
  syncQuizState(player.id);
  world.setTimeOfDay(18000);
  player.isSneaking = true;

  const event = {
    isFirstEvent: true,
    player,
    block: { typeId: "minecraft:bed" },
    cancel: false,
  };
  const handled = handleBedInteraction(event);

  test.assert(!handled, "bed handler accepted a sneaking interaction");
  test.assert(event.cancel === false, "sneaking bed interaction was canceled");

  await test.idle(20);
  test.assert(!isQuizSessionActive(player.id), "sneaking bed interaction started a quiz");

  test.succeed();
}).maxTicks(120).structureName("e2e:arena").tag("e2e");

registerAsync("E2E", "wrong_answer_resets_box_and_retries", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2EWrong", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(5);
  setupLearned(player);
  CONFIG.quizFirstDelayMinutes = 0;
  syncQuizState(player.id);
  world.setTimeOfDay(18000);

  const driver = {
    wrongKey: "",
    sawRetry: false,
    retries: 0,
    rewardSelected: false,
  };

  setQuizFormDriver((formPlayer, ctx) => {
    try {
      console.warn(
        "[E2E] wrong driver kind=" + ctx.kind +
        (ctx.kind === "question"
          ? " type=" + ctx.question.type +
            " key=" + ctx.question.key +
            " first=" + !ctx.session.answered.has(ctx.question.key) +
            " retries=" + ctx.session.retries +
            " queue=" + ctx.session.queue.length
          : "")
      );
      if (ctx.kind === "question") {
        const firstAttempt = !ctx.session.answered.has(ctx.question.key);
        if (firstAttempt) {
          driver.wrongKey = ctx.question.key;
          const wrong = (ctx.question.correctIndex + 1) % ctx.question.options.length;
          return { canceled: false, selection: wrong };
        }
        driver.sawRetry = true;
        driver.retries = Math.max(driver.retries, ctx.session.retries);
        return { canceled: false, selection: ctx.question.correctIndex };
      }
      if (ctx.kind === "feedback") return { canceled: false, selection: 0 };
      if (ctx.kind === "summary") return { canceled: false, selection: 0 };
      if (ctx.kind === "reward") {
        driver.rewardSelected = true;
        return { canceled: false, selection: 0 };
      }
      return { canceled: true };
    } catch (e) {
      console.warn("[E2E] wrong driver failed: " + e);
      return { canceled: true };
    }
  }, player.id);

  const event = {
    isFirstEvent: true,
    player,
    block: { typeId: "minecraft:bed" },
    cancel: false,
  };
  test.assert(handleBedInteraction(event), "bed handler refused to start a review");

  const started = await waitFor(test, () => isQuizSessionActive(player.id), 80);
  test.assert(started, "quiz session did not start");

  const finished = await waitFor(test, () => !isQuizSessionActive(player.id), 900);
  test.assert(finished, "quiz session did not finish");
  const rewarded = await waitFor(test, () => driver.rewardSelected, 300);
  test.assert(rewarded, "reward form was not shown");

  test.assert(!!driver.wrongKey, "no wrong answer was recorded");
  test.assert(driver.sawRetry, "the wrong question was not retried");
  test.assert(driver.retries > 0, "retry counter did not increase");

  const entry = getQuizReviewEntry(player.id, driver.wrongKey);
  test.assert(!!entry, "wrong item is missing from the review state");
  test.assert(entry.box === 0, "wrong item box is " + entry.box + ", expected 0");

  test.succeed();
}).maxTicks(1100).structureName("e2e:arena").tag("e2e");

registerAsync("E2E", "card_starts_review", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2ECardReview", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(60);
  removeCards(player);
  setupLearned(player);
  CONFIG.quizFirstDelayMinutes = 0;
  syncQuizState(player.id);

  test.assert(giveLearnCard(player, true), "could not give the learning card");
  test.assert(hasLearnCard(player), "card is missing after giving");
  test.assert(!giveLearnCard(player, false), "a second card was given");

  const slot = findInventorySlot(player, (item) => isLearnCardItem(item));
  test.assert(slot >= 0, "card slot not found");

  const driver = { sawQuestion: false, rewardSelected: false, menuOpened: false };
  setBookMenuDriver(() => {
    driver.menuOpened = true;
    return { canceled: false, selection: 0 };
  }, player.id);
  setQuizFormDriver((formPlayer, ctx) => {
    if (ctx.kind === "question") {
      driver.sawQuestion = true;
      return { canceled: false, selection: ctx.question.correctIndex };
    }
    if (ctx.kind === "feedback") return { canceled: false, selection: 0 };
    if (ctx.kind === "summary") return { canceled: false, selection: 0 };
    if (ctx.kind === "reward") {
      driver.rewardSelected = true;
      return { canceled: false, selection: 0 };
    }
    return { canceled: true };
  }, player.id);

  const used = player.useItemInSlot(slot);
  test.assert(used, "simulated player could not use the card");

  const started = await waitFor(test, () => isQuizSessionActive(player.id), 80);
  test.assert(driver.menuOpened, "card did not open the menu");
  test.assert(started, "card did not start a review from the menu");

  const state = getQuizSessionState(player.id);
  test.assert(!!state, "card session state is missing");
  test.assert(state.fromBook === true, "quiz session did not come from the card");
  test.assert(hasLearnCard(player), "card was consumed");

  const finished = await waitFor(test, () => !isQuizSessionActive(player.id), 900);
  test.assert(finished, "card session did not finish");
  test.assert(driver.sawQuestion, "card session asked no questions");

  const rewarded = await waitFor(test, () => driver.rewardSelected, 300);
  test.assert(rewarded, "card reward form was not shown");
  await test.idle(5);

  test.assert(player.getTotalXp() > 0, "card review granted no XP");

  const inventory = countInventory(player);
  const food = new Set(REWARD_TYPES.find((type) => type.id === "food").items);
  const reward = inventory.items.find((item) => food.has(item.typeId));
  test.assert(!!reward, "food reward is missing");
  test.assert(reward.amount === 5, "expected 5 food items, got " + reward.amount);
  test.assert(hasLearnCard(player), "card disappeared after the review");

  test.succeed();
}).maxTicks(1300).structureName("e2e:arena").tag("e2e");

registerAsync("E2E", "card_menu_opens_without_review", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2ECardMenu", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(60);
  removeCards(player);
  setupLearned(player);
  syncQuizState(player.id);

  test.assert(giveLearnCard(player, true), "could not give the learning card");
  const slot = findInventorySlot(player, (item) => isLearnCardItem(item));
  test.assert(slot >= 0, "card slot not found");

  let calls = 0;
  setBookMenuDriver(() => {
    calls++;
    return { canceled: false, selection: 4 };
  }, player.id);

  const used = player.useItemInSlot(slot);
  test.assert(used, "simulated player could not use the card");

  const opened = await waitFor(test, () => calls > 0, 80);
  test.assert(opened, "card did not open the menu");

  await test.idle(20);
  test.assert(!isQuizSessionActive(player.id), "closing the menu started a review");
  test.assert(hasLearnCard(player), "card was consumed by the menu");

  test.succeed();
}).maxTicks(400).structureName("e2e:arena").tag("e2e");

registerAsync("E2E", "card_menu_navigation", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2ECardNav", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(60);
  removeCards(player);
  setupLearned(player);
  unlockSentence(player, "join_welcome", 1);
  syncQuizState(player.id);

  test.assert(giveLearnCard(player, true), "could not give the learning card");
  const slot = findInventorySlot(player, (item) => isLearnCardItem(item));
  test.assert(slot >= 0, "card slot not found");

  // main records, album, level 1, word page -> records, sentences, level 1,
  // first situation, detail -> records, records -> main, settings, stage,
  // noun stage, stage -> settings, mode, adult mode, mode -> settings,
  // settings -> main, main close
  const steps = [2, 2, 0, 2, 3, 0, 0, 1, 4, 3, 1, 1, 4, 0, 1, 2, 3, 4];
  let stepIndex = 0;
  setBookMenuDriver(() => {
    const selection = steps[Math.min(stepIndex, steps.length - 1)];
    stepIndex++;
    return { canceled: false, selection };
  }, player.id);

  const used = player.useItemInSlot(slot);
  test.assert(used, "simulated player could not use the card");

  const done = await waitFor(test, () => stepIndex >= steps.length, 300);
  test.assert(done, "card menu navigation stopped at step " + stepIndex);
  await test.idle(10);

  test.assert(!isQuizSessionActive(player.id), "menu navigation started a review");
  test.assert(getEffectiveStage(getProgress(player)) === STAGE_NOUNS, "stage menu did not apply the noun stage");
  test.assert(getMode(player.id) === MODE_ADULT, "mode menu did not apply the adult mode");
  test.assert(hasLearnCard(player), "card was consumed by the menu");

  test.succeed();
}).maxTicks(500).structureName("e2e:arena").tag("e2e");

registerAsync("E2E", "plain_written_book_does_nothing", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2EPlainBook", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(60);
  removeCards(player);
  setupLearned(player);
  CONFIG.quizFirstDelayMinutes = 0;
  syncQuizState(player.id);

  let menuCalls = 0;
  setBookMenuDriver(() => {
    menuCalls++;
    return { canceled: true };
  }, player.id);

  const inventory = player.getComponent("minecraft:inventory");
  const container = inventory ? inventory.container : null;
  test.assert(!!container, "simulated player has no inventory");
  container.setItem(0, new ItemStack("minecraft:written_book", 1));

  const used = player.useItemInSlot(0);
  test.assert(used, "plain written book could not be used");

  await test.idle(40);
  test.assert(menuCalls === 0, "plain written book opened the card menu");
  test.assert(!isQuizSessionActive(player.id), "plain written book started a review");

  test.succeed();
}).maxTicks(200).structureName("e2e:arena").tag("e2e");

registerAsync("E2E", "card_survives_item_pickup", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2ECardMine", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(60);
  removeCards(player);
  setupLearned(player);
  syncQuizState(player.id);

  test.assert(giveLearnCard(player, true), "could not give the learning card");
  const slot = findInventorySlot(player, (item) => isLearnCardItem(item));
  test.assert(slot >= 0, "card slot not found");
  player.selectedSlotIndex = slot;

  // Simulated players cannot mine, so exercise the inventory resync with a
  // real pickup instead.
  player.dimension.spawnItem(new ItemStack("minecraft:cobblestone", 1), player.location);
  await test.idle(60);

  test.assert(hasLearnCard(player), "card disappeared after an item pickup");
  test.assert(countCards(player) === 1, "expected exactly one card after the pickup");

  test.succeed();
}).maxTicks(400).structureName("e2e:arena").tag("e2e");

registerAsync("E2E", "legacy_items_are_replaced", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2ELegacy", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(60);
  removeCards(player);
  const inventory = player.getComponent("minecraft:inventory");
  const container = inventory ? inventory.container : null;
  test.assert(!!container, "simulated player has no inventory");

  const legacyBook = new ItemStack("minecraft:written_book", 1);
  legacyBook.nameTag = "§a英语复习书";
  container.setItem(20, legacyBook);
  container.setItem(21, new ItemStack(LEGACY_BOOK_TYPE, 1));

  const oldCard = new ItemStack(LEARN_CARD_TYPE, 1);
  oldCard.nameTag = "§b自然拼读卡";
  oldCard.setLore(["§7右键打开拼读课程"]);
  container.setItem(22, oldCard);

  const ok = normalizeLearningItems(player);
  test.assert(ok, "normalizeLearningItems did not leave a card");

  test.assert(!container.getItem(20), "legacy written book was not removed");
  test.assert(!container.getItem(21), "legacy quiz book item was not removed");

  const card = container.getItem(22);
  test.assert(isLearnCardItem(card), "old card was not kept");
  test.assert(card.nameTag === LEARN_CARD_NAME, "card name was not refreshed: " + card.nameTag);
  const lore = card.getLore();
  test.assert(lore.length === LEARN_CARD_LORE.length, "card lore length is " + lore.length);
  for (let i = 0; i < LEARN_CARD_LORE.length; i++) {
    test.assert(lore[i] === LEARN_CARD_LORE[i], "card lore line " + i + " is " + lore[i]);
  }
  test.assert(countCards(player) === 1, "expected exactly one card, found " + countCards(player));

  test.succeed();
}).maxTicks(200).structureName("e2e:arena").tag("e2e");

registerAsync("E2E", "card_goes_to_inventory", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2ECardJoin", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(60);
  removeCards(player);
  const inventory = player.getComponent("minecraft:inventory");
  const container = inventory ? inventory.container : null;
  test.assert(!!container, "simulated player has no inventory");

  test.assert(giveLearnCard(player, false), "join did not give the learning card");
  test.assert(hasLearnCard(player), "card is not in the inventory after join");

  const slot = findInventorySlot(player, (item) => isLearnCardItem(item));
  test.assert(slot >= 0, "card slot not found");

  const first = container.getItem(slot);
  test.assert(first.amount === 1, "card stack size is " + first.amount);
  test.assert(!giveLearnCard(player, false), "a duplicate card was given");
  test.assert(countCards(player) === 1, "expected 1 card, found " + countCards(player));

  test.succeed();
}).maxTicks(200).structureName("e2e:arena").tag("e2e");

registerAsync("E2E", "card_drops_when_full_then_picked_up", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2ECardFull", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(60);
  removeCards(player);
  const inventory = player.getComponent("minecraft:inventory");
  const container = inventory ? inventory.container : null;
  test.assert(!!container, "simulated player has no inventory");

  for (let i = 0; i < container.size; i++) {
    container.setItem(i, new ItemStack("minecraft:dirt", 64));
  }
  test.assert(!hasLearnCard(player), "player already has a card");

  test.assert(giveLearnCard(player, true), "could not give the learning card");
  test.assert(!hasLearnCard(player), "full inventory accepted the card");

  container.setItem(5, undefined);
  await test.idle(80);
  test.assert(hasLearnCard(player), "dropped card was not picked up");

  test.succeed();
}).maxTicks(260).structureName("e2e:arena").tag("e2e");

function spawnMonster(player, dx, dz) {
  // The GameTest world starts on peaceful, and hostile mobs cannot spawn there.
  try { player.dimension.runCommand("difficulty normal"); } catch (e) {}
  return player.dimension.spawnEntity("minecraft:zombie", {
    x: player.location.x + dx,
    y: player.location.y,
    z: player.location.z + (dz || 0),
  });
}

registerAsync("E2E", "monster_within_8_blocks_blocks_review", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2EMonsterNear", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(40);
  const zombie = spawnMonster(player, 6, 0);
  test.assert(!!zombie, "zombie did not spawn");

  const reason = checkReviewSafety(player, false);
  console.warn("[E2E] near monster reason=" + reason);
  test.assert(
    !!reason && reason.indexOf("\u602a\u7269") >= 0,
    "expected a monster reason at 6 blocks, got: " + reason
  );

  try { zombie.kill(); } catch (e) {}
  test.succeed();
}).maxTicks(160).structureName("e2e:arena").tag("e2e");

registerAsync("E2E", "monster_outside_8_blocks_allows_review", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2EMonsterFar", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(40);
  const zombie = spawnMonster(player, 9, 0);
  test.assert(!!zombie, "zombie did not spawn");

  const reason = checkReviewSafety(player, false);
  console.warn("[E2E] far monster reason=" + reason);
  test.assert(!reason, "review was blocked by a monster at 9 blocks: " + reason);

  try { zombie.kill(); } catch (e) {}
  test.succeed();
}).maxTicks(160).structureName("e2e:arena").tag("e2e");

registerAsync("E2E", "monster_behind_wall_allows_review", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2EMonsterWall", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(40);

  const baseX = Math.floor(player.location.x);
  const baseY = Math.floor(player.location.y);
  const baseZ = Math.floor(player.location.z);

  for (let dx = 0; dx <= 1; dx++) {
    for (let dy = -1; dy <= 3; dy++) {
      for (let dz = -1; dz <= 1; dz++) {
        const block = player.dimension.getBlock({ x: baseX + 3 + dx, y: baseY + dy, z: baseZ + dz });
        if (block) block.setType("minecraft:stone");
      }
    }
  }

  const zombie = spawnMonster(player, 6, 0);
  test.assert(!!zombie, "zombie did not spawn");

  const reason = checkReviewSafety(player, false);
  console.warn("[E2E] wall monster reason=" + reason);
  test.assert(!reason, "review was blocked by a monster behind a wall: " + reason);

  try { zombie.kill(); } catch (e) {}
  test.succeed();
}).maxTicks(200).structureName("e2e:arena").tag("e2e");


registerAsync("E2E", "sentence_question_in_review", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2ESentence", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(5);
  setupLearned(player);
  unlockSentence(player, "write_a_book", 2);
  CONFIG.quizFirstDelayMinutes = 0;
  syncQuizState(player.id);

  let sawSentence = false;
  let questionCount = 0;
  setQuizFormDriver((formPlayer, ctx) => {
    if (ctx.kind === "question") {
      questionCount++;
      if (ctx.question.type === Q.SENTENCE_MEANING || ctx.question.type === Q.SENTENCE_WORD) {
        sawSentence = true;
      }
      return { canceled: false, selection: ctx.question.correctIndex };
    }
    if (ctx.kind === "feedback") return { canceled: false, selection: 0 };
    if (ctx.kind === "summary") return { canceled: false, selection: 1 };
    if (ctx.kind === "reward") return { canceled: false, selection: 1 };
    return { canceled: true };
  }, player.id);

  startQuiz(player);
  const started = await waitFor(test, () => isQuizSessionActive(player.id), 80);
  test.assert(started, "review did not start");

  const finished = await waitFor(test, () => !isQuizSessionActive(player.id), 900);
  test.assert(finished, "review did not finish");
  console.warn("[E2E] sentence questions=" + (sawSentence ? "yes" : "no") + " count=" + questionCount);
  test.assert(sawSentence, "no sentence question was asked");

  test.succeed();
}).maxTicks(1200).structureName("e2e:arena").tag("e2e");



registerAsync("E2E", "stage_gates_phrases_and_sentences", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2EStage", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(5);
  setupLearned(player);

  const phraseA = { en: "Feed the cow", cn: "喂奶牛", requires: "minecraft:cow" };
  const phraseB = { en: "Pet the cat", cn: "摸摸猫", requires: "minecraft:cow" };
  const situation = allSituations.find((s) => s.id === "feed_chicken");
  test.assert(!!situation, "feed_chicken situation is missing");

  setPlayerStage(player, STAGE_NOUNS);
  test.assert(getEffectiveStage(getProgress(player)) === STAGE_NOUNS, "stage 1 was not saved");
  test.assert(showPhrase(player, phraseA, 1) === false, "stage 1 showed a phrase");
  test.assert(showSituation(player, situation) === false, "stage 1 showed a situation");

  setPlayerStage(player, STAGE_PHRASES);
  test.assert(showPhrase(player, phraseB, 1) === true, "stage 2 blocked a phrase");
  test.assert(showSituation(player, situation) === false, "stage 2 showed a situation");

  setPlayerStage(player, STAGE_SENTENCES);
  test.assert(showSituation(player, situation) === true, "stage 3 blocked a situation");

  console.warn("[E2E] stage gates ok");
  test.succeed();
}).maxTicks(400).structureName("e2e:arena").tag("e2e");

registerAsync("E2E", "stage_noun_review_skips_hidden_content", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2EStageQuiz", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(5);
  setupLearned(player);
  unlockSentence(player, "write_a_book", 2);
  setPlayerStage(player, STAGE_NOUNS);
  CONFIG.quizFirstDelayMinutes = 0;
  syncQuizState(player.id);

  const types = [];
  setQuizFormDriver((formPlayer, ctx) => {
    if (ctx.kind === "question") {
      types.push(ctx.question.type);
      return { canceled: false, selection: ctx.question.correctIndex };
    }
    if (ctx.kind === "feedback") return { canceled: false, selection: 0 };
    if (ctx.kind === "summary") return { canceled: false, selection: 1 };
    if (ctx.kind === "reward") return { canceled: false, selection: 1 };
    return { canceled: true };
  }, player.id);

  startQuiz(player);
  const started = await waitFor(test, () => isQuizSessionActive(player.id), 80);
  test.assert(started, "review did not start");

  const finished = await waitFor(test, () => !isQuizSessionActive(player.id), 900);
  test.assert(finished, "review did not finish");

  const hidden = types.filter((type) =>
    type === Q.SENTENCE_MEANING ||
    type === Q.SENTENCE_WORD ||
    type === Q.PHRASE_MEANING ||
    type === Q.LISTEN_PHRASE
  );
  console.warn("[E2E] stage 1 question types=" + types.join(","));
  test.assert(types.length >= 3, "not enough questions");
  test.assert(hidden.length === 0, "stage 1 asked hidden content: " + hidden.join(","));

  test.succeed();
}).maxTicks(1200).structureName("e2e:arena").tag("e2e");

registerAsync("E2E", "stage_command_sets_and_resets", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2EStageCmd", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(5);
  setupLearned(player);

  player.runCommand("eng:level nouns");
  await test.idle(5);
  test.assert(getEffectiveStage(getProgress(player)) === STAGE_NOUNS, "command did not set nouns");

  player.runCommand("eng:level phrases");
  await test.idle(5);
  test.assert(getEffectiveStage(getProgress(player)) === STAGE_PHRASES, "command did not set phrases");

  player.runCommand("eng:level all");
  await test.idle(5);
  test.assert(getEffectiveStage(getProgress(player)) === STAGE_SENTENCES, "command did not set all");

  player.runCommand("eng:level auto");
  await test.idle(5);
  test.assert(getEffectiveStage(getProgress(player)) === STAGE_SENTENCES, "auto did not follow the default");
  test.assert(getProgress(player).stage === 0, "auto did not clear the personal stage");

  console.warn("[E2E] stage command ok");
  test.succeed();
}).maxTicks(200).structureName("e2e:arena").tag("e2e");


registerAsync("E2E", "phonics_menu_opens", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2EPhonicsMenu", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(5);
  let seenMenu = false;
  setPhonicsFormDriver((p, ctx) => {
    if (ctx.kind === "menu") {
      seenMenu = true;
      return { canceled: true };
    }
    return { canceled: true };
  }, player.id);

  markIntroDone(player.id);
  openPhonicsMenu(player);
  const ok = await waitFor(test, () => seenMenu, 40);
  test.assert(ok, "phonics menu did not open");

  test.succeed();
}).maxTicks(300).structureName("e2e:arena").tag("e2e");

registerAsync("E2E", "phonics_lesson_completes", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2EPhonicsLesson", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(5);
  let answered = 0;
  setPhonicsFormDriver((p, ctx) => {
    if (ctx.kind === "menu") return { canceled: false, selection: 0 };
    if (ctx.kind === "lesson") return { canceled: false, selection: 2 };
    if (ctx.kind === "question") {
      answered++;
      return { canceled: false, selection: ctx.question.correctIndex };
    }
    if (ctx.kind === "feedback") return { canceled: false, selection: 0 };
    if (ctx.kind === "summary") return { canceled: true };
    return { canceled: true };
  }, player.id);

  markIntroDone(player.id);
  openPhonicsMenu(player);
  const done = await waitFor(test, () => {
    const snapshot = getPhonicsStateSnapshot(player.id);
    return snapshot.doneBits[0] === true;
  }, 300);

  test.assert(done, "first lesson was not completed");
  test.assert(answered >= 5, "not enough questions answered: " + answered);
  test.succeed();
}).maxTicks(600).structureName("e2e:arena").tag("e2e");

registerAsync("E2E", "phonics_wrong_enters_review", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2EPhonicsWrong", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(5);
  let target = null;
  let wrongOnce = false;
  setPhonicsFormDriver((p, ctx) => {
    if (ctx.kind === "menu") return { canceled: false, selection: 0 };
    if (ctx.kind === "lesson") return { canceled: false, selection: 2 };
    if (ctx.kind === "question") {
      const question = ctx.question;
      if (!wrongOnce && question.word && question.type === "FIRST") {
        wrongOnce = true;
        target = question.word;
        const wrong = question.correctIndex === 0 ? 1 : 0;
        return { canceled: false, selection: wrong };
      }
      return { canceled: false, selection: question.correctIndex };
    }
    if (ctx.kind === "feedback") return { canceled: false, selection: 0 };
    if (ctx.kind === "summary") return { canceled: true };
    return { canceled: true };
  }, player.id);

  markIntroDone(player.id);
  openPhonicsMenu(player);
  const got = await waitFor(test, () => wrongOnce, 80);
  test.assert(got, "no word question appeared");
  test.assert(!!target, "wrong answer target is missing");

  const entry = getQuizReviewEntry(player.id, reviewKeyForWord(target));
  test.assert(!!entry, "wrong phonics word did not enter review");
  test.assert(entry.box === 0, "wrong answer did not reset the review box");

  test.succeed();
}).maxTicks(400).structureName("e2e:arena").tag("e2e");

registerAsync("E2E", "card_name_and_lore", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2ECardName", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(60);
  removeCards(player);

  const card = createLearnCard();
  test.assert(card.typeId === LEARN_CARD_TYPE, "card type is " + card.typeId);
  test.assert(card.nameTag === LEARN_CARD_NAME, "card name is " + card.nameTag);
  const lore = card.getLore();
  test.assert(lore.length === LEARN_CARD_LORE.length, "card lore length is " + lore.length);
  for (let i = 0; i < LEARN_CARD_LORE.length; i++) {
    test.assert(lore[i] === LEARN_CARD_LORE[i], "card lore line " + i + " is " + lore[i]);
  }
  test.assert(!isLegacyLearningItem(card), "the card was detected as a legacy item");

  test.succeed();
}).maxTicks(200).structureName("e2e:arena").tag("e2e");

registerAsync("E2E", "phonics_adult_dictation", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2EPhonicsAdult", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(5);
  const changed = setMode(player.id, MODE_ADULT);
  test.assert(changed, "setMode returned false");
  test.assert(getMode(player.id) === MODE_ADULT, "adult mode did not stick");
  let dictations = 0;
  const seenTypes = [];
  setPhonicsFormDriver((p, ctx) => {
    if (ctx.kind === "menu") return { canceled: false, selection: 0 };
    if (ctx.kind === "lesson") return { canceled: false, selection: 2 };
    if (ctx.kind === "dictationReady") return { canceled: false, selection: 1 };
    if (ctx.kind === "question") {
      seenTypes.push(ctx.question.type);
      if (ctx.dictation) {
        dictations++;
        return { canceled: false, formValues: [ctx.question.answer] };
      }
      return { canceled: false, selection: ctx.question.correctIndex };
    }
    if (ctx.kind === "feedback") return { canceled: false, selection: 0 };
    if (ctx.kind === "summary") return { canceled: true };
    return { canceled: true };
  }, player.id);

  markIntroDone(player.id);
  openPhonicsMenu(player);
  const ok = await waitFor(test, () => dictations >= 1, 240);
  test.assert(ok, "no dictation question appeared; types=" + seenTypes.join(","));
  test.succeed();
}).maxTicks(500).structureName("e2e:arena").tag("e2e");

registerAsync("E2E", "phonics_dictation_replay", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2EPhonicsReplay", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(5);
  setMode(player.id, MODE_ADULT);

  let ready = 0;
  let replays = 0;
  let inputs = 0;
  let sessionReplays = -1;
  setPhonicsFormDriver((p, ctx) => {
    if (ctx.kind === "menu") return { canceled: false, selection: 0 };
    if (ctx.kind === "lesson") return { canceled: false, selection: 2 };
    if (ctx.kind === "dictationReady") {
      ready++;
      const state = getPhonicsSessionState(p.id);
      if (state) sessionReplays = state.replays;
      if (replays < 1) {
        replays++;
        return { canceled: false, selection: 0 };
      }
      return { canceled: false, selection: 1 };
    }
    if (ctx.kind === "question") {
      if (ctx.dictation) {
        inputs++;
        return { canceled: false, formValues: [ctx.question.answer] };
      }
      return { canceled: false, selection: ctx.question.correctIndex };
    }
    if (ctx.kind === "feedback") return { canceled: false, selection: 0 };
    if (ctx.kind === "summary") return { canceled: true };
    return { canceled: true };
  }, player.id);

  markIntroDone(player.id);
  openPhonicsMenu(player);
  const ok = await waitFor(test, () => inputs >= 1, 300);
  test.assert(ok, "no dictation input form appeared; ready=" + ready);
  test.assert(ready >= 2, "the replay page was not shown again; ready=" + ready);
  test.assert(replays >= 1, "the replay button was not used");
  test.assert(sessionReplays >= 1, "session replay count is " + sessionReplays);

  test.succeed();
}).maxTicks(500).structureName("e2e:arena").tag("e2e");

registerAsync("E2E", "phonics_intro_first_run", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2EIntroFirst", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(5);
  test.assert(!isIntroDone(player.id), "intro flag is already set");

  const seen = { pages: 0, tryQuestions: 0, tryFeedback: 0, tryResult: false, menu: false };
  setIntroFormDriver((p, ctx) => {
    if (ctx.kind === "introPage") {
      seen.pages++;
      // page 0 has no previous button, the try page starts the practice,
      // the last page finishes the guide
      if (ctx.index === 0) return { canceled: false, selection: 1 };
      if (ctx.index === 5) return { canceled: false, selection: 2 };
      if (ctx.index === 6) return { canceled: false, selection: 2 };
      return { canceled: false, selection: 2 };
    }
    if (ctx.kind === "tryQuestion") {
      seen.tryQuestions++;
      return { canceled: false, selection: ctx.question.correctIndex };
    }
    if (ctx.kind === "tryFeedback") {
      seen.tryFeedback++;
      return { canceled: false, selection: 0 };
    }
    if (ctx.kind === "tryResult") {
      seen.tryResult = true;
      return { canceled: false, selection: 0 };
    }
    return { canceled: true };
  }, player.id);
  setPhonicsFormDriver((p, ctx) => {
    if (ctx.kind === "menu") {
      seen.menu = true;
      return { canceled: true };
    }
    return { canceled: true };
  }, player.id);

  openPhonicsMenu(player);
  const done = await waitFor(test, () => seen.menu, 300);
  test.assert(done, "intro did not hand over to the phonics menu");
  test.assert(isIntroDone(player.id), "intro flag was not set");
  test.assert(seen.pages >= 7, "intro showed " + seen.pages + " pages");
  test.assert(seen.tryQuestions === 3, "intro practice asked " + seen.tryQuestions + " questions");
  test.assert(seen.tryFeedback === 3, "intro practice showed " + seen.tryFeedback + " feedback pages");
  test.assert(seen.tryResult, "intro practice result page was not shown");

  test.succeed();
}).maxTicks(500).structureName("e2e:arena").tag("e2e");

registerAsync("E2E", "phonics_intro_skip", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2EIntroSkip", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(5);
  const seen = { pages: 0, tryQuestions: 0, menu: false };
  setIntroFormDriver((p, ctx) => {
    if (ctx.kind === "introPage") {
      seen.pages++;
      return { canceled: false, selection: ctx.index === 0 ? 2 : 3 };
    }
    if (ctx.kind === "tryQuestion") seen.tryQuestions++;
    return { canceled: true };
  }, player.id);
  setPhonicsFormDriver((p, ctx) => {
    if (ctx.kind === "menu") {
      seen.menu = true;
      return { canceled: true };
    }
    return { canceled: true };
  }, player.id);

  openPhonicsMenu(player);
  const done = await waitFor(test, () => seen.menu, 120);
  test.assert(done, "skipping the intro did not open the phonics menu");
  test.assert(isIntroDone(player.id), "skip did not set the intro flag");
  test.assert(seen.pages === 1, "skip showed " + seen.pages + " pages");
  test.assert(seen.tryQuestions === 0, "skip started the practice");

  test.succeed();
}).maxTicks(300).structureName("e2e:arena").tag("e2e");

registerAsync("E2E", "phonics_sound_table", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2ESoundTable", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(5);
  markIntroDone(player.id);

  const seen = { tables: 0, details: 0, menu: false };
  setIntroFormDriver((p, ctx) => {
    if (ctx.kind === "soundTable") {
      seen.tables++;
      // first pass opens the first sound, second pass uses the back button
      return { canceled: false, selection: seen.tables === 1 ? 0 : 10 };
    }
    if (ctx.kind === "soundDetail") {
      seen.details++;
      return { canceled: false, selection: 2 };
    }
    return { canceled: true };
  }, player.id);
  setPhonicsFormDriver((p, ctx) => {
    if (ctx.kind === "menu") {
      if (!seen.menu) {
        seen.menu = true;
        return { canceled: false, selection: 2 };
      }
      return { canceled: true };
    }
    return { canceled: true };
  }, player.id);

  openPhonicsMenu(player);
  const done = await waitFor(test, () => seen.tables >= 2, 200);
  test.assert(done, "sound table did not return to the list; tables=" + seen.tables);
  test.assert(seen.details === 1, "sound detail was shown " + seen.details + " times");

  test.succeed();
}).maxTicks(400).structureName("e2e:arena").tag("e2e");

registerAsync("E2E", "phonics_parent_guide", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2EParentGuide", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(5);
  markIntroDone(player.id);

  const seen = { pages: 0, more: false, menuAfter: false };
  setIntroFormDriver((p, ctx) => {
    if (ctx.kind === "parentPage") {
      seen.pages++;
      return { canceled: false, selection: ctx.index === 0 ? 1 : 2 };
    }
    return { canceled: true };
  }, player.id);
  setPhonicsFormDriver((p, ctx) => {
    if (ctx.kind === "menu") {
      if (!seen.more) return { canceled: false, selection: 4 };
      seen.menuAfter = true;
      return { canceled: true };
    }
    if (ctx.kind === "more") {
      seen.more = true;
      return { canceled: false, selection: 1 };
    }
    return { canceled: true };
  }, player.id);

  openPhonicsMenu(player);
  const done = await waitFor(test, () => seen.menuAfter, 200);
  test.assert(done, "parent guide did not return to the phonics menu");
  test.assert(seen.pages === 2, "parent guide showed " + seen.pages + " pages");
  test.assert(isParentRead(player.id), "parent guide flag was not set");

  test.succeed();
}).maxTicks(400).structureName("e2e:arena").tag("e2e");

registerAsync("E2E", "phonics_stage_one_visible", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2EPhonicsStage", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(5);
  setPlayerStage(player, STAGE_NOUNS);
  const lesson = getLesson("g1");
  test.assert(!!lesson, "g1 lesson is missing");
  markWordsSeen(player.id, lesson.words);
  CONFIG.quizFirstDelayMinutes = 0;
  syncQuizState(player.id);

  const entry = getQuizReviewEntry(player.id, reviewKeyForWord(lesson.words[0]));
  test.assert(!!entry, "phonics word did not join the review state");

  setQuizFormDriver((p, ctx) => ({ canceled: true }), player.id);
  startQuiz(player);
  const state = getPhonicsSessionState(player.id);
  test.assert(!state, "phonics session should be idle");
  test.assert(isQuizSessionActive(player.id), "stage 1 did not start a review with phonics words");

  test.succeed();
}).maxTicks(300).structureName("e2e:arena").tag("e2e");


registerAsync("E2E", "pickup_situation_fires_on_inventory_change", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2EPickup", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(10);
  const inventory = player.getComponent("minecraft:inventory");
  const container = inventory ? inventory.container : null;
  test.assert(!!container, "no inventory");

  container.addItem(new ItemStack("minecraft:apple", 1));
  const fired = await waitFor(test, () => hasSituation(player, "first_apple"), 80);
  test.assert(fired, "pickup situation did not fire");

  test.succeed();
}).maxTicks(300).structureName("e2e:arena").tag("e2e");

