// sentenceTrigger.js - Event triggers for situational sentences
import { world, system } from "@minecraft/server";
import { SITUATIONS_BY_TRIGGER } from "./sentenceData.js";
import { showSituation } from "./sentenceCore.js";
import { normalizePickupItems } from "./pickupItems.js";

const INVENTORY_SCAN_INTERVAL = 100;
const HUNGER_SCAN_INTERVAL = 40;
const ENVIRONMENT_SCAN_INTERVAL = 20;
const HUNGER_ALERT_LEVEL = 6;

const knownItems = new Map(); // playerId -> Set<typeId>
const lastHunger = new Map(); // playerId -> hunger value
const lastOnFire = new Map(); // playerId -> boolean
let lastTimePhase = null;

function matchesTarget(target, id) {
  if (target === undefined) return true;
  if (Array.isArray(target)) return target.includes(id);
  return target === id;
}

function matchesCause(cause, actual) {
  if (cause === undefined) return true;
  if (Array.isArray(cause)) return cause.includes(actual);
  return cause === actual;
}

/** Show the first matching situation. Returns true when one is shown. */
function fire(player, trigger, targetId, itemId, context = {}) {
  if (!player || player.typeId !== "minecraft:player") return false;

  for (const situation of SITUATIONS_BY_TRIGGER.get(trigger) || []) {
    if (!matchesTarget(situation.target, targetId)) continue;
    if (situation.item && situation.item !== itemId) continue;
    if (situation.cause !== undefined && !matchesCause(situation.cause, context.cause)) continue;
    if (situation.threshold !== undefined && !(typeof context.value === "number" && context.value <= situation.threshold)) continue;
    if (situation.weather !== undefined && situation.weather !== context.weather) continue;
    if (situation.time !== undefined && trigger === "time" && situation.time !== context.phase) continue;
    if (showSituation(player, situation, targetId)) return true;
  }

  return false;
}

function readInventoryIds(player) {
  const ids = new Set();
  try {
    const inventory = player.getComponent("minecraft:inventory");
    if (!inventory || !inventory.container) return ids;
    const container = inventory.container;
    for (let i = 0; i < container.size; i++) {
      const item = container.getItem(i);
      if (item) ids.add(item.typeId);
    }
  } catch (e) {}
  return ids;
}

function readHunger(player) {
  try {
    const hunger = player.getComponent("minecraft:player.hunger");
    return hunger ? hunger.currentValue : undefined;
  } catch (e) {
    return undefined;
  }
}

function isOnFire(player) {
  try {
    const onfire = player.getComponent("minecraft:onfire");
    return !!(onfire && onfire.onFireTicksRemaining > 0);
  } catch (e) {
    return false;
  }
}

/** Record the starting inventory without firing situations. */
function primeInventory(player) {
  try {
    knownItems.set(player.id, readInventoryIds(player));
  } catch (e) {}
}

function noteItem(player, typeId) {
  let known = knownItems.get(player.id);
  if (!known) {
    known = new Set();
    knownItems.set(player.id, known);
  }
  known.add(typeId);
}

function scanInventory(player) {
  const known = knownItems.get(player.id);
  if (!known) {
    primeInventory(player);
    return;
  }

  const ids = readInventoryIds(player);
  for (const id of ids) {
    if (known.has(id)) continue;
    known.add(id);
    if (fire(player, "pickup", id)) return;
  }
}

function scanHunger(player) {
  const value = readHunger(player);
  if (value === undefined) return;
  const last = lastHunger.get(player.id);
  lastHunger.set(player.id, value);
  if (last !== undefined && last > HUNGER_ALERT_LEVEL && value <= HUNGER_ALERT_LEVEL) {
    fire(player, "hunger", undefined, undefined, { value });
  }
}

function scanOnFire(player) {
  const active = isOnFire(player);
  const wasActive = lastOnFire.get(player.id);
  lastOnFire.set(player.id, active);
  if (active && !wasActive) fire(player, "onFire");
}

function timePhase(time) {
  if (time < 1000) return "dawn";
  if (time < 12500) return "day";
  if (time < 18000) return "night";
  if (time < 23000) return "midnight";
  return "dawn";
}

export function startSentenceTriggers() {
  try {
    world.afterEvents.playerSpawn.subscribe((event) => {
      primeInventory(event.player);
      lastHunger.set(event.player.id, readHunger(event.player));
      lastOnFire.set(event.player.id, isOnFire(event.player));
      if (event.initialSpawn) fire(event.player, "join");
      else fire(event.player, "respawn");
    });
  } catch (e) { console.warn("[Sentences] playerSpawn unavailable: " + e); }

  try {
    world.afterEvents.playerLeave.subscribe((event) => {
      knownItems.delete(event.playerId);
      lastHunger.delete(event.playerId);
      lastOnFire.delete(event.playerId);
    });
  } catch (e) { console.warn("[Sentences] playerLeave unavailable: " + e); }

  try {
    world.afterEvents.playerInteractWithEntity.subscribe((event) => {
      try {
        const stack = event.beforeItemStack || event.itemStack;
        const itemId = stack ? stack.typeId : undefined;
        fire(event.player, "interact", event.target.typeId, itemId);
      } catch (e) {}
    });
  } catch (e) { console.warn("[Sentences] playerInteractWithEntity unavailable: " + e); }

  try {
    world.afterEvents.playerInteractWithBlock.subscribe((event) => {
      try {
        const stack = event.beforeItemStack || event.itemStack;
        const itemId = stack ? stack.typeId : undefined;
        fire(event.player, "interactBlock", event.block.typeId, itemId);
      } catch (e) {}
    });
  } catch (e) { console.warn("[Sentences] playerInteractWithBlock unavailable: " + e); }

  try {
    world.afterEvents.entityItemPickup.subscribe((event) => {
      const player = event.entity;
      if (!player || player.typeId !== "minecraft:player") return;
      const picked = normalizePickupItems(event.items);
      for (let i = 0; i < picked.length; i++) {
        const item = picked[i];
        noteItem(player, item.typeId);
        if (fire(player, "pickup", item.typeId)) return;
      }
    });
  } catch (e) { console.warn("[Sentences] entityItemPickup unavailable: " + e); }

  try {
    world.afterEvents.entityDie.subscribe((event) => {
      try {
        const dead = event.deadEntity;
        const damageSource = event.damageSource;

        if (dead && dead.typeId === "minecraft:player") {
          const cause = damageSource ? damageSource.cause : undefined;
          fire(dead, "death", undefined, undefined, { cause });
        }

        let killer = damageSource ? damageSource.damagingEntity : undefined;
        if (!killer || killer.typeId !== "minecraft:player") {
          const projectile = damageSource ? damageSource.damagingProjectile : undefined;
          if (projectile) {
            try {
              const projectileComponent = projectile.getComponent("minecraft:projectile");
              if (projectileComponent && projectileComponent.owner) killer = projectileComponent.owner;
            } catch (e) {}
          }
        }
        if (!dead || !killer || killer.typeId !== "minecraft:player") return;
        fire(killer, "kill", dead.typeId);
      } catch (e) {}
    });
  } catch (e) { console.warn("[Sentences] entityDie unavailable: " + e); }

  try {
    world.afterEvents.entityHealthChanged.subscribe((event) => {
      try {
        const entity = event.entity;
        if (!entity || entity.typeId !== "minecraft:player") return;
        if (event.newValue >= event.oldValue || event.newValue <= 0) return;
        fire(entity, "lowHealth", undefined, undefined, { value: event.newValue });
      } catch (e) {}
    });
  } catch (e) { console.warn("[Sentences] entityHealthChanged unavailable: " + e); }

  try {
    world.afterEvents.playerBreakBlock.subscribe((event) => {
      try {
        const before = event.itemStackBeforeBreak;
        const after = event.itemStackAfterBreak;
        const brokenId = event.brokenBlockPermutation ? event.brokenBlockPermutation.type.id : undefined;

        if (brokenId && fire(event.player, "break", brokenId, before ? before.typeId : undefined)) return;

        if (before && !after) {
          fire(event.player, "toolBreak", undefined, undefined, { itemId: before.typeId });
        }
      } catch (e) {}
    });
  } catch (e) { console.warn("[Sentences] playerBreakBlock unavailable: " + e); }

  try {
    world.afterEvents.playerPlaceBlock.subscribe((event) => {
      try {
        fire(event.player, "place", event.block.typeId);
      } catch (e) {}
    });
  } catch (e) { console.warn("[Sentences] playerPlaceBlock unavailable: " + e); }

  try {
    world.afterEvents.weatherChange.subscribe((event) => {
      try {
        for (const player of world.getAllPlayers()) {
          try {
            if (event.dimension && player.dimension.id !== event.dimension) continue;
            fire(player, "weather", undefined, undefined, { weather: event.newWeather });
          } catch (e) {}
        }
      } catch (e) {}
    });
  } catch (e) { console.warn("[Sentences] weatherChange unavailable: " + e); }

  // Inventory changes fire immediately. The interval below is a slow fallback.
  try {
    world.afterEvents.playerInventoryItemChange.subscribe((event) => {
      try {
        const player = event.player;
        const item = event.itemStack;
        if (!player || !item) return;
        const known = knownItems.get(player.id);
        if (!known) return;
        const id = item.typeId;
        if (known.has(id)) return;
        known.add(id);
        fire(player, "pickup", id);
      } catch (e) {}
    });
  } catch (e) { console.warn("[Sentences] playerInventoryItemChange unavailable: " + e); }

  // Crafting, trading, and container transfers do not emit entityItemPickup.
  system.runInterval(() => {
    let players;
    try { players = world.getAllPlayers(); } catch (e) { return; }
    for (const player of players) {
      try { scanInventory(player); } catch (e) {}
    }
  }, INVENTORY_SCAN_INTERVAL);

  system.runInterval(() => {
    let players;
    try { players = world.getAllPlayers(); } catch (e) { return; }
    for (const player of players) {
      try { scanHunger(player); } catch (e) {}
    }
  }, HUNGER_SCAN_INTERVAL);

  system.runInterval(() => {
    let players;
    try { players = world.getAllPlayers(); } catch (e) { return; }

    let phase = lastTimePhase;
    try {
      phase = timePhase(world.getTimeOfDay());
    } catch (e) {}

    if (lastTimePhase === null) {
      lastTimePhase = phase;
    } else if (phase !== lastTimePhase) {
      lastTimePhase = phase;
      for (const player of players) {
        try { fire(player, "time", undefined, undefined, { phase }); } catch (e) {}
      }
    }

    for (const player of players) {
      try { scanOnFire(player); } catch (e) {}
    }
  }, ENVIRONMENT_SCAN_INTERVAL);
}
