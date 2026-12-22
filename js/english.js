/* Kindergarten English: Look & Choose (Full English UI + Hand-drawn SVGs) */
(function () {
  const { el, rand, shuffle, sample } = App;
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
    let deck = App.smartShuffle('enPic_' + t, all);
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
        const btn = el('button', { class: 'opt en-word', 'data-lens-wrong': o.w !== item.w ? '1' : '0' }, o.w);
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
    let deck = App.smartShuffle('enPic_' + t, all);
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
    let deck = App.smartShuffle('enSent_' + sentKey, bank);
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
        const btn = el('button', { class: 'opt en-word', 'data-lens-wrong': w !== item.w ? '1' : '0' }, w);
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

    let deck = App.smartShuffle('enPhonics_' + t, bank, x => x.w);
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

  /* ==================== Dialogue Practice（問答對話練習・寶可夢風小精靈發問） ==================== */
  const POKE_SPEAKERS = [
    { name: 'Sparky', bg: '#fef08a', svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><path d="M26,40 L18,12 L38,30 Z" fill="#facc15" stroke="#1b2230" stroke-width="3.5" stroke-linejoin="round"/><path d="M18,12 L24,25 L29,21 Z" fill="#1b2230"/><path d="M74,40 L82,12 L62,30 Z" fill="#facc15" stroke="#1b2230" stroke-width="3.5" stroke-linejoin="round"/><path d="M82,12 L76,25 L71,21 Z" fill="#1b2230"/><path d="M75,70 L90,56 L80,52 L92,36" fill="none" stroke="#eab308" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="50" cy="60" rx="28" ry="26" fill="#fde047" stroke="#1b2230" stroke-width="3.8"/><circle cx="38" cy="54" r="4.8" fill="#1b2230"/><circle cx="36.5" cy="52.5" r="1.7" fill="#fff"/><circle cx="62" cy="54" r="4.8" fill="#1b2230"/><circle cx="60.5" cy="52.5" r="1.7" fill="#fff"/><circle cx="30" cy="65" r="6.5" fill="#ef4444" opacity="0.88"/><circle cx="70" cy="65" r="6.5" fill="#ef4444" opacity="0.88"/><path d="M44,64 Q50,70 56,64" fill="none" stroke="#1b2230" stroke-width="3" stroke-linecap="round"/></svg>` },
    { name: 'Blaze', bg: '#ffedd5', svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><path d="M76,68 Q94,58 88,42" fill="none" stroke="#fb923c" stroke-width="8" stroke-linecap="round"/><path d="M88,46 Q94,30 84,22 Q86,34 80,38 Q78,30 76,38 Q76,48 88,46 Z" fill="#facc15" stroke="#dc2626" stroke-width="2.5"/><ellipse cx="50" cy="64" rx="26" ry="25" fill="#fb923c" stroke="#1b2230" stroke-width="3.8"/><ellipse cx="50" cy="70" rx="16" ry="14" fill="#fef08a"/><circle cx="40" cy="50" r="4.5" fill="#1b2230"/><circle cx="38.5" cy="48.5" r="1.6" fill="#fff"/><circle cx="60" cy="50" r="4.5" fill="#1b2230"/><circle cx="58.5" cy="48.5" r="1.6" fill="#fff"/><path d="M44,60 Q50,65 56,60" fill="none" stroke="#1b2230" stroke-width="3" stroke-linecap="round"/><ellipse cx="32" cy="86" rx="8" ry="5" fill="#ea580c" stroke="#1b2230" stroke-width="3"/><ellipse cx="68" cy="86" rx="8" ry="5" fill="#ea580c" stroke="#1b2230" stroke-width="3"/></svg>` },
    { name: 'Splash', bg: '#dbeafe', svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><ellipse cx="50" cy="62" rx="28" ry="24" fill="#7c2d12" stroke="#1b2230" stroke-width="3.5"/><circle cx="50" cy="56" r="24" fill="#60a5fa" stroke="#1b2230" stroke-width="3.8"/><ellipse cx="50" cy="74" rx="18" ry="11" fill="#fef08a" stroke="#1b2230" stroke-width="2.5"/><circle cx="40" cy="50" r="4.8" fill="#1b2230"/><circle cx="38.5" cy="48.2" r="1.8" fill="#fff"/><circle cx="60" cy="50" r="4.8" fill="#1b2230"/><circle cx="58.5" cy="48.2" r="1.8" fill="#fff"/><path d="M42,61 Q50,67 58,61" fill="none" stroke="#1b2230" stroke-width="3" stroke-linecap="round"/><circle cx="30" cy="59" r="3.5" fill="#f9a8d4" opacity="0.65"/><circle cx="70" cy="59" r="3.5" fill="#f9a8d4" opacity="0.65"/></svg>` },
    { name: 'Sprout', bg: '#dcfce7', svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><path d="M30,42 Q50,8 70,42 Z" fill="#16a34a" stroke="#1b2230" stroke-width="3.5" stroke-linejoin="round"/><path d="M50,18 L50,40" stroke="#14532d" stroke-width="2.5"/><ellipse cx="50" cy="62" rx="29" ry="22" fill="#4ade80" stroke="#1b2230" stroke-width="3.8"/><circle cx="32" cy="56" r="4" fill="#15803d" opacity="0.55"/><circle cx="68" cy="64" r="4.5" fill="#15803d" opacity="0.55"/><circle cx="40" cy="56" r="4.8" fill="#dc2626" stroke="#1b2230" stroke-width="2"/><circle cx="38.8" cy="54.8" r="1.5" fill="#fff"/><circle cx="60" cy="56" r="4.8" fill="#dc2626" stroke="#1b2230" stroke-width="2"/><circle cx="58.8" cy="54.8" r="1.5" fill="#fff"/><path d="M40,68 Q50,74 60,68" fill="none" stroke="#1b2230" stroke-width="3" stroke-linecap="round"/></svg>` },
    { name: 'Puff', bg: '#fce7f3', svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><path d="M26,42 L20,16 L40,34 Z" fill="#f9a8d4" stroke="#1b2230" stroke-width="3.5" stroke-linejoin="round"/><path d="M74,42 L80,16 L60,34 Z" fill="#f9a8d4" stroke="#1b2230" stroke-width="3.5" stroke-linejoin="round"/><circle cx="50" cy="58" r="29" fill="#fbcfe8" stroke="#1b2230" stroke-width="3.8"/><path d="M44,34 Q54,28 54,39 Q50,44 45,40" fill="none" stroke="#ec4899" stroke-width="3.5" stroke-linecap="round"/><circle cx="37" cy="56" r="7.5" fill="#fff" stroke="#1b2230" stroke-width="2.5"/><circle cx="37" cy="56" r="4.5" fill="#0d9488"/><circle cx="35.5" cy="54" r="1.8" fill="#fff"/><circle cx="63" cy="56" r="7.5" fill="#fff" stroke="#1b2230" stroke-width="2.5"/><circle cx="63" cy="56" r="4.5" fill="#0d9488"/><circle cx="61.5" cy="54" r="1.8" fill="#fff"/><path d="M46,68 Q50,73 54,68" fill="none" stroke="#1b2230" stroke-width="2.8" stroke-linecap="round"/></svg>` },
    { name: 'Fluffy', bg: '#fef3c7', svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><path d="M28,44 L16,12 L42,32 Z" fill="#b45309" stroke="#1b2230" stroke-width="3.5" stroke-linejoin="round"/><path d="M72,44 L84,12 L58,32 Z" fill="#b45309" stroke="#1b2230" stroke-width="3.5" stroke-linejoin="round"/><ellipse cx="50" cy="70" rx="22" ry="14" fill="#fef3c7" stroke="#1b2230" stroke-width="3.2"/><ellipse cx="50" cy="52" rx="24" ry="20" fill="#d97706" stroke="#1b2230" stroke-width="3.8"/><circle cx="40" cy="50" r="4.5" fill="#1b2230"/><circle cx="38.5" cy="48.5" r="1.6" fill="#fff"/><circle cx="60" cy="50" r="4.5" fill="#1b2230"/><circle cx="58.5" cy="48.5" r="1.6" fill="#fff"/><circle cx="50" cy="57" r="2.6" fill="#1b2230"/><path d="M44,61 Q50,65 56,61" fill="none" stroke="#1b2230" stroke-width="2.6" stroke-linecap="round"/></svg>` },
    { name: 'Shadow', bg: '#ede9fe', svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><path d="M26,40 L18,16 L40,30 L50,18 L60,30 L82,16 L74,40 Q82,62 68,78 L58,72 L50,82 L42,72 L32,78 Q18,62 26,40 Z" fill="#7c3aed" stroke="#1b2230" stroke-width="3.8" stroke-linejoin="round"/><path d="M32,48 L45,53 L34,58 Z" fill="#ef4444" stroke="#1b2230" stroke-width="1.8"/><path d="M68,48 L55,53 L66,58 Z" fill="#ef4444" stroke="#1b2230" stroke-width="1.8"/><path d="M32,64 Q50,76 68,64 Q60,67 50,67 Q40,67 32,64 Z" fill="#fff" stroke="#1b2230" stroke-width="2.2"/><line x1="42" y1="66" x2="42" y2="71" stroke="#1b2230" stroke-width="1.6"/><line x1="50" y1="67" x2="50" y2="72" stroke="#1b2230" stroke-width="1.6"/><line x1="58" y1="66" x2="58" y2="71" stroke="#1b2230" stroke-width="1.6"/></svg>` },
    { name: 'Snooze', bg: '#cffafe', svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><path d="M26,38 L22,20 L38,32 Z" fill="#0f766e" stroke="#1b2230" stroke-width="3.2"/><path d="M74,38 L78,20 L62,32 Z" fill="#0f766e" stroke="#1b2230" stroke-width="3.2"/><ellipse cx="50" cy="60" rx="34" ry="29" fill="#0d9488" stroke="#1b2230" stroke-width="3.8"/><ellipse cx="50" cy="68" rx="24" ry="18" fill="#fef3c7" stroke="#1b2230" stroke-width="2.5"/><ellipse cx="50" cy="46" rx="18" ry="12" fill="#fef3c7"/><path d="M38,44 Q42,41 46,44" fill="none" stroke="#1b2230" stroke-width="3" stroke-linecap="round"/><path d="M54,44 Q58,41 62,44" fill="none" stroke="#1b2230" stroke-width="3" stroke-linecap="round"/><path d="M44,52 Q50,55 56,52" fill="none" stroke="#1b2230" stroke-width="2.8" stroke-linecap="round"/></svg>` }
  ];

  function startEnDialogue(tier) {
    const t = tier || (App.state.level === 'g3' ? 'age8' : (App.state.level === 'g12' ? 'age7' : 'k'));
    const isHard = t === 'age8';
    const badge = t === 'age8' ? 'Age 8' : (t === 'age7' ? 'Age 7' : 'Kids');
    const all = window.EN_DIALOGUE || [];
    const pool = isHard ? all.filter(x => x.lv >= 2) : all.filter(x => x.lv === 1);
    const items = pool.length ? pool : all;
    let deck = App.smartShuffle('enDlg_' + t, items);
    let idx = 0, correct = 0, mistakes = 0, ended = false, locked = false, nextTimer = null;
    const history = [];

    const battle = App.createBattle({ isEn: true });
    const monster = battle.monster();
    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $body = el('div');

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.en}`;
      $score.textContent = `💬 Hits: ${correct} / ${battle.bossMaxHp()}`;
    }

    function show() {
      clearTimeout(nextTimer);
      if (battle.isHeroDead() || battle.isBossDead()) return finish();
      if (idx >= deck.length) deck = deck.concat(shuffle(items));
      locked = false;
      updateHud();
      $body.innerHTML = '';

      const item = deck[idx];
      const speaker = POKE_SPEAKERS[rand(0, POKE_SPEAKERS.length - 1)];
      // 隨機決定題型：Q→A（看問句選回答）或 A→Q（看回答選問句）
      const isQA = Math.random() < 0.5;
      const promptText = isQA ? item.q : item.a;
      const rightText = isQA ? item.a : item.q;
      const trapList = isQA ? item.aTraps : item.qTraps;
      const options = shuffle([rightText, ...trapList]);
      const modeBadge = isQA ? '❓ Pick the right answer!' : '💬 Pick the right question!';

      const histEntry = {
        q: `${isQA ? 'Q' : 'A'}: ${promptText}`,
        ans: `${isQA ? 'A' : 'Q'}: ${rightText}`,
        tip: item.tip || '',
        wrong: false
      };
      history.push(histEntry);

      const $fb = el('div');
      const $card = el('div', { class: 'dlg-card' },
        el('div', { class: 'dlg-mode-badge' }, modeBadge),
        el('div', { class: 'dlg-top' },
          el('div', { class: 'dlg-avatar', style: `background:${speaker.bg}`, html: speaker.svg }),
          el('div', { class: 'dlg-bubble' },
            el('div', { class: 'dlg-speaker-name' }, `${speaker.name} says:`),
            el('div', { class: 'dlg-q-row' },
              el('div', { class: 'dlg-prompt' }, promptText),
              window.speechSynthesis ? el('button', {
                class: 'speak-btn', 'aria-label': 'Listen',
                onclick: (e) => { e.stopPropagation(); App.speakEn(promptText); }
              }, '🔊') : null
            )
          )
        )
      );

      const $opts = el('div', { class: 'dlg-opts' });
      options.forEach(opt => {
        const btn = el('button', { class: 'dlg-opt-btn', 'data-lens-wrong': opt !== rightText ? '1' : '0' }, opt);
        btn.addEventListener('click', () => {
          if (locked || ended || btn.disabled) return;
          if (opt === rightText) {
            locked = true;
            correct++;
            btn.classList.add('right');
            $opts.querySelectorAll('button').forEach(b => (b.disabled = true));
            battle.hitBoss();
            App.confetti(24);
            updateHud();

            const isDone = battle.isHeroDead() || battle.isBossDead();
            $fb.innerHTML = '';
            $fb.appendChild(el('div', { class: 'feedback good typo-result-box' },
              el('div', { class: 'typo-result-head' }, `🎉 Great! "${rightText}"`),
              item.tip ? el('div', { class: 'typo-note' }, `💡 ${item.tip}`) : null
            ));
            nextTimer = setTimeout(() => {
              clearTimeout(nextTimer);
              if (isDone) return finish();
              idx++; show();
            }, 1300);
          } else {
            mistakes++;
            histEntry.wrong = true;
            btn.classList.add('wrong');
            btn.disabled = true;
            battle.hitHero();
            updateHud();
            $fb.innerHTML = '';
            $fb.appendChild(el('div', { class: 'feedback bad' },
              `😅 Watch the grammar trap! ${item.tip || ''}`));
            if (battle.isHeroDead()) {
              locked = true;
              nextTimer = setTimeout(finish, 1200);
            }
          }
        });
        $opts.appendChild(btn);
      });

      $body.append($card, $opts, $fb);
      if (window.speechSynthesis && t !== 'age8') App.speakEn(promptText);
    }

    function finish() {
      ended = true;
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `Defeated by LV.${monster.tier} ${monster.en}!` }
        : { emoji: '🏆', title: `Dialogue Master! LV.${monster.tier} ${monster.en} Defeated!` };
      const { extra, modal } = App.buildQuizReview(history, '💬 Dialogue Review');
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `Hits: ${correct} / ${battle.bossMaxHp()} · Missed: ${mistakes} · Hero HP: ${battle.heroHp()} ❤️`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: () => startEnDialogue(t),
        retryLabel: '🔁 Play Again',
        menuLabel: '🎮 Other Games',
        extra, modal
      });
    }

    App.setScreen([el('div', { class: 'hud' }, $progress, $score), battle.el, $body],
      { title: `${badge}｜Dialogue Practice` });
    App.onCleanup(() => clearTimeout(nextTimer));
    show();
  }

  App.games.enPicture = { start: () => startEnPicture() };
  App.games.enSpell = { start: () => startEnSpell() };
  App.games.enSentence = { start: () => startEnSentence() };
  App.games.enPhonics = { start: () => startPhonicsMatch() };
  App.games.enDialogue = { start: () => startEnDialogue() };
  App.games.enPicture7 = { start: () => startEnPicture('age7') };
  App.games.enSpell7 = { start: () => startEnSpell('age7') };
  App.games.enSentence7 = { start: () => startEnSentence('age7') };
  App.games.enPhonics7 = { start: () => startPhonicsMatch('age7') };
  App.games.enDialogue7 = { start: () => startEnDialogue('age7') };
  App.games.enPicture8 = { start: () => startEnPicture('age8') };
  App.games.enSpell8 = { start: () => startEnSpell('age8') };
  App.games.enSentence8 = { start: () => startEnSentence('age8') };
  App.games.enPhonics8 = { start: () => startPhonicsMatch('age8') };
  App.games.enDialogue8 = { start: () => startEnDialogue('age8') };
})();
