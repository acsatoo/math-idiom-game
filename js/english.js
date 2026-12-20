/* Kindergarten English: Look & Choose (Full English UI + Hand-drawn SVGs) */
(function () {
  const { el, shuffle, sample } = App;
  const ROUND = 25;
  const IMG_VER = '8';

  function cheerEn(ratio) {
    if (ratio >= 0.9) return { emoji: '🏆', title: 'Amazing!' };
    if (ratio >= 0.7) return { emoji: '🌟', title: 'Great job!' };
    if (ratio >= 0.4) return { emoji: '👍', title: 'Nice try!' };
    return { emoji: '💪', title: 'Keep practicing!' };
  }

  function startEnPicture() {
    const isG3 = App.state.level === 'g3';
    const all = isG3 ? (window.ENGLISH_G3 || []) : (window.ENGLISH_K || []);
    const imgDir = isG3 ? 'img/en-g3' : 'img/en';
    const questions = sample(all, Math.min(ROUND, all.length));
    let idx = 0, correct = 0, timeoutId = null;
    const wrong = [];

    const $progress = el('div', { class: 'chip' });
    const $score = el('div', { class: 'chip' });
    const $body = el('div');

    App.setScreen([el('div', { class: 'hud' }, $progress, $score), $body],
      { title: isG3 ? '🎒 English｜Look & Choose' : '🧸 English｜Look & Choose' });
    App.onCleanup(() => clearTimeout(timeoutId));

    function updateHud() {
      $progress.textContent = `📝 Question ${Math.min(idx + 1, questions.length)} / ${questions.length}`;
      $score.textContent = `⭐ Score: ${correct}`;
    }

    function show() {
      clearTimeout(timeoutId);
      if (idx >= questions.length) return finish();
      updateHud();
      $body.innerHTML = '';
      window.scrollTo(0, 0);

      const item = questions[idx];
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
          src: `${imgDir}/${item.img}.svg?v=${IMG_VER}`,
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
          } else {
            correct++;
            App.confetti(25);
          }
          updateHud();
          App.sfx(right ? 'good' : 'bad');
          App.speakEn(item.w);

          const goNext = () => { idx++; show(); };
          $body.appendChild(el('div', { class: 'feedback ' + (right ? 'good' : 'bad') },
            right ? '🎉 Great job!' : 'Correct answer:',
            el('span', { class: 'en-ans' }, ` ${item.w}`),
            item.def ? el('span', { class: 'meaning' }, item.def) : null,
            el('div', { style: 'margin-top:12px' },
              el('button', { class: 'pill-btn on', onclick: goNext }, 'Next ▶'))));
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
              src: `${imgDir}/${item.img}.svg?v=${IMG_VER}`,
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
      const c = cheerEn(correct / questions.length);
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
        score: `Score: ${correct} / ${questions.length}`,
        retry: startEnPicture,
        retryLabel: '🔁 Play Again',
        menuLabel: '🎮 Other Games',
        extra, modal
      });
    }

    show();
  }

  App.games.enPicture = { start: startEnPicture };
})();
