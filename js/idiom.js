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
      const $frog = el('div', { class: 'frog-hero', html: FROG_SVG });
      const $board = el('div', { class: 'frog-board' });
      const $fb = el('div');

      const $river = el('div', { class: 'frog-river' },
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
            el('span', { class: 'pad-bg', html: LILY_PAD_SVG((step + colIdx) % 4 === 0) }),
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
                setTimeout(() => moveFrogTo($goal), 360);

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

  App.games.picture = { start: startPicture };
  App.games.meaning = { start: startMeaning };
  App.games.blank = { start: startBlank };
  App.games.context = { start: startContext };
  App.games.search = { start: startSearch };
  App.games.frogRiver = { start: startFrogRiver };
  App.games.typoHunt = { start: startTypoHunt };
})();
