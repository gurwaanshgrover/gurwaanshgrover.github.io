/* Hero: the greeting set large, with the portrait in an electric blue circle
 * and a project tile sitting in its words.
 * - When the loader ends (gg:loaded) the lines rise and the portrait and tile pop in
 *   (css/hero.css does the motion).
 * - Words near the pointer swell to bold and ease back to normal as it moves on.
 * - Scrolling on, the greeting comes towards the viewer, growing bigger and bigger,
 *   and vanishes, while the vortex behind dims.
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

  // ---------- Scroll: the greeting comes towards you, bigger and bigger, and is gone ----------
  // p: 0 → 1 over the first three quarters of a screen of scrolling. The scale
  // grows exponentially (×2 each quarter), so each step feels bigger than the
  // last; near the end it softens and fades as it passes the viewer
  let lastP = -1;
  function zoom(p) {
    if (p === lastP) return;
    lastP = p;
    if (p > 0) title.classList.add('is-settled');
    // only the resting greeting takes the pointer; once it grows it must not cover the work below
    title.style.pointerEvents = p > 0 ? 'none' : '';
    title.style.visibility = p >= 0.97 ? 'hidden' : '';
    if (p === 0) { title.style.transform = title.style.opacity = title.style.filter = ''; return; }
    // once the stage has scrolled past its short pin, hold the greeting in the middle of the screen
    const pinEnd = hero.offsetHeight - innerHeight;
    const follow = Math.max(0, -hero.getBoundingClientRect().top - pinEnd);
    title.style.transform = `translateY(${follow.toFixed(1)}px) scale(${Math.pow(16, p).toFixed(3)})`;
    title.style.opacity = (1 - smooth(0.55, 0.95, p)).toFixed(3);
    title.style.filter = p > 0.6 ? `blur(${(smooth(0.6, 1, p) * 6).toFixed(2)}px)` : '';
  }

  // ---------- Space behind, and the scroll ----------
  let loaded = false;
  function onScroll() {
    const r = hero.getBoundingClientRect();
    // done after three quarters of a screen: through the short pin and on as it scrolls away
    const p = clamp01(-r.top / (innerHeight * 0.75));
    if (!reduceMotion) zoom(p);
    if (!loaded) return;
    Space.set({
      cx: innerWidth / 2,
      cy: Math.max(r.top, 0) + innerHeight / 2,
      hole: Math.min(innerWidth, innerHeight) * 0.3,
      bright: 0.3 * (1 - smooth(0.2, 1, p)),
    });
  }

  document.addEventListener('gg:loaded', () => {
    loaded = true;
    document.body.classList.add('is-loaded');
    Space.set({ speed: 0.3, zoom: 1.45 });
    // the lines have risen by now: stop clipping them
    setTimeout(() => title.classList.add('is-settled'), 2600);
    onScroll();
  });

  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
})();
