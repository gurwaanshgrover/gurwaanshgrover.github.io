/* Ambient score
 * An original score generated live with Web Audio, in the spirit of a
 * space-film soundtrack: pipe-organ chords that swell and recede over a deep
 * drone, a steady organ arpeggio that builds over long cycles, and a quiet
 * clock ticking on every beat, all in a cathedral-sized reverb.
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
  const BEAT = 60 / 72;             // seconds per beat: slow and patient
  const BAR = BEAT * 4;
  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

  // A minor: Am · Fmaj7 · C · E — two bars each. The arpeggio walks
  // root, fifth, octave, fifth of each chord.
  const CHORDS = [
    { root: 45, pad: [57, 60, 64, 69], arp: [69, 76, 81, 76] },
    { root: 41, pad: [53, 57, 60, 64], arp: [65, 72, 77, 72] },
    { root: 48, pad: [55, 60, 64, 67], arp: [72, 79, 84, 79] },
    { root: 40, pad: [52, 56, 59, 64], arp: [64, 71, 76, 71] },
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
    reverb.buffer = impulse(7, 2.2);      // a big stone hall
    wet = ctx.createGain();
    wet.gain.value = 0.62;
    wet.connect(reverb).connect(master);

    // dotted-eighth echo feeding the reverb
    delay = ctx.createDelay(2);
    delay.delayTime.value = BEAT * 0.75;
    const fb = ctx.createGain();
    fb.gain.value = 0.3;
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 2400;
    delay.connect(tone).connect(fb).connect(delay);
    tone.connect(master);
    tone.connect(wet);
  }

  // A pipe-organ voice: a stack of pure harmonics through a soft filter
  const STOPS = [[1, 1], [2, 0.45], [3, 0.2], [4, 0.12], [0.5, 0.35]];
  function organ(notes, t, len, level, bright) {
    const out = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 0.5;
    lp.frequency.setValueAtTime(900 + 1800 * bright, t);
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(level, t + Math.min(1.6, len * 0.3));   // slow swell in
    out.gain.setValueAtTime(level, t + len * 0.8);
    out.gain.linearRampToValueAtTime(0, t + len + 2.2);                     // long release
    lp.connect(out);
    out.connect(master);
    out.connect(wet);
    for (const n of notes) {
      for (const [mult, gain] of STOPS) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.value = midi(n) * mult;
        o.detune.value = (Math.random() - 0.5) * 4;
        g.gain.value = gain / notes.length;
        o.connect(g).connect(lp);
        o.start(t);
        o.stop(t + len + 2.4);
      }
    }
  }

  // one note of the arpeggio: a short organ stab
  function pipe(n, t, dur, level) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + 0.03);
    g.gain.linearRampToValueAtTime(level * 0.6, t + dur * 0.8);
    g.gain.linearRampToValueAtTime(0, t + dur + 0.25);
    g.connect(master);
    g.connect(delay);
    g.connect(wet);
    for (const [mult, gain] of [[1, 1], [2, 0.4], [3, 0.12]]) {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = midi(n) * mult;
      og.gain.value = gain;
      o.connect(og).connect(g);
      o.start(t);
      o.stop(t + dur + 0.3);
    }
  }

  // the deep drone under each chord
  function drone(n, t, len) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = midi(n - 12);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.14, t + 2);
    g.gain.setValueAtTime(0.14, t + len - 0.5);
    g.gain.linearRampToValueAtTime(0, t + len + 1.5);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + len + 1.6);
  }

  // a clock: a tiny dry click on every beat
  let noiseBuf = null;
  function clock(t, level) {
    if (!noiseBuf) {
      const len = Math.round(ctx.sampleRate * 0.02);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 6);
    }
    const src = ctx.createBufferSource();
    const hp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    src.buffer = noiseBuf;
    hp.type = 'bandpass';
    hp.frequency.value = 3400;
    hp.Q.value = 2.5;
    g.gain.value = level;
    src.connect(hp).connect(g).connect(master);
    src.start(t);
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
    // the music breathes in long cycles of 16 bars, building then easing off
    const swell = 0.5 - 0.5 * Math.cos((bar % 16) / 16 * Math.PI * 2);
    const intro = Math.min(1, bar / 4);
    if (bar % 2 === 0) {
      organ(chord.pad, t, BAR * 2, 0.11 + 0.05 * swell, swell);
      drone(chord.root, t, BAR * 2);
    }
    // the arpeggio comes in after the first chord and grows with the swell
    if (bar >= 2) {
      for (let step = 0; step < 8; step++) {
        const n = chord.arp[step % chord.arp.length];
        pipe(n, t + step * BEAT / 2, BEAT / 2, (0.02 + 0.05 * swell) * intro);
      }
    }
    for (let b = 0; b < 4; b++) clock(t + b * BEAT, 0.035 * intro);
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
