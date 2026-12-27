#!/usr/bin/env node
// Build a Bedrock .mcaddon from the behavior pack and resource pack.
// The archive contains exactly two top-level folders: EnglishLearning_BP and
// EnglishLearning_RP. Development files are never copied into the package.

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BP = path.join(ROOT, "EnglishLearning_BP");
const RP = path.join(ROOT, "EnglishLearning_RP");
const DIST = path.join(ROOT, "dist");
const STAGING = path.join(DIST, "staging");

const BP_UUID = "a3f1d7e2-8c4b-4f6a-9d2e-1b5c8a3f7e90";
const RP_UUID = "d4e5f6a7-1b2c-3d4e-5f6a-7b8c9d0e1f2a";
const EXPECTED_SOUNDS = 2017;
const EXPECTED_TOP_LEVEL_SCRIPTS = 47;

function fail(message) {
  console.error("FAIL: " + message);
  process.exit(1);
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function assert(condition, message) {
  if (!condition) fail(message);
}

function copy(relative, fromRoot, toRoot) {
  fs.cpSync(path.join(fromRoot, relative), path.join(toRoot, relative), {
    recursive: true,
  });
}

const pkg = readJson(path.join(ROOT, "package.json"));
const bp = readJson(path.join(BP, "manifest.json"));
const rp = readJson(path.join(RP, "manifest.json"));

assert(bp.header.uuid === BP_UUID, "behavior pack UUID changed");
assert(rp.header.uuid === RP_UUID, "resource pack UUID changed");
assert(bp.header.version.join(".") === pkg.version, "BP header version != package.json");
assert(rp.header.version.join(".") === pkg.version, "RP header version != package.json");
assert(bp.modules[0].version.join(".") === pkg.version, "BP module version != package.json");
assert(rp.modules[0].version.join(".") === pkg.version, "RP module version != package.json");

fs.rmSync(STAGING, { recursive: true, force: true });
fs.mkdirSync(STAGING, { recursive: true });

const bpOut = path.join(STAGING, "EnglishLearning_BP");
const rpOut = path.join(STAGING, "EnglishLearning_RP");
fs.mkdirSync(bpOut, { recursive: true });
fs.mkdirSync(rpOut, { recursive: true });

// Whitelist: only files the game needs.
for (const name of ["manifest.json", "pack_icon.png", "items", "scripts"]) {
  copy(name, BP, bpOut);
}
for (const name of ["manifest.json", "pack_icon.png", "sounds", "textures", "texts", "ui"]) {
  copy(name, RP, rpOut);
}

const soundsDir = path.join(rpOut, "sounds", "eng");
const sounds = fs.readdirSync(soundsDir).filter((name) => name.endsWith(".ogg"));
assert(sounds.length === EXPECTED_SOUNDS, "sound count " + sounds.length + " != " + EXPECTED_SOUNDS);

const scriptsDir = path.join(bpOut, "scripts");
const topLevelScripts = fs.readdirSync(scriptsDir).filter((name) => name.endsWith(".js"));
assert(
  topLevelScripts.length === EXPECTED_TOP_LEVEL_SCRIPTS,
  "top-level script count " + topLevelScripts.length + " != " + EXPECTED_TOP_LEVEL_SCRIPTS
);

for (const icon of [path.join(bpOut, "pack_icon.png"), path.join(rpOut, "pack_icon.png")]) {
  assert(fs.existsSync(icon), "missing pack icon: " + path.relative(ROOT, icon));
  assert(fs.statSync(icon).size > 1024, "pack icon is too small: " + path.relative(ROOT, icon));
}

for (const required of [
  "EnglishLearning_BP/manifest.json",
  "EnglishLearning_BP/scripts/main.js",
  "EnglishLearning_BP/items/phonics_card.json",
  "EnglishLearning_RP/manifest.json",
  "EnglishLearning_RP/sounds/sound_definitions.json",
  "EnglishLearning_RP/ui/hud_screen.json",
]) {
  assert(fs.existsSync(path.join(STAGING, required)), "missing required file: " + required);
}

const out = path.join(DIST, "EnglishLearning-v" + pkg.version + ".mcaddon");
fs.rmSync(out, { force: true });
execFileSync("zip", ["-r", "-X", "-9", out, "EnglishLearning_BP", "EnglishLearning_RP"], {
  cwd: STAGING,
  stdio: "inherit",
});

// Inspect the finished archive, not the staging folder.
const entries = execFileSync("unzip", ["-Z1", out], { encoding: "utf8" })
  .split("\n")
  .map((line) => line.trim())
  .filter(Boolean);

for (const forbidden of ["node_modules/", ".git/", "tests/", "docs/", "tools/", "_work/", ".DS_Store"]) {
  assert(
    !entries.some((entry) => entry.includes(forbidden)),
    "archive contains development file: " + forbidden
  );
}
assert(
  !entries.some((entry) => entry.endsWith(".bak")),
  "archive contains a backup file"
);

for (const required of [
  "EnglishLearning_BP/manifest.json",
  "EnglishLearning_BP/pack_icon.png",
  "EnglishLearning_RP/manifest.json",
  "EnglishLearning_RP/pack_icon.png",
]) {
  assert(entries.includes(required), "archive missing: " + required);
}

const archiveSounds = entries.filter((entry) => entry.endsWith(".ogg"));
assert(
  archiveSounds.length === EXPECTED_SOUNDS,
  "archive sound count " + archiveSounds.length + " != " + EXPECTED_SOUNDS
);

const archiveScripts = entries.filter(
  (entry) => /^EnglishLearning_BP\/scripts\/[^/]+\.js$/.test(entry)
);
assert(
  archiveScripts.length === EXPECTED_TOP_LEVEL_SCRIPTS,
  "archive top-level script count " + archiveScripts.length + " != " + EXPECTED_TOP_LEVEL_SCRIPTS
);

const size = fs.statSync(out).size;
const hash = crypto.createHash("sha256").update(fs.readFileSync(out)).digest("hex");

console.log("");
console.log("built   " + path.relative(ROOT, out));
console.log("size    " + (size / 1048576).toFixed(2) + " MB");
console.log("files   " + entries.filter((entry) => !entry.endsWith("/")).length);
console.log("sounds  " + archiveSounds.length);
console.log("scripts " + archiveScripts.length);
console.log("sha256  " + hash);
