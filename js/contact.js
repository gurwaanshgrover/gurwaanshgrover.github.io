/* Contact page
 * 1. The porthole: a NASA photo of Earth at night that drifts slowly and
 *    shifts a little with the pointer, like looking out of a moving ship.
 *    It plays along: drag to look around, tap (or Enter) to send a signal,
 *    which ripples out from the tap and copies the email address.
 * 2. The "Get in touch" title is fitted to the full width of the page.
 * 3. The contact cards: a light that follows the pointer, and Copy buttons.
 */
(() => {
  if (window.Space) Space.set({ bright: 0.45, speed: 0.25, zoom: 1.5, hole: 260 }, true);
  requestAnimationFrame(() => document.body.classList.add('is-ready'));

  // ---------- Porthole parallax ----------
  const glass = document.querySelector('.ct-port__glass');
  if (glass && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    addEventListener('pointermove', (e) => {
      glass.style.setProperty('--mx', (e.clientX / innerWidth - 0.5).toFixed(3));
      glass.style.setProperty('--my', (e.clientY / innerHeight - 0.5).toFixed(3));
    }, { passive: true });
  }

  // ---------- Playing with the porthole ----------
  const port = document.querySelector('.ct-port');
  const signals = port?.querySelector('.ct-port__signals');
  const toast = port?.querySelector('.ct-port__toast');
  const EMAIL = 'groverkhush.2002@gmail.com';
  if (port && glass) {
    const look = { x: 0, y: 0 };
    let drag = null;

    const setLook = () => {
      glass.style.setProperty('--dx', look.x.toFixed(3));
      glass.style.setProperty('--dy', look.y.toFixed(3));
    };

    port.addEventListener('pointerdown', (e) => {
      drag = { x: e.clientX, y: e.clientY, lx: look.x, ly: look.y, moved: false };
      port.setPointerCapture(e.pointerId);
      port.classList.add('is-dragging');
    });
    port.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const r = port.getBoundingClientRect();
      const dx = (e.clientX - drag.x) / r.width;
      const dy = (e.clientY - drag.y) / r.height;
      if (Math.abs(dx) + Math.abs(dy) > 0.02) drag.moved = true;
      look.x = Math.max(-1, Math.min(1, drag.lx + dx * 2));
      look.y = Math.max(-1, Math.min(1, drag.ly + dy * 2));
      setLook();
    });
    const end = (e) => {
      if (!drag) return;
      const tapped = !drag.moved;
      drag = null;
      port.classList.remove('is-dragging');
      if (tapped && e.type === 'pointerup') transmit(e.clientX, e.clientY);
    };
    port.addEventListener('pointerup', end);
    port.addEventListener('pointercancel', end);
    port.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      const r = port.getBoundingClientRect();
      transmit(r.left + r.width / 2, r.top + r.height / 2);
    });

    // A signal: rings ripple out from the tap, the address is copied
    let toastTimer = 0;
    async function transmit(x, y) {
      const r = glass.getBoundingClientRect();
      for (let i = 0; i < 3; i++) {
        const ring = document.createElement('i');
        ring.style.left = `${x - r.left}px`;
        ring.style.top = `${y - r.top}px`;
        ring.style.animationDelay = `${i * 0.18}s`;
        signals.append(ring);
        setTimeout(() => ring.remove(), 1800 + i * 180);
      }
      let copied = false;
      try { await navigator.clipboard.writeText(EMAIL); copied = true; } catch {}
      toast.textContent = copied ? `Signal received ✦ ${EMAIL} copied` : `Signal received ✦ ${EMAIL}`;
      port.classList.add('is-transmitting');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => port.classList.remove('is-transmitting'), 2600);
    }
  }

  // ---------- Get in touch: cards ----------
  const cards = [...document.querySelectorAll('.ct-card')];
  for (const card of cards) {
    // a soft light follows the pointer across the card
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  }
  // Copy: puts the address on the clipboard and says so for a moment
  for (const btn of document.querySelectorAll('[data-copy]')) {
    btn.addEventListener('click', async () => {
      let ok = false;
      try { await navigator.clipboard.writeText(btn.dataset.copy); ok = true; } catch {}
      btn.textContent = ok ? 'Copied ✦' : btn.dataset.copy;
      btn.classList.toggle('is-done', ok);
      clearTimeout(btn.timer);
      btn.timer = setTimeout(() => { btn.textContent = 'Copy'; btn.classList.remove('is-done'); }, 1800);
    });
  }
  // the cards rise in as they come into view
  const cio = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); cio.unobserve(e.target); }
  }, { rootMargin: '0px 0px -10% 0px' });
  cards.forEach((c) => cio.observe(c));

  // ---------- Full-width title ----------
  const title = document.querySelector('.ct-links__title');
  const span = title?.querySelector('span');
  function fit() {
    if (!span) return;
    span.style.setProperty('--fit', '100px');
    span.style.setProperty('--fit', `${(title.clientWidth / span.scrollWidth) * 100 * 0.97}px`);
  }
  fit();
  addEventListener('resize', fit);
  document.fonts?.ready.then(fit);
})();
