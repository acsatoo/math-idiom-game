/* Kindergarten English: Look & Choose (Full English UI + Hand-drawn SVGs) */
(function () {
  const { el, shuffle, sample } = App;
  const ROUND = 25;
  const IMG_VER = '20';

  function getDeck(tier) {
    if (tier === 'age7') return { all: window.ENGLISH_AGE7 || [], imgDir: 'img/en', badge: '👧 English (Easy)', harder: false };
    if (tier === 'age8') return { all: window.ENGLISH_AGE8 || [], imgDir: 'img/en-age8', badge: '🎒 English (Age 8)', harder: true };
    if (tier === 'age10') return { all: window.ENGLISH_G3 || [], imgDir: 'img/en-g3', badge: '🔥 English (Age 10)', harder: true };
    return { all: window.ENGLISH_K || [], imgDir: 'img/en', badge: '🧸 English', harder: false };
  }
  function imgSrc(item, imgDir) {
    return `${item.src || (imgDir + '/' + item.img + '.svg')}?v=${IMG_VER}`;
  }

  function cheerEn(ratio) {
    if (ratio >= 0.9) return { emoji: '🏆', title: 'Amazing!' };
    if (ratio >= 0.7) return { emoji: '🌟', title: 'Great job!' };
    if (ratio >= 0.4) return { emoji: '👍', title: 'Nice try!' };
    return { emoji: '💪', title: 'Keep practicing!' };
  }

  function startEnPicture(tier) {
    const t = tier || (App.state.level === 'g3' ? 'age10' : 'k');
    const { all, imgDir, badge } = getDeck(t);
    let deck = shuffle(all);
    let idx = 0, correct = 0, timeoutId = null;
    const wrong = [];
    const picHistory = [];

    const battle = App.createBattle({ isEn: true });
    const monster = battle.monster();
    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $body = el('div');

    App.setScreen([el('div', { class: 'hud' }, $progress, $score), battle.el, $body],
      { title: `${badge}｜Look & Choose` });
    App.onCleanup(() => clearTimeout(timeoutId));

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.en}`;
      $score.textContent = `⚔️ Hits: ${correct} / ${battle.bossMaxHp()}`;
    }

    function show() {
      clearTimeout(timeoutId);
      if (battle.isHeroDead() || battle.isBossDead()) return finish();
      if (idx >= deck.length) deck = deck.concat(shuffle(all));
      updateHud();
      $body.innerHTML = '';
      window.scrollTo(0, 0);

      const item = deck[idx];
      if (!picHistory.some(x => x.w === item.w)) picHistory.push(item);
      const sameCat = all.filter(i => i.w !== item.w && i.cat === item.cat);
      let others = sample(sameCat, 3);
      if (others.length < 3) {
        const used = new Set([item.w, ...others.map(o => o.w)]);
        others = others.concat(sample(all.filter(i => !used.has(i.w)), 3 - others.length));
      }
      const options = shuffle([item, ...others]);

      $body.appendChild(el('div', { class: 'question-card' },
        window.speechSynthesis ? el('button', {
          class: 'speak-btn', 'aria-label': 'Listen',
          onclick: () => App.speakEn(item.w)
        }, '🔊') : null,
        el('div', { class: 'prompt' }, `${item.cat} · What is this?`),
        el('img', {
          class: 'illus en-illus',
          src: imgSrc(item, imgDir),
          alt: 'Illustration'
        })));

      const $opts = el('div', { class: 'options' });
      options.forEach(o => {
        const btn = el('button', { class: 'opt en-word' }, o.w);
        btn.addEventListener('click', () => {
          if ($opts.dataset.locked) return;
          $opts.dataset.locked = '1';
          [...$opts.children].forEach(b => (b.disabled = true));
          const right = o.w === item.w;
          btn.classList.add(right ? 'correct' : 'wrong');
          if (!right) {
            $opts.children[options.indexOf(item)].classList.add('correct');
            wrong.push(item);
            battle.hitHero();
          } else {
            correct++;
            battle.hitBoss();
            App.confetti(25);
          }
          updateHud();
          App.speakEn(item.w);

          const goNext = () => {
            if (battle.isHeroDead() || battle.isBossDead()) return finish();
            idx++; show();
          };
          $body.appendChild(el('div', { class: 'feedback ' + (right ? 'good' : 'bad') },
            right ? '⚔️ Direct Hit!' : `🔥 ${monster.en} hit (-${battle.bossAtk()} ❤️)! Answer:`,
            el('span', { class: 'en-ans' }, ` ${item.w}`),
            item.def ? el('span', { class: 'meaning' }, item.def) : null,
            el('div', { style: 'margin-top:12px' },
              el('button', { class: 'pill-btn on', onclick: goNext },
                (battle.isHeroDead() || battle.isBossDead()) ? 'See Results ▶' : 'Next ▶'))));
          timeoutId = setTimeout(goNext, item.def ? 3000 : 2200);
        });
        $opts.appendChild(btn);
      });
      $body.appendChild($opts);
    }

    function buildWrongModal() {
      const wrongSet = new Set(wrong.map(w => w.w));
      const list = el('div', { class: 'review-list' },
        picHistory.map(item => {
          const isBad = wrongSet.has(item.w);
          return el('div', { class: 'review-item review-en-row ' + (isBad ? 'is-wrong' : 'is-ok') },
            el('img', {
              class: 'review-thumb',
              src: imgSrc(item, imgDir),
              alt: item.w
            }),
            el('div', { class: 'review-en-info' },
              el('div', { class: 'review-head' },
                el('span', { class: 'review-badge ' + (isBad ? 'bad' : 'ok') }, isBad ? '❌ Missed' : '✅ Correct'),
                el('span', { class: 'review-word' }, item.w)
              ),
              el('div', { class: 'review-meaning' }, item.def || item.cat)
            ),
            window.speechSynthesis ? el('button', {
              class: 'review-speak', 'aria-label': 'Listen',
              onclick: () => App.speakEn(item.w)
            }, '🔊') : null
          );
        })
      );
      const backdrop = el('div', { class: 'modal-backdrop' },
        el('div', { class: 'modal-box', onclick: (e) => e.stopPropagation() },
          el('h3', { class: 'modal-title' }, `📋 All Questions & Answers (${picHistory.length} total · ${wrong.length} missed)`),
          list,
          el('button', {
            class: 'action-btn c-green',
            onclick: () => { backdrop.hidden = true; }
          }, '👍 Got it!')
        )
      );
      backdrop.hidden = true;
      backdrop.addEventListener('click', () => { backdrop.hidden = true; });
      return backdrop;
    }

    function finish() {
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `Defeated by LV.${monster.tier} ${monster.en}!` }
        : { emoji: '🏆', title: `LV.${monster.tier} ${monster.en} Defeated!` };
      let modal = null, extra = null;
      if (picHistory.length > 0) {
        modal = buildWrongModal();
        extra = el('div', { style: 'margin-bottom:18px' },
          el('button', {
            class: 'pill-btn on',
            onclick: () => { modal.hidden = false; }
          }, wrong.length > 0 ? `📋 View All Questions & Answers (${wrong.length} missed)` : `📋 View All Questions & Answers (${picHistory.length} total)`)
        );
      }
      App.showResult({
        emoji: c.emoji,
        title: c.title,
        score: `Hits: ${correct} / ${battle.bossMaxHp()} · Hero HP: ${battle.heroHp()} ❤️`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: () => startEnPicture(t),
        retryLabel: '🔁 Play Again',
        menuLabel: '🎮 Other Games',
        extra, modal
      });
    }

    show();
  }

  /* ==================== Complete the Word (1–3 missing letters) ==================== */
  function startEnSpell(tier) {
    const t = tier || (App.state.level === 'g3' ? 'age10' : 'k');
    const { all, imgDir, badge, harder } = getDeck(t);
    const isG3 = harder;
    let deck = shuffle(all);
    let idx = 0, correct = 0, timeoutId = null;
    const wrong = [];
    const picHistory = [];

    const battle = App.createBattle({ isEn: true });
    const monster = battle.monster();
    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $body = el('div');

    App.setScreen([el('div', { class: 'hud' }, $progress, $score), battle.el, $body],
      { title: `${badge}｜Complete the Word` });
    App.onCleanup(() => clearTimeout(timeoutId));

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.en}`;
      $score.textContent = `⚔️ Hits: ${correct} / ${battle.bossMaxHp()}`;
    }

    function pickBlanks(word) {
      const letterIdx = [];
      for (let i = 0; i < word.length; i++) {
        if (/[a-z]/i.test(word[i])) letterIdx.push(i);
      }
      const len = letterIdx.length;
      let count = 1;
      if (t !== 'age7') {
        if (len >= 8) count = isG3 ? (Math.random() < 0.65 ? 3 : 2) : 2;
        else if (len >= 5) count = isG3 ? 2 : (Math.random() < 0.5 ? 2 : 1);
      }
      count = Math.min(count, Math.max(1, len - 1));
      return sample(letterIdx, count).sort((a, b) => a - b);
    }

    function makeLetterChoices(needed) {
      const set = new Set(needed);
      const pool = shuffle([...'aeiourstlnchdmpbgfwyvkxzjq']);
      for (const ch of pool) {
        if (set.size >= 6) break;
        set.add(ch);
      }
      return shuffle([...set]);
    }

    function show() {
      clearTimeout(timeoutId);
      if (battle.isHeroDead() || battle.isBossDead()) return finish();
      if (idx >= deck.length) deck = deck.concat(shuffle(all));
      updateHud();
      $body.innerHTML = '';
      window.scrollTo(0, 0);

      const item = deck[idx];
      if (!picHistory.some(x => x.w === item.w)) picHistory.push(item);
      const word = item.w.toLowerCase();
      const blanks = pickBlanks(word);
      const blankSet = new Set(blanks);
      const neededLetters = blanks.map(i => word[i]);
      const choices = makeLetterChoices(neededLetters);

      let cursor = 0;
      const tileMap = new Map();
      const tiles = [...word].map((ch, i) => {
        if (ch === ' ') return el('span', { class: 'spell-space' });
        if (blankSet.has(i)) {
          const t = el('span', { class: 'spell-ch blank' + (i === blanks[0] ? ' active' : '') }, '_');
          tileMap.set(i, t);
          return t;
        }
        return el('span', { class: 'spell-ch' }, ch);
      });

      $body.appendChild(el('div', { class: 'question-card' },
        window.speechSynthesis ? el('button', {
          class: 'speak-btn', 'aria-label': 'Listen',
          onclick: () => App.speakEn(item.w)
        }, '🔊') : null,
        el('div', { class: 'prompt' }, `${item.cat} · Tap the missing letter${blanks.length > 1 ? 's' : ''}!`),
        el('img', {
          class: 'illus en-illus',
          src: imgSrc(item, imgDir),
          alt: 'Illustration'
        }),
        el('div', { class: 'spell-word' }, tiles)));

      const $opts = el('div', { class: 'options cols-3' });

      function endQuestion(isRight) {
        $opts.dataset.locked = '1';
        [...$opts.children].forEach(b => (b.disabled = true));
        if (isRight) {
          correct++;
          battle.hitBoss();
          App.confetti(25);
        } else {
          wrong.push(item);
          battle.hitHero();
          // Reveal remaining blanks
          for (let k = cursor; k < blanks.length; k++) {
            const pos = blanks[k];
            const t = tileMap.get(pos);
            t.className = 'spell-ch missed';
            t.textContent = word[pos];
          }
        }
        updateHud();
        App.speakEn(item.w);

        const goNext = () => {
          if (battle.isHeroDead() || battle.isBossDead()) return finish();
          idx++; show();
        };
        $body.appendChild(el('div', { class: 'feedback ' + (isRight ? 'good' : 'bad') },
          isRight ? '⚔️ Direct Hit!' : `🔥 ${monster.en} hit (-${battle.bossAtk()} ❤️)! Answer:`,
          el('span', { class: 'en-ans' }, ` ${item.w}`),
          item.def ? el('span', { class: 'meaning' }, item.def) : null,
          el('div', { style: 'margin-top:12px' },
            el('button', { class: 'pill-btn on', onclick: goNext },
              (battle.isHeroDead() || battle.isBossDead()) ? 'See Results ▶' : 'Next ▶'))));
        timeoutId = setTimeout(goNext, item.def ? 3000 : 2200);
      }

      choices.forEach(letter => {
        const btn = el('button', { class: 'opt en-letter' }, letter);
        btn.addEventListener('click', () => {
          if ($opts.dataset.locked) return;
          const targetPos = blanks[cursor];
          const expected = word[targetPos];
          if (letter === expected) {
            const t = tileMap.get(targetPos);
            t.className = 'spell-ch filled';
            t.textContent = letter;
            cursor++;
            if (cursor < blanks.length) {
              App.sfx('flip');
              tileMap.get(blanks[cursor]).classList.add('active');
            } else {
              btn.classList.add('correct');
              endQuestion(true);
            }
          } else {
            btn.classList.add('wrong');
            const rightBtn = [...$opts.children].find(b => b.textContent === expected);
            if (rightBtn) rightBtn.classList.add('correct');
            endQuestion(false);
          }
        });
        $opts.appendChild(btn);
      });
      $body.appendChild($opts);
    }

    function buildWrongModal() {
      const wrongSet = new Set(wrong.map(w => w.w));
      const list = el('div', { class: 'review-list' },
        picHistory.map(item => {
          const isBad = wrongSet.has(item.w);
          return el('div', { class: 'review-item review-en-row ' + (isBad ? 'is-wrong' : 'is-ok') },
            el('img', {
              class: 'review-thumb',
              src: imgSrc(item, imgDir),
              alt: item.w
            }),
            el('div', { class: 'review-en-info' },
              el('div', { class: 'review-head' },
                el('span', { class: 'review-badge ' + (isBad ? 'bad' : 'ok') }, isBad ? '❌ Missed' : '✅ Correct'),
                el('span', { class: 'review-word' }, item.w)
              ),
              el('div', { class: 'review-meaning' }, item.def || item.cat)
            ),
            window.speechSynthesis ? el('button', {
              class: 'review-speak', 'aria-label': 'Listen',
              onclick: () => App.speakEn(item.w)
            }, '🔊') : null
          );
        })
      );
      const backdrop = el('div', { class: 'modal-backdrop' },
        el('div', { class: 'modal-box', onclick: (e) => e.stopPropagation() },
          el('h3', { class: 'modal-title' }, `📋 All Questions & Answers (${picHistory.length} total · ${wrong.length} missed)`),
          list,
          el('button', {
            class: 'action-btn c-green',
            onclick: () => { backdrop.hidden = true; }
          }, '👍 Got it!')
        )
      );
      backdrop.hidden = true;
      backdrop.addEventListener('click', () => { backdrop.hidden = true; });
      return backdrop;
    }

    function finish() {
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `Defeated by LV.${monster.tier} ${monster.en}!` }
        : { emoji: '🏆', title: `LV.${monster.tier} ${monster.en} Defeated!` };
      let modal = null, extra = null;
      if (picHistory.length > 0) {
        modal = buildWrongModal();
        extra = el('div', { style: 'margin-bottom:18px' },
          el('button', {
            class: 'pill-btn on',
            onclick: () => { modal.hidden = false; }
          }, wrong.length > 0 ? `📋 View All Questions & Answers (${wrong.length} missed)` : `📋 View All Questions & Answers (${picHistory.length} total)`)
        );
      }
      App.showResult({
        emoji: c.emoji,
        title: c.title,
        score: `Hits: ${correct} / ${battle.bossMaxHp()} · Hero HP: ${battle.heroHp()} ❤️`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: () => startEnSpell(t),
        retryLabel: '🔁 Play Again',
        menuLabel: '🎮 Other Games',
        extra, modal
      });
    }

    show();
  }

  /* ==================== English Fill in the Blank (Sentences) ==================== */
  function startEnSentence(tier) {
    const t = tier || (App.state.level === 'g3' ? 'age10' : (App.state.level === 'g12' ? 'age7' : 'k'));
    const sentKey = t === 'age7' ? 'k' : t;
    const bank = (window.EN_SENTENCES && window.EN_SENTENCES[sentKey]) || (window.EN_SENTENCES && window.EN_SENTENCES.k) || [];
    const { badge } = getDeck(t);
    let deck = shuffle(bank);
    let idx = 0, correct = 0, timeoutId = null;
    const wrong = [];
    const picHistory = [];

    const battle = App.createBattle({ isEn: true });
    const monster = battle.monster();
    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $body = el('div');

    App.setScreen([el('div', { class: 'hud' }, $progress, $score), battle.el, $body],
      { title: `${badge}｜Fill in the Blank` });
    App.onCleanup(() => clearTimeout(timeoutId));

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.en}`;
      $score.textContent = `⚔️ Hits: ${correct} / ${battle.bossMaxHp()}`;
    }

    function show() {
      clearTimeout(timeoutId);
      if (battle.isHeroDead() || battle.isBossDead()) return finish();
      if (idx >= deck.length) deck = deck.concat(shuffle(bank));
      updateHud();
      $body.innerHTML = '';
      window.scrollTo(0, 0);

      const item = deck[idx];
      if (!picHistory.some(x => x.s === item.s)) picHistory.push(item);
      const options = shuffle(item.opts.slice());
      const parts = item.s.split('____');
      const $blank = el('span', { class: 'sentence-blank' }, '______');
      const $sentence = el('div', { class: 'sentence-q' },
        parts[0], $blank, parts.slice(1).join('____'));

      const speakBtn = window.speechSynthesis ? el('button', {
        class: 'speak-btn', 'aria-label': 'Listen',
        onclick: (e) => { e.stopPropagation(); App.speakEn(item.s.replace('____', 'blank')); }
      }, '🔊') : null;

      $body.appendChild(el('div', { class: 'question-card' },
        speakBtn,
        el('div', { class: 'prompt' }, 'Choose the right word to complete the sentence!'),
        $sentence
      ));

      const $opts = el('div', { class: 'options' });
      options.forEach(w => {
        const btn = el('button', { class: 'opt en-word' }, w);
        btn.addEventListener('click', () => {
          if ($opts.dataset.locked) return;
          $opts.dataset.locked = '1';
          const btns = [...$opts.children];
          btns.forEach(b => (b.disabled = true));
          const right = w === item.w;
          btn.classList.add(right ? 'correct' : 'wrong');
          if (!right) {
            const ansIdx = options.indexOf(item.w);
            if (ansIdx >= 0) btns[ansIdx].classList.add('correct');
          }
          $blank.classList.add('filled');
          $blank.textContent = item.w;

          if (right) {
            correct++;
            battle.hitBoss();
            App.confetti(22);
          } else {
            wrong.push(item);
            battle.hitHero();
          }
          updateHud();

          const fullSentence = item.s.replace('____', item.w);
          App.speakEn(fullSentence);

          const goNext = () => {
            if (battle.isHeroDead() || battle.isBossDead()) return finish();
            idx++; show();
          };
          $body.appendChild(el('div', { class: 'feedback ' + (right ? 'good' : 'bad') },
            right ? '⚔️ Great job! ' : `🔥 Hit by ${monster.en} (-${battle.bossAtk()} ❤️)! Answer: `,
            el('span', { class: 'en-ans' }, item.w),
            el('span', { class: 'meaning' }, fullSentence),
            el('div', { style: 'margin-top:12px' },
              el('button', { class: 'pill-btn on', onclick: goNext },
                (battle.isHeroDead() || battle.isBossDead()) ? 'See Results ▶' : 'Next ▶'))
          ));
          timeoutId = setTimeout(goNext, right ? 2300 : 3800);
        });
        $opts.appendChild(btn);
      });
      $body.appendChild($opts);
    }

    function buildWrongModal() {
      const wrongSet = new Set(wrong.map(w => w.s));
      const list = el('div', { class: 'review-list' },
        picHistory.map(item => {
          const isBad = wrongSet.has(item.s);
          const full = item.s.replace('____', item.w);
          return el('div', { class: 'review-item ' + (isBad ? 'is-wrong' : 'is-ok') },
            el('div', { class: 'review-head' },
              el('span', { class: 'review-badge ' + (isBad ? 'bad' : 'ok') }, isBad ? '❌ Missed' : '✅ Correct'),
              el('span', { class: 'review-word' }, item.w),
              window.speechSynthesis ? el('button', {
                class: 'review-speak', 'aria-label': 'Listen',
                onclick: () => App.speakEn(full)
              }, '🔊') : null
            ),
            el('div', { class: 'review-meaning' }, full)
          );
        })
      );
      const backdrop = el('div', { class: 'modal-backdrop' },
        el('div', { class: 'modal-box', onclick: (e) => e.stopPropagation() },
          el('h3', { class: 'modal-title' }, `📋 All Sentences & Answers (${picHistory.length} total · ${wrong.length} missed)`),
          list,
          el('button', {
            class: 'action-btn c-green',
            onclick: () => { backdrop.hidden = true; }
          }, '👍 Got it!')
        )
      );
      backdrop.hidden = true;
      backdrop.addEventListener('click', () => { backdrop.hidden = true; });
      return backdrop;
    }

    function finish() {
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `Defeated by LV.${monster.tier} ${monster.en}!` }
        : { emoji: '🏆', title: `LV.${monster.tier} ${monster.en} Defeated!` };
      let modal = null, extra = null;
      if (picHistory.length > 0) {
        modal = buildWrongModal();
        extra = el('div', { style: 'margin-bottom:18px' },
          el('button', {
            class: 'pill-btn on',
            onclick: () => { modal.hidden = false; }
          }, wrong.length > 0 ? `📋 View All Questions & Answers (${wrong.length} missed)` : `📋 View All Questions & Answers (${picHistory.length} total)`)
        );
      }
      App.showResult({
        emoji: c.emoji,
        title: c.title,
        score: `Hits: ${correct} / ${battle.bossMaxHp()} · Hero HP: ${battle.heroHp()} ❤️`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: () => startEnSentence(t),
        retryLabel: '🔁 Play Again',
        menuLabel: '🎮 Other Games',
        extra, modal
      });
    }

    show();
  }

  /* ==================== Phonics Match (Pure Listening + 8 Static Sound Blocks) ==================== */
  function startPhonicsMatch(tier) {
    const t = tier || (App.state.level === 'g3' ? 'age10' : (App.state.level === 'g12' ? 'age7' : 'k'));
    const bank = (window.PHONICS_BANK && window.PHONICS_BANK[t]) || (window.PHONICS_BANK && window.PHONICS_BANK.k) || [];
    const { badge } = getDeck(t);
    const allChunks = [...new Set(bank.flatMap(x => x.parts))];

    let deck = shuffle(bank);
    let idx = 0, correct = 0, mistakes = 0, ended = false, locked = false;
    let current = null, nextPartIdx = 0;
    let nextTimer = null;
    const wrong = [];
    const picHistory = [];

    const battle = App.createBattle({ isEn: true });
    const monster = battle.monster();
    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $visual = el('div');
    const $slots = el('div', { class: 'phonics-slots' });
    const $grid = el('div', { class: 'phonics-grid' });
    const $fb = el('div');

    const $listenBtn = el('button', {
      class: 'pill-btn on',
      style: 'font-size:1.15rem;padding:12px 20px',
      onclick: () => current && App.speakEn(current.w, App.getSpeechRate ? App.getSpeechRate('phonics', 0.6) : 0.6)
    }, '🔊 Listen');

    const $topCard = el('div', { class: 'question-card phonics-top' },
      el('div', { class: 'prompt' }, 'Listen carefully & tap the sound blocks in order!'),
      el('div', { class: 'phonics-head' }, $visual, $listenBtn),
      $slots
    );

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.en}`;
      $score.textContent = `⚔️ Hits: ${correct} / ${battle.bossMaxHp()}`;
    }

    function renderSlots() {
      $slots.innerHTML = '';
      current.parts.forEach((part, i) => {
        const done = i < nextPartIdx;
        const active = i === nextPartIdx;
        $slots.appendChild(el('div', {
          class: 'phonics-slot' + (done ? ' done' : (active ? ' active' : ''))
        }, done ? part : '___'));
        if (i < current.parts.length - 1) {
          $slots.appendChild(el('span', { class: 'phonics-plus' }, '＋'));
        }
      });
    }

    function spawnRound() {
      if (ended) return;
      if (battle.isHeroDead() || battle.isBossDead()) return finish();
      if (idx >= deck.length) deck = deck.concat(shuffle(bank));

      locked = false;
      $fb.innerHTML = '';
      current = deck[idx];
      nextPartIdx = 0;

      // 先隱藏圖片（純訓練聽力！），答對後才揭曉插圖
      $visual.innerHTML = '';
      $visual.appendChild(el('div', { class: 'phonics-mystery' }, '🎧'));

      renderSlots();
      updateHud();

      // 固定湊滿 8 張音塊選項卡（目標音塊 + 干擾音塊）
      const neededSet = new Set(current.parts);
      const distCount = Math.max(0, 8 - current.parts.length);
      const distractors = shuffle(allChunks.filter(c => !neededSet.has(c))).slice(0, distCount);
      const tiles = shuffle([
        ...current.parts.map(text => ({ text })),
        ...distractors.map(text => ({ text }))
      ]);

      $grid.innerHTML = '';
      const TILE_COLORS = ['#ffe066', '#72efdd', '#ff9f68', '#cfbaf0', '#a7f3d0', '#fda4af', '#bae6fd', '#fde68a'];

      tiles.forEach((tile, i) => {
        const node = el('button', {
          class: 'phonics-tile',
          style: `background:${TILE_COLORS[i % TILE_COLORS.length]}`
        }, tile.text);
        let used = false;

        node.addEventListener('click', () => {
          if (locked || ended || used) return;
          const expect = current.parts[nextPartIdx];
          if (tile.text === expect) {
            used = true;
            node.classList.add('used');
            App.sfx('good');
            nextPartIdx++;
            renderSlots();

            if (nextPartIdx >= current.parts.length) {
              locked = true;
              correct++;
              battle.hitBoss();
              App.confetti(26);
              // 答對後才揭曉手繪 SVG 圖示（依要求不再唸一次）
              $visual.innerHTML = '';
              $visual.appendChild(el('img', {
                class: 'phonics-img',
                src: `${current.src}?v=${IMG_VER}`,
                alt: current.w
              }));
              updateHud();

              const goNext = () => {
                if (battle.isHeroDead() || battle.isBossDead()) return finish();
                idx++;
                spawnRound();
              };
              $fb.appendChild(el('div', { class: 'feedback good' },
                `⚔️ Awesome! ${current.parts.join(' + ')} = `,
                el('span', { class: 'en-ans' }, current.w),
                el('div', { style: 'margin-top:10px' },
                  el('button', { class: 'pill-btn on', onclick: goNext },
                    (battle.isHeroDead() || battle.isBossDead()) ? 'See Results ▶' : 'Next ▶'))
              ));
              nextTimer = setTimeout(goNext, 2200);
            }
          } else {
            mistakes++;
            if (!wrong.some(w => w.w === current.w)) wrong.push(current);
            node.classList.remove('wrong-pop');
            void node.offsetWidth;
            node.classList.add('wrong-pop');
            battle.hitHero();
            updateHud();
            // 答錯時再唸一次單字幫助聽力辨認
            App.speakEn(current.w, App.getSpeechRate ? App.getSpeechRate('phonics', 0.6) : 0.6);
            $fb.innerHTML = '';
            $fb.appendChild(el('div', { class: 'feedback bad' },
              `🔥 Oops! "${tile.text}" doesn't fit next — listen again! (-${battle.bossAtk()} ❤️)`));
            if (battle.isHeroDead()) {
              locked = true;
              nextTimer = setTimeout(finish, 1100);
            }
          }
        });

        $grid.appendChild(node);
      });

      // 進題自動播放一次發音
      App.speakEn(current.w, App.getSpeechRate ? App.getSpeechRate('phonics', 0.6) : 0.6);
    }

    function finish() {
      ended = true;
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `Defeated by LV.${monster.tier} ${monster.en}!` }
        : { emoji: '🏆', title: `Phonics Master! LV.${monster.tier} ${monster.en} Defeated!` };
      let modal = null, extra = null;
      if (wrong.length > 0) {
        const list = el('div', { class: 'review-list' },
          wrong.map(item =>
            el('div', { class: 'review-item' },
              el('div', { class: 'review-en-row' },
                el('img', { class: 'review-thumb', src: `${item.src}?v=${IMG_VER}`, alt: item.w }),
                el('div', { class: 'review-en-info' },
                  el('div', { class: 'review-head' },
                    el('span', { class: 'review-word' }, item.w),
                    window.speechSynthesis ? el('button', {
                      class: 'review-speak', 'aria-label': 'Listen',
                      onclick: () => App.speakEn(item.w, App.getSpeechRate ? App.getSpeechRate('phonics', 0.6) : 0.6)
                    }, '🔊') : null
                  ),
                  el('div', { class: 'review-meaning' }, item.parts.join(' + '))
                )
              )
            )
          )
        );
        modal = el('div', { class: 'modal-backdrop' },
          el('div', { class: 'modal-box', onclick: (e) => e.stopPropagation() },
            el('h3', { class: 'modal-title' }, `🔊 Phonics Review (${wrong.length})`),
            list,
            el('button', { class: 'action-btn c-green', onclick: () => { modal.hidden = true; } }, '👍 Got it!')
          )
        );
        modal.addEventListener('click', () => { modal.hidden = true; });
        extra = el('div', { style: 'margin-bottom:18px' },
          el('button', { class: 'pill-btn on', onclick: () => { modal.hidden = false; } }, `📖 Review ${wrong.length} missed words`)
        );
      }
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `Hits: ${correct} / ${battle.bossMaxHp()} · Missed: ${mistakes} · Hero HP: ${battle.heroHp()} ❤️`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: () => startPhonicsMatch(t),
        retryLabel: '🔁 Play Again',
        menuLabel: '🎮 Other Games',
        extra, modal
      });
    }

    App.setScreen([
      el('div', { class: 'hud' }, $progress, $score),
      battle.el,
      $topCard,
      $grid,
      $fb
    ], { title: `${badge}｜Phonics Match` });

    spawnRound();
    App.onCleanup(() => clearTimeout(nextTimer));
  }

  App.games.enPicture = { start: () => startEnPicture() };
  App.games.enSpell = { start: () => startEnSpell() };
  App.games.enSentence = { start: () => startEnSentence() };
  App.games.enPhonics = { start: () => startPhonicsMatch() };
  App.games.enPicture7 = { start: () => startEnPicture('age7') };
  App.games.enSpell7 = { start: () => startEnSpell('age7') };
  App.games.enSentence7 = { start: () => startEnSentence('age7') };
  App.games.enPhonics7 = { start: () => startPhonicsMatch('age7') };
  App.games.enPicture8 = { start: () => startEnPicture('age8') };
  App.games.enSpell8 = { start: () => startEnSpell('age8') };
  App.games.enSentence8 = { start: () => startEnSentence('age8') };
  App.games.enPhonics8 = { start: () => startPhonicsMatch('age8') };
})();
