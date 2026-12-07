// phonicsData.js - Phonics curriculum data.
// Pure data module. No @minecraft/server imports, so Node tests can load it.

/**
 * The 42 letter sounds in Jolly Phonics order.
 * `audio` is the sound definition key without the "eng." prefix.
 * `tip` is a short Chinese mouth-position hint.
 */
export const PHONICS_SOUNDS = Object.freeze([
  { id: "s", grapheme: "s", ipa: "/s/", audio: "ph_s", group: 1, sustained: true, tip: "像蛇的嘶嘶声，牙齿靠近，声带不振动。" },
  { id: "a", grapheme: "a", ipa: "/æ/", audio: "ph_a", group: 1, sustained: false, tip: "嘴巴张大，舌位低，声音短。" },
  { id: "t", grapheme: "t", ipa: "/t/", audio: "ph_t", group: 1, sustained: false, tip: "舌尖抵住上齿龈，突然放开。" },
  { id: "i", grapheme: "i", ipa: "/ɪ/", audio: "ph_i", group: 1, sustained: false, tip: "嘴角向两边，声音短。" },
  { id: "p", grapheme: "p", ipa: "/p/", audio: "ph_p", group: 1, sustained: false, tip: "双唇闭合，突然放开。" },
  { id: "n", grapheme: "n", ipa: "/n/", audio: "ph_n", group: 1, sustained: true, tip: "舌尖抵住上齿龈，气流从鼻子出。" },

  { id: "k", grapheme: "c k", ipa: "/k/", audio: "ph_k", group: 2, sustained: false, tip: "舌根抵住软腭，突然放开。" },
  { id: "e", grapheme: "e", ipa: "/ɛ/", audio: "ph_e", group: 2, sustained: false, tip: "嘴巴半开，舌位中前。" },
  { id: "h", grapheme: "h", ipa: "/h/", audio: "ph_h", group: 2, sustained: true, tip: "像哈气，声带不振动。" },
  { id: "r", grapheme: "r", ipa: "/ɹ/", audio: "ph_r", group: 2, sustained: true, tip: "舌尖卷起，不碰任何地方。" },
  { id: "m", grapheme: "m", ipa: "/m/", audio: "ph_m", group: 2, sustained: true, tip: "双唇闭合，气流从鼻子出。" },
  { id: "d", grapheme: "d", ipa: "/d/", audio: "ph_d", group: 2, sustained: false, tip: "舌尖抵住上齿龈，突然放开。" },

  { id: "g", grapheme: "g", ipa: "/ɡ/", audio: "ph_g", group: 3, sustained: false, tip: "舌根抵住软腭，突然放开。" },
  { id: "o", grapheme: "o", ipa: "/ɑ/", audio: "ph_o", group: 3, sustained: false, tip: "嘴巴张大，舌位低，美式短 o。" },
  { id: "u", grapheme: "u", ipa: "/ʌ/", audio: "ph_u", group: 3, sustained: false, tip: "嘴巴半开，舌位中央。" },
  { id: "l", grapheme: "l", ipa: "/l/", audio: "ph_l", group: 3, sustained: true, tip: "舌尖抵住上齿龈，气流从两侧出。" },
  { id: "f", grapheme: "f", ipa: "/f/", audio: "ph_f", group: 3, sustained: true, tip: "上齿轻触下唇，气流摩擦。" },
  { id: "b", grapheme: "b", ipa: "/b/", audio: "ph_b", group: 3, sustained: false, tip: "双唇闭合，突然放开。" },

  { id: "ai", grapheme: "ai", ipa: "/eɪ/", audio: "ph_ai", group: 4, sustained: false, tip: "从 /e/ 滑到 /ɪ/。" },
  { id: "j", grapheme: "j", ipa: "/dʒ/", audio: "ph_j", group: 4, sustained: false, tip: "像“知”但不卷舌，声带振动。" },
  { id: "oa", grapheme: "oa", ipa: "/oʊ/", audio: "ph_oa", group: 4, sustained: false, tip: "从 /o/ 滑到 /ʊ/。" },
  { id: "ie", grapheme: "ie", ipa: "/aɪ/", audio: "ph_ie", group: 4, sustained: false, tip: "从 /a/ 滑到 /ɪ/。" },
  { id: "ee", grapheme: "ee", ipa: "/iː/", audio: "ph_ee", group: 4, sustained: false, tip: "嘴角向两边，声音长。" },
  { id: "or", grapheme: "or", ipa: "/ɔːr/", audio: "ph_or", group: 4, sustained: false, tip: "嘴巴圆，舌位后。" },

  { id: "z", grapheme: "z", ipa: "/z/", audio: "ph_z", group: 5, sustained: true, tip: "像蜜蜂的嗡嗡声，声带振动。" },
  { id: "w", grapheme: "w", ipa: "/w/", audio: "ph_w", group: 5, sustained: false, tip: "双唇收圆，快速滑开。" },
  { id: "ng", grapheme: "ng", ipa: "/ŋ/", audio: "ph_ng", group: 5, sustained: true, tip: "舌根抵住软腭，气流从鼻子出。" },
  { id: "v", grapheme: "v", ipa: "/v/", audio: "ph_v", group: 5, sustained: true, tip: "上齿轻触下唇，声带振动。" },
  { id: "oo_short", grapheme: "oo", ipa: "/ʊ/", audio: "ph_oo_short", group: 5, sustained: false, tip: "嘴巴微圆，声音短。" },
  { id: "oo_long", grapheme: "oo", ipa: "/uː/", audio: "ph_oo_long", group: 5, sustained: false, tip: "嘴巴收圆，声音长。" },

  { id: "y", grapheme: "y", ipa: "/j/", audio: "ph_y", group: 6, sustained: false, tip: "舌位高，快速滑开。" },
  { id: "x", grapheme: "x", ipa: "/ks/", audio: "ph_x", group: 6, sustained: false, tip: "/k/ 和 /s/ 连读。" },
  { id: "ch", grapheme: "ch", ipa: "/tʃ/", audio: "ph_ch", group: 6, sustained: false, tip: "像“吃”但不卷舌，送气。" },
  { id: "sh", grapheme: "sh", ipa: "/ʃ/", audio: "ph_sh", group: 6, sustained: true, tip: "像“诗”但不卷舌。" },
  { id: "th_voiced", grapheme: "th", ipa: "/ð/", audio: "ph_th_voiced", group: 6, sustained: true, tip: "舌尖轻触上齿，声带振动。" },
  { id: "th_unvoiced", grapheme: "th", ipa: "/θ/", audio: "ph_th_unvoiced", group: 6, sustained: true, tip: "舌尖轻触上齿，气流摩擦。" },

  { id: "qu", grapheme: "qu", ipa: "/kw/", audio: "ph_qu", group: 7, sustained: false, tip: "/k/ 和 /w/ 连读。" },
  { id: "ou", grapheme: "ou", ipa: "/aʊ/", audio: "ph_ou", group: 7, sustained: false, tip: "从 /a/ 滑到 /ʊ/。" },
  { id: "oi", grapheme: "oi", ipa: "/ɔɪ/", audio: "ph_oi", group: 7, sustained: false, tip: "从 /ɔ/ 滑到 /ɪ/。" },
  { id: "ue", grapheme: "ue", ipa: "/uː/", audio: "ph_ue", group: 7, sustained: false, tip: "嘴巴收圆，声音长。" },
  { id: "er", grapheme: "er", ipa: "/ɜːr/", audio: "ph_er", group: 7, sustained: false, tip: "舌尖卷起，声带振动。" },
  { id: "ar", grapheme: "ar", ipa: "/ɑːr/", audio: "ph_ar", group: 7, sustained: false, tip: "嘴巴张大，舌位后。" },
]);

export const SOUND_BY_ID = new Map(PHONICS_SOUNDS.map((sound) => [sound.id, sound]));

function word(en, cn, phonemes, opts = {}) {
  return {
    en,
    cn,
    phonemes: String(phonemes).split(/\s+/).filter(Boolean),
    audio: opts.audio || en,
    vocabId: opts.vocabId || "",
  };
}

function lesson(id, level, index, title, sounds, families, tip, words) {
  return { id, level, index, title, sounds, families, tip, words };
}

export const PHONICS_LESSONS = Object.freeze([
  lesson("g1", 1, 1, "第 1 组：s a t i p n", ["s", "a", "t", "i", "p", "n"], [],
    "先读每个音，再连起来。sat 就是 s - a - t。", [
      word("sat", "坐（过去式）", "s a t"),
      word("sit", "坐", "s i t"),
      word("tap", "轻拍", "t a p"),
      word("pin", "别针", "p i n"),
      word("nap", "小睡", "n a p"),
      word("tin", "锡罐", "t i n"),
      word("pan", "平底锅", "p a n"),
      word("sip", "小口喝", "s i p"),
      word("tip", "尖端", "t i p"),
      word("tan", "棕褐色", "t a n"),
    ]),

  lesson("g2", 1, 2, "第 2 组：c k e h r m d", ["k", "e", "h", "r", "m", "d"], [],
    "c 和 k 发同一个音。cat 和 kid 都用这个音。", [
      word("cat", "猫", "k a t", { audio: "cat", vocabId: "minecraft:cat" }),
      word("hen", "母鸡", "h e n"),
      word("red", "红色", "r e d"),
      word("map", "地图", "m a p"),
      word("kid", "小孩", "k i d"),
      word("man", "男人", "m a n"),
      word("cap", "帽子", "k a p"),
      word("net", "网", "n e t"),
      word("hit", "打", "h i t"),
      word("rat", "老鼠", "r a t"),
      word("dad", "爸爸", "d a d"),
      word("ham", "火腿", "h a m"),
    ]),

  lesson("g3", 1, 3, "第 3 组：g o u l f b", ["g", "o", "u", "l", "f", "b"], [],
    "短元音 o 和 u 要分清。dog 是 o，bug 是 u。", [
      word("dog", "狗", "d o g"),
      word("log", "木头", "l o g"),
      word("sun", "太阳", "s u n"),
      word("bug", "虫子", "b u g"),
      word("gum", "口香糖", "g u m"),
      word("bus", "公交车", "b u s"),
      word("lip", "嘴唇", "l i p"),
      word("fan", "风扇", "f a n"),
      word("big", "大的", "b i g"),
      word("mud", "泥", "m u d", { audio: "mud", vocabId: "minecraft:mud" }),
      word("hot", "热的", "h o t"),
      word("not", "不", "n o t"),
    ]),

  lesson("g4", 1, 4, "第 4 组：ai j oa ie ee or", ["ai", "j", "oa", "ie", "ee", "or"], [],
    "这一组开始有字母组合。两个字母发一个音。", [
      word("rain", "雨", "r ai n"),
      word("jam", "果酱", "j a m"),
      word("boat", "小船", "b oa t"),
      word("tie", "领带", "t ie"),
      word("see", "看见", "s ee"),
      word("fork", "叉子", "f or k"),
      word("mail", "邮件", "m ai l"),
      word("sail", "帆", "s ai l"),
      word("goat", "山羊", "g oa t", { audio: "goat", vocabId: "minecraft:goat" }),
      word("road", "路", "r oa d"),
      word("pie", "馅饼", "p ie"),
      word("tree", "树", "t r ee"),
      word("bee", "蜜蜂", "b ee", { audio: "bee", vocabId: "minecraft:bee" }),
      word("corn", "玉米", "k or n"),
    ]),

  lesson("g5", 1, 5, "第 5 组：z w ng v oo oo", ["z", "w", "ng", "v", "oo_short", "oo_long"], [],
    "oo 有两个音。moon 长，book 短。", [
      word("zip", "拉链", "z i p"),
      word("web", "网", "w e b"),
      word("ring", "戒指", "r i ng"),
      word("van", "面包车", "v a n"),
      word("moon", "月亮", "m oo_long n"),
      word("book", "书", "b oo_short k", { audio: "book", vocabId: "minecraft:book" }),
      word("zoo", "动物园", "z oo_long"),
      word("win", "赢", "w i n"),
      word("sing", "唱歌", "s i ng"),
      word("vet", "兽医", "v e t"),
      word("food", "食物", "f oo_long d"),
      word("good", "好的", "g oo_short d"),
      word("look", "看", "l oo_short k"),
      word("wood", "木头", "w oo_short d"),
    ]),

  lesson("g6", 1, 6, "第 6 组：y x ch sh th th", ["y", "x", "ch", "sh", "th_voiced", "th_unvoiced"], [],
    "th 有两个音。thin 不振动，this 振动。", [
      word("yes", "是", "y e s"),
      word("box", "盒子", "b o x"),
      word("chair", "椅子", "ch e r"),
      word("ship", "船", "sh i p"),
      word("thin", "薄的", "th_unvoiced i n"),
      word("this", "这个", "th_voiced i s"),
      word("yell", "大叫", "y e l"),
      word("six", "六", "s i x"),
      word("chip", "薯片", "ch i p"),
      word("shop", "商店", "sh o p"),
      word("thick", "厚的", "th_unvoiced i k"),
      word("that", "那个", "th_voiced a t"),
      word("bath", "洗澡", "b a th_unvoiced"),
      word("with", "和", "w i th_unvoiced"),
    ]),

  lesson("g7", 1, 7, "第 7 组：qu ou oi ue er ar", ["qu", "ou", "oi", "ue", "er", "ar"], [],
    "qu 读 /kw/。ar 和 or 要把嘴巴打开。", [
      word("queen", "女王", "qu ee n"),
      word("cloud", "云", "k l ou d"),
      word("coin", "硬币", "k oi n"),
      word("blue", "蓝色", "b l ue"),
      word("her", "她", "h er"),
      word("car", "汽车", "k ar"),
      word("quick", "快的", "qu i k"),
      word("out", "外面", "ou t"),
      word("oil", "油", "oi l"),
      word("glue", "胶水", "g l ue"),
      word("fern", "蕨类", "f er n", { audio: "fern", vocabId: "minecraft:fern" }),
      word("star", "星星", "s t ar"),
      word("round", "圆的", "r ou n d"),
      word("boil", "煮沸", "b oi l"),
      word("true", "真的", "t r ue"),
    ]),

  lesson("short_a", 2, 8, "短元音 a：-at -ap -an -ad", ["a"], ["-at", "-ap", "-an", "-ad"],
    "同一个词尾，换一个开头就变成新词。", [
      word("bat", "蝙蝠", "b a t", { audio: "bat", vocabId: "minecraft:bat" }),
      word("hat", "帽子", "h a t"),
      word("mat", "垫子", "m a t"),
      word("rat", "老鼠", "r a t"),
      word("cat", "猫", "k a t", { audio: "cat", vocabId: "minecraft:cat" }),
      word("cap", "帽子", "k a p"),
      word("map", "地图", "m a p"),
      word("nap", "小睡", "n a p"),
      word("tap", "轻拍", "t a p"),
      word("lap", "大腿", "l a p"),
      word("can", "罐头", "k a n"),
      word("man", "男人", "m a n"),
      word("pan", "平底锅", "p a n"),
      word("fan", "风扇", "f a n"),
      word("van", "面包车", "v a n"),
      word("bad", "坏的", "b a d"),
      word("dad", "爸爸", "d a d"),
      word("sad", "伤心的", "s a d"),
      word("mad", "生气的", "m a d"),
      word("pad", "垫子", "p a d"),
    ]),

  lesson("short_e", 2, 9, "短元音 e：-et -en -ed -eg", ["e"], ["-et", "-en", "-ed", "-eg"],
    "短 e 的嘴巴半开，不要读成“诶”。", [
      word("bet", "打赌", "b e t"),
      word("get", "得到", "g e t"),
      word("jet", "喷气机", "j e t"),
      word("net", "网", "n e t"),
      word("pet", "宠物", "p e t"),
      word("hen", "母鸡", "h e n"),
      word("pen", "钢笔", "p e n"),
      word("ten", "十", "t e n"),
      word("den", "兽穴", "d e n"),
      word("men", "男人们", "m e n"),
      word("bed", "床", "b e d", { audio: "bed", vocabId: "minecraft:bed" }),
      word("red", "红色", "r e d"),
      word("led", "带领（过去式）", "l e d"),
      word("fed", "喂（过去式）", "f e d"),
      word("wed", "结婚", "w e d"),
      word("beg", "乞求", "b e g"),
      word("leg", "腿", "l e g"),
      word("peg", "钉子", "p e g"),
      word("keg", "小桶", "k e g"),
      word("egg", "鸡蛋", "e g", { audio: "egg", vocabId: "minecraft:egg" }),
    ]),

  lesson("short_i", 2, 10, "短元音 i：-it -in -ip -ig", ["i"], ["-it", "-in", "-ip", "-ig"],
    "短 i 的嘴角向两边，声音短。", [
      word("bit", "一点", "b i t"),
      word("fit", "合适的", "f i t"),
      word("hit", "打", "h i t"),
      word("sit", "坐", "s i t"),
      word("kit", "工具包", "k i t"),
      word("pin", "别针", "p i n"),
      word("win", "赢", "w i n"),
      word("bin", "垃圾桶", "b i n"),
      word("fin", "鱼鳍", "f i n"),
      word("tin", "锡罐", "t i n"),
      word("dip", "蘸", "d i p"),
      word("lip", "嘴唇", "l i p"),
      word("hip", "臀部", "h i p"),
      word("rip", "撕", "r i p"),
      word("zip", "拉链", "z i p"),
      word("big", "大的", "b i g"),
      word("dig", "挖", "d i g"),
      word("fig", "无花果", "f i g"),
      word("pig", "猪", "p i g", { audio: "pig", vocabId: "minecraft:pig" }),
      word("wig", "假发", "w i g"),
    ]),

  lesson("short_o", 2, 11, "短元音 o：-ot -op -og -ob", ["o"], ["-ot", "-op", "-og", "-ob"],
    "美式短 o 嘴巴张大，接近“啊”。", [
      word("cot", "小床", "k o t"),
      word("dot", "点", "d o t"),
      word("hot", "热的", "h o t"),
      word("lot", "许多", "l o t"),
      word("pot", "锅", "p o t"),
      word("hop", "跳", "h o p"),
      word("mop", "拖把", "m o p"),
      word("pop", "流行音乐", "p o p"),
      word("top", "顶部", "t o p"),
      word("cop", "警察", "k o p"),
      word("dog", "狗", "d o g"),
      word("fog", "雾", "f o g"),
      word("log", "木头", "l o g"),
      word("jog", "慢跑", "j o g"),
      word("bog", "沼泽", "b o g"),
      word("cob", "玉米棒", "k o b"),
      word("job", "工作", "j o b"),
      word("rob", "抢劫", "r o b"),
      word("sob", "哭泣", "s o b"),
      word("bob", "上下浮动", "b o b"),
    ]),

  lesson("short_u", 2, 12, "短元音 u：-ut -un -ub -ug", ["u"], ["-ut", "-un", "-ub", "-ug"],
    "短 u 的嘴巴半开，舌位中央。", [
      word("but", "但是", "b u t"),
      word("cut", "切", "k u t"),
      word("hut", "小屋", "h u t"),
      word("nut", "坚果", "n u t"),
      word("rut", "车辙", "r u t"),
      word("fun", "有趣", "f u n"),
      word("run", "跑", "r u n"),
      word("sun", "太阳", "s u n"),
      word("bun", "小面包", "b u n"),
      word("gun", "枪", "g u n"),
      word("cub", "幼崽", "k u b"),
      word("rub", "摩擦", "r u b"),
      word("tub", "浴缸", "t u b"),
      word("sub", "潜艇", "s u b"),
      word("hub", "中心", "h u b"),
      word("bug", "虫子", "b u g"),
      word("dug", "挖（过去式）", "d u g"),
      word("hug", "拥抱", "h u g"),
      word("mug", "杯子", "m u g"),
      word("rug", "地毯", "r u g"),
    ]),
]);

export const LESSON_BY_ID = new Map(PHONICS_LESSONS.map((item) => [item.id, item]));

// Stable zero-based bit position for the completion bitmap.
for (let i = 0; i < PHONICS_LESSONS.length; i++) {
  PHONICS_LESSONS[i].bit = i;
}

// Build a unique word list in lesson order. Duplicate words share one entry.
const uniqueWords = [];
const wordByEn = new Map();
for (const item of PHONICS_LESSONS) {
  for (const wordItem of item.words) {
    const existing = wordByEn.get(wordItem.en);
    if (existing) {
      wordItem.index = existing.index;
      continue;
    }
    const entry = {
      ...wordItem,
      index: uniqueWords.length,
      level: item.level,
      lessonId: item.id,
    };
    wordItem.index = entry.index;
    uniqueWords.push(entry);
    wordByEn.set(wordItem.en, entry);
  }
}

export const PHONICS_WORDS = Object.freeze(uniqueWords);

export const WORD_BY_EN = new Map(PHONICS_WORDS.map((item) => [item.en, item]));

/** Review catalog key for a phonics word. Existing vocab keeps its own key. */
export function reviewKeyForWord(wordItem) {
  if (wordItem.vocabId) return "word:" + wordItem.vocabId;
  return "word:ph:" + wordItem.en;
}

export function getSound(id) {
  return SOUND_BY_ID.get(String(id)) || null;
}

export function getLesson(id) {
  return LESSON_BY_ID.get(String(id)) || null;
}

export function getLessonByIndex(index) {
  return PHONICS_LESSONS[index] || null;
}

/** Lessons that belong to one level. */
export function lessonsForLevel(level) {
  return PHONICS_LESSONS.filter((item) => item.level === level);
}

/** First lesson not marked complete, or the last lesson when all are done. */
export function nextLesson(doneBits) {
  for (let i = 0; i < PHONICS_LESSONS.length; i++) {
    const byte = doneBits[i >> 3] || 0;
    const done = (byte & (1 << (i & 7))) !== 0;
    if (!done) return PHONICS_LESSONS[i];
  }
  return PHONICS_LESSONS[PHONICS_LESSONS.length - 1];
}

/** Number of unique words in the curriculum. */
export function getWordCount() {
  return PHONICS_WORDS.length;
}
