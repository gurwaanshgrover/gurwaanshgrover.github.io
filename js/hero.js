/* Hero: the statement set in thousands of dots that fill the stage, like a dot-matrix poster.
 * - When the loader ends, its GG mark is swapped for dots in the same shape, which
 *   burst apart and morph into the statement, sweeping in from left to right.
 * - Near the pointer the dots part like a lens: a hole opens and the dots crowd
 *   into a ring that catches the site's nebula colours (on touch, where you tap).
 * - A click or tap sends a ripple through the dots; so does clicking an illustration.
 * - The illustrations around the edge drift with the pointer (parallax by depth).
 * - Scrolling scatters the dots toward the edges and fades them before the work appears.
 */
(() => {
  const hero = document.querySelector('.hero');
  if (!hero) return;

  const stage = hero.querySelector('.hero__stage');
  const canvas = hero.querySelector('.hero__dots');
  const arts = [...hero.querySelectorAll('.art')];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });

  const TEXT = {
    wide: ['Enter the world of', 'a designer creating', 'AI experiences'],
    narrow: ['Enter the', 'world of a', 'designer', 'creating AI', 'experiences'],
  };
  const FONT = '700 100px "Inter Tight", "Inter", system-ui, sans-serif';

  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

  if (!gl) {
    hero.classList.add('no-webgl');
    document.addEventListener('gg:loaded', () => document.body.classList.add('is-loaded'));
    return;
  }

  // ---------- GL ----------
  function program(vs, fs) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const name = gl.getActiveUniform(p, i).name;
      u[name] = gl.getUniformLocation(p, name);
    }
    return { p, u };
  }

  // Everything is in CSS pixels of the stage; the shader turns them into clip space
  const dots = program(`
    attribute vec2 aTo;    // the dot's place in the statement
    attribute vec2 aFrom;  // a point on the loader's GG mark
    attribute vec2 aRnd;
    uniform vec2 uRes, uMouse, uWave;
    uniform float uDpr, uSize, uTime, uMorph, uLens, uReach, uWaveT, uAway;
    varying vec3 vColor;
    varying float vAlpha;

    vec3 nebula(float t) {
      // the site's gradient: cloud blue, violet, pink, peach (and back)
      vec3 a = vec3(0.56, 0.69, 1.0), b = vec3(0.60, 0.48, 1.0), c = vec3(1.0, 0.54, 0.66), d = vec3(1.0, 0.75, 0.48);
      t = fract(t) * 4.0;
      if (t < 1.0) return mix(a, b, t);
      if (t < 2.0) return mix(b, c, t - 1.0);
      if (t < 3.0) return mix(c, d, t - 2.0);
      return mix(d, a, t - 3.0);
    }

    void main() {
      vec2 centre = uRes * 0.5;
      // morph: a sweep from left to right, each dot on a slight outward arc
      float delay = (aTo.x / uRes.x) * 0.5 + aRnd.x * 0.18;
      float k = clamp((uMorph - delay) / 0.32, 0.0, 1.0);
      k = k * k * (3.0 - 2.0 * k);
      vec2 p = mix(aFrom, aTo, k);
      vec2 mid = (aFrom + aTo) * 0.5 - centre;
      p += normalize(mid + 1e-3) * sin(k * 3.14159) * uRes.y * (0.08 + 0.1 * aRnd.y);
      // the finished text breathes a little
      p += vec2(sin(uTime * 1.3 + aRnd.x * 40.0), cos(uTime * 1.1 + aRnd.y * 40.0)) * 0.35 * k;

      // lens: dots inside the reach are pushed out, leaving a hole and a crowded ring
      vec2 d = p - uMouse;
      float r = length(d);
      float lens = uLens * k * (1.0 - smoothstep(0.0, uReach, r));
      p += (r > 0.001 ? d / r : vec2(0.0)) * lens * uReach * 0.55;
      float ring = uLens * k * (1.0 - smoothstep(uReach * 0.5, uReach * 1.15, length(p - uMouse)));

      // ripple from a click: a ring travelling outward, fading as it goes
      vec2 w = p - uWave;
      float wr = length(w);
      float front = uWaveT * uRes.y * 1.1;
      float wave = exp(-pow((wr - front) / (uReach * 0.5), 2.0)) * exp(-uWaveT * 1.6) * step(0.0, uWaveT);
      p += (wr > 0.001 ? w / wr : vec2(0.0)) * wave * uReach * 0.35;

      // scrolling away: the dots scatter outward and drift up
      p += (p - centre) * uAway * (0.5 + 1.2 * aRnd.x) + vec2(aRnd.y - 0.5, -0.6) * uAway * uRes.y * 0.4;

      gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, 0.0, 1.0);
      float lit = max(ring, wave);
      gl_PointSize = uSize * uDpr * (1.0 + 0.5 * lit) * mix(0.7, 1.0, k);

      // a soft band of light sweeps across the words now and then
      float band = smoothstep(0.75, 1.0, sin((aTo.x * 0.6 + aTo.y) / uRes.x * 3.0 - uTime * 0.7));
      vec3 base = vec3(0.70, 0.72, 0.80) + band * 0.18;
      vec3 tint = nebula(atan(d.y, d.x) / 6.28318 + uTime * 0.05);
      vColor = mix(vec3(1.0), mix(base, tint, clamp(lit * 1.4, 0.0, 1.0)), k);
      vAlpha = mix(0.9, 0.62 + 0.25 * band + 0.5 * lit + 0.1 * aRnd.y, k) * (1.0 - smoothstep(0.2, 0.9, uAway));
    }`, `
    precision mediump float;
    varying vec3 vColor;
    varying float vAlpha;
    void main() {
      float a = 1.0 - smoothstep(0.32, 0.5, length(gl_PointCoord - 0.5));
      float m = a * vAlpha;
      gl_FragColor = vec4(vColor * m, m);   // premultiplied: the canvas sits over the page
    }`);

  // ---------- The loader's GG mark (same geometry as js/loader.js) ----------
  function inGG(x, y) {
    const inLeft = (px, py) => {
      const r = Math.hypot(px + 115, py);
      if (r < 105 || r > 175) return false;
      return py >= -36 || px < 83.8 + (py + 300) * (-201.6 / 264);
    };
    return inLeft(x, y) || inLeft(-x, -y) || (Math.abs(x) <= 116 && Math.abs(y) <= 35);
  }

  function logoPoint() {
    for (;;) {
      const x = (Math.random() * 2 - 1) * 290;
      const y = (Math.random() * 2 - 1) * 175;
      if (inGG(x, y)) return [x, y];
    }
  }

  // ---------- Statement → dots ----------
  let W = 0, H = 0, dpr = 1, cell = 6;
  let buf = null, count = 0;
  const probe = document.createElement('canvas');
  const pctx = probe.getContext('2d', { willReadFrequently: true });

  function build() {
    // fill as much of the stage as the screen's shape allows: three long lines on a
    // wide screen, five short ones on a tall one, whichever sets the bigger type
    pctx.font = FONT;
    const lh = 0.92;
    const fit = (lines) => {
      const widest = Math.max(...lines.map((l) => pctx.measureText(l.toUpperCase()).width));
      return Math.min(100 * W * 0.9 / widest, H * 0.66 / (lines.length * lh));
    };
    const narrow = fit(TEXT.narrow) > fit(TEXT.wide);
    const lines = narrow ? TEXT.narrow : TEXT.wide;
    const size = fit(lines);
    // a dot every few pixels, scaled with the type so each letter is ~14 dots tall
    cell = Math.max(3.2, Math.min(9, size / 13));

    probe.width = Math.ceil(W);
    probe.height = Math.ceil(H);
    pctx.clearRect(0, 0, W, H);
    pctx.fillStyle = '#fff';
    pctx.textAlign = 'center';
    pctx.textBaseline = 'middle';
    pctx.font = FONT.replace('100px', size.toFixed(1) + 'px');
    if ('letterSpacing' in pctx) pctx.letterSpacing = (size * -0.01).toFixed(1) + 'px';
    const cy = H * 0.5;
    lines.forEach((l, i) => pctx.fillText(l.toUpperCase(), W / 2, cy + (i - (lines.length - 1) / 2) * size * lh));

    const px = pctx.getImageData(0, 0, probe.width, probe.height).data;
    const pts = [];
    const cols = Math.floor(W / cell);
    const rows = Math.floor(H / cell);
    const ox = (W - cols * cell) / 2 + cell / 2;
    const oy = (H - rows * cell) / 2 + cell / 2;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = ox + c * cell;
      const y = oy + r * cell;
      if (px[(Math.round(y) * probe.width + Math.round(x)) * 4 + 3] > 110) pts.push(x, y);
    }

    // where the loader's mark sits (same sizing rule as .loader__mark, centred on screen)
    const markW = Math.min(W * 0.94, Math.max(W * 0.47, 340), H * 1.21);
    const unit = markW / 900;
    count = pts.length / 2;
    const data = new Float32Array(count * 6);
    for (let i = 0, o = 0; i < count; i++) {
      const [lx, ly] = logoPoint();
      data[o++] = pts[i * 2];
      data[o++] = pts[i * 2 + 1];
      data[o++] = W / 2 + lx * unit;
      data[o++] = H / 2 + ly * unit;
      data[o++] = Math.random();
      data[o++] = Math.random();
    }
    if (!buf) buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  }

  let fontReady = false;
  let built = { w: 0, h: 0 };
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = stage.clientWidth;
    H = stage.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    // phones resize as the address bar slides: only rebuild for a real change
    if (fontReady && (W !== built.w || Math.abs(H - built.h) > 80)) {
      build();
      built = { w: W, h: H };
    }
  }

  // ---------- Pointer ----------
  // the lens follows the pointer and opens while it moves, closing once it rests or leaves
  const mouse = { x: -1e4, y: -1e4, lens: 0, target: 0, moved: 0 };
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  const wave = { x: 0, y: 0, t: -1 };

  function local(e) {
    const r = stage.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }

  stage.addEventListener('pointermove', (e) => {
    [mouse.x, mouse.y] = local(e);
    mouse.target = 1;
    mouse.moved = performance.now();
    tilt.tx = mouse.x / W - 0.5;
    tilt.ty = mouse.y / H - 0.5;
  }, { passive: true });
  stage.addEventListener('pointerleave', () => { mouse.target = 0; tilt.tx = tilt.ty = 0; });
  stage.addEventListener('pointerdown', (e) => {
    [mouse.x, mouse.y] = local(e);
    mouse.target = 1;
    mouse.moved = performance.now();
    if (!reduceMotion) Object.assign(wave, { x: mouse.x, y: mouse.y, t: 0 });
  });

  // ---------- Timeline ----------
  let time = 0;
  let loadedAt = null;
  let morph = reduceMotion ? 1 : 0;
  const MORPH_TIME = 2.6;

  document.addEventListener('gg:loaded', () => {
    loadedAt = time;
    document.body.classList.add('is-loaded');
    // a slow, zoomed-in tunnel behind the words
    Space.set({ bright: 0.3, speed: 0.3, zoom: 1.45 });
  });

  let last = performance.now();
  function frame(now) {
    // slowed while the visitor holds the pointer down (js/slowmo.js)
    const dt = Math.min((now - last) / 1000, 0.05) * (window.GGTime?.scale ?? 1);
    last = now;
    time += dt;

    if (now - mouse.moved > 1400) mouse.target = 0;
    mouse.lens += (mouse.target - mouse.lens) * (1 - Math.exp(-dt * (mouse.target > mouse.lens ? 7 : 2)));
    if (wave.t >= 0) wave.t = wave.t > 3 ? -1 : wave.t + dt;

    // scroll through the tall hero: the dots scatter and the illustrations fly off
    const range = hero.offsetHeight - H;
    const p = range > 0 ? clamp01(-hero.getBoundingClientRect().top / range) : 0;
    const away = smooth(0.05, 1, p);

    // illustrations: parallax by depth, eased toward the pointer, pushed out on scroll
    tilt.x += (tilt.tx - tilt.x) * (1 - Math.exp(-dt * 4));
    tilt.y += (tilt.ty - tilt.y) * (1 - Math.exp(-dt * 4));
    stage.style.setProperty('--tx', tilt.x.toFixed(4));
    stage.style.setProperty('--ty', tilt.y.toFixed(4));
    stage.style.setProperty('--away', away.toFixed(4));

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    if (loadedAt !== null && count) {
      // hold the mark for a beat, then burst into the words
      if (!reduceMotion) morph = clamp01((time - loadedAt - 0.3) / MORPH_TIME);
      if (p > 0.02) morph = 1;
      hero.classList.toggle('is-formed', morph > 0.55);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(dots.p);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      let off = 0;
      for (const [name, size] of [['aTo', 2], ['aFrom', 2], ['aRnd', 2]]) {
        const loc = gl.getAttribLocation(dots.p, name);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 24, off * 4);
        off += size;
      }
      const u = dots.u;
      gl.uniform2f(u.uRes, W, H);
      gl.uniform2f(u.uMouse, mouse.x, mouse.y);
      gl.uniform2f(u.uWave, wave.x, wave.y);
      gl.uniform1f(u.uDpr, dpr);
      gl.uniform1f(u.uSize, cell * 0.66);
      gl.uniform1f(u.uTime, reduceMotion ? 0 : time);
      gl.uniform1f(u.uMorph, morph);
      gl.uniform1f(u.uLens, mouse.lens);
      gl.uniform1f(u.uReach, Math.max(70, Math.min(W, H) * 0.16));
      gl.uniform1f(u.uWaveT, wave.t);
      gl.uniform1f(u.uAway, away);
      gl.drawArrays(gl.POINTS, 0, count);

      const top = stage.getBoundingClientRect().top;
      Space.set({ cx: W / 2, cy: top + H / 2, hole: Math.min(W, H) * 0.2, bright: 0.3 * (1 - smooth(0, 0.8, p)) });
    }

    requestAnimationFrame(frame);
  }

  // clicking an illustration sends a ripple out from it
  for (const a of arts) {
    a.addEventListener('click', () => {
      const r = a.getBoundingClientRect();
      const s = stage.getBoundingClientRect();
      if (!reduceMotion) Object.assign(wave, { x: r.left + r.width / 2 - s.left, y: r.top + r.height / 2 - s.top, t: 0 });
    });
  }

  window.addEventListener('resize', resize);
  resize();
  // the dots are traced from the real typeface, so wait for it
  (document.fonts?.load(FONT) ?? Promise.resolve()).catch(() => {}).then(() => {
    fontReady = true;
    resize();
  });
  requestAnimationFrame(frame);
})();
