/* Mission HUD: the storyline that runs through every page.
 * 1. A slim readout on the left edge names the chapter you are in
 *    (from [data-chapter] on each section), counts mission time since
 *    the page opened and fills a progress line as you scroll.
 * 2. Moving between pages is a short jump to lightspeed: stars stretch
 *    into streaks, then the next page fades in from black.
 */
(() => {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- 1 · Chapter readout ----------
  const hud = document.createElement('aside');
  hud.className = 'hud';
  hud.setAttribute('aria-hidden', 'true');
  hud.innerHTML = '<span class="hud__dot"></span><span class="hud__chapter"></span><span class="hud__line"><i></i></span><span class="hud__clock">T+ 00:00</span>';
  document.body.append(hud);
  const chapterEl = hud.querySelector('.hud__chapter');
  const fill = hud.querySelector('.hud__line i');
  const clock = hud.querySelector('.hud__clock');

  const start = performance.now();
  const pad = (n) => String(n).padStart(2, '0');
  setInterval(() => {
    const s = Math.floor((performance.now() - start) / 1000);
    clock.textContent = `T+ ${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
  }, 1000);

  let current = '';
  function update() {
    const max = document.documentElement.scrollHeight - innerHeight;
    fill.style.transform = `scaleY(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
    // the chapter whose section crosses the middle of the screen
    let label = '';
    for (const s of document.querySelectorAll('[data-chapter]')) {
      const r = s.getBoundingClientRect();
      if (r.top <= innerHeight * 0.5 && r.bottom > innerHeight * 0.5) { label = s.dataset.chapter; break; }
    }
    if (!label) label = document.querySelector('[data-chapter]')?.dataset.chapter || '';
    if (label !== current) {
      current = label;
      hud.classList.remove('is-switching');
      void hud.offsetWidth;
      hud.classList.add('is-switching');
      chapterEl.textContent = label;
    }
  }
  let queued = false;
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; update(); }); } }, { passive: true });
  addEventListener('resize', update);
  update();
  // case studies are rendered after load
  setTimeout(update, 600);

  // ---------- 2 · Lightspeed between pages ----------
  const warp = document.createElement('div');
  warp.className = 'warp';
  warp.setAttribute('aria-hidden', 'true');
  document.body.append(warp);

  // arriving from another page of the site: come out of the jump
  try {
    if (document.referrer && new URL(document.referrer).origin === location.origin && !reduceMotion) warp.classList.add('is-arriving');
  } catch {}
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
    document.documentElement.classList.add('is-warping');
    setTimeout(() => { location.href = url.href; }, 520);
  });
})();
