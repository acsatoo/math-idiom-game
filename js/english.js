/* 大班英文：看圖選單字 */
(function () {
  const { el, shuffle, sample } = App;
  const ROUND = 10;

  function startEnPicture() {
    const all = window.ENGLISH_K || [];
    const questions = sample(all, Math.min(ROUND, all.length));
    let idx = 0, correct = 0, timeoutId = null;
    const wrong = [];

    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $body = el('div');

    App.setScreen([el('div', { class: 'hud' }, $progress, $score), $body],
      { title: `${App.levelTitle()}｜看圖選單字` });
    App.onCleanup(() => clearTimeout(timeoutId));

    function updateHud() {
      $progress.textContent = `📝 第 ${Math.min(idx + 1, questions.length)} / ${questions.length} 題`;
      $score.textContent = `⭐ 答對 ${correct} 題`;
    }

    function show() {
      clearTimeout(timeoutId);
      if (idx >= questions.length) return finish();
      updateHud();
      $body.innerHTML = '';
      window.scrollTo(0, 0);

      const item = questions[idx];
      const sameCat = all.filter(i => i.w !== item.w && i.e !== item.e && i.cat === item.cat);
      let others = sample(sameCat, 3);
      if (others.length < 3) {
        const used = new Set([item.w, ...others.map(o => o.w)]);
        const rest = all.filter(i => !used.has(i.w) && i.e !== item.e);
        others = others.concat(sample(rest, 3 - others.length));
      }
      const options = shuffle([item, ...others]);

      $body.appendChild(el('div', { class: 'question-card' },
        window.speechSynthesis ? el('button', {
          class: 'speak-btn', 'aria-label': '聽英文發音',
          onclick: () => App.speakEn(item.w)
        }, '🔊') : null,
        el('div', { class: 'prompt' }, `${item.cat}｜這是哪一個英文單字？`),
        el('div', { class: 'pic en-pic' }, item.e)));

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
          } else {
            correct++;
            App.confetti(25);
          }
          updateHud();
          App.sfx(right ? 'good' : 'bad');
          App.speakEn(item.w);

          const goNext = () => { idx++; show(); };
          $body.appendChild(el('div', { class: 'feedback ' + (right ? 'good' : 'bad') },
            right ? '🎉 答對了！' : '正確答案是：',
            el('span', { class: 'en-ans' }, ` ${item.w}（${item.zh}）`),
            el('div', { style: 'margin-top:12px' },
              el('button', { class: 'pill-btn on', onclick: goNext }, '下一題 ▶'))));
          timeoutId = setTimeout(goNext, 2200);
        });
        $opts.appendChild(btn);
      });
      $body.appendChild($opts);
    }

    function buildWrongModal() {
      const list = el('div', { class: 'review-list' },
        wrong.map(item =>
          el('div', { class: 'review-item' },
            el('div', { class: 'review-head' },
              el('span', { class: 'review-word' }, `${item.e} ${item.w}`),
              window.speechSynthesis ? el('button', {
                class: 'review-speak', 'aria-label': '唸出單字',
                onclick: () => App.speakEn(item.w)
              }, '🔊') : null
            ),
            el('div', { class: 'review-meaning' }, `${item.cat}：${item.zh}`)
          )
        )
      );
      const backdrop = el('div', { class: 'modal-backdrop' },
        el('div', { class: 'modal-box', onclick: (e) => e.stopPropagation() },
          el('h3', { class: 'modal-title' }, `🦉 答錯單字小複習（${wrong.length} 題）`),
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
      const c = App.cheer(correct / questions.length);
      let modal = null, extra = null;
      if (wrong.length > 0) {
        modal = buildWrongModal();
        extra = el('div', { style: 'margin-bottom:18px' },
          el('button', {
            class: 'pill-btn on',
            onclick: () => { modal.hidden = false; }
          }, `📖 查看答錯的 ${wrong.length} 個單字`)
        );
      }
      App.showResult({
        emoji: c.emoji, title: c.title,
        score: `${questions.length} 題答對 ${correct} 題`,
        retry: startEnPicture, extra, modal
      });
    }

    show();
  }

  App.games.enPicture = { start: startEnPicture };
})();
