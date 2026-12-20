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

  App.games.picture = { start: startPicture };
  App.games.meaning = { start: startMeaning };
  App.games.blank = { start: startBlank };
  App.games.context = { start: startContext };
})();
