// quizRewards.js - Reward pools for completed review sessions.
// Pure module, so Node tests can load it without @minecraft/server.

export const REWARD_AMOUNT = 5;

export const REWARD_TYPES = Object.freeze([
  Object.freeze({
    id: "food",
    label: "食物",
    button: "食物 x5",
    items: Object.freeze([
      "minecraft:cooked_beef",
      "minecraft:cooked_porkchop",
      "minecraft:cooked_chicken",
      "minecraft:bread",
      "minecraft:apple",
      "minecraft:carrot",
      "minecraft:baked_potato",
      "minecraft:pumpkin_pie",
    ]),
  }),
  Object.freeze({
    id: "rare_mineral",
    label: "稀有矿物",
    button: "稀有矿物 x5",
    items: Object.freeze([
      "minecraft:diamond",
      "minecraft:emerald",
      "minecraft:gold_ingot",
      "minecraft:iron_ingot",
      "minecraft:lapis_lazuli",
      "minecraft:amethyst_shard",
      "minecraft:quartz",
    ]),
  }),
  Object.freeze({
    id: "fuel",
    label: "燃料",
    button: "燃料 x5",
    items: Object.freeze([
      "minecraft:coal",
      "minecraft:charcoal",
      "minecraft:blaze_rod",
      "minecraft:dried_kelp_block",
    ]),
  }),
]);

export const REWARD_ITEM_NAMES = Object.freeze({
  "minecraft:cooked_beef": "熟牛排",
  "minecraft:cooked_porkchop": "熟猪排",
  "minecraft:cooked_chicken": "熟鸡肉",
  "minecraft:bread": "面包",
  "minecraft:apple": "苹果",
  "minecraft:carrot": "胡萝卜",
  "minecraft:baked_potato": "烤土豆",
  "minecraft:pumpkin_pie": "南瓜派",
  "minecraft:diamond": "钻石",
  "minecraft:emerald": "绿宝石",
  "minecraft:gold_ingot": "金锭",
  "minecraft:iron_ingot": "铁锭",
  "minecraft:lapis_lazuli": "青金石",
  "minecraft:amethyst_shard": "紫水晶碎片",
  "minecraft:quartz": "石英",
  "minecraft:coal": "煤炭",
  "minecraft:charcoal": "木炭",
  "minecraft:blaze_rod": "烈焰棒",
  "minecraft:dried_kelp_block": "干海带块",
});

export function findRewardType(typeId) {
  return REWARD_TYPES.find((type) => type.id === typeId) || null;
}

/**
 * Pick one item from a reward pool.
 * Returns { typeId, label, itemId, amount } or null for an unknown type.
 */
export function pickReward(typeId, rng, amount) {
  const type = findRewardType(typeId);
  if (!type) return null;

  const roll = typeof rng === "function" ? rng() : Math.random();
  const index = Math.min(
    type.items.length - 1,
    Math.max(0, Math.floor(Number(roll) * type.items.length))
  );

  return {
    typeId: type.id,
    label: type.label,
    itemId: type.items[index],
    amount: Number.isFinite(amount) && amount > 0 ? Math.floor(amount) : REWARD_AMOUNT,
  };
}
