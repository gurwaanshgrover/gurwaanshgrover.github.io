/* Hero: the greeting set large, with the portrait in an electric blue circle
 * and a project tile sitting in its words.
 * - When the loader ends (gg:loaded) the lines rise and the portrait and tile pop in
 *   (css/hero.css does the motion).
 * - Words near the pointer swell to bold and ease back to normal as it moves on.
 * - One scroll down plays it out: the greeting expands towards the viewer while its
 *   letters slide apart, and vanishes; the page glides on to the work as it goes.
 *   Back at the top it returns. All of it moves by transform, so it stays smooth.
 */
(() => {
  const hero = document.querySelector('.hero');
  if (!hero) return;

  const title = hero.querySelector('.hero__title');
  const cta = hero.querySelector('.hero__cta');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

  // ---------- Words: each one its own span, so each can turn bold, and each letter
  // its own span inside, so the letters can slide apart ----------
  const words = [];
  for (const line of title.querySelectorAll('.hero__line, .hero__accent')) {
    for (const node of [...line.childNodes]) {
      if (node.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment();
        for (const part of node.textContent.split(/(\s+)/)) {
          if (!part) continue;
          if (/^\s+$/.test(part)) { frag.append(part); continue; }
          const w = document.createElement('span');
          w.className = 'hero__word';
          for (const ch of part) {
            const c = document.createElement('span');
            c.className = 'hero__ch';
            c.textContent = ch;
            w.append(c);
          }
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
  // exponentially (×2 each quarter) about the centre, and every letter (with the
  // portrait and the tile) slides outward from the centre more and more, so the
  // spacing opens and the words slide away; it fades as it passes the viewer
  const sliders = [...title.querySelectorAll('.hero__ch, .hero__avatar, .hero__tile')].map((el) => ({ el, dx: 0 }));
  // each one's distance from the greeting's centre line, measured at rest
  function measure() {
    const t = title.getBoundingClientRect();
    const cx = t.left + t.width / 2;
    for (const s of sliders) {
      const r = s.el.getBoundingClientRect();
      s.dx = r.left + r.width / 2 - cx;
    }
  }
  let p = 0;
  function draw() {
    if (p > 0) title.classList.add('is-settled');
    // the View projects button leaves as soon as the greeting starts to play out
    if (cta?.classList.toggle('is-gone', p > 0 || scrollY > 4)) cta.classList.add('has-left');
    // only the resting greeting takes the pointer; once it grows it must not cover the work below
    title.style.pointerEvents = p > 0 ? 'none' : '';
    title.style.visibility = p >= 0.97 ? 'hidden' : '';
    if (p === 0) {
      title.style.transform = title.style.opacity = '';
      for (const s of sliders) s.el.style.transform = '';
    } else {
      title.style.transform = `scale(${Math.pow(16, p).toFixed(4)})`;
      const spread = 0.7 * p * p;
      for (const s of sliders) s.el.style.transform = `translateX(${(s.dx * spread).toFixed(2)}px)`;
      title.style.opacity = (1 - smooth(0.55, 0.95, p)).toFixed(3);
    }
    if (loaded) Space.set({ bright: 0.3 * (1 - smooth(0.1, 0.9, p)) });
  }

  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  let playing = false;
  // play p towards `to`; `at` (0…1) calls `then` part way through, so the next move can overlap
  function play(to, ms, then, at = 1) {
    playing = true;
    title.style.willChange = 'transform, opacity';
    const from = p;
    const start = performance.now();
    let fired = false;
    // time is read here, not taken from the frame: a frame's stamp can precede `start`
    (function step() {
      const t = clamp01((performance.now() - start) / ms);
      p = from + (to - from) * ease(t);
      draw();
      if (!fired && t >= at) { fired = true; then?.(); }
      if (t < 1) requestAnimationFrame(step);
      else { title.style.willChange = ''; if (!gliding) playing = false; }
    })();
  }

  // the page's own glide to the work: one eased curve, at the display's frame rate
  let gliding = false;
  function glide(toY, ms) {
    gliding = true;
    const fromY = scrollY;
    const start = performance.now();
    (function step() {
      const t = clamp01((performance.now() - start) / ms);
      scrollTo(0, fromY + (toY - fromY) * ease(t));
      if (t < 1) requestAnimationFrame(step);
      else { gliding = false; playing = false; }
    })();
  }

  // out: expand, the glide setting off as the greeting fades; back: when the visitor returns to the top
  const work = document.getElementById('projects');
  function goOut() {
    if (playing || p > 0) return;
    measure();
    if (reduceMotion) { p = 1; draw(); work.scrollIntoView(); return; }
    play(1, 1500, () => glide(work.getBoundingClientRect().top + scrollY, 1100), 0.7);
  }
  function comeBack() {
    if (playing || p === 0) return;
    play(0, reduceMotion ? 1 : 1000);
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
    if (cta?.classList.toggle('is-gone', p > 0 || scrollY > 4)) cta.classList.add('has-left');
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
