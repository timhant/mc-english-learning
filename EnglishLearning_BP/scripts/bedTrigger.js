// bedTrigger.js - Decide when a bed interaction should start the review quiz.
// Pure module, so Node tests can load it without @minecraft/server.

// Bedrock sleep window starts at dusk and ends at dawn.
export const BED_TIME_START = 12000;
export const BED_TIME_END = 24000;

/**
 * ctx: {
 *   enabled, blockId, dimensionId, isSneaking, hasSession,
 *   due, learned, minLearned, timeOfDay, graceActive
 * }
 */
export function shouldStartBedReview(ctx) {
  if (!ctx) return false;
  return Boolean(
    ctx.enabled !== false &&
      ctx.blockId === "minecraft:bed" &&
      ctx.dimensionId === "minecraft:overworld" &&
      !ctx.isSneaking &&
      !ctx.hasSession &&
      Number(ctx.due) > 0 &&
      Number(ctx.learned) >= Number(ctx.minLearned) &&
      Number(ctx.timeOfDay) >= BED_TIME_START &&
      Number(ctx.timeOfDay) < BED_TIME_END &&
      !ctx.graceActive
  );
}
