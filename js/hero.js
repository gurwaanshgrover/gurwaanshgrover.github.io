/* Hero: the greeting set large, with the portrait in an electric blue circle
 * and a project tile sitting in its words.
 * - When the loader ends (gg:loaded) the lines rise and the portrait and tile pop in
 *   (css/hero.css does the motion).
 * - Words near the pointer swell to bold and ease back to normal as it moves on.
 * - Scrolling on, the words swirl away round the vortex's centre and fade, one
 *   after another, while the vortex behind dims.
 */
(() => {
  const hero = document.querySelector('.hero');
  if (!hero) return;

  const title = hero.querySelector('.hero__title');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

  // ---------- Words: each one its own span, so each can turn bold ----------
  const words = [];
  for (const line of title.querySelectorAll('.hero__line')) {
    for (const node of [...line.childNodes]) {
      if (node.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment();
        for (const part of node.textContent.split(/(\s+)/)) {
          if (!part) continue;
          if (/^\s+$/.test(part)) { frag.append(part); continue; }
          const w = document.createElement('span');
          w.className = 'hero__word';
          w.textContent = part;
          frag.append(w);
          words.push({ el: w, hot: 0 });
        }
        node.replaceWith(frag);
      }
    }
  }

  // ---------- …bold near the pointer, normal again once it has passed ----------
  const pointer = { x: -1e4, y: -1e4 };
  let running = false;
  function heat() {
    const reach = parseFloat(getComputedStyle(title).fontSize) * 1.8;
    let busy = false;
    for (const w of words) {
      const r = w.el.getBoundingClientRect();
      // closer counts more across than up and down, so a line lights up as a phrase
      const d = Math.hypot(Math.max(0, Math.abs(pointer.x - (r.left + r.width / 2)) - r.width / 2), (pointer.y - (r.top + r.height / 2)) * 1.4);
      const target = 1 - smooth(reach * 0.15, reach, d);
      w.hot += (target - w.hot) * 0.14;
      if (Math.abs(target - w.hot) < 0.003) w.hot = target;
      else busy = true;
      w.el.style.fontWeight = Math.round(500 + w.hot * 200);
    }
    running = busy;
    if (busy) requestAnimationFrame(heat);
  }
  function wake() {
    if (!running) { running = true; requestAnimationFrame(heat); }
  }
  if (!reduceMotion) {
    title.addEventListener('pointermove', (e) => { pointer.x = e.clientX; pointer.y = e.clientY; wake(); }, { passive: true });
    title.addEventListener('pointerleave', () => { pointer.x = pointer.y = -1e4; wake(); });
  }

  // ---------- Scroll: the words swirl away round the vortex, like its stars ----------
  // the words, the portrait and the tile, each with its place relative to the
  // greeting's centre (measured untransformed)
  const items = [...title.querySelectorAll('.hero__word, .hero__avatar, .hero__tile')]
    .map((el) => ({ el, dx: 0, dy: 0 }));
  function measure() {
    for (const it of items) it.el.style.transform = '';
    const t = title.getBoundingClientRect();
    const cx = t.left + t.width / 2;
    const cy = t.top + t.height / 2;
    for (const it of items) {
      const r = it.el.getBoundingClientRect();
      it.dx = r.left + r.width / 2 - cx;
      it.dy = r.top + r.height / 2 - cy;
    }
    lastP = -1;
  }

  // p: 0 → 1 over the first three quarters of a screen of scrolling. One after
  // another, left to right, each turns half way round the centre, drifting
  // outward, and fades
  let lastP = -1;
  function swirl(p) {
    if (p === lastP) return;
    lastP = p;
    if (p > 0) title.classList.add('is-settled');
    items.forEach((it, i) => {
      const local = clamp01((p - (i / items.length) * 0.4) / 0.6);
      if (local === 0) { it.el.style.transform = ''; it.el.style.opacity = ''; return; }
      const e = local * local;
      const r = Math.hypot(it.dx, it.dy) * (1 + 0.5 * e) + e * 40;
      const a = Math.atan2(it.dy, it.dx) + e * Math.PI;
      it.el.style.transform = `translate(${(Math.cos(a) * r - it.dx).toFixed(1)}px, ${(Math.sin(a) * r - it.dy).toFixed(1)}px)`;
      it.el.style.opacity = (1 - smooth(0.4, 1, local)).toFixed(3);
    });
  }

  // ---------- Space behind, and the scroll ----------
  let loaded = false;
  function onScroll() {
    const r = hero.getBoundingClientRect();
    // done after three quarters of a screen: through the short pin and on as it scrolls away
    const p = clamp01(-r.top / (innerHeight * 0.75));
    if (!reduceMotion) swirl(p);
    if (!loaded) return;
    const t = title.getBoundingClientRect();
    Space.set({
      cx: t.left + t.width / 2,
      cy: t.top + t.height / 2,
      hole: Math.max(t.width, t.height) * 0.32,
      bright: 0.3 * (1 - smooth(0.2, 1, p)),
    });
  }

  document.addEventListener('gg:loaded', () => {
    loaded = true;
    document.body.classList.add('is-loaded');
    Space.set({ speed: 0.3, zoom: 1.45 });
    // the lines have risen by now: stop clipping them and measure them in place
    setTimeout(() => { title.classList.add('is-settled'); measure(); onScroll(); }, 2600);
    onScroll();
  });

  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { measure(); onScroll(); });
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { measure(); onScroll(); });
  measure();
})();
