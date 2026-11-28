/* Constellation panels (contact + resume): opened by any [data-open="<id>"] trigger. */
(() => {
  let open = null;
  let returnFocus = null;

  function show(id) {
    const panel = document.getElementById(`panel-${id}`);
    if (!panel || open === panel) return;
    if (open) hide();
    returnFocus = document.activeElement;
    open = panel;
    panel.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => panel.classList.add('is-open')));
    panel.querySelector('[data-close]').focus({ preventScroll: true });
  }

  function hide() {
    if (!open) return;
    const panel = open;
    open = null;
    panel.classList.remove('is-open');
    setTimeout(() => { if (open !== panel) panel.hidden = true; }, 500);
    returnFocus?.focus({ preventScroll: true });
  }

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-open]');
    if (trigger) {
      e.preventDefault();
      show(trigger.dataset.open);
      return;
    }
    if (open && (e.target.closest('[data-close]') || e.target === open)) hide();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hide();
  });
})();
