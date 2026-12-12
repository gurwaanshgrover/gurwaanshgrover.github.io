/* The prototype film shared by the bespoke case studies (atlas-case.js, value-case.js).
 * A 1600 × 900 "world" of product boxes sits in a 16:9 stage; a camera flies in and out of
 * the boxes while a cursor works through the user flow, chapter by chapter, on a loop.
 *
 *   const F = GGFilm.create(filmSection, reduceMotion);
 *   F.run(chapters, { reset, prime });
 *
 * The section holds .ax-film__stage > .ax-film__world (boxes carry data-box="name",
 * plus a .ax-cursor), a .ax-film__play button and an empty .ax-film__chapters list.
 * Each chapter is { t: title, ms: expected length, run: async () => … } using the
 * helpers below; `reset` clears the world, `prime(from)` sets up the state the
 * chapters before `from` would have left when a chapter is started directly.
 */
window.GGFilm = {
  create(film, reduce) {
    const stage = film.querySelector('.ax-film__stage');
    const world = film.querySelector('.ax-film__world');
    const cursor = world.querySelector('.ax-cursor');
    const playBtn = film.querySelector('.ax-film__play');
    const chapList = film.querySelector('.ax-film__chapters');
    const box = (name) => world.querySelector(`[data-box="${name}"]`);
    const WW = 1600, WH = 900;
    let cam = null;

    // frame one box (or 'all') with some air around it
    function aim(name, pad = 40) {
      cam = name;
      const S = stage.clientWidth / WW;
      let x = 0, y = 0, w = WW, hh = WH;
      if (name !== 'all') { const b = box(name); x = b.offsetLeft - pad; y = b.offsetTop - pad; w = b.offsetWidth + pad * 2; hh = b.offsetHeight + pad * 2; }
      const s = Math.min(WW / w, WH / hh) * S;
      // centre on the box, but never past the world's edges, so no empty frame shows
      const clamp = (v, lo) => Math.min(0, Math.max(lo, v));
      const tx = clamp(stage.clientWidth / 2 - (x + w / 2) * s, stage.clientWidth - WW * s);
      const ty = clamp(stage.clientHeight / 2 - (y + hh / 2) * s, stage.clientHeight - WH * s);
      world.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${s.toFixed(4)})`;
      world.style.setProperty('--cs', (S / s).toFixed(3));
    }
    // move the cursor to a point inside a box (or any element in the world)
    const point = (name, fx = 0.5, fy = 0.5) => {
      const b = typeof name === 'string' ? box(name) : name;
      let x = b.offsetLeft + b.offsetWidth * fx, y = b.offsetTop + b.offsetHeight * fy;
      for (let o = b.offsetParent; o && o !== world; o = o.offsetParent) { x += o.offsetLeft; y += o.offsetTop; }
      cursor.style.left = `${x}px`;
      cursor.style.top = `${y}px`;
    };
    const click = async () => { cursor.classList.remove('is-click'); void cursor.offsetWidth; cursor.classList.add('is-click'); await sleep(350); };

    // a timer that stops while the film is paused or off screen, and gives up when the film restarts
    let paused = reduce, visible = false, token = 0, stepTime = 0;
    const cancelled = Symbol('cancelled');
    function sleep(ms, my = token) {
      return new Promise((resolve, reject) => {
        let left = ms, last = performance.now();
        (function tick(now) {
          if (my !== token) return reject(cancelled);
          const dt = now - last;
          last = now;
          if (!paused && visible) { left -= dt; stepTime += dt; }
          if (left <= 0) resolve(); else requestAnimationFrame(tick);
        })(last);
      });
    }
    async function type(target, text, cps = 22) {
      for (const ch of text) { target.textContent += ch; await sleep(1000 / cps); }
    }

    function run(chapters, { reset, prime } = {}) {
      chapList.innerHTML = chapters.map((c, i) => `<li><button type="button" data-i="${i}"><span>${String(i + 1).padStart(2, '0')}</span>${c.t}<i><b></b></i></button></li>`).join('');
      const chapBtns = [...chapList.querySelectorAll('button')];

      async function play(from = 0) {
        const my = ++token;
        reset?.();
        prime?.(from);
        try {
          for (let i = from; ; i = (i + 1) % chapters.length) {
            if (i === 0 && my === token) reset?.();
            chapBtns.forEach((b, k) => { b.classList.toggle('is-on', k === i); b.querySelector('b').style.width = k < i ? '100%' : '0%'; });
            stepTime = 0;
            const bar = chapBtns[i].querySelector('b');
            const fill = setInterval(() => { bar.style.width = `${Math.min(100, (stepTime / chapters[i].ms) * 100).toFixed(1)}%`; }, 100);
            try { await chapters[i].run(); } finally { clearInterval(fill); }
            bar.style.width = '100%';
          }
        } catch (e) { if (e !== cancelled) throw e; }
      }
      const label = () => {
        playBtn.textContent = paused ? '▶' : '❚❚';
        playBtn.setAttribute('aria-label', paused ? 'Play the film' : 'Pause the film');
      };
      chapList.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        paused = false;
        label();
        play(+b.dataset.i);
      });
      const toggle = () => { paused = !paused; label(); };
      playBtn.addEventListener('click', toggle);
      stage.addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); toggle(); } });
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.3 }).observe(stage);
      addEventListener('resize', () => cam && aim(cam));
      label();
      requestAnimationFrame(() => { aim('all'); play(0); });
    }

    return { world, cursor, box, aim, point, click, sleep, type, run };
  },
};
