(function () {
  const gridEl = document.getElementById('g2048-grid');
  const tilesEl = document.getElementById('g2048-tiles');
  if (!gridEl || !tilesEl) return;

  const overlayEl = document.getElementById('g2048-overlay');
  const titleEl = document.getElementById('g2048-title');
  const msgEl = document.getElementById('g2048-msg');

  const SIZE = 4;
  const GAP = 12;
  const INSET = 14;
  const tileSize = () => {
    const w = tilesEl.clientWidth;
    return (w - GAP * (SIZE - 1)) / SIZE;
  };
  const px = (n) => `${n}px`;
  const pos = (r, c) => {
    const s = tileSize();
    return { x: c * (s + GAP), y: r * (s + GAP) };
  };

  let tiles; // Map id -> tile
  let grid;  // 2D of tile ids or null
  let score = 0;
  let running = true;
  let won = false;
  let idSeq = 1;

  function setScore(v) {
    score = v;
    const el = document.getElementById('score-display');
    if (el) el.textContent = String(score);
  }

  function showOverlay(title, msg) {
    // Prefer global finish modal (with name input) if available
    if (typeof window.gameFinish === 'function') {
      window.gameFinish({ score, title, msg });
      return;
    }
    if (!overlayEl) return;
    titleEl.textContent = title;
    msgEl.textContent = msg;
    overlayEl.classList.add('show');
  }

  function hideOverlay() {
    if (!overlayEl) return;
    overlayEl.classList.remove('show');
  }

  function emptyGrid() {
    return Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
  }

  function initGridUI() {
    gridEl.innerHTML = '';
    for (let i = 0; i < SIZE * SIZE; i++) {
      const d = document.createElement('div');
      d.className = 'g2048-cell';
      gridEl.appendChild(d);
    }
  }

  function randomEmptyCell() {
    const empties = [];
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (!grid[r][c]) empties.push({ r, c });
    if (!empties.length) return null;
    return empties[Math.floor(Math.random() * empties.length)];
  }

  function addTile(r, c, value, flags = {}) {
    const id = String(idSeq++);
    const t = { id, r, c, value };
    tiles.set(id, t);
    grid[r][c] = id;
    renderTile(t, flags);
    return t;
  }

  function renderTile(t, flags = {}) {
    let el = document.getElementById(`t-${t.id}`);
    if (!el) {
      el = document.createElement('div');
      el.className = 'g2048-tile';
      el.id = `t-${t.id}`;
      tilesEl.appendChild(el);
    }
    el.textContent = String(t.value);
    const s = tileSize();
    el.style.width = px(s);
    el.style.height = px(s);
    el.style.fontSize = px(t.value < 128 ? 30 : t.value < 1024 ? 24 : 18);
    el.style.background = tileColor(t.value);
    el.style.color = t.value <= 4 ? '#0f172a' : '#f9fafb';

    const p = pos(t.r, t.c);
    el.style.setProperty('--x', px(p.x));
    el.style.setProperty('--y', px(p.y));

    el.classList.remove('spawn', 'merge');
    if (flags.spawn) el.classList.add('spawn');
    if (flags.merge) el.classList.add('merge');
  }

  function tileColor(v) {
    const map = {
      2: '#e5e7eb',
      4: '#d1d5db',
      8: '#f97316',
      16: '#fb923c',
      32: '#fb7185',
      64: '#ef4444',
      128: '#22c55e',
      256: '#16a34a',
      512: '#0ea5e9',
      1024: '#6366f1',
      2048: '#a855f7'
    };
    return map[v] || '#334155';
  }

  function cleanupDOM() {
    tilesEl.querySelectorAll('.g2048-tile').forEach(el => el.remove());
  }

  function reset() {
    tiles = new Map();
    grid = emptyGrid();
    idSeq = 1;
    setScore(0);
    running = true;
    won = false;
    hideOverlay();
    cleanupDOM();
    initGridUI();
    const a = randomEmptyCell();
    const b = randomEmptyCell();
    if (a) addTile(a.r, a.c, Math.random() < 0.9 ? 2 : 4, { spawn: true });
    if (b) addTile(b.r, b.c, Math.random() < 0.9 ? 2 : 4, { spawn: true });
  }

  function canMove() {
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (!grid[r][c]) return true;
        const id = grid[r][c];
        const v = tiles.get(id).value;
        if (r + 1 < SIZE && grid[r + 1][c] && tiles.get(grid[r + 1][c]).value === v) return true;
        if (c + 1 < SIZE && grid[r][c + 1] && tiles.get(grid[r][c + 1]).value === v) return true;
      }
    }
    return false;
  }

  function move(dir) {
    if (!running) return;

    const moved = { v: false };
    const mergedThisMove = new Set(); // target cell key "r,c"

    const drc = dir === 'left' ? { r0: 0, r1: SIZE, c0: 0, c1: SIZE, stepR: 1, stepC: 1 }
      : dir === 'right' ? { r0: 0, r1: SIZE, c0: SIZE - 1, c1: -1, stepR: 1, stepC: -1 }
      : dir === 'up' ? { r0: 0, r1: SIZE, c0: 0, c1: SIZE, stepR: 1, stepC: 1 }
      : { r0: SIZE - 1, r1: -1, c0: 0, c1: SIZE, stepR: -1, stepC: 1 };

    const getLine = (index) => {
      const ids = [];
      for (let i = 0; i < SIZE; i++) {
        const r = (dir === 'left' || dir === 'right') ? index : (dir === 'up' ? i : SIZE - 1 - i);
        const c = (dir === 'up' || dir === 'down') ? index : (dir === 'left' ? i : SIZE - 1 - i);
        const id = grid[r][c];
        if (id) ids.push(id);
      }
      return ids;
    };

    const setCellByIndex = (lineIndex, posIndex, id) => {
      const r = (dir === 'left' || dir === 'right') ? lineIndex : (dir === 'up' ? posIndex : SIZE - 1 - posIndex);
      const c = (dir === 'up' || dir === 'down') ? lineIndex : (dir === 'left' ? posIndex : SIZE - 1 - posIndex);
      grid[r][c] = id;
      if (id) {
        const t = tiles.get(id);
        if (t.r !== r || t.c !== c) moved.v = true;
        t.r = r; t.c = c;
      }
      return { r, c };
    };

    const clearLine = (lineIndex) => {
      for (let i = 0; i < SIZE; i++) setCellByIndex(lineIndex, i, null);
    };

    // move per line
    for (let line = 0; line < SIZE; line++) {
      const ids = getLine(line);
      clearLine(line);

      let out = [];
      for (let i = 0; i < ids.length; i++) {
        const id = ids[i];
        const t = tiles.get(id);
        const lastId = out[out.length - 1];
        if (lastId) {
          const last = tiles.get(lastId);
          const keyTmp = `${line},${out.length - 1}`;
          if (last.value === t.value && !mergedThisMove.has(keyTmp)) {
            // merge into last tile
            last.value *= 2;
            tiles.delete(id);
            document.getElementById(`t-${id}`)?.remove();
            setScore(score + last.value);
            mergedThisMove.add(keyTmp);
            moved.v = true;
            continue;
          }
        }
        out.push(id);
      }

      // place out into grid
      out.forEach((id, posIndex) => {
        const cell = setCellByIndex(line, posIndex, id);
        // mark merge animation if this cell had merge
        const key = `${line},${posIndex}`;
        const isMerge = mergedThisMove.has(key);
        renderTile(tiles.get(id), { merge: isMerge });
      });
    }

    if (!moved.v) return;

    const e = randomEmptyCell();
    if (e) addTile(e.r, e.c, Math.random() < 0.9 ? 2 : 4, { spawn: true });

    // win/lose
    if (!won) {
      for (const t of tiles.values()) {
        if (t.value >= 2048) {
          won = true;
          showOverlay('Bạn đã đạt 2048!', 'Bạn có thể tiếp tục chơi để đạt điểm cao hơn.');
          break;
        }
      }
    }
    if (!canMove()) {
      running = false;
      showOverlay('Bạn thua rồi!', `Hết nước đi. Điểm: ${score}`);
    }
  }

  function isTypingTarget() {
    const el = document.activeElement;
    if (!el) return false;
    const tag = (el.tagName || '').toLowerCase();
    return tag === 'input' || tag === 'textarea' || el.isContentEditable === true;
  }

  document.addEventListener('keydown', e => {
    if (isTypingTarget()) return;
    const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
    const dir = map[e.key];
    if (!dir) return;
    move(dir);
    e.preventDefault();
  });

  // onscreen pad
  ['up', 'down', 'left', 'right'].forEach(code => {
    const btn = document.querySelector(`[data-dir="${code}"]`);
    if (!btn) return;
    const handler = (evt) => {
      evt.preventDefault();
      move(code);
    };
    btn.addEventListener('click', handler);
    btn.addEventListener('touchstart', handler, { passive: false });
  });

  window.addEventListener('resize', () => {
    // Re-layout tiles on resize for responsive
    tiles?.forEach(t => renderTile(t));
  });

  window.gameRestart = reset;
  reset();
})();

