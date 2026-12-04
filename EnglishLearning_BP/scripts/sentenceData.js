// sentenceData.js - v4.0 situational sentences and dialogues
// Trigger types: join | interact | interactBlock | pickup | kill | place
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
  ],
};

export const allSituations = [];
for (let i = 0; i < 5; i++) {
  for (const situation of situationsByLevel["level" + (i + 1)]) {
    allSituations.push({ ...situation, level: i + 1 });
  }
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
