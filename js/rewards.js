/* 獎勵經濟系統：字卡收集、融合兌換券、金幣、獎狀換金幣、每日賣場與 Google Sheet 同步 */
(function () {
  /* ==================== 可隨時微調的獎勵設定 ==================== */
  const CONFIG = {
    // 貼上你的 Google Apps Script 網頁應用程式網址（也可在遊戲內「⚙️ 雲端設定」貼上）
    SHEET_API_URL: 'https://script.google.com/macros/s/AKfycbx7830CDTnBzmMyp3eehy4IGZiK2Am67-4qVheJHcb5D_Z6S644AcW0iYr4DI99ef92KQ/exec',
    // 同步 token：必須與 Apps Script 指令碼屬性 SYNC_TOKEN 完全相同。
    // 它會出現在公開前端，只能擋隨機掃描／誤觸；後台密碼不在前端，存在 Apps Script 指令碼屬性。
    SYNC_TOKEN: '675875e1c73bf210fb39a5e94c4babb440536f01132f2324',

    // 5 種大獎與對應字卡（吃牛排、吃燒肉共用「吃」字卡）
    PRIZES: [
      { id: 'steak',     emoji: '🥩', name: '吃牛排', chars: ['吃', '牛', '排'] },
      { id: 'bbq',       emoji: '🥓', name: '吃燒肉', chars: ['吃', '燒', '肉'] },
      { id: 'haidilao',  emoji: '🍲', name: '海底撈', chars: ['海', '底', '撈'] },
      { id: 'shierduan', emoji: '🍲', name: '十二段', chars: ['十', '二', '段'] },
      { id: 'ipad',      emoji: '📱', name: 'iPad',   chars: ['I', 'P', 'A', 'D'] }
    ],

    // 寶箱三類掉落權重（目前均分 1:1:1，之後可隨時改數字例如 { card: 20, coin: 40, cert: 40 }）
    DROP_WEIGHTS: {
      card: 1,
      coin: 1,
      cert: 1
    },

    COIN_AMOUNTS: [10, 20, 30], // 抽到金幣時隨機給 10 / 20 / 30
    CERT_PRICE: 5,              // 1 張獎狀換 5 金幣
    SHOP_PRICE: 100,            // 每日賣場買 1 張字卡 100 金幣
    SELL_PRICE: 10,             // 賣出 1 張字卡換 10 金幣
    DAILY_SHOP_COUNT: 3,        // 每日賣場上架 3 張隨機字卡
    HOURLY_LIMIT: 5,            // 每個遊戲每小時最多玩 5 次
    TOTAL_HOURLY_LIMIT: 10,     // 1 小時內累計完成 10 次遊戲即暫停開放 1 小時
    HOURLY_WINDOW_MS: 60 * 60 * 1000,
    REST_LOCK_MS: 60 * 60 * 1000
  };

  // 所有不重複的 15 張字卡
  const ALL_CARDS = [...new Set(CONFIG.PRIZES.flatMap(p => p.chars))];

  // 查詢某字卡屬於哪些獎品
  function prizesForCard(ch) {
    return CONFIG.PRIZES.filter(p => p.chars.includes(ch));
  }

  /* ---------- 本機儲存與 Google Sheet 同步 ---------- */
  const LS_PREFIX = 'block_island_rewards_v1_';
  const LS_URL_KEY = 'block_island_sheet_url_v1';
  const LS_ADMIN_KEY = 'block_island_admin_cfg_v1';
  const PLAYERS = ['Ollie', '珊珊', 'Vic'];

  // v303：已公開怪獸（weight!==0，即 1–100 號）才是圖鑑原狀態；
  // 101–200 號 weight:0 未公開，圖鑑/後台/進度都不顯示不計數，戰鬥也不出現。
  // _dex 紀錄本身不刪，公開時把 weight 改 1 即自動出現並計入。
  function publishedMonsters() {
    return (window.MONSTERS || []).filter(m => m.weight !== 0);
  }

  function defaultCardWeights() {
    const map = {};
    ALL_CARDS.forEach(ch => { map[ch] = 10; });
    return map;
  }

  function defaultAdminConfig() {
    return {
      wheel: { card: 4, coin: 3, cert: 2 },
      feverChance: 15, // 滿血過關觸發全 9 格字卡 BONUS 機率（%）
      prices: { shop: CONFIG.SHOP_PRICE, sell: CONFIG.SELL_PRICE, cert: CONFIG.CERT_PRICE },
      limits: { Ollie: CONFIG.HOURLY_LIMIT, '珊珊': CONFIG.HOURLY_LIMIT, Vic: CONFIG.HOURLY_LIMIT },
      cooldown: { totalLimit: CONFIG.TOTAL_HOURLY_LIMIT, restMinutes: 60, windowMinutes: 60 },
      cardWeights: defaultCardWeights(),
      speech: {
        zhK: 0.80,
        zhOther: 0.90,
        frogK: 0.78,
        frogG12: 0.88,
        frogG3: 0.96,
        en: 0.85,
        phonics: 0.60
      }
    };
  }

  function normalizeAdminConfig(raw) {
    const def = defaultAdminConfig();
    const c = Object.assign({}, def, raw || {});
    c.wheel = Object.assign({}, def.wheel, (raw && raw.wheel) || {});
    c.wheel.card = Math.max(0, Math.min(9, Number(c.wheel.card) || 0));
    c.wheel.coin = Math.max(0, Math.min(9, Number(c.wheel.coin) || 0));
    c.wheel.cert = Math.max(0, Math.min(9, Number(c.wheel.cert) || 0));
    if (c.wheel.card + c.wheel.coin + c.wheel.cert === 0) c.wheel = def.wheel;
    const fc = raw && raw.feverChance !== undefined ? Number(raw.feverChance) : def.feverChance;
    c.feverChance = Number.isFinite(fc) ? Math.max(0, Math.min(100, fc)) : def.feverChance;
    c.prices = Object.assign({}, def.prices, (raw && raw.prices) || {});
    c.prices.shop = Math.max(1, Number(c.prices.shop) || def.prices.shop);
    c.prices.sell = Math.max(0, Number(c.prices.sell) || def.prices.sell);
    c.prices.cert = Math.max(0, Number(c.prices.cert) || def.prices.cert);
    c.limits = Object.assign({}, def.limits, (raw && raw.limits) || {});
    PLAYERS.forEach(p => {
      const v = Number(c.limits[p]);
      c.limits[p] = Number.isFinite(v) && v >= 0 ? Math.floor(v) : CONFIG.HOURLY_LIMIT;
    });
    c.cooldown = Object.assign({}, def.cooldown, (raw && raw.cooldown) || {});
    const cdNum = (v, min, max, d) => { const n = Number(v); return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.floor(n))) : d; };
    c.cooldown.totalLimit = cdNum(c.cooldown.totalLimit, 0, 99, def.cooldown.totalLimit);
    c.cooldown.restMinutes = cdNum(c.cooldown.restMinutes, 0, 1440, def.cooldown.restMinutes);
    c.cooldown.windowMinutes = cdNum(c.cooldown.windowMinutes, 5, 1440, def.cooldown.windowMinutes);
    c.cardWeights = Object.assign({}, def.cardWeights, (raw && raw.cardWeights) || {});
    let totalW = 0;
    ALL_CARDS.forEach(ch => {
      const v = Number(c.cardWeights[ch]);
      c.cardWeights[ch] = Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v * 10) / 10)) : 10;
      totalW += c.cardWeights[ch];
    });
    if (totalW <= 0) c.cardWeights = def.cardWeights;
    c.speech = Object.assign({}, def.speech, (raw && raw.speech) || {});
    Object.keys(def.speech).forEach(k => {
      const v = Number(c.speech[k]);
      c.speech[k] = Number.isFinite(v) ? Math.max(0.4, Math.min(1.5, Math.round(v * 100) / 100)) : def.speech[k];
    });
    return c;
  }

  function pickWeightedCard(excludeSet) {
    const cfg = getAdminConfig();
    const cw = cfg.cardWeights || {};
    const candidates = ALL_CARDS.filter(ch => (!excludeSet || !excludeSet.has(ch)) && (Number(cw[ch]) || 0) > 0);
    if (!candidates.length) {
      // 若排除後沒有權重>0的字卡，改從全部權重>0的字卡抽
      const fallback = ALL_CARDS.filter(ch => (Number(cw[ch]) || 0) > 0);
      const src = fallback.length ? fallback : ALL_CARDS;
      let sum = 0;
      src.forEach(ch => { sum += (Number(cw[ch]) || 1); });
      let r = Math.random() * sum;
      for (const ch of src) {
        r -= (Number(cw[ch]) || 1);
        if (r <= 0) return ch;
      }
      return src[src.length - 1];
    }
    let sum = 0;
    candidates.forEach(ch => { sum += Number(cw[ch]) || 0; });
    let r = Math.random() * sum;
    for (const ch of candidates) {
      r -= Number(cw[ch]) || 0;
      if (r <= 0) return ch;
    }
    return candidates[candidates.length - 1];
  }

  function getAdminConfig() {
    try {
      const txt = localStorage.getItem(LS_ADMIN_KEY);
      return txt ? normalizeAdminConfig(JSON.parse(txt)) : defaultAdminConfig();
    } catch (e) {
      return defaultAdminConfig();
    }
  }

  function getCooldown() { return getAdminConfig().cooldown; }

  function saveAdminConfig(cfg, logDetail) {
    const norm = normalizeAdminConfig(cfg);
    try { localStorage.setItem(LS_ADMIN_KEY, JSON.stringify(norm)); } catch (e) {}
    const st = defaultState();
    st.shopBought = { _adminCfg: norm };
    return pushToSheet('__CONFIG__', st, '管理員設定', logDetail || '更新後台設定', { admin: true });
  }

  async function syncAdminConfig() {
    const url = getApiUrl();
    if (!url) return getAdminConfig();
    try {
      const res = await fetch(`${url}?player=${encodeURIComponent('__CONFIG__')}&token=${encodeURIComponent(CONFIG.SYNC_TOKEN)}&_=${Date.now()}`);
      const data = await res.json();
      if (data && data.ok && data.state && data.state.shopBought && data.state.shopBought._adminCfg) {
        const norm = normalizeAdminConfig(data.state.shopBought._adminCfg);
        try { localStorage.setItem(LS_ADMIN_KEY, JSON.stringify(norm)); } catch (e) {}
        return norm;
      }
    } catch (e) {}
    return getAdminConfig();
  }

  function getApiUrl() {
    if (CONFIG.SHEET_API_URL) return CONFIG.SHEET_API_URL.trim();
    try { return (localStorage.getItem(LS_URL_KEY) || '').trim(); } catch (e) { return ''; }
  }
  function setApiUrl(url) {
    try { localStorage.setItem(LS_URL_KEY, (url || '').trim()); } catch (e) {}
  }

  /* ---------- 家長後台驗證（密碼只存在 Apps Script 指令碼屬性） ---------- */
  let adminSession = null; // { token, expiresAt }，只放記憶體，重新整理後需重新登入

  function isAdminSessionValid() {
    return !!(adminSession && adminSession.token && adminSession.expiresAt > Date.now());
  }

  async function verifyAdmin(password) {
    const url = getApiUrl();
    if (!url) return { ok: false, error: 'NO_API_URL', message: '尚未設定雲端同步網址，無法驗證後台密碼。' };
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'adminAuth', token: CONFIG.SYNC_TOKEN, password: String(password || '') })
      });
      const data = await res.json();
      if (data && data.ok && data.adminToken) {
        adminSession = { token: data.adminToken, expiresAt: Number(data.expiresAt) || (Date.now() + 30 * 60 * 1000) };
        return { ok: true };
      }
      adminSession = null;
      const messages = {
        BAD_PASSWORD: '密碼錯誤，請再試一次！',
        BAD_TOKEN: '同步驗證設定不一致，請確認 Apps Script 的 SYNC_TOKEN 設定。',
        SERVER_NOT_CONFIGURED: '雲端後端尚未完成安全設定（指令碼屬性未設定），請先完成部署步驟。'
      };
      return { ok: false, error: (data && data.error) || 'AUTH_FAILED', message: messages[data && data.error] || '驗證失敗，請稍後再試。' };
    } catch (e) {
      adminSession = null;
      return { ok: false, error: 'OFFLINE', message: '連不上雲端，無法驗證密碼。請確認網路後再試；孩子遊玩與本機存檔不受影響。' };
    }
  }

  function defaultState() {
    return { coins: 0, certs: 0, cards: {}, vouchers: [], shopBought: {}, updatedAt: '' };
  }

  function normalizeState(raw) {
    const s = Object.assign(defaultState(), raw || {});
    s.coins = Number(s.coins) || 0;
    s.certs = Number(s.certs) || 0;
    s.cards = (s.cards && typeof s.cards === 'object') ? s.cards : {};
    s.vouchers = Array.isArray(s.vouchers) ? s.vouchers : [];
    s.shopBought = (s.shopBought && typeof s.shopBought === 'object') ? s.shopBought : {};
    return s;
  }

  function loadLocal(player) {
    try {
      const txt = localStorage.getItem(LS_PREFIX + player);
      return txt ? normalizeState(JSON.parse(txt)) : defaultState();
    } catch (e) {
      return defaultState();
    }
  }

  function saveLocal(player, state) {
    try {
      localStorage.setItem(LS_PREFIX + player, JSON.stringify(state));
    } catch (e) {}
  }

  /* ---------- 每日任務／拯救進度雲端同步（v308） ----------
     每日進度同時存在 shopBought._daily，隨玩家存檔同步 Google Sheet；
     mi_daily_v1:<player>:<日期> 保留為本機快取與舊版遷移來源。
     合併規則：日期較新者勝；同一天清單取聯集、計數取較大、領獎取 OR，
     因此 A 設備完成的遊戲到 B 設備會出現，舊快照也不會把今日進度洗掉。 */
  const DAILY_ISLAND_IDS = ['math', 'idiom', 'en', 'brain', 'life'];
  function cleanDailyList(raw) {
    const out = [];
    (Array.isArray(raw) ? raw : []).forEach(v => {
      const key = String(v == null ? '' : v).trim();
      if (/^[A-Za-z][A-Za-z0-9]{0,39}$/.test(key) && out.indexOf(key) < 0 && out.length < 100) out.push(key);
    });
    return out;
  }
  function cleanDaily(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const date = String(raw.date || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    const won = {};
    DAILY_ISLAND_IDS.forEach(id => {
      won[id] = cleanDailyList(raw.wonGamesByIsland && raw.wonGamesByIsland[id]);
    });
    const clamp = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
    return {
      date,
      wonGamesByIsland: won,
      playedGames: cleanDailyList(raw.playedGames),
      perfectGames: cleanDailyList(raw.perfectGames),
      totalWins: clamp(raw.totalWins, 1000),
      totalCorrectEst: clamp(raw.totalCorrectEst, 10000),
      rescue3Claimed: !!raw.rescue3Claimed,
      questChestClaimed: !!raw.questChestClaimed,
      updatedAt: Math.max(0, Math.floor(Number(raw.updatedAt) || 0))
    };
  }
  function mergeDaily(aRaw, bRaw) {
    const a = cleanDaily(aRaw);
    const b = cleanDaily(bRaw);
    if (!a) return b;
    if (!b) return a;
    if (a.date !== b.date) return a.date > b.date ? a : b;
    const union = (x, y) => cleanDailyList([].concat(x || [], y || []));
    const won = {};
    DAILY_ISLAND_IDS.forEach(id => { won[id] = union(a.wonGamesByIsland[id], b.wonGamesByIsland[id]); });
    return {
      date: a.date,
      wonGamesByIsland: won,
      playedGames: union(a.playedGames, b.playedGames),
      perfectGames: union(a.perfectGames, b.perfectGames),
      totalWins: Math.max(a.totalWins, b.totalWins),
      totalCorrectEst: Math.max(a.totalCorrectEst, b.totalCorrectEst),
      rescue3Claimed: !!(a.rescue3Claimed || b.rescue3Claimed),
      questChestClaimed: !!(a.questChestClaimed || b.questChestClaimed),
      updatedAt: Math.max(a.updatedAt || 0, b.updatedAt || 0)
    };
  }
  function dailyHasProgress(d) {
    const clean = cleanDaily(d);
    if (!clean) return false;
    return clean.playedGames.length > 0 || clean.perfectGames.length > 0 ||
      clean.totalWins > 0 || clean.totalCorrectEst > 0 ||
      clean.rescue3Claimed || clean.questChestClaimed ||
      DAILY_ISLAND_IDS.some(id => clean.wonGamesByIsland[id].length > 0);
  }

  /* ---------- 3D 套裝商店存檔（v202）：shopBought._outfit v2 ----------
     結構：{ v:2, ownedSuits:[suitId], equippedSuit:suitId,
             suitStars:{suitId:0~5}, suitStarsAt:{suitId:ts}（v293 升星）,
             weaponUnlocked:{suitId:0|1}, weaponAt:{suitId:ts}（v295 武器解鎖：付費套裝
             先擁有才能花套裝價 2/3 取整解鎖武器，未解鎖顯示無武器版）, legacyRefunded:bool,
             legacyRefundCoins:n, legacyOwned?:[舊單品id]（未退幣前暫存）, updatedAt }
     舊單品商店（v197-v201）已買單品一次性全額退幣：legacyOwned 價格總和加回金幣後
     標記 legacyRefunded 並清除 legacyOwned；合併時 refunded 取 OR、絕不重複退。
     目錄/清洗在 js/outfit.js，rewards.js 先載入，故呼叫當下 lazy 取 window.Outfit。 */
  const testOutfits = {}; // 54088 測試造型：只放記憶體，不寫 localStorage/雲端

  function outfitApi() {
    return (window.Outfit && window.Outfit.normalizeOutfit && window.Outfit.suitById) ? window.Outfit : null;
  }
  function canonicalPlayer(player) {
    const p = String(player == null ? '' : player).trim();
    if (PLAYERS.indexOf(p) >= 0) return p;
    if (p === 'shan' || p === 'g12') return '珊珊';
    if (p === 'vic' || p === 'g3') return 'Vic';
    if (p === 'k') return 'Ollie';
    return null;
  }
  function emptyOutfit(player) {
    const api = outfitApi();
    const name = canonicalPlayer(player);
    return {
      v: 2, ownedSuits: [], suitStars: {}, suitStarsAt: {}, weaponUnlocked: {}, weaponAt: {},
      equippedSuit: api && name ? api.defaultSuitId(name) : null,
      legacyRefunded: false, legacyRefundCoins: 0
    };
  }
  // 清洗 _outfit（含 updatedAt 與未退幣的舊單品清單）；raw 不是物件回 null
  function cleanOutfitRaw(player, raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const ts = Math.max(0, Number(raw.updatedAt) || 0);
    const api = outfitApi();
    const name = canonicalPlayer(player);
    let base;
    if (api && name) {
      base = api.normalizeOutfit(name, raw);
    } else {
      const ownedSuits = [];
      (Array.isArray(raw.ownedSuits) ? raw.ownedSuits : []).forEach(id => {
        if (typeof id === 'string' && /^(ollie|shan|vic)-[a-z]+$/.test(id) &&
            ownedSuits.indexOf(id) < 0 && ownedSuits.length < 10) ownedSuits.push(id); // v297 含新年限定共 10 套付費
      });
      base = {
        v: 2, ownedSuits,
        revokedSuits: (raw.revokedSuits && typeof raw.revokedSuits === 'object') ? raw.revokedSuits : {},
        suitGrantedAt: (raw.suitGrantedAt && typeof raw.suitGrantedAt === 'object') ? raw.suitGrantedAt : {},
        suitStars: (raw.suitStars && typeof raw.suitStars === 'object') ? raw.suitStars : {},
        suitStarsAt: (raw.suitStarsAt && typeof raw.suitStarsAt === 'object') ? raw.suitStarsAt : {},
        weaponUnlocked: (raw.weaponUnlocked && typeof raw.weaponUnlocked === 'object') ? raw.weaponUnlocked : {},
        weaponAt: (raw.weaponAt && typeof raw.weaponAt === 'object') ? raw.weaponAt : {},
        equippedSuit: typeof raw.equippedSuit === 'string' ? raw.equippedSuit : null,
        legacyRefunded: !!raw.legacyRefunded,
        legacyRefundCoins: Math.max(0, Math.floor(Number(raw.legacyRefundCoins) || 0))
      };
    }
    const out = Object.assign({}, base, { updatedAt: ts });
    if (!out.legacyRefunded) {
      // 舊格式 owned 或暫存 legacyOwned：保留到退幣完成，避免合併/同步把退幣資格洗掉
      const legacySrc = Array.isArray(raw.legacyOwned) ? raw.legacyOwned
        : (Array.isArray(raw.owned) ? raw.owned : []);
      const legacyOwned = [];
      legacySrc.forEach(id => {
        if (typeof id === 'string' && /^[bg]-(top|pants|shoes|hair|eyes|weapon)-/.test(id) &&
            legacyOwned.indexOf(id) < 0 && legacyOwned.length < 200) legacyOwned.push(id);
      });
      if (legacyOwned.length) out.legacyOwned = legacyOwned;
      else if (raw.owned || raw.equipped) out.legacyOwned = []; // 舊格式但沒買過：待標記完成遷移
    }
    return out;
  }
  /* _outfit 合併：ownedSuits 聯集、equippedSuit 依 updatedAt 較新者、
     legacyRefunded 取 OR（任一邊退過就不再退）、legacyRefundCoins 取較大、
     未退幣時 legacyOwned 取聯集。 */
  function mergeOutfitMeta(targetSb, srcSb, player) {
    const src = cleanOutfitRaw(player, srcSb && srcSb._outfit);
    if (!src) return false;
    const tgt = cleanOutfitRaw(player, targetSb._outfit);
    if (!tgt) {
      const hasData = src.ownedSuits.length > 0 || src.updatedAt > 0 || src.legacyRefunded ||
        Object.keys(src.suitStars || {}).length > 0 ||
        Object.keys(src.weaponUnlocked || {}).length > 0 ||
        (src.legacyOwned && src.legacyOwned.length > 0);
      if (!hasData) return false;
      targetSb._outfit = src;
      return true;
    }
    const ownedSuits = tgt.ownedSuits.slice();
    src.ownedSuits.forEach(id => { if (ownedSuits.indexOf(id) < 0) ownedSuits.push(id); });
    const mergeTsMap = (a, b) => {
      const out = Object.assign({}, a || {});
      Object.keys(b || {}).forEach(id => { out[id] = Math.max(Number(out[id]) || 0, Number(b[id]) || 0); });
      return out;
    };
    const revokedSuits = mergeTsMap(tgt.revokedSuits, src.revokedSuits);
    const suitGrantedAt = mergeTsMap(tgt.suitGrantedAt, src.suitGrantedAt);
    // v293 星等合併：逐套以 suitStarsAt 較新者勝（收回重置墓碑不被舊快照復活），
    // 時間相同取較高星等；舊後端丟棄星等時本機星等保留。
    const suitStars = {}, suitStarsAt = {};
    const starIds = new Set([].concat(
      Object.keys(tgt.suitStars || {}), Object.keys(src.suitStars || {}),
      Object.keys(tgt.suitStarsAt || {}), Object.keys(src.suitStarsAt || {})));
    starIds.forEach(id => {
      const tAt = Number((tgt.suitStarsAt || {})[id]) || 0;
      const sAt = Number((src.suitStarsAt || {})[id]) || 0;
      const tN = (tgt.suitStars || {})[id], sN = (src.suitStars || {})[id];
      const pickSrc = sAt > tAt || (sAt === tAt && (Number(sN) || 0) > (Number(tN) || 0));
      const n = pickSrc ? sN : tN;
      if (n !== undefined) suitStars[id] = n;
      const at = Math.max(tAt, sAt);
      if (at > 0) suitStarsAt[id] = at;
    });
    // v295 武器合併：逐套以 weaponAt 較新者勝（收回墓碑 0 不被舊快照復活），
    // 時間相同取已解鎖（1）；舊後端丟棄武器欄位時本機武器保留。
    const weaponUnlocked = {}, weaponAt = {};
    const weaponIds = new Set([].concat(
      Object.keys(tgt.weaponUnlocked || {}), Object.keys(src.weaponUnlocked || {}),
      Object.keys(tgt.weaponAt || {}), Object.keys(src.weaponAt || {})));
    weaponIds.forEach(id => {
      const tAt = Number((tgt.weaponAt || {})[id]) || 0;
      const sAt = Number((src.weaponAt || {})[id]) || 0;
      const tN = (tgt.weaponUnlocked || {})[id], sN = (src.weaponUnlocked || {})[id];
      const pickSrc = sAt > tAt || (sAt === tAt && Number(sN) === 1 && Number(tN) !== 1);
      const n = pickSrc ? sN : tN;
      if (n !== undefined) weaponUnlocked[id] = Number(n) === 1 ? 1 : 0;
      const at = Math.max(tAt, sAt);
      if (at > 0) weaponAt[id] = at;
    });
    const refunded = !!(tgt.legacyRefunded || src.legacyRefunded);
    // v291：updatedAt 相同時 src（本機最新）裝備優先。舊後端未重部署時會丟棄
    // 新套裝、把 equippedSuit 清洗回預設，但 updatedAt 照樣保留購買時間；
    // 若平手讓雲端（tgt）勝，選單先渲染新造型、同步後戰鬥卻讀回預設造型。
    const srcEqOwned = src.equippedSuit &&
      (ownedSuits.indexOf(src.equippedSuit) >= 0 ||
        (outfitApi() && outfitApi().defaultSuitId(canonicalPlayer(player)) === src.equippedSuit));
    const merged = {
      v: 2,
      ownedSuits, revokedSuits, suitGrantedAt, suitStars, suitStarsAt, weaponUnlocked, weaponAt,
      equippedSuit: (src.updatedAt >= tgt.updatedAt && srcEqOwned)
        ? src.equippedSuit : tgt.equippedSuit,
      legacyRefunded: refunded,
      legacyRefundCoins: Math.max(tgt.legacyRefundCoins || 0, src.legacyRefundCoins || 0),
      updatedAt: Math.max(src.updatedAt, tgt.updatedAt)
    };
    if (!refunded) {
      const legacyOwned = (tgt.legacyOwned || []).slice();
      (src.legacyOwned || []).forEach(id => {
        if (legacyOwned.indexOf(id) < 0 && legacyOwned.length < 200) legacyOwned.push(id);
      });
      if (legacyOwned.length || tgt.legacyOwned || src.legacyOwned) merged.legacyOwned = legacyOwned;
    }
    const api = outfitApi();
    const name = canonicalPlayer(player);
    let final = merged;
    if (api && name) {
      const n = api.normalizeOutfit(name, merged);
      final = Object.assign({}, n, { updatedAt: merged.updatedAt });
      if (merged.legacyOwned) final.legacyOwned = merged.legacyOwned;
    }
    if (JSON.stringify(final) === JSON.stringify(tgt)) return false;
    targetSb._outfit = final;
    return true;
  }
  /* 一次性退幣遷移：舊單品全額退還。回傳退幣金額（0＝無需退/已退）。
     只在真實存檔執行；呼叫端負責 saveLocal/pushToSheet（或傳入 push=true 代勞）。 */
  function applyLegacyRefund(name, st) {
    const api = outfitApi();
    if (!api || !name || !st.shopBought) return 0;
    const clean = cleanOutfitRaw(name, st.shopBought._outfit);
    if (!clean || clean.legacyRefunded || !clean.legacyOwned) return 0;
    const refund = api.legacyRefundFor(name, clean.legacyOwned);
    st.coins = (Number(st.coins) || 0) + refund;
    st.shopBought._outfit = {
      v: 2, ownedSuits: clean.ownedSuits, equippedSuit: clean.equippedSuit,
      revokedSuits: clean.revokedSuits || {}, suitGrantedAt: clean.suitGrantedAt || {},
      suitStars: clean.suitStars || {}, suitStarsAt: clean.suitStarsAt || {},
      weaponUnlocked: clean.weaponUnlocked || {}, weaponAt: clean.weaponAt || {},
      legacyRefunded: true, legacyRefundCoins: refund,
      updatedAt: Math.max(Date.now(), (clean.updatedAt || 0) + 1)
    };
    return refund;
  }

  function mergeProtectedMeta(targetState, sourceState, player) {
    if (!targetState || !sourceState) return false;
    if (!targetState.shopBought || typeof targetState.shopBought !== 'object') targetState.shopBought = {};
    const srcSb = (sourceState.shopBought && typeof sourceState.shopBought === 'object') ? sourceState.shopBought : {};
    let changed = false;

    // 合併怪獸圖鑑 _dex（永遠取較大擊敗數，絕不遺失已解鎖怪獸）
    const srcDex = (srcSb._dex && typeof srcSb._dex === 'object') ? srcSb._dex : {};
    if (Object.keys(srcDex).length > 0) {
      if (!targetState.shopBought._dex || typeof targetState.shopBought._dex !== 'object') {
        targetState.shopBought._dex = {};
      }
      Object.keys(srcDex).forEach(id => {
        const sv = Number(srcDex[id]) || 0;
        const tv = Number(targetState.shopBought._dex[id]) || 0;
        if (sv > tv) {
          targetState.shopBought._dex[id] = sv;
          changed = true;
        }
      });
    }

    // 合併 _dexClaimed（永遠取較大值）
    const sc = Number(srcSb._dexClaimed) || 0;
    const tc = Number(targetState.shopBought._dexClaimed) || 0;
    if (sc > tc) {
      targetState.shopBought._dexClaimed = sc;
      changed = true;
    }

    // 合併休息鎖定 _restUntil；管理員 reset（_cooldownResetAt）之後的舊鎖定不復活
    const resetAt = Math.max(Number(srcSb._cooldownResetAt) || 0,
      Number(targetState.shopBought._cooldownResetAt) || 0);
    if (resetAt > (Number(targetState.shopBought._cooldownResetAt) || 0)) {
      targetState.shopBought._cooldownResetAt = resetAt;
      changed = true;
    }
    const sr = Number(srcSb._restUntil) || 0;
    const srSet = Number(srcSb._restSetAt) || 0;
    const tr = Number(targetState.shopBought._restUntil) || 0;
    const trSet = Number(targetState.shopBought._restSetAt) || 0;
    if (tr && trSet && trSet <= resetAt) {
      delete targetState.shopBought._restUntil;
      delete targetState.shopBought._restSetAt;
      changed = true;
    }
    if (sr > tr && sr > Date.now() && !(resetAt && srSet <= resetAt)) {
      targetState.shopBought._restUntil = sr;
      if (srSet) targetState.shopBought._restSetAt = srSet;
      changed = true;
    }

    // 合併出戰夥伴 _partner（若目標尚未設定，保留來源設定）
    if (!targetState.shopBought._partner && srcSb._partner) {
      targetState.shopBought._partner = String(srcSb._partner);
      changed = true;
    }

    // 合併扭蛋道具 _items 與保底 _gachaPity（以時間戳記 _itemsUpdatedAt 較新者為準）
    const sItemTs = Number(srcSb._itemsUpdatedAt) || 0;
    const tItemTs = Number(targetState.shopBought._itemsUpdatedAt) || 0;
    if (sItemTs > tItemTs && srcSb._items && typeof srcSb._items === 'object') {
      targetState.shopBought._items = Object.assign({}, srcSb._items);
      targetState.shopBought._gachaPity = Number(srcSb._gachaPity) || 0;
      targetState.shopBought._itemsUpdatedAt = sItemTs;
      changed = true;
    }

    // 合併累計遊玩次數 _playCounts（每款取較大值，雲端舊快照不洗掉統計）
    const srcCounts = (srcSb._playCounts && typeof srcSb._playCounts === 'object') ? srcSb._playCounts : {};
    if (Object.keys(srcCounts).length > 0) {
      if (!targetState.shopBought._playCounts || typeof targetState.shopBought._playCounts !== 'object') {
        targetState.shopBought._playCounts = {};
      }
      Object.keys(srcCounts).forEach(k => {
        const sv = srcCounts[k] || {};
        const tv = targetState.shopBought._playCounts[k] || {};
        const sc2 = Number(sv.count) || 0;
        const tc2 = Number(tv.count) || 0;
        if (sc2 > tc2) {
          targetState.shopBought._playCounts[k] = {
            count: sc2,
            name: sv.name || tv.name || k,
            lastAt: Math.max(Number(sv.lastAt) || 0, Number(tv.lastAt) || 0)
          };
          changed = true;
        }
      });
    }

    // 合併每日任務／拯救進度 _daily（v308：同日聯集/取大/OR，舊快照不洗掉今日已挑戰）
    const mergedDaily = mergeDaily(targetState.shopBought._daily, srcSb._daily);
    if (mergedDaily && JSON.stringify(mergedDaily) !== JSON.stringify(cleanDaily(targetState.shopBought._daily))) {
      targetState.shopBought._daily = mergedDaily;
      changed = true;
    }

    // 合併造型 _outfit（owned 聯集、equipped 依 updatedAt；舊雲端快照不能洗掉已買造型）
    if (mergeOutfitMeta(targetState.shopBought, srcSb, player)) changed = true;
    return changed;
  }

  let syncStatus = { state: 'idle', msg: '' };
  const pushQueues = {};

  async function syncFromSheet(player) {
    const url = getApiUrl();
    if (!url) return loadLocal(player);
    syncStatus = { state: 'syncing', msg: '同步中...' };
    try {
      const res = await fetch(`${url}?player=${encodeURIComponent(player)}&token=${encodeURIComponent(CONFIG.SYNC_TOKEN)}&_=${Date.now()}`);
      const data = await res.json();
      if (data && data.ok && data.state) {
        const remote = normalizeState(data.state);
        const local = loadLocal(player);
        // v308：舊版只存在 mi_daily_v1 的今日進度先遷移進玩家存檔，之後才會上雲端
        const migratedDaily = loadDaily(player);
        if (dailyHasProgress(migratedDaily)) {
          if (!local.shopBought || typeof local.shopBought !== 'object') local.shopBought = {};
          local.shopBought._daily = mergeDaily(local.shopBought._daily, migratedDaily);
        }
        // 如果雲端從沒寫過資料但本機已有資料，先保留本機並推上去
        const remoteEmpty = !remote.updatedAt && remote.coins === 0 && remote.certs === 0 &&
          Object.keys(remote.cards).length === 0 && remote.vouchers.length === 0;
        const localHasData = local.coins > 0 || local.certs > 0 ||
          Object.keys(local.cards).length > 0 || local.vouchers.length > 0 ||
          Object.keys((local.shopBought && local.shopBought._dex) || {}).length > 0 ||
          (((local.shopBought && local.shopBought._outfit) || {}).ownedSuits || []).length > 0 ||
          (((local.shopBought && local.shopBought._outfit) || {}).legacyOwned || []).length > 0 ||
          (((local.shopBought && local.shopBought._outfit) || {}).owned || []).length > 0 ||
          dailyHasProgress(local.shopBought && local.shopBought._daily);
        if (remoteEmpty && localHasData) {
          pushToSheet(player, local, '初始化同步', '從本機上傳現有資料');
          syncStatus = { state: 'ok', msg: '已同步至 Google Sheet' };
          return local;
        }
        // 將本機已解鎖的怪獸圖鑑、造型與領獎紀錄合併進雲端資料，避免舊雲端快照覆蓋新進度！
        // （舊後端未重部署時雲端沒有 _outfit，靠這裡把本機造型合併回來，不被洗掉）
        const mergedLocalIn = mergeProtectedMeta(remote, local, player);
        const refundCoins = applyLegacyRefund(canonicalPlayer(player), remote);
        saveLocal(player, remote);
        if (mergedLocalIn || refundCoins > 0) {
          pushToSheet(player, remote, refundCoins > 0 ? '造型退幣遷移' : '圖鑑同步補傳',
            refundCoins > 0 ? `舊單品商店全額退幣 ${refundCoins} 金幣，改賣 3D 套裝` : '補傳本機最新怪獸圖鑑/造型紀錄');
        }
        syncStatus = { state: 'ok', msg: '已與 Google Sheet 同步' };
        return remote;
      }
    } catch (e) {
      syncStatus = { state: 'err', msg: '離線模式（本機暫存）' };
    }
    return loadLocal(player);
  }

  function pushToSheet(player, state, logAction, logDetail, options) {
    const forceDex = options && options.forceOverwriteDex;
    if (!forceDex) {
      // 寫入前先與目前本機最新圖鑑/休息紀錄合併，防止並發請求互相覆蓋
      const curLocal = loadLocal(player);
      mergeProtectedMeta(state, curLocal, player);
    }
    // v308：任何存檔推送都帶上目前每日進度，避免只推圖鑑/金幣時漏掉今日已挑戰
    if (player !== '__CONFIG__' && !(window.App && App.state && App.state.testMode)) {
      const daily = loadDaily(player);
      if (dailyHasProgress(daily)) {
        if (!state.shopBought || typeof state.shopBought !== 'object') state.shopBought = {};
        state.shopBought._daily = mergeDaily(state.shopBought._daily, daily);
      }
    }
    saveLocal(player, state);
    const url = getApiUrl();
    if (!url) return Promise.resolve(false);
    syncStatus = { state: 'syncing', msg: '儲存至雲端...' };
    const snapshot = JSON.stringify({
      action: 'sync',
      token: CONFIG.SYNC_TOKEN,
      player, state, logAction, logDetail,
      admin: !!(options && options.admin),
      adminToken: (options && options.admin && isAdminSessionValid()) ? adminSession.token : undefined,
      forceOverwriteDex: !!forceDex
    });
    const prev = pushQueues[player] || Promise.resolve(true);
    const task = prev.then(() =>
      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: snapshot
      })
        .then(r => r.json())
        .then(d => {
          if (d && d.ok) {
            // 只更新 updatedAt，保留最新 localStorage 中的 _dex / _dexClaimed / _restUntil
            const latest = loadLocal(player);
            latest.updatedAt = d.updatedAt || new Date().toISOString();
            if (forceDex) {
              if (!latest.shopBought) latest.shopBought = {};
              const ssb = state.shopBought || {};
              latest.shopBought._dex = ssb._dex || {};
              latest.shopBought._dexClaimed = Number(ssb._dexClaimed) || 0;
            } else {
              mergeProtectedMeta(latest, state, player);
            }
            saveLocal(player, latest);
            syncStatus = { state: 'ok', msg: '已同步至 Google Sheet' };
            // 伺服器增幅截斷（多半是離線累積）：用最新本機狀態自動補送分批追上，不影響遊玩
            const retry = (options && options._clampRetry) || 0;
            if (d.clamped && d.clamped.length && retry < 20 && player !== '__CONFIG__') {
              return pushToSheet(player, loadLocal(player), '同步補送', '離線進度分批同步', { _clampRetry: retry + 1 });
            }
            return true;
          }
          syncStatus = { state: 'err', msg: d && d.error === 'ADMIN_AUTH_REQUIRED'
            ? '管理員驗證已失效，雲端未更新（本機已保留）'
            : '雲端同步失敗（本機已保留）' };
          return false;
        })
        .catch(() => {
          syncStatus = { state: 'err', msg: '離線模式（本機暫存）' };
          return false;
        })
    );
    pushQueues[player] = task;
    return task;
  }

  /* ---------- 3D 套裝商店 API（v202） ----------
     opts.test=true（54088）：無限金幣、只改記憶體 testOutfits，不寫 localStorage/雲端；
     未傳 opts.test 時自動跟隨 App.state.testMode。回傳 { ok, code, reason, coins, outfit, test }。 */
  function isOutfitTest(opts) {
    if (opts && opts.test !== undefined) return !!opts.test;
    return !!(window.App && App.state && App.state.testMode);
  }
  function getTestOutfit(name) {
    if (!testOutfits[name]) {
      testOutfits[name] = Object.assign(emptyOutfit(name), { legacyRefunded: true, updatedAt: 0 });
    }
    return testOutfits[name];
  }
  function outfitView(name, raw) {
    const api = outfitApi();
    if (!api) return emptyOutfit(name);
    const n = api.normalizeOutfit(name, raw);
    return {
      v: 2, ownedSuits: n.ownedSuits.slice(), equippedSuit: n.equippedSuit,
      revokedSuits: Object.assign({}, n.revokedSuits), suitGrantedAt: Object.assign({}, n.suitGrantedAt),
      suitStars: Object.assign({}, n.suitStars), suitStarsAt: Object.assign({}, n.suitStarsAt),
      weaponUnlocked: Object.assign({}, n.weaponUnlocked), weaponAt: Object.assign({}, n.weaponAt),
      legacyRefunded: n.legacyRefunded, legacyRefundCoins: n.legacyRefundCoins
    };
  }
  function notifyOutfitChanged() {
    try { window.dispatchEvent(new Event('outfit-changed')); } catch (e) {}
  }
  function getOutfit(player, opts) {
    const name = canonicalPlayer(player);
    if (!name || !outfitApi()) return emptyOutfit(player);
    if (isOutfitTest(opts)) return outfitView(name, getTestOutfit(name));
    const st = loadLocal(name);
    const hadLegacy = !!(st.shopBought && st.shopBought._outfit &&
      !st.shopBought._outfit.legacyRefunded &&
      (st.shopBought._outfit.legacyOwned || st.shopBought._outfit.owned));
    const refund = applyLegacyRefund(name, st); // 舊單品全額退幣（一次性）
    if (hadLegacy) {
      saveLocal(name, st);
      pushToSheet(name, st, '造型退幣遷移', `舊單品商店全額退幣 ${refund} 金幣，改賣 3D 套裝`);
    }
    return outfitView(name, st.shopBought && st.shopBought._outfit);
  }
  function resetTestOutfit(player) {
    const name = canonicalPlayer(player);
    if (name) delete testOutfits[name];
    return getOutfit(player, { test: true });
  }
  function buySuit(player, suitId, opts) {
    const name = canonicalPlayer(player);
    const test = isOutfitTest(opts);
    const fail = (code, reason, coins, outfit) =>
      ({ ok: false, code, reason, coins: coins || 0, outfit: outfit || emptyOutfit(player), test });
    if (!name) return fail('BAD_PLAYER', '未知玩家');
    const api = outfitApi();
    if (!api) return fail('NO_CATALOG', '造型目錄尚未載入，請重新整理頁面', loadLocal(name).coins);
    const suit = api.suitById(suitId);
    if (!suit) return fail('NOT_FOUND', '找不到這套造型', loadLocal(name).coins, getOutfit(name, opts));
    if (suit.player !== name) return fail('WRONG_PLAYER', '這套造型是別人的專屬喔', loadLocal(name).coins, getOutfit(name, opts));
    if (suit.price === 0) return equipSuit(name, suit.id, opts); // 預設免費直接裝備
    // v297 新年限定：過期不可買；已擁有重複購買只裝備、不扣款不升星
    if (api.suitAvailable && !api.suitAvailable(suit)) {
      return fail('LIMITED_EXPIRED', '🧧 新年限定套裝已經結束囉', loadLocal(name).coins, getOutfit(name, opts));
    }
    if (suit.limited && getOutfit(name, opts).ownedSuits.indexOf(suit.id) >= 0) {
      return equipSuit(name, suit.id, opts);
    }
    if (test) {
      const t = getTestOutfit(name);
      const view = outfitView(name, t);
      const ownedAlready = view.ownedSuits.indexOf(suit.id) >= 0;
      const curStars = api.suitStarsOf(view, suit.id);
      if (ownedAlready && curStars >= api.MAX_STARS) {
        return fail('MAX_STARS', `「${suit.name}」已經 ${api.MAX_STARS} 星滿星囉`, loadLocal(name).coins, view);
      }
      const nextStars = suit.limited ? 0 : (ownedAlready ? curStars + 1 : 1); // v297 限定不升星
      const nowTs = Math.max(Date.now(), (t.updatedAt || 0) + 1);
      t.ownedSuits = ownedAlready ? view.ownedSuits : view.ownedSuits.concat(suit.id);
      t.suitStars = Object.assign({}, view.suitStars, { [suit.id]: nextStars });
      t.suitStarsAt = Object.assign({}, view.suitStarsAt, { [suit.id]: nowTs });
      t.weaponUnlocked = view.weaponUnlocked; t.weaponAt = view.weaponAt;
      t.equippedSuit = suit.id;
      t.updatedAt = nowTs;
      notifyOutfitChanged();
      return { ok: true, code: '', reason: '', coins: loadLocal(name).coins, price: 0, item: suit, suit,
        starPrice: ownedAlready ? api.starPriceForSuit(suit) : 0,
        stars: nextStars, upgraded: ownedAlready, outfit: outfitView(name, t), test: true };
    }
    const st = loadLocal(name);
    applyLegacyRefund(name, st);
    const view = outfitView(name, st.shopBought && st.shopBought._outfit);
    const ownedAlready = view.ownedSuits.indexOf(suit.id) >= 0;
    const curStars = api.suitStarsOf(view, suit.id);
    if (ownedAlready && curStars >= api.MAX_STARS) {
      return fail('MAX_STARS', `「${suit.name}」已經 ${api.MAX_STARS} 星滿星囉`, st.coins, view);
    }
    // v298：首次購買收原價，已擁有重購升星收半價（取整數）
    const chargePrice = ownedAlready ? api.starPriceForSuit(suit) : suit.price;
    if (st.coins < chargePrice) {
      return fail('INSUFFICIENT_COINS', `金幣不夠（需要 ${chargePrice} 金幣，目前 ${st.coins} 金幣）`, st.coins, view);
    }
    const prevTs = Number(st.shopBought && st.shopBought._outfit && st.shopBought._outfit.updatedAt) || 0;
    st.coins -= chargePrice;
    if (!st.shopBought || typeof st.shopBought !== 'object') st.shopBought = {};
    const ownedSuits = ownedAlready ? view.ownedSuits : view.ownedSuits.concat(suit.id);
    const nextStars = suit.limited ? 0 : (ownedAlready ? curStars + 1 : 1); // v297 限定不升星
    const nowTs = Math.max(Date.now(), prevTs + 1);
    st.shopBought._outfit = {
      v: 2, ownedSuits, equippedSuit: suit.id, // 買完/升星完自動裝備
      revokedSuits: view.revokedSuits || {},
      suitGrantedAt: Object.assign({}, view.suitGrantedAt, { [suit.id]: nowTs }),
      suitStars: Object.assign({}, view.suitStars, { [suit.id]: nextStars }),
      suitStarsAt: Object.assign({}, view.suitStarsAt, { [suit.id]: nowTs }),
      weaponUnlocked: view.weaponUnlocked || {}, weaponAt: view.weaponAt || {},
      legacyRefunded: true, legacyRefundCoins: view.legacyRefundCoins || 0,
      updatedAt: nowTs
    };
    saveLocal(name, st);
    notifyOutfitChanged();
    pushToSheet(name, st, '造型商店', ownedAlready
      ? `套裝「${suit.name}」升到 ${nextStars} 星，花費 ${chargePrice} 金幣（升星半價）`
      : `購買套裝「${suit.name}」花費 ${chargePrice} 金幣`);
    return {
      ok: true, code: '', reason: '', coins: st.coins, price: chargePrice, item: suit, suit,
      starPrice: ownedAlready ? chargePrice : 0,
      stars: nextStars, upgraded: ownedAlready,
      outfit: outfitView(name, st.shopBought._outfit), state: st, test: false
    };
  }
  function equipSuit(player, suitId, opts) {
    const name = canonicalPlayer(player);
    const test = isOutfitTest(opts);
    const fail = (code, reason, coins, outfit) =>
      ({ ok: false, code, reason, coins: coins || 0, outfit: outfit || emptyOutfit(player), test });
    if (!name) return fail('BAD_PLAYER', '未知玩家');
    const api = outfitApi();
    if (!api) return fail('NO_CATALOG', '造型目錄尚未載入，請重新整理頁面', loadLocal(name).coins);
    const suit = api.suitById(suitId);
    if (!suit) return fail('NOT_FOUND', '找不到這套造型', loadLocal(name).coins, getOutfit(name, opts));
    if (suit.player !== name) return fail('WRONG_PLAYER', '這套造型是別人的專屬喔', loadLocal(name).coins, getOutfit(name, opts));
    if (api.suitAvailable && !api.suitAvailable(suit)) {
      return fail('LIMITED_EXPIRED', '🧧 新年限定套裝已經結束囉', loadLocal(name).coins, getOutfit(name, opts));
    }
    if (test) {
      const t = getTestOutfit(name);
      const view = outfitView(name, t);
      if (suit.price > 0 && view.ownedSuits.indexOf(suit.id) < 0) return fail('NOT_OWNED', '還沒擁有這套造型喔', loadLocal(name).coins, view);
      t.ownedSuits = view.ownedSuits;
      t.suitStars = view.suitStars; t.suitStarsAt = view.suitStarsAt;
      t.weaponUnlocked = view.weaponUnlocked; t.weaponAt = view.weaponAt;
      t.equippedSuit = suit.id;
      t.updatedAt = Math.max(Date.now(), (t.updatedAt || 0) + 1);
      notifyOutfitChanged();
      return { ok: true, code: '', reason: '', coins: loadLocal(name).coins, item: suit, suit, outfit: outfitView(name, t), test: true };
    }
    const st = loadLocal(name);
    applyLegacyRefund(name, st);
    const view = outfitView(name, st.shopBought && st.shopBought._outfit);
    if (suit.price > 0 && view.ownedSuits.indexOf(suit.id) < 0) return fail('NOT_OWNED', '還沒擁有這套造型喔', st.coins, view);
    if (view.equippedSuit === suit.id) {
      return { ok: true, code: '', reason: '', coins: st.coins, item: suit, suit, outfit: view, state: st, test: false };
    }
    const prevTs = Number(st.shopBought && st.shopBought._outfit && st.shopBought._outfit.updatedAt) || 0;
    if (!st.shopBought || typeof st.shopBought !== 'object') st.shopBought = {};
    st.shopBought._outfit = {
      v: 2, ownedSuits: view.ownedSuits, equippedSuit: suit.id,
      revokedSuits: view.revokedSuits || {}, suitGrantedAt: view.suitGrantedAt || {},
      suitStars: view.suitStars || {}, suitStarsAt: view.suitStarsAt || {},
      weaponUnlocked: view.weaponUnlocked || {}, weaponAt: view.weaponAt || {},
      legacyRefunded: true, legacyRefundCoins: view.legacyRefundCoins || 0,
      updatedAt: Math.max(Date.now(), prevTs + 1)
    };
    saveLocal(name, st);
    notifyOutfitChanged();
    pushToSheet(name, st, '造型商店', `裝備套裝「${suit.name}」`);
    return {
      ok: true, code: '', reason: '', coins: st.coins, item: suit, suit,
      outfit: outfitView(name, st.shopBought._outfit), state: st, test: false
    };
  }
  /* v295 武器解鎖：必須先擁有付費套裝，武器價＝套裝價 2/3 取整數；
     解鎖後該套裝改顯示有武器版（首頁/商店/戰鬥共用 outfit-changed 即時刷新）。
     預設免費套裝恆有武器、不需也不開放解鎖。 */
  function buyWeapon(player, suitId, opts) {
    const name = canonicalPlayer(player);
    const test = isOutfitTest(opts);
    const fail = (code, reason, coins, outfit) =>
      ({ ok: false, code, reason, coins: coins || 0, outfit: outfit || emptyOutfit(player), test });
    if (!name) return fail('BAD_PLAYER', '未知玩家');
    const api = outfitApi();
    if (!api) return fail('NO_CATALOG', '造型目錄尚未載入，請重新整理頁面', loadLocal(name).coins);
    const suit = api.suitById(suitId);
    if (!suit) return fail('NOT_FOUND', '找不到這套造型', loadLocal(name).coins, getOutfit(name, opts));
    if (suit.player !== name) return fail('WRONG_PLAYER', '這套造型是別人的專屬喔', loadLocal(name).coins, getOutfit(name, opts));
    if (suit.price === 0) return fail('DEFAULT_SUIT', '預設造型本來就有武器喔', loadLocal(name).coins, getOutfit(name, opts));
    if (suit.limited) return fail('LIMITED_SUIT', '🧧 新年限定套裝的道具就是本體，不用解鎖武器喔', loadLocal(name).coins, getOutfit(name, opts));
    const price = api.weaponPriceForSuit(suit);
    if (test) {
      const t = getTestOutfit(name);
      const view = outfitView(name, t);
      if (view.ownedSuits.indexOf(suit.id) < 0) return fail('NOT_OWNED', '要先解鎖這套造型，才能解鎖武器喔', loadLocal(name).coins, view);
      if (api.weaponUnlockedOf(view, suit.id)) return fail('WEAPON_OWNED', `「${suit.name}」的武器已經解鎖囉`, loadLocal(name).coins, view);
      const nowTs = Math.max(Date.now(), (t.updatedAt || 0) + 1);
      t.ownedSuits = view.ownedSuits;
      t.suitStars = view.suitStars; t.suitStarsAt = view.suitStarsAt;
      t.weaponUnlocked = Object.assign({}, view.weaponUnlocked, { [suit.id]: 1 });
      t.weaponAt = Object.assign({}, view.weaponAt, { [suit.id]: nowTs });
      t.equippedSuit = suit.id; // 解鎖武器自動裝備該套裝，馬上看到武器
      t.updatedAt = nowTs;
      notifyOutfitChanged();
      return { ok: true, code: '', reason: '', coins: loadLocal(name).coins, price: 0, item: suit, suit,
        weapon: true, weaponPrice: price, outfit: outfitView(name, t), test: true };
    }
    const st = loadLocal(name);
    applyLegacyRefund(name, st);
    const view = outfitView(name, st.shopBought && st.shopBought._outfit);
    if (view.ownedSuits.indexOf(suit.id) < 0) return fail('NOT_OWNED', '要先解鎖這套造型，才能解鎖武器喔', st.coins, view);
    if (api.weaponUnlockedOf(view, suit.id)) return fail('WEAPON_OWNED', `「${suit.name}」的武器已經解鎖囉`, st.coins, view);
    if (st.coins < price) {
      return fail('INSUFFICIENT_COINS', `金幣不夠（解鎖武器需要 ${price} 金幣，目前 ${st.coins} 金幣）`, st.coins, view);
    }
    const prevTs = Number(st.shopBought && st.shopBought._outfit && st.shopBought._outfit.updatedAt) || 0;
    st.coins -= price;
    if (!st.shopBought || typeof st.shopBought !== 'object') st.shopBought = {};
    const nowTs = Math.max(Date.now(), prevTs + 1);
    st.shopBought._outfit = {
      v: 2, ownedSuits: view.ownedSuits, equippedSuit: suit.id, // 解鎖武器自動裝備
      revokedSuits: view.revokedSuits || {}, suitGrantedAt: view.suitGrantedAt || {},
      suitStars: view.suitStars || {}, suitStarsAt: view.suitStarsAt || {},
      weaponUnlocked: Object.assign({}, view.weaponUnlocked, { [suit.id]: 1 }),
      weaponAt: Object.assign({}, view.weaponAt, { [suit.id]: nowTs }),
      legacyRefunded: true, legacyRefundCoins: view.legacyRefundCoins || 0,
      updatedAt: nowTs
    };
    saveLocal(name, st);
    notifyOutfitChanged();
    pushToSheet(name, st, '造型商店', `解鎖套裝「${suit.name}」武器，花費 ${price} 金幣`);
    return {
      ok: true, code: '', reason: '', coins: st.coins, price, item: suit, suit,
      weapon: true, weaponPrice: price,
      outfit: outfitView(name, st.shopBought._outfit), state: st, test: false
    };
  }
  // 舊 API 名稱相容（單品商店已移除，轉套裝）
  function buyOutfitItem(player, suitId, opts) { return buySuit(player, suitId, opts); }
  function equipOutfitItem(player, suitId, opts) { return equipSuit(player, suitId, opts); }

  /* ---------- 每日賣場（依日期＋玩家產生 3 張固定隨機字卡） ---------- */
  function todayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function seededRand(seedStr) {
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return function () {
      h += 0x6D2B79F5;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getDailyShop(player) {
    const date = todayKey();
    const rng = seededRand(`${date}::${player}`);
    const pool = ALL_CARDS.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return {
      date,
      items: pool.slice(0, CONFIG.DAILY_SHOP_COUNT)
    };
  }

  /* ---------- 九宮格轉盤盤面與發放獎勵 ---------- */
  function buildWheelSlots(forceAllCards = false) {
    const pickCards = (count) => {
      const out = [];
      const used = new Set();
      for (let i = 0; i < count; i++) {
        const ch = pickWeightedCard(used);
        out.push(ch);
        used.add(ch);
      }
      return out;
    };
    if (forceAllCards) {
      return pickCards(9).map(ch => ({ type: 'card', ch }));
    }
    const cfg = getAdminConfig();
    let nCard = cfg.wheel.card, nCoin = cfg.wheel.coin, nCert = cfg.wheel.cert;
    const sum = nCard + nCoin + nCert;
    if (sum !== 9) {
      // 若總和不是 9，按比例分配成 9 格
      nCard = Math.round((nCard / sum) * 9);
      nCoin = Math.round((nCoin / sum) * 9);
      nCert = Math.max(0, 9 - nCard - nCoin);
      while (nCard + nCoin + nCert > 9) {
        if (nCard >= nCoin && nCard >= nCert) nCard--;
        else if (nCoin >= nCert) nCoin--;
        else nCert--;
      }
      while (nCard + nCoin + nCert < 9) nCard++;
    }
    const slots = [];
    pickCards(nCard).forEach(ch => slots.push({ type: 'card', ch }));
    for (let i = 0; i < nCoin; i++) slots.push({ type: 'coin', amount: CONFIG.COIN_AMOUNTS[i % CONFIG.COIN_AMOUNTS.length] || 10 });
    for (let i = 0; i < nCert; i++) slots.push({ type: 'cert' });
    for (let i = slots.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [slots[i], slots[j]] = [slots[j], slots[i]];
    }
    return slots;
  }

  /* v292 裝備套裝金幣加成判定（獲勝結算專用；opts.test 用 54088 記憶體造型；
     v293 依裝備套裝星等加機率，每多 1 星 +5%） */
  function rollSuitCoinBonus(player, baseAmount, opts) {
    const api = outfitApi();
    const base = Math.max(0, Math.round(Number(baseAmount) || 0));
    if (!api || !api.rollCoinBonus) {
      return { triggered: false, chance: 0, multiplier: 1, baseAmount: base, amount: base, suitId: null, suitName: '', rarity: 'default', stars: 0 };
    }
    const outfit = getOutfit(player, opts && opts.test ? { test: true } : undefined);
    const suit = api.suitById(outfit && outfit.equippedSuit);
    const stars = suit && api.suitStarsOf ? api.suitStarsOf(outfit, suit.id) : 1;
    return api.rollCoinBonus(suit, base, opts && opts.rollValue, stars);
  }

  function grantReward(player, slot, monsterName, opts) {
    const st = loadLocal(player);
    if (slot.type === 'card') {
      const ch = slot.ch;
      st.cards[ch] = (Number(st.cards[ch]) || 0) + 1;
      const related = prizesForCard(ch);
      pushToSheet(player, st, '轉盤-字卡', `討伐 ${monsterName || '怪獸'} 轉到字卡「${ch}」`);
      return { type: 'card', ch, count: st.cards[ch], prizes: related, state: st };
    }
    if (slot.type === 'coin') {
      const baseAmt = Number(slot.amount) || 10;
      // 只有獲勝結算（opts.victory）套用套裝加成；每日/圖鑑等免費轉盤不套用
      const bonus = (opts && opts.victory)
        ? rollSuitCoinBonus(player, baseAmt, opts)
        : { triggered: false, chance: 0, multiplier: 1, baseAmount: baseAmt, amount: baseAmt, suitId: null, suitName: '', rarity: 'default', stars: 0 };
      const amt = bonus.amount;
      st.coins += amt;
      pushToSheet(player, st, '轉盤-金幣',
        `討伐 ${monsterName || '怪獸'} 轉到 ${baseAmt} 金幣` +
        (bonus.triggered ? `，${bonus.suitName}（${bonus.stars} 星）套裝加成 ×${bonus.multiplier}，實得 ${amt} 金幣` : ''));
      return {
        type: 'coin', amount: amt, baseAmount: baseAmt, totalCoins: st.coins, state: st,
        suitBonus: bonus.triggered ? bonus : null
      };
    }
    st.certs += 1;
    pushToSheet(player, st, '轉盤-獎狀', `討伐 ${monsterName || '怪獸'} 轉到感謝函獎狀 1 張`);
    return { type: 'cert', totalCerts: st.certs, state: st };
  }

  /* ---------- 獎勵核心操作 ---------- */
  function rollChest(player, monsterName) {
    const st = loadLocal(player);
    const w = CONFIG.DROP_WEIGHTS;
    const total = (w.card || 0) + (w.coin || 0) + (w.cert || 0);
    const r = Math.random() * total;

    if (r < w.card) {
      const ch = pickWeightedCard();
      st.cards[ch] = (Number(st.cards[ch]) || 0) + 1;
      const related = prizesForCard(ch);
      pushToSheet(player, st, '開寶箱-字卡', `討伐 ${monsterName || '怪獸'} 獲得字卡「${ch}」`);
      return { type: 'card', ch, count: st.cards[ch], prizes: related, state: st };
    }

    if (r < w.card + w.coin) {
      const amt = CONFIG.COIN_AMOUNTS[Math.floor(Math.random() * CONFIG.COIN_AMOUNTS.length)];
      st.coins += amt;
      pushToSheet(player, st, '開寶箱-金幣', `討伐 ${monsterName || '怪獸'} 獲得 ${amt} 金幣`);
      return { type: 'coin', amount: amt, totalCoins: st.coins, state: st };
    }

    st.certs += 1;
    pushToSheet(player, st, '開寶箱-獎狀', `討伐 ${monsterName || '怪獸'} 獲得感謝函獎狀 1 張`);
    return { type: 'cert', totalCerts: st.certs, state: st };
  }

  function exchangeCerts(player, count) {
    const st = loadLocal(player);
    const certPrice = getAdminConfig().prices.cert;
    const n = Math.min(st.certs, Math.max(1, count));
    if (n <= 0) return { ok: false, state: st };
    const gain = n * certPrice;
    st.certs -= n;
    st.coins += gain;
    pushToSheet(player, st, '獎狀換金幣', `${n} 張獎狀兌換 ${gain} 金幣`);
    return { ok: true, n, gain, state: st };
  }

  function sellCard(player, ch) {
    const st = loadLocal(player);
    const sellPrice = getAdminConfig().prices.sell;
    const have = Number(st.cards[ch]) || 0;
    if (have <= 0) return { ok: false, state: st };
    st.cards[ch] = have - 1;
    if (st.cards[ch] <= 0) delete st.cards[ch];
    st.coins += sellPrice;
    pushToSheet(player, st, '賣出字卡', `賣出字卡「${ch}」獲得 ${sellPrice} 金幣`);
    return { ok: true, gain: sellPrice, state: st };
  }

  function buyShopCard(player, slotIdx) {
    const st = loadLocal(player);
    const shopPrice = getAdminConfig().prices.shop;
    const shop = getDailyShop(player);
    const ch = shop.items[slotIdx];
    if (!ch) return { ok: false, reason: '無此商品', state: st };
    const bought = Array.isArray(st.shopBought[shop.date]) ? st.shopBought[shop.date] : [];
    if (bought.includes(slotIdx)) return { ok: false, reason: '今天已經買過這張囉！', state: st };
    if (st.coins < shopPrice) return { ok: false, reason: `金幣不夠（需要 ${shopPrice} 金幣）`, state: st };

    st.coins -= shopPrice;
    st.cards[ch] = (Number(st.cards[ch]) || 0) + 1;
    // 只清掉舊日期賣場紀錄；所有 _ 開頭保護性 meta（含 _daily）全部保留
    const prevMeta = {};
    Object.keys(st.shopBought || {}).forEach(k => {
      if (k.charAt(0) === '_') prevMeta[k] = st.shopBought[k];
    });
    st.shopBought = Object.assign({ [shop.date]: [...bought, slotIdx] }, prevMeta);
    pushToSheet(player, st, '賣場買字卡', `花費 ${shopPrice} 金幣購買字卡「${ch}」`);
    return { ok: true, ch, state: st };
  }

  function canFuse(state, prize) {
    return prize.chars.every(ch => (Number(state.cards[ch]) || 0) >= 1);
  }

  function fusePrize(player, prizeId) {
    const st = loadLocal(player);
    const prize = CONFIG.PRIZES.find(p => p.id === prizeId);
    if (!prize || !canFuse(st, prize)) return { ok: false, state: st };
    prize.chars.forEach(ch => {
      st.cards[ch] = (Number(st.cards[ch]) || 1) - 1;
      if (st.cards[ch] <= 0) delete st.cards[ch];
    });
    const now = new Date();
    const stamp = `${now.getMonth() + 1}/${now.getDate()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const voucher = {
      id: 'v_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      prizeId: prize.id,
      emoji: prize.emoji,
      name: prize.name,
      createdAt: stamp
    };
    st.vouchers.unshift(voucher);
    pushToSheet(player, st, '融合兌換券', `消耗「${prize.chars.join('＋')}」融合出【${prize.name}】`);
    return { ok: true, voucher, state: st };
  }

  function redeemVoucher(player, voucherId) {
    const st = loadLocal(player);
    const idx = st.vouchers.findIndex(v => v.id === voucherId);
    if (idx === -1) return { ok: false, state: st };
    const [removed] = st.vouchers.splice(idx, 1);
    pushToSheet(player, st, '兌換核銷', `已使用並扣除兌換券【${removed.name}】`);
    return { ok: true, voucher: removed, state: st };
  }

  /* ---------- 每小時遊玩次數限制（每遊戲每小時最多 5 次，隨 Google Sheet 同步） ---------- */
  function pruneLog(arr, now, windowMs, resetAt) {
    const cutoff = now - (windowMs || getCooldown().windowMinutes * 60000);
    return (Array.isArray(arr) ? arr : []).filter(ts =>
      typeof ts === 'number' && ts > cutoff && ts > (resetAt || 0));
  }

  function getPlayStatus(player, gameKey) {
    const now = Date.now();
    const st = loadLocal(player);
    const cfg = getAdminConfig();
    const limit = (cfg.limits && typeof cfg.limits[player] === 'number') ? cfg.limits[player] : CONFIG.HOURLY_LIMIT;
    const cd = cfg.cooldown;
    const windowMs = cd.windowMinutes * 60000;
    const logMap = (st.shopBought && st.shopBought._playLog) || {};
    const resetAt = Number(st.shopBought && st.shopBought._cooldownResetAt) || 0;
    const list = pruneLog(logMap[gameKey], now, windowMs, resetAt);
    const used = list.length;
    const remaining = Math.max(0, limit - used);
    let waitMin = 0;
    if (remaining === 0) {
      if (limit === 0) waitMin = cd.windowMinutes;
      else if (list.length > 0) {
        const oldest = Math.min(...list);
        waitMin = Math.max(1, Math.ceil((oldest + windowMs - now) / 60000));
      }
    }
    return { used, limit, remaining, waitMin, windowMinutes: cd.windowMinutes };
  }

  function getTotalPlayStatus(player) {
    const now = Date.now();
    const st = loadLocal(player);
    const sb = (st && st.shopBought) || {};
    const cd = getCooldown();
    const logMap = sb._playLog || {};
    const resetAt = Number(sb._cooldownResetAt) || 0;
    let totalUsed = 0;
    Object.keys(logMap).forEach(k => {
      totalUsed += pruneLog(logMap[k], now, cd.windowMinutes * 60000, resetAt).length;
    });
    const restUntil = Number(sb._restUntil) || 0;
    const restSetAt = Number(sb._restSetAt) || 0;
    const locked = restUntil > now && !(resetAt && restSetAt <= resetAt);
    const waitMin = locked ? Math.max(1, Math.ceil((restUntil - now) / 60000)) : 0;
    return {
      locked,
      totalUsed,
      totalLimit: cd.totalLimit,
      remaining: cd.totalLimit > 0 ? Math.max(0, cd.totalLimit - totalUsed) : 999,
      waitMin,
      restUntil: locked ? restUntil : 0,
      windowMinutes: cd.windowMinutes,
      restMinutes: cd.restMinutes
    };
  }


  /* 累計遊玩統計（v256）：shopBought._playCounts[key]={count,name,lastAt}，
     每完成一局 +1（recordPlay），依玩家分開存、隨存檔同步雲端；
     後台「遊玩統計」分頁列全部遊戲（含 0 次）供追蹤不受歡迎的遊戲。 */
  const GAME_CATALOG = [
    ['timed','計時算式挑戰','數學火山'],['cards','數字配對翻牌','數學火山'],['connect','算式連連看','數學火山'],
    ['snake','算式貪食蛇','數學火山'],['fruitNinja','忍者切水果','數學火山'],['catchMath','算式海賊王','數學火山'],
    ['whackMath','算式打地鼠','數學火山'],['trenchBug','深溝打蟲大戰','數學火山'],['mathRace','極速數學賽車','數學火山'],
    ['scaleMath','天秤比大小','數學火山'],['wordProblem','數學應用題','數學火山'],['fractionPizza','分數披薩店','數學火山'],
    ['columnMath','直式計算擂台','數學火山'],
    ['meaning','看說明猜成語','語文竹林'],['blank','成語填空','語文竹林'],['frogRiver','青蛙過河','語文竹林'],
    ['context','句子填成語','語文竹林'],['search','成語方格尋寶','語文竹林'],['typoHunt','挑錯字達人','語文竹林'],
    ['radicalRace','部首極速賽車','語文竹林'],['readingDetective','閱讀理解小偵探','語文竹林'],
    ['enPicture','Look & Choose','English Sky City'],['enPicture7','Look & Choose (Shanshan)','English Sky City'],['enPicture8','Look & Choose (Vic)','English Sky City'],
    ['enSpell','Complete the Word','English Sky City'],['enSpell7','Complete the Word (Shanshan)','English Sky City'],['enSpell8','Complete the Word (Vic)','English Sky City'],
    ['enSentence','Fill in the Blank','English Sky City'],['enSentence7','Fill in the Blank (Shanshan)','English Sky City'],['enSentence8','Fill in the Blank (Vic)','English Sky City'],
    ['enPhonics','Phonics Match','English Sky City'],['enPhonics7','Phonics Match (Shanshan)','English Sky City'],['enPhonics8','Phonics Match (Vic)','English Sky City'],
    ['enDialogue','Dialogue Practice','English Sky City'],['enDialogue7','Dialogue Practice (Shanshan)','English Sky City'],['enDialogue8','Dialogue Practice (Vic)','English Sky City'],
    ['phonicsSpell','Phonics Spell','English Sky City'],['enRoleplay','Roleplay Chat','English Sky City'],['colorRace','Color Race','English Sky City'],
    ['harpoonFish','Harpoon Fish','English Sky City'],
    ['geomDrop','幾何拼圖挑戰','腦力迷宮'],['colorDrop','調色盤挑戰','腦力迷宮'],['logicPuzzle','圖形邏輯推演','腦力迷宮'],['sudoku','數獨','腦力迷宮'],
    ['clockMaker','小小鐘錶匠','生活小鎮'],['taiwanMap','台灣縣市點點名','生活小鎮'],['shinchanQuiz','小新生活問答','生活小鎮'],
    ['magnetGame','磁鐵接物大挑戰','生活小鎮'],['measureQuiz','量詞大考驗','生活小鎮'],['bodyDoctor','身體小醫生','生活小鎮']
  ];
  function getPlayCounts(player) {
    const st = loadLocal(player);
    const raw = (st.shopBought && st.shopBought._playCounts) || {};
    return (raw && typeof raw === 'object') ? raw : {};
  }

  function recordPlay(player, gameKey, gameName) {
    if (!gameKey) return;
    const now = Date.now();
    const st = loadLocal(player);
    if (!st.shopBought || typeof st.shopBought !== 'object') st.shopBought = {};
    if (!st.shopBought._playLog || typeof st.shopBought._playLog !== 'object') st.shopBought._playLog = {};
    // 清理所有過期紀錄，保持 JSON 精簡
    const cd = getCooldown();
    const resetAt = Number(st.shopBought._cooldownResetAt) || 0;
    let totalUsed = 0;
    for (const k of Object.keys(st.shopBought._playLog)) {
      const cleaned = pruneLog(st.shopBought._playLog[k], now, cd.windowMinutes * 60000, resetAt);
      if (cleaned.length) {
        st.shopBought._playLog[k] = cleaned;
        totalUsed += cleaned.length;
      } else {
        delete st.shopBought._playLog[k];
      }
    }
    if (!st.shopBought._playCounts || typeof st.shopBought._playCounts !== 'object') st.shopBought._playCounts = {};
    const pc = st.shopBought._playCounts[gameKey] || { count: 0 };
    pc.count = (Number(pc.count) || 0) + 1;
    pc.name = gameName || pc.name || gameKey;
    pc.lastAt = now;
    st.shopBought._playCounts[gameKey] = pc;
    const list = st.shopBought._playLog[gameKey] || [];
    list.push(now);
    st.shopBought._playLog[gameKey] = list;
    totalUsed += 1;

    // 統計窗內累計達後台設定次數 → 全部遊戲冷卻休息（後台可調次數/分鐘，0=不觸發）
    if (cd.totalLimit > 0 && cd.restMinutes > 0 && totalUsed >= cd.totalLimit) {
      st.shopBought._restUntil = now + cd.restMinutes * 60000;
      st.shopBought._restSetAt = now;
      pushToSheet(player, st, '休息鎖定', `${cd.windowMinutes} 分鐘內累計 ${totalUsed} 次遊戲，冷卻休息 ${cd.restMinutes} 分鐘（最後：${gameName || gameKey}）`);
    } else {
      pushToSheet(player, st, '完成一局', `${gameName || gameKey}（統計窗內該遊戲第 ${list.length} 次／總計 ${totalUsed} 次）`);
    }
  }

  function resetPlayLimits(player) {
    const st = loadLocal(player);
    if (!st.shopBought || typeof st.shopBought !== 'object') st.shopBought = {};
    delete st.shopBought._playLog;
    delete st.shopBought._restUntil;
    delete st.shopBought._restSetAt;
    // reset 標記：其他裝置/雲端舊紀錄（reset 前的次數與休息鎖）不復活
    st.shopBought._cooldownResetAt = Date.now();
    pushToSheet(player, st, '家長重置冷卻', `已重置 ${player} 遊玩次數與冷卻休息`, { admin: isAdminSessionValid() });
    return st;
  }

  /* ---------- 獎勵與兌換中心 UI ---------- */
  function showHub(player) {
    const { el } = App;
    let st = loadLocal(player);
    const $root = el('div', { class: 'reward-hub' });
    let toastText = '';
    let toastCls = '';

    function setToast(msg, cls = 'good') {
      toastText = msg;
      toastCls = cls;
      render();
    }

    function openSheetModal() {
      const currentUrl = getApiUrl();
      const $input = el('input', {
        class: 'sheet-input',
        type: 'url',
        placeholder: 'https://script.google.com/macros/s/....../exec',
        value: currentUrl
      });
      const backdrop = el('div', { class: 'modal-backdrop' },
        el('div', { class: 'modal-box', onclick: (e) => e.stopPropagation() },
          el('h3', { class: 'modal-title' }, '☁️ Google Sheet 雲端同步設定'),
          el('div', { style: 'text-align:left;font-size:0.94rem;font-weight:700;color:#3a4660;line-height:1.55' },
            '貼上你部署好的 Google Apps Script 網頁應用程式網址，Ollie 與 Vic 的字卡、金幣、獎狀、兌換券就會即時寫進你的 Google Sheet！'),
          $input,
          el('div', { class: 'btn-row' },
            el('button', {
              class: 'action-btn c-green',
              onclick: async () => {
                setApiUrl($input.value);
                backdrop.remove();
                st = await syncFromSheet(player);
                setToast(getApiUrl() ? '☁️ 已更新 Google Sheet 網址並完成同步！' : '已切換為本機模式');
              }
            }, '💾 儲存並同步'),
            el('button', {
              class: 'action-btn c-blue',
              onclick: () => backdrop.remove()
            }, '取消')
          ),
          el('div', { style: 'border-top:2px dashed #cbd5e1;padding-top:12px;margin-top:4px' },
            el('button', {
              class: 'pill-btn',
              onclick: () => {
                st = resetPlayLimits(player);
                backdrop.remove();
                setToast(`🔄 已重置 ${player} 本小時所有遊戲的次數限制！`, 'good');
              }
            }, `🔄 家長重置：清除 ${player} 本小時遊玩次數限制`)
          )
        )
      );
      backdrop.addEventListener('click', () => backdrop.remove());
      document.body.appendChild(backdrop);
    }

    function confirmRedeem(voucher) {
      const backdrop = el('div', { class: 'modal-backdrop' },
        el('div', { class: 'modal-box', onclick: (e) => e.stopPropagation() },
          el('h3', { class: 'modal-title' }, '🎟️ 確認核銷兌換券？'),
          el('div', { style: 'font-size:1.8rem;font-weight:900;margin:6px 0' }, `${voucher.emoji} ${voucher.name}`),
          el('div', { style: 'font-size:0.98rem;font-weight:700;color:#b9c6e8' },
            '請由爸媽確認已兌換獎勵後再按下確定，確認後會從系統與 Google Sheet 中扣除喔！'),
          el('div', { class: 'btn-row' },
            el('button', {
              class: 'action-btn c-orange',
              onclick: () => {
                const res = redeemVoucher(player, voucher.id);
                backdrop.remove();
                if (res.ok) {
                  st = res.state;
                  App.sfx('win');
                  App.confetti(80);
                  setToast(`🎉 已核銷【${voucher.name}】並同步至紀錄！`, 'good');
                }
              }
            }, '✅ 確認兌換扣除'),
            el('button', {
              class: 'action-btn c-blue',
              onclick: () => backdrop.remove()
            }, '先保留')
          )
        )
      );
      backdrop.addEventListener('click', () => backdrop.remove());
      document.body.appendChild(backdrop);
    }

    function render() {
      $root.innerHTML = '';
      const hasUrl = !!getApiUrl();
      const prices = getAdminConfig().prices;
      const shop = getDailyShop(player);
      const boughtToday = Array.isArray(st.shopBought[shop.date]) ? st.shopBought[shop.date] : [];

      // 1. 頂部資產列（金幣、獎狀換金幣、雲端同步）
      $root.appendChild(el('div', { class: 'hub-wallet' },
        el('div', { class: 'wallet-stats' },
          el('div', { class: 'wallet-pill coin' }, App.coinIcon(), ` 金幣：${st.coins}`),
          el('div', { class: 'wallet-pill cert' }, `📜 獎狀：${st.certs} 張`),
          el('div', { class: 'wallet-pill voucher' }, `🎟️ 兌換券：${st.vouchers.length} 張`)
        ),
        el('div', { class: 'wallet-actions' },
          st.certs > 0 ? el('button', {
            class: 'pill-btn on',
            onclick: () => {
              const res = exchangeCerts(player, 1);
              if (res.ok) { st = res.state; App.sfx('good'); setToast(`📜 1 張獎狀換得 +${res.gain} 金幣！`); }
            }
          }, `📜 換 1 張 (+${prices.cert}`, App.coinIcon(), ')') : null,
          st.certs > 1 ? el('button', {
            class: 'pill-btn on',
            onclick: () => {
              const res = exchangeCerts(player, st.certs);
              if (res.ok) { st = res.state; App.sfx('win'); setToast(`📜 全部 ${res.n} 張獎狀換得 +${res.gain} 金幣！`); }
            }
          }, `⚡ 全部換 (+${st.certs * prices.cert}`, App.coinIcon(), ')') : null,
          el('button', {
            class: 'pill-btn',
            onclick: openSheetModal
          }, hasUrl ? '☁️ 雲端已連線' : '⚙️ 設定 Google Sheet')
        )
      ));

      if (toastText) {
        $root.appendChild(el('div', { class: 'ws-toast ' + toastCls, style: 'margin-bottom:14px' }, toastText));
      }

      // 2. 我的兌換券（可直接使用核銷）
      $root.appendChild(el('div', { class: 'section-title' }, `🎟️ ${player} 的兌換券（${st.vouchers.length} 張）`));
      if (st.vouchers.length === 0) {
        $root.appendChild(el('div', { class: 'hub-empty' }, '還沒有兌換券喔！集齊下方任一大獎的字卡就能融合變成兌換券！'));
      } else {
        $root.appendChild(el('div', { class: 'voucher-list' },
          st.vouchers.map(v =>
            el('div', { class: 'voucher-card' },
              el('div', { class: 'voucher-info' },
                el('div', { class: 'voucher-name' }, `${v.emoji} ${v.name}`),
                el('div', { class: 'voucher-time' }, `融合時間：${v.createdAt || '剛剛'}`)
              ),
              el('button', {
                class: 'pill-btn on',
                onclick: () => confirmRedeem(v)
              }, '✅ 兌換使用')
            )
          )
        ));
      }

      // 2.5 🎰 道具扭蛋機 & 🎒 我的道具背包
      $root.appendChild(buildGachaSection(player, () => st, (nextSt) => { st = nextSt; }, setToast, render));

      // 3. 每日字卡賣場（每天 3 張隨機字卡）
      $root.appendChild(el('div', { class: 'section-title' }, `🛒 今日字卡賣場（${shop.date}・每張 ${prices.shop} `, App.coinIcon(), '）'));
      $root.appendChild(el('div', { class: 'shop-grid' },
        shop.items.map((ch, idx) => {
          const isBought = boughtToday.includes(idx);
          const have = Number(st.cards[ch]) || 0;
          const relatedNames = prizesForCard(ch).map(p => p.emoji + p.name).join(' / ');
          const canAfford = st.coins >= prices.shop;
          return el('div', { class: 'shop-card' + (isBought ? ' sold' : '') },
            el('div', { class: 'card-tile big' }, ch),
            el('div', { class: 'shop-meta' }, relatedNames),
            el('div', { class: 'shop-have' }, `目前擁有：${have} 張`),
            el('button', {
              class: 'pill-btn ' + (isBought ? '' : (canAfford ? 'on' : '')),
              disabled: isBought || !canAfford,
              onclick: () => {
                const res = buyShopCard(player, idx);
                if (res.ok) {
                  st = res.state;
                  App.sfx('win');
                  App.confetti(40);
                  setToast(`🛒 成功買到字卡「${ch}」！（花費 ${prices.shop} 金幣）`);
                } else {
                  setToast(res.reason, 'bad');
                }
              }
            }, isBought ? '✅ 今日已購' : (canAfford ? [App.coinIcon(), ` ${prices.shop} 購買`] : [`🔒 需 ${prices.shop} `, App.coinIcon()]))
          );
        })
      ));

      // 4. 我的字卡倉庫與融合區
      $root.appendChild(el('div', { class: 'section-title' }, '🃏 我的字卡倉庫 & ✨ 融合兌換券'));
      $root.appendChild(el('div', { class: 'prize-grid' },
        CONFIG.PRIZES.map(prize => {
          const ready = canFuse(st, prize);
          return el('div', { class: 'prize-card' + (ready ? ' ready' : '') },
            el('div', { class: 'prize-head' },
              el('span', { class: 'prize-name' }, `${prize.emoji} ${prize.name}`),
              el('span', { class: 'prize-status' },
                ready ? '✨ 可以融合！' : `已集 ${prize.chars.filter(c => (Number(st.cards[c]) || 0) >= 1).length} / ${prize.chars.length}`)
            ),
            el('div', { class: 'prize-chars' },
              prize.chars.map(ch => {
                const cnt = Number(st.cards[ch]) || 0;
                return el('div', { class: 'char-slot' + (cnt > 0 ? ' owned' : ' missing') },
                  el('div', { class: 'card-tile' }, ch),
                  el('div', { class: 'char-cnt' }, `× ${cnt}`),
                  cnt > 0 ? el('button', {
                    class: 'sell-mini',
                    onclick: () => {
                      const res = sellCard(player, ch);
                      if (res.ok) {
                        st = res.state;
                        App.sfx('flip');
                        setToast(`💰 賣出字卡「${ch}」，獲得 +${res.gain} 金幣！`);
                      }
                    }
                  }, `賣 +${prices.sell}`, App.coinIcon()) : el('div', { class: 'sell-mini off' }, '未獲得')
                );
              })
            ),
            el('button', {
              class: 'fuse-btn' + (ready ? ' on' : ''),
              disabled: !ready,
              onclick: () => {
                const res = fusePrize(player, prize.id);
                if (res.ok) {
                  st = res.state;
                  App.sfx('ko');
                  App.confetti(120);
                  setToast(`🎉 融合成功！獲得【${prize.emoji} ${prize.name}】兌換券 1 張！`, 'good');
                }
              }
            }, ready ? `✨ 融合變成【${prize.name}】兌換券！` : `集滿「${prize.chars.join('＋')}」即可融合`)
          );
        })
      ));
    }

    render();
    App.setScreen([$root], { title: `🎁 ${player} 的獎勵中心`, screen: 'game' });

    // 打開頁面時順便從 Google Sheet 抓一次最新資料
    if (getApiUrl()) {
      Promise.all([syncAdminConfig(), syncFromSheet(player)]).then(([, fresh]) => {
        st = fresh;
        render();
      });
    }
  }

  /* ==================== 🛡️ 管理員後台 (I'm administrator) ==================== */
  function showAdmin() {
    if (!isAdminSessionValid()) return false; // 未經 Apps Script 驗證不開後台
    const { el } = App;
    let cfg = getAdminConfig();
    let states = {};
    PLAYERS.forEach(p => { states[p] = loadLocal(p); });
    let activeTab = 'odds'; // 'odds' | 'limits' | 'players'
    let selectedPlayer = 'Ollie';
    let toast = '';
    let toastCls = 'good';
    const $root = el('div', { class: 'admin-panel' });

    function notify(msg, cls = 'good') {
      toast = msg;
      toastCls = cls;
      render();
    }

    async function refreshAllFromCloud() {
      if (!getApiUrl()) return notify('尚未設定 Google Sheet 網址（目前為本機模式）', 'bad');
      notify('☁️ 正在從 Google Sheet 同步全部資料...', '');
      const [freshCfg, ...freshStates] = await Promise.all([
        syncAdminConfig(),
        ...PLAYERS.map(p => syncFromSheet(p))
      ]);
      cfg = freshCfg;
      PLAYERS.forEach((p, i) => { states[p] = freshStates[i]; });
      notify('✅ 已同步所有玩家與後台最新資料！', 'good');
    }

    function renderOddsTab() {
      const w = cfg.wheel;
      const p = cfg.prices;
      const total = Math.max(1, w.card + w.coin + w.cert);
      const pct = (n) => ((n / total) * 100).toFixed(1) + '%';

      const $cardIn = el('input', { class: 'admin-num', type: 'number', min: 0, max: 9, value: w.card });
      const $coinIn = el('input', { class: 'admin-num', type: 'number', min: 0, max: 9, value: w.coin });
      const $certIn = el('input', { class: 'admin-num', type: 'number', min: 0, max: 9, value: w.cert });
      const $preview = el('div', { class: 'admin-preview' });

      const $shopIn = el('input', { class: 'admin-num', type: 'number', min: 1, max: 9999, value: p.shop });
      const $sellIn = el('input', { class: 'admin-num', type: 'number', min: 0, max: 9999, value: p.sell });
      const $certPriceIn = el('input', { class: 'admin-num', type: 'number', min: 0, max: 9999, value: p.cert });
      const $feverIn = el('input', { class: 'admin-num', type: 'number', min: 0, max: 100, value: cfg.feverChance != null ? cfg.feverChance : 15 });

      function updatePreview() {
        const a = Math.max(0, Number($cardIn.value) || 0);
        const b = Math.max(0, Number($coinIn.value) || 0);
        const c = Math.max(0, Number($certIn.value) || 0);
        const s = a + b + c;
        const t = Math.max(1, s);
        $preview.textContent = s === 9
          ? `✅ 總計 9 格：字卡 ${((a / t) * 100).toFixed(1)}%・金幣 ${((b / t) * 100).toFixed(1)}%・獎狀 ${((c / t) * 100).toFixed(1)}%`
          : `⚠️ 目前總計 ${s} 格（建議加起來為 9 格，儲存時會自動按比例換算為 9 格）`;
      }
      [$cardIn, $coinIn, $certIn].forEach(inp => inp.addEventListener('input', updatePreview));
      updatePreview();

      const cw = Object.assign({}, defaultCardWeights(), cfg.cardWeights || {});
      const cardInputs = {};
      const cardPctLabels = {};
      const updateCardPcts = () => {
        let sumW = 0;
        ALL_CARDS.forEach(ch => { sumW += Math.max(0, Number(cardInputs[ch].value) || 0); });
        ALL_CARDS.forEach(ch => {
          const val = Math.max(0, Number(cardInputs[ch].value) || 0);
          cardPctLabels[ch].textContent = sumW > 0 ? `${((val / sumW) * 100).toFixed(1)}%` : '0.0%';
        });
      };
      const $cardWeightGrid = el('div', { class: 'admin-card-grid', style: 'margin-top:8px' },
        ALL_CARDS.map(ch => {
          const inp = el('input', {
            class: 'admin-num', type: 'number', min: 0, max: 100, step: 1,
            value: cw[ch] != null ? cw[ch] : 10
          });
          const $pct = el('span', { style: 'font-size:0.75rem;font-weight:800;color:#0369a1' }, '');
          inp.addEventListener('input', updateCardPcts);
          cardInputs[ch] = inp;
          cardPctLabels[ch] = $pct;
          return el('label', { class: 'admin-card-cell', style: 'gap:3px' },
            el('span', { class: 'admin-char' }, ch),
            $pct,
            inp
          );
        })
      );
      updateCardPcts();

      return el('div', { class: 'admin-card' },
        el('h3', { class: 'admin-h3' }, '🎡 九宮格轉盤獎品格數分配（共 9 格）'),
        el('div', { class: 'admin-grid-3' },
          el('label', { class: 'admin-field' }, el('span', null, `🃏 大獎字卡（目前 ${pct(w.card)}）`), $cardIn),
          el('label', { class: 'admin-field' }, el('span', null, `🪙 ROBLOX 金幣（目前 ${pct(w.coin)}）`), $coinIn),
          el('label', { class: 'admin-field' }, el('span', null, `📜 感謝獎狀（目前 ${pct(w.cert)}）`), $certIn)
        ),
        $preview,
        el('div', { style: 'margin-top:12px' },
          el('label', { class: 'admin-field' },
            el('span', null, '🌟 滿血過關觸發「全 9 格字卡 BONUS」機率（%，預設 15%）'),
            $feverIn)
        ),
        el('h3', { class: 'admin-h3', style: 'margin-top:18px' }, '🃏 各字卡出現權重（0 ＝ 不出現，數值越大越容易抽中）'),
        el('div', { style: 'font-size:0.86rem;font-weight:700;color:#b9c6e8;margin-bottom:4px' },
          '下方百分比為「抽中字卡時，出現該張字卡的機率」。預設每張皆為 10（均等）。'),
        $cardWeightGrid,
        el('div', { style: 'margin-top:8px' },
          el('button', {
            class: 'pill-btn',
            onclick: () => {
              ALL_CARDS.forEach(ch => { cardInputs[ch].value = 10; });
              updateCardPcts();
            }
          }, '↺ 全部字卡恢復均等權重 (10)')
        ),
        el('h3', { class: 'admin-h3', style: 'margin-top:16px' }, '💰 經濟數值設定'),
        el('div', { class: 'admin-grid-3' },
          el('label', { class: 'admin-field' }, el('span', null, '🛒 賣場買 1 張字卡（金幣）'), $shopIn),
          el('label', { class: 'admin-field' }, el('span', null, '💰 賣出 1 張字卡（金幣）'), $sellIn),
          el('label', { class: 'admin-field' }, el('span', null, '📜 1 張獎狀換（金幣）'), $certPriceIn)
        ),
        el('div', { style: 'margin-top:16px' },
          el('button', {
            class: 'action-btn c-green',
            onclick: async () => {
              cfg.wheel = {
                card: Math.max(0, Math.min(9, Number($cardIn.value) || 0)),
                coin: Math.max(0, Math.min(9, Number($coinIn.value) || 0)),
                cert: Math.max(0, Math.min(9, Number($certIn.value) || 0))
              };
              cfg.prices = {
                shop: Math.max(1, Number($shopIn.value) || 100),
                sell: Math.max(0, Number($sellIn.value) || 10),
                cert: Math.max(0, Number($certPriceIn.value) || 5)
              };
              const fv = Number($feverIn.value);
              cfg.feverChance = Number.isFinite(fv) ? Math.max(0, Math.min(100, fv)) : 15;
              const nextCw = {};
              let sumCw = 0;
              ALL_CARDS.forEach(ch => {
                const v = Math.max(0, Math.min(100, Number(cardInputs[ch].value) || 0));
                nextCw[ch] = v;
                sumCw += v;
              });
              cfg.cardWeights = sumCw > 0 ? nextCw : defaultCardWeights();
              await saveAdminConfig(cfg, `調整機率 字卡${cfg.wheel.card}/金幣${cfg.wheel.coin}/獎狀${cfg.wheel.cert} BONUS=${cfg.feverChance}% 已更新字卡權重`);
              App.sfx('win');
              notify('✅ 轉盤機率、各字卡權重與經濟設定已儲存並同步到 Google Sheet！');
            }
          }, '💾 儲存機率與經濟設定')
        )
      );
    }

    function renderLimitsTab() {
      const inputs = {};
      const cd = cfg.cooldown || { totalLimit: 10, restMinutes: 60, windowMinutes: 60 };
      const $totalIn = el('input', { class: 'admin-num', type: 'number', min: 0, max: 99, value: cd.totalLimit });
      const $restIn = el('input', { class: 'admin-num', type: 'number', min: 0, max: 1440, value: cd.restMinutes });
      const $windowIn = el('input', { class: 'admin-num', type: 'number', min: 5, max: 1440, value: cd.windowMinutes });
      const rows = PLAYERS.map(p => {
        const inp = el('input', {
          class: 'admin-num', type: 'number', min: 0, max: 99,
          value: cfg.limits[p] != null ? cfg.limits[p] : CONFIG.HOURLY_LIMIT
        });
        inputs[p] = inp;
        const now = Date.now();
        const sb = states[p].shopBought || {};
        const logMap = sb._playLog || {};
        const resetAt = Number(sb._cooldownResetAt) || 0;
        const activeGames = Object.entries(logMap)
          .map(([k, arr]) => [k, pruneLog(arr, now, cd.windowMinutes * 60000, resetAt).length])
          .filter(([, cnt]) => cnt > 0);
        const totalUsed = activeGames.reduce((a, [, c]) => a + c, 0);
        const summary = activeGames.length
          ? activeGames.map(([k, cnt]) => `${k}: ${cnt}次`).join('、')
          : '統計窗內尚未遊玩';
        const restUntil = Number(sb._restUntil) || 0;
        const restSetAt = Number(sb._restSetAt) || 0;
        const locked = restUntil > now && !(resetAt && restSetAt <= resetAt);
        const restText = locked
          ? `😴 冷卻休息中，約 ${Math.max(1, Math.ceil((restUntil - now) / 60000))} 分鐘後開放`
          : '✅ 目前沒有冷卻休息';
        return el('div', { class: 'admin-limit-row' },
          el('div', { class: 'admin-limit-info' },
            el('div', { class: 'admin-player-name' }, `👤 ${p}`),
            el('div', { class: 'admin-sub' }, `累計 ${totalUsed} / ${cd.totalLimit || '∞'} 次・${restText}`),
            el('div', { class: 'admin-sub' }, `紀錄：${summary}`)
          ),
          el('div', { class: 'admin-limit-ctrl' },
            el('span', { style: 'font-weight:800;font-size:0.9rem' }, '每遊戲上限'),
            inp,
            el('span', { style: 'font-weight:800;font-size:0.9rem' }, '次'),
            el('button', {
              class: 'pill-btn',
              onclick: () => {
                states[p] = resetPlayLimits(p);
                App.sfx('good');
                notify(`🔄 已重置 ${p} 的遊玩次數與冷卻休息！`);
              }
            }, '🔄 Reset 冷卻')
          )
        );
      });
      return el('div', { class: 'admin-card' },
        el('h3', { class: 'admin-h3' }, '⏳ 冷卻時間控制'),
        el('div', { class: 'admin-sub', style: 'margin-bottom:12px' },
          '統計窗內累計完成達設定次數，該玩家全部遊戲進入冷卻休息；次數或休息分鐘設 0 表示不觸發冷卻。'),
        el('div', { class: 'admin-grid-3' },
          el('label', { class: 'admin-field' }, el('span', null, '🎮 觸發冷卻累計次數'), $totalIn),
          el('label', { class: 'admin-field' }, el('span', null, '😴 冷卻休息（分鐘）'), $restIn),
          el('label', { class: 'admin-field' }, el('span', null, '🪟 統計窗（分鐘）'), $windowIn)
        ),
        el('h3', { class: 'admin-h3', style: 'margin-top:18px' }, '⏳ 每人每遊戲次數上限（統計窗內）'),
        el('div', { class: 'admin-sub', style: 'margin-bottom:12px' }, '設為 0 表示暫停該玩家遊玩；設為 99 代表幾乎不限制。Reset 會清掉該玩家次數紀錄並解除冷卻休息。'),
        el('div', { class: 'admin-limit-list' }, rows),
        el('div', { style: 'display:flex;gap:10px;flex-wrap:wrap;margin-top:16px' },
          el('button', {
            class: 'action-btn c-green',
            style: 'flex:1;min-width:200px',
            onclick: async () => {
              PLAYERS.forEach(p => {
                const v = Number(inputs[p].value);
                cfg.limits[p] = Number.isFinite(v) && v >= 0 ? Math.floor(v) : 5;
              });
              const num = (inp, min, max, d) => {
                const v = Number(inp.value);
                return Number.isFinite(v) ? Math.max(min, Math.min(max, Math.floor(v))) : d;
              };
              cfg.cooldown = {
                totalLimit: num($totalIn, 0, 99, 10),
                restMinutes: num($restIn, 0, 1440, 60),
                windowMinutes: num($windowIn, 5, 1440, 60)
              };
              cfg = normalizeAdminConfig(cfg);
              await saveAdminConfig(cfg, `調整冷卻 累計${cfg.cooldown.totalLimit}次/休息${cfg.cooldown.restMinutes}分/統計窗${cfg.cooldown.windowMinutes}分 每遊戲上限 Ollie:${cfg.limits.Ollie} 珊珊:${cfg.limits['珊珊']} Vic:${cfg.limits.Vic}`);
              App.sfx('win');
              notify('✅ 冷卻時間與次數上限已儲存並同步至 Google Sheet！');
            }
          }, '💾 儲存冷卻設定'),
          el('button', {
            class: 'pill-btn',
            onclick: () => {
              PLAYERS.forEach(p => { states[p] = resetPlayLimits(p); });
              App.sfx('good');
              notify('🔄 已 Reset 全部玩家的次數與冷卻休息！');
            }
          }, '🔄 全部 Reset')
        )
      );
    }

    function renderSuitsTab() {
      const p = selectedPlayer;
      const st = states[p];
      const api = outfitApi();
      const $tabs = el('div', { class: 'admin-subtabs' },
        PLAYERS.map(name => el('button', {
          class: 'pill-btn ' + (name === p ? 'on' : ''),
          onclick: () => { selectedPlayer = name; render(); }
        }, `👤 ${name}`))
      );
      if (!api) {
        return el('div', { class: 'admin-card' }, $tabs,
          el('div', { class: 'admin-sub', style: 'margin-top:12px' }, '造型目錄尚未載入，請重新整理頁面。'));
      }
      const view = outfitView(p, st.shopBought && st.shopBought._outfit);
      const owned = new Set(view.ownedSuits);
      const applyOutfit = async (next, logDetail, msg) => {
        if (!st.shopBought || typeof st.shopBought !== 'object') st.shopBought = {};
        const prevTs = Number(st.shopBought._outfit && st.shopBought._outfit.updatedAt) || 0;
        st.shopBought._outfit = Object.assign({}, next, {
          v: 2, updatedAt: Math.max(Date.now(), prevTs + 1)
        });
        notifyOutfitChanged();
        await pushToSheet(p, st, '管理員分配造型', logDetail, { admin: true });
        notifyOutfitChanged();
        App.sfx('win');
        notify(msg);
      };
      const rows = api.suitsFor(p).map(suit => {
        const isDefault = suit.price === 0;
        const has = isDefault || owned.has(suit.id);
        const equipped = view.equippedSuit === suit.id;
        const btns = [];
        if (!has) {
          btns.push(el('button', {
            class: 'pill-btn on',
            onclick: () => {
              const ts = Date.now();
              applyOutfit(Object.assign({}, view, {
                ownedSuits: view.ownedSuits.concat(suit.id),
                suitGrantedAt: Object.assign({}, view.suitGrantedAt, { [suit.id]: ts }),
                suitStars: suit.limited ? view.suitStars : Object.assign({}, view.suitStars, { [suit.id]: 1 }),
                suitStarsAt: Object.assign({}, view.suitStarsAt, { [suit.id]: ts })
              }), `分配造型「${suit.name}」給 ${p}（免費）`, `👕 已把「${suit.name}」分配給 ${p}！`);
            }
          }, '➕ 分配'));
        } else {
          if (!equipped) {
            btns.push(el('button', {
              class: 'pill-btn',
              onclick: () => applyOutfit(Object.assign({}, view, { equippedSuit: suit.id }),
                `幫 ${p} 裝備造型「${suit.name}」`, `👕 ${p} 已裝備「${suit.name}」！`)
            }, '👕 裝備'));
          }
          if (!isDefault) {
            btns.push(el('button', {
              class: 'pill-btn',
              onclick: () => {
                const ts = Date.now();
                applyOutfit(Object.assign({}, view, {
                  ownedSuits: view.ownedSuits.filter(id => id !== suit.id),
                  equippedSuit: equipped ? api.defaultSuitId(p) : view.equippedSuit,
                  revokedSuits: Object.assign({}, view.revokedSuits, { [suit.id]: ts }),
                  suitStars: Object.assign({}, view.suitStars, { [suit.id]: 0 }),
                  suitStarsAt: Object.assign({}, view.suitStarsAt, { [suit.id]: ts }),
                  weaponUnlocked: Object.assign({}, view.weaponUnlocked, { [suit.id]: 0 }),
                  weaponAt: Object.assign({}, view.weaponAt, { [suit.id]: ts })
                }), `收回 ${p} 的造型「${suit.name}」（星等與武器重置）`, `↩️ 已收回 ${p} 的「${suit.name}」`);
              }
            }, '↩️ 收回'));
          }
        }
        if (has && !isDefault && !suit.limited) {
          const weaponOn = api.weaponUnlockedOf(view, suit.id);
          btns.push(el('button', {
            class: 'pill-btn' + (weaponOn ? '' : ' on'),
            onclick: () => {
              const ts = Date.now();
              applyOutfit(Object.assign({}, view, {
                weaponUnlocked: Object.assign({}, view.weaponUnlocked, { [suit.id]: weaponOn ? 0 : 1 }),
                weaponAt: Object.assign({}, view.weaponAt, { [suit.id]: ts })
              }), weaponOn ? `收回 ${p}「${suit.name}」的武器` : `分配「${suit.name}」武器給 ${p}（免費）`,
              weaponOn ? `↩️ 已收回 ${p}「${suit.name}」的武器` : `⚔️ 已把「${suit.name}」武器分配給 ${p}！`);
            }
          }, weaponOn ? '↩️ 收回武器' : '⚔️ 分配武器'));
        }
        return el('div', { class: 'admin-limit-row', style: 'align-items:center' },
          el('div', {
            class: 'admin-suit-thumb',
            html: api.renderSuitPreview(suit, { outfit: view })
          }),
          el('div', { class: 'admin-limit-info' },
            el('div', { class: 'admin-player-name' }, suit.name),
            el('div', { class: 'admin-sub' },
              `${isDefault ? '預設免費' : suit.limited ? `🧧 新年限定 ${suit.price} 金幣・假期金幣 ×3・2/11 消失` : `商店價 ${suit.price} 金幣・武器 ${api.weaponPriceForSuit(suit)} 金幣`}・${has ? '✅ 已擁有' : '🔒 未擁有'}${equipped ? '・👕 裝備中' : ''}${has && !isDefault && !suit.limited ? `・${api.starText(api.suitStarsOf(view, suit.id))}・${api.weaponUnlockedOf(view, suit.id) ? '⚔️ 武器已解鎖' : '⚔️ 武器未解鎖'}` : ''}`)
          ),
          el('div', { class: 'admin-limit-ctrl' }, btns)
        );
      });
      return el('div', { class: 'admin-card' },
        $tabs,
        el('h3', { class: 'admin-h3', style: 'margin-top:14px' }, `👕 分配造型給 ${p}（${view.ownedSuits.length + 1} / ${api.suitsFor(p).length} 套）`),
        el('div', { class: 'admin-sub', style: 'margin-bottom:12px' },
          '分配不扣金幣；武器需先擁有造型才能分配/購買（商店價為套裝價 2/3 取整），收回造型會一併重置星等與武器。變更會同步雲端，其他裝置重新整理後生效。'),
        el('div', { class: 'admin-limit-list' }, rows),
        el('div', { style: 'display:flex;gap:10px;flex-wrap:wrap;margin-top:16px' },
          el('button', {
            class: 'action-btn c-green',
            style: 'flex:1;min-width:180px',
            onclick: () => {
              const ts = Date.now();
              const granted = Object.assign({}, view.suitGrantedAt);
              const stars = Object.assign({}, view.suitStars);
              const starsAt = Object.assign({}, view.suitStarsAt);
              const all = api.suitsFor(p).filter(s => s.price > 0).map(s => s.id);
              all.forEach(id => { if (!owned.has(id)) { granted[id] = ts; if (!api.isLimitedSuit(id)) { stars[id] = 1; starsAt[id] = ts; } } });
              applyOutfit(Object.assign({}, view, {
                ownedSuits: all, suitGrantedAt: granted, suitStars: stars, suitStarsAt: starsAt
              }),
                `分配全部造型給 ${p}`, `👕 已把全部造型分配給 ${p}！`);
            }
          }, '➕ 全部造型分配'),
          el('button', {
            class: 'pill-btn',
            onclick: () => {
              const ts = Date.now();
              const revoked = Object.assign({}, view.revokedSuits);
              const stars = Object.assign({}, view.suitStars);
              const starsAt = Object.assign({}, view.suitStarsAt);
              const weapons = Object.assign({}, view.weaponUnlocked);
              const weaponsAt = Object.assign({}, view.weaponAt);
              view.ownedSuits.forEach(id => { revoked[id] = ts; stars[id] = 0; starsAt[id] = ts; weapons[id] = 0; weaponsAt[id] = ts; });
              applyOutfit(Object.assign({}, view, {
                ownedSuits: [], equippedSuit: api.defaultSuitId(p), revokedSuits: revoked,
                suitStars: stars, suitStarsAt: starsAt, weaponUnlocked: weapons, weaponAt: weaponsAt
              }), `收回 ${p} 全部付費造型（星等與武器重置）`, `↩️ 已收回 ${p} 全部付費造型`);
            }
          }, '↩️ 全部收回')
        )
      );
    }

    function renderPlayersTab() {
      const p = selectedPlayer;
      const st = states[p];
      const $coinsIn = el('input', { class: 'admin-num', type: 'number', min: 0, max: 99999, value: st.coins });
      const $certsIn = el('input', { class: 'admin-num', type: 'number', min: 0, max: 9999, value: st.certs });

      const $tabs = el('div', { class: 'admin-subtabs' },
        PLAYERS.map(name => el('button', {
          class: 'pill-btn ' + (name === p ? 'on' : ''),
          onclick: () => { selectedPlayer = name; render(); }
        }, `👤 ${name}`))
      );

      // 15 張字卡快速 +/- 調整
      const $cardGrid = el('div', { class: 'admin-card-grid' },
        ALL_CARDS.map(ch => {
          const cnt = Number(st.cards[ch]) || 0;
          return el('div', { class: 'admin-mini-card' + (cnt > 0 ? ' has' : '') },
            el('div', { class: 'amc-ch' }, ch),
            el('div', { class: 'amc-ctrl' },
              el('button', {
                class: 'amc-btn',
                onclick: () => {
                  const next = Math.max(0, (Number(st.cards[ch]) || 0) - 1);
                  if (next > 0) st.cards[ch] = next;
                  else delete st.cards[ch];
                  render();
                }
              }, '−'),
              el('span', { class: 'amc-val' }, String(cnt)),
              el('button', {
                class: 'amc-btn',
                onclick: () => {
                  st.cards[ch] = (Number(st.cards[ch]) || 0) + 1;
                  render();
                }
              }, '+')
            )
          );
        })
      );

      // 兌換券清單（可核銷、也可直接頒發）
      const $vouchers = st.vouchers.length
        ? el('div', { class: 'voucher-list' },
            st.vouchers.map((v, idx) =>
              el('div', { class: 'voucher-card' },
                el('div', null,
                  el('div', { class: 'voucher-name' }, `${v.emoji} ${v.name}`),
                  el('div', { class: 'voucher-time' }, `取得：${v.createdAt || '—'}`)
                ),
                el('button', {
                  class: 'pill-btn on',
                  onclick: () => {
                    st.vouchers.splice(idx, 1);
                    pushToSheet(p, st, '管理員核銷', `管理員核銷兌換券【${v.name}】`, { admin: true });
                    App.sfx('good');
                    notify(`✅ 已幫 ${p} 核銷【${v.name}】並同步雲端！`);
                  }
                }, '✅ 核銷扣除')
              )
            )
          )
        : el('div', { class: 'hub-empty' }, `${p} 目前沒有未使用的兌換券`);

      const $issueBtns = el('div', { class: 'wallet-actions', style: 'margin-top:10px' },
        CONFIG.PRIZES.map(pr => el('button', {
          class: 'pill-btn',
          onclick: () => {
            const now = new Date();
            const stamp = `${now.getMonth() + 1}/${now.getDate()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
            st.vouchers.unshift({
              id: 'v_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
              prizeId: pr.id, emoji: pr.emoji, name: pr.name, createdAt: stamp + '（管理員頒發）'
            });
            pushToSheet(p, st, '管理員頒發', `管理員頒發兌換券【${pr.name}】`, { admin: true });
            App.sfx('win');
            notify(`🎁 已手動頒發【${pr.name}】兌換券給 ${p}！`);
          }
        }, `➕ 頒發 ${pr.emoji}${pr.name}`))
      );

      return el('div', { class: 'admin-card' },
        $tabs,
        el('div', { class: 'admin-grid-2', style: 'margin-top:12px' },
          el('label', { class: 'admin-field' }, el('span', null, [App.coinIcon(), ` ${p} 的金幣`]), $coinsIn),
          el('label', { class: 'admin-field' }, el('span', null, `📜 ${p} 的獎狀張數`), $certsIn)
        ),
        el('h3', { class: 'admin-h3', style: 'margin-top:14px' }, `🃏 ${p} 的 15 張字卡數量`),
        $cardGrid,
        el('div', { style: 'margin-top:14px' },
          el('button', {
            class: 'action-btn c-green',
            onclick: async () => {
              st.coins = Math.max(0, Number($coinsIn.value) || 0);
              st.certs = Math.max(0, Number($certsIn.value) || 0);
              await pushToSheet(p, st, '管理員調整資產', `金幣=${st.coins}, 獎狀=${st.certs}, 字卡總數=${Object.values(st.cards).reduce((a, b) => a + b, 0)}`, { admin: true });
              App.sfx('win');
              notify(`✅ 已儲存 ${p} 的金幣、獎狀與字卡並同步至 Google Sheet！`);
            }
          }, `💾 儲存 ${p} 的資產與字卡`)
        ),
        el('h3', { class: 'admin-h3', style: 'margin-top:18px' }, `🎟️ ${p} 的兌換券管理（${st.vouchers.length} 張）`),
        $vouchers,
        $issueBtns
      );
    }

    function renderSpeechTab() {
      const sp = cfg.speech || defaultAdminConfig().speech;
      const items = [
        { key: 'zhK',     label: '🇹🇼 中文（Ollie 大班）',        lang: 'zh', sample: '歡迎來到方塊冒險島，一起加油吧！' },
        { key: 'zhOther', label: '🇹🇼 中文（珊珊／Vic）',          lang: 'zh', sample: '畫蛇添足，多做了不需要的事。' },
        { key: 'frogK',   label: '🐸 青蛙過河（Ollie）',          lang: 'zh', sample: '井底之蛙' },
        { key: 'frogG12', label: '🐸 青蛙過河 (Shanshan)',           lang: 'zh', sample: '畫龍點睛' },
        { key: 'frogG3',  label: '🐸 青蛙過河 (Vic)',            lang: 'zh', sample: '狐假虎威' },
        { key: 'en',      label: '🔤 英文（一般單字／句子）',      lang: 'en', sample: 'Hello! Welcome to Block Island.' },
        { key: 'phonics', label: '🔊 英文（自然發音配對）',        lang: 'en', sample: 'ship' }
      ];
      const inputs = {};
      const rows = items.map(it => {
        const curVal = Number(sp[it.key] != null ? sp[it.key] : defaultAdminConfig().speech[it.key]).toFixed(2);
        const $badge = el('span', { class: 'chip', style: 'min-width:60px;text-align:center' }, `${curVal}×`);
        const $range = el('input', {
          type: 'range', min: '0.4', max: '1.5', step: '0.05', value: curVal,
          style: 'flex:1;min-width:120px;accent-color:#0ea5e9;cursor:pointer'
        });
        $range.addEventListener('input', () => {
          $badge.textContent = `${Number($range.value).toFixed(2)}×`;
        });
        inputs[it.key] = $range;
        const $testBtn = el('button', {
          class: 'pill-btn',
          onclick: () => {
            const rate = Number($range.value);
            if (it.lang === 'en' && App.speakEn) App.speakEn(it.sample, rate);
            else if (App.speak) App.speak(it.sample, rate);
          }
        }, '🔊 試聽');
        return el('div', { class: 'admin-limit-row', style: 'align-items:center;gap:10px;flex-wrap:wrap' },
          el('div', { style: 'min-width:210px;font-weight:900' }, it.label),
          $range,
          $badge,
          $testBtn
        );
      });

      return el('div', { class: 'admin-card' },
        el('h3', { class: 'admin-h3' }, '🔊 各單元語音速度設定（0.40× 最慢 ～ 1.50× 最快）'),
        el('div', { style: 'font-size:0.88rem;font-weight:700;color:#b9c6e8;margin-bottom:10px' },
          '拉動滑桿後可先按「試聽」確認速度，最後記得點下方「儲存語速設定」同步至雲端。'),
        el('div', { style: 'display:flex;flex-direction:column;gap:8px' }, ...rows),
        el('div', { style: 'display:flex;gap:10px;flex-wrap:wrap;margin-top:16px' },
          el('button', {
            class: 'action-btn c-green',
            style: 'flex:1;min-width:180px',
            onclick: async () => {
              cfg.speech = cfg.speech || {};
              Object.keys(inputs).forEach(k => {
                cfg.speech[k] = Math.max(0.4, Math.min(1.5, Math.round(Number(inputs[k].value) * 100) / 100));
              });
              await saveAdminConfig(cfg, `調整語速 phonics=${cfg.speech.phonics}, en=${cfg.speech.en}, zhK=${cfg.speech.zhK}`);
              App.sfx('win');
              notify('✅ 已儲存所有單元語速並同步至 Google Sheet！');
            }
          }, '💾 儲存語速設定'),
          el('button', {
            class: 'pill-btn',
            onclick: async () => {
              cfg.speech = defaultAdminConfig().speech;
              await saveAdminConfig(cfg, '重設語速為預設值');
              App.sfx('good');
              notify('↺ 已恢復各單元預設語速！');
            }
          }, '↺ 恢復預設')
        )
      );
    }

    let dexTierFilter = 0;

    function renderDexTab() {
      const p = selectedPlayer;
      const st = states[p];
      if (!st.shopBought || typeof st.shopBought !== 'object') st.shopBought = {};
      if (!st.shopBought._dex || typeof st.shopBought._dex !== 'object') st.shopBought._dex = {};
      const dex = st.shopBought._dex;
      const allMonsters = publishedMonsters(); // v303 未公開 101–200 不顯示
      const tiers = window.MONSTER_TIERS || {};
      const publishedIds = new Set(allMonsters.map(m => m.id));
      const unlockedCount = Object.keys(dex).filter(id =>
        (Number(dex[id]) || 0) > 0 && publishedIds.has(id)).length;

      const $tabs = el('div', { class: 'admin-subtabs' },
        PLAYERS.map(name => el('button', {
          class: 'pill-btn ' + (selectedPlayer === name ? 'on' : ''),
          onclick: () => { selectedPlayer = name; render(); }
        }, `👤 ${name}`))
      );

      const $claimedIn = el('input', {
        class: 'admin-num', type: 'number', min: 0, max: 20,
        value: Number(st.shopBought._dexClaimed) || 0
      });

      const $filters = el('div', { class: 'dex-filters', style: 'margin-top:10px' },
        [{ t: 0, label: `全部 (${allMonsters.length})` }, { t: 1, label: '⭐' }, { t: 2, label: '⭐⭐' },
         { t: 3, label: '⭐⭐⭐' }, { t: 4, label: '⭐⭐⭐⭐' }, { t: 5, label: '⭐⭐⭐⭐⭐' }]
          .map(f => el('button', {
            class: 'pill-btn ' + (dexTierFilter === f.t ? 'on' : ''),
            onclick: () => { dexTierFilter = f.t; render(); }
          }, f.label))
      );

      const shown = dexTierFilter === 0 ? allMonsters : allMonsters.filter(m => m.tier === dexTierFilter);
      const $grid = el('div', { class: 'admin-dex-grid' },
        shown.map(m => {
          const kills = Number(dex[m.id]) || 0;
          const isUnlocked = kills > 0;
          const t = tiers[m.tier] || { color: '#00b06f' };
          const numStr = `#${String(m.no || 0).padStart(3, '0')}`;
          const btn = el('button', {
            class: 'admin-dex-item' + (isUnlocked ? ' on' : ''),
            style: isUnlocked ? `border-color:${t.color}` : '',
            onclick: () => {
              if ((Number(dex[m.id]) || 0) > 0) delete dex[m.id];
              else dex[m.id] = 1;
              render();
            }
          },
            el('span', { class: 'adx-no' }, numStr),
            el('span', { class: 'adx-name' }, m.zh),
            el('span', { class: 'adx-st' }, isUnlocked ? '✅' : '🔒')
          );
          return btn;
        })
      );

      return el('div', { class: 'admin-card' },
        $tabs,
        el('div', { class: 'admin-dex-head' },
          el('div', { style: 'font-weight:900;font-size:1.02rem' },
            `📖 ${p} 目前已解鎖：${unlockedCount} / ${allMonsters.length} 隻`),
          el('label', { class: 'admin-field', style: 'flex-direction:row;align-items:center;gap:6px' },
            el('span', { style: 'white-space:nowrap' }, '已領免費轉盤次數'),
            $claimedIn)
        ),
        el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin:10px 0' },
          el('button', {
            class: 'pill-btn',
            onclick: () => {
              allMonsters.forEach(m => { if (!(Number(dex[m.id]) > 0)) dex[m.id] = 1; });
              render();
            }
          }, `✅ 全部解鎖 (${allMonsters.length})`),
          el('button', {
            class: 'pill-btn',
            onclick: () => {
              st.shopBought._dex = {};
              st.shopBought._dexClaimed = 0;
              render();
            }
          }, '🗑️ 全部清空 (0)'),
          el('button', {
            class: 'action-btn c-green',
            style: 'padding:8px 16px;font-size:0.95rem;min-height:auto',
            onclick: async () => {
              st.shopBought._dexClaimed = Math.max(0, Math.floor(Number($claimedIn.value) || 0));
              const cnt = Object.keys(st.shopBought._dex).filter(id =>
                (Number(st.shopBought._dex[id]) || 0) > 0 && publishedIds.has(id)).length;
              await pushToSheet(p, st, '管理員修改圖鑑', `${p} 圖鑑更新為 ${cnt}/${allMonsters.length} 隻，已領抽獎=${st.shopBought._dexClaimed}`, { forceOverwriteDex: true, admin: true });
              App.sfx('win');
              notify(`✅ 已儲存 ${p} 的怪獸圖鑑（${cnt} / ${allMonsters.length} 隻）並同步至 Google Sheet！`);
            }
          }, `💾 儲存 ${p} 的圖鑑設定`)
        ),
        $filters,
        el('div', { style: 'font-size:0.84rem;font-weight:700;color:#b9c6e8;margin-bottom:6px' },
          '點擊任一怪獸即可切換「已解鎖 ✅／未解鎖 🔒」，最後記得按「儲存」同步雲端。'),
        $grid
      );
    }

    let statsSortAsc = true; // 預設最少人玩排前面，方便找不受歡迎的遊戲
    function renderStatsTab() {
      const perPlayer = {};
      PLAYERS.forEach(p => { perPlayer[p] = (states[p].shopBought && states[p].shopBought._playCounts) || {}; });
      const known = new Set(GAME_CATALOG.map(g => g[0]));
      const rows = GAME_CATALOG.map(([key, name, island]) => ({ key, name, island }));
      PLAYERS.forEach(p => Object.keys(perPlayer[p]).forEach(k => {
        if (!known.has(k)) { known.add(k); rows.push({ key: k, name: (perPlayer[p][k] || {}).name || k, island: '其他' }); }
      }));
      rows.forEach(r => {
        r.counts = PLAYERS.map(p => Number((perPlayer[p][r.key] || {}).count) || 0);
        r.total = r.counts.reduce((a, b) => a + b, 0);
        r.lastAt = Math.max(0, ...PLAYERS.map(p => Number((perPlayer[p][r.key] || {}).lastAt) || 0));
      });
      rows.sort((a, b) => statsSortAsc ? (a.total - b.total || a.name.localeCompare(b.name)) : (b.total - a.total || a.name.localeCompare(b.name)));
      const grand = rows.reduce((a, r) => a + r.total, 0);
      const fmtDate = (ts) => ts ? new Date(ts).toLocaleDateString('zh-TW', { month: 'numeric', day: 'numeric' }) : '—';
      const $table = el('table', { class: 'admin-stats-table' },
        el('thead', null, el('tr', null,
          el('th', null, '遊戲'), el('th', null, '島嶼'),
          PLAYERS.map(p => el('th', null, p)),
          el('th', null, '總計'), el('th', null, '最後遊玩'))),
        el('tbody', null, rows.map(r => el('tr', { class: r.total === 0 ? 'is-zero' : '' },
          el('td', { class: 'ast-name' }, r.name),
          el('td', null, r.island),
          r.counts.map(c => el('td', null, String(c))),
          el('td', { class: 'ast-total' }, String(r.total)),
          el('td', null, fmtDate(r.lastAt))))));
      return el('div', { class: 'admin-card' },
        el('h3', { class: 'admin-h3' }, `📊 每個遊戲累計遊玩次數（共 ${grand} 局）`),
        el('div', { class: 'admin-sub', style: 'margin-bottom:10px' },
          '每完成一局 +1，依玩家分開記錄（v256 起開始累計，之前的局數不回溯）。0 次的遊戲會標紅，排前面方便追蹤大家不喜歡的遊戲。'),
        el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px' },
          el('button', { class: 'pill-btn ' + (statsSortAsc ? 'on' : ''), onclick: () => { statsSortAsc = true; render(); } }, '⬆ 最少人玩在前'),
          el('button', { class: 'pill-btn ' + (!statsSortAsc ? 'on' : ''), onclick: () => { statsSortAsc = false; render(); } }, '⬇ 最多人玩在前')),
        el('div', { class: 'admin-stats-wrap' }, $table));
    }


    function render() {
      $root.innerHTML = '';
      $root.appendChild(el('div', { class: 'admin-topbar' },
        el('div', { class: 'admin-tabs' },
          el('button', { class: 'pill-btn ' + (activeTab === 'odds' ? 'on' : ''), onclick: () => { activeTab = 'odds'; render(); } }, '🎡 獎品機率'),
          el('button', { class: 'pill-btn ' + (activeTab === 'limits' ? 'on' : ''), onclick: () => { activeTab = 'limits'; render(); } }, '⏳ 冷卻時間'),
          el('button', { class: 'pill-btn ' + (activeTab === 'suits' ? 'on' : ''), onclick: () => { activeTab = 'suits'; render(); } }, '👕 造型分配'),
          el('button', { class: 'pill-btn ' + (activeTab === 'speech' ? 'on' : ''), onclick: () => { activeTab = 'speech'; render(); } }, '🔊 語速設定'),
          el('button', { class: 'pill-btn ' + (activeTab === 'dex' ? 'on' : ''), onclick: () => { activeTab = 'dex'; render(); } }, '📖 圖鑑管理'),
          el('button', { class: 'pill-btn ' + (activeTab === 'players' ? 'on' : ''), onclick: () => { activeTab = 'players'; render(); } }, '🎁 獎勵管理'),
          el('button', { class: 'pill-btn ' + (activeTab === 'stats' ? 'on' : ''), onclick: () => { activeTab = 'stats'; render(); refreshAllFromCloud(); } }, '📊 遊玩統計')
        ),
        el('button', { class: 'pill-btn', onclick: refreshAllFromCloud }, '🔄 同步雲端')
      ));

      if (toast) {
        $root.appendChild(el('div', { class: 'ws-toast ' + toastCls, style: 'margin-bottom:12px' }, toast));
      }

      if (activeTab === 'odds') $root.appendChild(renderOddsTab());
      else if (activeTab === 'limits') $root.appendChild(renderLimitsTab());
      else if (activeTab === 'suits') $root.appendChild(renderSuitsTab());
      else if (activeTab === 'speech') $root.appendChild(renderSpeechTab());
      else if (activeTab === 'dex') $root.appendChild(renderDexTab());
      else if (activeTab === 'stats') $root.appendChild(renderStatsTab());
      else $root.appendChild(renderPlayersTab());
    }

    render();
    App.setScreen([$root], { title: "🛡️ Administrator 管理後台", screen: 'level' });
    refreshAllFromCloud();
  }

  /* ---------- 📖 怪獸圖鑑（獨立計算，每解鎖 10 隻送 1 次免費轉盤） ---------- */
  function getDexStatus(player) {
    const st = loadLocal(player);
    const sb = (st && st.shopBought) || {};
    const dex = (sb._dex && typeof sb._dex === 'object') ? sb._dex : {};
    const claimed = Math.max(0, Number(sb._dexClaimed) || 0);
    const published = publishedMonsters();
    const total = published.length || 100;
    const publishedIds = new Set(published.map(m => m.id));
    const unlockedIds = Object.keys(dex).filter(id =>
      (Number(dex[id]) || 0) > 0 && (publishedIds.size === 0 || publishedIds.has(id)));
    const unlockedCount = unlockedIds.length;
    const earnedSpins = Math.floor(unlockedCount / 10);
    const pendingSpins = Math.max(0, earnedSpins - claimed);
    const nextGoal = Math.min(total, (Math.floor(unlockedCount / 10) + 1) * 10);
    const toNext = unlockedCount >= total ? 0 : nextGoal - unlockedCount;
    return { dex, unlockedCount, total, claimed, earnedSpins, pendingSpins, toNext };
  }

  function recordDefeat(player, monsterId) {
    if (!monsterId) return { isNew: false, milestoneReached: false, status: getDexStatus(player) };
    const st = loadLocal(player);
    if (!st.shopBought || typeof st.shopBought !== 'object') st.shopBought = {};
    if (!st.shopBought._dex || typeof st.shopBought._dex !== 'object') st.shopBought._dex = {};
    const prevCount = Number(st.shopBought._dex[monsterId]) || 0;
    const isNew = prevCount === 0;
    const publishedIds = new Set(publishedMonsters().map(m => m.id));
    const beforeUnlocked = Object.keys(st.shopBought._dex).filter(id =>
      (Number(st.shopBought._dex[id]) || 0) > 0 && publishedIds.has(id)).length;
    st.shopBought._dex[monsterId] = prevCount + 1;
    const afterUnlocked = beforeUnlocked + (isNew && publishedIds.has(monsterId) ? 1 : 0);
    const milestoneReached = isNew && Math.floor(afterUnlocked / 10) > Math.floor(beforeUnlocked / 10);
    const m = (window.MONSTERS || []).find(x => x.id === monsterId);
    const label = m ? `#${String(m.no).padStart(3, '0')} ${m.zh}` : monsterId;
    pushToSheet(player, st, isNew ? '圖鑑解鎖' : '擊敗怪獸',
      `${isNew ? '首次收服' : '再次擊敗'} ${label}（圖鑑 ${afterUnlocked}/${publishedIds.size || 100}）${milestoneReached ? ' ★獲得免費轉盤 1 次！' : ''}`);
    return { isNew, milestoneReached, status: getDexStatus(player), monster: m };
  }

  function consumeDexSpin(player) {
    const st = loadLocal(player);
    if (!st.shopBought || typeof st.shopBought !== 'object') st.shopBought = {};
    const status = getDexStatus(player);
    if (status.pendingSpins <= 0) return false;
    st.shopBought._dexClaimed = status.claimed + 1;
    pushToSheet(player, st, '圖鑑免費抽獎', `使用第 ${st.shopBought._dexClaimed} 次圖鑑里程碑免費轉盤`);
    return true;
  }

  /* ---------- 🤝 怪獸夥伴出戰小技能 ---------- */
  function getPartnerId(player) {
    if (window.App && App.state && App.state.testMode) {
      return App.state.testPartnerId || '';
    }
    const st = loadLocal(player);
    const sb = (st && st.shopBought) || {};
    return sb._partner ? String(sb._partner) : '';
  }

  function setPartnerId(player, monsterId) {
    if (window.App && App.state && App.state.testMode) {
      App.state.testPartnerId = monsterId || '';
      return { ok: true, id: App.state.testPartnerId };
    }
    const st = loadLocal(player);
    if (!st.shopBought || typeof st.shopBought !== 'object') st.shopBought = {};
    if (!monsterId) {
      st.shopBought._partner = '';
      pushToSheet(player, st, '更換夥伴', '取消出戰怪獸夥伴');
      return { ok: true, id: '' };
    }
    const dex = (st.shopBought._dex && typeof st.shopBought._dex === 'object') ? st.shopBought._dex : {};
    if ((Number(dex[monsterId]) || 0) <= 0) return { ok: false, msg: '尚未解鎖這隻怪獸喔！' };
    st.shopBought._partner = String(monsterId);
    const m = (window.MONSTERS || []).find(x => x.id === monsterId);
    const sk = (m && window.getMonsterSkill) ? window.getMonsterSkill(m) : null;
    pushToSheet(player, st, '更換夥伴', `設為出戰夥伴：${m ? m.zh : monsterId}${sk ? `（${sk.icon} ${sk.name}）` : ''}`);
    return { ok: true, id: monsterId };
  }

  function getActivePartner(player) {
    const id = getPartnerId(player);
    if (!id) return null;
    const m = (window.MONSTERS || []).find(x => x.id === id);
    if (!m) return null;
    const sk = window.getMonsterSkill ? window.getMonsterSkill(m) : null;
    if (!sk) return null;
    return {
      id: m.id,
      monster: m,
      skill: sk,
      coinBonus: sk.coinBonus || 0,
      timeBonus: sk.timeBonus || 0,
      luckBonus: sk.luckBonus || 0,
      shieldCharges: sk.id === 'shield' ? 1 : 0,
      comboBonus: sk.id === 'combo'
    };
  }

  function addCoins(player, amount, reason = '夥伴招財加成') {
    const amt = Math.max(0, Math.round(Number(amount) || 0));
    if (amt <= 0) return 0;
    if (window.App && App.state && App.state.testMode) return amt;
    const st = loadLocal(player);
    st.coins = (Number(st.coins) || 0) + amt;
    pushToSheet(player, st, '夥伴獎勵', `${reason}：+${amt} 金幣（目前 ${st.coins}）`);
    return st.coins;
  }

  function showDex(player) {
    const { el } = App;
    const isTest = !!(window.App && App.state && App.state.testMode);
    const allMonsters = publishedMonsters(); // v303 未公開 101–200 不顯示，圖鑑維持 1–100 原狀態
    const tiers = window.MONSTER_TIERS || {};
    let filterTier = 0; // 0 = 全部
    const $root = el('div', { class: 'dex-page' });

    function openMonsterModal(m, kills) {
      const t = tiers[m.tier] || { hp: 10, atk: 1, stars: '⭐', zh: '初級', color: '#00b06f' };
      const sk = window.getMonsterSkill ? window.getMonsterSkill(m) : null;
      const isEquipped = getPartnerId(player) === m.id;
      const imgSrc = window.getMonsterImgSrc ? window.getMonsterImgSrc(m) : 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==#monster:'+m.id;
      const numStr = `#${String(m.no || 0).padStart(3, '0')}`;
      const $partnerBtn = sk ? el('button', {
        class: 'action-btn ' + (isEquipped ? 'c-orange' : 'c-blue'),
        style: 'margin-top:10px;width:100%',
        onclick: () => {
          setPartnerId(player, isEquipped ? '' : m.id);
          if (App.sfx) App.sfx(isEquipped ? 'flip' : 'good');
          backdrop.remove();
          render();
        }
      }, isEquipped ? `✅ 出戰中（點擊取消 ${sk.icon} 夥伴）` : `🤝 設為出戰夥伴（${sk.icon} ${sk.badge}）`) : null;

      const backdrop = el('div', { class: 'modal-backdrop' },
        el('div', { class: 'modal-box dex-modal', onclick: (e) => e.stopPropagation() },
          el('div', { class: 'dex-modal-head' },
            el('span', { class: 'dex-no-badge' }, numStr),
            el('span', { class: 'tier-badge', style: `background:${t.color}` }, `LV.${m.tier} ${t.zh}`)
          ),
          el('div', { class: 'dex-modal-img-wrap', style: `border-color:${t.color}` },
            el('img', { src: imgSrc, alt: m.zh })
          ),
          el('h3', { class: 'dex-modal-title' }, m.zh),
          el('div', { class: 'dex-modal-en' }, m.en),
          el('div', { class: 'dex-modal-stars' }, t.stars),
          el('div', { class: 'dex-modal-stats' },
            el('span', { class: 'chip' }, `❤️ 血量 ${t.hp}`),
            el('span', { class: 'chip' }, `⚔️ 攻擊 ${Math.min(t.atk, (window.App && App.monsterAtkCap) ? App.monsterAtkCap(player) : t.atk)}`),
            el('span', { class: 'chip' }, `🏆 擊敗 ${kills} 次`)
          ),
          sk ? el('div', { class: 'dex-skill-box', style: `border-color:${sk.color}` },
            el('div', { class: 'dex-skill-head', style: `color:${sk.color}` }, `${sk.icon} 出戰小技能：${sk.name}｜${sk.shortText}`),
            el('div', { class: 'dex-skill-desc' }, sk.desc)
          ) : null,
          el('div', { class: 'dex-modal-desc' },
            el('div', { class: 'dex-desc-text' }, m.desc || '神秘的方塊冒險島怪獸！'),
            window.speechSynthesis ? el('button', {
              class: 'review-speak', 'aria-label': '朗讀說明',
              onclick: () => App.speak(`${m.zh}。${m.desc || ''}`)
            }, '🔊') : null
          ),
          $partnerBtn,
          el('button', {
            class: 'action-btn c-green',
            style: 'margin-top:10px;width:100%',
            onclick: () => { backdrop.remove(); }
          }, '👍 關閉圖鑑卡')
        )
      );
      backdrop.addEventListener('click', () => backdrop.remove());
      document.body.appendChild(backdrop);
    }

    function render() {
      const ds = getDexStatus(player);
      const activeP = getActivePartner(player);
      const pct = ds.total > 0 ? Math.round((ds.unlockedCount / ds.total) * 100) : 0;
      $root.innerHTML = '';

      // 目前出戰夥伴卡片
      const $partnerBar = activeP
        ? el('div', { class: 'dex-partner-bar', style: `border-color:${activeP.skill.color}` },
            el('img', {
              class: 'dex-partner-img',
              src: window.getMonsterImgSrc ? window.getMonsterImgSrc(activeP.monster) : 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==#monster:'+activeP.monster.id,
              alt: activeP.monster.zh
            }),
            el('div', { class: 'dex-partner-info' },
              el('div', { class: 'dex-partner-title' }, `🤝 出戰夥伴：${activeP.monster.zh}（${activeP.skill.icon} ${activeP.skill.name}）`),
              el('div', { class: 'dex-partner-desc' }, activeP.skill.desc)
            ),
            el('button', {
              class: 'pill-btn',
              onclick: () => { setPartnerId(player, ''); render(); }
            }, '卸下')
          )
        : el('div', { class: 'dex-partner-bar empty' },
            el('div', { class: 'dex-partner-info' },
              el('div', { class: 'dex-partner-title' }, '🤝 尚未選擇出戰夥伴'),
              el('div', { class: 'dex-partner-desc' }, isTest ? '🧪 測試模式：點擊下方任一怪獸卡片即可裝備測試技能！' : '點擊任何已解鎖的怪獸卡片，就能帶牠一起出戰發動小技能喔！')
            )
          );

      // 頂部進度與免費抽獎里程碑卡片
      const $claimBtn = ds.pendingSpins > 0
        ? el('button', {
            class: 'action-btn c-orange dex-claim-btn',
            onclick: () => {
              if (!consumeDexSpin(player)) return;
              if (App.openBonusWheel) {
                App.openBonusWheel(player, '圖鑑里程碑免費抽獎！', () => showDex(player));
              }
            }
          }, `🎰 領取免費轉盤（可抽 ${ds.pendingSpins} 次！）`)
        : el('div', { class: 'dex-next-hint' },
            ds.unlockedCount >= ds.total
              ? `🎊 恭喜！${ds.total} 隻怪獸全部收服完成！`
              : `🔒 再解鎖 ${ds.toNext} 隻怪獸，即可獲得 1 次免費轉盤抽獎！`);

      $root.appendChild(el('div', { class: 'dex-summary' },
        el('div', { class: 'dex-sum-top' },
          el('div', { class: 'dex-sum-title' }, `📖 ${player} 的怪獸圖鑑`),
          el('div', { class: 'dex-sum-count' }, `已解鎖 ${ds.unlockedCount} / ${ds.total} 隻（${pct}%）`)
        ),
        el('div', { class: 'dex-progress-bar' },
          el('div', { class: 'dex-progress-fill', style: `width:${pct}%` })
        ),
        $claimBtn,
        $partnerBar
      ));

      // 等級篩選列
      const $filters = el('div', { class: 'dex-filters' },
        [{ t: 0, label: `全部 (${allMonsters.length})` }, { t: 1, label: '⭐ LV.1' }, { t: 2, label: '⭐⭐ LV.2' },
         { t: 3, label: '⭐⭐⭐ LV.3' }, { t: 4, label: '⭐⭐⭐⭐ LV.4' }, { t: 5, label: '⭐⭐⭐⭐⭐ LV.5' }]
          .map(f => el('button', {
            class: 'pill-btn ' + (filterTier === f.t ? 'on' : ''),
            onclick: () => { filterTier = f.t; render(); }
          }, f.label))
      );
      $root.appendChild($filters);

      // 已公開怪獸編號卡片網格（101–200 號 weight:0 未公開，不顯示）
      const curPartnerId = getPartnerId(player);
      const shown = filterTier === 0 ? allMonsters : allMonsters.filter(m => m.tier === filterTier);
      const $grid = el('div', { class: 'dex-grid' },
        shown.map(m => {
          const kills = Number(ds.dex[m.id]) || 0;
          const unlocked = isTest || kills > 0;
          const numStr = `#${String(m.no || 0).padStart(3, '0')}`;
          if (!unlocked) {
            return el('div', { class: 'dex-card locked' },
              el('div', { class: 'dex-card-no' }, numStr),
              el('div', { class: 'dex-card-q' }, '？？？'),
              el('div', { class: 'dex-card-sub' }, '尚未擊敗')
            );
          }
          const t = tiers[m.tier] || { color: '#00b06f', stars: '⭐' };
          const sk = window.getMonsterSkill ? window.getMonsterSkill(m) : null;
          const isPartner = curPartnerId === m.id;
          const imgSrc = window.getMonsterImgSrc ? window.getMonsterImgSrc(m) : 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==#monster:'+m.id;
          return el('button', {
            class: 'dex-card unlocked' + (isPartner ? ' is-partner' : ''),
            style: `border-color:${isPartner ? '#f59e0b' : t.color}`,
            onclick: () => openMonsterModal(m, kills)
          },
            el('div', { class: 'dex-card-no' }, numStr),
            el('div', { class: 'dex-card-kills' }, isPartner ? '出戰中' : `×${kills}`),
            sk ? el('div', { class: 'dex-card-skill', style: `background:${sk.color}`, title: sk.name }, sk.icon) : null,
            el('img', { class: 'dex-card-img', src: imgSrc, alt: m.zh }),
            el('div', { class: 'dex-card-name' }, m.zh),
            el('div', { class: 'dex-card-stars' }, t.stars)
          );
        })
      );
      $root.appendChild($grid);
      $root.appendChild(el('div', { style: 'text-align:center;margin:16px 0' },
        el('button', { class: 'action-btn c-blue', onclick: () => App.showLevel(App.state.level, App.state.currentIsland || null) }, '⬅️ 返回遊戲選單')
      ));
    }

    render();
    App.setScreen([$root], { title: `📖 ${player} 的怪獸圖鑑`, screen: 'level' });
  }

  /* ---------- 🗺️ 五大主題島嶼與每日冒險任務 ---------- */
  const DAILY_PREFIX = 'mi_daily_v1:';
  const DAILY_CORRECT_GOAL = 30;
  const DAILY_CHEST_COINS = 30;

  function todayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function hashSeed(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function makeSeededRand(seed) {
    let s = seed >>> 0;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function emptyDaily(date) {
    return {
      date,
      wonGamesByIsland: { math: [], idiom: [], en: [], brain: [], life: [] },
      playedGames: [],
      perfectGames: [],
      totalWins: 0,
      totalCorrectEst: 0,
      rescue3Claimed: false,
      questChestClaimed: false,
      updatedAt: 0
    };
  }

  function loadDaily(player) {
    const date = todayKey();
    if (window.App && App.state && App.state.testMode) {
      if (!App.state.testDaily || App.state.testDaily.date !== date) {
        App.state.testDaily = emptyDaily(date);
      }
      return App.state.testDaily;
    }
    let cached = null;
    try {
      const raw = localStorage.getItem(DAILY_PREFIX + player + ':' + date);
      if (raw) cached = cleanDaily(JSON.parse(raw));
      if (cached && cached.date !== date) cached = null;
    } catch (e) {}
    const st = loadLocal(player);
    const stored = cleanDaily(st.shopBought && st.shopBought._daily);
    // 同一天：本機快取與雲端存檔取聯集；存檔若是昨天，快取/空的今天勝出
    let merged = mergeDaily(cached || emptyDaily(date), stored);
    if (!merged || merged.date !== date) merged = emptyDaily(date);
    merged = cleanDaily(merged) || emptyDaily(date);
    // 遷移/補齊：把合併結果寫回快取與玩家存檔（不直接推送，避免讀取時連環同步；
    // syncFromSheet/pushToSheet/saveDaily 會負責上傳）
    try {
      if (JSON.stringify(cached) !== JSON.stringify(merged)) {
        localStorage.setItem(DAILY_PREFIX + player + ':' + date, JSON.stringify(merged));
      }
    } catch (e) {}
    if (JSON.stringify(stored) !== JSON.stringify(merged) && dailyHasProgress(merged)) {
      if (!st.shopBought || typeof st.shopBought !== 'object') st.shopBought = {};
      st.shopBought._daily = merged;
      saveLocal(player, st);
    }
    return merged;
  }

  function saveDaily(player, data, opts) {
    const clean = cleanDaily(data) || emptyDaily(todayKey());
    if (window.App && App.state && App.state.testMode) {
      App.state.testDaily = clean;
      return clean;
    }
    clean.updatedAt = Date.now();
    try {
      localStorage.setItem(DAILY_PREFIX + player + ':' + clean.date, JSON.stringify(clean));
    } catch (e) {}
    const st = loadLocal(player);
    if (!st.shopBought || typeof st.shopBought !== 'object') st.shopBought = {};
    st.shopBought._daily = mergeDaily(st.shopBought._daily, clean);
    saveLocal(player, st);
    // 每日進度本身也要上雲端，換裝置才看得到今日已挑戰/拯救/領獎狀態。
    // claimDailyChest 會緊接著 addCoins 推送同一份存檔，故可傳 push:false 避免重複。
    if (!opts || opts.push !== false) {
      pushToSheet(player, st, '每日進度同步',
        `今日已挑戰 ${st.shopBought._daily.playedGames.length} 款、通關 ${st.shopBought._daily.totalWins} 場`);
    }
    return st.shopBought._daily;
  }

  function getIslandTarget(islandId, availableByIsland) {
    const list = (availableByIsland && availableByIsland[islandId]) || [];
    const cap = list.length > 0 ? list.length : 3;
    return Math.min(3, cap);
  }

  function getDailyQuests(player, availableGames) {
    const date = todayKey();
    const d = loadDaily(player);
    const pool = Array.isArray(availableGames) ? availableGames.slice() : [];
    const rng = makeSeededRand(hashSeed(`${player}:${date}`));
    const pick = (arr) => arr[Math.floor(rng() * arr.length)];

    let q1Game = null;
    let q2Game = null;
    if (pool.length > 0) {
      q1Game = pick(pool);
      const diffIsland = pool.filter(g => g.island !== q1Game.island && g.key !== q1Game.key);
      const q2Pool = diffIsland.length > 0 ? diffIsland : pool.filter(g => g.key !== q1Game.key);
      q2Game = q2Pool.length > 0 ? pick(q2Pool) : q1Game;
    }

    const q1Done = q1Game ? d.playedGames.includes(q1Game.key) : false;
    const q2Done = q2Game ? d.perfectGames.includes(q2Game.key) : false;
    const q3Val = Math.min(DAILY_CORRECT_GOAL, d.totalCorrectEst);
    const q3Done = d.totalCorrectEst >= DAILY_CORRECT_GOAL;

    const quests = [
      {
        id: 'play',
        icon: '🎮',
        title: q1Game ? `挑戰 1 次「${q1Game.name}」` : '挑戰 1 場冒險',
        progress: q1Done ? '1 / 1' : '0 / 1',
        done: q1Done,
        island: q1Game ? q1Game.island : null,
        gameKey: q1Game ? q1Game.key : null,
        gameName: q1Game ? q1Game.name : null
      },
      {
        id: 'perfect',
        icon: '✨',
        title: q2Game ? `在「${q2Game.name}」滿血通關 1 次` : '滿血通關 1 次',
        progress: q2Done ? '1 / 1' : '0 / 1',
        done: q2Done,
        island: q2Game ? q2Game.island : null,
        gameKey: q2Game ? q2Game.key : null,
        gameName: q2Game ? q2Game.name : null
      },
      {
        id: 'correct',
        icon: '⚔️',
        title: `今天累計答對 ${DAILY_CORRECT_GOAL} 題`,
        progress: `${q3Val} / ${DAILY_CORRECT_GOAL}`,
        done: q3Done,
        island: null,
        gameKey: null,
        gameName: null
      }
    ];
    return {
      date,
      quests,
      completedCount: quests.filter(q => q.done).length,
      allDone: quests.every(q => q.done),
      claimed: d.questChestClaimed,
      chestCoins: DAILY_CHEST_COINS
    };
  }

  function getIslandDailyStatus(player, islandId, availableByIsland) {
    const d = loadDaily(player);
    const wonList = d.wonGamesByIsland[islandId] || [];
    const target = getIslandTarget(islandId, availableByIsland);
    const uniqueCount = wonList.length;
    return {
      islandId,
      wonKeys: wonList,
      count: uniqueCount,
      target,
      rescued: uniqueCount >= target
    };
  }

  function getWorldStatus(player, availableByIsland) {
    const ids = ['math', 'idiom', 'en', 'brain', 'life'];
    const d = loadDaily(player);
    const islands = {};
    let rescuedCount = 0;
    ids.forEach(id => {
      const st = getIslandDailyStatus(player, id, availableByIsland);
      islands[id] = st;
      if (st.rescued) rescuedCount++;
    });
    return {
      date: d.date,
      islands,
      rescuedCount,
      totalIslands: ids.length,
      canClaimRescue3: rescuedCount >= 3 && !d.rescue3Claimed,
      rescue3Claimed: d.rescue3Claimed,
      totalWins: d.totalWins,
      totalCorrectEst: d.totalCorrectEst
    };
  }

  function recordDailyProgress(player, { gameKey, islandId, won, perfect, tier = 1, correctEst = 0, availableByIsland }) {
    if (!gameKey || !islandId) return { alreadyRescued: false, justRescued: false, rescuedCount: 0 };
    const d = loadDaily(player);
    const target = getIslandTarget(islandId, availableByIsland);
    if (!Array.isArray(d.wonGamesByIsland[islandId])) d.wonGamesByIsland[islandId] = [];
    const beforeCount = d.wonGamesByIsland[islandId].length;
    const alreadyRescued = beforeCount >= target;

    if (!d.playedGames.includes(gameKey)) d.playedGames.push(gameKey);
    if (won) {
      d.totalWins = (Number(d.totalWins) || 0) + 1;
      if (!d.wonGamesByIsland[islandId].includes(gameKey)) {
        d.wonGamesByIsland[islandId].push(gameKey);
      }
      if (perfect && !d.perfectGames.includes(gameKey)) {
        d.perfectGames.push(gameKey);
      }
    }
    const tierHp = (window.MONSTER_TIERS && window.MONSTER_TIERS[tier] && window.MONSTER_TIERS[tier].hp) || 8;
    const gain = correctEst > 0 ? correctEst : (won ? tierHp : 2);
    d.totalCorrectEst = (Number(d.totalCorrectEst) || 0) + gain;
    saveDaily(player, d);

    const afterCount = d.wonGamesByIsland[islandId].length;
    const justRescued = !alreadyRescued && afterCount >= target;
    const ws = getWorldStatus(player, availableByIsland);
    return {
      alreadyRescued,
      justRescued,
      islandCount: afterCount,
      islandTarget: target,
      rescuedCount: ws.rescuedCount
    };
  }

  function claimRescue3Bonus(player, availableByIsland) {
    const ws = getWorldStatus(player, availableByIsland);
    if (!ws.canClaimRescue3) return false;
    const d = loadDaily(player);
    d.rescue3Claimed = true;
    saveDaily(player, d);
    return true;
  }

  /* ---------- 🎰 道具扭蛋機（30 金幣／抽，含 8 種道具＋空扭蛋＋轉蛋＆開蛋動畫） ---------- */
  const GACHA_PRICE = 30;
  const GACHA_PITY_MAX = 5;
  const GACHA_ITEMS = [
    { id: 'empty',     rarity: 'empty',  weight: 10, icon: '💨', name: '空扭蛋',     short: '差一點點！裡面是空氣～', desc: '咔啦咔啦…裡面是香香的空氣！再接再厲，下次一定中大獎！', color: '#94a3b8' },
    { id: 'shield',    rarity: 'common', weight: 18, icon: '🛡️', name: '免死金牌',   short: '抵擋 1 次答錯不扣血',   desc: '戰鬥中點擊使用，本局可抵擋 1 次答錯不扣血（仍需看正確答案）。', color: '#0ea5e9' },
    { id: 'lens',      rarity: 'common', weight: 16, icon: '🔍', name: '提示放大鏡', short: '幫你刪掉 1 個錯誤選項', desc: '選擇題畫面點擊使用，幫你劃掉 1 個錯誤選項（每局限用 1 次）。', color: '#22c55e' },
    { id: 'hourglass', rarity: 'common', weight: 14, icon: '⏳', name: '沙漏加時器', short: '限時遊戲 +8 秒／放慢', desc: '在限時遊戲點擊使用，立即 +8 秒（賽車／打地鼠會放慢節奏 8 秒）。', color: '#8b5cf6' },
    { id: 'carrot',    rarity: 'rare',   weight: 10, icon: '⚡', name: '爆氣胡蘿蔔', short: '爆氣＋3 題 2 倍傷', desc: '點擊後立刻爆氣，接下來 3 題答對都造成 2 倍傷害！', color: '#f97316' },
    { id: 'magnet',    rarity: 'rare',   weight: 10, icon: '🧲', name: '吸金磁鐵',   short: '過關結算額外 +15 金幣', desc: '戰鬥中啟用後，這場過關結算額外獲得 +15 金幣！', color: '#eab308' },
    { id: 'heart',     rarity: 'rare',   weight: 10, icon: '❤️', name: '急救愛心果', short: '立刻恢復 3 顆愛心',     desc: '戰鬥中隨時點擊使用，立刻恢復 3 顆愛心！', color: '#ef4444' },
    { id: 'clover',    rarity: 'legend', weight: 7,  icon: '🍀', name: '黃金四葉草', short: '轉盤 BONUS 機率 +15%',  desc: '啟用後，本局過關的九宮格轉盤，全字卡大獎 BONUS 機率 +15%！', color: '#10b981' },
    { id: 'ticket',    rarity: 'legend', weight: 5,  icon: '🎟️', name: '島嶼再戰券', short: '已拯救島嶼再拿 1 次轉盤', desc: '在今日已拯救的島嶼過關時使用，可額外再獲得 1 次過關轉盤！', color: '#f59e0b' }
  ];

  const GACHA_USABLE = GACHA_ITEMS.filter(x => x.id !== 'empty');

  function getItemMeta(id) {
    return GACHA_ITEMS.find(x => x.id === id) || null;
  }

  function getItems(player) {
    if (window.App && App.state && App.state.testMode) {
      if (!App.state.testItems) App.state.testItems = {};
      return App.state.testItems;
    }
    const st = loadLocal(player);
    const sb = (st && st.shopBought) || {};
    return (sb._items && typeof sb._items === 'object') ? sb._items : {};
  }

  function getGachaPity(player) {
    if (window.App && App.state && App.state.testMode) {
      return Number(App.state.testGachaPity) || 0;
    }
    const st = loadLocal(player);
    const sb = (st && st.shopBought) || {};
    return Math.max(0, Number(sb._gachaPity) || 0);
  }

  function addItem(player, itemId, qty = 1) {
    if (!itemId || itemId === 'empty') return 0;
    if (window.App && App.state && App.state.testMode) {
      if (!App.state.testItems) App.state.testItems = {};
      App.state.testItems[itemId] = (Number(App.state.testItems[itemId]) || 0) + qty;
      return App.state.testItems[itemId];
    }
    const st = loadLocal(player);
    if (!st.shopBought || typeof st.shopBought !== 'object') st.shopBought = {};
    if (!st.shopBought._items || typeof st.shopBought._items !== 'object') st.shopBought._items = {};
    st.shopBought._items[itemId] = (Number(st.shopBought._items[itemId]) || 0) + qty;
    st.shopBought._itemsUpdatedAt = Date.now();
    const meta = getItemMeta(itemId);
    pushToSheet(player, st, '獲得道具', `${meta ? meta.icon + meta.name : itemId} ×${qty}`);
    return st.shopBought._items[itemId];
  }

  function useItem(player, itemId) {
    if (!itemId) return { ok: false, left: 0 };
    if (window.App && App.state && App.state.testMode) {
      if (!App.state.testItems) App.state.testItems = {};
      const cur = Number(App.state.testItems[itemId]) || 0;
      if (cur <= 0) return { ok: false, left: 0 };
      App.state.testItems[itemId] = cur - 1;
      return { ok: true, left: cur - 1 };
    }
    const st = loadLocal(player);
    const sb = (st && st.shopBought) || {};
    const items = (sb._items && typeof sb._items === 'object') ? sb._items : {};
    const cur = Number(items[itemId]) || 0;
    if (cur <= 0) return { ok: false, left: 0 };
    items[itemId] = cur - 1;
    st.shopBought._items = items;
    st.shopBought._itemsUpdatedAt = Date.now();
    const meta = getItemMeta(itemId);
    pushToSheet(player, st, '使用道具', `${meta ? meta.icon + meta.name : itemId}（剩餘 ${items[itemId]}）`);
    return { ok: true, left: items[itemId] };
  }

  function pickWeighted(pool) {
    const total = pool.reduce((s, x) => s + x.weight, 0);
    let r = Math.random() * total;
    for (let i = 0; i < pool.length; i++) {
      r -= pool[i].weight;
      if (r <= 0) return pool[i];
    }
    return pool[pool.length - 1];
  }

  function rollGacha(player) {
    const isTest = !!(window.App && App.state && App.state.testMode);
    const st = loadLocal(player);
    if (!isTest && (Number(st.coins) || 0) < GACHA_PRICE) {
      return { ok: false, reason: `金幣不夠囉！需要 ${GACHA_PRICE} 金幣才能轉扭蛋～` };
    }
    const pity = getGachaPity(player);
    const hitPity = pity >= GACHA_PITY_MAX - 1;
    const pool = hitPity
      ? GACHA_ITEMS.filter(x => x.rarity === 'rare' || x.rarity === 'legend')
      : GACHA_ITEMS;
    const picked = pickWeighted(pool);
    const nextPity = (picked.rarity === 'rare' || picked.rarity === 'legend') ? 0 : (pity + 1);

    if (isTest) {
      App.state.testGachaPity = nextPity;
      if (picked.id !== 'empty') {
        if (!App.state.testItems) App.state.testItems = {};
        App.state.testItems[picked.id] = (Number(App.state.testItems[picked.id]) || 0) + 1;
      }
      return { ok: true, item: picked, isPity: hitPity, pity: nextPity, state: st };
    }

    st.coins = Math.max(0, (Number(st.coins) || 0) - GACHA_PRICE);
    if (!st.shopBought || typeof st.shopBought !== 'object') st.shopBought = {};
    if (!st.shopBought._items || typeof st.shopBought._items !== 'object') st.shopBought._items = {};
    if (picked.id !== 'empty') {
      st.shopBought._items[picked.id] = (Number(st.shopBought._items[picked.id]) || 0) + 1;
    }
    st.shopBought._gachaPity = nextPity;
    st.shopBought._itemsUpdatedAt = Date.now();
    pushToSheet(player, st, '扭蛋抽獎',
      `花費 ${GACHA_PRICE} 金幣 → ${picked.icon} ${picked.name}${hitPity ? '（保底！）' : ''}`);
    return { ok: true, item: picked, isPity: hitPity, pity: nextPity, state: st };
  }

  function gachaMachineSvg() {
    return window.svg3dImg('gacha','gacha-svg gacha-3d');
  }

  function buildGachaSection(player, getSt, setSt, setToast, rerender) {
    const { el } = App;
    const isTest = !!(window.App && App.state && App.state.testMode);
    const st = getSt();
    const pity = getGachaPity(player);
    const inv = getItems(player);
    const canAfford = isTest || (Number(st.coins) || 0) >= GACHA_PRICE;
    let busy = false;

    const $machine = el('div', { class: 'gacha-machine', html: gachaMachineSvg() });
    const $dropSlot = el('div', { class: 'gacha-drop-slot' });
    const $btn = el('button', {
      class: 'action-btn ' + (canAfford ? 'c-orange' : ''),
      disabled: !canAfford
    }, isTest ? '🧪 免費體驗扭蛋！（測試）' : ['🎰 投幣轉扭蛋（', App.coinIcon(), ` ${GACHA_PRICE}）`]);

    function showOpenCapsuleModal(res) {
      const item = res.item;
      const rarLabel = item.rarity === 'legend' ? '🟡 超稀有傳說'
        : (item.rarity === 'rare' ? '🔵 稀有'
        : (item.rarity === 'common' ? '⚪ 普通' : '💨 空扭蛋'));
      let opened = false;

      const $capTop = el('div', { class: `cap-half cap-top r-${item.rarity}` });
      const $capBot = el('div', { class: `cap-half cap-bot r-${item.rarity}` });
      const $capsule = el('button', { class: 'gacha-capsule-big', 'aria-label': '點擊打開扭蛋' },
        $capTop, $capBot, el('div', { class: 'cap-hint' }, '👆 點一下打開扭蛋！'));
      const $reveal = el('div', { class: 'gacha-reveal', hidden: true },
        el('div', { class: `gacha-rarity r-${item.rarity}` },
          res.isPity ? `${rarLabel}・✨ 保底命中！` : rarLabel),
        el('div', { class: 'gacha-reveal-icon' }, item.icon),
        el('div', { class: 'gacha-reveal-name' }, item.name),
        el('div', { class: 'gacha-reveal-desc' }, item.desc),
        el('button', {
          class: 'action-btn c-green',
          style: 'margin-top:14px;width:100%',
          onclick: () => { backdrop.remove(); rerender(); }
        }, item.id === 'empty' ? '😅 好吧，下次加油！' : '🎉 收進道具背包！')
      );

      const backdrop = el('div', { class: 'modal-backdrop' },
        el('div', { class: 'modal-box gacha-modal', onclick: (e) => e.stopPropagation() },
          el('div', { class: 'gacha-modal-title' }, '🎁 扭蛋掉出來啦！'),
          $capsule,
          $reveal
        )
      );

      $capsule.addEventListener('click', () => {
        if (opened) return;
        opened = true;
        $capsule.classList.add('opening');
        if (item.rarity === 'empty') {
          App.sfx('wrong');
        } else {
          App.sfx(item.rarity === 'legend' ? 'fever' : 'win');
          App.confetti(item.rarity === 'legend' ? 140 : (item.rarity === 'rare' ? 80 : 40));
        }
        setTimeout(() => {
          $capsule.hidden = true;
          $reveal.hidden = false;
        }, 520);
      });

      document.body.appendChild(backdrop);
    }

    $btn.addEventListener('click', () => {
      if (busy) return;
      const res = rollGacha(player);
      if (!res.ok) {
        setToast(res.reason, 'bad');
        return;
      }
      busy = true;
      $btn.disabled = true;
      setSt(res.state);
      App.sfx('flip');
      $machine.classList.add('spinning');
      $dropSlot.innerHTML = '';

      // 轉出蛋動畫（先搖晃轉把手 → 扭蛋彈出滾落 → 跳出開蛋視窗）
      setTimeout(() => {
        $machine.classList.remove('spinning');
        const $ball = el('div', { class: `gacha-rolled-ball r-${res.item.rarity}` });
        $dropSlot.appendChild($ball);
        App.sfx('good');
        setTimeout(() => {
          busy = false;
          showOpenCapsuleModal(res);
        }, 680);
      }, 950);
    });

    const $bag = el('div', { class: 'gacha-bag-grid' },
      GACHA_USABLE.map(it => {
        const cnt = Number(inv[it.id]) || 0;
        return el('div', { class: `bag-item r-${it.rarity}` + (cnt > 0 ? ' owned' : ' empty') },
          el('div', { class: 'bag-icon' }, it.icon),
          el('div', { class: 'bag-name' }, it.name),
          el('div', { class: 'bag-short' }, it.short),
          el('div', { class: 'bag-qty' }, `×${cnt}`)
        );
      })
    );

    return el('div', { class: 'gacha-section' },
      el('div', { class: 'section-title' }, '🎰 道具扭蛋機（每抽 ', App.coinIcon(), ` ${GACHA_PRICE}・含 8 種道具＋空扭蛋）`),
      el('div', { class: 'gacha-card' },
        el('div', { class: 'gacha-left' }, $machine, $dropSlot),
        el('div', { class: 'gacha-right' },
          el('div', { class: 'gacha-pity' },
            `✨ 保底進度：${pity} / ${GACHA_PITY_MAX}（第 ${GACHA_PITY_MAX} 抽必出 🔵稀有以上！）`),
          el('div', { class: 'gacha-rates' },
            '⚪ 普通 48% ｜ 🔵 稀有 30% ｜ 🟡 傳說 12% ｜ 💨 空扭蛋 10%'),
          $btn
        )
      ),
      el('div', { class: 'section-title', style: 'margin-top:12px' }, '🎒 我的道具背包（進入遊戲打怪時可使用！）'),
      $bag
    );
  }

  function claimDailyChest(player, availableGames) {
    const qs = getDailyQuests(player, availableGames);
    if (!qs.allDone || qs.claimed) return false;
    const d = loadDaily(player);
    d.questChestClaimed = true;
    saveDaily(player, d, { push: false }); // addCoins 緊接著推送同一份存檔（含 _daily）
    if (!(window.App && App.state && App.state.testMode)) {
      addCoins(player, DAILY_CHEST_COINS, '完成每日 3 個冒險任務寶箱');
    }
    return true;
  }

  window.Rewards = {
    CONFIG,
    ALL_CARDS,
    prizesForCard,
    loadLocal,
    syncFromSheet,
    getAdminConfig,
    syncAdminConfig,
    buildWheelSlots,
    grantReward,
    rollSuitCoinBonus,
    rollChest,
    exchangeCerts,
    sellCard,
    buyShopCard,
    getOutfit,
    buySuit,
    equipSuit,
    buyWeapon,
    buyOutfitItem,
    equipOutfitItem,
    resetTestOutfit,
    fusePrize,
    redeemVoucher,
    getPlayStatus,
    getTotalPlayStatus,
    recordPlay,
    getPlayCounts,
    GAME_CATALOG,
    resetPlayLimits,
    getDexStatus,
    recordDefeat,
    consumeDexSpin,
    getPartnerId,
    setPartnerId,
    getActivePartner,
    addCoins,
    getDailyQuests,
    getIslandDailyStatus,
    getWorldStatus,
    recordDailyProgress,
    claimRescue3Bonus,
    claimDailyChest,
    GACHA_PRICE,
    GACHA_ITEMS,
    getItemMeta,
    getItems,
    addItem,
    useItem,
    getGachaPity,
    rollGacha,
    showDex,
    getApiUrl,
    setApiUrl,
    showHub,
    verifyAdmin,
    isAdminSessionValid,
    showAdmin
  };
})();
