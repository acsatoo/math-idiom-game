// 30 隻 ROBLOX 方塊怪獸（分成 5 個等級：不同血量與攻擊力）
window.MONSTER_TIERS = {
  1: { hp: 8,  atk: 1, heroHp: 10, stars: '⭐',         zh: '初級', en: 'Common', color: '#00b06f' },
  2: { hp: 12, atk: 2, heroHp: 10, stars: '⭐⭐',       zh: '中級', en: 'Rare',   color: '#0074bd' },
  3: { hp: 16, atk: 2, heroHp: 10, stars: '⭐⭐⭐',     zh: '高級', en: 'Epic',   color: '#7b4dff' },
  4: { hp: 20, atk: 3, heroHp: 12, stars: '⭐⭐⭐⭐',   zh: '傳說', en: 'Legend', color: '#f5821f' },
  5: { hp: 25, atk: 4, heroHp: 12, stars: '⭐⭐⭐⭐⭐', zh: '魔王', en: 'Mythic', color: '#e03c31' }
};

window.MONSTERS = [
  // LV.1 初級怪（HP 8, ATK 1）
  { id: "slime",            zh: "方塊史萊姆", en: "Blocky Slime",       tier: 1 },
  { id: "goblin",           zh: "森林哥布林", en: "Forest Goblin",      tier: 1 },
  { id: "baby-bat",         zh: "洞窟小蝙蝠", en: "Cave Bat",           tier: 1 },
  { id: "stone-crab",       zh: "岩石巨蟹",   en: "Stone Crab",         tier: 1 },
  { id: "forest-spider",    zh: "毒牙蜘蛛",   en: "Forest Spider",      tier: 1 },
  { id: "sand-mummy",       zh: "沙漠木乃伊", en: "Sand Mummy",         tier: 1 },

  // LV.2 中級怪（HP 12, ATK 2）
  { id: "snow-yeti",        zh: "雪山雪怪",   en: "Snow Yeti",          tier: 2 },
  { id: "swamp-ogre",       zh: "沼澤食人魔", en: "Swamp Ogre",         tier: 2 },
  { id: "skeleton-knight",  zh: "骷髏騎士",   en: "Skeleton Knight",    tier: 2 },
  { id: "magma-golem",      zh: "岩漿石魔",   en: "Magma Golem",        tier: 2 },
  { id: "pirate-ghost",     zh: "幽靈海盜",   en: "Pirate Ghost",       tier: 2 },
  { id: "toxic-mushroom",   zh: "毒霧菇怪",   en: "Toxic Mushroom",     tier: 2 },

  // LV.3 高級怪（HP 16, ATK 2）
  { id: "cyber-mech",       zh: "賽博機甲",   en: "Cyber Mech",         tier: 3 },
  { id: "shadow-ninja",     zh: "暗影忍者",   en: "Shadow Ninja",       tier: 3 },
  { id: "ice-giant",        zh: "寒冰巨人",   en: "Ice Giant",          tier: 3 },
  { id: "thunder-griffin",  zh: "雷電獅鷲",   en: "Thunder Griffin",    tier: 3 },
  { id: "lava-minotaur",    zh: "熔岩牛頭怪", en: "Lava Minotaur",      tier: 3 },
  { id: "kraken-boss",      zh: "深海海怪",   en: "Deep Kraken",        tier: 3 },

  // LV.4 傳說怪（HP 20, ATK 3）
  { id: "fire-dragon",      zh: "噴火巨龍",   en: "Fire Dragon",        tier: 4 },
  { id: "frost-wyrm",       zh: "極地冰龍",   en: "Frost Wyrm",         tier: 4 },
  { id: "obsidian-titan",   zh: "黑曜石泰坦", en: "Obsidian Titan",     tier: 4 },
  { id: "dark-phoenix",     zh: "暗黑鳳凰",   en: "Dark Phoenix",       tier: 4 },
  { id: "crystal-hydra",    zh: "水晶九頭蛇", en: "Crystal Hydra",      tier: 4 },
  { id: "void-demon",       zh: "虛空惡魔",   en: "Void Demon",         tier: 4 },

  // LV.5 終極魔王（HP 25, ATK 4）
  { id: "ender-overlord",   zh: "終界霸主",   en: "Ender Overlord",     tier: 5 },
  { id: "solar-emperor",    zh: "烈日帝王",   en: "Solar Emperor",      tier: 5 },
  { id: "abyssal-leviathan",zh: "深淵利維坦", en: "Abyssal Leviathan",  tier: 5 },
  { id: "mech-godzilla",    zh: "機械哥吉拉", en: "Mech Godzilla",      tier: 5 },
  { id: "cosmic-kraken",    zh: "星界巨妖",   en: "Cosmic Kraken",      tier: 5 },
  { id: "lich-king",        zh: "遠古巫妖王", en: "Ancient Lich King",  tier: 5 }
];
