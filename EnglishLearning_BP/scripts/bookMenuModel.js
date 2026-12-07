// bookMenuModel.js - Pure view helpers for the learning card menu.
// No @minecraft/server imports, so Node tests can load this file.
// Menu text uses plain words only. The client font has no emoji glyphs.

import {
  STAGE_FOLLOW_CONFIG,
  STAGE_NOUNS,
  STAGE_PHRASES,
  STAGE_SENTENCES,
  stageLabel,
} from "./stage.js";
import { MODE_ADULT, MODE_CHILD } from "./phonicsCodec.js";

/** Number of pages for a list. Always at least one, so empty lists show a page. */
export function pageCount(total, size) {
  const step = Math.max(1, Math.floor(Number(size) || 1));
  const count = Math.max(0, Math.floor(Number(total) || 0));
  return Math.max(1, Math.ceil(count / step));
}

/** Clamp a page index into the valid range. */
export function clampPage(page, totalPages) {
  const last = Math.max(0, Math.floor(Number(totalPages) || 1) - 1);
  const value = Math.floor(Number(page) || 0);
  return Math.max(0, Math.min(last, value));
}

/** Slice one page from a list and report the resolved page state. */
export function pageItems(items, page, size) {
  const list = items || [];
  const totalPages = pageCount(list.length, size);
  const current = clampPage(page, totalPages);
  const start = current * size;
  return {
    items: list.slice(start, start + size),
    page: current,
    totalPages,
    start,
  };
}

/** One word line for the album. Locked words hide the name. */
export function formatWordLine(word, unlocked) {
  if (!word || !unlocked) return "§8???";
  const cn = word.cn == null ? "" : String(word.cn);
  return cn ? "§a" + word.en + " §7" + cn : "§a" + word.en;
}

/** Short first line used as a situation title. */
export function formatSituationTitle(situation, maxLength) {
  const limit = Math.max(8, Math.floor(Number(maxLength) || 34));
  const lines = (situation && situation.lines) || [];
  const text = lines[0] && lines[0].en ? String(lines[0].en) : String((situation && situation.id) || "");
  return text.length > limit ? text.slice(0, limit - 1) + "…" : text;
}

/** Level button label. A locked level shows a word instead of a count. */
export function formatLevelLabel(levelNum, nameCn, unlockedCount, totalCount) {
  const name = nameCn == null || nameCn === "" ? "" : String(nameCn);
  const head = "§f" + levelNum + " 级 §7" + name;
  if (unlockedCount === null || unlockedCount === undefined) return head + " §8未解锁";
  return "§b" + levelNum + " 级 §f" + name + " §7" + unlockedCount + "/" + totalCount;
}

/** Append the current marker to a label. */
export function markCurrent(label, isCurrent) {
  return isCurrent ? label + "（当前）" : label;
}

/** Ordered stage choices with the current one marked. */
export function stageOptions(current) {
  const stages = [STAGE_FOLLOW_CONFIG, STAGE_NOUNS, STAGE_PHRASES, STAGE_SENTENCES];
  return stages.map((stage) => ({
    stage,
    label: markCurrent(stageLabel(stage), stage === current),
  }));
}

/** Ordered phonics mode choices with the current one marked. */
export function modeOptions(current) {
  const modes = [MODE_CHILD, MODE_ADULT];
  return modes.map((mode) => ({
    mode,
    label: markCurrent(mode === MODE_ADULT ? "成人模式" : "儿童模式", mode === current),
    description:
      mode === MODE_ADULT
        ? "显示音标，可以听写单词。"
        : "听音选答案，不显示音标。",
  }));
}
