/* Renders a case study from window.PROJECTS for project.html?id=<id>. */
(() => {
  const main = document.getElementById('case-study');
  const list = window.PROJECTS || [];
  const id = new URLSearchParams(location.search).get('id');
  const index = list.findIndex((p) => p.id === id);
  const p = list[index];
  const c = window.CONTACT;
  const pad = (n) => String(n).padStart(2, '0');

  // Small DOM helper: h('p.class', { attr }, ...children)
  function h(tag, attrs, ...children) {
    const [name, ...classes] = tag.split('.');
    const el = document.createElement(name);
    if (classes.length) el.className = classes.join(' ');
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null) continue;
      if (k === 'style') el.style.cssText = v;
      else el.setAttribute(k, v);
    }
    for (const child of children.flat()) {
      if (child == null || child === false) continue;
      el.append(child.nodeType ? child : document.createTextNode(child));
    }
    return el;
  }

  const projectUrl = (q) => `project.html?id=${encodeURIComponent(q.id)}`;
  const external = { target: '_blank', rel: 'noopener' };
  const arrow = () => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('class', 'cta__icon');
    s.setAttribute('viewBox', '0 0 16 16');
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<path d="M5 11 11 5M6 5h5v5"/>';
    return s;
  };

  if (!p) {
    document.title = 'Project not found — Gurwaansh Grover';
    main.append(h('section.cs-missing', null,
      h('p.cs-label', null, 'Lost in space'),
      h('a.cta', { href: 'index.html#projects' }, h('span.cta__label', null, 'Back to the workspace'))));
    return;
  }

  document.title = `${p.title} — Gurwaansh Grover`;
  main.style.setProperty('--accent', p.accent || `hsl(${p.hue}, 70%, 62%)`);
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Title words slide up from a mask (shared by both layouts)
  const titleWords = p.title.split(' ').map((w, i) =>
    h('span.w', null, h('span', { style: `--i:${i}` }, w)));
  const titleEl = h('h1.cs-hero__title', { 'aria-label': p.title });
  titleWords.forEach((w, i) => { w.setAttribute('aria-hidden', 'true'); titleEl.append(w, i < titleWords.length - 1 ? ' ' : ''); });

  // ---------- Long-form case study that scrolls sideways ----------
  // A tall section holds a sticky stage; vertical scroll slides the track of panels left.
  function renderHorizontal() {
    const rich = (text) => text
      .replace(/[&<>]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch]))
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    const para = (cls, text) => { const el = h(cls); el.innerHTML = rich(text); return el; };
    const label = (text) => h('span.hz-label', null, text);
    const next = list[(index + 1) % list.length];

    const panels = [];
    const panel = (cls, name, ...children) => {
      const el = h(`section.hz-panel.${cls}`, { 'aria-label': name }, ...children);
      panels.push(el);
      return el;
    };


    // ---------- Section types for data-driven case studies ----------
    // statement · cards · story · facts · research · problem · persona · split
    // tiers · rules · letters · blocks · image
    function renderSection(s) {
      const name = s.label || s.heading || s.caption?.title || s.alt || s.type;
      const head = () => [s.label && label(s.label), s.heading && h('h2.hz-heading', null, s.heading)];
      switch (s.type) {
        case 'statement':
          return panel('hz-overview.hz-frame', name, ...head(),
            h('div.hz-statement', null, s.text.split('\n\n').map((t) => para('p', t))),
            s.aside && para('p.hz-overview__challenge', s.aside));
        case 'cards':
          return panel(`hz-cards.hz-frame${s.rows ? '.is-rows' : ''}`, name, ...head(),
            h('ul.hz-cards__list', null, s.items.map((c2, i) => h('li', null,
              h('span.hz-num', null, pad(i + 1)), h('h3', null, c2.name),
              // text can be a paragraph or a list of points
              Array.isArray(c2.text)
                ? h('ul.hz-cards__bullets', null, c2.text.map((t) => para('li', t)))
                : para('p', c2.text)))),
            s.points && h('div.hz-cards__points', null,
              s.pointsHeading && h('h3', null, s.pointsHeading),
              h('ul', null, s.points.map((t) => h('li', null, t)))));
        case 'story':
          return panel('hz-story.hz-frame', name, ...head(), para('p.hz-story__text', s.text));
        case 'facts':
          return panel('hz-facts.hz-frame', name,
            s.label && label(s.label),
            s.big && h('p.hz-facts__big', { 'aria-hidden': 'true' }, s.big),
            s.heading && h('h2.hz-heading', null, s.heading),
            h('div.hz-facts__text', null, s.paragraphs.map((t) => para('p', t))));
        case 'research': {
          const ring = (v) => {
            const el = h('span.hz-donut', { style: `--v:${v}` });
            el.innerHTML = `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="50" class="track"/><circle cx="60" cy="60" r="50" class="fill" pathLength="100"/></svg><b>${v}%</b>`;
            return el;
          };
          return panel('hz-research.hz-frame', name, ...head(),
            s.intro && para('p.hz-research__intro', s.intro),
            s.meta && h('ul.hz-research__meta', null, s.meta.map((m) => h('li', null, m))),
            h('ul.hz-research__stats', null, s.stats.map((st) => h('li', null, ring(st.value), h('p', null, st.text)))));
        }
        case 'problem':
          return panel('hz-problem.hz-frame', name, ...head(),
            para('p.hz-problem__text', s.text),
            s.big && para('p.hz-problem__big', s.big));
        case 'persona':
          return panel('hz-persona.hz-frame', name, ...head(),
            h('div.hz-persona__grid', null,
              h('div.hz-persona__card', null,
                h('div.hz-persona__who', null,
                  h('span.hz-persona__avatar', { 'aria-hidden': 'true' }, s.person.avatar || s.person.name[0]),
                  h('div', null, h('strong', null, s.person.name), h('small', null, s.person.role))),
                para('p', s.person.bio)),
              ...s.groups.map((g) => h('div.hz-persona__group', null,
                h('span.hz-persona__tag', null, g.name),
                h('ul', null, g.items.map((t) => h('li', null, t)))))));
        case 'split':
          return panel(`hz-split.hz-frame${s.reverse ? '.is-reverse' : ''}`, name,
            h('div.hz-split__text', null, ...head(),
              s.text && para('p', s.text),
              s.chips && h('ul.hz-chips', null, s.chips.map((c2) => h('li', null,
                c2.icon && h('span', { 'aria-hidden': 'true' }, c2.icon), c2.text)))),
            s.src && h('figure.hz-split__media', { style: s.bg ? `background:${s.bg}` : null },
              h('img', { src: s.src, alt: s.alt || '', loading: 'lazy', decoding: 'async' })));
        case 'tiers':
          return panel('hz-tiers.hz-frame', name, ...head(),
            s.text && para('p.hz-tiers__text', s.text),
            h('ol.hz-tiers__list', null, s.tiers.map((t) => h('li', null,
              h('span.hz-tiers__icon', { 'aria-hidden': 'true' }, t.icon),
              h('strong', null, t.range), h('small', null, t.name)))));
        case 'rules':
          return panel('hz-rules.hz-frame', name,
            s.label && label(s.label),
            s.big && h('p.hz-rules__big', null, s.big),
            h('ol.hz-rules__list', null, s.rules.map((t) => h('li', null, t))));
        case 'letters':
          return panel('hz-letters.hz-frame', name, ...head(),
            s.text && para('p.hz-letters__text', s.text),
            h('ul.hz-letters__list', null, s.letters.map((l) => h('li', null,
              h('span', { 'aria-hidden': 'true' }, l.letter), h('small', null, l.word)))));
        case 'blocks':
          return panel('hz-blocks.hz-frame', name,
            ...s.items.map((b) => h('div.hz-blocks__item', null,
              b.label && label(b.label), b.heading && h('h2.hz-heading', null, b.heading), para('p', b.text))));
        case 'image':
        default: {
          const fig = h('figure.hz-media', { style: s.bg ? `--media-bg:${s.bg}` : null },
            h('img', { src: s.src, alt: s.alt || '', loading: 'lazy', decoding: 'async', style: `object-fit:${s.fit || 'contain'}` }));
          const hasText = s.label || s.heading || s.text;
          return panel(`hz-image.hz-frame${hasText ? '.has-text' : ''}`, name,
            hasText && h('div.hz-image__text', null, ...head(), s.text && para('p', s.text)),
            fig,
            s.caption && h('div.hz-image__caption', null, h('strong', null, s.caption.title), para('p', s.caption.text)));
        }
      }
    }

    // 1 · Intro: title, summary, focus + links, cover
    panel('hz-intro', 'Introduction',
      h('div.hz-intro__text', null,
        titleEl,
        h('div.hz-intro__copy', null, (p.intro || []).map((t) => para('p', t))),
        h('div.hz-intro__lists', null,
          p.focus && h('div', null, label('Focus'), h('ul', null, p.focus.map((f) => h('li', null, f)))),
          (p.client || p.role) && h('div', null, label('Project'), h('dl.hz-details', null,
            [['Client', p.client], ['Role', p.role], ['Year', p.year], ['Team', p.team]]
              .filter(([, v]) => v)
              .map(([k, v]) => h('div', null, h('dt', null, k), h('dd', null, v))))),
          p.links && h('div', null, label('Links'), h('ul', null, p.links.map((l) => h('li', null, h('a', { href: l.href, ...external }, l.label)))))),
        p.prototype && h('a.hz-launch', { href: p.prototype, ...external }, h('i', { 'aria-hidden': 'true' }), 'Open prototype')),
      p.images?.hero && h('figure.hz-media.hz-intro__media', null,
        h('img', { src: p.images.hero, alt: p.images.heroAlt || `${p.title} home screen on a laptop`, decoding: 'async' })));

    if (p.sections) {
      // Data-driven: each entry in p.sections becomes one frame
      p.sections.forEach((s) => renderSection(s));
    } else {
      // 2 · Overview statement + challenge
      panel('hz-overview.hz-frame', 'Project overview',
        label('Project overview'),
        h('div.hz-statement', null, p.overview.split('\n\n').map((t) => para('p', t))),
        p.challenge && para('p.hz-overview__challenge', p.challenge));

      // 3 · Objective + users
      if (p.objective || p.users) {
        panel('hz-objective.hz-frame', 'Objective and users',
          p.objective && h('div', null, label('Objective'), para('p.hz-objective__text', p.objective)),
          p.users && h('div.hz-users', null,
            label('Users'),
            h('ol', null, p.users.map((u, i) => h('li', null,
              h('span.hz-num', null, pad(i + 1)), h('strong', null, u.name), h('p', null, u.text))))));
      }

      // 4 · Design challenges
      if (p.designChallenges) {
        panel('hz-challenges.hz-frame', 'Design challenges',
          label('Design challenges'),
          h('h2.hz-heading', null, 'What made it hard'),
          h('ul.hz-challenges__list', null, p.designChallenges.map((c2) => h('li', null,
            h('strong', null, c2.name), h('p', null, c2.text)))));
      }

      // 5 · Key features around an orbit
      if (p.features) {
        const ring = h('div.orbit-diagram', { 'aria-hidden': 'true' });
        ring.innerHTML = `
          <svg class="orbit-diagram__rings" viewBox="-300 -300 600 600">
            <circle r="292" class="dash"/><circle r="200" class="dash"/><circle r="120" class="dash"/>
            <circle r="232" class="main" pathLength="360"/>
          </svg>
          <svg class="orbit-diagram__core" viewBox="-60 -60 120 120">
            <polygon points="0,-52 45,-26 45,26 0,52 -45,26 -45,-26" />
            <circle r="31" />
            <path d="M0-17C2-4 4-2 17 0 4 2 2 4 0 17-2 4-4 2-17 0-4-2-2-4 0-17Z" />
          </svg>
          ${p.features.map((_, i) => `<span class="orbit-diagram__node n${i + 1}">${pad(i + 1)}</span>`).join('')}`;
        const feat = (f, i) => h('div.hz-feature', null,
          h('span.hz-num', null, pad(i + 1)), h('h3', null, f.name), h('p', null, f.text));
        panel('hz-features.hz-frame', 'Key features',
          label('Key features'),
          h('div.hz-features__grid', null,
            h('div.hz-features__col', null, p.features.slice(0, 1).map((f) => feat(f, 0))),
            ring,
            h('div.hz-features__col', null, p.features.slice(1).map((f, i) => feat(f, i + 1)))));
      }

      // 6 · Product shot
      if (p.images?.assistant) {
        panel('hz-shot.hz-frame', 'Product',
          h('figure.hz-media', null,
            h('img', { src: p.images.assistant, alt: `${p.title} KPI dashboard with the AI assistant open`, loading: 'lazy', decoding: 'async' })));
      }

      // 7 · UX improvements + impact
      panel('hz-results.hz-frame', 'Results',
        p.improvements && h('div', null, label('UX improvements'), para('p.hz-results__text', p.improvements)),
        p.impact && h('div', null, label('Impact'), para('p.hz-results__text', p.impact)));

      // 8 · Reflection + screens
      if (p.reflection) {
        panel('hz-reflection.hz-frame', 'Final reflection',
          label('Final reflection'),
          h('div.hz-reflection__text', null, p.reflection.map((t) => para('p', t))),
          p.images?.screens && h('figure.hz-media.hz-reflection__media', null,
            h('img', { src: p.images.screens, alt: `${p.title} home and analytics screens`, loading: 'lazy', decoding: 'async' })));
      }
    }

    // 9 · Next project
    panel('hz-next', 'Next project',
      label('Next project'),
      h('a.hz-next__link', { href: projectUrl(next) },
        h('span.hz-next__title', null, next.title),
        h('span.hz-next__arrow', { 'aria-hidden': 'true' }, '→')),
      h('a.hz-next__all', { href: 'index.html#projects' }, 'All projects'));

    // The cover is a laptop on a flat colour: paint its frame that colour so the
    // whole image can show (object-fit: contain) without visible bars
    const cover = panels[0].querySelector('.hz-intro__media');
    const coverImg = cover?.querySelector('img');
    if (!p.images?.heroBg) coverImg?.addEventListener('load', () => {
      try {
        const cv = document.createElement('canvas');
        cv.width = cv.height = 1;
        const cx2 = cv.getContext('2d');
        cx2.drawImage(coverImg, 2, 2, 1, 1, 0, 0, 1, 1);
        const [r, g, b] = cx2.getImageData(0, 0, 1, 1).data;
        cover.style.setProperty('--media-bg', `rgb(${r}, ${g}, ${b})`);
      } catch (e) { /* file:// images can't be read; the accent colour stays */ }
    });
    if (cover) cover.style.setProperty('--media-bg', p.images.heroBg || p.accent || '#0d0d10');

    const track = h('div.hz__track', null, panels);
    const counter = h('span.hz-progress__count');
    const bar = h('span.hz-progress__bar', null, h('i'));
    const progress = h('div.hz-progress', { 'aria-hidden': 'true' }, h('span', null, p.title), counter, bar);
    const section = h('section.hz', { 'aria-label': `${p.title} case study` }, h('div.hz__stage', null, track), progress);
    main.classList.add('cs--horizontal');
    main.append(section);

    // ---------- Scroll → sideways ----------
    const mq = matchMedia('(max-width: 820px)');
    let max = 0;
    let x = 0;
    function layout() {
      if (mq.matches) { section.style.height = ''; track.style.transform = ''; return; }
      max = Math.max(0, track.scrollWidth - window.innerWidth);
      section.style.height = `${max + window.innerHeight}px`;
    }
    function frame() {
      if (!mq.matches) {
        const target = Math.min(max, Math.max(0, -section.getBoundingClientRect().top));
        x += (target - x) * (reduceMotion ? 1 : 0.14);
        if (Math.abs(target - x) < 0.1) x = target;
        track.style.transform = `translate3d(${-x}px, 0, 0)`;
        // subtle parallax inside images, and which panel is centred
        const vw = window.innerWidth;
        let current = 0;
        panels.forEach((el, i) => {
          const rel = (el.offsetLeft - x + el.offsetWidth / 2 - vw / 2) / vw;
          el.style.setProperty('--rel', rel.toFixed(3));
          if (el.offsetLeft - x < vw * 0.5) current = i;
        });
        counter.textContent = `${pad(current + 1)} / ${pad(panels.length)}`;
        bar.style.setProperty('--p', (max ? x / max : 0).toFixed(4));
        const top = section.getBoundingClientRect();
        progress.classList.toggle('is-on', top.top <= 1 && top.bottom >= window.innerHeight - 1);
      }
      requestAnimationFrame(frame);
    }
    addEventListener('resize', layout);
    mq.addEventListener('change', layout);
    // images change the track width once they load
    track.querySelectorAll('img').forEach((img) => img.addEventListener('load', layout));
    layout();
    requestAnimationFrame(frame);

    // Panels reveal as they slide into view (or scroll up on phones)
    const hio = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); hio.unobserve(e.target); }
    }, { threshold: 0.15 });
    panels.forEach((el) => hio.observe(el));
  }

  if (p.layout === 'horizontal') {
    renderHorizontal();
  } else {
    // ---------- Hero ----------
    const meta = [
      ['Client', p.client],
      ['Role', p.role],
      ['Year', p.year],
      ['Team', p.team],
    ].filter(([, v]) => v);

    main.append(h('section.cs-hero', null,
      h('p.cs-hero__index.cs-label', null,
        `${pad(index + 1)} / ${pad(list.length)} · ${p.category}`,
        p.award && h('span.cs-hero__award', null, p.award)),
      titleEl,
      p.tagline && h('p.cs-hero__tagline.rise', { style: '--d:.5s' }, p.tagline),
      meta.length > 0 && h('dl.cs-meta.rise', { style: '--d:.7s' },
        meta.map(([k, v]) => h('div', null, h('dt', null, k), h('dd', null, v))))));

    const shot = (src, alt, extra) => h('figure.cs-shot', null,
      h('img', { src, alt, loading: 'lazy', decoding: 'async' }), extra);

    if (p.overview) {
      // ---------- Full case study ----------
      if (p.images?.hero) main.append(shot(p.images.hero, `${p.title}: home screen`));

      main.append(h('section.cs-overview', null,
        h('h2.cs-label.rise', null, 'Overview'),
        h('p.cs-lead.rise', { style: '--d:.1s' }, p.overview)));

      if (p.images?.gallery) main.append(shot(p.images.gallery, `${p.title}: dashboards`));

      const story = [
        ['Challenge', p.challenge && h('p.cs-story__body', null, p.challenge)],
        ['My role', p.contribution && h('div.cs-story__body', null, h('ul', null, p.contribution.map((t) => h('li', null, t))))],
        ['Impact', p.impact && h('p.cs-story__body', null, p.impact)],
      ].filter(([, body]) => body);

      main.append(h('ol.cs-story', null, story.map(([label, body], i) =>
        h('li.cs-story__item.rise', null,
          h('span.cs-story__num', null, pad(i + 1)),
          h('h2.cs-story__title', null, label),
          body))));

      if (p.images?.prototype) {
        main.append(shot(p.images.prototype, `${p.title}: AI assistant`,
          p.prototype && h('a.cta.cs-shot__open', { href: p.prototype, ...external },
            h('span.cta__label', null, 'Open prototype'), arrow())));
      }
    } else {
      // ---------- Project without a case study yet ----------
      main.style.setProperty('--hue', p.hue);
      main.append(h('div.cs-cover.rise', { style: `--hue:${p.hue}` },
        h('span.cs-cover__num', { 'aria-hidden': 'true' }, pad(index + 1)),
        h('span.cs-cover__note', null, 'Case study coming soon')));
    }

    // ---------- Previous / next ----------
    const prev = list[(index - 1 + list.length) % list.length];
    const next = list[(index + 1) % list.length];
    main.append(h('nav.cs-pager', { 'aria-label': 'More projects' },
      h('a', { href: projectUrl(prev) }, h('strong', null, '←Back'), h('span', null, prev.title)),
      h('a', { href: projectUrl(next) }, h('strong', null, 'Next→'), h('span', null, next.title))));
  }

  // ---------- Footer ----------
  main.append(h('footer.cs-footer', { id: 'contact' },
    h('div.cs-footer__grid', null,
      h('div', null, h('span.cs-label', null, 'Email'), h('a', { href: `mailto:${c.email}` }, c.email)),
      h('div', null, h('span.cs-label', null, 'Phone'), h('a', { href: `tel:${c.phone.replace(/\s/g, '')}` }, c.phone)),
      h('div', null, h('span.cs-label', null, 'LinkedIn'), h('a', { href: c.linkedin, ...external }, c.linkedinLabel))),
    h('div.cs-footer__thought', null,
      h('div', null, h('span.cs-label', null, 'Thought'), h('blockquote', null, `“${c.thought}”`)),
      h('a', { href: 'index.html#projects' }, 'Back to the workspace'))));

  // ---------- Motion ----------
  setTimeout(() => document.body.classList.add('is-ready'), 50);

  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -10% 0px' });
  main.querySelectorAll('.rise').forEach((el) => io.observe(el));

  // Device shots grow to full size as they travel up the screen
  const shots = [...main.querySelectorAll('.cs-shot')];
  function onScroll() {
    const vh = window.innerHeight;
    for (const s of shots) {
      const r = s.getBoundingClientRect();
      const t = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.7)));
      s.style.setProperty('--p', t.toFixed(3));
    }
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  // A quiet, slow vortex behind the page
  Space.set({ bright: 0.22, speed: 0.25, zoom: 1.5, hole: 220, cy: window.innerHeight * 0.3 }, true);
})();
