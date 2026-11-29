/* Page transitions: moving between pages is a short jump to lightspeed.
 * Stars stretch into streaks on the way out, then the next page comes out
 * of the jump on arrival.
 */
(() => {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const warp = document.createElement('div');
  warp.className = 'warp';
  warp.setAttribute('aria-hidden', 'true');
  document.body.append(warp);

  // arriving from another page of the site: come out of the jump
  try {
    if (document.referrer && new URL(document.referrer).origin === location.origin && !reduceMotion) warp.classList.add('is-arriving');
  } catch {}
  warp.addEventListener('animationend', (e) => { if (e.animationName === 'warp-out') warp.classList.remove('is-arriving'); });
  // coming back with the back button: never leave the overlay up
  addEventListener('pageshow', () => document.documentElement.classList.remove('is-warping'));

  document.addEventListener('click', (e) => {
    if (reduceMotion || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !/\.html$|\/$/.test(url.pathname)) return;
    // same page (or just a hash on it): let the browser scroll
    if (url.pathname === location.pathname && url.search === location.search) return;
    e.preventDefault();
    warp.classList.remove('is-arriving');
    document.documentElement.classList.add('is-warping');
    setTimeout(() => { location.href = url.href; }, 520);
  });
})();
