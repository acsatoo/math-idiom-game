/* 🏠 生活：小小鐘錶匠、台灣縣市點點名、小新生活問答、量詞大考驗、磁鐵接物、小小老闆找錢、身體小醫生 */
(function () {
  const { el, rand, shuffle, sample, rubyWord, rubyChar } = App;
  const SVG_NS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, attrs, ...children) {
    const n = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v != null && v !== false) n.setAttribute(k, String(v));
      }
    }
    for (const c of children.flat()) {
      if (c != null && c !== false) n.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    }
    return n;
  }

  /* ==================== 1. 小小鐘錶匠 ==================== */
  function fmt12(totalMin) {
    const m = ((totalMin % 720) + 720) % 720;
    const h = Math.floor(m / 60) || 12;
    const mm = m % 60;
    return { h, m: mm, text: `${h}:${String(mm).padStart(2, '0')}`, zh: mm === 0 ? `${h} 點整` : (mm === 30 ? `${h} 點半` : `${h} 點 ${mm} 分`) };
  }

  function makeClockQuestion(level) {
    const pick = (arr) => arr[rand(0, arr.length - 1)];

    if (level === 'k') {
      // 大班：整點、半點、以及簡單 5 分刻度
      const h = rand(1, 12);
      const t = rand(0, 2);
      const m = t === 0 ? 0 : (t === 1 ? 30 : pick([15, 45, 10, 20, 40]));
      const ans = (h % 12) * 60 + m;
      const f = fmt12(ans);
      return {
        prompt: m === 0 ? `請撥到 ${h} 點整` : (m === 30 ? `請撥到 ${h} 點半` : `請撥到 ${h} 點 ${m} 分`),
        speech: m === 0 ? `請把時鐘撥到 ${h} 點整` : (m === 30 ? `請把時鐘撥到 ${h} 點半` : `請把時鐘撥到 ${h} 點 ${m} 分`),
        ans,
        start: (rand(0, 11) * 60) + (rand(0, 1) * 30),
        explain: `答案是 ${f.zh}（${f.text}）`
      };
    }

    if (level === 'g12') {
      // 國小 1～2 年級：5 分刻度 + 「快到 X 點，還差 Y 分鐘」+ 簡單經過時間
      const mode = rand(0, 2);
      if (mode === 0) {
        const h = rand(1, 12);
        const m = rand(0, 11) * 5;
        const ans = (h % 12) * 60 + m;
        const f = fmt12(ans);
        return {
          prompt: `請撥到 ${f.zh}`,
          speech: `請把時鐘撥到 ${f.zh}`,
          ans,
          start: rand(0, 11) * 60,
          explain: `正確答案是 ${f.text}`
        };
      }
      if (mode === 1) {
        const nextH = rand(1, 12);
        const diff = pick([5, 10, 15, 20]);
        const ans = ((nextH % 12) * 60 - diff + 720) % 720;
        const f = fmt12(ans);
        return {
          prompt: `快到 ${nextH} 點了，還差 ${diff} 分鐘，請撥出現在的時間！`,
          speech: `快到 ${nextH} 點了，還差 ${diff} 分鐘，請問現在是幾點幾分？`,
          ans,
          start: (nextH % 12) * 60,
          explain: `${nextH} 點差 ${diff} 分鐘 ＝ ${f.zh}（${f.text}）`
        };
      }
      const sh = rand(1, 11);
      const sm = rand(0, 11) * 5;
      const add = pick([15, 20, 30, 40, 45, 60]);
      const start = (sh % 12) * 60 + sm;
      const ans = (start + add) % 720;
      const sf = fmt12(start), af = fmt12(ans);
      const act = pick(['再過', '烤蛋糕要', '寫作業花', '散步走了']);
      return {
        prompt: `現在是 ${sf.text}，${act} ${add} 分鐘，請問是幾點幾分？`,
        speech: `現在是 ${sf.zh}，${act} ${add} 分鐘，請問是幾點幾分？`,
        ans,
        start,
        explain: `${sf.text} ＋ ${add} 分鐘 ＝ ${af.text}`
      };
    }

    // 國小三年級（Vic）：精確到 1 分鐘 + 豐富生活情境經過時間（含跨小時與往前推算）
    const mode = rand(0, 3);
    if (mode === 0) {
      const h = rand(1, 12), m = rand(0, 59);
      const ans = (h % 12) * 60 + m;
      const f = fmt12(ans);
      return {
        prompt: `請精準撥到 ${f.zh}`,
        speech: `請把時鐘精準撥到 ${f.zh}`,
        ans,
        start: rand(0, 11) * 60 + rand(0, 11) * 5,
        explain: `答案是 ${f.text}`
      };
    }
    if (mode === 1) {
      const nextH = rand(1, 12);
      const diff = rand(3, 28);
      const ans = ((nextH % 12) * 60 - diff + 720) % 720;
      const f = fmt12(ans);
      return {
        prompt: `快到 ${nextH} 點了，還差 ${diff} 分鐘，請撥出現在的時間！`,
        speech: `快到 ${nextH} 點了，還差 ${diff} 分鐘，請問現在是幾點幾分？`,
        ans,
        start: (nextH % 12) * 60,
        explain: `${nextH}:00 − ${diff} 分鐘 ＝ ${f.text}`
      };
    }
    if (mode === 2) {
      const sh = rand(1, 11), sm = rand(0, 59);
      const start = (sh % 12) * 60 + sm;
      const add = pick([35, 45, 50, 75, 80, 90, 95, 100, 110, 125, 140]);
      const ans = (start + add) % 720;
      const sf = fmt12(start), af = fmt12(ans);
      const story = pick([
        `現在是 ${sf.text}，麵包需要烤 ${add} 分鐘，請問麵包幾點出爐？`,
        `電影在 ${sf.text} 開始，片長 ${add} 分鐘，請問幾點散場？`,
        `火車 ${sf.text} 發車，行駛 ${add} 分鐘，請問幾點會到站？`,
        `現在是 ${sf.text}，燉牛肉湯需要 ${add} 分鐘，請問幾點可以吃？`,
        `${sf.text} 開始畫畫，畫了 ${add} 分鐘才完成，請問幾點畫完？`,
        `飛機 ${sf.text} 起飛，飛了 ${add} 分鐘，請問幾點降落？`,
        `洗衣機 ${sf.text} 啟動，行程共 ${add} 分鐘，請問幾點洗好？`,
        `現在是 ${sf.text}，充電需要 ${add} 分鐘，請問幾點充飽？`,
        `比賽 ${sf.text} 開打，進行了 ${add} 分鐘，請問幾點結束？`,
        `烤箱預熱好現在 ${sf.text}，披薩要烤 ${add} 分鐘，請問幾點可以開動？`
      ]);
      const addH = Math.floor(add / 60), addM = add % 60;
      const addText = addH > 0 ? `${addH} 小時 ${addM} 分` : `${addM} 分`;
      return {
        prompt: story,
        speech: story,
        ans,
        start,
        explain: `${sf.text} ＋ ${add} 分（${addText}）＝ ${af.text}`
      };
    }

    // 往前推算（提早出發）
    const eh = rand(2, 11), em = rand(0, 59);
    const endMin = (eh % 12) * 60 + em;
    const sub = pick([15, 20, 25, 35, 45, 50, 70, 85]);
    const ans = (endMin - sub + 720) % 720;
    const ef = fmt12(endMin), af = fmt12(ans);
    const story = pick([
      `表演在 ${ef.text} 開始，要提早 ${sub} 分鐘到場，請問幾點要到達？`,
      `上課時間是 ${ef.text}，走路要花 ${sub} 分鐘，請問最晚幾點要出門？`,
      `客運 ${ef.text} 抵達，全程開了 ${sub} 分鐘，請問是幾點出發的？`
    ]);
    return {
      prompt: story,
      speech: story,
      ans,
      start: endMin,
      explain: `${ef.text} − ${sub} 分鐘 ＝ ${af.text}`
    };
  }

  function startClockMaker() {
    const level = App.state.level;
    const battle = App.createBattle();
    const monster = battle.monster();
    let correct = 0, mistakes = 0, ended = false, locked = false;
    let curMin = 0, q = null, nextTimer = null;

    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $prompt = el('div', { class: 'clock-prompt' });
    const $readout = el('div', { class: 'clock-readout' });
    const $fb = el('div');

    // 互動大時鐘 SVG
    const SIZE = 300, CX = 150, CY = 150, R = 128;
    const ticks = [];
    for (let i = 0; i < 60; i++) {
      const ang = (i * 6 - 90) * Math.PI / 180;
      const isMajor = i % 5 === 0;
      const r1 = isMajor ? R - 18 : R - 10;
      ticks.push(svgEl('line', {
        x1: CX + Math.cos(ang) * r1, y1: CY + Math.sin(ang) * r1,
        x2: CX + Math.cos(ang) * (R - 3), y2: CY + Math.sin(ang) * (R - 3),
        stroke: isMajor ? '#1b2230' : '#64748b',
        'stroke-width': isMajor ? 4 : 2,
        'stroke-linecap': 'round'
      }));
    }
    const nums = [];
    for (let h = 1; h <= 12; h++) {
      const ang = (h * 30 - 90) * Math.PI / 180;
      const nr = R - 36;
      const tx = svgEl('text', {
        x: CX + Math.cos(ang) * nr, y: CY + Math.sin(ang) * nr + 8,
        'text-anchor': 'middle',
        fill: '#1b2230',
        'font-size': 24,
        'font-weight': 900
      }, String(h));
      nums.push(tx);
    }

    const $hourHand = svgEl('line', {
      x1: CX, y1: CY, x2: CX, y2: CY - 66,
      stroke: '#e03c31', 'stroke-width': 11, 'stroke-linecap': 'round'
    });
    const $minHand = svgEl('line', {
      x1: CX, y1: CY, x2: CX, y2: CY - 100,
      stroke: '#0074bd', 'stroke-width': 7, 'stroke-linecap': 'round'
    });
    const $ansHourHand = svgEl('line', {
      x1: CX, y1: CY, x2: CX, y2: CY - 66,
      stroke: '#00b06f', 'stroke-width': 8, 'stroke-linecap': 'round', opacity: 0
    });
    const $ansMinHand = svgEl('line', {
      x1: CX, y1: CY, x2: CX, y2: CY - 100,
      stroke: '#00b06f', 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0
    });

    const $clockSvg = svgEl('svg', {
      class: 'clock-svg', viewBox: `0 0 ${SIZE} ${SIZE}`
    },
      svgEl('defs', {}, svgEl('radialGradient', { id: 'clockFace3d', cx: '38%', cy: '30%', r: '85%' }, svgEl('stop', { offset: '0', 'stop-color': '#ffffff' }), svgEl('stop', { offset: '0.65', 'stop-color': '#fef9c3' }), svgEl('stop', { offset: '1', 'stop-color': '#fde68a' })), svgEl('linearGradient', { id: 'clockRim3d', x1: '0', y1: '0', x2: '1', y2: '1' }, svgEl('stop', { offset: '0', 'stop-color': '#fef08a' }), svgEl('stop', { offset: '0.5', 'stop-color': '#f59e0b' }), svgEl('stop', { offset: '1', 'stop-color': '#b45309' }))),
      svgEl('ellipse', { cx: CX, cy: CY + 10, rx: R + 6, ry: R, fill: 'rgba(0,0,0,0.35)' }),
      svgEl('circle', { cx: CX, cy: CY, r: R + 8, fill: 'url(#clockRim3d)', stroke: '#1b2230', 'stroke-width': 6 }),
      svgEl('circle', { cx: CX, cy: CY, r: R, fill: 'url(#clockFace3d)', stroke: '#1b2230', 'stroke-width': 4 }), svgEl('ellipse', { cx: CX - 42, cy: CY - 58, rx: 52, ry: 30, fill: 'rgba(255,255,255,0.5)', transform: `rotate(-24 ${CX - 42} ${CY - 58})` }),
      ...ticks,
      ...nums,
      $ansHourHand, $ansMinHand,
      $hourHand, $minHand,
      svgEl('circle', { cx: CX, cy: CY, r: 10, fill: '#1b2230' }),
      svgEl('circle', { cx: CX, cy: CY, r: 4, fill: '#ffe066' })
    );

    function setHand($h, $m, totalMin) {
      const m = ((totalMin % 720) + 720) % 720;
      const minDeg = (m % 60) * 6;
      const hrDeg = (m / 60) * 30;
      $m.setAttribute('transform', `rotate(${minDeg} ${CX} ${CY})`);
      $h.setAttribute('transform', `rotate(${hrDeg} ${CX} ${CY})`);
    }

    function syncClock() {
      curMin = ((curMin % 720) + 720) % 720;
      setHand($hourHand, $minHand, curMin);
      const f = fmt12(curMin);
      $readout.textContent = `目前指針：${f.zh}（${f.text}）`;
    }

    // 拖曳指針：繞中心旋轉時，分針會自然帶動時針！
    let dragging = false, lastAngle = null;
    function angleFromEvent(e) {
      const rect = $clockSvg.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * SIZE - CX;
      const y = ((e.clientY - rect.top) / rect.height) * SIZE - CY;
      return Math.atan2(y, x) * 180 / Math.PI + 90; // 12 點鐘方向 = 0°
    }
    $clockSvg.addEventListener('pointerdown', (e) => {
      if (locked || ended) return;
      e.preventDefault();
      dragging = true;
      $clockSvg.setPointerCapture && $clockSvg.setPointerCapture(e.pointerId);
      const ang = (angleFromEvent(e) + 360) % 360;
      // 直接跳到點選的分針角度（保留目前小時）
      const targetM = Math.round(ang / 6) % 60;
      curMin = Math.floor(curMin / 60) * 60 + targetM;
      lastAngle = targetM * 6;
      syncClock();
    });
    $clockSvg.addEventListener('pointermove', (e) => {
      if (!dragging || locked || ended) return;
      e.preventDefault();
      const ang = (angleFromEvent(e) + 360) % 360;
      let delta = ang - lastAngle;
      if (delta > 180) delta -= 360;
      if (delta < -180) delta += 360;
      const dMin = Math.round(delta / 6);
      if (dMin !== 0) {
        curMin += dMin;
        lastAngle = (lastAngle + dMin * 6 + 360) % 360;
        syncClock();
      }
    });
    const endDrag = () => { dragging = false; lastAngle = null; };
    $clockSvg.addEventListener('pointerup', endDrag);
    $clockSvg.addEventListener('pointercancel', endDrag);

    function nudge(dm) {
      if (locked || ended) return;
      curMin += dm;
      App.sfx('flip');
      syncClock();
    }

    const $adjRow = el('div', { class: 'clock-adj-row' },
      el('button', { class: 'pill-btn', onclick: () => nudge(-60) }, '−1 時'),
      el('button', { class: 'pill-btn', onclick: () => nudge(60) }, '+1 時'),
      el('button', { class: 'pill-btn', onclick: () => nudge(-5) }, '−5 分'),
      el('button', { class: 'pill-btn', onclick: () => nudge(-1) }, '−1 分'),
      el('button', { class: 'pill-btn', onclick: () => nudge(1) }, '+1 分'),
      el('button', { class: 'pill-btn', onclick: () => nudge(5) }, '+5 分')
    );

    const $submitBtn = el('button', {
      class: 'action-btn c-green',
      onclick: checkAnswer
    }, '✅ 確定！檢查指針');

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $score.textContent = `🕰️ 答對 ${correct} / ${battle.bossMaxHp()} 題`;
    }

    function show() {
      clearTimeout(nextTimer);
      if (ended) return;
      if (battle.isHeroDead() || battle.isBossDead()) return finish();
      locked = false;
      $fb.innerHTML = '';
      $ansHourHand.setAttribute('opacity', '0');
      $ansMinHand.setAttribute('opacity', '0');
      $submitBtn.disabled = false;

      q = makeClockQuestion(level);
      curMin = q.start;
      $prompt.textContent = q.prompt;
      syncClock();
      updateHud();
    }

    function checkAnswer() {
      if (locked || ended) return;
      locked = true;
      $submitBtn.disabled = true;

      const user = ((curMin % 720) + 720) % 720;
      const right = user === q.ans;

      if (right) {
        correct++;
        battle.hitBoss();
        App.confetti(24);
      } else {
        mistakes++;
        setHand($ansHourHand, $ansMinHand, q.ans);
        $ansHourHand.setAttribute('opacity', '0.55');
        $ansMinHand.setAttribute('opacity', '0.55');
        battle.hitHero();
      }
      updateHud();

      // 手動按「下一題」與自動 timer 共用 goNext：先清 timer 且只准前進一次，
      // 避免手動跳題後舊 timer 又觸發、再跳過一題
      let advanced = false;
      const goNext = () => {
        if (advanced) return;
        advanced = true;
        clearTimeout(nextTimer);
        if (battle.isHeroDead() || battle.isBossDead()) return finish();
        show();
      };
      $fb.appendChild(el('div', { class: 'feedback ' + (right ? 'good' : 'bad') },
        right ? `⚔️ 撥對了！${q.explain}` : `🔥 差一點點（綠色指針是正確位置）！${q.explain}`,
        el('div', { style: 'margin-top:10px' },
          el('button', { class: 'pill-btn on', onclick: goNext },
            (battle.isHeroDead() || battle.isBossDead()) ? '查看結果 ▶' : '下一題 ▶'))
      ));
      nextTimer = setTimeout(goNext, right ? 1800 : 3800);
    }

    function finish() {
      clearTimeout(nextTimer);
      ended = true;
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `被 LV.${monster.tier} ${monster.zh} 打敗了！` }
        : { emoji: '🏆', title: `小小鐘錶大師！打倒 LV.${monster.tier} ${monster.zh}！` };
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `答對 ${correct} / ${battle.bossMaxHp()} 題（失誤 ${mistakes} 次・剩餘 ${battle.heroHp()} ❤️）`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: startClockMaker
      });
    }

    const $card = el('div', { class: 'question-card clock-card' },
      App.speakBtn(() => q && q.speech),
      $prompt,
      el('div', { class: 'clock-wrap' }, $clockSvg),
      $readout,
      $adjRow,
      el('div', { style: 'margin-top:14px' }, $submitBtn)
    );

    App.setScreen([
      el('div', { class: 'hud' }, $progress, $score),
      battle.el,
      $card,
      $fb
    ], { title: `${App.levelTitle()}｜小小鐘錶匠` });

    App.onCleanup(() => clearTimeout(nextTimer));
    show();
  }

  /* ==================== 2. 台灣縣市點點名 ==================== */
  // 分級地理之最 & 著名景點題庫（lv: 1=Ollie, 2=珊珊, 3=Vic）
  const TW_TRIVIA = [
    // LV 1: Ollie（最知名景點與基本地理）
    { q: '「台北 101」和「木柵動物園」在哪個縣市？', ans: '台北市', lv: 1, tip: '台北市是台灣首都，有高高的 101 大樓和超可愛的動物園！' },
    { q: '「墾丁」和可愛的「企鵝海生館」在哪個縣市？', ans: '屏東縣', lv: 1, tip: '屏東縣在台灣最南邊，墾丁的海水超藍超漂亮！' },
    { q: '「日月潭」在哪個縣市？', ans: '南投縣', lv: 1, tip: '日月潭是台灣最有名的湖泊，就在南投縣喔！' },
    { q: '台灣唯一「不靠海」的縣市是哪一個？', ans: '南投縣', lv: 1, tip: '南投縣四周都是陸地，沒有靠海，是台灣唯一的內陸縣！' },
    { q: '有「阿里山」小火車和日出的是哪個縣市？', ans: '嘉義縣', lv: 1, tip: '阿里山位在嘉義縣，森林小火車和雲海日出世界聞名！' },
    { q: '「六福村」主題樂園在哪個縣市？', ans: '新竹縣', lv: 1, tip: '六福村在新竹縣關西鎮，有很多刺激設施和動物園！' },
    { q: '台灣「面積最大」的是哪個縣市？', ans: '花蓮縣', lv: 1, tip: '花蓮縣是台灣面積最大的縣市，南北超級長！' },
    { q: '台灣「面積最小」的是哪個縣市？', ans: '嘉義市', lv: 1, tip: '嘉義市只有 60 平方公里，是全台面積最小的縣市喔！' },
    { q: '出國搭飛機的「桃園國際機場」在哪個縣市？', ans: '桃園市', lv: 1, tip: '台灣最大的國際機場就在桃園市喔！' },
    { q: '可以去「大湖採草莓」的是哪個縣市？', ans: '苗栗縣', lv: 1, tip: '苗栗縣大湖鄉是台灣最有名的草莓故鄉！' },
    { q: '有超有名「太陽餅」跟「珍珠奶茶」發源地的是哪個縣市？', ans: '台中市', lv: 1, tip: '台中市的太陽餅和珍珠奶茶都超級有名！' },

    { q: '「北投溫泉」和「士林夜市」在哪個縣市？', ans: '台北市', lv: 1, tip: '台北市北投區有暖呼呼的溫泉，士林夜市有好多好吃的小吃！' },
    { q: '「淡水老街」和「漁人碼頭」在哪個縣市？', ans: '新北市', lv: 1, tip: '新北市淡水區可以逛老街、看夕陽，還能搭船喔！' },
    { q: '有迷你小房子的「小人國」主題樂園在哪個縣市？', ans: '桃園市', lv: 1, tip: '小人國在桃園市龍潭區，裡面的房子和火車都小小的超可愛！' },
    { q: '「大溪老街」和「石門水庫」在哪個縣市？', ans: '桃園市', lv: 1, tip: '桃園市大溪老街有豆干，石門水庫是很大的水庫喔！' },
    { q: '有河馬和老虎的「新竹市立動物園」在哪個縣市？', ans: '新竹市', lv: 1, tip: '新竹市立動物園就在新竹市，是台灣最老的動物園之一！' },
    { q: '「內灣老街」可以吃客家粄條，它在哪個縣市？', ans: '新竹縣', lv: 1, tip: '內灣老街在新竹縣橫山鄉，還可以搭內灣線小火車！' },
    { q: '可以擠牛奶、餵小牛的「飛牛牧場」在哪個縣市？', ans: '苗栗縣', lv: 1, tip: '飛牛牧場在苗栗縣通霄鎮，有大片綠色草原和乳牛！' },
    { q: '「逢甲夜市」和恐龍化石的「科博館」在哪個縣市？', ans: '台中市', lv: 1, tip: '台中市逢甲夜市超熱鬧，科博館裡有大恐龍喔！' },
    { q: '有好多花店的「田尾公路花園」在哪個縣市？', ans: '彰化縣', lv: 1, tip: '彰化縣田尾鄉是台灣的花卉故鄉，路邊都是花店！' },
    { q: '「溪頭森林」和「妖怪村」在哪個縣市？', ans: '南投縣', lv: 1, tip: '南投縣鹿谷鄉的溪頭有高高的樹，妖怪村有可愛的妖怪！' },
    { q: '香火很旺的「北港朝天宮」媽祖廟在哪個縣市？', ans: '雲林縣', lv: 1, tip: '北港朝天宮在雲林縣北港鎮，是有名的媽祖廟！' },
    { q: '白色大建築「故宮南院」博物館在哪個縣市？', ans: '嘉義縣', lv: 1, tip: '故宮博物院南部院區在嘉義縣太保市，建築像水墨畫一樣美！' },
    { q: '日式老房子「檜意森活村」在哪個縣市？', ans: '嘉義市', lv: 1, tip: '嘉義市的檜意森活村有好多木頭老房子，可以散步拍照！' },
    { q: '搭竹筏看紅樹林的「四草綠色隧道」在哪個縣市？', ans: '台南市', lv: 1, tip: '台南市四草的綠色隧道像水上森林，搭竹筏超涼快！' },
    { q: '「愛河」和搭渡輪去的「旗津」在哪個縣市？', ans: '高雄市', lv: 1, tip: '高雄市愛河晚上很漂亮，搭渡輪一下就到旗津吃海鮮！' },
    { q: '可以浮潛看海龜的「小琉球」屬於哪個縣市？', ans: '屏東縣', lv: 1, tip: '小琉球是屏東縣琉球鄉，要搭船過去，海龜超多！' },
    { q: '熱鬧的「東大門夜市」和「鯉魚潭」在哪個縣市？', ans: '花蓮縣', lv: 1, tip: '花蓮縣東大門夜市有很多原住民美食，鯉魚潭可以踩天鵝船！' },
    { q: '「知本溫泉」和「初鹿牧場」在哪個縣市？', ans: '台東縣', lv: 1, tip: '台東縣知本有溫泉，初鹿牧場可以喝新鮮牛奶！' },
    { q: '港邊有彩色房子的「正濱漁港」在哪個縣市？', ans: '基隆市', lv: 1, tip: '基隆市正濱漁港的彩色房子倒映在水裡，像一幅畫！' },
    { q: '「冬山河親水公園」和「羅東夜市」在哪個縣市？', ans: '宜蘭縣', lv: 1, tip: '宜蘭縣冬山河可以玩水，羅東夜市有好吃的蔥餅！' },

    // LV 2: 珊珊（生活旅遊景點與人口/位置）
    { q: '台灣「人口最多」的縣市是哪一個？', ans: '新北市', lv: 2, tip: '新北市有超過 400 萬人，是全台灣人口最多的縣市！' },
    { q: '台灣最南邊的「鵝鑾鼻燈塔」在哪個縣市？', ans: '屏東縣', lv: 2, tip: '鵝鑾鼻燈塔在屏東縣恆春半島，是台灣本島最南端！' },
    { q: '「九份老街」和「野柳女王頭」在哪個縣市？', ans: '新北市', lv: 2, tip: '九份山城、野柳女王頭和淡水老街都在新北市！' },
    { q: '有壯觀「太魯閣峽谷」的是哪個縣市？', ans: '花蓮縣', lv: 2, tip: '花蓮縣的太魯閣國家公園以大理石峽谷聞名世界！' },
    { q: '夏天有「鹿野高台熱氣球」的是哪個縣市？', ans: '台東縣', lv: 2, tip: '台東縣鹿野高台每年夏天都有超繽紛的熱氣球嘉年華！' },
    { q: '有名的「貢丸」和「米粉」特產是哪個縣市？', ans: '新竹市', lv: 2, tip: '新竹市風很大被稱為「風城」，貢丸和米粉最有名！' },
    { q: '「八卦山大佛」和香噴噴肉圓在哪個縣市？', ans: '彰化縣', lv: 2, tip: '彰化縣有八卦山大佛、扇形車庫和超好吃的肉圓！' },
    { q: '「劍湖山世界」主題樂園在哪個縣市？', ans: '雲林縣', lv: 2, tip: '雲林縣古坑有好玩的劍湖山世界，也是台灣蔬菜大王！' },
    { q: '「雞肉飯」超級香的是哪個縣市？', ans: '嘉義市', lv: 2, tip: '嘉義市的火雞肉飯遠近馳名，是去阿里山的必經一站！' },
    { q: '有「牛肉湯」、「棺材板」美食古都的是哪個縣市？', ans: '台南市', lv: 2, tip: '台南市是台灣最古老的府城，小吃和古蹟特別多！' },
    { q: '有「駁二藝術特區」和大大海港的是哪個縣市？', ans: '高雄市', lv: 2, tip: '高雄市有熱鬧的高雄港、捷運美麗島站和駁二藝術特區！' },
    { q: '有「礁溪溫泉」和「三星蔥」的是哪個縣市？', ans: '宜蘭縣', lv: 2, tip: '宜蘭縣穿過雪山隧道就到，溫泉跟蔥油餅都超讚！' },
    { q: '有熱鬧「廟口夜市」的台灣最北港口城市是哪個？', ans: '基隆市', lv: 2, tip: '基隆市是台灣最北邊的港口城市，廟口夜市美食超多！' },

    { q: '台灣本島最東邊的「三貂角燈塔」在哪個縣市？', ans: '新北市', lv: 2, tip: '三貂角在新北市貢寮區，是台灣本島最東邊的地方！' },
    { q: '放天燈的「平溪」和「十分瀑布」在哪個縣市？', ans: '新北市', lv: 2, tip: '新北市平溪區可以放天燈許願，十分瀑布像小尼加拉瀑布！' },
    { q: '收藏翠玉白菜的「國立故宮博物院」在哪個縣市？', ans: '台北市', lv: 2, tip: '台北市士林區的故宮博物院收藏了好多古代寶物！' },
    { q: '有千年神木的「拉拉山」在哪個縣市？', ans: '桃園市', lv: 2, tip: '拉拉山在桃園市復興區，巨木群的樹都好幾千歲了！' },
    { q: '可以看草泥馬的「綠世界生態農場」在哪個縣市？', ans: '新竹縣', lv: 2, tip: '綠世界在新竹縣北埔鄉，有草泥馬和好多可愛動物！' },
    { q: '「南寮漁港」和十七公里海岸線在哪個縣市？', ans: '新竹市', lv: 2, tip: '新竹市南寮漁港可以吃海鮮，沿著海岸騎腳踏車看風車！' },
    { q: '斷掉的紅磚橋「龍騰斷橋」在哪個縣市？', ans: '苗栗縣', lv: 2, tip: '龍騰斷橋在苗栗縣三義鄉，是地震留下的古蹟橋墩！' },
    { q: '彩色塗鴉的「彩虹眷村」在哪個縣市？', ans: '台中市', lv: 2, tip: '台中市南屯區的彩虹眷村，牆壁和地板都畫滿彩色圖案！' },
    { q: '「巨峰葡萄」很有名的「大村鄉」在哪個縣市？', ans: '彰化縣', lv: 2, tip: '彰化縣大村鄉是葡萄故鄉，巨峰葡萄又大又甜！' },
    { q: '可以搭小火車的「集集車站」在哪個縣市？', ans: '南投縣', lv: 2, tip: '集集車站在南投縣，是木頭做的漂亮老車站！' },
    { q: '有名的「西螺老街」延平老街在哪個縣市？', ans: '雲林縣', lv: 2, tip: '雲林縣西螺鎮的老街有巴洛克式老房子，還有醬油特產！' },
    { q: '高高吊橋「太平雲梯」在哪個縣市？', ans: '嘉義縣', lv: 2, tip: '太平雲梯在嘉義縣梅山鄉，走在橋上像走在雲裡面！' },
    { q: '阿里山小火車的「北門驛」老車站在哪個縣市？', ans: '嘉義市', lv: 2, tip: '北門驛在嘉義市，是阿里山森林鐵路的車站，全部用木頭蓋的！' },
    { q: '元宵節放鞭炮的「鹽水蜂炮」在哪個縣市？', ans: '台南市', lv: 2, tip: '鹽水蜂炮在台南市鹽水區，元宵節鞭炮像蜜蜂一樣飛出來！' },
    { q: '客家「美濃紙傘」和粄條在哪個縣市？', ans: '高雄市', lv: 2, tip: '高雄市美濃區是客家小鎮，油紙傘畫得很漂亮！' },
    { q: '「黑鮪魚」很有名的「東港」在哪個縣市？', ans: '屏東縣', lv: 2, tip: '屏東縣東港鎮每年都有黑鮪魚季，還可以搭船去小琉球！' },
    { q: '山壁直接掉進海裡的「清水斷崖」在哪個縣市？', ans: '花蓮縣', lv: 2, tip: '清水斷崖在花蓮縣秀林鄉，是台灣八大奇景之一！' },
    { q: '「池上米」和金城武樹的伯朗大道在哪個縣市？', ans: '台東縣', lv: 2, tip: '台東縣池上鄉的米很有名，伯朗大道兩邊都是稻田！' },
    { q: '夏天泡起來冰冰的「蘇澳冷泉」在哪個縣市？', ans: '宜蘭縣', lv: 2, tip: '蘇澳冷泉在宜蘭縣蘇澳鎮，是全台灣少見的冷泉，泡起來透心涼！' },
    { q: '外海像一隻大象的「基隆嶼」屬於哪個縣市？', ans: '基隆市', lv: 2, tip: '基隆嶼是基隆市外海的小島，搭船可以登島看燈塔！' },

    // LV 3: Vic（進階地理之最 & 熱門景點）
    { q: '台灣本島「接壤最多其他縣市」（共 6 個）的是哪一個？', ans: '南投縣', lv: 3, tip: '南投縣連接台中、花蓮、高雄、嘉義、雲林、彰化，一共 6 個縣市！' },
    { q: '台灣本島「人口最少」的是哪個縣市？', ans: '台東縣', lv: 3, tip: '台東縣約 21 萬人，是台灣本島人口最少的縣市，風景超清幽！' },
    { q: '冬天有機會賞雪的「合歡山」和「清境農場」在哪個縣市？', ans: '南投縣', lv: 3, tip: '南投縣的清境農場和合歡山（含武嶺）都是超人氣高山景點！' },
    { q: '「高美濕地」和絕美夕陽木棧道在哪個縣市？', ans: '台中市', lv: 3, tip: '台中市清水區的高美濕地有豐富生態，被譽為最美夕陽景點！' },
    { q: '「西螺大橋」橫跨濁水溪，它位在哪個縣市？', ans: '雲林縣', lv: 3, tip: '紅色鋼構的西螺大橋是雲林縣的經典地標！' },
    { q: '「安平古堡」和「赤崁樓」歷史古蹟在哪個縣市？', ans: '台南市', lv: 3, tip: '台南市擁有最多一級古蹟，安平古堡和赤崁樓都在這裡！' },
    { q: '「三仙台」八拱跨海步橋位在哪個縣市？', ans: '台東縣', lv: 3, tip: '台東縣成功鎮的三仙台是迎曙光看太平洋的超美地標！' },
    { q: '「七星潭」弧形礫石海灣在哪個縣市？', ans: '花蓮縣', lv: 3, tip: '花蓮縣新城鄉的七星潭海水湛藍，可以看到飛機起降喔！' },
    { q: '「龜山島」外海小島屬於哪個縣市？', ans: '宜蘭縣', lv: 3, tip: '從宜蘭縣頭城搭船就能出海賞鯨、繞行龜山島！' },
    { q: '「勝興車站」和舊山線鐵道自行車在哪個縣市？', ans: '苗栗縣', lv: 3, tip: '苗栗縣三義的勝興車站曾是台灣縱貫鐵路最高點喔！' },
    { q: '「鹿港龍山寺」和「扇形車庫」在哪個縣市？', ans: '彰化縣', lv: 3, tip: '彰化縣保存了珍貴的鹿港老街古蹟與全台唯一扇形車庫！' },
    { q: '台灣本島「最北端（富貴角燈塔）」在哪個縣市？', ans: '新北市', lv: 3, tip: '台灣本島最北端「富貴角燈塔」就在新北市石門區喔！' },
    { q: '「奇美博物館」以白色歐式建築聞名，在哪個縣市？', ans: '台南市', lv: 3, tip: '台南市仁德區的奇美博物館就像一座夢幻白色城堡！' },
    { q: '「澄清湖」和「佛光山」在哪個縣市？', ans: '高雄市', lv: 3, tip: '澄清湖和壯觀的佛光山佛陀紀念館都位於高雄市！' },
    { q: '供應大台北用水的「翡翠水庫」在哪個縣市？', ans: '新北市', lv: 3, tip: '翡翠水庫在新北市石碇、坪林一帶，是大台北地區最重要的水源！' },
    { q: '北部重要的「石門水庫」在哪個縣市？', ans: '桃園市', lv: 3, tip: '石門水庫在桃園市大溪、龍潭一帶，是台灣北部的大水庫！' },
    { q: '八田與一設計的「烏山頭水庫」和嘉南大圳在哪個縣市？', ans: '台南市', lv: 3, tip: '烏山頭水庫在台南市官田區，八田與一讓嘉南平原變成大米倉！' },
    { q: '北回歸線標誌塔所在的「水上鄉」在哪個縣市？', ans: '嘉義縣', lv: 3, tip: '嘉義縣水上鄉有北回歸線標誌塔，夏至中午太陽會直射頭頂！' },
    { q: '台灣鐵路最高的「祝山車站」（看阿里山日出）在哪個縣市？', ans: '嘉義縣', lv: 3, tip: '祝山車站在嘉義縣阿里山鄉，海拔約 2451 公尺，是台鐵最高車站！' },
    { q: '台灣鐵路最南邊的「枋山車站」在哪個縣市？', ans: '屏東縣', lv: 3, tip: '枋山車站在屏東縣枋山鄉，是台灣最南邊的火車站，還能看海！' },
    { q: '台灣「人口密度最高」（每平方公里住最多人）的縣市是哪一個？', ans: '台北市', lv: 3, tip: '台北市面積不大卻住很多人，人口密度是全台灣最高的！' },
    { q: '台灣「面積第二大」的縣市是哪一個？', ans: '台東縣', lv: 3, tip: '花蓮縣最大，台東縣第二大，兩個都在東部喔！' },
    { q: '台灣「面積第二小」的縣市是哪一個？', ans: '新竹市', lv: 3, tip: '嘉義市最小，新竹市第二小，只有約 104 平方公里！' },
    { q: '六個直轄市裡面「最晚升格」的是哪一個？', ans: '桃園市', lv: 3, tip: '桃園市在 2014 年底升格為直轄市，是六都裡最年輕的！' },
    { q: '荷蘭人蓋的「熱蘭遮城」（現在的安平古堡）在哪個縣市？', ans: '台南市', lv: 3, tip: '熱蘭遮城在台南市安平區，是荷蘭人 1624 年蓋的城堡！' },
    { q: '達悟族居住、可以看拼板舟的「蘭嶼」屬於哪個縣市？', ans: '台東縣', lv: 3, tip: '蘭嶼是台東縣蘭嶼鄉，達悟族的拼板舟和飛魚季很有名！' },
    { q: '冬天有黑面琵鷺來過冬的「七股濕地」在哪個縣市？', ans: '台南市', lv: 3, tip: '台南市七股區的濕地是黑面琵鷺最重要的度冬地之一！' },
    { q: '國寶魚櫻花鉤吻鮭住的「武陵農場」七家灣溪在哪個縣市？', ans: '台中市', lv: 3, tip: '武陵農場在台中市和平區，櫻花鉤吻鮭只住在冰涼的七家灣溪！' },
    { q: '冬天有好多紫斑蝶的「茂林紫蝶幽谷」在哪個縣市？', ans: '高雄市', lv: 3, tip: '高雄市茂林區冬天有幾十萬隻紫斑蝶聚集，是世界級的生態奇景！' },
    { q: '台灣第一座國家公園「墾丁國家公園」在哪個縣市？', ans: '屏東縣', lv: 3, tip: '墾丁國家公園在屏東縣，1984 年成立，是台灣第一座國家公園！' },
    { q: '可以泡海底溫泉的「朝日溫泉」在綠島，綠島屬於哪個縣市？', ans: '台東縣', lv: 3, tip: '綠島是台東縣綠島鄉，朝日溫泉是世界少見的海底溫泉！' },
    { q: '媽祖進香很有名的「白沙屯拱天宮」在哪個縣市？', ans: '苗栗縣', lv: 3, tip: '白沙屯拱天宮在苗栗縣通霄鎮，每年媽祖進香路線都不固定喔！' },
    { q: '泰雅族的「司馬庫斯」部落（上帝的部落）在哪個縣市？', ans: '新竹縣', lv: 3, tip: '司馬庫斯在新竹縣尖石鄉深山裡，有千年紅檜巨木群！' },
    { q: '可以搭「蹦蹦車」看雲海的「太平山」在哪個縣市？', ans: '宜蘭縣', lv: 3, tip: '太平山在宜蘭縣大同鄉，蹦蹦車以前是運木材的小火車！' }
  ];

  function startTaiwanMap() {
    const mapData = window.TAIWAN_MAP;
    if (!mapData || !mapData.counties) return;

    const counties = mapData.counties;
    const level = App.state.level;
    const isK = level === 'k';
    const maxLv = isK ? 1 : (level === 'g12' ? 2 : 3);
    const triviaPool = shuffle(TW_TRIVIA.filter(t => t.lv <= maxLv));
    let triviaIdx = 0;

    const battle = App.createBattle();
    const monster = battle.monster();
    const totalNeeded = battle.bossMaxHp();
    const firstHalfCount = Math.ceil(totalNeeded / 2); // 前半段看名/知識點圖，後半段看圖選名

    let deck = App.smartShuffle('taiwanMap', counties, c => c.id || c.name);
    let idx = 0, correct = 0, mistakes = 0, ended = false, locked = false;
    let current = null, currentTrivia = null, mode = 'tap', nextTimer = null;
    const wrong = [];

    const $progress = el('div', { class: 'chip' });
    const $modeChip = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $prompt = el('div', { class: 'tw-prompt' });
    const $optsBox = el('div', { class: 'options tw-opts' });
    const $fb = el('div');

    // ===== 台灣縣市地圖（v265 平面向量重設計）=====
    // 不要浮雕、不要裝飾：精確縣市 polygon 直接上色，每縣市一色＋粗白邊，
    // 劃分一眼看清；外框深藍描邊。點擊：pointerdown 座標精確 polygon 判定
    // ＋近岸 16 單位容錯＋小縣市放大熱區（核心優先），無 hover 位移。
    const TW_COLORS = {
      '基隆市':'#fbbf24','台北市':'#f472b6','新北市':'#60a5fa','桃園市':'#34d399',
      '新竹市':'#f87171','新竹縣':'#a3e635','苗栗縣':'#fb923c','台中市':'#38bdf8',
      '彰化縣':'#2dd4bf','南投縣':'#4ade80','雲林縣':'#facc15','嘉義市':'#e879f9',
      '嘉義縣':'#f59e0b','台南市':'#fb7185','高雄市':'#14b8a6','屏東縣':'#22c55e',
      '宜蘭縣':'#a78bfa','花蓮縣':'#ec4899','台東縣':'#c084fc'
    };
    const pathByName = new Map();
    const TW_SMALL = {
      '嘉義市': { rx: 23, ry: 20 }, '新竹市': { rx: 24, ry: 24 },
      '基隆市': { rx: 25, ry: 20, dx: 4 }, '台北市': { rx: 24, ry: 29, dy: 3 }
    };
    const TW_PIN_POS = { '新北市': [288, 72] };
    function twParsePts(d) {
      const n = (d.match(/-?\d+(?:\.\d+)?/g) || []).map(Number), p = [];
      for (let i = 0; i + 1 < n.length; i += 2) p.push([n[i], n[i + 1]]);
      return p;
    }
    counties.forEach(c => {
      if (c._pts) return;
      c._pts = twParsePts(c.d);
      let a = [Infinity, -Infinity, Infinity, -Infinity];
      c._pts.forEach(q => { a[0] = Math.min(a[0], q[0]); a[1] = Math.max(a[1], q[0]); a[2] = Math.min(a[2], q[1]); a[3] = Math.max(a[3], q[1]); });
      c._box = a;
      c._area = Math.max(1, (a[1] - a[0]) * (a[3] - a[2]));
    });
    function twInside(c, x, y) {
      const pts = c._pts; let hit = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
        if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) hit = !hit;
      }
      return hit;
    }
    function twSegDist(x, y, a, b) {
      const dx = b[0] - a[0], dy = b[1] - a[1];
      let tt = (dx || dy) ? ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy) : 0;
      tt = Math.max(0, Math.min(1, tt));
      return Math.hypot(x - (a[0] + tt * dx), y - (a[1] + tt * dy));
    }
    function twEdgeDist(c, x, y) {
      if (x < c._box[0] - 22 || x > c._box[1] + 22 || y < c._box[2] - 22 || y > c._box[3] + 22) return 999;
      let best = 999; const pts = c._pts;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) best = Math.min(best, twSegDist(x, y, pts[j], pts[i]));
      return best;
    }
    // 安全中心：離邊界最遠的內部點（避免新北市 cx,cy 落在台北市內這類名牌錯位）
    counties.forEach(c => {
      if (c._cx != null) return;
      let best = -1, bx = c.cx, by = c.cy;
      for (let x = c._box[0] + 2; x < c._box[1]; x += 2) for (let y = c._box[2] + 2; y < c._box[3]; y += 2) {
        if (!twInside(c, x, y)) continue;
        const d = twEdgeDist(c, x, y);
        if (d > best) { best = d; bx = x; by = y; }
      }
      c._cx = bx; c._cy = by;
    });
    function twSmallCenter(c) {
      const r = TW_SMALL[c.name];
      return [(c._box[0] + c._box[1]) / 2 + (r.dx || 0), (c._box[2] + c._box[3]) / 2 + (r.dy || 0), r];
    }
    // 點擊判定：小縣市熱區核心（正規化距離 <=0.82）優先於鄰縣主體 →
    // 精確 polygon 內部（重疊時小縣市／面積小者優先）→ 小縣市放大橢圓 →
    // 立體側面／邊界容錯（16 單位內歸最近邊界縣市）；海上遠處回 null 不扣血。
    function twPick(x, y) {
      let coreBest = null, coreScore = Infinity;
      counties.forEach(c => {
        if (!TW_SMALL[c.name]) return;
        const [cx, cy, r] = twSmallCenter(c);
        const s = ((x - cx) / r.rx) ** 2 + ((y - cy) / r.ry) ** 2;
        if (s <= 0.67 && s < coreScore) { coreBest = c; coreScore = s; }
      });
      if (coreBest) return { county: coreBest, how: 'small-hotspot-core' };
      const insideHits = counties.filter(c => twInside(c, x, y));
      if (insideHits.length) {
        insideHits.sort((a, b) => ((TW_SMALL[a.name] ? 0 : 1) - (TW_SMALL[b.name] ? 0 : 1)) || a._area - b._area);
        return { county: insideHits[0], how: 'inside' };
      }
      let smallBest = null, smallScore = Infinity;
      counties.forEach(c => {
        if (!TW_SMALL[c.name]) return;
        const [cx, cy, r] = twSmallCenter(c);
        const s = ((x - cx) / r.rx) ** 2 + ((y - cy) / r.ry) ** 2;
        if (s <= 1 && s < smallScore) { smallBest = c; smallScore = s; }
      });
      if (smallBest) return { county: smallBest, how: 'small-hotspot' };
      let best = null, bestDist = Infinity;
      counties.forEach(c => { const d = twEdgeDist(c, x, y); if (d < bestDist) { best = c; bestDist = d; } });
      return bestDist <= 16 ? { county: best, how: 'nearest-edge' } : null;
    }
    function twPointFromEvent(box, e) {
      const rect = box.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      return { x: -14 + (e.clientX - rect.left) / rect.width * 388, y: -8 + (e.clientY - rect.top) / rect.height * 556 };
    }
    // 透明高亮層：大縣市先畫、小縣市後畫，閃爍／答對高亮永遠在最上層
    const outlineLayer = svgEl('g', { class: 'tw-outline-layer', 'pointer-events': 'none' });
    counties.forEach(c => outlineLayer.appendChild(svgEl('path', { d: c.d, class: 'tw-outline' })));
    const countyLayer = svgEl('g', { class: 'tw-county-layer', 'pointer-events': 'none' });
    counties.slice().sort((a, b) => b._area - a._area).forEach(c => {
      const p = svgEl('path', { d: c.d, class: 'tw-county', 'data-name': c.name, fill: TW_COLORS[c.name] || '#93c5fd', style: 'fill:' + (TW_COLORS[c.name] || '#93c5fd') });
      pathByName.set(c.name, p);
      countyLayer.appendChild(p);
    });
    const fxLayer = svgEl('g', { class: 'tw-fx', 'pointer-events': 'none' });
    const $mapSvg = svgEl('svg', { class: 'tw-svg', viewBox: '-14 -8 388 556', preserveAspectRatio: 'xMidYMid meet', 'aria-hidden': 'true' },
      outlineLayer, countyLayer, fxLayer);
    const $mapBox = el('div', { class: 'tw-map-box', 'aria-label': '台灣縣市地圖' });
    $mapBox.appendChild($mapSvg);
    $mapBox.addEventListener('pointerdown', e => {
      if (locked || ended || mode !== 'tap') return;
      e.preventDefault();
      const pt = twPointFromEvent($mapBox, e);
      if (!pt) return;
      const hit = twPick(pt.x, pt.y);
      if (!hit) return; // 點在海上遠處不判定、不扣血
      handleAnswer(hit.county.name, pathByName.get(hit.county.name));
    }, { passive: false });
    function raiseCounty(p) { if (p) countyLayer.appendChild(p); }
    function twCelebrate(c) {
      fxLayer.innerHTML = '';
      const pp = TW_PIN_POS[c.name] || [c._cx != null ? c._cx : c.cx, c._cy != null ? c._cy : c.cy];
      const cx = pp[0], cy = pp[1];
      [0, 1, 2].forEach(i => fxLayer.appendChild(svgEl('circle', { cx, cy, r: 14, class: 'tw-ring', style: `animation-delay:${i * 0.16}s` })));
      for (let i = 0; i < 14; i++) {
        const a = i / 14 * Math.PI * 2, dist = 34 + ((i * 37) % 26);
        fxLayer.appendChild(svgEl('text', { x: cx, y: cy, class: 'tw-spark', 'text-anchor': 'middle',
          style: `--dx:${Math.cos(a) * dist}px;--dy:${Math.sin(a) * dist - 14}px;animation-delay:${(i % 5) * 0.05}s` }, i % 3 ? '⭐' : '✨'));
      }
      // 縣市名牌
      const label = c.name, w = label.length * 19 + 24;
      const lx = Math.max(2, Math.min(360 - w, cx - w / 2)), ly = Math.max(2, cy - 58);
      const badge = svgEl('g', { class: 'tw-badge' });
      badge.appendChild(svgEl('rect', { x: lx, y: ly, width: w, height: 34, rx: 17, fill: '#facc15', stroke: '#fff', 'stroke-width': 2.4 }));
      badge.appendChild(svgEl('path', { d: `M${cx - 8},${ly + 33} L${cx + 8},${ly + 33} L${cx},${ly + 45} Z`, fill: '#facc15', stroke: '#fff', 'stroke-width': 2, 'stroke-linejoin': 'round' }));
      badge.appendChild(svgEl('text', { x: lx + w / 2, y: ly + 23, 'text-anchor': 'middle', class: 'tw-badge-text' }, '📍' + label));
      fxLayer.appendChild(badge);
    }

    function resetMapClasses() {
      fxLayer.innerHTML = '';
      pathByName.forEach(p => p.classList.remove('tw-flash', 'tw-right', 'tw-wrong'));
      // 恢復大→小圖層順序（小縣市高亮在最上層）
      counties.slice().sort((a, b) => b._area - a._area).forEach(c => {
        const p = pathByName.get(c.name); if (p) countyLayer.appendChild(p);
      });
    }

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $modeChip.textContent = mode === 'tap'
        ? (currentTrivia ? '🧠 知識尋寶點地圖' : '👆 前半段：看名點圖')
        : '🏷️ 後半段：看圖選名';
      $score.textContent = `🗺️ 答對 ${correct} / ${totalNeeded} 題`;
    }

    function show() {
      clearTimeout(nextTimer);
      if (ended) return;
      if (battle.isHeroDead() || battle.isBossDead()) return finish();
      if (idx >= deck.length) deck = deck.concat(shuffle(counties));

      locked = false;
      $fb.innerHTML = '';
      $optsBox.innerHTML = '';
      resetMapClasses();

      current = deck[idx];
      currentTrivia = null;
      // 前半段「看名點圖」＋ 穿插 50% 地理之最／景點知識題；後半段「看圖選名」
      mode = correct < firstHalfCount ? 'tap' : 'pick';
      if (mode === 'tap' && triviaPool.length > 0 && Math.random() < 0.55) {
        if (triviaIdx >= triviaPool.length) triviaIdx = 0;
        currentTrivia = triviaPool[triviaIdx++];
        const matchCounty = counties.find(c => c.name === currentTrivia.ans);
        if (matchCounty) current = matchCounty;
      }
      updateHud();

      if (mode === 'tap') {
        $prompt.innerHTML = '';
        if (currentTrivia) {
          $prompt.append(currentTrivia.q);
        } else {
          $prompt.append('請在地圖上找出：', el('span', { class: 'tw-target-name' }, isK ? rubyWord(current.name, current.z) : current.name));
        }
        $optsBox.hidden = true;
      } else {
        $prompt.textContent = '地圖上閃爍的縣市是哪一個？';
        const p = pathByName.get(current.name);
        if (p) {
          raiseCounty(p);
          p.classList.add('tw-flash');
        }

        const others = sample(counties.filter(x => x.name !== current.name), 3);
        const options = shuffle([current, ...others]);
        $optsBox.hidden = false;
        options.forEach(o => {
          const btn = el('button', { class: 'opt tw-opt' }, isK ? rubyWord(o.name, o.z) : o.name);
          btn.addEventListener('click', () => {
            if (locked || ended) return;
            handleAnswer(o.name, btn);
          });
          // 看圖選名：朗讀縣市名只幫認字、不洩漏位置（閃爍縣市在哪仍要自己判斷）
          $optsBox.appendChild(isK ? App.withOptSpeak(btn, o.name) : btn);
        });
      }
    }

    function handleAnswer(pickedName, targetNode) {
      locked = true;
      const right = pickedName === current.name;
      const correctPath = pathByName.get(current.name);
      if (correctPath) {
        raiseCounty(correctPath);
        correctPath.classList.remove('tw-flash');
        correctPath.classList.add('tw-right');
      }

      if (mode === 'pick') {
        $optsBox.querySelectorAll('.tw-opt').forEach(b => (b.disabled = true));
        if (targetNode && targetNode.classList) targetNode.classList.add(right ? 'correct' : 'wrong');
        if (!right) {
          // Ollie 選項夾注音，textContent 會變成「南ㄋㄢˊ投…」，比對前先去掉注音符號
          const rightBtn = [...$optsBox.querySelectorAll('.tw-opt')].find(b => b.textContent.replace(/[ㄅ-ㄩˊˇˋ˙\s]/g, '').includes(current.name));
          if (rightBtn) rightBtn.classList.add('correct');
        }
      } else if (!right && targetNode) {
        raiseCounty(targetNode);
        targetNode.classList.add('tw-wrong');
      }

      if (right) {
        correct++;
        battle.hitBoss();
        twCelebrate(current);
        App.confetti(34);
      } else {
        mistakes++;
        wrong.push(current);
        battle.hitHero();
      }
      updateHud();

      // 手動按「下一站」與自動 timer 共用 goNext：先清 timer 且只准前進一次，
      // 避免手動跳題後舊 timer 又觸發、idx 多跳一格跳過一題
      let advanced = false;
      const goNext = () => {
        if (advanced) return;
        advanced = true;
        clearTimeout(nextTimer);
        if (battle.isHeroDead() || battle.isBossDead()) return finish();
        idx++;
        show();
      };
      const factText = currentTrivia ? currentTrivia.tip : current.tip;
      $fb.appendChild(el('div', { class: 'feedback ' + (right ? 'good' : 'bad') },
        right
          ? `🗺️ 答對了！這裡是「${current.name}」（${current.r}）`
          : `🔥 你點到「${pickedName}」，答案是「${current.name}」（${current.r}）`,
        el('span', { class: 'meaning' }, `✨ 小提示：${factText}`),
        el('div', { style: 'margin-top:10px' },
          el('button', { class: 'pill-btn on', onclick: goNext },
            (battle.isHeroDead() || battle.isBossDead()) ? '查看結果 ▶' : '下一站 ▶'))
      ));
      nextTimer = setTimeout(goNext, right ? 2300 : 3800);
    }

    function buildReferenceMap() {
      // 結算對照圖與主地圖共用同一套平面向量縣市圖；縣市名標籤／導引線保留（對照學習用），
      // 點擊判定與主地圖同一套 twPick（精確 polygon＋容錯＋小縣市熱區），pointerdown 立即判定。
      const labelPos = {
        '基隆市': { x: 332, y: 24,  lx: 280, ly: 41 },
        '台北市': { x: 334, y: 52,  lx: 254, ly: 50 },
        '新北市': { x: 332, y: 80,  lx: 274, ly: 72 },
        '桃園市': { x: 120, y: 48,  lx: 205, ly: 66 },
        '新竹市': { x: 76,  y: 90,  lx: 169, ly: 92 },
        '新竹縣': { x: 199, y: 112, inline: true },
        '苗栗縣': { x: 170, y: 138, inline: true },
        '台中市': { x: 166, y: 174, inline: true },
        '彰化縣': { x: 46,  y: 212, lx: 102, ly: 212 },
        '南投縣': { x: 174, y: 232, inline: true },
        '雲林縣': { x: 38,  y: 256, lx: 86,  ly: 256 },
        '嘉義市': { x: 34,  y: 286, lx: 101, ly: 287 },
        '嘉義縣': { x: 130, y: 298, inline: true },
        '台南市': { x: 32,  y: 334, lx: 84,  ly: 332 },
        '高雄市': { x: 122, y: 368, inline: true },
        '屏東縣': { x: 136, y: 446, inline: true },
        '宜蘭縣': { x: 328, y: 122, lx: 274, ly: 118 },
        '花蓮縣': { x: 238, y: 244, inline: true },
        '台東縣': { x: 266, y: 374, lx: 202, ly: 368 }
      };

      const isOllie = App.state.level === 'k';
      const $tipBox = el('div', { class: 'tw-ref-tip' },
        isOllie
          ? '🔊 點地圖上的任何縣市，就會唸出小知識喔！'
          : '👆 點地圖上的任何縣市，可以看小知識喔！');

      const refCountyLayer = svgEl('g', { class: 'tw-ref-county-layer', 'pointer-events': 'none' });
      const refGuideLayer = svgEl('g', { class: 'tw-ref-guide-layer', 'pointer-events': 'none' });
      const refLabelLayer = svgEl('g', { class: 'tw-ref-label-layer', 'pointer-events': 'none' });
      const refPathByName = new Map();
      counties.forEach(c => refCountyLayer.appendChild(svgEl('path', { d: c.d, class: 'tw-outline' })));
      counties.slice().sort((a, b) => b._area - a._area).forEach(c => {
        const p = svgEl('path', { d: c.d, class: 'tw-ref-county', 'data-name': c.name, fill: TW_COLORS[c.name] || '#93c5fd', style: 'fill:' + (TW_COLORS[c.name] || '#93c5fd') });
        refPathByName.set(c.name, p);
        refCountyLayer.appendChild(p);
      });
      // 導引線＋圓點
      counties.forEach(c => {
        const lp = labelPos[c.name];
        if (!lp || lp.inline) return;
        refGuideLayer.appendChild(svgEl('line', {
          x1: lp.lx, y1: lp.ly, x2: lp.x, y2: lp.y,
          stroke: 'rgba(226,232,240,.75)', 'stroke-width': 1.5, 'stroke-dasharray': '3,2'
        }));
        refGuideLayer.appendChild(svgEl('circle', { cx: lp.lx, cy: lp.ly, r: 2.8, fill: '#f8fafc' }));
      });
      // 清楚白邊標籤文字
      counties.forEach(c => {
        const lp = labelPos[c.name] || { x: c.cx, y: c.cy, inline: true };
        const pw = c.name.length * 15 + 12;
        refLabelLayer.appendChild(svgEl('rect', {
          x: lp.x - pw / 2, y: lp.y - 10, width: pw, height: 21, rx: 10.5, class: 'tw-ref-pill'
        }));
        refLabelLayer.appendChild(svgEl('text', {
          x: lp.x, y: lp.y + 4, 'text-anchor': 'middle', class: 'tw-ref-label'
        }, c.name));
      });

      const svg = svgEl('svg', { class: 'tw-ref-svg', viewBox: '-14 -8 388 556', preserveAspectRatio: 'xMidYMid meet', 'aria-hidden': 'true' },
        refCountyLayer, refGuideLayer, refLabelLayer);
      const $refBox = el('div', { class: 'tw-ref-map-box', 'aria-label': '台灣本島 19 縣市對照圖' });
      $refBox.appendChild(svg);
      $refBox.addEventListener('pointerdown', e => {
        e.preventDefault();
        const pt = twPointFromEvent($refBox, e);
        if (!pt) return;
        const hit = twPick(pt.x, pt.y);
        if (!hit) return;
        const c = hit.county;
        refPathByName.forEach(p => p.classList.remove('active'));
        const p = refPathByName.get(c.name);
        if (p) { refCountyLayer.appendChild(p); p.classList.add('active'); }
        $tipBox.textContent = `${isOllie ? '🔊 ' : '📍 '}${c.name}（${c.r}）：${c.tip}`;
        if (isOllie && App.speak) App.speak(`${c.name}，${c.r}。${c.tip}`);
      }, { passive: false });


      return el('div', { class: 'tw-ref-box' },
        el('div', { class: 'tw-ref-title' }, '🗺️ 台灣本島 19 縣市對照圖'),
        el('div', { class: 'tw-ref-map-wrap' }, $refBox),
        $tipBox
      );
    }

    function finish() {
      clearTimeout(nextTimer);
      ended = true;
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `被 LV.${monster.tier} ${monster.zh} 打敗了！` }
        : { emoji: '🏆', title: `環島小達人！打倒 LV.${monster.tier} ${monster.zh}！` };
      let modal = null;
      const extraChildren = [];
      if (wrong.length > 0) {
        const list = el('div', { class: 'review-list' },
          wrong.map(item =>
            el('div', { class: 'review-item' },
              el('div', { class: 'review-head' },
                el('span', { class: 'review-word' }, `${item.name}（${item.r}）`),
                window.speechSynthesis ? el('button', {
                  class: 'review-speak', 'aria-label': '朗讀',
                  onclick: () => App.speak(item.name + '。' + item.tip)
                }, '🔊') : null
              ),
              el('div', { class: 'review-meaning' }, item.tip)
            )
          )
        );
        modal = el('div', { class: 'modal-backdrop' },
          el('div', { class: 'modal-box', onclick: (e) => e.stopPropagation() },
            el('h3', { class: 'modal-title' }, `🗺️ 答錯縣市小複習（${wrong.length} 題）`),
            list,
            el('button', { class: 'action-btn c-green', onclick: () => { modal.hidden = true; } }, '👍 我看完了')
          )
        );
        modal.addEventListener('click', () => { modal.hidden = true; });
        extraChildren.push(
          el('div', { style: 'margin-bottom:14px' },
            el('button', { class: 'pill-btn on', onclick: () => { modal.hidden = false; } }, `📖 查看答錯的 ${wrong.length} 個縣市小提示`)
          )
        );
      }
      // 無論勝負，結算畫面都附上標示清楚的完整台灣地圖（與主地圖同一套平面向量圖）
      extraChildren.push(buildReferenceMap());
      const extra = el('div', { style: 'margin-bottom:16px' }, ...extraChildren);
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `答對 ${correct} / ${totalNeeded} 題（失誤 ${mistakes} 次・剩餘 ${battle.heroHp()} ❤️）`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: startTaiwanMap, extra, modal
      });
    }

    const $card = el('div', { class: 'question-card tw-card' },
      App.speakBtn(() => mode === 'tap'
        ? (currentTrivia ? currentTrivia.q : `請在地圖上找出 ${current.name}`)
        : '地圖上閃爍的縣市是哪一個？'),
      $prompt,
      el('div', { class: 'tw-map-wrap' }, $mapBox)
    );

    App.setScreen([
      el('div', { class: 'hud' }, $progress, $modeChip, $score),
      battle.el,
      $card,
      $optsBox,
      $fb
    ], { title: `${App.levelTitle()}｜台灣縣市點點名` });

    App.onCleanup(() => clearTimeout(nextTimer));
    show();
  }

  /* ==================== 3. 小新生活問答（招牌笑容 vs 懷疑表情） ==================== */
  function shinchanSvg(mood = 'normal') {
    return window.svg3dImg(mood === 'smile' ? 'shin-happy' : mood === 'doubt' ? 'shin-doubt' : mood === 'sad' ? 'shin-sad' : 'shin-normal', 'shin-3d');
  }

  const SHIN_GOOD = ['哇～你超聰明的啦！', '動感超人給你按讚！', '喔喔喔～答對了耶！', '嘿嘿～不愧是天才！'];
  const SHIN_BAD  = ['欸～你確定嗎？', '真的假的啦…再想一下！', '動腦筋想一想嘛～', '唔…我有點懷疑喔！'];

  function startShinchanQuiz() {
    const level = App.state.level;
    const allItems = window.SHINCHAN_QUIZ || [];
    const maxLv = level === 'k' ? 1 : (level === 'g12' ? 2 : 3);
    const primary = allItems.filter(it => it.lv === maxLv);
    const pool = primary.length ? primary : allItems;
    let deck = App.smartShuffle('shinchan', pool);
    let idx = 0, correct = 0, mistakes = 0, ended = false, locked = false, nextTimer = null;
    const wrong = [];
    const shinHistory = [];

    const battle = App.createBattle();
    const monster = battle.monster();
    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $body = el('div');

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $score.textContent = `🖍️ 答對 ${correct} / ${battle.bossMaxHp()} 題`;
    }

    function show() {
      clearTimeout(nextTimer);
      if (battle.isHeroDead() || battle.isBossDead()) return finish();
      if (idx >= deck.length) deck = deck.concat(shuffle(pool));
      locked = false;
      updateHud();
      $body.innerHTML = '';

      const item = deck[idx];
      const rightText = item.opts[item.a];
      let histEntry = shinHistory.find(h => h.q === item.q);
      if (!histEntry) {
        histEntry = { q: item.q, ans: rightText, tip: item.tip || '', wrong: false };
        shinHistory.push(histEntry);
      }
      const options = shuffle(item.opts.slice());

    const isK = level === 'k';
    // 注音字典：量詞 zyK ＋ 小新 lv1 題庫補字（data-shinchan.js）＋ 本遊戲額外字，
    // 合併後大班題目／選項／解析（tip）出現的字全都有注音，不再有裸字
    const shinZyMap = Object.assign({}, (window.MEASURE_DATA && window.MEASURE_DATA.zyK) || {}, window.SHINCHAN_ZY_K || {}, {
      '虹':'ㄏㄨㄥˊ','顏':'ㄧㄢˊ','樣':'ㄧㄤˋ','東':'ㄉㄨㄥ','烏':'ㄨ','龜':'ㄍㄨㄟ','鯊':'ㄕㄚ','怎':'ㄗㄣˇ',
      '麼':'ㄇㄜ˙','辦':'ㄅㄢˋ','等':'ㄉㄥˇ','衝':'ㄔㄨㄥ','躺':'ㄊㄤˇ','覺':'ㄐㄧㄠˋ','圈':'ㄑㄩㄢ','什':'ㄕㄣˊ',
      '步':'ㄅㄨˋ','鏡':'ㄐㄧㄥˋ','泳':'ㄩㄥˇ','汪':'ㄨㄤ','羊':'ㄧㄤˊ','慣':'ㄍㄨㄢˋ','先':'ㄒㄧㄢ','半':'ㄅㄢˋ',
      '猴':'ㄏㄡˊ','應':'ㄧㄥ','該':'ㄍㄞ','身':'ㄕㄣ','體':'ㄊㄧˇ','部':'ㄅㄨˋ','位':'ㄨㄟˋ','聞':'ㄨㄣˊ',
      '味':'ㄨㄟˋ','膝':'ㄒㄧ','舌':'ㄕㄜˊ','肘':'ㄓㄡˇ','趾':'ㄓˇ','交':'ㄐㄧㄠ','垃':'ㄌㄜˋ','圾':'ㄙㄜˋ',
      '丟':'ㄉㄧㄡ','底':'ㄉㄧˇ','成':'ㄔㄥˊ','棉':'ㄇㄧㄢˊ','蔬':'ㄕㄨ','季':'ㄐㄧˋ','尾':'ㄨㄟˇ','期':'ㄑㄧˊ',
      '嚏':'ㄊㄧˋ','帕':'ㄆㄚˋ','聲':'ㄕㄥ','尖':'ㄐㄧㄢ','繼':'ㄐㄧˋ','續':'ㄒㄩˋ','形':'ㄒㄧㄥˊ','狀':'ㄓㄨㄤˋ',
      '掰':'ㄅㄞ','特':'ㄊㄜˋ','企':'ㄑㄧˋ','鵝':'ㄜˊ','無':'ㄨˊ','飲':'ㄧㄣˇ','料':'ㄌㄧㄠˋ','寶':'ㄅㄠˇ',
      '處':'ㄔㄨˇ','理':'ㄌㄧˇ','資':'ㄗ','源':'ㄩㄢˊ','回':'ㄏㄨㄟˊ','隨':'ㄙㄨㄟˊ','藏':'ㄘㄤˊ','使':'ㄕˇ',
      '注':'ㄓㄨˋ','意':'ㄧˋ','亂':'ㄌㄨㄢˋ','尺':'ㄔˇ','月':'ㄩㄝˋ','箏':'ㄓㄥ','如':'ㄖㄨˊ','弄':'ㄋㄨㄥˋ',
      '躲':'ㄉㄨㄛˇ','竹':'ㄓㄨˊ','鷹':'ㄧㄥ'
    });
    function renderShinText(str) {
      if (!isK) return document.createTextNode(str);
      const frag = document.createDocumentFragment();
      for (const ch of [...str]) {
        const zy = shinZyMap[ch];
        frag.appendChild(zy ? rubyChar(ch, zy) : document.createTextNode(ch));
      }
      return frag;
    }

      const $avatar = el('div', { class: 'shin-avatar', html: shinchanSvg('normal') });
      const $say = el('div', { class: 'shin-say' }, renderShinText('動動腦，選一個正確答案吧！'));
      const $qText = el('div', { class: isK ? 'shin-q-text is-k' : 'shin-q-text' }, renderShinText(item.q));
      const $fb = el('div');

      const $stage = el('div', { class: 'shin-card' },
        el('div', { class: 'shin-top' },
          $avatar,
          el('div', { class: 'shin-bubble-wrap' },
            $say,
            el('div', { class: 'shin-q-row' },
              $qText,
              App.speakBtn(() => item.q)
            )
          )
        )
      );

      const $opts = el('div', { class: 'shin-opts' });
      options.forEach(optText => {
        const btn = el('button', { class: isK ? 'shin-opt-btn is-k' : 'shin-opt-btn', 'data-lens-wrong': optText !== rightText ? '1' : '0' }, renderShinText(optText));
        btn.addEventListener('click', () => {
          if (locked || ended || btn.disabled) return;
          if (optText === rightText) {
            locked = true;
            correct++;
            btn.classList.add('right');
            $opts.querySelectorAll('.shin-opt-btn').forEach(b => (b.disabled = true));
            $avatar.innerHTML = shinchanSvg('smile');
            $avatar.classList.remove('doubt-anim');
            $avatar.classList.add('smile-anim');
            const cheerTxt = SHIN_GOOD[rand(0, SHIN_GOOD.length - 1)];
            $say.innerHTML = '';
            $say.appendChild(renderShinText(cheerTxt));
            $say.className = 'shin-say good';
            battle.hitBoss();
            App.confetti(28);
            updateHud();

            const isDone = battle.isHeroDead() || battle.isBossDead();
            const goNext = () => {
              clearTimeout(nextTimer);
              if (isDone) return finish();
              idx++;
              show();
            };
            $fb.innerHTML = '';
            $fb.appendChild(el('div', { class: 'feedback good typo-result-box' },
              el('div', { class: 'typo-result-head' }, renderShinText(`😄 ${cheerTxt} 答案是「${rightText}」`)),
              item.tip ? el('div', { class: 'typo-note' }, renderShinText(`💡 ${item.tip}`)) : null
            ));
            nextTimer = setTimeout(goNext, 1300);
          } else {
            mistakes++;
            btn.classList.add('wrong');
            btn.disabled = true;
            if (!wrong.some(w => w.q === item.q)) wrong.push(item);
            if (histEntry) histEntry.wrong = true;
            $avatar.innerHTML = shinchanSvg('doubt');
            $avatar.classList.remove('smile-anim');
            void $avatar.offsetWidth;
            $avatar.classList.add('doubt-anim');
            const doubtTxt = SHIN_BAD[rand(0, SHIN_BAD.length - 1)];
            $say.innerHTML = '';
            $say.appendChild(renderShinText(doubtTxt));
            $say.className = 'shin-say bad';
            battle.hitHero();
            updateHud();

            $fb.innerHTML = '';
            $fb.appendChild(el('div', { class: 'feedback bad' },
              renderShinText(`😒 ${doubtTxt} 被 ${monster.zh} 咬一口 (-${battle.bossAtk()} ❤️)`)));

            if (battle.isHeroDead()) {
              locked = true;
              nextTimer = setTimeout(finish, 1100);
            }
          }
        });
        if (isK && window.speechSynthesis) {
          const $row = el('div', { class: 'shin-opt-row' },
            btn,
            el('button', {
              type: 'button',
              class: 'shin-opt-speak',
              'aria-label': `朗讀 ${optText}`,
              onclick: (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (App.speak) App.speak(optText);
              }
            }, '🔊')
          );
          $opts.appendChild($row);
        } else {
          $opts.appendChild(btn);
        }
      });

      $body.append($stage, $opts, $fb);
      // 大班自動朗讀題目，幫助閱讀
      if (level === 'k' && App.speak) App.speak(item.q);
    }

    function finish() {
      ended = true;
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `被 LV.${monster.tier} ${monster.zh} 打敗了！` }
        : { emoji: '🏆', title: `小新生活王！打倒 LV.${monster.tier} ${monster.zh}！` };
      const { extra, modal } = App.buildQuizReview(shinHistory, '🖍️ 小新生活問答解析');
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `答對 ${correct} / ${battle.bossMaxHp()} 題（失誤 ${mistakes} 次・剩餘 ${battle.heroHp()} ❤️）`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: startShinchanQuiz, extra, modal
      });
    }

    App.setScreen([el('div', { class: 'hud' }, $progress, $score), battle.el, $body],
      { title: `${App.levelTitle()}｜小新生活問答` });
    App.onCleanup(() => clearTimeout(nextTimer));
    show();
  }

  /* ==================== 4. 量詞大考驗（Ollie / 珊珊，6 選 1） ==================== */
  function startMeasureQuiz() {
    const level = App.state.level;
    const isK = level === 'k';
    const data = window.MEASURE_DATA || { k: [], g12: [], poolK: [], poolG12: [], zyK: {}, zyHard: {} };
    const bank = isK ? data.k : data.g12;
    const pool = isK ? data.poolK : data.poolG12;
    const zyMap = isK ? data.zyK : data.zyHard;

    const battle = App.createBattle();
    const monster = battle.monster();
    const queue = App.smartShuffle('measure', bank);
    let idx = 0, correct = 0, mistakes = 0, ended = false, locked = false, nextTimer = null;
    const wrong = [];
    const mwHistory = [];

    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $body = el('div');

    function updateHud() {
      $progress.textContent = `量詞大考驗（${isK ? '大班注音' : '低年級進階'}）｜剩餘怪獸血量：${battle.bossHp()} / ${battle.bossMaxHp()}`;
      $score.textContent = `答對 ${correct}｜失誤 ${mistakes}`;
    }

    function renderTextWithZy(str) {
      const frag = document.createDocumentFragment();
      for (const ch of [...str]) {
        const zy = zyMap[ch];
        frag.appendChild(zy ? rubyChar(ch, zy) : document.createTextNode(ch));
      }
      return frag;
    }

    function buildOptions(item) {
      const [ans, , avoid = []] = item;
      const blocked = new Set([ans, ...avoid]);
      const candidates = shuffle(pool.filter(mw => !blocked.has(mw)));
      const distractors = [];
      for (const mw of candidates) {
        if (distractors.length >= 5) break;
        if (!distractors.includes(mw)) distractors.push(mw);
      }
      return shuffle([ans, ...distractors]);
    }

    function show() {
      clearTimeout(nextTimer);
      if (battle.isHeroDead() || battle.isBossDead()) return finish();
      locked = false;
      updateHud();
      $body.innerHTML = '';

      const item = queue[idx % queue.length];
      const [ans, sentence, , tip] = item;
      const [pre, post = ''] = sentence.split('＿');
      const fullSentence = sentence.replace('＿', ans);
      const speakQuestion = sentence.replace('＿', '什麼');
      let mwHistEntry = mwHistory.find(h => h.q === sentence);
      if (!mwHistEntry) {
        mwHistEntry = { q: sentence, ans: `【${ans}】（${fullSentence}）`, tip: tip || '', wrong: false };
        mwHistory.push(mwHistEntry);
      }
      const options = buildOptions(item);

      const $slot = el('span', { class: 'mw-slot' }, '？');
      const $sent = el('div', { class: isK ? 'mw-sentence is-k' : 'mw-sentence' },
        renderTextWithZy(pre),
        $slot,
        renderTextWithZy(post)
      );

      const $banner = el('div', { class: 'text3d-banner', html: window.svg3dImg ? window.svg3dImg('measure-bg', 'text3d-bg-img') + window.svg3dImg('measure-basket', 'text3d-prop-img right') : '' });
      const $card = el('div', { class: 'mw-card measure-3d-card' },
        el('div', { class: 'mw-badge' }, isK ? '📏 請選出正確的量詞（6 選 1）' : '📏 判斷正確的數量用詞（6 選 1）'),
        el('div', { class: 'mw-q-row' },
          $sent,
          App.speakBtn(() => speakQuestion)
        )
      );

      const $fb = el('div');
      const $opts = el('div', { class: 'mw-opts' });

      options.forEach(mw => {
        const zy = zyMap[mw];
        const btn = el('button', { class: isK ? 'mw-opt-btn is-k' : 'mw-opt-btn', 'data-lens-wrong': mw !== ans ? '1' : '0' },
          zy ? rubyChar(mw, zy) : mw
        );
        btn.addEventListener('click', () => {
          if (locked || ended || btn.disabled) return;
          if (mw === ans) {
            locked = true;
            correct++;
            btn.classList.add('right');
            $opts.querySelectorAll('.mw-opt-btn').forEach(b => (b.disabled = true));
            $slot.className = 'mw-slot filled';
            $slot.innerHTML = '';
            $slot.appendChild(zyMap[ans] ? rubyChar(ans, zyMap[ans]) : document.createTextNode(ans));
            battle.hitBoss();
            App.confetti(24);
            updateHud();

            const isDone = battle.isHeroDead() || battle.isBossDead();
            const goNext = () => {
              clearTimeout(nextTimer);
              if (isDone) return finish();
              idx++;
              show();
            };

            $fb.innerHTML = '';
            $fb.appendChild(el('div', { class: 'feedback good typo-result-box' },
              el('div', { class: 'typo-result-head' }, `🎉 答對了！正確答案是「${ans}」`),
              el('div', { class: 'typo-note' }, `💡 ${fullSentence}（${tip}）`)
            ));
            nextTimer = setTimeout(goNext, 1100);
          } else {
            mistakes++;
            btn.classList.add('wrong');
            btn.disabled = true;
            if (!wrong.some(w => w[1] === sentence)) wrong.push(item);
            if (mwHistEntry) mwHistEntry.wrong = true;
            battle.hitHero();
            updateHud();

            $fb.innerHTML = '';
            $fb.appendChild(el('div', { class: 'feedback bad' },
              `😅 「${mw}」不太適合喔，再想想看！被 ${monster.zh} 咬一口 (-${battle.bossAtk()} ❤️)`));

            if (battle.isHeroDead()) {
              locked = true;
              nextTimer = setTimeout(finish, 1100);
            }
          }
        });
        // Ollie：量詞選項加朗讀（題目唸的是「什麼」不含答案，聽選項是認字、仍要自己判斷搭配）
        $opts.appendChild(isK ? App.withOptSpeak(btn, mw) : btn);
      });

      $body.append($banner, $card, $opts, $fb);
      if (isK && App.speak) App.speak(speakQuestion);
    }

    function finish() {
      ended = true;
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `被 LV.${monster.tier} ${monster.zh} 打敗了！` }
        : { emoji: '🏆', title: `量詞小達人！打倒 LV.${monster.tier} ${monster.zh}！` };
      const { extra, modal } = App.buildQuizReview(mwHistory, '📏 量詞大考驗解析');
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `答對 ${correct} / ${battle.bossMaxHp()} 題（失誤 ${mistakes} 次・剩餘 ${battle.heroHp()} ❤️）`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: startMeasureQuiz, extra, modal
      });
    }

    App.setScreen([el('div', { class: 'hud' }, $progress, $score), battle.el, $body],
      { title: `${App.levelTitle()}｜量詞大考驗` });
    App.onCleanup(() => clearTimeout(nextTimer));
    show();
  }

  /* ==================== 5. 磁鐵接物大挑戰（同極相斥・異極相吸） ==================== */
  function startMagnetGame() {
    const level = App.state.level;
    const battle = App.createBattle();
    const monster = battle.monster();
    const CW = 440, CH = 500;
    const MAGNET_X = CW / 2;
    const MAGNET_Y = CH - 62;
    const SENSE_Y = 235;
    const HIT_Y = MAGNET_Y - 34;

    // 3D 素材 key（好物縮減為已註冊的 8 種）；emoji 僅作素材未載入時的保底與飄字
    const GOOD_ITEMS = ['magnet-apple', 'magnet-strawberry', 'magnet-banana', 'magnet-pizza',
      'magnet-donut', 'magnet-icecream', 'magnet-burger', 'magnet-watermelon'];
    const BAD_ITEMS = ['magnet-bomb', 'magnet-firecracker', 'magnet-scorpion',
      'magnet-rock', 'magnet-poop', 'magnet-cactus'];
    const MAGNET_EMOJI = {
      'magnet-apple': '🍎', 'magnet-strawberry': '🍓', 'magnet-banana': '🍌', 'magnet-pizza': '🍕',
      'magnet-donut': '🍩', 'magnet-icecream': '🍦', 'magnet-burger': '🍔', 'magnet-watermelon': '🍉',
      'magnet-bomb': '💣', 'magnet-firecracker': '🧨', 'magnet-scorpion': '🦂',
      'magnet-rock': '🪨', 'magnet-poop': '💩', 'magnet-cactus': '🌵'
    };
    // 先觸發 chunk 載入，載入前各繪製處保留原本的保底畫法
    if (window.svg3dImage) ['magnet-bg', 'magnet-bar', ...GOOD_ITEMS, ...BAD_ITEMS]
      .forEach(k => window.svg3dImage(k));

    let correct = 0, mistakes = 0, ended = false;
    let playerTop = 'N'; // 玩家磁鐵朝上的那一極：'N'（紅）或 'S'（藍）
    let flipAnim = 0;
    let items = []; // { id, key, emoji, isGood, botPole, x, y, vy, state:'fall'|'repel', rot, phase }
    let sparks = [];
    let pops = [];
    let spawnTimer = 0.25;
    let nextId = 1;
    let hurtFlash = 0;
    let lastTime = performance.now();
    let rafId = null;

    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $canvas = el('canvas', { class: 'mag-canvas', width: CW, height: CH });
    const ctx = $canvas.getContext('2d');
    const $stage = el('div', { class: 'mag-stage' }, $canvas);
    const $flipBtn = el('button', { type: 'button', class: 'mag-flip-btn pole-N' });
    const $tip = el('div', { class: 'trench-tip' }, '🧲 異極相吸（接食物）、同極相斥（彈飛炸彈／石頭／鞭炮等壞東西）！只對最近的那一顆起作用喔！');

    function syncFlipBtn() {
      $flipBtn.className = `mag-flip-btn pole-${playerTop}`;
      $flipBtn.innerHTML = playerTop === 'N'
        ? '🔄 翻轉磁鐵（目前：<span class="pole-pill n">N 極朝上</span>）'
        : '🔄 翻轉磁鐵（目前：<span class="pole-pill s">S 極朝上</span>）';
    }

    function flipMagnet() {
      if (ended) return;
      playerTop = playerTop === 'N' ? 'S' : 'N';
      flipAnim = 1;
      App.sfx('flip');
      syncFlipBtn();
    }

    $flipBtn.addEventListener('click', flipMagnet);
    $canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      flipMagnet();
    });

    function onKeyDown(e) {
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        flipMagnet();
      }
    }
    window.addEventListener('keydown', onKeyDown);

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $score.textContent = `🧲 成功 ${correct} / ${battle.bossMaxHp()}（失誤 ${mistakes}）`;
    }

    function baseSpeed() {
      if (level === 'k') return 62 + monster.tier * 6;
      if (level === 'g12') return 74 + monster.tier * 8;
      return 88 + monster.tier * 10;
    }

    function spawnItem() {
      const isGood = Math.random() < 0.52;
      const pool = isGood ? GOOD_ITEMS : BAD_ITEMS;
      const key = pool[rand(0, pool.length - 1)];
      const botPole = Math.random() < 0.5 ? 'N' : 'S';
      items.push({
        id: nextId++,
        key,
        emoji: MAGNET_EMOJI[key] || '❓',
        isGood,
        botPole,
        x: MAGNET_X + (Math.random() - 0.5) * 32,
        y: -36,
        vy: baseSpeed() * (0.94 + Math.random() * 0.14),
        state: 'fall',
        rot: 0,
        phase: Math.random() * Math.PI * 2
      });
    }

    function getClosest() {
      const falling = items.filter(it => it.state === 'fall');
      if (!falling.length) return null;
      return falling.reduce((best, it) => (it.y > best.y ? it : best), falling[0]);
    }

    function spawnSparks(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * 170;
        sparks.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 3 + Math.random() * 4.5, color, alpha: 1 });
      }
    }

    function drawBarMagnet(cx, cy, topPole, scale = 1, isPlayer = false) {
      const w = (isPlayer ? 92 : 42) * scale;
      const h = (isPlayer ? 56 : 36) * scale;
      const halfH = h / 2;
      const topColor = topPole === 'N' ? '#ef4444' : '#2563eb';
      const botColor = topPole === 'N' ? '#2563eb' : '#ef4444';
      const botPole = topPole === 'N' ? 'S' : 'N';

      ctx.save();
      ctx.translate(cx, cy);
      if (isPlayer && flipAnim > 0) {
        const sy = Math.cos(flipAnim * Math.PI * 0.5);
        ctx.scale(1 + flipAnim * 0.12, Math.max(0.2, Math.abs(sy)));
      }
      // 3D 條形磁鐵（素材本身紅上藍下、無字）：N 朝上直接畫，S 朝上垂直翻轉
      const barImg = window.svg3dImage && window.svg3dImage('magnet-bar');
      if (barImg) {
        ctx.save();
        if (topPole === 'S') ctx.scale(1, -1);
        ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
        // 依高度等比（不拉伸），紅/藍半區與 N/S 疊字位置才對得齊
        const bw = h * barImg.naturalWidth / barImg.naturalHeight;
        ctx.drawImage(barImg, -bw / 2, -halfH, bw, h);
        ctx.restore();
      } else {
        // 保底：上半／下半色塊
        ctx.fillStyle = topColor;
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = isPlayer ? 3.5 : 2.2;
        ctx.beginPath(); ctx.roundRect(-w / 2, -halfH, w, halfH, [8, 8, 0, 0]); ctx.fill(); ctx.stroke();
        ctx.fillStyle = botColor;
        ctx.beginPath(); ctx.roundRect(-w / 2, 0, w, halfH, [0, 0, 8, 8]); ctx.fill(); ctx.stroke();
      }
      // N/S 文字疊在圖上（深色描邊確保在 3D 圖上也讀得清）
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.round((isPlayer ? 22 : 14) * scale)}px "Noto Sans TC", sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(15, 23, 42, 0.6)';
      ctx.strokeText(topPole, 0, -halfH / 2 + 1);
      ctx.fillText(topPole, 0, -halfH / 2 + 1);
      ctx.strokeText(botPole, 0, halfH / 2 + 1);
      ctx.fillText(botPole, 0, halfH / 2 + 1);
      ctx.restore();
    }

    function drawFieldLines(target, isAttract, now) {
      const pulse = 0.55 + Math.sin(now * 0.015) * 0.35;
      ctx.save();
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = isAttract
        ? `rgba(56, 189, 248, ${pulse})`
        : `rgba(248, 113, 113, ${pulse})`;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = isAttract ? (now * 0.09) : -(now * 0.11);
      [-28, 0, 28].forEach(dx => {
        ctx.beginPath();
        ctx.moveTo(MAGNET_X + dx, MAGNET_Y - 30);
        ctx.quadraticCurveTo(MAGNET_X + dx * 1.45, (MAGNET_Y + target.y) / 2, target.x + dx * 0.5, target.y + 18);
        ctx.stroke();
      });
      ctx.setLineDash([]);

      // 顯示感應文字徽章
      const label = isAttract ? '🧲 吸引中！' : '💨 排斥中！';
      ctx.fillStyle = isAttract ? '#0284c7' : '#dc2626';
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(CW - 116, MAGNET_Y - 20, 102, 30, 999);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 14px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, CW - 65, MAGNET_Y - 5);
      ctx.restore();
    }

    function drawScene(now) {
      // 3D 直式背景圖（cover 裁切鋪滿）；未載入時用原本漸層保底
      const bgImg = window.svg3dImage && window.svg3dImage('magnet-bg');
      if (bgImg) {
        const s = Math.max(CW / bgImg.naturalWidth, CH / bgImg.naturalHeight);
        const bw = bgImg.naturalWidth * s, bh = bgImg.naturalHeight * s;
        ctx.drawImage(bgImg, (CW - bw) / 2, (CH - bh) / 2, bw, bh);
        const shade = ctx.createLinearGradient(0, 0, 0, CH);
        shade.addColorStop(0, 'rgba(5,8,28,0.20)');
        shade.addColorStop(0.4, 'rgba(5,8,28,0)');
        shade.addColorStop(1, 'rgba(5,8,28,0.24)');
        ctx.fillStyle = shade;
        ctx.fillRect(0, 0, CW, CH);
      } else {
        const bg = ctx.createLinearGradient(0, 0, 0, CH);
        bg.addColorStop(0, '#0f172a');
        bg.addColorStop(0.45, '#1e3a8a');
        bg.addColorStop(1, '#334155');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, CW, CH);
      }

      // 磁場感應區提示帶
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.fillRect(0, SENSE_Y, CW, MAGNET_Y - SENSE_Y - 28);
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.35)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath(); ctx.moveTo(0, SENSE_Y); ctx.lineTo(CW, SENSE_Y); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(253, 224, 71, 0.9)';
      ctx.font = '900 12px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'left';
      ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
      ctx.strokeText('⚡ 磁力感應線（只對最近一顆起作用）', 10, SENSE_Y - 7);
      ctx.fillText('⚡ 磁力感應線（只對最近一顆起作用）', 10, SENSE_Y - 7);

      const closest = getClosest();
      if (closest && closest.y >= SENSE_Y - 25) {
        const isAttract = closest.botPole !== playerTop;
        drawFieldLines(closest, isAttract, now);
      }

      // 掉落物品＋下方綁定的雙色磁鐵
      items.forEach(it => {
        const isTarget = closest && it.id === closest.id;
        ctx.save();
        ctx.translate(it.x, it.y);
        if (it.state === 'repel') ctx.rotate(it.rot);

        if (isTarget) {
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 3.2;
          ctx.setLineDash([6, 4]);
          ctx.beginPath(); ctx.ellipse(0, 4, 42, 48, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
        }

        // 物品圖示：3D 圖（等比塞進 58×58，中心在 (0,-18)）；未載入用 emoji 保底
        const itemImg = window.svg3dImage && window.svg3dImage(it.key);
        if (itemImg) {
          const s = Math.min(58 / itemImg.naturalWidth, 58 / itemImg.naturalHeight);
          const iw = itemImg.naturalWidth * s, ih = itemImg.naturalHeight * s;
          ctx.save();
          ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
          ctx.drawImage(itemImg, -iw / 2, -18 - ih / 2, iw, ih);
          ctx.restore();
        } else {
          ctx.font = '44px sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(it.emoji, 0, -18);
        }

        // 下方綁的磁鐵（注意：傳入 topPole 是 botPole 的相反極，讓朝下那一極清楚顯示！）
        const itemTopPole = it.botPole === 'N' ? 'S' : 'N';
        drawBarMagnet(0, 22, itemTopPole, 1, false);
        ctx.restore();
      });

      // 玩家底部大磁鐵
      drawBarMagnet(MAGNET_X, MAGNET_Y, playerTop, 1, true);

      // 底座
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.roundRect(MAGNET_X - 72, MAGNET_Y + 30, 144, 14, 7); ctx.fill();

      // 火花與飄字
      sparks.forEach(s => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, s.alpha);
        ctx.fillStyle = s.color;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });
      pops.forEach(p => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.font = '900 22px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4; ctx.strokeStyle = '#0f172a';
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      });

      if (hurtFlash > 0) {
        ctx.fillStyle = `rgba(239,68,68,${hurtFlash * 0.7})`;
        ctx.fillRect(0, 0, CW, CH);
      }
    }

    function loop(now) {
      if (ended) return;
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      if (flipAnim > 0) flipAnim = Math.max(0, flipAnim - dt * 5.5);
      if (hurtFlash > 0) hurtFlash = Math.max(0, hurtFlash - dt);

      // 生成物品（錯開距離，最多同時 3 顆）
      const falling = items.filter(it => it.state === 'fall');
      const topClear = falling.every(it => it.y > 145);
      spawnTimer -= dt;
      if (spawnTimer <= 0 && falling.length < 3 && topClear) {
        spawnItem();
        spawnTimer = Math.max(1.5, 2.5 - monster.tier * 0.14);
      }

      const closest = getClosest();
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        if (it.state === 'repel') {
          it.y += it.vy * dt;
          it.rot += dt * 9;
          if (it.y < -80) items.splice(i, 1);
          continue;
        }

        const isClosest = closest && it.id === closest.id;
        const inZone = isClosest && it.y >= SENSE_Y;
        const isAttract = it.botPole !== playerTop;

        if (inZone && !isAttract && it.y >= HIT_Y - 56) {
          // 同極相斥！彈飛出去！
          it.state = 'repel';
          it.vy = -520;
          if (!it.isGood) {
            correct++;
            App.sfx('good');
            App.confetti(20);
            spawnSparks(it.x, it.y + 18, '#38bdf8', 16);
            pops.push({ x: it.x, y: it.y - 16, text: '💨 漂亮彈飛！', color: '#67e8f9', alpha: 1 });
            battle.hitBoss();
          } else {
            spawnSparks(it.x, it.y + 18, '#fde047', 10);
            pops.push({ x: it.x, y: it.y - 16, text: '😅 食物飛走了！', color: '#fde047', alpha: 1 });
          }
          updateHud();
          if (battle.isBossDead()) return finish();
          continue;
        }

        const curVy = (inZone && isAttract) ? it.vy * 1.45 : it.vy;
        it.y += curVy * dt;

        if (it.y >= HIT_Y) {
          items.splice(i, 1);
          if (it.isGood) {
            correct++;
            App.sfx('good');
            App.confetti(20);
            spawnSparks(it.x, HIT_Y, '#4ade80', 18);
            pops.push({ x: it.x, y: HIT_Y - 26, text: '🧲 吸到了！', color: '#86efac', alpha: 1 });
            battle.hitBoss();
          } else {
            mistakes++;
            hurtFlash = 0.35;
            App.sfx('bad');
            spawnSparks(it.x, HIT_Y, '#ef4444', 18);
            pops.push({ x: it.x, y: HIT_Y - 26, text: `💥 吸到${it.emoji}！`, color: '#f87171', alpha: 1 });
            battle.hitHero();
          }
          updateHud();
          if (battle.isHeroDead() || battle.isBossDead()) return finish();
        }
      }

      sparks.forEach(s => { s.x += s.vx * dt; s.y += s.vy * dt; s.alpha -= dt * 2.1; });
      sparks = sparks.filter(s => s.alpha > 0);
      pops.forEach(p => { p.y -= 40 * dt; p.alpha -= dt * 1.3; });
      pops = pops.filter(p => p.alpha > 0);

      drawScene(now);
      if (!ended) rafId = requestAnimationFrame(loop);
    }

    function finish() {
      if (ended) return;
      ended = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `被 LV.${monster.tier} ${monster.zh} 炸飛了！` }
        : { emoji: '🏆', title: `磁鐵大師！打倒 LV.${monster.tier} ${monster.zh}！` };
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `成功 ${correct} / ${battle.bossMaxHp()} 次（失誤 ${mistakes} 次・剩餘 ${battle.heroHp()} ❤️）`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: startMagnetGame
      });
    }

    syncFlipBtn();
    updateHud();
    spawnItem();
    App.setScreen([
      el('div', { class: 'hud' }, $progress, $score),
      battle.el,
      $stage,
      $flipBtn,
      $tip
    ], { title: `${App.levelTitle()}｜磁鐵接物大挑戰` });
    App.onCleanup(() => {
      ended = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
    });
    lastTime = performance.now();
    rafId = requestAnimationFrame(loop);
  }


  /* ==================== 6. 小小老闆找錢 ==================== */
  // 玩家統一是小老闆：收錢題把收到的錢放進收銀台；找零題從收銀機拿錢放進找零盤。
  // Ollie：100 以內數硬幣（20 以內 1 元逐一點數；20 以上只以 10 為單位）
  // 珊珊：認面額湊錢／找零；含「沒有 50 元硬幣、只能用小零錢找」題
  // Vic：10000 以內多件合計、打折、買二送一、湊整數付款、沒百鈔找零、最少張數獎勵
  // 錢包面額無限量（不顯示庫存）；只有缺面額題停用該面額（珊珊 50 元、Vic 100 元）。
  // 付款合理性：只用台灣常用面額 1000/500/100/50/10/5/1，不出現 200 元；
  // 客人付最接近的整鈔／整數（珊珊一般找零總價<50 付 50、50～100 付 100，缺 50 題付 100；
  // Vic 進位到下一個 500，如 3xx 付 500、6xx 付 1000、2,390 付 2,500），
  // 不給遠超總價又不湊整的金額（如買 78 元付 200 元）。
  // 答案不洩漏：找零題題目／標籤／朗讀只給總價（珊珊）與客人付的錢，不寫找多少；
  // Vic 連總價都不給，只給單價×數量、優惠條件與付款金額，總價與找零都自己算，
  // 結算解析才列完整計算過程。收錢題總價是數錢目標，可以給。
  const SHOP_DENOMS = {
    k: [10, 1],
    g12: [50, 10, 5, 1],
    g3: [1000, 500, 100, 50, 10, 5, 1]
  };
  const SHOP_ITEMS_K_SMALL = [
    { emoji: '🍬', name: '糖果' }, { emoji: '🍭', name: '棒棒糖' },
    { emoji: '🍪', name: '餅乾' }, { emoji: '🧃', name: '果汁' },
    { emoji: '🍎', name: '蘋果' }, { emoji: '✏️', name: '鉛筆' },
    { emoji: '🍦', name: '冰棒' }, { emoji: '🍩', name: '甜甜圈' }
  ];
  const SHOP_ITEMS_K_BIG = [
    { emoji: '🧸', name: '小熊玩偶' }, { emoji: '🚗', name: '玩具車' },
    { emoji: '⚽', name: '皮球' }, { emoji: '📚', name: '故事書' },
    { emoji: '🎨', name: '彩色筆' }, { emoji: '🧩', name: '拼圖' },
    { emoji: '🪁', name: '風箏' }, { emoji: '🎒', name: '小背包' }
  ];
  const SHOP_ITEMS_G12 = [
    { emoji: '🍦', name: '冰淇淋' }, { emoji: '🧁', name: '杯子蛋糕' },
    { emoji: '📒', name: '筆記本' }, { emoji: '🖍️', name: '蠟筆' },
    { emoji: '🍔', name: '漢堡' }, { emoji: '🥤', name: '珍珠奶茶' },
    { emoji: '🧸', name: '娃娃' }, { emoji: '🚙', name: '小汽車' },
    { emoji: '🍓', name: '草莓' }, { emoji: '🎈', name: '氣球' }
  ];
  const SHOP_ITEMS_G3 = [
    { emoji: '📚', name: '百科全書', prices: [350, 480, 650, 880] },
    { emoji: '🎒', name: '書包', prices: [690, 850, 990, 1280] },
    { emoji: '👟', name: '運動鞋', prices: [890, 1180, 1450, 1980] },
    { emoji: '🧸', name: '大玩偶', prices: [450, 680, 920] },
    { emoji: '🚲', name: '腳踏車', prices: [2800, 3500, 4200, 4800] },
    { emoji: '⌚', name: '兒童手錶', prices: [590, 790, 1090] },
    { emoji: '🎮', name: '遊戲片', prices: [990, 1290, 1590, 1890] },
    { emoji: '🧩', name: '樂高積木', prices: [760, 1150, 1680, 2400] },
    { emoji: '🏸', name: '羽球拍', prices: [550, 820, 1100] },
    { emoji: '🎧', name: '耳機', prices: [690, 990, 1490] },
    { emoji: '🍰', name: '生日蛋糕', prices: [480, 680, 880] },
    { emoji: '🛴', name: '滑板車', prices: [1350, 1750, 2200] }
  ];

  function shopRng(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // 貪婪找零（台灣面額為 canonical，最少張數即貪婪解）
  function shopGreedy(amount, denoms) {
    const counts = {};
    let rest = amount, pieces = 0;
    denoms.forEach(d => {
      counts[d] = Math.floor(rest / d);
      pieces += counts[d];
      rest -= counts[d] * d;
    });
    return { counts, pieces, rest };
  }
  function shopFmt(n) { return n.toLocaleString('en-US'); }
  // 標準答案組合文字：正常交易以最少張數（最精確）為準
  function shopComboText(amount, denoms) {
    const g = shopGreedy(amount, denoms);
    const parts = denoms.filter(d => g.counts[d] > 0)
      .map(d => `${shopFmt(d)} 元${d >= 100 ? '鈔' : '硬幣'} × ${g.counts[d]}`);
    return `${parts.join('＋')}（共 ${g.pieces} 張／個，最少張數）`;
  }
  // 客人付款組合文字（湊整數題呈現客人實際給的錢）
  function shopPaidText(paid) {
    const g = shopGreedy(paid, SHOP_DENOMS.g3);
    return SHOP_DENOMS.g3.filter(d => g.counts[d] > 0)
      .map(d => `${shopFmt(d)} 元${d >= 100 ? '鈔' : '硬幣'} ${g.counts[d]} ${d >= 100 ? '張' : '個'}`)
      .join('＋');
  }

  function buildShopBank(level) {
    const bank = [];
    const N = 120;
    for (let seed = 1; seed <= N; seed++) {
      const rng = shopRng(seed * 2654435761 + level.length * 131 + level.charCodeAt(0));
      const ri = (min, max) => min + Math.floor(rng() * (max - min + 1));
      const pick = arr => arr[Math.floor(rng() * arr.length)];
      let q = null;

      if (level === 'k') {
        const big = seed % 2 === 0;
        const item = pick(big ? SHOP_ITEMS_K_BIG : SHOP_ITEMS_K_SMALL);
        const total = big ? ri(3, 10) * 10 : ri(3, 20);
        const denom = big ? 10 : 1;
        q = {
          id: `shop_k_${seed}`, mode: 'pay', variant: 'normal',
          items: [{ ...item, price: total, qty: 1 }],
          total, paid: null, target: total, denoms: [denom],
          prompt: `客人買${item.name} ${total} 元，付錢了！你是小老闆，數一數，把收到的錢放進收銀台，要剛好 ${total} 元喔！`,
          explain: `${total} 元 ＝ ${total / denom} 個 ${denom} 元硬幣`
        };
      } else if (level === 'g12') {
        const item = pick(SHOP_ITEMS_G12);
        // 每 6 題 1 題缺面額：珊珊尺度改「沒有 50 元硬幣」——總價 15～45 元、
        // 客人付一張 100 元（最接近的整鈔），找零 55～85 元本來會用到 50 元硬幣，
        // 店裡沒有，只能用 10/5/1 小零錢湊。舊版付兩張 100 元（200 元）不合理：
        // 買幾十元的東西不會付 200 元，台灣也很少用 200 元幣值。
        if (seed % 6 === 0) {
          const total = ri(15, 45);
          const paid = 100;
          const target = paid - total;
          const denoms = [10, 5, 1];
          q = {
            id: `shop_g12_${seed}`, mode: 'change', variant: 'no50',
            items: [{ ...item, price: total, qty: 1 }],
            total, paid, target, denoms,
            displayDenoms: [50, 10, 5, 1], disabledDenoms: [50],
            promo: '店裡沒有 50 元硬幣',
            prompt: `你是小老闆。客人買${item.name}共 ${total} 元，付了 ${paid} 元。店裡沒有 50 元硬幣了，只能用 10 元、5 元、1 元零錢找！想一想你要找他多少錢，從收銀機拿錢放進找零盤。`,
            explain: `${paid} − ${total} ＝ 找 ${target} 元；沒有 50 元硬幣，用小零錢湊：${shopComboText(target, denoms)}`
          };
        } else {
          const qty = seed % 3 === 0 ? 2 : 1;
          let total = ri(6, qty === 2 ? 45 : 95);
          if (qty === 2) total = total * 2;
          let unit = Math.round(total / qty);
          total = unit * qty;
          const mode = seed % 2 === 0 ? 'change' : 'pay';
          const paid = mode === 'change' ? (total < 50 ? 50 : 100) : null;
          if (mode === 'change') {
            // 題目裡其他數字（總價／單價／數量）若剛好等於找零金額，看起來像洩漏答案，
            // 就把總價往上挪一點（找零跟著變），避開撞號。
            let guard = 0;
            while ([total, unit, qty, paid].includes(paid - total) && total + qty < paid && guard++ < 10) {
              total += qty;
              unit = total / qty;
            }
          }
          const target = mode === 'change' ? paid - total : total;
          const denoms = SHOP_DENOMS.g12.slice();
          q = {
            id: `shop_g12_${seed}`, mode, variant: 'normal',
            items: [{ ...item, price: unit, qty }],
            total, paid, target, denoms,
            prompt: mode === 'change'
              ? `你是小老闆。客人買${qty > 1 ? qty + ' 個' : ''}${item.name}共 ${total} 元，付了 ${paid} 元。你要找他多少錢呢？自己算一算，從收銀機拿錢放進找零盤，用最少張數找喔！`
              : `你是小老闆。客人買${qty > 1 ? qty + ' 個' : ''}${item.name}共 ${total} 元，付錢了！數一數，把收到的錢放進收銀台，要剛好 ${total} 元，用最少張數喔！`,
            explain: mode === 'change'
              ? `${paid} − ${total} ＝ 找 ${target} 元；最少張數：${shopComboText(target, denoms)}`
              : `剛好 ${total} 元；最少張數：${shopComboText(total, denoms)}`
          };
        }
      } else {
        // kind：0,1 一般多件；2 打折；3 買二送一；4 湊整數付款；5 沒百鈔找零
        const kind = seed % 6;
        let items = [], total = 0, promoText = '', paid = null, variant = 'normal';
        if (kind === 4) {
          // 湊整數付款：兩件商品合計尾數不整（…5 元），客人多給零錢湊整，找零變整百。
          // 例：兩件共 205 元，客人給 505 元（500 鈔＋5 元硬幣），找 300 元。
          // Vic 不給總價：只給兩件單價（單件價格＝總價會洩漏，所以一定要兩件），總價自己加。
          variant = 'smartPay';
          for (let attempt = 0; attempt < 50 && !items.length; attempt++) {
            const it1 = pick(SHOP_ITEMS_G3);
            let it2 = pick(SHOP_ITEMS_G3);
            let guard = 0;
            while (it2.name === it1.name && guard++ < 10) it2 = pick(SHOP_ITEMS_G3);
            const price1 = pick(it1.prices);
            const price2 = pick(it2.prices) + (rng() < 0.5 ? 5 : -5); // 讓合計尾數是 5
            const sum = price1 + price2;
            const tail = sum % 100; // 客人多給的零錢，只取 5～45：多給一大把零錢不合理
            if (tail < 5 || tail > 45) continue;
            const paidTry = Math.ceil((sum + 1) / 500) * 500 + tail;
            const change = paidTry - sum; // 整百（100～500）
            // 題目會顯示的數字（單價、數量、付款金額與付款組合面額／張數）
            // 不能剛好等於總價或找零，避免看起來像洩漏答案；撞到就換一組。
            const paidNums = [];
            const pg = shopGreedy(paidTry, SHOP_DENOMS.g3);
            SHOP_DENOMS.g3.forEach(d => { if (pg.counts[d]) paidNums.push(d, pg.counts[d]); });
            const shown = [price1, price2, 1, paidTry, ...paidNums];
            if (shown.includes(sum) || shown.includes(change)) continue;
            items = [
              { emoji: it1.emoji, name: it1.name, price: price1, qty: 1 },
              { emoji: it2.emoji, name: it2.name, price: price2, qty: 1 }
            ];
            total = sum;
            paid = paidTry;
            q = {
              promo: '客人聰明付款',
              explain: `${shopFmt(price1)} ＋ ${shopFmt(price2)} ＝ 總價 ${shopFmt(total)} 元；客人多給 ${tail} 元零錢湊整：付 ${shopFmt(paid)} 元，${shopFmt(paid)} − ${shopFmt(total)} ＝ 找 ${shopFmt(change)} 元，找零變成整數，不用找一堆零錢`
            };
          }
          if (!items.length) { // 理論上不會走到，保險用固定一組
            items = [
              { emoji: '🧸', name: '大玩偶', price: 455, qty: 1 },
              { emoji: '🍰', name: '生日蛋糕', price: 480, qty: 1 }
            ];
            total = 935;
            paid = 1035;
            q = {
              promo: '客人聰明付款',
              explain: `455 ＋ 480 ＝ 總價 935 元；客人多給 35 元零錢湊整：付 1,035 元，1,035 − 935 ＝ 找 100 元，找零變成整數，不用找一堆零錢`
            };
          }
        } else if (kind === 2) {
          const it = pick(SHOP_ITEMS_G3);
          const price = pick(it.prices.filter(p => p % 10 === 0)) || it.prices[0];
          const qty = ri(1, 2);
          const rate = pick([9, 8, 7]);
          total = Math.round(price * qty * rate / 10);
          items = [{ emoji: it.emoji, name: it.name, price, qty }];
          promoText = `今天打 ${rate} 折！`;
          q = { promo: `打${rate}折`, explain: `${shopFmt(price)} × ${qty} × ${rate}/10 ＝ 總價 ${shopFmt(total)} 元` };
        } else if (kind === 3) {
          const it = pick(SHOP_ITEMS_G3.filter(x => x.prices[0] <= 2000));
          const price = pick(it.prices);
          total = price * 2;
          items = [{ emoji: it.emoji, name: it.name, price, qty: 3 }];
          promoText = '買二送一！';
          q = { promo: '買二送一', explain: `買二送一，只付 2 個的錢：${shopFmt(price)} × 2 ＝ 總價 ${shopFmt(total)} 元` };
        } else {
          const count = ri(2, 3);
          const used = new Set();
          for (let i = 0; i < count; i++) {
            let it = pick(SHOP_ITEMS_G3);
            let guard = 0;
            while (used.has(it.name) && guard++ < 10) it = pick(SHOP_ITEMS_G3);
            used.add(it.name);
            const price = pick(it.prices);
            const qty = ri(1, 2);
            items.push({ emoji: it.emoji, name: it.name, price, qty });
            total += price * qty;
          }
          if (total > 9800) { // 超出就縮減數量，保證 10000 以內
            items.forEach(x => { x.qty = 1; });
            total = items.reduce((s, x) => s + x.price, 0);
          }
          q = { promo: '', explain: items.map(x => `${shopFmt(x.price)}×${x.qty}`).join('＋') + ` ＝ 總價 ${shopFmt(total)} 元` };
        }
        if (kind === 5) variant = 'no100';
        if (paid == null) {
          // 付款進位到下一個 500（1000/500 鈔組合）：3xx 付 500、6xx 付 1000、
          // 2,390 付 2,500、7,070 付 7,500，超付不超過 500 元，接近真實付款。
          paid = Math.ceil((total + 1) / 500) * 500;
          if (paid > 10000) paid = 10000;
          // 沒百鈔題找零必須 ≥100 才有意義：不夠就讓客人多付一張 500 鈔
          if (variant === 'no100' && paid - total < 100) {
            paid += 500;
            if (paid > 10000) paid = 10000;
          }
        }
        if (variant !== 'smartPay') {
          // 題目顯示的單價／數量／折數若剛好等於找零金額，看起來像洩漏答案，
          // 就讓客人多付 500 元（找零跟著變，總價不變）避開撞號。
          const shownNums = [];
          items.forEach(x => shownNums.push(x.price, x.qty));
          if (q.promo) (q.promo.match(/\d+/g) || []).forEach(n => shownNums.push(Number(n)));
          let guard = 0;
          while (shownNums.includes(paid - total) && paid + 500 <= 10000 && guard++ < 10) paid += 500;
        }
        const target = paid - total;
        const denoms = variant === 'no100'
          ? SHOP_DENOMS.g3.filter(d => d !== 100)
          : SHOP_DENOMS.g3.slice();
        const itemText = items.map(x => `${x.name} ${shopFmt(x.price)} 元×${x.qty}`).join('、');
        let prompt;
        if (variant === 'smartPay') {
          prompt = `你是小老闆。客人買${itemText}，聰明付款：給了 ${shopPaidText(paid)}（共 ${shopFmt(paid)} 元）。自己先算總價，再算你要找他多少錢，從收銀機拿錢放進找零盤。想想看，他為什麼要多給零錢？`;
        } else if (variant === 'no100') {
          prompt = `你是小老闆。客人買${itemText}，${promoText}付了 ${shopFmt(paid)} 元。店裡沒有百元鈔了，只能用其他面額找！自己先算總價，再算你要找他多少錢，從收銀機拿錢放進找零盤。`;
          q.promo = q.promo ? `${q.promo}・沒有百元鈔` : '店裡沒有百元鈔';
        } else {
          prompt = `你是小老闆。客人買${itemText}，${promoText}付了 ${shopFmt(paid)} 元。自己先算總價，再算你要找他多少錢，從收銀機拿錢放進找零盤，用最少張數找零有獎勵！`;
        }
        q = Object.assign(q, {
          id: `shop_g3_${seed}`, mode: 'change', variant, items, total, paid, target,
          denoms,
          displayDenoms: SHOP_DENOMS.g3.slice(),
          disabledDenoms: variant === 'no100' ? [100] : [],
          paidBreakdown: variant === 'smartPay' ? shopPaidText(paid) : '',
          prompt
        });
        if (variant !== 'smartPay') {
          q.explain += `；${shopFmt(paid)} − ${shopFmt(total)} ＝ 找 ${shopFmt(target)} 元`;
        }
        q.explain += variant === 'no100'
          ? `；沒有百元鈔，標準找法：${shopComboText(target, denoms)}`
          : `；最少張數找法：${shopComboText(target, denoms)}`;
      }
      q.level = level;
      q.displayDenoms = q.displayDenoms || q.denoms.slice();
      q.disabledDenoms = q.disabledDenoms || [];
      q.minPieces = shopGreedy(q.target, q.denoms).pieces;
      bank.push(q);
    }
    return bank;
  }


  function startShopChange() {
    const level = App.state.level;
    const battle = App.createBattle({ capBossHp: 8 });
    const monster = battle.monster();
    const bank = buildShopBank(level);
    const queue = App.smartShuffle('shopChange_' + level, bank, x => x.id);
    let idx = 0, correct = 0, mistakes = 0, bonus = 0, ended = false, locked = false;
    let nextTimer = null, hintTimer = null;
    const history = [];
    const zyMap = Object.assign({}, (window.MEASURE_DATA && window.MEASURE_DATA.zyK) || {}, { '闆': 'ㄅㄢˇ', '付': 'ㄈㄨˋ', '錢': 'ㄑㄧㄢˊ', '剛': 'ㄍㄤ' });

    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $body = el('div');

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $score.textContent = `💰 服務好 ${correct} / ${battle.bossMaxHp()} 位客人` + (bonus ? `・🏅最少張數獎勵 ×${bonus}` : '');
    }
    function zyText(str) {
      if (level !== 'k') return document.createTextNode(str);
      const frag = document.createDocumentFragment();
      for (const ch of [...str]) {
        frag.appendChild(zyMap[ch] ? rubyChar(ch, zyMap[ch]) : document.createTextNode(ch));
      }
      return frag;
    }
    function moneyNode(d, small) {
      const isBill = d >= 100;
      return el('span', { class: `shop-money d${d}` + (isBill ? ' is-bill' : ' is-coin') + (small ? ' is-small' : '') },
        el('span', { class: 'shop-money-val' }, shopFmt(d)),
        el('span', { class: 'shop-money-unit' }, '元')
      );
    }

    function show() {
      clearTimeout(nextTimer);
      if (battle.isHeroDead() || battle.isBossDead()) return finish();
      locked = false;
      updateHud();
      $body.innerHTML = '';
      const q = queue[idx % queue.length];
      let hist = history.find(h => h.id === q.id);
      if (!hist) {
        hist = { id: q.id, q: q.prompt, ans: q.mode === 'change' ? `找給客人 ${shopFmt(q.target)} 元` : `收到的錢剛好 ${shopFmt(q.target)} 元`, tip: q.explain, wrong: false };
        history.push(hist);
      }
      const tray = []; // 收錢題＝收到的錢；找零題＝找給客人的錢
      const isChange = q.mode === 'change';
      const trayName = isChange ? '找零盤' : '收銀台';
      const trayTitle = isChange ? '找給客人的錢' : '收到的錢';

      const $items = el('div', { class: 'shop-items' },
        q.items.map(x => el('div', { class: 'shop-item' },
          el('span', { class: 'shop-item-emoji' }, x.emoji),
          el('span', { class: 'shop-item-name' }, zyText(x.name + (x.qty > 1 ? ` ×${x.qty}` : ''))),
          el('span', { class: 'shop-item-price' }, `${shopFmt(x.price)} 元`)
        ))
      );
      // 資訊標籤不洩漏答案：找零題不寫要找多少；Vic 連總價標籤都不給（自己算），
      // 珊珊維持給總價，Ollie／收錢題總價是數錢目標照給。
      const $info = el('div', { class: 'shop-info' },
        level !== 'g3' ? el('span', null, `🧾 總共 ${shopFmt(q.total)} 元`) : null,
        q.paid ? el('span', null, `💵 客人付 ${shopFmt(q.paid)} 元${q.paidBreakdown ? `（${q.paidBreakdown}）` : ''}`) : null,
        isChange ? el('span', null, level === 'g3' ? '🪙 自己算總價和找零！' : '🪙 自己算要找多少！') : null,
        q.promo ? el('span', { class: 'shop-promo' }, `🏷️ ${q.promo}`) : null
      );
      const $tray = el('div', { class: 'shop-tray' });
      const $traySum = el('div', { class: 'shop-tray-sum' });
      const $wallet = el('div', { class: 'shop-wallet' });
      const $fb = el('div');
      const walletBtns = {};

      function trayTotal() { return tray.reduce((s, d) => s + d, 0); }
      function renderTray() {
        $tray.innerHTML = '';
        if (!tray.length) {
          $tray.appendChild(el('span', { class: 'shop-tray-empty' }, zyText(isChange ? '找零盤是空的，從收銀機拿錢放進來' : '收銀台是空的，把收到的錢放進來')));
        } else {
          tray.forEach((d, i) => {
            const chip = el('button', { class: 'shop-tray-chip', title: '點一下拿回來' }, moneyNode(d, true));
            chip.addEventListener('click', () => {
              if (locked || ended) return;
              tray.splice(i, 1);
              App.sfx('flip');
              renderTray(); renderWallet();
            });
            $tray.appendChild(chip);
          });
        }
        const sum = trayTotal();
        $traySum.textContent = level === 'k'
          ? `收到的錢有 ${tray.length} 個硬幣，共 ${shopFmt(sum)} 元`
          : `${trayTitle}共 ${shopFmt(sum)} 元（${tray.length} 張／個）`;
      }
      function renderWallet() {
        // 面額無限量，不顯示庫存；只有缺面額題停用該面額
        q.displayDenoms.forEach(d => {
          const btn = walletBtns[d];
          if (!btn) return;
          const unavailable = q.disabledDenoms.includes(d);
          btn.disabled = locked || unavailable;
          btn.classList.toggle('is-unavailable', unavailable);
        });
      }
      function flyToTray(fromBtn, d) {
        try {
          const a = fromBtn.getBoundingClientRect();
          const b = $tray.getBoundingClientRect();
          if (!a.width || !b.width || !document.body.animate) return;
          const clone = moneyNode(d, true);
          clone.classList.add('shop-fly');
          clone.style.left = (a.left + a.width / 2 - 26) + 'px';
          clone.style.top = (a.top + a.height / 2 - 18) + 'px';
          document.body.appendChild(clone);
          const anim = clone.animate([
            { transform: 'translate(0,0) scale(1)', opacity: 1 },
            { transform: `translate(${b.left + b.width / 2 - (a.left + a.width / 2)}px, ${b.top + b.height / 2 - (a.top + a.height / 2)}px) scale(.7)`, opacity: .85 }
          ], { duration: 380, easing: 'ease-in-out' });
          anim.onfinish = () => clone.remove();
          setTimeout(() => clone.remove(), 600);
        } catch (e) { /* 動畫失敗不影響遊戲 */ }
      }

      q.displayDenoms.forEach(d => {
        const unavailable = q.disabledDenoms.includes(d);
        const btn = el('button', { class: 'shop-wallet-btn', 'data-denom': d, title: unavailable ? `店裡沒有 ${d} 元${d >= 100 ? '鈔' : '硬幣'}了` : '' },
          moneyNode(d),
          unavailable ? el('span', { class: 'shop-wallet-none' }, '沒有了') : null
        );
        btn.addEventListener('click', () => {
          if (locked || ended || unavailable) return;
          tray.push(d);
          App.sfx('flip');
          flyToTray(btn, d);
          renderTray(); renderWallet();
        });
        walletBtns[d] = btn;
        $wallet.appendChild(btn);
      });

      const $clearBtn = el('button', { class: 'pill-btn', onclick: () => {
        if (locked || ended) return;
        tray.length = 0;
        App.sfx('flip');
        renderTray(); renderWallet();
      } }, '↩️ 清除重來');

      const $submitBtn = el('button', { class: 'action-btn c-green', onclick: submit },
        q.mode === 'change' ? '✅ 找錢給客人！' : zyText('✅ 收好錢了！'));

      function submit() {
        if (locked || ended) return;
        const sum = trayTotal();
        if (sum === q.target) {
          locked = true;
          correct++;
          const isMin = tray.length === q.minPieces;
          if (level !== 'k' && isMin) bonus++;
          battle.hitBoss();
          App.confetti(isMin && level !== 'k' ? 40 : 24);
          updateHud();
          renderWallet();
          $fb.innerHTML = '';
          $fb.appendChild(el('div', { class: 'feedback good' },
            el('div', null, level !== 'k' && isMin
              ? `🏅 太厲害了！${shopFmt(q.target)} 元而且是最少張數（${tray.length} 張／個），拿到獎勵！`
              : isChange
                ? `🎉 找對了！找給客人 ${shopFmt(q.target)} 元，客人開心離開！`
                : `🎉 收好了！收到的錢剛好 ${shopFmt(q.target)} 元，客人開心離開！`),
            el('span', { class: 'meaning' }, `💡 ${q.explain}`)
          ));
          const isDone = battle.isHeroDead() || battle.isBossDead();
          nextTimer = setTimeout(() => {
            if (isDone) return finish();
            idx++;
            show();
          }, 2100);
        } else {
          mistakes++;
          hist.wrong = true;
          battle.hitHero();
          updateHud();
          $tray.classList.remove('is-wrong');
          void $tray.offsetWidth;
          $tray.classList.add('is-wrong');
          $fb.innerHTML = '';
          $fb.appendChild(el('div', { class: 'feedback bad' },
            sum < q.target
              ? `🙅 客人搖頭：「${isChange ? '找的錢還不夠喔，再多放一點' : '收到的錢還不夠喔，再數一次'}！」被 ${monster.zh} 咬一口 (-${battle.bossAtk()} ❤️)`
              : `🙅 客人搖頭：「${isChange ? '找太多了啦，拿回來一點' : '太多了啦，拿回來一點'}！」被 ${monster.zh} 咬一口 (-${battle.bossAtk()} ❤️)`));
          if (battle.isHeroDead()) {
            locked = true;
            nextTimer = setTimeout(finish, 1200);
          }
        }
      }

      // 放大鏡道具：閃爍提示下一個該放的面額（貪婪解的下一步）
      if (battle.setOptionHintFn) {
        battle.setOptionHintFn(() => {
          if (ended || locked) return false;
          const need = q.target - trayTotal();
          if (need <= 0) {
            $tray.classList.add('is-hint');
            clearTimeout(hintTimer);
            hintTimer = setTimeout(() => $tray.classList.remove('is-hint'), 2600);
            return true;
          }
          const d = q.denoms.find(x => x <= need) || q.denoms[q.denoms.length - 1];
          const btn = walletBtns[d];
          if (!btn) return false;
          btn.classList.add('is-hint');
          clearTimeout(hintTimer);
          hintTimer = setTimeout(() => btn.classList.remove('is-hint'), 2600);
          return true;
        });
      }

      const $card = el('div', { class: 'question-card shop-card' },
        el('div', { class: 'prompt shop-prompt' }, '💰 ', zyText(q.prompt)),
        $items,
        $info,
        el('div', { class: 'shop-tray-title' }, zyText(`🧺 ${trayTitle}`)),
        $tray,
        $traySum,
        el('div', { class: 'shop-wallet-label' }, zyText(isChange ? `👇 從收銀機點錢放進${trayName}（點${trayName}裡的錢可以拿回來）` : '👇 點硬幣，把收到的錢放進收銀台（點收銀台裡的錢可以拿回來）')),
        $wallet,
        el('div', { class: 'shop-actions' }, $clearBtn, $submitBtn)
      );
      if (App.speakBtn) {
        const $speak = App.speakBtn(() => q.prompt);
        if ($speak) $card.appendChild($speak);
      }

      renderTray();
      renderWallet();
      $body.append($card, $fb);
      if (level === 'k' && App.speak) App.speak(q.prompt);
    }

    function finish() {
      ended = true;
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `被 LV.${monster.tier} ${monster.zh} 打敗了！` }
        : { emoji: '🏆', title: `小小老闆！打倒 LV.${monster.tier} ${monster.zh}！` };
      const { extra, modal } = App.buildQuizReview(history, '💰 小小老闆找錢解析');
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `服務好 ${correct} / ${battle.bossMaxHp()} 位客人（失誤 ${mistakes} 次・剩餘 ${battle.heroHp()} ❤️${bonus ? `・🏅最少張數獎勵 ×${bonus}` : ''}）`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: startShopChange, extra, modal
      });
    }

    updateHud();
    App.setScreen([
      el('div', { class: 'hud' }, $progress, $score),
      battle.el,
      $body
    ], { title: `${App.levelTitle()}｜小小老闆找錢` });

    show();
    App.onCleanup(() => { clearTimeout(nextTimer); clearTimeout(hintTimer); });
  }


  /* ==================== 7. 身體小醫生（認身體／食物紅綠燈／身體系統） ==================== */
  // 你是小醫生，照顧身體：Ollie 認身體部位＋衛生情境（3 選 1、全注音朗讀）；
  // 珊珊多元題型（食物紅綠燈 120＋部位/衛生/系統/安全選擇題 180，共 300）；Vic 身體系統常識情境題（4 選 1）。
  // 題目只描述功能／情境，不把答案寫進題目；解析才說明。內容為一般健康常識，不做醫療診斷。
  // Ollie 格式：[題目, 正解emoji, 正解, 干擾1emoji, 干擾1, 干擾2emoji, 干擾2, 解析]
  const BODY_K_RAW = [
    ['用來看東西、看顏色的是哪一個？', '👁️', '眼睛', '👂', '耳朵', '👃', '鼻子', '眼睛幫我們看見顏色和形狀，看書時燈光要夠亮。'],
    ['用來聽聲音、聽音樂的是哪一個？', '👂', '耳朵', '👁️', '眼睛', '👄', '嘴巴', '耳朵幫我們聽聲音，太大的聲音要離遠一點。'],
    ['用來聞香味的是哪一個？', '👃', '鼻子', '👂', '耳朵', '🦶', '腳', '鼻子可以聞到香味，也幫我們呼吸。'],
    ['用來說話和吃東西的是哪一個？', '👄', '嘴巴', '👃', '鼻子', '✋', '手', '嘴巴可以說話、唱歌和吃東西。'],
    ['用來咬食物的是哪一個？', '🦷', '牙齒', '👂', '耳朵', '💅', '指甲', '牙齒幫我們咬碎食物，每天要刷牙保護它。'],
    ['用來嚐甜甜、鹹鹹味道的是哪一個？', '👅', '舌頭', '🦷', '牙齒', '👂', '耳朵', '舌頭可以嚐味道，還幫我們說話。'],
    ['用來拿東西、畫圖的是哪一個？', '✋', '手', '🦶', '腳', '👃', '鼻子', '手可以拿東西、畫圖和寫字，吃東西前要洗手。'],
    ['用來走路和跑步的是哪一個？', '🦶', '腳', '✋', '手', '👃', '鼻子', '腳帶我們走路跑步，運動時要穿合腳的鞋子。'],
    ['支撐身體、讓我們站好的是哪一個？', '🦵', '腿', '👁️', '眼睛', '👂', '耳朵', '腿很強壯，支撐身體讓我們站好、走路和跳躍。'],
    ['抬起來揮手打招呼的是哪一個？', '💪', '手臂', '🦶', '腳', '👃', '鼻子', '手臂可以抬起來揮手、抱東西和運動。'],
    ['長在頭上、保護頭皮的是哪一個？', '💇', '頭髮', '🦷', '牙齒', '💅', '指甲', '頭髮長在頭上，洗澡時要把頭髮洗乾淨。'],
    ['有眼睛、鼻子和嘴巴的地方是哪一個？', '🙂', '臉', '✋', '手', '🦶', '腳', '臉上有眼睛、鼻子和嘴巴，每天要洗臉。'],
    ['撲通撲通跳、把血液送到全身的是哪一個？', '❤️', '心臟', '🦴', '骨頭', '🦷', '牙齒', '心臟像小幫浦，撲通撲通跳，把血液送到全身。'],
    ['用來想事情、記東西的是哪一個？', '🧠', '腦', '❤️', '心臟', '🦶', '腳', '腦幫我們想事情和記東西，睡飽覺腦才有精神。'],
    ['支撐身體、讓我們站直的是哪一個？', '🦴', '骨頭', '💇', '頭髮', '👅', '舌頭', '骨頭支撐身體，喝牛奶和運動可以讓骨頭強壯。'],
    ['長在手指頭前面的是哪一個？', '💅', '指甲', '👂', '耳朵', '👃', '鼻子', '指甲長在手指頭前面，太長要請大人幫忙剪。'],
    ['長在手前面、一根一根的是哪一個？', '✋', '手指', '🦶', '腳趾', '👂', '耳朵', '手指長在手前面，幫我們拿小東西和畫圖。'],
    ['長在腳前面、小小的是哪一個？', '🦶', '腳趾', '✋', '手指', '👂', '耳朵', '腳趾長在腳前面，幫我們站穩和走路。'],
    ['呼吸時空氣進到身體裡，是哪一個在工作？', '🫁', '肺', '🦷', '牙齒', '💇', '頭髮', '肺幫我們呼吸，把新鮮空氣送進身體裡。'],
    ['嘴巴外面紅紅軟軟的是哪一個？', '👄', '嘴唇', '🦷', '牙齒', '👅', '舌頭', '嘴唇在嘴巴外面，乾乾的時候可以喝水。'],
    ['在眼睛上面、像小橋的是哪一個？', '🤨', '眉毛', '👃', '鼻子', '👂', '耳朵', '眉毛在眼睛上面，可以擋住汗水流進眼睛。'],
    ['紅紅的、在身體裡流動的是哪一個？', '🩸', '血液', '🦴', '骨頭', '💇', '頭髮', '血液在身體裡流動，把營養送到每個地方。'],
    ['你是小醫生。吃東西前，要先做什麼？', '🧼', '洗手', '🪣', '玩泥巴', '👟', '摸鞋子', '吃東西前用肥皂洗手，手上的細菌才不會跑進肚子。'],
    ['上完廁所，要記得做什麼？', '🧼', '洗手', '🍪', '直接吃餅乾', '🙂', '摸臉', '上完廁所要用肥皂洗手，才不會把細菌帶到食物上。'],
    ['早上起床後，要先做什麼保護牙齒？', '🪥', '刷牙', '🍬', '吃糖果', '😴', '不洗臉', '早上起床刷牙，把嘴巴裡的細菌刷掉。'],
    ['睡覺前，要做什麼才不會蛀牙？', '🪥', '刷牙', '🥤', '喝可樂', '🍪', '吃餅乾', '睡覺前刷牙，牙齒才不會被細菌咬出小洞。'],
    ['咳嗽的時候，要怎麼做？', '😷', '摀住嘴巴', '🗣️', '對著別人咳', '🍽️', '對著食物咳', '咳嗽時摀住嘴巴，細菌才不會飛到別人身上。'],
    ['打噴嚏的時候，要用什麼擋住？', '🤧', '衛生紙', '✋', '用手亂揮', '🍽️', '對著食物', '打噴嚏用衛生紙擋住，用完丟進垃圾桶再洗手。'],
    ['流鼻涕的時候，要怎麼做？', '🤧', '用衛生紙擦', '👕', '用袖子擦', '🙂', '用手抹臉', '流鼻涕用衛生紙輕輕擦，擦完要洗手。'],
    ['指甲太長了，要怎麼做？', '✂️', '剪指甲', '🦷', '咬指甲', '🙈', '不管它', '指甲太長容易藏細菌，請大人幫忙剪短。'],
    ['頭髮髒髒的，要怎麼做？', '🚿', '洗頭髮', '🧢', '戴帽子藏起來', '✋', '抓一抓', '頭髮髒了要洗乾淨，頭皮才舒服。'],
    ['流很多汗以後，要怎麼做？', '👕', '擦汗換衣服', '😴', '穿濕衣服睡覺', '🙈', '不理它', '流汗後擦乾、換乾衣服，身體才不會著涼不舒服。'],
    ['太陽很大、覺得很熱，要怎麼做？', '💧', '喝水休息', '🏃', '一直跑不休息', '🧥', '穿厚外套', '天氣熱要喝水、在陰涼的地方休息。'],
    ['口渴的時候，喝什麼最好？', '💧', '白開水', '🥤', '很多汽水', '🚫', '不喝水', '口渴喝白開水最好，汽水有很多糖，只能偶爾喝一點。'],
    ['早上肚子餓，吃什麼最有精神？', '🥚', '營養早餐', '🍬', '只吃糖果', '🚫', '不吃早餐', '吃營養早餐，身體才有力氣玩和學習。'],
    ['眼睛看平板很久累了，要怎麼做？', '👀', '看遠的地方休息', '📱', '一直看平板', '✋', '用力揉眼睛', '眼睛累了要休息，看一看遠遠的地方。'],
    ['看書的時候，燈光要怎麼樣？', '💡', '燈光要夠亮', '🌑', '在暗暗的地方看', '📖', '把書貼很近', '看書燈光要夠亮，書不要貼眼睛太近。'],
    ['耳朵癢癢的，要怎麼做？', '🧑', '找大人幫忙', '🥢', '用東西亂挖', '✏️', '用筆挖', '耳朵裡面很脆弱，不要自己亂挖，找大人幫忙。'],
    ['牙齒痛痛的，要怎麼做？', '🦷', '告訴大人看牙醫', '🍬', '一直吃糖', '✋', '自己拔牙', '牙齒痛要告訴大人，請牙醫檢查，不要自己拔。'],
    ['跌倒擦傷了，要怎麼做？', '🩹', '告訴大人清洗傷口', '✋', '用髒手摸', '🙈', '不管它', '擦傷要告訴大人，把傷口洗乾淨再貼上OK繃。'],
    ['運動前，要先做什麼？', '🏃', '熱身動一動', '💨', '直接衝刺', '😴', '躺著不動', '運動前先熱身，身體準備好才不容易受傷。'],
    ['運動完滿身汗，要怎麼做？', '💧', '喝水休息', '🍪', '不洗手吃東西', '👕', '穿濕衣服', '運動後喝水休息、擦汗換衣服，也要洗手。'],
    ['晚上想睡覺了，要怎麼做？', '😴', '早點睡覺', '📱', '玩平板到半夜', '☕', '喝咖啡', '早點睡覺，身體和腦才能好好休息長大。'],
    ['洗澡的時候，要用什麼洗身體？', '🧼', '用肥皂洗身體', '🛁', '只玩水不洗', '🧺', '用髒毛巾', '洗澡用肥皂把身體洗乾淨，再用乾淨毛巾擦乾。'],
    ['吃水果前，要先做什麼？', '🍎', '把水果洗乾淨', '🍏', '直接咬沒洗的', '🪣', '在地上滾一滾', '水果先洗乾淨再吃，才不會吃進灰塵和細菌。'],
    ['用完的衛生紙，要丟到哪裡？', '🗑️', '丟進垃圾桶', '🌱', '丟在地上', '👖', '藏在口袋', '垃圾丟進垃圾桶，環境乾淨大家才健康。'],
    ['圍巾圍起來保暖的是哪一個？', '🧣', '脖子', '⌚', '手腕', '🦶', '腳踝', '脖子在頭的下面，圍巾圍著脖子，冬天比較暖和。'],
    ['背書包時，帶子掛在身體的哪個地方？', '🧍', '肩膀', '🦵', '膝蓋', '💪', '手肘', '肩膀在手臂上面，背書包兩邊帶子都要背好，肩膀才不會痠。'],
    ['腿中間可以彎曲、跌倒時常常先碰到地的是哪一個？', '🦵', '膝蓋', '⌚', '手腕', '🧣', '脖子', '膝蓋讓腿可以彎曲，跑跳時要小心保護它。'],
    ['手臂中間可以彎曲的地方是哪一個？', '💪', '手肘', '🦶', '腳踝', '🧍', '肩膀', '手肘讓手臂可以彎起來，拿東西和吃飯都靠它。'],
    ['眉毛上面、頭髮下面的地方是哪一個？', '🤕', '額頭', '😊', '臉頰', '🗣️', '下巴', '額頭在臉的上方，流汗時可以用毛巾輕輕擦。'],
    ['笑的時候圓圓的、紅紅的兩邊是哪一個？', '😊', '臉頰', '🤕', '額頭', '👂', '耳朵', '臉頰在嘴巴兩邊，笑起來圓圓的很好看。'],
    ['坐在椅子上碰到椅面的是哪一個？', '🪑', '屁股', '🎒', '背', '🦵', '腿', '屁股讓我們可以坐好，坐久了要站起來動一動。'],
    ['書包掛在身體後面，靠著的是哪一個？', '🎒', '背', '🫁', '胸口', '🧍', '肚子', '背在身體後面，背書包時兩邊帶子都要背好。'],
    ['吃飽以後裝著食物、圓圓的地方是哪一個？', '🧍', '肚子', '🫁', '胸口', '🧣', '脖子', '肚子裡有胃，幫忙消化食物，吃東西不要吃太快。'],
    ['吃下去的食物先到哪裡攪拌消化？', '🍽️', '胃', '🫁', '肺', '❤️', '心臟', '胃在肚子裡，把食物攪拌變小，再送去腸子吸收營養。'],
    ['生病咳嗽又要出門，要戴上什麼保護別人？', '😷', '口罩', '🧢', '帽子', '🧣', '圍巾', '生病時戴口罩，咳嗽的細菌比較不會飛到別人身上。'],
    ['吃完甜食，可以做什麼把嘴巴清乾淨？', '💧', '漱口', '🥤', '喝汽水', '🍬', '吃糖果', '吃完東西漱口，把食物渣沖掉，牙齒比較健康。'],
    ['頭髮太長遮住眼睛，要怎麼做？', '✂️', '剪頭髮', '🧢', '戴帽子藏起來', '✋', '用手抓一抓', '頭髮太長遮住眼睛看不清楚，請大人帶你去剪頭髮。'],
    ['襪子濕濕的、腳不舒服，要怎麼做？', '🧦', '換乾襪子', '😴', '穿濕襪子睡覺', '🙈', '不理它', '襪子濕了要換乾的，腳才舒服。'],
    ['跑步前，鞋帶鬆了要怎麼做？', '👟', '綁好鞋帶', '🦶', '把鞋子脫掉', '🏃', '繼續跑', '鞋帶綁好才不會跌倒，跑步前先檢查鞋子。'],
    ['睡覺前做什麼，比較容易睡著？', '📖', '看故事書', '📱', '玩平板', '🥤', '喝汽水', '睡覺前看書、聽故事，身體放鬆比較好睡。'],
    ['寫字畫圖時，身體要怎麼坐？', '🪑', '坐直、眼睛離書本遠一點', '😴', '趴在桌上', '🙂', '把臉貼在書上', '坐直寫字，眼睛不要離書太近，背和眼睛都舒服。'],
    ['白天多到戶外活動，對身體有什麼好處？', '💪', '骨頭和身體更強壯', '👁️', '眼睛變小', '🦷', '牙齒變長', '白天到戶外活動曬太陽，身體和骨頭都更強壯，晚上也比較好睡。'],
    ['吃飯時，盤子裡有青菜，要怎麼做？', '🥬', '吃一些青菜', '🍗', '只吃肉', '🙈', '把青菜藏起來', '青菜有纖維和營養，吃一些青菜肚子才舒服。']
  ];
  // 珊珊格式（食物題）：[食物, emoji, 燈號 green/yellow/red, 解析]
  // 綠燈＝蔬菜水果白開水，多吃；黃燈＝主食、肉蛋奶、堅果，營養但適量；紅燈＝高糖高油高鹽，少吃。
  // v307 多元化：食物紅綠燈只取綠/黃/紅各前 40 種（共 120 題），
  // 另加 BODY_G12_QUIZ_RAW 180 題選擇題（部位功能/感官骨骼肌肉/衛生/睡眠運動飲食/
  // 身體系統/安全情境），總量維持 300 題；未取用的食物資料保留備用。
  const BODY_G12_RAW = [
    ['青江菜', '🥬', 'green', '青江菜是蔬菜，有很多纖維，綠燈可以多吃。'],
    ['花椰菜', '🥦', 'green', '花椰菜是蔬菜，營養豐富，綠燈可以多吃。'],
    ['紅蘿蔔', '🥕', 'green', '紅蘿蔔是蔬菜，對眼睛很好，綠燈可以多吃。'],
    ['小黃瓜', '🥒', 'green', '小黃瓜清爽又有水分，綠燈可以多吃。'],
    ['番茄', '🍅', 'green', '番茄是蔬菜，酸酸甜甜，綠燈可以多吃。'],
    ['茄子', '🍆', 'green', '茄子是蔬菜，煮軟軟的很好吃，綠燈可以多吃。'],
    ['甜椒', '🫑', 'green', '甜椒是蔬菜，顏色漂亮，綠燈可以多吃。'],
    ['洋蔥', '🧅', 'green', '洋蔥是蔬菜，煮熟甜甜的，綠燈可以多吃。'],
    ['香菇', '🍄', 'green', '香菇是蔬菜類，有纖維，綠燈可以多吃。'],
    ['蘋果', '🍎', 'green', '蘋果是水果，有纖維和維生素，綠燈可以多吃。'],
    ['香蕉', '🍌', 'green', '香蕉是水果，能補充能量，綠燈可以多吃。'],
    ['水梨', '🍐', 'green', '水梨是水果，水分很多，綠燈可以多吃。'],
    ['葡萄', '🍇', 'green', '葡萄是水果，一顆一顆洗乾淨吃，綠燈可以多吃。'],
    ['柳丁', '🍊', 'green', '柳丁是水果，有維生素C，綠燈可以多吃。'],
    ['西瓜', '🍉', 'green', '西瓜是水果，水分很多，綠燈可以多吃。'],
    ['白開水', '💧', 'green', '白開水沒有糖，是最健康的飲料，綠燈可以多喝。'],
    ['白飯', '🍚', 'yellow', '白飯是主食，給身體能量，黃燈吃適量就好。'],
    ['糙米飯', '🍚', 'yellow', '糙米飯是主食，有纖維，黃燈吃適量就好。'],
    ['麵條', '🍜', 'yellow', '麵條是主食，給身體能量，黃燈吃適量就好。'],
    ['吐司', '🍞', 'yellow', '吐司是主食，黃燈吃適量，配蛋和蔬菜更好。'],
    ['地瓜', '🍠', 'yellow', '地瓜是主食，有纖維，黃燈吃適量就好。'],
    ['馬鈴薯', '🥔', 'yellow', '馬鈴薯是主食，蒸煮比油炸健康，黃燈吃適量。'],
    ['雞蛋', '🥚', 'yellow', '雞蛋有蛋白質，營養很好，黃燈吃適量就好。'],
    ['雞胸肉', '🍗', 'yellow', '雞胸肉有蛋白質，黃燈吃適量，少油煎煮更好。'],
    ['魚肉', '🐟', 'yellow', '魚肉有蛋白質，黃燈吃適量，清蒸很健康。'],
    ['牛奶', '🥛', 'yellow', '牛奶有鈣質幫助骨頭，黃燈喝適量就好。'],
    ['起司', '🧀', 'yellow', '起司有鈣質但也比較鹹，黃燈吃適量就好。'],
    ['堅果', '🥜', 'yellow', '堅果營養豐富但熱量高，黃燈吃一小把適量就好。'],
    ['牛肉', '🥩', 'yellow', '牛肉有蛋白質和鐵，黃燈吃適量就好。'],
    ['蝦子', '🦐', 'yellow', '蝦子有蛋白質，黃燈吃適量，煮熟再吃。'],
    ['燕麥', '🥣', 'yellow', '燕麥是主食，有纖維，黃燈吃適量就好。'],
    ['可樂', '🥤', 'red', '可樂有很多糖，紅燈要少喝，口渴喝白開水。'],
    ['珍珠奶茶', '🧋', 'red', '珍珠奶茶糖很多，紅燈要少喝。'],
    ['薯條', '🍟', 'red', '薯條是油炸食物，油和鹽很多，紅燈要少吃。'],
    ['炸雞', '🍗', 'red', '炸雞油很多，紅燈要少吃，偶爾吃一點就好。'],
    ['餅乾', '🍪', 'red', '餅乾糖和油不少，紅燈要少吃。'],
    ['糖果', '🍬', 'red', '糖果幾乎都是糖，吃多容易蛀牙，紅燈要少吃。'],
    ['巧克力', '🍫', 'red', '巧克力糖和油不少，紅燈要少吃。'],
    ['蛋糕', '🍰', 'red', '蛋糕有很多糖和奶油，紅燈要少吃。'],
    ['冰淇淋', '🍦', 'red', '冰淇淋糖很多，紅燈要少吃。'],
    ['甜甜圈', '🍩', 'red', '甜甜圈是油炸又加糖，紅燈要少吃。'],
    ['泡麵', '🍜', 'red', '泡麵鹽和油很多，紅燈要少吃。'],
    ['香腸', '🌭', 'red', '香腸鹽和油很多，紅燈要少吃。'],
    ['培根', '🥓', 'red', '培根油和鹽很多，紅燈要少吃。'],
    ['含糖果汁', '🧃', 'red', '含糖果汁加了很多糖，紅燈要少喝，吃水果更好。'],
    ['布丁', '🍮', 'red', '布丁有很多糖，紅燈要少吃。'],
    ['高麗菜', '🥬', 'green', '高麗菜是蔬菜，有纖維，綠燈可以多吃。'],
    ['菠菜', '🥬', 'green', '菠菜是深綠色蔬菜，營養豐富，綠燈可以多吃。'],
    ['空心菜', '🥬', 'green', '空心菜是蔬菜，有纖維，綠燈可以多吃。'],
    ['芭樂', '🍏', 'green', '芭樂是水果，有纖維和維生素C，綠燈可以多吃。'],
    ['鳳梨', '🍍', 'green', '鳳梨是水果，酸酸甜甜，綠燈可以多吃。'],
    ['芒果', '🥭', 'green', '芒果是水果，香甜好吃，綠燈可以多吃。'],
    ['海帶', '🌿', 'green', '海帶是蔬菜類，有礦物質，綠燈可以多吃。'],
    ['全麥麵包', '🍞', 'yellow', '全麥麵包是主食，有纖維，黃燈吃適量就好。'],
    ['饅頭', '🥟', 'yellow', '饅頭是主食，給身體能量，黃燈吃適量，配蛋和蔬菜更好。'],
    ['玉米', '🌽', 'yellow', '玉米是主食，有纖維，黃燈吃適量就好。'],
    ['無糖豆漿', '🥛', 'yellow', '無糖豆漿有蛋白質，黃燈喝適量，選無糖的比較好。'],
    ['無糖優格', '🥣', 'yellow', '無糖優格有鈣質和蛋白質，黃燈吃適量，選無糖的比較好。'],
    ['豬肉', '🥩', 'yellow', '豬肉有蛋白質，黃燈吃適量，選瘦一點的肉比較好。'],
    ['洋芋片', '🥔', 'red', '洋芋片是油炸食物，油和鹽很多，紅燈要少吃。'],
    ['雞排', '🍗', 'red', '雞排是油炸食物，油很多，紅燈要少吃，偶爾吃一點就好。'],
    ['熱狗', '🌭', 'red', '熱狗鹽和油很多，紅燈要少吃。'],
    ['棒棒糖', '🍭', 'red', '棒棒糖幾乎都是糖，吃多容易蛀牙，紅燈要少吃。'],
    ['含糖運動飲料', '🥤', 'red', '含糖運動飲料加了很多糖，紅燈要少喝，運動後喝白開水就好。'],
    ['奶油爆米花', '🍿', 'red', '奶油爆米花油、鹽和糖不少，紅燈要少吃。'],
    ['大白菜', '🥬', 'green', '大白菜是蔬菜，有纖維，綠燈可以多吃。'],
    ['小白菜', '🥬', 'green', '小白菜是蔬菜，有纖維，綠燈可以多吃。'],
    ['芥藍菜', '🥬', 'green', '芥藍菜是蔬菜，有纖維，綠燈可以多吃。'],
    ['地瓜葉', '🍃', 'green', '地瓜葉是蔬菜，有纖維，綠燈可以多吃。'],
    ['莧菜', '🥬', 'green', '莧菜是蔬菜，有纖維，綠燈可以多吃。'],
    ['龍鬚菜', '🌿', 'green', '龍鬚菜是蔬菜，有纖維，綠燈可以多吃。'],
    ['韭菜', '🌿', 'green', '韭菜是蔬菜，有纖維，綠燈可以多吃。'],
    ['芹菜', '🥬', 'green', '芹菜是蔬菜，有纖維，綠燈可以多吃。'],
    ['青蔥', '🧅', 'green', '青蔥是蔬菜，有纖維，綠燈可以多吃。'],
    ['蒜頭', '🧄', 'green', '蒜頭是蔬菜，有纖維，綠燈可以多吃。'],
    ['薑', '🫚', 'green', '薑是蔬菜，有纖維，綠燈可以多吃。'],
    ['白蘿蔔', '🥕', 'green', '白蘿蔔是蔬菜，有纖維，綠燈可以多吃。'],
    ['櫛瓜', '🥒', 'green', '櫛瓜是蔬菜，有纖維，綠燈可以多吃。'],
    ['絲瓜', '🥒', 'green', '絲瓜是蔬菜，有纖維，綠燈可以多吃。'],
    ['苦瓜', '🥒', 'green', '苦瓜是蔬菜，有纖維，綠燈可以多吃。'],
    ['冬瓜', '🍈', 'green', '冬瓜是蔬菜，有纖維，綠燈可以多吃。'],
    ['四季豆', '🫛', 'green', '四季豆是蔬菜，有纖維，綠燈可以多吃。'],
    ['豌豆', '🫛', 'green', '豌豆是蔬菜，有纖維，綠燈可以多吃。'],
    ['豆芽菜', '🌱', 'green', '豆芽菜是蔬菜，有纖維，綠燈可以多吃。'],
    ['金針菇', '🍄', 'green', '金針菇是蔬菜，有纖維，綠燈可以多吃。'],
    ['杏鮑菇', '🍄', 'green', '杏鮑菇是蔬菜，有纖維，綠燈可以多吃。'],
    ['木耳', '🍄', 'green', '木耳是蔬菜，有纖維，綠燈可以多吃。'],
    ['紫菜', '🌿', 'green', '紫菜是蔬菜，有纖維，綠燈可以多吃。'],
    ['裙帶菜', '🌿', 'green', '裙帶菜是蔬菜，有纖維，綠燈可以多吃。'],
    ['蘆筍', '🌿', 'green', '蘆筍是蔬菜，有纖維，綠燈可以多吃。'],
    ['竹筍', '🎍', 'green', '竹筍是蔬菜，有纖維，綠燈可以多吃。'],
    ['秋葵', '🌿', 'green', '秋葵是蔬菜，有纖維，綠燈可以多吃。'],
    ['青木瓜', '🍈', 'green', '青木瓜是蔬菜，有纖維，綠燈可以多吃。'],
    ['佛手瓜', '🍐', 'green', '佛手瓜是蔬菜，有纖維，綠燈可以多吃。'],
    ['甜菜根', '🫜', 'green', '甜菜根是蔬菜，有纖維，綠燈可以多吃。'],
    ['羽衣甘藍', '🥬', 'green', '羽衣甘藍是蔬菜，有纖維，綠燈可以多吃。'],
    ['生菜', '🥬', 'green', '生菜是蔬菜，有纖維，綠燈可以多吃。'],
    ['蘿蔓生菜', '🥬', 'green', '蘿蔓生菜是蔬菜，有纖維，綠燈可以多吃。'],
    ['香菜', '🌿', 'green', '香菜是蔬菜，有纖維，綠燈可以多吃。'],
    ['九層塔', '🌿', 'green', '九層塔是蔬菜，有纖維，綠燈可以多吃。'],
    ['白花椰菜', '🥦', 'green', '白花椰菜是蔬菜，有纖維，綠燈可以多吃。'],
    ['青花菜', '🥦', 'green', '青花菜是蔬菜，有纖維，綠燈可以多吃。'],
    ['韭黃', '🌿', 'green', '韭黃是蔬菜，有纖維，綠燈可以多吃。'],
    ['茼蒿', '🥬', 'green', '茼蒿是蔬菜，有纖維，綠燈可以多吃。'],
    ['油菜', '🥬', 'green', '油菜是蔬菜，有纖維，綠燈可以多吃。'],
    ['A菜', '🥬', 'green', 'A菜是蔬菜，有纖維，綠燈可以多吃。'],
    ['大陸妹', '🥬', 'green', '大陸妹是蔬菜，有纖維，綠燈可以多吃。'],
    ['娃娃菜', '🥬', 'green', '娃娃菜是蔬菜，有纖維，綠燈可以多吃。'],
    ['牛蒡', '🥕', 'green', '牛蒡是蔬菜，有纖維，綠燈可以多吃。'],
    ['櫻桃蘿蔔', '🫜', 'green', '櫻桃蘿蔔是蔬菜，有纖維，綠燈可以多吃。'],
    ['草莓', '🍓', 'green', '草莓是水果，有纖維和維生素，綠燈可以多吃。'],
    ['藍莓', '🫐', 'green', '藍莓是水果，有纖維和維生素，綠燈可以多吃。'],
    ['櫻桃', '🍒', 'green', '櫻桃是水果，有纖維和維生素，綠燈可以多吃。'],
    ['水蜜桃', '🍑', 'green', '水蜜桃是水果，有纖維和維生素，綠燈可以多吃。'],
    ['李子', '🍑', 'green', '李子是水果，有纖維和維生素，綠燈可以多吃。'],
    ['柿子', '🍅', 'green', '柿子是水果，有纖維和維生素，綠燈可以多吃。'],
    ['橘子', '🍊', 'green', '橘子是水果，有纖維和維生素，綠燈可以多吃。'],
    ['檸檬', '🍋', 'green', '檸檬是水果，有纖維和維生素，綠燈可以多吃。'],
    ['葡萄柚', '🍊', 'green', '葡萄柚是水果，有纖維和維生素，綠燈可以多吃。'],
    ['柚子', '🍊', 'green', '柚子是水果，有纖維和維生素，綠燈可以多吃。'],
    ['奇異果', '🥝', 'green', '奇異果是水果，有纖維和維生素，綠燈可以多吃。'],
    ['火龍果', '🐉', 'green', '火龍果是水果，有纖維和維生素，綠燈可以多吃。'],
    ['木瓜', '🍈', 'green', '木瓜是水果，有纖維和維生素，綠燈可以多吃。'],
    ['哈密瓜', '🍈', 'green', '哈密瓜是水果，有纖維和維生素，綠燈可以多吃。'],
    ['香瓜', '🍈', 'green', '香瓜是水果，有纖維和維生素，綠燈可以多吃。'],
    ['荔枝', '🍒', 'green', '荔枝是水果，有纖維和維生素，綠燈可以多吃。'],
    ['龍眼', '🍒', 'green', '龍眼是水果，有纖維和維生素，綠燈可以多吃。'],
    ['釋迦', '🍏', 'green', '釋迦是水果，有纖維和維生素，綠燈可以多吃。'],
    ['蓮霧', '🍎', 'green', '蓮霧是水果，有纖維和維生素，綠燈可以多吃。'],
    ['楊桃', '⭐', 'green', '楊桃是水果，有纖維和維生素，綠燈可以多吃。'],
    ['百香果', '🍊', 'green', '百香果是水果，有纖維和維生素，綠燈可以多吃。'],
    ['桑葚', '🫐', 'green', '桑葚是水果，有纖維和維生素，綠燈可以多吃。'],
    ['覆盆莓', '🍓', 'green', '覆盆莓是水果，有纖維和維生素，綠燈可以多吃。'],
    ['黑莓', '🫐', 'green', '黑莓是水果，有纖維和維生素，綠燈可以多吃。'],
    ['無花果', '🍐', 'green', '無花果是水果，有纖維和維生素，綠燈可以多吃。'],
    ['棗子', '🍏', 'green', '棗子是水果，有纖維和維生素，綠燈可以多吃。'],
    ['枇杷', '🍊', 'green', '枇杷是水果，有纖維和維生素，綠燈可以多吃。'],
    ['金桔', '🍊', 'green', '金桔是水果，有纖維和維生素，綠燈可以多吃。'],
    ['山竹', '🍇', 'green', '山竹是水果，有纖維和維生素，綠燈可以多吃。'],
    ['紅毛丹', '🍒', 'green', '紅毛丹是水果，有纖維和維生素，綠燈可以多吃。'],
    ['無糖氣泡水', '💧', 'green', '無糖氣泡水沒有加糖，綠燈可以喝，口渴喝水最好。'],
    ['無糖檸檬水', '🍋', 'green', '無糖檸檬水沒有加糖，綠燈可以喝，口渴喝水最好。'],
    ['紫米飯', '🍚', 'yellow', '紫米飯是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['五穀飯', '🍚', 'yellow', '五穀飯是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['糯米飯', '🍚', 'yellow', '糯米飯是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['米粉', '🍜', 'yellow', '米粉是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['冬粉', '🍜', 'yellow', '冬粉是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['烏龍麵', '🍜', 'yellow', '烏龍麵是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['蕎麥麵', '🍜', 'yellow', '蕎麥麵是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['義大利麵', '🍝', 'yellow', '義大利麵是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['水餃', '🥟', 'yellow', '水餃是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['蒸餃', '🥟', 'yellow', '蒸餃是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['小籠包', '🥟', 'yellow', '小籠包是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['菜包', '🥟', 'yellow', '菜包是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['肉包', '🥟', 'yellow', '肉包是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['貝果', '🥯', 'yellow', '貝果是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['法國麵包', '🥖', 'yellow', '法國麵包是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['餐包', '🍞', 'yellow', '餐包是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['南瓜', '🎃', 'yellow', '南瓜是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['芋頭', '🍠', 'yellow', '芋頭是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['山藥', '🍠', 'yellow', '山藥是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['蓮藕', '🪷', 'yellow', '蓮藕是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['菱角', '🌰', 'yellow', '菱角是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['栗子', '🌰', 'yellow', '栗子是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['藜麥', '🍚', 'yellow', '藜麥是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['小米', '🍚', 'yellow', '小米是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['大麥', '🌾', 'yellow', '大麥是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['無糖麥片', '🥣', 'yellow', '無糖麥片是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['全麥餅皮', '🫓', 'yellow', '全麥餅皮是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['飯糰', '🍙', 'yellow', '飯糰是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['毛豆', '🫛', 'yellow', '毛豆有蛋白質，幫助長肌肉，黃燈吃適量就好。'],
    ['黃豆', '🫘', 'yellow', '黃豆有蛋白質，幫助長肌肉，黃燈吃適量就好。'],
    ['黑豆', '🫘', 'yellow', '黑豆有蛋白質，幫助長肌肉，黃燈吃適量就好。'],
    ['無糖紅豆', '🫘', 'yellow', '無糖紅豆有蛋白質，幫助長肌肉，黃燈吃適量就好。'],
    ['無糖綠豆', '🫘', 'yellow', '無糖綠豆有蛋白質，幫助長肌肉，黃燈吃適量就好。'],
    ['鷹嘴豆', '🫘', 'yellow', '鷹嘴豆有蛋白質，幫助長肌肉，黃燈吃適量就好。'],
    ['扁豆', '🫘', 'yellow', '扁豆有蛋白質，幫助長肌肉，黃燈吃適量就好。'],
    ['豆腐', '🍢', 'yellow', '豆腐有蛋白質，幫助長肌肉，黃燈吃適量就好。'],
    ['豆干', '🍢', 'yellow', '豆干有蛋白質，幫助長肌肉，黃燈吃適量就好。'],
    ['蒸蛋', '🍮', 'yellow', '蒸蛋有蛋白質，幫助長肌肉，黃燈吃適量就好。'],
    ['水煮蛋', '🥚', 'yellow', '水煮蛋有蛋白質，幫助長肌肉，黃燈吃適量就好。'],
    ['少油荷包蛋', '🍳', 'yellow', '少油荷包蛋有蛋白質，幫助長肌肉，黃燈吃適量就好。'],
    ['去皮雞腿', '🍗', 'yellow', '去皮雞腿有蛋白質，幫助長肌肉，黃燈吃適量就好。'],
    ['烤雞翅', '🍗', 'yellow', '烤雞翅有蛋白質，幫助長肌肉，黃燈吃適量就好。'],
    ['鴨肉', '🦆', 'yellow', '鴨肉有蛋白質，幫助長肌肉，黃燈吃適量就好。'],
    ['羊肉', '🍖', 'yellow', '羊肉有蛋白質，幫助長肌肉，黃燈吃適量就好。'],
    ['鮭魚', '🐟', 'yellow', '鮭魚有蛋白質，幫助長肌肉，黃燈吃適量就好。'],
    ['鮪魚', '🐟', 'yellow', '鮪魚有蛋白質，幫助長肌肉，黃燈吃適量就好。'],
    ['鯖魚', '🐟', 'yellow', '鯖魚有蛋白質，幫助長肌肉，黃燈吃適量就好。'],
    ['秋刀魚', '🐟', 'yellow', '秋刀魚有蛋白質，幫助長肌肉，黃燈吃適量就好。'],
    ['虱目魚', '🐟', 'yellow', '虱目魚有蛋白質，幫助長肌肉，黃燈吃適量就好。'],
    ['鱸魚', '🐟', 'yellow', '鱸魚有蛋白質，幫助長肌肉，黃燈吃適量就好。'],
    ['花枝', '🦑', 'yellow', '花枝有蛋白質，幫助長肌肉，黃燈吃適量就好。'],
    ['透抽', '🦑', 'yellow', '透抽有蛋白質，幫助長肌肉，黃燈吃適量就好。'],
    ['蛤蜊', '🦪', 'yellow', '蛤蜊有蛋白質，幫助長肌肉，黃燈吃適量就好。'],
    ['牡蠣', '🦪', 'yellow', '牡蠣有蛋白質，幫助長肌肉，黃燈吃適量就好。'],
    ['干貝', '🦪', 'yellow', '干貝有蛋白質，幫助長肌肉，黃燈吃適量就好。'],
    ['螃蟹', '🦀', 'yellow', '螃蟹有蛋白質，幫助長肌肉，黃燈吃適量就好。'],
    ['龍蝦', '🦞', 'yellow', '龍蝦有蛋白質，幫助長肌肉，黃燈吃適量就好。'],
    ['章魚', '🐙', 'yellow', '章魚有蛋白質，幫助長肌肉，黃燈吃適量就好。'],
    ['火雞肉', '🦃', 'yellow', '火雞肉有蛋白質，幫助長肌肉，黃燈吃適量就好。'],
    ['瘦豬排', '🥩', 'yellow', '瘦豬排有蛋白質，幫助長肌肉，黃燈吃適量就好。'],
    ['無糖優酪乳', '🥛', 'yellow', '無糖優酪乳有鈣質和蛋白質，選無糖的，黃燈喝適量就好。'],
    ['無糖希臘優格', '🥣', 'yellow', '無糖希臘優格有鈣質和蛋白質，選無糖的，黃燈喝適量就好。'],
    ['杏仁', '🌰', 'yellow', '杏仁營養豐富但熱量比較高，黃燈吃一小份適量就好。'],
    ['腰果', '🌰', 'yellow', '腰果營養豐富但熱量比較高，黃燈吃一小份適量就好。'],
    ['核桃', '🌰', 'yellow', '核桃營養豐富但熱量比較高，黃燈吃一小份適量就好。'],
    ['開心果', '🌰', 'yellow', '開心果營養豐富但熱量比較高，黃燈吃一小份適量就好。'],
    ['葵花子', '🌻', 'yellow', '葵花子營養豐富但熱量比較高，黃燈吃一小份適量就好。'],
    ['南瓜子', '🎃', 'yellow', '南瓜子營養豐富但熱量比較高，黃燈吃一小份適量就好。'],
    ['芝麻', '⚪', 'yellow', '芝麻營養豐富但熱量比較高，黃燈吃一小份適量就好。'],
    ['花生', '🥜', 'yellow', '花生營養豐富但熱量比較高，黃燈吃一小份適量就好。'],
    ['榛果', '🌰', 'yellow', '榛果營養豐富但熱量比較高，黃燈吃一小份適量就好。'],
    ['酪梨', '🥑', 'yellow', '酪梨營養豐富但熱量比較高，黃燈吃一小份適量就好。'],
    ['橄欖', '🫒', 'yellow', '橄欖營養豐富但熱量比較高，黃燈吃一小份適量就好。'],
    ['無糖花生醬', '🥜', 'yellow', '無糖花生醬營養豐富但熱量比較高，黃燈吃一小份適量就好。'],
    ['壽司', '🍣', 'yellow', '壽司是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['全麥三明治', '🥪', 'yellow', '全麥三明治是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['墨西哥捲餅', '🌯', 'yellow', '墨西哥捲餅是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['印度烤餅', '🫓', 'yellow', '印度烤餅是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['原味爆米花', '🍿', 'yellow', '原味爆米花是主食，給身體能量，黃燈吃適量，配蔬菜和蛋白質更好。'],
    ['檸檬汽水', '🥤', 'red', '檸檬汽水加了很多糖，紅燈要少喝，口渴喝白開水。'],
    ['沙士', '🥤', 'red', '沙士加了很多糖，紅燈要少喝，口渴喝白開水。'],
    ['奶茶', '🧋', 'red', '奶茶加了很多糖，紅燈要少喝，口渴喝白開水。'],
    ['加糖紅茶', '🧋', 'red', '加糖紅茶加了很多糖，紅燈要少喝，口渴喝白開水。'],
    ['冬瓜茶', '🧋', 'red', '冬瓜茶加了很多糖，紅燈要少喝，口渴喝白開水。'],
    ['加糖青草茶', '🧋', 'red', '加糖青草茶加了很多糖，紅燈要少喝，口渴喝白開水。'],
    ['養樂多', '🧃', 'red', '養樂多加了很多糖，紅燈要少喝，口渴喝白開水。'],
    ['調味乳', '🥛', 'red', '調味乳加了很多糖，紅燈要少喝，口渴喝白開水。'],
    ['巧克力牛奶', '🥛', 'red', '巧克力牛奶加了很多糖，紅燈要少喝，口渴喝白開水。'],
    ['草莓牛奶', '🥛', 'red', '草莓牛奶加了很多糖，紅燈要少喝，口渴喝白開水。'],
    ['奶昔', '🥤', 'red', '奶昔加了很多糖，紅燈要少喝，口渴喝白開水。'],
    ['加糖冰沙', '🍧', 'red', '加糖冰沙加了很多糖，紅燈要少喝，口渴喝白開水。'],
    ['思樂冰', '🍧', 'red', '思樂冰加了很多糖，紅燈要少喝，口渴喝白開水。'],
    ['加糖豆漿', '🥛', 'red', '加糖豆漿加了很多糖，紅燈要少喝，口渴喝白開水。'],
    ['加糖優酪乳', '🧃', 'red', '加糖優酪乳加了很多糖，紅燈要少喝，口渴喝白開水。'],
    ['蜂蜜檸檬飲', '🍯', 'red', '蜂蜜檸檬飲加了很多糖，紅燈要少喝，口渴喝白開水。'],
    ['黑糖珍珠鮮奶', '🧋', 'red', '黑糖珍珠鮮奶加了很多糖，紅燈要少喝，口渴喝白開水。'],
    ['罐裝咖啡加糖', '☕', 'red', '罐裝咖啡加糖加了很多糖，紅燈要少喝，口渴喝白開水。'],
    ['霜淇淋', '🍦', 'red', '霜淇淋有很多糖，吃多容易蛀牙，紅燈要少吃。'],
    ['雪糕', '🍦', 'red', '雪糕有很多糖，吃多容易蛀牙，紅燈要少吃。'],
    ['冰棒', '🍦', 'red', '冰棒有很多糖，吃多容易蛀牙，紅燈要少吃。'],
    ['加糖漿剉冰', '🍧', 'red', '加糖漿剉冰有很多糖，吃多容易蛀牙，紅燈要少吃。'],
    ['加糖水豆花', '🍮', 'red', '加糖水豆花有很多糖，吃多容易蛀牙，紅燈要少吃。'],
    ['加糖仙草', '🍮', 'red', '加糖仙草有很多糖，吃多容易蛀牙，紅燈要少吃。'],
    ['加糖愛玉', '🍮', 'red', '加糖愛玉有很多糖，吃多容易蛀牙，紅燈要少吃。'],
    ['粉圓', '🧋', 'red', '粉圓有很多糖，吃多容易蛀牙，紅燈要少吃。'],
    ['加糖芋圓', '🍡', 'red', '加糖芋圓有很多糖，吃多容易蛀牙，紅燈要少吃。'],
    ['糖葫蘆', '🍡', 'red', '糖葫蘆有很多糖，吃多容易蛀牙，紅燈要少吃。'],
    ['棉花糖', '🍭', 'red', '棉花糖有很多糖，吃多容易蛀牙，紅燈要少吃。'],
    ['軟糖', '🍬', 'red', '軟糖有很多糖，吃多容易蛀牙，紅燈要少吃。'],
    ['含糖口香糖', '🍬', 'red', '含糖口香糖有很多糖，吃多容易蛀牙，紅燈要少吃。'],
    ['巧克力餅乾', '🍪', 'red', '巧克力餅乾有很多糖，吃多容易蛀牙，紅燈要少吃。'],
    ['夾心餅乾', '🍪', 'red', '夾心餅乾有很多糖，吃多容易蛀牙，紅燈要少吃。'],
    ['威化餅', '🍪', 'red', '威化餅有很多糖，吃多容易蛀牙，紅燈要少吃。'],
    ['蛋捲', '🍪', 'red', '蛋捲有很多糖，吃多容易蛀牙，紅燈要少吃。'],
    ['鳳梨酥', '🍍', 'red', '鳳梨酥有很多糖，吃多容易蛀牙，紅燈要少吃。'],
    ['月餅', '🥮', 'red', '月餅有很多糖，吃多容易蛀牙，紅燈要少吃。'],
    ['杯子蛋糕', '🧁', 'red', '杯子蛋糕有很多糖，吃多容易蛀牙，紅燈要少吃。'],
    ['起司蛋糕', '🍰', 'red', '起司蛋糕有很多糖，吃多容易蛀牙，紅燈要少吃。'],
    ['提拉米蘇', '🍰', 'red', '提拉米蘇有很多糖，吃多容易蛀牙，紅燈要少吃。'],
    ['馬卡龍', '🍪', 'red', '馬卡龍有很多糖，吃多容易蛀牙，紅燈要少吃。'],
    ['布朗尼', '🍫', 'red', '布朗尼有很多糖，吃多容易蛀牙，紅燈要少吃。'],
    ['加糖漿鬆餅', '🥞', 'red', '加糖漿鬆餅有很多糖，吃多容易蛀牙，紅燈要少吃。'],
    ['可頌', '🥐', 'red', '可頌有很多糖，吃多容易蛀牙，紅燈要少吃。'],
    ['菠蘿麵包', '🍞', 'red', '菠蘿麵包有很多糖，吃多容易蛀牙，紅燈要少吃。'],
    ['煉乳吐司', '🍞', 'red', '煉乳吐司有很多糖，吃多容易蛀牙，紅燈要少吃。'],
    ['果醬吐司', '🍞', 'red', '果醬吐司有很多糖，吃多容易蛀牙，紅燈要少吃。'],
    ['泡芙', '🧁', 'red', '泡芙有很多糖，吃多容易蛀牙，紅燈要少吃。'],
    ['炸薯餅', '🥔', 'red', '炸薯餅油比較多，紅燈要少吃，偶爾吃一點就好。'],
    ['炸雞翅', '🍗', 'red', '炸雞翅油比較多，紅燈要少吃，偶爾吃一點就好。'],
    ['鹹酥雞', '🍗', 'red', '鹹酥雞油比較多，紅燈要少吃，偶爾吃一點就好。'],
    ['炸魷魚', '🦑', 'red', '炸魷魚油比較多，紅燈要少吃，偶爾吃一點就好。'],
    ['炸甜不辣', '🍢', 'red', '炸甜不辣油比較多，紅燈要少吃，偶爾吃一點就好。'],
    ['貢丸', '🍢', 'red', '貢丸是加工食品，鹽和油比較多，紅燈要少吃。'],
    ['午餐肉', '🥓', 'red', '午餐肉是加工食品，鹽和油比較多，紅燈要少吃。'],
    ['火腿', '🍖', 'red', '火腿是加工食品，鹽和油比較多，紅燈要少吃。'],
    ['德國香腸', '🌭', 'red', '德國香腸是加工食品，鹽和油比較多，紅燈要少吃。'],
    ['臘腸', '🌭', 'red', '臘腸是加工食品，鹽和油比較多，紅燈要少吃。'],
    ['肉鬆', '🍖', 'red', '肉鬆是加工食品，鹽和油比較多，紅燈要少吃。'],
    ['肉乾', '🍖', 'red', '肉乾是加工食品，鹽和油比較多，紅燈要少吃。'],
    ['科學麵', '🍜', 'red', '科學麵油比較多，紅燈要少吃，偶爾吃一點就好。'],
    ['玉米脆片', '🌽', 'red', '玉米脆片油比較多，紅燈要少吃，偶爾吃一點就好。'],
    ['起司玉米片', '🧀', 'red', '起司玉米片油比較多，紅燈要少吃，偶爾吃一點就好。'],
    ['披薩', '🍕', 'red', '披薩油比較多，紅燈要少吃，偶爾吃一點就好。'],
    ['漢堡', '🍔', 'red', '漢堡油比較多，紅燈要少吃，偶爾吃一點就好。'],
    ['炸雞漢堡', '🍔', 'red', '炸雞漢堡油比較多，紅燈要少吃，偶爾吃一點就好。'],
    ['起司薯條', '🍟', 'red', '起司薯條油比較多，紅燈要少吃，偶爾吃一點就好。'],
    ['蔥油餅', '🫓', 'red', '蔥油餅油比較多，紅燈要少吃，偶爾吃一點就好。'],
    ['煎蘿蔔糕', '🍢', 'red', '煎蘿蔔糕油比較多，紅燈要少吃，偶爾吃一點就好。'],
    ['炸臭豆腐', '🍢', 'red', '炸臭豆腐油比較多，紅燈要少吃，偶爾吃一點就好。'],
    ['蚵仔煎', '🍳', 'red', '蚵仔煎油比較多，紅燈要少吃，偶爾吃一點就好。'],
    ['大腸包小腸', '🌭', 'red', '大腸包小腸是加工食品，鹽和油比較多，紅燈要少吃。'],
    ['炸排骨', '🍖', 'red', '炸排骨油比較多，紅燈要少吃，偶爾吃一點就好。'],
    ['糖醋排骨', '🍖', 'red', '糖醋排骨有很多糖，吃多容易蛀牙，紅燈要少吃。'],
    ['東坡肉', '🍖', 'red', '東坡肉油比較多，紅燈要少吃，偶爾吃一點就好。'],
    ['肥肉滷肉飯', '🍚', 'red', '肥肉滷肉飯油比較多，紅燈要少吃，偶爾吃一點就好。'],
    ['美乃滋', '🥚', 'red', '美乃滋油比較多，紅燈要少吃，偶爾吃一點就好。'],
    ['蜂蜜', '🍯', 'red', '蜂蜜有很多糖，吃多容易蛀牙，紅燈要少吃。'],
    ['果醬', '🍓', 'red', '果醬有很多糖，吃多容易蛀牙，紅燈要少吃。']
  ];
  // 珊珊選擇題格式：[題目, 正解, 干擾1, 干擾2, 解析, emoji（答對回饋顯示，不在題目洩答）]
  const BODY_G12_QUIZ_RAW = [
    // 身體部位與功能 30
    ['它在胸口裡咚咚跳，把血液送到全身，是什麼？','心臟','肺臟','胃部','心臟像幫浦一樣，把血液送到全身。','❤️'],
    ['呼吸時胸口裡一脹一縮，負責交換空氣的是什麼？','肺臟','心臟','肝臟','肺臟吸進氧氣，排出二氧化碳。','🫁'],
    ['想事情、記東西、指揮身體動作的是什麼？','腦部','胃部','胸部','腦部負責思考、記憶和控制身體。','🧠'],
    ['吃下去的食物先到哪裡攪拌消化？','胃部','肺臟','心臟','胃部會攪拌食物，幫助消化。','🍽️'],
    ['咬碎蘋果和餅乾，靠的是什麼？','牙齒','舌頭','嘴唇','牙齒可以切斷和磨碎食物。','🦷'],
    ['說話和吃東西時會張開的是什麼？','嘴巴','鼻子','耳朵','嘴巴是說話和吃東西的入口。','👄'],
    ['長在頭頂上，可以保暖和保護頭皮的是什麼？','頭髮','眉毛','睫毛','頭髮能保護頭皮，也能保暖。','💇'],
    ['連接頭和身體，讓頭可以轉動的是什麼？','脖子','肩膀','手腕','脖子支撐頭部，也讓頭能轉動。','🧣'],
    ['寫字、拿鉛筆和拍手時主要用什麼？','雙手','雙腳','肩膀','雙手能抓握東西，做精細動作。','🙌'],
    ['走路、跑步和跳躍時踩在地上的是什麼？','雙腳','雙手','膝蓋','雙腳支撐身體，幫助移動。','👣'],
    ['手臂中間可以彎曲的關節叫什麼？','手肘','手腕','肩膀','手肘讓前臂可以彎曲和伸直。','💪'],
    ['腿中間可以彎曲，蹲下時會用到的關節叫什麼？','膝蓋','腳踝','手肘','膝蓋讓小腿可以彎曲和伸直。','🦵'],
    ['背書包時，書包靠著身體的哪個部位？','背部','胸部','肚子','背部支撐身體，也能背負物品。','🎒'],
    ['呼吸時會起伏，裡面保護心和肺的是什麼？','胸部','肚子','背部','胸部裡有心臟和肺臟，需要保護。','🛡️'],
    ['吃太飽時會覺得脹脹的是哪裡？','肚子','胸部','脖子','肚子裡有胃，吃太飽會覺得脹。','🍔'],
    ['連接手臂和身體，扛東西時會用力的是什麼？','肩膀','手肘','膝蓋','肩膀連接手臂，讓手能抬高轉動。','🏋️'],
    ['手指和腳趾末端硬硬的，剪掉還會再長的是什麼？','指甲','頭髮','牙齒','指甲保護指尖，剪掉後會慢慢長出。','💅'],
    ['笑的時候兩邊會鼓起來，紅紅的部位叫什麼？','臉頰','額頭','下巴','臉頰在嘴巴兩旁，笑時會鼓起。','😊'],
    ['大人摸你有沒有發燒，常先摸哪裡？','額頭','下巴','脖子','額頭的溫度能初步感覺是否發燒。','🤒'],
    ['嚼東西時，嘴巴下方上下移動的是什麼？','下巴','額頭','臉頰','下巴移動能幫助牙齒咀嚼食物。','😬'],
    ['數數、比讚和捏東西時會用到什麼？','手指','腳趾','手腕','手指靈活，能抓、捏和指東西。','☝️'],
    ['穿襪子時，最前面一根根小小的是什麼？','腳趾','手指','腳踝','腳趾幫助站穩和保持平衡。','🦶'],
    ['戴手錶的地方，連接手和手臂的是什麼？','手腕','手肘','肩膀','手腕讓手可以轉動和彎曲。','⌚'],
    ['連接腳和小腿，扭到時會痛的是什麼？','腳踝','膝蓋','手腕','腳踝讓腳可以上下和左右活動。','🧦'],
    ['受傷時流出來紅色的液體是什麼？','血液','汗水','眼淚','血液把氧氣和養分送到全身。','🩸'],
    ['食物消化後吸收營養，肚子裡長長彎彎的是什麼？','腸道','胃部','喉嚨','腸道吸收食物中的營養和水分。','🍜'],
    ['幫助身體解毒和儲存能量的器官是什麼？','肝臟','腎臟','肺臟','肝臟能解毒，也能儲存能量。','🛡️'],
    ['過濾血液、製造尿液的器官是什麼？','腎臟','肝臟','心臟','腎臟過濾血液，排出多餘水分。','💧'],
    ['吞口水和咳嗽時，脖子裡面的通道叫什麼？','喉嚨','鼻子','嘴巴','喉嚨是食物和空氣經過的通道。','🗣️'],
    ['坐椅子時，身體下面軟軟靠著椅面的是什麼？','屁股','背部','肚子','屁股有肌肉和脂肪，坐著時能緩衝。','🪑'],
    // 感官／骨骼／肌肉／皮膚 30
    ['看書、看顏色和看遠方，靠的是什麼？','眼睛','耳朵','鼻子','眼睛接收光線，讓我們看見東西。','👀'],
    ['聽音樂、聽老師說話，靠的是什麼？','耳朵','眼睛','嘴巴','耳朵接收聲音，讓我們聽見。','👂'],
    ['聞花香和食物香味，靠的是什麼？','鼻子','舌頭','耳朵','鼻子能分辨不同的氣味。','👃'],
    ['嚐到糖果甜甜的，主要靠什麼？','舌頭','牙齒','嘴唇','舌頭能嚐出甜、鹹、酸、苦。','👅'],
    ['摸到冰塊冷冷的、沙子粗粗的，靠的是什麼？','皮膚','頭髮','指甲','皮膚有觸覺，能感覺冷熱和粗細。','✋'],
    ['眼睛上方一條毛，擋住汗水流進眼睛的是什麼？','眉毛','睫毛','頭髮','眉毛能擋汗水，保護眼睛。','🤨'],
    ['眼睛邊緣一排小毛，擋灰塵的是什麼？','睫毛','眉毛','頭髮','睫毛能擋住灰塵，保護眼睛。','👁️'],
    ['眨眼時蓋住眼睛、讓眼睛休息的是什麼？','眼皮','眉毛','睫毛','眼皮眨動能濕潤和保護眼睛。','😌'],
    ['眼睛中間黑黑的小圓，光線從這裡進去，叫什麼？','瞳孔','眼皮','眉毛','瞳孔讓光線進入眼睛，幫助看見。','⚫'],
    ['舌頭上許多小小突起，負責嚐味道的是什麼？','味蕾','牙齒','嘴唇','味蕾能分辨甜、鹹、酸、苦等味道。','🍓'],
    ['身體裡硬硬的，支撐我們站直的是什麼？','骨頭','肌肉','皮膚','骨頭支撐身體，保護內臟。','🦴'],
    ['包住腦部、像安全帽一樣保護它的是什麼？','頭骨','肋骨','脊椎','頭骨堅硬，能保護腦部。','🪖'],
    ['胸口一根根彎彎的，保護心和肺的是什麼？','肋骨','頭骨','手骨','肋骨圍住胸腔，保護心臟和肺臟。','🩻'],
    ['背後一節一節連起來，讓身體站直的是什麼？','脊椎','肋骨','頭骨','脊椎支撐身體，也保護脊髓。','🦴'],
    ['骨頭和骨頭連接、可以彎曲的地方叫什麼？','關節','肌肉','皮膚','關節讓骨頭可以活動和彎曲。','🦵'],
    ['用力時會縮短，拉動骨頭讓身體動的是什麼？','肌肉','骨頭','皮膚','肌肉收縮時拉動骨頭，產生動作。','💪'],
    ['跑步後大腿痠痠的，是哪裡用力太多？','腿部肌肉','腿部骨頭','腿部皮膚','腿部肌肉跑步時用力，之後會覺得痠。','🏃'],
    ['胸口裡不停收縮跳動的組織叫什麼？','心肌','骨骼','皮膚','心肌不停收縮，讓心臟把血液送出去。','❤️'],
    ['天氣熱時流汗，對身體有什麼幫助？','散熱降溫','增加體重','改變顏色','流汗能帶走熱量，幫助身體降溫。','💦'],
    ['曬太陽太久皮膚變紅疼痛，是受到什麼影響？','紫外線','冷空氣','熱開水','紫外線太強會曬傷皮膚。','☀️'],
    ['皮膚擦傷後，傷口表面慢慢變硬保護傷口，叫什麼？','結痂','流汗','脫皮','結痂能保護傷口，幫助皮膚癒合。','🩹'],
    ['冬天皮膚乾乾的，擦乳液可以幫助什麼？','保濕滋潤','增加身高','改變骨頭','乳液能保濕，減少皮膚乾燥。','🧴'],
    ['骨頭裡面軟軟的組織，可以製造血液，叫什麼？','骨髓','肌肉','皮膚','骨髓能製造血液細胞。','🦴'],
    ['用耳朵聽聲音的感覺叫什麼？','聽覺','視覺','味覺','聽覺讓我們分辨聲音大小和高低。','👂'],
    ['用眼睛看東西的感覺叫什麼？','視覺','聽覺','觸覺','視覺讓我們看見顏色和形狀。','👀'],
    ['用皮膚摸東西的感覺叫什麼？','觸覺','嗅覺','味覺','觸覺讓我們感覺冷熱、痛和粗細。','✋'],
    ['喝牛奶補充什麼，能讓骨頭更強壯？','鈣質','糖分','鹽分','鈣質是骨頭強壯的重要營養。','🥛'],
    ['吃蛋和肉補充什麼，幫助肌肉生長？','蛋白質','維生素','礦物質','蛋白質幫助肌肉生長和修復。','🥚'],
    ['汗水從皮膚上小小的洞流出來，那個洞叫什麼？','毛孔','傷口','毛髮','毛孔排出汗水，幫助身體散熱。','💦'],
    ['出門前擦防曬乳，主要是保護什麼？','皮膚','骨頭','肌肉','防曬乳能保護皮膚，減少曬傷。','🌞'],
    // 衛生習慣 30
    ['吃飯前手上看起來很乾淨，珊珊應該怎麼做？','用肥皂把手洗乾淨','用袖子擦一擦就好','在褲子上抹兩下就好','看不見的細菌也會沾在手上，吃飯前要用肥皂洗手。','🧼'],
    ['上完廁所後，第一件要做的事是什麼？','沖水後用肥皂洗手','直接跑去玩玩具','先去拿點心來吃','廁所裡有很多細菌，上完廁所一定要洗手。','🚽'],
    ['洗手時要用肥皂搓多久才夠乾淨？','唱完一首生日快樂歌','隨便沖一下就好','沾到水就馬上擦乾','搓洗約二十秒，手心手背指縫都要洗到才乾淨。','🫧'],
    ['洗手時哪個地方最容易被忘記洗？','手指縫和大拇指','手掌中間的地方','手腕上面的地方','指縫和大拇指藏了許多細菌，洗手時要特別搓洗。','🖐️'],
    ['摸完公園的溜滑梯後想吃餅乾，應該先做什麼？','先把雙手洗乾淨','先把餅乾分給朋友','先找個地方坐下來','公共遊具上有許多人摸過，吃東西前要先洗手。','🛝'],
    ['打噴嚏時來不及拿衛生紙，最好怎麼做？','用手肘內側遮住口鼻','用雙手手掌遮住嘴巴','轉頭對著旁邊的人打','用手肘遮住口鼻，細菌就不會沾到手上再傳給別人。','🤧'],
    ['咳嗽時用衛生紙遮住嘴巴之後，應該怎麼做？','把衛生紙丟進垃圾桶再洗手','把衛生紙放回口袋裡面','把衛生紙借給同學使用','用過的衛生紙有很多細菌，要丟掉並洗手。','🗑️'],
    ['流鼻涕時，正確的做法是什麼？','用衛生紙輕輕擤鼻涕','用袖子直接擦鼻子','用手指把鼻涕抹掉','用衛生紙擤鼻涕最衛生，擤完記得洗手。','🤧'],
    ['珊珊的指甲長長了，裡面還黑黑的，應該怎麼辦？','請大人幫忙剪短指甲','用牙齒把指甲咬掉','把手指藏起來不讓人看','長指甲容易藏細菌，要定期剪短並保持乾淨。','✂️'],
    ['剪指甲時要注意什麼？','不要剪得太短傷到肉','剪得越短越乾淨越好','邊跑邊剪比較省時間','指甲剪太短會痛還可能受傷，留一點白邊剛剛好。','💅'],
    ['刷牙時牙刷應該怎麼動？','輕輕畫小圓圈刷每顆牙','用力左右來回猛刷','只刷前面看得到的牙','輕輕畫圈刷才能刷乾淨，又不會傷到牙齦。','🪥'],
    ['一天至少要刷幾次牙？','早上和睡前各刷一次','只有早上起床刷一次','只有吃完糖果才刷牙','早晚刷牙能清掉牙菌斑，保護牙齒不蛀牙。','🦷'],
    ['睡前刷完牙後，又想吃一顆糖，應該怎麼做？','忍住不吃，乖乖去睡覺','吃完糖不用再刷牙','吃完糖只喝水就好了','睡前吃糖又不刷牙，細菌整晚會蛀壞牙齒。','🍬'],
    ['牙刷用久了刷毛開花了，應該怎麼辦？','換一支新的牙刷','繼續用沒關係的','把刷毛剪掉再用','開花的刷毛刷不乾淨，要定期更換新牙刷。','🪥'],
    ['刷牙要用多少牙膏才剛好？','擠一顆豌豆大小就好','擠滿整排刷毛才夠','擠得越多刷得越乾淨','小朋友用豌豆大小的牙膏就足夠清潔牙齒了。','🫛'],
    ['吃完東西牙縫卡了菜渣，最好怎麼做？','用牙線或漱口清出來','用手指甲去摳出來','用鉛筆尖去挑出來','牙線和漱口能安全清掉牙縫裡的食物渣。','🦷'],
    ['洗澡時要特別洗乾淨哪些地方？','脖子腋下和腳趾縫','只有臉和手就好了','只有頭髮洗一洗就好','汗多又容易藏污垢的地方洗澡時要仔細洗。','🛁'],
    ['運動完流了很多汗，回家後應該怎麼做？','洗澡換上乾淨衣服','直接穿著汗衣睡覺','只用毛巾擦一擦就好','汗水和細菌留在身上會不舒服，要洗澡換衣。','🚿'],
    ['洗頭時洗髮精泡泡跑進眼睛，應該怎麼做？','用清水輕輕沖洗眼睛','用力揉眼睛把泡泡揉掉','閉著眼睛等它自己好','泡泡進眼睛要用清水沖洗，不要用力揉。','👁️'],
    ['自己的毛巾和牙刷可以借給好朋友用嗎？','不可以，要用自己的','可以，好朋友沒關係','可以，洗過就沒關係','毛巾牙刷會沾細菌，每個人要用自己的才衛生。','🪥'],
    ['在學校想上廁所卻覺得廁所很髒，應該怎麼做？','告訴老師並勇敢去上','一直憋著不上廁所','少喝水就不想上廁所','憋尿對身體不好，有困難要告訴老師幫忙。','🚽'],
    ['上廁所時應該注意什麼才衛生？','用衛生紙擦乾淨再沖水','上完直接跑出去玩','站在馬桶上面上廁所','擦乾淨和沖水能保持廁所衛生，也保護自己。','🧻'],
    ['手上有小傷口時，應該怎麼做？','洗乾淨貼上OK繃','用舌頭舔一舔就好','把傷口露著去玩沙','傷口要清潔並保護起來，才不會被細菌感染。','🩹'],
    ['玩完沙坑後手腳都是沙，回家第一件事做什麼？','洗手洗腳換乾淨衣服','直接躺到床上休息','先去冰箱拿東西吃','沙坑裡可能有細菌，玩完要清洗乾淨。','🏖️'],
    ['打完噴嚏手上沾到口水，接下來應該怎麼做？','馬上去把手洗乾淨','在衣服上擦一擦就好','繼續摸同學的玩具','噴嚏的口水有細菌，要洗手才不會傳染別人。','🧼'],
    ['感冒時去學校，怎樣做對同學最好？','戴口罩並勤洗手','到處咳嗽不遮嘴巴','和同學共用一個水壺','戴口罩和洗手能減少把感冒傳給同學。','😷'],
    ['耳朵癢癢的想挖耳朵，安全的做法是什麼？','請大人用棉花棒輕輕清','用鉛筆伸進去挖一挖','用手指甲用力摳一摳','亂挖耳朵會受傷，要請大人幫忙處理。','👂'],
    ['眼睛癢的時候應該怎麼做？','洗乾淨手再輕輕揉','用髒手用力揉眼睛','拿同學的毛巾來擦','髒手揉眼睛會讓眼睛生病，要先洗手。','👀'],
    ['每天換下來的內衣褲應該怎麼處理？','放進洗衣籃等著洗','明天再穿一次就好','塞回衣櫃裡面放好','貼身衣物每天要換洗，才不會滋生細菌。','🧺'],
    ['襪子穿了一天腳臭臭的，隔天應該怎麼辦？','換一雙乾淨的襪子','把襪子翻面再穿一天','噴香水就繼續穿它','每天換乾淨襪子，腳才不會臭也不易生病。','🧦'],
    // 睡眠／運動／喝水／飲食習慣 30
    ['珊珊晚上九點還不想睡，明天要上學，應該怎麼做？','關燈躺好準備睡覺','繼續看卡通看到半夜','玩玩具玩到累了再睡','小朋友需要充足睡眠，早睡明天才有精神。','🌙'],
    ['小一小二的小朋友一天大約要睡多久？','大約九到十一小時','大約五到六小時就好','睡越少越有時間玩','充足睡眠能幫助長高，也讓頭腦更聰明。','😴'],
    ['睡前做什麼事最能幫助睡好覺？','聽故事或看繪本放鬆','玩刺激的電動遊戲','吃很多零食和飲料','睡前放鬆心情，身體更容易進入睡眠。','📖'],
    ['睡前一直看平板電腦，會發生什麼事？','眼睛累了還不容易睡著','會睡得特別香特別快','眼睛會變得更明亮','螢幕的光會讓大腦以為還是白天，變得難睡。','📱'],
    ['早上起床後覺得很累沒精神，可能是因為什麼？','昨晚睡得太晚太少','昨晚睡得太早太多','昨天運動得太少了','睡不夠會讓人沒精神，要早點上床睡覺。','🥱'],
    ['午睡睡太久，晚上會怎麼樣？','晚上會睡不著覺','晚上會睡得更香甜','晚上會更早想睡覺','午睡太久會影響晚上睡眠，睡一小段就好。','💤'],
    ['睡覺的房間怎樣最適合睡覺？','安靜黑暗又涼爽舒適','開著大燈亮亮的睡','放著吵鬧音樂睡覺','安靜黑暗的環境最能幫助身體好好休息。','🛏️'],
    ['運動前要先做什麼才不會受傷？','先做暖身伸展運動','馬上全力衝刺跑步','先吃飽飯再去運動','暖身能讓肌肉準備好，減少運動傷害。','🤸'],
    ['跑步跑到一半覺得很喘很累，應該怎麼做？','放慢速度休息一下','硬撐著繼續用力跑','馬上坐下大口喝冰水','累了要休息調整呼吸，不要硬撐傷身體。','🏃'],
    ['每天運動對身體有什麼好處？','讓骨頭肌肉更強壯','讓身體變得更疲累','讓人變得不想吃飯','規律運動能強健體魄，也讓心情變好。','💪'],
    ['下雨天不能去公園運動，可以怎麼做？','在家跳繩或做體操','整天躺著看電視就好','什麼都不做等天晴','在家也能活動身體，不用等天氣放晴。','🌧️'],
    ['騎腳踏車時要戴什麼保護自己？','戴上安全帽保護頭','戴上太陽眼鏡就好','什麼都不用戴最涼快','安全帽能在跌倒時保護頭部不受重傷。','🚲'],
    ['運動時穿什麼鞋子最安全？','合腳的運動鞋','拖鞋跑起來最輕鬆','光著腳跑最自然','運動鞋能保護腳，也比較不容易跌倒扭傷。','👟'],
    ['運動完口很渴，應該怎麼喝水？','小口小口慢慢喝水','一次灌下一大瓶冰水','忍著不喝等吃飯再說','運動後要補水，慢慢喝身體吸收得更好。','💧'],
    ['天氣很熱在外面玩，怎樣才不會中暑？','多喝水並到陰涼處休息','一直曬太陽不要休息','穿厚外套把汗逼出來','天熱要補水休息，避免身體過熱中暑。','☀️'],
    ['每天要喝多少水才夠？','渴了就喝並定時補水','一天只喝一杯就夠了','只喝飲料不用喝水','身體需要水分，定時喝水比渴了才喝更好。','🥤'],
    ['口渴時喝什麼對身體最好？','喝白開水最健康','喝汽水最解渴最好','喝奶茶最有營養了','白開水沒有糖分，是最好的解渴選擇。','💧'],
    ['早上起床後喝一杯水有什麼好處？','幫助身體醒過來排毒','會讓肚子變得很痛','會讓人更想睡覺了','起床喝水能補充夜裡失去的水分，喚醒身體。','🌅'],
    ['水壺裡的水放了好幾天，還可以喝嗎？','倒掉換新鮮的水再喝','繼續喝沒關係的啦','加一點糖就可以喝了','放久的水容易滋生細菌，要每天換新鮮水。','🫗'],
    ['吃飯時應該怎麼吃才健康？','慢慢吃並細嚼慢嚥','狼吞虎嚥吃得越快越好','邊看電視邊隨便吃','細嚼慢嚥幫助消化，也比較不會吃太撐。','🍽️'],
    ['吃飯吃到什麼程度剛剛好？','吃到七八分飽就停下','吃到肚子撐得受不了','只吃一兩口就不吃了','吃太撐會讓胃不舒服，七八分飽最舒服。','😋'],
    ['早餐對小朋友為什麼重要？','給身體上午的能量','不吃早餐也沒關係','早餐可以留到中午吃','吃早餐才有力氣上課，頭腦也更專心。','🥣'],
    ['早上來不及吃早餐就去上學，會怎麼樣？','上課沒精神肚子餓','會變得更專心聰明','跑步會跑得更快了','不吃早餐身體沒能量，容易累和分心。','🏫'],
    ['吃東西前要先做什麼？','把雙手洗乾淨再吃','先舔一下手指試味道','先摸摸食物燙不燙','洗手能避免把細菌和食物一起吃進肚子。','🧼'],
    ['水果吃之前應該怎麼處理？','用清水洗乾淨再吃','拿起來直接就咬下去','在衣服上擦一擦就吃','洗水果能洗掉表面的灰塵和農藥殘留。','🍎'],
    ['掉在地上的餅乾還可以吃嗎？','不可以，要丟進垃圾桶','撿起來吹一吹就能吃','用水沖一沖就能吃了','地上的食物沾滿細菌，不能再吃進肚子。','🍪'],
    ['吃飯時挑食只吃喜歡的，會怎麼樣？','身體得不到均衡營養','會長得更高更壯了','會變得更聰明伶俐','每種食物都有不同營養，均衡吃才健康。','🥦'],
    ['晚餐吃得太晚又太飽，睡覺時會怎麼樣？','肚子不舒服睡不好','會睡得特別香甜了','會長得特別快特別高','睡前吃太飽會增加腸胃負擔，影響睡眠。','🌙'],
    ['肚子餓想吃點心時，選什麼比較好？','吃水果或喝牛奶','吃一大包洋芋片','喝一大杯含糖飲料','水果牛奶有營養又不會讓身體負擔太重。','🍌'],
    ['吃完飯馬上跑去劇烈運動，會怎麼樣？','肚子可能會痛不舒服','消化會變得更快了','會跑得比平常更快','飯後要休息一下再運動，才不會肚子痛。','🏃'],
    // 身體系統簡化 30
    ['身體裡哪個器官會不停跳動，把血液送到全身？','心臟','胃部','肺部','心臟像小幫浦，會把血液送到全身。','❤️'],
    ['把手放在胸口左邊附近，常常可以感覺到什麼？','心跳','打嗝','肚子叫','心臟在胸口裡跳動，所以能感覺到心跳。','💓'],
    ['跑完步以後，心跳通常會變得怎麼樣？','跳得更快','跳得更慢','完全停止','運動時身體需要更多氧氣，所以心跳會加快。','🏃'],
    ['血液在身體裡旅行時，會幫忙送什麼給身體？','氧氣和養分','頭髮和指甲','骨頭和牙齒','血液會把氧氣和養分送到身體各處。','🩸'],
    ['血液在身體裡走的細細通道，叫做什麼？','血管','氣管','食道','血管像道路一樣，讓血液在全身流動。','🛣️'],
    ['我們呼吸時，空氣主要會進到哪個器官？','肺','肝','腎','肺負責呼吸，讓空氣進出身體。','🫁'],
    ['吸氣時，我們從空氣中得到身體需要的什麼？','氧氣','灰塵','香味','身體需要氧氣，才能有力氣活動。','🌬️'],
    ['呼氣時，身體會把不要的廢氣送出去，這種氣叫做什麼？','二氧化碳','氧氣','水蒸氣','呼出的氣裡有身體不要的二氧化碳。','💨'],
    ['呼吸的時候，胸口會跟著怎麼動？','一脹一縮','完全不動','左右搖晃','吸氣和呼氣時，胸口會一脹一縮。','🫁'],
    ['吃下去的食物，會先在嘴巴裡被什麼弄碎？','牙齒','舌頭','嘴唇','牙齒可以把食物咬碎，比較好消化。','🦷'],
    ['嘴巴裡的口水，對吃東西有什麼幫助？','讓食物變濕好吞','讓食物變冰','讓食物消失','口水能讓食物變濕，幫助吞嚥和消化。','💧'],
    ['食物經過食道後，會進到哪個像袋子的器官？','胃','心臟','膀胱','胃像袋子，會把食物攪拌消化。','🍲'],
    ['食物的養分主要在哪裡被身體吸收？','小腸','大腸','胃部','小腸會吸收食物裡的養分給身體用。','🍎'],
    ['沒有被吸收的食物渣渣，最後會變成什麼排出？','大便','汗水','眼淚','食物渣渣最後會變成大便排出身體。','🚽'],
    ['哪個器官會幫忙處理身體裡不要的東西？','肝臟','耳朵','膝蓋','肝臟會幫忙清理身體裡不要的東西。','🧹'],
    ['想事情、記東西和做決定，主要靠哪個器官？','大腦','肺部','胃部','大腦負責思考、記憶和控制身體。','🧠'],
    ['身體各處把感覺送到大腦，是靠什麼傳消息？','神經','頭髮','指甲','神經像電線，會把消息傳給大腦。','⚡'],
    ['頭骨包住大腦，主要是為了什麼？','保護大腦','讓頭變重','幫助呼吸','堅硬的頭骨可以保護裡面的大腦。','💀'],
    ['胸口的肋骨，主要保護裡面的哪些器官？','心臟和肺','胃和腸','眼睛和耳朵','肋骨像籠子，保護心臟和肺。','🩻'],
    ['骨頭在身體裡有什麼重要工作？','支撐身體','消化食物','製造眼淚','骨頭能支撐身體，讓我們站得直。','🦴'],
    ['我們跑步、跳躍和拿東西，是靠什麼出力？','肌肉','皮膚','頭髮','肌肉收縮出力，讓身體可以活動。','💪'],
    ['皮膚包住全身，最重要的工作是什麼？','保護身體','消化食物','聽聲音','皮膚能保護身體，不讓細菌輕易進去。','🛡️'],
    ['天氣很熱時流汗，可以幫助身體怎麼樣？','變涼快','變更高','變更重','流汗能幫助身體散熱，變得涼快。','💦'],
    ['眼睛裡黑黑的圓圈，在暗的地方會變大，是為了什麼？','讓更多光進來','讓眼睛變色','讓眼淚流出','瞳孔變大能讓更多光進眼睛，看得更清楚。','👀'],
    ['耳朵除了聽聲音，還能幫助我們保持什麼？','身體平衡','身體溫暖','食物消化','耳朵能幫助我們保持身體平衡。','👂'],
    ['舌頭上面有小小的味蕾，可以幫助我們感覺什麼？','食物味道','聲音大小','光線明暗','味蕾能讓我們嚐到酸甜苦辣的味道。','👅'],
    ['哪個器官會把血液裡多餘的水和廢物變成尿？','腎臟','心臟','肺部','腎臟會過濾血液，做出尿液。','🫘'],
    ['尿液在排出去以前，會先存在哪個器官裡？','膀胱','胃部','大腦','膀胱像小袋子，會先存住尿液。','🎈'],
    ['身體裡哪一種血球，會幫忙打跑進來的細菌？','白血球','紅血球','血小板','白血球像小士兵，會對抗細菌。','⚪'],
    ['睡覺對大腦和身體有什麼好處？','幫助長大和休息','讓頭髮變長','讓牙齒消失','睡覺能讓身體休息，也幫助我們長大。','😴'],
    // 安全／受傷／生病情境 30
    ['跌倒擦破皮流一點血，第一件事應該怎麼做？','告訴大人處理','自己塗藥膏','用泥土蓋住','受傷要先告訴大人，請大人幫忙清理傷口。','🩹'],
    ['撞到頭後覺得頭暈想吐，應該怎麼做？','馬上告訴大人','繼續跑來跑去','自己吃止痛藥','撞到頭不舒服要馬上告訴大人，必要時看醫生。','🤕'],
    ['流鼻血時，正確的做法是哪一個？','坐下低頭捏鼻子並告訴大人','仰頭讓血流回去','用力擤鼻子','流鼻血要坐下身體微向前，捏住鼻子並告訴大人。','👃'],
    ['被熱水燙到皮膚紅痛，應該先怎麼做？','用流動冷水沖並告訴大人','塗牙膏在傷口上','用冰塊直接敷很久','燙傷要先用流動冷水沖，再告訴大人處理。','💧'],
    ['覺得身體很熱、沒力氣，量體溫發現發燒，應該怎麼做？','告訴大人休息喝水','自己拿退燒藥吃','去操場跑步流汗','發燒要告訴大人，休息喝水，必要時看醫生。','🌡️'],
    ['牙齒痛到睡不著，應該怎麼做？','告訴大人看牙醫','自己拔掉牙齒','吃很多糖果止痛','牙痛要告訴大人，請牙醫檢查治療。','🦷'],
    ['肚子痛得很厲害，應該怎麼做？','告訴大人看醫生','自己吃家裡的藥','吃很多零食壓住','肚子痛要告訴大人，不要自己亂吃藥。','🤢'],
    ['沙子跑進眼睛很刺痛，應該怎麼做？','不揉眼睛告訴大人','用力揉眼睛','用髒手挖出來','眼睛進沙不要揉，要告訴大人幫忙處理。','👁️'],
    ['被蜜蜂螫到又痛又腫，應該怎麼做？','告訴大人看醫生','自己擠出毒液','繼續去抓蜜蜂','被蜜蜂螫要告訴大人，腫痛嚴重時要看醫生。','🐝'],
    ['手指被刀割到流血，應該怎麼做？','用乾淨布壓住並告訴大人','把血甩到地上','自己貼很多膠帶','割傷流血要用乾淨布壓住，並馬上告訴大人。','🩸'],
    ['扭到腳踝腫起來走路很痛，應該怎麼做？','停下來告訴大人','繼續跳繩運動','自己用力拉腳','扭傷要停下來休息，並告訴大人處理。','🦶'],
    ['吃東西噎到咳不停、說不出話，應該怎麼做？','大聲求救找大人','自己喝一大口水','跑去廁所躲起來','噎到很危險，要馬上大聲求救找大人幫忙。','🆘'],
    ['吃完東西全身起紅疹又很癢，應該怎麼做？','告訴大人看醫生','自己吃過敏藥','用力抓破皮膚','起紅疹可能是過敏，要告訴大人並看醫生。','🔴'],
    ['耳朵痛又聽不清楚，應該怎麼做？','告訴大人看醫生','用棉花棒深挖','自己滴不明藥水','耳朵痛不要亂挖，要告訴大人看醫生。','👂'],
    ['喉嚨痛吞口水很痛，應該怎麼做？','告訴大人多喝水','大聲唱歌練喉嚨','自己吃大人的藥','喉嚨痛要告訴大人，喝水休息，必要時看醫生。','🗣️'],
    ['吐了好幾次覺得沒力氣，應該怎麼做？','告訴大人看醫生','吃很多油炸食物','自己吃止吐藥','一直嘔吐要告訴大人，必要時看醫生。','🤮'],
    ['拉肚子很多次口很渴，應該怎麼做？','告訴大人喝水看醫生','不喝水忍耐就好','自己吃止瀉藥','拉肚子要告訴大人補充水分，嚴重時看醫生。','🚽'],
    ['在太陽下玩到頭暈想吐，應該怎麼做？','到陰涼處告訴大人','繼續在太陽下跑','穿更厚的衣服','頭暈可能是中暑，要到陰涼處並告訴大人。','☀️'],
    ['被狗咬傷流血，應該怎麼做？','沖洗傷口告訴大人看醫生','追回去打狗','自己塗口水就好','被狗咬要沖洗傷口，告訴大人並看醫生。','🐶'],
    ['不小心吞下小玩具，應該怎麼做？','馬上告訴大人','自己用手催吐','假裝沒事繼續玩','吞下異物要馬上告訴大人，不要自己催吐。','🧸'],
    ['看到桌上有不認識的藥丸，應該怎麼做？','不吃並告訴大人','吃一顆看看味道','分給同學一起吃','不認識的藥不能吃，要告訴大人。','💊'],
    ['從高處跌下來手很痛不敢動，應該怎麼做？','不亂動告訴大人','自己用力拉直手','繼續爬上去玩','跌傷很痛不要亂動，要告訴大人看醫生。','🦴'],
    ['頭很癢一直抓，發現有小蟲子，應該怎麼做？','告訴大人處理','和同學共用梳子','自己噴殺蟲劑','頭上有蟲要告訴大人，請大人幫忙處理。','🪮'],
    ['一直咳嗽又發燒，應該怎麼做？','戴口罩告訴大人看醫生','對著同學咳嗽','自己吃咳嗽藥水','咳嗽發燒要告訴大人，必要時看醫生。','😷'],
    ['吃飯前洗手，主要是為了什麼？','洗掉手上細菌','讓手變香而已','讓飯變好吃','洗手能洗掉細菌，減少生病的機會。','🧼'],
    ['騎腳踏車時戴安全帽，是為了保護什麼？','頭部','手臂','肚子','安全帽能保護頭部，跌倒時減少受傷。','⛑️'],
    ['游泳時腳抽筋很痛，應該怎麼做？','大聲喊大人求救','自己游到更深處','閉氣沉到水底','抽筋要大聲求救，請大人或救生員幫忙。','🏊'],
    ['看到漂亮的野果不知道能不能吃，應該怎麼做？','不吃並問大人','先吃一口試試','摘回家自己煮','不認識的野果不能吃，要先問大人。','🍒'],
    ['有人觸電倒在地上，應該怎麼做？','不碰他大聲找大人','用手拉他起來','用水潑他叫醒','觸電很危險，不要碰他，要馬上找大人求救。','⚡'],
    ['身體不舒服又不知道原因，最安全的做法是什麼？','告訴大人看醫生','自己上網找藥吃','忍耐不說出來','不舒服要告訴大人，由醫生檢查最安全。','🏥'],
  ];
  // Vic 格式：[題目, 正解, 干擾1, 干擾2, 干擾3, 解析]
  const BODY_G3_RAW = [
    ['跑步時心跳變快，主要原因是？', '身體需要更多氧氣和營養，心臟加速把血液送出去', '心臟在提醒我們該睡覺了', '血液變少了', '骨頭在幫忙跳動', '運動時肌肉需要更多氧氣，心臟跳快一點，把血液送得更快。'],
    ['心臟在身體裡的主要工作是？', '像幫浦一樣把血液送到全身', '消化食物', '製造骨頭', '過濾空氣', '心臟不停收縮，把血液送到全身，再把血液收回來。'],
    ['血液流經肺部時，會發生什麼事？', '把二氧化碳交出去，帶走新鮮氧氣', '變成骨頭', '把食物切碎', '製造汗水', '血液在肺裡交換氣體：放下二氧化碳，帶走氧氣送給全身。'],
    ['我們呼出的氣裡，哪一種氣體變多了？', '二氧化碳', '氧氣', '氮氣', '氫氣', '身體用掉氧氣產生二氧化碳，再經由肺呼出去。'],
    ['呼吸時，空氣依序經過哪裡？', '鼻子→氣管→肺', '嘴巴→胃→肺', '耳朵→氣管→心臟', '鼻子→食道→胃', '空氣從鼻子或嘴巴進入，經過氣管到達肺，在肺裡交換氧氣。'],
    ['用鼻子呼吸有什麼好處？', '鼻毛和鼻腔能擋灰塵、溫暖空氣', '可以吃東西更快', '讓骨頭變硬', '讓頭髮長更快', '鼻子能過濾灰塵、加濕和溫暖空氣，比一直用嘴巴呼吸好。'],
    ['打嗝或嗆到時，食物和空氣的通道為什麼要分開？', '避免食物跑進氣管造成嗆咳', '讓聲音變大', '讓牙齒更整齊', '讓血液流更快', '吞嚥時會暫時蓋住氣管入口，食物才會進食道而不是氣管，所以吃東西不要邊笑邊吞。'],
    ['骨頭在身體裡有什麼功用？', '支撐身體、保護內臟', '消化食物', '製造聲音', '過濾血液', '骨骼支撐身體、保護腦和心臟等重要器官，還和肌肉一起讓我們活動。'],
    ['頭骨最重要的功用是？', '保護裡面的腦', '幫助消化', '製造血液的聲音', '讓頭髮變色', '頭骨像安全帽一樣包住腦，保護它不受撞擊。'],
    ['肋骨主要保護哪兩個器官？', '心臟和肺', '胃和腸', '眼睛和耳朵', '肝和腎', '一根根肋骨圍成胸腔，保護心臟和肺。'],
    ['我們能彎曲手肘，是因為骨頭之間有？', '關節', '牙齒', '血管', '神經末梢', '骨頭相接的地方叫關節，讓手肘、膝蓋可以彎曲活動。'],
    ['肌肉和骨頭如何合作讓手臂彎起來？', '肌肉收縮，拉動骨頭', '骨頭自己變短', '血液把手臂推起來', '皮膚把手臂拉起來', '肌肉收縮時拉動骨頭，關節就彎曲，動作就完成了。'],
    ['想讓骨頭強壯，哪一組習慣最好？', '喝牛奶、曬太陽、常運動', '只吃糖果、多喝汽水', '整天坐著不動', '不吃蔬菜', '鈣質、維生素D（曬太陽幫助身體製造）和運動，都能幫助骨頭強壯。'],
    ['食物進到嘴巴後，第一步消化是？', '牙齒咬碎、口水幫忙分解', '胃酸立刻把食物變成血液', '骨頭把食物磨碎', '肺把食物吹小', '消化從嘴巴開始：牙齒咀嚼，口水也開始分解食物。'],
    ['食物離開嘴巴後，依序經過哪裡？', '食道→胃→小腸→大腸', '氣管→肺→胃', '食道→肺→小腸', '胃→食道→大腸', '食物經食道到胃攪拌分解，再到小腸吸收營養，最後大腸吸收水分。'],
    ['小腸最重要的工作是？', '吸收食物裡的營養', '製造骨頭', '把空氣送進血液', '讓心臟跳動', '小腸內壁有很多絨毛，把營養吸收進血液送到全身。'],
    ['大腸主要負責什麼？', '吸收水分，形成糞便', '吸收氧氣', '製造牙齒', '分解聲音', '大腸吸收剩餘食物的水分，剩下的形成糞便排出體外。'],
    ['細嚼慢嚥對消化有什麼幫助？', '食物變小塊，胃比較好處理', '讓牙齒變少', '讓血液變甜', '讓骨頭變軟', '慢慢咬碎食物，胃和腸的工作會比較輕鬆，也比較不容易嗆到。'],
    ['吃太快又吃太飽，肚子不舒服時應該？', '休息一下，下次慢慢吃、吃八分飽', '立刻跑步消化', '再吃一碗', '喝很多汽水', '吃太快太飽會讓胃負擔大，休息並調整吃法；如果一直不舒服要告訴大人。'],
    ['牙齒表面的琺瑯質有什麼功用？', '保護牙齒，是身體最硬的組織', '製造口水', '讓牙齒變甜', '幫助呼吸', '琺瑯質包在牙齒外面保護它，但怕酸和細菌，所以要刷牙少吃糖。'],
    ['蛀牙是怎麼形成的？', '細菌利用糖產生酸，慢慢侵蝕牙齒', '牙齒自己融化', '喝水太多', '刷牙太認真', '嘴裡的細菌吃糖產生酸，酸會侵蝕牙齒形成蛀洞，所以吃甜食後要漱口刷牙。'],
    ['正確刷牙方式是哪一個？', '刷毛斜貼牙齦，輕輕小幅度刷，每次約兩分鐘', '用力橫刷越快越好', '只刷前面看得到的地方', '不用牙膏乾刷就好', '刷牙要刷到每一面和牙齦邊緣，力氣太大反而傷牙齦。'],
    ['牙線或牙間刷的功用是？', '清掉牙齒縫裡牙刷刷不到的食物渣', '讓牙齒變白發光', '代替刷牙', '讓嘴巴變香就好', '牙縫容易卡食物渣，用牙線清乾淨可以減少蛀牙。'],
    ['乳牙換成恆齒，大約從幾歲開始？', '六歲左右', '一歲', '十五歲', '三十歲', '大約六歲開始換牙，恆齒要用一輩子，要好好保護。'],
    ['腦和脊髓合起來叫做？', '中樞神經系統', '消化系統', '呼吸系統', '骨骼系統', '腦和脊髓是中樞神經，負責接收訊息和指揮身體。'],
    ['手碰到很燙的東西會立刻縮回來，是因為？', '反射動作保護身體', '骨頭自己決定', '血液變熱', '肌肉在睡覺', '反射讓身體先躲開危險，不用等大腦慢慢想，保護我們不受傷。'],
    ['眼睛的瞳孔在暗的地方會？', '變大，讓更多光進來', '變小', '消失', '變成方形', '瞳孔會依光線調整大小：暗處變大、亮處變小。'],
    ['耳朵裡哪個構造幫助我們保持平衡？', '內耳的半規管', '耳垂', '耳垢', '耳骨的聲音', '內耳除了聽聲音，還有半規管幫助身體保持平衡。'],
    ['皮膚有什麼重要功用？', '保護身體、感覺冷熱痛、調節體溫', '消化食物', '製造骨頭', '吸收氧氣', '皮膚是身體的防護衣，也能感覺觸碰和冷熱，流汗還能散熱。'],
    ['流汗最主要的功用是？', '蒸發帶走熱量，幫身體降溫', '排出所有毒素', '讓皮膚變色', '製造血液', '汗水蒸發會帶走熱量，運動或天熱時幫助身體降溫，所以要補充水分。'],
    ['發燒時，正確的態度是？', '告訴大人、休息喝水，必要時就醫', '自己亂吃藥', '泡冰水澡', '繼續劇烈運動', '發燒是身體在對抗病菌的反應之一，要告訴大人評估，不要自己亂吃藥。'],
    ['感冒時咳嗽打噴嚏，怎麼做最能保護別人？', '戴口罩、摀口鼻、勤洗手', '對著別人咳', '共用杯子', '不洗手摸食物', '口罩和洗手能減少病菌傳播，生病時多休息。'],
    ['洗手為什麼要用肥皂搓二十秒？', '肥皂能包住並帶走細菌病毒', '讓手變香就好', '讓指甲變長', '讓皮膚變白', '肥皂加上搓洗和沖水，能把手上的病菌沖掉，只用水沖效果差很多。'],
    ['傷口流血時，第一步應該？', '用乾淨紗布或布壓住止血並告訴大人', '用髒手摸傷口', '繼續玩不管它', '塗口水', '先壓住止血、保持乾淨並告訴大人，嚴重時要就醫處理。'],
    ['扭傷腳踝腫起來，當下應該？', '停止活動、休息冰敷並告訴大人', '繼續跑跳', '用力按摩腫起來的地方', '泡熱水', '扭傷先休息、冰敷、抬高，告訴大人；若很痛或不能走要就醫。'],
    ['小學生每天大約需要睡多久？', '九到十一小時', '四小時', '六小時', '十四小時以上', '學齡兒童需要約九到十一小時睡眠，睡飽學習和生長都更好。'],
    ['睡覺時身體在做什麼？', '修復身體、整理記憶、分泌生長激素', '完全停止運作', '消化骨頭', '製造牙齒', '睡眠幫助身體修復、腦整理白天學到的東西，也和生長有關。'],
    ['每天運動對身體的好處不包括哪一個？', '讓骨頭變脆', '讓心臟更強壯', '幫助睡眠', '讓肌肉有力氣', '規律運動讓心肺、肌肉和骨頭都更健康，也幫助睡眠和心情。'],
    ['運動時口渴、頭暈，應該？', '停下來到陰涼處休息喝水，告訴大人', '硬撐繼續跑', '喝很多汽水', '不喝水', '運動要適時補水，頭暈不舒服要停下來休息並告訴大人。'],
    ['一天喝水的好習慣是？', '分次喝白開水，不要等很渴才喝', '只喝含糖飲料', '一天只喝一口', '睡前一次喝很多', '身體需要水分，分次喝白開水最好，含糖飲料不能代替水。'],
    ['早餐對上午的學習有什麼幫助？', '補充能量，讓腦和身體有精神', '讓人想睡覺', '沒有任何幫助', '讓牙齒變整齊', '睡了一晚身體需要能量，吃營養早餐，上午比較有精神專心。'],
    ['看螢幕一段時間後，保護眼睛的方法是？', '看遠處休息、保持距離和亮度適中', '把螢幕貼近眼睛', '在全暗房間看', '用力揉眼睛', '適時休息看遠處、保持距離，能減少眼睛疲勞。'],
    ['腎臟在身體裡的主要工作是？', '過濾血液，把多餘的水分和廢物做成尿液排出', '消化食物', '製造骨頭', '把空氣送進血液', '腎臟像過濾器，清理血液裡的廢物，做成尿液排出去，所以要喝足夠的水。'],
    ['肝臟有什麼重要功用？', '幫助分解有害物質，也能儲存能量', '製造牙齒', '吸收氧氣', '讓心臟跳動', '肝臟幫身體處理吃進去的物質、儲存能量，是很大的化學工廠。'],
    ['血液裡負責帶氧氣的是？', '紅血球', '白血球', '血小板', '血漿裡的水', '紅血球帶著氧氣送到全身，再把二氧化碳帶回肺部。'],
    ['血液裡負責對抗病菌的是？', '白血球', '紅血球', '血小板', '骨頭', '白血球是身體的守衛，發現病菌時會去對抗它。'],
    ['受傷流血時，幫助血液凝固止血的是？', '血小板', '紅血球', '白血球', '汗水', '血小板會聚集在傷口，幫助形成血塊止血。'],
    ['我們摸到的脈搏是什麼？', '心跳推動血液，在血管上形成的跳動', '骨頭在振動', '肌肉在抽筋', '皮膚在呼吸', '心臟每跳一下，就把血液往外推，在手腕等地方能摸到脈搏。'],
    ['打疫苗的主要目的是？', '訓練免疫系統先認識病菌，之後能更快對抗', '讓骨頭變硬', '讓眼睛看得更清楚', '補充身體的水分', '疫苗讓免疫系統先練習認識病菌，真正遇到時能更快保護身體。'],
    ['流鼻血時，正確的做法是？', '身體微微前傾，捏住鼻翼，告訴大人', '頭往後仰，讓血流回去', '用力擤鼻子', '躺平睡覺不管它', '流鼻血要前傾、捏住鼻翼幾分鐘，不要仰頭；如果流很久不停，要告訴大人就醫。'],
    ['被熱水燙到時，第一步應該？', '用流動的冷水沖傷口，並告訴大人', '塗牙膏或醬油', '把水泡弄破', '用冰塊直接敷很久', '燙傷先用冷水沖降溫（沖、脫、泡、蓋、送），不要亂塗東西，嚴重時要就醫。'],
    ['天氣很熱，頭暈想吐、臉很紅時，應該？', '到陰涼處休息、降溫喝水，告訴大人', '繼續在太陽下跑', '穿更厚的衣服', '喝很多含糖飲料', '太熱不舒服可能是身體過熱，要到陰涼處休息補水；如果意識不清或一直嘔吐，要立刻就醫。'],
    ['蛋白質對身體的主要功用是？', '幫助生長和修復肌肉等組織', '讓頭髮變色', '製造聲音', '過濾空氣', '肉、蛋、奶、豆類裡的蛋白質，是身體生長和修復的材料。'],
    ['米飯、麵條裡的碳水化合物主要提供什麼？', '身體活動需要的能量', '骨頭的硬度', '血液的顏色', '牙齒的琺瑯質', '碳水化合物是身體主要的能量來源，吃適量才有力氣活動和學習。'],
    ['蔬菜水果裡的膳食纖維有什麼幫助？', '幫助腸道蠕動，排便比較順暢', '讓骨頭變脆', '讓血液變甜', '代替喝水', '纖維加上足夠的水分和運動，能幫助腸道蠕動，減少便秘。'],
    ['多吃蔬菜水果，能補充哪一種營養素？', '維生素', '只有脂肪', '只有鹽', '塑膠微粒', '蔬果有豐富的維生素和纖維，每天都要吃足夠的蔬菜和水果。'],
    ['紅肉和深綠色蔬菜裡的鐵質，能幫助身體？', '製造紅血球', '製造牙齒', '吸收氧氣進肺', '讓皮膚變白', '鐵質是製造紅血球需要的材料，均衡飲食就能攝取到。'],
    ['處理生肉和熟食時，為什麼要分開砧板和刀具？', '避免生食的細菌污染熟食', '讓食物變好吃', '節省洗碗的時間', '讓肉變得更嫩', '生食可能有細菌，和熟食分開處理、煮熟再吃，比較不會吃壞肚子。'],
    ['食物放太久、味道變怪時，應該？', '不要吃，告訴大人處理', '加熱後照樣吃', '只吃一小口試試', '分給別人吃', '變質的食物可能有大量細菌，不要吃；食物要冷藏保存並注意期限。'],
    ['感冒鼻塞時覺得食物沒味道，是因為？', '聞不到香味，味覺和嗅覺會一起影響風味', '舌頭壞掉了', '食物真的沒味道', '牙齒變少了', '我們感受食物的風味靠舌頭和鼻子一起工作，鼻塞時就會覺得不好吃。'],
    ['天氣很冷時身體發抖，是為了？', '肌肉快速收縮產生熱量，讓身體暖和', '把骨頭抖鬆', '製造汗水', '讓血液變冷', '發抖是身體產熱的方式；天冷要穿夠衣服、活動身體。'],
    ['骨頭裡的骨髓有什麼功用？', '製造紅血球、白血球和血小板', '消化食物', '儲存尿液', '產生聲音', '骨髓是製造血球的工廠，藏在骨頭裡面被保護著。'],
    ['關節裡的軟骨有什麼功用？', '像墊子一樣緩衝，減少骨頭摩擦', '製造血液', '吸收營養', '讓肌肉變大', '軟骨包在骨頭末端，讓關節活動順暢、減少摩擦和撞擊。'],
    ['書包太重時，保護脊椎的好習慣是？', '兩邊肩帶都背、調整好長度，書包不要太重', '只背一邊肩帶', '把書包拖在地上走', '彎著腰背書包', '雙肩背、肩帶調好、減少不必要的重量，能減輕脊椎負擔。'],
    ['每天到戶外活動，對眼睛有什麼好處？', '能幫助預防近視，讓眼睛放鬆', '讓眼睛變色', '讓瞳孔消失', '代替睡眠', '白天戶外光線充足、能看遠方，對預防近視有幫助，也要記得休息。']
  ];
  const BODY_LIGHTS = [
    { key: 'green', emoji: '🟢', name: '綠燈', sub: '多吃' },
    { key: 'yellow', emoji: '🟡', name: '黃燈', sub: '適量' },
    { key: 'red', emoji: '🔴', name: '紅燈', sub: '少吃' }
  ];
  function buildBodyBank(level) {
    if (level === 'k') return BODY_K_RAW.map((r, i) => ({
      id: `body_k_${i + 1}`, prompt: r[0],
      opts: [{ emoji: r[1], text: r[2] }, { emoji: r[3], text: r[4] }, { emoji: r[5], text: r[6] }],
      ans: r[2], tip: r[7]
    }));
    if (level === 'g12') {
      const perLight = { green: 0, yellow: 0, red: 0 };
      const foods = [];
      BODY_G12_RAW.forEach((r, i) => {
        if (perLight[r[2]] >= 40) return;
        perLight[r[2]]++;
        foods.push({
          id: `body_g12_${i + 1}`, kind: 'food', food: r[0], emoji: r[1], light: r[2], tip: r[3],
          prompt: `你是小醫生。「${r[0]}」應該放進哪一個營養紅綠燈？`
        });
      });
      const quiz = BODY_G12_QUIZ_RAW.map((r, i) => ({
        id: `body_g12_q${i + 1}`, kind: 'quiz', prompt: r[0],
        opts: [r[1], r[2], r[3]], ans: r[1], tip: r[4], emoji: r[5]
      }));
      return foods.concat(quiz);
    }
    return BODY_G3_RAW.map((r, i) => ({
      id: `body_g3_${i + 1}`, prompt: r[0], opts: [r[1], r[2], r[3], r[4]], ans: r[1], tip: r[5]
    }));
  }
  // Ollie 全注音：量詞題庫注音字典＋本遊戲缺字
  const BODY_ZY_EXTRA = {
    '身':'ㄕㄣ','體':'ㄊㄧˇ','醫':'ㄧ','生':'ㄕㄥ','照':'ㄓㄠˋ','顧':'ㄍㄨˋ','眼':'ㄧㄢˇ','睛':'ㄐㄧㄥ',
    '耳':'ㄦˇ','朵':'ㄉㄨㄛˇ','鼻':'ㄅㄧˊ','子':'ㄗˇ','嘴':'ㄗㄨㄟˇ','巴':'ㄅㄚ˙','牙':'ㄧㄚˊ','齒':'ㄔˇ',
    '舌':'ㄕㄜˊ','頭':'ㄊㄡˊ','手':'ㄕㄡˇ','腳':'ㄐㄧㄠˇ','腿':'ㄊㄨㄟˇ','臂':'ㄅㄧˋ','髮':'ㄈㄚˇ','臉':'ㄌㄧㄢˇ',
    '心':'ㄒㄧㄣ','臟':'ㄗㄤˋ','腦':'ㄋㄠˇ','骨':'ㄍㄨˇ','指':'ㄓˇ','甲':'ㄐㄧㄚˇ','趾':'ㄓˇ','肺':'ㄈㄟˋ',
    '唇':'ㄔㄨㄣˊ','眉':'ㄇㄟˊ','毛':'ㄇㄠˊ','血':'ㄒㄧㄝˇ','液':'ㄧˋ','刷':'ㄕㄨㄚ','洗':'ㄒㄧˇ','咳':'ㄎㄜˊ',
    '嗽':'ㄙㄡˋ','噴':'ㄆㄣ','嚏':'ㄊㄧˋ','涕':'ㄊㄧˋ','剪':'ㄐㄧㄢˇ','汗':'ㄏㄢˋ','曬':'ㄕㄞˋ',
    '渴':'ㄎㄜˇ','餓':'ㄜˋ','累':'ㄌㄟˋ','燈':'ㄉㄥ','癢':'ㄧㄤˇ','痛':'ㄊㄨㄥˋ','跌':'ㄉㄧㄝ','擦':'ㄘㄚ',
    '傷':'ㄕㄤ','熱':'ㄖㄜˋ','睡':'ㄕㄨㄟˋ','澡':'ㄗㄠˇ','果':'ㄍㄨㄛˇ','垃':'ㄌㄜˋ','圾':'ㄙㄜˋ','桶':'ㄊㄨㄥˇ',
    '東':'ㄉㄨㄥ','顏':'ㄧㄢˊ','見':'ㄐㄧㄢˋ','形':'ㄒㄧㄥˊ','狀':'ㄓㄨㄤˋ','光':'ㄍㄨㄤ','夠':'ㄍㄡˋ','聲':'ㄕㄥ',
    '離':'ㄌㄧˊ','聞':'ㄨㄣˊ','味':'ㄨㄟˋ','碎':'ㄙㄨㄟˋ','嚐':'ㄔㄤˊ','鹹':'ㄒㄧㄢˊ','道':'ㄉㄠˋ','步':'ㄅㄨˋ',
    '撐':'ㄔㄥ','躍':'ㄩㄝˋ','抬':'ㄊㄞˊ','揮':'ㄏㄨㄟ','撲':'ㄆㄨ','像':'ㄒㄧㄤˋ','浦':'ㄆㄨˇ','飽':'ㄅㄠˇ',
    '覺':'ㄐㄧㄠˋ','精':'ㄐㄧㄥ','穩':'ㄨㄣˇ','擋':'ㄉㄤˇ','先':'ㄒㄧㄢ','什':'ㄕㄣˊ','麼':'ㄇㄜ˙','菌':'ㄐㄩㄣˋ',
    '肚':'ㄉㄨˋ','泥':'ㄋㄧˊ','摸':'ㄇㄛ','廁':'ㄘㄜˋ','所':'ㄙㄨㄛˇ','蛀':'ㄓㄨˋ','洞':'ㄉㄨㄥˋ','怎':'ㄗㄣˇ',
    '摀':'ㄨˇ','丟':'ㄉㄧㄡ','亂':'ㄌㄨㄢˋ','輕':'ㄑㄧㄥ','袖':'ㄒㄧㄡˋ','易':'ㄧˋ','藏':'ㄘㄤˊ','髒':'ㄗㄤ',
    '換':'ㄏㄨㄢˋ','濕':'ㄕ','理':'ㄌㄧˇ','陰':'ㄧㄣ','休':'ㄒㄧㄡ','息':'ㄒㄧˊ','汽':'ㄑㄧˋ','偶':'ㄡˇ',
    '爾':'ㄦˇ','平':'ㄆㄧㄥˊ','久':'ㄐㄧㄡˇ','揉':'ㄖㄡˊ','樣':'ㄧㄤˋ','近':'ㄐㄧㄣˋ','暗':'ㄢˋ','弱':'ㄖㄨㄛˋ',
    '自':'ㄗˋ','己':'ㄐㄧˇ','挖':'ㄨㄚ','告':'ㄍㄠˋ','訴':'ㄙㄨˋ','檢':'ㄐㄧㄢˇ','查':'ㄔㄚˊ','拔':'ㄅㄚˊ',
    '繃':'ㄅㄥ','清':'ㄑㄧㄥ','受':'ㄕㄡˋ','衝':'ㄔㄨㄥ','刺':'ㄘˋ','躺':'ㄊㄤˇ','半':'ㄅㄢˋ','咖':'ㄎㄚ',
    '啡':'ㄈㄟ','塵':'ㄔㄣˊ','環':'ㄏㄨㄢˊ','境':'ㄐㄧㄥˋ','健':'ㄐㄧㄢˋ','確':'ㄑㄩㄝˋ','部':'ㄅㄨˋ','位':'ㄨㄟˋ',
    '慣':'ㄍㄨㄢˋ','答':'ㄉㄚˊ',
    '腕':'ㄨㄢˋ','踝':'ㄏㄨㄞˊ','較':'ㄐㄧㄠˋ','肩':'ㄐㄧㄢ','膀':'ㄅㄤˇ','膝':'ㄒㄧ','肘':'ㄓㄡˇ','痠':'ㄙㄨㄢ','曲':'ㄑㄩ','碰':'ㄆㄥˋ',
    '額':'ㄜˊ','頰':'ㄐㄧㄚˊ','屁':'ㄆㄧˋ','股':'ㄍㄨˇ','胸':'ㄒㄩㄥ','胃':'ㄨㄟˋ','化':'ㄏㄨㄚˋ','攪':'ㄐㄧㄠˇ','拌':'ㄅㄢˋ','腸':'ㄔㄤˊ',
    '病':'ㄅㄧㄥˋ','罩':'ㄓㄠˋ','漱':'ㄕㄨˋ','渣':'ㄓㄚ','沖':'ㄔㄨㄥ','楚':'ㄔㄨˇ','鬆':'ㄙㄨㄥ','脫':'ㄊㄨㄛ','繼':'ㄐㄧˋ','續':'ㄒㄩˋ',
    '戶':'ㄏㄨˋ','活':'ㄏㄨㄛˊ','處':'ㄔㄨˋ','些':'ㄒㄧㄝ','纖':'ㄒㄧㄢ','維':'ㄨㄟˊ'
  };
  function bodyZyMap() {
    return Object.assign({}, (window.MEASURE_DATA && window.MEASURE_DATA.zyK) || {}, BODY_ZY_EXTRA);
  }
  // 3D 素材對照（v247 長尾全換）：Ollie 選項依文字、珊珊食物依食物名對照
  // （同 emoji 不同意思可分圖，如 🍗 雞胸肉/炸雞/雞排、🍚 白飯/糙米飯），
  // spec='en:<en-pics slug>' 重用英文圖庫／'svg:<svg3d key>'（含 lt-* 新圖），
  // pic3dHtml chunk lazy 載入、未載入保底原 emoji。紅綠燈用 lt-light-* 光球。
  const BODY_K_PIC = {
    '眼睛': 'svg:doctor-eye', '耳朵': 'svg:doctor-ear', '鼻子': 'svg:doctor-nose', '嘴巴': 'svg:doctor-mouth',
    '腳': 'en:foot', '手': 'svg:doctor-hand', '牙齒': 'svg:doctor-tooth', '指甲': 'svg:lt-fingernail', '舌頭': 'en:tongue',
    '腿': 'en:leg', '手臂': 'en:arm', '頭髮': 'en:hair', '臉': 'en:head', '心臟': 'svg:doctor-heart', '骨頭': 'en:bone',
    '腦': 'svg:doctor-brain', '手指': 'en:finger', '腳趾': 'en:toe', '肺': 'en:lung', '嘴唇': 'svg:lt-lips',
    '眉毛': 'en:eyebrow', '血液': 'svg:lt-blood-drop', '洗手': 'svg:doctor-soap', '玩泥巴': 'svg:lt-mud-puddle',
    '摸鞋子': 'en:sneakers', '直接吃餅乾': 'en:cookie', '摸臉': 'en:head', '刷牙': 'svg:doctor-toothbrush', '吃糖果': 'en:candy',
    '不洗臉': 'en:sleep', '喝可樂': 'en:soda', '吃餅乾': 'en:cookie', '摀住嘴巴': 'en:cough', '對著別人咳': 'en:megaphone',
    '對著食物咳': 'en:plate', '衛生紙': 'en:tissue-box', '用手亂揮': 'svg:dialog-wave', '對著食物': 'en:plate', '用衛生紙擦': 'en:sneeze',
    '用袖子擦': 'en:shirt', '用手抹臉': 'en:head', '剪指甲': 'en:scissors', '咬指甲': 'svg:lt-fingernail',
    '不管它': 'svg:lt-cover-eyes', '洗頭髮': 'en:shower', '戴帽子藏起來': 'en:cap', '抓一抓': 'svg:doctor-hand',
    '擦汗換衣服': 'en:shirt', '穿濕衣服睡覺': 'en:sleep', '不理它': 'svg:lt-cover-eyes', '喝水休息': 'en:water', '一直跑不休息': 'en:run',
    '穿厚外套': 'en:jacket', '白開水': 'en:water', '很多汽水': 'en:soda', '不喝水': 'en:stop-sign', '營養早餐': 'svg:lt-breakfast',
    '只吃糖果': 'en:candy', '不吃早餐': 'en:stop-sign', '看遠的地方休息': 'en:binoculars', '一直看平板': 'en:tablet',
    '用力揉眼睛': 'svg:doctor-eye', '燈光要夠亮': 'en:lightbulb', '在暗暗的地方看': 'svg:dialog-moon', '把書貼很近': 'en:book',
    '找大人幫忙': 'svg:dialog-dad', '用東西亂挖': 'svg:lt-chopsticks', '用筆挖': 'en:pencil', '告訴大人看牙醫': 'svg:dialog-pharmacist',
    '一直吃糖': 'en:candy', '自己拔牙': 'svg:doctor-tooth', '告訴大人清洗傷口': 'en:bandage', '用髒手摸': 'svg:doctor-hand',
    '熱身動一動': 'svg:lt-stretch', '直接衝刺': 'en:run', '躺著不動': 'en:sleep', '不洗手吃東西': 'en:cookie', '穿濕衣服': 'en:shirt',
    '早點睡覺': 'en:sleep', '玩平板到半夜': 'en:tablet', '喝咖啡': 'en:coffee', '用肥皂洗身體': 'svg:doctor-soap',
    '只玩水不洗': 'en:bathtub', '用髒毛巾': 'en:towel', '把水果洗乾淨': 'svg:reading-apple', '直接咬沒洗的': 'svg:lt-green-apple',
    '在地上滾一滾': 'svg:lt-apple-ground', '丟進垃圾桶': 'en:trash-can', '丟在地上': 'svg:lt-litter', '藏在口袋': 'en:pants',
    '脖子': 'en:neck', '手腕': 'en:watch', '腳踝': 'en:foot', '肩膀': 'en:shoulder', '膝蓋': 'en:knee', '手肘': 'en:elbow',
    '額頭': 'en:head', '臉頰': 'en:cheek', '下巴': 'en:chin', '屁股': 'en:sit', '背': 'en:back', '胸口': 'svg:lt-chest-body',
    '肚子': 'en:belly', '胃': 'en:stomach', '口罩': 'svg:lt-face-mask', '帽子': 'en:cap', '圍巾': 'en:scarf',
    '漱口': 'en:water', '喝汽水': 'en:soda', '剪頭髮': 'en:scissors', '用手抓一抓': 'svg:doctor-hand', '換乾襪子': 'en:socks',
    '穿濕襪子睡覺': 'en:sleep', '綁好鞋帶': 'en:sneakers', '把鞋子脫掉': 'en:foot', '繼續跑': 'en:run', '看故事書': 'en:book',
    '玩平板': 'en:tablet', '坐直、眼睛離書本遠一點': 'en:chair', '趴在桌上': 'en:sleep', '把臉貼在書上': 'en:book', '骨頭和身體更強壯': 'en:muscle',
    '眼睛變小': 'svg:doctor-eye', '牙齒變長': 'svg:doctor-tooth', '吃一些青菜': 'svg:lt-leafy-greens', '只吃肉': 'en:steak',
    '把青菜藏起來': 'svg:lt-cover-eyes'
  };
  const BODY_G12_PIC = {
    '青江菜': 'svg:lt-bok-choy', '花椰菜': 'svg:doctor-broccoli', '紅蘿蔔': 'svg:reading-carrot', '小黃瓜': 'en:cucumber',
    '番茄': 'en:tomato', '茄子': 'en:eggplant', '甜椒': 'en:bell-pepper', '洋蔥': 'en:onion', '香菇': 'en:mushroom',
    '蘋果': 'svg:reading-apple', '香蕉': 'svg:reading-banana', '水梨': 'en:pear', '葡萄': 'en:grape', '柳丁': 'en:orange',
    '西瓜': 'en:watermelon', '白開水': 'en:water', '白飯': 'en:rice', '糙米飯': 'svg:lt-brown-rice', '麵條': 'en:noodles',
    '吐司': 'en:bread', '地瓜': 'en:sweet-potato', '馬鈴薯': 'en:potato', '雞蛋': 'en:egg', '雞胸肉': 'svg:lt-chicken-breast',
    '魚肉': 'en:fish', '牛奶': 'en:milk', '起司': 'en:cheese', '堅果': 'en:peanut', '牛肉': 'en:steak', '蝦子': 'en:shrimp',
    '燕麥': 'en:oatmeal', '可樂': 'en:soda', '珍珠奶茶': 'svg:lt-bubble-tea', '薯條': 'en:french-fries',
    '炸雞': 'en:fried-chicken', '餅乾': 'en:cookie', '糖果': 'en:candy', '巧克力': 'en:chocolate', '蛋糕': 'en:cake',
    '冰淇淋': 'en:ice-cream', '甜甜圈': 'en:donut', '泡麵': 'en:ramen', '香腸': 'en:sausage', '培根': 'en:bacon',
    '含糖果汁': 'en:juice', '布丁': 'en:pudding', '高麗菜': 'en:cabbage', '菠菜': 'en:spinach', '空心菜': 'svg:lt-water-spinach',
    '芭樂': 'en:guava', '鳳梨': 'en:pineapple', '芒果': 'en:mango', '海帶': 'en:seaweed', '全麥麵包': 'svg:lt-whole-wheat-bread',
    '饅頭': 'svg:lt-steamed-bun', '玉米': 'en:corn', '無糖豆漿': 'svg:lt-soy-milk', '無糖優格': 'en:yogurt', '豬肉': 'svg:lt-pork',
    '洋芋片': 'svg:lt-potato-chips', '雞排': 'svg:lt-chicken-cutlet', '熱狗': 'en:hot-dog', '棒棒糖': 'en:lollipop',
    '含糖運動飲料': 'en:water-bottle', '奶油爆米花': 'en:popcorn',
    '大白菜': 'en:cabbage', '小白菜': 'svg:lt-bok-choy', '芥藍菜': 'svg:lt-leafy-greens',
    '地瓜葉': 'svg:lt-leafy-greens', '莧菜': 'svg:lt-leafy-greens', '龍鬚菜': 'svg:lt-leafy-greens',
    '韭菜': 'svg:lt-leafy-greens', '芹菜': 'en:celery', '青蔥': 'svg:lt-leafy-greens',
    '蒜頭': 'en:garlic', '薑': 'en:ginger', '白蘿蔔': 'en:radish',
    '櫛瓜': 'en:zucchini', '絲瓜': 'en:cucumber', '苦瓜': 'en:cucumber',
    '冬瓜': 'en:melon', '四季豆': 'en:pea', '豌豆': 'en:pea',
    '豆芽菜': 'svg:sprout', '金針菇': 'en:mushroom', '杏鮑菇': 'en:mushroom',
    '木耳': 'en:mushroom', '紫菜': 'en:seaweed', '裙帶菜': 'en:seaweed',
    '蘆筍': 'svg:lt-leafy-greens', '竹筍': 'svg:lt-leafy-greens', '秋葵': 'svg:lt-leafy-greens',
    '青木瓜': 'en:melon', '佛手瓜': 'en:pear', '甜菜根': 'en:beetroot',
    '羽衣甘藍': 'svg:lt-leafy-greens', '生菜': 'en:lettuce', '蘿蔓生菜': 'en:lettuce',
    '香菜': 'en:parsley', '九層塔': 'en:basil', '白花椰菜': 'en:cauliflower',
    '青花菜': 'svg:doctor-broccoli', '韭黃': 'svg:lt-leafy-greens', '茼蒿': 'svg:lt-leafy-greens',
    '油菜': 'svg:lt-bok-choy', 'A菜': 'svg:lt-leafy-greens', '大陸妹': 'en:lettuce',
    '娃娃菜': 'en:cabbage', '牛蒡': 'svg:reading-carrot', '櫻桃蘿蔔': 'en:radish',
    '草莓': 'en:strawberry', '藍莓': 'en:blueberry', '櫻桃': 'en:cherry',
    '水蜜桃': 'en:peach', '李子': 'en:plum', '柿子': 'en:tomato',
    '橘子': 'en:orange', '檸檬': 'svg:fruit-lemon', '葡萄柚': 'en:orange',
    '柚子': 'en:orange', '奇異果': 'svg:fruit-kiwi', '火龍果': 'svg:fruit-kiwi',
    '木瓜': 'en:melon', '哈密瓜': 'en:melon', '香瓜': 'en:melon',
    '荔枝': 'en:cherry', '龍眼': 'en:cherry', '釋迦': 'en:guava',
    '蓮霧': 'svg:reading-apple', '楊桃': 'en:starfruit', '百香果': 'en:orange',
    '桑葚': 'en:blackberry', '覆盆莓': 'en:raspberry', '黑莓': 'en:blackberry',
    '無花果': 'en:fig', '棗子': 'en:guava', '枇杷': 'en:orange',
    '金桔': 'en:orange', '山竹': 'en:grape', '紅毛丹': 'en:cherry',
    '無糖氣泡水': 'en:water', '無糖檸檬水': 'en:lemonade', '紫米飯': 'svg:lt-brown-rice',
    '五穀飯': 'svg:lt-brown-rice', '糯米飯': 'en:rice', '米粉': 'en:noodles',
    '冬粉': 'en:noodles', '烏龍麵': 'en:noodles', '蕎麥麵': 'en:noodles',
    '義大利麵': 'en:spaghetti', '水餃': 'en:dumpling', '蒸餃': 'en:dumpling',
    '小籠包': 'en:dumpling', '菜包': 'svg:lt-steamed-bun', '肉包': 'svg:lt-steamed-bun',
    '貝果': 'en:bagel', '法國麵包': 'en:bread', '餐包': 'svg:lt-bread-roll',
    '南瓜': 'en:pumpkin', '芋頭': 'en:sweet-potato', '山藥': 'en:sweet-potato',
    '蓮藕': 'svg:lt-leafy-greens', '菱角': 'en:chestnut', '栗子': 'en:chestnut',
    '藜麥': 'en:quinoa', '小米': 'en:millet', '大麥': 'en:barley',
    '無糖麥片': 'en:oatmeal', '全麥餅皮': 'en:bread', '飯糰': 'en:rice',
    '毛豆': 'en:pea', '黃豆': 'en:pea', '黑豆': 'en:pea',
    '無糖紅豆': 'en:pea', '無糖綠豆': 'en:pea', '鷹嘴豆': 'en:pea',
    '扁豆': 'en:lentil', '豆腐': 'en:cheese', '豆干': 'en:cheese',
    '蒸蛋': 'en:egg', '水煮蛋': 'en:egg', '少油荷包蛋': 'en:egg',
    '去皮雞腿': 'svg:lt-chicken-breast', '烤雞翅': 'en:chicken', '鴨肉': 'en:duck',
    '羊肉': 'en:steak', '鮭魚': 'en:salmon', '鮪魚': 'en:tuna',
    '鯖魚': 'en:fish', '秋刀魚': 'en:fish', '虱目魚': 'en:fish',
    '鱸魚': 'en:fish', '花枝': 'en:squid', '透抽': 'en:squid',
    '蛤蜊': 'en:clam', '牡蠣': 'en:oyster', '干貝': 'en:clam',
    '螃蟹': 'en:crab', '龍蝦': 'en:lobster', '章魚': 'en:octopus',
    '火雞肉': 'en:turkey', '瘦豬排': 'svg:lt-pork', '無糖優酪乳': 'en:yogurt',
    '無糖希臘優格': 'en:yogurt', '杏仁': 'en:almond', '腰果': 'en:cashew',
    '核桃': 'en:walnut', '開心果': 'en:peanut', '葵花子': 'en:sunflower',
    '南瓜子': 'en:pumpkin', '芝麻': 'en:sesame', '花生': 'en:peanut',
    '榛果': 'en:hazelnut', '酪梨': 'en:avocado', '橄欖': 'en:pea',
    '無糖花生醬': 'en:peanut', '壽司': 'en:sushi', '全麥三明治': 'en:sandwich',
    '墨西哥捲餅': 'en:burrito', '印度烤餅': 'en:bread', '原味爆米花': 'en:popcorn',
    '檸檬汽水': 'en:soda', '沙士': 'en:soda', '奶茶': 'svg:lt-bubble-tea',
    '加糖紅茶': 'en:tea', '冬瓜茶': 'en:tea', '加糖青草茶': 'en:tea',
    '養樂多': 'en:juice', '調味乳': 'en:milk', '巧克力牛奶': 'en:chocolate',
    '草莓牛奶': 'en:strawberry', '奶昔': 'en:smoothie', '加糖冰沙': 'en:smoothie',
    '思樂冰': 'en:ice-cream', '加糖豆漿': 'svg:lt-soy-milk', '加糖優酪乳': 'en:yogurt',
    '蜂蜜檸檬飲': 'en:honey', '黑糖珍珠鮮奶': 'svg:lt-bubble-tea', '罐裝咖啡加糖': 'en:coffee',
    '霜淇淋': 'en:ice-cream', '雪糕': 'en:ice-cream', '冰棒': 'en:ice-cream',
    '加糖漿剉冰': 'en:ice-cream', '加糖水豆花': 'en:pudding', '加糖仙草': 'en:pudding',
    '加糖愛玉': 'en:jelly', '粉圓': 'svg:lt-bubble-tea', '加糖芋圓': 'en:jelly',
    '糖葫蘆': 'svg:lt-tanghulu', '棉花糖': 'en:cotton-candy', '軟糖': 'en:candy',
    '含糖口香糖': 'en:candy', '巧克力餅乾': 'en:cookie', '夾心餅乾': 'en:cookie',
    '威化餅': 'en:cookie', '蛋捲': 'en:cookie', '鳳梨酥': 'en:pineapple',
    '月餅': 'en:pie', '杯子蛋糕': 'en:cupcake', '起司蛋糕': 'en:cheesecake',
    '提拉米蘇': 'en:cake', '馬卡龍': 'en:cookie', '布朗尼': 'en:brownie',
    '加糖漿鬆餅': 'en:pancake', '可頌': 'en:croissant', '菠蘿麵包': 'en:bread',
    '煉乳吐司': 'en:bread', '果醬吐司': 'en:jam', '泡芙': 'en:cupcake',
    '炸薯餅': 'en:potato', '炸雞翅': 'en:fried-chicken', '鹹酥雞': 'en:fried-chicken',
    '炸魷魚': 'en:squid', '炸甜不辣': 'en:fish', '貢丸': 'en:meatball',
    '午餐肉': 'en:bacon', '火腿': 'en:bacon', '德國香腸': 'en:sausage',
    '臘腸': 'en:sausage', '肉鬆': 'svg:lt-pork', '肉乾': 'en:steak',
    '科學麵': 'en:ramen', '玉米脆片': 'en:corn', '起司玉米片': 'en:cheese',
    '披薩': 'en:pizza', '漢堡': 'en:burger', '炸雞漢堡': 'en:burger',
    '起司薯條': 'en:french-fries', '蔥油餅': 'en:pancake', '煎蘿蔔糕': 'en:radish',
    '炸臭豆腐': 'en:cheese', '蚵仔煎': 'en:oyster', '大腸包小腸': 'en:sausage',
    '炸排骨': 'svg:lt-pork', '糖醋排骨': 'svg:lt-pork', '東坡肉': 'svg:lt-pork',
    '肥肉滷肉飯': 'en:rice', '美乃滋': 'en:egg', '蜂蜜': 'en:honey',
    '果醬': 'en:jam'
  };
  const BODY_LIGHT_PIC = {
    green: 'svg:lt-light-green', yellow: 'svg:lt-light-yellow', red: 'svg:lt-light-red'
  };
  // 回傳可直接放進 el() 的節點：3D 圖（未載入保底 emoji）
  function doctorPicNode(spec, emoji, size = '1.6em') {
    if (!spec || !window.pic3dHtml) return emoji;
    return el('span', { class: 'doctor-3d-wrap', html: window.pic3dHtml(spec, size, emoji) });
  }
  function doctorMascotNode() {
    if (!window.pic3dHtml) return el('span', { 'aria-hidden': 'true' }, '🩺');
    return el('span', {
      class: 'doctor-mascot-wrap', style: 'flex:0 0 auto', 'aria-hidden': 'true',
      html: window.pic3dHtml('svg:doctor-mascot', '3.6em', '🩺')
    });
  }

  function startBodyDoctor() {
    if (window.pic3dPreload) window.pic3dPreload(['svg:doctor-mascot']);
    const level = App.state.level;
    const isK = level === 'k';
    const battle = App.createBattle({ capBossHp: 8 });
    const monster = battle.monster();
    const bank = buildBodyBank(level);
    const queue = App.smartShuffle('bodyDoctor_' + level, bank, x => x.id);
    let idx = 0, correct = 0, mistakes = 0, ended = false, locked = false, nextTimer = null;
    const history = [];
    const zyMap = bodyZyMap();

    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $body = el('div');

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $score.textContent = `🦷 照顧好 ${correct} / ${battle.bossMaxHp()} 次`;
    }
    function zyText(str) {
      if (!isK) return document.createTextNode(str);
      const frag = document.createDocumentFragment();
      for (const ch of [...str]) frag.appendChild(zyMap[ch] ? rubyChar(ch, zyMap[ch]) : document.createTextNode(ch));
      return frag;
    }
    function roleText() {
      if (isK) return '你是小醫生，照顧身體！聽一聽，選出正確的身體部位或好習慣。';
      if (level === 'g12') return '你是小醫生，照顧身體！題目很多種：食物營養紅綠燈（🟢多吃・🟡適量・🔴少吃）、身體部位、衛生習慣和身體小常識，選出正確答案！';
      return '你是小醫生，照顧身體！用身體系統常識回答情境題，選出最正確的做法或說明。';
    }

    function show() {
      clearTimeout(nextTimer);
      if (battle.isHeroDead() || battle.isBossDead()) return finish();
      locked = false;
      updateHud();
      $body.innerHTML = '';
      const q = queue[idx % queue.length];
      const ansText = (level === 'g12' && q.kind === 'food')
        ? `${BODY_LIGHTS.find(l => l.key === q.light).emoji} ${BODY_LIGHTS.find(l => l.key === q.light).name}（${BODY_LIGHTS.find(l => l.key === q.light).sub}）`
        : q.ans;
      let hist = history.find(h => h.id === q.id);
      if (!hist) {
        hist = { id: q.id, q: q.prompt, ans: ansText, tip: q.tip, wrong: false };
        history.push(hist);
      }
      const $fb = el('div');
      const $opts = el('div', { class: 'options body-opts' + (level === 'g3' ? ' cols-2' : ' cols-3') });

      function onCorrect(btn) {
        locked = true;
        correct++;
        btn.classList.add('correct');
        $opts.querySelectorAll('.opt').forEach(b => (b.disabled = true));
        battle.hitBoss();
        App.confetti(26);
        updateHud();
        $fb.innerHTML = '';
        $fb.appendChild(el('div', { class: 'feedback good' },
          el('div', null, isK ? zyText('🎉 答對了！小醫生好棒！') : '🎉 答對了！小醫生好棒！'),
          el('span', { class: 'meaning' }, isK ? zyText(`💡 ${q.tip}`) : `💡 ${q.kind === 'quiz' && q.emoji ? q.emoji + ' ' : ''}${q.tip}`)
        ));
        const isDone = battle.isHeroDead() || battle.isBossDead();
        nextTimer = setTimeout(() => {
          if (isDone) return finish();
          idx++;
          show();
        }, isK ? 2200 : 2400);
      }
      function onWrong(btn) {
        mistakes++;
        hist.wrong = true;
        btn.classList.add('wrong');
        btn.disabled = true;
        battle.hitHero();
        updateHud();
        $fb.innerHTML = '';
        $fb.appendChild(el('div', { class: 'feedback bad' },
          isK ? zyText(`😅 再想一想喔！被 ${monster.zh} 咬一口`) : `😅 再想一想喔！被 ${monster.zh} 咬一口 (-${battle.bossAtk()} ❤️)`));
        if (battle.isHeroDead()) {
          locked = true;
          nextTimer = setTimeout(finish, 1200);
        }
      }

      if (level === 'g12' && q.kind === 'food') {
        BODY_LIGHTS.forEach(light => {
          const btn = el('button', {
            class: `opt body-light body-light-${light.key}`,
            'data-lens-wrong': light.key !== q.light ? '1' : '0',
            'data-light': light.key
          },
            el('span', { class: 'opt-emoji' }, doctorPicNode(BODY_LIGHT_PIC[light.key], light.emoji, '1.1em')),
            el('span', { class: 'body-opt-text' }, `${light.name}・${light.sub}`)
          );
          btn.addEventListener('click', () => {
            if (locked || ended || btn.disabled) return;
            if (light.key === q.light) onCorrect(btn); else onWrong(btn);
          });
          $opts.appendChild(btn);
        });
      } else if (isK) {
        shuffle(q.opts).forEach(opt => {
          const btn = el('button', {
            class: 'opt body-opt is-k',
            'data-lens-wrong': opt.text !== q.ans ? '1' : '0',
            'data-ans': opt.text
          },
            el('span', { class: 'opt-emoji' }, doctorPicNode(BODY_K_PIC[opt.text], opt.emoji)),
            el('span', { class: 'body-opt-text' }, zyText(opt.text))
          );
          btn.addEventListener('click', () => {
            if (locked || ended || btn.disabled) return;
            if (opt.text === q.ans) onCorrect(btn); else onWrong(btn);
          });
          if (window.speechSynthesis) {
            $opts.appendChild(el('div', { class: 'body-opt-row' }, btn,
              el('button', {
                type: 'button', class: 'shin-opt-speak', 'aria-label': `朗讀 ${opt.text}`,
                onclick: (e) => { e.preventDefault(); e.stopPropagation(); if (App.speak) App.speak(opt.text); }
              }, '🔊')));
          } else {
            $opts.appendChild(btn);
          }
        });
      } else {
        shuffle(q.opts).forEach(optText => {
          const btn = el('button', {
            class: 'opt body-opt meaning-opt',
            'data-lens-wrong': optText !== q.ans ? '1' : '0',
            'data-ans': optText
          }, optText);
          btn.addEventListener('click', () => {
            if (locked || ended || btn.disabled) return;
            if (optText === q.ans) onCorrect(btn); else onWrong(btn);
          });
          $opts.appendChild(btn);
        });
      }

      const $card = el('div', { class: 'question-card body-card' },
        el('div', { class: 'body-role', style: 'display:flex;align-items:center;gap:10px' },
          doctorMascotNode(),
          el('span', null, isK ? zyText(roleText()) : roleText())),
        (level === 'g12' && q.kind === 'food') ? el('div', { class: 'body-food' },
          el('span', { class: 'body-food-emoji' }, doctorPicNode(BODY_G12_PIC[q.food], q.emoji, '1.2em')),
          el('span', { class: 'body-food-name' }, q.food)
        ) : null,
        el('div', { class: 'prompt body-prompt' + (isK ? ' is-k' : '') }, isK ? zyText(`🦷 ${q.prompt}`) : `🦷 ${q.prompt}`)
      );
      if (App.speakBtn) {
        const $speak = App.speakBtn(() => q.prompt);
        if ($speak) $card.appendChild($speak);
      }
      $body.append($card, $opts, $fb);
      if (isK && App.speak) App.speak(q.prompt);
    }

    function finish() {
      ended = true;
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `被 LV.${monster.tier} ${monster.zh} 打敗了！` }
        : { emoji: '🏆', title: `身體小醫生！打倒 LV.${monster.tier} ${monster.zh}！` };
      const { extra, modal } = App.buildQuizReview(history, '🦷 身體小醫生解析');
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `照顧好 ${correct} / ${battle.bossMaxHp()} 次（失誤 ${mistakes} 次・剩餘 ${battle.heroHp()} ❤️）`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: startBodyDoctor, extra, modal
      });
    }

    updateHud();
    App.setScreen([el('div', { class: 'hud' }, $progress, $score), battle.el, $body],
      { title: `${App.levelTitle()}｜身體小醫生` });
    App.onCleanup(() => clearTimeout(nextTimer));
    show();
  }

  App.games.clockMaker = { start: startClockMaker };
  App.games.taiwanMap = { start: startTaiwanMap };
  App.games.shinchanQuiz = { start: startShinchanQuiz };
  App.games.measureQuiz = { start: startMeasureQuiz };
  App.games.magnetGame = { start: startMagnetGame };
  App.games.shopChange = { start: startShopChange, buildBank: buildShopBank, greedy: shopGreedy };
  App.games.bodyDoctor = { start: startBodyDoctor, buildBank: buildBodyBank, zyMap: bodyZyMap };
})();
