/* Case studies as a long, light, bento-grid page (in the manner of an agency Behance case):
 * off-white rounded cards, one strong accent per project, small "Label ——•" section
 * markers with an outline pill, one big sentence per section, chips, ring charts,
 * huge faint step numbers, persona cards, a type card with a giant "Aa" and swatches.
 *
 * It reads the same `sections` as the slide decks (types d-*), so every project in
 * js/projects.js renders this way without new content. Called from project.js:
 *   GGCase.render({ p, index, list, main, h, face })
 */
window.GGCase = {
  render({ p, index, list, main, h, face }) {
    const pad = (n) => String(n).padStart(2, '0');
    const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    // **accent words** turn accent and italic; {{muted}} fades back
    const rich = (tag, text, attrs) => {
      const el = h(tag, attrs);
      el.innerHTML = esc(text).replace(/\*\*(.+?)\*\*/g, '<em>$1</em>').replace(/\{\{(.+?)\}\}/g, '<span class="bx-mute">$1</span>');
      return el;
    };
    const plain = (t) => String(t || '').replace(/\*\*|\{\{|\}\}/g, '');

    // the accent, and whether white or ink reads better on it
    const accent = p.accent || '#0f67fe';
    const lum = (hex) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const onAccent = (1.05 / (lum(accent) + 0.05)) >= 3 ? '#ffffff' : '#0b0c10';
    main.classList.add('bx');
    // reading a case: plain black behind it, no moving background or stars
    window.Space?.pause?.(true);
    document.body.classList.add('cs-reading');
    main.style.setProperty('--ac', accent);
    main.style.setProperty('--on-ac', onAccent);

    // every screen in the case, for the hero bento and the closing collage
    const screens = [];
    for (const s of p.sections) {
      if (s.src) screens.push({ src: s.src, alt: s.alt || '' });
      for (const it of s.items || []) if (it.src) screens.push({ src: it.src, alt: it.alt || '' });
    }
    const uniq = [...new Map(screens.map((s) => [s.src, s])).values()];

    // ---------- Building blocks ----------
    const section = (cls, ...kids) => {
      const el = h(`section.bx-sec${cls ? `.${cls}` : ''}`, null, ...kids);
      main.append(el);
      return el;
    };
    // "Label ——•" on the left, an outline pill on the right
    const marker = (label, tag) => h('div.bx-marker.rv', null,
      h('p.bx-marker__text', null, label, h('i', { 'aria-hidden': 'true' })),
      tag && h('span.bx-pill', null, tag));
    const pill = (t, cls = '') => h(`span.bx-pill${cls}`, null, t);
    const chips = (items, on = 0) => h('ul.bx-chips', null, items.map((t, i) => h(`li${i === on ? '.is-on' : ''}`, null, plain(t))));
    const media = (src, alt, cls = '') => src && h(`figure.bx-media${cls}.is-zoomable`, { tabindex: '0', role: 'button', 'aria-label': `View full size: ${alt || 'screen'}` },
      h('img', { src, alt: alt || '', loading: 'lazy', decoding: 'async' }));
    const card = (cls, ...kids) => h(`div.bx-card${cls}.rv`, null, ...kids);
    const dot = () => h('div.bx-dot.rv', { 'aria-hidden': 'true' }, h('i'));

    // which pill each kind of section wears
    const PHASE = {
      'd-overview': 'Context', 'd-frame': 'Process', 'd-problem': 'Research', 'd-users': 'Define', 'd-persona': 'Define',
      'd-stats': 'Insights', 'd-chart': 'Research', 'd-flow': 'Ideation', 'd-index': 'Ideation', 'd-chips': 'Ideation',
      'd-ai': 'Design', 'd-showcase': 'Design', 'd-pair': 'Design', 'd-screen': 'Design', 'd-gallery': 'Design',
      image: 'Design', 'd-system': 'Design', 'd-quote': 'Outcome',
    };

    // ---------- 1 · Cover: the product on a soft stage, then what it is ----------
    const cover = p.images?.hero || uniq[0]?.src;
    // the title sits in its own row above the cover, never over the image
    section('bx-cover',
      h('div.bx-cover__title.rv', null,
        h('h1.bx-cover__name', null, p.title),
        h('p.bx-cover__cat', null, p.category || '')),
      h('div.bx-cover__stage.rv', null,
        cover && h('img', { src: cover, alt: `${p.title}: the product`, decoding: 'async' })),
      marker('About', p.concept ? 'Concept project' : p.year),
      rich('p.bx-lead.rv', p.tagline || (p.intro || [])[0] || ''));

    // the bento under it: the name on the accent, the facts, two screens and the tags
    const hero = p.sections.find((s) => s.type === 'd-hero');
    const facts = [['Client', p.client], ['Role', p.role], ['Year', p.year], ['Team', p.team]].filter(([, v]) => v);
    section('bx-intro',
      h('div.bx-grid.bx-grid--intro', null,
        card('.is-accent.bx-brand',
          // long names step down a size so they always stay inside their card
          h(`p.bx-brand__name${(p.brand?.name || p.title).length > 8 ? '.is-long' : ''}`, null, (p.brand?.name || p.title).toUpperCase()),
          hero?.cols?.[0] && h('p.bx-brand__line', null, plain(hero.cols[0]))),
        uniq[1] && card('.is-shot.bx-intro__shot', media(uniq[1].src, uniq[1].alt)),
        card('.bx-facts', h('dl', null, facts.map(([k, v]) => h('div', null, h('dt', null, k), h('dd', null, v))))),
        card('.bx-tags', h('p.bx-small', null, 'Focus'), chips(hero?.tags || p.focus || [])),
        uniq[2] && card('.is-shot.bx-intro__wide', media(uniq[2].src, uniq[2].alt))));

    // ---------- 2 · Sections, in the deck's order ----------
    let uiShown = false;
    for (const s of p.sections) {
      const tag = PHASE[s.type];
      const title = s.label || '';
      switch (s.type) {
        case 'd-hero':
          break;

        // the gist in one big sentence over a wide screen
        case 'd-overview':
          section('',
            marker(title || 'Overview', tag),
            rich('h2.bx-h.rv', s.lead || s.heading || ''),
            s.strip
              ? h('div.bx-grid.bx-grid--3', null, s.strip.map(([n, t], i) =>
                card(i === 1 ? '.is-accent.bx-stat' : '.bx-stat', h('b.bx-count', null, n), h('span', null, t))))
              : media(s.src, s.alt, '.bx-media--stage.rv'));
          break;

        // the five things the case gets right, as a work-process bento: step cards
        // (every other one on the accent) and a screen, packed with no empty cells;
        // tap or hover a step to read it
        case 'd-frame': {
          const cells = s.items.map((it, k) => h(`button.bx-card.bx-step.rv${k % 2 ? '.is-accent' : ''}`, { type: 'button', 'aria-expanded': 'false' },
            pill(`Step ${pad(k + 1)}`, '.bx-pill--sm'),
            h('strong', null, it.t),
            h('span.bx-step__more', null, plain(it.lead))));
          const u = uniq[3] || uniq[0];
          if (u) cells.push(card('.is-shot.bx-process__shot', media(u.src, u.alt)));
          section('',
            marker('Work Process', tag),
            h('div.bx-grid.bx-process', null, cells));
          break;
        }

        // the problem: a headline, what goes wrong as chips, and a screen beside
        case 'd-problem':
          section('',
            marker(title || 'The Problem', tag),
            h('div.bx-split', null,
              h('div', null,
                s.kicker && h('p.bx-small.rv', null, s.kicker),
                rich('h2.bx-h.rv', s.heading || ''),
                h('div.rv', null, chips(s.words.map((w) => w.w)))),
              media(s.src || uniq[1]?.src, s.alt || uniq[1]?.alt, '.bx-media--tall.rv')));
          break;

        // numbers: a tinted panel of white cards, rings and bars, one card on the accent
        case 'd-stats': {
          const cards = [];
          for (const c of s.charts || []) {
            if (c.kind === 'ring') {
              cards.push(card('.bx-ring', ring(c.v), h('p', null, c.t)));
            } else if (c.kind === 'compare') {
              const better = c.after < c.before;
              const change = Math.round(Math.abs((c.after - c.before) / c.before) * 100);
              cards.push(card('.bx-bar',
                h('div.bx-bar__track', null, h('i', { style: `--w:${Math.max(c.after, c.before) ? Math.min(c.after, c.before) / Math.max(c.after, c.before) : 0}` })),
                h('b.bx-count', null, `${change}%`),
                h('p', null, `${better ? 'less' : 'more'}: ${c.t.toLowerCase()} (${c.before}${c.unit || ''} → ${c.after}${c.unit || ''})`)));
            } else if (c.kind === 'trend') {
              cards.push(card('.bx-trend', spark(c.points, c.launch), h('b.bx-count', null, `${c.points.at(-1)}${c.unit || ''}`), h('p', null, c.t)));
            }
          }
          (s.stats || []).forEach((st, i) => cards.push(card(i === 0 ? '.is-accent.bx-stat' : '.bx-stat',
            h('b.bx-count', null, st.n, st.unit && h('sup', null, st.unit)), h('span', null, plain(st.l)))));
          section('',
            h('div.bx-panel.rv', null,
              rich('h2.bx-h.bx-h--panel', s.heading || 'In numbers'),
              h('div.bx-grid.bx-grid--stats', null, cards),
              s.note && h('p.bx-note', null, s.note)));
          break;
        }

        // survey bars on a white card
        case 'd-chart': {
          const top = s.max || Math.max(...s.bars.map((b) => Math.abs(b.v)));
          section('',
            marker(title || 'Research', tag),
            h('div.bx-split', null,
              h('div', null, rich('h2.bx-h.rv', s.heading || ''), s.note && h('p.bx-note.rv', null, s.note)),
              card('.bx-chart', h('ul', null, s.bars.map((b, i) => h(`li${b.total ? '.is-total' : ''}`, { style: `--v:${(Math.abs(b.v) / top).toFixed(3)};--i:${i}` },
                h('span', null, b.label), h('i'), h('b', null, b.show ?? `${b.v}${s.unit || ''}`)))))));
          break;
        }

        // people: photo, a bio on the accent, and what's hard for them
        case 'd-users':
        case 'd-persona': {
          const people = s.type === 'd-persona'
            ? [{ name: s.person.name, role: s.person.role, text: s.person.bio, needs: s.groups.flatMap((g) => g.items).slice(0, 5) }]
            : s.people.slice(0, 3);
          section('',
            marker(title || 'User Persona', tag),
            rich('h2.bx-h.rv', s.heading || `Designed for ${people.map((u) => `**${u.name}**`).join(' and ')}`),
            h('div.bx-people', null, people.map((u, i) => h(`div.bx-person${i % 2 ? '.is-flip' : ''}`, null,
              card('.bx-person__photo', face(u.name)),
              card('.is-accent.bx-person__bio', pill('Biography', '.bx-pill--sm.bx-pill--on'), h('strong', null, u.name), u.role && h('small', null, u.role), u.text && h('p', null, plain(u.text))),
              card('.bx-person__needs', pill(s.type === 'd-persona' ? 'Needs & pains' : 'Needs', '.bx-pill--sm'), chips(u.needs || [], -1))))));
          break;
        }

        // steps: big faint numbers, the title, its line on hover
        case 'd-flow':
          section('',
            marker(title || 'Approach', tag),
            rich('h2.bx-h.rv', s.heading || `The ${s.steps.length} step process`),
            media(s.src, s.alt, '.bx-media--stage.rv'),
            h('div.bx-grid.bx-steps', { style: `--n:${Math.min(s.steps.length, 5)}` }, s.steps.map((st, i) => card(i === 1 ? '.is-accent.bx-num' : '.bx-num',
              h('span.bx-num__n', { 'aria-hidden': 'true' }, i + 1),
              h('strong', null, st.t),
              (st.d || st.tags) && h('span.bx-num__d', null, st.d || st.tags.join(' · '))))));
          break;

        // ideas explored: a tinted panel of white and accent cells
        case 'd-index':
          section('',
            h('div.bx-panel.rv', null,
              rich('h2.bx-h.bx-h--panel', s.heading || title),
              h('div.bx-grid.bx-ideas', null, s.items.map((it, i) => card([1, 4, 5].includes(i % 7) ? '.is-accent.bx-idea' : '.bx-idea',
                it.n && h('span.bx-idea__n', null, it.n),
                h('strong', null, it.t),
                it.d && h('span', null, plain(it.d)))))));
          break;

        case 'd-chips':
          section('',
            marker(title, tag),
            h('div.bx-split', null,
              h('div', null, rich('h2.bx-h.rv', s.heading || ''), h('div.rv', null, chips(s.items))),
              media(s.src, s.alt, '.bx-media--tall.rv')));
          break;

        // the assistant: "Introducing <name>", its traits, its first screen
        case 'd-ai': {
          const name = plain(s.heading || title).replace(/^Meet\s+/i, '');
          section('bx-centre',
            h('h2.bx-h.bx-h--centre.rv', null, 'Introducing ', h('em', null, name)),
            s.text && h('p.bx-sub.rv', null, plain(s.text)),
            h('div.bx-grid.bx-grid--3', null, s.traits.map((tr, i) => card(i === 0 ? '.is-accent.bx-trait' : '.bx-trait', h('strong', null, tr.t), h('span', null, tr.d)))),
            media(s.src, s.alt, '.bx-media--stage.rv'));
          break;
        }

        // UI: a screen standing on an accent block, with a one-line caption
        case 'd-showcase':
        case 'image':
          section('',
            !uiShown && marker('UI Design', 'Design'),
            (s.heading || s.label) && h('div.bx-ui__head.rv', null, pill(s.type === 'image' ? 'Screens' : 'Showing the features'), rich('h3.bx-h3', s.heading || s.label)),
            h('div.bx-onblock.rv', null, h('div.bx-onblock__block'), media(s.src, s.alt)),
            s.text && h('p.bx-caption.rv', null, plain(s.text)));
          uiShown = true;
          break;

        // two screens with labels under them
        case 'd-pair':
          section('',
            (s.heading) && h('div.bx-ui__head.rv', null, pill(title || 'Screens'), rich('h3.bx-h3', s.heading)),
            h('div.bx-grid.bx-pair', { style: `grid-template-columns:${s.items.map((it) => (it.phone ? 'minmax(0,.5fr)' : 'minmax(0,1fr)')).join(' ')}` },
              s.items.map((it) => h('div.bx-pair__item.rv', null, media(it.src, it.alt, it.phone ? '.is-phone' : ''), it.cap && h('p.bx-caption', null, plain(it.cap))))));
          uiShown = true;
          break;

        // a screen with its numbered call-outs
        case 'd-screen':
          section('',
            !uiShown && marker('UI Design', 'Design'),
            h('div.bx-split.bx-split--screen', null,
              h('div', null,
                s.kicker && pill(s.kicker),
                rich('h3.bx-h3.rv', s.heading || title),
                s.notes && h('ol.bx-notes.rv', null, s.notes.map((n) => h('li', null, plain(n))))),
              media(s.src, s.alt, '.bx-media--stage.rv')));
          uiShown = true;
          break;

        case 'd-gallery':
          section('',
            s.heading && h('div.bx-ui__head.rv', null, pill(title || 'Gallery'), rich('h3.bx-h3', s.heading)),
            h('div.bx-grid.bx-gallery', null, s.items.map((it) => h('div.rv', null, media(it.src, it.alt), it.cap && h('p.bx-caption', null, plain(it.cap))))));
          break;

        // type and colour, like a brand sheet
        case 'd-system':
          section('',
            marker('Typography', 'Design'),
            h('div.bx-grid.bx-type', null,
              card('.bx-type__name', h('p', null, 'Inter Tight'), h('small', null, 'Google Typeface · headings, with Inter for reading')),
              card('.bx-type__sample', h('p', null, 'The quick brown fox jumps over the lazy dog.')),
              card('.is-accent.bx-type__aa', h('span', { 'aria-hidden': 'true' }, 'Aa'))),
            marker('Colors', 'Design'),
            h('ul.bx-swatches', { style: `--n:${s.colors.length - 1}` }, s.colors.map((c) => h('li.rv', { style: `--c:${c.hex};--on:${(1.05 / (lum(c.hex) + 0.05)) >= 3 ? '#fff' : '#0b0c10'}` },
              h('span', null, c.name), h('b', null, c.hex.toUpperCase())))));
          break;

        // the outcome: a headline on a full accent panel, screens scattered around it
        case 'd-quote':
        default: {
          const pics = uniq.slice(0, 4);
          section('',
            h('div.bx-finale.rv', null,
              pics.map((u, i) => h(`figure.bx-finale__pic.is-${i + 1}`, { 'aria-hidden': 'true' }, h('img', { src: u.src, alt: '', loading: 'lazy' }))),
              h('div.bx-finale__text', null,
                s.kicker && h('p.bx-small', null, s.kicker),
                rich('h2.bx-h.bx-h--finale', s.text || ''),
                s.points && h('ul.bx-chips.bx-chips--light', null, s.points.slice(0, 3).map((t) => h('li', null, plain(t)))))));
        }
      }
    }

    // ---------- 3 · Next project ----------
    const next = list[(index + 1) % list.length];
    section('bx-next',
      p.note && h('p.bx-note.rv', null, p.note),
      h('a.bx-next__card.rv', { href: `project.html?id=${encodeURIComponent(next.id)}` },
        h('span.bx-pill', null, 'Next project'),
        h('strong', null, next.title),
        h('span.bx-next__arrow', { 'aria-hidden': 'true' }, '→')));

    // ---------- Charts ----------
    function ring(v) {
      const el = h('div.bx-ring__dial', { style: `--v:${v}` });
      el.innerHTML = `<svg viewBox="0 0 120 120" aria-hidden="true"><circle class="t" cx="60" cy="60" r="50"/><circle class="f" cx="60" cy="60" r="50" pathLength="100"/></svg><b class="bx-count">${v}%</b>`;
      return el;
    }
    function spark(pts, launch) {
      const lo = Math.min(...pts), hi = Math.max(...pts);
      const X = (i) => (i / (pts.length - 1)) * 200;
      const Y = (v) => 56 - ((v - lo) / ((hi - lo) || 1)) * 48;
      const d = pts.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(' ');
      const el = h('div.bx-spark');
      el.innerHTML = `<svg viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><line x1="${X(launch - 1)}" x2="${X(launch - 1)}" y1="0" y2="60"/><path d="${d}"/></svg>`;
      return el;
    }

    // ---------- Scenes melt into the page ----------
    // an image painted on its own dark backdrop (a laptop or phone in space) loses
    // its card and fades out at the edges, so there's no frame within a frame;
    // light screenshots keep their own rounded edge
    function classify(img) {
      const mark = () => {
        try {
          const c = document.createElement('canvas');
          c.width = c.height = 12;
          const g = c.getContext('2d', { willReadFrequently: true });
          g.drawImage(img, 0, 0, 12, 12);
          const px = g.getImageData(0, 0, 12, 12).data;
          let sum = 0;
          for (const [x, y] of [[0, 0], [11, 0], [0, 11], [11, 11], [6, 0], [0, 6]]) {
            const i = (y * 12 + x) * 4;
            sum += (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255;
          }
          if (sum / 6 < 0.16) img.parentElement.classList.add('is-scene');
        } catch (e) { /* unreadable image: leave it as it is */ }
      };
      if (img.complete && img.naturalWidth) mark();
      else img.addEventListener('load', mark, { once: true });
    }
    main.querySelectorAll('.bx-media img, .bx-cover__stage img').forEach(classify);

    // ---------- Interactions ----------
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    // everything rises in as it arrives; rings fill and numbers count up
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('is-in');
        for (const c of e.target.querySelectorAll('.bx-count')) countUp(c);
        io.unobserve(e.target);
      }
    }, { rootMargin: '0px 0px -8% 0px' });
    main.querySelectorAll('.rv').forEach((el, i) => { el.style.setProperty('--d', `${(i % 4) * 0.06}s`); io.observe(el); });

    function countUp(el) {
      const raw = el.firstChild?.textContent || '';
      const m = raw.match(/^(\D*)(\d+(?:\.\d+)?)(.*)$/);
      if (!m || reduce || el.dataset.done) return;
      el.dataset.done = '1';
      const [, pre, num, post] = m;
      const end = parseFloat(num);
      const dec = (num.split('.')[1] || '').length;
      const t0 = performance.now();
      const tick = (now) => {
        const t = Math.min(1, (now - t0) / 1200);
        el.firstChild.textContent = `${pre}${(end * (1 - (1 - t) ** 3)).toFixed(dec).padStart(num.length > 1 && num[0] === '0' ? num.length : 0, '0')}${post}`;
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }

    // process steps open their explanation on hover, or on tap
    for (const b of main.querySelectorAll('.bx-step')) {
      b.addEventListener('click', () => b.setAttribute('aria-expanded', String(b.getAttribute('aria-expanded') !== 'true')));
    }

    // any screen opens full size
    const box = h('div.cs-zoom', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Screen, full size', hidden: '' },
      h('button.cs-zoom__close', { type: 'button', 'aria-label': 'Close' }, '×'),
      h('figure.cs-zoom__fig', null, h('img', { alt: '' }), h('figcaption')));
    document.body.append(box);
    const boxImg = box.querySelector('img');
    let lastFocus = null;
    const close = () => { box.classList.remove('is-open'); setTimeout(() => { box.hidden = true; }, 300); lastFocus?.focus(); };
    box.addEventListener('click', (e) => { if (e.target !== boxImg) close(); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && !box.hidden) close(); });
    for (const fig of main.querySelectorAll('.bx-media')) {
      const img = fig.querySelector('img');
      const open = () => {
        lastFocus = fig;
        boxImg.src = img.currentSrc || img.src;
        boxImg.alt = img.alt;
        box.querySelector('figcaption').textContent = img.alt;
        box.hidden = false;
        requestAnimationFrame(() => box.classList.add('is-open'));
        box.querySelector('.cs-zoom__close').focus();
      };
      fig.addEventListener('click', open);
      fig.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    }

    // the closing collage drifts with the pointer
    const fin = main.querySelector('.bx-finale');
    if (fin && !reduce) {
      fin.addEventListener('pointermove', (e) => {
        const r = fin.getBoundingClientRect();
        fin.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
        fin.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
      });
    }
  },
};
