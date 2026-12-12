/* 360° Value Navigator: a case study of its own, built like the AI Atlas one
 * (js/atlas-case.js, css/atlas-case.css) in the project's own blue: Nova blue on deep
 * navy, around white product screens, with periwinkle and signal coral.
 *
 *   1 · An opening stage: navy into electric blue, the N mark with "360°VN" beneath
 *   2 · The prototype film (js/case-film.js): the whole flow in one take
 *   3 · Intro
 *   4 · Brand expression: construction, the app icon, type, the short name, palette, tab
 *   5 · Web platform: the core screen on a monitor, attrition analytics on a laptop
 *   6 · Product screens: engagement, a region, headcount, the report builder, two phones
 *   7 · Live features, each box playing
 *   8 · App: three phone screens
 *   9 · Impact: a blue sun over the horizon, and the iF Design Award
 *
 * Every screen is built here in HTML and SVG with demo data. Called from project.js
 * when a project sets `render: 'ValueCase'`.
 */
window.ValueCase = {
  render({ p, index, list, main }) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const V = 'assets/projects/value/';
    main.className = 'cs ax vn';
    main.removeAttribute('style');
    window.Space?.pause?.(true);
    document.body.classList.add('ax-reading', 'vn-reading');

    const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
    const section = (cls, html) => { const s = el(`<section class="ax-sec ${cls}">${html}</section>`); main.append(s); return s; };
    const TABS = [['brand', 'Brand Expression'], ['platform', 'Web Platform'], ['screens', 'Screens'], ['features', 'Live Features'], ['app', 'App'], ['impact', 'Impact']];
    const tabs = (on) => `<nav class="ax-tabs" aria-label="Case sections">${TABS.map(([id, t]) => `<a href="#vn-${id}"${id === on ? ' class="is-on" aria-current="true"' : ''}>${t}</a>`).join('')}</nav>`;
    const head = (id, title, lead, mute) => `<header class="ax-head rv"><div><h2 class="ax-h2">${title}</h2><p class="ax-lead">${lead} <span>${mute}</span></p></div>${tabs(id)}</header>`;

    // ---------- Icons, tiles and charts ----------
    const icon = (name) => ({
      grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
      people: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M16 4.5a3.5 3.5 0 0 1 0 7M21 20c0-3-1.7-5.2-4-5.8"/>',
      chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
      doc: '<path d="M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6"/>',
      ring: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 8 8"/>',
      spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
      cal: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>',
      bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0"/>',
      send: '<path d="M4 12 20 4l-6 16-3-7z"/>',
      plus: '<path d="M12 5v14M5 12h14"/>',
      home: '<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
      gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
      check: '<path d="M5 12.5 10 17l9-10"/>',
      pen: '<path d="M4 20l4-1 11-11-3-3L5 16zM14 6l3 3"/>',
      search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
      brush: '<path d="M14 4l6 6-8 8H6v-6zM4 20c2 0 3-1 3-3"/>',
      arrow: '<path d="M7 17 17 7M8 7h9v9"/>',
    }[name]);
    const ico = (name) => `<svg class="ax-ico" viewBox="0 0 24 24" aria-hidden="true">${icon(name)}</svg>`;
    // a small square app tile with a soft shadow, as set into the opening sentence
    const tile = (name, c) => `<span class="vn-tile" style="--c:${c}">${ico(name)}</span>`;
    const ring = (v, label, cls = '') => `<div class="ax-ring ${cls}" style="--v:${v}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="t" cx="60" cy="60" r="50"/><circle class="f" cx="60" cy="60" r="50" pathLength="100"/></svg><b>${v}%</b>${label ? `<small>${label}</small>` : ''}</div>`;
    const delta = (t, good) => `<span class="ax-delta ${good ? 'up' : 'down'}">${t}</span>`;
    function bars(vals, { W = 300, H = 110, hi } = {}) {
      const m = Math.max(...vals.map(Math.abs));
      const bw = W / vals.length;
      return `<svg class="ax-bars" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${vals.map((v, i) => {
        const hh = Math.abs(v) / m * (H - 8);
        return `<rect class="${i === hi ? 'hi' : ''}" x="${(i * bw + bw * 0.16).toFixed(1)}" y="${(H - hh).toFixed(1)}" width="${(bw * 0.68).toFixed(1)}" height="${hh.toFixed(1)}" rx="${Math.min(8, bw * 0.24).toFixed(1)}" style="--i:${i}"/>`;
      }).join('')}</svg>`;
    }
    function area(pts, W = 260, H = 70) {
      const lo = Math.min(...pts) * 0.97, hi = Math.max(...pts) * 1.02;
      const d = pts.map((v, i) => `${i ? 'L' : 'M'}${(i / (pts.length - 1) * W).toFixed(1)} ${(H - (v - lo) / (hi - lo) * H).toFixed(1)}`).join(' ');
      return `<svg class="ax-area" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="vn-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ax-blue)" stop-opacity=".35"/><stop offset="1" stop-color="var(--ax-blue)" stop-opacity="0"/></linearGradient></defs><path class="fill" d="${d} L${W} ${H} L0 ${H} Z" fill="url(#vn-area)"/><path class="line draw" d="${d}"/></svg>`;
    }
    // the headcount arc: a half ring of growth, as on the original overview
    const arc = () => `<svg class="vn-arc" viewBox="0 0 300 190" aria-hidden="true"><defs><linearGradient id="vn-arc-g" x1="0" x2="1"><stop offset="0" stop-color="#2f5bff"/><stop offset="1" stop-color="#cfd8ff"/></linearGradient></defs>
      <path class="t" d="M30 175 A120 120 0 0 1 270 175"/><path class="f draw" d="M30 175 A120 120 0 0 1 270 175" pathLength="1"/>
      <circle cx="150" cy="55" r="5" fill="#ff5a4e" stroke="#fff" stroke-width="2"/><text x="150" y="26">18.4K</text><text x="150" y="118" class="m">15.8K</text><text x="150" y="160" class="m">12.4K</text></svg>`;
    const donut = (parts) => {
      let acc = 0;
      const segs = parts.map(([v, c], i) => { const s = `<circle cx="60" cy="60" r="48" pathLength="100" stroke="${c}" stroke-dasharray="${(v - 1.5).toFixed(1)} ${(101.5 - v).toFixed(1)}" stroke-dashoffset="${-acc}" style="--i:${i}"/>`; acc += v; return s; });
      return `<svg class="vn-donut" viewBox="0 0 120 120" aria-hidden="true">${segs.join('')}</svg>`;
    };

    // ---------- UI: the web platform, in the manner of a calm SaaS dashboard ----------
    const REGIONS = [['APAC', 92, 'Strong pulse', ['Retention', 'Workload', 'Growth']], ['EMEA', 84, 'Strong pulse', ['Benefits', 'Managers', 'Balance']], ['Americas', 63, 'Watch list', ['Workload', 'Pay', 'Growth']], ['India', 81, 'Strong pulse', ['Learning', 'Managers', 'Balance']]];
    // the sidebar: the workspace, the sections, the person; `active` names the page that is open
    function side(active) {
      const nav = (items) => items.map(([i, t]) => `<span class="${t === active ? 'is-on' : ''}">${ico(i)}${t}</span>`).join('');
      return `<aside class="vn-ui__side">
          <div class="vn-ui__brand"><img src="${V}mark-white.svg" alt=""><b>Value Navigator</b></div>
          <div class="vn-ui__ws">${ico('grid')}<div><b>Enterprise</b><small>4 regions</small></div></div>
          <nav>${nav([['home', 'Overview'], ['cal', 'Reviews'], ['chart', 'Analytics'], ['bell', 'Alerts']])}
            <p>Workforce</p>${nav([['people', 'Headcount'], ['ring', 'Attrition'], ['spark', 'Engagement']])}
            <p>AI tools</p>${nav([['spark', 'Ask Nova'], ['doc', 'Report builder']])}</nav>
          <i></i><div class="vn-ui__me"><span>PR</span><div><b>Priya Rao</b><small>People partner</small></div></div>
        </aside>`;
    }
    function dashboard() {
      return `<div class="vn-ui">${side('Overview')}
        <div class="vn-ui__main">
          <p class="vn-ui__crumb">${ico('home')} Overview</p>
          <div class="vn-ui__top"><div><h4>Good morning, Priya!</h4><p>Headcount, attrition, utilisation and engagement across every region in one place.</p></div>
            <span class="vn-ui__btn">${ico('spark')} Ask Nova</span><span class="vn-ui__btn">${ico('doc')} Export</span><span class="vn-ui__btn is-dark">${ico('plus')} New report</span></div>
          <div class="vn-ui__kpis">
            <div class="vn-ui__kpi"><p>${ico('people')} Headcount</p><strong>18.4K</strong><small>+612 open roles</small></div>
            <div class="vn-ui__kpi"><p>${ico('ring')} Attrition</p><strong>11.2%</strong><small class="bad">+1.4 pts APAC</small></div>
            <div class="vn-ui__kpi"><p>${ico('chart')} Utilisation</p><strong>84%</strong><small class="good">+3% from last month</small></div>
            <div class="vn-ui__kpi"><p>${ico('spark')} Engagement</p><strong>81</strong><small class="good">+4 from last pulse</small></div>
          </div>
          <div class="vn-ui__acts">
            ${[['ring', '#2f5bff', 'Attrition deep dive', 'Regions, teams and the reasons people leave.'], ['spark', '#ff5a4e', 'Engagement pulse', 'Scores by team and question, every month.'], ['doc', '#7f9bff', 'Report builder', 'Nova drafts the charts; you place them.']].map(([i, c, t, d]) => `<div class="vn-ui__act"><div class="vn-ui__actart">${tile(i, c)}</div><b>${t}</b><small>${d}</small></div>`).join('')}
          </div>
          <div class="vn-ui__lists">
            <div class="vn-ui__list"><div class="vn-ui__lh"><b>Regions</b><a>View all</a></div>
              ${REGIONS.slice(0, 3).map(([r, v, n]) => `<div class="vn-ui__row">${ring(v, '', 'vn-ring--s')}<div><b>${r}</b><small>${n} · engagement</small></div><em>${v}%</em></div>`).join('')}</div>
            <div class="vn-ui__list"><div class="vn-ui__lh"><b>Upcoming reviews</b><a>View all</a></div>
              ${[['09:30', 'APAC people review', 'Attrition pack'], ['13:00', 'Quarterly business review', 'Board pack'], ['16:15', 'EMEA pulse read-out', 'Engagement']].map(([t, a, b]) => `<div class="vn-ui__row"><span class="vn-ui__time">${t}</span><div><b>${a}</b><small>${b}</small></div><span class="vn-ui__chip">Today</span></div>`).join('')}</div>
          </div>
        </div>
      </div>`;
    }

    // phone screens
    const phone = (inner) => `<div class="ax-phone"><div class="ax-phone__screen"><div class="ax-phone__bar"><b>9:41</b><i></i><span>●●● ▮</span></div>${inner}</div></div>`;
    const overviewPhone = () => phone(`<div class="ax-app vn-app">
      <div class="ax-app__hi"><div><b>Overview</b><small>Every region, this month</small></div><span class="vn-app__sel">This month ⌄</span></div>
      <div class="vn-app__seg"><span>Week</span><b>Month</b><span>Year</span></div>
      <div class="vn-app__grid">${[['people', 'Headcount', '18.4K', '+612'], ['ring', 'Attrition', '11.2%', '+1.4'], ['chart', 'Utilisation', '84%', '+3%'], ['spark', 'Engagement', '81', '+4']].map(([i, t, v, d]) => `<div>${ico(i)}<small>${t}</small><b>${v}</b><em>${d}</em></div>`).join('')}</div>
      <div class="vn-app__next"><div><small><i></i> Up next · in 25 min</small><b>APAC people review</b><small>Attrition pack</small></div><span>Join</span></div>
      <nav class="vn-app__dock"><b>${ico('home')}</b><span>${ico('cal')}</span><span>${ico('plus')}</span><span>${ico('chart')}</span><span>${ico('spark')}</span></nav></div>`);
    const askPhone = () => phone(`<div class="ax-app vn-app">
      <div class="ax-app__hi"><span class="ax-app__back">←</span><b>Ask Nova</b><span></span></div>
      <p class="ax-bubble me">Why is APAC attrition up this quarter?</p>
      <div class="ax-bubble ai"><p>Most of the <b>+1.4 pts</b> comes from two engineering teams in Singapore after a pay review.</p>${bars([0.6, 0.5, 0.2, 0.1, 1.4], { W: 200, H: 64, hi: 4 })}<div class="vn-src"><span>HRIS</span><span>Pulse</span><span>Exit survey</span></div></div>
      <div class="ax-app__sugg"><span>Show by team</span><span>Compare to Q2</span></div>
      <div class="ax-app__input"><span>Ask a follow-up…</span><b>${ico('send')}</b></div></div>`);
    const regionPhone = () => phone(`<div class="ax-app vn-app">
      <div class="ax-app__hi"><span class="ax-app__back">←</span><b>APAC</b><span>${ico('bell')}</span></div>
      <div class="vn-app__ring">${ring(92, 'strong pulse')}</div>
      <ul class="vn-app__ticks">${['Retention', 'Workload', 'Growth'].map((t) => `<li>${ico('check')}${t}</li>`).join('')}</ul>
      <div class="ax-app__card"><div><b>Attrition</b><small>Two teams in Singapore</small></div>${delta('+1.4 pts', false)}</div>
      <div class="ax-app__card"><div><b>Open roles</b><small>Hiring in 4 functions</small></div>${delta('212', true)}</div>
      <button class="ax-btn" tabindex="-1">Add to board pack</button></div>`);

    // ---------- More screens: the rest of the platform, in the same shell ----------
    const vnShell = (active, crumb, title, sub, actions, body) => `<div class="vn-ui sc-ui">${side(active)}
        <div class="vn-ui__main"><p class="vn-ui__crumb">${ico('home')} ${crumb}</p>
          <div class="vn-ui__top"><div><h4>${title}</h4><p>${sub}</p></div>${actions}</div>${body}</div></div>`;
    const btn = (i, t, dark) => `<span class="vn-ui__btn${dark ? ' is-dark' : ''}">${ico(i)} ${t}</span>`;
    const chips = (on, items) => `<div class="sc-chips">${items.map((t) => (t === '|' ? '<i></i>' : `<span class="${on.includes(t) ? 'is-on' : ''}">${t}</span>`)).join('')}</div>`;
    const kpis = (items) => `<div class="vn-ui__kpis">${items.map(([i, t, v, d, k]) => `<div class="vn-ui__kpi"><p>${ico(i)} ${t}</p><strong>${v}</strong><small class="${k}">${d}</small></div>`).join('')}</div>`;
    const hbars = (rows) => rows.map(([t, v, label]) => `<div class="sc-hb"><span>${t}</span><i><b style="--v:${v}%"></b></i><em>${label}</em></div>`).join('');
    const table = (cols, head, rows) => `<div class="sc-table" style="--tc:${cols}"><div class="sc-tr h">${head.map((t) => `<span>${t}</span>`).join('')}</div>${rows.map((r) => `<div class="sc-tr">${r.map((c) => `<span>${c}</span>`).join('')}</div>`).join('')}</div>`;
    const pill = (t, k = '') => `<b class="sc-pill ${k}">${t}</b>`;
    const heatmap = (rows, cols, seed) => `<div class="sc-heat" style="--n:${cols.length}"><span></span>${cols.map((c) => `<span>${c}</span>`).join('')}${rows.map((r, i) => `<span>${r}</span>${cols.map((_, j) => `<i style="--v:${(0.25 + ((i * 5 + j * 3 + seed) % 8) / 10).toFixed(2)}"></i>`).join('')}`).join('')}</div>`;

    const engagementScreen = () => vnShell('Engagement', 'Engagement', 'Engagement pulse', 'September pulse · 36,510 responses across every region.', btn('spark', 'Ask Nova') + btn('doc', 'Export', true), `
      ${kpis([['spark', 'Pulse score', '81', '+4 from last pulse', 'good'], ['people', 'Response rate', '72%', '+6% from last pulse', 'good'], ['ring', 'eNPS', '+24', '-2 from last pulse', 'bad'], ['doc', 'Comments', '3,650', '+410 this pulse', 'good']])}
      <div class="sc-row" style="--cols:1.7fr 1fr">
        <div class="sc-card"><h5>Score by team and question <small>0–100</small></h5>${heatmap(['Engineering', 'Sales', 'Operations', 'Finance', 'People', 'Product'], ['Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6', 'Q7', 'Q8'], 2)}</div>
        <div class="sc-card"><h5>Pulse over time <small>12 months</small></h5>${area([72, 74, 73, 76, 75, 78, 77, 79, 78, 80, 79, 81])}
          <h5 class="sc-sub">What people wrote about</h5><div class="sc-chips"><span class="is-on">Managers</span><span>Workload</span><span>Pay</span><span>Growth</span><span>Hybrid</span></div></div>
      </div>
      <div class="sc-row" style="--cols:1.4fr 1fr">
        <div class="sc-card"><h5>Lowest scoring questions <small>all teams</small></h5>${table('2fr .6fr .7fr', ['Question', 'Score', 'Change'], [['I can see a path to grow here', '64', pill('-3', 'bad')], ['My workload is manageable', '68', pill('-2', 'warn')], ['I am paid fairly for my role', '70', pill('+1')]])}</div>
        <div class="sc-card"><h5>Response rate <small>by region</small></h5>${hbars([['APAC', 84, '78%'], ['EMEA', 74, '71%'], ['India', 70, '69%'], ['Americas', 62, '64%']])}</div>
      </div>`);

    const headcountScreen = () => vnShell('Headcount', 'Headcount', 'Headcount and hiring', '18.4K people · 612 open roles in four regions.', btn('spark', 'Ask Nova') + btn('plus', 'New role', true), `
      <div class="sc-row" style="--cols:1fr 1fr 1.1fr">
        <div class="sc-card"><h5>By function <small>people</small></h5>${hbars([['Engineering', 92, '5,940'], ['Operations', 74, '4,410'], ['Sales', 52, '3,180'], ['Product', 34, '1,920'], ['Finance', 24, '1,380'], ['People', 20, '1,170']])}</div>
        <div class="sc-card"><h5>Hiring funnel <small>this quarter</small></h5><div class="sc-funnel">${[['Applied', '4,820', 100], ['Screened', '1,240', 78], ['Interviewed', '410', 58], ['Offers', '148', 40], ['Hired', '96', 30]].map(([t, v, w], i) => `<div style="--w:${w}%;--o:${1 - i * 0.14}"><span>${t}</span><b>${v}</b></div>`).join('')}</div></div>
        <div class="sc-card"><h5>Open roles <small>612</small></h5>${table('1.4fr .8fr .8fr', ['Role', 'Region', 'Stage'], [['Data engineer', 'APAC', pill('Offer')], ['Account lead', 'EMEA', pill('Interview', 'warn')], ['People partner', 'India', pill('Screen', 'warn')], ['Product designer', 'APAC', pill('Offer')], ['Analyst', 'Americas', pill('Paused', 'bad')]])}</div>
      </div>
      ${kpis([['people', 'Headcount', '18.4K', '+3.4% this year', 'good'], ['cal', 'Time to hire', '34 days', '-5 days', 'good'], ['doc', 'Offer accept', '86%', '+4%', 'good'], ['ring', 'Internal moves', '212', '+18', 'good']])}
      <div class="sc-card"><h5>Headcount over time <small>FY23 → FY26</small></h5>${area([12.4, 13.1, 13.8, 14.6, 15.2, 15.8, 16.4, 17.1, 17.6, 18.0, 18.2, 18.4], 600, 60)}</div>`);

    const reportScreen = () => vnShell('Report builder', 'Report builder', 'Q3 people pack', 'Draft · last edited by Nova 2 minutes ago.', btn('spark', 'Ask Nova') + btn('send', 'Share', true), `
      ${chips(['Board'], ['Board', 'Regional', 'Monthly', '|', 'Text', 'Chart', 'Table', 'Note'])}
      <div class="sc-row" style="--cols:2fr 1fr">
        <div class="sc-page"><p class="sc-page__k">Q3 2026 · People pack</p><h3>Attrition is up in APAC, and two teams explain it</h3>
          <div class="sc-row" style="--cols:1fr 1fr"><div class="sc-card"><h5>Attrition by quarter</h5>${bars([8, 9, 8.5, 10, 11.2], { W: 220, H: 80, hi: 4 })}</div><div class="sc-card"><h5>APAC pulse</h5>${ring(92, 'strong pulse')}</div></div>
          <p class="sc-lines"><i></i><i></i><i style="width:62%"></i></p>
          <div class="sc-row" style="--cols:1fr 1fr"><div class="sc-card"><h5>Headcount by function</h5>${hbars([['Engineering', 92, '5.9k'], ['Operations', 74, '4.4k'], ['Sales', 52, '3.2k']])}</div><div class="sc-card"><h5>Engagement</h5>${area([72, 74, 73, 76, 75, 78, 77, 79, 81], 260, 60)}</div></div>
          <p class="sc-lines"><i></i><i style="width:80%"></i></p></div>
        <div class="sc-card"><h5><span>${ico('spark')} Nova suggests</span><small>4</small></h5>${[['chart', '#2f5bff', 'Headcount by function'], ['ring', '#ff5a4e', 'Attrition drivers'], ['spark', '#7f9bff', 'Engagement heatmap'], ['doc', '#2f5bff', 'A summary for the board']].map(([i, c, t]) => `<div class="sc-sugg">${tile(i, c)}<span>${t}</span><b>Add</b></div>`).join('')}</div>
      </div>`);

    const regionScreen = () => vnShell('Attrition', 'Regions · APAC', 'APAC', 'Engagement 92 · strong pulse · 4,120 people in six countries.', btn('spark', 'Ask Nova') + btn('doc', 'Add to pack', true), `
      <div class="sc-row" style="--cols:.9fr 1.3fr 1.4fr">
        <div class="sc-card sc-centre">${ring(92, 'strong pulse')}<div class="sc-chips"><span>Retention</span><span>Workload</span><span>Growth</span></div></div>
        <div class="sc-card"><h5>Why attrition rose 1.4 pts <small>vs Q2</small></h5>${bars([0.6, 0.5, 0.2, 0.1, 1.4], { W: 300, H: 110, hi: 4 })}<p class="ax-bars__lbl"><span>Pay</span><span>Workload</span><span>Managers</span><span>Moves</span><span>Total</span></p></div>
        <div class="sc-card"><h5>Teams to watch <small>attrition</small></h5>${table('1.5fr .8fr .8fr', ['Team', 'Rate', 'Change'], [['Singapore · Platform', '18%', pill('+4.2', 'bad')], ['Singapore · Data', '15%', pill('+3.1', 'bad')], ['Sydney · Sales', '11%', pill('+0.8', 'warn')], ['Tokyo · Ops', '7%', pill('-0.6')]])}</div>
      </div>
      ${kpis([['people', 'People', '4,120', '+186 this year', 'good'], ['ring', 'Attrition', '12.6%', '+1.4 pts', 'bad'], ['chart', 'Utilisation', '86%', '+2%', 'good'], ['cal', 'Open roles', '212', '+24', 'good']])}
      <div class="sc-row" style="--cols:1.4fr 1fr">
        <div class="sc-card"><h5>Attrition, APAC <small>12 months</small></h5>${area([10.2, 10.4, 10.1, 10.6, 10.9, 11.0, 11.2, 11.6, 11.9, 12.1, 12.4, 12.6], 400, 60)}</div>
        <div class="sc-card"><h5>By country <small>attrition</small></h5>${hbars([['Singapore', 88, '16%'], ['Australia', 58, '11%'], ['Japan', 40, '8%'], ['Korea', 34, '7%']])}</div>
      </div>`);

    const alertsPhoneVn = () => phone(`<div class="ax-app vn-app">
      <div class="ax-app__hi"><div><b>Alerts</b><small>Today</small></div><span class="vn-app__sel">All ⌄</span></div>
      ${[['warn', 'APAC attrition above target', '09:12'], ['ok', 'EMEA pulse closed: 81', '08:40'], ['warn', 'Two teams at risk in Singapore', '07:55'], ['ok', 'Board pack ready for Q3', 'Yesterday'], ['warn', 'Utilisation over 90% in Ops', 'Yesterday']].map(([k, t, h]) => `<div class="ax-app__card"><div><b><span class="ax-dot ${k}"></span> ${t}</b><small>${h}</small></div></div>`).join('')}
      <button class="ax-btn" tabindex="-1">Mark all as read</button></div>`);
    const packPhone = () => phone(`<div class="ax-app vn-app">
      <div class="ax-app__hi"><span class="ax-app__back">←</span><b>Board pack · Q3</b><span>${ico('send')}</span></div>
      <div class="ax-app__card"><div><b>Attrition is up in APAC</b><small>Two teams explain most of it</small></div>${delta('+1.4', false)}</div>
      <div class="ax-app__chart">${bars([8, 9, 8.5, 10, 11.2], { W: 220, H: 70, hi: 4 })}</div>
      <div class="vn-app__ring">${ring(92, 'APAC pulse')}</div>
      <button class="ax-btn" tabindex="-1">${ico('send')} Share with the board</button></div>`);

    // =================================================================================
    // 1 · Opening: deep navy deepening into electric blue, the N in pale light and "360°VN" beneath
    section('ax-hero', `
      <div class="ax-stage vn-stage">
        <p class="ax-stage__bar"><span>iF Design Award · ${p.year}</span><span>360° Value Navigator</span><span>designer — Gurwaansh Grover</span></p>
        <h1 class="ax-lockup vn-lockup-h"><img src="${V}mark-pale.svg" alt=""><span>360°VN</span><span class="visually-hidden">360° Value Navigator</span></h1>
        <p class="ax-stage__tag">Every number, explained.</p>
      </div>
      <dl class="ax-meta rv">${[['Category', p.category], ['Role', p.role], ['Year', p.year], ['Team', p.team]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`);

    // 2 · The prototype film
    const film = section('ax-film', `
      <div class="ax-film__head rv"><p class="ax-kicker">Prototype</p><h2 class="ax-h2">The whole flow, <span>in one take</span></h2></div>
      <div class="ax-film__stage rv" tabindex="0" aria-label="Prototype film: 360° Value Navigator from the overview to a board pack on the phone. Space pauses or plays.">
        <div class="ax-film__world vn-world">
          <div class="ax-w vn-w--kpis" data-box="kpis">${[['people', 'Headcount', '18.4K', '+612 open roles', 'good'], ['ring', 'Attrition', '11.2%', '+1.4 pts APAC', 'bad'], ['chart', 'Utilisation', '84%', '+3% this month', 'good'], ['spark', 'Engagement', '81', '+4 this pulse', 'good']].map(([i, t, v, d, k], n) => `<div class="vn-ui__kpi${n === 1 ? ' is-attr' : ''}"><p>${ico(i)} ${t}</p><strong>${v}</strong><small class="${k}">${d}</small>${n === 1 ? `<button class="vn-why" tabindex="-1">Why? ${ico('spark')}</button>` : ''}</div>`).join('')}</div>
          <div class="ax-w vn-w--arc" data-box="arc"><div class="ax-ui__ch"><h5>Headcount growth</h5><span class="ax-ui__chip">FY23 → FY26</span></div>${arc()}</div>
          <div class="ax-w vn-w--regions" data-box="regions">${REGIONS.map(([r, v, n, t]) => `<div class="vn-region${r === 'APAC' ? ' is-apac' : ''}"><div class="vn-region__h"><b>${r}</b>${ico('arrow')}</div><small>Engagement · ${n}</small><div class="vn-region__b">${ring(v, n)}<ul>${t.map((x) => `<li>${ico('check')}${x}</li>`).join('')}</ul></div></div>`).join('')}</div>
          <div class="ax-w vn-w--nova" data-box="nova"><div class="ax-ui__ch"><h5>${ico('spark')} Ask Nova</h5><span class="ax-ui__chip">AI-powered</span></div>
            <div class="ax-chat"><div class="vn-nova__empty"><p>Good morning, Priya. <span>Ask about any region, team or number.</span></p><i>Why is APAC attrition up?</i><i>Draft the Q3 board pack</i><i>Where did engagement fall?</i></div><p class="ax-bubble me"><span class="ax-type"></span></p>
              <div class="ax-bubble ai"><i class="ax-dots"><b></b><b></b><b></b></i><p class="ax-stream"></p>${bars([0.6, 0.5, 0.2, 0.1, 1.4], { W: 360, H: 120, hi: 4 })}<p class="ax-bars__lbl"><span>Pay review</span><span>Workload</span><span>Managers</span><span>Relocation</span><span>Total</span></p><div class="vn-src"><span>HRIS</span><span>Pulse survey</span><span>Exit interviews</span></div></div></div>
            <div class="ax-app__input"><span class="ax-input">Ask Nova anything…</span><b>${ico('send')}</b></div></div>
          <div class="ax-w vn-w--report" data-box="report"><div class="ax-ui__ch"><h5>${ico('doc')} Board pack · Q3</h5><span class="ax-ui__chip">Draft</span></div>
            <div class="vn-canvas"><div class="vn-block">${ico('people')} Headcount 18.4K</div><div class="vn-block">${ico('spark')} Engagement 81</div><div class="vn-slot"><span>Drop a chart here</span><div class="vn-placed">${bars([8, 9, 8.5, 10, 11.2], { W: 220, H: 70, hi: 4 })}<b>Attrition by quarter</b></div></div></div>
            <div class="vn-suggest"><small>${ico('spark')} Nova suggests</small><div class="vn-chartcard">${bars([8, 9, 8.5, 10, 11.2], { W: 180, H: 60, hi: 4 })}<b>Attrition by quarter</b></div></div></div>
          <div class="ax-film__phone vn-film__phone" data-box="phone">${overviewPhone()}<div class="ax-push"><img src="${V}icon.svg" alt=""><div><b>Value Navigator</b><p>Board pack ready: attrition explained in 3 charts.</p></div></div></div>
          <div class="ax-cursor" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 3l14 8-6 1.6L10 19z"/></svg></div>
        </div>
        <button class="ax-film__play" type="button" aria-label="Pause the film">❚❚</button>
      </div>
      <ol class="ax-film__chapters rv"></ol>`);

    // 3 · Intro
    section('ax-intro', `<div id="vn-overview" class="ax-anchor"></div>
      <div class="ax-intro__grid rv"><h2 class="ax-display">360° Value Navigator</h2>
        <div><p class="ax-lead ax-lead--big">${p.tagline} <span>${(p.intro || [])[0] || ''}</span></p>
          <ul class="ax-focus">${(p.focus || []).map((t) => `<li>${t}</li>`).join('')}</ul></div></div>`);

    // 4 · Brand expression
    section('ax-brand', `<div id="vn-brand" class="ax-anchor"></div>
      ${head('brand', 'Brand Expression', 'A quiet, confident identity for workforce data.', 'An N of three blocks, two stems and the diagonal that joins them, cut on one 45°: a navigator\'s line across the data.')}
      <div class="ax-bento ax-bento--brand">
        <div class="ax-card ax-card--construct rv"><img src="${V}construction-white.svg" alt="The N mark on its construction grid"></div>
        <div class="ax-card ax-card--icon rv"><img src="${V}icon.svg" alt=""><small>Navigator</small></div>
        <div class="ax-card ax-card--type rv"><b class="ax-aa">Aa</b><div><h4>Inter Tight</h4><p>abcdefghijklmn<br>opqrstuvwxyz</p><p>0123456789</p></div></div>
        <div class="ax-card ax-card--word rv"><p class="vn-word"><img src="${V}mark-white.svg" alt=""><span>360°VN</span></p><p>The mark with the short name, for the tab, the dock and the deck.</p></div>
        <div class="ax-card ax-card--palette rv"><ul class="ax-pal"><li style="--c:#2f5bff"><i></i><b>Nova blue</b><small>#2F5BFF</small></li><li style="--c:#060a2b"><i></i><b>Deep navy</b><small>#060A2B</small></li><li style="--c:#e8e9ee"><i></i><b>Cool grey</b><small>#E8E9EE</small></li><li style="--c:#9fb2ff"><i></i><b>Periwinkle</b><small>#9FB2FF</small></li><li style="--c:#ff5a4e"><i></i><b>Signal coral</b><small>#FF5A4E</small></li></ul></div>
        <div class="ax-card ax-card--tab rv"><div class="ax-browser"><div class="ax-browser__tabs"><i></i><i></i><i></i><span class="ax-browser__tab"><img src="${V}icon.svg" alt="">Value Navigator<b>×</b></span><em>+</em></div>
          <div class="ax-browser__bar"><span>←</span><span>→</span><span>↻</span><span class="ax-browser__url">🔒 navigator.app/overview</span></div></div></div>
      </div>`);

    // 5 · Web platform: the core screen on a monitor, then analytics on a laptop
    const MONTHS = ['Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'];
    section('ax-platform', `<div id="vn-platform" class="ax-anchor"></div>
      ${head('platform', 'Web Platform Design', 'One calm view of the whole workforce.', 'The five numbers, the work that starts from them and the reviews coming up, one click from everything.')}
      <div class="vn-monitor rv"><div class="vn-monitor__body"><div class="vn-monitor__screen">${dashboard()}</div><i class="vn-monitor__neck"></i></div><i class="vn-monitor__foot"></i></div>
      <div class="ax-split rv"><p class="ax-lead"><b>Attrition, explained.</b> <span>Twelve months of leavers, the region and team behind them, and the top reason, before anyone has to ask.</span></p>
        <div class="vn-laptop"><div class="vn-laptop__lid"><div class="vn-laptop__screen"><div class="vn-an">
          <div class="vn-an__top"><h4>Attrition</h4><span class="vn-ui__seg"><b>Overview</b><i>Teams</i></span><i></i><span class="vn-ui__chip">Last 12 months ⌄</span><span class="vn-ui__btn is-dark">Sync</span></div>
          <div class="vn-an__filters">${['All regions', 'APAC', 'EMEA', 'Americas', 'India'].map((t, i) => `<span class="${i ? '' : 'is-on'}">${t}</span>`).join('')}</div>
          <div class="vn-an__kpis">${[['people', 'Leavers', '2,061', '+4.1%'], ['ring', 'Attrition', '11.2%', '+1.4'], ['spark', 'Regretted', '38%', '-2'], ['doc', 'Exit surveys', '1,420', '+12']].map(([i, t, v, d]) => `<div>${ico(i)}<small>${t}</small><b>${v} <em>${d}</em></b></div>`).join('')}</div>
          <div class="vn-an__grid"><div class="vn-an__bars"><small>Leavers over time</small><b>191 <em>/ 2,061 this year</em></b>${bars([120, 132, 140, 128, 150, 158, 146, 162, 170, 166, 178, 191], { W: 520, H: 150, hi: 11 })}<p>${MONTHS.map((m) => `<span>${m}</span>`).join('')}</p><span class="vn-an__tip">October<br><b>191 leavers</b></span></div>
            <div class="vn-an__donut">${donut([[38, '#2f5bff'], [27, '#7f9bff'], [21, '#ff5a4e'], [14, '#c9ceea']])}<b><small>Top reason</small>Pay review</b></div></div>
        </div></div></div><i class="vn-laptop__base"></i></div></div>`);

    // 6 · Product screens
    section('ax-screens', `<div id="vn-screens" class="ax-anchor"></div>
      ${head('screens', 'Product Screens', 'From the whole workforce down to one team.', 'Engagement, headcount, the report builder and a region, in the same calm shell.')}
      <div class="sc-shots">
        <figure class="sc-shot rv"><div class="sc-device"><div class="sc-screen">${engagementScreen()}</div></div><figcaption><b>Engagement pulse</b><span>Every team against every question, the trend and what people wrote about.</span></figcaption></figure>
        <figure class="sc-shot rv"><div class="sc-device"><div class="sc-screen">${regionScreen()}</div></div><figcaption><b>Region</b><span>APAC's pulse, why attrition rose and the teams to watch.</span></figcaption></figure>
        <figure class="sc-shot rv"><div class="sc-device"><div class="sc-screen">${headcountScreen()}</div></div><figcaption><b>Headcount and hiring</b><span>People by function, the funnel and the open roles.</span></figcaption></figure>
        <figure class="sc-shot rv"><div class="sc-device"><div class="sc-screen">${reportScreen()}</div></div><figcaption><b>Report builder</b><span>Nova drafts the charts; you place them and share the pack.</span></figcaption></figure>
      </div>
      <div class="ax-phones sc-phones"><figure class="rv">${alertsPhoneVn()}<figcaption>Alerts</figcaption></figure><figure class="rv">${packPhone()}<figcaption>Board pack</figcaption></figure></div>`);

    // 7 · Live features
    const QUESTIONS = ['Why is APAC attrition up?', 'Which teams are at risk this quarter?', 'Draft the board pack for Q3', 'Where did engagement fall?'];
    section('ax-widgets', `<div id="vn-features" class="ax-anchor"></div>
      ${head('features', 'Live Features', 'The small things that make it feel alive.', 'Every box below is playing the real interaction.')}
      <div class="ax-bento ax-bento--live">
        <div class="ax-card ax-live ax-live--kpi rv"><p class="ax-live__k">Engagement</p><strong class="ax-count" data-to="81">0</strong>${delta('+4 this pulse', true)}${area([72, 74, 73, 76, 75, 78, 77, 79, 80, 81])}</div>
        <div class="ax-card ax-live ax-live--ask rv"><p class="ax-live__k">${ico('spark')} Ask Nova in plain words</p><div class="ax-askbox"><span class="ax-askbox__text"></span><b>${ico('send')}</b></div><p class="ax-live__note">Nova answers with the teams and regions behind every number.</p></div>
        <div class="ax-card ax-live ax-live--ring rv">${ring(92, 'APAC pulse')}</div>
        <div class="ax-card ax-live ax-live--map rv"><p class="ax-live__k">Headcount growth · FY23 → FY26</p>${arc()}</div>
        <div class="ax-card ax-live ax-live--bridge rv"><p class="ax-live__k">Why APAC attrition rose 1.4 pts</p>${bars([0.6, 0.5, 0.2, 0.1, 1.4], { W: 300, H: 120, hi: 4 })}<p class="ax-bars__lbl"><span>Pay</span><span>Workload</span><span>Managers</span><span>Moves</span><span>Total</span></p></div>
        <div class="ax-card ax-live ax-live--alerts rv"><p class="ax-live__k">${ico('bell')} Alerts</p><div class="ax-alerts"></div></div>
        <div class="ax-card ax-live ax-live--heat rv"><p class="ax-live__k">Engagement by team · question</p><div class="ax-heat">${Array.from({ length: 35 }, () => '<i></i>').join('')}</div></div>
        <div class="ax-card ax-live ax-live--fc rv"><p class="ax-live__k">${ico('spark')} AI report draft</p><strong class="ax-count vn-big" data-to="87" data-post="%">0%</strong><small class="vn-note">matched to last month's people pack</small><i class="vn-bar"><b></b></i><span class="vn-warn">⚠ EMEA pulse response is below 40%: read with care.</span></div>
      </div>`);

    // 8 · App
    section('ax-app', `<div id="vn-app" class="ax-anchor"></div>
      ${head('app', 'App Design', 'The workforce in your pocket.', 'The overview, a question, a region: three taps from what moved to why.')}
      <div class="ax-phones"><figure class="rv">${askPhone()}<figcaption>Ask Nova</figcaption></figure><figure class="rv">${overviewPhone()}<figcaption>Overview</figcaption></figure><figure class="rv">${regionPhone()}<figcaption>Region</figcaption></figure></div>`);

    // 9 · Impact: a blue sun, and the award
    const quote = p.sections.find((s) => s.type === 'd-quote') || {};
    section('ax-impact', `<div id="vn-impact" class="ax-anchor"></div>
      ${head('impact', 'Impact', 'Faster to reach, easier to trust.', 'Projected and pilot figures for a concept project.')}
      <div class="ax-sun rv"><i style="--k:3"></i><i style="--k:2"></i><i style="--k:1"></i><b>Every number, explained.</b></div>
      <div class="ax-horizon"><p class="vn-if rv"><span>iF</span> Design Award 2026</p><div class="ax-stats rv">${(quote.points || []).map((t) => `<div><strong>${t.split(' ')[0]}</strong><p>${t}</p></div>`).join('')}</div></div>`);

    const next = list[(index + 1) % list.length];
    section('ax-next', `${p.note ? `<p class="ax-note">${p.note}</p>` : ''}
      <a class="ax-next__card" href="project.html?id=${encodeURIComponent(next.id)}"><span class="ax-pill">Next project</span><strong>${next.title}</strong><span aria-hidden="true">→</span></a>`);

    // =================================================================================
    // Behaviour
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('is-in');
        e.target.querySelectorAll('.ax-count').forEach(countUp);
        e.target.dispatchEvent(new CustomEvent('ax:in'));
        io.unobserve(e.target);
      }
    }, { rootMargin: '0px 0px -10% 0px' });
    main.querySelectorAll('.rv').forEach((n, i) => { n.style.setProperty('--d', `${(i % 3) * 0.07}s`); io.observe(n); });
    function countUp(n) {
      const to = parseFloat(n.dataset.to), post = n.dataset.post || '';
      if (reduce) { n.textContent = to + post; return; }
      const t0 = performance.now();
      (function step(now) {
        const t = Math.min(1, (now - t0) / 1400);
        n.textContent = Math.round(to * (1 - (1 - t) ** 3)) + post;
        if (t < 1) requestAnimationFrame(step);
      })(t0);
    }
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));

    // the ask box types question after question
    const askText = main.querySelector('.ax-askbox__text');
    main.querySelector('.ax-live--ask').addEventListener('ax:in', async () => {
      if (reduce) { askText.textContent = QUESTIONS[0]; return; }
      for (let k = 0; ; k = (k + 1) % QUESTIONS.length) {
        for (const ch of QUESTIONS[k]) { askText.textContent += ch; await wait(45); }
        await wait(1600);
        while (askText.textContent) { askText.textContent = askText.textContent.slice(0, -1); await wait(18); }
        await wait(300);
      }
    }, { once: true });

    // the heatmap reshuffles itself every couple of seconds
    const heat = [...main.querySelectorAll('.ax-live--heat .ax-heat i')];
    const shuffle = () => heat.forEach((c) => c.style.setProperty('--v', (Math.random() ** 1.6).toFixed(2)));
    shuffle();
    if (!reduce) setInterval(shuffle, 2200);

    // alerts slide in, newest on top, three at a time
    const ALERTS = [['warn', 'APAC attrition above target'], ['ok', 'EMEA pulse closed: 81'], ['warn', 'Two teams at risk in Singapore'], ['ok', 'Board pack ready for Q3'], ['warn', 'Utilisation over 90% in Ops']];
    const alerts = main.querySelector('.ax-alerts');
    let ai = 0;
    const pushAlert = () => {
      const [kind, t] = ALERTS[ai++ % ALERTS.length];
      alerts.prepend(el(`<p class="ax-alert"><span class="ax-dot ${kind}"></span>${t}<small>now</small></p>`));
      while (alerts.children.length > 3) alerts.lastElementChild.remove();
    };
    main.querySelector('.ax-live--alerts').addEventListener('ax:in', () => { pushAlert(); pushAlert(); pushAlert(); if (!reduce) setInterval(pushAlert, 2600); }, { once: true });

    // tabs scroll to their section
    main.addEventListener('click', (e) => {
      const a = e.target.closest('.ax-tabs a');
      if (!a) return;
      e.preventDefault();
      main.querySelector(a.getAttribute('href'))?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    });

    // ---------- The prototype film (js/case-film.js) ----------
    const { world, cursor, box, aim, point, click, sleep, type, run } = GGFilm.create(film, reduce);
    const nova = box('nova');
    const q = nova.querySelector('.ax-type');
    const stream = nova.querySelector('.ax-stream');
    const ANSWER = 'Most of the +1.4 pts comes from two engineering teams in Singapore after the pay review. Workload added 0.5; relocation is a small share.';
    function reset() {
      world.classList.remove('is-why', 'is-asked', 'is-answered', 'is-region', 'is-placed', 'is-phone', 'is-pushed');
      q.textContent = '';
      stream.textContent = '';
      nova.querySelector('.ax-input').textContent = 'Ask Nova anything…';
      cursor.style.left = '1500px';
      cursor.style.top = '860px';
    }
    run([
      { t: 'Overview', ms: 3200, async run() { aim('all'); await sleep(2800); } },
      { t: 'Spot the change', ms: 5000, async run() {
        aim('kpis', 30); point(box('kpis').querySelector('.is-attr'), 0.4, 0.45); await sleep(1500);
        world.classList.add('is-why'); point(box('kpis').querySelector('.vn-why'), 0.5, 0.5); await sleep(1200); await click(); await sleep(900);
      } },
      { t: 'Ask Nova', ms: 9600, async run() {
        aim('nova', 30); point('nova', 0.45, 0.93); await sleep(1200); await click();
        const input = nova.querySelector('.ax-input'); input.textContent = '';
        await type(input, 'Why is APAC attrition up?', 24); await sleep(400);
        point(nova.querySelector('.ax-app__input b'), 0.5, 0.5); await sleep(700); await click();
        input.textContent = 'Ask Nova anything…'; q.textContent = 'Why is APAC attrition up?';
        world.classList.add('is-asked'); await sleep(1300);
        world.classList.add('is-answered'); await type(stream, ANSWER, 60); await sleep(2200);
      } },
      { t: 'See the region', ms: 5200, async run() {
        aim('regions', 30); point(box('regions').querySelector('.is-apac'), 0.5, 0.3); await sleep(1200); await click();
        world.classList.add('is-region'); await sleep(3400);
      } },
      { t: 'Build the report', ms: 6600, async run() {
        aim('report', 30); point(box('report').querySelector('.vn-chartcard'), 0.5, 0.4); await sleep(1300); await click();
        world.classList.add('is-placed'); point(box('report').querySelector('.vn-slot'), 0.5, 0.5); await sleep(1600); await click(); await sleep(2600);
      } },
      { t: 'On the phone', ms: 6400, async run() {
        world.classList.add('is-phone'); aim('all'); await sleep(1400);
        aim('phone', 40); point('phone', 0.5, 0.2); await sleep(1200); world.classList.add('is-pushed'); await sleep(1600); await click(); await sleep(1800);
      } },
    ], {
      reset,
      prime(from) {
        if (from >= 3) { world.classList.add('is-asked', 'is-answered'); stream.textContent = ANSWER; q.textContent = 'Why is APAC attrition up?'; }
        if (from >= 4) world.classList.add('is-region');
      },
    });
  },
};
