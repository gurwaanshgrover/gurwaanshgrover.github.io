/* Featured work: the projects as round tiles set in a ring.
 * - Scrolling through the section turns the ring; the arrow buttons (and the
 *   ← → keys) turn it one tile at a time. Nothing moves on its own.
 * - The tile at the top is the current one: it sits a little larger and is
 *   named in the middle of the ring (below it on phones). Pointing at another
 *   tile grows it and names it instead.
 * - Clicking or tapping a tile gives it a small pulse, then its cover opens
 *   through a circular mask that zooms to fill the screen, and the case study loads.
 * Projects come from js/projects.js; a project's `cover` (or `images.hero`) is its tile.
 */
(() => {
  const section = document.querySelector('.work');
  if (!section) return;
  const head = section.querySelector('.work__head');
  const title = section.querySelector('.work__title');
  const orbit = section.querySelector('.orbit');
  const stage = orbit.querySelector('.orbit__stage');
  const wheel = orbit.querySelector('.orbit__wheel');
  const ring = orbit.querySelector('.orbit__ring');
  const info = orbit.querySelector('.orbit__info');
  const openLink = orbit.querySelector('.orbit__open');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const projects = window.PROJECTS || [];
  const N = projects.length;
  const STEP = 360 / N;
  const urlOf = (p) => `project.html?id=${encodeURIComponent(p.id)}`;

  // Title words for the masked slide-up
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

  // ---------- Tiles ----------
  const tiles = projects.map((p, i) => {
    const li = document.createElement('li');
    li.className = 'orbit__tile';
    const a = document.createElement('a');
    a.className = 'orbit__body';
    a.href = urlOf(p);
    a.setAttribute('aria-label', `${p.title}: view case study`);
    a.draggable = false;
    const src = p.cover || p.images?.hero;
    const bg = !p.cover && p.card?.bg ? p.card.bg : '#0d0d10';
    // the cover is scaled so its laptop sits inside the circle; the rest of the
    // circle takes the cover's own background colour (read from its corner)
    a.style.background = src ? `center / 104% auto no-repeat url("${src}"), ${bg}` : bg;
    if (src) {
      const probe = new Image();
      probe.onload = () => {
        try {
          const cv = document.createElement('canvas');
          cv.width = cv.height = 1;
          const cx = cv.getContext('2d');
          cx.drawImage(probe, 0, 0, probe.naturalWidth || 1600, probe.naturalHeight || 1000, -2, -2, 160, 100);
          const [r, g, b] = cx.getImageData(0, 0, 1, 1).data;
          a.style.backgroundColor = `rgb(${r}, ${g}, ${b})`;
        } catch (e) { /* the default dark stays */ }
      };
      probe.src = src;
    }
    li.appendChild(a);
    ring.appendChild(li);
    return { li, a, p, i };
  });

  // ---------- Turning ----------
  let R = 200;           // ring radius, px
  let user = 0;          // tiles added by the buttons / keys
  let turn = 0;          // eased angle shown, degrees
  let hovered = null;
  // the whole scroll through the section brings each project to the top in turn
  const scrolled = () => {
    const r = orbit.getBoundingClientRect();
    const range = orbit.offsetHeight - stage.clientHeight;
    const t = range > 0 ? Math.min(1, Math.max(0, -r.top / range)) : 0;
    return t * (N - 1);
  };

  function layout() {
    const size = wheel.clientWidth;
    const tile = size * 0.25;
    wheel.style.setProperty('--tile', `${tile}px`);
    R = size / 2 - tile / 2;
    place();
  }

  function place() {
    let top = null;
    let best = Infinity;
    for (const t of tiles) {
      // angle from the top of the ring, clockwise
      const deg = t.i * STEP - turn;
      const rad = (deg - 90) * Math.PI / 180;
      t.li.style.transform = `translate(${(Math.cos(rad) * R).toFixed(1)}px, ${(Math.sin(rad) * R).toFixed(1)}px)`;
      const d = Math.abs(((deg % 360) + 540) % 360 - 180);
      if (d < best) { best = d; top = t; }
    }
    tiles.forEach((t) => t.li.classList.toggle('is-top', t === top));
    describe(hovered || top);
  }

  let shown = null;
  function describe(t) {
    if (!t || t === shown) return;
    shown = t;
    const p = t.p;
    info.classList.remove('is-in');
    void info.offsetWidth;
    info.querySelector('.orbit__tags').textContent = [p.award, (p.category || '').split('·')[0], p.year]
      .map((x) => x && x.trim()).filter(Boolean).join(' • ');
    info.querySelector('.orbit__title').textContent = p.title;
    openLink.href = urlOf(p);
    openLink.setAttribute('aria-label', `View case study: ${p.title}`);
    info.style.setProperty('--c', p.accent || '#8fb0ff');
    info.classList.add('is-in');
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const goal = (scrolled() + user) * STEP;
    const k = reduceMotion ? 1 : 1 - Math.exp(-dt * 8);
    const next = turn + (goal - turn) * k;
    if (Math.abs(next - turn) > 0.01) { turn = next; place(); }
    requestAnimationFrame(frame);
  }

  const go = (n) => { user += n; };
  orbit.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => go(Number(b.dataset.step))));
  stage.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { go(1); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { go(-1); e.preventDefault(); }
  });

  // ---------- Opening a project: pulse, then a zooming mask ----------
  function open(t, x, y) {
    const p = t.p;
    const url = urlOf(p);
    if (reduceMotion) { location.href = url; return; }
    t.li.classList.add('is-picked');
    const ripple = document.createElement('i');
    ripple.className = 'orbit__ripple';
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;
    document.body.append(ripple);

    const mask = document.createElement('div');
    mask.className = 'orbit-zoom';
    mask.setAttribute('aria-hidden', 'true');
    mask.style.setProperty('--x', `${x}px`);
    mask.style.setProperty('--y', `${y}px`);
    mask.style.setProperty('--c', p.accent || '#0d0d10');
    const src = p.cover || p.images?.hero;
    mask.innerHTML = `${src ? `<img src="${src}" alt="">` : ''}<span class="orbit-zoom__title">${p.title.replace(/</g, '&lt;')}</span>`;
    setTimeout(() => {
      document.body.append(mask);
      requestAnimationFrame(() => requestAnimationFrame(() => mask.classList.add('is-open')));
    }, 260);
    setTimeout(() => { location.href = url; }, 1300);
  }

  const clickable = (e) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey;
  for (const t of tiles) {
    t.a.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hovered = t; place(); } });
    t.a.addEventListener('pointerleave', () => { if (hovered === t) { hovered = null; place(); } });
    t.a.addEventListener('click', (e) => {
      if (!clickable(e)) return;
      e.preventDefault();
      const r = t.a.getBoundingClientRect();
      open(t, e.clientX || r.left + r.width / 2, e.clientY || r.top + r.height / 2);
    });
  }
  openLink.addEventListener('click', (e) => {
    if (!clickable(e)) return;
    e.preventDefault();
    const r = shown.a.getBoundingClientRect();
    open(shown, r.left + r.width / 2, r.top + r.height / 2);
  });
  // back from a case study: never leave the mask up
  addEventListener('pageshow', () => {
    document.querySelectorAll('.orbit-zoom, .orbit__ripple').forEach((el) => el.remove());
    tiles.forEach((t) => t.li.classList.remove('is-picked'));
    hovered = null;
  });

  // Reveal as things scroll into view
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -12% 0px' });
  io.observe(head);
  io.observe(stage);

  addEventListener('resize', layout);
  turn = (scrolled() + user) * STEP;
  layout();
  requestAnimationFrame(frame);
})();
