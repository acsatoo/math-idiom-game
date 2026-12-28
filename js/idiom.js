/* 成語：看圖猜成語、成語填空 */
(function () {
  const { el, rand, shuffle, sample, rubyWord, rubyChar } = App;
  const ROUND = 10;

  /* ---------- 部首極速賽車題庫修正（題庫在 data-race-extra.js、引擎在 math.js，
     本批只改語文檔，故在載入時就地修正 window.RADICAL_DATA；之後可整段搬回題庫檔） ----------
     原題庫有 22 題把同一部首的變體同時放正解與陷阱（如熱：正解灬／陷阱火、
     飯：正解食／陷阱飠、神：正解示／陷阱礻），孩子選了字裡實際出現的形反而被判錯；
     貓、睡還把整個字放進部首門。修正原則：正解一律用字裡實際出現的形
     （飠／礻／衤／糹／訁…，與既有的氵／扌／忄／亻／犭／灬一致），
     陷阱不得是正解的同部首變體、不得是題目字本身。 */
  (function fixRadicalData() {
    const data = window.RADICAL_DATA;
    if (!data) return;
    // [正解（實際形）, 陷阱, 提示]
    const FIX = {
      '熱': ['灬', ['日', '土', '木'], '「熱」底下的四點是「灬」（火）。'],
      '照': ['灬', ['日', '口', '月'], '「照」底下的四點是「灬」（火）。'],
      '貓': ['犭', ['苗', '草', '牛'], '「貓」是動物，部首是「犭」（犬）。'],
      '狗': ['犭', ['句', '口', '牛'], '「狗」是動物，部首是「犭」（犬）。'],
      '狐': ['犭', ['瓜', '牛', '羊'], '「狐」狸的部首是「犭」（犬）。'],
      '狼': ['犭', ['良', '虎', '羊'], '「狼」的部首是「犭」（犬）。'],
      '紅': ['糹', ['工', '氵', '巾'], '「紅」左邊是「糹」（糸）。'],
      '綠': ['糹', ['艹', '木', '水'], '「綠」左邊是「糹」（糸）。'],
      '紙': ['糹', ['木', '氏', '巾'], '「紙」在教育部標準歸「糸」部，左邊寫作「糹」。'],
      '飯': ['飠', ['米', '口', '反'], '白「飯」左邊是「飠」（食）。'],
      '餅': ['飠', ['米', '麥', '并'], '「餅」乾左邊是「飠」（食）。'],
      '館': ['飠', ['宀', '屋', '官'], '餐「館」左邊是「飠」（食）。'],
      '話': ['訁', ['口', '舌', '人'], '說「話」左邊是「訁」（言）。'],
      '說': ['訁', ['口', '兄', '人'], '「說」話左邊是「訁」（言）。'],
      '讀': ['訁', ['口', '目', '書'], '「讀」書左邊是「訁」（言）。'],
      '請': ['訁', ['口', '青', '人'], '「請」左邊是「訁」（言）。'],
      '謝': ['訁', ['口', '射', '身'], '感「謝」左邊是「訁」（言）。'],
      '悶': ['心', ['門', '口', '目'], '「悶」在心裡，部首是「心」部，不是門部！'],
      '睡': ['目', ['垂', '毛', '人'], '「睡」覺閉上眼睛，部首是「目」部！'],
      '禮': ['礻', ['豊', '衤', '口'], '「禮」左邊是「礻」（示），不是「衤」（衣）！'],
      '神': ['礻', ['申', '衤', '田'], '「神」左邊是「礻」（示）。'],
      '福': ['礻', ['畐', '衤', '口'], '「福」左邊是「礻」（示），別和「衤」（衣）搞混！'],
      '祝': ['礻', ['兄', '衤', '口'], '「祝」左邊是「礻」（示）。'],
      '襯': ['衤', ['親', '礻', '木'], '「襯」衫是衣服，左邊是「衤」（衣）。'],
      '被': ['衤', ['皮', '礻', '木'], '棉「被」左邊是「衤」（衣）。'],
      '褲': ['衤', ['庫', '礻', '車'], '「褲」左邊是「衤」（衣）。'],
      '裙': ['衤', ['君', '礻', '口'], '「裙」左邊是「衤」（衣）。'],
      '襪': ['衤', ['蔑', '礻', '艹'], '「襪」左邊是「衤」（衣）。'],
      '初': ['衤', ['刀', '礻', '力'], '最「初」左邊是「衤」（衣）（裁衣服的開始）！'],
      '辯': ['訁', ['辛', '口', '瓜'], '「辯」論要用語言，左邊是「訁」（言）！'],
      '辮': ['糹', ['辛', '髮', '巾'], '「辮」子像絲線，左邊是「糹」（糸）！']
    };
    // 同部首變體組：陷阱只要與正解同組就剔除（保底，防題庫日後又混入）
    const VARIANTS = [
      ['氵', '水'], ['扌', '手'], ['忄', '心'], ['灬', '火'], ['艹', '艸', '草'],
      ['訁', '言'], ['亻', '人'], ['犭', '犬'], ['糹', '糸'], ['飠', '食'],
      ['礻', '示'], ['衤', '衣'], ['釒', '金'], ['刂', '刀'], ['疒', '病'], ['辶', '辵']
    ];
    const variantOf = (r) => VARIANTS.find(g => g.includes(r)) || [r];
    ['g12', 'g3'].forEach(lv => {
      (data[lv] || []).forEach(q => {
        const fix = FIX[q[0]];
        if (fix) { q[1] = fix[0]; q[2] = fix[1].slice(); q[3] = fix[2]; }
        const same = variantOf(q[1]);
        q[2] = [...new Set((q[2] || []).filter(t => t !== q[0] && !same.includes(t)))];
      });
    });
  })();

  // 6 字成語（如百聞不如一見）放進選項時縮字，避免擠爆按鈕
  const idiomOptStyle = (item) =>
    [...item.w].length > 4 ? 'font-size:clamp(1.05rem,4.5vw,1.5rem)' : null;

  function pool() {
    const k = window.IDIOMS_K || [];
    const g3 = window.IDIOMS_G3 || [];
    if (App.state.level === 'k') return k;
    if (App.state.level === 'g12') return k.concat(g3.slice(0, 50));
    return k.concat(g3);
  }

  // 一輪共用流程：隨機出現一隻怪獸，一路出題打到怪獸或騎士倒下為止
  function runRound({ name, poolItems, render, retry, speakOnDone = true, delayMs = null }) {
    let idx = 0, correct = 0, timeoutId = null;
    const wrong = [];
    let deck = App.smartShuffle('idiom_' + name, poolItems);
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
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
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
          const btn = el('button', { class: 'opt idiom', style: idiomOptStyle(o), 'data-lens-wrong': o.w !== item.w ? '1' : '0' }, rubyWord(o.w, o.z));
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
          // 珊珊／Vic：隨機挖一個字（6 字成語如百聞不如一見也挖得到後兩字），干擾字取自其他成語
          b = rand(0, chars.length - 1);
          const answer = { ch: chars[b], zy: item.z[b] };
          const seen = new Set(chars); // 避免出現同一成語裡的字
          const distract = [];
          for (const o of shuffle(all)) {
            const j = rand(0, [...o.w].length - 1);
            const ch = o.w[j];
            if (seen.has(ch)) continue;
            seen.add(ch);
            distract.push({ ch, zy: o.z[j] });
            if (distract.length === 3) break;
          }
          options = shuffle([answer, ...distract]);
        }

        // 6 字成語格子縮小排成一列，不折成兩排
        const boxStyle = chars.length > 4
          ? 'width:min(15vw,84px);height:min(19vw,96px);font-size:clamp(1.35rem,5.5vw,2rem)' : null;
        const boxes = chars.map((ch, i) =>
          i === b
            ? el('div', { class: 'ch blank', style: boxStyle }, '？')
            : el('div', { class: 'ch', style: boxStyle }, rubyChar(ch, item.z[i])));

        $body.appendChild(el('div', { class: 'text3d-banner blank-banner', html: window.svg3dImg ? window.svg3dImg('blank-owl', 'blank-owl-img') + window.svg3dImg('blank-stone', 'blank-stone-img') : '' }));
        const card = el('div', { class: 'question-card blank-3d-card' },
          App.speakBtn(() => (level === 'k' ? item.w : '提示：' + item.m)),
          el('div', { class: 'prompt' }, level === 'k' ? '聽一聽 🔊，缺了哪一個字？' : '缺了哪一個字？'),
          el('div', { class: 'idiom-line' }, boxes),
          level === 'g3' ? el('div', { class: 'prompt', style: 'margin-top:14px' }, '💡 ' + item.m) : null);
        $body.appendChild(card);

        const $opts = el('div', { class: 'options blank-opts' });
        options.forEach(o => {
          const btn = el('button', { class: 'opt', 'data-lens-wrong': o.ch !== chars[b] ? '1' : '0' },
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
          ? el('div', { class: 'meaning-q scroll-q' }, item.m)
          : el('div', { class: 'idiom-big scroll-q', style: [...item.w].length > 4 ? 'font-size:clamp(1.7rem,7.5vw,2.6rem)' : null }, rubyWord(item.w, item.z));

        $body.appendChild(el('div', { class: 'text3d-banner', html: window.svg3dImg ? window.svg3dImg('meaning-bg', 'text3d-bg-img') + window.svg3dImg('meaning-plaque', 'text3d-prop-img left') + window.svg3dImg('meaning-scroll', 'text3d-prop-img right wide') : '' }));
        $body.appendChild(el('div', { class: 'question-card meaning-3d-card' },
          App.speakBtn(() => (askIdiom ? item.m : item.w)),
          el('div', { class: 'prompt' }, promptText),
          mainNode));

        const $opts = el('div', { class: askIdiom ? 'options meaning-opts' : 'options meaning-grid meaning-opts' });
        options.forEach(o => {
          const btn = askIdiom
            ? el('button', { class: 'opt idiom', style: idiomOptStyle(o), 'data-lens-wrong': o.w !== item.w ? '1' : '0' }, rubyWord(o.w, o.z))
            : el('button', { class: 'opt meaning-opt', 'data-lens-wrong': o.w !== item.w ? '1' : '0' }, o.m);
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
        const $sentence = el('div', { class: 'sentence-q book-q' },
          parts[0], $blank, parts.slice(1).join('____'));

        $body.appendChild(el('div', { class: 'text3d-banner', html: window.svg3dImg ? window.svg3dImg('context-bg', 'text3d-bg-img') : '' }));
        $body.appendChild(el('div', { class: 'question-card context-3d-card' },
          App.speakBtn(() => item.s.replace('____', '，什麼，')),
          el('div', { class: 'prompt' }, '空格處應該填哪一個成語？'),
          $sentence));

        const $opts = el('div', { class: 'options meaning-opts' });
        options.forEach(o => {
          const btn = el('button', { class: 'opt idiom', style: idiomOptStyle(o), 'data-lens-wrong': o.w !== item.w ? '1' : '0' }, rubyWord(o.w, o.z));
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

  /* ---------- 4. 成語方格尋寶（三年級 10×10） ---------- */
  function startSearch() {
    const SIZE = 10;
    const all4 = pool().filter(item => item.w && item.w.length === 4);
    const battle = App.createBattle({ capBossHp: 12 });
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
    let dragMode = true;
    let startPick = null;
    let dragging = false;
    let dragStart = null;
    let dragCells = [];
    let endTimer = null;
    const ATTACK_SEC = 18;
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
        }, rubyChar(cell.ch, cell.zy));
        cellNodes[r][c] = node;
        $grid.appendChild(node);
      }
    }

    const $gridWrap = el('div', {
      class: `ws-grid-wrap size-${SIZE}` + (dragMode ? ' drag-mode' : '')
    }, $svg, $grid);
    const $scroll = el('div', { class: 'ws-scroll' },
      el('div', { class: 'search-banner', html: window.svg3dImg ? window.svg3dImg('search-bg', 'search-bg-img') + window.svg3dImg('search-magnifier', 'search-mag-img') + window.svg3dImg('search-treasure', 'search-treasure-img') : '' }),
      $gridWrap);

    function drawCapsule(layer, r0, c0, r1, c1, color, isPreview) {
      const x1 = c0 * 100 + 50, y1 = r0 * 100 + 50;
      const x2 = c1 * 100 + 50, y2 = r1 * 100 + 50;
      if (!isPreview) {
        layer.appendChild(svgEl('line', {
          x1, y1, x2, y2,
          stroke: '#1b2230', 'stroke-width': 88, 'stroke-linecap': 'round', opacity: '0.55'
        }));
      }
      layer.appendChild(svgEl('line', {
        x1, y1, x2, y2,
        stroke: color,
        'stroke-width': isPreview ? 72 : 74,
        'stroke-linecap': 'round',
        opacity: isPreview ? '0.9' : '0.96'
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
        }, rubyWord(match.item.w, match.item.z));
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

    const $modeBtn = el('button', {
      class: 'pill-btn',
      onclick: () => {
        dragMode = !dragMode;
        clearSelection();
        clearStartPick();
        $gridWrap.classList.toggle('drag-mode', dragMode);
        $modeBtn.textContent = dragMode ? '✏️ 劃線模式' : '👆 點頭尾模式';
        setToast(dragMode
          ? '✏️ 劃線模式：按住第 1 個字往右或往下拖曳 4 格！'
          : '👆 點頭尾模式：點第 1 字再點第 4 字即可圈選！');
      }
    }, '✏️ 劃線模式');

    const $toolbar = el('div', { class: 'ws-toolbar' },
      el('div', { class: 'ws-toolbar-group' }, $hintBtn, $modeBtn),
      el('div', { class: 'ws-tip' }, '10×10 橫＋直尋寶・18 秒蓄力')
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
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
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

  /* ---------- 5. 青蛙過河（Ollie 專屬：純語音播 2 次，跳上大注音荷葉） ---------- */
  function startFrogRiver() {
    /* v238 青蛙/荷葉保底 SVG 已移除（3D 圖 frog-data） */
    const CROC_SVG = window.svg3dImg('croc','croc-3d');

    const level = App.state.level;
    const isK = level === 'k';
    const isG3 = level === 'g3';
    const showZhuyin = isK;
    const optsPerRow = isK ? 3 : 4;
    const speakCount = isG3 ? 1 : 2;
    const speakRate = isK
      ? (App.getSpeechRate ? App.getSpeechRate('frogK', 0.78) : 0.78)
      : (isG3
        ? (App.getSpeechRate ? App.getSpeechRate('frogG3', 0.96) : 0.96)
        : (App.getSpeechRate ? App.getSpeechRate('frogG12', 0.88) : 0.88));
    // 難度分級：Ollie 用基礎；珊珊加 50 題進階；Vic 優先使用 IDIOMS_G3 進階成語
    // 河面固定 4 排，只出 4 字成語（6 字的百聞不如一見不進青蛙池，免得只跳前 4 字）
    const only4 = (arr) => (arr || []).filter(it => [...it.w].length === 4);
    const kItems = only4(window.IDIOMS_K);
    const g3Items = only4(window.IDIOMS_G3);
    const items = isK ? kItems : (isG3 ? g3Items.concat(kItems) : kItems.concat(g3Items.slice(0, 50)));
    const initialPool = isG3 && g3Items.length ? g3Items : items;
    let deck = App.smartShuffle('frogRiver', initialPool);
    let idx = 0, correct = 0, nextTimer = null, speakTimer = null, speakGen = 0;
    const wrong = [];

    const battle = App.createBattle();
    const monster = battle.monster();
    const $progress = el('div', { class: 'chip', style: 'padding:4px 12px;font-size:.95rem' });
    const $score = el('div', { class: 'chip', style: 'padding:4px 12px;font-size:.95rem' });
    const $body = el('div');

    // 版面同屏：第一排荷葉＋起點青蛙原本在折線下，整頁壓縮（戰場／聽題卡／河面）
    // 讓 hud＋戰場＋聽題卡＋整條河在手機一屏內看完，不用捲動才找得到第一排。
    battle.el.style.cssText += ';margin-bottom:8px;padding-top:6px;padding-bottom:6px';
    const $field = battle.el.querySelector('.battle-field');
    if ($field) {
      $field.style.height = '56px';
      $field.querySelectorAll('.fighter').forEach(f => { f.style.width = '52px'; f.style.height = '62px'; });
      const $gp = $field.querySelector('.gp-svg-wrap');
      if ($gp) { $gp.style.width = '56px'; $gp.style.height = '56px'; }
    }

    App.setScreen([el('div', { class: 'hud', style: 'margin-bottom:8px' }, $progress, $score), battle.el, $body],
      { title: `${App.levelTitle()}｜青蛙過河` });

    function stopSpeech() {
      speakGen++;
      clearTimeout(speakTimer);
      if (window.speechSynthesis) window.speechSynthesis.cancel();
    }

    App.onCleanup(() => {
      clearTimeout(nextTimer);
      stopSpeech();
    });

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $score.textContent = `🐸 跳過 ${correct} / ${battle.bossMaxHp()} 關`;
    }

    // 播放語音（Ollie/珊珊 2 次，Vic 進階 1 次，不顯示題目文字）
    function speakPrompt(text, $card, $sub) {
      stopSpeech();
      const myGen = speakGen;
      const synth = window.speechSynthesis;
      if (!synth) {
        $sub.textContent = '（此瀏覽器不支援語音播放）';
        return;
      }

      const voices = synth.getVoices();
      const zhVoice =
        voices.find(v => /zh[-_]TW/i.test(v.lang)) ||
        voices.find(v => /zh[-_](HK|Hant)/i.test(v.lang)) ||
        voices.find(v => /^zh/i.test(v.lang)) || null;

      function sayOnce(round, onDone) {
        if (myGen !== speakGen) return;
        $card.classList.add('speaking');
        $sub.textContent = speakCount === 1
          ? '🗣️ 正在唸題目，仔細聽喔...'
          : (round === 1 ? '🗣️ 正在唸第 1 次，仔細聽喔...' : '🗣️ 正在唸第 2 次，仔細聽喔...');
        synth.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = zhVoice ? zhVoice.lang : 'zh-TW';
        if (zhVoice) u.voice = zhVoice;
        u.rate = speakRate;
        let finished = false;
        const done = () => {
          if (finished || myGen !== speakGen) return;
          finished = true;
          clearTimeout(speakTimer);
          onDone();
        };
        u.onend = done;
        u.onerror = done;
        synth.speak(u);
        // 安全保底：避免部分行動裝置沒觸發 onend
        speakTimer = setTimeout(done, 2600);
      }

      const finishMsg = speakCount === 1
        ? '🐸 聽完了！點一片荷葉跳過去吧（點這裡可再聽 1 次）'
        : '🐸 聽完了！點一片荷葉跳過去吧（點這裡可再聽 2 次）';

      if (speakCount === 1) {
        sayOnce(1, () => {
          if (myGen !== speakGen) return;
          $card.classList.remove('speaking');
          $sub.textContent = finishMsg;
        });
      } else {
        sayOnce(1, () => {
          if (myGen !== speakGen) return;
          speakTimer = setTimeout(() => {
            sayOnce(2, () => {
              if (myGen !== speakGen) return;
              $card.classList.remove('speaking');
              $sub.textContent = finishMsg;
            });
          }, 550);
        });
      }
    }

    // 收集題庫單字＋注音，用來產生每一步的干擾荷葉（Vic 優先挑同音／同聲母字提高難度）
    const allChars = [];
    const byZy = new Map();
    const byInit = new Map();
    const seenChar = new Set();
    items.forEach(it => {
      const zys = Array.isArray(it.z) ? it.z : [];
      [...it.w].forEach((ch, i) => {
        const zy = zys[i] || '';
        if (seenChar.has(ch)) return;
        seenChar.add(ch);
        const entry = { ch, zy };
        allChars.push(entry);
        if (zy) {
          const baseZy = zy.replace(/[ˊˇˋ˙]/g, '');
          if (!byZy.has(baseZy)) byZy.set(baseZy, []);
          byZy.get(baseZy).push(entry);
          const init = baseZy.charAt(0);
          if (!byInit.has(init)) byInit.set(init, []);
          byInit.get(init).push(entry);
        }
      });
    });

    function pickDistractors(target) {
      const need = optsPerRow - 1;
      const usedCh = new Set([target.ch]);
      const out = [];
      const addFrom = (arr) => {
        for (const cand of shuffle(arr)) {
          if (out.length >= need) break;
          if (!usedCh.has(cand.ch)) {
            usedCh.add(cand.ch);
            out.push(cand);
          }
        }
      };
      if (isG3 && target.zy) {
        const baseZy = target.zy.replace(/[ˊˇˋ˙]/g, '');
        if (byZy.has(baseZy)) addFrom(byZy.get(baseZy));
        if (out.length < need && byInit.has(baseZy.charAt(0))) addFrom(byInit.get(baseZy.charAt(0)));
      }
      if (out.length < need) addFrom(allChars);
      return out;
    }

    function show() {
      clearTimeout(nextTimer);
      stopSpeech();
      if (battle.isHeroDead() || battle.isBossDead()) return finish();
      if (idx >= deck.length) deck = deck.concat(shuffle(initialPool));
      updateHud();
      $body.innerHTML = '';
      window.scrollTo(0, 0);

      const item = deck[idx];
      const chars = [...item.w];
      const zys = Array.isArray(item.z) ? item.z : [];
      let stepIdx = 0; // 0 = 最下方第 1 排 ... 3 = 最上方第 4 排
      let missedThisIdiom = false;
      let finishedRound = false;

      // 副標原本棕字（#6e4500）壓在深藍玻璃卡上看不清，改亮黃高對比
      const $listenSub = el('div', { class: 'frog-listen-sub', style: 'color:#ffe9a8;font-size:.9rem;font-weight:900;text-shadow:0 1px 2px rgba(0,0,0,.6)' }, '🗣️ 準備唸題目...');
      const $listenCard = el('button', {
        class: 'frog-listen-card',
        style: 'padding:8px 12px;margin-bottom:8px;gap:10px',
        onclick: () => speakPrompt(item.w, $listenCard, $listenSub)
      },
        el('div', { class: 'frog-listen-ico', style: 'font-size:1.9rem' }, '🔊'),
        el('div', { class: 'frog-listen-text' },
          el('div', { class: 'frog-listen-title', style: 'font-size:1.02rem' },
            isK ? '聽語音，從下往上連跳 4 排荷葉過河！'
              : (isG3 ? '無注音進階！聽 1 次語音，躲開同音陷阱跳過河！' : '無注音挑戰！聽語音，從 4×4 荷葉中跳過河！')),
          $listenSub
        )
      );

      const BANK_TOP_SVG = window.svg3dImg('bank-top','frog-bank-svg bank-3d');

      const BANK_BOTTOM_SVG = window.svg3dImg('bank-bottom','frog-bank-svg bank-3d');

      const $goal = el('div', { class: 'frog-goal', style: 'height:40px' },
        el('div', { html: BANK_TOP_SVG }),
        el('span', { class: 'frog-sign', style: 'margin:6px 0 0 8px;padding:2px 9px;font-size:.82rem' }, '🏁 終點對岸')
      );
      const $bank = el('div', { class: 'frog-bank', style: 'height:40px' },
        el('div', { html: BANK_BOTTOM_SVG }),
        el('span', { class: 'frog-sign', style: 'margin:0 0 6px 8px;padding:2px 9px;font-size:.82rem' }, '🚩 起點岸邊')
      );
      const $frog = el('div', { class: 'frog-hero', style: 'width:54px;height:74px' }, el('img', { class: 'frog-hero-img', src: 'data:image/webp;base64,' + (window.FROG_IMAGE_DATA || {}).frog, alt: '青蛙' }));
      const $board = el('div', { class: 'frog-board', style: 'gap:5px;padding:6px 8px' });
      const $fb = el('div');

      const $river = el('div', { class: 'frog-river' },
        el('div', { class: 'frog-ripples', 'aria-hidden': 'true' }),
        $goal,
        $board,
        $bank,
        $frog
      );

      let lastSafeEl = $bank;
      function moveFrogTo(targetEl) {
        const rRect = $river.getBoundingClientRect();
        const tRect = targetEl.getBoundingClientRect();
        const fw = $frog.offsetWidth || 60;
        const fh = $frog.offsetHeight || 60;
        const x = (tRect.left - rRect.left) + (tRect.width - fw) / 2;
        const y = (tRect.top - rRect.top) + (tRect.height - fh) / 2;
        $frog.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
        const img = $frog.querySelector('.frog-hero-img');
        if (img && img.animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          img.animate([
            { transform: 'translateY(0) scale(1,1)' },
            { transform: 'translateY(-46px) scale(0.94,1.08)', offset: 0.45 },
            { transform: 'translateY(0) scale(1.08,0.9)', offset: 0.82 },
            { transform: 'translateY(0) scale(1,1)' }
          ], { duration: 440, easing: 'cubic-bezier(.22,1,.36,1)' });
        }
        const splash = el('div', { class: 'frog-splash', 'aria-hidden': 'true' });
        splash.style.left = (x + fw / 2) + 'px';
        splash.style.top = (y + fh - 8) + 'px';
        $river.appendChild(splash);
        setTimeout(() => splash.remove(), 750);
      }

      // 同時產生 4 排 × (3 或 4) 片荷葉（畫面由上到下為第 4 排 → 第 3 排 → 第 2 排 → 第 1 排）
      const rowNodes = [];
      for (let step = 3; step >= 0; step--) {
        const target = { ch: chars[step], zy: zys[step] || '' };
        const distractors = pickDistractors(target);
        const options = shuffle([target, ...distractors]);
        const $row = el('div', { class: optsPerRow === 4 ? 'frog-row cols-4' : 'frog-row', style: 'padding:2px 4px;gap:6px' });

        options.forEach((opt, colIdx) => {
          const pad = el('button', {
            class: 'lily-pad',
            // 同屏壓縮：荷葉高度縮小但保留 ≥56px 點按面，字級維持大而清楚
            style: optsPerRow === 4
              ? 'min-height:56px;font-size:1.45rem;padding:4px 2px'
              : 'min-height:62px;font-size:1.65rem;padding:4px 2px'
          },
            el('span', { class: 'pad-bg pad-v' + ((step + colIdx) % 4) }, el('img', { class: 'pad-img', src: 'data:image/webp;base64,' + (window.FROG_IMAGE_DATA || {}).lily, alt: '' })),
            el('span', { class: 'pad-label' }, showZhuyin ? rubyChar(opt.ch, opt.zy) : opt.ch)
          );
          pad.addEventListener('click', () => {
            if (finishedRound || step !== stepIdx || pad.disabled) return;
            const right = opt.ch === target.ch;

            if (right) {
              pad.classList.add('correct');
              [...$row.children].forEach(p => (p.disabled = true));
              lastSafeEl = pad;
              moveFrogTo(pad);
              App.sfx('good');

              stepIdx++;
              syncRows();

              if (stepIdx < 4 && battle.boostPig) battle.boostPig();

              if (stepIdx >= 4) {
                finishedRound = true;
                stopSpeech();
                $listenCard.classList.remove('speaking');
                correct++;
                battle.hitBoss();
                App.confetti(28);
                updateHud();
                setTimeout(() => { moveFrogTo($goal); $frog.classList.add('celebrate'); }, 360);

                const goNext = () => {
                  if (battle.isHeroDead() || battle.isBossDead()) return finish();
                  idx++; show();
                };
                $fb.innerHTML = '';
                $fb.appendChild(el('div', { class: 'feedback good' },
                  '🐸 成功跳過 4 排荷葉上岸了！',
                  el('span', { style: 'font-size:1.6rem' }, showZhuyin ? rubyWord(item.w, item.z) : item.w),
                  el('div', { style: 'margin-top:10px' },
                    el('button', { class: 'pill-btn on', onclick: goNext },
                      (battle.isHeroDead() || battle.isBossDead()) ? '查看結果 ▶' : '下一條河 ▶'))
                ));
                nextTimer = setTimeout(goNext, 2100);
              }
            } else {
              // 跳錯荷葉：青蛙跳過去立刻被衝出的鱷魚吃掉！
              pad.disabled = true;
              pad.classList.add('sink');
              moveFrogTo(pad);
              pad.appendChild(el('div', { class: 'croc-pop' },
                el('div', { html: CROC_SVG }),
                el('div', { class: 'croc-tag' }, '🐊 被鱷魚吃掉了！')
              ));
              $frog.classList.add('eaten');
              if (!missedThisIdiom) {
                missedThisIdiom = true;
                wrong.push(item);
              }
              battle.hitHero();
              updateHud();
              $fb.innerHTML = '';
              $fb.appendChild(el('div', { class: 'feedback bad' },
                `🐊 啊呀！跳錯荷葉被鱷魚吃掉了！扣 ${battle.bossAtk()} ❤️（再試試看這排別片荷葉！）`));

              if (battle.isHeroDead()) {
                finishedRound = true;
                stopSpeech();
                rowNodes.forEach(r => [...r.children].forEach(p => (p.disabled = true)));
                nextTimer = setTimeout(finish, 1100);
              } else {
                setTimeout(() => {
                  if (finishedRound) return;
                  $frog.classList.remove('eaten');
                  moveFrogTo(lastSafeEl);
                }, 750);
              }
            }
          });
          $row.appendChild(pad);
        });

        rowNodes[step] = $row;
        $board.appendChild($row);
      }

      function syncRows() {
        for (let s = 0; s < 4; s++) {
          const r = rowNodes[s];
          r.classList.toggle('row-done', s < stepIdx);
          r.classList.toggle('row-active', s === stepIdx);
          r.classList.toggle('row-future', s > stepIdx);
          [...r.children].forEach(p => {
            if (s !== stepIdx) p.disabled = true;
            else if (!p.classList.contains('sink') && !p.classList.contains('correct')) p.disabled = false;
          });
        }
      }

      $body.appendChild($listenCard);
      $body.appendChild($river);
      $body.appendChild($fb);

      syncRows();
      requestAnimationFrame(() => moveFrogTo($bank));
      // 一進入題目就自動播放語音
      speakPrompt(item.w, $listenCard, $listenSub);
    }

    function buildWrongModal() {
      const list = el('div', { class: 'review-list' },
        wrong.map(item =>
          el('div', { class: 'review-item' },
            el('div', { class: 'review-head' },
              el('span', { class: 'review-word' }, showZhuyin ? rubyWord(item.w, item.z) : item.w),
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
          el('h3', { class: 'modal-title' }, `🐸 沒跳過的成語小複習（${wrong.length} 題）`),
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
      stopSpeech();
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '🐊', title: `小青蛙被鱷魚吃掉了！` }
        : { emoji: '🏆', title: `青蛙成功過河！打倒 LV.${monster.tier} ${monster.zh}！` };
      let modal = null, extra = null;
      if (wrong.length > 0) {
        modal = buildWrongModal();
        extra = el('div', { style: 'margin-bottom:18px' },
          el('button', {
            class: 'pill-btn on',
            onclick: () => { modal.hidden = false; }
          }, `📖 查看沒跳過的 ${wrong.length} 個成語`)
        );
      }
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `跳過 ${correct} / ${battle.bossMaxHp()} 片荷葉・剩餘血量 ${battle.heroHp()} ❤️`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: startFrogRiver, extra, modal
      });
    }

    show();
  }

  /* ---------- 6. 挑錯字達人（Vic 專屬：點出句子中的錯字並在旁邊顯現正字） ---------- */
  function startTypoHunt() {
    const rawItems = window.TYPO_SENTENCES || [];
    const PUNCT_RE = /[，。！？、；：「」『』（）—…,.!?]/;

    function parseItem(it) {
      const m = it.s.match(/^(.*)〔(.)〕(.*)$/);
      if (!m) return null;
      const before = [...m[1]];
      const badChar = m[2];
      const after = [...m[3]];
      return {
        chars: before.concat([badChar], after),
        badIdx: before.length,
        bad: it.bad || badChar,
        fix: it.fix,
        note: it.note || '',
        plain: m[1] + badChar + m[3]
      };
    }

    const items = rawItems.map(parseItem).filter(Boolean);
    let deck = App.smartShuffle('typoHunt', items);
    let idx = 0, correct = 0, mistakes = 0, nextTimer = null;
    const wrong = [];

    const battle = App.createBattle();
    const monster = battle.monster();
    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $body = el('div');

    App.setScreen([el('div', { class: 'hud' }, $progress, $score), battle.el, $body],
      { title: `${App.levelTitle()}｜挑錯字達人` });
    App.onCleanup(() => clearTimeout(nextTimer));

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $score.textContent = `🧐 抓出 ${correct} / ${battle.bossMaxHp()} 字`;
    }

    function show() {
      clearTimeout(nextTimer);
      if (battle.isHeroDead() || battle.isBossDead()) return finish();
      if (idx >= deck.length) deck = deck.concat(shuffle(items));
      updateHud();
      $body.innerHTML = '';
      window.scrollTo(0, 0);

      const item = deck[idx];
      let solved = false;
      let missedThis = false;

      const $sentence = el('div', { class: 'typo-sentence' });
      const $fb = el('div');

      const $card = el('div', { class: 'card typo-card typo-3d-card' },
        el('div', { class: 'typo-head', html: window.svg3dImg ? window.svg3dImg('typo-mascot', 'typo-mascot-img') : '' },
          el('div', { class: 'typo-badge' }, '🧐 點出句子裡「用錯的字」')),
        $sentence,
        el('div', { class: 'typo-hint' }, '找到錯字後，旁邊會顯示正確的字喔！')
      );

      item.chars.forEach((ch, i) => {
        if (PUNCT_RE.test(ch)) {
          $sentence.appendChild(el('span', { class: 'typo-punct' }, ch));
          return;
        }
        const $unit = el('span', { class: 'typo-unit' });
        const $btn = el('button', { class: 'typo-char' }, ch);
        $unit.appendChild($btn);

        $btn.addEventListener('click', () => {
          if (solved || $btn.disabled) return;
          if (i === item.badIdx) {
            solved = true;
            correct++;
            $btn.classList.add('bad-found');
            $btn.disabled = true;
            // 在錯字正旁邊跳出正確的字！
            const $fixBadge = el('span', { class: 'typo-fix-badge' },
              el('span', { class: 'typo-arrow' }, '→'),
              el('span', { class: 'typo-fix-char' }, item.fix)
            );
            $unit.appendChild($fixBadge);
            // 停用其他字
            $sentence.querySelectorAll('.typo-char').forEach(b => { b.disabled = true; });

            battle.hitBoss();
            App.confetti(24);
            updateHud();

            const isDone = battle.isHeroDead() || battle.isBossDead();
            const goNext = () => {
              if (isDone) return finish();
              idx++;
              show();
            };

            $fb.innerHTML = '';
            $fb.appendChild(el('div', { class: 'feedback good typo-result-box' },
              el('div', { class: 'typo-result-head' }, `🎉 答對了！「${item.bad}」應改成「${item.fix}」`),
              item.note ? el('div', { class: 'typo-note' }, `💡 ${item.note}`) : null,
              el('button', {
                class: isDone ? 'geom-next-btn finish-mode typo-next-btn' : 'geom-next-btn typo-next-btn',
                onclick: goNext
              }, isDone ? '🏆 看結算' : '下一題 ➡️')
            ));
          } else {
            mistakes++;
            if (!missedThis) {
              missedThis = true;
              wrong.push(item);
            }
            $btn.classList.add('wrong-tap');
            $btn.disabled = true;
            battle.hitHero();
            updateHud();

            $fb.innerHTML = '';
            $fb.appendChild(el('div', { class: 'feedback bad' },
              `😅 「${ch}」沒有用錯喔！被 ${monster.zh} 咬一口 (-${battle.bossAtk()} ❤️)，再找找看！`));

            if (battle.isHeroDead()) {
              solved = true;
              $sentence.querySelectorAll('.typo-char').forEach(b => { b.disabled = true; });
              nextTimer = setTimeout(finish, 1100);
            }
          }
        });

        $sentence.appendChild($unit);
      });

      $body.append($card, $fb);
    }

    function buildWrongModal() {
      const list = el('div', { class: 'review-list' },
        wrong.map(item =>
          el('div', { class: 'review-item is-wrong' },
            el('div', { class: 'review-head' },
              el('span', { class: 'review-badge bad' }, '❌ 曾答錯'),
              el('span', { class: 'review-word' }, `${item.bad} → ${item.fix}`)
            ),
            el('div', { class: 'review-meaning' }, item.plain),
            item.note ? el('div', { class: 'typo-review-note' }, `💡 ${item.note}`) : null
          )
        )
      );
      const backdrop = el('div', { class: 'modal-backdrop' },
        el('div', { class: 'modal-box', onclick: (e) => e.stopPropagation() },
          el('h3', { class: 'modal-title' }, `🧐 容易看漏的錯字小複習（${wrong.length} 題）`),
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
        : { emoji: '🏆', title: `錯字剋星！打倒 LV.${monster.tier} ${monster.zh}！` };
      let modal = null, extra = null;
      if (wrong.length > 0) {
        modal = buildWrongModal();
        extra = el('div', { style: 'margin-bottom:18px' },
          el('button', {
            class: 'pill-btn on',
            onclick: () => { modal.hidden = false; }
          }, `📖 查看錯過的 ${wrong.length} 題解析`)
        );
      }
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `抓出 ${correct} / ${battle.bossMaxHp()} 個錯字（點錯 ${mistakes} 次・剩餘 ${battle.heroHp()} ❤️）`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: startTypoHunt, extra, modal
      });
    }

    show();
  }

  /* ==================== 閱讀理解小偵探 ====================
     你是小偵探，在故事裡找線索：讀（或聽）短文，點句子可以朗讀並標記線索，
     用線索回答問題攻擊怪獸。放大鏡道具會直接高亮正確的線索句。
     題庫格式：[標題, [句子...], [ [問題, 選項, 正解, 線索句索引, 解析, 題型], ... ]]
     Ollie 選項為 [emoji, 名稱] 圖卡；珊珊／Vic 選項為文字。
     題幹與標題不出現正解文字（答案只藏在故事線索裡）。 */
  // 本遊戲補字注音（zyK／zyHard 未收的字＋破音字校正：和ㄏㄜˊ、數ㄕㄨˋ、倒ㄉㄠˇ）
  const READING_ZY_EXTRA = {
    '和':'ㄏㄜˊ','數':'ㄕㄨˋ','倒':'ㄉㄠˇ',
    '明':'ㄇㄧㄥˊ','踢':'ㄊㄧ','回':'ㄏㄨㄟˊ','摸':'ㄇㄛ','線':'ㄒㄧㄢˋ','索':'ㄙㄨㄛˇ','第':'ㄉㄧˋ','句':'ㄐㄩˋ','華':'ㄏㄨㄚˊ','什':'ㄕㄣˊ','麼':'ㄇㄜ˙','牽':'ㄑㄧㄢ','濕':'ㄕ','蔬':'ㄕㄨ','先':'ㄒㄧㄢ','貝':'ㄅㄟˋ','殼':'ㄎㄜˊ','浪':'ㄌㄤˋ','輕':'ㄑㄧㄥ','灘':'ㄊㄢ','螃':'ㄆㄤˊ','蟹':'ㄒㄧㄝˋ','鬧':'ㄋㄠˋ','酸':'ㄙㄨㄢ','淇':'ㄑㄧˊ','淋':'ㄌㄧㄣˊ','圈':'ㄑㄩㄢ','館':'ㄍㄨㄢˇ','玲':'ㄌㄧㄥˊ','伸':'ㄕㄣ','猴':'ㄏㄡˊ','傑':'ㄐㄧㄝˊ','澆':'ㄐㄧㄠ','顧':'ㄍㄨˋ','員':'ㄩㄢˊ','付':'ㄈㄨˋ','錢':'ㄑㄧㄢˊ','溪':'ㄒㄧ','味':'ㄨㄟˋ','檸':'ㄋㄧㄥˊ','檬':'ㄇㄥˊ','箏':'ㄓㄥ','像':'ㄒㄧㄤˋ','覺':'ㄐㄩㄝˊ','攤':'ㄊㄢ','雪':'ㄒㄩㄝˇ','聲':'ㄕㄥ','釣':'ㄉㄧㄠˋ','鈴':'ㄌㄧㄥˊ','薯':'ㄕㄨˇ','瓢':'ㄆㄧㄠˊ','東':'ㄉㄨㄥ','洞':'ㄉㄨㄥˋ','暗':'ㄢˋ',
    '期':'ㄑㄧ','六':'ㄌㄧㄡˋ','芸':'ㄩㄣˊ','譜':'ㄆㄨˇ','蝸':'ㄨㄛ','晶':'ㄐㄧㄥ','碰':'ㄆㄥˋ','怎':'ㄗㄣˇ','牠':'ㄊㄚ','嬤':'ㄇㄚˋ','椒':'ㄐㄧㄠ','庭':'ㄊㄧㄥˊ','拔':'ㄅㄚˊ','捷':'ㄐㄧㄝˊ','扶':'ㄈㄨˊ','位':'ㄨㄟˋ','治':'ㄓˋ','博':'ㄅㄛˊ','自':'ㄗˋ','己':'ㄐㄧˇ','貌':'ㄇㄠˋ','糰':'ㄊㄨㄢˊ','琪':'ㄑㄧˊ','棉':'ㄇㄧㄢˊ','樣':'ㄧㄤˋ','暑':'ㄕㄨˇ','墾':'ㄎㄣˇ','丁':'ㄉㄧㄥ','醒':'ㄒㄧㄥˇ','垃':'ㄌㄜˋ','圾':'ㄙㄜˋ','丟':'ㄉㄧㄡ','喵':'ㄇㄧㄠ','鄰':'ㄌㄧㄣˊ','居':'ㄐㄩ','伯':'ㄅㄛˊ','主':'ㄓㄨˇ','懷':'ㄏㄨㄞˊ','參':'ㄘㄢ','加':'ㄐㄧㄚ','步':'ㄅㄨˋ','雖':'ㄙㄨㄟ','終':'ㄓㄨㄥ','繩':'ㄕㄥˊ','因':'ㄧㄣ','颱':'ㄊㄞˊ','翔':'ㄒㄧㄤˊ','跌':'ㄉㄧㄝˊ','膝':'ㄒㄧ','痛':'ㄊㄨㄥˋ','休':'ㄒㄧㄡ','息':'ㄒㄧˊ','繼':'ㄐㄧˋ','續':'ㄒㄩˋ','哭':'ㄎㄨ','操':'ㄘㄠ','乘':'ㄔㄥˊ','築':'ㄓㄨˊ','巢':'ㄔㄠˊ','搖':'ㄧㄠˊ','為':'ㄨㄟˋ','怕':'ㄆㄚˋ','至':'ㄓˋ','糯':'ㄋㄨㄛˋ','揉':'ㄖㄡˊ','成':'ㄔㄥˊ','浮':'ㄈㄨˊ','芝':'ㄓ','麻':'ㄇㄚˊ','沉':'ㄔㄣˊ','底':'ㄉㄧˇ','形':'ㄒㄧㄥˊ','經':'ㄐㄧㄥ','田':'ㄊㄧㄢˊ','等':'ㄉㄥˇ','倫':'ㄌㄨㄣˊ','屑':'ㄒㄧㄝˋ','班':'ㄅㄢ','身':'ㄕㄣ','體':'ㄊㄧˇ','糬':'ㄕㄨˇ','臭':'ㄔㄡˋ','蔥':'ㄘㄨㄥ','炸':'ㄓㄚˋ','所':'ㄙㄨㄛˇ','芬':'ㄈㄣ','錯':'ㄘㄨㄛˋ','鐘':'ㄓㄨㄥ','辣':'ㄌㄚˋ','觀':'ㄍㄨㄢ','局':'ㄐㄩˊ','介':'ㄐㄧㄝˋ','紹':'ㄕㄠˋ','警':'ㄐㄧㄥˇ','應':'ㄧㄥ','該':'ㄍㄞ','佑':'ㄧㄡˋ','排':'ㄆㄞˊ','岸':'ㄢˋ','餵':'ㄨㄟˋ','壓':'ㄧㄚ','扁':'ㄅㄧㄢˇ','寶':'ㄅㄠˇ','特':'ㄊㄜˋ','理':'ㄌㄧˇ','燒':'ㄕㄠ','踩':'ㄘㄞˇ',
    '修':'ㄒㄧㄡ','已':'ㄧˇ','附':'ㄈㄨˋ','近':'ㄐㄧㄣˋ','壞':'ㄏㄨㄞˋ','總':'ㄗㄨㄥˇ','檢':'ㄐㄧㄢˇ','查':'ㄔㄚˊ','胎':'ㄊㄞ','希':'ㄒㄧ','望':'ㄨㄤˋ','費':'ㄈㄟˋ','吵':'ㄔㄠˇ','確':'ㄑㄩㄝˋ','表':'ㄅㄧㄠˇ','論':'ㄌㄨㄣˋ','題':'ㄊㄧˊ','注':'ㄓㄨˋ','意':'ㄧˋ','越':'ㄩㄝˋ','趕':'ㄍㄢˇ','改':'ㄍㄞˇ','旨':'ㄓˇ','里':'ㄌㄧˇ','淡':'ㄉㄢˋ','哲':'ㄓㄜˊ','許':'ㄒㄩˇ','塑':'ㄙㄨˋ','活':'ㄏㄨㄛˊ','月':'ㄩㄝˋ','傷':'ㄕㄤ','害':'ㄏㄞˋ','而':'ㄦˊ','連':'ㄌㄧㄢˊ','環':'ㄏㄨㄢˊ','境':'ㄐㄧㄥˋ','辦':'ㄅㄢˋ','忘':'ㄨㄤˋ','涵':'ㄏㄢˊ','見':'ㄐㄧㄢˋ','並':'ㄅㄧㄥˋ','證':'ㄓㄥˋ','補':'ㄅㄨˇ','誠':'ㄔㄥˊ','訴':'ㄙㄨˋ','藉':'ㄐㄧㄝˋ','誤':'ㄨˋ','慣':'ㄍㄨㄢˋ','難':'ㄋㄢˊ','持':'ㄔˊ','肯':'ㄎㄣˇ','傍':'ㄅㄤˋ','熟':'ㄕㄨˊ','搓':'ㄘㄨㄛ','伍':'ㄨˇ','隔':'ㄍㄜˊ','壁':'ㄅㄧˋ','周':'ㄓㄡ','剛':'ㄍㄤ','認':'ㄖㄣˋ','辛':'ㄒㄧㄣ','苦':'ㄎㄨˇ','植':'ㄓˊ','柏':'ㄅㄞˇ','挖':'ㄨㄚ','填':'ㄊㄧㄢˊ','光':'ㄍㄨㄤ','沃':'ㄨㄛˋ','施':'ㄕ','命':'ㄇㄧㄥˋ','較':'ㄐㄧㄠˋ','耐':'ㄋㄞˋ','志':'ㄓˋ','陳':'ㄔㄣˊ','頁':'ㄧㄝˋ','黏':'ㄋㄧㄢˊ','者':'ㄓㄜˇ','責':'ㄗㄜˊ','閱':'ㄩㄝˋ','萱':'ㄒㄩㄢ','半':'ㄅㄢˋ','絆':'ㄅㄢˋ','飽':'ㄅㄠˇ','穩':'ㄨㄣˇ','充':'ㄔㄨㄥ','換':'ㄏㄨㄢˋ','其':'ㄑㄧˊ','適':'ㄕˋ','助':'ㄓㄨˋ','易':'ㄧˋ','鳳':'ㄈㄥˋ','梨':'ㄌㄧˊ','酥':'ㄙㄨ','傅':'ㄈㄨˋ','齊':'ㄑㄧˊ','聊':'ㄌㄧㄠˊ','速':'ㄙㄨˋ','品':'ㄆㄧㄣˇ','質':'ㄓˊ','虎':'ㄏㄨˇ','夠':'ㄍㄡˋ','傳':'ㄔㄨㄢˊ','承':'ㄔㄥˊ','灣':'ㄨㄢ','產':'ㄔㄢˇ','久':'ㄐㄧㄡˇ','迷':'ㄇㄧˊ','屋':'ㄨ','簷':'ㄧㄢˊ','散':'ㄙㄢˋ','知':'ㄓ','識':'ㄕˋ','尋':'ㄒㄩㄣˊ','啟':'ㄑㄧˇ','級':'ㄐㄧˊ','同':'ㄊㄨㄥˊ','討':'ㄊㄠˇ','貴':'ㄍㄨㄟˋ','係':'ㄒㄧˋ','式':'ㄕˋ','庫':'ㄎㄨˋ','筋':'ㄐㄧㄣ','功':'ㄍㄨㄥ','設':'ㄕㄜˋ','未':'ㄨㄟˋ','享':'ㄒㄧㄤˇ','鼓':'ㄍㄨˇ','勵':'ㄌㄧˋ','努':'ㄋㄨˇ','存':'ㄘㄨㄣˊ','堅':'ㄐㄧㄢ','固':'ㄍㄨˋ','講':'ㄐㄧㄤˇ','彤':'ㄊㄨㄥˊ','雄':'ㄒㄩㄥˊ','往':'ㄨㄤˇ','揮':'ㄏㄨㄟ','德':'ㄉㄜˊ','念':'ㄋㄧㄢˋ','繞':'ㄖㄠˋ','社':'ㄕㄜˋ','區':'ㄑㄩ','欄':'ㄌㄢˊ','慌':'ㄏㄨㄤ','楚':'ㄔㄨˇ','互':'ㄏㄨˋ','展':'ㄓㄢˇ','問':'ㄨㄣˋ','懂':'ㄉㄨㄥˇ','悉':'ㄒㄧˊ','景':'ㄐㄧㄥˇ','豔':'ㄧㄢˋ','引':'ㄧㄣˇ','共':'ㄍㄨㄥˋ','鳴':'ㄇㄧㄥˊ','厲':'ㄌㄧˋ','負':'ㄈㄨˋ','恢':'ㄏㄨㄟ','復':'ㄈㄨˋ','育':'ㄩˋ','困':'ㄎㄨㄣˋ','團':'ㄊㄨㄢˊ','解':'ㄐㄧㄝˇ','決':'ㄐㄩㄝˋ','算':'ㄙㄨㄢˋ','闆':'ㄅㄢˇ','欣':'ㄒㄧㄣ','賞':'ㄕㄤˇ','宜':'ㄧˊ','勳':'ㄒㄩㄣ','平':'ㄆㄧㄥˊ','糊':'ㄏㄨˊ','醫':'ㄧ','螢':'ㄧㄥˊ','幕':'ㄇㄨˋ','議':'ㄧˋ','亂':'ㄌㄨㄢˋ','指':'ㄓˇ','勢':'ㄕˋ','績':'ㄐㄧ','仍':'ㄖㄥˊ','守':'ㄕㄡˇ','預':'ㄩˋ','化':'ㄏㄨㄚˋ','柔':'ㄖㄡˊ','滷':'ㄌㄨˇ','凱':'ㄎㄞˇ','肚':'ㄉㄨˋ','咕':'ㄍㄨ','嚕':'ㄌㄨ','些':'ㄒㄧㄝ','受':'ㄕㄡˋ','煩':'ㄈㄢˊ','郊':'ㄐㄧㄠ','喊':'ㄏㄢˇ','累':'ㄌㄟˋ','亭':'ㄊㄧㄥˊ','弄':'ㄋㄨㄥˋ','髒':'ㄗㄤ','汗':'ㄏㄢˋ','基':'ㄐㄧ','邀':'ㄧㄠ','羞':'ㄒㄧㄡ','融':'ㄖㄨㄥˊ','入':'ㄖㄨˋ','趣':'ㄑㄩˋ',
    '待':'ㄉㄞˋ','留':'ㄌㄧㄡˊ','陪':'ㄆㄟˊ','偵':'ㄓㄣ','探':'ㄊㄢˋ','藏':'ㄘㄤˋ','某':'ㄇㄡˇ','推':'ㄊㄨㄟ','破':'ㄆㄛˋ','案':'ㄢˋ','只':'ㄓˇ','向':'ㄒㄧㄤˋ',
    '摺':'ㄓㄜˊ','沖':'ㄔㄨㄥ','綿':'ㄇㄧㄢˊ','敲':'ㄑㄧㄠ','玻':'ㄅㄛ','璃':'ㄌㄧˊ','虹':'ㄏㄨㄥˊ','裹':'ㄍㄨㄛˇ','煙':'ㄧㄢ',
    '拌':'ㄅㄢˋ','捏':'ㄋㄧㄝ','狀':'ㄓㄨㄤˋ','尖':'ㄐㄧㄢ','歲':'ㄙㄨㄟˋ','擠':'ㄐㄧˇ','膏':'ㄍㄠ','量':'ㄌㄧㄤˋ','廊':'ㄌㄤˊ','翅':'ㄔˋ','膀':'ㄅㄤˇ','獸':'ㄕㄡˋ','織':'ㄓ','蔭':'ㄧㄣˋ','址':'ㄓˇ','值':'ㄓˊ','飼':'ㄙˋ',
    /* v299 長文續寫補字 */
    '答':'ㄉㄚ','窪':'ㄨㄚ','急':'ㄐㄧˊ','嚼':'ㄐㄧㄠˊ','拾':'ㄕˊ','印':'ㄧㄣˋ','靜':'ㄐㄧㄥˋ','翻':'ㄈㄢ','杆':'ㄍㄢ','離':'ㄌㄧˊ','乖':'ㄍㄨㄞ','嚇':'ㄒㄧㄚˋ','閉':'ㄅㄧˋ','悄':'ㄑㄧㄠˇ','願':'ㄩㄢˋ','茸':'ㄖㄨㄥˊ','晃':'ㄏㄨㄤˋ','抬':'ㄊㄞˊ','拉':'ㄌㄚ','退':'ㄊㄨㄟˋ','降':'ㄐㄧㄤˋ','左':'ㄗㄨㄛˇ','勇':'ㄩㄥˇ','敢':'ㄍㄢˇ','抽':'ㄔㄡ','屜':'ㄊㄧˋ','覆':'ㄈㄨˋ','遞':'ㄉㄧˋ','嗡':'ㄨㄥ','隨':'ㄙㄨㄟˊ','摘':'ㄓㄞ','攪':'ㄐㄧㄠˇ','剩':'ㄕㄥˋ','溜':'ㄌㄧㄡ','曲':'ㄑㄩˇ','遍':'ㄅㄧㄢˋ','哈':'ㄏㄚ','欠':'ㄑㄧㄢˋ','甩':'ㄕㄨㄞˇ','泥':'ㄋㄧˊ','失':'ㄕ',
    '躺':'ㄊㄤˇ','映':'ㄧㄥˋ','瞇':'ㄇㄧ','移':'ㄧˊ','曬':'ㄕㄞˋ','沾':'ㄓㄢ','晾':'ㄌㄧㄤˋ','枕':'ㄓㄣˇ','趁':'ㄔㄣˋ','墊':'ㄉㄧㄢˋ','啞':'ㄧㄚˇ','逛':'ㄍㄨㄤˋ','戶':'ㄏㄨˋ','段':'ㄉㄨㄢˋ','興':'ㄒㄧㄥˋ','握':'ㄨㄛˋ','煞':'ㄕㄚ','棄':'ㄑㄧˋ','櫃':'ㄍㄨㄟˋ','抖':'ㄉㄡˇ','蓬':'ㄆㄥˊ','槽':'ㄘㄠˊ','刺':'ㄘˋ','專':'ㄓㄨㄢ','約':'ㄩㄝ','遇':'ㄩˋ','災':'ㄗㄞ','求':'ㄑㄧㄡˊ','逃':'ㄊㄠˊ','慶':'ㄑㄧㄥˋ','祝':'ㄓㄨˋ','波':'ㄅㄛ','紋':'ㄨㄣˊ','類':'ㄌㄟˋ','驟':'ㄓㄡˋ','試':'ㄕˋ','淺':'ㄑㄧㄢˇ','漱':'ㄕㄨˋ','兄':'ㄒㄩㄥ','倆':'ㄌㄧㄚˇ','渴':'ㄎㄜˇ','置':'ㄓˋ','省':'ㄕㄥˇ'
  };

  const READING_RAW = {
    k: [
      ['公園的早上', ['小明在公園踢球。', '球滾到樹下，一隻小狗把球叼回來。', '小明摸摸小狗，說謝謝。',
        '小狗搖搖尾巴，在草地上跑來跑去。', '小明把球輕輕丟出去，又慢慢跑去撿。', '太陽照在身上，暖暖的好舒服。',
        '公園裡有小鳥在樹上唱歌。', '媽媽坐在椅子上，笑著看小明玩。', '玩累了，小明喝了一口水休息。',
        '回家前，他跟小狗揮揮手說再見。'],
        [['誰把球叼回來？', [['🐶', '小狗'], ['🐱', '小貓'], ['🐰', '小兔']], '小狗', 1, '線索在第二句：小狗把球叼回來。', '聽故事選圖片']]],
      ['早餐店', ['媽媽帶小華去早餐店。', '小華喝豆漿，吃了一個蛋餅。', '吃完他把盤子放好。',
        '老闆笑著跟他們說早安。', '店裡香香的，有好多人排隊。', '小華坐在小椅子上慢慢吃。',
        '媽媽提醒他，吃東西不要太快。', '他吃完以後，嘴巴擦得乾乾淨淨。', '走出店門，太陽已經升起來了。',
        '小華牽著媽媽的手，開心去上學。'],
        [['小華喝了什麼？', [['🥛', '豆漿'], ['🧃', '果汁'], ['🍵', '熱茶']], '豆漿', 1, '線索在第二句：小華喝的是豆漿。', '聽故事選圖片']]],
      ['下雨天', ['天空下起雨。', '姐姐打開黃色雨傘，牽著弟弟走回家。', '他們的鞋子沒有濕。',
        '雨點打在傘上，發出滴答滴答的聲音。', '弟弟緊緊牽著姐姐的手。', '路上有一灘一灘的小水窪。',
        '他們慢慢走，小心不要滑倒。', '到家以後，姐姐把傘放在門口。', '媽媽拿毛巾幫他們擦擦手。',
        '窗外的雨還在輕輕地下著。'],
        [['姐姐打開什麼？', [['☂️', '雨傘'], ['🧢', '帽子'], ['🎈', '氣球']], '雨傘', 1, '線索在第二句：姐姐打開黃色雨傘。', '聽故事選圖片']]],
      ['菜市場', ['奶奶去菜市場買菜。', '她買了紅紅的番茄和綠綠的青菜。', '回家煮湯給大家喝。',
        '市場裡好熱鬧，大家都在買東西。', '賣菜的阿姨笑著跟奶奶打招呼。', '奶奶把菜放進袋子裡提好。',
        '她慢慢走回家，一點也不急。', '到家以後，她先把菜洗乾淨。', '廚房裡慢慢飄出香香的味道。',
        '全家人圍在一起，喝得好開心。'],
        [['奶奶買了什麼紅紅的蔬菜？', [['🍅', '番茄'], ['🥒', '小黃瓜'], ['🍆', '茄子']], '番茄', 1, '線索在第二句：紅紅的是番茄。', '聽故事選圖片']]],
      ['學校午餐', ['今天午餐有白飯和玉米湯。', '小安先洗手，再坐下來吃飯。', '他吃得乾乾淨淨。',
        '老師說，吃飯的時候要慢慢嚼。', '小安拿好湯匙，一口一口吃。', '旁邊的同學也吃得很認真。',
        '吃完以後，他把碗放回籃子裡。', '他還用衛生紙擦擦嘴巴。', '午餐時間結束，大家一起收拾桌子。',
        '小安覺得肚子飽飽的，好有力氣。'],
        [['小安吃飯前先做什麼？', [['🧼', '洗手'], ['🪥', '刷牙'], ['👟', '穿鞋']], '洗手', 1, '線索在第二句：小安先洗手，再吃飯。', '聽故事選圖片']]],
      ['海邊玩沙', ['爸爸帶我們去海邊玩沙。', '我堆了一座城堡，妹妹撿到貝殼。', '海浪輕輕拍著沙灘。',
        '城堡的門口插了一面小旗子。', '爸爸在旁邊幫我們拍照。', '海風吹過來，涼涼的好舒服。',
        '我們在沙灘上留下小小的腳印。', '玩累了，大家坐在傘下休息。', '媽媽拿出水來，讓我們慢慢喝。',
        '回家前，我們把玩具都收進袋子。'],
        [['妹妹撿到什麼？', [['🐚', '貝殼'], ['🪨', '石頭'], ['🦀', '螃蟹']], '貝殼', 1, '線索在第二句：妹妹撿到貝殼。', '聽故事選圖片']]],
      ['夜市', ['夜市好熱鬧。', '哥哥買了一串糖葫蘆，甜甜酸酸的。', '我喝了一杯冬瓜茶。',
        '夜市的燈一閃一閃，好漂亮。', '到處都有香香的味道。', '哥哥牽著我，慢慢往前走。',
        '路邊有人在玩丟圈圈的遊戲。', '我們站在旁邊看，開心得拍手。', '媽媽提醒我們，不要走太遠。',
        '回家路上，我還在想夜市的熱鬧。'],
        [['哥哥買了什麼甜甜的點心？', [['🍡', '糖葫蘆'], ['🍦', '冰淇淋'], ['🍩', '甜甜圈']], '糖葫蘆', 1, '線索在第二句：哥哥買了糖葫蘆。', '聽故事選圖片']]],
      ['圖書館', ['小玲在圖書館看故事書。', '書裡有一隻會飛的龍。', '她看完把書放回書架。',
        '圖書館裡安安靜靜的。', '大家都小小聲地說話。', '小玲坐在窗邊，慢慢翻著書頁。',
        '陽光照進來，桌子亮亮的。', '她又找了一本圖畫書來看。', '看完以後，她把椅子推好。',
        '走出圖書館，她還想著書裡的故事。'],
        [['書裡有什麼會飛的動物？', [['🐉', '龍'], ['🦋', '蝴蝶'], ['🐦', '小鳥']], '龍', 1, '線索在第二句：書裡有一隻會飛的龍。', '聽故事選圖片']]],
      ['動物園', ['動物園裡，長頸鹿伸長脖子吃樹葉。', '猴子在樹上跳來跳去。', '大象用鼻子噴水。',
        '我們站在欄杆外面慢慢看。', '爸爸說，看動物要小小聲。', '猴子爬上爬下，好有精神。',
        '大象的耳朵大大的，扇來扇去。', '太陽有點大，我們躲到樹下休息。', '媽媽拿出水來給大家喝。',
        '離開前，我們跟動物揮揮手說再見。'],
        [['誰伸長脖子吃樹葉？', [['🦒', '長頸鹿'], ['🐒', '猴子'], ['🐘', '大象']], '長頸鹿', 0, '線索在第一句：長頸鹿伸長脖子吃樹葉。', '聽故事選圖片']]],
      ['種花', ['老師給每個人一顆小豆子。', '小傑把豆子種在土裡，每天澆水。', '幾天後，冒出小綠芽。',
        '小綠芽小小的，嫩嫩的。', '小傑每天都去看它長大了沒。', '老師說，植物需要慢慢長大。',
        '過了幾天，葉子變得更大了。', '小傑開心地請同學一起來看。', '大家圍在盆子旁邊，小小聲說話。',
        '他想等它長高，再畫下來給媽媽看。'],
        [['小傑每天做什麼照顧豆子？', [['💧', '澆水'], ['✂️', '剪葉子'], ['🎵', '唱歌']], '澆水', 1, '線索在第二句：小傑每天澆水。', '聽故事選圖片']]],
      ['去外婆家', ['我們搭公車去外婆家。', '公車停下來，司機打開門。', '我跟司機說謝謝。',
        '我們找到位子，乖乖坐好。', '窗外的房子一間一間往後跑。', '媽媽說，快到了，要準備下車。',
        '下車以後，我們慢慢走過馬路。', '外婆站在門口，笑著等我們。', '我跑過去，抱住外婆說我來了。',
        '外婆牽著我的手，走進屋子裡。'],
        [['我們搭什麼去外婆家？', [['🚌', '公車'], ['🚲', '腳踏車'], ['🚂', '火車']], '公車', 0, '線索在第一句：我們搭公車去外婆家。', '聽故事選圖片']]],
      ['便利商店', ['爸爸去便利商店買牛奶。', '店員把牛奶放進袋子。', '爸爸付錢後說謝謝。',
        '店裡亮亮的，東西排得整整齊齊。', '爸爸牽著我的手，慢慢走出去。', '門一開，鈴聲輕輕響了一下。',
        '我們走在回家的路上。', '天快黑了，路燈一盞一盞亮起來。', '到家以後，媽媽把東西放進冰箱。',
        '我幫忙把袋子摺好放起來。'],
        [['爸爸買了什麼？', [['🥛', '牛奶'], ['🍞', '麵包'], ['🍎', '蘋果']], '牛奶', 0, '線索在第一句：爸爸買的是牛奶。', '聽故事選圖片']]],
      ['溪邊', ['我們在溪邊看魚。', '小魚在水裡游來游去。', '青蛙坐在石頭上叫。',
        '溪水清清的，可以看見小石頭。', '我們坐在大石頭旁邊休息。', '風吹過樹葉，沙沙沙地響。',
        '爸爸說，在溪邊要小心慢慢走。', '小魚一下子游到這邊，一下子游到那邊。', '我們小小聲看，怕嚇到牠們。',
        '回家前，我們把垃圾都帶走。'],
        [['誰坐在石頭上叫？', [['🐸', '青蛙'], ['🐟', '小魚'], ['🦆', '鴨子']], '青蛙', 2, '線索在第三句：青蛙坐在石頭上叫。', '聽故事選圖片']]],
      ['生日', ['今天是妹妹的生日。', '媽媽做了一個草莓蛋糕。', '我們唱生日快樂歌。',
        '妹妹穿著漂亮的裙子，笑得好開心。', '桌上放著小小的蠟燭，亮亮的。', '大家拍著手，一起唱著歌。',
        '妹妹閉上眼睛，悄悄許了一個願。', '吹完蠟燭，大家一起拍手歡呼。', '媽媽把蛋糕切成一塊一塊的。',
        '妹妹說，今天是她最開心的一天。'],
        [['蛋糕是什麼口味的？', [['🍓', '草莓'], ['🍫', '巧克力'], ['🍋', '檸檬']], '草莓', 1, '線索在第二句：媽媽做的是草莓蛋糕。', '聽故事選圖片']]],
      ['農場', ['農場裡，母雞生了雞蛋。', '爺爺把雞蛋放進籃子。', '小雞跟在母雞後面。',
        '小雞毛茸茸的，走路搖搖晃晃。', '爺爺慢慢走，小心不要踩到牠們。', '農場裡有青青的草地。',
        '風吹過來，草輕輕地搖。', '我們站在旁邊，靜靜地看。', '爺爺說，要好好照顧小動物。',
        '回家時，天空慢慢變成橘色了。'],
        [['爺爺把什麼放進籃子？', [['🥚', '雞蛋'], ['🍎', '蘋果'], ['🥕', '紅蘿蔔']], '雞蛋', 1, '線索在第二句：爺爺把雞蛋放進籃子。', '聽故事選圖片']]],
      ['草地', ['風好大，哥哥在草地放風箏。', '風箏飛得高高的，像一隻大鳥。', '我在旁邊拍手。',
        '我抬頭看，脖子都酸了。', '哥哥拉著線，慢慢往後退。', '風箏在天上搖來搖去。',
        '草地軟軟的，踩起來好舒服。', '媽媽坐在樹下，笑著看我們。', '風變小了，風箏慢慢降下來。',
        '哥哥把線收好，我們一起回家。'],
        [['哥哥在草地放什麼？', [['🪁', '風箏'], ['🎈', '氣球'], ['🫧', '泡泡']], '風箏', 0, '線索在第一句：哥哥在草地放風箏。', '聽故事選圖片']]],
      ['睡覺前', ['睡覺前，小美去刷牙。', '她刷了上面和下面的牙齒。', '刷完牙，她上床睡覺。',
        '牙刷上有白白的泡泡。', '小美對著鏡子，看看牙齒乾不乾淨。', '媽媽說，牙齒刷乾淨才不會痛。',
        '她把牙刷放好，關上水龍頭。', '房間裡的燈光暖暖的。', '媽媽坐在床邊，陪她說晚安。',
        '小美抱著小熊，慢慢閉上眼睛。'],
        [['小美睡覺前先做什麼？', [['🪥', '刷牙'], ['📖', '看書'], ['🎨', '畫畫']], '刷牙', 0, '線索在第一句：小美睡覺前去刷牙。', '聽故事選圖片']]],
      ['水果攤', ['水果攤有香蕉、蘋果和西瓜。', '媽媽買了大西瓜回家。', '西瓜切開，紅紅的，好甜。',
        '老闆笑著幫忙把西瓜裝進袋子。', '西瓜重重的，媽媽慢慢提回家。', '到家以後，先把西瓜放進冰箱。',
        '冰冰涼涼的，吃起來更舒服。', '大家坐在桌邊，一人拿一塊。', '西瓜的汁甜甜的，流到手上。',
        '吃完以後，我們把手洗乾淨。'],
        [['媽媽買了哪一種大水果？', [['🍉', '西瓜'], ['🍌', '香蕉'], ['🍎', '蘋果']], '西瓜', 1, '線索在第二句：媽媽買了大西瓜。', '聽故事選圖片']]],
      ['山上冬天', ['冬天，山上下雪了。', '我們穿厚外套，堆了一個雪人。', '雪人有紅蘿蔔鼻子。',
        '雪白白的，踩起來軟軟的。', '我們的手冷冷的，趕快搓一搓。', '爸爸幫雪人圍上圍巾。',
        '雪人站在那裡，好像在笑。', '我們站在旁邊，一起拍照。', '山上的風吹過來，涼涼的。',
        '回家前，我們跟雪人說再見。'],
        [['雪人的鼻子是什麼做的？', [['🥕', '紅蘿蔔'], ['🍅', '番茄'], ['🍓', '草莓']], '紅蘿蔔', 2, '線索在第三句：雪人有紅蘿蔔鼻子。', '聽故事選圖片']]],
      ['馬路上', ['消防車開過馬路，聲音好大。', '消防員叔叔去救火。', '大家站在路邊讓消防車先過。',
        '消防車的燈一閃一閃的。', '大家都安安靜靜地等它過去。', '媽媽牽著我的手，站在路邊。',
        '消防車開遠了，聲音慢慢變小。', '我們看好左右，才慢慢過馬路。', '我說，消防員叔叔好勇敢。',
        '媽媽點點頭，說要謝謝他們。'],
        [['消防員叔叔去做什麼？', [['🔥', '救火'], ['🏊', '游泳'], ['🎣', '釣魚']], '救火', 1, '線索在第二句：消防員叔叔去救火。', '聽故事選圖片']]],
      ['送信', ['郵差叔叔騎機車送信。', '他把信放進信箱。', '奶奶收到信，開心地笑了。',
        '奶奶慢慢打開信，戴上眼鏡看。', '信是遠方的家人寫來的。', '她一邊看，一邊笑。',
        '我坐在旁邊，陪奶奶一起看。', '看完以後，奶奶把信收進抽屜。', '她說，明天要寫一封信回覆。',
        '窗外的陽光照進來，暖暖的。'],
        [['郵差叔叔把信放進哪裡？', [['📬', '信箱'], ['🎒', '書包'], ['🧺', '籃子']], '信箱', 1, '線索在第二句：他把信放進信箱。', '聽故事選圖片']]],
      ['路邊點心', ['冬天，路邊有烤地瓜。', '地瓜熱熱的，香香的。', '爸爸買了一個分給我吃。',
        '老闆把地瓜包在紙袋裡。', '爸爸先吹一吹，才遞給我。', '我小小口咬下去，甜甜的。',
        '冬天吃熱熱的東西，身體暖起來。', '我們邊走邊吃，慢慢回家。', '路燈亮著，影子長長的。',
        '到家以後，我還想著那個香味。'],
        [['路邊賣的熱熱點心是什麼？', [['🍠', '地瓜'], ['🌽', '玉米'], ['🥔', '馬鈴薯']], '地瓜', 0, '線索在第一句：路邊有烤地瓜。', '聽故事選圖片']]],
      ['花園', ['花園裡開了好多花。', '一隻蝴蝶停在花上喝花蜜。', '蜜蜂也飛來了。',
        '花有紅的、黃的，也有粉紅的。', '風吹過來，花輕輕地搖。', '蜜蜂嗡嗡嗡，在花旁邊飛來飛去。',
        '我們站在小路邊，靜靜地看。', '媽媽說，不要隨便摘花。', '蝴蝶張開翅膀，慢慢飛走了。',
        '花園裡香香的，讓人好開心。'],
        [['誰停在花上喝花蜜？', [['🦋', '蝴蝶'], ['🐝', '蜜蜂'], ['🐞', '瓢蟲']], '蝴蝶', 1, '線索在第二句：蝴蝶停在花上喝花蜜。', '聽故事選圖片']]],
      ['火車旅行', ['我們搭火車去台東。', '窗外有山和海。', '火車過山洞時，裡面暗暗的。',
        '火車搖搖晃晃，像在唱歌。', '我靠在窗邊，看著外面的風景。', '媽媽拿出水來，讓我慢慢喝。',
        '過了山洞，陽光又照進來。', '遠遠的海，藍藍的好漂亮。', '爸爸說，再坐一下就快到了。',
        '我好期待到台東去玩。'],
        [['火車過哪裡時，裡面暗暗的？', [['🚇', '山洞'], ['🌉', '大橋'], ['🏠', '車站']], '山洞', 2, '線索在第三句：火車過山洞時暗暗的。', '聽故事選圖片']]],
      ['院子裡', ['小兔在院子裡跳來跳去。', '牠吃了一根紅蘿蔔，耳朵動一動。', '吃完牠躲到草叢裡休息。',
        '草叢裡涼涼的，很舒服。', '小兔的耳朵長長的，輕輕動著。', '我們小小聲走過去看牠。',
        '牠的眼睛圓圓的，看著我們。', '媽媽說，不要嚇到小兔子。', '太陽慢慢下山，院子安靜下來。',
        '小兔跳回小屋子裡休息了。'],
        [['小兔吃了什麼？', [['🥕', '紅蘿蔔'], ['🍌', '香蕉'], ['🍎', '蘋果']], '紅蘿蔔', 1, '線索在第二句：小兔吃了一根紅蘿蔔。', '聽故事選圖片']]],
      ['廚房香香的', ['奶奶在廚房煮湯。', '湯裡有玉米和雞蛋，香香的。', '大家一起喝湯，好開心。',
        '奶奶拿著大湯匙，慢慢攪一攪。', '湯熱熱的，大家小小口喝。', '我說，奶奶煮的湯最好喝。',
        '奶奶笑得眼睛都彎起來。', '吃完以後，我幫忙收碗。', '廚房裡還留著香香的味道。',
        '全家人坐在客廳，開心地聊天。'],
        [['湯裡有什麼黃黃的？', [['🌽', '玉米'], ['🍌', '香蕉'], ['🍋', '檸檬']], '玉米', 1, '線索在第二句：湯裡有玉米和雞蛋。', '聽故事選圖片']]],
      ['美術課', ['老師發給大家色紙。', '我摺了一隻紙飛機，弟弟摺了一朵花。', '我們把作品貼在牆上。',
        '牆上的作品五顏六色，好漂亮。', '老師笑著說，大家都做得很好。', '弟弟指著他的花，開心得不得了。',
        '我們把剩下的紙收進盒子裡。', '桌子擦乾淨，教室變得整整齊齊。', '下課以後，我還想再摺一次。',
        '回家我要教媽媽一起摺。'],
        [['我摺了什麼？', [['🛩️', '紙飛機'], ['🌸', '花'], ['⛵', '小船']], '紙飛機', 1, '線索在第二句：我摺了一隻紙飛機。', '聽故事選圖片']]],
      ['出門前', ['媽媽的包包裡有鑰匙和錢包。', '出門前，她拿出太陽眼鏡戴上。', '我們一起去公園玩。',
        '外面的太陽大大的，亮亮的。', '公園裡有好多小朋友在玩。', '我跑去溜滑梯，媽媽在旁邊看。',
        '玩累了，我們坐在樹下休息。', '媽媽拿出水來，讓我慢慢喝。', '風吹過來，涼涼的好舒服。',
        '回家路上，我牽著媽媽的手慢慢走。'],
        [['媽媽戴上什麼出門？', [['🕶️', '太陽眼鏡'], ['🧢', '帽子'], ['🧣', '圍巾']], '太陽眼鏡', 1, '線索在第二句：她拿出太陽眼鏡戴上。', '聽故事選圖片']]],
      ['樹上的家', ['樹上有一個鳥巢。', '鳥媽媽飛回來，餵小鳥吃蟲。', '小鳥張開嘴巴，叫個不停。',
        '小鳥吃飽了，聲音變小了。', '鳥媽媽站在巢邊，守著牠們。', '樹葉輕輕搖，像在唱搖籃曲。',
        '我們站在樹下，抬頭靜靜看。', '爸爸說，不要爬樹去吵牠們。', '天慢慢黑了，小鳥靠在一起睡。',
        '鳥媽媽張開翅膀，保護著寶寶。'],
        [['鳥媽媽餵小鳥吃什麼？', [['🐛', '蟲'], ['🍚', '白飯'], ['🐟', '小魚']], '蟲', 1, '線索在第二句：鳥媽媽餵小鳥吃蟲。', '聽故事選圖片']]],
      ['幫忙洗車', ['爸爸拿水管沖車子。', '我用海綿擦車門，泡泡好多。', '車子變得亮亮的。',
        '泡泡在太陽下閃閃發亮。', '爸爸說，洗車要慢慢來。', '我把車門擦了一遍又一遍。',
        '水沖下去，泡泡都流走了。', '我的鞋子濕了一點點。', '爸爸笑著說，我是小幫手。',
        '洗完以後，我們一起把工具收好。'],
        [['我用什麼擦車門？', [['🧽', '海綿'], ['🧺', '毛巾'], ['🧹', '掃把']], '海綿', 1, '線索在第二句：我用海綿擦車門。', '聽故事選圖片']]],
      ['圓圓的肚子', ['熊貓坐著慢慢咬竹子。', '牠的肚子圓圓的，好可愛。', '大家輕輕看，不敲玻璃。',
        '熊貓的耳朵黑黑的，圓圓的。', '牠慢慢坐著，一點也不急。', '小朋友都小小聲地看。',
        '老師說，要愛護小動物。', '熊貓打了一個大大的哈欠。', '牠抱著肚子，好像想睡覺了。',
        '離開前，我們輕輕跟牠說再見。'],
        [['熊貓在吃什麼？', [['🎋', '竹子'], ['🍌', '香蕉'], ['🍎', '蘋果']], '竹子', 0, '線索在第一句：熊貓坐著慢慢咬竹子。', '聽故事選圖片']]],
      ['下課時間', ['下課了，我們去操場。', '哥哥踢足球，我跳繩。', '鐘響了，我們回教室。',
        '操場上好熱鬧，大家跑來跑去。', '我的繩子甩得呼呼響。', '跳累了，我坐在樹下休息。',
        '哥哥跑過來，陪我一起坐。', '我們喝了一口水，擦擦汗。', '老師站在教室門口，笑著等我們。',
        '回到教室，我們安安靜靜坐好。'],
        [['我在操場做什麼？', [['🪢', '跳繩'], ['⚽', '踢足球'], ['🏀', '打籃球']], '跳繩', 1, '線索在第二句：哥哥踢足球，我跳繩。', '聽故事選圖片']]],
      ['菜園裡', ['奶奶種了南瓜和青菜。', '南瓜長得大大的，藏在葉子下面。', '我幫奶奶提水桶澆水。',
        '水桶有點重，我慢慢提著走。', '奶奶說，澆水要澆在土上。', '葉子綠綠的，看起來好有精神。',
        '菜園裡有泥土的香味。', '蝴蝶飛過來，在花旁邊停一下。', '我們做完事，坐在門口休息。',
        '奶奶摸摸我的頭，說我好棒。'],
        [['什麼藏在葉子下面？', [['🎃', '南瓜'], ['🍉', '西瓜'], ['🍅', '番茄']], '南瓜', 1, '線索在第二句：南瓜藏在葉子下面。', '聽故事選圖片']]],
      ['雨停了', ['雨停了，天空出現彩虹。', '彩虹有紅色、黃色和藍色。', '妹妹指著天空笑了。',
        '地上的水窪亮亮的，像小鏡子。', '妹妹開心地在原地跳了跳。', '空氣涼涼的，好舒服。',
        '樹葉上還掛著小水滴。', '我們慢慢走回家，小心不要滑倒。', '彩虹慢慢變淡，消失在天邊。',
        '妹妹說，下次下雨後還要看彩虹。'],
        [['雨停後，天空出現什麼？', [['🌈', '彩虹'], ['🌙', '月亮'], ['⭐', '星星']], '彩虹', 0, '線索在第一句：天空出現彩虹。', '聽故事選圖片']]],
      ['寄包裹', ['媽媽去郵局寄包裹。', '阿姨把包裹貼上貼紙，放進大箱子。', '媽媽說，包裹要寄給外婆。',
        '包裹包得緊緊的，不會弄壞。', '媽媽在上面寫了地址。', '阿姨笑著說，很快就會送到。',
        '我們走出郵局，外面陽光暖暖的。', '媽媽牽著我的手，慢慢回家。', '我問，包裹什麼時候會到呢？',
        '媽媽說，過幾天就會到了。'],
        [['包裹要寄給誰？', [['👵', '外婆'], ['👴', '爺爺'], ['👩‍🏫', '老師']], '外婆', 2, '線索在第三句：包裹要寄給外婆。', '聽故事選圖片']]],
      ['熱熱的水', ['冬天，我們去泡溫泉。', '水熱熱的，冒著白白的煙。', '泡完以後，身體暖暖的。',
        '我們慢慢走進水裡，不敢太快。', '水輕輕包著身體，好舒服。', '爸爸在旁邊陪著我們。',
        '媽媽提醒說，不要泡太久。', '起來以後，我們把身體擦乾。', '穿好衣服，整個人都暖起來。',
        '回家路上，我覺得好想睡覺。'],
        [['我們去泡什麼？', [['♨️', '溫泉'], ['🏊', '游泳池'], ['🌊', '海水']], '溫泉', 0, '線索在第一句：我們去泡溫泉。', '聽故事選圖片']]]
    ],
    g12: [
      ['借書的一天', ['星期六早上，小芸和媽媽去圖書館。', '她借了一本恐龍故事書，還借了一本畫畫書。', '回家後，她先看恐龍書，看到大恐龍吃樹葉。', '媽媽說，睡覺前可以再看一本。',
        '晚飯後，小芸先洗好澡，換上睡衣。', '她把恐龍書放在書桌上，小心地排整齊。', '睡覺前，她打開畫畫書，慢慢看每一頁。',
        '書裡教她畫大樹、房子和一隻小鳥。', '小芸拿出色筆，照著書上的樣子畫。', '她畫了一隻大恐龍，站在綠綠的樹旁邊。',
        '媽媽走進房間，看了她的畫，笑著點頭。', '小芸把畫夾進書裡，開心地躺下睡覺。', '夢裡，她和大恐龍一起在綠綠的樹林裡慢慢散步，玩得很開心。'],
        [['小芸在哪裡借書？', ['圖書館', '學校', '書店'], '圖書館', 0, '第一句就說了：小芸和媽媽去圖書館借書。', '找線索'],
         ['她回家先看哪一本書？', ['恐龍書', '畫畫書', '食譜書'], '恐龍書', 2, '第三句說她回家先看恐龍書。', '找線索']]],
      ['雨後的公園', ['下午下了一場雨，雨停後，小宇去公園。', '他在草地上看到一隻蝸牛慢慢爬。', '樹葉上還有小水滴，亮晶晶的。', '小宇蹲下來，輕輕看，沒有碰蝸牛。',
        '小宇跟著蝸牛慢慢走，不敢靠得太近。', '蝸牛爬過一片濕濕的葉子，留下一條亮亮的線。', '旁邊有一灘小水，映著藍藍的天空。',
        '小宇站在水邊，看到自己的影子在水裡晃。', '一陣風吹來，樹葉上的水滴掉到他的手上。', '他笑著甩甩手，又回頭看那隻蝸牛。',
        '蝸牛爬進草叢裡，慢慢不見了。', '小宇回家洗手，還把蝸牛畫在圖畫紙上。', '他決定下次下雨後，還要來公園看一看。'],
        [['小宇在草地上看到什麼？', ['蝸牛', '青蛙', '蝴蝶'], '蝸牛', 1, '第二句說他在草地上看到一隻蝸牛。', '找線索'],
         ['他怎麼看蝸牛？', ['輕輕看，沒有碰蝸牛', '把牠抓起來', '用腳踢牠'], '輕輕看，沒有碰蝸牛', 3, '第四句說他輕輕看，沒有碰蝸牛。', '找線索']]],
      ['阿嬤的菜園', ['阿嬤的菜園裡有番茄和青椒。', '早上，阿嬤提著水桶去澆水。', '小庭幫忙拔草，還撿到一顆小石頭。', '中午，阿嬤用番茄煮湯給大家喝。',
        '吃完午飯，小庭幫阿嬤把碗洗乾淨。', '下午太陽小一點，他們又回到菜園裡。', '阿嬤教小庭看青椒，大的才可以摘下來。',
        '小庭輕輕摘下青椒，放進小籃子裡。', '他把早上撿到的小石頭放在菜園門口。', '阿嬤說，這樣就知道這是小庭的菜園角落。',
        '傍晚，媽媽用青椒炒肉，香味飄滿屋子。', '小庭吃著自己摘的青椒，覺得特別好吃。'],
        [['阿嬤提著什麼去澆水？', ['水桶', '籃子', '雨傘'], '水桶', 1, '第二句說阿嬤提著水桶去澆水。', '找線索'],
         ['中午喝的湯是用什麼煮的？', ['番茄', '青椒', '石頭'], '番茄', 3, '第四句說阿嬤用番茄煮湯。', '找線索']]],
      ['捷運上', ['小安和爸爸搭捷運去動物園。', '車上人很多，他們站著扶好把手。', '一位阿姨站起來，讓小安坐下。', '小安說：「謝謝阿姨！」',
        '捷運慢慢開，小安看著窗外的房子往後跑。', '爸爸指著路線圖，告訴他下一站快到了。', '到站後，小安牽著爸爸的手走出車門。',
        '他們走進動物園，先去看高高的大象。', '大象用鼻子捲起草，慢慢送進嘴巴裡。', '小安站在欄杆外，開心地揮手打招呼。',
        '中午，他們坐在樹下吃飯糰，喝水休息。', '回家前，小安說下次還想再來動物園玩。'],
        [['他們搭捷運去哪裡？', ['動物園', '學校', '夜市', '海邊'], '動物園', 0, '第一句說他們搭捷運去動物園。', '找線索'],
         ['小安坐下後說了什麼？', ['謝謝阿姨', '我想睡覺', '快一點'], '謝謝阿姨', 3, '第四句是小安說的話：謝謝阿姨。', '找線索']]],
      ['早餐店的阿姨', ['學校旁邊有一家早餐店。', '阿姨每天早上做蛋餅和三明治。', '小博最喜歡吃蛋餅，還會自己把盤子收好。', '阿姨笑著說：「你真有禮貌！」',
        '小博吃完蛋餅，又把桌子擦乾淨。', '他背起書包，跟阿姨揮手說再見。', '走進學校時，他的心情很好，腳步輕輕的。',
        '上課前，他告訴同學早餐店阿姨很親切。', '第二天早上，小博帶同學一起去吃早餐。', '同學吃完，也學他把盤子收到旁邊。',
        '阿姨看見了，笑得眼睛都瞇起來。', '小博覺得，有禮貌可以讓大家都開心。', '從那天起，小博每天都記得要有禮貌。'],
        [['小博最喜歡吃什麼？', ['蛋餅', '三明治', '飯糰'], '蛋餅', 2, '第三句說小博最喜歡吃蛋餅。', '找線索']]],
      ['種綠豆', ['老師讓大家種綠豆。', '小琪把綠豆放在濕濕的棉花上。', '過了三天，綠豆冒出小芽。', '她每天畫下綠豆的樣子。',
        '又過了幾天，小芽長得更高了。', '綠豆的皮裂開，冒出兩片小小的葉子。', '小琪每天早上先看它，再去吃早餐。',
        '她用噴水瓶輕輕噴水，不敢噴太多。', '老師說，植物也需要陽光和空氣。', '小琪把杯子移到窗邊，讓小芽曬太陽。',
        '她在圖畫本上畫下葉子長大的樣子。', '看著小芽一天天長高，小琪很有成就感。'],
        [['小琪把綠豆放在哪裡？', ['濕濕的棉花上', '土裡', '水杯裡'], '濕濕的棉花上', 1, '第二句說她把綠豆放在濕濕的棉花上。', '找線索'],
         ['過了幾天，綠豆冒出小芽？', ['三天', '一天', '十天'], '三天', 2, '第三句說過了三天冒出小芽。', '找線索']]],
      ['海邊玩水', ['暑假，我們去墾丁的海邊玩。', '哥哥在沙灘上堆城堡，我撿貝殼。', '媽媽提醒我們，太陽很大，要戴帽子。', '回家前，我們把垃圾丟進垃圾桶。',
        '回家的路上，我抱著小桶子，裡面裝著貝殼。', '哥哥的褲子沾了沙，媽媽幫他拍乾淨。', '到家後，我們先洗澡，把身上的沙沖掉。',
        '我把貝殼洗好，排在窗邊晾乾。', '哥哥畫了一座沙城堡，貼在冰箱上。', '晚餐時，我們說著海邊好玩的事情。',
        '媽媽說，下次去海邊還要記得帶水。', '睡覺前，我把最漂亮的貝殼放在枕頭旁邊。', '我閉上眼睛，好像還聽得到海浪的聲音。'],
        [['媽媽提醒大家要做什麼？', ['戴帽子', '吃冰', '游泳'], '戴帽子', 2, '第三句說媽媽提醒大家要戴帽子。', '找線索'],
         ['回家前，他們把垃圾丟到哪裡？', ['垃圾桶', '海裡', '沙灘上'], '垃圾桶', 3, '第四句說他們把垃圾丟進垃圾桶。', '找線索']]],
      ['小貓找家', ['巷子裡有一隻小貓，一直喵喵叫。', '鄰居阿伯給牠水喝，還幫牠找主人。', '下午，一個姐姐跑來，說小貓是她家的。', '小貓回到姐姐懷裡，不叫了。',
        '姐姐抱著小貓，一直跟阿伯說謝謝。', '阿伯笑著說，找到主人就好。', '姐姐說，小貓是趁門沒關好跑出來的。',
        '回家後，她先給小貓吃東西，讓牠休息。', '小貓吃飽了，趴在軟軟的墊子上睡覺。', '姐姐檢查大門，確定門有好好關上。',
        '晚上，她把小貓的照片傳給阿伯看。', '阿伯回說，小貓平安回家，大家都放心了。', '大家路過巷口時，都會想起那隻平安回家的小貓。'],
        [['誰給小貓水喝？', ['鄰居阿伯', '姐姐', '老師'], '鄰居阿伯', 1, '第二句說鄰居阿伯給牠水喝。', '找線索'],
         ['小貓最後回到誰的懷裡？', ['姐姐', '阿伯', '媽媽'], '姐姐', 3, '第四句說小貓回到姐姐懷裡。', '找線索']]],
      ['運動會', ['今天學校開運動會。', '小潔參加跑步比賽，她跑得很快。', '雖然沒有得第一名，她還是笑著跑到終點。', '老師說：「跑完全程就是很棒！」',
        '小潔跑到終點後，同學們都為她拍手。', '她喝了一口水，慢慢走回班上的位子。', '接下來，她坐在旁邊幫同學加油。',
        '她大聲喊著加油，聲音都快啞了。', '中午，大家坐在樹下吃便當，說著比賽的事。', '老師發給每個人一張小貼紙，謝謝大家努力。',
        '回家後，小潔把今天的事說給媽媽聽。', '媽媽抱抱她，說她堅持跑完真的很勇敢。'],
        [['小潔參加什麼比賽？', ['跑步', '跳繩', '游泳'], '跑步', 1, '第二句說小潔參加跑步比賽。', '找線索'],
         ['老師覺得小潔很棒的原因是什麼？', ['她跑完全程', '她得第一名', '她跑得最快'], '她跑完全程', 3, '第四句老師說：跑完全程就是很棒。', '找線索']]],
      ['夜市小吃', ['晚上，我們去夜市。', '爸爸買了地瓜球，媽媽買了冬瓜茶。', '我選了一串糖葫蘆，酸酸甜甜的。', '吃完後，我們把竹籤丟進垃圾桶。',
        '我們牽著手，慢慢逛夜市的每一條路。', '路邊有套圈圈的遊戲，很多人排隊玩。', '爸爸陪我玩了一次，我套中一個小玩具。',
        '媽媽提醒我們，人多時要走在一起。', '夜市的燈一閃一閃，像很多小星星。', '回家前，我們在路口等紅綠燈，慢慢過馬路。',
        '到家後，我先洗手，再刷牙準備睡覺。', '躺在床上，我還想著夜市熱鬧的樣子。'],
        [['媽媽買了什麼喝的？', ['冬瓜茶', '珍珠奶茶', '果汁'], '冬瓜茶', 1, '第二句說媽媽買了冬瓜茶。', '找線索'],
         ['吃完糖葫蘆後，竹籤要丟到哪裡？', ['垃圾桶', '地上', '口袋裡'], '垃圾桶', 3, '第四句說把竹籤丟進垃圾桶。', '找線索']]],
      ['颱風天', ['颱風來的晚上，風雨很大。', '爸爸把陽台的花盆搬進來。', '媽媽準備了手電筒，放在桌上。', '我們在家裡聽雨聲，早早睡覺。',
        '夜裡風還在吹，窗戶發出輕輕的聲音。', '我們抱著棉被，聽著雨打在屋頂上。', '早上醒來，雨變小了，天空亮了一點。',
        '爸爸把花盆搬回陽台，排得整整齊齊。', '媽媽煮了熱稀飯，大家一起吃早餐。', '我們站在窗邊，看樓下的人掃落葉。',
        '爸爸說，等風雨停了再出門比較安全。', '下午雨停了，我們才下樓散步透透氣。'],
        [['爸爸把什麼搬進來？', ['花盆', '腳踏車', '桌子'], '花盆', 1, '第二句說爸爸把陽台的花盆搬進來。', '找線索'],
         ['媽媽把手電筒放在哪裡？', ['桌上', '床上', '門口'], '桌上', 2, '第三句說手電筒放在桌上。', '找線索']]],
      ['學騎腳踏車', ['小翔第一次學騎腳踏車。', '爸爸在後面扶著車，慢慢跑。', '小翔跌倒一次，膝蓋有點痛。', '他休息一下，又繼續騎。',
        '小翔騎得越來越穩，爸爸慢慢放開手。', '他自己騎了一小段，高興地大叫起來。', '爸爸提醒他，眼睛要看前面，手要握好。',
        '小翔練習轉彎，慢慢繞過公園的樹。', '他也學會用煞車，在爸爸面前停下來。', '騎累了，他們坐在長椅上喝水休息。',
        '回家前，小翔又繞了公園一圈。', '他笑著說，原來不放棄就能學會騎車。'],
        [['誰在後面扶著車？', ['爸爸', '媽媽', '哥哥'], '爸爸', 1, '第二句說爸爸在後面扶著車。', '找線索'],
         ['跌倒後，小翔怎麼做？', ['休息一下，又繼續騎', '回家哭', '不騎了'], '休息一下，又繼續騎', 3, '第四句說他休息一下，又繼續騎。', '找線索']]],
      ['學校的榕樹', ['學校操場旁有一棵大榕樹。', '夏天，我們在樹下乘涼、看書。', '小鳥在大榕樹上築巢，早上會唱歌。', '老師說，不要搖樹，讓小鳥安心住。',
        '下課時，我們坐在榕樹下聊天看書。', '風吹過來，葉子沙沙響，很涼快。', '我們抬頭看小鳥，不敢大聲吵牠們。',
        '老師帶我們撿地上的落葉，保持乾淨。', '我把一片大葉子夾進課本裡做書籤。', '美術課時，大家畫下大榕樹的樣子。',
        '我的畫裡有樹、有小鳥，還有看書的我們。', '放學時，我跟大榕樹說，明天再見。', '大榕樹陪著我們，度過每一個上學的日子。'],
        [['小鳥在哪裡築巢？', ['大榕樹上', '教室裡', '操場上'], '大榕樹上', 2, '第三句說小鳥在大榕樹上築巢。', '找線索'],
         ['老師為什麼說不要搖樹？', ['讓小鳥安心住', '怕樹倒下', '怕下雨'], '讓小鳥安心住', 3, '第四句說不要搖樹，讓小鳥安心住。', '找線索']]],
      ['做湯圓', ['冬至那天，奶奶帶我做湯圓。', '我們把糯米粉加水，揉成小圓球。', '湯圓煮好後，浮在熱湯上。', '我吃的是芝麻口味，香香的。',
        '吃完湯圓，我幫奶奶把碗洗乾淨。', '奶奶留了一些湯圓，等爸爸回家吃。', '她說，冬至吃湯圓，代表又長大一歲。',
        '我摸摸肚子，覺得湯圓暖暖的很舒服。', '奶奶把剩下的糯米粉收好，放進櫃子裡。', '我們坐在客廳，聽奶奶說小時候的故事。',
        '睡覺前，我刷好牙，跟奶奶說晚安。', '我希望明年冬至，還能和奶奶一起做湯圓。'],
        [['湯圓煮好後會怎麼樣？', ['浮在熱湯上', '沉在水底', '變成方形'], '浮在熱湯上', 2, '第三句說湯圓煮好後浮在熱湯上。', '找線索'],
         ['我吃的湯圓是什麼口味？', ['芝麻', '花生', '紅豆'], '芝麻', 3, '第四句說我吃的是芝麻口味。', '找線索']]],
      ['搭火車去花蓮', ['我們搭火車去花蓮看阿公。', '火車經過山洞，又經過大橋。', '窗外有綠綠的稻田。', '阿公在車站等我們，手裡拿著香蕉。',
        '我跑過去抱住阿公，阿公笑得很開心。', '阿公把香蕉分給我們，在車站就吃了一根。', '我們坐上阿公的車，慢慢往家裡開。',
        '路上看到大山，山上還有白白的雲。', '到家後，阿公帶我去看他的菜園。', '晚餐有阿公煮的菜，每一道都很好吃。',
        '晚上，我和阿公坐在門口看星星聊天。', '我說，這次來花蓮玩，真的好開心。'],
        [['火車窗外有什麼？', ['綠綠的稻田', '大海', '雪山'], '綠綠的稻田', 2, '第三句說窗外有綠綠的稻田。', '找線索'],
         ['阿公手裡拿著什麼？', ['香蕉', '蘋果', '蛋糕'], '香蕉', 3, '第四句說阿公手裡拿著香蕉。', '找線索']]],
      ['幫忙掃地', ['下課後，小倫看到教室地上有紙屑。', '他拿掃把，把紙屑掃起來。', '班長把垃圾桶拿過來。', '教室變乾淨了，大家都開心。',
        '老師走進教室，看到地板很乾淨。', '老師謝謝小倫和班長，說他們很熱心。', '小倫洗好手，回到位子準備上課。',
        '下課時，他又看了一眼教室的地板。', '有同學的鉛筆掉在地上，他幫忙撿起來。', '班長說，大家一起保持乾淨最重要。',
        '放學前，全班一起把椅子排整齊。', '小倫覺得，幫忙做事心裡很開心。'],
        [['小倫用什麼掃紙屑？', ['掃把', '抹布', '水桶'], '掃把', 1, '第二句說他拿掃把掃紙屑。', '找線索'],
         ['班長拿了什麼過來？', ['垃圾桶', '掃把', '椅子'], '垃圾桶', 2, '第三句說班長把垃圾桶拿過來。', '找線索']]],
      ['小狗洗澡', ['我們家的小狗叫布丁。', '星期天，姐姐幫布丁洗澡。', '布丁身上都是泡泡，搖搖身體，水花飛出來。', '洗完後，牠聞起來香香的。',
        '姐姐用大毛巾把布丁包起來，輕輕擦乾。', '布丁抖抖身體，毛變得蓬蓬的。', '姐姐幫牠梳毛，梳下好多細細的毛。',
        '布丁跑到院子裡，開心地繞圈圈。', '牠喝了幾口水，又跑回姐姐身邊。', '姐姐把洗澡的毛巾洗好，晾在陽台上。',
        '晚上，布丁趴在自己的墊子上睡覺。', '牠睡得很香，還輕輕打著呼。', '姐姐看著牠，笑著說洗完澡的布丁最可愛。'],
        [['小狗叫什麼名字？', ['布丁', '巧克力', '麻糬'], '布丁', 0, '第一句說小狗叫布丁。', '找線索'],
         ['洗完澡後，布丁聞起來怎麼樣？', ['香香的', '臭臭的', '酸酸的'], '香香的', 3, '第四句說牠聞起來香香的。', '找線索']]],
      ['市場買魚', ['媽媽去市場買魚。', '魚攤的叔叔把魚裝進袋子，還送了一把蔥。', '回家後，媽媽把魚蒸好，淋上醬油。', '晚餐大家吃得很開心。',
        '吃完晚餐，我幫媽媽把碗收到水槽。', '爸爸提醒我們，吃魚要小心魚刺。', '媽媽把蔥洗好，切好放進小盒子裡。',
        '她說，明天煮湯時可以加一點蔥。', '我擦好桌子，又把椅子推回原位。', '媽媽寫下明天要買的東西，貼在冰箱上。',
        '睡覺前，我跟媽媽說，今天的魚很好吃。', '媽媽笑著說，下次買魚可以一起去市場。'],
        [['叔叔送了什麼給媽媽？', ['一把蔥', '一顆蛋', '一包米'], '一把蔥', 1, '第二句說叔叔送了一把蔥。', '找線索'],
         ['媽媽怎麼煮魚？', ['把魚蒸好', '把魚炸好', '把魚煮湯'], '把魚蒸好', 2, '第三句說媽媽把魚蒸好。', '找線索']]],
      ['下課玩跳繩', ['下課時間，小芬和朋友玩跳繩。', '她們輪流跳，一起算到一百下。', '有人跳錯，大家笑一笑，再重新開始。', '上課鐘響，她們把跳繩收好。',
        '回到教室後，小芬喝水休息，擦擦汗。', '上課時，她專心聽老師說話，沒有分心。', '放學後，她和朋友約好明天再一起玩。',
        '朋友教她一種新的跳法，她慢慢練習。', '她們說好，跳錯了也不生氣，笑一笑就好。', '小芬回家把跳繩放進書包，準備明天帶去。',
        '晚餐時，她把跳繩的事說給媽媽聽。', '媽媽說，和朋友一起運動真好。'],
        [['她們算到幾下？', ['一百下', '十下', '五十下'], '一百下', 1, '第二句說她們算到一百下。', '找線索'],
         ['上課鐘響後，她們做什麼？', ['把跳繩收好', '繼續跳', '跑去買東西'], '把跳繩收好', 3, '第四句說她們把跳繩收好。', '找線索']]],
      ['冬天喝薑茶', ['冬天早上很冷。', '外婆煮了一鍋薑茶，熱熱的，辣辣的。', '我喝一小杯，身體暖起來。', '外婆說，喝完要穿外套再出門。',
        '我穿好外套，背起書包跟外婆說再見。', '走出門時，嘴巴呼出白白的氣。', '我的身體暖暖的，走路也更有精神。',
        '到學校後，同學也說今天真的好冷。', '下課時，我們在走廊曬太陽，覺得很舒服。', '中午吃完熱熱的午餐，身體更暖了。',
        '放學回家，我謝謝外婆早上煮薑茶。', '外婆笑著說，明天冷的話再煮給我喝。'],
        [['薑茶喝起來怎麼樣？', ['熱熱的，辣辣的', '冰冰的，甜甜的', '酸酸的'], '熱熱的，辣辣的', 1, '第二句說薑茶熱熱的，辣辣的。', '找線索'],
         ['外婆說出門前要穿什麼？', ['外套', '雨衣', '泳衣'], '外套', 3, '第四句說要穿外套再出門。', '找線索']]],
      ['參觀消防局', ['我們去參觀消防局。', '消防員叔叔介紹消防車，還讓我們看水帶。', '他說，聽到警報時，要走樓梯，不要搭電梯。', '大家都記住了。',
        '消防員叔叔讓我們看消防車上的水管。', '他還教我們，遇到火災要大聲求救。', '我們排隊走樓梯，練習慢慢走不推擠。',
        '老師說，冷靜最重要，不要躲起來。', '回到學校後，大家畫下消防車的樣子。', '我把紅紅的消防車畫得很大很清楚。',
        '回家後，我把學到的事說給爸爸媽媽聽。', '我們一起看家裡的樓梯，記住逃生的路。'],
        [['聽到警報時，應該怎麼走？', ['走樓梯', '搭電梯', '躲在桌下'], '走樓梯', 2, '第三句說要走樓梯，不要搭電梯。', '找線索']]],
      ['媽媽的生日卡', ['媽媽生日快到了。', '小佑用色紙做了一張卡片。', '他在卡片上畫一朵花，還寫「媽媽我愛你」。', '媽媽收到卡片，笑得很開心。',
        '媽媽把卡片放在桌上，看了好幾次。', '她抱住小佑，說這是最棒的禮物。', '晚上，爸爸買了蛋糕回家慶祝。',
        '大家一起唱生日快樂歌，拍了照片。', '小佑幫媽媽切蛋糕，分給每一個人。', '吃完蛋糕，他幫忙把盤子洗乾淨。',
        '媽媽把卡片收進抽屜，小心地放好。', '小佑睡覺前想，明年還要做卡片給媽媽。'],
        [['小佑在卡片上畫了什麼？', ['一朵花', '一隻貓', '一顆星星'], '一朵花', 2, '第三句說他在卡片上畫一朵花。', '找線索']]],
      ['池塘邊', ['公園的池塘裡有三隻鴨子。', '牠們排成一列，慢慢游。', '最小的鴨子跟在最後面。', '岸邊的小朋友輕輕看，不餵牠們吃東西。',
        '鴨子游過水面，留下一圈圈波紋。', '最小的鴨子跟得很緊，不敢落後。', '岸邊的小朋友蹲下來，靜靜地看。',
        '有人想餵東西，老師提醒大家不可以。', '鴨子游到水草旁邊，低頭找吃的。', '風吹過來，池塘的水輕輕晃動。',
        '回家後，我畫了三隻鴨子排成一列。', '我把畫貼在牆上，想起池塘邊的下午。'],
        [['池塘裡有幾隻鴨子？', ['三隻', '兩隻', '五隻'], '三隻', 0, '第一句說池塘裡有三隻鴨子。', '找線索'],
         ['最小的鴨子游在哪裡？', ['最後面', '最前面', '中間'], '最後面', 2, '第三句說最小的鴨子跟在最後面。', '找線索']]],
      ['回收日', ['星期三是回收日。', '爸爸把紙箱壓扁，媽媽把寶特瓶洗乾淨。', '我幫忙把舊報紙綁好。', '回收車來了，我們把東西交給叔叔。',
        '回收車開走後，我們把手洗乾淨。', '媽媽說，東西分好類，回收才方便。', '爸爸在陽台放了一個箱子，專門裝回收物。',
        '以後有紙箱和瓶子，都先放進那個箱子。', '鄰居奶奶拿著舊報紙，我們幫她搬下樓。', '奶奶謝謝我們，還請我們吃橘子。',
        '回家後，陽台變得乾淨又整齊。', '我覺得，回收可以讓地球更乾淨。'],
        [['爸爸把紙箱怎麼處理？', ['壓扁', '燒掉', '藏起來'], '壓扁', 1, '第二句說爸爸把紙箱壓扁。', '找線索'],
         ['媽媽把寶特瓶怎麼處理？', ['洗乾淨', '丟進河裡', '踩扁'], '洗乾淨', 1, '第二句說媽媽把寶特瓶洗乾淨。', '找線索']]],
      ['第一次做餅乾', ['媽媽教我做餅乾。', '我們把麵粉和蛋拌在一起，捏成星星形狀。', '餅乾烤好後，香香脆脆的。', '我把餅乾分給鄰居弟弟吃。',
        '鄰居弟弟吃了一口，笑著說好好吃。', '他謝謝我，還分一半給他媽媽。', '媽媽把剩下的餅乾裝進盒子，留給奶奶。',
        '我幫忙洗碗，把桌子擦乾淨。', '媽媽教我把做餅乾的步驟畫下來。', '我畫了麵粉、蛋，還有烤箱的樣子。',
        '下次做餅乾時，我想自己試著拌麵粉。', '睡覺前，屋子裡還有餅乾香香的味道。'],
        [['餅乾捏成什麼形狀？', ['星星', '圓形', '愛心'], '星星', 1, '第二句說把麵團捏成星星形狀。', '找線索'],
         ['我把餅乾分給誰？', ['鄰居弟弟', '老師', '哥哥'], '鄰居弟弟', 3, '第四句說我把餅乾分給鄰居弟弟。', '找線索']]],
      ['去河邊撿石頭', ['爸爸帶我去河邊玩。', '我們撿了圓圓的石頭，洗乾淨帶回家。', '媽媽把石頭排在花盆旁邊。', '下雨天，石頭變得亮亮的。',
        '雨停後，石頭慢慢乾了，顏色變淺。', '我蹲在花盆旁邊，摸摸圓圓的石頭。', '媽媽在花盆裡種了小花，開得很漂亮。',
        '我每天幫小花澆一點水，也看看石頭。', '朋友來家裡玩，我帶他看這些石頭。', '我告訴他，這是和爸爸去河邊撿的。',
        '朋友說，石頭排在一起好像小路。', '我希望下次還能和爸爸去河邊玩。'],
        [['撿到的石頭是什麼形狀？', ['圓圓的', '尖尖的', '方方的'], '圓圓的', 1, '第二句說我們撿了圓圓的石頭。', '找線索'],
         ['石頭排在哪裡？', ['花盆旁邊', '門口', '桌上'], '花盆旁邊', 2, '第三句說媽媽把石頭排在花盆旁邊。', '找線索']]],
      ['弟弟學刷牙', ['弟弟三歲，開始學刷牙。', '姐姐擠一點牙膏，教他慢慢刷。', '弟弟刷完，張開嘴巴給媽媽看。', '媽媽說，他的牙齒白白亮亮。',
        '弟弟漱好口，把牙刷放回杯子裡。', '姐姐幫他擦擦嘴邊的泡泡。', '媽媽說，每天刷牙，牙齒才不會痛。',
        '弟弟點點頭，說他明天還要自己刷。', '睡覺前，姐姐念故事給弟弟聽。', '弟弟抱著小熊，很快就睡著了。',
        '第二天早上，他自己拿起牙刷站在鏡子前。', '姐姐在旁邊看著，笑著為他拍手。'],
        [['誰教弟弟刷牙？', ['姐姐', '爸爸', '奶奶'], '姐姐', 1, '第二句說姐姐教他慢慢刷。', '找線索'],
         ['弟弟刷完牙給誰看？', ['媽媽', '老師', '哥哥'], '媽媽', 2, '第三句說弟弟張開嘴巴給媽媽看。', '找線索']]],
      ['巷口的豆花攤', ['巷口有一攤豆花，爺爺每天下午推車出來。', '豆花軟軟的，加了花生和糖水。', '我吃完一碗，還想再吃一碗。', '爺爺笑著說，好吃也要吃適量。',
        '我聽爺爺的話，沒有再吃第二碗。', '我幫爺爺把小桌子擦乾淨。', '後面還有鄰居排隊，大家慢慢等。',
        '爺爺一碗一碗裝，動作很熟練。', '我付好錢，跟爺爺說謝謝和再見。', '走回家時，嘴裡還有甜甜的味道。',
        '我告訴媽媽，豆花好吃但不能吃太多。', '媽媽說，爺爺的話要記在心裡。', '下次經過巷口，我還想跟爺爺打招呼，再慢慢吃一碗豆花。'],
        [['豆花加了什麼？', ['花生和糖水', '珍珠和牛奶', '紅豆和湯圓'], '花生和糖水', 1, '第二句說豆花加了花生和糖水。', '找線索'],
         ['爺爺提醒大家什麼？', ['好吃也要吃適量', '要快點吃完', '不要喝水'], '好吃也要吃適量', 3, '第四句是爺爺的提醒：好吃也要吃適量。', '找線索']]],
      ['放學後的雨', ['放學時突然下起大雨。', '我和同學站在走廊等雨停。', '老師借給我們一把大傘。', '我們慢慢走回家，鞋子還是濕了一點。',
        '到家後，我馬上換下濕濕的襪子。', '媽媽把我的鞋子放在門邊晾乾。', '她倒了一杯熱水給我喝，身體暖起來。',
        '我把書包裡的課本拿出來檢查。', '還好課本沒有濕，我放心了。', '第二天上學，我把傘還給老師。',
        '我跟老師說謝謝，老師笑著點頭。', '同學說，下次下雨也要記得帶傘。'],
        [['他們站在哪裡等雨停？', ['走廊', '操場', '圖書館'], '走廊', 1, '第二句說他們站在走廊等雨停。', '找線索'],
         ['誰借傘給他們？', ['老師', '校長', '警衛'], '老師', 2, '第三句說老師借給我們一把大傘。', '找線索']]],
      ['樹下的小鳥', ['公園的樹下有一隻小鳥，翅膀濕濕的飛不起來。', '爸爸說不要用手抓，先通知管理員。', '管理員把小鳥放進紙箱，送去給獸醫看。', '幾天後，小鳥好了，飛回樹上。',
        '過了幾天，我們又去公園散步。', '樹上傳來小鳥的叫聲，聽起來很有精神。', '爸爸說，那可能就是好起來的小鳥。',
        '我們站在樹下靜靜聽，沒有大聲說話。', '管理員走過來，謝謝我們那天通知他。', '回家後，我把小鳥畫在圖畫紙上。',
        '我告訴同學，看到受傷的動物要找大人幫忙。', '同學都點頭，說這樣才是保護動物。', '從那天起，我們每次去公園，都會抬頭看看樹上的小鳥，聽牠唱歌。'],
        [['爸爸說先做什麼？', ['通知管理員', '用手抓小鳥', '把小鳥帶回家'], '通知管理員', 1, '第二句說爸爸提醒先通知管理員。', '找線索'],
         ['小鳥最後怎麼樣了？', ['飛回樹上', '住在紙箱裡', '跟管理員回家'], '飛回樹上', 3, '第四句說小鳥好了，飛回樹上。', '找線索']]],
      ['奶奶的毛線', ['冬天快到了，奶奶開始織毛線。', '她織了一條圍巾，顏色是紅色和白色。', '妹妹圍上圍巾，脖子暖暖的。', '奶奶說，下一條要織給哥哥。',
        '哥哥聽到了，高興地跑過來。', '他坐在奶奶身邊，看她慢慢織。', '妹妹幫奶奶把毛線捲成一顆球。',
        '毛線球滾到椅子下，妹妹笑著撿回來。', '奶奶量了哥哥的脖子，記下大小。', '她說，慢慢織，圍巾才會又暖又好看。',
        '妹妹圍著圍巾去學校，同學都說好看。', '她回家告訴奶奶，奶奶笑得很開心。', '冬天到了，兄妹倆圍著奶奶織的圍巾，心裡暖暖的。'],
        [['圍巾是什麼顏色？', ['紅色和白色', '藍色和綠色', '黃色和黑色'], '紅色和白色', 1, '第二句說圍巾是紅色和白色。', '找線索'],
         ['下一條圍巾要給誰？', ['哥哥', '爸爸', '媽媽'], '哥哥', 3, '第四句說下一條要織給哥哥。', '找線索']]],
      ['操場邊的樹蔭', ['中午太陽很大，我們在樹蔭下休息。', '小宇帶了水壺，分水給大家喝。', '老師提醒我們，天熱的時候不要跑太快。', '休息完，我們才回教室上課。',
        '回到教室後，大家先喝水，再開始上課。', '老師說，夏天要記得多喝水。', '下課時，我們又到樹蔭下休息聊天。',
        '小宇把水壺裝滿，分給口渴的同學。', '同學謝謝他，說水喝起來特別涼。', '我們約好，天熱時就慢慢走，不亂跑。',
        '放學時，太陽沒有中午那麼大了。', '小宇背著水壺，開心地走回家。', '他想，樹蔭下休息一下，身體就會舒服很多。'],
        [['小宇帶了什麼？', ['水壺', '雨傘', '帽子'], '水壺', 1, '第二句說小宇帶了水壺。', '找線索'],
         ['老師提醒天熱的時候不要做什麼？', ['跑太快', '喝水', '休息'], '跑太快', 2, '第三句說老師提醒不要跑太快。', '找線索']]],
      ['幫媽媽買東西', ['媽媽煮菜時發現醬油用完了。', '她請我去巷口的商店買一瓶。', '回家後，我把找回的零錢交給媽媽。', '媽媽說我長大了，可以幫忙了。',
        '媽媽用醬油煮了一道香香的菜。', '我幫忙把碗筷擺好，叫大家吃飯。', '吃飯時，爸爸說我真的長大了。',
        '媽媽教我，過馬路要先看左右兩邊。', '她還說，買東西前要先想清楚要買什麼。', '我把商店的位置記好，下次就不會迷路。',
        '晚飯後，我幫媽媽把桌子擦乾淨。', '我覺得，能幫家裡做事很開心。', '從那天起，媽媽有小事需要幫忙，都會先想到我。'],
        [['媽媽請我買什麼？', ['醬油', '鹽巴', '糖'], '醬油', 0, '第一句說媽媽發現醬油用完了，請我去買。', '找線索'],
         ['我把什麼交給媽媽？', ['找回的零錢', '一瓶牛奶', '一本書'], '找回的零錢', 2, '第三句說我把找回的零錢交給媽媽。', '找線索']]],
      ['夜晚的星星', ['晚上停電了，家裡黑黑的。', '爸爸帶我們到陽台看星星。', '星星一閃一閃，妹妹數到二十顆。', '電來了，我們才回房間。',
        '回房間後，我們刷牙準備睡覺。', '妹妹還在說星星一閃一閃的樣子。', '爸爸說，沒有燈光時，星星看得更清楚。',
        '媽媽提醒我們，平常也要記得關燈省電。', '我躺在床上，想著陽台上的夜空。', '窗外月亮亮亮的，房間裡很安靜。',
        '第二天，我把星星畫在圖畫紙上。', '妹妹指著畫，笑著說那是停電的晚上。'],
        [['停電時，爸爸帶大家去哪裡？', ['陽台', '公園', '樓下'], '陽台', 1, '第二句說爸爸帶我們到陽台看星星。', '找線索'],
         ['妹妹數到幾顆星星？', ['二十顆', '十顆', '一百顆'], '二十顆', 2, '第三句說妹妹數到二十顆。', '找線索']]],
      ['狗狗的項圈', ['我們家的狗叫小黑，脖子上戴著藍色項圈。', '項圈上掛著小牌子，寫著媽媽的電話。', '有一天小黑跑到公園，鄰居打電話給媽媽。', '媽媽把小黑接回家，還謝謝鄰居。',
        '小黑回到家，先喝了好多水。', '媽媽用毛巾幫牠擦乾淨腳。', '她檢查大門，確定門有好好關上。',
        '以後帶小黑散步，我們都會牽好繩子。', '小黑趴在媽媽腳邊，好像知道錯了。', '媽媽摸摸牠的頭，說回家就好。',
        '晚上，我們帶小黑去公園慢慢走。', '小黑搖著尾巴，跟在我們身邊，再也不敢自己亂跑出去了。', '從那天起，每次出門前，我們都會檢查小黑的項圈和大門，確定都好好的才放心。'],
        [['小黑的項圈是什麼顏色？', ['藍色', '紅色', '綠色'], '藍色', 0, '第一句說小黑戴著藍色項圈。', '找線索'],
         ['牌子上寫著什麼？', ['媽媽的電話', '小黑的名字', '公園的地址'], '媽媽的電話', 1, '第二句說牌子上寫著媽媽的電話。', '找線索']]],
      ['教室的金魚', ['教室裡有一缸金魚，是大家一起照顧的。', '每天值日生餵一點飼料，不能餵太多。', '金魚在水草旁邊游來游去。', '放假前，老師把金魚帶回家照顧。',
        '放假回來後，老師把金魚帶回教室。', '大家圍在魚缸旁邊，開心地看牠們游。', '值日生小心地餵飼料，只餵一點點。',
        '老師說，魚缸的水也要保持乾淨。', '我們輪流看金魚，不拍打魚缸的玻璃。', '美術課時，我畫了金魚在水草旁邊游。',
        '老師把我的畫貼在教室後面。', '看著金魚游來游去，我的心情很平靜。', '每天看金魚，也成了我們班最喜歡的事情之一。'],
        [['誰每天餵金魚？', ['值日生', '校長', '媽媽'], '值日生', 1, '第二句說每天值日生餵一點飼料。', '找線索'],
         ['放假前，誰照顧金魚？', ['老師', '值日生', '警衛'], '老師', 3, '第四句說老師把金魚帶回家照顧。', '找線索']]]
    ],
    g3: [
      ['巷口的修理店', ['阿公在巷口開腳踏車修理店，已經三十年了。', '每天早上，他先把工具排好，再泡一杯茶。', '附近的小朋友車子壞了，總是牽來找他。', '阿公修理時會慢慢說明哪裡壞了，還讓他們學檢查輪胎。', '有人說店面舊了，阿公笑著說：「車子能安全騎回家最重要。」',
        '那天下午，小佑牽著腳踏車來，說煞車時會發出怪聲。', '阿公沒有馬上動手，而是請小佑先按按煞車，仔細聽聲音從哪裡來。', '小佑蹲下來看，發現煞車皮已經磨得很薄，輪胎上還卡著一顆小石子。',
        '阿公把小石子拿掉，換上新的煞車皮，又教他檢查車鈴和鏈條。', '「騎車前花一分鐘看一看，就能少很多危險。」阿公一邊擦手一邊提醒他。', '小佑騎著修好的車繞了巷子一圈，煞車變得安靜又穩當。',
        '回到店門口，他主動把工具放回原來的位置，還向阿公道謝。', '傍晚關店前，阿公把門口掃乾淨，把茶杯洗好，準備明天再迎接客人。', '小佑回家後告訴媽媽，這間舊店裡藏著最讓人安心的本事。',
        '他決定以後每次騎車前，都要先檢查輪胎和煞車，再開心出發。'],
        [['阿公修理時為什麼要慢慢說明？', ['希望小朋友學會照顧車子', '想多收一點修理費', '怕小朋友在店裡吵鬧', '自己也不確定哪裡壞了'], '希望小朋友學會照顧車子', 3, '線索：阿公還讓他們學檢查輪胎，表示他想讓小朋友學會照顧自己的車。', '推論題'],
         ['這篇主要在說什麼？', ['阿公用心修車，也提醒大家注意安全', '巷口的商店越來越多', '泡茶是每天最重要的事', '舊店面應該趕快改裝'], '阿公用心修車，也提醒大家注意安全', 4, '從學檢查輪胎到「安全騎回家最重要」，全篇都在寫阿公的用心與重視安全。', '主旨題']]],
      ['河邊的淨灘日', ['星期六早上，里長帶著大家到淡水河邊淨灘。', '小哲撿到許多寶特瓶和塑膠袋，袋子很快就裝滿了。', '妹妹發現一隻小螃蟹躲在石頭旁，趕快叫大家不要踩到牠。', '活動結束時，河邊變乾淨了，里長說下個月還要再來。', '小哲想，原來垃圾不只是不好看，還會傷害小動物。',
        '回家的路上，小哲還在想那隻躲在石頭旁的小螃蟹。', '他問里長，螃蟹會不會把塑膠袋當成食物，里長說這正是大家要小心的原因。', '妹妹把今天撿到的東西畫在紙上，寶特瓶、吸管和破掉的漁網都有。',
        '媽媽看完後，在家裡準備了購物袋，提醒全家出門少拿塑膠袋。', '下個月淨灘時，小哲特地帶了夾子和手套，還邀請同學一起參加。', '大家分工合作，有人撿垃圾，有人把回收物分類，速度比上次快了許多。',
        '妹妹又走到石頭旁，遠遠看見小螃蟹揮著小螯，開心地笑了。', '里長稱讚大家不只把河邊清乾淨，也學會了不隨手丟垃圾。', '小哲把水壺裝滿，決定以後去河邊玩，都要把自己的垃圾帶回家。',
        '他想，只要每個人多做一點，螃蟹的家就能一直乾淨又安全。'],
        [['小哲最後為什麼覺得垃圾會傷害小動物？', ['他看到螃蟹住在滿是垃圾的河邊', '里長送他一隻小螃蟹', '妹妹被螃蟹夾到手', '河邊的石頭太多了'], '他看到螃蟹住在滿是垃圾的河邊', 2, '線索：妹妹在石頭旁發現小螃蟹，而河邊撿到許多垃圾，兩件事連起來就是他的想法。', '推論題'],
         ['這篇主要在說什麼？', ['大家一起淨灘，保護河邊的環境', '淡水河邊有很多螃蟹', '里長每個月都辦活動', '寶特瓶可以拿去回收'], '大家一起淨灘，保護河邊的環境', 0, '全篇從淨灘開始，到河邊變乾淨、保護小動物，主旨是大家一起保護環境。', '主旨題']]],
      ['忘記帶作業', ['小涵早上整理書包時，發現數學作業不見了。', '她想起昨晚寫完作業後，把它放在書桌上。', '到了學校，她主動向老師說明，並保證明天補交。', '老師點點頭說：「誠實告訴我，比找藉口好。」', '那天晚上，小涵把作業放進書包，還檢查了兩次。',
        '第二天早上，小涵一到學校，就把補交的數學作業交給老師。', '老師翻開作業，發現她寫得很整齊，還把昨天的訂正也一起完成了。', '下課時，同學問她怎麼記得帶作業，她說自己睡前會先整理書包。',
        '她還在書桌上貼了一張小紙條，寫著檢查作業、鉛筆盒和聯絡簿。', '有一次媽媽提醒她看電視前先收書包，她立刻放下遙控器去檢查。', '慢慢地，小涵不再早上慌慌張張找東西，心情也變得安定許多。',
        '老師在聯絡簿上寫下稱讚的話，說她學會為自己的事情負責。', '小涵看著那句話，覺得誠實說出錯誤一點也不可怕。', '她想，犯錯後最重要的是想辦法改進，而不是躲起來找理由。',
        '從那天起，整理書包成了她每天睡前最安心的習慣。'],
        [['小涵為什麼要檢查書包兩次？', ['她不想再忘記帶作業', '老師要檢查她的書包', '書包裡東西太多了', '她想找昨天的作業'], '她不想再忘記帶作業', 0, '線索：早上她發現作業不見了，晚上就檢查兩次，是為了不再忘記。', '推論題'],
         ['這篇主要在說什麼？', ['誠實面對錯誤，並改進習慣', '數學作業很難寫', '書桌要保持乾淨', '老師喜歡檢查書包'], '誠實面對錯誤，並改進習慣', 3, '老師肯定她誠實，她也改變習慣檢查書包，這是全篇重點。', '主旨題']]],
      ['夜市的攤位', ['阿姨在夜市賣地瓜球，每天傍晚四點就開始準備。', '她把地瓜蒸熟、搓成小球，再下鍋慢慢炸。', '客人多的時候，隊伍會排到隔壁攤位前面。', '阿姨總是笑著說謝謝，還會提醒小朋友小心燙。', '收攤後，她把攤位周圍掃乾淨才回家。',
        '那天晚上，一位小妹妹站在攤前，看著金黃色的地瓜球直吞口水。', '阿姨先把一小包遞給她媽媽，提醒她吹一吹再吃，才不會燙到嘴巴。', '小妹妹咬了一口，眼睛亮了起來，說地瓜球外脆裡軟，還有甜甜的香味。',
        '排隊的客人聽見了，也跟著笑，隊伍裡的氣氛變得更熱鬧。', '忙完一陣後，阿姨喝口水，又檢查油鍋和食材，確定每一顆都炸得剛剛好。', '隔壁賣飲料的叔叔送來一杯冬瓜茶，謝謝她平常幫忙照看攤位。',
        '阿姨說夜市裡大家互相幫忙，客人來了也會逛得更開心。', '收攤時，她把剩下的紙袋整理好，將地面掃得乾乾淨淨。', '走回家前，她還回頭看了一眼，確定沒有留下垃圾或危險的熱油。',
        '她想，明天還要用同樣認真的態度，迎接每一位客人。'],
        [['阿姨為什麼要提醒小朋友小心燙？', ['地瓜球剛炸好，溫度很高', '夜市的人很多', '地瓜球太甜了', '隊伍排得很長'], '地瓜球剛炸好，溫度很高', 1, '線索：地瓜球是下鍋炸的，剛起鍋很燙，所以要提醒小朋友。', '推論題'],
         ['這篇主要在說什麼？', ['阿姨認真做生意，也體貼客人', '夜市的地瓜球最有名', '傍晚四點夜市就開了', '排隊買東西很辛苦'], '阿姨認真做生意，也體貼客人', 3, '從準備、提醒小心燙到掃乾淨攤位，都寫出阿姨的認真與體貼。', '主旨題']]],
      ['種下一棵樹', ['植樹節那天，全班到學校後山種樹。', '小柏挖了一個洞，把小樹苗放進去，再把土填好。', '老師說，樹苗需要陽光和水，也需要時間慢慢變大。', '每個星期，小柏都會去看看樹苗，幫它澆水。', '一年後，小樹變得比小柏還高了。',
        '小樹長高後，小柏常常站在樹下，量自己和樹誰長得快。', '春天來時，枝頭冒出嫩綠的新葉，引來小鳥在上面跳來跳去。', '夏天太陽很大，小柏和同學在樹蔭下看書，覺得涼快又舒服。',
        '老師說，這棵樹不只給大家遮陽，還能讓校園的空氣變得清新。', '有一次颱風吹落許多葉子，小柏擔心小樹受傷，隔天一早就跑去看它。', '他把倒下的小樹枝清走，又幫樹幹旁的土補好，讓它站得更穩。',
        '同學們看見了，也輪流來澆水，約定要一起照顧這棵樹。', '畢業前，小柏在樹旁掛了一張小卡片，寫下種樹那天的日期。', '他希望學弟妹看到卡片，也願意用心照顧校園裡的植物。',
        '小柏明白，耐心等待和持續照顧，能讓小小的生命慢慢長大。'],
        [['小樹為什麼能變得比小柏還高？', ['小柏持續照顧它，它也慢慢變大', '後山的土特別肥沃', '老師每天幫它施肥', '樹苗本來就很高'], '小柏持續照顧它，它也慢慢變大', 3, '線索：小柏每個星期澆水照顧，經過一年，小樹自然變高了。', '推論題'],
         ['這篇主要在說什麼？', ['用心照顧，生命會慢慢變大', '植樹節要去後山', '挖洞是一件辛苦的事', '小柏變高比較慢'], '用心照顧，生命會慢慢變大', 2, '老師的話加上小柏的照顧與小樹變高，說明用心照顧、耐心等待的重要。', '主旨題']]],
      ['圖書館的志工', ['每星期三下午，陳奶奶會到圖書館當志工。', '她把書一本本放回書架。', '小朋友找不到書時，她會帶他們去找。', '有一次，她發現一本書的書頁破了，就細心黏好。', '館員說，陳奶奶讓圖書館變得更溫暖。',
        '那天下午，一個小男孩找不到想看的恐龍書，急得在書架前走來走去。', '陳奶奶牽著他的手，一排一排慢慢找，還教他看書背上的編號。', '找到書時，小男孩開心地抱在懷裡，連聲說謝謝。',
        '陳奶奶笑著提醒他，借書要愛惜，看完記得準時還回來。', '後來，她又把新到的繪本排好，讓小朋友一進門就能看見。', '館員送來一杯溫茶，謝謝她每星期都準時來幫忙。',
        '陳奶奶說，在圖書館看見孩子認真讀書，自己也覺得年輕了。', '有位媽媽帶著女兒來還書，女兒還畫了一張卡片送給陳奶奶。', '卡片上寫著謝謝奶奶幫我找書，陳奶奶看了笑得眼睛都瞇起來。',
        '她把卡片夾進筆記本裡，決定下星期還要早一點來整理書架。'],
        [['陳奶奶為什麼要把破掉的書頁黏好？', ['讓下一個讀者能完整看完這本書', '怕館員責備她', '想把書帶回家', '書頁破了很難看'], '讓下一個讀者能完整看完這本書', 3, '線索：她細心黏好書頁，是為了讓後面借書的人能好好閱讀。', '推論題'],
         ['這篇主要在說什麼？', ['陳奶奶熱心服務，讓圖書館更溫暖', '圖書館的書很多', '星期三下午圖書館很忙', '書頁破了要黏好'], '陳奶奶熱心服務，讓圖書館更溫暖', 4, '最後一句點出主旨：陳奶奶的熱心讓圖書館更溫暖。', '主旨題']]],
      ['比賽前的一晚', ['明天就是跳繩比賽，小萱有點緊張。', '她在家裡練習了幾次，總是跳到一半就絆到繩子。', '媽媽說：「先休息，睡飽了明天才有力氣。」', '小萱把跳繩放好，洗完澡就上床睡覺。', '比賽當天，她跳得很穩，還破了自己的紀錄。',
        '比賽結束後，小萱跑去告訴媽媽，自己這次沒有被繩子絆倒。', '媽媽抱抱她說，睡飽了身體有力氣，心裡也會比較不緊張。', '同學們圍過來問她秘訣，她說前一晚沒有一直練習，而是早點休息。',
        '老師也提醒大家，準備比賽不只要練習，照顧身體一樣重要。', '回到家，小萱把跳繩捲好放進袋子，還寫下今天的新紀錄。', '她發現，原來休息不是偷懶，而是讓自己恢復精神的方法。',
        '下一次體育課前，她決定前一天也要早點睡，不熬夜看電視。', '晚餐時，爸爸問她比賽心得，她笑著說慢慢來反而跳得更穩。', '小萱把獎狀貼在書桌旁，提醒自己努力和休息要一起做到。',
        '她想，以後遇到重要的事情，都要先準備好，也要讓身體好好休息。'],
        [['小萱比賽當天表現好的原因可能是什麼？', ['她前一晚休息充足，精神很好', '媽媽幫她換了新跳繩', '比賽的繩子比較短', '其他選手都沒有來'], '她前一晚休息充足，精神很好', 2, '線索：媽媽提醒睡飽才有力氣，她也早早睡覺，隔天跳得很穩。', '推論題'],
         ['這篇主要在說什麼？', ['適當休息能幫助自己表現更好', '跳繩比賽很緊張', '練習越多越容易絆倒', '媽媽不喜歡跳繩'], '適當休息能幫助自己表現更好', 2, '故事從緊張練習到休息後破紀錄，重點是休息的重要。', '主旨題']]],
      ['老街的餅店', ['鹿港老街有一家開了五十年的餅店。', '店裡的鳳梨酥是老師傅每天現做的。', '假日時，遊客排隊買餅，老師傅還是慢慢包裝。', '他說：「餅要好吃，包裝也要整齊，送人才有禮貌。」', '許多人買完餅，還會跟老師傅聊聊老街的故事。',
        '那天，一位阿嬤買了鳳梨酥，說要帶去給住在台北的孫子吃。', '老師傅把餅一盒一盒排整齊，還在袋子裡放了一張老街地圖。', '阿嬤笑著說，每次回鹿港，都要來這裡買餅，才像回到家。',
        '旁邊的小朋友好奇地問，為什麼鳳梨酥裡有酸酸甜甜的味道。', '老師傅說，鳳梨要慢慢煮，餅皮要慢慢烤，急不得也馬虎不得。', '他還讓小朋友看老師傅揉麵糰的雙手，動作熟練又仔細。',
        '遊客聽完故事，買餅時都多了一份珍惜，不再只是匆匆離開。', '傍晚關店前，老師傅把剩下的餅分給附近的鄰居，謝謝大家照顧。', '他擦乾淨櫃檯，檢查烤箱，準備明天一早再做新鮮的餅。',
        '老街的燈一盞盞亮起，餅店的香味，陪著大家慢慢走回家。'],
        [['老師傅為什麼不加快包裝速度？', ['他重視品質和禮貌，不想馬虎', '他年紀大，動作慢', '遊客喜歡排隊聊天', '包裝紙不夠用了'], '他重視品質和禮貌，不想馬虎', 3, '線索：他說包裝要整齊、送人才有禮貌，表示他重視品質不馬虎。', '推論題'],
         ['這篇主要在說什麼？', ['老店用心做餅，傳承老味道', '鹿港老街遊客很多', '鳳梨酥是台灣名產', '排隊買餅要等很久'], '老店用心做餅，傳承老味道', 0, '五十年老店、現做、慢慢包裝，都在寫老店的用心與傳承。', '主旨題']]],
      ['迷路的小狗', ['下雨的傍晚，小庭在巷口看到一隻全身濕透的小狗。', '小狗脖子上有項圈，上面寫著電話號碼。', '小庭先把小狗帶到屋簷下，再請媽媽打電話。', '十分鐘後，一位叔叔跑來，說小狗是散步時跑掉的。', '叔叔謝謝小庭，小狗也搖著尾巴。',
        '叔叔蹲下來抱住小狗，說牠叫小白，平常最怕打雷和大雨。', '小庭遞上一條毛巾，讓叔叔先把小白身上的雨水擦乾。', '媽媽提醒小庭，以後遇到迷路的動物，要先找大人幫忙，不要自己追趕。',
        '小庭點點頭，說自己先把小白帶到屋簷下，是怕牠淋雨感冒。', '叔叔從口袋拿出一張小卡片，上面寫著他的電話，謝謝小庭的細心。', '回家後，小庭把這件事寫進日記，還畫了一隻搖尾巴的小白。',
        '隔天放學，他在公園又遇見叔叔牽著小白散步，繩子握得緊緊的。', '小白看見小庭，開心地搖尾巴，還輕輕舔了他的手。', '小庭摸摸小白的頭，覺得幫助別人後，心裡暖暖的。',
        '他想，只要多留心身邊的小事，就能讓迷路的小動物早點回家。'],
        [['小庭怎麼知道要打電話給誰？', ['項圈上寫著電話號碼', '小狗帶他回家', '媽媽認識叔叔', '巷口有尋狗啟事'], '項圈上寫著電話號碼', 1, '線索在第二句：項圈上寫著電話號碼。', '推論題'],
         ['這篇主要在說什麼？', ['小庭幫助迷路的小狗找到主人', '下雨天不要出門散步', '小狗喜歡搖尾巴', '項圈上要寫電話'], '小庭幫助迷路的小狗找到主人', 2, '全篇寫小庭發現小狗、打電話、主人來接，主旨是幫助小狗回家。', '主旨題']]],
      ['班級菜園', ['三年級的班級菜園種了小白菜和番茄。', '同學們輪流澆水、拔草，還記錄植物的高度。', '有一天，他們發現菜葉被蟲咬了許多小洞。', '老師帶大家找蟲，並討論不用農藥的方法。', '收成那天，大家用自己種的菜煮了一鍋湯。',
        '煮湯那天，教室裡飄著青菜和番茄的香味，大家都等不及想嚐一口。', '老師提醒大家，先洗手再盛湯，慢慢喝，才不會燙到。', '小朋友喝了一口，說自己種的菜特別甜，比市場買的還好吃。',
        '他們回想起澆水、拔草和找蟲的日子，覺得每一口湯都很有成就感。', '有人提議下次種玉米和地瓜葉，看看不同的植物怎麼長大。', '老師讓大家把想法寫在觀察本上，還畫下菜園新的樣子。',
        '放學前，全班一起把菜園整理好，將枯葉放進堆肥箱。', '他們約定，暑假也要輪流回來澆水，不讓菜園乾掉。', '小朋友明白，食物得來不容易，吃飯時更要珍惜、不浪費。',
        '看著空空的湯鍋，大家笑著說，合作種出的菜最有味道。'],
        [['老師為什麼不直接噴農藥？', ['想讓大家學習用自然的方法照顧菜園', '農藥太貴了', '蟲子太小看不到', '菜葉被咬沒關係'], '想讓大家學習用自然的方法照顧菜園', 3, '線索：老師帶大家找蟲、討論不用農藥的方法，是讓學生學自然的照顧方式。', '推論題'],
         ['這篇主要在說什麼？', ['全班一起照顧菜園，學習種植', '小白菜和番茄很好吃', '蟲子會咬菜葉', '煮湯需要很多菜'], '全班一起照顧菜園，學習種植', 1, '輪流澆水、記錄、找蟲、收成，都是全班一起學習種植的過程。', '主旨題']]],
      ['爺爺的相簿', ['爺爺有一本舊相簿，裡面是他年輕時的照片。', '有一張照片裡，他站在剛蓋好的水庫前面。', '爺爺說，那時他和許多工人一起搬石頭、綁鋼筋。', '小宇看著照片，覺得爺爺的手好像特別有力氣。', '爺爺笑著說：「現在換你們用功讀書，建設未來。」',
        '小宇又翻到一張照片，爺爺和工人們站在水庫邊，臉上都是汗水。', '爺爺說，那時天還沒亮就要上工，午餐常常只吃一個便當。', '雖然辛苦，但看到水庫慢慢蓋好，大家心裡都覺得很驕傲。',
        '小宇問爺爺會不會累，爺爺笑著說，想到以後大家有水用，就有力氣。', '媽媽端來水果，說爺爺年輕時的手，現在還是能修好家裡的椅子。', '小宇輕輕摸著照片，覺得爺爺的故事比課本裡的還真實。',
        '他決定把爺爺的故事寫成作文，讓同學也認識這段過去。', '寫作文時，他特別寫下爺爺說的話，要用功讀書、建設未來。', '爺爺看完作文，點點頭說，讀書不只是考試，也要學會幫助別人。',
        '小宇把相簿小心放回櫃子，心裡多了一份尊敬和努力的決心。'],
        [['爺爺年輕時可能做什麼工作？', ['參與水庫建設的工人', '攝影師', '老師', '司機'], '參與水庫建設的工人', 2, '線索：他說自己和工人一起搬石頭、綁鋼筋，是建設水庫的工作。', '推論題'],
         ['這篇主要在說什麼？', ['爺爺分享過去，鼓勵小宇努力', '舊相簿要好好保存', '水庫蓋得很堅固', '搬石頭需要力氣'], '爺爺分享過去，鼓勵小宇努力', 4, '爺爺講過去的努力，最後鼓勵小宇讀書建設未來，是全篇重點。', '主旨題']]],
      ['第一次搭高鐵', ['小彤第一次搭高鐵，要去高雄看表姐。', '列車開得很快，窗外的房子一下子就往後跑。', '媽媽提醒她，車廂裡要輕聲說話。', '小彤把垃圾放進自己的袋子，沒有留在座位上。', '到站時，表姐在出口揮手，小彤開心地跑過去。',
        '在表姐家，小彤興奮地說著高鐵有多快，窗外的田野一下子就過去了。', '表姐帶她去吃高雄小吃，還教她怎麼搭捷運去看海港和大船。', '回程那天，小彤自己看著車票找座位，動作比來時更熟練。',
        '她把水壺和垃圾袋放在腳邊，提醒自己下車前要檢查座位。', '旁邊的阿姨不小心把紙巾掉在地上，小彤幫忙撿起來遞給她。', '媽媽看見了，輕聲稱讚她長大了，懂得照顧自己也幫助別人。',
        '列車進站時，小彤向窗外揮手，心裡捨不得表姐。', '她和媽媽約好，下次換表姐來台北玩，再一起去動物園。', '回到家，她把車票夾進筆記本，寫下第一次搭高鐵的心情。',
        '小彤想，旅行不只是去遠方，也是在路上學會做個有禮貌的乘客。'],
        [['小彤為什麼把垃圾放進自己的袋子？', ['她想保持車廂乾淨，有公德心', '車上沒有垃圾桶', '媽媽叫她帶回家', '垃圾是她的紀念品'], '她想保持車廂乾淨，有公德心', 3, '線索：她沒有把垃圾留在座位上，表示她注意保持環境乾淨。', '推論題'],
         ['這篇主要在說什麼？', ['小彤第一次搭高鐵的經驗', '高鐵開得非常快', '高雄的表姐很熱情', '車廂裡要輕聲說話'], '小彤第一次搭高鐵的經驗', 0, '全篇圍繞小彤第一次搭高鐵的所見與行為。', '主旨題']]],
      ['社區的公告欄', ['社區公告欄上貼了一張通知：星期日要停水四小時。', '媽媽看到後，提前裝了兩桶水。', '鄰居王奶奶年紀大，提不動水桶。', '爸爸主動幫王奶奶把水送到家門口。', '星期日停水時，大家都因為有準備而不慌張。',
        '停水那天早上，媽媽用事先裝好的水煮早餐，一點也不慌亂。', '爸爸還去敲王奶奶的門，問她水夠不夠用，需不需要幫忙。', '王奶奶笑著說，有鄰居照顧，自己住在這裡很安心。',
        '小朋友也學著節約用水，刷牙時把水龍頭關小，不浪費一滴水。', '下午水來了，大家把水桶洗乾淨放好，準備下次再用。', '里長在公告欄貼上感謝的話，謝謝住戶配合，也提醒大家節約用水。',
        '媽媽說，公告欄看起來不起眼，卻能幫大家提前做好準備。', '從那天起，小朋友經過公告欄，都會停下來看有沒有新通知。', '他們還把重要消息告訴鄰居，讓沒看到的人也能早點知道。',
        '社區因為大家互相提醒和幫忙，變得更像一個溫暖的大家庭。'],
        [['大家停水時不慌張的原因是什麼？', ['他們事先看到通知並做好準備', '停水時間很短', '水很快就來了', '公告欄貼得很清楚'], '他們事先看到通知並做好準備', 1, '線索：媽媽提前裝水、爸爸幫鄰居準備，所以停水時不慌張。', '推論題'],
         ['這篇主要在說什麼？', ['事先準備和互助讓生活更順利', '公告欄要貼通知', '停水時要裝兩桶水', '王奶奶提不動水桶'], '事先準備和互助讓生活更順利', 3, '提前準備加上爸爸幫助鄰居，是全篇的重點。', '主旨題']]],
      ['畫展的小畫家', ['小安的畫被選進學校畫展，他畫的是夜市。', '畫裡有攤位、燈籠，還有排隊買小吃的人。', '老師問他為什麼畫夜市，他說因為夜市最熱鬧。', '展出那天，許多同學站在畫前找自己喜歡的小吃。', '小安發現，把生活畫下來，大家都看得懂。',
        '放學後，小安帶媽媽來看畫展，指著畫裡的地瓜球攤位介紹。', '媽媽笑著說，畫裡排隊的人，好像真的能聽見夜市的熱鬧聲。', '老師把小安的畫放在入口附近，讓更多人一進門就能看見。',
        '有位同學說，他在畫裡找到自己最喜歡的珍珠奶茶，開心得不得了。', '小安聽了很驚訝，原來自己平常看到的景象，大家也都記得。', '回家路上，他開始注意路邊的早餐店和公園，想把更多生活畫下來。',
        '他帶著小本子，看到有趣的畫面就先畫幾筆，回家再慢慢完成。', '媽媽幫他把畫收進資料夾，說每一張都是成長的紀錄。', '小安決定下次畫菜市場，畫下賣菜阿姨和滿滿的水果。',
        '他明白，認真觀察生活，就能畫出讓人有感覺的作品。'],
        [['同學為什麼喜歡站在小安的畫前？', ['畫裡有他們熟悉的夜市景象', '畫的顏色最鮮豔', '小安是他們的好朋友', '畫展只有這一幅畫'], '畫裡有他們熟悉的夜市景象', 3, '線索：同學在畫前找自己喜歡的小吃，表示畫的是他們熟悉的生活。', '推論題'],
         ['這篇主要在說什麼？', ['把生活經驗畫下來，能引起共鳴', '夜市的小吃很好吃', '學校畫展很熱鬧', '小安畫畫很厲害'], '把生活經驗畫下來，能引起共鳴', 4, '最後一句點出主旨：把生活畫下來，大家都看得懂。', '主旨題']]],
      ['颱風後的校園', ['颱風過後，校園裡滿是落葉和樹枝。', '校長帶著老師和高年級學生一起清理。', '小威把樹枝搬到牆邊，妹妹負責掃落葉。', '中午時，操場恢復乾淨，可以上體育課了。', '校長說，大家一起動手，困難就變小了。',
        '體育課時，大家在乾淨的操場上跑步，好像颱風從來沒來過。', '小威看著牆邊堆好的樹枝，覺得自己也為學校出了一份力。', '妹妹把掃好的落葉裝進袋子，還提醒同學不要在濕地上奔跑。',
        '老師稱讚大家分工合作，有人搬、有人掃、有人檢查排水孔。', '校長說，遇到困難時不要只等別人，先想想自己能做什麼。', '放學前，全班檢查教室窗戶，確定下次颱風來時能關緊。',
        '他們還把校園裡的小樹扶正，幫它綁好支架。', '小威回家告訴爸爸，今天清理校園比上課還累，但很開心。', '爸爸說，愛護學校就像愛護自己的家，要大家一起維護。',
        '小威點點頭，決定以後看到校園有垃圾，也要主動撿起來。'],
        [['操場為什麼中午就能恢復乾淨？', ['全校師生一起分工清理', '颱風沒有帶來垃圾', '清潔公司來幫忙', '落葉自己被風吹走'], '全校師生一起分工清理', 1, '線索：校長、老師和學生一起清理，還分工合作，所以很快恢復。', '推論題'],
         ['這篇主要在說什麼？', ['團結合作能更快解決困難', '颱風會吹落樹枝', '操場要保持乾淨', '體育課很重要'], '團結合作能更快解決困難', 4, '校長最後一句就是主旨：大家一起動手，困難就變小了。', '主旨題']]],
      ['市場裡的算術', ['小琪陪媽媽去市場買水果。', '蘋果一顆二十元，媽媽買了五顆。', '小琪在心裡算：一共是一百元。', '她把一百元交給老闆，老闆笑著多送一顆橘子。', '媽媽說，數學在生活中真的用得到。',
        '回家路上，小琪抱著橘子，開心地說今天的數學課很有用。', '媽媽又考她，如果買三顆蘋果和兩顆橘子，要怎麼算錢。', '小琪慢慢想，先算蘋果的錢，再加上橘子的錢，答案一下就出來了。',
        '她發現，把大問題分成小步驟，算起來就不會亂。', '晚餐後，她把蘋果洗好切盤，請全家一起吃。', '爸爸咬了一口說，這蘋果是小琪自己算錢買的，特別甜。',
        '小琪把今天的經驗寫在數學作業旁邊，老師看了還畫了笑臉。', '下次去市場，她主動幫媽媽看價錢牌，比較哪一種水果比較划算。', '媽媽提醒她，算錢要仔細，找錢時也要再檢查一次。',
        '小琪明白，數學不只在課本裡，也藏在每天的生活裡。'],
        [['老闆為什麼多送一顆橘子？', ['他欣賞小琪會自己算錢', '橘子快賣完了', '媽媽是老顧客', '蘋果買太多了'], '他欣賞小琪會自己算錢', 2, '線索：小琪自己算出一百元並付錢，老闆笑著多送橘子，是對她的肯定。', '推論題'],
         ['這篇主要在說什麼？', ['數學能在生活中派上用場', '市場的水果很便宜', '蘋果一顆二十元', '老闆喜歡送橘子'], '數學能在生活中派上用場', 4, '媽媽最後一句點出主旨：數學在生活中真的用得到。', '主旨題']]],
      ['保護眼睛', ['小勳喜歡看平板，常常一看就是一小時。', '有一天，他覺得眼睛酸酸的，看黑板也有點模糊。', '醫生說，看螢幕三十分鐘就要休息，看遠方。', '小勳開始用計時器提醒自己休息。', '兩個星期後，他的眼睛舒服多了。',
        '小勳把計時器放在書桌上，時間一到，就站起來看窗外的樹。', '一開始他覺得麻煩，常常想再多看五分鐘平板。', '媽媽陪他一起休息，兩個人比賽誰先找到遠處的招牌。',
        '慢慢地，小勳發現休息後再看書，眼睛比較不會酸。', '上課時，他看黑板也清楚多了，不用一直瞇著眼睛。', '老師稱讚他坐姿變好，還提醒全班下課要到走廊走走。',
        '週末全家去公園，小勳放下平板，跑去和朋友踢球。', '他覺得戶外的陽光和綠樹，比螢幕裡的畫面還舒服。', '睡覺前，他把平板交給媽媽充電，不再躲在被子裡偷看。',
        '小勳想，保護眼睛是每天的小習慣，要一直堅持下去。'],
        [['小勳眼睛不舒服的原因可能是什麼？', ['長時間看平板，沒有休息', '黑板的字太小', '教室的光線太亮', '他睡得太少'], '長時間看平板，沒有休息', 0, '線索：他常常一看平板就是一小時，之後眼睛酸、看黑板模糊。', '推論題'],
         ['這篇主要在說什麼？', ['養成休息習慣，保護眼睛', '平板不能看太久', '醫生會檢查眼睛', '計時器很好用'], '養成休息習慣，保護眼睛', 2, '從醫生建議到用計時器休息、眼睛變舒服，主旨是保護眼睛的習慣。', '主旨題']]],
      ['合唱團的練習', ['學校合唱團要參加比賽，每星期練習三次。', '一開始，大家唱得快慢不一，聲音很亂。', '老師讓大家看著指揮的手勢，一起呼吸。', '練習一個月後，歌聲變得整齊又好聽。', '比賽那天，他們拿到優等獎。',
        '拿到優等獎那天，大家抱在一起歡呼，老師也笑得合不攏嘴。', '回學校的路上，同學們還小聲唱著比賽的歌，捨不得停下來。', '有人說，一開始唱得亂七八糟，沒想到練習後能變得這麼整齊。',
        '老師說，合唱最重要的不是誰最大聲，而是大家一起配合。', '小朋友回想起看指揮手勢、一起呼吸的練習，覺得每一分鐘都值得。', '校長在朝會表揚合唱團，還請他們在畢業典禮上表演。',
        '大家決定繼續練習新歌，讓學弟妹也能加入一起唱。', '練習時，高年級同學主動教低年級看譜，氣氛變得更溫暖。', '他們發現，耐心練習和互相幫忙，能讓團隊一起進步。',
        '歌聲從音樂教室傳出來，像把大家的心都連在一起。'],
        [['合唱團歌聲變整齊的原因是什麼？', ['大家看指揮手勢，配合呼吸練習', '老師換了一首歌', '參加的人變少了', '比賽的場地比較大'], '大家看指揮手勢，配合呼吸練習', 2, '線索：老師讓大家看指揮手勢、一起呼吸，練習後歌聲整齊了。', '推論題'],
         ['這篇主要在說什麼？', ['持續練習和配合能帶來好成績', '合唱比賽很難得獎', '指揮的手勢很重要', '每星期要練習三次'], '持續練習和配合能帶來好成績', 3, '從唱得亂到練習整齊得獎，重點是持續練習與配合。', '主旨題']]],
      ['海邊的燈塔', ['漁港旁有一座白色燈塔，已經站了一百年。', '夜晚時，燈塔的光會一圈一圈轉動。', '漁夫說，看到燈光，就知道回家的方向。', '現在有衛星導航，燈塔仍然每天亮著。', '守塔的伯伯說，它也是漁港的守護者。',
        '假日，小朋友跟著守塔的伯伯，慢慢爬上燈塔的樓梯。', '伯伯說，每天都要檢查燈泡和玻璃，確定晚上能準時亮起。', '站在高處往下看，漁船一艘艘停在港邊，像排隊回家的小孩。',
        '小朋友問，現在有導航，為什麼還需要燈塔。', '伯伯笑著說，機器會沒電，但燈塔的光一直陪著漁夫，也陪著漁港。', '傍晚，漁船陸續回港，燈塔的光在海面上閃閃發亮。',
        '漁夫們向伯伯揮手，謝謝他每天守著這盞燈。', '小朋友把燈塔畫下來，畫裡有海浪、漁船和溫暖的黃光。', '回家後，他把畫貼在牆上，提醒自己要做個可靠的人。',
        '他想，守護別人的人，就像燈塔一樣安靜又重要。'],
        [['燈塔對漁夫最重要的幫助是什麼？', ['在夜晚指引回家的方向', '照亮漁港的市場', '讓遊客拍照', '預報天氣變化'], '在夜晚指引回家的方向', 2, '線索：漁夫說看到燈光就知道回家的方向。', '推論題'],
         ['這篇主要在說什麼？', ['燈塔長久守護著漁港和漁夫', '燈塔已經一百年了', '衛星導航比燈塔方便', '漁港晚上很熱鬧'], '燈塔長久守護著漁港和漁夫', 4, '最後一句點出主旨：燈塔是漁港的守護者。', '主旨題']]],
      ['分享的便當', ['小柔的便當裡有媽媽做的滷蛋和青菜。', '同桌的小凱忘了帶便當，肚子咕嚕咕嚕叫。', '小柔把滷蛋分一半給小凱，還分他一些飯。', '老師看到後，幫小凱買了麵包，謝謝小柔的分享。', '小凱說，這是他吃過最溫暖的一餐。',
        '隔天，小凱帶了兩個飯糰到學校，說要請小柔吃一個。', '小柔笑著收下，說昨天的滷蛋分一半，今天換她嚐嚐小凱媽媽的手藝。', '老師看見了，提醒大家出門前檢查書包，免得又忘記帶便當。',
        '小凱不好意思地摸摸頭，說自己昨晚已經把便當盒放在書包旁邊。', '午餐時間，兩個人邊吃邊聊天，覺得飯糰和青菜都特別好吃。', '旁邊的同學也分享水果，桌上一下子變得熱鬧起來。',
        '小柔發現，分享不只是給別人東西，也能讓友情變得更好。', '放學時，小凱謝謝小柔，說自己以後也會幫助需要的人。', '小柔回家告訴媽媽，今天的便當吃起來特別開心。',
        '媽媽笑著說，心意分出去，溫暖就會回到自己身上。'],
        [['小凱為什麼說這是最溫暖的一餐？', ['他感受到同學分享的心意', '便當的飯是熱的', '滷蛋特別好吃', '老師買了麵包'], '他感受到同學分享的心意', 2, '線索：小柔主動分一半滷蛋和飯給他，溫暖指的是這份心意。', '推論題'],
         ['這篇主要在說什麼？', ['分享能讓人感受到溫暖', '便當要帶滷蛋', '忘記帶便當很麻煩', '老師會幫忙買麵包'], '分享能讓人感受到溫暖', 4, '故事從分享便當到「最溫暖的一餐」，主旨是分享的溫暖。', '主旨題']]],
      ['登山步道', ['假日，我們全家去爬郊山的步道。', '爸爸提醒大家帶水，穿好走的鞋子。', '爬到一半，妹妹喊累，我們在涼亭休息。', '山頂的風很涼，可以看到整個城市。', '下山時，我們把垃圾都帶下山。',
        '下山路上，妹妹雖然累，卻堅持自己走，不讓爸爸背。', '爸爸在旁邊慢慢陪她，還提醒大家注意濕滑的石頭。', '媽媽把水壺遞給妹妹，說喝口水休息一下，再繼續往下走。',
        '大家看見路邊有別人丟的塑膠瓶，順手撿起來放進垃圾袋。', '妹妹說，山上的小鳥和樹木，不應該被垃圾打擾。', '回到山腳下，全家在涼亭吃水果，討論今天看到的風景。',
        '妹妹畫下山頂的城市，說下次還要再來爬一次。', '爸爸提醒，登山前要看天氣，帶水和穿好鞋，才能玩得安全。', '大家把垃圾分類丟好，才開心地搭車回家。',
        '這次登山讓全家更親近，也學會了愛護山林的重要。'],
        [['爸爸為什麼提醒大家帶水、穿好走的鞋子？', ['爬山需要補充水分，路也不好走', '山上沒有商店', '鞋子會被弄髒', '城市的風很大'], '爬山需要補充水分，路也不好走', 1, '線索：爬山會流汗、路程長，帶水和好走的鞋是基本準備。', '推論題'],
         ['這篇主要在說什麼？', ['全家登山的經驗與愛護山林', '山頂可以看到城市', '涼亭可以休息', '爬山要帶水'], '全家登山的經驗與愛護山林', 4, '從登山過程到把垃圾帶下山，寫的是全家登山與愛護山林。', '主旨題']]],
      ['新同學', ['班上來了一位新同學，叫小恩，剛從台南搬來。', '下課時，小恩一個人坐在座位上看書。', '小潔走過去，邀請她一起玩跳繩。', '小恩笑著點頭，還說了一句台南的問候話。', '放學時，小恩說：「今天我交到朋友了。」',
        '第二天，小恩帶了一包台南的蝦餅，分給班上同學吃。', '大家邊吃邊問她台南有什麼好玩的地方，她開心地介紹老街和安平古堡。', '小潔邀請她加入跳繩隊，還教她學校操場和圖書館的位置。',
        '小恩發現，新學校的同學都很友善，自己不再那麼緊張。', '老師請小恩分享搬家的心情，她說一開始害怕，現在覺得很溫暖。', '放學時，幾個同學陪她走到校門口，約好明天一起吃早餐。',
        '小恩回家告訴媽媽，今天不只交到朋友，還學會了新遊戲。', '媽媽笑著說，主動打招呼和分享，就能更快融入新環境。', '小潔也覺得，幫助新同學，讓自己交到了一個好朋友。',
        '班上因為小恩的到來，多了許多新的故事和笑聲。'],
        [['小恩下課時一個人看書，可能的心情是什麼？', ['剛到新環境，有點害羞', '她不喜歡跳繩', '她想把書看完', '她在等媽媽來接'], '剛到新環境，有點害羞', 0, '線索：她剛搬來、是新同學，一個人坐著，多半是還不熟悉、有點害羞。', '推論題'],
         ['這篇主要在說什麼？', ['主動邀請新同學，讓她融入班級', '台南的問候話很有趣', '下課玩跳繩很開心', '搬家是一件辛苦的事'], '主動邀請新同學，讓她融入班級', 2, '小潔主動邀請，小恩交到朋友，主旨是幫助新同學融入。', '主旨題']]],
      ['舊書交換日', ['學校舉辦舊書交換日，同學把看過的書帶來。', '小蓁帶來一本故事書，換到一本關於昆蟲的圖鑑。', '她發現圖鑑裡有自己在公園看過的蝴蝶。', '老師說，交換書能讓好書被更多人讀到。', '回家後，小蓁把圖鑑放在書桌上，準備慢慢看。',
        '晚上，小蓁翻開昆蟲圖鑑，一頁一頁慢慢看。', '她找到在公園看過的蝴蝶，還把名字和特徵抄在筆記本上。', '媽媽問她為什麼這麼認真，她說想下次去公園時認出更多昆蟲。',
        '週末，全家去公園散步，小蓁帶著圖鑑，邊走邊找小昆蟲。', '她發現一隻瓢蟲停在葉子上，趕快對照圖鑑，確認牠的名字。', '爸爸稱讚她把書裡的知識用到生活裡，觀察得更仔細。',
        '回家後，小蓁把舊的故事書整理好，準備下次交換日再帶來。', '她想，自己的書能讓別人開心，別人的書也能帶自己認識新世界。', '老師說，交換書不只是換一本書，也是交換閱讀的快樂。',
        '小蓁把圖鑑放在床邊，決定每天睡前看幾頁，慢慢讀完。'],
        [['小蓁為什麼對換到的圖鑑特別有興趣？', ['圖鑑裡有她在公園見過的昆蟲，能對照觀察', '圖鑑是全班最厚的一本書', '老師指定她一定要換圖鑑', '同學都換了同一本圖鑑'], '圖鑑裡有她在公園見過的昆蟲，能對照觀察', 2, '線索：她發現圖鑑裡有自己在公園看過的蝴蝶，所以特別有興趣。', '推論題'],
         ['這篇主要在說什麼？', ['舊書交換能讓好書被更多人閱讀', '圖鑑比故事書好看', '公園裡有很多蝴蝶', '書桌上要放一本圖鑑'], '舊書交換能讓好書被更多人閱讀', 3, '老師的話點出重點：交換書能讓好書被更多人讀到。', '主旨題']]],
      ['樓梯間的燈', ['公寓樓梯間的燈壞了，晚上大家走路都要小心。', '管理員貼出通知，說明天會請人來修。', '住在三樓的伯伯先在樓梯口放了手電筒，方便鄰居使用。', '第二天燈修好了，大家經過都說亮多了。', '媽媽說，發現問題先通知、互相幫忙，住起來更安心。',
        '那天晚上，住戶們經過樓梯間，都覺得亮亮的很安心。', '三樓伯伯把手電筒收回來，還檢查電池，準備下次需要時再用。', '媽媽帶小朋友謝謝伯伯，說他的貼心讓大家走路更安全。',
        '管理員也貼出通知，提醒住戶發現問題要早點告訴他。', '小朋友學到，公共的地方需要大家一起維護，不能只等別人。', '後來，樓梯間又換了新的感應燈，人一走近就會自動亮起。',
        '大家經過時都說，社區變得更方便，晚上回家也不害怕了。', '伯伯笑著說，鄰居互相幫忙，住起來才會舒服。', '小朋友把這件事告訴同學，還說自己家社區很溫暖。',
        '他想，以後看到需要幫忙的地方，也要主動伸出手。', '從此，鄰居們見面都會互相問好，感情比以前更好了。'],
        [['伯伯放手電筒的原因是什麼？', ['讓鄰居在燈修好前能看清樓梯', '手電筒快沒電了', '他想把手電筒賣給鄰居', '樓梯間太熱了'], '讓鄰居在燈修好前能看清樓梯', 2, '線索：燈壞了、明天才修，伯伯放手電筒方便鄰居使用。', '推論題'],
         ['這篇主要在說什麼？', ['通知問題並互相幫忙，讓社區生活更安心', '手電筒比電燈好用', '公寓的燈常常壞掉', '晚上不要走樓梯'], '通知問題並互相幫忙，讓社區生活更安心', 4, '最後一句點出主旨：先通知、互相幫忙，住起來更安心。', '主旨題']]],
      ['練習演講', ['小宇要參加班上的說故事比賽。', '他在家對著鏡子練習，發現自己講得太快。', '媽媽建議他講到重要的地方停一下，讓聽的人跟得上。', '比賽那天，他慢慢講，同學都聽得很專心。', '雖然沒有得名，他覺得自己比以前更敢上台了。',
        '回家後，小宇把比賽的經驗告訴媽媽，說自己雖然緊張，但沒有忘詞。', '媽媽稱讚他慢慢講，讓聽的人能跟上故事的發展。', '小宇發現，練習不只是背熟，還要想想聽眾聽得懂不懂。',
        '下一次班會，老師請他分享練習的方法，給同學參考。', '他站在台上，先深呼吸，再慢慢說出自己的心得。', '同學們聽得很專心，還問他怎麼克服上台的害怕。',
        '小宇說，對著鏡子練習和停頓一下，真的很有幫助。', '老師說，進步不一定要得名，敢站上台就是很大的成長。', '小宇把故事稿收進資料夾，準備下次比賽再挑戰一次。',
        '他相信，只要持續練習，自己會一次比一次更勇敢。', '媽媽把他的進步記在聯絡簿上，鼓勵他繼續勇敢練習。'],
        [['講得慢一點為什麼有幫助？', ['聽的人比較跟得上故事內容', '比賽的時間會變長', '鏡子看得更清楚', '同學比較不會睡著'], '聽的人比較跟得上故事內容', 2, '線索：媽媽說停一下讓聽的人跟得上，比賽時同學也聽得很專心。', '推論題'],
         ['這篇主要在說什麼？', ['練習和調整方法，能讓自己更進步', '說故事比賽一定要得名', '對著鏡子練習最重要', '講故事要越快越好'], '練習和調整方法，能讓自己更進步', 4, '從發現太快、調整速度到更敢上台，重點是練習與改進。', '主旨題']]],
      ['河川巡守隊', ['社區有一支河川巡守隊，每個月沿著河邊走一圈。', '他們記錄水鳥的數量，也檢查有沒有人亂倒垃圾。', '有一次，他們發現排水口流出奇怪顏色的水，立刻通知環保單位。', '後來查出是工廠偷排廢水，被要求改善。', '巡守隊的阿姨說，河是大家的，要一起守護。',
        '工廠改善後，河水慢慢變清，水鳥又回到河邊覓食。', '巡守隊的阿姨帶小朋友觀察白鷺鷥，教他們不要大聲吵鬧。', '小朋友把看到的鳥畫下來，還記錄河邊有沒有垃圾。',
        '他們發現，保護河川不只是撿垃圾，也要留意奇怪的排水。', '里長表揚巡守隊，謝謝他們每個月不怕曬太陽、沿著河邊檢查。', '阿姨說，河水乾淨，大家喝水、種田和玩耍都更安心。',
        '社區還在河邊立了告示牌，提醒大家不要亂倒垃圾和廢水。', '小朋友約定，假日要跟家人來河邊散步，順手撿起看到的垃圾。', '他們看著夕陽照在河面上，覺得這條河像大家共同的寶貝。',
        '巡守隊繼續往前走，守護河川的心，也傳給了下一代。', '大家相約下個月再一起來，讓乾淨的河水一直陪著社區生活。'],
        [['巡守隊通知環保單位的原因是什麼？', ['發現可能污染河川的異常排水', '河邊的水鳥太多了', '想請環保單位來散步', '排水口太小了'], '發現可能污染河川的異常排水', 2, '線索：排水口流出奇怪顏色的水，後來查出是工廠偷排廢水。', '推論題'],
         ['這篇主要在說什麼？', ['大家一起巡守，才能保護河川環境', '水鳥的數量要記錄下來', '工廠都蓋在河邊', '巡守隊每個月走一次'], '大家一起巡守，才能保護河川環境', 4, '最後一句點出主旨：河是大家的，要一起守護。', '主旨題']]],
      ['阿公的工具箱', ['阿公的工具箱裡，螺絲起子、扳手都排得整整齊齊。', '每次用完，他都把工具擦乾淨放回原位。', '小凱問為什麼要這麼麻煩，阿公說工具照顧好，下次要用才找得到。', '有一次鄰居的椅子鬆了，阿公馬上拿出工具幫忙修好。', '小凱開始學阿公，把自己的文具也收整齊。',
        '小凱把文具收整齊後，找東西的速度真的變快了。', '上課前，他一下就找到尺和橡皮擦，不再慌慌張張翻書包。', '老師稱讚他的桌面很整齊，還請他分享整理的方法。',
        '小凱說，跟阿公學的，用完東西要放回原來的位置。', '週末，阿公教他用螺絲起子修玩具車，還提醒他要小心使用工具。', '小凱慢慢轉著螺絲，發現把事情一步一步做好，很有成就感。',
        '鄰居又來借扳手，阿公馬上找到，鄰居連聲道謝。', '小凱看著整齊的工具箱，覺得整理也是一種照顧東西的方法。', '回家後，他把玩具和書本分類放好，房間變得清爽許多。',
        '他想，好習慣能讓生活更方便，也能幫助到別人。', '阿公看著小凱整齊的書桌，笑著說好習慣要從小地方慢慢養成。'],
        [['阿公把工具放回原位的好處是什麼？', ['下次需要時能很快找到並使用', '工具箱會變得更大', '鄰居會常常來借工具', '文具就不會不見了'], '下次需要時能很快找到並使用', 2, '線索：阿公說工具照顧好，下次要用才找得到。', '推論題'],
         ['這篇主要在說什麼？', ['養成收拾整理的習慣，做事更方便', '阿公的工具是全社區最多的', '椅子鬆了要趕快修理', '文具要排得整整齊齊'], '養成收拾整理的習慣，做事更方便', 4, '小凱學阿公收整齊文具，說明整理習慣的好處。', '主旨題']]],
      ['籃球隊的傳球', ['小哲加入籃球隊，一開始總想自己投籃。', '教練說，隊友位置更好時，把球傳出去，進球機會更大。', '練習賽中，小哲把球傳給站在籃下的隊友，果然得分了。', '隊友拍拍他的肩膀說謝謝。', '那天以後，小哲發現傳球也能讓自己很開心。',
        '練習賽後，教練請大家圍成一圈，討論今天的表現。', '小哲說，傳球給隊友得分時，自己比投進球還開心。', '隊友笑著說，有小哲傳球，大家跑位時更有信心。',
        '教練提醒，籃球是團隊運動，每個人都要看見隊友的位置。', '下一次練習，小哲主動練習傳球，還學著用眼神和隊友配合。', '比賽時，他幾次把球傳到空檔，讓隊友輕鬆得分。',
        '觀眾為他們歡呼，說這支球隊配合得真好。', '小哲發現，幫助隊友成功，自己也會跟著進步。', '回家後，他把球鞋擦乾淨，期待下一次和大家一起練習。',
        '他明白，團隊合作的力量，比一個人逞強還要大。', '教練看著大家互相鼓勵，知道這支球隊會越來越有默契。'],
        [['教練建議傳球的原因是什麼？', ['位置好的隊友更容易得分', '小哲完全不會投籃', '傳球比較不累', '比賽規定不能自己投籃'], '位置好的隊友更容易得分', 1, '線索：教練說隊友位置更好時傳球，進球機會更大。', '推論題'],
         ['這篇主要在說什麼？', ['團隊合作比一個人表現更重要', '籃球隊的練習很辛苦', '站在籃下最容易得分', '教練說的話都要聽'], '團隊合作比一個人表現更重要', 4, '從只想自己投籃到傳球得分、感到開心，重點是團隊合作。', '主旨題']]],
      ['早市的豆腐店', ['市場裡的豆腐店，天還沒亮就開始磨豆漿。', '老闆娘說，豆腐要新鮮，每天做多少賣多少，不想留到隔天。', '許多老客人習慣一早來買，還會自備容器。', '老闆娘把少用塑膠袋省下的錢，捐給社區的老人食堂。', '大家說，這家店的豆腐好吃，心意也溫暖。',
        '那天早上，一位小朋友跟著媽媽來買豆腐，還自備了保鮮盒。', '老闆娘笑著把豆腐放進盒子，稱讚他是環保小尖兵。', '媽媽說，自備容器少用塑膠袋，回家也不用整理一堆垃圾。',
        '旁邊的老客人聽見了，也決定下次帶自己的容器來。', '老闆娘把省下的錢投進捐款箱，說要幫老人食堂加菜。', '小朋友問，為什麼要捐錢給老人食堂。',
        '老闆娘說，社區裡的長輩照顧過大家，現在換我們回報他們。', '中午，媽媽用豆腐煮湯，小朋友喝得津津有味。', '他覺得這碗湯不只好吃，還有幫助別人的溫暖。',
        '從那天起，全家去市場都記得帶購物袋和容器。', '老闆娘望著熱鬧的市場，心想用心做豆腐、善待鄰居，就是最踏實的生意。'],
        [['老客人自備容器，可能的原因是什麼？', ['減少使用塑膠袋，比較環保', '豆腐會變得比較甜', '容器裝得比較多', '老闆娘不賣塑膠袋'], '減少使用塑膠袋，比較環保', 3, '線索：老闆娘把少用塑膠袋省下的錢捐出去，表示自備容器能減少塑膠袋。', '推論題'],
         ['這篇主要在說什麼？', ['豆腐店用心經營，也回饋社區', '早市天還沒亮就開門', '豆漿要慢慢磨才好喝', '老人食堂需要很多豆腐'], '豆腐店用心經營，也回饋社區', 3, '從每天現做、自備容器到捐錢給老人食堂，寫的是用心與回饋。', '主旨題']]],
      ['博物館的導覽', ['我們去博物館看展覽，導覽員姐姐帶著大家慢慢看。', '她不只介紹展品的年代，還講背後的小故事。', '小恩原本覺得古物很無聊，聽完故事後，開始仔細看上面的花紋。', '回家後，她把最喜歡的一件展品畫下來。', '媽媽說，了解故事，東西就變得有生命了。',
        '回家後，小恩把畫好的展品拿給爸爸看，講起背後的故事。', '爸爸聽得入迷，說原來一件古物藏著這麼多人的生活。', '小恩發現，仔細看花紋，能猜出以前的人喜歡什麼圖案。',
        '下一次去博物館，她主動拿著導覽單，一件一件慢慢看。', '她還把問題寫在筆記本上，準備問導覽員姐姐。', '導覽員姐姐稱讚她觀察仔細，還介紹了另一件有趣的展品。',
        '小恩覺得，博物館不再無聊，反而像一本立體的故事書。', '媽媽說，了解歷史能讓我們更珍惜現在的生活。', '回家路上，小恩決定把博物館的見聞寫進日記。',
        '她想，以後看任何東西，都要多問背後有什麼故事。', '她還邀請同學下次一起去，親自聽聽展品背後那些動人的故事。'],
        [['小恩態度改變的原因是什麼？', ['導覽的故事讓她對展品產生興趣', '展品的花紋自己變了', '博物館的冷氣很涼', '媽媽要求她回家畫畫'], '導覽的故事讓她對展品產生興趣', 2, '線索：她原本覺得古物無聊，聽完故事後開始仔細看花紋。', '推論題'],
         ['這篇主要在說什麼？', ['了解背後的故事，能讓人更親近歷史文物', '博物館的展品都很古老', '導覽員姐姐講話很好聽', '畫畫能幫助記住展品'], '了解背後的故事，能讓人更親近歷史文物', 4, '最後一句點出主旨：了解故事，東西就變得有生命了。', '主旨題']]],
      ['地震演練', ['學校每學期都會做地震演練。', '老師教大家先趴下、掩護、穩住，躲在堅固的桌子旁。', '演練時，小安發現自己的書包擋住了走道，趕快把它移開。', '老師說，通道保持暢通，疏散時才不會跌倒。', '大家把演練當真的做，動作越來越熟練。',
        '演練結束後，老師請大家說說今天學到了什麼。', '小安說，走道不能放書包，疏散時大家才能快速通過。', '同學們檢查自己的座位，把書包掛好，椅子推回桌下。',
        '老師提醒，地震來時不要慌，先保護頭部，再聽指示疏散。', '大家練習蹲下、掩護、穩住，動作一次比一次熟練。', '校長說，演練認真，真的遇到地震時才不會手忙腳亂。',
        '回家後，小安告訴媽媽，家裡也要準備手電筒和水。', '全家一起檢查櫃子，把容易倒的東西固定好。', '小安還把避難包放在門口，裡面有水、餅乾和哨子。',
        '他明白，事先準備和認真演練，能讓自己和家人更安全。', '老師把演練照片貼在教室後面，提醒大家安全永遠最重要。'],
        [['小安移開書包的原因是什麼？', ['讓走道暢通，疏散時更安全', '書包太重了', '老師要檢查書包', '桌子旁邊太擠了'], '讓走道暢通，疏散時更安全', 3, '線索：老師說通道保持暢通，疏散時才不會跌倒。', '推論題'],
         ['這篇主要在說什麼？', ['認真演練，才能在地震時保護自己', '書包不能放在走道上', '桌子要選最堅固的', '每學期都要做演練'], '認真演練，才能在地震時保護自己', 4, '大家把演練當真的做、動作熟練，重點是認真演練保護自己。', '主旨題']]],
      ['校園的落葉堆肥', ['秋天，校園裡落葉很多。', '老師帶大家把落葉掃起來，放進堆肥箱。', '過了幾個月，落葉變成黑黑的堆肥，聞起來有泥土的味道。', '大家把堆肥撒在菜園裡，青菜長得更茂盛。', '小真說，原來落葉不是垃圾，是植物的養分。',
        '青菜收成後，大家把菜洗乾淨，煮成一鍋熱湯分享。', '小真喝了一口說，這是落葉變成的養分，養大的青菜。', '同學們笑著說，原來秋天的落葉，冬天還能幫忙種菜。',
        '老師帶大家觀察堆肥箱，裡面有小蟲和潮濕的泥土。', '她說，大自然有自己的循環，東西用完不一定是垃圾。', '大家把新的落葉掃進堆肥箱，期待下一次的堆肥完成。',
        '小朋友還在菜園旁立了小牌子，寫著落葉堆肥區。', '他們提醒學弟妹，不要把塑膠袋丟進堆肥箱。', '放學時，小真看著茂盛的青菜，心裡很有成就感。',
        '她想，學會再利用，就能減少垃圾，也照顧地球。'],
        [['落葉能幫助青菜生長的原因是什麼？', ['落葉分解成堆肥，成為植物的養分', '落葉把蟲子都趕走了', '堆肥箱裡很溫暖', '青菜喜歡黑色的東西'], '落葉分解成堆肥，成為植物的養分', 4, '線索：小真說落葉是植物的養分，青菜也長得更茂盛。', '推論題'],
         ['這篇主要在說什麼？', ['把落葉再利用，能減少垃圾又幫助植物', '秋天的落葉特別多', '菜園裡要撒很多堆肥', '泥土的味道很好聞'], '把落葉再利用，能減少垃圾又幫助植物', 2, '落葉變堆肥再撒回菜園，是把資源再利用的例子。', '主旨題']]],
      ['行動圖書車', ['每個月，行動圖書車會開到山上的小學。', '車上載著故事書和繪本，停在操場邊讓小朋友借書。', '圖書車的叔叔記得每個小朋友喜歡的書，會特別幫他們留下來。', '有一次下大雨，車子還是慢慢開上山。', '校長說，這台車帶來的不只是書，還有閱讀的快樂。',
        '借書那天，小朋友排隊上車，挑選自己喜歡的故事書。', '叔叔記得小美喜歡動物書，特地留了一本關於貓頭鷹的繪本。', '小美抱著書笑得好開心，說叔叔好像知道她的心事。',
        '下雨那次，車子慢慢開上山，大家在教室裡等得有點著急。', '看到圖書車出現，小朋友歡呼起來，跑到門口迎接叔叔。', '叔叔說，答應小朋友的事要做到，雨再大也要小心開車來。',
        '校長謝謝叔叔，讓山上的孩子也能讀到新書。', '小朋友把讀完的書還回來，還分享自己最喜歡的故事。', '他們約定，下個月圖書車來時，要帶自己畫的讀書心得。',
        '這台車載著書，也載著大家對閱讀的期待和快樂。', '山上的風吹過操場，翻動著書頁，好像也在陪小朋友一起讀故事。'],
        [['叔叔幫小朋友留書，表示他怎麼樣？', ['他用心記得並照顧小朋友的喜好', '他的記性不太好', '車上的書太少了', '校長要求他這樣做'], '他用心記得並照顧小朋友的喜好', 2, '線索：他記得每個小朋友喜歡的書，還特別幫他們留下來。', '推論題'],
         ['這篇主要在說什麼？', ['行動圖書車把閱讀的快樂帶到山上', '圖書車每個月來一次', '下雨天開車要小心', '繪本比故事書好看'], '行動圖書車把閱讀的快樂帶到山上', 4, '校長最後一句點出主旨：帶來的不只是書，還有閱讀的快樂。', '主旨題']]],
      ['媽媽的記帳本', ['媽媽有一個記帳本，每天把買東西的錢記下來。', '月底，她發現買飲料花了不少錢。', '全家討論後，決定出門自己帶水壺，少買飲料。', '省下來的錢，他們存進撲滿，準備暑假去旅行。', '小磊說，記帳讓他知道錢花到哪裡去了。',
        '暑假快到時，撲滿變得沉甸甸的，全家一起打開來數錢。', '小磊發現，少買飲料省下的錢，真的夠去一趟小旅行。', '他們討論要去哪裡玩，最後決定去海邊看夕陽、吃海鮮。',
        '媽媽說，記帳不是不花錢，而是把錢花在重要的地方。', '小磊也開始記自己的零用錢，買文具前會先想一想。', '他發現，衝動買玩具的次數變少，存錢的速度變快了。',
        '爸爸稱讚他學會管理金錢，還幫他準備了一個小錢包。', '旅行那天，全家帶著水壺出門，笑著說這是記帳的功勞。', '小磊看著海邊的夕陽，覺得努力存錢的感覺真好。',
        '他決定繼續記帳，為下一個目標慢慢存錢。'],
        [['全家帶水壺出門的原因是什麼？', ['減少買飲料的支出，把錢存下來', '水壺裡的水比較甜', '飲料店都關門了', '暑假不能買飲料'], '減少買飲料的支出，把錢存下來', 2, '線索：買飲料花了不少錢，少買飲料能把錢存進撲滿。', '推論題'],
         ['這篇主要在說什麼？', ['記帳能幫助全家管理金錢、達成目標', '媽媽的記帳本很漂亮', '撲滿存滿才能去旅行', '飲料花了很多錢'], '記帳能幫助全家管理金錢、達成目標', 4, '從記帳發現支出、調整習慣到存錢旅行，重點是管理金錢。', '主旨題']]]
    ]
  };

  const READING_BANK = {};
  Object.keys(READING_RAW).forEach(lv => {
    READING_BANK[lv] = READING_RAW[lv].map((p, i) => ({
      id: `reading_${lv}_${String(i + 1).padStart(2, '0')}`,
      level: lv,
      title: p[0],
      sentences: p[1],
      questions: p[2].map(q => ({
        q: q[0],
        options: q[1].map(o => (Array.isArray(o) ? { emoji: o[0], text: o[1] } : { text: o })),
        ans: q[2], clue: q[3], why: q[4], kind: q[5]
      }))
    }));
  });

  // 3D 素材（v247 長尾全換）：選項圖依選項文字對照（同 emoji 不同意思可分圖），
  // spec='en:<en-pics slug>' 重用英文圖庫／'svg:<svg3d key>'（含 lt-* 新圖），
  // pic3dHtml chunk lazy 載入、未載入保底原 emoji；標題 📖 與偵探吉祥物同理。
  const READING_PIC = {
    '小狗': 'en:dog', '小貓': 'en:cat', '小兔': 'en:rabbit', '豆漿': 'svg:lt-soy-milk', '果汁': 'en:juice', '熱茶': 'en:tea',
    '雨傘': 'en:umbrella', '帽子': 'en:cap', '氣球': 'en:balloon', '番茄': 'en:tomato', '小黃瓜': 'en:cucumber',
    '茄子': 'en:eggplant', '洗手': 'svg:doctor-soap', '刷牙': 'svg:doctor-toothbrush', '穿鞋': 'en:sneakers',
    '貝殼': 'en:seashell', '石頭': 'en:rock', '螃蟹': 'en:crab', '糖葫蘆': 'svg:lt-tanghulu', '冰淇淋': 'en:ice-cream',
    '甜甜圈': 'en:donut', '龍': 'en:dragon', '蝴蝶': 'svg:reading-butterfly', '小鳥': 'svg:phonics-bird',
    '長頸鹿': 'en:giraffe', '猴子': 'en:monkey', '大象': 'en:elephant', '澆水': 'en:watering-can', '剪葉子': 'en:scissors',
    '唱歌': 'en:sing', '公車': 'en:bus', '腳踏車': 'en:bicycle', '火車': 'en:train', '牛奶': 'en:milk', '麵包': 'en:bread',
    '蘋果': 'svg:reading-apple', '青蛙': 'en:frog', '小魚': 'en:fish', '鴨子': 'en:duck', '草莓': 'svg:reading-strawberry',
    '巧克力': 'en:chocolate', '檸檬': 'en:lemon', '雞蛋': 'en:egg', '紅蘿蔔': 'svg:reading-carrot', '風箏': 'en:kite',
    '泡泡': 'en:bubble', '看書': 'svg:reading-book', '畫畫': 'en:palette', '西瓜': 'en:watermelon',
    '香蕉': 'svg:reading-banana', '救火': 'en:fire-truck', '游泳': 'en:swim', '釣魚': 'en:fishing-rod', '信箱': 'en:mailbox',
    '書包': 'en:backpack', '籃子': 'en:basket', '地瓜': 'en:sweet-potato', '玉米': 'en:corn', '馬鈴薯': 'en:potato',
    '蜜蜂': 'en:bee', '瓢蟲': 'en:ladybug', '山洞': 'en:cave', '大橋': 'en:bridge', '車站': 'svg:lt-train-station',
    '紙飛機': 'svg:lt-paper-plane', '花': 'en:flower', '小船': 'en:boat', '太陽眼鏡': 'en:sunglasses', '圍巾': 'en:scarf',
    '蟲': 'en:caterpillar', '白飯': 'en:rice', '海綿': 'en:sponge', '毛巾': 'en:towel', '掃把': 'en:broom', '竹子': 'en:bamboo',
    '跳繩': 'en:jump-rope', '踢足球': 'en:soccer', '打籃球': 'en:basketball', '南瓜': 'en:pumpkin', '彩虹': 'en:rainbow',
    '月亮': 'svg:dialog-moon', '星星': 'en:star', '外婆': 'svg:dialog-grandma', '爺爺': 'en:grandpa',
    '老師': 'svg:dialog-teacher', '溫泉': 'en:hot-spring', '游泳池': 'en:swimming-pool', '海水': 'en:wave'
  };
  function readingPic(spec, size, emoji, wrapStyle) {
    return el('span', {
      class: 'reading-3d',
      'aria-hidden': 'true',
      style: wrapStyle || null,
      html: window.pic3dHtml ? window.pic3dHtml(spec, size, emoji) : (emoji || '')
    });
  }
  function reading3d(key, size, wrapStyle, emoji) {
    return readingPic('svg:' + key, size, emoji, wrapStyle);
  }

  function startReadingDetective() {
    const level = App.state.level;
    const isK = level === 'k';
    const bank = READING_BANK[level] || READING_BANK.g12;
    // 防重複以「篇」為單位
    const queue = App.smartShuffle('readingDetective_' + level, bank, x => x.id);
    const battle = App.createBattle({ capBossHp: 8 });
    const monster = battle.monster();
    let pIdx = 0, qIdx = 0, correct = 0, mistakes = 0, ended = false, locked = false;
    const history = [];

    // 注音：Ollie 全注音、珊珊近全注音（zyK＋難字表＋本遊戲補字），
    // Vic 不顯示注音（body.no-zhuyin；v195 起無注音開關）。
    const zyMap = Object.assign({},
      (window.MEASURE_DATA && window.MEASURE_DATA.zyK) || {},
      (window.MEASURE_DATA && window.MEASURE_DATA.zyHard) || {},
      READING_ZY_EXTRA);
    function zyText(str) {
      const frag = document.createDocumentFragment();
      for (const ch of [...str]) {
        frag.appendChild(zyMap[ch] ? rubyChar(ch, zyMap[ch]) : document.createTextNode(ch));
      }
      return frag;
    }

    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $body = el('div');

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $score.textContent = `🔍 找到 ${correct} / ${battle.bossMaxHp()} 條線索`;
    }

    function show() {
      if (ended) return;
      if (battle.isHeroDead() || battle.isBossDead()) return finish();
      locked = false;
      updateHud();
      $body.innerHTML = '';
      window.scrollTo(0, 0);
      const passage = queue[pIdx % queue.length];
      const question = passage.questions[qIdx];
      const storyText = passage.sentences.join('');
      const hist = {
        id: passage.id + '_' + qIdx,
        q: `《${passage.title}》${question.q}`,
        ans: question.ans,
        tip: question.why,
        wrong: false
      };
      history.push(hist);

      const $sentences = el('div', {
        class: 'reading-story', tabindex: '0', role: 'region',
        'aria-label': '故事文章，可以上下滑動閱讀'
      });
      // 線索句可能在捲動區下方：只捲文章區本身，不動整頁
      function scrollSentenceIntoView(node) {
        if (!node) return;
        const top = node.offsetTop - $sentences.offsetTop;
        $sentences.scrollTo({
          top: Math.max(0, top - $sentences.clientHeight / 3),
          behavior: 'smooth'
        });
      }
      const paraEvery = isK ? 3 : (level === 'g12' ? 4 : 3);
      const sentenceNodes = passage.sentences.map((s, i) => {
        if (i > 0 && i % paraEvery === 0) {
          $sentences.appendChild(el('span', { class: 'reading-para-break', 'aria-hidden': 'true' }));
        }
        const node = el('button', {
          type: 'button',
          class: 'reading-sentence',
          'data-clue': i === question.clue ? '1' : '0',
          title: '點一下朗讀這一句，並標記線索'
        }, zyText(s));
        node.addEventListener('click', () => {
          sentenceNodes.forEach(n => n.classList.remove('is-marked'));
          node.classList.add('is-marked');
          App.speak(s);
        });
        $sentences.appendChild(node);
        return node;
      });

      const roleText = isK
        ? '你是小偵探！聽故事，選出正確的圖片。故事框可以上下滑，點句子可以再聽一次。'
        : (level === 'g12'
          ? '你是小偵探！在故事裡找線索，答案就藏在某一句裡。文章框可以上下滑，點句子可以朗讀並標記線索。'
          : '你是小偵探！讀文章，用線索推論，或找出整篇的主旨。文章框可以上下滑，點句子可以標記線索。');

      const $card = el('div', { class: 'question-card reading-card' },
        App.speakBtn(() => storyText + question.q),
        // 吉祥物：偵探 3D 圖放題卡 role 框左側，說明文字在右（注音照常）
        el('div', { class: 'reading-role', style: 'display:flex;align-items:center;gap:10px' },
          reading3d('reading-detective', '3em', 'flex:0 0 auto;line-height:0', '🕵️'),
          el('span', { style: 'min-width:0' }, zyText(roleText))),
        el('div', { class: 'reading-title' },
          reading3d('reading-book', '1.5em', 'line-height:0;margin-right:4px', '📖'),
          zyText(`《${passage.title}》`)),
        el('div', { class: 'reading-scroll-hint', 'aria-hidden': 'true' }, '📜 文章上下滑動'),
        $sentences,
        el('div', { class: 'reading-q-row' },
          el('span', { class: 'reading-kind' }, question.kind),
          el('span', { class: 'reading-question' }, zyText(question.q))
        )
      );

      const $fb = el('div');
      const $opts = el('div', {
        class: 'options reading-opts' + (isK ? ' cols-3 is-k' : (question.options.length === 3 ? ' cols-3' : ''))
      });

      // 放大鏡：高亮正確線索句（不直接刪選項，讓孩子自己從線索推出答案）
      battle.setOptionHintFn(() => {
        if (locked || ended) return false;
        const clueNode = sentenceNodes[question.clue];
        if (!clueNode) return false;
        sentenceNodes.forEach(n => n.classList.remove('is-marked'));
        clueNode.classList.add('is-clue-hint');
        scrollSentenceIntoView(clueNode);
        $fb.innerHTML = '';
        $fb.appendChild(el('div', { class: 'feedback good reading-hint' },
          zyText('🔍 放大鏡找到線索了！看發亮的那一句，答案就藏在裡面。')));
        if (isK) App.speak(passage.sentences[question.clue]);
        return true;
      });

      shuffle(question.options).forEach(opt => {
        const btn = el('button', {
          class: 'opt reading-opt' + (isK ? ' is-k' : ''),
          'data-lens-wrong': opt.text !== question.ans ? '1' : '0',
          'data-ans': opt.text
        },
          opt.emoji
            ? readingPic(READING_PIC[opt.text], '1.8em', opt.emoji,
              'display:block;font-size:inherit;line-height:1;margin-bottom:2px;text-align:center')
            : null,
          el('span', { class: 'reading-opt-text' }, zyText(opt.text))
        );
        btn.addEventListener('click', () => {
          if (locked || ended || btn.disabled) return;
          if (opt.text === question.ans) {
            locked = true;
            correct++;
            btn.classList.add('correct');
            $opts.querySelectorAll('.opt').forEach(b => { b.disabled = true; });
            sentenceNodes.forEach(n => n.classList.remove('is-marked'));
            if (sentenceNodes[question.clue]) {
              sentenceNodes[question.clue].classList.add('is-clue-hint');
              scrollSentenceIntoView(sentenceNodes[question.clue]);
            }
            battle.hitBoss();
            App.confetti(24);
            updateHud();
            const isDone = battle.isHeroDead() || battle.isBossDead();
            const hasNextQ = qIdx + 1 < passage.questions.length;
            $fb.innerHTML = '';
            $fb.appendChild(el('div', { class: 'feedback good' },
              el('div', null, zyText(`🎉 找到線索了！答案是「${question.ans}」`)),
              el('span', { class: 'meaning' }, zyText(`💡 ${question.why}`)),
              el('div', { style: 'margin-top:12px' },
                el('button', {
                  class: 'pill-btn on reading-next',
                  onclick: () => {
                    if (isDone) return finish();
                    if (hasNextQ) { qIdx++; } else { pIdx++; qIdx = 0; }
                    show();
                  }
                }, isDone ? '🏆 看結算' : (hasNextQ ? '同一篇，下一題 ➡️' : '下一則故事 ➡️')))
            ));
            if (isK) App.speak(`答對了！答案是${question.ans}。`);
          } else {
            mistakes++;
            hist.wrong = true;
            btn.classList.add('wrong');
            btn.disabled = true;
            battle.hitHero();
            updateHud();
            $fb.innerHTML = '';
            $fb.appendChild(el('div', { class: 'feedback bad' },
              zyText(`😅 這不是線索指的答案喔，再讀一次故事找找看！被 ${monster.zh} 咬一口 (-${battle.bossAtk()} ❤️)`)));
            if (battle.isHeroDead()) {
              locked = true;
              $opts.querySelectorAll('.opt').forEach(b => { b.disabled = true; });
              setTimeout(finish, 1200);
            }
          }
        });
        // Ollie 看不懂字：選項名稱加朗讀鈕（只唸名稱、不選答；故事/題目已有朗讀）
        $opts.appendChild(isK ? App.withOptSpeak(btn, opt.text) : btn);
      });

      $body.append($card, $opts, $fb);
      // Ollie：自動朗讀故事＋問題（全注音輔助，聽故事選圖片）
      if (isK) App.speak(storyText + question.q);
    }

    function finish() {
      if (ended) return;
      ended = true;
      const lost = battle.isHeroDead();
      const { extra, modal } = App.buildQuizReview(history, '📖 閱讀理解小偵探解析');
      App.showResult({
        emoji: lost ? '💀' : '🏆',
        title: lost ? `被 LV.${monster.tier} ${monster.zh} 打敗了！` : `小偵探破案！打倒 LV.${monster.tier} ${monster.zh}！`,
        score: `找到 ${correct} / ${battle.bossMaxHp()} 條線索（答錯 ${mistakes} 次・剩餘 ${battle.heroHp()} ❤️）`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: startReadingDetective, extra, modal
      });
    }

    App.setScreen([el('div', { class: 'hud' }, $progress, $score), battle.el, $body],
      { title: `${App.levelTitle()}｜閱讀理解小偵探` });
    show();
  }


  App.games.picture = { start: startPicture };
  App.games.meaning = { start: startMeaning };
  App.games.blank = { start: startBlank };
  App.games.context = { start: startContext };
  App.games.search = { start: startSearch };
  App.games.frogRiver = { start: startFrogRiver };
  App.games.typoHunt = { start: startTypoHunt };
  App.games.readingDetective = { start: startReadingDetective, bank: READING_BANK };
})();
