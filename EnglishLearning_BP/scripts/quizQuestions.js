// quizQuestions.js - Pure question generation for the v4.3 review quiz.
// No @minecraft/server imports. Randomness is injected through ctx.rng.

import { displayWord, displayItemEn } from "./quizText.js";

export const Q = Object.freeze({
  LISTEN_MEANING: "LISTEN_MEANING",
  MEANING_WORD: "MEANING_WORD",
  LISTEN_WORD: "LISTEN_WORD",
  FIRST_LETTER: "FIRST_LETTER",
  MISSING_LETTER: "MISSING_LETTER",
  PHRASE_MEANING: "PHRASE_MEANING",
  LISTEN_PHRASE: "LISTEN_PHRASE",
  SENTENCE_MEANING: "SENTENCE_MEANING",
  SENTENCE_WORD: "SENTENCE_WORD",
});

export const ENGLISH_OPTION_TYPES = Object.freeze([
  Q.LISTEN_WORD,
  Q.MEANING_WORD,
  Q.FIRST_LETTER,
  Q.MISSING_LETTER,
  Q.SENTENCE_WORD,
]);

export const LISTENING_TYPES = Object.freeze([
  Q.LISTEN_WORD,
  Q.LISTEN_MEANING,
  Q.LISTEN_PHRASE,
  Q.SENTENCE_MEANING,
]);

export const CHINESE_OPTION_TYPES = Object.freeze([
  Q.LISTEN_MEANING,
  Q.PHRASE_MEANING,
  Q.LISTEN_PHRASE,
  Q.SENTENCE_MEANING,
]);

const LETTER_CONFUSION = Object.freeze({
  A: ["E", "I", "O"],
  E: ["A", "I", "U"],
  I: ["E", "A", "Y"],
  O: ["U", "A", "E"],
  U: ["O", "A", "I"],
  B: ["P", "D", "V"],
  P: ["B", "D", "T"],
  D: ["T", "B", "G"],
  T: ["D", "P", "K"],
  G: ["C", "K", "J"],
  K: ["C", "G", "Q"],
  C: ["K", "G", "S"],
  S: ["Z", "C", "X"],
  Z: ["S", "J", "X"],
  F: ["V", "P", "S"],
  V: ["F", "B", "W"],
  M: ["N", "W", "B"],
  N: ["M", "L", "D"],
  L: ["R", "N", "W"],
  R: ["L", "W", "N"],
  W: ["R", "V", "M"],
  H: ["W", "R", "N"],
  J: ["G", "Y", "Z"],
  Q: ["K", "C", "G"],
  X: ["S", "Z", "C"],
  Y: ["J", "W", "I"],
});

const VOWELS = ["A", "E", "I", "O", "U"];
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

const BODY = Object.freeze({
  [Q.LISTEN_MEANING]: "§7听一听，选择中文意思§r",
  [Q.MEANING_WORD]: "§7选择正确的英文§r",
  [Q.LISTEN_WORD]: "§7听一听，选择正确的英文§r",
  [Q.FIRST_LETTER]: "§7听一听，选择第一个字母§r",
  [Q.MISSING_LETTER]: "§7听一听，补全单词§r",
  [Q.PHRASE_MEANING]: "§7这句话是什么意思？§r",
  [Q.LISTEN_PHRASE]: "§7听一听，选择中文意思§r",
  [Q.SENTENCE_MEANING]: "§7听一听，选择这句话的中文意思§r",
  [Q.SENTENCE_WORD]: "§7听一听，补全这句话§r",
});

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(list, rng) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

function optionCountFor(item, ctx) {
  if (item.type === "phrase" || item.type === "sentence") return 3;
  const wanted = Number(ctx.optionCount || 3);
  return wanted >= 4 ? 4 : 3;
}

function sameTypePool(item, ctx) {
  return ctx.catalog.filter(
    (x) => x.type === item.type && x.key !== item.key && x.en !== item.en && x.cn !== item.cn
  );
}

function rank(tier, item, learned, rng) {
  return shuffle(tier, rng)
    .map((entry, index) => ({
      entry,
      index,
      score:
        (learned.has(entry.key) ? 4 : 0) +
        (entry.level === item.level ? 2 : 0) +
        (Math.abs(entry.en.length - item.en.length) <= 1 ? 1 : 0),
    }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((row) => row.entry);
}

function takeTexts(tiers, correctText, need, pickText) {
  const seen = new Set([correctText]);
  const out = [];

  for (const tier of tiers) {
    for (const candidate of tier) {
      if (out.length >= need) break;
      const text = pickText(candidate);
      if (text == null || seen.has(text)) continue;
      seen.add(text);
      out.push(text);
    }
    if (out.length >= need) break;
  }

  return out.length >= need ? out : null;
}

function cnDistractors(item, ctx, n) {
  const pool = sameTypePool(item, ctx);
  const learned = ctx.learnedSet || new Set();
  const sameLevel = pool.filter((x) => x.level === item.level);
  const tiers = [
    rank(sameLevel.filter((x) => learned.has(x.key)), item, learned, ctx.rng),
    rank(sameLevel, item, learned, ctx.rng),
    rank(pool.filter((x) => learned.has(x.key)), item, learned, ctx.rng),
    rank(pool, item, learned, ctx.rng),
  ];
  return takeTexts(tiers, item.cn, n - 1, (candidate) => candidate.cn);
}

function enDistractors(item, ctx, n) {
  const pool = sameTypePool(item, ctx);
  const learned = ctx.learnedSet || new Set();
  const sameLevel = pool.filter((x) => x.level === item.level);
  const single = !item.en.includes(" ");
  const head = item.tokens[item.tokens.length - 1];
  const first = item.tokens[0];

  const byHead = pool.filter((x) => x.tokens[x.tokens.length - 1] === head);
  const byFirst = pool.filter((x) => x.tokens[0] === first);
  const byRime = single
    ? pool.filter((x) => !x.en.includes(" ") && x.en.slice(-2) === item.en.slice(-2))
    : [];
  const byLength = sameLevel.filter((x) => x.en.length === item.en.length);

  const tiers = [byHead, byFirst, byRime, byLength, pool].map((tier) =>
    rank(tier, item, learned, ctx.rng)
  );

  return takeTexts(tiers, displayWord(item.en), n - 1, (candidate) => displayWord(candidate.en));
}

function letterPool(correct, mode, ctx) {
  const confusion = LETTER_CONFUSION[correct] || [];
  const firstLetters = ctx.catalog
    .map((x) => (x.tokens[0] ? x.tokens[0][0] : ""))
    .filter((letter) => /^[A-Z]$/.test(letter));

  if (mode === "vowel") {
    return VOWELS.concat(confusion, firstLetters, ALPHABET);
  }
  return confusion.concat(firstLetters, ALPHABET);
}

function letterDistractors(correct, need, mode, ctx) {
  const upperCorrect = String(correct).toUpperCase();
  const seen = new Set([upperCorrect]);
  const out = [];

  for (const raw of letterPool(upperCorrect, mode, ctx)) {
    if (out.length >= need) break;
    const letter = String(raw).toUpperCase();
    if (!/^[A-Z]$/.test(letter)) continue;
    if (seen.has(letter)) continue;
    seen.add(letter);
    out.push(letter.toLowerCase());
  }

  return out.length >= need ? out : null;
}

function pickBlankIndex(word, rng) {
  const indexes = [];
  for (let i = 0; i < word.length; i++) {
    if (VOWELS.includes(word[i])) indexes.push(i);
  }
  if (!indexes.length) return -1;

  const silentFinalE = (i) =>
    i === word.length - 1 && word[i] === "E" && indexes.length > 1;

  const nonInitial = indexes.filter((i) => i > 0 && !silentFinalE(i));
  const usable = indexes.filter((i) => !silentFinalE(i));
  const candidates = nonInitial.length ? nonInitial : usable.length ? usable : indexes;
  return candidates[Math.floor(rng() * candidates.length)];
}

function missingLetter(item, ctx) {
  if (item.type !== "word" || item.en.includes(" ")) return null;

  const word = item.en;
  const index = pickBlankIndex(word, ctx.rng);
  if (index < 0) return null;

  const answer = word[index];
  const need = optionCountFor(item, ctx) - 1;
  const distractors = letterDistractors(answer, need, "vowel", ctx);
  if (!distractors) return null;

  const raw = word.slice(0, index) + "_" + word.slice(index + 1);
  return { raw, prompt: raw.split("").join(" "), answer, distractors };
}

function wordDistractors(correct, ctx, need) {
  const correctLower = String(correct).toLowerCase();
  const seen = new Set([correctLower]);
  const candidates = [];

  const pushWord = (raw) => {
    const word = String(raw == null ? "" : raw)
      .toLowerCase()
      .replace(/[^a-z']/g, "");
    if (word.length < 3 || seen.has(word)) return;
    seen.add(word);
    candidates.push(word);
  };

  for (const entry of ctx.catalog) {
    if (entry.type === "word") {
      if (!entry.en.includes(" ")) pushWord(entry.en);
      continue;
    }
    for (const token of String(entry.en).split(/\s+/)) pushWord(token);
  }

  if (candidates.length < need) return null;
  const shuffled = shuffle(candidates, ctx.rng);
  shuffled.sort(
    (a, b) =>
      Math.abs(a.length - correctLower.length) - Math.abs(b.length - correctLower.length)
  );
  return shuffled.slice(0, need);
}

function sentenceBlank(item, ctx) {
  if (item.type !== "sentence") return null;

  const text = String(item.en);
  const pattern = /[A-Za-z][A-Za-z']*/g;
  const matches = [];
  let match;
  while ((match = pattern.exec(text)) !== null) {
    if (match[0].length >= 3) matches.push({ word: match[0], index: match.index });
  }
  if (!matches.length) return null;

  let target = matches[0];
  for (const candidate of matches) {
    if (candidate.word.length > target.word.length) target = candidate;
  }

  const answer = target.word;
  const need = optionCountFor(item, ctx) - 1;
  const distractors = wordDistractors(answer, ctx, need);
  if (!distractors) return null;

  const prompt =
    text.slice(0, target.index) + "____" + text.slice(target.index + answer.length);
  return { prompt, answer: displayWord(answer), distractors };
}

function finalize(correct, distractors, rng) {
  const options = shuffle([correct].concat(distractors), rng);
  return { options, correctIndex: options.indexOf(correct) };
}

function feedbackFor(item) {
  const base = displayItemEn(item) + " = " + item.cn;
  return item.phonetic ? base + "\n" + item.phonetic : base;
}

function titleFor(index, total) {
  return "§l英语复习 " + index + "/" + total;
}

/**
 * Build one question, or return null when the item cannot support the type.
 * ctx: { catalog, learnedSet, level, optionCount, rng, index, total }
 */
export function buildQuestion(item, type, ctx) {
  if (!item || !type || !ctx) return null;

  const n = optionCountFor(item, ctx);
  let correct;
  let distractors;
  let prompt = "";
  let audioKey = null;
  let audioLang = null;
  let audioRepeat = 0;

  switch (type) {
    case Q.LISTEN_MEANING: {
      distractors = cnDistractors(item, ctx, n);
      if (!distractors) return null;
      correct = item.cn;
      audioKey = item.audio;
      audioLang = "en";
      audioRepeat = 2;
      break;
    }
    case Q.PHRASE_MEANING: {
      if (item.type !== "phrase") return null;
      distractors = cnDistractors(item, ctx, n);
      if (!distractors) return null;
      correct = item.cn;
      prompt = item.en;
      break;
    }
    case Q.LISTEN_PHRASE: {
      if (item.type !== "phrase") return null;
      distractors = cnDistractors(item, ctx, n);
      if (!distractors) return null;
      correct = item.cn;
      audioKey = item.audio;
      audioLang = "en";
      audioRepeat = 2;
      break;
    }
    case Q.MEANING_WORD: {
      if (item.type !== "word") return null;
      distractors = enDistractors(item, ctx, n);
      if (!distractors) return null;
      correct = displayWord(item.en);
      prompt = item.cn;
      audioKey = item.audio;
      audioLang = "cn";
      audioRepeat = 2;
      break;
    }
    case Q.LISTEN_WORD: {
      if (item.type !== "word") return null;
      distractors = enDistractors(item, ctx, n);
      if (!distractors) return null;
      correct = displayWord(item.en);
      audioKey = item.audio;
      audioLang = "en";
      audioRepeat = 2;
      break;
    }
    case Q.FIRST_LETTER: {
      if (item.type !== "word" || item.en.includes(" ")) return null;
      correct = item.tokens[0][0].toLowerCase();
      distractors = letterDistractors(item.tokens[0][0], n - 1, "first", ctx);
      if (!distractors) return null;
      audioKey = item.audio;
      audioLang = "en";
      audioRepeat = 2;
      break;
    }
    case Q.SENTENCE_MEANING: {
      if (item.type !== "sentence") return null;
      distractors = cnDistractors(item, ctx, n);
      if (!distractors) return null;
      correct = item.cn;
      audioKey = item.audio;
      audioLang = "en";
      audioRepeat = 1;
      break;
    }
    case Q.SENTENCE_WORD: {
      const built = sentenceBlank(item, ctx);
      if (!built) return null;
      correct = built.answer;
      distractors = built.distractors;
      prompt = built.prompt;
      audioKey = item.audio;
      audioLang = "en";
      audioRepeat = 1;
      break;
    }
    case Q.MISSING_LETTER: {
      const built = missingLetter(item, ctx);
      if (!built) return null;
      correct = built.answer.toLowerCase();
      distractors = built.distractors;
      prompt = built.prompt.toLowerCase();
      audioKey = item.audio;
      audioLang = "en";
      audioRepeat = 2;
      break;
    }
    default:
      return null;
  }

  const finalized = finalize(correct, distractors, ctx.rng);
  let body = BODY[type];
  if (type === Q.MISSING_LETTER || type === Q.MEANING_WORD || type === Q.PHRASE_MEANING) {
    body = body + "\n\n§f§l" + prompt + "§r";
  } else if (type === Q.SENTENCE_WORD) {
    body = body + "\n\n§f§l" + prompt + "§r\n§7" + item.cn + "§r";
  }

  return {
    type,
    key: item.key,
    title: titleFor(ctx.index || 1, ctx.total || 1),
    body,
    prompt,
    audioKey,
    audioLang,
    audioRepeat,
    options: finalized.options,
    correctIndex: finalized.correctIndex,
    feedback: feedbackFor(item),
    item,
  };
}

function mergePools(primary, secondary) {
  const seen = new Set();
  const out = [];
  for (const item of primary.concat(secondary)) {
    if (!item || seen.has(item.key)) continue;
    seen.add(item.key);
    out.push(item);
  }
  return out;
}

function countTypes(questions, types) {
  let count = 0;
  for (const question of questions) {
    if (types.includes(question.type)) count++;
  }
  return count;
}

function replaceQuestion(questions, index, next) {
  if (!next) return false;
  questions[index] = next;
  return true;
}

/**
 * Pick due-first targets, assign question types, build the questions.
 * Returns an array of 3 to 5 questions, or null when a session cannot be built.
 *
 * ctx: { catalog, learnedItems, dueItems, level, size, optionCount, learnedSet, rng }
 */
export function planSession(ctx) {
  const size = Math.max(3, Math.min(Number(ctx.size || 5), 5));
  const learned = ctx.learnedItems || [];
  if (learned.length < 3) return null;

  const due = ctx.dueItems || [];
  const learnedWords = shuffle(learned.filter((item) => item.type === "word"), ctx.rng);
  const learnedPhrases = shuffle(learned.filter((item) => item.type === "phrase"), ctx.rng);
  const learnedSentences = shuffle(
    learned.filter((item) => item.type === "sentence"),
    ctx.rng
  );
  const wordPool = mergePools(due.filter((item) => item.type === "word"), learnedWords);
  const phrasePool = mergePools(due.filter((item) => item.type === "phrase"), learnedPhrases);
  const sentencePool = mergePools(
    due.filter((item) => item.type === "sentence"),
    learnedSentences
  );

  if (wordPool.length < 2) return null;

  const picked = [];
  if (size >= 5 && phrasePool.length > 0) picked.push(phrasePool.shift());
  if (size >= 5 && sentencePool.length > 0) picked.push(sentencePool.shift());
  while (picked.length < size && wordPool.length > 0) picked.push(wordPool.shift());
  while (picked.length < size && phrasePool.length > 0) picked.push(phrasePool.shift());
  while (picked.length < size && sentencePool.length > 0) picked.push(sentencePool.shift());
  if (picked.length < 3) return null;

  const words = picked.filter((item) => item.type === "word");
  const phrases = picked.filter((item) => item.type === "phrase");
  const sentences = picked.filter((item) => item.type === "sentence");
  const plan = [];

  const takeWord = (type) => {
    if (!words.length) return false;
    plan.push({ item: words.shift(), type });
    return true;
  };
  const takePhrase = (type) => {
    if (!phrases.length) return false;
    plan.push({ item: phrases.shift(), type });
    return true;
  };

  // Reserve one single-token word for the letter question.
  const letterIndex = words.findIndex((item) => !item.en.includes(" "));
  const letterWord = letterIndex >= 0 ? words.splice(letterIndex, 1)[0] : null;

  if (!takeWord(Q.LISTEN_WORD)) takePhrase(Q.LISTEN_PHRASE);
  if (letterWord) plan.push({ item: letterWord, type: Q.MISSING_LETTER });
  else if (!takeWord(Q.MEANING_WORD)) takePhrase(Q.PHRASE_MEANING);
  if (!takeWord(Q.LISTEN_MEANING)) takePhrase(Q.LISTEN_PHRASE);
  if (!takeWord(Q.MEANING_WORD)) takePhrase(Q.PHRASE_MEANING);
  if (phrases.length) {
    takePhrase(ctx.rng() < 0.5 ? Q.LISTEN_PHRASE : Q.PHRASE_MEANING);
  } else {
    takeWord(Q.MEANING_WORD);
  }

  if (sentences.length) {
    const sentence = sentences[0];
    const type = ctx.rng() < 0.5 ? Q.SENTENCE_WORD : Q.SENTENCE_MEANING;
    plan.splice(Math.min(2, plan.length), 0, { item: sentence, type });
  }

  const questions = [];
  for (let i = 0; i < plan.length; i++) {
    const questionCtx = {
      catalog: ctx.catalog,
      learnedSet: ctx.learnedSet || new Set(),
      level: ctx.level,
      optionCount: ctx.optionCount,
      rng: ctx.rng,
      index: i + 1,
      total: plan.length,
    };
    let question = buildQuestion(plan[i].item, plan[i].type, questionCtx);
    if (!question && plan[i].type === Q.MISSING_LETTER) {
      question = buildQuestion(plan[i].item, Q.FIRST_LETTER, questionCtx);
    }
    if (!question) {
      const fallback =
        plan[i].item.type === "phrase"
          ? Q.PHRASE_MEANING
          : plan[i].item.type === "sentence"
            ? Q.SENTENCE_MEANING
            : Q.LISTEN_MEANING;
      question = buildQuestion(plan[i].item, fallback, questionCtx);
    }
    if (question) questions.push(question);
  }

  if (questions.length < 3) return null;

  // Repair quotas if a question had to be dropped.
  if (countTypes(questions, ENGLISH_OPTION_TYPES) < 2) {
    for (let i = 0; i < questions.length; i++) {
      const question = questions[i];
      if (question.type !== Q.LISTEN_MEANING) continue;
      const next = buildQuestion(question.item, Q.MEANING_WORD, {
        catalog: ctx.catalog,
        learnedSet: ctx.learnedSet || new Set(),
        level: ctx.level,
        optionCount: ctx.optionCount,
        rng: ctx.rng,
        index: i + 1,
        total: questions.length,
      });
      if (replaceQuestion(questions, i, next)) break;
    }
  }

  if (countTypes(questions, LISTENING_TYPES) < 1) {
    for (let i = 0; i < questions.length; i++) {
      const question = questions[i];
      if (question.type !== Q.MEANING_WORD) continue;
      const next = buildQuestion(question.item, Q.LISTEN_WORD, {
        catalog: ctx.catalog,
        learnedSet: ctx.learnedSet || new Set(),
        level: ctx.level,
        optionCount: ctx.optionCount,
        rng: ctx.rng,
        index: i + 1,
        total: questions.length,
      });
      if (replaceQuestion(questions, i, next)) break;
    }
  }

  if (countTypes(questions, CHINESE_OPTION_TYPES) < 1) {
    for (let i = 0; i < questions.length; i++) {
      const question = questions[i];
      if (question.type !== Q.MEANING_WORD) continue;
      const next = buildQuestion(question.item, Q.LISTEN_MEANING, {
        catalog: ctx.catalog,
        learnedSet: ctx.learnedSet || new Set(),
        level: ctx.level,
        optionCount: ctx.optionCount,
        rng: ctx.rng,
        index: i + 1,
        total: questions.length,
      });
      if (replaceQuestion(questions, i, next)) break;
    }
  }

  return questions;
}
