// tools/export-audio-manifest.mjs - Build the English audio manifest from data modules.
// Usage: node tools/export-audio-manifest.mjs [OUT_JSON]
// The manifest lists every English clip that must exist, plus the phoneme
// carrier plan. tools/gen-audio.py reads it.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { levels } from "../EnglishLearning_BP/scripts/vocab/index.js";
import { getAudioKey } from "../EnglishLearning_BP/scripts/audioKeys.js";
import { phrasesByLevel } from "../EnglishLearning_BP/scripts/phraseData.js";
import { getPhraseAudioKey } from "../EnglishLearning_BP/scripts/phraseAudio.js";
import { allSituations } from "../EnglishLearning_BP/scripts/sentenceData.js";
import { getSentenceAudioKey } from "../EnglishLearning_BP/scripts/sentenceAudio.js";
import { PHONICS_WORDS, PHONICS_SOUNDS } from "../EnglishLearning_BP/scripts/phonicsData.js";
import { displayWord } from "../EnglishLearning_BP/scripts/quizText.js";
import { INTRO_PAGES, PARENT_PAGES } from "../EnglishLearning_BP/scripts/phonicsIntroData.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = process.argv[2] || path.join(HERE, "audio-manifest.json");

/** Words the neural voice can misread. The replacement has the same sound. */
const PRONUNCIATION_OVERRIDES = {
  bow_en: "bough",
  lead_en: "led",
};

const items = [];
const seen = new Map();

function add(key, text, kind) {
  if (seen.has(key)) {
    if (seen.get(key).text !== text) {
      throw new Error(`key conflict for ${key}: ${seen.get(key).text} vs ${text}`);
    }
    return;
  }
  const entry = { key, text: PRONUNCIATION_OVERRIDES[key] || text, kind };
  if (PRONUNCIATION_OVERRIDES[key]) entry.spokenAs = PRONUNCIATION_OVERRIDES[key];
  seen.set(key, entry);
  items.push(entry);
}

// ---- vocabulary words
for (const level of levels) {
  for (const category of ["entities", "blocks", "items"]) {
    for (const word of level[category] || []) {
      add(getAudioKey(word.id, category) + "_en", displayWord(word.en), "word");
    }
  }
}

// ---- phrases
for (const levelKey of Object.keys(phrasesByLevel)) {
  for (const phrase of phrasesByLevel[levelKey]) {
    add(getPhraseAudioKey(phrase.en) + "_en", phrase.en, "phrase");
  }
}

// ---- situation lines
for (const situation of allSituations) {
  situation.lines.forEach((line, index) => {
    add(getSentenceAudioKey(situation.id, index, "en"), line.en, "sentence");
  });
}

// ---- phonics words
for (const word of PHONICS_WORDS) {
  add(word.audio + "_en", word.en, "phonicsWord");
}

// ---- guide narration, spoken by the Chinese voice
for (const page of INTRO_PAGES.concat(PARENT_PAGES)) {
  add(page.narration, page.say, "narration");
}

// ---- phoneme carriers
// mode:
//   whole   keep the whole spoken word
//   final   keep from the end of the last vowel to the end of speech
//   initial keep from the start of speech to the start of the first vowel
//   stop    like initial, plus a short vowel tail, so the burst is audible
//   medial  keep the vowel span between two voiceless consonants
//   vowel   keep from the start of the first vowel to the end of speech
// span: character indexes inside the carrier transcript that carry the sound.
const CARRIERS = {
  s: { text: "hiss", mode: "final", span: [2, 3], alt: { text: "bus", mode: "final", span: [2, 2] } },
  a: { text: "cat", mode: "medial", span: [1, 1], alt: { text: "hat", mode: "medial", span: [1, 1] } },
  t: { text: "tuh", mode: "stop", span: [0, 0], alt: { text: "tap", mode: "initial", span: [0, 0] } },
  i: { text: "sit", mode: "medial", span: [1, 1], alt: { text: "tip", mode: "medial", span: [1, 1] } },
  p: { text: "puh", mode: "stop", span: [0, 0], alt: { text: "pan", mode: "initial", span: [0, 0] } },
  n: { text: "sun", mode: "final", span: [2, 2], alt: { text: "ten", mode: "final", span: [2, 2] } },

  k: { text: "kuh", mode: "stop", span: [0, 0], alt: { text: "cup", mode: "initial", span: [0, 0] } },
  e: { text: "set", mode: "medial", span: [1, 1], alt: { text: "net", mode: "medial", span: [1, 1] } },
  h: { text: "huh", mode: "whole", span: [0, 2], gateClass: "vowel", alt: { text: "hat", mode: "initial", span: [0, 0] } },
  r: { text: "red", mode: "initial", span: [0, 0], onsetDropDb: 12, alt: { text: "run", mode: "initial", span: [0, 0], onsetDropDb: 12 } },
  m: { text: "hum", mode: "final", span: [2, 2], alt: { text: "ram", mode: "final", span: [2, 2] } },
  d: { text: "duh", mode: "stop", span: [0, 0], alt: { text: "den", mode: "initial", span: [0, 0] } },

  g: { text: "guh", mode: "stop", span: [0, 0], alt: { text: "gap", mode: "initial", span: [0, 0] } },
  o: { text: "hot", mode: "medial", span: [1, 1], alt: { text: "pot", mode: "medial", span: [1, 1] } },
  u: { text: "cup", mode: "medial", span: [1, 1], alt: { text: "cut", mode: "medial", span: [1, 1] } },
  l: { text: "ball", mode: "final", span: [2, 3], alt: { text: "bell", mode: "final", span: [2, 3] } },
  f: { text: "off", mode: "final", span: [1, 2], alt: { text: "if", mode: "final", span: [1, 1] } },
  b: { text: "buh", mode: "stop", span: [0, 0], alt: { text: "bat", mode: "initial", span: [0, 0] } },

  ai: { text: "cake", mode: "medial", span: [1, 1], alt: { text: "say", mode: "vowel", span: [1, 2] } },
  j: { text: "juh", mode: "stop", span: [0, 0], alt: { text: "jam", mode: "initial", span: [0, 0] } },
  oa: { text: "coat", mode: "medial", span: [1, 2], alt: { text: "go", mode: "vowel", span: [1, 1] } },
  ie: { text: "tie", mode: "vowel", span: [1, 2], alt: { text: "pie", mode: "vowel", span: [1, 2] } },
  ee: { text: "see", mode: "vowel", span: [1, 2], alt: { text: "key", mode: "vowel", span: [1, 2] } },
  or: { text: "four", mode: "vowel", span: [1, 3], alt: { text: "fork", mode: "medial", span: [1, 1] } },

  z: { text: "buzz", mode: "final", span: [2, 3], alt: { text: "is", mode: "final", span: [1, 1] } },
  w: { text: "wet", mode: "initial", span: [0, 0], onsetDropDb: 12, alt: { text: "win", mode: "initial", span: [0, 0], onsetDropDb: 12 } },
  ng: { text: "sing", mode: "final", span: [2, 3], alt: { text: "long", mode: "final", span: [2, 3] } },
  v: { text: "have", mode: "final", span: [2, 3], alt: { text: "give", mode: "final", span: [2, 3] } },
  oo_short: { text: "put", mode: "medial", span: [1, 1], alt: { text: "took", mode: "medial", span: [1, 1] } },
  oo_long: { text: "two", mode: "vowel", span: [2, 2], alt: { text: "zoo", mode: "vowel", span: [1, 2] } },

  y: { text: "yes", mode: "initial", span: [0, 0], onsetDropDb: 12, alt: { text: "yam", mode: "initial", span: [0, 0], onsetDropDb: 12 } },
  x: { text: "box", mode: "final", span: [2, 2], alt: { text: "six", mode: "final", span: [2, 2] } },
  ch: { text: "chuh", mode: "stop", span: [0, 1], alt: { text: "chin", mode: "initial", span: [0, 1] } },
  sh: { text: "wash", mode: "final", span: [2, 3], alt: { text: "fish", mode: "final", span: [2, 3] } },
  th_voiced: { text: "breathe", mode: "final", span: [4, 5], alt: { text: "smooth", mode: "final", span: [4, 5] } },
  th_unvoiced: { text: "math", mode: "final", span: [2, 3], alt: { text: "bath", mode: "final", span: [2, 3] } },

  qu: { text: "quit", mode: "initial", span: [0, 1], onsetDropDb: 12, alt: { text: "quick", mode: "initial", span: [0, 1], onsetDropDb: 12 } },
  ou: { text: "out", mode: "vowel", span: [0, 1], alt: { text: "cow", mode: "vowel", span: [0, 2] } },
  oi: { text: "joy", mode: "vowel", span: [1, 2], alt: { text: "boy", mode: "vowel", span: [1, 2] } },
  ue: { text: "shoe", mode: "vowel", span: [2, 3], alt: { text: "blue", mode: "vowel", span: [2, 3] } },
  er: { text: "fur", mode: "vowel", span: [1, 2], alt: { text: "her", mode: "vowel", span: [1, 2] } },
  ar: { text: "car", mode: "vowel", span: [1, 2], alt: { text: "star", mode: "vowel", span: [2, 3] } },
};

/** Duration gates in milliseconds, by sound class. */
const CLASS_GATES = {
  fricative: { min: 120, max: 900 },
  nasal: { min: 120, max: 900 },
  liquid: { min: 100, max: 700 },
  glide: { min: 100, max: 600 },
  stop: { min: 120, max: 500 },
  vowel: { min: 200, max: 900 },
};

const SOUND_CLASS = {
  s: "fricative", z: "fricative", sh: "fricative", f: "fricative", v: "fricative",
  th_voiced: "fricative", th_unvoiced: "fricative", h: "fricative",
  m: "nasal", n: "nasal", ng: "nasal",
  l: "liquid", r: "liquid",
  w: "glide", y: "glide",
  t: "stop", p: "stop", k: "stop", d: "stop", g: "stop", b: "stop",
  ch: "stop", j: "stop", qu: "stop", x: "stop",
  a: "vowel", e: "vowel", i: "vowel", o: "vowel", u: "vowel",
  ai: "vowel", oa: "vowel", ie: "vowel", ee: "vowel", or: "vowel",
  oo_short: "vowel", oo_long: "vowel", ou: "vowel", oi: "vowel",
  ue: "vowel", er: "vowel", ar: "vowel",
};

const phonemes = [];
for (const sound of PHONICS_SOUNDS) {
  const carrier = CARRIERS[sound.id];
  if (!carrier) throw new Error("no carrier for sound " + sound.id);
  const soundClass = SOUND_CLASS[sound.id];
  if (!soundClass) throw new Error("no class for sound " + sound.id);
  phonemes.push({
    key: sound.audio,
    id: sound.id,
    ipa: sound.ipa,
    grapheme: sound.grapheme,
    class: soundClass,
    gates: CLASS_GATES[soundClass],
    carrier,
  });
}

const manifest = {
  voice: "en-US-EmmaNeural",
  voices: { default: "en-US-EmmaNeural", narration: "zh-CN-XiaoxiaoNeural" },
  rates: {
    word: "-15%",
    phrase: "-15%",
    sentence: "-15%",
    phonicsWord: "-15%",
    phoneme: "-30%",
    narration: "-5%",
  },
  // Target matches the measured speech-region loudness of the existing Chinese
  // clips: median -19.05 LUFS over an 80 clip sample.
  loudness: { targetLufs: -19.0, maxTruePeak: -1.5 },
  // Conservative margins: weak word onsets and releases sit below -35 dB.
  trim: { headMs: 60, tailMs: 180 },
  items,
  phonemes,
};

fs.writeFileSync(OUT, JSON.stringify(manifest, null, 2) + "\n");
console.log("items", items.length, "phonemes", phonemes.length, "->", OUT);
const byKind = {};
for (const item of items) byKind[item.kind] = (byKind[item.kind] || 0) + 1;
console.log(byKind);
console.log("overrides", items.filter((item) => item.spokenAs).map((item) => item.key + "=" + item.spokenAs));
