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

  // ---------- Live tenure ----------
  // Durations come from each role's dates (data-from / data-to, "YYYY-MM" or "YYYY"),
  // counted the way LinkedIn does: both the first and last month included. A role
  // without an end runs to today, so it grows by itself as the months pass.
  const monthOf = (v, end) => {
    if (!v) { const d = new Date(); return d.getFullYear() * 12 + d.getMonth(); }
    const [y, m] = v.split('-').map(Number);
    return y * 12 + (m ? m - 1 : end ? 11 : 0);
  };
  // year-only ranges ("2020" to "2024", like a degree) count whole years
  const spanOf = (from, to) => (to && !from.includes('-') && !to.includes('-'))
    ? (Number(to) - Number(from)) * 12
    : monthOf(to, true) - monthOf(from) + 1;
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const label = (months) => {
    const y = Math.floor(months / 12);
    const m = months % 12;
    return [y && plural(y, 'yr', 'yrs'), m && plural(m, 'mo', 'mos')].filter(Boolean).join(' ');
  };
  const WORDS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
  const halfYears = (months) => Math.round(months / 6) / 2;     // to the nearest half year
  const inWords = (years) => {
    const whole = Math.floor(years);
    const half = years - whole >= 0.5;
    if (!whole) return 'Half a year';
    return `${WORDS[whole] || whole}${half ? ' and a half' : ''} year${whole === 1 && !half ? '' : 's'}`;
  };

  const spans = [...document.querySelectorAll('.xp-item__dates[data-from]')].map((el) => {
    const out = document.createElement('b');
    out.className = 'xp-item__span';
    el.append(' · ', out);
    return { el, out, months: 0 };
  });
  function updateTenure() {
    for (const s of spans) {
      s.months = spanOf(s.el.dataset.from, s.el.dataset.to);
      if (!s.counted) s.out.textContent = label(s.months);
    }
    for (const dd of document.querySelectorAll('[data-tenure]')) {
      const years = halfYears(spanOf(dd.dataset.tenure));
      dd.dataset.count = String(years % 1 ? years.toFixed(1) : years);
      if (!dd.dataset.counted) dd.textContent = dd.dataset.count;
    }
    for (const el of document.querySelectorAll('[data-tenure-words]')) {
      el.textContent = inWords(halfYears(spanOf(el.dataset.tenureWords)));
    }
  }
  updateTenure();
  // a page left open across a month boundary stays right
  setInterval(updateTenure, 6 * 60 * 60 * 1000);

  // a role's duration counts up, month by month, when it comes into view
  function countTenure(item) {
    const s = spans.find((x) => item.contains(x.el));
    if (!s || reduceMotion) return;
    s.counted = true;
    const start = performance.now();
    const tick = (now) => {
      const t = clamp01((now - start) / 1300);
      const e = 1 - Math.pow(1 - t, 3);
      s.out.textContent = label(Math.max(1, Math.round(s.months * e)));
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // ---------- Reveals ----------
  const copy = manifesto.querySelector('.manifesto__copy');
  const items = [...document.querySelectorAll('.xp-item')];
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('is-in');
      if (e.target === copy) countUp();
      if (e.target.classList.contains('xp-item')) countTenure(e.target);
      io.unobserve(e.target);
    }
  }, { rootMargin: '0px 0px -15% 0px' });
  [manifesto, copy, ...items].filter(Boolean).forEach((el) => io.observe(el));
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
})();

/* Awards: the outlined word lights up around the pointer (stands on its own, as the
 * manifesto above it is no longer on the homepage) */
(() => {
  // ---------- Awards: the outlined word lights up around the pointer ----------
  const awards = document.querySelector('.awards');
  // it lights only while the pointer is over the word (or just beside it), and
  // fades away when the pointer moves off
  if (awards && matchMedia('(hover: hover)').matches) {
    const lit = awards.querySelector('.awards__lit');
    awards.style.setProperty('--r', '340px');
    awards.addEventListener('pointermove', (e) => {
      const word = lit.getBoundingClientRect();
      const near = e.clientX > word.left - 40 && e.clientX < word.right + 40
        && e.clientY > word.top - 30 && e.clientY < word.bottom + 30;
      awards.classList.toggle('is-lit', near);
      if (!near) return;
      awards.style.setProperty('--cx', `${e.clientX - word.left}px`);
      awards.style.setProperty('--cy', `${e.clientY - word.top}px`);
    });
    awards.addEventListener('pointerleave', () => awards.classList.remove('is-lit'));
  }
})();
