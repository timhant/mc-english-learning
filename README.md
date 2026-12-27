# MC English Learning | 我的世界基岩版英语启蒙

[![Minecraft Bedrock](https://img.shields.io/badge/Minecraft-Bedrock%201.26.60%2B-green?logo=minecraft)](https://www.minecraft.net/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Script API](https://img.shields.io/badge/Script%20API-2.11.0-orange)](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/)
[![Version](https://img.shields.io/badge/Version-4.10.1-brightgreen)]()

**Learn English while playing Minecraft. 边玩我的世界，边学英语。**

> English summary: A Minecraft Bedrock Edition addon for children aged 5 to 8 and their parents. It teaches 580 words, 155 action phrases, 140 situational dialogues, and a 42-sound phonics course through normal gameplay. Every word has English and Chinese audio from Microsoft Edge TTS. A 72-second intro video is below. The rest of this README is in Chinese.

[![MC English Learning 介绍片](docs/media/intro-preview.gif)](docs/media/mc-english-learning-intro.mp4)

[观看 72 秒介绍片](docs/media/mc-english-learning-intro.mp4)（MP4，7.2 MB）

---

## 下载

[下载 v4.10.1 .mcaddon](https://github.com/timhant/mc-english-learning/releases/download/v4.10.1/EnglishLearning-v4.10.1.mcaddon)

Windows 双击安装。Android 用 Minecraft 打开。iOS 分享到 Minecraft。安装后在世界的设置里启用行为包和资源包。

## 这是什么

给 5 到 8 岁孩子和家长的我的世界基岩版附加包。孩子在正常的游戏过程里听到英文单词、短语和情景对白。不需要课本，也不需要背单词。

| 内容 | 数量 |
|:--|--:|
| 单词 | 580 个，分 5 级 |
| 动作短语 | 155 条 |
| 情景对白 | 140 组，172 句 |
| 自然拼读 | 42 个音素，12 课，164 个例词 |
| 语音 | 2017 个片段，英文和中文 |

## 怎么学

| 触发方式 | 例子 |
|:--|:--|
| 走近动物或怪物 | 走到牛旁边，听到 Cow 奶牛 |
| 挖掘或放置方块 | 挖石头，听到 Stone 石头 |
| 切换手持物品 | 拿剑，听到 Sword 剑 |
| 做动作 | 击杀、吃东西、下雨、着火时听到短语 |
| 遇到游戏事件 | 交易、首次发现钻石、低生命值、死亡时听到对白 |

短语分击杀、挖掘与放置、食物、天气与状态四类。情景对白覆盖交易、探索、战斗、天气和日常互动。

新词第一次出现时，屏幕中央显示英文、中文和音标，播放庆祝音效，给 3 点经验。已学过的词只在屏幕上方提示。超纲词用灰色显示，不打断游戏。每个玩家的进度独立保存。

每级解锁 80% 单词后升级。5 级主题依次是第一天、第一周、探索期、下界征途、终末之地。

同一个世界可以给不同年龄的孩子用。`childAge` 或 `/eng:level` 可以把内容限制为只学名词、名词加短语或全部内容。复习题目遵守同一限制。

## 万能卡与复习

每位玩家进服时收到一张“英语学习万能卡”。右键打开菜单。

| 主菜单 | 二级页面 |
|:--|:--|
| 开始复习 | 无 |
| 自然拼读 | 拼读菜单 |
| 我的记录 | 复习摘要、学习进度、单词图鉴、情景收集 |
| 设置 | 学习模式、学习阶段、命令一览 |

复习覆盖单词、短语和已经看过的情景对白。答对后内容进入更长的间隔。完成复习可以选择奖励：食物、稀有矿物或燃料，每次 5 个。

夜里在主世界点击床，也可以先复习再睡。开始复习前会检查安全：生命值要高于 6，不能着火。手动复习还会检查 8 格内不能有能直接看到的敌对生物。墙后和地板下的怪物不算。

卡片丢失后输入 `/eng:book` 补发。旧版复习书会在进服时自动替换成万能卡。

## 自然拼读

42 个音素，分 7 组。第一组就能读 sat、pin、tap。

| 内容 | 说明 |
|:--|:--|
| L1 | 42 个字母音，7 组 |
| L2 | 5 个短元音，20 个 CVC 词族，100 个例词 |
| 练习 | 听音选字母、听词选首音、听音拼词、补全单词 |
| 成人模式 | 常显 IPA，支持听写和拼写说明 |
| 拼读入门 | 七页，首次进入自动打开，可跳过，可重看 |
| 音素表 | 42 个音素分页浏览，点开听发音，看口型提示和例词 |
| 家长说明 | 两页，讲怎么陪学和怎么复习 |

每课先逐个播放音素，再拼成整词。答错的词进入正常复习。选择题和听写都可以点“再听一次”。

## 语音

| 项目 | 说明 |
|:--|:--|
| 音色 | 英文 en-US-EmmaNeural，中文 zh-CN-XiaoxiaoNeural |
| 语速 | 单词、短语、句子 -15%，音素载体词 -30% |
| 响度 | 英文片段 -19.0 到 -19.1 LUFS，峰值不超过 -1.5 dBTP |
| 裁剪 | 开头留 60 ms，结尾留 180 ms |
| 音素 | 从载体词截取，和例词同一个音色 |
| 节奏 | 音素之间 0.25 s，整词之前 0.45 s。短于 180 ms 的音素播两遍 |
| 播放锁 | 2 秒，防止音频重叠 |

英文 1059 个单词、短语、句子和拼读例词片段全部重做，42 个音素也从载体词重新截取。中文片段沿用原有音频，抽样 80 条核对响度。

## 安装

### 服务器（BDS）

1. 复制 `EnglishLearning_BP` 到 `behavior_packs/`。
2. 复制 `EnglishLearning_RP` 到 `resource_packs/`。
3. 在 `worlds/<世界名>/world_behavior_packs.json` 登记行为包。

```json
[{ "pack_id": "a3f1d7e2-8c4b-4f6a-9d2e-1b5c8a3f7e90", "version": [4, 10, 1] }]
```

4. 在 `worlds/<世界名>/world_resource_packs.json` 登记资源包。

```json
[{ "pack_id": "d4e5f6a7-1b2c-3d4e-5f6a-7b8c9d0e1f2a", "version": [4, 10, 1] }]
```

5. 重启服务器。最低版本 1.26.60。

### 单人游戏

1. 把两个包复制到 `com.mojang/behavior_packs/` 和 `com.mojang/resource_packs/`。
2. 在世界的设置里启用两个包。
3. Windows 路径是 `%localappdata%\Packages\Microsoft.MinecraftUWP_8wekyb3d8bbwe\LocalState\games\com.mojang\`。Android 和 iOS 的路径见官方文档。

## 命令

| 命令 | 作用 |
|:--|:--|
| `/eng:book` | 领取万能卡 |
| `/eng:quiz` | 开始复习 |
| `/eng:phonics` | 打开自然拼读 |
| `/eng:words` | 查看单词图鉴 |
| `/eng:sentences` | 查看情景收集 |
| `/eng:review [玩家]` | 查看复习摘要，支持离线玩家 |
| `/eng:progress [玩家]` | 查看学习进度，支持离线玩家 |
| `/eng:level [阶段] [玩家]` | 查看或设置阶段：auto、nouns、phrases、all |
| `/eng:commands` | 查看命令列表 |

查看其他玩家需要管理员权限。

## 目录结构

```text
EnglishLearning_BP/
├── manifest.json
├── items/                  # 万能卡和旧复习书定义
└── scripts/
    ├── main.js             # 入口
    ├── config.js           # 运行配置
    ├── commands.js         # 自定义命令
    ├── bookMenu.js         # 万能卡菜单
    ├── learnCard.js        # 万能卡身份与发放
    ├── quiz*.js            # 复习流程、出题、奖励
    ├── phonics*.js         # 拼读课程、入门、音素表
    ├── sentence*.js        # 情景对白
    ├── phrase*.js          # 动作短语
    ├── proximity.js        # 实体靠近
    ├── blockLearn.js       # 方块交互
    ├── itemLearn.js        # 物品切换
    ├── voice.js            # 播放与播放锁
    ├── audioKeys.js        # 音频键映射
    ├── audioDurations.js   # 片段时长
    ├── audioTiming.js      # 播放间隔
    └── vocab/              # 580 词，按 5 级分文件

EnglishLearning_RP/
├── manifest.json
├── sounds/                 # sound_definitions.json 和 2017 个 OGG
├── textures/items/         # 万能卡图标
├── texts/                  # 中英文物品名
└── ui/hud_screen.json      # actionbar 提示上移
```

## 配置

编辑 `EnglishLearning_BP/scripts/config.js`。常改的几项：

| 配置 | 默认值 | 说明 |
|:--|:--:|:--|
| `childAge` | 0 | 0 关闭限制。5 到 7 只学名词，8 到 10 加短语，11 以上全部 |
| `voiceEnabled` | true | 语音开关 |
| `phonicsEnabled` | true | 自然拼读开关 |
| `cooldownSeconds` | 5 | 同级内容冷却 |
| `outOfLevelCooldown` | 120 | 超纲词冷却 |
| `quizFirstDelayMinutes` | 10 | 首次复习等待时间 |

完整配置共 28 项，见 `config.js`。

## 测试

```bash
npm install
npm test          # 静态校验和单元测试
npm run test:e2e  # 真实 BDS GameTest
```

`npm test` 运行 108 项单元测试，覆盖出题、复习状态、奖励、阶段、拼读、入门和菜单。静态校验检查清单版本、词条 ID、音频定义、命令注册和模块导入导出。

`npm run test:e2e` 在隔离的 BDS 上运行 32 项 GameTest，覆盖床触发、完整复习、经验与奖励、万能卡菜单、拼读菜单、入门、音素表、家长说明和阶段限制。首次搭建见 `tests/e2e/README.md`。

## 参与贡献

欢迎扩充词库、改进界面、测试不同平台、反馈问题。

## 许可

[MIT License](LICENSE)

为热爱我的世界的小朋友制作。
