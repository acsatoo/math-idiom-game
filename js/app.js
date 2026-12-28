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
  const $topbar = document.querySelector('.topbar');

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
  if ($version && APP_VERSION) { $version.textContent = APP_VERSION; $version.hidden = false; }

  const state = {
    level: null,          // 'k' | 'g12' | 'g3'
    testMode: false,      // 54088 測試帳號：全遊戲／全難度／不限次數／抽獎不寫入紀錄
    sound: true,
    currentGameKey: null,
    currentGameName: ''
  };

  // v271 英文遊戲全英文介面：英文島所有入口（含程度變體）共用判定，
  // 戰鬥／道具／loading／結算／轉盤等共用 UI 依此切換，不出現中文與注音。
  const EN_GAME_KEYS = new Set([
    'enPicture', 'enPicture7', 'enPicture8', 'enSpell', 'enSpell7', 'enSpell8',
    'enSentence', 'enSentence7', 'enSentence8', 'enPhonics', 'enPhonics7', 'enPhonics8',
    'enDialogue', 'enDialogue7', 'enDialogue8', 'phonicsSpell', 'enRoleplay',
    'colorRace', 'harpoonFish'
  ]);
  function isEnglishGameKey(key) { return EN_GAME_KEYS.has(key); }
  function isEnglishUi() { return isEnglishGameKey(state.currentGameKey); }
  function isEnglishChrome() { return isEnglishUi() || state.currentIsland === 'en'; }
  function displayPlayerName(player, en) {
    return en && player === '珊珊' ? 'Shanshan' : player;
  }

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
      class: 'speak-btn', 'aria-label': lang === 'en' ? 'Listen' : '朗讀',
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
      class: 'opt-speak-btn', 'aria-label': lang === 'en' ? 'Listen to this choice' : '朗讀這個選項', title: lang === 'en' ? 'Listen to this choice' : '聽一聽這個選項',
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
      } else if (kind === 'starup') {
        // v293 升星：星星逐顆飛入的叮咚琶音＋最後大和弦
        [1047, 1319, 1568, 2093, 2637].forEach((f, i) => tone(f, i * 0.16, 0.32, 'sine', 0.2));
        [523, 659, 784, 1047].forEach(f => tone(f, 0.85, 0.55, 'triangle', 0.18));
        sweepTone(400, 2400, 0, 0.8, 'sine', 0.07);
      } else if (kind === 'jackpot') {
        // v293 結算倍率觸發：快速上行＋金幣叮噹＋大和弦
        [784, 988, 1175, 1568, 1976, 2637].forEach((f, i) => tone(f, i * 0.07, 0.3, 'triangle', 0.2));
        [2093, 2637, 3136].forEach((f, i) => tone(f, 0.45 + i * 0.09, 0.4, 'sine', 0.18));
        [523, 659, 784, 1047, 1319].forEach(f => tone(f, 0.75, 0.6, 'triangle', 0.16));
      } else if (kind === 'flip') { tone(520, 0, 0.06, 'square', 0.06); }
      else if (kind === 'win') { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.25)); }
    } catch (e) { /* 忽略不支援的瀏覽器 */ }
  }

  function coinIcon(lg = false) {
    return el('span', { class: 'coin-ico' + (lg ? ' lg' : ''), html: window.svg3dImg('coin','coin-3d'), 'aria-hidden': 'true' });
  }

  /* ---------- ROBLOX 方塊角色 SVG ---------- */
  const HERO_SVG = window.svg3dImg('hero-ollie','hero-3d');

  const VIC_HERO_SVG = window.svg3dImg('hero-vic','hero-3d');

  const OLLIE_HERO_SVG = window.svg3dImg('hero-ollie','hero-3d');

  const SHAN_HERO_SVG = window.svg3dImg('hero-shan','hero-3d');

  /* ---------- 👗 3D 套裝（js/outfit.js，v202） ----------
     首頁輪播／橫幅三人組／戰鬥舞台共用裝備套裝 3D 圖。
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
      window.svg3dImg(player === '珊珊' ? 'hero-shan' : player === 'Vic' ? 'hero-vic' : 'hero-ollie', 'hero-3d home-hero-3d');
  }

  function currentHeroSvg() {
    // 舞台全換 3D 套裝圖（靜態，攻擊/受傷動畫由 .fighter 容器負責）；
    // v273 起（v274 換帥版形象）：54088 testMode 對戰舞台與吉祥物直接用 54088 本人形象（與首頁同一張圖）。
    if (state.testMode) return homeExtraImg('dad54088', 'home-extra-dad battle-dad');
    const player = (LEVELS[state.level] && LEVELS[state.level].player) || 'Ollie';
    const svg = outfitSvg(player, 'Stage', { animated: false });
    if (svg) return svg;
    if (state.level === 'g3') return VIC_HERO_SVG;
    if (state.level === 'k') return OLLIE_HERO_SVG;
    if (state.level === 'g12') return SHAN_HERO_SVG;
    return HERO_SVG;
  }
  // v291：造型即時同步到已存在的戰鬥舞台／選單吉祥物。買造型、裝備、
  // 管理員分配或雲端同步後呼叫，避免選單已換、戰鬥 DOM 還停在舊造型。
  function currentHeroKey() {
    if (state.testMode) return 'dad54088';
    const player = currentPlayer();
    let suitId = '';
    try {
      const outfit = window.Rewards && Rewards.getOutfit ? Rewards.getOutfit(player) : null;
      suitId = (outfit && outfit.equippedSuit) || '';
      // v295 武器解鎖狀態併入 key，解鎖當下戰鬥/吉祥物即時換上有武器版
      if (suitId && window.Outfit && Outfit.weaponUnlockedOf) {
        suitId += Outfit.weaponUnlockedOf(outfit, suitId) ? ':w1' : ':w0';
      }
    } catch (e) { suitId = ''; }
    return player + ':' + suitId;
  }
  function refreshHeroNode(node) {
    if (!node) return;
    const key = currentHeroKey();
    if (node.dataset.heroKey === key) return;
    node.dataset.heroKey = key;
    node.innerHTML = currentHeroSvg();
  }
  function refreshHeroOutfits() {
    document.querySelectorAll('.fighter.hero, .mascot .owl').forEach(refreshHeroNode);
  }
  window.addEventListener('outfit-changed', refreshHeroOutfits);
  window.addEventListener('storage', refreshHeroOutfits);

  const SLASH_SVG = (crit) => window.svg3dImg('slash','slash-3d'+(crit?' crit':''));

  const DRAGON_SVG = window.svg3dImg('dragon','dragon-3d');

  /* ---------- 隨機抽怪獸（100 種 × 5 等級，依玩家年齡封頂） ----------
     Ollie（大班）只抽 LV.1–2、珊珊（小一二）LV.1–3、Vic（小三）全階；
     54088 測試模式全階。無盡模式換怪也走這裡，封頂自動生效。 */
  const MONSTER_TIER_CAP = { k: 2, g12: 3, g3: 5 };
  function monsterTierCap() {
    return state.testMode ? 5 : (MONSTER_TIER_CAP[state.level] || 5);
  }
  function pickMonster(excludeId) {
    const list = window.MONSTERS || [{ id: 'fire-dragon', zh: '噴火巨龍', en: 'Fire Dragon', tier: 4 }];
    const tiers = window.MONSTER_TIERS || { 4: { hp: 20, atk: 3, heroHp: 12, stars: '⭐⭐⭐⭐', zh: '傳說', en: 'Legend', color: '#f5821f' } };
    const cap = monsterTierCap();
    let pool = list.filter(x => (Number(x.tier) || 1) <= cap);
    if (!pool.length) pool = list; // 資料異常保底（下方 tier 再 clamp，徽章/血量不超封頂）
    if (pool.length > 1 && excludeId) {
      const rest = pool.filter(x => x.id !== excludeId);
      if (rest.length) pool = rest;
    }
    const base = pool[rand(0, pool.length - 1)];
    const tier = Math.min(Number(base.tier) || 1, cap);
    const t = tiers[tier] || tiers[1];
    return {
      id: base.id, zh: base.zh, en: base.en, tier,
      hp: t.hp, atk: t.atk, heroHp: t.heroHp,
      stars: t.stars, tierZh: t.zh, tierEn: t.en, color: t.color
    };
  }

  const TIMED_GAMES = new Set(['timed', 'snake', 'fruitNinja', 'catchMath', 'whackMath', 'trenchBug', 'mathRace', 'radicalRace', 'colorRace', 'magnetGame']);

  function guineaPigWheelSvg(lv) { return window.svg3dImg('gp-wheel-' + Math.max(0, Math.min(5, lv|0)), 'gp-wheel-3d'); }

  /* ---------- 打怪闖關戰場元件 ---------- */
  function createBattle({ heroMaxHp, bossMaxHp, capBossHp, atk, isEn = false, endlessBoss = false } = {}) {
    const enUi = !!(isEn || isEnglishUi());
    let m = pickMonster();
    const hMax = heroMaxHp || m.heroHp;
    let bMax = bossMaxHp || m.hp;
    if (capBossHp && bMax > capBossHp) bMax = capBossHp;
    let bAtk = atk || m.atk;
    let heroHp = hMax;
    let bossHp = bMax;
    /* v296 英雄攻擊力：依裝備套裝稀有度/星等/武器（Outfit.attackForSuit）；
       答對扣怪血＝攻擊力（夥伴連擊/爆氣胡蘿蔔再 ×2），血扣光提前獲勝。
       54088 測試模式用目前程度玩家的模擬造型計算。 */
    const heroAtk = (() => {
      try {
        if (!window.Outfit || !Outfit.attackForSuit) return 1;
        const player = currentPlayer();
        const outfit = window.Rewards && Rewards.getOutfit
          ? Rewards.getOutfit(player, state.testMode ? { test: true } : undefined) : null;
        const suit = outfit && Outfit.suitById(outfit.equippedSuit);
        if (!suit) return 1;
        return Outfit.attackForSuit(suit, Outfit.suitStarsOf(outfit, suit.id),
          Outfit.weaponUnlockedOf(outfit, suit.id));
      } catch (e) { return 1; }
    })();
    const fmtDmg = (v) => window.Outfit && Outfit.formatAttack
      ? Outfit.formatAttack(v) : String(Math.round(v * 100) / 100);
    let slain = 0;
    let combo = 0;

    const $heroHpTxt = el('span', { class: 'hp-num' }, `${heroHp} / ${hMax}`);
    const $bossHpTxt = el('span', { class: 'hp-num' }, `${bossHp} / ${bMax}`);
    const $heroTrail = el('div', { class: 'hp-trail' });
    const $bossTrail = el('div', { class: 'hp-trail' });
    const $heroFill = el('div', { class: 'hp-fill hero' });
    const $bossFill = el('div', { class: 'hp-fill boss' });
    const $heroBox = el('div', { class: 'hp-box' },
      el('div', { class: 'hp-label' },
        el('span', null, enUi ? '🧱 HERO' : '🧱 方塊騎士',
          el('span', { class: 'atk-tag hero-atk-tag' }, enUi ? `ATK ${fmtDmg(heroAtk)}` : `攻${fmtDmg(heroAtk)}`)),
        $heroHpTxt),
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
    $hero.dataset.heroKey = currentHeroKey();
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
      const pImg = window.getMonsterImgSrc ? window.getMonsterImgSrc(activePartner.monster) : 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==#monster:'+activePartner.monster.id;
      const initLabel = pSk.id === 'shield' ? '×1'
        : (pSk.id === 'coin' ? `+${activePartner.coinBonus}`
        : (pSk.id === 'time' ? '+5s'
        : (pSk.id === 'luck' ? '+5%' : (enUi ? 'COMBO' : '連3'))));
      $partnerStatus = el('span', { class: 'pc-status' }, initLabel);
      $partnerChip = el('div', {
        class: `partner-chip sk-${pSk.id}`,
        style: `border-color:${pSk.color}`,
        title: enUi ? `${activePartner.monster.en}: ${({
          shield: 'Blocks one wrong answer with no HP loss.',
          coin: 'Earn bonus coins when you clear the game.',
          time: 'Start timed games with extra time.',
          luck: 'Bonus wheel chance +5%.',
          combo: 'Every 3-hit combo deals double damage.'
        })[pSk.id] || 'Partner skill'}` : `${activePartner.monster.zh}：${pSk.desc}`
      },
        el('img', { src: pImg, alt: enUi ? activePartner.monster.en : activePartner.monster.zh }),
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
      $gpBox = el('div', { class: 'gp-wheel-box lv-0', title: enUi ? 'Answer faster to make the guinea pig run faster!' : '答得越快，天竺鼠跑得越拼命！' }, gpSvgWrap);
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
          title: enUi ? ({
            shield: 'Blocks one wrong answer with no HP loss.',
            lens: 'Removes one wrong choice.',
            hourglass: 'Adds time or slows the game down.',
            carrot: 'Double damage for the next 3 correct answers.',
            magnet: 'Earn 15 bonus coins when you clear the game.',
            heart: 'Restore 3 HP now.',
            clover: 'Bonus wheel chance +15%.'
          })[id] || meta.desc : meta.desc,
          onclick: () => activateItem(id, meta)
        },
          el('span', { class: 'bi-icon' }, meta.icon),
          el('span', { class: 'bi-cnt' }, armed ? (enUi ? 'ON' : '已啟用') : `×${cnt}`)
        );
        $itemBar.appendChild($b);
      });
      $itemBar.hidden = shown === 0;
    }

    function activateItem(id, meta) {
      if (!window.Rewards || !Rewards.useItem) return;
      if (id === 'heart' && heroHp >= hMax) {
        showFx(enUi ? '❤️ HP is already full!' : '❤️ 血量已經滿囉！', 'shield-block');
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
          showFx(enUi ? '🔍 The hint lens cannot be used here. (Not used)' : '🔍 這題不適用放大鏡喔（未扣除）', 'shield-block');
          return;
        }
        Rewards.useItem(currentPlayer(), id);
        itemLensUsed = true;
        showFx(enUi ? '🔍 One wrong choice removed!' : '🔍 放大鏡刪掉 1 個錯選項！', 'shield-block');
        sfx('good');
        renderItemBar();
        return;
      }
      if (id === 'hourglass') {
        if (itemHourglassUsed) return;
        if (typeof hourglassFn !== 'function') {
          showFx(enUi ? '⏳ The hourglass cannot be used here. (Not used)' : '⏳ 本關不適用沙漏喔（未扣除）', 'shield-block');
          return;
        }
        Rewards.useItem(currentPlayer(), id);
        itemHourglassUsed = true;
        state.battleItemBuffs.hourglass = true;
        hourglassFn(8);
        showFx(enUi ? '⏳ Hourglass on! +8 seconds / slower!' : '⏳ 沙漏啟動！+8 秒／放慢！', 'shield-block');
        sfx('good');
        renderItemBar();
        return;
      }
      const res = Rewards.useItem(currentPlayer(), id);
      if (!res.ok) return;
      if (id === 'shield') {
        shieldLeft++;
        showFx(enUi ? '🛡️ Shield on!' : '🛡️ 免死金牌已啟動！', 'shield-block');
        sfx('good');
      } else if (id === 'carrot') {
        doubleDmgLeft += 3;
        if (showPig && gpLevel < 4) setPigLevel(4);
        showFx(enUi ? '⚡ Power Carrot! Double damage for 3 hits!' : '⚡ 爆氣胡蘿蔔！3 題雙倍傷害！', 'crit');
        sfx('fever');
      } else if (id === 'magnet') {
        itemMagnet = true;
        state.battleItemBuffs.magnet = true;
        showFx(enUi ? '🧲 Coin Magnet on! +15 coins on clear' : '🧲 吸金磁鐵已啟動！過關 +15', 'shield-block');
        sfx('good');
      } else if (id === 'heart') {
        const healed = Math.min(3, hMax - heroHp);
        heroHp = Math.min(hMax, heroHp + 3);
        showFx(enUi ? `❤️ Healing Heart! +${healed} HP` : `❤️ 急救愛心果！+${healed} 愛心`, 'slash');
        spawnParticles('hero', ['#fb7185', '#f43f5e', '#fde047', '#ffffff'], 12);
        sfx('good');
        sync();
      } else if (id === 'clover') {
        itemClover = true;
        state.battleItemBuffs.clover = true;
        showFx(enUi ? '🍀 Lucky Clover on! BONUS +15%' : '🍀 四葉草啟動！BONUS +15%', 'shield-block');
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
        el('span', { class: 'boss-name' }, enUi ? m.en : m.zh),
        el('span', { class: 'atk-tag' }, enUi ? `ATK ${bAtk}` : `攻${bAtk}`)
      ));
      $bossInfo.appendChild($bossHpTxt);
      $bossImg.src = window.getMonsterImgSrc ? window.getMonsterImgSrc(m) : 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==#monster:'+m.id;
      $bossImg.alt = m.en;
      if (!$bossImg.parentNode) { $boss.innerHTML = ''; $boss.appendChild($bossImg); }
      $boss.classList.remove('ko');
      renderBg(m.tier);
    }

    function sync() {
      refreshHeroNode($hero); // v291 造型中途變更（購買/同步）即時換上
      $heroHpTxt.textContent = `${heroHp} / ${hMax}`;
      $bossHpTxt.textContent = `${Math.ceil(bossHp)} / ${bMax}`; // v296 小數血量顯示無條件進位
      const hPct = Math.max(0, (heroHp / hMax) * 100) + '%';
      const bPct = Math.max(0, (bossHp / bMax) * 100) + '%';
      $heroFill.style.width = hPct;
      $heroTrail.style.width = hPct;
      $bossFill.style.width = bPct;
      $bossTrail.style.width = bPct;
      $heroBox.classList.toggle('danger', heroHp > 0 && heroHp / hMax <= 0.35);

      if (!showPig && combo >= 2) {
        $combo.textContent = combo >= 5
          ? (enUi ? `⚡ x${combo} ULTRA!` : `⚡ x${combo} 無雙連擊！`)
          : (enUi ? `🔥 x${combo} COMBO` : `🔥 x${combo} 連擊`);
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
      const dmg = Math.round(heroAtk * (isPartnerCombo ? 2 : 1) * (isCarrot ? 2 : 1) * 100) / 100;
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
          ? (enUi ? `⚡ CARROT x2! -${fmtDmg(dmg)}` : `⚡ 爆氣胡蘿蔔雙倍！-${fmtDmg(dmg)}`)
          : (isPartnerCombo
            ? (enUi ? `🔥 PARTNER BURST! -${fmtDmg(dmg)}` : `🔥 夥伴爆氣連擊！-${fmtDmg(dmg)}`)
            : (isCrit
              ? (enUi ? `⚡ CRIT SLASH! -${fmtDmg(dmg)}` : `⚡ 爆擊斬殺！-${fmtDmg(dmg)}`)
              : (enUi ? `⚔️ SLASH! -${fmtDmg(dmg)}` : `⚔️ 砍中怪獸！-${fmtDmg(dmg)}`))),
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
          showFx(enUi ? `💥 K.O.! Next: LV.${m.tier} ${m.en}` : `💥 K.O.！出現 LV.${m.tier} ${m.zh}`, 'ko-banner');
        } else {
          $boss.classList.add('ko');
          showFx(enUi ? '💥 K.O.! VICTORY!' : '💥 K.O.！討伐成功！', 'ko-banner');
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
        if ($partnerStatus) $partnerStatus.textContent = enUi ? 'BLOCKED' : '已擋';
        if ($partnerChip) $partnerChip.classList.add('used');
        flash($hero, 'attack');
        spawnParticles('hero', ['#38bdf8', '#7dd3fc', '#ffffff', '#0ea5e9'], 14);
        showFx(enUi ? '🛡️ PARTNER SHIELD!' : '🛡️ 夥伴擋下傷害！', 'shield-block');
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
      showFx(enUi ? `🔥 HIT! -${dmg} ❤️` : `🔥 怪獸攻擊！-${dmg} ❤️`, 'chomp');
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
      bossHp: () => Math.ceil(bossHp), // v296 對外整數（題數/進度語意不被小數血量弄壞）
      heroAttack: () => heroAtk,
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

  /* ---------- v293 升星全螢幕慶祝：光芒放射＋星星逐顆飛入＋彩帶＋音效 ---------- */
  function showStarUpCelebration(suit, stars, outfit) {
    if (!suit || !window.Outfit) return;
    document.querySelectorAll('.starup-overlay').forEach(n => n.remove());
    const bonus = Outfit.coinBonusForSuit(suit, stars);
    const starRow = el('div', { class: 'starup-stars', 'aria-hidden': 'true' },
      Array.from({ length: Outfit.MAX_STARS }, (_, i) =>
        el('span', {
          class: 'starup-star' + (i < stars ? ' lit' : ' dim'),
          style: `animation-delay:${0.25 + i * 0.22}s`
        }, i < stars ? '★' : '☆')));
    const overlay = el('div', {
      class: 'starup-overlay', role: 'dialog', 'aria-modal': 'true',
      'aria-label': `${suit.name} 升到 ${stars} 星`
    },
      el('div', { class: 'starup-rays', 'aria-hidden': 'true' }),
      el('div', { class: 'starup-card' },
        el('div', { class: 'starup-title' }, stars >= Outfit.MAX_STARS ? '🌟 滿星啦！🌟' : '⭐ 升星成功！⭐'),
        el('div', { class: 'starup-figure', html: Outfit.renderSuitPreview(suit, { lazy: false, outfit }) }),
        el('div', { class: 'starup-name' }, `「${suit.name}」${stars} 星`),
        starRow,
        bonus ? el('div', { class: 'starup-effect' },
          `🪙 金幣加成機率 ${bonus.chance}% ×${bonus.multiplier}`) : null,
        el('button', { class: 'starup-close', type: 'button' }, '太棒了！🎉')
      ));
    const close = () => { overlay.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.key === 'Escape' || e.key === 'Enter') close(); };
    overlay.addEventListener('click', close);
    document.addEventListener('keydown', onKey);
    document.body.appendChild(overlay);
    sfx('starup');
    confetti(200);
    setTimeout(() => { if (overlay.isConnected) confetti(160); }, 700);
    setTimeout(() => { if (overlay.isConnected) confetti(120); }, 1500);
    setTimeout(close, 4200);
    const btn = overlay.querySelector('.starup-close');
    if (btn) btn.focus();
  }

  /* ---------- v295 武器解鎖全螢幕慶祝（比照升星誇張展示） ---------- */
  function showWeaponCelebration(suit) {
    if (!suit || !window.Outfit) return;
    document.querySelectorAll('.starup-overlay').forEach(n => n.remove());
    const overlay = el('div', {
      class: 'starup-overlay', role: 'dialog', 'aria-modal': 'true',
      'aria-label': `${suit.name} 武器解鎖`
    },
      el('div', { class: 'starup-rays', 'aria-hidden': 'true' }),
      el('div', { class: 'starup-card' },
        el('div', { class: 'starup-title' }, '⚔️ 武器解鎖！⚔️'),
        el('div', { class: 'starup-figure', html: Outfit.renderSuitPreview(suit, { lazy: false, weapon: true }) }),
        el('div', { class: 'starup-name' }, `「${suit.name}」拿起武器啦！`),
        el('div', { class: 'starup-effect' }, '首頁、商店與戰鬥畫面都換上有武器版'),
        el('button', { class: 'starup-close', type: 'button' }, '太帥了！🎉')
      ));
    const close = () => { overlay.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.key === 'Escape' || e.key === 'Enter') close(); };
    overlay.addEventListener('click', close);
    document.addEventListener('keydown', onKey);
    document.body.appendChild(overlay);
    sfx('starup');
    confetti(200);
    setTimeout(() => { if (overlay.isConnected) confetti(160); }, 700);
    setTimeout(() => { if (overlay.isConnected) confetti(120); }, 1500);
    setTimeout(close, 4200);
    const btn = overlay.querySelector('.starup-close');
    if (btn) btn.focus();
  }

  /* ---------- 吉祥物（方塊騎士） ---------- */
  function mascot(text) {
    const $owl = el('div', { class: 'owl', html: currentHeroSvg() });
    $owl.dataset.heroKey = currentHeroKey();
    return el('div', { class: 'mascot' }, $owl,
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
    const enChrome = isEnglishChrome();
    if ($home) $home.setAttribute('aria-label', enChrome ? 'Back' : '回首頁');
    if ($sound) $sound.setAttribute('aria-label', enChrome ? 'Sound' : '音效');
    const show = currentScreen === 'level' && !state.testMode && !!LEVELS[state.level];
    const showQuest = currentScreen === 'level' && !!LEVELS[state.level];
    if ($questBtn) $questBtn.hidden = !showQuest;
    if ($shopBtn) $shopBtn.hidden = !showQuest;
    if ($dexBtn) $dexBtn.hidden = !show;
    if ($hubBtn) $hubBtn.hidden = !show;
    // 小螢幕：有頂部導覽鈕時 CSS 把它們排到第二列，避免獎勵/音效被擠出畫面
    if ($topbar) $topbar.classList.toggle('has-top-nav', showQuest);
    if (!window.Rewards) return;
    const player = currentPlayer();
    try {
      if ($questBtn && showQuest) {
        const ctx = getDailyQuestContext();
        if (ctx) {
          const dq = ctx.dailyQuests;
          $questBtn.innerHTML = enChrome ? `📜 <span class="quest-word">Quests </span>${dq.completedCount}/3` : `📜 <span class="quest-word">任務 </span>${dq.completedCount}/3`;
          $questBtn.title = enChrome
            ? (dq.claimed ? 'Daily quests: chest claimed' : (dq.allDone ? 'Daily quests: all done — open your chest!' : `Daily quests: ${dq.completedCount} / 3 done`))
            : (dq.claimed
              ? '今日冒險任務：每日寶箱已領取'
              : (dq.allDone ? '今日冒險任務：全部完成，點我開每日寶箱！' : `今日冒險任務：已完成 ${dq.completedCount} / 3`));
          $questBtn.classList.toggle('quest-ready', dq.allDone && !dq.claimed);
        }
      }
      if ($shopBtn && showQuest) {
        const coins = Rewards.loadLocal ? Rewards.loadLocal(player).coins : 0;
        $shopBtn.innerHTML = enChrome ? '🛍️ <span class="shop-word">Shop</span>' : '🛍️ <span class="shop-word">商店</span>';
        $shopBtn.title = enChrome
          ? (state.testMode ? 'Outfit shop: test mode, free to try' : `Outfit shop (${coins} coins)`)
          : (state.testMode
            ? '造型商店：54088 測試模式免費試穿，不寫入紀錄'
            : `造型商店：衣服／褲子／鞋子／髮型／眼鏡／武器（目前 ${coins} 金幣）`);
      }
      if (!show) return;
      const ds = Rewards.getDexStatus ? Rewards.getDexStatus(player) : null;
      if ($dexBtn && ds) {
        $dexBtn.textContent = enChrome ? (ds.pendingSpins > 0 ? `📖 Dex 🎁×${ds.pendingSpins}` : `📖 Dex ${ds.unlockedCount}/${ds.total}`) : (ds.pendingSpins > 0 ? `📖 圖鑑 🎁×${ds.pendingSpins}` : `📖 圖鑑 ${ds.unlockedCount}/${ds.total}`);
        $dexBtn.title = enChrome ? `Monster Dex: ${ds.unlockedCount} / ${ds.total} caught` : `怪獸圖鑑：已收服 ${ds.unlockedCount} / ${ds.total} 隻`;
      }
      const st = Rewards.loadLocal ? Rewards.loadLocal(player) : null;
      if ($hubBtn && st) {
        const ct = Object.values(st.cards || {}).reduce((a, b) => a + (Number(b) || 0), 0);
        $hubBtn.textContent = enChrome ? '🎁 Rewards' : '🎁 獎勵';
        $hubBtn.title = enChrome ? `Rewards: ${st.coins} coins, ${ct} cards, ${st.certs} certificates, ${st.vouchers.length} vouchers` : `獎勵與兌換中心：金幣 ${st.coins}・卡片 ${ct}・證書 ${st.certs}・兌換券 ${st.vouchers.length}`;
      }
    } catch (e) { /* 頂部標籤更新失敗不影響畫面 */ }
  }
  /* 切畫面時關閉所有掛在 body 的 modal（任務/商店/圖鑑卡/獎勵確認/管理員等），
     避免殘留在新畫面上。有登記 _closeModal 的走它自己的 close（連同移除
     document keydown 監聽），其餘直接移除。畫面內嵌的 modal（如錯題回顧，
     在 #app 裡）不在此列，由 setScreen 換內容自然清掉。 */
  function closeAllModals() {
    document.querySelectorAll('body > .modal-backdrop').forEach(n => {
      if (typeof n._closeModal === 'function') {
        try { n._closeModal(); } catch (_) { /* 關閉失敗不擋切畫面 */ }
      }
      if (n.isConnected) n.remove();
    });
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
          q.gameKey ? el('button', {
            class: 'dq-go', type: 'button',
            'aria-label': `直接開始玩${q.gameName || ''}`,
            onclick: () => { close(); launchGame(q.gameKey, q.gameName); }
          }, q.done ? '再玩一次' : '開始玩') : null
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
    backdrop._closeModal = close; // 切畫面時由 closeAllModals 正確關閉（含移除 keydown）
    document.addEventListener('keydown', onKeydown);
    document.body.appendChild(backdrop);
    $closeBtn.focus();
  }
  // 🛍️ 3D 套裝商店（v202：整套販售，試穿/購買/裝備；54088 無限金幣不寫紀錄）
  function openOutfitShop() {
    if (!LEVELS[state.level]) return;
    if (!window.Outfit || !window.Rewards || !Rewards.getOutfit) return;
    document.querySelectorAll('.outfit-shop-backdrop').forEach(n => n.remove());
    const player = currentPlayer();
    const testOpt = { test: state.testMode === true };
    const suits = Outfit.suitsFor(player);
    let outfit = Rewards.getOutfit(player, testOpt); // 觸發舊單品退幣遷移
    let trySuitId = outfit.equippedSuit;
    let selectedId = outfit.equippedSuit;
    let dirty = false;
    let message = state.testMode
      ? '🧪 54088 無限金幣 ∞：隨便亂買，不寫入紀錄'
      : (outfit.legacyRefundCoins > 0
        ? `舊單品已全額退幣 ${outfit.legacyRefundCoins} 金幣！點套裝先試穿，喜歡再買。`
        : '點套裝先試穿，喜歡再買或裝備！');
    let backdrop;
    const rarityName = { default: '預設', common: '普通', rare: '稀有', legend: '傳說' };
    // silent===true：切畫面時被 closeAllModals 關閉，新畫面會自己渲染，
    // 不要再 showLevel 回選島蓋掉目標畫面（一般點擊傳入的是 event，不算 silent）
    const close = (silent) => {
      document.removeEventListener('keydown', onKeydown);
      if (backdrop) backdrop.remove();
      if (synth) synth.cancel();
      if (silent === true) return;
      if (dirty) refreshHeroOutfits(); // v291 戰鬥畫面同步新造型
      if (dirty && currentScreen === 'level' && LEVELS[state.level]) {
        showLevel(state.level, state.currentIsland || null);
      } else updateTopNav();
    };
    const onKeydown = (e) => { if (e.key === 'Escape') close(); };
    const coinsNow = () => Rewards.loadLocal ? Rewards.loadLocal(player).coins : 0;
    const selectedSuit = () => suits.find(x => x.id === selectedId) || suits[0];
    function refreshAfter(result, okMsg) {
      if (result && result.outfit) {
        outfit = result.outfit;
        trySuitId = outfit.equippedSuit;
        selectedId = outfit.equippedSuit;
      }
      message = result && result.ok ? okMsg : ((result && result.reason) || '操作失敗，請再試一次');
      if (result && result.ok) {
        dirty = true; refreshHeroOutfits();
        if (result.weapon && result.suit) showWeaponCelebration(result.suit);
        else if (result.upgraded && result.suit) showStarUpCelebration(result.suit, result.stars, outfit);
        else { confetti(45); sfx('ko'); }
      }
      else sfx('bad');
      render();
      updateTopNav();
    }
    function render() {
      const suit = selectedSuit();
      const owned = new Set(outfit.ownedSuits || []);
      const isOwned = suit.price === 0 || owned.has(suit.id);
      const isEquipped = outfit.equippedSuit === suit.id;
      const stars = Outfit.suitStarsOf(outfit, suit.id);
      const canUpgrade = isOwned && suit.price > 0 && !suit.limited && stars < Outfit.MAX_STARS;
      const starPrice = Outfit.starPriceForSuit(suit); // v298 升星半價
      const shortCoins = canUpgrade && !state.testMode ? starPrice - coinsNow()
        : (!isOwned && !state.testMode ? suit.price - coinsNow() : 0);
      const weaponOn = Outfit.weaponUnlockedOf(outfit, suit.id);
      const weaponPrice = Outfit.weaponPriceForSuit(suit);
      const weaponShort = isOwned && suit.price > 0 && !weaponOn && !state.testMode
        ? weaponPrice - coinsNow() : 0;
      const bonusNow = Outfit.coinBonusForSuit(suit, isOwned ? stars : 1);
      const bonusMax = Outfit.coinBonusForSuit(suit, Outfit.MAX_STARS);
      const $closeBtn = el('button', {
        class: 'quest-close-btn outfit-shop-close', type: 'button',
        'aria-label': '關閉造型商店', onclick: close
      }, '✕');
      const actionBtns = [];
      if (!isOwned) {
        actionBtns.push(el('button', {
          class: 'action-btn c-orange outfit-shop-action' + (shortCoins > 0 ? ' cant-afford' : ''), type: 'button',
          onclick: () => refreshAfter(Rewards.buySuit(player, suit.id, testOpt), `買到「${suit.name}」1 星，已自動裝備！`)
        }, state.testMode ? `🪙 ∞ 亂買「${suit.name}」` : `🪙 ${suit.price} 買「${suit.name}」`));
      } else if (isEquipped) {
        actionBtns.push(el('button', { class: 'action-btn c-blue outfit-shop-action', type: 'button', disabled: true },
          `✅ 穿著中「${suit.name}」${stars ? ' ' + Outfit.starText(stars) : ''}`));
      } else {
        actionBtns.push(el('button', {
          class: 'action-btn c-green outfit-shop-action', type: 'button',
          onclick: () => refreshAfter(Rewards.equipSuit(player, suit.id, testOpt), `已裝備「${suit.name}」`)
        }, `裝備「${suit.name}」`));
      }
      if (canUpgrade) {
        actionBtns.push(el('button', {
          class: 'action-btn c-orange outfit-shop-action outfit-shop-upgrade' + (shortCoins > 0 ? ' cant-afford' : ''),
          type: 'button',
          onclick: () => refreshAfter(Rewards.buySuit(player, suit.id, testOpt),
            `「${suit.name}」升到 ${stars + 1} 星！金幣加成機率 +5%`)
        }, state.testMode
          ? `⭐ ∞ 升到 ${stars + 1} 星`
          : `⭐ 🪙 ${starPrice} 升到 ${stars + 1} 星（半價・機率 +5%）`));
      } else if (isOwned && suit.price > 0 && !suit.limited && stars >= Outfit.MAX_STARS) {
        actionBtns.push(el('button', {
          class: 'action-btn c-blue outfit-shop-action outfit-shop-maxstar', type: 'button', disabled: true
        }, `🌟 ${Outfit.MAX_STARS} 星滿星！`));
      }
      if (suit.limited) {
        actionBtns.push(el('button', {
          class: 'action-btn c-blue outfit-shop-action outfit-shop-cny', type: 'button', disabled: true
        }, Outfit.isCnyHoliday()
          ? '🧧 新年假期中：獲勝金幣無條件 ×3！（2/11 套裝消失）'
          : '🧧 農曆年假期 2/4–2/10 金幣 ×3，2/11 套裝消失'));
      } else if (suit.price > 0 && !isOwned) {
        actionBtns.push(el('button', {
          class: 'action-btn c-blue outfit-shop-action outfit-shop-weapon-locked', type: 'button', disabled: true
        }, `⚔️ 武器 ${weaponPrice} 金幣（先解鎖造型才能解鎖武器）`));
      } else if (suit.price > 0 && !weaponOn) {
        actionBtns.push(el('button', {
          class: 'action-btn c-orange outfit-shop-action outfit-shop-weapon' + (weaponShort > 0 ? ' cant-afford' : ''),
          type: 'button',
          onclick: () => refreshAfter(Rewards.buyWeapon(player, suit.id, testOpt),
            `⚔️「${suit.name}」武器解鎖，已自動裝備！`)
        }, state.testMode
          ? `⚔️ ∞ 解鎖「${suit.name}」武器`
          : `⚔️ 🪙 ${weaponPrice} 解鎖武器（造型價 2/3）`));
      } else if (suit.price > 0 && weaponOn) {
        actionBtns.push(el('button', {
          class: 'action-btn c-blue outfit-shop-action outfit-shop-weapon-on', type: 'button', disabled: true
        }, `⚔️ 武器已解鎖「${suit.name}」`));
      }
      const $card = el('div', { class: 'outfit-shop-card' },
        el('div', { class: 'outfit-shop-head' },
          el('div', null,
            el('div', { class: 'outfit-shop-title' }, `🛍️ ${player} 的套裝商店`),
            el('div', { class: 'outfit-shop-sub' }, message)
          ),
          el('div', { class: 'outfit-shop-coins' }, state.testMode ? '🪙 ∞ 無限' : `🪙 ${coinsNow()}`),
          $closeBtn
        ),
        el('div', { class: 'outfit-shop-body suit-shop-body' },
          el('div', { class: 'outfit-shop-preview' },
            el('div', {
              class: 'outfit-shop-avatar suit-shop-avatar' + (isOwned ? '' : ' locked'),
              html: Outfit.renderAvatar(player, outfit, 'Shop', { suitId: trySuitId })
            }, isOwned ? null : el('span', { class: 'outfit-shop-lock-badge' }, '🔒 購買後揭曉')),
            el('div', { class: 'outfit-shop-selected' },
              el('strong', { class: 'outfit-shop-selected-name' },
                suit.name + (stars ? ` ${Outfit.starText(stars)}` : ''),
                optSpeakBtn(() => `${suit.name}${stars ? `，${stars} 星` : ''}。${suit.desc || ''}`)),
              el('span', null, `${rarityName[suit.rarity] || suit.rarity}・${suit.desc || ''}`),
              el('span', { class: 'outfit-shop-effect' },
                suit.limited
                  ? (Outfit.isCnyHoliday()
                    ? '🧧 新年假期效果：獲勝抽到金幣無條件 ×3！'
                    : '🧧 新年限定：農曆年假期（2/4–2/10）獲勝金幣無條件 ×3，假期結束套裝消失')
                  : bonusNow
                  ? (isOwned
                    ? `🪙 ${stars} 星效果：獲勝抽到金幣時 ${bonusNow.chance}% 機率 ×${bonusNow.multiplier}` +
                      (canUpgrade ? '（升星再 +5%）' : '（滿星！）')
                    : `🪙 1 星效果：${bonusNow.chance}% 機率 ×${bonusNow.multiplier}，半價升星每星 +5%（最高 ${Outfit.MAX_STARS} 星 ${bonusMax.chance}%）`)
                  : '🪙 套裝效果：無金幣加成'),
              el('span', { class: 'outfit-shop-attack' },
                `⚔️ 攻擊力 ${Outfit.formatAttack(Outfit.attackForSuit(suit, isOwned ? stars : 1, weaponOn))}` +
                (suit.price > 0 && !suit.limited && !weaponOn ? '（解鎖武器 +0.5）' : '') +
                '：答對扣怪獸這麼多血，血扣光提前獲勝！'),
              suit.price > 0 && !suit.limited
                ? el('span', { class: 'outfit-shop-weapon-status' },
                    !isOwned ? `⚔️ 武器：先買造型，再花 ${weaponPrice} 金幣解鎖`
                      : weaponOn ? '⚔️ 武器：已解鎖（有武器版）'
                      : `⚔️ 武器：未解鎖（無武器版），${weaponPrice} 金幣解鎖`)
                : null,
              shortCoins > 0
                ? el('span', { class: 'outfit-shop-short' }, `🪙 金幣還不夠，還差 ${shortCoins} 金幣（目前 ${coinsNow()}）`)
                : (weaponShort > 0
                  ? el('span', { class: 'outfit-shop-short' }, `🪙 解鎖武器金幣還不夠，還差 ${weaponShort} 金幣（目前 ${coinsNow()}）`)
                  : null)
            ),
            actionBtns,
            state.testMode ? el('button', {
              class: 'action-btn c-green outfit-shop-action', type: 'button',
              onclick: () => {
                let last = null;
                suits.forEach(x => { if (x.price > 0 && !owned.has(x.id)) last = Rewards.buySuit(player, x.id, testOpt); });
                suits.forEach(x => {
                  if (x.price > 0 && !x.limited && !Outfit.weaponUnlockedOf(Rewards.getOutfit(player, testOpt), x.id)) {
                    last = Rewards.buyWeapon(player, x.id, testOpt);
                  }
                });
                refreshAfter(last && last.ok ? last : { ok: true, outfit: Rewards.getOutfit(player, testOpt) },
                  '🪙 ∞ 全部買下了（含武器），隨便換裝！');
              }
            }, '🪙 ∞ 全部買下含武器（54088）') : null
          ),
          el('div', { class: 'outfit-shop-main' },
            el('div', { class: 'outfit-shop-grid suit-shop-grid' },
              suits.map(x => {
                const has = x.price === 0 || owned.has(x.id);
                const wearing = outfit.equippedSuit === x.id;
                const xStars = Outfit.suitStarsOf(outfit, x.id);
                const $btn = el('button', {
                  class: 'outfit-shop-item rarity-' + x.rarity +
                    (selectedId === x.id ? ' selected' : '') + (wearing ? ' wearing' : '') +
                    (has ? '' : ' locked'),
                  type: 'button', 'aria-label': x.name,
                  onclick: () => {
                    selectedId = x.id;
                    trySuitId = x.id;
                    message = wearing ? `目前穿著「${x.name}」`
                      : has ? `試穿「${x.name}」${xStars} 星中${x.price > 0 ? (Outfit.weaponUnlockedOf(outfit, x.id) ? '（有武器版）' : '（無武器版，可解鎖武器）') : ''}，按裝備就換上`
                      : `🔒 神秘試穿「${x.name}」中，購買後揭曉真面目並自動裝備`;
                    if (state.level === 'k') speak(x.name);
                    render();
                  }
                },
                  el('span', { class: 'outfit-shop-rarity rarity-' + x.rarity }, x.limited ? '🧧 限定' : (rarityName[x.rarity] || x.rarity)),
                  el('span', {
                    class: 'outfit-shop-item-art suit-shop-item-art',
                    html: Outfit.renderSuitPreview(x, { lazy: x.price > 0, outfit })
                  }),
                  el('span', { class: 'outfit-shop-item-name' }, x.name),
                  xStars ? el('span', { class: 'outfit-shop-stars' }, Outfit.starText(xStars)) : null,
                  el('span', { class: 'outfit-shop-item-meta' },
                    wearing ? '✅ 穿著中' : has ? (x.price === 0 ? '免費'
                        : x.limited ? '衣櫃已有・🧧假期金幣×3'
                        : (Outfit.weaponUnlockedOf(outfit, x.id) ? '衣櫃已有・⚔️武器已解鎖' : '衣櫃已有・⚔️武器未解鎖'))
                      : (state.testMode ? `🔒 🪙 ${x.price}・∞` : `🔒 🪙 ${x.price}`))
                );
                return withOptSpeak($btn, () => `${x.name}。${x.desc || ''}`);
              })
            )
          )
        )
      );
      if (!backdrop) {
        backdrop = el('div', {
          class: 'modal-backdrop outfit-shop-backdrop', role: 'dialog', 'aria-modal': 'true',
          'aria-label': '套裝商店'
        });
        backdrop.addEventListener('click', close);
        backdrop._closeModal = () => close(true); // 切畫面時靜默關閉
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
    closeAllModals(); // 圖鑑/任務/商店/管理員等 modal 不殘留到新畫面
    if (cleanupFn) { cleanupFn(); cleanupFn = null; }
    if (synth) synth.cancel();
    $app.innerHTML = '';
    [].concat(nodes).forEach(n => n && $app.appendChild(n));
    $title.textContent = title || (isEnglishChrome() ? '🧱 Block Adventure Island' : '🧱 方塊冒險島');
    $home.hidden = !showHome;
    updateTopNav();
    applyZhuyin();
    window.scrollTo(0, 0);
  }
  function onCleanup(fn) { cleanupFn = fn; }

  function applyZhuyin() {
    // Ollie／珊珊顯示注音；Vic 不顯示（v195 起移除注音開關）
    const show = (state.level === 'k' || state.level === 'g12') && !isEnglishChrome();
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
        el('div', { style: 'font-size:0.95rem;font-weight:700;color:#b9c6e8' }, '管理員專用後台，請輸入密碼進入（密碼由雲端驗證）'),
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

  /* v238 首頁人物保底全換 3D 圖（hero-ollie/shan/vic），舊 SVG 人物已移除 */
  // 54088／administrator 3D 圖（v211 rembg 去背；v274 54088 換帥氣年輕生活化形象，首頁＋對戰舞台共用）
  function homeExtraImg(key, cls) {
    const b64 = (window.HOME_EXTRA_IMAGE_DATA || {})[key] || '';
    return `<span class="suit-figure home-extra-figure ${cls || ''}" aria-hidden="true"><img class="suit-img" src="data:image/webp;base64,${b64}" alt="" draggable="false"></span>`;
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
    const bossSrc = featured && window.getMonsterImgSrc ? window.getMonsterImgSrc(featured) : 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==#monster:fire-dragon';

    const embers = [12, 26, 42, 58, 74, 88].map((leftPct, i) => {
      const em = el('span', { class: 'home-ember' });
      em.style.left = `${leftPct}%`;
      em.style.animationDelay = `${(i * 0.55).toFixed(2)}s`;
      return em;
    });

    const pool = bossPool.length ? bossPool : mons;
    const foes = [0, 1, 2].map(k => pool.length ? pool[(pool.indexOf(featured) + k * 3) % pool.length] : null);
    const foeSrc = m => (m && window.getMonsterImgSrc) ? window.getMonsterImgSrc(m) : 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==#monster:fire-dragon';
    // 手遊風 logo 標記：漸層圓角方塊＋小島與星（v189 拿掉 RPG 紋章盾）
    const crestSvg = window.svg3dImg('crest','crest-3d');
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
        aria: '54088 測試模式', art: homeExtraImg('dad54088','home-extra-dad'),
        onEnter: () => { state.testMode = true; showLevel('g3'); } },
      { id: 'admin', cls: 'c-purple', name: "administrator", speakName: 'administrator', speakLang: 'en', accent: '#e8c476',
        aria: "administrator 管理員登入", art: homeExtraImg('gearAdmin','home-extra-gear'),
        onEnter: promptAdminLogin }
    ]);

    setScreen([
      $heroStage,
      $playerCarousel
    ], { showHome: false, screen: 'home' });
  }

  function showCooldownModal(gameName, waitMin, limit, windowMinutes) {
    const enUi = isEnglishUi();
    sfx('bad');
    const backdrop = el('div', { class: 'modal-backdrop' },
      el('div', { class: 'modal-box', onclick: (e) => e.stopPropagation() },
        el('div', { style: 'font-size:3.2rem' }, '⏳'),
        el('h3', { class: 'modal-title' }, enUi ? 'Time for this game to rest!' : '這個遊戲先休息一下喔！'),
        el('div', { style: 'font-size:1.05rem;font-weight:800;color:#3a4660;line-height:1.6' },
          enUi ? `You played "${gameName}" ${limit || 5} times in the last ${windowMinutes || 60} minutes!\nCome back in about ${waitMin} minutes, or try another game!` : `「${gameName}」這 ${windowMinutes || 60} 分鐘已經玩滿 ${limit || 5} 次囉！\n大約再等 ${waitMin} 分鐘就可以再玩，先去挑戰別的遊戲吧！`),
        el('button', {
          class: 'action-btn c-blue',
          onclick: () => backdrop.remove()
        }, enUi ? '👍 Got it' : '👍 我知道了')
      )
    );
    backdrop.addEventListener('click', () => backdrop.remove());
    document.body.appendChild(backdrop);
  }

  function showRestLockScreen(player, waitMin, totalUsed, totalLimit, windowMinutes) {
    const enUi = isEnglishChrome();
    const $tips = el('div', { class: 'rest-tips' },
      el('div', { class: 'rest-tip-item' }, enUi ? '💧 Drink some water' : '💧 喝一杯水'),
      el('div', { class: 'rest-tip-item' }, enUi ? '🌳 Look at the trees' : '🌳 看看遠方綠葉'),
      el('div', { class: 'rest-tip-item' }, enUi ? '🤸 Stretch your body' : '🤸 起來伸懶腰'),
      el('div', { class: 'rest-tip-item' }, enUi ? '📖 Read a story book' : '📖 翻翻喜歡的故事書')
    );
    const $box = el('div', { class: 'rest-lock-card' },
      el('div', { class: 'rest-lock-emoji' }, '😴👀🌙'),
      el('h2', { class: 'rest-lock-title' }, enUi ? `${displayPlayerName(player, true)}, time for a break!` : `${player}，你已經玩太久囉！`),
      el('p', { class: 'rest-lock-desc' },
        enUi ? `You finished ${totalUsed} / ${totalLimit} games in ${windowMinutes || 60} minutes. Your eyes and brain need a recharge!` : `${windowMinutes || 60} 分鐘內已經完成 ${totalUsed} / ${totalLimit} 次遊戲，眼睛和小腦袋需要充充電啦！`),
      el('div', { class: 'rest-lock-timer' }, enUi ? `⏳ Paused — come back in about ${waitMin} minutes!` : `⏳ 暫停開放中・約 ${waitMin} 分鐘後再來玩！`),
      $tips,
      el('div', { class: 'rest-lock-actions' },
        el('button', { class: 'action-btn c-blue', onclick: showHome }, enUi ? '🏠 Home' : '🏠 回首頁選其他人'),
        el('button', { class: 'action-btn c-orange', onclick: () => window.Rewards && Rewards.showHub(player) }, enUi ? '🎁 My Rewards' : '🎁 查看我的獎勵')
      )
    );
    setScreen([$box], { title: enUi ? '😴 Break Time' : '😴 休息時間到囉', screen: 'level' });
  }

  /* ---------- v252 進遊戲前預載 + loading 畫面 ----------
     以前 3D 圖 chunk 是進遊戲後才 lazy 載入，開局會先閃舊圖/emoji 再換新圖。
     現在點遊戲先預載該遊戲用到的 svg3d chunk＋戰鬥共用圖＋依年齡封頂的怪獸池
     chunk，loading 畫面顯示真實進度，讀完（並解碼圖片）才開局；
     非計時遊戲開局後再遮一下，等首屏殘餘圖（英文單字圖等題目決定才知道的）
     換完才揭開。計時遊戲不遮開局後畫面，避免計時在遮罩下跑。
     全部已載入（玩過/預抓過）就直接開局、不顯示 loading。
     載入逾時/失敗不卡死：整體最多等 8 秒就照常開局，圖之後到會自動換上。 */
  const GAME_PRELOAD_PREFIXES = {
    timed: ['timed-'], cards: ['card-'], connect: ['connect-'], snake: ['snake-'],
    fruitNinja: ['fruit-'], catchMath: ['pirate-'], whackMath: ['mole-'],
    trenchBug: ['trench-'], mathRace: ['race-'], radicalRace: ['race-'],
    colorRace: ['race-'], scaleMath: ['scale-'], wordProblem: ['word-'],
    columnMath: ['column-'],
    meaning: ['meaning-'], blank: ['blank-'], frogRiver: ['croc', 'bank-'],
    context: ['context-'], search: ['search-'], typoHunt: ['typo-'],
    readingDetective: ['reading-', 'lt-'],
    enSentence: ['en-cloud'], enPhonics: ['phonics-', 'lt-'],
    enDialogue: ['dialog-', 'lt-', 'sparky', 'blaze', 'splash', 'sprout', 'puff', 'fluffy', 'shadow', 'snooze'],
    phonicsSpell: ['phonics-'], enRoleplay: ['dialog-', 'lt-'],
    harpoonFish: ['harpoon-'],
    sudoku: ['sudoku-'],
    shinchanQuiz: ['shin-'], magnetGame: ['magnet-'], measureQuiz: ['measure-'],
    bodyDoctor: ['doctor-', 'lt-']
  };
  const COMMON_PRELOAD_PREFIXES = ['coin', 'chest', 'crest', 'dragon', 'slash', 'hero-', 'gp-wheel-', 'guinea-pig', 'gacha'];
  const LOADING_TIPS_EN = [
    'Tip: Answer faster to make the guinea pig run faster!',
    'Tip: Correct answers in a row build your combo!',
    'Tip: Beat monsters to fill your Monster Dex!',
    'Tip: Finish daily quests to open the chest!'
  ];
  const LOADING_TIPS = [
    '小提示：答得越快，天竺鼠跑得越拼命！',
    '小提示：連續答對可以累積連擊，傷害更高！',
    '小提示：打贏怪獸可以收集圖鑑，集滿有獎勵！',
    '小提示：每日任務完成可以開寶箱拿金幣！'
  ];
  let launchSeq = 0;
  let prefetchTimer = null;
  const sleepMs = ms => new Promise(r => setTimeout(r, ms));

  function gamePreloadTasks(key) {
    const base = String(key || '').replace(/\d+$/, '');
    const prefixes = COMMON_PRELOAD_PREFIXES.concat(GAME_PRELOAD_PREFIXES[key] || GAME_PRELOAD_PREFIXES[base] || []);
    const keys = window.svg3dKeysForPrefixes ? window.svg3dKeysForPrefixes(prefixes) : [];
    const svgChunks = [...new Set(keys.map(k => window.SVG3D_CHUNK[k]))];
    const cap = monsterTierCap();
    const monsterChunks = new Set();
    (window.MONSTERS || []).filter(m => (Number(m.tier) || 1) <= cap).forEach(m => {
      [].concat((window.MONSTER_CHUNK || {})[m.id] || []).forEach(c => monsterChunks.add(c));
    });
    try {
      const ap = window.Rewards && Rewards.getActivePartner && Rewards.getActivePartner(currentPlayer());
      if (ap && ap.monster) [].concat((window.MONSTER_CHUNK || {})[ap.monster.id] || []).forEach(c => monsterChunks.add(c));
    } catch (_) { /* 夥伴讀不到就不預載夥伴圖，不擋遊戲 */ }
    const tasks = [];
    svgChunks.forEach(n => tasks.push({
      done: () => !!(window.svg3dChunkLoaded && window.svg3dChunkLoaded(n)),
      run: () => window.loadSvg3dChunk(n)
    }));
    [...monsterChunks].forEach(c => tasks.push({
      done: () => !!(window.monsterChunkLoaded && window.monsterChunkLoaded(c)),
      run: () => window.loadMonsterChunkNum(c)
    }));
    return { tasks, keys };
  }

  // 有限併發跑預載任務，回報完成數；單一失敗不中斷整批
  function runPreloadTasks(tasks, onProgress, concurrency) {
    const total = tasks.length;
    let done = 0, idx = 0;
    if (onProgress) onProgress(0, total);
    if (!total) return Promise.resolve();
    return new Promise(resolve => {
      const workers = Math.max(1, Math.min(concurrency || 6, total));
      let finished = 0;
      const next = () => {
        if (idx >= total) { if (++finished >= workers) resolve(); return; }
        const t = tasks[idx++];
        Promise.resolve().then(() => t.run()).catch(() => false).then(() => {
          done++;
          if (onProgress) onProgress(done, total);
          next();
        });
      };
      for (let i = 0; i < workers; i++) next();
    });
  }

  function showLoadingOverlay(gameName, onCancel) {
    const enUi = isEnglishUi();
    const tips = enUi ? LOADING_TIPS_EN : LOADING_TIPS;
    const $mascot = el('div', { class: 'loading-mascot', 'aria-hidden': 'true' });
    $mascot.innerHTML = window.svg3dImg ? window.svg3dImg('guinea-pig', 'loading-mascot-img') : '🐹';
    const $barFill = el('div', { class: 'loading-bar-fill' });
    const $pct = el('div', { class: 'loading-pct', 'aria-live': 'polite' }, enUi ? 'Loading… 0%' : '載入中… 0%');
    const $tip = el('div', { class: 'loading-tip' }, tips[rand(0, tips.length - 1)]);
    const $cancel = el('button', {
      type: 'button', class: 'pill-btn loading-cancel',
      onclick: () => { if (onCancel) onCancel(); }
    }, enUi ? '⬅️ Not now' : '⬅️ 先不要玩');
    const $box = el('div', { class: 'loading-box' },
      el('div', { class: 'loading-logo' }, enUi ? '🧱 Block Adventure Island' : '🧱 方塊冒險島'),
      $mascot,
      el('div', { class: 'loading-game-name' }, gameName || ''),
      el('div', { class: 'loading-bar', role: 'progressbar', 'aria-label': enUi ? 'Loading progress' : '遊戲載入進度' }, $barFill),
      $pct,
      $tip,
      $cancel
    );
    const $overlay = el('div', { class: 'loading-overlay', role: 'dialog', 'aria-label': enUi ? 'Loading game' : '遊戲載入中' }, $box);
    document.body.appendChild($overlay);
    let tipIdx = tips.indexOf($tip.textContent);
    const tipTimer = setInterval(() => {
      tipIdx = (tipIdx + 1) % tips.length;
      $tip.textContent = tips[tipIdx];
    }, 2600);
    let closed = false;
    return {
      setProgress(done, total) {
        const pct = total ? Math.round(done / total * 100) : 100;
        $barFill.style.width = pct + '%';
        $pct.textContent = enUi ? `Loading… ${pct}%` : `載入中… ${pct}%`;
      },
      setReady() {
        $barFill.style.width = '100%';
        $pct.textContent = enUi ? 'Ready!' : '準備好了！';
        $cancel.hidden = true;
      },
      close() {
        if (closed) return;
        closed = true;
        clearInterval(tipTimer);
        $overlay.classList.add('loading-hide');
        setTimeout(() => $overlay.remove(), 260);
      }
    };
  }

  // 開局後首屏還有幾張圖沒換完（英文單字圖等題目決定才知道的圖）
  function pendingFirstScreenImages() {
    let pending = 0;
    $app.querySelectorAll('img[data-svg3d], img[data-enpic], img[src*="#monster:"]').forEach(() => { pending++; });
    $app.querySelectorAll('img[src*=".svg"]').forEach(img => {
      const m = (img.getAttribute('src') || '').match(/\/([a-z0-9-]+)\.svg/);
      if (m && window.EN_PIC_CHUNK && window.EN_PIC_CHUNK[m[1]] &&
          !(window.EN_PIC_DATA && window.EN_PIC_DATA[m[1]])) {
        pending++;
        if (window.loadEnPicSlug) window.loadEnPicSlug(m[1]);
      }
    });
    return pending;
  }

  async function waitFirstScreenImages(maxMs) {
    const t0 = Date.now();
    while (Date.now() - t0 < maxMs) {
      if (pendingFirstScreenImages() === 0) return;
      await sleepMs(80);
    }
  }

  // 選單停在某款遊戲時先偷偷預抓（低併發），點下去通常就不用等
  function prefetchGame(key) {
    if (prefetchTimer) clearTimeout(prefetchTimer);
    prefetchTimer = setTimeout(() => {
      try {
        const { tasks } = gamePreloadTasks(key);
        runPreloadTasks(tasks.filter(t => !t.done()), null, 3);
      } catch (_) { /* 預抓失敗不影響遊玩 */ }
    }, 700);
  }

  function launchGame(key, name) {
    // 先記下要開的遊戲：冷卻／休息／loading 畫面也要知道用哪種語言（v271 英文遊戲全英文）
    state.currentGameKey = key;
    state.currentGameName = name;
    state.currentIsland = findIslandForKey(key);
    if (!state.testMode) {
      if (window.Rewards && Rewards.getTotalPlayStatus) {
        const ts = Rewards.getTotalPlayStatus(currentPlayer());
        if (ts.locked) {
          showRestLockScreen(currentPlayer(), ts.waitMin, ts.totalUsed, ts.totalLimit, ts.windowMinutes);
          return;
        }
      }
      if (window.Rewards && Rewards.getPlayStatus) {
        const st = Rewards.getPlayStatus(currentPlayer(), key);
        if (st.remaining <= 0) {
          showCooldownModal(name, st.waitMin, st.limit, st.windowMinutes);
          return;
        }
      }
    }
    const seq = ++launchSeq;
    const startNow = () => {
      if (seq !== launchSeq) return false;
      state.currentGameKey = key;
      state.currentGameName = name;
      state.currentIsland = findIslandForKey(key);
      App.games[key].start();
      return true;
    };
    let plan;
    try { plan = gamePreloadTasks(key); } catch (_) { plan = { tasks: [], keys: [] }; }
    const pending = plan.tasks.filter(t => !t.done());
    if (!pending.length) { startNow(); return; } // 全載入過，直接開局
    let started = false;
    const overlay = showLoadingOverlay(name, () => {
      if (!started) launchSeq++; // 還沒開局就取消：作廢這次啟動
      overlay.close();
    });
    const t0 = Date.now();
    (async () => {
      await Promise.race([
        runPreloadTasks(pending, (d, t) => overlay.setProgress(d, t), 6),
        sleepMs(8000) // 網路太慢不無限等，先開局，圖到自動換上
      ]);
      if (seq !== launchSeq) return;
      if (window.decodeSvg3dKeys) {
        await Promise.race([window.decodeSvg3dKeys(plan.keys), sleepMs(1500)]);
      }
      const remain = 450 - (Date.now() - t0); // loading 至少秀一下，不閃爍
      if (remain > 0) await sleepMs(remain);
      if (seq !== launchSeq) return;
      if (TIMED_GAMES.has(key)) {
        overlay.close();
        started = true;
        startNow();
        return;
      }
      overlay.setReady();
      started = true;
      try {
        if (!startNow()) { overlay.close(); return; }
      } catch (e) {
        overlay.close();
        throw e;
      }
      await waitFirstScreenImages(2500);
      if (seq === launchSeq) overlay.close();
    })();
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
      id: 'en', emoji: '☁️', name: 'English Sky City',
      desc: 'Pictures, spelling, phonics and real-life conversations. Listen, speak and play in English!',
      cls: 'isl-en', accent: '#5a9ec9',
      keys: ['enPicture', 'enPicture7', 'enPicture8', 'enSpell', 'enSpell7', 'enSpell8', 'enSentence', 'enSentence7', 'enSentence8', 'enPhonics', 'enPhonics7', 'enPhonics8', 'enDialogue', 'enDialogue7', 'enDialogue8', 'phonicsSpell', 'enRoleplay', 'colorRace', 'harpoonFish']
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
      type: 'button', class: 'carousel-dot', 'aria-label': opts.en ? `Choose ${item.name}` : `選${item.name}`,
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

    // $counter 為 null 時不可直接 append（會被轉成文字 "null" 印在左上角）
    $wrap.append(...slides, $prev, $next,
      el('div', { class: 'carousel-dots' }, dots), ...($counter ? [$counter] : []), $live);
    render();
    return { $wrap, go, getIndex: () => cur, slides };
  }

  /* v238 島嶼保底全換 3D 島圖（ISLAND_IMAGE_DATA），舊 SVG 島圖已移除 */
  /* v238 遊戲選單保底全換 3D：專屬 3D 圖優先，無圖退回該島 3D 島圖，舊 SVG 圖案已移除 */
  function gameArt(key, islandId, game) {
    const baseKey = String(key || '').replace(/\d+$/, '');
    const iconData = window.GAME_ICON_DATA || {};
    const b64 = iconData[key] || iconData[baseKey] || (window.ISLAND_IMAGE_DATA || {})[islandId] || '';
    return `<img class="game-slide-art game-icon-3d" src="data:image/webp;base64,${b64}" alt="" aria-hidden="true" draggable="false">`;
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
    const enMenu = isl.id === 'en';
    const memKey = `${level}:${isl.id}`;
    const items = games.map(g => Object.assign({}, g, {
      aria: enMenu ? `${g.name}. ${g.sub}${iSt.wonKeys.includes(g.key) ? '. Cleared today' : ''}` : `${g.name}，${g.sub}${iSt.wonKeys.includes(g.key) ? '，今日已通關' : ''}`,
      data: { key: g.key }
    }));
    const carousel = buildCarousel({
      wrapClass: 'game-carousel-wrap',
      slideClass: 'game-slide',
      ariaLabel: enMenu ? `${isl.name} games. Swipe or tap a side game to switch, tap the middle game to play` : `${isl.name}遊戲選單，左右滑動或點兩邊的遊戲切換，點中間的遊戲開始玩`,
      items,
      initialIndex: gameCarouselIndex[memKey] || 0,
      spacing: 76,
      sideScale: 0.46,
      showCounter: true,
      en: enMenu,
      prevLabel: enMenu ? 'Previous game' : '上一個遊戲',
      nextLabel: enMenu ? 'Next game' : '下一個遊戲',
      render: g => `
        <div class="menu-slide-stage no-spotlight" aria-hidden="true">
          <div class="game-slide-artwrap">${gameArt(g.key, isl.id, g)}</div>
          ${iSt.wonKeys.includes(g.key) ? `<span class="done-today-pill">✅ ${enMenu ? 'Cleared today' : '今日通關'}</span>` : ''}
        </div>
        <div class="game-slide-label" aria-hidden="true">
          <div class="game-slide-name" style="--menu-accent:${isl.accent}">${g.emoji} ${g.name}</div>
          <div class="game-slide-sub">${g.sub}</div>
          <div><span class="play-badge game-play-badge"></span></div>
          <div class="game-slide-enter">👆 ${enMenu ? 'Tap to play!' : '點我開始玩！'}</div>
        </div>`,
      onCenter: g => launchGame(g.key, g.name),
      onChange: (idx, g) => {
        gameCarouselIndex[memKey] = idx;
        if (level === 'k') speakGameName(g); // Ollie 看不懂遊戲名，切換就唸
        prefetchGame(g.key); // v252 停在這款就先預抓 3D 圖，點下去不用等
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
          $badge.textContent = enMenu ? '🧪 Test mode' : '🧪 測試不限次';
          return;
        }
        if (!window.Rewards || !Rewards.getPlayStatus) return;
        const ps = Rewards.getPlayStatus(player, g.key);
        if (ps.remaining > 0) {
          $slide.classList.remove('locked');
          $badge.className = 'play-badge game-play-badge';
          $badge.textContent = enMenu ? `⚡ ${ps.remaining} / ${ps.limit} plays left` : `⚡ 剩 ${ps.remaining} / ${ps.limit} 次`;
        } else {
          $slide.classList.add('locked');
          $badge.className = 'play-badge game-play-badge full';
          $badge.textContent = enMenu ? `⏳ Back in about ${ps.waitMin} min` : `⏳ 約 ${ps.waitMin} 分後開放`;
        }
      };
      refresh();
      cardUpdaters.push(refresh);
    });
    // Ollie 進選單先唸目前選中的遊戲（瀏覽器擋自動播放就靜默，之後切換會唸）
    if (level === 'k' && games.length) {
      setTimeout(() => speakGameName(games[carousel.getIndex()]), 350);
    }
    if (games.length) prefetchGame(games[carousel.getIndex()].key); // v252 預抓目前選中遊戲的 3D 圖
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
        const flag = iSt.rescued ? '<span class="island-rescued-flag" aria-hidden="true">🏆</span>' : '';
        const sub = iSt.rescued
          ? `🎮 ${games} 種遊戲・🏆 今日已拯救`
          : `🎮 ${games} 種遊戲・今日拯救 ${iSt.count}/${iSt.target}`;
        return `
        <div class="menu-slide-stage no-spotlight" aria-hidden="true">
          <img class="island-slide-art island-3d-img" alt="" draggable="false" src="data:image/webp;base64,${(window.ISLAND_IMAGE_DATA||{})[isl.id]||''}">${flag}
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
          ? { key: 'enPicture', cls: 'c-blue', emoji: '🖼️', name: 'Look & Choose', sub: '577 Easy Illustrated Words' }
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
        { key: 'phonicsSpell', cls: 'c-blue', emoji: '🔤', name: 'Phonics Spell', sub: level === 'k' ? 'Listen and find the first letter!' : (level === 'g12' ? 'Tap the letters in order to spell CVC words!' : 'Spell words with sh, ch, ee and ea!') },
        { key: 'enRoleplay', cls: 'c-pink', emoji: '🗣️', name: 'Roleplay Chat', sub: level === 'k' ? 'Listen and choose what to say!' : (level === 'g12' ? 'Order food, go shopping and ask for directions!' : 'Finish a 4–6 turn conversation!') },
        { key: 'harpoonFish', cls: 'c-blue', emoji: '🏹', name: 'Harpoon Fish', sub: level === 'k' ? 'Look, listen and spear the right fish!' : (level === 'g12' ? 'Aim and spear the fish with the right word!' : 'Fast fish challenge — spear the right word!') },
        (isTest || level === 'k')
          ? { key: 'colorRace', cls: 'c-orange', emoji: '🏎️', name: 'Color Race', sub: '11 Basic + 33 Tricky Colors Turbo Race!' }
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
        showRestLockScreen(L.player, ts.waitMin, ts.totalUsed, ts.totalLimit, ts.windowMinutes);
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
        refreshHeroOutfits(); // v291 同步後造型與選單/戰鬥一致
        cardUpdaters.forEach(fn => fn());
      });
    }

    const $testBar = isTest ? el('div', { class: 'test-diff-bar' },
      el('div', { class: 'test-diff-title' }, islandId === 'en' ? '🧪 54088 Test mode: switch level (nothing is saved)' : '🧪 54088 測試模式：切換難度（抽獎可轉，不寫入任何紀錄）'),
      el('div', { class: 'test-diff-pills' },
        el('button', { class: 'pill-btn' + (level === 'k' ? ' on' : ''), onclick: () => showLevel('k', islandId) }, islandId === 'en' ? '🧒 Ollie' : '🧒 Ollie（大班）'),
        el('button', { class: 'pill-btn' + (level === 'g12' ? ' on' : ''), onclick: () => showLevel('g12', islandId) }, islandId === 'en' ? '👧 Shanshan' : '👧 珊珊（低年級）'),
        el('button', { class: 'pill-btn' + (level === 'g3' ? ' on' : ''), onclick: () => showLevel('g3', islandId) }, islandId === 'en' ? '🧑 Vic' : '🧑 Vic（三年級）')
      )
    ) : null;

    // ─── 子頁面：單一主題島嶼內的遊戲選單輪播（v192） ───
    if (islandId) {
      const isl = ISLANDS.find(x => x.id === islandId) || ISLANDS[0];
      const iSt = worldStatus ? worldStatus.islands[isl.id] : { wonKeys: [], count: 0, target: 3, rescued: false };
      const games = byIsland[isl.id] || [];
      const pct = iSt.target > 0 ? Math.min(100, Math.round((iSt.count / iSt.target) * 100)) : 0;

      const enIsl = isl.id === 'en';
      const $islHead = el('div', { class: `island-banner ${isl.cls}` },
        el('div', { class: 'island-banner-left' },
          el('button', { class: 'action-btn c-blue island-back-btn', onclick: () => showLevel(level, null) }, enIsl ? '⬅️ Back to islands' : '⬅️ 返回選島'),
          el('div', { class: 'island-banner-titles' },
            el('div', { class: 'island-banner-name' }, `${isl.emoji} ${isl.name}`),
            el('div', { class: 'island-banner-sub' },
              enIsl
                ? (iSt.rescued ? '🏆 Island rescued today! Keep playing quests and catching monsters!' : `Clear ${iSt.count} / ${iSt.target} different games today to rescue this island!`)
                : (iSt.rescued
                  ? '🏆 今日已成功拯救此島！（本島今日不再提供轉盤，可繼續解任務／刷圖鑑）'
                  : `今日通關 ${iSt.count} / ${iSt.target} 款不同遊戲即可拯救此島！`))
          )
        ),
        el('div', { class: 'island-progress-wrap' },
          el('div', { class: 'island-progress-bar' },
            el('div', { class: 'island-progress-fill', style: `width:${pct}%` })
          ),
          el('span', { class: 'island-progress-txt' }, enIsl ? (iSt.rescued ? '✅ Rescued today' : `Rescue ${iSt.count}/${iSt.target}`) : (iSt.rescued ? '✅ 今日已拯救' : `今日拯救 ${iSt.count}/${iSt.target}`))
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
  const CHEST_SVG = window.svg3dImg('chest','chest-3d');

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

  const THANK_LETTERS_EN = [
    (m) => ({ from: '👑 King of Block Kingdom', body: `Dear hero, thank you for defeating ${m} and saving the Block World! The block villagers can finally enjoy their square pizza in peace. We will build you a golden statue 100 blocks tall!` }),
    (m) => ({ from: '🏙️ Mayor of Block City', body: `Thank you for saving the Block World! Since you chased ${m} away, our block houses are safe again. Please accept this Honorary Block Citizen certificate!` }),
    (m) => ({ from: '🐱 Block Cat Village Chief', body: `Meow! Thank you, superhero, for beating ${m}! Our little block cats had a party and saved you a giant square cheesecake!` }),
    (m) => ({ from: '⚔️ Captain of the Block Knights', body: `To our bravest knight: thank you for defeating ${m} and protecting the Block World. Your courage is famous across the whole kingdom!` }),
    (m) => ({ from: '🟢 Slime Peace Society', body: `Boing boing! Thank you for defeating ${m} and saving the Block World. Even our shy green slimes jumped three floors high with joy!` })
  ];

  function buildChest(tier, monsterName, perfect = false, opts = {}) {
    const enUi = isEnglishUi();
    const playerName = displayPlayerName(currentPlayer(), enUi);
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
          el('div', { class: 'wc-main' }, enUi ? '🃏' : s.ch),
          el('div', { class: 'wc-sub' }, enUi ? (isFever ? '🌟 Prize Card' : '🃏 Prize Card') : (isFever ? '🌟 必中字卡' : '🃏 大獎字卡'))
        );
      }
      if (s.type === 'coin') {
        return el('div', { class: 'wheel-cell t-coin' },
          el('div', { class: 'wc-main' }, coinIcon(true), String(s.amount)),
          el('div', { class: 'wc-sub' }, enUi ? 'Coins' : 'ROBLOX 金幣')
        );
      }
      return el('div', { class: 'wheel-cell t-cert' },
        el('div', { class: 'wc-main' }, '📜'),
        el('div', { class: 'wc-sub' }, enUi ? 'Certificate' : '感謝獎狀')
      );
    });

    const $results = el('div', { class: 'wheel-results' });
    const $spinBtn = el('button', { class: 'wheel-spin-btn' });

    function updateLabels() {
      if (spinsLeft > 0) {
        $spinsBadge.textContent = enUi
          ? (perfect ? `✨ Perfect bonus! ${spinsLeft} / ${totalSpins} spins left` : `🎰 ${spinsLeft} spin${spinsLeft > 1 ? 's' : ''} left`)
          : (perfect ? `✨ 滿血獎勵！剩 ${spinsLeft} / ${totalSpins} 次` : `🎰 可抽 ${spinsLeft} 次`);
        $spinBtn.disabled = spinning;
        $spinBtn.textContent = enUi
          ? (spinning ? '🎰 Spinning...' : (spinsLeft < totalSpins ? `🎰 Spin again! (${spinsLeft} left)` : '🎰 Spin the wheel!'))
          : (spinning ? '🎰 轉動中...' : (spinsLeft < totalSpins ? `🎰 再轉一次！（剩 ${spinsLeft} 次）` : '🎰 開始抽獎！'));
      } else {
        $spinsBadge.textContent = enUi ? `✅ All ${totalSpins} spins used` : `✅ 已抽完 ${totalSpins} 次`;
        $spinBtn.disabled = false;
        $spinBtn.textContent = enUi ? `🎁 ${playerName}'s Rewards` : `🎁 前往 ${player} 的獎勵中心`;
      }
    }

    function appendRewardCard(drop, roundNum) {
      const prefix = totalSpins > 1 ? (enUi ? `Spin ${roundNum}: ` : `第 ${roundNum} 抽：`) : '';
      if (drop.type === 'card') {
        const prizeList = (drop.prizes || []).map(p => `${p.emoji}${p.name}`).join(' ／ ');
        sfx('ko');
        confetti(120);
        $results.appendChild(el('div', { class: 'reward-card jackpot' },
          el('div', { class: 'reward-badge' }, enUi ? `🃏 ${prefix}You won a Prize Card!` : `🃏 ${prefix}獲得大獎字卡！`),
          el('div', { class: 'chest-reveal-tile' }, enUi ? '🃏' : drop.ch),
          el('div', { style: 'font-size:1.1rem;font-weight:900;color:#f4f7ff;margin:4px 0' },
            enUi ? `Prize Card +1 (Total: ${drop.count})` : `「${drop.ch}」字卡 +1（目前共有 ${drop.count} 張）`),
          el('div', { style: 'font-size:0.9rem;font-weight:800;color:#f6d488' },
            enUi ? 'Collect cards to trade for prizes!' : `可用於融合：${prizeList}`)
        ));
      } else if (drop.type === 'coin') {
        sfx('win');
        const sb = drop.suitBonus && drop.suitBonus.triggered ? drop.suitBonus : null;
        confetti(sb ? 230 : 65);
        if (sb) {
          sfx('jackpot');
          setTimeout(() => confetti(170), 550);
          setTimeout(() => confetti(130), 1200);
        }
        const rarityEn = { common: 'Common', rare: 'Rare', legend: 'Legend' };
        const rarityZh = { common: '普通', rare: '稀有', legend: '傳說' };
        $results.appendChild(el('div', { class: 'reward-card coin-card' + (sb ? ' suit-bonus' : '') },
          el('div', { class: 'reward-badge', style: 'background:#0074bd' }, coinIcon(), enUi ? ` ${prefix}You won coins!` : ` ${prefix}獲得金幣！`),
          sb ? el('div', { class: 'suit-bonus-banner jackpot' },
            enUi
              ? `🌟 ${rarityEn[sb.rarity] || ''} outfit ${sb.stars || 1}★ bonus ×${sb.multiplier}! 🌟`
              : `🌟 ${rarityZh[sb.rarity] || ''}套裝「${sb.suitName}」${window.Outfit ? Outfit.starText(sb.stars || 1) : ''} 金幣 ×${sb.multiplier}！🌟`) : null,
          el('div', { class: 'reward-prize' }, coinIcon(true),
            sb
              ? (enUi ? ` +${drop.baseAmount} ×${sb.multiplier} = +${drop.amount} coins` : ` +${drop.baseAmount} ×${sb.multiplier} = +${drop.amount} 金幣`)
              : (enUi ? ` +${drop.amount} coins` : ` +${drop.amount} 金幣`)),
          el('div', { style: 'font-weight:800;color:#ffe9a8' },
            enUi ? `${playerName} now has ${drop.totalCoins} coins` : `${player} 目前共有 ${drop.totalCoins} 金幣`)
        ));
      } else {
        const tpl = enUi ? THANK_LETTERS_EN[rand(0, THANK_LETTERS_EN.length - 1)](monsterName || 'the monster') : THANK_LETTERS[rand(0, THANK_LETTERS.length - 1)](monsterName || '大怪獸');
        sfx('good');
        $results.appendChild(el('div', { class: 'reward-card letter' },
          el('div', { class: 'letter-head' },
            el('span', null, enUi ? `📜 ${prefix}Thank-You Certificate (+1)` : `📜 ${prefix}ROBLOX 感謝函（獎狀 +1）`),
            el('span', { style: 'font-size:0.82rem;color:#92400e' }, enUi ? `Total: ${drop.totalCerts}` : `共 ${drop.totalCerts} 張`)
          ),
          el('div', { class: 'letter-body' }, tpl.body),
          el('div', { class: 'letter-sign' }, enUi ? `— ${tpl.from}` : `—— ${tpl.from} 敬上`)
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
            else if (slot.type === 'coin') {
              const bonus = (opts.victory && window.Rewards && Rewards.rollSuitCoinBonus)
                ? Rewards.rollSuitCoinBonus(player, slot.amount, { test: true })
                : null;
              drop = {
                type: 'coin',
                amount: bonus ? bonus.amount : slot.amount,
                baseAmount: slot.amount,
                totalCoins: bonus ? bonus.amount : slot.amount,
                suitBonus: bonus && bonus.triggered ? bonus : null
              };
            }
            else drop = { type: 'cert', totalCerts: 1 };
          } else {
            drop = window.Rewards
              ? Rewards.grantReward(player, slot, monsterName, { victory: !!opts.victory })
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
        isFever ? el('div', { class: 'fever-banner' }, enUi ? '🌟⚡ SUPER BONUS! Every square is a Prize Card! ⚡🌟' : '🌟⚡ 超級大爆發 BONUS！全 9 格都是大獎字卡！⚡🌟') : null,
        el('div', { class: 'wheel-head' },
          el('span', null, (enUi ? (isFever ? '🔥 Golden Prize Wheel' : '🎡 Lucky Wheel') : (isFever ? '🔥 黃金全字卡轉盤' : '🎡 幸運九宮格轉盤')) + (totalBonusPct > 0 ? ` (🍀 +${totalBonusPct}%)` : '')),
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
    const enUi = isEnglishUi();
    const tiers = window.MONSTER_TIERS || {};
    const t = tiers[m.tier] || { hp: 10, atk: 1, stars: '⭐', zh: '初級', color: '#00b06f' };
    const imgSrc = window.getMonsterImgSrc ? window.getMonsterImgSrc(m) : 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==#monster:'+m.id;
    const numStr = `#${String(m.no || 0).padStart(3, '0')}`;
    const ds = res.status;
    const pct = ds.total > 0 ? Math.round((ds.unlockedCount / ds.total) * 100) : 0;

    const backdrop = el('div', { class: 'modal-backdrop dex-unlock-backdrop' },
      el('div', { class: 'modal-box dex-unlock-modal', onclick: (e) => e.stopPropagation() },
        el('div', { class: 'dex-unlock-ribbon' },
          enUi ? (res.milestoneReached ? '🎊 New monster + a free spin!' : '✨ New Monster Unlocked! ✨') : (res.milestoneReached ? '🎊 新圖鑑解鎖＋獲得免費抽獎！' : '✨ 新怪獸圖鑑解鎖！ ✨')
        ),
        el('div', { class: 'dex-modal-head' },
          el('span', { class: 'dex-no-badge' }, numStr),
          el('span', { class: 'tier-badge', style: `background:${t.color}` }, enUi ? `LV.${m.tier}` : `LV.${m.tier} ${t.zh}`)
        ),
        el('div', { class: 'dex-unlock-stage' },
          el('div', { class: 'dex-unlock-glow', style: `background:radial-gradient(circle, ${t.color}66 0%, transparent 70%)` }),
          el('img', { class: 'dex-unlock-img', src: imgSrc, alt: enUi ? m.en : m.zh })
        ),
        el('h3', { class: 'dex-modal-title' }, enUi ? m.en : m.zh),
        enUi ? null : el('div', { class: 'dex-modal-en' }, m.en),
        el('div', { class: 'dex-modal-stars' }, t.stars),
        el('div', { class: 'dex-modal-desc' },
          el('div', { class: 'dex-desc-text' }, enUi ? `A LV.${m.tier} monster from Block Adventure Island!` : (m.desc || '神秘的方塊冒險島怪獸！')),
          window.speechSynthesis ? el('button', {
            class: 'review-speak', 'aria-label': enUi ? 'Listen' : '朗讀說明',
            onclick: () => enUi ? speakEn(m.en) : speak(`${m.zh}。${m.desc || ''}`)
          }, '🔊') : null
        ),
        el('div', { class: 'dex-unlock-prog' },
          el('div', { style: 'font-size:0.86rem;font-weight:900;color:#f4f7ff;margin-bottom:4px' },
            enUi
              ? (res.milestoneReached ? `🎁 ${ds.unlockedCount} monsters! Claim a free spin in the Dex!` : `📖 Dex: ${ds.unlockedCount} / ${ds.total} (${ds.toNext} more for a free spin!)`)
              : (res.milestoneReached
                ? `🎁 已達 ${ds.unlockedCount} 隻！可至圖鑑領取免費轉盤！`
                : `📖 圖鑑進度：${ds.unlockedCount} / ${ds.total} 隻（再 ${ds.toNext} 隻送免費抽獎！）`)),
          el('div', { class: 'dex-progress-bar', style: 'margin:0' },
            el('div', { class: 'dex-progress-fill', style: `width:${pct}%` })
          )
        ),
        el('button', {
          class: 'action-btn c-green',
          style: 'margin-top:14px;width:100%',
          onclick: () => backdrop.remove()
        }, enUi ? '🎉 Awesome! Add to Dex' : '🎉 太棒了！收進圖鑑')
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
    const enUi = isEnglishUi();
    const wrongCount = history.filter(h => h.wrong).length;
    const list = el('div', { class: 'review-list' },
      history.map((h, i) =>
        el('div', { class: 'review-item ' + (h.wrong ? 'is-wrong' : 'is-ok') },
          el('div', { class: 'review-head' },
            el('span', { class: 'review-badge ' + (h.wrong ? 'bad' : 'ok') }, enUi ? (h.wrong ? '❌ Missed' : '✅ Correct') : (h.wrong ? '❌ 曾答錯' : '✅ 答對')),
            el('span', { class: 'review-word' }, `${i + 1}. ${h.q}`)
          ),
          el('div', { class: 'review-ans' }, enUi ? `Answer: ${h.ans}` : `解答：${h.ans}`),
          h.tip ? el('div', { class: 'review-meaning' }, `💡 ${h.tip}`) : null
        )
      )
    );
    const modal = el('div', { class: 'modal-backdrop' },
      el('div', { class: 'modal-box', onclick: (e) => e.stopPropagation() },
        el('h3', { class: 'modal-title' }, enUi ? `${title} (${history.length} questions, ${wrongCount} missed)` : `${title}（共 ${history.length} 題・錯 ${wrongCount} 題）`),
        list,
        el('button', { class: 'action-btn c-green', onclick: () => { modal.hidden = true; } }, enUi ? '👍 Done' : '👍 我看完了')
      )
    );
    modal.hidden = true;
    modal.addEventListener('click', () => { modal.hidden = true; });
    const extra = el('div', { style: 'margin-bottom:16px' },
      el('button', {
        class: 'pill-btn on',
        onclick: () => { modal.hidden = false; }
      }, enUi ? (wrongCount > 0 ? `📋 Review all questions (${wrongCount} missed)` : `📋 Review all questions (${history.length})`) : (wrongCount > 0 ? `📋 查看所有題目與解答（錯 ${wrongCount} 題）` : `📋 查看所有題目與解答（共 ${history.length} 題）`))
    );
    return { extra, modal };
  }

  // 結果畫面
  function showResult({ emoji, title, score, retry, extra, modal, won = false, tier = 1, monsterName = '', perfect = false, retryLabel = '🔁 再玩一次', menuLabel = '🎮 選別的遊戲' }) {
    const enUi = isEnglishUi();
    if (enUi && /[\u4e00-\u9fff\u3100-\u312f]/.test(retryLabel)) retryLabel = '🔁 Play Again';
    if (enUi && /[\u4e00-\u9fff\u3100-\u312f]/.test(menuLabel)) menuLabel = '🎮 More Games';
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
            enUi ? `🎊 Dex progress ${res.status.unlockedCount} / ${res.status.total}! You earned a free spin in the Monster Dex!` : `🎊 圖鑑解鎖達 ${res.status.unlockedCount} / ${res.status.total} 隻！獲得 1 次免費轉盤抽獎！（可至怪獸圖鑑領取）`);
        } else if (res.isNew) {
          dexNotice = el('div', { class: 'feedback good', style: 'margin:10px auto;max-width:460px' },
            enUi ? `📖 New monster unlocked! #${String(m.no).padStart(3, '0')} ${m.en} (${res.status.unlockedCount} / ${res.status.total})` : `📖 新圖鑑解鎖！#${String(m.no).padStart(3, '0')} ${m.zh}（目前 ${res.status.unlockedCount} / ${res.status.total}）`);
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
        islandNotice = el('div', { class: 'feedback good', style: 'margin:10px auto;max-width:460px;background:linear-gradient(180deg,rgba(112,78,18,.95),rgba(66,44,10,.97));border-color:#f6d488;color:#fff3d6' },
          enUi ? `🏆 You rescued ${islName}! (${dp.rescuedCount} / 5 islands today${dp.rescuedCount === 3 ? ' — bonus free spin unlocked!' : ''})` : `🏆 恭喜成功拯救「${islName}」！（今日已拯救 ${dp.rescuedCount} / 5 座島嶼${dp.rescuedCount === 3 ? '，已解鎖額外免費轉盤！' : ''}）`);
      } else if (won && dp.alreadyRescued) {
        islandNotice = el('div', { class: 'feedback', style: 'margin:10px auto;max-width:460px;background:linear-gradient(180deg,rgba(14,80,120,.95),rgba(8,48,80,.97));border-color:#7dd3fc;color:#e0f2fe' },
          enUi ? `✅ ${islName} is already rescued today. Go rescue another island!` : `✅ 今日已拯救「${islName}」，本島今日不再提供轉盤囉！快回選島去拯救其他島嶼吧！`);
      } else if (won) {
        islandNotice = el('div', { class: 'feedback good', style: 'margin:10px auto;max-width:460px' },
          enUi ? `🗺️ ${islName} rescue progress: ${dp.islandCount} / ${dp.islandTarget} games today` : `🗺️ 「${islName}」拯救進度：今日 ${dp.islandCount} / ${dp.islandTarget} 款遊戲`);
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
      partnerCoinNotice = el('div', { class: 'feedback good', style: 'margin:10px auto;max-width:460px;background:linear-gradient(180deg,rgba(112,78,18,.95),rgba(66,44,10,.97));border-color:#f6d488;color:#fff3d6' },
        enUi
          ? `💰 ${pBonus ? `Partner ${activePartner.monster.en} +${pBonus}` : ''}${pBonus && magnetBonus ? ' + ' : ''}${magnetBonus ? `🧲 Coin Magnet +${magnetBonus}` : ''} = +${totalBonusCoins} bonus coins!${state.testMode ? ' (test)' : ''}`
          : `💰 ${pBonus ? `夥伴「${activePartner.monster.zh}」+${pBonus}` : ''}${pBonus && magnetBonus ? ' ＋ ' : ''}${magnetBonus ? `🧲 吸金磁鐵 +${magnetBonus}` : ''}＝額外獲得 +${totalBonusCoins} 金幣！${state.testMode ? '（測試模擬）' : ''}`);
    }
    const usedTicketHost = el('div', { class: 'wheel-area' });
    const ticketCount = (window.Rewards && Rewards.getItems) ? (Number(Rewards.getItems(currentPlayer()).ticket) || 0) : 0;
    const $rescuedBlock = (won && islandAlreadyRescued)
      ? el('div', { class: 'island-rescued-block' },
          el('div', { style: 'font-size:2.2rem;margin-bottom:6px' }, '🏝️✅'),
          el('div', { style: 'font-weight:900;font-size:1.1rem;margin-bottom:6px' }, enUi ? 'This island is rescued today!' : '此島今日已拯救完成！'),
          el('div', { style: 'font-size:0.9rem;color:#b9c6e8;margin-bottom:12px' }, enUi ? 'The wheel is closed here. Go rescue another island!' : '轉盤已關閉，快去挑戰其他尚未拯救的主題島嶼吧！'),
          ticketCount > 0 ? el('button', {
            class: 'action-btn c-orange',
            style: 'margin-bottom:8px;width:100%',
            onclick: () => {
              const r = Rewards.useItem(currentPlayer(), 'ticket');
              if (!r.ok) return;
              sfx('fever');
              confetti(60);
              usedTicketHost.innerHTML = '';
              usedTicketHost.appendChild(buildChest(tier, monsterName, perfect, { victory: true }));
            }
          }, enUi ? `🎟️ Use a Rematch Ticket to unlock the wheel (${ticketCount} left)` : `🎟️ 使用「島嶼再戰券」解鎖轉盤（剩 ${ticketCount} 張）`) : null,
          el('button', { class: 'action-btn c-blue', onclick: () => showLevel(state.level, null) }, enUi ? '🎠 Back to Islands' : '🎠 回到選島')
        )
      : null;
    if ($rescuedBlock) usedTicketHost.appendChild($rescuedBlock);
    if (state.testMode) {
      dexNotice = el('div', { class: 'feedback', style: 'margin:10px auto;max-width:460px;background:linear-gradient(180deg,rgba(28,96,66,.95),rgba(16,64,44,.97));border-color:#a8e6c3;color:#eafff3' },
        enUi ? '🧪 54088 Test mode: try the wheel freely — nothing is saved.' : '🧪 54088 測試模式：抽獎轉盤可正常體驗，本次遊玩與抽獎結果不會寫入任何紀錄。');
    }
    const safeRetry = () => {
      if (!state.testMode && window.Rewards && Rewards.getTotalPlayStatus) {
        const ts = Rewards.getTotalPlayStatus(currentPlayer());
        if (ts.locked) {
          showRestLockScreen(currentPlayer(), ts.waitMin, ts.totalUsed, ts.totalLimit, ts.windowMinutes);
          return;
        }
      }
      if (!state.testMode && window.Rewards && Rewards.getPlayStatus && gKey) {
        const ps = Rewards.getPlayStatus(currentPlayer(), gKey);
        if (ps.remaining <= 0) {
          showCooldownModal(gName || gKey, ps.waitMin, ps.limit, ps.windowMinutes);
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
        (won && !islandAlreadyRescued) ? buildChest(tier, monsterName, perfect, { victory: true }) : (won && islandAlreadyRescued ? usedTicketHost : null),
        extra,
        el('div', { class: 'btn-row' },
          el('button', { class: 'action-btn c-orange', onclick: safeRetry }, retryLabel),
          el('button', { class: 'action-btn c-blue', onclick: () => showLevel(state.level, gIsland || null) }, menuLabel)
        )
      ),
      modal
    ], { title: `${LEVELS[state.level].emoji} ${displayPlayerName(LEVELS[state.level].name, enUi)}` });
    if (newDexReveal) {
      showNewDexModal(newDexReveal.m, newDexReveal.res);
    }
  }

  // 依分數給一句鼓勵
  function cheer(ratio) {
    if (isEnglishUi()) {
      if (ratio >= 0.9) return { emoji: '🏆', title: 'Amazing!' };
      if (ratio >= 0.7) return { emoji: '🌟', title: 'Great job!' };
      if (ratio >= 0.4) return { emoji: '👍', title: 'Good try — keep going!' };
      return { emoji: '💪', title: 'Practice makes perfect!' };
    }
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
    speak, speakEn, getSpeechRate, speakBtn, optSpeakBtn, withOptSpeak, fixTtsText, addTtsFix, sfx, confetti, mascot, createBattle, refreshHeroOutfits,
    setScreen, onCleanup, showHome, showLevel, showResult, buildQuizReview, openBonusWheel, openOutfitShop, cheer,
    pickMonster, monsterTierCap, closeAllModals,
    levelName: () => displayPlayerName(LEVELS[state.level].name, isEnglishChrome()),
    isEnglishGameKey, isEnglishUi, displayPlayerName,
    levelTitle: () => `${LEVELS[state.level].emoji} ${displayPlayerName(LEVELS[state.level].name, isEnglishChrome())}`,
    start: showHome
  };
})();
