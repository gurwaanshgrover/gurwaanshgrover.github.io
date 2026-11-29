/* About (manifesto) + experience: device that settles flat as it enters,
 * crossfading work screens, count-up stats and reveals. */
(() => {
  const manifesto = document.querySelector('.manifesto');
  if (!manifesto) return;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp01 = (v) => Math.min(1, Math.max(0, v));

  // ---------- Title words ----------
  const title = manifesto.querySelector('.manifesto__title');
  const text = title.textContent.trim();
  title.setAttribute('aria-label', text);
  title.textContent = '';
  text.split(' ').forEach((w, i) => {
    const outer = document.createElement('span');
    outer.className = 'w';
    outer.setAttribute('aria-hidden', 'true');
    const inner = document.createElement('span');
    inner.style.setProperty('--i', i);
    inner.textContent = w;
    outer.appendChild(inner);
    title.append(outer, ' ');
  });

  // ---------- Reveals ----------
  const copy = manifesto.querySelector('.manifesto__copy');
  const items = [...document.querySelectorAll('.xp-item')];
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('is-in');
      if (e.target === copy) countUp();
      io.unobserve(e.target);
    }
  }, { rootMargin: '0px 0px -15% 0px' });
  [manifesto, copy, ...items].forEach((el) => io.observe(el));
  items.forEach((el, i) => { el.style.transitionDelay = `${i * 0.08}s`; });

  // ---------- Stats count up once ----------
  function countUp() {
    for (const dd of manifesto.querySelectorAll('[data-count]')) {
      const end = parseFloat(dd.dataset.count);
      const decimals = (dd.dataset.count.split('.')[1] || '').length;
      const suffix = dd.dataset.suffix || '';
      if (reduceMotion) continue;
      const start = performance.now();
      const tick = (now) => {
        const t = clamp01((now - start) / 1400);
        const e = 1 - Math.pow(1 - t, 3);
        dd.textContent = (end * e).toFixed(decimals) + suffix;
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }

  // ---------- Work screens crossfade inside the device ----------
  const screens = [...manifesto.querySelectorAll('.device__screen img')];
  let on = 0;
  if (!reduceMotion && screens.length > 1) {
    setInterval(() => {
      screens[on].classList.remove('is-on');
      on = (on + 1) % screens.length;
      screens[on].classList.add('is-on');
    }, 3600);
  }

  // ---------- Device tilt ----------
  const device = manifesto.querySelector('.device__frame');
  function onScroll() {
    const vh = window.innerHeight;
    const d = device.getBoundingClientRect();
    device.style.setProperty('--dev', clamp01((vh - d.top) / (vh * 0.75)).toFixed(4));
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  // ---------- Awards: the outlined word lights up around the pointer ----------
  const awards = document.querySelector('.awards');
  if (awards && matchMedia('(hover: hover)').matches) {
    awards.addEventListener('pointermove', (e) => {
      const word = awards.querySelector('.awards__lit').getBoundingClientRect();
      awards.style.setProperty('--cx', `${e.clientX - word.left}px`);
      awards.style.setProperty('--cy', `${e.clientY - word.top}px`);
      awards.style.setProperty('--r', '340px');
    });
    awards.addEventListener('pointerleave', () => awards.style.setProperty('--r', '0px'));
  }
})();
