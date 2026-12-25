# 魚叉小獵人 Harpoon Fish

- 歸類：英文天空城（English），全體玩家（Ollie／珊珊／Vic／54088 測試）
- 入口：遊戲選單 `harpoonFish`（v264 正式上架，`js/english.js` `startHarpoonFish`；v262 DEMO 檔已移除）
- 玩法：題目給英文單字圖片（en-pics 3D 圖）＋英文朗讀「Find the ___!」（🔊 可重唸）；魚群在海底游動、魚身掛英文單字牌（白底深字高對比）。按住拖曳瞄準（黃色虛線預覽＋魚叉槍轉向），放開射出魚叉、繩索自動回收；只往上射。
  - 叉對：魚被拉回、打怪獸一刀（`hitBoss`）、唸出單字、進下一題；打滿怪獸血量（上限 8）獲勝結算。
  - 叉錯：該魚加速逃走並唸出牠的單字、被怪獸打（`hitHero`）；同一隻錯魚只罰一次，沒叉到任何魚不罰，可再射。
- 難度與題庫分齡：Ollie 大班 3 隻慢速魚、題庫為大班短字庫（≤6 字母）；珊珊 小一二 4 隻中速、age7 單字庫；Vic 小三 5 隻快速、age8 單字庫。皆只抽有 en-pics 圖片的單字，智慧不重複出題（`smartShuffle`）。
- 系統整合：戰鬥舞台、結算 `showResult`（金幣／轉盤／圖鑑／每日任務／島嶼拯救）、存檔同步、遊玩次數統計（`GAME_CATALOG` 已加列）皆與其他遊戲一致；54088 測試模式不寫紀錄。
- 美術：3:4（720×960，v267 起，主要 iPad 遊玩，舞台依視窗放大）現代手遊 3D 海底場景（生成圖，珊瑚礁＋寶藏箱＋光束）＋6 色 3D 魚 sprites（生成圖切格去背、逐張目視完整）、立體魚叉槍與金色魚叉頭、泡泡與粒子。素材 `harpoon-bg`／`harpoon-fish-0..5` 拆 svg3d chunk 060–061（各 <75KB，push-files 限制），進遊戲前 loading 預載（`GAME_PRELOAD_PREFIXES.harpoonFish`），未載入時 canvas 保底深藍底＋🐟。選單圖示 `GAME_ICON_DATA.harpoonFish`（小丑魚去背圖）。
- 注意：單字牌不洩答以外的提示；題目圖片＋朗讀即題意，孩子認圖／聽音選字。離開遊戲時取消 rAF 與計時器（`onCleanup`）。
