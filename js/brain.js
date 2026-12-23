/* 🧠 腦力激盪：幾何拼圖掉落挑戰、調色盤掉落挑戰、圖形邏輯推演、數獨 */
(function () {
  const { el, rand, shuffle, rubyWord } = App;

  /* ==================== 1. 幾何拼圖掉落挑戰 ==================== */
  // 積木形狀庫（平移不旋轉、允許重疊，聯集 = 目標形狀即過關）
  const PIECE_SHAPES = [
    [[0,0],[0,1]],                       // 橫2
    [[0,0],[1,0]],                       // 直2
    [[0,0],[0,1],[0,2]],                 // 橫3
    [[0,0],[1,0],[2,0]],                 // 直3
    [[0,0],[1,0],[1,1]],                 // 小L
    [[0,0],[0,1],[1,0]],                 // 反L1
    [[0,0],[0,1],[1,1]],                 // 反L2
    [[0,1],[1,0],[1,1]],                 // 反L3
    [[0,0],[0,1],[1,0],[1,1]],           // 2x2方塊
    [[0,0],[1,0],[2,0],[2,1]],           // 大L
    [[0,0],[0,1],[0,2],[1,1]],           // T型
    [[0,1],[1,0],[1,1],[1,2]],           // 倒T
    [[0,0],[0,1],[1,1],[1,2]],           // Z型
    [[0,1],[0,2],[1,0],[1,1]],           // S型
    [[0,0],[1,0],[1,1],[2,1]],           // 直Z
    [[0,0],[0,1],[0,2],[1,0]],           // 橫L
    [[0,0],[0,1],[0,2],[1,2]],           // 橫J
    [[0,0],[0,1],[0,2],[0,3]],           // 橫4
    [[0,0],[1,0],[2,0],[3,0]],           // 直4
  ];

  // 預建豐富目標形狀（18 種經典造型，加上動態聯集組合，玩幾十場都不重複）
  const TARGET_PRESETS = [
    { name: '大正方形', cells: [[0,0],[0,1],[0,2],[1,0],[1,1],[1,2],[2,0],[2,1],[2,2]] },
    { name: '正方形',   cells: [[0,0],[0,1],[1,0],[1,1]] },
    { name: '橫長方形', cells: [[0,0],[0,1],[0,2],[1,0],[1,1],[1,2]] },
    { name: '直長方形', cells: [[0,0],[0,1],[1,0],[1,1],[2,0],[2,1]] },
    { name: 'L 型',     cells: [[0,0],[1,0],[2,0],[2,1],[2,2]] },
    { name: 'T 型',     cells: [[0,0],[0,1],[0,2],[1,1],[2,1]] },
    { name: '十字型',   cells: [[0,1],[1,0],[1,1],[1,2],[2,1]] },
    { name: '凹字型',   cells: [[0,0],[0,2],[1,0],[1,1],[1,2]] },
    { name: '階梯型',   cells: [[0,0],[1,0],[1,1],[2,0],[2,1],[2,2]] },
    { name: '寬 T 型',  cells: [[0,0],[0,1],[0,2],[0,3],[1,1],[1,2]] },
    { name: '胖 L 型',  cells: [[0,0],[0,1],[1,0],[1,1],[2,0],[2,1],[2,2]] },
    { name: '雙層塔',   cells: [[0,1],[1,0],[1,1],[1,2],[2,0],[2,1],[2,2]] },
  ];

  const BLOCK_COLORS = ['#ff6b6b', '#4dabf7', '#51cf66', '#ffd43b', '#b197fc', '#ff922b', '#38d9a9', '#f783ac'];

  function normCells(cells) {
    const minR = Math.min(...cells.map(c => c[0]));
    const minC = Math.min(...cells.map(c => c[1]));
    const set = new Set(cells.map(c => `${c[0] - minR},${c[1] - minC}`));
    return [...set].map(s => s.split(',').map(Number)).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  }
  function cellsKey(cells) {
    return normCells(cells).map(c => `${c[0]},${c[1]}`).join('|');
  }

  // 檢查選中的碎片集合是否能「只靠平移（允許重疊）」使聯集完全等於 target
  // 成功時回傳每一塊的精準放置偏移 [{ dr, dc }]，失敗回傳 null
  function solveUnion(targetCells, pieces) {
    const tNorm = normCells(targetCells);
    const tSet = new Set(tNorm.map(c => `${c[0]},${c[1]}`));
    const maxR = Math.max(...tNorm.map(c => c[0]));
    const maxC = Math.max(...tNorm.map(c => c[1]));

    const placements = [];
    for (const p of pieces) {
      const pn = normCells(p);
      const pr = Math.max(...pn.map(c => c[0]));
      const pc = Math.max(...pn.map(c => c[1]));
      const opts = [];
      for (let dr = 0; dr <= maxR - pr; dr++) {
        for (let dc = 0; dc <= maxC - pc; dc++) {
          let ok = true;
          const shifted = [];
          for (const [r, c] of pn) {
            const k = `${r + dr},${c + dc}`;
            if (!tSet.has(k)) { ok = false; break; }
            shifted.push(k);
          }
          if (ok) opts.push({ dr, dc, shifted });
        }
      }
      if (!opts.length) return null;
      placements.push(opts);
    }

    const order = placements.map((opts, i) => ({ i, opts })).sort((a, b) => a.opts.length - b.opts.length);
    const targetSize = tSet.size;
    const cover = new Map();
    const chosen = new Array(pieces.length);

    function dfs(idx) {
      if (idx === order.length) return cover.size === targetSize;
      const pieceIndex = order[idx].i;
      for (const opt of order[idx].opts) {
        chosen[pieceIndex] = { dr: opt.dr, dc: opt.dc };
        for (const k of opt.shifted) cover.set(k, (cover.get(k) || 0) + 1);
        if (dfs(idx + 1)) return true;
        for (const k of opt.shifted) {
          const nv = cover.get(k) - 1;
          if (nv === 0) cover.delete(k); else cover.set(k, nv);
        }
      }
      return false;
    }
    return dfs(0) ? chosen : null;
  }

  function canFormUnion(targetCells, pieces) {
    return solveUnion(targetCells, pieces) !== null;
  }

  // 隨機產生一題「絕對有解」的目標形狀 + 正解碎片 + 干擾碎片
  function generateGeomRound(level) {
    const need = level === 'k' ? 2 : (level === 'g12' ? rand(2, 3) : rand(2, 4));
    const gridMax = level === 'k' ? 3 : 4;

    let target = null;
    let solPieces = null;

    // 70% 動態聯集拼出全新形狀（超多變化不易重複），30% 用經典造型反拆
    for (let attempt = 0; attempt < 40; attempt++) {
      const picked = [];
      const union = new Set();
      let ok = true;
      for (let i = 0; i < need; i++) {
        const base = normCells(PIECE_SHAPES[rand(0, PIECE_SHAPES.length - 1)]);
        const maxR = Math.max(...base.map(c => c[0]));
        const maxC = Math.max(...base.map(c => c[1]));
        if (i === 0) {
          const dr = rand(0, Math.max(0, gridMax - 1 - maxR));
          const dc = rand(0, Math.max(0, gridMax - 1 - maxC));
          const placed = base.map(([r, c]) => [r + dr, c + dc]);
          placed.forEach(([r, c]) => union.add(`${r},${c}`));
          picked.push(base);
        } else {
          // 讓新碎片與現有形狀相鄰或部分重疊（確保是一整塊連通圖案）
          let placedOk = false;
          for (let tries = 0; tries < 25; tries++) {
            const dr = rand(0, Math.max(0, gridMax - 1 - maxR));
            const dc = rand(0, Math.max(0, gridMax - 1 - maxC));
            const placed = base.map(([r, c]) => [r + dr, c + dc]);
            const touches = placed.some(([r, c]) =>
              union.has(`${r},${c}`) || union.has(`${r-1},${c}`) || union.has(`${r+1},${c}`) ||
              union.has(`${r},${c-1}`) || union.has(`${r},${c+1}`)
            );
            const addsNew = placed.some(([r, c]) => !union.has(`${r},${c}`));
            // 大班避免太誇張重疊，保留明顯咬合感
            const overlapCnt = placed.filter(([r, c]) => union.has(`${r},${c}`)).length;
            if (touches && addsNew && (level !== 'k' || overlapCnt <= 1)) {
              placed.forEach(([r, c]) => union.add(`${r},${c}`));
              picked.push(base);
              placedOk = true;
              break;
            }
          }
          if (!placedOk) { ok = false; break; }
        }
      }
      if (ok && picked.length === need && union.size >= 4 && union.size <= (level === 'k' ? 9 : 13)) {
        const tCells = normCells([...union].map(s => s.split(',').map(Number)));
        if (canFormUnion(tCells, picked)) {
          target = { name: `目標拼圖`, cells: tCells };
          solPieces = picked;
          break;
        }
      }
    }

    // 保底：若動態嘗試失敗，用 2 塊簡單聯集
    if (!target) {
      const a = [[0,0],[0,1],[1,0]];
      const b = [[0,1],[1,0],[1,1]];
      target = { name: '正方形', cells: [[0,0],[0,1],[1,0],[1,1]] };
      solPieces = [a, b];
    }

    // 準備干擾碎片，湊滿剛好 8 張選項卡
    const solKeys = new Set(solPieces.map(cellsKey));
    const distractors = [];
    const pool = shuffle(PIECE_SHAPES);
    const needDist = Math.max(0, 8 - solPieces.length);
    for (const sh of pool) {
      if (distractors.length >= needDist) break;
      const k = cellsKey(sh);
      if (solKeys.has(k)) continue;
      solKeys.add(k);
      distractors.push(normCells(sh));
    }

    const allPieces = shuffle([
      ...solPieces.map((cells, i) => ({ cells, isSol: true, color: BLOCK_COLORS[i % BLOCK_COLORS.length] })),
      ...distractors.map((cells, i) => ({ cells, isSol: false, color: BLOCK_COLORS[(i + solPieces.length) % BLOCK_COLORS.length] }))
    ]);

    return { target, need: solPieces.length, pieces: allPieces };
  }

  // 所有圖形一律使用「完全相同的固定方格比例」，避免大小不一混淆小朋友
  const FIXED_DIM = 4; // 以 4×4 格子為統一比例尺（單格大小永遠一模一樣）
  function renderShapeSvg(cells, color, sizePx = 88, strokeColor = '#1b2230', dim = FIXED_DIM) {
    const norm = normCells(cells);
    const rows = Math.max(...norm.map(c => c[0])) + 1;
    const cols = Math.max(...norm.map(c => c[1])) + 1;
    const actualDim = Math.max(dim, rows, cols);
    const pad = 6;
    const cell = (sizePx - pad * 2) / actualDim;
    const ox = pad + ((actualDim - cols) * cell) / 2;
    const oy = pad + ((actualDim - rows) * cell) / 2;
    const rects = norm.map(([r, c]) => {
      const x = ox + c * cell;
      const y = oy + r * cell;
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cell.toFixed(1)}" height="${cell.toFixed(1)}" rx="3.5" fill="${color}" stroke="${strokeColor}" stroke-width="2.2"/>` +
        `<rect x="${(x + 2.5).toFixed(1)}" y="${(y + 2.5).toFixed(1)}" width="${Math.max(2, cell - 5).toFixed(1)}" height="${Math.max(2, cell * 0.24).toFixed(1)}" rx="1.5" fill="rgba(255,255,255,0.42)"/>`;
    }).join('');
    return `<svg viewBox="0 0 ${sizePx} ${sizePx}" width="${sizePx}" height="${sizePx}" xmlns="http://www.w3.org/2000/svg">${rects}</svg>`;
  }

  // 答對後在目標框中播放「積木從四周慢慢飛入精準拼合」自動循環動畫（最多 maxLoops 次）
  function renderAssembleAnimation($targetBox, targetCells, chosenPieces, solution, opts = {}) {
    const maxLoops = opts.maxLoops || 5;
    const onProgress = opts.onProgress || (() => {});
    const onComplete = opts.onComplete || (() => {});
    const sizePx = 106;
    const tNorm = normCells(targetCells);
    const rows = Math.max(...tNorm.map(c => c[0])) + 1;
    const cols = Math.max(...tNorm.map(c => c[1])) + 1;
    const actualDim = Math.max(FIXED_DIM, rows, cols);
    const pad = 6;
    const cell = (sizePx - pad * 2) / actualDim;
    const ox = pad + ((actualDim - cols) * cell) / 2;
    const oy = pad + ((actualDim - rows) * cell) / 2;

    const bgRects = tNorm.map(([r, c]) => {
      const x = ox + c * cell, y = oy + r * cell;
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cell.toFixed(1)}" height="${cell.toFixed(1)}" rx="3.5" fill="rgba(255,255,255,0.16)" stroke="#ffe066" stroke-width="2" stroke-dasharray="3,2"/>`;
    }).join('');

    const startOffsets = [
      [-65, -40], [65, -40], [-65, 45], [65, 45]
    ];

    const groups = chosenPieces.map((p, idx) => {
      const sol = solution[idx];
      const pn = normCells(p.cells);
      const off = startOffsets[idx % startOffsets.length];
      const rects = pn.map(([r, c]) => {
        const x = ox + (c + sol.dc) * cell;
        const y = oy + (r + sol.dr) * cell;
        return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cell.toFixed(1)}" height="${cell.toFixed(1)}" rx="3.5" fill="${p.color}" fill-opacity="0.88" stroke="#1b2230" stroke-width="2.2"/>`;
      }).join('');
      return `<g class="geom-piece-anim resetting" data-idx="${idx}" style="transform:translate(${off[0]}px, ${off[1]}px);opacity:0.3">${rects}</g>`;
    }).join('');

    $targetBox.innerHTML = `<svg viewBox="0 0 ${sizePx} ${sizePx}" width="${sizePx}" height="${sizePx}" xmlns="http://www.w3.org/2000/svg">${bgRects}${groups}</svg>`;
    const gNodes = Array.from($targetBox.querySelectorAll('.geom-piece-anim'));

    let stopped = false;
    let loopCount = 0;
    const timers = [];
    const staggerMs = 380;
    const slideMs = 1150;
    const holdMs = 1800;
    const totalCycleMs = Math.max(0, gNodes.length - 1) * staggerMs + slideMs + holdMs;

    function resetPositions() {
      gNodes.forEach((g, idx) => {
        const off = startOffsets[idx % startOffsets.length];
        g.classList.add('resetting');
        g.style.transform = `translate(${off[0]}px, ${off[1]}px)`;
        g.style.opacity = '0.3';
      });
    }

    function playOnce() {
      if (stopped) return;
      loopCount++;
      onProgress(loopCount, maxLoops);
      resetPositions();
      // 強制重繪後再移除 resetting 開始慢速滑入
      void $targetBox.offsetWidth;
      requestAnimationFrame(() => {
        if (stopped) return;
        gNodes.forEach((g, idx) => {
          g.classList.remove('resetting');
          const t = setTimeout(() => {
            if (stopped) return;
            g.style.transform = 'translate(0px, 0px)';
            g.style.opacity = '1';
          }, 120 + idx * staggerMs);
          timers.push(t);
        });
        const nextStepTimer = setTimeout(() => {
          if (stopped) return;
          if (loopCount >= maxLoops) {
            stopped = true;
            onComplete();
          } else {
            playOnce();
          }
        }, totalCycleMs + 220);
        timers.push(nextStepTimer);
      });
    }

    playOnce();
    return function stop() {
      stopped = true;
      timers.forEach(clearTimeout);
      timers.length = 0;
    };
  }

  function startGeomDrop() {
    const level = App.state.level;
    const battle = App.createBattle();
    const monster = battle.monster();
    let correct = 0, ended = false, locked = false;
    let round = null;
    let targetSet = new Set();
    let placed = []; // [{ pieceIdx, r0, c0, cells, color }]
    let slotEls = [];
    let dragState = null;
    let previewEl = null;
    let nextTimer = null;

    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $statusChip = el('span', { class: 'geom-need-badge' });
    const $board = el('div', { class: 'geom-board-cell' });
    const $nineGrid = el('div', { class: 'geom-nine-grid' });
    $nineGrid.addEventListener('touchmove', (e) => {
      if (e.cancelable) e.preventDefault();
    }, { passive: false });
    const $fb = el('div');

    const $resetBtn = el('button', {
      class: 'pill-btn',
      onclick: () => {
        if (locked || ended) return;
        placed = [];
        renderBoard();
        syncSlotStates();
        updateStatus();
      }
    }, '↺ 清空重擺');

    const $topBar = el('div', { class: 'geom-drag-bar' },
      el('div', { class: 'geom-title' }, '🧩 把外圍積木拖進正中間，拼出黃色形狀！（可重疊・不用旋轉）'),
      el('div', { class: 'geom-drag-actions' }, $statusChip, $resetBtn)
    );

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $score.textContent = `🧩 拼對 ${correct} / ${battle.bossMaxHp()} 題`;
    }

    function updateStatus() {
      $statusChip.textContent = `已放 ${placed.length} 塊（可自由拖動調整・拼對自動過關）`;
    }

    function syncSlotStates() {
      const usedSet = new Set(placed.map(p => p.pieceIdx));
      slotEls.forEach((node, idx) => {
        node.classList.toggle('is-placed', usedSet.has(idx));
      });
    }

    function centerOffset(cells) {
      const norm = normCells(cells);
      const rows = Math.max(...norm.map(c => c[0])) + 1;
      const cols = Math.max(...norm.map(c => c[1])) + 1;
      return {
        norm,
        r0: Math.floor((FIXED_DIM - rows) / 2),
        c0: Math.floor((FIXED_DIM - cols) / 2)
      };
    }

    function makeBoardSvg(ghost) {
      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('viewBox', '0 0 120 120');
      svg.setAttribute('class', 'geom-board-svg');
      const pad = 6;
      const cell = (120 - pad * 2) / FIXED_DIM;

      // 1. 4×4 淡格線底盤
      for (let r = 0; r < FIXED_DIM; r++) {
        for (let c = 0; c < FIXED_DIM; c++) {
          const rect = document.createElementNS(ns, 'rect');
          rect.setAttribute('x', (pad + c * cell).toFixed(1));
          rect.setAttribute('y', (pad + r * cell).toFixed(1));
          rect.setAttribute('width', cell.toFixed(1));
          rect.setAttribute('height', cell.toFixed(1));
          rect.setAttribute('rx', '3');
          rect.setAttribute('fill', 'rgba(255,255,255,0.06)');
          rect.setAttribute('stroke', 'rgba(255,255,255,0.18)');
          rect.setAttribute('stroke-width', '1.2');
          svg.appendChild(rect);
        }
      }

      // 2. 目標黃色虛線輪廓
      targetSet.forEach(k => {
        const [r, c] = k.split(',').map(Number);
        const rect = document.createElementNS(ns, 'rect');
        rect.setAttribute('x', (pad + c * cell + 1).toFixed(1));
        rect.setAttribute('y', (pad + r * cell + 1).toFixed(1));
        rect.setAttribute('width', (cell - 2).toFixed(1));
        rect.setAttribute('height', (cell - 2).toFixed(1));
        rect.setAttribute('rx', '4');
        rect.setAttribute('fill', 'rgba(255,224,102,0.22)');
        rect.setAttribute('stroke', '#ffe066');
        rect.setAttribute('stroke-width', '2.5');
        rect.setAttribute('stroke-dasharray', '4,2.5');
        svg.appendChild(rect);
      });

      // 3. 已擺入的積木（可點擊抓起移動或拖出取消）
      placed.forEach((p, placedIdx) => {
        if (dragState && dragState.fromBoardIdx === placedIdx) return;
        const g = document.createElementNS(ns, 'g');
        g.setAttribute('class', 'geom-placed-group');
        g.style.cursor = locked ? 'default' : 'grab';
        p.cells.forEach(([dr, dc]) => {
          const rect = document.createElementNS(ns, 'rect');
          rect.setAttribute('x', (pad + (p.c0 + dc) * cell + 1).toFixed(1));
          rect.setAttribute('y', (pad + (p.r0 + dr) * cell + 1).toFixed(1));
          rect.setAttribute('width', (cell - 2).toFixed(1));
          rect.setAttribute('height', (cell - 2).toFixed(1));
          rect.setAttribute('rx', '4');
          rect.setAttribute('fill', p.color);
          rect.setAttribute('fill-opacity', '0.88');
          rect.setAttribute('stroke', '#1b2230');
          rect.setAttribute('stroke-width', '2.4');
          g.appendChild(rect);
        });
        g.addEventListener('pointerdown', (e) => {
          if (locked || ended) return;
          e.stopPropagation();
          startDrag(e, p.pieceIdx, p.cells, p.color, placedIdx);
        });
        svg.appendChild(g);
      });

      // 4. 拖曳中的即時對齊預覽
      if (ghost) {
        const g = document.createElementNS(ns, 'g');
        g.setAttribute('pointer-events', 'none');
        ghost.cells.forEach(([dr, dc]) => {
          const rr = ghost.r0 + dr, cc = ghost.c0 + dc;
          if (rr < 0 || rr >= FIXED_DIM || cc < 0 || cc >= FIXED_DIM) return;
          const rect = document.createElementNS(ns, 'rect');
          rect.setAttribute('x', (pad + cc * cell + 1).toFixed(1));
          rect.setAttribute('y', (pad + rr * cell + 1).toFixed(1));
          rect.setAttribute('width', (cell - 2).toFixed(1));
          rect.setAttribute('height', (cell - 2).toFixed(1));
          rect.setAttribute('rx', '4');
          rect.setAttribute('fill', ghost.valid ? ghost.color : '#ef4444');
          rect.setAttribute('fill-opacity', '0.45');
          rect.setAttribute('stroke', ghost.valid ? '#4ade80' : '#ef4444');
          rect.setAttribute('stroke-width', '2.8');
          rect.setAttribute('stroke-dasharray', '4,2');
          g.appendChild(rect);
        });
        svg.appendChild(g);
      }

      return svg;
    }

    function renderBoard(ghost) {
      $board.innerHTML = '';
      $board.appendChild(makeBoardSvg(ghost));
    }

    function isPieceInsideBoard(cells, r0, c0) {
      return cells.every(([dr, dc]) => {
        const r = r0 + dr, c = c0 + dc;
        return r >= 0 && r < FIXED_DIM && c >= 0 && c < FIXED_DIM;
      });
    }

    function computeSnap(clientX, clientY, cells) {
      const rect = $board.getBoundingClientRect();
      if (clientX < rect.left - 18 || clientX > rect.right + 18 ||
          clientY < rect.top - 18 || clientY > rect.bottom + 18) {
        return null;
      }
      const padFrac = 6 / 120;
      const innerW = rect.width * (1 - padFrac * 2);
      const innerH = rect.height * (1 - padFrac * 2);
      const relX = (clientX - (rect.left + rect.width * padFrac)) / (innerW / FIXED_DIM);
      const relY = (clientY - (rect.top + rect.height * padFrac)) / (innerH / FIXED_DIM);
      const maxR = Math.max(...cells.map(c => c[0]));
      const maxC = Math.max(...cells.map(c => c[1]));
      const r0 = Math.round(relY - (maxR + 1) / 2);
      const c0 = Math.round(relX - (maxC + 1) / 2);
      const valid = isPieceInsideBoard(cells, r0, c0);
      return { r0, c0, valid };
    }

    function checkWin() {
      const union = new Set();
      placed.forEach(p => {
        p.cells.forEach(([dr, dc]) => union.add(`${p.r0 + dr},${p.c0 + dc}`));
      });
      if (union.size !== targetSet.size) return false;
      for (const k of targetSet) {
        if (!union.has(k)) return false;
      }
      return true;
    }

    function onTouchMoveBlock(e) {
      if (dragState && e.cancelable) e.preventDefault();
    }

    function cleanupDrag() {
      if (dragState && dragState.captureEl && dragState.pointerId != null) {
        try { dragState.captureEl.releasePointerCapture(dragState.pointerId); } catch (_) {}
      }
      if (previewEl && previewEl.parentNode) previewEl.parentNode.removeChild(previewEl);
      previewEl = null;
      dragState = null;
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('touchmove', onTouchMoveBlock);
    }

    function onPointerMove(e) {
      if (!dragState) return;
      e.preventDefault();
      if (previewEl) {
        previewEl.style.left = `${e.clientX}px`;
        previewEl.style.top = `${e.clientY}px`;
      }
      const snap = computeSnap(e.clientX, e.clientY, dragState.cells);
      dragState.lastSnap = snap;
      renderBoard(snap ? { r0: snap.r0, c0: snap.c0, cells: dragState.cells, color: dragState.color, valid: snap.valid } : null);
    }

    function onPointerUp(e) {
      if (!dragState) return;
      const ds = dragState;
      const moved = Math.hypot(e.clientX - ds.startX, e.clientY - ds.startY);
      const snap = computeSnap(e.clientX, e.clientY, ds.cells);
      cleanupDrag();

      if (ds.fromBoardIdx !== null) {
        // 從中央棋盤抓起來的：若幾乎沒移動（輕點）或拖到框外 → 放回外圍！
        if (moved < 10 || !snap || !snap.valid) {
          placed.splice(ds.fromBoardIdx, 1);
          App.sfx('flip');
        } else {
          placed[ds.fromBoardIdx].r0 = snap.r0;
          placed[ds.fromBoardIdx].c0 = snap.c0;
          App.sfx('flip');
        }
      } else if (snap && snap.valid) {
        // 從外圍拖進來：若尚未放入才新增
        if (!placed.some(p => p.pieceIdx === ds.pieceIdx)) {
          placed.push({ pieceIdx: ds.pieceIdx, r0: snap.r0, c0: snap.c0, cells: ds.cells, color: ds.color });
          App.sfx('flip');
        }
      }

      renderBoard();
      syncSlotStates();
      updateStatus();

      if (checkWin()) {
        locked = true;
        correct++;
        $board.classList.add('win-glow');
        battle.hitBoss();
        App.confetti(32);
        updateHud();

        const isWin = battle.isBossDead();
        if (isWin) ended = true;

        $fb.innerHTML = '';
        $fb.appendChild(el('div', { class: 'feedback good typo-result-box' },
          el('div', { class: 'typo-result-head' }, '🎉 喀嚓！你親手拼出目標形狀囉！')
        ));
        nextTimer = setTimeout(() => (isWin ? finish() : spawnRound()), 1200);
      }
    }

    function startDrag(e, pieceIdx, cells, color, fromBoardIdx) {
      if (locked || ended) return;
      if (fromBoardIdx === null && placed.some(p => p.pieceIdx === pieceIdx)) return;
      if (e.cancelable) e.preventDefault();
      cleanupDrag();
      const captureEl = e.currentTarget && typeof e.currentTarget.setPointerCapture === 'function' ? e.currentTarget : null;
      if (captureEl && e.pointerId != null) {
        try { captureEl.setPointerCapture(e.pointerId); } catch (_) {}
      }
      dragState = { pieceIdx, cells, color, fromBoardIdx, startX: e.clientX, startY: e.clientY, lastSnap: null, captureEl, pointerId: e.pointerId };
      previewEl = el('div', {
        class: 'geom-drag-ghost',
        html: renderShapeSvg(cells, color, 88, '#1b2230', FIXED_DIM)
      });
      previewEl.style.left = `${e.clientX}px`;
      previewEl.style.top = `${e.clientY}px`;
      document.body.appendChild(previewEl);
      if (fromBoardIdx !== null) renderBoard();
      window.addEventListener('pointermove', onPointerMove, { passive: false });
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
      window.addEventListener('touchmove', onTouchMoveBlock, { passive: false });
    }

    function spawnRound() {
      if (ended) return;
      cleanupDrag();
      locked = false;
      $fb.innerHTML = '';
      $board.classList.remove('win-glow');
      round = generateGeomRound(level);
      const centered = centerOffset(round.target.cells);
      targetSet = new Set(centered.norm.map(([r, c]) => `${centered.r0 + r},${centered.c0 + c}`));
      placed = [];
      slotEls = [];
      updateStatus();
      renderBoard();

      $nineGrid.innerHTML = '';
      let pIdx = 0;
      for (let slot = 0; slot < 9; slot++) {
        if (slot === 4) {
          $nineGrid.appendChild($board);
          continue;
        }
        const curIdx = pIdx++;
        const p = round.pieces[curIdx];
        const norm = normCells(p.cells);
        const node = el('button', {
          class: 'geom-piece geom-drag-slot',
          html: renderShapeSvg(norm, p.color, 96, '#1b2230', FIXED_DIM)
        });
        node.addEventListener('pointerdown', (e) => startDrag(e, curIdx, norm, p.color, null));
        slotEls[curIdx] = node;
        $nineGrid.appendChild(node);
      }
      syncSlotStates();
    }

    function finish() {
      cleanupDrag();
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `被 LV.${monster.tier} ${monster.zh} 打敗了！` }
        : { emoji: '🏆', title: `拼圖大師！打倒 LV.${monster.tier} ${monster.zh}！` };
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `拼對 ${correct} / ${battle.bossMaxHp()} 題（剩餘 ${battle.heroHp()} ❤️）`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: startGeomDrop
      });
    }

    updateHud();
    App.setScreen([
      el('div', { class: 'hud' }, $progress, $score),
      battle.el,
      $topBar,
      $nineGrid,
      $fb
    ], { title: `${App.levelTitle()}｜幾何拼圖挑戰` });

    spawnRound();
    App.onCleanup(() => { clearTimeout(nextTimer); cleanupDrag(); });
  }

  /* ==================== 2. 調色盤掉落挑戰 ==================== */
  const COLOR_HEX = {
    '紅': '#e53935', '黃': '#fdd835', '藍': '#1e88e5', '白': '#f8fafc', '黑': '#1e293b',
    '橘': '#fb8c00', '綠': '#43a047', '紫': '#8e24aa', '粉紅': '#f48fb1', '淺藍': '#64b5f6',
    '灰': '#94a3b8', '咖啡': '#795548', '淺黃': '#fff59d', '淺橘': '#ffcc80', '淺紫': '#ce93d8',
    '淺綠': '#a5d6a7', '深紅': '#8e0000', '深藍': '#0d47a1', '青綠': '#00897b', '黃綠': '#9ccc65',
    '桃紅': '#e91e63', '深綠': '#1b5e20', '深紫': '#4a148c', '橘紅': '#f4511e', '金黃': '#ffb300',
    '靛藍': '#3949ab', '棕褐': '#a1887f'
  };

  // 美術顏料混色配方（順序無關：a+b 與 b+a 相同）
  const COLOR_MIXES = [
    // level 1: Ollie 基礎＋深淺入門色（16 題，不容易重複）
    { a: '紅', b: '黃', res: '橘',   lv: 1, z: ['ㄐㄩˊ'] },
    { a: '藍', b: '黃', res: '綠',   lv: 1, z: ['ㄌㄩˋ'] },
    { a: '紅', b: '藍', res: '紫',   lv: 1, z: ['ㄗˇ'] },
    { a: '紅', b: '白', res: '粉紅', lv: 1, z: ['ㄈㄣˇ','ㄏㄨㄥˊ'] },
    { a: '藍', b: '白', res: '淺藍', lv: 1, z: ['ㄑㄧㄢˇ','ㄌㄢˊ'] },
    { a: '黑', b: '白', res: '灰',   lv: 1, z: ['ㄏㄨㄟ'] },
    { a: '紅', b: '綠', res: '咖啡', lv: 1, z: ['ㄎㄚ','ㄈㄟ'] },
    { a: '黃', b: '白', res: '淺黃', lv: 1, z: ['ㄑㄧㄢˇ','ㄏㄨㄤˊ'] },
    { a: '橘', b: '白', res: '淺橘', lv: 1, z: ['ㄑㄧㄢˇ','ㄐㄩˊ'] },
    { a: '紫', b: '白', res: '淺紫', lv: 1, z: ['ㄑㄧㄢˇ','ㄗˇ'] },
    { a: '綠', b: '白', res: '淺綠', lv: 1, z: ['ㄑㄧㄢˇ','ㄌㄩˋ'] },
    { a: '紅', b: '黑', res: '深紅', lv: 1, z: ['ㄕㄣ','ㄏㄨㄥˊ'] },
    { a: '藍', b: '黑', res: '深藍', lv: 1, z: ['ㄕㄣ','ㄌㄢˊ'] },
    { a: '藍', b: '綠', res: '青綠', lv: 1, z: ['ㄑㄧㄥ','ㄌㄩˋ'] },
    { a: '黃', b: '綠', res: '黃綠', lv: 1, z: ['ㄏㄨㄤˊ','ㄌㄩˋ'] },
    { a: '粉紅', b: '紅', res: '桃紅', lv: 1, z: ['ㄊㄠˊ','ㄏㄨㄥˊ'] },
    // level 3: Vic 完整進階調色盤
    { a: '綠', b: '黑', res: '深綠', lv: 3, z: ['ㄕㄣ','ㄌㄩˋ'] },
    { a: '紫', b: '黑', res: '深紫', lv: 3, z: ['ㄕㄣ','ㄗˇ'] },
    { a: '紅', b: '橘', res: '橘紅', lv: 3, z: ['ㄐㄩˊ','ㄏㄨㄥˊ'] },
    { a: '黃', b: '橘', res: '金黃', lv: 3, z: ['ㄐㄧㄣ','ㄏㄨㄤˊ'] },
    { a: '藍', b: '紫', res: '靛藍', lv: 3, z: ['ㄉㄧㄢˋ','ㄌㄢˊ'] },
    { a: '咖啡', b: '黃', res: '棕褐', lv: 3, z: ['ㄗㄨㄥ','ㄏㄜˊ'] },
  ];

  const MIX_LOOKUP = new Map();
  COLOR_MIXES.forEach(m => {
    const k1 = `${m.a}|${m.b}`, k2 = `${m.b}|${m.a}`;
    MIX_LOOKUP.set(k1, m.res);
    MIX_LOOKUP.set(k2, m.res);
  });

  function mixColors(c1, c2) {
    if (c1 === c2) return c1;
    return MIX_LOOKUP.get(`${c1}|${c2}`) || null;
  }

  function orbStyle(name) {
    const hex = COLOR_HEX[name] || '#cbd5e1';
    const lightNames = new Set(['白', '黃', '淺黃', '淺橘', '淺綠', '黃綠', '粉紅', '淺藍', '淺紫', '金黃', '灰']);
    const textCol = lightNames.has(name) ? '#1b2230' : '#ffffff';
    return `background:${hex};color:${textCol}`;
  }

  function princessDressSvg(hex) {
    return `<svg viewBox="0 0 100 100" width="90" height="90" xmlns="http://www.w3.org/2000/svg">
      <!-- 小皇冠裝飾 -->
      <polygon points="36,16 40,6 46,13 50,4 54,13 60,6 64,16" fill="#facc15" stroke="#1b2230" stroke-width="2.5" stroke-linejoin="round"/>
      <!-- 蓬蓬袖子 -->
      <circle cx="32" cy="30" r="10" fill="${hex}" stroke="#1b2230" stroke-width="3"/>
      <circle cx="68" cy="30" r="10" fill="${hex}" stroke="#1b2230" stroke-width="3"/>
      <!-- 上衣 -->
      <path d="M36,24 L64,24 L61,48 L39,48 Z" fill="${hex}" stroke="#1b2230" stroke-width="3" stroke-linejoin="round"/>
      <!-- 大裙擺 -->
      <path d="M39,48 L61,48 L84,90 Q50,96 16,90 Z" fill="${hex}" stroke="#1b2230" stroke-width="3" stroke-linejoin="round"/>
      <!-- 裙襬摺線 -->
      <path d="M44,54 L36,90 M50,54 L50,92 M56,54 L64,90" stroke="#1b2230" stroke-width="2" opacity="0.32" stroke-linecap="round"/>
      <!-- 腰帶 -->
      <rect x="37" y="45" width="26" height="6" rx="3" fill="#1b2230" opacity="0.18"/>
      <line x1="38" y1="48" x2="62" y2="48" stroke="#1b2230" stroke-width="2.5"/>
    </svg>`;
  }

  const BOY_TOYS = [
    {
      label: '球',
      unit: '顆',
      svg: (hex) => `<svg viewBox="0 0 100 100" width="88" height="88" xmlns="http://www.w3.org/2000/svg">
        <circle cx="50" cy="50" r="38" fill="${hex}" stroke="#1b2230" stroke-width="3.5"/>
        <path d="M12,50 Q50,36 88,50" fill="none" stroke="#1b2230" stroke-width="2.8" opacity="0.45"/>
        <path d="M50,12 Q34,50 50,88" fill="none" stroke="#1b2230" stroke-width="2.8" opacity="0.45"/>
        <path d="M50,12 Q66,50 50,88" fill="none" stroke="#1b2230" stroke-width="2.8" opacity="0.45"/>
      </svg>`
    },
    {
      label: '玩具車',
      unit: '台',
      svg: (hex) => `<svg viewBox="0 0 100 100" width="90" height="90" xmlns="http://www.w3.org/2000/svg">
        <path d="M24,52 L32,32 Q36,26 44,26 L62,26 Q69,26 73,32 L80,52 Z" fill="${hex}" stroke="#1b2230" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M32,50 L37,35 L51,35 L51,50 Z" fill="#e2e8f0" stroke="#1b2230" stroke-width="2.2"/>
        <path d="M55,50 L55,35 L68,35 L73,50 Z" fill="#e2e8f0" stroke="#1b2230" stroke-width="2.2"/>
        <rect x="10" y="50" width="80" height="24" rx="8" fill="${hex}" stroke="#1b2230" stroke-width="3.2"/>
        <circle cx="30" cy="74" r="12" fill="#334155" stroke="#1b2230" stroke-width="3"/>
        <circle cx="30" cy="74" r="5" fill="#cbd5e1"/>
        <circle cx="70" cy="74" r="12" fill="#334155" stroke="#1b2230" stroke-width="3"/>
        <circle cx="70" cy="74" r="5" fill="#cbd5e1"/>
      </svg>`
    },
    {
      label: '機器人',
      unit: '隻',
      svg: (hex) => `<svg viewBox="0 0 100 100" width="88" height="88" xmlns="http://www.w3.org/2000/svg">
        <line x1="50" y1="10" x2="50" y2="20" stroke="#1b2230" stroke-width="3.5" stroke-linecap="round"/>
        <circle cx="50" cy="9" r="4.5" fill="#facc15" stroke="#1b2230" stroke-width="2"/>
        <rect x="28" y="20" width="44" height="28" rx="7" fill="${hex}" stroke="#1b2230" stroke-width="3.2"/>
        <circle cx="41" cy="33" r="4.5" fill="#1b2230"/>
        <circle cx="59" cy="33" r="4.5" fill="#1b2230"/>
        <rect x="42" y="41" width="16" height="3.5" rx="1.5" fill="#1b2230"/>
        <rect x="24" y="52" width="52" height="32" rx="6" fill="${hex}" stroke="#1b2230" stroke-width="3.2"/>
        <rect x="10" y="55" width="12" height="22" rx="5" fill="${hex}" stroke="#1b2230" stroke-width="3"/>
        <rect x="78" y="55" width="12" height="22" rx="5" fill="${hex}" stroke="#1b2230" stroke-width="3"/>
        <rect x="33" y="84" width="13" height="11" rx="3" fill="${hex}" stroke="#1b2230" stroke-width="2.8"/>
        <rect x="54" y="84" width="13" height="11" rx="3" fill="${hex}" stroke="#1b2230" stroke-width="2.8"/>
      </svg>`
    },
    {
      label: '小火箭',
      unit: '艘',
      svg: (hex) => `<svg viewBox="0 0 100 100" width="88" height="88" xmlns="http://www.w3.org/2000/svg">
        <polygon points="36,66 18,82 36,80" fill="${hex}" stroke="#1b2230" stroke-width="3" stroke-linejoin="round"/>
        <polygon points="64,66 82,82 64,80" fill="${hex}" stroke="#1b2230" stroke-width="3" stroke-linejoin="round"/>
        <path d="M50,10 Q72,30 68,78 L32,78 Q28,30 50,10 Z" fill="${hex}" stroke="#1b2230" stroke-width="3.2" stroke-linejoin="round"/>
        <circle cx="50" cy="44" r="10" fill="#e2e8f0" stroke="#1b2230" stroke-width="2.8"/>
        <polygon points="40,78 50,94 60,78" fill="#fb923c" stroke="#1b2230" stroke-width="2.5" stroke-linejoin="round"/>
      </svg>`
    }
  ];

  function startColorDrop() {
    const level = App.state.level;
    const isGirl = level === 'g12';
    const maxLv = level === 'k' ? 1 : (level === 'g12' ? 2 : 3);
    const pool = COLOR_MIXES.filter(m => m.lv <= maxLv);
    const allBaseColors = [...new Set(COLOR_MIXES.flatMap(m => [m.a, m.b]))];
    const tierBaseColors = [...new Set(pool.flatMap(m => [m.a, m.b]))];

    const battle = App.createBattle();
    const monster = battle.monster();
    let deck = shuffle(pool);
    let idx = 0, correct = 0, mistakes = 0, ended = false, locked = false;
    const history = [];
    let current = null, selected = [];
    let nextTimer = null;

    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $targetSwatch = el('div', { class: 'color-target-swatch svg-mode' });
    const $targetCap = el('div', { class: 'color-target-cap' }, isGirl ? '公主洋裝' : '玩具顏色');
    const $targetName = el('div', { class: 'color-target-name' });
    const $mixSlots = el('div', { class: 'color-mix-slots' });
    const $grid = el('div', { class: 'color-swatch-grid' });
    const $fb = el('div');

    const $topCard = el('div', { class: 'color-top-card' },
      el('div', { class: 'geom-top-info' },
        el('div', { class: 'color-badge' }, isGirl ? '👗 公主換裝調色任務' : '🧸 玩具＆球調色任務'),
        $targetName,
        $mixSlots
      ),
      el('div', { class: 'color-target-wrap' },
        $targetSwatch,
        $targetCap
      )
    );

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $score.textContent = `🎨 調對 ${correct} / ${battle.bossMaxHp()} 色`;
    }

    function updateMixSlots() {
      $mixSlots.innerHTML = '';
      const s1 = selected[0]
        ? el('span', { class: 'mix-chip', style: orbStyle(selected[0].name) }, selected[0].name)
        : el('span', { class: 'mix-chip empty' }, '第 1 色');
      const s2 = selected[1]
        ? el('span', { class: 'mix-chip', style: orbStyle(selected[1].name) }, selected[1].name)
        : el('span', { class: 'mix-chip empty' }, '第 2 色');
      $mixSlots.append(
        s1,
        el('span', { class: 'mix-op' }, '＋'),
        s2,
        el('span', { class: 'mix-op' }, '＝'),
        el('span', { class: 'mix-chip res', style: orbStyle(current.res) }, current.res)
      );
    }

    function spawnRound() {
      if (ended) return;
      if (idx >= deck.length) deck = deck.concat(shuffle(pool));
      locked = false;
      $fb.innerHTML = '';
      current = deck[idx];
      if (!history.some(h => h.res === current.res && h.a === current.a && h.b === current.b)) {
        history.push(current);
      }
      selected = [];

      const hex = COLOR_HEX[current.res] || '#cbd5e1';
      $targetName.innerHTML = '';
      if (isGirl) {
        $targetSwatch.innerHTML = princessDressSvg(hex);
        $targetCap.textContent = '公主洋裝';
        $targetName.append('公主想穿 ', rubyWord(current.res, current.z), ' 洋裝，幫我調色！');
      } else {
        const toy = BOY_TOYS[idx % BOY_TOYS.length];
        $targetSwatch.innerHTML = toy.svg(hex);
        $targetCap.textContent = toy.label;
        $targetName.append(`想要這${toy.unit}${toy.label}是 `, rubyWord(current.res, current.z), '，幫我調色！');
      }
      updateMixSlots();

      // 湊滿 8 顆不重複色卡（含正解 2 色 + 6 個干擾色；排除目標色避免混淆）
      const used = new Set([current.a, current.b, current.res]);
      const dist = [];
      for (const c of shuffle(tierBaseColors)) {
        if (dist.length >= 6) break;
        if (!used.has(c)) { used.add(c); dist.push(c); }
      }
      for (const c of shuffle(allBaseColors)) {
        if (dist.length >= 6) break;
        if (!used.has(c)) { used.add(c); dist.push(c); }
      }
      const ballNames = shuffle([current.a, current.b, ...dist]);

      $grid.innerHTML = '';
      ballNames.forEach((name) => {
        const hex = COLOR_HEX[name] || '#cbd5e1';
        const node = el('button', { class: 'color-tile' },
          el('span', { class: 'color-tile-chip', style: `background:${hex}` }),
          el('span', { class: 'color-tile-label' }, name)
        );
        const f = { name, el: node };

        node.addEventListener('click', () => {
          if (locked || ended) return;
          const pos = selected.indexOf(f);
          if (pos !== -1) {
            selected.splice(pos, 1);
            node.classList.remove('selected');
            App.sfx('flip');
          } else if (selected.length < 2) {
            selected.push(f);
            node.classList.add('selected');
            App.sfx('flip');
          }
          updateMixSlots();
          if (selected.length === 2) checkMix();
        });

        $grid.appendChild(node);
      });
    }

    function checkMix() {
      locked = true;
      const [c1, c2] = selected;
      const mixed = mixColors(c1.name, c2.name);
      const right = mixed === current.res;

      if (right) {
        correct++;
        selected.forEach(f => f.el.classList.add('snap-win'));
        battle.hitBoss();
        App.confetti(26);
        updateHud();
        $fb.appendChild(el('div', { class: 'feedback good' },
          `🎉 調色成功！${current.a} ＋ ${current.b} ＝ ${current.res}！`));

        if (battle.isBossDead()) {
          ended = true;
          nextTimer = setTimeout(finish, 1000);
        } else {
          idx++;
          nextTimer = setTimeout(spawnRound, 1100);
        }
      } else {
        mistakes++;
        selected.forEach(f => f.el.classList.add('wrong-pop'));
        battle.hitHero();
        updateHud();
        const gotMsg = mixed ? `調出來的是「${mixed}」，不是「${current.res}」` : `這兩色混在一起調不出「${current.res}」喔！`;
        $fb.appendChild(el('div', { class: 'feedback bad' },
          `🔥 ${gotMsg}（被 ${monster.zh} 咬一口 -${battle.bossAtk()} ❤️）`));

        if (battle.isHeroDead()) {
          ended = true;
          nextTimer = setTimeout(finish, 1100);
        } else {
          nextTimer = setTimeout(() => {
            selected.forEach(f => f.el.classList.remove('selected', 'wrong-pop'));
            selected = [];
            locked = false;
            updateMixSlots();
          }, 950);
        }
      }
    }

    function finish() {
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `被 LV.${monster.tier} ${monster.zh} 打敗了！` }
        : { emoji: '🏆', title: `小小調色大師！打倒 LV.${monster.tier} ${monster.zh}！` };

      const answerList = el('div', { class: 'color-review-box' },
        el('div', { class: 'color-review-title' }, `📖 本關全部調色解答（共 ${history.length} 題）`),
        el('div', { class: 'color-review-grid' },
          history.map(m =>
            el('div', { class: 'color-formula-row' },
              el('span', { class: 'mix-chip', style: orbStyle(m.a) }, m.a),
              el('span', null, '＋'),
              el('span', { class: 'mix-chip', style: orbStyle(m.b) }, m.b),
              el('span', null, '＝'),
              el('span', { class: 'mix-chip res', style: orbStyle(m.res) }, m.res)
            )
          )
        )
      );

      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `調對 ${correct} / ${battle.bossMaxHp()} 色（失誤 ${mistakes} 次・剩餘 ${battle.heroHp()} ❤️）`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        extra: answerList,
        retry: startColorDrop
      });
    }

    updateHud();
    App.setScreen([
      el('div', { class: 'hud' }, $progress, $score),
      battle.el,
      $topCard,
      $grid,
      $fb
    ], { title: `${App.levelTitle()}｜調色盤挑戰` });

    spawnRound();
    App.onCleanup(() => clearTimeout(nextTimer));
  }


  /* ==================== 3. 圖形邏輯推演 ==================== */
  // 題庫以程式依規律參數自動生成（序列／九宮格／找不一樣），每級 30 題以上變化；
  // 透過 App.smartShuffle 記住已出題目 id，跨回合不重複。答對後顯示規律解說。
  function logicOptions(answer, candidates, count) {
    const opts = [answer];
    for (const c of candidates) {
      if (opts.length >= count) break;
      if (!opts.includes(c)) opts.push(c);
    }
    return opts;
  }
  function logicItem(q, cells, answer, options, why, extra) {
    const item = Object.assign({ q, cells, answer, options, why }, extra || {});
    item.id = (item.matrix ? 'M:' + item.matrix.join(',') : 'S:' + cells.join(',')) + '=>' + answer;
    return item;
  }

  function buildLogicBank(level) {
    const items = [];
    const seen = new Set();
    const add = (item) => {
      if (!item || seen.has(item.id)) return;
      if (!item.options.includes(item.answer)) return;
      if (new Set(item.options).size !== item.options.length) return;
      seen.add(item.id);
      items.push(item);
    };
    const rep = (s, n) => s.repeat(n);

    if (level === 'k') {
      const colors = ['🔴', '🔵', '🟢', '🟡', '🟣'];
      // ABAB 輪流
      colors.forEach((a, i) => colors.forEach((b, j) => {
        if (i === j) return;
        const third = colors.find(c => c !== a && c !== b);
        add(logicItem('下一個是什麼？', [a, b, a, b, a], b,
          logicOptions(b, [a, third], 3), '兩個顏色輪流出現，所以下一個換另一個顏色。'));
      }));
      // AAB 重複
      const shapes = ['⭐', '🌙', '☀️', '❤️'];
      shapes.forEach((a, i) => shapes.forEach((b, j) => {
        if (i === j) return;
        const third = shapes.find(c => c !== a && c !== b);
        add(logicItem('下一個是什麼？', [a, a, b, a, a], b,
          logicOptions(b, [a, third], 3), '兩個一樣的、再換一個，三個一組一直重複。'));
      }));
      // ABC 動物輪流
      [['🐶', '🐱', '🐰'], ['🦁', '🐸', '🐷'], ['🐵', '🦊', '🐼'], ['🐢', '🐙', '🦋']].forEach(set => {
        for (let s = 0; s < 3; s++) {
          const seq = [0, 1, 2, 3, 4].map(t => set[(s + t) % 3]);
          add(logicItem('下一個是什麼？', seq, set[(s + 5) % 3],
            logicOptions(set[(s + 5) % 3], set, 3), '三隻動物排隊輪流出現，照順序接下去。'));
        }
      });
      // 數量每次 +1
      ['🍎', '🍓', '🍪', '⚽', '🌸', '🚗'].forEach(e => {
        [1, 2].forEach(start => {
          const cells = [0, 1, 2, 3].map(t => rep(e, start + t));
          add(logicItem('下一個是什麼？', cells, rep(e, start + 4),
            logicOptions(rep(e, start + 4), [rep(e, start + 3), rep(e, start + 5)], 3),
            `每次多 1 個：${start}、${start + 1}、${start + 2}、${start + 3}，下一個是 ${start + 4} 個。`));
        });
      });
      // 找不一樣
      [['🍓', '🍇'], ['🍎', '🍌'], ['🐶', '🐱'], ['⭐', '🌙'], ['🚗', '✈️'], ['🍕', '🍔']].forEach(([main, odd], i) => {
        const pos = i % 5;
        const cells = [main, main, main, main, main];
        cells[pos] = odd;
        add(logicItem('哪一個不一樣？', cells, odd,
          logicOptions(odd, [main, '🎈'], 3), '其他四個都一樣，只有它不一樣。', { odd: true }));
      });
      // 箭頭旋轉（順／逆時鐘）
      const arrows = ['⬆️', '➡️', '⬇️', '⬅️'];
      [1, -1].forEach(dir => {
        for (let s = 0; s < 4; s++) {
          const seq = [0, 1, 2, 3, 4].map(t => arrows[((s + dir * t) % 4 + 4) % 4]);
          const ans = arrows[((s + dir * 5) % 4 + 4) % 4];
          add(logicItem('下一個是什麼？', seq, ans,
            logicOptions(ans, arrows, 3),
            dir === 1 ? '箭頭順時鐘轉：上、右、下、左，照順序接下去。' : '箭頭逆時鐘轉：上、左、下、右，照順序接下去。'));
        }
      });
      return items;
    }

    if (level === 'g12') {
      // 數量每次 +1（較長序列）
      ['🔺', '⭐', '🍎', '🟦', '❤️'].forEach(e => {
        [1, 2, 3].forEach(start => {
          const cells = [0, 1, 2, 3, 4].map(t => rep(e, start + t));
          add(logicItem('下一個是什麼？', cells, rep(e, start + 5),
            logicOptions(rep(e, start + 5), [rep(e, start + 4), rep(e, start + 6), rep(e, start + 3)], 4),
            `每次多 1 個，下一個是 ${start + 5} 個。`));
        });
      });
      // 彩虹順序
      const rainbow = ['🟥', '🟧', '🟨', '🟩', '🟦', '🟪'];
      [0, 1].forEach(s => {
        add(logicItem('下一個是什麼？', rainbow.slice(s, s + 5), rainbow[s + 5],
          logicOptions(rainbow[s + 5], rainbow, 4), '照彩虹顏色順序：紅、橙、黃、綠、藍、紫。'));
      });
      add(logicItem('下一個是什麼？', rainbow.slice().reverse().slice(0, 5), '🟥',
        logicOptions('🟥', rainbow, 4), '彩虹顏色倒過來排：紫、藍、綠、黃、橙，下一個是紅。'));
      // 數字差距越來越大
      for (let start = 1; start <= 5; start++) {
        for (let d = 1; d <= 3; d++) {
          const seq = [start];
          for (let t = 0; t < 4; t++) seq.push(seq[t] + d + t);
          const ans = seq[4] + d + 4;
          add(logicItem('下一個是什麼？', seq.map(String), String(ans),
            logicOptions(String(ans), [String(ans - 1), String(ans + 1), String(ans - 2)], 4),
            `每次多的數字也變大：+${d}、+${d + 1}、+${d + 2}、+${d + 3}，下一個 +${d + 4}。`));
        }
      }
      // 月相變化
      const moons = ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'];
      [0, 1, 2, 3].forEach(s => {
        add(logicItem('下一個是什麼？', moons.slice(s, s + 4), moons[s + 4],
          logicOptions(moons[s + 4], moons, 4), '月亮照順序慢慢變圓、再慢慢變缺，照順序接下去。'));
      });
      // 九宮格：每排每列三色各一
      const cols = ['🔴', '🔵', '🟢', '🟡', '🟣'];
      let matrixCount = 0;
      cols.forEach((a, i) => cols.forEach((b, j) => cols.forEach((c, k) => {
        if (i === j || j === k || i === k || matrixCount >= 20) return;
        matrixCount++;
        add(logicItem('右下角應該是什麼？', null, b,
          logicOptions(b, [a, c, cols.find(x => x !== a && x !== b && x !== c)], 4),
          '每一排、每一列都有三種顏色各一個，右下角缺的是這個顏色。',
          { matrix: [a, b, c, b, c, a, c, a] }));
      })));
      // 英文字母跳格
      const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      [2, 3].forEach(step => {
        for (let s = 0; s + step * 5 < 26; s++) {
          const seq = [0, 1, 2, 3, 4].map(t => letters[s + step * t]);
          const ans = letters[s + step * 5];
          add(logicItem('下一個是什麼？', seq, ans,
            logicOptions(ans, [letters[s + step * 5 - 1], letters[s + step * 5 + 1], letters[s + step * 5 - step]], 4),
            `英文字母每次跳 ${step} 格，照順序接下去。`));
        }
      });
      // 固定加法／乘法數列
      [3, 4, 5].forEach(step => {
        for (let start = 2; start <= 9; start++) {
          const seq = [0, 1, 2, 3, 4].map(t => start + step * t);
          const ans = start + step * 5;
          add(logicItem('下一個是什麼？', seq.map(String), String(ans),
            logicOptions(String(ans), [String(ans - step), String(ans + 1), String(ans - 1)], 4),
            `每次都加 ${step}，照順序接下去。`));
        }
      });
      [[2, 1], [2, 2], [2, 3], [3, 1], [3, 2]].forEach(([mul, start]) => {
        const seq = [0, 1, 2, 3].map(t => start * Math.pow(mul, t));
        const ans = start * Math.pow(mul, 4);
        add(logicItem('下一個是什麼？', seq.map(String), String(ans),
          logicOptions(String(ans), [String(ans / mul), String(ans + mul), String(ans - mul)], 4),
          `每次都乘以 ${mul}，照順序接下去。`));
      });
      return items;
    }

    // g3 Vic 小三
    for (let start = 2; start <= 6; start++) {
      for (let d = 2; d <= 5; d++) {
        const seq = [start];
        for (let t = 0; t < 4; t++) seq.push(seq[t] + d + 2 * t);
        const ans = seq[4] + d + 8;
        add(logicItem('下一個是什麼？', seq.map(String), String(ans),
          logicOptions(String(ans), [String(ans - 2), String(ans + 2), String(ans - d - 6)], 4),
          `差距每次多 2：+${d}、+${d + 2}、+${d + 4}、+${d + 6}，下一個 +${d + 8}。`));
      }
    }
    // 九宮格棋盤格
    [['⬛', '⬜'], ['🟥', '🟦'], ['🟩', '🟨'], ['🟪', '⬜']].forEach(([a, b]) => {
      add(logicItem('右下角應該是什麼？', null, a,
        logicOptions(a, [b, '🔴', '⭐'], 4),
        '兩種顏色像棋盤格一樣交錯，右下角和左上角相同。',
        { matrix: [a, b, a, b, a, b, a, b] }));
      add(logicItem('右下角應該是什麼？', null, b,
        logicOptions(b, [a, '🔴', '⭐'], 4),
        '兩種顏色像棋盤格一樣交錯，右下角和左上角相同。',
        { matrix: [b, a, b, a, b, a, b, a] }));
    });
    // 顏色一格一格往後換
    const shiftCols = ['🔴', '🔵', '🟢', '🟡', '🟣', '🟠'];
    for (let s = 0; s < 6; s++) {
      const pair = t => shiftCols[(s + Math.floor(t / 2)) % 6] + shiftCols[(s + Math.ceil(t / 2)) % 6];
      const seq = [0, 1, 2, 3, 4].map(pair);
      add(logicItem('下一個是什麼？', seq, pair(5),
        logicOptions(pair(5), [pair(6), pair(4), shiftCols[s] + shiftCols[(s + 2) % 6]], 4),
        '顏色一格一格往後換：先換右邊、再換左邊，照順序接下去。'));
    }
    // 費氏數列變體
    [[1, 1], [1, 2], [2, 3], [3, 5], [2, 2], [1, 3]].forEach(([a, b]) => {
      const seq = [a, b];
      while (seq.length < 6) seq.push(seq[seq.length - 1] + seq[seq.length - 2]);
      const ans = seq[5] + seq[4];
      add(logicItem('下一個是什麼？', seq.map(String), String(ans),
        logicOptions(String(ans), [String(ans - seq[4]), String(ans + 2), String(ans - 2)], 4),
        `每個數字 = 前兩個相加：${seq[4]} + ${seq[5]} = ${ans}。`));
    });
    // 九宮格數量：往右 +1、往下 +1
    ['⭐', '🍎', '🔺'].forEach(e => {
      [0, 1, 2].forEach(base => {
        const cell = (r, c) => rep(e, base + r + c + 1);
        add(logicItem('右下角應該是什麼？', null, cell(2, 2),
          logicOptions(cell(2, 2), [cell(2, 1), rep(e, base + 6), cell(1, 1)], 4),
          '數量往右多 1、往下也多 1，右下角是最多的。',
          { matrix: [cell(0, 0), cell(0, 1), cell(0, 2), cell(1, 0), cell(1, 1), cell(1, 2), cell(2, 0), cell(2, 1)] }));
      });
    });
    // 時鐘推演
    const clocks = ['🕛', '🕐', '🕑', '🕒', '🕓', '🕔', '🕕', '🕖', '🕗', '🕘', '🕙', '🕚'];
    add(logicItem('下一個是什麼？', ['🕐', '🕑', '🕓', '🕗'], '🕓',
      logicOptions('🕓', ['🕙', '🕛', '🕕'], 4),
      '時間每次乘以 2：1 點、2 點、4 點、8 點，下一個 16 點 = 下午 4 點。'));
    [2, 3].forEach(step => {
      for (let s = 0; s < 6; s++) {
        const seq = [0, 1, 2, 3].map(t => clocks[(s + step * t) % 12]);
        const ans = clocks[(s + step * 4) % 12];
        add(logicItem('下一個是什麼？', seq, ans,
          logicOptions(ans, clocks, 4), `時鐘每次往後跳 ${step} 小時，照順序接下去。`));
      }
    });
    // 質數／平方數
    const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29];
    [0, 1, 2, 3].forEach(s => {
      add(logicItem('下一個是什麼？', primes.slice(s, s + 5).map(String), String(primes[s + 5]),
        logicOptions(String(primes[s + 5]), [String(primes[s + 5] - 2), String(primes[s + 5] + 2), String(primes[s + 5] + 4)], 4),
        '這些是質數（只能被 1 和自己整除的數），照順序接下去。'));
    });
    [1, 2, 3].forEach(s => {
      const seq = [0, 1, 2, 3, 4].map(t => (s + t) * (s + t));
      const ans = (s + 5) * (s + 5);
      add(logicItem('下一個是什麼？', seq.map(String), String(ans),
        logicOptions(String(ans), [String(ans - (2 * s + 9)), String(ans + 2), String(ans - 2)], 4),
        `這些是平方數：${s}×${s}、${s + 1}×${s + 1}、…，下一個是 ${s + 5}×${s + 5}。`));
    });
    // 交替運算 +a −b
    [[5, 2], [6, 3], [4, 1], [7, 3], [8, 4]].forEach(([a, b]) => {
      [3, 10].forEach(start => {
        const seq = [start];
        for (let t = 0; t < 5; t++) seq.push(seq[t] + (t % 2 === 0 ? a : -b));
        const ans = seq[5] - b;
        add(logicItem('下一個是什麼？', seq.map(String), String(ans),
          logicOptions(String(ans), [String(seq[5] + a), String(ans + b), String(ans - 1)], 4),
          `交替 +${a}、−${b}，照順序接下去。`));
      });
    });
    // 九宮格形狀拉丁方
    const shapeSets = [['🔺', '🟦', '🟢'], ['⭐', '❤️', '🌙'], ['🍎', '🍌', '🍇']];
    shapeSets.forEach(([a, b, c]) => {
      add(logicItem('右下角應該是什麼？', null, b,
        logicOptions(b, [a, c, '🎈'], 4),
        '每一排、每一列都有三種圖形各一個，右下角缺的是這個圖形。',
        { matrix: [a, b, c, b, c, a, c, a] }));
    });
    return items;
  }

  function startLogicPuzzle() {
    const level = App.state.level;
    const battle = App.createBattle({ capBossHp: 10 });
    const monster = battle.monster();
    const bank = buildLogicBank(level);
    const queue = App.smartShuffle('logicPuzzle_' + level, bank, x => x.id);
    let idx = 0, correct = 0, mistakes = 0, ended = false, locked = false;
    let nextTimer = null;
    const history = [];

    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $body = el('div');

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $score.textContent = `🧠 推對 ${correct} / ${battle.bossMaxHp()} 題`;
    }

    function cellNode(text, cls) {
      const long = [...text].length > 2;
      return el('div', { class: 'logic-cell' + (long ? ' is-long' : '') + (cls ? ' ' + cls : '') }, text);
    }

    function show() {
      clearTimeout(nextTimer);
      if (battle.isHeroDead() || battle.isBossDead()) return finish();
      locked = false;
      updateHud();
      $body.innerHTML = '';

      const item = queue[idx % queue.length];
      let hist = history.find(h => h.id === item.id);
      if (!hist) {
        hist = {
          id: item.id,
          q: item.matrix ? item.matrix.join(' ') + ' ？' : item.cells.join(' → ') + (item.odd ? '' : ' → ？'),
          ans: item.answer, tip: item.why, wrong: false
        };
        history.push(hist);
      }

      const $stage = el('div', { class: item.matrix ? 'logic-grid3' : 'logic-seq' });
      if (item.matrix) {
        item.matrix.forEach(c => $stage.appendChild(cellNode(c)));
        $stage.appendChild(cellNode('？', 'is-qm'));
      } else if (item.odd) {
        item.cells.forEach(c => $stage.appendChild(cellNode(c)));
      } else {
        item.cells.forEach((c, i) => {
          if (i > 0) $stage.appendChild(el('span', { class: 'logic-arrow' }, '›'));
          $stage.appendChild(cellNode(c));
        });
        $stage.appendChild(el('span', { class: 'logic-arrow' }, '›'));
        $stage.appendChild(cellNode('？', 'is-qm'));
      }

      const $card = el('div', { class: 'question-card logic-card' },
        el('div', { class: 'prompt' }, `🧠 ${item.q}`),
        $stage
      );
      if (level === 'k' && App.speakBtn) {
        const $speak = App.speakBtn(() => item.q);
        if ($speak) $card.appendChild($speak);
      }

      const $fb = el('div');
      const $opts = el('div', { class: 'options logic-opts' + (item.options.length === 3 ? ' cols-3' : '') });
      shuffle(item.options).forEach(opt => {
        const btn = el('button', {
          class: 'opt logic-opt' + ([...opt].length > 2 ? ' is-long' : ''),
          'data-lens-wrong': opt !== item.answer ? '1' : '0'
        }, opt);
        btn.addEventListener('click', () => {
          if (locked || ended || btn.disabled) return;
          if (opt === item.answer) {
            locked = true;
            correct++;
            btn.classList.add('correct');
            $opts.querySelectorAll('button').forEach(b => (b.disabled = true));
            const qm = $stage.querySelector('.is-qm');
            if (qm) { qm.textContent = item.answer; qm.classList.remove('is-qm'); qm.classList.add('is-filled'); }
            battle.hitBoss();
            App.confetti(26);
            updateHud();
            $fb.innerHTML = '';
            $fb.appendChild(el('div', { class: 'feedback good' },
              el('div', null, '🎉 推對了！'),
              el('span', { class: 'meaning' }, `💡 ${item.why}`)
            ));
            const isDone = battle.isHeroDead() || battle.isBossDead();
            nextTimer = setTimeout(() => {
              if (isDone) return finish();
              idx++;
              show();
            }, 1900);
          } else {
            mistakes++;
            hist.wrong = true;
            btn.classList.add('wrong');
            btn.disabled = true;
            battle.hitHero();
            updateHud();
            $fb.innerHTML = '';
            $fb.appendChild(el('div', { class: 'feedback bad' },
              `😅 不是這個喔，再看一次規律！被 ${monster.zh} 咬一口 (-${battle.bossAtk()} ❤️)`));
            if (battle.isHeroDead()) {
              locked = true;
              nextTimer = setTimeout(finish, 1100);
            }
          }
        });
        $opts.appendChild(btn);
      });

      $body.append($card, $opts, $fb);
      if (level === 'k' && App.speak) App.speak(item.q);
    }

    function finish() {
      ended = true;
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `被 LV.${monster.tier} ${monster.zh} 打敗了！` }
        : { emoji: '🏆', title: `邏輯小偵探！打倒 LV.${monster.tier} ${monster.zh}！` };
      const { extra, modal } = App.buildQuizReview(history, '🧠 圖形邏輯推演解析');
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `推對 ${correct} / ${battle.bossMaxHp()} 題（失誤 ${mistakes} 次・剩餘 ${battle.heroHp()} ❤️）`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: startLogicPuzzle, extra, modal
      });
    }

    updateHud();
    App.setScreen([
      el('div', { class: 'hud' }, $progress, $score),
      battle.el,
      $body
    ], { title: `${App.levelTitle()}｜圖形邏輯推演` });

    show();
    App.onCleanup(() => clearTimeout(nextTimer));
  }


  /* ==================== 4. 數獨 ==================== */
  // Ollie 4×4／5×5、珊珊 5×5／6×6、Vic 7×7／8×8，每局隨機選尺寸。
  // 4×4 用 2×2 宮、6×6 用 2×3 宮、8×8 用 2×4 宮（標準數獨）；
  // 5×5、7×7 無整齊宮格，用拉丁方規則（每列／每行不重複）。
  // 題目以種子隨機生成完整解後挖空，逐格驗證唯一解；種子經 smartShuffle 防重複。
  const SUDOKU_CONFIG = {
    k:   { sizes: [4, 5], holes: { 4: 6,  5: 8  } },
    g12: { sizes: [5, 6], holes: { 5: 10, 6: 14 } },
    g3:  { sizes: [7, 8], holes: { 7: 20, 8: 26 } }
  };
  const SUDOKU_BOX = { 4: [2, 2], 6: [2, 3], 8: [2, 4] }; // [宮高, 宮寬]；5、7 無宮
  const SUDOKU_ICONS = ['🍎', '🍌', '🍇', '🍊', '🍓', '🍑', '🍍', '🥝'];

  function sudokuRng(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function sudokuShuffle(arr, rng) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  // 候選遮罩：bit v（1..n）可用為 1
  function sudokuCandidates(grid, n, box, r, c) {
    let used = 0;
    for (let i = 0; i < n; i++) {
      if (grid[r][i]) used |= (1 << grid[r][i]);
      if (grid[i][c]) used |= (1 << grid[i][c]);
    }
    if (box) {
      const br = Math.floor(r / box[0]) * box[0];
      const bc = Math.floor(c / box[1]) * box[1];
      for (let i = br; i < br + box[0]; i++)
        for (let j = bc; j < bc + box[1]; j++)
          if (grid[i][j]) used |= (1 << grid[i][j]);
    }
    return ((1 << (n + 1)) - 2) & ~used;
  }
  function sudokuPickCell(grid, n, box) {
    let best = null, bestMask = 0, bestCount = Infinity;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (grid[r][c]) continue;
      const mask = sudokuCandidates(grid, n, box, r, c);
      let cnt = 0, m = mask;
      while (m) { cnt += m & 1; m >>= 1; }
      if (cnt === 0) return { r, c, mask: 0 };
      if (cnt < bestCount) { bestCount = cnt; best = { r, c }; bestMask = mask; if (cnt === 1) return { r, c, mask }; }
    }
    return best ? { r: best.r, c: best.c, mask: bestMask } : null;
  }
  // 數解的個數（上限 cap，預設 2：只分 0／1／多解）
  function sudokuCountSolutions(grid, n, cap) {
    const box = SUDOKU_BOX[n] || null;
    const g = grid.map(row => row.slice());
    let count = 0;
    (function dfs() {
      if (count >= cap) return;
      const cell = sudokuPickCell(g, n, box);
      if (!cell) { count++; return; }
      if (!cell.mask) return;
      for (let v = 1; v <= n; v++) {
        if (!(cell.mask & (1 << v))) continue;
        g[cell.r][cell.c] = v;
        dfs();
        g[cell.r][cell.c] = 0;
        if (count >= cap) return;
      }
    })();
    return count;
  }
  function sudokuFullGrid(n, rng) {
    const box = SUDOKU_BOX[n] || null;
    const g = Array.from({ length: n }, () => Array(n).fill(0));
    (function dfs() {
      const cell = sudokuPickCell(g, n, box);
      if (!cell) return true;
      if (!cell.mask) return false;
      const vals = sudokuShuffle(
        Array.from({ length: n }, (_, i) => i + 1).filter(v => cell.mask & (1 << v)), rng);
      for (const v of vals) {
        g[cell.r][cell.c] = v;
        if (dfs()) return true;
        g[cell.r][cell.c] = 0;
      }
      return false;
    })();
    return g;
  }
  // 生成一盤：{ n, puzzle（0=空格）, solution, holes }
  function generateSudoku(level, seed) {
    const cfg = SUDOKU_CONFIG[level] || SUDOKU_CONFIG.g12;
    const rng = sudokuRng(seed * 2654435761 + level.length * 97 + cfg.sizes[0]);
    const n = cfg.sizes[Math.floor(rng() * cfg.sizes.length)];
    const targetHoles = cfg.holes[n];
    let best = null;
    for (let attempt = 0; attempt < 16; attempt++) {
      const solution = sudokuFullGrid(n, rng);
      const puzzle = solution.map(row => row.slice());
      const order = sudokuShuffle(
        Array.from({ length: n * n }, (_, i) => i), rng);
      let holes = 0;
      for (const idx of order) {
        if (holes >= targetHoles) break;
        const r = Math.floor(idx / n), c = idx % n;
        const keep = puzzle[r][c];
        puzzle[r][c] = 0;
        if (sudokuCountSolutions(puzzle, n, 2) === 1) holes++;
        else puzzle[r][c] = keep;
      }
      if (!best || holes > best.holes) best = { n, puzzle, solution, holes };
      if (holes >= targetHoles) break;
    }
    return best;
  }

  function startSudoku() {
    const level = App.state.level;
    // 種子池經 smartShuffle 排序，跨回合不重複同一盤
    const seeds = Array.from({ length: 80 }, (_, i) => i + 1);
    const seed = App.smartShuffle('sudoku_' + level, seeds, x => String(x))[0];
    const game = generateSudoku(level, seed);
    const n = game.n;
    const box = SUDOKU_BOX[n] || null;
    const totalHoles = game.holes;
    const battle = App.createBattle({ bossMaxHp: totalHoles });
    const monster = battle.monster();

    const grid = game.puzzle.map(row => row.slice());
    const given = game.puzzle.map(row => row.map(v => v !== 0));
    let filled = 0, mistakes = 0, ended = false, selected = null;
    let finishTimer = null, hintTimer = null;

    const ruleText = box
      ? `每一排、每一行、每個粗框小宮格裡，${level === 'k' ? '圖案' : '數字'}都不能重複！`
      : `每一排、每一行裡，${level === 'k' ? '圖案' : '數字'}都不能重複！`;

    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $fb = el('div');
    const $board = el('div', { class: `sudoku-board size-${n}` });
    $board.style.setProperty('--n', n);
    const cellEls = [];
    const keyEls = {};

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $score.textContent = `🔢 填對 ${filled} / ${totalHoles} 格`;
    }

    function cellContent(v) {
      if (!v) return '';
      if (level === 'k') {
        return `<span class="sudoku-icon">${SUDOKU_ICONS[v - 1]}</span><span class="sudoku-num">${v}</span>`;
      }
      return String(v);
    }

    function refreshHighlights() {
      const selVal = selected ? grid[selected.r][selected.c] : 0;
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        const node = cellEls[r][c];
        node.classList.toggle('is-selected', !!selected && selected.r === r && selected.c === c);
        const peer = !!selected && (selected.r === r || selected.c === c ||
          (box && Math.floor(selected.r / box[0]) === Math.floor(r / box[0]) &&
                  Math.floor(selected.c / box[1]) === Math.floor(c / box[1])));
        node.classList.toggle('is-peer', peer && !(selected.r === r && selected.c === c));
        node.classList.toggle('is-same', !!selVal && grid[r][c] === selVal &&
          !(selected.r === r && selected.c === c));
      }
      // 鍵盤：某符號已全部填完就停用並打勾
      for (let v = 1; v <= n; v++) {
        let cnt = 0;
        for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (grid[r][c] === v) cnt++;
        const btn = keyEls[v];
        btn.disabled = cnt >= n;
        btn.classList.toggle('is-done', cnt >= n);
        btn.querySelector('.sudoku-key-left').textContent = cnt >= n ? '✓' : `剩 ${n - cnt}`;
      }
    }

    function selectCell(r, c) {
      if (ended) return;
      selected = { r, c };
      App.sfx('flip');
      refreshHighlights();
    }

    function finish() {
      if (ended) return;
      ended = true;
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `被 LV.${monster.tier} ${monster.zh} 打敗了！` }
        : { emoji: '🏆', title: `數獨大師！完成 ${n}×${n}，打倒 LV.${monster.tier} ${monster.zh}！` };
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `${n}×${n} 數獨填對 ${filled} / ${totalHoles} 格（失誤 ${mistakes} 次・剩餘 ${battle.heroHp()} ❤️）`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: startSudoku
      });
    }

    function tryFill(v) {
      if (ended || !selected) return;
      const { r, c } = selected;
      if (grid[r][c]) return; // 給定／已填對的格子不可改
      if (v === game.solution[r][c]) {
        grid[r][c] = v;
        filled++;
        const node = cellEls[r][c];
        node.innerHTML = cellContent(v);
        node.classList.add('is-filled');
        battle.hitBoss();
        App.confetti(14);
        updateHud();
        $fb.innerHTML = '';
        if (filled >= totalHoles) {
          $fb.appendChild(el('div', { class: 'feedback good' }, '🎉 整盤完成，太厲害了！'));
          finishTimer = setTimeout(finish, 1000);
        } else {
          // 自動跳到下一個空格，減少點擊
          outer: for (let i = 1; i <= n * n; i++) {
            const idx = (r * n + c + i) % (n * n);
            const nr = Math.floor(idx / n), nc = idx % n;
            if (!grid[nr][nc]) { selected = { r: nr, c: nc }; break outer; }
          }
        }
        refreshHighlights();
      } else {
        mistakes++;
        const node = cellEls[r][c];
        node.classList.remove('is-wrong');
        void node.offsetWidth;
        node.classList.add('is-wrong');
        battle.hitHero();
        updateHud();
        $fb.innerHTML = '';
        $fb.appendChild(el('div', { class: 'feedback bad' },
          `😅 這格不是${level === 'k' ? '這個圖案' : '這個數字'}喔，檢查同一排／同一行${box ? '／同一宮' : ''}！被 ${monster.zh} 咬一口 (-${battle.bossAtk()} ❤️)`));
        if (battle.isHeroDead()) finishTimer = setTimeout(finish, 1100);
      }
    }

    // 放大鏡道具：提示目前選中空格（或第一個空格）的正確符號（閃爍鍵盤鈕，不直接填）
    if (battle.setOptionHintFn) {
      battle.setOptionHintFn(() => {
        if (ended) return false;
        let target = (selected && !grid[selected.r][selected.c]) ? selected : null;
        if (!target) {
          outer: for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
            if (!grid[r][c]) { target = { r, c }; break outer; }
          }
        }
        if (!target) return false;
        selected = target;
        refreshHighlights();
        const btn = keyEls[game.solution[target.r][target.c]];
        btn.classList.add('is-hint');
        clearTimeout(hintTimer);
        hintTimer = setTimeout(() => btn.classList.remove('is-hint'), 2600);
        return true;
      });
    }

    for (let r = 0; r < n; r++) {
      cellEls.push([]);
      for (let c = 0; c < n; c++) {
        const cls = ['sudoku-cell'];
        if (given[r][c]) cls.push('is-given');
        if (box && c % box[1] === box[1] - 1 && c !== n - 1) cls.push('box-right');
        if (box && r % box[0] === box[0] - 1 && r !== n - 1) cls.push('box-bottom');
        const node = el('button', { class: cls.join(' '), html: cellContent(grid[r][c]) });
        node.addEventListener('click', () => selectCell(r, c));
        cellEls[r].push(node);
        $board.appendChild(node);
      }
    }

    const $keypad = el('div', { class: 'sudoku-keypad' });
    for (let v = 1; v <= n; v++) {
      const btn = el('button', { class: 'sudoku-key' },
        el('span', { class: 'sudoku-key-main', html: cellContent(v) }),
        el('span', { class: 'sudoku-key-left' }, '')
      );
      btn.addEventListener('click', () => tryFill(v));
      keyEls[v] = btn;
      $keypad.appendChild(btn);
    }

    const $card = el('div', { class: 'question-card sudoku-card' },
      el('div', { class: 'prompt' }, `🔢 ${n}×${n} 數獨：點空格，再選${level === 'k' ? '圖案' : '數字'}填進去！`),
      el('div', { class: 'sudoku-rule' }, ruleText),
      $board,
      $keypad
    );
    if (level === 'k' && App.speakBtn) {
      const $speak = App.speakBtn(() => ruleText);
      if ($speak) $card.appendChild($speak);
    }

    updateHud();
    App.setScreen([
      el('div', { class: 'hud' }, $progress, $score),
      battle.el,
      $card,
      $fb
    ], { title: `${App.levelTitle()}｜數獨` });

    // 預選第一個空格
    outer: for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (!grid[r][c]) { selected = { r, c }; break outer; }
    }
    refreshHighlights();
    if (level === 'k' && App.speak) App.speak(ruleText);
    App.onCleanup(() => { clearTimeout(finishTimer); clearTimeout(hintTimer); });
  }

  App.games.geomDrop = { start: startGeomDrop };
  App.games.colorDrop = { start: startColorDrop };
  App.games.logicPuzzle = { start: startLogicPuzzle, buildBank: buildLogicBank };
  App.games.sudoku = { start: startSudoku, generate: generateSudoku, countSolutions: sudokuCountSolutions, config: SUDOKU_CONFIG };
})();
