/* Aura: a calm companion to the pointer.
 * - A large, very faint nebula glow drifts slowly after the pointer and breathes.
 * - Moving sheds a few specks of stardust that float gently upward and fade.
 * Everything is slow and low-contrast so it adds atmosphere without pulling focus.
 * Mouse / trackpad only; skipped entirely for reduced motion.
 */
(() => {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const glow = document.createElement('div');
  glow.className = 'aura-glow';
  glow.setAttribute('aria-hidden', 'true');

  const canvas = document.createElement('canvas');
  canvas.className = 'aura-dust';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(glow, canvas);
  const ctx = canvas.getContext('2d');

  const MAX_DUST = 60;
  const dust = [];
  const mouse = { x: innerWidth / 2, y: innerHeight / 2 };
  const pos = { ...mouse };
  let lastSpawn = { ...mouse };
  let dpr = 1;
  let running = false;
  let seen = false;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(innerWidth * dpr);
    canvas.height = Math.round(innerHeight * dpr);
  }

  addEventListener('pointermove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    if (!seen) { pos.x = mouse.x; pos.y = mouse.y; seen = true; glow.classList.add('is-on'); }

    // one speck roughly every 26px of travel
    const d = Math.hypot(mouse.x - lastSpawn.x, mouse.y - lastSpawn.y);
    if (d > 26 && dust.length < MAX_DUST) {
      lastSpawn = { ...mouse };
      dust.push({
        x: mouse.x + (Math.random() - 0.5) * 14,
        y: mouse.y + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 8,
        vy: -6 - Math.random() * 10,
        r: 0.6 + Math.random() * 1.1,
        life: 0,
        ttl: 1.8 + Math.random() * 1.4,
        hue: Math.random() < 0.7 ? '200, 214, 255' : '255, 236, 210',
      });
    }
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
  }, { passive: true });
  document.addEventListener('pointerleave', () => glow.classList.remove('is-on'));
  document.addEventListener('pointerenter', () => { if (seen) glow.classList.add('is-on'); });

  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;

    // the glow lags well behind the pointer, like light catching up
    const k = 1 - Math.exp(-dt * 2.2);
    pos.x += (mouse.x - pos.x) * k;
    pos.y += (mouse.y - pos.y) * k;
    glow.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (let i = dust.length - 1; i >= 0; i--) {
      const p = dust[i];
      p.life += dt;
      if (p.life >= p.ttl) { dust.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.985;
      // fade in quickly, out slowly; gentle twinkle
      const t = p.life / p.ttl;
      const a = Math.min(1, t * 6) * (1 - t) * (0.55 + 0.25 * Math.sin(p.life * 9 + i));
      ctx.fillStyle = `rgba(${p.hue}, ${a * 0.7})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    const settled = Math.hypot(mouse.x - pos.x, mouse.y - pos.y) < 0.5;
    if (dust.length || !settled) requestAnimationFrame(frame);
    else running = false;
  }

  addEventListener('resize', resize);
  resize();
})();
