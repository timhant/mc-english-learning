// phonicsIntroData.js - Text and demo plan for the getting started guide.
// Pure data module. No @minecraft/server imports, so Node tests can load it.

import { PHONICS_WORDS } from "./phonicsData.js";

/** First few phonics words that contain a sound. */
export function exampleWordsForSound(soundId, count) {
  const out = [];
  for (const word of PHONICS_WORDS) {
    if (!word.phonemes.includes(soundId)) continue;
    out.push(word);
    if (out.length >= (count || 3)) break;
  }
  return out;
}

/** Find a phonics word by its English spelling. */
export function findPhonicsWord(en) {
  const target = String(en).toLowerCase();
  for (const word of PHONICS_WORDS) {
    if (String(word.en).toLowerCase() === target) return word;
  }
  return null;
}

/**
 * One page of the guide.
 * demo kinds:
 *   sounds  play a list of phonemes, one after another
 *   words   play a list of whole words
 *   blend   play one word as separate sounds, then the whole word
 *   try     a three question practice
 */
export const INTRO_PAGES = Object.freeze([
  {
    id: "what",
    title: "什么是自然拼读",
    lines: [
      "看到字母，就知道它怎么读。",
      "不用背整个单词，只要学会字母的声音。",
    ],
    narration: "tutorial.what_cn",
    say: "自然拼读，就是看到字母，就知道它怎么读。不用背整个单词，只要学会字母的声音。",
    demo: null,
  },
  {
    id: "phoneme",
    title: "什么是音素",
    lines: [
      "英语有 42 个最小的声音，叫音素。",
      "字母只是把声音写下来的样子。",
      "听一听下面三个音素。",
    ],
    narration: "tutorial.phoneme_cn",
    say: "英语有四十二个最小的声音，叫音素。字母只是把声音写下来的样子。听一听下面三个音素。",
    demo: { kind: "sounds", ids: ["s", "a", "t"] },
  },
  {
    id: "letters",
    title: "字母不等于声音",
    lines: [
      "同一个字母组合，可能有不同读法。",
      "oo 在 moon 里读长音，在 book 里读短音。",
    ],
    narration: "tutorial.letters_cn",
    say: "同一个字母组合，可能有不同读法。两个 o 在 moon 里读长音，在 book 里读短音。",
    demo: { kind: "words", words: ["moon", "book"] },
  },
  {
    id: "blend",
    title: "怎么拼成一个词",
    lines: [
      "把几个音连起来，就是一个词。",
      "s、a、t 连起来读，就是 sat。",
      "先听分开的音，再听整个词。",
    ],
    narration: "tutorial.blend_cn",
    say: "把几个音连起来，就是一个词。先听分开的音，再听整个词。",
    demo: { kind: "blend", word: "sat" },
  },
  {
    id: "how",
    title: "我们怎么学",
    lines: [
      "第一步 学：听每个音，看口型提示。",
      "第二步 练：每课做五道题。",
      "第三步 复习：答错的词会再出现。",
    ],
    narration: "tutorial.how_cn",
    say: "我们分三步学。第一步学，听每个音。第二步练，每课做五道题。第三步复习，答错的词会再出现。",
    demo: null,
  },
  {
    id: "try",
    title: "试一试",
    lines: [
      "听声音，选出正确的字母。",
      "答对三题就可以开始学习。",
    ],
    narration: "tutorial.try_cn",
    say: "现在试一试。听声音，选出正确的字母。答对三题，就可以开始学习。",
    demo: { kind: "try", ids: ["s", "a", "t"] },
  },
  {
    id: "done",
    title: "入门完成",
    lines: [
      "你已经知道自然拼读是什么了。",
      "现在从第 1 课开始吧。",
    ],
    narration: "tutorial.done_cn",
    say: "你已经知道自然拼读是什么了。现在从第一课开始吧。",
    demo: null,
  },
]);

export const PARENT_PAGES = Object.freeze([
  {
    id: "method",
    title: "家长说明：怎么陪",
    lines: [
      "每次 5 到 10 分钟，不要一次学太久。",
      "先听一遍，再让孩子跟着读一遍。",
      "不要急着纠正发音，先让孩子敢说。",
      "孩子读对了，具体表扬他哪里读对了。",
    ],
    narration: "tutorial.parent_method_cn",
    say: "每次五到十分钟，不要一次学太久。先听一遍，再让孩子跟着读一遍。不要急着纠正发音，先让孩子敢说。孩子读对了，具体表扬他哪里读对了。",
  },
  {
    id: "review",
    title: "家长说明：复习",
    lines: [
      "答错的词会自动进入复习。",
      "复习在万能卡的“开始复习”里。",
      "忘记是正常的，重复出现就会记住。",
      "每天复习一次，比周末补一次更有效。",
    ],
    narration: "tutorial.parent_review_cn",
    say: "答错的词会自动进入复习。复习在万能卡的开始复习里。忘记是正常的，重复出现就会记住。每天复习一次，比周末补一次更有效。",
  },
]);

/** The three practice sounds in the try step, in order. */
export const TRY_SOUND_IDS = Object.freeze(["s", "a", "t"]);

/** Sound table page size. */
export const SOUND_TABLE_PAGE_SIZE = 9;

/** Narration clip keys for every guide page. */
export function narrationKeys() {
  const keys = [];
  for (const page of INTRO_PAGES) keys.push(page.narration);
  for (const page of PARENT_PAGES) keys.push(page.narration);
  return keys;
}
