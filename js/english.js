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
      const list = el('div', { class: 'review-list' },
        wrong.map(item =>
          el('div', { class: 'review-item review-en-row' },
            el('img', {
              class: 'review-thumb',
              src: imgSrc(item, imgDir),
              alt: item.w
            }),
            el('div', { class: 'review-en-info' },
              el('div', { class: 'review-word' }, item.w),
              el('div', { class: 'review-meaning' }, item.def || item.cat)
            ),
            window.speechSynthesis ? el('button', {
              class: 'review-speak', 'aria-label': 'Listen',
              onclick: () => App.speakEn(item.w)
            }, '🔊') : null
          )
        )
      );
      const backdrop = el('div', { class: 'modal-backdrop' },
        el('div', { class: 'modal-box', onclick: (e) => e.stopPropagation() },
          el('h3', { class: 'modal-title' }, `🦉 Words to Review (${wrong.length})`),
          list,
          el('button', {
            class: 'action-btn c-green',
            onclick: () => { backdrop.hidden = true; }
          }, '👍 Got it!')
        )
      );
      backdrop.addEventListener('click', () => { backdrop.hidden = true; });
      return backdrop;
    }

    function finish() {
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `Defeated by LV.${monster.tier} ${monster.en}!` }
        : { emoji: '🏆', title: `LV.${monster.tier} ${monster.en} Defeated!` };
      let modal = null, extra = null;
      if (wrong.length > 0) {
        modal = buildWrongModal();
        extra = el('div', { style: 'margin-bottom:18px' },
          el('button', {
            class: 'pill-btn on',
            onclick: () => { modal.hidden = false; }
          }, `📖 Review ${wrong.length} missed words`)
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
      const list = el('div', { class: 'review-list' },
        wrong.map(item =>
          el('div', { class: 'review-item review-en-row' },
            el('img', {
              class: 'review-thumb',
              src: imgSrc(item, imgDir),
              alt: item.w
            }),
            el('div', { class: 'review-en-info' },
              el('div', { class: 'review-word' }, item.w),
              el('div', { class: 'review-meaning' }, item.def || item.cat)
            ),
            window.speechSynthesis ? el('button', {
              class: 'review-speak', 'aria-label': 'Listen',
              onclick: () => App.speakEn(item.w)
            }, '🔊') : null
          )
        )
      );
      const backdrop = el('div', { class: 'modal-backdrop' },
        el('div', { class: 'modal-box', onclick: (e) => e.stopPropagation() },
          el('h3', { class: 'modal-title' }, `🦉 Words to Review (${wrong.length})`),
          list,
          el('button', {
            class: 'action-btn c-green',
            onclick: () => { backdrop.hidden = true; }
          }, '👍 Got it!')
        )
      );
      backdrop.addEventListener('click', () => { backdrop.hidden = true; });
      return backdrop;
    }

    function finish() {
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `Defeated by LV.${monster.tier} ${monster.en}!` }
        : { emoji: '🏆', title: `LV.${monster.tier} ${monster.en} Defeated!` };
      let modal = null, extra = null;
      if (wrong.length > 0) {
        modal = buildWrongModal();
        extra = el('div', { style: 'margin-bottom:18px' },
          el('button', {
            class: 'pill-btn on',
            onclick: () => { modal.hidden = false; }
          }, `📖 Review ${wrong.length} missed words`)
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
      const list = el('div', { class: 'review-list' },
        wrong.map(item => {
          const full = item.s.replace('____', item.w);
          return el('div', { class: 'review-item' },
            el('div', { class: 'review-head' },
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
          el('h3', { class: 'modal-title' }, `🦉 Missed Sentences Review (${wrong.length})`),
          list,
          el('button', {
            class: 'action-btn c-green',
            onclick: () => { backdrop.hidden = true; }
          }, '👍 Got it!')
        )
      );
      backdrop.addEventListener('click', () => { backdrop.hidden = true; });
      return backdrop;
    }

    function finish() {
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `Defeated by LV.${monster.tier} ${monster.en}!` }
        : { emoji: '🏆', title: `LV.${monster.tier} ${monster.en} Defeated!` };
      let modal = null, extra = null;
      if (wrong.length > 0) {
        modal = buildWrongModal();
        extra = el('div', { style: 'margin-bottom:18px' },
          el('button', {
            class: 'pill-btn on',
            onclick: () => { modal.hidden = false; }
          }, `📖 Review ${wrong.length} missed sentences`)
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

  App.games.enPicture = { start: () => startEnPicture() };
  App.games.enSpell = { start: () => startEnSpell() };
  App.games.enSentence = { start: () => startEnSentence() };
  App.games.enPicture7 = { start: () => startEnPicture('age7') };
  App.games.enSpell7 = { start: () => startEnSpell('age7') };
  App.games.enSentence7 = { start: () => startEnSentence('age7') };
  App.games.enPicture8 = { start: () => startEnPicture('age8') };
  App.games.enSpell8 = { start: () => startEnSpell('age8') };
  App.games.enSentence8 = { start: () => startEnSentence('age8') };
})();
