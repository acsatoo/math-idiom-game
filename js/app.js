/* 核心：狀態、畫面切換、共用工具 */
(function () {
  const $app = document.getElementById('app');
  const $home = document.getElementById('btn-home');
  const $title = document.getElementById('top-title');
  const $zhuyin = document.getElementById('btn-zhuyin');
  const $sound = document.getElementById('btn-sound');

  const LEVELS = {
    k: { name: '大班', emoji: '🧸' },
    g3: { name: '三年級', emoji: '🎒' }
  };

  const state = {
    level: null,          // 'k' | 'g3'
    zhuyinG3: false,      // 三年級是否顯示注音
    sound: true
  };

  let cleanupFn = null;

  /* ---------- 工具 ---------- */
  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v == null || v === false) continue;
        if (k === 'class') node.className = v;
        else if (k === 'html') node.innerHTML = v;
        else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
        else node.setAttribute(k, v === true ? '' : v);
      }
    }
    for (const c of children.flat()) {
      if (c == null || c === false) continue;
      node.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    }
    return node;
  }

  const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const sample = (arr, n) => shuffle(arr).slice(0, n);

  // 把成語轉成帶注音的 <ruby>
  function rubyWord(word, zhuyin) {
    const frag = document.createDocumentFragment();
    [...word].forEach((ch, i) => frag.appendChild(rubyChar(ch, zhuyin && zhuyin[i])));
    return frag;
  }
  function rubyChar(ch, zy) {
    if (!zy) return document.createTextNode(ch);
    return el('ruby', null, ch, el('rt', null, zy));
  }

  /* ---------- 語音 ---------- */
  const synth = window.speechSynthesis;
  let zhVoice = null, enVoice = null;
  function pickVoice() {
    if (!synth) return;
    const voices = synth.getVoices();
    zhVoice =
      voices.find(v => /zh[-_]TW/i.test(v.lang)) ||
      voices.find(v => /zh[-_](HK|Hant)/i.test(v.lang)) ||
      voices.find(v => /^zh/i.test(v.lang)) || null;
    enVoice =
      voices.find(v => /en[-_]US/i.test(v.lang)) ||
      voices.find(v => /^en/i.test(v.lang)) || null;
  }
  if (synth) {
    pickVoice();
    synth.onvoiceschanged = pickVoice;
  }
  function speak(text) {
    if (!synth) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = zhVoice ? zhVoice.lang : 'zh-TW';
    if (zhVoice) u.voice = zhVoice;
    u.rate = state.level === 'k' ? 0.8 : 0.9;
    synth.speak(u);
  }
  function speakEn(text) {
    if (!synth) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = enVoice ? enVoice.lang : 'en-US';
    if (enVoice) u.voice = enVoice;
    u.rate = 0.82;
    synth.speak(u);
  }
  function speakBtn(getText) {
    if (!synth) return null;
    return el('button', {
      class: 'speak-btn', 'aria-label': '朗讀',
      onclick: (e) => { e.stopPropagation(); speak(typeof getText === 'function' ? getText() : getText); }
    }, '🔊');
  }

  /* ---------- 音效（Web Audio，不需要音檔） ---------- */
  let audioCtx = null;
  function tone(freq, start, dur, type = 'sine', vol = 0.18) {
    const t0 = audioCtx.currentTime + start;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(audioCtx.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }
  function sfx(kind) {
    if (!state.sound) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      if (kind === 'good') { tone(660, 0, 0.12); tone(880, 0.1, 0.2); }
      else if (kind === 'bad') { tone(300, 0, 0.18, 'triangle'); tone(220, 0.15, 0.25, 'triangle'); }
      else if (kind === 'slash') {
        tone(520, 0, 0.07, 'sawtooth', 0.11);
        tone(980, 0.05, 0.12, 'triangle', 0.16);
        tone(1240, 0.11, 0.14, 'sine', 0.14);
      } else if (kind === 'chomp') {
        tone(170, 0, 0.12, 'sawtooth', 0.18);
        tone(110, 0.09, 0.22, 'square', 0.14);
      } else if (kind === 'flip') { tone(520, 0, 0.06, 'square', 0.06); }
      else if (kind === 'win') { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.25)); }
    } catch (e) { /* 忽略不支援的瀏覽器 */ }
  }

  /* ---------- ROBLOX 方塊角色 SVG ---------- */
  const HERO_SVG = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <rect x="30" y="10" width="32" height="28" rx="6" fill="#f5cd30" stroke="#1b2230" stroke-width="4"/>
    <circle cx="40" cy="22" r="3" fill="#1b2230"/>
    <circle cx="52" cy="22" r="3" fill="#1b2230"/>
    <path d="M40 29 Q46 34 52 29" fill="none" stroke="#1b2230" stroke-width="3" stroke-linecap="round"/>
    <rect x="24" y="38" width="44" height="32" rx="4" fill="#0074bd" stroke="#1b2230" stroke-width="4"/>
    <rect x="12" y="40" width="12" height="26" rx="4" fill="#f5cd30" stroke="#1b2230" stroke-width="4"/>
    <rect x="68" y="40" width="12" height="26" rx="4" fill="#f5cd30" stroke="#1b2230" stroke-width="4"/>
    <rect x="28" y="70" width="16" height="22" rx="3" fill="#00b06f" stroke="#1b2230" stroke-width="4"/>
    <rect x="48" y="70" width="16" height="22" rx="3" fill="#00b06f" stroke="#1b2230" stroke-width="4"/>
    <rect x="78" y="14" width="10" height="36" rx="2" fill="#6ee7ff" stroke="#1b2230" stroke-width="3.5" transform="rotate(14 83 32)"/>
    <rect x="70" y="46" width="22" height="7" rx="2" fill="#f5821f" stroke="#1b2230" stroke-width="3" transform="rotate(14 81 49)"/>
  </svg>`;

  const DRAGON_SVG = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <polygon points="56,34 94,16 86,52" fill="#ff9f43" stroke="#1b2230" stroke-width="4" stroke-linejoin="round"/>
    <polygon points="62,40 90,28 84,48" fill="#f5cd30" stroke="#1b2230" stroke-width="3" stroke-linejoin="round"/>
    <rect x="34" y="44" width="42" height="34" rx="5" fill="#e03c31" stroke="#1b2230" stroke-width="4"/>
    <rect x="36" y="54" width="18" height="22" rx="3" fill="#f5cd30" stroke="#1b2230" stroke-width="3"/>
    <rect x="14" y="20" width="38" height="28" rx="5" fill="#e03c31" stroke="#1b2230" stroke-width="4"/>
    <polygon points="34,20 40,6 46,20" fill="#f5cd30" stroke="#1b2230" stroke-width="3.5" stroke-linejoin="round"/>
    <polygon points="44,20 50,8 54,20" fill="#f5cd30" stroke="#1b2230" stroke-width="3.5" stroke-linejoin="round"/>
    <rect x="20" y="27" width="9" height="8" rx="2" fill="#fff" stroke="#1b2230" stroke-width="2.5"/>
    <rect x="21" y="29" width="4" height="5" fill="#1b2230"/>
    <polygon points="16,44 22,52 27,44" fill="#fff" stroke="#1b2230" stroke-width="2.5"/>
    <polygon points="27,44 33,52 38,44" fill="#fff" stroke="#1b2230" stroke-width="2.5"/>
    <rect x="36" y="78" width="14" height="14" rx="3" fill="#c02a20" stroke="#1b2230" stroke-width="4"/>
    <rect x="58" y="78" width="14" height="14" rx="3" fill="#c02a20" stroke="#1b2230" stroke-width="4"/>
    <polygon points="76,66 96,58 92,76" fill="#e03c31" stroke="#1b2230" stroke-width="4" stroke-linejoin="round"/>
  </svg>`;

  /* ---------- 隨機抽怪獸（30 種 × 5 等級） ---------- */
  function pickMonster(excludeId) {
    const list = window.MONSTERS || [{ id: 'fire-dragon', zh: '噴火巨龍', en: 'Fire Dragon', tier: 4 }];
    const tiers = window.MONSTER_TIERS || { 4: { hp: 20, atk: 3, heroHp: 12, stars: '⭐⭐⭐⭐', zh: '傳說', en: 'Legend', color: '#f5821f' } };
    const pool = list.length > 1 && excludeId ? list.filter(x => x.id !== excludeId) : list;
    const base = pool[rand(0, pool.length - 1)];
    const t = tiers[base.tier] || tiers[1];
    return {
      id: base.id, zh: base.zh, en: base.en, tier: base.tier,
      hp: t.hp, atk: t.atk, heroHp: t.heroHp,
      stars: t.stars, tierZh: t.zh, tierEn: t.en, color: t.color
    };
  }

  /* ---------- 打怪闖關戰場元件 ---------- */
  function createBattle({ heroMaxHp, bossMaxHp, atk, isEn = false, endlessBoss = false } = {}) {
    let m = pickMonster();
    const hMax = heroMaxHp || m.heroHp;
    let bMax = bossMaxHp || m.hp;
    let bAtk = atk || m.atk;
    let heroHp = hMax;
    let bossHp = bMax;
    let slain = 0;

    const $heroHpTxt = el('span', null, `${heroHp} / ${hMax}`);
    const $bossHpTxt = el('span', null, `${bossHp} / ${bMax}`);
    const $heroFill = el('div', { class: 'hp-fill hero' });
    const $bossFill = el('div', { class: 'hp-fill boss' });
    const $bossInfo = el('div', { class: 'hp-label boss-label' });

    const $hero = el('div', { class: 'fighter hero', html: HERO_SVG });
    const $bossImg = el('img', { class: 'monster-img', alt: m.en });
    $bossImg.addEventListener('error', () => { $boss.innerHTML = DRAGON_SVG; });
    const $boss = el('div', { class: 'fighter boss' }, $bossImg);
    const $field = el('div', { class: 'battle-field' }, $hero, $boss);

    const stepNodes = [];
    const cap = Math.min(bMax, 15);
    for (let i = 0; i < cap; i++) stepNodes.push(el('div', { class: 'obby-step' }));
    const $track = endlessBoss ? null : el('div', { class: 'obby-track' }, stepNodes);

    const $stage = el('div', { class: 'battle-stage' },
      el('div', { class: 'battle-bars' },
        el('div', { class: 'hp-box' },
          el('div', { class: 'hp-label' }, el('span', null, isEn ? '🧱 HERO' : '🧱 方塊騎士'), $heroHpTxt),
          el('div', { class: 'hp-track' }, $heroFill)),
        el('div', { class: 'battle-vs' }, 'VS'),
        el('div', { class: 'hp-box' },
          $bossInfo,
          el('div', { class: 'hp-track' }, $bossFill))
      ),
      $field,
      $track
    );

    function renderBossMeta() {
      $bossInfo.innerHTML = '';
      $bossInfo.appendChild(el('span', { class: 'boss-title' },
        el('span', { class: 'tier-badge', style: `background:${m.color}` },
          isEn ? `LV.${m.tier}` : `LV.${m.tier}`),
        ' ', isEn ? m.en : m.zh,
        el('span', { class: 'atk-tag' }, isEn ? ` ATK ${bAtk}` : ` 攻${bAtk}`)
      ));
      $bossInfo.appendChild($bossHpTxt);
      $bossImg.src = `img/monsters/${m.id}.svg?v=23`;
      $bossImg.alt = m.en;
      if (!$bossImg.parentNode) { $boss.innerHTML = ''; $boss.appendChild($bossImg); }
      $boss.classList.remove('ko');
    }

    function sync() {
      $heroHpTxt.textContent = `${heroHp} / ${hMax}`;
      $bossHpTxt.textContent = `${bossHp} / ${bMax}`;
      $heroFill.style.width = Math.max(0, (heroHp / hMax) * 100) + '%';
      $bossFill.style.width = Math.max(0, (bossHp / bMax) * 100) + '%';
      if (stepNodes.length) {
        const done = bMax - bossHp;
        const doneCount = Math.floor((done / bMax) * stepNodes.length);
        stepNodes.forEach((n, i) => {
          n.className = 'obby-step' + (i < doneCount ? ' done' : (i === doneCount ? ' now' : ''));
        });
      }
    }

    function flash(node, cls) {
      node.classList.remove('attack', 'hurt');
      void node.offsetWidth;
      node.classList.add(cls);
    }

    function showFx(text, cls) {
      const fx = el('div', { class: 'battle-fx ' + cls }, text);
      $field.appendChild(fx);
      setTimeout(() => fx.remove(), 850);
    }

    function hitBoss() {
      bossHp = Math.max(0, bossHp - 1);
      flash($hero, 'attack');
      flash($boss, 'hurt');
      showFx(isEn ? '⚔️ SLASH! -1' : '⚔️ 砍中怪獸！-1', 'slash');
      sfx('slash');
      if (bossHp === 0) {
        slain++;
        if (endlessBoss) {
          m = pickMonster(m.id);
          bMax = bossMaxHp || m.hp;
          bAtk = atk || m.atk;
          bossHp = bMax;
          renderBossMeta();
          showFx(isEn ? `🏆 KO! Next: LV.${m.tier} ${m.en}` : `🏆 打倒了！出現 LV.${m.tier} ${m.zh}`, 'slash');
        } else {
          $boss.classList.add('ko');
        }
      }
      sync();
      return { bossDead: !endlessBoss && bossHp === 0, slain };
    }

    function hitHero() {
      heroHp = Math.max(0, heroHp - bAtk);
      flash($boss, 'attack');
      flash($hero, 'hurt');
      showFx(isEn ? `🔥 HIT! -${bAtk} ❤️` : `🔥 被咬一口！-${bAtk} ❤️`, 'chomp');
      sfx('chomp');
      if (heroHp === 0) $hero.classList.add('ko');
      sync();
      return { heroDead: heroHp === 0, dmg: bAtk };
    }

    renderBossMeta();
    sync();
    return {
      el: $stage, hitBoss, hitHero,
      setStep: () => {},
      monster: () => m,
      bossMaxHp: () => bMax,
      bossAtk: () => bAtk,
      heroHp: () => heroHp,
      bossHp: () => bossHp,
      slainCount: () => slain,
      isHeroDead: () => heroHp <= 0,
      isBossDead: () => !endlessBoss && bossHp <= 0
    };
  }

  /* ---------- 彩帶 ---------- */
  function confetti(count = 80) {
    const layer = document.getElementById('confetti-layer');
    const colors = ['#ff8fb1', '#ffb35c', '#ffd95c', '#6fd6a0', '#6cc4ff', '#b49bff'];
    for (let i = 0; i < count; i++) {
      const p = el('div', { class: 'confetti' });
      p.style.left = Math.random() * 100 + 'vw';
      p.style.background = colors[i % colors.length];
      p.style.animationDuration = 1.8 + Math.random() * 1.6 + 's';
      p.style.animationDelay = Math.random() * 0.5 + 's';
      p.style.transform = `rotate(${Math.random() * 360}deg)`;
      layer.appendChild(p);
      setTimeout(() => p.remove(), 4200);
    }
  }

  /* ---------- 吉祥物（方塊騎士） ---------- */
  function mascot(text) {
    return el('div', { class: 'mascot' },
      el('div', { class: 'owl', html: HERO_SVG }),
      el('div', { class: 'bubble' }, text));
  }

  /* ---------- 畫面 ---------- */
  let currentScreen = 'home';
  function setScreen(nodes, { title, showHome = true, screen = 'game' } = {}) {
    currentScreen = screen;
    if (cleanupFn) { cleanupFn(); cleanupFn = null; }
    if (synth) synth.cancel();
    $app.innerHTML = '';
    [].concat(nodes).forEach(n => n && $app.appendChild(n));
    $title.textContent = title || '🧱 方塊冒險島';
    $home.hidden = !showHome;
    $zhuyin.hidden = state.level !== 'g3';
    applyZhuyin();
    window.scrollTo(0, 0);
  }
  function onCleanup(fn) { cleanupFn = fn; }

  function applyZhuyin() {
    const show = state.level === 'k' || state.zhuyinG3;
    document.body.classList.toggle('no-zhuyin', !show);
    $zhuyin.textContent = 'ㄅ 注音：' + (state.zhuyinG3 ? '開' : '關');
    $zhuyin.classList.toggle('on', state.zhuyinG3);
  }

  function showHome() {
    state.level = null;
    setScreen([
      mascot('嗨！我是方塊騎士！選好年級，一起去打倒噴火巨龍吧！'),
      el('div', { class: 'menu-grid' },
        el('button', { class: 'big-card c-pink', onclick: () => showLevel('k') },
          el('span', { class: 'emoji' }, '🧸'), '幼兒園大班',
          el('span', { class: 'sub' }, '100 以內加減・簡單成語・生活英文')),
        el('button', { class: 'big-card c-blue', onclick: () => showLevel('g3') },
          el('span', { class: 'emoji' }, '🎒'), '小學三年級',
          el('span', { class: 'sub' }, '九九乘法・二位數加減・除法・150 成語・進階英文'))
      )
    ], { showHome: false, screen: 'home' });
  }

  function showLevel(level) {
    state.level = level;
    const L = LEVELS[level];
    const G = App.games;
    const card = (key, cls, emoji, name, sub) =>
      el('button', { class: 'big-card ' + cls, onclick: () => G[key].start() },
        el('span', { class: 'emoji' }, emoji), name, el('span', { class: 'sub' }, sub));

    setScreen([
      mascot(level === 'k' ? '今天想玩什麼呢？點一下就開始囉！' : '選一個遊戲來挑戰吧！'),
      el('div', { class: 'section-title' }, '🔢 數學'),
      el('div', { class: 'menu-grid' },
        card('timed', 'c-orange', '⏱️', '計時算式挑戰', level === 'k' ? '90 秒，能答幾題？' : '60 秒，能答幾題？'),
        card('cards', 'c-purple', '🃏', '數字配對翻牌', level === 'k' ? '找出 6 對算式和答案' : '找出 8 對算式和答案'),
        card('connect', 'c-green', '🔗', '算式連連看', '把算式和正確答案連起來')
      ),
      el('div', { class: 'section-title' }, '📜 成語'),
      el('div', { class: 'menu-grid' },
        level === 'g3'
          ? card('meaning', 'c-green', '📖', '看說明猜成語', '看說明選成語・看成語選說明')
          : null,
        card('blank', 'c-pink', '✏️', '成語填空', level === 'k' ? '聽一聽，選出缺的字' : '選出缺少的字'),
        level === 'g3'
          ? card('context', 'c-blue', '💬', '句子填成語', '讀一段句子，選出適合的成語')
          : null
      ),
      el('div', { class: 'section-title' }, level === 'k' ? '🔤 English' : '🔤 English (Age 8)'),
      el('div', { class: 'menu-grid' },
        level === 'k'
          ? card('enPicture', 'c-blue', '🖼️', 'Look & Choose', '1000 Illustrated Words')
          : card('enPicture8', 'c-blue', '🖼️', 'Look & Choose', '500 Age-8 Words + Definitions'),
        level === 'k'
          ? card('enSpell', 'c-purple', '✍️', 'Complete the Word', 'Fill in 1–2 missing letters')
          : card('enSpell8', 'c-purple', '✍️', 'Complete the Word', 'Fill in 1–3 missing letters')
      ),
      level === 'g3' ? el('div', { class: 'section-title' }, '🔥 English Challenge (Age 10)') : null,
      level === 'g3' ? el('div', { class: 'menu-grid' },
        card('enPicture', 'c-orange', '🖼️', 'Look & Choose (Hard)', '1000 Advanced Words (Age 10)'),
        card('enSpell', 'c-green', '✍️', 'Complete the Word (Hard)', 'Fill in 1–3 missing letters')
      ) : null
    ], { title: `${L.emoji} ${L.name}`, screen: 'level' });
  }

  // 結果畫面
  function showResult({ emoji, title, score, retry, extra, modal, retryLabel = '🔁 再玩一次', menuLabel = '🎮 選別的遊戲' }) {
    sfx('win');
    confetti(100);
    setScreen([
      el('div', { class: 'result' },
        el('div', { class: 'big' }, emoji),
        el('h2', null, title),
        el('div', { class: 'score' }, score),
        extra,
        el('div', { class: 'btn-row' },
          el('button', { class: 'action-btn c-orange', onclick: retry }, retryLabel),
          el('button', { class: 'action-btn c-blue', onclick: () => showLevel(state.level) }, menuLabel)
        )
      ),
      modal
    ], { title: `${LEVELS[state.level].emoji} ${LEVELS[state.level].name}` });
  }

  // 依分數給一句鼓勵
  function cheer(ratio) {
    if (ratio >= 0.9) return { emoji: '🏆', title: '太厲害了！' };
    if (ratio >= 0.7) return { emoji: '🌟', title: '好棒喔！' };
    if (ratio >= 0.4) return { emoji: '👍', title: '不錯喔，繼續加油！' };
    return { emoji: '💪', title: '多練習會更棒！' };
  }

  /* ---------- 上方按鈕 ---------- */
  // 遊戲中 → 回遊戲選單；遊戲選單 → 回首頁
  $home.addEventListener('click', () => (currentScreen === 'game' ? showLevel(state.level) : showHome()));
  $title.addEventListener('click', showHome);
  $zhuyin.addEventListener('click', () => { state.zhuyinG3 = !state.zhuyinG3; applyZhuyin(); });
  $sound.addEventListener('click', () => {
    state.sound = !state.sound;
    $sound.textContent = state.sound ? '🔔' : '🔕';
  });

  window.App = {
    state, games: {},
    el, rand, shuffle, sample, rubyWord, rubyChar,
    speak, speakEn, speakBtn, sfx, confetti, mascot, createBattle,
    setScreen, onCleanup, showHome, showLevel, showResult, cheer,
    levelName: () => LEVELS[state.level].name,
    levelTitle: () => `${LEVELS[state.level].emoji} ${LEVELS[state.level].name}`,
    start: showHome
  };
})();
