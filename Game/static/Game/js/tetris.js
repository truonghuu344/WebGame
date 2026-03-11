(function () {
  const canvas = document.getElementById('snake-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const COLS = 10;
  const ROWS = 16;
  const W = canvas.width;
  const H = canvas.height;
  // Làm bảng tetris rộng hơn: giảm lề ngang, ưu tiên fit theo chiều ngang
  const CELL = Math.floor(Math.min((W - 40) / COLS, H / ROWS));
  const OFFSET_X = Math.floor((W - COLS * CELL) / 2);
  const OFFSET_Y = Math.floor((H - ROWS * CELL) / 2);

  const SHAPES = {
    I: [[1,1,1,1]],
    O: [[1,1],[1,1]],
    T: [[0,1,0],[1,1,1]],
    L: [[1,0,0],[1,1,1]],
    J: [[0,0,1],[1,1,1]],
    S: [[0,1,1],[1,1,0]],
    Z: [[1,1,0],[0,1,1]]
  };
  const COLORS = {
    I: '#22c55e',
    O: '#eab308',
    T: '#a855f7',
    L: '#3b82f6',
    J: '#0ea5e9',
    S: '#f97316',
    Z: '#ef4444'
  };

  let board, piece, nextDrop, speed, score, running, loop;
  const input = { left: false, right: false, down: false, rotate: false };

  function newBoard() {
    return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  }

  function spawnPiece() {
    const types = Object.keys(SHAPES);
    const t = types[Math.floor(Math.random() * types.length)];
    const shape = SHAPES[t].map(row => row.slice());
    return {
      type: t,
      x: Math.floor(COLS / 2) - Math.ceil(shape[0].length / 2),
      y: 0,
      shape
    };
  }

  function reset() {
    board = newBoard();
    piece = spawnPiece();
    score = 0;
    speed = 48; // ticks per drop
    nextDrop = speed;
    running = true;
    const el = document.getElementById('score-display');
    if (el) el.textContent = '0';
    if (typeof showToast === 'function') showToast('Tetris: ↑ xoay, ← → ↓ di chuyển');
  }

  function setScore(v) {
    score = v;
    const el = document.getElementById('score-display');
    if (el) el.textContent = String(score);
  }

  function collide(px, py, shape) {
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (!shape[r][c]) continue;
        const x = px + c;
        const y = py + r;
        if (x < 0 || x >= COLS || y >= ROWS) return true;
        if (y >= 0 && board[y][x]) return true;
      }
    }
    return false;
  }

  function rotate(shape) {
    const h = shape.length;
    const w = shape[0].length;
    const res = Array.from({ length: w }, () => Array(h).fill(0));
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        res[c][h - 1 - r] = shape[r][c];
      }
    }
    return res;
  }

  function lockPiece() {
    const s = piece.shape;
    for (let r = 0; r < s.length; r++) {
      for (let c = 0; c < s[r].length; c++) {
        if (!s[r][c]) continue;
        const x = piece.x + c;
        const y = piece.y + r;
        if (y < 0) {
          gameOver();
          return;
        }
        board[y][x] = piece.type;
      }
    }
    clearLines();
    piece = spawnPiece();
    if (collide(piece.x, piece.y, piece.shape)) {
      gameOver();
    }
  }

  function clearLines() {
    let lines = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (board[r].every(c => c)) {
        board.splice(r, 1);
        board.unshift(Array(COLS).fill(null));
        lines += 1;
        r++;
      }
    }
    if (lines > 0) {
      const add = lines === 1 ? 100 : lines === 2 ? 300 : lines === 3 ? 500 : 800;
      setScore(score + add);
      speed = Math.max(12, speed - 2); // nhanh dần
      if (typeof showToast === 'function') showToast(`Xóa ${lines} hàng!`);
    }
  }

  function step() {
    if (!running) return;
    nextDrop -= 1;

    // horizontal input
    if (input.left) tryMove(-1, 0);
    if (input.right) tryMove(1, 0);
    if (input.down) dropOne();

    if (nextDrop <= 0) {
      dropOne();
      nextDrop = speed;
    }

    draw();
  }

  function tryMove(dx, dy) {
    const nx = piece.x + dx;
    const ny = piece.y + dy;
    if (!collide(nx, ny, piece.shape)) {
      piece.x = nx;
      piece.y = ny;
      return true;
    }
    return false;
  }

  function dropOne() {
    if (!tryMove(0, 1)) {
      lockPiece();
    }
  }

  function gameOver() {
    if (!running) return;
    running = false;
    if (typeof showToast === 'function') showToast('Game over! Điểm: ' + score);
    if (typeof window.gameFinish === 'function') {
      window.gameFinish({ score, title: 'Tetris', msg: `Game over! Điểm: ${score}` });
    }
  }

  function draw() {
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, W, H);

    // board background
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(OFFSET_X - 4, OFFSET_Y - 4, COLS * CELL + 8, ROWS * CELL + 8);

    // existing blocks
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const t = board[r][c];
        if (!t) continue;
        drawCell(c, r, COLORS[t]);
      }
    }

    // current piece
    const s = piece.shape;
    for (let r = 0; r < s.length; r++) {
      for (let c = 0; c < s[r].length; c++) {
        if (!s[r][c]) continue;
        drawCell(piece.x + c, piece.y + r, COLORS[piece.type]);
      }
    }
  }

  function drawCell(c, r, color) {
    const x = OFFSET_X + c * CELL;
    const y = OFFSET_Y + r * CELL;
    // Giảm kích thước viên gạch bên trong để cảm giác “nhỏ” hơn
    const padOuter = 3;
    const padInner = 7;
    ctx.fillStyle = color;
    ctx.fillRect(x + padOuter, y + padOuter, CELL - padOuter * 2, CELL - padOuter * 2);
    ctx.fillStyle = 'rgba(15,23,42,0.35)';
    ctx.fillRect(x + padInner, y + padInner, CELL - padInner * 2, CELL - padInner * 2);
  }

  function isTypingTarget() {
    const el = document.activeElement;
    if (!el) return false;
    const tag = (el.tagName || '').toLowerCase();
    return tag === 'input' || tag === 'textarea' || el.isContentEditable === true;
  }

  function handleDir(code) {
    if (code === 'left') tryMove(-1, 0);
    if (code === 'right') tryMove(1, 0);
    if (code === 'down') dropOne();
    if (code === 'up') {
      const rotated = rotate(piece.shape);
      if (!collide(piece.x, piece.y, rotated)) {
        piece.shape = rotated;
      }
    }
  }

  document.addEventListener('keydown', e => {
    if (!running || isTypingTarget()) return;
    const k = e.key;
    if (k === 'ArrowLeft' || k === 'a') { handleDir('left'); e.preventDefault(); }
    if (k === 'ArrowRight' || k === 'd') { handleDir('right'); e.preventDefault(); }
    if (k === 'ArrowDown' || k === 's') { handleDir('down'); e.preventDefault(); }
    if (k === 'ArrowUp' || k === 'w') { handleDir('up'); e.preventDefault(); }
  });

  // onscreen pad
  ['up', 'down', 'left', 'right'].forEach(code => {
    const btn = document.querySelector(`[data-dir="${code}"]`);
    if (!btn) return;
    const handler = e => {
      e.preventDefault();
      handleDir(code);
    };
    btn.addEventListener('click', handler);
    btn.addEventListener('touchstart', handler, { passive: false });
  });

  window.gameRestart = () => {
    reset();
  };

  reset();
  clearInterval(loop);
  loop = setInterval(step, 1000 / 60);
})();

