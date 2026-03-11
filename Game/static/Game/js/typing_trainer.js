(function () {
  const canvas = document.getElementById('snake-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const W = canvas.width;
  const H = canvas.height;

  const WORDS = [
    'python','django','space','rocket','snake',
    'flappy','keyboard','gaming','leader','score',
    'buffer','vector','canvas','hunter','memory',
    'logic','typing','puzzle','future','pixel'
  ];

  let words, current, input, score, misses, speed, running, t, loop;

  function setScore(v) {
    score = v;
    const el = document.getElementById('score-display');
    if (el) el.textContent = String(score);
  }

  function reset() {
    words = [];
    current = null;
    input = '';
    score = 0;
    misses = 0;
    speed = 0.35; // chậm hơn chút lúc đầu
    running = true;
    t = 0;
    setScore(0);
    if (typeof showToast === 'function') showToast('Typing Trainer: gõ từ và nhấn Enter');
  }

  function randomWord() {
    return WORDS[Math.floor(Math.random() * WORDS.length)];
  }

  function spawnWord() {
    const text = randomWord();
    const x = 40 + Math.random() * (W - 80);
    const y = -20;
    const hue = Math.floor(Math.random() * 360);
    words.push({ text, x, y, speed: speed + Math.random() * 0.4, hue });
  }

  function update() {
    if (!running) return;
    t += 1;

    if (t % 90 === 0) { // tăng độ khó chậm hơn
      speed = Math.min(2.2, speed + 0.03);
    }

    if (words.length < 5 && Math.random() < 0.05) spawnWord();

    words.forEach(w => {
      w.y += w.speed;
    });

    words.forEach(w => {
      if (!w.missed && w.y > H - 40) {
        w.missed = true;
        misses += 1;
        if (typeof showToast === 'function') showToast('Miss!');
        if (misses >= 5) gameOver();
      }
    });

    words = words.filter(w => w.y < H + 40);
    draw();
  }

  function draw() {
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, W, H);

    // falling words
    ctx.font = '18px system-ui, Segoe UI, Arial';
    ctx.textAlign = 'center';
    words.forEach(w => {
      if (w.text === current) {
        ctx.fillStyle = '#22c55e';
      } else if (w.hue != null) {
        ctx.fillStyle = `hsl(${w.hue} 80% 70%)`;
      } else {
        ctx.fillStyle = '#e5e7eb';
      }
      ctx.fillText(w.text, w.x, w.y);
    });

    // bottom input area
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, H - 60, W, 60);
    ctx.fillStyle = '#111827';
    ctx.fillRect(10, H - 52, W - 20, 44);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#9ca3af';
    ctx.font = '14px system-ui, Segoe UI, Arial';
    ctx.fillText('Từ hiện tại:', 18, H - 36);

    ctx.fillStyle = '#f9fafb';
    ctx.font = '18px system-ui, Segoe UI, Arial';
    ctx.fillText(input || '...', 18, H - 16);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#f97316';
    ctx.font = '14px system-ui, Segoe UI, Arial';
    ctx.fillText(`Miss: ${misses}/5`, W - 18, H - 16);
  }

  function gameOver() {
    if (!running) return;
    running = false;
    if (typeof showToast === 'function') showToast('Game over! Điểm: ' + score);
    if (typeof window.gameFinish === 'function') {
      window.gameFinish({ score, title: 'Typing Trainer', msg: `Hoàn thành! Điểm: ${score}` });
    }
  }

  function isTypingTarget() {
    // Luôn cho phép game nhận chữ, trừ khi đang focus vào input tên
    const el = document.activeElement;
    if (!el) return false;
    const id = el.id || '';
    if (id === 'player-name-input') return true;
    const tag = (el.tagName || '').toLowerCase();
    return tag === 'input' || tag === 'textarea';
  }

  document.addEventListener('keydown', e => {
    if (!running || isTypingTarget()) return;
    if (e.key.length === 1 && /^[a-zA-Z]$/.test(e.key)) {
      input += e.key.toLowerCase();
      e.preventDefault();
    } else if (e.key === 'Backspace') {
      input = input.slice(0, -1);
      e.preventDefault();
    } else if (e.key === 'Enter') {
      checkWord();
      e.preventDefault();
    }
  });

  function checkWord() {
    if (!input) return;
    // Tìm từ trùng gần đáy nhất
    let best = null;
    words.forEach(w => {
      if (w.text === input) {
        if (!best || w.y > best.y) best = w;
      }
    });
    if (best) {
      best.hit = true;
      const gain = Math.round(10 + best.speed * 4);
      setScore(score + gain);
      if (typeof showToast === 'function') showToast(`+${gain} điểm`);
      words = words.filter(w => !w.hit);
    } else {
      misses += 1;
      if (typeof showToast === 'function') showToast('Sai từ!');
      if (misses >= 5) gameOver();
    }
    input = '';
  }

  window.gameRestart = () => {
    reset();
  };

  reset();
  clearInterval(loop);
  loop = setInterval(update, 1000 / 60);
})();

