/* 🏠 生活：小小鐘錶匠、台灣縣市點點名 */
(function () {
  const { el, rand, shuffle, sample, rubyWord } = App;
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
      svgEl('circle', { cx: CX, cy: CY, r: R + 8, fill: '#ffe066', stroke: '#1b2230', 'stroke-width': 6 }),
      svgEl('circle', { cx: CX, cy: CY, r: R, fill: '#ffffff', stroke: '#1b2230', 'stroke-width': 4 }),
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

      const goNext = () => {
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
  function startTaiwanMap() {
    const mapData = window.TAIWAN_MAP;
    if (!mapData || !mapData.counties) return;

    const counties = mapData.counties;
    const isK = App.state.level === 'k';
    const battle = App.createBattle();
    const monster = battle.monster();
    const totalNeeded = battle.bossMaxHp();
    const firstHalfCount = Math.ceil(totalNeeded / 2); // 前半段看名點圖，後半段看圖選名

    let deck = shuffle(counties);
    let idx = 0, correct = 0, mistakes = 0, ended = false, locked = false;
    let current = null, mode = 'tap', nextTimer = null;
    const wrong = [];

    const $progress = el('div', { class: 'chip' });
    const $modeChip = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $prompt = el('div', { class: 'tw-prompt' });
    const $optsBox = el('div', { class: 'options tw-opts' });
    const $fb = el('div');

    // 建立真實精簡台灣 22 縣市互動 SVG 地圖
    const pathByName = new Map();
    const insetRects = (mapData.insets || []).map(ins =>
      svgEl('g', null,
        svgEl('rect', {
          x: ins.x, y: ins.y, width: ins.w, height: ins.h, rx: 10,
          fill: 'rgba(255,255,255,0.45)', stroke: '#0369a1',
          'stroke-width': 2, 'stroke-dasharray': '5,4'
        }),
        svgEl('text', {
          x: ins.x + ins.w / 2, y: ins.y + 15,
          'text-anchor': 'middle', fill: '#0369a1',
          'font-size': 11, 'font-weight': 800
        }, '離島')
      )
    );

    const REGION_COLORS = {
      '北部': '#93c5fd',
      '中部': '#a7f3d0',
      '南部': '#fde68a',
      '東部': '#ddd6fe',
      '離島': '#fed7aa'
    };

    const countyPaths = counties.map(c => {
      const p = svgEl('path', {
        d: c.d,
        class: 'tw-county',
        fill: REGION_COLORS[c.r] || '#cbd5e1',
        stroke: '#1e293b',
        'stroke-width': (c.name === '台北市' || c.name === '基隆市' || c.name === '新竹市' || c.name === '嘉義市') ? 2 : 1.5,
        'data-name': c.name
      });
      p.addEventListener('click', () => {
        if (locked || ended || mode !== 'tap') return;
        handleAnswer(c.name, p);
      });
      pathByName.set(c.name, p);
      return p;
    });

    const $mapSvg = svgEl('svg', {
      class: 'tw-svg',
      viewBox: mapData.viewBox
    },
      ...insetRects,
      ...countyPaths
    );

    function resetMapClasses() {
      pathByName.forEach(p => {
        p.classList.remove('tw-flash', 'tw-right', 'tw-wrong');
      });
      // 永遠將所有縣市依原順序排回（確保台北/基隆/新竹市/嘉義市在最上層好點擊）
      counties.forEach(c => {
        const p = pathByName.get(c.name);
        if (p) $mapSvg.appendChild(p);
      });
    }

    function updateHud() {
      $progress.textContent = `${monster.stars} LV.${monster.tier} ${monster.zh}`;
      $modeChip.textContent = mode === 'tap' ? '👆 前半段：看名點圖' : '🏷️ 後半段：看圖選名';
      $score.textContent = `🗺️ 答對 ${correct} / ${totalNeeded} 題`;
    }

    function show() {
      if (ended) return;
      if (battle.isHeroDead() || battle.isBossDead()) return finish();
      if (idx >= deck.length) deck = deck.concat(shuffle(counties));

      locked = false;
      $fb.innerHTML = '';
      $optsBox.innerHTML = '';
      resetMapClasses();

      current = deck[idx];
      // 前半段「看名點圖」，後半段「看圖選名」
      mode = correct < firstHalfCount ? 'tap' : 'pick';
      updateHud();

      if (mode === 'tap') {
        $prompt.innerHTML = '';
        $prompt.append('請在地圖上找出：', el('span', { class: 'tw-target-name' }, isK ? rubyWord(current.name, current.z) : current.name));
        $optsBox.hidden = true;
      } else {
        $prompt.textContent = '地圖上閃爍的縣市是哪一個？';
        const p = pathByName.get(current.name);
        if (p) {
          $mapSvg.appendChild(p); // 移到最上層，發光白框不會被鄰縣遮住！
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
          $optsBox.appendChild(btn);
        });
      }
    }

    function handleAnswer(pickedName, targetNode) {
      locked = true;
      const right = pickedName === current.name;
      const correctPath = pathByName.get(current.name);
      if (correctPath) {
        $mapSvg.appendChild(correctPath);
        correctPath.classList.remove('tw-flash');
        correctPath.classList.add('tw-right');
      }

      if (mode === 'pick') {
        [...$optsBox.children].forEach(b => (b.disabled = true));
        if (targetNode && targetNode.classList) targetNode.classList.add(right ? 'correct' : 'wrong');
        if (!right) {
          const rightBtn = [...$optsBox.children].find(b => b.textContent.includes(current.name));
          if (rightBtn) rightBtn.classList.add('correct');
        }
      } else if (!right && targetNode) {
        targetNode.classList.add('tw-wrong');
      }

      if (right) {
        correct++;
        battle.hitBoss();
        App.confetti(22);
      } else {
        mistakes++;
        wrong.push(current);
        battle.hitHero();
      }
      updateHud();

      const goNext = () => {
        if (battle.isHeroDead() || battle.isBossDead()) return finish();
        idx++;
        show();
      };
      $fb.appendChild(el('div', { class: 'feedback ' + (right ? 'good' : 'bad') },
        right
          ? `🗺️ 答對了！這裡是「${current.name}」（${current.r}）`
          : `🔥 你點到「${pickedName}」，答案是「${current.name}」（${current.r}）`,
        el('span', { class: 'meaning' }, `✨ 小提示：${current.tip}`),
        el('div', { style: 'margin-top:10px' },
          el('button', { class: 'pill-btn on', onclick: goNext },
            (battle.isHeroDead() || battle.isBossDead()) ? '查看結果 ▶' : '下一站 ▶'))
      ));
      nextTimer = setTimeout(goNext, right ? 2300 : 3800);
    }

    function finish() {
      ended = true;
      const lost = battle.isHeroDead();
      const c = lost
        ? { emoji: '💀', title: `被 LV.${monster.tier} ${monster.zh} 打敗了！` }
        : { emoji: '🏆', title: `環島小達人！打倒 LV.${monster.tier} ${monster.zh}！` };
      let modal = null, extra = null;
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
        extra = el('div', { style: 'margin-bottom:18px' },
          el('button', { class: 'pill-btn on', onclick: () => { modal.hidden = false; } }, `📖 查看答錯的 ${wrong.length} 個縣市小提示`)
        );
      }
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `答對 ${correct} / ${totalNeeded} 題（失誤 ${mistakes} 次・剩餘 ${battle.heroHp()} ❤️）`,
        won: !lost, tier: monster.tier, monsterName: monster.zh, perfect: battle.isPerfect(),
        retry: startTaiwanMap, extra, modal
      });
    }

    const $card = el('div', { class: 'question-card tw-card' },
      App.speakBtn(() => mode === 'tap' ? `請在地圖上找出 ${current.name}` : '地圖上閃爍的縣市是哪一個？'),
      $prompt,
      el('div', { class: 'tw-map-wrap' }, $mapSvg)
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

  App.games.clockMaker = { start: startClockMaker };
  App.games.taiwanMap = { start: startTaiwanMap };
})();
