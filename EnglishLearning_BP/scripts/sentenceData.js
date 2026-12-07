// sentenceData.js - v4.2 situational sentences and dialogues
// Trigger types: join | interact | interactBlock | pickup | kill | place | death | respawn | lowHealth | hunger | toolBreak | time | weather | onFire | break
// Each situation unlocks once per player when its level is reached.

export const situationsByLevel = {
  level1: [
    {
      id: "join_welcome",
      trigger: "join",
      once: true,
      lines: [
        { speaker: "Narrator", en: "Welcome to Minecraft! Let's learn English together.", cn: "欢迎来到我的世界！我们一起学英语吧。" },
        { speaker: "You", en: "Okay! Let's start.", cn: "好的！我们开始吧。" },
      ],
    },
    {
      id: "sleep_bed",
      trigger: "interactBlock",
      target: "minecraft:bed",
      time: "night",
      once: true,
      lines: [
        { speaker: "You", en: "Good night! Sweet dreams.", cn: "晚安！做个好梦。" },
        { speaker: "Narrator", en: "Sleeping in a bed sets your respawn point.", cn: "睡在床上会设置你的重生点。" },
      ],
    },
    {
      id: "feed_chicken",
      trigger: "interact",
      target: "minecraft:chicken",
      item: "minecraft:wheat_seeds",
      lines: [
        { speaker: "You", en: "Here you are, little chicken.", cn: "给你，小鸡。" },
      ],
    },
    {
      id: "pet_cat",
      trigger: "interact",
      target: "minecraft:cat",
      lines: [
        { speaker: "You", en: "Hello, kitty! You are so cute.", cn: "你好，小猫！你真可爱。" },
      ],
    },
    {
      id: "first_apple",
      trigger: "pickup",
      target: "minecraft:apple",
      once: true,
      lines: [
        { speaker: "You", en: "An apple! I'm hungry.", cn: "一个苹果！我饿了。" },
        { speaker: "Narrator", en: "Eat it to restore your health.", cn: "吃掉它可以恢复生命值。" },
      ],
    },
    {
      id: "first_bread",
      trigger: "pickup",
      target: "minecraft:bread",
      once: true,
      lines: [
        { speaker: "You", en: "Bread! It smells good.", cn: "面包！闻起来真香。" },
      ],
    },
    {
      id: "first_egg",
      trigger: "pickup",
      target: "minecraft:egg",
      once: true,
      lines: [
        { speaker: "You", en: "An egg! Maybe a chicken will hatch.", cn: "一个鸡蛋！也许会孵出小鸡。" },
      ],
    },
    {
      id: "first_wool",
      trigger: "pickup",
      target: "minecraft:white_wool",
      once: true,
      lines: [
        { speaker: "You", en: "Soft wool! We can make a bed.", cn: "柔软的羊毛！我们可以做一张床。" },
      ],
    },
    {
      id: "first_milk",
      trigger: "interact",
      target: "minecraft:cow",
      item: "minecraft:bucket",
      once: true,
      lines: [
        { speaker: "You", en: "Fresh milk! It can clear bad effects.", cn: "新鲜的牛奶！它可以清除不好的效果。" },
      ],
    },
    {
      id: "first_torch",
      trigger: "pickup",
      target: "minecraft:torch",
      once: true,
      lines: [
        { speaker: "You", en: "A torch! Now we can see in the dark.", cn: "一支火把！现在我们能在黑暗中看清了。" },
        { speaker: "Narrator", en: "Be careful. Monsters are afraid of light.", cn: "小心，怪物害怕光。" },
      ],
    },
    {
      id: "first_boat",
      trigger: "pickup",
      target: "minecraft:oak_boat",
      once: true,
      lines: [
        { speaker: "You", en: "A boat! Let's sail on the river.", cn: "一艘船！我们沿着河航行吧。" },
      ],
    },
    {
      id: "first_bone",
      trigger: "pickup",
      target: "minecraft:bone",
      once: true,
      lines: [
        { speaker: "You", en: "A bone! Wolves love bones.", cn: "一根骨头！狼喜欢骨头。" },
      ],
    },
    // v4.1 survival feedback. Specific death causes come before the generic one.
    {
      id: "death_fall",
      trigger: "death",
      cause: "fall",
      lines: [
        { speaker: "Narrator", en: "That was a long fall. Watch your step.", cn: "摔得很重。注意脚下。" },
      ],
    },
    {
      id: "death_lava",
      trigger: "death",
      cause: "lava",
      lines: [
        { speaker: "Narrator", en: "Lava is dangerous! Stay away from it.", cn: "岩浆很危险！离它远一点。" },
      ],
    },
    {
      id: "death_drown",
      trigger: "death",
      cause: "drowning",
      lines: [
        { speaker: "Narrator", en: "You ran out of air. Take a deep breath.", cn: "你的氧气用完了。深呼吸。" },
      ],
    },
    {
      id: "death_mob",
      trigger: "death",
      cause: "entityAttack",
      lines: [
        { speaker: "Narrator", en: "A monster got you. Let's fight back next time.", cn: "怪物打败了你。下次我们反击。" },
      ],
    },
    {
      id: "death_freezing",
      trigger: "death",
      cause: "freezing",
      lines: [
        { speaker: "Narrator", en: "You froze! Let's go somewhere warm.", cn: "你冻僵了！我们去暖和的地方吧。" },
      ],
    },
    {
      id: "death_explosion",
      trigger: "death",
      cause: ["entityExplosion", "blockExplosion"],
      lines: [
        { speaker: "Narrator", en: "An explosion! Be careful with TNT.", cn: "爆炸了！小心炸药。" },
      ],
    },
    {
      id: "death_projectile",
      trigger: "death",
      cause: "projectile",
      lines: [
        { speaker: "Narrator", en: "Arrows can hurt. Keep moving!", cn: "箭会伤人。保持移动！" },
      ],
    },
    {
      id: "death_generic",
      trigger: "death",
      lines: [
        { speaker: "Narrator", en: "Oh no! You died. Don't worry. Try again!", cn: "哦不！你死了。别担心，再试一次！" },
        { speaker: "Narrator", en: "Every mistake helps you learn.", cn: "每一次失误都会帮助你学习。" },
      ],
    },
    {
      id: "respawn_back",
      trigger: "respawn",
      lines: [
        { speaker: "Narrator", en: "You're back! Let's continue our adventure.", cn: "你回来了！我们继续冒险吧。" },
      ],
    },
    {
      id: "low_health_critical",
      trigger: "lowHealth",
      threshold: 3,
      cooldown: 1200,
      lines: [
        { speaker: "Narrator", en: "You're almost out of health! Run away!", cn: "你的生命值快没了！快跑！" },
      ],
    },
    {
      id: "low_health",
      trigger: "lowHealth",
      threshold: 6,
      cooldown: 1200,
      lines: [
        { speaker: "Narrator", en: "Your health is low. Eat something!", cn: "你的生命值很低。吃点东西吧！" },
      ],
    },
    {
      id: "hungry",
      trigger: "hunger",
      threshold: 6,
      cooldown: 1200,
      lines: [
        { speaker: "Narrator", en: "You're hungry. Let's find some food.", cn: "你饿了。我们去找点吃的吧。" },
      ],
    },
    {
      id: "tool_break",
      trigger: "toolBreak",
      cooldown: 400,
      lines: [
        { speaker: "Narrator", en: "Your tool broke. Let's make a new one.", cn: "你的工具坏了。我们做一把新的吧。" },
      ],
    },
    {
      id: "night_fall",
      trigger: "time",
      time: "night",
      lines: [
        { speaker: "Narrator", en: "It's getting dark. Let's go home.", cn: "天黑了。我们回家吧。" },
      ],
    },
    {
      id: "midnight_monsters",
      trigger: "time",
      time: "midnight",
      lines: [
        { speaker: "Narrator", en: "It's midnight. Monsters are nearby.", cn: "午夜了。怪物在附近。" },
      ],
    },
    {
      id: "sunrise",
      trigger: "time",
      time: "dawn",
      lines: [
        { speaker: "Narrator", en: "Good morning! A new day begins.", cn: "早上好！新的一天开始了。" },
      ],
    },
    {
      id: "rain_start",
      trigger: "weather",
      weather: "Rain",
      cooldown: 600,
      lines: [
        { speaker: "Narrator", en: "It's raining. Let's find shelter.", cn: "下雨了。我们找个地方躲雨吧。" },
      ],
    },
    {
      id: "thunder_start",
      trigger: "weather",
      weather: "Thunder",
      cooldown: 600,
      lines: [
        { speaker: "Narrator", en: "Thunder! Let's stay inside.", cn: "打雷了！我们待在室内吧。" },
      ],
    },
    {
      id: "rain_stop",
      trigger: "weather",
      weather: "Clear",
      cooldown: 600,
      lines: [
        { speaker: "Narrator", en: "The rain stopped. Let's go outside.", cn: "雨停了。我们出去吧。" },
      ],
    },
    {
      id: "on_fire",
      trigger: "onFire",
      cooldown: 400,
      lines: [
        { speaker: "Narrator", en: "You're on fire! Jump into water!", cn: "你着火了！快跳进水里！" },
      ],
    },
    // v4.2 crafting and station milestones.
    {
      id: "first_crafting_table",
      trigger: "pickup",
      target: "minecraft:crafting_table",
      once: true,
      lines: [
        { speaker: "You", en: "A crafting table! Now we can make tools.", cn: "工作台！现在我们可以做工具了。" },
      ],
    },
    {
      id: "first_furnace",
      trigger: "pickup",
      target: "minecraft:furnace",
      once: true,
      lines: [
        { speaker: "You", en: "A furnace! We can smelt ore now.", cn: "熔炉！现在我们可以冶炼矿石了。" },
      ],
    },
    {
      id: "first_chest",
      trigger: "pickup",
      target: "minecraft:chest",
      once: true,
      lines: [
        { speaker: "You", en: "A chest! Let's store our things.", cn: "箱子！我们把东西存起来吧。" },
      ],
    },
    {
      id: "place_torch",
      trigger: "place",
      target: "minecraft:torch",
      cooldown: 400,
      lines: [
        { speaker: "You", en: "A torch! Now it's brighter here.", cn: "火把！这里更亮了。" },
      ],
    },
  ],

  level2: [
    {
      id: "villager_hello",
      trigger: "interact",
      target: "minecraft:villager_v2",
      once: true,
      lines: [
        { speaker: "You", en: "Hello, villager! Nice to meet you.", cn: "你好，村民！很高兴见到你。" },
      ],
    },
    {
      id: "trade_greeting",
      trigger: "interact",
      target: "minecraft:villager_v2",
      once: true,
      lines: [
        { speaker: "Villager", en: "Hello! What would you like to buy?", cn: "你好！你想买什么？" },
        { speaker: "You", en: "I'd like some bread, please.", cn: "我想买一些面包，谢谢。" },
      ],
    },
    {
      id: "trade_emerald",
      trigger: "interact",
      target: "minecraft:villager_v2",
      once: true,
      lines: [
        { speaker: "Villager", en: "Three emeralds for one bread. Is that okay?", cn: "三个绿宝石换一个面包，可以吗？" },
        { speaker: "You", en: "Yes, please. Here you are.", cn: "好的，给你。" },
        { speaker: "Villager", en: "Thank you! Come again.", cn: "谢谢！欢迎再来。" },
      ],
    },
    {
      id: "trade_sell",
      trigger: "interact",
      target: "minecraft:villager_v2",
      once: true,
      lines: [
        { speaker: "You", en: "I have some wheat to sell.", cn: "我有一些小麦想卖。" },
        { speaker: "Villager", en: "I can give you three emeralds.", cn: "我可以给你三个绿宝石。" },
      ],
    },
    {
      id: "first_emerald",
      trigger: "pickup",
      target: "minecraft:emerald",
      once: true,
      lines: [
        { speaker: "You", en: "An emerald! Let's trade with the villagers.", cn: "一颗绿宝石！我们去和村民交易吧。" },
      ],
    },
    {
      id: "first_iron",
      trigger: "pickup",
      target: "minecraft:raw_iron",
      once: true,
      lines: [
        { speaker: "You", en: "Iron! We can make tools and armor.", cn: "铁！我们可以做工具和盔甲了。" },
      ],
    },
    {
      id: "first_wheat",
      trigger: "pickup",
      target: "minecraft:wheat",
      once: true,
      lines: [
        { speaker: "You", en: "Wheat! We can make bread.", cn: "小麦！我们可以做面包了。" },
      ],
    },
    {
      id: "tame_wolf",
      trigger: "interact",
      target: "minecraft:wolf",
      item: "minecraft:bone",
      once: true,
      lines: [
        { speaker: "You", en: "Good boy! You are my friend now.", cn: "好孩子！你现在是我的朋友了。" },
        { speaker: "Narrator", en: "A wolf will follow you and help you fight.", cn: "狼会跟着你，还会帮你战斗。" },
      ],
    },
    {
      id: "catch_fish",
      trigger: "pickup",
      target: ["minecraft:cod", "minecraft:salmon"],
      once: true,
      lines: [
        { speaker: "You", en: "I caught a fish!", cn: "我钓到一条鱼！" },
        { speaker: "Narrator", en: "Great! Let's cook it for dinner.", cn: "太棒了！我们把它煮了当晚餐吧。" },
      ],
    },
    {
      id: "first_coal",
      trigger: "pickup",
      target: "minecraft:coal",
      once: true,
      lines: [
        { speaker: "You", en: "Coal! We can make torches.", cn: "煤炭！我们可以做火把了。" },
      ],
    },
    {
      id: "first_gold",
      trigger: "pickup",
      target: "minecraft:raw_gold",
      once: true,
      lines: [
        { speaker: "You", en: "Gold! It shines so bright.", cn: "金子！它闪闪发光。" },
      ],
    },
    {
      id: "first_pumpkin",
      trigger: "pickup",
      target: "minecraft:pumpkin",
      once: true,
      lines: [
        { speaker: "You", en: "A pumpkin! Let's make a jack-o'-lantern.", cn: "一个南瓜！我们来做南瓜灯吧。" },
      ],
    },
    {
      id: "first_iron_pickaxe",
      trigger: "pickup",
      target: "minecraft:iron_pickaxe",
      once: true,
      lines: [
        {
          speaker: "You",
          en: "An iron pickaxe! It's stronger than stone.",
          cn: "铁镐！它比石镐更强。",
          cnTts: "铁稿！它比石稿更强。",
        },
      ],
    },
    {
      id: "first_shield",
      trigger: "pickup",
      target: "minecraft:shield",
      once: true,
      lines: [
        { speaker: "You", en: "A shield! It can block attacks.", cn: "盾牌！它可以挡住攻击。" },
      ],
    },
    {
      id: "first_bow",
      trigger: "pickup",
      target: "minecraft:bow",
      once: true,
      lines: [
        { speaker: "You", en: "A bow! Let's practice shooting.", cn: "弓！我们来练习射箭吧。" },
      ],
    },
    {
      id: "first_fishing_rod",
      trigger: "pickup",
      target: "minecraft:fishing_rod",
      once: true,
      lines: [
        { speaker: "You", en: "A fishing rod! Let's catch some fish.", cn: "钓鱼竿！我们去钓鱼吧。" },
      ],
    },
  ],

  level3: [
    {
      id: "first_diamond",
      trigger: "pickup",
      target: "minecraft:diamond",
      once: true,
      lines: [
        { speaker: "You", en: "Wow! Is that a diamond?", cn: "哇！那是钻石吗？" },
        { speaker: "Narrator", en: "Yes! Great job. Diamonds are very rare.", cn: "是的！干得好。钻石非常稀有。" },
      ],
    },
    {
      id: "first_redstone",
      trigger: "pickup",
      target: "minecraft:redstone",
      once: true,
      lines: [
        { speaker: "You", en: "Redstone! Let's build something fun.", cn: "红石！我们来做点好玩的东西吧。" },
      ],
    },
    {
      id: "first_lapis",
      trigger: "pickup",
      target: "minecraft:lapis_lazuli",
      once: true,
      lines: [
        { speaker: "You", en: "Lapis lazuli! A beautiful blue stone.", cn: "青金石！一块漂亮的蓝色石头。" },
        { speaker: "Narrator", en: "We can use it to enchant things.", cn: "我们可以用它来附魔。" },
      ],
    },
    {
      id: "first_obsidian",
      trigger: "pickup",
      target: "minecraft:obsidian",
      once: true,
      lines: [
        { speaker: "You", en: "Obsidian! We need a diamond pickaxe for this.", cn: "黑曜石！我们需要钻石镐才能挖它。" },
      ],
    },
    {
      id: "explore_cave",
      trigger: "pickup",
      target: "minecraft:deepslate",
      once: true,
      lines: [
        { speaker: "You", en: "Deepslate! We are deep underground.", cn: "深板岩！我们已经到地下了。" },
        { speaker: "Narrator", en: "Be careful. Monsters may be nearby.", cn: "小心，附近可能有怪物。" },
      ],
    },
    {
      id: "first_amethyst",
      trigger: "pickup",
      target: "minecraft:amethyst_shard",
      once: true,
      lines: [
        { speaker: "You", en: "Amethyst! It makes a beautiful sound.", cn: "紫水晶！它会发出好听的声音。" },
      ],
    },
    {
      id: "first_copper",
      trigger: "pickup",
      target: "minecraft:raw_copper",
      once: true,
      lines: [
        { speaker: "You", en: "Copper! We can make a lightning rod.", cn: "铜！我们可以做避雷针了。" },
      ],
    },
    {
      id: "first_mushroom",
      trigger: "pickup",
      target: ["minecraft:red_mushroom", "minecraft:brown_mushroom"],
      once: true,
      lines: [
        { speaker: "You", en: "A mushroom! Let's make mushroom stew.", cn: "一个蘑菇！我们来做蘑菇煲吧。" },
      ],
    },
    {
      id: "first_snowball",
      trigger: "pickup",
      target: "minecraft:snowball",
      once: true,
      lines: [
        { speaker: "You", en: "A snowball! Let's have a snowball fight.", cn: "一个雪球！我们来打雪仗吧。" },
      ],
    },
    {
      id: "first_flint",
      trigger: "pickup",
      target: "minecraft:flint",
      once: true,
      lines: [
        { speaker: "You", en: "Flint! We can make a flint and steel.", cn: "燧石！我们可以做打火石了。" },
      ],
    },
    {
      id: "first_bucket",
      trigger: "pickup",
      target: "minecraft:bucket",
      once: true,
      lines: [
        { speaker: "You", en: "A bucket! We can carry water.", cn: "一个桶！我们可以装水了。" },
      ],
    },
    {
      id: "first_map",
      trigger: "pickup",
      target: "minecraft:empty_map",
      once: true,
      lines: [
        { speaker: "You", en: "A map! Let's explore the world.", cn: "一张地图！我们去探索世界吧。" },
      ],
    },
    {
      id: "first_diamond_sword",
      trigger: "pickup",
      target: "minecraft:diamond_sword",
      once: true,
      lines: [
        { speaker: "You", en: "A diamond sword! You are ready for battle.", cn: "钻石剑！你准备好战斗了。" },
      ],
    },
    {
      id: "use_enchanting_table",
      trigger: "interactBlock",
      target: "minecraft:enchanting_table",
      cooldown: 1200,
      lines: [
        { speaker: "You", en: "Enchanting! Your gear can become stronger.", cn: "附魔！你的装备可以变得更强。" },
      ],
    },
    {
      id: "use_anvil",
      trigger: "interactBlock",
      target: "minecraft:anvil",
      cooldown: 1200,
      lines: [
        { speaker: "You", en: "An anvil! We can repair and rename items.", cn: "铁砧！我们可以修理和命名物品。" },
      ],
    },
    {
      id: "use_grindstone",
      trigger: "interactBlock",
      target: "minecraft:grindstone",
      cooldown: 1200,
      lines: [
        { speaker: "You", en: "A grindstone! We can repair your tools.", cn: "砂轮！我们可以修理工具。" },
      ],
    },
  ],

  level4: [
    {
      id: "first_blaze_rod",
      trigger: "pickup",
      target: "minecraft:blaze_rod",
      once: true,
      lines: [
        { speaker: "You", en: "A blaze rod! We can brew potions.", cn: "一根烈焰棒！我们可以酿造药水了。" },
      ],
    },
    {
      id: "first_potion",
      trigger: "pickup",
      target: "minecraft:potion",
      once: true,
      lines: [
        { speaker: "You", en: "A potion! What does it do?", cn: "一瓶药水！它是做什么的？" },
        { speaker: "Narrator", en: "Drink it carefully. It may help you.", cn: "小心地喝下去，它可能会帮助你。" },
      ],
    },
    {
      id: "first_netherite",
      trigger: "pickup",
      target: "minecraft:netherite_scrap",
      once: true,
      lines: [
        { speaker: "You", en: "Ancient debris! We can make netherite.", cn: "远古残骸！我们可以做下界合金了。" },
      ],
    },
    {
      id: "first_strider",
      trigger: "interact",
      target: "minecraft:strider",
      once: true,
      lines: [
        { speaker: "You", en: "A strider! Let's ride across the lava.", cn: "一只炽足兽！我们骑着它穿过岩浆吧。" },
        { speaker: "Narrator", en: "Hold on tight!", cn: "抓紧了！" },
      ],
    },
    {
      id: "first_piglin",
      trigger: "interact",
      target: "minecraft:piglin",
      once: true,
      lines: [
        { speaker: "You", en: "A piglin! Don't look them in the eyes.", cn: "一个猪灵！不要直视它们的眼睛。" },
      ],
    },
    {
      id: "first_wither",
      trigger: "kill",
      target: "minecraft:wither",
      once: true,
      lines: [
        { speaker: "You", en: "You defeated the Wither! Amazing!", cn: "你打败了凋灵！太厉害了！" },
      ],
    },
    {
      id: "first_golden_apple",
      trigger: "pickup",
      target: "minecraft:golden_apple",
      once: true,
      lines: [
        { speaker: "You", en: "A golden apple! It can heal you.", cn: "一个金苹果！它可以治疗你。" },
      ],
    },
    {
      id: "first_ender_pearl",
      trigger: "pickup",
      target: "minecraft:ender_pearl",
      once: true,
      lines: [
        { speaker: "You", en: "An ender pearl! Throw it to teleport.", cn: "一颗末影珍珠！扔出去可以传送。" },
      ],
    },
    {
      id: "first_crossbow",
      trigger: "pickup",
      target: "minecraft:crossbow",
      once: true,
      lines: [
        { speaker: "You", en: "A crossbow! It shoots arrows fast.", cn: "一把弩！它射箭很快。" },
      ],
    },
    {
      id: "first_ancient_debris",
      trigger: "pickup",
      target: "minecraft:ancient_debris",
      once: true,
      lines: [
        { speaker: "You", en: "Ancient debris! Mine it with a diamond pickaxe.", cn: "远古残骸！用钻石镐挖它。" },
      ],
    },
    {
      id: "first_blaze_powder",
      trigger: "pickup",
      target: "minecraft:blaze_powder",
      once: true,
      lines: [
        { speaker: "You", en: "Blaze powder! We need it for potions.", cn: "烈焰粉！我们需要它来酿造药水。" },
      ],
    },
    {
      id: "first_magma_cream",
      trigger: "pickup",
      target: "minecraft:magma_cream",
      once: true,
      lines: [
        { speaker: "You", en: "Magma cream! It can help us swim in lava.", cn: "岩浆膏！它可以帮助我们在岩浆里游泳。" },
      ],
    },
    {
      id: "use_brewing_stand",
      trigger: "interactBlock",
      target: "minecraft:brewing_stand",
      cooldown: 1200,
      lines: [
        { speaker: "You", en: "A brewing stand! Let's make a potion.", cn: "酿造台！我们来酿一瓶药水。" },
      ],
    },
    {
      id: "use_smithing_table",
      trigger: "interactBlock",
      target: "minecraft:smithing_table",
      cooldown: 1200,
      lines: [
        { speaker: "You", en: "A smithing table! Let's upgrade your gear.", cn: "锻造台！我们来升级装备。" },
      ],
    },
    {
      id: "harvest_wheat",
      trigger: "break",
      target: "minecraft:wheat",
      cooldown: 600,
      lines: [
        { speaker: "You", en: "You harvested wheat! Let's make bread.", cn: "你收获了小麦！我们来做面包吧。" },
      ],
    },
    {
      id: "plant_seeds",
      trigger: "interactBlock",
      target: "minecraft:farmland",
      item: "minecraft:wheat_seeds",
      cooldown: 600,
      lines: [
        { speaker: "You", en: "You planted seeds! Wait for them to grow.", cn: "你种下了种子！等它们长大吧。" },
      ],
    },
  ],

  level5: [
    {
      id: "first_elytra",
      trigger: "pickup",
      target: "minecraft:elytra",
      once: true,
      lines: [
        { speaker: "You", en: "An elytra! Let's fly!", cn: "一对鞘翅！我们飞吧！" },
        { speaker: "Narrator", en: "Jump and press the button to glide.", cn: "跳起来，按下按钮滑翔。" },
      ],
    },
    {
      id: "first_dragon",
      trigger: "kill",
      target: "minecraft:ender_dragon",
      once: true,
      lines: [
        { speaker: "You", en: "We did it! The dragon is gone!", cn: "我们做到了！末影龙被击败了！" },
        { speaker: "Narrator", en: "Congratulations! You saved the world.", cn: "恭喜！你拯救了世界。" },
        { speaker: "You", en: "Thank you for playing with me.", cn: "谢谢你陪我一起玩。" },
      ],
    },
    {
      id: "first_shulker_shell",
      trigger: "pickup",
      target: "minecraft:shulker_shell",
      once: true,
      lines: [
        { speaker: "You", en: "A shulker shell! We can make a shulker box.", cn: "一个潜影壳！我们可以做潜影盒了。" },
      ],
    },
    {
      id: "first_chorus_fruit",
      trigger: "pickup",
      target: "minecraft:chorus_fruit",
      once: true,
      lines: [
        { speaker: "You", en: "Chorus fruit! It can teleport you.", cn: "紫颂果！它可以让你传送。" },
      ],
    },
    {
      id: "first_beacon",
      trigger: "place",
      target: "minecraft:beacon",
      once: true,
      lines: [
        { speaker: "You", en: "A beacon! It shines into the sky.", cn: "一座信标！它照亮了天空。" },
      ],
    },
    {
      id: "first_conduit",
      trigger: "place",
      target: "minecraft:conduit",
      once: true,
      lines: [
        { speaker: "You", en: "The conduit protects us underwater.", cn: "潮涌核心保护我们在水下活动。" },
      ],
    },
    {
      id: "first_totem",
      trigger: "pickup",
      target: "minecraft:totem_of_undying",
      once: true,
      lines: [
        { speaker: "You", en: "A totem of undying! It can save your life.", cn: "一个不死图腾！它可以救你一命。" },
      ],
    },
    {
      id: "first_nether_star",
      trigger: "pickup",
      target: "minecraft:nether_star",
      once: true,
      lines: [
        { speaker: "You", en: "A nether star! We can make a beacon.", cn: "一颗下界之星！我们可以做信标了。" },
      ],
    },
    {
      id: "first_dragon_egg",
      trigger: "pickup",
      target: "minecraft:dragon_egg",
      once: true,
      lines: [
        { speaker: "You", en: "The dragon egg! What a treasure!", cn: "龙蛋！真是宝贝！" },
      ],
    },
    {
      id: "first_echo_shard",
      trigger: "pickup",
      target: "minecraft:echo_shard",
      once: true,
      lines: [
        { speaker: "You", en: "An echo shard! It can help us find the ancient city.", cn: "一个回响碎片！它可以帮助我们找到远古城市。" },
      ],
    },
    {
      id: "first_enchanted_golden_apple",
      trigger: "pickup",
      target: "minecraft:enchanted_golden_apple",
      once: true,
      lines: [
        { speaker: "You", en: "An enchanted golden apple! It is very rare.", cn: "一个附魔金苹果！它非常稀有。" },
      ],
    },
    {
      id: "first_heart_of_the_sea",
      trigger: "pickup",
      target: "minecraft:heart_of_the_sea",
      once: true,
      lines: [
        { speaker: "You", en: "The heart of the sea! We can make a conduit.", cn: "海洋之心！我们可以做潮涌核心了。" },
      ],
    },
    {
      id: "use_loom",
      trigger: "interactBlock",
      target: "minecraft:loom",
      cooldown: 1200,
      lines: [
        { speaker: "You", en: "A loom! Let's make a banner.", cn: "织布机！我们来做一面旗帜。" },
      ],
    },
    {
      id: "use_cartography_table",
      trigger: "interactBlock",
      target: "minecraft:cartography_table",
      cooldown: 1200,
      lines: [
        { speaker: "You", en: "A cartography table! Let's make a map.", cn: "制图台！我们来做一张地图。" },
      ],
    },
    {
      id: "shear_sheep",
      trigger: "interact",
      target: "minecraft:sheep",
      item: "minecraft:shears",
      cooldown: 600,
      lines: [
        { speaker: "You", en: "You got wool! Let's make a bed.", cn: "你得到了羊毛！我们做一张床吧。" },
      ],
    },
    {
      id: "place_bed",
      trigger: "place",
      target: "minecraft:bed",
      cooldown: 600,
      lines: [
        { speaker: "You", en: "A bed! Now we have a place to sleep.", cn: "床！现在我们有地方睡觉了。" },
      ],
    },
  ],
};

const extraSituations = [
  {
    level: 1,
    id: "feed_pig",
    trigger: "interact",
    target: "minecraft:pig",
    item: "minecraft:carrot",
    cooldown: 600,
    lines: [
      { speaker: "You", en: "Pigs love carrots. Here you go!", cn: "猪喜欢胡萝卜。给你！" },
      { speaker: "Narrator", en: "Carrots help pigs grow.", cn: "胡萝卜能让猪长大。" },
    ],
  },
  {
    level: 1,
    id: "ride_horse",
    trigger: "interact",
    target: "minecraft:horse",
    item: "minecraft:saddle",
    once: true,
    lines: [
      { speaker: "You", en: "Let's go for a ride!", cn: "我们去兜风吧！" },
      { speaker: "Narrator", en: "Hold the saddle to ride a horse.", cn: "拿着鞍就可以骑马。" },
    ],
  },
  {
    level: 1,
    id: "place_sapling",
    trigger: "place",
    target: "minecraft:oak_sapling",
    cooldown: 600,
    lines: [
      { speaker: "You", en: "Plant the sapling. It will grow into a tree.", cn: "种下树苗。它会长成一棵树。" },
    ],
  },
  {
    level: 1,
    id: "place_ladder",
    trigger: "place",
    target: "minecraft:ladder",
    cooldown: 600,
    lines: [
      { speaker: "You", en: "A ladder helps me climb.", cn: "梯子能帮我往上爬。" },
    ],
  },
  {
    level: 1,
    id: "ring_bell",
    trigger: "interactBlock",
    target: "minecraft:bell",
    cooldown: 600,
    lines: [
      { speaker: "You", en: "Ring the bell! The villagers can hear it.", cn: "敲钟！村民能听见。" },
    ],
  },
  {
    level: 1,
    id: "use_composter",
    trigger: "interactBlock",
    target: "minecraft:composter",
    once: true,
    lines: [
      { speaker: "You", en: "Put plants in the composter to make bone meal.", cn: "把植物放进堆肥桶可以做骨粉。" },
    ],
  },
  {
    level: 1,
    id: "place_campfire",
    trigger: "place",
    target: "minecraft:campfire",
    cooldown: 600,
    lines: [
      { speaker: "You", en: "A campfire keeps us warm.", cn: "营火能让我们暖和。" },
    ],
  },
  {
    level: 1,
    id: "place_lantern",
    trigger: "place",
    target: "minecraft:lantern",
    cooldown: 600,
    lines: [
      { speaker: "You", en: "A lantern lights up the dark.", cn: "灯笼能照亮黑暗。" },
    ],
  },
  {
    level: 1,
    id: "harvest_carrot",
    trigger: "pickup",
    target: "minecraft:carrot",
    once: true,
    lines: [
      { speaker: "You", en: "A fresh carrot! Crunchy and sweet.", cn: "新鲜的胡萝卜！又脆又甜。" },
    ],
  },
  {
    level: 1,
    id: "harvest_potato",
    trigger: "pickup",
    target: "minecraft:potato",
    once: true,
    lines: [
      { speaker: "You", en: "Potatoes! We can bake them later.", cn: "土豆！我们待会儿可以烤着吃。" },
    ],
  },
  {
    level: 2,
    id: "meet_wandering_trader",
    trigger: "interact",
    target: "minecraft:wandering_trader",
    once: true,
    lines: [
      { speaker: "You", en: "A wandering trader! What do you have today?", cn: "流浪商人！你今天卖什么？" },
      { speaker: "Narrator", en: "Wandering traders bring rare items from far away.", cn: "流浪商人会带来远方的稀有物品。" },
    ],
  },
  {
    level: 2,
    id: "tame_parrot",
    trigger: "interact",
    target: "minecraft:parrot",
    item: "minecraft:wheat_seeds",
    once: true,
    lines: [
      { speaker: "You", en: "The parrot likes the seeds. Come with me!", cn: "鹦鹉喜欢这些种子。跟我走吧！" },
      { speaker: "Narrator", en: "Parrots can sit on your shoulder.", cn: "鹦鹉可以站在你的肩膀上。" },
    ],
  },
  {
    level: 2,
    id: "feed_wolf",
    trigger: "interact",
    target: "minecraft:wolf",
    item: "minecraft:cooked_beef",
    cooldown: 600,
    lines: [
      { speaker: "You", en: "Good dog! Have some meat.", cn: "好狗狗！吃点肉吧。" },
      { speaker: "Narrator", en: "A well-fed wolf is a strong friend.", cn: "吃得好的狼是强壮的朋友。" },
    ],
  },
  {
    level: 2,
    id: "use_compass",
    trigger: "pickup",
    target: "minecraft:compass",
    once: true,
    lines: [
      { speaker: "You", en: "The compass points to my spawn point.", cn: "指南针指向我的出生点。" },
      { speaker: "Narrator", en: "Follow it to find your way home.", cn: "跟着它就能找到回家的路。" },
    ],
  },
  {
    level: 2,
    id: "use_clock",
    trigger: "pickup",
    target: "minecraft:clock",
    once: true,
    lines: [
      { speaker: "You", en: "The clock shows the time of day.", cn: "时钟显示现在的时间。" },
    ],
  },
  {
    level: 2,
    id: "use_spyglass",
    trigger: "pickup",
    target: "minecraft:spyglass",
    once: true,
    lines: [
      { speaker: "You", en: "I can see far away with this spyglass.", cn: "用这个望远镜我能看得很远。" },
    ],
  },
  {
    level: 3,
    id: "place_redstone_torch",
    trigger: "place",
    target: "minecraft:redstone_torch",
    cooldown: 600,
    lines: [
      { speaker: "You", en: "A redstone torch powers the circuit.", cn: "红石火把能给电路供能。" },
    ],
  },
  {
    level: 3,
    id: "place_oak_stairs",
    trigger: "place",
    target: "minecraft:oak_stairs",
    cooldown: 600,
    lines: [
      { speaker: "You", en: "Stairs help me climb up.", cn: "楼梯能帮我往上走。" },
    ],
  },
  {
    level: 3,
    id: "place_stone_bricks",
    trigger: "place",
    target: "minecraft:stone_bricks",
    cooldown: 600,
    lines: [
      { speaker: "You", en: "Stone bricks make a strong wall.", cn: "石砖能砌成坚固的墙。" },
    ],
  },
  {
    level: 3,
    id: "use_honey",
    trigger: "pickup",
    target: "minecraft:honey_bottle",
    once: true,
    lines: [
      { speaker: "You", en: "Sweet honey! It fills my hunger.", cn: "甜甜的蜂蜜！它能填饱肚子。" },
      { speaker: "Narrator", en: "Honey also removes poison.", cn: "蜂蜜还能解除中毒。" },
    ],
  },

  {
    level: 2,
    id: "place_birch_planks",
    trigger: "place",
    target: "minecraft:birch_planks",
    cooldown: 600,
    lines: [
      { speaker: "You", en: "Birch planks are light and bright.", cn: "白桦木板颜色浅，又明亮。" },
    ],
  },
  {
    level: 2,
    id: "place_spruce_planks",
    trigger: "place",
    target: "minecraft:spruce_planks",
    cooldown: 600,
    lines: [
      { speaker: "You", en: "Spruce wood is dark and strong.", cn: "云杉木颜色深，又结实。" },
    ],
  },
  {
    level: 2,
    id: "use_bee_nest",
    trigger: "interactBlock",
    target: "minecraft:bee_nest",
    once: true,
    lines: [
      { speaker: "You", en: "Bees store honey in this nest.", cn: "蜜蜂把蜂蜜存在这个蜂巢里。" },
      { speaker: "Narrator", en: "Be careful, angry bees can sting.", cn: "小心，生气的蜜蜂会蜇人。" },
    ],
  },
  {
    level: 2,
    id: "harvest_beetroot_seeds",
    trigger: "pickup",
    target: "minecraft:beetroot_seeds",
    once: true,
    lines: [
      { speaker: "You", en: "Beetroot seeds! Let's plant them.", cn: "甜菜种子！我们把它种下去吧。" },
    ],
  },
  {
    level: 2,
    id: "use_sugar",
    trigger: "pickup",
    target: "minecraft:sugar",
    once: true,
    lines: [
      { speaker: "You", en: "Sugar makes a cake sweet.", cn: "糖能让蛋糕变甜。" },
      { speaker: "Narrator", en: "A cake needs sugar, eggs, and milk.", cn: "做蛋糕需要糖、鸡蛋和牛奶。" },
    ],
  },
  {
    level: 2,
    id: "wear_leather_boots",
    trigger: "pickup",
    target: "minecraft:leather_boots",
    once: true,
    lines: [
      { speaker: "You", en: "Leather boots keep my feet warm.", cn: "皮革靴子能让我的脚保持温暖。" },
    ],
  },
  {
    level: 2,
    id: "write_a_book",
    trigger: "pickup",
    target: "minecraft:writable_book",
    once: true,
    lines: [
      { speaker: "You", en: "I can write my own story.", cn: "我可以写自己的故事。" },
      { speaker: "Narrator", en: "A book and quill help you write.", cn: "书与笔可以帮你写作。" },
    ],
  },
  {
    level: 3,
    id: "mine_deepslate_diamond",
    trigger: "break",
    target: "minecraft:deepslate_diamond_ore",
    cooldown: 300,
    lines: [
      { speaker: "You", en: "A diamond deep in the deepslate!", cn: "深板岩里有一颗钻石！" },
      { speaker: "Narrator", en: "Diamonds are very hard and very rare.", cn: "钻石非常坚硬，也非常稀有。" },
    ],
  },
  {
    level: 3,
    id: "mine_deepslate_gold",
    trigger: "break",
    target: "minecraft:deepslate_gold_ore",
    cooldown: 300,
    lines: [
      { speaker: "You", en: "Gold ore in the deepslate.", cn: "深板岩里有金矿石。" },
    ],
  },
  {
    level: 3,
    id: "mine_raw_iron_block",
    trigger: "break",
    target: "minecraft:raw_iron_block",
    cooldown: 300,
    lines: [
      { speaker: "You", en: "A block of raw iron!", cn: "一块粗铁块！" },
      { speaker: "Narrator", en: "Smelt it to get iron ingots.", cn: "把它烧炼就能得到铁锭。" },
    ],
  },
  {
    level: 3,
    id: "pickup_glow_frame",
    trigger: "pickup",
    target: "minecraft:glow_frame",
    once: true,
    lines: [
      { speaker: "You", en: "This frame glows in the dark.", cn: "这个展示框在黑暗里会发光。" },
    ],
  },
  {
    level: 4,
    id: "place_nether_brick_fence",
    trigger: "place",
    target: "minecraft:nether_brick_fence",
    cooldown: 600,
    lines: [
      { speaker: "You", en: "A fence made of nether brick.", cn: "这是用下界砖做的栅栏。" },
    ],
  },
  {
    level: 4,
    id: "place_ochre_froglight",
    trigger: "place",
    target: "minecraft:ochre_froglight",
    cooldown: 600,
    lines: [
      { speaker: "You", en: "A froglight! It glows warm and yellow.", cn: "蛙明灯！它发出温暖的黄光。" },
    ],
  },
  {
    level: 4,
    id: "place_verdant_froglight",
    trigger: "place",
    target: "minecraft:verdant_froglight",
    cooldown: 600,
    lines: [
      { speaker: "You", en: "Green froglight glows like a forest.", cn: "青翠蛙明灯像森林一样发绿光。" },
    ],
  },
  {
    level: 5,
    id: "place_pearlescent_froglight",
    trigger: "place",
    target: "minecraft:pearlescent_froglight",
    cooldown: 600,
    lines: [
      { speaker: "You", en: "Pearlescent froglight shines soft and pink.", cn: "珠光蛙明灯发出柔和的粉色光。" },
    ],
  },
  {
    level: 5,
    id: "place_purpur_stairs",
    trigger: "place",
    target: "minecraft:purpur_stairs",
    cooldown: 600,
    lines: [
      { speaker: "You", en: "Purpur stairs lead up to the end.", cn: "紫珀楼梯通向东方的尽头。" },
    ],
  },
  {
    level: 5,
    id: "pickup_firework_star",
    trigger: "pickup",
    target: "minecraft:firework_star",
    once: true,
    lines: [
      { speaker: "You", en: "A firework star!", cn: "一颗烟花之星！" },
      { speaker: "Narrator", en: "Add it to a rocket to make colors.", cn: "把它加进火箭就能放出彩色烟花。" },
    ],
  },
  {
    level: 5,
    id: "pickup_turtle_scute",
    trigger: "pickup",
    target: "minecraft:turtle_scute",
    once: true,
    lines: [
      { speaker: "You", en: "A turtle scute! I can make a helmet.", cn: "一块海龟鳞甲！我可以做头盔。" },
    ],
  },
  {
    level: 5,
    id: "pickup_breeze_rod",
    trigger: "pickup",
    target: "minecraft:breeze_rod",
    once: true,
    lines: [
      { speaker: "You", en: "A breeze rod hums with wind.", cn: "旋风棒带着风的嗡鸣声。" },
    ],
  },
  {
    level: 5,
    id: "pickup_armadillo_scute",
    trigger: "pickup",
    target: "minecraft:armadillo_scute",
    once: true,
    lines: [
      { speaker: "You", en: "Armadillo scute is tough and light.", cn: "犰狳鳞甲又硬又轻。" },
    ],
  },
];

for (const situation of extraSituations) {
  situationsByLevel["level" + situation.level].push(situation);
}

export const allSituations = [];
for (let i = 0; i < 5; i++) {
  for (const situation of situationsByLevel["level" + (i + 1)]) {
    allSituations.push({ ...situation, level: i + 1 });
  }
}

// Trigger index preserves the original order inside each trigger.
export const SITUATIONS_BY_TRIGGER = new Map();
for (const situation of allSituations) {
  let list = SITUATIONS_BY_TRIGGER.get(situation.trigger);
  if (!list) {
    list = [];
    SITUATIONS_BY_TRIGGER.set(situation.trigger, list);
  }
  list.push(situation);
}

export function getSituationCount() {
  return allSituations.length;
}

export function getLevelSituationCount(levelNum) {
  const list = situationsByLevel["level" + levelNum];
  return list ? list.length : 0;
}

export function getSentenceLineCount() {
  let total = 0;
  for (const situation of allSituations) total += situation.lines.length;
  return total;
}
