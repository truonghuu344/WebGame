(function () {
  const canvas = document.getElementById('snake-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const W = canvas.width;
  const H = canvas.height;

  let player, orbs, hazards, powerUps;
  let running, loop;
  let score, mult, multT;
  let t;
  let weapon = { magnet: 0, shield: 0, slow: 0, double: 0 };
  const input = { up: false, down: false, left: false, right: false };

  function setScore(v) {
    score = v;
    const el = document.getElementById('score-display');
    if (el) el.textContent = String(Math.floor(score));
  }

  function reset() {
    player = { x: W / 2, y: H / 2, r: 12, speed: 3.4 };
    orbs = [];
    hazards = [];
    powerUps = [];
    running = true;
    setScore(0);
    mult = 1;
    multT = 0;
    t = 0;
    weapon = { magnet: 0, shield: 0, slow: 0, double: 0 };
    if (typeof showToast === 'function') showToast('Gem Hunter: ăn gem, né bom, nhặt power-up!');
  }

  function spawnOrb() {
    orbs.push({
      x: Math.random() * (W - 40) + 20,
      y: Math.random() * (H - 60) + 30,
      r: 7,
      val: 10,
      hue: Math.floor(Math.random() * 360)
    });
  }

  function spawnHazard() {
    const side = Math.floor(Math.random() * 4);
    let x, y, vx, vy;
    const sp = 1.6 + Math.min(2.8, score * 0.004);
    if (side === 0) { x = Math.random() * W; y = -20; vx = (Math.random() * 2 - 1) * 1.2; vy = sp; }
    else if (side === 1) { x = W + 20; y = Math.random() * H; vx = -sp; vy = (Math.random() * 2 - 1) * 1.2; }
    else if (side === 2) { x = Math.random() * W; y = H + 20; vx = (Math.random() * 2 - 1) * 1.2; vy = -sp; }
    else { x = -20; y = Math.random() * H; vx = sp; vy = (Math.random() * 2 - 1) * 1.2; }
    hazards.push({ x, y, vx, vy, r: 10 });
  }

  function spawnPowerUp(x, y) {
    const roll = Math.random();
    const type = roll < 0.35 ? 'shield' : roll < 0.65 ? 'magnet' : roll < 0.85 ? 'slow' : 'double';
    powerUps.push({ x, y, r: 10, type, vy: 0.3 });
  }

  function dist(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.hypot(dx, dy);
  }

  function clamp() {
    player.x = Math.max(player.r, Math.min(W - player.r, player.x));
    player.y = Math.max(player.r, Math.min(H - player.r, player.y));
  }

  function update() {
    if (!running) return;
    t += 1;

    // difficulty pacing
    if (orbs.length < 6 && Math.random() < 0.08) spawnOrb();
    if (hazards.length < 10 && Math.random() < 0.03) spawnHazard();

    // timers
    Object.keys(weapon).forEach(k => { weapon[k] = Math.max(0, weapon[k] - 1); });
    if (multT > 0) multT -= 1;
    if (multT <= 0) mult = 1;

    const slowFactor = weapon.slow > 0 ? 0.55 : 1;

    // movement
    const sp = player.speed * (weapon.slow > 0 ? 1.15 : 1);
    if (input.left) player.x -= sp;
    if (input.right) player.x += sp;
    if (input.up) player.y -= sp;
    if (input.down) player.y += sp;
    clamp();

    // hazards move
    hazards.forEach(h => {
      h.x += h.vx * slowFactor;
      h.y += h.vy * slowFactor;
    });
    hazards = hazards.filter(h => h.x > -60 && h.x < W + 60 && h.y > -60 && h.y < H + 60);

    // powerUps float
    powerUps.forEach(p => { p.y += p.vy; });
    powerUps = powerUps.filter(p => p.y < H + 30);

    // magnet pulls orbs
    if (weapon.magnet > 0) {
      orbs.forEach(o => {
        const dx = player.x - o.x;
        const dy = player.y - o.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < 200) {
          o.x += (dx / d) * 1.6;
          o.y += (dy / d) * 1.6;
        }
      });
    }

    // collect orbs
    orbs.forEach(o => {
      if (dist(player, o) < player.r + o.r) {
        o.dead = true;
        const base = o.val;
        const bonusMult = weapon.double > 0 ? 2 : 1;
        setScore(score + base * mult * bonusMult);
        mult = Math.min(5, mult + 0.2);
        multT = 120; // combo 2s
        if (Math.random() < 0.18) spawnPowerUp(o.x, o.y);
      }
    });
    orbs = orbs.filter(o => !o.dead);

    // collect powerUps
    powerUps.forEach(p => {
      if (dist(player, p) < player.r + p.r) {
        p.collected = true;
        if (p.type === 'shield') weapon.shield = 60 * 8;
        if (p.type === 'magnet') weapon.magnet = 60 * 10;
        if (p.type === 'slow') weapon.slow = 60 * 6;
        if (p.type === 'double') weapon.double = 60 * 8;
        if (typeof showToast === 'function') {
          const label = p.type === 'shield' ? 'Khiên' : p.type === 'magnet' ? 'Nam châm' : p.type === 'slow' ? 'Slow-mo' : 'x2 điểm';
          showToast('Power-up: ' + label);
        }
      }
    });
    powerUps = powerUps.filter(p => !p.collected);

    // collisions hazards
    for (const h of hazards) {
      if (dist(player, h) < player.r + h.r) {
        if (weapon.shield > 0) {
          weapon.shield = 0;
          h.dead = true;
          if (typeof showToast === 'function') showToast('Khiên vỡ!');
        } else {
          return gameOver();
        }
      }
    }
    hazards = hazards.filter(h => !h.dead);

    // passive score (survival)
    setScore(score + (0.05 + mult * 0.02) * (weapon.double > 0 ? 2 : 1));

    draw();
  }

  function draw() {
    ctx.fillStyle = '#070714';
    ctx.fillRect(0, 0, W, H);

    // background glow dots
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for (let i = 0; i < 40; i++) {
      const x = (i * 31 + t * 0.7) % W;
      const y = (i * 53 + t * 0.4) % H;
      ctx.fillRect(x, y, 2, 2);
    }

    // hazards
    hazards.forEach(h => {
      ctx.beginPath();
      ctx.fillStyle = '#ff5e7d';
      ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(h.x - 3, h.y - 1, 6, 2);
    });

    // orbs
    orbs.forEach(o => {
      ctx.beginPath();
      ctx.fillStyle = `hsl(${o.hue} 90% 60%)`;
      ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // powerUps
    powerUps.forEach(p => {
      ctx.beginPath();
      const c = p.type === 'shield' ? '#80fffb' : p.type === 'magnet' ? '#ffe066' : p.type === 'slow' ? '#a78bfa' : '#86efac';
      ctx.fillStyle = c;
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(p.type === 'shield' ? 'S' : p.type === 'magnet' ? 'M' : p.type === 'slow' ? 'T' : '2', p.x, p.y + 3);
    });

    // player
    ctx.beginPath();
    ctx.fillStyle = '#00ff88';
    ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2);
    ctx.fill();

    // shield ring
    if (weapon.shield > 0) {
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(128,255,251,0.9)';
      ctx.lineWidth = 3;
      ctx.arc(player.x, player.y, player.r + 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    // HUD small
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = '12px system-ui, Segoe UI, Arial';
    ctx.textAlign = 'left';
    ctx.fillText(`Combo x${mult.toFixed(1)}`, 14, 20);
  }

  function gameOver() {
    if (!running) return;
    running = false;
    if (typeof showToast === 'function') showToast('Game over! Điểm: ' + Math.floor(score));
    if (typeof window.gameFinish === 'function') {
      window.gameFinish({ score: Math.floor(score), title: 'Gem Hunter', msg: `Game over! Điểm: ${Math.floor(score)}` });
    }
  }

  function setDir(code, v) {
    if (code === 'up') input.up = v;
    if (code === 'down') input.down = v;
    if (code === 'left') input.left = v;
    if (code === 'right') input.right = v;
  }

  function isTypingTarget() {
    const el = document.activeElement;
    if (!el) return false;
    const tag = (el.tagName || '').toLowerCase();
    return tag === 'input' || tag === 'textarea' || el.isContentEditable === true;
  }

  document.addEventListener('keydown', e => {
    if (isTypingTarget()) return;
    const k = e.key;
    if (k === 'ArrowUp' || k === 'w') { setDir('up', true); e.preventDefault(); }
    if (k === 'ArrowDown' || k === 's') { setDir('down', true); e.preventDefault(); }
    if (k === 'ArrowLeft' || k === 'a') { setDir('left', true); e.preventDefault(); }
    if (k === 'ArrowRight' || k === 'd') { setDir('right', true); e.preventDefault(); }
  });
  document.addEventListener('keyup', e => {
    if (isTypingTarget()) return;
    const k = e.key;
    if (k === 'ArrowUp' || k === 'w') setDir('up', false);
    if (k === 'ArrowDown' || k === 's') setDir('down', false);
    if (k === 'ArrowLeft' || k === 'a') setDir('left', false);
    if (k === 'ArrowRight' || k === 'd') setDir('right', false);
  });

  // onscreen pad
  ['up', 'down', 'left', 'right'].forEach(code => {
    const btn = document.querySelector(`[data-dir="${code}"]`);
    if (!btn) return;
    btn.addEventListener('mousedown', e => { e.preventDefault(); setDir(code, true); });
    btn.addEventListener('mouseup', e => { e.preventDefault(); setDir(code, false); });
    btn.addEventListener('touchstart', e => { e.preventDefault(); setDir(code, true); }, { passive: false });
    btn.addEventListener('touchend', e => { e.preventDefault(); setDir(code, false); }, { passive: false });
  });

  window.gameRestart = () => {
    reset();
  };

  reset();
  clearInterval(loop);
  loop = setInterval(update, 1000 / 60);
})();

