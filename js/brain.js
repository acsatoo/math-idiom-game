/* 🧠 腦力激盪：幾何拼圖掉落挑戰、調色盤掉落挑戰 */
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
  function canFormUnion(targetCells, pieces) {
    const tNorm = normCells(targetCells);
    const tSet = new Set(tNorm.map(c => `${c[0]},${c[1]}`));
    const maxR = Math.max(...tNorm.map(c => c[0]));
    const maxC = Math.max(...tNorm.map(c => c[1]));

    // 對每個碎片預先算出所有完全落在 target 內的平移版本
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
          if (ok) opts.push(shifted);
        }
      }
      if (!opts.length) return false;
      placements.push(opts);
    }

    // 回溯搜尋（依候選位置最少的碎片優先）
    const order = placements.map((opts, i) => ({ i, opts })).sort((a, b) => a.opts.length - b.opts.length);
    const targetSize = tSet.size;
    const cover = new Map();

    function dfs(idx) {
      if (idx === order.length) return cover.size === targetSize;
      for (const shifted of order[idx].opts) {
        for (const k of shifted) cover.set(k, (cover.get(k) || 0) + 1);
        if (dfs(idx + 1)) return true;
        for (const k of shifted) {
          const nv = cover.get(k) - 1;
          if (nv === 0) cover.delete(k); else cover.set(k, nv);
        }
      }
      return false;
    }
    return dfs(0);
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
        const base = normCells(PIECE_SHAPES[rand(0, level === 'k' ? 10 : PIECE_SHAPES.length - 1)]);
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
      if (ok && picked.length === need && union.size >= 4 && union.size <= (level === 'k' ? 8 : 13)) {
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

    // 準備干擾碎片（避免跟正解長一模一樣）
    const solKeys = new Set(solPieces.map(cellsKey));
    const distractors = [];
    const pool = shuffle(PIECE_SHAPES);
    for (const sh of pool) {
      if (distractors.length >= (level === 'k' ? 2 : 3)) break;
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

  function renderShapeSvg(cells, color, sizePx = 68, strokeColor = '#1b2230') {
    const norm = normCells(cells);
    const rows = Math.max(...norm.map(c => c[0])) + 1;
    const cols = Math.max(...norm.map(c => c[1])) + 1;
    const dim = Math.max(rows, cols, 2);
    const pad = 4;
    const cell = (sizePx - pad * 2) / dim;
    const ox = pad + ((dim - cols) * cell) / 2;
    const oy = pad + ((dim - rows) * cell) / 2;
    const rects = norm.map(([r, c]) => {
      const x = ox + c * cell;
      const y = oy + r * cell;
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cell.toFixed(1)}" height="${cell.toFixed(1)}" rx="4" fill="${color}" stroke="${strokeColor}" stroke-width="2.5"/>` +
        `<rect x="${(x + 3).toFixed(1)}" y="${(y + 3).toFixed(1)}" width="${Math.max(2, cell - 6).toFixed(1)}" height="${Math.max(2, cell * 0.25).toFixed(1)}" rx="2" fill="rgba(255,255,255,0.42)"/>`;
    }).join('');
    return `<svg viewBox="0 0 ${sizePx} ${sizePx}" width="${sizePx}" height="${sizePx}" xmlns="http://www.w3.org/2000/svg">${rects}</svg>`;
  }

  function startGeomDrop() {
    const level = App.state.level;
    const battle = App.createBattle();
    const monster = battle.monster();
    let correct = 0, mistakes = 0, ended = false, locked = false;
    let round = null, selected = [];
    let rafId = null, lastTime = 0, nextTimer = null;
    let fallers = []; // { id, cells, color, x, y, vy, el, dead }

    const ARENA_H = 310;
    const SPEED = level === 'k' ? 28 : (level === 'g12' ? 35 : 42);

    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $needBadge = el('span', { class: 'geom-need-badge' });
    const $targetBox = el('div', { class: 'geom-target-box' });
    const $selBar = el('div', { class: 'geom-sel-bar' });
    const $arena = el('div', { class: 'geom-arena', style: `height:${ARENA_H}px` });
    const $fb = el('div');

    const $topCard = el('div', { class: 'geom-top-card' },
      el('div', { class: 'geom-top-info' },
        el('div', { class: 'geom-title' }, '🧩 目標拼圖（可重疊・不需旋轉）'),
        $needBadge,
        $selBar
      ),
      $targetBox
    );

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $score.textContent = `🧩 拼對 ${correct} / ${battle.bossMaxHp()} 題`;
    }

    function updateSelBar() {
      $selBar.textContent = `已選：${selected.length} / ${round ? round.need : 2} 塊（再點一次可取消）`;
    }

    function spawnRound() {
      if (ended) return;
      locked = false;
      $fb.innerHTML = '';
      round = generateGeomRound(level);
      selected = [];
      $targetBox.innerHTML = renderShapeSvg(round.target.cells, '#ffe066', 96);
      $needBadge.textContent = `👇 請點擊 ${round.need} 塊拼圖`;
      updateSelBar();

      $arena.innerHTML = '';
      const arenaW = $arena.clientWidth || 560;
      const count = round.pieces.length;
      const slotW = arenaW / count;
      fallers = round.pieces.map((p, idx) => {
        const node = el('button', {
          class: 'geom-piece',
          html: renderShapeSvg(p.cells, p.color, 68)
        });
        const x = Math.max(4, Math.min(arenaW - 84, idx * slotW + (slotW - 76) / 2));
        // 錯開起始高度，讓碎片一批一批優雅飄落
        const y = -76 - (idx % 3) * 68 - Math.floor(idx / 3) * 42;
        const vy = SPEED * (0.82 + Math.random() * 0.36);
        const f = { id: idx, cells: p.cells, color: p.color, x, y, vy, el: node };
        node.style.transform = `translate(${x}px, ${y}px)`;

        node.addEventListener('click', () => {
          if (locked || ended) return;
          const pos = selected.indexOf(f);
          if (pos !== -1) {
            selected.splice(pos, 1);
            node.classList.remove('selected');
            App.sfx('flip');
          } else if (selected.length < round.need) {
            selected.push(f);
            node.classList.add('selected');
            App.sfx('flip');
          }
          updateSelBar();
          if (selected.length === round.need) {
            checkSelection();
          }
        });

        $arena.appendChild(node);
        return f;
      });
    }

    function checkSelection() {
      locked = true;
      const pickedCells = selected.map(f => f.cells);
      const ok = canFormUnion(round.target.cells, pickedCells);

      if (ok) {
        correct++;
        selected.forEach(f => f.el.classList.add('snap-win'));
        battle.hitBoss();
        App.confetti(26);
        updateHud();
        $fb.appendChild(el('div', { class: 'feedback good' }, '🎉 喀嚓！完美拼出目標形狀！'));

        if (battle.isBossDead()) {
          ended = true;
          nextTimer = setTimeout(finish, 950);
        } else {
          nextTimer = setTimeout(spawnRound, 900);
        }
      } else {
        mistakes++;
        selected.forEach(f => f.el.classList.add('wrong-pop'));
        battle.hitHero();
        updateHud();
        $fb.appendChild(el('div', { class: 'feedback bad' },
          `🔥 拼起來跟目標形狀不一樣喔！被 ${monster.zh} 咬一口 (-${battle.bossAtk()} ❤️)`));

        if (battle.isHeroDead()) {
          ended = true;
          nextTimer = setTimeout(finish, 1100);
        } else {
          nextTimer = setTimeout(() => {
            selected.forEach(f => f.el.classList.remove('selected', 'wrong-pop'));
            selected = [];
            locked = false;
            updateSelBar();
          }, 850);
        }
      }
    }

    function loop(now) {
      const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
      lastTime = now;
      if (!ended && !locked) {
        for (const f of fallers) {
          // 選中的碎片暫停下落方便比較
          if (selected.includes(f)) continue;
          f.y += f.vy * dt;
          // 掉出底部就從頂端重新飄落（沒點到不扣血！）
          if (f.y > ARENA_H + 8) f.y = -84 - rand(0, 35);
          f.el.style.transform = `translate(${Math.round(f.x)}px, ${Math.round(f.y)}px)`;
        }
      }
      rafId = requestAnimationFrame(loop);
    }

    function finish() {
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `被 LV.${monster.tier} ${monster.zh} 打敗了！` }
        : { emoji: '🏆', title: `拼圖大師！打倒 LV.${monster.tier} ${monster.zh}！` };
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `拼對 ${correct} / ${battle.bossMaxHp()} 題（失誤 ${mistakes} 次・剩餘 ${battle.heroHp()} ❤️）`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: startGeomDrop
      });
    }

    updateHud();
    App.setScreen([
      el('div', { class: 'hud' }, $progress, $score),
      battle.el,
      $topCard,
      $arena,
      $fb
    ], { title: `${App.levelTitle()}｜幾何拼圖掉落挑戰` });

    spawnRound();
    rafId = requestAnimationFrame(loop);

    App.onCleanup(() => {
      cancelAnimationFrame(rafId);
      clearTimeout(nextTimer);
    });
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
    // level 1: Ollie 基礎色
    { a: '紅', b: '黃', res: '橘',   lv: 1, z: ['ㄐㄩˊ'] },
    { a: '藍', b: '黃', res: '綠',   lv: 1, z: ['ㄌㄩˋ'] },
    { a: '紅', b: '藍', res: '紫',   lv: 1, z: ['ㄗˇ'] },
    { a: '紅', b: '白', res: '粉紅', lv: 1, z: ['ㄈㄣˇ','ㄏㄨㄥˊ'] },
    { a: '藍', b: '白', res: '淺藍', lv: 1, z: ['ㄑㄧㄢˇ','ㄌㄢˊ'] },
    { a: '黑', b: '白', res: '灰',   lv: 1, z: ['ㄏㄨㄟ'] },
    { a: '紅', b: '綠', res: '咖啡', lv: 1, z: ['ㄎㄚ','ㄈㄟ'] },
    { a: '黃', b: '白', res: '淺黃', lv: 1, z: ['ㄑㄧㄢˇ','ㄏㄨㄤˊ'] },
    // level 2: 珊珊 深淺變化
    { a: '橘', b: '白', res: '淺橘', lv: 2, z: ['ㄑㄧㄢˇ','ㄐㄩˊ'] },
    { a: '紫', b: '白', res: '淺紫', lv: 2, z: ['ㄑㄧㄢˇ','ㄗˇ'] },
    { a: '綠', b: '白', res: '淺綠', lv: 2, z: ['ㄑㄧㄢˇ','ㄌㄩˋ'] },
    { a: '紅', b: '黑', res: '深紅', lv: 2, z: ['ㄕㄣ','ㄏㄨㄥˊ'] },
    { a: '藍', b: '黑', res: '深藍', lv: 2, z: ['ㄕㄣ','ㄌㄢˊ'] },
    { a: '藍', b: '綠', res: '青綠', lv: 2, z: ['ㄑㄧㄥ','ㄌㄩˋ'] },
    { a: '黃', b: '綠', res: '黃綠', lv: 2, z: ['ㄏㄨㄤˊ','ㄌㄩˋ'] },
    { a: '粉紅', b: '紅', res: '桃紅', lv: 2, z: ['ㄊㄠˊ','ㄏㄨㄥˊ'] },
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
    const textCol = (name === '白' || name === '黃' || name === '淺黃' || name === '淺橘' || name === '淺綠' || name === '黃綠' || name === '粉紅') ? '#1b2230' : '#ffffff';
    return `background:radial-gradient(circle at 32% 28%, rgba(255,255,255,0.68) 0%, ${hex} 46%, ${hex} 100%);color:${textCol}`;
  }

  function startColorDrop() {
    const level = App.state.level;
    const maxLv = level === 'k' ? 1 : (level === 'g12' ? 2 : 3);
    const pool = COLOR_MIXES.filter(m => m.lv <= maxLv);
    const allBaseColors = [...new Set(pool.flatMap(m => [m.a, m.b]))];

    const battle = App.createBattle();
    const monster = battle.monster();
    let deck = shuffle(pool);
    let idx = 0, correct = 0, mistakes = 0, ended = false, locked = false;
    const history = []; // 記錄本關所有題目與解答，結束後完整呈現！
    let current = null, selected = [], fallers = [];
    let rafId = null, lastTime = 0, nextTimer = null;

    const ARENA_H = 300;
    const SPEED = level === 'k' ? 32 : (level === 'g12' ? 40 : 48);

    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $targetOrb = el('div', { class: 'color-target-orb' });
    const $targetName = el('div', { class: 'color-target-name' });
    const $mixSlots = el('div', { class: 'color-mix-slots' });
    const $arena = el('div', { class: 'geom-arena color-arena', style: `height:${ARENA_H}px` });
    const $fb = el('div');

    const $topCard = el('div', { class: 'geom-top-card' },
      el('div', { class: 'geom-top-info' },
        el('div', { class: 'geom-title' }, '🎨 點選 2 顆彩球，調出目標顏色！'),
        $targetName,
        $mixSlots
      ),
      $targetOrb
    );

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $score.textContent = `🎨 調對 ${correct} / ${battle.bossMaxHp()} 色`;
    }

    function updateMixSlots() {
      $mixSlots.innerHTML = '';
      const s1 = selected[0] ? el('span', { class: 'mix-chip', style: orbStyle(selected[0].name) }, selected[0].name) : el('span', { class: 'mix-chip empty' }, '第 1 球');
      const s2 = selected[1] ? el('span', { class: 'mix-chip', style: orbStyle(selected[1].name) }, selected[1].name) : el('span', { class: 'mix-chip empty' }, '第 2 球');
      $mixSlots.append(s1, el('span', { style: 'font-weight:900;font-size:1.1rem' }, '＋'), s2, el('span', { style: 'font-weight:900;font-size:1.1rem' }, '＝'), el('span', { class: 'mix-chip', style: orbStyle(current.res) }, '?'));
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

      $targetOrb.style = orbStyle(current.res);
      $targetOrb.textContent = current.res;
      $targetName.innerHTML = '';
      $targetName.append('目標顏色：', rubyWord(current.res, current.z));
      updateMixSlots();

      // 準備球池：保證包含正解兩球 + 3~4 顆干擾色球
      const distractors = shuffle(allBaseColors.filter(c => c !== current.a && c !== current.b)).slice(0, level === 'k' ? 3 : 4);
      const ballNames = shuffle([current.a, current.b, ...distractors]);

      $arena.innerHTML = '';
      const arenaW = $arena.clientWidth || 560;
      const slotW = arenaW / ballNames.length;
      fallers = ballNames.map((name, i) => {
        const node = el('button', {
          class: 'color-ball',
          style: orbStyle(name)
        }, name);
        const x = Math.max(6, Math.min(arenaW - 72, i * slotW + (slotW - 64) / 2));
        const y = -68 - (i % 3) * 62 - Math.floor(i / 3) * 40;
        const vy = SPEED * (0.8 + Math.random() * 0.42);
        const f = { name, x, y, vy, el: node };
        node.style.transform = `translate(${x}px, ${y}px)`;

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

        $arena.appendChild(node);
        return f;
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

    function loop(now) {
      const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
      lastTime = now;
      if (!ended && !locked) {
        for (const f of fallers) {
          if (selected.includes(f)) continue;
          f.y += f.vy * dt;
          if (f.y > ARENA_H + 8) f.y = -74 - rand(0, 35);
          f.el.style.transform = `translate(${Math.round(f.x)}px, ${Math.round(f.y)}px)`;
        }
      }
      rafId = requestAnimationFrame(loop);
    }

    function finish() {
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `被 LV.${monster.tier} ${monster.zh} 打敗了！` }
        : { emoji: '🏆', title: `小小調色大師！打倒 LV.${monster.tier} ${monster.zh}！` };

      // 依使用者要求：每次遊戲結束後直接呈現「所有題目的調色解答」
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
      $arena,
      $fb
    ], { title: `${App.levelTitle()}｜調色盤掉落挑戰` });

    spawnRound();
    rafId = requestAnimationFrame(loop);

    App.onCleanup(() => {
      cancelAnimationFrame(rafId);
      clearTimeout(nextTimer);
    });
  }

  App.games.geomDrop = { start: startGeomDrop };
  App.games.colorDrop = { start: startColorDrop };
})();
