(function () {
  const canvas = document.getElementById('snake-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const W = 480, H = 480, S = 20;
  const COLS = W / S, ROWS = H / S;

  let snake, dir, nextDir, food, score, speed, loop, gameState;

  function init() {
    snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
    dir = { x: 1, y: 0 };
    nextDir = null;
    score = 0;
    speed = 150;
    gameState = 'running';

    const sEl = document.getElementById('score-display');
    if (sEl) sEl.textContent = '0';

    placeFood();
    clearInterval(loop);
    loop = setInterval(tick, speed);
    draw();
  }

  function placeFood() {
    do {
      food = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) };
    } while (snake.some(s => s.x === food.x && s.y === food.y));
  }

  function tick() {
    if (gameState !== 'running') return;

    // Áp dụng hướng mới (nếu có) ngay trước khi tính bước đi tiếp theo
    if (nextDir && (nextDir.x !== -dir.x || nextDir.y !== -dir.y)) {
      dir = nextDir;
    }
    nextDir = null;

    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
    if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS) return gameOver();
    if (snake.some(s => s.x === head.x && s.y === head.y)) return gameOver();

    snake.unshift(head);
    if (head.x === food.x && head.y === food.y) {
      score += 10;
      const sEl = document.getElementById('score-display');
      if (sEl) sEl.textContent = String(score);
      placeFood();
      if (score % 50 === 0) {
        clearInterval(loop);
        speed = Math.max(60, speed - 10);
        loop = setInterval(tick, speed);
      }
    } else {
      snake.pop();
    }

    draw();
  }

  function draw() {
    ctx.fillStyle = '#0d0d1a';
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = '#111120';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= COLS; i++) {
      ctx.beginPath();
      ctx.moveTo(i * S, 0);
      ctx.lineTo(i * S, H);
      ctx.stroke();
    }

    ctx.fillStyle = '#ff5522';
    ctx.shadowColor = '#ff5522';
    ctx.shadowBlur = 10;
    ctx.fillRect(food.x * S + 2, food.y * S + 2, S - 4, S - 4);
    ctx.shadowBlur = 0;

    snake.forEach((seg, i) => {
      ctx.fillStyle = i === 0 ? '#00ff88' : '#00cc66';
      if (i === 0) {
        ctx.shadowColor = '#00ff88';
        ctx.shadowBlur = 12;
      }
      roundRect(ctx, seg.x * S + 1, seg.y * S + 1, S - 2, S - 2, i === 0 ? 6 : 4);
      ctx.shadowBlur = 0;
    });
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
    c.fill();
  }

  function gameOver() {
    gameState = 'over';
    clearInterval(loop);
    if (typeof showToast === 'function') showToast('Game over! Nhấn “Chơi lại” để chơi tiếp.');
    if (typeof window.gameFinish === 'function') {
      window.gameFinish({ score, title: 'Snake', msg: `Game over! Điểm: ${score}` });
    }
  }

  function queueDirection(code) {
    const m = {
      up: { x: 0, y: -1 },
      down: { x: 0, y: 1 },
      left: { x: -1, y: 0 },
      right: { x: 1, y: 0 }
    };
    const nd = m[code];
    if (!nd) return;
    // Ghi nhận hướng mới, sẽ được áp dụng ở tick tiếp theo → cảm giác mượt hơn
    nextDir = nd;
  }

  function isTypingTarget() {
    const el = document.activeElement;
    if (!el) return false;
    const tag = (el.tagName || '').toLowerCase();
    return tag === 'input' || tag === 'textarea' || el.isContentEditable === true;
  }

  document.addEventListener('keydown', e => {
    if (isTypingTarget()) return;
    const keyMap = {
      ArrowUp: 'up',
      ArrowDown: 'down',
      ArrowLeft: 'left',
      ArrowRight: 'right',
      w: 'up',
      s: 'down',
      a: 'left',
      d: 'right'
    };
    const code = keyMap[e.key];
    if (code) {
      queueDirection(code);
      e.preventDefault();
    }
  });

  // Nút điều khiển trên màn hình (mobile / click)
  ['up', 'down', 'left', 'right'].forEach(code => {
    const btn = document.querySelector(`[data-dir="${code}"]`);
    if (!btn) return;
    const handler = evt => {
      evt.preventDefault();
      queueDirection(code);
    };
    btn.addEventListener('click', handler);
    btn.addEventListener('touchstart', handler, { passive: false });
  });

  window.gameRestart = init;
  init();
})();
