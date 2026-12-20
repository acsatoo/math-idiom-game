/* 數學：計時算式挑戰、數字配對翻牌 */
(function () {
  const { el, rand, shuffle } = App;

  const OP_WORD = { '+': '加', '−': '減', '×': '乘以', '÷': '除以' };

  // 產生一題算式 { text, answer, speech }
  function makeProblem(level) {
    let a, b, op, ans;
    if (level === 'k') {
      if (Math.random() < 0.5) {
        op = '+'; a = rand(0, 9); b = rand(1, 10 - a); ans = a + b;
      } else {
        op = '−'; a = rand(2, 10); b = rand(1, a); ans = a - b;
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
    const spread = level === 'k' ? 3 : (answer > 20 ? 10 : 4);
    let guard = 0;
    while (set.size < 4 && guard++ < 200) {
      const d = rand(1, spread) * (Math.random() < 0.5 ? -1 : 1);
      const v = answer + d;
      if (v >= 0) set.add(v);
    }
    for (let v = answer + 1; set.size < 4; v++) set.add(v);
    return shuffle([...set]);
  }

  /* ==================== 計時算式挑戰 ==================== */
  function startTimed() {
    const level = App.state.level;
    const TOTAL = level === 'k' ? 90 : 60;
    let left = TOTAL, correct = 0, answered = 0, locked = false, lastText = '';
    let timerId = null, nextId = null, current = null;

    const $time = el('div', { class: 'chip' }, `⏱️ ${left} 秒`);
    const $score = el('div', { class: 'chip' }, `⭐ 答對 0 題`);
    const $barFill = el('div');
    const $bar = el('div', { class: 'timer-bar' }, $barFill);
    const $expr = el('div', { class: 'expr' });
    const $card = el('div', { class: 'question-card' },
      App.speakBtn(() => current && current.speech),
      el('div', { class: 'prompt' }, '答案是多少？'), $expr);
    const $opts = el('div', { class: 'options' });
    const $fb = el('div');

    App.setScreen([el('div', { class: 'hud' }, $time, $score), $bar, $card, $opts, $fb],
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
        App.sfx('good');
        $score.textContent = `⭐ 答對 ${correct} 題`;
        nextId = setTimeout(next, 600);
      } else {
        btn.classList.add('wrong');
        buttons.find(b => b.textContent === String(current.answer)).classList.add('correct');
        App.sfx('bad');
        $fb.appendChild(el('div', { class: 'feedback bad' },
          `正確答案：${current.text} = ${current.answer}`));
        nextId = setTimeout(next, 1600);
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
      const target = level === 'k' ? 15 : 20;
      const c = App.cheer(Math.min(1, correct / target) * (answered ? correct / answered : 0) ** 0.5);
      App.showResult({
        emoji: c.emoji, title: '時間到！' + c.title,
        score: `答對 ${correct} 題（共作答 ${answered} 題）`,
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
      App.mascot('把「算式」和它的「答案」配成一對！'),
      el('div', { class: 'hud' }, $flips, $pairs), $board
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
          App.sfx('good');
        }, 350);
        matched++;
        $pairs.textContent = `✅ ${matched} / ${PAIRS} 對`;
        if (matched === PAIRS) waitId = setTimeout(finish, 1000);
      } else {
        busy = true;
        waitId = setTimeout(() => {
          x.btn.classList.remove('open'); y.btn.classList.remove('open');
          open = []; busy = false;
        }, 1000);
      }
    }

    function finish() {
      const c = App.cheer(PAIRS / flips * 1.6);
      App.showResult({
        emoji: c.emoji, title: '全部配對完成！' + c.title,
        score: `翻了 ${flips} 次就找到 ${PAIRS} 對`,
        retry: startCards
      });
    }

    App.onCleanup(() => clearTimeout(waitId));
  }

  App.games.timed = { start: startTimed };
  App.games.cards = { start: startCards };
})();
