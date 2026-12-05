/* Slow motion: press and hold anywhere (except the footer, whose press speeds
 * up the clouds) and the whole page eases into slow motion: the starfield,
 * the portrait and the CSS animations run at about a quarter speed, and the
 * music drops into a tape slowdown (js/sound.js). Letting go eases it back.
 * A short hold is needed, so ordinary clicks never trigger it.
 *
 * Other scripts read window.GGTime.scale (1 = normal) and multiply their
 * frame time by it; js/sound.js is told how far into slow motion we are.
 * Loaded before the scripts that animate.
 */
window.GGTime = (() => {
  const state = { scale: 1, amount: 0 };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return state;

  const SLOWEST = 0.25;   // the speed at full slow motion
  const HOLD = 180;       // ms before a press counts as a hold
  let target = 0;
  let timer = 0;
  let running = false;
  let last = 0;

  addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest?.('.cta-footer, input, textarea, select')) return;
    clearTimeout(timer);
    timer = setTimeout(() => { target = 1; kick(); }, HOLD);
  });
  const release = () => { clearTimeout(timer); target = 0; kick(); };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  addEventListener('blur', release);

  function kick() {
    if (running) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }

  // CSS animations (clouds, twinkles, grain) follow the same speed
  function cssRate(r) {
    for (const a of document.getAnimations()) {
      if (a.effect?.target?.closest?.('.cta-footer.is-rushing')) continue;
      if (a.updatePlaybackRate) a.updatePlaybackRate(r); else a.playbackRate = r;
    }
  }

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    // into slow motion briskly, back out a little more gently
    const k = 1 - Math.exp(-dt * (target > state.amount ? 5 : 3));
    state.amount += (target - state.amount) * k;
    if (Math.abs(target - state.amount) < 0.002) state.amount = target;
    state.scale = 1 - (1 - SLOWEST) * state.amount;
    cssRate(state.scale);
    window.GGSound?.slow(state.amount);
    if (state.amount !== target) requestAnimationFrame(frame);
    else running = false;
  }

  return state;
})();
