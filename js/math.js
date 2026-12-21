/* 數學：計時算式挑戰、數字配對翻牌 */
(function () {
  const { el, rand, shuffle } = App;

  const OP_WORD = { '+': '加', '−': '減', '×': '乘以', '÷': '除以' };

  // 產生一題算式 { text, answer, speech }
  function makeProblem(level) {
    let a, b, op, ans;
    if (level === 'k') {
      if (Math.random() < 0.5) {
        op = '+'; a = rand(1, 19); b = rand(1, 20 - a); ans = a + b;
      } else {
        op = '−'; a = rand(2, 20); b = rand(1, a); ans = a - b;
      }
    } else if (level === 'g12') {
      const r = Math.random();
      if (r < 0.4) {
        op = '+'; a = rand(5, 65); b = rand(3, Math.min(35, 100 - a)); ans = a + b;
      } else if (r < 0.8) {
        op = '−'; a = rand(12, 95); b = rand(3, Math.min(45, a - 1)); ans = a - b;
      } else {
        op = '×'; a = rand(2, 5); b = rand(1, 9); ans = a * b;
      }
    } else {
      const t = rand(0, 3);
      if (t === 0) { op = '×'; a = rand(2, 9); b = rand(1, 9); ans = a * b; }
      else if (t === 1) { op = '+'; a = rand(10, 89); b = rand(10, 99 - a > 10 ? 99 - a : 10); ans = a + b; }
      else if (t === 2) { op = '−'; a = rand(20, 99); b = rand(10, a - 1); ans = a - b; }
      else { op = '÷'; b = rand(2, 9); ans = rand(1, 9); a = b * ans; }
    }
    return {
      text: `${a} ${op} ${b}`,
      answer: ans,
      speech: `${a} ${OP_WORD[op]} ${b}，等於多少？`
    };
  }

  // 產生 4 個選項（含正確答案）
  function makeOptions(answer, level) {
    const set = new Set([answer]);
    const spread = answer > 20 ? 10 : 4;
    let guard = 0;
    while (set.size < 4 && guard++ < 200) {
      const d = rand(1, spread) * (Math.random() < 0.5 ? -1 : 1);
      const v = answer + d;
      if (v >= 0 && (level !== 'k' || v <= 20)) set.add(v);
    }
    for (let v = 0; set.size < 4; v++) {
      const cand = level === 'k' ? (answer + v + 1 <= 20 ? answer + v + 1 : Math.max(0, answer - v - 1)) : answer + v + 1;
      set.add(cand);
    }
    return shuffle([...set]);
  }

  /* ==================== 計時算式挑戰 ==================== */
  function startTimed() {
    const level = App.state.level;
    const battle = App.createBattle();
    const m = battle.monster();
    const baseTime = level === 'k' ? 90 : (level === 'g12' ? 75 : 60);
    const TOTAL = baseTime + (m.tier - 1) * 5;
    let left = TOTAL, correct = 0, answered = 0, locked = false, ended = false, lastText = '';
    let timerId = null, nextId = null, current = null;

    const $time = el('div', { class: 'chip' }, `⏱️ ${left} 秒`);
    const $score = el('div', { class: 'chip' }, `⚔️ 砍中 0 / ${battle.bossMaxHp()} 刀`);
    const $barFill = el('div');
    const $bar = el('div', { class: 'timer-bar' }, $barFill);
    const $expr = el('div', { class: 'expr' });
    const $card = el('div', { class: 'question-card' },
      App.speakBtn(() => current && current.speech),
      el('div', { class: 'prompt' }, `限時 ${TOTAL} 秒打倒 LV.${m.tier} ${m.zh}！`), $expr);
    const $opts = el('div', { class: 'options' });
    const $fb = el('div');

    App.setScreen([el('div', { class: 'hud' }, $time, $score), $bar, battle.el, $card, $opts, $fb],
      { title: `${App.levelTitle()}｜計時算式挑戰` });

    function next() {
      if (ended) return;
      locked = false;
      $fb.innerHTML = '';
      do { current = makeProblem(level); } while (current.text === lastText);
      lastText = current.text;
      $expr.textContent = current.text + ' = ?';
      $opts.innerHTML = '';
      makeOptions(current.answer, level).forEach(v => {
        $opts.appendChild(el('button', { class: 'opt', onclick: (e) => choose(e.currentTarget, v) }, String(v)));
      });
    }

    function choose(btn, v) {
      if (locked || ended) return;
      locked = true;
      answered++;
      const buttons = [...$opts.children];
      buttons.forEach(b => (b.disabled = true));
      if (v === current.answer) {
        correct++;
        btn.classList.add('correct');
        battle.hitBoss();
        $score.textContent = `⚔️ 砍中 ${correct} / ${battle.bossMaxHp()} 刀`;
        if (battle.isBossDead()) {
          stop();
          nextId = setTimeout(finish, 700);
        } else {
          nextId = setTimeout(next, 550);
        }
      } else {
        btn.classList.add('wrong');
        buttons.find(b => b.textContent === String(current.answer)).classList.add('correct');
        battle.hitHero();
        $fb.appendChild(el('div', { class: 'feedback bad' },
          `🔥 被 ${m.zh} 攻擊 -${battle.bossAtk()} ❤️！正確答案：${current.text} = ${current.answer}`));
        if (battle.isHeroDead()) {
          stop();
          nextId = setTimeout(finish, 1100);
        } else {
          nextId = setTimeout(next, 1200);
        }
      }
    }

    function tick() {
      if (ended) return;
      left--;
      $time.textContent = `⏱️ ${left} 秒`;
      $barFill.style.width = (left / TOTAL) * 100 + '%';
      $bar.classList.toggle('low', left <= 10);
      if (left <= 0) finish();
    }

    function finish() {
      if (ended) return;
      ended = true;
      stop();
      const won = battle.isBossDead() && !battle.isHeroDead() && left > 0;
      const timeout = !won && !battle.isHeroDead();
      const c = won
        ? { emoji: '🏆', title: `限時討伐成功！打倒 LV.${m.tier} ${m.zh}！` }
        : (timeout
          ? { emoji: '⏰', title: `時間到！沒來得及打倒 LV.${m.tier} ${m.zh}！` }
          : { emoji: '💀', title: `被 LV.${m.tier} ${m.zh} 打敗了！` });
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `砍中 ${correct} / ${battle.bossMaxHp()} 刀・剩餘 ${Math.max(0, left)} 秒・血量 ${battle.heroHp()} ❤️`,
        won, tier: m.tier, monsterName: m.zh, perfect: battle.isPerfect(),
        retry: startTimed
      });
    }

    function stop() { clearInterval(timerId); clearTimeout(nextId); }
    App.onCleanup(stop);

    next();
    timerId = setInterval(tick, 1000);
  }

  /* ==================== 數字配對翻牌 ==================== */
  function startCards() {
    const level = App.state.level;
    const PAIRS = level === 'g3' ? 8 : 6;

    // 產生答案不重複的算式
    const problems = [];
    const used = new Set();
    let guard = 0;
    while (problems.length < PAIRS && guard++ < 1000) {
      const p = makeProblem(level);
      if (level === 'g3' && p.text.length > 7) continue; // 牌面太擠的跳過
      if (used.has(p.answer)) continue;
      used.add(p.answer);
      problems.push(p);
    }

    const cards = shuffle(problems.flatMap((p, i) => [
      { id: i, kind: 'expr', label: p.text.replace(/ /g, '') },
      { id: i, kind: 'ans', label: String(p.answer) }
    ]));

    let open = [], matched = 0, flips = 0, busy = false, waitId = null;
    const $flips = el('div', { class: 'chip' }, '🃏 翻了 0 次');
    const $pairs = el('div', { class: 'chip' }, `✅ 0 / ${PAIRS} 對`);
    const battle = App.createBattle({ heroMaxHp: 12, bossMaxHp: PAIRS });
    const $board = el('div', { class: 'board ' + (level === 'g3' ? 'cols-4' : 'cols-3') });

    cards.forEach(c => {
      const btn = el('button', { class: 'flip', 'aria-label': '翻牌' },
        el('div', { class: 'inner' },
          el('div', { class: 'face front' }, '❓'),
          el('div', { class: 'face back' + (c.kind === 'ans' ? ' ans' : '') }, c.label)));
      btn.addEventListener('click', () => flip(btn, c));
      $board.appendChild(btn);
    });

    App.setScreen([
      el('div', { class: 'hud' }, $flips, $pairs), battle.el, $board
    ], { title: `${App.levelTitle()}｜數字配對翻牌` });

    function flip(btn, c) {
      if (busy || btn.classList.contains('open') || btn.classList.contains('done')) return;
      App.sfx('flip');
      btn.classList.add('open');
      open.push({ btn, c });
      if (open.length < 2) return;

      flips++;
      $flips.textContent = `🃏 翻了 ${flips} 次`;
      const [x, y] = open;
      if (x.c.id === y.c.id && x.c.kind !== y.c.kind) {
        open = [];
        setTimeout(() => {
          x.btn.classList.add('done'); y.btn.classList.add('done');
          battle.hitBoss();
        }, 350);
        matched++;
        battle.setStep(matched, PAIRS);
        $pairs.textContent = `✅ ${matched} / ${PAIRS} 對`;
        if (matched === PAIRS) waitId = setTimeout(finish, 1000);
      } else {
        busy = true;
        battle.hitHero();
        waitId = setTimeout(() => {
          x.btn.classList.remove('open'); y.btn.classList.remove('open');
          open = []; busy = false;
          if (battle.isHeroDead()) finish();
        }, 950);
      }
    }

    function finish() {
      const lost = battle.isHeroDead();
      const m = battle.monster();
      const c = lost ? { emoji: '💀', title: `被 LV.${m.tier} ${m.zh} 打敗了！` } : App.cheer(PAIRS / flips * 1.6);
      App.showResult({
        emoji: c.emoji, title: lost ? c.title : `打倒 LV.${m.tier} ${m.zh}！` + c.title,
        score: `翻了 ${flips} 次，找到 ${matched} / ${PAIRS} 對`,
        won: !lost, tier: m.tier, monsterName: m.zh, perfect: battle.isPerfect(),
        retry: startCards
      });
    }

    App.onCleanup(() => clearTimeout(waitId));
  }

  /* ==================== 算式連連看 ==================== */
  function startConnect() {
    const level = App.state.level;
    const PAIRS = 5;
    const COLORS = ['#ff7aa2', '#ff9f43', '#45c486', '#4fb0f5', '#9a7bff'];

    let round = 0, totalMatched = 0, mistakes = 0, nextId = null;
    const battle = App.createBattle();
    const monster = battle.monster();
    const $roundChip = el('div', { class: 'chip' });
    const $scoreChip = el('div', { class: 'chip' });
    const $stageWrap = el('div');

    App.setScreen([
      el('div', { class: 'hud' }, $roundChip, $scoreChip),
      battle.el,
      $stageWrap
    ], { title: `${App.levelTitle()}｜算式連連看` });

    let activeResize = null;
    App.onCleanup(() => {
      clearTimeout(nextId);
      if (activeResize) window.removeEventListener('resize', activeResize);
    });

    function makeRoundProblems(count) {
      const list = [];
      const used = new Set();
      let guard = 0;
      while (list.length < count && guard++ < 1000) {
        const p = makeProblem(level);
        if (used.has(p.answer)) continue;
        used.add(p.answer);
        list.push(p);
      }
      return list;
    }

    function updateHud() {
      $roundChip.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $scoreChip.textContent = `⚔️ 砍中 ${totalMatched} / ${battle.bossMaxHp()} 刀`;
    }

    function playRound() {
      if (activeResize) { window.removeEventListener('resize', activeResize); activeResize = null; }
      if (battle.isHeroDead() || battle.isBossDead()) return finish();
      updateHud();
      $stageWrap.innerHTML = '';

      const roundPairs = Math.min(PAIRS, battle.bossHp());
      const problems = makeRoundProblems(roundPairs);
      const leftItems = problems.map((p, i) => ({ id: i, label: p.text, color: COLORS[i % COLORS.length] }));
      const rightItems = shuffle(problems.map((p, i) => ({ id: i, label: String(p.answer) })));

      const svgNS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(svgNS, 'svg');
      svg.setAttribute('class', 'connect-svg');

      const $leftCol = el('div', { class: 'connect-col' });
      const $rightCol = el('div', { class: 'connect-col' });
      const $arena = el('div', { class: 'connect-arena' }, svg, $leftCol, $rightCol);
      $stageWrap.appendChild($arena);

      const leftBtns = new Map();
      const rightBtns = new Map();
      const matchedPairs = []; // [{ leftBtn, rightBtn, color }]
      let selected = null; // { side: 'L'|'R', id, btn }
      let dragging = null; // { side, id, btn, path }
      let roundMatched = 0;

      function anchorPoint(btn, side) {
        const ar = $arena.getBoundingClientRect();
        const r = btn.getBoundingClientRect();
        return {
          x: (side === 'L' ? r.right : r.left) - ar.left,
          y: r.top + r.height / 2 - ar.top
        };
      }

      function curveD(a, b) {
        const dx = Math.max(36, Math.abs(b.x - a.x) * 0.45);
        const dir = b.x >= a.x ? 1 : -1;
        return `M ${a.x} ${a.y} C ${a.x + dx * dir} ${a.y}, ${b.x - dx * dir} ${b.y}, ${b.x} ${b.y}`;
      }

      function redrawLines() {
        const ar = $arena.getBoundingClientRect();
        svg.setAttribute('viewBox', `0 0 ${ar.width} ${ar.height}`);
        while (svg.firstChild) svg.removeChild(svg.firstChild);
        matchedPairs.forEach(({ leftBtn, rightBtn, color }) => {
          const p = document.createElementNS(svgNS, 'path');
          p.setAttribute('d', curveD(anchorPoint(leftBtn, 'L'), anchorPoint(rightBtn, 'R')));
          p.setAttribute('stroke', color);
          p.setAttribute('stroke-width', '7');
          p.setAttribute('stroke-linecap', 'round');
          p.setAttribute('fill', 'none');
          svg.appendChild(p);
        });
      }

      function clearSelection() {
        if (selected) { selected.btn.classList.remove('selected'); selected = null; }
      }

      function tryMatch(lId, lBtn, rId, rBtn) {
        clearSelection();
        if (lBtn.classList.contains('matched') || rBtn.classList.contains('matched')) return;
        if (lId === rId) {
          const color = leftItems[lId].color;
          lBtn.classList.add('matched');
          rBtn.classList.add('matched');
          lBtn.style.borderColor = color;
          rBtn.style.borderColor = color;
          matchedPairs.push({ leftBtn: lBtn, rightBtn: rBtn, color });
          redrawLines();
          roundMatched++;
          totalMatched++;
          battle.hitBoss();
          updateHud();
          if (battle.isBossDead()) {
            App.confetti(45);
            nextId = setTimeout(finish, 950);
          } else if (roundMatched === roundPairs) {
            App.confetti(25);
            nextId = setTimeout(() => { round++; playRound(); }, 900);
          }
        } else {
          mistakes++;
          battle.hitHero();
          lBtn.classList.add('wrong');
          rBtn.classList.add('wrong');
          setTimeout(() => {
            lBtn.classList.remove('wrong');
            rBtn.classList.remove('wrong');
            if (battle.isHeroDead()) finish();
          }, 500);
        }
      }

      function attachTileEvents(btn, side, id) {
        btn.addEventListener('click', () => {
          if (btn.classList.contains('matched')) return;
          if (!selected) {
            selected = { side, id, btn };
            btn.classList.add('selected');
            App.sfx('flip');
          } else if (selected.btn === btn) {
            clearSelection();
          } else if (selected.side === side) {
            clearSelection();
            selected = { side, id, btn };
            btn.classList.add('selected');
            App.sfx('flip');
          } else {
            if (side === 'R') tryMatch(selected.id, selected.btn, id, btn);
            else tryMatch(id, btn, selected.id, selected.btn);
          }
        });

        btn.addEventListener('pointerdown', (e) => {
          if (btn.classList.contains('matched')) return;
          const ar = $arena.getBoundingClientRect();
          svg.setAttribute('viewBox', `0 0 ${ar.width} ${ar.height}`);
          const start = anchorPoint(btn, side);
          const path = document.createElementNS(svgNS, 'path');
          path.setAttribute('stroke', '#ff9f43');
          path.setAttribute('stroke-width', '6');
          path.setAttribute('stroke-dasharray', '10 8');
          path.setAttribute('stroke-linecap', 'round');
          path.setAttribute('fill', 'none');
          path.setAttribute('d', curveD(start, start));
          dragging = { side, id, btn, start, path, moved: false };
        });
      }

      $arena.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const ar = $arena.getBoundingClientRect();
        const pt = { x: e.clientX - ar.left, y: e.clientY - ar.top };
        if (!dragging.moved && Math.hypot(pt.x - dragging.start.x, pt.y - dragging.start.y) > 14) {
          dragging.moved = true;
          clearSelection();
          dragging.btn.classList.add('selected');
          svg.appendChild(dragging.path);
        }
        if (dragging.moved) {
          dragging.path.setAttribute('d', curveD(dragging.start, pt));
        }
      });

      const endDrag = (e) => {
        if (!dragging) return;
        const d = dragging;
        dragging = null;
        if (d.path.parentNode) d.path.remove();
        if (!d.moved) return;
        d.btn.classList.remove('selected');
        const hit = document.elementFromPoint(e.clientX, e.clientY);
        const target = hit && hit.closest('.connect-tile');
        if (target && !target.classList.contains('matched') && target.dataset.side !== d.side) {
          const tid = Number(target.dataset.id);
          if (d.side === 'L') tryMatch(d.id, d.btn, tid, target);
          else tryMatch(tid, target, d.id, d.btn);
        }
      };
      $arena.addEventListener('pointerup', endDrag);
      $arena.addEventListener('pointercancel', endDrag);

      leftItems.forEach(item => {
        const btn = el('button', {
          class: 'connect-tile left', 'data-side': 'L', 'data-id': item.id
        }, item.label, el('span', { class: 'dot' }));
        leftBtns.set(item.id, btn);
        attachTileEvents(btn, 'L', item.id);
        $leftCol.appendChild(btn);
      });

      rightItems.forEach(item => {
        const btn = el('button', {
          class: 'connect-tile right', 'data-side': 'R', 'data-id': item.id
        }, el('span', { class: 'dot' }), item.label);
        rightBtns.set(item.id, btn);
        attachTileEvents(btn, 'R', item.id);
        $rightCol.appendChild(btn);
      });

      activeResize = redrawLines;
      window.addEventListener('resize', redrawLines);
      requestAnimationFrame(redrawLines);
    }

    function finish() {
      const total = battle.bossMaxHp();
      const lost = battle.isHeroDead();
      const ratio = total / (total + mistakes);
      const c = lost
        ? { emoji: '💀', title: `被 LV.${monster.tier} ${monster.zh} 打敗了！` }
        : { emoji: '🏆', title: `打倒 LV.${monster.tier} ${monster.zh}！` + App.cheer(ratio).title };
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `砍中 ${totalMatched} / ${total} 刀（被咬 ${mistakes} 次・剩餘 ${battle.heroHp()} ❤️）`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: startConnect
      });
    }

    playRound();
  }

  /* ==================== 算式貪食蛇 ==================== */
  function startSnake() {
    const level = App.state.level;
    const COLS = 13, ROWS = 11, CELL = 44;
    const STEP_MS = level === 'k' ? 267 : (level === 'g12' ? 235 : 211);
    const BLOCK_COLORS = ['#ffe066', '#72efdd', '#ff9f68', '#cfbaf0'];

    const battle = App.createBattle();
    const monster = battle.monster();
    let correct = 0, mistakes = 0, paused = false, ended = false;
    let current = null, lastText = '';
    let foods = []; // [{ x, y, val, color }]
    let popFx = null; // { x, y, text, color, until }
    let timerId = null, endTimer = null;

    // 固定長度 4 格的方塊蛇（不會變長）
    let snake = [
      { x: 5, y: 5 },
      { x: 4, y: 5 },
      { x: 3, y: 5 },
      { x: 2, y: 5 }
    ];
    let dir = { x: 1, y: 0 };
    let nextDir = { x: 1, y: 0 };

    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $pauseBtn = el('button', {
      class: 'pill-btn',
      onclick: () => {
        if (ended) return;
        paused = !paused;
        $pauseBtn.textContent = paused ? '▶️ 繼續' : '⏸️ 暫停';
        draw();
      }
    }, '⏸️ 暫停');

    const $expr = el('div', { class: 'snake-q-expr' });
    const $qBar = el('div', { class: 'snake-q-bar' },
      App.speakBtn(() => current && current.speech),
      $expr
    );

    const canvas = el('canvas', {
      class: 'snake-canvas',
      width: COLS * CELL,
      height: ROWS * CELL
    });
    const ctx = canvas.getContext('2d');
    const $stage = el('div', { class: 'snake-stage' }, canvas);

    function setDir(dx, dy) {
      if (ended || paused) return;
      // 禁止直接 180 度反轉撞回自己
      if (dx === -dir.x && dy === -dir.y) return;
      nextDir = { x: dx, y: dy };
    }

    function dpadBtn(cls, label, dx, dy) {
      const b = el('button', { class: 'dpad-btn ' + cls, 'aria-label': label }, label);
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        b.classList.add('pressed');
        setDir(dx, dy);
      });
      const release = () => b.classList.remove('pressed');
      b.addEventListener('pointerup', release);
      b.addEventListener('pointerleave', release);
      b.addEventListener('pointercancel', release);
      return b;
    }

    const $dpad = el('div', { class: 'dpad' },
      dpadBtn('dpad-up', '⬆️', 0, -1),
      dpadBtn('dpad-left', '⬅️', -1, 0),
      dpadBtn('dpad-down', '⬇️', 0, 1),
      dpadBtn('dpad-right', '➡️', 1, 0)
    );

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $score.textContent = `⚔️ 吃到 ${correct} / ${battle.bossMaxHp()} 題`;
    }

    function spawnQuestion() {
      do { current = makeProblem(level); } while (current.text === lastText);
      lastText = current.text;
      $expr.textContent = `${current.text} = ?`;

      const opts = makeOptions(current.answer, level);
      const occupied = new Set(snake.map(s => `${s.x},${s.y}`));
      const head = snake[0];
      foods = [];

      opts.forEach((val, idx) => {
        let fx = 0, fy = 0, placed = false;
        // 避開蛇目前的行進直線（整排或整列）且離蛇頭至少 3 格遠，避免一換題就誤撞
        for (let tries = 0; tries < 200; tries++) {
          const cx = rand(0, COLS - 1);
          const cy = rand(0, ROWS - 1);
          const key = `${cx},${cy}`;
          if (occupied.has(key)) continue;
          const onTravelLine = (dir.x !== 0 && cy === head.y) || (dir.y !== 0 && cx === head.x);
          if (onTravelLine) continue;
          const dist = Math.abs(cx - head.x) + Math.abs(cy - head.y);
          if (tries < 140 && dist < 3) continue;
          fx = cx; fy = cy; placed = true;
          occupied.add(key);
          break;
        }
        if (placed) {
          foods.push({ x: fx, y: fy, val, color: BLOCK_COLORS[idx % BLOCK_COLORS.length] });
        }
      });
    }

    function roundRect(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }

    function draw() {
      // ROBLOX 方塊草地格紋
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#2f5241' : '#284738';
          ctx.fillRect(c * CELL, r * CELL, CELL, CELL);
          ctx.fillStyle = 'rgba(255,255,255,0.06)';
          ctx.fillRect(c * CELL + 15, r * CELL + 15, 14, 14);
        }
      }

      // 畫 4 個答案方塊
      foods.forEach(f => {
        const px = f.x * CELL + 3, py = f.y * CELL + 3, sz = CELL - 6;
        roundRect(px, py, sz, sz, 8);
        ctx.fillStyle = f.color;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#1b2230';
        ctx.stroke();

        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(px + 4, py + 3, sz - 8, 6);

        ctx.fillStyle = '#1b2230';
        ctx.font = '900 21px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(f.val), f.x * CELL + CELL / 2, f.y * CELL + CELL / 2 + 1);
      });

      // 畫固定長度 4 格的方塊蛇（從尾畫到頭）
      for (let i = snake.length - 1; i >= 0; i--) {
        const seg = snake[i];
        const pad = i === 0 ? 2 : 4;
        const px = seg.x * CELL + pad, py = seg.y * CELL + pad, sz = CELL - pad * 2;
        roundRect(px, py, sz, sz, i === 0 ? 9 : 7);
        ctx.fillStyle = i === 0 ? '#00e68a' : (i % 2 === 1 ? '#00b871' : '#009e60');
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#1b2230';
        ctx.stroke();

        if (i === 0) {
          // 眼睛依方向朝前看
          const cx = seg.x * CELL + CELL / 2;
          const cy = seg.y * CELL + CELL / 2;
          const e1x = cx + dir.x * 7 - dir.y * 8;
          const e1y = cy + dir.y * 7 + dir.x * 8;
          const e2x = cx + dir.x * 7 + dir.y * 8;
          const e2y = cy + dir.y * 7 - dir.x * 8;
          [[e1x, e1y], [e2x, e2y]].forEach(([ex, ey]) => {
            ctx.fillStyle = '#fff';
            ctx.beginPath(); ctx.arc(ex, ey, 5.5, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#1b2230'; ctx.lineWidth = 2; ctx.stroke();
            ctx.fillStyle = '#1b2230';
            ctx.beginPath(); ctx.arc(ex + dir.x * 2, ey + dir.y * 2, 2.6, 0, Math.PI * 2); ctx.fill();
          });
        } else {
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.fillRect(px + 9, py + 9, sz - 18, sz - 18);
        }
      }

      // 吃到答案的短暫文字特效
      if (popFx && Date.now() < popFx.until) {
        ctx.font = '900 22px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#1b2230';
        const tx = Math.max(40, Math.min(COLS * CELL - 40, popFx.x * CELL + CELL / 2));
        const ty = Math.max(24, popFx.y * CELL - 6);
        ctx.strokeText(popFx.text, tx, ty);
        ctx.fillStyle = popFx.color;
        ctx.fillText(popFx.text, tx, ty);
      }

      if (paused) {
        ctx.fillStyle = 'rgba(17, 19, 21, 0.55)';
        ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);
        ctx.fillStyle = '#ffe066';
        ctx.font = '900 34px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⏸️ 暫停中', (COLS * CELL) / 2, (ROWS * CELL) / 2);
      }
    }

    function step() {
      if (ended || paused) return;
      dir = nextDir;
      // 穿牆環繞（不會撞牆死掉）
      const nx = (snake[0].x + dir.x + COLS) % COLS;
      const ny = (snake[0].y + dir.y + ROWS) % ROWS;

      // 固定長度：加新頭、去尾巴
      snake.unshift({ x: nx, y: ny });
      snake.pop();

      const hitIdx = foods.findIndex(f => f.x === nx && f.y === ny);
      if (hitIdx !== -1) {
        const eaten = foods[hitIdx];
        if (eaten.val === current.answer) {
          correct++;
          popFx = { x: nx, y: ny, text: '⚔️ 答對！', color: '#ffe066', until: Date.now() + 650 };
          battle.hitBoss();
          App.confetti(20);
          updateHud();
          if (battle.isBossDead()) {
            ended = true;
            clearInterval(timerId);
            draw();
            endTimer = setTimeout(finish, 800);
            return;
          }
          spawnQuestion();
        } else {
          mistakes++;
          foods.splice(hitIdx, 1);
          popFx = { x: nx, y: ny, text: '🔥 吃錯了！', color: '#ff6b6b', until: Date.now() + 650 };
          battle.hitHero();
          updateHud();
          if (battle.isHeroDead()) {
            ended = true;
            clearInterval(timerId);
            draw();
            endTimer = setTimeout(finish, 800);
            return;
          }
        }
      }
      draw();
    }

    function onKeyDown(e) {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); setDir(0, -1); }
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); setDir(0, 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); setDir(-1, 0); }
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); setDir(1, 0); }
    }

    // 支援在棋盤上直接滑動手勢控制方向
    let swipeStart = null;
    canvas.addEventListener('pointerdown', (e) => {
      swipeStart = { x: e.clientX, y: e.clientY };
    });
    canvas.addEventListener('pointerup', (e) => {
      if (!swipeStart) return;
      const dx = e.clientX - swipeStart.x;
      const dy = e.clientY - swipeStart.y;
      swipeStart = null;
      if (Math.hypot(dx, dy) < 18) return;
      if (Math.abs(dx) > Math.abs(dy)) setDir(dx > 0 ? 1 : -1, 0);
      else setDir(0, dy > 0 ? 1 : -1);
    });

    function finish() {
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `被 LV.${monster.tier} ${monster.zh} 打敗了！` }
        : { emoji: '🏆', title: `貪食蛇大勝利！打倒 LV.${monster.tier} ${monster.zh}！` };
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `吃對 ${correct} / ${battle.bossMaxHp()} 題（吃錯 ${mistakes} 次・剩餘 ${battle.heroHp()} ❤️）`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: startSnake
      });
    }

    spawnQuestion();
    updateHud();
    draw();

    window.addEventListener('keydown', onKeyDown);
    timerId = setInterval(step, STEP_MS);

    App.setScreen([
      el('div', { class: 'hud' }, $progress, $score, $pauseBtn),
      battle.el,
      $qBar,
      $stage,
      $dpad
    ], { title: `${App.levelTitle()}｜算式貪食蛇` });

    App.onCleanup(() => {
      clearInterval(timerId);
      clearTimeout(endTimer);
      window.removeEventListener('keydown', onKeyDown);
    });
  }

  /* ==================== 數學應用題（國小 1~2 年級 & 三年級文字題） ==================== */
  function makeWordProblem(level) {
    const kids = ['小明', '小華', '珊珊', 'Vic', 'Ollie', '小美', '阿寶', '琪琪'];
    const pick = (arr) => arr[rand(0, arr.length - 1)];
    const kid = pick(kids);
    let q = '', ans = 0, unit = '', explain = '';

    if (level === 'g12') {
      // 國小 1～2 年級：100 以內加減、兩步驟加減、基礎 2~5 乘法、買賣找錢、比較多幾個
      const t = rand(0, 9);
      if (t === 0) {
        const item = pick(['顆糖果', '張貼紙', '塊積木', '顆彈珠', '張遊戲卡']);
        const a = rand(12, 48), b = rand(8, 35);
        ans = a + b; unit = item.slice(0, 1);
        q = `${kid}原本有 ${a} ${item}，媽媽又送給他 ${b} ${item}，請問現在一共有幾${unit}？`;
        explain = `${a} + ${b} = ${ans}`;
      } else if (t === 1) {
        const item = pick(['顆草莓', '塊餅乾', '顆蘋果', '張畫紙', '枝鉛筆']);
        const a = rand(25, 78), b = rand(7, Math.min(35, a - 5));
        ans = a - b; unit = item.slice(0, 1);
        q = `桌上原本有 ${a} ${item}，分給同學 ${b} ${item}後，還剩下幾${unit}？`;
        explain = `${a} − ${b} = ${ans}`;
      } else if (t === 2) {
        const a = rand(10, 32), b = rand(5, 18), c = rand(4, a + b - 5);
        ans = a + b - c; unit = '人';
        q = `公車上原本有 ${a} 人，到站後上來 ${b} 人，又下去 ${c} 人，現在公車上有幾人？`;
        explain = `${a} + ${b} − ${c} = ${ans}`;
      } else if (t === 3) {
        const item = pick(['橡皮擦', '彩色筆', '筆記本', '小貼紙', '方塊吊飾']);
        const price = rand(12, 68), pay = price <= 50 ? 50 : 100;
        ans = pay - price; unit = '元';
        q = `${kid}買了一個 ${price} 元的${item}，拿一張 ${pay} 元付錢，老闆要找回幾元？`;
        explain = `${pay} − ${price} = ${ans}`;
      } else if (t === 4) {
        const a = rand(2, 5), b = rand(3, 9);
        const item = pick(['顆橘子', '塊蛋糕', '顆蛋', '枝冰棒', '本故事書']);
        ans = a * b; unit = item.slice(0, 1);
        q = `每一盒裡面有 ${b} ${item}，爸爸買了 ${a} 盒，總共有幾${unit}？`;
        explain = `${b} × ${a} = ${ans}`;
      } else if (t === 5) {
        const a = rand(18, 45), diff = rand(6, 22);
        ans = a + diff; unit = '張';
        q = `哥哥有 ${a} 張寶可夢卡，${kid}比哥哥多 ${diff} 張，請問${kid}有幾張卡片？`;
        explain = `${a} + ${diff} = ${ans}`;
      } else if (t === 6) {
        const a = rand(28, 75), diff = rand(5, 20);
        ans = a - diff; unit = '顆';
        q = `籃子裡有 ${a} 顆紅球，藍球比紅球少 ${diff} 顆，請問藍球有幾顆？`;
        explain = `${a} − ${diff} = ${ans}`;
      } else if (t === 7) {
        const a = rand(15, 38), b = rand(12, 35);
        ans = a + b; unit = '元';
        q = `一枝鉛筆 ${a} 元，一個鉛筆盒 ${b} 元，各買一個總共要付多少元？`;
        explain = `${a} + ${b} = ${ans}`;
      } else if (t === 8) {
        const legs = pick([{ name: '小狗', n: 4 }, { name: '小鴨', n: 2 }, { name: '方塊小貓', n: 4 }]);
        const cnt = rand(2, 5);
        ans = legs.n * cnt; unit = '隻';
        q = `草地上有 ${cnt} 隻${legs.name}，每隻有 ${legs.n} 隻腳，牠們全部一共有幾隻腳？`;
        explain = `${legs.n} × ${cnt} = ${ans}`;
      } else {
        const a = rand(25, 65), b = rand(5, 18), c = rand(4, 15);
        const total = Math.max(a, b + c + 5);
        ans = total - b - c; unit = '頁';
        q = `一本繪本共有 ${total} 頁，${kid}昨天看了 ${b} 頁，今天又看了 ${c} 頁，還剩幾頁沒看？`;
        explain = `${total} − ${b} − ${c} = ${ans}`;
      }
    } else {
      // 國小三年級：九九乘法、整除平分、兩步驟四則混合、找零、倍數、時間、周長
      const t = rand(0, 11);
      if (t === 0) {
        const per = rand(4, 9), boxes = rand(3, 8), eat = rand(3, per * boxes - 5);
        ans = per * boxes - eat; unit = '顆';
        q = `一盒巧克力有 ${per} 顆，${kid}買了 ${boxes} 盒，吃掉 ${eat} 顆之後，還剩下幾顆？`;
        explain = `${per} × ${boxes} − ${eat} = ${ans}`;
      } else if (t === 1) {
        const per = rand(3, 9), groups = rand(3, 9), total = per * groups;
        ans = per; unit = '顆';
        q = `老師把 ${total} 顆糖果平分給 ${groups} 位小朋友，請問每個人可以分到幾顆？`;
        explain = `${total} ÷ ${groups} = ${ans}`;
      } else if (t === 2) {
        const price = rand(12, 35), cnt = rand(3, 6), cost = price * cnt;
        const pay = cost <= 100 ? 100 : (cost <= 200 ? 200 : 500);
        ans = pay - cost; unit = '元';
        q = `一本筆記本賣 ${price} 元，${kid}買了 ${cnt} 本，付給老闆 ${pay} 元，應該找回幾元？`;
        explain = `${pay} − (${price} × ${cnt}) = ${ans}`;
      } else if (t === 3) {
        const a = rand(6, 15), times = rand(3, 7), extra = rand(4, 18);
        ans = a * times + extra; unit = '元';
        q = `弟弟存了 ${a} 元，${kid}存的錢是弟弟的 ${times} 倍又多 ${extra} 元，請問${kid}存了多少元？`;
        explain = `${a} × ${times} + ${extra} = ${ans}`;
      } else if (t === 4) {
        const w = rand(5, 18), h = rand(4, 15);
        ans = (w + h) * 2; unit = '公分';
        q = `一個長方形方塊積木的長是 ${w} 公分、寬是 ${h} 公分，請問它的周長是多少公分？`;
        explain = `(${w} + ${h}) × 2 = ${ans}`;
      } else if (t === 5) {
        const side = rand(6, 25);
        ans = side * 4; unit = '公分';
        q = `一張正方形卡片每條邊長都是 ${side} 公分，請問這張卡片的周長是多少公分？`;
        explain = `${side} × 4 = ${ans}`;
      } else if (t === 6) {
        const per = rand(4, 9), rows = rand(4, 9), extra = rand(5, 18);
        ans = per * rows + extra; unit = '張';
        q = `禮堂裡排了 ${rows} 排椅子，每排有 ${per} 張，旁邊又多放了 ${extra} 張備用椅，總共有幾張椅子？`;
        explain = `${per} × ${rows} + ${extra} = ${ans}`;
      } else if (t === 7) {
        const per = rand(4, 8), bags = rand(4, 9), total = per * bags;
        ans = bags; unit = '袋';
        q = `水果攤有 ${total} 顆蘋果，每 ${per} 顆裝成一袋，全部可以裝成幾袋？`;
        explain = `${total} ÷ ${per} = ${ans}`;
      } else if (t === 8) {
        const h1 = rand(1, 5), m1 = rand(10, 40), addM = rand(15, 45);
        ans = addM; unit = '分鐘';
        const totalMin = h1 * 60 + m1 + addM;
        const h2 = Math.floor(totalMin / 60), m2 = totalMin % 60;
        const pad = (n) => String(n).padStart(2, '0');
        q = `${kid}下午 ${h1}:${pad(m1)} 開始寫作業，寫到下午 ${h2}:${pad(m2)} 完成，請問一共花了幾分鐘？`;
        explain = `${h2}:${pad(m2)} − ${h1}:${pad(m1)} = ${ans} 分鐘`;
      } else if (t === 9) {
        const a = rand(120, 380), b = rand(85, 260), c = rand(40, 150);
        ans = a + b - c; unit = '元';
        q = `${kid}原本有 ${a} 元，爸爸給了他 ${b} 元零用錢，買玩具花掉 ${c} 元後，還剩下幾元？`;
        explain = `${a} + ${b} − ${c} = ${ans}`;
      } else if (t === 10) {
        const each = rand(6, 15), people = rand(3, 6), total = each * people;
        const share = rand(2, 5);
        ans = each - share; unit = '張';
        q = `${total} 張貼紙平分給 ${people} 個人，${kid}拿到自己的份之後，又送給妹妹 ${share} 張，還剩幾張？`;
        explain = `${total} ÷ ${people} − ${share} = ${ans}`;
      } else {
        const p1 = rand(25, 65), p2 = rand(18, 45), cnt = rand(2, 4);
        ans = p1 + p2 * cnt; unit = '元';
        q = `一個漢堡 ${p1} 元，一杯紅茶 ${p2} 元，買 1 個漢堡和 ${cnt} 杯紅茶，總共要付幾元？`;
        explain = `${p1} + ${p2} × ${cnt} = ${ans}`;
      }
    }

    return { q, answer: ans, unit, explain };
  }

  function startWordProblem() {
    const level = App.state.level;
    const battle = App.createBattle();
    const monster = battle.monster();
    let correct = 0, answered = 0, locked = false, timeoutId = null, current = null;

    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $body = el('div');

    App.setScreen([el('div', { class: 'hud' }, $progress, $score), battle.el, $body],
      { title: `${App.levelTitle()}｜數學應用題` });
    App.onCleanup(() => clearTimeout(timeoutId));

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $score.textContent = `⚔️ 砍中 ${correct} / ${battle.bossMaxHp()} 刀`;
    }

    function show() {
      clearTimeout(timeoutId);
      if (battle.isHeroDead() || battle.isBossDead()) return finish();
      locked = false;
      updateHud();
      $body.innerHTML = '';
      window.scrollTo(0, 0);

      current = makeWordProblem(level);
      const opts = makeOptions(current.answer, level);

      $body.appendChild(el('div', { class: 'question-card' },
        App.speakBtn(() => current.q),
        el('div', { class: 'prompt' }, '仔細讀題目，選出正確答案！'),
        el('div', { class: 'word-problem-q' }, current.q)
      ));

      const $opts = el('div', { class: 'options' });
      opts.forEach(v => {
        const btn = el('button', { class: 'opt' }, `${v} ${current.unit}`);
        btn.addEventListener('click', () => {
          if (locked) return;
          locked = true;
          answered++;
          const buttons = [...$opts.children];
          buttons.forEach(b => (b.disabled = true));
          const right = v === current.answer;
          btn.classList.add(right ? 'correct' : 'wrong');
          if (!right) buttons[opts.indexOf(current.answer)].classList.add('correct');

          if (right) {
            correct++;
            battle.hitBoss();
            App.confetti(22);
          } else {
            battle.hitHero();
          }
          updateHud();

          const goNext = () => (battle.isHeroDead() || battle.isBossDead() ? finish() : show());
          $body.appendChild(el('div', { class: 'feedback ' + (right ? 'good' : 'bad') },
            right
              ? `⚔️ 答對了！答案是 ${current.answer} ${current.unit}`
              : `🔥 被 ${monster.zh} 攻擊 -${battle.bossAtk()} ❤️！正確答案：${current.answer} ${current.unit}`,
            el('span', { class: 'wp-explain' }, `💡 解法：${current.explain} ${current.unit}`),
            el('div', { style: 'margin-top:12px' },
              el('button', { class: 'pill-btn on', onclick: goNext },
                (battle.isHeroDead() || battle.isBossDead()) ? '查看結果 ▶' : '下一題 ▶'))
          ));
          timeoutId = setTimeout(goNext, right ? 2200 : 4200);
        });
        $opts.appendChild(btn);
      });
      $body.appendChild($opts);
    }

    function finish() {
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `被 LV.${monster.tier} ${monster.zh} 打敗了！` }
        : { emoji: '🏆', title: `應用題大師！打倒 LV.${monster.tier} ${monster.zh}！` };
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `答對 ${correct} / ${battle.bossMaxHp()} 題（共答 ${answered} 題・剩餘 ${battle.heroHp()} ❤️）`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: startWordProblem
      });
    }

    show();
  }

  /* ==================== 忍者切水果（算式切答案） ==================== */
  function startFruitNinja() {
    const level = App.state.level;
    const W = 600, H = 400;
    const GRAVITY = level === 'k' ? 320 : (level === 'g12' ? 380 : 440);
    const FRUIT_STYLES = [
      { rind: '#2f9e44', flesh: '#ff595e', juice: '#ff595e', leaf: '#51cf66' }, // 西瓜
      { rind: '#f76707', flesh: '#ffa94d', juice: '#ff922b', leaf: '#40c057' }, // 橘子
      { rind: '#e03131', flesh: '#ff8787', juice: '#fa5252', leaf: '#51cf66' }, // 蘋果
      { rind: '#fab005', flesh: '#ffe066', juice: '#ffd43b', leaf: '#69db7c' }, // 檸檬
      { rind: '#7950f2', flesh: '#b197fc', juice: '#9775fa', leaf: '#51cf66' }, // 葡萄
      { rind: '#5c940d', flesh: '#a9e34b', juice: '#94d82d', leaf: '#82c91e' }  // 奇異果
    ];

    const battle = App.createBattle();
    const monster = battle.monster();
    let correct = 0, mistakes = 0, ended = false, waveLocked = false;
    let current = null, lastText = '';
    let fruits = [];    // { x, y, vx, vy, r, rot, vrot, val, style, sliced, delay }
    let halves = [];    // { x, y, vx, vy, r, rot, vrot, side, style, alpha }
    let splashes = [];  // { x, y, vx, vy, r, color, alpha }
    let pops = [];      // { x, y, text, color, alpha }
    let trail = [];     // [{ x, y, t }]
    let pointerDown = false;
    let lastPt = null;
    let rafId = null, lastTime = 0, nextWaveTimer = null, endTimer = null;

    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $expr = el('div', { class: 'snake-q-expr' });
    const $qBar = el('div', { class: 'snake-q-bar' },
      App.speakBtn(() => current && current.speech),
      $expr
    );

    const canvas = el('canvas', { class: 'ninja-canvas', width: W, height: H });
    const ctx = canvas.getContext('2d');
    const $stage = el('div', { class: 'ninja-stage' }, canvas);

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $score.textContent = `🍉 切中 ${correct} / ${battle.bossMaxHp()} 題`;
    }

    function launchWave(reuseQuestion) {
      if (ended) return;
      waveLocked = false;
      if (!reuseQuestion) {
        do { current = makeProblem(level); } while (current.text === lastText);
        lastText = current.text;
        $expr.textContent = `${current.text} = ?`;
      }
      const opts = makeOptions(current.answer, level);
      const styles = shuffle(FRUIT_STYLES);
      const lanes = shuffle([0, 1, 2, 3]);
      fruits = opts.map((val, i) => {
        const lane = lanes[i];
        const startX = 90 + lane * 140 + rand(-22, 22);
        const peakY = rand(72, 132);
        const vy = -Math.sqrt(2 * GRAVITY * (H + 34 - peakY));
        const targetX = W / 2 + (lane - 1.5) * 85 + rand(-30, 30);
        const flightTime = (2 * Math.abs(vy)) / GRAVITY;
        const vx = (targetX - startX) / (flightTime * 0.72);
        return {
          x: startX, y: H + 38, vx, vy, r: 37,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() < 0.5 ? -1 : 1) * (1.2 + Math.random() * 1.4),
          val, style: styles[i % styles.length],
          sliced: false, delay: i * 0.14
        };
      });
    }

    function spawnJuice(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * 210;
        splashes.push({
          x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 60,
          r: 3.5 + Math.random() * 5, color, alpha: 1
        });
      }
    }

    function sliceFruit(f, slashAngle) {
      if (f.sliced || waveLocked || ended) return;
      f.sliced = true;

      if (f.val === current.answer) {
        waveLocked = true;
        correct++;
        // 切開成兩半往左右彈飛
        [-1, 1].forEach(side => {
          halves.push({
            x: f.x + side * 8, y: f.y,
            vx: f.vx + side * (110 + Math.random() * 60),
            vy: f.vy - 40,
            r: f.r, rot: slashAngle, vrot: side * 4.5,
            side, style: f.style, alpha: 1
          });
        });
        spawnJuice(f.x, f.y, f.style.juice, 18);
        pops.push({ x: f.x, y: f.y - 16, text: `⚔️ ${f.val}！`, color: '#ffe066', alpha: 1 });
        battle.hitBoss();
        App.confetti(22);
        updateHud();

        // 清除該波其餘水果，準備下一題或勝利
        fruits = [];
        if (battle.isBossDead()) {
          ended = true;
          endTimer = setTimeout(finish, 850);
        } else {
          nextWaveTimer = setTimeout(() => launchWave(false), 680);
        }
      } else {
        mistakes++;
        spawnJuice(f.x, f.y, '#ff3b30', 14);
        pops.push({ x: f.x, y: f.y - 16, text: '🔥 切錯了！', color: '#ff6b6b', alpha: 1 });
        battle.hitHero();
        updateHud();
        if (battle.isHeroDead()) {
          ended = true;
          fruits = [];
          endTimer = setTimeout(finish, 850);
        }
      }
    }

    function distToSegment(px, py, x1, y1, x2, y2) {
      const dx = x2 - x1, dy = y2 - y1;
      const lenSq = dx * dx + dy * dy;
      if (lenSq === 0) return Math.hypot(px - x1, py - y1);
      let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
      t = Math.max(0, Math.min(1, t));
      return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
    }

    function toCanvasPt(e) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * W,
        y: ((e.clientY - rect.top) / rect.height) * H
      };
    }

    function handleSlashSegment(p1, p2) {
      const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
      for (const f of fruits) {
        if (f.sliced || f.delay > 0) continue;
        if (distToSegment(f.x, f.y, p1.x, p1.y, p2.x, p2.y) <= f.r + 8) {
          sliceFruit(f, angle);
          break;
        }
      }
    }

    canvas.addEventListener('pointerdown', (e) => {
      if (ended) return;
      e.preventDefault();
      pointerDown = true;
      const pt = toCanvasPt(e);
      lastPt = pt;
      trail.push({ x: pt.x, y: pt.y, t: performance.now() });
      // 支援直接點擊水果即砍中（幼兒與手機更友善）
      for (const f of fruits) {
        if (f.sliced || f.delay > 0) continue;
        if (Math.hypot(pt.x - f.x, pt.y - f.y) <= f.r + 10) {
          trail.push({ x: pt.x - 28, y: pt.y - 22, t: performance.now() });
          trail.push({ x: pt.x + 28, y: pt.y + 22, t: performance.now() });
          sliceFruit(f, 0.7);
          break;
        }
      }
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!pointerDown || ended) return;
      e.preventDefault();
      const pt = toCanvasPt(e);
      trail.push({ x: pt.x, y: pt.y, t: performance.now() });
      if (lastPt) handleSlashSegment(lastPt, pt);
      lastPt = pt;
    });

    const endPointer = () => { pointerDown = false; lastPt = null; };
    window.addEventListener('pointerup', endPointer);
    window.addEventListener('pointercancel', endPointer);

    function drawBackground() {
      // 深木紋忍者道場背景
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#3a2418');
      g.addColorStop(1, '#24150d');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(0,0,0,0.28)';
      ctx.lineWidth = 2;
      for (let y = 50; y < H; y += 50) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255, 224, 102, 0.05)';
      ctx.beginPath(); ctx.arc(W / 2, H / 2, 130, 0, Math.PI * 2); ctx.fill();
    }

    function drawFruit(f) {
      ctx.save();
      ctx.translate(f.x, f.y);

      // 水果本體（帶微旋轉）
      ctx.save();
      ctx.rotate(f.rot);
      ctx.beginPath();
      ctx.arc(0, 0, f.r, 0, Math.PI * 2);
      ctx.fillStyle = f.style.rind;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#1b2230';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, f.r - 6, 0, Math.PI * 2);
      ctx.fillStyle = f.style.flesh;
      ctx.fill();

      // 葉子
      ctx.beginPath();
      ctx.ellipse(8, -f.r - 3, 10, 5, -0.4, 0, Math.PI * 2);
      ctx.fillStyle = f.style.leaf;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#1b2230';
      ctx.stroke();

      // 反光亮點
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(-13, -15, 7, 4, -0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 中央高對比白色數字圓牌（永遠保持正向，方便看清楚答案！）
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#1b2230';
      ctx.stroke();

      ctx.fillStyle = '#1b2230';
      ctx.font = '900 22px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(f.val), 0, 1);

      ctx.restore();
    }

    function drawHalf(h) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, h.alpha);
      ctx.translate(h.x, h.y);
      ctx.rotate(h.rot);
      ctx.beginPath();
      ctx.arc(0, 0, h.r, h.side > 0 ? 0 : Math.PI, h.side > 0 ? Math.PI : Math.PI * 2);
      ctx.closePath();
      ctx.fillStyle = h.style.rind;
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#1b2230';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, h.r - 6, h.side > 0 ? 0 : Math.PI, h.side > 0 ? Math.PI : Math.PI * 2);
      ctx.closePath();
      ctx.fillStyle = h.style.flesh;
      ctx.fill();
      ctx.restore();
    }

    function loop(now) {
      const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
      lastTime = now;

      // 更新水果物理
      let anyAlive = false;
      for (const f of fruits) {
        if (f.sliced) continue;
        if (f.delay > 0) {
          f.delay -= dt;
          anyAlive = true;
          continue;
        }
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.vy += GRAVITY * dt;
        f.rot += f.vrot * dt;
        if (f.y < H + 65) anyAlive = true;
      }

      // 如果這波水果都掉下去了還沒切中，重新拋出同一題！
      if (!ended && !waveLocked && fruits.length > 0 && !anyAlive) {
        pops.push({ x: W / 2, y: H / 2, text: '🍉 再飛一次！', color: '#6ee7ff', alpha: 1 });
        launchWave(true);
      }

      // 更新切半水果、果汁、浮動字
      halves.forEach(h => {
        h.x += h.vx * dt; h.y += h.vy * dt; h.vy += GRAVITY * 1.15 * dt;
        h.rot += h.vrot * dt; h.alpha -= dt * 1.1;
      });
      halves = halves.filter(h => h.alpha > 0);

      splashes.forEach(s => {
        s.x += s.vx * dt; s.y += s.vy * dt; s.vy += GRAVITY * 0.8 * dt;
        s.alpha -= dt * 1.5;
      });
      splashes = splashes.filter(s => s.alpha > 0);

      pops.forEach(p => { p.y -= 45 * dt; p.alpha -= dt * 1.3; });
      pops = pops.filter(p => p.alpha > 0);

      trail = trail.filter(pt => now - pt.t < 150);

      // 繪製畫面
      drawBackground();
      for (const f of fruits) if (!f.sliced && f.delay <= 0) drawFruit(f);
      halves.forEach(drawHalf);
      splashes.forEach(s => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, s.alpha);
        ctx.fillStyle = s.color;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });

      // 發光忍者刀光軌跡
      if (trail.length >= 2) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 1; i < trail.length; i++) {
          const ratio = i / trail.length;
          ctx.beginPath();
          ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
          ctx.lineTo(trail[i].x, trail[i].y);
          ctx.strokeStyle = `rgba(110, 231, 255, ${ratio * 0.9})`;
          ctx.lineWidth = ratio * 12;
          ctx.stroke();
          ctx.strokeStyle = `rgba(255, 255, 255, ${ratio})`;
          ctx.lineWidth = ratio * 5;
          ctx.stroke();
        }
        ctx.restore();
      }

      pops.forEach(p => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.font = '900 28px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#1b2230';
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      });

      rafId = requestAnimationFrame(loop);
    }

    function finish() {
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `被 LV.${monster.tier} ${monster.zh} 打敗了！` }
        : { emoji: '🏆', title: `水果忍者大勝利！打倒 LV.${monster.tier} ${monster.zh}！` };
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `切中 ${correct} / ${battle.bossMaxHp()} 題（切錯 ${mistakes} 次・剩餘 ${battle.heroHp()} ❤️）`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: startFruitNinja
      });
    }

    updateHud();
    launchWave(false);
    rafId = requestAnimationFrame(loop);

    App.setScreen([
      el('div', { class: 'hud' }, $progress, $score),
      battle.el,
      $qBar,
      $stage,
      el('div', { class: 'ninja-tip' }, '⚔️ 用手指滑動（或直接點擊）砍掉寫著正確答案的水果！')
    ], { title: `${App.levelTitle()}｜忍者切水果` });

    App.onCleanup(() => {
      cancelAnimationFrame(rafId);
      clearTimeout(nextWaveTimer);
      clearTimeout(endTimer);
      window.removeEventListener('pointerup', endPointer);
      window.removeEventListener('pointercancel', endPointer);
    });
  }

  /* ==================== 天降算式接接樂（目標數字＋多元 2~3 運算元算式） ==================== */
  function makeExprForValue(val, level) {
    // 依年級產生「結果 = val」的多元算式（最多 3 個運算元）
    const choices = [];

    if (level === 'k') {
      // 大班（20 以內加減，2 個運算元）
      if (val >= 2) {
        const a = rand(1, val - 1);
        choices.push(`${a} + ${val - a}`);
      }
      if (val <= 18) {
        const b = rand(1, 20 - val);
        choices.push(`${val + b} − ${b}`);
      }
      return choices.length ? choices[rand(0, choices.length - 1)] : `${val} + 0`;
    }

    if (level === 'g12') {
      // 國小 1～2 年級：加減、2~5 乘法、簡單 3 運算元加減
      if (val >= 4) {
        const a = rand(2, val - 2);
        choices.push(`${a} + ${val - a}`);
      }
      const subB = rand(2, Math.min(25, Math.max(3, 60 - val)));
      choices.push(`${val + subB} − ${subB}`);

      // 基礎 2~5 乘法
      const mults = [];
      for (let f = 2; f <= 5; f++) {
        if (val % f === 0 && val / f >= 2 && val / f <= 9) mults.push(`${f} × ${val / f}`);
      }
      if (mults.length) {
        const m = mults[rand(0, mults.length - 1)];
        choices.push(m, m);
      }

      // 3 運算元加減（例如 10 + 6 + 4 或 15 + 8 − 3）
      if (val >= 6) {
        const a = rand(2, Math.max(2, Math.floor(val / 2)));
        const b = rand(1, Math.max(1, val - a - 1));
        const c = val - a - b;
        if (c >= 1) choices.push(`${a} + ${b} + ${c}`);
      }
      const addA = rand(3, Math.max(4, val));
      const addB = rand(2, 15);
      const subC = addA + addB - val;
      if (subC >= 1 && subC <= 20) choices.push(`${addA} + ${addB} − ${subC}`);

      return choices[rand(0, choices.length - 1)];
    }

    // 國小三年級（g3）：加減、九九乘法、整除、以及 3 運算元混合（如 3×6+2、4×6−4）
    if (val >= 4) {
      const a = rand(2, val - 2);
      choices.push(`${a} + ${val - a}`);
    }
    const subB = rand(3, 28);
    choices.push(`${val + subB} − ${subB}`);

    // 九九乘法
    const mults = [];
    for (let f = 2; f <= 9; f++) {
      if (val % f === 0 && val / f >= 2 && val / f <= 9) mults.push(`${f} × ${val / f}`);
    }
    if (mults.length) {
      const m = mults[rand(0, mults.length - 1)];
      choices.push(m, m);
    }

    // 整除（如 60 ÷ 3）
    if (val >= 2 && val <= 20) {
      const divB = rand(2, 6);
      choices.push(`${val * divB} ÷ ${divB}`);
    }

    // 3 運算元：a × b + c（例如 3 × 6 + 2 = 20）
    const mixPlus = [];
    for (let a = 2; a <= 9; a++) {
      for (let b = 2; b <= 9; b++) {
        const c = val - a * b;
        if (c >= 1 && c <= 12) mixPlus.push(`${a}×${b}+${c}`);
      }
    }
    if (mixPlus.length) {
      const mp = mixPlus[rand(0, mixPlus.length - 1)];
      choices.push(mp, mp);
    }

    // 3 運算元：a × b − c（例如 4 × 6 − 4 = 20）
    const mixMinus = [];
    for (let a = 2; a <= 9; a++) {
      for (let b = 2; b <= 9; b++) {
        const c = a * b - val;
        if (c >= 1 && c <= 12) mixMinus.push(`${a}×${b}−${c}`);
      }
    }
    if (mixMinus.length) {
      const mm = mixMinus[rand(0, mixMinus.length - 1)];
      choices.push(mm, mm);
    }

    return choices[rand(0, choices.length - 1)];
  }

  function startCatchMath() {
    const level = App.state.level;
    const W = 600, H = 400;
    const GROUND_Y = H - 36;
    const BLOCK_COLORS = ['#ffe066', '#72efdd', '#ff9f68', '#cfbaf0', '#a7f3d0', '#fda4af'];
    const MIN_SPD = level === 'k' ? 54 : (level === 'g12' ? 70 : 86);
    const MAX_SPD = level === 'k' ? 76 : (level === 'g12' ? 96 : 116);
    const SPAWN_INTERVAL = level === 'k' ? 1.55 : (level === 'g12' ? 1.38 : 1.22);

    const battle = App.createBattle();
    const monster = battle.monster();
    let correct = 0, mistakes = 0, ended = false, paused = false;
    let target = 10, lastTarget = 0;
    let drops = [];  // { x, y, w, h, vy, text, val, color }
    let pops = [];   // { x, y, text, color, alpha }
    let spawnAcc = 0, missCorrectStreak = 0;
    let rafId = null, lastTime = 0, endTimer = null;

    // 玩家人偶位置與控制狀態
    const player = { x: W / 2, y: GROUND_Y - 34, w: 68, h: 56, vx: 0 };
    const keys = { left: false, right: false };
    let pointerActive = false;

    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $pauseBtn = el('button', {
      class: 'pill-btn',
      onclick: () => {
        if (ended) return;
        paused = !paused;
        $pauseBtn.textContent = paused ? '▶️ 繼續' : '⏸️ 暫停';
      }
    }, '⏸️ 暫停');

    const $targetNum = el('span', { class: 'catch-target-num' }, '10');
    const $targetBar = el('div', { class: 'catch-target-bar' },
      el('span', { class: 'catch-target-label' }, '🎯 接住答案等於'),
      $targetNum,
      el('span', { class: 'catch-target-label' }, '的算式！')
    );

    const canvas = el('canvas', { class: 'catch-canvas', width: W, height: H });
    const ctx = canvas.getContext('2d');
    const $stage = el('div', { class: 'catch-stage' }, canvas);

    function makeLRBtn(label, side) {
      const b = el('button', { class: 'catch-lr-btn' }, label);
      const down = (e) => { e.preventDefault(); keys[side] = true; b.classList.add('pressed'); };
      const up = () => { keys[side] = false; b.classList.remove('pressed'); };
      b.addEventListener('pointerdown', down);
      b.addEventListener('pointerup', up);
      b.addEventListener('pointerleave', up);
      b.addEventListener('pointercancel', up);
      return b;
    }
    const $controls = el('div', { class: 'catch-controls' },
      makeLRBtn('⬅️ 往左', 'left'),
      makeLRBtn('往右 ➡️', 'right')
    );

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $score.textContent = `🌠 接中 ${correct} / ${battle.bossMaxHp()} 題`;
    }

    function pickTarget() {
      const minT = level === 'k' ? 4 : (level === 'g12' ? 8 : 12);
      const maxT = level === 'k' ? 20 : (level === 'g12' ? 45 : 64);
      do { target = rand(minT, maxT); } while (target === lastTarget);
      lastTarget = target;
      $targetNum.textContent = String(target);
      drops = [];
      spawnAcc = 0.85; // 馬上掉第一顆
      missCorrectStreak = 0;
    }

    function spawnDrop() {
      if (drops.length >= 5) return;
      // 保證不要太久沒出正確算式：若連續 2 顆都不是正解，第 3 顆必出正解
      const wantCorrect = missCorrectStreak >= 2 || Math.random() < 0.42;
      let val = target;
      if (!wantCorrect) {
        const deltas = level === 'k' ? [-4, -3, -2, -1, 1, 2, 3, 4] : [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
        const valid = deltas.map(d => target + d).filter(v => v >= 1 && (level !== 'k' || v <= 20));
        val = valid.length ? valid[rand(0, valid.length - 1)] : target + 1;
        missCorrectStreak++;
      } else {
        missCorrectStreak = 0;
      }

      const text = makeExprForValue(val, level);
      const bw = Math.max(94, text.length * 14 + 28);
      const bh = 44;
      // 找一個不跟上方現有方塊重疊的 X 位置
      let bx = rand(Math.ceil(bw / 2) + 12, W - Math.ceil(bw / 2) - 12);
      for (let t = 0; t < 15; t++) {
        const cand = rand(Math.ceil(bw / 2) + 12, W - Math.ceil(bw / 2) - 12);
        const clash = drops.some(d => d.y < 110 && Math.abs(d.x - cand) < (d.w + bw) / 2 + 12);
        if (!clash) { bx = cand; break; }
      }
      drops.push({
        x: bx, y: -30, w: bw, h: bh,
        vy: MIN_SPD + Math.random() * (MAX_SPD - MIN_SPD),
        phase: Math.random() * Math.PI * 2,
        text, val,
        color: BLOCK_COLORS[rand(0, BLOCK_COLORS.length - 1)]
      });
    }

    function roundRect(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }

    function drawScene() {
      // 藍天草地 ROBLOX 場景
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, '#38bdf8');
      sky.addColorStop(1, '#bae6fd');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, GROUND_Y);

      // 可愛方塊白雲
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect(60, 42, 74, 22); ctx.fillRect(78, 30, 38, 16);
      ctx.fillRect(390, 64, 88, 24); ctx.fillRect(412, 50, 44, 18);

      // 草地底邊
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(0, GROUND_Y, W, 5);

      // 天降糖果算式（兩側扭結糖果紙＋條紋糖身＋高對比數字牌）
      const tSec = performance.now() / 1000;
      drops.forEach(d => {
        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.rotate(Math.sin(tSec * 2.6 + (d.phase || 0)) * 0.06);

        const hw = d.w / 2, hh = d.h / 2;

        // 左側扭結糖果紙尾
        ctx.beginPath();
        ctx.moveTo(-hw + 2, 0);
        ctx.lineTo(-hw - 17, -14);
        ctx.lineTo(-hw - 13, 0);
        ctx.lineTo(-hw - 17, 14);
        ctx.closePath();
        ctx.fillStyle = d.color;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#1b2230';
        ctx.stroke();

        // 右側扭結糖果紙尾
        ctx.beginPath();
        ctx.moveTo(hw - 2, 0);
        ctx.lineTo(hw + 17, -14);
        ctx.lineTo(hw + 13, 0);
        ctx.lineTo(hw + 17, 14);
        ctx.closePath();
        ctx.fillStyle = d.color;
        ctx.fill();
        ctx.stroke();

        // 飽滿糖果本體
        roundRect(-hw, -hh, d.w, d.h, hh);
        ctx.fillStyle = d.color;
        ctx.fill();

        // 斜向糖果條紋（裁切在糖果內）
        ctx.save();
        roundRect(-hw, -hh, d.w, d.h, hh);
        ctx.clip();
        ctx.fillStyle = 'rgba(255,255,255,0.34)';
        for (let sx = -hw - 20; sx < hw + 20; sx += 22) {
          ctx.beginPath();
          ctx.moveTo(sx, -hh);
          ctx.lineTo(sx + 10, -hh);
          ctx.lineTo(sx - 4, hh);
          ctx.lineTo(sx - 14, hh);
          ctx.closePath();
          ctx.fill();
        }
        // 上方糖衣亮澤反光
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillRect(-hw + 10, -hh + 4, d.w - 20, 6);
        ctx.restore();

        // 糖果外框
        roundRect(-hw, -hh, d.w, d.h, hh);
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = '#1b2230';
        ctx.stroke();

        // 兩側打結小圓點
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(-hw + 1, 0, 4, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 2; ctx.stroke();
        ctx.beginPath(); ctx.arc(hw - 1, 0, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // 中央白色圓角算式標籤（超清楚易讀！）
        roundRect(-hw + 10, -hh + 7, d.w - 20, d.h - 14, 12);
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.fill();

        ctx.fillStyle = '#1b2230';
        ctx.font = '900 21px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(d.text, 0, 1);

        ctx.restore();
      });

      // 畫 ROBLOX 接算式小騎士（頭頂金色接物盤）
      const cx = player.x, cy = player.y;
      // 金色接物盤
      roundRect(cx - 42, cy - 30, 84, 14, 6);
      ctx.fillStyle = '#ffe066';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#1b2230';
      ctx.stroke();

      // 黃色方塊頭
      roundRect(cx - 17, cy - 16, 34, 24, 5);
      ctx.fillStyle = '#f5cd30';
      ctx.fill();
      ctx.stroke();
      // 眼睛與微笑
      ctx.fillStyle = '#1b2230';
      ctx.beginPath(); ctx.arc(cx - 6, cy - 6, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 6, cy - 6, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx, cy - 2, 5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.lineWidth = 2; ctx.stroke();

      // 藍色方塊身體與舉起雙手
      roundRect(cx - 20, cy + 8, 40, 22, 4);
      ctx.fillStyle = '#0074bd';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.stroke();
      // 舉高托盤的雙手
      roundRect(cx - 32, cy - 16, 11, 28, 4);
      ctx.fillStyle = '#f5cd30'; ctx.fill(); ctx.stroke();
      roundRect(cx + 21, cy - 16, 11, 28, 4);
      ctx.fillStyle = '#f5cd30'; ctx.fill(); ctx.stroke();

      // 綠色雙腳
      roundRect(cx - 17, cy + 30, 14, 14, 3);
      ctx.fillStyle = '#00b06f'; ctx.fill(); ctx.stroke();
      roundRect(cx + 3, cy + 30, 14, 14, 3);
      ctx.fillStyle = '#00b06f'; ctx.fill(); ctx.stroke();

      // 浮動回饋文字
      pops.forEach(p => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.font = '900 25px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#1b2230';
        ctx.strokeText(p.text, Math.max(70, Math.min(W - 70, p.x)), p.y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, Math.max(70, Math.min(W - 70, p.x)), p.y);
        ctx.restore();
      });

      if (paused) {
        ctx.fillStyle = 'rgba(17, 19, 21, 0.55)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#ffe066';
        ctx.font = '900 34px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⏸️ 暫停中', W / 2, H / 2);
      }
    }

    function loop(now) {
      const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
      lastTime = now;

      if (!ended && !paused) {
        // 鍵盤／左右按鈕移動
        const moveSpd = 380;
        if (keys.left) player.x -= moveSpd * dt;
        if (keys.right) player.x += moveSpd * dt;
        player.x = Math.max(46, Math.min(W - 46, player.x));

        // 定時生成算式
        spawnAcc += dt;
        if (spawnAcc >= SPAWN_INTERVAL) {
          spawnAcc = 0;
          spawnDrop();
        }

        // 更新掉落與接取碰撞
        const catchTop = player.y - 34;
        const catchBot = player.y + 24;
        for (let i = drops.length - 1; i >= 0; i--) {
          const d = drops[i];
          d.y += d.vy * dt;

          // 沒接到直接掉出畫面 → 不扣分，繼續出算式
          if (d.y - d.h / 2 > H + 10) {
            drops.splice(i, 1);
            continue;
          }

          // 判斷是否被接物盤接住
          const hitX = Math.abs(d.x - player.x) < (d.w / 2 + 38);
          const hitY = (d.y + d.h / 2 >= catchTop) && (d.y - d.h / 2 <= catchBot);
          if (hitX && hitY) {
            drops.splice(i, 1);
            if (d.val === target) {
              correct++;
              pops.push({ x: player.x, y: player.y - 46, text: `⚔️ 答對！${d.text}=${d.val}`, color: '#ffe066', alpha: 1 });
              battle.hitBoss();
              App.confetti(22);
              updateHud();
              if (battle.isBossDead()) {
                ended = true;
                drops = [];
                endTimer = setTimeout(finish, 850);
                break;
              }
              pickTarget();
              break;
            } else {
              mistakes++;
              pops.push({ x: player.x, y: player.y - 46, text: `🔥 錯了！${d.text}=${d.val}`, color: '#ff6b6b', alpha: 1 });
              battle.hitHero();
              updateHud();
              if (battle.isHeroDead()) {
                ended = true;
                drops = [];
                endTimer = setTimeout(finish, 850);
                break;
              }
            }
          }
        }
      }

      pops.forEach(p => { p.y -= 42 * dt; p.alpha -= dt * 1.15; });
      pops = pops.filter(p => p.alpha > 0);

      drawScene();
      rafId = requestAnimationFrame(loop);
    }

    function movePlayerToClientX(clientX) {
      if (ended || paused) return;
      const rect = canvas.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * W;
      player.x = Math.max(46, Math.min(W - 46, x));
    }

    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      pointerActive = true;
      movePlayerToClientX(e.clientX);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!pointerActive && e.pointerType !== 'mouse') return;
      if (pointerActive) e.preventDefault();
      movePlayerToClientX(e.clientX);
    });
    const endPtr = () => { pointerActive = false; };
    window.addEventListener('pointerup', endPtr);
    window.addEventListener('pointercancel', endPtr);

    function onKeyDown(e) {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); keys.left = true; }
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); keys.right = true; }
    }
    function onKeyUp(e) {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
    }
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    function finish() {
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `被 LV.${monster.tier} ${monster.zh} 打敗了！` }
        : { emoji: '🏆', title: `接算式達人！打倒 LV.${monster.tier} ${monster.zh}！` };
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `接對 ${correct} / ${battle.bossMaxHp()} 題（接錯 ${mistakes} 次・剩餘 ${battle.heroHp()} ❤️）`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: startCatchMath
      });
    }

    pickTarget();
    updateHud();
    rafId = requestAnimationFrame(loop);

    App.setScreen([
      el('div', { class: 'hud' }, $progress, $score, $pauseBtn),
      battle.el,
      $targetBar,
      $stage,
      $controls,
      el('div', { class: 'ninja-tip' }, '左右滑動畫面、按方向鍵或下方按鈕控制騎士！沒接到不扣血喔！')
    ], { title: `${App.levelTitle()}｜天降算式接接樂` });

    App.onCleanup(() => {
      cancelAnimationFrame(rafId);
      clearTimeout(endTimer);
      window.removeEventListener('pointerup', endPtr);
      window.removeEventListener('pointercancel', endPtr);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    });
  }

  App.games.timed = { start: startTimed };
  App.games.cards = { start: startCards };
  App.games.connect = { start: startConnect };
  App.games.snake = { start: startSnake };
  App.games.wordProblem = { start: startWordProblem };
  App.games.fruitNinja = { start: startFruitNinja };
  App.games.catchMath = { start: startCatchMath };
})();
