/* Ambient score
 * An original space score generated live with Web Audio, in the mood of a
 * slow interstellar film cue: pipe-organ chords in A minor over a deep drone,
 * a dry clock ticking on every beat, a soft repeating organ figure that
 * enters, rises an octave and swells with a wordless choir, then falls back
 * to the organ and the clock. One journey is 32 bars (about two minutes)
 * and it loops.
 * On by default (from the first interaction the browser allows); the
 * header's sound button stops and restarts it, and "off" is remembered.
 * While it's on, every click also makes a soft droplet note, and tiles
 * and buttons answer the mouse with a quieter one.
 * Slow motion (js/slowmo.js calls GGSound.slow): a tape slowdown, where the
 * sound muffles and washes into the reverb, and the notes still to come play
 * at half tempo and a little lower.
 */
(() => {
  const button = document.querySelector('[data-sound-toggle]');
  if (!button || !(window.AudioContext || window.webkitAudioContext)) {
    button?.remove();
    return;
  }

  const KEY = 'gg-sound';
  const VOLUME = 0.42;
  const BASE_BEAT = 60 / 70;        // seconds per beat: slow, like a clock in an empty hall
  let BEAT = BASE_BEAT;
  let BAR = BEAT * 4;
  let pitch = 1;                    // lowered in slow motion
  const JOURNEY = 32;               // bars before it loops
  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12) * pitch;
  const ramp = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a)));

  // A minor: Am · F · C · Em (i · VI · III · v), two bars each.
  // `arp` is the organ figure: chord tones from the middle of the keyboard.
  const CHORDS = [
    { root: 33, pad: [57, 60, 64, 69], arp: [69, 72, 76] },
    { root: 29, pad: [53, 57, 60, 65], arp: [69, 72, 77] },
    { root: 36, pad: [55, 60, 64, 67], arp: [67, 72, 76] },
    { root: 28, pad: [55, 59, 64, 67], arp: [67, 71, 76] },
  ];
  const ARP_ORDER = [0, 2, 1, 2, 0, 2, 1, 2];   // one bar of eighths: a patient, rocking figure

  let ctx, master, wet, delay, taps, pads, tape, playing = false, timer = 0, nextBar = 0, bar = 0;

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
    // the "tape": wide open normally, closing down in slow motion
    tape = ctx.createBiquadFilter();
    tape.type = 'lowpass';
    tape.frequency.value = 18000;
    tape.Q.value = 0.7;
    master.connect(tape).connect(comp).connect(ctx.destination);

    // click taps skip the music's fade so they're heard straight away
    taps = ctx.createGain();
    taps.gain.value = 0.5;
    taps.connect(comp);

    const reverb = ctx.createConvolver();
    reverb.buffer = impulse(7, 2.2);      // a big stone hall
    wet = ctx.createGain();
    wet.gain.value = 0.55;
    wet.connect(reverb).connect(master);

    // pads and organ share a bus that ducks under the kick, so the groove breathes
    pads = ctx.createGain();
    pads.connect(master);
    pads.connect(wet);

    // dotted-eighth echo feeding the reverb
    delay = ctx.createDelay(2);
    delay.delayTime.value = BEAT * 0.75;
    const fb = ctx.createGain();
    fb.gain.value = 0.34;
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 2600;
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
    lp.frequency.setValueAtTime(800 + 2000 * bright, t);
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(level, t + Math.min(2.2, len * 0.35));   // slow swell in
    out.gain.setValueAtTime(level, t + len * 0.8);
    out.gain.linearRampToValueAtTime(0, t + len + 2.4);                       // long release
    lp.connect(out);
    out.connect(pads);
    for (const n of notes) {
      for (const [mult, gain] of STOPS) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.value = midi(n) * mult;
        o.detune.value = (Math.random() - 0.5) * 5;
        g.gain.value = gain / notes.length;
        o.connect(g).connect(lp);
        o.start(t);
        o.stop(t + len + 2.6);
      }
    }
  }

  // A wordless choir: detuned saws shaped into an "ah" by two formant filters
  function choir(notes, t, len, level) {
    const out = ctx.createGain();
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(level, t + len * 0.45);
    out.gain.linearRampToValueAtTime(0, t + len + 1.8);
    const f1 = ctx.createBiquadFilter();
    const f2 = ctx.createBiquadFilter();
    f1.type = f2.type = 'bandpass';
    f1.frequency.value = 760;
    f2.frequency.value = 1180;
    f1.Q.value = f2.Q.value = 7;
    f1.connect(out);
    f2.connect(out);
    out.connect(pads);
    for (const n of notes) {
      for (const cents of [-9, 0, 9]) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.value = midi(n + 12);
        o.detune.value = cents;
        g.gain.value = 0.5 / notes.length;
        o.connect(g);
        g.connect(f1);
        g.connect(f2);
        o.start(t);
        o.stop(t + len + 2);
      }
    }
  }

  // the deep drone under each chord
  function drone(n, t, len, level) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = midi(n);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + 2);
    g.gain.setValueAtTime(level, t + len - 0.5);
    g.gain.linearRampToValueAtTime(0, t + len + 1.5);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + len + 1.6);
  }

  // one note of the organ figure: the organ's stops, short and breathing
  function organNote(n, t, len, level, bright) {
    const out = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900 + 2200 * bright;
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(level, t + 0.03);
    out.gain.setValueAtTime(level, t + len * 0.7);
    out.gain.linearRampToValueAtTime(0, t + len + 0.25);
    lp.connect(out);
    out.connect(pads);
    out.connect(delay);
    for (const [mult, gain] of STOPS) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = midi(n) * mult;
      g.gain.value = gain;
      o.connect(g).connect(lp);
      o.start(t);
      o.stop(t + len + 0.3);
    }
  }

  // a deep, soft swell on the first beat of the louder bars, like a far timpani
  function boom(t, level) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(70, t);
    o.frequency.exponentialRampToValueAtTime(38, t + 1.2);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
    o.connect(g);
    g.connect(master);
    g.connect(wet);
    o.start(t);
    o.stop(t + 2.5);
  }

  // short bursts of filtered noise: the clock tick and the hats
  let noiseBuf = null;
  function noise(t, level, { freq, q = 1, type = 'bandpass', len = 0.02 }) {
    if (!noiseBuf) {
      const n = Math.round(ctx.sampleRate * 0.12);
      noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    src.buffer = noiseBuf;
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    g.gain.setValueAtTime(level, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(f).connect(g).connect(master);
    if (type === 'highpass') g.connect(wet);
    src.start(t);
    src.stop(t + len + 0.01);
  }
  // the clock: a dry tick and a lower tock, alternating
  const clock = (t, level, tock) => noise(t, level, { freq: tock ? 2300 : 3600, q: 6, len: 0.025 });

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

  // Lay down one bar of music starting at time t. Where we are in the
  // 32-bar journey decides which layers play:
  //   0–7 organ chords, drone, the clock · 8–15 the organ figure enters
  //   16–27 it rises an octave, the choir and the low swells come in
  //   28–31 everything falls back to the organ and the clock
  function scheduleBar(t) {
    const s = bar % JOURNEY;
    const chord = CHORDS[Math.floor(bar / 2) % CHORDS.length];
    const first = bar < JOURNEY ? Math.min(1, bar / 3) : 1;              // gentle very first entry
    const rise = s >= 16 && s < 28 ? ramp(s, 16, 26) : 0;
    const settle = s >= 28;

    if (bar % 2 === 0) {
      organ(chord.pad, t, BAR * 2, (0.12 + 0.06 * rise) * first, 0.3 + 0.6 * rise);
      drone(chord.root, t, BAR * 2, 0.15);
      if (s >= 16 && s < 28) choir(chord.pad, t, BAR * 2, 0.06 * rise);
    }

    // the organ figure: in from bar 8, an octave higher as it rises
    if (s >= 8 && !settle) {
      const level = 0.06 * ramp(s, 8, 12) * (1 + 0.6 * rise);
      for (let step = 0; step < 8; step++) {
        const n = chord.arp[ARP_ORDER[step]];
        const when = t + step * BEAT / 2;
        organNote(n, when, BEAT * 0.45, level * (step % 2 ? 0.75 : 1), 0.3 + 0.5 * rise);
        if (rise > 0.3) organNote(n + 12, when, BEAT * 0.45, level * 0.5 * rise, 0.6);
      }
    }
    if (rise > 0.2 && s % 2 === 0) boom(t, 0.22 * rise);

    for (let b = 0; b < 4; b++) {
      clock(t + b * BEAT, (0.05 - 0.015 * rise) * first, b % 2 === 1);
    }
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

  // Slow motion, 0 (normal) → 1 (fully slowed)
  let slowAmount = 0;
  function slow(amount) {
    slowAmount = amount;
    BEAT = BASE_BEAT * (1 + amount);
    BAR = BEAT * 4;
    pitch = Math.pow(2, (-2 * amount) / 12);          // up to two semitones down
    if (!ctx) return;
    const t = ctx.currentTime;
    tape.frequency.setTargetAtTime(18000 * Math.pow(600 / 18000, amount), t, 0.08);
    wet.gain.setTargetAtTime(0.55 + 0.45 * amount, t, 0.1);
  }
  window.GGSound = { slow, get slowAmount() { return slowAmount; } };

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
