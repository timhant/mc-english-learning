// config.js - Runtime configuration
export const CONFIG = {
  unlockThreshold: 0.8,       // % of words needed to level up
  cooldownSeconds: 5,        // cooldown per word (in-level)
  outOfLevelCooldown: 120,    // cooldown for out-of-level words (seconds)
  outOfLevelEnabled: true,    // enable lightweight trigger for out-of-level words
  detectRange: 2,             // entity proximity range (blocks)
  voiceEnabled: true,         // TTS audio
  maxLevel: 5,
  childAge: 0,               // 0 = off. 5-7 nouns, 8-10 +phrases, 11+ all
  playLockTicks: 40,          // 2 seconds playback lock (prevent audio overlap)

  // v4.3 interactive review quiz
  quizEnabled: true,
  quizSessionSize: 5,
  quizMinSessionSize: 3,
  quizOptionCountLow: 3,
  quizOptionCountHigh: 4,
  quizFirstDelayMinutes: 10,
  quizSyncIntervalSeconds: 300,
  quizReminderDelaySeconds: 30,
  quizSessionIdleSeconds: 600,
  quizBedGraceSeconds: 300,
  learnCardEnabled: true,      // give the learning card on join
  cardCooldownSeconds: 2,      // cooldown between two card menu openings
  quizXpPerSession: 5,
  quizXpPerfectBonus: 5,
  quizStreakBonusDays: 7,
  quizStreakBonusXp: 20,

  // v4.9 phonics
  phonicsEnabled: true,
  phonicsSessionSize: 5,
  phonicsGapTicks: 6,
};

export const COOLDOWN_TICKS = CONFIG.cooldownSeconds * 20;
export const OUT_OF_LEVEL_COOLDOWN_TICKS = CONFIG.outOfLevelCooldown * 20;
export const DETECT_RANGE = CONFIG.detectRange;
