/**
 * 🧱 方塊冒險島 Google Sheet 同步後端（v164 安全性改善版）
 *
 * 【部署前必做：Script Properties】
 * Apps Script 編輯器左側「專案設定（齒輪）」→「指令碼屬性」→「新增指令碼屬性」，新增：
 *   ADMIN_PASSWORD      家長後台新密碼（請換掉曾公開過的舊密碼；至少 8 個字元，勿寫回 repo）
 *   SYNC_TOKEN          同步 token（值必須與網站 js/rewards.js 的 CONFIG.SYNC_TOKEN 完全相同）
 *   ALLOW_LEGACY_WRITES true（過渡期接受 v163 以前無 token 的舊格式；v164 上線且裝置都重新整理後改 false）
 *
 * 【重新部署且保持網址不變】
 * 「部署」→「管理部署作業」→ 選目前的網頁應用程式 → 鉛筆圖示編輯 →
 * 版本選「新版本」→ 執行身分「我」、存取權「所有人」→「部署」。
 * 不要用「新增部署作業」，否則會產生新網址，網站會連到舊後端。
 *
 * 安全模型：SYNC_TOKEN 會出現在公開前端，只能擋隨機掃描／誤觸，不能擋看過原始碼的人；
 * 真正的後台保護是 ADMIN_PASSWORD 只存在 Script Properties，驗證成功後發 30 分鐘簽章 session，
 * 後台設定與管理員調整資產的寫入都必須帶有效 session。正常存檔另有欄位清洗、增幅截斷與單調合併。
 *
 * 【造型商店】_outfit（owned/equipped）的清洗與購買扣款驗證在本檔，網站上線前必須先依上方
 * 「重新部署且保持網址不變」步驟貼上新版並部署新版本；未重部署時舊後端會丟棄 _outfit，
 * 前端本機造型仍保留（mergeProtectedMeta 合併），但雲端不存造型、換裝置不同步。
 */

const SHEET_PLAYERS = 'Players';
const SHEET_LOGS = 'Logs';
const ALLOWED_PLAYERS = ['Ollie', '珊珊', 'Vic', '__CONFIG__'];
const CARD_CHARS = ['吃', '牛', '排', '燒', '肉', '海', '底', '撈', '十', '二', '段', 'I', 'P', 'A', 'D'];
const ADMIN_SESSION_MS = 30 * 60 * 1000;
const MAX_BODY_CHARS = 200000;

// 正常遊玩單次寫入的增減幅上限。超過時截斷而非整筆拒絕；前端收到 clamped 會自動補送，
// 因此離線累積的合法進度能分批追上雲端，不會因一次增幅太大而永遠同步失敗。
const LIMITS = {
  coinsUp: 300,        // 轉盤／寶箱單次最多 30，300 已涵蓋多次獎勵與獎狀兌換
  coinsDown: 500,      // 買卡預設 100、扭蛋 30；500 涵蓋調高售價後的正常消費。
                       // 造型購買另加「本次新造型總價」的扣款額度（見 mergeState_），
                       // 傳說造型 3000 才能與 owned 在同一次寫入原子扣款，不必分批補送。
  certsUp: 10,
  certsDown: 20,
  cardEachDelta: 10,
  cardsTotalDelta: 20,
  voucherNew: 10,
  voucherRemoved: 10,
  dexEachUp: 20,
  itemEachDelta: 20,
  outfitNew: 3         // 造型 owned 單次最多新增 3 件，超過截斷並回 clamped，前端自動補送分批追上
};

// 造型商店白名單＋價格（與 js/outfit.js CATALOG 一致：男生/女生 × 6 類 × 7 件＝84 件）。
// 後端用它清洗 _outfit（珊珊只能 g-、Ollie/Vic 只能 b-），也用價格做購買扣款驗證；
// 改目錄價格/新增商品時，這裡必須同步更新並重新部署，否則新商品會被後端丟棄。
const OUTFIT_CATS = ['top', 'pants', 'shoes', 'hair', 'eyes', 'weapon'];
const OUTFIT_PRICES = {
  // boy-top
  'b-top-flame-tee': 150, 'b-top-ocean-hoodie': 220, 'b-top-soccer-jersey': 180, 'b-top-dino-jacket': 300, 'b-top-ninja-suit': 650, 'b-top-knight-armor': 900, 'b-top-dragon-robe': 2600,
  // boy-pants
  'b-pants-denim': 120, 'b-pants-check-shorts': 140, 'b-pants-sport': 160, 'b-pants-cargo': 200, 'b-pants-ninja': 550, 'b-pants-knight': 850, 'b-pants-dragon-gold': 2200,
  // boy-shoes
  'b-shoes-canvas': 100, 'b-shoes-runner': 180, 'b-shoes-skate': 220, 'b-shoes-hiking': 280, 'b-shoes-ninja-tabi': 600, 'b-shoes-jet': 800, 'b-shoes-gold-boots': 2400,
  // boy-hair
  'b-hair-spiky': 150, 'b-hair-cap': 180, 'b-hair-curly': 200, 'b-hair-mohawk': 280, 'b-hair-silver': 700, 'b-hair-flame': 900, 'b-hair-super-gold': 2800,
  // boy-eyes
  'b-eyes-round': 120, 'b-eyes-shades': 200, 'b-eyes-goggles': 260, 'b-eyes-star': 300, 'b-eyes-pirate': 550, 'b-eyes-tech-visor': 750, 'b-eyes-dragon-gold': 2500,
  // boy-weapon
  'b-weapon-wood-sword': 150, 'b-weapon-bat': 180, 'b-weapon-water-gun': 200, 'b-weapon-bow': 300, 'b-weapon-laser-gun': 850, 'b-weapon-flame-sword': 950, 'b-weapon-holy-sword': 3000,
  // girl-top
  'g-top-floral-blouse': 150, 'g-top-pink-dress': 200, 'g-top-sailor': 280, 'g-top-ballet-tutu': 300, 'g-top-ice-gown': 900, 'g-top-mermaid-gown': 1000, 'g-top-star-queen': 3000,
  // girl-pants
  'g-pants-denim-shorts': 120, 'g-pants-pink-pants': 160, 'g-pants-plaid-skirt': 220, 'g-pants-rainbow-skirt': 280, 'g-pants-ice-skirt': 700, 'g-pants-mermaid-tail': 950, 'g-pants-star-tutu': 2300,
  // girl-shoes
  'g-shoes-canvas': 100, 'g-shoes-sandals': 140, 'g-shoes-mary-jane': 180, 'g-shoes-ballet': 220, 'g-shoes-ice-boots': 750, 'g-shoes-crystal': 900, 'g-shoes-star': 2400,
  // girl-hair
  'g-hair-bow-band': 150, 'g-hair-bun': 180, 'g-hair-twin-tails': 200, 'g-hair-long-curls': 280, 'g-hair-ice-braid': 800, 'g-hair-rainbow': 950, 'g-hair-star-queen': 2700,
  // girl-eyes
  'g-eyes-round': 120, 'g-eyes-heart': 180, 'g-eyes-flower': 240, 'g-eyes-butterfly': 300, 'g-eyes-star-shades': 600, 'g-eyes-gem': 700, 'g-eyes-queen-diamond': 2600,
  // girl-weapon
  'g-weapon-bubble-gun': 180, 'g-weapon-heart-wand': 200, 'g-weapon-flower-staff': 280, 'g-weapon-bow': 300, 'g-weapon-rainbow-wand': 850, 'g-weapon-ice-wand': 900, 'g-weapon-queen-staff': 3000
};

function prop_(name) {
  return PropertiesService.getScriptProperties().getProperty(name) || '';
}

function legacyAllowed_() {
  // 未設定時預設允許，確保先部署後端、後 push 網站的過渡期不中斷同步。
  return String(prop_('ALLOW_LEGACY_WRITES') || 'true').toLowerCase() !== 'false';
}

function safeEqual_(a, b) {
  a = String(a || ''); b = String(b || '');
  let diff = a.length ^ b.length;
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) {
    diff |= (a.charCodeAt(i % Math.max(1, a.length)) || 0) ^ (b.charCodeAt(i % Math.max(1, b.length)) || 0);
  }
  return diff === 0 && a.length > 0;
}

function ensureSheets_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let pSheet = ss.getSheetByName(SHEET_PLAYERS);
  if (!pSheet) {
    pSheet = ss.insertSheet(SHEET_PLAYERS);
    pSheet.appendRow(['player', 'coins', 'certs', 'cardsJson', 'vouchersJson', 'shopBoughtJson', 'updatedAt']);
  }
  let lSheet = ss.getSheetByName(SHEET_LOGS);
  if (!lSheet) {
    lSheet = ss.insertSheet(SHEET_LOGS);
    lSheet.appendRow(['timestamp', 'player', 'action', 'detail', 'coinsAfter', 'certsAfter']);
  }
  return { pSheet, lSheet };
}

function defaultState_() {
  return { coins: 0, certs: 0, cards: {}, vouchers: [], shopBought: {}, updatedAt: '' };
}

function safeParse_(str, fallback) {
  try { return str ? JSON.parse(str) : fallback; } catch (e) { return fallback; }
}

function readPlayer_(pSheet, player) {
  const rows = pSheet.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === player) {
      return {
        rowIndex: i + 1,
        state: {
          coins: Number(rows[i][1]) || 0,
          certs: Number(rows[i][2]) || 0,
          cards: safeParse_(rows[i][3], {}),
          vouchers: safeParse_(rows[i][4], []),
          shopBought: safeParse_(rows[i][5], {}),
          updatedAt: String(rows[i][6] || '')
        }
      };
    }
  }
  return { rowIndex: -1, state: defaultState_() };
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function err_(code, message) {
  return jsonOut_({ ok: false, error: code, message: message || code });
}

function isPlainObject_(v) {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function clampInt_(v, min, max) {
  const n = Number(v);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, Math.floor(n)));
}

function clampDelta_(incoming, existing, down, up, field, clamped) {
  const lo = existing - down;
  const hi = existing + up;
  const out = Math.max(lo, Math.min(hi, incoming));
  if (out !== incoming) clamped.push(field);
  return out;
}

function cleanText_(v, maxLen) {
  return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, maxLen);
}

function signAdminSession_(expiry) {
  const secret = prop_('ADMIN_PASSWORD') + '\n' + prop_('SYNC_TOKEN');
  const sig = Utilities.computeHmacSha256Signature(String(expiry), secret);
  return expiry + '.' + Utilities.base64EncodeWebSafe(sig).replace(/=+$/, '');
}

function verifyAdminSession_(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 2) return false;
  const expiry = Number(parts[0]);
  if (!Number.isFinite(expiry) || expiry < Date.now() || expiry > Date.now() + ADMIN_SESSION_MS + 60000) return false;
  return safeEqual_(String(token), signAdminSession_(expiry));
}

function checkSyncToken_(token) {
  const expected = prop_('SYNC_TOKEN');
  if (!expected) return 'SERVER_NOT_CONFIGURED';
  return safeEqual_(token, expected) ? '' : 'BAD_TOKEN';
}

function handleAdminAuth_(body) {
  const tokenErr = checkSyncToken_(body.token);
  if (tokenErr) return err_(tokenErr, tokenErr === 'SERVER_NOT_CONFIGURED'
    ? 'Apps Script 尚未設定 SYNC_TOKEN' : '同步 token 不正確，請確認 Script Properties 與網站設定一致');
  const password = prop_('ADMIN_PASSWORD');
  if (!password) return err_('SERVER_NOT_CONFIGURED', 'Apps Script 尚未設定 ADMIN_PASSWORD');
  if (!safeEqual_(body.password, password)) {
    Utilities.sleep(700); // 延緩暴力猜測；不做全域鎖定，避免攻擊者把家長也鎖在外面
    return err_('BAD_PASSWORD', '密碼錯誤，請再試一次');
  }
  const expiry = Date.now() + ADMIN_SESSION_MS;
  return jsonOut_({ ok: true, adminToken: signAdminSession_(expiry), expiresAt: expiry });
}

function cleanCards_(raw) {
  const out = {};
  if (!isPlainObject_(raw)) return out;
  CARD_CHARS.forEach(ch => {
    const n = clampInt_(raw[ch], 0, 999);
    if (n > 0) out[ch] = n;
  });
  return out;
}

function cleanVouchers_(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 100).filter(isPlainObject_).map(v => ({
    id: cleanText_(v.id, 80),
    prizeId: cleanText_(v.prizeId, 40),
    emoji: cleanText_(v.emoji, 8),
    name: cleanText_(v.name, 40),
    createdAt: cleanText_(v.createdAt, 60)
  })).filter(v => v.id && v.name);
}

function cleanDex_(raw) {
  const out = {};
  if (!isPlainObject_(raw)) return out;
  Object.keys(raw).slice(0, 100).forEach(id => {
    const key = cleanText_(id, 80);
    const n = clampInt_(raw[id], 0, 100000);
    if (key && n > 0) out[key] = n;
  });
  return out;
}

function cleanItems_(raw) {
  const out = {};
  if (!isPlainObject_(raw)) return out;
  Object.keys(raw).slice(0, 32).forEach(id => {
    const key = cleanText_(id, 40);
    const n = clampInt_(raw[id], 0, 999);
    if (key && n > 0) out[key] = n;
  });
  return out;
}

function cleanPlayLog_(raw) {
  const out = {};
  if (!isPlainObject_(raw)) return out;
  const now = Date.now();
  Object.keys(raw).slice(0, 100).forEach(k => {
    const key = cleanText_(k, 60);
    if (!key || !Array.isArray(raw[k])) return;
    const arr = raw[k].map(Number).filter(t => Number.isFinite(t) && t > now - 2 * 60 * 60 * 1000 && t < now + 5 * 60 * 1000).slice(-100);
    if (arr.length) out[key] = arr;
  });
  return out;
}

// 清洗造型 _outfit：owned 必須在 84 件白名單內、符合玩家性別庫（珊珊 g-、Ollie/Vic b-）、
// 去重、上限 200；equipped 每類必須是 owned 內的白名單 id 且分類相符（id 中段判斷），
// 否則回預設 null（不能沒買就裝備）；updatedAt 不超過未來 5 分鐘。
// raw 不是物件或玩家不存造型（__CONFIG__/未知）回 null，合併時視為「沒有造型資料」保留雲端既有造型。
function cleanOutfit_(raw, player) {
  if (!isPlainObject_(raw)) return null;
  const prefix = player === '珊珊' ? 'g-' : (player === 'Ollie' || player === 'Vic') ? 'b-' : null;
  if (!prefix) return null;
  const owned = [];
  const seen = {};
  (Array.isArray(raw.owned) ? raw.owned : []).forEach(id => {
    if (typeof id === 'string' && Object.prototype.hasOwnProperty.call(OUTFIT_PRICES, id) &&
        id.indexOf(prefix) === 0 && !seen[id] && owned.length < 200) {
      seen[id] = true;
      owned.push(id);
    }
  });
  const equipped = {};
  const eq = isPlainObject_(raw.equipped) ? raw.equipped : {};
  OUTFIT_CATS.forEach(cat => {
    const id = eq[cat];
    equipped[cat] = (typeof id === 'string' && seen[id] && id.split('-')[1] === cat) ? id : null;
  });
  return {
    owned: owned,
    equipped: equipped,
    updatedAt: clampInt_(raw.updatedAt, 0, Date.now() + 5 * 60 * 1000)
  };
}

function cleanShopBought_(raw, isConfig, player) {
  const out = {};
  if (!isPlainObject_(raw)) return out;
  Object.keys(raw).slice(0, 80).forEach(k => {
    // 每日賣場購買紀錄：日期 key → 字卡陣列
    if (/^\d{4}-\d{2}-\d{2}$/.test(k) && Array.isArray(raw[k])) {
      out[k] = raw[k].map(v => cleanText_(v, 8)).filter(v => CARD_CHARS.indexOf(v) >= 0).slice(0, 15);
    }
  });
  if (raw._dex !== undefined) out._dex = cleanDex_(raw._dex);
  if (raw._dexClaimed !== undefined) out._dexClaimed = clampInt_(raw._dexClaimed, 0, 10);
  if (raw._restUntil !== undefined) out._restUntil = clampInt_(raw._restUntil, 0, Date.now() + 2 * 60 * 60 * 1000);
  if (raw._partner !== undefined) out._partner = cleanText_(raw._partner, 80);
  if (raw._items !== undefined) out._items = cleanItems_(raw._items);
  if (raw._gachaPity !== undefined) out._gachaPity = clampInt_(raw._gachaPity, 0, 5);
  if (raw._itemsUpdatedAt !== undefined) out._itemsUpdatedAt = clampInt_(raw._itemsUpdatedAt, 0, Date.now() + 5 * 60 * 1000);
  if (raw._playLog !== undefined) out._playLog = cleanPlayLog_(raw._playLog);
  const outfit = cleanOutfit_(raw._outfit, player);
  if (outfit) out._outfit = outfit;
  if (isConfig && isPlainObject_(raw._adminCfg)) out._adminCfg = cleanAdminConfig_(raw._adminCfg);
  return out;
}

function cleanAdminConfig_(raw) {
  const num = (v, min, max, def) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : def;
  };
  const wheelRaw = isPlainObject_(raw.wheel) ? raw.wheel : {};
  const pricesRaw = isPlainObject_(raw.prices) ? raw.prices : {};
  const limitsRaw = isPlainObject_(raw.limits) ? raw.limits : {};
  const weightsRaw = isPlainObject_(raw.cardWeights) ? raw.cardWeights : {};
  const speechRaw = isPlainObject_(raw.speech) ? raw.speech : {};
  const cardWeights = {};
  CARD_CHARS.forEach(ch => { cardWeights[ch] = num(weightsRaw[ch], 0, 100, 10); });
  const speech = {};
  ['zhK', 'zhOther', 'frogK', 'frogG12', 'frogG3', 'en', 'phonics'].forEach(k => {
    speech[k] = num(speechRaw[k], 0.4, 1.5, 0.9);
  });
  return {
    wheel: {
      card: clampInt_(wheelRaw.card, 0, 9),
      coin: clampInt_(wheelRaw.coin, 0, 9),
      cert: clampInt_(wheelRaw.cert, 0, 9)
    },
    feverChance: num(raw.feverChance, 0, 100, 15),
    prices: {
      shop: num(pricesRaw.shop, 1, 99999, 100),
      sell: num(pricesRaw.sell, 0, 99999, 10),
      cert: num(pricesRaw.cert, 0, 99999, 5)
    },
    limits: {
      Ollie: clampInt_(limitsRaw.Ollie, 0, 99),
      '珊珊': clampInt_(limitsRaw['珊珊'], 0, 99),
      Vic: clampInt_(limitsRaw.Vic, 0, 99)
    },
    cardWeights: cardWeights,
    speech: speech
  };
}

function cleanState_(raw, isConfig, player) {
  const s = isPlainObject_(raw) ? raw : {};
  return {
    coins: clampInt_(s.coins, 0, 999999),
    certs: clampInt_(s.certs, 0, 9999),
    cards: cleanCards_(s.cards),
    vouchers: cleanVouchers_(s.vouchers),
    shopBought: cleanShopBought_(s.shopBought, isConfig, player),
    updatedAt: cleanText_(s.updatedAt, 40)
  };
}

/**
 * 把清洗後的 incoming 與雲端 existing 合併：
 * - 管理員 session 寫入（或首次建立該列）不套增幅上限，但仍做格式清洗與絕對範圍夾值。
 * - 正常寫入套增幅截斷；圖鑑／已領次數／休息鎖單調不倒退。
 */
function mergeState_(incoming, existing, opts) {
  const clamped = [];
  if (opts.isConfig || opts.admin || opts.initial) {
    return { state: incoming, clamped: clamped };
  }
  const out = JSON.parse(JSON.stringify(incoming));
  const inSb = incoming.shopBought || {};
  const exSb = existing.shopBought || {};

  /* 造型 _outfit 合併（先算，因為金幣扣款額度與它綁定）：
     - owned 取聯集（已買永不遺失），但單次新增上限 outfitNew 件，超過截斷＋clamped，
       前端收到 clamped 會自動補送，本機快照分批追上，不會被截斷擋死。
     - 購買力 gate：本次接受的新造型總價不得超過「雲端現有金幣＋coinsUp」，
       超過的件延後（clamped）；偽造請求不能在沒存夠錢時白拿傳說造型，
       合法離線先賺後買的小額落差（≤300）仍可通過。
     - equipped 依 updatedAt 較新者為準（同時間且 >0 取 incoming；incoming 無造型或
       updatedAt=0 的舊裝置不覆蓋雲端裝備）；被截斷延後的新件若被裝備，退回雲端原裝備。 */
  const exOutfit = cleanOutfit_(exSb._outfit, opts.player);
  const inOutfit = cleanOutfit_(inSb._outfit, opts.player);
  let outfitMerged = exOutfit; // incoming 沒有造型資料（舊版前端）：保留雲端造型，不洗掉
  let outfitRequired = 0;       // 本次接受的新造型總價
  if (inOutfit) {
    const ownedOut = exOutfit ? exOutfit.owned.slice() : [];
    const ownedSet = {};
    ownedOut.forEach(id => { ownedSet[id] = true; });
    let newCount = 0;
    inOutfit.owned.forEach(id => {
      if (ownedSet[id]) return;
      const price = OUTFIT_PRICES[id];
      if (newCount >= LIMITS.outfitNew || outfitRequired + price > existing.coins + LIMITS.coinsUp) {
        if (clamped.indexOf('outfit.owned') < 0) clamped.push('outfit.owned');
        return;
      }
      ownedSet[id] = true;
      ownedOut.push(id);
      newCount++;
      outfitRequired += price;
    });
    const exTs = exOutfit ? exOutfit.updatedAt : 0;
    const useIncomingEq = inOutfit.updatedAt > exTs ||
      (inOutfit.updatedAt === exTs && inOutfit.updatedAt > 0);
    const eqSrc = useIncomingEq ? inOutfit.equipped : (exOutfit ? exOutfit.equipped : {});
    const eqFallback = exOutfit ? exOutfit.equipped : {};
    const equipped = {};
    OUTFIT_CATS.forEach(cat => {
      let id = eqSrc[cat] || null;
      if (id && !ownedSet[id]) id = eqFallback[cat] || null;
      if (id && !ownedSet[id]) id = null;
      equipped[cat] = id;
    });
    outfitMerged = {
      owned: ownedOut,
      equipped: equipped,
      updatedAt: Math.max(exTs, inOutfit.updatedAt)
    };
  }

  /* 金幣：一般增減幅 clamp；本次有新造型時，扣款額度放寬為 coinsDown＋新造型總價，
     讓傳說 3000 的扣款與 owned 在同一次寫入完成（原子），避免「owned 先到、金幣分批扣」
     期間關閉/重開 App 後 syncFromSheet 把未扣完的金幣拉回來變成折扣價。
     放寬只綁定本次實際授予的造型總價：偽造請求想藉此一次扣光金幣，必須同時取得等值造型
     且通過購買力 gate，扣自己金幣本身不是獲利作弊。
     另加強制扣款上限 chargeCap：授予新造型後雲端金幣不得高於
     「原金幣－總價＋coinsUp」（coinsUp 容許離線先賺後買的未同步收入），
     偽造「加造型不扣錢」的快照會被直接扣到該上限；合法快照若因離線收入 >300 被壓低，
     clamped 含 coins，前端補送會分批把金幣追回本機值。 */
  out.coins = clampDelta_(incoming.coins, existing.coins,
    LIMITS.coinsDown + outfitRequired, LIMITS.coinsUp, 'coins', clamped);
  if (outfitRequired > 0) {
    const chargeCap = existing.coins - outfitRequired + LIMITS.coinsUp;
    if (out.coins > chargeCap) {
      out.coins = Math.max(0, chargeCap);
      if (clamped.indexOf('coins') < 0) clamped.push('coins');
    }
  }
  out.certs = clampDelta_(incoming.certs, existing.certs, LIMITS.certsDown, LIMITS.certsUp, 'certs', clamped);

  // 字卡：每張與總量雙重截斷
  let totalDelta = 0;
  CARD_CHARS.forEach(ch => {
    const before = existing.cards[ch] || 0;
    let after = clampDelta_(incoming.cards[ch] || 0, before, LIMITS.cardEachDelta, LIMITS.cardEachDelta, 'cards.' + ch, clamped);
    totalDelta += after - before;
    if (after > 0) out.cards[ch] = after; else delete out.cards[ch];
  });
  if (Math.abs(totalDelta) > LIMITS.cardsTotalDelta) {
    clamped.push('cards.total');
    let excess = Math.abs(totalDelta) - LIMITS.cardsTotalDelta;
    const dir = totalDelta > 0 ? -1 : 1;
    for (let i = 0; i < CARD_CHARS.length && excess > 0; i++) {
      const ch = CARD_CHARS[i];
      const cur = out.cards[ch] || 0;
      const floor = dir < 0 ? (existing.cards[ch] || 0) : 0;
      const ceil = dir > 0 ? (existing.cards[ch] || 0) : 999;
      const adjust = Math.min(excess, dir < 0 ? cur - floor : ceil - cur);
      if (adjust > 0) {
        const next = cur + dir * adjust;
        if (next > 0) out.cards[ch] = next; else delete out.cards[ch];
        excess -= adjust;
      }
    }
  }

  // 兌換券：以 id 比對，單次新增／移除數量截斷
  const existingIds = {};
  existing.vouchers.forEach(v => { existingIds[v.id] = v; });
  const incomingIds = {};
  incoming.vouchers.forEach(v => { incomingIds[v.id] = v; });
  const kept = [];
  let newCount = 0;
  incoming.vouchers.forEach(v => {
    if (existingIds[v.id]) kept.push(v);
    else if (newCount < LIMITS.voucherNew) { kept.push(v); newCount++; }
    else clamped.push('vouchers.new');
  });
  let removedCount = 0;
  existing.vouchers.forEach(v => {
    if (!incomingIds[v.id]) {
      removedCount++;
      if (removedCount > LIMITS.voucherRemoved) { kept.push(v); clamped.push('vouchers.removed'); }
    }
  });
  out.vouchers = kept.slice(0, 100);

  // 保護性 meta：單調合併，舊快照／偽造請求不能把進度倒退
  const sb = out.shopBought || {};
  if (outfitMerged) sb._outfit = outfitMerged; else delete sb._outfit;
  const dex = {};
  const dexKeys = {};
  Object.keys(exSb._dex || {}).forEach(k => { dexKeys[k] = true; });
  Object.keys(inSb._dex || {}).forEach(k => { dexKeys[k] = true; });
  Object.keys(dexKeys).slice(0, 100).forEach(id => {
    const before = (exSb._dex && exSb._dex[id]) || 0;
    const after = (inSb._dex && inSb._dex[id]) || 0;
    let merged = Math.max(before, after);
    if (merged > before + LIMITS.dexEachUp) { merged = before + LIMITS.dexEachUp; clamped.push('dex.' + id); }
    if (merged > 0) dex[id] = merged;
  });
  if (Object.keys(dex).length) sb._dex = dex; else delete sb._dex;
  const unlocked = Object.keys(dex).length;
  const claimedCap = Math.floor(unlocked / 10);
  sb._dexClaimed = Math.min(claimedCap, Math.max(exSb._dexClaimed || 0, inSb._dexClaimed || 0));
  if ((inSb._dexClaimed || 0) > sb._dexClaimed) clamped.push('dexClaimed');
  const now = Date.now();
  const rest = Math.max(
    (exSb._restUntil || 0) > now ? exSb._restUntil : 0,
    (inSb._restUntil || 0) > now ? inSb._restUntil : 0
  );
  if (rest) sb._restUntil = rest; else delete sb._restUntil;
  if (!sb._partner && exSb._partner) sb._partner = exSb._partner;

  // 道具：時間戳較舊的快照不覆蓋雲端；較新者套每種道具增減幅截斷
  const inItemTs = inSb._itemsUpdatedAt || 0;
  const exItemTs = exSb._itemsUpdatedAt || 0;
  if (inItemTs < exItemTs) {
    if (exSb._items) sb._items = exSb._items;
    sb._gachaPity = exSb._gachaPity || 0;
    sb._itemsUpdatedAt = exItemTs;
  } else if (inSb._items) {
    const items = {};
    const keys = {};
    Object.keys(exSb._items || {}).forEach(k => { keys[k] = true; });
    Object.keys(inSb._items || {}).forEach(k => { keys[k] = true; });
    Object.keys(keys).slice(0, 32).forEach(id => {
      const before = (exSb._items && exSb._items[id]) || 0;
      const after = clampDelta_((inSb._items && inSb._items[id]) || 0, before,
        LIMITS.itemEachDelta, LIMITS.itemEachDelta, 'items.' + id, clamped);
      if (after > 0) items[id] = after;
    });
    sb._items = items;
  }
  out.shopBought = sb;
  return { state: out, clamped: clamped };
}

function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    const player = params.player ? String(params.player) : '';
    const isLegacy = !params.token;
    if (isLegacy) {
      if (!legacyAllowed_()) return err_('LEGACY_DISABLED', '舊版同步格式已停用，請重新整理遊戲頁面');
    } else {
      const tokenErr = checkSyncToken_(params.token);
      if (tokenErr) return err_(tokenErr, '同步驗證失敗');
    }
    if (player && ALLOWED_PLAYERS.indexOf(player) < 0) return err_('BAD_PLAYER', '未知玩家');
    const { pSheet } = ensureSheets_();
    if (!player) {
      return jsonOut_({
        ok: true,
        Ollie: readPlayer_(pSheet, 'Ollie').state,
        '珊珊': readPlayer_(pSheet, '珊珊').state,
        Vic: readPlayer_(pSheet, 'Vic').state
      });
    }
    const found = readPlayer_(pSheet, player);
    return jsonOut_({ ok: true, player: player, state: found.state });
  } catch (err) {
    return err_('SERVER_ERROR', String(err));
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const raw = (e && e.postData && e.postData.contents) || '{}';
    if (raw.length > MAX_BODY_CHARS) return err_('PAYLOAD_TOO_LARGE', '存檔資料過大，已拒絕寫入');
    let body;
    try { body = JSON.parse(raw); } catch (parseErr) { return err_('BAD_JSON', '請求格式錯誤'); }
    if (!isPlainObject_(body)) return err_('BAD_JSON', '請求格式錯誤');

    if (body.action === 'adminAuth') return handleAdminAuth_(body);

    const isLegacy = !body.action && !body.token;
    let admin = false;
    if (isLegacy) {
      if (!legacyAllowed_()) return err_('LEGACY_DISABLED', '舊版同步格式已停用，請重新整理遊戲頁面');
    } else {
      if (body.action !== 'sync') return err_('BAD_ACTION', '未知操作');
      const tokenErr = checkSyncToken_(body.token);
      if (tokenErr) return err_(tokenErr, tokenErr === 'SERVER_NOT_CONFIGURED'
        ? 'Apps Script 尚未設定 SYNC_TOKEN' : '同步 token 不正確');
      if (body.admin || body.player === '__CONFIG__' || body.forceOverwriteDex) {
        if (!verifyAdminSession_(body.adminToken)) {
          return err_('ADMIN_AUTH_REQUIRED', '管理員驗證已失效，請重新登入後台');
        }
        admin = true;
      }
    }

    const player = String(body.player || '');
    if (ALLOWED_PLAYERS.indexOf(player) < 0) return err_('BAD_PLAYER', '未知玩家');
    if (!isPlainObject_(body.state)) return err_('BAD_STATE', '存檔格式錯誤');

    const { pSheet, lSheet } = ensureSheets_();
    const existing = readPlayer_(pSheet, player);
    const isConfig = player === '__CONFIG__';
    const incoming = cleanState_(body.state, isConfig, player);
    const merged = mergeState_(incoming, existing.state, {
      isConfig: isConfig,
      admin: admin,
      initial: existing.rowIndex < 0,
      player: player
    });
    const state = merged.state;
    const now = Utilities.formatDate(new Date(), 'Asia/Taipei', 'yyyy-MM-dd HH:mm:ss');
    const rowData = [
      player,
      state.coins,
      state.certs,
      JSON.stringify(state.cards),
      JSON.stringify(state.vouchers),
      JSON.stringify(state.shopBought),
      now
    ];
    if (existing.rowIndex > 0) {
      pSheet.getRange(existing.rowIndex, 1, 1, rowData.length).setValues([rowData]);
    } else {
      pSheet.appendRow(rowData);
    }
    if (body.logAction || body.logDetail) {
      lSheet.appendRow([
        now,
        player,
        cleanText_(body.logAction || 'update', 60),
        cleanText_(body.logDetail || '', 300),
        state.coins,
        state.certs
      ]);
    }
    return jsonOut_({
      ok: true,
      updatedAt: now,
      clamped: merged.clamped.length ? merged.clamped : undefined,
      legacy: isLegacy || undefined
    });
  } catch (err) {
    return err_('SERVER_ERROR', String(err));
  } finally {
    lock.releaseLock();
  }
}
