/* Featured work: a carousel of project cards rendered from js/projects.js.
 * On wide screens the section pins and the page's own scroll slides the row sideways;
 * on phones it is a swipeable row. The card under the pointer zooms up while the others step back.
 * A project's `cover` (or else `images.hero`) is its card image; without one a placeholder cover is shown.
 * `card: { fit: 'contain', bg }` shows a wide cover whole on a matching background.
 */
(() => {
  const section = document.querySelector('.work');
  if (!section) return;
  const grid = section.querySelector('.work__grid');
  const head = section.querySelector('.work__head');
  const title = section.querySelector('.work__title');
  const pad = (n) => String(n).padStart(2, '0');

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

  (window.PROJECTS || []).forEach((p, i) => {
    const li = document.createElement('li');
    li.className = 'work-card';
    li.style.setProperty('--d', `${Math.min(i, 3) * 0.1}s`);

    const a = document.createElement('a');
    a.className = 'work-card__link';
    a.href = `project.html?id=${encodeURIComponent(p.id)}`;

    const media = document.createElement('div');
    media.className = 'work-card__media';
    const placeholder = () => {
      const ph = document.createElement('div');
      ph.className = 'work-card__placeholder';
      ph.style.setProperty('--hue', p.hue ?? 210);
      ph.innerHTML = `<span aria-hidden="true">${pad(i + 1)}</span>`;
      media.querySelector('img')?.remove();
      media.prepend(ph);
    };
    const src = p.cover || p.images?.hero;
    if (src) {
      const img = document.createElement('img');
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.onerror = placeholder;
      img.src = src;
      // covers with a different shape show whole, on their own colour (p.card)
      if (!p.cover && p.card?.fit) img.style.objectFit = p.card.fit;
      if (!p.cover && p.card?.bg) media.style.background = p.card.bg;
      media.appendChild(img);
    } else {
      placeholder();
    }
    if (p.award) {
      const badge = document.createElement('span');
      badge.className = 'work-card__badge';
      badge.textContent = p.award;
      media.appendChild(badge);
    }
    const view = document.createElement('span');
    view.className = 'work-card__view';
    view.setAttribute('aria-hidden', 'true');
    view.textContent = p.overview || p.sections ? 'View case study' : 'Coming soon';
    media.appendChild(view);

    const h = document.createElement('h3');
    h.className = 'work-card__title';
    h.textContent = p.title;

    a.append(media, h);
    li.appendChild(a);
    grid.appendChild(li);
  });

  // ---------- Carousel: scroll-driven on wide screens, swipeable on phones ----------
  const track = grid;
  const cards = [...grid.querySelectorAll('.work-card')];
  const count = section.querySelector('.work__count');
  const bar = section.querySelector('.work__bar i');
  const prev = section.querySelector('[data-dir="-1"]');
  const next = section.querySelector('[data-dir="1"]');
  const pinned = matchMedia('(min-width: 761px)');
  const step = () => (cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : track.clientWidth);
  const maxX = () => Math.max(0, track.scrollWidth - track.clientWidth);

  // the section is as tall as the sideways distance, so one screen of scroll = one screen of cards
  function layout() {
    section.style.height = pinned.matches ? `${innerHeight + maxX()}px` : '';
    move();
  }

  function move() {
    if (pinned.matches) {
      const run = section.offsetHeight - innerHeight;
      const t = run > 0 ? Math.min(1, Math.max(0, -section.getBoundingClientRect().top / run)) : 0;
      track.scrollLeft = t * maxX();
    }
    sync();
  }

  function sync() {
    const max = maxX();
    const x = track.scrollLeft;
    const i = x > max - 4 ? cards.length - 1 : Math.min(cards.length - 1, Math.round(x / step()));
    count.textContent = `${pad(i + 1)} / ${pad(cards.length)}`;
    bar.style.transform = `scaleX(${max > 0 ? (x / max) * 0.85 + 0.15 : 1})`;
    prev.disabled = x < 4;
    next.disabled = x > max - 4;
  }

  // the arrows move one card: by scrolling the page when pinned, the row when not
  [prev, next].forEach((b) => b.addEventListener('click', () => {
    const d = step() * Number(b.dataset.dir);
    if (pinned.matches) scrollBy({ top: d, behavior: 'smooth' });
    else track.scrollBy({ left: d, behavior: 'smooth' });
  }));

  addEventListener('scroll', move, { passive: true });
  track.addEventListener('scroll', () => { if (!pinned.matches) sync(); }, { passive: true });
  addEventListener('resize', layout);
  pinned.addEventListener('change', layout);
  // covers change the row's width as they load
  track.querySelectorAll('img').forEach((img) => img.addEventListener('load', layout, { once: true }));
  layout();

  // Reveal as things scroll into view
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -12% 0px' });
  io.observe(head);
  grid.querySelectorAll('.work-card').forEach((c) => io.observe(c));
})();
