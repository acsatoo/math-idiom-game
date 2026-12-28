/* 🧠 腦力激盪：幾何拼圖掉落挑戰、調色盤掉落挑戰、圖形邏輯推演、數獨、七巧板、節奏大師 */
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
      return `<rect x="${(x+1.6).toFixed(1)}" y="${(y+2.2).toFixed(1)}" width="${cell.toFixed(1)}" height="${cell.toFixed(1)}" rx="3.5" fill="rgba(0,0,0,0.35)"/>` + `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cell.toFixed(1)}" height="${cell.toFixed(1)}" rx="3.5" fill="${color}" stroke="${strokeColor}" stroke-width="2.2"/>` +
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
    '靛藍': '#3949ab', '棕褐': '#a1887f',
    // 新增色（與下方 COLOR_MIXES 配方同步）
    '淺灰': '#cfd8dc', '深灰': '#546e7a', '淺粉紅': '#f8bbd0', '淺咖啡': '#bcaaa4',
    '深咖啡': '#4e342e', '深橘': '#d84315', '淺青綠': '#80cbc4', '淺黃綠': '#c5e1a5',
    '紫紅': '#ad1457', '珊瑚色': '#ff8a65', '湖水藍': '#00acc1', '天藍': '#29b6f6',
    '橄欖綠': '#827717', '豆沙紅': '#b76e79', '灰藍': '#78909c', '灰綠': '#7d9b76',
    '灰紫': '#a188b5', '灰橘': '#c98f5f', '芥末黃': '#bfa05a', '蘭花紫': '#ba68c8',
    '翡翠綠': '#009b77', '草地綠': '#7cb342', '萊姆綠': '#cddc39', '珊瑚紅': '#ff5252',
    '玫瑰粉': '#ec407a', '酒紅': '#9b1b30', '藏青': '#1a237e', '午夜藍': '#0d1b3e',
    '焦糖色': '#c68642', '紅棕色': '#a0522d', '磚紅': '#b23a48', '牛仔藍': '#5b7db1',
    '寶寶藍': '#a7d8f0', '淺湖藍': '#80deea', '深桃紅': '#880e4f', '深青綠': '#004d40',
    '灰棕色': '#8d7b68', '橄欖灰': '#7d7a52', '淺靛藍': '#7986cb', '淺金黃': '#ffd54f',
    '古銅金': '#a67c00', '深橘紅': '#bf360c', '鼠尾草綠': '#9caf88', '丁香紫': '#b39ddb',
    '墨綠': '#0b3d2e', '梅紫': '#6a1b4d', '藍紫色': '#5e35b1', '孔雀藍': '#005f73'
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
    // level 1 新增：加白變淺、加黑變深的入門規律＋簡單中間色（Ollie 累計 28 題）
    { a: '灰', b: '白', res: '淺灰',   lv: 1, z: ['ㄑㄧㄢˇ','ㄏㄨㄟ'] },
    { a: '灰', b: '黑', res: '深灰',   lv: 1, z: ['ㄕㄣ','ㄏㄨㄟ'] },
    { a: '粉紅', b: '白', res: '淺粉紅', lv: 1, z: ['ㄑㄧㄢˇ','ㄈㄣˇ','ㄏㄨㄥˊ'] },
    { a: '咖啡', b: '白', res: '淺咖啡', lv: 1, z: ['ㄑㄧㄢˇ','ㄎㄚ','ㄈㄟ'] },
    { a: '咖啡', b: '黑', res: '深咖啡', lv: 1, z: ['ㄕㄣ','ㄎㄚ','ㄈㄟ'] },
    { a: '橘', b: '黑', res: '深橘',   lv: 1, z: ['ㄕㄣ','ㄐㄩˊ'] },
    { a: '青綠', b: '白', res: '淺青綠', lv: 1, z: ['ㄑㄧㄢˇ','ㄑㄧㄥ','ㄌㄩˋ'] },
    { a: '黃綠', b: '白', res: '淺黃綠', lv: 1, z: ['ㄑㄧㄢˇ','ㄏㄨㄤˊ','ㄌㄩˋ'] },
    { a: '紅', b: '紫', res: '紫紅',   lv: 1, z: ['ㄗˇ','ㄏㄨㄥˊ'] },
    { a: '橘', b: '粉紅', res: '珊瑚色', lv: 1, z: ['ㄕㄢ','ㄏㄨˊ','ㄙㄜˋ'] },
    { a: '藍', b: '青綠', res: '湖水藍', lv: 1, z: ['ㄏㄨˊ','ㄕㄨㄟˇ','ㄌㄢˊ'] },
    { a: '淺藍', b: '藍', res: '天藍',  lv: 1, z: ['ㄊㄧㄢ','ㄌㄢˊ'] },
    // level 2: 珊珊專屬層（加灰變柔和的灰階色、相鄰色中間色、深淺變化；累計 52 題）
    { a: '黃', b: '黑', res: '橄欖綠', lv: 2, z: ['ㄍㄢˇ','ㄌㄢˇ','ㄌㄩˋ'] },
    { a: '紅', b: '灰', res: '豆沙紅', lv: 2, z: ['ㄉㄡˋ','ㄕㄚ','ㄏㄨㄥˊ'] },
    { a: '藍', b: '灰', res: '灰藍',   lv: 2, z: ['ㄏㄨㄟ','ㄌㄢˊ'] },
    { a: '綠', b: '灰', res: '灰綠',   lv: 2, z: ['ㄏㄨㄟ','ㄌㄩˋ'] },
    { a: '紫', b: '灰', res: '灰紫',   lv: 2, z: ['ㄏㄨㄟ','ㄗˇ'] },
    { a: '橘', b: '灰', res: '灰橘',   lv: 2, z: ['ㄏㄨㄟ','ㄐㄩˊ'] },
    { a: '黃', b: '灰', res: '芥末黃', lv: 2, z: ['ㄐㄧㄝˋ','ㄇㄛˋ','ㄏㄨㄤˊ'] },
    { a: '粉紅', b: '紫', res: '蘭花紫', lv: 2, z: ['ㄌㄢˊ','ㄏㄨㄚ','ㄗˇ'] },
    { a: '綠', b: '青綠', res: '翡翠綠', lv: 2, z: ['ㄈㄟˇ','ㄘㄨㄟˋ','ㄌㄩˋ'] },
    { a: '綠', b: '黃綠', res: '草地綠', lv: 2, z: ['ㄘㄠˇ','ㄉㄧˋ','ㄌㄩˋ'] },
    { a: '黃綠', b: '黃', res: '萊姆綠', lv: 2, z: ['ㄌㄞˊ','ㄇㄨˇ','ㄌㄩˋ'] },
    { a: '橘', b: '桃紅', res: '珊瑚紅', lv: 2, z: ['ㄕㄢ','ㄏㄨˊ','ㄏㄨㄥˊ'] },
    { a: '粉紅', b: '桃紅', res: '玫瑰粉', lv: 2, z: ['ㄇㄟˊ','ㄍㄨㄟ','ㄈㄣˇ'] },
    { a: '深紅', b: '紅', res: '酒紅',  lv: 2, z: ['ㄐㄧㄡˇ','ㄏㄨㄥˊ'] },
    { a: '深藍', b: '藍', res: '藏青',  lv: 2, z: ['ㄗㄤˋ','ㄑㄧㄥ'] },
    { a: '深藍', b: '黑', res: '午夜藍', lv: 2, z: ['ㄨˇ','ㄧㄝˋ','ㄌㄢˊ'] },
    { a: '咖啡', b: '橘', res: '焦糖色', lv: 2, z: ['ㄐㄧㄠ','ㄊㄤˊ','ㄙㄜˋ'] },
    { a: '咖啡', b: '紅', res: '紅棕色', lv: 2, z: ['ㄏㄨㄥˊ','ㄗㄨㄥ','ㄙㄜˋ'] },
    { a: '深紅', b: '白', res: '磚紅',  lv: 2, z: ['ㄓㄨㄢ','ㄏㄨㄥˊ'] },
    { a: '深藍', b: '白', res: '牛仔藍', lv: 2, z: ['ㄋㄧㄡˊ','ㄗㄞˇ','ㄌㄢˊ'] },
    { a: '天藍', b: '白', res: '寶寶藍', lv: 2, z: ['ㄅㄠˇ','ㄅㄠˇ','ㄌㄢˊ'] },
    { a: '湖水藍', b: '白', res: '淺湖藍', lv: 2, z: ['ㄑㄧㄢˇ','ㄏㄨˊ','ㄌㄢˊ'] },
    { a: '桃紅', b: '黑', res: '深桃紅', lv: 2, z: ['ㄕㄣ','ㄊㄠˊ','ㄏㄨㄥˊ'] },
    { a: '青綠', b: '黑', res: '深青綠', lv: 2, z: ['ㄕㄣ','ㄑㄧㄥ','ㄌㄩˋ'] },
    // level 3: Vic 完整進階調色盤
    { a: '綠', b: '黑', res: '深綠', lv: 3, z: ['ㄕㄣ','ㄌㄩˋ'] },
    { a: '紫', b: '黑', res: '深紫', lv: 3, z: ['ㄕㄣ','ㄗˇ'] },
    { a: '紅', b: '橘', res: '橘紅', lv: 3, z: ['ㄐㄩˊ','ㄏㄨㄥˊ'] },
    { a: '黃', b: '橘', res: '金黃', lv: 3, z: ['ㄐㄧㄣ','ㄏㄨㄤˊ'] },
    { a: '藍', b: '紫', res: '靛藍', lv: 3, z: ['ㄉㄧㄢˋ','ㄌㄢˊ'] },
    { a: '咖啡', b: '黃', res: '棕褐', lv: 3, z: ['ㄗㄨㄥ','ㄏㄜˊ'] },
    // level 3 新增：互補色相混變中性色（藍＋橘、黃＋紫）＋進階深淺與三次色（累計 70 題）
    { a: '藍', b: '橘', res: '灰棕色', lv: 3, z: ['ㄏㄨㄟ','ㄗㄨㄥ','ㄙㄜˋ'] },
    { a: '黃', b: '紫', res: '橄欖灰', lv: 3, z: ['ㄍㄢˇ','ㄌㄢˇ','ㄏㄨㄟ'] },
    { a: '靛藍', b: '白', res: '淺靛藍', lv: 3, z: ['ㄑㄧㄢˇ','ㄉㄧㄢˋ','ㄌㄢˊ'] },
    { a: '金黃', b: '白', res: '淺金黃', lv: 3, z: ['ㄑㄧㄢˇ','ㄐㄧㄣ','ㄏㄨㄤˊ'] },
    { a: '金黃', b: '黑', res: '古銅金', lv: 3, z: ['ㄍㄨˇ','ㄊㄨㄥˊ','ㄐㄧㄣ'] },
    { a: '橘紅', b: '黑', res: '深橘紅', lv: 3, z: ['ㄕㄣ','ㄐㄩˊ','ㄏㄨㄥˊ'] },
    { a: '深綠', b: '白', res: '鼠尾草綠', lv: 3, z: ['ㄕㄨˇ','ㄨㄟˇ','ㄘㄠˇ','ㄌㄩˋ'] },
    { a: '深紫', b: '白', res: '丁香紫', lv: 3, z: ['ㄉㄧㄥ','ㄒㄧㄤ','ㄗˇ'] },
    { a: '深綠', b: '黑', res: '墨綠',  lv: 3, z: ['ㄇㄛˋ','ㄌㄩˋ'] },
    { a: '深紫', b: '紅', res: '梅紫',  lv: 3, z: ['ㄇㄟˊ','ㄗˇ'] },
    { a: '紫', b: '靛藍', res: '藍紫色', lv: 3, z: ['ㄌㄢˊ','ㄗˇ','ㄙㄜˋ'] },
    { a: '青綠', b: '靛藍', res: '孔雀藍', lv: 3, z: ['ㄎㄨㄥˇ','ㄑㄩㄝˋ','ㄌㄢˊ'] },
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

  function hexRgb(hex){const n=parseInt(hex.slice(1),16);return [n>>16&255,n>>8&255,n&255];}
  function shade(hex,f){const c=hexRgb(hex).map(v=>Math.max(0,Math.min(255,Math.round(f<0?v*(1+f):v+(255-v)*f))));return '#'+c.map(v=>v.toString(16).padStart(2,'0')).join('');}
  function orbStyle(name) {
    const hex = COLOR_HEX[name] || '#cbd5e1';
    const [r,g,b]=hexRgb(hex).map(v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);});
    const lum=0.2126*r+0.7152*g+0.0722*b;
    const textCol = lum>0.22 ? '#141a2e' : '#ffffff';
    const shadow = lum>0.22 ? 'none' : '0 1px 3px rgba(0,0,0,.55)';
    return `background:linear-gradient(180deg,${shade(hex,.28)},${hex} 55%,${shade(hex,-.18)});color:${textCol};text-shadow:${shadow}`;
  }
  function paintChipStyle(name){
    const hex=COLOR_HEX[name]||'#cbd5e1';
    return `background:radial-gradient(circle at 32% 24%,rgba(255,255,255,.85) 0%,rgba(255,255,255,.18) 26%,transparent 42%),radial-gradient(circle at 50% 62%,${shade(hex,.16)} 0%,${hex} 58%,${shade(hex,-.26)} 100%)`;
  }
  function colorDist(a,b){const x=hexRgb(COLOR_HEX[a]||'#888'),y=hexRgb(COLOR_HEX[b]||'#888');return Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2]);}

  function princessDressSvg(hex) {
    return `<svg viewBox="0 0 100 100" width="96" height="96" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="paintGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(hex,.34)}"/><stop offset=".55" stop-color="${hex}"/><stop offset="1" stop-color="${shade(hex,-.24)}"/></linearGradient></defs>
      <!-- 小皇冠裝飾 -->
      <polygon points="36,16 40,6 46,13 50,4 54,13 60,6 64,16" fill="#facc15" stroke="#1b2230" stroke-width="2.5" stroke-linejoin="round"/>
      <!-- 蓬蓬袖子 -->
      <circle cx="32" cy="30" r="10" fill="url(#paintGrad)" stroke="#1b2230" stroke-width="3"/>
      <circle cx="68" cy="30" r="10" fill="url(#paintGrad)" stroke="#1b2230" stroke-width="3"/>
      <!-- 上衣 -->
      <path d="M36,24 L64,24 L61,48 L39,48 Z" fill="url(#paintGrad)" stroke="#1b2230" stroke-width="3" stroke-linejoin="round"/>
      <!-- 大裙擺 -->
      <path d="M39,48 L61,48 L84,90 Q50,96 16,90 Z" fill="url(#paintGrad)" stroke="#1b2230" stroke-width="3" stroke-linejoin="round"/>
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
      svg: (hex) => `<svg viewBox="0 0 100 100" width="94" height="94" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="paintGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(hex,.34)}"/><stop offset=".55" stop-color="${hex}"/><stop offset="1" stop-color="${shade(hex,-.24)}"/></linearGradient></defs>
        <circle cx="50" cy="50" r="38" fill="url(#paintGrad)" stroke="#1b2230" stroke-width="3.5"/>
        <path d="M12,50 Q50,36 88,50" fill="none" stroke="#1b2230" stroke-width="2.8" opacity="0.45"/>
        <path d="M50,12 Q34,50 50,88" fill="none" stroke="#1b2230" stroke-width="2.8" opacity="0.45"/>
        <path d="M50,12 Q66,50 50,88" fill="none" stroke="#1b2230" stroke-width="2.8" opacity="0.45"/>
      </svg>`
    },
    {
      label: '玩具車',
      unit: '台',
      svg: (hex) => `<svg viewBox="0 0 100 100" width="96" height="96" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="paintGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(hex,.34)}"/><stop offset=".55" stop-color="${hex}"/><stop offset="1" stop-color="${shade(hex,-.24)}"/></linearGradient></defs>
        <path d="M24,52 L32,32 Q36,26 44,26 L62,26 Q69,26 73,32 L80,52 Z" fill="url(#paintGrad)" stroke="#1b2230" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M32,50 L37,35 L51,35 L51,50 Z" fill="#e2e8f0" stroke="#1b2230" stroke-width="2.2"/>
        <path d="M55,50 L55,35 L68,35 L73,50 Z" fill="#e2e8f0" stroke="#1b2230" stroke-width="2.2"/>
        <rect x="10" y="50" width="80" height="24" rx="8" fill="url(#paintGrad)" stroke="#1b2230" stroke-width="3.2"/>
        <circle cx="30" cy="74" r="12" fill="#334155" stroke="#1b2230" stroke-width="3"/>
        <circle cx="30" cy="74" r="5" fill="#cbd5e1"/>
        <circle cx="70" cy="74" r="12" fill="#334155" stroke="#1b2230" stroke-width="3"/>
        <circle cx="70" cy="74" r="5" fill="#cbd5e1"/>
      </svg>`
    },
    {
      label: '機器人',
      unit: '隻',
      svg: (hex) => `<svg viewBox="0 0 100 100" width="94" height="94" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="paintGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(hex,.34)}"/><stop offset=".55" stop-color="${hex}"/><stop offset="1" stop-color="${shade(hex,-.24)}"/></linearGradient></defs>
        <line x1="50" y1="10" x2="50" y2="20" stroke="#1b2230" stroke-width="3.5" stroke-linecap="round"/>
        <circle cx="50" cy="9" r="4.5" fill="#facc15" stroke="#1b2230" stroke-width="2"/>
        <rect x="28" y="20" width="44" height="28" rx="7" fill="url(#paintGrad)" stroke="#1b2230" stroke-width="3.2"/>
        <circle cx="41" cy="33" r="4.5" fill="#1b2230"/>
        <circle cx="59" cy="33" r="4.5" fill="#1b2230"/>
        <rect x="42" y="41" width="16" height="3.5" rx="1.5" fill="#1b2230"/>
        <rect x="24" y="52" width="52" height="32" rx="6" fill="url(#paintGrad)" stroke="#1b2230" stroke-width="3.2"/>
        <rect x="10" y="55" width="12" height="22" rx="5" fill="url(#paintGrad)" stroke="#1b2230" stroke-width="3"/>
        <rect x="78" y="55" width="12" height="22" rx="5" fill="url(#paintGrad)" stroke="#1b2230" stroke-width="3"/>
        <rect x="33" y="84" width="13" height="11" rx="3" fill="url(#paintGrad)" stroke="#1b2230" stroke-width="2.8"/>
        <rect x="54" y="84" width="13" height="11" rx="3" fill="url(#paintGrad)" stroke="#1b2230" stroke-width="2.8"/>
      </svg>`
    },
    {
      label: '小火箭',
      unit: '艘',
      svg: (hex) => `<svg viewBox="0 0 100 100" width="94" height="94" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="paintGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(hex,.34)}"/><stop offset=".55" stop-color="${hex}"/><stop offset="1" stop-color="${shade(hex,-.24)}"/></linearGradient></defs>
        <polygon points="36,66 18,82 36,80" fill="url(#paintGrad)" stroke="#1b2230" stroke-width="3" stroke-linejoin="round"/>
        <polygon points="64,66 82,82 64,80" fill="url(#paintGrad)" stroke="#1b2230" stroke-width="3" stroke-linejoin="round"/>
        <path d="M50,10 Q72,30 68,78 L32,78 Q28,30 50,10 Z" fill="url(#paintGrad)" stroke="#1b2230" stroke-width="3.2" stroke-linejoin="round"/>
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
    const $fb = el('div', { class: 'color-fb' });
    const $speak = el('button', { class: 'color-speak', 'aria-label': '唸出題目' }, '🔊');
    $speak.addEventListener('click', () => { if (current) App.speak(`幫我調出${current.res}色，選兩種顏色混在一起`); });

    const $topCard = el('div', { class: 'color-top-card' },
      el('div', { class: 'geom-top-info' },
        el('div', { class: 'color-badge' }, isGirl ? '👗 公主換裝調色任務' : '🧸 玩具＆球調色任務'),
        el('div', { class: 'color-name-row' }, $targetName, $speak),
        $mixSlots,
        el('div', { class: 'color-hint' }, '點兩顆顏料球混色，點錯了再點一次取消')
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
      const farEnough = c => [current.a, current.b, current.res, ...dist].every(o => colorDist(c, o) >= 52);
      for (const c of shuffle(tierBaseColors)) {
        if (dist.length >= 6) break;
        if (!used.has(c) && farEnough(c)) { used.add(c); dist.push(c); }
      }
      for (const c of shuffle(allBaseColors)) {
        if (dist.length >= 6) break;
        if (!used.has(c) && farEnough(c)) { used.add(c); dist.push(c); }
      }
      for (const c of shuffle(allBaseColors)) { // 保底湊滿 8 顆
        if (dist.length >= 6) break;
        if (!used.has(c)) { used.add(c); dist.push(c); }
      }
      const ballNames = shuffle([current.a, current.b, ...dist]);

      $grid.innerHTML = '';
      ballNames.forEach((name) => {
        const hex = COLOR_HEX[name] || '#cbd5e1';
        const node = el('button', { class: 'color-tile', 'aria-label': name + '色顏料' },
          el('span', { class: 'color-tile-chip', style: paintChipStyle(name) }),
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
          $grid.querySelectorAll('.color-tile').forEach(t => t.removeAttribute('data-order'));
          selected.forEach((f, i) => f.el.setAttribute('data-order', i + 1));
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
        $fb.innerHTML = '';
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
        $fb.innerHTML = '';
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
      // 英文字母數列（每次往後數 step 個、跳過中間 step-1 個）
      const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      [2, 3].forEach(step => {
        for (let s = 0; s + step * 5 < 26; s++) {
          const seq = [0, 1, 2, 3, 4].map(t => letters[s + step * t]);
          const ans = letters[s + step * 5];
          add(logicItem('下一個是什麼？', seq, ans,
            logicOptions(ans, [letters[s + step * 5 - 1], letters[s + step * 5 + 1], letters[s + step * 5 - step]], 4),
            `英文字母每次往後數 ${step} 個（跳過中間 ${step - 1} 個），照順序接下去。`));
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
          logicOptions(ans, clocks, 4), `時鐘每次往後推 ${step} 小時，照順序接下去。`));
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

  /* 圖形呈現：時鐘／月相 emoji 太小且顏色相近，改自繪 SVG 高對比大圖；
     題目資料仍用原 emoji 字串，邏輯與答案不變。 */
  const LOGIC_CLOCK_HOURS = { '🕛': 12, '🕐': 1, '🕑': 2, '🕒': 3, '🕓': 4, '🕔': 5, '🕕': 6, '🕖': 7, '🕗': 8, '🕘': 9, '🕙': 10, '🕚': 11 };
  const LOGIC_MOONS = ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'];
  let logicGlyphUid = 0;

  function logicClockSvg(hour) {
    const ang = (hour % 12) * Math.PI / 6;
    const hx = (50 + 25 * Math.sin(ang)).toFixed(1);
    const hy = (50 - 25 * Math.cos(ang)).toFixed(1);
    let ticks = '';
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6, big = i % 3 === 0;
      const r1 = big ? 35 : 39;
      ticks += `<line x1="${(50 + r1 * Math.sin(a)).toFixed(1)}" y1="${(50 - r1 * Math.cos(a)).toFixed(1)}" x2="${(50 + 43 * Math.sin(a)).toFixed(1)}" y2="${(50 - 43 * Math.cos(a)).toFixed(1)}" stroke="#111827" stroke-width="${big ? 3.5 : 2}" stroke-linecap="round"/>`;
    }
    return `<svg class="logic-clock" viewBox="0 0 100 100" role="img" aria-label="${hour} 點">`
      + `<defs><radialGradient id="logicClockFace" cx="0.38" cy="0.3" r="0.85"><stop offset="0" stop-color="#ffffff"/><stop offset="0.65" stop-color="#fef9c3"/><stop offset="1" stop-color="#fde68a"/></radialGradient></defs><circle cx="50" cy="53" r="46" fill="rgba(0,0,0,0.35)"/><circle cx="50" cy="50" r="46" fill="url(#logicClockFace)" stroke="#111827" stroke-width="5"/><ellipse cx="34" cy="28" rx="18" ry="10" fill="rgba(255,255,255,0.55)" transform="rotate(-24 34 28)"/>`
      + ticks
      + `<text x="50" y="24" text-anchor="middle" font-size="15" font-weight="900" fill="#111827">12</text>`
      + `<text x="79" y="56" text-anchor="middle" font-size="15" font-weight="900" fill="#111827">3</text>`
      + `<text x="50" y="89" text-anchor="middle" font-size="15" font-weight="900" fill="#111827">6</text>`
      + `<text x="21" y="56" text-anchor="middle" font-size="15" font-weight="900" fill="#111827">9</text>`
      + `<line x1="50" y1="50" x2="50" y2="15" stroke="#dc2626" stroke-width="4.5" stroke-linecap="round"/>`
      + `<line x1="50" y1="50" x2="${hx}" y2="${hy}" stroke="#111827" stroke-width="8" stroke-linecap="round"/>`
      + `<circle cx="50" cy="50" r="5.5" fill="#111827" stroke="#ffffff" stroke-width="2"/>`
      + `</svg>`;
  }

  function logicMoonSvg(phase) {
    const uid = ++logicGlyphUid;
    const dark = '#1f2937', lit = '#facc15';
    // 以暗色圓／半圓遮罩做出八種月相，黃亮面與深色暗面對比拉滿
    const overlays = [
      `<circle cx="50" cy="50" r="44" fill="${dark}"/>`,
      `<circle cx="31" cy="50" r="44" fill="${dark}"/>`,
      `<rect x="4" y="4" width="46" height="92" fill="${dark}"/>`,
      `<circle cx="15" cy="50" r="44" fill="${dark}"/>`,
      '',
      `<circle cx="85" cy="50" r="44" fill="${dark}"/>`,
      `<rect x="50" y="4" width="46" height="92" fill="${dark}"/>`,
      `<circle cx="69" cy="50" r="44" fill="${dark}"/>`
    ];
    return `<svg class="logic-moon" viewBox="0 0 100 100" role="img" aria-label="月亮">`
      + `<defs><clipPath id="logicMoon${uid}"><circle cx="50" cy="50" r="44"/></clipPath></defs>`
      + `<defs><radialGradient id="logicMoonLit${uid}" cx="0.38" cy="0.32" r="0.85"><stop offset="0" stop-color="#fef9c3"/><stop offset="0.6" stop-color="#facc15"/><stop offset="1" stop-color="#d97706"/></radialGradient></defs><circle cx="50" cy="53" r="44" fill="rgba(0,0,0,0.35)"/><circle cx="50" cy="50" r="44" fill="url(#logicMoonLit${uid})"/>`
      + `<g clip-path="url(#logicMoon${uid})">${overlays[phase]}</g>`
      + `<circle cx="50" cy="50" r="44" fill="none" stroke="#111827" stroke-width="5"/>`
      + `</svg>`;
  }

  // 把一格內容轉成好讀的節點：時鐘／月相／黑白方塊自繪，其餘 emoji 加陰影描邊感
  function logicGlyphNode(text) {
    if (Object.prototype.hasOwnProperty.call(LOGIC_CLOCK_HOURS, text)) {
      return el('span', { class: 'logic-glyph is-clock', html: logicClockSvg(LOGIC_CLOCK_HOURS[text]) });
    }
    const moonIdx = LOGIC_MOONS.indexOf(text);
    if (moonIdx >= 0) {
      return el('span', { class: 'logic-glyph is-moon', html: logicMoonSvg(moonIdx) });
    }
    if (text === '⬜' || text === '⬛') {
      return el('span', { class: 'logic-glyph logic-square ' + (text === '⬜' ? 'is-white' : 'is-black') });
    }
    return el('span', { class: 'logic-glyph' }, text);
  }

  // 結算解析用文字標籤（emoji 時鐘／月相在小字下更難讀，換成文字）
  function logicTextLabel(text) {
    if (Object.prototype.hasOwnProperty.call(LOGIC_CLOCK_HOURS, text)) return `${LOGIC_CLOCK_HOURS[text]}點`;
    const moonNames = ['新月', '眉月', '上弦月', '盈凸月', '滿月', '虧凸月', '下弦月', '殘月'];
    const moonIdx = LOGIC_MOONS.indexOf(text);
    if (moonIdx >= 0) return moonNames[moonIdx];
    if (text === '⬜') return '白方塊';
    if (text === '⬛') return '黑方塊';
    return text;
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
      const big = Object.prototype.hasOwnProperty.call(LOGIC_CLOCK_HOURS, text) || LOGIC_MOONS.includes(text);
      return el('div', {
        class: 'logic-cell' + (long ? ' is-long' : '') + (big ? ' has-big-glyph' : '') + (cls ? ' ' + cls : '')
      }, logicGlyphNode(text));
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
          q: item.matrix ? item.matrix.map(logicTextLabel).join(' ') + ' ？' : item.cells.map(logicTextLabel).join(' → ') + (item.odd ? '' : ' → ？'),
          ans: logicTextLabel(item.answer), tip: item.why, wrong: false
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
        }, logicGlyphNode(opt));
        btn.addEventListener('click', () => {
          if (locked || ended || btn.disabled) return;
          if (opt === item.answer) {
            locked = true;
            correct++;
            btn.classList.add('correct');
            $opts.querySelectorAll('button').forEach(b => (b.disabled = true));
            const qm = $stage.querySelector('.is-qm');
            if (qm) {
              qm.innerHTML = '';
              qm.appendChild(logicGlyphNode(item.answer));
              if (Object.prototype.hasOwnProperty.call(LOGIC_CLOCK_HOURS, item.answer) || LOGIC_MOONS.includes(item.answer)) qm.classList.add('has-big-glyph');
              qm.classList.remove('is-qm'); qm.classList.add('is-filled');
            }
            battle.hitBoss();
            App.confetti(26);
            updateHud();
            $fb.innerHTML = '';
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
      el('div', { class: 'btn-row logic-teach-entry-row' },
        el('button', {
          class: 'action-btn c-purple logic-teach-entry',
          onclick: () => startLogicTeach(startLogicPuzzle)
        }, '📚 先學推理（動畫教學）')
      ),
      $body
    ], { title: `${App.levelTitle()}｜圖形邏輯推演` });

    show();
    App.onCleanup(() => clearTimeout(nextTimer));
  }



  /* ==================== 3b. 圖形邏輯推演・基礎教學 ==================== */
  // 動畫一步步演示每種規律怎麼推理；不扣血、不計分、不寫進度，
  // 每章最後一題小練習（答對進下一章，也可跳過）。三難度都能進，
  // 章節標示適合年齡，Ollie 章節文字全注音＋朗讀。
  const LOGIC_TEACH_ZY_EXTRA = {
    '推': 'ㄊㄨㄟ', '理': 'ㄌㄧˇ', '規': 'ㄍㄨㄟ', '律': 'ㄌㄩˋ', '察': 'ㄔㄚˊ',
    '差': 'ㄔㄚ', '距': 'ㄐㄩˋ', '倍': 'ㄅㄟˋ', '旋': 'ㄒㄩㄢˊ', '轉': 'ㄓㄨㄢˇ',
    '箭': 'ㄐㄧㄢˋ', '順': 'ㄕㄨㄣˋ', '序': 'ㄒㄩˋ', '章': 'ㄓㄤ', '練': 'ㄌㄧㄢˋ',
    '習': 'ㄒㄧˊ', '跳': 'ㄊㄧㄠˋ', '播': 'ㄅㄛ', '暫': 'ㄗㄢˋ', '停': 'ㄊㄧㄥˊ',
    '繼': 'ㄐㄧˋ', '續': 'ㄒㄩˋ', '重': 'ㄔㄨㄥˊ', '階': 'ㄐㄧㄝ', '梯': 'ㄊㄧ',
    '增': 'ㄗㄥ', '乘': 'ㄔㄥˊ', '等': 'ㄉㄥˇ', '級': 'ㄐㄧˊ', '數': 'ㄕㄨˋ',
    '缺': 'ㄑㄩㄝ', '排': 'ㄆㄞˊ', '列': 'ㄌㄧㄝˋ', '彩': 'ㄘㄞˇ', '虹': 'ㄏㄨㄥˊ',
    '相': 'ㄒㄧㄤˋ', '圓': 'ㄩㄢˊ', '固': 'ㄍㄨˋ', '定': 'ㄉㄧㄥˋ', '觀': 'ㄍㄨㄢ',
    '怎': 'ㄗㄣˇ', '麼': 'ㄇㄜ˙', '步': 'ㄅㄨˋ', '驟': 'ㄗㄡˋ', '體': 'ㄊㄧˇ', '適': 'ㄕˋ', '第': 'ㄉㄧˋ', '案': 'ㄢˋ', '左': 'ㄗㄨㄛˇ', '清': 'ㄑㄧㄥ', '楚': 'ㄔㄨˇ', '鄰': 'ㄌㄧㄣˊ', '什': 'ㄕㄣˊ', '顏': 'ㄧㄢˊ', '量': 'ㄌㄧㄤˋ', '換': 'ㄏㄨㄢˋ', '猜': 'ㄘㄞ', '月': 'ㄩㄝˋ', '交': 'ㄐㄧㄠ', '替': 'ㄊㄧˋ', '複': 'ㄈㄨˋ', '樣': 'ㄧㄤˋ', '先': 'ㄒㄧㄢ', '所': 'ㄙㄨㄛˇ', '圈': 'ㄑㄩㄢ', '題': 'ㄊㄧˊ', '加': 'ㄐㄧㄚ', '珊': 'ㄕㄢ', '算': 'ㄙㄨㄢˋ', '像': 'ㄒㄧㄤˋ', '樓': 'ㄌㄡˊ', '檢': 'ㄐㄧㄢˇ', '查': 'ㄔㄚˊ', '法': 'ㄈㄚˇ', '格': 'ㄍㄜˊ', '而': 'ㄦˊ', '成': 'ㄔㄥˊ', '越': 'ㄩㄝˋ', '胞': 'ㄅㄠ', '裂': 'ㄌㄧㄝˋ', '身': 'ㄕㄣ', '目': 'ㄇㄨˋ', '度': 'ㄉㄨˋ', '鐘': 'ㄓㄨㄥ', '指': 'ㄓˇ', '針': 'ㄓㄣ', '回': 'ㄏㄨㄟˊ', '逆': 'ㄋㄧˋ', '往': 'ㄨㄤˇ', '同': 'ㄊㄨㄥˊ', '答': 'ㄉㄚˊ', '九': 'ㄐㄧㄡˇ', '宮': 'ㄍㄨㄥ', '則': 'ㄗㄜˊ', '已': 'ㄧˇ', '經': 'ㄐㄧㄥ', '棋': 'ㄑㄧˊ', '道': 'ㄉㄠˋ', '錯': 'ㄘㄨㄛˋ', '應': 'ㄧㄥ', '該': 'ㄍㄞ', '些': 'ㄒㄧㄝ', '橙': 'ㄔㄥˊ', '眉': 'ㄇㄟˊ', '弦': 'ㄒㄧㄢˊ', '盈': 'ㄧㄥˊ', '凸': 'ㄊㄨˊ', '位': 'ㄨㄟˋ', '置': 'ㄓˋ', '怪': 'ㄍㄨㄞˋ', '獸': 'ㄕㄡˋ', '表': 'ㄅㄧㄠˇ', '自': 'ㄗˋ', '剛': 'ㄍㄤ', '試': 'ㄕˋ', '戲': 'ㄒㄧˋ', '形': 'ㄒㄧㄥˊ', '邏': 'ㄌㄨㄛˊ', '輯': 'ㄐㄧˊ', '演': 'ㄧㄢˇ', '迷': 'ㄇㄧˊ'
  };
  function logicTeachZyMap() {
    return Object.assign({}, (window.MEASURE_DATA && window.MEASURE_DATA.zyK) || {}, LOGIC_TEACH_ZY_EXTRA);
  }

  // view 型別：seq 序列格（badges 為格與格之間的標籤）、bars 階梯長條、
  // groups 星星群組、grid 九宮格。hi 為要高亮的格子 index。
  const LOGIC_TEACH_CHAPTERS = [
    {
      id: 'how', emoji: '🔍', title: '怎麼推理？三個步驟', age: '全體適合', levels: ['k', 'g12', 'g3'],
      steps: [
        { text: '第一步：慢慢看。把每一個圖案從左到右看清楚。',
          view: { type: 'seq', cells: ['🔴', '🔵', '🔴', '🔵', '？'], hi: [0, 1, 2, 3] } },
        { text: '第二步：找差別。相鄰兩個之間，什麼變了？顏色變了嗎？數量變了嗎？',
          view: { type: 'seq', cells: ['🔴', '🔵', '🔴', '🔵', '？'], hi: [0, 1], badges: ['換色', '', '', ''] } },
        { text: '第三步：猜下一個。把找到的規律接下去，？ 就出來了！',
          view: { type: 'seq', cells: ['🔴', '🔵', '🔴', '🔵', '🔴'], hi: [4] } }
      ],
      practice: { q: '下一個是什麼？', cells: ['⭐', '🌙', '⭐', '🌙'], answer: '⭐', options: ['⭐', '🌙', '☀️'],
        why: '星星和月亮輪流出現，下一個換星星。' }
    },
    {
      id: 'alternate', emoji: '🔁', title: '交替重複：輪流出現', age: 'Ollie 適合', levels: ['k', 'g12'],
      steps: [
        { text: '紅、藍、紅、藍……兩個顏色輪流出現，這叫交替。',
          view: { type: 'seq', cells: ['🔴', '🔵', '🔴', '🔵', '🔴'], hi: [0, 2, 4] } },
        { text: '也可以兩個一樣的、再換一個：星星、星星、月亮，三個一組重複。',
          view: { type: 'seq', cells: ['⭐', '⭐', '🌙', '⭐', '⭐', '🌙'], hi: [2, 5] } },
        { text: '三隻動物排隊也可以：狗、貓、兔子，再從狗開始。先找出「一組」有幾個！',
          view: { type: 'seq', cells: ['🐶', '🐱', '🐰', '🐶', '🐱', '？'], hi: [0, 1, 2] } }
      ],
      practice: { q: '下一個是什麼？', cells: ['🍎', '🍎', '🍌', '🍎', '🍎'], answer: '🍌', options: ['🍎', '🍌', '🍇'],
        why: '兩個蘋果、一個香蕉，三個一組，所以下一個是香蕉。' }
    },
    {
      id: 'count', emoji: '🍎', title: '數量每次多 1 個', age: 'Ollie 適合', levels: ['k', 'g12'],
      steps: [
        { text: '數一數：1 個、2 個、3 個、4 個。每次都多 1 個蘋果。',
          view: { type: 'groups', icon: '🍎', counts: [1, 2, 3, 4], badges: ['+1', '+1', '+1'] } },
        { text: '把多出來的那 1 個圈起來看，是不是每次都只多 1 個？',
          view: { type: 'groups', icon: '🍎', counts: [1, 2, 3, 4], badges: ['+1', '+1', '+1'], hiLast: true } },
        { text: '所以下一個是 4 + 1 = 5 個。數量題先數、再比差多少！',
          view: { type: 'groups', icon: '🍎', counts: [1, 2, 3, 4, 5], badges: ['+1', '+1', '+1', '+1'] } }
      ],
      practice: { q: '下一個有幾個星星？', cells: ['⭐', '⭐⭐', '⭐⭐⭐'], answer: '⭐⭐⭐⭐', options: ['⭐⭐⭐', '⭐⭐⭐⭐', '⭐⭐⭐⭐⭐'],
        why: '1、2、3，每次多 1 個，下一個是 4 個。' }
    },
    {
      id: 'arith', emoji: '🪜', title: '等差級數：每次加一樣多', age: '珊珊／Vic 適合', levels: ['g12', 'g3'],
      steps: [
        { text: '看數字：3、6、9、12。先算相鄰兩個差多少：6−3=3，9−6=3，12−9=3。',
          view: { type: 'bars', values: [3, 6, 9, 12], badges: ['+3', '+3', '+3'] } },
        { text: '每次都加一樣多（都是 +3），這叫「等差級數」。像走樓梯，每一階一樣高。',
          view: { type: 'bars', values: [3, 6, 9, 12], badges: ['+3', '+3', '+3'], hi: [0, 1, 2, 3] } },
        { text: '下一個就是 12 + 3 = 15。檢查方法：先算差，差都一樣就是等差！',
          view: { type: 'bars', values: [3, 6, 9, 12, 15], badges: ['+3', '+3', '+3', '+3'], hi: [4] } },
        { text: '字母數列也一樣：B、D、F、H，每次往後數 2 個字母（跳過中間 1 個），也是等差。',
          view: { type: 'seq', cells: ['B', 'D', 'F', 'H', '？'], badges: ['+2', '+2', '+2', '+2'] } }
      ],
      practice: { q: '下一個是什麼？', cells: ['4', '7', '10', '13'], answer: '16', options: ['15', '16', '17', '14'],
        why: '每次都 +3（等差），13 + 3 = 16。' }
    },
    {
      id: 'geo', emoji: '⭐', title: '等比級數：每次乘一樣倍', age: '珊珊／Vic 適合', levels: ['g12', 'g3'],
      steps: [
        { text: '星星變多了：1 顆、2 顆、4 顆、8 顆。不是每次多一樣，而是每次變成 2 倍！',
          view: { type: 'groups', icon: '⭐', counts: [1, 2, 4, 8], badges: ['×2', '×2', '×2'] } },
        { text: '看數字：2、4、8、16。算一算：4÷2=2，8÷4=2，16÷8=2，每次都乘以 2。',
          view: { type: 'bars', values: [2, 4, 8, 16], badges: ['×2', '×2', '×2'] } },
        { text: '每次乘一樣倍，叫「等比級數」。它長得越來越快，像細胞分裂一樣！',
          view: { type: 'bars', values: [2, 4, 8, 16, 32], badges: ['×2', '×2', '×2', '×2'], hi: [4] } },
        { text: '怎麼分等差和等比？先看差：差一樣是等差。差越來越大，再看是不是每次乘一樣倍。',
          view: { type: 'seq', cells: ['3', '6', '12', '24', '？'], badges: ['×2', '×2', '×2', '×2'] } }
      ],
      practice: { q: '下一個是什麼？', cells: ['3', '6', '12', '24'], answer: '48', options: ['36', '48', '30', '42'],
        why: '每次都乘以 2（等比），24 × 2 = 48。' }
    },
    {
      id: 'gap', emoji: '📈', title: '差距變大：+1、+2、+3', age: '珊珊／Vic 適合', levels: ['g12', 'g3'],
      steps: [
        { text: '1、2、4、7。算差距：+1、+2、+3。差距本身也在變大！',
          view: { type: 'bars', values: [1, 2, 4, 7], badges: ['+1', '+2', '+3'] } },
        { text: '把差距排出來看：1、2、3，下一個差距就是 4。',
          view: { type: 'seq', cells: ['+1', '+2', '+3', '？'], hi: [3] } },
        { text: '所以下一個是 7 + 4 = 11。Vic 的題目差距會 +2、+4、+6，方法一樣！',
          view: { type: 'bars', values: [1, 2, 4, 7, 11], badges: ['+1', '+2', '+3', '+4'], hi: [4] } }
      ],
      practice: { q: '下一個是什麼？', cells: ['2', '3', '5', '8'], answer: '12', options: ['11', '12', '13', '10'],
        why: '差距 +1、+2、+3，下一個差距 +4，8 + 4 = 12。' }
    },
    {
      id: 'rotate', emoji: '🧭', title: '旋轉：箭頭每次轉 90 度', age: 'Ollie／珊珊適合', levels: ['k', 'g12'],
      steps: [
        { text: '箭頭在轉圈：上、右、下、左，像時鐘的指針順時鐘轉。',
          view: { type: 'seq', cells: ['⬆️', '➡️', '⬇️', '⬅️'], badges: ['轉90°', '轉90°', '轉90°'] } },
        { text: '每次轉四分之一圈（90 度）。轉滿一圈，就回到上面重新開始。',
          view: { type: 'seq', cells: ['⬆️', '➡️', '⬇️', '⬅️', '⬆️'], hi: [0, 4] } },
        { text: '也有逆時鐘轉的：上、左、下、右。先看它往哪邊轉！',
          view: { type: 'seq', cells: ['⬆️', '⬅️', '⬇️', '➡️', '？'], badges: ['轉90°', '轉90°', '轉90°', '轉90°'] } }
      ],
      practice: { q: '下一個是什麼？', cells: ['➡️', '⬇️', '⬅️', '⬆️'], answer: '➡️', options: ['⬆️', '➡️', '⬇️'],
        why: '箭頭順時鐘轉：右、下、左、上，下一個回到右。' }
    },
    {
      id: 'odd', emoji: '🕵️', title: '找不同：哪個不一樣', age: 'Ollie 適合', levels: ['k', 'g12'],
      steps: [
        { text: '先看大多數：草莓、草莓、草莓、葡萄、草莓。四個是草莓。',
          view: { type: 'seq', cells: ['🍓', '🍓', '🍓', '🍇', '🍓'], hi: [0, 1, 2, 4] } },
        { text: '只有葡萄跟別人不一樣，它就是答案！先找一樣的，再找不一樣的。',
          view: { type: 'seq', cells: ['🍓', '🍓', '🍓', '🍇', '🍓'], hi: [3] } }
      ],
      practice: { q: '哪一個不一樣？', cells: ['🐶', '🐶', '🐱', '🐶', '🐶'], answer: '🐱', options: ['🐶', '🐱', '🐰'],
        why: '四隻是狗，只有貓不一樣。' }
    },
    {
      id: 'grid', emoji: '🎨', title: '九宮格：每排每行不重複', age: '珊珊／Vic 適合', levels: ['g12', 'g3'],
      steps: [
        { text: '九宮格裡有紅、藍、綠三種顏色。規則：每一排、每一行，三種顏色各一個。',
          view: { type: 'grid', cells: ['🔴', '🔵', '🟢', '🔵', '🟢', '🔴', '🟢', '🔴', '？'] } },
        { text: '看最後一排：已經有綠和紅，缺的是藍色。',
          view: { type: 'grid', cells: ['🔴', '🔵', '🟢', '🔵', '🟢', '🔴', '🟢', '🔴', '？'], hi: [6, 7, 8] } },
        { text: '再看最後一行：綠、紅、？，缺的也是藍色。兩邊都對上，答案就是藍色！',
          view: { type: 'grid', cells: ['🔴', '🔵', '🟢', '🔵', '🟢', '🔴', '🟢', '🔴', '🔵'], hi: [2, 5, 8] } },
        { text: '棋盤格也一樣道理：黑白交錯，右下角和左上角相同。',
          view: { type: 'grid', cells: ['⬛', '⬜', '⬛', '⬜', '⬛', '⬜', '⬛', '⬜', '⬛'], hi: [0, 8] } }
      ],
      practice: { q: '右下角應該是什麼？', matrix: ['⭐', '❤️', '🌙', '❤️', '🌙', '⭐', '🌙', '⭐'],
        answer: '❤️', options: ['⭐', '❤️', '🌙', '🎈'],
        why: '最後一排有月亮和星星，缺的是愛心；最後一行也缺愛心。' }
    },
    {
      id: 'order', emoji: '🌈', title: '固定順序：彩虹和月亮', age: '珊珊適合', levels: ['g12', 'g3'],
      steps: [
        { text: '有些順序是固定的，要背下來：彩虹是紅、橙、黃、綠、藍、紫。',
          view: { type: 'seq', cells: ['🟥', '🟧', '🟨', '🟩', '🟦', '🟪'] } },
        { text: '月亮也照順序變：新月、眉月、上弦月、盈凸月、滿月，慢慢變圓。',
          view: { type: 'seq', cells: ['🌑', '🌒', '🌓', '🌔', '🌕'] } },
        { text: '滿月之後再慢慢變缺。看到這種題，先想：它在固定順序的哪一個位置？',
          view: { type: 'seq', cells: ['🌕', '🌖', '🌗', '🌘', '？'], hi: [0] } }
      ],
      practice: { q: '下一個是什麼？', cells: ['🟥', '🟧', '🟨', '🟩'], answer: '🟦', options: ['🟪', '🟦', '🟥', '🟧'],
        why: '彩虹順序紅、橙、黃、綠、藍、紫，綠的下一個是藍。' }
    }
  ];

  function startLogicTeach(backToGame) {
    const level = App.state.level;
    const isK = level === 'k';
    const zyMap = logicTeachZyMap();
    let timer = null;
    let playing = false;

    function zyText(str) {
      if (!isK) return document.createTextNode(str);
      const frag = document.createDocumentFragment();
      for (const ch of [...str]) frag.appendChild(zyMap[ch] ? App.rubyChar(ch, zyMap[ch]) : document.createTextNode(ch));
      return frag;
    }
    function stopTimer() { if (timer) { clearInterval(timer); timer = null; } playing = false; }

    function seqView(view) {
      const $row = el('div', { class: 'logic-teach-seq' });
      view.cells.forEach((c, i) => {
        if (i > 0) {
          const badge = view.badges && view.badges[i - 1];
          $row.appendChild(el('span', { class: 'logic-teach-badge' + (badge ? '' : ' is-arrow') }, badge || '›'));
        }
        const cell = cellNode(c, (view.hi && view.hi.includes(i)) ? 'is-teach-hi' : (c === '？' ? 'is-qm' : ''));
        cell.style.animationDelay = (i * 0.14) + 's';
        cell.classList.add('logic-teach-pop');
        $row.appendChild(cell);
      });
      return $row;
    }
    function barsView(view) {
      const max = Math.max(...view.values);
      const $row = el('div', { class: 'logic-teach-bars' });
      view.values.forEach((v, i) => {
        if (i > 0 && view.badges && view.badges[i - 1]) {
          $row.appendChild(el('span', { class: 'logic-teach-badge is-up' }, view.badges[i - 1]));
        }
        const h = 34 + Math.round((v / max) * 96);
        const $bar = el('div', { class: 'logic-teach-bar-wrap logic-teach-pop' },
          el('div', { class: 'logic-teach-bar-val' }, String(v)),
          el('div', { class: 'logic-teach-bar' + ((view.hi && view.hi.includes(i)) ? ' is-teach-hi' : ''), style: `height:${h}px` })
        );
        $bar.style.animationDelay = (i * 0.14) + 's';
        $row.appendChild($bar);
      });
      return $row;
    }
    function groupsView(view) {
      const $row = el('div', { class: 'logic-teach-groups' });
      view.counts.forEach((n, i) => {
        if (i > 0 && view.badges && view.badges[i - 1]) {
          $row.appendChild(el('span', { class: 'logic-teach-badge' }, view.badges[i - 1]));
        }
        const icons = [];
        for (let t = 0; t < n; t++) {
          icons.push(el('span', {
            class: 'logic-teach-icon' + (view.hiLast && t === n - 1 && i > 0 ? ' is-teach-hi' : '')
          }, view.icon));
        }
        const $g = el('div', { class: 'logic-teach-group logic-teach-pop' },
          el('div', { class: 'logic-teach-group-icons' }, icons),
          el('div', { class: 'logic-teach-group-num' }, `${n} 個`)
        );
        $g.style.animationDelay = (i * 0.16) + 's';
        $row.appendChild($g);
      });
      return $row;
    }
    function gridView(view) {
      const $g = el('div', { class: 'logic-grid3 logic-teach-grid' });
      view.cells.forEach((c, i) => {
        const cell = cellNode(c, (view.hi && view.hi.includes(i)) ? 'is-teach-hi' : (c === '？' ? 'is-qm' : ''));
        cell.style.animationDelay = (i * 0.09) + 's';
        cell.classList.add('logic-teach-pop');
        $g.appendChild(cell);
      });
      return $g;
    }
    function renderView(view) {
      if (view.type === 'bars') return barsView(view);
      if (view.type === 'groups') return groupsView(view);
      if (view.type === 'grid') return gridView(view);
      return seqView(view);
    }
    // 與遊戲共用格子樣式（cellNode 在 startLogicPuzzle 內，這裡自備一份）
    function cellNode(text, cls) {
      const long = [...text].length > 2;
      const big = Object.prototype.hasOwnProperty.call(LOGIC_CLOCK_HOURS, text) || LOGIC_MOONS.includes(text);
      return el('div', {
        class: 'logic-cell' + (long ? ' is-long' : '') + (big ? ' has-big-glyph' : '') + (cls ? ' ' + cls : '')
      }, logicGlyphNode(text));
    }

    function showList() {
      stopTimer();
      const $list = el('div', { class: 'logic-teach-list' });
      LOGIC_TEACH_CHAPTERS.forEach((ch, i) => {
        const mine = ch.levels.includes(level);
        $list.appendChild(el('button', {
          class: 'logic-teach-chapter' + (mine ? ' is-mine' : ''),
          onclick: () => showChapter(i, 0)
        },
          el('span', { class: 'logic-teach-ch-emoji' }, ch.emoji),
          el('span', { class: 'logic-teach-ch-main' },
            el('span', { class: 'logic-teach-ch-title' }, zyText(`第 ${i + 1} 章・${ch.title}`)),
            el('span', { class: 'logic-teach-ch-age' }, ch.age + (mine ? '・⭐ 你現在適合' : ''))
          ),
          el('span', { class: 'logic-teach-ch-go' }, '▶')
        ));
      });
      App.setScreen([
        el('div', { class: 'question-card logic-teach-head' },
          el('div', { class: 'prompt' }, zyText('📚 先學推理，再打怪獸！')),
          el('div', { class: 'logic-teach-sub' }, zyText('每一章用動畫一步步教你看規律，最後有一題小練習。不扣血、不計分，慢慢學。'))
        ),
        $list,
        el('div', { class: 'btn-row' },
          el('button', { class: 'action-btn c-green', onclick: () => { stopTimer(); backToGame(); } }, zyText('🧠 回去玩圖形邏輯推演')),
          el('button', { class: 'action-btn c-blue', onclick: () => { stopTimer(); App.showLevel(level, 'brain'); } }, zyText('🧩 回腦力迷宮'))
        )
      ], { title: `${App.levelTitle()}｜先學推理` });
      App.onCleanup(stopTimer);
      if (isK && App.speak) App.speak('先學推理，再打怪獸！選一章開始學。');
    }

    function showChapter(ci, si) {
      stopTimer();
      const ch = LOGIC_TEACH_CHAPTERS[ci];
      const step = ch.steps[si];
      const isLast = si >= ch.steps.length - 1;

      const $stage = el('div', { class: 'logic-teach-stage' }, renderView(step.view));
      const $text = el('div', { class: 'logic-teach-text' }, zyText(step.text));
      const $dots = el('div', { class: 'logic-teach-dots' },
        ch.steps.map((_, i) => el('span', { class: 'logic-teach-dot' + (i === si ? ' is-on' : '') })));

      const $playBtn = el('button', { class: 'action-btn c-purple logic-teach-ctrl' }, '▶️ 自動播放');
      function setPlaying(on) {
        stopTimer();
        if (!on) { $playBtn.textContent = '▶️ 自動播放'; return; }
        playing = true;
        $playBtn.textContent = '⏸️ 暫停';
        timer = setInterval(() => {
          if (si < ch.steps.length - 1) showChapterKeepPlay(ci, si + 1);
          else { stopTimer(); $playBtn.textContent = '▶️ 自動播放'; }
        }, 3200);
      }
      function showChapterKeepPlay(nci, nsi) {
        const wasPlaying = playing;
        showChapter(nci, nsi);
        if (wasPlaying) {
          const btn = document.querySelector('.logic-teach-play');
          if (btn) btn.click();
        }
      }
      $playBtn.classList.add('logic-teach-play');
      $playBtn.addEventListener('click', () => setPlaying(!playing));

      const controls = [
        el('button', {
          class: 'action-btn c-blue logic-teach-ctrl', disabled: si === 0 ? true : null,
          onclick: () => showChapter(ci, si - 1)
        }, zyText('⬅️ 上一步')),
        $playBtn,
        el('button', {
          class: 'action-btn c-blue logic-teach-ctrl',
          onclick: () => showChapter(ci, 0)
        }, zyText('🔄 重播')),
        isLast
          ? el('button', { class: 'action-btn c-green logic-teach-ctrl', onclick: () => showPractice(ci) }, zyText('✏️ 小練習'))
          : el('button', { class: 'action-btn c-green logic-teach-ctrl', onclick: () => showChapter(ci, si + 1) }, zyText('下一步 ➡️'))
      ];
      if (App.speakBtn) {
        const $speak = App.speakBtn(() => step.text);
        if ($speak) controls.push($speak);
      }

      App.setScreen([
        el('div', { class: 'question-card logic-teach-card' },
          el('div', { class: 'logic-teach-chapter-tag' }, zyText(`${ch.emoji} 第 ${ci + 1} 章・${ch.title}（${ch.age}）`)),
          $stage,
          $text,
          $dots
        ),
        el('div', { class: 'btn-row logic-teach-controls' }, controls),
        el('div', { class: 'btn-row' },
          el('button', { class: 'action-btn c-orange', onclick: showList }, zyText('📚 回章節列表'))
        )
      ], { title: `${App.levelTitle()}｜先學推理` });
      App.onCleanup(stopTimer);
      if (isK && App.speak) App.speak(step.text);
    }

    function showPractice(ci) {
      stopTimer();
      const ch = LOGIC_TEACH_CHAPTERS[ci];
      const p = ch.practice;
      let done = false;
      const $stage = el('div', { class: 'logic-teach-stage' },
        p.matrix
          ? gridView({ cells: p.matrix.concat(['？']) })
          : seqView({ cells: p.cells.concat(['？']) }));
      const $fb = el('div');
      const $nextRow = el('div', { class: 'btn-row' });
      const hasNext = ci < LOGIC_TEACH_CHAPTERS.length - 1;

      function nextButtons() {
        $nextRow.innerHTML = '';
        if (hasNext) {
          $nextRow.appendChild(el('button', {
            class: 'action-btn c-green', onclick: () => showChapter(ci + 1, 0)
          }, zyText('➡️ 下一章')));
        }
        $nextRow.appendChild(el('button', {
          class: 'action-btn c-blue', onclick: showList
        }, zyText('📚 回章節列表')));
        $nextRow.appendChild(el('button', {
          class: 'action-btn c-orange', onclick: () => backToGame()
        }, zyText('🧠 去玩遊戲')));
      }

      const $opts = el('div', { class: 'options logic-opts logic-teach-opts' + (p.options.length === 3 ? ' cols-3' : '') });
      shuffle(p.options).forEach(opt => {
        const btn = el('button', { class: 'opt logic-opt' + ([...opt].length > 2 ? ' is-long' : '') }, logicGlyphNode(opt));
        btn.addEventListener('click', () => {
          if (done || btn.disabled) return;
          if (opt === p.answer) {
            done = true;
            btn.classList.add('correct');
            $opts.querySelectorAll('button').forEach(b => (b.disabled = true));
            if (App.confetti) App.confetti(30);
            if (App.sfx) App.sfx('good');
            $fb.innerHTML = '';
            $fb.innerHTML = '';
        $fb.appendChild(el('div', { class: 'feedback good' },
              el('div', null, zyText('🎉 答對了，你學會這一章了！')),
              el('span', { class: 'meaning' }, zyText(`💡 ${p.why}`))));
            nextButtons();
          } else {
            btn.classList.add('wrong');
            btn.disabled = true;
            if (App.sfx) App.sfx('bad');
            $fb.innerHTML = '';
            $fb.innerHTML = '';
        $fb.appendChild(el('div', { class: 'feedback bad' },
              zyText('😅 不是這個喔，想想剛剛學的規律，再試一次！')));
          }
        });
        $opts.appendChild(btn);
      });

      App.setScreen([
        el('div', { class: 'question-card logic-teach-card' },
          el('div', { class: 'logic-teach-chapter-tag' }, zyText(`${ch.emoji} 第 ${ci + 1} 章小練習`)),
          el('div', { class: 'prompt' }, zyText(`🧠 ${p.q}`)),
          $stage
        ),
        $opts,
        $fb,
        $nextRow,
        el('div', { class: 'btn-row' },
          el('button', { class: 'action-btn c-purple', onclick: () => showChapter(ci, 0) }, zyText('🔄 再看一次教學')),
          el('button', { class: 'action-btn c-blue', onclick: nextButtons }, zyText('⏭️ 跳過練習'))
        )
      ], { title: `${App.levelTitle()}｜先學推理` });
      App.onCleanup(stopTimer);
      if (isK && App.speak) App.speak(p.q);
    }

    App.onCleanup(stopTimer);
    showList();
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
    const $sudokuBanner = el('div', { class: 'sudoku-banner', html: window.svg3dImg ? window.svg3dImg('sudoku-bg', 'sudoku-bg-img') + window.svg3dImg('sudoku-wood', 'sudoku-wood-img') : '' });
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
        if (filled >= totalHoles || battle.isBossDead()) {
          $fb.innerHTML = '';
        $fb.appendChild(el('div', { class: 'feedback good' },
          filled >= totalHoles ? '🎉 整盤完成，太厲害了！' : '💥 怪獸血量扣光，提前獲勝！'));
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
      $sudokuBanner,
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


  /* ==================== 5. 七巧板 ==================== */
  // 用七巧板拼出目標圖案：點選（或拖曳）板片 → 點目標槽位吸附放下，旋轉鈕每次轉 45°。
  // Ollie 3～4 片大塊、珊珊 5 片、Vic 完整 7 片（大三角形×2＋中三角形＋小三角形×2＋正方形＋平行四邊形）。
  // 槽位以 [板片型, 中心x, 中心y, 角度] 定義（單位：小三角形直角邊＝1，角度為 45 的倍數）；
  // 每級 12 個圖形，經 smartShuffle 防重複；validateTangramFigure 驗證片數／套組上限／槽位不重疊，保證可完成。
  const TANGRAM_SQ2 = Math.SQRT2;
  function tangramTriPoints(leg) {
    const pts = [[0, 0], [leg, 0], [0, leg]];
    const cx = leg / 3, cy = leg / 3;
    return pts.map(([x, y]) => [x - cx, y - cy]);
  }
  const TANGRAM_PIECES = {
    L: { name: '大三角形', colorName: '紅色', color: '#ff6b6b', sym: 360, points: tangramTriPoints(2) },
    M: { name: '中三角形', colorName: '藍色', color: '#4dabf7', sym: 360, points: tangramTriPoints(TANGRAM_SQ2) },
    S: { name: '小三角形', colorName: '綠色', color: '#51cf66', sym: 360, points: tangramTriPoints(1) },
    Q: { name: '正方形', colorName: '黃色', color: '#ffd43b', sym: 90, points: [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]] },
    P: {
      name: '平行四邊形', colorName: '紫色', color: '#b197fc', sym: 180,
      points: [[0, 0], [TANGRAM_SQ2, 0], [TANGRAM_SQ2 * 1.5, TANGRAM_SQ2 / 2], [TANGRAM_SQ2 / 2, TANGRAM_SQ2 / 2]]
        .map(([x, y]) => [x - TANGRAM_SQ2 * 0.75, y - TANGRAM_SQ2 / 4])
    }
  };
  const TANGRAM_SET_MAX = { L: 2, M: 1, S: 2, Q: 1, P: 1 };
  const TANGRAM_FIGURES = {
    k: [
      { id: 'k-house', name: '房子', emoji: '🏠', slots: [['L', 0.333, 0.667, 90], ['L', -0.333, 1.333, 270], ['M', 0, -0.333, 45]] },
      { id: 'k-boat', name: '小船', emoji: '⛵', slots: [['L', -0.2, -0.35, 0], ['S', -1.35, 0.35, 180], ['P', 0, 1.35, 0]] },
      { id: 'k-fish', name: '小魚', emoji: '🐟', slots: [['M', 0.3, 0, 135], ['S', -0.27, 0, 315], ['S', 0.25, -1.3, 45]] },
      { id: 'k-tree', name: '大樹', emoji: '🌳', slots: [['L', 0, -0.55, 45], ['Q', 0, 0.6, 0], ['S', 1.3, 0.85, 45]] },
      { id: 'k-rocket', name: '火箭', emoji: '🚀', slots: [['L', 0, -0.65, 45], ['Q', 0, 0.85, 45], ['S', -1.15, 0.35, 225], ['S', 1.15, 0.35, 225]] },
      { id: 'k-cat', name: '貓咪', emoji: '🐱', slots: [['Q', 0, 0, 45], ['S', -0.72, -1.05, 45], ['S', 0.72, -1.05, 45], ['M', 0, 1.15, 225]] },
      { id: 'k-butterfly', name: '蝴蝶', emoji: '🦋', slots: [['L', -1, -0.35, 315], ['L', 1, -0.35, 135], ['Q', 0, 0.35, 0]] },
      { id: 'k-mushroom', name: '蘑菇', emoji: '🍄', slots: [['L', 0, -0.65, 45], ['Q', 0, 0.65, 45], ['S', -1.3, 0.95, 45]] },
      { id: 'k-umbrella', name: '雨傘', emoji: '☂️', slots: [['L', 0, -0.6, 45], ['P', 0.2, 0.95, 90], ['S', -1.15, 0.45, 225]] },
      { id: 'k-car', name: '汽車', emoji: '🚗', slots: [['P', 0, 0.55, 0], ['M', -0.25, -0.2, 45], ['S', -0.75, 1.25, 225], ['S', 0.75, 1.25, 225]] },
      { id: 'k-bird', name: '小鳥', emoji: '🐦', slots: [['M', 0.2, 0.3, 135], ['S', 0.75, -0.85, 45], ['S', -0.6, 0.3, 315], ['Q', 0.25, 1.65, 45]] },
      { id: 'k-flower', name: '花朵', emoji: '🌸', slots: [['Q', 0, 0, 45], ['S', 0, -1.05, 45], ['S', -1.05, 0.25, 315], ['M', 1.15, 0.25, 135]] },
    ],
    g12: [
      { id: 'g12-cat5', name: '貓咪', emoji: '🐱', slots: [['Q', 0, -0.35, 45], ['S', -0.72, -1.4, 45], ['S', 0.72, -1.4, 45], ['M', 0, 0.8, 225], ['P', 1.25, 0.95, 90]] },
      { id: 'g12-dog5', name: '小狗', emoji: '🐶', slots: [['Q', -0.95, -0.55, 0], ['S', -1.2, -1.45, 45], ['L', 0.9, 0.35, 90], ['M', 2, -0.65, 135], ['P', 0.5, 1.95, 0]] },
      { id: 'g12-rabbit5', name: '兔子', emoji: '🐰', slots: [['P', -0.55, -1.35, 90], ['M', 0.75, -1.25, 45], ['Q', 0, 0.35, 45], ['S', -0.75, 1.35, 225], ['S', 0.75, 1.35, 225]] },
      { id: 'g12-ship5', name: '帆船', emoji: '⛵', slots: [['P', 0, 1.25, 0], ['L', -0.2, -0.35, 0], ['S', -1.35, 0.35, 180], ['S', 0.65, -1.55, 45], ['Q', 0.85, 0.4, 0]] },
      { id: 'g12-house5', name: '房子', emoji: '🏠', slots: [['L', 0.333, 0.667, 90], ['L', -0.333, 1.333, 270], ['M', 0, -0.333, 45], ['S', 1.6, -1.3, 45], ['Q', -1.8, 1.55, 45]] },
      { id: 'g12-fish5', name: '熱帶魚', emoji: '🐠', slots: [['L', 0.35, 0, 135], ['M', -0.46, 0, 315], ['S', 0.35, -1.75, 45], ['S', 0.35, 1.75, 225], ['Q', 1.6, -1.1, 45]] },
      { id: 'g12-turtle5', name: '烏龜', emoji: '🐢', slots: [['L', 0, -0.35, 45], ['Q', 1.95, 0.15, 45], ['S', -0.8, 0.45, 225], ['S', 0.65, 0.45, 225], ['M', -1.75, -0.15, 315]] },
      { id: 'g12-rocket5', name: '火箭', emoji: '🚀', slots: [['M', 0, -1.35, 45], ['L', 0.333, -0.333, 90], ['L', -0.333, 0.333, 270], ['S', -1.25, 1.35, 225], ['S', 1.25, 1.35, 225]] },
      { id: 'g12-castle5', name: '城堡', emoji: '🏰', slots: [['L', -1.45, -0.15, 45], ['L', 1.45, -0.15, 45], ['Q', 0, 0.85, 0], ['S', 0, -0.75, 45], ['P', 0, 1.75, 0]] },
      { id: 'g12-plane5', name: '飛機', emoji: '✈️', slots: [['P', 0, 0.25, 0], ['L', -0.25, -0.65, 45], ['S', -1.8, 0.25, 315], ['Q', 1.55, 0.25, 45], ['M', 0.15, 0.95, 225]] },
      { id: 'g12-penguin5', name: '企鵝', emoji: '🐧', slots: [['L', 0, -0.55, 45], ['Q', 0, 0.65, 45], ['S', -1.15, 0.75, 315], ['S', 1.15, 0.75, 135], ['M', 0, 1.85, 225]] },
      { id: 'g12-tree5', name: '松樹', emoji: '🌲', slots: [['M', 0, -1.65, 45], ['L', 0, -0.25, 45], ['Q', 0, 0.85, 0], ['S', -1.3, 1.05, 45], ['S', 1.3, 1.05, 45]] },
    ],
    g3: [
      { id: 'g3-castle7', name: '城堡', emoji: '🏰', slots: [['L', -1.45, -0.15, 45], ['L', 1.45, -0.15, 45], ['M', 0, -1.05, 45], ['Q', 0, 0.85, 0], ['P', 0, 1.75, 0], ['S', -1.85, 1.35, 45], ['S', 1.85, 1.35, 45]] },
      { id: 'g3-ship7', name: '帆船', emoji: '⛵', slots: [['P', 0, 1, 0], ['L', 0, 1.85, 225], ['L', -0.4, -0.55, 0], ['M', 1.25, 0.05, 90], ['S', 0.35, -1.85, 45], ['S', -1.85, 2.15, 45], ['Q', 2.05, -1.45, 45]] },
      { id: 'g3-cat7', name: '貓咪', emoji: '🐱', slots: [['Q', -0.75, -0.65, 45], ['S', -1.47, -1.7, 45], ['S', -0.03, -1.7, 45], ['L', 1.2333, 0.5667, 90], ['L', 0.5667, 1.2333, 270], ['M', 2.35, 0.35, 135], ['P', 0.9, 2.35, 0]] },
      { id: 'g3-dog7', name: '小狗', emoji: '🐶', slots: [['Q', -1.15, -0.55, 0], ['S', -1.4, -1.45, 45], ['S', -2.05, -0.35, 315], ['L', 0.7833, 0.3167, 90], ['L', 0.1167, 0.9833, 270], ['M', 1.95, -0.55, 135], ['P', 0.45, 2.05, 0]] },
      { id: 'g3-rabbit7', name: '兔子', emoji: '🐰', slots: [['P', -0.55, -1.55, 90], ['M', 0.7, -1.35, 45], ['Q', 0, -0.15, 45], ['L', 0.4833, 1.4167, 90], ['L', -0.1833, 2.0833, 270], ['S', -0.55, 3.05, 225], ['S', 0.85, 3.05, 225]] },
      { id: 'g3-rocket7', name: '火箭', emoji: '🚀', slots: [['M', 0, -1.35, 45], ['L', 0.333, -0.333, 90], ['L', -0.333, 0.333, 270], ['S', -1.25, 1.35, 225], ['S', 1.25, 1.35, 225], ['Q', 0, 1.85, 45], ['P', 0, 2.95, 0]] },
      { id: 'g3-house7', name: '房子和樹', emoji: '🏡', slots: [['L', -0.667, 0.667, 90], ['L', -1.333, 1.333, 270], ['M', -1, -0.333, 45], ['Q', 1.85, 1.35, 0], ['P', 1.85, -0.25, 90], ['S', 0.75, -0.55, 45], ['S', 2.95, -0.55, 45]] },
      { id: 'g3-fish7', name: '大魚', emoji: '🐟', slots: [['L', 0.8833, -0.3333, 90], ['L', 0.2167, 0.3333, 270], ['M', 2.05, 0, 135], ['S', -0.85, 0, 315], ['S', 0.55, -1.35, 45], ['Q', 2.35, -1.45, 45], ['P', 0.55, 1.45, 0]] },
      { id: 'g3-bird7', name: '小鳥', emoji: '🐦', slots: [['L', -0.2, 0.2, 45], ['M', 0.95, -0.85, 45], ['S', 2.2, -0.95, 135], ['S', -1.75, 0.35, 315], ['L', -0.2, 1.25, 225], ['Q', 1.55, 1.35, 45], ['P', 0.35, 2.65, 0]] },
      { id: 'g3-car7', name: '汽車', emoji: '🚗', slots: [['L', -0.5167, 0.3167, 90], ['L', -1.1833, 0.9833, 270], ['M', -0.85, -0.75, 45], ['Q', 0.85, 0.85, 0], ['P', 2.42, 1.15, 0], ['S', -1.05, 2.2, 45], ['S', 0.85, 2.2, 45]] },
      { id: 'g3-person7', name: '小人', emoji: '🧍', slots: [['Q', 0, -1.55, 45], ['L', 0.3333, -0.0833, 90], ['L', -0.3333, 0.5833, 270], ['M', -1.45, -0.25, 315], ['P', 1.35, -0.15, 90], ['S', -0.75, 1.65, 225], ['S', 0.75, 1.65, 225]] },
      { id: 'g3-butterfly7', name: '蝴蝶', emoji: '🦋', slots: [['L', -1, -0.35, 315], ['L', 1, -0.35, 135], ['S', 0, -1.95, 45], ['Q', 0, 0.15, 0], ['P', 0, 1.75, 90], ['M', -1.35, 1.65, 225], ['S', 1.15, 1.65, 225]] },
    ],
  };

  // 槽位／板片多邊形（中心 x,y、角度 rot；flip 為平行四邊形鏡射，圖形庫目前未使用）
  function tangramPolygon(type, x, y, rot, flip) {
    const a = (rot || 0) * Math.PI / 180;
    const c = Math.cos(a), s = Math.sin(a);
    return TANGRAM_PIECES[type].points.map(([px, py]) => {
      const fx = flip ? -px : px;
      return [x + fx * c - py * s, y + fx * s + py * c];
    });
  }
  function tangramPolyArea(poly) {
    let sum = 0;
    for (let i = 0; i < poly.length; i++) {
      const [x1, y1] = poly[i];
      const [x2, y2] = poly[(i + 1) % poly.length];
      sum += x1 * y2 - x2 * y1;
    }
    return Math.abs(sum) / 2;
  }
  // 兩凸多邊形重疊面積（Sutherland–Hodgman 裁剪），供圖形定義驗證
  function tangramOverlapArea(subject, clipper) {
    const signed = p => p.reduce((acc, pt, i) => {
      const q = p[(i + 1) % p.length];
      return acc + pt[0] * q[1] - q[0] * pt[1];
    }, 0) / 2;
    const clip = signed(clipper) < 0 ? clipper.slice().reverse() : clipper;
    let out = subject.slice();
    for (let i = 0; i < clip.length && out.length; i++) {
      const a = clip[i], b = clip[(i + 1) % clip.length];
      const side = p => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
      const input = out; out = [];
      for (let j = 0; j < input.length; j++) {
        const cur = input[j], prev = input[(j + input.length - 1) % input.length];
        const dc = side(cur), dp = side(prev);
        const inter = () => {
          const t = dp / (dp - dc);
          return [prev[0] + t * (cur[0] - prev[0]), prev[1] + t * (cur[1] - prev[1])];
        };
        if (dc >= -1e-9) { if (dp < -1e-9) out.push(inter()); out.push(cur); }
        else if (dp >= -1e-9) out.push(inter());
      }
    }
    return out.length > 2 ? tangramPolyArea(out) : 0;
  }
  // 驗證一個圖形可完成：片數符合難度、每種板不超過一副七巧板、槽位角度合法且互不重疊
  function validateTangramFigure(fig, level) {
    const errors = [];
    if (!fig || !Array.isArray(fig.slots) || !fig.slots.length) return ['no slots'];
    const n = fig.slots.length;
    if (level === 'k' && (n < 3 || n > 4)) errors.push(`k pieces ${n}`);
    if (level === 'g12' && n !== 5) errors.push(`g12 pieces ${n}`);
    if (level === 'g3' && n !== 7) errors.push(`g3 pieces ${n}`);
    const counts = {};
    const polys = [];
    fig.slots.forEach((slot, i) => {
      const [type, x, y, rot, flip] = slot;
      if (!TANGRAM_PIECES[type]) { errors.push(`slot ${i} bad type ${type}`); return; }
      counts[type] = (counts[type] || 0) + 1;
      if (![x, y, rot].every(Number.isFinite)) errors.push(`slot ${i} bad numbers`);
      if (((rot % 45) + 45) % 45 !== 0) errors.push(`slot ${i} rot ${rot}`);
      polys.push(tangramPolygon(type, x, y, rot, flip));
    });
    Object.keys(counts).forEach(type => {
      if (counts[type] > TANGRAM_SET_MAX[type]) errors.push(`too many ${type}`);
    });
    if (level === 'g3') {
      Object.keys(TANGRAM_SET_MAX).forEach(type => {
        if (counts[type] !== TANGRAM_SET_MAX[type]) errors.push(`g3 set ${type}=${counts[type] || 0}`);
      });
    }
    for (let i = 0; i < polys.length; i++) {
      for (let j = i + 1; j < polys.length; j++) {
        const ov = tangramOverlapArea(polys[i], polys[j]);
        if (ov > 0.02) errors.push(`slots ${i}/${j} overlap ${ov.toFixed(3)}`);
      }
    }
    return errors;
  }
  function tangramAngleMatches(type, pieceRot, slotRot) {
    const sym = TANGRAM_PIECES[type].sym;
    const diff = ((pieceRot - slotRot) % sym + sym) % sym;
    return diff === 0;
  }

  function startTangram() {
    const level = App.state.level;
    const figures = TANGRAM_FIGURES[level] || TANGRAM_FIGURES.g12;
    const fig = App.smartShuffle('tangram_' + level, figures, f => f.id)[0];
    const total = fig.slots.length;
    const battle = App.createBattle({ bossMaxHp: total });
    const monster = battle.monster();
    const snapTol = level === 'k' ? 1.05 : (level === 'g12' ? 0.9 : 0.8);

    // 板片：與槽位同型同數，順序洗牌；起始角度與目標錯開（Ollie 錯開較少、偶爾已對好）
    const pieces = shuffle(fig.slots.map((slot, i) => {
      const type = slot[0];
      const sym = TANGRAM_PIECES[type].sym;
      const offsets = (level === 'k' ? [0, 90, 180, 270] : [45, 90, 135, 180, 225, 270, 315])
        .filter(o => o % sym !== 0 || o === 0);
      const offset = offsets[Math.floor(Math.random() * offsets.length)];
      return { id: i, type, rot: ((slot[3] + offset) % 360 + 360) % 360, flip: slot[4] || 0, placed: false };
    }));
    const slotFilled = fig.slots.map(() => false);
    let placed = 0, mistakes = 0, ended = false;
    let selectedId = pieces.length ? pieces[0].id : null;
    let finishTimer = null, hintTimer = null, dragState = null;

    const promptText = `用七巧板拼出「${fig.emoji} ${fig.name}」！點一塊板，再點圖案裡的位置放下去，方向不對就按轉一轉。`;
    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $fb = el('div');
    const $tray = el('div', { class: 'tangram-tray' });
    const $rotateBtn = el('button', { class: 'action-btn c-purple tangram-rotate', type: 'button' }, '↻ 轉一轉');
    const pieceBtns = {};
    const slotEls = [];

    // 目標板 SVG：依圖形範圍自動縮放，槽位為灰色虛線框，吸附判定以槽位中心距離為準（寬容）
    const allPts = fig.slots.flatMap(slot => tangramPolygon(slot[0], slot[1], slot[2], slot[3], slot[4]));
    const minX = Math.min(...allPts.map(p => p[0])) - 0.35;
    const maxX = Math.max(...allPts.map(p => p[0])) + 0.35;
    const minY = Math.min(...allPts.map(p => p[1])) - 0.35;
    const maxY = Math.max(...allPts.map(p => p[1])) + 0.35;
    const viewBox = `${minX} ${minY} ${maxX - minX} ${maxY - minY}`;
    const slotSvg = fig.slots.map((slot, i) => {
      const pts = tangramPolygon(slot[0], slot[1], slot[2], slot[3], slot[4])
        .map(([x, y]) => `${x.toFixed(3)},${y.toFixed(3)}`).join(' ');
      return `<polygon class="tangram-slot" data-slot-index="${i}" points="${pts}"></polygon>`;
    }).join('');
    const $board = el('div', {
      class: 'tangram-board',
      html: `<svg class="tangram-svg" viewBox="${viewBox}" role="img" aria-label="七巧板目標圖案 ${fig.name}">${slotSvg}</svg>`
    });
    const $svg = $board.querySelector('svg');
    $svg.querySelectorAll('.tangram-slot').forEach(node => {
      slotEls[Number(node.getAttribute('data-slot-index'))] = node;
    });

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $score.textContent = `🧩 拼好 ${placed} / ${total} 片`;
    }
    function feedback(kind, text) {
      $fb.innerHTML = '';
      $fb.appendChild(el('div', { class: `feedback ${kind}` }, text));
    }
    function selectedPiece() {
      return pieces.find(p => p.id === selectedId && !p.placed) || null;
    }
    function pieceSvg(piece) {
      const pts = tangramPolygon(piece.type, 0, 0, piece.rot, piece.flip)
        .map(([x, y]) => `${x.toFixed(3)},${y.toFixed(3)}`).join(' ');
      const ptsSh = tangramPolygon(piece.type, 0.07, 0.09, piece.rot, piece.flip).map(([x, y]) => `${x.toFixed(3)},${y.toFixed(3)}`).join(' '); return `<svg viewBox="-1.65 -1.65 3.3 3.3" aria-hidden="true"><polygon points="${ptsSh}" fill="rgba(0,0,0,0.4)" stroke-linejoin="round"></polygon><polygon points="${pts}" fill="${TANGRAM_PIECES[piece.type].color}" stroke="#1b2230" stroke-width="0.09" stroke-linejoin="round"></polygon><polygon points="${pts}" fill="url(#tangramGloss)" opacity="0.35"></polygon><defs><linearGradient id="tangramGloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="0.45" stop-color="#ffffff" stop-opacity="0"/><stop offset="1" stop-color="#000000" stop-opacity="0.35"/></linearGradient></defs></svg>`;
    }
    function renderTray() {
      $tray.innerHTML = '';
      pieces.forEach(piece => {
        const meta = TANGRAM_PIECES[piece.type];
        const btn = el('button', {
          type: 'button',
          class: 'tangram-piece' + (piece.id === selectedId && !piece.placed ? ' is-selected' : '') + (piece.placed ? ' is-placed' : ''),
          'data-piece-id': piece.id,
          'aria-label': `${meta.colorName}${meta.name}`,
          html: pieceSvg(piece)
        });
        btn.disabled = piece.placed;
        btn.addEventListener('click', () => {
          if (dragState && dragState.moved) return;
          selectPiece(piece.id, true);
        });
        btn.addEventListener('pointerdown', e => startDrag(e, piece));
        pieceBtns[piece.id] = btn;
        $tray.appendChild(btn);
      });
    }
    function selectPiece(id, announce) {
      if (ended) return;
      const piece = pieces.find(p => p.id === id && !p.placed);
      if (!piece) return;
      selectedId = id;
      renderTray();
      if (announce) {
        const meta = TANGRAM_PIECES[piece.type];
        feedback('', `選了${meta.colorName}${meta.name}！點圖案裡的位置放下去，或按「↻ 轉一轉」換方向。`);
        App.sfx('flip');
      }
    }
    function finish() {
      if (ended) return;
      ended = true;
      const lost = battle.isHeroDead();
      App.showResult({
        emoji: lost ? '💀' : '🏆',
        title: lost
          ? `被 LV.${monster.tier} ${monster.zh} 打敗了！`
          : `七巧板大師！拼出${fig.emoji} ${fig.name}，打倒 LV.${monster.tier} ${monster.zh}！`,
        score: `${fig.emoji} ${fig.name}拼好 ${placed} / ${total} 片（失誤 ${mistakes} 次・剩餘 ${battle.heroHp()} ❤️）`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: startTangram
      });
    }
    function attemptPlace(slotIndex) {
      if (ended || slotIndex == null || slotFilled[slotIndex]) return;
      const piece = selectedPiece();
      if (!piece) {
        feedback('bad', '先點下面一塊七巧板，再點圖案裡的位置喔！');
        return;
      }
      const slot = fig.slots[slotIndex];
      const meta = TANGRAM_PIECES[piece.type];
      if (piece.type !== slot[0]) {
        mistakes++;
        const node = slotEls[slotIndex];
        node.classList.remove('is-wrong');
        void node.getBoundingClientRect;
        node.classList.add('is-wrong');
        battle.hitHero();
        updateHud();
        feedback('bad', `😅 這塊${meta.name}的形狀和虛線框不一樣，換一塊試試！被 ${monster.zh} 咬一口 (-${battle.bossAtk()} ❤️)`);
        if (battle.isHeroDead()) finishTimer = setTimeout(finish, 1100);
        return;
      }
      if (!tangramAngleMatches(piece.type, piece.rot, slot[3]) || (piece.flip || 0) !== (slot[4] || 0)) {
        const node = slotEls[slotIndex];
        node.classList.add('is-angle');
        clearTimeout(hintTimer);
        hintTimer = setTimeout(() => node.classList.remove('is-angle'), 1600);
        feedback('bad', `👍 形狀對了！按「↻ 轉一轉」，讓${meta.name}的方向和虛線框一樣再放。`);
        App.sfx('flip');
        return;
      }
      // 放對：吸附鎖定、攻擊怪獸、自動選下一塊
      slotFilled[slotIndex] = true;
      piece.placed = true;
      placed++;
      const node = slotEls[slotIndex];
      node.classList.remove('is-wrong', 'is-angle', 'is-hint');
      node.classList.add('is-filled');
      node.setAttribute('fill', meta.color);
      battle.hitBoss();
      App.confetti(16);
      updateHud();
      const next = pieces.find(p => !p.placed);
      selectedId = next ? next.id : null;
      renderTray();
      if (placed >= total || battle.isBossDead()) {
        feedback('good', placed >= total
          ? `🎉 拼好了！${fig.emoji} ${fig.name}完成，太厲害了！`
          : '💥 怪獸血量扣光，提前獲勝！');
        finishTimer = setTimeout(finish, 1000);
      } else {
        feedback('good', `🎉 放對了！還剩 ${total - placed} 片，繼續拼出${fig.emoji} ${fig.name}！`);
      }
    }
    // 點板面：換算座標找最近的未填槽位（距離寬容）；座標不可用時退回事件目標的槽位
    function boardPointFromEvent(e) {
      const rect = $svg.getBoundingClientRect();
      if (!rect.width || !rect.height || e.clientX == null) return null;
      const scale = Math.min(rect.width / (maxX - minX), rect.height / (maxY - minY));
      const drawnW = (maxX - minX) * scale, drawnH = (maxY - minY) * scale;
      const offX = rect.left + (rect.width - drawnW) / 2;
      const offY = rect.top + (rect.height - drawnH) / 2;
      return [minX + (e.clientX - offX) / scale, minY + (e.clientY - offY) / scale];
    }
    function nearestSlot(point) {
      if (!point) return null;
      let best = null, bestDist = Infinity;
      fig.slots.forEach((slot, i) => {
        if (slotFilled[i]) return;
        const d = Math.hypot(point[0] - slot[1], point[1] - slot[2]);
        if (d < bestDist) { bestDist = d; best = i; }
      });
      return bestDist <= snapTol ? best : null;
    }
    $svg.addEventListener('click', e => {
      const point = boardPointFromEvent(e);
      let idx = nearestSlot(point);
      if (idx == null && e.target && e.target.getAttribute) {
        const raw = e.target.getAttribute('data-slot-index');
        if (raw != null) idx = Number(raw);
      }
      if (idx != null) attemptPlace(idx);
      else if (!ended) feedback('bad', '點虛線框裡面的位置，板片就會吸附過去喔！');
    });

    // 拖曳：按住板片拖到圖案上放開，靠近槽位中心即吸附判定；輕點則只是選取
    function startDrag(e, piece) {
      if (ended || piece.placed || e.pointerType === 'mouse' && e.button !== 0) return;
      selectPiece(piece.id, false);
      const ghost = el('div', { class: 'tangram-ghost', html: pieceSvg(piece) });
      dragState = { piece, ghost, startX: e.clientX, startY: e.clientY, moved: false };
      const move = ev => {
        if (!dragState) return;
        if (Math.hypot(ev.clientX - dragState.startX, ev.clientY - dragState.startY) > 8) {
          if (!dragState.moved) document.body.appendChild(ghost);
          dragState.moved = true;
        }
        if (dragState.moved) {
          ghost.style.left = `${ev.clientX}px`;
          ghost.style.top = `${ev.clientY}px`;
        }
      };
      const up = ev => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        const wasMoved = dragState && dragState.moved;
        if (ghost.parentNode) ghost.remove();
        if (wasMoved) {
          const idx = nearestSlot(boardPointFromEvent(ev));
          if (idx != null) attemptPlace(idx);
          else feedback('', '把板片拖到虛線框附近放開，就會吸附過去喔！');
          setTimeout(() => { dragState = null; }, 0);
        } else {
          dragState = null;
        }
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    }

    $rotateBtn.addEventListener('click', () => {
      if (ended) return;
      const piece = selectedPiece() || pieces.find(p => !p.placed);
      if (!piece) return;
      selectedId = piece.id;
      piece.rot = (piece.rot + 45) % 360;
      renderTray();
      App.sfx('flip');
      const meta = TANGRAM_PIECES[piece.type];
      feedback('', `${meta.colorName}${meta.name}轉好了！看看方向和虛線框一樣了嗎？`);
    });

    // 放大鏡道具：提示一片該放哪（選好對應板片並閃爍目標槽位，不直接放下）
    if (battle.setOptionHintFn) {
      battle.setOptionHintFn(() => {
        if (ended) return false;
        const slotIndex = fig.slots.findIndex((slot, i) => !slotFilled[i]);
        if (slotIndex < 0) return false;
        const slot = fig.slots[slotIndex];
        const piece = pieces.find(p => !p.placed && p.type === slot[0] &&
          tangramAngleMatches(p.type, p.rot, slot[3])) || pieces.find(p => !p.placed && p.type === slot[0]);
        if (!piece) return false;
        selectedId = piece.id;
        renderTray();
        const node = slotEls[slotIndex];
        node.classList.add('is-hint');
        if (pieceBtns[piece.id]) pieceBtns[piece.id].classList.add('is-hint');
        clearTimeout(hintTimer);
        hintTimer = setTimeout(() => {
          node.classList.remove('is-hint');
          if (pieceBtns[piece.id]) pieceBtns[piece.id].classList.remove('is-hint');
        }, 2600);
        const meta = TANGRAM_PIECES[piece.type];
        feedback('good', `🔍 提示：${meta.colorName}${meta.name}要放在閃光的虛線框，方向轉到一樣再點下去！`);
        return true;
      });
    }

    const $card = el('div', { class: `question-card tangram-card level-${level}` },
      el('div', { class: 'prompt tangram-prompt' }, `🧩 ${promptText}`),
      $board,
      el('div', { class: 'tangram-tray-label' }, '👇 點一塊七巧板（也可以拖過去）'),
      $tray,
      el('div', { class: 'tangram-actions' }, $rotateBtn)
    );
    if (level === 'k' && App.speakBtn) {
      const $speak = App.speakBtn(() => promptText);
      if ($speak) $card.appendChild($speak);
    }

    renderTray();
    updateHud();
    App.setScreen([
      el('div', { class: 'hud' }, $progress, $score),
      battle.el,
      $card,
      $fb
    ], { title: `${App.levelTitle()}｜七巧板` });
    feedback('', `拼出${fig.emoji} ${fig.name}，打倒 ${monster.zh}！`);
    if (level === 'k' && App.speak) App.speak(promptText);
    App.onCleanup(() => {
      clearTimeout(finishTimer);
      clearTimeout(hintTimer);
      if (dragState && dragState.ghost.parentNode) dragState.ghost.remove();
      dragState = null;
    });
  }


  /* ==================== 6. 節奏大師 ==================== */
  // 聽怪獸打鼓，跟著拍：先按「聽怪獸打鼓」播放示範（WebAudio 合成鼓聲，無外部音檔；
  // 開始鈕同時是 iOS 解鎖 AudioContext 的使用者手勢），聽完按「換我拍」，
  // 兩下預備拍後點大鼓跟拍。拍對整首攻擊怪獸；拍錯／漏拍扣血，可重聽示範再試。
  // Ollie 2～3 拍慢速＋節拍點圖示＋注音朗讀；珊珊 4 拍含休止符；Vic 8 拍含切分／附點。
  // 放大鏡道具：放慢重播示範＋顯示完整節拍點（含休止位置），該首跟拍也用慢速。
  const RHYTHM_CONFIG = {
    k:   { rounds: 5, beatMs: 820, windowMs: 360 },
    g12: { rounds: 6, beatMs: 640, windowMs: 270 },
    g3:  { rounds: 5, beatMs: 560, windowMs: 230 }
  };

  // 節奏型態庫（程式生成、每級至少 20 種，smartShuffle 防重複）：
  // beats 為拍點位置（單位：拍，第一拍固定在 0），accent 為重音拍序號。
  function buildRhythmPatterns() {
    const lib = { k: [], g12: [], g3: [] };
    // Ollie：2～3 拍、間隔 1～3 拍共 12 種拍點 × 2 種重音位置（第一拍／最後一拍）＝ 24 種
    const kTimings = [];
    [1, 2, 3].forEach(g => kTimings.push([0, g]));
    [1, 2, 3].forEach(g1 => [1, 2, 3].forEach(g2 => kTimings.push([0, g1, g1 + g2])));
    kTimings.forEach(beats => {
      [0, beats.length - 1].forEach(accent => {
        lib.k.push({ id: `k-${beats.join('-')}-a${accent}`, beats, accent });
      });
    });
    // 珊珊：4 拍、間隔 1～3 拍、至少一個間隔 >1（休止符）、總長 ≤7 拍，共 22 種
    [1, 2, 3].forEach(g1 => [1, 2, 3].forEach(g2 => [1, 2, 3].forEach(g3 => {
      const gaps = [g1, g2, g3];
      if (!gaps.some(g => g > 1)) return;
      if (g1 + g2 + g3 > 7) return;
      const beats = [0, g1, g1 + g2, g1 + g2 + g3];
      lib.g12.push({ id: `g12-${beats.join('-')}`, beats, accent: 0 });
    })));
    // Vic：8 拍、間隔 0.5～2 拍（半拍網格），至少 2 個切分拍點（落在半拍）
    // 且至少一個附點間隔（1.5 拍），總長 6.5～9 拍、結尾落在整拍；種子亂數生成 32 種不重複
    const rng = sudokuRng(20261223);
    const gapPool = [0.5, 1, 1, 1, 1.5, 1.5, 2];
    const seenKeys = new Set();
    let guard = 0;
    while (lib.g3.length < 32 && guard++ < 20000) {
      const gaps = Array.from({ length: 7 }, () => gapPool[Math.floor(rng() * gapPool.length)]);
      const beats = [0];
      gaps.forEach(g => beats.push(beats[beats.length - 1] + g));
      const span = beats[beats.length - 1];
      if (span < 6.5 || span > 9 || span % 1 !== 0) continue;
      if (beats.filter(b => b % 1 === 0.5).length < 2) continue;
      if (!gaps.includes(1.5)) continue;
      let runHalf = 0, tooDense = false;
      gaps.forEach(g => { runHalf = g === 0.5 ? runHalf + 1 : 0; if (runHalf > 2) tooDense = true; });
      if (tooDense) continue;
      const key = beats.join('-');
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      lib.g3.push({ id: `g3-${key.replace(/\./g, '_')}`, beats, accent: 0 });
    }
    return lib;
  }
  const RHYTHM_PATTERNS = buildRhythmPatterns();

  // 驗證一個節奏型態符合難度規格（拍數／休止／切分／附點），回傳錯誤清單（空＝合格）
  function validateRhythmPattern(pat, level) {
    const errors = [];
    if (!pat || !Array.isArray(pat.beats) || !pat.beats.length) return ['no beats'];
    const beats = pat.beats;
    const gaps = beats.slice(1).map((b, i) => b - beats[i]);
    if (beats[0] !== 0) errors.push('first beat not 0');
    if (gaps.some(g => g <= 0)) errors.push('beats not increasing');
    if (!(pat.accent >= 0 && pat.accent < beats.length)) errors.push('bad accent');
    if (level === 'k') {
      if (beats.length < 2 || beats.length > 3) errors.push(`k hits ${beats.length}`);
      if (beats.some(b => b % 1 !== 0)) errors.push('k offbeat');
      if (gaps.some(g => g < 1 || g > 3)) errors.push('k gap');
    } else if (level === 'g12') {
      if (beats.length !== 4) errors.push(`g12 hits ${beats.length}`);
      if (beats.some(b => b % 1 !== 0)) errors.push('g12 offbeat');
      if (!gaps.some(g => g > 1)) errors.push('g12 no rest');
      if (beats[beats.length - 1] > 7) errors.push('g12 too long');
    } else if (level === 'g3') {
      if (beats.length !== 8) errors.push(`g3 hits ${beats.length}`);
      if (beats.some(b => (b * 2) % 1 !== 0)) errors.push('g3 off grid');
      if (beats.filter(b => b % 1 === 0.5).length < 2) errors.push('g3 syncopation');
      if (!gaps.includes(1.5)) errors.push('g3 no dotted gap');
      if (gaps.some(g => g < 0.5 || g > 2)) errors.push('g3 gap');
    }
    return errors;
  }

  // 判定一次敲擊：找時間窗內最近的未命中拍點（純函式，可測）
  function rhythmJudgeTap(beatsMs, tapMs, windowMs, used) {
    let best = -1, bestErr = Infinity;
    beatsMs.forEach((t, i) => {
      if (used && used[i]) return;
      const err = tapMs - t;
      if (Math.abs(err) <= windowMs && Math.abs(err) < Math.abs(bestErr)) { best = i; bestErr = err; }
    });
    return best < 0 ? null : { index: best, errorMs: bestErr };
  }
  // 判定整首：逐次敲擊配對拍點，回傳命中／漏拍／多拍（純函式，可測）
  function rhythmEvaluate(beatsMs, tapsMs, windowMs) {
    const used = beatsMs.map(() => false);
    const errors = beatsMs.map(() => null);
    const extra = [];
    (tapsMs || []).forEach(tap => {
      const hit = rhythmJudgeTap(beatsMs, tap, windowMs, used);
      if (hit) { used[hit.index] = true; errors[hit.index] = hit.errorMs; }
      else extra.push(tap);
    });
    const missed = beatsMs.map((_, i) => i).filter(i => !used[i]);
    return { hits: beatsMs.length - missed.length, missed, extra, errors };
  }

  // 鼓聲合成（WebAudio，無外部檔）：低音鼓膜振盪＋噪音敲擊；ctx 跨局共用，
  // 必須在使用者手勢（開始／換我拍按鈕）裡建立或 resume，iOS 才會出聲。
  let rhythmCtx = null, rhythmNoiseBuf = null;
  function ensureRhythmAudio() {
    if (App.state.sound === false) return Promise.resolve(null);
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return Promise.resolve(null);
      rhythmCtx = rhythmCtx || new AC();
      if (rhythmCtx.state === 'suspended' && rhythmCtx.resume) {
        const p = rhythmCtx.resume();
        if (p && p.then) return p.then(() => rhythmCtx).catch(() => rhythmCtx);
      }
      return Promise.resolve(rhythmCtx);
    } catch (e) {
      return Promise.resolve(null);
    }
  }

  function startRhythmMaster() {
    const level = App.state.level;
    const cfg = RHYTHM_CONFIG[level] || RHYTHM_CONFIG.g12;
    const queue = App.smartShuffle('rhythmMaster_' + level, RHYTHM_PATTERNS[level] || RHYTHM_PATTERNS.g12, p => p.id)
      .slice(0, cfg.rounds);
    const battle = App.createBattle({ bossMaxHp: cfg.rounds });
    const monster = battle.monster();

    let roundIdx = 0, correct = 0, mistakes = 0, ended = false;
    let phase = 'ready'; // ready → demo → awaitEcho → countin → echo → (下一首 ready / failed)
    let pattern = queue[0];
    let hintMode = false;        // 放大鏡：顯示完整節拍點
    let currentBeatMs = cfg.beatMs; // 本首示範速度（放慢重播時跟拍也用慢速）
    let expectedMs = [], usedBeats = [], hitErrors = [], extraTaps = 0, lastTapAt = 0;
    let hist = null;
    const history = [];
    let seq = 0;                 // 失效舊的非同步排程（換階段／離開畫面）
    let timers = [];
    let sources = [];

    const promptText = level === 'k'
      ? '聽怪獸打鼓，跟著拍！你是小鼓手，聽完拍一樣！'
      : (level === 'g12'
        ? '怪獸先打鼓，你是小鼓手！聽完後跟著拍一模一樣，有休止符、怪獸沒打鼓的地方不要拍喔！'
        : '怪獸先打鼓，你是小鼓手！聽完後跟著拍一模一樣，這首有切分音和附點節奏，仔細聽拍點落在哪裡！');

    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $fb = el('div');
    const $phase = el('div', { class: 'rhythm-phase' });
    const $dots = el('div', { class: 'rhythm-dots' });
    const $listenBtn = el('button', { class: 'action-btn c-purple rhythm-action', type: 'button' }, '▶️ 聽怪獸打鼓');
    const $echoBtn = el('button', { class: 'action-btn c-green rhythm-action', type: 'button' }, '🥁 換我拍！');
    const $drumBtn = el('button', {
      class: 'rhythm-drum', type: 'button', 'aria-label': '大鼓，拍這裡跟著節奏打',
      html: '<span class="rhythm-drum-emoji">🥁</span><span class="rhythm-drum-label">拍！</span>'
    });
    let hitDotEls = [];

    function nowMs() {
      return (window.performance && performance.now) ? performance.now() : Date.now();
    }
    function later(fn, ms) {
      const id = setTimeout(fn, ms);
      timers.push(id);
      return id;
    }
    function clearTimers() {
      timers.forEach(clearTimeout);
      timers = [];
    }
    function cancelSounds() {
      sources.slice().forEach(src => { try { src.stop(); } catch (e) { /* 已結束 */ } });
      sources = [];
    }
    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $score.textContent = `🎵 拍對 ${correct} / ${cfg.rounds} 首`;
    }
    function feedback(kind, text) {
      $fb.innerHTML = '';
      $fb.appendChild(el('div', { class: `feedback ${kind}` }, text));
    }
    function patternText(pat) {
      const step = level === 'g3' ? 0.5 : 1;
      const last = pat.beats[pat.beats.length - 1];
      let s = '';
      for (let pos = 0; pos <= last + 1e-9; pos += step) {
        if (pat.beats.some(b => Math.abs(b - pos) < 1e-9)) s += '●';
        else s += (pos % 1 === 0 ? '○' : '·');
      }
      return s;
    }

    // 節拍點圖示：Ollie 與放大鏡提示時顯示完整拍點位置（含休止○），
    // 珊珊／Vic 平常只顯示拍數圓點（靠耳朵聽間隔），示範時依序閃爍、跟拍時逐顆點亮。
    function renderDots() {
      $dots.innerHTML = '';
      hitDotEls = [];
      const timing = level === 'k' || hintMode;
      $dots.className = 'rhythm-dots' + (timing ? ' is-timing' : ' is-count');
      const makeDot = (idx) => {
        const dot = el('span', {
          class: 'rhythm-dot' + (idx === pattern.accent ? ' is-accent' : ''),
          'aria-hidden': 'true'
        }, idx === pattern.accent ? '★' : '');
        hitDotEls[idx] = dot;
        return dot;
      };
      if (timing) {
        const step = level === 'g3' ? 0.5 : 1;
        const last = pattern.beats[pattern.beats.length - 1];
        for (let pos = 0; pos <= last + 1e-9; pos += step) {
          const idx = pattern.beats.findIndex(b => Math.abs(b - pos) < 1e-9);
          const slot = el('span', { class: 'rhythm-slot' });
          if (idx >= 0) slot.appendChild(makeDot(idx));
          else slot.appendChild(el('span', { class: 'rhythm-rest', 'aria-hidden': 'true' }, pos % 1 === 0 ? '○' : '·'));
          $dots.appendChild(slot);
        }
      } else {
        pattern.beats.forEach((_, idx) => $dots.appendChild(makeDot(idx)));
      }
    }
    function flashDot(idx) {
      const dot = hitDotEls[idx];
      if (!dot) return;
      dot.classList.remove('is-flash');
      void dot.offsetWidth;
      dot.classList.add('is-flash');
      later(() => dot.classList.remove('is-flash'), 260);
    }
    function pulseDrum() {
      $drumBtn.classList.remove('is-beat');
      void $drumBtn.offsetWidth;
      $drumBtn.classList.add('is-beat');
      later(() => $drumBtn.classList.remove('is-beat'), 200);
    }

    function playDrum(delayMs, accent, mine) {
      if (!rhythmCtx || App.state.sound === false) return;
      try {
        const ctx = rhythmCtx;
        const t0 = ctx.currentTime + Math.max(0, delayMs) / 1000;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(accent ? 220 : (mine ? 175 : 195), t0);
        osc.frequency.exponentialRampToValueAtTime(58, t0 + 0.16);
        gain.gain.setValueAtTime(accent ? 0.55 : 0.42, t0);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.28);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.32);
        sources.push(osc);
        osc.onended = () => { sources = sources.filter(s => s !== osc); };
        // 鼓皮敲擊噪音
        if (!rhythmNoiseBuf) {
          rhythmNoiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.08), ctx.sampleRate);
          const data = rhythmNoiseBuf.getChannelData(0);
          for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
        }
        const noise = ctx.createBufferSource();
        noise.buffer = rhythmNoiseBuf;
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(accent ? 0.22 : 0.16, t0);
        nGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.07);
        noise.connect(nGain).connect(ctx.destination);
        noise.start(t0);
        sources.push(noise);
        noise.onended = () => { sources = sources.filter(s => s !== noise); };
      } catch (e) { /* 音效失敗不影響遊玩，節拍點圖示仍會閃爍 */ }
    }
    function playTick(delayMs) {
      if (!rhythmCtx || App.state.sound === false) return;
      try {
        const ctx = rhythmCtx;
        const t0 = ctx.currentTime + Math.max(0, delayMs) / 1000;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(880, t0);
        gain.gain.setValueAtTime(0.07, t0);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.06);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.08);
        sources.push(osc);
        osc.onended = () => { sources = sources.filter(s => s !== osc); };
      } catch (e) { /* 同上 */ }
    }

    function setPhase(next) {
      phase = next;
      $listenBtn.hidden = !(next === 'ready' || next === 'awaitEcho' || next === 'failed');
      $listenBtn.textContent = next === 'ready'
        ? (roundIdx === 0 && correct === 0 && mistakes === 0 ? '▶️ 開始：聽怪獸打鼓' : '▶️ 聽怪獸打鼓')
        : '🔁 再聽一次';
      $echoBtn.hidden = next !== 'awaitEcho';
      $drumBtn.disabled = next !== 'echo';
      $drumBtn.classList.toggle('is-live', next === 'echo');
      if (next === 'ready') $phase.textContent = `🎧 第 ${roundIdx + 1} 首：先聽 ${monster.zh} 打鼓！`;
      else if (next === 'demo') $phase.textContent = `👂 仔細聽，${monster.zh} 在打鼓…`;
      else if (next === 'awaitEcho') $phase.textContent = '🥁 聽清楚了嗎？準備好就按「換我拍」！';
      else if (next === 'countin') $phase.textContent = '⏳ 準備…跟著預備拍，下一拍就開始！';
      else if (next === 'failed') $phase.textContent = '💪 沒關係，再聽一次慢慢跟上！';
    }

    function showRound() {
      pattern = queue[roundIdx];
      hintMode = false;
      currentBeatMs = cfg.beatMs;
      hist = {
        q: `第 ${roundIdx + 1} 首 ${patternText(pattern)}（●拍鼓 ○休止${level === 'g3' ? ' ·半拍' : ''}）`,
        ans: `拍點在第 ${pattern.beats.map(b => b + 1).join('、')} 拍`,
        tip: level === 'k' ? '看著節拍點，怪獸打一下、你就拍一下。'
          : (level === 'g12' ? '休止符的地方怪獸沒打鼓，不要跟著拍喔。' : '切分音落在半拍上，附點後面要等久一點。'),
        wrong: false
      };
      history.push(hist);
      renderDots();
      updateHud();
      setPhase('ready');
      feedback('', roundIdx === 0
        ? `你是小鼓手！先聽 ${monster.zh} 打一首，再拍出一模一樣的節奏攻擊牠！`
        : `第 ${roundIdx + 1} 首來了，先聽 ${monster.zh} 打鼓！`);
    }

    // 播放示範：兩下預備拍 → 依拍點打鼓（節拍點同步閃爍）→ 等孩子按「換我拍」
    function playDemo(slow) {
      if (ended) return;
      const mySeq = ++seq;
      clearTimers();
      cancelSounds();
      currentBeatMs = Math.round(cfg.beatMs * (slow ? 1.4 : 1));
      renderDots();
      setPhase('demo');
      feedback('', slow ? '🐢 放慢重播：看著節拍點，慢慢聽清楚每一拍！' : `👂 ${monster.zh} 開始打鼓了，仔細聽！`);
      ensureRhythmAudio().then(() => {
        if (ended || mySeq !== seq) return;
        const beat = currentBeatMs;
        [0, 1].forEach(i => {
          playTick(i * beat);
          later(() => { $phase.textContent = `⏳ 預備拍 ${i + 1}…`; }, i * beat);
        });
        const startAt = 2 * beat;
        pattern.beats.forEach((b, idx) => {
          playDrum(startAt + b * beat, idx === pattern.accent, false);
          later(() => { flashDot(idx); pulseDrum(); }, startAt + b * beat);
        });
        const lastBeat = pattern.beats[pattern.beats.length - 1];
        later(() => {
          if (ended || mySeq !== seq) return;
          setPhase('awaitEcho');
          feedback('good', '🎧 聽完了！可以再聽一次，或按「🥁 換我拍」跟著拍！');
        }, startAt + (lastBeat + 1) * beat);
      });
    }

    // 跟拍：兩下預備拍後第一拍落下，判定每拍時間誤差（寬容時間窗）
    function startEcho() {
      if (ended || phase !== 'awaitEcho') return;
      const mySeq = ++seq;
      clearTimers();
      cancelSounds();
      renderDots();
      setPhase('countin');
      feedback('', '⏳ 跟著預備拍，準備拍大鼓！');
      ensureRhythmAudio().then(() => {
        if (ended || mySeq !== seq) return;
        const beat = currentBeatMs;
        [0, 1].forEach(i => {
          playTick(i * beat);
          later(() => { $phase.textContent = `⏳ 預備拍 ${i + 1}…下一拍換你！`; }, i * beat);
        });
        const startDelay = 2 * beat;
        const startPerf = nowMs() + startDelay;
        expectedMs = pattern.beats.map(b => startPerf + b * beat);
        usedBeats = pattern.beats.map(() => false);
        hitErrors = pattern.beats.map(() => null);
        extraTaps = 0;
        lastTapAt = 0;
        // 提早一個時間窗開放大鼓，拍得稍早也算數
        later(() => {
          if (ended || mySeq !== seq) return;
          setPhase('echo');
          $phase.textContent = `🥁 換你拍！共 ${pattern.beats.length} 拍`;
        }, Math.max(0, startDelay - cfg.windowMs));
        // 漏拍即時標紅（扣血等整首結束一起算）
        pattern.beats.forEach((b, idx) => {
          later(() => {
            if (ended || mySeq !== seq || phase !== 'echo') return;
            if (!usedBeats[idx] && hitDotEls[idx]) hitDotEls[idx].classList.add('is-missed');
          }, startDelay + b * beat + cfg.windowMs);
        });
        const lastBeat = pattern.beats[pattern.beats.length - 1];
        later(() => {
          if (ended || mySeq !== seq) return;
          judgeRound();
        }, startDelay + lastBeat * beat + cfg.windowMs + 280);
      });
    }

    function tapDrum() {
      if (ended || phase !== 'echo') return;
      const t = nowMs();
      if (t - lastTapAt < 110) return; // 防連點誤觸
      lastTapAt = t;
      playDrum(0, false, true);
      pulseDrum();
      const hit = rhythmJudgeTap(expectedMs, t, cfg.windowMs, usedBeats);
      if (hit) {
        usedBeats[hit.index] = true;
        hitErrors[hit.index] = hit.errorMs;
        const dot = hitDotEls[hit.index];
        if (dot) { dot.classList.remove('is-missed'); dot.classList.add('is-hit'); }
        if (battle.boostPig) battle.boostPig();
        const done = usedBeats.filter(Boolean).length;
        $phase.textContent = `🥁 拍對 ${done} / ${pattern.beats.length} 拍，繼續！`;
        return;
      }
      extraTaps++;
      $drumBtn.classList.remove('is-wrong');
      void $drumBtn.offsetWidth;
      $drumBtn.classList.add('is-wrong');
      later(() => $drumBtn.classList.remove('is-wrong'), 320);
      feedback('bad', t < expectedMs[0] - cfg.windowMs
        ? '😅 太早了！等預備拍結束、第一拍落下再拍喔。'
        : (level === 'k'
          ? '😅 這一下怪獸沒有打喔，看著節拍點跟著拍！'
          : '😅 這一下怪獸沒有打喔，休止符的時候不要拍！'));
    }

    function judgeRound() {
      if (ended) return;
      const missed = usedBeats.map((u, i) => u ? -1 : i).filter(i => i >= 0);
      // Ollie 多拍一下不算失敗（先建立跟拍信心）；珊珊／Vic 多拍＝沒聽出休止／切分，算失誤
      const extraFails = level !== 'k' && extraTaps > 0;
      if (!missed.length && !extraFails) {
        correct++;
        battle.hitBoss();
        App.confetti(24);
        updateHud();
        const avg = Math.round(hitErrors.reduce((s, e) => s + Math.abs(e || 0), 0) / hitErrors.length);
        feedback('good', `🎉 拍得一模一樣！攻擊 ${monster.zh}！（平均誤差 ${avg} 毫秒${extraTaps ? '，下次少拍一下會更準' : ''}）`);
        setPhase('between');
        if (battle.isBossDead() || roundIdx >= cfg.rounds - 1) {
          later(finish, 1300);
        } else {
          roundIdx++;
          $phase.textContent = '🎉 太棒了！下一首準備中…';
          later(() => { if (!ended) showRound(); }, 1300);
        }
        return;
      }
      mistakes++;
      if (hist) hist.wrong = true;
      battle.hitHero();
      updateHud();
      const reasons = [];
      if (missed.length) reasons.push(`漏了 ${missed.length} 拍`);
      if (extraFails) reasons.push(`多拍了 ${extraTaps} 下`);
      feedback('bad', `😅 ${reasons.join('、')}，被 ${monster.zh} 咬一口 (-${battle.bossAtk()} ❤️) 再聽一次示範，慢慢跟上！`);
      if (battle.isHeroDead()) {
        setPhase('between');
        later(finish, 1300);
      } else {
        setPhase('failed');
      }
    }

    function finish() {
      if (ended) return;
      ended = true;
      seq++;
      clearTimers();
      cancelSounds();
      const lost = battle.isHeroDead();
      const { extra, modal } = App.buildQuizReview(history, '🎵 節奏大師解析');
      App.showResult({
        emoji: lost ? '💀' : '🏆',
        title: lost
          ? `被 LV.${monster.tier} ${monster.zh} 打敗了！`
          : `節奏大師！拍倒 LV.${monster.tier} ${monster.zh}！`,
        score: `拍對 ${correct} / ${cfg.rounds} 首（失誤 ${mistakes} 次・剩餘 ${battle.heroHp()} ❤️）`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: startRhythmMaster, extra, modal
      });
    }

    $listenBtn.addEventListener('click', () => {
      if (phase === 'ready' || phase === 'awaitEcho' || phase === 'failed') playDemo(false);
    });
    $echoBtn.addEventListener('click', startEcho);
    // pointerdown 判定最準（觸控／滑鼠）；click 只給鍵盤操作用，避免重複計算
    let lastPointerTapAt = 0;
    $drumBtn.addEventListener('pointerdown', e => {
      e.preventDefault();
      lastPointerTapAt = nowMs();
      tapDrum();
    });
    $drumBtn.addEventListener('click', () => {
      if (nowMs() - lastPointerTapAt < 600) return;
      tapDrum();
    });
    const onKeyDown = e => {
      if (e.code === 'Space' && !e.repeat && phase === 'echo') {
        e.preventDefault();
        tapDrum();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    // 放大鏡道具：顯示完整節拍點＋放慢重播（跟拍中不適用，不扣除）
    if (battle.setOptionHintFn) {
      battle.setOptionHintFn(() => {
        if (ended) return false;
        if (phase !== 'ready' && phase !== 'awaitEcho' && phase !== 'failed' && phase !== 'demo') return false;
        hintMode = true;
        renderDots();
        feedback('good', '🔍 提示：節拍點都顯示出來了（○ 是休止、不要拍），放慢重播給你聽！');
        playDemo(true);
        return true;
      });
    }

    const $prompt = el('div', { class: 'prompt rhythm-prompt' });
    if (level === 'k') {
      $prompt.append('🎵 ',
        rubyWord('聽怪獸打鼓', ['ㄊㄧㄥ', 'ㄍㄨㄞˋ', 'ㄙㄡˋ', 'ㄉㄚˇ', 'ㄍㄨˇ']),
        '，',
        rubyWord('跟著拍', ['ㄍㄣ', 'ㄓㄜ˙', 'ㄆㄞ']),
        '！',
        el('span', { class: 'rhythm-prompt-sub' },
          rubyWord('你是小鼓手', ['ㄋㄧˇ', 'ㄕˋ', 'ㄒㄧㄠˇ', 'ㄍㄨˇ', 'ㄕㄡˇ']),
          '，',
          rubyWord('聽完拍一樣', ['ㄊㄧㄥ', 'ㄨㄢˊ', 'ㄆㄞ', 'ㄧˊ', 'ㄧㄤˋ']),
          '！')
      );
    } else {
      $prompt.textContent = `🎵 ${promptText}`;
    }

    const $card = el('div', { class: `question-card rhythm-card level-${level}` },
      $prompt,
      $phase,
      $dots,
      el('div', { class: 'rhythm-actions' }, $listenBtn, $echoBtn),
      $drumBtn,
      el('div', { class: 'rhythm-drum-hint' }, '👆 怪獸打一下，你就拍一下大鼓')
    );
    if (level === 'k' && App.speakBtn) {
      const $speak = App.speakBtn(() => promptText);
      if ($speak) $card.appendChild($speak);
    }

    showRound();
    App.setScreen([
      el('div', { class: 'hud' }, $progress, $score),
      battle.el,
      $card,
      $fb
    ], { title: `${App.levelTitle()}｜節奏大師` });
    if (level === 'k' && App.speak) App.speak(promptText);
    App.onCleanup(() => {
      ended = true;
      seq++;
      clearTimers();
      cancelSounds();
      window.removeEventListener('keydown', onKeyDown);
    });
  }

  App.games.geomDrop = { start: startGeomDrop };
  App.games.colorDrop = { start: startColorDrop };
  App.games.logicPuzzle = { start: startLogicPuzzle, buildBank: buildLogicBank, teach: () => startLogicTeach(startLogicPuzzle), chapters: LOGIC_TEACH_CHAPTERS };
  App.games.sudoku = { start: startSudoku, generate: generateSudoku, countSolutions: sudokuCountSolutions, config: SUDOKU_CONFIG };
  App.games.tangram = { start: startTangram, figures: TANGRAM_FIGURES, pieces: TANGRAM_PIECES, validate: validateTangramFigure, polygon: tangramPolygon };
  App.games.rhythmMaster = { start: startRhythmMaster, patterns: RHYTHM_PATTERNS, config: RHYTHM_CONFIG, validate: validateRhythmPattern, judgeTap: rhythmJudgeTap, evaluate: rhythmEvaluate };
})();
