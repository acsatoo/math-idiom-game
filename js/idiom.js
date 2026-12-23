/* 成語：看圖猜成語、成語填空 */
(function () {
  const { el, rand, shuffle, sample, rubyWord, rubyChar } = App;
  const ROUND = 10;

  function pool() {
    const k = window.IDIOMS_K || [];
    const g3 = window.IDIOMS_G3 || [];
    if (App.state.level === 'k') return k;
    if (App.state.level === 'g12') return k.concat(g3.slice(0, 50));
    return k.concat(g3);
  }

  // 一輪共用流程：隨機出現一隻怪獸，一路出題打到怪獸或騎士倒下為止
  function runRound({ name, poolItems, render, retry, speakOnDone = true, delayMs = null }) {
    let idx = 0, correct = 0, timeoutId = null;
    const wrong = [];
    let deck = App.smartShuffle('idiom_' + name, poolItems);
    const battle = App.createBattle();
    const monster = battle.monster();
    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $body = el('div');

    App.setScreen([el('div', { class: 'hud' }, $progress, $score), battle.el, $body],
      { title: `${App.levelTitle()}｜${name}` });
    App.onCleanup(() => clearTimeout(timeoutId));

    function nextItem() {
      if (idx >= deck.length) { deck = deck.concat(shuffle(poolItems)); }
      return deck[idx];
    }

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $score.textContent = `⚔️ 砍中 ${correct} / ${battle.bossMaxHp()} 刀`;
    }

    function show() {
      clearTimeout(timeoutId);
      if (battle.isHeroDead() || battle.isBossDead()) return finish();
      updateHud();
      $body.innerHTML = '';
      window.scrollTo(0, 0);
      render(nextItem(), $body, (isRight, item) => {
        if (isRight) {
          correct++;
          battle.hitBoss();
          App.confetti(25);
        } else {
          wrong.push(item);
          battle.hitHero();
        }
        updateHud();
        if (speakOnDone) App.speak(item.w + '。' + item.m);
        const goNext = () => {
          if (battle.isHeroDead() || battle.isBossDead()) return finish();
          idx++; show();
        };
        $body.appendChild(el('div', { class: 'feedback ' + (isRight ? 'good' : 'bad') },
          isRight ? '⚔️ 漂亮一擊！' : `🔥 被 ${monster.zh} 咬一口 (-${battle.bossAtk()} ❤️)！正確答案：`,
          el('span', { style: 'font-size:1.6rem' }, rubyWord(item.w, item.z)),
          el('span', { class: 'meaning' }, '意思：' + item.m),
          el('div', { style: 'margin-top:12px' },
            el('button', { class: 'pill-btn on', onclick: goNext },
              (battle.isHeroDead() || battle.isBossDead()) ? '查看結果 ▶' : '下一題 ▶'))));
        timeoutId = setTimeout(goNext, delayMs != null ? delayMs : (isRight ? 3500 : 5000));
      });
    }

    function buildWrongModal() {
      const list = el('div', { class: 'review-list' },
        wrong.map(item =>
          el('div', { class: 'review-item' },
            el('div', { class: 'review-head' },
              el('span', { class: 'review-word' }, rubyWord(item.w, item.z)),
              window.speechSynthesis ? el('button', {
                class: 'review-speak', 'aria-label': '朗讀',
                onclick: () => App.speak(item.w + '。' + item.m)
              }, '🔊') : null
            ),
            el('div', { class: 'review-meaning' }, item.m)
          )
        )
      );
      const backdrop = el('div', { class: 'modal-backdrop' },
        el('div', { class: 'modal-box', onclick: (e) => e.stopPropagation() },
          el('h3', { class: 'modal-title' }, `🦉 答錯成語小複習（${wrong.length} 題）`),
          list,
          el('button', {
            class: 'action-btn c-green',
            onclick: () => { backdrop.hidden = true; }
          }, '👍 我看完了')
        )
      );
      backdrop.addEventListener('click', () => { backdrop.hidden = true; });
      return backdrop;
    }

    function finish() {
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `被 LV.${monster.tier} ${monster.zh} 打敗了！` }
        : { emoji: '🏆', title: `打倒 LV.${monster.tier} ${monster.zh}！大勝利！` };
      let modal = null, extra = null;
      if (wrong.length > 0) {
        modal = buildWrongModal();
        extra = el('div', { style: 'margin-bottom:18px' },
          el('button', {
            class: 'pill-btn on',
            onclick: () => { modal.hidden = false; }
          }, `📖 查看答錯的 ${wrong.length} 個成語說明`)
        );
      }
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `砍中 ${correct} / ${battle.bossMaxHp()} 刀・剩餘血量 ${battle.heroHp()} ❤️`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry, extra, modal
      });
    }

    show();
  }

  /* ==================== 看圖猜成語 ==================== */
  function startPicture() {
    const all = pool();
    const usable = all.filter(i => i.e || i.img);
    // 大班優先出有插畫的題目
    let questions;
    if (App.state.level === 'k') {
      const withImg = shuffle(usable.filter(i => i.img));
      const rest = shuffle(usable.filter(i => !i.img));
      questions = shuffle(withImg.slice(0, 7).concat(rest).slice(0, ROUND));
    } else {
      questions = sample(usable, ROUND);
    }

    runRound({
      name: '看圖猜成語',
      poolItems: usable,
      retry: startPicture,
      render(item, $body, done) {
        const others = sample(all.filter(i => i.w !== item.w), 3);
        const options = shuffle([item, ...others]);

        const pic = item.img
          ? el('img', { class: 'illus', src: `img/${item.img}.jpg`, alt: '成語插畫' })
          : el('div', { class: 'pic' }, item.e);
        if (item.img) {
          pic.addEventListener('error', () => pic.replaceWith(el('div', { class: 'pic' }, item.e)));
        }

        const readOptions = () =>
          '這是哪一個成語？' + options.map((o, i) => `第${'一二三四'[i]}個，${o.w}`).join('。');

        $body.appendChild(el('div', { class: 'question-card' },
          App.speakBtn(readOptions),
          el('div', { class: 'prompt' }, '這是哪一個成語？'), pic));

        const $opts = el('div', { class: 'options' });
        options.forEach(o => {
          const btn = el('button', { class: 'opt idiom', 'data-lens-wrong': o.w !== item.w ? '1' : '0' }, rubyWord(o.w, o.z));
          btn.addEventListener('click', () => {
            if ($opts.dataset.locked) return;
            $opts.dataset.locked = '1';
            [...$opts.children].forEach(b => (b.disabled = true));
            const right = o.w === item.w;
            btn.classList.add(right ? 'correct' : 'wrong');
            if (!right) $opts.children[options.indexOf(item)].classList.add('correct');
            done(right, item);
          });
          $opts.appendChild(btn);
        });
        $body.appendChild($opts);
      }
    });
  }

  /* ==================== 成語填空 ==================== */
  function startBlank() {
    const level = App.state.level;
    const all = pool();

    runRound({
      name: '成語填空',
      poolItems: all,
      retry: startBlank,
      speakOnDone: false,
      delayMs: 2000,
      render(item, $body, done) {
        const chars = [...item.w];
        let b, options;

        if (level === 'k') {
          // 大班：缺的字配圖示，選項也有圖示
          b = item.b;
          const answer = { ch: chars[b], zy: item.z[b], emo: item.be };
          const seen = new Set([answer.ch]);
          const distract = [];
          for (const o of shuffle(all)) {
            const ch = o.w[o.b];
            if (seen.has(ch) || o.be === answer.emo) continue;
            seen.add(ch);
            distract.push({ ch, zy: o.z[o.b], emo: o.be });
            if (distract.length === 3) break;
          }
          options = shuffle([answer, ...distract]);
        } else {
          // 三年級：隨機挖一個字，干擾字取自其他成語
          b = rand(0, 3);
          const answer = { ch: chars[b], zy: item.z[b] };
          const seen = new Set(chars); // 避免出現同一成語裡的字
          const distract = [];
          for (const o of shuffle(all)) {
            const j = rand(0, 3);
            const ch = o.w[j];
            if (seen.has(ch)) continue;
            seen.add(ch);
            distract.push({ ch, zy: o.z[j] });
            if (distract.length === 3) break;
          }
          options = shuffle([answer, ...distract]);
        }

        const boxes = chars.map((ch, i) =>
          i === b
            ? el('div', { class: 'ch blank' }, '？')
            : el('div', { class: 'ch' }, rubyChar(ch, item.z[i])));

        const card = el('div', { class: 'question-card' },
          App.speakBtn(() => (level === 'k' ? item.w : '提示：' + item.m)),
          el('div', { class: 'prompt' }, level === 'k' ? '聽一聽 🔊，缺了哪一個字？' : '缺了哪一個字？'),
          el('div', { class: 'idiom-line' }, boxes),
          level === 'g3' ? el('div', { class: 'prompt', style: 'margin-top:14px' }, '💡 ' + item.m) : null);
        $body.appendChild(card);

        const $opts = el('div', { class: 'options' });
        options.forEach(o => {
          const btn = el('button', { class: 'opt', 'data-lens-wrong': o.ch !== chars[b] ? '1' : '0' },
            o.emo ? el('span', { class: 'opt-emoji' }, o.emo) : null,
            rubyChar(o.ch, o.zy));
          btn.addEventListener('click', () => {
            if ($opts.dataset.locked) return;
            $opts.dataset.locked = '1';
            [...$opts.children].forEach(x => (x.disabled = true));
            const right = o.ch === chars[b];
            btn.classList.add(right ? 'correct' : 'wrong');
            if (!right) $opts.children[options.findIndex(x => x.ch === chars[b])].classList.add('correct');
            const box = boxes[b];
            box.className = 'ch filled';
            box.innerHTML = '';
            box.appendChild(rubyChar(chars[b], item.z[b]));
            done(right, item);
          });
          $opts.appendChild(btn);
        });
        $body.appendChild($opts);

        if (level === 'k') setTimeout(() => App.speak(item.w), 300);
      }
    });
  }

  /* ==================== 成語意思挑戰（三年級） ==================== */
  function startMeaning() {
    const all = pool();

    runRound({
      name: '看說明猜成語',
      poolItems: all,
      retry: startMeaning,
      speakOnDone: false,
      delayMs: 2000,
      render(item, $body, done) {
        const others = sample(all.filter(i => i.w !== item.w), 3);
        const options = shuffle([item, ...others]);
        const askIdiom = Math.random() < 0.5; // true: 看解釋選成語; false: 看成語選解釋

        const promptText = askIdiom ? '這個解釋是哪一個成語？' : '這個成語是什麼意思？';
        const mainNode = askIdiom
          ? el('div', { class: 'meaning-q' }, item.m)
          : el('div', { class: 'idiom-big' }, rubyWord(item.w, item.z));

        $body.appendChild(el('div', { class: 'question-card' },
          App.speakBtn(() => (askIdiom ? item.m : item.w)),
          el('div', { class: 'prompt' }, promptText),
          mainNode));

        const $opts = el('div', { class: askIdiom ? 'options' : 'options meaning-grid' });
        options.forEach(o => {
          const btn = askIdiom
            ? el('button', { class: 'opt idiom', 'data-lens-wrong': o.w !== item.w ? '1' : '0' }, rubyWord(o.w, o.z))
            : el('button', { class: 'opt meaning-opt', 'data-lens-wrong': o.w !== item.w ? '1' : '0' }, o.m);
          btn.addEventListener('click', () => {
            if ($opts.dataset.locked) return;
            $opts.dataset.locked = '1';
            [...$opts.children].forEach(b => (b.disabled = true));
            const right = o.w === item.w;
            btn.classList.add(right ? 'correct' : 'wrong');
            if (!right) $opts.children[options.indexOf(item)].classList.add('correct');
            done(right, item);
          });
          $opts.appendChild(btn);
        });
        $body.appendChild($opts);
      }
    });
  }

  /* ==================== 句子填成語（三年級） ==================== */
  function startContext() {
    const all = pool();
    const byWord = new Map(all.map(i => [i.w, i]));
    const usable = (window.IDIOM_SENTENCES || [])
      .map(row => {
        const base = byWord.get(row.w);
        return base ? { ...base, s: row.s } : null;
      })
      .filter(Boolean);
    runRound({
      name: '句子填成語',
      poolItems: usable,
      retry: startContext,
      speakOnDone: false,
      delayMs: 2000,
      render(item, $body, done) {
        const others = sample(all.filter(i => i.w !== item.w), 3);
        const options = shuffle([item, ...others]);

        const parts = item.s.split('____');
        const $blank = el('span', { class: 'sentence-blank' }, '＿＿＿＿');
        const $sentence = el('div', { class: 'sentence-q' },
          parts[0], $blank, parts.slice(1).join('____'));

        $body.appendChild(el('div', { class: 'question-card' },
          App.speakBtn(() => item.s.replace('____', '，什麼，')),
          el('div', { class: 'prompt' }, '空格處應該填哪一個成語？'),
          $sentence));

        const $opts = el('div', { class: 'options' });
        options.forEach(o => {
          const btn = el('button', { class: 'opt idiom', 'data-lens-wrong': o.w !== item.w ? '1' : '0' }, rubyWord(o.w, o.z));
          btn.addEventListener('click', () => {
            if ($opts.dataset.locked) return;
            $opts.dataset.locked = '1';
            [...$opts.children].forEach(b => (b.disabled = true));
            const right = o.w === item.w;
            btn.classList.add(right ? 'correct' : 'wrong');
            if (!right) $opts.children[options.indexOf(item)].classList.add('correct');
            $blank.classList.add('filled');
            $blank.innerHTML = '';
            $blank.appendChild(rubyWord(item.w, item.z));
            done(right, item);
          });
          $opts.appendChild(btn);
        });
        $body.appendChild($opts);
      }
    });
  }

  /* ---------- 4. 成語方格尋寶（三年級 10×10） ---------- */
  function startSearch() {
    const SIZE = 10;
    const all4 = pool().filter(item => item.w && item.w.length === 4);
    const battle = App.createBattle({ capBossHp: 12 });
    const monster = battle.monster();
    const targetCount = Math.min(battle.bossMaxHp(), all4.length);

    const COLORS = [
      '#ffe066', '#80ed99', '#72efdd', '#90dbf4', '#cfbaf0',
      '#ffcfd2', '#fde4cf', '#b9fbc0', '#ffd166', '#a0c4ff'
    ];
    const SVG_NS = 'http://www.w3.org/2000/svg';
    function svgEl(tag, attrs) {
      const n = document.createElementNS(SVG_NS, tag);
      for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, v);
      return n;
    }

    // 產生方格盤面（橫向左→右、直向上→下）
    const toZys = (z) => (Array.isArray(z) ? z : (typeof z === 'string' ? z.split(' ') : []));

    function buildBoard() {
      let best = null;
      for (let attempt = 0; attempt < 6; attempt++) {
        const grid = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
        const placed = [];
        const candidates = shuffle(all4);
        for (const item of candidates) {
          if (placed.length >= targetCount) break;
          const chars = [...item.w];
          const zys = toZys(item.z);
          const preferVert = placed.length % 2 === 1;
          const dirs = preferVert ? [[1, 0], [0, 1]] : [[0, 1], [1, 0]];
          let ok = false;
          for (let tries = 0; tries < 90 && !ok; tries++) {
            const [dr, dc] = dirs[tries < 60 ? 0 : 1];
            const maxR = dr ? SIZE - 4 : SIZE - 1;
            const maxC = dc ? SIZE - 4 : SIZE - 1;
            const r0 = rand(0, maxR);
            const c0 = rand(0, maxC);
            let can = true;
            for (let k = 0; k < 4; k++) {
              const cell = grid[r0 + dr * k][c0 + dc * k];
              if (cell && cell.ch !== chars[k]) { can = false; break; }
            }
            if (!can) continue;
            for (let k = 0; k < 4; k++) {
              grid[r0 + dr * k][c0 + dc * k] = { ch: chars[k], zy: zys[k] || '' };
            }
            placed.push({ item, r0, c0, dr, dc, found: false, color: COLORS[placed.length % COLORS.length] });
            ok = true;
          }
        }
        if (!best || placed.length > best.placed.length) best = { grid, placed };
        if (placed.length === targetCount) break;
      }

      // 填入干擾漢字（優先取自未放進盤面的成語字元）
      const usedSet = new Set(best.placed.map(p => p.item.w));
      const fillerPool = [];
      all4.forEach(item => {
        if (!usedSet.has(item.w)) {
          const zys = toZys(item.z);
          [...item.w].forEach((ch, i) => fillerPool.push({ ch, zy: zys[i] || '' }));
        }
      });
      if (fillerPool.length < 20) {
        all4.forEach(item => {
          const zys = toZys(item.z);
          [...item.w].forEach((ch, i) => fillerPool.push({ ch, zy: zys[i] || '' }));
        });
      }
      for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
          if (!best.grid[r][c]) {
            const f = fillerPool[rand(0, fillerPool.length - 1)];
            best.grid[r][c] = { ch: f.ch, zy: f.zy };
          }
        }
      }
      return best;
    }

    const { grid, placed } = buildBoard();
    let foundCount = 0;
    let hintsUsed = 0;
    let ended = false;
    let zoomed = false;
    let dragMode = true;
    let startPick = null;
    let dragging = false;
    let dragStart = null;
    let dragCells = [];
    let endTimer = null;
    const ATTACK_SEC = 18;
    let attackLeft = ATTACK_SEC;
    let attackTick = null;

    const $progress = el('div', { class: 'chip' });
    const $remain = el('div', { class: 'chip' });
    const $countdown = el('div', { class: 'chip' });
    const $barFill = el('div');
    const $bar = el('div', { class: 'timer-bar' }, $barFill);
    const $toast = el('div', { class: 'ws-toast' },
      dragMode
        ? '✏️ 拖曳劃線（或點頭再點尾）圈出橫向或直向的 4 字成語！'
        : '👆 點成語第 1 個字，再點第 4 個字即可圈起來！');
    const $tray = el('div', { class: 'ws-found-tray' });

    const $svg = svgEl('svg', {
      class: 'ws-svg',
      viewBox: `0 0 ${SIZE * 100} ${SIZE * 100}`,
      preserveAspectRatio: 'none'
    });
    const $foundLayer = svgEl('g');
    const $previewLayer = svgEl('g');
    $svg.appendChild($foundLayer);
    $svg.appendChild($previewLayer);

    const $grid = el('div', { class: `ws-grid size-${SIZE}` });
    const cellNodes = Array.from({ length: SIZE }, () => Array(SIZE));

    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const cell = grid[r][c];
        const node = el('div', {
          class: 'ws-cell',
          'data-r': r, 'data-c': c
        }, rubyChar(cell.ch, cell.zy));
        cellNodes[r][c] = node;
        $grid.appendChild(node);
      }
    }

    const $gridWrap = el('div', {
      class: `ws-grid-wrap size-${SIZE}` + (dragMode ? ' drag-mode' : '')
    }, $svg, $grid);
    const $scroll = el('div', { class: 'ws-scroll' }, $gridWrap);

    function drawCapsule(layer, r0, c0, r1, c1, color, isPreview) {
      const x1 = c0 * 100 + 50, y1 = r0 * 100 + 50;
      const x2 = c1 * 100 + 50, y2 = r1 * 100 + 50;
      if (!isPreview) {
        layer.appendChild(svgEl('line', {
          x1, y1, x2, y2,
          stroke: '#1b2230', 'stroke-width': 84, 'stroke-linecap': 'round', opacity: '0.32'
        }));
      }
      layer.appendChild(svgEl('line', {
        x1, y1, x2, y2,
        stroke: color,
        'stroke-width': isPreview ? 72 : 74,
        'stroke-linecap': 'round',
        opacity: isPreview ? '0.55' : '0.82'
      }));
    }

    function clearSelection() {
      dragCells.forEach(([r, c]) => cellNodes[r][c].classList.remove('selecting'));
      dragCells = [];
      $previewLayer.innerHTML = '';
    }

    function clearStartPick() {
      if (startPick) {
        cellNodes[startPick.r][startPick.c].classList.remove('start-pick');
        startPick = null;
      }
    }

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $remain.textContent = `🔍 已圈 ${foundCount} / ${placed.length}（剩 ${placed.length - foundCount} 個）`;
      $countdown.textContent = `⏳ 蓄力 ${attackLeft} 秒`;
      $barFill.style.width = (attackLeft / ATTACK_SEC) * 100 + '%';
      $bar.classList.toggle('low', attackLeft <= 3);
    }

    function resetAttackTimer() {
      attackLeft = ATTACK_SEC;
      updateHud();
    }

    function setToast(text, cls = '') {
      $toast.className = 'ws-toast' + (cls ? ' ' + cls : '');
      $toast.textContent = text;
    }

    function submitLine(r0, c0, r1, c1) {
      if (ended) return;
      const dr = r1 === r0 ? 0 : (r1 > r0 ? 1 : -1);
      const dc = c1 === c0 ? 0 : (c1 > c0 ? 1 : -1);
      const len = Math.max(Math.abs(r1 - r0), Math.abs(c1 - c0)) + 1;
      if (len !== 4 || !((dr === 0 && dc === 1) || (dr === 1 && dc === 0))) return;

      const coords = [];
      let word = '';
      for (let k = 0; k < 4; k++) {
        const rr = r0 + dr * k, cc = c0 + dc * k;
        coords.push([rr, cc]);
        word += grid[rr][cc].ch;
      }

      // 先比對座標完全符合，再比對同詞未找到
      let match = placed.find(p => !p.found && p.r0 === r0 && p.c0 === c0 && p.dr === dr && p.dc === dc);
      if (!match) match = placed.find(p => !p.found && p.item.w === word);

      if (match) {
        match.found = true;
        foundCount++;
        drawCapsule($foundLayer, r0, c0, r1, c1, match.color, false);
        coords.forEach(([rr, cc]) => cellNodes[rr][cc].classList.add('found-cell'));

        const badge = el('button', {
          class: 'ws-badge',
          style: `background:${match.color}`,
          onclick: () => {
            setToast(`📖 ${match.item.w}：${match.item.m}`, 'good');
            App.speak(match.item.w + '。' + match.item.m);
          }
        }, rubyWord(match.item.w, match.item.z));
        $tray.appendChild(badge);

        battle.hitBoss();
        App.confetti(22);
        resetAttackTimer();
        setToast(`⚔️ 圈到了「${match.item.w}」！${match.item.m}`, 'good');
        updateHud();

        if (foundCount >= placed.length || battle.isBossDead()) {
          ended = true;
          clearInterval(attackTick);
          endTimer = setTimeout(() => finish(false), 900);
        }
        return;
      }

      // 已經圈過的不再扣血
      const dup = placed.find(p => p.found && (
        (p.r0 === r0 && p.c0 === c0 && p.dr === dr && p.dc === dc) || p.item.w === word
      ));
      if (dup) {
        setToast(`👍「${word}」已經圈過囉，繼續找其他成語！`);
        return;
      }

      // 圈錯了：閃紅＋怪獸反擊
      coords.forEach(([rr, cc]) => {
        const n = cellNodes[rr][cc];
        n.classList.remove('wrong-flash');
        void n.offsetWidth;
        n.classList.add('wrong-flash');
        setTimeout(() => n.classList.remove('wrong-flash'), 420);
      });
      battle.hitHero();
      setToast(`🔥「${word}」不是藏起來的成語！被 ${monster.zh} 攻擊 -${battle.bossAtk()} ❤️`, 'bad');
      updateHud();

      if (battle.isHeroDead()) {
        ended = true;
        clearInterval(attackTick);
        endTimer = setTimeout(() => finish(true), 900);
      }
    }

    function computeDragCells(r0, c0, r1, c1) {
      const dR = r1 - r0, dC = c1 - c0;
      if (dR < 0 && dC < 0) return [[r0, c0]];
      const cells = [];
      if (Math.abs(dC) >= Math.abs(dR)) {
        const steps = Math.max(0, Math.min(3, dC));
        for (let k = 0; k <= steps; k++) {
          if (c0 + k < SIZE) cells.push([r0, c0 + k]);
        }
      } else {
        const steps = Math.max(0, Math.min(3, dR));
        for (let k = 0; k <= steps; k++) {
          if (r0 + k < SIZE) cells.push([r0 + k, c0]);
        }
      }
      return cells;
    }

    function handleTapCell(r, c) {
      if (ended) return;
      if (!startPick) {
        startPick = { r, c };
        cellNodes[r][c].classList.add('start-pick');
        setToast(`起點「${grid[r][c].ch}」已選取，請點往右或往下第 4 個字！`);
        return;
      }
      if (startPick.r === r && startPick.c === c) {
        clearStartPick();
        setToast('已取消選取起點');
        return;
      }
      const dR = r - startPick.r, dC = c - startPick.c;
      if ((dR === 0 && dC === 3) || (dC === 0 && dR === 3)) {
        const s = startPick;
        clearStartPick();
        submitLine(s.r, s.c, r, c);
      } else {
        clearStartPick();
        startPick = { r, c };
        cellNodes[r][c].classList.add('start-pick');
        setToast(`已改選起點「${grid[r][c].ch}」，請點往右或往下第 4 個字！`);
      }
    }

    function cellFromPoint(x, y) {
      const t = document.elementFromPoint(x, y);
      const cell = t && t.closest ? t.closest('.ws-cell') : null;
      if (!cell || !$grid.contains(cell)) return null;
      return { r: Number(cell.dataset.r), c: Number(cell.dataset.c) };
    }

    $grid.addEventListener('pointerdown', (e) => {
      if (ended || !dragMode) return;
      const cell = e.target.closest('.ws-cell');
      if (!cell) return;
      e.preventDefault();
      dragging = true;
      dragStart = { r: Number(cell.dataset.r), c: Number(cell.dataset.c) };
      clearSelection();
      dragCells = [[dragStart.r, dragStart.c]];
      cellNodes[dragStart.r][dragStart.c].classList.add('selecting');
    });

    function onPointerMove(e) {
      if (!dragging || !dragStart) return;
      const pt = cellFromPoint(e.clientX, e.clientY);
      if (!pt) return;
      const next = computeDragCells(dragStart.r, dragStart.c, pt.r, pt.c);
      clearSelection();
      dragCells = next;
      dragCells.forEach(([r, c]) => cellNodes[r][c].classList.add('selecting'));
      if (dragCells.length >= 2) {
        const [r0, c0] = dragCells[0];
        const [r1, c1] = dragCells[dragCells.length - 1];
        drawCapsule($previewLayer, r0, c0, r1, c1, '#6ee7ff', true);
      }
    }

    function onPointerUp() {
      if (!dragging) return;
      dragging = false;
      const picked = dragCells.slice();
      const s = dragStart;
      dragStart = null;
      clearSelection();
      if (picked.length === 4) {
        clearStartPick();
        submitLine(picked[0][0], picked[0][1], picked[3][0], picked[3][1]);
      } else if (picked.length === 1 && s) {
        handleTapCell(s.r, s.c);
      }
    }

    $grid.addEventListener('click', (e) => {
      if (ended || dragMode) return;
      const cell = e.target.closest('.ws-cell');
      if (!cell) return;
      handleTapCell(Number(cell.dataset.r), Number(cell.dataset.c));
    });

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    // 工具列：提示按鈕 + （20×20 專用）操作模式切換與縮放
    const $hintBtn = el('button', {
      class: 'pill-btn on',
      onclick: () => {
        if (ended) return;
        const unfound = placed.filter(p => !p.found);
        if (!unfound.length) return;
        hintsUsed++;
        const target = unfound[rand(0, unfound.length - 1)];
        const node = cellNodes[target.r0][target.c0];
        node.classList.remove('hint-flash');
        void node.offsetWidth;
        node.classList.add('hint-flash');
        node.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        const dirText = target.dr === 1 ? '往下（直的）' : '往右（橫的）';
        setToast(`💡 提示：看金色閃爍的「${grid[target.r0][target.c0].ch}」，${dirText}找找看！`);
        setTimeout(() => node.classList.remove('hint-flash'), 2300);
      }
    }, '💡 提示一個位置');

    const $modeBtn = el('button', {
      class: 'pill-btn',
      onclick: () => {
        dragMode = !dragMode;
        clearSelection();
        clearStartPick();
        $gridWrap.classList.toggle('drag-mode', dragMode);
        $modeBtn.textContent = dragMode ? '✏️ 劃線模式' : '👆 點頭尾模式';
        setToast(dragMode
          ? '✏️ 劃線模式：按住第 1 個字往右或往下拖曳 4 格！'
          : '👆 點頭尾模式：點第 1 字再點第 4 字即可圈選！');
      }
    }, '✏️ 劃線模式');

    const $toolbar = el('div', { class: 'ws-toolbar' },
      el('div', { class: 'ws-toolbar-group' }, $hintBtn, $modeBtn),
      el('div', { class: 'ws-tip' }, '10×10 橫＋直尋寶・18 秒蓄力')
    );

    function buildReviewModal(items, title) {
      const list = el('div', { class: 'review-list' },
        items.map(p =>
          el('div', { class: 'review-item' },
            el('div', { class: 'review-head' },
              el('span', { class: 'review-word' }, rubyWord(p.item.w, p.item.z)),
              window.speechSynthesis ? el('button', {
                class: 'review-speak', 'aria-label': '朗讀',
                onclick: () => App.speak(p.item.w + '。' + p.item.m)
              }, '🔊') : null
            ),
            el('div', { class: 'review-meaning' }, p.item.m)
          )
        )
      );
      const backdrop = el('div', { class: 'modal-backdrop' },
        el('div', { class: 'modal-box', onclick: (e) => e.stopPropagation() },
          el('h3', { class: 'modal-title' }, title),
          list,
          el('button', {
            class: 'action-btn c-green',
            onclick: () => { backdrop.hidden = true; }
          }, '👍 我看完了')
        )
      );
      backdrop.addEventListener('click', () => { backdrop.hidden = true; });
      return backdrop;
    }

    function finish(lost) {
      const unfound = placed.filter(p => !p.found);
      const reviewItems = lost && unfound.length ? unfound : placed;
      const modalTitle = lost && unfound.length
        ? `🦉 還沒找到的成語（${unfound.length} 個）`
        : `📖 本關全部成語總複習（${placed.length} 個）`;
      const modal = buildReviewModal(reviewItems, modalTitle);
      if (!lost) modal.hidden = true;
      const extra = el('div', { style: 'margin-bottom:18px' },
        el('button', {
          class: 'pill-btn on',
          onclick: () => { modal.hidden = false; }
        }, lost && unfound.length ? `📖 查看沒找到的 ${unfound.length} 個成語` : `📖 查看本關 ${placed.length} 個成語說明`)
      );
      App.showResult({
        emoji: lost ? '💀' : '🏆',
        title: lost ? `被 LV.${monster.tier} ${monster.zh} 打敗了！` : `全部圈出來了！打倒 LV.${monster.tier} ${monster.zh}！`,
        score: `共圈出 ${foundCount} / ${placed.length} 個成語・使用提示 ${hintsUsed} 次・剩餘血量 ${battle.heroHp()} ❤️`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: startSearch,
        extra, modal
      });
    }

    updateHud();
    attackTick = setInterval(() => {
      if (ended) return;
      attackLeft--;
      if (attackLeft <= 0) {
        battle.hitHero(1);
        setToast(`⏰ 超過 ${ATTACK_SEC} 秒沒找到！${monster.zh} 趁機攻擊 -1 ❤️`, 'bad');
        if (battle.isHeroDead()) {
          ended = true;
          clearInterval(attackTick);
          attackLeft = 0;
          updateHud();
          endTimer = setTimeout(() => finish(true), 900);
          return;
        }
        attackLeft = ATTACK_SEC;
      }
      updateHud();
    }, 1000);

    App.setScreen([
      el('div', { class: 'hud' }, $progress, $remain, $countdown),
      $bar,
      battle.el,
      $toolbar,
      $scroll,
      $toast,
      $tray
    ], { title: `${App.levelTitle()}｜成語方格尋寶` });

    App.onCleanup(() => {
      clearInterval(attackTick);
      clearTimeout(endTimer);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    });
  }

  /* ---------- 5. 青蛙過河（Ollie 專屬：純語音播 2 次，跳上大注音荷葉） ---------- */
  function startFrogRiver() {
    const FROG_SVG = `<svg viewBox="0 0 120 110" xmlns="http://www.w3.org/2000/svg">
      <!-- 折疊後腿與蹼 -->
      <ellipse cx="26" cy="78" rx="18" ry="13" fill="#22c55e" stroke="#14532d" stroke-width="3.5" transform="rotate(-18 26 78)"/>
      <ellipse cx="94" cy="78" rx="18" ry="13" fill="#22c55e" stroke="#14532d" stroke-width="3.5" transform="rotate(18 94 78)"/>
      <path d="M10 92 Q18 82 28 88 Q22 97 10 92 Z" fill="#16a34a" stroke="#14532d" stroke-width="3" stroke-linejoin="round"/>
      <path d="M110 92 Q102 82 92 88 Q98 97 110 92 Z" fill="#16a34a" stroke="#14532d" stroke-width="3" stroke-linejoin="round"/>
      <!-- 圓滾滾身體 -->
      <ellipse cx="60" cy="66" rx="34" ry="27" fill="#4ade80" stroke="#14532d" stroke-width="3.5"/>
      <!-- 奶油色肚肚 -->
      <ellipse cx="60" cy="72" rx="22" ry="16" fill="#fef9c3"/>
      <!-- 前腳與可愛小趾 -->
      <path d="M36 74 Q32 88 38 94 M42 88 L46 95 M34 89 L29 94" fill="none" stroke="#14532d" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M84 74 Q88 88 82 94 M78 88 L74 95 M86 89 L91 94" fill="none" stroke="#14532d" stroke-width="3.5" stroke-linecap="round"/>
      <!-- 寬圓青蛙頭 -->
      <ellipse cx="60" cy="46" rx="33" ry="22" fill="#4ade80" stroke="#14532d" stroke-width="3.5"/>
      <!-- 兩顆凸起的大眼睛 -->
      <circle cx="38" cy="26" r="15" fill="#4ade80" stroke="#14532d" stroke-width="3.5"/>
      <circle cx="82" cy="26" r="15" fill="#4ade80" stroke="#14532d" stroke-width="3.5"/>
      <circle cx="38" cy="26" r="10.5" fill="#ffffff" stroke="#14532d" stroke-width="2.5"/>
      <circle cx="82" cy="26" r="10.5" fill="#ffffff" stroke="#14532d" stroke-width="2.5"/>
      <circle cx="39" cy="26" r="6" fill="#1b2230"/>
      <circle cx="81" cy="26" r="6" fill="#1b2230"/>
      <circle cx="36.5" cy="23.5" r="2.6" fill="#ffffff"/>
      <circle cx="78.5" cy="23.5" r="2.6" fill="#ffffff"/>
      <!-- 粉紅腮紅與大微笑 -->
      <ellipse cx="32" cy="50" rx="6.5" ry="4" fill="#fb7185" opacity="0.65"/>
      <ellipse cx="88" cy="50" rx="6.5" ry="4" fill="#fb7185" opacity="0.65"/>
      <circle cx="53" cy="43" r="1.8" fill="#14532d"/>
      <circle cx="67" cy="43" r="1.8" fill="#14532d"/>
      <path d="M40 52 Q60 64 80 52" fill="none" stroke="#14532d" stroke-width="3.5" stroke-linecap="round"/>
    </svg>`;

    const LILY_PAD_SVG = (withFlower) => `<svg viewBox="0 0 160 110" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
      <!-- 水波紋 -->
      <ellipse cx="80" cy="60" rx="76" ry="44" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="2.5"/>
      <!-- 帶經典 V 型缺口的真實圓形荷葉 -->
      <path d="M80 54 L148 38 A72 44 0 1 1 132 22 Z" fill="#22c55e" stroke="#14532d" stroke-width="4" stroke-linejoin="round"/>
      <path d="M80 54 L142 40 A64 38 0 1 1 127 26 Z" fill="#4ade80" opacity="0.65"/>
      <!-- 放射狀葉脈 -->
      <g stroke="#15803d" stroke-width="2.2" stroke-linecap="round" opacity="0.55">
        <line x1="80" y1="54" x2="22" y2="48"/>
        <line x1="80" y1="54" x2="36" y2="24"/>
        <line x1="80" y1="54" x2="78" y2="14"/>
        <line x1="80" y1="54" x2="38" y2="82"/>
        <line x1="80" y1="54" x2="80" y2="94"/>
        <line x1="80" y1="54" x2="126" y2="80"/>
      </g>
      <!-- 水珠反光 -->
      <circle cx="42" cy="36" r="4" fill="#dcfce7" opacity="0.8"/>
      <circle cx="52" cy="28" r="2.5" fill="#ffffff" opacity="0.85"/>
      ${withFlower ? `
      <!-- 小粉紅荷花苞 -->
      <g transform="translate(116,14)">
        <ellipse cx="0" cy="10" rx="10" ry="6" fill="#f472b6" stroke="#831843" stroke-width="2"/>
        <ellipse cx="-6" cy="8" rx="6" ry="9" fill="#f9a8d4" stroke="#831843" stroke-width="2" transform="rotate(-24 -6 8)"/>
        <ellipse cx="6" cy="8" rx="6" ry="9" fill="#f9a8d4" stroke="#831843" stroke-width="2" transform="rotate(24 6 8)"/>
        <ellipse cx="0" cy="6" rx="6" ry="10" fill="#fbcfe8" stroke="#831843" stroke-width="2"/>
        <circle cx="0" cy="8" r="3" fill="#fde047"/>
      </g>` : ''}
    </svg>`;

    const CROC_SVG = `<svg viewBox="0 0 120 105" xmlns="http://www.w3.org/2000/svg">
      <!-- 水花 -->
      <ellipse cx="60" cy="88" rx="50" ry="12" fill="#e0f2fe" opacity="0.85"/>
      <!-- 鱷魚張開的下顎與口腔 -->
      <path d="M16 62 Q60 96 104 62 L98 54 L22 54 Z" fill="#166534" stroke="#1b2230" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M24 62 Q60 84 96 62 Z" fill="#ef4444"/>
      <!-- 鱷魚上顎與吻部 -->
      <path d="M14 54 Q20 26 60 28 Q100 26 106 54 Q60 66 14 54 Z" fill="#15803d" stroke="#1b2230" stroke-width="3.5" stroke-linejoin="round"/>
      <!-- 尖尖白牙齒 -->
      <polygon points="24,56 30,68 36,57" fill="#fff" stroke="#1b2230" stroke-width="2"/>
      <polygon points="42,58 48,71 54,59" fill="#fff" stroke="#1b2230" stroke-width="2"/>
      <polygon points="66,59 72,71 78,58" fill="#fff" stroke="#1b2230" stroke-width="2"/>
      <polygon points="84,57 90,68 96,56" fill="#fff" stroke="#1b2230" stroke-width="2"/>
      <!-- 凸起眉骨與兇兇黃眼睛 -->
      <circle cx="38" cy="28" r="12" fill="#15803d" stroke="#1b2230" stroke-width="3.5"/>
      <circle cx="82" cy="28" r="12" fill="#15803d" stroke="#1b2230" stroke-width="3.5"/>
      <circle cx="38" cy="28" r="7" fill="#fde047" stroke="#1b2230" stroke-width="2"/>
      <circle cx="82" cy="28" r="7" fill="#fde047" stroke="#1b2230" stroke-width="2"/>
      <ellipse cx="38" cy="28" rx="2.5" ry="5.5" fill="#1b2230"/>
      <ellipse cx="82" cy="28" rx="2.5" ry="5.5" fill="#1b2230"/>
      <!-- 鼻孔 -->
      <circle cx="44" cy="46" r="2.8" fill="#14532d"/>
      <circle cx="76" cy="46" r="2.8" fill="#14532d"/>
    </svg>`;

    const level = App.state.level;
    const isK = level === 'k';
    const isG3 = level === 'g3';
    const showZhuyin = isK;
    const optsPerRow = isK ? 3 : 4;
    const speakCount = isG3 ? 1 : 2;
    const speakRate = isK
      ? (App.getSpeechRate ? App.getSpeechRate('frogK', 0.78) : 0.78)
      : (isG3
        ? (App.getSpeechRate ? App.getSpeechRate('frogG3', 0.96) : 0.96)
        : (App.getSpeechRate ? App.getSpeechRate('frogG12', 0.88) : 0.88));
    // 難度分級：Ollie 用基礎；珊珊加 50 題進階；Vic 優先使用 IDIOMS_G3 進階成語
    const kItems = window.IDIOMS_K || [];
    const g3Items = window.IDIOMS_G3 || [];
    const items = isK ? kItems : (isG3 ? g3Items.concat(kItems) : kItems.concat(g3Items.slice(0, 50)));
    const initialPool = isG3 && g3Items.length ? g3Items : items;
    let deck = App.smartShuffle('frogRiver', initialPool);
    let idx = 0, correct = 0, nextTimer = null, speakTimer = null, speakGen = 0;
    const wrong = [];

    const battle = App.createBattle();
    const monster = battle.monster();
    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $body = el('div');

    App.setScreen([el('div', { class: 'hud' }, $progress, $score), battle.el, $body],
      { title: `${App.levelTitle()}｜青蛙過河` });

    function stopSpeech() {
      speakGen++;
      clearTimeout(speakTimer);
      if (window.speechSynthesis) window.speechSynthesis.cancel();
    }

    App.onCleanup(() => {
      clearTimeout(nextTimer);
      stopSpeech();
    });

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $score.textContent = `🐸 跳過 ${correct} / ${battle.bossMaxHp()} 關`;
    }

    // 播放語音（Ollie/珊珊 2 次，Vic 進階 1 次，不顯示題目文字）
    function speakPrompt(text, $card, $sub) {
      stopSpeech();
      const myGen = speakGen;
      const synth = window.speechSynthesis;
      if (!synth) {
        $sub.textContent = '（此瀏覽器不支援語音播放）';
        return;
      }

      const voices = synth.getVoices();
      const zhVoice =
        voices.find(v => /zh[-_]TW/i.test(v.lang)) ||
        voices.find(v => /zh[-_](HK|Hant)/i.test(v.lang)) ||
        voices.find(v => /^zh/i.test(v.lang)) || null;

      function sayOnce(round, onDone) {
        if (myGen !== speakGen) return;
        $card.classList.add('speaking');
        $sub.textContent = speakCount === 1
          ? '🗣️ 正在唸題目，仔細聽喔...'
          : (round === 1 ? '🗣️ 正在唸第 1 次，仔細聽喔...' : '🗣️ 正在唸第 2 次，仔細聽喔...');
        synth.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = zhVoice ? zhVoice.lang : 'zh-TW';
        if (zhVoice) u.voice = zhVoice;
        u.rate = speakRate;
        let finished = false;
        const done = () => {
          if (finished || myGen !== speakGen) return;
          finished = true;
          clearTimeout(speakTimer);
          onDone();
        };
        u.onend = done;
        u.onerror = done;
        synth.speak(u);
        // 安全保底：避免部分行動裝置沒觸發 onend
        speakTimer = setTimeout(done, 2600);
      }

      const finishMsg = speakCount === 1
        ? '🐸 聽完了！點一片荷葉跳過去吧（點這裡可再聽 1 次）'
        : '🐸 聽完了！點一片荷葉跳過去吧（點這裡可再聽 2 次）';

      if (speakCount === 1) {
        sayOnce(1, () => {
          if (myGen !== speakGen) return;
          $card.classList.remove('speaking');
          $sub.textContent = finishMsg;
        });
      } else {
        sayOnce(1, () => {
          if (myGen !== speakGen) return;
          speakTimer = setTimeout(() => {
            sayOnce(2, () => {
              if (myGen !== speakGen) return;
              $card.classList.remove('speaking');
              $sub.textContent = finishMsg;
            });
          }, 550);
        });
      }
    }

    // 收集題庫單字＋注音，用來產生每一步的干擾荷葉（Vic 優先挑同音／同聲母字提高難度）
    const allChars = [];
    const byZy = new Map();
    const byInit = new Map();
    const seenChar = new Set();
    items.forEach(it => {
      const zys = Array.isArray(it.z) ? it.z : [];
      [...it.w].forEach((ch, i) => {
        const zy = zys[i] || '';
        if (seenChar.has(ch)) return;
        seenChar.add(ch);
        const entry = { ch, zy };
        allChars.push(entry);
        if (zy) {
          const baseZy = zy.replace(/[ˊˇˋ˙]/g, '');
          if (!byZy.has(baseZy)) byZy.set(baseZy, []);
          byZy.get(baseZy).push(entry);
          const init = baseZy.charAt(0);
          if (!byInit.has(init)) byInit.set(init, []);
          byInit.get(init).push(entry);
        }
      });
    });

    function pickDistractors(target) {
      const need = optsPerRow - 1;
      const usedCh = new Set([target.ch]);
      const out = [];
      const addFrom = (arr) => {
        for (const cand of shuffle(arr)) {
          if (out.length >= need) break;
          if (!usedCh.has(cand.ch)) {
            usedCh.add(cand.ch);
            out.push(cand);
          }
        }
      };
      if (isG3 && target.zy) {
        const baseZy = target.zy.replace(/[ˊˇˋ˙]/g, '');
        if (byZy.has(baseZy)) addFrom(byZy.get(baseZy));
        if (out.length < need && byInit.has(baseZy.charAt(0))) addFrom(byInit.get(baseZy.charAt(0)));
      }
      if (out.length < need) addFrom(allChars);
      return out;
    }

    function show() {
      clearTimeout(nextTimer);
      stopSpeech();
      if (battle.isHeroDead() || battle.isBossDead()) return finish();
      if (idx >= deck.length) deck = deck.concat(shuffle(initialPool));
      updateHud();
      $body.innerHTML = '';
      window.scrollTo(0, 0);

      const item = deck[idx];
      const chars = [...item.w];
      const zys = Array.isArray(item.z) ? item.z : [];
      let stepIdx = 0; // 0 = 最下方第 1 排 ... 3 = 最上方第 4 排
      let missedThisIdiom = false;
      let finishedRound = false;

      const $listenSub = el('div', { class: 'frog-listen-sub' }, '🗣️ 準備唸題目...');
      const $listenCard = el('button', {
        class: 'frog-listen-card',
        onclick: () => speakPrompt(item.w, $listenCard, $listenSub)
      },
        el('div', { class: 'frog-listen-ico' }, '🔊'),
        el('div', { class: 'frog-listen-text' },
          el('div', { class: 'frog-listen-title' },
            isK ? '聽語音，從下往上連跳 4 排荷葉過河！'
              : (isG3 ? '無注音進階！聽 1 次語音，躲開同音陷阱跳過河！' : '無注音挑戰！聽語音，從 4×4 荷葉中跳過河！')),
          $listenSub
        )
      );

      const BANK_TOP_SVG = `<svg class="frog-bank-svg" viewBox="0 0 800 84" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
        <!-- 白色水花岸緣 -->
        <path d="M0,66 Q100,82 220,70 T460,72 T680,68 T800,74 L800,84 L0,84 Z" fill="rgba(255,255,255,0.45)"/>
        <!-- 泥土河岸 -->
        <path d="M0,0 L800,0 L800,66 Q680,74 560,62 T320,66 T120,60 Q50,68 0,62 Z" fill="#b47d44" stroke="#78491d" stroke-width="2.5"/>
        <!-- 淺沙邊 -->
        <path d="M0,0 L800,0 L800,56 Q680,64 560,52 T320,56 T120,50 Q50,58 0,52 Z" fill="#d9a86c"/>
        <!-- 草皮陸地 -->
        <path d="M0,0 L800,0 L800,48 Q680,58 560,44 T320,48 T120,42 Q50,50 0,44 Z" fill="#22c55e" stroke="#15803d" stroke-width="2"/>
        <path d="M0,0 L800,0 L800,38 Q650,48 500,34 T210,38 Q80,44 0,36 Z" fill="#4ade80"/>
        <!-- 鵝卵石與小草花 -->
        <ellipse cx="640" cy="60" rx="14" ry="5.5" fill="#cbd5e1" stroke="#64748b" stroke-width="1.5"/>
        <ellipse cx="662" cy="63" rx="9" ry="4" fill="#e2e8f0" stroke="#64748b" stroke-width="1.2"/>
        <ellipse cx="220" cy="58" rx="12" ry="4.5" fill="#cbd5e1" stroke="#64748b" stroke-width="1.3"/>
        <path d="M510,36 Q506,20 500,26 M512,36 Q514,18 520,24 M510,36 Q511,22 511,16" stroke="#15803d" stroke-width="3" fill="none" stroke-linecap="round"/>
        <path d="M720,40 Q716,24 710,30 M722,40 Q725,22 730,28" stroke="#15803d" stroke-width="3" fill="none" stroke-linecap="round"/>
        <circle cx="560" cy="24" r="5" fill="#fb7185"/><circle cx="560" cy="24" r="2" fill="#fde047"/>
        <circle cx="690" cy="28" r="5" fill="#facc15"/><circle cx="690" cy="28" r="2" fill="#fff"/>
        <circle cx="310" cy="22" r="4.5" fill="#f472b6"/><circle cx="310" cy="22" r="2" fill="#fff"/>
        <circle cx="260" cy="30" r="4.5" fill="#fde047"/><circle cx="260" cy="30" r="1.8" fill="#fff"/>
        <!-- 終點小紅旗 -->
        <line x1="752" y1="42" x2="752" y2="10" stroke="#78350f" stroke-width="3.5" stroke-linecap="round"/>
        <polygon points="754,10 778,18 754,26" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.5"/>
      </svg>`;

      const BANK_BOTTOM_SVG = `<svg class="frog-bank-svg" viewBox="0 0 800 84" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
        <!-- 白色水花岸緣 -->
        <path d="M0,18 Q120,4 250,16 T520,14 T740,18 L800,14 L800,0 L0,0 Z" fill="rgba(255,255,255,0.45)"/>
        <!-- 泥土河岸 -->
        <path d="M0,84 L800,84 L800,18 Q680,10 560,22 T320,18 T120,24 Q50,16 0,22 Z" fill="#b47d44" stroke="#78491d" stroke-width="2.5"/>
        <!-- 淺沙邊 -->
        <path d="M0,84 L800,84 L800,28 Q680,20 560,32 T320,28 T120,34 Q50,26 0,32 Z" fill="#d9a86c"/>
        <!-- 草皮陸地 -->
        <path d="M0,84 L800,84 L800,36 Q680,26 560,40 T320,36 T120,42 Q50,34 0,40 Z" fill="#22c55e" stroke="#15803d" stroke-width="2"/>
        <path d="M0,84 L800,84 L800,48 Q650,38 500,52 T210,48 Q80,42 0,50 Z" fill="#4ade80"/>
        <!-- 鵝卵石與小草花 -->
        <ellipse cx="180" cy="28" rx="13" ry="5" fill="#cbd5e1" stroke="#64748b" stroke-width="1.4"/>
        <ellipse cx="202" cy="26" rx="8" ry="3.8" fill="#e2e8f0" stroke="#64748b" stroke-width="1.2"/>
        <ellipse cx="590" cy="26" rx="14" ry="5.5" fill="#cbd5e1" stroke="#64748b" stroke-width="1.4"/>
        <path d="M680,58 Q676,42 670,48 M682,58 Q684,38 690,46 M680,58 Q681,42 681,36" stroke="#15803d" stroke-width="3" fill="none" stroke-linecap="round"/>
        <path d="M270,56 Q266,40 260,46 M272,56 Q275,38 280,44" stroke="#15803d" stroke-width="3" fill="none" stroke-linecap="round"/>
        <circle cx="640" cy="60" r="5" fill="#fb7185"/><circle cx="640" cy="60" r="2" fill="#fde047"/>
        <circle cx="730" cy="54" r="5" fill="#fde047"/><circle cx="730" cy="54" r="2" fill="#fff"/>
        <circle cx="235" cy="58" r="4.5" fill="#a78bfa"/><circle cx="235" cy="58" r="1.8" fill="#fff"/>
        <circle cx="525" cy="62" r="4.5" fill="#facc15"/><circle cx="525" cy="62" r="1.8" fill="#fff"/>
      </svg>`;

      const $goal = el('div', { class: 'frog-goal' },
        el('div', { html: BANK_TOP_SVG }),
        el('span', { class: 'frog-sign' }, '🏁 終點對岸')
      );
      const $bank = el('div', { class: 'frog-bank' },
        el('div', { html: BANK_BOTTOM_SVG }),
        el('span', { class: 'frog-sign' }, '🚩 起點岸邊')
      );
      const $frog = el('div', { class: 'frog-hero' }, el('img', { class: 'frog-hero-img', src: 'data:image/webp;base64,' + (window.FROG_IMAGE_DATA || {}).frog, alt: '青蛙' }));
      const $board = el('div', { class: 'frog-board' });
      const $fb = el('div');

      const $river = el('div', { class: 'frog-river' },
        el('div', { class: 'frog-ripples', 'aria-hidden': 'true' }),
        $goal,
        $board,
        $bank,
        $frog
      );

      let lastSafeEl = $bank;
      function moveFrogTo(targetEl) {
        const rRect = $river.getBoundingClientRect();
        const tRect = targetEl.getBoundingClientRect();
        const fw = $frog.offsetWidth || 60;
        const fh = $frog.offsetHeight || 60;
        const x = (tRect.left - rRect.left) + (tRect.width - fw) / 2;
        const y = (tRect.top - rRect.top) + (tRect.height - fh) / 2;
        $frog.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
        const img = $frog.querySelector('.frog-hero-img');
        if (img && img.animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          img.animate([
            { transform: 'translateY(0) scale(1,1)' },
            { transform: 'translateY(-46px) scale(0.94,1.08)', offset: 0.45 },
            { transform: 'translateY(0) scale(1.08,0.9)', offset: 0.82 },
            { transform: 'translateY(0) scale(1,1)' }
          ], { duration: 440, easing: 'cubic-bezier(.22,1,.36,1)' });
        }
        const splash = el('div', { class: 'frog-splash', 'aria-hidden': 'true' });
        splash.style.left = (x + fw / 2) + 'px';
        splash.style.top = (y + fh - 8) + 'px';
        $river.appendChild(splash);
        setTimeout(() => splash.remove(), 750);
      }

      // 同時產生 4 排 × (3 或 4) 片荷葉（畫面由上到下為第 4 排 → 第 3 排 → 第 2 排 → 第 1 排）
      const rowNodes = [];
      for (let step = 3; step >= 0; step--) {
        const target = { ch: chars[step], zy: zys[step] || '' };
        const distractors = pickDistractors(target);
        const options = shuffle([target, ...distractors]);
        const $row = el('div', { class: optsPerRow === 4 ? 'frog-row cols-4' : 'frog-row' });

        options.forEach((opt, colIdx) => {
          const pad = el('button', { class: 'lily-pad' },
            el('span', { class: 'pad-bg pad-v' + ((step + colIdx) % 4) }, el('img', { class: 'pad-img', src: 'data:image/webp;base64,' + (window.FROG_IMAGE_DATA || {}).lily, alt: '' })),
            el('span', { class: 'pad-label' }, showZhuyin ? rubyChar(opt.ch, opt.zy) : opt.ch)
          );
          pad.addEventListener('click', () => {
            if (finishedRound || step !== stepIdx || pad.disabled) return;
            const right = opt.ch === target.ch;

            if (right) {
              pad.classList.add('correct');
              [...$row.children].forEach(p => (p.disabled = true));
              lastSafeEl = pad;
              moveFrogTo(pad);
              App.sfx('good');

              stepIdx++;
              syncRows();

              if (stepIdx < 4 && battle.boostPig) battle.boostPig();

              if (stepIdx >= 4) {
                finishedRound = true;
                stopSpeech();
                $listenCard.classList.remove('speaking');
                correct++;
                battle.hitBoss();
                App.confetti(28);
                updateHud();
                setTimeout(() => { moveFrogTo($goal); $frog.classList.add('celebrate'); }, 360);

                const goNext = () => {
                  if (battle.isHeroDead() || battle.isBossDead()) return finish();
                  idx++; show();
                };
                $fb.innerHTML = '';
                $fb.appendChild(el('div', { class: 'feedback good' },
                  '🐸 成功跳過 4 排荷葉上岸了！',
                  el('span', { style: 'font-size:1.6rem' }, showZhuyin ? rubyWord(item.w, item.z) : item.w),
                  el('div', { style: 'margin-top:10px' },
                    el('button', { class: 'pill-btn on', onclick: goNext },
                      (battle.isHeroDead() || battle.isBossDead()) ? '查看結果 ▶' : '下一條河 ▶'))
                ));
                nextTimer = setTimeout(goNext, 2100);
              }
            } else {
              // 跳錯荷葉：青蛙跳過去立刻被衝出的鱷魚吃掉！
              pad.disabled = true;
              pad.classList.add('sink');
              moveFrogTo(pad);
              pad.appendChild(el('div', { class: 'croc-pop' },
                el('div', { html: CROC_SVG }),
                el('div', { class: 'croc-tag' }, '🐊 被鱷魚吃掉了！')
              ));
              $frog.classList.add('eaten');
              if (!missedThisIdiom) {
                missedThisIdiom = true;
                wrong.push(item);
              }
              battle.hitHero();
              updateHud();
              $fb.innerHTML = '';
              $fb.appendChild(el('div', { class: 'feedback bad' },
                `🐊 啊呀！跳錯荷葉被鱷魚吃掉了！扣 ${battle.bossAtk()} ❤️（再試試看這排別片荷葉！）`));

              if (battle.isHeroDead()) {
                finishedRound = true;
                stopSpeech();
                rowNodes.forEach(r => [...r.children].forEach(p => (p.disabled = true)));
                nextTimer = setTimeout(finish, 1100);
              } else {
                setTimeout(() => {
                  if (finishedRound) return;
                  $frog.classList.remove('eaten');
                  moveFrogTo(lastSafeEl);
                }, 750);
              }
            }
          });
          $row.appendChild(pad);
        });

        rowNodes[step] = $row;
        $board.appendChild($row);
      }

      function syncRows() {
        for (let s = 0; s < 4; s++) {
          const r = rowNodes[s];
          r.classList.toggle('row-done', s < stepIdx);
          r.classList.toggle('row-active', s === stepIdx);
          r.classList.toggle('row-future', s > stepIdx);
          [...r.children].forEach(p => {
            if (s !== stepIdx) p.disabled = true;
            else if (!p.classList.contains('sink') && !p.classList.contains('correct')) p.disabled = false;
          });
        }
      }

      $body.appendChild($listenCard);
      $body.appendChild($river);
      $body.appendChild($fb);

      syncRows();
      requestAnimationFrame(() => moveFrogTo($bank));
      // 一進入題目就自動播放語音
      speakPrompt(item.w, $listenCard, $listenSub);
    }

    function buildWrongModal() {
      const list = el('div', { class: 'review-list' },
        wrong.map(item =>
          el('div', { class: 'review-item' },
            el('div', { class: 'review-head' },
              el('span', { class: 'review-word' }, showZhuyin ? rubyWord(item.w, item.z) : item.w),
              window.speechSynthesis ? el('button', {
                class: 'review-speak', 'aria-label': '朗讀',
                onclick: () => App.speak(item.w + '。' + item.m)
              }, '🔊') : null
            ),
            el('div', { class: 'review-meaning' }, item.m)
          )
        )
      );
      const backdrop = el('div', { class: 'modal-backdrop' },
        el('div', { class: 'modal-box', onclick: (e) => e.stopPropagation() },
          el('h3', { class: 'modal-title' }, `🐸 沒跳過的成語小複習（${wrong.length} 題）`),
          list,
          el('button', {
            class: 'action-btn c-green',
            onclick: () => { backdrop.hidden = true; }
          }, '👍 我看完了')
        )
      );
      backdrop.addEventListener('click', () => { backdrop.hidden = true; });
      return backdrop;
    }

    function finish() {
      stopSpeech();
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '🐊', title: `小青蛙被鱷魚吃掉了！` }
        : { emoji: '🏆', title: `青蛙成功過河！打倒 LV.${monster.tier} ${monster.zh}！` };
      let modal = null, extra = null;
      if (wrong.length > 0) {
        modal = buildWrongModal();
        extra = el('div', { style: 'margin-bottom:18px' },
          el('button', {
            class: 'pill-btn on',
            onclick: () => { modal.hidden = false; }
          }, `📖 查看沒跳過的 ${wrong.length} 個成語`)
        );
      }
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `跳過 ${correct} / ${battle.bossMaxHp()} 片荷葉・剩餘血量 ${battle.heroHp()} ❤️`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: startFrogRiver, extra, modal
      });
    }

    show();
  }

  /* ---------- 6. 挑錯字達人（Vic 專屬：點出句子中的錯字並在旁邊顯現正字） ---------- */
  function startTypoHunt() {
    const rawItems = window.TYPO_SENTENCES || [];
    const PUNCT_RE = /[，。！？、；：「」『』（）—…,.!?]/;

    function parseItem(it) {
      const m = it.s.match(/^(.*)〔(.)〕(.*)$/);
      if (!m) return null;
      const before = [...m[1]];
      const badChar = m[2];
      const after = [...m[3]];
      return {
        chars: before.concat([badChar], after),
        badIdx: before.length,
        bad: it.bad || badChar,
        fix: it.fix,
        note: it.note || '',
        plain: m[1] + badChar + m[3]
      };
    }

    const items = rawItems.map(parseItem).filter(Boolean);
    let deck = App.smartShuffle('typoHunt', items);
    let idx = 0, correct = 0, mistakes = 0, nextTimer = null;
    const wrong = [];

    const battle = App.createBattle();
    const monster = battle.monster();
    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $body = el('div');

    App.setScreen([el('div', { class: 'hud' }, $progress, $score), battle.el, $body],
      { title: `${App.levelTitle()}｜挑錯字達人` });
    App.onCleanup(() => clearTimeout(nextTimer));

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $score.textContent = `🧐 抓出 ${correct} / ${battle.bossMaxHp()} 字`;
    }

    function show() {
      clearTimeout(nextTimer);
      if (battle.isHeroDead() || battle.isBossDead()) return finish();
      if (idx >= deck.length) deck = deck.concat(shuffle(items));
      updateHud();
      $body.innerHTML = '';
      window.scrollTo(0, 0);

      const item = deck[idx];
      let solved = false;
      let missedThis = false;

      const $sentence = el('div', { class: 'typo-sentence' });
      const $fb = el('div');

      const $card = el('div', { class: 'card typo-card' },
        el('div', { class: 'typo-badge' }, '🧐 點出句子裡「用錯的字」'),
        $sentence,
        el('div', { class: 'typo-hint' }, '找到錯字後，旁邊會顯示正確的字喔！')
      );

      item.chars.forEach((ch, i) => {
        if (PUNCT_RE.test(ch)) {
          $sentence.appendChild(el('span', { class: 'typo-punct' }, ch));
          return;
        }
        const $unit = el('span', { class: 'typo-unit' });
        const $btn = el('button', { class: 'typo-char' }, ch);
        $unit.appendChild($btn);

        $btn.addEventListener('click', () => {
          if (solved || $btn.disabled) return;
          if (i === item.badIdx) {
            solved = true;
            correct++;
            $btn.classList.add('bad-found');
            $btn.disabled = true;
            // 在錯字正旁邊跳出正確的字！
            const $fixBadge = el('span', { class: 'typo-fix-badge' },
              el('span', { class: 'typo-arrow' }, '→'),
              el('span', { class: 'typo-fix-char' }, item.fix)
            );
            $unit.appendChild($fixBadge);
            // 停用其他字
            $sentence.querySelectorAll('.typo-char').forEach(b => { b.disabled = true; });

            battle.hitBoss();
            App.confetti(24);
            updateHud();

            const isDone = battle.isHeroDead() || battle.isBossDead();
            const goNext = () => {
              if (isDone) return finish();
              idx++;
              show();
            };

            $fb.innerHTML = '';
            $fb.appendChild(el('div', { class: 'feedback good typo-result-box' },
              el('div', { class: 'typo-result-head' }, `🎉 答對了！「${item.bad}」應改成「${item.fix}」`),
              item.note ? el('div', { class: 'typo-note' }, `💡 ${item.note}`) : null,
              el('button', {
                class: isDone ? 'geom-next-btn finish-mode typo-next-btn' : 'geom-next-btn typo-next-btn',
                onclick: goNext
              }, isDone ? '🏆 看結算' : '下一題 ➡️')
            ));
          } else {
            mistakes++;
            if (!missedThis) {
              missedThis = true;
              wrong.push(item);
            }
            $btn.classList.add('wrong-tap');
            $btn.disabled = true;
            battle.hitHero();
            updateHud();

            $fb.innerHTML = '';
            $fb.appendChild(el('div', { class: 'feedback bad' },
              `😅 「${ch}」沒有用錯喔！被 ${monster.zh} 咬一口 (-${battle.bossAtk()} ❤️)，再找找看！`));

            if (battle.isHeroDead()) {
              solved = true;
              $sentence.querySelectorAll('.typo-char').forEach(b => { b.disabled = true; });
              nextTimer = setTimeout(finish, 1100);
            }
          }
        });

        $sentence.appendChild($unit);
      });

      $body.append($card, $fb);
    }

    function buildWrongModal() {
      const list = el('div', { class: 'review-list' },
        wrong.map(item =>
          el('div', { class: 'review-item is-wrong' },
            el('div', { class: 'review-head' },
              el('span', { class: 'review-badge bad' }, '❌ 曾答錯'),
              el('span', { class: 'review-word' }, `${item.bad} → ${item.fix}`)
            ),
            el('div', { class: 'review-meaning' }, item.plain),
            item.note ? el('div', { class: 'typo-review-note' }, `💡 ${item.note}`) : null
          )
        )
      );
      const backdrop = el('div', { class: 'modal-backdrop' },
        el('div', { class: 'modal-box', onclick: (e) => e.stopPropagation() },
          el('h3', { class: 'modal-title' }, `🧐 容易看漏的錯字小複習（${wrong.length} 題）`),
          list,
          el('button', {
            class: 'action-btn c-green',
            onclick: () => { backdrop.hidden = true; }
          }, '👍 我看完了')
        )
      );
      backdrop.addEventListener('click', () => { backdrop.hidden = true; });
      return backdrop;
    }

    function finish() {
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `被 LV.${monster.tier} ${monster.zh} 打敗了！` }
        : { emoji: '🏆', title: `錯字剋星！打倒 LV.${monster.tier} ${monster.zh}！` };
      let modal = null, extra = null;
      if (wrong.length > 0) {
        modal = buildWrongModal();
        extra = el('div', { style: 'margin-bottom:18px' },
          el('button', {
            class: 'pill-btn on',
            onclick: () => { modal.hidden = false; }
          }, `📖 查看錯過的 ${wrong.length} 題解析`)
        );
      }
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `抓出 ${correct} / ${battle.bossMaxHp()} 個錯字（點錯 ${mistakes} 次・剩餘 ${battle.heroHp()} ❤️）`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: startTypoHunt, extra, modal
      });
    }

    show();
  }

  /* ==================== 閱讀理解小偵探 ====================
     你是小偵探，在故事裡找線索：讀（或聽）短文，點句子可以朗讀並標記線索，
     用線索回答問題攻擊怪獸。放大鏡道具會直接高亮正確的線索句。
     題庫格式：[標題, [句子...], [ [問題, 選項, 正解, 線索句索引, 解析, 題型], ... ]]
     Ollie 選項為 [emoji, 名稱] 圖卡；珊珊／Vic 選項為文字。
     題幹與標題不出現正解文字（答案只藏在故事線索裡）。 */
  // 本遊戲補字注音（zyK／zyHard 未收的字＋破音字校正：和ㄏㄜˊ、數ㄕㄨˋ、倒ㄉㄠˇ）
  const READING_ZY_EXTRA = {
    '和':'ㄏㄜˊ','數':'ㄕㄨˋ','倒':'ㄉㄠˇ',
    '明':'ㄇㄧㄥˊ','踢':'ㄊㄧ','回':'ㄏㄨㄟˊ','摸':'ㄇㄛ','線':'ㄒㄧㄢˋ','索':'ㄙㄨㄛˇ','第':'ㄉㄧˋ','句':'ㄐㄩˋ','華':'ㄏㄨㄚˊ','什':'ㄕㄣˊ','麼':'ㄇㄜ˙','牽':'ㄑㄧㄢ','濕':'ㄕ','蔬':'ㄕㄨ','先':'ㄒㄧㄢ','貝':'ㄅㄟˋ','殼':'ㄎㄜˊ','浪':'ㄌㄤˋ','輕':'ㄑㄧㄥ','灘':'ㄊㄢ','螃':'ㄆㄤˊ','蟹':'ㄒㄧㄝˋ','鬧':'ㄋㄠˋ','酸':'ㄙㄨㄢ','淇':'ㄑㄧˊ','淋':'ㄌㄧㄣˊ','圈':'ㄑㄩㄢ','館':'ㄍㄨㄢˇ','玲':'ㄌㄧㄥˊ','伸':'ㄕㄣ','猴':'ㄏㄡˊ','傑':'ㄐㄧㄝˊ','澆':'ㄐㄧㄠ','顧':'ㄍㄨˋ','員':'ㄩㄢˊ','付':'ㄈㄨˋ','錢':'ㄑㄧㄢˊ','溪':'ㄒㄧ','味':'ㄨㄟˋ','檸':'ㄋㄧㄥˊ','檬':'ㄇㄥˊ','箏':'ㄓㄥ','像':'ㄒㄧㄤˋ','覺':'ㄐㄩㄝˊ','攤':'ㄊㄢ','雪':'ㄒㄩㄝˇ','聲':'ㄕㄥ','釣':'ㄉㄧㄠˋ','鈴':'ㄌㄧㄥˊ','薯':'ㄕㄨˇ','瓢':'ㄆㄧㄠˊ','東':'ㄉㄨㄥ','洞':'ㄉㄨㄥˋ','暗':'ㄢˋ',
    '期':'ㄑㄧ','六':'ㄌㄧㄡˋ','芸':'ㄩㄣˊ','譜':'ㄆㄨˇ','蝸':'ㄨㄛ','晶':'ㄐㄧㄥ','碰':'ㄆㄥˋ','怎':'ㄗㄣˇ','牠':'ㄊㄚ','嬤':'ㄇㄚˋ','椒':'ㄐㄧㄠ','庭':'ㄊㄧㄥˊ','拔':'ㄅㄚˊ','捷':'ㄐㄧㄝˊ','扶':'ㄈㄨˊ','位':'ㄨㄟˋ','治':'ㄓˋ','博':'ㄅㄛˊ','自':'ㄗˋ','己':'ㄐㄧˇ','貌':'ㄇㄠˋ','糰':'ㄊㄨㄢˊ','琪':'ㄑㄧˊ','棉':'ㄇㄧㄢˊ','樣':'ㄧㄤˋ','暑':'ㄕㄨˇ','墾':'ㄎㄣˇ','丁':'ㄉㄧㄥ','醒':'ㄒㄧㄥˇ','垃':'ㄌㄜˋ','圾':'ㄙㄜˋ','丟':'ㄉㄧㄡ','喵':'ㄇㄧㄠ','鄰':'ㄌㄧㄣˊ','居':'ㄐㄩ','伯':'ㄅㄛˊ','主':'ㄓㄨˇ','懷':'ㄏㄨㄞˊ','參':'ㄘㄢ','加':'ㄐㄧㄚ','步':'ㄅㄨˋ','雖':'ㄙㄨㄟ','終':'ㄓㄨㄥ','繩':'ㄕㄥˊ','因':'ㄧㄣ','颱':'ㄊㄞˊ','翔':'ㄒㄧㄤˊ','跌':'ㄉㄧㄝˊ','膝':'ㄒㄧ','痛':'ㄊㄨㄥˋ','休':'ㄒㄧㄡ','息':'ㄒㄧˊ','繼':'ㄐㄧˋ','續':'ㄒㄩˋ','哭':'ㄎㄨ','操':'ㄘㄠ','乘':'ㄔㄥˊ','築':'ㄓㄨˊ','巢':'ㄔㄠˊ','搖':'ㄧㄠˊ','為':'ㄨㄟˋ','怕':'ㄆㄚˋ','至':'ㄓˋ','糯':'ㄋㄨㄛˋ','揉':'ㄖㄡˊ','成':'ㄔㄥˊ','浮':'ㄈㄨˊ','芝':'ㄓ','麻':'ㄇㄚˊ','沉':'ㄔㄣˊ','底':'ㄉㄧˇ','形':'ㄒㄧㄥˊ','經':'ㄐㄧㄥ','田':'ㄊㄧㄢˊ','等':'ㄉㄥˇ','倫':'ㄌㄨㄣˊ','屑':'ㄒㄧㄝˋ','班':'ㄅㄢ','身':'ㄕㄣ','體':'ㄊㄧˇ','糬':'ㄕㄨˇ','臭':'ㄔㄡˋ','蔥':'ㄘㄨㄥ','炸':'ㄓㄚˋ','所':'ㄙㄨㄛˇ','芬':'ㄈㄣ','錯':'ㄘㄨㄛˋ','鐘':'ㄓㄨㄥ','辣':'ㄌㄚˋ','觀':'ㄍㄨㄢ','局':'ㄐㄩˊ','介':'ㄐㄧㄝˋ','紹':'ㄕㄠˋ','警':'ㄐㄧㄥˇ','應':'ㄧㄥ','該':'ㄍㄞ','佑':'ㄧㄡˋ','排':'ㄆㄞˊ','岸':'ㄢˋ','餵':'ㄨㄟˋ','壓':'ㄧㄚ','扁':'ㄅㄧㄢˇ','寶':'ㄅㄠˇ','特':'ㄊㄜˋ','理':'ㄌㄧˇ','燒':'ㄕㄠ','踩':'ㄘㄞˇ',
    '修':'ㄒㄧㄡ','已':'ㄧˇ','附':'ㄈㄨˋ','近':'ㄐㄧㄣˋ','壞':'ㄏㄨㄞˋ','總':'ㄗㄨㄥˇ','檢':'ㄐㄧㄢˇ','查':'ㄔㄚˊ','胎':'ㄊㄞ','希':'ㄒㄧ','望':'ㄨㄤˋ','費':'ㄈㄟˋ','吵':'ㄔㄠˇ','確':'ㄑㄩㄝˋ','表':'ㄅㄧㄠˇ','論':'ㄌㄨㄣˋ','題':'ㄊㄧˊ','注':'ㄓㄨˋ','意':'ㄧˋ','越':'ㄩㄝˋ','趕':'ㄍㄢˇ','改':'ㄍㄞˇ','旨':'ㄓˇ','里':'ㄌㄧˇ','淡':'ㄉㄢˋ','哲':'ㄓㄜˊ','許':'ㄒㄩˇ','塑':'ㄙㄨˋ','活':'ㄏㄨㄛˊ','月':'ㄩㄝˋ','傷':'ㄕㄤ','害':'ㄏㄞˋ','而':'ㄦˊ','連':'ㄌㄧㄢˊ','環':'ㄏㄨㄢˊ','境':'ㄐㄧㄥˋ','辦':'ㄅㄢˋ','忘':'ㄨㄤˋ','涵':'ㄏㄢˊ','見':'ㄐㄧㄢˋ','並':'ㄅㄧㄥˋ','證':'ㄓㄥˋ','補':'ㄅㄨˇ','誠':'ㄔㄥˊ','訴':'ㄙㄨˋ','藉':'ㄐㄧㄝˋ','誤':'ㄨˋ','慣':'ㄍㄨㄢˋ','難':'ㄋㄢˊ','持':'ㄔˊ','肯':'ㄎㄣˇ','傍':'ㄅㄤˋ','熟':'ㄕㄨˊ','搓':'ㄘㄨㄛ','伍':'ㄨˇ','隔':'ㄍㄜˊ','壁':'ㄅㄧˋ','周':'ㄓㄡ','剛':'ㄍㄤ','認':'ㄖㄣˋ','辛':'ㄒㄧㄣ','苦':'ㄎㄨˇ','植':'ㄓˊ','柏':'ㄅㄞˇ','挖':'ㄨㄚ','填':'ㄊㄧㄢˊ','光':'ㄍㄨㄤ','沃':'ㄨㄛˋ','施':'ㄕ','命':'ㄇㄧㄥˋ','較':'ㄐㄧㄠˋ','耐':'ㄋㄞˋ','志':'ㄓˋ','陳':'ㄔㄣˊ','頁':'ㄧㄝˋ','黏':'ㄋㄧㄢˊ','者':'ㄓㄜˇ','責':'ㄗㄜˊ','閱':'ㄩㄝˋ','萱':'ㄒㄩㄢ','半':'ㄅㄢˋ','絆':'ㄅㄢˋ','飽':'ㄅㄠˇ','穩':'ㄨㄣˇ','充':'ㄔㄨㄥ','換':'ㄏㄨㄢˋ','其':'ㄑㄧˊ','適':'ㄕˋ','助':'ㄓㄨˋ','易':'ㄧˋ','鳳':'ㄈㄥˋ','梨':'ㄌㄧˊ','酥':'ㄙㄨ','傅':'ㄈㄨˋ','齊':'ㄑㄧˊ','聊':'ㄌㄧㄠˊ','速':'ㄙㄨˋ','品':'ㄆㄧㄣˇ','質':'ㄓˊ','虎':'ㄏㄨˇ','夠':'ㄍㄡˋ','傳':'ㄔㄨㄢˊ','承':'ㄔㄥˊ','灣':'ㄨㄢ','產':'ㄔㄢˇ','久':'ㄐㄧㄡˇ','迷':'ㄇㄧˊ','屋':'ㄨ','簷':'ㄧㄢˊ','散':'ㄙㄢˋ','知':'ㄓ','識':'ㄕˋ','尋':'ㄒㄩㄣˊ','啟':'ㄑㄧˇ','級':'ㄐㄧˊ','同':'ㄊㄨㄥˊ','討':'ㄊㄠˇ','貴':'ㄍㄨㄟˋ','係':'ㄒㄧˋ','式':'ㄕˋ','庫':'ㄎㄨˋ','筋':'ㄐㄧㄣ','功':'ㄍㄨㄥ','設':'ㄕㄜˋ','未':'ㄨㄟˋ','享':'ㄒㄧㄤˇ','鼓':'ㄍㄨˇ','勵':'ㄌㄧˋ','努':'ㄋㄨˇ','存':'ㄘㄨㄣˊ','堅':'ㄐㄧㄢ','固':'ㄍㄨˋ','講':'ㄐㄧㄤˇ','彤':'ㄊㄨㄥˊ','雄':'ㄒㄩㄥˊ','往':'ㄨㄤˇ','揮':'ㄏㄨㄟ','德':'ㄉㄜˊ','念':'ㄋㄧㄢˋ','繞':'ㄖㄠˋ','社':'ㄕㄜˋ','區':'ㄑㄩ','欄':'ㄌㄢˊ','慌':'ㄏㄨㄤ','楚':'ㄔㄨˇ','互':'ㄏㄨˋ','展':'ㄓㄢˇ','問':'ㄨㄣˋ','懂':'ㄉㄨㄥˇ','悉':'ㄒㄧˊ','景':'ㄐㄧㄥˇ','豔':'ㄧㄢˋ','引':'ㄧㄣˇ','共':'ㄍㄨㄥˋ','鳴':'ㄇㄧㄥˊ','厲':'ㄌㄧˋ','負':'ㄈㄨˋ','恢':'ㄏㄨㄟ','復':'ㄈㄨˋ','育':'ㄩˋ','困':'ㄎㄨㄣˋ','團':'ㄊㄨㄢˊ','解':'ㄐㄧㄝˇ','決':'ㄐㄩㄝˋ','算':'ㄙㄨㄢˋ','闆':'ㄅㄢˇ','欣':'ㄒㄧㄣ','賞':'ㄕㄤˇ','宜':'ㄧˊ','勳':'ㄒㄩㄣ','平':'ㄆㄧㄥˊ','糊':'ㄏㄨˊ','醫':'ㄧ','螢':'ㄧㄥˊ','幕':'ㄇㄨˋ','議':'ㄧˋ','亂':'ㄌㄨㄢˋ','指':'ㄓˇ','勢':'ㄕˋ','績':'ㄐㄧ','仍':'ㄖㄥˊ','守':'ㄕㄡˇ','預':'ㄩˋ','化':'ㄏㄨㄚˋ','柔':'ㄖㄡˊ','滷':'ㄌㄨˇ','凱':'ㄎㄞˇ','肚':'ㄉㄨˋ','咕':'ㄍㄨ','嚕':'ㄌㄨ','些':'ㄒㄧㄝ','受':'ㄕㄡˋ','煩':'ㄈㄢˊ','郊':'ㄐㄧㄠ','喊':'ㄏㄢˇ','累':'ㄌㄟˋ','亭':'ㄊㄧㄥˊ','弄':'ㄋㄨㄥˋ','髒':'ㄗㄤ','汗':'ㄏㄢˋ','基':'ㄐㄧ','邀':'ㄧㄠ','羞':'ㄒㄧㄡ','融':'ㄖㄨㄥˊ','入':'ㄖㄨˋ','趣':'ㄑㄩˋ',
    '待':'ㄉㄞˋ','留':'ㄌㄧㄡˊ','陪':'ㄆㄟˊ','偵':'ㄓㄣ','探':'ㄊㄢˋ','藏':'ㄘㄤˋ','某':'ㄇㄡˇ','推':'ㄊㄨㄟ','破':'ㄆㄛˋ','案':'ㄢˋ','只':'ㄓˇ','向':'ㄒㄧㄤˋ',
    '摺':'ㄓㄜˊ','沖':'ㄔㄨㄥ','綿':'ㄇㄧㄢˊ','敲':'ㄑㄧㄠ','玻':'ㄅㄛ','璃':'ㄌㄧˊ','虹':'ㄏㄨㄥˊ','裹':'ㄍㄨㄛˇ','煙':'ㄧㄢ',
    '拌':'ㄅㄢˋ','捏':'ㄋㄧㄝ','狀':'ㄓㄨㄤˋ','尖':'ㄐㄧㄢ','歲':'ㄙㄨㄟˋ','擠':'ㄐㄧˇ','膏':'ㄍㄠ','量':'ㄌㄧㄤˋ','廊':'ㄌㄤˊ','翅':'ㄔˋ','膀':'ㄅㄤˇ','獸':'ㄕㄡˋ','織':'ㄓ','蔭':'ㄧㄣˋ','址':'ㄓˇ','值':'ㄓˊ','飼':'ㄙˋ'
  };

  const READING_RAW = {
    k: [
      ['公園的早上', ['小明在公園踢球。', '球滾到樹下，一隻小狗把球叼回來。', '小明摸摸小狗，說謝謝。'],
        [['誰把球叼回來？', [['🐶', '小狗'], ['🐱', '小貓'], ['🐰', '小兔']], '小狗', 1, '線索在第二句：小狗把球叼回來。', '聽故事選圖片']]],
      ['早餐店', ['媽媽帶小華去早餐店。', '小華喝豆漿，吃了一個蛋餅。', '吃完他把盤子放好。'],
        [['小華喝了什麼？', [['🥛', '豆漿'], ['🧃', '果汁'], ['🍵', '熱茶']], '豆漿', 1, '線索在第二句：小華喝的是豆漿。', '聽故事選圖片']]],
      ['下雨天', ['天空下起雨。', '姐姐打開黃色雨傘，牽著弟弟走回家。', '他們的鞋子沒有濕。'],
        [['姐姐打開什麼？', [['☂️', '雨傘'], ['🧢', '帽子'], ['🎈', '氣球']], '雨傘', 1, '線索在第二句：姐姐打開黃色雨傘。', '聽故事選圖片']]],
      ['菜市場', ['奶奶去菜市場買菜。', '她買了紅紅的番茄和綠綠的青菜。', '回家煮湯給大家喝。'],
        [['奶奶買了什麼紅紅的蔬菜？', [['🍅', '番茄'], ['🥒', '小黃瓜'], ['🍆', '茄子']], '番茄', 1, '線索在第二句：紅紅的是番茄。', '聽故事選圖片']]],
      ['學校午餐', ['今天午餐有白飯和玉米湯。', '小安先洗手，再坐下來吃飯。', '他吃得乾乾淨淨。'],
        [['小安吃飯前先做什麼？', [['🧼', '洗手'], ['🪥', '刷牙'], ['👟', '穿鞋']], '洗手', 1, '線索在第二句：小安先洗手，再吃飯。', '聽故事選圖片']]],
      ['海邊玩沙', ['爸爸帶我們去海邊玩沙。', '我堆了一座城堡，妹妹撿到貝殼。', '海浪輕輕拍著沙灘。'],
        [['妹妹撿到什麼？', [['🐚', '貝殼'], ['🪨', '石頭'], ['🦀', '螃蟹']], '貝殼', 1, '線索在第二句：妹妹撿到貝殼。', '聽故事選圖片']]],
      ['夜市', ['夜市好熱鬧。', '哥哥買了一串糖葫蘆，甜甜酸酸的。', '我喝了一杯冬瓜茶。'],
        [['哥哥買了什麼甜甜的點心？', [['🍡', '糖葫蘆'], ['🍦', '冰淇淋'], ['🍩', '甜甜圈']], '糖葫蘆', 1, '線索在第二句：哥哥買了糖葫蘆。', '聽故事選圖片']]],
      ['圖書館', ['小玲在圖書館看故事書。', '書裡有一隻會飛的龍。', '她看完把書放回書架。'],
        [['書裡有什麼會飛的動物？', [['🐉', '龍'], ['🦋', '蝴蝶'], ['🐦', '小鳥']], '龍', 1, '線索在第二句：書裡有一隻會飛的龍。', '聽故事選圖片']]],
      ['動物園', ['動物園裡，長頸鹿伸長脖子吃樹葉。', '猴子在樹上跳來跳去。', '大象用鼻子噴水。'],
        [['誰伸長脖子吃樹葉？', [['🦒', '長頸鹿'], ['🐒', '猴子'], ['🐘', '大象']], '長頸鹿', 0, '線索在第一句：長頸鹿伸長脖子吃樹葉。', '聽故事選圖片']]],
      ['種花', ['老師給每個人一顆小豆子。', '小傑把豆子種在土裡，每天澆水。', '幾天後，冒出小綠芽。'],
        [['小傑每天做什麼照顧豆子？', [['💧', '澆水'], ['✂️', '剪葉子'], ['🎵', '唱歌']], '澆水', 1, '線索在第二句：小傑每天澆水。', '聽故事選圖片']]],
      ['去外婆家', ['我們搭公車去外婆家。', '公車停下來，司機打開門。', '我跟司機說謝謝。'],
        [['我們搭什麼去外婆家？', [['🚌', '公車'], ['🚲', '腳踏車'], ['🚂', '火車']], '公車', 0, '線索在第一句：我們搭公車去外婆家。', '聽故事選圖片']]],
      ['便利商店', ['爸爸去便利商店買牛奶。', '店員把牛奶放進袋子。', '爸爸付錢後說謝謝。'],
        [['爸爸買了什麼？', [['🥛', '牛奶'], ['🍞', '麵包'], ['🍎', '蘋果']], '牛奶', 0, '線索在第一句：爸爸買的是牛奶。', '聽故事選圖片']]],
      ['溪邊', ['我們在溪邊看魚。', '小魚在水裡游來游去。', '青蛙坐在石頭上叫。'],
        [['誰坐在石頭上叫？', [['🐸', '青蛙'], ['🐟', '小魚'], ['🦆', '鴨子']], '青蛙', 2, '線索在第三句：青蛙坐在石頭上叫。', '聽故事選圖片']]],
      ['生日', ['今天是妹妹的生日。', '媽媽做了一個草莓蛋糕。', '我們唱生日快樂歌。'],
        [['蛋糕是什麼口味的？', [['🍓', '草莓'], ['🍫', '巧克力'], ['🍋', '檸檬']], '草莓', 1, '線索在第二句：媽媽做的是草莓蛋糕。', '聽故事選圖片']]],
      ['農場', ['農場裡，母雞生了雞蛋。', '爺爺把雞蛋放進籃子。', '小雞跟在母雞後面。'],
        [['爺爺把什麼放進籃子？', [['🥚', '雞蛋'], ['🍎', '蘋果'], ['🥕', '紅蘿蔔']], '雞蛋', 1, '線索在第二句：爺爺把雞蛋放進籃子。', '聽故事選圖片']]],
      ['草地', ['風好大，哥哥在草地放風箏。', '風箏飛得高高的，像一隻大鳥。', '我在旁邊拍手。'],
        [['哥哥在草地放什麼？', [['🪁', '風箏'], ['🎈', '氣球'], ['🫧', '泡泡']], '風箏', 0, '線索在第一句：哥哥在草地放風箏。', '聽故事選圖片']]],
      ['睡覺前', ['睡覺前，小美去刷牙。', '她刷了上面和下面的牙齒。', '刷完牙，她上床睡覺。'],
        [['小美睡覺前先做什麼？', [['🪥', '刷牙'], ['📖', '看書'], ['🎨', '畫畫']], '刷牙', 0, '線索在第一句：小美睡覺前去刷牙。', '聽故事選圖片']]],
      ['水果攤', ['水果攤有香蕉、蘋果和西瓜。', '媽媽買了大西瓜回家。', '西瓜切開，紅紅的，好甜。'],
        [['媽媽買了哪一種大水果？', [['🍉', '西瓜'], ['🍌', '香蕉'], ['🍎', '蘋果']], '西瓜', 1, '線索在第二句：媽媽買了大西瓜。', '聽故事選圖片']]],
      ['山上冬天', ['冬天，山上下雪了。', '我們穿厚外套，堆了一個雪人。', '雪人有紅蘿蔔鼻子。'],
        [['雪人的鼻子是什麼做的？', [['🥕', '紅蘿蔔'], ['🍅', '番茄'], ['🍓', '草莓']], '紅蘿蔔', 2, '線索在第三句：雪人有紅蘿蔔鼻子。', '聽故事選圖片']]],
      ['馬路上', ['消防車開過馬路，聲音好大。', '消防員叔叔去救火。', '大家站在路邊讓消防車先過。'],
        [['消防員叔叔去做什麼？', [['🔥', '救火'], ['🏊', '游泳'], ['🎣', '釣魚']], '救火', 1, '線索在第二句：消防員叔叔去救火。', '聽故事選圖片']]],
      ['送信', ['郵差叔叔騎機車送信。', '他把信放進信箱。', '奶奶收到信，開心地笑了。'],
        [['郵差叔叔把信放進哪裡？', [['📬', '信箱'], ['🎒', '書包'], ['🧺', '籃子']], '信箱', 1, '線索在第二句：他把信放進信箱。', '聽故事選圖片']]],
      ['路邊點心', ['冬天，路邊有烤地瓜。', '地瓜熱熱的，香香的。', '爸爸買了一個分給我吃。'],
        [['路邊賣的熱熱點心是什麼？', [['🍠', '地瓜'], ['🌽', '玉米'], ['🥔', '馬鈴薯']], '地瓜', 0, '線索在第一句：路邊有烤地瓜。', '聽故事選圖片']]],
      ['花園', ['花園裡開了好多花。', '一隻蝴蝶停在花上喝花蜜。', '蜜蜂也飛來了。'],
        [['誰停在花上喝花蜜？', [['🦋', '蝴蝶'], ['🐝', '蜜蜂'], ['🐞', '瓢蟲']], '蝴蝶', 1, '線索在第二句：蝴蝶停在花上喝花蜜。', '聽故事選圖片']]],
      ['火車旅行', ['我們搭火車去台東。', '窗外有山和海。', '火車過山洞時，裡面暗暗的。'],
        [['火車過哪裡時，裡面暗暗的？', [['🚇', '山洞'], ['🌉', '大橋'], ['🏠', '車站']], '山洞', 2, '線索在第三句：火車過山洞時暗暗的。', '聽故事選圖片']]],
      ['院子裡', ['小兔在院子裡跳來跳去。', '牠吃了一根紅蘿蔔，耳朵動一動。', '吃完牠躲到草叢裡休息。'],
        [['小兔吃了什麼？', [['🥕', '紅蘿蔔'], ['🍌', '香蕉'], ['🍎', '蘋果']], '紅蘿蔔', 1, '線索在第二句：小兔吃了一根紅蘿蔔。', '聽故事選圖片']]],
      ['廚房香香的', ['奶奶在廚房煮湯。', '湯裡有玉米和雞蛋，香香的。', '大家一起喝湯，好開心。'],
        [['湯裡有什麼黃黃的？', [['🌽', '玉米'], ['🍌', '香蕉'], ['🍋', '檸檬']], '玉米', 1, '線索在第二句：湯裡有玉米和雞蛋。', '聽故事選圖片']]],
      ['美術課', ['老師發給大家色紙。', '我摺了一隻紙飛機，弟弟摺了一朵花。', '我們把作品貼在牆上。'],
        [['我摺了什麼？', [['🛩️', '紙飛機'], ['🌸', '花'], ['⛵', '小船']], '紙飛機', 1, '線索在第二句：我摺了一隻紙飛機。', '聽故事選圖片']]],
      ['出門前', ['媽媽的包包裡有鑰匙和錢包。', '出門前，她拿出太陽眼鏡戴上。', '我們一起去公園玩。'],
        [['媽媽戴上什麼出門？', [['🕶️', '太陽眼鏡'], ['🧢', '帽子'], ['🧣', '圍巾']], '太陽眼鏡', 1, '線索在第二句：她拿出太陽眼鏡戴上。', '聽故事選圖片']]],
      ['樹上的家', ['樹上有一個鳥巢。', '鳥媽媽飛回來，餵小鳥吃蟲。', '小鳥張開嘴巴，叫個不停。'],
        [['鳥媽媽餵小鳥吃什麼？', [['🐛', '蟲'], ['🍚', '白飯'], ['🐟', '小魚']], '蟲', 1, '線索在第二句：鳥媽媽餵小鳥吃蟲。', '聽故事選圖片']]],
      ['幫忙洗車', ['爸爸拿水管沖車子。', '我用海綿擦車門，泡泡好多。', '車子變得亮亮的。'],
        [['我用什麼擦車門？', [['🧽', '海綿'], ['🧺', '毛巾'], ['🧹', '掃把']], '海綿', 1, '線索在第二句：我用海綿擦車門。', '聽故事選圖片']]],
      ['圓圓的肚子', ['熊貓坐著慢慢咬竹子。', '牠的肚子圓圓的，好可愛。', '大家輕輕看，不敲玻璃。'],
        [['熊貓在吃什麼？', [['🎋', '竹子'], ['🍌', '香蕉'], ['🍎', '蘋果']], '竹子', 0, '線索在第一句：熊貓坐著慢慢咬竹子。', '聽故事選圖片']]],
      ['下課時間', ['下課了，我們去操場。', '哥哥踢足球，我跳繩。', '鐘響了，我們回教室。'],
        [['我在操場做什麼？', [['🪢', '跳繩'], ['⚽', '踢足球'], ['🏀', '打籃球']], '跳繩', 1, '線索在第二句：哥哥踢足球，我跳繩。', '聽故事選圖片']]],
      ['菜園裡', ['奶奶種了南瓜和青菜。', '南瓜長得大大的，藏在葉子下面。', '我幫奶奶提水桶澆水。'],
        [['什麼藏在葉子下面？', [['🎃', '南瓜'], ['🍉', '西瓜'], ['🍅', '番茄']], '南瓜', 1, '線索在第二句：南瓜藏在葉子下面。', '聽故事選圖片']]],
      ['雨停了', ['雨停了，天空出現彩虹。', '彩虹有紅色、黃色和藍色。', '妹妹指著天空笑了。'],
        [['雨停後，天空出現什麼？', [['🌈', '彩虹'], ['🌙', '月亮'], ['⭐', '星星']], '彩虹', 0, '線索在第一句：天空出現彩虹。', '聽故事選圖片']]],
      ['寄包裹', ['媽媽去郵局寄包裹。', '阿姨把包裹貼上貼紙，放進大箱子。', '媽媽說，包裹要寄給外婆。'],
        [['包裹要寄給誰？', [['👵', '外婆'], ['👴', '爺爺'], ['👩‍🏫', '老師']], '外婆', 2, '線索在第三句：包裹要寄給外婆。', '聽故事選圖片']]],
      ['熱熱的水', ['冬天，我們去泡溫泉。', '水熱熱的，冒著白白的煙。', '泡完以後，身體暖暖的。'],
        [['我們去泡什麼？', [['♨️', '溫泉'], ['🏊', '游泳池'], ['🌊', '海水']], '溫泉', 0, '線索在第一句：我們去泡溫泉。', '聽故事選圖片']]]
    ],
    g12: [
      ['借書的一天', ['星期六早上，小芸和媽媽去圖書館。', '她借了一本恐龍故事書，還借了一本畫畫書。', '回家後，她先看恐龍書，看到大恐龍吃樹葉。', '媽媽說，睡覺前可以再看一本。'],
        [['小芸在哪裡借書？', ['圖書館', '學校', '書店'], '圖書館', 0, '第一句就說了：小芸和媽媽去圖書館借書。', '找線索'],
         ['她回家先看哪一本書？', ['恐龍書', '畫畫書', '食譜書'], '恐龍書', 2, '第三句說她回家先看恐龍書。', '找線索']]],
      ['雨後的公園', ['下午下了一場雨，雨停後，小宇去公園。', '他在草地上看到一隻蝸牛慢慢爬。', '樹葉上還有小水滴，亮晶晶的。', '小宇蹲下來，輕輕看，沒有碰蝸牛。'],
        [['小宇在草地上看到什麼？', ['蝸牛', '青蛙', '蝴蝶'], '蝸牛', 1, '第二句說他在草地上看到一隻蝸牛。', '找線索'],
         ['他怎麼看蝸牛？', ['輕輕看，沒有碰蝸牛', '把牠抓起來', '用腳踢牠'], '輕輕看，沒有碰蝸牛', 3, '第四句說他輕輕看，沒有碰蝸牛。', '找線索']]],
      ['阿嬤的菜園', ['阿嬤的菜園裡有番茄和青椒。', '早上，阿嬤提著水桶去澆水。', '小庭幫忙拔草，還撿到一顆小石頭。', '中午，阿嬤用番茄煮湯給大家喝。'],
        [['阿嬤提著什麼去澆水？', ['水桶', '籃子', '雨傘'], '水桶', 1, '第二句說阿嬤提著水桶去澆水。', '找線索'],
         ['中午喝的湯是用什麼煮的？', ['番茄', '青椒', '石頭'], '番茄', 3, '第四句說阿嬤用番茄煮湯。', '找線索']]],
      ['捷運上', ['小安和爸爸搭捷運去動物園。', '車上人很多，他們站著扶好把手。', '一位阿姨站起來，讓小安坐下。', '小安說：「謝謝阿姨！」'],
        [['他們搭捷運去哪裡？', ['動物園', '學校', '夜市', '海邊'], '動物園', 0, '第一句說他們搭捷運去動物園。', '找線索'],
         ['小安坐下後說了什麼？', ['謝謝阿姨', '我想睡覺', '快一點'], '謝謝阿姨', 3, '第四句是小安說的話：謝謝阿姨。', '找線索']]],
      ['早餐店的阿姨', ['學校旁邊有一家早餐店。', '阿姨每天早上做蛋餅和三明治。', '小博最喜歡吃蛋餅，還會自己把盤子收好。', '阿姨笑著說：「你真有禮貌！」'],
        [['小博最喜歡吃什麼？', ['蛋餅', '三明治', '飯糰'], '蛋餅', 2, '第三句說小博最喜歡吃蛋餅。', '找線索']]],
      ['種綠豆', ['老師讓大家種綠豆。', '小琪把綠豆放在濕濕的棉花上。', '過了三天，綠豆冒出小芽。', '她每天畫下綠豆的樣子。'],
        [['小琪把綠豆放在哪裡？', ['濕濕的棉花上', '土裡', '水杯裡'], '濕濕的棉花上', 1, '第二句說她把綠豆放在濕濕的棉花上。', '找線索'],
         ['過了幾天，綠豆冒出小芽？', ['三天', '一天', '十天'], '三天', 2, '第三句說過了三天冒出小芽。', '找線索']]],
      ['海邊玩水', ['暑假，我們去墾丁的海邊玩。', '哥哥在沙灘上堆城堡，我撿貝殼。', '媽媽提醒我們，太陽很大，要戴帽子。', '回家前，我們把垃圾丟進垃圾桶。'],
        [['媽媽提醒大家要做什麼？', ['戴帽子', '吃冰', '游泳'], '戴帽子', 2, '第三句說媽媽提醒大家要戴帽子。', '找線索'],
         ['回家前，他們把垃圾丟到哪裡？', ['垃圾桶', '海裡', '沙灘上'], '垃圾桶', 3, '第四句說他們把垃圾丟進垃圾桶。', '找線索']]],
      ['小貓找家', ['巷子裡有一隻小貓，一直喵喵叫。', '鄰居阿伯給牠水喝，還幫牠找主人。', '下午，一個姐姐跑來，說小貓是她家的。', '小貓回到姐姐懷裡，不叫了。'],
        [['誰給小貓水喝？', ['鄰居阿伯', '姐姐', '老師'], '鄰居阿伯', 1, '第二句說鄰居阿伯給牠水喝。', '找線索'],
         ['小貓最後回到誰的懷裡？', ['姐姐', '阿伯', '媽媽'], '姐姐', 3, '第四句說小貓回到姐姐懷裡。', '找線索']]],
      ['運動會', ['今天學校開運動會。', '小潔參加跑步比賽，她跑得很快。', '雖然沒有得第一名，她還是笑著跑到終點。', '老師說：「跑完全程就是很棒！」'],
        [['小潔參加什麼比賽？', ['跑步', '跳繩', '游泳'], '跑步', 1, '第二句說小潔參加跑步比賽。', '找線索'],
         ['老師覺得小潔很棒的原因是什麼？', ['她跑完全程', '她得第一名', '她跑得最快'], '她跑完全程', 3, '第四句老師說：跑完全程就是很棒。', '找線索']]],
      ['夜市小吃', ['晚上，我們去夜市。', '爸爸買了地瓜球，媽媽買了冬瓜茶。', '我選了一串糖葫蘆，酸酸甜甜的。', '吃完後，我們把竹籤丟進垃圾桶。'],
        [['媽媽買了什麼喝的？', ['冬瓜茶', '珍珠奶茶', '果汁'], '冬瓜茶', 1, '第二句說媽媽買了冬瓜茶。', '找線索'],
         ['吃完糖葫蘆後，竹籤要丟到哪裡？', ['垃圾桶', '地上', '口袋裡'], '垃圾桶', 3, '第四句說把竹籤丟進垃圾桶。', '找線索']]],
      ['颱風天', ['颱風來的晚上，風雨很大。', '爸爸把陽台的花盆搬進來。', '媽媽準備了手電筒，放在桌上。', '我們在家裡聽雨聲，早早睡覺。'],
        [['爸爸把什麼搬進來？', ['花盆', '腳踏車', '桌子'], '花盆', 1, '第二句說爸爸把陽台的花盆搬進來。', '找線索'],
         ['媽媽把手電筒放在哪裡？', ['桌上', '床上', '門口'], '桌上', 2, '第三句說手電筒放在桌上。', '找線索']]],
      ['學騎腳踏車', ['小翔第一次學騎腳踏車。', '爸爸在後面扶著車，慢慢跑。', '小翔跌倒一次，膝蓋有點痛。', '他休息一下，又繼續騎。'],
        [['誰在後面扶著車？', ['爸爸', '媽媽', '哥哥'], '爸爸', 1, '第二句說爸爸在後面扶著車。', '找線索'],
         ['跌倒後，小翔怎麼做？', ['休息一下，又繼續騎', '回家哭', '不騎了'], '休息一下，又繼續騎', 3, '第四句說他休息一下，又繼續騎。', '找線索']]],
      ['學校的榕樹', ['學校操場旁有一棵大榕樹。', '夏天，我們在樹下乘涼、看書。', '小鳥在大榕樹上築巢，早上會唱歌。', '老師說，不要搖樹，讓小鳥安心住。'],
        [['小鳥在哪裡築巢？', ['大榕樹上', '教室裡', '操場上'], '大榕樹上', 2, '第三句說小鳥在大榕樹上築巢。', '找線索'],
         ['老師為什麼說不要搖樹？', ['讓小鳥安心住', '怕樹倒下', '怕下雨'], '讓小鳥安心住', 3, '第四句說不要搖樹，讓小鳥安心住。', '找線索']]],
      ['做湯圓', ['冬至那天，奶奶帶我做湯圓。', '我們把糯米粉加水，揉成小圓球。', '湯圓煮好後，浮在熱湯上。', '我吃的是芝麻口味，香香的。'],
        [['湯圓煮好後會怎麼樣？', ['浮在熱湯上', '沉在水底', '變成方形'], '浮在熱湯上', 2, '第三句說湯圓煮好後浮在熱湯上。', '找線索'],
         ['我吃的湯圓是什麼口味？', ['芝麻', '花生', '紅豆'], '芝麻', 3, '第四句說我吃的是芝麻口味。', '找線索']]],
      ['搭火車去花蓮', ['我們搭火車去花蓮看阿公。', '火車經過山洞，又經過大橋。', '窗外有綠綠的稻田。', '阿公在車站等我們，手裡拿著香蕉。'],
        [['火車窗外有什麼？', ['綠綠的稻田', '大海', '雪山'], '綠綠的稻田', 2, '第三句說窗外有綠綠的稻田。', '找線索'],
         ['阿公手裡拿著什麼？', ['香蕉', '蘋果', '蛋糕'], '香蕉', 3, '第四句說阿公手裡拿著香蕉。', '找線索']]],
      ['幫忙掃地', ['下課後，小倫看到教室地上有紙屑。', '他拿掃把，把紙屑掃起來。', '班長把垃圾桶拿過來。', '教室變乾淨了，大家都開心。'],
        [['小倫用什麼掃紙屑？', ['掃把', '抹布', '水桶'], '掃把', 1, '第二句說他拿掃把掃紙屑。', '找線索'],
         ['班長拿了什麼過來？', ['垃圾桶', '掃把', '椅子'], '垃圾桶', 2, '第三句說班長把垃圾桶拿過來。', '找線索']]],
      ['小狗洗澡', ['我們家的小狗叫布丁。', '星期天，姐姐幫布丁洗澡。', '布丁身上都是泡泡，搖搖身體，水花飛出來。', '洗完後，牠聞起來香香的。'],
        [['小狗叫什麼名字？', ['布丁', '巧克力', '麻糬'], '布丁', 0, '第一句說小狗叫布丁。', '找線索'],
         ['洗完澡後，布丁聞起來怎麼樣？', ['香香的', '臭臭的', '酸酸的'], '香香的', 3, '第四句說牠聞起來香香的。', '找線索']]],
      ['市場買魚', ['媽媽去市場買魚。', '魚攤的叔叔把魚裝進袋子，還送了一把蔥。', '回家後，媽媽把魚蒸好，淋上醬油。', '晚餐大家吃得很開心。'],
        [['叔叔送了什麼給媽媽？', ['一把蔥', '一顆蛋', '一包米'], '一把蔥', 1, '第二句說叔叔送了一把蔥。', '找線索'],
         ['媽媽怎麼煮魚？', ['把魚蒸好', '把魚炸好', '把魚煮湯'], '把魚蒸好', 2, '第三句說媽媽把魚蒸好。', '找線索']]],
      ['下課玩跳繩', ['下課時間，小芬和朋友玩跳繩。', '她們輪流跳，一起算到一百下。', '有人跳錯，大家笑一笑，再重新開始。', '上課鐘響，她們把跳繩收好。'],
        [['她們算到幾下？', ['一百下', '十下', '五十下'], '一百下', 1, '第二句說她們算到一百下。', '找線索'],
         ['上課鐘響後，她們做什麼？', ['把跳繩收好', '繼續跳', '跑去買東西'], '把跳繩收好', 3, '第四句說她們把跳繩收好。', '找線索']]],
      ['冬天喝薑茶', ['冬天早上很冷。', '外婆煮了一鍋薑茶，熱熱的，辣辣的。', '我喝一小杯，身體暖起來。', '外婆說，喝完要穿外套再出門。'],
        [['薑茶喝起來怎麼樣？', ['熱熱的，辣辣的', '冰冰的，甜甜的', '酸酸的'], '熱熱的，辣辣的', 1, '第二句說薑茶熱熱的，辣辣的。', '找線索'],
         ['外婆說出門前要穿什麼？', ['外套', '雨衣', '泳衣'], '外套', 3, '第四句說要穿外套再出門。', '找線索']]],
      ['參觀消防局', ['我們去參觀消防局。', '消防員叔叔介紹消防車，還讓我們看水帶。', '他說，聽到警報時，要走樓梯，不要搭電梯。', '大家都記住了。'],
        [['聽到警報時，應該怎麼走？', ['走樓梯', '搭電梯', '躲在桌下'], '走樓梯', 2, '第三句說要走樓梯，不要搭電梯。', '找線索']]],
      ['媽媽的生日卡', ['媽媽生日快到了。', '小佑用色紙做了一張卡片。', '他在卡片上畫一朵花，還寫「媽媽我愛你」。', '媽媽收到卡片，笑得很開心。'],
        [['小佑在卡片上畫了什麼？', ['一朵花', '一隻貓', '一顆星星'], '一朵花', 2, '第三句說他在卡片上畫一朵花。', '找線索']]],
      ['池塘邊', ['公園的池塘裡有三隻鴨子。', '牠們排成一列，慢慢游。', '最小的鴨子跟在最後面。', '岸邊的小朋友輕輕看，不餵牠們吃東西。'],
        [['池塘裡有幾隻鴨子？', ['三隻', '兩隻', '五隻'], '三隻', 0, '第一句說池塘裡有三隻鴨子。', '找線索'],
         ['最小的鴨子游在哪裡？', ['最後面', '最前面', '中間'], '最後面', 2, '第三句說最小的鴨子跟在最後面。', '找線索']]],
      ['回收日', ['星期三是回收日。', '爸爸把紙箱壓扁，媽媽把寶特瓶洗乾淨。', '我幫忙把舊報紙綁好。', '回收車來了，我們把東西交給叔叔。'],
        [['爸爸把紙箱怎麼處理？', ['壓扁', '燒掉', '藏起來'], '壓扁', 1, '第二句說爸爸把紙箱壓扁。', '找線索'],
         ['媽媽把寶特瓶怎麼處理？', ['洗乾淨', '丟進河裡', '踩扁'], '洗乾淨', 1, '第二句說媽媽把寶特瓶洗乾淨。', '找線索']]],
      ['第一次做餅乾', ['媽媽教我做餅乾。', '我們把麵粉和蛋拌在一起，捏成星星形狀。', '餅乾烤好後，香香脆脆的。', '我把餅乾分給鄰居弟弟吃。'],
        [['餅乾捏成什麼形狀？', ['星星', '圓形', '愛心'], '星星', 1, '第二句說把麵團捏成星星形狀。', '找線索'],
         ['我把餅乾分給誰？', ['鄰居弟弟', '老師', '哥哥'], '鄰居弟弟', 3, '第四句說我把餅乾分給鄰居弟弟。', '找線索']]],
      ['去河邊撿石頭', ['爸爸帶我去河邊玩。', '我們撿了圓圓的石頭，洗乾淨帶回家。', '媽媽把石頭排在花盆旁邊。', '下雨天，石頭變得亮亮的。'],
        [['撿到的石頭是什麼形狀？', ['圓圓的', '尖尖的', '方方的'], '圓圓的', 1, '第二句說我們撿了圓圓的石頭。', '找線索'],
         ['石頭排在哪裡？', ['花盆旁邊', '門口', '桌上'], '花盆旁邊', 2, '第三句說媽媽把石頭排在花盆旁邊。', '找線索']]],
      ['弟弟學刷牙', ['弟弟三歲，開始學刷牙。', '姐姐擠一點牙膏，教他慢慢刷。', '弟弟刷完，張開嘴巴給媽媽看。', '媽媽說，他的牙齒白白亮亮。'],
        [['誰教弟弟刷牙？', ['姐姐', '爸爸', '奶奶'], '姐姐', 1, '第二句說姐姐教他慢慢刷。', '找線索'],
         ['弟弟刷完牙給誰看？', ['媽媽', '老師', '哥哥'], '媽媽', 2, '第三句說弟弟張開嘴巴給媽媽看。', '找線索']]],
      ['巷口的豆花攤', ['巷口有一攤豆花，爺爺每天下午推車出來。', '豆花軟軟的，加了花生和糖水。', '我吃完一碗，還想再吃一碗。', '爺爺笑著說，好吃也要吃適量。'],
        [['豆花加了什麼？', ['花生和糖水', '珍珠和牛奶', '紅豆和湯圓'], '花生和糖水', 1, '第二句說豆花加了花生和糖水。', '找線索'],
         ['爺爺提醒大家什麼？', ['好吃也要吃適量', '要快點吃完', '不要喝水'], '好吃也要吃適量', 3, '第四句是爺爺的提醒：好吃也要吃適量。', '找線索']]],
      ['放學後的雨', ['放學時突然下起大雨。', '我和同學站在走廊等雨停。', '老師借給我們一把大傘。', '我們慢慢走回家，鞋子還是濕了一點。'],
        [['他們站在哪裡等雨停？', ['走廊', '操場', '圖書館'], '走廊', 1, '第二句說他們站在走廊等雨停。', '找線索'],
         ['誰借傘給他們？', ['老師', '校長', '警衛'], '老師', 2, '第三句說老師借給我們一把大傘。', '找線索']]],
      ['樹下的小鳥', ['公園的樹下有一隻小鳥，翅膀濕濕的飛不起來。', '爸爸說不要用手抓，先通知管理員。', '管理員把小鳥放進紙箱，送去給獸醫看。', '幾天後，小鳥好了，飛回樹上。'],
        [['爸爸說先做什麼？', ['通知管理員', '用手抓小鳥', '把小鳥帶回家'], '通知管理員', 1, '第二句說爸爸提醒先通知管理員。', '找線索'],
         ['小鳥最後怎麼樣了？', ['飛回樹上', '住在紙箱裡', '跟管理員回家'], '飛回樹上', 3, '第四句說小鳥好了，飛回樹上。', '找線索']]],
      ['奶奶的毛線', ['冬天快到了，奶奶開始織毛線。', '她織了一條圍巾，顏色是紅色和白色。', '妹妹圍上圍巾，脖子暖暖的。', '奶奶說，下一條要織給哥哥。'],
        [['圍巾是什麼顏色？', ['紅色和白色', '藍色和綠色', '黃色和黑色'], '紅色和白色', 1, '第二句說圍巾是紅色和白色。', '找線索'],
         ['下一條圍巾要給誰？', ['哥哥', '爸爸', '媽媽'], '哥哥', 3, '第四句說下一條要織給哥哥。', '找線索']]],
      ['操場邊的樹蔭', ['中午太陽很大，我們在樹蔭下休息。', '小宇帶了水壺，分水給大家喝。', '老師提醒我們，天熱的時候不要跑太快。', '休息完，我們才回教室上課。'],
        [['小宇帶了什麼？', ['水壺', '雨傘', '帽子'], '水壺', 1, '第二句說小宇帶了水壺。', '找線索'],
         ['老師提醒天熱的時候不要做什麼？', ['跑太快', '喝水', '休息'], '跑太快', 2, '第三句說老師提醒不要跑太快。', '找線索']]],
      ['幫媽媽買東西', ['媽媽煮菜時發現醬油用完了。', '她請我去巷口的商店買一瓶。', '回家後，我把找回的零錢交給媽媽。', '媽媽說我長大了，可以幫忙了。'],
        [['媽媽請我買什麼？', ['醬油', '鹽巴', '糖'], '醬油', 0, '第一句說媽媽發現醬油用完了，請我去買。', '找線索'],
         ['我把什麼交給媽媽？', ['找回的零錢', '一瓶牛奶', '一本書'], '找回的零錢', 2, '第三句說我把找回的零錢交給媽媽。', '找線索']]],
      ['夜晚的星星', ['晚上停電了，家裡黑黑的。', '爸爸帶我們到陽台看星星。', '星星一閃一閃，妹妹數到二十顆。', '電來了，我們才回房間。'],
        [['停電時，爸爸帶大家去哪裡？', ['陽台', '公園', '樓下'], '陽台', 1, '第二句說爸爸帶我們到陽台看星星。', '找線索'],
         ['妹妹數到幾顆星星？', ['二十顆', '十顆', '一百顆'], '二十顆', 2, '第三句說妹妹數到二十顆。', '找線索']]],
      ['狗狗的項圈', ['我們家的狗叫小黑，脖子上戴著藍色項圈。', '項圈上掛著小牌子，寫著媽媽的電話。', '有一天小黑跑到公園，鄰居打電話給媽媽。', '媽媽把小黑接回家，還謝謝鄰居。'],
        [['小黑的項圈是什麼顏色？', ['藍色', '紅色', '綠色'], '藍色', 0, '第一句說小黑戴著藍色項圈。', '找線索'],
         ['牌子上寫著什麼？', ['媽媽的電話', '小黑的名字', '公園的地址'], '媽媽的電話', 1, '第二句說牌子上寫著媽媽的電話。', '找線索']]],
      ['教室的金魚', ['教室裡有一缸金魚，是大家一起照顧的。', '每天值日生餵一點飼料，不能餵太多。', '金魚在水草旁邊游來游去。', '放假前，老師把金魚帶回家照顧。'],
        [['誰每天餵金魚？', ['值日生', '校長', '媽媽'], '值日生', 1, '第二句說每天值日生餵一點飼料。', '找線索'],
         ['放假前，誰照顧金魚？', ['老師', '值日生', '警衛'], '老師', 3, '第四句說老師把金魚帶回家照顧。', '找線索']]]
    ],
    g3: [
      ['巷口的修理店', ['阿公在巷口開腳踏車修理店，已經三十年了。', '每天早上，他先把工具排好，再泡一杯茶。', '附近的小朋友車子壞了，總是牽來找他。', '阿公修理時會慢慢說明哪裡壞了，還讓他們學檢查輪胎。', '有人說店面舊了，阿公笑著說：「車子能安全騎回家最重要。」'],
        [['阿公修理時為什麼要慢慢說明？', ['希望小朋友學會照顧車子', '想多收一點修理費', '怕小朋友在店裡吵鬧', '自己也不確定哪裡壞了'], '希望小朋友學會照顧車子', 3, '線索：阿公還讓他們學檢查輪胎，表示他想讓小朋友學會照顧自己的車。', '推論題'],
         ['這篇主要在說什麼？', ['阿公用心修車，也提醒大家注意安全', '巷口的商店越來越多', '泡茶是每天最重要的事', '舊店面應該趕快改裝'], '阿公用心修車，也提醒大家注意安全', 4, '從學檢查輪胎到「安全騎回家最重要」，全篇都在寫阿公的用心與重視安全。', '主旨題']]],
      ['河邊的淨灘日', ['星期六早上，里長帶著大家到淡水河邊淨灘。', '小哲撿到許多寶特瓶和塑膠袋，袋子很快就裝滿了。', '妹妹發現一隻小螃蟹躲在石頭旁，趕快叫大家不要踩到牠。', '活動結束時，河邊變乾淨了，里長說下個月還要再來。', '小哲想，原來垃圾不只是不好看，還會傷害小動物。'],
        [['小哲最後為什麼覺得垃圾會傷害小動物？', ['他看到螃蟹住在滿是垃圾的河邊', '里長送他一隻小螃蟹', '妹妹被螃蟹夾到手', '河邊的石頭太多了'], '他看到螃蟹住在滿是垃圾的河邊', 2, '線索：妹妹在石頭旁發現小螃蟹，而河邊撿到許多垃圾，兩件事連起來就是他的想法。', '推論題'],
         ['這篇主要在說什麼？', ['大家一起淨灘，保護河邊的環境', '淡水河邊有很多螃蟹', '里長每個月都辦活動', '寶特瓶可以拿去回收'], '大家一起淨灘，保護河邊的環境', 0, '全篇從淨灘開始，到河邊變乾淨、保護小動物，主旨是大家一起保護環境。', '主旨題']]],
      ['忘記帶作業', ['小涵早上整理書包時，發現數學作業不見了。', '她想起昨晚寫完作業後，把它放在書桌上。', '到了學校，她主動向老師說明，並保證明天補交。', '老師點點頭說：「誠實告訴我，比找藉口好。」', '那天晚上，小涵把作業放進書包，還檢查了兩次。'],
        [['小涵為什麼要檢查書包兩次？', ['她不想再忘記帶作業', '老師要檢查她的書包', '書包裡東西太多了', '她想找昨天的作業'], '她不想再忘記帶作業', 0, '線索：早上她發現作業不見了，晚上就檢查兩次，是為了不再忘記。', '推論題'],
         ['這篇主要在說什麼？', ['誠實面對錯誤，並改進習慣', '數學作業很難寫', '書桌要保持乾淨', '老師喜歡檢查書包'], '誠實面對錯誤，並改進習慣', 3, '老師肯定她誠實，她也改變習慣檢查書包，這是全篇重點。', '主旨題']]],
      ['夜市的攤位', ['阿姨在夜市賣地瓜球，每天傍晚四點就開始準備。', '她把地瓜蒸熟、搓成小球，再下鍋慢慢炸。', '客人多的時候，隊伍會排到隔壁攤位前面。', '阿姨總是笑著說謝謝，還會提醒小朋友小心燙。', '收攤後，她把攤位周圍掃乾淨才回家。'],
        [['阿姨為什麼要提醒小朋友小心燙？', ['地瓜球剛炸好，溫度很高', '夜市的人很多', '地瓜球太甜了', '隊伍排得很長'], '地瓜球剛炸好，溫度很高', 1, '線索：地瓜球是下鍋炸的，剛起鍋很燙，所以要提醒小朋友。', '推論題'],
         ['這篇主要在說什麼？', ['阿姨認真做生意，也體貼客人', '夜市的地瓜球最有名', '傍晚四點夜市就開了', '排隊買東西很辛苦'], '阿姨認真做生意，也體貼客人', 3, '從準備、提醒小心燙到掃乾淨攤位，都寫出阿姨的認真與體貼。', '主旨題']]],
      ['種下一棵樹', ['植樹節那天，全班到學校後山種樹。', '小柏挖了一個洞，把小樹苗放進去，再把土填好。', '老師說，樹苗需要陽光和水，也需要時間慢慢變大。', '每個星期，小柏都會去看看樹苗，幫它澆水。', '一年後，小樹變得比小柏還高了。'],
        [['小樹為什麼能變得比小柏還高？', ['小柏持續照顧它，它也慢慢變大', '後山的土特別肥沃', '老師每天幫它施肥', '樹苗本來就很高'], '小柏持續照顧它，它也慢慢變大', 3, '線索：小柏每個星期澆水照顧，經過一年，小樹自然變高了。', '推論題'],
         ['這篇主要在說什麼？', ['用心照顧，生命會慢慢變大', '植樹節要去後山', '挖洞是一件辛苦的事', '小柏變高比較慢'], '用心照顧，生命會慢慢變大', 2, '老師的話加上小柏的照顧與小樹變高，說明用心照顧、耐心等待的重要。', '主旨題']]],
      ['圖書館的志工', ['每星期三下午，陳奶奶會到圖書館當志工。', '她把書一本本放回書架。', '小朋友找不到書時，她會帶他們去找。', '有一次，她發現一本書的書頁破了，就細心黏好。', '館員說，陳奶奶讓圖書館變得更溫暖。'],
        [['陳奶奶為什麼要把破掉的書頁黏好？', ['讓下一個讀者能完整看完這本書', '怕館員責備她', '想把書帶回家', '書頁破了很難看'], '讓下一個讀者能完整看完這本書', 3, '線索：她細心黏好書頁，是為了讓後面借書的人能好好閱讀。', '推論題'],
         ['這篇主要在說什麼？', ['陳奶奶熱心服務，讓圖書館更溫暖', '圖書館的書很多', '星期三下午圖書館很忙', '書頁破了要黏好'], '陳奶奶熱心服務，讓圖書館更溫暖', 4, '最後一句點出主旨：陳奶奶的熱心讓圖書館更溫暖。', '主旨題']]],
      ['比賽前的一晚', ['明天就是跳繩比賽，小萱有點緊張。', '她在家裡練習了幾次，總是跳到一半就絆到繩子。', '媽媽說：「先休息，睡飽了明天才有力氣。」', '小萱把跳繩放好，洗完澡就上床睡覺。', '比賽當天，她跳得很穩，還破了自己的紀錄。'],
        [['小萱比賽當天表現好的原因可能是什麼？', ['她前一晚休息充足，精神很好', '媽媽幫她換了新跳繩', '比賽的繩子比較短', '其他選手都沒有來'], '她前一晚休息充足，精神很好', 2, '線索：媽媽提醒睡飽才有力氣，她也早早睡覺，隔天跳得很穩。', '推論題'],
         ['這篇主要在說什麼？', ['適當休息能幫助自己表現更好', '跳繩比賽很緊張', '練習越多越容易絆倒', '媽媽不喜歡跳繩'], '適當休息能幫助自己表現更好', 2, '故事從緊張練習到休息後破紀錄，重點是休息的重要。', '主旨題']]],
      ['老街的餅店', ['鹿港老街有一家開了五十年的餅店。', '店裡的鳳梨酥是老師傅每天現做的。', '假日時，遊客排隊買餅，老師傅還是慢慢包裝。', '他說：「餅要好吃，包裝也要整齊，送人才有禮貌。」', '許多人買完餅，還會跟老師傅聊聊老街的故事。'],
        [['老師傅為什麼不加快包裝速度？', ['他重視品質和禮貌，不想馬虎', '他年紀大，動作慢', '遊客喜歡排隊聊天', '包裝紙不夠用了'], '他重視品質和禮貌，不想馬虎', 3, '線索：他說包裝要整齊、送人才有禮貌，表示他重視品質不馬虎。', '推論題'],
         ['這篇主要在說什麼？', ['老店用心做餅，傳承老味道', '鹿港老街遊客很多', '鳳梨酥是台灣名產', '排隊買餅要等很久'], '老店用心做餅，傳承老味道', 0, '五十年老店、現做、慢慢包裝，都在寫老店的用心與傳承。', '主旨題']]],
      ['迷路的小狗', ['下雨的傍晚，小庭在巷口看到一隻全身濕透的小狗。', '小狗脖子上有項圈，上面寫著電話號碼。', '小庭先把小狗帶到屋簷下，再請媽媽打電話。', '十分鐘後，一位叔叔跑來，說小狗是散步時跑掉的。', '叔叔謝謝小庭，小狗也搖著尾巴。'],
        [['小庭怎麼知道要打電話給誰？', ['項圈上寫著電話號碼', '小狗帶他回家', '媽媽認識叔叔', '巷口有尋狗啟事'], '項圈上寫著電話號碼', 1, '線索在第二句：項圈上寫著電話號碼。', '推論題'],
         ['這篇主要在說什麼？', ['小庭幫助迷路的小狗找到主人', '下雨天不要出門散步', '小狗喜歡搖尾巴', '項圈上要寫電話'], '小庭幫助迷路的小狗找到主人', 2, '全篇寫小庭發現小狗、打電話、主人來接，主旨是幫助小狗回家。', '主旨題']]],
      ['班級菜園', ['三年級的班級菜園種了小白菜和番茄。', '同學們輪流澆水、拔草，還記錄植物的高度。', '有一天，他們發現菜葉被蟲咬了許多小洞。', '老師帶大家找蟲，並討論不用農藥的方法。', '收成那天，大家用自己種的菜煮了一鍋湯。'],
        [['老師為什麼不直接噴農藥？', ['想讓大家學習用自然的方法照顧菜園', '農藥太貴了', '蟲子太小看不到', '菜葉被咬沒關係'], '想讓大家學習用自然的方法照顧菜園', 3, '線索：老師帶大家找蟲、討論不用農藥的方法，是讓學生學自然的照顧方式。', '推論題'],
         ['這篇主要在說什麼？', ['全班一起照顧菜園，學習種植', '小白菜和番茄很好吃', '蟲子會咬菜葉', '煮湯需要很多菜'], '全班一起照顧菜園，學習種植', 1, '輪流澆水、記錄、找蟲、收成，都是全班一起學習種植的過程。', '主旨題']]],
      ['爺爺的相簿', ['爺爺有一本舊相簿，裡面是他年輕時的照片。', '有一張照片裡，他站在剛蓋好的水庫前面。', '爺爺說，那時他和許多工人一起搬石頭、綁鋼筋。', '小宇看著照片，覺得爺爺的手好像特別有力氣。', '爺爺笑著說：「現在換你們用功讀書，建設未來。」'],
        [['爺爺年輕時可能做什麼工作？', ['參與水庫建設的工人', '攝影師', '老師', '司機'], '參與水庫建設的工人', 2, '線索：他說自己和工人一起搬石頭、綁鋼筋，是建設水庫的工作。', '推論題'],
         ['這篇主要在說什麼？', ['爺爺分享過去，鼓勵小宇努力', '舊相簿要好好保存', '水庫蓋得很堅固', '搬石頭需要力氣'], '爺爺分享過去，鼓勵小宇努力', 4, '爺爺講過去的努力，最後鼓勵小宇讀書建設未來，是全篇重點。', '主旨題']]],
      ['第一次搭高鐵', ['小彤第一次搭高鐵，要去高雄看表姐。', '列車開得很快，窗外的房子一下子就往後跑。', '媽媽提醒她，車廂裡要輕聲說話。', '小彤把垃圾放進自己的袋子，沒有留在座位上。', '到站時，表姐在出口揮手，小彤開心地跑過去。'],
        [['小彤為什麼把垃圾放進自己的袋子？', ['她想保持車廂乾淨，有公德心', '車上沒有垃圾桶', '媽媽叫她帶回家', '垃圾是她的紀念品'], '她想保持車廂乾淨，有公德心', 3, '線索：她沒有把垃圾留在座位上，表示她注意保持環境乾淨。', '推論題'],
         ['這篇主要在說什麼？', ['小彤第一次搭高鐵的經驗', '高鐵開得非常快', '高雄的表姐很熱情', '車廂裡要輕聲說話'], '小彤第一次搭高鐵的經驗', 0, '全篇圍繞小彤第一次搭高鐵的所見與行為。', '主旨題']]],
      ['社區的公告欄', ['社區公告欄上貼了一張通知：星期日要停水四小時。', '媽媽看到後，提前裝了兩桶水。', '鄰居王奶奶年紀大，提不動水桶。', '爸爸主動幫王奶奶把水送到家門口。', '星期日停水時，大家都因為有準備而不慌張。'],
        [['大家停水時不慌張的原因是什麼？', ['他們事先看到通知並做好準備', '停水時間很短', '水很快就來了', '公告欄貼得很清楚'], '他們事先看到通知並做好準備', 1, '線索：媽媽提前裝水、爸爸幫鄰居準備，所以停水時不慌張。', '推論題'],
         ['這篇主要在說什麼？', ['事先準備和互助讓生活更順利', '公告欄要貼通知', '停水時要裝兩桶水', '王奶奶提不動水桶'], '事先準備和互助讓生活更順利', 3, '提前準備加上爸爸幫助鄰居，是全篇的重點。', '主旨題']]],
      ['畫展的小畫家', ['小安的畫被選進學校畫展，他畫的是夜市。', '畫裡有攤位、燈籠，還有排隊買小吃的人。', '老師問他為什麼畫夜市，他說因為夜市最熱鬧。', '展出那天，許多同學站在畫前找自己喜歡的小吃。', '小安發現，把生活畫下來，大家都看得懂。'],
        [['同學為什麼喜歡站在小安的畫前？', ['畫裡有他們熟悉的夜市景象', '畫的顏色最鮮豔', '小安是他們的好朋友', '畫展只有這一幅畫'], '畫裡有他們熟悉的夜市景象', 3, '線索：同學在畫前找自己喜歡的小吃，表示畫的是他們熟悉的生活。', '推論題'],
         ['這篇主要在說什麼？', ['把生活經驗畫下來，能引起共鳴', '夜市的小吃很好吃', '學校畫展很熱鬧', '小安畫畫很厲害'], '把生活經驗畫下來，能引起共鳴', 4, '最後一句點出主旨：把生活畫下來，大家都看得懂。', '主旨題']]],
      ['颱風後的校園', ['颱風過後，校園裡滿是落葉和樹枝。', '校長帶著老師和高年級學生一起清理。', '小威把樹枝搬到牆邊，妹妹負責掃落葉。', '中午時，操場恢復乾淨，可以上體育課了。', '校長說，大家一起動手，困難就變小了。'],
        [['操場為什麼中午就能恢復乾淨？', ['全校師生一起分工清理', '颱風沒有帶來垃圾', '清潔公司來幫忙', '落葉自己被風吹走'], '全校師生一起分工清理', 1, '線索：校長、老師和學生一起清理，還分工合作，所以很快恢復。', '推論題'],
         ['這篇主要在說什麼？', ['團結合作能更快解決困難', '颱風會吹落樹枝', '操場要保持乾淨', '體育課很重要'], '團結合作能更快解決困難', 4, '校長最後一句就是主旨：大家一起動手，困難就變小了。', '主旨題']]],
      ['市場裡的算術', ['小琪陪媽媽去市場買水果。', '蘋果一顆二十元，媽媽買了五顆。', '小琪在心裡算：一共是一百元。', '她把一百元交給老闆，老闆笑著多送一顆橘子。', '媽媽說，數學在生活中真的用得到。'],
        [['老闆為什麼多送一顆橘子？', ['他欣賞小琪會自己算錢', '橘子快賣完了', '媽媽是老顧客', '蘋果買太多了'], '他欣賞小琪會自己算錢', 2, '線索：小琪自己算出一百元並付錢，老闆笑著多送橘子，是對她的肯定。', '推論題'],
         ['這篇主要在說什麼？', ['數學能在生活中派上用場', '市場的水果很便宜', '蘋果一顆二十元', '老闆喜歡送橘子'], '數學能在生活中派上用場', 4, '媽媽最後一句點出主旨：數學在生活中真的用得到。', '主旨題']]],
      ['保護眼睛', ['小勳喜歡看平板，常常一看就是一小時。', '有一天，他覺得眼睛酸酸的，看黑板也有點模糊。', '醫生說，看螢幕三十分鐘就要休息，看遠方。', '小勳開始用計時器提醒自己休息。', '兩個星期後，他的眼睛舒服多了。'],
        [['小勳眼睛不舒服的原因可能是什麼？', ['長時間看平板，沒有休息', '黑板的字太小', '教室的光線太亮', '他睡得太少'], '長時間看平板，沒有休息', 0, '線索：他常常一看平板就是一小時，之後眼睛酸、看黑板模糊。', '推論題'],
         ['這篇主要在說什麼？', ['養成休息習慣，保護眼睛', '平板不能看太久', '醫生會檢查眼睛', '計時器很好用'], '養成休息習慣，保護眼睛', 2, '從醫生建議到用計時器休息、眼睛變舒服，主旨是保護眼睛的習慣。', '主旨題']]],
      ['合唱團的練習', ['學校合唱團要參加比賽，每星期練習三次。', '一開始，大家唱得快慢不一，聲音很亂。', '老師讓大家看著指揮的手勢，一起呼吸。', '練習一個月後，歌聲變得整齊又好聽。', '比賽那天，他們拿到優等獎。'],
        [['合唱團歌聲變整齊的原因是什麼？', ['大家看指揮手勢，配合呼吸練習', '老師換了一首歌', '參加的人變少了', '比賽的場地比較大'], '大家看指揮手勢，配合呼吸練習', 2, '線索：老師讓大家看指揮手勢、一起呼吸，練習後歌聲整齊了。', '推論題'],
         ['這篇主要在說什麼？', ['持續練習和配合能帶來好成績', '合唱比賽很難得獎', '指揮的手勢很重要', '每星期要練習三次'], '持續練習和配合能帶來好成績', 3, '從唱得亂到練習整齊得獎，重點是持續練習與配合。', '主旨題']]],
      ['海邊的燈塔', ['漁港旁有一座白色燈塔，已經站了一百年。', '夜晚時，燈塔的光會一圈一圈轉動。', '漁夫說，看到燈光，就知道回家的方向。', '現在有衛星導航，燈塔仍然每天亮著。', '守塔的伯伯說，它也是漁港的守護者。'],
        [['燈塔對漁夫最重要的幫助是什麼？', ['在夜晚指引回家的方向', '照亮漁港的市場', '讓遊客拍照', '預報天氣變化'], '在夜晚指引回家的方向', 2, '線索：漁夫說看到燈光就知道回家的方向。', '推論題'],
         ['這篇主要在說什麼？', ['燈塔長久守護著漁港和漁夫', '燈塔已經一百年了', '衛星導航比燈塔方便', '漁港晚上很熱鬧'], '燈塔長久守護著漁港和漁夫', 4, '最後一句點出主旨：燈塔是漁港的守護者。', '主旨題']]],
      ['分享的便當', ['小柔的便當裡有媽媽做的滷蛋和青菜。', '同桌的小凱忘了帶便當，肚子咕嚕咕嚕叫。', '小柔把滷蛋分一半給小凱，還分他一些飯。', '老師看到後，幫小凱買了麵包，謝謝小柔的分享。', '小凱說，這是他吃過最溫暖的一餐。'],
        [['小凱為什麼說這是最溫暖的一餐？', ['他感受到同學分享的心意', '便當的飯是熱的', '滷蛋特別好吃', '老師買了麵包'], '他感受到同學分享的心意', 2, '線索：小柔主動分一半滷蛋和飯給他，溫暖指的是這份心意。', '推論題'],
         ['這篇主要在說什麼？', ['分享能讓人感受到溫暖', '便當要帶滷蛋', '忘記帶便當很麻煩', '老師會幫忙買麵包'], '分享能讓人感受到溫暖', 4, '故事從分享便當到「最溫暖的一餐」，主旨是分享的溫暖。', '主旨題']]],
      ['登山步道', ['假日，我們全家去爬郊山的步道。', '爸爸提醒大家帶水，穿好走的鞋子。', '爬到一半，妹妹喊累，我們在涼亭休息。', '山頂的風很涼，可以看到整個城市。', '下山時，我們把垃圾都帶下山。'],
        [['爸爸為什麼提醒大家帶水、穿好走的鞋子？', ['爬山需要補充水分，路也不好走', '山上沒有商店', '鞋子會被弄髒', '城市的風很大'], '爬山需要補充水分，路也不好走', 1, '線索：爬山會流汗、路程長，帶水和好走的鞋是基本準備。', '推論題'],
         ['這篇主要在說什麼？', ['全家登山的經驗與愛護山林', '山頂可以看到城市', '涼亭可以休息', '爬山要帶水'], '全家登山的經驗與愛護山林', 4, '從登山過程到把垃圾帶下山，寫的是全家登山與愛護山林。', '主旨題']]],
      ['新同學', ['班上來了一位新同學，叫小恩，剛從台南搬來。', '下課時，小恩一個人坐在座位上看書。', '小潔走過去，邀請她一起玩跳繩。', '小恩笑著點頭，還說了一句台南的問候話。', '放學時，小恩說：「今天我交到朋友了。」'],
        [['小恩下課時一個人看書，可能的心情是什麼？', ['剛到新環境，有點害羞', '她不喜歡跳繩', '她想把書看完', '她在等媽媽來接'], '剛到新環境，有點害羞', 0, '線索：她剛搬來、是新同學，一個人坐著，多半是還不熟悉、有點害羞。', '推論題'],
         ['這篇主要在說什麼？', ['主動邀請新同學，讓她融入班級', '台南的問候話很有趣', '下課玩跳繩很開心', '搬家是一件辛苦的事'], '主動邀請新同學，讓她融入班級', 2, '小潔主動邀請，小恩交到朋友，主旨是幫助新同學融入。', '主旨題']]],
      ['舊書交換日', ['學校舉辦舊書交換日，同學把看過的書帶來。', '小蓁帶來一本故事書，換到一本關於昆蟲的圖鑑。', '她發現圖鑑裡有自己在公園看過的蝴蝶。', '老師說，交換書能讓好書被更多人讀到。', '回家後，小蓁把圖鑑放在書桌上，準備慢慢看。'],
        [['小蓁為什麼對換到的圖鑑特別有興趣？', ['圖鑑裡有她在公園見過的昆蟲，能對照觀察', '圖鑑是全班最厚的一本書', '老師指定她一定要換圖鑑', '同學都換了同一本圖鑑'], '圖鑑裡有她在公園見過的昆蟲，能對照觀察', 2, '線索：她發現圖鑑裡有自己在公園看過的蝴蝶，所以特別有興趣。', '推論題'],
         ['這篇主要在說什麼？', ['舊書交換能讓好書被更多人閱讀', '圖鑑比故事書好看', '公園裡有很多蝴蝶', '書桌上要放一本圖鑑'], '舊書交換能讓好書被更多人閱讀', 3, '老師的話點出重點：交換書能讓好書被更多人讀到。', '主旨題']]],
      ['樓梯間的燈', ['公寓樓梯間的燈壞了，晚上大家走路都要小心。', '管理員貼出通知，說明天會請人來修。', '住在三樓的伯伯先在樓梯口放了手電筒，方便鄰居使用。', '第二天燈修好了，大家經過都說亮多了。', '媽媽說，發現問題先通知、互相幫忙，住起來更安心。'],
        [['伯伯放手電筒的原因是什麼？', ['讓鄰居在燈修好前能看清樓梯', '手電筒快沒電了', '他想把手電筒賣給鄰居', '樓梯間太熱了'], '讓鄰居在燈修好前能看清樓梯', 2, '線索：燈壞了、明天才修，伯伯放手電筒方便鄰居使用。', '推論題'],
         ['這篇主要在說什麼？', ['通知問題並互相幫忙，讓社區生活更安心', '手電筒比電燈好用', '公寓的燈常常壞掉', '晚上不要走樓梯'], '通知問題並互相幫忙，讓社區生活更安心', 4, '最後一句點出主旨：先通知、互相幫忙，住起來更安心。', '主旨題']]],
      ['練習演講', ['小宇要參加班上的說故事比賽。', '他在家對著鏡子練習，發現自己講得太快。', '媽媽建議他講到重要的地方停一下，讓聽的人跟得上。', '比賽那天，他慢慢講，同學都聽得很專心。', '雖然沒有得名，他覺得自己比以前更敢上台了。'],
        [['講得慢一點為什麼有幫助？', ['聽的人比較跟得上故事內容', '比賽的時間會變長', '鏡子看得更清楚', '同學比較不會睡著'], '聽的人比較跟得上故事內容', 2, '線索：媽媽說停一下讓聽的人跟得上，比賽時同學也聽得很專心。', '推論題'],
         ['這篇主要在說什麼？', ['練習和調整方法，能讓自己更進步', '說故事比賽一定要得名', '對著鏡子練習最重要', '講故事要越快越好'], '練習和調整方法，能讓自己更進步', 4, '從發現太快、調整速度到更敢上台，重點是練習與改進。', '主旨題']]],
      ['河川巡守隊', ['社區有一支河川巡守隊，每個月沿著河邊走一圈。', '他們記錄水鳥的數量，也檢查有沒有人亂倒垃圾。', '有一次，他們發現排水口流出奇怪顏色的水，立刻通知環保單位。', '後來查出是工廠偷排廢水，被要求改善。', '巡守隊的阿姨說，河是大家的，要一起守護。'],
        [['巡守隊通知環保單位的原因是什麼？', ['發現可能污染河川的異常排水', '河邊的水鳥太多了', '想請環保單位來散步', '排水口太小了'], '發現可能污染河川的異常排水', 2, '線索：排水口流出奇怪顏色的水，後來查出是工廠偷排廢水。', '推論題'],
         ['這篇主要在說什麼？', ['大家一起巡守，才能保護河川環境', '水鳥的數量要記錄下來', '工廠都蓋在河邊', '巡守隊每個月走一次'], '大家一起巡守，才能保護河川環境', 4, '最後一句點出主旨：河是大家的，要一起守護。', '主旨題']]],
      ['阿公的工具箱', ['阿公的工具箱裡，螺絲起子、扳手都排得整整齊齊。', '每次用完，他都把工具擦乾淨放回原位。', '小凱問為什麼要這麼麻煩，阿公說工具照顧好，下次要用才找得到。', '有一次鄰居的椅子鬆了，阿公馬上拿出工具幫忙修好。', '小凱開始學阿公，把自己的文具也收整齊。'],
        [['阿公把工具放回原位的好處是什麼？', ['下次需要時能很快找到並使用', '工具箱會變得更大', '鄰居會常常來借工具', '文具就不會不見了'], '下次需要時能很快找到並使用', 2, '線索：阿公說工具照顧好，下次要用才找得到。', '推論題'],
         ['這篇主要在說什麼？', ['養成收拾整理的習慣，做事更方便', '阿公的工具是全社區最多的', '椅子鬆了要趕快修理', '文具要排得整整齊齊'], '養成收拾整理的習慣，做事更方便', 4, '小凱學阿公收整齊文具，說明整理習慣的好處。', '主旨題']]],
      ['籃球隊的傳球', ['小哲加入籃球隊，一開始總想自己投籃。', '教練說，隊友位置更好時，把球傳出去，進球機會更大。', '練習賽中，小哲把球傳給站在籃下的隊友，果然得分了。', '隊友拍拍他的肩膀說謝謝。', '那天以後，小哲發現傳球也能讓自己很開心。'],
        [['教練建議傳球的原因是什麼？', ['位置好的隊友更容易得分', '小哲完全不會投籃', '傳球比較不累', '比賽規定不能自己投籃'], '位置好的隊友更容易得分', 1, '線索：教練說隊友位置更好時傳球，進球機會更大。', '推論題'],
         ['這篇主要在說什麼？', ['團隊合作比一個人表現更重要', '籃球隊的練習很辛苦', '站在籃下最容易得分', '教練說的話都要聽'], '團隊合作比一個人表現更重要', 4, '從只想自己投籃到傳球得分、感到開心，重點是團隊合作。', '主旨題']]],
      ['早市的豆腐店', ['市場裡的豆腐店，天還沒亮就開始磨豆漿。', '老闆娘說，豆腐要新鮮，每天做多少賣多少，不想留到隔天。', '許多老客人習慣一早來買，還會自備容器。', '老闆娘把少用塑膠袋省下的錢，捐給社區的老人食堂。', '大家說，這家店的豆腐好吃，心意也溫暖。'],
        [['老客人自備容器，可能的原因是什麼？', ['減少使用塑膠袋，比較環保', '豆腐會變得比較甜', '容器裝得比較多', '老闆娘不賣塑膠袋'], '減少使用塑膠袋，比較環保', 3, '線索：老闆娘把少用塑膠袋省下的錢捐出去，表示自備容器能減少塑膠袋。', '推論題'],
         ['這篇主要在說什麼？', ['豆腐店用心經營，也回饋社區', '早市天還沒亮就開門', '豆漿要慢慢磨才好喝', '老人食堂需要很多豆腐'], '豆腐店用心經營，也回饋社區', 3, '從每天現做、自備容器到捐錢給老人食堂，寫的是用心與回饋。', '主旨題']]],
      ['博物館的導覽', ['我們去博物館看展覽，導覽員姐姐帶著大家慢慢看。', '她不只介紹展品的年代，還講背後的小故事。', '小恩原本覺得古物很無聊，聽完故事後，開始仔細看上面的花紋。', '回家後，她把最喜歡的一件展品畫下來。', '媽媽說，了解故事，東西就變得有生命了。'],
        [['小恩態度改變的原因是什麼？', ['導覽的故事讓她對展品產生興趣', '展品的花紋自己變了', '博物館的冷氣很涼', '媽媽要求她回家畫畫'], '導覽的故事讓她對展品產生興趣', 2, '線索：她原本覺得古物無聊，聽完故事後開始仔細看花紋。', '推論題'],
         ['這篇主要在說什麼？', ['了解背後的故事，能讓人更親近歷史文物', '博物館的展品都很古老', '導覽員姐姐講話很好聽', '畫畫能幫助記住展品'], '了解背後的故事，能讓人更親近歷史文物', 4, '最後一句點出主旨：了解故事，東西就變得有生命了。', '主旨題']]],
      ['地震演練', ['學校每學期都會做地震演練。', '老師教大家先趴下、掩護、穩住，躲在堅固的桌子旁。', '演練時，小安發現自己的書包擋住了走道，趕快把它移開。', '老師說，通道保持暢通，疏散時才不會跌倒。', '大家把演練當真的做，動作越來越熟練。'],
        [['小安移開書包的原因是什麼？', ['讓走道暢通，疏散時更安全', '書包太重了', '老師要檢查書包', '桌子旁邊太擠了'], '讓走道暢通，疏散時更安全', 3, '線索：老師說通道保持暢通，疏散時才不會跌倒。', '推論題'],
         ['這篇主要在說什麼？', ['認真演練，才能在地震時保護自己', '書包不能放在走道上', '桌子要選最堅固的', '每學期都要做演練'], '認真演練，才能在地震時保護自己', 4, '大家把演練當真的做、動作熟練，重點是認真演練保護自己。', '主旨題']]],
      ['校園的落葉堆肥', ['秋天，校園裡落葉很多。', '老師帶大家把落葉掃起來，放進堆肥箱。', '過了幾個月，落葉變成黑黑的堆肥，聞起來有泥土的味道。', '大家把堆肥撒在菜園裡，青菜長得更茂盛。', '小真說，原來落葉不是垃圾，是植物的養分。'],
        [['落葉能幫助青菜生長的原因是什麼？', ['落葉分解成堆肥，成為植物的養分', '落葉把蟲子都趕走了', '堆肥箱裡很溫暖', '青菜喜歡黑色的東西'], '落葉分解成堆肥，成為植物的養分', 4, '線索：小真說落葉是植物的養分，青菜也長得更茂盛。', '推論題'],
         ['這篇主要在說什麼？', ['把落葉再利用，能減少垃圾又幫助植物', '秋天的落葉特別多', '菜園裡要撒很多堆肥', '泥土的味道很好聞'], '把落葉再利用，能減少垃圾又幫助植物', 2, '落葉變堆肥再撒回菜園，是把資源再利用的例子。', '主旨題']]],
      ['行動圖書車', ['每個月，行動圖書車會開到山上的小學。', '車上載著故事書和繪本，停在操場邊讓小朋友借書。', '圖書車的叔叔記得每個小朋友喜歡的書，會特別幫他們留下來。', '有一次下大雨，車子還是慢慢開上山。', '校長說，這台車帶來的不只是書，還有閱讀的快樂。'],
        [['叔叔幫小朋友留書，表示他怎麼樣？', ['他用心記得並照顧小朋友的喜好', '他的記性不太好', '車上的書太少了', '校長要求他這樣做'], '他用心記得並照顧小朋友的喜好', 2, '線索：他記得每個小朋友喜歡的書，還特別幫他們留下來。', '推論題'],
         ['這篇主要在說什麼？', ['行動圖書車把閱讀的快樂帶到山上', '圖書車每個月來一次', '下雨天開車要小心', '繪本比故事書好看'], '行動圖書車把閱讀的快樂帶到山上', 4, '校長最後一句點出主旨：帶來的不只是書，還有閱讀的快樂。', '主旨題']]],
      ['媽媽的記帳本', ['媽媽有一個記帳本，每天把買東西的錢記下來。', '月底，她發現買飲料花了不少錢。', '全家討論後，決定出門自己帶水壺，少買飲料。', '省下來的錢，他們存進撲滿，準備暑假去旅行。', '小磊說，記帳讓他知道錢花到哪裡去了。'],
        [['全家帶水壺出門的原因是什麼？', ['減少買飲料的支出，把錢存下來', '水壺裡的水比較甜', '飲料店都關門了', '暑假不能買飲料'], '減少買飲料的支出，把錢存下來', 2, '線索：買飲料花了不少錢，少買飲料能把錢存進撲滿。', '推論題'],
         ['這篇主要在說什麼？', ['記帳能幫助全家管理金錢、達成目標', '媽媽的記帳本很漂亮', '撲滿存滿才能去旅行', '飲料花了很多錢'], '記帳能幫助全家管理金錢、達成目標', 4, '從記帳發現支出、調整習慣到存錢旅行，重點是管理金錢。', '主旨題']]]
    ]
  };

  const READING_BANK = {};
  Object.keys(READING_RAW).forEach(lv => {
    READING_BANK[lv] = READING_RAW[lv].map((p, i) => ({
      id: `reading_${lv}_${String(i + 1).padStart(2, '0')}`,
      level: lv,
      title: p[0],
      sentences: p[1],
      questions: p[2].map(q => ({
        q: q[0],
        options: q[1].map(o => (Array.isArray(o) ? { emoji: o[0], text: o[1] } : { text: o })),
        ans: q[2], clue: q[3], why: q[4], kind: q[5]
      }))
    }));
  });

  function startReadingDetective() {
    const level = App.state.level;
    const isK = level === 'k';
    const bank = READING_BANK[level] || READING_BANK.g12;
    // 防重複以「篇」為單位
    const queue = App.smartShuffle('readingDetective_' + level, bank, x => x.id);
    const battle = App.createBattle({ capBossHp: 8 });
    const monster = battle.monster();
    let pIdx = 0, qIdx = 0, correct = 0, mistakes = 0, ended = false, locked = false;
    const history = [];

    // 注音：Ollie 全注音、珊珊近全注音（zyK＋難字表＋本遊戲補字），
    // Vic 不顯示注音（body.no-zhuyin；v195 起無注音開關）。
    const zyMap = Object.assign({},
      (window.MEASURE_DATA && window.MEASURE_DATA.zyK) || {},
      (window.MEASURE_DATA && window.MEASURE_DATA.zyHard) || {},
      READING_ZY_EXTRA);
    function zyText(str) {
      const frag = document.createDocumentFragment();
      for (const ch of [...str]) {
        frag.appendChild(zyMap[ch] ? rubyChar(ch, zyMap[ch]) : document.createTextNode(ch));
      }
      return frag;
    }

    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $body = el('div');

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $score.textContent = `🔍 找到 ${correct} / ${battle.bossMaxHp()} 條線索`;
    }

    function show() {
      if (ended) return;
      if (battle.isHeroDead() || battle.isBossDead()) return finish();
      locked = false;
      updateHud();
      $body.innerHTML = '';
      window.scrollTo(0, 0);
      const passage = queue[pIdx % queue.length];
      const question = passage.questions[qIdx];
      const storyText = passage.sentences.join('');
      const hist = {
        id: passage.id + '_' + qIdx,
        q: `《${passage.title}》${question.q}`,
        ans: question.ans,
        tip: question.why,
        wrong: false
      };
      history.push(hist);

      const $sentences = el('div', { class: 'reading-story' });
      const sentenceNodes = passage.sentences.map((s, i) => {
        const node = el('button', {
          type: 'button',
          class: 'reading-sentence',
          'data-clue': i === question.clue ? '1' : '0',
          title: '點一下朗讀這一句，並標記線索'
        }, zyText(s));
        node.addEventListener('click', () => {
          sentenceNodes.forEach(n => n.classList.remove('is-marked'));
          node.classList.add('is-marked');
          App.speak(s);
        });
        $sentences.appendChild(node);
        return node;
      });

      const roleText = isK
        ? '🕵️ 你是小偵探！聽故事，選出正確的圖片。點句子可以再聽一次。'
        : (level === 'g12'
          ? '🕵️ 你是小偵探！在故事裡找線索，答案就藏在某一句裡。點句子可以朗讀並標記線索。'
          : '🕵️ 你是小偵探！讀短文，用線索推論，或找出整篇的主旨。點句子可以標記線索。');

      const $card = el('div', { class: 'question-card reading-card' },
        App.speakBtn(() => storyText + question.q),
        el('div', { class: 'reading-role' }, zyText(roleText)),
        el('div', { class: 'reading-title' }, zyText(`📖《${passage.title}》`)),
        $sentences,
        el('div', { class: 'reading-q-row' },
          el('span', { class: 'reading-kind' }, question.kind),
          el('span', { class: 'reading-question' }, zyText(question.q))
        )
      );

      const $fb = el('div');
      const $opts = el('div', {
        class: 'options reading-opts' + (isK ? ' cols-3 is-k' : (question.options.length === 3 ? ' cols-3' : ''))
      });

      // 放大鏡：高亮正確線索句（不直接刪選項，讓孩子自己從線索推出答案）
      battle.setOptionHintFn(() => {
        if (locked || ended) return false;
        const clueNode = sentenceNodes[question.clue];
        if (!clueNode) return false;
        sentenceNodes.forEach(n => n.classList.remove('is-marked'));
        clueNode.classList.add('is-clue-hint');
        $fb.innerHTML = '';
        $fb.appendChild(el('div', { class: 'feedback good reading-hint' },
          zyText('🔍 放大鏡找到線索了！看發亮的那一句，答案就藏在裡面。')));
        if (isK) App.speak(passage.sentences[question.clue]);
        return true;
      });

      shuffle(question.options).forEach(opt => {
        const btn = el('button', {
          class: 'opt reading-opt' + (isK ? ' is-k' : ''),
          'data-lens-wrong': opt.text !== question.ans ? '1' : '0',
          'data-ans': opt.text
        },
          opt.emoji ? el('span', { class: 'opt-emoji' }, opt.emoji) : null,
          el('span', { class: 'reading-opt-text' }, zyText(opt.text))
        );
        btn.addEventListener('click', () => {
          if (locked || ended || btn.disabled) return;
          if (opt.text === question.ans) {
            locked = true;
            correct++;
            btn.classList.add('correct');
            $opts.querySelectorAll('.opt').forEach(b => { b.disabled = true; });
            sentenceNodes.forEach(n => n.classList.remove('is-marked'));
            if (sentenceNodes[question.clue]) sentenceNodes[question.clue].classList.add('is-clue-hint');
            battle.hitBoss();
            App.confetti(24);
            updateHud();
            const isDone = battle.isHeroDead() || battle.isBossDead();
            const hasNextQ = qIdx + 1 < passage.questions.length;
            $fb.innerHTML = '';
            $fb.appendChild(el('div', { class: 'feedback good' },
              el('div', null, zyText(`🎉 找到線索了！答案是「${question.ans}」`)),
              el('span', { class: 'meaning' }, zyText(`💡 ${question.why}`)),
              el('div', { style: 'margin-top:12px' },
                el('button', {
                  class: 'pill-btn on reading-next',
                  onclick: () => {
                    if (isDone) return finish();
                    if (hasNextQ) { qIdx++; } else { pIdx++; qIdx = 0; }
                    show();
                  }
                }, isDone ? '🏆 看結算' : (hasNextQ ? '同一篇，下一題 ➡️' : '下一則故事 ➡️')))
            ));
            if (isK) App.speak(`答對了！答案是${question.ans}。`);
          } else {
            mistakes++;
            hist.wrong = true;
            btn.classList.add('wrong');
            btn.disabled = true;
            battle.hitHero();
            updateHud();
            $fb.innerHTML = '';
            $fb.appendChild(el('div', { class: 'feedback bad' },
              zyText(`😅 這不是線索指的答案喔，再讀一次故事找找看！被 ${monster.zh} 咬一口 (-${battle.bossAtk()} ❤️)`)));
            if (battle.isHeroDead()) {
              locked = true;
              $opts.querySelectorAll('.opt').forEach(b => { b.disabled = true; });
              setTimeout(finish, 1200);
            }
          }
        });
        // Ollie 看不懂字：選項名稱加朗讀鈕（只唸名稱、不選答；故事/題目已有朗讀）
        $opts.appendChild(isK ? App.withOptSpeak(btn, opt.text) : btn);
      });

      $body.append($card, $opts, $fb);
      // Ollie：自動朗讀故事＋問題（全注音輔助，聽故事選圖片）
      if (isK) App.speak(storyText + question.q);
    }

    function finish() {
      if (ended) return;
      ended = true;
      const lost = battle.isHeroDead();
      const { extra, modal } = App.buildQuizReview(history, '📖 閱讀理解小偵探解析');
      App.showResult({
        emoji: lost ? '💀' : '🏆',
        title: lost ? `被 LV.${monster.tier} ${monster.zh} 打敗了！` : `小偵探破案！打倒 LV.${monster.tier} ${monster.zh}！`,
        score: `找到 ${correct} / ${battle.bossMaxHp()} 條線索（答錯 ${mistakes} 次・剩餘 ${battle.heroHp()} ❤️）`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: startReadingDetective, extra, modal
      });
    }

    App.setScreen([el('div', { class: 'hud' }, $progress, $score), battle.el, $body],
      { title: `${App.levelTitle()}｜閱讀理解小偵探` });
    show();
  }


  App.games.picture = { start: startPicture };
  App.games.meaning = { start: startMeaning };
  App.games.blank = { start: startBlank };
  App.games.context = { start: startContext };
  App.games.search = { start: startSearch };
  App.games.frogRiver = { start: startFrogRiver };
  App.games.typoHunt = { start: startTypoHunt };
  App.games.readingDetective = { start: startReadingDetective, bank: READING_BANK };
})();
