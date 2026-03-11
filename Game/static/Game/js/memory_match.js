(function () {
  const gridEl = document.getElementById('mm-grid');
  if (!gridEl) return;

  const timeEl = document.getElementById('mm-time');
  const movesEl = document.getElementById('mm-moves');
  const overlayEl = document.getElementById('mm-overlay');
  const titleEl = document.getElementById('mm-title');
  const msgEl = document.getElementById('mm-msg');

  const SIZE = 4; // 4x4
  const ICONS = ['🍒','🍋','🍇','🍉','🍓','🍍','🥝','🍑']; // 8 pairs

  let deck = [];
  let first = null;
  let second = null;
  let lock = false;
  let moves = 0;
  let score = 0;
  let matched = 0;
  let startedAt = null;
  let timerId = null;
  let running = true;

  function setScore(v) {
    score = v;
    const el = document.getElementById('score-display');
    if (el) el.textContent = String(score);
  }

  function setMoves(v) {
    moves = v;
    if (movesEl) movesEl.textContent = String(moves);
  }

  function formatTime(ms) {
    const s = Math.max(0, Math.floor(ms / 1000));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function tickTime() {
    if (!startedAt || !timeEl) return;
    timeEl.textContent = formatTime(Date.now() - startedAt);
  }

  function showOverlay(title, msg) {
    if (!overlayEl) return;
    titleEl.textContent = title;
    msgEl.textContent = msg;
    overlayEl.classList.add('show');
  }

  function hideOverlay() {
    overlayEl?.classList.remove('show');
  }

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function buildDeck() {
    const pairs = ICONS.concat(ICONS);
    shuffle(pairs);
    deck = pairs.map((icon, idx) => ({
      id: idx,
      icon,
      flipped: false,
      matched: false
    }));
  }

  function render() {
    gridEl.innerHTML = '';
    deck.forEach(card => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mm-card';
      btn.dataset.id = String(card.id);
      if (card.flipped || card.matched) btn.classList.add('flipped');
      if (card.matched) btn.classList.add('matched');

      btn.innerHTML = `
        <div class="mm-inner">
          <div class="mm-face mm-back"></div>
          <div class="mm-face mm-front"><div class="mm-emoji">${card.icon}</div></div>
        </div>
      `;
      gridEl.appendChild(btn);
    });
  }

  function startTimerIfNeeded() {
    if (startedAt) return;
    startedAt = Date.now();
    tickTime();
    clearInterval(timerId);
    timerId = setInterval(tickTime, 250);
  }

  function byId(id) {
    return deck.find(c => c.id === id);
  }

  function flipCard(card) {
    if (card.flipped || card.matched) return;
    card.flipped = true;
    const el = gridEl.querySelector(`.mm-card[data-id="${card.id}"]`);
    if (el) el.classList.add('flipped');
  }

  function unflipCard(card) {
    card.flipped = false;
    const el = gridEl.querySelector(`.mm-card[data-id="${card.id}"]`);
    if (el) el.classList.remove('flipped');
  }

  function markMatched(a, b) {
    a.matched = true;
    b.matched = true;
    const ea = gridEl.querySelector(`.mm-card[data-id="${a.id}"]`);
    const eb = gridEl.querySelector(`.mm-card[data-id="${b.id}"]`);
    ea?.classList.add('matched');
    eb?.classList.add('matched');
  }

  function checkWin() {
    if (matched < ICONS.length) return;
    running = false;
    clearInterval(timerId);
    const t = startedAt ? Date.now() - startedAt : 0;
    const title = 'Memory Match';
    const msg = `Bạn đã thắng! Time: ${formatTime(t)} • Moves: ${moves} • Score: ${score}`;
    if (typeof window.gameFinish === 'function') {
      window.gameFinish({ score, title, msg });
    } else {
      showOverlay('Bạn đã thắng!', msg);
    }
  }

  function onPick(card) {
    if (!running || lock) return;
    if (card.flipped || card.matched) return;

    startTimerIfNeeded();
    flipCard(card);

    if (!first) {
      first = card;
      return;
    }
    if (!second && card.id !== first.id) {
      second = card;
      lock = true;
      setMoves(moves + 1);

      if (first.icon === second.icon) {
        // match
        markMatched(first, second);
        matched += 1;
        setScore(score + 100);
        const ea = gridEl.querySelector(`.mm-card[data-id="${first.id}"]`);
        const eb = gridEl.querySelector(`.mm-card[data-id="${second.id}"]`);
        ea?.classList.remove('bad');
        eb?.classList.remove('bad');
        first = null;
        second = null;
        lock = false;
        checkWin();
      } else {
        // mismatch: highlight then flip back
        const ea = gridEl.querySelector(`.mm-card[data-id="${first.id}"]`);
        const eb = gridEl.querySelector(`.mm-card[data-id="${second.id}"]`);
        ea?.classList.add('bad');
        eb?.classList.add('bad');
        setTimeout(() => {
          ea?.classList.remove('bad');
          eb?.classList.remove('bad');
          if (first) unflipCard(first);
          if (second) unflipCard(second);
          first = null;
          second = null;
          lock = false;
        }, 650);
      }
    }
  }

  gridEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.mm-card');
    if (!btn) return;
    const id = Number(btn.dataset.id);
    const card = byId(id);
    if (card) onPick(card);
  });

  function reset() {
    clearInterval(timerId);
    timerId = null;
    startedAt = null;
    if (timeEl) timeEl.textContent = '00:00';
    first = null;
    second = null;
    lock = false;
    running = true;
    matched = 0;
    setMoves(0);
    setScore(0);
    hideOverlay();
    buildDeck();
    render();
    if (typeof showToast === 'function') showToast('Lật 2 thẻ mỗi lượt để tìm cặp giống nhau.');
  }

  window.gameRestart = reset;
  reset();
})();

