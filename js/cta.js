/* "Let's work together!" footer
 * 1. A crowd of little astronauts floats in the lower part of the blue panel
 *    under a slowly rolling wave. Near the pointer they drift apart a short
 *    way and ease back; a press sends a softer burst outward.
 * 2. "Download my resume" launches a small rocket when clicked.
 */
(() => {
  const footer = document.querySelector('.cta-footer');
  const canvas = footer?.querySelector('.cta-footer__field');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- 2 · Rocket launch (wired up even without the field) ----------
  for (const button of document.querySelectorAll('[data-launch]')) {
    button.addEventListener('click', () => {
      if (reduceMotion) return;
      const r = button.getBoundingClientRect();
      const rocket = document.createElement('div');
      rocket.className = 'launch';
      rocket.setAttribute('aria-hidden', 'true');
      rocket.style.left = `${r.left + r.width / 2}px`;
      rocket.style.top = `${r.top}px`;
      rocket.innerHTML = `
        <i class="launch__smoke"></i><i class="launch__smoke"></i><i class="launch__smoke"></i>
        <svg class="launch__rocket" viewBox="0 0 40 72">
          <path class="launch__flame" d="M14 54q6 18 6 18t6-18z"/>
          <path d="M20 2C12 10 9 22 9 34v16h22V34C31 22 28 10 20 2z" fill="#fff"/>
          <circle cx="20" cy="25" r="5" fill="#2a37ff"/>
          <path d="M9 38 1 50v6l8-4zM31 38l8 12v6l-8-4z" fill="#dfe3ff"/>
          <path d="M15 50h10v5H15z" fill="#c5cbf5"/>
        </svg>`;
      document.body.append(rocket);
      button.classList.remove('is-launching');
      void button.offsetWidth;
      button.classList.add('is-launching');
      setTimeout(() => { rocket.remove(); button.classList.remove('is-launching'); }, 2200);
    });
  }

  // ---------- 1 · Astronaut field ----------
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  let W = 0;
  let H = 0;
  let dpr = 1;
  let crew = [];
  const pointer = { x: -9999, y: -9999 };

  // One little astronaut, drawn around (0, 0) at about 24 units tall
  const suit = new Path2D();
  suit.addPath(rounded(-7, -3, 14, 13, 3));                 // backpack
  suit.addPath(rounded(-6, -2, 12, 12, 4));                 // body
  suit.arc(0, -7, 6.2, 0, Math.PI * 2);                     // helmet
  suit.addPath(rounded(-10, 0, 4, 8, 2));                   // arms
  suit.addPath(rounded(6, 0, 4, 8, 2));
  suit.addPath(rounded(-5.5, 9, 4.5, 6.5, 1.6));            // legs
  suit.addPath(rounded(1, 9, 4.5, 6.5, 1.6));
  const visor = new Path2D();
  visor.ellipse(1, -7, 3.9, 2.8, 0, 0, Math.PI * 2);

  function rounded(x, y, w, h, r) {
    const p = new Path2D();
    p.roundRect(x, y, w, h, r);
    return p;
  }

  function build() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = footer.clientWidth;
    H = footer.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    // jittered grid so they never clump
    const step = W < 760 ? 46 : 58;
    crew = [];
    for (let y = step / 2; y < H; y += step) {
      for (let x = step / 2; x < W; x += step) {
        crew.push({
          x: x + (Math.random() - 0.5) * step * 0.6,
          y: y + (Math.random() - 0.5) * step * 0.6,
          size: 0.5 + Math.random() * 0.35,
          rot: (Math.random() - 0.5) * 1.6,
          spin: (Math.random() - 0.5) * 0.25,
          phase: Math.random() * Math.PI * 2,
          ox: 0, oy: 0, vx: 0, vy: 0,
        });
      }
    }
  }

  footer.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.x = e.clientX - r.left;
    pointer.y = e.clientY - r.top;
  });
  footer.addEventListener('pointerleave', () => { pointer.x = pointer.y = -9999; });

  // A press nudges everyone close by outward, a little further than hovering does
  footer.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    for (const a of crew) {
      const dx = a.x + a.ox - px;
      const dy = a.y + a.oy - py;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 160) {
        const k = (1 - d / 160) * 2.2;
        a.vx += (dx / d) * k;
        a.vy += (dy / d) * k;
        a.spin += (Math.random() - 0.5) * 0.6;
      }
    }
  });

  // the wave the field sits under: y position of its top edge at x
  const waveTop = (x, t) => H * 0.44
    + Math.sin(x / W * Math.PI * 2 + t * 0.5) * H * 0.04
    + Math.sin(x / W * Math.PI * 5 - t * 0.35) * H * 0.02
    - (x / W) * H * 0.06;

  function draw(t, dt) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    for (const a of crew) {
      const top = waveTop(a.x, t);
      if (a.y < top) continue;
      // drift apart near the pointer (at most ~28px), then ease home on a soft spring
      const dx = a.x + a.ox - pointer.x;
      const dy = a.y + a.oy - pointer.y;
      const d = Math.hypot(dx, dy) || 1;
      const reach = 120;
      const tx = d < reach ? (dx / d) * (1 - d / reach) * 28 : 0;
      const ty = d < reach ? (dy / d) * (1 - d / reach) * 28 : 0;
      a.vx += (tx - a.ox) * 0.012;
      a.vy += (ty - a.oy) * 0.012;
      a.vx *= 0.9;
      a.vy *= 0.9;
      a.ox += a.vx * dt * 60;
      a.oy += a.vy * dt * 60;
      a.spin *= 0.995;
      a.rot += a.spin * dt;

      const x = a.x + a.ox + Math.sin(t * 0.6 + a.phase) * 2;
      const y = a.y + a.oy + Math.cos(t * 0.5 + a.phase) * 2.5;
      ctx.globalAlpha = Math.min(1, (a.y - top) / 40);
      ctx.setTransform(dpr * a.size, 0, 0, dpr * a.size, x * dpr, y * dpr);
      ctx.rotate(a.rot + Math.sin(t * 0.4 + a.phase) * 0.15);
      ctx.fillStyle = '#fff';
      ctx.fill(suit);
      ctx.fillStyle = '#1b25c9';
      ctx.fill(visor);
    }
    ctx.globalAlpha = 1;
  }

  let running = false;
  const start = performance.now();
  let last = start;
  function frame(now) {
    if (!running) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    draw(reduceMotion ? 0 : (now - start) / 1000, dt);
    requestAnimationFrame(frame);
  }

  // only animate while the footer is on screen
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    else if (!e.isIntersecting) running = false;
  }).observe(footer);

  addEventListener('resize', build);
  build();
  draw(0, 0);
})();
