// learnCard.js - Identity of the single learning card.
// Pure module, so Node tests can load it without @minecraft/server.

export const LEARN_CARD_TYPE = "eng:phonics_card";
export const LEARN_CARD_NAME = "§b英语学习万能卡";
export const LEARN_CARD_LORE = Object.freeze([
  "§7右键打开学习菜单",
  "§7Right-click to open the menu",
]);

/** The retired review book item. Kept registered so old items still load. */
export const LEGACY_BOOK_TYPE = "eng:quiz_book";

/** Name tags of items that the card replaces. */
export const LEGACY_ITEM_NAMES = Object.freeze([
  "§a英语复习书",
  "§b自然拼读卡",
]);

/** True only for the learning card item. */
export function isLearnCardItem(itemStack) {
  if (!itemStack) return false;
  return itemStack.typeId === LEARN_CARD_TYPE;
}

/** True for the old review book and the old written-book versions. */
export function isLegacyLearningItem(itemStack) {
  if (!itemStack) return false;
  if (itemStack.typeId === LEGACY_BOOK_TYPE) return true;
  if (itemStack.typeId !== "minecraft:written_book") return false;
  return LEGACY_ITEM_NAMES.includes(String(itemStack.nameTag || ""));
}

/** True when a card item still carries an old name or description. */
export function needsCardRefresh(itemStack) {
  if (!isLearnCardItem(itemStack)) return false;
  if (String(itemStack.nameTag || "") !== LEARN_CARD_NAME) return true;
  const lore = itemStack.getLore ? itemStack.getLore() : [];
  if (!lore || lore.length !== LEARN_CARD_LORE.length) return true;
  for (let i = 0; i < lore.length; i++) {
    if (String(lore[i]) !== LEARN_CARD_LORE[i]) return true;
  }
  return false;
}
