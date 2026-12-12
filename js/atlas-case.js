/* AI Atlas: a case study of its own, in the manner of a brand-and-product Behance case.
 * Light paper, rounded white cards, the Atlas brand (freight orange on ink and paper), pill tabs.
 *
 *   1 · An opening stage: orange shards of light on black, the mark and "atlas" between them
 *   2 · The prototype film: the whole product in one take, the camera flying in and
 *       out of the boxes while a cursor works through the user flow
 *   3 · Brand expression: logo construction, type, the app icon, palette, browser tab
 *   4 · Web platform: the dashboard, light and dark side by side under a slider
 *   5 · Product screens: forecast, lane, workforce, Ask Atlas, two phones
 *   6 · Live widgets: the small features, each one playing in its box
 *   7 · App: three phone screens
 *   8 · Impact: an orange sun rising over a black horizon
 *
 * Every screen is built here in HTML and SVG with demo data, so it can move.
 * Called from project.js when a project sets `render: 'AtlasCase'`:
 *   AtlasCase.render({ p, index, list, main, h })
 */
window.AtlasCase = {
  render({ p, index, list, main, h }) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const A = 'assets/projects/atlas/';
    main.className = 'cs ax';
    main.removeAttribute('style');
    window.Space?.pause?.(true);
    document.body.classList.add('ax-reading');

    // html from a template string, as one element
    const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
    const section = (cls, html) => { const s = el(`<section class="ax-sec ${cls}">${html}</section>`); main.append(s); return s; };
    const TABS = [['brand', 'Brand Expression'], ['platform', 'Web Platform'], ['screens', 'Screens'], ['widgets', 'Live Features'], ['app', 'App'], ['impact', 'Impact']];
    const tabs = (on) => `<nav class="ax-tabs" aria-label="Case sections">${TABS.map(([id, t]) => `<a href="#ax-${id}"${id === on ? ' class="is-on" aria-current="true"' : ''}>${t}</a>`).join('')}</nav>`;
    const head = (id, title, lead, mute) => `<header class="ax-head rv"><div><h2 class="ax-h2">${title}</h2><p class="ax-lead">${lead} <span>${mute}</span></p></div>${tabs(id)}</header>`;

    // ---------- Charts (SVG strings) ----------
    const path = (pts, W, H, lo, hi) => pts.map((v, i) => `${i ? 'L' : 'M'}${(i / (pts.length - 1) * W).toFixed(1)} ${(H - (v - lo) / (hi - lo) * H).toFixed(1)}`).join(' ');
    function area(pts, { W = 300, H = 90, id = 'g' + Math.random().toString(36).slice(2, 7) } = {}) {
      const lo = Math.min(...pts) * 0.96, hi = Math.max(...pts) * 1.02;
      const d = path(pts, W, H, lo, hi);
      return `<svg class="ax-area" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ax-blue)" stop-opacity=".35"/><stop offset="1" stop-color="var(--ax-blue)" stop-opacity="0"/></linearGradient></defs><path class="fill" d="${d} L${W} ${H} L0 ${H} Z" fill="url(#${id})"/><path class="line draw" d="${d}" pathLength="1"/></svg>`;
    }
    function forecast({ W = 520, H = 170 } = {}) {
      const act = [62, 64, 61, 66, 70, 68, 73, 77, 75, 80];
      const fc = [80, 83, 87, 92, 89, 95];
      const all = [...act, ...fc.slice(1)];
      const lo = 52, hi = 104, n = all.length - 1;
      const X = (i) => (i / n * W).toFixed(1), Y = (v) => (H - (v - lo) / (hi - lo) * H).toFixed(1);
      const a = act.map((v, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(v)}`).join(' ');
      const f = fc.map((v, i) => `${i ? 'L' : 'M'}${X(i + act.length - 1)} ${Y(v)}`).join(' ');
      const up = fc.map((v, i) => `${X(i + act.length - 1)} ${Y(v + 2 + i * 1.6)}`);
      const dn = fc.map((v, i) => `${X(i + act.length - 1)} ${Y(v - 2 - i * 1.6)}`).reverse();
      const peak = act.length + 3;
      return `<svg class="ax-fc" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
        ${[0.25, 0.5, 0.75].map((t) => `<line class="grid" x1="0" x2="${W}" y1="${H * t}" y2="${H * t}"/>`).join('')}
        <polygon class="band" points="${up.join(' ')} ${dn.join(' ')}"/>
        <path class="act draw" d="${a}" pathLength="1"/><path class="fcl draw" d="${f}" pathLength="1"/>
        <line class="now" x1="${X(act.length - 1)}" x2="${X(act.length - 1)}" y1="0" y2="${H}"/>
        <circle class="peak" cx="${X(peak)}" cy="${Y(all[peak])}" r="5"/></svg>`;
    }
    function bars(vals, { W = 300, H = 110, hi } = {}) {
      const m = hi || Math.max(...vals.map(Math.abs));
      const bw = W / vals.length;
      return `<svg class="ax-bars" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${vals.map((v, i) => {
        const hh = Math.abs(v) / m * (H - 8);
        return `<rect class="${v < 0 ? 'neg' : i === vals.length - 1 ? 'hi' : ''}" x="${(i * bw + bw * 0.18).toFixed(1)}" y="${(H - hh).toFixed(1)}" width="${(bw * 0.64).toFixed(1)}" height="${hh.toFixed(1)}" rx="${Math.min(6, bw * 0.2).toFixed(1)}" style="--i:${i}"/>`;
      }).join('')}</svg>`;
    }
    // a dotted world: dots inside rough continent ellipses, a route arc and a ship on it
    function routeMap({ W = 420, H = 230, ship = true } = {}) {
      const blobs = [[95, 70, 60, 34], [120, 150, 30, 42], [215, 70, 44, 30], [240, 140, 34, 40], [318, 82, 70, 42], [360, 170, 30, 18]];
      let dots = '';
      for (let y = 8; y < H; y += 9) for (let x = 6; x < W; x += 9) {
        const inside = blobs.some(([cx, cy, rx, ry]) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1);
        dots += `<circle cx="${x}" cy="${y}" r="${inside ? 1.9 : 0.8}" class="${inside ? 'land' : 'sea'}"/>`;
      }
      const from = [338, 92], to = [210, 66];
      const arc = `M${from[0]} ${from[1]} Q${(from[0] + to[0]) / 2} ${Math.min(from[1], to[1]) - 70} ${to[0]} ${to[1]}`;
      return `<svg class="ax-map" viewBox="0 0 ${W} ${H}" aria-hidden="true">${dots}
        <path class="route draw" d="${arc}" pathLength="1"/>
        <circle class="city" cx="${from[0]}" cy="${from[1]}" r="5"/><circle class="city" cx="${to[0]}" cy="${to[1]}" r="5"/>
        <text x="${from[0] + 9}" y="${from[1] + 4}">SHA</text><text x="${to[0] - 34}" y="${to[1] + 4}">RTM</text>
        ${ship ? `<circle class="ship" r="6"><animateMotion dur="6s" repeatCount="indefinite" path="${arc}"/></circle>` : ''}</svg>`;
    }
    const ring = (v, label) => `<div class="ax-ring" style="--v:${v}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="t" cx="60" cy="60" r="50"/><circle class="f" cx="60" cy="60" r="50" pathLength="100"/></svg><b data-count="${v}">${v}%</b>${label ? `<small>${label}</small>` : ''}</div>`;
    const delta = (t, good) => `<span class="ax-delta ${good ? 'up' : 'down'}">${t}</span>`;
    const kpi = (label, value, d, good, spark) => `<div class="ax-kpi"><p>${label}</p><strong data-count="${value}">${value}</strong>${delta(d, good)}${spark ? area(spark, { W: 160, H: 36 }) : ''}</div>`;
    const icon = (name) => ({
      home: '<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
      chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
      route: '<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8 17c6 0 2-10 8-10"/>',
      people: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M16 4.5a3.5 3.5 0 0 1 0 7M21 20c0-3-1.7-5.2-4-5.8"/>',
      spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
      bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0"/>',
      send: '<path d="M4 12 20 4l-6 16-3-7z"/>',
      gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
    }[name]);
    const ico = (name) => `<svg class="ax-ico" viewBox="0 0 24 24" aria-hidden="true">${icon(name)}</svg>`;

    // ---------- UI: the web platform's home ----------
    function dashboard(dark) {
      return `<div class="ax-ui${dark ? ' is-dark' : ''}">
        <aside class="ax-ui__rail"><img src="${A}${dark ? 'mark-white' : 'mark-ink'}.svg" alt=""><span class="is-on">${ico('home')}</span><span>${ico('chart')}</span><span>${ico('route')}</span><span>${ico('people')}</span><i></i><span>${ico('gear')}</span></aside>
        <div class="ax-ui__main">
          <div class="ax-ui__top"><div><p class="ax-ui__crumb">Network</p><h4>Good morning, Priya</h4></div>
            <div class="ax-ui__ask">${ico('spark')}<span>Ask Atlas anything…</span><kbd>⌘K</kbd></div>
            <span class="ax-ui__chip">Q3 2025</span><span class="ax-ui__me">PR</span></div>
          <div class="ax-ui__kpis">
            ${kpi('On-time delivery', '94.2%', '+1.8 pts', true, [88, 90, 89, 91, 92, 91, 93, 94])}
            ${kpi('Cost per shipment', '$1,284', '+6.4%', false, [1180, 1190, 1205, 1210, 1236, 1250, 1271, 1284])}
            ${kpi('Volume (TEU)', '18.4k', '+3.1%', true, [16.9, 17.2, 17.1, 17.6, 17.9, 18, 18.2, 18.4])}
            ${kpi('Forecast accuracy', '96%', '+2 pts', true, [90, 91, 93, 92, 94, 95, 95, 96])}
          </div>
          <div class="ax-ui__grid">
            <div class="ax-ui__card ax-ui__card--fc"><div class="ax-ui__ch"><h5>Volume forecast</h5><span class="ax-ui__seg"><b>Weekly</b><i>Monthly</i></span></div>${forecast()}<p class="ax-ui__legend"><i class="a"></i>Actual <i class="f"></i>Forecast <i class="b"></i>Confidence</p></div>
            <div class="ax-ui__card ax-ui__card--ai"><div class="ax-ui__ch"><h5>${ico('spark')} Ask Atlas</h5></div><p class="ax-ui__q">Why did cost per shipment rise?</p><p class="ax-ui__a">Fuel and spot rates on <b>Asia → Europe</b> explain most of the <b>+6.4%</b>.</p>${bars([3.1, 2.2, 1.4, -0.3, 6.4], { W: 220, H: 70 })}<div class="ax-ui__src"><span>TMS</span><span>Fuel index</span><span>Port invoices</span></div></div>
            <div class="ax-ui__card ax-ui__card--lanes"><div class="ax-ui__ch"><h5>Lanes to watch</h5><a>View all</a></div>
              ${[['SHA → RTM', 'Ocean', '87%', false], ['SIN → LAX', 'Ocean', '93%', true], ['FRA → JFK', 'Air', '98%', true]].map(([l, m, v, ok]) => `<div class="ax-ui__row"><b>${l}</b><span>${m}</span><span class="ax-dot ${ok ? 'ok' : 'warn'}"></span><em>${v}</em></div>`).join('')}</div>
            <div class="ax-ui__card ax-ui__card--ring">${ring(78, 'self-serve')}</div>
          </div>
        </div>
      </div>`;
    }

    // ---------- UI: phone screens ----------
    const phone = (cls, inner) => `<div class="ax-phone ${cls}"><div class="ax-phone__screen"><div class="ax-phone__bar"><b>9:41</b><i></i><span>●●● ▮</span></div>${inner}</div></div>`;
    const brief = () => phone('', `<div class="ax-app">
      <div class="ax-app__hi"><img src="${A}mark-ink.svg" alt=""><span>${ico('bell')}</span></div>
      <p class="ax-app__k">Morning brief</p><h5>3 things moved overnight</h5>
      ${[['Cost per shipment', '+6.4%', false, 'Asia → Europe fuel'], ['On-time delivery', '+1.8 pts', true, 'Rotterdam recovered'], ['Overtime · Hub 12', '8.3%', false, 'Above the 8% line']].map(([t, d, g, n]) => `<div class="ax-app__card"><div><b>${t}</b><small>${n}</small></div>${delta(d, g)}</div>`).join('')}
      <div class="ax-app__chart">${area([12, 14, 13, 17, 16, 19, 22, 21, 24], { W: 220, H: 60 })}</div>
      <button class="ax-btn" tabindex="-1">${ico('spark')} Ask why</button>
      <nav class="ax-app__nav"><b>${ico('home')} Brief</b><span>${ico('chart')}</span><span>${ico('route')}</span><span>${ico('spark')}</span></nav></div>`);
    const askScreen = () => phone('', `<div class="ax-app">
      <div class="ax-app__hi"><span class="ax-app__back">←</span><b>Ask Atlas</b><span></span></div>
      <p class="ax-bubble me">Why did cost per shipment rise?</p>
      <div class="ax-bubble ai"><p>Most of the <b>+6.4%</b> comes from fuel and spot rates on Asia → Europe.</p>${bars([3.1, 2.2, 1.4, -0.3, 6.4], { W: 200, H: 64 })}<div class="ax-ui__src"><span>TMS</span><span>Fuel</span><span>Ports</span></div></div>
      <div class="ax-app__sugg"><span>Show by lane</span><span>Compare to Q2</span></div>
      <div class="ax-app__input"><span>Ask a follow-up…</span><b>${ico('send')}</b></div></div>`);
    const laneScreen = () => phone('', `<div class="ax-app">
      <div class="ax-app__hi"><span class="ax-app__back">←</span><b>SHA → RTM</b><span>${ico('bell')}</span></div>
      <div class="ax-app__map">${routeMap({ W: 220, H: 130 })}</div>
      <div class="ax-app__eta"><div><small>ETA Rotterdam</small><b>Oct 14</b></div><div><small>On time</small><b>87%</b></div><div><small>At risk</small><b>3</b></div></div>
      <ol class="ax-app__steps">${['Loaded · Shanghai', 'Suez transit', 'At sea · day 19', 'Rotterdam'].map((t, i) => `<li class="${i < 2 ? 'done' : i === 2 ? 'now' : ''}">${t}</li>`).join('')}</ol>
      <button class="ax-btn" tabindex="-1">Notify the hub</button></div>`);

    // ---------- More screens: the rest of the web platform, in the same shell ----------
    const shell = (active, crumb, title, body) => `<div class="ax-ui sc-ui">
        <aside class="ax-ui__rail"><img src="${A}mark-ink.svg" alt="">${['home', 'chart', 'route', 'people', 'spark'].map((i) => `<span class="${i === active ? 'is-on' : ''}">${ico(i)}</span>`).join('')}<i></i><span>${ico('gear')}</span></aside>
        <div class="ax-ui__main"><div class="ax-ui__top"><div><p class="ax-ui__crumb">${crumb}</p><h4>${title}</h4></div>
          <div class="ax-ui__ask">${ico('spark')}<span>Ask Atlas anything…</span><kbd>⌘K</kbd></div><span class="ax-ui__chip">Q3 2025</span><span class="ax-ui__me">PR</span></div>${body}</div></div>`;
    const chips = (on, items) => `<div class="sc-chips">${items.map((t) => (t === '|' ? '<i></i>' : `<span class="${on.includes(t) ? 'is-on' : ''}">${t}</span>`)).join('')}</div>`;
    const hbars = (rows) => rows.map(([t, v, label, good]) => `<div class="sc-hb"><span>${t}</span><i><b style="--v:${v}%"></b></i>${good === undefined ? `<em>${label}</em>` : delta(label, good)}</div>`).join('');
    const table = (cols, head, rows) => `<div class="sc-table" style="--tc:${cols}"><div class="sc-tr h">${head.map((t) => `<span>${t}</span>`).join('')}</div>${rows.map((r) => `<div class="sc-tr">${r.map((c) => `<span>${c}</span>`).join('')}</div>`).join('')}</div>`;
    const pill = (t, k = '') => `<b class="sc-pill ${k}">${t}</b>`;
    // a heatmap: rows by columns, each cell's share of the strongest
    const heatmap = (rows, cols, seed) => `<div class="sc-heat" style="--n:${cols.length}"><span></span>${cols.map((c) => `<span>${c}</span>`).join('')}${rows.map((r, i) => `<span>${r}</span>${cols.map((_, j) => `<i style="--v:${(((i * 7 + j * 3 + seed) % 10) / 10 * (0.4 + (i % 3) * 0.3)).toFixed(2)}"></i>`).join('')}`).join('')}</div>`;

    const forecastScreen = () => shell('chart', 'Forecast', 'Volume forecast', `
      ${chips(['Volume', 'All regions'], ['Volume', 'Cost', 'On-time', '|', 'All regions', 'Asia', 'Europe', 'Americas'])}
      <div class="sc-row" style="--cols:2.1fr 1fr">
        <div class="sc-card"><h5>Weekly TEU, actual and forecast <small>13 weeks ahead</small></h5>${forecast({ W: 640, H: 220 })}<p class="ax-ui__legend"><i class="a"></i>Actual <i class="f"></i>Forecast <i class="b"></i>Confidence</p></div>
        <div class="sc-card"><h5>Variance by region <small>vs plan</small></h5>${hbars([['Asia', 82, '+6.2%', true], ['Europe', 34, '-1.4%', false], ['Americas', 56, '+2.1%', true], ['Middle East', 40, '+0.8%', true], ['Africa', 22, '-0.6%', false]])}</div>
      </div>
      <div class="ax-ui__kpis">${kpi('Forecast accuracy', '96%', '+2 pts', true)}${kpi('Peak week', 'W38', '+16% volume', true)}${kpi('Confidence band', '±4%', '-1 pt', true)}${kpi('Lanes forecast', '184', '+12', true)}</div>
      <div class="sc-row" style="--cols:1fr 1.2fr">
        <div class="sc-card"><h5>Volume by mode <small>TEU, this quarter</small></h5>${hbars([['Ocean', 88, '12.9k'], ['Road', 46, '3.1k'], ['Air', 24, '1.6k'], ['Rail', 12, '0.8k']])}</div>
        <div class="sc-card"><h5>Upcoming peaks <small>next 13 weeks</small></h5>${table('1fr 1.4fr .8fr', ['Week', 'Driver', 'Volume'], [['W38', 'Retail restock · Asia → Europe', pill('+16%')], ['W44', 'Black Friday imports', pill('+11%')], ['W49', 'Year-end air freight', pill('+7%', 'warn')]])}</div>
      </div>`);

    const laneScreen2 = () => shell('route', 'Lanes', 'Shanghai → Rotterdam', `
      <div class="sc-chips">${pill('87% on time', 'warn')}<span>Ocean · 34 days</span><span>3 carriers</span><span>212 containers</span></div>
      <div class="sc-row" style="--cols:1.5fr 1fr">
        <div class="sc-card">${routeMap({ W: 520, H: 190 })}</div>
        <div class="sc-card"><h5>Voyage <small>Sailing 24</small></h5><ol class="sc-steps">${['Loaded · Shanghai', 'Suez transit', 'At sea · day 19', 'Rotterdam · Oct 14'].map((t, i) => `<li class="${i < 2 ? 'done' : i === 2 ? 'now' : ''}">${t}</li>`).join('')}</ol></div>
      </div>
      <div class="sc-card"><h5>Shipments to watch <small>4 of 212</small></h5>${table('1fr 1.6fr .8fr .7fr', ['Container', 'Status', 'ETA', 'Delay'], [
        ['MSKU 4471', 'Rolled to the next sailing', 'Oct 16', pill('+2 d', 'bad')], ['CMAU 1180', 'Customs hold · Rotterdam', 'Oct 15', pill('+1 d', 'warn')],
        ['OOLU 9023', 'Rerouted via the Cape', 'Oct 21', pill('+7 d', 'bad')], ['TGHU 5530', 'On schedule', 'Oct 14', pill('On time')]])}</div>
      <div class="sc-row" style="--cols:1.4fr 1fr">
        <div class="sc-card"><h5>Transit time <small>days, last 12 sailings</small></h5>${area([33, 34, 33, 35, 36, 34, 35, 37, 36, 35, 34, 34], { W: 400, H: 70 })}</div>
        <div class="sc-card"><h5>By carrier <small>on time</small></h5>${hbars([['MSC', 90, '91%'], ['CMA CGM', 84, '87%'], ['OOCL', 76, '82%']])}</div>
      </div>`);

    const workforceScreen = () => shell('people', 'Workforce', 'Overtime and productivity', `
      <div class="ax-ui__kpis">${kpi('Overtime', '7.1%', '+0.6 pts', false)}${kpi('Output per FTE', '312', '+4%', true)}${kpi('Absence', '3.2%', '-0.3 pts', true)}${kpi('Hubs over 8%', '3', '+1', false)}</div>
      <div class="sc-row" style="--cols:1.6fr 1fr">
        <div class="sc-card"><h5>Overtime by hub and week <small>% of hours</small></h5>${heatmap(['Rotterdam', 'Singapore', 'Shanghai', 'Dubai', 'Hamburg', 'Los Angeles'], ['W29', 'W30', 'W31', 'W32', 'W33', 'W34', 'W35', 'W36', 'W37', 'W38'], 3)}</div>
        <div class="sc-card"><h5>Output per FTE <small>TEU handled</small></h5>${hbars([['Singapore', 92, '348'], ['Rotterdam', 84, '326'], ['Shanghai', 78, '311'], ['Hamburg', 70, '296'], ['Dubai', 61, '274'], ['Los Angeles', 55, '262']])}</div>
      </div>
      <div class="sc-row" style="--cols:1.4fr 1fr">
        <div class="sc-card"><h5>Overtime, network <small>% of hours, 12 weeks</small></h5>${area([6.1, 6.3, 6.2, 6.6, 6.5, 6.8, 7.0, 6.9, 7.2, 7.1, 7.3, 7.1], { W: 400, H: 70 })}</div>
        <div class="sc-card"><h5>Hubs over 8% <small>this week</small></h5>${table('1.2fr .7fr .9fr', ['Hub', 'Overtime', 'Cause'], [['Rotterdam', pill('9.4%', 'bad'), 'Dwell time'], ['Shanghai', pill('8.6%', 'bad'), 'Peak W38'], ['Dubai', pill('8.1%', 'warn'), 'Two absent']])}</div>
      </div>`);

    const askFull = () => shell('spark', 'Ask Atlas', 'Ask Atlas', `
      <div class="sc-row" style="--cols:.85fr 2fr">
        <div class="sc-card sc-list"><h5>Recent</h5><p class="is-on">Why did cost per shipment rise?</p><p>Which lanes are at risk this week?</p><p>Forecast Q4 volume for Asia</p><p>Where is overtime above 8%?</p><p>Compare on-time by carrier</p></div>
        <div class="sc-card sc-chat">
          <p class="ax-bubble me">Why did cost per shipment rise 6.4% in Q3?</p>
          <div class="ax-bubble ai"><p>Most of the <b>+6.4%</b> comes from fuel and spot rates on <b>Asia → Europe</b>. Detention at Rotterdam added 1.4 points; higher volume took 0.3 back.</p>${bars([3.1, 2.2, 1.4, -0.3, 6.4], { W: 420, H: 110 })}<p class="ax-bars__lbl"><span>Fuel</span><span>Spot rates</span><span>Detention</span><span>Volume</span><span>Total</span></p><div class="ax-ui__src"><span>TMS</span><span>Fuel index</span><span>Port invoices</span></div></div>
          <div class="sc-follow"><span>Show it by lane</span><span>Compare to Q2</span><span>Draft a note to finance</span></div>
          <div class="sc-input"><span>Ask a follow-up…</span><b>${ico('send')}</b></div>
        </div>
      </div>`);

    const alertsPhone = () => phone('', `<div class="ax-app">
      <div class="ax-app__hi"><b>Alerts</b><span>${ico('bell')}</span></div>
      <p class="ax-app__k">Today</p>
      ${[['warn', 'Rotterdam dwell time +18%', '08:12'], ['ok', 'SIN → LAX back on schedule', '07:40'], ['warn', 'Overtime above 8% at Hub 12', '06:55']].map(([k, t, h]) => `<div class="ax-app__card"><div><b><span class="ax-dot ${k}"></span> ${t}</b><small>${h} · tap to see why</small></div></div>`).join('')}
      <p class="ax-app__k">Yesterday</p>
      ${[['ok', 'Forecast updated for Q4', '18:20'], ['warn', 'Fuel index up 3.1%', '09:02']].map(([k, t, h]) => `<div class="ax-app__card"><div><b><span class="ax-dot ${k}"></span> ${t}</b><small>${h}</small></div></div>`).join('')}
      <button class="ax-btn" tabindex="-1">Mark all as read</button></div>`);
    const settingsPhone = () => phone('', `<div class="ax-app">
      <div class="ax-app__hi"><span class="ax-app__back">←</span><b>Notify me when</b><i></i></div>
      ${[['A lane drops below 90% on time', true], ['Cost per shipment moves 5%', true], ['Overtime passes 8% at a hub', true], ['The forecast is updated', false], ['A weekly brief is ready', true]].map(([t, on]) => `<div class="ax-app__card"><div><b>${t}</b></div><i class="sc-toggle${on ? ' is-on' : ''}"></i></div>`).join('')}
      <p class="ax-app__k">Quiet hours · 22:00 – 07:00</p></div>`);

    // =================================================================================
    // 1 · Opening: glowing shards of orange light crossing the dark, the mark and "atlas" between them
    section('ax-hero', `
      <div class="ax-stage">
        <p class="ax-stage__bar"><span>Visual identity · ${p.year}</span><span>atlas</span><span>designer — Gurwaansh Grover</span></p>
        ${[1, 2, 3, 4, 5].map((k) => `<i class="ax-shard ax-shard--${k}" aria-hidden="true"></i>`).join('')}
        <h1 class="ax-lockup"><img src="${A}mark-white.svg" alt=""><span>atlas</span><span class="visually-hidden">AI Atlas</span></h1>
        <p class="ax-stage__tag">Every route, explained.</p>
      </div>
      <dl class="ax-meta rv">${[['Category', p.category], ['Role', p.role], ['Year', p.year], ['Team', p.team]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`);

    // 2 · The prototype film
    const film = section('ax-film', `
      <div class="ax-film__head rv"><p class="ax-kicker">Prototype</p><h2 class="ax-h2">The whole flow, <span>in one take</span></h2></div>
      <div class="ax-film__stage rv" tabindex="0" aria-label="Prototype film: AI Atlas from the network overview to a morning brief on the phone. Space pauses or plays.">
        <div class="ax-film__world">
          <div class="ax-w ax-w--kpis" data-box="kpis">${kpi('On-time delivery', '94.2%', '+1.8 pts', true, [88, 90, 89, 91, 92, 91, 93, 94])}<div class="ax-kpi is-cost">${'<p>Cost per shipment</p><strong>$1,284</strong>'}${delta('+6.4%', false)}<button class="ax-why" tabindex="-1">Why? ${ico('spark')}</button>${area([1180, 1190, 1205, 1210, 1236, 1250, 1271, 1284], { W: 160, H: 36 })}</div>${kpi('Volume (TEU)', '18.4k', '+3.1%', true, [16.9, 17.2, 17.1, 17.6, 17.9, 18, 18.2, 18.4])}</div>
          <div class="ax-w ax-w--fc" data-box="fc"><div class="ax-ui__ch"><h5>Volume forecast</h5><span class="ax-ui__seg"><b>Weekly</b><i>Monthly</i></span></div>${forecast({ W: 940, H: 230 })}<span class="ax-tag ax-tag--peak">Peak · week 38</span></div>
          <div class="ax-w ax-w--chat" data-box="chat"><div class="ax-ui__ch"><h5>${ico('spark')} Ask Atlas</h5><span class="ax-ui__chip">Beta</span></div>
            <div class="ax-chat"><p class="ax-bubble me"><span class="ax-type"></span></p>
              <div class="ax-bubble ai"><i class="ax-dots"><b></b><b></b><b></b></i><p class="ax-stream"></p>${bars([3.1, 2.2, 1.4, -0.3, 6.4], { W: 360, H: 120 })}<p class="ax-bars__lbl"><span>Fuel</span><span>Spot rates</span><span>Detention</span><span>Volume</span><span>Total</span></p><div class="ax-ui__src"><span>TMS</span><span>Fuel index</span><span>Port invoices</span></div></div></div>
            <div class="ax-app__input"><span class="ax-input">Ask Atlas anything…</span><b>${ico('send')}</b></div></div>
          <div class="ax-w ax-w--map" data-box="map"><div class="ax-ui__ch"><h5>Asia → Europe</h5><span class="ax-ui__chip">Ocean</span></div>${routeMap({ W: 420, H: 200 })}<div class="ax-risk">${['MSKU 4471 · 2 days late', 'CMAU 1180 · customs hold', 'OOLU 9023 · reroute'].map((t) => `<span>${t}</span>`).join('')}</div></div>
          <div class="ax-w ax-w--heat" data-box="heat"><div class="ax-ui__ch"><h5>Overtime by hub</h5></div><div class="ax-heat">${Array.from({ length: 40 }, (_, i) => `<i style="--v:${((i * 37) % 11) / 10}"></i>`).join('')}</div></div>
          <div class="ax-film__phone" data-box="phone">${brief()}<div class="ax-push"><img src="${A}icon.svg" alt=""><div><b>AI Atlas</b><p>Cost per shipment rose 6.4%. Tap to see why.</p></div></div></div>
          <div class="ax-cursor" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 3l14 8-6 1.6L10 19z"/></svg></div>
        </div>
        <button class="ax-film__play" type="button" aria-label="Pause the film">❚❚</button>
      </div>
      <ol class="ax-film__chapters rv"></ol>`);

    // Intro
    section('ax-intro', `
      <div class="ax-intro__grid rv"><h2 class="ax-display">AI Atlas</h2>
        <div><p class="ax-lead ax-lead--big">${p.tagline} <span>${(p.intro || [])[0] || ''}</span></p>
          <ul class="ax-focus">${(p.focus || []).map((t) => `<li>${t}</li>`).join('')}</ul></div></div>`);

    // 3 · Brand expression
    section('ax-brand', `<div id="ax-brand" class="ax-anchor"></div>
      ${head('brand', 'Brand Expression', 'A calm, data-first identity for a global network.', 'A peaked A standing on two arches, like a route over the horizon, and a wordmark whose As carry its triangle.')}
      <div class="ax-bento ax-bento--brand">
        <div class="ax-card ax-card--construct rv"><img src="${A}construction-white.svg" alt="The AI Atlas mark on its construction grid"></div>
        <div class="ax-card ax-card--icon rv"><img src="${A}icon.svg" alt=""><small>Atlas</small></div>
        <div class="ax-card ax-card--type rv"><b class="ax-aa">Aa</b><div><h4>Inter Tight</h4><p>abcdefghijklmn<br>opqrstuvwxyz</p><p>0123456789</p></div></div>
        <div class="ax-card ax-card--word rv"><img src="${A}wordmark-white.svg" alt="The AI Atlas wordmark"><p>Each A loses its bar and keeps the mark's triangle in its place.</p></div>
        <div class="ax-card ax-card--palette rv"><ul class="ax-pal"><li style="--c:#ff6a1a"><i></i><b>Freight orange</b><small>#FF6A1A</small></li><li style="--c:#0b0b0b"><i></i><b>Ink</b><small>#0B0B0B</small></li><li style="--c:#f4f4f5"><i></i><b>Paper</b><small>#F4F4F5</small></li><li style="--c:#1fa855"><i></i><b>Signal green</b><small>#1FA855</small></li><li style="--c:#9b3cf0"><i></i><b>Dot violet</b><small>#9B3CF0</small></li></ul></div>
        <div class="ax-card ax-card--tab rv"><div class="ax-browser"><div class="ax-browser__tabs"><i></i><i></i><i></i><span class="ax-browser__tab"><img src="${A}icon.svg" alt="">AI Atlas · Every route, explained<b>×</b></span><em>+</em></div>
          <div class="ax-browser__bar"><span>←</span><span>→</span><span>↻</span><span class="ax-browser__url">🔒 atlas.ai/network</span></div></div></div>
      </div>`);

    // 4 · Web platform
    section('ax-platform', `<div id="ax-platform" class="ax-anchor"></div>
      ${head('platform', 'Web Platform Design', 'One home for finance, network and workforce.', 'Light for the review room, dark for the night shift: drag to compare.')}
      <div class="ax-compare rv" style="--x:50%">
        <div class="ax-compare__pane">${dashboard(false)}</div>
        <div class="ax-compare__pane ax-compare__pane--dark">${dashboard(true)}</div>
        <span class="ax-compare__handle" aria-hidden="true"><i>‹ ›</i></span>
        <input class="ax-compare__range" type="range" min="0" max="100" value="50" aria-label="Compare the light and dark dashboard">
      </div>
      <div class="ax-split rv"><p class="ax-lead"><b>Numbers first, then the why.</b> <span>Five metrics on one screen, each a click from the drivers behind it, with the sources it used.</span></p>
        <div class="ax-card ax-card--screen">${forecast({ W: 560, H: 200 })}<p class="ax-ui__legend"><i class="a"></i>Actual <i class="f"></i>Forecast <i class="b"></i>Confidence band</p></div></div>`);

    // 5 · Product screens
    section('ax-screens', `<div id="ax-screens" class="ax-anchor"></div>
      ${head('screens', 'Product Screens', 'From the network down to one container.', 'Forecasts, lanes, the workforce and the assistant, in the same calm shell.')}
      <div class="sc-shots">
        <figure class="sc-shot rv"><div class="sc-device"><div class="sc-screen">${forecastScreen()}</div></div><figcaption><b>Forecast explorer</b><span>Thirteen weeks ahead, the confidence band and the regions that move it.</span></figcaption></figure>
        <figure class="sc-shot rv"><div class="sc-device"><div class="sc-screen">${laneScreen2()}</div></div><figcaption><b>Lane detail</b><span>The route, the voyage and the containers to watch.</span></figcaption></figure>
        <figure class="sc-shot rv"><div class="sc-device"><div class="sc-screen">${workforceScreen()}</div></div><figcaption><b>Workforce</b><span>Overtime by hub and week, output per FTE.</span></figcaption></figure>
        <figure class="sc-shot rv"><div class="sc-device"><div class="sc-screen">${askFull()}</div></div><figcaption><b>Ask Atlas</b><span>A question, the drivers behind the answer, the sources and the next step.</span></figcaption></figure>
      </div>
      <div class="ax-phones sc-phones"><figure class="rv">${alertsPhone()}<figcaption>Alerts</figcaption></figure><figure class="rv">${settingsPhone()}<figcaption>Notification settings</figcaption></figure></div>`);

    // 6 · Live features
    const QUESTIONS = ['Why did cost per shipment rise?', 'Which lanes are at risk this week?', 'Forecast Q4 volume for Asia', 'Where is overtime above 8%?'];
    section('ax-widgets', `<div id="ax-widgets" class="ax-anchor"></div>
      ${head('widgets', 'Live Features', 'The small things that make it feel alive.', 'Every box below is playing the real interaction.')}
      <div class="ax-bento ax-bento--live">
        <div class="ax-card ax-live ax-live--kpi rv"><p class="ax-live__k">On-time delivery</p><strong class="ax-count" data-to="94.2" data-dec="1" data-post="%">0%</strong>${delta('+1.8 pts', true)}${area([88, 90, 89, 91, 92, 91, 93, 94, 93, 95], { W: 260, H: 70 })}</div>
        <div class="ax-card ax-live ax-live--ask rv"><p class="ax-live__k">${ico('spark')} Ask in plain words</p><div class="ax-askbox"><span class="ax-askbox__text"></span><b>${ico('send')}</b></div><p class="ax-live__note">Atlas answers with the drivers and the sources.</p></div>
        <div class="ax-card ax-live ax-live--bridge rv"><p class="ax-live__k">Why cost rose 6.4%</p>${bars([3.1, 2.2, 1.4, -0.3, 6.4], { W: 300, H: 120 })}<p class="ax-bars__lbl"><span>Fuel</span><span>Rates</span><span>Detention</span><span>Volume</span><span>Total</span></p></div>
        <div class="ax-card ax-live ax-live--map rv"><p class="ax-live__k">Live lane · SHA → RTM</p>${routeMap()}</div>
        <div class="ax-card ax-live ax-live--fc rv"><p class="ax-live__k">Forecast with confidence</p>${forecast({ W: 400, H: 140 })}</div>
        <div class="ax-card ax-live ax-live--ring rv">${ring(96, 'forecast accuracy')}</div>
        <div class="ax-card ax-live ax-live--heat rv"><p class="ax-live__k">Overtime by hub · week</p><div class="ax-heat">${Array.from({ length: 35 }, () => '<i></i>').join('')}</div></div>
        <div class="ax-card ax-live ax-live--alerts rv"><p class="ax-live__k">${ico('bell')} Alerts</p><div class="ax-alerts"></div></div>
      </div>`);

    // 7 · App
    section('ax-app', `<div id="ax-app" class="ax-anchor"></div>
      ${head('app', 'App Design', 'The network in your pocket.', 'A morning brief, a question, a lane: three taps from what moved to why.')}
      <div class="ax-phones">
        <figure class="rv">${brief()}<figcaption>Morning brief</figcaption></figure>
        <figure class="rv">${askScreen()}<figcaption>Ask Atlas</figcaption></figure>
        <figure class="rv">${laneScreen()}<figcaption>Lane watch</figcaption></figure>
      </div>`);

    // 8 · Impact
    const quote = p.sections.find((s) => s.type === 'd-quote') || {};
    const stats = p.sections.find((s) => s.type === 'd-stats') || {};
    const cmp = (stats.charts || []).find((c) => c.kind === 'compare');
    const self = (stats.charts || []).find((c) => c.kind === 'ring');
    section('ax-impact', `<div id="ax-impact" class="ax-anchor"></div>
      ${head('impact', 'Impact', 'Reporting became self-serve.', 'Projected and pilot figures for a concept project.')}
      <div class="ax-sun rv"><i style="--k:3"></i><i style="--k:2"></i><i style="--k:1"></i><b>Every answer, explained.</b></div>
      <div class="ax-horizon"><div class="ax-stats rv">
        ${cmp ? `<div><strong>${cmp.before}h → ${cmp.after}h</strong><p>${cmp.t}</p></div>` : ''}
        ${self ? `<div><strong class="ax-count" data-to="${self.v}" data-post="%">0%</strong><p>${self.t}</p></div>` : ''}
        <div><strong>${(quote.points || [])[2] ? '100%' : ''}</strong><p>${(quote.points || [])[2] || ''}</p></div>
      </div></div>`);

    // Next
    const next = list[(index + 1) % list.length];
    section('ax-next', `${p.note ? `<p class="ax-note">${p.note}</p>` : ''}
      <a class="ax-next__card" href="project.html?id=${encodeURIComponent(next.id)}"><span class="ax-pill">Next project</span><strong>${next.title}</strong><span aria-hidden="true">→</span></a>`);

    // =================================================================================
    // Behaviour

    // rise in on arrival; numbers count, charts draw, widgets start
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
      const to = parseFloat(n.dataset.to), dec = +n.dataset.dec || 0, post = n.dataset.post || '';
      if (reduce) { n.textContent = to.toFixed(dec) + post; return; }
      const t0 = performance.now();
      (function step(now) {
        const t = Math.min(1, (now - t0) / 1400);
        n.textContent = (to * (1 - (1 - t) ** 3)).toFixed(dec) + post;
        if (t < 1) requestAnimationFrame(step);
      })(t0);
    }
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));

    // the ask box types question after question
    const askText = main.querySelector('.ax-askbox__text');
    main.querySelector('.ax-live--ask').addEventListener('ax:in', async () => {
      if (reduce) { askText.textContent = QUESTIONS[0]; return; }
      for (let q = 0; ; q = (q + 1) % QUESTIONS.length) {
        for (const ch of QUESTIONS[q]) { askText.textContent += ch; await wait(45); }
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
    const ALERTS = [['warn', 'Rotterdam dwell time +18%'], ['ok', 'SIN → LAX back on schedule'], ['warn', 'Overtime above 8% at Hub 12'], ['ok', 'Forecast updated for Q4'], ['warn', 'Fuel index up 3.1% this week']];
    const alerts = main.querySelector('.ax-alerts');
    let ai = 0;
    const pushAlert = () => {
      const [kind, t] = ALERTS[ai++ % ALERTS.length];
      alerts.prepend(el(`<p class="ax-alert"><span class="ax-dot ${kind}"></span>${t}<small>now</small></p>`));
      while (alerts.children.length > 3) alerts.lastElementChild.remove();
    };
    main.querySelector('.ax-live--alerts').addEventListener('ax:in', () => { pushAlert(); pushAlert(); pushAlert(); if (!reduce) setInterval(pushAlert, 2600); }, { once: true });

    // the light / dark compare slider
    const compare = main.querySelector('.ax-compare');
    compare.querySelector('input').addEventListener('input', (e) => compare.style.setProperty('--x', `${e.target.value}%`));

    // tabs scroll to their section
    main.addEventListener('click', (e) => {
      const a = e.target.closest('.ax-tabs a');
      if (!a) return;
      e.preventDefault();
      main.querySelector(a.getAttribute('href'))?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    });

    // ---------- The prototype film (js/case-film.js) ----------
    const { world, cursor, box, aim, point, click, sleep, type, run } = GGFilm.create(film, reduce);

    const chat = box('chat');
    const q = chat.querySelector('.ax-type');
    const stream = chat.querySelector('.ax-stream');
    const ANSWER = 'Most of the +6.4% comes from fuel and spot rates on Asia → Europe. Detention at Rotterdam added 1.4 points; higher volume took 0.3 back.';
    function reset() {
      world.classList.remove('is-asked', 'is-answered', 'is-forecast', 'is-lane', 'is-phone', 'is-pushed', 'is-why');
      q.textContent = '';
      stream.textContent = '';
      chat.querySelector('.ax-input').textContent = 'Ask Atlas anything…';
      cursor.style.left = '1500px';
      cursor.style.top = '860px';
    }

    const CHAPTERS = [
      { t: 'Overview', ms: 3200, async run() { aim('all'); await sleep(2800); } },
      { t: 'Spot the change', ms: 5200, async run() {
        aim('kpis', 30); point(box('kpis').querySelector('.is-cost'), 0.5, 0.45); await sleep(1600);
        world.classList.add('is-why'); point(box('kpis').querySelector('.ax-why'), 0.5, 0.5); await sleep(1300); await click(); await sleep(900);
      } },
      { t: 'Ask Atlas', ms: 9800, async run() {
        aim('chat', 30); point('chat', 0.45, 0.93); await sleep(1200); await click();
        const input = chat.querySelector('.ax-input'); input.textContent = '';
        await type(input, 'Why did cost per shipment rise?', 24); await sleep(400);
        point(chat.querySelector('.ax-app__input b'), 0.5, 0.5); await sleep(700); await click();
        input.textContent = 'Ask Atlas anything…'; q.textContent = 'Why did cost per shipment rise?';
        world.classList.add('is-asked'); await sleep(1300);
        world.classList.add('is-answered'); await type(stream, ANSWER, 60); await sleep(2400);
      } },
      { t: 'See the forecast', ms: 5600, async run() {
        world.classList.add('is-asked', 'is-answered'); if (!stream.textContent) stream.textContent = ANSWER;
        aim('fc', 30); point('fc', 0.4, 0.6); world.classList.add('is-forecast'); await sleep(1800);
        point(box('fc').querySelector('.ax-tag--peak'), 0.3, 0.5); await sleep(3200);
      } },
      { t: 'Drill into a lane', ms: 5600, async run() {
        aim('map', 30); point('map', 0.62, 0.35); await sleep(900); await click(); world.classList.add('is-lane'); await sleep(4200);
      } },
      { t: 'Morning brief', ms: 6600, async run() {
        world.classList.add('is-phone'); aim('all'); await sleep(1400);
        aim('phone', 40); point('phone', 0.5, 0.2); await sleep(1200); world.classList.add('is-pushed'); await sleep(1600); await click(); await sleep(2000);
      } },
    ];
    run(CHAPTERS, {
      reset,
      // a chapter started directly gets the state the ones before it leave behind
      prime(from) {
        if (from >= 3) world.classList.add('is-asked', 'is-answered');
        if (from >= 4) world.classList.add('is-forecast');
      },
    });
  },
};
