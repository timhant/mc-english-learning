// stage.js - Age-based content stages.
// Pure module. No @minecraft/server imports, so Node tests can load it.

/** 0 = follow the world config. 1 = nouns. 2 = nouns + phrases. 3 = all. */
export const STAGE_FOLLOW_CONFIG = 0;
export const STAGE_NOUNS = 1;
export const STAGE_PHRASES = 2;
export const STAGE_SENTENCES = 3;

export const STAGE_LABELS = Object.freeze({
  0: "跟随配置",
  1: "名词",
  2: "名词 + 短语",
  3: "全部内容",
});

export const STAGE_DESCRIPTIONS = Object.freeze({
  1: "只触发单词，不触发短语和情景对白。",
  2: "触发单词和短语，不触发情景对白。",
  3: "触发单词、短语和情景对白。",
});

/**
 * Map a child age to the matching stage.
 * 0 means disabled. Ages below 5 use the noun stage.
 */
export function stageFromAge(age) {
  const value = Number(age);
  if (!Number.isFinite(value) || value <= 0) return STAGE_FOLLOW_CONFIG;
  if (value < 8) return STAGE_NOUNS;
  if (value < 11) return STAGE_PHRASES;
  return STAGE_SENTENCES;
}

/** Resolve a stored stage against the world default. Invalid values fall back to all. */
export function effectiveStage(stage, childAge) {
  const stored = Math.floor(Number(stage) || 0);
  if (stored >= STAGE_NOUNS && stored <= STAGE_SENTENCES) return stored;
  return stageFromAge(childAge) || STAGE_SENTENCES;
}

export function stageLabel(stage) {
  return STAGE_LABELS[stage] || STAGE_LABELS[STAGE_SENTENCES];
}

export function stageDescription(stage) {
  return STAGE_DESCRIPTIONS[stage] || STAGE_DESCRIPTIONS[STAGE_SENTENCES];
}

/** Parse a command argument. Returns null for unknown text. */
export function parseStage(text) {
  const value = String(text == null ? "" : text).trim().toLowerCase();
  if (value === "auto" || value === "0" || value === "跟随" || value === "默认") {
    return STAGE_FOLLOW_CONFIG;
  }
  if (
    value === "nouns" ||
    value === "noun" ||
    value === "1" ||
    value === "名词" ||
    value === "单词"
  ) {
    return STAGE_NOUNS;
  }
  if (
    value === "phrases" ||
    value === "phrase" ||
    value === "2" ||
    value === "短语"
  ) {
    return STAGE_PHRASES;
  }
  if (
    value === "all" ||
    value === "3" ||
    value === "全部" ||
    value === "情景"
  ) {
    return STAGE_SENTENCES;
  }
  return null;
}
