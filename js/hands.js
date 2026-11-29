/* Contact: two hands reach for each other (after the "Creation of Adam").
 * Each hand is drawn as a wireframe mesh: every part (forearm, palm, thumb,
 * fingers) is a tapered tube, sketched with rings across it and lines along
 * it. Scrolling the pinned stage brings the hands together until the index
 * fingertips touch and spark; scrolling back pulls them apart. After the
 * touch, the details fade in (--t and --d on .ct-touch).
 */
(() => {
  const touch = document.querySelector('.ct-touch');
  const canvas = touch?.querySelector('.ct-touch__hands');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const smooth = (a, b, v) => { const x = Math.min(1, Math.max(0, (v - a) / (b - a))); return x * x * (3 - 2 * x); };

  // A hand pointing to +x, wrist at the origin, in "hand units".
  // Each part: a centreline and the tube's radius at each point.
  const HAND = [
    { pts: [[-2.6, 0.42], [-1.3, 0.2], [0, 0]], r: [0.34, 0.31, 0.27] },                     // forearm
    { pts: [[0, 0], [0.45, -0.03], [0.86, -0.06]], r: [0.3, 0.38, 0.36] },                   // palm
    { pts: [[0.2, -0.24], [0.52, -0.42], [0.8, -0.46]], r: [0.13, 0.11, 0.09] },             // thumb
    { pts: [[0.86, -0.2], [1.3, -0.25], [1.7, -0.22], [2.04, -0.14]], r: [0.11, 0.095, 0.085, 0.075] }, // index
    { pts: [[0.88, -0.02], [1.16, 0.03], [1.26, 0.22], [1.12, 0.32]], r: [0.11, 0.1, 0.09, 0.08] },     // middle, curled
    { pts: [[0.84, 0.13], [1.08, 0.2], [1.15, 0.35], [1.01, 0.42]], r: [0.1, 0.09, 0.085, 0.075] },     // ring, curled
    { pts: [[0.76, 0.27], [0.95, 0.33], [0.98, 0.45], [0.87, 0.5]], r: [0.085, 0.08, 0.07, 0.065] },     // little, curled
  ];
  const TIP = [2.04 + 0.075, -0.14];   // the index fingertip

  // Catmull-Rom along a centreline, returning points and radii
  function sample(part, n) {
    const out = [];
    const P = part.pts, R = part.r;
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
      for (let k = 0; k < n; k++) {
        const t = k / n, t2 = t * t, t3 = t2 * t;
        const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        out.push({ x: f(p0[0], p1[0], p2[0], p3[0]), y: f(p0[1], p1[1], p2[1], p3[1]), r: R[i] + (R[i + 1] - R[i]) * t });
      }
    }
    const last = P[P.length - 1];
    out.push({ x: last[0], y: last[1], r: R[R.length - 1] });
    return out;
  }
  const PARTS = HAND.map((p) => sample(p, 7));

  // Draw one hand: place maps hand units to the screen (scale, flip, rotate, tip position)
  function drawHand(place, color, alpha) {
    const { s, flip, rot, tx, ty } = place;
    const cos = Math.cos(rot), sin = Math.sin(rot);
    const map = (x, y) => {
      // put the fingertip at the origin, mirror for the right hand, rotate, then move
      let X = (x - TIP[0]) * flip, Y = y - TIP[1];
      return [tx + (X * cos - Y * sin) * s, ty + (X * sin + Y * cos) * s];
    };
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.9;
    for (const pts of PARTS) {
      // lines along the tube, at five angles around it
      for (const a of [-1, -0.55, 0, 0.55, 1]) {
        ctx.globalAlpha = alpha * (a === 0 ? 0.55 : 0.85);
        ctx.beginPath();
        pts.forEach((p, i) => {
          const q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)];
          const dx = q.x - o.x, dy = q.y - o.y, l = Math.hypot(dx, dy) || 1;
          const nx = -dy / l, ny = dx / l;
          const [X, Y] = map(p.x + nx * p.r * a, p.y + ny * p.r * a);
          i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y);
        });
        ctx.stroke();
      }
      // rings across the tube: flattened ellipses, so it reads as round
      ctx.globalAlpha = alpha * 0.75;
      pts.forEach((p, i) => {
        const q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)];
        const ang = Math.atan2(q.y - o.y, (q.x - o.x));
        const [X, Y] = map(p.x, p.y);
        const screenAng = Math.atan2(Math.sin(ang), Math.cos(ang) * flip) + rot;
        ctx.beginPath();
        ctx.ellipse(X, Y, p.r * s * 0.32, p.r * s, screenAng, 0, Math.PI * 2);
        ctx.stroke();
      });
    }
    ctx.globalAlpha = 1;
  }

  let W = 0, H = 0, dpr = 1;
  const dust = [];
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    dust.length = 0;
    for (let i = 0; i < Math.round(W * H / 6000); i++) dust.push({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.1 + 0.2, tw: Math.random() * 6.28 });
  }

  let t = 0, time = 0, last = performance.now(), visible = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(touch);

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    time += dt;
    if (visible) {
      const r = touch.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / Math.max(r.height - innerHeight, 1)));
      const target = reduceMotion ? 1 : smooth(0.05, 0.62, p);
      t += (target - t) * (1 - Math.exp(-dt * 8));          // a little easing behind the scroll
      const details = smooth(0.7, 0.88, p);
      touch.style.setProperty('--t', t.toFixed(4));
      touch.style.setProperty('--d', details.toFixed(4));
      draw(t, details);
    }
    requestAnimationFrame(frame);
  }

  function draw(t, details) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // faint dust
    for (const d of dust) {
      ctx.globalAlpha = 0.25 + 0.25 * Math.sin(time * 1.5 + d.tw);
      ctx.fillStyle = '#cfd9ff';
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    const mobile = W < 760;
    const s = mobile ? W * 0.16 : Math.min(W * 0.11, H * 0.17);
    const cy = H * (mobile ? 0.36 : 0.5) - details * H * (mobile ? 0.04 : 0.1);
    const gap = 2 + (1 - t) * 4;
    const away = (1 - t) * W * (mobile ? 0.45 : 0.34);
    const fade = 1 - details * 0.35;

    // left: a warm wireframe, slightly lowered and relaxed like Adam's hand
    drawHand({ s, flip: 1, rot: 0.12 - (1 - t) * 0.12, tx: W / 2 - gap - away, ty: cy + 4 + (1 - t) * 30 }, '#ff8f74', 0.9 * fade);
    // right: a cool wireframe, reaching down from the other side
    drawHand({ s, flip: -1, rot: -0.16 + (1 - t) * 0.1, tx: W / 2 + gap + away, ty: cy - 4 - (1 - t) * 30 }, '#a9c2ff', 0.9 * fade);

    // the spark when the fingertips meet
    const spark = smooth(0.92, 1, t);
    if (spark > 0) {
      const R = s * (0.5 + 0.25 * Math.sin(time * 3));
      const g = ctx.createRadialGradient(W / 2, cy, 0, W / 2, cy, R * 2.2);
      g.addColorStop(0, `rgba(255,255,255,${0.95 * spark})`);
      g.addColorStop(0.15, `rgba(200,215,255,${0.6 * spark})`);
      g.addColorStop(1, 'rgba(120,150,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(W / 2, cy, R * 2.2, 0, Math.PI * 2);
      ctx.fill();
      // a ring rippling out
      const ring = (time * 0.8) % 1;
      ctx.strokeStyle = `rgba(200,215,255,${(1 - ring) * 0.6 * spark})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(W / 2, cy, s * (0.3 + ring * 2.4), 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);
})();
