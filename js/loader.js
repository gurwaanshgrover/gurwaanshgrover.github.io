/* GG loading screen (sits on top of the shared Space background)
 * 1. The vortex makes one fast, decelerating turn; then the logo is revealed.
 * 2. The GG rings draw themselves while a comet establishes an infinity loop.
 * 3. After one lap it fires `gg:loaded` and hands over: the solid mark flies up and
 *    docks into the header's logo, while the hero draws the same mark in stars in its
 *    old place, which burst into the figure (see hero.js).
 *    Total: ~4.5s. Set data-hold on #loader to keep it looping until GGLoader.finish().
 */
(() => {
  const root = document.getElementById('loader');
  if (!root) return;

  // Links straight to a section (e.g. "Workspace" from a case study) skip the intro
  if (location.hash) {
    root.remove();
    Space.set({ hole: 40 }, true);
    requestAnimationFrame(() => document.dispatchEvent(new CustomEvent('gg:loaded')));
    return;
  }

  const mark = root.querySelector('.loader__mark');
  const track = root.querySelector('.loop__track');
  const tails = [...root.querySelectorAll('.loop__tail')];
  const head = root.querySelector('.loop__head');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.body.classList.add('is-loading');

  // ---------- Timing ----------
  const INTRO_TURN = 2.4;                    // seconds for the first full vortex rotation
  const LOOP_TIME = reduceMotion ? 6 : 1.7;  // seconds per infinity lap
  const LEAVE_TIME = reduceMotion ? 0.4 : 1.15;   // the logo's flight into the header

  // ---------- Infinity loop path (lemniscate of Bernoulli, logo units) ----------
  const A = 400;
  const KY = 1.35;
  const STEPS = 400;
  const pts = [];
  for (let i = 0; i <= STEPS; i++) {
    // Start at the centre crossing and head up-left, matching the ring draw direction
    const t = Math.PI / 2 + (i / STEPS) * Math.PI * 2;
    const s = Math.sin(t);
    const c = Math.cos(t);
    const d = 1 + s * s;
    pts.push([(A * c) / d, (KY * A * s * c) / d]);
  }
  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const total = cum[cum.length - 1];
  const loopD = 'M' + pts.map((p) => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join('L') + 'Z';

  for (const el of [track, ...tails]) {
    el.setAttribute('d', loopD);
    el.setAttribute('pathLength', '1');
  }
  for (const el of tails) el.setAttribute('stroke-opacity', el.dataset.opacity);
  track.setAttribute('stroke-dasharray', '1 1');
  track.setAttribute('stroke-dashoffset', '1');

  function pointAt(u) {
    const target = (((u % 1) + 1) % 1) * total;
    let lo = 0;
    let hi = cum.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] <= target) lo = mid; else hi = mid;
    }
    const f = (target - cum[lo]) / (cum[hi] - cum[lo] || 1);
    return [pts[lo][0] + (pts[hi][0] - pts[lo][0]) * f, pts[lo][1] + (pts[hi][1] - pts[lo][1]) * f];
  }

  function drawLoop(lapTime) {
    const drawn = Math.min(lapTime, 1); // first lap "establishes" the loop
    const h = lapTime % 1;
    track.setAttribute('stroke-dashoffset', String(1 - drawn));
    for (const el of tails) {
      const len = Math.min(parseFloat(el.dataset.len), lapTime);
      el.setAttribute('stroke-dasharray', `${len} ${1 - len}`);
      el.setAttribute('stroke-dashoffset', String(len - h));
    }
    const [x, y] = pointAt(h);
    head.setAttribute('cx', x.toFixed(2));
    head.setAttribute('cy', y.toFixed(2));
  }

  // Centre the vortex's dark core on the logo
  function aimSpace(snap) {
    const rect = mark.getBoundingClientRect();
    Space.set({
      cx: rect.left + rect.width / 2,
      cy: rect.top + rect.height / 2,
      hole: Math.max((rect.width / 900) * 260, 90),
    }, snap);
  }

  // ---------- Timeline ----------
  let last = performance.now();
  let elapsed = 0;
  let revealAt = null;
  let leaveAt = null;
  let ready = false;
  let wantsLeave = !root.hasAttribute('data-hold');
  let raf = 0;

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    elapsed += dt;

    // One full rotation done → reveal the logo
    if (revealAt === null && (reduceMotion || Space.rotation >= 2 * Math.PI)) {
      revealAt = elapsed;
      root.classList.add('is-revealing');
    }
    if (revealAt !== null) {
      const lapTime = (elapsed - revealAt) / LOOP_TIME;
      drawLoop(lapTime);
      if (!ready && lapTime >= 1) {
        ready = true;
        root.classList.add('is-ready');
      }
    }

    if (wantsLeave && ready && leaveAt === null) {
      // Hand over now: the hero draws the same mark in stars underneath while the solid one docks
      leaveAt = elapsed;
      root.classList.add('is-leaving');
      document.body.classList.remove('is-loading');
      document.body.classList.add('is-docking');
      dock();
      document.dispatchEvent(new CustomEvent('gg:loaded'));
    }
    if (leaveAt !== null && elapsed - leaveAt >= LEAVE_TIME) {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      document.body.classList.remove('is-docking');
      root.remove();
      return;
    }
    raf = requestAnimationFrame(frame);
  }

  // The mark flies to the header logo: both are the same GG drawn round the
  // centre of their viewBox (900 units wide here, 600 in the header)
  function dock() {
    const home = document.querySelector('.nav__home svg');
    if (!home) return;
    const from = mark.getBoundingClientRect();
    const to = home.getBoundingClientRect();
    const scale = (to.width / 600) / (from.width / 900);
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);
    mark.style.transition = `transform ${LEAVE_TIME - 0.1}s cubic-bezier(.75, 0, .2, 1)`;
    mark.style.transform = `translate(${dx}px, ${dy}px) scale(${scale})`;
  }

  const onResize = () => { if (leaveAt === null) aimSpace(true); };

  // ---------- Public API ----------
  window.GGLoader = {
    finish() { wantsLeave = true; },
  };

  window.addEventListener('resize', onResize);
  aimSpace(true);
  Space.spinUp(INTRO_TURN);
  raf = requestAnimationFrame(frame);
})();
