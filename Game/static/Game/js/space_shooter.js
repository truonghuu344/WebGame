(function () {
  const canvas = document.getElementById('snake-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const W = canvas.width;
  const H = canvas.height;

  const ship = { x: W / 2, y: H - 40, w: 26, h: 20, speed: 6 };
  let bullets = [];
  let enemies = [];
  let powerUps = [];
  let enemyTimer = 0;
  let enemyInterval = 50;
  let score = 0;
  let loop;
  let running = true;
  let input = { left: false, right: false, shoot: false, shootCooldown: 0 };
  let weapon = 'single'; // 'single' | 'spread2' | 'spread3' | 'laser'
  let weaponTimer = 0;   // frames còn lại của đạn đặc biệt (~60fps → 1200 = ~20s)

  function setScore(v) {
    score = v;
    const el = document.getElementById('score-display');
    if (el) el.textContent = String(score);
  }

  function spawnEnemy() {
    const size = 24;
    const x = Math.random() * (W - size) + size / 2;
    enemies.push({
      x,
      y: -size,
      r: size / 2,
      vy: 2 + Math.random() * 1.5
    });
  }

  function spawnPowerUp(x, y) {
    const types = ['spread2', 'spread3', 'laser'];
    const type = types[Math.floor(Math.random() * types.length)];
    powerUps.push({
      x,
      y,
      vy: 1.8,
      r: 10,
      type
    });
  }

  function activateWeapon(type) {
    weapon = type;
    weaponTimer = 60 * 20; // ~20s
  }

  function update() {
    if (!running) return;

    // Ship movement
    if (input.left) ship.x -= ship.speed;
    if (input.right) ship.x += ship.speed;
    ship.x = Math.max(20, Math.min(W - 20, ship.x));

    // Shooting (chế độ đạn khác nhau)
    if (input.shoot && input.shootCooldown <= 0) {
      if (weapon === 'single') {
        bullets.push({ x: ship.x, y: ship.y - 20, vx: 0, vy: -8, type: 'single' });
      } else if (weapon === 'spread2') {
        bullets.push({ x: ship.x - 6, y: ship.y - 20, vx: -2.0, vy: -7, type: 'spread' });
        bullets.push({ x: ship.x + 6, y: ship.y - 20, vx: 2.0, vy: -7, type: 'spread' });
      } else if (weapon === 'spread3') {
        bullets.push({ x: ship.x, y: ship.y - 20, vx: 0, vy: -8, type: 'spread' });
        bullets.push({ x: ship.x - 7, y: ship.y - 18, vx: -2.2, vy: -7, type: 'spread' });
        bullets.push({ x: ship.x + 7, y: ship.y - 18, vx: 2.2, vy: -7, type: 'spread' });
      } else if (weapon === 'laser') {
        // Đạn laser: đi rất nhanh, xuyên qua nhiều kẻ địch
        bullets.push({ x: ship.x, y: ship.y - 24, vx: 0, vy: -20, type: 'laser', pierce: true });
      }
      input.shootCooldown = weapon === 'laser' ? 6 : 10;
    }
    if (input.shootCooldown > 0) input.shootCooldown -= 1;

    bullets = bullets.filter(b => {
      b.x += b.vx || 0;
      b.y += b.vy;
      return b.y > -40 && b.y < H + 40 && b.x > -40 && b.x < W + 40;
    });

    // Enemies
    enemyTimer++;
    if (enemyTimer >= enemyInterval) {
      enemyTimer = 0;
      spawnEnemy();
      enemyInterval = Math.max(20, enemyInterval - 1); // khó dần
    }
    enemies.forEach(e => {
      e.y += e.vy;
    });
    enemies = enemies.filter(e => e.y - e.r < H + 40);

    // Power-ups rơi
    powerUps.forEach(p => {
      p.y += p.vy;
    });
    powerUps = powerUps.filter(p => p.y - p.r < H + 40);

    // Collisions bullet-enemy
    bullets.forEach(b => {
      enemies.forEach(e => {
        const dx = b.x - e.x;
        const dy = b.y - e.y;
        if (dx * dx + dy * dy < (e.r + (b.type === 'laser' ? 6 : 0)) ** 2) {
          e.dead = true;
          if (!b.pierce) {
            b.dead = true;
          }
          setScore(score + 10);
          // Tỷ lệ rơi power-up từ kẻ địch bị hạ
          if (Math.random() < 0.2) {
            spawnPowerUp(e.x, e.y);
          }
        }
      });
    });
    bullets = bullets.filter(b => !b.dead);
    enemies = enemies.filter(e => !e.dead);

    // Collisions ship-enemy
    enemies.forEach(e => {
      if (Math.abs(e.x - ship.x) < e.r + ship.w * 0.4 && Math.abs(e.y - ship.y) < e.r + ship.h * 0.4) {
        gameOver();
      }
    });

    // Collisions ship-powerup
    powerUps.forEach(p => {
      if (Math.abs(p.x - ship.x) < ship.w && Math.abs(p.y - ship.y) < ship.h) {
        activateWeapon(p.type);
        p.collected = true;
        if (typeof showToast === 'function') {
          const label = p.type === 'spread2' ? '2 tia' : p.type === 'spread3' ? '3 tia' : 'laser';
          showToast('Nhặt đạn đặc biệt: ' + label);
        }
      }
    });
    powerUps = powerUps.filter(p => !p.collected);

    // Đếm lùi thời gian đạn đặc biệt
    if (weapon !== 'single') {
      weaponTimer -= 1;
      if (weaponTimer <= 0) {
        weapon = 'single';
        if (typeof showToast === 'function') {
          showToast('Hết thời gian đạn đặc biệt');
        }
      }
    }

    draw();
  }

  function draw() {
    ctx.fillStyle = '#050510';
    ctx.fillRect(0, 0, W, H);

    // stars
    ctx.fillStyle = '#22263d';
    for (let i = 0; i < 40; i++) {
      const y = (i * 30 + Date.now() * 0.03) % H;
      ctx.fillRect((i * 17) % W, y, 2, 6);
    }

    // ship
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.fillStyle = '#00ff88';
    ctx.beginPath();
    ctx.moveTo(0, -ship.h / 2);
    ctx.lineTo(-ship.w / 2, ship.h / 2);
    ctx.lineTo(ship.w / 2, ship.h / 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // bullets
    bullets.forEach(b => {
      if (b.type === 'laser') {
        ctx.strokeStyle = '#80fffb';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x, b.y - 40);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#fffd82';
        ctx.fillRect(b.x - 2, b.y - 8, 4, 10);
      }
    });

    // enemies
    enemies.forEach(e => {
      ctx.beginPath();
      ctx.fillStyle = '#ff5e7d';
      ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // power-ups
    powerUps.forEach(p => {
      ctx.beginPath();
      ctx.fillStyle = p.type === 'laser' ? '#80fffb' : '#ffe066';
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(p.type === 'laser' ? 'L' : (p.type === 'spread3' ? '3' : '2'), p.x, p.y + 3);
    });
  }

  function gameOver() {
    if (!running) return;
    running = false;
    clearInterval(loop);
    if (typeof showToast === 'function') {
      showToast('Game over! Điểm: ' + score);
    }
    if (typeof window.gameFinish === 'function') {
      window.gameFinish({ score, title: 'Space Shooter', msg: `Game over! Điểm: ${score}` });
    }
  }

  function handleDir(code) {
    if (code === 'left') {
      input.left = true; input.right = false;
    } else if (code === 'right') {
      input.right = true; input.left = false;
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
    if (e.key === 'ArrowLeft' || e.key === 'a') { handleDir('left'); e.preventDefault(); }
    if (e.key === 'ArrowRight' || e.key === 'd') { handleDir('right'); e.preventDefault(); }
    if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w') { input.shoot = true; e.preventDefault(); }
  });
  document.addEventListener('keyup', e => {
    if (isTypingTarget()) return;
    if (e.key === 'ArrowLeft' || e.key === 'a') { input.left = false; }
    if (e.key === 'ArrowRight' || e.key === 'd') { input.right = false; }
    if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w') { input.shoot = false; }
  });

  // On-screen pad reuse: left/right move, up = shoot
  ['left', 'right', 'up'].forEach(code => {
    const btn = document.querySelector(`[data-dir="${code}"]`);
    if (!btn) return;
    btn.addEventListener('mousedown', e => {
      e.preventDefault();
      if (code === 'up') input.shoot = true;
      else handleDir(code);
    });
    btn.addEventListener('mouseup', e => {
      e.preventDefault();
      if (code === 'up') input.shoot = false;
      else { input.left = false; input.right = false; }
    });
    btn.addEventListener('touchstart', e => {
      e.preventDefault();
      if (code === 'up') input.shoot = true;
      else handleDir(code);
    }, { passive: false });
    btn.addEventListener('touchend', e => {
      e.preventDefault();
      if (code === 'up') input.shoot = false;
      else { input.left = false; input.right = false; }
    }, { passive: false });
  });

  window.gameRestart = () => {
    bullets = [];
    enemies = [];
    enemyTimer = 0;
    enemyInterval = 50;
    setScore(0);
    running = true;
    clearInterval(loop);
    loop = setInterval(update, 1000 / 60);
  };

  window.gameRestart();
})();

