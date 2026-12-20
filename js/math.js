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
    const TOTAL = level === 'k' ? 90 : 60;
    let left = TOTAL, correct = 0, answered = 0, locked = false, lastText = '';
    let timerId = null, nextId = null, current = null;

    const $time = el('div', { class: 'chip' }, `⏱️ ${left} 秒`);
    const $score = el('div', { class: 'chip' }, `⚔️ 砍中 0 刀`);
    const $barFill = el('div');
    const $bar = el('div', { class: 'timer-bar' }, $barFill);
    const battle = App.createBattle({ endlessBoss: true });
    const $expr = el('div', { class: 'expr' });
    const $card = el('div', { class: 'question-card' },
      App.speakBtn(() => current && current.speech),
      el('div', { class: 'prompt' }, '答案是多少？'), $expr);
    const $opts = el('div', { class: 'options' });
    const $fb = el('div');

    App.setScreen([el('div', { class: 'hud' }, $time, $score), $bar, battle.el, $card, $opts, $fb],
      { title: `${App.levelTitle()}｜計時算式挑戰` });

    function next() {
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
      if (locked) return;
      locked = true;
      answered++;
      const buttons = [...$opts.children];
      buttons.forEach(b => (b.disabled = true));
      if (v === current.answer) {
        correct++;
        btn.classList.add('correct');
        battle.hitBoss();
        $score.textContent = `⚔️ 砍中 ${correct} 刀`;
        nextId = setTimeout(next, 600);
      } else {
        btn.classList.add('wrong');
        buttons.find(b => b.textContent === String(current.answer)).classList.add('correct');
        battle.hitHero();
        $fb.appendChild(el('div', { class: 'feedback bad' },
          `🔥 被龍咬一口！正確答案：${current.text} = ${current.answer}`));
        nextId = setTimeout(() => (battle.isHeroDead() ? finish() : next()), 1400);
      }
    }

    function tick() {
      left--;
      $time.textContent = `⏱️ ${left} 秒`;
      $barFill.style.width = (left / TOTAL) * 100 + '%';
      $bar.classList.toggle('low', left <= 10);
      if (left <= 0) finish();
    }

    function finish() {
      stop();
      const lost = battle.isHeroDead();
      const target = level === 'k' ? 15 : 20;
      const m = battle.monster();
      const c = lost ? { emoji: '💀', title: `被 LV.${m.tier} ${m.zh} 打敗了！` } :
        App.cheer(Math.min(1, correct / target) * (answered ? correct / answered : 0) ** 0.5);
      App.showResult({
        emoji: c.emoji, title: lost ? c.title : '時間到！' + c.title,
        score: `砍中 ${correct} 刀・打倒 ${battle.slainCount()} 隻怪獸`,
        won: !lost && battle.slainCount() > 0, tier: m.tier, monsterName: m.zh, perfect: battle.isPerfect(),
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
    const PAIRS = level === 'k' ? 6 : 8;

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
    const $board = el('div', { class: 'board ' + (level === 'k' ? 'cols-3' : 'cols-4') });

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

  App.games.timed = { start: startTimed };
  App.games.cards = { start: startCards };
  App.games.connect = { start: startConnect };
})();
