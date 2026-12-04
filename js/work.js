/* Featured work: project cards on the inside of a ring, seen from inside it.
 * Three are in view at once: one large in the middle, the next and the last
 * curving in at either side. Only the middle one is lit.
 * - The cards drift slowly from left to right, resting a moment as each one
 *   reaches the middle. Scrolling and dragging move them along too; pointing
 *   at a card pauses the drift.
 * - The middle card is described below the tiles, never over them; a rail of
 *   dots there jumps to any project.
 * - Clicking a side card brings it to the middle. Clicking the middle card gives
 *   it a small pulse, then its cover opens through a circular mask that zooms
 *   to fill the screen, and the case study loads.
 * Projects come from js/projects.js; a project's `cover` (or `images.hero`) is its card.
 */
(() => {
  const section = document.querySelector('.work');
  if (!section) return;
  const head = section.querySelector('.work__head');
  const title = section.querySelector('.work__title');
  const orbit = section.querySelector('.orbit');
  const stage = orbit.querySelector('.orbit__stage');
  const view = orbit.querySelector('.orbit__view');
  const ring = orbit.querySelector('.orbit__ring');
  const info = orbit.querySelector('.orbit__info');
  const openLink = orbit.querySelector('.orbit__open');
  const rail = orbit.querySelector('.orbit__rail');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const projects = window.PROJECTS || [];
  const N = projects.length;
  const DRIFT = 1 / (N * 4.5);     // loops per second: a new card every 4.5s
  const urlOf = (p) => `project.html?id=${encodeURIComponent(p.id)}`;
  const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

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

  // ---------- Cards ----------
  const cards = projects.map((p, i) => {
    const li = document.createElement('li');
    li.className = 'orbit__card';
    const a = document.createElement('a');
    a.className = 'orbit__body';
    a.href = urlOf(p);
    a.tabIndex = -1;                          // the info panel's link is the keyboard route
    a.setAttribute('aria-hidden', 'true');
    a.draggable = false;
    const src = p.cover || p.images?.hero;
    const bg = !p.cover && p.card?.bg ? p.card.bg : '#0d0d10';
    const face = document.createElement('span');
    face.className = 'orbit__face';
    // the cover is scaled to fit its laptop inside the circle; the rest of the
    // circle takes the cover's own background colour (read from its corner)
    face.style.background = src ? `center / 104% auto no-repeat url("${src}"), ${bg}` : bg;
    if (src) {
      const probe = new Image();
      probe.onload = () => {
        try {
          const cv = document.createElement('canvas');
          cv.width = cv.height = 1;
          const cx = cv.getContext('2d');
          cx.drawImage(probe, 0, 0, probe.naturalWidth || 1600, probe.naturalHeight || 1000, -2, -2, 160, 100);
          const [r, g, b] = cx.getImageData(0, 0, 1, 1).data;
          face.style.backgroundColor = `rgb(${r}, ${g}, ${b})`;
        } catch (e) { /* the default dark stays */ }
      };
      probe.src = src;
    }
    a.appendChild(face);
    li.appendChild(a);
    ring.appendChild(li);
    return { li, a, p, i, shown: true };
  });

  // the rail: one dot per project, the described one lit
  const dots = projects.map((p, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'orbit__dot';
    b.setAttribute('aria-label', `${String(i + 1).padStart(2, '0')}: ${p.title}`);
    b.addEventListener('click', () => bring(i));
    li.appendChild(b);
    rail.appendChild(li);
    return b;
  });

  // ---------- Geometry ----------
  // R: the ring's radius; the camera (perspective P) sits behind its centre by BACK·R,
  // so the middle card is far enough to be whole and its neighbours curve in beside it
  const BACK = 0.6;
  const ASPECT = 1;        // round tiles
  let R = 1000;
  let P = 600;
  let W = 0;
  let H = 0;
  function layout() {
    W = view.clientWidth;
    H = stage.clientHeight;
    const mobile = W < 720;
    R = W * 0.9;
    P = W * (mobile ? 1.25 : 0.65);
    // the tiles all but fill the ring, leaving a thin gap; as tall as the band
    // allows (the side tiles, about 1.23R away, are the tallest)
    const cw = Math.min(R * 0.8, (view.clientHeight * 0.82 * ASPECT * 1.23 * R) / P);
    view.style.perspective = `${P}px`;
    ring.style.setProperty('--cw', `${cw}px`);
    ring.style.setProperty('--ch', `${cw / ASPECT}px`);
    ring.style.transform = `translateZ(${P - R * BACK}px)`;
    place();
  }

  // ---------- Travel ----------
  let offset = 0;        // eased position along the loop (in loops)
  let drift = 0;         // what the slow drift has added
  let user = 0;          // what a drag or the buttons have added
  let vel = 0;
  let dragging = null;
  let hovered = null;
  // the whole scroll through the section moves the cards one full loop
  const scrolled = () => {
    const r = orbit.getBoundingClientRect();
    const range = orbit.offsetHeight - H;
    return range > 0 ? Math.min(1, Math.max(0, -r.top / range)) : 0;
  };

  function place() {
    let middle = null;
    let best = Infinity;
    for (const c of cards) {
      const u = (((offset + c.i / N) % 1) + 1) % 1;
      const phi = (u - 0.5) * 360;
      const away = Math.abs(phi);
      // cards round the back of the ring (behind the camera) are hidden
      const o = 1 - smooth(68, 92, away);
      const show = o > 0.01;
      if (show !== c.shown) { c.shown = show; c.li.style.visibility = show ? '' : 'hidden'; }
      if (away < best) { best = away; middle = c; }
      if (!show) continue;
      c.li.style.opacity = o.toFixed(3);
      c.li.style.transform = `rotateY(${-phi}deg) translateZ(${-R}px)`;
      // only the middle card is lit and sharp; the others dim and soften
      const side = smooth(4, 30, away);
      c.li.style.setProperty('--lit', (1 - 0.5 * side).toFixed(3));
      c.li.style.setProperty('--blur', `${(side * 3.5).toFixed(2)}px`);
    }
    showInfo(middle);
  }

  let shown = null;
  function showInfo(c) {
    if (!c || c === shown) return;
    shown = c;
    const p = c.p;
    info.classList.remove('is-in');
    void info.offsetWidth;
    info.querySelector('.orbit__tags').textContent = [p.award, ...(p.category || '').split('·'), p.year]
      .map((t) => t && t.trim()).filter(Boolean).join(' • ');
    info.querySelector('.orbit__title').textContent = p.title;
    info.querySelector('.orbit__line').textContent = p.tagline || '';
    openLink.href = urlOf(p);
    openLink.setAttribute('aria-label', `View case study: ${p.title}`);
    info.style.setProperty('--c', p.accent || '#8fb0ff');
    info.classList.add('is-in');
    cards.forEach((k) => k.li.classList.toggle('is-focus', k === c));
    dots.forEach((d, k) => d.setAttribute('aria-current', String(k === c.i)));
  }

  // the drift glides each card to the middle, then holds it there for a beat
  const dwell = (d) => {
    const f = d * N;
    const k = Math.floor(f);
    return (k + smooth(0.4, 1, f - k)) / N;
  };

  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!dragging) {
      user += vel * dt;
      vel *= Math.exp(-dt * 3);
      // the slow drift, paused while you point at a card
      if (!reduceMotion && !hovered) drift += DRIFT * dt;
    }
    const goal = dwell(drift) + user + scrolled();
    offset += (goal - offset) * (reduceMotion ? 1 : 1 - Math.exp(-dt * 5));
    place();
    requestAnimationFrame(frame);
  }

  // Drag to move them along (pan-y stays with the page, so phones still scroll);
  // a drag across the whole stage moves them about half a loop
  const perPx = () => 0.5 / W;
  view.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    dragging = { x: e.clientX, user, moved: 0, t: performance.now(), lastX: e.clientX };
    vel = 0;
  });
  addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - dragging.x;
    dragging.moved = Math.max(dragging.moved, Math.abs(dx));
    if (dragging.moved > 6) view.classList.add('is-dragging');
    const now = performance.now();
    const step = (e.clientX - dragging.lastX) * perPx();
    vel = (step / Math.max(0.008, (now - dragging.t) / 1000)) * 0.5 + vel * 0.5;
    dragging.t = now;
    dragging.lastX = e.clientX;
    user = dragging.user + dx * perPx();
  });
  const endDrag = () => {
    if (!dragging) return;
    view.classList.remove('is-dragging');
    setTimeout(() => { dragging = null; }, 0);
  };
  addEventListener('pointerup', endDrag);
  addEventListener('pointercancel', endDrag);

  const go = (n) => { user += n / N; vel = 0; };
  // move the shortest way round until project i sits in the middle
  function bring(i) {
    const d = 0.5 - i / N - offset;
    user += d - Math.round(d);
    vel = 0;
  }
  orbit.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => go(Number(b.dataset.step))));
  stage.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { go(1); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { go(-1); e.preventDefault(); }
  });

  // ---------- Opening a project: pulse, then a zooming mask ----------
  function open(c, x, y) {
    const p = c.p;
    const url = urlOf(p);
    if (reduceMotion) { location.href = url; return; }
    hovered = c;
    c.li.classList.add('is-picked');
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

  for (const c of cards) {
    c.a.addEventListener('pointerenter', () => { hovered = c; c.li.classList.add('is-hover'); });
    c.a.addEventListener('pointerleave', () => { if (hovered === c) hovered = null; c.li.classList.remove('is-hover'); });
    c.a.addEventListener('click', (e) => {
      e.preventDefault();
      if (dragging?.moved > 6) return;
      // a side card comes to the middle first; the middle one opens
      if (c !== shown) { bring(c.i); return; }
      open(c, e.clientX, e.clientY);
    });
  }
  openLink.addEventListener('click', (e) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const r = view.getBoundingClientRect();
    open(shown, r.left + r.width / 2, r.top + r.height / 2);
  });
  // back from a case study: never leave the mask up
  addEventListener('pageshow', () => {
    document.querySelectorAll('.orbit-zoom, .orbit__ripple').forEach((el) => el.remove());
    cards.forEach((c) => c.li.classList.remove('is-picked', 'is-hover'));
    hovered = null;
  });

  // Reveal as things scroll into view
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -12% 0px' });
  io.observe(head);
  io.observe(stage);

  addEventListener('resize', layout);
  layout();
  offset = scrolled();
  place();
  requestAnimationFrame(frame);
})();
