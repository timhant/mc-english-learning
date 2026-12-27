# Changelog | 更新日志

## v4.10.1 (2026-12-07)

### Added
- 行为包和资源包增加 `pack_icon.png`
- `.mcaddon` 打包脚本，输出可直接导入的发布包

### Changed
- 版本号升到 4.10.1
- README 重写为中文主文档，开头保留英文摘要
- 修正 README 和 CHANGELOG 中与当前实现不一致的数字和描述

### Notes
- 玩法与 v4.10.0 相同

## v4.10.0 (2026-12-06)

### Added
- 拼读入门：七页引导，讲清什么是音素、怎么拼、怎么学。首次进入自动打开，可跳过，可重看
- 音素表：42 个音素分页浏览，点一下听发音，看口型提示和例词
- 家长说明：两页，讲怎么陪学和怎么复习
- 入门旁白：9 个新的中文片段

### Changed
- 英文语音全部重做：1059 个片段改用 en-US-EmmaNeural，语速 -15%
- 42 个音素改为从载体词截取，和例词同一个音色，不再使用 eSpeak NG
- 音素截取用 wav2vec2 强制对齐加频带能量，自动判定边界
- 英文和中文统一响度：语音段 -19 LUFS，峰值不超过 -1.5 dBTP
- 裁剪首尾静音，音频总时长从 3893 秒降到 3200 秒，体积从 29 MB 变为 31 MB
- 播放间隔按片段实测长度计算，英文和中文之间不再固定 1.5 秒
- 短于 180 ms 的音素自动播两遍
- 拼读状态格式升级到版本 2，增加入门完成和家长已读标志，版本 1 数据照常读取
- 拼读菜单增加“音素表”和“更多”，设置和说明收在“更多”里

### Removed
- 旧的拼读音频生成脚本、eSpeak 音素表和两份旧时长表
- 音频时长统一到 `audioDurations.js`

## v4.9.3 (2026-12-06)

### Added
- 拼读选择题和听写都可以点“再听一次”
- 听写在输入前增加一页，按钮为“再听一次”“输入答案”“退出听写”
- 设置页显示当前值，学习模式和学习阶段选中后立即生效并提示
- 学习模式页写明两种模式的区别和影响范围

### Changed
- 复习书和拼读卡合并为一张“英语学习万能卡”，沿用 `eng:phonics_card`
- 主菜单从 8 项改为 4 项加关闭：开始复习、自然拼读、我的记录、设置
- 我的记录包含复习摘要、学习进度、单词图鉴、情景收集
- 设置包含学习模式、学习阶段、命令一览
- 菜单文字去掉全部表情和符号，改用“已完成”“未解锁”等文字
- `/eng:book` 改为发放万能卡，旧复习书进服时自动替换
- 拼读菜单不再放模式切换按钮，改为“设置”入口

### Removed
- 不再发放 `eng:quiz_book`。物品定义保留，旧物品仍可加载并会被替换

## v4.9.2 (2026-12-06)

### Added
- 复习书右键改为打开图形菜单，不必记忆命令
- 菜单包含开始复习、复习摘要、学习进度、单词图鉴、情景收集、学习阶段、自然拼读和命令一览
- 单词图鉴按等级分页，已学单词显示英文和中文，未学显示 ???
- 情景收集按等级分页，可查看已解锁对白的英文和中文
- 学习阶段可以直接在菜单里切换
- 命令仍然可用，行为不变

### Changed
- 复习书说明文字改为“右键打开学习菜单”
- 首次进服欢迎信息改为提示使用复习书菜单

## v4.9.1 (2026-12-06)

### Changed
- 学习进度增加内存缓存，重复读取不再解码 4.7 KB 数据
- 背包变化改为事件立即触发，轮询从每 1 秒改为每 5 秒兜底
- 情景匹配按触发类型建立索引，不再每次扫描全部 140 条
- 天气和状态短语改用 Map 查找
- 复习目录按阶段缓存，不再每次复习重新过滤 1060 条
- 打开复习或拼读界面时跳过附近实体和手持物品扫描

### Performance
- 进度读取 500 次从 40 ms 降到 0 ms（缓存命中）
- 背包全量扫描从每秒 0.718 ms/玩家降到每秒 0.144 ms/玩家
- 功能行为不变，86 项单元测试和 25 项游戏内测试全部通过

## v4.9.0 (2026-12-06)

### Added
- 新增自然拼读：42 音素、L1 和 L2、12 课、164 个拼读词
- 新增拼读卡 `eng:phonics_card`，首次进服发放，`/eng:book` 补发
- 新增 `/eng:phonics` 命令
- 新增拼读进度，独立动态属性，约 50 字节
- 新增成人听写和 IPA 显示
- 新增 42 个 eSpeak 音素音频和 152 个新例词音频
- 拼读答错的词进入现有间隔复习

### Changed
- 复习目录从 906 增加到 1060
- 音频从 1814 增加到 2008
- `/eng:book` 同时发放复习书和拼读卡
- 打开拼读界面时屏蔽环境语音

### Technical
- 复习目录新增 `word:ph:<en>` 键
- 已有词复用原复习键和音频
- 打开复习或拼读界面时互斥，避免两个界面同时占用

## v4.8.0 (2026-12-05)

### Added
- 新增年龄/难度阶段：名词、名词 + 短语、全部内容
- 新增 `/eng:level [阶段] [玩家]` 命令，支持 auto、nouns、phrases、all
- 新增 `childAge` 配置，5-7 岁只触发名词，8-10 岁加短语，11 岁以上全部
- 管理员可以修改其他玩家的阶段，离线玩家也可以设置
- 学习进度格式升级到 v4，新增阶段字段，v3 与旧 JSON 自动迁移
- `/eng:progress` 和进服欢迎信息显示当前阶段

### Changed
- 名词阶段不触发短语和情景对白
- 短语阶段不触发情景对白
- 复习题目按阶段过滤，隐藏内容不进入当前复习

## v4.7.2 (2026-12-05)

### Changed
- 学习进度改为打包二进制加 Base64 存储
- 全解锁进度从 20.5 KB 降到 4.6 KB
- 已解锁的单词、短语、情景改为 32 位哈希，不再保存完整 ID 字符串
- 旧的 JSON 进度在读取时自动迁移，玩家不需要操作
- 进度键与复习状态键使用不同命名空间，避免哈希冲突

## v4.7.1 (2026-12-05)

### Changed
- 复习状态改为定长二进制加 Base64 编码
- 906 条状态从 23.5 KB 降到 11.8 KB
- 单个动态属性容量从约 1,200 条提高到约 2,450 条
- 旧的 JSON 状态在读取时自动迁移，玩家不需要操作
- 状态键改为 40 位紧凑哈希，基础哈希函数保持冻结

## v4.7.0 (2026-12-05)

### Added
- 情景对白加入复习题库，共 172 条
- 新增两种句子题型：听句子选中文意思、句子挖空选词
- 复习目录从 734 条增加到 906 条
- 玩家看过的情景才会进入该玩家的复习

### Changed
- 五题复习会话包含 1 条句子题
- 句子选项从其他情景对白中抽取，挖空题优先挖最长的单词
- 复习状态体积约 23.5 KB，仍低于 32 KB 上限

## v4.6.0 (2026-12-05)

### Added
- 新增 50 个单词，覆盖建造、深层洞穴、下界建材、末地与海洋内容
- 新增 100 个双语音频文件
- 新增 20 条情景对话，26 条对白，52 个双语音频文件
- 等级词数调整为 Lv1 117、Lv2 160、Lv3 135、Lv4 93、Lv5 75
- 词条总数 580，唯一复习单词 579，复习目录 734，音频总数 1814
- 情景总数 140，对白总数 172

### Changed
- 资源包版本升到 4.6.0，确保客户端下载新增音频
- 13 个新词条因与通用别名冲突，替换为不冲突的方块或物品

## v4.5.4 (2026-12-05)

### Changed
- 复习怪物检查从 16 格改为 8 格。
- 怪物检查增加视线判断。墙后、地板下、洞穴里的怪物不再阻止复习。
- 提示文本显示 8 格内可见怪物数量。

### Added
- 导出 `checkReviewSafety` 测试钩子。
- 端到端测试新增 5 项：进服发书进入背包、背包满时落地后可拾回、8 格内怪物阻止、9 格怪物放行、墙后怪物放行。

## v4.5.3 (2026-12-05)

### Fixed
- 修正物品拾取事件在原生数组上抛 `value is not iterable` 的错误。`event.items` 不是普通数组，它没有 `Symbol.iterator`。
- 复习被怪物阻止时，提示改为显示 16 格半径与怪物数量，并在服务端日志记录怪物类型和距离。
- 复习书离开背包槽位时写入服务端日志，便于定位书本消失。

### Added
- 启动时检查 `eng:quiz_book` 物品是否注册成功，并写入日志。
- 单元测试覆盖拾取事件载荷的四种形态。
- 端到端测试新增 2 项：拾取物品后复习书仍在，清理旧成书不误删新复习书。

## v4.5.2 (2026-12-05)

### Fixed
- 修正自定义复习书的 `minecraft:icon` 写法，物品定义可以正常加载
- 补充物品名称文本 `item.eng:quiz_book`
- 复习书现在会正常出现在背包里
- 尝试处理物品拾取事件的数组类型（v4.5.3 完成修复）

## v4.5.1 (2026-12-05)

### Fixed
- 复习书改为自定义物品 `eng:quiz_book`，右键直接开始复习
- 不再使用 `minecraft:written_book`，原版翻书界面不会再打开
- 玩家出生时自动移除旧版成书并补发新复习书
- 新增自定义书本图标 `textures/items/quiz_book.png`

### Changed
- 资源包版本升到 4.5.1，确保客户端下载新物品图标

## v4.5.0 (2026-12-05)

### Added
- 新增 50 个单词，覆盖岩石、树木、深层洞穴、下界建材、末地和海洋内容
- 新增 100 个双语音频文件
- 等级词数调整为 Lv1 109、Lv2 148、Lv3 125、Lv4 83、Lv5 65
- 词条总数 530，唯一复习单词 529，复习目录 684，音频总数 1662

### Removed
- 移除随机任务系统，包括任务图标提示、任务奖励和任务计时器
- 移除 `/eng:progress` 中的任务完成数和当前任务显示
- 移除任务相关的进度字段写入和配置项
- 旧存档中的任务数据保留但不读取，不需要迁移

### Changed
- 资源包版本升到 4.5.0，确保客户端下载新增词汇音频

## v4.4.1 (2026-12-05)

### Added
- 新增 20 条情景对话，覆盖喂养、骑乘、建造、村庄、工具和收获
- 新增 27 条对白和 54 个双语音频文件
- 情景总数 120，对白总数 146，音频总数 1562

### Changed
- 资源包版本升到 4.4.1，确保客户端下载新的情景音频

## v4.4.0 (2026-12-05)

### Added
- 新增英语复习书 `minecraft:written_book`
- 右键复习书开始复习，取消原版翻书界面
- 玩家出生时自动补发复习书，已有则不重复发放
- 新增 `/eng:book` 补领复习书
- 新增复习书冷却，避免连续点击重复打开

### Changed
- 欢迎信息增加复习书入口
- 端到端测试扩展到 7 项，覆盖复习书使用和普通成书隔离

### Fixed
- 修复 3 组短语进度键冲突：鸡的击杀与拿生鸡肉、圆石的挖掘与放置
- 删除重复的 `Mine the glowstone` 短语，短语总数从 156 调整为 155
- 复习目录从 632 条增加到 634 条
- 旧进度键继续对应主短语，次级短语从新键开始记录，不需要迁移旧进度

## v4.3.2 (2026-12-05)

### Fixed
- 多词词条不再生成首字母题，避免 `coal ore` 这类词条只显示一个字母
- 首字母题与补全单词题只用于单词语条，字母选项统一小写
- 复习组题时预留一个单词语条给字母题，保证题目数量稳定

### Tests
- 新增隔离测试服上的 GameTest 端到端测试，入口 `npm run test:e2e`
- 覆盖床触发、完整复习、XP 与奖励、答错重做和音频屏蔽
- `quizCore.js` 增加测试钩子，生产环境不启用

## v4.3.1 (2026-12-05)

### Changed
- 复习触发改为夜里点击床时启动，取消野外定时提醒
- 英文单词与选项改用正常大小写，不再全部大写
- 重放按钮改为纯文字“再听一次”，避免图标显示为乱码
- “看中文选英文”题播放中文提示音

### Added
- 复习完成后可选择奖励：食物、稀有矿物或燃料，每次 5 个
- 关闭奖励页时默认发放食物，避免奖励丢失

## v4.3.0 (2026-12-05)

### Added
- 新增交互式复习：每局 5 题，使用 `@minecraft/server-ui` 表单选择答案
- 新增 7 种题型：听音选义、看义选词、听音选词、首字母、补全单词、短语理解、听短语选义
- 新增间隔复习：答对推进到 1 小时、1 天、3 天、7 天、30 天，答错回到 10 分钟
- 新增连续复习天数、最佳连续天数与 XP 奖励
- 新增 `/eng:quiz` 开始复习
- 新增 `/eng:review [玩家]` 查看复习摘要，支持离线玩家
- 复习期间屏蔽单词、短语和情景音频，避免重叠

### Changed
- `/eng:progress` 增加待复习数量与连续复习天数
- 新增 `@minecraft/server-ui` 2.3.0 依赖
- 版本升级到 4.3.0

### Notes
- 本版本只在 Server5 测试

## v4.2.0 (2026-12-05)

### Added
- 新增 20 条进度里程碑情景。情景总数从 80 增加到 100，对白从 99 行增加到 119 行
- 新增 `break` 触发，支持收获小麦等方块破坏情景
- 新增工作台、熔炉、箱子、铁镐、盾牌、弓、钓鱼竿、钻石剑里程碑
- 新增附魔台、铁砧、砂轮、酿造台、锻造台、织布机、制图台交互
- 新增收获小麦、种植种子、剪羊毛、放置火把与床
- 新增 40 个双语音频文件，音频总数从 1470 增加到 1510

### Changed
- 新增对白级 `cnTts` 字段，分离显示文本与 TTS 文本，修正“铁镐”等词的读音
- 版本升级到 4.2.0

## v4.1.0 (2026-12-04)

### Added
- 新增 20 条生存反馈情景。情景总数从 60 增加到 80，对白从 78 行增加到 99 行
- 新增触发类型：`death`、`respawn`、`lowHealth`、`hunger`、`toolBreak`、`time`、`weather`、`onFire`
- 死亡情景按原因区分：摔落、岩浆、溺水、怪物、冻伤、爆炸、箭矢，另有通用死亡提示
- 新增低生命值与饥饿阈值提醒，工具损坏提醒，夜晚、午夜、日出提示，下雨、雷暴、雨停提示，着火提醒
- 新增 42 个双语音频文件，音频总数从 1428 增加到 1470

### Changed
- 情景冷却支持逐条配置
- 版本升级到 4.1.0

## v4.0.2 (2026-12-04)

### Fixed
- `行商羊驼` 恢复 xíng shāng yáng tuó。v4.0.1 误改为 háng shāng

### Changed
- `曲奇` 恢复 qǔ qí。v4.0.1 曾按词典标音改为 qū qí，现按确认的口语读法回滚
- 版本升级到 4.0.2

## v4.0.1 (2026-12-04)

### Fixed
- 修正中文 TTS 多音字误读，重新生成 12 个中文音频文件
- `镐` 统一读作 gǎo：木镐、石镐、铁镐、金镐、钻石镐、下界合金镐
- `重生` 读作 chóng shēng：重生锚、放置重生锚、重生点
- `拉杆` 读作 lā gǎn
- `干得好` 读作 gàn de hǎo
- `满血` 读作 mǎn xuè

### Changed
- 版本升级到 4.0.1

## v4.0.0 (2026-12-04)

### Added
- 新增情景对话系统：60 条情景、78 行对白，覆盖村民交易、首次发现、动物互动、Boss 击杀与特殊方块放置
- 新增 `/eng:sentences` 命令：按等级查看情景对话收集进度
- 新增 156 个双语音频文件（Edge TTS Jenny + Xiaoxiao）
- 情景触发使用 `playerInteractWithEntity`、`playerInteractWithBlock`、`entityItemPickup`、`entityDie`、`playerPlaceBlock` 与 `playerSpawn`
- 新增背包扫描，覆盖合成、村民交易与容器取物获得的新物品
- 情景对白逐行显示在聊天栏，并按英文、中文顺序播放，音频间隔按实际时长计算
- 情景触发时会抑制同一事件的单词短语，避免重复提示
- `progress.js` 新增 `sentences` 与 `totalSentences`，并兼容旧存档
- `npm test` 新增情景数据、触发目标、对白音频与命令校验

### Changed
- `/eng:progress` 增加情景对话数量
- 音频总数从 1272 增加到 1428
- README 增加情景对话说明、命令与项目结构
- 版本升级到 4.0.0

## v3.3.1 (2026-12-04)

### Removed
- 删除重复命令 `/eng:album`。它与 `/eng:words` 调用同一函数，旧版 `/album` 聊天命令已无法使用，保留没有实际兼容价值

### Changed
- 命令列表、README 与 `npm test` 同步移除 `/eng:album`
- 版本升级到 3.3.1

## v3.3.0 (2026-12-04)

### Added
- `/eng:progress [玩家]` 现在支持查询离线玩家。命令参数由玩家选择器改为名字字符串，先匹配在线玩家，再查本地名字索引
- 新增玩家名字索引：玩家进入或离开时记录名字、ID 与最后在线时间，存储在世界动态属性 `eng_player_index`
- 进度数据新增 `name` 与 `lastSeen` 字段，旧进度会在下次保存时补全
- 离线查询显示状态与最后在线时间

### Changed
- `/eng:progress` 不带参数时仍查看自己
- 带空格的玩家名需要加引号，例如 `/eng:progress "Tim Hant"`
- `npm test` 增加离线查询相关校验
- 版本升级到 3.3.0

## v3.2.0 (2026-12-04)

### Added
- 新增 `/eng:progress [玩家]` 命令：家长可查看指定玩家的等级、单词数、短语数、任务完成数与当前任务。需要管理员权限，目标玩家须在线
- 新增 `/eng:commands` 命令：列出所有英语启蒙命令
- 新增 `commands.js`：集中管理自定义命令与家长进度视图
- `quest.js` 导出 `getActiveQuest()`，供进度视图读取当前任务
- `npm test` 新增命令注册与 README 文档一致性校验

### Changed
- `/eng:words` 与 `/eng:album` 迁移到 `commands.js`，行为不变
- 首次进入提示增加 `/eng:commands` 说明
- 版本升级到 3.2.0

## v3.1.0 (2026-12-04)

### Added
- 新增零依赖静态校验测试 `npm test`：校验 manifest 版本一致性、词条 ID 合法性、短语触发目标、音频定义与文件对应、脚本事件 API 可用性
- 新增 `audioKeys.js`：把词条 ID 到音频 key 的映射从 `voice.js` 中解耦，并支持按类别区分同名 ID
- 新增 `player_death` 状态短语触发（`world.afterEvents.entityDie`）
- 通用词条支持 `aliases` 多 ID 映射（羊毛、地毯、台阶、楼梯、门、栅栏、告示牌、按钮、压力板、混凝土、陶瓦、树叶、珊瑚块、潜影盒、染料、地图等）

### Fixed
- 修复 `/words` 与 `/album` 命令不可用的问题：`world.afterEvents.chatSend` 在 `@minecraft/server` 2.x 中不存在，改用启动事件注册原生自定义命令 `/eng:words` 与 `/eng:album`
- 修正 45 个在目标引擎中不存在的词条 ID，例如 `raw_beef → beef`、`cobweb → web`、`gold_sword → golden_sword`、`item_frame → frame`、`lily_pad → waterlily`、`sugarcane → reeds`、`note_block → noteblock`、`stonebrick → stone_bricks`
- 修正 8 个无效短语触发目标：`leaves`、`door`、`fence`、`cobweb`、`coral_block`、`shulker_box`、`raw_beef`、`raw_chicken`
- 删除无法触发的重复或不存在词条：`evoker`、`zombified_piglin`、`tipped_arrow`、`spectral_arrow`，词数由 484 调整为 480
- 删除 4 个孤立音频定义与音频文件

### Changed
- 目标引擎升级到 Minecraft Bedrock 1.26.60，`@minecraft/server` 升级到 2.11.0
- 统一 BP、RP、README、`package.json` 版本为 3.1.0
- 删除死代码 `vocabulary.js` 与无效配置 `config.json`，运行时配置统一由 `config.js` 提供
- 修正 README 词数表、音频数量与命令说明

---

## v3.0.2 (2026-02-26)

### Fixed
- 状态短语改为边沿触发：着火、溺水、低血量、鞘翅飞行只在状态切换时触发一次，不再持续刷屏

---

## v3.0.1 (2026-02-25)

### Added
- 自定义 JSON UI Override：将词条提示从 actionbar（屏幕底部）重定位到屏幕上方中央（128px from top），避免与游戏原生物品名称提示重叠
- Resource Pack 新增 `ui/hud_screen.json`

### Fixed
- 修复溺水状态误报：从 breathable.suffocateTime 静态检测改为 player.isInWater + 头部水方块检测
- 修复切换模组物品后原生物品词条失效的 bug：解耦 lastHeldItem 追踪与冷却检查，冷却中仍更新追踪状态
- 修复语音播放锁阻断文字显示：语音被锁时仍显示文字提示

### Changed  
- 冷却时间从 20s 缩短到 5s
- 语音播放锁从 4s 缩短到 2s

---

## v3.0.0 (2026-02-25)

### 🗣️ Action Phrase System | 动作短语系统

- **156 Action Phrases** — brand-new phrase system: player gameplay actions (jump, sneak, attack, eat, shoot arrow, swim, sleep, etc.) now trigger contextual English phrases with voice narration. Each phrase is displayed with English + Chinese translation and read aloud.
  > Examples: Jump → *"Jump up high!"* · Eat → *"Yummy! This tastes great!"* · Attack → *"Fight! Be brave!"*
- **406 new audio files** — 156 phrase pairs (EN + CN) generated via Microsoft Edge TTS, bringing total audio to 1276+
- **phraseLearn.js** — new script module handling player action event subscriptions and phrase playback
- **phrases.js** — new vocabulary file containing all 156 action phrases
- **voice.js SPECIAL_MAP** — updated 17 pronunciation mappings for improved TTS accuracy
- **4th trigger type** — player actions join entity proximity, block break/place, and item hold/switch as full trigger types

- **156 条动作短语** — 全新短语系统：玩家游玩动作（跳跃、潜行、攻击、吃东西、射箭、游泳、睡觉等）触发情境英语短语，伴随语音朗读。每条短语展示英文+中文译文并朗读。
  > 示例：跳跃 → *"Jump up high!"* · 吃东西 → *"Yummy! This tastes great!"* · 攻击 → *"Fight! Be brave!"*
- **406 个新音频文件** — 156 条短语的英文+中文语音，Edge TTS 生成，音频总数达 1276+
- **phraseLearn.js** — 新脚本模块，处理玩家动作事件订阅和短语播放
- **phrases.js** — 新词库文件，包含全部 156 条动作短语
- **voice.js SPECIAL_MAP** — 更新 17 个发音映射，提升 TTS 准确性
- **第 4 种触发类型** — 玩家动作触发与实体靠近、方块挖掘/放置、物品切换并列为完整触发类型

---

## v2.7.0 (2026-02-25)

### 📚 Vocabulary Expansion — 50 New Nouns | 词库扩充 — 50 个新名词

- **484 Words total** (up from 434) — 50 new nouns added across levels covering mob variants, food items, flora, and more:
  - **Mob variants**: `zombie_villager_v2`, `bogged`, `tadpole`, `trader_llama`
  - **Food**: `cooked_cod`, and various cooked/raw food items
  - **Flora**: flowers, saplings, and plant variants previously missing
- **Comprehensive coverage** — closes gaps in common in-game items children encounter early in gameplay

- **484 个单词**（从 434 扩充）— 新增 50 个名词，覆盖怪物变体、食物、植物等：
  - **怪物变体**：`zombie_villager_v2`、`bogged`、`tadpole`、`trader_llama`
  - **食物**：`cooked_cod` 及各类熟食/生食
  - **植物**：花朵、树苗及此前缺失的植物变体
- **覆盖补全** — 填补儿童在早期游玩中常遇到的词汇空白

---

## v2.6.1 (2026-02-24)

### 🐛 Bug Fix — sound_definitions.json 结构修复 | Audio Structure Fix

- **[修复] sound_definitions.json 结构错误** — 868 个音频条目原本错误地写在 JSON 顶层而非 `sound_definitions` 嵌套对象内，导致 Bedrock 引擎无法识别音频定义，表现为大量单词（如 sandstone 等）有 GUI 提示但无语音朗读。修复后全部 868 条目移入 `sound_definitions` 内，category 统一为 `ui`，sounds 格式统一为对象数组。
- **[调整] 冷却时间缩短** — 同类目标物的朗读间隔从 60 秒缩短为 45 秒（`config.js` 中 `cooldownSeconds: 60 → 45`），提高学习频率。
- **新增 vocabulary.js** — 词库辅助文件新增到 scripts 目录。

- **[Fix] sound_definitions.json structure** — 868 audio entries were incorrectly placed at the JSON root level instead of inside the `sound_definitions` nested object, causing Bedrock engine to not recognize audio definitions (words like sandstone showed GUI prompts but no voice). All 868 entries moved inside `sound_definitions`, category unified as `ui`, sounds formatted as object arrays.
- **[Tweak] Cooldown reduced** — Per-word cooldown shortened from 60s to 45s (`cooldownSeconds: 60 → 45`), increasing learning frequency.
- **New vocabulary.js** — Added vocabulary helper file to scripts directory.

---

## v2.6.0 (2026-02-23)

### Quest System Upgrade | 任务系统升级

- **Block quests** — quests now include "⛏ DIG: {block}" in addition to "🔍 FIND: {entity}"
- **50/50 mix** — random selection between entity and block quests
- **Dual completion** — block quests complete on break OR place

- **方块任务** — 任务系统新增「⛏ 挖掘：{方块}」类型，与原有「🔍 找到：{生物}」并行
- **随机混合** — 实体任务和方块任务各占 50%
- **双向完成** — 挖掘或放置目标方块均可完成任务

---

## v2.5.0 (2026-02-23)

### 🚀 Major Update — 434 Words & Gameplay-Progression Levels | 434词库 & 游戏进程分级

- **434 Words** — expanded from 156 to 434 words (278 new words)
- **5-Level Gameplay Progression** — levels now mirror natural Minecraft journey:
  - Lv1: First Day (~100 words)
  - Lv2: First Week (~100 words)
  - Lv3: Exploration (~100 words)
  - Lv4: Nether Journey (~100 words)
  - Lv5: The End (~34 words)
- **Item Trigger** — switch held items to learn their names (3rd trigger type alongside entity proximity & block break/place)
- **Playback Lock** — global 4-second audio lock prevents overlapping narration
- **Out-of-Level Lightweight Experience** — words above current level still trigger (ActionBar + voice) but without celebration/XP, so curiosity isn't punished
- **Edge TTS Audio Regeneration** — all 868 audio files regenerated using Microsoft Edge TTS (en-US-JennyNeural + zh-CN-XiaoxiaoNeural)

- **434 个单词** — 从 156 词扩充到 434 词（新增 278 词）
- **5 级游戏进程分级** — 等级按游戏自然进程划分：
  - Lv1：第一天（~100 词）
  - Lv2：第一周（~100 词）
  - Lv3：探索期（~100 词）
  - Lv4：下界征途（~100 词）
  - Lv5：终末之地（~34 词）
- **物品触发** — 切换手持物品触发学习（第 3 种触发方式，与实体靠近、方块挖掘/放置并列）
- **播放锁** — 全局 4 秒音频锁，防止语音重叠播放
- **超纲词轻量体验** — 高于当前等级的词仍可触发（ActionBar + 语音），但不触发庆祝/经验值，满足好奇心不增加负担
- **Edge TTS 音频重新生成** — 全部 868 个音频文件使用 Microsoft Edge TTS 重新生成（en-US-JennyNeural + zh-CN-XiaoxiaoNeural）

---

## v2.0.0 (2026-02-23)

### 🚀 Major Update — Voice & Leveling System | 语音朗读 & 分级系统

- **Voice Narration** — 312 TTS audio files (EN: JennyNeural, CN: XiaoxiaoNeural), every word read aloud in English then Chinese
- **5-Level Progression** — words organized into themed levels (Farm Life → Exploring Nature → Miner's Path → Brave Fighter → Master Workshop)
- **156 Words** — expanded from 55 to 156 words across 5 levels
- **Level-Up System** — unlock 80% of current level to advance, with celebration animation
- **Resource Pack** — new `EnglishLearning_RP` with all audio assets
- **Config File** — external `config.json` for customizable settings
- **Bug Fix** — playsound coordinates now use player position instead of world origin

- **语音朗读** — 312 个 TTS 音频文件，每个单词先读英文再读中文
- **5 级进阶系统** — 按主题分级（农场生活→探索自然→矿工之路→勇者战斗→大师工坊）
- **156 个单词** — 从 55 词扩充到 156 词
- **升级系统** — 解锁当前等级 80% 单词即可升级，触发庆祝动画
- **资源包** — 新增 `EnglishLearning_RP` 包含所有音频
- **配置文件** — 外置 `config.json` 支持自定义设置
- **Bug 修复** — playsound 坐标改为使用玩家位置

---

## v1.0.0 (2026-02-22)

### 🎉 Initial Release | 首次发布

- **Animal Encounter** — 25 animals with EN/CN/phonetic display on proximity
- **Block Learning** — 30 common blocks shown on break/place
- **Auto Quests** — automatic find-the-animal quests every 5 minutes
- **Word Album** — `/words` command to check collection progress
- **Progress Persistence** — saved via Dynamic Properties

- **动物邂逅** — 25 种动物，靠近时显示英文/中文/音标
- **方块学习** — 30 种常见方块，挖掘/放置时显示
- **自动寻宝** — 每 5 分钟自动发布找动物任务
- **单词图鉴** — `/words` 命令查看收集进度
- **进度持久化** — 通过 Dynamic Properties 保存
