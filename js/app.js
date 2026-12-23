/* 核心：狀態、畫面切換、共用工具 */
(function () {
  const $app = document.getElementById('app');
  const $home = document.getElementById('btn-home');
  const $title = document.getElementById('top-title');
  const $sound = document.getElementById('btn-sound');
  const $questBtn = document.getElementById('btn-quest');
  const $shopBtn = document.getElementById('btn-shop');
  const $dexBtn = document.getElementById('btn-dex');
  const $hubBtn = document.getElementById('btn-hub');
  const $version = document.getElementById('top-version');

  const LEVELS = {
    k:   { name: "Ollie", player: 'Ollie', emoji: '🧒' },
    g12: { name: "珊珊",  player: '珊珊',  emoji: '👧' },
    g3:  { name: "Vic",   player: 'Vic',   emoji: '🧑' }
  };

  function currentPlayer() {
    return (LEVELS[state.level] && LEVELS[state.level].player) || 'Ollie';
  }

  const APP_VERSION = (() => {
    try {
      const s = document.querySelector('script[src*="js/app.js"]');
      const m = s && s.getAttribute('src').match(/[?&]v=(\d+)/);
      return m ? `v${m[1]}` : '';
    } catch (_) { return ''; }
  })();
  if ($version && APP_VERSION) { $version.textContent = `版本 ${APP_VERSION}`; $version.hidden = false; }

  const state = {
    level: null,          // 'k' | 'g12' | 'g3'
    testMode: false,      // 54088 測試帳號：全遊戲／全難度／不限次數／抽獎不寫入紀錄
    sound: true,
    currentGameKey: null,
    currentGameName: ''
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
    const isNeutral = zy.indexOf('˙') !== -1;
    const toneMatch = zy.match(/[ˊˇˋ]/);
    const tone = toneMatch ? toneMatch[0] : '';
    const base = zy.replace(/[ˊˇˋ˙]/g, '');
    const syms = [...base];
    const lastIdx = syms.length - 1;
    const $col = el('span', { class: 'zy-col' },
      syms.map((s, idx) =>
        (tone && idx === lastIdx)
          ? el('span', { class: 'zy-sym has-tone' }, s, el('span', { class: 'zy-tone' }, tone))
          : el('span', { class: 'zy-sym' }, s)
      )
    );
    const $rt = el('rt', { class: 'zy-rt' },
      isNeutral ? el('span', { class: 'zy-dot' }, '˙') : null,
      $col
    );
    return el('ruby', { class: 'zy-ruby' }, ch, $rt);
  }

  /* ---------- 語音 ---------- */
  const synth = window.speechSynthesis;
  let zhVoice = null, enVoice = null;
  const BAD_VOICE_RE = /grandpa|grandma|albert|fred|bad news|good news|bahh|bells|boing|bubbles|cellos|deranged|hysterical|jester|junior|organ|ralph|superstar|trinoids|whisper|wobble|zarvox|eddy|reed|rocko|sandy|shelley|flo|jacques|novelty/i;
  const EN_PREFERRED = [
    /google us english/i,
    /ava|zoe|allison|nicky|samantha|siri/i,
    /aria|jenny|ana|guy/i,
    /aaron|alex|victoria|karen|moira|tessa|daniel/i
  ];
  function scoreEnVoice(v) {
    if (!v || !/^en/i.test(v.lang)) return -9999;
    const name = v.name || '';
    if (BAD_VOICE_RE.test(name)) return -5000;
    let s = /en[-_]US/i.test(v.lang) ? 100 : (/en[-_](GB|AU|CA)/i.test(v.lang) ? 60 : 20);
    if (/premium|enhanced|neural|natural/i.test(name)) s += 80;
    for (let i = 0; i < EN_PREFERRED.length; i++) {
      if (EN_PREFERRED[i].test(name)) { s += (60 - i * 10); break; }
    }
    if (v.localService) s += 5;
    return s;
  }
  function pickVoice() {
    if (!synth) return;
    const voices = synth.getVoices() || [];
    const zhList = voices.filter(v => /^zh/i.test(v.lang) && !BAD_VOICE_RE.test(v.name || ''));
    zhVoice =
      zhList.find(v => /zh[-_]TW/i.test(v.lang) && /meijia|hsiao|yating|google|premium|enhanced/i.test(v.name || '')) ||
      zhList.find(v => /zh[-_]TW/i.test(v.lang)) ||
      zhList.find(v => /zh[-_](HK|Hant)/i.test(v.lang)) ||
      zhList[0] || null;
    const enCandidates = voices
      .filter(v => /^en/i.test(v.lang))
      .map(v => ({ v, s: scoreEnVoice(v) }))
      .sort((a, b) => b.s - a.s);
    enVoice = (enCandidates.length && enCandidates[0].s > -1000) ? enCandidates[0].v : null;
  }
  if (synth) {
    pickVoice();
    synth.onvoiceschanged = pickVoice;
  }
  function getSpeechRate(key, fallback) {
    try {
      const cfg = window.Rewards && window.Rewards.getAdminConfig && window.Rewards.getAdminConfig();
      const v = cfg && cfg.speech && Number(cfg.speech[key]);
      if (Number.isFinite(v) && v >= 0.4 && v <= 1.5) return v;
    } catch (e) {}
    return fallback;
  }
  /* ---------- 語音專用同音替換表（不影響畫面顯示，修正破音字唸錯） ---------- */
  const TTS_FIX_MAP = {
    // 常見成語破音字
    '數一數二': '鼠一鼠二',
    '朝三暮四': '招三暮四',
    '朝令夕改': '招令夕改',
    '塞翁失馬': '賽翁失馬',
    '拔苗助長': '拔苗助掌',
    '重蹈覆轍': '蟲蹈覆轍',
    '捲土重來': '捲土蟲來',
    '卷土重來': '卷土蟲來',
    '樂不思蜀': '勒不思蜀',
    '樂極生悲': '勒極生悲',
    '興高采烈': '姓高采烈',
    '乘風破浪': '成風破浪',
    '稱心如意': '襯心如意',
    '差強人意': '拆強人意',
    '如膠似漆': '如膠四漆',
    '似曾相識': '四曾相識',
    '一呼百應': '一呼百映',
    '應接不暇': '映接不暇',
    '得不償失': '德不償失',
    '如魚得水': '如魚德水',
    '一舉兩得': '一舉兩德',
    '得心應手': '德心映手',
    '相得益彰': '相德益彰',
    '載歌載舞': '再歌再舞',
    '不勝枚舉': '不聖枚舉',
    '調虎離山': '吊虎離山',
    '好高騖遠': '浩高騖遠',
    '葉公好龍': '葉公浩龍',
    '對牛彈琴': '對牛談琴',
    '強詞奪理': '搶詞奪理',
    '強人所難': '搶人所難',
    '模稜兩可': '膜稜兩可',
    '量力而為': '輛力而為',
    '量體裁衣': '輛體裁衣',
    '不自量力': '不自輛力',
    '長幼有序': '掌幼有序',
    '一蹴而就': '一促而就',
    '如數家珍': '如鼠家珍',
    '發人深省': '發人深醒',
    '不省人事': '不醒人事',
    '自給自足': '自己自足',
    '一模一樣': '一膜一樣',
    '少不更事': '邵不耕事',
    '不著邊際': '不濁邊際',
    // 台灣日常與量詞／小新／地圖高頻破音詞
    '數一數': '鼠一鼠',
    '數不清': '鼠不清',
    '數數': '鼠樹',
    '垃圾桶': '樂色桶',
    '垃圾袋': '樂色袋',
    '垃圾': '樂色',
    '盛飯': '成飯',
    '盛湯': '成湯',
    '盛水': '成水',
    '倒水': '到水',
    '倒茶': '到茶',
    '倒牛奶': '到牛奶',
    '彈珠': '蛋珠',
    '彈琴': '談琴',
    '彈跳': '談跳',
    '彈簧': '談簧',
    '乾爽': '甘爽',
    '乾淨': '甘淨',
    '餅乾': '餅甘',
    '乾杯': '甘杯',
    '乾草': '甘草',
    '種子': '腫子',
    '種花': '仲花',
    '種樹': '仲樹',
    '種菜': '仲菜',
    '長大': '掌大',
    '長高': '掌高',
    '長出': '掌出',
    '成長': '成掌',
    '長輩': '掌輩',
    '重量': '重輛',
    '測量': '測涼',
    '量詞': '輛詞',
    '背書包': '悲書包',
    '背誦': '貝誦',
    '轉身': '撰身',
    '轉動': '撰動',
    '旋轉': '旋撰',
    '出差': '出拆',
    '郵差': '郵拆',
    '音樂': '音月',
    '樂曲': '月曲',
    '樂隊': '月隊',
    '樂器': '月器',
    '快樂': '快勒',
    '銀行': '銀航',
    '人行道': '人刑道',
    '朝陽': '招陽',
    '朝氣': '招氣',
    '學校': '學笑',
    '和平': '河平',
    '和諧': '河諧',
    '假裝': '賈裝',
    '真假': '真賈',
    '假日': '駕日',
    '放假': '放駕',
    '暑假': '暑駕',
    '寒假': '寒駕',
    '重來': '蟲來',
    '重複': '蟲複',
    '重新': '蟲新',
    '差不多': '岔不多',
    '睡覺': '睡叫',
    '感覺': '感決',
    '好奇': '浩奇',
    '愛好': '愛浩',
    '塞車': '腮車',
    '剝皮': '波皮',
    '傳說': '船說',
    '調皮': '條皮',
    '調色': '條色',
    '調查': '吊查',
    '歸還': '歸環',
    '還給': '環給',
    '得獎': '德獎',
    '值得': '直德',
    '漂浮': '飄浮',
    '漂亮': '票亮',
    '縫補': '馮補',
    '露水': '路水',
    '露營': '路營',
    '露出': '漏出',
    '切菜': '且菜',
    '親切': '親怯',
    '流血': '流寫',
    '血型': '寫型',
    '處理': '楚理',
    '相處': '相楚',
    '處罰': '楚罰',
    '好處': '好觸',
    '到處': '到觸',
    '轉折': '撰哲',
    '曲折': '屈哲',
    '打折': '打哲',
    '折斷': '哲斷',
    '空地': '控地',
    '空白': '控白',
    '有空': '有控',
    '抹布': '媽布',
    '角色': '決色',
    '主角': '主決',
    '配角': '配決',
    '潛水': '前水',
    '著急': '昭急',
    '著迷': '昭迷',
    '睡著': '睡昭',
    '上當': '上蕩',
    '便當': '便蕩',
    '方便': '方變',
    '便宜': '編宜',
    '供給': '公己',
    '參與': '餐羽'
  };
  let ttsFixRegex = null;
  function rebuildTtsFixRegex() {
    const keys = Object.keys(TTS_FIX_MAP).sort((a, b) => b.length - a.length);
    const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    ttsFixRegex = keys.length ? new RegExp(keys.map(esc).join('|'), 'g') : null;
  }
  rebuildTtsFixRegex();
  function fixTtsText(text) {
    const s = String(text == null ? '' : text);
    return ttsFixRegex ? s.replace(ttsFixRegex, m => TTS_FIX_MAP[m] || m) : s;
  }
  function addTtsFix(extra) {
    if (extra && typeof extra === 'object') {
      Object.assign(TTS_FIX_MAP, extra);
      rebuildTtsFixRegex();
    }
  }

  function speak(text, customRate) {
    if (!synth) return;
    if (!zhVoice) pickVoice();
    synth.cancel();
    const u = new SpeechSynthesisUtterance(fixTtsText(text));
    u.lang = zhVoice ? zhVoice.lang : 'zh-TW';
    if (zhVoice) u.voice = zhVoice;
    u.rate = Number.isFinite(customRate)
      ? customRate
      : (state.level === 'k' ? getSpeechRate('zhK', 0.8) : getSpeechRate('zhOther', 0.9));
    synth.speak(u);
  }
  function speakEn(text, customRate) {
    if (!synth) return;
    if (!enVoice || BAD_VOICE_RE.test(enVoice.name || '')) pickVoice();
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = enVoice ? enVoice.lang : 'en-US';
    if (enVoice) u.voice = enVoice;
    u.rate = Number.isFinite(customRate) ? customRate : getSpeechRate('en', 0.85);
    u.pitch = 1.0;
    synth.speak(u);
  }
  function speakBtn(getText, lang) {
    if (!synth) return null;
    return el('button', {
      class: 'speak-btn', 'aria-label': '朗讀',
      onclick: (e) => {
        e.stopPropagation();
        const t = typeof getText === 'function' ? getText() : getText;
        if (lang === 'en') speakEn(t); else speak(t);
      }
    }, '🔊');
  }
  // Ollie 文字選項朗讀：獨立小按鈕，點了只朗讀、不選答（stopPropagation＋preventDefault）
  function optSpeakBtn(getText, lang) {
    if (!synth) return null;
    return el('button', {
      type: 'button',
      class: 'opt-speak-btn', 'aria-label': '朗讀這個選項', title: '聽一聽這個選項',
      onclick: (e) => {
        e.stopPropagation(); e.preventDefault();
        const t = typeof getText === 'function' ? getText() : getText;
        if (lang === 'en') speakEn(t); else speak(t);
      }
    }, '🔊');
  }
  // 把選項按鈕包一層，右上角疊朗讀鈕（避免 button 巢狀）；lang: 'zh'（預設）| 'en'
  function withOptSpeak(optNode, getText, lang) {
    const btn = optSpeakBtn(getText, lang);
    if (!btn || !optNode) return optNode;
    optNode.classList.add('has-opt-speak');
    return el('div', { class: 'opt-speak-wrap' }, optNode, btn);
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
  const lastSfxIdx = {};
  function pickVariant(kind, count) {
    if (count <= 1) return 0;
    let i = Math.floor(Math.random() * count);
    if (lastSfxIdx[kind] === i) i = (i + 1) % count;
    lastSfxIdx[kind] = i;
    return i;
  }
  function sweepTone(fStart, fEnd, delay, dur, type = 'sine', vol = 0.18) {
    if (!audioCtx) return;
    const t0 = audioCtx.currentTime + delay;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(fStart, t0);
    o.frequency.exponentialRampToValueAtTime(Math.max(40, fEnd), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(audioCtx.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }
  function sfx(kind, combo = 0) {
    if (!state.sound) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      if (kind === 'good') {
        const v = pickVariant('good', 6);
        if (v === 0) { tone(660, 0, 0.12); tone(880, 0.1, 0.2); }
        else if (v === 1) { [523, 659, 784].forEach((f, i) => tone(f, i * 0.065, 0.18, 'triangle', 0.17)); }
        else if (v === 2) { tone(988, 0, 0.08, 'sine', 0.16); tone(1319, 0.075, 0.24, 'sine', 0.18); }
        else if (v === 3) { [880, 1109, 1319].forEach((f, i) => tone(f, i * 0.055, 0.17, 'sine', 0.15)); }
        else if (v === 4) { [784, 988, 1175].forEach((f, i) => tone(f, i * 0.07, 0.2, 'triangle', 0.16)); }
        else { [587, 740, 880, 1175].forEach((f, i) => tone(f, i * 0.055, 0.18, 'sine', 0.15)); }
      } else if (kind === 'bad') {
        const v = pickVariant('bad', 5);
        if (v === 0) { tone(300, 0, 0.18, 'triangle', 0.18); tone(220, 0.14, 0.24, 'triangle', 0.17); }
        else if (v === 1) { sweepTone(420, 175, 0, 0.34, 'sine', 0.18); }
        else if (v === 2) { tone(240, 0, 0.11, 'square', 0.09); tone(195, 0.12, 0.18, 'square', 0.09); }
        else if (v === 3) { tone(340, 0, 0.11, 'sine', 0.17); tone(260, 0.1, 0.12, 'sine', 0.16); tone(200, 0.21, 0.22, 'sine', 0.16); }
        else { sweepTone(220, 130, 0, 0.22, 'triangle', 0.22); }
      } else if (kind === 'slash') {
        const boost = Math.min(combo, 8) * 55;
        const v = pickVariant('slash', 5);
        if (v === 0) {
          tone(520 + boost, 0, 0.07, 'sawtooth', 0.12);
          tone(980 + boost, 0.04, 0.12, 'triangle', 0.16);
          tone(1280 + boost, 0.1, 0.14, 'sine', 0.15);
        } else if (v === 1) {
          sweepTone(1150 + boost, 320 + boost * 0.5, 0, 0.13, 'sawtooth', 0.12);
          tone(1320 + boost, 0.06, 0.15, 'sine', 0.16);
        } else if (v === 2) {
          sweepTone(360, 120, 0, 0.1, 'triangle', 0.22);
          [784 + boost * 0.5, 1047 + boost * 0.6].forEach((f, i) => tone(f, 0.04 + i * 0.06, 0.16, 'sine', 0.16));
        } else if (v === 3) {
          tone(660 + boost, 0, 0.05, 'square', 0.08);
          tone(880 + boost, 0.04, 0.06, 'square', 0.08);
          tone(1480 + boost, 0.08, 0.16, 'triangle', 0.16);
        } else {
          [523 + boost * 0.4, 784 + boost * 0.5, 1047 + boost * 0.6].forEach((f, i) => tone(f, i * 0.04, 0.18, 'triangle', 0.16));
          tone(1568 + boost * 0.5, 0.11, 0.18, 'sine', 0.14);
        }
      } else if (kind === 'ko') {
        [523, 659, 784, 1047, 1318].forEach((f, i) => tone(f, i * 0.07, 0.26, 'triangle', 0.18));
      } else if (kind === 'fever') {
        [523, 659, 784, 1047, 1318, 1568, 2093].forEach((f, i) => tone(f, i * 0.065, 0.34, 'triangle', 0.2));
      } else if (kind === 'chomp') {
        const v = pickVariant('chomp', 4);
        if (v === 0) {
          tone(160, 0, 0.14, 'sawtooth', 0.2);
          tone(95, 0.08, 0.24, 'square', 0.16);
        } else if (v === 1) {
          sweepTone(180, 68, 0, 0.26, 'sawtooth', 0.18);
          tone(90, 0.1, 0.22, 'triangle', 0.2);
        } else if (v === 2) {
          tone(220, 0, 0.09, 'sawtooth', 0.14);
          tone(120, 0.08, 0.11, 'square', 0.12);
          sweepTone(170, 82, 0.16, 0.2, 'sawtooth', 0.16);
        } else {
          sweepTone(260, 95, 0, 0.12, 'triangle', 0.2);
          sweepTone(210, 75, 0.12, 0.16, 'square', 0.12);
        }
      } else if (kind === 'flip') { tone(520, 0, 0.06, 'square', 0.06); }
      else if (kind === 'win') { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.25)); }
    } catch (e) { /* 忽略不支援的瀏覽器 */ }
  }

  const COIN_SVG = `<svg viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg">
    <circle cx="18" cy="18" r="16" fill="#ffbe0b" stroke="#1b2230" stroke-width="3"/>
    <circle cx="18" cy="18" r="11.5" fill="#ffe066" stroke="#d97706" stroke-width="2"/>
    <polygon points="18,9.5 20.4,14.6 26,15.3 21.8,19.1 22.9,24.6 18,21.8 13.1,24.6 14.2,19.1 10,15.3 15.6,14.6" fill="#f59e0b" stroke="#b45309" stroke-width="1.2" stroke-linejoin="round"/>
    <ellipse cx="12.5" cy="11.5" rx="3.2" ry="1.8" fill="#ffffff" opacity="0.7" transform="rotate(-32 12.5 11.5)"/>
  </svg>`;
  function coinIcon(lg = false) {
    return el('span', { class: 'coin-ico' + (lg ? ' lg' : ''), html: COIN_SVG, 'aria-hidden': 'true' });
  }

  /* ---------- ROBLOX 方塊角色 SVG ---------- */
  const HERO_SVG = `<svg viewBox="0 0 110 110" xmlns="http://www.w3.org/2000/svg">
    <polygon points="26,42 6,84 32,80" fill="#e03c31" stroke="#1b2230" stroke-width="4" stroke-linejoin="round"/>
    <rect x="30" y="14" width="34" height="28" rx="6" fill="#f5cd30" stroke="#1b2230" stroke-width="4"/>
    <rect x="28" y="8" width="38" height="11" rx="3" fill="#0074bd" stroke="#1b2230" stroke-width="3.5"/>
    <polygon points="44,8 47,0 50,8" fill="#6ee7ff" stroke="#1b2230" stroke-width="2.5"/>
    <circle cx="42" cy="27" r="3.2" fill="#1b2230"/>
    <circle cx="55" cy="27" r="3.2" fill="#1b2230"/>
    <path d="M42 34 Q48 39 55 34" fill="none" stroke="#1b2230" stroke-width="3" stroke-linecap="round"/>
    <rect x="24" y="42" width="46" height="33" rx="4" fill="#0074bd" stroke="#1b2230" stroke-width="4"/>
    <polygon points="47,49 54,57 47,65 40,57" fill="#6ee7ff" stroke="#1b2230" stroke-width="2.5"/>
    <rect x="12" y="44" width="12" height="26" rx="4" fill="#f5cd30" stroke="#1b2230" stroke-width="4"/>
    <rect x="70" y="44" width="12" height="26" rx="4" fill="#f5cd30" stroke="#1b2230" stroke-width="4"/>
    <rect x="28" y="75" width="16" height="24" rx="3" fill="#00b06f" stroke="#1b2230" stroke-width="4"/>
    <rect x="50" y="75" width="16" height="24" rx="3" fill="#00b06f" stroke="#1b2230" stroke-width="4"/>
    <polygon points="88,8 98,16 90,54 80,52" fill="#6ee7ff" stroke="#1b2230" stroke-width="3.5" stroke-linejoin="round"/>
    <line x1="89" y1="16" x2="85" y2="48" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
    <rect x="73" y="50" width="24" height="7" rx="2" fill="#f5821f" stroke="#1b2230" stroke-width="3" transform="rotate(12 85 53)"/>
  </svg>`;

  const VIC_HERO_SVG = `<svg viewBox="0 0 110 110" xmlns="http://www.w3.org/2000/svg">
    <!-- v184 升級：光暈＋披風＋地面陰影 -->
    <ellipse class="hero-aura" cx="52" cy="54" rx="47" ry="50" fill="#38bdf8" opacity="0.16"/>
    <ellipse cx="50" cy="104" rx="40" ry="5.5" fill="#0f172a" opacity="0.28"/>
    <path d="M30,42 Q12,72 18,102 L34,102 Q28,74 36,48 Z" fill="#1d4ed8" stroke="#1b2230" stroke-width="3" stroke-linejoin="round"/>
    <path d="M64,42 Q80,72 76,102 L60,102 Q66,74 58,48 Z" fill="#1d4ed8" stroke="#1b2230" stroke-width="3" stroke-linejoin="round" opacity="0.92"/>
    <!-- 灰色連帽外套領帽 -->
    <path d="M24,46 Q20,30 34,26 L60,26 Q74,30 70,46 Z" fill="#94a3b8" stroke="#1b2230" stroke-width="3.5"/>
    <!-- 小耳朵 -->
    <rect x="24" y="25" width="8" height="11" rx="3.5" fill="#f1c49a" stroke="#1b2230" stroke-width="3"/>
    <rect x="62" y="25" width="8" height="11" rx="3.5" fill="#f1c49a" stroke="#1b2230" stroke-width="3"/>
    <!-- 溫暖膚色方塊頭 -->
    <rect x="30" y="13" width="34" height="29" rx="7" fill="#f1c49a" stroke="#1b2230" stroke-width="3.8"/>
    <!-- 俐落黑色短髮＋層次齊瀏海 -->
    <path d="M28,26 L28,15 Q30,7 47,7 Q64,7 66,15 L66,26 L61,21 L57,26 L53,20 L48,25 L43,19 L39,25 L34,20 Z" fill="#181b20" stroke="#1b2230" stroke-width="2.5" stroke-linejoin="round"/>
    <!-- 眉毛 -->
    <path d="M36,24 L44,23.5 M50,23.5 L58,24" stroke="#181b20" stroke-width="2" stroke-linecap="round"/>
    <!-- 帥氣黑眼睛＋小白點反光 -->
    <circle cx="40.5" cy="29" r="3.1" fill="#1b2230"/><circle cx="39.5" cy="28" r="1" fill="#fff"/>
    <circle cx="53.5" cy="29" r="3.1" fill="#1b2230"/><circle cx="52.5" cy="28" r="1" fill="#fff"/>
    <!-- 自信微抿嘴角 -->
    <path d="M43,36 Q47,38 52,35.5" fill="none" stroke="#9a5d42" stroke-width="2.5" stroke-linecap="round"/>
    <!-- 內搭深炭褐 T 恤 -->
    <rect x="25" y="42" width="44" height="33" rx="5" fill="#3f3a36" stroke="#1b2230" stroke-width="3.8"/>
    <!-- 淺灰開襟拉鍊連帽外套 -->
    <path d="M25,42 L41,42 L40,75 L25,75 Z" fill="#aeb5be" stroke="#1b2230" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M53,42 L69,42 L69,75 L54,75 Z" fill="#aeb5be" stroke="#1b2230" stroke-width="3.5" stroke-linejoin="round"/>
    <!-- 外套翻領與拉鍊 -->
    <polygon points="33,42 42,42 40,51" fill="#cbd5e1" stroke="#1b2230" stroke-width="2"/>
    <polygon points="61,42 52,42 54,51" fill="#cbd5e1" stroke="#1b2230" stroke-width="2"/>
    <line x1="40.5" y1="50" x2="40.5" y2="74" stroke="#64748b" stroke-width="1.8" stroke-dasharray="2,2"/>
    <line x1="53.5" y1="50" x2="53.5" y2="74" stroke="#64748b" stroke-width="1.8" stroke-dasharray="2,2"/>
    <!-- 外套灰色袖子＋雙手 -->
    <rect x="12" y="44" width="13" height="19" rx="4" fill="#aeb5be" stroke="#1b2230" stroke-width="3.5"/>
    <rect x="12.5" y="61" width="12" height="9" rx="3.5" fill="#f1c49a" stroke="#1b2230" stroke-width="3.2"/>
    <rect x="69" y="44" width="13" height="19" rx="4" fill="#aeb5be" stroke="#1b2230" stroke-width="3.5"/>
    <rect x="69.5" y="61" width="12" height="9" rx="3.5" fill="#f1c49a" stroke="#1b2230" stroke-width="3.2"/>
    <!-- 深灰長褲 -->
    <rect x="28" y="75" width="16" height="24" rx="3" fill="#334155" stroke="#1b2230" stroke-width="3.8"/>
    <rect x="50" y="75" width="16" height="24" rx="3" fill="#334155" stroke="#1b2230" stroke-width="3.8"/>
    <!-- 發光鑽石能量劍 -->
    <polygon points="88,8 98,16 90,54 80,52" fill="#6ee7ff" stroke="#1b2230" stroke-width="3.5" stroke-linejoin="round"/>
    <line x1="89" y1="16" x2="85" y2="48" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
    <rect x="73" y="50" width="24" height="7" rx="2" fill="#f5821f" stroke="#1b2230" stroke-width="3" transform="rotate(12 85 53)"/>
  
    <!-- v184 升級：徽章＋腰帶＋鞋子＋劍光星光 -->
    <polygon points="47,52 53,59 47,66 41,59" fill="#38bdf8" stroke="#1b2230" stroke-width="2.2" stroke-linejoin="round"/><polygon points="47,55.5 50,59 47,62.5 44,59" fill="#e0f2fe"/>
    <rect x="24" y="70" width="46" height="8" rx="3" fill="#1e293b" stroke="#1b2230" stroke-width="2.6"/>
    <rect x="42" y="71" width="10" height="6" rx="1.6" fill="#38bdf8" stroke="#1b2230" stroke-width="1.8"/>
    <path d="M27,95 L45,95 L46,104 L25,104 Q24,98 27,95 Z" fill="#0f172a" stroke="#1b2230" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M49,95 L67,95 Q70,98 69,104 L48,104 Z" fill="#0f172a" stroke="#1b2230" stroke-width="2.8" stroke-linejoin="round"/>
    <line x1="26" y1="101" x2="45" y2="101" stroke="#ffffff" stroke-width="2" opacity="0.75" stroke-linecap="round"/>
    <line x1="49" y1="101" x2="68" y2="101" stroke="#ffffff" stroke-width="2" opacity="0.75" stroke-linecap="round"/>
    <path d="M35,11 Q47,7 59,11" fill="none" stroke="#ffffff" stroke-width="2.4" opacity="0.38" stroke-linecap="round"/>
    <polygon class="hero-spark hs1" points="100,0 101.68,4.32 106,6 101.68,7.68 100,12 98.32,7.68 94,6 98.32,4.32" fill="#fde047" stroke="#1b2230" stroke-width="1.2" stroke-linejoin="round"/><polygon class="hero-spark hs2" points="8,29 9.4,32.6 13,34 9.4,35.4 8,39 6.6,35.4 3,34 6.6,32.6" fill="#38bdf8" stroke="#1b2230" stroke-width="1.2" stroke-linejoin="round"/><polygon class="hero-spark hs3" points="102,57.5 103.26,60.74 106.5,62 103.26,63.26 102,66.5 100.74,63.26 97.5,62 100.74,60.74" fill="#fde047" stroke="#1b2230" stroke-width="1.2" stroke-linejoin="round"/>
    <polygon class="hero-sword-shine" points="90,12 94,15 88,48 85,47" fill="#ffffff" opacity="0.55"/>
  </svg>`;

  const OLLIE_HERO_SVG = `<svg viewBox="0 0 110 110" xmlns="http://www.w3.org/2000/svg">
    <!-- v184 升級：光暈＋披風＋地面陰影 -->
    <ellipse class="hero-aura" cx="52" cy="54" rx="47" ry="50" fill="#fbbf24" opacity="0.16"/>
    <ellipse cx="50" cy="104" rx="40" ry="5.5" fill="#0f172a" opacity="0.28"/>
    <path d="M30,42 Q12,72 18,102 L34,102 Q28,74 36,48 Z" fill="#7c2d12" stroke="#1b2230" stroke-width="3" stroke-linejoin="round"/>
    <path d="M64,42 Q80,72 76,102 L60,102 Q66,74 58,48 Z" fill="#7c2d12" stroke="#1b2230" stroke-width="3" stroke-linejoin="round" opacity="0.92"/>
    <!-- 小耳朵 -->
    <rect x="24" y="25" width="8" height="11" rx="3.5" fill="#f6d0b1" stroke="#1b2230" stroke-width="3"/>
    <rect x="62" y="25" width="8" height="11" rx="3.5" fill="#f6d0b1" stroke="#1b2230" stroke-width="3"/>
    <!-- 白皙溫暖膚色方塊頭 -->
    <rect x="30" y="13" width="34" height="29" rx="7" fill="#f6d0b1" stroke="#1b2230" stroke-width="3.8"/>
    <!-- 柔軟深棕黑短髮＋圓潤輕柔瀏海 -->
    <path d="M27,25 L27,15 Q30,6 47,6 Q64,6 67,15 L67,25 L62,21 L58,24 L53,19 L48,24 L43,20 L38,24 L33,20 Z" fill="#2a221d" stroke="#1b2230" stroke-width="2.5" stroke-linejoin="round"/>
    <!-- 柔和小眉毛 -->
    <path d="M36,24 Q40,22.5 44,23.5 M50,23.5 Q54,22.5 58,24" stroke="#2a221d" stroke-width="1.9" fill="none" stroke-linecap="round"/>
    <!-- 圓滾滾亮晶晶大眼睛 -->
    <circle cx="40.5" cy="29.5" r="3.4" fill="#1b2230"/><circle cx="39.3" cy="28.3" r="1.2" fill="#fff"/>
    <circle cx="53.5" cy="29.5" r="3.4" fill="#1b2230"/><circle cx="52.3" cy="28.3" r="1.2" fill="#fff"/>
    <!-- 淡淡腮紅與可愛微笑 -->
    <ellipse cx="35.5" cy="34.5" rx="3" ry="1.6" fill="#f87171" opacity="0.4"/>
    <ellipse cx="58.5" cy="34.5" rx="3" ry="1.6" fill="#f87171" opacity="0.4"/>
    <path d="M43,36.5 Q47,39 51.5,36" fill="none" stroke="#a05a42" stroke-width="2.4" stroke-linecap="round"/>
    <!-- 磚紅色圓領長袖上衣 -->
    <rect x="24" y="42" width="46" height="33" rx="5" fill="#c94433" stroke="#1b2230" stroke-width="3.8"/>
    <!-- 圓領領口細節 -->
    <path d="M38,42 Q47,48 56,42" fill="none" stroke="#992b1e" stroke-width="3" stroke-linecap="round"/>
    <!-- 左胸可愛小口袋 -->
    <path d="M51,51 L63,51 L63,62 Q57,66 51,62 Z" fill="#b43929" stroke="#1b2230" stroke-width="2.2" stroke-linejoin="round"/>
    <line x1="51" y1="54" x2="63" y2="54" stroke="#1b2230" stroke-width="1.6" opacity="0.6"/>
    <!-- 磚紅色長袖＋小手 -->
    <rect x="11" y="44" width="13" height="19" rx="4" fill="#c94433" stroke="#1b2230" stroke-width="3.5"/>
    <rect x="11.5" y="61" width="12" height="9" rx="3.5" fill="#f6d0b1" stroke="#1b2230" stroke-width="3.2"/>
    <rect x="70" y="44" width="13" height="19" rx="4" fill="#c94433" stroke="#1b2230" stroke-width="3.5"/>
    <rect x="70.5" y="61" width="12" height="9" rx="3.5" fill="#f6d0b1" stroke="#1b2230" stroke-width="3.2"/>
    <!-- 深藍牛仔長褲 -->
    <rect x="28" y="75" width="16" height="24" rx="3" fill="#2b4570" stroke="#1b2230" stroke-width="3.8"/>
    <rect x="50" y="75" width="16" height="24" rx="3" fill="#2b4570" stroke="#1b2230" stroke-width="3.8"/>
    <!-- 發光冒險寶劍 -->
    <polygon points="88,8 98,16 90,54 80,52" fill="#6ee7ff" stroke="#1b2230" stroke-width="3.5" stroke-linejoin="round"/>
    <line x1="89" y1="16" x2="85" y2="48" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
    <rect x="73" y="50" width="24" height="7" rx="2" fill="#f5821f" stroke="#1b2230" stroke-width="3" transform="rotate(12 85 53)"/>
  
    <!-- v184 升級：徽章＋腰帶＋鞋子＋劍光星光 -->
    <polygon points="35,52 37,56.5 41.5,57 38,60 39.2,64.5 35,62 30.8,64.5 32,60 28.5,57 33,56.5" fill="#fde047" stroke="#1b2230" stroke-width="1.8" stroke-linejoin="round"/>
    <rect x="24" y="70" width="46" height="8" rx="3" fill="#451a03" stroke="#1b2230" stroke-width="2.6"/>
    <rect x="42" y="71" width="10" height="6" rx="1.6" fill="#fbbf24" stroke="#1b2230" stroke-width="1.8"/>
    <path d="M27,95 L45,95 L46,104 L25,104 Q24,98 27,95 Z" fill="#7f1d1d" stroke="#1b2230" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M49,95 L67,95 Q70,98 69,104 L48,104 Z" fill="#7f1d1d" stroke="#1b2230" stroke-width="2.8" stroke-linejoin="round"/>
    <line x1="26" y1="101" x2="45" y2="101" stroke="#ffffff" stroke-width="2" opacity="0.75" stroke-linecap="round"/>
    <line x1="49" y1="101" x2="68" y2="101" stroke="#ffffff" stroke-width="2" opacity="0.75" stroke-linecap="round"/>
    <path d="M35,11 Q47,7 59,11" fill="none" stroke="#ffffff" stroke-width="2.4" opacity="0.38" stroke-linecap="round"/>
    <polygon class="hero-spark hs1" points="100,0 101.68,4.32 106,6 101.68,7.68 100,12 98.32,7.68 94,6 98.32,4.32" fill="#fde047" stroke="#1b2230" stroke-width="1.2" stroke-linejoin="round"/><polygon class="hero-spark hs2" points="8,29 9.4,32.6 13,34 9.4,35.4 8,39 6.6,35.4 3,34 6.6,32.6" fill="#fbbf24" stroke="#1b2230" stroke-width="1.2" stroke-linejoin="round"/><polygon class="hero-spark hs3" points="102,57.5 103.26,60.74 106.5,62 103.26,63.26 102,66.5 100.74,63.26 97.5,62 100.74,60.74" fill="#fde047" stroke="#1b2230" stroke-width="1.2" stroke-linejoin="round"/>
    <polygon class="hero-sword-shine" points="90,12 94,15 88,48 85,47" fill="#ffffff" opacity="0.55"/>
  </svg>`;

  const SHAN_HERO_SVG = `<svg viewBox="0 0 110 110" xmlns="http://www.w3.org/2000/svg">
    <!-- v184 升級：光暈＋披風＋地面陰影 -->
    <ellipse class="hero-aura" cx="52" cy="54" rx="47" ry="50" fill="#f9a8d4" opacity="0.16"/>
    <ellipse cx="50" cy="104" rx="40" ry="5.5" fill="#0f172a" opacity="0.28"/>
    <path d="M30,42 Q12,72 18,102 L34,102 Q28,74 36,48 Z" fill="#be185d" stroke="#1b2230" stroke-width="3" stroke-linejoin="round"/>
    <path d="M64,42 Q80,72 76,102 L60,102 Q66,74 58,48 Z" fill="#be185d" stroke="#1b2230" stroke-width="3" stroke-linejoin="round" opacity="0.92"/>
    <!-- 綁在腦後的黑色低馬尾 -->
    <path d="M28,32 Q15,40 16,60 Q22,64 26,56 Q27,44 34,36 Z" fill="#1c1e22" stroke="#1b2230" stroke-width="3.2" stroke-linejoin="round"/>
    <!-- 小耳朵 -->
    <rect x="24" y="25" width="8" height="11" rx="3.5" fill="#f4cdb0" stroke="#1b2230" stroke-width="3"/>
    <rect x="62" y="25" width="8" height="11" rx="3.5" fill="#f4cdb0" stroke="#1b2230" stroke-width="3"/>
    <!-- 溫暖膚色方塊頭 -->
    <rect x="30" y="13" width="34" height="29" rx="7" fill="#f4cdb0" stroke="#1b2230" stroke-width="3.8"/>
    <!-- 黑色空氣齊瀏海＋兩側公主髮絲 -->
    <path d="M28,26 L28,15 Q30,6 47,6 Q64,6 66,15 L66,26 L62,21 L57,24 L53,18 L48,24 L43,18 L39,24 L34,20 Z" fill="#1c1e22" stroke="#1b2230" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M29,22 Q27,34 31,42" fill="none" stroke="#1c1e22" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M65,22 Q67,34 63,42" fill="none" stroke="#1c1e22" stroke-width="3.2" stroke-linecap="round"/>
    <!-- 柔和小眉毛 -->
    <path d="M36,24 Q40,22.5 44,23.5 M50,23.5 Q54,22.5 58,24" stroke="#1c1e22" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    <!-- 明亮笑眼 -->
    <circle cx="40.5" cy="29" r="3" fill="#1b2230"/><circle cx="39.5" cy="28" r="1.1" fill="#fff"/>
    <circle cx="53.5" cy="29" r="3" fill="#1b2230"/><circle cx="52.5" cy="28" r="1.1" fill="#fff"/>
    <!-- 淡淡腮紅與燦爛露齒笑 -->
    <ellipse cx="35.5" cy="34" rx="3" ry="1.6" fill="#fb7185" opacity="0.45"/>
    <ellipse cx="58.5" cy="34" rx="3" ry="1.6" fill="#fb7185" opacity="0.45"/>
    <path d="M41.5,35 Q47,41 52.5,35 Z" fill="#fff" stroke="#8a4738" stroke-width="1.8" stroke-linejoin="round"/>
    <!-- 奶油白小花荷葉邊長袖上衣 -->
    <rect x="24" y="42" width="46" height="33" rx="5" fill="#faf7f0" stroke="#1b2230" stroke-width="3.8"/>
    <!-- 可愛荷葉小立領 -->
    <path d="M35,43 Q38,39 41,43 Q44,39 47,43 Q50,39 53,43 Q56,39 59,43" fill="#faf7f0" stroke="#1b2230" stroke-width="2.2" stroke-linejoin="round"/>
    <!-- 碎花點點圖案 -->
    <circle cx="32" cy="51" r="1.8" fill="#fb7185"/>
    <circle cx="44" cy="53" r="1.6" fill="#f43f5e"/>
    <circle cx="58" cy="50" r="1.8" fill="#4ade80"/>
    <circle cx="37" cy="61" r="1.7" fill="#4ade80"/>
    <circle cx="50" cy="63" r="1.8" fill="#fb7185"/>
    <circle cx="62" cy="60" r="1.5" fill="#f43f5e"/>
    <circle cx="31" cy="68" r="1.6" fill="#f43f5e"/>
    <circle cx="45" cy="70" r="1.6" fill="#fb7185"/>
    <circle cx="57" cy="69" r="1.6" fill="#4ade80"/>
    <!-- 奶油白長袖＋小手 -->
    <rect x="11" y="44" width="13" height="19" rx="4" fill="#faf7f0" stroke="#1b2230" stroke-width="3.5"/>
    <circle cx="17.5" cy="52" r="1.5" fill="#fb7185"/>
    <rect x="11.5" y="61" width="12" height="9" rx="3.5" fill="#f4cdb0" stroke="#1b2230" stroke-width="3.2"/>
    <rect x="70" y="44" width="13" height="19" rx="4" fill="#faf7f0" stroke="#1b2230" stroke-width="3.5"/>
    <circle cx="76.5" cy="53" r="1.5" fill="#f43f5e"/>
    <rect x="70.5" y="61" width="12" height="9" rx="3.5" fill="#f4cdb0" stroke="#1b2230" stroke-width="3.2"/>
    <!-- 柔粉裙擺／長褲 -->
    <rect x="26" y="75" width="20" height="24" rx="4" fill="#f472b6" stroke="#1b2230" stroke-width="3.8"/>
    <rect x="48" y="75" width="20" height="24" rx="4" fill="#f472b6" stroke="#1b2230" stroke-width="3.8"/>
    <!-- 閃亮冒險光劍 -->
    <polygon points="88,8 98,16 90,54 80,52" fill="#f9a8d4" stroke="#1b2230" stroke-width="3.5" stroke-linejoin="round"/>
    <line x1="89" y1="16" x2="85" y2="48" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
    <rect x="73" y="50" width="24" height="7" rx="2" fill="#facc15" stroke="#1b2230" stroke-width="3" transform="rotate(12 85 53)"/>
  
    <!-- v184 升級：徽章＋腰帶＋鞋子＋劍光星光 -->
    <path d="M47,48 L38,43 Q35,48 38,53 Z M47,48 L56,43 Q59,48 56,53 Z" fill="#f43f5e" stroke="#1b2230" stroke-width="2" stroke-linejoin="round"/><circle cx="47" cy="48" r="3.2" fill="#fde047" stroke="#1b2230" stroke-width="1.8"/>
    <rect x="24" y="70" width="46" height="8" rx="3" fill="#9d174d" stroke="#1b2230" stroke-width="2.6"/>
    <rect x="42" y="71" width="10" height="6" rx="1.6" fill="#fde047" stroke="#1b2230" stroke-width="1.8"/>
    <path d="M27,95 L45,95 L46,104 L25,104 Q24,98 27,95 Z" fill="#9d174d" stroke="#1b2230" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M49,95 L67,95 Q70,98 69,104 L48,104 Z" fill="#9d174d" stroke="#1b2230" stroke-width="2.8" stroke-linejoin="round"/>
    <line x1="26" y1="101" x2="45" y2="101" stroke="#ffffff" stroke-width="2" opacity="0.75" stroke-linecap="round"/>
    <line x1="49" y1="101" x2="68" y2="101" stroke="#ffffff" stroke-width="2" opacity="0.75" stroke-linecap="round"/>
    <path d="M35,11 Q47,7 59,11" fill="none" stroke="#ffffff" stroke-width="2.4" opacity="0.38" stroke-linecap="round"/>
    <polygon class="hero-spark hs1" points="100,0 101.68,4.32 106,6 101.68,7.68 100,12 98.32,7.68 94,6 98.32,4.32" fill="#fde047" stroke="#1b2230" stroke-width="1.2" stroke-linejoin="round"/><polygon class="hero-spark hs2" points="8,29 9.4,32.6 13,34 9.4,35.4 8,39 6.6,35.4 3,34 6.6,32.6" fill="#f9a8d4" stroke="#1b2230" stroke-width="1.2" stroke-linejoin="round"/><polygon class="hero-spark hs3" points="102,57.5 103.26,60.74 106.5,62 103.26,63.26 102,66.5 100.74,63.26 97.5,62 100.74,60.74" fill="#fde047" stroke="#1b2230" stroke-width="1.2" stroke-linejoin="round"/>
    <polygon class="hero-sword-shine" points="90,12 94,15 88,48 85,47" fill="#ffffff" opacity="0.55"/>
  </svg>`;

  /* ---------- 👗 造型商店：分層人偶（js/outfit.js） ----------
     首頁輪播／橫幅三人組／戰鬥舞台共用同一套換裝渲染。
     outfit 資料由 Rewards.getOutfit(player) 提供（造型商店第 2 步實作）；
     尚未實作或載入失敗時防禦性退回預設造型／舊圖，不擋遊戲。 */
  let outfitUidSeq = 0;
  function outfitSvg(player, uid, opts) {
    if (!window.Outfit || !Outfit.renderAvatar) return null;
    let outfit = null;
    try {
      if (window.Rewards && Rewards.getOutfit) outfit = Rewards.getOutfit(player);
    } catch (e) { outfit = null; }
    try {
      return Outfit.renderAvatar(player, outfit, String(uid || 'A') + (++outfitUidSeq), opts);
    } catch (e) { return null; }
  }
  function homeAvatarSvg(player, uid) {
    return outfitSvg(player, uid) ||
      (player === '珊珊' ? shanHomeSvg(uid) : player === 'Vic' ? vicHomeSvg(uid) : ollieHomeSvg(uid));
  }

  function currentHeroSvg() {
    // 舞台全換分層人偶（靜態，攻擊/受傷動畫由 .fighter 容器負責）；
    // 54088 testMode 用目前 level 對應玩家的造型，沒選 level 時用 Ollie 預設。
    const player = (LEVELS[state.level] && LEVELS[state.level].player) || 'Ollie';
    const svg = outfitSvg(player, 'Stage', { animated: false });
    if (svg) return svg;
    if (state.level === 'g3') return VIC_HERO_SVG;
    if (state.level === 'k') return OLLIE_HERO_SVG;
    if (state.level === 'g12') return SHAN_HERO_SVG;
    return HERO_SVG;
  }

  const SLASH_SVG = (crit) => `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
    <path d="M18 96 Q54 22 108 14 Q68 50 36 106 Z" fill="${crit ? '#fff176' : '#aef7ff'}" stroke="${crit ? '#ff6b00' : '#00b4ff'}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M32 100 Q62 42 104 24" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/>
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

  const TIMED_GAMES = new Set(['timed', 'snake', 'fruitNinja', 'catchMath', 'whackMath', 'trenchBug', 'mathRace', 'radicalRace', 'colorRace', 'magnetGame']);

  function guineaPigWheelSvg(lv) {
    // 5 個速度等級：0 悠哉吹口哨 / 1 輕鬆散步 / 2 小步快跑 / 3 拼命爆汗 / 4 卡輪狂轉 / 5 噴飛出去
    const bodyFill = lv >= 4 ? '#f97316' : (lv === 3 ? '#fb923c' : '#f59e0b');
    const cheekFill = lv >= 4 ? '#ef4444' : '#fca5a5';
    const cheekOp = lv >= 4 ? '0.94' : (lv === 3 ? '0.72' : (lv === 2 ? '0.52' : '0.4'));
    const face = lv === 0
      // 閉眼開心吹口哨
      ? `<path d="M40,42 Q43,39 46,42" fill="none" stroke="#1b2230" stroke-width="2.2" stroke-linecap="round"/>
         <circle cx="51" cy="46.5" r="2.2" fill="#7c2d12"/>`
      : lv === 1
      // 輕鬆微笑散步
      ? `<circle cx="43.5" cy="41.8" r="2.3" fill="#1b2230"/><circle cx="42.8" cy="41" r="0.8" fill="#fff"/>
         <path d="M47,47 Q50,49.5 53,46.8" fill="none" stroke="#7c2d12" stroke-width="2" stroke-linecap="round"/>`
      : lv === 2
      // 專注認真小步快跑
      ? `<circle cx="43.5" cy="41.2" r="2.7" fill="#1b2230"/><circle cx="42.7" cy="40.3" r="0.9" fill="#fff"/>
         <path d="M39,36.8 L46,38.2" stroke="#1b2230" stroke-width="1.8" stroke-linecap="round"/>
         <path d="M46.5,47.5 Q49.5,46.2 52.5,47.5" fill="none" stroke="#7c2d12" stroke-width="2" stroke-linecap="round"/>`
      : lv === 3
      // 瞪大眼爆汗喘氣
      ? `<circle cx="43.5" cy="41" r="3.4" fill="#fff" stroke="#1b2230" stroke-width="1.8"/>
         <circle cx="44.2" cy="41" r="1.5" fill="#1b2230"/>
         <path d="M45,46.5 Q49,53 53,46.5 Z" fill="#b91c1c" stroke="#1b2230" stroke-width="1.5"/>
         <path d="M46.5,50 Q49,52 51.5,50" fill="#f9a8d4"/>`
      // lv 4 / 5：崩潰轉暈蚊香眼＋咬牙暴怒
      : `<circle cx="43.5" cy="41.8" r="3.6" fill="#fff" stroke="#1b2230" stroke-width="1.8"/>
         <path d="M41.7,40 L45.3,43.6 M45.3,40 L41.7,43.6" stroke="#dc2626" stroke-width="1.6" stroke-linecap="round"/>
         <path d="M38,35.5 L47.5,39.2" stroke="#1b2230" stroke-width="2.8" stroke-linecap="round"/>
         <path d="M45,48 L53.5,46 L53.5,52 L45,52 Z" fill="#fff" stroke="#1b2230" stroke-width="1.6" stroke-linejoin="round"/>
         <line x1="47.8" y1="47.3" x2="47.8" y2="52" stroke="#1b2230" stroke-width="1.2"/>
         <line x1="50.6" y1="46.7" x2="50.6" y2="52" stroke="#1b2230" stroke-width="1.2"/>`;

    const pigInner = `
      <ellipse class="gp-leg l1" cx="30" cy="59" rx="5.5" ry="3.5" fill="#fbcfe8" stroke="#1b2230" stroke-width="1.8"/>
      <ellipse class="gp-leg l2" cx="46" cy="59" rx="5.5" ry="3.5" fill="#fbcfe8" stroke="#1b2230" stroke-width="1.8"/>
      <ellipse cx="37" cy="49" rx="16" ry="11.5" fill="${bodyFill}" stroke="#1b2230" stroke-width="2.4"/>
      <path d="M27,54 Q38,61 49,53 Q44,50 38,51 Q31,50 27,54 Z" fill="#fef3c7"/>
      <ellipse cx="44" cy="47" rx="9" ry="7.2" fill="#fffbeb"/>
      <ellipse cx="36" cy="36" rx="4.2" ry="3.2" fill="#d97706" stroke="#1b2230" stroke-width="2"/>
      <ellipse cx="36" cy="36.2" rx="2.1" ry="1.4" fill="#fbcfe8"/>
      <ellipse cx="41" cy="46.5" rx="3.4" ry="2.2" fill="${cheekFill}" opacity="${cheekOp}"/>
      <ellipse cx="52.2" cy="44" rx="2" ry="1.6" fill="#fda4af" stroke="#1b2230" stroke-width="1.3"/>
      ${face}
    `;

    const fx = lv === 0
      ? `<circle class="gp-note n1" cx="56" cy="44" r="2.2" fill="none" stroke="#bae6fd" stroke-width="1.3"/>
         <text class="gp-note n1" x="55" y="27" font-size="16" font-weight="900" fill="#fde047" stroke="#1b2230" stroke-width="0.7">♪</text>
         <text class="gp-note n2" x="65" y="16" font-size="13" font-weight="900" fill="#67e8f9" stroke="#1b2230" stroke-width="0.6">♫</text>
         <text class="gp-note n3" x="48" y="13" font-size="11" font-weight="900" fill="#f9a8d4" stroke="#1b2230" stroke-width="0.5">♬</text>`
      : lv === 1
      ? `<text class="gp-note n1" x="58" y="26" font-size="12" font-weight="900" fill="#fde047" stroke="#1b2230" stroke-width="0.5">♪</text>`
      : lv === 2
      ? `<circle class="gp-dust d1" cx="15" cy="68" r="4.5" fill="#e2e8f0" opacity="0.78"/>
         <circle class="gp-dust d2" cx="8" cy="64" r="3.2" fill="#cbd5e1" opacity="0.65"/>
         <line class="gp-speed" x1="5" y1="42" x2="17" y2="42" stroke="#fde047" stroke-width="2.2" stroke-linecap="round"/>`
      : lv === 3
      ? `<path class="gp-sweat s1" d="M25,31 Q20,38 25,42 Q30,38 25,31 Z" fill="#38bdf8" stroke="#0c4a6e" stroke-width="1.2"/>
         <path class="gp-sweat s2" d="M31,22 Q27,27 31,30.5 Q35,27 31,22 Z" fill="#7dd3fc" stroke="#0c4a6e" stroke-width="1"/>
         <path class="gp-sweat s3" d="M18,41 Q14,46 18,49 Q22,46 18,41 Z" fill="#38bdf8" stroke="#0c4a6e" stroke-width="1"/>
         <circle class="gp-dust d1" cx="13" cy="67" r="6" fill="#f1f5f9" opacity="0.82"/>
         <circle class="gp-dust d2" cx="5" cy="61" r="4.5" fill="#e2e8f0" opacity="0.72"/>
         <line class="gp-speed" x1="3" y1="30" x2="17" y2="30" stroke="#fde047" stroke-width="2.8" stroke-linecap="round"/>
         <line class="gp-speed" x1="1" y1="42" x2="15" y2="42" stroke="#38bdf8" stroke-width="2.8" stroke-linecap="round"/>
         <line class="gp-speed" x1="4" y1="54" x2="17" y2="54" stroke="#fde047" stroke-width="2.5" stroke-linecap="round"/>`
      : lv === 4
      ? `<g class="gp-anger">
           <path d="M2,8 L7,8 L7,2 M16,8 L11,8 L11,2 M2,12 L7,12 L7,18 M16,12 L11,12 L11,18" fill="none" stroke="#ef4444" stroke-width="3.6" stroke-linecap="round"/>
         </g>
         <polygon class="gp-spark" points="14,10 19,20 15,20 20,30 11,19 15,19" fill="#fde047" stroke="#b91c1c" stroke-width="1"/>
         <circle class="gp-steam st1" cx="20" cy="22" r="7" fill="#fff" opacity="0.92"/>
         <circle class="gp-steam st2" cx="11" cy="14" r="5.2" fill="#fee2e2" opacity="0.85"/>
         <circle class="gp-dust d1" cx="10" cy="67" r="7.5" fill="#fde68a" opacity="0.9"/>
         <circle class="gp-dust d2" cx="1" cy="59" r="5.5" fill="#fca5a5" opacity="0.82"/>
         <line class="gp-speed fast" x1="0" y1="28" x2="18" y2="28" stroke="#ef4444" stroke-width="3.4" stroke-linecap="round"/>
         <line class="gp-speed fast" x1="-2" y1="41" x2="16" y2="41" stroke="#fde047" stroke-width="3.4" stroke-linecap="round"/>
         <line class="gp-speed fast" x1="1" y1="54" x2="18" y2="54" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/>`
      // lv 5：噴飛瞬間星芒與煙霧
      : `<text x="58" y="22" font-size="18" class="gp-fly-star">💫</text>
         <circle class="gp-dust d1" cx="22" cy="50" r="8" fill="#ffffff" opacity="0.9"/>
         <circle class="gp-dust d2" cx="10" cy="40" r="6" fill="#fde68a" opacity="0.85"/>`;

    const wheelGroup = `
      <circle cx="40" cy="41" r="28" fill="rgba(15,23,42,0.45)" stroke="#cbd5e1" stroke-width="4.2"/>
      <circle cx="40" cy="41" r="28" fill="none" stroke="#1b2230" stroke-width="1.8"/>
      <line x1="40" y1="13" x2="40" y2="69" stroke="#94a3b8" stroke-width="2.2"/>
      <line x1="12" y1="41" x2="68" y2="41" stroke="#94a3b8" stroke-width="2.2"/>
      <line x1="20" y1="21" x2="60" y2="61" stroke="#94a3b8" stroke-width="2"/>
      <line x1="60" y1="21" x2="20" y2="61" stroke="#94a3b8" stroke-width="2"/>
      <circle cx="40" cy="41" r="4" fill="#fde047" stroke="#1b2230" stroke-width="1.6"/>
      ${lv === 4 ? `<g class="gp-pig-stuck">${pigInner}</g>` : ''}
    `;

    return `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
      <!-- 底座支架 -->
      <path d="M18,74 L30,68 M62,74 L50,68" stroke="#475569" stroke-width="4.5" stroke-linecap="round"/>
      <rect x="13" y="72" width="54" height="5" rx="2.5" fill="#334155" stroke="#0f172a" stroke-width="1.8"/>
      <!-- 旋轉滾輪（lv 4 時天竺鼠卡在輪子裡一起狂轉！） -->
      <g class="gp-wheel">${wheelGroup}</g>
      <!-- lv 0-3 正常奔跑 / lv 5 噴飛出去 -->
      ${lv === 4 ? '' : `<g class="${lv === 5 ? 'gp-pig-launch' : 'gp-pig'}">${pigInner}</g>`}
      ${fx}
    </svg>`;
  }

  /* ---------- 打怪闖關戰場元件 ---------- */
  function createBattle({ heroMaxHp, bossMaxHp, capBossHp, atk, isEn = false, endlessBoss = false } = {}) {
    let m = pickMonster();
    const hMax = heroMaxHp || m.heroHp;
    let bMax = bossMaxHp || m.hp;
    if (capBossHp && bMax > capBossHp) bMax = capBossHp;
    let bAtk = atk || m.atk;
    let heroHp = hMax;
    let bossHp = bMax;
    let slain = 0;
    let combo = 0;

    const $heroHpTxt = el('span', null, `${heroHp} / ${hMax}`);
    const $bossHpTxt = el('span', null, `${bossHp} / ${bMax}`);
    const $heroTrail = el('div', { class: 'hp-trail' });
    const $bossTrail = el('div', { class: 'hp-trail' });
    const $heroFill = el('div', { class: 'hp-fill hero' });
    const $bossFill = el('div', { class: 'hp-fill boss' });
    const $heroBox = el('div', { class: 'hp-box' },
      el('div', { class: 'hp-label' }, el('span', null, isEn ? '🧱 HERO' : '🧱 方塊騎士'), $heroHpTxt),
      el('div', { class: 'hp-track' }, $heroTrail, $heroFill)
    );
    const $bossInfo = el('div', { class: 'hp-label boss-label' });
    const $bossBox = el('div', { class: 'hp-box' },
      $bossInfo,
      el('div', { class: 'hp-track' }, $bossTrail, $bossFill)
    );

    const $bg = el('div', { class: 'battle-bg' });
    const $vignette = el('div', { class: 'battle-vignette' });
    const $combo = el('div', { class: 'combo-badge' });

    const $hero = el('div', { class: 'fighter hero', html: currentHeroSvg() });
    const $bossImg = el('img', { class: 'monster-img', alt: m.en });
    $bossImg.addEventListener('error', () => { $boss.innerHTML = DRAGON_SVG; });
    const $boss = el('div', { class: 'fighter boss' }, $bossImg);

    // 怪獸夥伴出戰小技能（容錯緩衝／收益放大）
    const activePartner = (window.Rewards && Rewards.getActivePartner) ? Rewards.getActivePartner(currentPlayer()) : null;
    let shieldLeft = activePartner ? activePartner.shieldCharges : 0;
    let doubleDmgLeft = 0; // ⚡ 爆氣胡蘿蔔：接下來 3 題 2 倍傷害
    let itemMagnet = false; // 🧲 吸金磁鐵：過關 +15 金幣
    let itemClover = false; // 🍀 黃金四葉草：轉盤 BONUS +15%
    let itemHourglassUsed = false;
    let itemLensUsed = false;
    let optionHintFn = null;
    let hourglassFn = null;
    state.battleItemBuffs = { magnet: false, clover: false, hourglass: false };
    let $partnerStatus = null;
    let $partnerChip = null;
    if (activePartner) {
      const pSk = activePartner.skill;
      const pImg = window.getMonsterImgSrc ? window.getMonsterImgSrc(activePartner.monster) : `img/monsters/${activePartner.monster.id}.svg?v=24`;
      const initLabel = pSk.id === 'shield' ? '×1'
        : (pSk.id === 'coin' ? `+${activePartner.coinBonus}`
        : (pSk.id === 'time' ? '+5s'
        : (pSk.id === 'luck' ? '+5%' : '連3')));
      $partnerStatus = el('span', { class: 'pc-status' }, initLabel);
      $partnerChip = el('div', {
        class: `partner-chip sk-${pSk.id}`,
        style: `border-color:${pSk.color}`,
        title: `${activePartner.monster.zh}：${pSk.desc}`
      },
        el('img', { src: pImg, alt: activePartner.monster.zh }),
        el('span', { class: 'pc-icon' }, pSk.icon),
        $partnerStatus
      );
    }

    // 無時間限制遊戲：在中央加入跑滾輪的天竺鼠（lv3 跟著輪子一起狂轉 3 秒後噴飛，1 秒後重置）
    const showPig = !TIMED_GAMES.has(state.currentGameKey);
    let gpLevel = 0;
    let lastHitAt = Date.now();
    let gpSvgWrap = null, $gpBox = null, gpTimer = null;
    let gpSpinTimer = null, gpRespawnTimer = null;

    function clearPigActionTimers() {
      if (gpSpinTimer) { clearTimeout(gpSpinTimer); gpSpinTimer = null; }
      if (gpRespawnTimer) { clearTimeout(gpRespawnTimer); gpRespawnTimer = null; }
    }

    function setPigLevel(lv) {
      if (!showPig || !$gpBox) return;
      if (gpLevel === 5 && lv !== 0) return; // 噴飛中鎖定，等 1 秒後自動回到初始狀態
      const prev = gpLevel;
      gpLevel = lv;
      $gpBox.className = `gp-wheel-box lv-${lv}`;
      gpSvgWrap.innerHTML = guineaPigWheelSvg(lv);

      if (lv === 4 && prev !== 4) {
        clearPigActionTimers();
        gpSpinTimer = setTimeout(() => {
          if (!$stage.isConnected) return;
          setPigLevel(5);
          gpRespawnTimer = setTimeout(() => {
            if (!$stage.isConnected) return;
            lastHitAt = Date.now();
            setPigLevel(0);
          }, 1000);
        }, 3000);
      } else if (lv < 4) {
        clearPigActionTimers();
      }
    }

    function stepPigBySpeed() {
      if (!showPig || gpLevel >= 4) return;
      const dt = (Date.now() - lastHitAt) / 1000;
      lastHitAt = Date.now();
      // 循序漸進（每次最多升 1 級，連續答快才會飆到第 5 級狂轉噴飛！）
      let next = gpLevel;
      if (dt < 6.0) next = Math.min(4, gpLevel + 1);
      else if (dt < 11.0) next = gpLevel === 0 ? 1 : gpLevel;
      else next = Math.max(0, gpLevel - 1);
      setPigLevel(next);
    }

    if (showPig) {
      gpSvgWrap = el('div', { class: 'gp-svg-wrap', html: guineaPigWheelSvg(0) });
      $gpBox = el('div', { class: 'gp-wheel-box lv-0', title: '答得越快，天竺鼠跑得越拼命！' }, gpSvgWrap);
      gpTimer = setInterval(() => {
        if (!$stage.isConnected) {
          clearInterval(gpTimer); gpTimer = null;
          clearPigActionTimers();
          return;
        }
        if (bossHp === 0 || heroHp === 0 || gpLevel === 4 || gpLevel === 5) return;
        const idleSec = (Date.now() - lastHitAt) / 1000;
        if (idleSec > 12 && gpLevel > 0) {
          lastHitAt = Date.now() - 4000; // 慢慢一級一級降速
          setPigLevel(gpLevel - 1);
        }
      }, 1000);
    }

    const $field = el('div', { class: 'battle-field' }, $hero, $gpBox, $boss);

    const stepNodes = [];
    const cap = Math.min(bMax, 15);
    for (let i = 0; i < cap; i++) stepNodes.push(el('div', { class: 'obby-step' }));
    const $track = endlessBoss ? null : el('div', { class: 'obby-track' }, stepNodes);

    // 🎒 戰鬥道具列（玩家背包有道具時才顯示，一鍵啟用）
    const BATTLE_ITEM_IDS = ['shield', 'lens', 'hourglass', 'carrot', 'magnet', 'heart', 'clover'];
    const $itemBar = el('div', { class: 'battle-items-bar' });
    function renderItemBar() {
      $itemBar.innerHTML = '';
      if (!window.Rewards || !Rewards.getItems || !Rewards.getItemMeta) return;
      const inv = Rewards.getItems(currentPlayer());
      let shown = 0;
      BATTLE_ITEM_IDS.forEach(id => {
        const cnt = Number(inv[id]) || 0;
        if (cnt <= 0) return;
        const meta = Rewards.getItemMeta(id);
        if (!meta) return;
        shown++;
        const armed = (id === 'magnet' && itemMagnet)
          || (id === 'clover' && itemClover)
          || (id === 'hourglass' && itemHourglassUsed)
          || (id === 'lens' && itemLensUsed);
        const $b = el('button', {
          type: 'button',
          class: `battle-item-btn r-${meta.rarity}` + (armed ? ' armed' : ''),
          disabled: armed,
          title: meta.desc,
          onclick: () => activateItem(id, meta)
        },
          el('span', { class: 'bi-icon' }, meta.icon),
          el('span', { class: 'bi-cnt' }, armed ? '已啟用' : `×${cnt}`)
        );
        $itemBar.appendChild($b);
      });
      $itemBar.hidden = shown === 0;
    }

    function activateItem(id, meta) {
      if (!window.Rewards || !Rewards.useItem) return;
      if (id === 'heart' && heroHp >= hMax) {
        showFx('❤️ 血量已經滿囉！', 'shield-block');
        return;
      }
      if (id === 'lens') {
        if (itemLensUsed) return;
        let eliminated = false;
        if (typeof optionHintFn === 'function') {
          eliminated = !!optionHintFn();
        } else {
          const wrongs = [...document.querySelectorAll('#app button[data-lens-wrong="1"]:not(:disabled)')];
          if (wrongs.length > 0) {
            const pick = wrongs[Math.floor(Math.random() * wrongs.length)];
            pick.disabled = true;
            pick.style.opacity = '0.28';
            pick.style.textDecoration = 'line-through';
            eliminated = true;
          }
        }
        if (!eliminated) {
          showFx('🔍 這題不適用放大鏡喔（未扣除）', 'shield-block');
          return;
        }
        Rewards.useItem(currentPlayer(), id);
        itemLensUsed = true;
        showFx('🔍 放大鏡刪掉 1 個錯選項！', 'shield-block');
        sfx('good');
        renderItemBar();
        return;
      }
      if (id === 'hourglass') {
        if (itemHourglassUsed) return;
        if (typeof hourglassFn !== 'function') {
          showFx('⏳ 本關不適用沙漏喔（未扣除）', 'shield-block');
          return;
        }
        Rewards.useItem(currentPlayer(), id);
        itemHourglassUsed = true;
        state.battleItemBuffs.hourglass = true;
        hourglassFn(8);
        showFx('⏳ 沙漏啟動！+8 秒／放慢！', 'shield-block');
        sfx('good');
        renderItemBar();
        return;
      }
      const res = Rewards.useItem(currentPlayer(), id);
      if (!res.ok) return;
      if (id === 'shield') {
        shieldLeft++;
        showFx('🛡️ 免死金牌已啟動！', 'shield-block');
        sfx('good');
      } else if (id === 'carrot') {
        doubleDmgLeft += 3;
        if (showPig && gpLevel < 4) setPigLevel(4);
        showFx('⚡ 爆氣胡蘿蔔！3 題雙倍傷害！', 'crit');
        sfx('fever');
      } else if (id === 'magnet') {
        itemMagnet = true;
        state.battleItemBuffs.magnet = true;
        showFx('🧲 吸金磁鐵已啟動！過關 +15', 'shield-block');
        sfx('good');
      } else if (id === 'heart') {
        const healed = Math.min(3, hMax - heroHp);
        heroHp = Math.min(hMax, heroHp + 3);
        showFx(`❤️ 急救愛心果！+${healed} 愛心`, 'slash');
        spawnParticles('hero', ['#fb7185', '#f43f5e', '#fde047', '#ffffff'], 12);
        sfx('good');
        sync();
      } else if (id === 'clover') {
        itemClover = true;
        state.battleItemBuffs.clover = true;
        showFx('🍀 四葉草啟動！BONUS +15%', 'shield-block');
        sfx('good');
      }
      renderItemBar();
    }
    renderItemBar();

    const $stage = el('div', { class: 'battle-stage' },
      $bg,
      $vignette,
      $partnerChip,
      showPig ? null : $combo,
      el('div', { class: 'battle-bars' }, $heroBox, el('div', { class: 'battle-vs' }, 'VS'), $bossBox),
      $field,
      $track,
      $itemBar
    );

    function renderBg(tier) {
      $stage.classList.remove('tier-1', 'tier-2', 'tier-3', 'tier-4', 'tier-5');
      $stage.classList.add(`tier-${tier}`);
      $boss.classList.remove('aura-4', 'aura-5');
      if (tier >= 4) $boss.classList.add(`aura-${tier}`);

      $bg.innerHTML = '';
      $bg.appendChild(el('div', { class: 'bg-floor-line' }));
      if (tier === 1) {
        [
          { top: '14%', left: '8%', w: 54, h: 16, d: '0s', t: '17s' },
          { top: '28%', left: '42%', w: 68, h: 18, d: '-7s', t: '21s' },
          { top: '18%', left: '72%', w: 46, h: 14, d: '-12s', t: '15s' }
        ].forEach(c => {
          $bg.appendChild(el('div', {
            class: 'bg-cloud',
            style: `top:${c.top};left:${c.left};width:${c.w}px;height:${c.h}px;animation-delay:${c.d};animation-duration:${c.t}`
          }));
        });
      } else {
        const count = tier >= 4 ? 12 : 8;
        for (let i = 0; i < count; i++) {
          const left = 6 + ((i * 83) % 88);
          const top = tier === 4 ? (48 + (i * 19) % 34) : (10 + (i * 23) % 52);
          const delay = -((i * 0.43) % 3.2).toFixed(2);
          const dur = (2.1 + (i % 4) * 0.45).toFixed(2);
          $bg.appendChild(el('div', {
            class: 'bg-spark',
            style: `left:${left}%;top:${top}%;animation-delay:${delay}s;animation-duration:${dur}s`
          }));
        }
      }
    }

    function renderBossMeta() {
      $bossInfo.innerHTML = '';
      $bossInfo.appendChild(el('span', { class: 'boss-title' },
        el('span', { class: 'tier-badge', style: `background:${m.color}` }, `LV.${m.tier}`),
        ' ', isEn ? m.en : m.zh,
        el('span', { class: 'atk-tag' }, isEn ? `ATK ${bAtk}` : `攻${bAtk}`)
      ));
      $bossInfo.appendChild($bossHpTxt);
      $bossImg.src = window.getMonsterImgSrc ? window.getMonsterImgSrc(m) : `img/monsters/${m.id}.svg?v=24`;
      $bossImg.alt = m.en;
      if (!$bossImg.parentNode) { $boss.innerHTML = ''; $boss.appendChild($bossImg); }
      $boss.classList.remove('ko');
      renderBg(m.tier);
    }

    function sync() {
      $heroHpTxt.textContent = `${heroHp} / ${hMax}`;
      $bossHpTxt.textContent = `${bossHp} / ${bMax}`;
      const hPct = Math.max(0, (heroHp / hMax) * 100) + '%';
      const bPct = Math.max(0, (bossHp / bMax) * 100) + '%';
      $heroFill.style.width = hPct;
      $heroTrail.style.width = hPct;
      $bossFill.style.width = bPct;
      $bossTrail.style.width = bPct;
      $heroBox.classList.toggle('danger', heroHp > 0 && heroHp / hMax <= 0.35);

      if (!showPig && combo >= 2) {
        $combo.textContent = combo >= 5
          ? (isEn ? `⚡ x${combo} ULTRA!` : `⚡ x${combo} 無雙連擊！`)
          : (isEn ? `🔥 x${combo} COMBO` : `🔥 x${combo} 連擊`);
        $combo.classList.add('show');
        $combo.classList.toggle('fire', combo >= 4);
      } else {
        $combo.classList.remove('show', 'fire');
      }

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

    function shakeStage(cls) {
      $stage.classList.remove('shake-sm', 'shake-lg', 'hurt-flash');
      void $stage.offsetWidth;
      cls.split(' ').forEach(c => c && $stage.classList.add(c));
    }

    function spawnParticles(side, colors, count = 10) {
      const originX = side === 'boss' ? '82%' : '18%';
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
        const dist = 28 + Math.random() * 52;
        const dx = Math.round(Math.cos(angle) * dist);
        const dy = Math.round(Math.sin(angle) * dist - 14);
        const rot = Math.round((Math.random() - 0.5) * 320);
        const size = 7 + Math.round(Math.random() * 6);
        const color = colors[i % colors.length];
        const p = el('div', {
          class: 'fx-particle',
          style: `left:${originX};bottom:44px;width:${size}px;height:${size}px;background:${color};--dx:${dx}px;--dy:${dy}px;--rot:${rot}deg`
        });
        $field.appendChild(p);
        setTimeout(() => p.remove(), 650);
      }
    }

    function spawnSlash(crit) {
      const s = el('div', { class: 'fx-slash', html: SLASH_SVG(crit) });
      $field.appendChild(s);
      setTimeout(() => s.remove(), 420);
    }

    function spawnBeam() {
      const b = el('div', { class: 'fx-beam' });
      $field.appendChild(b);
      setTimeout(() => b.remove(), 380);
    }

    function showFx(text, cls) {
      const fx = el('div', { class: 'battle-fx ' + cls }, text);
      $field.appendChild(fx);
      setTimeout(() => fx.remove(), cls.includes('ko-banner') ? 1100 : 850);
    }

    function boostPig() {
      stepPigBySpeed();
    }

    function hitBoss() {
      stepPigBySpeed();
      combo++;
      const isCrit = combo >= 3;
      const isPartnerCombo = !!(activePartner && activePartner.comboBonus && combo > 0 && combo % 3 === 0);
      const isCarrot = doubleDmgLeft > 0;
      if (isCarrot) doubleDmgLeft--;
      const dmg = (isPartnerCombo ? 2 : 1) * (isCarrot ? 2 : 1);
      bossHp = Math.max(0, bossHp - dmg);
      if ((isPartnerCombo || isCarrot) && showPig && gpLevel < 4) {
        setPigLevel(4); // 爆氣模式：天竺鼠直接進入狂轉爆氣！
      }
      flash($hero, 'attack');
      flash($boss, 'hurt');
      spawnSlash(isCrit || isPartnerCombo || isCarrot);
      spawnParticles('boss',
        (isPartnerCombo || isCarrot) ? ['#ef4444', '#f97316', '#fde047', '#ffffff']
          : (isCrit ? ['#ffe066', '#ff9100', '#ffffff', '#6ee7ff'] : ['#6ee7ff', '#ffe066', '#ffffff', m.color]),
        (isPartnerCombo || isCarrot) ? 18 : (isCrit ? 14 : 9));
      shakeStage((isPartnerCombo || isCarrot) ? 'shake-lg' : 'shake-sm');
      showFx(
        isCarrot
          ? (isEn ? `⚡ CARROT x2! -${dmg}` : `⚡ 爆氣胡蘿蔔雙倍！-${dmg}`)
          : (isPartnerCombo
            ? (isEn ? `🔥 PARTNER BURST! -${dmg}` : `🔥 夥伴爆氣連擊！-${dmg}`)
            : (isCrit
              ? (isEn ? `⚡ CRIT SLASH! -1` : `⚡ 爆擊斬殺！-1`)
              : (isEn ? '⚔️ SLASH! -1' : '⚔️ 砍中怪獸！-1'))),
        (isCarrot || isPartnerCombo || isCrit) ? 'crit' : 'slash'
      );
      if (bossHp === 0) {
        slain++;
        sfx('ko');
        spawnParticles('boss', ['#ffe066', '#ff6b00', '#00e68a', '#6ee7ff', '#e879f9'], 22);
        shakeStage('shake-lg');
        if (endlessBoss) {
          m = pickMonster(m.id);
          bMax = bossMaxHp || m.hp;
          bAtk = atk || m.atk;
          bossHp = bMax;
          renderBossMeta();
          showFx(isEn ? `💥 K.O.! Next: LV.${m.tier} ${m.en}` : `💥 K.O.！出現 LV.${m.tier} ${m.zh}`, 'ko-banner');
        } else {
          $boss.classList.add('ko');
          showFx(isEn ? '💥 K.O.! VICTORY!' : '💥 K.O.！討伐成功！', 'ko-banner');
        }
      } else {
        sfx('slash', combo);
      }
      sync();
      return { bossDead: !endlessBoss && bossHp === 0, slain, dmg, partnerCombo: isPartnerCombo };
    }

    function hitHero(customDmg) {
      const dmg = customDmg != null ? customDmg : bAtk;
      combo = 0;
      // 🛡️ 盾牌系夥伴：每局抵擋 1 次答錯不扣血（仍顯示正確答案）
      if (shieldLeft > 0) {
        shieldLeft--;
        if ($partnerStatus) $partnerStatus.textContent = '已擋';
        if ($partnerChip) $partnerChip.classList.add('used');
        flash($hero, 'attack');
        spawnParticles('hero', ['#38bdf8', '#7dd3fc', '#ffffff', '#0ea5e9'], 14);
        showFx(isEn ? '🛡️ PARTNER SHIELD!' : '🛡️ 夥伴擋下傷害！', 'shield-block');
        sfx('flip');
        sync();
        return { heroDead: false, dmg: 0, blocked: true };
      }
      heroHp = Math.max(0, heroHp - dmg);
      flash($boss, 'attack');
      flash($hero, 'hurt');
      spawnBeam();
      spawnParticles('hero', ['#ff3b30', '#ff9500', '#ffe066', '#ffffff'], 10);
      shakeStage('shake-lg hurt-flash');
      showFx(isEn ? `🔥 HIT! -${dmg} ❤️` : `🔥 怪獸攻擊！-${dmg} ❤️`, 'chomp');
      sfx('chomp');
      if (heroHp === 0) $hero.classList.add('ko');
      sync();
      return { heroDead: heroHp === 0, dmg, blocked: false };
    }

    renderBossMeta();
    sync();
    return {
      el: $stage, hitBoss, hitHero, boostPig,
      setOptionHintFn: (fn) => { optionHintFn = fn; },
      setHourglassFn: (fn) => { hourglassFn = fn; },
      setStep: () => {},
      monster: () => m,
      partner: () => activePartner,
      bossMaxHp: () => bMax,
      bossAtk: () => bAtk,
      heroHp: () => heroHp,
      bossHp: () => bossHp,
      isPerfect: () => heroHp === hMax,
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
      el('div', { class: 'owl', html: currentHeroSvg() }),
      el('div', { class: 'bubble' }, text));
  }

  /* ---------- 畫面 ---------- */
  let currentScreen = 'home';
  let questContext = null; // showLevel 記下目前玩家可玩遊戲，供頂部任務按鈕／任務頁即時重算
  function getDailyQuestContext() {
    if (!LEVELS[state.level] || !window.Rewards || !Rewards.getDailyQuests) return null;
    const isTest = state.testMode === true;
    if (!questContext || questContext.level !== state.level || questContext.isTest !== isTest) {
      questContext = {
        level: state.level,
        isTest,
        player: currentPlayer(),
        flat: buildGameEntries(state.level, isTest).flat
      };
    }
    return Object.assign({}, questContext, {
      dailyQuests: Rewards.getDailyQuests(questContext.player, questContext.flat)
    });
  }
  // 頂部 BAR 任務／商店／圖鑑／獎勵入口：選好玩家後（level 畫面，含島嶼子頁）顯示；
  // 圖鑑／獎勵測試模式不顯示，任務與商店保留（54088 可免費試穿／模擬購買，不寫紀錄）
  function updateTopNav() {
    const show = currentScreen === 'level' && !state.testMode && !!LEVELS[state.level];
    const showQuest = currentScreen === 'level' && !!LEVELS[state.level];
    if ($questBtn) $questBtn.hidden = !showQuest;
    if ($shopBtn) $shopBtn.hidden = !showQuest;
    if ($dexBtn) $dexBtn.hidden = !show;
    if ($hubBtn) $hubBtn.hidden = !show;
    if (!window.Rewards) return;
    const player = currentPlayer();
    try {
      if ($questBtn && showQuest) {
        const ctx = getDailyQuestContext();
        if (ctx) {
          const dq = ctx.dailyQuests;
          $questBtn.innerHTML = `📜 <span class="quest-word">任務 </span>${dq.completedCount}/3`;
          $questBtn.title = dq.claimed
            ? '今日冒險任務：每日寶箱已領取'
            : (dq.allDone ? '今日冒險任務：全部完成，點我開每日寶箱！' : `今日冒險任務：已完成 ${dq.completedCount} / 3`);
          $questBtn.classList.toggle('quest-ready', dq.allDone && !dq.claimed);
        }
      }
      if ($shopBtn && showQuest) {
        const coins = Rewards.loadLocal ? Rewards.loadLocal(player).coins : 0;
        $shopBtn.title = state.testMode
          ? '造型商店：54088 測試模式免費試穿，不寫入紀錄'
          : `造型商店：衣服／褲子／鞋子／髮型／眼鏡／武器（目前 ${coins} 金幣）`;
      }
      if (!show) return;
      const ds = Rewards.getDexStatus ? Rewards.getDexStatus(player) : null;
      if ($dexBtn && ds) {
        $dexBtn.textContent = ds.pendingSpins > 0 ? `📖 圖鑑 🎁×${ds.pendingSpins}` : `📖 圖鑑 ${ds.unlockedCount}/${ds.total}`;
        $dexBtn.title = `怪獸圖鑑：已收服 ${ds.unlockedCount} / ${ds.total} 隻`;
      }
      const st = Rewards.loadLocal ? Rewards.loadLocal(player) : null;
      if ($hubBtn && st) {
        const ct = Object.values(st.cards || {}).reduce((a, b) => a + (Number(b) || 0), 0);
        $hubBtn.textContent = '🎁 獎勵';
        $hubBtn.title = `獎勵與兌換中心：金幣 ${st.coins}・卡片 ${ct}・證書 ${st.certs}・兌換券 ${st.vouchers.length}`;
      }
    } catch (e) { /* 頂部標籤更新失敗不影響畫面 */ }
  }
  // 📜 今日冒險任務獨立頁面（v196：由選島頁下方區塊改為頂部 BAR 按鈕開啟）
  function openDailyQuests() {
    const ctx = getDailyQuestContext();
    if (!ctx || !ctx.dailyQuests) return;
    document.querySelectorAll('.quest-backdrop').forEach(n => n.remove());
    const { level, player, flat, dailyQuests } = ctx;
    let backdrop;
    const close = () => {
      document.removeEventListener('keydown', onKeydown);
      if (backdrop) backdrop.remove();
    };
    const onKeydown = (e) => { if (e.key === 'Escape') close(); };
    const $closeBtn = el('button', {
      class: 'quest-close-btn', type: 'button', 'aria-label': '關閉今日冒險任務', onclick: close
    }, '✕');
    const $card = el('div', { class: 'daily-quest-card quest-page-card' },
      el('div', { class: 'dq-head' },
        el('span', { class: 'dq-title' }, '📜 今日冒險任務'),
        el('span', { class: 'dq-badge' }, `完成 ${dailyQuests.completedCount} / 3`),
        $closeBtn
      ),
      el('div', { class: 'dq-list' },
        dailyQuests.quests.map(q => el('div', { class: 'dq-item' + (q.done ? ' done' : '') },
          el('span', { class: 'dq-icon' }, q.done ? '✅' : q.icon),
          el('span', { class: 'dq-text' }, q.title),
          el('span', { class: 'dq-prog' }, q.progress),
          q.island ? el('button', {
            class: 'dq-go', type: 'button',
            onclick: () => { close(); showLevel(level, q.island); }
          }, '前往') : null
        ))
      ),
      dailyQuests.claimed
        ? el('div', { class: 'dq-claimed' }, '✅ 今日每日寶箱已領取！明天再來領新任務～')
        : (dailyQuests.allDone
          ? el('button', {
              class: 'action-btn c-orange dq-claim-btn', type: 'button',
              onclick: () => {
                if (Rewards.claimDailyChest(player, flat)) {
                  close();
                  confetti(120);
                  openBonusWheel(player, `每日寶箱獎勵（已＋${dailyQuests.chestCoins} 金幣）`, () => showLevel(level, null));
                }
              }
            }, `🎁 開啟每日寶箱！（＋${dailyQuests.chestCoins} 金幣＋免費轉盤 1 次！）`)
          : el('div', { class: 'dq-hint' }, `全部完成可開啟「每日寶箱」：＋${dailyQuests.chestCoins} 金幣＋免費轉盤 1 次！`))
    );
    backdrop = el('div', {
      class: 'modal-backdrop quest-backdrop', role: 'dialog', 'aria-modal': 'true', 'aria-label': '今日冒險任務'
    },
      el('div', { class: 'modal-box quest-modal-box', onclick: (e) => e.stopPropagation() }, $card)
    );
    backdrop.addEventListener('click', close);
    document.addEventListener('keydown', onKeydown);
    document.body.appendChild(backdrop);
    $closeBtn.focus();
  }
  // 🛍️ 造型商店（v197：頂部 BAR 獨立按鈕開啟；串接 Outfit 目錄與 Rewards 購買／裝備 API）
  function openOutfitShop() {
    if (!LEVELS[state.level]) return;
    if (window.Rewards && Rewards.showOutfitShop) { Rewards.showOutfitShop(currentPlayer()); return; }
    if (!window.Outfit || !window.Rewards || !Rewards.getOutfit) return;
    document.querySelectorAll('.outfit-shop-backdrop').forEach(n => n.remove());
    const player = currentPlayer();
    const testOpt = { test: state.testMode === true }; // 54088 明確走記憶體造型，不寫記錄
    const cats = Outfit.CATEGORIES || [];
    const catalog = Outfit.catalogFor ? Outfit.catalogFor(player) : [];
    let activeCat = cats[0] ? cats[0].id : 'top';
    let outfit = Rewards.getOutfit(player, testOpt);
    let dirty = false; // 購買/裝備/卸下成功後，關閉商店要重繪選島頁讓人物造型即時生效
    // 商店不顯示注音（v199 起，所有玩家）；朗讀 🔊 保留
    let tryEquipped = Object.assign({}, outfit.equipped);
    let selectedId = tryEquipped[activeCat] || null;
    let message = state.testMode ? '🧪 54088 無限金幣 ∞：隨便亂買，不寫入紀錄' : '點商品先試穿，喜歡再買或裝備！';
    let backdrop;
    const rarityName = { common: '普通', rare: '稀有', legend: '傳說' };
    // 每分類第一格 DEFAULT（v201）：點了回到預設（眼鏡＝不戴），試穿與裝備都可選
    const defaultInfo = {
      top: { name: '預設上衣', desc: '回到招牌預設上衣。' },
      pants: { name: '預設褲子', desc: '回到招牌預設褲子。' },
      shoes: { name: '預設鞋子', desc: '回到招牌預設鞋子。' },
      hair: { name: '預設髮型', desc: '回到招牌預設髮型。' },
      eyes: { name: '不戴眼鏡', desc: '把眼鏡拿掉，露出眼睛。' },
      weapon: { name: '預設武器', desc: '回到招牌預設武器。' }
    };
    const close = () => {
      document.removeEventListener('keydown', onKeydown);
      if (backdrop) backdrop.remove();
      if (synth) synth.cancel();
      // 造型有變就重繪目前選島/島內頁，首頁人物與之後進遊戲的舞台立刻是新造型
      if (dirty && currentScreen === 'level' && LEVELS[state.level]) {
        showLevel(state.level, state.currentIsland || null);
      } else updateTopNav();
    };
    const onKeydown = (e) => { if (e.key === 'Escape') close(); };
    const coinsNow = () => Rewards.loadLocal ? Rewards.loadLocal(player).coins : 0;
    const selectedItem = () => catalog.find(it => it.id === selectedId) || null;
    function refreshAfter(result, okMsg) {
      if (result && result.outfit) {
        outfit = result.outfit;
        tryEquipped = Object.assign({}, outfit.equipped);
      }
      message = result && result.ok ? okMsg : ((result && result.reason) || '操作失敗，請再試一次');
      if (result && result.ok) { dirty = true; confetti(45); sfx('ko'); }
      else sfx('bad');
      render();
      updateTopNav();
    }
    function render() {
      const item = selectedItem();
      const owned = new Set(outfit.owned || []);
      const equippedId = outfit.equipped && outfit.equipped[activeCat];
      const isOwned = item && owned.has(item.id);
      const isEquipped = item && equippedId === item.id;
      const $closeBtn = el('button', {
        class: 'quest-close-btn outfit-shop-close', type: 'button',
        'aria-label': '關閉造型商店', onclick: close
      }, '✕');
      const shortCoins = item && !isOwned && !state.testMode ? item.price - coinsNow() : 0;
      const actionBtn = !item
        ? (equippedId
          ? el('button', {
              class: 'action-btn c-blue outfit-shop-action', type: 'button',
              onclick: () => refreshAfter(Rewards.equipOutfitItem(player, activeCat, null, testOpt),
                `已換回「${defaultInfo[activeCat].name}」`)
            }, `裝備「${defaultInfo[activeCat].name}」`)
          : el('button', { class: 'action-btn c-blue outfit-shop-action', type: 'button', disabled: true },
              `✅ 目前就是「${defaultInfo[activeCat].name}」`))
        : isEquipped
          ? el('button', {
              class: 'action-btn c-blue outfit-shop-action', type: 'button',
              onclick: () => refreshAfter(Rewards.equipOutfitItem(player, activeCat, null, testOpt), '已卸下，回到預設造型')
            }, '卸下，回到預設')
          : isOwned
            ? el('button', {
                class: 'action-btn c-green outfit-shop-action', type: 'button',
                onclick: () => refreshAfter(Rewards.equipOutfitItem(player, activeCat, item.id, testOpt), `已裝備「${item.name}」`)
              }, `裝備「${item.name}」`)
            : el('button', {
                class: 'action-btn c-orange outfit-shop-action' + (shortCoins > 0 ? ' cant-afford' : ''), type: 'button',
                onclick: () => refreshAfter(Rewards.buyOutfitItem(player, item.id, testOpt), `買到「${item.name}」，已自動裝備！`)
              }, state.testMode ? `🪙 ∞ 亂買「${item.name}」` : `🪙 ${item.price} 買「${item.name}」`);
      const $card = el('div', { class: 'outfit-shop-card' },
        el('div', { class: 'outfit-shop-head' },
          el('div', null,
            el('div', { class: 'outfit-shop-title' }, `🛍️ ${player} 的造型商店`),
            el('div', { class: 'outfit-shop-sub' }, message)
          ),
          el('div', { class: 'outfit-shop-coins' }, state.testMode ? '🪙 ∞ 無限' : `🪙 ${coinsNow()}`),
          $closeBtn
        ),
        el('div', { class: 'outfit-shop-body' },
          el('div', { class: 'outfit-shop-preview' },
            el('div', {
              class: 'outfit-shop-avatar',
              html: Outfit.renderAvatar(player, { owned: outfit.owned, equipped: tryEquipped },
                'Shop' + (++outfitUidSeq), { animated: false })
            }),
            item ? el('div', { class: 'outfit-shop-selected' },
              el('strong', { class: 'outfit-shop-selected-name' }, item.name,
                optSpeakBtn(() => `${item.name}。${item.desc || ''}`)),
              el('span', null, `${rarityName[item.rarity] || item.rarity}・${item.desc || ''}`),
              shortCoins > 0
                ? el('span', { class: 'outfit-shop-short' }, `🪙 金幣還不夠，還差 ${shortCoins} 金幣（目前 ${coinsNow()}）`)
                : null
            ) : el('div', { class: 'outfit-shop-selected' },
              el('strong', { class: 'outfit-shop-selected-name' }, defaultInfo[activeCat].name,
                optSpeakBtn(() => `${defaultInfo[activeCat].name}。${defaultInfo[activeCat].desc}`)),
              el('span', null, `預設・${defaultInfo[activeCat].desc}`)),
            actionBtn,
            state.testMode ? el('button', {
              class: 'action-btn c-green outfit-shop-action', type: 'button',
              onclick: () => {
                let last = null;
                catalog.forEach(it => { if (!owned.has(it.id)) last = Rewards.buyOutfitItem(player, it.id, testOpt); });
                refreshAfter(last && last.ok ? last : { ok: true, outfit: Rewards.getOutfit(player, testOpt) },
                  '🪙 ∞ 全部買下了，隨便換裝！');
              }
            }, '🪙 ∞ 全部買下（54088）') : null,
          ),
          el('div', { class: 'outfit-shop-main' },
            el('div', { class: 'outfit-shop-tabs' }, cats.map(cat => el('button', {
              class: 'outfit-shop-tab' + (cat.id === activeCat ? ' on' : ''), type: 'button',
              'aria-label': cat.name,
              onclick: () => {
                activeCat = cat.id;
                selectedId = tryEquipped[activeCat] || null;
                if (state.level === 'k') speak(cat.name); // Ollie 看不懂分類名，切換就唸
                render();
              }
            }, `${cat.emoji} `, cat.name))),
            el('div', { class: 'outfit-shop-grid' },
              [withOptSpeak(el('button', {
                class: 'outfit-shop-item rarity-default' +
                  (selectedId === null ? ' selected' : '') + (!equippedId ? ' wearing' : ''),
                type: 'button', 'aria-label': defaultInfo[activeCat].name,
                onclick: () => {
                  selectedId = null;
                  tryEquipped = Object.assign({}, tryEquipped, { [activeCat]: null });
                  message = equippedId
                    ? `試穿「${defaultInfo[activeCat].name}」中，按裝備就換回去`
                    : `目前就是「${defaultInfo[activeCat].name}」`;
                  if (state.level === 'k') speak(defaultInfo[activeCat].name);
                  render();
                }
              },
                el('span', { class: 'outfit-shop-rarity rarity-default' }, '預設'),
                el('span', {
                  class: 'outfit-shop-item-art',
                  html: Outfit.renderDefaultPreview
                    ? Outfit.renderDefaultPreview(activeCat, player, 'ShopDefault' + (++outfitUidSeq)) : ''
                }),
                el('span', { class: 'outfit-shop-item-name' }, defaultInfo[activeCat].name),
                el('span', { class: 'outfit-shop-item-meta' }, !equippedId ? '✅ 使用中' : '免費')
              ), () => `${defaultInfo[activeCat].name}。${defaultInfo[activeCat].desc}`)]
              .concat(catalog.filter(it => it.cat === activeCat).map(it => {
                const has = owned.has(it.id);
                const wearing = equippedId === it.id;
                const $itemBtn = el('button', {
                  class: 'outfit-shop-item rarity-' + it.rarity +
                    (selectedId === it.id ? ' selected' : '') + (wearing ? ' wearing' : ''),
                  type: 'button', 'aria-label': it.name,
                  onclick: () => {
                    selectedId = it.id;
                    tryEquipped = Object.assign({}, tryEquipped, { [activeCat]: it.id });
                    message = has ? `試穿「${it.name}」中` : `試穿「${it.name}」中，購買後自動裝備`;
                    if (state.level === 'k') speak(it.name); // Ollie 點商品就唸名字
                    render();
                  }
                },
                  el('span', { class: 'outfit-shop-rarity rarity-' + it.rarity }, rarityName[it.rarity] || it.rarity),
                  el('span', {
                    class: 'outfit-shop-item-art',
                    html: Outfit.renderItemPreview(it, player, 'ShopItem' + (++outfitUidSeq))
                  }),
                  el('span', { class: 'outfit-shop-item-name' }, it.name),
                  el('span', { class: 'outfit-shop-item-meta' },
                    wearing ? '✅ 穿著中' : has ? '衣櫃已有' : (state.testMode ? `🪙 ${it.price}・∞` : `🪙 ${it.price}`))
                );
                return withOptSpeak($itemBtn, () => `${it.name}。${it.desc || ''}`);
              }))
            )
          )
        )
      );
      if (!backdrop) {
        backdrop = el('div', {
          class: 'modal-backdrop outfit-shop-backdrop', role: 'dialog', 'aria-modal': 'true',
          'aria-label': '造型商店'
        });
        backdrop.addEventListener('click', close);
        document.addEventListener('keydown', onKeydown);
        document.body.appendChild(backdrop);
      }
      backdrop.innerHTML = '';
      backdrop.appendChild(el('div', {
        class: 'modal-box outfit-shop-modal-box', onclick: (e) => e.stopPropagation()
      }, $card));
    }
    render();
    const closeBtn = backdrop.querySelector('.outfit-shop-close');
    if (closeBtn) closeBtn.focus();
  }
  function setScreen(nodes, { title, showHome = true, screen = 'game' } = {}) {
    currentScreen = screen;
    if (cleanupFn) { cleanupFn(); cleanupFn = null; }
    if (synth) synth.cancel();
    $app.innerHTML = '';
    [].concat(nodes).forEach(n => n && $app.appendChild(n));
    $title.textContent = title || '🧱 方塊冒險島';
    $home.hidden = !showHome;
    updateTopNav();
    applyZhuyin();
    window.scrollTo(0, 0);
  }
  function onCleanup(fn) { cleanupFn = fn; }

  function applyZhuyin() {
    // Ollie／珊珊顯示注音；Vic 不顯示（v195 起移除注音開關）
    const show = state.level === 'k' || state.level === 'g12';
    document.body.classList.toggle('no-zhuyin', !show);
  }

  function promptAdminLogin() {
    const $err = el('div', { style: 'color:#e03c31;font-weight:900;min-height:22px;font-size:0.95rem' });
    const $input = el('input', {
      class: 'sheet-input',
      type: 'password',
      placeholder: '請輸入管理員密碼',
      autocomplete: 'off'
    });
    let verifying = false;
    const submit = async () => {
      if (verifying) return;
      if (!window.Rewards || !Rewards.verifyAdmin) {
        $err.textContent = '❌ 後台驗證功能尚未載入，請重新整理頁面。';
        return;
      }
      verifying = true;
      $err.style.color = '#5b6980';
      $err.textContent = '⏳ 正在向雲端驗證…';
      const result = await Rewards.verifyAdmin($input.value);
      verifying = false;
      if (result && result.ok) {
        backdrop.remove();
        Rewards.showAdmin();
      } else {
        sfx('bad');
        $err.style.color = '#e03c31';
        $err.textContent = '❌ ' + ((result && result.message) || '驗證失敗，請稍後再試。');
        $input.value = '';
        $input.focus();
      }
    };
    $input.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });

    const backdrop = el('div', { class: 'modal-backdrop' },
      el('div', { class: 'modal-box', onclick: (e) => e.stopPropagation() },
        el('div', { style: 'font-size:2.8rem' }, '🛡️'),
        el('h3', { class: 'modal-title' }, 'administrator'),
        el('div', { style: 'font-size:0.95rem;font-weight:700;color:#5b6980' }, '管理員專用後台，請輸入密碼進入（密碼由雲端驗證）'),
        $input,
        $err,
        el('div', { class: 'btn-row' },
          el('button', { class: 'action-btn c-green', onclick: submit }, '🔓 進入後台'),
          el('button', { class: 'action-btn c-blue', onclick: () => backdrop.remove() }, '取消')
        )
      )
    );
    backdrop.addEventListener('click', () => backdrop.remove());
    document.body.appendChild(backdrop);
    setTimeout(() => $input.focus(), 50);
  }

/* ---------- ✨ v189 首頁人物：現代手遊風（風格 4，圓臉、柔和配色；首頁專用，戰鬥舞台人物不變） ---------- */
  const homeSpark = (x, y, r, c, cls = 'hs1') =>
    `<polygon class="hero-spark ${cls}" points="${x},${y - r} ${x + r * 0.28},${y - r * 0.28} ${x + r},${y} ${x + r * 0.28},${y + r * 0.28} ${x},${y + r} ${x - r * 0.28},${y + r * 0.28} ${x - r},${y} ${x - r * 0.28},${y - r * 0.28}" fill="${c}" stroke="rgba(90,70,90,.35)" stroke-width="1.2" stroke-linejoin="round"/>`;
  const HOME_INK = 'stroke="rgba(64,50,74,.52)" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';
  // 圓潤飽滿臉型：寬腮幫子、圓下巴（v189 修正尖臉）
  const homeFace = (cx, cy, skin, blush) => `
    <circle cx="${cx-25}" cy="${cy+4}" r="6" fill="${skin}"/>
    <circle cx="${cx+25}" cy="${cy+4}" r="6" fill="${skin}"/>
    <path d="M${cx-24},${cy-14} Q${cx-28},${cy+8} ${cx-18},${cy+20} Q${cx-9},${cy+29} ${cx},${cy+29} Q${cx+9},${cy+29} ${cx+18},${cy+20} Q${cx+28},${cy+8} ${cx+24},${cy-14} Q${cx+14},${cy-26} ${cx},${cy-26} Q${cx-14},${cy-26} ${cx-24},${cy-14}Z" fill="${skin}"/>
    <path d="M${cx+11},${cy-19} Q${cx+27},${cy-2} ${cx+20},${cy+16} Q${cx+14},${cy+25} ${cx+5},${cy+27} Q${cx+16},${cy+9} ${cx+11},${cy-19}Z" fill="rgba(190,110,70,.13)"/>
    <ellipse cx="${cx-16}" cy="${cy+12}" rx="6" ry="3.4" fill="${blush}" opacity=".5"/>
    <ellipse cx="${cx+16}" cy="${cy+12}" rx="6" ry="3.4" fill="${blush}" opacity=".5"/>`;

  // Ollie：粉紅上衣＋黑褲，卡通玩具 AK 射擊（手遊插畫風）
  function ollieHomeSvg(uid) {
    return `<svg viewBox="0 0 200 240" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="oShirt${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f9b8d2"/><stop offset=".55" stop-color="#f27bb0"/><stop offset="1" stop-color="#d95d94"/></linearGradient>
      <linearGradient id="oSkin${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe3c2"/><stop offset="1" stop-color="#f2b98a"/></linearGradient>
      <linearGradient id="oWood${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e09a4e"/><stop offset="1" stop-color="#92400e"/></linearGradient>
    </defs>
    <ellipse cx="100" cy="229" rx="62" ry="8" fill="#0f172a" opacity=".32"/>
    <g class="act act-ollie-body">
    <path d="M76,148 L70,214 L88,216 L94,160 Z" fill="#1f2430" ${HOME_INK}/>
    <path d="M108,158 L118,214 L136,212 L124,146 Z" fill="#11151f" ${HOME_INK}/>
    <path d="M76,160 L72,208 M116,162 L124,206" stroke="rgba(255,255,255,.18)" stroke-width="3" stroke-linecap="round"/>
    <path d="M64,214 Q82,208 92,214 L94,226 Q76,230 62,226 Q60,218 64,214Z" fill="#f8fafc" ${HOME_INK}/>
    <path d="M112,212 Q132,206 142,212 L144,224 Q126,228 112,224 Q110,216 112,212Z" fill="#f8fafc" ${HOME_INK}/>
    <path d="M62,222 h32 M112,220 h32" stroke="#f27bb0" stroke-width="4" stroke-linecap="round"/>
    <path d="M70,88 Q100,76 130,88 L124,152 Q100,160 76,152 Z" fill="url(#oShirt${uid})" ${HOME_INK}/>
    <path d="M104,82 L124,152 Q112,157 100,158 L96,86 Z" fill="rgba(150,60,100,.16)"/>
    <path d="M76,94 Q84,122 80,148" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="4" stroke-linecap="round"/>
    <path d="M84,84 Q100,96 116,84 L112,76 Q100,84 88,76 Z" fill="#fdf2f8" ${HOME_INK}/>
    <polygon points="100,104 103.5,112 112,112.6 105.4,117.6 107.6,126 100,121.4 92.4,126 94.6,117.6 88,112.6 96.5,112" fill="#fde047" ${HOME_INK}/>
    <rect x="74" y="146" width="54" height="10" rx="4" fill="#3f2a18" ${HOME_INK}/>
    <rect x="94" y="147.5" width="14" height="7" rx="2" fill="#fbbf24" ${HOME_INK}/>
    <path d="M94,78 h12 l-2,12 h-8 Z" fill="#eaa97c"/>
    ${homeFace(100, 52, `url(#oSkin${uid})`, '#fb7185')}
    <path d="M72,46 Q64,12 100,8 Q136,12 128,46 L117,30 L110,44 L100,28 L90,44 L83,30 Z" fill="#4a3428" ${HOME_INK}/>
    <path d="M84,20 l7,-5 M98,16 l7,-4 M112,19 l6,-3" fill="none" stroke="rgba(255,220,180,.4)" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M84,50 Q89,47 94,49 M106,49 Q111,47 116,50" fill="none" stroke="#33231c" stroke-width="2.6" stroke-linecap="round"/>
    <ellipse cx="89" cy="56" rx="3.6" ry="4.8" fill="#241a2e"/><ellipse cx="111" cy="56" rx="3.6" ry="4.8" fill="#241a2e"/>
    <circle cx="87.8" cy="54" r="1.4" fill="#fff"/><circle cx="109.8" cy="54" r="1.4" fill="#fff"/>
    <path d="M93,68 Q100,73 108,67" fill="none" stroke="#9a4a35" stroke-width="3" stroke-linecap="round"/>
    <!-- 卡通玩具 AK：斜持、輪廓明確 -->
    <g transform="rotate(-14 100 128)">
      <path d="M14,112 L46,104 L50,130 L22,138 Q12,128 14,112Z" fill="url(#oWood${uid})" stroke="rgba(38,24,48,.8)" stroke-width="3.4" stroke-linejoin="round"/>
      <rect x="44" y="102" width="66" height="24" rx="7" fill="#252b38" stroke="rgba(38,24,48,.85)" stroke-width="3.4"/>
      <rect x="52" y="107" width="44" height="6" rx="3" fill="#aeb8c6"/>
      <path d="M108,102 h34 v24 h-34Z" fill="url(#oWood${uid})" stroke="rgba(38,24,48,.8)" stroke-width="3.4" stroke-linejoin="round"/>
      <path d="M116,108 v12 M126,108 v12 M136,108 v12" stroke="#7c3f10" stroke-width="3.4" stroke-linecap="round"/>
      <rect x="140" y="108" width="30" height="11" rx="4" fill="#161c28" stroke="rgba(38,24,48,.85)" stroke-width="3.2"/>
      <rect x="168" y="103" width="17" height="21" rx="5" fill="#f97316" stroke="rgba(38,24,48,.85)" stroke-width="3.4"/>
      <path d="M88,126 Q98,158 80,172 L64,162 Q78,146 74,126Z" fill="#3a4356" stroke="rgba(38,24,48,.85)" stroke-width="3.4" stroke-linejoin="round"/>
      <path d="M82,134 Q89,150 80,162 M76,130 Q84,144 75,156" fill="none" stroke="#aeb8c6" stroke-width="3" stroke-linecap="round"/>
      <path d="M56,126 h16 l-6,24 h-15Z" fill="#7c3f10" stroke="rgba(38,24,48,.8)" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M142,108 V90 M132,90 h20 M142,90 v-7" fill="none" stroke="#161c28" stroke-width="5" stroke-linecap="round"/>
      <rect x="60" y="86" width="34" height="13" rx="6.5" fill="#161c28" stroke="rgba(38,24,48,.85)" stroke-width="3.2"/>
      <circle cx="90" cy="92.5" r="6.5" fill="#38bdf8" stroke="rgba(38,24,48,.8)" stroke-width="3"/>
      <circle cx="66" cy="92.5" r="3.6" fill="#fde047"/>
    </g>
    <path d="M72,92 Q48,112 60,136 L76,128 Q66,112 80,98Z" fill="#e35d97" ${HOME_INK}/>
    <circle cx="66" cy="134" r="9" fill="#f2b98a" ${HOME_INK}/>
    <path d="M128,92 Q146,104 136,124 L122,116 Q130,104 120,96Z" fill="#e35d97" ${HOME_INK}/>
    <circle cx="130" cy="120" r="9" fill="#f2b98a" ${HOME_INK}/>
    <polygon class="act act-ollie-muzzle" points="190,82 198,70 195,82 200,88 192,90 196,100 187,94 182,102 182,92 174,90 182,85 179,75" fill="#fde047" stroke="#f97316" stroke-width="2.4" stroke-linejoin="round"/>
    <g class="act act-ollie-shell act-shell-1"><rect x="92" y="96" width="10" height="5.5" rx="2.4" fill="#facc15" stroke="#92400e" stroke-width="1.5"/></g>
    <g class="act act-ollie-shell act-shell-2"><rect x="98" y="90" width="10" height="5.5" rx="2.4" fill="#fde047" stroke="#92400e" stroke-width="1.5"/></g>
    </g>
    ${homeSpark(28, 52, 9, '#fde047')}${homeSpark(172, 140, 8, '#f7b8d2', 'hs2')}${homeSpark(34, 178, 7, '#fde047', 'hs3')}
    </svg>`;
  }

  // 珊珊：公主裙施魔法（長髮波浪、層次裙襬）
  function shanHomeSvg(uid) {
    return `<svg viewBox="0 0 200 240" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="sGown${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdeef6"/><stop offset=".45" stop-color="#f59ac2"/><stop offset="1" stop-color="#d96aa5"/></linearGradient>
      <linearGradient id="sSkin${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9d2"/><stop offset="1" stop-color="#f4c49b"/></linearGradient>
      <linearGradient id="sGold${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fdeec0"/><stop offset="1" stop-color="#dda44e"/></linearGradient>
      <linearGradient id="sHair${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a2c3a"/><stop offset="1" stop-color="#1d1420"/></linearGradient>
    </defs>
    <ellipse cx="100" cy="231" rx="66" ry="8" fill="#0f172a" opacity=".32"/>
    <path d="M76,34 Q52,86 58,150 Q66,166 78,152 Q70,96 82,52Z" fill="url(#sHair${uid})" ${HOME_INK}/>
    <path d="M124,34 Q148,86 142,150 Q134,166 122,152 Q130,96 118,52Z" fill="url(#sHair${uid})" ${HOME_INK}/>
    <path d="M68,70 Q62,112 66,144 M132,70 Q138,112 134,144" fill="none" stroke="rgba(255,190,220,.35)" stroke-width="3.4" stroke-linecap="round"/>
    <g class="act act-shan-skirt">
      <path d="M82,118 Q44,158 36,222 Q68,236 100,228 Q132,236 164,222 Q156,158 118,118 Q100,128 82,118Z" fill="url(#sGown${uid})" ${HOME_INK}/>
      <path d="M104,122 Q140,162 152,218 Q126,230 100,226 Q112,170 104,122Z" fill="rgba(160,70,110,.14)"/>
      <path d="M62,168 Q100,186 138,168 Q150,196 154,216 Q100,232 46,216 Q50,196 62,168Z" fill="#fbcfe8" opacity=".55"/>
      <path d="M84,126 Q74,176 66,220 M100,130 V226 M116,126 Q126,176 134,220" fill="none" stroke="rgba(190,100,140,.4)" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M48,218 Q64,208 78,218 Q92,208 106,218 Q122,208 136,218 Q148,210 156,218 Q150,232 100,232 Q50,232 44,218Z" fill="#fff5fa" ${HOME_INK}/>
      <circle cx="70" cy="186" r="3.2" fill="#fff"/><circle cx="100" cy="198" r="3.8" fill="#fde047"/><circle cx="130" cy="186" r="3.2" fill="#fff"/>
      <circle cx="84" cy="212" r="2.8" fill="#fde047"/><circle cx="116" cy="212" r="2.8" fill="#fff"/>
    </g>
    <path d="M78,86 Q100,76 122,86 L118,122 Q100,130 82,122Z" fill="#ee7fb0" ${HOME_INK}/>
    <path d="M82,88 Q100,100 118,88 L116,100 Q100,110 84,100Z" fill="#fde7f3"/>
    <path d="M86,116 Q100,108 114,116 L112,128 Q100,122 88,128Z" fill="#f0768f" ${HOME_INK}/>
    <circle cx="100" cy="120" r="5.5" fill="#fde047" ${HOME_INK}/>
    <circle cx="66" cy="94" r="15" fill="#f9a8d4" ${HOME_INK}/>
    <circle cx="134" cy="94" r="15" fill="#f9a8d4" ${HOME_INK}/>
    <path d="M62,104 Q48,126 58,142 L72,134 Q66,120 72,108Z" fill="#f4c49b" ${HOME_INK}/>
    <circle cx="62" cy="141" r="8" fill="#f4c49b" ${HOME_INK}/>
    <path d="M138,104 Q152,118 146,136 L132,128 Q138,116 130,108Z" fill="#f4c49b" ${HOME_INK}/>
    <circle cx="144" cy="134" r="8" fill="#f4c49b" ${HOME_INK}/>
    <path d="M94,76 h12 l-2,12 h-8Z" fill="#eeb287"/>
    ${homeFace(100, 50, `url(#sSkin${uid})`, '#fb7185')}
    <path d="M72,44 Q68,10 100,8 Q132,10 128,44 L117,28 L109,42 L100,26 L91,42 L83,28Z" fill="url(#sHair${uid})" ${HOME_INK}/>
    <path d="M82,22 Q96,13 112,19" fill="none" stroke="rgba(255,190,220,.5)" stroke-width="3" stroke-linecap="round"/>
    <path d="M80,16 L85,0 L95,11 L100,-4 L105,11 L115,0 L120,16 Q100,22 80,16Z" fill="url(#sGold${uid})" ${HOME_INK} transform="translate(0 6)"/>
    <circle cx="100" cy="15" r="4.4" fill="#f0768f" ${HOME_INK}/>
    <circle cx="86" cy="17" r="3.2" fill="#8fc7e8" ${HOME_INK}/><circle cx="114" cy="17" r="3.2" fill="#8fc7e8" ${HOME_INK}/>
    <path d="M84,48 Q89,45 94,47 M106,47 Q111,45 116,48" fill="none" stroke="#3a2230" stroke-width="2.5" stroke-linecap="round"/>
    <ellipse cx="89" cy="54" rx="3.6" ry="5" fill="#2a1626"/><ellipse cx="111" cy="54" rx="3.6" ry="5" fill="#2a1626"/>
    <circle cx="87.8" cy="52" r="1.5" fill="#fff"/><circle cx="109.8" cy="52" r="1.5" fill="#fff"/>
    <path d="M83,50 l-4,-3 M117,50 l4,-3" stroke="#2a1626" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M93,66 Q100,72 107,66 Q100,69.5 93,66Z" fill="#fff" stroke="#9a4a35" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M86,78 Q100,88 114,78" fill="none" stroke="#facc15" stroke-width="3.4" stroke-linecap="round"/>
    <polygon points="100,84 106,91 100,100 94,91" fill="#8fc7e8" ${HOME_INK}/>
    <ellipse class="act act-shan-ring" cx="100" cy="228" rx="62" ry="10" fill="none" stroke="#f7b8d2" stroke-width="4"/>
    <g class="act act-shan-wand">
      <line x1="144" y1="134" x2="168" y2="84" stroke="#b45309" stroke-width="6" stroke-linecap="round"/>
      <polygon points="171,52 176.5,68 193,68.5 180,78 184.5,94 171,85 157.5,94 162,78 149,68.5 165.5,68" fill="#fde047" ${HOME_INK}/>
      <circle cx="171" cy="74" r="4" fill="#fff7cc"/>
    </g>
    <path class="act act-shan-particle act-particle-1" d="M158,44 q4.5,-8 10,0 q5.5,-8 10,0 q0,9 -10,14 q-10,-5 -10,-14Z" fill="#fb7185" stroke="#9f1239" stroke-width="1.6"/>
    <polygon class="act act-shan-particle act-particle-2" points="146,72 148.8,79 156,79 150.4,83.4 152.4,90 146,85.8 139.6,90 141.6,83.4 136,79 143.2,79" fill="#fde047" stroke="#d97706" stroke-width="1.4" stroke-linejoin="round"/>
    <path class="act act-shan-particle act-particle-3" d="M124,36 q4,-7 9,0 q5,-7 9,0 q0,8 -9,12 q-9,-4 -9,-12Z" fill="#f9a8d4" stroke="#be185d" stroke-width="1.5"/>
    <circle class="act act-shan-particle act-particle-4" cx="176" cy="112" r="4.4" fill="#fde047" stroke="#d97706" stroke-width="1.4"/>
    ${homeSpark(30, 70, 8, '#f7b8d2')}${homeSpark(34, 150, 7, '#fde047', 'hs2')}${homeSpark(170, 168, 8, '#f7b8d2', 'hs3')}
    </svg>`;
  }

  // Vic：深藍 hoodie＋灰褲，黑橘蛇板
  function vicHomeSvg(uid) {
    return `<svg viewBox="0 0 200 240" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="vHoodie${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5b8fdd"/><stop offset=".55" stop-color="#3a68bd"/><stop offset="1" stop-color="#274a86"/></linearGradient>
      <linearGradient id="vSkin${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe0ba"/><stop offset="1" stop-color="#eda873"/></linearGradient>
    </defs>
    <ellipse cx="102" cy="232" rx="74" ry="8" fill="#0f172a" opacity=".32"/>
    <path class="act act-vic-speed" d="M8,104 h36 M4,128 h44 M12,152 h32" stroke="#fb923c" stroke-width="5.5" stroke-linecap="round" opacity=".85"/>
    <g class="act act-vic-board">
      <rect x="80" y="216" width="44" height="8" rx="4" fill="#141922" ${HOME_INK}/>
      <path d="M80,220 h44" stroke="#f97316" stroke-width="3.4"/>
      <g transform="rotate(-5 52 216)">
        <path d="M20,209 Q17,222 38,224 L72,224 Q82,224 80,214 Q78,206 62,206 L38,206 Q23,206 20,209Z" fill="#141922" ${HOME_INK}/>
        <path d="M28,213 Q50,208 74,213" fill="none" stroke="#f97316" stroke-width="5" stroke-linecap="round"/>
        <circle cx="52" cy="215" r="4.6" fill="#f97316"/>
      </g>
      <g transform="rotate(5 152 216)">
        <path d="M122,206 L166,206 Q180,206 180,215 Q180,224 166,224 L126,224 Q116,224 118,214 Q119,207 122,206Z" fill="#141922" ${HOME_INK}/>
        <path d="M128,213 Q152,208 174,213" fill="none" stroke="#f97316" stroke-width="5" stroke-linecap="round"/>
        <circle cx="152" cy="215" r="4.6" fill="#f97316"/>
      </g>
      <g class="act act-vic-wheel act-wheel-front"><circle cx="42" cy="229" r="7.5" fill="#f97316" ${HOME_INK}/><path d="M42,222 v14 M35,229 h14" stroke="#7c2d12" stroke-width="2.4" stroke-linecap="round"/><circle cx="42" cy="229" r="2.8" fill="#141922"/></g>
      <g class="act act-vic-wheel act-wheel-back"><circle cx="162" cy="229" r="7.5" fill="#f97316" ${HOME_INK}/><path d="M162,222 v14 M155,229 h14" stroke="#7c2d12" stroke-width="2.4" stroke-linecap="round"/><circle cx="162" cy="229" r="2.8" fill="#141922"/></g>
    </g>
    <g class="act act-vic-body">
    <path d="M84,150 L64,196 L82,202 L96,162Z" fill="#7a828f" ${HOME_INK}/>
    <path d="M112,150 L136,190 L152,180 L126,144Z" fill="#565e6b" ${HOME_INK}/>
    <path d="M56,194 L86,198 L86,210 L54,208 Q52,198 56,194Z" fill="#141922" ${HOME_INK}/>
    <path d="M130,184 L158,176 L162,188 L134,196 Q129,189 130,184Z" fill="#141922" ${HOME_INK}/>
    <path d="M56,204 h29 M134,191 l26,-7" stroke="#f97316" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M72,76 Q100,58 128,76 L122,100 Q100,86 78,100Z" fill="#2c4a80" ${HOME_INK}/>
    <path d="M82,78 Q100,67 118,78" fill="none" stroke="#a8c8f0" stroke-width="3.6" stroke-linecap="round"/>
    <g transform="rotate(-4 100 116)">
      <path d="M70,84 Q100,72 130,84 L124,156 Q100,164 76,156Z" fill="url(#vHoodie${uid})" ${HOME_INK}/>
      <path d="M106,78 L124,156 Q112,161 100,162 L97,82Z" fill="rgba(20,40,90,.2)"/>
      <path d="M78,92 Q84,122 80,150" fill="none" stroke="rgba(160,200,255,.55)" stroke-width="4" stroke-linecap="round"/>
      <path d="M84,82 Q100,94 116,82 L111,72 Q100,81 89,72Z" fill="#24406e" ${HOME_INK}/>
      <path d="M91,90 v17 M109,90 v17" stroke="#f8fafc" stroke-width="3.8" stroke-linecap="round"/>
      <circle cx="91" cy="109" r="3.4" fill="#f97316" ${HOME_INK}/><circle cx="109" cy="109" r="3.4" fill="#f97316" ${HOME_INK}/>
      <polygon points="100,96 107,104 100,112 93,104" fill="#8fc7e8" ${HOME_INK}/>
      <path d="M78,128 h44 l-7,22 H85Z" fill="#2c4a80" ${HOME_INK}/>
      <path d="M78,128 l9,9 M122,128 l-9,9" stroke="#1d335c" stroke-width="3.2" stroke-linecap="round"/>
      <rect x="75" y="152" width="50" height="8" rx="3" fill="#24406e" ${HOME_INK}/>
      <path d="M84,152 v8 M94,152 v8 M104,152 v8 M114,152 v8" stroke="#5b7fb8" stroke-width="2.4"/>
    </g>
    <path d="M72,88 Q42,78 28,52 L43,44 Q54,64 78,72Z" fill="#3a68bd" ${HOME_INK}/>
    <path d="M34,50 l11,-6 6,9 -11,6Z" fill="#f97316" ${HOME_INK}/>
    <circle cx="32" cy="47" r="9" fill="#eda873" ${HOME_INK}/>
    <path d="M128,86 Q156,94 170,68 L156,59 Q146,78 124,72Z" fill="#3a68bd" ${HOME_INK}/>
    <path d="M157,64 l11,7 -6,10 -11,-7Z" fill="#f97316" ${HOME_INK}/>
    <circle cx="166" cy="65" r="9" fill="#eda873" ${HOME_INK}/>
    <path d="M94,72 h12 l-2,12 h-8Z" fill="#e09a63"/>
    ${homeFace(100, 48, `url(#vSkin${uid})`, '#fb923c')}
    <path d="M72,42 Q67,8 100,6 Q133,8 128,42 L117,26 L109,40 L100,24 L91,40 L83,26Z" fill="#2e3442" ${HOME_INK}/>
    <path d="M86,17 l7,-4 M100,14 l7,-3" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M84,46 Q89,43 94,45 M106,45 Q111,43 116,46" fill="none" stroke="#191d26" stroke-width="2.7" stroke-linecap="round"/>
    <ellipse cx="89" cy="52" rx="3.6" ry="4.8" fill="#1c1a2e"/><ellipse cx="111" cy="52" rx="3.6" ry="4.8" fill="#1c1a2e"/>
    <circle cx="87.8" cy="50" r="1.4" fill="#fff"/><circle cx="109.8" cy="50" r="1.4" fill="#fff"/>
    <path d="M93,64 Q101,70 108,63" fill="none" stroke="#8f4c33" stroke-width="3" stroke-linecap="round"/>
    </g>
    ${homeSpark(182, 122, 8, '#f5b07a')}${homeSpark(24, 76, 7, '#a8c8f0', 'hs2')}
    </svg>`;
  }

  // 54088：超帥老爹（銀髮油頭、墨鏡、西裝紳士、抱胸）
  function dadHomeSvg(uid) {
    return `<svg viewBox="0 0 200 240" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="dSuit${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#55657f"/><stop offset=".55" stop-color="#3a4763"/><stop offset="1" stop-color="#28334a"/></linearGradient>
      <linearGradient id="dSkin${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6c79b"/><stop offset="1" stop-color="#d99668"/></linearGradient>
      <linearGradient id="dSilver${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8fafc"/><stop offset=".55" stop-color="#c3ccd9"/><stop offset="1" stop-color="#7d8aa0"/></linearGradient>
      <linearGradient id="dGold${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fdeec0"/><stop offset="1" stop-color="#c99a52"/></linearGradient>
    </defs>
    <ellipse cx="100" cy="231" rx="58" ry="8" fill="#0f172a" opacity=".34"/>
    <path d="M80,152 L76,216 L94,217 L98,164Z" fill="#1b2334" ${HOME_INK}/>
    <path d="M104,164 L110,217 L128,216 L122,152Z" fill="#121a2a" ${HOME_INK}/>
    <path d="M82,164 L79,210 M114,164 L120,210" stroke="rgba(255,255,255,.16)" stroke-width="3" stroke-linecap="round"/>
    <path d="M68,216 Q86,210 96,216 L98,228 Q80,232 66,228 Q64,220 68,216Z" fill="#2a1a12" ${HOME_INK}/>
    <path d="M104,216 Q124,210 134,216 L136,228 Q118,232 104,228 Q102,220 104,216Z" fill="#2a1a12" ${HOME_INK}/>
    <path d="M70,222 h26 M106,222 h28" stroke="#d6a05a" stroke-width="3" stroke-linecap="round"/>
    <!-- 西裝上身 -->
    <path d="M66,84 Q100,70 134,84 L128,158 Q100,166 72,158Z" fill="url(#dSuit${uid})" ${HOME_INK}/>
    <path d="M108,76 L128,158 Q114,163 100,164 L97,80Z" fill="rgba(0,0,0,.26)"/>
    <path d="M84,80 L100,118 L116,80 L106,76 L100,90 L94,76Z" fill="#f8fafc"/>
    <polygon points="100,88 94,100 100,132 106,100" fill="#a34a5c" ${HOME_INK}/>
    <circle cx="100" cy="86" r="4.6" fill="#b45a6c" ${HOME_INK}/>
    <path d="M66,84 L88,78 L78,116 L64,104Z" fill="#44526e" ${HOME_INK}/>
    <path d="M134,84 L112,78 L122,116 L136,104Z" fill="#44526e" ${HOME_INK}/>
    <path d="M118,104 l14,-4 -3,11 h-10Z" fill="#e88aa0" ${HOME_INK}/>
    <circle cx="82" cy="140" r="3.4" fill="url(#dGold${uid})" ${HOME_INK}/>
    <!-- 抱胸雙臂＋金錶 -->
    <path d="M68,92 Q50,124 74,142 L88,128 Q72,116 80,96Z" fill="#3a4763" ${HOME_INK}/>
    <path d="M132,92 Q150,124 126,142 L112,128 Q128,116 120,96Z" fill="#3a4763" ${HOME_INK}/>
    <path d="M66,132 Q100,118 134,130 L130,146 Q100,134 70,148Z" fill="#44526e" ${HOME_INK}/>
    <path d="M134,122 Q100,136 66,124 L70,140 Q100,150 130,138Z" fill="#4d5d7c" ${HOME_INK}/>
    <circle cx="72" cy="131" r="9" fill="#d99668" ${HOME_INK}/>
    <circle cx="128" cy="131" r="9" fill="#d99668" ${HOME_INK}/>
    <rect x="116" y="120" width="17" height="14" rx="4" fill="url(#dGold${uid})" ${HOME_INK} transform="rotate(14 124 127)"/>
    <circle cx="124.5" cy="127" r="5" fill="#fffbeb" stroke="#92400e" stroke-width="1.8"/>
    <path d="M124.5,127 v-3.6 M124.5,127 h3" stroke="#92400e" stroke-width="1.7" stroke-linecap="round"/>
    <path d="M94,74 h12 l-2,12 h-8Z" fill="#c98554"/>
    ${homeFace(100, 50, `url(#dSkin${uid})`, 'rgba(251,113,133,.0)')}
    <!-- 銀髮油頭 -->
    <path d="M71,44 Q64,6 104,4 Q136,8 129,42 Q120,20 94,22 Q77,24 71,44Z" fill="url(#dSilver${uid})" ${HOME_INK}/>
    <path d="M80,24 Q100,10 120,20 M84,32 Q102,20 118,28" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M78,36 Q88,24 104,24" fill="none" stroke="rgba(90,105,130,.55)" stroke-width="2.6" stroke-linecap="round"/>
    <!-- 墨鏡＋反光掃過 -->
    <path d="M72,48 L96,48 L93,62 Q82,67 75,60Z" fill="#0b1120" ${HOME_INK}/>
    <path d="M104,48 L128,48 L125,60 Q118,67 107,62Z" fill="#0b1120" ${HOME_INK}/>
    <path d="M96,52 h8" stroke="#d6a05a" stroke-width="4" stroke-linecap="round"/>
    <clipPath id="dLens${uid}"><path d="M72,48 L96,48 L93,62 Q82,67 75,60Z M104,48 L128,48 L125,60 Q118,67 107,62Z"/></clipPath>
    <g clip-path="url(#dLens${uid})"><polygon class="act act-dad-shine" points="66,44 78,44 66,68 56,68" fill="rgba(165,243,252,.85)"/></g>
    <path d="M92,72 Q100,76 108,71" fill="none" stroke="#7c3f28" stroke-width="3.2" stroke-linecap="round"/>
    ${homeSpark(34, 70, 8, '#fde047')}${homeSpark(168, 88, 8, '#d7e3f2', 'hs2')}${homeSpark(160, 168, 7, '#fde047', 'hs3')}
    </svg>`;
  }

  // administrator：金色齒輪（中心鑰匙孔，選中時旋轉）
  function gearHomeSvg(uid) {
    const teeth = Array.from({ length: 12 }, (_, i) =>
      `<rect x="90" y="26" width="20" height="30" rx="6" transform="rotate(${i * 30} 100 118)"/>`).join('');
    return `<svg viewBox="0 0 200 240" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <radialGradient id="gGold${uid}" cx=".38" cy=".32" r=".95"><stop offset="0" stop-color="#fdeed0"/><stop offset=".45" stop-color="#f0cd82"/><stop offset=".8" stop-color="#dda95c"/><stop offset="1" stop-color="#bd8a42"/></radialGradient>
      <radialGradient id="gCore${uid}" cx=".4" cy=".35" r=".9"><stop offset="0" stop-color="#3d4e6e"/><stop offset="1" stop-color="#24334d"/></radialGradient>
    </defs>
    <ellipse cx="100" cy="214" rx="58" ry="8" fill="#0f172a" opacity=".34"/>
    <circle cx="100" cy="118" r="86" fill="none" stroke="rgba(240,220,170,.4)" stroke-width="2.4" stroke-dasharray="4 9"/>
    <g class="act act-gear-spin">
      <g fill="url(#gGold${uid})" stroke="rgba(120,85,40,.5)" stroke-width="3" stroke-linejoin="round">${teeth}</g>
      <circle cx="100" cy="118" r="72" fill="url(#gGold${uid})" stroke="rgba(120,85,40,.5)" stroke-width="3.4"/>
      <circle cx="100" cy="118" r="72" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="3" stroke-dasharray="70 382" stroke-linecap="round" transform="rotate(-50 100 118)"/>
      <circle cx="100" cy="118" r="54" fill="none" stroke="rgba(150,110,60,.45)" stroke-width="3"/>
      ${[0,60,120,180,240,300].map(a => {
        const rad = a * Math.PI / 180, x = (100 + 63 * Math.cos(rad)).toFixed(1), y = (118 + 63 * Math.sin(rad)).toFixed(1);
        return `<circle cx="${x}" cy="${y}" r="5.5" fill="#fff3b0" stroke="rgba(150,110,60,.55)" stroke-width="2.2"/>`;
      }).join('')}
      <circle cx="100" cy="118" r="40" fill="url(#gCore${uid})" stroke="#eec987" stroke-width="4"/>
    </g>
    <!-- 鑰匙孔（不跟著轉，永遠正向） -->
    <circle cx="100" cy="106" r="13" fill="#fde68a"/>
    <path d="M93,114 L107,114 L112,146 Q100,152 88,146Z" fill="#fde68a"/>
    <circle cx="95" cy="101" r="4" fill="#fffbeb" opacity=".9"/>
    <polygon points="100,58 104,68 114,68 106,74 109,84 100,78 91,84 94,74 86,68 96,68" fill="#fff3b0" stroke="rgba(150,110,60,.5)" stroke-width="1.8" stroke-linejoin="round" opacity=".95"/>
    ${homeSpark(28, 56, 9, '#fde047')}${homeSpark(174, 66, 8, '#eec987', 'hs2')}${homeSpark(168, 178, 7, '#fde047', 'hs3')}
    </svg>`;
  }

  let playerCarouselIndex = 0; // 記住選中的人物（回首頁不跳回第一位）
  function buildPlayerCarousel(entries) {
    const N = entries.length;
    let cur = ((playerCarouselIndex % N) + N) % N;
    const wrapOffset = d => ((d % N) + N + Math.floor(N / 2)) % N - Math.floor(N / 2);
    const $wrap = el('div', {
      class: 'player-carousel-wrap', role: 'group',
      'aria-label': '選擇玩家，左右滑動或點兩邊的人物切換，點中間的人物'
    });
    const $live = el('div', { class: 'carousel-live', 'aria-live': 'polite' });
    let suppressClickUntil = 0;

    const slides = entries.map((en, i) => {
      const $slide = el('div', {
        class: `player-slide ${en.cls}`, 'data-player': en.id, 'data-index': i,
        tabindex: '-1', role: 'button', 'aria-label': en.aria
      });
      $slide.innerHTML = `
        <div class="player-slide-stage" aria-hidden="true">
          <div class="player-spotlight"></div>
          <div class="player-spot-floor"></div>
          <div class="player-slide-art">${en.art}</div>
        </div>
        <div class="player-slide-label" aria-hidden="true">
          <div class="player-slide-name" style="border-color:${en.accent}">${en.name}</div>
          ${en.badge ? `<div class="player-slide-badge">${en.badge}</div>` : ''}
        </div>`;
      $slide.addEventListener('click', () => {
        if (Date.now() < suppressClickUntil) return;
        const off = wrapOffset(i - cur);
        if (off === 0) en.onEnter();
        else if (off === -1 || off === 1) go(cur + off);
      });
      $slide.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $slide.click(); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
      });
      return $slide;
    });

    const dots = entries.map((en, i) => el('button', {
      type: 'button', class: 'carousel-dot', 'aria-label': `選${en.speakName}`,
      onclick: () => go(i)
    }));
    const $prev = el('button', {
      type: 'button', class: 'carousel-arrow carousel-arrow-prev',
      'aria-label': '上一位', onclick: () => go(cur - 1)
    }, '◀');
    const $next = el('button', {
      type: 'button', class: 'carousel-arrow carousel-arrow-next',
      'aria-label': '下一位', onclick: () => go(cur + 1)
    }, '▶');

    function render() {
      slides.forEach(($slide, i) => {
        const off = wrapOffset(i - cur);
        const abs = Math.abs(off);
        const scale = abs === 0 ? 1 : (abs === 1 ? 0.48 : 0.36);
        $slide.style.transform =
          `translateX(calc(-50% + ${off * 78}% + var(--drag, 0px))) scale(${scale})`;
        $slide.style.opacity = abs === 0 ? '1' : (abs === 1 ? '0.38' : '0');
        $slide.style.zIndex = String(10 - abs);
        $slide.style.pointerEvents = abs > 1 ? 'none' : 'auto';
        $slide.classList.toggle('is-center', off === 0);
        $slide.setAttribute('tabindex', off === 0 ? '0' : '-1');
        if (abs > 1) $slide.setAttribute('aria-hidden', 'true');
        else $slide.removeAttribute('aria-hidden');
      });
      dots.forEach(($d, i) => $d.classList.toggle('on', i === cur));
      $live.textContent = entries[cur].name;
    }

    function go(idx) {
      const next = ((idx % N) + N) % N;
      if (next === cur) { render(); return; }
      cur = next;
      playerCarouselIndex = cur;
      render();
      // 切換就唸名字，Ollie 自己選也聽得懂
      try {
        const en = entries[cur];
        if (en.speakLang === 'en') speakEn(en.speakName); else speak(en.speakName);
      } catch (_) { /* 唸不出來不報錯 */ }
    }

    let dragId = null, dragX = 0, dragY = 0, dragDX = 0, dragging = false;
    $wrap.addEventListener('pointerdown', e => {
      if (e.target.closest('.carousel-arrow, .carousel-dot')) return;
      dragId = e.pointerId; dragX = e.clientX; dragY = e.clientY; dragDX = 0; dragging = false;
    });
    $wrap.addEventListener('pointermove', e => {
      if (dragId === null || e.pointerId !== dragId) return;
      const dx = e.clientX - dragX, dy = e.clientY - dragY;
      if (!dragging) {
        if (Math.abs(dx) < 10 || Math.abs(dx) <= Math.abs(dy)) return;
        dragging = true;
        $wrap.classList.add('dragging');
        try { $wrap.setPointerCapture(dragId); } catch (_) { /* 不支援就忽略 */ }
      }
      dragDX = dx;
      $wrap.style.setProperty('--drag', `${dx}px`);
    });
    const endDrag = e => {
      if (dragId === null || (e.pointerId !== undefined && e.pointerId !== dragId)) return;
      const wasDragging = dragging, dx = dragDX;
      dragId = null; dragging = false; dragDX = 0;
      $wrap.classList.remove('dragging');
      $wrap.style.setProperty('--drag', '0px');
      if (wasDragging) {
        suppressClickUntil = Date.now() + 350;
        if (dx <= -48) go(cur + 1);
        else if (dx >= 48) go(cur - 1);
        else render();
      }
    };
    $wrap.addEventListener('pointerup', endDrag);
    $wrap.addEventListener('pointercancel', endDrag);

    $wrap.append(...slides, $prev, $next,
      el('div', { class: 'carousel-dots' }, dots), $live);
    render();
    return $wrap;
  }

  function showHome() {
    state.level = null;
    if (window.Rewards && Rewards.syncAdminConfig) Rewards.syncAdminConfig();

    const mons = window.MONSTERS || [];
    const bossPool = mons.filter(m => m.tier >= 4);
    const featured = (bossPool.length ? bossPool : mons)[rand(0, Math.max(0, (bossPool.length ? bossPool : mons).length - 1))];
    const bossSrc = featured && window.getMonsterImgSrc ? window.getMonsterImgSrc(featured) : 'img/monsters/fire-dragon.svg?v=24';

    const embers = [12, 26, 42, 58, 74, 88].map((leftPct, i) => {
      const em = el('span', { class: 'home-ember' });
      em.style.left = `${leftPct}%`;
      em.style.animationDelay = `${(i * 0.55).toFixed(2)}s`;
      return em;
    });

    const pool = bossPool.length ? bossPool : mons;
    const foes = [0, 1, 2].map(k => pool.length ? pool[(pool.indexOf(featured) + k * 3) % pool.length] : null);
    const foeSrc = m => (m && window.getMonsterImgSrc) ? window.getMonsterImgSrc(m) : 'img/monsters/fire-dragon.svg?v=24';
    // 手遊風 logo 標記：漸層圓角方塊＋小島與星（v189 拿掉 RPG 紋章盾）
    const crestSvg = `<svg viewBox="0 0 120 104" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs><linearGradient id="crestBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7db8e8"/><stop offset=".55" stop-color="#8b9fe8"/><stop offset="1" stop-color="#b48fd6"/></linearGradient>
      <linearGradient id="crestIsle" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8dcb0"/><stop offset="1" stop-color="#6fbc7e"/></linearGradient></defs>
      <rect x="14" y="6" width="92" height="92" rx="26" fill="url(#crestBg)"/>
      <rect x="14" y="6" width="92" height="92" rx="26" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="3"/>
      <path d="M22,74 Q60,60 98,74 Q92,88 60,88 Q28,88 22,74Z" fill="#f2e2b8"/>
      <path d="M34,72 Q44,44 60,40 Q76,44 86,72 Q60,62 34,72Z" fill="url(#crestIsle)"/>
      <path d="M60,40 Q54,56 52,70 M60,40 Q67,54 69,70" fill="none" stroke="rgba(70,130,80,.5)" stroke-width="3" stroke-linecap="round"/>
      <polygon points="60,12 63.4,21 72.5,21.4 65.4,27 67.8,36 60,30.8 52.2,36 54.6,27 47.5,21.4 56.6,21" fill="#fff3c4"/>
      <circle cx="32" cy="30" r="3.4" fill="rgba(255,255,255,.85)"/><circle cx="90" cy="38" r="2.8" fill="rgba(255,255,255,.7)"/>
    </svg>`;
    const $heroStage = el('div', { class: 'home-hero-stage home-battle-stage' },
      el('div', { class: 'home-stage-stars' }),
      ...embers,
      el('div', { class: 'home-battle-side home-battle-heroes' },
        el('div', { class: 'home-squad' },
          el('div', { class: 'home-hero-ico h1', html: homeAvatarSvg('Ollie', 'Banner') }),
          el('div', { class: 'home-hero-ico h2', html: homeAvatarSvg('珊珊', 'Banner') }),
          el('div', { class: 'home-hero-ico h3', html: homeAvatarSvg('Vic', 'Banner') })
        ),
        el('div', { class: 'home-fx home-fx-tracer', html: '<i></i><i></i><i></i>' }),
        el('div', { class: 'home-fx home-fx-stars', html: '<i>✦</i><i>★</i><i>✦</i>' }),
        el('div', { class: 'home-fx home-fx-speed', html: '<i></i><i></i>' })
      ),
      el('div', { class: 'home-center-banner' },
        el('div', { class: 'home-crest', html: crestSvg }),
        el('div', { class: 'home-banner-title' }, '方塊冒險島'),
        el('div', { class: 'home-banner-sub' }, '100 隻怪獸等你來挑戰！'),
        el('div', { class: 'home-clash', html: '<i>✦</i><i>💥</i><i>✦</i>' })
      ),
      el('div', { class: 'home-battle-side home-battle-foes' },
        el('div', { class: 'home-foes' },
          ...foes.map((m, k) => el('div', { class: `home-foe f${k + 1}` },
            el('img', { src: foeSrc(m), alt: m ? m.zh : '怪獸' })))
        ),
        el('div', { class: 'home-fx home-fx-fire', html: '<i>🔥</i><i>🔥</i>' }),
        el('div', { class: 'home-fx home-fx-bolt', html: '<i>⚡</i><i>⚡</i>' }),
        el('div', { class: 'home-fx home-fx-claw', html: '<i></i><i></i><i></i>' })
      )
    );

    const $playerCarousel = buildPlayerCarousel([
      { id: 'ollie', cls: 'c-pink', name: "Ollie", speakName: 'Ollie', speakLang: 'en', accent: '#f27bb0',
        aria: "Ollie", art: homeAvatarSvg('Ollie', 'Card'),
        onEnter: () => { state.testMode = false; showLevel('k'); } },
      { id: 'shan', cls: 'c-orange', name: "珊珊", speakName: '珊珊', accent: '#f5a8c4',
        aria: "珊珊", art: homeAvatarSvg('珊珊', 'Card'),
        onEnter: () => { state.testMode = false; showLevel('g12'); } },
      { id: 'vic', cls: 'c-blue', name: "Vic", speakName: 'Vic', speakLang: 'en', accent: '#7db8e8',
        aria: "Vic", art: homeAvatarSvg('Vic', 'Card'),
        onEnter: () => { state.testMode = false; showLevel('g3'); } },
      { id: 'test54088', cls: 'c-green', name: '54088', speakName: '五四零八八', accent: '#d9b380',
        aria: '54088 測試模式', art: dadHomeSvg('Card'),
        onEnter: () => { state.testMode = true; showLevel('g3'); } },
      { id: 'admin', cls: 'c-purple', name: "administrator", speakName: 'administrator', speakLang: 'en', accent: '#e8c476',
        aria: "administrator 管理員登入", art: gearHomeSvg('Card'),
        onEnter: promptAdminLogin }
    ]);

    setScreen([
      $heroStage,
      $playerCarousel
    ], { showHome: false, screen: 'home' });
  }

  function showCooldownModal(gameName, waitMin) {
    sfx('bad');
    const backdrop = el('div', { class: 'modal-backdrop' },
      el('div', { class: 'modal-box', onclick: (e) => e.stopPropagation() },
        el('div', { style: 'font-size:3.2rem' }, '⏳'),
        el('h3', { class: 'modal-title' }, '這個遊戲先休息一下喔！'),
        el('div', { style: 'font-size:1.05rem;font-weight:800;color:#3a4660;line-height:1.6' },
          `「${gameName}」這 1 小時已經玩滿 5 次囉！\n大約再等 ${waitMin} 分鐘就可以再玩，先去挑戰別的遊戲吧！`),
        el('button', {
          class: 'action-btn c-blue',
          onclick: () => backdrop.remove()
        }, '👍 我知道了')
      )
    );
    backdrop.addEventListener('click', () => backdrop.remove());
    document.body.appendChild(backdrop);
  }

  function showRestLockScreen(player, waitMin, totalUsed, totalLimit) {
    const $tips = el('div', { class: 'rest-tips' },
      el('div', { class: 'rest-tip-item' }, '💧 喝一杯水'),
      el('div', { class: 'rest-tip-item' }, '🌳 看看遠方綠葉'),
      el('div', { class: 'rest-tip-item' }, '🤸 起來伸懶腰'),
      el('div', { class: 'rest-tip-item' }, '📖 翻翻喜歡的故事書')
    );
    const $box = el('div', { class: 'rest-lock-card' },
      el('div', { class: 'rest-lock-emoji' }, '😴👀🌙'),
      el('h2', { class: 'rest-lock-title' }, `${player}，你已經玩太久囉！`),
      el('p', { class: 'rest-lock-desc' },
        `1 小時內已經完成 ${totalUsed} / ${totalLimit} 次遊戲，眼睛和小腦袋需要充充電啦！`),
      el('div', { class: 'rest-lock-timer' }, `⏳ 暫停開放中・約 ${waitMin} 分鐘後再來玩！`),
      $tips,
      el('div', { class: 'rest-lock-actions' },
        el('button', { class: 'action-btn c-blue', onclick: showHome }, '🏠 回首頁選其他人'),
        el('button', { class: 'action-btn c-orange', onclick: () => window.Rewards && Rewards.showHub(player) }, '🎁 查看我的獎勵')
      )
    );
    setScreen([$box], { title: '😴 休息時間到囉', screen: 'level' });
  }

  function launchGame(key, name) {
    if (!state.testMode) {
      if (window.Rewards && Rewards.getTotalPlayStatus) {
        const ts = Rewards.getTotalPlayStatus(currentPlayer());
        if (ts.locked) {
          showRestLockScreen(currentPlayer(), ts.waitMin, ts.totalUsed, ts.totalLimit);
          return;
        }
      }
      if (window.Rewards && Rewards.getPlayStatus) {
        const st = Rewards.getPlayStatus(currentPlayer(), key);
        if (st.remaining <= 0) {
          showCooldownModal(name, st.waitMin);
          return;
        }
      }
    }
    state.currentGameKey = key;
    state.currentGameName = name;
    state.currentIsland = findIslandForKey(key);
    App.games[key].start();
  }

  /* ---------- 🗺️ 五大主題島嶼定義 ---------- */
  const ISLANDS = [
    {
      id: 'math', emoji: '🌋', name: '數學火山',
      desc: '算式挑戰、應用題、分數披薩與直式計算，邊玩邊練心算。適合喜歡數字、想挑戰速度的人！',
      cls: 'isl-math', accent: '#e8835a',
      keys: ['timed', 'cards', 'connect', 'snake', 'fruitNinja', 'catchMath', 'whackMath', 'trenchBug', 'mathRace', 'scaleMath', 'wordProblem', 'fractionPizza', 'columnMath']
    },
    {
      id: 'idiom', emoji: '🎋', name: '語文竹林',
      desc: '成語填空、注音青蛙、部首賽車與閱讀小偵探。適合喜歡聽故事、認字闖關的人！',
      cls: 'isl-idiom', accent: '#5aa873',
      keys: ['meaning', 'blank', 'frogRiver', 'context', 'search', 'typoHunt', 'radicalRace', 'readingDetective']
    },
    {
      id: 'en', emoji: '☁️', name: '英文天空城',
      desc: '看圖選字、拼字、自然發音與情境對話，開口說英文。適合想練聽力、勇敢開口的人！',
      cls: 'isl-en', accent: '#5a9ec9',
      keys: ['enPicture', 'enPicture7', 'enPicture8', 'enSpell', 'enSpell7', 'enSpell8', 'enSentence', 'enSentence7', 'enSentence8', 'enPhonics', 'enPhonics7', 'enPhonics8', 'enDialogue', 'enDialogue7', 'enDialogue8', 'phonicsSpell', 'enRoleplay', 'colorRace']
    },
    {
      id: 'brain', emoji: '🧩', name: '腦力迷宮',
      desc: '幾何拼圖、調色盤、圖形規律與數獨，慢慢想、找規律。適合喜歡動腦解謎、不怕挑戰的人！',
      cls: 'isl-brain', accent: '#8b7fc7',
      keys: ['geomDrop', 'colorDrop', 'logicPuzzle', 'sudoku'] // 七巧板 tangram（v176）、節奏大師 rhythmMaster（v177）已下架收起，程式保留在 brain.js
    },
    {
      id: 'life', emoji: '🏡', name: '生活小鎮',
      desc: '小小鐘錶匠、台灣地圖、身體小醫生與生活常識。適合好奇生活大小事的人！',
      cls: 'isl-life', accent: '#d17a9b',
      keys: ['clockMaker', 'taiwanMap', 'shinchanQuiz', 'magnetGame', 'measureQuiz', 'bodyDoctor'] // 小小老闆找錢 shopChange（v190）已下架收起，程式保留在 life.js
    }
  ];

  function findIslandForKey(key) {
    if (!key) return null;
    const isl = ISLANDS.find(x => x.keys.includes(key));
    return isl ? isl.id : null;
  }

  /* ---------- 🏝️ 現代手遊風島嶼插圖（純 SVG 自繪，無外部圖片；v192 配色柔和化） ---------- */
  // 島上小居民：圓臉＋圓角身體（比照首頁人物圓臉風格，v192 取代方塊小人）
  function blockPerson(x, y, s, shirt, pants, hair) {
    return `<g transform="translate(${x} ${y}) scale(${s})" stroke="#33415c" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
      <rect x="9" y="31" width="6.5" height="12" rx="3" fill="${pants}"/>
      <rect x="16.5" y="31" width="6.5" height="12" rx="3" fill="${pants}"/>
      <path d="M8,20 Q2,26 3,33" fill="none" stroke="${shirt}" stroke-width="5.5"/>
      <path d="M24,20 Q30,26 29,33" fill="none" stroke="${shirt}" stroke-width="5.5"/>
      <rect x="7" y="17" width="18" height="16" rx="6" fill="${shirt}"/>
      <circle cx="16" cy="9" r="8.6" fill="#f6cfa8"/>
      <path d="M7.6,8.6 Q8,0.6 16,0.6 Q24,0.6 24.4,8.6 Q20,4.4 16,5.2 Q11.6,4.2 7.6,8.6Z" fill="${hair}" stroke="none"/>
      <circle cx="13" cy="10" r="1.25" fill="#33415c" stroke="none"/>
      <circle cx="19" cy="10" r="1.25" fill="#33415c" stroke="none"/>
      <circle cx="10.6" cy="12.6" r="1.7" fill="#f2a6a0" stroke="none" opacity=".75"/>
      <circle cx="21.4" cy="12.6" r="1.7" fill="#f2a6a0" stroke="none" opacity=".75"/>
      <path d="M13.4,13 Q16,15.2 18.6,13" fill="none" stroke-width="1.6"/>
    </g>`;
  }

  /* ---------- 🎠 五島輪播選島（carousel，純 SVG 自繪島圖案，無背景） ---------- */
  function mapSand(cx, cy, ground) {
    const speckles = [[-88, 8], [-58, 16], [-24, 20], [18, 18], [54, 14], [86, 6], [-40, 6], [38, 4]]
      .map(([dx, dy]) => `<circle cx="${cx + dx}" cy="${cy + dy}" r="2.4" fill="rgba(146,64,14,0.35)"/>`).join('');
    return `<ellipse cx="${cx}" cy="${cy + 16}" rx="104" ry="20" fill="rgba(2,6,23,0.38)"/>
      <ellipse cx="${cx}" cy="${cy}" rx="114" ry="31" fill="#fde68a" stroke="#1b2230" stroke-width="3.5"/>
      <path d="M${cx - 104},${cy - 8} Q${cx},${cy - 34} ${cx + 104},${cy - 8} Q${cx},${cy + 12} ${cx - 104},${cy - 8} Z" fill="rgba(255,255,255,0.35)"/>
      <ellipse cx="${cx}" cy="${cy - 7}" rx="93" ry="22" fill="${ground}" stroke="#1b2230" stroke-width="3"/>
      <ellipse cx="${cx - 30}" cy="${cy - 13}" rx="52" ry="10" fill="rgba(255,255,255,0.20)"/>${speckles}`;
  }

  // 島上隨機閒晃的方塊小人（裝飾，pointer-events none）
  function mapWanderer(cx, cy, look) {
    const x = cx + rand(-62, 14);
    return `<g transform="translate(${x} ${cy - 40})"><g class="map-wanderer" style="--wander-dist:${rand(22, 50)}px;--wander-dur:${(rand(36, 70) / 10).toFixed(1)}s;--wander-delay:${(-rand(0, 60) / 10).toFixed(1)}s" aria-hidden="true">${blockPerson(0, 0, 0.9, look.shirt, look.pants, look.hair)}</g></g>`;
  }

  function islandArt(id, cx, cy) {
    const ink = 'stroke="#1b2230" stroke-width="3.5" stroke-linejoin="round"';
    const sparkle = (x, y, r, c, delay) =>
      `<path class="isl-anim isl-twinkle" style="animation-delay:${delay}s" d="M${x},${y - r} L${x + r * 0.28},${y - r * 0.28} L${x + r},${y} L${x + r * 0.28},${y + r * 0.28} L${x},${y + r} L${x - r * 0.28},${y + r * 0.28} L${x - r},${y} L${x - r * 0.28},${y - r * 0.28} Z" fill="${c}"/>`;
    if (id === 'math') {
      const embers = [[-58, -52], [-38, -88], [44, -76], [62, -44], [18, -128], [-70, -24]]
        .map(([dx, dy], i) => `<circle class="isl-anim isl-twinkle" style="animation-delay:${-i * 0.37}s" cx="${cx + dx}" cy="${cy + dy}" r="${2.6 + (i % 3)}" fill="${i % 2 ? '#fbbf24' : '#fb7185'}"/>`).join('');
      const badge = (x, y, t, c, delay) => `<g class="isl-anim isl-float" style="animation-delay:${delay}s">
          <rect x="${cx + x - 15}" y="${cy + y - 15}" width="30" height="30" rx="8" fill="${c}" ${ink} transform="rotate(-8 ${cx + x} ${cy + y})"/>
          <text x="${cx + x}" y="${cy + y + 8}" font-size="21" font-weight="900" fill="#fff" text-anchor="middle">${t}</text></g>`;
      return `<defs>
          <linearGradient id="islMathRock" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#a16207"/><stop offset="0.35" stop-color="#7c2d12"/>
            <stop offset="0.72" stop-color="#431407"/><stop offset="1" stop-color="#292524"/>
          </linearGradient>
          <radialGradient id="islMathGlow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stop-color="#fef08a" stop-opacity="0.95"/>
            <stop offset="0.45" stop-color="#f97316" stop-opacity="0.55"/>
            <stop offset="1" stop-color="#f97316" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="islMathLava" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#fef9c3"/><stop offset="0.5" stop-color="#facc15"/><stop offset="1" stop-color="#ea580c"/>
          </linearGradient>
        </defs>
        ${mapSand(cx, cy, '#57534e')}
        <ellipse class="isl-anim isl-flicker" cx="${cx}" cy="${cy - 112}" rx="72" ry="42" fill="url(#islMathGlow)"/>
        <circle class="map-smoke isl-anim" cx="${cx - 16}" cy="${cy - 140}" r="12" fill="#e2e8f0" opacity="0.9"/>
        <circle class="map-smoke isl-anim" style="animation-delay:-1.1s" cx="${cx + 8}" cy="${cy - 156}" r="16" fill="#cbd5e1" opacity="0.85"/>
        <circle class="map-smoke isl-anim" style="animation-delay:-2.2s" cx="${cx - 8}" cy="${cy - 178}" r="20" fill="#e2e8f0" opacity="0.72"/>
        <circle class="map-smoke isl-anim" style="animation-delay:-3.1s" cx="${cx + 22}" cy="${cy - 196}" r="14" fill="#f1f5f9" opacity="0.6"/>
        <polygon points="${cx - 88},${cy - 4} ${cx - 34},${cy - 112} ${cx + 34},${cy - 112} ${cx + 88},${cy - 4}" fill="url(#islMathRock)" ${ink}/>
        <polygon points="${cx - 34},${cy - 112} ${cx - 4},${cy - 112} ${cx - 26},${cy - 4} ${cx - 88},${cy - 4}" fill="rgba(255,255,255,0.13)"/>
        <polygon points="${cx + 10},${cy - 112} ${cx + 34},${cy - 112} ${cx + 88},${cy - 4} ${cx + 34},${cy - 4}" fill="rgba(0,0,0,0.28)"/>
        <path d="M${cx - 58},${cy - 42} L${cx - 42},${cy - 70} L${cx - 50},${cy - 92} M${cx + 52},${cy - 34} L${cx + 42},${cy - 62} L${cx + 54},${cy - 86} M${cx - 70},${cy - 18} L${cx - 52},${cy - 30}" fill="none" stroke="rgba(0,0,0,0.45)" stroke-width="3" stroke-linecap="round"/>
        <path d="M${cx - 64},${cy - 58} L${cx - 48},${cy - 84} M${cx + 62},${cy - 52} L${cx + 50},${cy - 78}" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="3" stroke-linecap="round"/>
        <ellipse cx="${cx}" cy="${cy - 112}" rx="36" ry="12" fill="#7c2d12" ${ink}/>
        <ellipse class="isl-anim isl-flicker" cx="${cx}" cy="${cy - 112}" rx="27" ry="8.5" fill="url(#islMathLava)"/>
        <ellipse cx="${cx - 8}" cy="${cy - 114}" rx="10" ry="3" fill="#fff7cc"/>
        <path d="M${cx - 6},${cy - 104} L${cx - 16},${cy - 68} L${cx - 4},${cy - 38} L${cx - 14},${cy - 8}" fill="none" stroke="#f97316" stroke-width="15" stroke-linecap="round" opacity="0.5"/>
        <path class="isl-anim isl-lava-flow" d="M${cx - 6},${cy - 104} L${cx - 16},${cy - 68} L${cx - 4},${cy - 38} L${cx - 14},${cy - 8}" fill="none" stroke="url(#islMathLava)" stroke-width="8" stroke-linecap="round"/>
        <path d="M${cx + 24},${cy - 102} L${cx + 38},${cy - 70} L${cx + 30},${cy - 40} L${cx + 42},${cy - 12}" fill="none" stroke="#f97316" stroke-width="11" stroke-linecap="round" opacity="0.45"/>
        <path class="isl-anim isl-lava-flow" style="animation-delay:-0.7s" d="M${cx + 24},${cy - 102} L${cx + 38},${cy - 70} L${cx + 30},${cy - 40} L${cx + 42},${cy - 12}" fill="none" stroke="#fb923c" stroke-width="6" stroke-linecap="round"/>
        <path class="isl-anim isl-lava-flow" style="animation-delay:-1.3s" d="M${cx - 30},${cy - 100} L${cx - 44},${cy - 72} L${cx - 38},${cy - 46}" fill="none" stroke="#f59e0b" stroke-width="5" stroke-linecap="round"/>
        <ellipse class="isl-anim isl-flicker" cx="${cx + 4}" cy="${cy - 6}" rx="46" ry="10" fill="url(#islMathLava)" opacity="0.9"/>
        <polygon points="${cx - 96},${cy - 8} ${cx - 82},${cy - 34} ${cx - 64},${cy - 26} ${cx - 68},${cy - 6}" fill="#44403c" ${ink}/>
        <polygon points="${cx + 66},${cy - 6} ${cx + 76},${cy - 30} ${cx + 94},${cy - 20} ${cx + 92},${cy - 4}" fill="#292524" ${ink}/>
        <polygon points="${cx - 78},${cy - 30} ${cx - 72},${cy - 48} ${cx - 64},${cy - 30}" fill="#fbbf24" ${ink}/>
        <polygon points="${cx + 78},${cy - 26} ${cx + 85},${cy - 42} ${cx + 90},${cy - 24}" fill="#fb7185" ${ink}/>
        ${embers}
        ${badge(-104, -84, '+', '#dc2626', '0')}
        ${badge(102, -96, '×', '#7c3aed', '-1.2')}
        ${badge(96, -38, '÷', '#0284c7', '-2.1')}
        ${sparkle(cx - 92, cy - 132, 9, '#fde68a', '-0.4')}
        ${mapWanderer(cx, cy, { shirt: '#dc2626', pants: '#1e3a8a', hair: '#111827' })}`;
    }
    if (id === 'idiom') {
      const leaf = (x, y, len, rot, c, delay) =>
        `<g transform="translate(${cx + x} ${cy + y}) rotate(${rot})"><path class="isl-anim isl-sway" style="animation-delay:${delay}s" d="M0,0 Q${len * 0.55},${-len * 0.28} ${len},0 Q${len * 0.55},${len * 0.16} 0,0 Z" fill="${c}" stroke="#14532d" stroke-width="2"/></g>`;
      const bamboo = (x, h, w, fill, front) => {
        let seg = '';
        for (let yy = cy - h + 26; yy < cy - 16; yy += 27)
          seg += `<path d="M${x},${yy} Q${x + w / 2},${yy + 4} ${x + w},${yy}" fill="none" stroke="rgba(20,83,45,0.75)" stroke-width="3"/>`;
        return `<rect x="${x}" y="${cy - h}" width="${w}" height="${h - 2}" rx="${w / 2}" fill="${fill}" ${front ? ink : 'stroke="#14532d" stroke-width="2.5"'}/>
          <rect x="${x + 3}" y="${cy - h + 6}" width="${Math.max(3, w * 0.28)}" height="${h - 18}" rx="3" fill="rgba(255,255,255,0.35)"/>${seg}`;
      };
      const lantern = (x, y, c, delay) => `<g class="isl-anim isl-sway" style="animation-delay:${delay}s">
          <line x1="${cx + x}" y1="${cy + y - 34}" x2="${cx + x}" y2="${cy + y - 14}" stroke="#92400e" stroke-width="3"/>
          <ellipse class="isl-anim isl-flicker" cx="${cx + x}" cy="${cy + y}" rx="17" ry="15" fill="${c}" ${ink}/>
          <path d="M${cx + x - 10},${cy + y - 11} Q${cx + x},${cy + y} ${cx + x - 10},${cy + y + 11} M${cx + x + 10},${cy + y - 11} Q${cx + x},${cy + y} ${cx + x + 10},${cy + y + 11}" fill="none" stroke="rgba(127,29,29,0.55)" stroke-width="2.2"/>
          <rect x="${cx + x - 7}" y="${cy + y - 18}" width="14" height="6" fill="#facc15" ${ink}/>
          <path d="M${cx + x},${cy + y + 15} v12 M${cx + x - 5},${cy + y + 27} h10" stroke="#dc2626" stroke-width="3" stroke-linecap="round"/></g>`;
      const falling = [[-66, -96], [8, -132], [58, -78], [-18, -64]]
        .map(([dx, dy], i) => `<ellipse class="isl-anim isl-leaf" style="animation-delay:${-i * 1.15}s" cx="${cx + dx}" cy="${cy + dy}" rx="8" ry="3.6" fill="${i % 2 ? '#fbbf24' : '#86efac'}" stroke="#166534" stroke-width="1.6"/>`).join('');
      return `<defs>
          <linearGradient id="islBamboo" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stop-color="#16a34a"/><stop offset="0.38" stop-color="#86efac"/>
            <stop offset="0.62" stop-color="#22c55e"/><stop offset="1" stop-color="#15803d"/>
          </linearGradient>
          <radialGradient id="islLanternGlow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stop-color="#fef08a" stop-opacity="0.8"/><stop offset="1" stop-color="#f59e0b" stop-opacity="0"/>
          </radialGradient>
        </defs>
        ${mapSand(cx, cy, '#22c55e')}
        ${bamboo(cx - 96, 132, 11, '#15803d', false)}
        ${bamboo(cx + 78, 142, 11, '#166534', false)}
        ${bamboo(cx - 58, 164, 12, '#16a34a', false)}
        ${bamboo(cx + 44, 156, 12, '#15803d', false)}
        ${bamboo(cx - 78, 126, 17, 'url(#islBamboo)', true)}
        ${bamboo(cx - 44, 158, 18, 'url(#islBamboo)', true)}
        ${bamboo(cx - 8, 116, 16, 'url(#islBamboo)', true)}
        ${bamboo(cx + 24, 142, 17, 'url(#islBamboo)', true)}
        ${leaf(-70, -122, 52, -24, '#4ade80', '0')}
        ${leaf(-36, -154, 58, -12, '#86efac', '-0.8')}
        ${leaf(2, -112, 48, 18, '#4ade80', '-1.6')}
        ${leaf(34, -140, 56, 8, '#bbf7d0', '-2.2')}
        ${leaf(-88, -84, 42, 155, '#22c55e', '-1.1')}
        ${leaf(58, -96, 44, 28, '#86efac', '-0.5')}
        <path d="M${cx - 108},${cy - 118} Q${cx - 40},${cy - 142} ${cx + 34},${cy - 126}" fill="none" stroke="#365314" stroke-width="5" stroke-linecap="round"/>
        <ellipse class="isl-anim isl-flicker" cx="${cx - 84}" cy="${cy - 82}" rx="34" ry="30" fill="url(#islLanternGlow)"/>
        <ellipse class="isl-anim isl-flicker" style="animation-delay:-0.9s" cx="${cx + 76}" cy="${cy - 104}" rx="32" ry="28" fill="url(#islLanternGlow)"/>
        ${lantern(-84, -82, '#f97316', '0')}
        ${lantern(76, -104, '#ef4444', '-1.4')}
        <g transform="rotate(-5 ${cx + 62} ${cy - 34})">
          <rect x="${cx + 34}" y="${cy - 58}" width="58" height="48" rx="5" fill="#fff7d6" ${ink}/>
          <rect x="${cx + 34}" y="${cy - 58}" width="13" height="48" fill="#b45309" ${ink}/>
          <line x1="${cx + 54}" y1="${cy - 46}" x2="${cx + 84}" y2="${cy - 46}" stroke="#d6b25e" stroke-width="3" stroke-linecap="round"/>
          <line x1="${cx + 54}" y1="${cy - 22}" x2="${cx + 84}" y2="${cy - 22}" stroke="#d6b25e" stroke-width="3" stroke-linecap="round"/>
          <text x="${cx + 69}" y="${cy - 27}" font-size="25" font-weight="900" fill="#166534" text-anchor="middle">語</text>
          <circle cx="${cx + 40}" cy="${cy - 62}" r="6" fill="#92400e" ${ink}/>
          <circle cx="${cx + 40}" cy="${cy - 6}" r="6" fill="#92400e" ${ink}/>
        </g>
        <path d="M${cx - 92},${cy - 6} q6,-14 12,0 M${cx - 70},${cy - 4} q6,-16 12,0 M${cx + 96},${cy - 6} q6,-14 12,0" fill="none" stroke="#15803d" stroke-width="4" stroke-linecap="round"/>
        <ellipse cx="${cx - 34}" cy="${cy - 4}" rx="17" ry="6" fill="#d6d3d1" ${ink}/>
        <ellipse cx="${cx + 8}" cy="${cy + 2}" rx="20" ry="7" fill="#e7e5e4" ${ink}/>
        ${falling}
        ${sparkle(cx + 104, cy - 150, 8, '#fef08a', '-0.7')}
        ${mapWanderer(cx, cy, { shirt: '#16a34a', pants: '#365314', hair: '#111827' })}`;
    }
    if (id === 'en') {
      const bricks = [];
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++)
        bricks.push(`<line x1="${cx - 30 + c * 22 + (r % 2) * 8}" y1="${cy - 96 + r * 20}" x2="${cx - 14 + c * 22 + (r % 2) * 8}" y2="${cy - 96 + r * 20}" stroke="rgba(3,105,161,0.4)" stroke-width="2.4" stroke-linecap="round"/>`);
      const block = (x, y, t, c, rot, delay) => `<g class="isl-anim isl-float" style="animation-delay:${delay}s">
          <rect x="${cx + x - 17}" y="${cy + y - 17}" width="34" height="34" rx="7" fill="${c}" ${ink} transform="rotate(${rot} ${cx + x} ${cy + y})"/>
          <rect x="${cx + x - 12}" y="${cy + y - 12}" width="24" height="24" rx="4" fill="none" stroke="rgba(255,255,255,0.75)" stroke-width="2.4" transform="rotate(${rot} ${cx + x} ${cy + y})"/>
          <text x="${cx + x}" y="${cy + y + 8}" font-size="22" font-weight="900" fill="#fff" text-anchor="middle">${t}</text></g>`;
      return `<defs>
          <linearGradient id="islCastle" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#bae6fd"/><stop offset="0.45" stop-color="#38bdf8"/><stop offset="1" stop-color="#0369a1"/>
          </linearGradient>
          <linearGradient id="islRoof" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#fde68a"/><stop offset="0.55" stop-color="#f59e0b"/><stop offset="1" stop-color="#b45309"/>
          </linearGradient>
          <linearGradient id="islCloud" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#ffffff"/><stop offset="0.7" stop-color="#e0f2fe"/><stop offset="1" stop-color="#bae6fd"/>
          </linearGradient>
        </defs>
        <ellipse cx="${cx}" cy="${cy + 28}" rx="92" ry="15" fill="rgba(2,20,40,0.35)"/>
        <path d="M${cx - 124},${cy - 20} A132,132 0 0 1 ${cx + 124},${cy - 20}" fill="none" stroke="#f43f5e" stroke-width="9" opacity="0.85"/>
        <path d="M${cx - 114},${cy - 20} A122,122 0 0 1 ${cx + 114},${cy - 20}" fill="none" stroke="#f59e0b" stroke-width="9" opacity="0.85"/>
        <path d="M${cx - 104},${cy - 20} A112,112 0 0 1 ${cx + 104},${cy - 20}" fill="none" stroke="#22c55e" stroke-width="9" opacity="0.8"/>
        <path d="M${cx - 94},${cy - 20} A102,102 0 0 1 ${cx + 94},${cy - 20}" fill="none" stroke="#38bdf8" stroke-width="9" opacity="0.8"/>
        <g class="isl-anim isl-drift"><ellipse cx="${cx - 96}" cy="${cy - 150}" rx="34" ry="15" fill="url(#islCloud)" opacity="0.92"/><ellipse cx="${cx - 78}" cy="${cy - 160}" rx="24" ry="14" fill="#fff" opacity="0.95"/></g>
        <g class="isl-anim isl-drift" style="animation-delay:-2.4s"><ellipse cx="${cx + 98}" cy="${cy - 132}" rx="30" ry="13" fill="url(#islCloud)" opacity="0.9"/><ellipse cx="${cx + 84}" cy="${cy - 141}" rx="20" ry="12" fill="#fff" opacity="0.95"/></g>
        <rect x="${cx - 36}" y="${cy - 124}" width="72" height="112" fill="url(#islCastle)" ${ink}/>
        <rect x="${cx - 76}" y="${cy - 88}" width="40" height="76" fill="url(#islCastle)" ${ink}/>
        <rect x="${cx + 38}" y="${cy - 88}" width="40" height="76" fill="url(#islCastle)" ${ink}/>
        ${bricks.join('')}
        <polygon points="${cx - 84},${cy - 84} ${cx - 56},${cy - 126} ${cx - 28},${cy - 84}" fill="url(#islRoof)" ${ink}/>
        <polygon points="${cx + 30},${cy - 84} ${cx + 58},${cy - 126} ${cx + 86},${cy - 84}" fill="url(#islRoof)" ${ink}/>
        <path d="M${cx - 72},${cy - 96} h32 M${cx - 64},${cy - 108} h16 M${cx + 42},${cy - 96} h32 M${cx + 50},${cy - 108} h16" stroke="rgba(146,64,14,0.6)" stroke-width="3" stroke-linecap="round"/>
        <rect x="${cx - 42}" y="${cy - 140}" width="17" height="18" fill="#0284c7" ${ink}/>
        <rect x="${cx - 9}" y="${cy - 140}" width="17" height="18" fill="#0284c7" ${ink}/>
        <rect x="${cx + 24}" y="${cy - 140}" width="17" height="18" fill="#0284c7" ${ink}/>
        <rect x="${cx - 3}" y="${cy - 174}" width="6" height="36" fill="#92400e" ${ink}/>
        <path class="isl-anim isl-flag-wave" d="M${cx + 3},${cy - 174} Q${cx + 20},${cy - 180} ${cx + 36},${cy - 168} Q${cx + 20},${cy - 160} ${cx + 3},${cy - 156} Z" fill="#f43f5e" ${ink}/>
        <circle cx="${cx}" cy="${cy - 108}" r="13" fill="#fef9c3" ${ink}/>
        <path d="M${cx},${cy - 116} v8 l6,4" fill="none" stroke="#92400e" stroke-width="3" stroke-linecap="round"/>
        <path d="M${cx - 14},${cy - 12} L${cx - 14},${cy - 46} Q${cx},${cy - 62} ${cx + 14},${cy - 46} L${cx + 14},${cy - 12} Z" fill="#1e3a8a" ${ink}/>
        <path d="M${cx},${cy - 58} V${cy - 12}" stroke="#facc15" stroke-width="3"/>
        <circle cx="${cx - 5}" cy="${cy - 30}" r="3" fill="#facc15"/><circle cx="${cx + 5}" cy="${cy - 30}" r="3" fill="#facc15"/>
        <rect class="isl-anim isl-flicker" x="${cx - 66}" y="${cy - 72}" width="16" height="20" rx="7" fill="#fef08a" ${ink}/>
        <rect class="isl-anim isl-flicker" style="animation-delay:-0.8s" x="${cx + 50}" y="${cy - 72}" width="16" height="20" rx="7" fill="#fef08a" ${ink}/>
        <rect class="isl-anim isl-flicker" style="animation-delay:-1.5s" x="${cx - 27}" y="${cy - 88}" width="14" height="18" rx="6" fill="#fef9c3" ${ink}/>
        <rect class="isl-anim isl-flicker" style="animation-delay:-0.4s" x="${cx + 15}" y="${cy - 88}" width="14" height="18" rx="6" fill="#fef9c3" ${ink}/>
        ${block(-108, -58, 'A', '#f59e0b', -8, '0')}
        ${block(108, -66, 'B', '#ec4899', 9, '-1.3')}
        ${block(-108, -118, 'C', '#22c55e', -6, '-2.2')}
        <path d="M${cx - 92},${cy - 178} q7,-8 14,0 q7,-8 14,0 M${cx + 62},${cy - 188} q6,-7 12,0 q6,-7 12,0" fill="none" stroke="#e0f2fe" stroke-width="3.4" stroke-linecap="round"/>
        ${sparkle(cx - 58, cy - 168, 9, '#fef08a', '-0.3')}
        ${sparkle(cx + 74, cy - 104, 7, '#fff', '-1.1')}
        <ellipse cx="${cx - 62}" cy="${cy - 8}" rx="56" ry="23" fill="url(#islCloud)" ${ink}/>
        <ellipse cx="${cx + 4}" cy="${cy + 1}" rx="66" ry="25" fill="url(#islCloud)" ${ink}/>
        <ellipse cx="${cx + 68}" cy="${cy - 8}" rx="52" ry="21" fill="url(#islCloud)" ${ink}/>
        <path d="M${cx - 88},${cy - 14} q22,-12 44,0 M${cx - 22},${cy - 6} q26,-13 52,0 M${cx + 42},${cy - 14} q20,-10 40,0" fill="none" stroke="rgba(56,189,248,0.45)" stroke-width="3.4" stroke-linecap="round"/>
        ${mapWanderer(cx, cy + 4, { shirt: '#0284c7', pants: '#312e81', hair: '#7c2d12' })}`;
    }
    if (id === 'brain') {
      const route = `M${cx - 72},${cy - 18} V${cy - 66} H${cx - 18} V${cy - 38} H${cx + 34} V${cy - 66} H${cx + 72}`;
      const gear = (x, y, r, c, dur) => {
        let teeth = '';
        for (let i = 0; i < 8; i++)
          teeth += `<rect x="-5" y="${-r - 7}" width="10" height="13" rx="3" fill="${c}" stroke="#1b2230" stroke-width="2.6" transform="rotate(${i * 45})"/>`;
        return `<g transform="translate(${cx + x} ${cy + y})"><g class="isl-anim isl-spin" style="animation-duration:${dur}s">${teeth}<circle r="${r}" fill="${c}" ${ink}/><circle r="${r * 0.42}" fill="#ede9fe" ${ink}/></g></g>`;
      };
      const nodes = [[-72, -18], [-18, -66], [34, -38], [72, -66]]
        .map(([dx, dy], i) => `<circle class="isl-anim isl-twinkle" style="animation-delay:${-i * 0.45}s" cx="${cx + dx}" cy="${cy + dy}" r="6" fill="#fde047" stroke="#1b2230" stroke-width="2.6"/>`).join('');
      return `<defs>
          <linearGradient id="islMaze" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#a78bfa"/><stop offset="0.5" stop-color="#7c3aed"/><stop offset="1" stop-color="#4c1d95"/>
          </linearGradient>
          <radialGradient id="islBrainGlow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stop-color="#ddd6fe" stop-opacity="0.75"/><stop offset="1" stop-color="#7c3aed" stop-opacity="0"/>
          </radialGradient>
        </defs>
        ${mapSand(cx, cy, '#8b5cf6')}
        <ellipse class="isl-anim isl-flicker" cx="${cx}" cy="${cy - 70}" rx="112" ry="82" fill="url(#islBrainGlow)"/>
        <polygon points="${cx - 92},${cy - 86} ${cx - 72},${cy - 106} ${cx + 104},${cy - 106} ${cx + 88},${cy - 86}" fill="#c4b5fd" ${ink}/>
        <polygon points="${cx + 88},${cy - 86} ${cx + 104},${cy - 106} ${cx + 104},${cy - 18} ${cx + 88},${cy}" fill="#5b21b6" ${ink}/>
        <rect x="${cx - 92}" y="${cy - 86}" width="180" height="88" rx="16" fill="url(#islMaze)" ${ink}/>
        <path d="M${cx - 76},${cy - 72} h34 M${cx + 44},${cy - 72} h28 M${cx - 76},${cy - 28} h20" stroke="rgba(255,255,255,0.35)" stroke-width="4" stroke-linecap="round"/>
        <path d="${route} M${cx - 72},${cy - 44} H${cx - 44} M${cx + 6},${cy - 18} V${cy - 52} H${cx + 58} V${cy - 18}" fill="none" stroke="rgba(46,16,101,0.65)" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="${route} M${cx - 72},${cy - 44} H${cx - 44} M${cx + 6},${cy - 18} V${cy - 52} H${cx + 58} V${cy - 18}" fill="none" stroke="#e9d5ff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
        <path class="isl-anim isl-route" d="${route}" fill="none" stroke="#fde047" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
        ${nodes}
        <path d="M${cx - 14},${cy} v-24 q14,-16 28,0 v24 Z" fill="#2e1065" ${ink}/>
        <path d="M${cx - 7},${cy} v-18 q7,-9 14,0 v18" fill="none" stroke="#fde047" stroke-width="3"/>
        ${gear(-102, -122, 17, '#c084fc', 14)}
        ${gear(102, -96, 13, '#facc15', 10)}
        <g class="isl-anim isl-float">
          <circle cx="${cx}" cy="${cy - 142}" r="27" fill="#38bdf8" ${ink}/>
          <circle cx="${cx - 9}" cy="${cy - 151}" r="8" fill="rgba(255,255,255,0.55)"/>
          <text x="${cx}" y="${cy - 129}" font-size="36" font-weight="900" fill="#fff" text-anchor="middle">?</text>
          <polygon points="${cx - 8},${cy - 118} ${cx + 4},${cy - 118} ${cx - 4},${cy - 104}" fill="#38bdf8" ${ink}/>
        </g>
        <g class="isl-anim isl-float" style="animation-delay:-1.6s">
          <path d="M${cx + 60},${cy - 148} h13 a8.5,8.5 0 1 1 17,0 h13 v11 a8.5,8.5 0 1 1 0,17 v7 h-43 Z" fill="#f472b6" ${ink} transform="rotate(8 ${cx + 82} ${cy - 131})"/>
        </g>
        <polygon points="${cx - 108},${cy - 34} ${cx - 96},${cy - 62} ${cx - 84},${cy - 34}" fill="#67e8f9" ${ink}/>
        <polygon points="${cx + 92},${cy - 30} ${cx + 102},${cy - 52} ${cx + 112},${cy - 28}" fill="#f0abfc" ${ink}/>
        ${sparkle(cx - 66, cy - 168, 9, '#e9d5ff', '-0.5')}
        ${sparkle(cx + 52, cy - 178, 7, '#fde047', '-1.4')}
        ${mapWanderer(cx, cy, { shirt: '#7c3aed', pants: '#1e293b', hair: '#facc15' })}`;
    }
    const house = (x, w, h, wall, roof, chimney) => `
      ${chimney ? `<rect x="${x + w - 18}" y="${cy - h - 24}" width="13" height="24" fill="#b45309" ${ink}/>
        <circle class="map-smoke isl-anim" cx="${x + w - 11}" cy="${cy - h - 34}" r="7" fill="#f1f5f9" opacity="0.9"/>
        <circle class="map-smoke isl-anim" style="animation-delay:-1.8s" cx="${x + w - 6}" cy="${cy - h - 48}" r="10" fill="#e2e8f0" opacity="0.75"/>` : ''}
      <rect x="${x}" y="${cy - h}" width="${w}" height="${h - 2}" fill="${wall}" ${ink}/>
      <rect x="${x}" y="${cy - h}" width="${w * 0.32}" height="${h - 2}" fill="rgba(255,255,255,0.28)"/>
      <polygon points="${x - 8},${cy - h + 5} ${x + w / 2},${cy - h - 32} ${x + w + 8},${cy - h + 5}" fill="${roof}" ${ink}/>
      <path d="M${x + 4},${cy - h - 4} L${x + w / 2},${cy - h - 24} L${x + w - 4},${cy - h - 4} M${x + 14},${cy - h + 2} L${x + w / 2},${cy - h - 15} L${x + w - 14},${cy - h + 2}" fill="none" stroke="rgba(0,0,0,0.28)" stroke-width="3" stroke-linecap="round"/>
      <rect x="${x + w / 2 - 9}" y="${cy - 32}" width="18" height="30" rx="4" fill="#92400e" ${ink}/>
      <circle cx="${x + w / 2 + 5}" cy="${cy - 17}" r="2.6" fill="#facc15"/>
      <rect class="isl-anim isl-flicker" x="${x + 7}" y="${cy - h + 17}" width="14" height="15" rx="3" fill="#fef08a" ${ink}/>
      <rect class="isl-anim isl-flicker" style="animation-delay:-1.1s" x="${x + w - 21}" y="${cy - h + 17}" width="14" height="15" rx="3" fill="#fef9c3" ${ink}/>
      <path d="M${x + 14},${cy - h + 17} v15 M${x + w - 14},${cy - h + 17} v15" stroke="#92400e" stroke-width="2.2"/>`;
    const tree = (x, s) => `<g transform="translate(${cx + x} ${cy}) scale(${s})">
        <rect x="-5" y="-42" width="10" height="42" fill="#92400e" ${ink}/>
        <circle cx="-17" cy="-52" r="19" fill="#16a34a" ${ink}/>
        <circle cx="17" cy="-52" r="19" fill="#22c55e" ${ink}/>
        <circle cx="0" cy="-72" r="23" fill="#4ade80" ${ink}/>
        <circle cx="-9" cy="-66" r="4" fill="#f43f5e"/><circle cx="12" cy="-58" r="4" fill="#f43f5e"/>
        <circle cx="2" cy="-82" r="4" fill="#fbbf24"/><circle cx="-20" cy="-46" r="3.4" fill="#fbbf24"/></g>`;
    return `<defs>
        <linearGradient id="islTownSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fef3c7"/><stop offset="1" stop-color="#fde68a"/>
        </linearGradient>
        <radialGradient id="islLampGlow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stop-color="#fef08a" stop-opacity="0.9"/><stop offset="1" stop-color="#f59e0b" stop-opacity="0"/>
        </radialGradient>
      </defs>
      ${mapSand(cx, cy, '#4ade80')}
      <g class="isl-anim isl-drift"><ellipse cx="${cx - 92}" cy="${cy - 158}" rx="32" ry="14" fill="#fff" opacity="0.92"/><ellipse cx="${cx - 76}" cy="${cy - 167}" rx="21" ry="12" fill="#fff" opacity="0.95"/></g>
      <circle class="isl-anim isl-flicker" cx="${cx + 102}" cy="${cy - 158}" r="24" fill="url(#islTownSky)"/>
      <circle cx="${cx + 102}" cy="${cy - 158}" r="15" fill="#facc15" ${ink}/>
      ${house(cx - 104, 58, 68, '#fef3c7', '#f43f5e', true)}
      ${house(cx - 34, 68, 90, '#fce7f3', '#db2777', true)}
      ${house(cx + 42, 54, 60, '#dbeafe', '#fb923c', false)}
      <g>
        <path d="M${cx + 38},${cy - 44} h62 l-7,16 h-48 Z" fill="#0ea5e9" ${ink}/>
        <path d="M${cx + 50},${cy - 44} l-4,16 M${cx + 68},${cy - 44} v16 M${cx + 86},${cy - 44} l4,16" stroke="#fff" stroke-width="5"/>
        <rect x="${cx + 52}" y="${cy - 66}" width="38" height="20" rx="5" fill="#fff7d6" ${ink}/>
        <text x="${cx + 71}" y="${cy - 51}" font-size="15" font-weight="900" fill="#b45309" text-anchor="middle">小店</text>
      </g>
      ${tree(-102, 0.85)}
      ${tree(104, 0.75)}
      <g>
        <rect x="${cx - 60}" y="${cy - 58}" width="6" height="56" fill="#334155" ${ink}/>
        <ellipse class="isl-anim isl-flicker" cx="${cx - 57}" cy="${cy - 68}" rx="24" ry="22" fill="url(#islLampGlow)"/>
        <circle class="isl-anim isl-flicker" cx="${cx - 57}" cy="${cy - 68}" r="9" fill="#fef08a" ${ink}/>
        <polygon points="${cx - 70},${cy - 74} ${cx - 57},${cy - 86} ${cx - 44},${cy - 74}" fill="#0f766e" ${ink}/>
      </g>
      <path d="M${cx - 108},${cy - 12} h34 M${cx + 74},${cy - 12} h34" stroke="#92400e" stroke-width="5" stroke-linecap="round"/>
      <path d="M${cx - 102},${cy - 20} v16 M${cx - 88},${cy - 20} v16 M${cx - 74},${cy - 20} v16 M${cx + 80},${cy - 20} v16 M${cx + 94},${cy - 20} v16 M${cx + 108},${cy - 20} v16" stroke="#b45309" stroke-width="5" stroke-linecap="round"/>
      <path d="M${cx - 26},${cy + 8} L${cx - 8},${cy - 14} H${cx + 24} L${cx + 42},${cy + 8} Z" fill="#e7e5e4" ${ink}/>
      <path d="M${cx - 12},${cy} h34 M${cx - 4},${cy - 8} h24" stroke="#a8a29e" stroke-width="3" stroke-linecap="round"/>
      <circle cx="${cx - 92}" cy="${cy - 8}" r="5" fill="#f472b6"/><circle cx="${cx - 78}" cy="${cy - 4}" r="4" fill="#facc15"/>
      <circle cx="${cx + 88}" cy="${cy - 6}" r="5" fill="#fb7185"/><circle cx="${cx + 100}" cy="${cy - 2}" r="4" fill="#fff"/>
      ${sparkle(cx - 46, cy - 168, 8, '#fef08a', '-0.6')}
      ${mapWanderer(cx, cy, { shirt: '#db2777', pants: '#0f766e', hair: '#111827' })}
      ${mapWanderer(cx + 30, cy + 2, { shirt: '#f59e0b', pants: '#7c2d12', hair: '#111827' })}`;
  }

  /* ---------- 🎠 共用輪播框架（v192：選島與各島遊戲選單共用，比照人物輪播） ----------
     中間最大最清楚、左右露出上一項/下一項（縮小半透明），滑動/拖曳/點兩邊/箭頭/圓點循環切換，
     點中間進入，鍵盤 Enter/空白進入、←/→ 切換。opts:
       items: [{ name, aria, cls?, data?{k:v}, ...自訂欄位 }]
       render(item, i) -> slide innerHTML（舞台聚光燈＋圖案＋名牌膠囊＋說明）
       onCenter(item, i) 點中間；onChange(i, item) 切換後（唸名等）
       wrapClass / slideClass / ariaLabel / initialIndex / spacing(%) / sideScale
       prevLabel / nextLabel / showCounter（顯示 n / N）
     回傳 { $wrap, go, getIndex, slides } */
  function buildCarousel(opts) {
    const items = opts.items;
    const N = items.length;
    const spacing = opts.spacing || 78;
    const sideScale = opts.sideScale || 0.45;
    let cur = N ? (((opts.initialIndex || 0) % N) + N) % N : 0;
    const wrapOffset = d => (N <= 1 ? 0 : ((d % N) + N + Math.floor(N / 2)) % N - Math.floor(N / 2));

    const $wrap = el('div', {
      class: `menu-carousel-wrap ${opts.wrapClass || ''}`, role: 'group',
      'aria-label': opts.ariaLabel || '左右滑動或點兩邊切換，點中間進入'
    });
    const $live = el('div', { class: 'carousel-live', 'aria-live': 'polite' });
    let suppressClickUntil = 0;

    const slides = items.map((item, i) => {
      const $slide = el('div', {
        class: `menu-carousel-slide ${opts.slideClass || ''} ${item.cls || ''}`.trim(),
        'data-index': i, tabindex: '-1', role: 'button', 'aria-label': item.aria || item.name
      });
      if (item.data) Object.entries(item.data).forEach(([k, v]) => $slide.setAttribute(`data-${k}`, v));
      $slide.innerHTML = opts.render(item, i);
      $slide.addEventListener('click', () => {
        if (Date.now() < suppressClickUntil) return;
        const off = wrapOffset(i - cur);
        if (off === 0) { if (opts.onCenter) opts.onCenter(item, i); }
        else if (off === -1 || off === 1) go(cur + off);
      });
      $slide.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $slide.click(); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
      });
      return $slide;
    });

    const dots = items.map((item, i) => el('button', {
      type: 'button', class: 'carousel-dot', 'aria-label': `選${item.name}`,
      onclick: () => go(i)
    }));
    const $prev = el('button', {
      type: 'button', class: 'carousel-arrow carousel-arrow-prev',
      'aria-label': opts.prevLabel || '上一個', onclick: () => go(cur - 1)
    }, '◀');
    const $next = el('button', {
      type: 'button', class: 'carousel-arrow carousel-arrow-next',
      'aria-label': opts.nextLabel || '下一個', onclick: () => go(cur + 1)
    }, '▶');
    const $counter = opts.showCounter ? el('div', { class: 'carousel-counter', 'aria-hidden': 'true' }) : null;

    function render() {
      slides.forEach(($slide, i) => {
        const off = wrapOffset(i - cur);
        const abs = Math.abs(off);
        const scale = abs === 0 ? 1 : (abs === 1 ? sideScale : sideScale * 0.78);
        $slide.style.transform =
          `translateX(calc(-50% + ${off * spacing}% + var(--drag, 0px))) scale(${scale})`;
        $slide.style.opacity = abs === 0 ? '1' : (abs === 1 ? '0.42' : '0');
        $slide.style.zIndex = String(10 - abs);
        $slide.style.pointerEvents = abs > 1 ? 'none' : 'auto';
        $slide.classList.toggle('is-center', off === 0);
        $slide.setAttribute('tabindex', off === 0 ? '0' : '-1');
        if (abs > 1) $slide.setAttribute('aria-hidden', 'true');
        else $slide.removeAttribute('aria-hidden');
      });
      dots.forEach(($d, i) => $d.classList.toggle('on', i === cur));
      if ($counter) $counter.textContent = `${cur + 1} / ${N}`;
      if (items[cur]) $live.textContent = items[cur].name;
    }

    function go(idx) {
      if (!N) return;
      const next = ((idx % N) + N) % N;
      if (next === cur) { render(); return; }
      const hadFocus = $wrap.contains(document.activeElement);
      cur = next;
      render();
      if (hadFocus) { try { slides[cur].focus({ preventScroll: true }); } catch (_) { /* 忽略 */ } }
      if (opts.onChange) opts.onChange(cur, items[cur]);
    }

    // 滑動 / 拖曳：水平攔截、垂直放行（CSS touch-action: pan-y）
    let dragId = null, dragX = 0, dragY = 0, dragDX = 0, dragging = false;
    $wrap.addEventListener('pointerdown', e => {
      if (e.target.closest('.carousel-arrow, .carousel-dot')) return;
      dragId = e.pointerId; dragX = e.clientX; dragY = e.clientY; dragDX = 0; dragging = false;
    });
    $wrap.addEventListener('pointermove', e => {
      if (dragId === null || e.pointerId !== dragId) return;
      const dx = e.clientX - dragX, dy = e.clientY - dragY;
      if (!dragging) {
        if (Math.abs(dx) < 10 || Math.abs(dx) <= Math.abs(dy)) return; // 垂直捲動放行
        dragging = true;
        $wrap.classList.add('dragging');
        try { $wrap.setPointerCapture(dragId); } catch (_) { /* 不支援就忽略 */ }
      }
      dragDX = dx;
      $wrap.style.setProperty('--drag', `${dx}px`);
    });
    const endDrag = e => {
      if (dragId === null || (e.pointerId !== undefined && e.pointerId !== dragId)) return;
      const wasDragging = dragging, dx = dragDX;
      dragId = null; dragging = false; dragDX = 0;
      $wrap.classList.remove('dragging');
      $wrap.style.setProperty('--drag', '0px');
      if (wasDragging) {
        suppressClickUntil = Date.now() + 350; // 滑完不要誤觸點中間
        if (dx <= -48) go(cur + 1);
        else if (dx >= 48) go(cur - 1);
        else render();
      }
    };
    $wrap.addEventListener('pointerup', endDrag);
    $wrap.addEventListener('pointercancel', endDrag);

    $wrap.append(...slides, $prev, $next,
      el('div', { class: 'carousel-dots' }, dots), $counter, $live);
    render();
    return { $wrap, go, getIndex: () => cur, slides };
  }

  /* ---------- 🎨 遊戲選單專屬圖案（v192：39 款全專屬圖＝數學 13＋語文 8＋英文 8＋腦力 4＋生活 6） ----------
     依 key 取圖：GAME_ART[key] 有專屬圖就用它；英文變體 key（enPicture7/8 等）
     自動退回基礎 key（enPicture）找圖；都沒有才用該島主題色佔位圖（emoji＋主題紋樣，
     僅作未來新增遊戲的保底，目前 39 款皆有專屬圖、不會走到佔位）。
     風格：現代手遊風、柔和協調配色、圓潤造型、柔和描邊（#33415c）、無底色（v193 起拿掉底盤，圖案直接呈現在聚光燈下）＋星芒。 */
  const ART_INK = '#33415c';
  const artSpark = (x, y, r, c, delay) =>
    `<path class="ga-anim ga-twinkle" style="animation-delay:${delay}s" d="M${x},${y - r} L${x + r * 0.3},${y - r * 0.3} L${x + r},${y} L${x + r * 0.3},${y + r * 0.3} L${x},${y + r} L${x - r * 0.3},${y + r * 0.3} L${x - r},${y} L${x - r * 0.3},${y - r * 0.3} Z" fill="${c}"/>`;
  const artBadge = (x, y, text, fill, rot, w) =>
    `<g transform="rotate(${rot || 0} ${x} ${y})"><rect x="${x - (w || 58) / 2}" y="${y - 17}" width="${w || 58}" height="34" rx="17" fill="${fill}" stroke="rgba(255,255,255,.85)" stroke-width="2.5"/><text x="${x}" y="${y + 7}" font-size="19" font-weight="900" fill="#fff" text-anchor="middle">${text}</text></g>`;
  // 無底色外框（v193）：拿掉柔和漸層圓盤＋虛線環＋地面影，圖案直接呈現在聚光燈下，
  // 比照人物無背景填色；只保留星芒裝飾。c1/c2 為舊底盤色票參數，保留簽名相容 39 款呼叫、不再使用。
  // 每次呼叫加唯一流水號後綴：同一張圖在同一選單出現兩次（Vic 英文基礎版＋Hard 版同圖）
  // 或跨島重繪時，漸層／clipPath 等 id 都不重複（inner 內的 ga-* id 與 url(#ga-*) 一併改寫）
  let artUidSeq = 0;
  function artBase(key, c1, c2, inner) {
    const uid = `${key}-${++artUidSeq}`;
    const safeInner = String(inner)
      .replace(/id="ga-([^"]+)"/g, `id="ga-${uid}-$1"`)
      .replace(/url\(#ga-([^)]+)\)/g, `url(#ga-${uid}-$1)`);
    return `<svg class="game-slide-art" viewBox="0 0 240 240" aria-hidden="true">
      ${artSpark(38, 52, 9, '#fff3c4', '-0.3')}${artSpark(204, 66, 7, '#ffffff', '-1.1')}${artSpark(196, 168, 6, '#ffe3ec', '-0.7')}
      ${safeInner}
    </svg>`;
  }
  const artStroke = `stroke="${ART_INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;

  const GAME_ART = {
    // ⏱️ 計時算式挑戰：大碼錶＋速度線＋運算徽章
    timed: () => artBase('timed', '#fde3c2', '#f2a65a', `
      <path d="M22,96 h34 M16,120 h40 M24,144 h30" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".75"/>
      <path d="M196,88 h26 M202,112 h24" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".6"/>
      <rect x="104" y="26" width="32" height="16" rx="7" fill="#c97b9a" ${artStroke}/>
      <rect x="114" y="40" width="12" height="14" fill="#8b7fc7" ${artStroke}/>
      <circle cx="120" cy="126" r="72" fill="#fdf6e9" ${artStroke}/>
      <circle cx="120" cy="126" r="60" fill="none" stroke="#f2c9a0" stroke-width="3"/>
      ${[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(a => {
        const r1 = a % 90 === 0 ? 48 : 53, rad = a * Math.PI / 180;
        return `<line x1="${120 + r1 * Math.sin(rad)}" y1="${126 - r1 * Math.cos(rad)}" x2="${120 + 58 * Math.sin(rad)}" y2="${126 - 58 * Math.cos(rad)}" stroke="${a === 0 ? '#ef8f7b' : '#a8b6cc'}" stroke-width="${a % 90 === 0 ? 5 : 3.4}" stroke-linecap="round"/>`;
      }).join('')}
      <path d="M120,126 L120,84" stroke="${ART_INK}" stroke-width="7" stroke-linecap="round"/>
      <path d="M120,126 L152,142" stroke="#ef8f7b" stroke-width="6" stroke-linecap="round"/>
      <circle cx="120" cy="126" r="8" fill="#f2a65a" ${artStroke}/>
      <path d="M84,86 Q96,72 112,68" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".85"/>
      ${artBadge(52, 178, '3+4', '#7db8e8', -8, 62)}${artBadge(190, 182, '−', '#7fc8a9', 8, 40)}`),
    // 🃏 數字配對翻牌：兩張翻開的卡（算式 ↔ 答案）＋翻牌弧線
    cards: () => artBase('cards', '#e3def7', '#a99bd8', `
      <g transform="rotate(-11 88 128)"><rect x="42" y="62" width="92" height="132" rx="15" fill="#8b7fc7" ${artStroke}/>
        <rect x="54" y="74" width="68" height="108" rx="10" fill="none" stroke="rgba(255,255,255,.65)" stroke-width="2.5" stroke-dasharray="2 7" stroke-linecap="round"/>
        <text x="88" y="140" font-size="40" font-weight="900" fill="#fff" text-anchor="middle">?</text>
        <circle cx="66" cy="94" r="4" fill="#ffe3ec"/><circle cx="110" cy="162" r="4" fill="#fff3c4"/></g>
      <g transform="rotate(9 156 122)"><rect x="110" y="54" width="92" height="132" rx="15" fill="#fdf6e9" ${artStroke}/>
        <rect x="110" y="54" width="92" height="30" rx="15" fill="#f0a6c0"/>
        <text x="156" y="126" font-size="31" font-weight="900" fill="${ART_INK}" text-anchor="middle">3+4</text>
        <path d="M130,142 h52" stroke="#f2c9a0" stroke-width="4" stroke-linecap="round"/>
        <text x="156" y="176" font-size="36" font-weight="900" fill="#e8835a" text-anchor="middle">= 7</text></g>
      <path class="ga-anim ga-dash" d="M66,44 Q120,14 176,42" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 12"/>
      <polygon points="176,30 190,46 170,50" fill="#f6d492" ${artStroke}/>
      ${artBadge(120, 208, '配對！', '#7fc8a9', 0, 74)}`),
    // 🔗 算式連連看：左算式右答案，發光連線
    connect: () => artBase('connect', '#d7f0e2', '#7fc8a9', `
      <path d="M86,74 C130,74 128,66 158,66" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="11" stroke-linecap="round"/>
      <path class="ga-anim ga-dash" d="M86,74 C130,74 128,66 158,66" fill="none" stroke="#f6d492" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 11"/>
      <path d="M86,168 C126,168 130,176 158,176" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="9" stroke-linecap="round"/>
      <rect x="26" y="50" width="66" height="48" rx="15" fill="#fdf6e9" ${artStroke}/>
      <text x="59" y="83" font-size="26" font-weight="900" fill="${ART_INK}" text-anchor="middle">6+3</text>
      <rect x="26" y="98" width="66" height="48" rx="15" fill="#eaf4fb" ${artStroke} opacity=".92"/>
      <text x="59" y="131" font-size="26" font-weight="900" fill="#7a8aa5" text-anchor="middle">4+2</text>
      <rect x="26" y="146" width="66" height="48" rx="15" fill="#fdf6e9" ${artStroke}/>
      <text x="59" y="179" font-size="26" font-weight="900" fill="${ART_INK}" text-anchor="middle">5+5</text>
      <circle cx="184" cy="66" r="27" fill="#f2a65a" ${artStroke}/>
      <text x="184" y="77" font-size="30" font-weight="900" fill="#fff" text-anchor="middle">9</text>
      <circle cx="184" cy="122" r="27" fill="#a99bd8" ${artStroke} opacity=".92"/>
      <text x="184" y="133" font-size="30" font-weight="900" fill="#fff" text-anchor="middle">6</text>
      <circle cx="184" cy="176" r="27" fill="#7db8e8" ${artStroke}/>
      <text x="184" y="187" font-size="27" font-weight="900" fill="#fff" text-anchor="middle">10</text>
      <circle cx="92" cy="74" r="6" fill="#fff" ${artStroke}/><circle cx="157" cy="66" r="6" fill="#fff" ${artStroke}/>
      <circle cx="92" cy="170" r="6" fill="#fff" ${artStroke}/><circle cx="157" cy="176" r="6" fill="#fff" ${artStroke}/>`),
    // 🐍 算式貪食蛇：圓潤蛇身＋蘋果答案
    snake: () => artBase('snake', '#d9f2e4', '#6fb7a5', `
      <path d="M40,186 Q40,140 84,140 Q128,140 128,104 Q128,68 168,66" fill="none" stroke="#4f9d7d" stroke-width="34" stroke-linecap="round"/>
      <path d="M40,186 Q40,140 84,140 Q128,140 128,104 Q128,68 168,66" fill="none" stroke="#7fc8a9" stroke-width="24" stroke-linecap="round"/>
      <path d="M52,162 q6,10 16,12 M96,128 q10,2 18,-4 M116,92 q10,-2 16,-10" fill="none" stroke="#fdf6e9" stroke-width="6" stroke-linecap="round" opacity=".8"/>
      <circle cx="178" cy="64" r="27" fill="#8fd0b2" ${artStroke}/>
      <ellipse cx="186" cy="74" rx="13" ry="9" fill="#eafaf1"/>
      <circle cx="170" cy="56" r="4.6" fill="${ART_INK}"/><circle cx="188" cy="56" r="4.6" fill="${ART_INK}"/>
      <circle cx="171.6" cy="54.4" r="1.6" fill="#fff"/><circle cx="189.6" cy="54.4" r="1.6" fill="#fff"/>
      <circle cx="161" cy="66" r="5" fill="#f2a6a0" opacity=".8"/><circle cx="197" cy="66" r="5" fill="#f2a6a0" opacity=".8"/>
      <path d="M204,70 q14,2 18,-6 M222,64 l7,-7 M222,64 l9,1" fill="none" stroke="#ef8f7b" stroke-width="4" stroke-linecap="round"/>
      <g><path d="M66,74 q-16,-20 2,-34 q8,-6 14,2 q6,-8 14,-2 q18,14 2,34 q-8,10 -16,6 q-8,4 -16,-6Z" fill="#ef8f7b" ${artStroke}/>
        <path d="M82,42 q2,-12 12,-16" fill="none" stroke="#8a6a4a" stroke-width="5" stroke-linecap="round"/>
        <path d="M94,26 q16,-8 22,4 q-14,8 -22,-4Z" fill="#7fc8a9" ${artStroke}/>
        <text x="82" y="72" font-size="27" font-weight="900" fill="#fff" text-anchor="middle">8</text></g>
      ${artBadge(176, 150, '5+3', '#f2a65a', 6, 62)}
      <circle cx="66" cy="196" r="7" fill="#f6d492" ${artStroke}/><circle cx="196" cy="196" r="6" fill="#f0a6c0" ${artStroke}/>`),
    // 🍉 忍者切水果：西瓜劈兩半＋刀光
    fruitNinja: () => artBase('fruitNinja', '#ffe0d6', '#f0a08a', `
      <path class="ga-anim ga-slash" d="M28,178 Q120,66 214,40" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" opacity=".9"/>
      <path d="M28,178 Q120,66 214,40" fill="none" stroke="#bfe3f5" stroke-width="4" stroke-linecap="round"/>
      <g transform="rotate(-16 84 128)">
        <path d="M28,128 A56,56 0 0 1 140,128 Z" fill="#5aa873" ${artStroke}/>
        <path d="M38,128 A46,46 0 0 1 130,128 Z" fill="#fdf6e9"/>
        <path d="M46,128 A38,38 0 0 1 122,128 Z" fill="#f28b82"/>
        <ellipse cx="66" cy="104" rx="4" ry="6" fill="${ART_INK}"/><ellipse cx="86" cy="94" rx="4" ry="6" fill="${ART_INK}"/><ellipse cx="104" cy="106" rx="4" ry="6" fill="${ART_INK}"/>
      </g>
      <g transform="rotate(18 162 142)">
        <path d="M112,142 A50,50 0 0 0 212,142 Z" fill="#5aa873" ${artStroke}/>
        <path d="M121,142 A41,41 0 0 0 203,142 Z" fill="#fdf6e9"/>
        <path d="M129,142 A33,33 0 0 0 195,142 Z" fill="#f6a09a"/>
        <ellipse cx="146" cy="160" rx="3.6" ry="5.4" fill="${ART_INK}"/><ellipse cx="166" cy="166" rx="3.6" ry="5.4" fill="${ART_INK}"/><ellipse cx="184" cy="158" rx="3.6" ry="5.4" fill="${ART_INK}"/>
      </g>
      <circle cx="58" cy="66" r="21" fill="#f7b26a" ${artStroke}/>
      <path d="M58,45 v42 M40,56 q18,12 36,0 M40,78 q18,-12 36,0" fill="none" stroke="#fdf6e9" stroke-width="3.4"/>
      <path d="M58,45 q4,-12 16,-13 q-2,12 -16,13Z" fill="#7fc8a9" ${artStroke}/>
      <circle cx="120" cy="86" r="6" fill="#f28b82"/><circle cx="140" cy="104" r="4.6" fill="#f6a09a"/><circle cx="104" cy="66" r="4.6" fill="#f28b82"/>
      ${artBadge(64, 198, '5+5', '#7db8e8', -6, 62)}${artBadge(182, 196, '10', '#7fc8a9', 6, 52)}`),
    // 🏴‍☠️ 算式海賊王：海盜船＋砲彈算式
    catchMath: () => artBase('catchMath', '#d6ecfa', '#7db8e8', `
      <circle cx="196" cy="48" r="17" fill="#f9e2ae"/><circle cx="196" cy="48" r="17" fill="none" stroke="rgba(255,255,255,.7)" stroke-width="2.5"/>
      <rect x="114" y="34" width="7" height="104" rx="3" fill="#8a6a4a" ${artStroke}/>
      <path d="M121,44 Q164,58 158,96 Q140,86 121,92Z" fill="#fdf6e9" ${artStroke}/>
      <path d="M114,52 Q82,64 86,94 Q100,86 114,90Z" fill="#fdeeda" ${artStroke}/>
      <circle cx="140" cy="70" r="10" fill="#fff" ${artStroke}/>
      <circle cx="136" cy="69" r="2.6" fill="${ART_INK}"/><circle cx="144" cy="69" r="2.6" fill="${ART_INK}"/>
      <path d="M134,78 h12 M137,78 v4 M143,78 v4" stroke="${ART_INK}" stroke-width="2.2" stroke-linecap="round"/>
      <path class="ga-anim ga-sway" d="M121,34 Q142,26 156,34 Q142,42 121,42Z" fill="#ef8f7b" ${artStroke}/>
      <path d="M44,138 h152 l-18,44 q-58,14 -116,0Z" fill="#b07a4f" ${artStroke}/>
      <path d="M44,138 h152 l-5,14 H50Z" fill="#c98f5f"/>
      <path d="M62,166 h116 M74,180 h92" stroke="rgba(90,58,32,.45)" stroke-width="4" stroke-linecap="round"/>
      <circle cx="86" cy="158" r="8" fill="#f9e2ae" ${artStroke}/><circle cx="120" cy="158" r="8" fill="#f9e2ae" ${artStroke}/><circle cx="154" cy="158" r="8" fill="#f9e2ae" ${artStroke}/>
      <rect x="168" y="112" width="34" height="15" rx="7" fill="#5a6b85" ${artStroke} transform="rotate(-18 185 120)"/>
      <circle cx="212" cy="94" r="17" fill="#44536b" ${artStroke}/>
      <text x="212" y="101" font-size="17" font-weight="900" fill="#fff" text-anchor="middle">8</text>
      <path d="M192,108 q8,4 12,10 M186,118 q10,2 16,8" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>
      <path d="M18,202 q16,-13 32,0 q16,13 32,0 q16,-13 32,0 q16,13 32,0 q16,-13 32,0 q16,13 32,0" fill="none" stroke="#eaf6fd" stroke-width="7" stroke-linecap="round"/>
      ${artBadge(58, 74, '4+4', '#f2a65a', -8, 62)}`),
    // 🔨 算式打地鼠：三個洞＋舉牌地鼠＋槌子
    whackMath: () => artBase('whackMath', '#fdeeda', '#a8cf9a', `
      <ellipse cx="120" cy="196" rx="96" ry="26" fill="#8fbf7f"/>
      <path d="M44,186 q4,-12 10,0 M186,190 q4,-12 10,0 M96,204 q4,-10 9,0" fill="none" stroke="#5aa873" stroke-width="4" stroke-linecap="round"/>
      <ellipse cx="52" cy="168" rx="30" ry="12" fill="#8a6a4a" ${artStroke}/>
      <ellipse cx="188" cy="168" rx="30" ry="12" fill="#8a6a4a" ${artStroke}/>
      <g><circle cx="52" cy="146" r="19" fill="#c9a27e" ${artStroke}/>
        <circle cx="38" cy="132" r="7" fill="#c9a27e" ${artStroke}/><circle cx="66" cy="132" r="7" fill="#c9a27e" ${artStroke}/>
        <circle cx="38" cy="132" r="3" fill="#f0c6c0"/><circle cx="66" cy="132" r="3" fill="#f0c6c0"/>
        <circle cx="46" cy="144" r="2.8" fill="${ART_INK}"/><circle cx="58" cy="144" r="2.8" fill="${ART_INK}"/>
        <ellipse cx="52" cy="152" rx="6" ry="4.6" fill="#f6cfa8"/><rect x="49" y="155" width="6" height="7" rx="2" fill="#fff" ${artStroke}/></g>
      <g><circle cx="188" cy="150" r="17" fill="#c9a27e" ${artStroke}/>
        <circle cx="176" cy="137" r="6.4" fill="#c9a27e" ${artStroke}/><circle cx="200" cy="137" r="6.4" fill="#c9a27e" ${artStroke}/>
        <path d="M180,148 q3,-3 6,0 M192,148 q3,-3 6,0" fill="none" stroke="${ART_INK}" stroke-width="2.6" stroke-linecap="round"/>
        <ellipse cx="188" cy="156" rx="5.4" ry="4.2" fill="#f6cfa8"/><rect x="185.4" y="159" width="5.4" height="6.4" rx="2" fill="#fff" ${artStroke}/></g>
      <ellipse cx="120" cy="188" rx="38" ry="14" fill="#77573c" ${artStroke}/>
      <path d="M92,188 v-34 q0,-16 14,-20 h28 q14,4 14,20 v34Z" fill="#c9a27e" ${artStroke}/>
      <ellipse cx="120" cy="168" rx="17" ry="20" fill="#f6e3c8"/>
      <circle cx="98" cy="122" r="10" fill="#c9a27e" ${artStroke}/><circle cx="142" cy="122" r="10" fill="#c9a27e" ${artStroke}/>
      <circle cx="98" cy="122" r="4.6" fill="#f0c6c0"/><circle cx="142" cy="122" r="4.6" fill="#f0c6c0"/>
      <circle cx="120" cy="132" r="24" fill="#d8b48f" ${artStroke}/>
      <circle cx="111" cy="128" r="3.4" fill="${ART_INK}"/><circle cx="129" cy="128" r="3.4" fill="${ART_INK}"/>
      <circle cx="103" cy="137" r="5" fill="#f2a6a0" opacity=".8"/><circle cx="137" cy="137" r="5" fill="#f2a6a0" opacity=".8"/>
      <ellipse cx="120" cy="138" rx="7.4" ry="5.6" fill="#f6cfa8"/><rect x="116" y="142" width="8" height="9" rx="2.4" fill="#fff" ${artStroke}/>
      <rect x="86" y="52" width="68" height="42" rx="12" fill="#fdf6e9" ${artStroke} transform="rotate(-5 120 73)"/>
      <text x="120" y="82" font-size="27" font-weight="900" fill="${ART_INK}" text-anchor="middle" transform="rotate(-5 120 73)">2+5</text>
      <path d="M104,94 v14 M136,94 v14" stroke="#8a6a4a" stroke-width="5" stroke-linecap="round"/>
      <g class="ga-anim ga-sway"><rect x="158" y="30" width="16" height="52" rx="8" fill="#b07a4f" ${artStroke} transform="rotate(38 166 56)"/>
        <rect x="138" y="14" width="58" height="34" rx="14" fill="#ef8f7b" ${artStroke} transform="rotate(38 167 31)"/>
        <path d="M150,20 l34,26" stroke="rgba(255,255,255,.55)" stroke-width="6" stroke-linecap="round"/></g>
      ${artSpark(172, 92, 11, '#f6d492', '-0.2')}`),
    // 🪨 深溝打蟲大戰：隧道＋火把＋蜘蛛＋丟出的答案石頭
    trenchBug: () => artBase('trenchBug', '#d8d2ea', '#8b84b8', `
      <path d="M40,208 V118 Q40,44 120,44 Q200,44 200,118 V208 L168,208 V122 Q168,76 120,76 Q72,76 72,122 V208Z" fill="#7a739e" ${artStroke}/>
      <path d="M58,96 h22 M160,96 h22 M52,150 h18 M170,150 h18 M96,56 h20 M130,56 h16" stroke="rgba(255,255,255,.35)" stroke-width="5" stroke-linecap="round"/>
      <path d="M72,208 V122 Q72,76 120,76 Q168,76 168,122 V208Z" fill="#4c4a6e"/>
      <circle cx="120" cy="150" r="42" fill="#f9e2ae" opacity=".22"/>
      <g><rect x="82" y="128" width="8" height="30" rx="3" fill="#8a6a4a" ${artStroke}/>
        <path class="ga-anim ga-flicker" d="M86,100 q13,16 0,30 q-13,-14 0,-30Z" fill="#f7b26a" ${artStroke}/>
        <path d="M86,112 q7,9 0,17 q-7,-8 0,-17Z" fill="#fde9b8"/></g>
      <path d="M140,76 v34" stroke="rgba(255,255,255,.75)" stroke-width="2.6" stroke-dasharray="1 6" stroke-linecap="round"/>
      <g><path d="M122,112 q-18,-12 -26,2 M122,124 q-20,-2 -28,12 M158,112 q18,-12 26,2 M158,124 q20,-2 28,12 M126,134 q-14,12 -24,10 M154,134 q14,12 24,10" fill="none" stroke="${ART_INK}" stroke-width="5" stroke-linecap="round"/>
        <ellipse cx="140" cy="122" rx="21" ry="18" fill="#5d5a80" ${artStroke}/>
        <circle cx="140" cy="106" r="13" fill="#6e6a94" ${artStroke}/>
        <circle cx="135" cy="104" r="3" fill="#fff"/><circle cx="145" cy="104" r="3" fill="#fff"/>
        <circle cx="135" cy="105" r="1.5" fill="${ART_INK}"/><circle cx="145" cy="105" r="1.5" fill="${ART_INK}"/>
        <path d="M134,114 q6,5 12,0" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="140" cy="124" r="6" fill="#f0a6c0" opacity=".85"/></g>
      <path d="M36,196 Q70,168 102,158" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 11" opacity=".85"/>
      <polygon points="102,138 128,146 122,172 96,168 90,150" fill="#a8b6cc" ${artStroke}/>
      <polygon points="102,138 112,152 96,168 90,150" fill="rgba(255,255,255,.4)"/>
      <text x="109" y="163" font-size="24" font-weight="900" fill="#fff" text-anchor="middle">9</text>
      <polygon points="52,208 64,182 78,208" fill="#a99bd8" ${artStroke}/>
      <polygon points="170,208 184,178 198,208" fill="#7db8e8" ${artStroke}/>
      ${artBadge(120, 34, '6+3', '#f2a65a', 0, 62)}`),
    // 🏎️ 極速數學賽車：帥氣賽車＋終點旗＋速度線
    mathRace: () => artBase('mathRace', '#d6ecfa', '#8fb8dd', `
      <path d="M14,74 h44 M8,100 h52 M18,126 h36" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".8"/>
      <g><rect x="188" y="30" width="6" height="58" fill="#8a6a4a" ${artStroke}/>
        ${[0, 1, 2].map(r => [0, 1, 2, 3].map(c => `<rect x="${194 + c * 11}" y="${30 + r * 11}" width="11" height="11" fill="${(r + c) % 2 ? ART_INK : '#fff'}"/>`).join('')).join('')}
        <rect x="194" y="30" width="44" height="33" fill="none" ${artStroke}/></g>
      <rect x="20" y="182" width="200" height="26" rx="10" fill="#5a6b85"/>
      <path d="M30,195 h26 M72,195 h26 M114,195 h26 M156,195 h26 M198,195 h16" stroke="#fdf6e9" stroke-width="6" stroke-linecap="round"/>
      <path d="M34,168 Q40,140 78,134 L104,104 Q112,94 128,94 L156,94 Q172,94 184,112 L196,130 Q216,136 214,154 Q213,168 196,168 L182,168 A24,24 0 0 0 134,168 L104,168 A24,24 0 0 0 56,168 L44,168 Q32,168 34,168Z" fill="#ef8f7b" ${artStroke}/>
      <path d="M104,106 L88,132 L122,132 L122,106Z M132,106 L132,132 L172,132 L156,106Z" fill="#bfe3f5" ${artStroke}/>
      <path d="M40,150 Q110,138 208,148" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="6" stroke-linecap="round"/>
      <polygon points="30,132 58,124 62,138 36,144" fill="#44536b" ${artStroke}/>
      <rect x="44" y="140" width="8" height="16" fill="#44536b" ${artStroke}/>
      <circle cx="80" cy="168" r="23" fill="#33415c" ${artStroke}/>
      <circle cx="80" cy="168" r="11" fill="#dbe7fa" ${artStroke}/>
      <path d="M80,159 v18 M71,168 h18" stroke="#8fa5c4" stroke-width="3.4" stroke-linecap="round"/>
      <circle cx="158" cy="168" r="23" fill="#33415c" ${artStroke}/>
      <circle cx="158" cy="168" r="11" fill="#dbe7fa" ${artStroke}/>
      <path d="M158,159 v18 M149,168 h18" stroke="#8fa5c4" stroke-width="3.4" stroke-linecap="round"/>
      <circle cx="120" cy="150" r="14" fill="#fdf6e9" ${artStroke}/>
      <text x="120" y="158" font-size="19" font-weight="900" fill="#e8835a" text-anchor="middle">7</text>
      <ellipse cx="206" cy="150" rx="8" ry="6" fill="#f9e2ae" ${artStroke}/>
      ${artBadge(70, 52, '3+4', '#7fc8a9', -6, 62)}`),
    // ⚖️ 天秤比大小：傾斜天秤＋砝碼
    scaleMath: () => artBase('scaleMath', '#e6e0f5', '#a99bd8', `
      <circle cx="120" cy="52" r="13" fill="#f6d492" ${artStroke}/>
      <path d="M120,65 v104" stroke="${ART_INK}" stroke-width="9" stroke-linecap="round"/>
      <path d="M88,196 h64 l8,14 H80Z" fill="#8b7fc7" ${artStroke}/>
      <rect x="98" y="176" width="44" height="16" rx="7" fill="#a99bd8" ${artStroke}/>
      <g transform="rotate(-7 120 72)">
        <path d="M36,72 h168" stroke="${ART_INK}" stroke-width="8" stroke-linecap="round"/>
        <circle cx="36" cy="72" r="8" fill="#f2a65a" ${artStroke}/><circle cx="204" cy="72" r="8" fill="#7db8e8" ${artStroke}/>
      </g>
      <path d="M36,66 L18,118 M36,66 L54,118 M36,66 v52" stroke="#8fa5c4" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M8,118 Q36,142 64,118 L58,132 Q36,148 14,132Z" fill="#f2a65a" ${artStroke}/>
      <g><path d="M22,118 v-16 q0,-8 9,-8 h10 q9,0 9,8 v16Z" fill="#5a6b85" ${artStroke}/>
        <path d="M28,94 q8,-10 16,0" fill="none" stroke="#5a6b85" stroke-width="6" stroke-linecap="round"/>
        <text x="36" y="114" font-size="15" font-weight="900" fill="#fff" text-anchor="middle">1kg</text></g>
      <path d="M204,84 L186,134 M204,84 L222,134 M204,84 v50" stroke="#8fa5c4" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M176,134 Q204,158 232,134 L226,148 Q204,164 182,148Z" fill="#7db8e8" ${artStroke}/>
      <g><path d="M188,134 v-13 q0,-7 8,-7 h8 q8,0 8,7 v13Z" fill="#7a8aa5" ${artStroke}/>
        <path d="M193,114 q7,-8 14,0" fill="none" stroke="#7a8aa5" stroke-width="5.4" stroke-linecap="round"/>
        <text x="200" y="131" font-size="13" font-weight="900" fill="#fff" text-anchor="middle">500g</text></g>
      ${artBadge(120, 112, '誰重？', '#ef8f7b', 0, 78)}
      <path d="M64,52 q10,-12 24,-8 M152,44 q14,-4 24,8" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>`),
    // 📝 數學應用題：故事書＋思考泡泡＋鉛筆
    wordProblem: () => artBase('wordProblem', '#fdeeda', '#f0c08a', `
      <path d="M120,84 Q92,66 52,74 V178 Q92,170 120,188 Q148,170 188,178 V74 Q148,66 120,84Z" fill="#fdf6e9" ${artStroke}/>
      <path d="M120,84 V188" stroke="#e8d5b5" stroke-width="4"/>
      <path d="M66,96 q22,-5 40,4 M66,116 q22,-5 40,4 M66,136 q22,-5 40,4 M134,100 q18,-9 40,-4 M134,120 q18,-9 40,-4" fill="none" stroke="#c9d4e6" stroke-width="5" stroke-linecap="round"/>
      <path d="M52,74 Q92,66 120,84 Q148,66 188,74 L188,62 Q148,54 120,72 Q92,54 52,62Z" fill="#ef8f7b" ${artStroke}/>
      <g><ellipse cx="86" cy="158" rx="17" ry="15" fill="#f28b82" ${artStroke}/>
        <path d="M86,144 q2,-10 10,-13" fill="none" stroke="#8a6a4a" stroke-width="4.4" stroke-linecap="round"/>
        <path d="M96,131 q13,-6 18,4 q-11,6 -18,-4Z" fill="#7fc8a9" ${artStroke}/>
        <ellipse cx="79" cy="152" rx="4" ry="6" fill="rgba(255,255,255,.65)"/></g>
      <g><circle cx="152" cy="156" r="19" fill="#fff" ${artStroke}/>
        <circle cx="152" cy="156" r="13" fill="#bfe3f5"/>
        <path d="M166,170 L188,192" stroke="#8a6a4a" stroke-width="9" stroke-linecap="round"/>
        <path d="M145,150 q4,-6 11,-5" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>
      <g class="ga-anim ga-float"><rect x="66" y="14" width="108" height="44" rx="20" fill="#fff" ${artStroke}/>
        <polygon points="104,56 118,56 106,72" fill="#fff" ${artStroke}/>
        <text x="120" y="44" font-size="24" font-weight="900" fill="${ART_INK}" text-anchor="middle">5 + 3 = ?</text></g>
      <g transform="rotate(32 196 150)"><rect x="188" y="104" width="15" height="62" rx="4" fill="#f6d492" ${artStroke}/>
        <polygon points="188,166 203,166 195.5,186" fill="#f6cfa8" ${artStroke}/>
        <polygon points="192.5,178 198.5,178 195.5,186" fill="${ART_INK}"/>
        <rect x="188" y="104" width="15" height="12" fill="#f0a6c0" ${artStroke}/></g>`),
    // 🍕 分數披薩店：整片披薩＋拉起的一片起司
    fractionPizza: () => artBase('fractionPizza', '#ffe3d3', '#f2a65a', `
      <circle cx="104" cy="132" r="74" fill="#f2c078" ${artStroke}/>
      <circle cx="104" cy="132" r="62" fill="#f9d976"/>
      <path d="M104,70 v124 M42,132 h124 M60,88 l88,88 M148,88 l-88,88" stroke="#e8a34f" stroke-width="4" stroke-linecap="round"/>
      <circle cx="76" cy="104" r="11" fill="#ef8f7b" ${artStroke}/><circle cx="128" cy="96" r="11" fill="#ef8f7b" ${artStroke}/>
      <circle cx="82" cy="158" r="11" fill="#ef8f7b" ${artStroke}/><circle cx="132" cy="152" r="11" fill="#ef8f7b" ${artStroke}/>
      <circle cx="104" cy="132" r="9" fill="#f28b82" ${artStroke}/>
      <path d="M64,128 q8,-8 16,0 M116,122 q8,-8 16,0 M92,172 q8,-8 16,0" fill="none" stroke="#7fc8a9" stroke-width="6" stroke-linecap="round"/>
      <g class="ga-anim ga-float"><polygon points="150,52 214,30 196,96" fill="#f9d976" ${artStroke}/>
        <path d="M214,30 Q224,62 196,96" fill="none" stroke="#f2c078" stroke-width="15" stroke-linecap="round"/>
        <circle cx="182" cy="58" r="10" fill="#ef8f7b" ${artStroke}/>
        <path d="M162,72 q-6,26 4,40 M178,80 q-2,22 8,34" fill="none" stroke="#f9d976" stroke-width="6" stroke-linecap="round"/></g>
      ${artBadge(66, 44, '1/4', '#c97b9a', -8, 58)}
      <g transform="rotate(-24 196 176)"><circle cx="196" cy="160" r="17" fill="#dbe7fa" ${artStroke}/>
        <circle cx="196" cy="160" r="5" fill="#8fa5c4"/><rect x="191" y="174" width="10" height="30" rx="5" fill="#8a6a4a" ${artStroke}/></g>`),
    // 🧮 直式計算擂台：直式算式板＋進位＋擂台繩
    columnMath: () => artBase('columnMath', '#e3def7', '#8b7fc7', `
      <rect x="58" y="26" width="124" height="162" rx="16" fill="#fdf6e9" ${artStroke}/>
      <rect x="58" y="26" width="124" height="26" rx="13" fill="#a99bd8"/>
      <circle cx="76" cy="39" r="5" fill="#fff"/><circle cx="164" cy="39" r="5" fill="#fff"/>
      <text x="120" y="46" font-size="16" font-weight="900" fill="#fff" text-anchor="middle">直式擂台</text>
      <circle cx="96" cy="70" r="11" fill="#fde3ec" stroke="#f0a6c0" stroke-width="2.5"/>
      <text x="96" y="76" font-size="15" font-weight="900" fill="#c97b9a" text-anchor="middle">1</text>
      <text x="128" y="100" font-size="42" font-weight="900" fill="${ART_INK}" text-anchor="middle" letter-spacing="6">47</text>
      <text x="76" y="140" font-size="36" font-weight="900" fill="#ef8f7b" text-anchor="middle">+</text>
      <text x="128" y="140" font-size="42" font-weight="900" fill="${ART_INK}" text-anchor="middle" letter-spacing="6">38</text>
      <path d="M74,152 h96" stroke="${ART_INK}" stroke-width="5" stroke-linecap="round"/>
      <text x="128" y="186" font-size="40" font-weight="900" fill="#5aa873" text-anchor="middle" letter-spacing="6">85</text>
      <path d="M14,196 h212 M14,214 h212" stroke="#ef8f7b" stroke-width="7" stroke-linecap="round"/>
      <path d="M14,205 h212" stroke="#7db8e8" stroke-width="7" stroke-linecap="round"/>
      <rect x="8" y="186" width="12" height="40" rx="5" fill="#5a6b85" ${artStroke}/>
      <rect x="220" y="186" width="12" height="40" rx="5" fill="#5a6b85" ${artStroke}/>
      <g><path d="M196,58 q22,-4 24,16 q2,18 -14,22 l-4,14 h-18 l-2,-16 q-14,-6 -10,-20 q4,-14 24,-16Z" fill="#f28b82" ${artStroke}/>
        <path d="M182,66 q14,-6 28,2" fill="none" stroke="rgba(255,255,255,.7)" stroke-width="5" stroke-linecap="round"/>
        <rect x="180" y="108" width="24" height="13" rx="5" fill="#fdf6e9" ${artStroke}/></g>
      ${artBadge(40, 70, '進位', '#7fc8a9', -8, 62)}`),
    // 📖 看說明猜成語：展開卷軸＋說明文字行＋問號印章＋竹葉
    meaning: () => artBase('meaning', '#dcf2e2', '#7fc8a9', `
      <path d="M30,210 V70 M210,210 V58" stroke="#5aa873" stroke-width="12" stroke-linecap="round"/>
      <path d="M24,112 h12 M24,154 h12 M204,104 h12 M204,148 h12" stroke="#dcf2e2" stroke-width="4" stroke-linecap="round"/>
      <path d="M30,72 q-24,-18 -36,-6 q18,17 36,6Z M210,60 q24,-18 36,-6 q-18,17 -36,6Z" fill="#8fd0b2" ${artStroke}/>
      <rect x="56" y="40" width="128" height="152" rx="12" fill="#fdf6e9" ${artStroke}/>
      <rect x="44" y="30" width="152" height="20" rx="10" fill="#b07a4f" ${artStroke}/>
      <rect x="44" y="182" width="152" height="20" rx="10" fill="#b07a4f" ${artStroke}/>
      <circle cx="44" cy="40" r="10" fill="#8a6a4a" ${artStroke}/><circle cx="196" cy="40" r="10" fill="#8a6a4a" ${artStroke}/>
      <circle cx="44" cy="192" r="10" fill="#8a6a4a" ${artStroke}/><circle cx="196" cy="192" r="10" fill="#8a6a4a" ${artStroke}/>
      <text x="120" y="80" font-size="21" font-weight="900" fill="#5aa873" text-anchor="middle">說 明</text>
      <path d="M74,98 h92 M74,118 h92 M74,138 h58" stroke="#c9d4e6" stroke-width="6" stroke-linecap="round"/>
      <path d="M74,98 h34 M74,118 h26" stroke="#8fd0b2" stroke-width="6" stroke-linecap="round"/>
      <g class="ga-anim ga-float"><circle cx="152" cy="150" r="27" fill="#ef8f7b" ${artStroke}/>
        <text x="152" y="164" font-size="38" font-weight="900" fill="#fff" text-anchor="middle">？</text></g>
      <rect x="70" y="148" width="30" height="30" rx="6" fill="#d96a5a" ${artStroke} transform="rotate(-6 85 163)"/>
      <text x="85" y="171" font-size="20" font-weight="900" fill="#fff" text-anchor="middle" transform="rotate(-6 85 163)">語</text>
      ${artBadge(120, 218, '猜成語', '#5aa873', 0, 82)}`),
    // ✏️ 成語填空：四字方格缺一字＋浮起的正確字＋鉛筆
    blank: () => artBase('blank', '#fde3ec', '#e8a0b8', `
      <path class="ga-anim ga-dash" d="M174,84 v34" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 11"/>
      <polygon points="174,128 164,112 184,112" fill="#f6d492" ${artStroke}/>
      <g class="ga-anim ga-float"><rect x="146" y="28" width="56" height="56" rx="13" fill="#7fc8a9" ${artStroke}/>
        <rect x="154" y="36" width="40" height="40" rx="8" fill="none" stroke="rgba(255,255,255,.65)" stroke-width="2.5"/>
        <text x="174" y="70" font-size="34" font-weight="900" fill="#fff" text-anchor="middle">睛</text></g>
      ${['畫', '龍', '點'].map((ch, i) => `
        <rect x="${24 + i * 50}" y="132" width="44" height="56" rx="12" fill="#fdf6e9" ${artStroke}/>
        <text x="${46 + i * 50}" y="171" font-size="32" font-weight="900" fill="${ART_INK}" text-anchor="middle">${ch}</text>`).join('')}
      <rect x="174" y="132" width="44" height="56" rx="12" fill="rgba(255,255,255,.55)" stroke="#d96a8a" stroke-width="3.4" stroke-dasharray="7 6"/>
      <text x="196" y="171" font-size="30" font-weight="900" fill="#d96a8a" text-anchor="middle">？</text>
      <g transform="rotate(28 62 66)"><rect x="54" y="24" width="16" height="62" rx="4" fill="#f6d492" ${artStroke}/>
        <polygon points="54,86 70,86 62,106" fill="#f6cfa8" ${artStroke}/>
        <polygon points="58.6,97 65.4,97 62,106" fill="${ART_INK}"/>
        <rect x="54" y="24" width="16" height="13" fill="#f0a6c0" ${artStroke}/></g>
      <rect x="72" y="42" width="64" height="30" rx="15" fill="#fff" ${artStroke}/>
      <text x="104" y="63" font-size="16" font-weight="900" fill="#c97b9a" text-anchor="middle">ㄐㄧㄥ</text>
      ${artBadge(66, 214, '填空', '#c97b9a', -5, 66)}`),
    // 🐸 青蛙過河：青蛙跳荷葉＋河面波紋＋香蒲
    frogRiver: () => artBase('frogRiver', '#d7f0e2', '#6fb7a5', `
      <path d="M18,196 q16,-13 32,0 q16,13 32,0 q16,-13 32,0 q16,13 32,0 q16,-13 32,0 q16,13 32,0" fill="none" stroke="#eafaf1" stroke-width="7" stroke-linecap="round"/>
      <path d="M30,168 q14,-11 28,0 q14,11 28,0 M154,168 q14,-11 28,0 q14,11 28,0" fill="none" stroke="rgba(255,255,255,.65)" stroke-width="6" stroke-linecap="round"/>
      <g><path d="M34,196 V118" stroke="#5aa873" stroke-width="6" stroke-linecap="round"/>
        <rect x="27" y="76" width="14" height="46" rx="7" fill="#b07a4f" ${artStroke}/>
        <path d="M34,196 q-18,-26 -26,-58 M34,196 q16,-22 30,-30" fill="none" stroke="#7fc8a9" stroke-width="7" stroke-linecap="round"/></g>
      <g><path d="M208,196 V128" stroke="#5aa873" stroke-width="6" stroke-linecap="round"/>
        <rect x="201" y="90" width="14" height="42" rx="7" fill="#b07a4f" ${artStroke}/>
        <path d="M208,196 q16,-24 24,-52" fill="none" stroke="#7fc8a9" stroke-width="7" stroke-linecap="round"/></g>
      <path d="M50,178 a36,19 0 1 0 72,0 l-36,-5Z" fill="#8fd0b2" ${artStroke}/>
      <text x="86" y="188" font-size="19" font-weight="900" fill="#2f6b4f" text-anchor="middle">成</text>
      <path d="M138,186 a38,20 0 1 0 76,0 l-38,-5Z" fill="#7fc8a9" ${artStroke}/>
      <text x="176" y="196" font-size="19" font-weight="900" fill="#2f6b4f" text-anchor="middle">語</text>
      <path class="ga-anim ga-dash" d="M64,150 Q120,58 176,158" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 12"/>
      <g class="ga-anim ga-float">
        <ellipse cx="86" cy="140" rx="17" ry="9" fill="#5aa873" ${artStroke} transform="rotate(24 86 140)"/>
        <ellipse cx="154" cy="140" rx="17" ry="9" fill="#5aa873" ${artStroke} transform="rotate(-24 154 140)"/>
        <ellipse cx="120" cy="122" rx="42" ry="36" fill="#8fd0b2" ${artStroke}/>
        <ellipse cx="120" cy="136" rx="25" ry="20" fill="#eafaf1"/>
        <circle cx="98" cy="88" r="14" fill="#8fd0b2" ${artStroke}/><circle cx="142" cy="88" r="14" fill="#8fd0b2" ${artStroke}/>
        <circle cx="98" cy="88" r="8.6" fill="#fff"/><circle cx="142" cy="88" r="8.6" fill="#fff"/>
        <circle cx="99" cy="90" r="4.4" fill="${ART_INK}"/><circle cx="143" cy="90" r="4.4" fill="${ART_INK}"/>
        <circle cx="100.6" cy="88.4" r="1.6" fill="#fff"/><circle cx="144.6" cy="88.4" r="1.6" fill="#fff"/>
        <path d="M104,120 q16,13 32,0" fill="none" stroke="${ART_INK}" stroke-width="4" stroke-linecap="round"/>
        <circle cx="92" cy="118" r="6.4" fill="#f2a6a0" opacity=".85"/><circle cx="148" cy="118" r="6.4" fill="#f2a6a0" opacity=".85"/>
        <ellipse cx="94" cy="152" rx="12" ry="7" fill="#7fc8a9" ${artStroke}/><ellipse cx="146" cy="152" rx="12" ry="7" fill="#7fc8a9" ${artStroke}/></g>
      ${artBadge(120, 44, 'ㄊㄧㄠˋ', '#f2a65a', 0, 84)}`),
    // 💬 句子填成語：句子卡＋成語膠囊填入空格＋引號泡泡
    context: () => artBase('context', '#d6ecfa', '#7db8e8', `
      <rect x="34" y="52" width="172" height="138" rx="18" fill="#fdf6e9" ${artStroke}/>
      <rect x="34" y="52" width="172" height="30" rx="15" fill="#7db8e8"/>
      <circle cx="56" cy="67" r="6" fill="#fff"/><circle cx="78" cy="67" r="6" fill="#fde3ec"/><circle cx="100" cy="67" r="6" fill="#fff3c4"/>
      <text x="178" y="75" font-size="19" font-weight="900" fill="#fff" text-anchor="middle">句子</text>
      <path d="M54,104 h62 M132,104 h54 M54,152 h132" stroke="#c9d4e6" stroke-width="7" stroke-linecap="round"/>
      <path d="M54,104 h30" stroke="#a8cbe8" stroke-width="7" stroke-linecap="round"/>
      <rect x="52" y="116" width="136" height="24" rx="12" fill="rgba(127,200,169,.18)" stroke="#7fc8a9" stroke-width="2.6" stroke-dasharray="6 5"/>
      <g class="ga-anim ga-float"><rect x="62" y="112" width="116" height="32" rx="16" fill="#7fc8a9" ${artStroke}/>
        <text x="120" y="135" font-size="21" font-weight="900" fill="#fff" text-anchor="middle">一心一意</text></g>
      <path d="M54,170 h84" stroke="#c9d4e6" stroke-width="7" stroke-linecap="round"/>
      <g><circle cx="52" cy="40" r="21" fill="#f0a6c0" ${artStroke}/>
        <text x="52" y="52" font-size="30" font-weight="900" fill="#fff" text-anchor="middle">“</text></g>
      <g><circle cx="192" cy="196" r="19" fill="#f2a65a" ${artStroke}/>
        <text x="192" y="207" font-size="27" font-weight="900" fill="#fff" text-anchor="middle">”</text></g>
      ${artBadge(76, 214, '選成語', '#5a9ec9', -4, 82)}`),
    // 🔍 成語方格尋寶：漢字方格＋圈出成語路徑＋放大鏡＋寶石
    search: () => artBase('search', '#fdeeda', '#f0c08a', `
      <rect x="42" y="34" width="148" height="148" rx="16" fill="#fdf6e9" ${artStroke}/>
      ${[['山', '水', '成', '語'], ['花', '尋', '寶', '月'], ['風', '雲', '星', '光'], ['日', '月', '同', '輝']].map((row, r) =>
        row.map((ch, c) => {
          const hot = (r === 0 && c >= 2) || (r === 1 && c >= 1 && c <= 2);
          return `<rect x="${52 + c * 34}" y="${44 + r * 34}" width="30" height="30" rx="8" fill="${hot ? '#fde3c2' : '#eef3fa'}"/>
            <text x="${67 + c * 34}" y="${67 + r * 34}" font-size="20" font-weight="900" fill="${hot ? '#c96a2e' : '#7a8aa5'}" text-anchor="middle">${ch}</text>`;
        }).join('')).join('')}
      <rect x="116" y="40" width="72" height="72" rx="15" fill="none" stroke="#ef8f7b" stroke-width="5.4"/>
      <circle cx="188" cy="40" r="8" fill="#ef8f7b" ${artStroke}/>
      <path d="M184,40 l3,3 l5,-6" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
      <g class="ga-anim ga-sway"><circle cx="186" cy="168" r="34" fill="rgba(191,227,245,.55)" ${artStroke}/>
        <path d="M168,150 q8,-10 20,-9" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
        <path d="M210,194 L232,216" stroke="#8a6a4a" stroke-width="13" stroke-linecap="round"/>
        <polygon points="186,146 204,164 186,192 168,164" fill="#7db8e8" ${artStroke}/>
        <polygon points="186,146 196,164 186,192 176,164" fill="rgba(255,255,255,.45)"/>
        <path d="M168,164 h36" stroke="rgba(255,255,255,.8)" stroke-width="3"/></g>
      ${artBadge(74, 208, '尋寶', '#e8835a', -5, 66)}`),
    // 🧐 挑錯字達人：句子裡錯字紅圈＋放大鏡＋正確字徽章
    typoHunt: () => artBase('typoHunt', '#e6e0f5', '#a99bd8', `
      <rect x="28" y="58" width="184" height="116" rx="18" fill="#fdf6e9" ${artStroke}/>
      <path d="M48,86 h144" stroke="#e3def7" stroke-width="5" stroke-linecap="round"/>
      ${'我門一起去玩'.split('').map((ch, i) =>
        `<text x="${58 + i * 27}" y="128" font-size="27" font-weight="900" fill="${i === 1 ? '#d96a5a' : ART_INK}" text-anchor="middle">${ch}</text>`).join('')}
      <ellipse cx="85" cy="118" rx="19" ry="23" fill="none" stroke="#ef8f7b" stroke-width="5" transform="rotate(-7 85 118)"/>
      <path d="M48,152 h96" stroke="#c9d4e6" stroke-width="7" stroke-linecap="round"/>
      <path d="M48,152 h40" stroke="#a99bd8" stroke-width="7" stroke-linecap="round"/>
      <g class="ga-anim ga-sway"><circle cx="184" cy="64" r="34" fill="rgba(191,227,245,.5)" ${artStroke}/>
        <path d="M164,44 q8,-10 21,-9" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
        <path d="M208,90 L228,112" stroke="#8a6a4a" stroke-width="13" stroke-linecap="round"/>
        <text x="184" y="78" font-size="38" font-weight="900" fill="#5a4a8a" text-anchor="middle">們</text></g>
      <g><circle cx="62" cy="196" r="20" fill="#7fc8a9" ${artStroke}/>
        <path d="M52,196 l7,8 l14,-16" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g>
      ${artBadge(142, 202, '找錯字', '#8b7fc7', 4, 82)}
      <path d="M40,40 q14,-12 30,-6 M170,34 q16,-4 28,8" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/>`),
    // 🏎️ 部首極速賽車：青綠賽車＋車門部首＋路邊國字牌＋終點旗
    radicalRace: () => artBase('radicalRace', '#d7f0e2', '#5aa873', `
      <path d="M12,70 h42 M6,96 h50 M16,122 h34" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".8"/>
      <g><rect x="196" y="26" width="6" height="52" fill="#8a6a4a" ${artStroke}/>
        ${[0, 1, 2].map(r => [0, 1, 2].map(c => `<rect x="${202 + c * 11}" y="${26 + r * 11}" width="11" height="11" fill="${(r + c) % 2 ? ART_INK : '#fff'}"/>`).join('')).join('')}
        <rect x="202" y="26" width="33" height="33" fill="none" ${artStroke}/></g>
      <g><rect x="150" y="40" width="42" height="42" rx="11" fill="#fdf6e9" ${artStroke}/>
        <text x="171" y="72" font-size="30" font-weight="900" fill="${ART_INK}" text-anchor="middle">河</text>
        <path d="M171,82 v18" stroke="#8a6a4a" stroke-width="6" stroke-linecap="round"/></g>
      <rect x="18" y="184" width="204" height="26" rx="10" fill="#5a6b85"/>
      <path d="M28,197 h26 M70,197 h26 M112,197 h26 M154,197 h26 M196,197 h16" stroke="#fdf6e9" stroke-width="6" stroke-linecap="round"/>
      <path d="M32,170 Q38,142 76,136 L102,106 Q110,96 126,96 L154,96 Q170,96 182,114 L194,132 Q214,138 212,156 Q211,170 194,170 L180,170 A24,24 0 0 0 132,170 L102,170 A24,24 0 0 0 54,170 L42,170 Q30,170 32,170Z" fill="#4fae94" ${artStroke}/>
      <path d="M102,108 L86,134 L120,134 L120,108Z M130,108 L130,134 L170,134 L154,108Z" fill="#d7f0e2" ${artStroke}/>
      <path d="M38,152 Q108,140 206,150" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="6" stroke-linecap="round"/>
      <polygon points="28,134 56,126 60,140 34,146" fill="#44536b" ${artStroke}/>
      <rect x="42" y="142" width="8" height="16" fill="#44536b" ${artStroke}/>
      <circle cx="78" cy="170" r="23" fill="#33415c" ${artStroke}/>
      <circle cx="78" cy="170" r="11" fill="#dbe7fa" ${artStroke}/>
      <path d="M78,161 v18 M69,170 h18" stroke="#8fa5c4" stroke-width="3.4" stroke-linecap="round"/>
      <circle cx="156" cy="170" r="23" fill="#33415c" ${artStroke}/>
      <circle cx="156" cy="170" r="11" fill="#dbe7fa" ${artStroke}/>
      <path d="M156,161 v18 M147,170 h18" stroke="#8fa5c4" stroke-width="3.4" stroke-linecap="round"/>
      <circle cx="117" cy="148" r="15" fill="#fdf6e9" ${artStroke}/>
      <text x="117" y="157" font-size="20" font-weight="900" fill="#2f7d63" text-anchor="middle">氵</text>
      <ellipse cx="204" cy="152" rx="8" ry="6" fill="#f9e2ae" ${artStroke}/>
      ${artBadge(66, 48, '部首', '#f2a65a', -6, 66)}`),
    // 📖 閱讀理解小偵探：故事書＋偵探帽＋放大鏡找線索＋腳印
    readingDetective: () => artBase('readingDetective', '#fdeeda', '#d9a05b', `
      <path d="M108,102 Q82,86 46,92 V186 Q82,180 108,196 Q134,180 170,186 V92 Q134,86 108,102Z" fill="#fdf6e9" ${artStroke}/>
      <path d="M108,102 V196" stroke="#e8d5b5" stroke-width="4"/>
      <path d="M60,112 q20,-5 36,3 M60,130 q20,-5 36,3 M60,148 q20,-5 36,3 M120,115 q16,-8 36,-3 M120,133 q16,-8 36,-3" fill="none" stroke="#c9d4e6" stroke-width="5" stroke-linecap="round"/>
      <path d="M46,92 Q82,86 108,102 Q134,86 170,92 L170,80 Q134,74 108,90 Q82,74 46,80Z" fill="#7fc8a9" ${artStroke}/>
      <g transform="rotate(-9 84 66)">
        <path d="M48,74 Q52,40 84,38 Q116,40 120,74Z" fill="#b07a4f" ${artStroke}/>
        <path d="M66,44 q18,-8 36,0" fill="none" stroke="#8a6a4a" stroke-width="6" stroke-linecap="round"/>
        <ellipse cx="84" cy="76" rx="50" ry="11" fill="#c98f5f" ${artStroke}/>
        <rect x="52" y="62" width="64" height="10" rx="5" fill="#8a6a4a"/></g>
      <g class="ga-anim ga-sway"><circle cx="176" cy="140" r="38" fill="rgba(191,227,245,.55)" ${artStroke}/>
        <path d="M152,118 q9,-11 24,-10" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
        <path d="M203,168 L226,194" stroke="#8a6a4a" stroke-width="13" stroke-linecap="round"/>
        ${artSpark(176, 140, 17, '#f6d492', '-0.4')}</g>
      <g fill="#c9a27e"><ellipse cx="42" cy="206" rx="8" ry="11" transform="rotate(-18 42 206)"/>
        <ellipse cx="66" cy="214" rx="8" ry="11" transform="rotate(14 66 214)"/>
        <ellipse cx="92" cy="206" rx="8" ry="11" transform="rotate(-18 92 206)"/></g>
      ${artBadge(196, 52, '找線索', '#c97b4a', 6, 82)}`),
    // 🖼️ Look & Choose：圖畫框裡蘋果樹＋單字牌＋勾勾
    enPicture: () => artBase('enPicture', '#d6ecfa', '#7db8e8', `
      <rect x="42" y="30" width="156" height="138" rx="16" fill="#b07a4f" ${artStroke}/>
      <rect x="54" y="42" width="132" height="114" rx="10" fill="#eaf6fd"/>
      <circle cx="158" cy="66" r="15" fill="#f9e2ae"/>
      <ellipse cx="84" cy="62" rx="24" ry="12" fill="#fff"/><ellipse cx="104" cy="56" rx="18" ry="11" fill="#fff"/>
      <path d="M54,156 Q92,116 128,140 Q158,120 186,142 V156Z" fill="#a8dcc0"/>
      <path d="M114,156 v-34" stroke="#8a6a4a" stroke-width="11" stroke-linecap="round"/>
      <circle cx="120" cy="94" r="34" fill="#8fd0b2" ${artStroke}/>
      <circle cx="98" cy="108" r="24" fill="#7fc8a9"/><circle cx="144" cy="108" r="24" fill="#7fc8a9"/>
      <g><circle cx="104" cy="88" r="10" fill="#ef8f7b" ${artStroke}/><path d="M104,78 q2,-7 8,-8" fill="none" stroke="#8a6a4a" stroke-width="3.4" stroke-linecap="round"/></g>
      <g><circle cx="136" cy="102" r="10" fill="#f28b82" ${artStroke}/><path d="M136,92 q2,-7 8,-8" fill="none" stroke="#8a6a4a" stroke-width="3.4" stroke-linecap="round"/></g>
      <circle cx="118" cy="116" r="9" fill="#ef8f7b" ${artStroke}/>
      <g class="ga-anim ga-float"><rect x="66" y="176" width="108" height="38" rx="19" fill="#fff" ${artStroke}/>
        <text x="112" y="202" font-size="25" font-weight="900" fill="${ART_INK}" text-anchor="middle">apple</text>
        <circle cx="156" cy="195" r="12" fill="#7fc8a9"/>
        <path d="M150,195 l4,5 l8,-10" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></g>
      <g transform="rotate(-10 36 190)"><rect x="18" y="172" width="36" height="36" rx="9" fill="#f2a65a" ${artStroke}/>
        <text x="36" y="198" font-size="24" font-weight="900" fill="#fff" text-anchor="middle">A</text></g>`),
    // ✍️ Complete the Word：字母方格缺一字母＋浮起的 a＋鉛筆
    enSpell: () => artBase('enSpell', '#e6e0f5', '#a99bd8', `
      <path class="ga-anim ga-dash" d="M120,86 v30" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 11"/>
      <polygon points="120,126 110,110 130,110" fill="#f6d492" ${artStroke}/>
      <g class="ga-anim ga-float"><rect x="92" y="28" width="56" height="56" rx="13" fill="#f0a6c0" ${artStroke}/>
        <rect x="100" y="36" width="40" height="40" rx="8" fill="none" stroke="rgba(255,255,255,.65)" stroke-width="2.5"/>
        <text x="120" y="70" font-size="36" font-weight="900" fill="#fff" text-anchor="middle">a</text></g>
      <rect x="34" y="130" width="52" height="60" rx="13" fill="#fdf6e9" ${artStroke}/>
      <text x="60" y="172" font-size="40" font-weight="900" fill="${ART_INK}" text-anchor="middle">c</text>
      <rect x="94" y="130" width="52" height="60" rx="13" fill="rgba(255,255,255,.55)" stroke="#c97b9a" stroke-width="3.4" stroke-dasharray="7 6"/>
      <text x="120" y="172" font-size="36" font-weight="900" fill="#c97b9a" text-anchor="middle">?</text>
      <rect x="154" y="130" width="52" height="60" rx="13" fill="#fdf6e9" ${artStroke}/>
      <text x="180" y="172" font-size="40" font-weight="900" fill="${ART_INK}" text-anchor="middle">t</text>
      <g transform="rotate(30 196 66)"><rect x="188" y="26" width="16" height="58" rx="4" fill="#f6d492" ${artStroke}/>
        <polygon points="188,84 204,84 196,104" fill="#f6cfa8" ${artStroke}/>
        <polygon points="192.6,95 199.4,95 196,104" fill="${ART_INK}"/>
        <rect x="188" y="26" width="16" height="13" fill="#7db8e8" ${artStroke}/></g>
      <g><circle cx="52" cy="62" r="19" fill="#fff" ${artStroke}/>
        <path d="M40,52 l6,-9 l6,8 M58,52 l6,-9 l6,8" fill="#f2c9a0" ${artStroke}/>
        <circle cx="52" cy="63" r="14" fill="#f6cfa8"/>
        <circle cx="47" cy="62" r="2.2" fill="${ART_INK}"/><circle cx="57" cy="62" r="2.2" fill="${ART_INK}"/>
        <path d="M48,68 q4,3 8,0 M36,66 h-8 M68,66 h8" fill="none" stroke="${ART_INK}" stroke-width="2.2" stroke-linecap="round"/></g>
      ${artBadge(120, 216, 'spell!', '#8b7fc7', 0, 78)}`),
    // 💬 Fill in the Blank：英文句子卡＋單字膠囊填入＋小貓
    enSentence: () => artBase('enSentence', '#d7f0e2', '#6fb7a5', `
      <rect x="30" y="56" width="180" height="124" rx="18" fill="#fdf6e9" ${artStroke}/>
      <rect x="30" y="56" width="180" height="30" rx="15" fill="#6fb7a5"/>
      <text x="120" y="77" font-size="17" font-weight="900" fill="#fff" text-anchor="middle">Fill in!</text>
      <text x="48" y="122" font-size="26" font-weight="900" fill="${ART_INK}">I</text>
      <rect x="68" y="96" width="74" height="34" rx="17" fill="rgba(242,166,90,.16)" stroke="#f2a65a" stroke-width="2.6" stroke-dasharray="6 5"/>
      <text x="148" y="122" font-size="24" font-weight="900" fill="${ART_INK}">a cat.</text>
      <g class="ga-anim ga-float"><rect x="71" y="92" width="68" height="34" rx="17" fill="#f2a65a" ${artStroke}/>
        <text x="105" y="116" font-size="21" font-weight="900" fill="#fff" text-anchor="middle">have</text></g>
      <path d="M52,148 h96 M52,166 h64" stroke="#c9d4e6" stroke-width="7" stroke-linecap="round"/>
      <g><path d="M168,146 l5,-13 l9,9 M192,146 l9,-9 l5,13" fill="#f2c9a0" ${artStroke}/>
        <circle cx="187" cy="158" r="21" fill="#f6cfa8" ${artStroke}/>
        <circle cx="180" cy="156" r="2.8" fill="${ART_INK}"/><circle cx="194" cy="156" r="2.8" fill="${ART_INK}"/>
        <path d="M183,164 q4,3 8,0 M162,162 h-11 M212,162 h-11" fill="none" stroke="${ART_INK}" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="173" cy="163" r="4.4" fill="#f2a6a0" opacity=".8"/><circle cx="201" cy="163" r="4.4" fill="#f2a6a0" opacity=".8"/></g>
      ${artBadge(74, 212, 'choose', '#4f9d7d', -4, 88)}`),
    // 🔊 Phonics Match：大喇叭＋聲波＋聲音積木 sh / ip
    enPhonics: () => artBase('enPhonics', '#fdeeda', '#f2a65a', `
      <path d="M138,66 q26,22 0,48 M156,50 q40,36 0,80 M174,36 q52,48 0,108" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".85"/>
      <path d="M138,66 q26,22 0,48" fill="none" stroke="#f6d492" stroke-width="5" stroke-linecap="round"/>
      <g class="ga-anim ga-sway">
        <path d="M44,84 h24 l52,-38 v96 l-52,-38 h-24Z" fill="#ef8f7b" ${artStroke}/>
        <path d="M104,58 q14,32 0,64" fill="none" stroke="rgba(255,255,255,.7)" stroke-width="7" stroke-linecap="round"/>
        <rect x="36" y="82" width="18" height="28" rx="7" fill="#c97b9a" ${artStroke}/>
        <path d="M58,112 l8,44 q2,12 15,11 q12,-1 10,-14 l-7,-41Z" fill="#5a6b85" ${artStroke}/></g>
      <g transform="rotate(-6 84 186)"><rect x="48" y="162" width="72" height="48" rx="13" fill="#7db8e8" ${artStroke}/>
        <text x="84" y="196" font-size="31" font-weight="900" fill="#fff" text-anchor="middle">sh</text></g>
      <text x="128" y="196" font-size="30" font-weight="900" fill="#fff" text-anchor="middle">+</text>
      <g transform="rotate(6 172 186)"><rect x="136" y="162" width="72" height="48" rx="13" fill="#7fc8a9" ${artStroke}/>
        <text x="172" y="196" font-size="31" font-weight="900" fill="#fff" text-anchor="middle">ip</text></g>
      ${artBadge(62, 44, 'listen', '#e8835a', -6, 84)}`),
    // 🗣️ Dialogue Practice：兩隻小怪獸對話泡泡問答
    enDialogue: () => artBase('enDialogue', '#fde3ec', '#e8a0b8', `
      <g class="ga-anim ga-float"><rect x="26" y="34" width="104" height="48" rx="22" fill="#fff" ${artStroke}/>
        <polygon points="52,80 70,80 54,98" fill="#fff" ${artStroke}/>
        <text x="78" y="66" font-size="24" font-weight="900" fill="${ART_INK}" text-anchor="middle">Hello!</text></g>
      <g class="ga-anim ga-float"><rect x="116" y="98" width="104" height="48" rx="22" fill="#7db8e8" ${artStroke}/>
        <polygon points="186,146 168,146 184,164" fill="#7db8e8" ${artStroke}/>
        <text x="168" y="130" font-size="22" font-weight="900" fill="#fff" text-anchor="middle">Hi there!</text></g>
      <g><path d="M40,140 l-8,-18 l20,8 M84,140 l8,-18 l-20,8" fill="#f6d492" ${artStroke}/>
        <ellipse cx="62" cy="172" rx="34" ry="32" fill="#8fd0b2" ${artStroke}/>
        <ellipse cx="62" cy="186" rx="19" ry="15" fill="#eafaf1"/>
        <circle cx="62" cy="160" r="13" fill="#fff" ${artStroke}/>
        <circle cx="62" cy="161" r="6" fill="${ART_INK}"/><circle cx="64.4" cy="158.6" r="2.2" fill="#fff"/>
        <path d="M50,182 q12,9 24,0" fill="none" stroke="${ART_INK}" stroke-width="3.6" stroke-linecap="round"/>
        <circle cx="40" cy="176" r="5.6" fill="#f2a6a0" opacity=".85"/><circle cx="84" cy="176" r="5.6" fill="#f2a6a0" opacity=".85"/></g>
      <g><path d="M158,190 q20,-16 40,0" fill="none" stroke="#c97b9a" stroke-width="7" stroke-linecap="round"/>
        <ellipse cx="178" cy="190" rx="30" ry="24" fill="#f0a6c0" ${artStroke}/>
        <circle cx="166" cy="184" r="4" fill="${ART_INK}"/><circle cx="190" cy="184" r="4" fill="${ART_INK}"/>
        <circle cx="167.4" cy="182.6" r="1.5" fill="#fff"/><circle cx="191.4" cy="182.6" r="1.5" fill="#fff"/>
        <path d="M168,196 q10,8 20,0" fill="none" stroke="${ART_INK}" stroke-width="3.4" stroke-linecap="round"/>
        <circle cx="156" cy="194" r="5" fill="#f28b82" opacity=".7"/><circle cx="200" cy="194" r="5" fill="#f28b82" opacity=".7"/>
        <path d="M178,166 v-10" stroke="#c97b9a" stroke-width="5" stroke-linecap="round"/>
        <circle cx="178" cy="150" r="7" fill="#f6d492" ${artStroke}/></g>
      ${artBadge(196, 46, 'Q & A', '#c97b9a', 6, 72)}`),
    // 🔤 自然發音拼讀：字母依序排隊 1-2-3＋播放鈕＋聲波路徑
    phonicsSpell: () => artBase('phonicsSpell', '#d6ecfa', '#5a9ec9', `
      <path class="ga-anim ga-dash" d="M52,148 Q120,84 188,148" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 12"/>
      <g transform="rotate(-8 52 158)"><rect x="24" y="130" width="56" height="56" rx="13" fill="#f2a65a" ${artStroke}/>
        <text x="52" y="168" font-size="36" font-weight="900" fill="#fff" text-anchor="middle">c</text>
        <circle cx="80" cy="130" r="12" fill="#fff" ${artStroke}/>
        <text x="80" y="136" font-size="15" font-weight="900" fill="#e8835a" text-anchor="middle">1</text></g>
      <g><rect x="92" y="118" width="56" height="56" rx="13" fill="#7fc8a9" ${artStroke}/>
        <text x="120" y="156" font-size="36" font-weight="900" fill="#fff" text-anchor="middle">a</text>
        <circle cx="148" cy="118" r="12" fill="#fff" ${artStroke}/>
        <text x="148" y="124" font-size="15" font-weight="900" fill="#4f9d7d" text-anchor="middle">2</text></g>
      <g transform="rotate(8 188 158)"><rect x="160" y="130" width="56" height="56" rx="13" fill="#a99bd8" ${artStroke}/>
        <text x="188" y="168" font-size="36" font-weight="900" fill="#fff" text-anchor="middle">t</text>
        <circle cx="216" cy="130" r="12" fill="#fff" ${artStroke}/>
        <text x="216" y="136" font-size="15" font-weight="900" fill="#8b7fc7" text-anchor="middle">3</text></g>
      <g class="ga-anim ga-float"><circle cx="120" cy="62" r="30" fill="#ef8f7b" ${artStroke}/>
        <polygon points="110,46 110,78 138,62" fill="#fff"/></g>
      <path d="M62,52 q-12,10 0,22 M178,52 q12,10 0,22" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".85"/>
      ${artBadge(120, 214, 'c-a-t', '#5a9ec9', 0, 82)}`),
    // 🗣️ 英文情境對話：小店櫃檯＋點餐泡泡＋水杯
    enRoleplay: () => artBase('enRoleplay', '#fdeeda', '#e8a0b8', `
      <path d="M36,84 L48,44 h144 l12,40Z" fill="#ef8f7b" ${artStroke}/>
      <path d="M72,44 L66,84 M108,44 L106,84 M144,44 L146,84 M180,44 L186,84" stroke="rgba(255,255,255,.75)" stroke-width="9"/>
      <path d="M36,84 q12,13 24,0 q12,13 24,0 q12,13 24,0 q12,13 24,0 q12,13 24,0 q12,13 24,0 q12,13 24,0" fill="#f6a09a" ${artStroke}/>
      <rect x="52" y="96" width="136" height="62" rx="10" fill="#fdf6e9" ${artStroke}/>
      <rect x="64" y="108" width="52" height="38" rx="8" fill="#d6ecfa"/>
      <circle cx="150" cy="120" r="15" fill="#f6cfa8" ${artStroke}/>
      <path d="M135,118 q2,-16 15,-16 q13,0 15,16 q-8,-8 -15,-8 q-7,0 -15,8Z" fill="#8a6a4a"/>
      <circle cx="145" cy="122" r="2.2" fill="${ART_INK}"/><circle cx="155" cy="122" r="2.2" fill="${ART_INK}"/>
      <path d="M145,129 q5,4 10,0" fill="none" stroke="${ART_INK}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M132,158 q4,-20 18,-20 q14,0 18,20Z" fill="#7db8e8" ${artStroke}/>
      <rect x="40" y="158" width="160" height="18" rx="8" fill="#b07a4f" ${artStroke}/>
      <rect x="52" y="176" width="136" height="30" rx="8" fill="#c98f5f" ${artStroke}/>
      <path d="M86,176 v30 M120,176 v30 M154,176 v30" stroke="rgba(90,58,32,.4)" stroke-width="4"/>
      <g><path d="M84,158 l4,-26 h24 l4,26Z" fill="#eaf6fd" ${artStroke}/>
        <path d="M87,142 h30 l2,16 H85Z" fill="#7db8e8"/>
        <path d="M104,132 l10,-18" stroke="#ef8f7b" stroke-width="5" stroke-linecap="round"/></g>
      <g class="ga-anim ga-float"><rect x="104" y="6" width="128" height="36" rx="18" fill="#fff" ${artStroke}/>
        <polygon points="150,42 166,42 152,56" fill="#fff" ${artStroke}/>
        <text x="168" y="30" font-size="17" font-weight="900" fill="${ART_INK}" text-anchor="middle">Water, please!</text></g>
      ${artBadge(58, 26, 'shop', '#c97b9a', -6, 72)}`),
    // 🏎️ Color Race：俯視賽車衝彩虹車道＋顏色牌
    colorRace: () => artBase('colorRace', '#ffe0d6', '#f0a08a', `
      <defs><clipPath id="ga-colorRace-clip"><circle cx="120" cy="116" r="97"/></clipPath></defs>
      <g clip-path="url(#ga-colorRace-clip)"><g transform="rotate(-14 120 120)">
        <rect x="52" y="8" width="34" height="224" fill="#f28b82"/>
        <rect x="86" y="8" width="34" height="224" fill="#f7b26a"/>
        <rect x="120" y="8" width="34" height="224" fill="#f9d976"/>
        <rect x="154" y="8" width="34" height="224" fill="#8fd0b2"/>
        <path d="M69,20 v18 M69,58 v18 M69,96 v18 M69,134 v18 M69,172 v18 M103,38 v18 M103,76 v18 M103,114 v18 M103,152 v18 M137,20 v18 M137,58 v18 M137,96 v18 M137,134 v18 M171,38 v18 M171,76 v18 M171,114 v18 M171,152 v18" stroke="rgba(255,255,255,.85)" stroke-width="6" stroke-linecap="round"/>
      </g></g>
      <path d="M30,60 h34 M22,88 h40 M32,116 h30" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".85"/>
      <g transform="rotate(90 120 122)">
        <rect x="52" y="88" width="136" height="68" rx="30" fill="#ef8f7b" ${artStroke}/>
        <path d="M52,122 h136" stroke="rgba(255,255,255,.55)" stroke-width="8"/>
        <rect x="96" y="98" width="48" height="48" rx="16" fill="#bfe3f5" ${artStroke}/>
        <path d="M104,106 q10,-5 22,0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
        <rect x="44" y="94" width="18" height="56" rx="8" fill="#44536b" ${artStroke}/>
        <ellipse cx="182" cy="104" rx="7" ry="9" fill="#f9e2ae" ${artStroke}/>
        <ellipse cx="182" cy="140" rx="7" ry="9" fill="#f9e2ae" ${artStroke}/>
        <rect x="76" y="80" width="26" height="14" rx="6" fill="#33415c"/>
        <rect x="76" y="150" width="26" height="14" rx="6" fill="#33415c"/>
        <rect x="142" y="80" width="26" height="14" rx="6" fill="#33415c"/>
        <rect x="142" y="150" width="26" height="14" rx="6" fill="#33415c"/>
        <circle cx="120" cy="122" r="13" fill="#fdf6e9" ${artStroke}/>
        <text x="120" y="129" font-size="16" font-weight="900" fill="#e8835a" text-anchor="middle" transform="rotate(-90 120 122)">7</text></g>
      <g transform="rotate(-10 52 196)"><rect x="20" y="178" width="64" height="36" rx="18" fill="#d96a5a" ${artStroke}/>
        <text x="52" y="202" font-size="19" font-weight="900" fill="#fff" text-anchor="middle">RED</text></g>
      <g transform="rotate(8 192 52)"><rect x="158" y="34" width="68" height="36" rx="18" fill="#5a9ec9" ${artStroke}/>
        <text x="192" y="58" font-size="17" font-weight="900" fill="#fff" text-anchor="middle">BLUE</text></g>
      <circle cx="204" cy="188" r="12" fill="#f9d976" ${artStroke}/>
      <circle cx="36" cy="150" r="9" fill="#8fd0b2" ${artStroke}/>`),
    // 🧩 幾何拼圖挑戰：九宮格拼圖板＋幾何小屋目標＋浮起的待拼積木與拖曳虛線
    geomDrop: () => artBase('geomDrop', '#e6e0f5', '#8b7fc7', `
      <rect x="56" y="44" width="128" height="132" rx="18" fill="#fdf6e9" ${artStroke}/>
      <path d="M99,44 v132 M141,44 v132 M56,88 h128 M56,132 h128" stroke="#ddd6f2" stroke-width="3.4"/>
      <polygon points="76,102 120,62 164,102" fill="#ef8f7b" ${artStroke}/>
      <path d="M88,92 L120,64 L152,92" fill="none" stroke="rgba(255,255,255,.65)" stroke-width="6" stroke-linecap="round"/>
      <rect x="84" y="102" width="72" height="58" fill="#f9d976" ${artStroke}/>
      <circle cx="106" cy="122" r="13" fill="#bfe3f5" ${artStroke}/>
      <path d="M106,109 v26 M93,122 h26" stroke="#7db8e8" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M128,160 v-30 a12,12 0 0 1 24,0 v30Z" fill="#8fd0b2" ${artStroke}/>
      <circle cx="146" cy="146" r="3" fill="#fdf6e9"/>
      <rect x="84" y="102" width="36" height="29" fill="rgba(255,255,255,.28)"/>
      <path class="ga-anim ga-dash" d="M40,66 Q62,52 82,74" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 11"/>
      <g class="ga-anim ga-float"><polygon points="38,38 62,72 14,72" fill="#7db8e8" ${artStroke}/>
        <path d="M38,48 L50,66 H27Z" fill="rgba(255,255,255,.45)"/></g>
      <g class="ga-anim ga-float"><polygon points="202,34 224,58 202,82 180,58" fill="#f0a6c0" ${artStroke}/>
        <polygon points="202,46 213,58 202,70 191,58" fill="rgba(255,255,255,.5)"/></g>
      <path class="ga-anim ga-dash" d="M196,92 Q186,112 168,122" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 11"/>
      <g transform="rotate(-14 42 156)"><path d="M14,168 A28,28 0 0 1 70,168Z" fill="#7fc8a9" ${artStroke}/>
        <path d="M26,168 A16,16 0 0 1 58,168Z" fill="#a8dcc0"/></g>
      <rect x="186" y="140" width="36" height="36" rx="9" fill="#f2a65a" ${artStroke} transform="rotate(12 204 158)"/>
      <path d="M196,150 l16,16 M212,150 l-16,16" stroke="rgba(255,255,255,.65)" stroke-width="4" stroke-linecap="round"/>
      ${artBadge(120, 206, '拼拼看！', '#8b7fc7', 0, 92)}`),
    // 🎨 調色盤挑戰：大調色盤＋紅黃兩顆色球混出橘色＋畫筆
    colorDrop: () => artBase('colorDrop', '#fde3ec', '#e8a0b8', `
      <path d="M54,176 C28,146 40,96 82,82 C122,69 172,82 188,116 C201,145 182,182 142,192 C104,201 70,196 54,176Z" fill="#f6cfa8" ${artStroke}/>
      <path d="M66,168 C50,144 58,108 90,96" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="8" stroke-linecap="round"/>
      <ellipse cx="88" cy="166" rx="15" ry="11" fill="#fdf6e9" ${artStroke} transform="rotate(-24 88 166)"/>
      <circle cx="76" cy="116" r="17" fill="#f28b82" ${artStroke}/>
      <circle cx="112" cy="98" r="16" fill="#f9d976" ${artStroke}/>
      <circle cx="150" cy="104" r="16" fill="#7db8e8" ${artStroke}/>
      <circle cx="168" cy="136" r="15" fill="#8fd0b2" ${artStroke}/>
      <circle cx="138" cy="164" r="16" fill="#a99bd8" ${artStroke}/>
      <path d="M70,108 q5,-7 13,-7 M106,90 q5,-6 12,-6 M144,96 q5,-6 12,-6 M162,128 q5,-6 11,-5 M132,156 q5,-6 12,-6" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="4.4" stroke-linecap="round"/>
      <g class="ga-anim ga-float"><circle cx="120" cy="138" r="24" fill="#f7b26a" ${artStroke}/>
        <path d="M104,130 q16,-13 32,0 q-16,11 -32,0Z" fill="#f28b82" opacity=".85"/>
        <path d="M106,148 q14,10 28,0 q-14,-9 -28,0Z" fill="#f9d976" opacity=".9"/>
        <circle cx="112" cy="124" r="5" fill="rgba(255,255,255,.8)"/></g>
      <g><circle cx="62" cy="52" r="23" fill="#f28b82" ${artStroke}/>
        <circle cx="53" cy="43" r="6.4" fill="rgba(255,255,255,.8)"/></g>
      <text x="94" y="62" font-size="30" font-weight="900" fill="#c97b9a" text-anchor="middle">+</text>
      <g><circle cx="126" cy="52" r="23" fill="#f9d976" ${artStroke}/>
        <circle cx="117" cy="43" r="6.4" fill="rgba(255,255,255,.85)"/></g>
      <text x="158" y="62" font-size="30" font-weight="900" fill="#c97b9a" text-anchor="middle">=</text>
      <g><circle cx="190" cy="52" r="23" fill="#f7b26a" ${artStroke}/>
        <circle cx="181" cy="43" r="6.4" fill="rgba(255,255,255,.8)"/></g>
      <g class="ga-anim ga-sway" transform="rotate(34 196 168)">
        <rect x="188" y="104" width="15" height="62" rx="7" fill="#7db8e8" ${artStroke}/>
        <path d="M188,166 h15 l-2,20 q-5,10 -11,0Z" fill="#a8b6cc" ${artStroke}/>
        <path d="M191,184 q5,14 10,0 q-1,16 -5,20 q-4,-4 -5,-20Z" fill="#f7b26a" ${artStroke}/></g>
      ${artBadge(58, 212, '調色', '#c97b9a', -5, 66)}`),
    // 🧠 圖形邏輯推演：圖形序列找下一個＋星星數量規律＋放大鏡
    logicPuzzle: () => artBase('logicPuzzle', '#dbe7fa', '#7d9fd8', `
      <rect x="26" y="40" width="188" height="142" rx="20" fill="#fdf6e9" ${artStroke}/>
      <rect x="26" y="40" width="188" height="32" rx="16" fill="#8b7fc7"/>
      <circle cx="48" cy="56" r="6" fill="#fff"/><circle cx="70" cy="56" r="6" fill="#fde3ec"/><circle cx="92" cy="56" r="6" fill="#fff3c4"/>
      <text x="172" y="63" font-size="18" font-weight="900" fill="#fff" text-anchor="middle">規律</text>
      ${[0, 1, 2, 3, 4].map(i => `<rect x="${32 + i * 31}" y="84" width="27" height="27" rx="8" fill="${['#eaf4fb', '#fdeeda', '#dcf2e2', '#eaf4fb', '#fdeeda'][i]}"/>`).join('')}
      <circle cx="45" cy="97" r="9" fill="#7db8e8" ${artStroke}/>
      <polygon points="76,86 87,106 65,106" fill="#f2a65a" ${artStroke}/>
      <rect x="98" y="88" width="18" height="18" rx="4" fill="#7fc8a9" ${artStroke}/>
      <circle cx="138" cy="97" r="9" fill="#7db8e8" ${artStroke}/>
      <polygon points="169,86 180,106 158,106" fill="#f2a65a" ${artStroke}/>
      <rect x="187" y="84" width="27" height="27" rx="8" fill="rgba(240,166,192,.25)" stroke="#c97b9a" stroke-width="3" stroke-dasharray="6 5"/>
      <g class="ga-anim ga-float"><text x="200" y="107" font-size="24" font-weight="900" fill="#c97b9a" text-anchor="middle">？</text></g>
      <path d="M44,126 h152" stroke="#e3def7" stroke-width="4" stroke-linecap="round"/>
      ${[1, 2, 3].map((n, gi) => Array.from({ length: n }, (_, si) =>
        artSpark(56 + gi * 52 + (si - (n - 1) / 2) * 17, 148, 8, '#f6d492', `${-0.3 * (gi + si)}`)).join('')).join('')}
      <path d="M82,148 h14 M134,148 h14" stroke="#a8b6cc" stroke-width="5" stroke-linecap="round"/>
      <rect x="182" y="134" width="28" height="28" rx="8" fill="rgba(240,166,192,.25)" stroke="#c97b9a" stroke-width="3" stroke-dasharray="6 5"/>
      <text x="196" y="156" font-size="21" font-weight="900" fill="#c97b9a" text-anchor="middle">？</text>
      <g class="ga-anim ga-sway"><circle cx="52" cy="196" r="27" fill="rgba(191,227,245,.55)" ${artStroke}/>
        <path d="M38,182 q7,-8 17,-8" fill="none" stroke="#fff" stroke-width="5.4" stroke-linecap="round"/>
        <path d="M72,216 L90,232" stroke="#8a6a4a" stroke-width="11" stroke-linecap="round"/>
        <circle cx="52" cy="196" r="9" fill="#7db8e8" ${artStroke}/></g>
      <g><circle cx="196" cy="202" r="21" fill="#8fd0b2" ${artStroke}/>
        <path d="M186,202 l7,8 l14,-16" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g>
      ${artBadge(134, 208, '找規律', '#5a7fc9', 0, 88)}`),
    // 🔢 數獨：4×4 粗框宮格＋浮起的數字磚填入空格＋鉛筆
    sudoku: () => artBase('sudoku', '#fdeeda', '#f0a868', `
      <rect x="46" y="38" width="140" height="140" rx="16" fill="#fdf6e9" ${artStroke}/>
      ${[[1, 3, 4, 2], [4, 2, 1, 3], [3, 1, 2, 4], [2, 4, 3, 0]].map((row, r) =>
        row.map((n, c) => {
          const x = 46 + c * 35, y = 38 + r * 35;
          const box = (Math.floor(r / 2) + Math.floor(c / 2)) % 2 === 0;
          return `<rect x="${x + 2}" y="${y + 2}" width="31" height="31" rx="7" fill="${n === 0 ? 'rgba(240,166,192,.3)' : (box ? '#eef3fa' : '#fdeeda')}"/>
            ${n ? `<text x="${x + 17.5}" y="${y + 26}" font-size="24" font-weight="900" fill="${[1, 2, 3, 4][n - 1] ? ['#5a9ec9', '#4f9d7d', '#c97b9a', '#e8835a'][n - 1] : ART_INK}" text-anchor="middle">${n}</text>`
              : `<text x="${x + 17.5}" y="${y + 26}" font-size="23" font-weight="900" fill="#c97b9a" text-anchor="middle">？</text>`}`;
        }).join('')).join('')}
      <path d="M81,42 v132 M151,42 v132 M50,73 h132 M50,143 h132" stroke="#d8c9ae" stroke-width="2.6"/>
      <path d="M116,40 v136 M48,108 h136" stroke="${ART_INK}" stroke-width="4.6" stroke-linecap="round"/>
      <rect x="46" y="38" width="140" height="140" rx="16" fill="none" ${artStroke}/>
      <path class="ga-anim ga-dash" d="M196,84 Q188,118 172,138" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 11"/>
      <g class="ga-anim ga-float"><rect x="178" y="30" width="48" height="48" rx="13" fill="#5a9ec9" ${artStroke}/>
        <rect x="186" y="38" width="32" height="32" rx="8" fill="none" stroke="rgba(255,255,255,.65)" stroke-width="2.5"/>
        <text x="202" y="66" font-size="32" font-weight="900" fill="#fff" text-anchor="middle">1</text></g>
      <g transform="rotate(20 26 158)"><rect x="18" y="112" width="16" height="58" rx="4" fill="#f6d492" ${artStroke}/>
        <polygon points="18,170 34,170 26,190" fill="#f6cfa8" ${artStroke}/>
        <polygon points="22.6,181 29.4,181 26,190" fill="${ART_INK}"/>
        <rect x="18" y="112" width="16" height="13" fill="#f0a6c0" ${artStroke}/></g>
      <g><circle cx="202" cy="186" r="20" fill="#7fc8a9" ${artStroke}/>
        <path d="M192,186 l7,8 l14,-16" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g>
      ${artBadge(102, 210, '不重複', '#e8835a', 0, 88)}`),
    // 🕰️ 小小鐘錶匠：鬧鐘大時鐘（3 點整、紅分針深色時針）＋齒輪＋扳手
    clockMaker: () => artBase('clockMaker', '#fdeeda', '#e8a868', `
      <g class="ga-anim ga-sway">${[0, 45, 90, 135, 180, 225, 270, 315].map(a =>
        `<rect x="188" y="26" width="11" height="15" rx="4" fill="#a99bd8" ${artStroke} transform="rotate(${a} 193.5 58)"/>`).join('')}
        <circle cx="193.5" cy="58" r="24" fill="#c9bfe8" ${artStroke}/>
        <circle cx="193.5" cy="58" r="10" fill="#fdf6e9" ${artStroke}/></g>
      <path d="M52,66 Q34,38 58,28 Q80,20 86,44Z" fill="#f6d492" ${artStroke}/>
      <path d="M168,66 Q186,38 162,28 Q140,20 134,44Z" fill="#f6d492" ${artStroke}/>
      <path d="M64,44 l14,16 M156,44 l-14,16" stroke="#8a6a4a" stroke-width="6" stroke-linecap="round"/>
      <circle cx="110" cy="44" r="10" fill="#ef8f7b" ${artStroke}/>
      <path d="M110,54 v12" stroke="#8a6a4a" stroke-width="6" stroke-linecap="round"/>
      <path d="M70,182 l-14,24 M150,182 l14,24" stroke="#5a6b85" stroke-width="11" stroke-linecap="round"/>
      <circle cx="110" cy="126" r="72" fill="#6fb7a5" ${artStroke}/>
      <circle cx="110" cy="126" r="60" fill="#fdf6e9" ${artStroke}/>
      ${[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(a => {
        const r1 = a % 90 === 0 ? 47 : 52, rad = a * Math.PI / 180;
        return `<line x1="${110 + r1 * Math.sin(rad)}" y1="${126 - r1 * Math.cos(rad)}" x2="${110 + 57 * Math.sin(rad)}" y2="${126 - 57 * Math.cos(rad)}" stroke="${a % 90 === 0 ? ART_INK : '#a8b6cc'}" stroke-width="${a % 90 === 0 ? 5 : 3.4}" stroke-linecap="round"/>`;
      }).join('')}
      <text x="110" y="88" font-size="21" font-weight="900" fill="${ART_INK}" text-anchor="middle">12</text>
      <text x="150" y="134" font-size="21" font-weight="900" fill="${ART_INK}" text-anchor="middle">3</text>
      <text x="110" y="176" font-size="21" font-weight="900" fill="${ART_INK}" text-anchor="middle">6</text>
      <text x="70" y="134" font-size="21" font-weight="900" fill="${ART_INK}" text-anchor="middle">9</text>
      <path d="M110,126 L110,82" stroke="#ef8f7b" stroke-width="6.4" stroke-linecap="round"/>
      <path d="M110,126 L140,126" stroke="${ART_INK}" stroke-width="9" stroke-linecap="round"/>
      <circle cx="110" cy="126" r="8.6" fill="#f2a65a" ${artStroke}/>
      <circle cx="92" cy="142" r="5.4" fill="#f2a6a0" opacity=".8"/><circle cx="128" cy="142" r="5.4" fill="#f2a6a0" opacity=".8"/>
      <path d="M74,88 Q86,72 104,68" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".8"/>
      <g class="ga-anim ga-sway" transform="rotate(28 202 158)">
        <path d="M202,104 a17,17 0 1 0 12,29 l-4,58 a9,9 0 0 0 18,0 l-5,-52 a17,17 0 0 0 -9,-29 l-6,13 h-13Z" fill="#a8b6cc" ${artStroke}/>
        <circle cx="211" cy="196" r="4.6" fill="#fdf6e9"/></g>
      ${artBadge(110, 220, '3 點整', '#4f9d7d', 0, 84)}`),
    // 🗺️ 台灣縣市點點名：台灣島形＋縣市界線＋北中南定位針＋羅盤海浪
    taiwanMap: () => artBase('taiwanMap', '#d6ecfa', '#6fb7c9', `
      <path d="M18,84 q12,-10 24,0 q12,10 24,0 M176,196 q12,-10 24,0 q12,10 24,0 M14,176 q12,-10 24,0 q12,10 24,0" fill="none" stroke="#eaf6fd" stroke-width="6" stroke-linecap="round"/>
      <circle cx="34" cy="128" r="5" fill="#a8dcc0" ${artStroke}/><circle cx="52" cy="142" r="4" fill="#a8dcc0" ${artStroke}/>
      <circle cx="196" cy="88" r="4.6" fill="#a8dcc0" ${artStroke}/><circle cx="210" cy="104" r="3.6" fill="#a8dcc0" ${artStroke}/>
      <path d="M104,30 C122,20 148,26 160,44 C168,56 166,74 162,96 C158,122 150,152 136,182 C128,198 118,212 110,210 C100,208 94,188 86,164 C76,136 68,108 72,80 C76,54 88,38 104,30Z" fill="#8fd0b2" ${artStroke}/>
      <path d="M104,30 C122,20 148,26 160,44 C152,34 132,30 116,38 C96,48 84,70 82,96 C84,66 92,40 104,30Z" fill="rgba(255,255,255,.35)"/>
      <path d="M76,68 Q116,56 164,70 M72,100 Q114,90 162,102 M78,132 Q112,124 154,132 M88,164 Q110,156 140,164" fill="none" stroke="rgba(47,107,79,.5)" stroke-width="3" stroke-linecap="round"/>
      <path d="M116,32 Q110,84 114,132 Q116,172 110,208 M142,42 Q136,92 134,140" fill="none" stroke="rgba(47,107,79,.42)" stroke-width="3" stroke-linecap="round"/>
      <path d="M104,84 l9,-11 l8,8 M110,120 l8,-10 l7,7" fill="none" stroke="rgba(90,168,115,.75)" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
      ${[[134, 48, '#ef8f7b'], [98, 110, '#f2a65a'], [102, 178, '#c97b9a']].map(([x, y, c], i) => `
        <g class="ga-anim ga-float" style="animation-delay:${-i * 0.7}s">
          <path d="M${x},${y + 19} C${x - 10},${y + 6} ${x - 11},${y - 3} ${x},${y - 10} C${x + 11},${y - 3} ${x + 10},${y + 6} ${x},${y + 19}Z" fill="${c}" ${artStroke}/>
          <circle cx="${x}" cy="${y}" r="4.8" fill="#fff"/></g>`).join('')}
      <g><circle cx="198" cy="44" r="21" fill="#fdf6e9" ${artStroke}/>
        <polygon points="198,28 204,44 198,40 192,44" fill="#ef8f7b"/>
        <polygon points="198,60 204,44 198,48 192,44" fill="#a8b6cc"/>
        <text x="198" y="24" font-size="15" font-weight="900" fill="#fff" text-anchor="middle">N</text></g>
      ${artBadge(52, 44, '台灣', '#4f9d7d', -6, 68)}`),
    // 🖍️ 小新生活問答：粗眉小朋友＋大蠟筆＋問號泡泡＋小房子
    shinchanQuiz: () => artBase('shinchanQuiz', '#fdf0d3', '#f2c078', `
      <circle cx="202" cy="46" r="19" fill="#f9e2ae"/>
      <path d="M202,16 v-8 M228,30 l7,-6 M176,30 l-7,-6" stroke="#f2a65a" stroke-width="5" stroke-linecap="round"/>
      <g><rect x="22" y="150" width="52" height="44" rx="6" fill="#fdf6e9" ${artStroke}/>
        <polygon points="16,152 48,124 80,152" fill="#ef8f7b" ${artStroke}/>
        <rect x="40" y="168" width="16" height="26" rx="4" fill="#b07a4f" ${artStroke}/>
        <rect x="27" y="158" width="11" height="11" rx="3" fill="#bfe3f5" ${artStroke}/></g>
      <path d="M30,206 h180" stroke="#a8dcc0" stroke-width="10" stroke-linecap="round"/>
      <path d="M74,150 q-24,8 -30,26 M140,150 q22,-4 34,-20" fill="none" stroke="#f6cfa8" stroke-width="15" stroke-linecap="round"/>
      <path d="M74,150 q-24,8 -30,26 M140,150 q22,-4 34,-20" fill="none" stroke="${ART_INK}" stroke-width="17" stroke-linecap="round" opacity=".16"/>
      <path d="M78,138 h58 l6,44 h-70Z" fill="#ef8f7b" ${artStroke}/>
      <path d="M78,138 h58 l2,14 h-62Z" fill="rgba(255,255,255,.35)"/>
      <path d="M74,182 h66 l-4,24 h-24 l-5,-16 l-5,16 h-24Z" fill="#f9d976" ${artStroke}/>
      <path d="M88,206 v14 M126,206 v14" stroke="#f6cfa8" stroke-width="13" stroke-linecap="round"/>
      <ellipse cx="84" cy="224" rx="14" ry="7" fill="#7db8e8" ${artStroke}/>
      <ellipse cx="130" cy="224" rx="14" ry="7" fill="#7db8e8" ${artStroke}/>
      <ellipse cx="107" cy="92" rx="54" ry="48" fill="#f6cfa8" ${artStroke}/>
      <path d="M53,90 Q50,42 107,40 Q164,42 161,90 Q152,64 138,70 Q140,56 124,60 Q118,50 104,56 Q90,48 80,60 Q64,62 53,90Z" fill="#4a3a32"/>
      <path d="M70,84 q13,-8 26,-2 M118,82 q13,-6 26,2" fill="none" stroke="#2e2622" stroke-width="8" stroke-linecap="round"/>
      <circle cx="84" cy="100" r="5.4" fill="${ART_INK}"/><circle cx="130" cy="100" r="5.4" fill="${ART_INK}"/>
      <circle cx="85.8" cy="98.2" r="1.9" fill="#fff"/><circle cx="131.8" cy="98.2" r="1.9" fill="#fff"/>
      <circle cx="68" cy="114" r="8" fill="#f2a6a0" opacity=".85"/><circle cx="146" cy="114" r="8" fill="#f2a6a0" opacity=".85"/>
      <path d="M92,116 q15,16 30,0 q-3,14 -15,14 q-12,0 -15,-14Z" fill="#8a4a3a" ${artStroke}/>
      <path d="M98,126 q9,6 18,0" fill="none" stroke="#f28b82" stroke-width="5" stroke-linecap="round"/>
      <g class="ga-anim ga-sway" transform="rotate(24 196 140)">
        <rect x="184" y="92" width="24" height="72" rx="6" fill="#7fc8a9" ${artStroke}/>
        <polygon points="184,164 208,164 196,192" fill="#a8dcc0" ${artStroke}/>
        <polygon points="190,178 202,178 196,192" fill="#4f9d7d"/>
        <rect x="184" y="92" width="24" height="14" fill="#fdf6e9" ${artStroke}/>
        <path d="M184,124 h24 M184,146 h24" stroke="rgba(255,255,255,.7)" stroke-width="4"/></g>
      <g class="ga-anim ga-float"><circle cx="44" cy="58" r="25" fill="#fff" ${artStroke}/>
        <polygon points="54,80 68,80 52,96" fill="#fff" ${artStroke}/>
        <text x="44" y="72" font-size="36" font-weight="900" fill="#e8835a" text-anchor="middle">？</text></g>
      ${artBadge(196, 216, '生活問答', '#e8835a', 4, 96)}`),
    // 🧲 磁鐵接物大挑戰：U 型磁鐵 N/S 極＋磁場線＋吸蘋果彈飛炸彈
    magnetGame: () => artBase('magnetGame', '#e6e0f5', '#8b84c9', `
      <path d="M52,70 Q120,6 188,70 M40,104 Q120,26 200,104" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="6" stroke-linecap="round"/>
      <path class="ga-anim ga-dash" d="M52,70 Q120,6 188,70" fill="none" stroke="#f6d492" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 11"/>
      <path d="M76,72 V142 A44,44 0 0 0 164,142 V72" fill="none" stroke="${ART_INK}" stroke-width="40" stroke-linecap="butt"/>
      <path d="M76,72 V142 A44,44 0 0 0 164,142 V72" fill="none" stroke="#ef8f7b" stroke-width="32" stroke-linecap="butt"/>
      <path d="M76,104 V142 A44,44 0 0 0 164,142 V104" fill="none" stroke="#e8835a" stroke-width="32" opacity=".55"/>
      <rect x="58" y="44" width="36" height="34" rx="7" fill="#fdf6e9" ${artStroke}/>
      <rect x="146" y="44" width="36" height="34" rx="7" fill="#7db8e8" ${artStroke}/>
      <text x="76" y="70" font-size="25" font-weight="900" fill="#d96a5a" text-anchor="middle">N</text>
      <text x="164" y="70" font-size="25" font-weight="900" fill="#fff" text-anchor="middle">S</text>
      <path d="M66,86 v52 M174,86 v52" stroke="rgba(255,255,255,.55)" stroke-width="6" stroke-linecap="round"/>
      <g class="ga-anim ga-float" transform="translate(-6 12)"><path d="M34,118 q-14,-18 2,-30 q7,-5 12,2 q5,-7 12,-2 q16,12 2,30 q-7,9 -14,5 q-7,4 -14,-5Z" fill="#f28b82" ${artStroke}/>
        <path d="M48,88 q1,-10 10,-13 q1,10 -10,13Z" fill="#7fc8a9" ${artStroke}/>
        <circle cx="40" cy="102" r="4.6" fill="rgba(255,255,255,.8)"/></g>
      <path d="M66,104 q10,4 14,12 M62,122 q10,2 16,8" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".9"/>
      <g transform="rotate(16 202 122)"><circle cx="202" cy="128" r="24" fill="#44536b" ${artStroke}/>
        <circle cx="193" cy="119" r="6" fill="rgba(255,255,255,.55)"/>
        <rect x="194" y="98" width="16" height="12" rx="4" fill="#8a6a4a" ${artStroke}/>
        <path d="M202,98 q2,-12 14,-14" fill="none" stroke="#f2a65a" stroke-width="4.4" stroke-linecap="round"/>
        ${artSpark(220, 82, 9, '#f6d492', '-0.4')}</g>
      <g><circle cx="52" cy="196" r="19" fill="#7fc8a9" ${artStroke}/>
        <path d="M42,196 l7,8 l13,-15" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g>
      <g><circle cx="192" cy="198" r="19" fill="#f28b82" ${artStroke}/>
        <path d="M184,190 l16,16 M200,190 l-16,16" stroke="#fff" stroke-width="6" stroke-linecap="round"/></g>
      ${artBadge(120, 216, '吸！彈！', '#8b7fc7', 0, 88)}`),
    // 🦷 身體小醫生：牙齒小醫生＋頭鏡聽診器＋愛心蘋果＋營養紅綠燈
    bodyDoctor: () => artBase('bodyDoctor', '#dcf2e2', '#7fc8a9', `
      <g class="ga-anim ga-float"><path d="M196,92 C176,74 172,58 182,48 C190,40 196,46 196,54 C196,46 202,40 210,48 C220,58 216,74 196,92Z" fill="#f28b82" ${artStroke}/>
        <path d="M184,56 q3,-6 9,-7" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="4.4" stroke-linecap="round"/></g>
      <g><rect x="26" y="52" width="34" height="78" rx="16" fill="#44536b" ${artStroke}/>
        <circle cx="43" cy="72" r="10" fill="#f28b82"/><circle cx="43" cy="91" r="10" fill="#f9d976"/><circle cx="43" cy="110" r="10" fill="#8fd0b2"/>
        <path d="M43,130 v18" stroke="#44536b" stroke-width="7" stroke-linecap="round"/></g>
      <path d="M76,60 C94,45 110,57 118,57 C126,57 142,45 160,60 C177,74 171,99 163,121 C157,139 155,167 145,185 C137,199 127,191 123,171 C120,157 116,157 113,171 C109,191 99,199 91,185 C81,167 79,139 73,121 C65,99 59,74 76,60Z" fill="#fffef8" ${artStroke}/>
      <path d="M82,72 Q92,60 106,62" fill="none" stroke="#dbe7fa" stroke-width="7" stroke-linecap="round"/>
      <path d="M74,84 Q118,66 162,84 L162,70 Q118,52 74,70Z" fill="#7db8e8" ${artStroke}/>
      <circle cx="118" cy="66" r="15" fill="#eaf6fd" ${artStroke}/>
      <circle cx="118" cy="66" r="7" fill="#bfe3f5"/>
      <path d="M110,58 q4,-4 9,-3" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
      <circle cx="98" cy="104" r="4.6" fill="${ART_INK}"/><circle cx="138" cy="104" r="4.6" fill="${ART_INK}"/>
      <circle cx="99.6" cy="102.4" r="1.7" fill="#fff"/><circle cx="139.6" cy="102.4" r="1.7" fill="#fff"/>
      <circle cx="86" cy="116" r="6.4" fill="#f2a6a0" opacity=".85"/><circle cx="150" cy="116" r="6.4" fill="#f2a6a0" opacity=".85"/>
      <path d="M104,118 q14,13 28,0" fill="none" stroke="${ART_INK}" stroke-width="4.4" stroke-linecap="round"/>
      <path d="M72,128 Q66,172 104,180 Q142,188 158,158" fill="none" stroke="#5a6b85" stroke-width="7" stroke-linecap="round"/>
      <path d="M72,128 Q66,172 104,180" fill="none" stroke="#7db8e8" stroke-width="3.4" stroke-linecap="round"/>
      <circle cx="164" cy="150" r="15" fill="#a8b6cc" ${artStroke}/>
      <circle cx="164" cy="150" r="7.4" fill="#eaf6fd"/>
      <g><path d="M44,190 q-13,-16 2,-27 q6,-5 11,2 q5,-7 11,-2 q15,11 2,27 q-6,8 -13,5 q-7,3 -13,-5Z" fill="#f28b82" ${artStroke}/>
        <path d="M57,163 q1,-9 9,-12 q1,9 -9,12Z" fill="#7fc8a9" ${artStroke}/></g>
      <g><circle cx="198" cy="198" r="17" fill="#fff" ${artStroke}/>
        <path d="M198,186 v24 M186,198 h24" stroke="#7fc8a9" stroke-width="7" stroke-linecap="round"/></g>
      ${artBadge(118, 220, '小醫生', '#4f9d7d', 0, 84)}`),
    // 📏 量詞大考驗：句子卡「一＿水」＋大水杯＋量詞選項徽章＋尺
    measureQuiz: () => artBase('measureQuiz', '#dbe7fa', '#7db8d8', `
      <rect x="44" y="28" width="152" height="52" rx="18" fill="#fdf6e9" ${artStroke}/>
      <text x="76" y="65" font-size="30" font-weight="900" fill="${ART_INK}" text-anchor="middle">一</text>
      <rect x="96" y="40" width="40" height="28" rx="9" fill="rgba(240,166,192,.25)" stroke="#c97b9a" stroke-width="3" stroke-dasharray="6 5"/>
      <text x="116" y="64" font-size="24" font-weight="900" fill="#c97b9a" text-anchor="middle">？</text>
      <text x="162" y="65" font-size="30" font-weight="900" fill="${ART_INK}" text-anchor="middle">水</text>
      <g class="ga-anim ga-float"><rect x="88" y="88" width="64" height="40" rx="20" fill="#7fc8a9" ${artStroke}/>
        <text x="112" y="116" font-size="26" font-weight="900" fill="#fff" text-anchor="middle">杯</text>
        <circle cx="138" cy="108" r="11" fill="#fff"/>
        <path d="M132,108 l4,5 l8,-10" fill="none" stroke="#4f9d7d" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></g>
      <path class="ga-anim ga-dash" d="M120,132 v14" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 11"/>
      <g><path d="M82,148 h76 l-8,62 a10,10 0 0 1 -10,8 h-40 a10,10 0 0 1 -10,-8Z" fill="rgba(234,246,253,.92)" ${artStroke}/>
        <path d="M86,168 h68 l-5,42 a8,8 0 0 1 -8,7 h-42 a8,8 0 0 1 -8,-7Z" fill="#7db8e8"/>
        <path d="M86,168 q12,-9 24,0 q12,9 24,0 q10,-7 20,0" fill="#bfe3f5"/>
        <circle cx="106" cy="192" r="5" fill="rgba(255,255,255,.75)"/><circle cx="128" cy="202" r="4" fill="rgba(255,255,255,.7)"/><circle cx="138" cy="184" r="3.4" fill="rgba(255,255,255,.75)"/>
        <path d="M126,148 l16,-30" stroke="#ef8f7b" stroke-width="8" stroke-linecap="round"/>
        <path d="M94,156 v44" stroke="rgba(255,255,255,.8)" stroke-width="6" stroke-linecap="round"/></g>
      <g transform="rotate(-10 48 128)"><rect x="20" y="108" width="56" height="40" rx="20" fill="#f2a65a" ${artStroke}/>
        <text x="48" y="136" font-size="24" font-weight="900" fill="#fff" text-anchor="middle">隻</text></g>
      <g transform="rotate(10 194 128)"><rect x="166" y="108" width="56" height="40" rx="20" fill="#a99bd8" ${artStroke}/>
        <text x="194" y="136" font-size="24" font-weight="900" fill="#fff" text-anchor="middle">條</text></g>
      <g transform="rotate(-7 120 222)"><rect x="42" y="210" width="156" height="24" rx="8" fill="#f9d976" ${artStroke}/>
        ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => `<path d="M${58 + i * 14},210 v${i % 5 === 0 ? 13 : 8}" stroke="#c98a3a" stroke-width="3" stroke-linecap="round"/>`).join('')}
        <text x="176" y="228" font-size="14" font-weight="900" fill="#a86e28" text-anchor="middle">cm</text></g>`),
  };

  // 保底佔位圖：主題紋樣＋遊戲 emoji、無底色（v192 起 39 款皆有專屬圖，僅供未來新增遊戲未補圖時保底）
  const ISLAND_ART_THEME = {
    math:  { c1: '#fde3c2', c2: '#e8835a' },
    idiom: { c1: '#dcf2e2', c2: '#5aa873' },
    en:    { c1: '#d6ecfa', c2: '#5a9ec9' },
    brain: { c1: '#e6e0f5', c2: '#8b7fc7' },
    life:  { c1: '#fde3ec', c2: '#d17a9b' }
  };
  function islandMotif(islandId) {
    if (islandId === 'idiom') return `
      <path d="M34,206 V64 M206,206 V52" stroke="#5aa873" stroke-width="13" stroke-linecap="round"/>
      <path d="M27,104 h14 M27,146 h14 M199,96 h14 M199,140 h14" stroke="#dcf2e2" stroke-width="4" stroke-linecap="round"/>
      <path d="M34,64 q-22,-16 -34,-6 q16,16 34,6Z M206,52 q22,-16 34,-6 q-16,16 -34,6Z" fill="#7fc8a9" ${artStroke}/>`;
    if (islandId === 'en') return `
      <ellipse cx="52" cy="192" rx="42" ry="19" fill="#fff" opacity=".92"/><ellipse cx="188" cy="192" rx="42" ry="19" fill="#fff" opacity=".92"/>
      <ellipse cx="120" cy="204" rx="52" ry="20" fill="#eaf6fd"/>
      <g transform="rotate(-9 44 56)"><rect x="26" y="38" width="36" height="36" rx="9" fill="#f2a65a" ${artStroke}/><text x="44" y="65" font-size="24" font-weight="900" fill="#fff" text-anchor="middle">A</text></g>
      <g transform="rotate(9 198 62)"><rect x="180" y="44" width="36" height="36" rx="9" fill="#f0a6c0" ${artStroke}/><text x="198" y="71" font-size="24" font-weight="900" fill="#fff" text-anchor="middle">B</text></g>`;
    if (islandId === 'brain') return `
      <path d="M36,196 V120 h44 v-44 h60 v44 h64" fill="none" stroke="rgba(255,255,255,.65)" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
      <path class="ga-anim ga-dash" d="M36,196 V120 h44 v-44 h60 v44 h64" fill="none" stroke="#f6d492" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 12"/>
      <circle cx="36" cy="196" r="8" fill="#fff" ${artStroke}/><circle cx="204" cy="120" r="8" fill="#f6d492" ${artStroke}/>`;
    if (islandId === 'life') return `
      <g><rect x="24" y="150" width="48" height="44" rx="6" fill="#fdf6e9" ${artStroke}/><polygon points="18,152 48,124 78,152" fill="#ef8f7b" ${artStroke}/><rect x="40" y="168" width="16" height="26" rx="4" fill="#b07a4f" ${artStroke}/></g>
      <g><rect x="170" y="156" width="44" height="38" rx="6" fill="#eaf4fb" ${artStroke}/><polygon points="164,158 192,132 220,158" fill="#7db8e8" ${artStroke}/><rect x="184" y="170" width="15" height="24" rx="4" fill="#8a6a4a" ${artStroke}/></g>
      <circle cx="200" cy="48" r="17" fill="#f9e2ae"/><circle cx="200" cy="48" r="17" fill="none" stroke="rgba(255,255,255,.7)" stroke-width="2.5"/>`;
    return `<path d="M52,206 Q84,120 120,116 Q156,120 188,206Z" fill="rgba(255,255,255,.35)"/>
      <ellipse cx="120" cy="118" rx="30" ry="10" fill="#f7b26a" ${artStroke}/>`;
  }
  function placeholderGameArt(islandId, game) {
    const theme = ISLAND_ART_THEME[islandId] || ISLAND_ART_THEME.math;
    const safeKey = String(game.key || 'game').replace(/[^a-zA-Z0-9]/g, '');
    return artBase(`ph-${safeKey}`, theme.c1, theme.c2, `
      ${islandMotif(islandId)}
      <text x="120" y="152" font-size="84" text-anchor="middle">${game.emoji || '🎮'}</text>`);
  }
  // 依 key 取圖（英文變體 key 退回基礎 key；無專屬圖用島主題佔位圖）
  function gameArt(key, islandId, game) {
    const baseKey = String(key || '').replace(/\d+$/, '');
    const fn = GAME_ART[key] || GAME_ART[baseKey];
    return fn ? fn() : placeholderGameArt(islandId, game || { key });
  }

  // Ollie 切換遊戲唸遊戲名（英文名用英文語音）
  function speakGameName(g) {
    try {
      const name = String(g.name || '').replace(/\s*\(Hard\)/i, '');
      if (!/[一-鿿]/.test(name) && /[A-Za-z]/.test(name)) speakEn(name);
      else speak(name);
    } catch (_) { /* 唸不出來不報錯 */ }
  }

  /* ---------- 🎠 各島遊戲選單輪播（v192 共用框架；難度開放沿用 buildGameEntries） ---------- */
  const gameCarouselIndex = {}; // 記住每島選中的遊戲（回選單不跳回第一款）
  function buildGameCarousel(level, isl, games, iSt, player, isTest, cardUpdaters) {
    const memKey = `${level}:${isl.id}`;
    const items = games.map(g => Object.assign({}, g, {
      aria: `${g.name}，${g.sub}${iSt.wonKeys.includes(g.key) ? '，今日已通關' : ''}`,
      data: { key: g.key }
    }));
    const carousel = buildCarousel({
      wrapClass: 'game-carousel-wrap',
      slideClass: 'game-slide',
      ariaLabel: `${isl.name}遊戲選單，左右滑動或點兩邊的遊戲切換，點中間的遊戲開始玩`,
      items,
      initialIndex: gameCarouselIndex[memKey] || 0,
      spacing: 76,
      sideScale: 0.46,
      showCounter: true,
      prevLabel: '上一個遊戲',
      nextLabel: '下一個遊戲',
      render: g => `
        <div class="menu-slide-stage" aria-hidden="true">
          <div class="carousel-spotlight"></div>
          <div class="carousel-spot-floor"></div>
          <div class="game-slide-artwrap">${gameArt(g.key, isl.id, g)}</div>
          ${iSt.wonKeys.includes(g.key) ? '<span class="done-today-pill">✅ 今日通關</span>' : ''}
        </div>
        <div class="game-slide-label" aria-hidden="true">
          <div class="game-slide-name" style="--menu-accent:${isl.accent}">${g.emoji} ${g.name}</div>
          <div class="game-slide-sub">${g.sub}</div>
          <div><span class="play-badge game-play-badge"></span></div>
          <div class="game-slide-enter">👆 點我開始玩！</div>
        </div>`,
      onCenter: g => launchGame(g.key, g.name),
      onChange: (idx, g) => {
        gameCarouselIndex[memKey] = idx;
        if (level === 'k') speakGameName(g); // Ollie 看不懂遊戲名，切換就唸
      }
    });
    // 遊玩次數徽章／鎖定狀態（沿用原卡片規則，雲端同步回來後由 cardUpdaters 刷新）
    games.forEach((g, i) => {
      const $slide = carousel.slides[i];
      const $badge = $slide.querySelector('.game-play-badge');
      const refresh = () => {
        if (isTest) {
          $slide.classList.remove('locked');
          $badge.className = 'play-badge game-play-badge';
          $badge.textContent = '🧪 測試不限次';
          return;
        }
        if (!window.Rewards || !Rewards.getPlayStatus) return;
        const ps = Rewards.getPlayStatus(player, g.key);
        if (ps.remaining > 0) {
          $slide.classList.remove('locked');
          $badge.className = 'play-badge game-play-badge';
          $badge.textContent = `⚡ 剩 ${ps.remaining} / ${ps.limit} 次`;
        } else {
          $slide.classList.add('locked');
          $badge.className = 'play-badge game-play-badge full';
          $badge.textContent = `⏳ 約 ${ps.waitMin} 分後開放`;
        }
      };
      refresh();
      cardUpdaters.push(refresh);
    });
    // Ollie 進選單先唸目前選中的遊戲（瀏覽器擋自動播放就靜默，之後切換會唸）
    if (level === 'k' && games.length) {
      setTimeout(() => speakGameName(games[carousel.getIndex()]), 350);
    }
    return carousel.$wrap;
  }

  // 輪播選島（v192 改用共用 buildCarousel 框架＋手遊風名牌膠囊/聚光燈）：中間最大、左右露出、滑動/點兩邊/箭頭/圓點循環
  let carouselIndex = 0;        // 記住選中的島（回首頁不跳回第一座）
  let carouselSpokenOnce = false; // Ollie 首次進首頁唸一次島名（自動播放被擋也不報錯）

  function buildIslandCarousel(level, byIsland, worldStatus) {
    const items = ISLANDS.map(isl => {
      const iSt = worldStatus ? worldStatus.islands[isl.id] : { count: 0, target: 3, rescued: false };
      const games = (byIsland[isl.id] || []).length;
      return {
        isl, iSt, games,
        name: isl.name,
        cls: `${isl.cls}${iSt.rescued ? ' rescued' : ''}`,
        data: { island: isl.id },
        aria: `${isl.name}，${isl.desc}共 ${games} 種遊戲，${iSt.rescued ? '今日已拯救' : `今日拯救 ${iSt.count}/${iSt.target}`}`
      };
    });
    const carousel = buildCarousel({
      wrapClass: 'island-carousel-wrap',
      slideClass: 'island-slide',
      ariaLabel: '五大主題島嶼，左右滑動或點兩邊的島切換，點中間的島進入遊戲',
      items,
      initialIndex: carouselIndex,
      spacing: 80,
      sideScale: 0.43,
      prevLabel: '上一座島',
      nextLabel: '下一座島',
      render: ({ isl, iSt, games }) => {
        const stars = [0, 1, 2].map(k =>
          `<span class="carousel-star${k < iSt.count ? ' on' : ''}">★</span>`).join('');
        const flag = iSt.rescued ? `<g class="map-flag" aria-hidden="true">
            <rect x="78" y="-104" width="6" height="76" rx="3" fill="#a98a68" stroke="#33415c" stroke-width="2.5"/>
            <polygon points="84,-104 122,-90 84,-76" fill="#a8dcc0" stroke="#33415c" stroke-width="3" stroke-linejoin="round"/>
            <text x="92" y="-84" font-size="17">🏆</text>
          </g>` : '';
        const sub = iSt.rescued
          ? `🎮 ${games} 種遊戲・🏆 今日已拯救`
          : `🎮 ${games} 種遊戲・今日拯救 ${iSt.count}/${iSt.target}`;
        return `
        <div class="menu-slide-stage" aria-hidden="true">
          <div class="carousel-spotlight"></div>
          <div class="carousel-spot-floor"></div>
          <svg class="island-slide-art" viewBox="-132 -218 264 264" aria-hidden="true">${islandArt(isl.id, 0, 0)}${flag}</svg>
        </div>
        <div class="island-slide-label" aria-hidden="true">
          <div class="island-slide-stars">${stars}</div>
          <div class="island-slide-name" style="--menu-accent:${isl.accent}">${isl.emoji} ${isl.name}</div>
          <div class="island-slide-sub">${sub}</div>
          <div class="island-slide-enter">👆 點我進入！</div>
        </div>`;
      },
      onCenter: item => showLevel(level, item.isl.id),
      onChange: idx => {
        carouselIndex = idx;
        // Ollie 看不懂島名，換島就唸出來讓他選
        if (level === 'k') { try { speak(ISLANDS[idx].name); } catch (_) { /* 唸不出來不報錯 */ } }
      }
    });
    // Ollie 首次進首頁：唸目前選中的島（瀏覽器擋自動播放就靜默，之後換島互動會唸）
    if (level === 'k' && !carouselSpokenOnce) {
      carouselSpokenOnce = true;
      setTimeout(() => { try { speak(ISLANDS[carousel.getIndex()].name); } catch (_) { /* 靜默 */ } }, 350);
    }
    return carousel.$wrap;
  }

  function buildGameEntries(level, isTest) {
    const entries = {
      math: [
        { key: 'timed', cls: 'c-orange', emoji: '⏱️', name: '計時算式挑戰', sub: level === 'k' ? '90 秒起（依怪獸等級加時）限時討伐' : (level === 'g12' ? '75 秒起（依怪獸等級加時）限時討伐' : '60 秒起（依怪獸等級加時）限時討伐') },
        { key: 'cards', cls: 'c-purple', emoji: '🃏', name: '數字配對翻牌', sub: level === 'g3' ? '找出 8 對算式和答案' : '找出 6 對算式和答案' },
        { key: 'connect', cls: 'c-green', emoji: '🔗', name: '算式連連看', sub: '把算式和正確答案連起來' },
        { key: 'snake', cls: 'c-blue', emoji: '🐍', name: '算式貪食蛇', sub: '控制方向去吃正確答案！' },
        { key: 'fruitNinja', cls: 'c-orange', emoji: '🍉', name: '忍者切水果', sub: '滑動刀光砍掉正確答案的水果！' },
        { key: 'catchMath', cls: 'c-purple', emoji: '🏴‍☠️', name: '算式海賊王', sub: '草帽夥伴出擊！打掉等於目標數字的算式！' },
        { key: 'whackMath', cls: 'c-green', emoji: '🔨', name: '算式打地鼠', sub: '九宮格冒地鼠！敲出對應算式或答案' },
        { key: 'trenchBug', cls: 'c-orange', emoji: '🪨', name: '深溝打蟲大戰', sub: '丟正確答案的石頭打蜘蛛／蠍子／蜈蚣！' },
        { key: 'mathRace', cls: 'c-blue', emoji: '🏎️', name: '極速數學賽車', sub: '左中右三車道狂飆，衝過正確答案！' },
        (isTest || level === 'g3') ? { key: 'scaleMath', cls: 'c-blue', emoji: '⚖️', name: '天秤比大小', sub: '分數小數・公尺公分・公斤公克・公升毫升換算！' } : null,
        (isTest || level !== 'k') ? { key: 'wordProblem', cls: 'c-pink', emoji: '📝', name: '數學應用題', sub: level === 'g12' ? '讀文字情境題，算出正確答案！' : '兩步驟四則・找錢・時間・周長應用題' } : null,
        (isTest || level !== 'k') ? { key: 'fractionPizza', cls: 'c-orange', emoji: '🍕', name: '分數披薩店', sub: level === 'g3' ? '切披薩學分數・等值分數・分數加減！' : '切一半、四個人分披薩，認識 1/2 和 1/4！' } : null,
        (isTest || level !== 'k') ? { key: 'columnMath', cls: 'c-purple', emoji: '🧮', name: '直式計算擂台', sub: level === 'g3' ? '三位數加減・兩位數乘除直式，一格一格算！' : '兩位數加減直式，進位退位一格一格算！' } : null
      ].filter(Boolean),
      idiom: [
        (isTest || level === 'g3') ? { key: 'meaning', cls: 'c-green', emoji: '📖', name: '看說明猜成語', sub: '看說明選成語・看成語選說明' } : null,
        { key: 'blank', cls: 'c-pink', emoji: '✏️', name: '成語填空', sub: level === 'k' ? '聽一聽，選出缺的字' : '選出缺少的字' },
        { key: 'frogRiver', cls: 'c-green', emoji: '🐸', name: '青蛙過河', sub: level === 'k' ? '聽語音唸 2 次，跳上正確的大注音荷葉！' : (level === 'g12' ? '無注音！4 排×4 片荷葉，聽成語連跳過河！' : '進階無注音！聽 1 次成語，閃過同音陷阱荷葉！') },
        (isTest || level === 'g3') ? { key: 'context', cls: 'c-blue', emoji: '💬', name: '句子填成語', sub: '讀一段句子，選出適合的成語' } : null,
        (isTest || level === 'g3') ? { key: 'search', cls: 'c-orange', emoji: '🔍', name: '成語方格尋寶', sub: '10×10 漢字迷宮，圈出所有成語' } : null,
        (isTest || level === 'g3') ? { key: 'typoHunt', cls: 'c-purple', emoji: '🧐', name: '挑錯字達人', sub: '找出句子裡用錯的字（的/得、乾/幹等）' } : null,
        (isTest || level !== 'k') ? { key: 'radicalRace', cls: 'c-blue', emoji: '🏎️', name: '部首極速賽車', sub: level === 'g12' ? '三車道衝刺！選出國字的正確部首' : '進階易混淆部首極速挑戰！' } : null,
        { key: 'readingDetective', cls: 'c-green', emoji: '📖', name: '閱讀理解小偵探', sub: level === 'k' ? '聽故事選圖片，在故事裡找線索！' : (level === 'g12' ? '讀短段落找線索，答案藏在句子裡！' : '推論題＋主旨題，用線索破案！') }
      ].filter(Boolean),
      brain: [
        { key: 'geomDrop', cls: 'c-purple', emoji: '🧩', name: '幾何拼圖挑戰', sub: level === 'k' ? '從 8 塊中選 2 塊拼出目標形狀' : (level === 'g12' ? '從 8 塊中選 2～3 塊拼出目標形狀' : '從 8 塊中選 2～4 塊拼出目標形狀') },
        { key: 'colorDrop', cls: 'c-pink', emoji: '🎨', name: '調色盤挑戰', sub: '從 8 顆彩球中選 2 顆調出目標顏色！' },
        { key: 'logicPuzzle', cls: 'c-blue', emoji: '🧠', name: '圖形邏輯推演', sub: level === 'k' ? '看規律選下一個・找不一樣（3 選 1）' : (level === 'g12' ? '序列規律・九宮格推演（4 選 1）' : '數列・棋盤格・九宮格進階推演（4 選 1）') },
        { key: 'sudoku', cls: 'c-orange', emoji: '🔢', name: '數獨', sub: level === 'k' ? '圖案數獨 4×4～5×5，每排每行不重複！' : (level === 'g12' ? '數獨 5×5～6×6，動腦填滿整盤！' : '數獨 7×7～8×8，挑戰完整一盤！') }
        // 七巧板（v176）、節奏大師（v177）選單已移除下架，程式保留
      ],
      life: [
        { key: 'clockMaker', cls: 'c-orange', emoji: '🕰️', name: '小小鐘錶匠', sub: level === 'k' ? '認識整點、半點與 5 分刻度' : (level === 'g12' ? '撥時鐘與簡單經過時間' : '精準指針與生活時間應用題') },
        { key: 'taiwanMap', cls: 'c-green', emoji: '🗺️', name: '台灣縣市點點名', sub: '本島 19 縣市看名點圖 × 看圖選名' },
        { key: 'shinchanQuiz', cls: 'c-pink', emoji: '🖍️', name: '小新生活問答', sub: level === 'k' ? '大班趣味生活題！看小新大笑或懷疑' : (level === 'g12' ? '低年級生活常識＆安全問答' : '中年級生活科學與台灣常識') },
        { key: 'magnetGame', cls: 'c-purple', emoji: '🧲', name: '磁鐵接物大挑戰', sub: '異極相吸接食物・同極相斥彈飛炸彈！' },
        // 小小老闆找錢（v190）選單已移除下架，程式保留
        { key: 'bodyDoctor', cls: 'c-green', emoji: '🦷', name: '身體小醫生', sub: level === 'k' ? '當小醫生認身體部位・刷牙洗手好習慣！' : (level === 'g12' ? '當小醫生把食物放進營養紅綠燈！' : '身體系統情境題・心臟骨骼消化大挑戰！') },
        (isTest || level !== 'g3') ? { key: 'measureQuiz', cls: 'c-blue', emoji: '📏', name: '量詞大考驗', sub: level === 'k' ? '全注音 218 題！6 選 1 猜對數量用詞' : '進階 200 題！難字注音・6 選 1 挑戰' } : null
      ].filter(Boolean),
      en: [
        level === 'k'
          ? { key: 'enPicture', cls: 'c-blue', emoji: '🖼️', name: 'Look & Choose', sub: '1000 Illustrated Words' }
          : (level === 'g12'
            ? { key: 'enPicture7', cls: 'c-blue', emoji: '🖼️', name: 'Look & Choose', sub: '750 Easy Everyday Words' }
            : { key: 'enPicture8', cls: 'c-blue', emoji: '🖼️', name: 'Look & Choose', sub: '500 Age-8 Words + Definitions' }),
        level === 'k'
          ? { key: 'enSpell', cls: 'c-purple', emoji: '✍️', name: 'Complete the Word', sub: 'Fill in 1–2 missing letters' }
          : (level === 'g12'
            ? { key: 'enSpell7', cls: 'c-purple', emoji: '✍️', name: 'Complete the Word', sub: '750 Easy Words · 1 missing letter' }
            : { key: 'enSpell8', cls: 'c-purple', emoji: '✍️', name: 'Complete the Word', sub: 'Fill in 1–3 missing letters' }),
        level === 'k'
          ? { key: 'enSentence', cls: 'c-green', emoji: '💬', name: 'Fill in the Blank', sub: 'Choose the right word for the sentence' }
          : (level === 'g12'
            ? { key: 'enSentence7', cls: 'c-green', emoji: '💬', name: 'Fill in the Blank', sub: 'Simple Everyday Sentences' }
            : { key: 'enSentence8', cls: 'c-green', emoji: '💬', name: 'Fill in the Blank', sub: 'Age-8 Sentence Challenge' }),
        level === 'k'
          ? { key: 'enPhonics', cls: 'c-orange', emoji: '🔊', name: 'Phonics Match', sub: 'Listen & tap 2 sound blocks' }
          : (level === 'g12'
            ? { key: 'enPhonics7', cls: 'c-orange', emoji: '🔊', name: 'Phonics Match', sub: 'Listen & tap 2 sound blocks' }
            : { key: 'enPhonics8', cls: 'c-orange', emoji: '🔊', name: 'Phonics Match', sub: 'Listen & tap 2–3 sound blocks' }),
        level === 'k'
          ? { key: 'enDialogue', cls: 'c-pink', emoji: '🗣️', name: 'Dialogue Practice', sub: 'Q&A with Pocket Monsters!' }
          : (level === 'g12'
            ? { key: 'enDialogue7', cls: 'c-pink', emoji: '🗣️', name: 'Dialogue Practice', sub: 'Q&A traps: Do/Are/Can!' }
            : { key: 'enDialogue8', cls: 'c-pink', emoji: '🗣️', name: 'Dialogue Practice', sub: 'Grammar traps: Do/Does/Did/Will!' }),
        { key: 'phonicsSpell', cls: 'c-blue', emoji: '🔤', name: '自然發音拼讀', sub: level === 'k' ? '聽單字找第一個聲音的字母！' : (level === 'g12' ? '聽聲音依序點字母，拼出 CVC 短字！' : '雙字母音 sh/ch/ee/ea，依序拼出單字！') },
        { key: 'enRoleplay', cls: 'c-pink', emoji: '🗣️', name: '英文情境對話', sub: level === 'k' ? '在情境裡跟別人說話，聽一聽選你要說的話！' : (level === 'g12' ? '餐廳點餐・買東西・問路，選句把對話講完！' : '完整情境對話 4～6 輪，選正確回應講到底！') },
        (isTest || level === 'k')
          ? { key: 'colorRace', cls: 'c-orange', emoji: '🏎️', name: 'Color Race', sub: '28 Basic + Tricky Colors Turbo Race!' }
          : null,
        (isTest || level === 'g3') ? { key: 'enPicture', cls: 'c-orange', emoji: '🖼️', name: 'Look & Choose (Hard)', sub: '1000 Advanced Words (Age 10)' } : null,
        (isTest || level === 'g3') ? { key: 'enSpell', cls: 'c-green', emoji: '✍️', name: 'Complete the Word (Hard)', sub: 'Fill in 1–3 missing letters' } : null,
        (isTest || level === 'g3') ? { key: 'enSentence', cls: 'c-pink', emoji: '💬', name: 'Fill in the Blank (Hard)', sub: 'Age-10 Advanced Sentences' } : null,
        (isTest || level === 'g3') ? { key: 'enPhonics', cls: 'c-blue', emoji: '🔊', name: 'Phonics Match (Hard)', sub: 'Listen & tap 3–5 sound blocks' } : null,
        (isTest || level === 'g3') ? { key: 'enDialogue8', cls: 'c-purple', emoji: '🗣️', name: 'Dialogue Practice (Hard)', sub: '205 Advanced Long Dialogues' } : null
      ].filter(Boolean)
    };
    const flat = [];
    Object.keys(entries).forEach(island => {
      entries[island].forEach(g => flat.push(Object.assign({ island }, g)));
    });
    return { byIsland: entries, flat };
  }

  function showLevel(level, islandId = null) {
    state.level = level;
    state.currentGameKey = null;
    state.currentGameName = '';
    state.currentIsland = islandId || null;
    const isTest = state.testMode === true;
    const L = LEVELS[level];
    if (!isTest && window.Rewards && Rewards.getTotalPlayStatus) {
      const ts = Rewards.getTotalPlayStatus(L.player);
      if (ts.locked) {
        showRestLockScreen(L.player, ts.waitMin, ts.totalUsed, ts.totalLimit);
        return;
      }
    }

    const { byIsland, flat } = buildGameEntries(level, isTest);
    const worldStatus = (window.Rewards && Rewards.getWorldStatus)
      ? Rewards.getWorldStatus(L.player, byIsland)
      : null;
    const dailyQuests = (window.Rewards && Rewards.getDailyQuests)
      ? Rewards.getDailyQuests(L.player, flat)
      : null;
    questContext = { level, isTest, player: L.player, flat };

    const cardUpdaters = []; // 遊戲選單徽章刷新（buildGameCarousel 註冊，雲端同步後呼叫）

    // 任務／商店／圖鑑／獎勵入口已移到頂部 BAR（#btn-quest／#btn-shop／#btn-dex／#btn-hub），選島頁不再放任務卡
    if (!isTest && window.Rewards && Rewards.getApiUrl()) {
      Promise.all([
        Rewards.syncAdminConfig ? Rewards.syncAdminConfig() : Promise.resolve(),
        Rewards.syncFromSheet(L.player)
      ]).then(() => {
        updateTopNav();
        cardUpdaters.forEach(fn => fn());
      });
    }

    const $testBar = isTest ? el('div', { class: 'test-diff-bar' },
      el('div', { class: 'test-diff-title' }, '🧪 54088 測試模式：切換難度（抽獎可轉，不寫入任何紀錄）'),
      el('div', { class: 'test-diff-pills' },
        el('button', { class: 'pill-btn' + (level === 'k' ? ' on' : ''), onclick: () => showLevel('k', islandId) }, '🧒 Ollie（大班）'),
        el('button', { class: 'pill-btn' + (level === 'g12' ? ' on' : ''), onclick: () => showLevel('g12', islandId) }, '👧 珊珊（低年級）'),
        el('button', { class: 'pill-btn' + (level === 'g3' ? ' on' : ''), onclick: () => showLevel('g3', islandId) }, '🧑 Vic（三年級）')
      )
    ) : null;

    // ─── 子頁面：單一主題島嶼內的遊戲選單輪播（v192） ───
    if (islandId) {
      const isl = ISLANDS.find(x => x.id === islandId) || ISLANDS[0];
      const iSt = worldStatus ? worldStatus.islands[isl.id] : { wonKeys: [], count: 0, target: 3, rescued: false };
      const games = byIsland[isl.id] || [];
      const pct = iSt.target > 0 ? Math.min(100, Math.round((iSt.count / iSt.target) * 100)) : 0;

      const $islHead = el('div', { class: `island-banner ${isl.cls}` },
        el('div', { class: 'island-banner-left' },
          el('button', { class: 'action-btn c-blue island-back-btn', onclick: () => showLevel(level, null) }, '⬅️ 返回選島'),
          el('div', { class: 'island-banner-titles' },
            el('div', { class: 'island-banner-name' }, `${isl.emoji} ${isl.name}`),
            el('div', { class: 'island-banner-sub' },
              iSt.rescued
                ? '🏆 今日已成功拯救此島！（本島今日不再提供轉盤，可繼續解任務／刷圖鑑）'
                : `今日通關 ${iSt.count} / ${iSt.target} 款不同遊戲即可拯救此島！`)
          )
        ),
        el('div', { class: 'island-progress-wrap' },
          el('div', { class: 'island-progress-bar' },
            el('div', { class: 'island-progress-fill', style: `width:${pct}%` })
          ),
          el('span', { class: 'island-progress-txt' }, iSt.rescued ? '✅ 今日已拯救' : `今日拯救 ${iSt.count}/${iSt.target}`)
        )
      );

      setScreen([
        $testBar,
        $islHead,
        buildGameCarousel(level, isl, games, iSt, L.player, isTest, cardUpdaters)
      ], { title: `${isl.emoji} ${isl.name}`, screen: 'level' });
      return;
    }

    // ─── 主頁面：🎠 五島輪播選島（今日冒險任務 v196 改頂部 BAR 獨立按鈕／頁面） ───
    const $worldBar = worldStatus ? el('div', { class: 'world-rescue-bar' },
      el('div', { class: 'wr-info' },
        el('div', { class: 'wr-title' }, `🗺️ 今日拯救進度：${worldStatus.rescuedCount} / ${worldStatus.totalIslands} 座島嶼`),
        el('div', { class: 'wr-sub' },
          worldStatus.rescue3Claimed
            ? '✅ 今日已領取「拯救 3 島」免費轉盤！'
            : (worldStatus.rescuedCount >= 3
              ? '🎊 已拯救 3 座以上島嶼！快來領取額外免費轉盤！'
              : `再拯救 ${3 - worldStatus.rescuedCount} 座島嶼，就能額外獲得 1 次免費轉盤！`))
      ),
      worldStatus.canClaimRescue3
        ? el('button', {
            class: 'action-btn c-green wr-claim-btn',
            onclick: () => {
              if (Rewards.claimRescue3Bonus(L.player, byIsland)) {
                confetti(100);
                openBonusWheel(L.player, '拯救 3 座島嶼額外轉盤！', () => showLevel(level, null));
              }
            }
          }, '🎰 領取免費轉盤！')
        : null
    ) : null;

    const $worldMap = buildIslandCarousel(level, byIsland, worldStatus);

    // 首頁順序：五島輪播最上面（第一眼看到選島）→ 今日拯救橫幅 → 吉祥物招呼
    setScreen([
      $testBar,
      $worldMap,
      $worldBar,
      isTest ? null : mascot(`哈囉 ${L.player}！選擇一座主題島嶼去拯救它，每天完成 3 個任務就能開每日寶箱喔！任務、商店、圖鑑和獎勵都在最上面的 BAR 喔！`)
    ], { title: isTest ? `🧪 54088 測試模式（${L.player} 難度）` : `🗺️ ${L.player} 的方塊冒險世界`, screen: 'level' });
  }

  /* ---------- 勝利寶箱（大獎機率 1%~5% 依怪獸等級） ---------- */
  const CHEST_SVG = `<svg viewBox="0 0 120 100" xmlns="http://www.w3.org/2000/svg">
    <rect x="14" y="24" width="92" height="28" rx="6" fill="#c67628" stroke="#1b2230" stroke-width="4.5"/>
    <rect x="14" y="48" width="92" height="40" rx="5" fill="#9c5618" stroke="#1b2230" stroke-width="4.5"/>
    <rect x="14" y="44" width="92" height="10" fill="#f5cd30" stroke="#1b2230" stroke-width="3.5"/>
    <rect x="24" y="24" width="12" height="64" fill="#f5cd30" stroke="#1b2230" stroke-width="3.5"/>
    <rect x="84" y="24" width="12" height="64" fill="#f5cd30" stroke="#1b2230" stroke-width="3.5"/>
    <rect x="49" y="39" width="22" height="22" rx="4" fill="#ffe066" stroke="#1b2230" stroke-width="3.5"/>
    <circle cx="60" cy="48" r="3.5" fill="#1b2230"/>
    <rect x="58" y="50" width="4" height="6" fill="#1b2230"/>
    <polygon points="18,12 22,4 26,12 34,15 26,18 22,26 18,18 10,15" fill="#ffe066" stroke="#1b2230" stroke-width="2"/>
    <polygon points="98,8 101,2 104,8 110,11 104,14 101,20 98,14 92,11" fill="#6ee7ff" stroke="#1b2230" stroke-width="2"/>
  </svg>`;

  const GRAND_PRIZES = [
    { emoji: '🥩', name: '吃牛排 1 次', desc: '香噴噴大牛排券！快截圖找爸媽兌換！' },
    { emoji: '🍲', name: '海底撈 1 次', desc: '海底撈火鍋 VIP 券！撈麵跟小菜吃起來！' },
    { emoji: '🍲', name: '十二段 1 次', desc: '十二段鍋物豪華兌換券！馬上截圖領獎！' },
    { emoji: '📱', name: 'iPad 時間 10 分鐘', desc: '合法加時 10 分鐘！快給爸媽認證！' }
  ];

  const THANK_LETTERS = [
    (m) => ({
      from: '👑 方塊王國國王',
      body: `親愛的勇者，謝謝你打倒了「${m}」，成功拯救了整個 ROBLOX 世界！王國裡的積木村民終於可以安心吃方形披薩了，我們決定在廣場幫你蓋一座 100 塊積木高的黃金雕像！`
    }),
    (m) => ({
      from: '🏙️ ROBLOX 積木市長',
      body: `太感謝你拯救了 ROBLOX 世界！自從「${m}」被你趕跑後，大家的方塊房子再也不會被踩扁了。特此頒發「榮譽方塊市民」感謝函一張，請收下全城居民的掌聲！`
    }),
    (m) => ({
      from: '🐱 積木貓咪村長',
      body: `喵嗚～謝謝超級英雄打敗「${m}」拯救了 ROBLOX 世界！我們村子裡的小方塊貓剛剛開了一場慶功派對，還幫你留了一塊超大的方形起司蛋糕喔！`
    }),
    (m) => ({
      from: '⚔️ 方塊騎士團長',
      body: `致最強的方塊騎士：感謝你英勇討伐「${m}」，守護了 ROBLOX 世界的和平！你的劍法跟腦力已經傳遍整個伺服器，下次怪獸再來搗亂，就靠你啦！`
    }),
    (m) => ({
      from: '🛸 宇宙方塊天文台',
      body: `緊急賀電！我們從太空看到你擊敗「${m}」的金色劍氣啦！謝謝你拯救了 ROBLOX 世界，為了紀念你的勝利，我們把天上最亮的一顆方塊星星命名為「勇者之星」！`
    }),
    (m) => ({
      from: '🟢 史萊姆和平協會',
      body: `啵啵啵～謝謝你打倒愛搞破壞的「${m}」，拯救了 ROBLOX 世界！連原本很害羞的綠方塊史萊姆都開心到跳了三層樓高，祝你下一場開寶箱手氣大爆發！`
    })
  ];

  function buildChest(tier, monsterName, perfect = false) {
    const player = currentPlayer();
    const totalSpins = perfect ? 2 : 1;
    let spinsLeft = totalSpins;
    let spinning = false;
    let spinTimer = null;

    const activePartner = (window.Rewards && Rewards.getActivePartner) ? Rewards.getActivePartner(player) : null;
    const luckBonus = activePartner ? (activePartner.luckBonus || 0) : 0;
    const cloverBonus = (state.battleItemBuffs && state.battleItemBuffs.clover) ? 15 : 0;
    const baseFever = (window.Rewards && Rewards.getAdminConfig) ? Rewards.getAdminConfig().feverChance : 15;
    const feverChance = Math.min(100, baseFever + luckBonus + cloverBonus);
    const isFever = perfect && (Math.random() * 100 < feverChance);

    const slots = window.Rewards
      ? Rewards.buildWheelSlots(isFever)
      : [
        { type: 'card', ch: '海' }, { type: 'coin', amount: 10 }, { type: 'cert' },
        { type: 'coin', amount: 20 }, { type: 'card', ch: '吃' }, { type: 'cert' },
        { type: 'cert' }, { type: 'coin', amount: 30 }, { type: 'card', ch: 'I' }
      ];

    if (isFever) {
      setTimeout(() => { sfx('fever'); confetti(200); }, 180);
    }

    // 視覺跑馬燈順序（外圈順時針＋中間）
    const PATH = [0, 1, 2, 5, 8, 7, 6, 3, 4];
    let pathCursor = 0;

    const $spinsBadge = el('span', { class: 'wheel-spins' + (perfect ? ' perfect' : '') });
    const cellNodes = slots.map((s, idx) => {
      const animStyle = isFever ? `animation-delay:${(idx * 0.06).toFixed(2)}s` : null;
      if (s.type === 'card') {
        return el('div', { class: 'wheel-cell t-card', style: animStyle },
          el('div', { class: 'wc-main' }, s.ch),
          el('div', { class: 'wc-sub' }, isFever ? '🌟 必中字卡' : '🃏 大獎字卡')
        );
      }
      if (s.type === 'coin') {
        return el('div', { class: 'wheel-cell t-coin' },
          el('div', { class: 'wc-main' }, coinIcon(true), String(s.amount)),
          el('div', { class: 'wc-sub' }, 'ROBLOX 金幣')
        );
      }
      return el('div', { class: 'wheel-cell t-cert' },
        el('div', { class: 'wc-main' }, '📜'),
        el('div', { class: 'wc-sub' }, '感謝獎狀')
      );
    });

    const $results = el('div', { class: 'wheel-results' });
    const $spinBtn = el('button', { class: 'wheel-spin-btn' });

    function updateLabels() {
      if (spinsLeft > 0) {
        $spinsBadge.textContent = perfect
          ? `✨ 滿血獎勵！剩 ${spinsLeft} / ${totalSpins} 次`
          : `🎰 可抽 ${spinsLeft} 次`;
        $spinBtn.disabled = spinning;
        $spinBtn.textContent = spinning
          ? '🎰 轉動中...'
          : (spinsLeft < totalSpins ? `🎰 再轉一次！（剩 ${spinsLeft} 次）` : '🎰 開始抽獎！');
      } else {
        $spinsBadge.textContent = `✅ 已抽完 ${totalSpins} 次`;
        $spinBtn.disabled = false;
        $spinBtn.textContent = `🎁 前往 ${player} 的獎勵中心`;
      }
    }

    function appendRewardCard(drop, roundNum) {
      const prefix = totalSpins > 1 ? `第 ${roundNum} 抽：` : '';
      if (drop.type === 'card') {
        const prizeList = (drop.prizes || []).map(p => `${p.emoji}${p.name}`).join(' ／ ');
        sfx('ko');
        confetti(120);
        $results.appendChild(el('div', { class: 'reward-card jackpot' },
          el('div', { class: 'reward-badge' }, `🃏 ${prefix}獲得大獎字卡！`),
          el('div', { class: 'chest-reveal-tile' }, drop.ch),
          el('div', { style: 'font-size:1.1rem;font-weight:900;color:#1b2230;margin:4px 0' },
            `「${drop.ch}」字卡 +1（目前共有 ${drop.count} 張）`),
          el('div', { style: 'font-size:0.9rem;font-weight:800;color:#6e3b00' },
            `可用於融合：${prizeList}`)
        ));
      } else if (drop.type === 'coin') {
        sfx('win');
        confetti(65);
        $results.appendChild(el('div', { class: 'reward-card coin-card' },
          el('div', { class: 'reward-badge', style: 'background:#0074bd' }, coinIcon(), ` ${prefix}獲得金幣！`),
          el('div', { class: 'reward-prize' }, coinIcon(true), ` +${drop.amount} 金幣`),
          el('div', { style: 'font-weight:800;color:#3d2a00' },
            `${player} 目前共有 ${drop.totalCoins} 金幣`)
        ));
      } else {
        const tpl = THANK_LETTERS[rand(0, THANK_LETTERS.length - 1)](monsterName || '大怪獸');
        sfx('good');
        $results.appendChild(el('div', { class: 'reward-card letter' },
          el('div', { class: 'letter-head' },
            el('span', null, `📜 ${prefix}ROBLOX 感謝函（獎狀 +1）`),
            el('span', { style: 'font-size:0.82rem;color:#0074bd' }, `共 ${drop.totalCerts} 張`)
          ),
          el('div', { class: 'letter-body' }, tpl.body),
          el('div', { class: 'letter-sign' }, `—— ${tpl.from} 敬上`)
        ));
      }
    }

    $spinBtn.addEventListener('click', () => {
      if (spinning) return;
      if (spinsLeft <= 0) {
        if (state.testMode) showLevel(state.level);
        else if (window.Rewards) Rewards.showHub(player);
        return;
      }
      spinning = true;
      spinsLeft--;
      const roundNum = totalSpins - spinsLeft;
      updateLabels();

      cellNodes.forEach(n => n.classList.remove('active', 'won'));
      const targetPos = rand(0, 8);
      const targetIdx = PATH[targetPos];
      const extraLoops = 2; // 至少繞 2 整圈
      const delta = (targetPos - pathCursor + 9) % 9;
      const totalSteps = extraLoops * 9 + (delta === 0 ? 9 : delta);
      let step = 0;

      function tick() {
        if (!$spinBtn.isConnected) return;
        cellNodes.forEach(n => n.classList.remove('active'));
        pathCursor = (pathCursor + 1) % 9;
        const curIdx = PATH[pathCursor];
        cellNodes[curIdx].classList.add('active');
        sfx('flip');
        step++;

        if (step >= totalSteps) {
          cellNodes[curIdx].classList.remove('active');
          cellNodes[curIdx].classList.add('won');
          const slot = slots[targetIdx];
          let drop;
          if (state.testMode) {
            if (slot.type === 'card') drop = { type: 'card', ch: slot.ch, count: 1 };
            else if (slot.type === 'coin') drop = { type: 'coin', amount: slot.amount, totalCoins: slot.amount };
            else drop = { type: 'cert', totalCerts: 1 };
          } else {
            drop = window.Rewards
              ? Rewards.grantReward(player, slot, monsterName)
              : { type: 'cert', totalCerts: 1 };
          }
          appendRewardCard(drop, roundNum);
          spinning = false;
          updateLabels();
          return;
        }

        // 越接近終點轉速越慢，製造緊張感
        const remain = totalSteps - step;
        const delay = remain <= 3 ? 280 : (remain <= 6 ? 180 : (remain <= 10 ? 115 : 65));
        spinTimer = setTimeout(tick, delay);
      }

      onCleanup(() => clearTimeout(spinTimer));
      tick();
    });

    updateLabels();

    const totalBonusPct = luckBonus + cloverBonus;
    return el('div', { class: 'wheel-area' },
      el('div', { class: 'wheel-box' + (isFever ? ' fever-mode' : '') },
        isFever ? el('div', { class: 'fever-banner' }, '🌟⚡ 超級大爆發 BONUS！全 9 格都是大獎字卡！⚡🌟') : null,
        el('div', { class: 'wheel-head' },
          el('span', null, (isFever ? '🔥 黃金全字卡轉盤' : '🎡 幸運九宮格轉盤') + (totalBonusPct > 0 ? `（🍀 +${totalBonusPct}%）` : '')),
          $spinsBadge
        ),
        el('div', { class: 'wheel-grid' }, cellNodes),
        $spinBtn
      ),
      $results
    );
  }

  function openBonusWheel(player, label, onBack) {
    const $wheel = buildChest(3, label || '圖鑑里程碑獎勵', false);
    const $backBtn = el('button', {
      class: 'action-btn c-blue',
      style: 'margin-top:16px',
      onclick: () => (onBack ? onBack() : showLevel(state.level, state.currentIsland || null))
    }, '⬅️ 返回怪獸圖鑑');
    setScreen([
      el('div', { class: 'result' },
        el('div', { class: 'big' }, '🎁'),
        el('h2', null, label || '圖鑑里程碑免費抽獎！'),
        el('div', { class: 'score' }, `${player} 每解鎖 10 隻怪獸贈送 1 次抽獎機會`),
        $wheel,
        $backBtn
      )
    ], { title: '🎰 圖鑑免費轉盤', screen: 'level' });
  }

  function showNewDexModal(m, res) {
    const tiers = window.MONSTER_TIERS || {};
    const t = tiers[m.tier] || { hp: 10, atk: 1, stars: '⭐', zh: '初級', color: '#00b06f' };
    const imgSrc = window.getMonsterImgSrc ? window.getMonsterImgSrc(m) : `img/monsters/${m.id}.svg?v=24`;
    const numStr = `#${String(m.no || 0).padStart(3, '0')}`;
    const ds = res.status;
    const pct = ds.total > 0 ? Math.round((ds.unlockedCount / ds.total) * 100) : 0;

    const backdrop = el('div', { class: 'modal-backdrop dex-unlock-backdrop' },
      el('div', { class: 'modal-box dex-unlock-modal', onclick: (e) => e.stopPropagation() },
        el('div', { class: 'dex-unlock-ribbon' },
          res.milestoneReached ? '🎊 新圖鑑解鎖＋獲得免費抽獎！' : '✨ 新怪獸圖鑑解鎖！ ✨'
        ),
        el('div', { class: 'dex-modal-head' },
          el('span', { class: 'dex-no-badge' }, numStr),
          el('span', { class: 'tier-badge', style: `background:${t.color}` }, `LV.${m.tier} ${t.zh}`)
        ),
        el('div', { class: 'dex-unlock-stage' },
          el('div', { class: 'dex-unlock-glow', style: `background:radial-gradient(circle, ${t.color}66 0%, transparent 70%)` }),
          el('img', { class: 'dex-unlock-img', src: imgSrc, alt: m.zh })
        ),
        el('h3', { class: 'dex-modal-title' }, m.zh),
        el('div', { class: 'dex-modal-en' }, m.en),
        el('div', { class: 'dex-modal-stars' }, t.stars),
        el('div', { class: 'dex-modal-desc' },
          el('div', { class: 'dex-desc-text' }, m.desc || '神秘的方塊冒險島怪獸！'),
          window.speechSynthesis ? el('button', {
            class: 'review-speak', 'aria-label': '朗讀說明',
            onclick: () => speak(`${m.zh}。${m.desc || ''}`)
          }, '🔊') : null
        ),
        el('div', { class: 'dex-unlock-prog' },
          el('div', { style: 'font-size:0.86rem;font-weight:900;color:#1b2230;margin-bottom:4px' },
            res.milestoneReached
              ? `🎁 已達 ${ds.unlockedCount} 隻！可至圖鑑領取免費轉盤！`
              : `📖 圖鑑進度：${ds.unlockedCount} / ${ds.total} 隻（再 ${ds.toNext} 隻送免費抽獎！）`),
          el('div', { class: 'dex-progress-bar', style: 'margin:0' },
            el('div', { class: 'dex-progress-fill', style: `width:${pct}%` })
          )
        ),
        el('button', {
          class: 'action-btn c-green',
          style: 'margin-top:14px;width:100%',
          onclick: () => backdrop.remove()
        }, '🎉 太棒了！收進圖鑑')
      )
    );
    backdrop.addEventListener('click', () => backdrop.remove());
    document.body.appendChild(backdrop);
    setTimeout(() => { sfx('ko'); confetti(90); }, 120);
  }

  /* ---------- 智慧不出重複題引擎（跨回合記住已出題目，至少連續 3 場不重複） ---------- */
  const SEEN_PREFIX = 'mi_seen_v1:';
  function getSeenIds(deckKey) {
    try {
      const raw = localStorage.getItem(SEEN_PREFIX + currentPlayer() + ':' + deckKey);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) { return []; }
  }
  function saveSeenIds(deckKey, arr) {
    try {
      localStorage.setItem(SEEN_PREFIX + currentPlayer() + ':' + deckKey, JSON.stringify(arr));
    } catch (_) {}
  }
  function smartShuffle(deckKey, items, getId) {
    if (!Array.isArray(items) || items.length <= 1) return (items || []).slice();
    const idFn = typeof getId === 'function' ? getId : (x, i) => (x && (x.q || x.w || x.s || x.plain)) || (Array.isArray(x) ? x[1] : String(i));
    const seenList = getSeenIds(deckKey);
    const seenSet = new Set(seenList);
    const fresh = [];
    const staleMap = new Map();
    items.forEach((it, i) => {
      const id = String(idFn(it, i));
      if (!seenSet.has(id)) fresh.push({ it, id });
      else staleMap.set(id, it);
    });
    // 若剩下的未出題目已不到 15 題，只保留最舊一半之外的近期紀錄，確保「先出完全部」再由最久沒看過的開始輪替
    const orderedStale = [];
    seenList.forEach(id => {
      if (staleMap.has(id)) {
        orderedStale.push({ it: staleMap.get(id), id });
        staleMap.delete(id);
      }
    });
    const combined = [...shuffle(fresh), ...orderedStale];
    // 預先將本回合前 16 題寫入近期已出清單（並把長度限制在 items.length - 1，確保絕對不卡死）
    const maxKeep = Math.min(Math.max(items.length - 1, 0), 120);
    const nextSeen = [...seenList.filter(id => !combined.slice(0, 16).some(c => c.id === id)), ...combined.slice(0, 16).map(c => c.id)];
    const trimmed = maxKeep > 0 ? nextSeen.slice(-maxKeep) : [];
    saveSeenIds(deckKey, trimmed);
    return combined.map(c => c.it);
  }

  /* ---------- 問答類共用：遊戲結束「查看全部題目與解答（錯題 highlight）」 ---------- */
  function buildQuizReview(history, title) {
    if (!history || !history.length) return { extra: null, modal: null };
    const wrongCount = history.filter(h => h.wrong).length;
    const list = el('div', { class: 'review-list' },
      history.map((h, i) =>
        el('div', { class: 'review-item ' + (h.wrong ? 'is-wrong' : 'is-ok') },
          el('div', { class: 'review-head' },
            el('span', { class: 'review-badge ' + (h.wrong ? 'bad' : 'ok') }, h.wrong ? '❌ 曾答錯' : '✅ 答對'),
            el('span', { class: 'review-word' }, `${i + 1}. ${h.q}`)
          ),
          el('div', { class: 'review-ans' }, `解答：${h.ans}`),
          h.tip ? el('div', { class: 'review-meaning' }, `💡 ${h.tip}`) : null
        )
      )
    );
    const modal = el('div', { class: 'modal-backdrop' },
      el('div', { class: 'modal-box', onclick: (e) => e.stopPropagation() },
        el('h3', { class: 'modal-title' }, `${title}（共 ${history.length} 題・錯 ${wrongCount} 題）`),
        list,
        el('button', { class: 'action-btn c-green', onclick: () => { modal.hidden = true; } }, '👍 我看完了')
      )
    );
    modal.hidden = true;
    modal.addEventListener('click', () => { modal.hidden = true; });
    const extra = el('div', { style: 'margin-bottom:16px' },
      el('button', {
        class: 'pill-btn on',
        onclick: () => { modal.hidden = false; }
      }, wrongCount > 0 ? `📋 查看所有題目與解答（錯 ${wrongCount} 題）` : `📋 查看所有題目與解答（共 ${history.length} 題）`)
    );
    return { extra, modal };
  }

  // 結果畫面
  function showResult({ emoji, title, score, retry, extra, modal, won = false, tier = 1, monsterName = '', perfect = false, retryLabel = '🔁 再玩一次', menuLabel = '🎮 選別的遊戲' }) {
    // 獲勝時先記錄到該玩家獨立的怪獸圖鑑（54088 測試模式不記錄任何資料）
    let dexNotice = null;
    let newDexReveal = null;
    if (!state.testMode && won && window.Rewards && Rewards.recordDefeat) {
      const m = (window.MONSTERS || []).find(x => x.zh === monsterName || x.en === monsterName);
      if (m) {
        const res = Rewards.recordDefeat(currentPlayer(), m.id);
        if (res.isNew) {
          newDexReveal = { m, res };
        }
        if (res.milestoneReached) {
          dexNotice = el('div', { class: 'feedback good', style: 'margin:10px auto;max-width:460px' },
            `🎊 圖鑑解鎖達 ${res.status.unlockedCount} / ${res.status.total} 隻！獲得 1 次免費轉盤抽獎！（可至怪獸圖鑑領取）`);
        } else if (res.isNew) {
          dexNotice = el('div', { class: 'feedback good', style: 'margin:10px auto;max-width:460px' },
            `📖 新圖鑑解鎖！#${String(m.no).padStart(3, '0')} ${m.zh}（目前 ${res.status.unlockedCount} / ${res.status.total}）`);
        }
      }
    }
    // 打完一局（不管輸贏）都計入該遊戲本小時 1 次（測試模式不計入）
    const gKey = state.currentGameKey;
    const gName = state.currentGameName;
    const gIsland = state.currentIsland || findIslandForKey(gKey);
    if (!state.testMode && window.Rewards && Rewards.recordPlay && gKey) {
      Rewards.recordPlay(currentPlayer(), gKey, gName);
    }
    // 記錄每日島嶼拯救進度與每日任務
    let islandNotice = null;
    let islandAlreadyRescued = false;
    if (window.Rewards && Rewards.recordDailyProgress && gKey && gIsland) {
      const { byIsland } = buildGameEntries(state.level, state.testMode === true);
      const dp = Rewards.recordDailyProgress(currentPlayer(), {
        gameKey: gKey,
        islandId: gIsland,
        won,
        perfect,
        tier,
        availableByIsland: byIsland
      });
      islandAlreadyRescued = dp.alreadyRescued;
      const islMeta = ISLANDS.find(x => x.id === gIsland);
      const islName = islMeta ? `${islMeta.emoji} ${islMeta.name}` : gIsland;
      if (dp.justRescued) {
        islandNotice = el('div', { class: 'feedback good', style: 'margin:10px auto;max-width:460px;background:#fef3c7;border-color:#f59e0b;color:#92400e' },
          `🏆 恭喜成功拯救「${islName}」！（今日已拯救 ${dp.rescuedCount} / 5 座島嶼${dp.rescuedCount === 3 ? '，已解鎖額外免費轉盤！' : ''}）`);
      } else if (won && dp.alreadyRescued) {
        islandNotice = el('div', { class: 'feedback', style: 'margin:10px auto;max-width:460px;background:#e0f2fe;border-color:#0284c7;color:#075985' },
          `✅ 今日已拯救「${islName}」，本島今日不再提供轉盤囉！快回選島去拯救其他島嶼吧！`);
      } else if (won) {
        islandNotice = el('div', { class: 'feedback good', style: 'margin:10px auto;max-width:460px' },
          `🗺️ 「${islName}」拯救進度：今日 ${dp.islandCount} / ${dp.islandTarget} 款遊戲`);
      }
    }
    // 獲勝時若裝備招財系夥伴或吸金磁鐵道具，結算額外加贈金幣
    let partnerCoinNotice = null;
    const activePartner = (window.Rewards && Rewards.getActivePartner) ? Rewards.getActivePartner(currentPlayer()) : null;
    const magnetBonus = (won && state.battleItemBuffs && state.battleItemBuffs.magnet) ? 15 : 0;
    const pBonus = (won && activePartner && activePartner.coinBonus > 0) ? activePartner.coinBonus : 0;
    const totalBonusCoins = pBonus + magnetBonus;
    if (won && totalBonusCoins > 0 && window.Rewards && Rewards.addCoins) {
      if (!state.testMode) {
        Rewards.addCoins(currentPlayer(), totalBonusCoins, `${pBonus ? activePartner.monster.zh + ' 招財' : ''}${pBonus && magnetBonus ? '＋' : ''}${magnetBonus ? '吸金磁鐵' : ''}`);
      }
      partnerCoinNotice = el('div', { class: 'feedback good', style: 'margin:10px auto;max-width:460px;background:#fef3c7;border-color:#f59e0b;color:#92400e' },
        `💰 ${pBonus ? `夥伴「${activePartner.monster.zh}」+${pBonus}` : ''}${pBonus && magnetBonus ? ' ＋ ' : ''}${magnetBonus ? `🧲 吸金磁鐵 +${magnetBonus}` : ''}＝額外獲得 +${totalBonusCoins} 金幣！${state.testMode ? '（測試模擬）' : ''}`);
    }
    const usedTicketHost = el('div', { class: 'wheel-area' });
    const ticketCount = (window.Rewards && Rewards.getItems) ? (Number(Rewards.getItems(currentPlayer()).ticket) || 0) : 0;
    const $rescuedBlock = (won && islandAlreadyRescued)
      ? el('div', { class: 'island-rescued-block' },
          el('div', { style: 'font-size:2.2rem;margin-bottom:6px' }, '🏝️✅'),
          el('div', { style: 'font-weight:900;font-size:1.1rem;margin-bottom:6px' }, '此島今日已拯救完成！'),
          el('div', { style: 'font-size:0.9rem;color:#475569;margin-bottom:12px' }, '轉盤已關閉，快去挑戰其他尚未拯救的主題島嶼吧！'),
          ticketCount > 0 ? el('button', {
            class: 'action-btn c-orange',
            style: 'margin-bottom:8px;width:100%',
            onclick: () => {
              const r = Rewards.useItem(currentPlayer(), 'ticket');
              if (!r.ok) return;
              sfx('fever');
              confetti(60);
              usedTicketHost.innerHTML = '';
              usedTicketHost.appendChild(buildChest(tier, monsterName, perfect));
            }
          }, `🎟️ 使用「島嶼再戰券」解鎖轉盤（剩 ${ticketCount} 張）`) : null,
          el('button', { class: 'action-btn c-blue', onclick: () => showLevel(state.level, null) }, '🎠 回到選島')
        )
      : null;
    if ($rescuedBlock) usedTicketHost.appendChild($rescuedBlock);
    if (state.testMode) {
      dexNotice = el('div', { class: 'feedback', style: 'margin:10px auto;max-width:460px;background:#ecfdf5;border-color:#16a34a;color:#065f46' },
        '🧪 54088 測試模式：抽獎轉盤可正常體驗，本次遊玩與抽獎結果不會寫入任何紀錄。');
    }
    const safeRetry = () => {
      if (!state.testMode && window.Rewards && Rewards.getTotalPlayStatus) {
        const ts = Rewards.getTotalPlayStatus(currentPlayer());
        if (ts.locked) {
          showRestLockScreen(currentPlayer(), ts.waitMin, ts.totalUsed, ts.totalLimit);
          return;
        }
      }
      if (!state.testMode && window.Rewards && Rewards.getPlayStatus && gKey) {
        const ps = Rewards.getPlayStatus(currentPlayer(), gKey);
        if (ps.remaining <= 0) {
          showCooldownModal(gName || gKey, ps.waitMin);
          return;
        }
      }
      retry();
    };
    sfx('win');
    confetti(100);
    setScreen([
      el('div', { class: 'result' },
        el('div', { class: 'big' }, emoji),
        el('h2', null, title),
        el('div', { class: 'score' }, score),
        dexNotice,
        partnerCoinNotice,
        islandNotice,
        (won && !islandAlreadyRescued) ? buildChest(tier, monsterName, perfect) : (won && islandAlreadyRescued ? usedTicketHost : null),
        extra,
        el('div', { class: 'btn-row' },
          el('button', { class: 'action-btn c-orange', onclick: safeRetry }, retryLabel),
          el('button', { class: 'action-btn c-blue', onclick: () => showLevel(state.level, gIsland || null) }, menuLabel)
        )
      ),
      modal
    ], { title: `${LEVELS[state.level].emoji} ${LEVELS[state.level].name}` });
    if (newDexReveal) {
      showNewDexModal(newDexReveal.m, newDexReveal.res);
    }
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
  if ($questBtn) $questBtn.addEventListener('click', openDailyQuests);
  if ($shopBtn) $shopBtn.addEventListener('click', openOutfitShop);
  if ($dexBtn) $dexBtn.addEventListener('click', () => window.Rewards && Rewards.showDex && Rewards.showDex(currentPlayer()));
  if ($hubBtn) $hubBtn.addEventListener('click', () => window.Rewards && Rewards.showHub && Rewards.showHub(currentPlayer()));
  $home.addEventListener('click', () => (currentScreen === 'game' ? showLevel(state.level, state.currentIsland || null) : showHome()));
  $title.addEventListener('click', showHome);
  $sound.addEventListener('click', () => {
    state.sound = !state.sound;
    $sound.textContent = state.sound ? '🔔' : '🔕';
  });

  window.App = {
    state, games: {},
    el, rand, shuffle, sample, smartShuffle, rubyWord, rubyChar, coinIcon,
    speak, speakEn, getSpeechRate, speakBtn, optSpeakBtn, withOptSpeak, fixTtsText, addTtsFix, sfx, confetti, mascot, createBattle,
    setScreen, onCleanup, showHome, showLevel, showResult, buildQuizReview, openBonusWheel, openOutfitShop, cheer,
    levelName: () => LEVELS[state.level].name,
    levelTitle: () => `${LEVELS[state.level].emoji} ${LEVELS[state.level].name}`,
    start: showHome
  };
})();
