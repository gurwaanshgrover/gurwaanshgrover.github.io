/* "Let's work together!" footer
 * 1. A crowd of little planets (Moon, Earth, Saturn, Venus, Mars, Jupiter,
 *    Neptune) and stars floats in the lower part of the blue panel under a
 *    slowly rolling wave. Near the pointer they drift apart a short way and
 *    ease back; a press knocks the nearby ones down to the bottom, where they
 *    bounce, rest, and then float back home.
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

  // ---------- 1 · Planet field ----------
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  let W = 0;
  let H = 0;
  let dpr = 1;
  let bodies = [];
  const pointer = { x: -9999, y: -9999 };
  const SPRITE = 40;          // sprite size in CSS px (drawn smaller)

  // ---- sprites: each planet painted once, then stamped ----
  function sprite(paint) {
    const c = document.createElement('canvas');
    c.width = c.height = SPRITE * dpr;
    const g = c.getContext('2d');
    g.scale(dpr, dpr);
    g.translate(SPRITE / 2, SPRITE / 2);
    paint(g, SPRITE * 0.32);
    return c;
  }
  const ball = (g, r, inner, outer) => {
    const grad = g.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r);
    grad.addColorStop(0, inner);
    grad.addColorStop(1, outer);
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.fill();
  };
  const clipBall = (g, r, draw) => { g.save(); g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.clip(); draw(); g.restore(); };
  const shade = (g, r) => {
    // night side, so each one reads as a sphere
    const grad = g.createRadialGradient(-r * 0.4, -r * 0.4, r * 0.2, 0, 0, r * 1.05);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,30,.45)');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.fill();
  };

  let sprites = [];
  function buildSprites() {
    sprites = [
      // Moon: grey with craters
      sprite((g, r) => {
        ball(g, r, '#f4f4f7', '#9ea1ad');
        clipBall(g, r, () => {
          g.fillStyle = 'rgba(110,112,125,.55)';
          for (const [x, y, s] of [[-.35, -.2, .22], [.3, .25, .18], [.1, -.45, .12], [-.1, .45, .14], [.45, -.2, .1]]) {
            g.beginPath(); g.arc(x * r, y * r, s * r, 0, Math.PI * 2); g.fill();
          }
        });
        shade(g, r);
      }),
      // Earth: oceans, continents and a little cloud
      sprite((g, r) => {
        ball(g, r, '#5f9bff', '#163c9e');
        clipBall(g, r, () => {
          g.fillStyle = '#3fb06a';
          g.beginPath(); g.ellipse(-.3 * r, -.15 * r, .38 * r, .5 * r, .5, 0, Math.PI * 2); g.fill();
          g.beginPath(); g.ellipse(.42 * r, .32 * r, .3 * r, .22 * r, -.3, 0, Math.PI * 2); g.fill();
          g.fillStyle = 'rgba(255,255,255,.75)';
          g.beginPath(); g.ellipse(.15 * r, -.55 * r, .45 * r, .1 * r, .2, 0, Math.PI * 2); g.fill();
        });
        shade(g, r);
        g.strokeStyle = 'rgba(160,210,255,.7)'; g.lineWidth = 1.2;
        g.beginPath(); g.arc(0, 0, r + 0.6, 0, Math.PI * 2); g.stroke();
      }),
      // Saturn: banded body with its ring
      sprite((g, r) => {
        const rr = r * 0.78;
        g.save(); g.rotate(-0.4);
        g.strokeStyle = 'rgba(246,231,193,.95)'; g.lineWidth = 2;
        g.beginPath(); g.ellipse(0, 0, rr * 1.9, rr * 0.55, 0, Math.PI, Math.PI * 2); g.stroke();
        g.restore();
        ball(g, rr, '#f8e2b0', '#b98a4c');
        clipBall(g, rr, () => {
          g.fillStyle = 'rgba(160,110,60,.35)';
          g.fillRect(-rr, -rr * 0.25, rr * 2, rr * 0.16);
          g.fillRect(-rr, rr * 0.2, rr * 2, rr * 0.12);
        });
        shade(g, rr);
        g.save(); g.rotate(-0.4);
        g.strokeStyle = 'rgba(246,231,193,.95)'; g.lineWidth = 2;
        g.beginPath(); g.ellipse(0, 0, rr * 1.9, rr * 0.55, 0, 0, Math.PI); g.stroke();
        g.restore();
      }),
      // Venus: pale gold with soft swirls
      sprite((g, r) => {
        ball(g, r * 0.85, '#fff0c4', '#d29a4a');
        clipBall(g, r * 0.85, () => {
          g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5;
          for (const y of [-.35, 0, .35]) { g.beginPath(); g.ellipse(0, y * r, r, .12 * r, .15, 0, Math.PI * 2); g.stroke(); }
        });
        shade(g, r * 0.85);
      }),
      // Mars: rust red with a polar cap
      sprite((g, r) => {
        ball(g, r * 0.7, '#ff9a6b', '#a3361a');
        clipBall(g, r * 0.7, () => {
          g.fillStyle = 'rgba(255,255,255,.8)';
          g.beginPath(); g.ellipse(0, -0.62 * r, 0.3 * r, 0.12 * r, 0, 0, Math.PI * 2); g.fill();
          g.fillStyle = 'rgba(120,30,10,.35)';
          g.beginPath(); g.ellipse(0.15 * r, 0.1 * r, 0.25 * r, 0.1 * r, 0.4, 0, Math.PI * 2); g.fill();
        });
        shade(g, r * 0.7);
      }),
      // Jupiter: bands and the great red spot
      sprite((g, r) => {
        ball(g, r * 1.05, '#f1d6ae', '#a8703e');
        clipBall(g, r * 1.05, () => {
          g.fillStyle = 'rgba(150,90,45,.5)';
          for (const [y, h] of [[-.55, .14], [-.18, .18], [.22, .14], [.55, .12]]) g.fillRect(-r * 1.1, y * r, r * 2.2, h * r);
          g.fillStyle = '#c4553a';
          g.beginPath(); g.ellipse(.35 * r, .3 * r, .2 * r, .12 * r, 0, 0, Math.PI * 2); g.fill();
        });
        shade(g, r * 1.05);
      }),
      // Neptune: deep blue
      sprite((g, r) => {
        ball(g, r * 0.8, '#9cc4ff', '#2440b8');
        clipBall(g, r * 0.8, () => {
          g.fillStyle = 'rgba(255,255,255,.25)';
          g.fillRect(-r, -.1 * r, 2 * r, .08 * r);
        });
        shade(g, r * 0.8);
      }),
      // a four-point star
      sprite((g, r) => {
        g.fillStyle = '#fff';
        g.shadowColor = 'rgba(255,255,255,.9)'; g.shadowBlur = 6;
        g.beginPath();
        const s = r * 0.8, w = r * 0.16;
        g.moveTo(0, -s); g.lineTo(w, -w); g.lineTo(s, 0); g.lineTo(w, w);
        g.lineTo(0, s); g.lineTo(-w, w); g.lineTo(-s, 0); g.lineTo(-w, -w); g.closePath();
        g.fill();
      }),
    ];
  }
  // how often each kind turns up: planets mostly, a sprinkle of stars
  const MIX = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 7];

  function build() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = footer.clientWidth;
    H = footer.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    buildSprites();
    // jittered grid so they never clump
    const step = W < 760 ? 34 : 42;
    bodies = [];
    for (let y = step / 2; y < H; y += step) {
      for (let x = step / 2; x < W; x += step) {
        bodies.push({
          x: x + (Math.random() - 0.5) * step * 0.7,
          y: y + (Math.random() - 0.5) * step * 0.7,
          kind: MIX[Math.random() * MIX.length | 0],
          size: 0.55 + Math.random() * 0.45,
          rot: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.3,
          phase: Math.random() * Math.PI * 2,
          ox: 0, oy: 0, vx: 0, vy: 0,
          drop: 0,          // > 0 while falling to the floor (seconds left before floating home)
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

  // A press knocks everything nearby off its orbit: it tumbles down to the
  // bottom of the panel, bounces, rests a moment, then floats back home
  footer.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a, button')) return;
    const r = canvas.getBoundingClientRect();
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    for (const b of bodies) {
      const dx = b.x + b.ox - px;
      const dy = b.y + b.oy - py;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 180) {
        const k = 1 - d / 180;
        b.drop = 3.5 + Math.random() * 1.5;
        b.vx += (dx / d) * k * 5 + (Math.random() - 0.5) * 2;
        b.vy += (dy / d) * k * 4 - 3 * k;
        b.spin += (Math.random() - 0.5) * 4;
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
    const step = dt * 60;
    for (const b of bodies) {
      const top = waveTop(b.x, t);
      if (b.drop > 0) {
        // falling: gravity, a bounce off the floor, then a rest
        b.drop -= dt;
        b.vy += 0.5 * step;
        b.vx *= 0.99;
        b.ox += b.vx * step;
        b.oy += b.vy * step;
        const floor = H - 14 - b.y;
        if (b.oy > floor) { b.oy = floor; b.vy *= -0.45; b.vx *= 0.8; b.spin *= 0.7; }
      } else {
        // drift apart near the pointer (at most ~30px), ease home on a soft spring
        const dx = b.x + b.ox - pointer.x;
        const dy = b.y + b.oy - pointer.y;
        const d = Math.hypot(dx, dy) || 1;
        const reach = 130;
        const tx = d < reach ? (dx / d) * (1 - d / reach) * 30 : 0;
        const ty = d < reach ? (dy / d) * (1 - d / reach) * 30 : 0;
        b.vx += (tx - b.ox) * 0.01;
        b.vy += (ty - b.oy) * 0.01;
        b.vx *= 0.9;
        b.vy *= 0.9;
        b.ox += b.vx * step;
        b.oy += b.vy * step;
      }
      b.spin *= 0.99;
      b.rot += (b.spin + 0.05) * dt;

      const y0 = b.y + b.oy;
      // dropped ones stay visible wherever they land; the rest live under the wave
      if (b.drop <= 0 && y0 < top) continue;
      const x = b.x + b.ox + Math.sin(t * 0.6 + b.phase) * 2;
      const y = y0 + Math.cos(t * 0.5 + b.phase) * 2.5;
      ctx.globalAlpha = b.drop > 0 ? 1 : Math.min(1, (y0 - top) / 40);
      const s = SPRITE * b.size;
      ctx.setTransform(dpr, 0, 0, dpr, x * dpr, y * dpr);
      ctx.rotate(b.rot);
      ctx.drawImage(sprites[b.kind], -s / 2, -s / 2, s, s);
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
