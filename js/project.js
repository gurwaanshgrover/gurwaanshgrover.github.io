/* Renders a case study from window.PROJECTS for project.html?id=<id>. */
(() => {
  const main = document.getElementById('case-study');
  const list = window.PROJECTS || [];
  const id = new URLSearchParams(location.search).get('id');
  const index = list.findIndex((p) => p.id === id);
  const p = list[index];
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
    document.title = 'Project not found · Gurwaansh Grover';
    main.append(h('section.cs-missing', null,
      h('p.cs-label', null, 'Lost in space'),
      h('a.cta', { href: 'index.html#projects' }, h('span.cta__label', null, 'Back to the workspace'))));
    return;
  }

  document.title = `${p.title} · Gurwaansh Grover`;
  main.style.setProperty('--accent', p.accent || `hsl(${p.hue}, 70%, 62%)`);

  // Each project's own colours; the type is the site's own everywhere (Inter Tight for
  // headings, Inter for reading) so every case study reads as part of one portfolio
  const brand = { ...(p.brand || {}), display: 'var(--display)', weight: 500, stretch: '100%', case: 'none', track: '-.035em', num: 1, fontName: 'Inter Tight + Inter' };
  if (p.brand) {
    main.classList.add('cs--brand');
    // a presentation theme for the slides (css/deck-themes.css)
    if (p.deck) main.classList.add(`deck-${p.deck}`);
    const vars = {
      '--b-font': brand.display, '--b-weight': brand.weight, '--b-stretch': brand.stretch,
      '--b-case': brand.case, '--b-track': brand.track, '--b-num': brand.num,
      '--b-dark': brand.dark, '--b-paper': brand.paper, '--b-ink': brand.ink,
      '--b-on-accent': brand.onAccent, '--b-hi-light': brand.hiLight, '--b-soft': brand.soft,
    };
    for (const [k, v] of Object.entries(vars)) if (v != null) main.style.setProperty(k, v);
  }
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Title words slide up from a mask (shared by both layouts)
  const titleWords = p.title.split(' ').map((w, i) =>
    h('span.w', null, h('span', { style: `--i:${i}` }, w)));
  const titleEl = h('h1.cs-hero__title', { 'aria-label': p.title });
  titleWords.forEach((w, i) => { w.setAttribute('aria-hidden', 'true'); titleEl.append(w, i < titleWords.length - 1 ? ' ' : ''); });

  // ---------- Long-form case study that scrolls sideways ----------
  // A tall section holds a sticky stage; vertical scroll slides the track of panels left.
  function renderHorizontal() {
    // **strong** words take the accent; {{muted}} words fade back
    const rich = (text) => text
      .replace(/[&<>]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch]))
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\{\{(.+?)\}\}/g, '<span class="mute">$1</span>');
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
    // ---------- Deck slides (types starting with d-) ----------
    // Poster-like frames in the project's brand. Each opens with a slim bar
    // (brand · section · case · slide) and has a tone: dark, light or accent.
    const display = (tag, text, attrs) => { const el = h(`${tag}.dk-display`, attrs); el.innerHTML = rich(text); return el; };
    // crop {x, y, z}: zoom z× into the point x% y% of the image, to show the part a slide talks about
    const media = (src, alt, cls = 'figure.dk-media', bg, crop) => h(`${cls}${crop ? '.is-crop' : ''}`, {
      style: [bg && `--media:${bg}`, crop && `--cx:${crop.x}%;--cy:${crop.y}%;--cz:${crop.z || 1.6}`].filter(Boolean).join(';') || null,
    }, h('img', { src, alt: alt || '', loading: 'lazy', decoding: 'async' }));
    const pic = (o, cls) => o.src && media(o.src, o.alt, cls, o.bg, o.crop);
    const tags = (list) => h('ul.dk-tags', null, list.map((t) => h('li', null, t)));
    // white or the brand ink, whichever reads better on a swatch (WCAG contrast)
    const luminance = (hex) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a, b) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const readableOn = (hex) => {
      const ink = brand.ink || '#0b0b0d';
      return contrast(hex, '#ffffff') >= contrast(hex, ink) ? '#ffffff' : ink;
    };
    // people are shown with a sample portrait photo (randomuser.me), picked by name so it never changes
    const face = (name) => {
      const k = [...name].reduce((a, ch) => a + ch.charCodeAt(0), 0);
      return h('img', { src: `https://randomuser.me/api/portraits/${k % 2 ? 'women' : 'men'}/${(k * 7) % 90}.jpg`, alt: '', loading: 'lazy', decoding: 'async' });
    };

    // ---------- Impact charts for the In-numbers slides ----------
    const NS = 'http://www.w3.org/2000/svg';
    const svgEl = (markup, box) => {
      const el = document.createElementNS(NS, 'svg');
      el.setAttribute('viewBox', box);
      el.setAttribute('preserveAspectRatio', 'none');
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML = markup;
      return el;
    };
    const fmt = (v, unit = '') => `${Number.isInteger(v) ? v : v.toFixed(1)}${unit}`;
    function chart(c) {
      if (c.kind === 'compare') {
        const max = Math.max(c.before, c.after);
        const change = Math.round(((c.after - c.before) / c.before) * 100);
        return h('figure.dk-impact__card.is-compare', { role: 'img', 'aria-label': `${c.t}: ${fmt(c.before, c.unit)} before, ${fmt(c.after, c.unit)} after` },
          h('figcaption', null, c.t),
          h('span.dk-impact__delta', null, `${change > 0 ? '+' : '−'}${Math.abs(change)}%`),
          h('div.dk-impact__bars', null, [['Before', c.before, ''], ['After', c.after, '.is-after']].map(([k, v, cls]) =>
            h(`div.dk-impact__bar${cls}`, { style: `--w:${(v / max).toFixed(3)}` },
              h('span', null, k), h('i'), h('b', null, fmt(v, c.unit))))));
      }
      if (c.kind === 'trend') {
        const pts = c.points;
        const lo = Math.min(...pts);
        const hi = Math.max(...pts);
        const X = (i) => (i / (pts.length - 1)) * 300;
        const Y = (v) => 108 - ((v - lo) / ((hi - lo) || 1)) * 92;
        const line = (a, b) => pts.slice(a, b).map((v, i) => `${i ? 'L' : 'M'}${X(a + i).toFixed(1)} ${Y(v).toFixed(1)}`).join(' ');
        const lx = X(c.launch - 0.5);
        const after = line(c.launch - 1, pts.length);
        const last = pts[pts.length - 1];
        return h('figure.dk-impact__card.is-trend', { role: 'img', 'aria-label': `${c.t}: from ${fmt(pts[0], c.unit || '')} to ${fmt(last, c.unit || '')} after launch` },
          h('figcaption', null, c.t),
          h('span.dk-impact__delta', null, fmt(last, c.unit || '')),
          h('div.dk-impact__plot', null,
            svgEl([30, 60, 90].map((gy) => `<line class="grid" x1="0" x2="300" y1="${gy}" y2="${gy}"/>`).join('')
              + `<path class="area" d="${after} L300 120 L${X(c.launch - 1).toFixed(1)} 120 Z"/>`
              + `<path class="before" d="${line(0, c.launch)}"/>`
              + `<path class="after" d="${after}"/>`
              + `<line class="launch" x1="${lx}" x2="${lx}" y1="0" y2="120"/>`, '0 0 300 120'),
            h('span.dk-impact__launch', { style: `left:${(lx / 3).toFixed(1)}%` }, 'Launch')));
      }
      // ring
      return h('figure.dk-impact__card.is-ring', { role: 'img', 'aria-label': `${c.t}: ${c.v}%` },
        h('figcaption', null, c.t),
        h('div.dk-impact__ring', { style: `--v:${c.v}` },
          svgEl('<circle class="track" cx="60" cy="60" r="50"/><circle class="fill" cx="60" cy="60" r="50" pathLength="100"/>', '0 0 120 120'),
          h('b', null, `${c.v}%`)));
    }

    function deck(s) {
      const name = s.label || s.heading || s.type;
      // an editorial bar, like a printed deck: arrow button and pill label left, brand and page right
      const bar = h('div.dk-bar', { 'aria-hidden': 'true' },
        h('span.dk-bar__arrow', null, arrow()),
        s.label && h('span.dk-bar__pill', null, s.label),
        h('span.dk-bar__brand', null, brand.name || p.title),
        h('span.dk-bar__no', null, `P.${pad(panels.length + 1)}`));
      // themed decks get a decorative layer behind every slide; Pro_Team's hero,
      // accent and quote slides also hold a glass crystal that turns with the pointer
      const fx = p.deck && h('span.dk-fx', { 'aria-hidden': 'true' });
      const crystal = p.deck === 'proteam' && (s.type === 'd-hero' || s.tone === 'accent' || s.type === 'd-quote') && crystalArt();
      const make = (extra, ...children) =>
        panel(`dk.dk--${s.tone || 'dark'}.${s.type}${extra}.hz-frame`, name, fx, crystal, bar, ...children);
      const title = () => s.heading && display('h2.dk-title', s.heading);
      const head = () => (s.heading || s.text) && h('div.dk-head', null,
        title(), s.text && para('p.dk-body', s.text));

      switch (s.type) {
        // a huge wordmark bleeding off the bottom, three short columns above it
        case 'd-hero':
          return make('',
            h('div.dk-hero__cols', null, para('p', s.cols[0])),
            s.tags && tags(s.tags),
            h('p.dk-hero__word.dk-display', { 'data-fit': '', 'aria-hidden': 'true' }, s.word));

        // meta on the left, a big title and the gist on the right, a strip of screens below
        case 'd-overview':
          return make('',
            h('div.dk-ov', null,
              h('dl.dk-ov__meta', null, s.meta.map(([k, v]) => h('div', null, h('dt', null, k), h('dd', null, v)))),
              h('div', null,
                display('h2.dk-ov__title', s.heading || 'Project overview'),
                para('p.dk-ov__lead', s.lead),
                // or a row of stat cards
                s.strip && h('ul.dk-ov__stats', null, s.strip.map(([n, t]) => h('li', null, h('b', null, n), h('span', null, t)))))),
            s.src && media(s.src, s.alt, 'figure.dk-media.dk-ov__strip', s.bg));

        // the problem, kept simple: one statement, then a short numbered list of what was wrong
        case 'd-problem':
          return make('',
            h('div.dk-prob', null,
              h('div.dk-prob__head', null,
                s.kicker && h('p.dk-kicker', null, s.kicker),
                s.heading && display('h2.dk-title', s.heading),
                pic(s, 'figure.dk-media.dk-prob__media')),
              h('ol.dk-prob__list', null, s.words.map((w, i) => h('li', null,
                h('span.dk-prob__n', null, pad(i + 1)),
                h('strong', null, w.w))))));

        case 'd-stats':
          return make(`${s.src ? '.has-media' : ''}${s.charts ? '.has-charts' : ''}`,
            pic(s, 'figure.dk-media.dk-stats__media'),
            h('div.dk-stats__body', null,
              title(),
              s.text && para('p.dk-body', s.text),
              // the solution's effect: before/after, a trend across launch, a ring
              s.charts && h('div.dk-impact', null, s.charts.map(chart)),
              s.charts && s.note && h('p.dk-note.dk-impact__note', null, s.note),
              !s.charts && h('ul.dk-stats', null, s.stats.map((st) => h('li', null,
                h('span.dk-stats__n.dk-display', null, st.n, st.unit && h('sup', null, st.unit)),
                para('span.dk-stats__l', st.l))))));

        // numbered grid: features, principles, rules
        case 'd-index':
          return make('',
            head(),
            h('ol.dk-index', { style: `--cols:${s.cols || Math.min(4, s.items.length)}` }, s.items.map((it, i) =>
              h('li', null,
                pic(it, 'figure.dk-media.dk-index__media'),
                h('span.dk-index__n.dk-display', null, it.n || pad(i + 1)),
                h('strong', null, it.t),
                it.d && para('p', it.d)))));

        case 'd-users':
          return make('',
            head(),
            h('ul.dk-users', null, s.people.map((u) => h('li', null,
              h('span.dk-users__avatar', { 'aria-hidden': 'true' }, face(u.name)),
              h('strong', null, u.name),
              u.role && h('small', null, u.role),
              u.text && para('p', u.text),
              u.needs && tags(u.needs)))));

        // the team: initials, role and what each owned; `me` marks the author
        case 'd-team':
          return make('',
            head(),
            h('ul.dk-team', null, s.people.map((m) => h(`li${m.me ? '.is-me' : ''}`, null,
              h('span.dk-team__av', { 'aria-hidden': 'true' }, face(m.role)),
              h('strong', null, m.role),
              h('p', null, m.text)))));

        // one person in depth: who they are, then what they need
        case 'd-persona':
          return make('',
            h('div.dk-persona', null,
              h('div.dk-persona__card', null,
                h('span.dk-users__avatar', { 'aria-hidden': 'true' }, face(s.person.name)),
                display('h2.dk-title', s.person.name),
                h('small', null, s.person.role),
                para('p.dk-body', s.person.bio)),
              h('div.dk-persona__groups', null, s.groups.map((g) => h('div', null,
                h('p.dk-kicker', null, g.name),
                h('ul', null, g.items.map((t) => h('li', null, t))))))));

        // steps on a line that draws itself in
        case 'd-flow':
          return make(s.src ? '.has-media' : '',
            head(),
            pic(s, 'figure.dk-media.dk-flow__media'),
            h('ol.dk-flow', { style: `--n:${s.steps.length}` }, s.steps.map((st, i) => h('li', null,
              h('span.dk-flow__dot', null, pad(i + 1)),
              h('strong', null, st.t),
              st.d && para('p', st.d),
              st.tags && tags(st.tags)))));

        // bars, or a bridge (waterfall) when s.bridge is set; values above `floor` only
        case 'd-chart': {
          const floor = s.floor || 0;
          let run = 0;
          const rows = s.bars.map((b) => {
            let lo = floor;
            let hi = b.v;
            if (s.bridge && !b.total) { lo = Math.min(run, run + b.v); hi = Math.max(run, run + b.v); run += b.v; }
            else run = b.v;
            return { ...b, lo, hi };
          });
          const top = s.max || Math.max(...rows.map((r) => r.hi));
          const y = (v) => ((v - floor) / (top - floor)).toFixed(4);
          return make(s.bridge ? '.is-bridge' : '',
            h('div.dk-chartwrap', null,
              h('div.dk-chartwrap__text', null, title(), s.text && para('p.dk-body', s.text),
                s.note && h('p.dk-note', null, s.note)),
              h('div.dk-chart', { role: 'img', 'aria-label': s.alt || s.heading },
                rows.map((r, i) => h(`div.dk-chart__col${r.total ? '.is-total' : ''}${r.v < 0 ? '.is-neg' : ''}`,
                  { style: `--b:${y(r.lo)};--h:${(y(r.hi) - y(r.lo)).toFixed(4)};--i:${i}` },
                  h('div.dk-chart__area', null,
                    h('span.dk-chart__bar'),
                    h('b', null, r.show ?? `${s.bridge && !r.total && r.v > 0 ? '+' : ''}${r.v}${s.unit || ''}`)),
                  h('small', null, r.label))))));
        }

        // a product screen with numbered call-outs beside it
        case 'd-screen':
          return make(s.flip ? '.is-flip' : '',
            h('div.dk-screen', null,
              h('div.dk-screen__side', null,
                s.kicker && h('p.dk-kicker', null, s.kicker),
                title(),
                !s.notes && s.text && para('p.dk-body', s.text),
                s.notes && h('ol.dk-notes', null, s.notes.map((n, i) => h('li', null,
                  h('span', null, pad(i + 1)), para('p', n))))),
              media(s.src, s.alt, `figure.dk-media.dk-screen__media${s.cover ? '.is-cover' : ''}`, s.bg, s.crop)));

        // one screen, large, with a short title and a single line: the screen does the talking
        case 'd-showcase':
          return make(s.phone ? '.is-phone' : '',
            h('div.dk-show__head', null, title(), s.text && para('p.dk-body', s.text)),
            media(s.src, s.alt, 'figure.dk-media.dk-show__media', s.bg, s.crop));

        // two screens side by side (a phone takes a narrower column)
        case 'd-pair':
          return make('',
            (s.heading || s.text) && h('div.dk-show__head', null, title(), s.text && para('p.dk-body', s.text)),
            h('div.dk-pair', { style: `grid-template-columns:${s.items.map((it) => (it.phone ? 'minmax(0,.42fr)' : 'minmax(0,1fr)')).join(' ')}` },
              s.items.map((it) => h(`div.dk-pair__item${it.phone ? '.is-phone' : ''}`, null,
                media(it.src, it.alt, 'figure.dk-media.dk-pair__media', it.bg, it.crop),
                it.cap && para('p.dk-pair__cap', it.cap)))));

        case 'd-gallery':
          return make('',
            head(),
            h('ul.dk-gallery', { style: `--n:${s.items.length}` }, s.items.map((it, i) => h('li', null,
              media(it.src, it.alt, 'figure.dk-media', it.bg, it.crop),
              h('p', null, h('span', null, pad(i + 1)), it.cap)))));

        // big pills: improvements, principles
        case 'd-chips':
          return make(s.src ? '.has-media' : '',
            h('div.dk-chips__wrap', null,
              h('div', null,
                s.kicker && h('p.dk-kicker', null, s.kicker),
                title(),
                h('ul.dk-chips', null, s.items.map((t) => h('li', null, t))),
                s.text && para('p.dk-body.dk-chips__text', s.text)),
              pic(s, 'figure.dk-media.dk-chips__media')));

        // colour swatches, the display face and the parts it is built from
        case 'd-system':
          return make('',
            head(),
            h('div.dk-sys', null,
              h('ul.dk-sys__colors', null, s.colors.map((c2) => h(`li${contrast(c2.hex, readableOn(c2.hex)) < 4.5 ? '.is-low' : ''}`, { style: `--c:${c2.hex};--on:${readableOn(c2.hex)}` },
                h('strong', null, c2.name), h('small', null, c2.hex.toUpperCase())))),
              h('div.dk-sys__type', null,
                h('span.dk-sys__aa.dk-display', { 'aria-hidden': 'true' }, 'Aa'),
                h('strong', null, brand.fontName || ''))),
            s.parts && h('div.dk-sys__parts', null, h('p.dk-kicker', null, 'Components'), tags(s.parts)));

        // introducing the product's AI: its own mark, who it is, three traits, and its first screen
        case 'd-ai':
          return make('',
            h('div.dk-ai', null,
              h('div.dk-ai__side', null,
                s.logo && h('img.dk-ai__logo', { src: s.logo, alt: `${s.label} logo`, decoding: 'async' }),
                s.kicker && h('p.dk-kicker', null, s.kicker),
                title(),
                tags(s.traits.map((tr) => tr.t))),
              media(s.src, s.alt, 'figure.dk-media.dk-ai__media', s.bg)));

        // the AI's mark, full screen: it builds itself part by part, three short
        // callouts explain the parts, the name and its meaning sit underneath
        case 'd-logo': {
          const stage = h('div.dk-logo__mark', { role: 'img', 'aria-label': `${s.name} logo` });
          fetch(s.logo).then((r) => r.text()).then((svg) => {
            stage.innerHTML = svg;
            const el = stage.querySelector('svg');
            el.removeAttribute('width');
            el.removeAttribute('height');
            [...el.children].filter((c) => c.tagName !== 'defs' && c.tagName !== 'clipPath')
              .forEach((c, i) => { c.classList.add('dk-logo__part'); c.style.setProperty('--i', i); });
          }).catch(() => stage.append(h('img', { src: s.logo, alt: '' })));
          const [c1, c2, c3] = s.callouts;
          return make('',
            h('div.dk-logo', null,
              h('p.dk-logo__call.is-1', null, c1),
              h('p.dk-logo__call.is-2', null, c2),
              h('div.dk-logo__centre', null,
                h('span.dk-logo__rings', { 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
                stage),
              h('p.dk-logo__call.is-3', null, c3),
              h('div.dk-logo__name', null,
                h('p.dk-kicker', null, s.kind),
                h('h2.dk-display.dk-logo__title', null, s.name),
                h('p.dk-logo__meaning', null, s.meaning))));
        }

        // the five things a case has to get right, as tabs: point at one to open it
        case 'd-frame':
          return make('',
            h('div.dk-frame', null,
              h('div.dk-frame__side', null,
                s.kicker && h('p.dk-kicker', null, s.kicker),
                title(),
                h('div.dk-frame__tabs', { role: 'tablist', 'aria-orientation': 'vertical', 'aria-label': s.kicker || 'Framework' },
                  s.items.map((it, i) => h(`button.dk-frame__tab${i ? '' : '.is-on'}`, {
                    type: 'button', role: 'tab', id: `fr-${panels.length}-${i}`, 'aria-selected': String(!i), tabindex: i ? '-1' : '0',
                  }, h('span', null, pad(i + 1)), h('strong', null, it.t))))),
              h('div.dk-frame__panels', null, s.items.map((it, i) => h(`div.dk-frame__panel${i ? '' : '.is-on'}`, {
                role: 'tabpanel', 'aria-labelledby': `fr-${panels.length}-${i}`, hidden: i ? '' : null,
              },
                h('span.dk-frame__n.dk-display', { 'aria-hidden': 'true' }, pad(i + 1)),
                h('p.dk-frame__t', null, it.t),
                para('p.dk-frame__lead', it.lead))))));

        case 'd-quote':
        default:
          return make(s.src ? '.has-media' : '',
            h('div.dk-quote__wrap', null,
              h('div.dk-quote__text', null,
                s.kicker && h('p.dk-kicker', null, s.kicker),
                display(`p.dk-quote${s.serif ? '.is-serif' : ''}`, s.text),
                s.by && h('p.dk-quote__by', null, s.by),
                s.points && h('ul.dk-quote__points', null, s.points.slice(0, 2).map((t) => h('li', null, t)))),
              pic(s, 'figure.dk-media.dk-quote__media')));
      }
    }

    // Pro_Team's crystal: glass prisms radiating from one point, with a star flare
    function crystalArt() {
      const el = h('span.dk-crystal', { 'aria-hidden': 'true' });
      const prisms = [0, 28, 61, 95, 128, 162, 197, 230, 262, 300, 333].map((a, i) => {
        const len = 150 + ((i * 47) % 90);
        return `<g transform="rotate(${a})"><rect x="-13" y="${-len}" width="26" height="${len}" rx="6" fill="url(#cg)" stroke="rgba(255,255,255,.55)" stroke-width="1"/><rect x="-3" y="${-len + 8}" width="4" height="${len - 30}" rx="2" fill="rgba(255,255,255,.5)"/></g>`;
      }).join('');
      el.innerHTML = `<svg viewBox="-260 -260 520 520"><defs><linearGradient id="cg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9fff6" stop-opacity=".9"/><stop offset=".45" stop-color="#9fe3c8" stop-opacity=".55"/><stop offset="1" stop-color="#3f8f7a" stop-opacity=".35"/></linearGradient></defs><g class="dk-crystal__body">${prisms}<circle r="16" fill="#f2fffa"/></g></svg><i class="dk-crystal__flare"></i>`;
      return el;
    }

    function renderSection(s) {
      if (s.type.startsWith('d-')) return deck(s);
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
                  h('span.hz-persona__avatar', { 'aria-hidden': 'true' }, face(s.person.name)),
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
        p.concept && h('p.hz-concept', null, h('i', { 'aria-hidden': 'true' }), 'Concept project'),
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
        h('img', { src: p.images.hero, alt: p.images.heroAlt || `${p.title} home screen on a laptop`, decoding: 'async',
          style: p.images.heroFit ? `object-fit:${p.images.heroFit}` : null })));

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

    // 9 · Next project: just its tile. Keep scrolling and it opens.
    const nextLink = h('a.hz-next__tile', { href: projectUrl(next), 'aria-label': `Next project: ${next.title}` },
      h('img', { src: next.cover || next.images?.hero, alt: '', decoding: 'async' }),
      h('span.hz-next__fill', { 'aria-hidden': 'true' }));
    panel('hz-next', `Next project: ${next.title}`, nextLink);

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
    // a short runway after the last slide: scrolling through it fills the next tile, then opens it
    const runway = h('div.hz-runway', { 'aria-hidden': 'true' });
    main.classList.add('cs--horizontal');
    main.append(section, runway);
    // armed only once the visitor has travelled most of the way through this case study,
    // so a fresh page (whose track has not been measured yet) never jumps on by itself
    // a reload starts at the top rather than at a restored position past the runway
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    let leaving = false;
    let armed = false;
    addEventListener('scroll', () => {
      const r = runway.getBoundingClientRect();
      const t = Math.min(1, Math.max(0, (innerHeight - r.top) / r.height));
      if (!armed && section.offsetHeight > innerHeight * 2 && -section.getBoundingClientRect().top > section.offsetHeight * 0.6) armed = true;
      nextLink.style.setProperty('--go', armed ? t.toFixed(3) : 0);
      if (armed && t >= 0.98 && !leaving) {
        leaving = true;
        nextLink.click();
      }
    }, { passive: true });

    // ---------- Scroll → sideways ----------
    const mq = matchMedia('(max-width: 820px)');
    let max = 0;
    let x = 0;
    // wordmarks fill their frame's width exactly
    function fit() {
      for (const el of track.querySelectorAll('[data-fit]')) {
        el.style.fontSize = '100px';
        const room = el.parentElement.clientWidth - parseFloat(getComputedStyle(el.parentElement).paddingLeft) * 2;
        // a tall, condensed face could outgrow the frame: keep it to ~60% of the height
        const tall = el.parentElement.clientHeight * 0.6 / 0.9;
        el.style.fontSize = `${Math.min((100 * room) / el.offsetWidth, tall || Infinity)}px`;
      }
      // a long title word could outgrow its column: step it down
      titleEl.style.fontSize = '';
      let size = parseFloat(getComputedStyle(titleEl).fontSize);
      for (let i = 0; i < 12 && titleEl.scrollWidth > titleEl.clientWidth + 1; i++) {
        size *= 0.92;
        titleEl.style.fontSize = `${size}px`;
      }
    }
    function layout() {
      fit();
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
    // the brand face arrives after first paint
    document.fonts?.ready.then(layout);
    document.fonts?.addEventListener('loadingdone', layout);
    layout();
    requestAnimationFrame(frame);

    // Panels reveal as they slide into view (or scroll up on phones)
    const hio = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); countStats(e.target); hio.unobserve(e.target); }
    }, { threshold: 0.15 });
    panels.forEach((el) => hio.observe(el));

    // ---------- Interactions that explain the work ----------
    // 1 · Big numbers count up when their slide arrives
    function countStats(el) {
      if (reduceMotion) return;
      for (const n of el.querySelectorAll('.dk-stats__n')) {
        const node = [...n.childNodes].find((c) => c.nodeType === 3 && /\d/.test(c.textContent));
        const m = node?.textContent.match(/^(\D*)([\d.,]+)(.*)$/);
        if (!m) continue;
        const end = parseFloat(m[2].replace(/,/g, ''));
        const decimals = (m[2].split('.')[1] || '').length;
        const start = performance.now();
        const tick = (now) => {
          const t = Math.min(1, (now - start) / 1400);
          const v = end * (1 - Math.pow(1 - t, 3));
          node.textContent = m[1] + v.toLocaleString('en', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + m[3];
          if (t < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
    }

    // 2b · The framework slide: point at, click or arrow through the five tabs
    for (const fr of track.querySelectorAll('.dk-frame')) {
      const tabs = [...fr.querySelectorAll('.dk-frame__tab')];
      const boxes = [...fr.querySelectorAll('.dk-frame__panel')];
      const open = (k, focus) => {
        tabs.forEach((t, j) => {
          const on = j === k;
          t.classList.toggle('is-on', on);
          t.setAttribute('aria-selected', String(on));
          t.tabIndex = on ? 0 : -1;
          boxes[j].classList.toggle('is-on', on);
          boxes[j].hidden = !on;
        });
        if (focus) tabs[k].focus();
      };
      tabs.forEach((t, k) => {
        t.addEventListener('click', () => open(k));
        t.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') open(k); });
        t.addEventListener('keydown', (e) => {
          const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
          if (!step) return;
          e.preventDefault();
          open((k + step + tabs.length) % tabs.length, true);
        });
      });
    }

    // 2c · Themed decks: each slide knows where the pointer is (lights, flares and crystals follow it)
    if (p.deck && !reduceMotion) {
      track.addEventListener('pointermove', (e) => {
        const el = e.target.closest('.dk');
        if (!el) return;
        const r = el.getBoundingClientRect();
        el.style.setProperty('--px', ((e.clientX - r.left) / r.width).toFixed(3));
        el.style.setProperty('--py', ((e.clientY - r.top) / r.height).toFixed(3));
      }, { passive: true });
    }

    // 3 · Any screen opens full size, with what it shows written beneath it
    const box = h('div.cs-zoom', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Screen, full size', hidden: '' },
      h('button.cs-zoom__close', { type: 'button', 'aria-label': 'Close' }, '×'),
      h('figure.cs-zoom__fig', null, h('img', { alt: '' }), h('figcaption')));
    document.body.append(box);
    const boxImg = box.querySelector('img');
    const boxCap = box.querySelector('figcaption');
    let lastFocus = null;
    const closeBox = () => {
      box.classList.remove('is-open');
      setTimeout(() => { box.hidden = true; }, 350);
      lastFocus?.focus();
    };
    box.addEventListener('click', (e) => { if (e.target !== boxImg) closeBox(); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && !box.hidden) closeBox(); });
    for (const fig of track.querySelectorAll('.dk-media, .hz-media')) {
      const img = fig.querySelector('img');
      if (!img) continue;
      fig.classList.add('is-zoomable');
      fig.tabIndex = 0;
      fig.setAttribute('role', 'button');
      fig.setAttribute('aria-label', `View full size: ${img.alt || 'screen'}`);
      const show = () => {
        lastFocus = fig;
        boxImg.src = img.currentSrc || img.src;
        boxImg.alt = img.alt;
        boxCap.textContent = img.alt;
        box.hidden = false;
        requestAnimationFrame(() => box.classList.add('is-open'));
        box.querySelector('.cs-zoom__close').focus();
      };
      fig.addEventListener('click', show);
      fig.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(); } });
      // a gentle tilt toward the pointer
      fig.addEventListener('pointermove', (e) => {
        const r = fig.getBoundingClientRect();
        fig.style.setProperty('--tx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
        fig.style.setProperty('--ty', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
      });
      fig.addEventListener('pointerleave', () => { fig.style.setProperty('--tx', 0); fig.style.setProperty('--ty', 0); });
    }

    // 4 · Arrow keys step from slide to slide
    addEventListener('keydown', (e) => {
      if (!box.hidden || mq.matches || !/^Arrow(Left|Right)$/.test(e.key)) return;
      if (e.target.closest('input, textarea')) return;
      e.preventDefault();
      const step = window.innerWidth * (e.key === 'ArrowRight' ? 1 : -1);
      window.scrollBy({ top: step * 0.9, behavior: reduceMotion ? 'auto' : 'smooth' });
    });

    // 5 · A first-time hint that fades once you start moving
    const hint = h('p.cs-hint', { 'aria-hidden': 'true' }, 'Scroll to travel · click any screen to zoom · ← → keys');
    section.append(hint);
    addEventListener('scroll', () => { if (scrollY > 200) hint.classList.add('is-gone'); }, { passive: true });
  }

  // Case studies use the light bento layout (js/case.js); set BENTO to false to bring
  // back the sideways slide decks
  const BENTO = true;
  if (p.layout === 'horizontal' && BENTO && window.GGCase) {
    main.className = 'cs';
    main.removeAttribute('style');
    const face = (name) => {
      const k = [...name].reduce((a, ch) => a + ch.charCodeAt(0), 0);
      return h('img', { src: `https://randomuser.me/api/portraits/${k % 2 ? 'women' : 'men'}/${(k * 7) % 90}.jpg`, alt: '', loading: 'lazy', decoding: 'async' });
    };
    GGCase.render({ p, index, list, main, h, face });
  } else if (p.layout === 'horizontal') {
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
