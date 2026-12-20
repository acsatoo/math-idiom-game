/* 獎勵經濟系統：字卡收集、融合兌換券、金幣、獎狀換金幣、每日賣場與 Google Sheet 同步 */
(function () {
  /* ==================== 可隨時微調的獎勵設定 ==================== */
  const CONFIG = {
    // 貼上你的 Google Apps Script 網頁應用程式網址（也可在遊戲內「⚙️ 雲端設定」貼上）
    SHEET_API_URL: 'https://script.google.com/macros/s/AKfycbx7830CDTnBzmMyp3eehy4IGZiK2Am67-4qVheJHcb5D_Z6S644AcW0iYr4DI99ef92KQ/exec',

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
    HOURLY_WINDOW_MS: 60 * 60 * 1000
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

  function getApiUrl() {
    if (CONFIG.SHEET_API_URL) return CONFIG.SHEET_API_URL.trim();
    try { return (localStorage.getItem(LS_URL_KEY) || '').trim(); } catch (e) { return ''; }
  }
  function setApiUrl(url) {
    try { localStorage.setItem(LS_URL_KEY, (url || '').trim()); } catch (e) {}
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

  let syncStatus = { state: 'idle', msg: '' };

  async function syncFromSheet(player) {
    const url = getApiUrl();
    if (!url) return loadLocal(player);
    syncStatus = { state: 'syncing', msg: '同步中...' };
    try {
      const res = await fetch(`${url}?player=${encodeURIComponent(player)}&_=${Date.now()}`);
      const data = await res.json();
      if (data && data.ok && data.state) {
        const remote = normalizeState(data.state);
        const local = loadLocal(player);
        // 如果雲端從沒寫過資料但本機已有資料，先保留本機並推上去
        const remoteEmpty = !remote.updatedAt && remote.coins === 0 && remote.certs === 0 &&
          Object.keys(remote.cards).length === 0 && remote.vouchers.length === 0;
        const localHasData = local.coins > 0 || local.certs > 0 ||
          Object.keys(local.cards).length > 0 || local.vouchers.length > 0;
        if (remoteEmpty && localHasData) {
          pushToSheet(player, local, '初始化同步', '從本機上傳現有資料');
          syncStatus = { state: 'ok', msg: '已同步至 Google Sheet' };
          return local;
        }
        saveLocal(player, remote);
        syncStatus = { state: 'ok', msg: '已與 Google Sheet 同步' };
        return remote;
      }
    } catch (e) {
      syncStatus = { state: 'err', msg: '離線模式（本機暫存）' };
    }
    return loadLocal(player);
  }

  function pushToSheet(player, state, logAction, logDetail) {
    saveLocal(player, state);
    const url = getApiUrl();
    if (!url) return Promise.resolve(false);
    syncStatus = { state: 'syncing', msg: '儲存至雲端...' };
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ player, state, logAction, logDetail })
    })
      .then(r => r.json())
      .then(d => {
        if (d && d.ok) {
          state.updatedAt = d.updatedAt || new Date().toISOString();
          saveLocal(player, state);
          syncStatus = { state: 'ok', msg: '已同步至 Google Sheet' };
          return true;
        }
        syncStatus = { state: 'err', msg: '雲端同步失敗' };
        return false;
      })
      .catch(() => {
        syncStatus = { state: 'err', msg: '離線模式（本機暫存）' };
        return false;
      });
  }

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
  function buildWheelSlots() {
    // 4 格不重複字卡 + 3 格金幣(10/20/30) + 2 格獎狀 = 9 格
    const pool = ALL_CARDS.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const slots = [
      { type: 'card', ch: pool[0] },
      { type: 'card', ch: pool[1] },
      { type: 'card', ch: pool[2] },
      { type: 'card', ch: pool[3] },
      { type: 'coin', amount: CONFIG.COIN_AMOUNTS[0] || 10 },
      { type: 'coin', amount: CONFIG.COIN_AMOUNTS[1] || 20 },
      { type: 'coin', amount: CONFIG.COIN_AMOUNTS[2] || 30 },
      { type: 'cert' },
      { type: 'cert' }
    ];
    for (let i = slots.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [slots[i], slots[j]] = [slots[j], slots[i]];
    }
    return slots;
  }

  function grantReward(player, slot, monsterName) {
    const st = loadLocal(player);
    if (slot.type === 'card') {
      const ch = slot.ch;
      st.cards[ch] = (Number(st.cards[ch]) || 0) + 1;
      const related = prizesForCard(ch);
      pushToSheet(player, st, '轉盤-字卡', `討伐 ${monsterName || '怪獸'} 轉到字卡「${ch}」`);
      return { type: 'card', ch, count: st.cards[ch], prizes: related, state: st };
    }
    if (slot.type === 'coin') {
      const amt = Number(slot.amount) || 10;
      st.coins += amt;
      pushToSheet(player, st, '轉盤-金幣', `討伐 ${monsterName || '怪獸'} 轉到 ${amt} 金幣`);
      return { type: 'coin', amount: amt, totalCoins: st.coins, state: st };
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
      const ch = ALL_CARDS[Math.floor(Math.random() * ALL_CARDS.length)];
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
    const n = Math.min(st.certs, Math.max(1, count));
    if (n <= 0) return { ok: false, state: st };
    const gain = n * CONFIG.CERT_PRICE;
    st.certs -= n;
    st.coins += gain;
    pushToSheet(player, st, '獎狀換金幣', `${n} 張獎狀兌換 ${gain} 金幣`);
    return { ok: true, n, gain, state: st };
  }

  function sellCard(player, ch) {
    const st = loadLocal(player);
    const have = Number(st.cards[ch]) || 0;
    if (have <= 0) return { ok: false, state: st };
    st.cards[ch] = have - 1;
    if (st.cards[ch] <= 0) delete st.cards[ch];
    st.coins += CONFIG.SELL_PRICE;
    pushToSheet(player, st, '賣出字卡', `賣出字卡「${ch}」獲得 ${CONFIG.SELL_PRICE} 金幣`);
    return { ok: true, gain: CONFIG.SELL_PRICE, state: st };
  }

  function buyShopCard(player, slotIdx) {
    const st = loadLocal(player);
    const shop = getDailyShop(player);
    const ch = shop.items[slotIdx];
    if (!ch) return { ok: false, reason: '無此商品', state: st };
    const bought = Array.isArray(st.shopBought[shop.date]) ? st.shopBought[shop.date] : [];
    if (bought.includes(slotIdx)) return { ok: false, reason: '今天已經買過這張囉！', state: st };
    if (st.coins < CONFIG.SHOP_PRICE) return { ok: false, reason: `金幣不夠（需要 ${CONFIG.SHOP_PRICE} 金幣）`, state: st };

    st.coins -= CONFIG.SHOP_PRICE;
    st.cards[ch] = (Number(st.cards[ch]) || 0) + 1;
    // 只保留今日賣場購買紀錄，並保留 _playLog 遊玩次數紀錄
    const prevLog = st.shopBought._playLog;
    st.shopBought = { [shop.date]: [...bought, slotIdx] };
    if (prevLog) st.shopBought._playLog = prevLog;
    pushToSheet(player, st, '賣場買字卡', `花費 ${CONFIG.SHOP_PRICE} 金幣購買字卡「${ch}」`);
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
  function pruneLog(arr, now) {
    const cutoff = now - CONFIG.HOURLY_WINDOW_MS;
    return (Array.isArray(arr) ? arr : []).filter(ts => typeof ts === 'number' && ts > cutoff);
  }

  function getPlayStatus(player, gameKey) {
    const now = Date.now();
    const st = loadLocal(player);
    const logMap = (st.shopBought && st.shopBought._playLog) || {};
    const list = pruneLog(logMap[gameKey], now);
    const used = list.length;
    const limit = CONFIG.HOURLY_LIMIT;
    const remaining = Math.max(0, limit - used);
    let waitMin = 0;
    if (remaining === 0 && list.length > 0) {
      const oldest = Math.min(...list);
      waitMin = Math.max(1, Math.ceil((oldest + CONFIG.HOURLY_WINDOW_MS - now) / 60000));
    }
    return { used, limit, remaining, waitMin };
  }

  function recordPlay(player, gameKey, gameName) {
    if (!gameKey) return;
    const now = Date.now();
    const st = loadLocal(player);
    if (!st.shopBought || typeof st.shopBought !== 'object') st.shopBought = {};
    if (!st.shopBought._playLog || typeof st.shopBought._playLog !== 'object') st.shopBought._playLog = {};
    // 清理所有過期紀錄，保持 JSON 精簡
    for (const k of Object.keys(st.shopBought._playLog)) {
      const cleaned = pruneLog(st.shopBought._playLog[k], now);
      if (cleaned.length) st.shopBought._playLog[k] = cleaned;
      else delete st.shopBought._playLog[k];
    }
    const list = st.shopBought._playLog[gameKey] || [];
    list.push(now);
    st.shopBought._playLog[gameKey] = list;
    pushToSheet(player, st, '完成一局', `${gameName || gameKey}（本小時第 ${list.length} 次）`);
  }

  function resetPlayLimits(player) {
    const st = loadLocal(player);
    if (st.shopBought && st.shopBought._playLog) {
      delete st.shopBought._playLog;
      pushToSheet(player, st, '家長重置次數', `已重置 ${player} 本小時遊玩次數限制`);
    }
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
          el('div', { style: 'font-size:0.98rem;font-weight:700;color:#5b6980' },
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
          }, `📜 換 1 張 (+${CONFIG.CERT_PRICE}`, App.coinIcon(), ')') : null,
          st.certs > 1 ? el('button', {
            class: 'pill-btn on',
            onclick: () => {
              const res = exchangeCerts(player, st.certs);
              if (res.ok) { st = res.state; App.sfx('win'); setToast(`📜 全部 ${res.n} 張獎狀換得 +${res.gain} 金幣！`); }
            }
          }, `⚡ 全部換 (+${st.certs * CONFIG.CERT_PRICE}`, App.coinIcon(), ')') : null,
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

      // 3. 每日字卡賣場（每天 3 張隨機字卡，每張 100 金幣）
      $root.appendChild(el('div', { class: 'section-title' }, `🛒 今日字卡賣場（${shop.date}・每張 ${CONFIG.SHOP_PRICE} `, App.coinIcon(), '）'));
      $root.appendChild(el('div', { class: 'shop-grid' },
        shop.items.map((ch, idx) => {
          const isBought = boughtToday.includes(idx);
          const have = Number(st.cards[ch]) || 0;
          const relatedNames = prizesForCard(ch).map(p => p.emoji + p.name).join(' / ');
          const canAfford = st.coins >= CONFIG.SHOP_PRICE;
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
                  setToast(`🛒 成功買到字卡「${ch}」！（花費 ${CONFIG.SHOP_PRICE} 金幣）`);
                } else {
                  setToast(res.reason, 'bad');
                }
              }
            }, isBought ? '✅ 今日已購' : (canAfford ? [App.coinIcon(), ` ${CONFIG.SHOP_PRICE} 購買`] : [`🔒 需 ${CONFIG.SHOP_PRICE} `, App.coinIcon()]))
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
                  }, `賣 +${CONFIG.SELL_PRICE}`, App.coinIcon()) : el('div', { class: 'sell-mini off' }, '未獲得')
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
      syncFromSheet(player).then(fresh => {
        st = fresh;
        render();
      });
    }
  }

  window.Rewards = {
    CONFIG,
    ALL_CARDS,
    prizesForCard,
    loadLocal,
    syncFromSheet,
    buildWheelSlots,
    grantReward,
    rollChest,
    exchangeCerts,
    sellCard,
    buyShopCard,
    fusePrize,
    redeemVoucher,
    getPlayStatus,
    recordPlay,
    resetPlayLimits,
    getApiUrl,
    setApiUrl,
    showHub
  };
})();
