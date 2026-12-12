/* Star-ring cursor: a segmented 3D ring of prism glass, its edges splitting the
 * light into a rainbow that slides as it turns, full of glints.
 * It spins on its own, tilts with mouse velocity, and gets a spin kick from scrolling.
 * Hovering links/buttons enlarges it.
 */
(() => {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'cursor';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  document.documentElement.classList.add('has-cursor');
  const ctx = canvas.getContext('2d');

  const BOX = 140;   // canvas size (css px)
  const RADIUS = 20; // ring outer radius (css px) at rest
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = BOX * dpr;
  canvas.height = BOX * dpr;
  canvas.style.width = BOX + 'px';
  canvas.style.height = BOX + 'px';

  // ---------- Geometry (ring in XY plane, z = thickness) ----------
  const SEGS = 14;
  const GAP = 0.05;
  const R_IN = 0.66;
  const R_OUT = 1;
  const T = 0.13;
  const lines = [];  // [x1,y1,z1,x2,y2,z2]
  const stars = [];  // [x,y,z,size]
  const at = (r, a, z) => [r * Math.cos(a), r * Math.sin(a), z];

  for (let i = 0; i < SEGS; i++) {
    const a0 = (i / SEGS) * Math.PI * 2 + GAP / 2;
    const a1 = ((i + 1) / SEGS) * Math.PI * 2 - GAP / 2;
    for (const r of [R_IN, R_OUT]) for (const z of [-T, T]) {
      const n = 4;
      for (let k = 0; k < n; k++) {
        lines.push([...at(r, a0 + ((a1 - a0) * k) / n, z), ...at(r, a0 + ((a1 - a0) * (k + 1)) / n, z)]);
      }
    }
    for (const a of [a0, a1]) {
      const c = [at(R_IN, a, -T), at(R_OUT, a, -T), at(R_OUT, a, T), at(R_IN, a, T)];
      for (let k = 0; k < 4; k++) lines.push([...c[k], ...c[(k + 1) % 4]]);
    }
    for (let s = 0; s < 9; s++) {
      stars.push([
        ...at(R_IN + Math.random() * (R_OUT - R_IN), a0 + Math.random() * (a1 - a0), (Math.random() * 2 - 1) * T),
        Math.random() < 0.2 ? 1.4 : 0.7,
      ]);
    }
  }

  // ---------- State ----------
  const mouse = { x: innerWidth / 2, y: innerHeight / 2 };
  const pos = { ...mouse };
  let visible = false;
  let spin = 0;
  let spinVel = 0;        // extra spin from scrolling
  let tiltX = 1.05;
  let tiltY = 0;
  let scale = 1;
  let mode = 'none';
  let pressed = false;
  let opacity = 0;

  addEventListener('pointermove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    if (!visible) { pos.x = mouse.x; pos.y = mouse.y; }
    visible = true;
    const el = e.target.closest?.('[data-cursor], a, button, summary');
    mode = el ? (el.dataset.cursor || 'link') : 'none';
  }, { passive: true });
  document.addEventListener('pointerleave', () => { visible = false; });
  addEventListener('pointerdown', () => { pressed = true; });
  addEventListener('pointerup', () => { pressed = false; });
  addEventListener('wheel', (e) => { spinVel += Math.max(-40, Math.min(40, e.deltaY)) * 0.02; }, { passive: true });
  let lastScroll = scrollY;
  addEventListener('scroll', () => {
    spinVel += (scrollY - lastScroll) * 0.01;
    lastScroll = scrollY;
  }, { passive: true });

  function project(x, y, z, cs, sn, cx, sx, cy, sy, size) {
    // spin around ring axis, then tilt around X, then Y
    const px = x * cs - y * sn;
    const py = x * sn + y * cs;
    const pz = z;
    const y2 = py * cx - pz * sx;
    const z2 = py * sx + pz * cx;
    const x3 = px * cy + z2 * sy;
    const z3 = -px * sy + z2 * cy;
    const f = 4 / (4 - z3);
    return [BOX / 2 + x3 * size * f, BOX / 2 + y2 * size * f, z3];
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;

    const vx = mouse.x - pos.x;
    const vy = mouse.y - pos.y;
    const follow = 1 - Math.exp(-dt * 18);
    pos.x += vx * follow;
    pos.y += vy * follow;

    const targetScale = (mode === 'link' ? 1.5 : 1) * (pressed ? 0.8 : 1);
    scale += (targetScale - scale) * (1 - Math.exp(-dt * 10));
    tiltX += (1.05 + vy * 0.012 - tiltX) * (1 - Math.exp(-dt * 6));
    tiltY += (Math.max(-0.7, Math.min(0.7, vx * 0.012)) - tiltY) * (1 - Math.exp(-dt * 6));
    spinVel *= Math.exp(-dt * 2.5);
    spin += dt * ((mode === 'link' ? 1.4 : 0.6) + spinVel + Math.hypot(vx, vy) * 0.01);
    opacity += ((visible ? 1 : 0) - opacity) * (1 - Math.exp(-dt * 10));

    canvas.style.transform = `translate3d(${pos.x - BOX / 2}px, ${pos.y - BOX / 2}px, 0)`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, BOX, BOX);
    ctx.globalAlpha = opacity;

    const size = RADIUS * scale;
    const cs = Math.cos(spin), sn = Math.sin(spin);
    const cx = Math.cos(tiltX), sx = Math.sin(tiltX);
    const cy = Math.cos(tiltY), sy = Math.sin(tiltY);

    // Prism glass: light adds up, as it does through glass
    ctx.globalCompositeOperation = 'lighter';
    // the colour a point splits into depends on where it sits round the ring and
    // on how the ring is turned, so the rainbow slides over it as it spins and tilts
    const hueAt = (x, y, z) => (Math.atan2(y, x) * 114 + z * 300 + spin * 70 + tiltY * 160 + 3600) % 360;
    // mostly icy glass; two bands of rainbow sweep round as it turns
    const glass = (x, y, z, front) => {
      const band = 0.5 + 0.5 * Math.sin(Math.atan2(y, x) * 2 - spin * 1.3 + tiltY * 2);
      const k = Math.min(1, Math.max(0, (band - 0.55) / 0.3));
      const sat = (25 + 75 * k) | 0;
      const hue = k > 0 ? hueAt(x, y, z) | 0 : 218;
      const light = (82 - 14 * k) | 0;
      return `hsla(${hue}, ${sat}%, ${light}%, ${front ? 0.85 : 0.3})`;
    };

    // the blocks' faces: icy blue glass, the near ones brighter
    for (let i = 0; i < SEGS; i++) {
      const a0 = (i / SEGS) * Math.PI * 2 + GAP / 2;
      const a1 = ((i + 1) / SEGS) * Math.PI * 2 - GAP / 2;
      for (const z of [-T, T]) {
        const q = [at(R_IN, a0, z), at(R_OUT, a0, z), at(R_OUT, a1, z), at(R_IN, a1, z)]
          .map((c) => project(c[0], c[1], c[2], cs, sn, cx, sx, cy, sy, size));
        const near = (q[0][2] + q[2][2]) / 2 > 0;
        ctx.fillStyle = near ? 'rgba(150, 178, 235, 0.16)' : 'rgba(110, 135, 200, 0.07)';
        ctx.beginPath();
        ctx.moveTo(q[0][0], q[0][1]);
        for (let k = 1; k < 4; k++) ctx.lineTo(q[k][0], q[k][1]);
        ctx.closePath();
        ctx.fill();
      }
    }

    // edges: icy glass, splitting into a rainbow where the bands pass; the back ones dimmer
    ctx.lineWidth = 0.8;
    for (const l of lines) {
      const a = project(l[0], l[1], l[2], cs, sn, cx, sx, cy, sy, size);
      const b = project(l[3], l[4], l[5], cs, sn, cx, sx, cy, sy, size);
      const front = a[2] + b[2] > 0;
      ctx.strokeStyle = glass((l[0] + l[3]) / 2, (l[1] + l[4]) / 2, (l[2] + l[5]) / 2, front);
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }

    // glints: mostly white, some caught in a colour of the spectrum
    stars.forEach((s, i) => {
      const p = project(s[0], s[1], s[2], cs, sn, cx, sx, cy, sy, size);
      const a = 0.45 + 0.55 * (p[2] + 1) / 2;
      ctx.fillStyle = i % 3 ? `rgba(235, 242, 255, ${a})` : `hsla(${hueAt(s[0], s[1], s[2]) | 0}, 100%, 70%, ${a})`;
      ctx.beginPath();
      ctx.arc(p[0], p[1], s[3] * Math.min(scale, 1.4), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalCompositeOperation = 'source-over';

    // Precise pointer dot at the real mouse position
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(BOX / 2 + (mouse.x - pos.x), BOX / 2 + (mouse.y - pos.y), 2, 0, Math.PI * 2);
    ctx.fill();

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
