/* Ambient score
 * An original, slowly evolving soundtrack generated live with Web Audio:
 * warm detuned pads over a minor progression, a soft echoing pluck and a
 * gentle sub pulse, all through a long synthetic reverb.
 * On by default (from the first interaction the browser allows); the
 * header's sound button stops and restarts it, and "off" is remembered.
 * While it's on, every click also makes a soft droplet note, and tiles
 * and buttons answer the mouse with a quieter one.
 */
(() => {
  const button = document.querySelector('[data-sound-toggle]');
  if (!button || !(window.AudioContext || window.webkitAudioContext)) {
    button?.remove();
    return;
  }

  const KEY = 'gg-sound';
  const VOLUME = 0.42;
  const BEAT = 60 / 112;            // seconds per beat
  const BAR = BEAT * 4;
  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

  // A minor: Am9 · Fmaj7 · C(add9) · G6 — two bars each
  const CHORDS = [
    { root: 45, pad: [57, 60, 64, 71], arp: [69, 72, 76, 79, 83] },
    { root: 41, pad: [53, 57, 60, 64], arp: [65, 69, 72, 76, 81] },
    { root: 48, pad: [55, 60, 62, 64], arp: [67, 72, 74, 76, 79] },
    { root: 43, pad: [55, 59, 62, 64], arp: [67, 71, 74, 76, 79] },
  ];

  let ctx, master, wet, delay, taps, playing = false, timer = 0, nextBar = 0, bar = 0;

  const store = (v) => { try { localStorage.setItem(KEY, v); } catch {} };
  const stored = () => { try { return localStorage.getItem(KEY); } catch { return null; } };

  function impulse(seconds, decay) {
    const rate = ctx.sampleRate, len = rate * seconds;
    const buf = ctx.createBuffer(2, len, rate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 3;
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(comp).connect(ctx.destination);

    // click taps skip the music's fade so they're heard straight away
    taps = ctx.createGain();
    taps.gain.value = 0.5;
    taps.connect(comp);

    const reverb = ctx.createConvolver();
    reverb.buffer = impulse(5, 2.6);
    wet = ctx.createGain();
    wet.gain.value = 0.55;
    wet.connect(reverb).connect(master);

    // dotted-eighth echo feeding the reverb
    delay = ctx.createDelay(2);
    delay.delayTime.value = BEAT * 0.75;
    const fb = ctx.createGain();
    fb.gain.value = 0.38;
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 2400;
    delay.connect(tone).connect(fb).connect(delay);
    tone.connect(master);
    tone.connect(wet);
  }

  function pad(notes, t, len) {
    const out = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 0.7;
    lp.frequency.setValueAtTime(500, t);
    lp.frequency.linearRampToValueAtTime(1400, t + len * 0.5);
    lp.frequency.linearRampToValueAtTime(600, t + len);
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(0.06, t + len * 0.3);
    out.gain.setValueAtTime(0.06, t + len * 0.7);
    out.gain.linearRampToValueAtTime(0, t + len + 1.5);
    lp.connect(out);
    out.connect(master);
    out.connect(wet);
    for (const n of notes) {
      for (const detune of [-7, 7]) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = midi(n);
        o.detune.value = detune;
        o.connect(lp);
        o.start(t);
        o.stop(t + len + 1.6);
      }
    }
  }

  function pluck(n, t, level) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.value = midi(n);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    o.connect(g);
    g.connect(master);
    g.connect(delay);
    g.connect(wet);
    o.start(t);
    o.stop(t + 1.3);
  }

  function sub(n, t) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = midi(n - 12);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, t + BEAT * 1.8);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + BEAT * 2);
  }

  // A soft droplet: a rounded sine note from the score's key, a faint
  // overtone, a gentle attack and a long tail into the reverb
  const TAP_NOTES = [76, 79, 81, 84];   // E5 G5 A5 C6, A minor pentatonic
  function tap() {
    if (!ctx || !playing || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    const note = TAP_NOTES[Math.floor(Math.random() * TAP_NOTES.length)];
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1800;
    lp.Q.value = 0.5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.14, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    lp.connect(g);
    g.connect(taps);
    g.connect(wet);
    for (const [mult, level] of [[1, 1], [2, 0.12]]) {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = midi(note) * mult;
      og.gain.value = level;
      o.connect(og).connect(lp);
      o.start(t);
      o.stop(t + 0.75);
    }
  }

  // Hover: a whisper of the same droplet, higher and much quieter, as the
  // pointer enters a tile or button
  const HOVER_NOTES = [88, 91, 93];     // E6 G6 A6
  const HOVERABLE = 'a, button, [role="button"], summary, .work-card, .xcard, .ct-row, .hz-cards__list > li';
  let hovered = null;
  let lastHover = 0;
  function hover(e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    const el = e.target.closest?.(HOVERABLE);
    if (el === hovered) return;
    hovered = el;
    if (!el || !ctx || !playing || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    if (t - lastHover < 0.07) return;   // skimming across many items stays quiet
    lastHover = t;
    const o = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = midi(HOVER_NOTES[Math.floor(Math.random() * HOVER_NOTES.length)]);
    lp.type = 'lowpass';
    lp.frequency.value = 2200;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.045, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    o.connect(lp).connect(g);
    g.connect(taps);
    g.connect(wet);
    o.start(t);
    o.stop(t + 0.45);
  }

  // Lay down one bar of music starting at time t
  function scheduleBar(t) {
    const chord = CHORDS[Math.floor(bar / 2) % CHORDS.length];
    const intro = Math.min(1, bar / 8);        // the pluck and sub ease in
    if (bar % 2 === 0) pad(chord.pad, t, BAR * 2);
    for (let step = 0; step < 8; step++) {
      if (Math.random() < 0.35 + 0.35 * intro && (step % 2 === 0 || Math.random() < 0.4)) {
        const n = chord.arp[Math.floor(Math.random() * chord.arp.length)];
        pluck(n, t + step * BEAT / 2, 0.05 * intro + 0.015);
      }
    }
    if (bar >= 4) for (let b = 0; b < 4; b += 2) sub(chord.root, t + b * BEAT);
    bar++;
  }

  function tick() {
    while (nextBar < ctx.currentTime + 1.5) {
      scheduleBar(nextBar);
      nextBar += BAR;
    }
  }

  async function play() {
    if (!ctx) build();
    await ctx.resume();
    playing = true;
    if (nextBar < ctx.currentTime) nextBar = ctx.currentTime + 0.1;
    tick();
    clearInterval(timer);
    timer = setInterval(tick, 250);
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
    master.gain.linearRampToValueAtTime(VOLUME, ctx.currentTime + 4);
    render();
  }

  function stop() {
    playing = false;
    render();
    if (!ctx) return;
    clearInterval(timer);
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.2);
    setTimeout(() => { if (!playing) ctx.suspend(); }, 1300);
  }

  // The button shows what the visitor wants (on unless they turned it off),
  // even in the moment before the browser lets the music start
  let wanted = stored() !== 'off';

  function render() {
    button.setAttribute('aria-pressed', String(wanted));
    button.setAttribute('aria-label', wanted ? 'Turn background music off' : 'Turn background music on');
  }

  button.addEventListener('click', () => {
    wanted = !wanted;
    if (wanted) { play(); store('on'); } else { stop(); store('off'); }
  });

  // On by default unless the visitor turned it off. Browsers only allow
  // sound after a gesture, so try straight away and otherwise start on the
  // first click, tap or key press anywhere on the page.
  if (wanted) {
    const events = ['pointerdown', 'keydown', 'touchend'];
    const resume = (e) => {
      if (e?.target?.closest?.('[data-sound-toggle]')) return;
      events.forEach((ev) => removeEventListener(ev, resume, true));
      if (wanted && !playing) play();
    };
    events.forEach((ev) => addEventListener(ev, resume, true));

    build();
    ctx.resume().then(() => { if (ctx.state === 'running' && !playing) resume(); }).catch(() => {});
  }

  // Every click (or keyboard activation) taps while sound is on
  addEventListener('click', tap, true);
  addEventListener('pointerover', hover, { passive: true });

  // Go quiet while the tab is in the background
  document.addEventListener('visibilitychange', () => {
    if (!ctx || !playing) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();
  });

  render();
})();
