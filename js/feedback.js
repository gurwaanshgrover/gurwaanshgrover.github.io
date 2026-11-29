/* Feedback carousel (about.html)
 * 1. Slides: one colleague at a time; the blue button (or →, ←, a swipe)
 *    moves on, and it advances by itself while on screen, pausing on hover.
 * 2. The field: each person's initials hang in the dark as a cloud of light
 *    points that stream into the next initials when the slide changes and
 *    step aside from the pointer, over faint falling columns of glyphs.
 */
(() => {
  const stage = document.querySelector('.fb-stage');
  if (!stage) return;
  const slides = [...stage.querySelectorAll('.fb-slide')];
  const indexEl = stage.querySelector('[data-fb-index]');
  const bar = stage.querySelector('.fb-stage__progress');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HOLD = 9000;   // ms per slide when advancing by itself

  // ---------- 1 · Slides ----------
  let current = 0;
  let elapsed = 0;
  let paused = false;
  let visible = false;

  function show(i) {
    current = (i + slides.length) % slides.length;
    slides.forEach((s, n) => {
      const on = n === current;
      s.hidden = !on;
      s.classList.toggle('is-active', on);
    });
    indexEl.textContent = String(current + 1).padStart(3, '0');
    elapsed = 0;
    setTargets(slides[current].dataset.initials);
  }

  stage.querySelector('[data-fb-next]').addEventListener('click', () => show(current + 1));
  stage.querySelector('[data-fb-prev]').addEventListener('click', () => show(current - 1));
  stage.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') show(current + 1);
    if (e.key === 'ArrowLeft') show(current - 1);
  });
  stage.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') paused = true; });
  stage.addEventListener('pointerleave', () => { paused = false; });
  stage.addEventListener('focusin', () => { paused = true; });
  stage.addEventListener('focusout', () => { paused = false; });

  // swipe on touch screens
  let swipe = null;
  stage.addEventListener('touchstart', (e) => { swipe = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }, { passive: true });
  stage.addEventListener('touchend', (e) => {
    if (!swipe) return;
    const dx = e.changedTouches[0].clientX - swipe.x;
    const dy = e.changedTouches[0].clientY - swipe.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) show(current + (dx < 0 ? 1 : -1));
    swipe = null;
  });

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.35 }).observe(stage);

  // ---------- 2 · The field ----------
  const canvas = stage.querySelector('.fb-stage__field');
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1;
  let points = [];
  let targets = [];
  let initials = slides[0].dataset.initials;
  let columns = [];
  const pointer = { x: -9999, y: -9999 };
  const GLYPHS = 'アイウエオカキクケコサシスセソ0123456789UXDESIGN';

  const mobile = () => W < 860;

  // where the initials sit and how tall they are
  function frameOf() {
    return mobile()
      ? { cx: W * 0.5, cy: 320, h: Math.min(230, W * 0.56) }
      : { cx: W * 0.27, cy: H * 0.5, h: Math.min(H * 0.42, W * 0.22) };
  }

  // sample the initials, drawn off screen, into a set of points
  function sample(text) {
    const f = frameOf();
    const off = document.createElement('canvas');
    const ow = Math.ceil(f.h * 2.4), oh = Math.ceil(f.h * 1.2);
    off.width = ow;
    off.height = oh;
    const o = off.getContext('2d');
    o.fillStyle = '#fff';
    o.textAlign = 'center';
    o.textBaseline = 'middle';
    o.font = `600 ${f.h}px Montserrat, system-ui, sans-serif`;
    o.fillText(text, ow / 2, oh / 2);
    const data = o.getImageData(0, 0, ow, oh).data;
    const step = mobile() ? 4 : 5;
    const out = [];
    for (let y = 0; y < oh; y += step) {
      for (let x = 0; x < ow; x += step) {
        if (data[(y * ow + x) * 4 + 3] > 128) {
          out.push({ x: f.cx - ow / 2 + x + (Math.random() - 0.5) * step, y: f.cy - oh / 2 + y + (Math.random() - 0.5) * step });
        }
      }
    }
    return out;
  }

  function setTargets(text) {
    initials = text;
    if (!W) return;
    targets = sample(text);
    // keep enough points for any pair of initials; the spares drift as dust
    while (points.length < targets.length) {
      points.push({ x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0, size: 0.8 + Math.random() * 1.4, tw: Math.random() * 6.28 });
    }
    const f = frameOf();
    points.forEach((p, i) => {
      const t = targets[i];
      if (t) { p.tx = t.x; p.ty = t.y; p.dust = false; }
      else {
        const a = Math.random() * Math.PI * 2;
        const r = f.h * (0.8 + Math.random() * 1.1);
        p.tx = f.cx + Math.cos(a) * r * 1.3;
        p.ty = f.cy + Math.sin(a) * r * 0.7;
        p.dust = true;
      }
      // a little kick so the change reads as a stream
      p.vx += (Math.random() - 0.5) * 6;
      p.vy += (Math.random() - 0.5) * 6;
    });
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    columns = [];
    for (let x = 10; x < W; x += 26) {
      if (Math.random() < 0.38) columns.push({ x, y: Math.random() * H, speed: 18 + Math.random() * 40, len: 8 + (Math.random() * 18 | 0), seed: Math.random() * 100 });
    }
    setTargets(initials);
  }

  stage.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.x = e.clientX - r.left;
    pointer.y = e.clientY - r.top;
  });
  stage.addEventListener('pointerleave', () => { pointer.x = pointer.y = -9999; });

  let last = performance.now();
  let t = 0;
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (visible) {
      if (!reduceMotion) t += dt;
      // advance by itself
      if (!paused && !reduceMotion) {
        elapsed += dt * 1000;
        if (elapsed >= HOLD) show(current + 1);
      }
      bar.style.setProperty('--t', (elapsed / HOLD).toFixed(3));
      draw(dt);
    }
    requestAnimationFrame(frame);
  }

  function draw(dt) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // falling glyph columns, very faint
    ctx.font = '11px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center';
    for (const c of columns) {
      c.y += c.speed * dt;
      if (c.y - c.len * 14 > H) c.y = -Math.random() * 200;
      for (let k = 0; k < c.len; k++) {
        const y = c.y - k * 14;
        if (y < 0 || y > H) continue;
        const g = GLYPHS[(Math.floor(c.seed + k * 7 + t * 2) % GLYPHS.length + GLYPHS.length) % GLYPHS.length];
        ctx.fillStyle = `rgba(190, 210, 255, ${(k === 0 ? 0.5 : 0.16 * (1 - k / c.len))})`;
        ctx.fillText(g, c.x, y);
      }
    }

    // the initials as points of light
    ctx.globalCompositeOperation = 'lighter';
    const ease = reduceMotion ? 1 : 0.06;
    for (const p of points) {
      const dx = p.x - pointer.x;
      const dy = p.y - pointer.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 90) { p.vx += (dx / d) * (1 - d / 90) * 2.2; p.vy += (dy / d) * (1 - d / 90) * 2.2; }
      p.vx = (p.vx + (p.tx - p.x) * ease) * 0.82;
      p.vy = (p.vy + (p.ty - p.y) * ease) * 0.82;
      p.x += p.vx;
      p.y += p.vy;
      const tw = 0.7 + 0.3 * Math.sin(t * 2 + p.tw);
      const a = (p.dust ? 0.18 : 0.85) * tw;
      ctx.fillStyle = p.dust ? `rgba(150, 180, 255, ${a})` : `rgba(${200 + (p.tw * 9 | 0)}, ${220 + (p.tw * 5 | 0)}, 255, ${a})`;
      ctx.beginPath();
      ctx.arc(p.x + Math.sin(t + p.tw) * 0.6, p.y + Math.cos(t * 0.8 + p.tw) * 0.6, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  addEventListener('resize', resize);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { resize(); show(0); });
  resize();
  requestAnimationFrame(frame);
})();
