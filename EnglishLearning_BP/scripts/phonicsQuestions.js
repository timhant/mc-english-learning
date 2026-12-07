// phonicsQuestions.js - Question generation for phonics lessons.
// Pure module. Randomness is injected through `rng`.

import { PHONICS_SOUNDS, SOUND_BY_ID, getSound } from "./phonicsData.js";
import { graphemeSequence, ipaSequence, blankedSpelling } from "./phonicsText.js";
import { mulberry32 } from "./quizQuestions.js";
import { MODE_ADULT } from "./phonicsCodec.js";

export const PQ = Object.freeze({
  SOUND: "SOUND",
  FIRST: "FIRST",
  BLEND: "BLEND",
  MISSING: "MISSING",
  DICTATION: "DICTATION",
});

const VOWELS = ["a", "e", "i", "o", "u"];

const CONFUSION = Object.freeze({
  s: ["z", "sh", "x"],
  a: ["e", "u", "ai"],
  t: ["d", "p", "k"],
  i: ["e", "a", "ie"],
  p: ["b", "t", "d"],
  n: ["m", "l", "ng"],
  k: ["g", "qu", "t"],
  e: ["i", "a", "ai"],
  h: ["f", "s", "w"],
  r: ["l", "w", "er"],
  m: ["n", "w", "b"],
  d: ["t", "b", "g"],
  g: ["k", "j", "d"],
  o: ["u", "a", "oa"],
  u: ["o", "a", "e"],
  l: ["r", "n", "w"],
  f: ["v", "th_unvoiced", "h"],
  b: ["p", "d", "v"],
  ai: ["ee", "ie", "e"],
  j: ["ch", "y", "g"],
  oa: ["oo_long", "ou", "o"],
  ie: ["ai", "ee", "i"],
  ee: ["ie", "e", "ai"],
  or: ["ar", "er", "oa"],
  z: ["s", "j", "v"],
  w: ["v", "r", "u"],
  ng: ["n", "m", "k"],
  v: ["f", "b", "w"],
  oo_short: ["oo_long", "u", "o"],
  oo_long: ["oo_short", "ue", "oa"],
  y: ["j", "i", "w"],
  x: ["s", "k", "z"],
  ch: ["sh", "j", "t"],
  sh: ["ch", "s", "th_unvoiced"],
  th_voiced: ["th_unvoiced", "d", "z"],
  th_unvoiced: ["th_voiced", "s", "f"],
  qu: ["k", "w", "kw"],
  ou: ["oa", "oo_long", "o"],
  oi: ["or", "ie", "oo_short"],
  ue: ["oo_long", "u", "oa"],
  er: ["or", "ar", "r"],
  ar: ["or", "er", "a"],
});

const BODY = Object.freeze({
  [PQ.SOUND]: "§7听一听，选择对应的字母或字母组合§r",
  [PQ.FIRST]: "§7听单词，选择第一个音§r",
  [PQ.BLEND]: "§7听三个音，选出拼出来的词§r",
  [PQ.MISSING]: "§7听单词，补全缺的字母§r",
  [PQ.DICTATION]: "§7听单词，输入完整拼写§r",
});

export function shuffle(list, rng) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

function pick(list, rng) {
  return list[Math.floor(rng() * list.length)];
}

function labelOf(soundId) {
  const sound = SOUND_BY_ID.get(String(soundId));
  return sound ? sound.grapheme : String(soundId);
}

function uniqueLabels(correct, candidates, rng, count) {
  const seen = new Set([correct]);
  const pool = [];
  for (const candidate of candidates) {
    const label = String(candidate);
    if (!label || seen.has(label)) continue;
    seen.add(label);
    pool.push(label);
  }
  const shuffled = shuffle(pool, rng);
  const options = [correct].concat(shuffled.slice(0, Math.max(0, count - 1)));
  const final = shuffle(options, rng);
  return { options: final, correctIndex: final.indexOf(correct) };
}

function soundCandidates(soundId) {
  const ids = CONFUSION[soundId] || [];
  const fromConfusion = ids.map(labelOf).filter(Boolean);
  const fromAll = PHONICS_SOUNDS.map((sound) => sound.grapheme);
  return fromConfusion.concat(fromAll);
}

export function buildSoundQuestion(sound, rng) {
  if (!sound) return null;
  const { options, correctIndex } = uniqueLabels(
    sound.grapheme,
    soundCandidates(sound.id),
    rng,
    3
  );
  return {
    type: PQ.SOUND,
    body: BODY[PQ.SOUND],
    options,
    correctIndex,
    audio: { kind: "phoneme", id: sound.id },
    feedback: sound.grapheme + " = " + sound.ipa,
    soundId: sound.id,
  };
}

export function buildFirstQuestion(word, rng) {
  if (!word || !word.phonemes || !word.phonemes.length) return null;
  const sound = getSound(word.phonemes[0]);
  if (!sound) return null;
  const { options, correctIndex } = uniqueLabels(
    sound.grapheme,
    soundCandidates(sound.id),
    rng,
    3
  );
  return {
    type: PQ.FIRST,
    body: BODY[PQ.FIRST],
    options,
    correctIndex,
    audio: { kind: "word", word },
    feedback: word.en + " 的第一个音是 " + sound.grapheme + " " + sound.ipa,
    word,
  };
}

export function buildBlendQuestion(word, pool, rng) {
  if (!word) return null;
  const source = (pool && pool.length ? pool : [word]).filter((item) => item.en !== word.en);
  const sameRime = source.filter(
    (item) => item.en.length === word.en.length && item.en.slice(-2) === word.en.slice(-2)
  );
  const sameLength = source.filter((item) => item.en.length === word.en.length);
  const candidates = shuffle(sameRime, rng)
    .concat(shuffle(sameLength, rng))
    .concat(shuffle(source, rng))
    .map((item) => item.en);
  const { options, correctIndex } = uniqueLabels(word.en, candidates, rng, 3);
  return {
    type: PQ.BLEND,
    body: BODY[PQ.BLEND],
    options,
    correctIndex,
    audio: { kind: "blend", word },
    feedback: ipaSequence(word.phonemes) + " → " + word.en + " = " + word.cn,
    word,
  };
}

export function buildMissingQuestion(word, rng) {
  if (!word) return null;
  const indexes = [];
  for (let i = 0; i < word.en.length; i++) {
    if (VOWELS.includes(word.en[i])) indexes.push(i);
  }
  if (!indexes.length) return null;

  const notFirst = indexes.filter((i) => i > 0);
  const index = pick(notFirst.length ? notFirst : indexes, rng);
  const answer = word.en[index];
  const candidates = [answer].concat(
    (CONFUSION[answer] || []).map(labelOf),
    VOWELS,
    "ai",
    "ee",
    "oa",
    "ie",
    "ou",
    "oi"
  );
  const { options, correctIndex } = uniqueLabels(answer, candidates, rng, 3);
  return {
    type: PQ.MISSING,
    body: BODY[PQ.MISSING] + "\n\n§f" + blankedSpelling(word.en, index, 1) + "§r",
    options,
    correctIndex,
    audio: { kind: "word", word },
    feedback: word.en + " = " + word.cn + "\n" + ipaSequence(word.phonemes),
    word,
  };
}

export function buildDictationQuestion(word) {
  if (!word) return null;
  return {
    type: PQ.DICTATION,
    body: BODY[PQ.DICTATION],
    options: [],
    correctIndex: -1,
    answer: word.en,
    audio: { kind: "word", word },
    feedback: word.en + " = " + word.cn + "\n" + ipaSequence(word.phonemes),
    word,
  };
}

/** Build five questions for a lesson. */
export function buildLessonQuestions(lesson, mode, rng) {
  const random = rng || Math.random;
  const sounds = (lesson.sounds || []).map(getSound).filter(Boolean);
  const words = shuffle((lesson.words || []).slice(), random);
  const used = new Set();
  let cursor = 0;

  function takeWord() {
    for (let step = 0; step < words.length; step++) {
      const item = words[(cursor + step) % words.length];
      if (!used.has(item.en)) {
        used.add(item.en);
        cursor = (cursor + step + 1) % words.length;
        return item;
      }
    }
    return words[0];
  }

  const questions = [];
  const first = sounds.length ? pick(sounds, random) : null;
  if (first) questions.push(buildSoundQuestion(first, random));
  else questions.push(buildFirstQuestion(takeWord(), random));

  function missingOrBlend() {
    const word = takeWord();
    return buildMissingQuestion(word, random) || buildBlendQuestion(word, lesson.words, random);
  }

  if (mode === MODE_ADULT) {
    questions.push(buildFirstQuestion(takeWord(), random));
    questions.push(buildBlendQuestion(takeWord(), lesson.words, random));
    questions.push(missingOrBlend());
    questions.push(buildDictationQuestion(takeWord()));
  } else {
    if (sounds.length > 1) {
      let second = pick(sounds, random);
      if (second.id === first.id) {
        second = sounds[(sounds.indexOf(first) + 1) % sounds.length];
      }
      questions.push(buildSoundQuestion(second, random));
    } else {
      questions.push(buildFirstQuestion(takeWord(), random));
    }
    questions.push(buildFirstQuestion(takeWord(), random));
    questions.push(buildBlendQuestion(takeWord(), lesson.words, random));
    questions.push(missingOrBlend());
  }

  return questions.filter(Boolean).slice(0, 5);
}

/** Five dictation questions from a word pool. */
export function buildDictationSession(words, rng) {
  const random = rng || Math.random;
  const pool = shuffle((words || []).slice(), random);
  return pool.slice(0, 5).map((word) => buildDictationQuestion(word)).filter(Boolean);
}

export function seeded(seed) {
  return mulberry32(seed);
}
