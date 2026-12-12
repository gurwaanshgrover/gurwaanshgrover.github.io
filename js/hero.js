/* Hero: the greeting set large, with the portrait in an electric blue circle,
 * blue shapes and a project tile sitting in its words.
 * - When the loader ends (gg:loaded) the lines rise and the shapes pop in
 *   (css/hero.css does the motion).
 * - The blue shapes drift a little with the pointer.
 * - The star vortex behind sits dim around the greeting and fades as the page scrolls on.
 */
(() => {
  const hero = document.querySelector('.hero');
  if (!hero) return;

  const stage = hero.querySelector('.hero__stage');
  const title = hero.querySelector('.hero__title');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp01 = (v) => Math.min(1, Math.max(0, v));

  // ---------- Pointer: the shapes drift with it ----------
  if (!reduceMotion) {
    stage.addEventListener('pointermove', (e) => {
      const r = stage.getBoundingClientRect();
      stage.style.setProperty('--mx', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
      stage.style.setProperty('--my', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
    }, { passive: true });
    stage.addEventListener('pointerleave', () => {
      stage.style.setProperty('--mx', 0);
      stage.style.setProperty('--my', 0);
    });
  }

  // ---------- Space behind, and the scroll ----------
  let loaded = false;
  function onScroll() {
    if (!loaded) return;
    const r = hero.getBoundingClientRect();
    const t = title.getBoundingClientRect();
    Space.set({
      cx: t.left + t.width / 2,
      cy: t.top + t.height / 2,
      hole: Math.max(t.width, t.height) * 0.32,
      bright: 0.3 * (1 - clamp01(-r.top / r.height)),
    });
  }

  document.addEventListener('gg:loaded', () => {
    loaded = true;
    document.body.classList.add('is-loaded');
    Space.set({ speed: 0.3, zoom: 1.45 });
    onScroll();
  });

  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
})();
