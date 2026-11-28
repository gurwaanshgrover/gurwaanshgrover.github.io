/* "Let's work together!" footer: a field of small white shapes (dots, squares,
 * triangles, crosses) filling the lower part of the blue panel under a slowly
 * rolling wave. Shapes drift a little and step aside from the pointer.
 */
(() => {
  const footer = document.querySelector('.cta-footer');
  const canvas = footer?.querySelector('.cta-footer__field');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let W = 0;
  let H = 0;
  let dpr = 1;
  let shapes = [];
  const pointer = { x: -9999, y: -9999 };

  function build() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = footer.clientWidth;
    H = footer.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    // jittered grid so shapes never clump
    const step = W < 760 ? 26 : 34;
    shapes = [];
    for (let y = step / 2; y < H; y += step) {
      for (let x = step / 2; x < W; x += step) {
        shapes.push({
          x: x + (Math.random() - 0.5) * step * 0.7,
          y: y + (Math.random() - 0.5) * step * 0.7,
          kind: Math.random() * 4 | 0,
          size: 2.5 + Math.random() * 2.5,
          rot: Math.random() * Math.PI,
          phase: Math.random() * Math.PI * 2,
          ox: 0,
          oy: 0,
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

  // the wave the field sits under: y position of its top edge at x
  const waveTop = (x, t) => H * 0.44
    + Math.sin(x / W * Math.PI * 2 + t * 0.5) * H * 0.04
    + Math.sin(x / W * Math.PI * 5 - t * 0.35) * H * 0.02
    - (x / W) * H * 0.06;

  function draw(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (const s of shapes) {
      const top = waveTop(s.x, t);
      if (s.y < top) continue;
      // fade in just under the wave's edge
      const edge = Math.min(1, (s.y - top) / 40);
      // step aside from the pointer
      const dx = s.x - pointer.x;
      const dy = s.y - pointer.y;
      const d = Math.hypot(dx, dy);
      const push = d < 90 ? (1 - d / 90) * 18 : 0;
      s.ox += ((d ? dx / d : 0) * push - s.ox) * 0.12;
      s.oy += ((d ? dy / d : 0) * push - s.oy) * 0.12;
      const x = s.x + s.ox + Math.sin(t * 0.8 + s.phase) * 1.5;
      const y = s.y + s.oy + Math.cos(t * 0.7 + s.phase) * 1.5;
      const r = s.size;
      ctx.globalAlpha = edge;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(s.rot + t * 0.2);
      ctx.beginPath();
      if (s.kind === 0) {
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
      } else if (s.kind === 1) {
        ctx.fillRect(-r, -r, r * 2, r * 2);
      } else if (s.kind === 2) {
        ctx.moveTo(0, -r * 1.2);
        ctx.lineTo(r * 1.1, r * 0.8);
        ctx.lineTo(-r * 1.1, r * 0.8);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.moveTo(-r, -r); ctx.lineTo(r, r);
        ctx.moveTo(r, -r); ctx.lineTo(-r, r);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  let running = false;
  let start = performance.now();
  function frame(now) {
    if (!running) return;
    draw(reduceMotion ? 0 : (now - start) / 1000);
    requestAnimationFrame(frame);
  }

  // only animate while the footer is on screen
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !running) { running = true; requestAnimationFrame(frame); }
    else if (!e.isIntersecting) running = false;
  }).observe(footer);

  addEventListener('resize', build);
  build();
  draw(0);
})();
