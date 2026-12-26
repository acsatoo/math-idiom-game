/* 數學：計時算式挑戰、數字配對翻牌 */
(function () {
  const { el, rand, shuffle } = App;

  const OP_WORD = { '+': '加', '−': '減', '×': '乘以', '÷': '除以' };

  // 算式文字 → 朗讀文字（只念題面算式，不念答案）
  function eqSpeech(text) {
    return String(text || '')
      .replace(/\+/g, ' 加 ').replace(/[−-]/g, ' 減 ')
      .replace(/×/g, ' 乘以 ').replace(/÷/g, ' 除以 ')
      .replace(/[＝=]\s*[？?]?/g, '，等於多少？')
      .replace(/[？?]/g, '多少');
  }

  // Ollie（level k）指示朗讀鈕：其他程度不顯示；.speak-btn 預設 absolute，
  // 這裡用 inline 改回 static 才能放進 HUD／提示列跟著排版。
  function ollieSpeakBtn(level, getText, lang) {
    if (level !== 'k' || !App.speakBtn) return null;
    const btn = App.speakBtn(getText, lang);
    if (!btn) return null;
    btn.setAttribute('aria-label', lang === 'en' ? 'Listen to the instructions' : '朗讀指示');
    btn.setAttribute('title', lang === 'en' ? 'Hear what to do' : '聽一聽要怎麼做');
    btn.style.cssText = 'position:static;flex:none;width:44px;height:44px;'
      + 'display:inline-flex;align-items:center;justify-content:center;vertical-align:middle';
    return btn;
  }

  // 同屏版面：壓縮 HUD 與戰鬥列高度（inline style，不動共用 CSS），
  // 讓深溝石頭／直式鍵盤不用捲動就看得到。只縮尺寸，不藏 HP／道具。
  function compactHudBattle($hud, battleEl) {
    if ($hud) {
      $hud.style.marginBottom = '6px';
      $hud.querySelectorAll('.chip').forEach(c => {
        c.style.padding = '4px 10px';
        c.style.fontSize = '0.95rem';
      });
    }
    if (!battleEl) return;
    battleEl.style.marginBottom = '6px';
    battleEl.style.padding = '6px 10px 6px';
    const field = battleEl.querySelector('.battle-field');
    if (field) { field.style.height = '62px'; field.style.padding = '0 10px 2px'; }
    battleEl.querySelectorAll('.fighter').forEach(f => {
      f.style.width = '56px'; f.style.height = '56px';
    });
    const gp = battleEl.querySelector('.gp-wheel-box');
    if (gp) { gp.style.transform = 'scale(0.72)'; gp.style.marginBottom = '-8px'; }
    const items = battleEl.querySelector('.battle-items-bar');
    if (items) { items.style.marginTop = '2px'; items.style.paddingTop = '2px'; }
  }

  // 連續同運算符號出題器：每種運算連續出現 4～5 題再切換下一種，不再加減乘除亂跳！
  const opStreakState = {};
  function nextStreakOp(level) {
    const cycle = level === 'k'
      ? ['+', '−']
      : (level === 'g12' ? ['+', '−', '×'] : ['+', '−', '×', '÷']);
    if (!opStreakState[level]) {
      opStreakState[level] = { idx: rand(0, cycle.length - 1), left: 0 };
    }
    const st = opStreakState[level];
    if (st.left <= 0) {
      st.idx = (st.idx + 1) % cycle.length;
      st.left = rand(4, 5);
    }
    st.left--;
    return cycle[st.idx];
  }

  // 產生一題算式 { text, answer, speech }
  function makeProblem(level) {
    let a, b, op = nextStreakOp(level), ans;
    if (level === 'k') {
      if (op === '+') {
        a = rand(1, 15); b = rand(1, 20 - a); ans = a + b;
      } else {
        a = rand(2, 20); b = rand(1, a); ans = a - b;
      }
    } else if (level === 'g12') {
      if (op === '+') {
        a = rand(5, 55); b = rand(3, Math.min(30, 99 - a)); ans = a + b;
      } else if (op === '−') {
        a = rand(12, 85); b = rand(3, Math.min(35, a - 1)); ans = a - b;
      } else {
        a = rand(2, 5); b = rand(1, 9); ans = a * b;
      }
    } else {
      if (op === '×') { a = rand(2, 9); b = rand(2, 9); ans = a * b; }
      else if (op === '+') { a = rand(10, 75); b = rand(10, Math.min(45, 99 - a)); ans = a + b; }
      else if (op === '−') { a = rand(25, 99); b = rand(10, Math.min(50, a - 1)); ans = a - b; }
      else { b = rand(2, 9); ans = rand(2, 9); a = b * ans; }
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
    const partnerTime = battle.partner ? ((battle.partner() && battle.partner().timeBonus) || 0) : 0;
    const TOTAL = baseTime + (m.tier - 1) * 5 + partnerTime;
    let left = TOTAL, correct = 0, answered = 0, locked = false, ended = false, lastText = '';
    let timerId = null, nextId = null, current = null;

    const $time = el('div', { class: 'chip' }, `⏱️ ${left} 秒`);
    const $score = el('div', { class: 'chip' }, `⚔️ 砍中 0 / ${battle.bossMaxHp()} 刀`);
    const $barFill = el('div');
    const $rocket = el('span', { class: 'timed-rocket', html: window.svg3dImg ? window.svg3dImg('timed-rocket', 'timed-rocket-img') : '🚀' });
    const $bar = el('div', { class: 'timer-bar timed-bar' }, $barFill, $rocket);
    const $expr = el('div', { class: 'expr' });
    const $card = el('div', { class: 'question-card' },
      App.speakBtn(() => current && current.speech),
      el('div', { class: 'prompt timed-prompt', html: (window.svg3dImg ? window.svg3dImg('timed-hourglass', 'timed-hourglass-img') : '') + `<span>限時 ${TOTAL} 秒打倒 LV.${m.tier} ${m.zh}！${partnerTime > 0 ? `（⏱️ 夥伴 +${partnerTime} 秒）` : ''}</span>` }), $expr);
    const $opts = el('div', { class: 'options' });
    const $fb = el('div');

    App.setScreen([el('div', { class: 'hud' }, $time, $score), $bar, battle.el, $card, $opts, $fb],
      { title: `${App.levelTitle()}｜計時算式挑戰` });

    if (battle.setHourglassFn) {
      battle.setHourglassFn((sec) => {
        left += sec;
        $time.textContent = `⏱️ ${left} 秒`;
        $barFill.style.width = Math.min(100, (left / TOTAL) * 100) + '%'; $rocket.style.left = Math.min(96, (left / TOTAL) * 100) + '%';
        $bar.classList.toggle('low', left <= 10);
      });
    }
    if (battle.setOptionHintFn) {
      battle.setOptionHintFn(() => {
        const wrongs = [...$opts.children].filter(b => !b.disabled && current && b.textContent !== String(current.answer));
        if (wrongs.length === 0) return false;
        const pick = wrongs[Math.floor(Math.random() * wrongs.length)];
        pick.disabled = true;
        pick.style.opacity = '0.28';
        pick.style.textDecoration = 'line-through';
        return true;
      });
    }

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
      $barFill.style.width = (left / TOTAL) * 100 + '%'; $rocket.style.left = Math.max(0, Math.min(96, (left / TOTAL) * 100)) + '%';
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
          el('div', { class: 'face front', html: window.svg3dImg ? window.svg3dImg('card-back', 'card-back-img') : '❓' }),
          el('div', { class: 'face back' + (c.kind === 'ans' ? ' ans' : '') }, c.label)));
      btn.addEventListener('click', () => flip(btn, c));
      $board.appendChild(btn);
    });

    App.setScreen([
      el('div', { class: 'hud' }, $flips,
        ollieSpeakBtn(level, () => '翻開兩張牌，找出算式和它的答案，配成一對！'),
        $pairs), battle.el, $board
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
      el('div', { class: 'hud' }, $roundChip,
        ollieSpeakBtn(level, () => '把左邊的算式，連到右邊正確的答案！先點算式，再點答案，也可以拖過去喔！'),
        $scoreChip),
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
      const $arena = el('div', { class: 'connect-arena', html: window.svg3dImg ? window.svg3dImg('connect-orb', 'connect-orb-img') : '' }, svg, $leftCol, $rightCol);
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
          const glow = document.createElementNS(svgNS, 'path');
          glow.setAttribute('d', curveD(anchorPoint(leftBtn, 'L'), anchorPoint(rightBtn, 'R')));
          glow.setAttribute('stroke', color);
          glow.setAttribute('stroke-width', '18');
          glow.setAttribute('stroke-linecap', 'round');
          glow.setAttribute('fill', 'none');
          glow.setAttribute('opacity', '0.35');
          svg.appendChild(glow);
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
    // 3D 素材（與 BLOCK_COLORS 同序：黃/青/橘/紫）；預載觸發 chunk lazy 載入，未載入前用原手繪保底
    const FOOD_KEYS = ['snake-food-yellow', 'snake-food-teal', 'snake-food-orange', 'snake-food-purple'];
    if (window.svg3dImage) ['snake-bg', 'snake-head', 'snake-body', 'snake-tail', ...FOOD_KEYS].forEach(k => window.svg3dImage(k));

    const battle = App.createBattle();
    const monster = battle.monster();
    let correct = 0, mistakes = 0, paused = false, ended = false;
    let current = null, lastText = '';
    let foods = []; // [{ x, y, val, color }]
    let popFx = null; // { x, y, text, color, until }
    let rafId = null, endTimer = null;
    let lastFrameTime = performance.now();
    let stepAccum = 0;

    // 平滑無格線蛇（吃對會變長，60fps 補間移動）
    let snake = [
      { x: 5, y: 5 },
      { x: 4, y: 5 },
      { x: 3, y: 5 },
      { x: 2, y: 5 }
    ];
    let prevSnake = snake.map(s => ({ x: s.x, y: s.y }));
    let dir = { x: 1, y: 0 };
    // 方向佇列（v277 跟手修復）：一步之內快速連轉（右→上→左）不再被吃掉，
    // 每步依序消化一個；合法性以佇列最後一個方向為準，不是目前方向
    const dirQueue = [];

    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $pauseBtn = el('button', {
      class: 'pill-btn',
      onclick: () => {
        if (ended) return;
        paused = !paused;
        $pauseBtn.textContent = paused ? '▶️ 繼續' : '⏸️ 暫停';
        lastFrameTime = performance.now();
        draw(Math.min(1, stepAccum / STEP_MS));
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
      const last = dirQueue.length ? dirQueue[dirQueue.length - 1] : dir;
      if (dx === last.x && dy === last.y) return; // 同方向重複輸入（長按連發）忽略
      // 禁止 180 度反轉撞回自己（對佇列最後方向判斷，連轉才合法）
      if (dx === -last.x && dy === -last.y) return;
      if (dirQueue.length < 3) dirQueue.push({ x: dx, y: dy });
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
          foods.push({ x: fx, y: fy, val, color: BLOCK_COLORS[idx % BLOCK_COLORS.length], key: FOOD_KEYS[idx % FOOD_KEYS.length] });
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

    function interpSeg(prev, curr, t) {
      if (!prev) return { x: curr.x, y: curr.y };
      const dx = curr.x - prev.x;
      const dy = curr.y - prev.y;
      // 穿牆換邊時直接跳到新邊，避免畫線橫跨整個畫布
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) return { x: curr.x, y: curr.y };
      return { x: prev.x + dx * t, y: prev.y + dy * t };
    }

    function strokeSnakeSubpaths(pts) {
      if (pts.length === 0) return;
      ctx.beginPath();
      ctx.moveTo(pts[0].x * CELL + CELL / 2, pts[0].y * CELL + CELL / 2);
      for (let i = 1; i < pts.length; i++) {
        const p0 = pts[i - 1], p1 = pts[i];
        // 若相鄰節點跨越邊界就另起一段路徑
        if (Math.abs(p1.x - p0.x) > 1.2 || Math.abs(p1.y - p0.y) > 1.2) {
          ctx.moveTo(p1.x * CELL + CELL / 2, p1.y * CELL + CELL / 2);
        } else {
          ctx.lineTo(p1.x * CELL + CELL / 2, p1.y * CELL + CELL / 2);
        }
      }
      ctx.stroke();
    }

    function draw(alpha = 1) {
      // 3D 草地背景鋪滿 572x484（未載入時純色平滑草地保底）
      const bgImg = window.svg3dImage && window.svg3dImage('snake-bg');
      if (bgImg) {
        ctx.drawImage(bgImg, 0, 0, COLS * CELL, ROWS * CELL);
        ctx.fillStyle = 'rgba(8, 48, 28, 0.07)';
        ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);
      } else {
        ctx.fillStyle = '#2a4d3c';
        ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);
      }

      // 畫 4 個答案方塊（3D 空白方塊＋數字疊加；未載入時原手繪方塊）
      foods.forEach(f => {
        const cx = f.x * CELL + CELL / 2, cy = f.y * CELL + CELL / 2;
        const foodImg = window.svg3dImage && window.svg3dImage(f.key);
        if (foodImg) {
          const sz = CELL + 4;
          ctx.save();
          ctx.shadowColor = 'rgba(0,0,0,0.35)';
          ctx.shadowBlur = 6;
          ctx.shadowOffsetY = 3;
          ctx.drawImage(foodImg, cx - sz / 2, cy - sz / 2, sz, sz);
          ctx.restore();
        } else {
          const px = f.x * CELL + 3, py = f.y * CELL + 3, sz = CELL - 6;
          roundRect(px, py, sz, sz, 10);
          ctx.fillStyle = f.color;
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#1b2230';
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.32)';
          ctx.fillRect(px + 5, py + 3, sz - 10, 5);
        }
        ctx.font = '900 21px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.strokeText(String(f.val), cx, cy + 1);
        ctx.fillStyle = '#1b2230';
        ctx.fillText(String(f.val), cx, cy + 1);
      });

      // 計算 60fps 平滑補間後的連續蛇身座標
      const pts = snake.map((seg, i) => interpSeg(prevSnake[i], seg, alpha));
      const headImg = window.svg3dImage && window.svg3dImage('snake-head');
      const bodyImg = window.svg3dImage && window.svg3dImage('snake-body');
      const tailImg = window.svg3dImage && window.svg3dImage('snake-tail');

      if (headImg && bodyImg && tailImg && pts.length > 1) {
        // 3D 蛇：沿 pts 由尾到頭逐節旋轉貼圖（body 水平膠囊、tail 尖朝右、head 俯視面朝右）
        const segAngle = (from, to) => {
          const dx = to.x - from.x, dy = to.y - from.y;
          if (Math.abs(dx) > 1.2 || Math.abs(dy) > 1.2) return null; // 穿牆跳邊，方向改用目前行進方向
          return Math.atan2(dy, dx);
        };
        for (let i = pts.length - 1; i >= 1; i--) {
          const cx = pts[i].x * CELL + CELL / 2, cy = pts[i].y * CELL + CELL / 2;
          ctx.save();
          ctx.translate(cx, cy);
          if (i === pts.length - 1) {
            // 尾巴尖端朝遠離蛇身的方向（由倒數第二節指向尾節）
            const a = segAngle(pts[i - 1], pts[i]);
            ctx.rotate(a === null ? Math.atan2(-dir.y, -dir.x) : a);
            ctx.drawImage(tailImg, -18, -15, 52, 30);
          } else {
            const a = segAngle(pts[i], pts[i - 1]);
            ctx.rotate(a === null ? Math.atan2(dir.y, dir.x) : a);
            // 靠近尾巴的節段逐漸變細
            const thick = Math.max(23, 32 - Math.max(0, i - (pts.length - 5)) * 2.5);
            ctx.drawImage(bodyImg, -28, -thick / 2, 56, thick);
          }
          ctx.restore();
        }
        // 蛇頭依 dir 旋轉（圖面朝右）
        const head = pts[0];
        ctx.save();
        ctx.translate(head.x * CELL + CELL / 2 + dir.x * 3, head.y * CELL + CELL / 2 + dir.y * 3);
        ctx.rotate(Math.atan2(dir.y, dir.x));
        ctx.shadowColor = 'rgba(0,0,0,0.35)';
        ctx.shadowBlur = 7;
        ctx.shadowOffsetY = 3;
        ctx.drawImage(headImg, -26, -22, 52, 44);
        ctx.restore();
      } else {
        // 原手繪蛇身保底（3D 素材載入前）
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#1b2230';
        ctx.lineWidth = 34;
        strokeSnakeSubpaths(pts);
        ctx.strokeStyle = '#00c478';
        ctx.lineWidth = 28;
        strokeSnakeSubpaths(pts);
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 8;
        strokeSnakeSubpaths(pts);
        ctx.restore();

        if (pts.length > 0) {
          const head = pts[0];
          const cx = head.x * CELL + CELL / 2;
          const cy = head.y * CELL + CELL / 2;
          const tongueLen = 14 + Math.sin(performance.now() / 160) * 3;
          ctx.strokeStyle = '#ff5a5f';
          ctx.lineWidth = 3;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(cx + dir.x * 16, cy + dir.y * 16);
          ctx.lineTo(cx + dir.x * (16 + tongueLen * 0.55), cy + dir.y * (16 + tongueLen * 0.55));
          ctx.stroke();

          ctx.fillStyle = '#00e68a';
          ctx.strokeStyle = '#1b2230';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(cx, cy, 18.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          const e1x = cx + dir.x * 6 - dir.y * 8;
          const e1y = cy + dir.y * 6 + dir.x * 8;
          const e2x = cx + dir.x * 6 + dir.y * 8;
          const e2y = cy + dir.y * 6 - dir.x * 8;
          [[e1x, e1y], [e2x, e2y]].forEach(([ex, ey]) => {
            ctx.fillStyle = '#fff';
            ctx.beginPath(); ctx.arc(ex, ey, 5.5, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#1b2230'; ctx.lineWidth = 2; ctx.stroke();
            ctx.fillStyle = '#1b2230';
            ctx.beginPath(); ctx.arc(ex + dir.x * 2, ey + dir.y * 2, 2.6, 0, Math.PI * 2); ctx.fill();
          });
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
      // 記錄移動前的位置供 60fps 平滑補間
      prevSnake = snake.map(s => ({ x: s.x, y: s.y }));
      if (dirQueue.length) dir = dirQueue.shift();
      // 穿牆環繞（不會撞牆死掉）
      const nx = (snake[0].x + dir.x + COLS) % COLS;
      const ny = (snake[0].y + dir.y + ROWS) % ROWS;

      // 加新頭、暫存尾巴（吃對時補回尾巴讓蛇變長！）
      snake.unshift({ x: nx, y: ny });
      const tail = snake.pop();

      const hitIdx = foods.findIndex(f => f.x === nx && f.y === ny);
      if (hitIdx !== -1) {
        const eaten = foods[hitIdx];
        if (eaten.val === current.answer) {
          correct++;
          snake.push(tail);
          prevSnake.push({ x: tail.x, y: tail.y });
          popFx = { x: nx, y: ny, text: '⚔️ 答對！+1', color: '#ffe066', until: Date.now() + 650 };
          battle.hitBoss();
          App.confetti(20);
          updateHud();
          if (battle.isBossDead()) {
            ended = true;
            draw(1);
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
            draw(1);
            endTimer = setTimeout(finish, 800);
            return;
          }
        }
      }
    }

    function loop(now) {
      if (ended) return;
      const dt = Math.min(100, Math.max(0, now - lastFrameTime));
      lastFrameTime = now;
      if (!paused) {
        stepAccum += dt;
        while (stepAccum >= STEP_MS && !ended) {
          stepAccum -= STEP_MS;
          step();
        }
      }
      if (!ended) {
        draw(Math.min(1, stepAccum / STEP_MS));
        rafId = requestAnimationFrame(loop);
      }
    }

    function onKeyDown(e) {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); setDir(0, -1); }
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); setDir(0, 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); setDir(-1, 0); }
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); setDir(1, 0); }
    }

    // 棋盤滑動控制（v277）：滑動途中就觸發轉向，不必放開手指；
    // 觸發後錨點重置到目前位置，不放手也能連續轉彎（配合方向佇列）
    let swipeAnchor = null;
    function swipeTo(e, threshold) {
      if (!swipeAnchor) return;
      const dx = e.clientX - swipeAnchor.x;
      const dy = e.clientY - swipeAnchor.y;
      if (Math.hypot(dx, dy) < threshold) return;
      if (Math.abs(dx) > Math.abs(dy)) setDir(dx > 0 ? 1 : -1, 0);
      else setDir(0, dy > 0 ? 1 : -1);
      swipeAnchor = { x: e.clientX, y: e.clientY };
    }
    canvas.addEventListener('pointerdown', (e) => {
      swipeAnchor = { x: e.clientX, y: e.clientY };
      try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* 不支援就略過 */ }
    });
    canvas.addEventListener('pointermove', (e) => swipeTo(e, 22));
    canvas.addEventListener('pointerup', (e) => { swipeTo(e, 18); swipeAnchor = null; });
    canvas.addEventListener('pointercancel', () => { swipeAnchor = null; });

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
    lastFrameTime = performance.now();
    rafId = requestAnimationFrame(loop);

    App.setScreen([
      el('div', { class: 'hud' }, $progress, $score, $pauseBtn),
      battle.el,
      $qBar,
      $stage,
      $dpad
    ], { title: `${App.levelTitle()}｜算式貪食蛇` });

    App.onCleanup(() => {
      ended = true;
      cancelAnimationFrame(rafId);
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
      const t = rand(0, 18);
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
        const price = rand(12, 68), pay = price < 50 ? 50 : 100;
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
      } else if (t === 9) {
        const a = rand(25, 65), b = rand(5, 18), c = rand(4, 15);
        const total = Math.max(a, b + c + 5);
        ans = total - b - c; unit = '頁';
        q = `一本繪本共有 ${total} 頁，${kid}昨天看了 ${b} 頁，今天又看了 ${c} 頁，還剩幾頁沒看？`;
        explain = `${total} − ${b} − ${c} = ${ans}`;
      } else if (t === 10) {
        // 排隊：前面＋自己＋後面（別忘了自己也要算進去）
        const front = rand(3, 18), back = rand(2, 15);
        ans = front + 1 + back; unit = '人';
        q = `${kid}排隊買冰淇淋，前面有 ${front} 人，後面有 ${back} 人，這一排總共有幾人？`;
        explain = `${front} + 1（${kid}自己）+ ${back} = ${ans}`;
      } else if (t === 11) {
        const older = rand(9, 15), younger = rand(5, older - 2);
        ans = older - younger; unit = '歲';
        q = `哥哥今年 ${older} 歲，${kid}今年 ${younger} 歲，哥哥比${kid}大幾歲？`;
        explain = `${older} − ${younger} = ${ans}`;
      } else if (t === 12) {
        const per = rand(3, 5), packs = rand(3, 6), eat = rand(2, per * packs - 3);
        ans = per * packs - eat; unit = '顆';
        q = `一包軟糖有 ${per} 顆，${kid}買了 ${packs} 包，吃掉 ${eat} 顆之後，還剩下幾顆？`;
        explain = `${per} × ${packs} − ${eat} = ${ans}`;
      } else if (t === 13) {
        const a = rand(12, 28), b = rand(8, 45 - a);
        ans = 50 - a - b; unit = '元';
        q = `${kid}帶了 50 元去文具店，買橡皮擦花 ${a} 元、買尺花 ${b} 元，還剩下幾元？`;
        explain = `50 − ${a} − ${b} = ${ans}`;
      } else if (t === 14) {
        const tall = rand(125, 155), diff = rand(6, 28);
        ans = tall - diff; unit = '公分';
        q = `姐姐身高 ${tall} 公分，${kid}比姐姐矮 ${diff} 公分，${kid}身高幾公分？`;
        explain = `${tall} − ${diff} = ${ans}`;
      } else if (t === 15) {
        const start = rand(1, 8), hours = rand(2, Math.min(4, 11 - start));
        ans = start + hours; unit = '點';
        q = `${kid}下午 ${start} 點開始做勞作，做了 ${hours} 小時才完成，完成時是下午幾點？`;
        explain = `${start} + ${hours} = ${ans}（下午 ${ans} 點）`;
      } else if (t === 16) {
        const weeks = rand(2, 5);
        ans = 7 * weeks; unit = '天';
        q = `一個星期有 7 天，${weeks} 個星期總共有幾天？`;
        explain = `7 × ${weeks} = ${ans}`;
      } else if (t === 17) {
        const per = rand(4, 5), rows = rand(3, 6), empty = rand(2, per * rows - 6);
        ans = per * rows - empty; unit = '人';
        q = `教室裡排了 ${rows} 排椅子，每排有 ${per} 張，其中 ${empty} 張椅子沒有人坐，教室裡坐了幾人？`;
        explain = `${per} × ${rows} − ${empty} = ${ans}`;
      } else {
        const perDay = rand(2, 4), days = rand(3, 6), extra = rand(3, 15);
        const total = perDay * days + extra;
        ans = extra; unit = '顆';
        q = `媽媽買了 ${total} 顆橘子，${kid}每天吃 ${perDay} 顆，吃了 ${days} 天之後，還剩下幾顆？`;
        explain = `${total} − ${perDay} × ${days} = ${ans}`;
      }
    } else {
      // 國小三年級：九九乘法、整除平分、兩步驟四則混合、找零、倍數、時間、周長
      const t = rand(0, 20);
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
        const pay = cost < 100 ? 100 : (cost < 200 ? 200 : 500);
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
      } else if (t === 11) {
        const p1 = rand(25, 65), p2 = rand(18, 45), cnt = rand(2, 4);
        ans = p1 + p2 * cnt; unit = '元';
        q = `一個漢堡 ${p1} 元，一杯紅茶 ${p2} 元，買 1 個漢堡和 ${cnt} 杯紅茶，總共要付幾元？`;
        explain = `${p1} + ${p2} × ${cnt} = ${ans}`;
      } else if (t === 12) {
        // 有餘數的除法：裝滿幾袋之後還剩幾顆
        const per = rand(4, 9), bags = rand(4, 9), rem = rand(1, per - 1);
        const total = per * bags + rem;
        ans = rem; unit = '顆';
        q = `有 ${total} 顆彈珠，每 ${per} 顆裝成一袋，裝滿整袋之後，還剩下幾顆？`;
        explain = `${total} ÷ ${per} = ${bags} 袋…餘 ${rem} 顆`;
      } else if (t === 13) {
        const w = rand(4, 15), h = rand(3, 12);
        ans = w * h; unit = '平方公分';
        q = `一張長方形色紙長 ${w} 公分、寬 ${h} 公分，它的面積是多少平方公分？`;
        explain = `${w} × ${h} = ${ans}`;
      } else if (t === 14) {
        const liters = rand(1, 4), ml = rand(2, 9) * 100;
        ans = liters * 1000 + ml; unit = '毫升';
        q = `水壺裡有 ${liters} 公升又 ${ml} 毫升的水，全部合起來是幾毫升？（1 公升＝1000 毫升）`;
        explain = `${liters} × 1000 + ${ml} = ${ans}`;
      } else if (t === 15) {
        const per = rand(3, 9), bags = rand(3, 8), used = rand(2, per * bags - 5);
        ans = per * bags - used; unit = '公斤';
        q = `一袋米重 ${per} 公斤，餐廳買了 ${bags} 袋，用掉 ${used} 公斤之後，還剩下幾公斤？`;
        explain = `${per} × ${bags} − ${used} = ${ans}`;
      } else if (t === 16) {
        const weeks = rand(2, 6), days = rand(1, 6);
        ans = weeks * 7 + days; unit = '天';
        q = `暑假作業要寫 ${weeks} 個星期又 ${days} 天，總共是幾天？（一個星期有 7 天）`;
        explain = `${weeks} × 7 + ${days} = ${ans}`;
      } else if (t === 17) {
        // 倍數反推：哥哥的錢是弟弟的幾倍，求弟弟的錢
        const younger = rand(6, 25), times = rand(3, 8);
        const older = younger * times;
        ans = younger; unit = '元';
        q = `哥哥存了 ${older} 元，是弟弟存的錢的 ${times} 倍，請問弟弟存了幾元？`;
        explain = `${older} ÷ ${times} = ${ans}`;
      } else if (t === 18) {
        const p1 = rand(15, 40), c1 = rand(2, 5), p2 = rand(10, 35), c2 = rand(2, 4);
        const cost = p1 * c1 + p2 * c2;
        const pay = cost < 200 ? 200 : 500;
        ans = pay - cost; unit = '元';
        q = `一枝彩色筆 ${p1} 元、一本貼紙簿 ${p2} 元，${kid}買了 ${c1} 枝彩色筆和 ${c2} 本貼紙簿，付 ${pay} 元，應該找回幾元？`;
        explain = `${pay} − (${p1} × ${c1} + ${p2} × ${c2}) = ${ans}`;
      } else if (t === 19) {
        // 植樹：兩端都種，棵數＝間隔數＋1
        const gap = rand(3, 9), intervals = rand(4, 10);
        const len = gap * intervals;
        ans = intervals + 1; unit = '棵';
        q = `一條 ${len} 公尺長的小路，每隔 ${gap} 公尺種一棵樹，路的兩端都要種，總共要種幾棵樹？`;
        explain = `${len} ÷ ${gap} = ${intervals} 個間隔，${intervals} + 1 = ${ans} 棵`;
      } else {
        // 分數初步：一盒平分成幾份，拿其中一份是幾顆
        const parts = pick([2, 3, 4, 6]);
        const each = rand(3, 12);
        const total = parts * each;
        ans = each; unit = '顆';
        q = `一盒巧克力有 ${total} 顆，平分成 ${parts} 份，${kid}拿走其中 1 份（就是 1/${parts} 盒），他拿到幾顆？`;
        explain = `${total} ÷ ${parts} = ${ans}`;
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

      $body.appendChild(el('div', { class: 'text3d-banner', html: window.svg3dImg ? window.svg3dImg('word-bg', 'text3d-bg-img') + window.svg3dImg('word-tablet', 'text3d-prop-img right') : '' }));
      $body.appendChild(el('div', { class: 'question-card word-3d-card' },
        App.speakBtn(() => current.q),
        el('div', { class: 'prompt' }, '仔細讀題目，選出正確答案！'),
        el('div', { class: 'word-problem-q word-stone-q' }, current.q)
      ));

      const $opts = el('div', { class: 'options word-opts' });
      opts.forEach(v => {
        const btn = el('button', { class: 'opt', 'data-lens-wrong': v !== current.answer ? '1' : '0' }, `${v} ${current.unit}`);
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
    const W = 450, H = 800; // v251：9:16 直式畫面
    const GRAVITY = level === 'k' ? 320 : (level === 'g12' ? 380 : 440);
    const FRUIT_STYLES = [
      { key: 'fruit-watermelon', rind: '#2f9e44', flesh: '#ff595e', juice: '#ff595e', leaf: '#51cf66' }, // 西瓜
      { key: 'fruit-orange',     rind: '#f76707', flesh: '#ffa94d', juice: '#ff922b', leaf: '#40c057' }, // 橘子
      { key: 'fruit-apple',      rind: '#e03131', flesh: '#ff8787', juice: '#fa5252', leaf: '#51cf66' }, // 蘋果
      { key: 'fruit-lemon',      rind: '#fab005', flesh: '#ffe066', juice: '#ffd43b', leaf: '#69db7c' }, // 檸檬
      { key: 'fruit-grapes',     rind: '#7950f2', flesh: '#b197fc', juice: '#9775fa', leaf: '#51cf66' }, // 葡萄
      { key: 'fruit-kiwi',       rind: '#5c940d', flesh: '#a9e34b', juice: '#94d82d', leaf: '#82c91e' }  // 奇異果
    ];
    // 3D 素材預載（整顆/半顆/背景/刀光/果汁爆裂）；未載入前用原手繪保底
    if (window.svg3dImage) {
      ['fruit-bg', 'fruit-blade', 'fruit-splash',
        ...FRUIT_STYLES.flatMap(st => [st.key, st.key + '-half'])
      ].forEach(k => window.svg3dImage(k));
    }

    const battle = App.createBattle();
    const monster = battle.monster();
    let correct = 0, mistakes = 0, ended = false, waveLocked = false;
    let current = null, lastText = '';
    let fruits = [];    // { x, y, vx, vy, r, rot, vrot, val, style, sliced, delay }
    let halves = [];    // { x, y, vx, vy, r, rot, vrot, side, style, alpha }
    let splashes = [];  // { x, y, vx, vy, r, color, alpha }
    let bursts = [];    // { x, y, alpha, rot } 3D 果汁爆裂疊加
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
        const startX = W * (lane + 0.5) / 4 + rand(-16, 16);
        const peakY = rand(72, 132);
        const vy = -Math.sqrt(2 * GRAVITY * (H + 34 - peakY));
        const targetX = W / 2 + (lane - 1.5) * (W / 4.6) + rand(-22, 22);
        const flightTime = (2 * Math.abs(vy)) / GRAVITY;
        const vx = (targetX - startX) / (flightTime * 0.72);
        return {
          // v248：水果放大 15%（37→42.55），中央數字圓牌維持半徑 22 不變
          x: startX, y: H + 38, vx, vy, r: 42.55,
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
        bursts.push({ x: f.x, y: f.y, alpha: 1, rot: Math.random() * Math.PI * 2 });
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
        bursts.push({ x: f.x, y: f.y, alpha: 0.85, rot: Math.random() * Math.PI * 2 });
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
      // 3D 忍者道場背景（未載入時深木紋手繪保底）
      const bgImg = window.svg3dImage && window.svg3dImage('fruit-bg');
      if (bgImg) {
        const bs = Math.max(W / bgImg.naturalWidth, H / bgImg.naturalHeight);
        ctx.drawImage(bgImg, (W - bgImg.naturalWidth * bs) / 2, (H - bgImg.naturalHeight * bs) / 2, bgImg.naturalWidth * bs, bgImg.naturalHeight * bs);
        const shade = ctx.createLinearGradient(0, 0, 0, H);
        shade.addColorStop(0, 'rgba(16,8,4,0.20)');
        shade.addColorStop(0.4, 'rgba(16,8,4,0)');
        shade.addColorStop(1, 'rgba(16,8,4,0.28)');
        ctx.fillStyle = shade;
        ctx.fillRect(0, 0, W, H);
        return;
      }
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

      // 水果本體（帶微旋轉）：3D 整顆圖長邊 fit r*2，未載入時原手繪
      ctx.save();
      ctx.rotate(f.rot);
      const fruitImg = window.svg3dImage && window.svg3dImage(f.style.key);
      if (fruitImg) {
        const fit = (f.r * 2) / Math.max(fruitImg.naturalWidth, fruitImg.naturalHeight);
        const dw = fruitImg.naturalWidth * fit, dh = fruitImg.naturalHeight * fit;
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 5;
        ctx.drawImage(fruitImg, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();
      } else {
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
      }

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
      const halfImg = window.svg3dImage && window.svg3dImage(h.style.key + '-half');
      if (halfImg) {
        // half 圖切面朝上、圓弧朝下；另一半上下翻轉，兩半互補
        if (h.side < 0) ctx.scale(1, -1);
        const dw = h.r * 2, dh = dw * halfImg.naturalHeight / halfImg.naturalWidth;
        ctx.shadowColor = 'rgba(0,0,0,0.4)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 4;
        ctx.drawImage(halfImg, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();
        return;
      }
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
      bursts.forEach(b => { b.alpha -= dt * 2.4; });
      bursts = bursts.filter(b => b.alpha > 0);

      pops.forEach(p => { p.y -= 45 * dt; p.alpha -= dt * 1.3; });
      pops = pops.filter(p => p.alpha > 0);

      trail = trail.filter(pt => now - pt.t < 150);

      // 繪製畫面
      drawBackground();
      for (const f of fruits) if (!f.sliced && f.delay <= 0) drawFruit(f);
      halves.forEach(drawHalf);
      // 切中果汁爆裂 3D 疊加（隨 alpha 淡出並放大）
      const splashImg = window.svg3dImage && window.svg3dImage('fruit-splash');
      if (splashImg) {
        bursts.forEach(b => {
          const sz = 96 + (1 - Math.max(0, b.alpha)) * 56;
          ctx.save();
          ctx.globalAlpha = Math.max(0, b.alpha) * 0.92;
          ctx.translate(b.x, b.y);
          ctx.rotate(b.rot);
          ctx.drawImage(splashImg, -sz / 2, -sz / 2, sz, sz * splashImg.naturalHeight / splashImg.naturalWidth);
          ctx.restore();
        });
      }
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
        // 刀光前端疊 3D 刀弧（沿移動方向旋轉，lighter 合成讓暗底透掉）
        const bladeImg = window.svg3dImage && window.svg3dImage('fruit-blade');
        if (bladeImg) {
          const pPrev = trail[trail.length - 2], pHead = trail[trail.length - 1];
          const ang = Math.atan2(pHead.y - pPrev.y, pHead.x - pPrev.x);
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.9;
          ctx.translate(pHead.x - Math.cos(ang) * 18, pHead.y - Math.sin(ang) * 18);
          ctx.rotate(ang);
          ctx.drawImage(bladeImg, -46, -46, 92, 92 * bladeImg.naturalHeight / bladeImg.naturalWidth);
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
    const W = 450, H = 800; // v251：9:16 直式畫面
    const GROUND_Y = H - 36;
    const BLOCK_COLORS = ['#ffe066', '#72efdd', '#ff9f68', '#cfbaf0', '#a7f3d0', '#fda4af'];
    const BASE_SPD = level === 'k' ? 92 : (level === 'g12' ? 118 : 144); // 畫面變高，掉落加速維持節奏
    const SPAWN_INTERVAL = level === 'k' ? 1.45 : (level === 'g12' ? 1.28 : 1.12);

    const battle = App.createBattle();
    const monster = battle.monster();
    let correct = 0, mistakes = 0, ended = false, paused = false;
    let target = 10, lastTarget = 0;
    let drops = [];    // { x, y, w, h, vy, phase, text, val, color }
    let bullets = [];  // { x, y, vy }
    let fxList = [];   // 彩蛋 / 炸彈爆炸特效粒子
    let rings = [];    // 爆炸衝擊波 / 彩蛋光環
    let pops = [];     // { x, y, text, color, alpha }
    let spawnAcc = 0, missCorrectStreak = 0, muzzleUntil = 0, poseUntil = 0, shakeUntil = 0, lastShotAt = 0;
    let rafId = null, lastTime = 0, endTimer = null;

    // 草帽一夥 7 位角色：每次開局隨機選定 1 位！
    const STRAW_HATS = [
      { id: 'luffy',   name: '魯夫',   skill: '橡膠拳頭', icon: '👒' },
      { id: 'sanji',   name: '香吉士', skill: '烈焰腳踢', icon: '🦵' },
      { id: 'zoro',    name: '索隆',   skill: '三刀劍氣', icon: '⚔️' },
      { id: 'usopp',   name: '騙人布', skill: '彈弓星彈', icon: '🎯' },
      { id: 'franky',  name: '佛朗基', skill: '鐵鍊飛拳', icon: '🤖' },
      { id: 'nami',    name: '那美',   skill: '龍捲風',   icon: '🌪️' },
      { id: 'chopper', name: '喬巴',   skill: '丟帽子',   icon: '🎩' }
    ];
    const hero = STRAW_HATS[rand(0, STRAW_HATS.length - 1)];
    // v241 算式海賊王 3D 化：預載海賊船背景／角色／掉落物 sprites（lazy chunk）
    if (window.svg3dImage) ['pirate-bg', 'pirate-' + hero.id, 'pirate-tnt', 'pirate-knife', 'pirate-rock', 'pirate-treasure'].forEach(k => window.svg3dImage(k));

    // 角色位置
    const player = { x: W / 2, y: GROUND_Y - 34, w: 68, h: 56 };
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

    const $targetNum = el('span', {
      class: 'catch-target-num',
      style: 'color:#ffe066;background:rgba(8,12,36,0.85);border-color:#ffe066;text-shadow:0 2px 3px rgba(0,0,0,0.7)'
    }, '10');
    // 指示列底色已被深藍主題覆寫，標籤原深棕字壓在上面看不見：
    // 用 inline 高對比白／亮黃字（inline 蓋過 .catch-target-label 的深棕色）
    const catchLabelStyle = 'color:#ffffff;background:rgba(8,12,36,0.55);'
      + 'padding:2px 10px;border-radius:999px;text-shadow:0 2px 3px rgba(0,0,0,0.65)';
    const $targetBar = el('div', { class: 'catch-target-bar' },
      el('span', { class: 'catch-target-label', style: catchLabelStyle, html: `${window.svg3dImg ? window.svg3dImg('pirate-' + hero.id, 'pirate-hero-ico') : hero.icon} ${hero.name}（${hero.skill}）打答案等於` }),
      $targetNum,
      el('span', { class: 'catch-target-label', style: 'color:#ffe066;background:rgba(8,12,36,0.55);padding:2px 10px;border-radius:999px;text-shadow:0 2px 3px rgba(0,0,0,0.65)' }, '的算式！'),
      ollieSpeakBtn(level, () => `${hero.name}，打答案等於 ${target} 的算式！左右移動瞄準，再按開火！`)
    );

    const canvas = el('canvas', { class: 'catch-canvas', width: W, height: H });
    const ctx = canvas.getContext('2d');
    const $stage = el('div', { class: 'catch-stage' }, canvas);

    function fireBullet() {
      if (ended || paused) return;
      const now = performance.now();
      if (now - lastShotAt < 180) return;
      lastShotAt = now;
      muzzleUntil = now + 110;
      poseUntil = now + 260;
      const side = Math.random() < 0.5 ? -1 : 1;
      bullets.push({ x: player.x + 22, y: player.y - 26, vy: -1050, curveDir: side, curveAmp: 46 + rand(0, 24) });
      App.sfx('flip');
    }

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
    const $fireBtn = el('button', { class: 'catch-lr-btn fire' }, '🔫 開火！');
    $fireBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      $fireBtn.classList.add('pressed');
      fireBullet();
    });
    const releaseFire = () => $fireBtn.classList.remove('pressed');
    $fireBtn.addEventListener('pointerup', releaseFire);
    $fireBtn.addEventListener('pointerleave', releaseFire);
    $fireBtn.addEventListener('pointercancel', releaseFire);

    const $controls = el('div', { class: 'catch-controls' },
      makeLRBtn('⬅️ 往左', 'left'),
      $fireBtn,
      makeLRBtn('往右 ➡️', 'right')
    );

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $score.textContent = `🔫 射中 ${correct} / ${battle.bossMaxHp()} 題`;
    }

    function pickTarget() {
      const minT = level === 'k' ? 4 : (level === 'g12' ? 8 : 12);
      const maxT = level === 'k' ? 20 : (level === 'g12' ? 45 : 64);
      do { target = rand(minT, maxT); } while (target === lastTarget);
      lastTarget = target;
      $targetNum.textContent = String(target);
      drops = [];
      bullets = [];
      spawnAcc = 0.85;
      missCorrectStreak = 0;
    }

    function spawnDrop() {
      if (drops.length >= 5) return;
      const wantCorrect = missCorrectStreak >= 2 || Math.random() < 0.44;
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
      let bx = rand(Math.ceil(bw / 2) + 22, W - Math.ceil(bw / 2) - 22);
      for (let t = 0; t < 15; t++) {
        const cand = rand(Math.ceil(bw / 2) + 22, W - Math.ceil(bw / 2) - 22);
        const clash = drops.some(d => d.y < 110 && Math.abs(d.x - cand) < (d.w + bw) / 2 + 26);
        if (!clash) { bx = cand; break; }
      }
      // 掉落速度明顯分層：慢速飄落 / 中速 / 快速俯衝
      const speedMult = [0.62, 0.95, 1.48][rand(0, 2)] * (0.9 + Math.random() * 0.2);
      const kind = ['tnt', 'knife', 'rock'][rand(0, 2)];
      drops.push({
        x: bx, y: -34, w: bw, h: bh,
        vy: BASE_SPD * speedMult,
        phase: Math.random() * Math.PI * 2,
        text, val, kind,
        color: BLOCK_COLORS[rand(0, BLOCK_COLORS.length - 1)]
      });
    }

    // 🥚🌈 射中正確答案：彩蛋破殼＋彩虹星星粒子大爆發！
    function spawnEasterEggFx(x, y) {
      rings.push({ x, y, r: 10, maxR: 78, color: '#ffe066', alpha: 1, kind: 'egg' });
      const eggColors = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#b5179e', '#72efdd'];
      // 兩半彩色蛋殼往左右彈飛
      [-1, 1].forEach(side => {
        fxList.push({
          kind: 'shell', x: x + side * 6, y,
          vx: side * (90 + Math.random() * 60), vy: -110 - Math.random() * 50,
          rot: side * 0.3, vrot: side * 5, side, alpha: 1, color: '#ffe066'
        });
      });
      // 24 顆彩虹星星＆方塊彩帶
      for (let i = 0; i < 24; i++) {
        const a = (Math.PI * 2 * i) / 24 + (Math.random() - 0.5) * 0.3;
        const spd = 90 + Math.random() * 210;
        fxList.push({
          kind: i % 2 === 0 ? 'star' : 'confetti',
          x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 45,
          r: 5 + Math.random() * 5, rot: Math.random() * 6, vrot: (Math.random() - 0.5) * 10,
          color: eggColors[i % eggColors.length], alpha: 1
        });
      }
    }

    // 💣💥 射中錯誤答案：炸彈爆炸衝擊波＋火焰＋黑煙！
    function spawnBombFx(x, y) {
      shakeUntil = performance.now() + 360;
      rings.push({ x, y, r: 12, maxR: 92, color: '#ff3b30', alpha: 1, kind: 'bomb' });
      // 炸彈火球與黑煙
      const fireColors = ['#1b2230', '#374151', '#ff3b30', '#ff7b00', '#ffe066'];
      for (let i = 0; i < 24; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 60 + Math.random() * 210;
        const isSmoke = i < 9;
        fxList.push({
          kind: isSmoke ? 'smoke' : 'spark',
          x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - (isSmoke ? 40 : 0),
          r: isSmoke ? (12 + Math.random() * 14) : (4 + Math.random() * 6),
          color: isSmoke ? fireColors[i % 2] : fireColors[2 + (i % 3)],
          alpha: 1
        });
      }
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

    function drawStar(cx, cy, r) {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r : r * 0.45;
        const ang = (Math.PI * i) / 5 - Math.PI / 2;
        const sx = cx + Math.cos(ang) * rad, sy = cy + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
    }

    function drawScene() {
      const now = performance.now();
      ctx.save();
      if (now < shakeUntil) {
        ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 8);
      }

      // v241 3D 海賊船甲板場景（未載入時舊藍天草地保底）
      const pirateBg = window.svg3dImage && window.svg3dImage('pirate-bg');
      if (pirateBg) {
        const bs = Math.max(W / pirateBg.naturalWidth, H / pirateBg.naturalHeight);
        ctx.drawImage(pirateBg, (W - pirateBg.naturalWidth * bs) / 2, (H - pirateBg.naturalHeight * bs) / 2, pirateBg.naturalWidth * bs, pirateBg.naturalHeight * bs);
        const shade = ctx.createLinearGradient(0, 0, 0, H);
        shade.addColorStop(0, 'rgba(5,8,28,0.18)');
        shade.addColorStop(0.35, 'rgba(5,8,28,0)');
        shade.addColorStop(1, 'rgba(5,8,28,0.22)');
        ctx.fillStyle = shade; ctx.fillRect(0, 0, W, H);
        const treasureImg = window.svg3dImage('pirate-treasure');
        if (treasureImg) ctx.drawImage(treasureImg, W - 104, H - 92, 96, 86);
      } else {
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, '#38bdf8');
      sky.addColorStop(1, '#bae6fd');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, GROUND_Y);

      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect(60, 42, 74, 22); ctx.fillRect(78, 30, 38, 16);
      ctx.fillRect(390, 64, 88, 24); ctx.fillRect(412, 50, 44, 18);

      ctx.fillStyle = '#22c55e';
      ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(0, GROUND_Y, W, 5);
      }

      // 天降危險算式（TNT 炸藥 / 飛刀 / 大石頭）
      const tSec = now / 1000;
      drops.forEach(d => {
        ctx.save();
        ctx.translate(d.x, d.y);
        const wobble = Math.sin(tSec * (d.kind === 'knife' ? 4.2 : 2.6) + (d.phase || 0)) * (d.kind === 'knife' ? 0.1 : 0.06);
        ctx.rotate(wobble);

        const hw = d.w / 2, hh = d.h / 2;

        const dropImg = window.svg3dImage && window.svg3dImage('pirate-' + d.kind);
        if (dropImg) {
          const dh = d.kind === 'knife' ? 124 : 108;
          const dw = dh * dropImg.naturalWidth / dropImg.naturalHeight;
          ctx.save();
          ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 6;
          ctx.drawImage(dropImg, -dw / 2, -dh / 2 - 16, dw, dh);
          ctx.restore();
        } else if (d.kind === 'tnt') {
          // 頂端引信與閃爍火花
          ctx.strokeStyle = '#78350f'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(0, -hh); ctx.quadraticCurveTo(6, -hh - 10, 12, -hh - 8); ctx.stroke();
          const spk = 4 + Math.sin(tSec * 22 + d.phase) * 2.2;
          ctx.fillStyle = '#fde047';
          drawStar(13, -hh - 8, spk + 4); ctx.fill();
          ctx.fillStyle = '#ef4444';
          ctx.beginPath(); ctx.arc(13, -hh - 8, spk * 0.55, 0, Math.PI * 2); ctx.fill();

          // TNT 紅白炸藥箱
          roundRect(-hw, -hh, d.w, d.h, 7);
          ctx.fillStyle = '#dc2626'; ctx.fill();
          ctx.lineWidth = 3.5; ctx.strokeStyle = '#1b2230'; ctx.stroke();
          // 兩端深紅木條
          ctx.fillStyle = '#991b1b';
          ctx.fillRect(-hw + 2, -hh + 2, 10, d.h - 4);
          ctx.fillRect(hw - 12, -hh + 2, 10, d.h - 4);
          // 白色中帶顯示 TNT 與算式
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-hw + 10, -hh + 6, d.w - 20, d.h - 12);
          ctx.fillStyle = '#dc2626';
          ctx.font = '900 10px "Noto Sans TC", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('TNT', 0, -hh + 13);
        } else if (d.kind === 'knife') {
          // 閃亮飛刀／苦無造型（刀尖朝下）
          // 刀柄（上方）
          roundRect(-9, -hh - 16, 18, 18, 4);
          ctx.fillStyle = '#334155'; ctx.fill(); ctx.lineWidth = 2.8; ctx.strokeStyle = '#1b2230'; ctx.stroke();
          ctx.fillStyle = '#ef4444';
          ctx.beginPath(); ctx.arc(0, -hh - 18, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          // 護手橫條
          roundRect(-hw + 6, -hh - 2, d.w - 12, 9, 4);
          ctx.fillStyle = '#facc15'; ctx.fill(); ctx.stroke();
          // 寬大鋼鐵刀身（容納算式）
          ctx.beginPath();
          ctx.moveTo(-hw + 4, -hh + 5);
          ctx.lineTo(hw - 4, -hh + 5);
          ctx.lineTo(hw - 10, hh - 4);
          ctx.lineTo(0, hh + 14);
          ctx.lineTo(-hw + 10, hh - 4);
          ctx.closePath();
          const blade = ctx.createLinearGradient(-hw, 0, hw, 0);
          blade.addColorStop(0, '#94a3b8');
          blade.addColorStop(0.5, '#f1f5f9');
          blade.addColorStop(1, '#64748b');
          ctx.fillStyle = blade; ctx.fill();
          ctx.lineWidth = 3.2; ctx.strokeStyle = '#1b2230'; ctx.stroke();
          // 刀尖反光線
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(0, hh - 2); ctx.lineTo(0, hh + 10); ctx.stroke();
        } else {
          // 大石頭／巨岩造型
          ctx.beginPath();
          ctx.moveTo(-hw + 8, -hh + 2);
          ctx.lineTo(-10, -hh - 6);
          ctx.lineTo(hw - 14, -hh - 2);
          ctx.lineTo(hw + 4, -4);
          ctx.lineTo(hw - 6, hh + 4);
          ctx.lineTo(12, hh + 6);
          ctx.lineTo(-hw + 4, hh + 2);
          ctx.lineTo(-hw - 5, 2);
          ctx.closePath();
          ctx.fillStyle = '#64748b'; ctx.fill();
          ctx.lineWidth = 3.5; ctx.strokeStyle = '#1b2230'; ctx.stroke();
          // 岩石亮面與裂紋細節
          ctx.fillStyle = '#94a3b8';
          ctx.beginPath();
          ctx.moveTo(-hw + 10, -hh + 4);
          ctx.lineTo(-8, -hh - 2);
          ctx.lineTo(hw - 20, -hh + 2);
          ctx.lineTo(hw - 24, 0);
          ctx.lineTo(-hw + 8, 2);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#334155'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(-hw + 14, hh - 4); ctx.lineTo(-4, hh - 10); ctx.lineTo(8, hh - 3); ctx.stroke();
        }

        // 高對比算式白底標籤（清楚好讀！）
        const ty = d.kind === 'tnt' ? 4 : 0;
        roundRect(-hw + 12, -13 + ty, d.w - 24, 26, 8);
        ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = '#1b2230'; ctx.stroke();

        ctx.fillStyle = '#1b2230';
        ctx.font = '900 20px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(d.text, 0, ty + 1);

        ctx.restore();
      });

      // 7 位草帽一夥的專屬招式飛行物！
      bullets.forEach(b => {
        ctx.save();
        if (hero.id === 'luffy' || hero.id === 'franky') {
          const isFranky = hero.id === 'franky';
          const sx = player.x + 22, sy = player.y + 6;
          const ex = b.x, ey = b.y + 8;
          const dist = Math.hypot(ex - sx, ey - sy);
          const cDir = b.curveDir || 1;
          const amp = (b.curveAmp || 52) * Math.min(1, dist / 140) * (0.7 + 0.3 * Math.sin(now / 45));
          const ctrlX = (sx + ex) / 2 + cDir * amp;
          const ctrlY = (sy + ey) / 2;

          ctx.lineCap = 'round';
          if (isFranky) {
            // 佛朗基：噴射推進機械飛拳（無繩子／無鐵鍊！）
            const fxLen = 28 + Math.sin(now / 26) * 8;
            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.moveTo(b.x - 14, b.y + 12);
            ctx.lineTo(b.x, b.y + 12 + fxLen);
            ctx.lineTo(b.x + 14, b.y + 12);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.moveTo(b.x - 8, b.y + 12);
            ctx.lineTo(b.x, b.y + 10 + fxLen * 0.65);
            ctx.lineTo(b.x + 8, b.y + 12);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.arc(b.x, b.y + 14, 7, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // 魯夫橡膠手臂
            ctx.strokeStyle = '#1b2230'; ctx.lineWidth = 15;
            ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(ctrlX, ctrlY, ex, ey); ctx.stroke();
            ctx.strokeStyle = '#f5cba7'; ctx.lineWidth = 9.5;
            ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(ctrlX, ctrlY, ex, ey); ctx.stroke();
            ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(ctrlX - cDir * 2, ctrlY, ex, ey); ctx.stroke();
          }

          ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(b.x - 18, b.y + 16); ctx.lineTo(b.x - 22, b.y + 44);
          ctx.moveTo(b.x + 18, b.y + 12); ctx.lineTo(b.x + 22, b.y + 40);
          ctx.stroke();

          const ang = isFranky ? 0 : Math.atan2(ey - ctrlY, ex - ctrlX) + Math.PI / 2;
          ctx.translate(b.x, b.y);
          ctx.rotate(ang * 0.45);
          const fistColor = isFranky ? '#38bdf8' : '#f5cba7';
          const fistW = isFranky ? 40 : 32;
          roundRect(-fistW / 2, -17, fistW, 28, 8);
          ctx.fillStyle = fistColor; ctx.fill();
          ctx.lineWidth = 3; ctx.strokeStyle = '#1b2230'; ctx.stroke();
          if (isFranky) {
            ctx.fillStyle = '#facc15';
            ctx.fillRect(-12, -10, 24, 6);
            ctx.fillStyle = '#0369a1';
            ctx.fillRect(-14, 5, 28, 6);
          }
          ctx.beginPath();
          ctx.moveTo(-7, -15); ctx.lineTo(-7, -2);
          ctx.moveTo(0, -16); ctx.lineTo(0, -1);
          ctx.moveTo(7, -15); ctx.lineTo(7, -2);
          ctx.lineWidth = 2; ctx.strokeStyle = isFranky ? '#0369a1' : '#b9774d'; ctx.stroke();
          roundRect(-fistW / 2 - 4, -2, 13, 9, 4);
          ctx.fillStyle = fistColor; ctx.fill(); ctx.lineWidth = 2.4; ctx.strokeStyle = '#1b2230'; ctx.stroke();
        } else if (hero.id === 'sanji') {
          // 香吉士：金黃色半月形烈焰腳氣（類似索隆劍氣！）
          ctx.translate(b.x, b.y);
          ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 15; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.arc(0, 14, 34, Math.PI * 1.16, Math.PI * 1.84); ctx.stroke();
          ctx.strokeStyle = '#fde047'; ctx.lineWidth = 9;
          ctx.beginPath(); ctx.arc(0, 14, 34, Math.PI * 1.19, Math.PI * 1.81); ctx.stroke();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.2;
          ctx.beginPath(); ctx.arc(0, 14, 35, Math.PI * 1.25, Math.PI * 1.75); ctx.stroke();
          // 橘金火星尾跡
          ctx.strokeStyle = 'rgba(249,115,22,0.85)'; ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-22, 6); ctx.lineTo(-27, 30);
          ctx.moveTo(22, 6); ctx.lineTo(27, 30);
          ctx.stroke();
          ctx.fillStyle = '#fb923c';
          ctx.beginPath(); ctx.arc(-10, 10, 4, 0, Math.PI * 2); ctx.arc(10, 8, 3.5, 0, Math.PI * 2); ctx.fill();
        } else if (hero.id === 'zoro') {
          // 索隆：三刀流翡翠劍氣！
          ctx.translate(b.x, b.y);
          ctx.strokeStyle = '#10b981'; ctx.lineWidth = 14; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.arc(0, 14, 34, Math.PI * 1.18, Math.PI * 1.82); ctx.stroke();
          ctx.strokeStyle = '#6ee7b7'; ctx.lineWidth = 8;
          ctx.beginPath(); ctx.arc(0, 14, 34, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(0, 14, 35, Math.PI * 1.25, Math.PI * 1.75); ctx.stroke();
          // 雙側風痕
          ctx.strokeStyle = 'rgba(110,231,183,0.75)'; ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(-24, 6); ctx.lineTo(-28, 30);
          ctx.moveTo(24, 6); ctx.lineTo(28, 30);
          ctx.stroke();
        } else if (hero.id === 'usopp') {
          // 騙人布：彈弓發射綠星植物種子（Pop Green）！
          ctx.translate(b.x, b.y);
          // 翠綠葉痕尾跡
          ctx.strokeStyle = 'rgba(74,222,128,0.85)'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-8, 12); ctx.quadraticCurveTo(-14, 24, -6, 36);
          ctx.moveTo(8, 12); ctx.quadraticCurveTo(14, 24, 6, 36);
          ctx.stroke();
          ctx.rotate(Math.sin(now / 55) * 0.2);
          // 小嫩芽葉片
          ctx.fillStyle = '#4ade80'; ctx.strokeStyle = '#14532d'; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.ellipse(-9, -12, 8, 4.5, -0.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.ellipse(9, -12, 8, 4.5, 0.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          // 圓潤飽滿大種子
          ctx.fillStyle = '#22c55e'; ctx.strokeStyle = '#14532d'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.ellipse(0, 0, 12, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          // 種子紋路與亮點
          ctx.fillStyle = '#86efac';
          ctx.beginPath(); ctx.ellipse(-4, -3, 3.5, 6.5, -0.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#14532d';
          ctx.beginPath(); ctx.arc(4, 3, 2, 0, Math.PI * 2); ctx.arc(-2, 7, 1.8, 0, Math.PI * 2); ctx.fill();
        } else if (hero.id === 'nami') {
          // 那美：天候棒龍捲風！
          ctx.translate(b.x, b.y);
          const sw = Math.sin(now / 45) * 4;
          const bands = [
            { y: -16, w: 30, c: '#0ea5e9' },
            { y: -6,  w: 24, c: '#38bdf8' },
            { y: 4,   w: 18, c: '#7dd3fc' },
            { y: 14,  w: 12, c: '#bae6fd' },
            { y: 23,  w: 7,  c: '#e0f2fe' }
          ];
          bands.forEach((bd, idx) => {
            const ox = (idx % 2 === 0 ? 1 : -1) * sw;
            ctx.fillStyle = bd.c; ctx.strokeStyle = '#0369a1'; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.ellipse(ox, bd.y, bd.w, 6.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          });
        } else {
          // 喬巴：粉紅 X 大帽子迴旋飛擲！
          ctx.translate(b.x, b.y);
          ctx.rotate(now / 75);
          ctx.fillStyle = '#f472b6'; ctx.strokeStyle = '#1b2230'; ctx.lineWidth = 2.8;
          ctx.beginPath(); ctx.ellipse(0, 4, 24, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          roundRect(-15, -14, 30, 19, 8);
          ctx.fill(); ctx.stroke();
          // 招牌白色 X
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-6, -10); ctx.lineTo(6, 0);
          ctx.moveTo(6, -10); ctx.lineTo(-6, 0);
          ctx.stroke();
        }
        ctx.restore();
      });

      // 彩蛋光環 / 炸彈爆炸衝擊波
      rings.forEach(rg => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, rg.alpha);
        if (rg.kind === 'bomb') {
          ctx.beginPath();
          for (let i = 0; i < 16; i++) {
            const rad = i % 2 === 0 ? rg.r : rg.r * 0.62;
            const ang = (Math.PI * 2 * i) / 16;
            const px = rg.x + Math.cos(ang) * rad, py = rg.y + Math.sin(ang) * rad;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fillStyle = 'rgba(255, 120, 0, 0.45)';
          ctx.fill();
          ctx.lineWidth = 4;
          ctx.strokeStyle = '#ff3b30';
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
          ctx.lineWidth = 5;
          ctx.strokeStyle = rg.color;
          ctx.stroke();
        }
        ctx.restore();
      });

      // 彩蛋殼、彩虹星星、炸彈煙火粒子
      fxList.forEach(p => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        if (p.kind === 'shell') {
          ctx.rotate(p.rot);
          ctx.beginPath();
          ctx.arc(0, 0, 18, p.side > 0 ? -0.4 : Math.PI - 0.4, p.side > 0 ? Math.PI - 0.4 : Math.PI * 2 - 0.4);
          ctx.closePath();
          ctx.fillStyle = '#ffe066'; ctx.fill();
          ctx.lineWidth = 3; ctx.strokeStyle = '#1b2230'; ctx.stroke();
          ctx.fillStyle = '#ff595e';
          ctx.beginPath(); ctx.arc(p.side * 5, 2, 3.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath(); ctx.arc(p.side * 10, -4, 3, 0, Math.PI * 2); ctx.fill();
        } else if (p.kind === 'star') {
          ctx.rotate(p.rot);
          drawStar(0, 0, p.r);
          ctx.fillStyle = p.color; ctx.fill();
          ctx.lineWidth = 1.5; ctx.strokeStyle = '#1b2230'; ctx.stroke();
        } else if (p.kind === 'confetti') {
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.r, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.fill();
        }
        ctx.restore();
      });

      // 畫本場隨機選定的草帽一夥角色（附發射動作！）
      const cx = player.x, cy = player.y;
      const isActing = now < poseUntil;
      const actP = isActing ? (poseUntil - now) / 260 : 0; // 1 -> 0
      ctx.save();
      ctx.setLineDash([7, 7]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + 22, cy - 28);
      ctx.lineTo(cx + 22, 0);
      ctx.stroke();
      ctx.restore();

      // 發射時每個角色各自擺出動感姿勢！
      ctx.save();
      if (isActing) {
        ctx.translate(cx, cy + 20);
        if (hero.id === 'luffy')        { ctx.translate(0, -8 * actP); ctx.scale(1 - 0.05 * actP, 1 + 0.08 * actP); }
        else if (hero.id === 'sanji')   { ctx.translate(0, -12 * actP); ctx.rotate(-0.38 * actP); }
        else if (hero.id === 'zoro')    { ctx.translate(0, -6 * actP); ctx.rotate(0.32 * actP); }
        else if (hero.id === 'usopp')   { ctx.translate(0, 5 * actP); ctx.scale(1 + 0.08 * actP, 1 - 0.08 * actP); }
        else if (hero.id === 'franky')  { ctx.scale(1 + 0.12 * actP, 1 - 0.1 * actP); }
        else if (hero.id === 'nami')    { ctx.translate(0, -8 * actP); ctx.rotate(-0.22 * actP); }
        else                            { ctx.translate(0, -16 * actP); ctx.rotate(0.18 * actP); }
        ctx.translate(-cx, -(cy + 20));
      }

      const heroImg = window.svg3dImage && window.svg3dImage('pirate-' + hero.id);
      if (heroImg) {
        const hh = hero.id === 'chopper' ? 92 : 116;
        const hw2 = hh * heroImg.naturalWidth / heroImg.naturalHeight;
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath(); ctx.ellipse(cx + 22, cy + 50, 42, 9, 0, 0, Math.PI * 2); ctx.fill();
        ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 5;
        ctx.drawImage(heroImg, cx + 22 - hw2 / 2, cy + 52 - hh, hw2, hh);
        ctx.restore();
      } else {
      const drawSimpleHead = (skin) => {
        roundRect(cx - 15, cy - 17, 30, 23, 6);
        ctx.fillStyle = skin; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#1b2230'; ctx.stroke();
      };
      const drawEyesSmile = () => {
        ctx.fillStyle = '#1b2230';
        ctx.beginPath(); ctx.arc(cx - 6, cy - 4, 2.4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx + 6, cy - 4, 2.4, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#1b2230'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx, cy - 1, 5, 0.12 * Math.PI, 0.88 * Math.PI); ctx.stroke();
      };

      if (hero.id === 'luffy') {
        roundRect(cx - 17, cy + 28, 14, 12, 3);
        ctx.fillStyle = '#2563eb'; ctx.fill(); ctx.lineWidth = 2.8; ctx.strokeStyle = '#1b2230'; ctx.stroke();
        roundRect(cx + 3, cy + 28, 14, 12, 3);
        ctx.fillStyle = '#2563eb'; ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f5cba7'; ctx.fillRect(cx - 14, cy + 39, 9, 6); ctx.fillRect(cx + 5, cy + 39, 9, 6);
        ctx.fillStyle = '#b45309'; ctx.fillRect(cx - 15, cy + 44, 11, 3.5); ctx.fillRect(cx + 4, cy + 44, 11, 3.5);
        roundRect(cx - 19, cy + 24, 38, 7, 3); ctx.fillStyle = '#facc15'; ctx.fill(); ctx.stroke();
        roundRect(cx - 18, cy + 4, 36, 22, 4); ctx.fillStyle = '#f5cba7'; ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#b91c1c'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(cx - 5, cy + 11); ctx.lineTo(cx + 5, cy + 20); ctx.moveTo(cx + 5, cy + 11); ctx.lineTo(cx - 5, cy + 20); ctx.stroke();
        ctx.strokeStyle = '#1b2230'; ctx.lineWidth = 2.8;
        roundRect(cx - 20, cy + 4, 12, 22, 3); ctx.fillStyle = '#dc2626'; ctx.fill(); ctx.stroke();
        roundRect(cx + 8, cy + 4, 12, 22, 3); ctx.fillStyle = '#dc2626'; ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(cx - 11, cy + 12, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx - 11, cy + 20, 2.2, 0, Math.PI * 2); ctx.fill();
        roundRect(cx - 29, cy + 6, 9, 20, 4); ctx.fillStyle = '#f5cba7'; ctx.fill(); ctx.stroke();
        roundRect(cx + 18, bullets.length === 0 ? cy - 8 : cy + 2, 10, bullets.length === 0 ? 24 : 14, 4);
        ctx.fillStyle = '#f5cba7'; ctx.fill(); ctx.stroke();
        drawSimpleHead('#f5cba7');
        ctx.fillStyle = '#1b1e24';
        ctx.beginPath(); ctx.moveTo(cx - 16, cy - 11); ctx.lineTo(cx - 12, cy - 4); ctx.lineTo(cx - 7, cy - 11);
        ctx.lineTo(cx - 2, cy - 5); ctx.lineTo(cx + 4, cy - 11); ctx.lineTo(cx + 9, cy - 5);
        ctx.lineTo(cx + 15, cy - 11); ctx.lineTo(cx + 15, cy - 17); ctx.lineTo(cx - 15, cy - 17); ctx.closePath(); ctx.fill();
        drawEyesSmile();
        ctx.strokeStyle = '#b91c1c'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(cx - 9, cy + 0.5); ctx.lineTo(cx - 4, cy + 0.5); ctx.stroke();
        ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#1b2230'; ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.ellipse(cx, cy - 16, 28, 7.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, cy - 16, 16, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#dc2626'; ctx.fillRect(cx - 15.5, cy - 21, 31, 5.5); ctx.strokeRect(cx - 15.5, cy - 21, 31, 5.5);
      } else if (hero.id === 'sanji') {
        // 香吉士：黑西裝＋金髮斜瀏海
        roundRect(cx - 16, cy + 28, 13, 18, 3); ctx.fillStyle = '#0f172a'; ctx.fill(); ctx.lineWidth = 2.8; ctx.strokeStyle = '#1b2230'; ctx.stroke();
        roundRect(cx + 3, cy + 28, 13, 18, 3); ctx.fillStyle = '#0f172a'; ctx.fill(); ctx.stroke();
        roundRect(cx - 19, cy + 4, 38, 25, 4); ctx.fillStyle = '#1e293b'; ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(cx - 7, cy + 4); ctx.lineTo(cx + 7, cy + 4); ctx.lineTo(cx, cy + 22); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ef4444'; ctx.fillRect(cx - 2.5, cy + 6, 5, 13);
        roundRect(cx - 28, cy + 6, 9, 20, 4); ctx.fillStyle = '#1e293b'; ctx.fill(); ctx.stroke();
        roundRect(cx + 19, cy + 6, 9, 20, 4); ctx.fillStyle = '#1e293b'; ctx.fill(); ctx.stroke();
        drawSimpleHead('#f7d3b5');
        // 遮左眼的帥氣金髮
        ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#1b2230'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(cx - 17, cy - 12); ctx.quadraticCurveTo(cx, cy - 28, cx + 17, cy - 12);
        ctx.lineTo(cx + 15, cy - 6); ctx.lineTo(cx - 2, cy - 10); ctx.lineTo(cx - 12, cy + 2); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#1b2230'; ctx.beginPath(); ctx.arc(cx + 6, cy - 3, 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#1b2230'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - 2, cy + 2); ctx.lineTo(cx + 8, cy + 1); ctx.stroke();
      } else if (hero.id === 'zoro') {
        // 索隆：綠髮綠袍＋三把刀
        roundRect(cx - 16, cy + 28, 13, 18, 3); ctx.fillStyle = '#14532d'; ctx.fill(); ctx.lineWidth = 2.8; ctx.strokeStyle = '#1b2230'; ctx.stroke();
        roundRect(cx + 3, cy + 28, 13, 18, 3); ctx.fillStyle = '#14532d'; ctx.fill(); ctx.stroke();
        roundRect(cx - 20, cy + 4, 40, 26, 4); ctx.fillStyle = '#15803d'; ctx.fill(); ctx.stroke();
        roundRect(cx - 20, cy + 18, 40, 7, 2); ctx.fillStyle = '#dc2626'; ctx.fill(); ctx.stroke();
        roundRect(cx - 29, cy + 6, 9, 20, 4); ctx.fillStyle = '#f1c49a'; ctx.fill(); ctx.stroke();
        roundRect(cx + 19, cy - 2, 10, 22, 4); ctx.fillStyle = '#f1c49a'; ctx.fill(); ctx.stroke();
        // 高舉武士刀
        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx + 24, cy - 2); ctx.lineTo(cx + 24, cy - 36); ctx.stroke();
        ctx.strokeStyle = '#1b2230'; ctx.lineWidth = 2; ctx.strokeRect(cx + 18, cy - 5, 12, 4);
        drawSimpleHead('#f1c49a');
        ctx.fillStyle = '#22c55e'; ctx.strokeStyle = '#1b2230'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(cx - 17, cy - 11); ctx.lineTo(cx - 14, cy - 24); ctx.lineTo(cx - 6, cy - 19);
        ctx.lineTo(cx, cy - 26); ctx.lineTo(cx + 7, cy - 19); ctx.lineTo(cx + 15, cy - 24);
        ctx.lineTo(cx + 17, cy - 11); ctx.closePath(); ctx.fill(); ctx.stroke();
        drawEyesSmile();
      } else if (hero.id === 'usopp') {
        // 騙人布（還原造型）：黑捲爆炸頭＋黃帽簷頭巾＋大護目鏡＋長鼻子＋咖啡吊帶褲＋黑金大彈弓！
        roundRect(cx - 16, cy + 28, 13, 18, 3); ctx.fillStyle = '#713f12'; ctx.fill(); ctx.lineWidth = 2.8; ctx.strokeStyle = '#1b2230'; ctx.stroke();
        roundRect(cx + 3, cy + 28, 13, 18, 3); ctx.fillStyle = '#713f12'; ctx.fill(); ctx.stroke();
        // 膚色上身＋黃色吊帶背心與白腰帶
        roundRect(cx - 18, cy + 4, 36, 25, 4); ctx.fillStyle = '#e5a97c'; ctx.fill(); ctx.stroke();
        // 招牌黃色格子肩帶
        ctx.fillStyle = '#eab308';
        ctx.fillRect(cx - 13, cy + 4, 7, 24); ctx.fillRect(cx + 6, cy + 4, 7, 24);
        ctx.fillStyle = '#713f12';
        ctx.fillRect(cx - 18, cy + 19, 36, 10);
        // 白色圓扣腰帶
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(cx - 18, cy + 17, 36, 4.5);
        ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(cx, cy + 19, 3.2, 0, Math.PI * 2); ctx.fill();
        roundRect(cx - 28, cy + 6, 9, 20, 4); ctx.fillStyle = '#e5a97c'; ctx.fill(); ctx.stroke();
        // 巨型黑金「兜」彈弓（五瓣造型）
        ctx.strokeStyle = '#1b2230'; ctx.lineWidth = 5.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(cx + 22, cy + 12); ctx.lineTo(cx + 22, cy - 12); ctx.stroke();
        ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx + 22, cy - 8); ctx.lineTo(cx + 12, cy - 28);
        ctx.moveTo(cx + 22, cy - 8); ctx.lineTo(cx + 32, cy - 28);
        ctx.stroke();
        // 彈弓橡皮筋拉弓動態
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx + 12, cy - 27);
        ctx.lineTo(cx + 22, isActing ? cy - 2 : cy - 18);
        ctx.lineTo(cx + 32, cy - 27);
        ctx.stroke();
        // 黑捲爆炸髮團（墊在頭後面）
        ctx.fillStyle = '#18181b'; ctx.strokeStyle = '#1b2230'; ctx.lineWidth = 2.4;
        [[-16,-10],[-18,-2],[16,-10],[18,-2],[-10,-19],[10,-19]].forEach(([ox, oy]) => {
          ctx.beginPath(); ctx.arc(cx + ox, cy + oy, 8, 0, Math.PI * 2); ctx.fill();
        });
        drawSimpleHead('#e5a97c');
        // 綠黃頭帶
        ctx.fillStyle = '#65a30d'; ctx.fillRect(cx - 15, cy - 17, 30, 6);
        ctx.strokeStyle = '#1b2230'; ctx.lineWidth = 2; ctx.strokeRect(cx - 15, cy - 17, 30, 6);
        // 額頭上的超大狙擊護目鏡
        ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = '#1b2230'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(cx - 7, cy - 16, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx + 7, cy - 16, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath(); ctx.arc(cx - 9, cy - 18, 2, 0, Math.PI * 2); ctx.arc(cx + 5, cy - 18, 2, 0, Math.PI * 2); ctx.fill();
        drawEyesSmile();
        // 招牌超長鼻子（往前斜伸）
        roundRect(cx - 1, cy - 6, 20, 6.5, 3.2);
        ctx.fillStyle = '#e5a97c'; ctx.fill(); ctx.lineWidth = 2.2; ctx.strokeStyle = '#1b2230'; ctx.stroke();
      } else if (hero.id === 'franky') {
        // 佛朗基：超寬藍飛機頭＋墨鏡＋巨臂
        roundRect(cx - 18, cy + 28, 14, 18, 3); ctx.fillStyle = '#dc2626'; ctx.fill(); ctx.lineWidth = 2.8; ctx.strokeStyle = '#1b2230'; ctx.stroke();
        roundRect(cx + 4, cy + 28, 14, 18, 3); ctx.fillStyle = '#dc2626'; ctx.fill(); ctx.stroke();
        roundRect(cx - 24, cy + 3, 48, 26, 5); ctx.fillStyle = '#0ea5e9'; ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#facc15'; ctx.fillRect(cx - 18, cy + 12, 8, 8); ctx.fillRect(cx + 10, cy + 12, 8, 8);
        roundRect(cx - 35, cy + 2, 13, 28, 5); ctx.fillStyle = '#38bdf8'; ctx.fill(); ctx.stroke();
        roundRect(cx + 22, cy - 2, 13, 28, 5); ctx.fillStyle = '#38bdf8'; ctx.fill(); ctx.stroke();
        drawSimpleHead('#f5cba7');
        // 藍色飛機頭
        ctx.fillStyle = '#0284c7'; ctx.strokeStyle = '#1b2230'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(cx - 18, cy - 14); ctx.lineTo(cx - 22, cy - 28); ctx.lineTo(cx + 22, cy - 26); ctx.lineTo(cx + 16, cy - 14); ctx.closePath(); ctx.fill(); ctx.stroke();
        // 酷炫黑墨鏡
        ctx.fillStyle = '#0f172a'; ctx.fillRect(cx - 13, cy - 9, 11, 7); ctx.fillRect(cx + 2, cy - 9, 11, 7); ctx.fillRect(cx - 3, cy - 7, 6, 3);
      } else if (hero.id === 'nami') {
        // 那美：橘色長髮＋天候棒
        ctx.fillStyle = '#f97316'; ctx.strokeStyle = '#1b2230'; ctx.lineWidth = 2.5;
        roundRect(cx - 20, cy - 16, 40, 32, 10); ctx.fill(); ctx.stroke();
        roundRect(cx - 16, cy + 28, 13, 18, 3); ctx.fillStyle = '#2563eb'; ctx.fill(); ctx.lineWidth = 2.8; ctx.stroke();
        roundRect(cx + 3, cy + 28, 13, 18, 3); ctx.fillStyle = '#2563eb'; ctx.fill(); ctx.stroke();
        roundRect(cx - 17, cy + 4, 34, 24, 4); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#0ea5e9'; ctx.fillRect(cx - 17, cy + 11, 34, 6);
        roundRect(cx - 26, cy + 6, 9, 19, 4); ctx.fillStyle = '#f7d3b5'; ctx.fill(); ctx.stroke();
        // 天候棒
        ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx + 22, cy + 16); ctx.lineTo(cx + 22, cy - 28); ctx.stroke();
        ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(cx + 22, cy - 28, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        drawSimpleHead('#f7d3b5');
        ctx.fillStyle = '#f97316';
        ctx.beginPath(); ctx.moveTo(cx - 16, cy - 11); ctx.quadraticCurveTo(cx, cy - 27, cx + 16, cy - 11); ctx.lineTo(cx + 12, cy - 9); ctx.lineTo(cx - 12, cy - 9); ctx.closePath(); ctx.fill(); ctx.stroke();
        drawEyesSmile();
      } else {
        // 喬巴：超可愛鹿角＋粉紅 X 大帽子！
        roundRect(cx - 13, cy + 28, 10, 16, 4); ctx.fillStyle = '#b45309'; ctx.fill(); ctx.lineWidth = 2.6; ctx.strokeStyle = '#1b2230'; ctx.stroke();
        roundRect(cx + 3, cy + 28, 10, 16, 4); ctx.fillStyle = '#b45309'; ctx.fill(); ctx.stroke();
        roundRect(cx - 16, cy + 6, 32, 23, 7); ctx.fillStyle = '#d97706'; ctx.fill(); ctx.stroke();
        roundRect(cx - 25, cy + 8, 9, 16, 4); ctx.fillStyle = '#b45309'; ctx.fill(); ctx.stroke();
        roundRect(cx + 16, cy + 8, 9, 16, 4); ctx.fillStyle = '#b45309'; ctx.fill(); ctx.stroke();
        // 鹿角
        ctx.strokeStyle = '#78350f'; ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(cx - 12, cy - 14); ctx.lineTo(cx - 24, cy - 28); ctx.moveTo(cx - 18, cy - 21); ctx.lineTo(cx - 24, cy - 17); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + 12, cy - 14); ctx.lineTo(cx + 24, cy - 28); ctx.moveTo(cx + 18, cy - 21); ctx.lineTo(cx + 24, cy - 17); ctx.stroke();
        drawSimpleHead('#d99b52');
        // 藍色小鼻子
        ctx.fillStyle = '#0284c7'; ctx.beginPath(); ctx.ellipse(cx, cy - 3, 4.5, 3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1b2230'; ctx.beginPath(); ctx.arc(cx - 6, cy - 6, 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx + 6, cy - 6, 2.5, 0, Math.PI * 2); ctx.fill();
        // 若帽子沒丟出去才戴在頭上
        if (bullets.length === 0) {
          ctx.fillStyle = '#f472b6'; ctx.strokeStyle = '#1b2230'; ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.ellipse(cx, cy - 16, 24, 6.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          roundRect(cx - 14, cy - 30, 28, 16, 6); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(cx - 5, cy - 27); ctx.lineTo(cx + 5, cy - 18); ctx.moveTo(cx + 5, cy - 27); ctx.lineTo(cx - 5, cy - 18); ctx.stroke();
        }
      }

      }
      if (now < muzzleUntil) {
        ctx.fillStyle = '#ffe066';
        drawStar(cx + 22, cy - 26, 13);
        ctx.fill();
      }
      ctx.restore();

      // 浮動回饋文字
      pops.forEach(p => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.font = '900 24px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#1b2230';
        ctx.strokeText(p.text, Math.max(95, Math.min(W - 95, p.x)), p.y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, Math.max(95, Math.min(W - 95, p.x)), p.y);
        ctx.restore();
      });

      ctx.restore();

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
        const moveSpd = 380;
        if (keys.left) player.x -= moveSpd * dt;
        if (keys.right) player.x += moveSpd * dt;
        player.x = Math.max(40, Math.min(W - 46, player.x));

        spawnAcc += dt;
        if (spawnAcc >= SPAWN_INTERVAL) {
          spawnAcc = 0;
          spawnDrop();
        }

        // 更新掉落糖果（掉出畫面不扣分）
        for (let i = drops.length - 1; i >= 0; i--) {
          drops[i].y += drops[i].vy * dt;
          if (drops[i].y - drops[i].h / 2 > H + 12) drops.splice(i, 1);
        }

        // 更新子彈與碰撞檢測
        for (let bi = bullets.length - 1; bi >= 0; bi--) {
          const b = bullets[bi];
          b.y += b.vy * dt;
          if (b.y < -20) { bullets.splice(bi, 1); continue; }

          let hit = false;
          for (let di = drops.length - 1; di >= 0; di--) {
            const d = drops[di];
            if (Math.abs(b.x - d.x) <= d.w / 2 + 12 && Math.abs(b.y - d.y) <= d.h / 2 + 12) {
              hit = true;
              bullets.splice(bi, 1);
              drops.splice(di, 1);

              if (d.val === target) {
                correct++;
                spawnEasterEggFx(d.x, d.y);
                pops.push({ x: d.x, y: d.y - 22, text: `🥚🌈 彩蛋！${d.text}=${d.val}`, color: '#ffe066', alpha: 1 });
                battle.hitBoss();
                App.confetti(28);
                updateHud();
                if (battle.isBossDead()) {
                  ended = true;
                  drops = [];
                  endTimer = setTimeout(finish, 900);
                } else {
                  pickTarget();
                }
              } else {
                mistakes++;
                spawnBombFx(d.x, d.y);
                pops.push({ x: d.x, y: d.y - 22, text: `💣💥 碰！${d.text}=${d.val}`, color: '#ff6b6b', alpha: 1 });
                battle.hitHero();
                updateHud();
                if (battle.isHeroDead()) {
                  ended = true;
                  drops = [];
                  endTimer = setTimeout(finish, 900);
                }
              }
              break;
            }
          }
          if (hit && ended) break;
        }
      }

      // 更新特效粒子與衝擊波
      rings.forEach(rg => { rg.r += 220 * dt; rg.alpha -= dt * 2.2; });
      rings = rings.filter(rg => rg.alpha > 0);

      fxList.forEach(p => {
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.kind !== 'smoke') p.vy += 260 * dt;
        if (p.vrot) p.rot += p.vrot * dt;
        p.alpha -= dt * (p.kind === 'smoke' ? 1.4 : 1.15);
      });
      fxList = fxList.filter(p => p.alpha > 0);

      pops.forEach(p => { p.y -= 44 * dt; p.alpha -= dt * 1.1; });
      pops = pops.filter(p => p.alpha > 0);

      drawScene();
      rafId = requestAnimationFrame(loop);
    }

    function movePlayerToClientX(clientX) {
      if (ended || paused) return;
      const rect = canvas.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * W - 20;
      player.x = Math.max(40, Math.min(W - 46, x));
    }

    let lastTapTime = 0, lastTapX = 0, lastTapY = 0;
    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      pointerActive = true;
      movePlayerToClientX(e.clientX);
      const now = performance.now();
      const dist = Math.hypot(e.clientX - lastTapX, e.clientY - lastTapY);
      if (now - lastTapTime <= 340 && dist <= 48) {
        fireBullet();
        lastTapTime = 0; // 重置避免三連點連發兩槍
      } else {
        lastTapTime = now;
        lastTapX = e.clientX;
        lastTapY = e.clientY;
      }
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
      else if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); fireBullet(); }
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
        ? { emoji: '💣', title: `被 LV.${monster.tier} ${monster.zh} 打敗了！` }
        : { emoji: '🏆', title: `神槍手大勝利！打倒 LV.${monster.tier} ${monster.zh}！` };
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `射中 ${correct} / ${battle.bossMaxHp()} 題（射錯 ${mistakes} 次・剩餘 ${battle.heroHp()} ❤️）`,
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
      el('div', { class: 'ninja-tip' }, '🎯 拖曳畫面移動瞄準，在畫面上「連點兩下」或按下方「🔫 開火！」即可射擊！')
    ], { title: `${App.levelTitle()}｜算式海賊王` });

    App.onCleanup(() => {
      cancelAnimationFrame(rafId);
      clearTimeout(endTimer);
      window.removeEventListener('pointerup', endPtr);
      window.removeEventListener('pointercancel', endPtr);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    });
  }

  /* ==================== 🔨 算式打地鼠（九宮格・隨機冒出・答對打扁・答錯嘲笑/噴口水/丟土塊） ==================== */
  const MOLE_SVG = (mood = 'normal') => window.svg3dImg(
      mood === 'squished' ? 'mole-squished' : mood === 'laugh' ? 'mole-laugh' :
      mood === 'spit' ? 'mole-spit' : mood === 'mud' ? 'mole-angry' : 'mole-normal', 'mole-3d');;

  function launchScreenPrank(type, sourceEl) {
    const rect = sourceEl.getBoundingClientRect();
    const sx = rect.left + rect.width / 2;
    const sy = rect.top + rect.height / 2;
    const count = type === 'spit' ? 5 : 3;
    for (let i = 0; i < count; i++) {
      const fx = el('div', {
        class: type === 'spit' ? 'mole-fx-spit' : 'mole-fx-mud'
      }, type === 'spit' ? '💦' : '🟤');
      const ox = (i - (count - 1) / 2) * (type === 'spit' ? 58 : 76) + rand(-22, 22);
      const oy = (type === 'spit' ? -20 : -40) + rand(-40, 45);
      fx.style.left = `${sx}px`;
      fx.style.top = `${sy}px`;
      fx.style.setProperty('--dx', `${ox}px`);
      fx.style.setProperty('--dy', `${oy}px`);
      document.body.appendChild(fx);
      setTimeout(() => fx.remove(), 950);
    }
  }

  const WRONG_REACTIONS = [
    { mood: 'laugh', bubble: '略略略～🤪',   msg: '地鼠吐舌頭嘲笑你「略略略～🤪」' },
    { mood: 'laugh', bubble: '哈哈敲錯啦！', msg: '地鼠笑到東倒西歪「哈哈敲錯啦！」' },
    { mood: 'spit',  bubble: '呸呸呸～💦',   msg: '地鼠居然朝你大噴口水「呸呸呸～💦」' },
    { mood: 'mud',   bubble: '接招！大土塊！', msg: '地鼠抓起大土塊朝你丟過來了！💥' }
  ];

  function makeWhackExpr(level) {
    if (level === 'k') {
      if (Math.random() < 0.55) {
        const a = rand(1, 10), b = rand(1, Math.min(10, 20 - a));
        return { text: `${a} + ${b}`, ans: a + b };
      }
      const a = rand(3, 20), b = rand(1, a - 1);
      return { text: `${a} − ${b}`, ans: a - b };
    }
    if (level === 'g12') {
      const r = Math.random();
      if (r < 0.35) {
        const a = rand(5, 30), b = rand(2, Math.min(20, 50 - a));
        return { text: `${a} + ${b}`, ans: a + b };
      }
      if (r < 0.7) {
        const a = rand(12, 50), b = rand(3, a - 2);
        return { text: `${a} − ${b}`, ans: a - b };
      }
      const a = [2, 3, 5][rand(0, 2)], b = rand(2, 9);
      return { text: `${a} × ${b}`, ans: a * b };
    }
    const r = Math.random();
    if (r < 0.28) {
      const a = rand(15, 65), b = rand(8, 100 - a);
      return { text: `${a} + ${b}`, ans: a + b };
    }
    if (r < 0.56) {
      const a = rand(30, 99), b = rand(9, a - 5);
      return { text: `${a} − ${b}`, ans: a - b };
    }
    if (r < 0.82) {
      const a = rand(3, 9), b = rand(3, 9);
      return { text: `${a} × ${b}`, ans: a * b };
    }
    const b = rand(2, 9), q = rand(2, 9);
    return { text: `${b * q} ÷ ${b}`, ans: q };
  }

  function makeExprForAnswer(target, level) {
    for (let tries = 0; tries < 40; tries++) {
      if (level === 'k') {
        if (Math.random() < 0.6 && target >= 2) {
          const a = rand(1, target - 1);
          return `${a} + ${target - a}`;
        }
        const b = rand(1, Math.max(1, 20 - target));
        if (target + b <= 20) return `${target + b} − ${b}`;
      } else if (level === 'g12') {
        const r = Math.random();
        if (r < 0.35 && target >= 6 && target % 2 === 0 && target / 2 <= 9) return `2 × ${target / 2}`;
        if (r < 0.5 && target >= 9 && target % 3 === 0 && target / 3 <= 9) return `3 × ${target / 3}`;
        if (r < 0.75 && target >= 4) {
          const a = rand(1, target - 1);
          return `${a} + ${target - a}`;
        }
        const b = rand(2, 15);
        return `${target + b} − ${b}`;
      } else {
        const r = Math.random();
        if (r < 0.4) {
          const divs = [];
          for (let d = 2; d <= 9; d++) if (target % d === 0 && target / d >= 2 && target / d <= 9) divs.push(d);
          if (divs.length) {
            const d = divs[rand(0, divs.length - 1)];
            return `${d} × ${target / d}`;
          }
        }
        if (r < 0.65 && target >= 2 && target <= 12) {
          const b = rand(2, 9);
          return `${target * b} ÷ ${b}`;
        }
        if (r < 0.85 && target >= 10) {
          const a = rand(3, target - 3);
          return `${a} + ${target - a}`;
        }
        const b = rand(4, 25);
        return `${target + b} − ${b}`;
      }
    }
    return target >= 2 ? `1 + ${target - 1}` : `${target + 1} − 1`;
  }

  function startWhackMath() {
    const level = App.state.level;
    const battle = App.createBattle();
    const monster = battle.monster();
    const partnerSlow = !!(battle.partner && battle.partner() && battle.partner().timeBonus > 0);
    let hourglassBonusUntil = 0;
    if (battle.setHourglassFn) {
      battle.setHourglassFn((sec) => { hourglassBonusUntil = Date.now() + sec * 1000; });
    }
    const minStay = (level === 'k' ? 2100 : (level === 'g12' ? 1750 : 1500)) + (partnerSlow ? 500 : 0);
    const maxStay = (level === 'k' ? 3000 : (level === 'g12' ? 2500 : 2100)) + (partnerSlow ? 700 : 0);
    const maxConcurrent = level === 'k' ? 2 : (level === 'g12' ? 3 : 3);

    let correct = 0, mistakes = 0, ended = false, qLocked = false;
    let spawnTimer = null, nextTimer = null;
    let currentQ = null; // { isExprMode, ans, rightLabel, modeLabel, prompt }

    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $modeTag = el('span', { class: 'whack-mode-tag' });
    const $promptVal = el('div', { class: 'whack-prompt-val' });
    const $promptBar = el('div', { class: 'whack-prompt-bar' }, $modeTag, $promptVal,
      ollieSpeakBtn(level, () => (currentQ && currentQ.speech)
        || '看上面的算式，敲答案正確的地鼠！'));
    const $fb = el('div');

    // 9 個地鼠洞
    const holes = [];
    const $grid = el('div', { class: 'whack-grid' });
    for (let i = 0; i < 9; i++) {
      const $bubble = el('div', { class: 'mole-bubble' });
      const $sign = el('div', { class: 'mole-sign' });
      const $moleImg = el('div', { class: 'mole-img', html: MOLE_SVG('normal') });
      const $mole = el('button', { class: 'mole-actor', 'aria-label': '打地鼠' }, $bubble, $sign, $moleImg);
      const $hole = el('div', { class: 'whack-hole' },
        el('div', { class: 'hole-rim-back' }),
        el('div', { class: 'hole-mask' }, $mole),
        el('div', { class: 'hole-rim-front' })
      );
      const hObj = { idx: i, $hole, $mole, $bubble, $sign, $moleImg, active: false, busy: false, isRight: false, label: '', hideTimer: null };
      $mole.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        whackHole(hObj);
      });
      holes.push(hObj);
      $grid.appendChild($hole);
    }

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $score.textContent = `🔨 打中 ${correct} / ${battle.bossMaxHp()} 隻`;
    }

    function hideHole(h) {
      clearTimeout(h.hideTimer);
      h.hideTimer = null;
      h.active = false;
      h.busy = false;
      h.isRight = false;
      h.$bubble.classList.remove('show');
      h.$mole.classList.remove('up', 'bonked', 'laughing');
    }

    function hideAllMoles() {
      holes.forEach(hideHole);
    }

    function makeQuestion() {
      // Ollie（大班）固定「看算式打答案」，降低難度
      const isExprMode = level === 'k' ? true : (Math.random() < 0.5);
      const q = makeWhackExpr(level);
      if (isExprMode) {
        return {
          isExprMode: true,
          ans: q.ans,
          rightLabel: String(q.ans),
          modeLabel: '🔨 看算式・敲「正確答案」的地鼠！（答對才換題）',
          prompt: `${q.text} ＝ ？`,
          speech: `看算式，敲正確答案的地鼠！${eqSpeech(q.text)}`
        };
      }
      return {
        isExprMode: false,
        ans: q.ans,
        rightLabel: makeExprForAnswer(q.ans, level),
        modeLabel: '🔨 看數字・敲「算起來等於它」的地鼠！（答對才換題）',
        prompt: String(q.ans),
        speech: `看數字 ${q.ans}，敲算起來等於它的地鼠！`
      };
    }

    function makeWrongLabel(q) {
      if (q.isExprMode) {
        const spread = level === 'k' ? 5 : 9;
        for (let tries = 0; tries < 25; tries++) {
          let w = q.ans + rand(1, spread) * (Math.random() < 0.5 ? 1 : -1);
          if (w < 0) w = q.ans + rand(1, spread);
          if (level === 'k' && w > 20) w = Math.max(0, q.ans - rand(1, 5));
          if (w !== q.ans) return String(w);
        }
        return String(q.ans + 1);
      }
      for (let tries = 0; tries < 30; tries++) {
        const wq = makeWhackExpr(level);
        if (wq.ans !== q.ans) return wq.text;
      }
      return `${q.ans} + 1`;
    }

    function popRandomMole() {
      if (ended || qLocked || !currentQ) return;
      const activeCount = holes.filter(h => h.active || h.busy).length;
      if (activeCount < maxConcurrent) {
        const free = holes.filter(h => !h.active && !h.busy);
        if (free.length > 0) {
          const h = free[rand(0, free.length - 1)];
          const hasRightUp = holes.some(x => x.active && x.isRight);
          // 場上若沒有正確地鼠，提高出現機率（約 48%），讓玩家不會等太久
          const isRight = !hasRightUp && Math.random() < 0.48;
          h.isRight = isRight;
          h.label = isRight ? currentQ.rightLabel : makeWrongLabel(currentQ);
          h.active = true;
          h.busy = false;
          h.$bubble.textContent = '';
          h.$bubble.classList.remove('show');
          h.$sign.textContent = h.label;
          h.$moleImg.innerHTML = MOLE_SVG('normal');
          h.$mole.classList.remove('bonked', 'laughing');
          // 強制重繪後彈出
          void h.$mole.offsetWidth;
          h.$mole.classList.add('up');

          const stayMs = rand(minStay, maxStay) + (Date.now() < hourglassBonusUntil ? 1000 : 0);
          h.hideTimer = setTimeout(() => {
            if (!h.busy && !ended && !qLocked) hideHole(h);
          }, stayMs);
        }
      }
      spawnTimer = setTimeout(popRandomMole, rand(420, 820));
    }

    function startQuestion() {
      clearTimeout(spawnTimer);
      clearTimeout(nextTimer);
      if (ended) return;
      qLocked = false;
      $fb.innerHTML = '';
      hideAllMoles();

      currentQ = makeQuestion();
      $modeTag.textContent = currentQ.modeLabel;
      $promptVal.textContent = currentQ.prompt;

      // 立刻隨機冒出第一隻地鼠，接著錯開隨機冒出！
      popRandomMole();
    }

    function whackHole(h) {
      if (ended || qLocked || !h.active || h.busy) return;
      clearTimeout(h.hideTimer);
      if (h.isRight) {
        qLocked = true;
        h.active = false;
        h.busy = true;
        clearTimeout(spawnTimer);
        correct++;
        // 把其他無關地鼠縮回去，聚焦這隻被敲暈的地鼠！
        holes.forEach(other => { if (other !== h) hideHole(other); });
        h.$moleImg.innerHTML = MOLE_SVG('squished');
        h.$bubble.textContent = '💥 啪滋！扁掉了！';
        h.$bubble.classList.add('show');
        h.$mole.classList.add('bonked');
        battle.hitBoss();
        App.confetti(28);
        updateHud();
        $fb.innerHTML = '';
        $fb.appendChild(el('div', { class: 'feedback good' }, `🔨 咚！！把正確地鼠「${h.label}」打成大餅啦！換下一題！`));

        if (battle.isBossDead()) {
          ended = true;
          nextTimer = setTimeout(finish, 1250);
        } else {
          nextTimer = setTimeout(startQuestion, 1300);
        }
      } else {
        // 敲錯：隨機「嘲笑 / 噴口水 / 朝玩家丟大土塊」！
        h.active = false;
        h.busy = true;
        mistakes++;
        const rx = WRONG_REACTIONS[rand(0, WRONG_REACTIONS.length - 1)];
        h.$moleImg.innerHTML = MOLE_SVG(rx.mood);
        h.$bubble.textContent = rx.bubble;
        h.$bubble.classList.add('show');
        h.$mole.classList.add('laughing');
        if (rx.mood === 'spit' || rx.mood === 'mud') {
          launchScreenPrank(rx.mood, h.$mole);
        }
        battle.hitHero();
        updateHud();
        $fb.innerHTML = '';
        $fb.appendChild(el('div', { class: 'feedback bad' },
          `${rx.msg} 被 ${monster.zh} 咬一口 (-${battle.bossAtk()} ❤️)`));

        if (battle.isHeroDead()) {
          ended = true;
          clearTimeout(spawnTimer);
          nextTimer = setTimeout(finish, 1150);
        } else {
          h.hideTimer = setTimeout(() => {
            if (!ended) hideHole(h);
          }, 1150);
        }
      }
    }

    function finish() {
      clearTimeout(spawnTimer);
      clearTimeout(nextTimer);
      hideAllMoles();
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `被 LV.${monster.tier} ${monster.zh} 打敗了！` }
        : { emoji: '🏆', title: `打地鼠王者！打倒 LV.${monster.tier} ${monster.zh}！` };
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `打中 ${correct} / ${battle.bossMaxHp()} 隻（敲錯 ${mistakes} 次・剩餘 ${battle.heroHp()} ❤️）`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: startWhackMath
      });
    }

    updateHud();
    App.setScreen([
      el('div', { class: 'hud' }, $progress, $score),
      battle.el,
      $promptBar,
      $grid,
      $fb
    ], { title: `${App.levelTitle()}｜算式打地鼠` });

    startQuestion();
    App.onCleanup(() => {
      ended = true;
      clearTimeout(spawnTimer);
      clearTimeout(nextTimer);
      hideAllMoles();
    });
  }

  /* ==================== ⚖️ 天秤比大小（Vic 專屬：分數與小數大小比較） ==================== */
  const SCALE_WEIGHTS = [
    { label: '1/10', num: 1, den: 10, val: 0.1,  kind: 'frac', alt: '0.1' },
    { label: '1/5',  num: 1, den: 5,  val: 0.2,  kind: 'frac', alt: '0.2' },
    { label: '1/4',  num: 1, den: 4,  val: 0.25, kind: 'frac', alt: '0.25' },
    { label: '3/10', num: 3, den: 10, val: 0.3,  kind: 'frac', alt: '0.3' },
    { label: '2/5',  num: 2, den: 5,  val: 0.4,  kind: 'frac', alt: '0.4' },
    { label: '1/2',  num: 1, den: 2,  val: 0.5,  kind: 'frac', alt: '0.5' },
    { label: '3/5',  num: 3, den: 5,  val: 0.6,  kind: 'frac', alt: '0.6' },
    { label: '7/10', num: 7, den: 10, val: 0.7,  kind: 'frac', alt: '0.7' },
    { label: '3/4',  num: 3, den: 4,  val: 0.75, kind: 'frac', alt: '0.75' },
    { label: '4/5',  num: 4, den: 5,  val: 0.8,  kind: 'frac', alt: '0.8' },
    { label: '9/10', num: 9, den: 10, val: 0.9,  kind: 'frac', alt: '0.9' },
    { label: '5/4',  num: 5, den: 4,  val: 1.25, kind: 'frac', alt: '1.25' },
    { label: '3/2',  num: 3, den: 2,  val: 1.5,  kind: 'frac', alt: '1.5' },
    { label: '1/8',  num: 1, den: 8,  val: 0.125, kind: 'frac', alt: '0.125' },
    { label: '3/8',  num: 3, den: 8,  val: 0.375, kind: 'frac', alt: '0.375' },
    { label: '5/8',  num: 5, den: 8,  val: 0.625, kind: 'frac', alt: '0.625' },
    { label: '0.1',  val: 0.1,  kind: 'dec', alt: '1/10' },
    { label: '0.2',  val: 0.2,  kind: 'dec', alt: '1/5' },
    { label: '0.25', val: 0.25, kind: 'dec', alt: '1/4' },
    { label: '0.3',  val: 0.3,  kind: 'dec', alt: '3/10' },
    { label: '0.35', val: 0.35, kind: 'dec', alt: '7/20' },
    { label: '0.4',  val: 0.4,  kind: 'dec', alt: '2/5' },
    { label: '0.45', val: 0.45, kind: 'dec', alt: '9/20' },
    { label: '0.5',  val: 0.5,  kind: 'dec', alt: '1/2' },
    { label: '0.55', val: 0.55, kind: 'dec', alt: '11/20' },
    { label: '0.6',  val: 0.6,  kind: 'dec', alt: '3/5' },
    { label: '0.65', val: 0.65, kind: 'dec', alt: '13/20' },
    { label: '0.7',  val: 0.7,  kind: 'dec', alt: '7/10' },
    { label: '0.75', val: 0.75, kind: 'dec', alt: '3/4' },
    { label: '0.8',  val: 0.8,  kind: 'dec', alt: '4/5' },
    { label: '0.85', val: 0.85, kind: 'dec', alt: '17/20' },
    { label: '0.9',  val: 0.9,  kind: 'dec', alt: '9/10' },
    { label: '1.2',  val: 1.2,  kind: 'dec', alt: '6/5' },
    { label: '1.25', val: 1.25, kind: 'dec', alt: '5/4' },
    { label: '1.5',  val: 1.5,  kind: 'dec', alt: '3/2' },
    { label: '0.15', val: 0.15, kind: 'dec', alt: '3/20' }
  ];

  function fmtWeightHtml(w) {
    if (w.kind === 'frac') {
      return `<span class="frac-stack"><span class="frac-num">${w.num}</span><span class="frac-bar"></span><span class="frac-den">${w.den}</span></span>`;
    }
    return `<span class="dec-text">${w.label}</span>`;
  }

  function startScaleMath() {
    // 3D 素材預載；DOM 無法逐幀切換，未載入的題目先用原手繪天秤，載入後下一題自動換 3D
    const SCALE_3D_KEYS = ['scale-bg', 'scale-beam', 'scale-base', 'scale-weight-gold',
      'scale-weight-iron', 'scale-mystery', 'scale-ruler', 'scale-beaker'];
    if (window.svg3dImage) SCALE_3D_KEYS.forEach(k => window.svg3dImage(k));
    const scale3dReady = () => !!(window.svg3dImg && window.SVG3D_DATA &&
      SCALE_3D_KEYS.every(k => window.SVG3D_DATA[k]));
    // svg3dImg 只吃 class，尺寸靠注入 inline style
    const sImg = (key, style) => window.svg3dImg(key, 'scale-3d-img').replace('<img ', `<img style="${style}" `);
    // 砝碼圖＋數值疊加在空白面上（position:relative 容器）
    const weight3dHtml = (w, key, h) => {
      const gold = key === 'scale-weight-gold';
      const fs = w.kind === 'frac' ? 15 : (w.kind === 'unit' ? 13 : 17);
      return `<span style="position:relative;display:inline-block;height:${h}px;line-height:0">`
        + sImg(key, `height:${h}px;width:auto;display:block;margin:0 auto;filter:drop-shadow(0 4px 5px rgba(0,0,0,0.4))`)
        + `<span style="position:absolute;left:50%;top:${gold ? 67 : 65}%;transform:translate(-50%,-50%);`
        + `width:88px;text-align:center;line-height:1.15;font-size:${fs}px;font-weight:900;`
        + `color:${gold ? '#4a2c00' : '#1b2230'};text-shadow:0 1px 0 rgba(255,255,255,0.6)">${fmtWeightHtml(w)}</span></span>`;
    };
    // 神秘寶箱＋？
    const mystery3dHtml = () =>
      `<span style="position:relative;display:inline-block;width:86px;line-height:0">`
      + sImg('scale-mystery', 'width:86px;height:auto;display:block;filter:drop-shadow(0 4px 5px rgba(0,0,0,0.4))')
      + `<span style="position:absolute;left:50%;top:54%;transform:translate(-50%,-50%);`
      + `font-size:30px;font-weight:900;color:#ffe066;text-shadow:0 2px 0 #1b2230,0 0 8px rgba(0,0,0,0.55)">？</span></span>`;

    const battle = App.createBattle();
    const monster = battle.monster();
    let correct = 0, mistakes = 0, ended = false, locked = false, nextTimer = null;
    const scaleHistory = [];

    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $body = el('div');

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $score.textContent = `⚖️ 答對 ${correct} / ${battle.bossMaxHp()} 題`;
    }

    function buildUnitRound(cat) {
      // cat: 'length' | 'weight' | 'volume'
      const knownSide = Math.random() < 0.5 ? 'left' : 'right';
      const rel = Math.random() < 0.5 ? 'equal' : (Math.random() < 0.5 ? 'heavier' : 'lighter');
      const askSideZh = knownSide === 'left' ? '右邊' : '左邊';

      let knownLabel = '', knownVal = 0, bigUnit = '', smallUnit = '', factor = 100, rule = '', icon = '⚖️';
      const toSmall = Math.random() < 0.7; // 多數題目由大單位換小單位（較符合三年級課綱），30% 反向挑戰

      if (cat === 'length') {
        icon = '📏'; bigUnit = '公尺'; smallUnit = '公分'; factor = 100;
        rule = '1 公尺 ＝ 100 公分';
        const mVals = [1, 2, 3, 4, 5, 6, 7, 8, 9, 1.5, 2.5, 3.5, 0.5, 1.2, 2.4, 3.8];
        const m = mVals[rand(0, mVals.length - 1)];
        const cm = Math.round(m * 100);
        if (toSmall) {
          knownLabel = `${m} 公尺`;
          knownVal = cm;
        } else {
          knownLabel = `${cm} 公分`;
          knownVal = cm;
        }
      } else if (cat === 'weight') {
        icon = '⚖️'; bigUnit = '公斤'; smallUnit = '公克'; factor = 1000;
        rule = '1 公斤 ＝ 1000 公克';
        const kgVals = [1, 2, 3, 4, 5, 6, 1.5, 2.5, 3.5, 0.5, 1.2, 2.3, 0.8, 4.5];
        const kg = kgVals[rand(0, kgVals.length - 1)];
        const g = Math.round(kg * 1000);
        if (toSmall) {
          knownLabel = `${kg} 公斤`;
          knownVal = g;
        } else {
          knownLabel = `${g} 公克`;
          knownVal = g;
        }
      } else {
        icon = '🥛'; bigUnit = '公升'; smallUnit = '毫升'; factor = 1000;
        rule = '1 公升 ＝ 1000 毫升';
        const lVals = [1, 2, 3, 4, 5, 1.5, 2.5, 3.5, 0.5, 1.2, 2.4, 0.6, 0.75, 1.25];
        const lv = lVals[rand(0, lVals.length - 1)];
        const ml = Math.round(lv * 1000);
        if (toSmall) {
          knownLabel = `${lv} 公升`;
          knownVal = ml;
        } else {
          knownLabel = `${ml} 毫升`;
          knownVal = ml;
        }
      }

      const fmtOpt = (valInSmall) => {
        if (toSmall) return { label: `${valInSmall} ${smallUnit}`, val: valInSmall, kind: 'unit' };
        const bigVal = Math.round((valInSmall / factor) * 1000) / 1000;
        return { label: `${bigVal} ${bigUnit}`, val: valInSmall, kind: 'unit' };
      };

      // 長度最小已知值是 0.5 公尺＝50 公分：步距必須有比 50 小的，
      // 否則「比較輕」時所有候選都 ≥50 公分、沒有正解（舊 bug）。
      const stepList = cat === 'length'
        ? [-300, -200, -100, -50, -40, -30, -20, -10, 10, 20, 30, 40, 50, 100, 200, 300, 400]
        : [-2000, -1500, -1000, -500, -200, 200, 500, 1000, 1500, 2000];
      const matches = (v) => {
        if (v <= 0) return false;
        if (rel === 'equal') return v === knownVal;
        if (rel === 'heavier') return v > knownVal;
        return v < knownVal;
      };

      // 正確選項（若比大／比小，從合理差值挑一個；若相等，直接用 exact value）
      let rightVal = knownVal;
      if (rel !== 'equal') {
        const cands = stepList.map(d => knownVal + d).filter(matches);
        // 保底也必須真的符合關係：比較輕就取已知值的一半（>0 且 <已知值），
        // 不可取等值，否則會出現「50 公分 ＜ 0.5 公尺」這種假敘述又無正解。
        rightVal = cands.length ? cands[rand(0, cands.length - 1)]
          : (rel === 'heavier' ? knownVal + factor / 2
            : Math.max(1, Math.floor(knownVal / 2)));
      }
      const rightOpt = fmtOpt(rightVal);

      // 干擾選項（保證皆「不符合」目前天秤關係，包含常見位數陷阱如 ×10 / ÷10！）
      const trapVals = [];
      if (rel === 'equal') {
        trapVals.push(knownVal * 10, Math.round(knownVal / 10), knownVal + factor, knownVal - factor, knownVal + factor / 2, knownVal - factor / 2);
      } else {
        trapVals.push(knownVal);
        stepList.forEach(d => trapVals.push(knownVal + d));
      }
      const used = new Set([rightVal]);
      const wrongOpts = [];
      for (const tv of shuffle(trapVals)) {
        if (wrongOpts.length >= 3) break;
        if (tv > 0 && !matches(tv) && !used.has(tv)) {
          used.add(tv);
          wrongOpts.push(fmtOpt(tv));
        }
      }
      // 保底湊滿 3 個干擾項：往「不符合關係」的方向逐格走，保證終止。
      // （舊寫法比較重且已知值很小時 fb 會卡在同一個值無限迴圈。）
      // 已知值最小 50（長度）／500（重量、容量），unitStep 分別 10／100，
      // 往下至少有 4 個正值可用；往上則永遠有新值。
      const unitStep = factor / 10;
      for (let k = 1; wrongOpts.length < 3 && k <= 40; k++) {
        const fb = rel === 'heavier' ? knownVal - k * unitStep : knownVal + k * unitStep;
        if (fb > 0 && !used.has(fb) && !matches(fb)) {
          used.add(fb);
          wrongOpts.push(fmtOpt(fb));
        }
      }

      let tiltDeg = 0;
      if (rel === 'heavier') tiltDeg = knownSide === 'left' ? 13 : -13;
      else if (rel === 'lighter') tiltDeg = knownSide === 'left' ? -13 : 13;

      const hintTxt = rel === 'equal'
        ? `${icon} 要維持平衡！${askSideZh}要放和「${knownLabel}」一樣的${cat === 'length' ? '長度' : (cat === 'weight' ? '重量' : '容量')}！`
        : (rel === 'heavier'
          ? `${icon} ${askSideZh}比較重！請放比「${knownLabel}」更大的數值`
          : `${icon} ${askSideZh}比較輕！請放比「${knownLabel}」更小的數值`);

      return {
        cat,
        known: { label: knownLabel, val: knownVal, kind: 'unit' },
        knownSide, rel, tiltDeg, hintTxt,
        rightOpt,
        opts: shuffle([rightOpt, ...wrongOpts]),
        note: `${rule}！${knownLabel} ＝ ${fmtOpt(knownVal).label}`
      };
    }

    function buildRound() {
      const cat = ['fracDec', 'length', 'weight', 'volume'][rand(0, 3)];
      if (cat !== 'fracDec') return buildUnitRound(cat);

      // 隨機決定已知砝碼在左邊還是右邊，以及天秤關係（< 較輕、> 較重、= 一樣重）
      const knownSide = Math.random() < 0.5 ? 'left' : 'right';
      const rel = ['heavier', 'lighter', 'equal'][rand(0, 2)]; // 未知側相對於已知側的關係
      // 已知值範圍要保證「正解＋3 個干擾」都湊得滿 4 個選項：
      // 比較輕時已知值若為 1.25，≥它的不同數值只剩 1.25／1.5，
      // 干擾項湊不滿 3 個（舊 bug：只剩 3 個選項）；比較重同理下限拉到 0.3。
      const knownPool = SCALE_WEIGHTS.filter(w =>
        rel === 'equal' ? w.alt && SCALE_WEIGHTS.some(x => x.kind !== w.kind && Math.abs(x.val - w.val) < 1e-6)
          : rel === 'lighter' ? (w.val >= 0.2 && w.val <= 0.9)
          : (w.val >= 0.3 && w.val <= 1.25)
      );
      const known = knownPool[rand(0, knownPool.length - 1)];
      // 優先跨格式比較（已知分數 → 選項小數；已知小數 → 選項分數），訓練換算！
      const targetKind = known.kind === 'frac' ? 'dec' : 'frac';
      const crossPool = SCALE_WEIGHTS.filter(w => w.kind === targetKind);

      const matchesRel = (cand) => {
        if (rel === 'heavier') return cand.val > known.val + 1e-6;
        if (rel === 'lighter') return cand.val < known.val - 1e-6;
        return Math.abs(cand.val - known.val) < 1e-6;
      };

      const rightCandidates = crossPool.filter(matchesRel);
      const rightOpt = rightCandidates.length
        ? rightCandidates[rand(0, rightCandidates.length - 1)]
        : SCALE_WEIGHTS.filter(w => w.label !== known.label && matchesRel(w))[0];

      // 產生 3 個明確「不符合關係」的干擾選項（確保唯一正解！）
      const wrongPool = shuffle(crossPool.filter(w => !matchesRel(w)));
      const wrongOpts = [];
      const usedVals = new Set([rightOpt.val]);
      for (const cand of wrongPool) {
        if (wrongOpts.length >= 3) break;
        if (!usedVals.has(cand.val)) {
          usedVals.add(cand.val);
          wrongOpts.push(cand);
        }
      }
      if (wrongOpts.length < 3) {
        for (const cand of shuffle(SCALE_WEIGHTS.filter(w => !matchesRel(w)))) {
          if (wrongOpts.length >= 3) break;
          if (!usedVals.has(cand.val)) {
            usedVals.add(cand.val);
            wrongOpts.push(cand);
          }
        }
      }

      // 計算天秤傾斜角度：左重 → -13deg（左低右高）；右重 → +13deg；一樣重 → 0deg
      let tiltDeg = 0;
      if (rel === 'heavier') tiltDeg = knownSide === 'left' ? 13 : -13;
      else if (rel === 'lighter') tiltDeg = knownSide === 'left' ? -13 : 13;

      const askSideZh = knownSide === 'left' ? '右邊' : '左邊';
      const hintTxt = rel === 'heavier'
        ? `⚖️ ${askSideZh}比較重！請放「比它重」的砝碼`
        : (rel === 'lighter'
          ? `⚖️ ${askSideZh}比較輕！請放「比它輕」的砝碼`
          : `⚖️ 天秤保持平衡！請放「一樣重」的砝碼`);

      return {
        cat: 'fracDec',
        known, knownSide, rel, tiltDeg, hintTxt,
        rightOpt,
        opts: shuffle([rightOpt, ...wrongOpts]),
        note: `換算：${known.label} ＝ ${known.val}，${rightOpt.label} ＝ ${rightOpt.val}`
      };
    }

    function show() {
      clearTimeout(nextTimer);
      if (battle.isHeroDead() || battle.isBossDead()) return finish();
      locked = false;
      updateHud();
      $body.innerHTML = '';

      const r = buildRound();
      const cmpSym = r.rel === 'heavier' ? '＞' : (r.rel === 'lighter' ? '＜' : '＝');
      const histEntry = {
        q: `${r.hintTxt}（已知 ${r.known.label}）`,
        ans: `${r.rightOpt.label} ${cmpSym} ${r.known.label}`,
        tip: r.note || '',
        wrong: false
      };
      scaleHistory.push(histEntry);
      const $fb = el('div');

      const use3d = scale3dReady();
      // 3D 時吊盤內容只剩圖＋數值，原方塊底/框拿掉（inline 蓋過 class）
      const panStyle = use3d
        ? 'background:none;border:none;box-shadow:none;padding:0;min-width:0;min-height:0;overflow:visible'
        : null;
      const knownHtml = use3d ? weight3dHtml(r.known, 'scale-weight-gold', 64) : fmtWeightHtml(r.known);
      const mysteryHtml = use3d ? mystery3dHtml() : '？';
      const $leftPanContent = el('div', {
        class: r.knownSide === 'left' ? 'scale-weight known' : 'scale-weight mystery',
        style: panStyle,
        html: r.knownSide === 'left' ? knownHtml : mysteryHtml
      });
      const $rightPanContent = el('div', {
        class: r.knownSide === 'right' ? 'scale-weight known' : 'scale-weight mystery',
        style: panStyle,
        html: r.knownSide === 'right' ? knownHtml : mysteryHtml
      });

      const $unknownWeight = r.knownSide === 'left' ? $rightPanContent : $leftPanContent;

      const hideIf3d = use3d ? 'display:none' : null;
      // 吊盤在圖中位於錨點下方約 62px，傾斜時水平位移 sin(tilt)*62，吊掛內容反向補償對齊盤心
      const hangStyle = `transform:rotate(${-r.tiltDeg}deg)` + (use3d
        ? `;margin-left:${-46 - Math.round(Math.sin(r.tiltDeg * Math.PI / 180) * 62)}px` : '');
      const $beam = el('div', {
        class: 'scale-beam',
        style: `transform:rotate(${r.tiltDeg}deg)` + (use3d
          ? ';width:min(88%,340px);height:auto;background:none;border:none;box-shadow:none'
          : '')
      },
        use3d ? el('div', {
          style: 'line-height:0;pointer-events:none',
          html: sImg('scale-beam', 'display:block;width:100%;height:auto')
        }) : null,
        el('div', { class: 'scale-arm left', style: use3d ? 'left:17%' : null },
          el('div', { class: 'scale-hang', style: hangStyle },
            el('div', { class: 'scale-rope', style: hideIf3d }),
            $leftPanContent,
            el('div', { class: 'scale-pan', style: hideIf3d })
          )
        ),
        el('div', { class: 'scale-arm right', style: use3d ? 'right:17.8%' : null },
          el('div', { class: 'scale-hang', style: hangStyle },
            el('div', { class: 'scale-rope', style: hideIf3d }),
            $rightPanContent,
            el('div', { class: 'scale-pan', style: hideIf3d })
          )
        ),
        el('div', { class: 'scale-pivot', style: hideIf3d })
      );

      const THEME_META = {
        fracDec: { cls: 'theme-fracDec', tag: '👑 黃金分數小數天秤', icon: 'scale-weight-gold' },
        length:  { cls: 'theme-length',  tag: '📏 工匠木尺長度天秤', icon: 'scale-ruler' },
        weight:  { cls: 'theme-weight',  tag: '⚙️ 重裝鑄鐵重量磅秤', icon: 'scale-weight-iron' },
        volume:  { cls: 'theme-volume',  tag: '🧪 實驗室容量燒杯秤', icon: 'scale-beaker' }
      };
      const tm = THEME_META[r.cat] || THEME_META.fracDec;
      const aboveBg = use3d ? 'position:relative;z-index:1' : null;

      const $stage = el('div', {
        class: `scale-card ${tm.cls}`,
        style: use3d ? 'position:relative;overflow:hidden' : null
      },
        use3d ? el('div', {
          style: 'position:absolute;inset:0;z-index:0;pointer-events:none;line-height:0',
          html: sImg('scale-bg', 'width:100%;height:100%;object-fit:cover;display:block;opacity:0.5')
            + '<div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,16,48,0.30),rgba(10,16,48,0.52))"></div>'
        }) : null,
        el('div', {
          class: 'scale-theme-tag', style: aboveBg,
          html: (use3d ? sImg(tm.icon, 'height:26px;width:auto;vertical-align:-7px;margin-right:6px') : '') + tm.tag
        }),
        el('div', { class: 'scale-hint-badge', style: aboveBg }, r.hintTxt),
        el('div', {
          class: 'scale-arena',
          style: use3d ? 'position:relative;z-index:1;height:240px;padding-top:10px' : null
        },
          $beam,
          use3d ? el('div', {
            style: 'position:absolute;left:50%;top:54px;transform:translateX(-50%);z-index:1;pointer-events:none;line-height:0',
            html: sImg('scale-base', 'height:168px;width:auto;display:block')
          }) : el('div', { class: 'scale-base' })
        )
      );

      const $opts = el('div', { class: 'scale-opts' });
      r.opts.forEach(opt => {
        const btn = el('button', {
          class: 'scale-opt-btn',
          style: use3d ? 'padding:6px 4px' : null,
          html: use3d ? weight3dHtml(opt, 'scale-weight-iron', 58) : fmtWeightHtml(opt)
        });
        btn.addEventListener('click', () => {
          if (locked || ended || btn.disabled) return;
          if (opt === r.rightOpt) {
            locked = true;
            correct++;
            btn.classList.add('right');
            $opts.querySelectorAll('button').forEach(b => (b.disabled = true));
            $unknownWeight.className = 'scale-weight placed-win';
            $unknownWeight.innerHTML = use3d ? weight3dHtml(opt, 'scale-weight-iron', 64) : fmtWeightHtml(opt);
            battle.hitBoss();
            App.confetti(26);
            updateHud();

            const cmpSym = r.rel === 'heavier' ? '＞' : (r.rel === 'lighter' ? '＜' : '＝');
            const isDone = battle.isHeroDead() || battle.isBossDead();
            const goNext = () => {
              clearTimeout(nextTimer);
              if (isDone) return finish();
              show();
            };

            $fb.innerHTML = '';
            $fb.appendChild(el('div', { class: 'feedback good typo-result-box' },
              el('div', { class: 'typo-result-head' }, `🎉 放對了！${opt.label} ${cmpSym} ${r.known.label}！`),
              el('div', { class: 'typo-note' }, `💡 ${r.note}`)
            ));
            nextTimer = setTimeout(goNext, 1350);
          } else {
            mistakes++;
            histEntry.wrong = true;
            btn.classList.add('wrong');
            btn.disabled = true;
            battle.hitHero();
            updateHud();
            $fb.innerHTML = '';
            const wrongMsg = r.known.kind === 'unit'
              ? `😅 這個不對喔！${opt.label} 不符合題意（${r.note}），被 ${monster.zh} 咬一口 (-${battle.bossAtk()} ❤️)`
              : `😅 這個不對喔！${opt.label} ＝ ${opt.val}，已知砝碼 ${r.known.label} ＝ ${r.known.val}，被 ${monster.zh} 咬一口 (-${battle.bossAtk()} ❤️)`;
            $fb.appendChild(el('div', { class: 'feedback bad' }, wrongMsg));
            if (battle.isHeroDead()) {
              locked = true;
              nextTimer = setTimeout(finish, 1100);
            }
          }
        });
        $opts.appendChild(btn);
      });

      $body.append($stage, $opts, $fb);
    }

    function finish() {
      ended = true;
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `被 LV.${monster.tier} ${monster.zh} 打敗了！` }
        : { emoji: '🏆', title: `天秤大師！打倒 LV.${monster.tier} ${monster.zh}！` };
      const { extra, modal } = App.buildQuizReview(scaleHistory, '⚖️ 天秤比大小解析');
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `答對 ${correct} / ${battle.bossMaxHp()} 題（失誤 ${mistakes} 次・剩餘 ${battle.heroHp()} ❤️）`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: startScaleMath, extra, modal
      });
    }

    App.setScreen([el('div', { class: 'hud' }, $progress, $score), battle.el, $body],
      { title: `${App.levelTitle()}｜天秤比大小` });
    App.onCleanup(() => clearTimeout(nextTimer));
    show();
  }

  /* ==================== 🪨 深溝打蟲大戰（縱向深邃隧道・蟲子由上往下・1.5×大蟲） ==================== */
  function startTrenchBug() {
    if (window.svg3dImage) ['trench-bg', 'trench-spider', 'trench-scorpion', 'trench-centipede', 'trench-hero'].forEach(k => window.svg3dImage(k));
    const level = App.state.level;
    const battle = App.createBattle();
    const monster = battle.monster();
    const CW = 440, CH = 600;
    const HERO_X = CW / 2;
    const HERO_Y = 558;
    const WALL_L = 62;
    const WALL_R = CW - 62;
    const CAVE_Y = 54;
    const BARRICADE_Y = 512;
    const LANES = [132, 220, 308];
    const laneX = (lane, y) => { const t = Math.max(0, Math.min(1, (y - CAVE_Y) / (BARRICADE_Y - CAVE_Y))); const top = [178, 220, 262][lane], bot = [116, 220, 324][lane]; return top + (bot - top) * t; };

    let correct = 0, mistakes = 0, ended = false;
    let bugs = [];
    let rocks = [];
    let sparks = [];
    let pops = [];
    let spawnTimer = 0.2;
    let nextBugId = 1;
    let heroThrowUntil = 0;
    let heroAimAngle = 0;
    let hurtFlash = 0;
    let lastTime = performance.now();
    let rafId = null;
    let currentTargetId = null;
    let currentStoneVals = [];

    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $canvas = el('canvas', { class: 'trench-canvas', width: CW, height: CH });
    const ctx = $canvas.getContext('2d');
    // 同屏：舞台高度用 dvh 預算反推寬度（440×600），預留頂欄＋HUD＋壓縮後
    // 戰鬥列＋一列石頭＋提示的高度，石頭與蟲不用捲動就同屏。
    // 下限 240px 保蟲身上算式可讀（極矮視窗才會略需捲動）。
    const $stage = el('div', {
      class: 'trench-stage vertical',
      style: 'width:min(440px,100%,max(240px,calc((100dvh - 405px) * 0.7333)));margin:4px auto 6px'
    }, $canvas);
    // 石頭固定一列 6 顆（手機原本 3 欄兩列，把石頭推出視窗）
    const $stones = el('div', {
      class: 'trench-stones',
      style: 'grid-template-columns:repeat(6,1fr);gap:6px;max-width:560px;margin:0 auto 4px'
    });
    const $tip = el('div', {
      class: 'trench-tip',
      style: 'font-size:0.82rem;margin-bottom:2px'
    }, '🪨 選擇印有「正確答案」的石頭丟向最靠近你的害蟲！丟錯害蟲會暴怒加速喔！');

    // 預先產生左右岩壁凹凸點、地面石礫與火把位置
    const leftWallPts = [];
    const rightWallPts = [];
    for (let y = 0; y <= CH; y += 26) {
      leftWallPts.push({ x: WALL_L + Math.sin(y * 0.045) * 10 + ((y * 7) % 11) - 5, y });
      rightWallPts.push({ x: WALL_R + Math.cos(y * 0.04) * 10 + ((y * 13) % 11) - 5, y });
    }
    const torches = [
      { x: WALL_L + 4, y: 148 },
      { x: WALL_R - 4, y: 148 },
      { x: WALL_L + 4, y: 315 },
      { x: WALL_R - 4, y: 315 }
    ];
    const pebbles = [];
    for (let i = 0; i < 42; i++) {
      pebbles.push({
        x: WALL_L + 22 + ((i * 59) % (WALL_R - WALL_L - 44)),
        y: CAVE_Y + 34 + ((i * 47) % (BARRICADE_Y - CAVE_Y - 56)),
        r: 2 + (i % 4),
        c: i % 3 === 0 ? '#5c4b3a' : (i % 3 === 1 ? '#3f3328' : '#4a3d31')
      });
    }
    const motes = [];
    for (let i = 0; i < 16; i++) {
      motes.push({
        x: WALL_L + 20 + Math.random() * (WALL_R - WALL_L - 40),
        y: CAVE_Y + Math.random() * (BARRICADE_Y - CAVE_Y),
        r: 1.2 + Math.random() * 1.8,
        spd: 8 + Math.random() * 14,
        phase: Math.random() * Math.PI * 2
      });
    }

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $score.textContent = `🪨 消滅 ${correct} / ${battle.bossMaxHp()} 隻（失誤 ${mistakes}）`;
    }

    function maxBugsAllowed() { return 4; }

    function baseBugSpeed() {
      if (level === 'k') return 18 + monster.tier * 2.2;
      if (level === 'g12') return 22 + monster.tier * 2.8;
      return 26 + monster.tier * 3.4;
    }

    // 最靠近玩家（y 最大）的活害蟲優先鎖定
    function getFrontBug() {
      const alive = bugs.filter(b => !b.dead && !b.incoming);
      if (!alive.length) return null;
      return alive.reduce((best, b) => (b.y > best.y ? b : best), alive[0]);
    }

    function makeStoneOptions(targetBug) {
      if (!targetBug) return [];
      const set = new Set([targetBug.ans]);
      const spread = targetBug.ans > 25 ? 10 : 5;
      let guard = 0;
      while (set.size < 6 && guard++ < 220) {
        const delta = rand(1, spread) * (Math.random() < 0.5 ? -1 : 1);
        const cand = targetBug.ans + delta;
        if (cand >= 0 && (level !== 'k' || cand <= 20)) set.add(cand);
      }
      for (let v = 0; set.size < 6; v++) {
        const cand = targetBug.ans + v + 1;
        if (!set.has(cand)) set.add(cand);
      }
      return shuffle([...set]);
    }

    function renderStones(force) {
      const front = getFrontBug();
      if (!front) {
        currentTargetId = null;
        $stones.innerHTML = '';
        return;
      }
      if (!force && front.id === currentTargetId) return;
      currentTargetId = front.id;
      currentStoneVals = makeStoneOptions(front);
      $stones.innerHTML = '';
      currentStoneVals.forEach(val => {
        const btn = el('button', {
          type: 'button',
          class: 'stone-btn',
          style: 'min-height:54px;padding:6px 2px;font-size:1.35rem',
          onclick: () => throwStone(val, btn)
        }, String(val));
        $stones.appendChild(btn);
      });
    }

    function spawnBug() {
      const p = makeProblem(level);
      const kinds = ['spider', 'scorpion', 'centipede'];
      const kind = kinds[rand(0, 2)];
      const laneCounts = [0, 0, 0];
      bugs.forEach(b => { if (!b.dead) laneCounts[b.lane]++; });
      const minCount = Math.min(...laneCounts);
      const freeLanes = [0, 1, 2].filter(i => laneCounts[i] === minCount);
      const lane = freeLanes[rand(0, freeLanes.length - 1)];
      bugs.push({
        id: nextBugId++,
        kind,
        eq: p.text.replace(/\s+/g, ''),
        ans: p.answer,
        x: laneX(lane, CAVE_Y + 24),
        y: CAVE_Y + 24,
        lane,
        speed: baseBugSpeed() * (0.9 + Math.random() * 0.2),
        raged: false,
        rageTimer: 0,
        phase: Math.random() * Math.PI * 2,
        dead: false,
        incoming: false
      });
      renderStones(false);
    }

    function spawnSparks(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * 165;
        sparks.push({
          x, y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          r: 2.8 + Math.random() * 4.8,
          color,
          alpha: 1
        });
      }
    }

    function throwStone(val, btn) {
      if (ended) return;
      const target = getFrontBug();
      if (!target) return;
      const isRight = target.ans === val;

      heroThrowUntil = performance.now() + 320;
      heroAimAngle = Math.atan2(target.x - HERO_X, HERO_Y - target.y) * 0.35;
      rocks.push({
        sx: HERO_X,
        sy: HERO_Y - 22,
        tx: target.x,
        ty: target.y,
        t: 0,
        dur: 0.32,
        bugId: target.id,
        val,
        right: isRight
      });
      if (isRight) {
        target.incoming = true;
        btn.classList.add('thrown-good');
        setTimeout(() => btn.classList.remove('thrown-good'), 260);
        renderStones(true);
      } else {
        btn.classList.add('thrown-bad');
        setTimeout(() => btn.classList.remove('thrown-bad'), 320);
      }
    }

    function onRockHit(rk) {
      const bug = bugs.find(b => b.id === rk.bugId);
      const hitX = bug ? bug.x : rk.tx;
      const hitY = bug ? bug.y : rk.ty;
      if (rk.right) {
        correct++;
        App.sfx('good');
        App.confetti(18);
        spawnSparks(hitX, hitY, '#fde047', 20);
        spawnSparks(hitX, hitY, '#fb923c', 12);
        pops.push({ x: hitX, y: hitY - 20, text: '💥 消滅！', color: '#fde047', alpha: 1 });
        battle.hitBoss();
        updateHud();
        bugs = bugs.filter(b => b.id !== rk.bugId);
        renderStones(false);
        if (battle.isBossDead()) return finish();
        if (bugs.length === 0) spawnTimer = Math.min(spawnTimer, 0.35);
      } else {
        mistakes++;
        App.sfx('bad');
        spawnSparks(hitX, hitY, '#ef4444', 12);
        if (bug && !bug.dead) {
          bug.speed = Math.min(baseBugSpeed() * 3.2, bug.speed * 1.65);
          bug.raged = true;
          bug.rageTimer = 1.4;
          pops.push({ x: bug.x, y: bug.y - 26, text: '💢 暴怒加速！', color: '#f87171', alpha: 1 });
        }
        updateHud();
      }
    }

    function drawTrench(now) {
      const flicker = 0.92 + Math.sin(now * 0.0065) * 0.06;
      const bgImg = window.svg3dImage && window.svg3dImage('trench-bg');
      if (bgImg) {
        ctx.drawImage(bgImg, 0, 0, CW, CH);
        const shade = ctx.createLinearGradient(0, 0, 0, CH);
        shade.addColorStop(0, 'rgba(5,8,28,0.62)');
        shade.addColorStop(0.22, 'rgba(5,8,28,0.08)');
        shade.addColorStop(0.78, 'rgba(5,8,28,0)');
        shade.addColorStop(1, 'rgba(5,8,28,0.28)');
        ctx.fillStyle = shade; ctx.fillRect(0, 0, CW, CH);
        motes.forEach(m => {
          ctx.fillStyle = 'rgba(253,230,138,0.4)';
          ctx.beginPath(); ctx.arc(m.x + Math.sin(m.phase) * 8, m.y, m.r, 0, Math.PI * 2); ctx.fill();
        });
        const heroImg = window.svg3dImage('trench-hero');
        const throwing = performance.now() < heroThrowUntil;
        ctx.save();
        ctx.translate(HERO_X, HERO_Y);
        ctx.rotate(throwing ? heroAimAngle : Math.sin(now * 0.004) * 0.025);
        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        ctx.beginPath(); ctx.ellipse(0, 34, 34, 10, 0, 0, Math.PI * 2); ctx.fill();
        if (heroImg) ctx.drawImage(heroImg, -34, -58 + (throwing ? -5 : 0), 68, 96);
        ctx.restore();
        return;
      }

      // 1. 縱向深溝地面（上方漆黑幽深 → 下方火把照亮土路）
      const floorGrad = ctx.createLinearGradient(0, 0, 0, CH);
      floorGrad.addColorStop(0, '#09090d');
      floorGrad.addColorStop(0.18, '#1f1814');
      floorGrad.addColorStop(0.55, '#3b2e24');
      floorGrad.addColorStop(1, '#2a2018');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, 0, CW, CH);

      // 2. 地面三條隱約石道車轍＋石礫
      ctx.strokeStyle = 'rgba(255, 224, 150, 0.06)';
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 14]);
      LANES.forEach(lx => {
        ctx.beginPath(); ctx.moveTo(lx, CAVE_Y + 26); ctx.lineTo(lx, BARRICADE_Y - 4); ctx.stroke();
      });
      ctx.setLineDash([]);
      pebbles.forEach(p => {
        ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      });

      // 3. 火把暖光暈（大幅提升隧道氛圍！）
      torches.forEach(t => {
        const g = ctx.createRadialGradient(t.x, t.y, 4, t.x, t.y, 118 * flicker);
        g.addColorStop(0, 'rgba(251, 146, 60, 0.42)');
        g.addColorStop(0.45, 'rgba(217, 119, 6, 0.14)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(t.x, t.y, 118 * flicker, 0, Math.PI * 2); ctx.fill();
      });

      // 4. 上方深淵洞口（石拱門＋幽暗紅光）
      ctx.fillStyle = '#050508';
      ctx.beginPath();
      ctx.ellipse(CW / 2, CAVE_Y - 6, 138, 62, 0, 0, Math.PI * 2);
      ctx.fill();
      const caveGlow = ctx.createRadialGradient(CW / 2, CAVE_Y - 2, 12, CW / 2, CAVE_Y + 12, 118);
      caveGlow.addColorStop(0, 'rgba(220, 38, 38, 0.34)');
      caveGlow.addColorStop(0.55, 'rgba(127, 29, 29, 0.14)');
      caveGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = caveGlow;
      ctx.beginPath();
      ctx.ellipse(CW / 2, CAVE_Y + 4, 125, 58, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(CW / 2, CAVE_Y + 12, 138, Math.PI, Math.PI * 2);
      ctx.stroke();

      // 5. 左右高聳岩壁（分層岩石立體陰影）
      const leftWallGrad = ctx.createLinearGradient(0, 0, WALL_L + 16, 0);
      leftWallGrad.addColorStop(0, '#0f172a');
      leftWallGrad.addColorStop(0.75, '#1e293b');
      leftWallGrad.addColorStop(1, '#334155');
      ctx.fillStyle = leftWallGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(0, CH);
      leftWallPts.slice().reverse().forEach(p => ctx.lineTo(p.x, p.y));
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#64748b'; ctx.lineWidth = 4;
      ctx.beginPath();
      leftWallPts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();

      const rightWallGrad = ctx.createLinearGradient(CW, 0, WALL_R - 16, 0);
      rightWallGrad.addColorStop(0, '#0f172a');
      rightWallGrad.addColorStop(0.75, '#1e293b');
      rightWallGrad.addColorStop(1, '#334155');
      ctx.fillStyle = rightWallGrad;
      ctx.beginPath();
      ctx.moveTo(CW, 0); ctx.lineTo(CW, CH);
      rightWallPts.slice().reverse().forEach(p => ctx.lineTo(p.x, p.y));
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#64748b'; ctx.lineWidth = 4;
      ctx.beginPath();
      rightWallPts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();

      // 岩壁壁掛火把本體與跳動火焰
      torches.forEach((t, idx) => {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(t.x - 4, t.y - 2, 8, 16);
        const fH = 12 + Math.sin(now * 0.02 + idx) * 3;
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.ellipse(t.x, t.y - 6, 6.5, fH * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.ellipse(t.x, t.y - 5, 3.5, fH * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
      });

      // 飄浮微塵光點
      motes.forEach(m => {
        ctx.fillStyle = 'rgba(253, 230, 138, 0.32)';
        ctx.beginPath();
        ctx.arc(m.x + Math.sin(m.phase) * 8, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // 6. 下方水平防線木欄
      ctx.fillStyle = '#78350f';
      ctx.strokeStyle = '#1b2230'; ctx.lineWidth = 2.5;
      for (let x = WALL_L + 10; x < WALL_R - 18; x += 34) {
        ctx.fillRect(x, BARRICADE_Y, 26, 10);
        ctx.strokeRect(x, BARRICADE_Y, 26, 10);
      }

      // 7. 守衛人物（站在底部朝上警戒丟石頭！）
      const throwing = performance.now() < heroThrowUntil;
      ctx.save();
      ctx.translate(HERO_X, HERO_Y);
      ctx.rotate(throwing ? heroAimAngle : 0);
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath(); ctx.ellipse(0, 18, 24, 9, 0, 0, Math.PI * 2); ctx.fill();
      const shirtColor = level === 'k' ? '#c94433' : (level === 'g12' ? '#fef3c7' : '#aeb5be');
      ctx.fillStyle = shirtColor; ctx.strokeStyle = '#1b2230'; ctx.lineWidth = 3;
      ctx.fillRect(-19, -4, 38, 22); ctx.strokeRect(-19, -4, 38, 22);
      ctx.fillStyle = '#1c1e22';
      ctx.beginPath(); ctx.roundRect(-15, -20, 30, 24, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f6d0b1';
      ctx.fillRect(18, throwing ? -22 : -10, 9, 18);
      ctx.strokeRect(18, throwing ? -22 : -10, 9, 18);
      if (!throwing) {
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath(); ctx.arc(22, -16, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }

    function drawBug(b, isFront) {
      const wiggle = Math.sin(b.phase * (b.raged ? 2.2 : 1));
      ctx.save();
      ctx.translate(b.x, b.y);

      // 1.5 倍大害蟲鎖定光環
      if (isFront) {
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.94)';
        ctx.lineWidth = 3.5;
        ctx.setLineDash([7, 5]);
        ctx.beginPath(); ctx.ellipse(0, 0, 44, 48, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }

      // 影子（1.5x）
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath(); ctx.ellipse(0, 12, 28, 16, 0, 0, Math.PI * 2); ctx.fill();

      const sprite = window.svg3dImage && window.svg3dImage('trench-' + b.kind);
      if (sprite) {
        const depth = Math.max(0, Math.min(1, (b.y - CAVE_Y) / (BARRICADE_Y - CAVE_Y)));
        const sc = 0.78 + depth * 0.42;
        const sizes = { spider: [104, 70], scorpion: [88, 96], centipede: [82, 90] };
        const [sw, sh] = sizes[b.kind];
        ctx.save();
        ctx.rotate(Math.sin(b.phase * 0.55) * 0.055);
        if (b.rageTimer > 0) { ctx.shadowColor = 'rgba(239,68,68,0.95)'; ctx.shadowBlur = 22; }
        else { ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 6; }
        ctx.drawImage(sprite, -sw * sc / 2, -sh * sc / 2, sw * sc, sh * sc);
        ctx.restore();
      } else {
      // 舊 canvas 害蟲保底（3D sprite 載入前）
      ctx.save();
      ctx.scale(1.5, 1.5);
      ctx.rotate(-Math.PI / 2);
      const bodyTint = b.rageTimer > 0 ? '#ef4444' : null;
      if (b.kind === 'spider') {
        ctx.strokeStyle = '#1b2230'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        for (let i = -1; i <= 1; i += 0.66) {
          const swing = Math.sin(b.phase + i * 3) * 5;
          ctx.beginPath();
          ctx.moveTo(i * 10, -2); ctx.lineTo(i * 18, -16 + swing);
          ctx.moveTo(i * 10, 4); ctx.lineTo(i * 18, 17 - swing);
          ctx.stroke();
        }
        ctx.fillStyle = bodyTint || '#4c1d95';
        ctx.beginPath(); ctx.ellipse(4, 0, 16, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(-10, 0, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.arc(-14, -3, 2.6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(-14, 3, 2.6, 0, Math.PI * 2); ctx.fill();
      } else if (b.kind === 'scorpion') {
        ctx.strokeStyle = bodyTint || '#b45309'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.quadraticCurveTo(30, -16 + wiggle * 3, 18, -24 + wiggle * 2);
        ctx.stroke();
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-12, -6); ctx.lineTo(-26, -13 + wiggle * 2);
        ctx.moveTo(-12, 6); ctx.lineTo(-26, 13 - wiggle * 2);
        ctx.stroke();
        ctx.fillStyle = bodyTint || '#d97706'; ctx.strokeStyle = '#1b2230'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.ellipse(0, 0, 17, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#1b2230';
        ctx.beginPath(); ctx.arc(-12, -3, 2.1, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(-12, 3, 2.1, 0, Math.PI * 2); ctx.fill();
      } else {
        for (let s = 3; s >= 0; s--) {
          const sx = s * 10 - 12;
          const sy = Math.sin(b.phase + s * 0.9) * 4;
          ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(sx, sy - 6); ctx.lineTo(sx - 3, sy - 14);
          ctx.moveTo(sx, sy + 6); ctx.lineTo(sx - 3, sy + 14);
          ctx.stroke();
          ctx.fillStyle = bodyTint || (s % 2 === 0 ? '#dc2626' : '#f97316');
          ctx.strokeStyle = '#1b2230'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(sx, sy, 8, 7.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        ctx.strokeStyle = '#1b2230'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-19, -3); ctx.lineTo(-28, -9); ctx.moveTo(-19, 3); ctx.lineTo(-28, 9); ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(-16, -2.5, 2.1, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(-16, 2.5, 2.1, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      }

      // 保持正向水平的數學算式牌（超大超清楚）
      const eqW = Math.max(66, b.eq.length * 12 + 18);
      const eqY = -4;
      ctx.fillStyle = b.raged ? 'rgba(127,29,29,0.96)' : 'rgba(15,23,54,0.94)';
      ctx.strokeStyle = b.raged ? '#f87171' : (isFront ? '#fde047' : 'rgba(147,197,253,0.9)');
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-eqW / 2, eqY - 14, eqW, 28, 8);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 17px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(b.eq, 0, eqY + 0.5);

      // 最前方目標金色小箭頭
      if (isFront) {
        const arrowBob = Math.sin(performance.now() * 0.01) * 4;
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#1b2230'; ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, -28 + arrowBob);
        ctx.lineTo(-9, -42 + arrowBob);
        ctx.lineTo(9, -42 + arrowBob);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      }

      ctx.restore();
    }

    function loop(now) {
      if (ended) return;
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      // 微塵光點緩緩飄動
      motes.forEach(m => {
        m.y += m.spd * dt;
        m.phase += dt * 1.4;
        if (m.y > BARRICADE_Y) {
          m.y = CAVE_Y + 10;
          m.x = WALL_L + 20 + Math.random() * (WALL_R - WALL_L - 40);
        }
      });

      // 生成害蟲（由洞口往下，錯開間距，畫面最多 4 隻）
      const aliveBugs = bugs.filter(b => !b.dead);
      const caveClear = aliveBugs.every(b => b.y > CAVE_Y + 125);
      spawnTimer -= dt;
      if (spawnTimer <= 0 && aliveBugs.length < maxBugsAllowed() && caveClear) {
        spawnBug();
        spawnTimer = Math.max(2.6, 4.1 - monster.tier * 0.25);
      }

      // 移動害蟲（由上往下逼近防線木欄）
      for (const b of bugs) {
        if (b.dead) continue;
        b.phase += dt * 11;
        if (!b.incoming) b.y += b.speed * dt;
        b.x = laneX(b.lane, b.y);
        if (b.rageTimer > 0) b.rageTimer = Math.max(0, b.rageTimer - dt);
        if (!b.incoming && b.y >= BARRICADE_Y - 12) {
          b.dead = true;
          hurtFlash = 0.35;
          spawnSparks(b.x, BARRICADE_Y, '#ef4444', 16);
          pops.push({ x: b.x, y: BARRICADE_Y - 26, text: `💔 -${battle.bossAtk()}`, color: '#f87171', alpha: 1 });
          battle.hitHero();
          updateHud();
          bugs = bugs.filter(x => x.id !== b.id);
          renderStones(true);
          if (battle.isHeroDead()) return finish();
        }
      }

      // 石頭飛行（向上拋射並追蹤目標）
      for (let i = rocks.length - 1; i >= 0; i--) {
        const rk = rocks[i];
        rk.t += dt;
        if (rk.t >= rk.dur) {
          rocks.splice(i, 1);
          onRockHit(rk);
        }
      }

      sparks.forEach(s => { s.x += s.vx * dt; s.y += s.vy * dt; s.alpha -= dt * 2.2; });
      sparks = sparks.filter(s => s.alpha > 0);
      pops.forEach(p => { p.y -= 36 * dt; p.alpha -= dt * 1.4; });
      pops = pops.filter(p => p.alpha > 0);
      if (hurtFlash > 0) hurtFlash = Math.max(0, hurtFlash - dt);

      drawTrench(now);
      const front = getFrontBug();
      bugs.forEach(b => { if (!b.dead) drawBug(b, front && b.id === front.id); });

      rocks.forEach(rk => {
        const tgt = bugs.find(b => b.id === rk.bugId);
        if (tgt) { rk.tx = tgt.x; rk.ty = tgt.y; }
        const u = Math.min(1, rk.t / rk.dur);
        const rx = rk.sx + (rk.tx - rk.sx) * u;
        const ry = rk.sy + (rk.ty - rk.sy) * u;
        const scale = 1 + Math.sin(u * Math.PI) * 0.45; // 拋物線高高飛起立體感
        ctx.save();
        ctx.translate(rx, ry);
        ctx.scale(scale, scale);
        ctx.rotate(u * Math.PI * 4);
        const rg = ctx.createRadialGradient(-4, -5, 2, 0, 0, 13); rg.addColorStop(0, '#ffffff'); rg.addColorStop(0.45, rk.right ? '#cbd5e1' : '#94a3b8'); rg.addColorStop(1, '#475569'); ctx.fillStyle = rg;
        ctx.strokeStyle = '#1b2230'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.font = '900 10px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(rk.val), 0, 0.5);
        ctx.restore();
      });

      sparks.forEach(s => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, s.alpha);
        ctx.fillStyle = s.color;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });

      pops.forEach(p => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.font = '900 22px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4; ctx.strokeStyle = '#1b2230';
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      });

      if (hurtFlash > 0) {
        ctx.fillStyle = `rgba(239,68,68,${hurtFlash * 0.7})`;
        ctx.fillRect(0, 0, CW, CH);
      }

      if (!ended) rafId = requestAnimationFrame(loop);
    }

    function finish() {
      if (ended) return;
      ended = true;
      cancelAnimationFrame(rafId);
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `被 LV.${monster.tier} ${monster.zh} 的害蟲大軍攻破了！` }
        : { emoji: '🏆', title: `深溝守衛王！打倒 LV.${monster.tier} ${monster.zh}！` };
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `消滅 ${correct} / ${battle.bossMaxHp()} 隻害蟲（丟錯 ${mistakes} 次・剩餘 ${battle.heroHp()} ❤️）`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: startTrenchBug
      });
    }

    updateHud();
    spawnBug();
    const $hud = el('div', { class: 'hud' }, $progress,
      ollieSpeakBtn(level, () => {
        const front = getFrontBug();
        return '選擇印有正確答案的石頭，丟向最靠近你的害蟲！'
          + (front ? `最前面的蟲是：${eqSpeech(front.eq)}` : '');
      }),
      $score);
    compactHudBattle($hud, battle.el);
    App.setScreen([
      $hud,
      battle.el,
      $stage,
      $stones,
      $tip
    ], { title: `${App.levelTitle()}｜深溝打蟲大戰` });
    App.onCleanup(() => { ended = true; cancelAnimationFrame(rafId); });
    lastTime = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  /* ==================== 🏎️ 極速數學賽車（三車道偽 3D 競速） ==================== */
  function startMathRace(opts) {
    const enRace = !!(opts && opts.isEn);
    const level = App.state.level;
    const battle = App.createBattle({ isEn: !!(opts && opts.isEn) });
    const monster = battle.monster();
    const raceHistory = [];
    const CW = 560, CH = 540;
    const HORIZON_Y = 104;
    const ROAD_TOP_W = 104;
    const ROAD_BOT_W = 510;
    const CAR_Y = CH - 54;

    let correct = 0, mistakes = 0, ended = false;
    let lane = 1; // 0 左 / 1 中 / 2 右
    let carXNorm = 0; // -1 左 / 0 中 / 1 右（平滑插值）
    let carTilt = 0;
    let roadDist = 0;
    let speed = level === 'k' ? 0.187 : (level === 'g12' ? 0.221 : 0.264); // 速度再降 15%
    let slowStartTimer = (battle.partner && battle.partner() && battle.partner().timeBonus > 0) ? 5.0 : 0;
    if (battle.setHourglassFn) {
      battle.setHourglassFn((sec) => { slowStartTimer += sec; });
    }
    let turboTimer = 0;
    let crashTimer = 0;
    let streak = 0;
    let wave = null; // { eq, ans, opts:[v0,v1,v2], rightLane, z }
    let currentSpeakText = enRace ? 'Drive through the right lane!' : '衝過正確答案的車道！'; // Ollie 朗讀鈕念目前題目指示（不念答案）
    let nextWaveDelay = 0.25;
    let pops = []; // { x, y, text, color, alpha }
    let sparks = [];
    let lastTime = performance.now();
    let rafId = null;

    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $marqueeText = el('span', { class: 'race-marquee-text' }, enRace ? '🏎️ Get ready!' : '🏎️ 準備衝刺！');
    const $marquee = el('div', { class: 'race-marquee' }, $marqueeText);
    const $canvas = el('canvas', { class: 'race-canvas', width: CW, height: CH });
    const ctx = $canvas.getContext('2d');
    const $stage = el('div', { class: 'race-stage' }, $marquee, $canvas);
    // v242 賽車系列 3D 化：預載 3D 素材（lazy chunk，未載入時舊 canvas 保底）
    if (window.svg3dImage) ['race-bg','race-car-red','race-car-pink','race-car-blue','race-cone','race-tires','race-flag','race-trophy','race-nitro','race-pine','race-palm','race-medal'].forEach(k => window.svg3dImage(k));

    function setLane(nextLane) {
      if (ended) return;
      lane = Math.max(0, Math.min(2, nextLane));
    }

    const $controls = el('div', { class: 'race-controls' },
      el('button', { type: 'button', class: 'race-btn', onclick: () => setLane(lane - 1) }, enRace ? '⬅️ Left' : '⬅️ 往左'),
      el('button', { type: 'button', class: 'race-btn', onclick: () => setLane(lane + 1) }, enRace ? '➡️ Right' : '➡️ 往右')
    );
    const $tip = el('div', { class: 'trench-tip' }, (opts && opts.tip) || '🏎️ 點擊按鈕、左右滑動或按 ← → 方向鍵切換車道，衝過「正確答案」車道！');

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${enRace ? monster.en : monster.zh}`;
      $score.textContent = enRace ? `🏁 Passed ${correct} / ${battle.bossMaxHp()} (missed ${mistakes})` : `🏁 通過 ${correct} / ${battle.bossMaxHp()}（失誤 ${mistakes}）`;
    }

    function makeThreeOptions(ans) {
      const set = new Set([ans]);
      const spread = ans > 25 ? 8 : 4;
      let guard = 0;
      while (set.size < 3 && guard++ < 150) {
        const d = rand(1, spread) * (Math.random() < 0.5 ? -1 : 1);
        const v = ans + d;
        if (v >= 0 && (level !== 'k' || v <= 20)) set.add(v);
      }
      for (let v = 0; set.size < 3; v++) {
        const cand = ans + v + 1;
        if (!set.has(cand)) set.add(cand);
      }
      return shuffle([...set]);
    }

    function spawnWave() {
      let data;
      if (opts && typeof opts.nextWave === 'function') {
        data = opts.nextWave();
      } else {
        const p = makeProblem(level);
        const vals = makeThreeOptions(p.answer);
        data = {
          marquee: `🏁 ${p.text} ＝ ？`,
          ansLabel: String(p.answer),
          opts: vals.map(v => ({ text: String(v) })),
          rightLane: vals.indexOf(p.answer),
          speech: `${p.speech}衝過正確答案的車道！`
        };
      }
      wave = {
        marquee: data.marquee,
        ans: data.ansLabel,
        opts: data.opts,
        rightLane: data.rightLane,
        histItem: data.histItem || null,
        z: 0
      };
      if (data.histItem) raceHistory.push(data.histItem);
      currentSpeakText = data.speech || data.speak || data.speakEn
        || String(data.marquee || '').replace(/[🏁📖🎨]/g, '').trim()
        || '衝過正確答案的車道！';
      if (data.speakEn && App.speakEn) App.speakEn(data.speakEn);
      else if (data.speak && App.speak) App.speak(data.speak);
      $marqueeText.textContent = wave.marquee;
      $marqueeText.classList.remove('slide-in');
      void $marqueeText.offsetWidth;
      $marqueeText.classList.add('slide-in');
    }

    // 投影：z ∈ [0, 1]，使用透視曲線讓越近衝得越快更有速度感！
    function roadMetrics(z) {
      const persp = Math.pow(Math.max(0, z), 1.65);
      const y = HORIZON_Y + persp * (CH - HORIZON_Y + 12);
      const w = ROAD_TOP_W + persp * (ROAD_BOT_W - ROAD_TOP_W);
      return { y, w, left: (CW - w) / 2, right: (CW + w) / 2, persp };
    }

    function spawnSparks(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 80 + Math.random() * 190;
        sparks.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 3 + Math.random() * 4, color, alpha: 1 });
      }
    }

    function drawScene(now) {
      const isTurbo = turboTimer > 0;
      const isCrash = crashTimer > 0;
      const shakeX = isCrash ? Math.sin(now * 0.055) * 8 : (isTurbo ? Math.sin(now * 0.04) * 2.2 : 0);
      const shakeY = isCrash ? Math.cos(now * 0.047) * 5 : 0;

      ctx.save();
      ctx.translate(shakeX, shakeY);

      // 1. 3D 賽車場景背景（夕陽看台熱氣球；未載入時舊天空保底）
      const raceBg = window.svg3dImage && window.svg3dImage('race-bg');
      if (raceBg) {
        ctx.drawImage(raceBg, 0, 0, CW, CH);
        // 地面草地漸層覆蓋下半部，讓賽道融入場景
        const ground = ctx.createLinearGradient(0, HORIZON_Y, 0, CH);
        ground.addColorStop(0, 'rgba(20,83,45,0.12)');
        ground.addColorStop(0.4, 'rgba(21,128,61,0.30)');
        ground.addColorStop(1, 'rgba(5,46,22,0.55)');
        ctx.fillStyle = ground;
        ctx.fillRect(0, HORIZON_Y, CW, CH - HORIZON_Y);
      } else {
        const sky = ctx.createLinearGradient(0, 0, 0, HORIZON_Y);
        sky.addColorStop(0, '#0f172a'); sky.addColorStop(0.55, '#4c1d95');
        sky.addColorStop(0.88, '#ea580c'); sky.addColorStop(1, '#fde047');
        ctx.fillStyle = sky; ctx.fillRect(0, 0, CW, HORIZON_Y);
        ctx.fillStyle = 'rgba(253, 224, 71, 0.85)';
        ctx.beginPath(); ctx.arc(CW / 2, HORIZON_Y + 6, 46, Math.PI, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1e1b4b';
        ctx.beginPath(); ctx.moveTo(0, HORIZON_Y);
        ctx.lineTo(75, HORIZON_Y - 38); ctx.lineTo(155, HORIZON_Y - 12);
        ctx.lineTo(245, HORIZON_Y - 46); ctx.lineTo(320, HORIZON_Y - 16);
        ctx.lineTo(410, HORIZON_Y - 42); ctx.lineTo(490, HORIZON_Y - 14);
        ctx.lineTo(CW, HORIZON_Y - 30); ctx.lineTo(CW, HORIZON_Y);
        ctx.closePath(); ctx.fill();
        const ground = ctx.createLinearGradient(0, HORIZON_Y, 0, CH);
        ground.addColorStop(0, '#14532d'); ground.addColorStop(0.35, '#15803d'); ground.addColorStop(1, '#052e16');
        ctx.fillStyle = ground; ctx.fillRect(0, HORIZON_Y, CW, CH - HORIZON_Y);
      }

      // 3. 偽 3D 柏油賽道與紅白路緣石
      const asphalt = ctx.createLinearGradient(0, HORIZON_Y, 0, CH);
      asphalt.addColorStop(0, '#334155'); asphalt.addColorStop(0.5, '#1e293b'); asphalt.addColorStop(1, '#0f172a');
      ctx.fillStyle = asphalt;
      ctx.beginPath();
      ctx.moveTo((CW - ROAD_TOP_W) / 2, HORIZON_Y);
      ctx.lineTo((CW + ROAD_TOP_W) / 2, HORIZON_Y);
      ctx.lineTo((CW + ROAD_BOT_W) / 2, CH + 12);
      ctx.lineTo((CW - ROAD_BOT_W) / 2, CH + 12);
      ctx.closePath();
      ctx.fill();

      // 滾動條紋（紅白路緣石＋車道虛線＋路面明暗帶）
      const STRIPES = 12;
      for (let i = 0; i < STRIPES; i++) {
        const z0 = (i + (roadDist % 1)) / STRIPES;
        const z1 = (i + 1 + (roadDist % 1)) / STRIPES;
        const m0 = roadMetrics(Math.max(0, z0));
        const m1 = roadMetrics(Math.min(1.08, z1));
        const alt = (i + Math.floor(roadDist)) % 2 === 0;

        // 淺色橫向路面區帶強化速度感
        if (alt) {
          ctx.fillStyle = 'rgba(255,255,255,0.035)';
          ctx.beginPath();
          ctx.moveTo(m0.left, m0.y); ctx.lineTo(m0.right, m0.y);
          ctx.lineTo(m1.right, m1.y); ctx.lineTo(m1.left, m1.y);
          ctx.closePath(); ctx.fill();
        }

        // 左右紅白路緣石
        const curbW0 = Math.max(4, m0.w * 0.045);
        const curbW1 = Math.max(6, m1.w * 0.045);
        ctx.fillStyle = alt ? '#ef4444' : '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(m0.left - curbW0, m0.y); ctx.lineTo(m0.left, m0.y);
        ctx.lineTo(m1.left, m1.y); ctx.lineTo(m1.left - curbW1, m1.y);
        ctx.closePath(); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(m0.right, m0.y); ctx.lineTo(m0.right + curbW0, m0.y);
        ctx.lineTo(m1.right + curbW1, m1.y); ctx.lineTo(m1.right, m1.y);
        ctx.closePath(); ctx.fill();

        // 兩條白色虛線車道分隔
        if (alt) {
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = Math.max(1.5, m1.persp * 5);
          [1 / 3, 2 / 3].forEach(frac => {
            ctx.beginPath();
            ctx.moveTo(m0.left + m0.w * frac, m0.y);
            ctx.lineTo(m1.left + m1.w * frac, m1.y);
            ctx.stroke();
          });
        }
      }

      // 3b. 路邊 3D 道具（錐筒／輪胎／樹／旗，隨速度滾動、越近越大）
      if (window.svg3dImage) {
        const propKeys = ['race-cone', 'race-pine', 'race-tires', 'race-palm', 'race-flag'];
        for (let i = 0; i < 10; i++) {
          const z = ((i + (roadDist % 1)) / 10);
          if (z <= 0.02 || z > 1.02) continue;
          const m = roadMetrics(Math.min(1.02, z));
          const size = 14 + m.persp * 74;
          const key = propKeys[(i + Math.floor(roadDist)) % propKeys.length];
          const img = window.svg3dImage(key);
          if (!img) continue;
          const off = m.w / 2 + 16 + m.persp * 46;
          ctx.save();
          ctx.globalAlpha = Math.min(1, 0.35 + z);
          ctx.drawImage(img, CW / 2 - off - size / 2, m.y - size, size, size * img.naturalHeight / img.naturalWidth);
          const img2 = window.svg3dImage(propKeys[(i + Math.floor(roadDist) + 2) % propKeys.length]);
          if (img2) ctx.drawImage(img2, CW / 2 + off - size / 2, m.y - size, size, size * img2.naturalHeight / img2.naturalWidth);
          ctx.restore();
        }
      }

      // 4. 三道答案障礙閘門（從地平線高速衝來！）
      if (wave) {
        const m = roadMetrics(wave.z);
        const laneW = m.w / 3;
        const gateH = Math.max(24, 22 + m.persp * 64);
        const fontSz = Math.max(14, Math.round(14 + m.persp * 32));
        const laneColors = ['#3b82f6', '#a855f7', '#06b6d4'];

        for (let i = 0; i < 3; i++) {
          const opt = wave.opts[i];
          const gx = m.left + i * laneW + laneW * 0.06;
          const gw = laneW * 0.88;
          const gy = m.y - gateH;
          const isPlayerLane = i === lane;

          if (opt && opt.colorHex) {
            // 純色色塊閘門（無光澤避免混淆，玩家所在車道加粗亮黃外框）
            ctx.fillStyle = opt.colorHex;
            ctx.strokeStyle = isPlayerLane ? '#fde047' : '#0f172a';
            ctx.lineWidth = Math.max(2.6, m.persp * (isPlayerLane ? 7 : 3.5));
            ctx.beginPath();
            ctx.roundRect(gx, gy, gw, gateH, Math.max(4, m.persp * 12));
            ctx.fill(); ctx.stroke();
          } else {
            ctx.fillStyle = isPlayerLane ? '#fde047' : laneColors[i];
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = Math.max(1.8, m.persp * 3.5);
            ctx.beginPath();
            ctx.roundRect(gx, gy, gw, gateH, Math.max(4, m.persp * 12));
            ctx.fill(); ctx.stroke();

            // 3D 光澤高光
            const gloss = ctx.createLinearGradient(gx, gy, gx, gy + gateH);
            gloss.addColorStop(0, 'rgba(255,255,255,0.55)');
            gloss.addColorStop(0.45, 'rgba(255,255,255,0.08)');
            gloss.addColorStop(1, 'rgba(0,0,0,0.22)');
            ctx.fillStyle = gloss;
            ctx.beginPath(); ctx.roundRect(gx, gy, gw, gateH, Math.max(4, m.persp * 12)); ctx.fill();
            // 底部警戒條紋
            ctx.fillStyle = 'rgba(15,23,42,0.28)';
            ctx.fillRect(gx + 2, gy + gateH - Math.max(3, gateH * 0.16), gw - 4, Math.max(3, gateH * 0.16));

            // 大文字／部首／數字
            ctx.fillStyle = isPlayerLane ? '#0f172a' : '#ffffff';
            ctx.font = `900 ${fontSz}px "Noto Sans TC", sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(String(opt && opt.text != null ? opt.text : opt), gx + gw / 2, gy + gateH * 0.46);
          }
        }
      }

      // 5. 兩側高速風切線（強化極速感！）
      const lineCount = isTurbo ? 18 : 9;
      ctx.strokeStyle = isTurbo ? 'rgba(103, 232, 249, 0.72)' : 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = isTurbo ? 3 : 2;
      for (let i = 0; i < lineCount; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        const p = ((now * (isTurbo ? 0.0042 : 0.0022) + i * 0.37) % 1);
        const lx = CW / 2 + side * (78 + p * 235);
        const ly = HORIZON_Y + p * (CH - HORIZON_Y);
        const len = 18 + p * (isTurbo ? 46 : 24);
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx + side * len * 0.35, ly + len);
        ctx.stroke();
      }

      // 6. 玩家賽車（帶尾焰、傾斜轉向與反光擋風玻璃）
      const mCar = roadMetrics(0.86);
      const cx = CW / 2 + carXNorm * (mCar.w / 3);
      ctx.save();
      ctx.translate(cx, CAR_Y);
      ctx.rotate(carTilt);

      // 影子
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath(); ctx.ellipse(0, 22, 34, 11, 0, 0, Math.PI * 2); ctx.fill();

      // 氮氣噴射火焰
      const flameH = (isTurbo ? 28 : 11) + Math.sin(now * 0.04) * 5;
      ctx.fillStyle = isTurbo ? '#38bdf8' : '#f97316';
      ctx.beginPath(); ctx.moveTo(-12, 20); ctx.lineTo(-4, 20 + flameH); ctx.lineTo(4, 20); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-4, 20); ctx.lineTo(4, 20 + flameH); ctx.lineTo(12, 20); ctx.fill();

      // 3D 賽車 sprite（依玩家塗裝；未載入時舊 canvas 車身保底）
      const carImg = window.svg3dImage && window.svg3dImage(level === 'k' ? 'race-car-red' : (level === 'g12' ? 'race-car-pink' : 'race-car-blue'));
      if (carImg) {
        const cw2 = isTurbo ? 118 : 108, ch2 = cw2 * carImg.naturalHeight / carImg.naturalWidth;
        ctx.drawImage(carImg, -cw2 / 2, -ch2 + 26, cw2, ch2);
        if (isTurbo && window.svg3dImage) {
          const nitro = window.svg3dImage('race-nitro');
          if (nitro) ctx.drawImage(nitro, 34, -6, 44, 44 * nitro.naturalHeight / nitro.naturalWidth);
        }
      } else {
      // 輪胎
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-30, -14, 10, 18); ctx.fillRect(20, -14, 10, 18);
      ctx.fillRect(-32, 6, 12, 18); ctx.fillRect(20, 6, 12, 18);

      // 車身（依玩家區分塗裝）
      const bodyCol = level === 'k' ? '#ef4444' : (level === 'g12' ? '#ec4899' : '#0ea5e9');
      ctx.fillStyle = bodyCol; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-24, -22, 48, 46, 12);
      ctx.fill(); ctx.stroke();

      // 擋風玻璃與尾翼
      ctx.fillStyle = '#bae6fd';
      ctx.beginPath();
      ctx.roundRect(-17, -14, 34, 16, 6);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-26, 10, 52, 7); ctx.strokeRect(-26, 10, 52, 7);
      // 尾燈
      ctx.fillStyle = '#ff3b30';
      ctx.fillRect(-20, 19, 10, 4); ctx.fillRect(10, 19, 10, 4);
      }
      ctx.restore();

      // 火花與飄字
      sparks.forEach(s => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, s.alpha);
        ctx.fillStyle = s.color;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });
      pops.forEach(p => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.font = '900 24px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4; ctx.strokeStyle = '#0f172a';
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      });

      if (isCrash) {
        ctx.fillStyle = `rgba(239,68,68,${Math.min(0.42, crashTimer)})`;
        ctx.fillRect(0, 0, CW, CH);
      }

      ctx.restore();
    }

    function loop(now) {
      if (ended) return;
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const slowMul = slowStartTimer > 0 ? 0.78 : 1;
      if (slowStartTimer > 0) slowStartTimer = Math.max(0, slowStartTimer - dt);
      const curSpeed = speed * slowMul * (turboTimer > 0 ? 1.55 : (crashTimer > 0 ? 0.55 : 1));
      roadDist += dt * (4.2 + curSpeed * 12);
      if (turboTimer > 0) turboTimer = Math.max(0, turboTimer - dt);
      if (crashTimer > 0) crashTimer = Math.max(0, crashTimer - dt);

      // 車子平滑換車道＋微傾斜
      const targetNorm = lane - 1;
      const diff = targetNorm - carXNorm;
      carXNorm += diff * Math.min(1, dt * 15);
      carTilt = diff * 0.16;

      if (wave) {
        wave.z += curSpeed * dt;
        if (wave.z >= 0.87) {
          const hitRight = lane === wave.rightLane;
          const mHit = roadMetrics(0.86);
          const hx = CW / 2 + (lane - 1) * (mHit.w / 3);
          if (hitRight) {
            correct++;
            streak++;
            turboTimer = 0.65;
            speed = Math.min(0.62, speed + 0.012);
            App.sfx('good');
            App.confetti(20);
            spawnSparks(hx, CAR_Y - 12, '#38bdf8', 16);
            spawnSparks(hx, CAR_Y - 12, '#fde047', 12);
            pops.push({ x: hx, y: CAR_Y - 40, text: streak >= 3 ? `⚡ TURBO ×${streak}!` : (enRace ? '⚡ Nice!' : '⚡ 通過！'), color: '#fde047', alpha: 1 });
            battle.hitBoss();
          } else {
            mistakes++;
            streak = 0;
            crashTimer = 0.45;
            if (wave.histItem) wave.histItem.wrong = true;
            App.sfx('bad');
            spawnSparks(hx, CAR_Y - 12, '#ef4444', 18);
            pops.push({ x: hx, y: CAR_Y - 40, text: enRace ? `💥 Answer: ${wave.ans}` : `💥 正解：${wave.ans}`, color: '#f87171', alpha: 1 });
            battle.hitHero();
          }
          updateHud();
          wave = null;
          nextWaveDelay = 0.35;
          if (battle.isHeroDead() || battle.isBossDead()) return finish();
        }
      } else {
        nextWaveDelay -= dt;
        if (nextWaveDelay <= 0) spawnWave();
      }

      sparks.forEach(s => { s.x += s.vx * dt; s.y += s.vy * dt; s.alpha -= dt * 2.1; });
      sparks = sparks.filter(s => s.alpha > 0);
      pops.forEach(p => { p.y -= 42 * dt; p.alpha -= dt * 1.3; });
      pops = pops.filter(p => p.alpha > 0);

      drawScene(now);
      if (!ended) rafId = requestAnimationFrame(loop);
    }

    function onKeyDown(e) {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); setLane(lane - 1); }
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); setLane(lane + 1); }
      else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); setLane(1); }
    }

    // 直接點擊或左右滑動畫布切換車道
    let swipeX = null;
    $canvas.addEventListener('pointerdown', (e) => {
      swipeX = e.clientX;
      const rect = $canvas.getBoundingClientRect();
      const rel = (e.clientX - rect.left) / rect.width;
      setLane(rel < 0.34 ? 0 : (rel < 0.67 ? 1 : 2));
    });
    $canvas.addEventListener('pointerup', (e) => {
      if (swipeX === null) return;
      const dx = e.clientX - swipeX;
      swipeX = null;
      if (Math.abs(dx) > 28) setLane(lane + (dx > 0 ? 1 : -1));
    });

    function finish() {
      if (ended) return;
      ended = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      const lost = battle.isHeroDead();
      const c = enRace
        ? (lost ? { emoji: '💀', title: `LV.${monster.tier} ${monster.en} crashed you!` }
                : { emoji: '🏆', title: `Color Race Champion! You beat LV.${monster.tier} ${monster.en}!` })
        : (lost ? { emoji: '💀', title: `被 LV.${monster.tier} ${monster.zh} 撞爆了！` }
                : { emoji: '🏆', title: `極速車神！打倒 LV.${monster.tier} ${monster.zh}！` });
      const rev = (opts && opts.reviewTitle && raceHistory.length > 0)
        ? App.buildQuizReview(raceHistory, opts.reviewTitle)
        : { extra: null, modal: null };
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: enRace ? `${correct} / ${battle.bossMaxHp()} gates passed (${mistakes} misses, ${battle.heroHp()} ❤️ left)` : `通過 ${correct} / ${battle.bossMaxHp()} 關（失誤 ${mistakes} 次・剩餘 ${battle.heroHp()} ❤️）`,
        won: !lost, tier: monster.tier, monsterName: enRace ? monster.en : monster.zh, perfect: battle.isPerfect(),
        retry: () => startMathRace(opts), extra: rev.extra, modal: rev.modal
      });
    }

    updateHud();
    window.addEventListener('keydown', onKeyDown);
    App.setScreen([
      el('div', { class: 'hud' }, $progress,
        ollieSpeakBtn(level, () => currentSpeakText, (opts && opts.isEn) ? 'en' : null),
        $score),
      battle.el,
      $stage,
      $controls,
      $tip
    ], { title: (opts && opts.title) || `${App.levelTitle()}｜極速數學賽車` });
    App.onCleanup(() => {
      ended = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
    });
    lastTime = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  /* ==================== 🏎️ 部首極速賽車（珊珊 & Vic 語文版） ==================== */
  function startRadicalRace() {
    const level = App.state.level;
    const data = window.RADICAL_DATA || { pool: [], g12: [], g3: [] };
    const bank = level === 'g3' ? data.g3 : data.g12;
    let deck = App.smartShuffle('radicalRace_' + level, bank, x => x[0]);
    let idx = 0;

    startMathRace({
      title: `${App.levelTitle()}｜部首極速賽車`,
      reviewTitle: '🏎️ 部首極速賽車解析',
      tip: '🏎️ 看上方跑馬燈的國字，用左右鍵衝進「正確部首」車道！',
      nextWave() {
        if (idx >= deck.length) { deck = App.smartShuffle('radicalRace_' + level, bank, x => x[0]); idx = 0; }
        const [ch, ans, traps = [], note = ''] = deck[idx++];
        const pool = traps.length >= 2 ? shuffle(traps).slice(0, 2) : [];
        const fallback = shuffle(data.pool.filter(r => r !== ans && !pool.includes(r)));
        while (pool.length < 2 && fallback.length) pool.push(fallback.pop());
        const opts = shuffle([ans, ...pool]);
        return {
          marquee: `📖 請問「 ${ch} 」的部首是？`,
          ansLabel: ans,
          opts: opts.map(t => ({ text: t })),
          rightLane: opts.indexOf(ans),
          histItem: { q: `「${ch}」的部首`, ans, tip: note, wrong: false }
        };
      }
    });
  }

  /* ==================== 🏎️ Color Race（Ollie 顏色極速賽車：11 基本色＋33 進階色） ==================== */
  function startColorRace() {
    const colors = window.RACE_COLORS || [];
    let deck = App.smartShuffle('colorRace', colors, c => c.name);
    let idx = 0;

    startMathRace({
      title: `${App.levelTitle()} | Color Race`,
      reviewTitle: '🎨 Color Race Review',
      tip: '🏎️ Read and listen to the color name, then steer into the matching color lane! Tap the color name to hear it again!',
      isEn: true,
      nextWave() {
        if (idx >= deck.length) { deck = App.smartShuffle('colorRace', colors, c => c.name); idx = 0; }
        const target = deck[idx++];
        // 避開同色系 group，確保三個純色車道肉眼一眼就分得出來！
        const usedGroups = new Set([target.group]);
        const wrong = [];
        for (const c of shuffle(colors)) {
          if (wrong.length >= 2) break;
          if (c.name !== target.name && !usedGroups.has(c.group)) {
            usedGroups.add(c.group);
            wrong.push(c);
          }
        }
        const opts = shuffle([target, ...wrong]);
        return {
          marquee: `🎨 ${target.name}`,
          ansLabel: target.name,
          opts: opts.map(c => ({ colorHex: c.hex, text: c.name })),
          rightLane: opts.indexOf(target),
          speakEn: target.name.toLowerCase(),
          histItem: { q: 'Find this color:', ans: target.name, tip: `Drive through the ${target.name} lane.`, wrong: false }
        };
      }
    });
  }


  /* ---------- 🍕 分數披薩店（珊珊：一半／四分之一；Vic：完整分數；Ollie 不開放） ---------- */
  function pizzaRng(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function pizzaFracText(a, b) { return `${a}/${b}`; }

  function buildPizzaBank(level) {
    const lv = level === 'k' ? 'g12' : level; // Ollie 不開放；54088 切到 k 時以珊珊版體驗
    const bank = [];
    const N = 120;
    for (let seed = 1; seed <= N; seed++) {
      const rng = pizzaRng(seed * 2246822519 + lv.length * 97 + lv.charCodeAt(0));
      const ri = (min, max) => min + Math.floor(rng() * (max - min + 1));
      const pick = arr => arr[Math.floor(rng() * arr.length)];
      let q = null;

      if (lv === 'g12') {
        // 珊珊（1～2 年級分數初步）：分母只用 2/4（課綱內）；6 種題型輪流出現，
        // 每種題型有 8～12 種情境文案輪替（配料口味也輪替），題面 50+ 種不重複。
        // 題面只給客人點的分數／情境，不直接寫出要拿幾份（答案不洩漏）。
        const kinds = ['half', 'quarter', 'take24', 'take34', 'look', 'equiv'];
        const kind = kinds[seed % kinds.length];
        const vi = Math.floor(seed / kinds.length); // 同題型每出現一次，換一個情境
        const flavors = ['起司', '蘑菇', '鳳梨', '玉米', '火腿', '蔬菜', '番茄', '海鮮'];
        const flavor = flavors[(seed + vi) % flavors.length];
        const scen = arr => arr[vi % arr.length].replaceAll('{F}', flavor);
        const cutChoices = shuffle([2, 4]);

        if (kind === 'half') {
          q = {
            kind, denom: 2, take: 1, cutChoices,
            prompt: scen([
              '你是披薩店老闆。客人說：「{F}披薩切一半給我！」先選要切成幾等份，再拿出客人要的那一份。',
              '你和好朋友要平分一個{F}披薩，一人一半！先選要切成幾等份，再拿出你的一份。',
              '媽媽說：「{F}披薩我們一人吃一半。」先選要切成幾等份，再拿出其中一份。',
              '客人點了 1/2 個{F}披薩！先選要切成幾等份，再拿出正確的份數。',
              '兩個小朋友分一個{F}披薩，要分得一樣多。先選要切成幾等份，再拿出其中一份。',
              '野餐時間！{F}披薩要分給你和妹妹，一人一半。先選切法，再拿一份放進盒子。',
              '客人說：「我只要半個{F}披薩就好。」先選要切成幾等份，再拿出客人要的。',
              '生日派對上，你和弟弟平分一個{F}披薩。先選要切成幾等份，再拿出你的一份。'
            ]),
            ansText: '切 2 等份，拿 1 份 ＝ 1/2 個披薩',
            explain: '把一個披薩平分成 2 等份，拿其中 1 份，就是 1/2（一半）。'
          };
        } else if (kind === 'quarter') {
          q = {
            kind, denom: 4, take: 1, cutChoices,
            prompt: scen([
              '四個好朋友分一個{F}披薩，一人一份！先選要切成幾等份，再拿出其中一份。',
              '客人點了 1/4 個{F}披薩！先選要切成幾等份，再拿出正確的份數。',
              '一家人四個人分一個{F}披薩，要分得一樣多。先選切法，再拿一份。',
              '客人說：「{F}披薩給我四分之一就好。」先選要切成幾等份，再拿出客人要的。',
              '同組四位同學分一個{F}披薩，一人一塊。先選要切成幾等份，再拿出一塊。',
              '野餐墊上有一個{F}披薩，四個小朋友平分。先選切法，再拿出你的一份。',
              '奶奶說：「{F}披薩切成四等份，我吃其中一份。」先選切法，再拿出奶奶的一份。',
              '客人點了四分之一個{F}披薩外帶！先選要切成幾等份，再拿出正確的份數。'
            ]),
            ansText: '切 4 等份，拿 1 份 ＝ 1/4 個披薩',
            explain: '四個人平分，要切成 4 等份，一人拿 1 份，就是 1/4（四分之一）。'
          };
        } else if (kind === 'take24') {
          q = {
            kind, denom: 4, take: 2, cutChoices,
            prompt: scen([
              '客人點了 2/4 個{F}披薩！先選要切成幾等份，再拿出正確的份數。',
              '客人說：「{F}披薩給我四分之二。」先選要切成幾等份，再拿出客人要的份數。',
              '兩位客人各點了 1/4 個{F}披薩，要裝在同一個盒子。先選切法，再拿出他們的份數。',
              '你和哥哥各吃 1/4 個{F}披薩，合起來要拿幾份？先選切法，再拿出正確份數。',
              '客人點了四分之二個{F}披薩外帶！先選要切成幾等份，再拿出正確的份數。',
              '四個好朋友分{F}披薩，其中兩個人的一份要先裝盒。先選切法，再拿出這兩份。',
              '媽媽買了 2/4 個{F}披薩回家。先選要切成幾等份，再拿出正確的份數。',
              '客人說：「我和朋友一起吃，{F}披薩要四分之二。」先選切法，再拿出客人要的。'
            ]),
            ansText: '切 4 等份，拿 2 份 ＝ 2/4 個披薩',
            explain: '把一個披薩平分成 4 等份，拿其中 2 份，就是 2/4。'
          };
        } else if (kind === 'take34') {
          q = {
            kind, denom: 4, take: 3, cutChoices,
            prompt: scen([
              '客人點了 3/4 個{F}披薩！先選要切成幾等份，再拿出正確的份數。',
              '客人說：「{F}披薩給我四分之三。」先選要切成幾等份，再拿出客人要的份數。',
              '四個好朋友分{F}披薩，三個人的一份要先裝盒。先選切法，再拿出這三份。',
              '客人點了四分之三個{F}披薩外帶！先選要切成幾等份，再拿出正確的份數。',
              '爸爸買了 3/4 個{F}披薩回家。先選要切成幾等份，再拿出正確的份數。',
              '客人說：「我們三個人吃，{F}披薩要四分之三。」先選切法，再拿出客人要的。',
              '派對上{F}披薩要切四等份，只留一份給遲到的朋友，其他先裝盒。先選切法，再拿出要裝盒的份數。',
              '客人點了 3/4 個{F}披薩，還說要趁熱吃！先選要切成幾等份，再拿出正確的份數。'
            ]),
            ansText: '切 4 等份，拿 3 份 ＝ 3/4 個披薩',
            explain: '把一個披薩平分成 4 等份，拿其中 3 份，就是 3/4。'
          };
        } else if (kind === 'look') {
          // 看圖剩幾分之幾：剩 1/2、1/4、2/4、3/4 都會出現；選項不放等值分數避免爭議
          const looks = [
            [2, 1, '{F}披薩切成 2 等份，客人拿走一半，盤子上剩下的是幾分之幾？'],
            [2, 1, '盤子上的{F}披薩被拿走了一半，剩下的是幾分之幾？數數看！'],
            [4, 3, '{F}披薩切成 4 等份，客人拿走 3 份，盤子上剩下的是幾分之幾？'],
            [4, 3, '{F}披薩只剩下一小塊了！它原本切成 4 等份，剩下的是幾分之幾？'],
            [4, 2, '{F}披薩切成 4 等份，客人拿走 2 份，盤子上剩下的是幾分之幾？'],
            [4, 2, '看看盤子上的{F}披薩：切成 4 等份，剩下的是幾分之幾？數數看！'],
            [4, 2, '兩位客人各拿走 1 份{F}披薩（切成 4 等份），盤子上剩下幾分之幾？'],
            [4, 1, '{F}披薩切成 4 等份，客人拿走 1 份，盤子上剩下的是幾分之幾？'],
            [4, 1, '{F}披薩還剩好多！它切成 4 等份，只被拿走一小塊，剩下的是幾分之幾？'],
            [4, 1, '客人只拿走 1 份{F}披薩（切成 4 等份），盤子上剩下幾分之幾？'],
            [2, 1, '你和朋友平分{F}披薩，朋友把他的一半拿走了，你的剩下幾分之幾？'],
            [4, 3, '四個好朋友分{F}披薩，三個人都拿走了，盤子上剩下的是幾分之幾？']
          ];
          const [denom, removed, text] = looks[vi % looks.length];
          const remain = denom - removed;
          const options = denom === 2
            ? [{ a: 1, b: 2 }, { a: 1, b: 4 }, { a: 3, b: 4 }]
            : [{ a: 1, b: 4 }, { a: 2, b: 4 }, { a: 3, b: 4 }];
          q = {
            kind, denom, take: remain, removed,
            prompt: text.replaceAll('{F}', flavor),
            options: shuffle(options),
            ansText: `剩下 ${remain}/${denom} 個披薩`,
            explain: remain === 2 && denom === 4
              ? '4 等份裡剩下 2 份，就是 2/4，和一半一樣多。'
              : `${denom} 等份裡剩下 ${remain} 份，就是 ${remain}/${denom}。`
          };
        } else {
          // 等值概念：披薩已切 4 等份，客人要一半（1/2），要拿幾份才一樣多（不寫出份數）
          q = {
            kind, denom: 4, take: 2,
            prompt: scen([
              '你是披薩店老闆。客人想要半個{F}披薩，可是店裡的披薩已經切成 4 等份了，要拿幾份才一樣多？',
              '客人點了 1/2 個{F}披薩，可是披薩已經切成 4 等份，要拿幾份才對？',
              '你和妹妹平分{F}披薩，披薩已經切成 4 等份，你的一半要拿幾份？',
              '客人說：「{F}披薩一半就好。」可是披薩切成 4 等份了，要拿幾份給客人？',
              '媽媽要半個{F}披薩，盤子上的披薩切成 4 等份，要拿幾份才是一半？',
              '兩個小朋友平分一個{F}披薩，披薩已經切成 4 等份，一個人要拿幾份？',
              '客人點了二分之一個{F}披薩，可是店裡只剩切成 4 等份的，要拿幾份？',
              '野餐時{F}披薩切成 4 等份，你想吃半個，要拿幾份放進盤子？'
            ]),
            ansText: '切 4 等份，拿 2 份 ＝ 2/4，和 1/2（一半）一樣多',
            explain: '一半是把披薩平分成 2 份拿 1 份；切成 4 等份時，拿 2 份合起來也是一半，所以 2/4 和 1/2 一樣多。'
          };
        }
      } else {
        const kind = ['cut', 'look', 'equiv', 'addsub'][seed % 4];
        const flavor = ['起司', '蘑菇', '鳳梨', '玉米', '火腿', '蔬菜', '番茄', '海鮮'][seed % 8];
        if (kind === 'cut') {
          const denom = pick([3, 4, 5, 6, 8, 10, 12]);
          const take = ri(1, denom - 1);
          const pool = [3, 4, 5, 6, 8, 10, 12].filter(d => d !== denom);
          const cutChoices = shuffle([denom, ...shuffle(pool).slice(0, 3)]).sort((x, y) => x - y);
          q = {
            kind, denom, take, cutChoices,
            prompt: `你是披薩店老闆。客人點了 ${take}/${denom} 個${flavor}披薩！先選要切成幾等份，再拿出正確的份數。`,
            ansText: `切 ${denom} 等份，拿 ${take} 份 ＝ ${take}/${denom}`,
            explain: `分母 ${denom} 表示切成 ${denom} 等份，分子 ${take} 表示拿 ${take} 份，所以是 ${take}/${denom}。`
          };
        } else if (kind === 'look') {
          const denom = pick([3, 4, 5, 6, 8, 10, 12]);
          const removed = ri(1, denom - 1);
          const remain = denom - removed;
          const cand = [{ a: remain, b: denom }];
          if (removed !== remain) cand.push({ a: removed, b: denom });
          let guard = 0;
          while (cand.length < 4 && guard++ < 50) {
            const a = ri(1, denom - 1);
            if (!cand.some(c => c.a === a && c.b === denom)) cand.push({ a, b: denom });
          }
          q = {
            kind, denom, take: remain, removed,
            prompt: `${flavor}披薩切成 ${denom} 等份，客人拿走 ${removed} 份，盤子上剩下幾分之幾？`,
            options: shuffle(cand),
            ansText: `剩下 ${remain}/${denom}`,
            explain: `${denom} 份拿走 ${removed} 份，剩 ${denom} − ${removed} ＝ ${remain} 份，就是 ${remain}/${denom}。`
          };
        } else if (kind === 'equiv') {
          const base = pick([{ a: 1, b: 2 }, { a: 1, b: 3 }, { a: 2, b: 3 }, { a: 1, b: 4 }, { a: 3, b: 4 }, { a: 1, b: 6 }, { a: 5, b: 6 }, { a: 2, b: 4 }, { a: 2, b: 6 }, { a: 3, b: 6 }, { a: 4, b: 6 }]);
          const k = pick([2, 3, 4].filter(x => base.b * x <= 12));
          const denom = base.b * k;
          const take = base.a * k;
          q = {
            kind, denom, take, baseA: base.a, baseB: base.b, mult: k,
            prompt: `你是披薩店老闆。客人點了 ${base.a}/${base.b} 個${flavor}披薩，可是店裡的披薩已經切成 ${denom} 等份了，要拿幾份才一樣多？`,
            ansText: `${base.a}/${base.b} ＝ ${take}/${denom}，拿 ${take} 份`,
            explain: `${base.a}/${base.b} 的分子分母同乘 ${k}，等於 ${take}/${denom}，所以拿 ${take} 份。`
          };
        } else {
          const denom = pick([4, 5, 6, 8, 10, 12]);
          const isAdd = seed % 8 < 4;
          let a, b, take;
          if (isAdd) {
            a = ri(1, denom - 2);
            b = ri(1, denom - a - 1);
            take = a + b;
            q = {
              kind, denom, take, a, b, op: '+',
              prompt: `你是披薩店老闆。客人先點 ${a}/${denom} 個${flavor}披薩，又加點 ${b}/${denom} 個（披薩切成 ${denom} 等份），總共要拿幾份？`,
              ansText: `${a}/${denom} ＋ ${b}/${denom} ＝ ${take}/${denom}，拿 ${take} 份`,
              explain: `同分母加法：分母不變，分子相加，${a} ＋ ${b} ＝ ${take}，所以是 ${take}/${denom}。`
            };
          } else {
            a = ri(2, denom - 1);
            b = ri(1, a - 1);
            take = a - b;
            q = {
              kind, denom, take, a, b, op: '−',
              prompt: `你是披薩店老闆。客人本來點 ${a}/${denom} 個${flavor}披薩，後來取消 ${b}/${denom} 個（披薩切成 ${denom} 等份），最後要拿幾份？`,
              ansText: `${a}/${denom} − ${b}/${denom} ＝ ${take}/${denom}，拿 ${take} 份`,
              explain: `同分母減法：分母不變，分子相減，${a} − ${b} ＝ ${take}，所以是 ${take}/${denom}。`
            };
          }
        }
      }
      q.id = `pizza_${lv}_${seed}`;
      q.level = lv;
      q.seed = seed;
      bank.push(q);
    }
    return bank;
  }

  // SVG 披薩：denom 等份；removed 前幾份顯示空盤；selected 為已選份索引 Set；whole=true 未切
  function pizzaSvg(q, state) {
    const cx = 110, cy = 110, R = 96, rIn = 0;
    const denom = state.whole ? 1 : q.denom;
    const rng = pizzaRng(q.seed * 40503 + 7);
    const toppings = [];
    const topColors = ['#dc2626', '#16a34a', '#7c2d12', '#facc15'];
    let parts = '';
    // 盤子
    parts += `<defs><radialGradient id="pizzaCheese" cx="0.38" cy="0.32" r="0.85"><stop offset="0" stop-color="#fde68a"/><stop offset="0.55" stop-color="#fbbf24"/><stop offset="1" stop-color="#d97706"/></radialGradient><radialGradient id="pizzaPlate" cx="0.38" cy="0.3" r="0.9"><stop offset="0" stop-color="#ffffff"/><stop offset="0.7" stop-color="#e2e8f0"/><stop offset="1" stop-color="#94a3b8"/></radialGradient></defs><ellipse cx="${cx}" cy="${cy+8}" rx="104" ry="100" fill="rgba(0,0,0,0.35)"/><circle cx="${cx}" cy="${cy}" r="106" fill="url(#pizzaPlate)" stroke="#94a3b8" stroke-width="3"/>`;
    for (let i = 0; i < denom; i++) {
      const a0 = -Math.PI / 2 + (i / denom) * Math.PI * 2;
      const a1 = -Math.PI / 2 + ((i + 1) / denom) * Math.PI * 2;
      const mid = (a0 + a1) / 2;
      const isRemoved = !state.whole && q.removed && i < q.removed;
      const isSel = state.selected && state.selected.has(i);
      const off = isSel ? 14 : 0;
      const ox = Math.cos(mid) * off, oy = Math.sin(mid) * off;
      const x0 = cx + ox + Math.cos(a0) * R, y0 = cy + oy + Math.sin(a0) * R;
      const x1 = cx + ox + Math.cos(a1) * R, y1 = cy + oy + Math.sin(a1) * R;
      const large = (a1 - a0) > Math.PI ? 1 : 0;
      const d = denom === 1
        ? ''
        : `M ${cx + ox} ${cy + oy} L ${x0.toFixed(1)} ${y0.toFixed(1)} A ${R} ${R} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z`;
      if (denom === 1) {
        parts += `<circle class="pizza-slice" data-i="0" cx="${cx}" cy="${cy}" r="${R}" fill="url(#pizzaCheese)" stroke="#b45309" stroke-width="10"/>`;
      } else if (isRemoved) {
        parts += `<path class="pizza-slice is-removed" data-i="${i}" d="${d}" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="2" stroke-dasharray="5 4"/>`;
      } else {
        parts += `<path class="pizza-slice${isSel ? ' is-sel' : ''}" data-i="${i}" d="${d}" fill="${isSel ? '#f59e0b' : 'url(#pizzaCheese)'}" stroke="#b45309" stroke-width="3" stroke-linejoin="round"/>`;
        // 餅皮弧
        parts += `<path d="M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${R} ${R} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}" fill="none" stroke="#d97706" stroke-width="9" pointer-events="none"/>`;
      }
      if (!isRemoved) {
        const nTop = denom === 1 ? 14 : Math.max(2, Math.round(16 / denom));
        for (let t = 0; t < nTop; t++) {
          const ang = a0 + (0.18 + rng() * 0.64) * (a1 - a0);
          const rr = R * (0.3 + rng() * 0.55);
          const tx = cx + ox + Math.cos(ang) * rr, ty = cy + oy + Math.sin(ang) * rr;
          const col = topColors[Math.floor(rng() * topColors.length)];
          toppings.push(`<circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="${col === '#dc2626' ? 7 : 4.5}" fill="${col}" opacity="0.95" stroke="rgba(0,0,0,0.25)" stroke-width="1" pointer-events="none"/><circle cx="${(tx-1.5).toFixed(1)}" cy="${(ty-1.5).toFixed(1)}" r="1.6" fill="rgba(255,255,255,0.55)" pointer-events="none"/>`);
        }
      }
    }
    return `<svg class="pizza-svg${state.cutting ? ' is-cutting' : ''}" viewBox="0 0 220 220" role="img" aria-label="披薩">${parts}${toppings.join('')}</svg>`;
  }

  function startFractionPizza() {
    const level = App.state.level === 'k' ? 'g12' : App.state.level;
    const battle = App.createBattle({ capBossHp: 8 });
    const monster = battle.monster();
    const bank = buildPizzaBank(level);
    const queue = App.smartShuffle('fractionPizza_' + level, bank, x => x.id);
    let idx = 0, correct = 0, mistakes = 0, ended = false, locked = false;
    let nextTimer = null, hintTimer = null;
    const history = [];

    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $body = el('div');

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $score.textContent = `🍕 出餐 ${correct} / ${battle.bossMaxHp()} 位客人`;
    }
    function fracNode(a, b) {
      return el('span', { class: 'pizza-frac' },
        el('span', { class: 'pizza-frac-num' }, String(a)),
        el('span', { class: 'pizza-frac-den' }, String(b)));
    }

    function show() {
      clearTimeout(nextTimer);
      if (battle.isHeroDead() || battle.isBossDead()) return finish();
      locked = false;
      updateHud();
      $body.innerHTML = '';
      const q = queue[idx % queue.length];
      let hist = history.find(h => h.id === q.id);
      if (!hist) {
        hist = { id: q.id, q: q.prompt, ans: q.ansText, tip: q.explain, wrong: false };
        history.push(hist);
      }
      const selected = new Set();
      let stage = q.cutChoices ? 'cut' : (q.options ? 'options' : 'take');

      const $pizzaWrap = el('div', { class: 'pizza-wrap' });
      const $box = el('div', { class: 'pizza-box' }, '📦 盒子裡：0 份');
      const $stage = el('div', { class: 'pizza-stage' });
      const $fb = el('div');

      function renderPizza(cutting) {
        $pizzaWrap.innerHTML = pizzaSvg(q, {
          whole: stage === 'cut',
          selected,
          cutting: !!cutting
        });
        if (stage === 'take') {
          $pizzaWrap.querySelectorAll('.pizza-slice').forEach(node => {
            node.addEventListener('click', () => {
              if (locked || ended) return;
              const i = Number(node.getAttribute('data-i'));
              if (selected.has(i)) selected.delete(i);
              else { selected.add(i); flyToBox(node); }
              App.sfx('flip');
              renderPizza(false);
              renderStage();
            });
          });
        }
        $box.textContent = `📦 盒子裡：${selected.size} 份`;
      }
      function flyToBox(fromNode) {
        try {
          const a = fromNode.getBoundingClientRect();
          const b = $box.getBoundingClientRect();
          if (!a.width || !b.width || !document.body.animate) return;
          const clone = el('div', { class: 'pizza-fly' }, '🍕');
          clone.style.left = (a.left + a.width / 2 - 18) + 'px';
          clone.style.top = (a.top + a.height / 2 - 18) + 'px';
          document.body.appendChild(clone);
          const anim = clone.animate([
            { transform: 'translate(0,0) scale(1) rotate(0deg)', opacity: 1 },
            { transform: `translate(${b.left + b.width / 2 - (a.left + a.width / 2)}px, ${b.top + b.height / 2 - (a.top + a.height / 2)}px) scale(.55) rotate(40deg)`, opacity: .85 }
          ], { duration: 420, easing: 'ease-in-out' });
          anim.onfinish = () => clone.remove();
          setTimeout(() => clone.remove(), 650);
        } catch (e) { /* 動畫失敗不影響遊戲 */ }
      }
      function wrongFeedback(msg) {
        mistakes++;
        hist.wrong = true;
        battle.hitHero();
        updateHud();
        $pizzaWrap.classList.remove('is-wrong');
        void $pizzaWrap.offsetWidth;
        $pizzaWrap.classList.add('is-wrong');
        $fb.innerHTML = '';
        $fb.appendChild(el('div', { class: 'feedback bad' },
          `🙅 客人搖頭：「${msg}」被 ${monster.zh} 咬一口 (-${battle.bossAtk()} ❤️)`));
        if (battle.isHeroDead()) {
          locked = true;
          nextTimer = setTimeout(finish, 1200);
        }
      }
      function succeed() {
        locked = true;
        correct++;
        battle.hitBoss();
        App.confetti(26);
        updateHud();
        $fb.innerHTML = '';
        $fb.appendChild(el('div', { class: 'feedback good' },
          el('div', null, `🎉 出餐成功！${q.ansText}，客人開心帶走！`),
          el('span', { class: 'meaning' }, `💡 ${q.explain}`)
        ));
        renderStage();
        const isDone = battle.isHeroDead() || battle.isBossDead();
        nextTimer = setTimeout(() => {
          if (isDone) return finish();
          idx++;
          show();
        }, 2300);
      }

      function renderStage() {
        $stage.innerHTML = '';
        if (locked) return;
        if (stage === 'cut') {
          $stage.appendChild(el('div', { class: 'pizza-stage-label' }, '🔪 第一步：要切成幾等份？'));
          const row = el('div', { class: 'pizza-btn-row' });
          q.cutChoices.forEach(d => {
            const btn = el('button', { class: 'action-btn c-orange pizza-cut-btn', 'data-cut': String(d) }, `切 ${d} 等份`);
            btn.addEventListener('click', () => {
              if (locked || ended) return;
              if (d === q.denom) {
                App.sfx('flip');
                stage = 'take';
                renderPizza(true);
                renderStage();
                $fb.innerHTML = '';
                $fb.appendChild(el('div', { class: 'feedback good' },
                  level === 'g12'
                    ? `✅ 切成 ${d} 等份了！第二步：點披薩，拿出客人要的份數放進盒子。`
                    : `✅ 切成 ${d} 等份了！第二步：點披薩拿出 ${q.take} 份放進盒子。`));
              } else {
                btn.disabled = true;
                btn.classList.add('is-wrong-btn');
                wrongFeedback(level === 'g12' ? '不是切這樣喔，想想看要平分成幾份！' : `分母是 ${q.denom}，要切成 ${q.denom} 等份才對喔！`);
              }
            });
            row.appendChild(btn);
          });
          $stage.appendChild(row);
        } else if (stage === 'take') {
          $stage.appendChild(el('div', { class: 'pizza-stage-label' },
            '👆 點披薩拿份數放進盒子（再點一次可以放回去）'));
          const submit = el('button', { class: 'action-btn c-green pizza-submit' }, '✅ 出餐！');
          submit.addEventListener('click', () => {
            if (locked || ended) return;
            if (selected.size === q.take) succeed();
            else if (selected.size < q.take) wrongFeedback('份數還不夠喔，再多拿一點！');
            else wrongFeedback('拿太多了啦，放回去一點！');
          });
          $stage.appendChild(el('div', { class: 'pizza-btn-row' }, submit));
        } else {
          $stage.appendChild(el('div', { class: 'pizza-stage-label' }, '🤔 選出正確的分數'));
          const row = el('div', { class: 'pizza-btn-row' });
          q.options.forEach(opt => {
            const btn = el('button', { class: 'action-btn c-blue pizza-opt-btn', 'data-frac': `${opt.a}/${opt.b}` }, fracNode(opt.a, opt.b));
            btn.addEventListener('click', () => {
              if (locked || ended) return;
              if (opt.a === q.take && opt.b === q.denom) {
                // 剩下的份高亮
                for (let i = q.removed || 0; i < q.denom; i++) selected.add(i);
                renderPizza(false);
                succeed();
              } else {
                btn.disabled = true;
                btn.classList.add('is-wrong-btn');
                wrongFeedback('不對喔，數數看盤子上剩下幾份、總共切幾份！');
              }
            });
            row.appendChild(btn);
          });
          $stage.appendChild(row);
        }
      }

      // 放大鏡道具：提示下一步（正確切法／還差幾份／正確選項閃爍）
      if (battle.setOptionHintFn) {
        battle.setOptionHintFn(() => {
          if (ended || locked) return false;
          let target = null;
          if (stage === 'cut') target = $stage.querySelector(`[data-cut="${q.denom}"]`);
          else if (stage === 'options') target = $stage.querySelector(`[data-frac="${q.take}/${q.denom}"]`);
          else target = $box;
          if (!target) return false;
          target.classList.add('is-hint');
          if (stage === 'take') {
            const need = q.take - selected.size;
            $fb.innerHTML = '';
            $fb.appendChild(el('div', { class: 'feedback good' },
              need > 0 ? `🔍 提示：還要再拿 ${need} 份喔！` : need < 0 ? `🔍 提示：多拿了 ${-need} 份，放回去吧！` : '🔍 提示：份數剛剛好，按出餐吧！'));
          }
          clearTimeout(hintTimer);
          hintTimer = setTimeout(() => target.classList.remove('is-hint'), 2600);
          return true;
        });
      }

      const $card = el('div', { class: 'question-card pizza-card' },
        el('div', { class: 'prompt pizza-prompt' }, '🍕 ' + q.prompt),
        $pizzaWrap,
        $box,
        $stage
      );
      if (App.speakBtn) {
        const $speak = App.speakBtn(() => q.prompt);
        if ($speak) $card.appendChild($speak);
      }
      renderPizza(false);
      renderStage();
      $body.append($card, $fb);
    }

    function finish() {
      ended = true;
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `被 LV.${monster.tier} ${monster.zh} 打敗了！` }
        : { emoji: '🏆', title: `分數披薩大師！打倒 LV.${monster.tier} ${monster.zh}！` };
      const { extra, modal } = App.buildQuizReview(history, '🍕 分數披薩店解析');
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `出餐成功 ${correct} / ${battle.bossMaxHp()} 位客人（失誤 ${mistakes} 次・剩餘 ${battle.heroHp()} ❤️）`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: startFractionPizza, extra, modal
      });
    }

    updateHud();
    App.setScreen([
      el('div', { class: 'hud' }, $progress, $score),
      battle.el,
      $body
    ], { title: `${App.levelTitle()}｜分數披薩店` });

    show();
    App.onCleanup(() => { clearTimeout(nextTimer); clearTimeout(hintTimer); });
  }


  /* ---------- 🧮 直式計算擂台（珊珊：兩位數加減；Vic：三位數加減／兩位數×一位數／兩位數÷一位數；Ollie 不開放） ---------- */
  function columnRng(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const COLUMN_PLACES = ['個位', '十位', '百位', '千位'];
  function columnDigit(n, place) { return Math.floor(n / Math.pow(10, place)) % 10; }
  function columnFromDigits(digits) {
    return digits.reduce((sum, d, i) => sum + d * Math.pow(10, i), 0);
  }

  // 依指定每一位的進位／退位與否，逐位生成加減法（保證進退位比例充足、答案位數不縮水）
  function genColumnAddSub(rng, kind, width, flags, chain) {
    const ri = (min, max) => min + Math.floor(rng() * (max - min + 1));
    const aDigits = [], bDigits = [];
    let carryIn = 0, borrowIn = 0;
    for (let i = 0; i < width; i++) {
      const want = i < width - 1 ? !!flags[i] : false;
      let da = 0, db = 0, guard = 0;
      while (guard++ < 500) {
        da = (chain && i === 1) ? 0 : ri(i === width - 1 ? 1 : 0, 9);
        db = (chain && i === 1) ? ri(1, 8) : ri(i === width - 1 ? 1 : 0, 9);
        if (kind === 'add') {
          const total = da + db + carryIn;
          if ((total >= 10) !== want) continue;
          if (i === width - 1 && total < 1) continue;
        } else {
          const eff = da - borrowIn;
          const borrowOut = eff < db;
          const digit = eff + (borrowOut ? 10 : 0) - db;
          if (borrowOut !== want) continue;
          if (i === width - 1 && digit < 1) continue;
        }
        break;
      }
      aDigits.push(da);
      bDigits.push(db);
      if (kind === 'add') carryIn = (da + db + carryIn >= 10) ? 1 : 0;
      else borrowIn = (da - borrowIn < db) ? 1 : 0;
    }
    return { a: columnFromDigits(aDigits), b: columnFromDigits(bDigits) };
  }

  function makeColumnQuestion(lv, kind, a, b, seed) {
    const steps = [];
    let answer = 0, remainder = null, quotient = null, width = 2;
    let prompt = '', ansText = '', explain = '';
    const carryPlaces = [], borrowPlaces = [];

    if (kind === 'add' || kind === 'sub') {
      const isAdd = kind === 'add';
      answer = isAdd ? a + b : a - b;
      width = String(a).length;
      let carryIn = 0, borrowIn = 0;
      for (let i = 0; i < width; i++) {
        const da = columnDigit(a, i), db = columnDigit(b, i);
        const place = COLUMN_PLACES[i];
        if (isAdd) {
          const total = da + db + carryIn;
          const digit = total % 10;
          const carryOut = total >= 10 ? 1 : 0;
          if (carryOut) carryPlaces.push(i);
          steps.push({
            key: 'place' + i, place: i, digit,
            label: i === 0
              ? `先算個位：${da} ＋ ${db}（滿 10 記得進位）`
              : `算${place}：${da} ＋ ${db}${carryIn ? `，再加進位的 ${carryIn}` : ''}`,
            hint: carryOut
              ? `🔍 ${da} ＋ ${db}${carryIn ? ` ＋ ${carryIn}` : ''} ＝ ${total}，滿 10 要進位：${place}寫 ${digit}，1 進到${COLUMN_PLACES[i + 1]}。`
              : `🔍 ${da} ＋ ${db}${carryIn ? ` ＋ ${carryIn}` : ''} ＝ ${total}，把這個數字寫在${place}。`,
            wrong: carryOut
              ? `再想想${place}：${da} ＋ ${db}${carryIn ? ` ＋ 進位的 ${carryIn}` : ''} 滿 10 了，要進位喔！`
              : `再算一次${place}：${da} ＋ ${db}${carryIn ? ` ＋ 進位的 ${carryIn}` : ''} 是多少？`,
            success: carryOut
              ? `${place} ${da} ＋ ${db}${carryIn ? ` ＋ ${carryIn}` : ''} ＝ ${total}，寫 ${digit}，進 1 到${COLUMN_PLACES[i + 1]}！`
              : `${place} ${da} ＋ ${db}${carryIn ? ` ＋ ${carryIn}` : ''} ＝ ${total}，寫 ${digit}！`,
            markAfter: carryOut ? { place: i + 1, text: '1', kind: 'carry' } : null
          });
          carryIn = carryOut;
        } else {
          const eff = da - borrowIn;
          const borrowOut = eff < db ? 1 : 0;
          const digit = eff + (borrowOut ? 10 : 0) - db;
          if (borrowOut) borrowPlaces.push(i);
          const effText = borrowIn
            ? (da === 0 ? `${da} 被借走 1 後不夠，要再向${COLUMN_PLACES[i + 1]}借 1 變 9` : `${da} 被借走 1，剩 ${eff}`)
            : `${da}`;
          // 借位徽章直接顯示借完剩下的數字（如 6 被借走顯示 5），
          // 不再寫「−1」讓孩子再算一次；被借位是 0 的連續借位，
          // 該位向更高位借 1 後借給低位，剩下 9（與下一步 effText 一致）
          const borrowFromDigit = columnDigit(a, i + 1);
          const borrowRemain = borrowFromDigit === 0 ? 9 : borrowFromDigit - 1;
          steps.push({
            key: 'place' + i, place: i, digit,
            label: i === 0
              ? `先算個位：${da} − ${db}（不夠減要向十位借 1）`
              : `算${place}：${effText}，再減 ${db}`,
            hint: borrowOut
              ? `🔍 ${place}不夠減，向${COLUMN_PLACES[i + 1]}借 1 變 ${eff + 10}，${eff + 10} − ${db} ＝ ${digit}。`
              : `🔍 ${eff} − ${db} ＝ ${digit}，把這個數字寫在${place}。`,
            wrong: borrowOut
              ? `再想想${place}：${eff} 不夠減 ${db}，要向${COLUMN_PLACES[i + 1]}借 1 變 ${eff + 10} 喔！`
              : `再算一次${place}：${eff} − ${db} 是多少？`,
            success: borrowOut
              ? `${place}不夠減，向${COLUMN_PLACES[i + 1]}借 1：${eff + 10} − ${db} ＝ ${digit}，寫 ${digit}！`
              : `${place} ${eff} − ${db} ＝ ${digit}，寫 ${digit}！`,
            markAfter: borrowOut ? { place: i + 1, text: String(borrowRemain), kind: 'borrow' } : null,
            borrowIntoPlace: borrowOut ? i : null,
            borrowFromPlace: borrowOut ? i + 1 : null
          });
          borrowIn = borrowOut;
        }
      }
      prompt = isAdd
        ? `怪獸丟出算式 ${a} ＋ ${b}！你是擂台小算手，從個位開始一格一格直式算完打倒牠！`
        : `怪獸丟出算式 ${a} − ${b}！你是擂台小算手，從個位開始一格一格直式算完打倒牠！`;
      ansText = `${a} ${isAdd ? '＋' : '−'} ${b} ＝ ${answer}`;
      explain = steps.map(s => s.success).join(' ');
    } else if (kind === 'mul') {
      answer = a * b;
      width = String(answer).length;
      let carryIn = 0;
      for (let i = 0; i < width; i++) {
        const place = COLUMN_PLACES[i];
        if (i >= 2) {
          // 百位就是十位進上來的數字，直接寫下來
          steps.push({
            key: 'place' + i, place: i, digit: carryIn,
            label: `最後算${place}：把十位進上來的數字寫下來`,
            hint: `🔍 十位算完進了 ${carryIn} 到百位，把它寫下來就完成囉！`,
            wrong: `再想想：十位進到百位的是幾？把它寫在百位。`,
            success: `百位寫進位的 ${carryIn}，算完囉！`,
            markAfter: null
          });
          carryIn = 0;
          continue;
        }
        const da = columnDigit(a, i);
        const total = da * b + carryIn;
        const digit = total % 10;
        const carryOut = Math.floor(total / 10);
        if (carryOut) carryPlaces.push(i);
        steps.push({
          key: 'place' + i, place: i, digit,
          label: i === 0
            ? `先算個位：${da} × ${b}（滿 10 記得進位）`
            : `算${place}：${da} × ${b}${carryIn ? `，再加進位的 ${carryIn}` : ''}`,
          hint: carryOut
            ? `🔍 ${da} × ${b}${carryIn ? ` ＋ ${carryIn}` : ''} ＝ ${total}，${place}寫 ${digit}，${carryOut} 進到${COLUMN_PLACES[i + 1]}。`
            : `🔍 ${da} × ${b}${carryIn ? ` ＋ ${carryIn}` : ''} ＝ ${total}，把這個數字寫在${place}。`,
          wrong: carryOut
            ? `再想想${place}：${da} × ${b}${carryIn ? ` ＋ 進位的 ${carryIn}` : ''} 滿 10 了，要進位喔！`
            : `再算一次${place}：${da} × ${b}${carryIn ? ` ＋ 進位的 ${carryIn}` : ''} 是多少？`,
          success: carryOut
            ? `${place} ${da} × ${b}${carryIn ? ` ＋ ${carryIn}` : ''} ＝ ${total}，寫 ${digit}，進 ${carryOut} 到${COLUMN_PLACES[i + 1]}！`
            : `${place} ${da} × ${b}${carryIn ? ` ＋ ${carryIn}` : ''} ＝ ${total}，寫 ${digit}！`,
          markAfter: carryOut ? { place: i + 1, text: String(carryOut), kind: 'carry' } : null
        });
        carryIn = carryOut;
      }
      prompt = `怪獸丟出算式 ${a} × ${b}！你是擂台小算手，從個位開始乘，一格一格直式算完打倒牠！`;
      ansText = `${a} × ${b} ＝ ${answer}`;
      explain = steps.map(s => s.success).join(' ');
    } else {
      // 除法：兩位數 ÷ 一位數，商與餘數分開填，過程列（乘、減、放下）逐步顯示
      quotient = Math.floor(a / b);
      remainder = a % b;
      answer = quotient;
      width = 2;
      const aTens = columnDigit(a, 1), aOnes = columnDigit(a, 0);
      const qTens = quotient >= 10 ? Math.floor(quotient / 10) : null;
      const qOnes = quotient % 10;
      let partial = a;
      if (qTens !== null) {
        const prod1 = qTens * b;
        const r1 = aTens - prod1;
        partial = r1 * 10 + aOnes;
        steps.push({
          key: 'qTens', place: 1, digit: qTens,
          label: `先看十位：${aTens} ÷ ${b}，商寫在十位的上面`,
          hint: `🔍 想想 ${b} 的乘法：${b} × ${qTens} ＝ ${prod1}，最接近 ${aTens} 又不超過它，商的十位是 ${qTens}。`,
          wrong: `再想想：${b} 乘幾最接近 ${aTens}，又不會超過 ${aTens}？`,
          success: `商的十位是 ${qTens}：${b} × ${qTens} ＝ ${prod1}，${aTens} − ${prod1} ＝ ${r1}，再把個位 ${aOnes} 放下來變 ${partial}。`,
          work: { prod1, r1, partial }
        });
      }
      const prod2 = qOnes * b;
      steps.push({
        key: 'qOnes', place: 0, digit: qOnes,
        label: qTens !== null
          ? `再算 ${partial} ÷ ${b}，商寫在個位的上面`
          : `十位 ${aTens} 不夠分給 ${b}，直接看 ${a} ÷ ${b}，商寫在個位的上面`,
        hint: `🔍 想想 ${b} 的乘法：${b} × ${qOnes} ＝ ${prod2}，最接近 ${partial} 又不超過它，商的個位是 ${qOnes}。`,
        wrong: `再想想：${b} 乘幾最接近 ${partial}，又不會超過 ${partial}？`,
        success: `商的個位是 ${qOnes}：${b} × ${qOnes} ＝ ${prod2}，${partial} − ${prod2} ＝ ${remainder}。`,
        work: { prod2, partial }
      });
      steps.push({
        key: 'remainder', place: -1, digit: remainder,
        label: `最後填餘數（餘數要比除數 ${b} 小）`,
        hint: remainder === 0
          ? `🔍 ${partial} − ${prod2} ＝ 0，剛好分完，餘數是 0。`
          : `🔍 ${partial} − ${prod2} ＝ ${remainder}，剩下的就是餘數，而且要比除數 ${b} 小。`,
        wrong: `再想想：${partial} 減掉 ${b} × ${qOnes} 之後，剩下多少？餘數要比 ${b} 小喔！`,
        success: remainder === 0 ? '剛好分完，餘數是 0！' : `餘數是 ${remainder}，比除數 ${b} 小，正確！`
      });
      prompt = `把 ${a} 顆糖平分給 ${b} 位朋友，每人幾顆、剩幾顆？你是擂台小算手，用直式一格一格算完！`;
      ansText = `${a} ÷ ${b} ＝ ${quotient} … ${remainder}（商 ${quotient}，餘數 ${remainder}）`;
      explain = steps.map(s => s.success).join(' ')
        + ` 檢查：${b} × ${quotient} ＋ ${remainder} ＝ ${a}，餘數 ${remainder} 比除數 ${b} 小。`;
    }

    return {
      id: `column_${lv}_${seed}`, level: lv, seed, kind, a, b,
      op: kind === 'add' ? '＋' : (kind === 'sub' ? '−' : (kind === 'mul' ? '×' : '÷')),
      answer, quotient, remainder, width, steps,
      carryPlaces, borrowPlaces,
      hasCarry: carryPlaces.length > 0,
      hasBorrow: borrowPlaces.length > 0,
      prompt, ansText, explain
    };
  }

  function buildColumnBank(level) {
    const lv = level === 'k' ? 'g12' : level; // Ollie 不開放；54088 切到 k 時以珊珊版體驗
    // 珊珊：兩位數加減，進位／退位各占 3/5；Vic：三位數加減（進退位 3/4，含連續借位）、乘法、除法各 1/4
    const patterns = lv === 'g12'
      ? [
        { kind: 'add', flags: [true] }, { kind: 'sub', flags: [true] },
        { kind: 'add', flags: [true] }, { kind: 'sub', flags: [false] },
        { kind: 'add', flags: [false] }, { kind: 'sub', flags: [true] },
        { kind: 'add', flags: [true] }, { kind: 'sub', flags: [true] },
        { kind: 'add', flags: [false] }, { kind: 'sub', flags: [false] }
      ]
      : [
        { kind: 'add', flags: [true, false] }, { kind: 'sub', flags: [true, false] },
        { kind: 'mul', carry: true }, { kind: 'div', div: 'two-nonzero' },
        { kind: 'add', flags: [false, true] }, { kind: 'sub', flags: [false, true] },
        { kind: 'mul', carry: true }, { kind: 'div', div: 'two-zero' },
        { kind: 'add', flags: [true, true] }, { kind: 'sub', flags: [true, true] },
        { kind: 'mul', carry: false }, { kind: 'div', div: 'two-nonzero' },
        { kind: 'add', flags: [false, false] }, { kind: 'sub', flags: [false, false] },
        { kind: 'mul', carry: true }, { kind: 'div', div: 'one-nonzero' }
      ];
    const N = lv === 'g12' ? 150 : 160;
    const bank = [];
    const seenExpr = new Set();
    for (let seed = 1; seed <= N; seed++) {
      const rng = columnRng(seed * 2654435761 + lv.charCodeAt(0) * 131 + lv.length * 17);
      const ri = (min, max) => min + Math.floor(rng() * (max - min + 1));
      const pat = patterns[(seed - 1) % patterns.length];
      let cand = null, guard = 0;
      while (guard++ < 200) {
        if (pat.kind === 'add' || pat.kind === 'sub') {
          const chain = pat.kind === 'sub' && pat.flags[0] && pat.flags[1]
            && Math.floor((seed - 1) / patterns.length) % 2 === 1;
          cand = genColumnAddSub(rng, pat.kind, lv === 'g12' ? 2 : 3, pat.flags, chain);
        } else if (pat.kind === 'mul') {
          const a = ri(1, 9) * 10 + ri(1, 9);
          const b = ri(2, 9);
          if ((columnDigit(a, 0) * b >= 10) !== pat.carry) continue;
          cand = { a, b };
        } else {
          const b = ri(2, 9);
          const qMax = Math.floor(99 / b);
          const q = pat.div === 'one-nonzero' ? ri(3, 9) : ri(11, Math.max(11, qMax));
          const r = pat.div === 'two-zero' ? 0 : ri(1, b - 1);
          const a = b * q + r;
          if (a < 12 || a > 99) continue;
          if (pat.div !== 'one-nonzero' && q < 10) continue;
          cand = { a, b };
        }
        const exprKey = `${pat.kind}:${cand.a}:${cand.b}`;
        if (seenExpr.has(exprKey)) continue;
        seenExpr.add(exprKey);
        break;
      }
      bank.push(makeColumnQuestion(lv, pat.kind, cand.a, cand.b, seed));
    }
    return bank;
  }

  function startColumnMath() {
    const level = App.state.level === 'k' ? 'g12' : App.state.level;
    const battle = App.createBattle({ capBossHp: 8 });
    const monster = battle.monster();
    const bank = buildColumnBank(level);
    const queue = App.smartShuffle('columnMath_' + level, bank, x => x.id);
    let idx = 0, correct = 0, mistakes = 0, ended = false, locked = false;
    let nextTimer = null, hintTimer = null, shakeTimer = null;
    let activeChoose = null;
    const history = [];

    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $body = el('div');

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $score.textContent = `🧮 算完 ${correct} / ${battle.bossMaxHp()} 題`;
    }

    function show() {
      clearTimeout(nextTimer);
      if (battle.isHeroDead() || battle.isBossDead()) return finish();
      locked = false;
      updateHud();
      $body.innerHTML = '';
      const q = queue[idx % queue.length];
      let hist = history.find(h => h.id === q.id);
      if (!hist) {
        hist = { id: q.id, q: q.prompt, ans: q.ansText, tip: q.explain, wrong: false };
        history.push(hist);
      }
      let stepIdx = 0;

      const $stepLabel = el('div', {
        class: 'colmath-step-label',
        style: 'padding:4px 12px;margin:2px auto 6px;font-size:0.98rem'
      });
      const $fb = el('div');
      const stepCells = [];   // 依步驟順序的填格
      const markCells = {};   // place -> 進位／退位標記格
      const aCells = {};      // place -> 被加數／被減數數字格
      const workRows = [];    // 除法過程列（依步驟順序顯示）

      function stepCell(step, extraCls) {
        const cell = el('div', {
          class: 'colmath-cell is-step' + (extraCls ? ' ' + extraCls : ''),
          'data-step': step.key,
          'aria-label': `${step.label}，待填`
        }, el('span', { class: 'colmath-step-digit' }, '?'));
        stepCells.push(cell);
        return cell;
      }
      function digitCell(text, cls) {
        return el('div', { class: 'colmath-cell' + (cls ? ' ' + cls : '') }, text == null ? '' : String(text));
      }

      let $board;
      if (q.kind === 'div') {
        $board = el('div', { class: 'colmath-board is-div', 'data-a': String(q.a), 'data-b': String(q.b), 'data-op': q.op });
        const aTens = columnDigit(q.a, 1), aOnes = columnDigit(q.a, 0);
        const qTensStep = q.steps.find(s => s.key === 'qTens');
        const qOnesStep = q.steps.find(s => s.key === 'qOnes');
        const remStep = q.steps.find(s => s.key === 'remainder');
        // 商列
        $board.append(
          digitCell(null, 'is-blank'), digitCell(null, 'is-blank'),
          qTensStep ? stepCell(qTensStep) : digitCell(null, 'is-blank'),
          stepCell(qOnesStep)
        );
        // 除數與被除數列（被除數上方有橫線）
        $board.append(
          digitCell(q.b, 'is-divisor'),
          digitCell(')', 'is-bracket'),
          digitCell(aTens, 'is-dividend'),
          digitCell(aOnes, 'is-dividend')
        );
        if (qTensStep) {
          const w = qTensStep.work;
          const prodRow = [
            digitCell(null, 'is-blank'), digitCell(null, 'is-blank'),
            digitCell(w.prod1, 'is-work is-line-under'), digitCell(null, 'is-blank')
          ];
          const partialRow = [
            digitCell(null, 'is-blank'), digitCell(null, 'is-blank'),
            digitCell(w.r1 > 0 ? w.r1 : null, 'is-work'),
            el('div', { class: 'colmath-cell is-work' },
              el('span', { class: 'colmath-bring' }, '↓'), String(aOnes))
          ];
          prodRow.concat(partialRow).forEach(c => { c.classList.add('is-hidden-work'); $board.appendChild(c); });
          workRows.push(prodRow.concat(partialRow));
        }
        const prod2 = qOnesStep.work.prod2;
        const prod2Row = [
          digitCell(null, 'is-blank'), digitCell(null, 'is-blank'),
          digitCell(prod2 >= 10 ? Math.floor(prod2 / 10) : null, 'is-work is-line-under'),
          digitCell(prod2 % 10, 'is-work is-line-under')
        ];
        prod2Row.forEach(c => { c.classList.add('is-hidden-work'); $board.appendChild(c); });
        workRows.push(prod2Row);
        // 餘數列
        $board.append(
          digitCell(null, 'is-blank'), digitCell(null, 'is-blank'), digitCell(null, 'is-blank'),
          stepCell(remStep, 'is-remainder')
        );
        const remTag = el('span', { class: 'colmath-rem-tag' }, '餘');
        stepCells[stepCells.length - 1].appendChild(remTag);
      } else {
        $board = el('div', {
          class: 'colmath-board',
          'data-a': String(q.a), 'data-b': String(q.b), 'data-op': q.op,
          style: `grid-template-columns: calc(var(--colmath-cell) * .62) repeat(${q.width}, var(--colmath-cell))`
        });
        const placesDesc = [];
        for (let i = q.width - 1; i >= 0; i--) placesDesc.push(i);
        // 進位／退位標記列
        $board.appendChild(digitCell(null, 'is-blank is-mark'));
        placesDesc.forEach(i => {
          const cell = digitCell(null, 'is-mark');
          markCells[i] = cell;
          $board.appendChild(cell);
        });
        // 第一個數（借位時顯示小 1 與刪除線）
        $board.appendChild(digitCell(null, 'is-blank'));
        placesDesc.forEach(i => {
          const has = i < String(q.a).length;
          const cell = el('div', { class: 'colmath-cell' },
            el('span', { class: 'colmath-borrow-one' }, '1'),
            el('span', { class: 'colmath-digit' }, has ? String(columnDigit(q.a, i)) : ''));
          aCells[i] = cell;
          $board.appendChild(cell);
        });
        // 運算符號與第二個數（靠右對齊）
        $board.appendChild(digitCell(q.op, 'is-op'));
        placesDesc.forEach(i => {
          const has = i < String(q.b).length;
          $board.appendChild(digitCell(has ? columnDigit(q.b, i) : null));
        });
        // 橫線
        $board.appendChild(el('div', { class: 'colmath-line', style: `grid-column: 1 / span ${q.width + 1}` }));
        // 答案填格列（由個位開始逐步填）
        $board.appendChild(digitCell(null, 'is-blank'));
        placesDesc.forEach(i => {
          const step = q.steps.find(s => s.place === i);
          $board.appendChild(stepCell(step));
        });
        // 位值標籤列
        $board.appendChild(digitCell(null, 'is-blank is-place'));
        placesDesc.forEach(i => $board.appendChild(digitCell(COLUMN_PLACES[i], 'is-place')));
        // stepCells 目前是高位到低位，改回步驟順序（個位先）
        stepCells.sort((x, y) => {
          const sx = q.steps.findIndex(s => s.key === x.getAttribute('data-step'));
          const sy = q.steps.findIndex(s => s.key === y.getAttribute('data-step'));
          return sx - sy;
        });
      }

      // 數字鍵盤：7 8 9 / 4 5 6 / 1 2 3 / 0
      // 同屏：鍵盤縮窄與直式並排（原本寬 300px 在手機會換行掉到視窗外）
      const $keypad = el('div', {
        class: 'colmath-keypad',
        style: 'width:min(40vw,215px);gap:6px;flex:none'
      });
      const keyBtns = {};
      [7, 8, 9, 4, 5, 6, 1, 2, 3, 0].forEach(d => {
        const btn = el('button', {
          class: 'colmath-key' + (d === 0 ? ' is-zero' : ''),
          style: 'height:47px;font-size:1.35rem',
          'data-digit': String(d),
          'aria-label': `數字 ${d}`
        }, String(d));
        btn.addEventListener('click', () => chooseDigit(d));
        keyBtns[d] = btn;
        $keypad.appendChild(btn);
      });

      function renderStepLabel() {
        const step = q.steps[stepIdx];
        $stepLabel.textContent = step
          ? `👉 第 ${stepIdx + 1} 步／共 ${q.steps.length} 步：${step.label}`
          : '🎉 全部算完囉！';
        stepCells.forEach((cell, i) => cell.classList.toggle('is-current', i === stepIdx && !locked));
      }

      function revealEffects(step) {
        if (step.markAfter && markCells[step.markAfter.place]) {
          const cell = markCells[step.markAfter.place];
          cell.textContent = step.markAfter.text;
          cell.classList.add('is-shown', 'is-' + step.markAfter.kind);
          cell.setAttribute('aria-label', step.markAfter.kind === 'carry'
            ? `進位 ${step.markAfter.text} 到${COLUMN_PLACES[step.markAfter.place]}`
            : `${COLUMN_PLACES[step.markAfter.place]}借位後變 ${step.markAfter.text}`);
        }
        if (step.borrowIntoPlace != null && aCells[step.borrowIntoPlace]) {
          aCells[step.borrowIntoPlace].classList.add('is-borrowed-into');
        }
        if (step.borrowFromPlace != null && aCells[step.borrowFromPlace]) {
          aCells[step.borrowFromPlace].classList.add('is-borrowed-from');
        }
        const work = workRows[stepIdx];
        if (work) work.forEach(c => c.classList.remove('is-hidden-work'));
      }

      function wrongFeedback(step) {
        mistakes++;
        hist.wrong = true;
        const res = battle.hitHero();
        updateHud();
        const cell = stepCells[stepIdx];
        cell.classList.remove('is-wrong');
        void cell.offsetWidth;
        cell.classList.add('is-wrong');
        clearTimeout(shakeTimer);
        shakeTimer = setTimeout(() => cell.classList.remove('is-wrong'), 600);
        $fb.innerHTML = '';
        $fb.appendChild(el('div', { class: 'feedback bad' },
          res && res.blocked
            ? `🛡️ 夥伴擋下傷害！${step.wrong} 再填一次這一格！`
            : `🙅 ${step.wrong} 被 ${monster.zh} 咬一口 (-${battle.bossAtk()} ❤️)，再填一次這一格！`));
        if (battle.isHeroDead()) {
          locked = true;
          renderStepLabel();
          nextTimer = setTimeout(finish, 1400);
        }
      }

      function succeed() {
        locked = true;
        correct++;
        battle.hitBoss();
        App.confetti(26);
        updateHud();
        renderStepLabel();
        $fb.innerHTML = '';
        $fb.appendChild(el('div', { class: 'feedback good' },
          el('div', null, `🎉 算完了！${q.ansText}，一拳打中怪獸！`),
          el('span', { class: 'meaning' }, `💡 ${q.explain}`)
        ));
        const isDone = battle.isHeroDead() || battle.isBossDead();
        nextTimer = setTimeout(() => {
          if (isDone) return finish();
          idx++;
          show();
        }, 2600);
      }

      function chooseDigit(d) {
        if (locked || ended) return;
        const step = q.steps[stepIdx];
        if (!step) return;
        if (d !== step.digit) {
          App.sfx('bad');
          wrongFeedback(step);
          return;
        }
        App.sfx('flip');
        const cell = stepCells[stepIdx];
        cell.querySelector('.colmath-step-digit').textContent = String(d);
        cell.classList.add('is-filled');
        cell.setAttribute('aria-label', `${step.label}，已填 ${d}`);
        revealEffects(step);
        if (battle.boostPig) battle.boostPig();
        stepIdx++;
        if (stepIdx >= q.steps.length) {
          succeed();
          return;
        }
        $fb.innerHTML = '';
        $fb.appendChild(el('div', { class: 'feedback good' }, `✅ ${step.success} 繼續下一步！`));
        renderStepLabel();
      }
      activeChoose = chooseDigit;

      // 放大鏡道具：提示目前這一步（正確數字鍵閃爍＋文字提示）
      if (battle.setOptionHintFn) {
        battle.setOptionHintFn(() => {
          if (ended || locked) return false;
          const step = q.steps[stepIdx];
          if (!step) return false;
          const btn = keyBtns[step.digit];
          const cell = stepCells[stepIdx];
          btn.classList.add('is-hint');
          cell.classList.add('is-hint');
          $fb.innerHTML = '';
          $fb.appendChild(el('div', { class: 'feedback good' }, step.hint));
          clearTimeout(hintTimer);
          hintTimer = setTimeout(() => {
            btn.classList.remove('is-hint');
            cell.classList.remove('is-hint');
          }, 2800);
          return true;
        });
      }

      // 同屏版面（inline，不動共用 CSS）：banner 縮矮、格子縮小、
      // 直式與鍵盤強制並排不換行，鍵盤不用捲動就看得到。
      const $card = el('div', {
        class: 'question-card colmath-card',
        style: '--colmath-cell:clamp(34px,9.5vw,50px);padding:10px 8px 12px;margin:6px 0 8px'
      },
        el('div', {
          class: 'column-banner',
          style: 'height:36px;margin-bottom:4px',
          html: window.svg3dImg ? window.svg3dImg('column-bg', 'column-bg-img') : ''
        }),
        el('div', {
          class: 'prompt colmath-prompt',
          style: 'font-size:1rem;padding:0 8px;gap:6px',
          html: (window.svg3dImg ? window.svg3dImg('column-glove', 'column-glove-img') : '🥊') + '<span>' + q.prompt + '</span>'
        }),
        $stepLabel,
        el('div', {
          class: 'colmath-main',
          style: 'flex-wrap:nowrap;gap:8px;align-items:center'
        },
          el('div', { class: 'colmath-board-wrap', style: 'flex:none' }, $board),
          $keypad
        )
      );
      const gloveImg = $card.querySelector('.column-glove-img');
      if (gloveImg) gloveImg.style.height = '34px';
      if (App.speakBtn) {
        const $speak = App.speakBtn(() => q.prompt);
        if ($speak) $card.appendChild($speak);
      }
      renderStepLabel();
      $body.append($card, $fb);
    }

    function finish() {
      if (ended) return;
      ended = true;
      activeChoose = null;
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `被 LV.${monster.tier} ${monster.zh} 打敗了！` }
        : { emoji: '🏆', title: `直式計算擂台冠軍！打倒 LV.${monster.tier} ${monster.zh}！` };
      const { extra, modal } = App.buildQuizReview(history, '🧮 直式計算擂台解析');
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `算完 ${correct} / ${battle.bossMaxHp()} 題（失誤 ${mistakes} 次・剩餘 ${battle.heroHp()} ❤️）`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: startColumnMath, extra, modal
      });
    }

    function onKeyDown(e) {
      if (ended || !activeChoose) return;
      if (/^[0-9]$/.test(e.key)) activeChoose(Number(e.key));
    }
    document.addEventListener('keydown', onKeyDown);

    updateHud();
    const $hud = el('div', { class: 'hud' }, $progress, $score);
    compactHudBattle($hud, battle.el);
    App.setScreen([
      $hud,
      battle.el,
      $body
    ], { title: `${App.levelTitle()}｜直式計算擂台` });

    show();
    App.onCleanup(() => {
      clearTimeout(nextTimer);
      clearTimeout(hintTimer);
      clearTimeout(shakeTimer);
      document.removeEventListener('keydown', onKeyDown);
    });
  }

  App.games.timed = { start: startTimed };
  App.games.cards = { start: startCards };
  App.games.connect = { start: startConnect };
  App.games.snake = { start: startSnake };
  App.games.wordProblem = { start: startWordProblem };
  App.games.whackMath = { start: startWhackMath };
  App.games.scaleMath = { start: startScaleMath };
  App.games.trenchBug = { start: startTrenchBug };
  App.games.mathRace = { start: () => startMathRace() };
  App.games.radicalRace = { start: startRadicalRace };
  App.games.colorRace = { start: startColorRace };
  App.games.fruitNinja = { start: startFruitNinja };
  App.games.catchMath = { start: startCatchMath };
  App.games.fractionPizza = { start: startFractionPizza, buildBank: buildPizzaBank };
  App.games.columnMath = { start: startColumnMath, buildBank: buildColumnBank };
})();
