/* About page
 * 1. Hero: an astronaut that turns with the pointer while a streak of light
 *    slides over the visor; either side of the helmet the roles take turns,
 *    each fading away letter by letter before the next fades in. The tools
 *    behind are lit only around the pointer.
 * 2. Scene: see about-earth.js (the star figure above a realistic Earth).
 * 3. Expertise cards deal in when they reach the screen.
 */
(() => {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (window.Space) Space.set({ bright: 0, speed: 0 }, true);
  requestAnimationFrame(() => document.body.classList.add('is-ready'));

  // ---------- 1 · Hero ----------
  const hero = document.querySelector('.ab-hero');
  const left = hero?.querySelector('[data-role-left]');
  const right = hero?.querySelector('[data-role-right]');
  const ROLES = [['Interaction', 'Designer'], ['UX/UI', 'Designer'], ['Product', 'Designer']];
  const HOLD = 2600;                 // ms each role stays on screen

  // Write a word as letters that fade in one after another
  function letters(el, text, offset = 0) {
    el.classList.remove('is-out');
    el.replaceChildren(...[...text].map((c, i) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.style.setProperty('--i', i + offset);
      s.textContent = c;
      return s;
    }));
  }

  if (hero && left && right) {
    let role = 0;
    letters(left, ROLES[0][0]);
    letters(right, ROLES[0][1], ROLES[0][0].length);

    // Fade the current role out letter by letter, then bring the next one in
    const next = () => {
      left.classList.add('is-out');
      right.classList.add('is-out');
      const outTime = 600 + (ROLES[role][0].length + ROLES[role][1].length) * 35;
      setTimeout(() => {
        role = (role + 1) % ROLES.length;
        const [a, b] = ROLES[role];
        letters(left, a);
        letters(right, b, a.length);
      }, outTime);
    };
    if (!reduceMotion) setInterval(next, HOLD + 1600);
    else {
      let i = 0;
      setInterval(() => {
        i = (i + 1) % ROLES.length;
        left.textContent = ROLES[i][0];
        right.textContent = ROLES[i][1];
      }, HOLD + 1600);
    }

    // The astronaut turns with the pointer and the visor catches the light
    hero.addEventListener('pointerenter', () => hero.classList.add('is-hover'));
    hero.addEventListener('pointerleave', () => {
      hero.classList.remove('is-hover');
      hero.style.setProperty('--mx', 0);
      hero.style.setProperty('--my', 0);
    });
    if (!reduceMotion) {
      hero.addEventListener('pointermove', (e) => {
        const r = hero.getBoundingClientRect();
        hero.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
        hero.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
      }, { passive: true });
    }
    // the light that reveals the tools follows the pointer exactly
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty('--cx', `${e.clientX - r.left}px`);
      hero.style.setProperty('--cy', `${e.clientY - r.top}px`);
    }, { passive: true });
  }

  // ---------- 3 · Expertise ----------
  const cards = document.querySelector('.xcards');
  if (cards) {
    cards.querySelectorAll('.xcard').forEach((c, i) => c.style.setProperty('--n', i));
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { cards.classList.add('is-in'); io.disconnect(); }
    }, { rootMargin: '0px 0px -15% 0px' });
    io.observe(cards);
  }
})();
