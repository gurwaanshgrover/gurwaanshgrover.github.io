/* "Let's work together!" footer
 * 1. Faint twinkling stars above the clouds that sway gently with the pointer.
 * 2. "Download my resume" launches a small rocket when clicked.
 * 3. Holding the pointer down on the footer speeds the clouds up 3×; letting go
 *    eases them back to their normal drift.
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

  // ---------- 3 · Press and hold: the clouds rush past ----------
  const clouds = footer?.querySelector('.cta-footer__clouds');
  const cloudImg = clouds?.querySelector('img');
  if (cloudImg && !reduceMotion) {
    const rate = (r) => {
      for (const a of cloudImg.getAnimations()) {
        if (a.updatePlaybackRate) a.updatePlaybackRate(r); else a.playbackRate = r;
      }
    };
    footer.addEventListener('pointerdown', (e) => { if (e.button === 0) { rate(3); footer.classList.add('is-rushing'); } });
    const release = () => { rate(1); footer.classList.remove('is-rushing'); };
    addEventListener('pointerup', release);
    addEventListener('pointercancel', release);
    addEventListener('blur', release);
  }

  // ---------- 1 · Stars in the sky ----------
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  let W = 0;
  let H = 0;
  let dpr = 1;
  let stars = [];
  // pointer relative to the footer centre (-1…1), eased so the sky follows it slowly
  const aim = { x: 0, y: 0 };
  const look = { x: 0, y: 0 };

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
    ctx.globalAlpha = 1;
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
  build();
  draw(0, 0);
})();
