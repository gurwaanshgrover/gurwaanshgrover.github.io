/* Featured work: a two-column grid of project cards rendered from js/projects.js.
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
    li.style.setProperty('--d', `${(i % 2) * 0.12}s`);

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

    const tags = document.createElement('p');
    tags.className = 'work-card__tags';
    tags.textContent = [...(p.category || '').split('·'), p.client?.split('·')[0], p.year]
      .map((t) => t && t.trim()).filter(Boolean).join(' • ');

    const h = document.createElement('h3');
    h.className = 'work-card__title';
    h.textContent = p.title;

    a.append(media, tags, h);
    li.appendChild(a);
    grid.appendChild(li);
  });

  // Reveal as things scroll into view
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -12% 0px' });
  io.observe(head);
  grid.querySelectorAll('.work-card').forEach((c) => io.observe(c));
})();
