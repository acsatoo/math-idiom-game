// 200 隻怪獸（分成 5 個等級 × 各 40 隻：不同血量、攻擊力與專屬圖鑑說明；101–200 號 weight:0 暫不出現）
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
  { id: "origin-boss",     zh: "方塊創始神", en: "Block Origin",    tier: 5, shape: "golem",  c1: "#facc15", c2: "#1e293b", acc: "#38bdf8", desc: "第 100 號傳說終極怪獸！據說只有最厲害的冒險家才遇得到！" },
  // ===== v302 新增 100 隻（101–200 號，weight:0 出現機率 0，圖鑑可見、戰鬥不出現；公開時把 weight 改 1） =====
  // LV.1 新增 20 隻（101–120 號）
  { id: "acorn-squirrel", zh: "橡果松鼠", en: "Acorn Squirrel", tier: 1, weight: 0, desc: "抱著橡果到處跑的小松鼠，尾巴蓬蓬的像一朵雲。" },
  { id: "bookworm", zh: "書蟲寶寶", en: "Bookworm", tier: 1, weight: 0, desc: "住在故事書裡的小書蟲，最愛聽小朋友唸故事。" },
  { id: "button-spider", zh: "鈕扣蜘蛛", en: "Button Spider", tier: 1, weight: 0, desc: "背上有一顆大鈕扣的小蜘蛛，織網前會先量尺寸。" },
  { id: "candy-crab", zh: "糖果螃蟹", en: "Candy Crab", tier: 1, weight: 0, desc: "鉗子像棒棒糖的粉紅小蟹，走路時甜甜的香味飄滿沙灘。" },
  { id: "cloud-sheep", zh: "雲朵綿羊", en: "Cloud Sheep", tier: 1, weight: 0, desc: "全身軟綿綿像雲朵的小羊，跳起來會輕輕飄一下。" },
  { id: "cupcake-imp", zh: "杯子蛋糕小怪", en: "Cupcake Imp", tier: 1, weight: 0, desc: "頭頂櫻桃的杯子蛋糕小怪，笑起來有奶油香。" },
  { id: "donut-pig", zh: "甜甜圈小豬", en: "Donut Pig", tier: 1, weight: 0, desc: "套著甜甜圈游泳圈的小豬，最喜歡在糖霜池裡打滾。" },
  { id: "icecream-snail", zh: "冰淇淋蝸牛", en: "Icecream Snail", tier: 1, weight: 0, desc: "背著冰淇淋殼的蝸牛，夏天要走快一點才不會融化。" },
  { id: "kite-bird", zh: "風箏小鳥", en: "Kite Bird", tier: 1, weight: 0, desc: "翅膀像彩色風箏的小鳥，風越大飛得越開心。" },
  { id: "lantern-moth", zh: "燈籠飛蛾", en: "Lantern Moth", tier: 1, weight: 0, desc: "提著小燈籠飛來飛去的飛蛾，專門幫迷路的小動物照路。" },
  { id: "marshmallow-bear", zh: "棉花糖小熊", en: "Marshmallow Bear", tier: 1, weight: 0, desc: "軟呼呼的棉花糖小熊，抱起來像抱著一顆大枕頭。" },
  { id: "mushroom-deer", zh: "蘑菇小鹿", en: "Mushroom Deer", tier: 1, weight: 0, desc: "頭上長著小蘑菇的梅花鹿，走過的地方會冒出小花。" },
  { id: "pancake-bunny", zh: "鬆餅兔兔", en: "Pancake Bunny", tier: 1, weight: 0, desc: "耳朵像鬆餅一樣香的兔兔，跳躍時會灑下糖粉。" },
  { id: "pillow-cat", zh: "枕頭貓咪", en: "Pillow Cat", tier: 1, weight: 0, desc: "抱著小枕頭打瞌睡的貓咪，聽到算式聲就會醒來。" },
  { id: "puddle-slime", zh: "水窪史萊姆", en: "Puddle Slime", tier: 1, weight: 0, desc: "住在小水窪裡的藍色史萊姆，下雨天是牠的派對日。" },
  { id: "rainboot-frog", zh: "雨靴青蛙", en: "Rainboot Frog", tier: 1, weight: 0, desc: "穿著黃色雨靴的小青蛙，專門踩水花玩。" },
  { id: "soap-bubble-fish", zh: "泡泡小魚", en: "Soap Bubble Fish", tier: 1, weight: 0, desc: "吹著肥皂泡泡游泳的小魚，泡泡破掉會咯咯笑。" },
  { id: "socks-snake", zh: "襪子小蛇", en: "Socks Snake", tier: 1, weight: 0, desc: "穿著條紋襪子的小蛇，滑行時一點聲音都沒有。" },
  { id: "sprout-turtle", zh: "芽芽小龜", en: "Sprout Turtle", tier: 1, weight: 0, desc: "背上長著小嫩芽的烏龜，曬太陽時嫩芽會搖搖晃晃。" },
  { id: "teacup-ghost", zh: "茶杯幽靈", en: "Teacup Ghost", tier: 1, weight: 0, desc: "躲在茶杯裡的小幽靈，探出頭來時帶著茶香。" },
  // LV.2 新增 20 隻（121–140 號）
  { id: "bamboo-samurai", zh: "竹子武士", en: "Bamboo Samurai", tier: 2, weight: 0, desc: "握著竹刀的綠色武士，出手快得像風吹竹林。" },
  { id: "crystal-bat", zh: "水晶蝙蝠", en: "Crystal Bat", tier: 2, weight: 0, desc: "翅膀閃著水晶光的蝙蝠，倒掛時像一盞小吊燈。" },
  { id: "flame-fox", zh: "火焰狐狸", en: "Flame Fox", tier: 2, weight: 0, desc: "尾巴燃著小火苗的狐狸，跑過的草地會留下暖暖的腳印。" },
  { id: "frost-fox", zh: "冰霜狐狸", en: "Frost Fox", tier: 2, weight: 0, desc: "全身覆著薄霜的白狐，呼出的氣會變成小雪花。" },
  { id: "gear-golem", zh: "齒輪石魔", en: "Gear Golem", tier: 2, weight: 0, desc: "身體由大小齒輪組成的石魔，思考時齒輪會喀喀轉。" },
  { id: "golden-beetle", zh: "黃金甲蟲", en: "Golden Beetle", tier: 2, weight: 0, desc: "背甲金光閃閃的甲蟲，最喜歡收集亮晶晶的東西。" },
  { id: "jade-guardian", zh: "玉石守衛", en: "Jade Guardian", tier: 2, weight: 0, desc: "守護翡翠森林的玉石衛士，胸口的玉佩會發出柔光。" },
  { id: "lava-snail", zh: "熔岩蝸牛", en: "Lava Snail", tier: 2, weight: 0, desc: "背著熔岩殼的蝸牛，爬過的路會留下一條亮亮的痕跡。" },
  { id: "magnet-bot", zh: "磁鐵機器人", en: "Magnet Bot", tier: 2, weight: 0, desc: "手是磁鐵的小機器人，螺絲和金幣都會被牠吸過來。" },
  { id: "mist-wolf", zh: "迷霧野狼", en: "Mist Wolf", tier: 2, weight: 0, desc: "在霧裡若隱若現的野狼，嚎叫聲聽起來像從很遠的地方傳來。" },
  { id: "poison-frog", zh: "毒霧青蛙", en: "Poison Frog", tier: 2, weight: 0, desc: "皮膚有鮮豔花紋的青蛙，跳躍時會噴出紫色霧氣。" },
  { id: "sand-scorpion", zh: "沙漠蠍子", en: "Sand Scorpion", tier: 2, weight: 0, desc: "藏在沙丘下的蠍子，尾巴翹得高高的隨時準備出擊。" },
  { id: "sapphire-owl", zh: "藍寶石貓頭鷹", en: "Sapphire Owl", tier: 2, weight: 0, desc: "眼睛像藍寶石的貓頭鷹，夜裡看得比誰都清楚。" },
  { id: "shadow-cat", zh: "暗影貓咪", en: "Shadow Cat", tier: 2, weight: 0, desc: "在影子裡穿梭的黑貓，只有眼睛會在暗處發亮。" },
  { id: "spark-beetle", zh: "火花甲蟲", en: "Spark Beetle", tier: 2, weight: 0, desc: "翅膀摩擦會迸出火花的甲蟲，是森林裡的小小煙火師。" },
  { id: "stone-rhino", zh: "石頭犀牛", en: "Stone Rhino", tier: 2, weight: 0, desc: "皮膚硬得像岩石的犀牛，衝起來連大樹都要讓路。" },
  { id: "thunder-mouse", zh: "雷電小鼠", en: "Thunder Mouse", tier: 2, weight: 0, desc: "臉頰會放電的小老鼠，跑太快時尾巴會劈啪作響。" },
  { id: "thunder-rhino", zh: "雷霆犀牛", en: "Thunder Rhino", tier: 2, weight: 0, desc: "角上纏著閃電的犀牛，跺腳時地面會微微震動。" },
  { id: "vine-ape", zh: "藤蔓猿猴", en: "Vine Ape", tier: 2, weight: 0, desc: "手臂纏滿藤蔓的猿猴，在樹林間盪來盪去像在飛。" },
  { id: "wind-eagle", zh: "疾風老鷹", en: "Wind Eagle", tier: 2, weight: 0, desc: "翅膀帶著旋風的老鷹，俯衝時快得只剩一道影子。" },
  // LV.3 新增 20 隻（141–160 號）
  { id: "abyss-shark", zh: "深淵巨鯊", en: "Abyss Shark", tier: 3, weight: 0, desc: "從深海游上來的巨鯊，牙齒一排排閃著寒光。" },
  { id: "ancient-treant", zh: "古樹精靈", en: "Ancient Treant", tier: 3, weight: 0, desc: "活了千年的古樹守護者，鬍鬚是長長的藤蔓。" },
  { id: "coral-octopus", zh: "珊瑚章魚", en: "Coral Octopus", tier: 3, weight: 0, desc: "住在珊瑚礁的章魚，八隻腳各忙各的從不打結。" },
  { id: "coral-queen", zh: "珊瑚女王", en: "Coral Queen", tier: 3, weight: 0, desc: "戴著珊瑚皇冠的海底女王，魚群都聽她的號令。" },
  { id: "emerald-mantis", zh: "翡翠螳螂", en: "Emerald Mantis", tier: 3, weight: 0, desc: "雙鐮像翡翠一樣翠綠的螳螂，出手快如閃電。" },
  { id: "frost-mammoth", zh: "冰原猛獁", en: "Frost Mammoth", tier: 3, weight: 0, desc: "長毛覆滿冰霜的猛獁象，象牙彎得像兩把大鐮刀。" },
  { id: "golden-lion", zh: "黃金獅王", en: "Golden Lion", tier: 3, weight: 0, desc: "鬃毛金光閃耀的獅王，吼聲能傳遍整座草原。" },
  { id: "iron-mantis", zh: "鋼鐵螳螂", en: "Iron Mantis", tier: 3, weight: 0, desc: "全身鋼甲的螳螂，鐮刀揮動時會發出鏗鏘聲。" },
  { id: "lava-phoenix", zh: "熔岩鳳凰", en: "Lava Phoenix", tier: 3, weight: 0, desc: "羽翼流淌熔岩的鳳凰，飛過天空像一道火河。" },
  { id: "magma-turtle", zh: "岩漿巨龜", en: "Magma Turtle", tier: 3, weight: 0, desc: "背上背著小火山的巨龜，打噴嚏會噴出火星。" },
  { id: "moss-giant", zh: "苔蘚巨人", en: "Moss Giant", tier: 3, weight: 0, desc: "全身長滿苔蘚和蘑菇的巨人，走路慢但力氣驚人。" },
  { id: "obsidian-wolf", zh: "黑曜石狼", en: "Obsidian Wolf", tier: 3, weight: 0, desc: "毛皮像黑曜石一樣亮的魔狼，夜裡幾乎看不見牠。" },
  { id: "plasma-wolf", zh: "電漿魔狼", en: "Plasma Wolf", tier: 3, weight: 0, desc: "身體環繞電漿光環的魔狼，奔跑時拖著藍色電光。" },
  { id: "ruby-scorpion", zh: "紅寶石蠍", en: "Ruby Scorpion", tier: 3, weight: 0, desc: "甲殼嵌著紅寶石的巨蠍，尾刺閃著危險的紅光。" },
  { id: "shadow-samurai", zh: "暗影武士", en: "Shadow Samurai", tier: 3, weight: 0, desc: "來無影去無蹤的黑衣武士，刀光比影子還快。" },
  { id: "solar-phoenix", zh: "太陽鳳凰", en: "Solar Phoenix", tier: 3, weight: 0, desc: "羽翼帶著陽光的鳳凰，出現時天空會變得暖洋洋。" },
  { id: "storm-griffin", zh: "暴風獅鷲", en: "Storm Griffin", tier: 3, weight: 0, desc: "翅膀捲起暴風的獅鷲，爪子能抓住閃電。" },
  { id: "tide-serpent", zh: "潮汐海蛇", en: "Tide Serpent", tier: 3, weight: 0, desc: "隨著潮汐出沒的海蛇，鱗片會反射海面的光。" },
  { id: "venom-hydra", zh: "劇毒九頭蛇", en: "Venom Hydra", tier: 3, weight: 0, desc: "九個頭輪流噴毒霧的巨蛇，砍掉一個還會再長。" },
  { id: "void-spider", zh: "虛空蜘蛛", en: "Void Spider", tier: 3, weight: 0, desc: "在虛空織網的蜘蛛，網絲閃著星星的光點。" },
  // LV.4 新增 20 隻（161–180 號）
  { id: "abyss-dragon", zh: "深淵魔龍", en: "Abyss Dragon", tier: 4, weight: 0, desc: "從深淵飛出的魔龍，翅膀展開能遮住半邊天空。" },
  { id: "abyss-empress", zh: "深淵女皇", en: "Abyss Empress", tier: 4, weight: 0, desc: "統治深淵的女皇，裙襬像流動的暗影。" },
  { id: "aurora-dragon", zh: "極光神龍", en: "Aurora Dragon", tier: 4, weight: 0, desc: "鱗片映著極光的神龍，飛過夜空留下一道彩色光帶。" },
  { id: "aurora-queen", zh: "極光女王", en: "Aurora Queen", tier: 4, weight: 0, desc: "披著極光長袍的女王，揮手就能讓夜空跳舞。" },
  { id: "celestial-dragon", zh: "天界神龍", en: "Celestial Dragon", tier: 4, weight: 0, desc: "住在雲端之上的神龍，鬍鬚飄著星塵。" },
  { id: "chrono-dragon", zh: "時空之龍", en: "Chrono Dragon", tier: 4, weight: 0, desc: "能穿越時間的巨龍，翅膀上有轉動的時鐘紋路。" },
  { id: "crystal-dragon", zh: "水晶神龍", en: "Crystal Dragon", tier: 4, weight: 0, desc: "全身由水晶組成的神龍，陽光下折射出七彩光芒。" },
  { id: "crystal-emperor", zh: "水晶大帝", en: "Crystal Emperor", tier: 4, weight: 0, desc: "端坐水晶王座的大帝，權杖頂端是一顆完美水晶。" },
  { id: "diamond-dragon", zh: "鑽石神龍", en: "Diamond Dragon", tier: 4, weight: 0, desc: "鱗片硬如鑽石的神龍，任何武器都傷不了牠。" },
  { id: "galaxy-whale", zh: "銀河巨鯨", en: "Galaxy Whale", tier: 4, weight: 0, desc: "在星海中遨遊的巨鯨，背上馱著一整條銀河。" },
  { id: "inferno-titan", zh: "烈焰泰坦", en: "Inferno Titan", tier: 4, weight: 0, desc: "全身燃燒的泰坦巨人，每一步都在地面留下火印。" },
  { id: "lunar-goddess", zh: "月亮女神", en: "Lunar Goddess", tier: 4, weight: 0, desc: "手持彎月的女神，月光是她的裙襬。" },
  { id: "lunar-wolf", zh: "月光魔狼", en: "Lunar Wolf", tier: 4, weight: 0, desc: "只在滿月出現的魔狼，毛皮泛著銀色月光。" },
  { id: "magma-dragon", zh: "熔岩魔龍", en: "Magma Dragon", tier: 4, weight: 0, desc: "從火山口衝出的魔龍，喉嚨裡翻滾著熔岩。" },
  { id: "obsidian-king", zh: "黑曜石王", en: "Obsidian King", tier: 4, weight: 0, desc: "披著黑曜石鎧甲的王者，王座由整塊黑曜石雕成。" },
  { id: "plasma-titan", zh: "電漿泰坦", en: "Plasma Titan", tier: 4, weight: 0, desc: "身體由電漿組成的泰坦，靠近牠頭髮都會豎起來。" },
  { id: "shadow-reaper", zh: "暗影死神", en: "Shadow Reaper", tier: 4, weight: 0, desc: "手持鐮刀的暗影死神，斗篷下藏著星空。" },
  { id: "storm-leviathan", zh: "暴風利維坦", en: "Storm Leviathan", tier: 4, weight: 0, desc: "掀起暴風雨的深海巨獸，出現時海面翻騰。" },
  { id: "thunder-emperor", zh: "雷霆大帝", en: "Thunder Emperor", tier: 4, weight: 0, desc: "掌管雷電的大帝，抬手就能召來萬道閃電。" },
  { id: "void-kraken", zh: "虛空海妖", en: "Void Kraken", tier: 4, weight: 0, desc: "觸手伸進虛空的海妖，眼睛像兩個黑洞。" },
  // LV.5 新增 20 隻（181–200 號）
  { id: "celestial-titan", zh: "天界泰坦", en: "Celestial Titan", tier: 5, weight: 0, desc: "肩扛星辰的天界泰坦，翅膀與光環同時閃耀。" },
  { id: "chrono-goddess", zh: "時空女神", en: "Chrono Goddess", tier: 5, weight: 0, desc: "掌管時間長河的女神，身後懸浮著巨大的時鐘。" },
  { id: "cosmos-titan", zh: "宇宙泰坦", en: "Cosmos Titan", tier: 5, weight: 0, desc: "身體裡裝著整個宇宙的泰坦，呼吸間星辰明滅。" },
  { id: "creation-goddess", zh: "創世女神", en: "Creation Goddess", tier: 5, weight: 0, desc: "創造萬物的女神，指尖能捏出新的星星。" },
  { id: "crimson-phoenix", zh: "緋紅鳳凰", en: "Crimson Phoenix", tier: 5, weight: 0, desc: "羽翼緋紅如火的鳳凰，浴火重生時光芒萬丈。" },
  { id: "destruction-demon", zh: "毀滅魔王", en: "Destruction Demon", tier: 5, weight: 0, desc: "所到之處山崩地裂的魔王，笑聲像雷聲滾動。" },
  { id: "eclipse-emperor", zh: "日蝕大帝", en: "Eclipse Emperor", tier: 5, weight: 0, desc: "在日全蝕時降臨的大帝，披風是吞噬太陽的黑影。" },
  { id: "emerald-emperor", zh: "翡翠大帝", en: "Emerald Emperor", tier: 5, weight: 0, desc: "統治翡翠帝國的大帝，龍袍上繡滿金線。" },
  { id: "eternity-king", zh: "永恆之王", en: "Eternity King", tier: 5, weight: 0, desc: "超越時間的永恆之王，王冠上鑲著不滅的寶石。" },
  { id: "frost-empress", zh: "冰霜女皇", en: "Frost Empress", tier: 5, weight: 0, desc: "冰封萬里的女皇，裙襬拖出一條冰河。" },
  { id: "galaxy-emperor", zh: "銀河大帝", en: "Galaxy Emperor", tier: 5, weight: 0, desc: "統治整條銀河的大帝，披風上流動著星雲。" },
  { id: "infinity-phoenix", zh: "無限鳳凰", en: "Infinity Phoenix", tier: 5, weight: 0, desc: "羽翼無邊無際的鳳凰，飛翔時跨越星系。" },
  { id: "nova-phoenix", zh: "超新星鳳凰", en: "Nova Phoenix", tier: 5, weight: 0, desc: "蘊含超新星能量的鳳凰，展翅時如星星爆炸。" },
  { id: "origin-dragon", zh: "起源神龍", en: "Origin Dragon", tier: 5, weight: 0, desc: "世界誕生之初就存在的神龍，鱗片刻著太古符文。" },
  { id: "prism-overlord", zh: "稜鏡霸主", en: "Prism Overlord", tier: 5, weight: 0, desc: "身體由稜鏡組成的霸主，能把光分解成彩虹武器。" },
  { id: "quantum-mech", zh: "量子機甲", en: "Quantum Mech", tier: 5, weight: 0, desc: "能同時出現在兩個地方的機甲，核心是量子反應爐。" },
  { id: "solar-god", zh: "太陽之神", en: "Solar God", tier: 5, weight: 0, desc: "手握太陽的神明，光芒所到之處黑暗退散。" },
  { id: "starlight-empress", zh: "星光女皇", en: "Starlight Empress", tier: 5, weight: 0, desc: "披著星光長裙的女皇，髮間別著流星髮簪。" },
  { id: "void-overlord2", zh: "虛空霸主", en: "Void Overlord", tier: 5, weight: 0, desc: "統治虛空的霸主，身後是無盡的黑暗與星塵。" },
  { id: "final-boss", zh: "終極大魔王", en: "Final Boss", tier: 5, weight: 0, desc: "第 200 號終極怪獸！傳說中只有最強的冒險家才見得到。" }
];

// 自動補齊編號 1 ~ 200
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
    desc: '連續答對 3 題時，夥伴爆氣連擊，對怪獸造成 2 倍傷害'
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

/* v238 怪獸保底全換 3D：chunk 未載入先回透明佔位（fragment 標記 id），載入後自動換 3D 圖；舊 SVG 產生器已移除 */
window.getMonsterImgSrc = function (m) {
  if (!m) return '';
  const data = window.monsterImageData ? window.monsterImageData(m.id)
    : (window.MONSTER_IMAGE_DATA && window.MONSTER_IMAGE_DATA[m.id]);
  if (data) return 'data:image/webp;base64,' + data;
  if (window.loadMonsterChunk) window.loadMonsterChunk(m.id);
  return 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==#monster:' + m.id;
};
