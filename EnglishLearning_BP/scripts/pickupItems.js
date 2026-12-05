// pickupItems.js - Normalize the item pickup event payload.
// Pure module. No @minecraft/server imports, so Node tests can load it.

/**
 * Normalize the pickup event payload into a plain array.
 *
 * Bedrock may pass a plain array, a native array-like object that has a
 * numeric length but no Symbol.iterator, or a single item stack. Do not use
 * for...of on the payload: the native array-like is not iterable.
 */
export function normalizePickupItems(items) {
  if (!items) return [];

  const length = typeof items.length === "number" ? items.length : 0;
  if (length <= 0) {
    return typeof items.typeId === "string" ? [items] : [];
  }

  const list = [];
  for (let i = 0; i < length; i++) {
    const entry = items[i];
    if (entry) list.push(entry);
  }
  return list;
}
