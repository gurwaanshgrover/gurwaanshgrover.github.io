/* Ambient score
 * An original score generated live with Web Audio: a space-film opening
 * (pipe-organ swells over a deep drone and a quiet clock tick) that slowly
 * grows into a hypnotic, melodic deep-house groove (a rippling pluck
 * arpeggio, a soft four-on-the-floor kick the pads breathe against, an
 * off-beat sub bass, airy hats and a wordless choir), then breaks down and
 * builds again. One journey is 64 bars (about two minutes) and it loops.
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
  const BEAT = 60 / 116;            // seconds per beat: an unhurried deep-house pulse
  const BAR = BEAT * 4;
  const JOURNEY = 64;               // bars before it loops
  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
  const ramp = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a)));

  // C minor: Cm · Ab · Eb · Bb (i · VI · III · VII), two bars each.
  // `arp` is the rippling pluck line: chord tones an octave up.
  const CHORDS = [
    { root: 36, pad: [55, 60, 63, 67], arp: [72, 75, 79, 84] },
    { root: 32, pad: [56, 60, 63, 68], arp: [72, 75, 80, 84] },
    { root: 39, pad: [55, 58, 63, 67], arp: [70, 75, 79, 82] },
    { root: 34, pad: [53, 58, 62, 65], arp: [70, 74, 77, 82] },
  ];
  const ARP_ORDER = [0, 2, 1, 3, 2, 0, 3, 1, 0, 2, 1, 3, 2, 3, 1, 2];   // one bar of 16ths

  let ctx, master, wet, delay, taps, pads, playing = false, timer = 0, nextBar = 0, bar = 0;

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

  // one ripple of the arpeggio: a soft saw pluck whose filter snaps shut
  function pluck(n, t, level, cutoff) {
    const o = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    o.type = 'sawtooth';
    o2.type = 'triangle';
    o.frequency.value = midi(n);
    o2.frequency.value = midi(n);
    o.detune.value = 6;
    lp.type = 'lowpass';
    lp.Q.value = 4;
    lp.frequency.setValueAtTime(cutoff, t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(180, cutoff * 0.18), t + 0.22);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
    o.connect(lp);
    o2.connect(lp);
    lp.connect(g);
    g.connect(master);
    g.connect(delay);
    g.connect(wet);
    for (const osc of [o, o2]) { osc.start(t); osc.stop(t + 0.36); }
  }

  // a soft, round kick, and the pads ducking out of its way
  function kick(t, level) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(118, t);
    o.frequency.exponentialRampToValueAtTime(44, t + 0.14);
    g.gain.setValueAtTime(level, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + 0.52);
    pads.gain.setValueAtTime(0.5, t);
    pads.gain.linearRampToValueAtTime(1, t + BEAT * 0.7);
  }

  // the off-beat sub bass
  function bass(n, t, level) {
    const o = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    o.type = 'sine';
    o2.type = 'triangle';
    o.frequency.value = midi(n);
    o2.frequency.value = midi(n);
    lp.type = 'lowpass';
    lp.frequency.value = 420;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + BEAT * 0.45);
    o.connect(g);
    o2.connect(lp).connect(g);
    g.connect(master);
    for (const osc of [o, o2]) { osc.start(t); osc.stop(t + BEAT * 0.5); }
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
  const clock = (t, level) => noise(t, level, { freq: 3400, q: 2.5, len: 0.02 });
  const hat = (t, level) => noise(t, level, { freq: 7800, type: 'highpass', len: 0.05 });

  // A soft droplet: a rounded sine note from the score's key, a faint
  // overtone, a gentle attack and a long tail into the reverb
  const TAP_NOTES = [75, 79, 82, 84];   // Eb5 G5 Bb5 C6, C minor pentatonic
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
  const HOVER_NOTES = [87, 91, 94];     // Eb6 G6 Bb6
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
  // 64-bar journey decides which layers play:
  //   0–7 organ, drone, clock · 8–15 the arpeggio ripples in
  //   16–31 kick, then bass and hats · 32–39 breakdown, the choir rises
  //   40–55 the full groove · 56–63 everything eases back to the organ
  function scheduleBar(t) {
    const s = bar % JOURNEY;
    const chord = CHORDS[Math.floor(bar / 2) % CHORDS.length];
    const first = bar < JOURNEY ? Math.min(1, bar / 3) : 1;              // gentle very first entry
    const groove = (s >= 16 && s < 32) || (s >= 40 && s < 58);
    const breakdown = s >= 32 && s < 40;
    const outro = s >= 56;

    if (bar % 2 === 0) {
      const organLevel = groove ? 0.075 : breakdown ? 0.15 : 0.12;
      organ(chord.pad, t, BAR * 2, organLevel * first, breakdown ? 1 : 0.4 + 0.4 * ramp(s, 8, 32));
      drone(chord.root, t, BAR * 2, groove ? 0.09 : 0.14);
      if (s >= 32 && s < 56) choir(chord.pad, t, BAR * 2, 0.05 * (breakdown ? ramp(s, 32, 38) : 1));
    }

    // the arpeggio: in from bar 8, its filter opening over the journey
    if (s >= 8 && !(outro && s >= 62)) {
      const level = 0.05 * ramp(s, 8, 14) * (outro ? 1 - ramp(s, 56, 62) : 1);
      const cutoff = breakdown ? 900 : s < 16 ? 700 + 900 * ramp(s, 8, 16) : 1600 + 2400 * ramp(s, 16, 48);
      for (let step = 0; step < 16; step++) {
        const n = chord.arp[ARP_ORDER[step]];
        const accent = step % 4 === 0 ? 1 : 0.7;
        pluck(n, t + step * BEAT / 4, level * accent, cutoff);
      }
    }

    for (let b = 0; b < 4; b++) {
      const beat = t + b * BEAT;
      if (groove) kick(beat, s < 18 || s >= 56 ? 0.45 : 0.6);
      if (groove && (s >= 20 && s < 32 || s >= 42 && s < 58)) bass(chord.root + 12, beat + BEAT / 2, 0.22);
      if (groove && (s >= 24 && s < 32 || s >= 44 && s < 56)) {
        hat(beat + BEAT / 2, 0.05);
        hat(beat + BEAT * 0.75, 0.018);
      }
      clock(beat, (groove ? 0.016 : 0.034) * first);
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
