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
  giveQuizBook,
  hasQuizBook,
  checkReviewSafety,
} from "./quizCore.js";
import { unlockWord } from "./progress.js";
import { buildQuestion, Q, mulberry32 } from "./quizQuestions.js";
import { REVIEW_BY_KEY, REVIEW_ITEMS } from "./reviewData.js";
import { REWARD_TYPES } from "./quizRewards.js";
import { playWordAudio } from "./voice.js";
import { isQuizBookItem, QUIZ_BOOK_TYPE } from "./quizBook.js";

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

function cleanupOnFinish(test, player) {
  test.runOnFinish(() => {
    clearQuizFormDriver(player.id);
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

registerAsync("E2E", "quiz_book_starts_review", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2EBookReview", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(5);
  setupLearned(player);
  CONFIG.quizFirstDelayMinutes = 0;
  syncQuizState(player.id);

  test.assert(giveQuizBook(player, true), "could not give the quiz book");
  test.assert(hasQuizBook(player), "quiz book is missing after giving");
  test.assert(!giveQuizBook(player, false), "a second quiz book was given");

  const slot = findInventorySlot(player, (item) => isQuizBookItem(item));
  test.assert(slot >= 0, "quiz book slot not found");

  const driver = { sawQuestion: false, rewardSelected: false };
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
  test.assert(used, "simulated player could not use the quiz book");

  const started = await waitFor(test, () => isQuizSessionActive(player.id), 80);
  test.assert(started, "quiz book did not start a review");

  const state = getQuizSessionState(player.id);
  test.assert(!!state, "quiz book session state is missing");
  test.assert(state.fromBook === true, "quiz session did not come from the book");
  test.assert(hasQuizBook(player), "quiz book was consumed");

  const finished = await waitFor(test, () => !isQuizSessionActive(player.id), 900);
  test.assert(finished, "quiz book session did not finish");
  test.assert(driver.sawQuestion, "quiz book session asked no questions");

  const rewarded = await waitFor(test, () => driver.rewardSelected, 300);
  test.assert(rewarded, "quiz book reward form was not shown");
  await test.idle(5);

  test.assert(player.getTotalXp() > 0, "quiz book review granted no XP");

  const inventory = countInventory(player);
  const food = new Set(REWARD_TYPES.find((type) => type.id === "food").items);
  const reward = inventory.items.find((item) => food.has(item.typeId));
  test.assert(!!reward, "food reward is missing");
  test.assert(reward.amount === 5, "expected 5 food items, got " + reward.amount);
  test.assert(hasQuizBook(player), "quiz book disappeared after the review");

  test.succeed();
}).maxTicks(1200).structureName("e2e:arena").tag("e2e");

registerAsync("E2E", "plain_written_book_does_not_start", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2EPlainBook", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(5);
  setupLearned(player);
  CONFIG.quizFirstDelayMinutes = 0;
  syncQuizState(player.id);

  const inventory = player.getComponent("minecraft:inventory");
  const container = inventory ? inventory.container : null;
  test.assert(!!container, "simulated player has no inventory");
  container.setItem(0, new ItemStack("minecraft:written_book", 1));

  const used = player.useItemInSlot(0);
  test.assert(used, "plain written book could not be used");

  await test.idle(40);
  test.assert(!isQuizSessionActive(player.id), "plain written book started a review");

  test.succeed();
}).maxTicks(160).structureName("e2e:arena").tag("e2e");

registerAsync("E2E", "book_survives_item_pickup", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2EBookMine", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(20);
  setupLearned(player);
  syncQuizState(player.id);

  test.assert(giveQuizBook(player, true), "could not give the quiz book");
  const slot = findInventorySlot(player, (item) => isQuizBookItem(item));
  test.assert(slot >= 0, "quiz book slot not found");
  player.selectedSlotIndex = slot;

  const probe = { seen: false, info: "none" };
  world.afterEvents.entityItemPickup.subscribe((event) => {
    try {
      const items = event.items;
      probe.seen = true;
      probe.info =
        "array=" + Array.isArray(items) +
        " lengthType=" + (items ? typeof items.length : "none") +
        " iterType=" + (items ? typeof items[Symbol.iterator] : "none");
      console.warn("[E2E] pickup shape " + probe.info);
    } catch (e) {
      console.warn("[E2E] pickup probe failed: " + e);
    }
  });

  // Simulated players cannot mine (breakBlock needs line of sight and lookAt
  // is unsupported), so exercise the inventory resync with a real pickup.
  player.dimension.spawnItem(new ItemStack("minecraft:cobblestone", 1), player.location);
  await test.idle(60);

  console.warn("[E2E] pickup probe seen=" + probe.seen + " " + probe.info);
  test.assert(hasQuizBook(player), "quiz book disappeared after an item pickup");
  test.assert(slot >= 0, "quiz book slot was lost");

  test.succeed();
}).maxTicks(400).structureName("e2e:arena").tag("e2e");

registerAsync("E2E", "legacy_book_cleanup_keeps_custom_book", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2ELegacy", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(5);
  const inventory = player.getComponent("minecraft:inventory");
  const container = inventory ? inventory.container : null;
  test.assert(!!container, "simulated player has no inventory");

  test.assert(giveQuizBook(player, true), "could not give the quiz book");
  const customSlot = findInventorySlot(player, (item) => isQuizBookItem(item));
  test.assert(customSlot >= 0, "quiz book slot not found");

  const legacy = new ItemStack("minecraft:written_book", 1);
  legacy.nameTag = "§a英语复习书";
  const legacySlot = 20;
  container.setItem(legacySlot, legacy);
  test.assert(!!container.getItem(legacySlot), "legacy book was not placed");

  // Spawn restore runs the cleanup; call it through the public giver.
  giveQuizBook(player, false);

  test.assert(!container.getItem(legacySlot), "legacy written book was not removed");
  test.assert(hasQuizBook(player), "custom quiz book was removed with the legacy book");
  test.assert(isQuizBookItem(container.getItem(customSlot)), "custom book slot changed");

  test.succeed();
}).maxTicks(120).structureName("e2e:arena").tag("e2e");


registerAsync("E2E", "quiz_book_goes_to_inventory", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2EBookJoin", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(5);
  const inventory = player.getComponent("minecraft:inventory");
  const container = inventory ? inventory.container : null;
  test.assert(!!container, "simulated player has no inventory");

  test.assert(giveQuizBook(player, false), "join did not give the quiz book");
  test.assert(hasQuizBook(player), "quiz book is not in the inventory after join");

  const slot = findInventorySlot(player, (item) => isQuizBookItem(item));
  test.assert(slot >= 0, "quiz book slot not found");

  const first = container.getItem(slot);
  test.assert(first.amount === 1, "quiz book stack size is " + first.amount);
  test.assert(!giveQuizBook(player, false), "a duplicate quiz book was given");

  let books = 0;
  for (let i = 0; i < container.size; i++) {
    if (isQuizBookItem(container.getItem(i))) books++;
  }
  test.assert(books === 1, "expected 1 quiz book, found " + books);

  test.succeed();
}).maxTicks(160).structureName("e2e:arena").tag("e2e");

registerAsync("E2E", "quiz_book_drops_when_full_then_picked_up", async (test) => {
  const player = test.spawnSimulatedPlayer(PLAYER_LOCATION, "E2EBookFull", GameMode.Creative);
  cleanupOnFinish(test, player);

  await test.idle(5);
  const inventory = player.getComponent("minecraft:inventory");
  const container = inventory ? inventory.container : null;
  test.assert(!!container, "simulated player has no inventory");

  for (let i = 0; i < container.size; i++) {
    container.setItem(i, new ItemStack("minecraft:dirt", 64));
  }
  test.assert(!hasQuizBook(player), "player already has a quiz book");

  test.assert(giveQuizBook(player, true), "could not give the quiz book");
  test.assert(!hasQuizBook(player), "full inventory accepted the quiz book");

  container.setItem(5, undefined);
  await test.idle(80);
  test.assert(hasQuizBook(player), "dropped quiz book was not picked up");

  test.succeed();
}).maxTicks(220).structureName("e2e:arena").tag("e2e");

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
