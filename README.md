# 🧱 方塊冒險島｜數學 × 語文 × English × 腦力激盪 × 生活

純靜態 HTML / CSS / JavaScript 製作的兒童教育打怪闖關網站（ROBLOX 方塊冒險風格），免安裝、支援電腦與 iPad Safari / Chrome，透過 **GitHub Pages** 部署。40 款小遊戲整合進五大主題島嶼（數學火山／語文竹林／英文天空城／腦力迷宮／生活小鎮），選島與各島遊戲選單皆為現代手遊風輪播（中間最大、左右露出、滑動／點兩邊／箭頭／圓點切換、點中間進入），40 款遊戲皆有專屬 SVG 大圖（無底色，主題圖案直接呈現在聚光燈下）；打怪闖關、解鎖 100 隻怪獸圖鑑、轉盤抽獎、收集字卡融合實體大獎；頂部 BAR 有任務／商店／圖鑑／獎勵入口，造型商店改賣 3D 整套套裝（每人 6 套，同一人換造型），可試穿、購買與裝備，套用到首頁人物與戰鬥舞台；舊單品已買者全額退幣。

- **線上網址**：https://acsatoo.github.io/math-idiom-game/?v=273
- **重要里程碑標籤**：`v112-milestone`（commit `359be01`）、`v154-milestone`（commit `438b7f5`）
- **目前版本**：`?v=273`

## 👥 玩家與角色入口

| 入口名稱 | 內部代號 | 適用對象 / 功能 |
| :--- | :--- | :--- |
| **I'm Ollie** | `k` | 幼稚園大班（20 以內加減、全注音閱讀、簡單成語、基礎英文） |
| **I'm 珊珊** | `g12` | 國小 1～2 年級（100 以內加減＆基礎乘法、難字注音、Age 7 基礎英文） |
| **I'm Vic** | `g3` | 國小 3 年級（四則運算、應用題、單位換算、300 成語、Age 8/10 進階英文） |
| **🧪 54088** | `testMode` | 測試帳號：**開放全部遊戲＋即時切換三種難度**、不限遊玩次數、**抽獎轉盤可體驗但不寫入任何紀錄** |
| **🛡️ I'm administrator** | 後台 | 家長管理後台（進入方式見 [記錄方式](docs/記錄方式.md#家長後台)） |

## 📚 文件索引

文件已拆分，改哪個部分就看哪一份：

- [架構與規則](docs/架構與規則.md) — 專案架構、檔案組織、共用系統（五島輪播選島、怪獸戰鬥、獎勵經濟、字卡融合、每日任務、道具扭蛋、造型商店、防沉迷）、注音語音規範、開發規則與踩坑紀錄、版本遞增慣例、題庫規模盤點
- [記錄方式](docs/記錄方式.md) — 玩家存檔資料結構、本機 localStorage 與 Google Sheet / Apps Script 雲端同步格式、同步保護、每日任務與防重複出題紀錄、家長後台管理、獎勵數值一覽
- `docs/games/` — 每款遊戲一份獨立說明（檔名＝遊戲 key），見下方清單連結

## 🎮 全部遊戲清單

### 🔢 數學火山
| # | 遊戲 | key | 開放對象 |
| :-: | :--- | :--- | :--- |
| 1 | [⏱️ 計時算式挑戰](docs/games/timed.md) | `timed` | 全體 |
| 2 | [🃏 數字配對翻牌](docs/games/cards.md) | `cards` | 全體 |
| 3 | [🔗 算式連連看](docs/games/connect.md) | `connect` | 全體 |
| 4 | [🐍 算式貪食蛇](docs/games/snake.md) | `snake` | 全體 |
| 5 | [🍉 忍者切水果](docs/games/fruitNinja.md) | `fruitNinja` | 全體 |
| 6 | [🏴‍☠️ 算式海賊王](docs/games/catchMath.md) | `catchMath` | 全體 |
| 7 | [🔨 算式打地鼠](docs/games/whackMath.md) | `whackMath` | 全體 |
| 8 | [🪨 深溝打蟲大戰](docs/games/trenchBug.md) | `trenchBug` | 全體 |
| 9 | [🏎️ 極速數學賽車](docs/games/mathRace.md) | `mathRace` | 全體 |
| 10 | [⚖️ 天秤比大小](docs/games/scaleMath.md) | `scaleMath` | Vic / `54088` |
| 11 | [📝 數學應用題](docs/games/wordProblem.md) | `wordProblem` | 珊珊 / Vic / `54088` |
| 12 | [🍕 分數披薩店](docs/games/fractionPizza.md) | `fractionPizza` | 珊珊 / Vic / `54088` |
| 13 | [🧮 直式計算擂台](docs/games/columnMath.md) | `columnMath` | 珊珊 / Vic / `54088` |
### 📖 語文竹林
| # | 遊戲 | key | 開放對象 |
| :-: | :--- | :--- | :--- |
| 14 | [📖 看說明猜成語](docs/games/meaning.md) | `meaning` | Vic / `54088` |
| 15 | [✏️ 成語填空](docs/games/blank.md) | `blank` | 全體 |
| 16 | [🐸 青蛙過河](docs/games/frogRiver.md) | `frogRiver` | 全體 |
| 17 | [💬 句子填成語](docs/games/context.md) | `context` | Vic / `54088` |
| 18 | [🔍 成語方格尋寶](docs/games/search.md) | `search` | Vic / `54088` |
| 19 | [🧐 挑錯字達人](docs/games/typoHunt.md) | `typoHunt` | Vic / `54088` |
| 20 | [🏎️ 部首極速賽車](docs/games/radicalRace.md) | `radicalRace` | 珊珊 / Vic / `54088` |
| 21 | [📖 閱讀理解小偵探](docs/games/readingDetective.md) | `readingDetective` | 全體 |
### 🧠 腦力迷宮
| # | 遊戲 | key | 開放對象 |
| :-: | :--- | :--- | :--- |
| 22 | [🧩 幾何拼圖挑戰](docs/games/geomDrop.md) | `geomDrop` | 全體 |
| 23 | [🎨 調色盤挑戰](docs/games/colorDrop.md) | `colorDrop` | 全體 |
| 24 | [🧠 圖形邏輯推演](docs/games/logicPuzzle.md) | `logicPuzzle` | 全體 |
| 25 | [🔢 數獨](docs/games/sudoku.md) | `sudoku` | 全體 |
### 🏠 生活小鎮
| # | 遊戲 | key | 開放對象 |
| :-: | :--- | :--- | :--- |
| 26 | [🕰️ 小小鐘錶匠](docs/games/clockMaker.md) | `clockMaker` | 全體 |
| 27 | [🗺️ 台灣縣市點點名](docs/games/taiwanMap.md) | `taiwanMap` | 全體 |
| 28 | [🖍️ 小新生活問答](docs/games/shinchanQuiz.md) | `shinchanQuiz` | 全體 |
| 29 | [📏 量詞大考驗](docs/games/measureQuiz.md) | `measureQuiz` | Ollie / 珊珊 / `54088` |
| 30 | [🧲 磁鐵接物大挑戰](docs/games/magnetGame.md) | `magnetGame` | 全體 |
| 31 | [🦷 身體小醫生](docs/games/bodyDoctor.md) | `bodyDoctor` | 全體 |
### 🔤 英文天空城
| # | 遊戲 | key | 開放對象 |
| :-: | :--- | :--- | :--- |
| 32 | [🖼️ Look & Choose](docs/games/enPicture.md) | `enPicture` | 全體 |
| 33 | [✍️ Complete the Word](docs/games/enSpell.md) | `enSpell` | 全體 |
| 34 | [💬 Fill in the Blank](docs/games/enSentence.md) | `enSentence` | 全體 |
| 35 | [🔊 Phonics Match](docs/games/enPhonics.md) | `enPhonics` | 全體 |
| 36 | [🗣️ Dialogue Practice](docs/games/enDialogue.md) | `enDialogue` | 全體 |
| 37 | [🏎️ Color Race](docs/games/colorRace.md) | `colorRace` | Ollie / `54088` |
| 38 | [🔤 Phonics Spell](docs/games/phonicsSpell.md) | `phonicsSpell` | 全體 |
| 39 | [🗣️ Roleplay Chat](docs/games/enRoleplay.md) | `enRoleplay` | 全體 |
| 40 | [🏹 Harpoon Fish](docs/games/harpoonFish.md) | `harpoonFish` | 全體 |

- v273 54088 形象換新：由銀髮西裝墨鏡老爹改為約 40 歲生活化爸爸（黑髮、綠色連帽外套＋白 T＋牛仔褲＋白鞋、智慧手錶、比讚），現代手遊 3D 風、rembg 去背透明圖（白 T／白鞋完整保留）；首頁輪播與對戰舞台／吉祥物共用同一張圖（54088 對戰不再借用目前 level 玩家的套裝造型）。
- v272 修復管理員控制台「📊 遊玩統計」空白：`renderStatsTab` 原定義在獎勵中心 `showHub` 的 scope 內，後台 `showAdmin` 呼叫不到（ReferenceError，點分頁只剩頂欄、內容空白），已移入 `showAdmin`，點統計分頁並自動同步雲端。另修雲端不存統計：Apps Script `cleanShopBought_` 白名單漏收 `_playCounts`，每次同步都被洗掉、跨裝置看不到次數；新增 `cleanPlayCounts_` 清洗與單調合併（每款單次 +50 截斷、clamped 前端補送）。**需重新部署 Apps Script 後雲端才開始保存統計**（本機次數不受影響，部署後下次同步自動補傳）。
- v271 魚叉小獵人比例再調整：畫面改寬1:高0.9（canvas 720×720→720×648，舞台滿版寬、高度依 10/9 等比，背景 cover 裁切），魚道全壓到上 3/4（下 1/4 不出現魚，含單字牌；大隻配上層魚道、依魚數均勻分布），14 種生物與單字牌字體再縮小 10%（海馬寬 66→59～鯊魚寬 203→183、單字牌 32→29px），解決畫面太擠。同版英文遊戲介面全英文：英文島選單、loading、戰鬥／夥伴／道具、題目提示按鈕、回顧、結算、轉盤獎狀、圖鑑彈窗、冷卻／休息畫面與頂部 BAR 皆不出現中文與注音（珊珊顯示 Shanshan、怪獸用英文名；字卡獎勵照常發放，英文畫面以 Prize Card 呈現；Roleplay 情境目標與 Phonics Spell 說明改英文，Dialogue 解析改英文句型提示）。
- v270 魚叉小獵人畫面改 1:1、魚縮小：canvas 邏輯尺寸 720×960（3:4）→720×720（1:1），舞台維持滿版寬、高度依 1:1 等比；14 種生物整體縮小約 30%（海馬寬 95→66～鯊魚寬 290→203，大小比例與速度係數不變），魚道重新分布（205–545）、魚叉槍上移、背景圖 cover 裁切填滿 1:1 不拉伸。
- v269 魚叉小獵人魚種擴充：新增鯊魚／海龜／章魚／鮪魚大魚／魟魚／海馬／河豚／水母 8 種 3D 生物（生成圖切格 rembg 去背、逐張目視完整，魟魚翻面統一朝左），加上原 6 色小魚共 14 種；比例有大有小（海馬寬 95～鯊魚寬 290，另 ±8% 隨機縮放），大型生物游得慢、小型游得快，每輪抽不重複物種；大隻先畫小隻蓋上、命中判定小隻優先、左右邊界依體寬。素材拆 svg3d chunk 062–064（各 <75KB）lazy 載入、loading 預載（harpoon- 前綴自動涵蓋）。
- v268 魚叉小獵人畫面改滿版寬：舞台寬度由 `min(100%,720px,calc((100dvh - 300px)*3/4))` 改為 `width:100%`，與上方對戰視窗同寬（同在 main 容器內）；維持 3:4 比例依寬度等比放大，canvas 邏輯尺寸 720×960 不變、座標判定依比例換算。
- v267 魚叉小獵人畫面改 3:4 放大（主要 iPad 遊玩）：canvas 邏輯尺寸 450×800（9:16）→720×960（3:4），舞台寬度 `min(100%,720px,calc((100dvh - 300px)*3/4))` 依視窗放大且不超出畫面；魚、單字牌、題目圖、魚叉槍與魚叉同步放大，魚道與魚速配合新尺寸，背景圖 cover 裁切填滿不拉伸變形。
- v266 台灣地圖全白修復：v263 Q版3D 透明 overlay 的 CSS `fill:rgba(255,255,255,0)` 殘留，蓋掉 v265 平面地圖縣市的 fill 屬性，縣市全變透明白＋白邊。移除該 fill 殘留，縣市 path 另加 inline style fill 雙保險（主地圖與結算對照圖皆然，閃爍／答對／答錯高亮 !important 不受影響）。jsdom 全站實啟動驗證 19 縣市 19 色 computed fill 全正確。
- v265 台灣地圖平面重設計正式上線：打掉 Q版3D 浮雕生成圖，不要浮雕、不要裝飾，精確縣市 polygon 直接上色（每縣市一色＋粗白邊＋深藍外框、淺藍海面），縣市劃分清楚；主地圖與結算對照圖共用，移除 svg3d chunk 059 與 loading 預載對照。點擊判定不變：精確 polygon＋近岸 16 單位容錯＋小縣市放大熱區核心優先、pointerdown、海上遠處不扣血。
- v264 魚叉小獵人 Harpoon Fish 正式上架英文天空城（DEMO 檔移除）：看圖片＋聽「Find the ___!」，拖曳瞄準、放開射魚叉，叉到掛正確英文單字牌的魚；接戰鬥（叉對打怪獸、叉錯被打、同一隻錯魚只罰一次、沒叉到不罰）、金幣／存檔／每日任務／遊玩統計，題庫分齡（Ollie 大班短字庫 3 隻慢魚／珊珊 age7 4 隻／Vic age8 5 隻快魚），素材轉 svg3d chunk 060–061 進遊戲前 loading 預載，選單圖示補齊。
- v263 Q版3D台灣地圖正式上線（取代台灣縣市點點名舊 SVG 地圖渲染，DEMO 檔 `demo-taiwan-map-q3d.html` 移除）：只保留地圖圖本身（720×1032 WebP，拆 svg3d chunk 059、每檔 <75KB、lazy 載入、進遊戲前 loading 預載），無 DEMO 裝飾／挑戰自由模式／熱區名稱開關 UI；題目、戰鬥、金幣、存檔流程照舊，結算對照圖共用同一張底圖（縣市名標籤保留）。點擊熱區保留 DEMO 判定：精確縣市 polygon＋近岸 16 單位容錯＋嘉義市／新竹市／基隆市／台北市放大熱區核心優先，pointerdown 立即判定、touch-action none、無 hover 抬高位移，海上遠處不扣血。
- v256 每日任務按鈕直開遊戲＋遊玩統計：任務卡「開始玩」直接開啟對應遊戲（已完成顯示「再玩一次」，不再只跳到島嶼選單；累計答對任務無指定遊戲維持無按鈕）；每完成一局累計記錄該玩家該遊戲次數（`shopBought._playCounts`，隨存檔同步雲端、合併取較大值），管理員控制台新增「📊 遊玩統計」分頁，列全部遊戲（含 0 次標紅）依玩家分開＋總計＋最後遊玩日，可切換最少/最多人玩排序，方便追蹤不受歡迎的遊戲（v256 起累計，不回溯）。
- v257 獎狀感謝函高對比：v208 深色化把感謝函卡改深藍底、標題/內文/署名仍舊深色字導致看不清；改回淺色米黃獎狀紙＋金邊，標題與署名深棕、內文深灰藍，標題列可換行「共 N 張」不擠成直排。同類殘留一併修：金幣卡總數、商店「目前擁有」、鐘錶 readout、核銷/管理員 modal 說明小字改淺色高對比。
- v258 直式計算擂台橫線高對比：直式橫線（`.colmath-line`）原本用深色 `--ink` 壓在深藍格上不明顯，改亮金粗線＋微光；除法括號、被除數上線與過程列下線一併改亮金高對比。
- v259 直式計算擂台借位徽章改顯示剩餘數字：退位標記不再寫「−1」讓孩子再算一次，直接顯示借完剩下的數字（如 66−49 十位 6 被借走，徽章顯示 5，與步驟說明「6 被借走 1，剩 5」一致）；被借位是 0 的連續借位顯示 9（向更高位借 1 後借給低位所剩）。
- v260 成語方格尋寶選取高亮加強：拖曳選取中的字改亮黃實底＋深藍字＋粗橘框＋白外圈發光，點選起點改亮橘實底＋粗白框，已圈到的成語改深藍字＋粗金框（注音同步深色），圈選膠囊不透明度提高，解決深底白字下高亮看不清楚。
- v262 魚叉小獵人 DEMO（`demo-harpoon-fish.html`，英文天空城新遊戲，未正式上架遊戲選單，v264 已正式上架、DEMO 檔移除）：9:16 海底 3D 場景（生成圖）＋6 色 3D 魚 sprites（去背，素材拆 `js/harpoon-demo-bg.js`／`js/harpoon-demo-fish.js` 兩 chunk 各 <75KB）；題目給英文單字圖片（沿用 en-pics 3D 圖 lazy 載入）＋英文朗讀，魚身掛單字牌游動，拖曳瞄準虛線、放開射魚叉（繩索回收），叉對得分唸單字、叉錯魚加速逃走；Ollie/珊珊/Vic 三段難度（魚數/速度/題數）。
- v261 Q版3D台灣地圖 DEMO（`demo-taiwan-map-q3d.html`，未正式上架遊戲選單）：以精確縣市路徑為參考生成圓潤立體拼圖風地圖，生成圖 base64 WebP 內嵌單檔；點擊判定不用生成圖邊界猜測，改精確縣市 polygon＋邊界 16 單位容錯＋嘉義市／新竹市／基隆市／台北市放大橢圓熱區核心優先，pointerdown 立即判定、無 hover 抬高位移；DEMO 含挑戰／自由點點看、顯示熱區、顯示名稱（v263 已正式上線取代現行遊戲，DEMO 檔移除）。
- v255 刪除畫生肖 DEMO（demo-draw-zodiac.html 與 docs/games/drawZodiac.md 已移除）。
- v245 六款3D化：翻牌/連連看/方格尋寶/計時算式/直式擂台/數獨。
- v242/v243：賽車系列全部改現代 3D 風（極速數學賽車／部首極速賽車／Color Race 共用引擎：3D 夕陽看台場景背景、紅／粉／藍 3D 賽車依玩家塗裝、路邊錐筒／輪胎／松樹／棕櫚／方格旗滾動道具、答案閘門面板光澤（紅白拱門已移除，不擋賽道）、Turbo 氮氣瓶，svg3d chunk 022–025 lazy 載入、舊 canvas 保底，玩法判定不變）。
- v241：算式海賊王改現代 3D 風（3D 海賊船甲板背景、7 位草帽夥伴 sprites、TNT／飛刀／石頭掉落物與寶藏箱，svg3d chunk 018–021 lazy 載入、舊 canvas 保底，玩法判定不變）。
- v240：金幣圖顯示修正（快取 placeholder 在 chunk 載入後才進 DOM，loader 加 MutationObserver 自動換圖，coinIcon 每次即時取圖）；深溝打蟲隧道改現代 3D 風（3D 隧道場景、蜘蛛／蠍子／蜈蚣／守衛 sprites、透視車道、深藍玻璃算式牌、立體石頭按鈕）。
- v239：緊急修正點人物進不了選島——v238 刪舊 SVG 島圖時誤刪共用輪播框架 buildCarousel，showLevel 拋 ReferenceError；已原樣還原，jsdom 實測點 Ollie 進選島（5 島）正常。
- v238：SVG 全面 3D 化第二批（保底全換 3D＋幾何 3D 質感）。
- v246 最後7款文字題3D化：數學應用題（火山小店橫幅＋石板題卡）／看說明猜成語（竹簡卷軸橫幅＋木牌磚選項）／成語填空（貓頭鷹＋石磚格、缺字凹陷發光）／句子填成語（竹林書卷橫幅＋空格凹槽）／挑錯字達人（放大鏡吉祥物＋字磚，不標錯字）／Fill in the Blank（雲朵橫幅＋雲朵磚，朗讀保留）／量詞大考驗（雜貨店橫幅＋木牌磚，不放實物圖）；svg3d-044..047 chunk（13張，每檔<75KB）lazy載入，玩法判定不變，39款全覆蓋（5款幾何維持3D質感）。
- v247 長尾 emoji 全換 3D：閱讀理解小偵探 Ollie 選項圖 88 種文字全覆蓋（原 85 種 emoji 只換 6 種）、身體小醫生 Ollie 選項 127 種＋珊珊食物 65 種＋營養紅綠燈光球、自然發音拼讀 186 字全覆蓋（補齊原缺 42 字）、英文情境對話情境／選項 emoji 87 種全覆蓋（補齊原缺 44 種，珊珊／Vic 情境標題圖一併換圖）；新生成 57 張現代手遊 3D 圖（rembg 去背、逐張目視檢查手腳完整與透明背景）拆 svg3d-048..058 chunk（每檔 <75KB）base64 內嵌，其餘重用 en-pics 英文圖庫與既有 svg3d 素材，`pic3dHtml` 統一 lazy 載入、未載入保底原 emoji，玩法判定不變。
- v248：忍者切水果水果放大 15%（半徑 37→42.55，切半與命中判定同步），中央數字圓牌大小不變。
- v249：修正 Fill in the Blank 題目白字白底看不到（v208 白字規則權重高於 v246 雲朵淺底卡），改深藍高對比；同類看說明猜成語／句子填成語淺底卷軸卡一併修正深棕字。
- v251 算式海賊王／忍者切水果畫面改 9:16 直式（450×800，背景 cover 裁切、掉落速度配合新高度）；喬巴重生正確馴鹿造型換回（原圖誤成花栗鼠）。
- v253 數字配對翻牌卡背重做：深藍平整正面＋金色 3D 星星與小圓點，無斜置、無繁複花色，白邊裁切滿版。
- v253 進遊戲前預載＋loading 畫面：點遊戲先預載該遊戲 3D 圖 chunk（svg3d 專屬圖＋戰鬥共用圖＋依年齡封頂的怪獸池，canvas 圖先解碼），深藍 loading 畫面顯示吉祥物、遊戲名、真實進度條與小提示，讀完才開局，不再開局閃舊圖/emoji；非計時遊戲開局後遮罩等首屏殘餘圖（英文單字圖等）換完才揭開，計時遊戲讀完直接開局不遮；選單停在某款遊戲時先低併發預抓，全部已載入直接開局不秀 loading；載入逾時（整體 8 秒）/失敗不卡死，照常開局、圖到自動換上；loading 可取消返回選單。三套 chunk 載入器（svg3d／en-pics／monsters）Promise 化去重共用。
- v250 嚴重問題修復整合（5 批）：**系統**—小螢幕頂欄改兩列不溢出（獎勵／音效不被擠出畫面）、戰鬥區怪獸名改純白高對比、HP 數字不拆行、戰場高度給足頭不被血條裁、切畫面關閉殘留 modal（任務／商店／圖鑑／獎勵／管理員）、怪獸 tier 封頂保底；**數學**—Ollie 指示朗讀鈕（翻牌／連連看／算式海賊王／打地鼠／深溝／賽車，只念指示不念答案）、深溝石頭與直式鍵盤同屏免捲動、天秤比較題修正無正解／選項湊不滿 4 個／保底假敘述與無限迴圈、算式海賊王指示標籤高對比；**語文**—部首極速賽車 22 題同部首變體陷阱修正（正解用字裡實際出現的形，陷阱不得為變體或題目字本身）、「百聞不如一見」補全 6 字＋長成語選項縮字、青蛙過河同屏免捲動＋副標高對比；**英語**—Ollie Look & Choose 縮至 577 個 6 字母內短字、題目朗讀不洩答＋選項逐個朗讀、珊珊句庫不再誤用 Ollie 句庫、Phonics 與 Dialogue 依程度切分題庫、長音塊不裁切、答錯冷卻防連點連扣血、Color Race 近似色不同場＋點上方顏色名可重聽、選單文案改「11 Basic + 33 Tricky Colors」「577 Easy Illustrated Words」；**生活**—小小鐘錶匠／台灣地圖手動跳題不再被舊 timer 多跳一題、小縣市（嘉義市／新竹市／基隆市／台北市）透明放大熱區以最近距離判定、小新大班題目／選項／解析注音補齊無裸字。
