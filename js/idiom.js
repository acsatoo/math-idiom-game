/* 成語：看圖猜成語、成語填空 */
(function () {
  const { el, rand, shuffle, sample, rubyWord, rubyChar } = App;
  const ROUND = 10;

  function pool() {
    const k = window.IDIOMS_K || [];
    return App.state.level === 'k' ? k : k.concat(window.IDIOMS_G3 || []);
  }

  // 一輪共用流程：隨機出現一隻怪獸，一路出題打到怪獸或騎士倒下為止
  function runRound({ name, poolItems, render, retry, speakOnDone = true, delayMs = null }) {
    let idx = 0, correct = 0, timeoutId = null;
    const wrong = [];
    let deck = shuffle(poolItems);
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
          const btn = el('button', { class: 'opt idiom' }, rubyWord(o.w, o.z));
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
          const btn = el('button', { class: 'opt' },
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
            ? el('button', { class: 'opt idiom' }, rubyWord(o.w, o.z))
            : el('button', { class: 'opt meaning-opt' }, o.m);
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
          const btn = el('button', { class: 'opt idiom' }, rubyWord(o.w, o.z));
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

  /* ---------- 4. 成語方格尋寶（20×20 / 大班 10×10 帶注音） ---------- */
  function startSearch() {
    const isK = App.state.level === 'k';
    const SIZE = isK ? 10 : 20;
    const all4 = pool().filter(item => item.w && item.w.length === 4);
    const battle = App.createBattle({ capBossHp: isK ? 10 : 25 });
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
    let dragMode = isK || window.innerWidth >= 680;
    let startPick = null;
    let dragging = false;
    let dragStart = null;
    let dragCells = [];
    let endTimer = null;
    const ATTACK_SEC = 10;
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
        }, isK ? rubyChar(cell.ch, cell.zy) : cell.ch);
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
        }, isK ? rubyWord(match.item.w, match.item.z) : match.item.w);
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

    let $modeBtn = null;
    let $zoomBtn = null;
    if (!isK) {
      $modeBtn = el('button', {
        class: 'pill-btn',
        onclick: () => {
          dragMode = !dragMode;
          clearSelection();
          clearStartPick();
          $gridWrap.classList.toggle('drag-mode', dragMode);
          $modeBtn.textContent = dragMode ? '✏️ 劃線模式' : '👆 點頭尾模式';
          setToast(dragMode
            ? '✏️ 劃線模式：按住第 1 個字往右或往下拖曳 4 格！'
            : '👆 點頭尾模式：可自由滑動盤面，點第 1 字再點第 4 字即可圈選！');
        }
      }, dragMode ? '✏️ 劃線模式' : '👆 點頭尾模式');

      $zoomBtn = el('button', {
        class: 'pill-btn',
        onclick: () => {
          zoomed = !zoomed;
          $gridWrap.classList.toggle('zoomed', zoomed);
          $zoomBtn.textContent = zoomed ? '🔍 縮小全覽' : '🔍 放大格子';
        }
      }, '🔍 放大格子');
    }

    const $toolbar = el('div', { class: 'ws-toolbar' },
      el('div', { class: 'ws-toolbar-group' }, $hintBtn, $modeBtn, $zoomBtn),
      el('div', { class: 'ws-tip' }, isK ? '10×10 橫＋直尋寶' : '20×20 橫＋直尋寶')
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

  App.games.picture = { start: startPicture };
  App.games.meaning = { start: startMeaning };
  App.games.blank = { start: startBlank };
  App.games.context = { start: startContext };
  App.games.search = { start: startSearch };
})();
