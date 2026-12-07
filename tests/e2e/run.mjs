#!/usr/bin/env node
// tests/e2e/run.mjs - Build, deploy and run the in-game GameTest suite.
//
// Environment:
//   E2E_HOST  SSH host of the dedicated test server (default: alienware)
//   E2E_DIR   Test server directory (default: /data/minecraft/gametest)
//   E2E_TMUX  tmux socket/session name (default: minecraftgt)
//   E2E_USER  Linux user that runs BDS (default: tthant)
//   E2E_KEEP  Set to 1 to leave the test server running after the run.
//
// The target directory must already contain a world named GameTest with the
// "gametest" experiment enabled. See tests/e2e/README.md.

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const HOST = process.env.E2E_HOST || "alienware";
const DIR = process.env.E2E_DIR || "/data/minecraft/gametest";
const TMUX = process.env.E2E_TMUX || "minecraftgt";
const USER = process.env.E2E_USER || "tthant";
const KEEP = process.env.E2E_KEEP === "1";

const BP_UUID = "a3f1d7e2-8c4b-4f6a-9d2e-1b5c8a3f7e90";
const RP_UUID = "d4e5f6a7-1b2c-3d4e-5f6a-7b8c9d0e1f2a";

const FILTER = process.env.E2E_FILTER || "";

const ALL_TESTS = [
  "E2E:coal_ore_has_no_letter_question",
  "E2E:bed_at_night_starts_review_and_rewards",
  "E2E:bed_at_day_does_not_start",
  "E2E:bed_while_sneaking_does_not_start",
  "E2E:wrong_answer_resets_box_and_retries",
  "E2E:card_starts_review",
  "E2E:card_menu_opens_without_review",
  "E2E:card_menu_navigation",
  "E2E:plain_written_book_does_nothing",
  "E2E:card_survives_item_pickup",
  "E2E:legacy_items_are_replaced",
  "E2E:card_goes_to_inventory",
  "E2E:card_drops_when_full_then_picked_up",
  "E2E:card_name_and_lore",
  "E2E:monster_within_8_blocks_blocks_review",
  "E2E:monster_outside_8_blocks_allows_review",
  "E2E:monster_behind_wall_allows_review",
  "E2E:sentence_question_in_review",
  "E2E:stage_gates_phrases_and_sentences",
  "E2E:stage_noun_review_skips_hidden_content",
  "E2E:stage_command_sets_and_resets",
  "E2E:phonics_intro_first_run",
  "E2E:phonics_intro_skip",
  "E2E:phonics_sound_table",
  "E2E:phonics_parent_guide",
  "E2E:phonics_menu_opens",
  "E2E:phonics_lesson_completes",
  "E2E:phonics_wrong_enters_review",
  "E2E:phonics_adult_dictation",
  "E2E:phonics_dictation_replay",
  "E2E:phonics_stage_one_visible",
  "E2E:pickup_situation_fires_on_inventory_change",
];

const TESTS = FILTER ? ALL_TESTS.filter((name) => name.includes(FILTER)) : ALL_TESTS;

function log(message) {
  process.stdout.write(message + "\n");
}

function run(command, args, options = {}) {
  return execFileSync(command, args, {
    encoding: "utf8",
    stdio: ["pipe", "pipe", "pipe"],
    ...options,
  });
}

function ssh(command) {
  return run("ssh", [HOST, command]);
}

function tmux(command) {
  return ssh(`sudo -u ${USER} tmux -L ${TMUX} ${command}`);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildPack() {
  const buildRoot = fs.mkdtempSync(path.join(os.tmpdir(), "eng-e2e-"));
  const packDir = path.join(buildRoot, "EnglishLearning_E2E_BP");

  fs.cpSync(path.join(ROOT, "EnglishLearning_BP"), packDir, { recursive: true });
  fs.copyFileSync(
    path.join(HERE, "pack", "scripts", "e2e.js"),
    path.join(packDir, "scripts", "e2e.js")
  );

  const structures = path.join(packDir, "structures", "e2e");
  fs.mkdirSync(structures, { recursive: true });
  fs.copyFileSync(
    path.join(HERE, "fixtures", "e2e_arena.mcstructure"),
    path.join(structures, "arena.mcstructure")
  );

  const mainPath = path.join(packDir, "scripts", "main.js");
  fs.appendFileSync(mainPath, '\nimport "./e2e.js";\n');

  const manifestPath = path.join(packDir, "manifest.json");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const deps = manifest.dependencies || (manifest.dependencies = []);
  if (!deps.some((dep) => dep.module_name === "@minecraft/server-gametest")) {
    deps.push({ module_name: "@minecraft/server-gametest", version: "1.0.0-beta" });
  }
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");

  return { buildRoot, packDir, version: manifest.header.version };
}

function writeRemoteJson(remotePath, value) {
  run("ssh", [HOST, `cat > ${remotePath}`], {
    input: JSON.stringify(value) + "\n",
  });
}

function remotePathExists(remotePath) {
  try {
    ssh(`test -e ${remotePath}`);
    return true;
  } catch (e) {
    return false;
  }
}

function resetTestWorld() {
  const template = `${DIR}/world_template/GameTestBase`;
  if (!remotePathExists(template)) {
    log("No test world template found; using the existing world.");
    return;
  }
  ssh(`sudo -u ${USER} rm -rf ${DIR}/worlds/GameTest`);
  ssh(`sudo -u ${USER} cp -a ${template} ${DIR}/worlds/GameTest`);
  log("Reset test world from template.");
}

function stopServer() {
  try {
    tmux('send-keys -t ' + TMUX + ' "stop" Enter');
  } catch (e) {
    return;
  }
  for (let i = 0; i < 60; i++) {
    try {
      tmux("has-session -t " + TMUX);
    } catch (e) {
      return;
    }
    execFileSync("sleep", ["1"]);
  }
  throw new Error("test server did not stop");
}

function startServer() {
  ssh(
    `sudo -u ${USER} tmux -L ${TMUX} new-session -d -s ${TMUX} -x 240 -y 60 ` +
      `"cd ${DIR} && LD_LIBRARY_PATH=. ./bedrock_server"`
  );
}

async function waitForServer() {
  for (let i = 0; i < 90; i++) {
    const pane = tmux("capture-pane -p -t " + TMUX + " -S -400");
    if (pane.includes("Server started.")) return pane;
    await sleep(1000);
  }
  throw new Error("test server did not start");
}

async function runTest(name, index) {
  const marker = `E2E_MARKER_${index}_${Date.now()}`;
  tmux("clear-history -t " + TMUX);
  tmux(`send-keys -t ${TMUX} "say ${marker}" Enter`);
  await sleep(500);
  tmux(`send-keys -t ${TMUX} "gametest run ${name}" Enter`);

  for (let i = 0; i < 150; i++) {
    await sleep(1000);
    const pane = tmux("capture-pane -p -t " + TMUX + " -S -400");
    const at = pane.lastIndexOf(marker);
    const tail = at >= 0 ? pane.slice(at) : pane;
    if (tail.includes(`onTestPassed: ${name}`)) return { ok: true, pane: tail };
    if (tail.includes(`onTestFailed: ${name}`)) {
      const line = tail.split("\n").find((row) => row.includes(`onTestFailed: ${name}`));
      return { ok: false, pane: tail, message: line || "test failed" };
    }
  }
  return { ok: false, pane: "", message: "timeout" };
}

async function main() {
  log("Building e2e pack...");
  const { buildRoot, packDir, version } = buildPack();
  log(`Pack version ${version.join(".")} at ${packDir}`);

  log("Stopping test server...");
  stopServer();

  resetTestWorld();

  log("Deploying packs...");
  run("rsync", ["-a", "--delete", packDir + "/", `${HOST}:${DIR}/behavior_packs/EnglishLearning_E2E_BP/`]);
  run("rsync", [
    "-a",
    "--delete",
    path.join(ROOT, "EnglishLearning_RP") + "/",
    `${HOST}:${DIR}/resource_packs/EnglishLearning_RP/`,
  ]);
  ssh(`chown -R ${USER}:${USER} ${DIR}/behavior_packs/EnglishLearning_E2E_BP ${DIR}/resource_packs/EnglishLearning_RP`);

  const bp = [{ pack_id: BP_UUID, version }];
  const rp = [{ pack_id: RP_UUID, version }];
  writeRemoteJson(`${DIR}/world_behavior_packs.json`, bp);
  writeRemoteJson(`${DIR}/worlds/GameTest/world_behavior_packs.json`, bp);
  writeRemoteJson(`${DIR}/world_resource_packs.json`, rp);
  writeRemoteJson(`${DIR}/worlds/GameTest/world_resource_packs.json`, rp);

  log("Starting test server...");
  startServer();
  await waitForServer();
  log("Server ready.");

  const results = [];
  for (let i = 0; i < TESTS.length; i++) {
    const name = TESTS[i];
    log(`RUN  ${name}`);
    const result = await runTest(name, i);
    results.push({ name, ...result });
    log(result.ok ? `PASS ${name}` : `FAIL ${name}: ${result.message}`);
  }

  if (!KEEP) {
    log("Stopping test server...");
    stopServer();
  }

  fs.rmSync(buildRoot, { recursive: true, force: true });

  const failed = results.filter((result) => !result.ok);
  log("");
  log(`E2E summary: ${results.length - failed.length}/${results.length} passed`);
  for (const result of failed) log(`  FAIL ${result.name}: ${result.message}`);

  process.exit(failed.length === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error(error && error.stack ? error.stack : String(error));
  process.exit(1);
});
