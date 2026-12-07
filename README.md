# 🎓 MC English Learning | 我的世界基岩版英语启蒙 Addon

[![Minecraft Bedrock](https://img.shields.io/badge/Minecraft-Bedrock%201.26.60%2B-green?logo=minecraft)](https://www.minecraft.net/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Script API](https://img.shields.io/badge/Script%20API-2.11.0-orange)](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/)
[![Version](https://img.shields.io/badge/Version-4.10.0-brightgreen)]()

**Learn English while playing Minecraft! 边玩我的世界，边学英语！**

A Minecraft Bedrock Edition addon that helps **preschool and early-school children (ages 5-8)** learn English vocabulary naturally through gameplay. No textbooks, no pressure — just explore the world and discover words, with **voice narration** for every word.

专为 **5-8 岁学龄前及低龄儿童** 设计的我的世界基岩版英语启蒙模组。不用课本、不用死记，在探索世界的过程中自然地学会英语单词和短语，每个单词都有**真人语音朗读**。

[![MC English Learning 介绍片](docs/media/intro-preview.gif)](docs/media/mc-english-learning-intro.mp4)

**▶ [观看 72 秒介绍片](docs/media/mc-english-learning-intro.mp4)**（MP4，7.2MB）· **[Watch the 72-second intro](docs/media/mc-english-learning-intro.mp4)**

---

[English](#features) | [中文说明](#功能介绍)

---

## Features

### 📚 580 Words — 5-Level Gameplay Progression

Words are organized into 5 levels that mirror natural Minecraft progression:

| Level | Theme | Words |
|:---:|:---|:---:|
| ⭐ Lv1 | First Day — farm animals, basic blocks, first night | 117 |
| ⭐⭐ Lv2 | First Week — building, mining, villagers, early farms | 160 |
| ⭐⭐⭐ Lv3 | Exploration — biomes, ruins, hostile mobs, deep caves | 135 |
| ⭐⭐⭐⭐ Lv4 | Nether Journey — nether mobs, brewing, enchanting | 93 |
| ⭐⭐⭐⭐⭐ Lv5 | The End — endgame content, rare blocks, final boss | 75 |
| | **Total** | **580** |

Unlock 80% of words in your current level to advance!

### 👶 Age-Based Stages

One world can serve children of different ages. `childAge` in `config.js` or the `/eng:level` command limits which content triggers:

| Stage | Content | Suggested age |
|:---:|:---|:---:|
| 1 | Nouns only | 5-7 |
| 2 | Nouns + phrases | 8-10 |
| 3 | Nouns + phrases + situational dialogue | 11+ |

`auto` follows `childAge`. Stage 1 hides phrases and dialogue. Review questions follow the same limit.

### 💬 155 Action Phrases

4 types of action-triggered English phrases:

- **Kill phrases** — *"Kill a zombie!"* 击杀僵尸
- **Mine/Place phrases** — *"Mine some stone"* 挖一些石头
- **Food phrases** — *"Eat an apple"* 吃一个苹果
- **Weather/Status phrases** — *"It's raining"* 下雨了

### 🐄 Three Noun Trigger Methods

| Trigger | How | Example |
|:---|:---|:---|
| **Entity Proximity** | Walk near an animal/mob (2 blocks) | 🐄 Walk near a cow → "Cow 奶牛" |
| **Block Interaction** | Mine or place a block | ⛏ Mine stone → "Stone 石头" |
| **Item Switching** | Switch your held item | 🎒 Hold a sword → "Sword 剑" |

### 🎯 Display System

- **New Word Unlock**: Full-screen title + phonetics + celebration sound + XP reward
- **Daily Review**: Custom HUD text at top of screen (via JSON UI Override, avoids overlapping with native item names)
- **Out-of-Level Words**: Gray dimmed display, lightweight experience — curiosity never punished

### 🌙 Bedtime Review

Every player receives a quiz book. Right-click it to start a review. At night, click a bed in the Overworld to review before sleeping. Correct answers move an item to a longer interval. Reviews cover words, phrases, and situation lines you have already seen. Finish a review to choose a reward: food, rare minerals, or fuel, 5 items each. Type `/eng:quiz` or `/eng:book` if the book is lost.

### 🔤 Phonics | 自然拼读

A 42-sound synthetic phonics course for children and adults. Open it with the phonics card or `/eng:phonics`.

- **L1**: 42 letter sounds in 7 Jolly Phonics groups. The first group already reads sat, pin, and tap.
- **L2**: 5 short vowels and 20 CVC word families.
- **Practice**: hear a sound and pick the grapheme, hear a word and pick its first sound, blend sounds into a word, fill the missing letter.
- **Adult mode**: IPA always visible, dictation, and spelling notes.
- **Review**: a word answered wrong enters the normal spaced review.
- **Audio**: Edge TTS for both the 42 sounds and the example words, one voice.
- **Getting started**: a seven page guide explains phonemes and blending before the first lesson.
- **Sound table**: browse all 42 sounds, tap one to hear it and read the mouth tip.
- **Parent guide**: two pages on how to practise and how review works.

Every lesson plays each sound, then blends the sounds into a word. The learning card is given on join. `/eng:book` gives it again if lost.

### 🔊 Audio System

- **Bilingual TTS**: English first (EmmaNeural, rate -15%), then Chinese (XiaoxiaoNeural)
- **2017 audio files** via Microsoft Edge TTS, all trimmed and loudness matched
- **Playback lock** (2s) prevents audio overlap — clean, calm, child-friendly

### 💬 140 条情景对话

由真实游戏行为触发的简短对话：

- 与村民交易
- 首次发现钻石、下界合金、鞘翅等
- 喂动物、驯服狼、睡觉等互动
- 死亡、重生、低生命值、饥饿、工具损坏
- 夜晚、午夜、日出、下雨、雷暴、着火
- 工作台、熔炉、箱子、铁镐、盾牌、弓、钓鱼竿、钻石剑
- 附魔台、铁砧、砂轮、酿造台、锻造台、织布机、制图台
- 收获小麦、种植种子、剪羊毛、放置火把与床

每句在聊天栏显示，并先读英文，再读中文。

### 💬 140 Situational Dialogues

Short dialogues triggered by real gameplay:

- Trading with villagers
- First discoveries: diamonds, netherite, elytra, and more
- Feeding animals, taming wolves, sleeping, and other interactions
- Death, respawn, low health, hunger, and tool breakage
- Nightfall, midnight, sunrise, rain, thunder, and fire
- Crafting table, furnace, chest, iron pickaxe, shield, bow, fishing rod, diamond sword
- Enchanting table, anvil, grindstone, brewing stand, smithing table, loom, cartography table
- Harvesting wheat, planting seeds, shearing sheep, placing torches and beds

Each line is shown in chat and read aloud in English, then Chinese.

### 📖 Word Album & Parent View

Parents type `/eng:words` to check collection progress — like a Pokédex for English words. Use `/eng:progress <player>` to check another player's level, word count, phrase count, and sentence count. Offline players can also be checked by name. Use `/eng:sentences` to see the situational dialogue collection.

---

## 功能介绍

### 📚 580 个单词 — 5 级游戏进程分级

| 等级 | 主题 | 词数 |
|:---:|:---|:---:|
| ⭐ Lv1 | 第一天 — 农场动物、基础方块、第一夜 | 117 |
| ⭐⭐ Lv2 | 第一周 — 建造、挖矿、村民、早期农场 | 160 |
| ⭐⭐⭐ Lv3 | 探索期 — 生态群系、遗迹、敌对怪物、深层洞穴 | 135 |
| ⭐⭐⭐⭐ Lv4 | 下界征途 — 下界生物、药水酿造、附魔 | 93 |
| ⭐⭐⭐⭐⭐ Lv5 | 终末之地 — 末地内容、稀有方块、最终 Boss | 75 |
| | **总计** | **580** |

解锁当前等级 80% 单词即可升级！

### 👶 年龄与难度阶段

同一个世界可以给不同年龄的孩子使用。`config.js` 的 `childAge` 或 `/eng:level` 命令控制触发哪些内容：

| 阶段 | 内容 | 建议年龄 |
|:---:|:---|:---:|
| 1 | 只触发名词 | 5-7 岁 |
| 2 | 名词 + 短语 | 8-10 岁 |
| 3 | 名词 + 短语 + 情景对白 | 11 岁以上 |

`auto` 跟随 `childAge`。阶段 1 不出现短语和情景对白。复习题目也遵守同一阶段。

### 💬 155 条动作短语

4 类动作触发英语短语：
- **击杀短语** — *"Kill a zombie!"* 击杀僵尸
- **挖掘/放置短语** — *"Mine some stone"* 挖一些石头
- **食物短语** — *"Eat an apple"* 吃一个苹果
- **天气/状态短语** — *"It's raining"* 下雨了

### 🐄 三种名词触发方式

| 触发方式 | 操作 | 示例 |
|:---|:---|:---|
| **实体靠近** | 走近动物/怪物（2格内） | 🐄 走近牛 → "Cow 奶牛" |
| **方块交互** | 挖掘或放置方块 | ⛏ 挖石头 → "Stone 石头" |
| **物品切换** | 切换手持物品 | 🎒 手持剑 → "Sword 剑" |

### 🎯 显示系统

- **新词解锁**：屏幕中央大字标题 + 音标 + 庆祝音效 + 经验值奖励
- **日常复习**：屏幕上方自定义 HUD 小字提示（通过 JSON UI Override 实现，避免与游戏原生物品名称重叠）
- **超纲词**：灰色淡化显示，轻量体验 — 好奇心不会被辜负

### 🌙 睡前复习

每位玩家会获得一张英语学习万能卡。右键万能卡打开学习菜单。菜单只列四项，查看类和设置类功能各收在一个二级页面里。不用记忆命令也能使用全部功能。夜里在主世界点击床，也可以先复习再睡。答对会把内容推进到更长的复习间隔。复习覆盖单词、短语，以及已经看过的情景对白。完成复习后可选择奖励：食物、稀有矿物或燃料，每次 5 个。万能卡丢失后可输入 `/eng:book` 重新领取，也可以输入 `/eng:quiz` 直接开始。

| 主菜单 | 二级页面 | 内容 |
|:--|:--|:--|
| 开始复习 | 无 | 直接进入复习 |
| 自然拼读 | 无 | 打开拼读菜单 |
| 我的记录 | 复习摘要 | 已学数量、待复习数量、连续天数、到期内容 |
| 我的记录 | 学习进度 | 等级、阶段、各等级单词、短语和情景收集 |
| 我的记录 | 单词图鉴 | 按等级分页查看，未学单词显示 ??? |
| 我的记录 | 情景收集 | 按等级分页查看，点开已解锁对白看英文和中文 |
| 设置 | 学习模式 | 儿童模式或成人模式，只影响自然拼读 |
| 设置 | 学习阶段 | 跟随配置、只学名词、名词加短语、全部内容 |
| 设置 | 命令一览 | 保留的命令说明 |

菜单只用文字，不使用表情符号。按钮尺寸由客户端界面决定，附加包不能修改。设置页会显示当前值，选中后立即生效。

开始复习前会检查安全：玩家生命值需高于 6，不能着火。手动复习还要求 8 格内没有能直接看到的敌对生物。墙后、地板下或洞穴里的怪物不算，躲在安全屋里也能复习。

### 🔤 自然拼读 Phonics

42 音素体系，儿童和成人都能用。从万能卡菜单进入，或输入 `/eng:phonics` 打开。

- **L1**：42 个字母音，分 7 组。第一组就能读 sat、pin、tap。
- **L2**：5 个短元音和 20 个 CVC 词族。
- **练习**：听音选字母、听词选首音、听音拼词、补全单词。
- **成人模式**：常显 IPA，支持听写和拼写说明。模式在万能卡的设置页切换。
- **重听**：选择题和听写都可以点“再听一次”。
- **复习**：答错的词进入现有间隔复习。
- **入门**：首次进入自动打开“拼读入门”，七页讲清音素和拼读方法，可跳过，可重看。
- **音素表**：42 个音素分页浏览，点一下听发音，看口型提示和例词。
- **家长说明**：两页，讲怎么陪学和怎么复习。
- **音频**：音素和例词用同一个 Edge TTS 音色，音素从载体词里截取。

每课先逐个播放音素，再拼成整词。万能卡首次进服发放，丢失后用 `/eng:book` 补发。

### 🔊 音频系统

- **英文音色**：en-US-EmmaNeural，语速 -15%。音素载体词用 -30%，再按对齐结果截取
- **中文音色**：zh-CN-XiaoxiaoNeural，保持不变
- **统一响度**：英文和中文都按语音段调到 -19 LUFS，峰值不超过 -1.5 dBTP
- **静音裁剪**：开头留 40 ms，结尾留 120 ms，播放节奏由间隔常量控制
- **短音素**：短于 180 ms 的音素自动播两遍
- **播放锁**（2秒）防止音频重叠 — 干净、平静、儿童友好
- **时长表**：`audioDurations.js` 记录每个片段的长度，英文和中文之间按实测间隔播放

---

## 🚀 Installation | 安装方法

### For BDS (Dedicated Server) | 服务器安装

1. Download or clone this repository | 下载或克隆本仓库

2. Copy packs to server directories:
   ```
   EnglishLearning_BP → behavior_packs/
   EnglishLearning_RP → resource_packs/
   ```

3. Register the behavior pack in `worlds/<world_name>/world_behavior_packs.json`:
   ```json
   [{ "pack_id": "a3f1d7e2-8c4b-4f6a-9d2e-1b5c8a3f7e90", "version": [4, 10, 0] }]
   ```

4. Register the resource pack in `worlds/<world_name>/world_resource_packs.json`:
   ```json
   [{ "pack_id": "d4e5f6a7-1b2c-3d4e-5f6a-7b8c9d0e1f2a", "version": [4, 10, 0] }]
   ```

5. Restart the server. Minecraft 1.26.60+ does not require experiments for this stable Script API version | 重启服务器。1.26.60+ 不需要开启实验功能

### For Single Player | 单人游戏

1. Copy `EnglishLearning_BP` into `behavior_packs/` and `EnglishLearning_RP` into `resource_packs/` under:
   - **Windows**: `%localappdata%\Packages\Microsoft.MinecraftUWP_8wekyb3d8bbwe\LocalState\games\com.mojang\`
   - **Android**: `/storage/emulated/0/Android/data/com.mojang.minecraftpe/files/games/com.mojang/`
   - **iOS**: `Minecraft/games/com.mojang/`

2. Create/edit world → activate both behavior pack and resource pack

3. Minecraft 1.26.60+ does not require experiments for this stable Script API version

---

## 🎮 Usage | 使用方法

| Action | Result |
|:---|:---|
| Walk near an animal/mob 走近动物 | Name + voice narration 名称 + 语音朗读 |
| Mine/place a block 挖掘/放置方块 | Block name + voice 方块名称 + 语音 |
| Switch held item 切换手持物品 | Item name + voice 物品名称 + 语音 |
| Jump/eat/attack/sneak… 跳跃/吃/攻击/潜行 | English phrase + voice 英语短语 + 语音 |
| `/eng:words` | View word album 查看单词图鉴 |
| `/eng:sentences` | View situational dialogue collection 查看情景对话收集 |
| `/eng:quiz` | Start an interactive review quiz 开始英语复习 |
| Right-click the card 右键万能卡 | Open the learning menu 打开学习菜单 |
| `/eng:book` | Get the learning card 领取英语学习万能卡 |
| `/eng:phonics` | Open phonics lessons 打开自然拼读课程 |
| `/eng:review [player]` | View a review summary, online or offline 查看复习摘要，支持离线玩家（查看他人需管理员） |
| `/eng:progress [player]` | View a player's progress, online or offline 查看玩家进度，支持离线玩家（需管理员，带空格的名字加引号） |
| `/eng:level [stage] [player]` | View or set the learning stage: `auto`, `nouns`, `phrases`, `all` 查看或设置学习阶段 |
| `/eng:commands` | List all commands 查看命令列表 |

**Tip for parents**: Play together! Voice narration reads everything aloud — even parents who aren't confident in English can learn alongside their kids.

---

## 🏗️ Project Structure | 项目结构

```
EnglishLearning_BP/              # Behavior Pack (logic)
├── manifest.json
└── scripts/
    ├── main.js                   # Entry point, event registration
    ├── commands.js               # Custom commands and parent progress view
    ├── sentenceData.js           # 140 situational sentences and dialogues
    ├── sentenceCore.js           # Dialogue display, audio, and cooldown
    ├── sentenceTrigger.js        # Interaction and discovery triggers
    ├── sentenceAudio.js          # Sentence audio key mapping
    ├── config.js                 # Runtime configuration
    ├── proximity.js              # Entity proximity detection
    ├── blockLearn.js             # Block break/place learning
    ├── itemLearn.js              # Item hold/switch learning
    ├── phraseKill.js             # Kill phrase triggers
    ├── phraseEvent.js            # Weather/status phrase triggers
    ├── phraseCore.js             # Phrase display and prerequisite checks
    ├── phraseData.js             # 155 action phrases
    ├── progress.js               # Player progress tracking
    ├── stage.js                  # Age-based content stages
    ├── phonicsData.js            # 42 sounds, 12 lessons, 164 words
    ├── phonicsCore.js            # Phonics menus, practice, dictation
    ├── phonicsQuestions.js       # Phonics question generation
    ├── phonicsAudio.js           # Sound and blend playback
    ├── phonicsProgress.js        # Per-player phonics progress
    ├── phonicsCodec.js           # Packed phonics state
    ├── phonicsText.js            # IPA and dictation helpers
    ├── phonicsBook.js            # Phonics card helpers
    ├── levelUp.js                # Level-up celebration & rewards
    ├── cooldown.js               # Shared cooldown tracking
    ├── voice.js                  # Voice playback + playback lock
    ├── audioKeys.js              # Word id to audio key mapping
    └── vocab/
        ├── index.js              # Vocabulary aggregator
        └── level1.js ~ level5.js # Word definitions per level

EnglishLearning_RP/              # Resource Pack (audio + UI)
├── manifest.json
├── items/
│   └── phonics_card.json         # Custom phonics card item
├── textures/items/
│   └── phonics_card.png          # 16x16 card icon
├── ui/
│   └── hud_screen.json           # Custom HUD positioning (JSON UI Override)
└── sounds/
    ├── sound_definitions.json
    └── eng/                      # 2017 audio files
```

---

## ⚙️ Configuration | 配置

Edit `EnglishLearning_BP/scripts/config.js`:

| Setting | Default | Description |
|:---|:---:|:---|
| `cooldownSeconds` | 5 | Noun/phrase shared cooldown 名词/短语冷却 |
| `outOfLevelCooldown` | 120 | Out-of-level word cooldown 超纲词冷却 |
| `playLockTicks` | 40 | Audio playback lock (~2s) 语音播放锁 |
| `detectRange` | 2 | Entity detection range (blocks) 实体检测范围 |
| `childAge` | 0 | Default age stage: 0 off, 5-7 nouns, 8-10 +phrases, 11+ all 默认年龄阶段 |
| `voiceEnabled` | true | Toggle voice narration 语音开关 |
| `phonicsEnabled` | true | Enable phonics lessons 自然拼读开关 |
| `phonicsSessionSize` | 5 | Questions per phonics lesson 每课练习数 |

---

## ✅ Testing | 测试

The repository includes static validation, unit tests, and an in-game end-to-end suite:

```bash
npm install
npm test          # static validation + quiz unit tests
npm run test:e2e  # real BDS GameTest suite
```

`npm test` validates manifest versions, vocabulary ids, phrase targets, situation triggers, audio definitions, command registration, and Script API events. It also runs quiz and phonics unit tests for question generation, review state, rewards, text case, phonics sounds, and lesson data.

`npm run test:e2e` builds a test-only copy of the addon, deploys it to an isolated Bedrock Dedicated Server, and runs GameTests with simulated players. It covers the bed review handler, a complete review session, XP and reward delivery, wrong-answer retries, audio gating, situation line questions, the book menu and its navigation, phonics menus, lesson completion, wrong-answer review entry, the phonics card, adult dictation, and stage-1 visibility. See `tests/e2e/README.md` for the one-time test server setup.

仓库包含静态校验、单元测试和游戏内端到端测试：

```bash
npm install
npm test          # 静态校验 + 复习单元测试
npm run test:e2e  # 真实 BDS GameTest 端到端测试
```

`npm test` 覆盖 manifest 版本、词条 ID、短语目标、情景触发、音频定义、命令注册与脚本事件 API，并测试出题、复习状态、奖励、大小写、拼读音素和课程数据。

`npm run test:e2e` 会构建测试专用包，部署到隔离的 BDS 测试服，用模拟玩家运行 GameTest。覆盖床触发复习、完整复习流程、XP 与奖励发放、答错重做、音频屏蔽、万能卡发放与掉落回收、万能卡菜单及其导航、旧物品替换、8 格怪物检查与墙体遮挡、情景对白题、拼读菜单、课程完成、答错进入复习、成人听写、听写重听和阶段 1 可见性。首次搭建见 `tests/e2e/README.md`。

---

## 🛠️ Technical Details | 技术细节

- **Platform**: Minecraft Bedrock Edition 1.26.60+
- **API**: `@minecraft/server` 2.11.0 (Script API)
- **Audio**: 2017 OGG files, Microsoft Edge TTS, trimmed and loudness matched
- **Vocabulary**: 580 words (5 levels), 155 action phrases, 140 situational dialogues
- **Phonics**: 42 sounds, 12 lessons, 164 words, intro guide, sound table and parent guide
- **Triggers**: Entity proximity · Block break/place · Item switch · Player actions · Trading and discoveries · Death, health, hunger, weather, and time · Crafting and station use
- **Display**: Custom JSON UI Override for HUD repositioning
- **Cooldown**: Shared cooldown pool (nouns & phrases, phrases prioritized)
- **Progress**: Dynamic Properties with an offline player name index (survives restarts)
- **Multiplayer**: Each player has independent progress
- **Performance**: Proximity check once per second, minimal impact

---

## 🤝 Contributing | 参与贡献

Contributions welcome! Ideas: expand vocabulary, add languages (Japanese/Korean/Spanish/French), UI improvements, cross-platform testing, bug reports.

欢迎贡献！方向：扩充词库、多语言支持、UI 美化、跨平台测试、反馈 Bug。

---

## 📜 License

[MIT License](LICENSE)

---

Made with ❤️ for kids who love Minecraft
为热爱我的世界的小朋友们用心制作
