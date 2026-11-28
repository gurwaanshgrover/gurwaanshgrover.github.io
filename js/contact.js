/* Contact page
 * 1. The porthole: a NASA photo of Earth at night that drifts slowly and
 *    shifts a little with the pointer, like looking out of a moving ship.
 * 2. The "Get in touch" title is fitted to the full width of the page.
 */
(() => {
  if (window.Space) Space.set({ bright: 0.45, speed: 0.25, zoom: 1.5, hole: 260 }, true);
  requestAnimationFrame(() => document.body.classList.add('is-ready'));

  // ---------- Porthole parallax ----------
  const glass = document.querySelector('.ct-port__glass');
  if (glass && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    addEventListener('pointermove', (e) => {
      glass.style.setProperty('--mx', (e.clientX / innerWidth - 0.5).toFixed(3));
      glass.style.setProperty('--my', (e.clientY / innerHeight - 0.5).toFixed(3));
    }, { passive: true });
  }

  // ---------- Full-width title ----------
  const title = document.querySelector('.ct-links__title');
  const span = title?.querySelector('span');
  function fit() {
    if (!span) return;
    span.style.setProperty('--fit', '100px');
    span.style.setProperty('--fit', `${(title.clientWidth / span.scrollWidth) * 100 * 0.995}px`);
  }
  fit();
  addEventListener('resize', fit);
  document.fonts?.ready.then(fit);
})();
