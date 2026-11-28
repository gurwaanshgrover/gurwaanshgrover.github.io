/* Header: Menu dropdown, active-section dot, and the round button that
 * pauses the moving background. */
(() => {
  const toggle = document.querySelector('[data-menu-toggle]');
  const menu = document.getElementById('site-menu');
  const label = toggle?.querySelector('[data-menu-label]');
  if (!toggle || !menu) return;

  // ---------- Dropdown ----------
  // Wrap each label and add the arrow that slides in on hover
  for (const a of menu.querySelectorAll('.menu__link')) {
    const label = document.createElement('span');
    label.className = 'menu__label';
    label.textContent = a.textContent;
    a.textContent = '';
    a.append(label);
    a.insertAdjacentHTML('beforeend',
      '<svg class="menu__arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>');
  }

  let hideTimer = 0;
  function setOpen(open) {
    clearTimeout(hideTimer);
    toggle.setAttribute('aria-expanded', String(open));
    label.textContent = open ? 'Close' : 'Menu';
    if (open) {
      menu.hidden = false;
      requestAnimationFrame(() => menu.classList.add('is-open'));
    } else {
      menu.classList.remove('is-open');
      hideTimer = setTimeout(() => { menu.hidden = true; }, 350);
    }
  }

  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
  document.addEventListener('click', (e) => {
    if (toggle.getAttribute('aria-expanded') === 'true' && !e.target.closest('.nav__actions')) setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      toggle.focus();
    }
  });

  // ---------- Active section (homepage) ----------
  const links = [...menu.querySelectorAll('[data-section]')];
  const sections = ['home', 'projects', 'about']
    .map((id) => ({ id, el: document.getElementById(id) }))
    .filter((s) => s.el);
  if (sections.length) {
    const experience = document.getElementById('experience');
    const mark = () => {
      const probe = window.innerHeight * 0.4;
      let current = 'home';
      for (const s of sections) if (s.el.getBoundingClientRect().top <= probe) current = s.id;
      // Experience belongs to About
      if (experience && experience.getBoundingClientRect().top <= probe) current = 'about';
      for (const a of links) {
        if (a.dataset.section === current) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      }
    };
    addEventListener('scroll', mark, { passive: true });
    mark();
  }

  // ---------- Motion toggle ----------
  const motion = document.querySelector('[data-motion-toggle]');
  if (motion && window.Space) {
    motion.addEventListener('click', () => {
      const paused = motion.getAttribute('aria-pressed') !== 'true';
      motion.setAttribute('aria-pressed', String(paused));
      motion.setAttribute('aria-label', paused ? 'Resume background motion' : 'Pause background motion');
      Space.pause(paused);
    });
  }
})();
