// progress.js - Player progress tracking with level system (v2.5: entities + blocks + items)
import { world } from "@minecraft/server";
import { levels, getWordCount, getTotalWordCount } from "./vocab/index.js";
import { CONFIG } from "./config.js";
import { applyStreak } from "./reviewLogic.js";
import { encodeProgress, decodeProgress } from "./progressCodec.js";
import { effectiveStage } from "./stage.js";

const PROP_PREFIX = "eng_v2_";
const NAME_INDEX_PROP = "eng_player_index";
const progressCache = new Map();

function defaultProgress() {
  return {
    level: 1,
    stage: 0,
    unlocked: { level1: [], level2: [], level3: [], level4: [], level5: [] },
    phrases: { level1: [], level2: [], level3: [], level4: [], level5: [] },
    sentences: { level1: [], level2: [], level3: [], level4: [], level5: [] },
    totalWords: 0,
    totalPhrases: 0,
    totalSentences: 0,
    quiz: { streak: 0, best: 0, lastDay: "", total: 0, lastCompletedAt: 0 },
  };
}

function defaultQuiz() {
  return { streak: 0, best: 0, lastDay: "", total: 0, lastCompletedAt: 0 };
}

function normalizeName(name) {
  return String(name == null ? "" : name).trim().toLowerCase();
}

function readNameIndex() {
  try {
    const raw = world.getDynamicProperty(NAME_INDEX_PROP);
    if (typeof raw === "string") {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") return parsed;
    }
  } catch (e) {}
  return {};
}

function writeNameIndex(index) {
  try {
    world.setDynamicProperty(NAME_INDEX_PROP, JSON.stringify(index));
  } catch (e) {}
}

/** Record a player name to id mapping so the progress can be read offline. */
export function rememberPlayer(player) {
  try {
    const index = readNameIndex();
    const key = normalizeName(player.name);
    for (const name of Object.keys(index)) {
      if (index[name] && index[name].id === player.id && name !== key) delete index[name];
    }
    index[key] = { id: player.id, name: player.name, lastSeen: Date.now() };
    writeNameIndex(index);
  } catch (e) {}
}

export function markPlayerOffline(playerName, playerId) {
  try {
    const index = readNameIndex();
    const key = normalizeName(playerName);
    if (index[key] && index[key].id === playerId) {
      index[key].lastSeen = Date.now();
      writeNameIndex(index);
    }
  } catch (e) {}
}

/**
 * Resolve a player name or id to { id, name, lastSeen }.
 * Falls back to scanning stored progress so older data can still be found.
 */
export function findPlayerRecord(query) {
  const raw = String(query == null ? "" : query).trim();
  if (!raw) return null;
  const key = normalizeName(raw);

  const index = readNameIndex();
  if (index[key]) return index[key];
  for (const record of Object.values(index)) {
    if (record && record.id === raw) return record;
  }

  try {
    for (const prop of world.getDynamicPropertyIds()) {
      if (!prop.startsWith(PROP_PREFIX)) continue;
      const stored = world.getDynamicProperty(prop);
      if (typeof stored !== "string") continue;
      const parsed = decodeProgress(stored);
      if (parsed && parsed.name && normalizeName(parsed.name) === key) {
        return {
          id: prop.slice(PROP_PREFIX.length),
          name: parsed.name,
          lastSeen: parsed.lastSeen || 0,
        };
      }
    }
  } catch (e) {}

  return null;
}

export function getProgressById(playerId) {
  const cached = progressCache.get(playerId);
  if (cached) return cached;

  try {
    const raw = world.getDynamicProperty(PROP_PREFIX + playerId);
    const decoded = decodeProgress(raw);
    if (decoded) {
      progressCache.set(playerId, decoded);
      return decoded;
    }
  } catch (e) {}
  const fallback = defaultProgress();
  progressCache.set(playerId, fallback);
  return fallback;
}

/** Drop one cached player, or all players when no id is given. */
export function clearProgressCache(playerId) {
  if (playerId) progressCache.delete(playerId);
  else progressCache.clear();
}

export function getProgress(player) {
  return getProgressById(player.id);
}

function saveProgress(player, progress) {
  try {
    progress.name = player.name;
    progress.lastSeen = Date.now();
    world.setDynamicProperty(PROP_PREFIX + player.id, encodeProgress(progress));
    progressCache.set(player.id, progress);
  } catch (e) {}
}

/**
 * Unlock a word. Returns { isNew, leveledUp, newLevel }
 * category: "entities" | "blocks" | "items" (for display only, all stored per level)
 */
export function unlockWord(player, category, wordId, wordLevel) {
  const progress = getProgress(player);
  const key = "level" + wordLevel;

  if (!progress.unlocked[key]) progress.unlocked[key] = [];
  if (progress.unlocked[key].includes(wordId)) {
    return { isNew: false, leveledUp: false, newLevel: progress.level };
  }

  progress.unlocked[key].push(wordId);
  progress.totalWords++;

  // Check level up
  let leveledUp = false;
  let newLevel = progress.level;

  if (progress.level < CONFIG.maxLevel) {
    const currentLevelKey = "level" + progress.level;
    const currentUnlocked = progress.unlocked[currentLevelKey].length;
    const currentTotal = getWordCount(progress.level);

    if (currentTotal > 0 && currentUnlocked / currentTotal >= CONFIG.unlockThreshold) {
      progress.level++;
      newLevel = progress.level;
      leveledUp = true;
    }
  }

  saveProgress(player, progress);
  return { isNew: true, leveledUp, newLevel };
}

export function getPlayerLevel(player) {
  return getProgress(player).level;
}

/** Resolve the stage for a progress object. 0 follows CONFIG.childAge. */
export function getEffectiveStage(progress) {
  return effectiveStage(progress && progress.stage, CONFIG.childAge);
}

export function getPlayerStage(player) {
  return getEffectiveStage(getProgress(player));
}

/** Set a player's stage. 0 follows the world config. */
export function setPlayerStage(player, stage) {
  const progress = getProgress(player);
  progress.stage = Math.max(0, Math.min(3, Math.floor(Number(stage) || 0)));
  saveProgress(player, progress);
}

/** Set a stage by player id, so offline players can be changed too. */
export function setStageById(playerId, stage) {
  const progress = getProgressById(playerId);
  progress.stage = Math.max(0, Math.min(3, Math.floor(Number(stage) || 0)));
  try {
    world.setDynamicProperty(PROP_PREFIX + playerId, encodeProgress(progress));
    progressCache.set(playerId, progress);
  } catch (e) {}
}

/**
 * Unlock a phrase. Returns true if it was new.
 * phraseId: "phrase:minecraft:zombie" etc.
 */
export function unlockPhrase(player, phraseId, phraseLevel) {
  const progress = getProgress(player);
  const key = "level" + phraseLevel;

  if (!progress.phrases[key]) progress.phrases[key] = [];
  if (progress.phrases[key].includes(phraseId)) {
    return false;
  }

  progress.phrases[key].push(phraseId);
  progress.totalPhrases++;
  saveProgress(player, progress);
  return true;
}

export function getQuizStats(progress) {
  const quiz = progress && progress.quiz ? progress.quiz : {};
  return {
    streak: Math.max(0, Math.floor(quiz.streak || 0)),
    best: Math.max(0, Math.floor(quiz.best || 0)),
    lastDay: typeof quiz.lastDay === "string" ? quiz.lastDay : "",
    total: Math.max(0, Math.floor(quiz.total || 0)),
    lastCompletedAt: Number(quiz.lastCompletedAt) || 0,
  };
}

/**
 * Record a completed quiz. Streak changes only for review sessions.
 */
export function recordQuizCompletion(player, options) {
  const progress = getProgress(player);
  if (!progress.quiz || typeof progress.quiz !== "object") progress.quiz = defaultQuiz();

  const opts = options || {};
  let streakResult = null;

  if (opts.isReview) {
    streakResult = applyStreak(progress.quiz, Date.now());
    progress.quiz.streak = streakResult.streak;
    progress.quiz.best = streakResult.best;
    progress.quiz.lastDay = streakResult.lastDay;
  }

  progress.quiz.total = Math.max(0, Math.floor(progress.quiz.total || 0)) + 1;
  progress.quiz.lastCompletedAt = Date.now();
  saveProgress(player, progress);

  return {
    streak: progress.quiz.streak,
    best: progress.quiz.best,
    isNewDay: streakResult ? streakResult.isNewDay : false,
    total: progress.quiz.total,
  };
}

export function hasSituation(player, situationId) {
  const progress = getProgress(player);
  for (let i = 1; i <= 5; i++) {
    const list = progress.sentences["level" + i] || [];
    if (list.includes(situationId)) return true;
  }
  return false;
}

/** Unlock a situation. Returns true if it was new. */
export function unlockSentence(player, situationId, situationLevel) {
  const progress = getProgress(player);
  const key = "level" + situationLevel;
  if (!progress.sentences[key]) progress.sentences[key] = [];
  if (progress.sentences[key].includes(situationId)) return false;
  progress.sentences[key].push(situationId);
  progress.totalSentences++;
  saveProgress(player, progress);
  return true;
}

export function showAlbum(player) {
  try {
    const dim = player.dimension;
    const sel = '@a[name="' + player.name + '"]';
    const progress = getProgress(player);
    const total = progress.totalWords;
    const max = getTotalWordCount();

    function tell(text) {
      dim.runCommand("tellraw " + sel + " " + JSON.stringify({ rawtext: [{ text: text }] }));
    }

    tell("§e§l📖 English Album (" + total + "/" + max + ") §d Lv." + progress.level + "§r");
    tell("§a───────────────────────§r");

    for (let i = 0; i < levels.length; i++) {
      const lvl = levels[i];
      const num = i + 1;
      const key = "level" + num;
      const unlocked = progress.unlocked[key] || [];
      const wordCount = lvl.entities.length + lvl.blocks.length + (lvl.items ? lvl.items.length : 0);
      const locked = num > progress.level;

      if (locked) {
        tell("§7" + lvl.star + " " + lvl.nameCn + " " + lvl.name + " 🔒§r");
      } else {
        tell("§b" + lvl.star + " " + lvl.nameCn + " " + lvl.name + " (" + unlocked.length + "/" + wordCount + ")§r");
        let line = "";
        const allWords = lvl.entities.concat(lvl.blocks).concat(lvl.items || []);
        for (const w of allWords) {
          line += unlocked.includes(w.id) ? ("§a" + w.en + "✅ ") : "§7??? ";
        }
        tell(line + "§r");
      }
    }

    tell("§a───────────────────────§r");
    tell("§e🏆 Total: " + total + " / " + max + "§r");
  } catch (e) {}
}
