/* "Let's work together!" footer
 * 1. Faint stars above the clouds, and a crowd of little astronauts floating
 *    in the lower left and right, clear of the title and button. Each bobs
 *    around its own spot; moving the pointer sways them gently, nearer ones
 *    further, like looking around.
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

  // ---------- 1 · Astronauts in the sky ----------
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const clouds = footer.querySelector('.cta-footer__clouds');

  let W = 0;
  let H = 0;
  let dpr = 1;
  let crew = [];
  let stars = [];
  // pointer relative to the footer centre (-1…1), eased so the sky follows it slowly
  const aim = { x: 0, y: 0 };
  const look = { x: 0, y: 0 };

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

  // the sky ends where the clouds thicken
  const skyBottom = () => H - (clouds ? clouds.offsetHeight * 0.55 : 0);

  function build() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = footer.clientWidth;
    H = footer.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const sky = skyBottom();
    stars = Array.from({ length: Math.round(W * sky / 4200) }, () => ({
      x: Math.random() * W,
      y: Math.random() * sky,
      r: Math.random() * 0.9 + 0.3,
      phase: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 1.2,
    }));
    // keep-clear boxes around the kicker, title and button (plus room for the sway)
    const fr = footer.getBoundingClientRect();
    const clear = [...footer.querySelectorAll('.cta-footer__kicker, .cta-footer__title, .cta-footer__button')].map((el) => {
      const r = el.getBoundingClientRect();
      return { l: r.left - fr.left - 70, r: r.right - fr.left + 70, t: r.top - fr.top - 60, b: r.bottom - fr.top + 60 };
    });
    const blocked = (x, y) => clear.some((c) => x > c.l && x < c.r && y > c.t && y < c.b);
    // a crowd gathered in the lower left and right, thinning out toward the middle
    const count = Math.min(90, Math.round(W * H / 16000));
    crew = [];
    for (let tries = 0; crew.length < count && tries < count * 40; tries++) {
      const side = Math.random() < 0.5 ? -1 : 1;
      const x = W / 2 + side * Math.pow(Math.random(), 0.6) * W / 2;
      const y = H * 0.38 + Math.pow(Math.random(), 0.7) * (H * 0.6 - 24);
      if (blocked(x, y)) continue;
      const depth = 0.35 + Math.random() * 0.65;
      crew.push({
        x, y, depth,
        size: 0.45 + depth * 0.6,
        rot: (Math.random() - 0.5) * 1.6,
        spin: (Math.random() - 0.5) * 0.12,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  footer.addEventListener('pointermove', (e) => {
    const r = footer.getBoundingClientRect();
    aim.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    aim.y = ((e.clientY - r.top) / r.height) * 2 - 1;
  });
  footer.addEventListener('pointerleave', () => { aim.x = aim.y = 0; });

  function draw(t, dt) {
    // ease toward the pointer over a couple of seconds
    const k = 1 - Math.exp(-dt * 0.9);
    look.x += (aim.x - look.x) * k;
    look.y += (aim.y - look.y) * k;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    ctx.fillStyle = '#fff';
    for (const s of stars) {
      ctx.globalAlpha = 0.35 + 0.45 * Math.sin(t * s.speed + s.phase) ** 2;
      ctx.beginPath();
      ctx.arc(s.x - look.x * 6, s.y - look.y * 4, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // a faint navy halo keeps them readable over the white clouds
    ctx.shadowColor = 'rgba(4, 12, 60, .45)';
    ctx.shadowBlur = 6 * dpr;
    for (const a of crew) {
      // each one bobs around its own spot, so none wander behind the CTAs
      a.rot += a.spin * dt;
      // nearer astronauts sway further with the pointer
      const x = a.x + look.x * 40 * a.depth + Math.sin(t * 0.35 + a.phase) * 10;
      const y = a.y + look.y * 26 * a.depth + Math.cos(t * 0.3 + a.phase) * 10;
      ctx.globalAlpha = 0.6 + a.depth * 0.4;
      ctx.setTransform(dpr * a.size, 0, 0, dpr * a.size, x * dpr, y * dpr);
      ctx.rotate(a.rot + Math.sin(t * 0.3 + a.phase) * 0.15);
      ctx.fillStyle = '#fff';
      ctx.fill(suit);
      ctx.fillStyle = '#1b25c9';
      ctx.fill(visor);
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }

  let running = false;
  const start = performance.now();
  let last = start;
  function frame(now) {
    if (!running) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    draw(reduceMotion ? 0 : (now - start) / 1000, reduceMotion ? 0 : dt);
    requestAnimationFrame(frame);
  }

  // only animate while the footer is on screen
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    else if (!e.isIntersecting) running = false;
  }).observe(footer);

  addEventListener('resize', build);
  document.fonts?.ready.then(build);   // the title's final size sets its keep-clear box
  build();
  draw(0, 0);
})();
