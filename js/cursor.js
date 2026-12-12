/* Star-ring cursor: a segmented 3D ring of solid, glossy electric blue blocks with a
 * few glints of starlight on them.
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
  const faces = [];  // each a quad of 4 [x,y,z] corners: the blocks' surfaces
  const stars = [];  // [x,y,z,size]
  const at = (r, a, z) => [r * Math.cos(a), r * Math.sin(a), z];

  for (let i = 0; i < SEGS; i++) {
    const a0 = (i / SEGS) * Math.PI * 2 + GAP / 2;
    const a1 = ((i + 1) / SEGS) * Math.PI * 2 - GAP / 2;
    for (const a of [a0, a1]) {
      faces.push([at(R_IN, a, -T), at(R_OUT, a, -T), at(R_OUT, a, T), at(R_IN, a, T)]);
    }
    // top, bottom, outer and inner surfaces, in 4 strips so the curve shades smoothly
    const n = 4;
    for (let k = 0; k < n; k++) {
      const b0 = a0 + ((a1 - a0) * k) / n;
      const b1 = a0 + ((a1 - a0) * (k + 1)) / n;
      for (const z of [-T, T]) faces.push([at(R_IN, b0, z), at(R_OUT, b0, z), at(R_OUT, b1, z), at(R_IN, b1, z)]);
      for (const r of [R_IN, R_OUT]) faces.push([at(r, b0, -T), at(r, b1, -T), at(r, b1, T), at(r, b0, T)]);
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

  function turn(x, y, z, cs, sn, cx, sx, cy, sy) {
    // spin around ring axis, then tilt around X, then Y
    const px = x * cs - y * sn;
    const py = x * sn + y * cs;
    const pz = z;
    const y2 = py * cx - pz * sx;
    const z2 = py * sx + pz * cx;
    const x3 = px * cy + z2 * sy;
    const z3 = -px * sy + z2 * cy;
    return [x3, y2, z3];
  }

  function project(x, y, z, cs, sn, cx, sx, cy, sy, size) {
    const [x3, y2, z3] = turn(x, y, z, cs, sn, cx, sx, cy, sy);
    const f = 4 / (4 - z3);
    return [BOX / 2 + x3 * size * f, BOX / 2 + y2 * size * f, z3];
  }

  // a soft key light from the upper left, in front (screen y points down)
  const LIGHT = (() => { const v = [-0.45, -0.7, 0.55]; const l = Math.hypot(...v); return v.map((c) => c / l); })();
  const HALF = (() => { const v = [LIGHT[0], LIGHT[1], LIGHT[2] + 1]; const l = Math.hypot(...v); return v.map((c) => c / l); })();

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

    // Solid silver blocks, painted back to front
    const drawn = faces.map((q) => {
      const v = q.map((c) => turn(c[0], c[1], c[2], cs, sn, cx, sx, cy, sy));
      const p = q.map((c) => project(c[0], c[1], c[2], cs, sn, cx, sx, cy, sy, size));
      // the face's normal, turned towards the viewer
      const ux = v[1][0] - v[0][0], uy = v[1][1] - v[0][1], uz = v[1][2] - v[0][2];
      const wx = v[3][0] - v[0][0], wy = v[3][1] - v[0][1], wz = v[3][2] - v[0][2];
      let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const depth = (v[0][2] + v[1][2] + v[2][2] + v[3][2]) / 4;
      return { p, depth, nx, ny, nz };
    }).sort((a, b) => a.depth - b.depth);

    ctx.lineJoin = 'round';
    ctx.lineWidth = 0.5;
    for (const f of drawn) {
      // glossy electric blue (the hero portrait's circle, #2d5bff): deep blue in
      // shadow, the full blue where the light falls, a tight white highlight
      const diffuse = Math.max(0, f.nx * LIGHT[0] + f.ny * LIGHT[1] + f.nz * LIGHT[2]);
      const spec = Math.pow(Math.max(0, f.nx * HALF[0] + f.ny * HALF[1] + f.nz * HALF[2]), 28);
      // a little of the dark sky reflected along the grazing angles
      const rim = Math.pow(1 - f.nz, 2);
      const k = Math.max(0, Math.min(1, 0.15 + 0.95 * diffuse - 0.25 * rim));
      const mix = (lo, hi) => Math.min(255, lo + (hi - lo) * k + 255 * spec) | 0;
      ctx.fillStyle = `rgb(${mix(10, 45)}, ${mix(22, 91)}, ${mix(90, 255)})`;
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.12 + 0.4 * spec})`;
      ctx.beginPath();
      ctx.moveTo(f.p[0][0], f.p[0][1]);
      for (let k = 1; k < 4; k++) ctx.lineTo(f.p[k][0], f.p[k][1]);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // glints of starlight on the near side
    for (const s of stars) {
      const p = project(s[0], s[1], s[2], cs, sn, cx, sx, cy, sy, size);
      if (p[2] < 0.05) continue;
      ctx.fillStyle = `rgba(255, 255, 255, ${0.35 + 0.65 * Math.min(1, p[2] * 1.5)})`;
      ctx.beginPath();
      ctx.arc(p[0], p[1], s[3] * 0.6 * Math.min(scale, 1.4), 0, Math.PI * 2);
      ctx.fill();
    }

    // Precise pointer dot at the real mouse position
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(BOX / 2 + (mouse.x - pos.x), BOX / 2 + (mouse.y - pos.y), 2, 0, Math.PI * 2);
    ctx.fill();

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
