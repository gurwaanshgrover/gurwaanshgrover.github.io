/* Hero: the greeting set large, with the portrait in an electric blue circle
 * and a project tile sitting in its words.
 * - When the loader ends (gg:loaded) the lines rise and the portrait and tile pop in
 *   (css/hero.css does the motion).
 * - The star vortex behind sits dim around the greeting and fades as the page scrolls on.
 */
(() => {
  const hero = document.querySelector('.hero');
  if (!hero) return;

  const title = hero.querySelector('.hero__title');
  const clamp01 = (v) => Math.min(1, Math.max(0, v));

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
