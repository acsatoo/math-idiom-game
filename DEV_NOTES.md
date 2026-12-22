# 🛠️ 開發細節與踩坑紀錄（DEV_NOTES.md）

本文件記錄本專案所有重要的架構規範、UX 決策、瀏覽器相容解法與維護流程。

---

## 1. 驗證與部署流程

- **無 Node.js 環境**：本地語法與題庫檢查統一使用 macOS JavaScriptCore：
  ```bash
  /System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -e 'new Function(read("js/app.js"));'
  ```
- **GitHub Pages 快取破壞（必做）**：每次修改 CSS / JS 並 push 後，必須同步將 `index.html` 內所有 `?v=N` 遞增 `+1`，並把帶 `?v=N` 的網址提供給使用者。
- **沙盒注意事項**：`git add` / `commit` / `jsc` 在沙盒內執行，`git push origin main` 需在沙盒外執行。

---

## 2. 注音與語音規範

### 2.1 教育部標準右側直式注音（`App.rubyChar`）
- 實作於 `js/app.js`：`rubyChar(ch, zy)` 將注音符號垂直排在國字**右側**，`ˊ ˇ ˋ` 放在最後一個符號右邊，`˙` 放在頂端置中。
- 大班（Ollie）注音比例已放大（`.zy-rt`），方便主要依賴注音閱讀的幼兒。
- `js/data-measures.js` 的 `ZY_K` 為 Ollie 常用字注音字典；`js/life.js` 的 `startShinchanQuiz` 透過 `Object.assign` 擴充 83 個缺字達到 100% 覆蓋。

### 2.2 破音字修正：`TTS_FIX_MAP`（`js/app.js`）
- 瀏覽器 `speechSynthesis` 無法直接看注音唸音，因此統一於 `App.speak()` 內透過 `fixTtsText()` 套用 **156 筆發音專用同音替換表**（如 `數一數二→鼠一鼠二`、`垃圾→樂色`、`彈珠→蛋珠`、`盛飯→成飯`、`倒水→到水`、`音樂→音月`、`角色→決色`、`量詞→輛詞`、`拔苗助長→拔苗助掌` 等）。
- **只影響送入語音引擎的字串**，畫面上的國字與注音完全不變；長詞優先比對，可用 `App.addTtsFix({...})` 隨時擴充。

### 2.3 英文語音品質
- `pickVoice()` 透過 `BAD_VOICE_RE` 過濾容易含糊的怪異聲音（如 `Grandpa`, `Albert`, `Fred`, `Zarvox` 等），優先選擇 `zh-TW` / `Google US English` / `Ava` / `Samantha` 等清晰聲音。
- 後台「🔊 語速設定」可獨立調整大班中文、其他中文、英文與 Phonics 語速。

### 2.4 朗讀按鈕互動原則
- **量詞大考驗**：答對後**不重唸**完整句子（避免冗長）。
- **Ollie 小新生活問答**：每個答案選項旁有獨立 `🔊` 按鈕（位於選項 `<button>` 外部，並呼叫 `preventDefault()`＋`stopPropagation()`），點 `🔊` **只播放不作答**；作答後不重唸。

---

## 3. 出題、自動換題與結算檢視

### 3.1 智慧不出重複題（`App.smartShuffle`）
- 實作於 `js/app.js`，以 `localStorage`（key: `mi_seen_v1:<player>:<deckKey>`）記住每位玩家近期出過的題目 ID（最多保留 120 筆或 `bank.length - 1`）。
- 優先洗牌未出現過的題目；整套題庫出完後才依「最久沒看過的順序」輪替，保證至少連續 3 場以上不重複。
- 已套用遊戲：`idiom.js`（成語全系列、青蛙過河、挑錯字）、`english.js`（全部 5 款英文遊戲）、`life.js`（台灣地圖、小新生活問答、量詞大考驗）、`math.js`（部首賽車、Color Race）。

### 3.2 數學連續同運算符號（`nextStreakOp`）
- `js/math.js` 的 `makeProblem(level)` 不再加減乘除隨機亂跳，而是**同一種運算符號連續出現 4～5 題**再切換下一種：
  - `k`：`+` → `−`
  - `g12`：`+` → `−` → `×`
  - `g3`：`+` → `−` → `×` → `÷`

### 3.3 自動跳下一題
- **量詞大考驗**：答對後 `1.1s` 自動跳題。
- **幾何拼圖挑戰**：拼對後 `1.2s` 自動跳題。
- **小新生活問答**：答對後 `1.3s` 自動跳題。
- **天秤比大小**：答對後 `1.35s` 自動跳題。
- **英文對話練習**：答對後 `1.3s` 自動跳題。

### 3.4 結算「查看所有題目與解答」
- 共用函式 `App.buildQuizReview(history, title)`（`js/app.js`）。
- **重要坑點**：回傳的 `modal` 必須設定 `modal.hidden = true`，預設收合，點按鈕才開啟。
- 曾答錯的題目使用 `.review-item.is-wrong`（紅框＋淡紅底＋`❌ 曾答錯` / `❌ Missed`），答對則為 `.is-ok`（淡綠底＋`✅ 答對`）。

---

## 4. 動畫、效能與觸控相容

### 4.1 無限時遊戲：5 段式跑滾輪天竺鼠
- 實作於 `js/app.js` 的 `createBattle()`，凡**不在** `TIMED_GAMES` 中的遊戲都會顯示在戰鬥舞台正中央：
  - `lv 0`：悠哉閉眼吹口哨（飄 3 顆音符）
  - `lv 1`：輕鬆微笑散步
  - `lv 2`：認真小步快跑（粉塵＋速度線）
  - `lv 3`：瞪大眼拼命爆汗（汗珠狂飛＋藍光）
  - `lv 4`：卡在滾輪裡一起狂轉 **3 秒** → 自動切換 `lv 5` **旋轉噴飛出去** → **1 秒後**重置回 `lv 0`
- **循序漸進**：每次答對（或 `battle.boostPig()`，如青蛙過河每跳對一片荷葉）最多升 **1 級**（`< 6s` +1 級、`6–11s` 維持、`> 11s` 或發呆 >12s 降 1 級）。
- 有天竺鼠的遊戲會**隱藏 `.combo-badge`（無雙連擊浮標）**，避免擋住滾輪。
- `TIMED_GAMES` 目前包含：`timed`, `snake`, `fruitNinja`, `catchMath`, `whackMath`, `trenchBug`, `mathRace`, `radicalRace`, `colorRace`, `magnetGame`。

### 4.2 iPad Safari & Chrome 幾何拼圖拖曳防捲動
- 原因：iOS/iPadOS WebKit 會忽略 `pointermove` 的 `preventDefault()`，且觸碰到九宮格縫隙會觸發整頁捲動。
- 解法（同時相容 Safari 與 Chrome）：
  - `css/style.css`：`.geom-nine-grid`、`.geom-nine-grid *`、`.geom-placed-group`、`.geom-drag-slot` 全部加上 `touch-action: none; overscroll-behavior: contain; -webkit-touch-callout: none; -webkit-user-drag: none;`。
  - `js/brain.js`：在 `$nineGrid` 與拖曳期間掛載 `{ passive: false }` 的 `touchmove` `preventDefault()`，並於 `startDrag` / `cleanupDrag` 使用 `setPointerCapture` / `releasePointerCapture`（包 `try/catch`）。

### 4.3 60fps 平滑動畫原則
- Canvas 畫布（`.race-canvas`, `.trench-canvas`, `.mag-canvas`）與跑馬燈文字加上 `transform: translateZ(0); will-change: transform; backface-visibility: hidden;`。
- 震動／火把光暈改用連續平滑的 `Math.sin` / `Math.cos`，**避免在每幀渲染中使用 `Math.random()`** 造成閃爍。
- 影格時間差鉗制為 `Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000))`。

---

## 5. 獎勵系統、圖鑑與同步保護

- **100 隻怪獸圖鑑**：各玩家獨立計算（`_dex`、`_dexClaimed`），每解鎖 10 隻獲得 1 次免費轉盤抽獎。
- **單調合併保護**：`mergeProtectedMeta()` 對 `_dex`、`_dexClaimed`、`_restUntil` 採單調遞增合併；`_partner` 補齊空缺；`_items` 與 `_gachaPity` 依 `_itemsUpdatedAt` 時間戳記取較新版本，避免舊雲端快照覆蓋新進度或誤補回已消耗道具。
- **扭蛋道具觸發保護**：`hourglass` 在未註冊 `setHourglassFn` 的關卡不會扣除；`lens` 先呼叫專屬 `setOptionHintFn`，否則自動搜尋畫面上的 `[data-lens-wrong="1"]:not(:disabled)` 錯誤選項進行劃掉。
- **強制休息鎖**：每小時內完成 10 次遊戲，全站該玩家暫停開放 1 小時並顯示休息提醒畫面。
- **54088 測試模式（`state.testMode`）**：
  - 略過所有冷卻與休息鎖。
  - 略過 `Rewards.recordDefeat()`、`Rewards.recordPlay()`、`Rewards.grantReward()` 與雲端同步。
  - 保留九宮格轉盤互動，改以記憶體模擬顯示結果。

---

## 6. 歷史關鍵修正紀錄
- `js/english.js` 頂部必須解構 `rand`（`const { el, rand, shuffle, sample } = App;`），否則 `startEnDialogue` 會因缺變數導致進入空白。
- `js/rewards.js` 的 `showDex()` 需解構 `const { el } = App;`；後台 `renderDexTab()` 使用 `selectedPlayer`。
- Fever Mode 9 格全字卡轉盤需覆寫 `.active`（亮青）與 `.won`（翠綠）高優先度樣式並隱藏 `::after` shimmer，才能看清楚跳格動畫。
- `js/data-measures.js` 與 `js/data-race-extra.js` 每次擴充都需以 `jsc` 檢查無重複題目、無 `trap === answer` 與缺字注音。
