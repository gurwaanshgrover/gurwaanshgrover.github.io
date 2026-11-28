/* About page
 * 1. Hero: a slowly turning cloud of stardust above a full-width title.
 * 2. Scene: see about-earth.js (the star figure above a realistic Earth).
 * 3. Expertise cards deal in when they reach the screen.
 */
(() => {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const rand = (a, b) => a + Math.random() * (b - a);

  if (window.Space) Space.set({ bright: 0.12, speed: 0.2, zoom: 1.5, hole: 260 }, true);
  requestAnimationFrame(() => document.body.classList.add('is-ready'));

  const mouse = { x: 0, y: 0 };      // -0.5 … 0.5 across the screen
  const eased = { x: 0, y: 0 };
  addEventListener('pointermove', (e) => {
    mouse.x = e.clientX / innerWidth - 0.5;
    mouse.y = e.clientY / innerHeight - 0.5;
  }, { passive: true });

  function setupCanvas(canvas) {
    const ctx = canvas.getContext('2d');
    const size = { w: 0, h: 0, dpr: 1 };
    const resize = () => {
      size.dpr = Math.min(window.devicePixelRatio || 1, 2);
      size.w = canvas.clientWidth;
      size.h = canvas.clientHeight;
      canvas.width = Math.round(size.w * size.dpr);
      canvas.height = Math.round(size.h * size.dpr);
    };
    resize();
    addEventListener('resize', resize);
    return { ctx, size };
  }

  // ---------- Stardust cloud ----------
  function makeCloud(count) {
    const pts = [];
    for (let i = 0; i < count; i++) {
      const u = Math.random() * 2 - 1;
      const a = Math.random() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      // a lumpy, flattened blob with a couple of trailing arms
      const lump = 0.3 + 0.7 * Math.pow(Math.random(), 1.4) * (1 + 0.35 * Math.sin(a * 3 + u * 4));
      const arm = Math.random() < 0.18 ? rand(1.1, 1.6) : 1;
      pts.push({
        x: s * Math.cos(a) * lump * arm,
        y: u * lump * 0.62,
        z: s * Math.sin(a) * lump * arm,
        r: Math.random() < 0.006 ? rand(3, 5) : rand(0.5, 1.9),
        tw: Math.random() * Math.PI * 2,
      });
    }
    return pts;
  }

  function drawCloud(ctx, pts, cx, cy, radius, angle, tilt, time, alpha = 1) {
    const ca = Math.cos(angle), sa = Math.sin(angle);
    const ct = Math.cos(tilt), st = Math.sin(tilt);
    ctx.globalCompositeOperation = 'lighter';
    for (const p of pts) {
      const x = p.x * ca + p.z * sa;
      let z = -p.x * sa + p.z * ca;
      const y = p.y * ct - z * st;
      z = p.y * st + z * ct;
      const f = 2.2 / (2.2 - z);
      const px = cx + x * radius * f;
      const py = cy + y * radius * f;
      const depth = (z + 1) / 2;
      const r = p.r * f * (radius / 260);
      const tw = 0.75 + 0.25 * Math.sin(time * 1.3 + p.tw);
      const a = (0.18 + 0.6 * depth) * tw * alpha;
      if (p.r > 3) {
        const g = ctx.createRadialGradient(px, py, 0, px, py, r * 3);
        g.addColorStop(0, `rgba(255,255,255,${a})`);
        g.addColorStop(0.25, `rgba(220,228,255,${a * 0.5})`);
        g.addColorStop(1, 'rgba(200,210,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(px - r * 3, py - r * 3, r * 6, r * 6);
      } else {
        ctx.fillStyle = `rgba(${200 + depth * 55 | 0},${205 + depth * 50 | 0},${215 + depth * 40 | 0},${a})`;
        ctx.beginPath();
        ctx.arc(px, py, Math.max(r, 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  // ---------- 1 · Hero ----------
  const heroCanvas = document.querySelector('.ab-hero__cloud');
  const title = document.querySelector('.ab-hero__title');
  const titleSpan = title?.querySelector('span');

  // Fit the title to the full width of the page
  function fitTitle() {
    if (!titleSpan) return;
    titleSpan.style.setProperty('--fit', '100px');
    const w = titleSpan.scrollWidth;
    titleSpan.style.setProperty('--fit', `${(title.clientWidth / w) * 100 * 0.995}px`);
  }
  fitTitle();
  addEventListener('resize', fitTitle);
  document.fonts?.ready.then(fitTitle);

  const hero = heroCanvas && setupCanvas(heroCanvas);
  const heroCloud = makeCloud(innerWidth < 760 ? 1600 : 3200);

  // ---------- 3 · Expertise ----------
  const cards = document.querySelector('.xcards');
  if (cards) {
    cards.querySelectorAll('.xcard').forEach((c, i) => c.style.setProperty('--n', i));
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { cards.classList.add('is-in'); io.disconnect(); }
    }, { rootMargin: '0px 0px -15% 0px' });
    io.observe(cards);
  }

  // ---------- Loop ----------
  let last = performance.now();
  let time = 0;
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    time += reduceMotion ? 0 : dt;
    const k = 1 - Math.exp(-dt * 3);
    eased.x += (mouse.x - eased.x) * k;
    eased.y += (mouse.y - eased.y) * k;

    // hero: only draw while it's on screen
    if (hero && heroCanvas.getBoundingClientRect().bottom > 0) {
      const { ctx, size } = hero;
      ctx.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
      ctx.clearRect(0, 0, size.w, size.h);
      const r = Math.min(size.w * 0.32, size.h * 0.4);
      drawCloud(ctx, heroCloud, size.w / 2 + eased.x * 30, size.h * 0.36 + eased.y * 20, r,
        time * 0.12 + eased.x * 0.8, 0.35 + eased.y * 0.4, time);
    }

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
