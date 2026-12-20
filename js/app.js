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
      else if (kind === 'flip') { tone(520, 0, 0.06, 'square', 0.06); }
      else if (kind === 'win') { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.25)); }
    } catch (e) { /* 忽略不支援的瀏覽器 */ }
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

  /* ---------- 吉祥物 ---------- */
  function mascot(text) {
    return el('div', { class: 'mascot' },
      el('div', { class: 'owl' }, '🦉'),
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
    $title.textContent = title || '🦉 貓頭鷹樂園';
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
      mascot('嗨！我是貓頭鷹老師，你是哪一班的小朋友呢？'),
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
    speak, speakEn, speakBtn, sfx, confetti, mascot,
    setScreen, onCleanup, showHome, showLevel, showResult, cheer,
    levelName: () => LEVELS[state.level].name,
    levelTitle: () => `${LEVELS[state.level].emoji} ${LEVELS[state.level].name}`,
    start: showHome
  };
})();
