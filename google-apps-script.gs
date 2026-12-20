/**
 * 🧱 方塊冒險島（I'm Ollie / I'm Vic）Google Sheet 同步後端
 *
 * 【3 步驟部署方式】
 * 1. 開啟一個新的 Google 試算表，點上方選單「擴充功能」→「Apps Script」
 * 2. 把這份檔案的程式碼全部貼上去並儲存（Cmd+S / Ctrl+S）
 * 3. 點右上角「部署」→「新增部署作業」→ 類型選「網頁應用程式」
 *    - 執行身分：我
 *    - 誰可以存取：所有人
 *    點「部署」並授權後，複製產生的「網頁應用程式網址」（https://script.google.com/macros/s/.../exec）
 *    貼到遊戲裡的 js/rewards.js 的 SHEET_API_URL（或在遊戲的「獎勵中心 → ⚙️ 雲端設定」貼上即可！）
 */

const SHEET_PLAYERS = 'Players';
const SHEET_LOGS = 'Logs';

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
  return {
    coins: 0,
    certs: 0,
    cards: {},
    vouchers: [],
    shopBought: {},
    updatedAt: ''
  };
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

function safeParse_(str, fallback) {
  try {
    return str ? JSON.parse(str) : fallback;
  } catch (e) {
    return fallback;
  }
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    const { pSheet } = ensureSheets_();
    const player = (e && e.parameter && e.parameter.player) ? String(e.parameter.player) : '';
    if (!player) {
      return jsonOut_({
        ok: true,
        Ollie: readPlayer_(pSheet, 'Ollie').state,
        Vic: readPlayer_(pSheet, 'Vic').state
      });
    }
    const found = readPlayer_(pSheet, player);
    return jsonOut_({ ok: true, player: player, state: found.state });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const player = String(body.player || '');
    if (!player) return jsonOut_({ ok: false, error: 'Missing player' });

    const { pSheet, lSheet } = ensureSheets_();
    const state = body.state || defaultState_();
    const now = Utilities.formatDate(new Date(), 'Asia/Taipei', 'yyyy-MM-dd HH:mm:ss');

    const rowData = [
      player,
      Number(state.coins) || 0,
      Number(state.certs) || 0,
      JSON.stringify(state.cards || {}),
      JSON.stringify(state.vouchers || []),
      JSON.stringify(state.shopBought || {}),
      now
    ];

    const existing = readPlayer_(pSheet, player);
    if (existing.rowIndex > 0) {
      pSheet.getRange(existing.rowIndex, 1, 1, rowData.length).setValues([rowData]);
    } else {
      pSheet.appendRow(rowData);
    }

    if (body.logAction || body.logDetail) {
      lSheet.appendRow([
        now,
        player,
        String(body.logAction || 'update'),
        String(body.logDetail || ''),
        Number(state.coins) || 0,
        Number(state.certs) || 0
      ]);
    }

    return jsonOut_({ ok: true, updatedAt: now });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
