/* Parallax across the site: titles, images and cards drift a little with the
 * pointer and with the scroll, each by its own depth, so the pages feel layered.
 * Uses the CSS `translate` property, which adds to any transform an element
 * already has (hover zooms, entrance animations), so nothing else is disturbed.
 * Pointer drift only where there is a mouse; scroll drift everywhere.
 * Off for reduced motion.
 */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // selector → depth: px of drift at the edge of the screen / scroll factor
  const LAYERS = [
    ['.work__title, .xp__title, .manifesto__title, .caps__title, .awards__title', 10],
    ['.work__intro, .xp__intro, .caps__hint', 5],
    ['.work-card__media', 8],
    ['.device', 16],
    ['.awards__word', 22],
    ['.cap__bg', 14],
    ['.cta-footer__title', 12],
    ['.cta-footer__kicker', 6],
    ['.cta-footer__clouds', 18],
    ['.ab-expertise__title', 10],
    ['.ab-expertise__intro', 5],
    ['.ct-view__title', 10],
    ['.ct-links__title', 8],
    ['.ct-intro__lead', 5],
    ['.ct-card', 6],
    ['.cs-hero__title', 10],
  ];
  const items = [];
  for (const [sel, depth] of LAYERS) {
    document.querySelectorAll(sel).forEach((el) => items.push({ el, depth, on: false, x: 0, y: 0 }));
  }
  if (!items.length) return;

  // only animate what is on screen
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const it = items.find((i) => i.el === e.target);
      if (it) it.on = e.isIntersecting;
    }
  }, { rootMargin: '10% 0px' });
  items.forEach((i) => io.observe(i.el));

  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const aim = { x: 0, y: 0 };
  const look = { x: 0, y: 0 };
  if (fine) {
    addEventListener('pointermove', (e) => {
      aim.x = e.clientX / innerWidth - 0.5;
      aim.y = e.clientY / innerHeight - 0.5;
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { aim.x = aim.y = 0; });
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const k = 1 - Math.exp(-dt * 4);
    look.x += (aim.x - look.x) * k;
    look.y += (aim.y - look.y) * k;
    const vh = innerHeight;
    for (const it of items) {
      if (!it.on) continue;
      const r = it.el.getBoundingClientRect();
      // how far the element's middle is from the screen's middle (-1…1, roughly)
      const fromMid = (r.top + r.height / 2 - vh / 2) / vh;
      const x = -look.x * it.depth * 2;
      const y = -look.y * it.depth * 1.4 + fromMid * it.depth * -2.2;
      if (Math.abs(x - it.x) < 0.05 && Math.abs(y - it.y) < 0.05) continue;
      it.x = x;
      it.y = y;
      it.el.style.translate = `${x.toFixed(2)}px ${y.toFixed(2)}px`;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
