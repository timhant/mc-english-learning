# 🎓 MC English Learning | 我的世界基岩版英语启蒙 Addon

[![Minecraft Bedrock](https://img.shields.io/badge/Minecraft-Bedrock%201.26.60%2B-green?logo=minecraft)](https://www.minecraft.net/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Script API](https://img.shields.io/badge/Script%20API-2.11.0-orange)](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/)
[![Version](https://img.shields.io/badge/Version-4.5.4-brightgreen)]()

**Learn English while playing Minecraft! 边玩我的世界，边学英语！**

A Minecraft Bedrock Edition addon that helps **preschool and early-school children (ages 5-8)** learn English vocabulary naturally through gameplay. No textbooks, no pressure — just explore the world and discover words, with **voice narration** for every word.

专为 **5-8 岁学龄前及低龄儿童** 设计的我的世界基岩版英语启蒙模组。不用课本、不用死记，在探索世界的过程中自然地学会英语单词和短语，每个单词都有**真人语音朗读**。

[![MC English Learning 介绍片](docs/media/intro-preview.gif)](docs/media/mc-english-learning-intro.mp4)

**▶ [观看 72 秒介绍片](docs/media/mc-english-learning-intro.mp4)**（MP4，7.2MB）· **[Watch the 72-second intro](docs/media/mc-english-learning-intro.mp4)**

---

[English](#features) | [中文说明](#功能介绍)

---

## Features

### 📚 530 Words — 5-Level Gameplay Progression

Words are organized into 5 levels that mirror natural Minecraft progression:

| Level | Theme | Words |
|:---:|:---|:---:|
| ⭐ Lv1 | First Day — farm animals, basic blocks, first night | 109 |
| ⭐⭐ Lv2 | First Week — building, mining, villagers, early farms | 148 |
| ⭐⭐⭐ Lv3 | Exploration — biomes, ruins, hostile mobs, deep caves | 125 |
| ⭐⭐⭐⭐ Lv4 | Nether Journey — nether mobs, brewing, enchanting | 83 |
| ⭐⭐⭐⭐⭐ Lv5 | The End — endgame content, rare blocks, final boss | 65 |
| | **Total** | **530** |

Unlock 80% of words in your current level to advance!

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

Every player receives a quiz book. Right-click it to start a review. At night, click a bed in the Overworld to review before sleeping. Correct answers move a word to a longer interval. Finish a review to choose a reward: food, rare minerals, or fuel, 5 items each. Type `/eng:quiz` or `/eng:book` if the book is lost.

### 🔊 Audio System

- **Bilingual TTS**: English first (JennyNeural), then Chinese (XiaoxiaoNeural)
- **1662 audio files** via Microsoft Edge TTS
- **Playback lock** (2s) prevents audio overlap — clean, calm, child-friendly

### 💬 120 条情景对话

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

### 💬 120 Situational Dialogues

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

### 📚 530 个单词 — 5 级游戏进程分级

| 等级 | 主题 | 词数 |
|:---:|:---|:---:|
| ⭐ Lv1 | 第一天 — 农场动物、基础方块、第一夜 | 109 |
| ⭐⭐ Lv2 | 第一周 — 建造、挖矿、村民、早期农场 | 148 |
| ⭐⭐⭐ Lv3 | 探索期 — 生态群系、遗迹、敌对怪物、深层洞穴 | 125 |
| ⭐⭐⭐⭐ Lv4 | 下界征途 — 下界生物、药水酿造、附魔 | 83 |
| ⭐⭐⭐⭐⭐ Lv5 | 终末之地 — 末地内容、稀有方块、最终 Boss | 65 |
| | **总计** | **530** |

解锁当前等级 80% 单词即可升级！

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

每位玩家会获得一本英语复习书。右键复习书即可开始复习。夜里在主世界点击床，也可以先复习再睡。答对会把单词推进到更长的复习间隔。完成复习后可选择奖励：食物、稀有矿物或燃料，每次 5 个。复习书丢失后可输入 `/eng:book` 重新领取，也可以输入 `/eng:quiz` 直接开始。

开始复习前会检查安全：玩家生命值需高于 6，不能着火。手动复习还要求 8 格内没有能直接看到的敌对生物。墙后、地板下或洞穴里的怪物不算，躲在安全屋里也能复习。

### 🔊 音频系统

- **双语 TTS**：先英文（JennyNeural），后中文（XiaoxiaoNeural）
- **1662 音频文件**，Microsoft Edge TTS 生成
- **播放锁**（2秒）防止音频重叠 — 干净、平静、儿童友好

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
   [{ "pack_id": "a3f1d7e2-8c4b-4f6a-9d2e-1b5c8a3f7e90", "version": [4, 5, 4] }]
   ```

4. Register the resource pack in `worlds/<world_name>/world_resource_packs.json`:
   ```json
   [{ "pack_id": "d4e5f6a7-1b2c-3d4e-5f6a-7b8c9d0e1f2a", "version": [4, 5, 4] }]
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
| `/eng:book` | Get the quiz book 领取英语复习书 |
| `/eng:review [player]` | View a review summary, online or offline 查看复习摘要，支持离线玩家（查看他人需管理员） |
| `/eng:progress [player]` | View a player's progress, online or offline 查看玩家进度，支持离线玩家（需管理员，带空格的名字加引号） |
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
    ├── sentenceData.js           # 120 situational sentences and dialogues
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
    ├── levelUp.js                # Level-up celebration & rewards
    ├── cooldown.js               # Shared cooldown tracking
    ├── voice.js                  # Voice playback + playback lock
    ├── audioKeys.js              # Word id to audio key mapping
    └── vocab/
        ├── index.js              # Vocabulary aggregator
        └── level1.js ~ level5.js # Word definitions per level

EnglishLearning_RP/              # Resource Pack (audio + UI)
├── manifest.json
├── ui/
│   └── hud_screen.json           # Custom HUD positioning (JSON UI Override)
└── sounds/
    ├── sound_definitions.json
    └── eng/                      # 1662 audio files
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
| `voiceEnabled` | true | Toggle voice narration 语音开关 |

---

## ✅ Testing | 测试

The repository includes static validation, unit tests, and an in-game end-to-end suite:

```bash
npm install
npm test          # static validation + quiz unit tests
npm run test:e2e  # real BDS GameTest suite
```

`npm test` validates manifest versions, vocabulary ids, phrase targets, situation triggers, audio definitions, command registration, and Script API events. It also runs quiz unit tests for question generation, review state, rewards, and text case.

`npm run test:e2e` builds a test-only copy of the addon, deploys it to an isolated Bedrock Dedicated Server, and runs GameTests with simulated players. It covers the bed review handler, a complete review session, XP and reward delivery, wrong-answer retries, and audio gating. See `tests/e2e/README.md` for the one-time test server setup.

仓库包含静态校验、单元测试和游戏内端到端测试：

```bash
npm install
npm test          # 静态校验 + 复习单元测试
npm run test:e2e  # 真实 BDS GameTest 端到端测试
```

`npm test` 覆盖 manifest 版本、词条 ID、短语目标、情景触发、音频定义、命令注册与脚本事件 API，并测试出题、复习状态、奖励和大小写。

`npm run test:e2e` 会构建测试专用包，部署到隔离的 BDS 测试服，用模拟玩家运行 GameTest。覆盖床触发复习、完整复习流程、XP 与奖励发放、答错重做、音频屏蔽、复习书发放与掉落回收、8 格怪物检查与墙体遮挡。首次搭建见 `tests/e2e/README.md`。

---

## 🛠️ Technical Details | 技术细节

- **Platform**: Minecraft Bedrock Edition 1.26.60+
- **API**: `@minecraft/server` 2.11.0 (Script API)
- **Audio**: 1662 OGG files, Microsoft Edge TTS
- **Vocabulary**: 530 words (5 levels), 155 action phrases, 120 situational dialogues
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
