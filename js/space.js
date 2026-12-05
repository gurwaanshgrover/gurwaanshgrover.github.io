/* Site-wide space background: a star-trail vortex around a movable centre of mass.
 * Other scripts steer it with Space.set({ cx, cy, hole, bright, speed }) and read
 * Space.rotation (accumulated base rotation, radians).
 */
window.Space = (() => {
  const canvas = document.getElementById('space');
  const ctx = canvas.getContext('2d');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const PERIOD = reduceMotion ? 40 : 5.5; // seconds per base rotation at cruise speed
  const OMEGA = (2 * Math.PI) / PERIOD;
  const SEGMENTS = 5;                     // trail is drawn as sub-arcs fading toward the tail
  const ALPHAS = [0.28, 0.55, 0.9];
  const WIDTHS = [0.7, 1.5];

  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const easeInOut = (v) => (v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2);

  let W, H, maxR;
  let buckets = [];
  const state = { cx: innerWidth / 2, cy: innerHeight / 2, hole: 160, bright: 1, speed: 1, zoom: 1 };
  const target = { ...state };

  let elapsed = 0;
  let rotation = 0;
  let intro = null;       // { start, duration, hi } while the spin-up runs
  let shooting = false;
  let paused = false;     // set from the header's motion toggle
  let meteors = [];
  let nextMeteor = 3;

  function spawn(p, fresh) {
    const u = Math.random();
    const minR = 40;
    p.r = fresh ? minR + (maxR - minR) * Math.pow(u, 1.15) : maxR * (0.96 + 0.04 * u);
    p.theta = Math.random() * Math.PI * 2;
    p.len = 20 + Math.pow(Math.random(), 1.6) * 260;
    p.head = Math.random() < 0.4;
    p.dot = 0.8 + Math.random() * 1.4;
    return p;
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    maxR = Math.hypot(W, H) * 1.02; // big enough for any centre position

    const count = Math.round(Math.min(1700, Math.max(500, (W * H) / 1000)));
    buckets = WIDTHS.map(() => ALPHAS.map(() => []));
    for (let i = 0; i < count; i++) {
      const w = Math.random() < 0.7 ? 0 : 1;
      const a = Math.floor(Math.random() * ALPHAS.length);
      buckets[w][a].push(spawn({}, true));
    }
  }

  function speedProfile() {
    if (!intro) return 1;
    const t = elapsed - intro.start;
    if (t >= intro.duration) { intro = null; return 1; }
    // Angular velocity falls linearly from `hi` to cruise, landing exactly one turn at the end
    return (intro.hi + (OMEGA - intro.hi) * (t / intro.duration)) / OMEGA;
  }

  function step(dt) {
    const k = 1 - Math.exp(-dt * 2.2);
    for (const key in target) state[key] += (target[key] - state[key]) * k;

    const speed = paused ? 0 : speedProfile() * state.speed;
    rotation += OMEGA * speed * dt;
    const inner = state.hole * 0.8;
    for (const row of buckets) for (const list of row) for (const p of list) {
      const n = clamp01((p.r - inner) / (maxR - inner));
      p.theta += OMEGA * speed * dt * (1 + 0.9 * (1 - n) * (1 - n)); // inner orbits spin faster
      p.r -= p.r * 0.018 * speed * dt;                                 // slow fall toward the hole
      if (p.r < inner) spawn(p, false);
    }
  }

  function drawField(zoom, grow, fade) {
    const { cx, cy } = state;
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (let w = 0; w < WIDTHS.length; w++) {
      ctx.lineWidth = WIDTHS[w];
      for (let a = 0; a < ALPHAS.length; a++) {
        const list = buckets[w][a];
        for (let k = 0; k < SEGMENTS; k++) {
          ctx.strokeStyle = `rgba(255,255,255,${ALPHAS[a] * Math.pow((k + 1) / SEGMENTS, 1.8) * fade})`;
          ctx.beginPath();
          for (const p of list) {
            const r = p.r * zoom;
            const arc = Math.min((p.len * grow) / r, 1.5);
            const a0 = p.theta - arc + (arc * k) / SEGMENTS;
            const a1 = a0 + arc / SEGMENTS;
            ctx.moveTo(cx + r * Math.cos(a0), cy + r * Math.sin(a0));
            ctx.arc(cx, cy, r, a0, a1);
          }
          ctx.stroke();
        }
      }
    }

    for (const [radiusScale, alpha] of [[3.2, 0.08], [1, 0.95]]) {
      ctx.fillStyle = `rgba(255,255,255,${alpha * fade})`;
      ctx.beginPath();
      for (const row of buckets) for (const list of row) for (const p of list) {
        if (!p.head) continue;
        const r = p.r * zoom;
        const x = cx + r * Math.cos(p.theta);
        const y = cy + r * Math.sin(p.theta);
        const d = p.dot * radiusScale;
        ctx.moveTo(x + d, y);
        ctx.arc(x, y, d, 0, Math.PI * 2);
      }
      ctx.fill();
    }
  }

  function drawMeteors(dt) {
    if (!shooting || paused || reduceMotion || state.bright < 0.1) return;
    nextMeteor -= dt;
    if (nextMeteor <= 0) {
      nextMeteor = 4 + Math.random() * 6;
      const fromLeft = Math.random() < 0.5;
      meteors.push({
        x: fromLeft ? -50 : W + 50,
        y: Math.random() * H * 0.5,
        vx: (fromLeft ? 1 : -1) * (700 + Math.random() * 400),
        vy: 180 + Math.random() * 160,
        life: 0,
      });
    }
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    meteors = meteors.filter((m) => {
      m.life += dt;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      const tail = 0.12;
      const g = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * tail, m.y - m.vy * tail);
      g.addColorStop(0, 'rgba(255,255,255,0.9)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(m.x - m.vx * tail, m.y - m.vy * tail);
      ctx.stroke();
      return m.life < 2.5;
    });
  }

  let last = performance.now();
  function frame(now) {
    // slowed while the visitor holds the pointer down (js/slowmo.js)
    const dt = Math.min((now - last) / 1000, 0.05) * (window.GGTime?.scale ?? 1);
    last = now;
    elapsed += dt;
    step(dt);

    // Intro: streaks grow, the field fades in and contracts during the first rotation
    const turn = easeInOut(clamp01(rotation / (2 * Math.PI)));
    const introZoom = 1 + 0.35 * (1 - turn);
    const grow = easeInOut(clamp01(elapsed / 1.4));
    const fade = clamp01(elapsed / 0.8) * state.bright;

    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    drawField(introZoom * state.zoom, grow, fade);
    drawMeteors(dt);

    // Dark centre of mass + edge vignette
    ctx.globalCompositeOperation = 'source-over';
    const hole = state.hole * introZoom;
    let g = ctx.createRadialGradient(state.cx, state.cy, 0, state.cx, state.cy, hole * 1.6);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.97)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.hypot(W, H) / 2);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.7)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);

  return {
    get rotation() { return rotation; },
    get elapsed() { return elapsed; },
    get state() { return state; },
    /** Steer the field; `snap` jumps instead of easing. */
    set(next, snap) {
      Object.assign(target, next);
      if (snap) Object.assign(state, next);
    },
    /** Fast first turn that decelerates into cruise speed, completing one rotation in `duration`s. */
    spinUp(duration) {
      if (reduceMotion) return;
      intro = { start: elapsed, duration, hi: (4 * Math.PI) / duration - OMEGA };
    },
    meteors(on) { shooting = on; },
    /** Freeze or resume the field (header motion toggle). */
    pause(on) { paused = on; },
  };
})();
