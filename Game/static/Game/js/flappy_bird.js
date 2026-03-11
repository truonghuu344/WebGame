(function () {
  const canvas = document.getElementById('snake-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const W = canvas.width;
  const H = canvas.height;

  let bird, pipes, score, running, loop;

  function setScore(v) {
    score = v;
    const el = document.getElementById('score-display');
    if (el) el.textContent = String(score);
  }

  function reset() {
    bird = { x: W * 0.25, y: H / 2, vy: 0, r: 12 };
    pipes = [];
    setScore(0);
    running = true;
    spawnPipe();
  }

  function spawnPipe() {
    // Khoảng trống thu hẹp dần theo điểm để tăng độ khó
    const gap = Math.max(80, 120 - score * 2);
    const minTop = 40;
    const maxTop = H - gap - 60;
    const top = minTop + Math.random() * (maxTop - minTop);
    pipes.push({
      x: W + 40,
      topH: top,
      gap: gap,
      w: 60,
      passed: false
    });
  }

  function flap() {
    if (!running) return;
    bird.vy = -4.2;
  }

  function update() {
    if (!running) return;

    // Tăng trọng lực nhẹ theo điểm → khó dần nhưng vẫn playable
    const gravity = 0.22 + Math.min(0.18, score * 0.004);
    bird.vy += gravity;
    bird.y += bird.vy;

    // ground/ceiling
    if (bird.y - bird.r < 0 || bird.y + bird.r > H - 10) {
      return gameOver();
    }

    // pipes move (tăng tốc theo điểm)
    const speedX = 2.2 + Math.min(2.0, score * 0.05);
    pipes.forEach(p => { p.x -= speedX; });
    if (pipes.length && pipes[0].x + pipes[0].w < -10) {
      pipes.shift();
    }
    if (!pipes.length || pipes[pipes.length - 1].x < W - 180) {
      spawnPipe();
    }

    // collision + score
    pipes.forEach(p => {
      const withinX = bird.x + bird.r > p.x && bird.x - bird.r < p.x + p.w;
      if (withinX) {
        if (bird.y - bird.r < p.topH || bird.y + bird.r > p.topH + p.gap) {
          return gameOver();
        }
      }
      if (!p.passed && p.x + p.w < bird.x) {
        p.passed = true;
        setScore(score + 1);
      }
    });

    draw();
  }

  function draw() {
    ctx.fillStyle = '#0c1020';
    ctx.fillRect(0, 0, W, H);

    // pipes
    pipes.forEach(p => {
      ctx.fillStyle = '#39d98a';
      ctx.fillRect(p.x, 0, p.w, p.topH);
      ctx.fillRect(p.x, p.topH + p.gap, p.w, H - (p.topH + p.gap));
    });

    // bird
    ctx.beginPath();
    ctx.fillStyle = '#ffd93b';
    ctx.arc(bird.x, bird.y, bird.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#333';
    ctx.fillRect(bird.x + 4, bird.y - 4, 6, 3);
  }

  function gameOver() {
    if (!running) return;
    running = false;
    if (typeof showToast === 'function') {
      showToast('Game over! Điểm: ' + score);
    }
    if (typeof window.gameFinish === 'function') {
      window.gameFinish({ score, title: 'Flappy Bird', msg: `Game over! Điểm: ${score}` });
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
    if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w') {
      flap();
      e.preventDefault();
    }
  });

  // On-screen pad: dùng nút UP để flap
  const upBtn = document.querySelector('[data-dir=\"up\"]');
  if (upBtn) {
    const handler = e => { e.preventDefault(); flap(); };
    upBtn.addEventListener('click', handler);
    upBtn.addEventListener('touchstart', handler, { passive: false });
  }

  window.gameRestart = () => {
    reset();
  };

  reset();
  loop = setInterval(update, 1000 / 60);
})();

