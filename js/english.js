/* Kindergarten English: Look & Choose (Full English UI + Hand-drawn SVGs) */
(function () {
  const { el, rand, shuffle, sample, rubyChar } = App;
  const ROUND = 25;
  const IMG_VER = '20';

  function getDeck(tier) {
    if (tier === 'age7') return { all: window.ENGLISH_AGE7 || [], imgDir: 'img/en', badge: '👧 English (Easy)', harder: false };
    if (tier === 'age8') return { all: window.ENGLISH_AGE8 || [], imgDir: 'img/en-age8', badge: '🎒 English (Age 8)', harder: true };
    if (tier === 'age10') return { all: window.ENGLISH_G3 || [], imgDir: 'img/en-g3', badge: '🔥 English (Age 10)', harder: true };
    // Ollie（k）：ENGLISH_K 原有 1000 字比珊珊 age7 的 750 字還多且含長難字，
    // 只取 6 個字母內的短字（577 字）當 Ollie 題庫，確保比珊珊小且簡單。
    return { all: (window.ENGLISH_K || []).filter(x => x.w && x.w.length <= 6), imgDir: 'img/en', badge: '🧸 English', harder: false };
  }
  /* v253：共用 svg3d-data.js 的 en-pics 載入器（去重/逾時/預載同一套），載入後把舊 SVG 保底換成 3D 圖 */
  function loadEnPicChunk(slug) {
    if (!window.loadEnPicSlug) return;
    window.loadEnPicSlug(slug).then(() => {
      document.querySelectorAll('img[src*=".svg"]').forEach(img => {
        const m = (img.getAttribute('src') || '').match(/\/([a-z0-9-]+)\.svg/);
        const d3 = m && window.EN_PIC_DATA && window.EN_PIC_DATA[m[1]];
        if (d3) img.src = 'data:image/webp;base64,' + d3;
      });
    });
  }
  function imgSrc(item, imgDir) {
    const slug = item.img || (item.src || '').split('/').pop().replace(/\.svg$/, '');
    const d3 = window.EN_PIC_DATA && window.EN_PIC_DATA[slug];
    if (d3) return 'data:image/webp;base64,' + d3;
    loadEnPicChunk(slug);
    return `${item.src || (imgDir + '/' + item.img + '.svg')}?v=${IMG_VER}`;
  }

  // 3D 素材節點：window.svg3dImg(key, cls) 回 <img> 字串，尺寸用 inline style 控制（不改 CSS）
  function svg3dNode(key, px, fallbackEmoji) {
    if (!window.svg3dImg) return el('span', null, fallbackEmoji || '');
    const wrap = el('span', {
      style: `display:inline-flex;width:${px}px;height:${px}px;flex:none;vertical-align:middle`
    });
    wrap.innerHTML = window.svg3dImg(key, '');
    const im = wrap.querySelector('img');
    if (im) im.style.cssText = 'width:100%;height:100%;object-fit:contain;display:block';
    return wrap;
  }
  // 長尾 3D 圖節點（v247）：spec='en:<slug>'/'svg:<key>'，未載入保底 emoji
  function pic3dNode(spec, px, fallbackEmoji) {
    if (!window.pic3dHtml) return el('span', null, fallbackEmoji || '');
    const wrap = el('span', { style: 'display:inline-flex;flex:none;vertical-align:middle' });
    wrap.innerHTML = window.pic3dHtml(spec, px + 'px', fallbackEmoji);
    return wrap;
  }
  // en-pics 3D 圖節點：slug 有 chunk 才回圖（imgSrc 先給舊 SVG 保底、chunk 載入後自動換 3D），
  // 無對照 slug 回 null 讓呼叫端保留 emoji。少數 slug 無舊 SVG 檔（如 paw/lunchbox），
  // 404 時先透明、等 chunk 資料到再換上，避免破圖 icon。
  function enPicNode(slug, px) {
    if (!slug || !(window.EN_PIC_CHUNK && window.EN_PIC_CHUNK[slug])) return null;
    const img = el('img', {
      alt: '', draggable: 'false',
      style: `width:${px}px;height:${px}px;object-fit:contain;display:inline-block;vertical-align:middle`
    });
    img.onerror = () => {
      img.onerror = null;
      img.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
      const timer = setInterval(() => {
        const d3 = window.EN_PIC_DATA && window.EN_PIC_DATA[slug];
        if (d3) { img.src = 'data:image/webp;base64,' + d3; clearInterval(timer); }
      }, 150);
      setTimeout(() => clearInterval(timer), 8000);
    };
    img.src = imgSrc({ img: slug }, 'img/en');
    return img;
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
      { title: `${badge} | Look & Choose` });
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
          // 只唸題目、不唸答案字（唸 item.w 等於直接洩答）；答案改由選項朗讀鈕逐個聽
          onclick: () => App.speakEn('Look at the picture. What is this?')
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
          // 只 disable 單字選項，朗讀鈕答完還能按
          const btns = [...$opts.querySelectorAll('.opt')];
          btns.forEach(b => (b.disabled = true));
          const right = o.w === item.w;
          btn.classList.add(right ? 'correct' : 'wrong');
          if (!right) {
            btns[options.indexOf(item)].classList.add('correct');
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
        // 每個選項都加朗讀鈕：聽選項單字再選，題目朗讀不洩答
        $opts.appendChild(App.withOptSpeak(btn, o.w, 'en'));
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
        won: !lost, tier: monster.tier, monsterName: monster.en, perfect: battle.isPerfect(),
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
      { title: `${badge} | Complete the Word` });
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
        // 只 disable 字母選項，朗讀鈕答完還能按
        $opts.querySelectorAll('.opt').forEach(b => (b.disabled = true));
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
            const rightBtn = [...$opts.querySelectorAll('.opt')].find(b => b.textContent === expected);
            if (rightBtn) rightBtn.classList.add('correct');
            endQuestion(false);
          }
        });
        // Ollie：朗讀字母名幫辨認選項；題目已唸整字＋圖＋部分拼寫，字母名不直接給缺字
        $opts.appendChild(t === 'k' ? App.withOptSpeak(btn, letter.toUpperCase(), 'en') : btn);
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
        won: !lost, tier: monster.tier, monsterName: monster.en, perfect: battle.isPerfect(),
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
    const sentKey = t; // 珊珊 age7 有自己的句庫（EN_SENTENCES.age7），不可再誤用 Ollie 的 k 句庫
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
      { title: `${badge} | Fill in the Blank` });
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
      const $sentence = el('div', { class: 'sentence-q cloud-q' },
        parts[0], $blank, parts.slice(1).join('____'));

      const speakBtn = window.speechSynthesis ? el('button', {
        class: 'speak-btn', 'aria-label': 'Listen',
        onclick: (e) => { e.stopPropagation(); App.speakEn(item.s.replace('____', 'blank')); }
      }, '🔊') : null;

      $body.appendChild(el('div', { class: 'text3d-banner en-cloud-banner', html: window.svg3dImg ? window.svg3dImg('en-cloud', 'en-cloud-img') + window.svg3dImg('en-cloud-groove', 'en-cloud-groove-img') : '' }));
      $body.appendChild(el('div', { class: 'question-card en-blank-card' },
        speakBtn,
        el('div', { class: 'prompt' }, 'Choose the right word to complete the sentence!'),
        $sentence
      ));

      const $opts = el('div', { class: 'options en-cloud-opts' });
      options.forEach(w => {
        const btn = el('button', { class: 'opt en-word', 'data-lens-wrong': w !== item.w ? '1' : '0' }, w);
        btn.addEventListener('click', () => {
          if ($opts.dataset.locked) return;
          $opts.dataset.locked = '1';
          // 只 disable 單字選項，朗讀鈕答完還能按
          const btns = [...$opts.querySelectorAll('.opt')];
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
        // Ollie／珊珊：朗讀選項單字；題目朗讀只唸句子（空格唸 blank），不洩漏答案字
        $opts.appendChild((t === 'k' || t === 'age7') ? App.withOptSpeak(btn, w, 'en') : btn);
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
        won: !lost, tier: monster.tier, monsterName: monster.en, perfect: battle.isPerfect(),
        retry: () => startEnSentence(t),
        retryLabel: '🔁 Play Again',
        menuLabel: '🎮 Other Games',
        extra, modal
      });
    }

    show();
  }

  /* ==================== Phonics Match (Pure Listening + 8 Static Sound Blocks) ==================== */
  // Phonics 分級：data-phonics 的 k 與 age7 原本完全相同（133 字），在此依難度切分——
  // Ollie：4 字母內短字 2 音塊（95 字）；珊珊：5 字母以上 2 音塊字（138 字，與 Ollie 不重疊）；
  // Vic age8／Hard age10 用原題庫（2–4／3–5 音塊）。
  function phonicsBankFor(t) {
    const PB = window.PHONICS_BANK || {};
    if (t === 'k') return (PB.k || []).filter(x => x.w.length <= 4);
    if (t === 'age7') {
      const seen = new Set();
      return [...(PB.k || []).filter(x => x.w.length >= 5),
              ...(PB.age8 || []).filter(x => x.parts.length === 2 && x.w.length >= 5 && x.w.length <= 6)]
        .filter(x => !seen.has(x.w) && seen.add(x.w));
    }
    return PB[t] || PB.k || [];
  }

  function startPhonicsMatch(tier) {
    const t = tier || (App.state.level === 'g3' ? 'age10' : (App.state.level === 'g12' ? 'age7' : 'k'));
    const bank = phonicsBankFor(t);
    const { badge } = getDeck(t);
    const allChunks = [...new Set(bank.flatMap(x => x.parts))];

    let deck = App.smartShuffle('enPhonics_' + t, bank, x => x.w);
    let idx = 0, correct = 0, mistakes = 0, ended = false, locked = false, cooling = false, coolTimer = null;
    let current = null, nextPartIdx = 0;
    let nextTimer = null;
    const wrong = [];
    const picHistory = [];

    const battle = App.createBattle({ isEn: true });
    const monster = battle.monster();
    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $visual = el('div');
    const $slots = el('div', { class: 'phonics-slots', style: 'max-width:100%;box-sizing:border-box' });
    // minmax(0,1fr)：長音塊不可把 grid 欄寬撐出畫面外（Hard 正解被裁切的根源）
    const $grid = el('div', { class: 'phonics-grid', style: 'grid-template-columns:repeat(4,minmax(0,1fr));width:100%;box-sizing:border-box' });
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
          class: 'phonics-slot' + (done ? ' done' : (active ? ' active' : '')),
          style: `min-width:0;flex:0 1 auto;padding:0 6px;box-sizing:border-box;font-size:clamp(0.95rem,${(30 / Math.max(3, part.length)).toFixed(1)}vw,1.35rem)`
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
      cooling = false;
      clearTimeout(coolTimer);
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
      const TILE_COLORS = ['#b45309', '#0f766e', '#c2410c', '#7e22ce', '#15803d', '#be123c', '#0369a1', '#a16207']; // v233 深飽和色塊配白字高反差

      tiles.forEach((tile, i) => {
        const node = el('button', {
          class: 'phonics-tile',
          'data-text': tile.text,
          // 字級隨音塊長度縮小＋min-width:0，長音塊完整留在格內不裁切
          style: `background:${TILE_COLORS[i % TILE_COLORS.length]};min-width:0;box-sizing:border-box;padding:8px 2px;white-space:nowrap;overflow:hidden;font-size:clamp(0.9rem,${(34 / Math.max(3, tile.text.length)).toFixed(1)}vw,1.6rem)`
        }, tile.text);
        let used = false;

        node.addEventListener('click', () => {
          if (locked || ended || used || cooling || node.disabled) return;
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
                src: imgSrc(current, 'img/en'),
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
            // 答錯鎖定：全格冷卻 800ms 防連點連扣血；純干擾塊直接 disable 劃掉，
            // 之後還需要的音塊冷卻後恢復可點（不可永久 disable，否則拼不完）
            cooling = true;
            node.disabled = true;
            node.style.opacity = '0.45';
            const stillNeeded = current.parts.slice(nextPartIdx).includes(tile.text);
            if (!stillNeeded) node.style.textDecoration = 'line-through';
            clearTimeout(coolTimer);
            coolTimer = setTimeout(() => {
              cooling = false;
              if (stillNeeded && !used && !locked && !ended) {
                node.disabled = false;
                node.style.opacity = '';
              }
            }, 800);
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
                el('img', { class: 'review-thumb', src: imgSrc(item, 'img/en'), alt: item.w }),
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
        won: !lost, tier: monster.tier, monsterName: monster.en, perfect: battle.isPerfect(),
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
    ], { title: `${badge} | Phonics Match` });

    spawnRound();
    App.onCleanup(() => { clearTimeout(nextTimer); clearTimeout(coolTimer); });
  }

  /* ==================== Dialogue Practice（問答對話練習・寶可夢風小精靈發問） ==================== */
  const POKE_SPEAKERS = [
    { name: 'Sparky', bg: '#fef08a', key: 'sparky' },
    { name: 'Blaze', bg: '#ffedd5', key: 'blaze' },
    { name: 'Splash', bg: '#dbeafe', key: 'splash' },
    { name: 'Sprout', bg: '#dcfce7', key: 'sprout' },
    { name: 'Puff', bg: '#fce7f3', key: 'puff' },
    { name: 'Fluffy', bg: '#fef3c7', key: 'fluffy' },
    { name: 'Shadow', bg: '#ede9fe', key: 'shadow' },
    { name: 'Snooze', bg: '#cffafe', key: 'snooze' }
  ];

  function startEnDialogue(tier) {
    const t = tier || (App.state.level === 'g3' ? 'age8' : (App.state.level === 'g12' ? 'age7' : 'k'));
    const isHard = t === 'age8';
    const badge = t === 'age8' ? 'Age 8' : (t === 'age7' ? 'Age 7' : 'Kids');
    const all = window.EN_DIALOGUE || [];
    // 分級：lv1 原本 Ollie／珊珊共用同一池。依問答長度切分——
    // Ollie 用最短 30 題、珊珊用較長的其餘 40 題、Vic（age8）用 lv2 長對話。
    const lv1 = all.filter(x => x.lv === 1)
      .slice().sort((a, b) => (a.q.length + a.a.length) - (b.q.length + b.a.length));
    const pool = isHard ? all.filter(x => x.lv >= 2)
      : (t === 'age7' ? lv1.slice(30) : lv1.slice(0, 30));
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
        tip: `Read them together: "${item.q}" — "${item.a}"`,
        wrong: false
      };
      history.push(histEntry);

      const $fb = el('div');
      const $card = el('div', { class: 'dlg-card' },
        el('div', { class: 'dlg-mode-badge' }, modeBadge),
        el('div', { class: 'dlg-top' },
          el('div', { class: 'dlg-avatar', style: `background:${speaker.bg}`, html: window.svg3dImg(speaker.key,'dlg-mascot-3d') }),
          el('div', { class: 'dlg-bubble' },
            el('div', { class: 'dlg-speaker-name' }, `${speaker.name} says:`),
            el('div', { class: 'dlg-q-row' },
              el('div', { class: 'dlg-prompt' }, promptText),
              window.speechSynthesis ? el('button', {
                class: 'speak-btn', 'aria-label': 'Listen',
                // .speak-btn 預設 absolute 定位，dlg-card 無 positioned 祖先會飛到頁面頂端被鈴鐺遮住；
                // 改回 static 留在對話泡泡內
                style: 'position:static;flex:none;width:48px;height:48px',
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
            // 只 disable 回應選項，朗讀鈕答完還能按
            $opts.querySelectorAll('.dlg-opt-btn').forEach(b => (b.disabled = true));
            battle.hitBoss();
            App.confetti(24);
            updateHud();

            const isDone = battle.isHeroDead() || battle.isBossDead();
            $fb.innerHTML = '';
            $fb.appendChild(el('div', { class: 'feedback good typo-result-box' },
              el('div', { class: 'typo-result-head' }, `🎉 Great! "${rightText}"`),
              el('div', { class: 'typo-note' }, `💡 Read them together: "${item.q}" — "${item.a}"`)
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
              `😅 Watch the grammar trap! Read the line again and think about the right match.`));
            if (battle.isHeroDead()) {
              locked = true;
              nextTimer = setTimeout(finish, 1200);
            }
          }
        });
        // Ollie／珊珊：朗讀選項句子，聽懂意思再選回應／問句，不直接給答案
        $opts.appendChild(t !== 'age8' ? App.withOptSpeak(btn, opt, 'en') : btn);
      });

      $body.append($card, $opts, $fb);
      // 三個分級都自動朗讀題目（Vic age8 原本被排除，聽不到題目）
      if (window.speechSynthesis) App.speakEn(promptText);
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
        won: !lost, tier: monster.tier, monsterName: monster.en, perfect: battle.isPerfect(),
        retry: () => startEnDialogue(t),
        retryLabel: '🔁 Play Again',
        menuLabel: '🎮 Other Games',
        extra, modal
      });
    }

    App.setScreen([el('div', { class: 'hud' }, $progress, $score), battle.el, $body],
      { title: `${badge} | Dialogue Practice` });
    App.onCleanup(() => clearTimeout(nextTimer));
    show();
  }

  /* ==================== 🔤 自然發音拼讀（聽聲音把單字拼出來） ====================
     Ollie：看圖片＋聽單字，選正確首字母（3 選 1，中文說明全注音）。
     珊珊：CVC 短字，聽音依序點字母拼出（字母鍵盤含干擾字母），拼完揭曉圖片與中文意思。
     Vic：較長字＋雙字母音（sh/ch/ee/ea 等 digraph 當一塊），依序點字母／字母組合拼字。
     題目不先顯示完整單字；拼錯扣血可重試，拼對攻擊怪獸。 */
  const PS_K_RAW = [
    ['apple', '🍎', '蘋果'], ['ant', '🐜', '螞蟻'], ['insect', '🐞', '昆蟲'],
    ['bear', '🐻', '熊'], ['bird', '🐦', '鳥'], ['box', '📦', '盒子'],
    ['cat', '🐱', '貓'], ['cake', '🍰', '蛋糕'], ['dog', '🐶', '狗'],
    ['duck', '🦆', '鴨子'], ['egg', '🥚', '蛋'], ['elephant', '🐘', '大象'],
    ['fish', '🐟', '魚'], ['frog', '🐸', '青蛙'], ['goat', '🐐', '山羊'],
    ['grape', '🍇', '葡萄'], ['hat', '🎩', '帽子'], ['hen', '🐔', '母雞'],
    ['jam', '🫙', '果醬'], ['juice', '🧃', '果汁'], ['kite', '🪁', '風箏'],
    ['koala', '🐨', '無尾熊'], ['lion', '🦁', '獅子'], ['lemon', '🍋', '檸檬'],
    ['monkey', '🐵', '猴子'], ['moon', '🌙', '月亮'], ['nose', '👃', '鼻子'],
    ['nut', '🥜', '堅果'], ['octopus', '🐙', '章魚'], ['orange', '🍊', '柳丁'],
    ['pig', '🐷', '豬'], ['penguin', '🐧', '企鵝'], ['queen', '👑', '女王'],
    ['rabbit', '🐰', '兔子'], ['rain', '🌧️', '雨'], ['sun', '☀️', '太陽'],
    ['snake', '🐍', '蛇'], ['tiger', '🐯', '老虎'], ['turtle', '🐢', '烏龜'],
    ['umbrella', '☂️', '雨傘'], ['van', '🚐', '廂型車'], ['violin', '🎻', '小提琴'],
    ['whale', '🐳', '鯨魚'], ['wolf', '🐺', '狼'], ['zebra', '🦓', '斑馬'],
    ['banana', '🍌', '香蕉'], ['cow', '🐄', '牛'], ['deer', '🦌', '鹿'],
    ['dolphin', '🐬', '海豚'], ['ear', '👂', '耳朵'], ['flower', '🌸', '花'],
    ['giraffe', '🦒', '長頸鹿'], ['hippo', '🦛', '河馬'], ['horse', '🐴', '馬'],
    ['kangaroo', '🦘', '袋鼠'], ['mango', '🥭', '芒果'], ['mouse', '🐭', '老鼠'],
    ['nest', '🪺', '鳥巢'], ['panda', '🐼', '熊貓'], ['peach', '🍑', '桃子'],
    ['pear', '🍐', '梨子'], ['pumpkin', '🎃', '南瓜'], ['rooster', '🐓', '公雞'],
    ['sheep', '🐑', '綿羊'], ['shoe', '👟', '鞋子'], ['spider', '🕷️', '蜘蛛'],
    ['strawberry', '🍓', '草莓'], ['tree', '🌳', '樹'], ['truck', '🚚', '卡車'],
    ['watermelon', '🍉', '西瓜']
  ];
  const PS_G12_RAW = [
    ['cat', '🐱', '貓'], ['dog', '🐶', '狗'], ['pig', '🐷', '豬'], ['hen', '🐔', '母雞'],
    ['sun', '☀️', '太陽'], ['bed', '🛏️', '床'], ['bus', '🚌', '公車'], ['cup', '🥤', '杯子'],
    ['map', '🗺️', '地圖'], ['pen', '🖊️', '筆'], ['ten', '🔟', '十'], ['red', '🔴', '紅色'],
    ['hot', '🔥', '熱的'], ['fox', '🦊', '狐狸'], ['box', '📦', '盒子'], ['jam', '🫙', '果醬'],
    ['leg', '🦵', '腿'], ['net', '🥅', '網子'], ['van', '🚐', '廂型車'], ['web', '🕸️', '蜘蛛網'],
    ['kid', '🧒', '小孩'], ['mud', '🟤', '泥巴'], ['run', '🏃', '跑'], ['sit', '🪑', '坐'],
    ['bag', '🎒', '包包'], ['bat', '🦇', '蝙蝠'], ['cap', '🧢', '帽子'], ['dig', '⛏️', '挖'],
    ['fan', '🪭', '扇子'], ['gum', '🍬', '口香糖'], ['hat', '🎩', '帽子'], ['jet', '✈️', '噴射機'],
    ['lip', '👄', '嘴唇'], ['log', '🪵', '木頭'], ['man', '👨', '男人'], ['mop', '🧹', '拖把'],
    ['nut', '🥜', '堅果'], ['pan', '🍳', '平底鍋'], ['pet', '🐾', '寵物'], ['pot', '🍲', '鍋子'],
    ['rat', '🐀', '老鼠'], ['sad', '😢', '難過的'], ['six', '6️⃣', '六'], ['tub', '🛁', '浴缸'],
    ['wet', '💧', '濕的'], ['yes', '✅', '是的'], ['egg', '🥚', '蛋'], ['ant', '🐜', '螞蟻'],
    ['dad', '👨', '爸爸'], ['nap', '😴', '小睡'], ['tag', '🏷️', '標籤'], ['gas', '⛽', '汽油'],
    ['gem', '💎', '寶石'], ['vet', '🧑‍⚕️', '獸醫'], ['beg', '🙏', '請求'], ['men', '👬', '男人們'],
    ['big', '🐘', '大的'], ['bin', '🗑️', '垃圾桶'], ['pin', '📌', '圖釘'], ['win', '🏆', '贏'],
    ['fog', '🌫️', '霧'], ['hop', '🐰', '跳'], ['jog', '🏃', '慢跑'], ['cob', '🌽', '玉米芯'],
    ['bug', '🐛', '蟲子'], ['bun', '🍞', '小圓麵包'], ['hug', '🤗', '擁抱'], ['pup', '🐶', '小狗'],
    ['fun', '🎉', '好玩'], ['cut', '✂️', '剪']
  ];
  const PS_G3_RAW = [
    ['ship', '🚢', '船', ['sh', 'i', 'p']], ['shop', '🏪', '商店', ['sh', 'o', 'p']],
    ['fish', '🐟', '魚', ['f', 'i', 'sh']], ['wish', '🌟', '願望', ['w', 'i', 'sh']],
    ['shell', '🐚', '貝殼', ['sh', 'e', 'll']], ['sheep', '🐑', '綿羊', ['sh', 'ee', 'p']],
    ['chip', '🍟', '薯片', ['ch', 'i', 'p']], ['chop', '🪓', '砍', ['ch', 'o', 'p']],
    ['rich', '💰', '有錢的', ['r', 'i', 'ch']], ['lunch', '🍱', '午餐', ['l', 'u', 'n', 'ch']],
    ['bench', '🪑', '長椅', ['b', 'e', 'n', 'ch']], ['chick', '🐤', '小雞', ['ch', 'i', 'ck']],
    ['chicken', '🐔', '雞', ['ch', 'i', 'ck', 'e', 'n']], ['kitchen', '🍳', '廚房', ['k', 'i', 't', 'ch', 'e', 'n']],
    ['think', '🤔', '想', ['th', 'i', 'n', 'k']], ['bath', '🛁', '洗澡', ['b', 'a', 'th']],
    ['math', '🔢', '數學', ['m', 'a', 'th']], ['tooth', '🦷', '牙齒', ['t', 'oo', 'th']],
    ['thank', '🙏', '謝謝', ['th', 'a', 'n', 'k']], ['wheel', '🛞', '輪子', ['wh', 'ee', 'l']],
    ['queen', '👑', '女王', ['qu', 'ee', 'n']], ['tree', '🌳', '樹', ['t', 'r', 'ee']],
    ['bee', '🐝', '蜜蜂', ['b', 'ee']], ['feet', '🦶', '腳', ['f', 'ee', 't']],
    ['green', '🟢', '綠色', ['g', 'r', 'ee', 'n']], ['sleep', '😴', '睡覺', ['s', 'l', 'ee', 'p']],
    ['eat', '🍽️', '吃', ['ea', 't']], ['sea', '🌊', '大海', ['s', 'ea']],
    ['leaf', '🍃', '葉子', ['l', 'ea', 'f']], ['read', '📖', '閱讀', ['r', 'ea', 'd']],
    ['beach', '🏖️', '海灘', ['b', 'ea', 'ch']], ['team', '👥', '隊伍', ['t', 'ea', 'm']],
    ['moon', '🌙', '月亮', ['m', 'oo', 'n']], ['book', '📖', '書', ['b', 'oo', 'k']],
    ['cook', '👨‍🍳', '廚師', ['c', 'oo', 'k']], ['zoo', '🦁', '動物園', ['z', 'oo']],
    ['foot', '🦶', '腳掌', ['f', 'oo', 't']], ['rain', '🌧️', '雨', ['r', 'ai', 'n']],
    ['train', '🚂', '火車', ['t', 'r', 'ai', 'n']], ['day', '☀️', '白天', ['d', 'ay']],
    ['play', '🎮', '玩', ['p', 'l', 'ay']], ['boat', '⛵', '船', ['b', 'oa', 't']],
    ['goat', '🐐', '山羊', ['g', 'oa', 't']], ['soap', '🧼', '肥皂', ['s', 'oa', 'p']],
    ['house', '🏠', '房子', ['h', 'ou', 'se']], ['mouse', '🐭', '老鼠', ['m', 'ou', 'se']],
    ['cow', '🐄', '牛', ['c', 'ow']], ['snow', '❄️', '雪', ['s', 'n', 'ow']],
    ['car', '🚗', '汽車', ['c', 'ar']], ['star', '⭐', '星星', ['s', 't', 'ar']],
    ['park', '🌳', '公園', ['p', 'ar', 'k']], ['corn', '🌽', '玉米', ['c', 'or', 'n']],
    ['horse', '🐴', '馬', ['h', 'or', 'se']], ['tiger', '🐯', '老虎', ['t', 'i', 'g', 'er']],
    ['sister', '👧', '姊妹', ['s', 'i', 's', 't', 'er']], ['duck', '🦆', '鴨子', ['d', 'u', 'ck']],
    ['clock', '🕰️', '時鐘', ['c', 'l', 'o', 'ck']], ['king', '🤴', '國王', ['k', 'i', 'ng']],
    ['sing', '🎤', '唱歌', ['s', 'i', 'ng']], ['pink', '🩷', '粉紅色', ['p', 'i', 'nk']],
    ['shark', '🦈', '鯊魚', ['sh', 'ar', 'k']], ['chair', '🪑', '椅子', ['ch', 'ai', 'r']],
    ['three', '3️⃣', '三', ['th', 'r', 'ee']], ['dream', '💭', '夢', ['d', 'r', 'ea', 'm']],
    ['cloud', '☁️', '雲', ['c', 'l', 'ou', 'd']], ['brown', '🟤', '棕色', ['b', 'r', 'ow', 'n']],
    ['clay', '🏺', '黏土', ['c', 'l', 'ay']], ['fork', '🍴', '叉子', ['f', 'or', 'k']],
    ['snail', '🐌', '蝸牛', ['s', 'n', 'ai', 'l']], ['black', '⚫', '黑色', ['b', 'l', 'a', 'ck']]
  ];
  // 單字圖：優先 en-pics slug=單字本身；同義對照與專用 3D 素材如下，其餘（無 slug）保留 emoji
  const PS_PIC_SLUG = {
    insect: 'ladybug', hen: 'chicken', nut: 'peanut', shoe: 'sneakers', bag: 'backpack',
    gum: 'candy', pet: 'paw', tub: 'bathtub', bath: 'bathtub', tag: 'price-tag',
    gem: 'diamond', cob: 'corn', bug: 'caterpillar', pup: 'puppy', ship: 'cruise-ship',
    chip: 'french-fries', chop: 'axe', lunch: 'lunchbox', feet: 'foot', hop: 'rabbit',
    win: 'trophy'
  };
  const PS_PIC_3D = { bird: 'phonics-bird', box: 'phonics-box' };
  // v247：原本無 en-pics slug 的 42 字補齊對照（en 重用／svg 含 lt-* 新圖），全 186 字皆有 3D 圖
  const PS_PIC_SPEC = {
    'ten': 'svg:lt-number-10', 'hot': 'en:flame', 'net': 'en:butterfly-net', 'web': 'en:spiderweb',
    'kid': 'svg:dialog-boy', 'mud': 'svg:lt-mud-puddle', 'jet': 'en:supersonic-jet', 'lip': 'svg:lt-lips',
    'man': 'svg:dialog-dad', 'six': 'svg:lt-number-6', 'wet': 'en:raindrop', 'yes': 'svg:lt-checkmark',
    'dad': 'svg:dialog-dad', 'nap': 'en:sleep', 'gas': 'en:gas-station', 'beg': 'svg:lt-begging',
    'men': 'svg:lt-men', 'big': 'en:elephant', 'bin': 'en:trash-can', 'pin': 'en:pushpin', 'jog': 'en:run',
    'bun': 'svg:lt-bread-roll', 'fun': 'en:party-hat', 'shop': 'svg:lt-shop', 'wish': 'svg:lt-wish-star',
    'rich': 'en:gold-coin', 'bench': 'en:park-bench', 'chick': 'svg:lt-chick', 'kitchen': 'svg:lt-kitchen',
    'think': 'svg:lt-thinking-face', 'math': 'en:abacus', 'thank': 'svg:lt-praying-hands', 'wheel': 'svg:lt-wheel',
    'sea': 'en:wave', 'team': 'svg:lt-team', 'zoo': 'en:zoo-gate', 'day': 'en:sun', 'play': 'en:playground',
    'sister': 'svg:dialog-girl', 'three': 'svg:lt-number-3', 'dream': 'svg:lt-dream', 'clay': 'en:pottery'
  };
  function psWordPic(item, px) {
    if (PS_PIC_SPEC[item.w]) return pic3dNode(PS_PIC_SPEC[item.w], px, item.emoji);
    if (PS_PIC_3D[item.w]) return svg3dNode(PS_PIC_3D[item.w], px, item.emoji);
    return enPicNode(PS_PIC_SLUG[item.w] || item.w, px) || el('span', null, item.emoji);
  }
  function buildPhonicsSpellBank(level) {
    const raw = level === 'k' ? PS_K_RAW : (level === 'g12' ? PS_G12_RAW : PS_G3_RAW);
    return raw.map((r, i) => ({
      id: `phonicsSpell_${level}_${i + 1}`, w: r[0], emoji: r[1], zh: r[2],
      parts: r[3] ? r[3].slice() : [...r[0]]
    }));
  }
  // Ollie 全注音：量詞題庫注音字典＋本遊戲缺字（說明與中文意思）
  const PS_ZY_EXTRA = {
    '拼':'ㄆㄧㄣ','字':'ㄗˋ','師':'ㄕ','聽':'ㄊㄧㄥ','找':'ㄓㄠˇ','第':'ㄉㄧˋ','聲':'ㄕㄥ','音':'ㄧㄣ',
    '母':'ㄇㄨˇ','單':'ㄉㄢ','哪':'ㄋㄚˇ','個':'ㄍㄜ˙','答':'ㄉㄚˊ','對':'ㄉㄨㄟˋ','意':'ㄧˋ','思':'ㄙ',
    '是':'ㄕˋ','再':'ㄗㄞˋ','想':'ㄒㄧㄤˇ','被':'ㄅㄟˋ','咬':'ㄧㄠˇ','口':'ㄎㄡˇ','蘋':'ㄆㄧㄥˊ','果':'ㄍㄨㄛˇ',
    '螞':'ㄇㄚˇ','蟻':'ㄧˇ','昆':'ㄎㄨㄣ','蟲':'ㄔㄨㄥˊ','熊':'ㄒㄩㄥˊ','鳥':'ㄋㄧㄠˇ','盒':'ㄏㄜˊ','子':'ㄗˇ',
    '貓':'ㄇㄠ','蛋':'ㄉㄢˋ','糕':'ㄍㄠ','狗':'ㄍㄡˇ','鴨':'ㄧㄚ','象':'ㄒㄧㄤˋ','魚':'ㄩˊ','青':'ㄑㄧㄥ',
    '蛙':'ㄨㄚ','山':'ㄕㄢ','羊':'ㄧㄤˊ','葡':'ㄆㄨˊ','萄':'ㄊㄠˊ','帽':'ㄇㄠˋ','雞':'ㄐㄧ','醬':'ㄐㄧㄤˋ',
    '汁':'ㄓ','風':'ㄈㄥ','箏':'ㄓㄥ','無':'ㄨˊ','尾':'ㄨㄟˇ','獅':'ㄕ','檸':'ㄋㄧㄥˊ','檬':'ㄇㄥˊ',
    '猴':'ㄏㄡˊ','月':'ㄩㄝˋ','亮':'ㄌㄧㄤˋ','鼻':'ㄅㄧˊ','堅':'ㄐㄧㄢ','章':'ㄓㄤ','柳':'ㄌㄧㄡˇ',
    '丁':'ㄉㄧㄥ','豬':'ㄓㄨ','企':'ㄑㄧˋ','鵝':'ㄜˊ','女':'ㄋㄩˇ','王':'ㄨㄤˊ','兔':'ㄊㄨˋ','雨':'ㄩˇ',
    '太':'ㄊㄞˋ','陽':'ㄧㄤˊ','蛇':'ㄕㄜˊ','老':'ㄌㄠˇ','虎':'ㄏㄨˇ','烏':'ㄨ','龜':'ㄍㄨㄟ','傘':'ㄙㄢˇ',
    '廂':'ㄒㄧㄤ','型':'ㄒㄧㄥˊ','車':'ㄔㄜ','小':'ㄒㄧㄠˇ','提':'ㄊㄧˊ','琴':'ㄑㄧㄣˊ','鯨':'ㄐㄧㄥ',
    '狼':'ㄌㄤˊ','斑':'ㄅㄢ','馬':'ㄇㄚˇ','你':'ㄋㄧˇ','一':'ㄧ','出':'ㄔㄨ','來':'ㄌㄞˊ','正':'ㄓㄥˋ',
    '確':'ㄑㄩㄝˋ','的':'ㄉㄜ˙','這':'ㄓㄜˋ','開':'ㄎㄞ','始':'ㄕˇ','吧':'ㄅㄚ˙',
    '豚':'ㄊㄨㄣˊ','芒':'ㄇㄤˊ','巢':'ㄔㄠˊ','桃':'ㄊㄠˊ','梨':'ㄌㄧˊ','綿':'ㄇㄧㄢˊ','蜘':'ㄓ','蛛':'ㄓㄨ'
  };
  function psZyMap() {
    return Object.assign({}, (window.MEASURE_DATA && window.MEASURE_DATA.zyK) || {}, PS_ZY_EXTRA);
  }
  // Ollie 首字母選項：正解＋2 個干擾（避開同音 c/k、wh/qu 等第二個字母，避免兩解）
  function psFirstLetterOptions(item) {
    const ans = item.w[0];
    const banned = new Set([ans, 'x']);
    if (ans === 'c') banned.add('k');
    if (ans === 'k') banned.add('c');
    if (/^(wh|qu|ch|sh|th)/.test(item.w)) banned.add(item.w[1]);
    const pool = shuffle([...'abcdefghijklmnopqrstuvwxyz'].filter(c => !banned.has(c)));
    return shuffle([ans, pool[0], pool[1]]);
  }
  // 珊珊／Vic 拼字鍵盤：需要的字母（重複字母給重複鍵）＋干擾鍵，總數珊珊 8、Vic 9（或 parts+3）
  function psMakeTiles(item, level) {
    const parts = item.parts;
    const total = level === 'g12' ? 8 : Math.max(9, parts.length + 3);
    const need = Math.max(0, total - parts.length);
    const used = new Set(parts);
    let distractors = [];
    if (level === 'g12') {
      const vowels = shuffle([...'aeiou'].filter(c => !used.has(c)));
      const cons = shuffle([...'bcdfghjklmnpqrstvwyz'].filter(c => !used.has(c)));
      if (vowels.length && need > 0) distractors.push(vowels[0]);
      distractors = distractors.concat(cons).slice(0, need);
    } else {
      const digraphs = shuffle(['sh', 'ch', 'th', 'wh', 'ee', 'ea', 'oo', 'ai', 'ay', 'oa', 'ou', 'ow', 'ar', 'or', 'er', 'ck', 'ng']
        .filter(d => !used.has(d)));
      const letters = shuffle([...'abcdefghijklmnopqrstuvwxyz'].filter(c => !used.has(c)));
      distractors = digraphs.slice(0, Math.min(2, need)).concat(letters).slice(0, need);
    }
    return shuffle([...parts, ...distractors]);
  }

  function startPhonicsSpell() {
    const level = App.state.level;
    const isK = level === 'k';
    const bank = buildPhonicsSpellBank(level);
    const queue = App.smartShuffle('phonicsSpell_' + level, bank, x => x.id);
    const battle = App.createBattle({ capBossHp: 8, isEn: true });
    const monster = battle.monster();
    let idx = 0, correct = 0, mistakes = 0, ended = false, locked = false, nextTimer = null;
    let current = null, cursor = 0, tileBtns = [];
    const history = [];

    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $body = el('div');

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.en}`;
      $score.textContent = `🔤 Spelled ${correct} / ${battle.bossMaxHp()}`;
    }
    function zyText(str) { return document.createTextNode(str); } // v271 英文遊戲不顯示中文/注音
    function roleText() {
      if (isK) return 'You are a spelling hero! Listen and find the first letter.';
      if (level === 'g12') return 'You are a spelling hero! Listen and tap the letters in order.';
      return 'You are a spelling hero! Listen and tap the letters and letter teams in order.';
    }
    function speakWord() {
      App.speakEn(current.w, App.getSpeechRate ? App.getSpeechRate('phonics', 0.6) : 0.6);
    }
    function remainingParts() {
      return isK ? [current.w[0]] : current.parts.slice(cursor);
    }
    // 放大鏡道具：劃掉 1 個純干擾鍵（不劃之後還需要的字母）；沒有干擾鍵時閃爍下一塊
    if (battle.setOptionHintFn) {
      battle.setOptionHintFn(() => {
        if (ended || locked || !current) return false;
        const remain = remainingParts();
        const cands = tileBtns.filter(b => !b.disabled && !remain.includes(b.dataset.text));
        if (cands.length) {
          const pick = cands[rand(0, cands.length - 1)];
          pick.disabled = true;
          pick.style.opacity = '0.28';
          pick.style.textDecoration = 'line-through';
          return true;
        }
        const btn = tileBtns.find(b => !b.disabled && b.dataset.text === remain[0]);
        if (btn) {
          btn.classList.add('is-hint');
          setTimeout(() => btn.classList.remove('is-hint'), 2600);
          return true;
        }
        return false;
      });
    }

    function show() {
      clearTimeout(nextTimer);
      if (battle.isHeroDead() || battle.isBossDead()) return finish();
      locked = false;
      cursor = 0;
      tileBtns = [];
      updateHud();
      $body.innerHTML = '';
      current = queue[idx % queue.length];
      let hist = history.find(h => h.id === current.id);
      if (!hist) {
        hist = {
          id: current.id,
          q: isK ? `First letter: ${current.emoji}` : `Spell the word: ${current.emoji}`,
          ans: isK ? `${current.w} — first letter ${current.w[0].toUpperCase()}`
                   : `${current.parts.join(' + ')} = ${current.w}`,
          tip: `Say it slowly: ${current.parts.join(' - ')}.`,
          wrong: false
        };
        history.push(hist);
      }
      const $fb = el('div');
      const $pic = el('div', { class: 'ps-pic' },
        isK ? psWordPic(current, 96) : svg3dNode('phonics-headphones', 96, '🎧'));
      const $slots = el('div', { class: 'phonics-slots ps-slots' });
      function renderSlots() {
        $slots.innerHTML = '';
        if (isK) return;
        current.parts.forEach((part, i) => {
          $slots.appendChild(el('div', {
            class: 'phonics-slot' + (i < cursor ? ' done' : (i === cursor ? ' active' : ''))
          }, i < cursor ? part : '___'));
          if (i < current.parts.length - 1) $slots.appendChild(el('span', { class: 'phonics-plus' }, '+'));
        });
      }
      renderSlots();

      const $card = el('div', { class: 'question-card ps-card' },
        el('div', {
          class: 'ps-role',
          style: 'display:flex;align-items:center;justify-content:center;gap:10px'
        }, svg3dNode('phonics-mascot', 48, '🔤'), el('span', null, zyText(roleText()))),
        $pic,
        el('div', { class: 'prompt ps-prompt' },
          zyText(isK ? 'Which letter makes the first sound?'
                     : (level === 'g12' ? 'Listen and tap the letters in order!' : 'Listen and tap the letters and letter teams in order!'))),
        $slots,
        el('button', {
          class: 'pill-btn on ps-listen', 'aria-label': 'Listen to the word',
          style: 'display:inline-flex;align-items:center;justify-content:center;gap:8px',
          onclick: () => speakWord()
        }, svg3dNode('phonics-speaker', 30, '🔊'), zyText('Listen'))
      );

      function goNext() {
        clearTimeout(nextTimer);
        if (battle.isHeroDead() || battle.isBossDead()) return finish();
        idx++;
        show();
      }
      function onComplete() {
        locked = true;
        correct++;
        battle.hitBoss();
        App.confetti(26);
        updateHud();
        $pic.innerHTML = '';
        $pic.appendChild(psWordPic(current, 96));
        $pic.classList.add('revealed');
        renderSlots();
        App.speakEn(current.w);
        const wordNode = isK
          ? el('span', { class: 'ps-word' },
              el('span', { class: 'ps-first' }, current.w[0]), current.w.slice(1))
          : el('span', { class: 'ps-word' }, current.parts.join(' + ') + ' = ' + current.w);
        $fb.innerHTML = '';
        $fb.appendChild(el('div', { class: 'feedback good' },
          el('div', null, zyText('🎉 Correct!'), ' ', wordNode),
          el('span', { class: 'meaning' },
            zyText(isK ? `The first sound is ${current.w[0].toUpperCase()}.`
                       : `You spelled "${current.w}"!`)),
          el('div', { style: 'margin-top:10px' },
            el('button', { class: 'pill-btn on ps-next', onclick: goNext },
              (battle.isHeroDead() || battle.isBossDead()) ? 'See Results ▶' : 'Next ▶'))
        ));
        nextTimer = setTimeout(goNext, isK ? 2400 : 2600);
      }
      let cooling = false;
      function onWrong(btn, laterPart) {
        mistakes++;
        hist.wrong = true;
        btn.classList.remove('wrong-pop');
        void btn.offsetWidth;
        btn.classList.add('wrong-pop');
        // 全鍵冷卻 700ms 防連點連扣血
        cooling = true;
        setTimeout(() => { cooling = false; }, 700);
        // 純干擾鍵劃掉避免重複誤點；之後還需要的字母先 disable 冷卻、之後恢復可再點
        if (!laterPart) {
          btn.disabled = true;
          btn.style.opacity = '0.35';
          btn.style.textDecoration = 'line-through';
        } else {
          btn.disabled = true;
          btn.style.opacity = '0.45';
          setTimeout(() => {
            if (!locked && !ended) { btn.disabled = false; btn.style.opacity = ''; }
          }, 700);
        }
        battle.hitHero();
        updateHud();
        speakWord();
        $fb.innerHTML = '';
        $fb.appendChild(el('div', { class: 'feedback bad' },
          zyText(laterPart ? '😅 That sound comes later! Listen again and think of the next sound.'
                           : (isK ? `😅 Listen again. Think of the first sound! ${monster.en} bites you!`
                                  : `😅 Listen again. Think of the next sound! ${monster.en} bites you (-${battle.bossAtk()} ❤️)`))));
        if (battle.isHeroDead()) {
          locked = true;
          nextTimer = setTimeout(finish, 1200);
        }
      }

      let $keys;
      if (isK) {
        $keys = el('div', { class: 'options cols-3 ps-opts' });
        psFirstLetterOptions(current).forEach(letter => {
          const btn = el('button', {
            class: 'opt en-letter ps-letter',
            'data-lens-wrong': letter !== current.w[0] ? '1' : '0',
            'data-text': letter
          }, letter.toUpperCase());
          btn.addEventListener('click', () => {
            if (locked || ended || cooling || btn.disabled) return;
            if (letter === current.w[0]) {
              btn.classList.add('correct');
              [...$keys.children].forEach(b => (b.disabled = true));
              onComplete();
            } else {
              onWrong(btn, false);
            }
          });
          tileBtns.push(btn);
          $keys.appendChild(btn);
        });
      } else {
        const tiles = psMakeTiles(current, level);
        $keys = el('div', {
          class: 'phonics-grid ps-grid' + (tiles.length > 8 ? ' cols3' : ''),
          style: `grid-template-columns:repeat(${tiles.length > 8 ? 3 : 4},minmax(0,1fr));width:100%;box-sizing:border-box`
        });
        const TILE_COLORS = ['#b45309', '#0f766e', '#c2410c', '#7e22ce', '#15803d', '#be123c', '#0369a1', '#a16207', '#166534']; // v233 深飽和色塊配白字高反差
        tiles.forEach((text, i) => {
          const btn = el('button', {
            class: 'phonics-tile ps-tile',
            style: `background:${TILE_COLORS[i % TILE_COLORS.length]};min-width:0;box-sizing:border-box;padding:8px 2px;white-space:nowrap;overflow:hidden`,
            'data-lens-wrong': current.parts.includes(text) ? '0' : '1',
            'data-text': text
          }, text);
          btn.addEventListener('click', () => {
            if (locked || ended || cooling || btn.disabled) return;
            if (text === current.parts[cursor]) {
              btn.disabled = true;
              btn.classList.add('used');
              App.sfx('good');
              cursor++;
              renderSlots();
              if (cursor >= current.parts.length) {
                [...$keys.children].forEach(b => (b.disabled = true));
                onComplete();
              }
            } else {
              onWrong(btn, remainingParts().includes(text));
            }
          });
          tileBtns.push(btn);
          $keys.appendChild(btn);
        });
      }

      $body.append($card, $keys, $fb);
      speakWord();
    }

    function finish() {
      ended = true;
      const lost = battle.isHeroDead();
      const { extra, modal } = App.buildQuizReview(history, '🔤 Phonics Spell Review');
      App.showResult({
        emoji: lost ? '💀' : '🏆',
        title: lost ? `LV.${monster.tier} ${monster.en} beat you!`
                    : `Spelling Master! You beat LV.${monster.tier} ${monster.en}!`,
        score: `Spelled ${correct} / ${battle.bossMaxHp()} (${mistakes} mistakes, ${battle.heroHp()} ❤️ left)`,
        won: !lost, tier: monster.tier, monsterName: monster.en, perfect: battle.isPerfect(),
        retry: startPhonicsSpell, extra, modal
      });
    }

    updateHud();
    App.setScreen([el('div', { class: 'hud' }, $progress, $score), battle.el, $body],
      { title: `${App.levelTitle()} | 🔤 Phonics Spell` });
    App.onCleanup(() => clearTimeout(nextTimer));
    show();
  }

  /* ==================== 🗣️ 英文情境對話（enRoleplay，角色扮演選句） ====================
     與既有 enDialogue（單句 Q&A 文法陷阱）區分：玩家身在一個生活情境裡，
     對方一句一句跟你說話，你選「你要說的那句話」，把整段對話講完。
     Ollie：極簡打招呼／請求，聽音選句配圖（選項有圖＋🔊 先聽再選），中文全注音。
     珊珊：一輪情境 2～3 句簡單回應（3 選 1）。Vic：完整對話 4～6 輪（4 選 1）＋解析。
     每個情境都有「你的任務」，讓正解唯一（不會出現兩句都說得通）；
     題目與答錯提示都不先講出答案，答對才揭曉解析。答錯扣血、該選項劃掉，可重選到對為止，
     對話流程因此永遠連貫。怪獸血量＝本局對話總輪數，講完整段情境才通關。 */
  // Ollie：[情境圖, 情境說明(注音), 對方名字, 對方圖, 對方說, 你要說, 答案圖, [[干擾句, 圖]...], 中文意思]
  const RP_K_RAW = [
    ['👋', '朋友跟你揮手。', 'Mia', '👧', 'Hello!', 'Hello!', '😊', [['Bye!', '🚶'], ['Thank you!', '🙏']], '你好'],
    ['🎁', '朋友送你禮物。', 'Tom', '👦', 'This is for you.', 'Thank you!', '🙏', [['Hello!', '👋'], ['Good night!', '🌙']], '謝謝你'],
    ['🏫', '早上到學校。', 'Teacher', '👩‍🏫', 'Good morning!', 'Good morning!', '☀️', [['Good night!', '🌙'], ['Bye!', '🚶']], '早安'],
    ['🛏️', '要睡覺了。', 'Mom', '👩', 'Good night!', 'Good night!', '🌙', [['Good morning!', '☀️'], ['Hello!', '👋']], '晚安'],
    ['🚪', '要回家了。', 'Mia', '👧', 'Bye!', 'Bye!', '👋', [['Hello!', '😊'], ['Thank you!', '🙏']], '再見'],
    ['🧸', '你幫了朋友。', 'Tom', '👦', 'Thank you!', "You're welcome!", '😊', [['Bye!', '🚶'], ['Good night!', '🌙']], '不客氣'],
    ['😢', '你不小心撞到朋友。', 'Mia', '👧', 'Ouch!', 'Sorry!', '😢', [['Thank you!', '🙏'], ['Hello!', '👋']], '對不起'],
    ['🍎', '你想吃蘋果。', 'Mom', '👩', 'Do you want an apple?', 'Yes, please.', '🍎', [['No, thank you.', '🙅'], ['Bye!', '🚶']], '好的，請給我'],
    ['🥛', '你不想喝牛奶。', 'Mom', '👩', 'Do you want milk?', 'No, thank you.', '🙅', [['Yes, please.', '🥛'], ['Hello!', '👋']], '不用了，謝謝'],
    ['💧', '你很渴，想喝水。', 'Mom', '👩', 'What do you want?', 'Water, please.', '💧', [['Bye!', '🚶'], ['Good night!', '🌙']], '請給我水'],
    ['🍪', '你想吃餅乾。', 'Dad', '👨', 'What do you want?', 'A cookie, please.', '🍪', [['Thank you!', '🙏'], ['Hello!', '👋']], '請給我餅乾'],
    ['🧸', '你想玩玩具熊。', 'Teacher', '👩‍🏫', 'What do you want?', 'A teddy bear, please.', '🧸', [['Good morning!', '☀️'], ['Sorry!', '😢']], '請給我玩具熊'],
    ['😊', '朋友問你好不好。', 'Mia', '👧', 'How are you?', "I'm fine.", '😊', [['Bye!', '🚶'], ['Thank you!', '🙏']], '我很好'],
    ['🎂', '今天是朋友的生日。', 'Tom', '👦', 'Hello!', 'Happy birthday!', '🎂', [['Good night!', '🌙'], ['Sorry!', '😢']], '生日快樂'],
    ['🤧', '朋友打噴嚏了。', 'Mia', '👧', 'Achoo!', 'Bless you!', '🤧', [['Thank you!', '🙏'], ['Bye!', '🚶']], '祝你健康'],
    ['🚶', '老師說要排隊。', 'Teacher', '👩‍🏫', 'Line up, please.', 'OK!', '👍', [['No!', '🙅'], ['Bye!', '👋']], '好的'],
    ['📖', '你想看書。', 'Mom', '👩', 'What do you want?', 'A book, please.', '📖', [['Good night!', '🌙'], ['Hello!', '👋']], '請給我書'],
    ['🍌', '你想吃香蕉。', 'Dad', '👨', 'Do you want a banana?', 'Yes, please.', '🍌', [['No, thank you.', '🙅'], ['Sorry!', '😢']], '好的，請給我'],
    ['🥦', '你不想吃花椰菜。', 'Mom', '👩', 'Do you want broccoli?', 'No, thank you.', '🙅', [['Yes, please.', '🥦'], ['Happy birthday!', '🎂']], '不用了，謝謝'],
    ['🆘', '你需要幫忙。', 'Teacher', '👩‍🏫', 'Can I help you?', 'Help me, please.', '🆘', [['Bye!', '🚶'], ['Good morning!', '☀️']], '請幫幫我'],
    ['🚻', '你想去廁所。', 'Teacher', '👩‍🏫', 'Yes?', 'Toilet, please.', '🚻', [['Thank you!', '🙏'], ['Hello!', '👋']], '我想去廁所'],
    ['✋', '你想舉手回答。', 'Teacher', '👩‍🏫', 'Who knows?', 'Me, please!', '✋', [['Bye!', '🚶'], ['Sorry!', '😢']], '選我，選我'],
    ['🎨', '你畫完圖給媽媽看。', 'Mom', '👩', 'Wow, beautiful!', 'Thank you!', '🙏', [['Good night!', '🌙'], ['Sorry!', '😢']], '謝謝你'],
    ['🛝', '朋友邀你玩溜滑梯，你想玩。', 'Tom', '👦', "Let's play!", "OK! Let's go!", '🛝', [['Good night!', '🌙'], ['No, thank you.', '🙅']], '好，我們走吧'],
    ['🍦', '你想吃冰淇淋。', 'Dad', '👨', 'What do you want?', 'Ice cream, please.', '🍦', [['Bye!', '🚶'], ['Sorry!', '😢']], '請給我冰淇淋'],
    ['🐶', '你看到小狗，想摸牠。', 'Sam', '👦', 'Hello! This is my dog.', 'Can I touch it?', '🐶', [['Good night!', '🌙'], ['Thank you!', '🙏']], '我可以摸牠嗎'],
    ['🙋', '新朋友問你的名字。', 'Mia', '👧', "What's your name?", 'My name is Ollie.', '🙋', [["I'm fine.", '😊'], ['Bye!', '🚶']], '我叫 Ollie'],
    ['🔴', '老師指著紅色的球。', 'Teacher', '👩‍🏫', 'What color is it?', 'Red!', '🔴', [['Blue!', '🔵'], ['Green!', '🟢']], '紅色'],
    ['🍎', '你看到兩顆蘋果。', 'Teacher', '👩‍🏫', 'How many apples?', 'Two!', '2️⃣', [['One!', '1️⃣'], ['Three!', '3️⃣']], '兩顆'],
    ['🐶', '老師問小狗怎麼叫。', 'Teacher', '👩‍🏫', 'What does a dog say?', 'Woof woof!', '🐶', [['Meow!', '🐱'], ['Moo!', '🐄']], '汪汪'],
    ['👃', '老師指著你的鼻子。', 'Teacher', '👩‍🏫', "What's this?", "It's a nose!", '👃', [["It's an ear!", '👂'], ["It's a mouth!", '👄']], '這是鼻子'],
    ['🐰', '你看到一隻兔子。', 'Teacher', '👩‍🏫', "What's this?", "It's a rabbit!", '🐰', [["It's a dog!", '🐶'], ["It's a cat!", '🐱']], '這是兔子'],
    ['☀️', '今天是晴天。', 'Mom', '👩', "How's the weather?", "It's sunny!", '☀️', [["It's rainy!", '🌧️'], ["It's snowy!", '❄️']], '今天是晴天'],
    ['🍽️', '你肚子餓了。', 'Mom', '👩', 'Are you hungry?', 'Yes, I am.', '😋', [['No, thank you.', '🙅'], ['Good night!', '🌙']], '是的，我餓了'],
    ['🥱', '你很想睡覺。', 'Dad', '👨', "What's wrong?", "I'm sleepy.", '🥱', [["I'm happy!", '😄'], ['Thank you!', '🙏']], '我想睡覺'],
    ['😄', '你今天很開心。', 'Mia', '👧', 'How are you?', "I'm happy!", '😄', [["I'm sad.", '😢'], ['Bye!', '🚶']], '我很開心'],
    ['🚶', '前面有人擋住路，你想走過去。', 'Man', '👨', 'Hello!', 'Excuse me!', '🙏', [['Thank you!', '😊'], ['Good night!', '🌙']], '借過一下'],
    ['🤔', '你聽不懂老師說的話。', 'Teacher', '👩‍🏫', 'Open your book to page ten.', "Sorry, I don't understand.", '🤔', [['Thank you!', '🙏'], ['Bye!', '🚶']], '對不起，我聽不懂'],
    ['🔁', '故事講完了，你想再聽一次。', 'Mom', '👩', 'The end.', 'Again, please!', '🔁', [['Good night!', '🌙'], ['Bye!', '🚶']], '請再講一次'],
    ['🍚', '你吃飽了，不想再吃了。', 'Mom', '👩', 'Do you want more?', "No, thank you. I'm full.", '😋', [['Yes, please.', '🍚'], ['Hello!', '👋']], '不用了，我吃飽了'],
    ['🌤️', '下午在學校遇到老師。', 'Teacher', '👩‍🏫', 'Good afternoon!', 'Good afternoon!', '🌤️', [['Good morning!', '☀️'], ['Good night!', '🌙']], '午安'],
    ['🌇', '放學了，你跟朋友約明天見。', 'Mia', '👧', 'Bye!', 'See you tomorrow!', '👋', [['Hello!', '😊'], ['Good night!', '🌙']], '明天見'],
    ['🏠', '朋友來你家玩。', 'Tom', '👦', 'Hello!', 'Welcome!', '🏠', [['Bye!', '🚶'], ['Sorry!', '😢']], '歡迎你'],
    ['🚪', '朋友站在門口，你請他進來。', 'Mia', '👧', 'Hello!', 'Come in, please.', '🚪', [['Bye!', '🚶'], ['Good night!', '🌙']], '請進來'],
    ['☔', '外面下雨了，你想拿雨傘。', 'Mom', '👩', "It's raining.", 'Umbrella, please.', '☂️', [['Bye!', '🚶'], ['Sorry!', '😢']], '請給我雨傘']
  ];
  // 珊珊／Vic：[情境圖, 情境名, 英文名, 你的任務, 對方名字, 對方圖, 輪次]
  // 輪次：[對方說, 你要說, [干擾句...], 解析]
  const RP_G12_RAW = [
    ['🍔', '餐廳點餐', 'At a Restaurant', '你想吃漢堡，還想喝果汁。', 'Waiter', '🧑‍🍳', [
      ['Hello! What do you want?', 'I want a hamburger, please.', ['I want a book, please.', 'Good night!'], '「I want ..., please.」是禮貌地說「我想要…」，點餐很好用。'],
      ['What do you want to drink?', 'Juice, please.', ['A hamburger, please.', "I'm fine, thank you."], 'drink 是「喝」，問喝的就回答果汁 Juice。'],
      ['Here you are.', 'Thank you!', ['Sorry!', 'Good night!'], 'Here you are. 是「給你」，拿到東西要說 Thank you!']
    ]],
    ['🧸', '買玩具', 'At a Toy Shop', '你想買一隻紅色的玩具熊。', 'Clerk', '🧑', [
      ['Can I help you?', 'I want a teddy bear, please.', ['I want a hamburger, please.', "I'm fine, thank you."], 'Can I help you? 是店員問「需要幫忙嗎？」，說出你想要的東西。'],
      ['What color do you want?', 'Red, please.', ['Juice, please.', 'Good morning!'], 'color 是「顏色」，你要的是紅色 Red。'],
      ['Here you are.', 'Thank you very much!', ["I'm sorry.", 'Good night!'], 'Thank you very much! 是「非常謝謝你」，比 Thank you 更有禮貌。']
    ]],
    ['🗺️', '問路去公園', 'Asking the Way', '你想去公園，不知道怎麼走。', 'Woman', '👩', [
      ['Hello! Can I help you?', 'Where is the park?', ['What time is it?', 'I like parks.'], '問地點用 Where is ...?「…在哪裡？」'],
      ['Go straight and turn left.', 'Thank you!', ["You're welcome.", "I'm hungry."], '別人幫你指路，要說 Thank you!；You’re welcome 是回答別人的謝謝。']
    ]],
    ['🩺', '看醫生', 'At the Doctor', '你肚子痛，來看醫生。', 'Doctor', '👨‍⚕️', [
      ["What's wrong?", 'My stomach hurts.', ['I want juice.', "I'm happy."], 'What’s wrong? 是「怎麼了？」；stomach 是肚子，hurts 是「痛」。'],
      ['Open your mouth, please.', 'OK.', ['No, thank you.', 'Good night!'], '醫生請你張開嘴巴檢查，回答 OK.「好」。'],
      ['Take this medicine.', 'Thank you, Doctor.', ['Happy birthday!', 'Where is the park?'], 'medicine 是「藥」，拿了藥要謝謝醫生。']
    ]],
    ['🏫', '跟老師借鉛筆', 'At School', '你沒有鉛筆，想跟老師借。', 'Teacher', '👩‍🏫', [
      ["What's wrong?", "I don't have a pencil.", ['I like pencils.', "It's sunny."], 'I don’t have ... 是「我沒有…」，說出你缺的東西。'],
      ['Here is a pencil.', 'Thank you, Teacher.', ['Sorry, Teacher.', 'Good night, Teacher.'], '老師借你鉛筆，要說 Thank you, Teacher.']
    ]],
    ['👋', '認識新朋友', 'A New Friend', '你想認識 Mia，還想跟她一起玩。', 'Mia', '👧', [
      ["Hello! I'm Mia.", 'Hello! Nice to meet you.', ['Good night!', 'Thank you very much!'], 'Nice to meet you. 是「很高興認識你」，第一次見面這樣說。'],
      ['How are you?', "I'm fine, thank you.", ['I want juice.', "I'm seven."], 'How are you? 問你好不好，回答 I’m fine, thank you.'],
      ["Let's play together!", "OK! Let's go!", ['Good morning!', "I'm sorry."], 'Let’s play together! 是「一起玩吧！」，想玩就說 OK! Let’s go!']
    ]],
    ['🍦', '買冰淇淋', 'Ice Cream Shop', '你想吃草莓口味的冰淇淋。', 'Clerk', '🧑', [
      ['What flavor do you want?', 'Strawberry, please.', ['A book, please.', 'Good night!'], 'flavor 是「口味」，草莓是 strawberry。'],
      ['Here you are. Enjoy!', 'Thank you!', ["I'm sorry.", 'Where is it?'], 'Enjoy! 是「好好享用」，拿到冰淇淋說 Thank you!']
    ]],
    ['📚', '圖書館找書', 'At the Library', '你想找一本關於動物的書。', 'Librarian', '👩', [
      ['Can I help you?', 'I want a book about animals.', ['I want a hamburger.', "I'm fine, thank you."], 'about 是「關於」，a book about animals 就是「一本關於動物的書」。'],
      ["It's over there.", 'Thank you!', ["You're welcome.", 'Good night!'], 'over there 是「在那邊」，別人告訴你位置，要說謝謝。']
    ]],
    ['🚌', '搭公車去動物園', 'On the Bus', '你想去動物園，問司機這班車有沒有到。', 'Driver', '🧑‍✈️', [
      ['Hello!', 'Does this bus go to the zoo?', ['I want a zoo.', 'How old are you?'], 'Does this bus go to ...? 是問「這班車有到…嗎？」'],
      ['Yes, it does.', 'Thank you!', ["I'm sorry.", 'Good night!'], '司機說有到，回答 Thank you!']
    ]],
    ['🎂', '生日派對', 'Birthday Party', '今天是 Tom 的生日，你送他一台玩具車。', 'Tom', '👦', [
      ['Hello! Welcome!', 'Happy birthday, Tom!', ['Good night, Tom!', "I'm sorry, Tom."], '生日快樂是 Happy birthday!'],
      ['Thank you! Is this for me?', "Yes, it's for you.", ['No, it\'s juice.', 'I want juice.'], 'Is this for me? 是「這是給我的嗎？」，回答 Yes, it’s for you.'],
      ['Wow, a toy car! I love it!', "I'm happy you like it.", ['My stomach hurts.', 'Where is the park?'], 'I’m happy you like it. 是「你喜歡我很開心」。']
    ]],
    ['🌧️', '問天氣', 'How Is the Weather?', '你想知道今天的天氣，下雨就要帶傘。', 'Ben', '👦', [
      ['Hello!', "How's the weather today?", ['I want weather.', 'Happy birthday!'], 'How’s the weather today? 是問「今天天氣如何？」'],
      ["It's rainy.", 'I need an umbrella.', ['I need ice cream.', "I'm fine, thank you."], 'rainy 是「下雨的」，下雨天需要 umbrella「雨傘」。']
    ]],
    ['🐶', '摸小狗', 'A Cute Dog', '你想摸小狗，先問主人可不可以。', 'Sam', '👦', [
      ['Hello! This is my dog.', 'Can I touch your dog?', ['I want your dog.', 'Where is your dog?'], 'Can I touch ...? 是禮貌地問「我可以摸…嗎？」'],
      ['Yes, you can.', 'Thank you!', ["I'm sorry.", 'Good night!'], '主人答應了，要說 Thank you!']
    ]],
    ['🍞', '買麵包', 'At the Bakery', '你想買兩個小圓麵包。', 'Clerk', '🧑', [
      ['Can I help you?', 'Two buns, please.', ['One bun, please.', 'Juice, please.'], 'bun 是小圓麵包，你要兩個，所以是 Two buns。'],
      ['Here you are.', 'Thank you!', ["You're welcome.", 'Happy birthday!'], '拿到麵包說 Thank you!；You’re welcome 是別人謝你時才說。']
    ]],
    ['🤧', '身體不舒服', 'Not Feeling Well', '你頭痛，想坐下來休息。', 'Teacher', '👩‍🏫', [
      ['Are you OK?', 'No, my head hurts.', ["Yes, I'm happy.", 'I want a pencil.'], 'head 是頭，My head hurts. 是「我頭痛」。'],
      ['Sit down and rest.', 'OK. Thank you, Teacher.', ["Let's play!", 'Good morning, Teacher.'], 'rest 是「休息」，老師讓你休息，要謝謝老師。']
    ]],
    ['🛝', '公園玩耍', 'At the Park', '你想玩溜滑梯，邀朋友一起。', 'Lily', '👧', [
      ['What do you want to play?', "Let's play on the slide!", ['I want juice.', "I'm sleepy."], 'slide 是溜滑梯，Let’s play on the slide! 是「我們去玩溜滑梯吧！」'],
      ["OK! Let's go!", 'Yay!', ["I'm sorry.", 'Good night!'], '朋友答應了，開心地說 Yay!「耶！」']
    ]],
    ['🏠', '放學回家', 'Coming Home', '你放學回家，跟媽媽打招呼，你肚子餓了。', 'Mom', '👩', [
      ["Hello! You're home!", "Hi, Mom! I'm home.", ['Good night, Mom!', 'Bye, Mom!'], 'I’m home. 是「我回來了」。'],
      ['How was school?', 'It was fun!', ['I want a hamburger.', "It's rainy."], 'How was school? 問學校怎麼樣，回答 It was fun!「很好玩！」'],
      ['Are you hungry?', 'Yes, I am.', ["No, I'm happy.", 'Yes, I can.'], 'Are you ...? 開頭的問句，肯定回答用 Yes, I am.']
    ]],
    ['👟', '買鞋子', 'Shoe Shop', '你想買一雙藍色的鞋子。', 'Clerk', '🧑', [
      ['Can I help you?', 'I want shoes, please.', ['I want juice, please.', "I'm fine, thank you."], 'shoes 是鞋子，說出你想買的東西。'],
      ['What color do you want?', 'Blue, please.', ['Strawberry, please.', 'Good night!'], '問顏色 color，你要的是藍色 Blue。'],
      ['Try these on.', 'OK. Thank you!', ["I'm sorry.", 'Where is the park?'], 'Try these on. 是「試穿看看」，回答 OK. Thank you!']
    ]],
    ['📞', '打電話給奶奶', 'Calling Grandma', '你打電話給奶奶，想跟她說你想她。', 'Grandma', '👵', [
      ['Hello?', "Hi, Grandma! It's me.", ['Bye, Grandma!', 'I want juice.'], '打電話先打招呼：Hi, Grandma! It’s me.「奶奶，是我」。'],
      ['How are you?', "I'm fine. I miss you!", ['My head hurts.', "It's sunny."], 'I miss you! 是「我想你」。']
    ]],
    ['🍎', '水果攤買蘋果', 'At a Fruit Stand', '你想買三顆紅蘋果。', 'Clerk', '🧑', [
      ['Can I help you?', 'I want apples, please.', ['I want shoes, please.', "I'm fine, thank you."], '說出你想買的東西：apples「蘋果」。'],
      ['How many apples do you want?', 'Three red ones, please.', ['Juice, please.', "I'm fine, thank you."], 'How many ...? 是問「多少個？」；red ones 是「紅色的（蘋果）」。'],
      ['Here you are.', 'Thank you!', ["I'm sorry.", 'Good night!'], '拿到蘋果說 Thank you!']
    ]],
    ['🐼', '動物園看貓熊', 'At the Zoo', '你想看貓熊，覺得牠很可愛，還想拍照。', 'Mom', '👩', [
      ['What animals do you want to see?', 'I want to see pandas.', ['I want juice.', "I'm a panda."], 'pandas 是「貓熊」；I want to see ... 是「我想看…」。'],
      ['Look! The panda is sleeping.', "It's so cute!", ["It's rainy.", 'I want a book.'], 'cute 是「可愛的」；It’s so cute! 是「牠好可愛！」'],
      ["Let's take a picture!", 'OK! Smile!', ['Good night!', "I'm sorry."], 'take a picture 是「拍照」；Smile! 是「微笑！」']
    ]],
    ['🏊', '學游泳', 'Swimming Lesson', '你會游泳，想下水玩；水有點冷但沒關係，你也不累，想多游一會兒。', 'Coach', '🧑‍🏫', [
      ['Can you swim?', 'Yes, I can.', ["No, I can't.", 'I want juice.'], 'Can you ...? 問「你會…嗎？」，會就回答 Yes, I can.'],
      ['The water is a little cold.', "It's OK. Let's swim!", ['Good night!', "I'm hungry."], 'a little 是「一點點」；It’s OK. 是「沒關係」。'],
      ['Are you tired?', "No, I'm not. I want to swim more.", ['Yes, I am.', 'Thank you.'], 'tired 是「累的」；more 是「再多一點」。']
    ]],
    ['🎨', '美術課畫貓', 'Art Class', '你正在畫一隻橘色的貓，畫完給老師看。', 'Teacher', '👩‍🏫', [
      ['What are you drawing?', "I'm drawing a cat.", ['I like cats.', "It's sunny."], 'What are you drawing? 是「你在畫什麼？」；I’m drawing ... 是「我正在畫…」。'],
      ['What color is your cat?', "It's orange.", ["It's juice.", "I'm fine, thank you."], 'orange 是「橘色」。'],
      ["Wow, it's beautiful!", 'Thank you, Teacher!', ["I'm sorry, Teacher.", 'Good night, Teacher.'], 'beautiful 是「漂亮的」，老師稱讚你，要說謝謝。']
    ]],
    ['🚂', '搭火車去奶奶家', 'Taking a Train', '你和爸爸搭火車去奶奶家，火車來了，你要上車坐好。', 'Dad', '👨', [
      ['Where are we going today?', "We're going to Grandma's house!", ['I want a train.', "I'm fine, thank you."], 'We’re going to ... 是「我們要去…」；Grandma’s house 是「奶奶家」。'],
      ['The train is coming.', "Let's get on!", ["Let's sleep!", 'Good night!'], 'get on 是「上車」。'],
      ['Sit here, please.', 'Thank you!', ["I'm sorry.", 'Bye!'], 'Sit here. 是「坐這裡」，回答 Thank you!']
    ]],
    ['🍳', '幫忙做早餐', 'Helping Make Breakfast', '你想幫媽媽做早餐，先洗手，再吃煎蛋。', 'Mom', '👩', [
      ['Can you help me make breakfast?', 'Yes, I can. What can I do?', ['No, thank you.', 'Good night!'], 'What can I do? 是「我可以做什麼？」'],
      ['Wash your hands first.', 'OK!', ["Let's eat now!", "I'm sleepy."], 'first 是「先」；做菜前要先洗手。'],
      ['The eggs are ready.', 'Yummy! Thank you, Mom!', ["I'm sorry, Mom.", 'Where is the park?'], 'ready 是「準備好了」；Yummy! 是「好好吃！」']
    ]],
    ['🐟', '餵金魚', 'Feeding the Fish', '魚缸裡有五條魚，牠們餓了，你要餵牠們。', 'Lily', '👧', [
      ['The fish are hungry.', "Let's feed them!", ["Let's eat them!", 'Good night!'], 'feed 是「餵」；them 是「牠們」。'],
      ['How many fish are there?', 'There are five.', ["It's five o'clock.", "I'm five."], 'How many ... are there? 問「有多少？」；There are five. 是「有五條」。'],
      ['Good job!', 'Thank you!', ["I'm sorry.", 'Where is the zoo?'], 'Good job! 是「做得好！」，回答 Thank you!']
    ]],
    ['⚽', '約踢足球', 'Playing Soccer', '你想放學後跟 Ben 踢足球，你有球。', 'Ben', '👦', [
      ['Do you want to play soccer with me?', "Yes, let's play!", ['No, thank you.', "I'm hungry."], 'Do you want to ...? 是問「你想…嗎？」'],
      ['When do you want to play?', 'After school.', ['At the park.', "It's sunny."], 'When 是「什麼時候」；after school 是「放學後」。At the park 回答的是地點。'],
      ['I have a ball.', 'Great! See you after school!', ['Good night!', "I'm sorry."], 'See you after school! 是「放學後見！」']
    ]],
    ['🥛', '超市買牛奶', 'At the Supermarket', '你要幫媽媽買一瓶牛奶，還要問價錢。', 'Clerk', '🧑', [
      ['Can I help you?', 'I want a bottle of milk, please.', ['I want a book, please.', "I'm fine, thank you."], 'a bottle of milk 是「一瓶牛奶」。'],
      ['Here you are.', 'Thank you! How much is it?', ['Where is it?', "I'm hungry."], 'How much is it? 是問「多少錢？」'],
      ["It's fifty dollars.", 'Here you are.', ['Thank you very much!', "I'm sorry."], 'fifty dollars 是「五十元」；付錢時說 Here you are.「給你」。']
    ]],
    ['🌙', '睡前故事', 'Bedtime Story', '你想聽爸爸講一個關於熊的故事，聽完說晚安。', 'Dad', '👨', [
      ['Do you want a bedtime story?', 'Yes, please!', ['No, thank you.', 'Bye!'], 'bedtime story 是「睡前故事」。'],
      ['What story do you want?', 'A story about a bear, please.', ['A hamburger, please.', 'Good morning!'], 'about 是「關於」；bear 是「熊」。'],
      ['The end. Good night!', 'Good night, Dad! Thank you!', ['Good morning, Dad!', "Let's play!"], 'The end. 是「故事結束」；睡覺前說 Good night!']
    ]]
  ];
  const RP_G3_RAW = [
    ['🍽️', '餐廳點餐', 'At a Restaurant', '你和家人共四個人，想坐靠窗的位子，點義大利麵和沙拉，不要辣。', 'Waiter', '🧑‍🍳', [
      ['Good evening! Do you have a reservation?', "No, we don't. A table for four, please.", ["Yes, I am hungry.", 'I want a window, please.', 'Good morning, table please.'], 'reservation 是「訂位」；沒有訂位就說 A table for four, please.「四個人的桌子」。'],
      ['Would you like a table by the window?', 'Yes, please. That would be great.', ["No, I don't like windows.", 'I am by the window.', "Thank you, I'm full."], 'by the window 是「靠窗」，That would be great. 是「那太好了」。'],
      ['Are you ready to order?', "Yes. I'd like spaghetti and a salad, please.", ['I ordered yesterday.', 'The salad is ready.', "No, I'm a waiter."], 'I’d like ... 是 I want 的禮貌版，點餐時最常用。'],
      ['Would you like it spicy?', 'No, thank you. Not spicy, please.', ['Yes, very spicy, please.', 'I am spicy.', 'Spaghetti is a drink.'], 'spicy 是「辣的」；不要辣就說 Not spicy, please.'],
      ['Anything to drink?', 'Water for everyone, please.', ['I drink yesterday.', 'Four spaghetti drinks, please.', 'No, we are water.'], 'everyone 是「每個人」，Water for everyone 就是「大家都喝水」。'],
      ['Here is your food. Enjoy your meal!', 'Thank you very much!', ["I'm sorry I'm late.", 'Where is the station?', 'Happy birthday!'], 'Enjoy your meal! 是「用餐愉快」，回答 Thank you very much!']
    ]],
    ['🧥', '買外套', 'Shopping for a Jacket', '你想買一件藍色外套，尺寸是中號，想試穿並問價錢。', 'Clerk', '🧑', [
      ['Can I help you find something?', "Yes, I'm looking for a blue jacket.", ['I lost a jacket yesterday.', 'Blue is my favorite drink.', "No, I'm a jacket."], 'I’m looking for ... 是「我在找…」，買東西時很好用。'],
      ['What size do you wear?', 'Medium, please.', ['Blue, please.', 'I wear it yesterday.', "It's ten dollars."], 'size 是「尺寸」，中號是 medium；這題問尺寸不是顏色。'],
      ['Here you are. Would you like to try it on?', 'Yes, please. Where is the fitting room?', ['I try it on the table.', 'No, I eat it.', 'The fitting room is blue.'], 'try on 是「試穿」，fitting room 是「試衣間」。'],
      ['How does it fit?', 'It fits well. How much is it?', ['It fits yesterday.', 'I am medium dollars.', 'How much are you?'], 'It fits well. 是「很合身」；問價錢用 How much is it?'],
      ["It's thirty dollars.", "Great, I'll take it.", ['I take it yesterday.', 'Thirty is my size.', "No, it's a jacket."], 'I’ll take it. 是「我要買這個」。']
    ]],
    ['🧭', '問路去博物館', 'Directions to the Museum', '你想去博物館，請路人指路，並確認要走多久。', 'Man', '👨', [
      ['You look lost. Can I help you?', 'Yes, please. How can I get to the museum?', ['I get museum yesterday.', 'The museum is lost.', "No, I'm a museum."], 'How can I get to ...? 是問「我要怎麼去…？」'],
      ['Go straight for two blocks, then turn right.', 'Turn right after two blocks. Got it.', ['Turn left now.', 'I go straight yesterday.', 'Two blocks are right.'], 'block 是「街區」，把路線複述一次確認：走兩個街區後右轉。Got it. 是「懂了」。'],
      ["You'll see it on your left.", 'On my left. Thank you!', ['I see it yesterday.', 'Left is my museum.', "No, thank you, I'm full."], 'on your left 是「在你的左邊」。'],
      ['It takes about ten minutes on foot.', "That's not far. Thanks for your help!", ['Ten minutes is far yesterday.', 'I walk on foot by bus.', 'Help is ten dollars.'], 'on foot 是「走路」，Thanks for your help! 是「謝謝你的幫忙」。']
    ]],
    ['🩺', '看醫生', 'At the Doctor', '你咳嗽又發燒，已經兩天了，喉嚨也痛。', 'Doctor', '👨‍⚕️', [
      ['What seems to be the problem?', 'I have a cough and a fever.', ['I cough a fever book.', 'The problem is fine.', 'I want medicine for lunch.'], 'I have a cough and a fever. 是「我咳嗽又發燒」。'],
      ['How long have you felt sick?', 'For two days.', ['I am two days old.', 'I feel sick at my school bag.', 'Since two dollars.'], 'How long ...? 問「多久了」，回答 For two days.「兩天了」。'],
      ['Does your throat hurt?', 'Yes, it hurts when I swallow.', ['No, my throat is happy.', 'Yes, I swallow a doctor.', 'My throat hurts juice.'], 'throat 是喉嚨，swallow 是「吞嚥」：吞東西時會痛。'],
      ['Take this medicine three times a day.', 'Three times a day. OK, thank you.', ['I take it three yesterday.', 'The medicine takes me.', 'A day is three dollars.'], 'three times a day 是「一天三次」，把吃藥方式複述一次。'],
      ['Drink lots of water and rest.', 'I will. Thank you, Doctor.', ['I rest water yesterday.', 'Lots of rest is a fever.', 'Good night, medicine.'], 'I will. 是答應醫生的叮嚀：「我會的」。']
    ]],
    ['🏫', '學校專題', 'School Project', '專題明天要交，但你的電腦昨天壞了，想請老師多給一天。', 'Teacher', '👩‍🏫', [
      ['Is your project ready?', 'Not yet. May I have one more day?', ['The project is ready yesterday tomorrow.', "I am a project.", 'Yes, I have a day.'], 'May I have one more day? 是禮貌地問「可以再給我一天嗎？」'],
      ['Why do you need more time?', 'Because my computer broke yesterday.', ['Because I am a computer.', 'I need time for lunch tomorrow yesterday.', 'More time is broken.'], 'Because ... 是「因為…」；broke 是 break 的過去式「壞了」。'],
      ['OK. Please bring it tomorrow.', "Thank you! I'll finish it tonight.", ['I bring it yesterday.', 'Tonight is tomorrow lunch.', "No, the project is a teacher."], 'I’ll finish it tonight. 是「我今晚會完成」。'],
      ['Do you need any help?', 'No, thank you. I can do it myself.', ['Help needs me.', 'I help yesterday myself book.', 'Yes, I am help.'], 'myself 是「我自己」：我可以自己完成。']
    ]],
    ['👋', '歡迎新同學', 'A New Classmate', 'Emma 是新同學，你帶她認識學校，午餐想跟她一起坐。', 'Emma', '👧', [
      ["Hi, I'm Emma. I'm new here.", "Welcome, Emma! I'm glad to meet you.", ['Good night, new here.', 'I am new yesterday.', "Thank you, I'm a school."], 'I’m glad to meet you. 是「很高興認識你」。'],
      ['Where is the library?', "It's next to the music room. I can show you.", ['The library is yesterday.', 'The music room reads books.', 'Next to is Emma.'], 'next to 是「在…旁邊」；I can show you. 是「我帶你去」。'],
      ['Thank you. When does lunch start?', "At twelve o'clock. We eat in the cafeteria.", ['Lunch starts yesterday.', 'Twelve is a cafeteria book.', 'I eat lunch at Emma.'], 'cafeteria 是「學校餐廳」；When does ... start? 問開始時間。'],
      ['Can I sit with you at lunch?', 'Of course! See you at twelve.', ['Sit is lunch yesterday.', 'No, twelve sits with me.', "Of course, I'm a chair."], 'Of course! 是「當然可以！」']
    ]],
    ['✈️', '在機場', 'At the Airport', '你搭飛機去東京，想找 5 號登機門和登機時間。', 'Staff', '🧑‍✈️', [
      ['May I see your ticket?', 'Here you are. Where is Gate 5?', ['The ticket sees me.', 'Gate 5 is my ticket yesterday.', 'I fly a ticket.'], 'Here you are. 是「給你」；gate 是「登機門」。'],
      ['Gate 5 is over there. Where are you flying to?', "I'm flying to Tokyo.", ['Tokyo flies to me.', 'I fly yesterday gate.', 'The gate is Tokyo.'], 'I’m flying to ... 是「我要飛去…」。'],
      ['Boarding starts at ten thirty.', 'Ten thirty. Thank you!', ['Boarding is ten dollars.', 'I start yesterday.', 'Thirty gates fly.'], 'boarding 是「登機」，複述時間確認：十點半開始登機。'],
      ['Have a nice trip!', 'Thank you! Goodbye!', ['The trip has me.', 'Nice is a gate.', "I'm sorry, I'm Tokyo."], 'Have a nice trip! 是「旅途愉快」，回答謝謝。']
    ]],
    ['🏨', '住飯店', 'At a Hotel', '你想住兩晚，要一間安靜的房間，並確認早餐時間。', 'Clerk', '🧑', [
      ['Welcome! How can I help you?', "I'd like a room for two nights, please.", ['The room likes me.', 'Two nights are a room.', 'I help a hotel yesterday.'], 'a room for two nights 是「住兩晚的房間」。'],
      ['Would you like a quiet room?', 'Yes, please. A quiet room would be great.', ['Quiet is my breakfast.', 'No, I sleep in noise yesterday.', 'The room is two nights.'], 'quiet 是「安靜的」，That would be great. 是「那太好了」。'],
      ['Breakfast is from seven to nine.', 'From seven to nine. Thank you.', ['Breakfast sleeps at seven.', 'Nine is my room.', 'I eat seven rooms.'], 'from seven to nine 是「從七點到九點」。'],
      ['Here is your key card.', 'Thank you very much.', ['The key card is breakfast.', 'I am a key.', "Sorry, I'm late for the room."], 'key card 是「房卡」，拿到要說謝謝。']
    ]],
    ['🛒', '超市找東西', 'At the Supermarket', '你在超市找牛奶和雞蛋，問店員放在哪裡。', 'Clerk', '🧑', [
      ['Can I help you?', 'Yes, where can I find milk?', ['Milk finds me yesterday.', 'I am milk.', 'Find is a supermarket.'], 'Where can I find ...? 是問「…放在哪裡？」'],
      ['Milk is in the back, next to the juice.', 'In the back. And where are the eggs?', ['Eggs are juice yesterday.', 'The back is my milk.', 'Juice finds eggs.'], 'in the back 是「在後面」；接著問雞蛋在哪裡。'],
      ['Eggs are near the bread.', 'Near the bread. Thank you!', ['Bread eats eggs.', 'Near is yesterday.', "Thank you, I'm bread."], 'near 是「靠近」：雞蛋在麵包附近。'],
      ['Anything else?', "No, that's all. Thank you!", ['Else is milk.', "That's all yesterday eggs.", 'I else find juice.'], 'Anything else? 是「還需要別的嗎？」；That’s all. 是「就這些」。']
    ]],
    ['📚', '圖書館借書', 'Borrowing a Book', '你想借一本關於恐龍的書，問可以借多久。', 'Librarian', '👩', [
      ['Can I help you?', "I'm looking for a book about dinosaurs.", ['Dinosaurs look for me.', 'The book is a dinosaur yesterday.', 'I help a library.'], 'I’m looking for a book about ... 是「我在找一本關於…的書」。'],
      ["You'll find it on the second floor.", 'The second floor. Thank you.', ['The floor reads a book.', 'Second is my dinosaur.', 'I find it yesterday.'], 'second floor 是「二樓」。'],
      ['Would you like to borrow it?', 'Yes, please. How long can I keep it?', ['Borrow keeps me.', 'Long is a book.', 'I keep it yesterday floor.'], 'borrow 是「借」；How long can I keep it? 問「可以借多久？」'],
      ['You can keep it for two weeks.', "Two weeks. I'll bring it back on time.", ['Weeks bring me.', 'I back it yesterday.', 'Time is two books.'], 'on time 是「準時」：我會準時還書。']
    ]],
    ['🚌', '搭公車去動物園', 'Taking the Bus', '你想搭 12 號公車去動物園，確認在哪一站下車。', 'Woman', '👩', [
      ['Are you waiting for the bus?', 'Yes. Does Bus 12 go to the zoo?', ['The zoo waits for the bus.', 'Bus 12 is yesterday.', 'I wait a zoo.'], 'Does Bus 12 go to ...? 是問「12 號公車有到…嗎？」'],
      ['Yes, it does.', 'Great! Where should I get off?', ['Get off is the zoo.', 'I off yesterday bus.', 'Should is twelve.'], 'get off 是「下車」；Where should I get off? 問「我該在哪裡下車？」'],
      ['Get off at the zoo station.', 'The zoo station. Thank you!', ['The station gets off me.', 'The zoo is twelve yesterday.', "Thank you, I'm a bus."], '複述站名確認：在動物園站下車。'],
      ['The bus is coming now.', 'Thanks again. Goodbye!', ['Coming is yesterday.', 'The bus comes me.', 'Goodbye, zoo station lunch.'], 'Thanks again. 是「再次謝謝你」。']
    ]],
    ['🎁', '買生日禮物', 'Buying a Gift', '媽媽生日，你想買玫瑰花送她，還要一張卡片。', 'Clerk', '🧑', [
      ['Can I help you?', "I'm looking for flowers for my mom.", ['Flowers look for my mom yesterday.', 'My mom is a flower shop.', 'I help flowers.'], 'flowers for my mom 是「給媽媽的花」。'],
      ['What flowers does she like?', 'She likes roses.', ['She like roses yesterday.', 'Roses like she.', 'Like is my mom.'], '主詞 she 後面的動詞要加 s：She likes roses.'],
      ['These roses are fresh.', 'They look beautiful. How much are they?', ['Beautiful is yesterday.', 'How much is she?', 'Roses look me.'], 'fresh 是「新鮮的」；問複數價錢用 How much are they?'],
      ['Fifteen dollars. Would you like a card?', "Yes, please. It's her birthday.", ['The card is fifteen mom.', 'Birthday likes roses yesterday.', 'I card her.'], '說明原因：今天是她生日，所以要卡片。'],
      ['Here you are.', 'Thank you very much!', ['Here is yesterday.', 'You are flowers.', "Sorry, I'm a card."], '拿到花和卡片，說 Thank you very much!']
    ]],
    ['💊', '在藥局', 'At the Pharmacy', '你感冒了，想買感冒藥，並確認怎麼吃。', 'Pharmacist', '🧑‍⚕️', [
      ['How can I help you?', 'I need some cold medicine, please.', ['The cold needs me.', 'Medicine is yesterday.', 'I help a cold.'], 'cold medicine 是「感冒藥」；I need ... 是「我需要…」。'],
      ['Do you have a fever?', 'Yes, a little. And I cough a lot.', ['The fever has me yesterday.', 'Cough is medicine.', 'A little is a pharmacy.'], 'a lot 是「很常／很多」：我一直咳嗽。'],
      ['Take one pill after meals.', 'One pill after meals. Got it.', ['The pill takes meals.', 'After is one yesterday.', 'I meal a pill.'], 'pill 是「藥丸」，after meals 是「飯後」；複述吃法確認。'],
      ['Get well soon!', 'Thank you! Goodbye!', ['Soon is a pill.', 'Well gets me.', 'Goodbye, medicine lunch.'], 'Get well soon! 是「早日康復」。']
    ]],
    ['⚽', '邀朋友踢球', 'Soccer Invitation', '你想邀 Ben 週六下午三點在公園踢球。', 'Ben', '👦', [
      ['Hi! What are you doing this Saturday?', "I'm playing soccer. Would you like to join me?", ['Saturday does me.', 'Soccer joins yesterday.', 'I do a Saturday.'], 'Would you like to join me? 是邀請：「你要一起來嗎？」'],
      ['Sure! What time?', 'At three in the afternoon.', ['Time is soccer.', 'Three afternoons play me.', 'At yesterday o\'clock.'], 'in the afternoon 是「下午」：下午三點。'],
      ['Where shall we meet?', 'At the park gate.', ['Meet is a park.', 'The gate meets yesterday.', 'Shall is soccer.'], 'Where shall we meet? 問集合地點，回答在公園門口。'],
      ['OK! See you there.', 'See you on Saturday!', ['There sees me.', 'Saturday is a gate.', 'I see yesterday park.'], 'See you on Saturday! 是「週六見！」']
    ]],
    ['🐱', '遺失的貓', 'The Lost Cat', '你的貓不見了，牠是橘色的，戴著紅色項圈，請鄰居幫忙留意。', 'Neighbor', '👩', [
      ["What's wrong? You look worried.", 'I lost my cat. Have you seen her?', ['The cat lost me yesterday.', 'Worried is a cat.', 'I see her tomorrow lost.'], 'I lost my cat. 是「我的貓不見了」；Have you seen her? 問「你有看到牠嗎？」'],
      ['What does she look like?', "She's orange and wears a red collar.", ['Orange looks she.', 'The collar wears a cat yesterday.', 'She is look like red.'], 'What does she look like? 問外表；collar 是「項圈」。'],
      ["I'll keep an eye out for her.", 'Thank you so much!', ['The eye keeps me.', 'Out is a cat.', "Thank you, I'm orange."], 'keep an eye out 是「幫忙留意」；Thank you so much! 是「非常謝謝你」。'],
      ["Don't worry. She'll come home soon.", 'I hope so. Thanks again.', ['Home comes me yesterday.', 'Soon is worried.', 'Hope is a collar.'], 'I hope so. 是「希望如此」。']
    ]],
    ['🍳', '跟媽媽學做菜', 'Cooking with Mom', '你跟媽媽學做煎蛋，先洗手，再打兩顆蛋攪拌。', 'Mom', '👩', [
      ['Would you like to help me cook?', 'Yes! What are we making?', ['Cook helps me yesterday.', 'Making is a kitchen.', 'I would like a cook.'], 'What are we making? 是問「我們要做什麼？」'],
      ["We're making fried eggs. First, wash your hands.", "OK, I'll wash them now.", ['Hands wash eggs yesterday.', 'First is fried.', 'I wash a kitchen.'], 'fried eggs 是「煎蛋」；先洗手是做菜的好習慣。'],
      ['Now crack two eggs into the bowl.', 'Two eggs. Like this?', ['The bowl cracks me.', 'Eggs are yesterday.', 'Like is two bowls.'], 'crack 是「打（蛋）」；Like this? 是問「像這樣嗎？」'],
      ['Perfect! Now stir them slowly.', 'Slowly. Am I doing it right?', ['Stir is perfect yesterday.', 'Right does me.', 'Slowly is an egg.'], 'stir 是「攪拌」，slowly 是「慢慢地」；Am I doing it right? 問「我做對了嗎？」'],
      ['Great job! The eggs smell wonderful.', 'Thank you! I love cooking with you.', ['Smell cooks me.', 'Wonderful is yesterday.', 'I love a bowl.'], 'I love cooking with you. 是「我喜歡跟你一起做菜」。']
    ]],
    ['🚲', '修腳踏車', 'Bike Shop', '你的腳踏車輪胎沒氣了，想修好，問要多久和多少錢。', 'Clerk', '🧑', [
      ["What's wrong with your bike?", 'The tire is flat. Can you fix it?', ['The bike fixes me.', 'Flat is yesterday.', 'Wrong is a tire shop.'], 'tire 是輪胎，flat 是「沒氣的」；Can you fix it? 問「你可以修嗎？」'],
      ['Sure. It will take about an hour.', 'An hour is fine. How much will it cost?', ['The hour takes me.', 'Cost is a bike.', 'I fix an hour yesterday.'], 'It will take about an hour. 是「大約要一小時」；接著問價錢。'],
      ['Ten dollars.', "OK. I'll come back in an hour.", ['Back comes me.', 'Ten is a tire.', 'I hour a bike.'], 'in an hour 是「一小時後」：我一小時後回來拿。'],
      ['See you later!', 'Thank you! See you later!', ['Later sees me.', "Thank you, I'm flat.", 'See is ten dollars.'], 'See you later! 是「待會見」。']
    ]],
    ['🧺', '野餐計畫', 'Picnic Plan', '你和 Sara 約週日野餐，你帶起司三明治，下雨就改在你家吃。', 'Sara', '👧', [
      ['Shall we have a picnic this Sunday?', 'That sounds fun! What should I bring?', ['Sunday picnics me.', 'Bring is fun yesterday.', 'Shall is a sandwich.'], 'That sounds fun! 是「聽起來很好玩！」；What should I bring? 問要帶什麼。'],
      ['Can you bring sandwiches?', "Sure. I'll make cheese sandwiches.", ['Sandwiches bring me.', 'Cheese makes yesterday.', 'I sure a picnic.'], 'I’ll make ... 是「我會做…」：我做起司三明治。'],
      ['What if it rains?', 'Then we can eat inside my house.', ['Rain eats the house.', 'Inside is Sunday.', 'If is a sandwich.'], 'What if it rains? 是「如果下雨怎麼辦？」；inside 是「在室內」。'],
      ['Great plan! See you Sunday.', 'See you then!', ['The plan sees me.', 'Sunday is inside.', 'Then is yesterday.'], 'See you then! 是「到時候見！」']
    ]],
    ['🎬', '看電影', 'At the Movies', '你想買兩張三點的卡通電影票，還要一小份爆米花，不要飲料。', 'Clerk', '🧑', [
      ['Hello! How can I help you?', 'Two tickets for the cartoon at three, please.', ['The cartoon helps me yesterday.', 'Three tickets are a movie.', 'I ticket a cartoon.'], 'tickets 是「票」；for the cartoon at three 是「三點的卡通電影」。'],
      ['Would you like popcorn?', 'Yes, a small popcorn, please.', ['Popcorn likes me.', 'Small is yesterday.', 'I popcorn a movie.'], 'a small popcorn 是「一小份爆米花」。'],
      ['Anything to drink?', 'No, thank you. Just popcorn.', ['Drink is a ticket.', 'Just is yesterday popcorn.', 'No, I am popcorn.'], 'Just popcorn. 是「只要爆米花就好」。'],
      ['Here are your tickets. Enjoy the movie!', 'Thank you very much!', ['The movie enjoys me.', 'Tickets are three dollars yesterday.', 'Sorry, I am a cartoon.'], 'Enjoy the movie! 是「好好享受電影」，回答謝謝。']
    ]],
    ['📮', '寄包裹', 'At the Post Office', '你要寄一個箱子給住在台南的奶奶，裡面是易碎的玻璃杯，想問多久會到。', 'Clerk', '🧑', [
      ['How can I help you?', "I'd like to send this box to my grandma.", ['The box sends me yesterday.', 'Grandma is a post office.', 'I help a box.'], 'send ... to ... 是「把…寄給…」。'],
      ['Where does she live?', 'She lives in Tainan.', ['She live in Tainan yesterday.', 'Tainan lives she.', 'Live is my grandma.'], '主詞 she 後面的動詞要加 s：She lives in Tainan.'],
      ['Is there anything fragile inside?', 'Yes, there are glass cups inside.', ['Fragile is inside me.', 'Cups are yesterday fragile.', 'Inside is a grandma.'], 'fragile 是「易碎的」，glass cups 是「玻璃杯」。'],
      ['It will arrive in two days.', 'In two days. How much is it?', ['Arrive is two dollars.', 'Days send me.', 'How much are you?'], 'arrive 是「到達」；接著問郵資多少。'],
      ['Eighty dollars, please.', 'Here you are. Thank you!', ['Eighty is my box.', 'You are dollars yesterday.', 'Thank you, I am fragile.'], '付錢時說 Here you are.「給你」。']
    ]],
    ['🦷', '看牙醫', 'At the Dentist', '你的牙齒從昨天開始痛，吃東西的時候更痛。', 'Dentist', '🧑‍⚕️', [
      ["What's the problem?", 'My tooth hurts.', ['The tooth hurts me yesterday book.', 'Problem is a dentist.', 'I hurt a tooth lunch.'], 'My tooth hurts. 是「我的牙齒痛」。'],
      ['When did it start hurting?', 'It started yesterday.', ['Yesterday starts me.', 'It hurt tomorrow.', 'Start is a tooth.'], 'When did ...? 問「什麼時候開始的」，回答 It started yesterday.'],
      ['Does it hurt when you eat?', 'Yes, it hurts more when I eat.', ['Eat hurts a dentist.', 'More is yesterday.', 'Yes, I eat a tooth.'], 'more 是「更」：吃東西的時候更痛。'],
      ['Open your mouth, please.', 'OK.', ['Mouth opens a dentist yesterday.', 'No, I am a tooth.', 'Please is my mouth.'], '牙醫請你張開嘴巴檢查，回答 OK.'],
      ['Brush your teeth twice a day.', 'Twice a day. Thank you!', ['Teeth brush me yesterday.', 'Twice is a dentist.', 'A day is two teeth.'], 'twice a day 是「一天兩次」。']
    ]],
    ['🏕️', '露營', 'Camping Trip', '你和爸爸在湖邊露營，你幫忙搭帳篷，晚上想看星星。', 'Dad', '👨', [
      ['Shall we put up the tent here?', 'Yes, by the lake is perfect.', ['The tent puts me yesterday.', 'Lake is a tent.', 'Here is perfect lunch.'], 'put up the tent 是「搭帳篷」；by the lake 是「在湖邊」。'],
      ['Can you hold this rope?', 'Sure. Like this?', ['Rope holds me yesterday.', 'Like is a tent.', 'I hold a lake.'], 'hold 是「握住」；Like this? 是問「像這樣嗎？」'],
      ['Great! Now the tent is ready.', 'Can we look at the stars tonight?', ['Stars look me yesterday.', 'Tonight is a tent.', 'Ready is the lake.'], 'look at the stars 是「看星星」。'],
      ['Of course, if the sky is clear.', 'I hope it stays clear!', ['Clear hopes me.', 'Sky is yesterday tent.', 'Stay is a star.'], 'clear 是「晴朗無雲的」；I hope ... 是「我希望…」。']
    ]],
    ['🎹', '鋼琴課', 'Piano Lesson', '你每天練琴二十分鐘，這首曲子很難，你想慢慢再彈一次。', 'Teacher', '👩‍🏫', [
      ['Did you practice this week?', 'Yes, I practiced twenty minutes every day.', ['Practice did me yesterday.', 'Twenty is a piano.', 'I practice tomorrow yesterday.'], 'practice 是「練習」；every day 是「每天」。'],
      ["This song is difficult, isn't it?", 'Yes, it is. May I play it again slowly?', ['Difficult plays me.', 'Slowly is a song yesterday.', 'Again is my teacher.'], 'difficult 是「困難的」，slowly 是「慢慢地」；May I ...? 是禮貌地問「我可以…嗎？」'],
      ['Of course. Take your time.', 'Thank you. Here I go.', ['Time takes me yesterday.', 'Go is a piano.', 'Here is difficult.'], 'Take your time. 是「慢慢來，不用急」。'],
      ['Much better! Keep practicing.', 'I will. Thank you, Teacher!', ['Better keeps me.', 'Practice is yesterday song.', 'Thank you, I am a piano.'], 'Keep practicing. 是「繼續練習」；I will. 是「我會的」。']
    ]],
    ['🐶', '領養小狗', 'Adopting a Puppy', '你想領養一隻棕色的小狗，你會每天餵牠、帶牠散步。', 'Clerk', '🧑', [
      ['Are you looking for a pet?', "Yes, I'd like to adopt a puppy.", ['The puppy adopts me yesterday.', 'Pet is looking lunch.', 'I look a puppy house.'], 'adopt 是「領養」，puppy 是「小狗」。'],
      ['Which puppy do you like?', 'The brown one, please.', ['Brown likes me yesterday.', 'One is a puppy lunch.', 'Which is brown.'], 'the brown one 是「棕色的那一隻」。'],
      ['Can you take care of her every day?', "Yes, I'll feed her and walk her every day.", ['Care takes me yesterday.', 'Feed is a puppy.', 'Walk her yesterday tomorrow.'], 'take care of 是「照顧」；feed 是「餵」，walk her 是「帶牠散步」。'],
      ['Then she is yours now.', "Thank you! I'll take good care of her.", ['Yours is yesterday puppy.', 'Care takes her lunch.', 'Thank you, I am brown.'], 'yours 是「你的」；I’ll take good care of her. 是「我會好好照顧她」。']
    ]],
    ['🚖', '搭計程車', 'Taking a Taxi', '你要搭計程車去火車站，你趕時間，想知道要開多久。', 'Driver', '🧑‍✈️', [
      ['Where to?', 'To the train station, please.', ['Station goes me yesterday.', 'Where is a taxi lunch.', 'To please train.'], 'Where to? 是司機問「要去哪裡？」，回答目的地。'],
      ['OK. The traffic is heavy today.', "I'm in a hurry. How long will it take?", ['Hurry takes me yesterday.', 'Traffic is a station.', 'Long is please taxi.'], 'traffic 是「交通」；in a hurry 是「趕時間」；How long will it take? 問「要多久？」'],
      ['About fifteen minutes.', 'Fifteen minutes is fine. Thank you.', ['Minutes take me yesterday.', 'Fine is a station.', 'Thank you, I am traffic.'], '複述時間確認：大約十五分鐘，可以。'],
      ["Here we are. That's two hundred dollars.", 'Here you are. Thank you!', ['Dollars are a station.', 'We are yesterday taxi.', 'Thank you, I am hurry.'], 'Here we are. 是「我們到了」；付錢說 Here you are.']
    ]],
    ['🧪', '科學實驗', 'Science Experiment', '你的豆子植物需要每天澆水，它會朝著陽光生長，你每週量一次高度。', 'Teacher', '👩‍🏫', [
      ['What are you growing?', "I'm growing a bean plant.", ['Growing grows me yesterday.', 'Bean is a teacher.', 'I grow a science lunch.'], 'grow 是「種植／生長」，bean plant 是「豆子植物」。'],
      ['How often do you water it?', 'I water it every day.', ['Water waters me yesterday.', 'Often is a plant.', 'Every day is bean.'], 'How often ...? 問「多久一次」，回答 every day「每天」。'],
      ['Why does it lean toward the window?', 'Because it grows toward the sunlight.', ['Sunlight leans me yesterday.', 'Because is a window.', 'Grow toward yesterday bean.'], 'lean toward 是「朝…傾斜」，因為植物朝陽光生長。'],
      ['How do you record its growth?', 'I measure it every week.', ['Measure measures me.', 'Week is a plant yesterday.', 'Growth records lunch.'], 'measure 是「測量」；every week 是「每週」。']
    ]],
    ['🏊', '游泳課', 'Swimming Lesson', '你在學游泳，你怕深水，想先在淺水區練習踢水。', 'Coach', '🧑‍🏫', [
      ['Are you ready to swim in the deep end?', "Not yet. I'm afraid of deep water.", ['Deep swims me yesterday.', 'Afraid is a pool.', 'Ready is yesterday water.'], 'deep 是「深的」；be afraid of 是「害怕…」。'],
      ["That's OK. Let's start in the shallow end.", 'Thank you. Can I practice kicking first?', ['Shallow starts me.', 'Kicking is yesterday pool.', 'First is deep.'], 'shallow 是「淺的」；practice kicking 是「練習踢水」。'],
      ['Good idea. Hold the wall and kick.', 'Like this?', ['Wall holds me yesterday.', 'Kick is a pool lunch.', 'Like is shallow.'], 'hold the wall 是「扶著牆壁」；Like this? 是問「像這樣嗎？」'],
      ["Perfect! You're getting better.", 'Thank you! I feel braver now.', ['Better gets me yesterday.', 'Brave is a pool.', 'Feel is shallow lunch.'], 'braver 是「更勇敢」：我現在覺得比較不怕了。']
    ]],
    ['🎒', '遺失的書包', 'Lost and Found', '你的藍色書包忘在公車上，上面有星星圖案，裡面有數學課本。', 'Clerk', '🧑', [
      ['Can I help you?', 'I left my backpack on the bus.', ['The backpack lefts me yesterday.', 'Bus is a backpack.', 'I help a bus lunch.'], 'leave ... on the bus 是「把…忘在公車上」，left 是 leave 的過去式。'],
      ['What color is it?', "It's blue with a star on it.", ['Blue stars me yesterday.', 'Color is a bus.', 'Star on yesterday backpack.'], 'with a star on it 是「上面有星星圖案」。'],
      ["What's inside?", 'My math book is inside.', ['Inside is yesterday math.', 'Book insides me.', 'Math is a bus.'], 'inside 是「裡面」：裡面有數學課本。'],
      ['Is this your backpack?', 'Yes, it is! Thank you so much!', ['Backpack is yesterday yours.', 'Yes, I am a star.', 'Thank you, I am blue.'], '找到書包，回答 Yes, it is! 並道謝。']
    ]]
  ];

  // v271 英文遊戲全英文：情境目標英文版（與 RP_K_RAW／RP_G12_RAW／RP_G3_RAW 依序對照）
  const RP_K_GOALS_EN = [
    'Your friend waves at you.', 'Your friend gives you a gift.', 'You arrive at school in the morning.',
    'It is time to sleep.', 'You are going home.', 'You helped your friend.',
    'You bumped into your friend by accident.', 'You want to eat an apple.', 'You do not want milk.',
    'You are thirsty. You want water.', 'You want a cookie.', 'You want to play with a teddy bear.',
    'Your friend asks how you are.', "Today is your friend's birthday.", 'Your friend sneezes.',
    'Your teacher says to line up.', 'You want to read a book.', 'You want to eat a banana.',
    'You do not want broccoli.', 'You need help.', 'You want to go to the toilet.',
    'You want to raise your hand.', 'You show your picture to Mom.', 'Your friend asks you to play on the slide. You want to play.',
    'You want ice cream.', 'You see a dog. You want to touch it.', 'A new friend asks your name.',
    'Your teacher points to a red ball.', 'You see two apples.', 'Your teacher asks what a dog says.',
    'Your teacher points to your nose.', 'You see a rabbit.', 'It is sunny today.',
    'You are hungry.', 'You are sleepy.', 'You are happy today.',
    'Someone is in your way. You want to walk past.', "You do not understand your teacher.", 'The story is over. You want to hear it again.',
    'You are full. You do not want more food.', 'You meet your teacher at school in the afternoon.', 'School is over. You will see your friend tomorrow.',
    'Your friend comes to your house.', 'Your friend is at the door. Ask your friend to come in.', 'It is raining. You want an umbrella.'
  ];
  const RP_G12_GOALS_EN = [
    'You want a hamburger and some juice.', 'You want to buy a red teddy bear.', 'You want to go to the park, but you do not know the way.',
    'Your stomach hurts. You are at the doctor.', 'You do not have a pencil. Ask your teacher for one.', 'You want to meet Mia and play with her.',
    'You want strawberry ice cream.', 'You want a book about animals.', 'You want to go to the zoo. Ask the driver if this bus goes there.',
    "Today is Tom's birthday. You give him a toy car.", 'You want to know the weather. Take an umbrella if it rains.', 'You want to touch the dog. Ask first.',
    'You want to buy two bread rolls.', 'Your head hurts. You want to sit down and rest.', 'You want to play on the slide with your friend.',
    'You come home from school. Say hello to Mom. You are hungry.', 'You want to buy blue shoes.', 'You call Grandma. Tell her you miss her.',
    'You want to buy three red apples.', 'You want to see the panda. It is cute. You want to take a photo.', 'You can swim and want to play in the water. The water is a little cold, but that is OK. You are not tired and want to swim more.',
    'You are drawing an orange cat. Show it to your teacher when you finish.', 'You take a train to Grandma\'s house with Dad. The train is here. Get on and sit down.', 'You want to help Mom make breakfast. Wash your hands first, then eat a fried egg.',
    'There are five fish in the tank. They are hungry. Feed them.', 'You want to play soccer with Ben after school. You have a ball.', 'Buy a bottle of milk for Mom and ask the price.',
    'You want Dad to tell you a story about a bear. Then say good night.'
  ];
  const RP_G3_GOALS_EN = [
    'There are four people in your family. You want a table by the window, pasta and salad, and no spicy food.', 'You want a blue jacket, size M. Try it on and ask the price.',
    'You want to go to the museum. Ask for directions and how long it takes.', 'You have a cough and a fever. It started two days ago. Your throat hurts too.',
    'Your project is due tomorrow, but your computer broke yesterday. Ask your teacher for one more day.', 'Emma is a new classmate. Show her around school and sit with her at lunch.',
    'You are flying to Tokyo. Find Gate 5 and the boarding time.', 'You want to stay for two nights in a quiet room. Ask about breakfast time.',
    'You are looking for milk and eggs. Ask where they are.', 'You want to borrow a book about dinosaurs. Ask how long you can keep it.',
    'You want to take Bus 12 to the zoo. Ask which stop to get off at.', "It is Mom's birthday. Buy roses and a card for her.",
    'You have a cold. Buy cold medicine and ask how to take it.', 'Invite Ben to play soccer at the park at 3 p.m. on Saturday.',
    'Your cat is lost. It is orange and wears a red collar. Ask your neighbor to look out for it.', 'Learn to make a fried egg with Mom. Wash your hands, then crack and stir two eggs.',
    'Your bike tire is flat. Ask how long the repair takes and how much it costs.', 'You and Sara will have a picnic on Sunday. You bring cheese sandwiches. If it rains, eat at your house.',
    'Buy two tickets for the 3 o\'clock cartoon movie and a small popcorn. No drinks.', 'Send a box to Grandma in Tainan. There is a fragile glass inside. Ask how long it will take.',
    'Your tooth started hurting yesterday. It hurts more when you eat.', 'You are camping by a lake with Dad. Help put up the tent and look at the stars at night.',
    'You practice piano for twenty minutes every day. This song is hard. Play it slowly one more time.', 'You want to adopt a brown puppy. You will feed it and walk it every day.',
    'Take a taxi to the train station. You are in a hurry. Ask how long the ride takes.', 'Your bean plant needs water every day. It grows toward the sunlight. Measure it once a week.',
    'You are learning to swim. You are afraid of deep water. Practice kicking in the shallow end first.', 'You left your blue backpack on the bus. It has stars on it and your math book inside.'
  ];
  function buildRoleplayBank(level) {
    if (level === 'k') {
      return RP_K_RAW.map((r, i) => ({
        id: `enRoleplay_k_${i + 1}`, emoji: r[0], titleZh: r[1], titleEn: 'Roleplay Chat',
        goalZh: r[1], goalEn: RP_K_GOALS_EN[i] || 'Listen and choose what to say.', otherName: r[2], otherEmoji: r[3],
        turns: [{
          other: r[4], answer: r[5], answerEmoji: r[6],
          wrongs: r[7].map(w => ({ text: w[0], emoji: w[1] })), tip: r[8]
        }]
      }));
    }
    const raw = level === 'g12' ? RP_G12_RAW : RP_G3_RAW;
    return raw.map((r, i) => ({
      id: `enRoleplay_${level}_${i + 1}`, emoji: r[0], titleZh: r[1], titleEn: r[2],
      goalZh: r[3], goalEn: (level === 'g12' ? RP_G12_GOALS_EN : RP_G3_GOALS_EN)[i] || 'Finish the conversation!',
      otherName: r[4], otherEmoji: r[5],
      turns: r[6].map(t => ({
        other: t[0], answer: t[1], answerEmoji: '',
        wrongs: t[2].map(w => ({ text: w, emoji: '' })), tip: t[3]
      }))
    }));
  }
  // Ollie 全注音：量詞題庫注音字典＋自然發音拼讀缺字＋本遊戲缺字
  const RP_ZY_EXTRA = {
    '題':'ㄊㄧˊ','境':'ㄐㄧㄥˋ','成':'ㄔㄥˊ','揮':'ㄏㄨㄟ','覺':'ㄐㄩㄝˋ','回':'ㄏㄨㄟˊ','見':'ㄐㄧㄢˋ',
    '撞':'ㄓㄨㄤˋ','渴':'ㄎㄜˇ','問':'ㄨㄣˋ','嚏':'ㄊㄧˋ','祝':'ㄓㄨˋ','健':'ㄐㄧㄢˋ','排':'ㄆㄞˊ',
    '椰':'ㄧㄝ','廁':'ㄘㄜˋ','所':'ㄙㄨㄛˇ','邀':'ㄧㄠ','溜':'ㄌㄧㄡ','淇':'ㄑㄧˊ','淋':'ㄌㄧㄣˊ',
    '摸':'ㄇㄛ','牠':'ㄊㄚ',
    '名':'ㄇㄧㄥˊ','指':'ㄓˇ','怎':'ㄗㄣˇ','麼':'ㄇㄜ˙','汪':'ㄨㄤ','晴':'ㄑㄧㄥˊ','肚':'ㄉㄨˋ','餓':'ㄜˋ',
    '擋':'ㄉㄤˇ','懂':'ㄉㄨㄥˇ','講':'ㄐㄧㄤˇ','飽':'ㄅㄠˇ','遇':'ㄩˋ','約':'ㄩㄝ','明':'ㄇㄧㄥˊ','迎':'ㄧㄥˊ'
  };
  function rpZyMap() {
    return Object.assign({}, (window.MEASURE_DATA && window.MEASURE_DATA.zyK) || {}, PS_ZY_EXTRA, RP_ZY_EXTRA);
  }
  const RP_K_TEXTS = [
    '你在跟別人說話，聽一聽，選你要說的話。',
    '選你要說的話！',
    '答對了！的意思是',
    '再聽一次，想一想喔！',
    '下一題', '看結果', '情境完成！'
  ];

  // 頭像依 otherName 對照 3D 素材；玩家固定 dialog-you，未對照者保留原 emoji
  const RP_AVATAR_3D = {
    Mia: 'dialog-girl', Lily: 'dialog-girl', Emma: 'dialog-girl', Sara: 'dialog-girl',
    Tom: 'dialog-boy', Ben: 'dialog-boy', Sam: 'dialog-boy',
    Teacher: 'dialog-teacher',
    Mom: 'dialog-mom', Woman: 'dialog-mom', Librarian: 'dialog-mom', Neighbor: 'dialog-mom',
    Dad: 'dialog-dad', Man: 'dialog-dad',
    Clerk: 'dialog-clerk', Waiter: 'dialog-waiter', Doctor: 'dialog-doctor',
    Driver: 'dialog-driver', Staff: 'dialog-driver', Coach: 'dialog-coach',
    Grandma: 'dialog-grandma',
    Pharmacist: 'dialog-pharmacist', Dentist: 'dialog-pharmacist'
  };
  // Ollie 情境／選項圖：👋🌙 用專用 3D 素材，具體名詞試 en-pics slug，其餘保留 emoji
  const RP_EMOJI_3D = { '👋': 'dialog-wave', '🌙': 'dialog-moon' };
  const RP_EMOJI_SLUG = {
    '🎁': 'gift', '🏫': 'school', '🛏️': 'bed', '🚪': 'door', '🍎': 'apple',
    '🥛': 'milk', '💧': 'water', '🍪': 'cookie', '🧸': 'teddy-bear', '🎂': 'cake',
    '📖': 'book', '🍌': 'banana', '🥦': 'broccoli', '🚻': 'toilet', '✋': 'hand',
    '🎨': 'palette', '🛝': 'slide', '🍦': 'ice-cream', '🐶': 'dog', '🐱': 'cat',
    '🐄': 'cow', '🐰': 'rabbit', '👃': 'nose', '👂': 'ear', '👄': 'mouth',
    '🔴': 'red', '🔵': 'blue', '🟢': 'green', '☀️': 'sun', '🌧️': 'rain',
    '❄️': 'snowflake', '🍽️': 'plate', '🍚': 'rice', '🌇': 'sunset', '🏠': 'house',
    '☔': 'umbrella', '☂️': 'umbrella', '🤧': 'sneeze', '😢': 'sad',
    '😄': 'happy', '🥱': 'sleepy'
  };
  // v247：原本未覆蓋的 44 種情境／選項 emoji 補齊對照（en 重用／svg 含 lt-* 新圖）
  const RP_EMOJI_SPEC = {
    '😊': 'en:happy', '🚶': 'svg:lt-walking', '🙏': 'svg:lt-praying-hands', '🙅': 'svg:lt-no-gesture',
    '👍': 'en:thumb', '🆘': 'svg:lt-sos', '🙋': 'svg:lt-raising-hand', '2️⃣': 'svg:lt-number-2',
    '1️⃣': 'svg:lt-number-1', '3️⃣': 'svg:lt-number-3', '😋': 'svg:lt-yummy-face', '🤔': 'svg:lt-thinking-face',
    '🔁': 'svg:lt-repeat', '🌤️': 'svg:lt-partly-cloudy', '🍔': 'en:burger', '🗺️': 'en:map', '🩺': 'en:stethoscope',
    '📚': 'en:bookshelf', '🚌': 'en:bus', '🍞': 'en:bread', '👟': 'en:sneakers', '📞': 'en:phone', '🐼': 'en:panda',
    '🏊': 'en:swim', '🚂': 'en:train', '🍳': 'en:pan', '🐟': 'en:goldfish', '⚽': 'en:soccer', '🧥': 'en:jacket',
    '🧭': 'en:compass', '✈️': 'en:airplane', '🏨': 'en:hotel', '🛒': 'en:shopping-cart', '💊': 'svg:lt-pill',
    '🚲': 'en:bicycle', '🧺': 'en:picnic-basket', '🎬': 'en:clapperboard', '📮': 'en:mailbox',
    '🦷': 'svg:doctor-tooth', '🏕️': 'en:tent', '🎹': 'en:piano', '🚖': 'en:taxi', '🧪': 'en:test-tube',
    '🎒': 'en:backpack'
  };
  function rpEmojiPic(emoji, px) {
    if (RP_EMOJI_SPEC[emoji]) return pic3dNode(RP_EMOJI_SPEC[emoji], px, emoji);
    if (RP_EMOJI_3D[emoji]) return svg3dNode(RP_EMOJI_3D[emoji], px, emoji);
    return enPicNode(RP_EMOJI_SLUG[emoji], px) || el('span', null, emoji);
  }

  function startEnRoleplay() {
    const level = App.state.level;
    const isK = level === 'k';
    const bank = buildRoleplayBank(level);
    const queue = App.smartShuffle('enRoleplay_' + level, bank, x => x.id);
    // 選情境湊滿本局輪數（Ollie 8 題／珊珊約 9 句／Vic 約 10 句），怪獸血量＝總輪數
    const target = isK ? 8 : (level === 'g12' ? 9 : 10);
    const selected = [];
    let totalTurns = 0;
    for (let i = 0; totalTurns < target && i < queue.length; i++) {
      selected.push(queue[i]);
      totalTurns += queue[i].turns.length;
    }
    const battle = App.createBattle({ bossMaxHp: totalTurns, isEn: true });
    const monster = battle.monster();
        let sIdx = 0, tIdx = 0, correct = 0, mistakes = 0;
    let ended = false, locked = false, nextTimer = null;
    let options = [], disabledOpts = new Set(), log = [], hist = null, $fbEl = null;
    const history = [];

    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $body = el('div');

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.en}`;
      $score.textContent = `🗣️ Lines ${correct} / ${totalTurns}`;
    }
    function zyText(str) { return document.createTextNode(str); } // v271 英文遊戲不顯示中文/注音
    function roleText() {
      if (isK) return 'Listen and choose what to say.';
      if (level === 'g12') return 'You are the hero of the story! Choose what to say and finish the conversation.';
      return 'You are the hero. Talk back and forth and finish the whole conversation.';
    }
    function scenario() { return selected[sIdx]; }
    function turn() { return scenario().turns[tIdx]; }
    function isLastTurn() { return tIdx >= scenario().turns.length - 1; }
    function isFinalTurn() { return isLastTurn() && (battle.isBossDead() || sIdx >= selected.length - 1); }

    function bubble(who, name, emoji, text, isNow) {
      const avatarKey = who === 'you' ? 'dialog-you' : RP_AVATAR_3D[name];
      const avatarPic = avatarKey ? svg3dNode(avatarKey, 40, emoji || '🧱') : null;
      if (avatarPic) { avatarPic.style.width = '100%'; avatarPic.style.height = '100%'; }
      const avatar = el('div', { class: 'rp-avatar' + (who === 'you' ? ' you' : '') },
        avatarPic || emoji);
      return el('div', { class: 'rp-row ' + who + (isNow ? ' is-now' : '') },
        who === 'other' ? avatar : null,
        el('div', { class: 'rp-bubble' },
          el('div', { class: 'rp-name' }, name),
          el('div', { class: 'rp-line' },
            el('span', { class: 'rp-text' }, text),
            el('button', {
              class: 'rp-speak', 'aria-label': 'Listen to this line',
              onclick: (e) => { e.preventDefault(); e.stopPropagation(); App.speakEn(text); }
            }, '🔊')
          )
        ),
        who === 'you' ? avatar : null
      );
    }

    function render(answered) {
      const sc = scenario(), tn = turn();
      updateHud();
      $body.innerHTML = '';
      const $log = el('div', { class: 'rp-log' });
      log.forEach(m => $log.appendChild(bubble(m.who, m.name, m.emoji, m.text, false)));
      if (!answered) $log.appendChild(bubble('other', sc.otherName, sc.otherEmoji, tn.other, true));

      const head = isK
        ? el('div', { class: 'rp-head' },
            el('div', { class: 'rp-scene-emoji' }, rpEmojiPic(sc.emoji, 64)),
            el('div', { class: 'rp-goal' }, zyText(sc.goalEn)),
            el('div', { class: 'rp-prompt' }, zyText('Choose what to say!')))
        : el('div', { class: 'rp-head' },
            el('div', { class: 'rp-title' },
              rpEmojiPic(sc.emoji, 34), ` ${sc.titleEn}`,
              el('span', { class: 'rp-progress' },
                `Scene ${sIdx + 1}/${selected.length} · Line ${tIdx + 1}/${sc.turns.length}`)),
            el('div', { class: 'rp-goal' }, `🎯 Your mission: ${sc.goalEn}`));

      const $card = el('div', { class: 'question-card rp-card' },
        el('div', { class: 'rp-role' }, zyText(roleText())),
        head, $log);

      const $opts = el('div', { class: 'rp-opts' + (isK ? ' is-k' : '') });
      options.forEach(opt => {
        const isAnswer = opt.text === tn.answer;
        const btn = el('button', {
          class: 'rp-opt' + (answered && isAnswer ? ' right' : '') + (disabledOpts.has(opt.text) ? ' wrong' : ''),
          'data-lens-wrong': isAnswer ? '0' : '1',
          'data-text': opt.text
        },
          opt.emoji ? el('span', { class: 'rp-opt-emoji' }, rpEmojiPic(opt.emoji, 52)) : null,
          el('span', { class: 'rp-opt-text' }, opt.text));
        if (answered || disabledOpts.has(opt.text)) btn.disabled = true;
        btn.addEventListener('click', () => onPick(opt, btn));
        $opts.appendChild(el('div', { class: 'rp-opt-row' },
          el('button', {
            class: 'rp-speak rp-opt-speak', 'aria-label': 'Listen to this line',
            onclick: (e) => { e.preventDefault(); e.stopPropagation(); App.speakEn(opt.text); }
          }, '🔊'),
          btn));
      });

      $fbEl = el('div');
      $body.append($card, $opts, $fbEl);
    }

    function showTurn() {
      clearTimeout(nextTimer);
      if (battle.isHeroDead()) return finish();
      locked = false;
      disabledOpts = new Set();
      const sc = scenario(), tn = turn();
      options = shuffle([{ text: tn.answer, emoji: tn.answerEmoji }, ...tn.wrongs]);
      hist = {
        q: `[${sc.goalEn}] ${sc.otherName}: ${tn.other}`,
        ans: `You: ${tn.answer}`,
        tip: `Mission: ${sc.goalEn}`,
        wrong: false
      };
      history.push(hist);
      render(false);
      App.speakEn(tn.other);
    }

    function goNext() {
      clearTimeout(nextTimer);
      if (battle.isHeroDead()) return finish();
      // v296 怪血扣光直接勝利結算（不再把整段對話講完）
      if (battle.isBossDead()) return finish();
      if (!isLastTurn()) { tIdx++; return showTurn(); }
      if (sIdx >= selected.length - 1) return finish();
      sIdx++; tIdx = 0; log = [];
      showTurn();
    }

    function onPick(opt, btn) {
      if (locked || ended || btn.disabled) return;
      const sc = scenario(), tn = turn();
      if (opt.text === tn.answer) {
        locked = true;
        correct++;
        battle.hitBoss();
        App.confetti(24);
        log.push({ who: 'other', name: sc.otherName, emoji: sc.otherEmoji, text: tn.other });
        log.push({ who: 'you', name: 'You', emoji: '', text: tn.answer });
        render(true);
        App.speakEn(tn.answer);
        const label = isFinalTurn() ? 'See Results ▶'
          : (isK ? 'Next ▶' : (isLastTurn() ? 'Next Scene ▶' : 'Keep Talking ▶'));
        $fbEl.appendChild(el('div', { class: 'feedback good' },
          el('div', null,
            el('div', null, `🎉 Great speaking! "${tn.answer}"`),
            el('span', { class: 'meaning' }, `💡 Mission: ${sc.goalEn}`),
            isLastTurn() && !isFinalTurn()
              ? el('span', { class: 'meaning' }, '🏁 Scene complete! Get ready for the next scene.') : null),
          el('div', { style: 'margin-top:10px' },
            el('button', { class: 'pill-btn on rp-next', onclick: goNext },
              isK ? zyText(label) : label))
        ));
        nextTimer = setTimeout(goNext, isK ? 2400 : (level === 'g12' ? 2600 : 3200));
      } else {
        mistakes++;
        hist.wrong = true;
        disabledOpts.add(opt.text);
        btn.disabled = true;
        btn.classList.add('wrong');
        battle.hitHero();
        updateHud();
        $fbEl.innerHTML = '';
        $fbEl.appendChild(el('div', { class: 'feedback bad' },
          isK
            ? zyText('😅 Listen again and think!')
            : `😅 That line does not fit here. Remember your mission: ${sc.goalEn} (${monster.en} bites you -${battle.bossAtk()} ❤️)`));
        if (battle.isHeroDead()) {
          locked = true;
          nextTimer = setTimeout(finish, 1200);
        }
      }
    }

    function finish() {
      ended = true;
      clearTimeout(nextTimer);
      const lost = battle.isHeroDead();
      const { extra, modal } = App.buildQuizReview(history, '🗣️ Roleplay Chat Review');
      App.showResult({
        emoji: lost ? '💀' : '🏆',
        title: lost ? `LV.${monster.tier} ${monster.en} beat you!`
                    : `Conversation Master! You beat LV.${monster.tier} ${monster.en}!`,
        score: `${correct} / ${totalTurns} lines correct (${mistakes} mistakes, ${battle.heroHp()} ❤️ left)`,
        won: !lost, tier: monster.tier, monsterName: monster.en, perfect: battle.isPerfect(),
        retry: startEnRoleplay, extra, modal
      });
    }

    updateHud();
    App.setScreen([el('div', { class: 'hud' }, $progress, $score), battle.el, $body],
      { title: `${App.levelTitle()} | 🗣️ Roleplay Chat` });
    App.onCleanup(() => clearTimeout(nextTimer));
    showTurn();
  }

  /* ==================== 🏹 魚叉小獵人 Harpoon Fish（v264 正式上架） ====================
     英文天空城：看圖片＋聽「Find the ___!」，拖曳瞄準、放開射出魚叉，
     叉到掛著正確英文單字牌的魚。叉對打怪獸、叉錯被怪獸打（同一隻錯魚只罰一次），
     沒叉到不罰。題庫分齡：Ollie 大班短字庫／珊珊 age7／Vic age8，
     魚數與魚速依年齡（3 慢／4 中／5 快）。素材 harpoon-* chunk 進遊戲前 loading 預載。 */
  function startHarpoonFish() {
    const level = App.state.level;
    const cfg = level === 'k' ? { n: 3, speed: 80 }
      : (level === 'g12' ? { n: 4, speed: 125 } : { n: 5, speed: 175 });
    const deckTier = level === 'k' ? 'k' : (level === 'g12' ? 'age7' : 'age8');
    const { all, imgDir } = getDeck(deckTier);
    const slugOf = x => x.img || (x.src || '').split('/').pop().replace(/\.svg$/, '');
    const pool = all.filter(x => x.w && window.EN_PIC_CHUNK && window.EN_PIC_CHUNK[slugOf(x)]);
    let deck = App.smartShuffle('harpoon_' + level, pool.length ? pool : all);
    let idx = 0, correct = 0, mistakes = 0, ended = false, locked = false;
    let fish = [], target = null, harpoon = null, aim = null, shake = 0;
    let rafId = null, nextTimer = null, last = 0;
    const history = [];
    const bubbles = [], particles = [];
    const W = 720, H = 648, GUN = { x: 360, y: 580 }; // 寬1:高0.9，iPad 大畫面；下 1/4（y>486）不出現魚
    for (let i = 0; i < 26; i++) bubbles.push({ x: Math.random() * W, y: Math.random() * H, r: 2 + Math.random() * 6, s: 14 + Math.random() * 30 });

    const battle = App.createBattle({ isEn: true, capBossHp: 8 });
    const monster = battle.monster();
    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });

    const $promptImg = el('img', {
      alt: 'Target picture', draggable: 'false',
      style: 'width:83px;height:83px;object-fit:contain;background:rgba(255,255,255,.92);border-radius:14px'
    });
    const $msg = el('div', {
      'aria-live': 'polite',
      style: 'position:absolute;left:0;right:0;bottom:88px;text-align:center;font-size:31px;font-weight:900;color:#fff;text-shadow:0 3px 0 rgba(0,0,0,.45);pointer-events:none;min-height:35px;padding:0 10px'
    });
    const $speak = el('button', {
      class: 'speak-btn', 'aria-label': 'Listen again',
      style: 'position:static;flex:none',
      onclick: () => { if (target) App.speakEn('Find the ' + target.w + '!'); }
    }, '🔊');
    const $hud = el('div', {
      style: 'position:absolute;top:10px;left:10px;right:10px;display:flex;justify-content:space-between;align-items:flex-start;pointer-events:none'
    },
      el('div', {
        style: 'display:flex;align-items:center;gap:10px;background:rgba(4,32,68,.82);border:2px solid rgba(253,224,71,.85);border-radius:20px;padding:8px 14px 8px 8px;box-shadow:0 10px 24px rgba(0,0,0,.4);pointer-events:auto'
      }, $promptImg,
        el('div', { style: 'font-weight:900;font-size:19px;line-height:1.3;color:#fff' },
          'Find it!',
          el('small', { style: 'display:block;color:#fde047;font-size:15px' }, 'Spear the right fish')),
        $speak),
      el('div', {
        style: 'background:rgba(4,32,68,.82);border:2px solid rgba(125,211,252,.7);border-radius:16px;padding:8px 12px;font-weight:900;text-align:center;line-height:1.35;color:#fff'
      }, el('div', { id: 'harpoon-round' }, ''))
    );
    const $round = $hud.querySelector('#harpoon-round');
    const cv = el('canvas', {
      width: W, height: H, 'aria-label': 'Harpoon Fish game. Press and drag to aim, release to shoot.',
      style: 'position:absolute;inset:0;width:100%;height:100%;display:block'
    });
    const ctx = cv.getContext('2d');
    const $stage = el('div', {
      style: 'position:relative;width:100%;aspect-ratio:10/9;margin:6px 0;border-radius:26px;overflow:hidden;box-shadow:0 22px 48px rgba(0,0,0,.55),0 0 0 3px rgba(125,211,252,.5);touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;background:#075985'
    }, cv, $hud, $msg);
    const $hint = el('div', {
      style: 'text-align:center;color:#dbeafe;font-weight:800;margin:10px 0;line-height:1.6;width:100%'
    }, '👆 Press and drag to aim. Release to shoot the harpoon!');

    App.setScreen([el('div', { class: 'hud' }, $progress, $score), battle.el, $stage, $hint],
      { title: `${App.levelTitle()} | 🏹 Harpoon Fish` });
    App.onCleanup(() => {
      ended = true;
      if (rafId) cancelAnimationFrame(rafId);
      clearTimeout(nextTimer);
    });

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.en}`;
      $score.textContent = `⚔️ Hits: ${correct} / ${battle.bossMaxHp()}`;
      $round.textContent = `Round ${Math.min(correct + 1, battle.bossMaxHp())} / ${battle.bossMaxHp()}`;
    }
    function burst(x, y, color) {
      for (let i = 0; i < 26; i++) {
        const a = Math.random() * 6.28, v = 60 + Math.random() * 180;
        particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: .7, color, r: 2 + Math.random() * 4 });
      }
    }
    function newRound() {
      if (ended) return;
      if (battle.isHeroDead() || battle.isBossDead()) return finish();
      locked = false; harpoon = null; aim = null;
      if (idx + cfg.n > deck.length) deck = deck.concat(shuffle(pool.length ? pool : all));
      const words = deck.slice(idx, idx + cfg.n);
      idx += cfg.n;
      target = words[rand(0, words.length - 1)];
      $promptImg.src = imgSrc(target, imgDir);
      $msg.textContent = '';
      updateHud();
      // 魚道全在上 3/4（下 1/4 y>486 不出現魚，含單字牌）；大隻配上層魚道，間距拉開不擠
      const lanes = words.map((_, i) => words.length === 1 ? 290
        : Math.round(182 + (400 - 182) * i / (words.length - 1)));
      // 魚種表（v269，v270 縮小約 30%，v271 再縮 10%，v277 再縮 25%）：大小有別，大型生物游得慢、小型游得快；每輪抽不重複物種
      const SPECIES = [
        { key: 'harpoon-fish-0', w: 71, h: 53, sp: 1 }, { key: 'harpoon-fish-1', w: 80, h: 59, sp: 1 },
        { key: 'harpoon-fish-2', w: 66, h: 50, sp: 1.1 }, { key: 'harpoon-fish-3', w: 85, h: 64, sp: .95 },
        { key: 'harpoon-fish-4', w: 73, h: 55, sp: 1.05 }, { key: 'harpoon-fish-5', w: 78, h: 59, sp: 1 },
        { key: 'harpoon-seahorse', w: 44, h: 78, sp: .65 }, { key: 'harpoon-puffer', w: 71, h: 58, sp: .85 },
        { key: 'harpoon-jellyfish', w: 71, h: 65, sp: .6 }, { key: 'harpoon-octopus', w: 90, h: 71, sp: .8 },
        { key: 'harpoon-turtle', w: 104, h: 61, sp: .6 }, { key: 'harpoon-tuna', w: 120, h: 65, sp: 1.05 },
        { key: 'harpoon-manta', w: 130, h: 91, sp: .7 }, { key: 'harpoon-shark', w: 137, h: 85, sp: .75 }
      ];
      const species = shuffle(SPECIES.slice()).slice(0, words.length).sort((a, b) => b.h - a.h);
      fish = words.map((w, i) => {
        const s = species[i % species.length];
        const scale = 0.92 + Math.random() * 0.16;
        const fh = Math.round(s.h * scale);
        // 保險夾限：魚身＋單字牌＋上下浮動都不進下 1/4
        const y = Math.min(lanes[i], H * 0.75 - fh / 2 - 52);
        return {
          word: w.w, correct: w === target, x: 95 + Math.random() * (W - 190), y,
          dir: Math.random() < .5 ? 1 : -1, speed: cfg.speed * s.sp * (0.85 + Math.random() * 0.4),
          key: s.key, w: Math.round(s.w * scale), h: fh, phase: Math.random() * 6.28,
          caught: 0, flee: 0, spent: false
        };
      });
      history.push({
        q: 'Look at the picture and spear the fish.',
        ans: target.w,
        tip: (target.def && !/[\u4e00-\u9fff\u3100-\u312f]/.test(target.def)) ? target.def : `The picture shows: ${target.w}.`,
        wrong: false
      });
      App.speakEn('Find the ' + target.w + '!');
    }
    function hitFish(f) {
      if (f.correct) {
        f.caught = 1; locked = true; correct++;
        battle.hitBoss();
        if (App.sfx) App.sfx('good');
        App.confetti(25);
        $msg.textContent = '🎉 ' + target.w + '!';
        burst(f.x, f.y, '#fde047'); burst(f.x, f.y, '#7dd3fc');
        updateHud();
        App.speakEn(target.w + '! Great job!');
        nextTimer = setTimeout(() => {
          if (ended) return;
          if (battle.isHeroDead() || battle.isBossDead()) return finish();
          newRound();
        }, 1500);
      } else if (!f.spent) {
        f.spent = true; f.flee = 1; shake = 8; mistakes++;
        history[history.length - 1].wrong = true;
        battle.hitHero();
        if (App.sfx) App.sfx('bad');
        $msg.textContent = `💨 ${f.word} got away! ${monster.en} hits you -${battle.bossAtk()} ❤️`;
        updateHud();
        App.speakEn('That is ' + f.word + '. Try again!');
        nextTimer = setTimeout(() => {
          if (ended) return;
          if (battle.isHeroDead()) return finish();
          if (!locked) $msg.textContent = '';
        }, 1300);
      } else {
        f.flee = 1;
      }
    }
    function pos(e) {
      const r = cv.getBoundingClientRect();
      return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
    }
    cv.addEventListener('pointerdown', e => {
      if (locked || harpoon || ended) return;
      aim = pos(e);
      try { cv.setPointerCapture(e.pointerId); } catch (_) { /* 不支援就略過 */ }
    });
    cv.addEventListener('pointermove', e => { if (aim) aim = pos(e); });
    cv.addEventListener('pointerup', e => {
      if (!aim || locked || harpoon || ended) { aim = null; return; }
      const p = pos(e), dx = p.x - GUN.x, dy = p.y - GUN.y, len = Math.hypot(dx, dy);
      aim = null;
      if (len < 24 || dy > -30) return; // 只往上射
      harpoon = { x: GUN.x, y: GUN.y - 26, vx: dx / len * 1350, vy: dy / len * 1350, angle: Math.atan2(dy, dx), state: 'fly' };
    });
    cv.addEventListener('pointercancel', () => { aim = null; });

    function drawFish(f, t) {
      const bob = Math.sin(t * 2.4 + f.phase) * 7;
      ctx.save(); ctx.translate(f.x, f.y + bob);
      if (f.caught) ctx.rotate(Math.sin(t * 18) * .25);
      ctx.scale(f.dir < 0 ? 1 : -1, 1); // 圖朝左
      const img = window.svg3dImage ? window.svg3dImage(f.key) : null;
      if (img) ctx.drawImage(img, -f.w / 2, -f.h / 2, f.w, f.h);
      else { ctx.font = '58px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🐟', 0, 0); }
      ctx.restore();
      // 單字牌（白底深字高對比，v271 字再縮 10%）
      ctx.save(); ctx.translate(f.x, f.y + bob + f.h / 2 + 4);
      ctx.font = '900 29px system-ui,sans-serif';
      const tw = ctx.measureText(f.word).width + 32;
      ctx.fillStyle = 'rgba(255,255,255,.95)';
      ctx.strokeStyle = '#0369a1'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(-tw / 2, -5, tw, 41, 20); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0b2a4a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(f.word, 0, 17);
      ctx.restore();
    }
    function drawGun(angle) {
      ctx.save(); ctx.translate(GUN.x, GUN.y); ctx.scale(1.35, 1.35);
      const g = ctx.createLinearGradient(0, 10, 0, 58); g.addColorStop(0, '#f59e0b'); g.addColorStop(1, '#92400e');
      ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(-52, 18, 104, 40, 16); ctx.fill();
      ctx.fillStyle = '#78350f'; ctx.beginPath(); ctx.arc(0, 18, 24, 0, 6.29); ctx.fill();
      ctx.rotate(angle + Math.PI / 2);
      const g2 = ctx.createLinearGradient(-14, 0, 14, 0);
      g2.addColorStop(0, '#475569'); g2.addColorStop(.5, '#e2e8f0'); g2.addColorStop(1, '#334155');
      ctx.fillStyle = g2; ctx.beginPath(); ctx.roundRect(-13, -64, 26, 76, 10); ctx.fill();
      ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.roundRect(-16, -30, 32, 16, 7); ctx.fill();
      ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(0, -52, 7, 0, 6.29); ctx.fill();
      ctx.restore();
    }
    function drawHarpoon(h) {
      ctx.save();
      ctx.strokeStyle = 'rgba(254,249,195,.9)'; ctx.lineWidth = 3; ctx.setLineDash([7, 6]);
      ctx.beginPath(); ctx.moveTo(GUN.x, GUN.y - 10); ctx.lineTo(h.x, h.y); ctx.stroke(); ctx.setLineDash([]);
      ctx.translate(h.x, h.y); ctx.rotate(h.angle); ctx.scale(1.3, 1.3);
      const g = ctx.createLinearGradient(0, -5, 0, 5); g.addColorStop(0, '#f8fafc'); g.addColorStop(1, '#64748b');
      ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(-46, -4, 58, 8, 4); ctx.fill();
      ctx.fillStyle = '#facc15'; ctx.beginPath();
      ctx.moveTo(34, 0); ctx.lineTo(8, -13); ctx.lineTo(14, 0); ctx.lineTo(8, 13); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#b45309'; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
    }
    function frame(ts) {
      if (ended || !cv.isConnected) return;
      const dt = Math.min(.033, (ts - last) / 1000 || 0); last = ts;
      const t = ts / 1000;
      ctx.save();
      if (shake > 0) { ctx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake); shake *= .85; if (shake < .5) shake = 0; }
      const bg = window.svg3dImage ? window.svg3dImage('harpoon-bg') : null;
      if (bg) { // cover 裁切填滿寬1:高0.9，不拉伸變形
        const sc = Math.max(W / bg.width, H / bg.height), sw = W / sc, sh = H / sc;
        ctx.drawImage(bg, (bg.width - sw) / 2, (bg.height - sh) / 2, sw, sh, 0, 0, W, H);
      }
      else { ctx.fillStyle = '#075985'; ctx.fillRect(0, 0, W, H); }
      ctx.fillStyle = 'rgba(255,255,255,.35)';
      bubbles.forEach(b => {
        b.y -= b.s * dt;
        if (b.y < -10) { b.y = H + 10; b.x = Math.random() * W; }
        ctx.beginPath(); ctx.arc(b.x + Math.sin(t + b.r) * 4, b.y, b.r, 0, 6.29); ctx.fill();
      });
      fish.forEach(f => {
        const edge = f.w / 2 + 8;
        if (f.caught) { f.y += (GUN.y - 90 - f.y) * dt * 3.2; f.x += (GUN.x - f.x) * dt * 3.2; }
        else {
          f.x += f.dir * f.speed * (f.flee ? 3.2 : 1) * dt;
          if (f.x > W - edge) { f.x = W - edge; f.dir = -1; }
          if (f.x < edge) { f.x = edge; f.dir = 1; }
          if (f.flee && Math.abs(f.x - (f.dir > 0 ? W - edge : edge)) < 4) f.flee = 0;
        }
      });
      // 大隻先畫、小隻後畫蓋在上面，單字牌不被大魚遮住
      fish.slice().sort((a, b) => b.w - a.w).forEach(f => drawFish(f, t));
      let angle = -Math.PI / 2;
      if (aim) {
        angle = Math.atan2(aim.y - GUN.y, aim.x - GUN.x);
        ctx.save(); ctx.strokeStyle = 'rgba(253,224,71,.95)'; ctx.lineWidth = 4; ctx.setLineDash([12, 10]);
        ctx.beginPath(); ctx.moveTo(GUN.x, GUN.y - 26);
        ctx.lineTo(GUN.x + Math.cos(angle) * 560, GUN.y - 26 + Math.sin(angle) * 560); ctx.stroke(); ctx.restore();
      }
      if (harpoon) {
        const h = harpoon;
        if (h.state === 'fly') {
          h.x += h.vx * dt; h.y += h.vy * dt;
          let hit = null;
          for (const f of fish.slice().sort((a, b) => a.w - b.w)) { // 小隻優先判定
            // v277 魚縮小 25% 後判定框給一點寬容，小孩才不會覺得射不中
            if (!f.caught && Math.abs(h.x - f.x) < f.w / 2 + 12 && Math.abs(h.y - f.y) < f.h / 2 + 18) { hit = f; break; }
          }
          if (hit) { h.state = 'back'; hitFish(hit); }
          else if (h.x < -30 || h.x > W + 30 || h.y < -30) h.state = 'back';
        } else {
          const dx = GUN.x - h.x, dy = (GUN.y - 26) - h.y, len = Math.hypot(dx, dy);
          if (len < 26) harpoon = null;
          else { h.x += dx / len * 1500 * dt; h.y += dy / len * 1500 * dt; h.angle = Math.atan2(dy, dx); }
        }
        if (harpoon) drawHarpoon(h);
        angle = h.angle;
      }
      drawGun(angle);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt;
        if (p.life <= 0) { particles.splice(i, 1); continue; }
        ctx.globalAlpha = Math.max(0, p.life / .7); ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill(); ctx.globalAlpha = 1;
      }
      ctx.restore();
      rafId = requestAnimationFrame(frame);
    }
    function finish() {
      if (ended) return;
      ended = true;
      if (rafId) cancelAnimationFrame(rafId);
      clearTimeout(nextTimer);
      const lost = battle.isHeroDead();
      const { extra, modal } = App.buildQuizReview(history, '🏹 Harpoon Fish Review');
      App.showResult({
        emoji: lost ? '💀' : '🏆',
        title: lost ? `Defeated by LV.${monster.tier} ${monster.en}!`
                    : `Harpoon Master! LV.${monster.tier} ${monster.en} Defeated!`,
        score: `${correct} / ${battle.bossMaxHp()} fish speared (${mistakes} misses, ${battle.heroHp()} ❤️ left)`,
        won: !lost, tier: monster.tier, monsterName: monster.en, perfect: battle.isPerfect(),
        retry: startHarpoonFish, retryLabel: '🔁 Play Again', menuLabel: '🎮 Other Games',
        extra, modal
      });
    }

    updateHud();
    newRound();
    rafId = requestAnimationFrame(frame);
  }

  /* ==================== Color Race 近似色同場排除＋顏色名重播 ====================
     賽車本體以 group 排除同場顏色（js/math.js），但原 group 分太細：
     NAVY(blue) 與 INDIGO(indigo)、BROWN(brown) 與 MAROON(red) 等近似色會同場。
     在此依色系家族重分 group（同家族不同場），確保三車道肉眼一眼可分。
     點跑馬燈可重播顏色名（原本唸一次就沒了，聽漏只能猜）。 */
  const COLOR_FAMILY = {
    RED: 'redpink', SCARLET: 'redpink', CRIMSON: 'redpink', RUBY: 'redpink',
    MAROON: 'redpink', BROWN: 'redpink', ROSE: 'redpink', PINK: 'redpink',
    CORAL: 'redpink', MAGENTA: 'redpink',
    ORANGE: 'orangeyellow', GOLD: 'orangeyellow', AMBER: 'orangeyellow', YELLOW: 'orangeyellow',
    GREEN: 'greenteal', EMERALD: 'greenteal', LIME: 'greenteal', OLIVE: 'greenteal',
    MINT: 'greenteal', TEAL: 'greenteal', JADE: 'greenteal',
    BLUE: 'bluecyan', AZURE: 'bluecyan', SAPPHIRE: 'bluecyan', NAVY: 'bluecyan',
    INDIGO: 'bluecyan', CYAN: 'bluecyan', AQUA: 'bluecyan', TURQUOISE: 'bluecyan',
    CHARCOAL: 'bluecyan',
    PURPLE: 'purplegray', VIOLET: 'purplegray', PLUM: 'purplegray', GRAY: 'purplegray',
    WHITE: 'lightneutral', IVORY: 'lightneutral', BEIGE: 'lightneutral', PEACH: 'lightneutral',
    KHAKI: 'lightneutral', TAN: 'lightneutral', SILVER: 'lightneutral',
    LAVENDER: 'lightneutral', LILAC: 'lightneutral',
    BLACK: 'black'
  };
  (window.RACE_COLORS || []).forEach(c => {
    if (COLOR_FAMILY[c.name]) c.group = COLOR_FAMILY[c.name];
  });
  document.addEventListener('click', (e) => {
    const m = e.target && e.target.closest && e.target.closest('.race-marquee');
    if (!m) return;
    const hit = (m.textContent || '').match(/🎨\s*([A-Z]+)/);
    if (hit) {
      m.style.cursor = 'pointer';
      App.speakEn(hit[1].toLowerCase());
    }
  });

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
  App.games.phonicsSpell = { start: startPhonicsSpell, buildBank: buildPhonicsSpellBank, zyMap: psZyMap, firstLetterOptions: psFirstLetterOptions, makeTiles: psMakeTiles };
  App.games.enRoleplay = { start: startEnRoleplay, buildBank: buildRoleplayBank, zyMap: rpZyMap, kTexts: RP_K_TEXTS };
  App.games.harpoonFish = { start: startHarpoonFish };
})();
