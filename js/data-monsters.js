// 100 隻 ROBLOX 方塊怪獸（分成 5 個等級 × 各 20 隻：不同血量、攻擊力與專屬圖鑑說明）
window.MONSTER_TIERS = {
  1: { hp: 8,  atk: 1, heroHp: 10, stars: '⭐',         zh: '初級', en: 'Common', color: '#00b06f' },
  2: { hp: 11, atk: 2, heroHp: 10, stars: '⭐⭐',       zh: '中級', en: 'Rare',   color: '#0074bd' },
  3: { hp: 14, atk: 2, heroHp: 10, stars: '⭐⭐⭐',     zh: '高級', en: 'Epic',   color: '#7b4dff' },
  4: { hp: 17, atk: 3, heroHp: 12, stars: '⭐⭐⭐⭐',   zh: '傳說', en: 'Legend', color: '#f5821f' },
  5: { hp: 20, atk: 4, heroHp: 12, stars: '⭐⭐⭐⭐⭐', zh: '魔王', en: 'Mythic', color: '#e03c31' }
};

window.MONSTERS = [
  // ===== 原有 30 隻（使用 img/monsters/*.svg） =====
  // LV.1 初級怪
  { id: "slime",             zh: "方塊史萊姆", en: "Blocky Slime",       tier: 1, hasSvg: true, desc: "軟呼呼又愛跳來跳去的綠色史萊姆，最喜歡吃甜甜的果凍方塊。" },
  { id: "goblin",            zh: "森林哥布林", en: "Forest Goblin",      tier: 1, hasSvg: true, desc: "住在橡樹叢裡的小淘氣，總是抱著發亮的小金幣偷偷溜走。" },
  { id: "baby-bat",          zh: "洞窟小蝙蝠", en: "Cave Bat",           tier: 1, hasSvg: true, desc: "倒掛在礦坑屋頂睡覺的小蝙蝠，聽到算式聲就會張開翅膀。" },
  { id: "stone-crab",        zh: "岩石巨蟹",   en: "Stone Crab",         tier: 1, hasSvg: true, desc: "殼像石頭一樣硬的橫行小蟹，最怕小朋友答對題目敲牠的螯。" },
  { id: "forest-spider",     zh: "毒牙蜘蛛",   en: "Forest Spider",      tier: 1, hasSvg: true, desc: "會用彩色蜘蛛絲織網的大蜘蛛，其實很害怕被大聲朗讀。" },
  { id: "sand-mummy",        zh: "沙漠木乃伊", en: "Sand Mummy",         tier: 1, hasSvg: true, desc: "全身纏滿繃帶的古老守護者，走起路來總是咚咚響。" },

  // LV.2 中級怪
  { id: "snow-yeti",         zh: "雪山雪怪",   en: "Snow Yeti",          tier: 2, hasSvg: true, desc: "住在山頂大雪堆裡的毛茸茸巨怪，最愛丟軟綿綿的雪球。" },
  { id: "swamp-ogre",        zh: "沼澤食人魔", en: "Swamp Ogre",         tier: 2, hasSvg: true, desc: "渾身沾滿泥巴的沼澤大傢伙，嗓門超級大但其實有點迷糊。" },
  { id: "skeleton-knight",   zh: "骷髏騎士",   en: "Skeleton Knight",    tier: 2, hasSvg: true, desc: "拿著木劍巡邏古堡的骨頭騎士，跑太快偶爾會掉一顆牙齒。" },
  { id: "magma-golem",       zh: "岩漿石魔",   en: "Magma Golem",        tier: 2, hasSvg: true, desc: "身體裂縫發著橘色火光的石頭人，冬天靠近牠就像暖爐一樣。" },
  { id: "pirate-ghost",      zh: "幽靈海盜",   en: "Pirate Ghost",       tier: 2, hasSvg: true, desc: "飄浮在寶藏船上的透明海盜，一直在找他弄丟的藏寶圖。" },
  { id: "toxic-mushroom",    zh: "毒霧菇怪",   en: "Toxic Mushroom",     tier: 2, hasSvg: true, desc: "頭頂長滿斑點的大蘑菇怪，生氣時會噴出紫色的泡泡煙霧。" },

  // LV.3 高級怪
  { id: "cyber-mech",        zh: "賽博機甲",   en: "Cyber Mech",         tier: 3, hasSvg: true, desc: "來自未來城市的發光機器人，眼睛可以掃描所有數字題目。" },
  { id: "shadow-ninja",      zh: "暗影忍者",   en: "Shadow Ninja",       tier: 3, hasSvg: true, desc: "動作飛快的黑衣忍者，一眨眼就會丟出閃亮的手裡劍。" },
  { id: "ice-giant",         zh: "寒冰巨人",   en: "Ice Giant",          tier: 3, hasSvg: true, desc: "全身由萬年冰塊雕成的巨人，走過的地方會立刻結霜。" },
  { id: "thunder-griffin",   zh: "雷電獅鷲",   en: "Thunder Griffin",    tier: 3, hasSvg: true, desc: "展翅時會迸出閃電的神獸，是天空中的超級速度王。" },
  { id: "lava-minotaur",     zh: "熔岩牛頭怪", en: "Lava Minotaur",      tier: 3, hasSvg: true, desc: "頭頂兩支發燙彎角的強力戰士，最愛在火山迷宮裡衝刺。" },
  { id: "kraken-boss",       zh: "深海海怪",   en: "Deep Kraken",        tier: 3, hasSvg: true, desc: "有著八隻粗大觸手的深海怪獸，能一次捲起一整艘小船。" },

  // LV.4 傳說怪
  { id: "fire-dragon",       zh: "噴火巨龍",   en: "Fire Dragon",        tier: 4, hasSvg: true, desc: "守著火山城堡的紅色飛龍，噴出的火焰可以瞬間烤熟牛排。" },
  { id: "frost-wyrm",        zh: "極地冰龍",   en: "Frost Wyrm",         tier: 4, hasSvg: true, desc: "在極光下翱翔的冰晶巨龍，吐一口氣就能吹出暴風雪。" },
  { id: "obsidian-titan",    zh: "黑曜石泰坦", en: "Obsidian Titan",     tier: 4, hasSvg: true, desc: "由最堅硬黑曜石組成的巨人，防禦力高得驚人。" },
  { id: "dark-phoenix",      zh: "暗黑鳳凰",   en: "Dark Phoenix",       tier: 4, hasSvg: true, desc: "披著紫色火焰翅膀的神鳥，飛過夜空會留下閃耀星屑。" },
  { id: "crystal-hydra",     zh: "水晶九頭蛇", en: "Crystal Hydra",      tier: 4, hasSvg: true, desc: "全身閃爍寶石光芒的多頭巨蛇，每顆頭都在思考不同難題。" },
  { id: "void-demon",        zh: "虛空惡魔",   en: "Void Demon",         tier: 4, hasSvg: true, desc: "從神秘傳送門現身的紫影惡魔，最怕勇者的連續答對攻擊。" },

  // LV.5 終極魔王
  { id: "ender-overlord",    zh: "終界霸主",   en: "Ender Overlord",     tier: 5, hasSvg: true, desc: "統治方塊宇宙盡頭的霸主，會瞬間移動躲開不夠專心的攻擊。" },
  { id: "solar-emperor",     zh: "烈日帝王",   en: "Solar Emperor",      tier: 5, hasSvg: true, desc: "穿著金色盔甲的太陽王者，全身散發耀眼又溫暖的光芒。" },
  { id: "abyssal-leviathan", zh: "深淵利維坦", en: "Abyssal Leviathan",  tier: 5, hasSvg: true, desc: "沉睡在最深海溝的傳說巨獸，翻個身就會掀起超大海浪。" },
  { id: "mech-godzilla",     zh: "機械哥吉拉", en: "Mech Godzilla",      tier: 5, hasSvg: true, desc: "全身鋼鐵打造的超級機甲怪獸，口中能發射彩虹雷射光。" },
  { id: "cosmic-kraken",     zh: "星界巨妖",   en: "Cosmic Kraken",      tier: 5, hasSvg: true, desc: "漂浮在銀河之間的宇宙巨妖，觸手上沾滿了一閃一閃的星星。" },
  { id: "lich-king",         zh: "遠古巫妖王", en: "Ancient Lich King",  tier: 5, hasSvg: true, desc: "手持冰霜法杖的古老王者，只有真正的知識勇者才能擊敗牠。" },

  // ===== 新增 70 隻（每級各補 14 隻，合計 100 隻！） =====
  // LV.1 新增 14 隻（共 20 隻）
  { id: "candy-slime",     zh: "草莓果凍怪", en: "Candy Slime",     tier: 1, shape: "slime",  c1: "#f472b6", c2: "#fb7185", acc: "#fde047", desc: "聞起來像草莓軟糖的粉紅小怪，跳一下會發出咕啾聲。" },
  { id: "moss-cub",        zh: "青苔小方塊", en: "Moss Cube",       tier: 1, shape: "golem",  c1: "#4ade80", c2: "#16a34a", acc: "#bbf7d0", desc: "頭上長著小芽的森林方塊，最喜歡在雨後曬太陽。" },
  { id: "bubble-frog",     zh: "泡泡蛙怪",   en: "Bubble Frog",     tier: 1, shape: "slime",  c1: "#38bdf8", c2: "#0284c7", acc: "#e0f2fe", desc: "會吹出超大彩色泡泡的青蛙怪，連自己都被嚇一跳。" },
  { id: "acorn-imp",       zh: "橡果小精靈", en: "Acorn Imp",       tier: 1, shape: "knight", c1: "#d97706", c2: "#92400e", acc: "#fde68a", desc: "戴著橡果帽子到處跑的小精靈，最愛收集秋天落葉。" },
  { id: "dust-bunny",      zh: "灰灰毛球怪", en: "Dust Bunny",      tier: 1, shape: "eye",    c1: "#94a3b8", c2: "#475569", acc: "#f8fafc", desc: "躲在床底下的害羞小毛球，打噴嚏時會飛起一堆棉絮。" },
  { id: "pebble-pup",      zh: "小石頭犬",   en: "Pebble Pup",      tier: 1, shape: "beast",  c1: "#a8a29e", c2: "#57534e", acc: "#fde047", desc: "用鵝卵石拼成的頑皮小狗，最喜歡追著自己的石頭尾巴。" },
  { id: "leaf-bug",        zh: "綠葉甲蟲",   en: "Leaf Beetle",     tier: 1, shape: "beast",  c1: "#84cc16", c2: "#4d7c0f", acc: "#fef08a", desc: "偽裝成葉子的小甲蟲，趴在樹枝上幾乎找不到牠。" },
  { id: "honey-bee-bot",   zh: "方塊蜜蜂",   en: "Blocky Bee",      tier: 1, shape: "dragon", c1: "#facc15", c2: "#1b2230", acc: "#bae6fd", desc: "嗡嗡飛過花圃的黃黑小蜜蜂，口袋裡裝滿香甜花蜜。" },
  { id: "cloud-puff",      zh: "棉花雲朵怪", en: "Cloud Puff",      tier: 1, shape: "ghost",  c1: "#e0f2fe", c2: "#93c5fd", acc: "#1e293b", desc: "軟綿綿的白雲小精靈，開心時會落下亮晶晶的小雨滴。" },
  { id: "carrot-sprite",   zh: "胡蘿蔔小妖", en: "Carrot Sprite",   tier: 1, shape: "knight", c1: "#fb923c", c2: "#22c55e", acc: "#fed7aa", desc: "頭頂綠葉的橘色菜園小妖，跑得比小兔子還要快。" },
  { id: "berry-ghost",     zh: "藍莓小幽靈", en: "Berry Ghost",     tier: 1, shape: "ghost",  c1: "#818cf8", c2: "#4338ca", acc: "#fef08a", desc: "喜歡偷偷把藍莓派藏起來的迷你幽靈，其實很怕搔癢。" },
  { id: "mud-turtle",      zh: "泥巴小龜",   en: "Mud Turtle",      tier: 1, shape: "golem",  c1: "#a16207", c2: "#713f12", acc: "#86efac", desc: "背著堅固泥殼慢慢爬的小龜，但答對速度可不能輸牠！" },
  { id: "spark-moth",      zh: "螢火小飛蛾", en: "Spark Moth",      tier: 1, shape: "dragon", c1: "#fef08a", c2: "#eab308", acc: "#f472b6", desc: "翅膀會發微光的小飛蛾，晚上在森林裡像移動的小燈籠。" },
  { id: "snow-ball",       zh: "滾滾雪球怪", en: "Snowball Imp",    tier: 1, shape: "slime",  c1: "#f1f5f9", c2: "#bae6fd", acc: "#fb923c", desc: "戴著紅圍巾滾來滾去的雪球怪，最愛滑下冰坡。" },

  // LV.2 新增 14 隻（共 20 隻）
  { id: "bamboo-panda",    zh: "功夫竹熊",   en: "Bamboo Panda",    tier: 2, shape: "golem",  c1: "#f8fafc", c2: "#1e293b", acc: "#4ade80", desc: "拿著竹子練功夫的圓滾滾熊貓怪，打完架總要睡個午覺。" },
  { id: "coral-crab",      zh: "珊瑚螯蟹",   en: "Coral Crab",      tier: 2, shape: "beast",  c1: "#fb7185", c2: "#e11d48", acc: "#67e8f9", desc: "背上長滿彩色珊瑚的大螃蟹，住在清澈的熱帶海灣。" },
  { id: "lantern-ghost",   zh: "燈籠小妖",   en: "Lantern Ghost",   tier: 2, shape: "ghost",  c1: "#fb923c", c2: "#dc2626", acc: "#fef08a", desc: "提著發光紅燈籠在夜市附近飄浮的頑皮小妖怪。" },
  { id: "cactus-guard",    zh: "仙人掌守衛", en: "Cactus Guard",    tier: 2, shape: "knight", c1: "#22c55e", c2: "#15803d", acc: "#f472b6", desc: "頭頂開著小紅花的沙漠守衛，身上的小刺可別亂摸。" },
  { id: "clay-warrior",    zh: "陶土兵俑",   en: "Clay Warrior",    tier: 2, shape: "knight", c1: "#d6b08c", c2: "#92400e", acc: "#facc15", desc: "從古墓醒來的陶土小士兵，講話總是一板一眼的。" },
  { id: "wave-jelly",      zh: "海浪水母",   en: "Wave Jelly",      tier: 2, shape: "ghost",  c1: "#22d3ee", c2: "#0284c7", acc: "#f0f9ff", desc: "在水中閃閃發亮的透明水母，觸鬚會隨著音樂搖擺。" },
  { id: "rust-bot",        zh: "發條鐵皮人", en: "Wind-Up Bot",     tier: 2, shape: "bot",    c1: "#94a3b8", c2: "#c2410c", acc: "#fde047", desc: "背上插著大發條的復古機器人，轉緊發條就衝超快！" },
  { id: "amber-worm",      zh: "琥珀沙蟲",   en: "Amber Worm",      tier: 2, shape: "serpent",c1: "#f59e0b", c2: "#b45309", acc: "#fef08a", desc: "在沙丘底下鑽來鑽去的金色沙蟲，偶爾會冒出頭看星星。" },
  { id: "fog-owl",         zh: "迷霧貓頭鷹", en: "Fog Owl",         tier: 2, shape: "dragon", c1: "#64748b", c2: "#334155", acc: "#facc15", desc: "眼神超級銳利的夜間貓頭鷹，能看穿濃霧裡的秘密。" },
  { id: "berry-bear",      zh: "野莓棕熊",   en: "Berry Bear",      tier: 2, shape: "beast",  c1: "#92400e", c2: "#451a03", acc: "#f43f5e", desc: "嘴巴總是沾著藍莓汁的大棕熊，力氣大得可以抱起木頭。" },
  { id: "gear-spider",     zh: "齒輪蛛怪",   en: "Gear Spider",     tier: 2, shape: "eye",    c1: "#78716c", c2: "#d97706", acc: "#38bdf8", desc: "由小齒輪和銅線組成的發條蜘蛛，走起路來喀啦喀啦響。" },
  { id: "lotus-spirit",    zh: "荷花精靈",   en: "Lotus Spirit",    tier: 2, shape: "slime",  c1: "#f9a8d4", c2: "#22c55e", acc: "#fde047", desc: "坐在池塘中央的粉紅精靈，最愛幫青蛙加油打氣。" },
  { id: "ice-penguin",     zh: "冰帽企鵝王", en: "Ice Penguin",     tier: 2, shape: "knight", c1: "#1e293b", c2: "#f8fafc", acc: "#38bdf8", desc: "戴著冰晶皇冠的搖擺企鵝，肚子滑冰速度無人能敵。" },
  { id: "copper-slime",    zh: "銅甲史萊姆", en: "Copper Slime",    tier: 2, shape: "slime",  c1: "#fb923c", c2: "#9a3412", acc: "#fde68a", desc: "穿上閃亮銅片盔甲的史萊姆，比普通史萊姆更耐打。" },

  // LV.3 新增 14 隻（共 20 隻）
  { id: "neon-fox",        zh: "霓虹妖狐",   en: "Neon Fox",        tier: 3, shape: "beast",  c1: "#a855f7", c2: "#ec4899", acc: "#67e8f9", desc: "尾巴發著彩色霓虹光的神秘狐狸，跑過的地方會留下光帶。" },
  { id: "storm-hawk",      zh: "暴風獵鷹",   en: "Storm Hawk",      tier: 3, shape: "dragon", c1: "#0284c7", c2: "#38bdf8", acc: "#fde047", desc: "在烏雲裡盤旋的電光獵鷹，俯衝時會發出響亮的風聲。" },
  { id: "jade-serpent",    zh: "翡翠玉蛇",   en: "Jade Serpent",    tier: 3, shape: "serpent",c1: "#10b981", c2: "#047857", acc: "#fef08a", desc: "鱗片像綠翡翠一樣光滑的靈蛇，動作優雅又難以預測。" },
  { id: "prism-golem",     zh: "稜鏡晶魔",   en: "Prism Golem",     tier: 3, shape: "crystal",c1: "#c084fc", c2: "#60a5fa", acc: "#f472b6", desc: "透明身體能把陽光折射成七道彩虹的奇幻石魔。" },
  { id: "iron-boar",       zh: "鋼鐵山豬",   en: "Iron Boar",       tier: 3, shape: "beast",  c1: "#475569", c2: "#1e293b", acc: "#fb923c", desc: "全身包著鋼板的衝鋒山豬，一旦決定方向絕不回頭。" },
  { id: "shadow-eye",      zh: "暗影浮眼",   en: "Shadow Eye",      tier: 3, shape: "eye",    c1: "#312e81", c2: "#7c3aed", acc: "#f43f5e", desc: "靜靜漂浮在城堡大廳的大眼睛，能察覺任何小失誤。" },
  { id: "samurai-bot",     zh: "機甲武士",   en: "Samurai Bot",     tier: 3, shape: "bot",    c1: "#ef4444", c2: "#1f2937", acc: "#fde047", desc: "披著紅色鎧甲的機器武士，揮舞著發光的能量武士刀。" },
  { id: "vortex-shark",    zh: "漩渦鯊魚",   en: "Vortex Shark",    tier: 3, shape: "serpent",c1: "#0369a1", c2: "#0f172a", acc: "#7dd3fc", desc: "會製造小漩渦的帥氣鯊魚，游起來像藍色魚雷一樣快。" },
  { id: "amber-scorpion",  zh: "熔金蠍王",   en: "Gold Scorpion",   tier: 3, shape: "beast",  c1: "#eab308", c2: "#713f12", acc: "#ef4444", desc: "尾巴閃著金光的沙漠蠍王，舉起雙螯的樣子威風凜凜。" },
  { id: "frost-knight",    zh: "霜刃騎士",   en: "Frost Knight",    tier: 3, shape: "knight", c1: "#60a5fa", c2: "#1e3a8a", acc: "#e0f2fe", desc: "手持冰劍守衛雪堡的冷靜騎士，鎧甲永不融化。" },
  { id: "flame-djinn",     zh: "烈焰燈神",   en: "Flame Djinn",     tier: 3, shape: "ghost",  c1: "#f97316", c2: "#dc2626", acc: "#fef08a", desc: "從神燈冒出來的火焰精靈，答對三題牠就會開心拍手。" },
  { id: "laser-beetle",    zh: "雷射獨角仙", en: "Laser Beetle",    tier: 3, shape: "bot",    c1: "#14b8a6", c2: "#115e59", acc: "#facc15", desc: "頭上大角裝著感應器的超酷甲蟲，力量大到能掀翻石頭。" },
  { id: "echo-dragon",     zh: "回音小龍",   en: "Echo Dragon",     tier: 3, shape: "dragon", c1: "#8b5cf6", c2: "#4c1d95", acc: "#a5f3fc", desc: "會模仿勇者說話的紫龍，在山谷裡吼一聲會有三次迴音。" },
  { id: "crystal-witch",   zh: "水晶魔女",   en: "Crystal Witch",   tier: 3, shape: "crystal",c1: "#ec4899", c2: "#831843", acc: "#fde047", desc: "擅長調配彩色藥水的小魔女，帽尖總閃著神秘粉光。" },

  // LV.4 新增 14 隻（共 20 隻）
  { id: "thunder-tiger",   zh: "雷霆白虎",   en: "Thunder Tiger",   tier: 4, shape: "beast",  c1: "#f8fafc", c2: "#3b82f6", acc: "#fde047", desc: "額頭閃耀雷電印記的白虎，吼叫聲像打雷一樣震撼。" },
  { id: "emerald-dragon",  zh: "翡翠風龍",   en: "Emerald Dragon",  tier: 4, shape: "dragon", c1: "#10b981", c2: "#065f46", acc: "#fef08a", desc: "乘著四季長風飛翔的綠龍，所到之處都會冒出嫩芽。" },
  { id: "ruby-golem",      zh: "紅寶石巨像", en: "Ruby Golem",      tier: 4, shape: "crystal",c1: "#ef4444", c2: "#991b1b", acc: "#fca5a5", desc: "胸口嵌著巨大紅寶石的守護巨像，氣勢非常強大。" },
  { id: "comet-wolf",      zh: "彗星魔狼",   en: "Comet Wolf",      tier: 4, shape: "beast",  c1: "#1e40af", c2: "#0f172a", acc: "#38bdf8", desc: "拖著藍色彗星尾巴奔跑的宇宙巨狼，喜歡對著銀河長嘯。" },
  { id: "omega-mech",      zh: "歐米茄機皇", en: "Omega Mech",      tier: 4, shape: "bot",    c1: "#f59e0b", c2: "#1e293b", acc: "#38bdf8", desc: "裝備雙重能量盾的未來機甲，是競技場的強大對手。" },
  { id: "shadow-hydra",    zh: "暗影多頭龍", en: "Shadow Hydra",    tier: 4, shape: "serpent",c1: "#581c87", c2: "#1e1b4b", acc: "#c084fc", desc: "藏身深谷的紫黑巨蛇，雙眼在夜裡發著神祕光芒。" },
  { id: "solar-griffin",   zh: "聖陽獅鷲",   en: "Solar Griffin",   tier: 4, shape: "dragon", c1: "#fbbf24", c2: "#d97706", acc: "#fffbeb", desc: "展開金色羽翼的神聖獅鷲，能帶來勇氣與好運。" },
  { id: "abyss-knight",    zh: "深淵黑騎",   en: "Abyss Knight",    tier: 4, shape: "knight", c1: "#0f172a", c2: "#4338ca", acc: "#22d3ee", desc: "穿著星夜盔甲的神秘騎士，盾牌刻著古老符文。" },
  { id: "magma-wyvern",    zh: "熔核飛龍",   en: "Magma Wyvern",    tier: 4, shape: "dragon", c1: "#ea580c", c2: "#7c2d12", acc: "#fde047", desc: "從火山口衝天而起的火翼飛龍，翅膀帶著滾燙火星。" },
  { id: "aurora-spirit",   zh: "極光聖靈",   en: "Aurora Spirit",   tier: 4, shape: "ghost",  c1: "#2dd4bf", c2: "#a855f7", acc: "#fef08a", desc: "由南北極光幻化而成的美麗聖靈，飛舞時絢麗奪目。" },
  { id: "titan-eye",       zh: "泰坦魔眼",   en: "Titan Eye",       tier: 4, shape: "eye",    c1: "#f97316", c2: "#450a0a", acc: "#fef08a", desc: "漂浮在雲頂的巨大守望之眼，專門考驗高手的專注力。" },
  { id: "diamond-crusher", zh: "鑽石破甲獸", en: "Diamond Crusher", tier: 4, shape: "crystal",c1: "#38bdf8", c2: "#0369a1", acc: "#f0f9ff", desc: "全身覆蓋閃亮鑽石晶體的巨獸，陽光一照刺眼又帥氣。" },
  { id: "sand-pharaoh",    zh: "黃金法老",   en: "Gold Pharaoh",    tier: 4, shape: "knight", c1: "#eab308", c2: "#1d4ed8", acc: "#fef08a", desc: "鎮守金字塔深處的古老王者，最喜歡出各種機智謎題。" },
  { id: "plasma-shark",    zh: "電漿巨鯊",   en: "Plasma Shark",    tier: 4, shape: "serpent",c1: "#06b6d4", c2: "#1e1b4b", acc: "#fde047", desc: "背鰭閃爍高壓電弧的未來巨鯊，游過處水花都發亮。" },

  // LV.5 新增 14 隻（共 20 隻）
  { id: "galaxy-dragon",   zh: "銀河創世龍", en: "Galaxy Dragon",   tier: 5, shape: "dragon", c1: "#312e81", c2: "#ec4899", acc: "#fde047", desc: "翅膀裡裝滿一整條銀河的終極神龍，只有勇者能與牠並肩。" },
  { id: "nova-titan",      zh: "超新星泰坦", en: "Nova Titan",      tier: 5, shape: "golem",  c1: "#f59e0b", c2: "#dc2626", acc: "#fef08a", desc: "蘊含星星爆炸能量的金色巨人，每一步都閃耀耀眼火花。" },
  { id: "chrono-king",     zh: "時空之王",   en: "Chrono King",     tier: 5, shape: "knight", c1: "#0ea5e9", c2: "#1e1b4b", acc: "#facc15", desc: "掌握過去與未來的時鐘王者，披風上旋轉著神秘齒輪。" },
  { id: "void-empress",    zh: "星影女皇",   en: "Void Empress",    tier: 5, shape: "ghost",  c1: "#6d28d9", c2: "#0f172a", acc: "#38bdf8", desc: "統率夜空繁星的優雅女皇，能用星光編織出奇幻迷陣。" },
  { id: "rainbow-phoenix", zh: "七彩神凰",   en: "Rainbow Phoenix", tier: 5, shape: "dragon", c1: "#f43f5e", c2: "#f59e0b", acc: "#38bdf8", desc: "羽翼綻放彩虹火焰的傳說神鳥，現身就會帶來大好運！" },
  { id: "infinity-mech",   zh: "無限神機",   en: "Infinity Mech",   tier: 5, shape: "bot",    c1: "#e2e8f0", c2: "#0284c7", acc: "#f43f5e", desc: "集合所有未來科技的終極機甲，火力與智慧都是滿級。" },
  { id: "celestial-eye",   zh: "天界全知眼", en: "Celestial Eye",   tier: 5, shape: "eye",    c1: "#facc15", c2: "#7c3aed", acc: "#ffffff", desc: "看遍宇宙萬千知識的金色神眼，非常佩服愛動腦的小孩。" },
  { id: "prism-leviathan", zh: "霓光巨龍蛇", en: "Prism Leviathan", tier: 5, shape: "serpent",c1: "#14b8a6", c2: "#a855f7", acc: "#fde047", desc: "盤繞在彩虹雲端上的巨大神獸，鱗片在陽光下變換色彩。" },
  { id: "crimson-lord",    zh: "赤焰大魔王", en: "Crimson Lord",    tier: 5, shape: "knight", c1: "#b91c1c", c2: "#1b2230", acc: "#fbbf24", desc: "火山帝國最強大的紅蓮魔王，頭上的金色雙角氣勢逼人。" },
  { id: "crystal-monarch", zh: "鑽晶帝君",   en: "Crystal Monarch", tier: 5, shape: "crystal",c1: "#7dd3fc", c2: "#1e40af", acc: "#ffffff", desc: "端坐在萬年水晶寶座上的王者，全身晶瑩剔透卻無比堅硬。" },
  { id: "eclipse-wolf",    zh: "日蝕天狼",   en: "Eclipse Wolf",    tier: 5, shape: "beast",  c1: "#0f172a", c2: "#f59e0b", acc: "#fde047", desc: "只在日全蝕出現的神祕巨狼，周圍環繞著耀眼金色光環。" },
  { id: "cyber-overlord",  zh: "數碼統治者", en: "Cyber Overlord",  tier: 5, shape: "bot",    c1: "#10b981", c2: "#0f172a", acc: "#22d3ee", desc: "掌管整個方塊網路世界的大魔王，最怕被超快心算破解。" },
  { id: "storm-emperor",   zh: "雷皇霸主",   en: "Storm Emperor",   tier: 5, shape: "dragon", c1: "#3b82f6", c2: "#1e1b4b", acc: "#fde047", desc: "高踞雷雲王座的天空霸主，一揮手就降下金色閃電。" },
  { id: "origin-boss",     zh: "方塊創始神", en: "Block Origin",    tier: 5, shape: "golem",  c1: "#facc15", c2: "#1e293b", acc: "#38bdf8", desc: "第 100 號傳說終極怪獸！據說只有最厲害的冒險家才遇得到！" }
];

// 自動補齊編號 1 ~ 100
window.MONSTERS.forEach((m, i) => { m.no = i + 1; });

// 怪獸夥伴出戰小技能（容錯緩衝與收益放大，不直接給答案）
window.MONSTER_SKILLS = {
  shield: {
    id: 'shield', icon: '🛡️', name: '盾牌系', color: '#0ea5e9', badge: '盾牌守護',
    short: '抵擋 1 次答錯不扣血',
    desc: '每局可抵擋 1 次答錯不扣血（仍會顯示正確答案喔）'
  },
  coin: {
    id: 'coin', icon: '💰', name: '招財系', color: '#f59e0b', badge: '招財進寶',
    short: '結算額外 +金幣',
    desc: '過關結算時額外獲得 +10 金幣（★4 以上 +15 金幣）'
  },
  time: {
    id: 'time', icon: '⏱️', name: '慢動作系', color: '#8b5cf6', badge: '時間延緩',
    short: '限時遊戲開場 +5 秒',
    desc: '計時挑戰開場 +5 秒，賽車／打地鼠開場節奏放慢更輕鬆'
  },
  luck: {
    id: 'luck', icon: '🍀', name: '幸運星系', color: '#10b981', badge: '幸運加持',
    short: '大獎 BONUS 機率 +5%',
    desc: '過關後九宮格轉盤，觸發全字卡大獎 BONUS 機率 +5%'
  },
  combo: {
    id: 'combo', icon: '🔥', name: '連擊系', color: '#ef4444', badge: '爆氣連擊',
    short: '連對 3 題爆氣＋額外傷害',
    desc: '連續答對 3 題時，天竺鼠進入爆氣模式並對怪獸造成額外 +1 傷害'
  }
};

const COIN_SKILL_IDS = new Set([
  'pirate-ghost', 'lantern-ghost', 'copper-slime', 'rust-bot', 'amber-worm',
  'lotus-spirit', 'bamboo-panda', 'ice-penguin',
  'amber-scorpion', 'samurai-bot', 'laser-beetle', 'flame-djinn', 'neon-fox',
  'shadow-ninja', 'thunder-griffin', 'lava-minotaur', 'iron-boar', 'storm-hawk',
  'sand-pharaoh', 'ruby-golem', 'diamond-crusher'
]);

const TIME_SKILL_IDS = new Set([
  'ice-giant', 'cyber-mech', 'shadow-eye', 'frost-knight', 'echo-dragon',
  'prism-golem', 'kraken-boss', 'jade-serpent', 'vortex-shark', 'crystal-witch'
]);

window.MONSTERS.forEach(m => {
  if (m.tier === 1) {
    m.skill = 'shield';
  } else if (m.tier === 2) {
    m.skill = COIN_SKILL_IDS.has(m.id) ? 'coin' : 'shield';
  } else if (m.tier === 3) {
    m.skill = TIME_SKILL_IDS.has(m.id) ? 'time' : 'coin';
  } else if (m.tier === 4) {
    m.skill = COIN_SKILL_IDS.has(m.id) ? 'coin' : 'luck';
  } else {
    m.skill = 'combo';
  }
});

window.getMonsterSkill = function (m) {
  if (!m) return null;
  const sk = window.MONSTER_SKILLS && window.MONSTER_SKILLS[m.skill];
  if (!sk) return null;
  const coinBonus = sk.id === 'coin' ? (m.tier >= 4 ? 15 : 10) : 0;
  return Object.assign({}, sk, {
    coinBonus,
    timeBonus: sk.id === 'time' ? 5 : 0,
    luckBonus: sk.id === 'luck' ? 5 : 0,
    shortText: sk.id === 'coin' ? `過關額外 +${coinBonus} 金幣` : sk.short
  });
};

// 為新增 70 隻怪獸產生獨特的 ROBLOX 方塊風 SVG（回傳 Data URI，零外部檔案載入失敗）
window.buildMonsterSvg = function (m) {
  const c1 = m.c1 || '#4ade80';
  const c2 = m.c2 || '#166534';
  const acc = m.acc || '#fde047';
  const sh = m.shape || 'golem';
  let body = '';

  if (sh === 'slime') {
    body = `
      <ellipse cx="60" cy="100" rx="38" ry="8" fill="rgba(0,0,0,0.22)"/>
      <rect x="20" y="34" width="80" height="62" rx="18" fill="${c1}" stroke="#1b2230" stroke-width="5"/>
      <rect x="28" y="42" width="64" height="16" rx="8" fill="rgba(255,255,255,0.34)"/>
      <rect x="22" y="72" width="76" height="22" rx="10" fill="${c2}" opacity="0.32"/>
      <circle cx="44" cy="66" r="8" fill="#1b2230"/><circle cx="42" cy="63" r="3" fill="${acc}"/>
      <circle cx="76" cy="66" r="8" fill="#1b2230"/><circle cx="74" cy="63" r="3" fill="${acc}"/>
      <path d="M46,82 Q60,90 74,82" fill="none" stroke="#1b2230" stroke-width="4" stroke-linecap="round"/>
      <circle cx="34" cy="24" r="6" fill="${acc}" stroke="#1b2230" stroke-width="3"/>
      <circle cx="88" cy="28" r="5" fill="${c2}" stroke="#1b2230" stroke-width="3"/>`;
  } else if (sh === 'dragon') {
    body = `
      <polygon points="34,54 4,24 14,72" fill="${c2}" stroke="#1b2230" stroke-width="4.5" stroke-linejoin="round"/>
      <polygon points="86,54 116,24 106,72" fill="${c2}" stroke="#1b2230" stroke-width="4.5" stroke-linejoin="round"/>
      <polygon points="36,28 28,8 48,22" fill="${acc}" stroke="#1b2230" stroke-width="3.5" stroke-linejoin="round"/>
      <polygon points="84,28 92,8 72,22" fill="${acc}" stroke="#1b2230" stroke-width="3.5" stroke-linejoin="round"/>
      <rect x="28" y="24" width="64" height="50" rx="10" fill="${c1}" stroke="#1b2230" stroke-width="5"/>
      <rect x="34" y="72" width="52" height="30" rx="8" fill="${c2}" stroke="#1b2230" stroke-width="5"/>
      <rect x="44" y="78" width="32" height="18" rx="4" fill="${acc}" opacity="0.85"/>
      <polygon points="38,44 54,48 42,56" fill="${acc}" stroke="#1b2230" stroke-width="2.5"/>
      <polygon points="82,44 66,48 78,56" fill="${acc}" stroke="#1b2230" stroke-width="2.5"/>
      <path d="M44,64 L52,58 L60,64 L68,58 L76,64" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>`;
  } else if (sh === 'bot') {
    body = `
      <line x1="60" y1="8" x2="60" y2="22" stroke="#1b2230" stroke-width="5" stroke-linecap="round"/>
      <circle cx="60" cy="10" r="7" fill="${acc}" stroke="#1b2230" stroke-width="3"/>
      <rect x="26" y="22" width="68" height="44" rx="8" fill="${c1}" stroke="#1b2230" stroke-width="5"/>
      <rect x="34" y="34" width="52" height="18" rx="4" fill="#1b2230"/>
      <rect x="40" y="39" width="14" height="8" rx="2" fill="${acc}"/>
      <rect x="66" y="39" width="14" height="8" rx="2" fill="${acc}"/>
      <rect x="28" y="68" width="64" height="32" rx="6" fill="${c2}" stroke="#1b2230" stroke-width="5"/>
      <rect x="10" y="68" width="16" height="28" rx="5" fill="${c1}" stroke="#1b2230" stroke-width="4"/>
      <rect x="94" y="68" width="16" height="28" rx="5" fill="${c1}" stroke="#1b2230" stroke-width="4"/>
      <circle cx="60" cy="84" r="9" fill="${acc}" stroke="#1b2230" stroke-width="3"/>`;
  } else if (sh === 'ghost') {
    body = `
      <path d="M24,96 L24,50 Q24,14 60,14 Q96,14 96,50 L96,96 L82,84 L68,96 L52,84 L38,96 Z" fill="${c1}" stroke="#1b2230" stroke-width="5" stroke-linejoin="round"/>
      <path d="M36,46 Q36,24 60,24 Q74,24 80,34" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="6" stroke-linecap="round"/>
      <ellipse cx="45" cy="54" rx="8" ry="11" fill="#1b2230"/><circle cx="45" cy="50" r="3.5" fill="${acc}"/>
      <ellipse cx="75" cy="54" rx="8" ry="11" fill="#1b2230"/><circle cx="75" cy="50" r="3.5" fill="${acc}"/>
      <ellipse cx="60" cy="72" rx="10" ry="7" fill="${c2}" stroke="#1b2230" stroke-width="3"/>`;
  } else if (sh === 'crystal') {
    body = `
      <polygon points="60,8 92,38 82,96 38,96 28,38" fill="${c1}" stroke="#1b2230" stroke-width="5" stroke-linejoin="round"/>
      <polygon points="60,8 78,42 60,96 42,42" fill="${c2}" opacity="0.45"/>
      <polygon points="18,46 32,32 38,82 22,86" fill="${c2}" stroke="#1b2230" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="102,46 88,32 82,82 98,86" fill="${c2}" stroke="#1b2230" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="44,48 54,44 52,58" fill="${acc}" stroke="#1b2230" stroke-width="2.5"/>
      <polygon points="76,48 66,44 68,58" fill="${acc}" stroke="#1b2230" stroke-width="2.5"/>
      <rect x="48" y="68" width="24" height="6" rx="3" fill="#1b2230"/>`;
  } else if (sh === 'eye') {
    body = `
      <polygon points="60,8 70,26 50,26" fill="${acc}" stroke="#1b2230" stroke-width="3.5" stroke-linejoin="round"/>
      <polygon points="22,30 40,26 30,46" fill="${c2}" stroke="#1b2230" stroke-width="3.5" stroke-linejoin="round"/>
      <polygon points="98,30 80,26 90,46" fill="${c2}" stroke="#1b2230" stroke-width="3.5" stroke-linejoin="round"/>
      <circle cx="60" cy="60" r="36" fill="${c1}" stroke="#1b2230" stroke-width="5"/>
      <circle cx="60" cy="60" r="22" fill="#fff" stroke="#1b2230" stroke-width="4"/>
      <circle cx="60" cy="60" r="12" fill="${acc}" stroke="#1b2230" stroke-width="3"/>
      <circle cx="60" cy="60" r="6" fill="#1b2230"/>
      <circle cx="53" cy="53" r="3.5" fill="#fff"/>`;
  } else if (sh === 'serpent') {
    body = `
      <path d="M22,94 Q16,66 48,66 Q88,66 86,42 Q84,22 60,24" fill="none" stroke="#1b2230" stroke-width="30" stroke-linecap="round"/>
      <path d="M22,94 Q16,66 48,66 Q88,66 86,42 Q84,22 60,24" fill="none" stroke="${c2}" stroke-width="22" stroke-linecap="round"/>
      <path d="M22,94 Q16,66 48,66 Q88,66 86,42 Q84,22 60,24" fill="none" stroke="${acc}" stroke-width="6" stroke-linecap="round" opacity="0.55"/>
      <rect x="28" y="12" width="52" height="36" rx="12" fill="${c1}" stroke="#1b2230" stroke-width="5"/>
      <circle cx="44" cy="28" r="6" fill="${acc}" stroke="#1b2230" stroke-width="2.5"/>
      <circle cx="64" cy="28" r="6" fill="${acc}" stroke="#1b2230" stroke-width="2.5"/>
      <line x1="28" y1="36" x2="10" y2="38" stroke="#ef4444" stroke-width="4" stroke-linecap="round"/>`;
  } else if (sh === 'knight') {
    body = `
      <polygon points="38,24 44,6 54,18 60,4 66,18 76,6 82,24" fill="${acc}" stroke="#1b2230" stroke-width="3.5" stroke-linejoin="round"/>
      <rect x="30" y="22" width="60" height="44" rx="8" fill="${c1}" stroke="#1b2230" stroke-width="5"/>
      <rect x="38" y="38" width="44" height="14" rx="4" fill="#1b2230"/>
      <circle cx="49" cy="45" r="4.5" fill="${acc}"/>
      <circle cx="71" cy="45" r="4.5" fill="${acc}"/>
      <rect x="26" y="68" width="68" height="34" rx="8" fill="${c2}" stroke="#1b2230" stroke-width="5"/>
      <polygon points="94,54 114,44 108,82 94,76" fill="${acc}" stroke="#1b2230" stroke-width="3.5" stroke-linejoin="round"/>
      <rect x="8" y="66" width="22" height="30" rx="5" fill="${c1}" stroke="#1b2230" stroke-width="4"/>`;
  } else if (sh === 'beast') {
    body = `
      <polygon points="28,34 22,8 46,24" fill="${c2}" stroke="#1b2230" stroke-width="4.5" stroke-linejoin="round"/>
      <polygon points="92,34 98,8 74,24" fill="${c2}" stroke="#1b2230" stroke-width="4.5" stroke-linejoin="round"/>
      <rect x="22" y="24" width="76" height="54" rx="14" fill="${c1}" stroke="#1b2230" stroke-width="5"/>
      <circle cx="43" cy="46" r="8" fill="#1b2230"/><circle cx="43" cy="46" r="4" fill="${acc}"/>
      <circle cx="77" cy="46" r="8" fill="#1b2230"/><circle cx="77" cy="46" r="4" fill="${acc}"/>
      <polygon points="52,58 68,58 60,66" fill="${c2}" stroke="#1b2230" stroke-width="2.5"/>
      <polygon points="36,74 44,64 52,74" fill="#fff" stroke="#1b2230" stroke-width="2.5"/>
      <polygon points="68,74 76,64 84,74" fill="#fff" stroke="#1b2230" stroke-width="2.5"/>
      <rect x="30" y="78" width="60" height="24" rx="8" fill="${c2}" stroke="#1b2230" stroke-width="4.5"/>`;
  } else {
    // golem
    body = `
      <rect x="28" y="18" width="64" height="46" rx="8" fill="${c1}" stroke="#1b2230" stroke-width="5"/>
      <rect x="38" y="34" width="14" height="12" rx="3" fill="${acc}" stroke="#1b2230" stroke-width="3"/>
      <rect x="68" y="34" width="14" height="12" rx="3" fill="${acc}" stroke="#1b2230" stroke-width="3"/>
      <rect x="44" y="52" width="32" height="6" rx="3" fill="#1b2230"/>
      <rect x="20" y="64" width="80" height="38" rx="8" fill="${c2}" stroke="#1b2230" stroke-width="5"/>
      <rect x="6" y="60" width="18" height="36" rx="6" fill="${c1}" stroke="#1b2230" stroke-width="4.5"/>
      <rect x="96" y="60" width="18" height="36" rx="6" fill="${c1}" stroke="#1b2230" stroke-width="4.5"/>
      <polygon points="60,72 70,84 60,96 50,84" fill="${acc}" stroke="#1b2230" stroke-width="3"/>`;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 110">${body}</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
};

window.getMonsterImgSrc = function (m) {
  if (!m) return '';
  const data = window.monsterImageData ? window.monsterImageData(m.id)
    : (window.MONSTER_IMAGE_DATA && window.MONSTER_IMAGE_DATA[m.id]);
  if (data) return 'data:image/webp;base64,' + data;
  if (window.loadMonsterChunk) window.loadMonsterChunk(m.id);
  if (m.hasSvg) return `img/monsters/${m.id}.svg?v=24`;
  // 保底 SVG 內嵌 monster 標記，chunk 載入後載入器可辨識並換成 3D 圖
  return window.buildMonsterSvg(m).replace('%3C%2Fsvg%3E',
    encodeURIComponent('<!--monster:' + m.id + '-->') + '%3C%2Fsvg%3E');
};
