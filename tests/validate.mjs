// tests/validate.mjs - Static validation for the English Learning addon.
// Run with: npm test
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MinecraftBlockTypes, MinecraftEntityTypes, MinecraftItemTypes } from "@minecraft/vanilla-data";
import { levels, entityMap, blockMap, itemMap } from "../EnglishLearning_BP/scripts/vocab/index.js";
import { phrasesByLevel } from "../EnglishLearning_BP/scripts/phraseData.js";
import { getPhraseProgressKey } from "../EnglishLearning_BP/scripts/phraseKeys.js";
import { allSituations, getSituationCount } from "../EnglishLearning_BP/scripts/sentenceData.js";
import { getSentenceAudioKey } from "../EnglishLearning_BP/scripts/sentenceAudio.js";
import { sentenceDurations } from "../EnglishLearning_BP/scripts/sentenceDurations.js";
import { getAudioKey } from "../EnglishLearning_BP/scripts/audioKeys.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BP = path.join(ROOT, "EnglishLearning_BP");
const RP = path.join(ROOT, "EnglishLearning_RP");
const PKG = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
const TARGET_ENGINE = [1, 26, 60];

const failures = [];
function fail(section, message) {
  failures.push(`[${section}] ${message}`);
}
function readJson(rel) {
  const p = path.join(ROOT, rel);
  try {
    return JSON.parse(fs.readFileSync(p, "utf8"));
  } catch (e) {
    fail("json", `${rel}: ${e.message}`);
    return null;
  }
}

// ---------------------------------------------------------------- manifests
const bpManifest = readJson("EnglishLearning_BP/manifest.json");
const rpManifest = readJson("EnglishLearning_RP/manifest.json");

function sameVersion(a, b) {
  return Array.isArray(a) && a.length === b.length && a.every((v, i) => v === b[i]);
}

if (bpManifest) {
  const v = PKG.version.split(".").map(Number);
  if (!sameVersion(bpManifest.header.version, v)) {
    fail("manifest", `BP header.version ${JSON.stringify(bpManifest.header.version)} != package.json ${PKG.version}`);
  }
  if (!sameVersion(bpManifest.modules[0].version, v)) {
    fail("manifest", `BP module version != ${PKG.version}`);
  }
  if (!sameVersion(bpManifest.header.min_engine_version, TARGET_ENGINE)) {
    fail("manifest", `BP min_engine_version != ${TARGET_ENGINE.join(".")}`);
  }
  const dep = bpManifest.dependencies.find((d) => d.module_name === "@minecraft/server");
  if (!dep) fail("manifest", "BP is missing the @minecraft/server dependency");
  else if (dep.version !== PKG.devDependencies["@minecraft/server"]) {
    fail("manifest", `BP @minecraft/server ${dep.version} != package.json ${PKG.devDependencies["@minecraft/server"]}`);
  }
  const uiDep = bpManifest.dependencies.find((d) => d.module_name === "@minecraft/server-ui");
  if (!uiDep) fail("manifest", "BP is missing the @minecraft/server-ui dependency");
  else if (uiDep.version !== PKG.devDependencies["@minecraft/server-ui"]) {
    fail("manifest", `BP @minecraft/server-ui ${uiDep.version} != package.json ${PKG.devDependencies["@minecraft/server-ui"]}`);
  }
}

if (rpManifest && bpManifest) {
  const v = PKG.version.split(".").map(Number);
  if (!sameVersion(rpManifest.header.version, v)) fail("manifest", `RP header.version != ${PKG.version}`);
  if (!sameVersion(rpManifest.modules[0].version, v)) fail("manifest", `RP module version != ${PKG.version}`);
  if (!sameVersion(rpManifest.header.min_engine_version, TARGET_ENGINE)) {
    fail("manifest", `RP min_engine_version != ${TARGET_ENGINE.join(".")}`);
  }
  const dep = bpManifest.dependencies.find((d) => d.uuid === rpManifest.header.uuid);
  if (!dep) fail("manifest", "BP does not depend on the RP uuid");
}

// ---------------------------------------------------------------- docs version
const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
if (!readme.includes(`Version-${PKG.version}-`)) fail("docs", `README version badge is not ${PKG.version}`);
const changelog = fs.readFileSync(path.join(ROOT, "CHANGELOG.md"), "utf8");
const topEntry = changelog.match(/^## v?([0-9]+\.[0-9]+\.[0-9]+)/m);
if (!topEntry || topEntry[1] !== PKG.version) {
  fail("docs", `CHANGELOG top entry ${topEntry ? topEntry[1] : "missing"} != ${PKG.version}`);
}
if (rpManifest && !readme.includes(rpManifest.header.uuid)) {
  fail("docs", "README does not list the resource pack uuid");
}
const activationVersion = `[${PKG.version.split(".").join(", ")}]`;
if (!readme.includes(activationVersion)) {
  fail("docs", `README activation example does not use version ${activationVersion}`);
}
if (/Enable \*\*Beta APIs\*\*/i.test(readme)) {
  fail("docs", "README still asks users to enable Beta APIs");
}
if (readme.includes("EnglishLearning_BP/config.js")) {
  fail("docs", "README points to the removed config.js path");
}
if (readme.includes("/eng:album")) {
  fail("docs", "README documents the removed /eng:album command");
}

// ---------------------------------------------------------------- vocabulary
const blocks = new Set(Object.values(MinecraftBlockTypes));
const entities = new Set(Object.values(MinecraftEntityTypes));
const items = new Set(Object.values(MinecraftItemTypes));
const validPool = { blocks, entities, items };

const words = [];
for (let i = 0; i < levels.length; i++) {
  const level = i + 1;
  for (const category of ["entities", "blocks", "items"]) {
    for (const entry of levels[i][category] || []) {
      words.push({ ...entry, category, level });
    }
  }
}

const seenIds = new Map();
const seenAliases = new Map();
const allIds = new Set();
const seenWords = new Map();
for (const word of words) {
  const idKey = `${word.category}:${word.id}`;
  if (seenIds.has(idKey)) fail("vocab", `duplicate ${word.category} id ${word.id}`);
  seenIds.set(idKey, word);
  allIds.add(word.id);

  const pool = validPool[word.category];
  if (!pool.has(word.id)) fail("vocab", `${word.id} is not a valid ${word.category} id in the target engine`);

  for (const alias of word.aliases || []) {
    if (!pool.has(alias)) fail("vocab", `${word.id} alias ${alias} is not a valid ${word.category} id`);
    const aliasKey = `${word.category}:${alias}`;
    if (seenIds.has(aliasKey) || seenAliases.has(aliasKey)) fail("vocab", `${word.id} alias ${alias} collides with another entry`);
    seenAliases.set(aliasKey, word);
  }

  const key = `${word.en}|${word.cn}`;
  if (seenWords.has(key)) fail("vocab", `duplicate word "${word.en} / ${word.cn}" (${seenWords.get(key)} and ${word.id})`);
  seenWords.set(key, word.id);
}

const lookupMaps = { entities: entityMap, blocks: blockMap, items: itemMap };
for (const word of words) {
  const map = lookupMaps[word.category];
  if (map.get(word.id)?.id !== word.id) {
    fail("vocab", `${word.id} is missing from the ${word.category} lookup map`);
  }
  for (const alias of word.aliases || []) {
    if (map.get(alias)?.id !== word.id) {
      fail("vocab", `${word.id} alias ${alias} is not registered in the ${word.category} lookup map`);
    }
  }
}

// ---------------------------------------------------------------- phrases
const phraseEntries = [];
for (const key of Object.keys(phrasesByLevel)) {
  for (const phrase of phrasesByLevel[key]) phraseEntries.push(phrase);
}
const seenPhraseText = new Set();
const seenPhraseKey = new Set();
for (const phrase of phraseEntries) {
  if (seenPhraseText.has(phrase.en)) fail("phrases", `duplicate phrase "${phrase.en}"`);
  seenPhraseText.add(phrase.en);

  const progressKey = getPhraseProgressKey(phrase);
  if (seenPhraseKey.has(progressKey)) fail("phrases", `duplicate phrase progress key ${progressKey}`);
  seenPhraseKey.add(progressKey);

  if (phrase.requires && !allIds.has(phrase.requires)) {
    fail("phrases", `"${phrase.en}" requires unknown word ${phrase.requires}`);
  }
  if (phrase.trigger === "kill" && !entities.has(phrase.entity)) {
    fail("phrases", `"${phrase.en}" kill target ${phrase.entity} is not a valid entity id`);
  }
  if (phrase.trigger === "break" || phrase.trigger === "place") {
    if (!blocks.has(phrase.block)) fail("phrases", `"${phrase.en}" block target ${phrase.block} is not a valid block id`);
  }
  if (phrase.trigger === "food" && !items.has(phrase.item) && !blocks.has(phrase.item)) {
    fail("phrases", `"${phrase.en}" item target ${phrase.item} is not a valid item id`);
  }
}

// ---------------------------------------------------------------- sentences
const validTriggers = new Set([
  "join", "interact", "interactBlock", "pickup", "kill", "place", "break",
  "death", "respawn", "lowHealth", "hunger", "toolBreak", "time", "weather", "onFire",
]);
const validCauses = new Set([
  "anvil", "blockExplosion", "campfire", "charging", "contact", "drowning",
  "entityAttack", "entityExplosion", "fall", "fallingBlock", "fire", "fireTick",
  "fireworks", "flyIntoWall", "freezing", "lava", "lightning", "maceSmash",
  "magic", "magma", "none", "override", "piston", "projectile", "ramAttack",
  "selfDestruct", "sonicBoom", "soulCampfire", "stalactite", "stalagmite",
  "starve", "suffocation", "temperature", "thorns", "void", "wither",
]);
const validTimePhases = new Set(["night", "dawn", "midnight"]);
const validWeather = new Set(["Clear", "Rain", "Thunder"]);
const situationIds = new Set();
const situationLines = new Set();
for (const situation of allSituations) {
  if (situationIds.has(situation.id)) fail("sentences", `duplicate situation id ${situation.id}`);
  situationIds.add(situation.id);

  if (!Number.isInteger(situation.level) || situation.level < 1 || situation.level > 5) {
    fail("sentences", `${situation.id} has invalid level ${situation.level}`);
  }
  if (!validTriggers.has(situation.trigger)) {
    fail("sentences", `${situation.id} has invalid trigger ${situation.trigger}`);
  }

  const targets = situation.target === undefined ? [] : (Array.isArray(situation.target) ? situation.target : [situation.target]);
  let targetPool = null;
  if (situation.trigger === "interact" || situation.trigger === "kill") targetPool = entities;
  else if (situation.trigger === "interactBlock" || situation.trigger === "place" || situation.trigger === "break") targetPool = blocks;
  else if (situation.trigger === "pickup") targetPool = items;
  for (const target of targets) {
    if (!targetPool) fail("sentences", `${situation.id} has a target but trigger ${situation.trigger} takes none`);
    else if (!targetPool.has(target)) fail("sentences", `${situation.id} target ${target} is not a valid id`);
    if (target === "minecraft:villager") {
      fail("sentences", `${situation.id} uses the legacy villager id; use minecraft:villager_v2`);
    }
  }
  if (situation.time !== undefined && !validTimePhases.has(situation.time)) {
    fail("sentences", `${situation.id} has unsupported time ${situation.time}`);
  }
  if (situation.weather !== undefined && !validWeather.has(situation.weather)) {
    fail("sentences", `${situation.id} has unsupported weather ${situation.weather}`);
  }
  if (situation.weather !== undefined && situation.trigger !== "weather") {
    fail("sentences", `${situation.id} has weather on trigger ${situation.trigger}`);
  }
  if (situation.cause !== undefined) {
    if (situation.trigger !== "death") fail("sentences", `${situation.id} has cause on trigger ${situation.trigger}`);
    for (const cause of (Array.isArray(situation.cause) ? situation.cause : [situation.cause])) {
      if (!validCauses.has(cause)) fail("sentences", `${situation.id} has invalid cause ${cause}`);
    }
  }
  if (situation.threshold !== undefined) {
    if (situation.trigger !== "lowHealth" && situation.trigger !== "hunger") {
      fail("sentences", `${situation.id} has threshold on trigger ${situation.trigger}`);
    }
    if (!Number.isFinite(situation.threshold)) {
      fail("sentences", `${situation.id} has invalid threshold ${situation.threshold}`);
    }
  }
  if (situation.trigger === "time" && situation.time === undefined) {
    fail("sentences", `${situation.id} time trigger has no phase`);
  }
  if (situation.trigger === "weather" && situation.weather === undefined) {
    fail("sentences", `${situation.id} weather trigger has no weather`);
  }
  if (situation.trigger === "lowHealth" && situation.threshold === undefined) {
    fail("sentences", `${situation.id} lowHealth trigger has no threshold`);
  }
  if (situation.cooldown !== undefined && (!Number.isInteger(situation.cooldown) || situation.cooldown <= 0)) {
    fail("sentences", `${situation.id} has invalid cooldown ${situation.cooldown}`);
  }
  if (situation.item && !items.has(situation.item)) {
    fail("sentences", `${situation.id} item ${situation.item} is not a valid item id`);
  }

  for (const requiresId of situation.requires || []) {
    if (!allIds.has(requiresId)) fail("sentences", `${situation.id} requires unknown word ${requiresId}`);
  }

  if (!Array.isArray(situation.lines) || situation.lines.length === 0) {
    fail("sentences", `${situation.id} has no lines`);
    continue;
  }
  for (const line of situation.lines) {
    if (!["Narrator", "You", "Villager"].includes(line.speaker)) {
      fail("sentences", `${situation.id} has invalid speaker ${line.speaker}`);
    }
    if (!line.en || !line.cn) fail("sentences", `${situation.id} has a line without en/cn`);
    if (line.cnTts !== undefined && typeof line.cnTts !== "string") {
      fail("sentences", `${situation.id} has a non-string cnTts`);
    }
    const key = `${line.speaker}|${line.en}`;
    if (situationLines.has(key)) fail("sentences", `duplicate line "${line.en}"`);
    situationLines.add(key);
  }
  situation.lines.forEach((line, index) => {
    const duration = sentenceDurations[situation.id + "." + index];
    if (!duration || typeof duration.en !== "number" || typeof duration.cn !== "number") {
      fail("sentences", `${situation.id} line ${index} has no audio duration entry`);
    }
  });
}

// ---------------------------------------------------------------- audio
const soundDefs = readJson("EnglishLearning_RP/sounds/sound_definitions.json")?.sound_definitions || {};

function phraseSlug(en) {
  return "phrase." + en.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/_+$/, "");
}
function checkSound(section, soundId) {
  const def = soundDefs[soundId];
  if (!def) {
    fail(section, `missing sound definition ${soundId}`);
    return;
  }
  for (const sound of def.sounds || []) {
    const name = typeof sound === "string" ? sound : sound.name;
    if (!fs.existsSync(path.join(RP, name + ".ogg"))) {
      fail(section, `sound ${soundId} points to missing file ${name}.ogg`);
    }
  }
}

const usedSounds = new Set();
for (const word of words) {
  for (const suffix of ["_en", "_cn"]) {
    const id = `eng.${getAudioKey(word.id, word.category)}${suffix}`;
    usedSounds.add(id);
    checkSound("audio", id);
  }
}
for (const phrase of phraseEntries) {
  for (const suffix of ["_en", "_cn"]) {
    const id = `eng.${phraseSlug(phrase.en)}${suffix}`;
    usedSounds.add(id);
    checkSound("audio", id);
  }
}
for (const situation of allSituations) {
  situation.lines.forEach((line, index) => {
    for (const lang of ["en", "cn"]) {
      const id = `eng.${getSentenceAudioKey(situation.id, index, lang)}`;
      usedSounds.add(id);
      checkSound("audio", id);
    }
  });
}
for (const id of Object.keys(soundDefs)) {
  if (!usedSounds.has(id)) fail("audio", `unused sound definition ${id}`);
}

// ---------------------------------------------------------------- script API
const serverTypes = fs.readFileSync(path.join(ROOT, "node_modules/@minecraft/server/index.d.ts"), "utf8");
function classMembers(name) {
  const start = serverTypes.indexOf(`export class ${name} {`);
  if (start === -1) return null;
  const body = serverTypes.slice(start);
  const end = body.indexOf("\n}");
  return new Set([...body.slice(0, end).matchAll(/readonly (\w+):/g)].map((m) => m[1]));
}
const eventClasses = {
  "world.afterEvents": classMembers("WorldAfterEvents"),
  "world.beforeEvents": classMembers("WorldBeforeEvents"),
  "system.afterEvents": classMembers("SystemAfterEvents"),
  "system.beforeEvents": classMembers("SystemBeforeEvents"),
};

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const p = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(p) : [p];
  });
}

for (const file of walk(path.join(BP, "scripts")).filter((f) => f.endsWith(".js"))) {
  const source = fs.readFileSync(file, "utf8");
  for (const m of source.matchAll(/\b(world|system)\.(afterEvents|beforeEvents)\.(\w+)/g)) {
    const key = `${m[1]}.${m[2]}`;
    const members = eventClasses[key];
    if (members && !members.has(m[3])) {
      fail("api", `${path.relative(ROOT, file)} uses ${key}.${m[3]}, which does not exist in @minecraft/server ${PKG.devDependencies["@minecraft/server"]}`);
    }
  }
}

// ---------------------------------------------------------------- commands
const commandSource = fs.readFileSync(path.join(BP, "scripts/commands.js"), "utf8");
const mainSource = fs.readFileSync(path.join(BP, "scripts/main.js"), "utf8");
if (fs.existsSync(path.join(BP, "scripts", "quest.js"))) {
  fail("quest", "quest.js still exists");
}
if (mainSource.includes("startQuestSystem")) {
  fail("quest", "main.js still starts the quest system");
}
const registeredCommands = new Set(
  [...commandSource.matchAll(/name:\s*"(eng:[a-z_]+)"/g)].map((m) => m[1])
);
const expectedCommands = ["eng:words", "eng:sentences", "eng:quiz", "eng:book", "eng:review", "eng:progress", "eng:commands"];
for (const name of expectedCommands) {
  if (!registeredCommands.has(name)) fail("commands", `custom command ${name} is not registered`);
}
for (const name of registeredCommands) {
  if (!expectedCommands.includes(name)) fail("commands", `unexpected custom command ${name}`);
  if (!readme.includes(`/${name}`)) fail("docs", `README does not document /${name}`);
}
if (!mainSource.includes("registerCommands(")) {
  fail("commands", "main.js does not call registerCommands()");
}
if (!commandSource.includes("CustomCommandParamType.String")) {
  fail("commands", "eng:progress does not accept a player name string");
}

const progressSource = fs.readFileSync(path.join(BP, "scripts/progress.js"), "utf8");
for (const fn of ["getProgressById", "findPlayerRecord", "rememberPlayer", "markPlayerOffline"]) {
  if (!progressSource.includes(`export function ${fn}`)) {
    fail("commands", `progress.js is missing ${fn}()`);
  }
}
if (!progressSource.includes("eng_player_index")) {
  fail("commands", "progress.js does not persist the player name index");
}
if (!mainSource.includes("rememberPlayer(") || !mainSource.includes("playerLeave")) {
  fail("commands", "main.js does not keep the offline player index up to date");
}
if (!/offline|离线/i.test(readme)) {
  fail("docs", "README does not document offline progress lookup");
}

// ---------------------------------------------------------------- report
if (failures.length) {
  console.error(`Validation failed with ${failures.length} problem(s):\n`);
  for (const failure of failures) console.error("  " + failure);
  process.exit(1);
}

const counts = levels.map((level, i) => `Lv${i + 1}=${level.entities.length + level.blocks.length + (level.items || []).length}`);
console.log(`Validation passed: ${words.length} words (${counts.join(", ")}), ${phraseEntries.length} phrases, ${getSituationCount()} situations, ${Object.keys(soundDefs).length} sounds.`);
