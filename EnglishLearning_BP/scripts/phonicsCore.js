// phonicsCore.js - Phonics menus, lesson flow, practice and dictation.

import { system } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import {
  PHONICS_LESSONS,
  PHONICS_WORDS,
  nextLesson,
  reviewKeyForWord,
  getSound,
} from "./phonicsData.js";
import { MODE_ADULT } from "./phonicsCodec.js";
import {
  getPhonicsState,
  getMode,
  markLessonComplete,
  markWordsSeen,
  getPhonicsSummary,
  isLessonComplete,
  isIntroDone,
} from "./phonicsProgress.js";
import {
  buildLessonQuestions,
  buildDictationSession,
  PQ,
} from "./phonicsQuestions.js";
import {
  playPhoneme,
  playPhonemeClear,
  playBlend,
  playWordOnly,
  playPhonemeListClear,
  wordMs,
} from "./phonicsAudio.js";
import { msToTicks } from "./audioTiming.js";
import { openIntro, openParentGuide, openSoundTable } from "./phonicsIntro.js";
import { spellingMatches } from "./phonicsText.js";
import { recordPhonicsReviewAnswer, isQuizSessionActive } from "./quizCore.js";
import { setPhonicsActive } from "./quizState.js";

const PAGE_SIZE = 6;
const sessions = new Map();
const formDrivers = new Map();
const menuOptions = new Map();

export function setPhonicsFormDriver(fn, playerId) {
  if (playerId) formDrivers.set(playerId, fn);
  else formDrivers.set("*", fn);
}

export function clearPhonicsFormDriver(playerId) {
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
    return form.show(player).catch(() => ({
      canceled: true,
      cancelationReason: "Error",
    }));
  } catch (e) {
    return Promise.resolve({ canceled: true, cancelationReason: "Error" });
  }
}

function reply(player, text) {
  try {
    player.sendMessage(text);
  } catch (e) {}
}

function close(player) {
  sessions.delete(player.id);
  menuOptions.delete(player.id);
  setPhonicsActive(player.id, false);
}

function setMenuOptions(playerId, options) {
  if (!playerId) return;
  const opts = options || {};
  if (typeof opts.onBack === "function" || typeof opts.onSettings === "function") {
    menuOptions.set(playerId, opts);
  } else {
    menuOptions.delete(playerId);
  }
}

function getMenuOptions(playerId) {
  return (playerId && menuOptions.get(playerId)) || {};
}

function modeLabel(mode) {
  return mode === MODE_ADULT ? "成人" : "儿童";
}

function lessonPage(lesson) {
  return Math.floor((lesson.bit || 0) / PAGE_SIZE);
}

function lessonButtonLabel(lesson, playerId) {
  const done = isLessonComplete(playerId, lesson);
  const title = lesson.title.replace(/^第 \d+ [组课]：?/, "");
  return (done ? "§a已完成 " : "§7") + "第 " + lesson.index + " 课 §f" + title;
}

function wordPreview(lesson, count) {
  return lesson.words
    .slice(0, count || 4)
    .map((word) => "§f" + word.en + " §7" + word.cn)
    .join(" §8· ");
}

function playSoundSet(player, lesson) {
  playPhonemeListClear(player, lesson.sounds);
}

function playExamples(player, lesson, count) {
  const words = lesson.words.slice(0, count || 3);
  let index = 0;
  function next() {
    if (index >= words.length || !player.isValid) return;
    const word = words[index++];
    const ticks = playBlend(player, word);
    system.runTimeout(next, ticks + 10);
  }
  next();
}

// ---------------------------------------------------------------- main menu

/**
 * Open the phonics menu.
 * options.onBack returns to the caller menu. options.onSettings opens the
 * settings page. Both are optional, so the menu also works on its own.
 */
export function openPhonicsMenu(player, options) {
  try {
    if (!player || !player.isValid) return false;
    if (isQuizSessionActive(player.id)) {
      reply(player, "§e先完成正在进行的复习。§r");
      return false;
    }
    setMenuOptions(player.id, options);
    setPhonicsActive(player.id, true);
    if (!isIntroDone(player.id)) {
      openIntro(player, {
        onDone: () => showMainMenu(player),
        onSkip: () => showMainMenu(player),
      });
      return true;
    }
    showMainMenu(player);
    return true;
  } catch (e) {
    return false;
  }
}

/** Leave the phonics flow, then run a callback after the form has closed. */
function leave(player, callback) {
  close(player);
  if (typeof callback === "function") {
    system.runTimeout(() => {
      try {
        callback();
      } catch (e) {}
    }, 1);
  }
}

function showMainMenu(player) {
  const opts = getMenuOptions(player.id);
  const summary = getPhonicsSummary(player.id);
  const body =
    "§7已完成 §f" + summary.doneLessons + "§7/§f" + summary.totalLessons + "§7 课\n" +
    "§7已见 §f" + summary.seenWords + "§7/§f" + summary.totalWords + "§7 词\n" +
    "§7模式 §f" + modeLabel(summary.mode) + "§r";

  const form = new ActionFormData()
    .title("§l自然拼读")
    .body(body);
  const entries = [];
  const add = (kind, label) => {
    form.button(label);
    entries.push(kind);
  };
  add("continue", "继续学习");
  add("lessons", "课程目录");
  if (summary.mode === MODE_ADULT) add("dictation", "听写练习");
  add("sounds", "音素表");
  add("progress", "我的进度");
  add("more", "更多");
  add("back", typeof opts.onBack === "function" ? "返回万能卡" : "关闭");

  showForm(player, form, { kind: "menu" }).then((response) => {
    if (!player.isValid) return;
    if (response.canceled) {
      close(player);
      return;
    }
    const kind = entries[response.selection];
    if (kind === "continue") {
      const state = getPhonicsState(player.id);
      openLesson(player, nextLesson(state.done));
    } else if (kind === "lessons") {
      showLessonList(player, 0);
    } else if (kind === "dictation") {
      startDictation(player);
    } else if (kind === "sounds") {
      openSoundTable(player, { onDone: () => showMainMenu(player) });
    } else if (kind === "progress") {
      showProgress(player);
    } else if (kind === "more") {
      showMoreMenu(player);
    } else if (kind === "back") {
      leave(player, opts.onBack);
    } else {
      close(player);
    }
  });
}

function showMoreMenu(player) {
  const opts = getMenuOptions(player.id);
  const form = new ActionFormData()
    .title("§l更多")
    .body("§7入门说明、家长说明和设置。§r");

  const actions = [];
  const add = (action, label) => {
    form.button(label);
    actions.push(action);
  };
  add("intro", "拼读入门");
  add("parent", "家长说明");
  if (typeof opts.onSettings === "function") add("settings", "设置");
  add("back", "返回");
  add("close", "关闭");

  showForm(player, form, { kind: "more" }).then((response) => {
    if (!player.isValid) return;
    if (response.canceled) {
      close(player);
      return;
    }
    const action = actions[response.selection];
    if (action === "intro") {
      openIntro(player, {
        onDone: () => showMainMenu(player),
        onSkip: () => showMainMenu(player),
      });
    } else if (action === "parent") {
      openParentGuide(player, { onDone: () => showMainMenu(player) });
    } else if (action === "settings") {
      leave(player, opts.onSettings);
    } else if (action === "back") {
      showMainMenu(player);
    } else {
      close(player);
    }
  });
}

// ---------------------------------------------------------------- lesson list

function showLessonList(player, page) {
  const totalPages = Math.max(1, Math.ceil(PHONICS_LESSONS.length / PAGE_SIZE));
  const current = Math.max(0, Math.min(page, totalPages - 1));
  const start = current * PAGE_SIZE;
  const slice = PHONICS_LESSONS.slice(start, start + PAGE_SIZE);

  const form = new ActionFormData()
    .title("§l课程目录 " + (current + 1) + "/" + totalPages)
    .body("§7选择一课开始学习§r");

  const entries = [];
  for (const lesson of slice) {
    form.button(lessonButtonLabel(lesson, player.id));
    entries.push({ kind: "lesson", lesson });
  }
  if (current > 0) {
    form.button("上一页");
    entries.push({ kind: "prev" });
  }
  if (current < totalPages - 1) {
    form.button("下一页");
    entries.push({ kind: "next" });
  }
  form.button("返回拼读菜单");
  entries.push({ kind: "menu" });

  showForm(player, form, { kind: "lessonList", page: current }).then((response) => {
    if (!player.isValid) return;
    if (response.canceled) {
      close(player);
      return;
    }
    const entry = entries[response.selection];
    if (!entry) {
      showLessonList(player, current);
      return;
    }
    if (entry.kind === "lesson") openLesson(player, entry.lesson);
    else if (entry.kind === "prev") showLessonList(player, current - 1);
    else if (entry.kind === "next") showLessonList(player, current + 1);
    else if (entry.kind === "menu") showMainMenu(player);
  });
}

// ---------------------------------------------------------------- lesson

function openLesson(player, lesson) {
  if (!lesson) {
    close(player);
    return;
  }
  const done = isLessonComplete(player.id, lesson);
  const soundLine = lesson.sounds.map((id) => {
    const sound = getSound(id);
    return sound ? sound.grapheme + " " + sound.ipa : id;
  }).join("  ");

  const body =
    "§7" + lesson.title + "\n" +
    "§f" + soundLine + "\n" +
    "§7" + lesson.tip + "\n\n" +
    "§f例词  " + wordPreview(lesson, 4) + (done ? "\n§a已完成这一课" : "");

  const form = new ActionFormData()
    .title("§l第 " + lesson.index + " 课")
    .body(body)
    .button("听音素")
    .button("拼合例词")
    .button("开始练习")
    .button("返回目录");

  showForm(player, form, { kind: "lesson", lesson }).then((response) => {
    if (!player.isValid) return;
    if (response.canceled) {
      close(player);
      return;
    }
    if (response.selection === 0) {
      playSoundSet(player, lesson);
      openLesson(player, lesson);
    } else if (response.selection === 1) {
      playExamples(player, lesson, 3);
      openLesson(player, lesson);
    } else if (response.selection === 2) {
      startPractice(player, lesson);
    } else {
      showLessonList(player, lessonPage(lesson));
    }
  });
}

// ---------------------------------------------------------------- practice

function startPractice(player, lesson) {
  markWordsSeen(player.id, lesson.words);
  const mode = getMode(player.id);
  const questions = buildLessonQuestions(lesson, mode, Math.random);
  const session = {
    active: true,
    kind: "lesson",
    lesson,
    mode,
    questions,
    index: 0,
    score: 0,
    firstTry: new Set(),
    missed: [],
    retried: new Set(),
  };
  sessions.set(player.id, session);
  askQuestion(player, session);
}

function playQuestionAudio(player, question) {
  if (!question || !question.audio) return;
  if (question.audio.kind === "phoneme") {
    playPhonemeClear(player, question.audio.id);
  } else if (question.audio.kind === "blend") {
    playBlend(player, question.audio.word);
  } else if (question.audio.kind === "word") {
    playWordOnly(player, question.audio.word);
  }
}

const REPLAY_LABEL = "再听一次";
const REPLAY_HINT = "§7没听清？点下面的“再听一次”。§r";

function questionTitle(session) {
  return "§l自然拼读 " + (session.index + 1) + "/" + session.questions.length;
}

/** Play the question audio, then show the matching form. */
function askQuestion(player, session) {
  if (!session.active) return;
  const question = session.questions[session.index];
  if (!question) {
    finishPractice(player, session);
    return;
  }

  playQuestionAudio(player, question);
  if (question.type === PQ.DICTATION) {
    showDictationReady(player, session, question);
    return;
  }
  showChoiceForm(player, session, question);
}

/** Choice question with a replay button. Audio is not replayed here. */
function showChoiceForm(player, session, question) {
  let form;
  try {
    form = new ActionFormData()
      .title(questionTitle(session))
      .body(question.body + "\n\n" + REPLAY_HINT);
    for (const option of question.options) form.button(option);
    form.button(REPLAY_LABEL);
  } catch (e) {
    session.formError = String(e);
    console.warn("[Phonics] form build failed: " + e + " type=" + question.type);
    finishPractice(player, session);
    return;
  }

  showForm(player, form, {
    kind: "question",
    question,
    index: session.index,
    total: session.questions.length,
    dictation: false,
    session,
  }).then((response) => {
    if (!player.isValid || !session.active) return;
    if (response.canceled) {
      close(player);
      return;
    }

    if (response.selection === question.options.length) {
      session.replays = (session.replays || 0) + 1;
      playQuestionAudio(player, question);
      showChoiceForm(player, session, question);
      return;
    }

    handleAnswer(player, session, question, response.selection === question.correctIndex, "");
  });
}

/**
 * Dictation cannot replay from a text field, so the player gets a page with a
 * replay button before the input form.
 */
function showDictationReady(player, session, question) {
  let form;
  try {
    form = new ActionFormData()
      .title(questionTitle(session))
      .body(question.body + "\n\n" + REPLAY_HINT)
      .button(REPLAY_LABEL)
      .button("输入答案")
      .button("退出听写");
  } catch (e) {
    session.formError = String(e);
    console.warn("[Phonics] form build failed: " + e + " type=" + question.type);
    finishPractice(player, session);
    return;
  }

  showForm(player, form, {
    kind: "dictationReady",
    question,
    index: session.index,
    total: session.questions.length,
    session,
  }).then((response) => {
    if (!player.isValid || !session.active) return;
    if (response.canceled) {
      close(player);
      return;
    }
    if (response.selection === 0) {
      session.replays = (session.replays || 0) + 1;
      playQuestionAudio(player, question);
      showDictationReady(player, session, question);
      return;
    }
    if (response.selection === 1) {
      showDictationInput(player, session, question);
      return;
    }
    close(player);
  });
}

function showDictationInput(player, session, question) {
  let form;
  try {
    form = new ModalFormData()
      .title(questionTitle(session))
      .textField(question.body, "输入完整拼写");
  } catch (e) {
    session.formError = String(e);
    console.warn("[Phonics] form build failed: " + e + " type=" + question.type);
    finishPractice(player, session);
    return;
  }

  showForm(player, form, {
    kind: "question",
    question,
    index: session.index,
    total: session.questions.length,
    dictation: true,
    session,
  }).then((response) => {
    if (!player.isValid || !session.active) return;
    if (response.canceled) {
      showDictationReady(player, session, question);
      return;
    }
    const typed = response.formValues && response.formValues[0] != null
      ? String(response.formValues[0])
      : "";
    handleAnswer(player, session, question, spellingMatches(typed, question.word), typed);
  });
}

function questionKey(question) {
  if (question.word) return question.type + ":" + question.word.en;
  return question.type + ":" + (question.soundId || "");
}

function handleAnswer(player, session, question, correct, typed) {
  const key = questionKey(question);
  const firstAttempt = !session.firstTry.has(key);

  if (firstAttempt) {
    session.firstTry.add(key);
    if (correct) session.score++;
    else if (question.word) session.missed.push(question.word.en);
    if (question.word) {
      recordPhonicsReviewAnswer(player.id, reviewKeyForWord(question.word), correct);
    }
  }

  const retry = !correct && !session.retried.has(key);
  if (retry) session.retried.add(key);

  showFeedback(player, question, correct, typed).then(() => {
    if (!player.isValid || !session.active) return;
    if (retry) {
      askQuestion(player, session);
      return;
    }
    session.index++;
    askQuestion(player, session);
  });
}

function showFeedback(player, question, correct, typed) {
  if (question.word) playWordOnly(player, question.word);
  const head = correct ? "§a正确" : "§c再想一想";
  const typedLine = typed ? "\n§7你写的是 §f" + typed : "";
  const form = new ActionFormData()
    .title(head)
    .body(head + "\n§f" + question.feedback + typedLine)
    .button("继续");
  return showForm(player, form, { kind: "feedback", question, correct });
}

function finishPractice(player, session) {
  session.active = false;
  const total = session.questions.length;
  const lesson = session.lesson;
  if (lesson) markLessonComplete(player.id, lesson);

  const missed = session.missed.length
    ? "\n§7需要复习 " + session.missed.slice(0, 5).join("、")
    : "\n§a全部一次答对";

  const title = lesson ? "§l第 " + lesson.index + " 课完成" : "§l听写完成";
  const form = new ActionFormData()
    .title(title)
    .body("§f得分 §a" + session.score + "§7/§f" + total + missed + "\n§7答错的词已进入复习。")
    .button(lesson ? "再练一次" : "再来一组")
    .button("返回课程目录")
    .button("返回拼读菜单");

  showForm(player, form, { kind: "summary", session }).then((response) => {
    if (!player.isValid) return;
    if (response.canceled) {
      close(player);
      return;
    }
    if (response.selection === 0) {
      if (lesson) startPractice(player, lesson);
      else startDictation(player);
    } else if (response.selection === 1) {
      if (lesson) showLessonList(player, lessonPage(lesson));
      else showMainMenu(player);
    } else {
      showMainMenu(player);
    }
  });
}

// ---------------------------------------------------------------- dictation

function startDictation(player) {
  const state = getPhonicsState(player.id);
  let pool = [];
  for (let i = 0; i < PHONICS_WORDS.length; i++) {
    const byte = state.seen[i >> 3] || 0;
    if ((byte & (1 << (i & 7))) !== 0) pool.push(PHONICS_WORDS[i]);
  }
  if (pool.length < 5) pool = PHONICS_WORDS.slice();

  const questions = buildDictationSession(pool, Math.random);
  const session = {
    active: true,
    kind: "dictation",
    lesson: null,
    mode: MODE_ADULT,
    questions,
    index: 0,
    score: 0,
    firstTry: new Set(),
    missed: [],
    retried: new Set(),
  };
  sessions.set(player.id, session);
  askQuestion(player, session);
}

// ---------------------------------------------------------------- progress

function showProgress(player) {
  const summary = getPhonicsSummary(player.id);
  const lines = [];
  lines.push("§7完成 §f" + summary.doneLessons + "§7/§f" + summary.totalLessons + "§7 课");
  lines.push("§7已见 §f" + summary.seenWords + "§7/§f" + summary.totalWords + "§7 词");
  lines.push("§7模式 §f" + modeLabel(summary.mode));
  lines.push("");
  for (let level = 1; level <= 2; level++) {
    const lessons = PHONICS_LESSONS.filter((lesson) => lesson.level === level);
    const done = lessons.filter((lesson) => isLessonComplete(player.id, lesson)).length;
    lines.push("§fL" + level + " §7" + done + "/" + lessons.length + " 课");
  }

  const form = new ActionFormData()
    .title("§l拼读进度")
    .body(lines.join("\n"))
    .button("返回拼读菜单");
  showForm(player, form, { kind: "progress" }).then((response) => {
    if (!player.isValid) return;
    if (response.canceled) close(player);
    else showMainMenu(player);
  });
}

export function clearPhonicsSession(playerId) {
  if (!playerId) return;
  sessions.delete(playerId);
  menuOptions.delete(playerId);
  setPhonicsActive(playerId, false);
}

export function isPhonicsSessionActive(playerId) {
  const session = sessions.get(playerId);
  return Boolean(session && session.active);
}

/** Test hook: current practice state. */
export function getPhonicsSessionState(playerId) {
  const session = sessions.get(playerId);
  if (!session) return null;
  return {
    active: session.active,
    kind: session.kind,
    mode: session.mode,
    index: session.index,
    total: session.questions.length,
    score: session.score,
    missed: session.missed.slice(),
    types: session.questions.map((question) => question.type),
    replays: session.replays || 0,
    formError: session.formError || "",
    lessonId: session.lesson ? session.lesson.id : null,
  };
}
