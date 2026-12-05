// quizBook.js - Quiz book identity helpers.
// Pure module, so Node tests can load it without @minecraft/server.

export const QUIZ_BOOK_TYPE = "eng:quiz_book";
export const QUIZ_BOOK_NAME = "§a英语复习书";
export const QUIZ_BOOK_LORE = Object.freeze([
  "§7右键开始复习",
  "§7Right-click to review",
]);

/**
 * True only for the addon's custom quiz book item.
 */
export function isQuizBookItem(itemStack) {
  if (!itemStack) return false;
  return itemStack.typeId === QUIZ_BOOK_TYPE;
}
