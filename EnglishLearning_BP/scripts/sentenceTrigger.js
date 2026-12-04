// sentenceTrigger.js - Event triggers for situational sentences
import { world, system } from "@minecraft/server";
import { allSituations } from "./sentenceData.js";
import { showSituation } from "./sentenceCore.js";

const INVENTORY_SCAN_INTERVAL = 20;
const knownItems = new Map(); // playerId -> Set<typeId>

function matchesTarget(target, id) {
  if (target === undefined) return true;
  if (Array.isArray(target)) return target.includes(id);
  return target === id;
}

/** Show the first matching situation. Returns true when one is shown. */
function fire(player, trigger, targetId, itemId) {
  if (!player || player.typeId !== "minecraft:player") return false;

  for (const situation of allSituations) {
    if (situation.trigger !== trigger) continue;
    if (!matchesTarget(situation.target, targetId)) continue;
    if (situation.item && situation.item !== itemId) continue;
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

export function startSentenceTriggers() {
  try {
    world.afterEvents.playerSpawn.subscribe((event) => {
      primeInventory(event.player);
      if (event.initialSpawn) fire(event.player, "join");
    });
  } catch (e) { console.warn("[Sentences] playerSpawn unavailable: " + e); }

  try {
    world.afterEvents.playerLeave.subscribe((event) => {
      knownItems.delete(event.playerId);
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
      for (const item of event.items || []) {
        noteItem(player, item.typeId);
        if (fire(player, "pickup", item.typeId)) return;
      }
    });
  } catch (e) { console.warn("[Sentences] entityItemPickup unavailable: " + e); }

  try {
    world.afterEvents.entityDie.subscribe((event) => {
      const dead = event.deadEntity;
      const damageSource = event.damageSource;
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
    });
  } catch (e) { console.warn("[Sentences] entityDie unavailable: " + e); }

  try {
    world.afterEvents.playerPlaceBlock.subscribe((event) => {
      try {
        fire(event.player, "place", event.block.typeId);
      } catch (e) {}
    });
  } catch (e) { console.warn("[Sentences] playerPlaceBlock unavailable: " + e); }

  // Crafting, trading, and container transfers do not emit entityItemPickup.
  system.runInterval(() => {
    let players;
    try { players = world.getAllPlayers(); } catch (e) { return; }
    for (const player of players) {
      try { scanInventory(player); } catch (e) {}
    }
  }, INVENTORY_SCAN_INTERVAL);
}
