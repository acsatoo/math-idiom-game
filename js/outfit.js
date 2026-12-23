/* 造型商店第 1 步：商品目錄＋分層人偶渲染器（首頁輪播／橫幅三人組／戰鬥舞台共用）
   - Ollie＋Vic 共用男生商品庫、珊珊女生獨立庫；每類 7 件、共 84 件。
   - 人偶座標 200x240（與首頁手遊風人物一致），圖層：身體底→褲子→衣服→鞋子→髮型→眼鏡→武器。
   - equipped 值為 item id 或 null（null＝該玩家預設造型，免費、不需 owned）。
   - 動作沿用既有 act-* CSS（只在輪播中間選中播放）；換武器時特效跟著武器種類走
     （槍＝槍口火光＋後座、劍/棒＝揮砍、魔法棒/權杖＝粒子、弓＝拉弓），不出現錯位特效。
   - 本檔不碰儲存/金幣；owned/equipped 的持久化由 Rewards（第 2 步）負責，
     normalizeOutfit 提供清洗規則給它共用。 */
(function () {
  'use strict';

  const CATEGORIES = [
    { id: 'top',    name: '衣服', emoji: '👕' },
    { id: 'pants',  name: '褲子', emoji: '👖' },
    { id: 'shoes',  name: '鞋子', emoji: '👟' },
    { id: 'hair',   name: '髮型', emoji: '💇' },
    { id: 'eyes',   name: '眼鏡', emoji: '👓' },
    { id: 'weapon', name: '武器', emoji: '⚔️' }
  ];
  const CAT_IDS = CATEGORIES.map(c => c.id);

  /* ---------- 商品目錄：男生/女生 × 6 類 × 7 件 ----------
     價格帶：common 100-300、rare 500-1000、legend 2000-3000；
     每類 common 4、rare 2、legend 1。繪圖參數在下方 ART（不外露，避免商店誤改）。 */
  const CATALOG = [
    /* ===== 男生 top 衣服 ===== */
    { id: 'b-top-flame-tee',     cat: 'top', gender: 'boy', name: '烈焰T恤',     price: 150,  rarity: 'common', desc: '胸前一把火，跑起來超有氣勢！' },
    { id: 'b-top-ocean-hoodie',  cat: 'top', gender: 'boy', name: '海洋上衣',     price: 220,  rarity: 'common', desc: '海浪藍上衣，口袋可以裝寶物。' },
    { id: 'b-top-soccer-jersey', cat: 'top', gender: 'boy', name: '足球隊球衣',   price: 180,  rarity: 'common', desc: '穿上就像國家隊王牌前鋒。' },
    { id: 'b-top-dino-jacket',   cat: 'top', gender: 'boy', name: '恐龍上衣',     price: 300,  rarity: 'common', desc: '背後有恐龍背鰭，吼～' },
    { id: 'b-top-ninja-suit',    cat: 'top', gender: 'boy', name: '忍者夜行衣',   price: 650,  rarity: 'rare',   desc: '來無影去無蹤，帥氣忍者裝。' },
    { id: 'b-top-knight-armor',  cat: 'top', gender: 'boy', name: '騎士鎧甲',     price: 900,  rarity: 'rare',   desc: '閃亮銀甲，怪獸看了都怕。' },
    { id: 'b-top-dragon-robe',   cat: 'top', gender: 'boy', name: '龍皇戰袍',     price: 2600, rarity: 'legend', desc: '傳說中的龍皇披風戰袍，金光閃閃！' },
    /* ===== 男生 pants 褲子 ===== */
    { id: 'b-pants-denim',       cat: 'pants', gender: 'boy', name: '帥氣牛仔褲',   price: 120,  rarity: 'common', desc: '百搭牛仔褲，怎麼穿都帥。' },
    { id: 'b-pants-check-shorts',cat: 'pants', gender: 'boy', name: '格紋短褲',     price: 140,  rarity: 'common', desc: '夏天最涼快的格紋短褲。' },
    { id: 'b-pants-sport',       cat: 'pants', gender: 'boy', name: '運動束口褲',   price: 160,  rarity: 'common', desc: '跑跳超靈活的運動褲。' },
    { id: 'b-pants-cargo',       cat: 'pants', gender: 'boy', name: '迷彩工裝褲',   price: 200,  rarity: 'common', desc: '口袋超多，探險必備。' },
    { id: 'b-pants-ninja',       cat: 'pants', gender: 'boy', name: '忍者束褲',     price: 550,  rarity: 'rare',   desc: '綁腿束口，飛簷走壁不卡卡。' },
    { id: 'b-pants-knight',      cat: 'pants', gender: 'boy', name: '騎士鎧甲褲',   price: 850,  rarity: 'rare',   desc: '和騎士鎧甲成套的腿甲。' },
    { id: 'b-pants-dragon-gold', cat: 'pants', gender: 'boy', name: '黃金龍紋褲',   price: 2200, rarity: 'legend', desc: '金線繡龍紋，龍皇專屬。' },
    /* ===== 男生 shoes 鞋子 ===== */
    { id: 'b-shoes-canvas',      cat: 'shoes', gender: 'boy', name: '彩虹帆布鞋',   price: 100,  rarity: 'common', desc: '輕便好穿的帆布鞋。' },
    { id: 'b-shoes-runner',      cat: 'shoes', gender: 'boy', name: '閃電跑鞋',     price: 180,  rarity: 'common', desc: '跑起來像閃電一樣快。' },
    { id: 'b-shoes-skate',       cat: 'shoes', gender: 'boy', name: '滑板鞋',       price: 220,  rarity: 'common', desc: '踩蛇板、滑板都超穩。' },
    { id: 'b-shoes-hiking',      cat: 'shoes', gender: 'boy', name: '探險登山靴',   price: 280,  rarity: 'common', desc: '爬山涉水都不怕。' },
    { id: 'b-shoes-ninja-tabi',  cat: 'shoes', gender: 'boy', name: '忍者足袋',     price: 600,  rarity: 'rare',   desc: '走路完全沒聲音的忍者鞋。' },
    { id: 'b-shoes-jet',         cat: 'shoes', gender: 'boy', name: '火焰噴射鞋',   price: 800,  rarity: 'rare',   desc: '鞋底會噴火，跳得超高！' },
    { id: 'b-shoes-gold-boots',  cat: 'shoes', gender: 'boy', name: '黃金戰靴',     price: 2400, rarity: 'legend', desc: '純金打造的傳說戰靴。' },
    /* ===== 男生 hair 髮型 ===== */
    { id: 'b-hair-spiky',        cat: 'hair', gender: 'boy', name: '刺蝟頭',       price: 150,  rarity: 'common', desc: '根根豎起，超有精神。' },
    { id: 'b-hair-cap',          cat: 'hair', gender: 'boy', name: '棒球帽',       price: 180,  rarity: 'common', desc: '反戴棒球帽，街頭風。' },
    { id: 'b-hair-curly',        cat: 'hair', gender: 'boy', name: '捲捲頭',       price: 200,  rarity: 'common', desc: 'QQ捲髮，可愛又帥氣。' },
    { id: 'b-hair-mohawk',       cat: 'hair', gender: 'boy', name: '龐克莫霍克',   price: 280,  rarity: 'common', desc: '中間一排紅髮，超搖滾。' },
    { id: 'b-hair-silver',       cat: 'hair', gender: 'boy', name: '銀色帥髮',     price: 700,  rarity: 'rare',   desc: '銀白髮色，冷酷帥氣。' },
    { id: 'b-hair-flame',        cat: 'hair', gender: 'boy', name: '火焰頭',       price: 900,  rarity: 'rare',   desc: '頭髮像火焰一樣燃燒！' },
    { id: 'b-hair-super-gold',   cat: 'hair', gender: 'boy', name: '超級金髮',     price: 2800, rarity: 'legend', desc: '爆氣變身！金色沖天髮。' },
    /* ===== 男生 eyes 眼鏡 ===== */
    { id: 'b-eyes-round',        cat: 'eyes', gender: 'boy', name: '圓框眼鏡',     price: 120,  rarity: 'common', desc: '文青圓框，聰明加分。' },
    { id: 'b-eyes-shades',       cat: 'eyes', gender: 'boy', name: '酷炫太陽眼鏡', price: 200,  rarity: 'common', desc: '戴上立刻變大明星。' },
    { id: 'b-eyes-goggles',      cat: 'eyes', gender: 'boy', name: '飛行護目鏡',   price: 260,  rarity: 'common', desc: '飛行員專用護目鏡。' },
    { id: 'b-eyes-star',         cat: 'eyes', gender: 'boy', name: '星星眼鏡',     price: 300,  rarity: 'common', desc: '星星造型，閃亮登場。' },
    { id: 'b-eyes-pirate',       cat: 'eyes', gender: 'boy', name: '海盜眼罩',     price: 550,  rarity: 'rare',   desc: '海盜船長的骷髏眼罩。' },
    { id: 'b-eyes-tech-visor',   cat: 'eyes', gender: 'boy', name: '未來科技眼鏡', price: 750,  rarity: 'rare',   desc: '會發光的未來感面罩。' },
    { id: 'b-eyes-dragon-gold',  cat: 'eyes', gender: 'boy', name: '黃金龍眼鏡',   price: 2500, rarity: 'legend', desc: '金龍盤繞的傳說眼鏡。' },
    /* ===== 男生 weapon 武器 ===== */
    { id: 'b-weapon-wood-sword', cat: 'weapon', gender: 'boy', name: '木劍',       price: 150,  rarity: 'common', desc: '練習劍術的好夥伴。' },
    { id: 'b-weapon-bat',        cat: 'weapon', gender: 'boy', name: '全壘打球棒', price: 180,  rarity: 'common', desc: '一棒把怪獸打飛！' },
    { id: 'b-weapon-water-gun',  cat: 'weapon', gender: 'boy', name: '超級水槍',   price: 200,  rarity: 'common', desc: '水柱超強，夏天最愛。' },
    { id: 'b-weapon-bow',        cat: 'weapon', gender: 'boy', name: '獵人弓箭',   price: 300,  rarity: 'common', desc: '百發百中的獵人弓。' },
    { id: 'b-weapon-laser-gun',  cat: 'weapon', gender: 'boy', name: '雷射槍',     price: 850,  rarity: 'rare',   desc: '咻咻咻！未來雷射槍。' },
    { id: 'b-weapon-flame-sword',cat: 'weapon', gender: 'boy', name: '火焰劍',     price: 950,  rarity: 'rare',   desc: '劍身燃燒著熊熊烈火。' },
    { id: 'b-weapon-holy-sword', cat: 'weapon', gender: 'boy', name: '屠龍聖劍',   price: 3000, rarity: 'legend', desc: '傳說中能打敗巨龍的聖劍！' },

    /* ===== 女生 top 衣服（含公主裙系列裙裝） ===== */
    { id: 'g-top-floral-blouse', cat: 'top', gender: 'girl', name: '碎花上衣',     price: 150,  rarity: 'common', desc: '小花朵圖案，清新可愛。' },
    { id: 'g-top-pink-dress',    cat: 'top', gender: 'girl', name: '粉紅洋裝',     price: 200,  rarity: 'common', desc: '甜甜的粉紅小洋裝。' },
    { id: 'g-top-sailor',        cat: 'top', gender: 'girl', name: '水手服',       price: 280,  rarity: 'common', desc: '海軍風水手領＋紅蝴蝶結。' },
    { id: 'g-top-ballet-tutu',   cat: 'top', gender: 'girl', name: '芭蕾舞裙',     price: 300,  rarity: 'common', desc: '蓬蓬紗裙，轉圈圈超美。' },
    { id: 'g-top-ice-gown',      cat: 'top', gender: 'girl', name: '冰雪公主裙',   price: 900,  rarity: 'rare',   desc: '冰藍色長裙，雪花閃閃發亮。' },
    { id: 'g-top-mermaid-gown',  cat: 'top', gender: 'girl', name: '美人魚禮服',   price: 1000, rarity: 'rare',   desc: '魚尾裙襬，像海的女兒。' },
    { id: 'g-top-star-queen',    cat: 'top', gender: 'girl', name: '星空女王禮服', price: 3000, rarity: 'legend', desc: '把整片星空穿在身上！' },
    /* ===== 女生 pants 褲子/下著 ===== */
    { id: 'g-pants-denim-shorts',cat: 'pants', gender: 'girl', name: '牛仔短褲',     price: 120,  rarity: 'common', desc: '活潑好動的牛仔短褲。' },
    { id: 'g-pants-pink-pants',  cat: 'pants', gender: 'girl', name: '粉紅長褲',     price: 160,  rarity: 'common', desc: '柔柔粉紅色長褲。' },
    { id: 'g-pants-plaid-skirt', cat: 'pants', gender: 'girl', name: '格紋裙',       price: 220,  rarity: 'common', desc: '學院風格紋百褶裙。' },
    { id: 'g-pants-rainbow-skirt',cat: 'pants', gender: 'girl', name: '彩虹裙',       price: 280,  rarity: 'common', desc: '七彩裙襬，轉起來像彩虹。' },
    { id: 'g-pants-ice-skirt',   cat: 'pants', gender: 'girl', name: '冰雪長裙',     price: 700,  rarity: 'rare',   desc: '冰藍色飄逸長裙。' },
    { id: 'g-pants-mermaid-tail',cat: 'pants', gender: 'girl', name: '美人魚尾裙',   price: 950,  rarity: 'rare',   desc: '閃亮魚鱗尾巴裙。' },
    { id: 'g-pants-star-tutu',   cat: 'pants', gender: 'girl', name: '星光蓬蓬裙',   price: 2300, rarity: 'legend', desc: '裙襬綴滿星星的夢幻蓬裙。' },
    /* ===== 女生 shoes 鞋子 ===== */
    { id: 'g-shoes-canvas',      cat: 'shoes', gender: 'girl', name: '粉紅帆布鞋',   price: 100,  rarity: 'common', desc: '輕便可愛的帆布鞋。' },
    { id: 'g-shoes-sandals',     cat: 'shoes', gender: 'girl', name: '夏日涼鞋',     price: 140,  rarity: 'common', desc: '涼快的小花涼鞋。' },
    { id: 'g-shoes-mary-jane',   cat: 'shoes', gender: 'girl', name: '小皮鞋',       price: 180,  rarity: 'common', desc: '亮亮的蝴蝶結小皮鞋。' },
    { id: 'g-shoes-ballet',      cat: 'shoes', gender: 'girl', name: '芭蕾舞鞋',     price: 220,  rarity: 'common', desc: '緞帶綁帶，踮起腳尖跳舞。' },
    { id: 'g-shoes-ice-boots',   cat: 'shoes', gender: 'girl', name: '冰雪靴',       price: 750,  rarity: 'rare',   desc: '毛茸茸的冰雪短靴。' },
    { id: 'g-shoes-crystal',     cat: 'shoes', gender: 'girl', name: '水晶鞋',       price: 900,  rarity: 'rare',   desc: '灰姑娘的水晶玻璃鞋。' },
    { id: 'g-shoes-star',        cat: 'shoes', gender: 'girl', name: '星空閃亮鞋',   price: 2400, rarity: 'legend', desc: '每一步都踩出星星。' },
    /* ===== 女生 hair 髮型 ===== */
    { id: 'g-hair-bow-band',     cat: 'hair', gender: 'girl', name: '蝴蝶結髮箍',   price: 150,  rarity: 'common', desc: '大大的粉紅蝴蝶結。' },
    { id: 'g-hair-bun',          cat: 'hair', gender: 'girl', name: '丸子頭',       price: 180,  rarity: 'common', desc: '頭頂一顆小丸子，俏皮可愛。' },
    { id: 'g-hair-twin-tails',   cat: 'hair', gender: 'girl', name: '雙馬尾',       price: 200,  rarity: 'common', desc: '兩邊馬尾甩呀甩。' },
    { id: 'g-hair-long-curls',   cat: 'hair', gender: 'girl', name: '長捲髮',       price: 280,  rarity: 'common', desc: '波浪長捲髮，公主氣質。' },
    { id: 'g-hair-ice-braid',    cat: 'hair', gender: 'girl', name: '冰雪編髮',     price: 800,  rarity: 'rare',   desc: '銀白編髮＋小皇冠。' },
    { id: 'g-hair-rainbow',      cat: 'hair', gender: 'girl', name: '彩虹長髮',     price: 950,  rarity: 'rare',   desc: '七彩漸層夢幻長髮。' },
    { id: 'g-hair-star-queen',   cat: 'hair', gender: 'girl', name: '星空女王長髮', price: 2700, rarity: 'legend', desc: '深藍星空長髮＋女王皇冠。' },
    /* ===== 女生 eyes 眼鏡 ===== */
    { id: 'g-eyes-round',        cat: 'eyes', gender: 'girl', name: '圓框眼鏡',     price: 120,  rarity: 'common', desc: '玫瑰金圓框，氣質加分。' },
    { id: 'g-eyes-heart',        cat: 'eyes', gender: 'girl', name: '愛心眼鏡',     price: 180,  rarity: 'common', desc: '愛心造型，甜甜的。' },
    { id: 'g-eyes-flower',       cat: 'eyes', gender: 'girl', name: '花朵眼鏡',     price: 240,  rarity: 'common', desc: '鏡框開滿小花。' },
    { id: 'g-eyes-butterfly',    cat: 'eyes', gender: 'girl', name: '蝴蝶眼鏡',     price: 300,  rarity: 'common', desc: '蝴蝶翅膀造型鏡框。' },
    { id: 'g-eyes-star-shades',  cat: 'eyes', gender: 'girl', name: '星星墨鏡',     price: 600,  rarity: 'rare',   desc: '閃亮星星太陽眼鏡。' },
    { id: 'g-eyes-gem',          cat: 'eyes', gender: 'girl', name: '寶石眼鏡',     price: 700,  rarity: 'rare',   desc: '鏡框鑲著閃亮寶石。' },
    { id: 'g-eyes-queen-diamond',cat: 'eyes', gender: 'girl', name: '女王鑽石眼鏡', price: 2600, rarity: 'legend', desc: '鑽石皇冠造型的女王眼鏡。' },
    /* ===== 女生 weapon 武器 ===== */
    { id: 'g-weapon-bubble-gun', cat: 'weapon', gender: 'girl', name: '泡泡槍',       price: 180,  rarity: 'common', desc: '打出滿天彩色泡泡。' },
    { id: 'g-weapon-heart-wand', cat: 'weapon', gender: 'girl', name: '愛心魔法棒',   price: 200,  rarity: 'common', desc: '揮出愛心魔法。' },
    { id: 'g-weapon-flower-staff',cat: 'weapon', gender: 'girl', name: '花朵權杖',    price: 280,  rarity: 'common', desc: '開滿花朵的魔法權杖。' },
    { id: 'g-weapon-bow',        cat: 'weapon', gender: 'girl', name: '精靈弓箭',     price: 300,  rarity: 'common', desc: '森林精靈的愛心弓。' },
    { id: 'g-weapon-rainbow-wand',cat: 'weapon', gender: 'girl', name: '彩虹魔法棒',  price: 850,  rarity: 'rare',   desc: '揮出七彩虹光。' },
    { id: 'g-weapon-ice-wand',   cat: 'weapon', gender: 'girl', name: '冰雪魔杖',     price: 900,  rarity: 'rare',   desc: '揮出雪花與冰晶。' },
    { id: 'g-weapon-queen-staff',cat: 'weapon', gender: 'girl', name: '星空女王權杖', price: 3000, rarity: 'legend', desc: '女王的星空權杖，星辰聽令！' }
  ];
  const BY_ID = {};
  CATALOG.forEach(it => { BY_ID[it.id] = it; });

  /* ---------- 玩家 ---------- */
  // 接受 Rewards 的玩家名（Ollie/珊珊/Vic），也容忍 id/level 別名；未知玩家當 Ollie（男生庫）
  function normPlayer(player) {
    const p = String(player == null ? '' : player).trim();
    if (p === '珊珊' || p === 'shan' || p === 'g12') return '珊珊';
    if (p === 'Vic' || p === 'vic' || p === 'g3') return 'Vic';
    return 'Ollie';
  }
  function genderFor(player) { return normPlayer(player) === '珊珊' ? 'girl' : 'boy'; }
  function catalogFor(player) {
    const g = genderFor(player);
    return CATALOG.filter(it => it.gender === g);
  }
  function itemById(id) { return BY_ID[id] || null; }
  // 預設造型免費、不需 owned：各類 null（渲染器依玩家畫招牌預設）
  function defaultEquipped(player) {
    normPlayer(player);
    return { top: null, pants: null, shoes: null, hair: null, eyes: null, weapon: null };
  }
  /* 清洗持久化資料：只留該玩家性別的合法 id、owned 去重上限 200、
     equipped 必須是 owned 內的合法 id（且分類相符），否則回預設 null。 */
  function normalizeOutfit(player, raw) {
    const g = genderFor(player);
    const owned = [];
    const seen = new Set();
    const rawOwned = raw && Array.isArray(raw.owned) ? raw.owned : [];
    for (const id of rawOwned) {
      const it = BY_ID[id];
      if (!it || it.gender !== g || seen.has(id)) continue;
      seen.add(id); owned.push(id);
      if (owned.length >= 200) break;
    }
    const equipped = defaultEquipped(player);
    const rawEq = raw && raw.equipped && typeof raw.equipped === 'object' ? raw.equipped : {};
    for (const cat of CAT_IDS) {
      const id = rawEq[cat];
      const it = typeof id === 'string' ? BY_ID[id] : null;
      if (it && it.cat === cat && it.gender === g && seen.has(id)) equipped[cat] = id;
    }
    return { owned, equipped };
  }

  /* ---------- 繪圖參數（內部）：style 決定版型、pal 配色、kind 決定武器姿勢/特效 ---------- */
  const ART = {
    'b-top-flame-tee':     { style: 'tee',    pal: { main: '#e2543e', dark: '#b23a28', light: '#f28a6d', accent: '#fde047', emblem: 'flame' } },
    'b-top-ocean-hoodie':  { style: 'hoodie', hood: false, pal: { main: '#3a8fb7', dark: '#27688a', light: '#7cc3de', accent: '#f8fafc', emblem: 'wave' } },
    'b-top-soccer-jersey': { style: 'jersey', pal: { main: '#2f9e5f', dark: '#1f7a45', light: '#ffffff', accent: '#fde047', emblem: 'ball' } },
    'b-top-dino-jacket':   { style: 'dino',   pal: { main: '#5da653', dark: '#3f7d38', light: '#f2e3a1', accent: '#f97316', emblem: 'none' } },
    'b-top-ninja-suit':    { style: 'ninja',  pal: { main: '#2b3040', dark: '#171b26', light: '#4a5268', accent: '#e2543e', emblem: 'none' } },
    'b-top-knight-armor':  { style: 'armor',  pal: { main: '#c7d2e0', dark: '#8fa3ba', light: '#eef4fb', accent: '#38bdf8', emblem: 'gem' } },
    'b-top-dragon-robe':   { style: 'robe',   pal: { main: '#7c2d3e', dark: '#571e2b', light: '#a84a5e', accent: '#fbbf24', emblem: 'dragon', cape: '#571e2b' } },
    'b-pants-denim':       { style: 'long',   pal: { main: '#3b5bdb', dark: '#2b439e', light: '#7d9bf0', accent: '#f59e0b' } },
    'b-pants-check-shorts':{ style: 'shorts', pal: { main: '#e8e3d8', dark: '#b8ab90', light: '#ffffff', accent: '#e2543e', check: true } },
    'b-pants-sport':       { style: 'jogger', pal: { main: '#374151', dark: '#232a36', light: '#5b6b82', accent: '#a3e635' } },
    'b-pants-cargo':       { style: 'cargo',  pal: { main: '#6b7c4f', dark: '#4c5a37', light: '#93a870', accent: '#3f4a2c' } },
    'b-pants-ninja':       { style: 'ninja',  pal: { main: '#2b3040', dark: '#171b26', light: '#4a5268', accent: '#e2543e' } },
    'b-pants-knight':      { style: 'armor',  pal: { main: '#c7d2e0', dark: '#8fa3ba', light: '#eef4fb', accent: '#38bdf8' } },
    'b-pants-dragon-gold': { style: 'long',   pal: { main: '#571e2b', dark: '#3d1420', light: '#7c2d3e', accent: '#fbbf24', trim: true } },
    'b-shoes-canvas':      { style: 'sneaker', pal: { main: '#f8fafc', dark: '#cbd5e1', accent: '#e2543e' } },
    'b-shoes-runner':      { style: 'sneaker', pal: { main: '#2563eb', dark: '#1d4ed8', accent: '#fde047' } },
    'b-shoes-skate':       { style: 'sneaker', pal: { main: '#1f2430', dark: '#11151f', accent: '#f97316' } },
    'b-shoes-hiking':      { style: 'boots',   detail: 'lace', pal: { main: '#8a5a33', dark: '#66401f', accent: '#d9a05b' } },
    'b-shoes-ninja-tabi':  { style: 'tabi',    pal: { main: '#2b3040', dark: '#171b26', accent: '#e2543e' } },
    'b-shoes-jet':         { style: 'jet',     pal: { main: '#e2543e', dark: '#b23a28', accent: '#fde047' } },
    'b-shoes-gold-boots':  { style: 'boots',   detail: 'gold', pal: { main: '#e8b84b', dark: '#b8862e', accent: '#fff3c4' } },
    'b-hair-spiky':        { style: 'spiky',  pal: { main: '#33302e', dark: '#1c1a19', light: '#6b6560' } },
    'b-hair-cap':          { style: 'cap',    pal: { main: '#2563eb', dark: '#1d4ed8', light: '#7d9bf0', accent: '#fde047', hair: '#4a3428' } },
    'b-hair-curly':        { style: 'curly',  pal: { main: '#5b3a24', dark: '#3d2716', light: '#8a5f3d' } },
    'b-hair-mohawk':       { style: 'mohawk', pal: { main: '#e2543e', dark: '#b23a28', light: '#f28a6d', hair: '#33302e' } },
    'b-hair-silver':       { style: 'sweep',  pal: { main: '#dbe4f0', dark: '#a8b8cc', light: '#ffffff' } },
    'b-hair-flame':        { style: 'flame',  pal: { main: '#f97316', dark: '#c2410c', light: '#fde047' } },
    'b-hair-super-gold':   { style: 'super',  pal: { main: '#fbbf24', dark: '#d97706', light: '#fde68a' } },
    'b-eyes-round':        { style: 'round',  pal: { main: '#374151', accent: '#7cc3de' } },
    'b-eyes-shades':       { style: 'shades', pal: { main: '#141922', accent: '#f97316' } },
    'b-eyes-goggles':      { style: 'goggles',pal: { main: '#8a5a33', accent: '#7cc3de' } },
    'b-eyes-star':         { style: 'star',   pal: { main: '#f59e0b', accent: '#fde047' } },
    'b-eyes-pirate':       { style: 'pirate', pal: { main: '#1f2430', accent: '#f8fafc' } },
    'b-eyes-tech-visor':   { style: 'visor',  pal: { main: '#1e293b', accent: '#22d3ee' } },
    'b-eyes-dragon-gold':  { style: 'dragon', pal: { main: '#d9a05b', accent: '#e2543e' } },
    'b-weapon-wood-sword': { kind: 'blade', style: 'wood',  pal: { main: '#c98d4e', dark: '#96682f', accent: '#7c4a1e' } },
    'b-weapon-bat':        { kind: 'bat',   style: 'bat',   pal: { main: '#e0aa6e', dark: '#b07f42', accent: '#e2543e' } },
    'b-weapon-water-gun':  { kind: 'gun',   style: 'water', pal: { main: '#38bdf8', dark: '#0284c7', accent: '#f97316' } },
    'b-weapon-bow':        { kind: 'bow',   style: 'hunter',pal: { main: '#8a5a33', dark: '#66401f', accent: '#e2543e' } },
    'b-weapon-laser-gun':  { kind: 'gun',   style: 'laser', pal: { main: '#334155', dark: '#1e293b', accent: '#22d3ee' } },
    'b-weapon-flame-sword':{ kind: 'blade', style: 'flame', pal: { main: '#f97316', dark: '#c2410c', accent: '#fde047' } },
    'b-weapon-holy-sword': { kind: 'blade', style: 'holy',  pal: { main: '#eef4fb', dark: '#a8c8f0', accent: '#fbbf24' } },

    'g-top-floral-blouse': { style: 'blouse', pal: { main: '#fdf6ec', dark: '#e8d5b8', light: '#ffffff', accent: '#fb7185', emblem: 'flower' } },
    'g-top-pink-dress':    { style: 'dress',  pal: { main: '#f7a8c4', dark: '#e57ba6', light: '#fde7f3', accent: '#ffffff', emblem: 'heart' } },
    'g-top-sailor':        { style: 'sailor', pal: { main: '#f8fafc', dark: '#2b439e', light: '#ffffff', accent: '#e2543e', emblem: 'none' } },
    'g-top-ballet-tutu':   { style: 'tutu',   pal: { main: '#f9c6dd', dark: '#ee93bb', light: '#fdeef6', accent: '#fbbf24', emblem: 'none' } },
    'g-top-ice-gown':      { style: 'gown',   pal: { main: '#a8d8f0', dark: '#6fb3dd', light: '#e8f6fd', accent: '#ffffff', emblem: 'snow' } },
    'g-top-mermaid-gown':  { style: 'mermaid',pal: { main: '#3ec6b8', dark: '#249e91', light: '#a7ece4', accent: '#f9a8d4', emblem: 'shell' } },
    'g-top-star-queen':    { style: 'gown',   pal: { main: '#3b3f7a', dark: '#262a57', light: '#6b70b8', accent: '#fde047', emblem: 'star', cape: '#262a57' } },
    'g-pants-denim-shorts':{ style: 'shorts', pal: { main: '#5b8fdd', dark: '#3a68bd', light: '#a8c8f0', accent: '#f9a8d4' } },
    'g-pants-pink-pants':  { style: 'long',   pal: { main: '#f7a8c4', dark: '#e57ba6', light: '#fcd3e4', accent: '#ffffff' } },
    'g-pants-plaid-skirt': { style: 'skirt',  pal: { main: '#b84a6e', dark: '#93385a', light: '#e88aa8', accent: '#fde7f3', plaid: true } },
    'g-pants-rainbow-skirt':{ style: 'skirt',  pal: { main: '#f9a8d4', dark: '#ee7fb0', light: '#fde7f3', accent: '#fde047', rainbow: true } },
    'g-pants-ice-skirt':   { style: 'longskirt', pal: { main: '#a8d8f0', dark: '#6fb3dd', light: '#e8f6fd', accent: '#ffffff' } },
    'g-pants-mermaid-tail':{ style: 'tail',   pal: { main: '#3ec6b8', dark: '#249e91', light: '#a7ece4', accent: '#f9a8d4' } },
    'g-pants-star-tutu':   { style: 'tutu',   pal: { main: '#4a4f96', dark: '#33376e', light: '#8b90d6', accent: '#fde047', stars: true } },
    'g-shoes-canvas':      { style: 'sneaker', pal: { main: '#f9c6dd', dark: '#ee93bb', accent: '#ffffff' } },
    'g-shoes-sandals':     { style: 'sandals', pal: { main: '#fbbf24', dark: '#d97706', accent: '#fb7185' } },
    'g-shoes-mary-jane':   { style: 'maryjane',pal: { main: '#3a2a3a', dark: '#241a26', accent: '#fb7185' } },
    'g-shoes-ballet':      { style: 'ballet',  pal: { main: '#f7a8c4', dark: '#e57ba6', accent: '#fde7f3' } },
    'g-shoes-ice-boots':   { style: 'boots',   detail: 'fur',  pal: { main: '#a8d8f0', dark: '#6fb3dd', accent: '#ffffff', fur: true } },
    'g-shoes-crystal':     { style: 'crystal', pal: { main: '#cdeffb', dark: '#8fc7e8', accent: '#ffffff' } },
    'g-shoes-star':        { style: 'crystal', pal: { main: '#3b3f7a', dark: '#262a57', accent: '#fde047' } },
    'g-hair-bow-band':     { style: 'bowband', pal: { main: '#3a2230', dark: '#241420', light: '#6b4459', accent: '#fb7185' } },
    'g-hair-bun':          { style: 'bun',     pal: { main: '#4a2c3a', dark: '#2c1a24', light: '#7a5468', accent: '#fbbf24' } },
    'g-hair-twin-tails':   { style: 'twin',    pal: { main: '#5b3a24', dark: '#3d2716', light: '#8a5f3d', accent: '#fb7185' } },
    'g-hair-long-curls':   { style: 'longcurl',pal: { main: '#6b4226', dark: '#4a2c17', light: '#9c6b40', accent: '#f9a8d4' } },
    'g-hair-ice-braid':    { style: 'braid',   pal: { main: '#e8f0f8', dark: '#b8ccdf', light: '#ffffff', accent: '#8fc7e8' } },
    'g-hair-rainbow':      { style: 'rainbow', pal: { main: '#b48fd6', dark: '#8b6bb8', light: '#e3d3f5', accent: '#f9a8d4' } },
    'g-hair-star-queen':   { style: 'queen',   pal: { main: '#2c2f5e', dark: '#1a1c3d', light: '#5a5fa8', accent: '#fde047' } },
    'g-eyes-round':        { style: 'round',   pal: { main: '#c98a7d', accent: '#fde7f3' } },
    'g-eyes-heart':        { style: 'heart',   pal: { main: '#fb7185', accent: '#fda4af' } },
    'g-eyes-flower':       { style: 'flower',  pal: { main: '#ee7fb0', accent: '#fde047' } },
    'g-eyes-butterfly':    { style: 'butterfly',pal: { main: '#8b6bb8', accent: '#f9a8d4' } },
    'g-eyes-star-shades':  { style: 'starshades',pal: { main: '#f59e0b', accent: '#fde047' } },
    'g-eyes-gem':          { style: 'gem',     pal: { main: '#d9a05b', accent: '#38bdf8' } },
    'g-eyes-queen-diamond':{ style: 'queen',   pal: { main: '#d9a05b', accent: '#a5f3fc' } },
    'g-weapon-bubble-gun': { kind: 'gun',  style: 'bubble', pal: { main: '#f9a8d4', dark: '#ee7fb0', accent: '#7cc3de' } },
    'g-weapon-heart-wand': { kind: 'wand', style: 'heart',  pal: { main: '#fb7185', dark: '#e11d48', accent: '#fde047' } },
    'g-weapon-flower-staff':{ kind: 'wand', style: 'flower', pal: { main: '#ee7fb0', dark: '#c94f86', accent: '#fde047' } },
    'g-weapon-bow':        { kind: 'bow',  style: 'elf',    pal: { main: '#7a9a4e', dark: '#57702f', accent: '#fb7185' } },
    'g-weapon-rainbow-wand':{ kind: 'wand', style: 'rainbow',pal: { main: '#b48fd6', dark: '#8b6bb8', accent: '#fde047' } },
    'g-weapon-ice-wand':   { kind: 'wand', style: 'ice',    pal: { main: '#7cc3de', dark: '#3a8fb7', accent: '#ffffff' } },
    'g-weapon-queen-staff':{ kind: 'wand', style: 'queen',  pal: { main: '#3b3f7a', dark: '#262a57', accent: '#fde047' } }
  };
  const DRESS_STYLES = { dress: 1, tutu: 1, gown: 1, mermaid: 1 };

  /* ---------- 玩家招牌預設（equipped null 時） ---------- */
  const PLAYERS = {
    'Ollie': {
      skin: ['#ffe3c2', '#f2b98a'], blush: '#fb7185', lash: false, stance: 'normal',
      top:    { style: 'tee',    pal: { main: '#f27bb0', dark: '#d95d94', light: '#f9b8d2', accent: '#fde047', emblem: 'star' } },
      pants:  { style: 'long',   pal: { main: '#1f2430', dark: '#11151f', light: '#3a4356', accent: '#fbbf24', belt: true } },
      shoes:  { style: 'sneaker',pal: { main: '#f8fafc', dark: '#cbd5e1', accent: '#f27bb0' } },
      hair:   { style: 'fringe', pal: { main: '#4a3428', dark: '#33231c', light: '#7a5a44' } },
      weapon: { kind: 'gun', style: 'ak', pal: { main: '#252b38', dark: '#161c28', accent: '#f97316' } }
    },
    '珊珊': {
      skin: ['#ffe9d2', '#f4c49b'], blush: '#fb7185', lash: true, stance: 'normal',
      top:    { style: 'gown',   pal: { main: '#f59ac2', dark: '#d96aa5', light: '#fdeef6', accent: '#fde047', emblem: 'gem', princess: true } },
      pants:  { style: 'leggings', pal: { main: '#fde7f3', dark: '#f7c6dd', light: '#ffffff', accent: '#ee7fb0' } },
      shoes:  { style: 'maryjane', pal: { main: '#d96aa5', dark: '#b84a82', accent: '#fde047' } },
      hair:   { style: 'princess', pal: { main: '#3a2230', dark: '#1d1420', light: '#6b4459', accent: '#fbbf24' } },
      weapon: { kind: 'wand', style: 'star', pal: { main: '#fde047', dark: '#d97706', accent: '#fb7185' } }
    },
    'Vic': {
      skin: ['#ffe0ba', '#eda873'], blush: '#fb923c', lash: false, stance: 'vic',
      top:    { style: 'hoodie', pal: { main: '#3a68bd', dark: '#274a86', light: '#7db8e8', accent: '#f97316', emblem: 'gem' } },
      pants:  { style: 'long',   pal: { main: '#7a828f', dark: '#565e6b', light: '#a8b0bc', accent: '#f97316' } },
      shoes:  { style: 'sneaker',pal: { main: '#141922', dark: '#0b0f16', accent: '#f97316' } },
      hair:   { style: 'fringe', pal: { main: '#2e3442', dark: '#191d26', light: '#5a657d' } },
      weapon: { kind: 'blade', style: 'energy', pal: { main: '#6ee7ff', dark: '#38bdf8', accent: '#f5821f' } }
    }
  };

  const INK = 'stroke="rgba(64,50,74,.52)" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';
  const spark = (x, y, r, c, cls) =>
    `<polygon class="hero-spark ${cls || 'hs1'}" points="${x},${y - r} ${x + r * 0.28},${y - r * 0.28} ${x + r},${y} ${x + r * 0.28},${y + r * 0.28} ${x},${y + r} ${x - r * 0.28},${y + r * 0.28} ${x - r},${y} ${x - r * 0.28},${y - r * 0.28}" fill="${c}" stroke="rgba(90,70,90,.35)" stroke-width="1.2" stroke-linejoin="round"/>`;
  const starPts = (cx, cy, r) => {
    const p = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r;
      p.push(`${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`);
    }
    return p.join(' ');
  };
  const heartPath = (cx, cy, s) =>
    `M${cx},${cy + s * 0.85} Q${cx - s * 1.25},${cy - s * 0.1} ${cx - s * 0.62},${cy - s * 0.72} Q${cx - s * 0.2},${cy - s * 1.05} ${cx},${cy - s * 0.45} Q${cx + s * 0.2},${cy - s * 1.05} ${cx + s * 0.62},${cy - s * 0.72} Q${cx + s * 1.25},${cy - s * 0.1} ${cx},${cy + s * 0.85}Z`;

  /* 姿勢：武器種類決定手臂。hand 座標同時是武器握點。 */
  function poseFor(kind, player) {
    const vicUp = player === 'Vic';
    if (kind === 'gun') return {
      name: 'gun',
      armL: [[74, 96], [60, 126], [90, 136]], armR: [[126, 96], [142, 120], [124, 128]]
    };
    if (kind === 'bow') return {
      name: 'hold',
      armL: vicUp ? [[74, 96], [48, 78], [36, 54]] : [[74, 96], [58, 124], [56, 148]],
      armR: [[126, 96], [144, 108], [146, 130]]
    };
    return { /* blade / wand / bat：右手高舉 */
      name: 'raise',
      armL: vicUp ? [[74, 96], [48, 78], [36, 54]] : [[74, 96], [58, 124], [56, 148]],
      armR: [[126, 96], [148, 106], [152, 84]]
    };
  }
  const armPath = arm => `M${arm[0][0]},${arm[0][1]} Q${arm[1][0]},${arm[1][1]} ${arm[2][0]},${arm[2][1]}`;
  /* 袖子：肩→手肘→往手腕 55%（短袖更短、泡泡袖用圓） */
  function sleeve(arm, pal, kind) {
    const [s, e, h] = arm;
    if (kind === 'puff') return `<circle cx="${s[0] + (s[0] < 100 ? -4 : 4)}" cy="${s[1] + 2}" r="15" fill="${pal.main}" ${INK}/>`;
    const t = kind === 'short' ? 0.15 : 0.55;
    const mx = e[0] + (h[0] - e[0]) * t, my = e[1] + (h[1] - e[1]) * t;
    const w = kind === 'short' ? 21 : 19;
    return `<path d="M${s[0]},${s[1]} Q${e[0]},${e[1]} ${mx.toFixed(1)},${my.toFixed(1)}" fill="none" stroke="rgba(64,50,74,.45)" stroke-width="${w + 3.4}" stroke-linecap="round"/>
      <path d="M${s[0]},${s[1]} Q${e[0]},${e[1]} ${mx.toFixed(1)},${my.toFixed(1)}" fill="none" stroke="${pal.main}" stroke-width="${w}" stroke-linecap="round"/>`;
  }
  function emblem(kind, pal, cx, cy) {
    cx = cx || 100; cy = cy || 116;
    switch (kind) {
      case 'star': return `<polygon points="${starPts(cx, cy, 12)}" fill="${pal.accent}" ${INK}/>`;
      case 'flame': return `<path d="M${cx},${cy - 16} Q${cx + 12},${cy - 2} ${cx + 7},${cy + 9} Q${cx + 3},${cy + 15} ${cx},${cy + 15} Q${cx - 3},${cy + 15} ${cx - 7},${cy + 9} Q${cx - 12},${cy - 2} ${cx - 4},${cy - 9} Q${cx - 2},${cy - 3} ${cx + 2},${cy - 6} Q${cx + 1},${cy - 12} ${cx},${cy - 16}Z" fill="#f97316" ${INK}/><path d="M${cx},${cy - 4} Q${cx + 6},${cy + 4} ${cx},${cy + 12} Q${cx - 6},${cy + 4} ${cx},${cy - 4}Z" fill="#fde047"/>`;
      case 'wave': return `<path d="M${cx - 16},${cy + 4} Q${cx - 8},${cy - 6} ${cx},${cy + 4} Q${cx + 8},${cy + 14} ${cx + 16},${cy + 4} L${cx + 16},${cy + 12} Q${cx + 8},${cy + 20} ${cx},${cy + 12} Q${cx - 8},${cy + 4} ${cx - 16},${cy + 12}Z" fill="${pal.light}" opacity=".85"/>`;
      case 'ball': return `<circle cx="${cx}" cy="${cy}" r="12" fill="#fff" ${INK}/><polygon points="${starPts(cx, cy, 6)}" fill="#1f2430"/><path d="M${cx - 12},${cy} h6 M${cx + 6},${cy} h6 M${cx},${cy - 12} v6 M${cx},${cy + 6} v6" stroke="#1f2430" stroke-width="2.2"/>`;
      case 'gem': return `<polygon points="${cx},${cy - 12} ${cx + 9},${cy} ${cx},${cy + 12} ${cx - 9},${cy}" fill="${pal.accent}" ${INK}/><polygon points="${cx},${cy - 6} ${cx + 4.5},${cy} ${cx},${cy + 6} ${cx - 4.5},${cy}" fill="#e0f2fe"/>`;
      case 'dragon': return `<circle cx="${cx}" cy="${cy}" r="15" fill="none" stroke="${pal.accent}" stroke-width="3.4"/><path d="M${cx - 9},${cy + 8} Q${cx - 12},${cy - 8} ${cx},${cy - 9} Q${cx + 12},${cy - 8} ${cx + 8},${cy + 2} Q${cx + 4},${cy + 9} ${cx - 3},${cy + 6}" fill="none" stroke="${pal.accent}" stroke-width="3.6" stroke-linecap="round"/><circle cx="${cx + 5}" cy="${cy - 6}" r="2.6" fill="${pal.accent}"/>`;
      case 'heart': return `<path d="${heartPath(cx, cy, 11)}" fill="${pal.accent}" ${INK}/>`;
      case 'flower': return [0, 72, 144, 216, 288].map(a => {
        const r = a * Math.PI / 180;
        return `<circle cx="${(cx + 8 * Math.cos(r)).toFixed(1)}" cy="${(cy + 8 * Math.sin(r)).toFixed(1)}" r="6" fill="${pal.accent}" ${INK}/>`;
      }).join('') + `<circle cx="${cx}" cy="${cy}" r="5" fill="#fde047" ${INK}/>`;
      case 'snow': return `<path d="M${cx},${cy - 13} v26 M${cx - 11},${cy - 6.5} l22,13 M${cx + 11},${cy - 6.5} l-22,13" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="3.4" fill="#fff"/>`;
      case 'shell': return `<path d="M${cx - 12},${cy + 9} Q${cx - 13},${cy - 10} ${cx},${cy - 12} Q${cx + 13},${cy - 10} ${cx + 12},${cy + 9} Q${cx},${cy + 14} ${cx - 12},${cy + 9}Z" fill="${pal.accent}" ${INK}/><path d="M${cx},${cy - 11} v20 M${cx - 8},${cy - 7} l4,16 M${cx + 8},${cy - 7} l-4,16" stroke="rgba(160,70,110,.5)" stroke-width="2.4"/>`;
      default: return '';
    }
  }

  /* ---------- 圖層 1：身體底（圓臉＋手臂＋腿＋Vic 蛇板常駐） ---------- */
  function legPaths(stance) {
    return stance === 'vic'
      ? { l: 'M82,146 L58,204 L78,210 L96,156Z', r: 'M104,156 L122,210 L142,204 L118,146Z', feet: [[64, 206], [136, 206]] }
      : { l: 'M78,146 L73,212 L93,212 L97,154Z', r: 'M103,154 L107,212 L127,212 L122,146Z', feet: [[82, 214], [118, 214]] };
  }
  function snakeBoard(animated) {
    const wheel = (cx, cls) => `<g class="${animated ? 'act act-vic-wheel ' + cls : ''}"><circle cx="${cx}" cy="229" r="7.5" fill="#f97316" ${INK}/><path d="M${cx},222 v14 M${cx - 7},229 h14" stroke="#7c2d12" stroke-width="2.4" stroke-linecap="round"/><circle cx="${cx}" cy="229" r="2.8" fill="#141922"/></g>`;
    return `
    ${animated ? '<path class="act act-vic-speed" d="M8,104 h36 M4,128 h44 M12,152 h32" stroke="#fb923c" stroke-width="5.5" stroke-linecap="round" opacity=".85" fill="none"/>' : ''}
    <g class="${animated ? 'act act-vic-board' : ''}">
      <rect x="80" y="216" width="44" height="8" rx="4" fill="#141922" ${INK}/>
      <path d="M80,220 h44" stroke="#f97316" stroke-width="3.4"/>
      <g transform="rotate(-5 52 216)"><path d="M20,209 Q17,222 38,224 L72,224 Q82,224 80,214 Q78,206 62,206 L38,206 Q23,206 20,209Z" fill="#141922" ${INK}/><path d="M28,213 Q50,208 74,213" fill="none" stroke="#f97316" stroke-width="5" stroke-linecap="round"/><circle cx="52" cy="215" r="4.6" fill="#f97316"/></g>
      <g transform="rotate(5 152 216)"><path d="M122,206 L166,206 Q180,206 180,215 Q180,224 166,224 L126,224 Q116,224 118,214 Q119,207 122,206Z" fill="#141922" ${INK}/><path d="M128,213 Q152,208 174,213" fill="none" stroke="#f97316" stroke-width="5" stroke-linecap="round"/><circle cx="152" cy="215" r="4.6" fill="#f97316"/></g>
      ${wheel(42, 'act-wheel-front')}${wheel(162, 'act-wheel-back')}
    </g>`;
  }
  function bodyBase(P, pose, uid, animated) {
    const legs = legPaths(P.stance);
    const skin = `url(#ofSkin${uid})`;
    return `
    <path d="${legs.l}" fill="${skin}" ${INK}/>
    <path d="${legs.r}" fill="${skin}" ${INK}/>
    <path d="${armPath(pose.armL)}" fill="none" stroke="${P.skin[1]}" stroke-width="14.5" stroke-linecap="round"/>
    <path d="${armPath(pose.armR)}" fill="none" stroke="${P.skin[1]}" stroke-width="14.5" stroke-linecap="round"/>
    <circle cx="${pose.armL[2][0]}" cy="${pose.armL[2][1]}" r="8.5" fill="${P.skin[1]}" ${INK}/>
    <circle cx="${pose.armR[2][0]}" cy="${pose.armR[2][1]}" r="8.5" fill="${P.skin[1]}" ${INK}/>
    <path d="M93,74 h14 l-2,14 h-10Z" fill="${P.skin[1]}"/>
    <circle cx="75" cy="56" r="6" fill="${skin}"/>
    <circle cx="125" cy="56" r="6" fill="${skin}"/>
    <path d="M76,38 Q72,60 82,72 Q91,81 100,81 Q109,81 118,72 Q128,60 124,38 Q114,26 100,26 Q86,26 76,38Z" fill="${skin}"/>
    <path d="M111,33 Q127,50 120,68 Q114,77 105,79 Q116,61 111,33Z" fill="rgba(190,110,70,.13)"/>
    <ellipse cx="84" cy="64" rx="6" ry="3.4" fill="${P.blush}" opacity=".5"/>
    <ellipse cx="116" cy="64" rx="6" ry="3.4" fill="${P.blush}" opacity=".5"/>
    <path d="M84,50 Q89,47 94,49 M106,49 Q111,47 116,50" fill="none" stroke="#3a2a30" stroke-width="2.6" stroke-linecap="round"/>
    <ellipse cx="89" cy="56" rx="3.6" ry="4.8" fill="#241a2e"/><ellipse cx="111" cy="56" rx="3.6" ry="4.8" fill="#241a2e"/>
    <circle cx="87.8" cy="54" r="1.4" fill="#fff"/><circle cx="109.8" cy="54" r="1.4" fill="#fff"/>
    ${P.lash ? '<path d="M83,52 l-4,-3 M117,52 l4,-3" stroke="#2a1626" stroke-width="2.4" stroke-linecap="round"/>' : ''}
    <path d="M93,68 Q100,73.5 108,67" fill="none" stroke="#9a4a35" stroke-width="3" stroke-linecap="round"/>`;
  }

  /* ---------- 圖層 2：褲子/下著（裙裝上衣時改內搭褲） ---------- */
  function pantsLayer(art, stance) {
    const { style, pal } = art;
    const vic = stance === 'vic';
    const legL = vic ? 'M80,146 L56,204 L77,211 L95,156Z' : 'M76,146 L71,214 L93,214 L97,154Z';
    const legR = vic ? 'M105,156 L123,211 L144,204 L120,146Z' : 'M103,154 L107,214 L129,214 L124,146Z';
    const waist = `<rect x="73" y="143" width="54" height="13" rx="5" fill="${pal.dark}" ${INK}/>`;
    if (style === 'leggings') {
      return `<path d="${legL}" fill="${pal.main}" ${INK}/><path d="${legR}" fill="${pal.main}" ${INK}/>
        <path d="M71,206 h22 M107,206 h22" stroke="${pal.accent}" stroke-width="4" stroke-linecap="round"/>`;
    }
    if (style === 'skirt' || style === 'tutu') {
      const hem = style === 'tutu' ? 192 : 198;
      const bands = pal.rainbow
        ? ['#f87171', '#fb923c', '#fde047', '#4ade80', '#38bdf8', '#b48fd6'].map((c, i) =>
            `<path d="M${62 + i * 2},${hem - 34 + i * 6} Q100,${hem - 20 + i * 6} ${138 - i * 2},${hem - 34 + i * 6} L${140 - i * 2},${hem - 26 + i * 6} Q100,${hem - 12 + i * 6} ${60 + i * 2},${hem - 26 + i * 6}Z" fill="${c}" opacity=".9"/>`).join('')
        : '';
      const plaid = pal.plaid
        ? `<path d="M78,152 L70,194 M92,154 L88,198 M108,154 L112,198 M122,152 L130,194 M64,172 Q100,182 136,172 M60,188 Q100,198 140,188" fill="none" stroke="${pal.accent}" stroke-width="2.6" opacity=".65"/>` : '';
      const stars = pal.stars
        ? [[76, 172], [100, 182], [124, 172], [88, 188], [114, 188]].map(([x, y]) =>
            `<polygon points="${starPts(x, y, 5)}" fill="${pal.accent}"/>`).join('') : '';
      return `<path d="M78,144 Q100,136 122,144 L142,${hem} Q100,${hem + 12} 58,${hem}Z" fill="${pal.main}" ${INK}/>
        ${bands}${plaid}${stars}
        <path d="M62,${hem - 2} Q72,${hem - 10} 82,${hem - 2} Q92,${hem - 10} 102,${hem - 2} Q112,${hem - 10} 122,${hem - 2} Q132,${hem - 10} 140,${hem - 2} Q136,${hem + 8} 100,${hem + 8} Q64,${hem + 8} 62,${hem - 2}Z" fill="${pal.light}" ${INK}/>
        ${waist}`;
    }
    if (style === 'longskirt') {
      return `<path d="M78,144 Q100,136 122,144 L140,220 Q100,232 60,220Z" fill="${pal.main}" ${INK}/>
        <path d="M86,152 Q80,186 76,218 M100,154 V224 M114,152 Q120,186 124,218" fill="none" stroke="${pal.dark}" stroke-width="3" opacity=".55" stroke-linecap="round"/>
        ${[[80, 190], [100, 202], [120, 190]].map(([x, y]) => `<polygon points="${starPts(x, y, 4.5)}" fill="#fff" opacity=".9"/>`).join('')}
        ${waist}`;
    }
    if (style === 'tail') {
      return `<path d="M78,144 Q100,136 122,144 Q128,186 116,208 L142,226 Q118,232 100,218 Q82,232 58,226 L84,208 Q72,186 78,144Z" fill="${pal.main}" ${INK}/>
        <path d="M84,162 q8,8 16,0 q8,8 16,0 M84,180 q8,8 16,0 q8,8 16,0 M88,198 q6,7 12,0 q6,7 12,0" fill="none" stroke="${pal.light}" stroke-width="3" opacity=".8" stroke-linecap="round"/>
        ${waist}`;
    }
    if (style === 'shorts') {
      const sL = vic ? 'M80,146 L66,186 L88,192 L95,156Z' : 'M76,146 L73,184 L95,184 L97,154Z';
      const sR = vic ? 'M105,156 L112,192 L134,186 L120,146Z' : 'M103,154 L105,184 L127,184 L124,146Z';
      const check = pal.check
        ? `<path d="M80,150 v32 M90,150 v32 M110,150 v32 M120,150 v32 M74,162 h52 M74,174 h52" stroke="${pal.accent}" stroke-width="2.4" opacity=".55"/>` : '';
      return `<path d="${sL}" fill="${pal.main}" ${INK}/><path d="${sR}" fill="${pal.main}" ${INK}/>${check}
        <path d="${vic ? 'M66,186 L88,192 M112,192 L134,186' : 'M73,184 h22 M105,184 h22'}" stroke="${pal.dark}" stroke-width="5" stroke-linecap="round"/>
        ${waist}`;
    }
    /* long / jogger / cargo / ninja / armor */
    let extra = '';
    if (style === 'jogger') extra = `<path d="${vic ? 'M58,196 L76,202 M124,202 L142,196' : 'M72,204 h20 M108,204 h20'}" stroke="${pal.accent}" stroke-width="6" stroke-linecap="round"/>
      <path d="M78,156 L74,200 M122,156 L126,200" stroke="${pal.accent}" stroke-width="3.4" opacity=".8" stroke-linecap="round"/>`;
    if (style === 'cargo') extra = `<rect x="70" y="172" width="17" height="15" rx="3" fill="${pal.dark}" ${INK}/><rect x="113" y="172" width="17" height="15" rx="3" fill="${pal.dark}" ${INK}/>
      <path d="M84,162 q6,10 2,20 M116,162 q-6,10 -2,20" fill="none" stroke="${pal.light}" stroke-width="3.4" opacity=".7"/>`;
    if (style === 'ninja') extra = `<path d="M74,196 l18,-8 M74,206 l18,-8 M108,188 l18,8 M108,198 l18,8" stroke="${pal.accent}" stroke-width="3.6" stroke-linecap="round"/>`;
    if (style === 'armor') extra = `<path d="M74,176 h22 M104,176 h22 M75,196 h20 M105,196 h20" stroke="${pal.dark}" stroke-width="3.4" stroke-linecap="round"/>
      <circle cx="85" cy="186" r="6" fill="${pal.light}" ${INK}/><circle cx="115" cy="186" r="6" fill="${pal.light}" ${INK}/>`;
    if (pal.trim) extra = `<path d="M78,158 L74,210 M122,158 L126,210" stroke="${pal.accent}" stroke-width="3.6" stroke-linecap="round"/>
      <polygon points="${starPts(85, 182, 6)}" fill="${pal.accent}"/><polygon points="${starPts(115, 182, 6)}" fill="${pal.accent}"/>`;
    if (pal.belt) extra = `<rect x="74" y="144" width="52" height="10" rx="4" fill="#3f2a18" ${INK}/><rect x="93" y="145.5" width="14" height="7" rx="2" fill="#fbbf24" ${INK}/>`;
    return `<path d="${legL}" fill="${pal.main}" ${INK}/><path d="${legR}" fill="${pal.dark}" ${INK}/>
      <path d="M80,162 L76,206 M116,162 L122,206" stroke="rgba(255,255,255,.20)" stroke-width="3.4" stroke-linecap="round"/>
      ${extra}${pal.belt ? '' : waist}`;
  }

  /* ---------- 圖層 3：衣服（含裙裝） ---------- */
  function topLayer(art, pose, animated, isGirl) {
    const { style, pal } = art;
    const torso = 'M72,88 Q100,78 128,88 L124,154 Q100,162 76,154Z';
    const shade = `<path d="M104,82 L124,154 Q112,159 100,160 L96,86Z" fill="rgba(40,30,70,.14)"/>`;
    const shine = `<path d="M78,94 Q84,122 80,148" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="4" stroke-linecap="round"/>`;
    const cape = pal.cape
      ? `<path d="M72,90 Q54,130 56,202 L74,196 Q70,140 78,100Z" fill="${pal.cape}" ${INK}/>
         <path d="M128,90 Q146,130 144,202 L126,196 Q130,140 122,100Z" fill="${pal.cape}" ${INK}/>` : '';

    if (DRESS_STYLES[style]) {
      const skirtCls = animated ? ' class="act act-shan-skirt"' : '';
      let skirt = '';
      if (style === 'tutu') {
        skirt = `<g${skirtCls}>
          <path d="M82,118 Q44,140 38,182 Q100,198 162,182 Q156,140 118,118 Q100,128 82,118Z" fill="${pal.main}" ${INK}/>
          <path d="M52,162 Q100,178 148,162 Q154,178 156,186 Q100,200 44,186 Q46,174 52,162Z" fill="${pal.light}" opacity=".75"/>
          <path d="M70,132 Q62,156 58,180 M100,136 V188 M130,132 Q138,156 142,180" fill="none" stroke="${pal.dark}" stroke-width="3" opacity=".5" stroke-linecap="round"/></g>`;
      } else if (style === 'mermaid') {
        skirt = `<g${skirtCls}>
          <path d="M82,118 Q78,168 88,200 L58,224 Q84,232 100,218 Q116,232 142,224 L112,200 Q122,168 118,118 Q100,128 82,118Z" fill="${pal.main}" ${INK}/>
          <path d="M84,140 q8,8 16,0 q8,8 16,0 M84,160 q8,8 16,0 q8,8 16,0 M86,180 q7,7 14,0 q7,7 14,0" fill="none" stroke="${pal.light}" stroke-width="3.2" opacity=".85" stroke-linecap="round"/></g>`;
      } else { /* dress / gown：長裙襬 */
        const dots = pal.princess || style === 'gown'
          ? [[70, 186], [100, 198], [130, 186], [84, 212], [116, 212]].map(([x, y], i) =>
              `<circle cx="${x}" cy="${y}" r="${i % 2 ? 3.4 : 2.8}" fill="${i % 2 ? '#fde047' : '#fff'}"/>`).join('')
          : '';
        const snow = pal.emblem === 'snow'
          ? [[72, 180], [128, 180], [100, 206]].map(([x, y]) =>
              `<path d="M${x},${y - 7} v14 M${x - 6},${y - 3.5} l12,7 M${x + 6},${y - 3.5} l-12,7" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>`).join('')
          : '';
        const stars = pal.emblem === 'star'
          ? [[68, 178], [92, 196], [118, 182], [136, 202], [80, 212]].map(([x, y]) =>
              `<polygon points="${starPts(x, y, 5)}" fill="#fde047"/>`).join('')
          : '';
        skirt = `<g${skirtCls}>
          <path d="M82,116 Q46,156 38,220 Q100,234 162,220 Q154,156 118,116 Q100,126 82,116Z" fill="${pal.main}" ${INK}/>
          <path d="M104,120 Q140,160 152,216 Q126,228 100,224 Q112,168 104,120Z" fill="rgba(120,50,90,.14)"/>
          <path d="M62,166 Q100,184 138,166 Q150,194 154,214 Q100,230 46,214 Q50,194 62,166Z" fill="${pal.light}" opacity=".5"/>
          <path d="M84,126 Q74,174 66,218 M100,130 V224 M116,126 Q126,174 134,218" fill="none" stroke="${pal.dark}" stroke-width="3" opacity=".45" stroke-linecap="round"/>
          <path d="M48,216 Q64,206 78,216 Q92,206 106,216 Q122,206 136,216 Q148,208 156,216 Q150,230 100,230 Q50,230 44,216Z" fill="#fff5fa" ${INK}/>
          ${dots}${snow}${stars}</g>`;
      }
      return `${cape}${skirt}
        <path d="M78,88 Q100,80 122,88 L118,122 Q100,130 82,122Z" fill="${pal.dark}" ${INK}/>
        <path d="M82,88 Q100,100 118,88 L116,100 Q100,110 84,100Z" fill="${pal.light}"/>
        <path d="M86,114 Q100,106 114,114 L112,126 Q100,120 88,126Z" fill="${pal.accent === '#ffffff' ? pal.dark : pal.accent}" ${INK}/>
        ${emblem(pal.emblem === 'snow' || pal.emblem === 'star' ? 'gem' : pal.emblem, pal, 100, 102)}
        ${sleeve(pose.armL, pal, 'puff')}${sleeve(pose.armR, pal, 'puff')}`;
    }

    let behind = cape, front = '', sleeveKind = 'long';
    if (style === 'hoodie') {
      /* hood:false（v198 海洋上衣）＝無帽版：不畫頭後帽兜、不畫抽繩，圓領在下巴下方不遮臉。
         有帽版（Vic 預設）領口同步下移，避免蓋住下巴／嘴巴。 */
      const hasHood = art.hood !== false;
      if (hasHood) behind += `<path d="M70,98 Q64,72 86,66 L114,66 Q136,72 130,98 L118,90 Q100,82 82,90Z" fill="${pal.dark}" ${INK}/>`;
      front = `<path d="M84,86 Q100,97 116,86 L112,80 Q100,88 88,80Z" fill="${pal.dark}" ${INK}/>
        ${hasHood ? `<path d="M91,93 v14 M109,93 v14" stroke="#f8fafc" stroke-width="3.6" stroke-linecap="round"/>
        <circle cx="91" cy="109" r="3.2" fill="${pal.accent}" ${INK}/><circle cx="109" cy="109" r="3.2" fill="${pal.accent}" ${INK}/>` : ''}
        <path d="M80,128 h40 l-6,22 H86Z" fill="${pal.dark}" ${INK}/>
        <path d="M80,128 l8,8 M120,128 l-8,8" stroke="rgba(20,30,60,.5)" stroke-width="3" stroke-linecap="round"/>
        ${emblem(pal.emblem, pal, 100, 114)}`;
    } else if (style === 'tee' || style === 'jersey') {
      sleeveKind = 'short';
      front = `<path d="M84,86 Q100,97 116,86 L112,80 Q100,88 88,80Z" fill="${pal.light}" ${INK}/>
        ${style === 'jersey' ? `<path d="M74,104 h52 M75,140 h50" stroke="${pal.light}" stroke-width="6" opacity=".9"/>` : ''}
        ${emblem(pal.emblem, pal, 100, 118)}`;
    } else if (style === 'dino') {
      /* v198 無帽版：拿掉帽兜與頭頂背鰭（會遮眼睛），背鰭改從背後兩側露出（肩膀以下不遮臉） */
      behind += `<polygon points="76,96 58,108 76,116" fill="${pal.accent}" ${INK}/><polygon points="74,122 55,135 74,143" fill="${pal.accent}" ${INK}/>
        <polygon points="124,96 142,108 124,116" fill="${pal.accent}" ${INK}/><polygon points="126,122 145,135 126,143" fill="${pal.accent}" ${INK}/>`;
      front = `<path d="M86,92 Q100,86 114,92 L112,150 Q100,156 88,150Z" fill="${pal.light}" ${INK}/>
        <path d="M88,108 h24 M88,124 h24 M89,140 h22" stroke="${pal.dark}" stroke-width="3" opacity=".55" stroke-linecap="round"/>
        <path d="M100,86 v66" stroke="${pal.dark}" stroke-width="3.4" stroke-dasharray="5 4"/>`;
    } else if (style === 'ninja') {
      front = `<path d="M74,92 L126,140 M126,92 L74,140" stroke="${pal.light}" stroke-width="7" opacity=".55"/>
        <rect x="75" y="138" width="50" height="12" rx="5" fill="${pal.accent}" ${INK}/>
        <circle cx="100" cy="144" r="5" fill="#fde047" ${INK}/>
        <path d="M86,84 Q100,93 114,84 L112,94 Q100,101 88,94Z" fill="${pal.dark}" ${INK}/>`;
    } else if (style === 'armor') {
      front = `<path d="M78,92 Q100,84 122,92 L120,118 Q100,126 80,118Z" fill="${pal.light}" ${INK}/>
        <path d="M100,88 v62 M80,126 h40" stroke="${pal.dark}" stroke-width="3.4" stroke-linecap="round"/>
        <rect x="75" y="140" width="50" height="11" rx="4" fill="#5b4632" ${INK}/>
        <rect x="93" y="141.5" width="14" height="8" rx="2" fill="#fbbf24" ${INK}/>
        ${emblem('gem', pal, 100, 106)}
        <circle cx="70" cy="92" r="14" fill="${pal.main}" ${INK}/><circle cx="130" cy="92" r="14" fill="${pal.main}" ${INK}/>
        <path d="M60,88 Q70,80 80,88 M120,88 Q130,80 140,88" fill="none" stroke="${pal.light}" stroke-width="3.4" stroke-linecap="round"/>`;
      sleeveKind = 'short';
    } else if (style === 'robe') {
      front = `<path d="M84,84 L100,116 L116,84 L108,79 L100,94 L92,79Z" fill="${pal.accent}" ${INK}/>
        <path d="M78,92 L96,150 M122,92 L104,150" stroke="${pal.accent}" stroke-width="3.6" stroke-linecap="round"/>
        <rect x="75" y="140" width="50" height="11" rx="4" fill="${pal.dark}" ${INK}/>
        <rect x="92" y="141" width="16" height="9" rx="2" fill="${pal.accent}" ${INK}/>
        ${emblem('dragon', pal, 100, 122)}`;
    } else if (style === 'blouse') {
      sleeveKind = 'puff';
      front = `<path d="M84,86 Q100,97 116,86 L112,80 Q100,88 88,80Z" fill="#fff" ${INK}/>
        ${[[84, 108], [116, 104], [92, 132], [112, 134], [100, 118]].map(([x, y]) =>
          `<circle cx="${x}" cy="${y}" r="3" fill="${pal.accent}"/><circle cx="${x + 5}" cy="${y + 4}" r="2.2" fill="#4ade80"/>`).join('')}
        ${emblem('flower', pal, 100, 122)}`;
    } else if (style === 'sailor') {
      sleeveKind = 'short';
      front = `<path d="M76,84 L100,116 L124,84 L132,96 L100,130 L68,96Z" fill="${pal.dark}" ${INK}/>
        <path d="M76,90 L100,118 L124,90" fill="none" stroke="#fff" stroke-width="3.4"/>
        <path d="M100,116 L86,104 Q82,116 88,124Z M100,116 L114,104 Q118,116 112,124Z" fill="${pal.accent}" ${INK}/>
        <circle cx="100" cy="116" r="5" fill="#b23a28" ${INK}/>
        <rect x="76" y="146" width="48" height="8" rx="3" fill="${pal.dark}" ${INK}/>`;
    }
    return `${behind}
      <path d="${torso}" fill="${pal.main}" ${INK}/>${shade}${shine}${front}
      ${sleeve(pose.armL, pal, sleeveKind)}${sleeve(pose.armR, pal, sleeveKind)}`;
  }

  /* ---------- 圖層 4：鞋子 ---------- */
  function shoesLayer(art, stance) {
    const { style, pal } = art;
    const feet = legPaths(stance).feet;
    const one = ([fx, fy], flip) => {
      const d = flip ? -1 : 1;
      if (style === 'boots') {
        /* 正面靴（v199 重繪）：鞋筒包住褲管、鞋頭朝外、左右鏡像不交叉；
           Vic 站蛇板雙腿斜張，鞋筒上緣往身體中線偏移貼合小腿，鞋底保持水平踩板。
           o = 朝外為正的水平偏移，X(o) 換算實際座標。 */
        const out = flip ? 1 : -1;
        const X = o => fx + out * o;
        const s = stance === 'vic' ? 10 : 0; // 鞋筒上緣內移量
        const cuffFill = pal.fur ? '#ffffff' : pal.dark;
        const laces = art.detail === 'lace'
          ? [-13, -7, -1].map(dy =>
              `<path d="M${X(-s - 6)},${fy + dy} L${X(-s + 6)},${fy + dy + 3} M${X(-s + 6)},${fy + dy} L${X(-s - 6)},${fy + dy + 3}" stroke="${pal.accent}" stroke-width="2.6" stroke-linecap="round"/>`).join('')
          : '';
        const deco = art.detail === 'gold'
          ? `<polygon points="${starPts(X(-s), fy - 8, 6)}" fill="${pal.accent}" ${INK}/>`
          : art.detail === 'fur'
            ? `<polygon points="${starPts(X(-s), fy - 6, 5)}" fill="#ffffff" opacity=".95"/>`
            : '';
        const furBumps = pal.fur
          ? [-8, 0, 8].map(o => `<circle cx="${X(-s + o)}" cy="${fy - 17}" r="4.6" fill="#ffffff"/>`).join('')
          : '';
        return `<path d="M${X(-s - 11)},${fy - 22} L${X(-s + 11)},${fy - 22} L${X(10 - s * 0.4)},${fy - 3}
            Q${X(11)},${fy + 2} ${X(16)},${fy + 5} Q${X(22)},${fy + 7} ${X(21)},${fy + 11}
            Q${X(20)},${fy + 14} ${X(14)},${fy + 14} L${X(-12)},${fy + 14}
            Q${X(-15)},${fy + 14} ${X(-15)},${fy + 9} L${X(-13)},${fy + 3}Z" fill="${pal.main}" ${INK}/>
          <path d="M${X(-14)},${fy + 8} Q${X(2)},${fy + 11} ${X(21)},${fy + 9} L${X(20)},${fy + 14} L${X(-12)},${fy + 14} Q${X(-15)},${fy + 13} ${X(-15)},${fy + 8}Z" fill="${pal.dark}" ${INK}/>
          <path d="M${X(-s - 12)},${fy - 25} L${X(-s + 12)},${fy - 25} L${X(-s + 11)},${fy - 16} L${X(-s - 11)},${fy - 16}Z" fill="${cuffFill}" ${INK}/>
          ${furBumps}${laces}${deco}
          <path d="M${X(9)},${fy + 1} Q${X(15)},${fy + 4} ${X(19)},${fy + 8}" fill="none" stroke="${pal.accent}" stroke-width="3" stroke-linecap="round" opacity=".85"/>`;
      }
      if (style === 'sandals') {
        return `<path d="M${fx - 14},${fy + 6} Q${fx},${fy} ${fx + 16},${fy + 5} L${fx + 16},${fy + 12} Q${fx},${fy + 16} ${fx - 14},${fy + 12}Z" fill="${pal.main}" ${INK}/>
          <path d="M${fx - 8},${fy + 6} Q${fx},${fy - 8} ${fx + 9},${fy + 5} M${fx + 1},${fy - 4} v9" fill="none" stroke="${pal.dark}" stroke-width="4" stroke-linecap="round"/>
          <circle cx="${fx + 1}" cy="${fy - 5}" r="4" fill="${pal.accent}" ${INK}/>`;
      }
      if (style === 'ballet' || style === 'maryjane' || style === 'crystal') {
        const heel = style === 'crystal' ? `<path d="M${fx - 12},${fy + 10} h7 l-2,7 h-6Z" fill="${pal.dark}" ${INK}/>` : '';
        const bow = style !== 'crystal'
          ? `<path d="M${fx + 2},${fy - 2} l-9,-6 q-2,7 3,10Z M${fx + 2},${fy - 2} l10,-5 q1,7 -4,9Z" fill="${pal.accent}" ${INK}/>` : '';
        const ribbons = style === 'ballet'
          ? `<path d="M${fx - 9},${fy - 4} l18,-12 M${fx + 9},${fy - 4} l-18,-12" stroke="${pal.accent}" stroke-width="3.4" stroke-linecap="round"/>` : '';
        const sparkle = style === 'crystal'
          ? `<polygon points="${starPts(fx + 6, fy - 4, 6)}" fill="${pal.accent}"/>` : '';
        return `${ribbons}<path d="M${fx - 14},${fy + 4} Q${fx - 2},${fy - 6} ${fx + 12},${fy + 2} Q${fx + 18},${fy + 6} ${fx + 15},${fy + 11} Q${fx},${fy + 15} ${fx - 13},${fy + 11} Q${fx - 17},${fy + 8} ${fx - 14},${fy + 4}Z" fill="${pal.main}" ${INK}/>
          <path d="M${fx - 12},${fy + 9} Q${fx + 2},${fy + 13} ${fx + 15},${fy + 9}" fill="none" stroke="${pal.dark}" stroke-width="3" stroke-linecap="round"/>
          ${heel}${bow}${sparkle}`;
      }
      if (style === 'tabi') {
        return `<path d="M${fx - 12},${fy - 12} h20 l8,14 q6,4 2,9 q-3,4 -12,4 h-18 q-6,0 -6,-7Z" fill="${pal.main}" ${INK}/>
          <path d="M${fx + 4},${fy + 2} l10,10" stroke="${pal.accent}" stroke-width="3.4" stroke-linecap="round"/>`;
      }
      /* sneaker / jet */
      const flame = style === 'jet'
        ? `<path d="M${fx - 8},${fy + 14} q4,12 8,0 q4,10 8,0 l-2,10 q-6,6 -12,0Z" fill="#f97316" opacity=".9"/><path d="M${fx - 3},${fy + 15} q3,7 6,0 l-1,6 q-2,3 -4,0Z" fill="#fde047"/>` : '';
      return `${flame}<path d="M${fx - 16},${fy} Q${fx - 2},${fy - 8} ${fx + 12},${fy - 1} Q${fx + 19},${fy + 3} ${fx + 17},${fy + 10} Q${fx},${fy + 15} ${fx - 15},${fy + 11} Q${fx - 19},${fy + 5} ${fx - 16},${fy}Z" fill="${pal.main}" ${INK}/>
        <path d="M${fx - 16},${fy + 8} Q${fx + 2},${fy + 13} ${fx + 17},${fy + 8}" fill="none" stroke="${pal.accent}" stroke-width="4" stroke-linecap="round"/>
        <path d="M${fx - 6},${fy - 3} l7,4 M${fx + 1},${fy - 4} l7,4" stroke="${pal.dark}" stroke-width="2.8" stroke-linecap="round"/>`;
    };
    return one(feet[0], false) + one(feet[1], true);
  }

  /* ---------- 圖層 5：髮型 ---------- */
  function hairLayer(art, uid) {
    const { style, pal } = art;
    const cap = fringe =>
      `<path d="M71,50 Q64,10 100,7 Q136,10 129,50 ${fringe}Z" fill="${pal.main}" ${INK}/>`;
    const shine = `<path d="M82,22 Q96,13 112,19" fill="none" stroke="${pal.light}" stroke-width="3.2" stroke-linecap="round" opacity=".8"/>`;
    const longSides = (len, wavy) => {
      const y = len || 148;
      return `<path d="M76,32 Q54,84 60,${y} Q68,${y + 12} 78,${y - 4} Q70,92 82,50Z" fill="${pal.main}" ${INK}/>
        <path d="M124,32 Q146,84 140,${y} Q132,${y + 12} 122,${y - 4} Q130,92 118,50Z" fill="${pal.main}" ${INK}/>
        ${wavy ? `<path d="M66,72 q-4,22 2,44 M134,72 q4,22 -2,44" fill="none" stroke="${pal.light}" stroke-width="3.4" stroke-linecap="round" opacity=".7"/>` : ''}`;
    };
    const crown = (big) => `
      <path d="M80,18 L85,2 L95,13 L100,-2 L105,13 L115,2 L120,18 Q100,24 80,18Z" fill="#f2c94c" ${INK} transform="translate(0 ${big ? 4 : 7})"/>
      <circle cx="100" cy="${big ? 17 : 20}" r="4.2" fill="#f0768f" ${INK}/>
      <circle cx="86" cy="${big ? 19 : 22}" r="3" fill="#8fc7e8" ${INK}/><circle cx="114" cy="${big ? 19 : 22}" r="3" fill="#8fc7e8" ${INK}/>`;
    switch (style) {
      case 'fringe': return cap('L117,32 L110,46 L100,30 L90,46 L83,32') + shine;
      case 'spiky': return `<path d="M71,50 L66,22 L80,34 L82,8 L94,26 L100,2 L107,26 L118,8 L120,34 L134,22 L129,50 L117,36 L108,48 L100,34 L92,48 L83,36Z" fill="${pal.main}" ${INK}/>` + shine;
      case 'super': return `<path d="M70,52 L58,20 L76,32 L74,4 L90,24 L96,2 L104,22 L116,6 L118,28 L136,14 L130,52 L118,36 L109,50 L100,34 L91,50 L82,36Z" fill="${pal.main}" ${INK}/>
        <path d="M84,22 l6,-10 M100,18 l4,-11 M114,24 l8,-9" stroke="${pal.light}" stroke-width="3.4" stroke-linecap="round"/>
        ${spark(40, 40, 7, '#fde047')}${spark(162, 52, 6, '#fde047', 'hs2')}`;
      case 'flame': return `<path d="M71,52 Q62,28 76,18 Q74,32 84,24 Q84,8 98,4 Q96,18 106,13 Q110,2 120,9 Q130,4 128,20 Q138,28 129,52 L117,36 L108,50 L100,34 L92,50 L83,36Z" fill="${pal.main}" ${INK}/>
        <path d="M84,34 Q86,16 96,12 Q96,26 104,20 Q108,8 116,16 Q122,26 116,38 Q100,28 84,34Z" fill="${pal.light}" opacity=".9"/>`;
      case 'curly': return [[76, 34], [84, 20], [100, 14], [116, 20], [124, 34], [72, 48], [128, 48]].map(([x, y]) =>
          `<circle cx="${x}" cy="${y}" r="13" fill="${pal.main}" ${INK}/>`).join('') +
        `<path d="M78,44 Q100,30 122,44 L120,54 Q100,42 80,54Z" fill="${pal.main}"/>` + shine;
      case 'mohawk': return `<path d="M71,50 Q66,16 86,10 L114,10 Q134,16 129,50 L117,36 L108,48 L100,34 L92,48 L83,36Z" fill="${pal.hair}" ${INK}/>
        <path d="M92,34 Q87,4 100,2 Q113,4 108,34 Q100,26 92,34Z" fill="${pal.main}" ${INK}/>
        <path d="M97,24 Q96,10 100,5" fill="none" stroke="${pal.light}" stroke-width="3.4" stroke-linecap="round"/>`;
      case 'cap': return `<path d="M71,48 Q66,14 100,11 Q134,14 129,48 L117,34 L108,46 L100,32 L92,46 L83,34Z" fill="${pal.hair}" ${INK}/>
        <path d="M70,38 Q68,6 100,4 Q132,6 130,38 Q100,28 70,38Z" fill="${pal.main}" ${INK}/>
        <path d="M118,34 Q146,30 152,42 Q134,50 118,44Z" fill="${pal.dark}" ${INK}/>
        <circle cx="100" cy="6" r="5" fill="${pal.accent}" ${INK}/>
        <polygon points="${starPts(100, 22, 8)}" fill="${pal.accent}"/>`;
      case 'sweep': return `<path d="M71,52 Q62,8 102,6 Q138,10 130,48 L120,34 L112,48 L102,32 L92,48 L83,36Z" fill="${pal.main}" ${INK}/>
        <path d="M76,40 Q96,18 126,30 Q104,30 84,48Z" fill="${pal.light}" opacity=".85"/>` + shine;
      case 'princess': return longSides(150, true) + cap('L117,30 L109,44 L100,28 L91,44 L83,30') + shine + crown(false);
      case 'queen': return longSides(156, true) + cap('L117,30 L109,44 L100,28 L91,44 L83,30') +
        [[64, 96], [136, 96], [68, 132], [132, 132]].map(([x, y]) => `<polygon points="${starPts(x, y, 5)}" fill="${pal.accent}"/>`).join('') + crown(true);
      case 'longcurl': return longSides(152, true) + cap('L117,32 L109,46 L100,30 L91,46 L83,32') + shine +
        `<circle cx="126" cy="30" r="6" fill="${pal.accent}" ${INK}/><circle cx="126" cy="30" r="2.4" fill="#fde047"/>`;
      case 'rainbow': return `<defs><linearGradient id="ofRain${uid}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#f9a8d4"/><stop offset=".35" stop-color="#fde047"/><stop offset=".65" stop-color="#7dd8a8"/><stop offset="1" stop-color="#8fc7e8"/></linearGradient></defs>
        <path d="M76,32 Q54,84 60,150 Q68,162 78,146 Q70,92 82,50Z" fill="url(#ofRain${uid})" ${INK}/>
        <path d="M124,32 Q146,84 140,150 Q132,162 122,146 Q130,92 118,50Z" fill="url(#ofRain${uid})" ${INK}/>
        <path d="M71,50 Q64,10 100,7 Q136,10 129,50 L117,32 L109,46 L100,30 L91,46 L83,32Z" fill="url(#ofRain${uid})" ${INK}/>` + shine;
      case 'braid': {
        const beads = [0, 1, 2, 3, 4].map(i =>
          `<circle cx="${132 + (i % 2 ? 4 : -2)}" cy="${66 + i * 17}" r="10" fill="${pal.main}" ${INK}/>`).join('');
        return `<path d="M76,32 Q56,80 60,138 Q68,150 78,136 Q70,92 82,50Z" fill="${pal.main}" ${INK}/>
          ${beads}<path d="M132,150 l-4,14 M136,150 l4,14" stroke="${pal.accent}" stroke-width="4" stroke-linecap="round"/>
          ${cap('L117,30 L109,44 L100,28 L91,44 L83,30')}${shine}
          <path d="M84,16 L89,4 L97,13 L100,2 L104,13 L112,4 L116,16 Q100,21 84,16Z" fill="#cdeffb" ${INK} transform="translate(0 5)"/>`;
      }
      case 'twin': return `<path d="M74,30 Q46,44 44,96 Q46,126 60,132 Q70,110 68,72 Q70,44 80,36Z" fill="${pal.main}" ${INK}/>
        <path d="M126,30 Q154,44 156,96 Q154,126 140,132 Q130,110 132,72 Q130,44 120,36Z" fill="${pal.main}" ${INK}/>
        ${cap('L117,32 L109,46 L100,30 L91,46 L83,32')}${shine}
        <circle cx="70" cy="34" r="7" fill="${pal.accent}" ${INK}/><circle cx="130" cy="34" r="7" fill="${pal.accent}" ${INK}/>`;
      case 'bun': return `<circle cx="100" cy="17" r="14" fill="${pal.main}" ${INK}/>
        <path d="M91,12 Q100,5 109,12" fill="none" stroke="${pal.light}" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M76,34 Q56,78 60,124 Q68,134 77,122 Q70,84 82,50Z" fill="${pal.main}" ${INK}/>
        <path d="M124,34 Q144,78 140,124 Q132,134 123,122 Q130,84 118,50Z" fill="${pal.main}" ${INK}/>
        ${cap('L117,32 L109,46 L100,30 L91,46 L83,32')}${shine}
        <polygon points="${starPts(118, 20, 7)}" fill="${pal.accent}" ${INK}/>`;
      case 'bowband': return longSides(140, false) + cap('L117,32 L109,46 L100,30 L91,46 L83,32') + shine +
        `<path d="M100,16 L77,3 Q69,16 79,27Z M100,16 L123,3 Q131,16 121,27Z" fill="${pal.accent}" ${INK}/>
         <circle cx="100" cy="16" r="7" fill="#e11d48" ${INK}/>`;
      default: return cap('L117,32 L110,46 L100,30 L90,46 L83,32') + shine;
    }
  }

  /* ---------- 圖層 6：眼鏡（眼睛裝飾） ---------- */
  function eyesLayer(art) {
    if (!art) return '';
    const { style, pal } = art;
    const temples = `<path d="M76,52 L70,50 M124,52 L130,50" stroke="${pal.main}" stroke-width="3.6" stroke-linecap="round"/>`;
    switch (style) {
      case 'round': return `${temples}
        <circle cx="89" cy="56" r="12" fill="rgba(180,220,245,.28)" stroke="${pal.main}" stroke-width="3.6"/>
        <circle cx="111" cy="56" r="12" fill="rgba(180,220,245,.28)" stroke="${pal.main}" stroke-width="3.6"/>
        <path d="M101,53 Q100,50 99,53" stroke="${pal.main}" stroke-width="3.4" fill="none"/>`;
      case 'shades': return `${temples}
        <path d="M75,48 h27 l-3,15 Q86,68 78,61Z" fill="${pal.main}" ${INK}/>
        <path d="M98,48 h27 l-3,13 Q114,68 101,63Z" fill="${pal.main}" ${INK}/>
        <path d="M80,52 l7,9 M104,52 l7,9" stroke="rgba(165,243,252,.8)" stroke-width="3.4" stroke-linecap="round"/>
        <path d="M75,48 h50" stroke="${pal.accent}" stroke-width="3.4" stroke-linecap="round"/>`;
      case 'goggles': return `<path d="M68,50 Q100,40 132,50 L132,60 Q100,50 68,60Z" fill="${pal.main}" ${INK}/>
        <rect x="74" y="44" width="24" height="20" rx="9" fill="rgba(165,220,250,.75)" stroke="${pal.main}" stroke-width="4"/>
        <rect x="102" y="44" width="24" height="20" rx="9" fill="rgba(165,220,250,.75)" stroke="${pal.main}" stroke-width="4"/>
        <path d="M80,50 l6,8 M108,50 l6,8" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/>`;
      case 'star': case 'starshades': {
        const fill = style === 'starshades' ? 'rgba(60,40,20,.82)' : 'rgba(253,224,71,.35)';
        return `${temples}<polygon points="${starPts(89, 56, 15)}" fill="${fill}" stroke="${pal.main}" stroke-width="3.4" stroke-linejoin="round"/>
          <polygon points="${starPts(111, 56, 15)}" fill="${fill}" stroke="${pal.main}" stroke-width="3.4" stroke-linejoin="round"/>
          <path d="M101,54 h-2" stroke="${pal.main}" stroke-width="3.4"/>`;
      }
      case 'pirate': return `<path d="M70,38 L128,64" stroke="${pal.main}" stroke-width="5" stroke-linecap="round"/>
        <circle cx="111" cy="56" r="13" fill="${pal.main}" ${INK}/>
        <circle cx="111" cy="53" r="5" fill="${pal.accent}"/><path d="M105,62 l12,-6 M105,56 l12,6" stroke="${pal.accent}" stroke-width="2.8" stroke-linecap="round"/>`;
      case 'visor': return `<path d="M70,44 Q100,36 130,44 L126,64 Q100,72 74,64Z" fill="${pal.main}" ${INK}/>
        <path d="M76,52 Q100,46 124,52" fill="none" stroke="${pal.accent}" stroke-width="4.4" stroke-linecap="round"/>
        <circle cx="124" cy="46" r="3.4" fill="${pal.accent}"/>`;
      case 'dragon': return `${temples}
        <circle cx="89" cy="56" r="12" fill="rgba(253,224,71,.25)" stroke="${pal.main}" stroke-width="4"/>
        <circle cx="111" cy="56" r="12" fill="rgba(253,224,71,.25)" stroke="${pal.main}" stroke-width="4"/>
        <path d="M77,46 Q72,34 82,30 Q80,40 86,42 M123,46 Q128,34 118,30 Q120,40 114,42" fill="none" stroke="${pal.main}" stroke-width="4" stroke-linecap="round"/>
        <circle cx="100" cy="50" r="4" fill="${pal.accent}" ${INK}/>`;
      case 'heart': return `${temples}
        <path d="${heartPath(89, 56, 12)}" fill="rgba(251,113,133,.4)" stroke="${pal.main}" stroke-width="3.6" stroke-linejoin="round"/>
        <path d="${heartPath(111, 56, 12)}" fill="rgba(251,113,133,.4)" stroke="${pal.main}" stroke-width="3.6" stroke-linejoin="round"/>`;
      case 'flower': return `${temples}` + [89, 111].map(cx =>
        [0, 72, 144, 216, 288].map(a => {
          const r = a * Math.PI / 180;
          return `<circle cx="${(cx + 11 * Math.cos(r)).toFixed(1)}" cy="${(56 + 11 * Math.sin(r)).toFixed(1)}" r="6.5" fill="${pal.main}" ${INK}/>`;
        }).join('') + `<circle cx="${cx}" cy="56" r="8" fill="rgba(255,255,255,.35)" stroke="${pal.accent}" stroke-width="3"/>`).join('');
      case 'butterfly': return `${temples}
        <path d="M89,56 Q70,38 72,52 Q74,62 89,60 Q72,62 76,72 Q82,78 89,64Z" fill="rgba(180,143,214,.55)" stroke="${pal.main}" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M111,56 Q130,38 128,52 Q126,62 111,60 Q128,62 124,72 Q118,78 111,64Z" fill="rgba(180,143,214,.55)" stroke="${pal.main}" stroke-width="3.2" stroke-linejoin="round"/>
        <circle cx="100" cy="52" r="4" fill="${pal.accent}" ${INK}/>
        <path d="M97,48 Q92,40 88,38 M103,48 Q108,40 112,38" fill="none" stroke="${pal.main}" stroke-width="2.6" stroke-linecap="round"/>`;
      case 'gem': return `${temples}
        <circle cx="89" cy="56" r="12" fill="rgba(180,220,245,.28)" stroke="${pal.main}" stroke-width="3.6"/>
        <circle cx="111" cy="56" r="12" fill="rgba(180,220,245,.28)" stroke="${pal.main}" stroke-width="3.6"/>
        <polygon points="89,40 94,46 89,52 84,46" fill="${pal.accent}" ${INK}/>
        <polygon points="111,40 116,46 111,52 106,46" fill="#f9a8d4" ${INK}/>
        <circle cx="100" cy="50" r="3.6" fill="#fde047" ${INK}/>`;
      case 'queen': return `${temples}
        <circle cx="89" cy="58" r="11" fill="rgba(165,243,252,.3)" stroke="${pal.main}" stroke-width="3.8"/>
        <circle cx="111" cy="58" r="11" fill="rgba(165,243,252,.3)" stroke="${pal.main}" stroke-width="3.8"/>
        <path d="M82,44 L86,32 L94,41 L100,28 L106,41 L114,32 L118,44 Q100,49 82,44Z" fill="#f2c94c" ${INK}/>
        <circle cx="100" cy="40" r="3.6" fill="${pal.accent}" ${INK}/>`;
      default: return '';
    }
  }

  /* ---------- 圖層 7：武器＋對應特效（特效只跟武器種類走） ---------- */
  function magicParticles(animated, tipX, tipY, colors) {
    if (!animated) return '';
    const spots = [[-14, -22], [-26, 4], [-40, -34], [6, -8]];
    const shapes = spots.map(([dx, dy], i) => {
      const x = tipX + dx, y = tipY + dy, c = colors[i % colors.length];
      if (i === 0) return `<path class="act act-shan-particle act-particle-1" d="${heartPath(x, y, 8)}" fill="${c}" stroke="rgba(90,50,80,.5)" stroke-width="1.5"/>`;
      if (i === 3) return `<circle class="act act-shan-particle act-particle-4" cx="${x}" cy="${y}" r="4.4" fill="${c}" stroke="rgba(90,50,80,.5)" stroke-width="1.4"/>`;
      return `<polygon class="act act-shan-particle act-particle-${i + 1}" points="${starPts(x, y, 8)}" fill="${c}" stroke="rgba(90,50,80,.5)" stroke-width="1.4" stroke-linejoin="round"/>`;
    });
    return shapes.join('');
  }
  function weaponLayer(art, P, player, animated, hideHand) {
    const { kind, style, pal } = art;
    const hand = (x, y) => hideHand ? '' : `<circle cx="${x}" cy="${y}" r="8.5" fill="${P.skin[1]}" ${INK}/>`;
    if (kind === 'gun') {
      let body = '', fx = '';
      if (style === 'ak') {
        body = `<path d="M14,112 L46,104 L50,130 L22,138 Q12,128 14,112Z" fill="#b97a3a" stroke="rgba(38,24,48,.8)" stroke-width="3.4" stroke-linejoin="round"/>
          <rect x="44" y="102" width="66" height="24" rx="7" fill="${pal.main}" stroke="rgba(38,24,48,.85)" stroke-width="3.4"/>
          <rect x="52" y="107" width="44" height="6" rx="3" fill="#aeb8c6"/>
          <path d="M108,102 h34 v24 h-34Z" fill="#b97a3a" stroke="rgba(38,24,48,.8)" stroke-width="3.4" stroke-linejoin="round"/>
          <path d="M116,108 v12 M126,108 v12 M136,108 v12" stroke="#7c3f10" stroke-width="3.4" stroke-linecap="round"/>
          <rect x="140" y="108" width="30" height="11" rx="4" fill="${pal.dark}" stroke="rgba(38,24,48,.85)" stroke-width="3.2"/>
          <rect x="168" y="103" width="17" height="21" rx="5" fill="${pal.accent}" stroke="rgba(38,24,48,.85)" stroke-width="3.4"/>
          <path d="M88,126 Q98,158 80,172 L64,162 Q78,146 74,126Z" fill="#3a4356" stroke="rgba(38,24,48,.85)" stroke-width="3.4" stroke-linejoin="round"/>
          <path d="M56,126 h16 l-6,24 h-15Z" fill="#7c3f10" stroke="rgba(38,24,48,.8)" stroke-width="3.2" stroke-linejoin="round"/>
          <rect x="60" y="86" width="34" height="13" rx="6.5" fill="${pal.dark}" stroke="rgba(38,24,48,.85)" stroke-width="3.2"/>
          <circle cx="90" cy="92.5" r="6.5" fill="#38bdf8" stroke="rgba(38,24,48,.8)" stroke-width="3"/>
          <circle cx="66" cy="92.5" r="3.6" fill="#fde047"/>`;
        fx = animated ? `<polygon class="act act-ollie-muzzle" points="190,82 198,70 195,82 200,88 192,90 196,100 187,94 182,102 182,92 174,90 182,85 179,75" fill="#fde047" stroke="#f97316" stroke-width="2.4" stroke-linejoin="round"/>
          <g class="act act-ollie-shell act-shell-1"><rect x="92" y="96" width="10" height="5.5" rx="2.4" fill="#facc15" stroke="#92400e" stroke-width="1.5"/></g>
          <g class="act act-ollie-shell act-shell-2"><rect x="98" y="90" width="10" height="5.5" rx="2.4" fill="#fde047" stroke="#92400e" stroke-width="1.5"/></g>` : '';
      } else if (style === 'water' || style === 'bubble') {
        const bubble = style === 'bubble';
        body = `<path d="M40,108 Q40,96 58,96 L128,96 Q146,96 146,112 Q146,128 128,128 L64,128 Q40,128 40,108Z" fill="${pal.main}" ${INK}/>
          <circle cx="92" cy="84" r="17" fill="${bubble ? 'rgba(190,235,255,.8)' : pal.accent}" ${INK}/>
          <circle cx="86" cy="78" r="5" fill="#fff" opacity=".8"/>
          ${bubble ? '<circle cx="100" cy="90" r="4" fill="#fff" opacity=".7"/><circle cx="84" cy="92" r="3" fill="#fff" opacity=".7"/>' : `<path d="M58,108 h70" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>`}
          <rect x="144" y="102" width="34" height="17" rx="7" fill="${pal.dark}" ${INK}/>
          <rect x="176" y="105" width="13" height="11" rx="4" fill="${pal.accent}" ${INK}/>
          <path d="M62,126 h20 l-7,28 h-17Z" fill="${pal.dark}" ${INK}/>
          <path d="M108,126 Q118,150 104,164 L90,156 Q102,142 98,126Z" fill="${pal.dark}" ${INK}/>
          <circle cx="56" cy="110" r="7" fill="${pal.accent}" ${INK}/>`;
        fx = animated ? (bubble
          ? `<g class="act act-ollie-muzzle"><circle cx="192" cy="84" r="7" fill="rgba(190,235,255,.85)" stroke="#7cc3de" stroke-width="2"/><circle cx="182" cy="72" r="5" fill="rgba(249,168,212,.8)" stroke="#ee7fb0" stroke-width="2"/><circle cx="196" cy="100" r="4.4" fill="rgba(253,224,71,.8)" stroke="#d97706" stroke-width="2"/></g>`
          : `<g class="act act-ollie-muzzle"><path d="M188,88 q14,-6 12,2 q-8,6 -14,2Z" fill="#7dd3fc"/><circle cx="196" cy="76" r="4" fill="#38bdf8"/><circle cx="190" cy="102" r="3.4" fill="#38bdf8"/></g>`) : '';
      } else { /* laser */
        body = `<path d="M36,104 L120,96 L168,104 L172,118 L120,128 L52,128 Q36,120 36,104Z" fill="${pal.main}" ${INK}/>
          <path d="M52,108 L150,102" stroke="${pal.accent}" stroke-width="5" stroke-linecap="round"/>
          <rect x="166" y="102" width="20" height="15" rx="5" fill="${pal.dark}" ${INK}/>
          <circle cx="188" cy="109" r="5" fill="${pal.accent}"/>
          <rect x="66" y="84" width="40" height="14" rx="7" fill="${pal.dark}" ${INK}/>
          <circle cx="98" cy="91" r="5.5" fill="${pal.accent}"/>
          <path d="M60,126 h20 l-7,28 h-17Z" fill="${pal.dark}" ${INK}/>
          <path d="M104,126 Q114,150 100,164 L86,156 Q98,142 94,126Z" fill="${pal.dark}" ${INK}/>
          <circle cx="84" cy="114" r="8" fill="${pal.accent}" opacity=".9"/><circle cx="84" cy="114" r="3.6" fill="#e0fbff"/>`;
        fx = animated ? `<g class="act act-ollie-muzzle"><path d="M188,109 L200,104 L196,109 L200,114Z" fill="#a5f3fc"/><circle cx="192" cy="109" r="5" fill="#22d3ee"/></g>` : '';
      }
      return `<g transform="rotate(-12 105 124)">${body}</g>${fx}${hand(124, 128)}${hand(90, 136)}`;
    }
    if (kind === 'bow') {
      const cls = animated ? ' class="act act-weapon-bow"' : '';
      return `<g${cls}>
        <path d="M158,62 Q188,130 158,198" fill="none" stroke="${pal.main}" stroke-width="8" stroke-linecap="round"/>
        <path d="M158,62 L146,130 L158,198" fill="none" stroke="#f8fafc" stroke-width="2.6"/>
        <path d="M146,130 L192,130" stroke="${pal.dark}" stroke-width="4.4" stroke-linecap="round"/>
        <polygon points="192,130 180,123 182,130 180,137" fill="${pal.accent}" ${INK}/>
        <path d="M146,130 l-12,-8 M146,130 l-12,8" stroke="${pal.accent}" stroke-width="4.4" stroke-linecap="round"/>
        <circle cx="160" cy="62" r="5" fill="${pal.accent}" ${INK}/><circle cx="160" cy="198" r="5" fill="${pal.accent}" ${INK}/>
        ${style === 'elf' ? `<path d="${heartPath(172, 96, 7)}" fill="${pal.accent}" ${INK}/>` : ''}
        </g>${hand(146, 130)}`;
    }
    /* raise 類：blade / bat / wand，握點 (152,84) */
    const swingCls = !animated ? ''
      : (player === '珊珊' && kind === 'wand' ? ' class="act act-shan-wand"' : ' class="act act-weapon-swing"');
    let body = '', fx = '';
    if (kind === 'bat') {
      body = `<path d="M146,92 L180,28 Q186,16 193,21 Q198,27 191,41 L162,100Z" fill="${pal.main}" ${INK}/>
        <path d="M172,52 L190,40" stroke="${pal.accent}" stroke-width="6" stroke-linecap="round"/>
        <rect x="142" y="86" width="16" height="12" rx="5" fill="${pal.dark}" ${INK} transform="rotate(28 150 92)"/>`;
    } else if (kind === 'blade') {
      const bladeFill = style === 'flame' ? '#f97316' : pal.main;
      const wavy = style === 'flame'
        ? 'M158,78 Q176,58 172,40 Q188,30 186,12 Q198,26 192,44 Q196,62 170,86Z'
        : 'M158,80 L190,14 L198,22 L168,88Z';
      body = `<path d="${wavy}" fill="${bladeFill}" ${INK}/>
        ${style === 'flame' ? '<path d="M166,74 Q182,54 180,34 Q190,44 184,60 Q178,74 168,82Z" fill="#fde047"/>' : `<path d="M166,74 L192,24" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity=".75"/>`}
        <rect x="140" y="80" width="30" height="10" rx="4" fill="${pal.accent}" ${INK} transform="rotate(24 155 85)"/>
        <path d="M150,88 L142,104" stroke="${pal.dark}" stroke-width="9" stroke-linecap="round"/>
        <circle cx="141" cy="106" r="5.5" fill="${pal.accent}" ${INK}/>
        ${style === 'holy' ? spark(178, 30, 8, '#fde047') + spark(160, 58, 6, '#fde047', 'hs2') : ''}
        ${style === 'energy' ? spark(182, 36, 7, '#a5f3fc') : ''}`;
      if (style === 'flame') fx = magicParticles(animated, 186, 26, ['#f97316', '#fde047', '#fb923c']);
    } else { /* wand */
      const tip = [174, 36];
      let head = '';
      if (style === 'star') head = `<polygon points="${starPts(tip[0], tip[1], 21)}" fill="${pal.main}" ${INK}/><circle cx="${tip[0]}" cy="${tip[1]}" r="4.4" fill="#fff7cc"/>`;
      else if (style === 'heart') head = `<path d="${heartPath(tip[0], tip[1], 17)}" fill="${pal.main}" ${INK}/><circle cx="${tip[0] - 6}" cy="${tip[1] - 6}" r="3.6" fill="#fff" opacity=".85"/>`;
      else if (style === 'flower') head = [0, 72, 144, 216, 288].map(a => {
          const r = a * Math.PI / 180;
          return `<circle cx="${(tip[0] + 13 * Math.cos(r)).toFixed(1)}" cy="${(tip[1] + 13 * Math.sin(r)).toFixed(1)}" r="9.5" fill="${pal.main}" ${INK}/>`;
        }).join('') + `<circle cx="${tip[0]}" cy="${tip[1]}" r="7.5" fill="${pal.accent}" ${INK}/>`;
      else if (style === 'ice') head = `<path d="M${tip[0]},${tip[1] - 22} v44 M${tip[0] - 19},${tip[1] - 11} l38,22 M${tip[0] + 19},${tip[1] - 11} l-38,22" stroke="${pal.main}" stroke-width="6" stroke-linecap="round"/>
          <circle cx="${tip[0]}" cy="${tip[1]}" r="6" fill="#e8f6fd" ${INK}/>`;
      else if (style === 'rainbow') head = `<circle cx="${tip[0]}" cy="${tip[1]}" r="17" fill="#f9a8d4" ${INK}/>
          <path d="M${tip[0] - 17},${tip[1]} a17,17 0 0 1 34,0Z" fill="#fde047"/>
          <path d="M${tip[0] - 12},${tip[1]} a12,12 0 0 1 24,0Z" fill="#7dd8a8"/>
          <path d="M${tip[0] - 7},${tip[1]} a7,7 0 0 1 14,0Z" fill="#8fc7e8"/>
          <polygon points="${starPts(tip[0], tip[1] - 20, 8)}" fill="${pal.accent}" ${INK}/>`;
      else if (style === 'queen') head = `<circle cx="${tip[0]}" cy="${tip[1]}" r="16" fill="${pal.main}" ${INK}/>
          <polygon points="${starPts(tip[0], tip[1], 9)}" fill="${pal.accent}"/>
          <path d="M${tip[0] - 13},${tip[1] - 16} L${tip[0] - 8},${tip[1] - 28} L${tip[0]},${tip[1] - 18} L${tip[0] + 8},${tip[1] - 28} L${tip[0] + 13},${tip[1] - 16} Q${tip[0]},${tip[1] - 11} ${tip[0] - 13},${tip[1] - 16}Z" fill="#f2c94c" ${INK}/>`;
      body = `<line x1="152" y1="88" x2="${tip[0]}" y2="${tip[1] + 12}" stroke="${style === 'queen' ? '#8a6a2f' : '#b45309'}" stroke-width="6.5" stroke-linecap="round"/>${head}`;
      const colors = style === 'ice' ? ['#a8d8f0', '#ffffff', '#7cc3de']
        : style === 'rainbow' ? ['#f9a8d4', '#fde047', '#7dd8a8', '#8fc7e8']
        : style === 'queen' ? ['#fde047', '#b48fd6', '#f9a8d4']
        : ['#fb7185', '#fde047', '#f9a8d4'];
      fx = magicParticles(animated, tip[0], tip[1], colors);
      if (animated && player === '珊珊') {
        fx += `<ellipse class="act act-shan-ring" cx="100" cy="228" rx="62" ry="10" fill="none" stroke="#f7b8d2" stroke-width="4"/>`;
      }
    }
    return `<g${swingCls}>${body}</g>${fx}${hand(152, 84)}`;
  }


  /* ---------- v200 精緻化：漸層光影＋細節層（84 件全套用） ----------
     每件商品主色改三段漸層（light→main→dark），再依分類/版型疊縫線、高光、
     陰影、紋樣與稀有度星芒；配色沿用各商品 pal，風格一致不跳色。 */
  function gradId(uid, cat) { return `ofG${uid}${cat}`; }
  function gradDef(uid, cat, pal) {
    const light = pal.light || pal.accent || pal.main;
    const dark = pal.dark || pal.main;
    return `<linearGradient id="${gradId(uid, cat)}" x1="0" y1="0" x2="0.35" y2="1">
      <stop offset="0" stop-color="${light}"/><stop offset=".45" stop-color="${pal.main}"/><stop offset="1" stop-color="${dark}"/></linearGradient>`;
  }
  function gradientize(svg, pal, uid, cat) {
    if (!pal || !pal.main) return svg;
    return svg.split(`fill="${pal.main}"`).join(`fill="url(#${gradId(uid, cat)})"`);
  }
  const stitch = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w || 2}" stroke-dasharray="4.5 3.5" stroke-linecap="round" opacity=".75"/>`;
  const gloss = (d, w) => `<path d="${d}" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="${w || 3.4}" stroke-linecap="round"/>`;
  function raritySparkles(art, spots) {
    if (!art || !art._rarity || art._rarity === 'common') return '';
    const c = art._rarity === 'legend' ? '#fde047' : '#bae6fd';
    return spots.map(([x, y], i) => spark(x, y, art._rarity === 'legend' ? 6.5 : 5, c, 'hs' + (i % 3 + 1))).join('');
  }
  function topDetail(art) {
    const { style, pal } = art;
    if (DRESS_STYLES[style]) {
      const hemY = style === 'tutu' ? 174 : style === 'mermaid' ? 196 : 208;
      return `${stitch(`M52,${hemY} Q100,${hemY + 14} 148,${hemY}`, 'rgba(255,255,255,.8)')}
        ${gloss(`M66,140 Q58,${hemY - 30} 54,${hemY - 2}`, 4)}
        ${[[86, 150], [114, 150], [100, 172]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="${pal.accent}" opacity=".9"/>`).join('')}
        ${raritySparkles(art, [[48, 150], [152, 158]])}`;
    }
    let d = `${stitch('M78,148 Q100,155 122,148', pal.accent)}
      ${gloss('M80,96 Q76,120 79,142', 3.6)}
      <path d="M118,94 Q122,122 120,146" fill="none" stroke="rgba(40,30,70,.20)" stroke-width="4" stroke-linecap="round"/>`;
    if (style === 'tee' || style === 'jersey') d += stitch('M84,90 Q100,100 116,90', pal.accent) +
      `<path d="M72,104 l-4,10 M128,104 l4,10" stroke="${pal.dark}" stroke-width="3.4" stroke-linecap="round"/>`;
    if (style === 'hoodie') d += stitch('M83,131 h34', pal.accent) +
      `<circle cx="100" cy="124" r="3" fill="${pal.accent}"/>`;
    if (style === 'ninja' || style === 'robe') d += `<path d="M84,96 L98,134 M116,96 L102,134" fill="none" stroke="${pal.accent}" stroke-width="2.2" opacity=".65"/>`;
    if (style === 'armor') d += gloss('M84,96 Q88,116 86,136', 4.4) +
      [[84, 104], [116, 104], [84, 132], [116, 132]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="${pal.dark}"/>`).join('');
    if (style === 'dino') d += [[92, 102], [108, 116], [94, 134]].map(([x, y]) =>
      `<circle cx="${x}" cy="${y}" r="3" fill="${pal.dark}" opacity=".35"/>`).join('');
    if (style === 'blouse' || style === 'sailor') d += stitch('M80,142 Q100,149 120,142', pal.accent);
    return d + raritySparkles(art, [[62, 104], [138, 116]]);
  }
  function pantsDetail(art, stance) {
    const { style, pal } = art;
    if (style === 'skirt' || style === 'tutu' || style === 'longskirt' || style === 'tail') {
      return `${gloss('M74,158 Q68,182 66,202', 3.6)}${stitch('M64,196 Q100,207 136,196', 'rgba(255,255,255,.8)')}
        ${raritySparkles(art, [[56, 176], [144, 184]])}`;
    }
    const vic = stance === 'vic';
    let d = vic
      ? `${gloss('M72,158 L60,196', 3.4)}<path d="M112,160 L128,198" fill="none" stroke="rgba(40,30,70,.22)" stroke-width="3.6" stroke-linecap="round"/>`
      : `${gloss('M82,160 L79,204', 3.4)}<path d="M118,160 L121,204" fill="none" stroke="rgba(40,30,70,.22)" stroke-width="3.6" stroke-linecap="round"/>
         ${stitch('M76,158 Q84,166 92,158 M108,158 Q116,166 124,158', pal.accent)}
         <path d="M100,150 v10" stroke="${pal.dark}" stroke-width="2.6" stroke-linecap="round"/>`;
    if (style === 'shorts') d += stitch(vic ? 'M68,182 L88,188 M112,188 L132,182' : 'M74,178 h20 M106,178 h20', pal.accent);
    if (style === 'armor') d += gloss('M80,164 L78,200 M110,164 L114,200', 3);
    return d + raritySparkles(art, [[60, 170], [140, 178]]);
  }
  function shoesDetail(art, stance) {
    const feet = legPaths(stance).feet;
    const per = ([fx, fy], flip) => {
      const d = flip ? 1 : -1;
      return `${gloss(`M${fx - 10},${fy - 2} Q${fx},${fy - 7} ${fx + 9},${fy - 2}`, 3)}
        <path d="M${fx - 12},${fy + 12} h${d * 4} M${fx - 2},${fy + 13} h${d * 4} M${fx + 8},${fy + 12} h${d * 4}" stroke="rgba(40,30,70,.35)" stroke-width="2.2" stroke-linecap="round"/>`;
    };
    return per(feet[0], false) + per(feet[1], true) + raritySparkles(art, [[44, 196], [156, 200]]);
  }
  function hairDetail(art) {
    const { style, pal } = art;
    let d = `<path d="M80,30 Q84,16 98,12 M92,34 Q98,20 112,17 M112,34 Q118,24 124,30" fill="none" stroke="${pal.light}" stroke-width="2.6" stroke-linecap="round" opacity=".75"/>`;
    if (['princess', 'queen', 'longcurl', 'rainbow', 'bowband', 'bun', 'twin', 'braid'].includes(style)) {
      d += `<path d="M64,66 Q60,104 64,138 M136,66 Q140,104 136,138" fill="none" stroke="${pal.light}" stroke-width="2.8" stroke-linecap="round" opacity=".6"/>`;
    }
    if (style === 'curly') d += [[84, 22], [100, 16], [116, 22]].map(([x, y]) =>
      `<path d="M${x - 6},${y} q6,-6 12,0" fill="none" stroke="${pal.light}" stroke-width="2.6" stroke-linecap="round"/>`).join('');
    if (style === 'cap') d += stitch('M74,32 Q100,24 126,32', pal.accent) + gloss('M82,16 Q96,9 112,13', 3.4);
    return d + raritySparkles(art, [[52, 34], [148, 42]]);
  }
  function eyesDetail(art) {
    if (!art) return '';
    return `<path d="M82,50 l6,9 M104,50 l6,9" stroke="rgba(255,255,255,.75)" stroke-width="2.6" stroke-linecap="round"/>
      ${raritySparkles(art, [[64, 40], [138, 38]])}`;
  }
  function weaponDetail(art) {
    const { kind, pal } = art;
    let d = '';
    if (kind === 'gun') d = `<g transform="rotate(-12 105 124)">${gloss('M56,104 L128,100', 3.4)}${stitch('M64,132 l12,3 M100,132 l10,3', pal.accent)}</g>`;
    else if (kind === 'bow') d = gloss('M164,76 Q180,128 164,182', 3) ;
    else if (kind === 'wand') d = `<path d="M154,84 L168,52" stroke="rgba(255,255,255,.5)" stroke-width="2.4" stroke-linecap="round"/>`;
    else d = gloss('M162,72 L186,28', 3.4) + `<path d="M146,92 l10,-4 M144,98 l10,-4" stroke="${pal.dark}" stroke-width="2.6" stroke-linecap="round"/>`;
    return d + raritySparkles(art, [[150, 30], [188, 62]]);
  }

  /* ---------- 主渲染 ---------- */
  function resolveArt(player, equipped, cat) {
    const P = PLAYERS[player];
    const id = equipped && equipped[cat];
    const it = typeof id === 'string' ? BY_ID[id] : null;
    if (it && it.cat === cat && it.gender === genderFor(player) && ART[id]) {
      return Object.assign({}, ART[id], { _id: id, _rarity: it.rarity });
    }
    return cat === 'eyes' ? null : P[cat];
  }
  /* renderAvatar(player, outfit, uid, opts)
     outfit = { owned:[], equipped:{top,pants,shoes,hair,eyes,weapon} }（可為 null/缺欄位）
     注意：渲染不檢查 owned（商店試穿預覽需要），持久化前請先 normalizeOutfit。
     opts.animated=false → 靜態（舞台/商店預覽）：不掛 act-*、不畫特效。
     opts.viewBox 可裁切（renderItemPreview 用）。回傳 200x240 座標系 SVG 字串。 */
  function renderAvatar(player, outfit, uid, opts) {
    const name = normPlayer(player);
    const P = PLAYERS[name];
    const animated = !opts || opts.animated !== false;
    const viewBox = (opts && opts.viewBox) || '0 0 200 240';
    const safeUid = String(uid == null ? 'x' : uid).replace(/[^A-Za-z0-9_-]/g, '') || 'x';
    const equipped = outfit && outfit.equipped && typeof outfit.equipped === 'object' ? outfit.equipped : {};
    const top = resolveArt(name, equipped, 'top');
    const isDress = !!DRESS_STYLES[top.style];
    /* 裙裝上衣：褲子層改內搭褲（equipped.pants 保留不動，換回一般上衣就恢復） */
    const pants = isDress
      ? { style: 'leggings', pal: { main: '#fde7f3', dark: '#f7c6dd', light: '#ffffff', accent: top.pal.dark } }
      : resolveArt(name, equipped, 'pants');
    const shoes = resolveArt(name, equipped, 'shoes');
    const hair = resolveArt(name, equipped, 'hair');
    const eyes = resolveArt(name, equipped, 'eyes');
    const weapon = resolveArt(name, equipped, 'weapon');
    const pose = poseFor(weapon.kind, name);

    const inner = `
      ${bodyBase(P, pose, safeUid, animated)}
      ${gradientize(pantsLayer(pants, P.stance), pants.pal, safeUid, 'pants')}${pantsDetail(pants, P.stance)}
      ${gradientize(topLayer(top, pose, animated, name === '珊珊'), top.pal, safeUid, 'top')}${topDetail(top)}
      ${gradientize(shoesLayer(shoes, P.stance), shoes.pal, safeUid, 'shoes')}${shoesDetail(shoes, P.stance)}
      ${gradientize(hairLayer(hair, safeUid), hair.pal, safeUid, 'hair')}${hairDetail(hair)}
      ${eyesLayer(eyes)}${eyesDetail(eyes)}
      ${gradientize(weaponLayer(weapon, P, name, animated), weapon.pal, safeUid, 'weapon')}${weaponDetail(weapon)}`;
    let wrapped = inner;
    if (animated) {
      if (name === 'Ollie') wrapped = `<g class="act ${weapon.kind === 'gun' ? 'act-ollie-body' : 'act-body-bob'}">${inner}</g>`;
      else if (name === 'Vic') wrapped = `<g class="act act-vic-body">${weapon.kind === 'gun' ? `<g class="act act-recoil">${inner}</g>` : inner}</g>`;
      else if (weapon.kind === 'gun') wrapped = `<g class="act act-recoil">${inner}</g>`;
    }
    const sparks = animated
      ? spark(28, 52, 9, '#fde047') + spark(30, 168, 7, name === '珊珊' ? '#f7b8d2' : '#fde047', 'hs3')
      : '';
    return `<svg viewBox="${viewBox}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs><linearGradient id="ofSkin${safeUid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.skin[0]}"/><stop offset="1" stop-color="${P.skin[1]}"/></linearGradient>
    ${gradDef(safeUid, 'top', top.pal)}${gradDef(safeUid, 'pants', pants.pal)}${gradDef(safeUid, 'shoes', shoes.pal)}${gradDef(safeUid, 'hair', hair.pal)}${gradDef(safeUid, 'weapon', weapon.pal)}</defs>
    <ellipse cx="100" cy="231" rx="${P.stance === 'vic' ? 74 : 62}" ry="8" fill="#0f172a" opacity=".30"/>
    ${P.stance === 'vic' ? snakeBoard(animated) : ''}
    ${wrapped}
    ${sparks}
    </svg>`;
  }

  /* 商品預覽（v201）：只畫物品本身，不連人一起出來。
     直接取該分類圖層（衣服含袖子、武器不畫手掌），依分類裁切置中；
     試穿區人偶大圖仍用 renderAvatar。item 可傳商品物件或 id。 */
  const LONG_HAIR = { princess: 1, queen: 1, longcurl: 1, rainbow: 1, braid: 1, twin: 1, bowband: 1 };
  function renderItemPreview(item, player, uid) {
    const it = typeof item === 'string' ? BY_ID[item] : item;
    if (!it || !BY_ID[it.id] || !ART[it.id]) return renderAvatar(player, null, uid, { animated: false });
    const name = player ? normPlayer(player) : (it.gender === 'girl' ? '珊珊' : 'Ollie');
    const P = PLAYERS[name];
    const safeUid = String(uid == null ? 'x' : uid).replace(/[^A-Za-z0-9_-]/g, '') || 'x';
    const art = Object.assign({}, ART[it.id], { _id: it.id, _rarity: it.rarity });
    /* 衣服單品：雙袖自然下垂對稱，不用持武器姿勢 */
    const flatPose = { name: 'flat', armL: [[74, 96], [58, 124], [56, 148]], armR: [[126, 96], [142, 124], [144, 148]] };
    let layer = '', box = '0 0 200 240';
    if (it.cat === 'top') {
      layer = gradientize(topLayer(art, flatPose, false, it.gender === 'girl'), art.pal, safeUid, 'top') + topDetail(art);
      box = DRESS_STYLES[art.style] ? '36 66 128 148' : '36 66 128 106';
    } else if (it.cat === 'pants') {
      layer = gradientize(pantsLayer(art, 'normal'), art.pal, safeUid, 'pants') + pantsDetail(art, 'normal');
      box = '48 128 104 98';
    } else if (it.cat === 'shoes') {
      layer = gradientize(shoesLayer(art, 'normal'), art.pal, safeUid, 'shoes') + shoesDetail(art, 'normal');
      box = '54 182 92 62';
    } else if (it.cat === 'hair') {
      layer = gradientize(hairLayer(art, safeUid), art.pal, safeUid, 'hair') + hairDetail(art);
      box = LONG_HAIR[art.style] ? '38 -6 124 176' : '50 -6 100 74';
    } else if (it.cat === 'eyes') {
      layer = eyesLayer(art) + eyesDetail(art);
      box = '58 30 84 52';
    } else if (it.cat === 'weapon') {
      layer = gradientize(weaponLayer(art, P, name, false, true), art.pal, safeUid, 'weapon') + weaponDetail(art);
      box = art.kind === 'gun' ? '6 60 190 120'
        : art.kind === 'bow' ? '126 52 76 156'
        : '132 2 72 112';
    }
    return `<svg viewBox="${box}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>${gradDef(safeUid, it.cat, art.pal)}</defs>
    ${layer}
    </svg>`;
  }

  /* 預設選項預覽（v201）：商店每分類第一格 DEFAULT，只畫該分類招牌預設物品本身
     （比照 renderItemPreview 不帶人偶）；眼鏡預設＝不戴，畫灰色眼鏡＋禁止圈。 */
  function renderDefaultPreview(cat, player, uid) {
    const name = normPlayer(player);
    const P = PLAYERS[name];
    const safeUid = String(uid == null ? 'd' : uid).replace(/[^A-Za-z0-9_-]/g, '') || 'd';
    let defs = '', inner = '', box = '0 0 200 240';
    if (cat === 'eyes') {
      box = '52 8 96 96';
      inner = `<g opacity=".55" fill="none" stroke="#94a3b8" stroke-width="5" stroke-linecap="round">
        <circle cx="78" cy="58" r="17"/><circle cx="122" cy="58" r="17"/>
        <path d="M95,54 Q100,48 105,54 M61,52 L44,44 M139,52 L156,44"/></g>
        <circle cx="100" cy="58" r="42" fill="none" stroke="#fb7185" stroke-width="7"/>
        <path d="M70,88 L130,28" stroke="#fb7185" stroke-width="7" stroke-linecap="round"/>`;
    } else {
      const art = P[cat];
      if (!art) return renderAvatar(player, null, uid, { animated: false });
      defs = gradDef(safeUid, cat, art.pal);
      const flatPose = { name: 'flat', armL: [[74, 96], [58, 124], [56, 148]], armR: [[126, 96], [142, 124], [144, 148]] };
      if (cat === 'top') {
        inner = gradientize(topLayer(art, flatPose, false, name === '珊珊'), art.pal, safeUid, 'top') + topDetail(art);
        box = DRESS_STYLES[art.style] ? '36 66 128 148' : '36 66 128 106';
      } else if (cat === 'pants') {
        inner = gradientize(pantsLayer(art, 'normal'), art.pal, safeUid, 'pants') + pantsDetail(art, 'normal');
        box = '48 128 104 98';
      } else if (cat === 'shoes') {
        inner = gradientize(shoesLayer(art, 'normal'), art.pal, safeUid, 'shoes') + shoesDetail(art, 'normal');
        box = '54 182 92 62';
      } else if (cat === 'hair') {
        inner = gradientize(hairLayer(art, safeUid), art.pal, safeUid, 'hair') + hairDetail(art);
        box = LONG_HAIR[art.style] ? '38 -6 124 176' : '50 -6 100 74';
      } else if (cat === 'weapon') {
        inner = gradientize(weaponLayer(art, P, name, false, true), art.pal, safeUid, 'weapon') + weaponDetail(art);
        box = art.kind === 'gun' ? '6 60 190 120' : art.kind === 'bow' ? '126 52 76 156' : '132 2 72 112';
      }
    }
    return `<svg viewBox="${box}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>${defs}</defs>${inner}</svg>`;
  }

  window.Outfit = {
    CATEGORIES, CATALOG, catalogFor, itemById, defaultEquipped,
    normalizeOutfit, renderAvatar, renderItemPreview, renderDefaultPreview,
    genderFor, normPlayer
  };
})();
