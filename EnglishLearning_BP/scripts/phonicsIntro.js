// phonicsIntro.js - Getting started guide, parent guide and sound table.
// The guide explains what phonemes and phonics are before the first lesson.

import { system } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import {
  INTRO_PAGES,
  PARENT_PAGES,
  TRY_SOUND_IDS,
  SOUND_TABLE_PAGE_SIZE,
  exampleWordsForSound,
  findPhonicsWord,
} from "./phonicsIntroData.js";
import { PHONICS_SOUNDS, getSound } from "./phonicsData.js";
import { buildSoundQuestion } from "./phonicsQuestions.js";
import {
  playPhonemeClear,
  playWordOnly,
  playBlend,
  phonemeMs,
  wordMs,
} from "./phonicsAudio.js";
import {
  GAP_PHONEME_MS,
  GAP_AFTER_WORD_MS,
  GAP_EN_CN_MS,
  GAP_REPEAT_MS,
  SHORT_SOUND_MS,
  msToTicks,
} from "./audioTiming.js";
import { audioMs } from "./audioDurations.js";
import { markIntroDone, markParentRead } from "./phonicsProgress.js";
import { setPhonicsActive } from "./quizState.js";

const formDrivers = new Map();

export function setIntroFormDriver(fn, playerId) {
  if (playerId) formDrivers.set(playerId, fn);
  else formDrivers.set("*", fn);
}

export function clearIntroFormDriver(playerId) {
  if (playerId) formDrivers.delete(playerId);
  else formDrivers.clear();
}

function showForm(player, form, context) {
  const driver = formDrivers.get(player.id) || formDrivers.get("*");
  if (driver) {
    try {
      return Promise.resolve(driver(player, context || {}));
    } catch (e) {
      return Promise.resolve({ canceled: true, cancelationReason: "Error" });
    }
  }
  try {
    return form.show(player).catch(() => ({ canceled: true, cancelationReason: "Error" }));
  } catch (e) {
    return Promise.resolve({ canceled: true, cancelationReason: "Error" });
  }
}

function reply(player, text) {
  try {
    player.sendMessage(text);
  } catch (e) {}
}

function ready(player) {
  return Boolean(player && player.isValid);
}

function playKey(player, key) {
  try {
    const dim = player.dimension;
    const sel = '@a[name="' + player.name + '"]';
    const pos = player.location;
    dim.runCommand(
      "playsound eng." + key + " " + sel + " " +
      pos.x.toFixed(1) + " " + pos.y.toFixed(1) + " " + pos.z.toFixed(1) + " 1 1"
    );
    return true;
  } catch (e) {
    return false;
  }
}

/** Play the narration, then the demo. Returns the total length in ticks. */
function playPageAudio(player, page) {
  const narrationMs = audioMs(page.narration, 4000);
  playKey(player, page.narration);

  let at = msToTicks(narrationMs) + msToTicks(GAP_EN_CN_MS);
  const demo = page.demo;
  if (!demo) return at;

  if (demo.kind === "sounds") {
    for (const id of demo.ids) {
      const delay = at;
      system.runTimeout(() => {
        try {
          playPhonemeClear(player, id);
        } catch (e) {}
      }, delay);
      const ms = phonemeMs(id);
      const length = ms < SHORT_SOUND_MS ? ms * 2 + GAP_REPEAT_MS : ms;
      at += msToTicks(length) + msToTicks(GAP_PHONEME_MS);
    }
    return at;
  }

  if (demo.kind === "words") {
    for (const en of demo.words) {
      const word = findPhonicsWord(en);
      if (!word) continue;
      const delay = at;
      system.runTimeout(() => {
        try {
          playWordOnly(player, word);
        } catch (e) {}
      }, delay);
      at += msToTicks(wordMs(word)) + msToTicks(GAP_AFTER_WORD_MS);
    }
    return at;
  }

  if (demo.kind === "blend") {
    const word = findPhonicsWord(demo.word);
    if (!word) return at;
    system.runTimeout(() => {
      try {
        playBlend(player, word);
      } catch (e) {}
    }, at);
    at += msToTicks(wordMs(word)) + msToTicks(GAP_AFTER_WORD_MS) * 2;
    return at;
  }

  return at;
}

function pageBody(page, index, total) {
  const lines = ["§7第 " + (index + 1) + " 页，共 " + total + " 页", ""];
  for (const line of page.lines) lines.push("§f" + line);
  return lines.join("\n");
}

// ---------------------------------------------------------------- intro

/**
 * Open the getting started guide.
 * options.onDone runs after the last page or the practice.
 * options.onSkip runs when the player skips or closes the guide.
 */
export function openIntro(player, options) {
  if (!ready(player)) return false;
  const opts = options || {};
  setPhonicsActive(player.id, true);
  showIntroPage(player, 0, opts);
  return true;
}

function finishIntro(player, opts) {
  markIntroDone(player.id);
  if (typeof opts.onDone === "function") {
    system.runTimeout(() => {
      try {
        opts.onDone();
      } catch (e) {}
    }, 1);
    return;
  }
  setPhonicsActive(player.id, false);
}

function skipIntro(player, opts) {
  markIntroDone(player.id);
  reply(player, "§7已跳过入门。可以在拼读菜单里重新打开。§r");
  if (typeof opts.onSkip === "function") {
    system.runTimeout(() => {
      try {
        opts.onSkip();
      } catch (e) {}
    }, 1);
    return;
  }
  setPhonicsActive(player.id, false);
}

function showIntroPage(player, index, opts) {
  if (!ready(player)) return;
  const page = INTRO_PAGES[index];
  if (!page) {
    finishIntro(player, opts);
    return;
  }

  playPageAudio(player, page);

  const form = new ActionFormData()
    .title("§l" + page.title)
    .body(pageBody(page, index, INTRO_PAGES.length));

  const actions = [];
  if (index > 0) {
    form.button("上一页");
    actions.push("prev");
  }
  form.button("再听一次");
  actions.push("replay");
  if (page.demo && page.demo.kind === "try") {
    form.button("开始练习");
    actions.push("try");
  } else if (index < INTRO_PAGES.length - 1) {
    form.button("下一页");
    actions.push("next");
  } else {
    form.button("开始学习");
    actions.push("done");
  }
  form.button("跳过");
  actions.push("skip");

  showForm(player, form, { kind: "introPage", page, index }).then((response) => {
    if (!ready(player)) return;
    if (response.canceled) {
      skipIntro(player, opts);
      return;
    }
    const action = actions[response.selection];
    if (action === "prev") showIntroPage(player, index - 1, opts);
    else if (action === "next") showIntroPage(player, index + 1, opts);
    else if (action === "replay") showIntroPage(player, index, opts);
    else if (action === "try") startTry(player, opts);
    else if (action === "done") finishIntro(player, opts);
    else if (action === "skip") skipIntro(player, opts);
  });
}

// ---------------------------------------------------------------- practice

function startTry(player, opts) {
  const questions = [];
  for (const id of TRY_SOUND_IDS) {
    const sound = getSound(id);
    const question = sound ? buildSoundQuestion(sound, Math.random) : null;
    if (question) questions.push(question);
  }
  if (!questions.length) {
    finishIntro(player, opts);
    return;
  }
  askTry(player, questions, 0, 0, opts);
}

function askTry(player, questions, index, correct, opts) {
  if (!ready(player)) return;
  const question = questions[index];
  if (!question) {
    showTryResult(player, correct, questions.length, opts);
    return;
  }

  playPhonemeClear(player, question.soundId);

  const form = new ActionFormData()
    .title("§l试一试 " + (index + 1) + "/" + questions.length)
    .body("§7听声音，选出正确的字母。\n\n§7没听清？点下面的“再听一次”。§r");
  for (const option of question.options) form.button(option);
  form.button("再听一次");

  showForm(player, form, { kind: "tryQuestion", question, index }).then((response) => {
    if (!ready(player)) return;
    if (response.canceled) {
      skipIntro(player, opts);
      return;
    }
    if (response.selection === question.options.length) {
      askTry(player, questions, index, correct, opts);
      return;
    }
    const isCorrect = response.selection === question.correctIndex;
    showTryFeedback(player, question, isCorrect, () => {
      askTry(player, questions, index + 1, correct + (isCorrect ? 1 : 0), opts);
    });
  });
}

function showTryFeedback(player, question, correct, next) {
  const form = new ActionFormData()
    .title(correct ? "§l答对了" : "§l再看一次")
    .body(
      (correct ? "§a答对了。§f" : "§c这次没选对。§f") +
      "这个音是 " + question.feedback + "\n\n§7点“继续”听下一题。§r"
    )
    .button("继续");

  showForm(player, form, { kind: "tryFeedback", question, correct }).then((response) => {
    if (!ready(player)) return;
    if (response.canceled) {
      next();
      return;
    }
    next();
  });
}

function showTryResult(player, correct, total, opts) {
  const form = new ActionFormData()
    .title("§l练习完成")
    .body("§f答对 §a" + correct + "§7/§f" + total + "\n\n§7答错也没关系，课程里还会再练。§r")
    .button("继续");

  showForm(player, form, { kind: "tryResult", correct, total }).then(() => {
    if (!ready(player)) return;
    showIntroPage(player, INTRO_PAGES.length - 1, opts);
  });
}

// ---------------------------------------------------------------- parent guide

export function openParentGuide(player, options) {
  if (!ready(player)) return false;
  const opts = options || {};
  setPhonicsActive(player.id, true);
  showParentPage(player, 0, opts);
  return true;
}

function showParentPage(player, index, opts) {
  if (!ready(player)) return;
  const page = PARENT_PAGES[index];
  if (!page) {
    markParentRead(player.id);
    if (typeof opts.onDone === "function") {
      system.runTimeout(() => {
        try {
          opts.onDone();
        } catch (e) {}
      }, 1);
    } else {
      setPhonicsActive(player.id, false);
    }
    return;
  }

  playKey(player, page.narration);

  const form = new ActionFormData()
    .title("§l" + page.title)
    .body(pageBody(page, index, PARENT_PAGES.length));

  const actions = [];
  if (index > 0) {
    form.button("上一页");
    actions.push("prev");
  }
  form.button("再听一次");
  actions.push("replay");
  if (index < PARENT_PAGES.length - 1) {
    form.button("下一页");
    actions.push("next");
  } else {
    form.button("完成");
    actions.push("done");
  }
  form.button("关闭");
  actions.push("close");

  showForm(player, form, { kind: "parentPage", page, index }).then((response) => {
    if (!ready(player)) return;
    if (response.canceled) {
      if (typeof opts.onDone === "function") opts.onDone();
      else setPhonicsActive(player.id, false);
      return;
    }
    const action = actions[response.selection];
    if (action === "prev") showParentPage(player, index - 1, opts);
    else if (action === "next") showParentPage(player, index + 1, opts);
    else if (action === "replay") showParentPage(player, index, opts);
    else showParentPage(player, PARENT_PAGES.length, opts);
  });
}

// ---------------------------------------------------------------- sound table

export function openSoundTable(player, options) {
  if (!ready(player)) return false;
  const opts = options || {};
  setPhonicsActive(player.id, true);
  showSoundTable(player, 0, opts);
  return true;
}

function showSoundTable(player, page, opts) {
  if (!ready(player)) return;
  const total = Math.max(1, Math.ceil(PHONICS_SOUNDS.length / SOUND_TABLE_PAGE_SIZE));
  const current = Math.max(0, Math.min(page, total - 1));
  const start = current * SOUND_TABLE_PAGE_SIZE;
  const slice = PHONICS_SOUNDS.slice(start, start + SOUND_TABLE_PAGE_SIZE);

  const form = new ActionFormData()
    .title("§l音素表 " + (current + 1) + "/" + total)
    .body("§7点一个音素，听它怎么读。§r");

  const actions = [];
  for (const sound of slice) {
    form.button("§f" + sound.grapheme + " §7" + sound.ipa);
    actions.push({ kind: "sound", sound });
  }
  if (current > 0) {
    form.button("上一页");
    actions.push({ kind: "prev" });
  }
  if (current < total - 1) {
    form.button("下一页");
    actions.push({ kind: "next" });
  }
  form.button("返回");
  actions.push({ kind: "back" });

  showForm(player, form, { kind: "soundTable", page: current }).then((response) => {
    if (!ready(player)) return;
    if (response.canceled) {
      if (typeof opts.onDone === "function") opts.onDone();
      else setPhonicsActive(player.id, false);
      return;
    }
    const action = actions[response.selection];
    if (!action) return;
    if (action.kind === "sound") showSoundDetail(player, action.sound, current, opts);
    else if (action.kind === "prev") showSoundTable(player, current - 1, opts);
    else if (action.kind === "next") showSoundTable(player, current + 1, opts);
    else if (typeof opts.onDone === "function") opts.onDone();
    else setPhonicsActive(player.id, false);
  });
}

function showSoundDetail(player, sound, page, opts, playSound) {
  if (playSound !== false) playPhonemeClear(player, sound.id);
  const words = exampleWordsForSound(sound.id, 3);
  const wordLine = words.length
    ? "§7例词  §f" + words.map((word) => word.en + " " + word.cn).join("  ")
    : "";

  const form = new ActionFormData()
    .title("§l" + sound.grapheme + "  " + sound.ipa)
    .body("§7口型  §f" + sound.tip + (wordLine ? "\n\n" + wordLine : "") + "§r")
    .button("再听一次")
    .button("听例词")
    .button("返回列表");

  showForm(player, form, { kind: "soundDetail", sound }).then((response) => {
    if (!ready(player)) return;
    if (response.canceled || response.selection === 2) {
      showSoundTable(player, page, opts);
      return;
    }
    if (response.selection === 0) {
      showSoundDetail(player, sound, page, opts, true);
      return;
    }
    let at = 0;
    for (const word of words) {
      const delay = at;
      system.runTimeout(() => {
        try {
          playWordOnly(player, word);
        } catch (e) {}
      }, delay);
      at += msToTicks(wordMs(word)) + msToTicks(GAP_PHONEME_MS);
    }
    showSoundDetail(player, sound, page, opts, false);
  });
}
