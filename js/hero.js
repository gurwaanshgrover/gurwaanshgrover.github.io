/* Hero: the greeting set large, with the portrait in an electric blue circle
 * and a project tile sitting in its words.
 * - When the loader ends (gg:loaded) the lines rise and the portrait and tile pop in
 *   (css/hero.css does the motion).
 * - Words near the pointer swell to bold and ease back to normal as it moves on.
 * - One scroll down plays it out: the greeting expands towards the viewer, its
 *   words spreading past, and vanishes; then the page glides to the work.
 *   Back at the top it returns.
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

  // ---------- One scroll: the greeting expands through the viewer, then the work ----------
  // p: 0 → 1, played over time rather than tied to the scroll. The scale grows
  // exponentially (×2 each quarter) about the centre, so the words spread apart
  // and rush past, their spacing opening wider and wider; crisp while it comes,
  // it softens and fades as it passes
  let p = 0;
  function draw() {
    if (p > 0) title.classList.add('is-settled');
    // only the resting greeting takes the pointer; once it grows it must not cover the work below
    title.style.pointerEvents = p > 0 ? 'none' : '';
    title.style.visibility = p >= 0.97 ? 'hidden' : '';
    if (p === 0) {
      title.style.transform = title.style.opacity = title.style.filter = '';
      title.style.letterSpacing = title.style.wordSpacing = '';
    } else {
      title.style.transform = `scale(${Math.pow(16, p).toFixed(3)})`;
      // the letters and words open up more and more as it comes (from the resting -.045em)
      const open = p * p;
      title.style.letterSpacing = `${(-0.045 + 0.35 * open).toFixed(4)}em`;
      title.style.wordSpacing = `${(0.6 * open).toFixed(4)}em`;
      title.style.opacity = (1 - smooth(0.6, 0.95, p)).toFixed(3);
      // drawn before the scale, so on screen the softening grows with the text
      title.style.filter = p > 0.65 ? `blur(${(smooth(0.65, 1, p) * 2.5).toFixed(2)}px)` : '';
    }
    if (loaded) Space.set({ bright: 0.3 * (1 - smooth(0.1, 0.9, p)) });
  }

  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  let playing = false;
  function play(to, ms, then) {
    playing = true;
    const from = p;
    const start = performance.now();
    (function step(now) {
      const t = Math.min(1, (now - start) / ms);
      p = from + (to - from) * ease(t);
      draw();
      if (t < 1) requestAnimationFrame(step);
      else { playing = false; then?.(); }
    })(start);
  }

  // out: expand, then glide down to the work; back: when the visitor returns to the top
  const work = document.getElementById('projects');
  function goOut() {
    if (playing || p > 0) return;
    play(1, reduceMotion ? 1 : 1300, () => work.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' }));
  }
  function comeBack() {
    if (playing || p === 0) return;
    play(0, reduceMotion ? 1 : 900);
  }

  // the first scroll down from the top plays it; while it plays the page holds still
  const atTop = () => scrollY < 4;
  addEventListener('wheel', (e) => {
    if (playing) { e.preventDefault(); return; }
    if (atTop() && p === 0 && e.deltaY > 0) { e.preventDefault(); goOut(); }
  }, { passive: false });
  let touchY = null;
  addEventListener('touchstart', (e) => { touchY = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchmove', (e) => {
    if (playing) { e.preventDefault(); return; }
    if (touchY !== null && atTop() && p === 0 && touchY - e.touches[0].clientY > 12) { e.preventDefault(); touchY = null; goOut(); }
  }, { passive: false });
  addEventListener('keydown', (e) => {
    if (!['ArrowDown', 'PageDown', ' ', 'Spacebar'].includes(e.key) || e.target.closest?.('input, textarea, [contenteditable]')) return;
    if (playing) { e.preventDefault(); return; }
    if (atTop() && p === 0) { e.preventDefault(); goOut(); }
  });

  // ---------- Space behind, and the scroll ----------
  let loaded = false;
  let lastY = scrollY;
  function onScroll() {
    const up = scrollY < lastY;
    lastY = scrollY;
    // reached the page some other way (a link, the scrollbar): the greeting is already gone
    if (!playing && p === 0 && scrollY > innerHeight * 0.25) { p = 1; draw(); }
    // heading back up near the top: the greeting returns (never on the glide down)
    if (!playing && p === 1 && up && scrollY < innerHeight * 0.35) comeBack();
    if (!loaded) return;
    const r = hero.getBoundingClientRect();
    Space.set({
      cx: innerWidth / 2,
      cy: Math.max(r.top, 0) + innerHeight / 2,
      hole: Math.min(innerWidth, innerHeight) * 0.3,
    });
  }

  document.addEventListener('gg:loaded', () => {
    loaded = true;
    document.body.classList.add('is-loaded');
    Space.set({ speed: 0.3, zoom: 1.45 });
    // the lines have risen by now: stop clipping them
    setTimeout(() => title.classList.add('is-settled'), 2600);
    draw();
    onScroll();
  });

  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
})();
