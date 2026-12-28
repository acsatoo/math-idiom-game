/* 3D 角色套裝系統（v202，v203 去背透明化，v211 武器主題化）
   - 每位玩家 10 套整套造型（同一人換造型，AI 生成 3D 圖，base64 內嵌於 js/suits-data.js＋js/suits-data2-*.js（v280 新增 9 套、v284 新增 3 套並統一尺寸 480×640、角色高 600、腳底對齊）（push-files 只支援 UTF-8、二進位推不上去））。
   - 商店只賣套裝，不再賣單品；舊單品（v197-v201）已買者由 Rewards 一次性全額退幣遷移，
     LEGACY_PRICES 保留舊價格表供退幣計算（與後端 google-apps-script.gs 同步）。
   - 存檔格式 shopBought._outfit = { v:2, ownedSuits:[suitId], equippedSuit:suitId,
     suitStars:{suitId:0~5}, suitStarsAt:{suitId:ts}, legacyRefunded:true,
     legacyRefundCoins:n, updatedAt }；預設套裝免費、不需 owned。
   - v293 升星：付費套裝首次購買 1 星，重複購買同價 +1 星、最高 5 星；
     每多 1 星金幣加成機率 +5%（1 星即 v292 基礎機率）。suitStars 0 為
     管理員收回後的重置墓碑，靠 suitStarsAt 時間戳合併、不被舊快照復活。
   - 本檔不碰儲存/金幣；持久化由 Rewards 負責，normalizeOutfit 提供清洗規則共用。 */
(function () {
  'use strict';

  const SUITS = [
    /* Ollie */
    { id: 'ollie-street', player: 'Ollie', name: '街頭潮流', price: 0,    rarity: 'default', desc: '招牌街頭造型，玩具水槍出發！' },
    { id: 'ollie-ninja',  player: 'Ollie', name: '忍者夜行', price: 300,  rarity: 'common',  desc: '來無影去無蹤的帥氣忍者。' },
    { id: 'ollie-knight', player: 'Ollie', name: '騎士鎧甲', price: 500,  rarity: 'common', desc: '閃亮銀甲，怪獸看了都怕。' },
    { id: 'ollie-dino',   player: 'Ollie', name: '恐龍探險家', price: 800,  rarity: 'rare',   desc: '小恐龍陪你挖化石找恐龍蛋！' },
    { id: 'ollie-space',  player: 'Ollie', name: '太空探險', price: 1000, rarity: 'rare',  desc: '穿上太空裝，飛向星星！' },
    { id: 'ollie-pirate', player: 'Ollie', name: '海盜船長', price: 1500, rarity: 'rare', desc: '揚帆出海尋找寶藏！' },
    { id: 'ollie-fire',   player: 'Ollie', name: '消防小英雄', price: 1800, rarity: 'rare',   desc: '水柱沖沖沖，怪獸火氣全消！' },
    { id: 'ollie-dragon', player: 'Ollie', name: '龍皇戰袍', price: 3000, rarity: 'legend', desc: '傳說龍皇金光戰袍！' },
    { id: 'ollie-mecha',  player: 'Ollie', name: '機甲戰士',   price: 3500, rarity: 'legend', desc: '傳說機甲裝甲，能量砲全開！' },
    { id: 'ollie-sun',    player: 'Ollie', name: '黃金太陽神', price: 4000, rarity: 'legend', desc: '傳說太陽神金冠，太陽權杖發光！' },
    /* 珊珊 */
    { id: 'shan-princess', player: '珊珊', name: '星空公主', price: 0,    rarity: 'default', desc: '招牌星空公主，魔法棒閃閃發亮。' },
    { id: 'shan-ice',      player: '珊珊', name: '冰雪公主', price: 300,  rarity: 'common',      desc: '冰藍長裙，雪花飛舞。' },
    { id: 'shan-mermaid',  player: '珊珊', name: '美人魚',   price: 500,  rarity: 'common',  desc: '海的女兒，魚尾閃亮。' },
    { id: 'shan-flower',   player: '珊珊', name: '花仙子',     price: 800,  rarity: 'rare',      desc: '花瓣裙子，花朵魔法棒！' },
    { id: 'shan-ballet',   player: '珊珊', name: '芭蕾舞者', price: 1000, rarity: 'rare',   desc: '踮起腳尖，優雅轉圈圈。' },
    { id: 'shan-elf',      player: '珊珊', name: '精靈弓箭手', price: 1500, rarity: 'rare',      desc: '森林精靈，百發百中。' },
    { id: 'shan-unicorn',  player: '珊珊', name: '彩虹獨角獸', price: 1800, rarity: 'rare',      desc: '彩虹裙子，星星魔法棒閃亮亮！' },
    { id: 'shan-queen',    player: '珊珊', name: '星空女王', price: 3000, rarity: 'legend',    desc: '傳說星空女王，星辰聽令！' },
    { id: 'shan-phoenix',  player: '珊珊', name: '鳳凰女王',   price: 3500, rarity: 'legend',    desc: '傳說鳳凰羽衣，火焰女王登場！' },
    { id: 'shan-moon',     player: '珊珊', name: '月光公主',   price: 4000, rarity: 'legend',    desc: '傳說月光公主，彎月魔法棒閃亮！' },
    /* Vic */
    { id: 'vic-street', player: 'Vic', name: '街頭蛇板', price: 0,    rarity: 'default', desc: '招牌 hoodie＋黑橘蛇板。' },
    { id: 'vic-racer',  player: 'Vic', name: '賽車手',   price: 300,  rarity: 'common',  desc: '全速衝刺，冠軍就是我！' },
    { id: 'vic-ninja',  player: 'Vic', name: '忍者夜行', price: 500,  rarity: 'common',  desc: '暗夜忍者，神出鬼沒。' },
    { id: 'vic-basket',   player: 'Vic', name: '天空飛行員', price: 800,  rarity: 'rare',   desc: '皮夾克＋護目鏡，模型飛機起飛！' } /* v285 籃球明星換天空飛行員，id 沿用保留已購擁有與雲端相容 */,
    { id: 'vic-knight', player: 'Vic', name: '騎士鎧甲', price: 1000, rarity: 'rare', desc: '銀甲騎士，守護冒險島。' },
    { id: 'vic-tech',   player: 'Vic', name: '未來科技戰士', price: 1500, rarity: 'rare',   desc: '未來戰甲，霓虹光邊。' },
    { id: 'vic-explorer', player: 'Vic', name: '叢林探險家', price: 1800, rarity: 'rare',   desc: '水晶火把照亮寶藏之路！' },
    { id: 'vic-dragon', player: 'Vic', name: '龍皇戰袍', price: 3000, rarity: 'legend', desc: '傳說龍皇金光戰袍！' },
    { id: 'vic-thunder',  player: 'Vic', name: '雷霆戰神',   price: 3500, rarity: 'legend', desc: '傳說雷霆鎧甲，閃電長槍出擊！' },
    { id: 'vic-samurai',  player: 'Vic', name: '黃金武士',   price: 4000, rarity: 'legend', desc: '傳說黃金武士鎧甲，武士刀出鞘！' }
  ];
  const BY_ID = {};
  SUITS.forEach(s => { BY_ID[s.id] = s; });
  const DEFAULT_SUIT = { Ollie: 'ollie-street', '珊珊': 'shan-princess', Vic: 'vic-street' };

  /* v292 套裝金幣加成：獲勝結算轉盤抽到金幣時，依裝備中套裝稀有度判定。
     普通 10% ×1.5、稀有 20% ×1.5、傳說 30% ×2；預設套裝無加成。
     每張金幣卡各自判定（滿血 2 抽可各觸發一次）；免費轉盤不套用。
     v293 升星：1 星為基礎機率，每多 1 星機率 +5%、最高 5 星
     （普通最高 30%、稀有最高 40%、傳說最高 50%）。 */
  const COIN_BONUS = {
    common: { chance: 10, multiplier: 1.5 },
    rare: { chance: 20, multiplier: 1.5 },
    legend: { chance: 30, multiplier: 2 }
  };
  const MAX_STARS = 5;
  const STAR_CHANCE_BONUS = 5;
  function clampStars(stars) {
    const n = Math.floor(Number(stars) || 0);
    return Math.max(0, Math.min(MAX_STARS, n));
  }
  /* 有效星等：付費套裝已擁有至少 1 星（舊存檔無 suitStars 視為 1 星）；
     未擁有/預設套裝 0 星。 */
  function suitStarsOf(outfit, suitId) {
    const s = BY_ID[suitId];
    if (!s || s.price === 0 || !outfit) return 0;
    const owned = Array.isArray(outfit.ownedSuits) && outfit.ownedSuits.indexOf(suitId) >= 0;
    if (!owned) return 0;
    const raw = outfit.suitStars && typeof outfit.suitStars === 'object'
      ? outfit.suitStars[suitId] : undefined;
    return Math.max(1, clampStars(raw === undefined ? 1 : raw));
  }
  function starText(stars) {
    const n = clampStars(stars);
    return '★'.repeat(n) + '☆'.repeat(MAX_STARS - n);
  }
  function coinBonusForSuit(suit, stars) {
    const s = typeof suit === 'string' ? BY_ID[suit] : suit;
    const rule = s ? COIN_BONUS[s.rarity] : null;
    if (!rule) return null;
    const st = Math.max(1, clampStars(stars === undefined ? 1 : stars));
    return {
      chance: Math.min(100, rule.chance + (st - 1) * STAR_CHANCE_BONUS),
      baseChance: rule.chance, multiplier: rule.multiplier, rarity: s.rarity, stars: st
    };
  }
  /* rollValue 0~1（預設 Math.random）；回傳是否觸發與放大後金額（四捨五入整數金幣） */
  function rollCoinBonus(suit, baseAmount, rollValue, stars) {
    const s = typeof suit === 'string' ? BY_ID[suit] : suit;
    const base = Math.max(0, Math.round(Number(baseAmount) || 0));
    const rule = coinBonusForSuit(s, stars);
    const roll = (typeof rollValue === 'number' && isFinite(rollValue))
      ? Math.min(0.999999, Math.max(0, rollValue)) : Math.random();
    const triggered = !!(rule && roll * 100 < rule.chance);
    const multiplier = triggered ? rule.multiplier : 1;
    return {
      triggered,
      chance: rule ? rule.chance : 0,
      multiplier,
      baseAmount: base,
      amount: Math.round(base * multiplier),
      suitId: s ? s.id : null,
      suitName: s ? s.name : '',
      rarity: s ? s.rarity : 'default',
      stars: rule ? rule.stars : 0
    };
  }

  /* 舊單品價格表（v197-v201 共 84 件）：只供退幣遷移計算，不再販售 */
  const LEGACY_PRICES = {
    'b-top-flame-tee': 150, 'b-top-ocean-hoodie': 220, 'b-top-soccer-jersey': 180, 'b-top-dino-jacket': 300,
    'b-top-ninja-suit': 650, 'b-top-knight-armor': 900, 'b-top-dragon-robe': 2600, 'b-pants-denim': 120,
    'b-pants-check-shorts': 140, 'b-pants-sport': 160, 'b-pants-cargo': 200, 'b-pants-ninja': 550,
    'b-pants-knight': 850, 'b-pants-dragon-gold': 2200, 'b-shoes-canvas': 100, 'b-shoes-runner': 180,
    'b-shoes-skate': 220, 'b-shoes-hiking': 280, 'b-shoes-ninja-tabi': 600, 'b-shoes-jet': 800,
    'b-shoes-gold-boots': 2400, 'b-hair-spiky': 150, 'b-hair-cap': 180, 'b-hair-curly': 200,
    'b-hair-mohawk': 280, 'b-hair-silver': 700, 'b-hair-flame': 900, 'b-hair-super-gold': 2800,
    'b-eyes-round': 120, 'b-eyes-shades': 200, 'b-eyes-goggles': 260, 'b-eyes-star': 300,
    'b-eyes-pirate': 550, 'b-eyes-tech-visor': 750, 'b-eyes-dragon-gold': 2500, 'b-weapon-wood-sword': 150,
    'b-weapon-bat': 180, 'b-weapon-water-gun': 200, 'b-weapon-bow': 300, 'b-weapon-laser-gun': 850,
    'b-weapon-flame-sword': 950, 'b-weapon-holy-sword': 3000, 'g-top-floral-blouse': 150, 'g-top-pink-dress': 200,
    'g-top-sailor': 280, 'g-top-ballet-tutu': 300, 'g-top-ice-gown': 900, 'g-top-mermaid-gown': 1000,
    'g-top-star-queen': 3000, 'g-pants-denim-shorts': 120, 'g-pants-pink-pants': 160, 'g-pants-plaid-skirt': 220,
    'g-pants-rainbow-skirt': 280, 'g-pants-ice-skirt': 700, 'g-pants-mermaid-tail': 950, 'g-pants-star-tutu': 2300,
    'g-shoes-canvas': 100, 'g-shoes-sandals': 140, 'g-shoes-mary-jane': 180, 'g-shoes-ballet': 220,
    'g-shoes-ice-boots': 750, 'g-shoes-crystal': 900, 'g-shoes-star': 2400, 'g-hair-bow-band': 150,
    'g-hair-bun': 180, 'g-hair-twin-tails': 200, 'g-hair-long-curls': 280, 'g-hair-ice-braid': 800,
    'g-hair-rainbow': 950, 'g-hair-star-queen': 2700, 'g-eyes-round': 120, 'g-eyes-heart': 180,
    'g-eyes-flower': 240, 'g-eyes-butterfly': 300, 'g-eyes-star-shades': 600, 'g-eyes-gem': 700,
    'g-eyes-queen-diamond': 2600, 'g-weapon-bubble-gun': 180, 'g-weapon-heart-wand': 200, 'g-weapon-flower-staff': 280,
    'g-weapon-bow': 300, 'g-weapon-rainbow-wand': 850, 'g-weapon-ice-wand': 900, 'g-weapon-queen-staff': 3000
  };

  function normPlayer(player) {
    const p = String(player == null ? '' : player).trim();
    if (p === '珊珊' || p === 'shan' || p === 'g12') return '珊珊';
    if (p === 'Vic' || p === 'vic' || p === 'g3') return 'Vic';
    return 'Ollie';
  }
  function suitsFor(player) {
    const name = normPlayer(player);
    return SUITS.filter(s => s.player === name);
  }
  function suitById(id) { return BY_ID[id] || null; }
  function defaultSuitId(player) { return DEFAULT_SUIT[normPlayer(player)]; }

  /* 清洗套裝存檔：只留該玩家合法套裝、去重；equippedSuit 必須是預設或已擁有，否則回預設。
     legacyRefunded/legacyRefundCoins 原樣保留（退幣一次性標記，合併時取 OR/較大）。 */
  function normalizeOutfit(player, raw) {
    const name = normPlayer(player);
    const ownedSuits = [];
    const seen = new Set();
    const rawOwned = raw && Array.isArray(raw.ownedSuits) ? raw.ownedSuits : [];
    for (const id of rawOwned) {
      const s = BY_ID[id];
      if (!s || s.player !== name || s.price === 0 || seen.has(id)) continue;
      seen.add(id); ownedSuits.push(id);
    }
    // 管理員分配/收回（v290）：revokedSuits/suitGrantedAt 為 id→時間戳，較新者勝，
    // 讓收回能跨裝置傳播、之後重新分配/購買也能蓋過舊收回紀錄。
    const cleanTsMap = (m) => {
      const out = {};
      if (m && typeof m === 'object' && !Array.isArray(m)) {
        Object.keys(m).forEach(id => {
          const s = BY_ID[id];
          const ts = Math.max(0, Math.floor(Number(m[id]) || 0));
          if (s && s.player === name && s.price > 0 && ts > 0) out[id] = ts;
        });
      }
      return out;
    };
    const revokedSuits = cleanTsMap(raw && raw.revokedSuits);
    const suitGrantedAt = cleanTsMap(raw && raw.suitGrantedAt);
    for (let i = ownedSuits.length - 1; i >= 0; i--) {
      const id = ownedSuits[i];
      if ((revokedSuits[id] || 0) > (suitGrantedAt[id] || 0)) {
        ownedSuits.splice(i, 1); seen.delete(id);
      }
    }
    // v293 星等：只留該玩家付費套裝、夾 0~5（0=收回重置墓碑）；
    // 已擁有但星等被舊墓碑壓成 0、且之後有再分配/購買紀錄時回 1 星。
    const suitStarsAt = cleanTsMap(raw && raw.suitStarsAt);
    const suitStars = {};
    if (raw && raw.suitStars && typeof raw.suitStars === 'object' && !Array.isArray(raw.suitStars)) {
      Object.keys(raw.suitStars).forEach(id => {
        const s = BY_ID[id];
        if (!s || s.player !== name || s.price === 0) return;
        let n = clampStars(raw.suitStars[id]);
        if (n === 0 && seen.has(id) && (suitGrantedAt[id] || 0) > (suitStarsAt[id] || 0)) n = 1;
        suitStars[id] = n;
      });
    }
    let equippedSuit = raw && typeof raw.equippedSuit === 'string' ? raw.equippedSuit : null;
    const eq = equippedSuit ? BY_ID[equippedSuit] : null;
    if (!eq || eq.player !== name || (eq.price > 0 && !seen.has(equippedSuit))) {
      equippedSuit = DEFAULT_SUIT[name];
    }
    return {
      v: 2,
      ownedSuits,
      equippedSuit,
      revokedSuits, suitGrantedAt, suitStars, suitStarsAt,
      legacyRefunded: !!(raw && raw.legacyRefunded),
      legacyRefundCoins: Math.max(0, Math.floor(Number(raw && raw.legacyRefundCoins) || 0))
    };
  }

  /* 舊單品退幣金額：owned 內合法舊 id 價格總和（依玩家性別庫過濾，防偽造跨庫） */
  function legacyRefundFor(player, legacyOwned) {
    const name = normPlayer(player);
    const prefix = name === '珊珊' ? 'g-' : 'b-';
    const seen = new Set();
    let total = 0;
    (Array.isArray(legacyOwned) ? legacyOwned : []).forEach(id => {
      if (typeof id === 'string' && id.indexOf(prefix) === 0 &&
          Object.prototype.hasOwnProperty.call(LEGACY_PRICES, id) && !seen.has(id)) {
        seen.add(id);
        total += LEGACY_PRICES[id];
      }
    });
    return total;
  }

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }

  /* 套裝圖 data URI：首次用到才組裝並快取（lazy 解析），資料來自 js/suits-data.js */
  const imgCache = {};
  function suitImgSrc(suit) {
    if (!suit) return '';
    if (!imgCache[suit.id]) {
      const b64 = (window.SUIT_IMAGE_DATA || {})[suit.id] || '';
      imgCache[suit.id] = b64 ? 'data:image/webp;base64,' + b64 : '';
    }
    return imgCache[suit.id];
  }

  /* 3D 套裝圖 HTML：透明去背圖直接呈現（.suit-img，v203 起無羽化/screen）。
     opts.lazy=true → loading=lazy（商店非預設套裝）；預設/裝備中 eager。
     opts.suitId 可指定試穿套裝；否則依 outfit.equippedSuit。 */
  function renderAvatar(player, outfit, uid, opts) {
    const name = normPlayer(player);
    let suit = null;
    if (opts && opts.suitId) suit = BY_ID[opts.suitId];
    if (!suit && outfit && outfit.equippedSuit) suit = BY_ID[outfit.equippedSuit];
    if (!suit || suit.player !== name) suit = BY_ID[DEFAULT_SUIT[name]];
    const lazy = opts && opts.lazy;
    return `<span class="suit-figure" aria-hidden="true"><img class="suit-img" src="${suitImgSrc(suit)}" alt="" draggable="false" ${lazy ? 'loading="lazy" decoding="async"' : 'loading="eager"'}></span>`;
  }
  function renderSuitPreview(suit, opts) {
    const s = typeof suit === 'string' ? BY_ID[suit] : suit;
    if (!s) return '';
    const lazy = !opts || opts.lazy !== false;
    return `<img class="suit-img suit-preview-img" src="${suitImgSrc(s)}" alt="" draggable="false" ${lazy ? 'loading="lazy" decoding="async"' : 'loading="eager"'}>`;
  }

  window.Outfit = {
    SUITS, LEGACY_PRICES, COIN_BONUS, MAX_STARS, STAR_CHANCE_BONUS,
    suitsFor, suitById, defaultSuitId,
    clampStars, suitStarsOf, starText, coinBonusForSuit, rollCoinBonus,
    normalizeOutfit, legacyRefundFor, renderAvatar, renderSuitPreview, normPlayer
  };
})();
