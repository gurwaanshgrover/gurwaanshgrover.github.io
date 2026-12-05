/* Hero: the portrait rebuilt as a dense 3D cloud of coloured particles, centred on screen.
 * - When the loader ends, its GG mark is swapped for stars in the same shape,
 *   which then burst apart and fly into the figure.
 * - Head and shoulders only, set high so it never sits behind the statement.
 * - Each particle takes a tone of the footer's night sky from the photo's brightness
 *   (indigo shadows, royal-blue mid-tones, cloud-blue highlights), dense enough to read as a photo.
 * - The figure turns with the mouse; near the pointer its particles scatter,
 *   showing what it is made of, and settle back when the pointer moves on.
 * - Scrolling dissolves the statement, then the figure drifts toward the viewer
 *   and fades before the project orbit appears.
 */
(() => {
  const hero = document.querySelector('.hero');
  if (!hero) return;

  const stage = hero.querySelector('.hero__stage');
  const canvas = hero.querySelector('.hero__figure');
  const statement = hero.querySelector('.hero__statement');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });

  // Portrait source. A transparent PNG works best; for an opaque photo the light
  // studio background is keyed out (and `oval` clips to the photo's frame).
  // A head-and-shoulders cut-out (transparent PNG), centred and facing the viewer
  const PORTRAIT = {
    src: 'assets/portrait-face.png?v=3',   // versioned: the file has been replaced before
    oval: null,
  };

  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

  if (!gl) {
    hero.classList.add('no-webgl');
    return;
  }

  // ---------- GL helpers ----------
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

  const CLIP = 'vec4 clip(vec2 px){ return vec4(px.x / uRes.x * 2.0 - 1.0, 1.0 - px.y / uRes.y * 2.0, 0.0, 1.0); }';

  // Figure stars
  const figureProg = program(`
    attribute vec3 aPos;
    attribute vec3 aStart; // a point on the GG logo, in logo units (y up)
    attribute vec4 aData;  // brightness, size, delay, tint
    attribute vec3 aColor; // the particle's colour in the finished figure
    uniform vec2 uRes, uOrigin, uRot, uMouse;
    uniform float uPush, uReach, uCover;
    uniform vec3 uLogo;    // logo → figure units: offset xy, scale z
    uniform float uScale, uTime, uAssemble, uDpr, uFade;
    varying vec3 vColor;
    varying float vAlpha;
    ${CLIP}
    void main() {
      // Each star starts as part of the loader's GG mark and flies into the figure
      float k = clamp((uAssemble - aData.z) / 0.55, 0.0, 1.0);
      k = k * k * (3.0 - 2.0 * k);
      vec3 s = vec3(aStart.xy * uLogo.z + uLogo.xy, aStart.z);
      // a gentle outward arc on the way, so the logo "bursts" rather than slides
      vec2 mid = (s.xy + aPos.xy) * 0.5;
      vec3 p = mix(s, aPos, k);
      p.xy += normalize(mid + 1e-4) * sin(k * 3.14159) * 0.12;
      p.x += 0.002 * sin(uTime * 1.4 + aData.z * 50.0) * k;
      p.y += 0.002 * cos(uTime * 1.1 + aData.w * 40.0) * k;
      // the mouse only turns the finished figure, never the logo
      vec2 rot = uRot * k;
      float cy = cos(rot.x), sy = sin(rot.x);
      p.xz = vec2(cy * p.x + sy * p.z, -sy * p.x + cy * p.z);
      float cp = cos(rot.y), sp = sin(rot.y);
      p.yz = vec2(cp * p.y - sp * p.z, sp * p.y + cp * p.z);
      float f = 3.0 / (3.0 - p.z);
      vec2 scr = uOrigin + vec2(p.x, -p.y) * f * uScale;
      // near the pointer the particles are blown outward, each its own way
      vec2 away = scr - uMouse;
      float near = uPush * k * exp(-dot(away, away) / (uReach * uReach));
      vec2 dir = normalize(away + vec2(sin(aData.w * 91.0), cos(aData.z * 77.0)) * uReach * 0.35);
      scr += dir * near * uReach * (0.25 + 0.6 * fract(aData.w * 13.0 + aData.z * 7.0));
      gl_Position = clip(scr);
      gl_PointSize = mix(2.2, aData.y * uCover, k) * uDpr * f * (1.0 + near * 1.2);
      float twinkle = 0.9 + 0.1 * sin(uTime * 2.0 + aData.z * 90.0 + aData.w * 20.0);
      vAlpha = mix(0.75, aData.x * twinkle, k) * uFade * (1.0 - near * 0.25);
      // the scattered ones catch a little starlight
      vec3 c = mix(aColor, vec3(0.75, 0.85, 1.0), near * 0.6);
      vColor = mix(vec3(1.0), c, k);
    }`, `
    precision mediump float;
    varying vec3 vColor;
    varying float vAlpha;
    void main() {
      float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5));
      float m = a * a * vAlpha;
      gl_FragColor = vec4(vColor * m, m); // premultiplied: the canvas is composited over the page
    }`);

  // ---------- Portrait → star cloud ----------
  let figureBuf = null;
  let figureCount = 0;
  let figureRows = 400;   // the photo's height in pixels: one row of particles each
  let pointsReady = false;

  // A random point inside the GG mark, in the loader's SVG units (y down, centred).
  // Same geometry as the loader: two rings (r 105–175, centres ±115) cut by the
  // diagonal, the right ring being the left one rotated 180°, plus the bar.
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

  function buildFigure(m) {
    const { w, h, lum, keep } = m;
    const rowMin = new Float32Array(h).fill(Infinity);
    const rowMax = new Float32Array(h).fill(-Infinity);
    let sumX = 0;
    let count = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!keep[y * w + x]) continue;
      rowMin[y] = Math.min(rowMin[y], x);
      rowMax[y] = Math.max(rowMax[y], x);
      sumX += x;
      count++;
    }
    const pivotX = sumX / count;
    const at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && keep[y * w + x];
    // stars assemble outward from the chest
    const hx = pivotX;
    const hy = h * 0.4;

    // Sharpen the face: local contrast (pixel minus its blurred neighbourhood), then
    // stretch to the full range so glasses, eyes and beard read as real darks
    const blur = new Float32Array(w * h);
    const R = 3;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let sum = 0;
      let n = 0;
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
        if (!at(x + dx, y + dy)) continue;
        sum += lum[(y + dy) * w + x + dx];
        n++;
      }
      blur[y * w + x] = n ? sum / n : lum[y * w + x];
    }
    const sharp = new Float32Array(w * h);
    const kept = [];
    for (let i = 0; i < w * h; i++) {
      if (!keep[i]) continue;
      sharp[i] = lum[i] + 0.6 * (lum[i] - blur[i]);
      kept.push(sharp[i]);
    }
    kept.sort((a, b) => a - b);
    const lo = kept[Math.floor(kept.length * 0.01)];
    const hi = kept[Math.floor(kept.length * 0.995)];
    const tone = (i) => clamp01((sharp[i] - lo) / Math.max(hi - lo, 1e-3));

    // the head gets twice the stars, finer and brighter, so the face holds its shape;
    // the chest blends in gradually (no seam), and the photo's side edges dissolve
    const faceOf = (y) => 1 - smooth(0.62, 0.8, y / h);
    const reps = new Uint8Array(w * h);
    let total = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!keep[i]) continue;
      reps[i] = Math.random() < faceOf(y) ? 2 : 1;
      total += reps[i];
    }
    // the body's roundness comes from each row's width; smoothed over neighbouring
    // rows so the surface has no steps (a step would open a seam as the figure turns)
    const sHalf = new Float32Array(h);
    const sMid = new Float32Array(h);
    {
      const R2 = Math.round(h * 0.06);
      for (let y = 0; y < h; y++) {
        let hs = 0, ms = 0, n = 0;
        for (let k = -R2; k <= R2; k++) {
          const yy = y + k;
          if (yy < 0 || yy >= h || rowMax[yy] < rowMin[yy]) continue;
          hs += (rowMax[yy] - rowMin[yy]) / 2;
          ms += (rowMax[yy] + rowMin[yy]) / 2;
          n++;
        }
        sHalf[y] = n ? Math.max(hs / n, 1) : 1;
        sMid[y] = n ? ms / n : w / 2;
      }
    }

    // brightness becomes the footer's night sky (css/cta.css): its indigo
    // (#0a1a66) in the shadows, the deep royal blue above the clouds in the
    // mid-tones, then the clouds' soft blue and blue-white on the highlights
    const RAMP = [
      [0.00, [0.03, 0.05, 0.20]],
      [0.22, [0.05, 0.13, 0.48]],
      [0.45, [0.10, 0.34, 0.82]],
      [0.66, [0.30, 0.54, 0.93]],
      [0.84, [0.56, 0.70, 0.91]],
      [1.00, [0.89, 0.92, 0.97]],
    ];
    const tint = (L) => {
      for (let r = 1; r < RAMP.length; r++) {
        if (L <= RAMP[r][0]) {
          const [a0, c0] = RAMP[r - 1];
          const [a1, c1] = RAMP[r];
          const t = (L - a0) / (a1 - a0);
          return c0.map((v, j) => v + (c1[j] - v) * t);
        }
      }
      return RAMP[RAMP.length - 1][1];
    };
    const data = new Float32Array(total * 13);
    let o = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let rep = 0; rep < reps[y * w + x]; rep++) {
      if (!keep[y * w + x]) continue;
      const L = tone(y * w + x);
      const face = faceOf(y);
      const side = smooth(0, 0.12, x / w) * smooth(0, 0.12, 1 - x / w);
      const edge = !at(x + 2, y) || !at(x - 2, y) || !at(x, y + 2) || !at(x, y - 2);
      // rounded body: depth from how far the pixel is from the row's centre line
      const half = sHalf[y];
      const u = (x - sMid[y]) / half;
      const depth = Math.sqrt(Math.max(0, 1 - u * u)) * (half / h) * 0.8;
      // lower body and the cut-off sides dissolve into dust
      const fade = (1 - smooth(0.62, 0.92, y / h)) * (0.25 + 0.75 * side);
      const scatter = 1 - fade;
      const sparkle = Math.random() < 0.006;

      data[o++] = (x - pivotX + Math.random() - 0.5) / h + (Math.random() - 0.5) * scatter * 0.14;
      data[o++] = 0.5 - (y + Math.random() - 0.5) / h + (Math.random() - 0.6) * scatter * 0.12;
      data[o++] = depth + (Math.random() - 0.5) * (0.01 + scatter * 0.12);

      const [lx, ly] = logoPoint();
      data[o++] = lx;
      data[o++] = -ly;
      data[o++] = (Math.random() - 0.5) * 0.02;

      // nearly solid, like a photo: the colour carries the shading, and the light
      // sweater is held back a little so the face leads
      const bright = (sparkle ? 1 : 1 - 0.1 * (1 - face) * L) * (side < 1 ? side : 1);
      data[o++] = bright * (0.15 + 0.85 * fade);
      data[o++] = sparkle ? 2.4 : 1.95 + 0.35 * (1 - face);
      const dist = Math.hypot(x - hx, y - hy) / h;
      data[o++] = Math.min(0.45, dist * 0.55 + Math.random() * 0.1);
      data[o++] = Math.random();
      const col = sparkle ? [0.85, 0.9, 1] : tint(Math.pow(L, 0.85));
      const rim = edge ? 0.45 : 0;
      data[o++] = col[0] * (1 - rim) + 0.6 * rim;
      data[o++] = col[1] * (1 - rim) + 0.66 * rim;
      data[o++] = col[2] * (1 - rim) + 1.0 * rim;
    }

    figureBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, figureBuf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    figureCount = total;
    figureRows = h;
    pointsReady = true;
  }

  const img = new Image();
  img.onload = () => buildFigure(GGPortrait.mask(img, PORTRAIT.oval));
  img.src = PORTRAIT.src;

  // ---------- Layout & input ----------
  let W, H, dpr, figH;
  const origin = { x: 0, y: 0 };
  const logo = { x: 0, y: 0, s: 1 };

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = stage.clientWidth;
    H = stage.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const mobile = W < 720;
    // head and shoulders in the upper part of the stage, clear of the statement below
    figH = mobile ? Math.min(H * 0.4, W * 0.62) : Math.min(H * 0.54, W * 0.5);
    origin.x = W / 2;
    origin.y = H * (mobile ? 0.36 : 0.37);
    hero.style.setProperty('--fig-h', figH + 'px');

    // Where the loader's logo sits (same sizing rule as .loader__mark, centred on screen)
    const markW = Math.min(W * 0.94, Math.max(W * 0.47, 340), H * 1.21);
    const unit = markW / 900;
    logo.x = (W / 2 - origin.x) / figH;
    logo.y = (origin.y - H / 2) / figH;
    logo.s = unit / figH;
    measureWords();
  }

  // ---------- Statement: split into words for the scroll animation ----------
  // The statement is set in three fixed lines (.hero__line); each keeps its words
  const words = [];
  {
    const text = statement.textContent.trim().replace(/\s+/g, ' ');
    const lines = [...statement.querySelectorAll('.hero__line')].map((l) => l.textContent.trim());
    statement.setAttribute('aria-label', text);
    statement.textContent = '';
    let i = 0;
    (lines.length ? lines : [text]).forEach((line) => {
      const row = document.createElement('span');
      row.className = 'hero__line';
      row.setAttribute('aria-hidden', 'true');
      line.split(/\s+/).forEach((w) => {
        const outer = document.createElement('span');
        outer.className = 'word';
        const inner = document.createElement('span');
        inner.className = 'word__inner';
        inner.style.setProperty('--i', i++);
        inner.textContent = w;
        outer.appendChild(inner);
        row.append(outer, ' ');
        words.push({ el: outer, inner, dx: 0, dy: 0, hot: 0 });
      });
      statement.append(row);
    });
  }

  // ---------- Statement: words near the pointer turn ultra bold ----------
  const pointer = { x: -1e4, y: -1e4 };
  addEventListener('pointermove', (e) => { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { pointer.x = pointer.y = -1e4; });
  function heatWords(dt, active) {
    const k = 1 - Math.exp(-dt * 7);
    const reach = Math.max(140, Math.min(W, H) * 0.2);
    for (const w of words) {
      let target = 0;
      if (active) {
        const r = w.el.getBoundingClientRect();
        const d = Math.hypot(pointer.x - (r.left + r.width / 2), (pointer.y - (r.top + r.height / 2)) * 1.6);
        target = 1 - smooth(reach * 0.25, reach, d);
      }
      const hot = w.hot + (target - w.hot) * k;
      if (Math.abs(hot - w.hot) < 1e-4 && hot === target) continue;
      w.hot = Math.abs(hot - target) < 0.002 ? target : hot;
      w.inner.style.setProperty('--hot', w.hot.toFixed(3));
      w.inner.classList.toggle('is-hot', w.hot > 0.02);
    }
  }

  // Each word's offset from the statement's centre (untransformed layout)
  function measureWords() {
    for (const w of words) w.el.style.transform = '';
    lastScroll = -1;
    const box = statement.getBoundingClientRect();
    const scale = box.width / statement.offsetWidth || 1;
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    for (const w of words) {
      const r = w.el.getBoundingClientRect();
      w.dx = (r.left + r.width / 2 - cx) / scale;
      w.dy = (r.top + r.height / 2 - cy) / scale;
    }
  }

  // Scroll progress through the tall hero: words drift apart (more horizontally,
  // like spacing opening up), the block zooms toward the viewer, and words fade one by one
  let lastScroll = -1;
  // Scrolling away: the words carry on round the same circle they came in on,
  // through its second half, drifting outward and fading; crisp throughout
  function scrollStatement(p) {
    if (p === lastScroll) return;
    lastScroll = p;
    statement.style.transform = 'translate(-50%, -50%)';
    statement.style.filter = '';
    if (p <= 0) {
      for (const w of words) { w.el.style.transform = ''; w.el.style.opacity = ''; }
      return;
    }
    const c = arcCentres();
    words.forEach((w, i) => {
      const local = clamp01((p - (i / words.length) * 0.4) / 0.6);
      const e = local * local;
      placeOnArc(w, c, e * Math.PI, 1 + 0.35 * e);
      w.el.style.opacity = (1 - smooth(0.45, 1, local)).toFixed(3);
    });
  }

  // the statement's centre and the vortex's, in the same (viewport) frame
  function arcCentres() {
    const b = statement.getBoundingClientRect();
    const st = stage.getBoundingClientRect();
    return { sx: b.left + b.width / 2, sy: b.top + b.height / 2, cx: st.left + W / 2, cy: st.top + H * 0.46 };
  }

  // a word turned `turn` radians round the vortex's centre from its place,
  // `spread` times further out
  function placeOnArc(w, { sx, sy, cx, cy }, turn, spread) {
    const px = sx + w.dx - cx;
    const py = sy + w.dy - cy;
    const r = Math.hypot(px, py) * spread;
    const a = Math.atan2(py, px) + turn;
    w.el.style.transform = `translate(${(cx + Math.cos(a) * r - (sx + w.dx)).toFixed(1)}px, ${(cy + Math.sin(a) * r - (sy + w.dy)).toFixed(1)}px)`;
  }

  // Intro, after the figure has formed: each word swings in along half a turn
  // round the vortex's centre, with the spin of the stars, and stops crisp in
  // its place; one after another, left to right (t: 0 → 1)
  let introFrom = null;
  function introStatement(t) {
    statement.style.transform = 'translate(-50%, -50%)';
    statement.style.filter = '';
    statement.style.opacity = '';
    if (!introFrom) introFrom = arcCentres();
    words.forEach((w, i) => {
      const local = clamp01((t - (i / words.length) * 0.45) / 0.55);
      const e = 1 - Math.pow(1 - local, 3);
      placeOnArc(w, introFrom, -(1 - e) * Math.PI, 1 + 0.35 * (1 - e));
      w.el.style.opacity = Math.min(1, local * 2.5).toFixed(3);
    });
  }

  // the pointer, relative to the stage: its scatter fades in while it moves over
  // the figure and fades out when it rests or leaves
  const mouse = { x: -1e4, y: -1e4, push: 0, target: 0, moved: 0 };
  stage.addEventListener('pointermove', (e) => {
    const r = stage.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
    mouse.target = 1;
    mouse.moved = performance.now();
  }, { passive: true });
  stage.addEventListener('pointerleave', () => { mouse.target = 0; });

  const rot = { yaw: 0, pitch: 0 };
  const rotTarget = { yaw: 0, pitch: 0 };
  addEventListener('pointermove', (e) => {
    rotTarget.yaw = (e.clientX / W - 0.5) * 0.7;
    rotTarget.pitch = (e.clientY / H - 0.5) * 0.18;
  }, { passive: true });

  // ---------- Timeline ----------
  let time = 0;
  let loadedAt = null;
  let assembleFrom = null;
  // The intro starts once the figure has formed; scrolling skips straight to its end
  const INTRO_DELAY = 2.9;
  const INTRO_TIME = 3.2;
  let introAt = null;
  let introDone = reduceMotion;
  statement.style.opacity = introDone ? '' : '0';

  document.addEventListener('gg:loaded', () => {
    loadedAt = time;
    document.body.classList.add('is-loaded');
    // Slow, zoomed-in tunnel centred behind the statement so it never pulls focus;
    // it stays dark while the figure forms and fades in with the statement
    Space.set({ bright: introDone ? 0.45 : 0, speed: 0.3, zoom: 1.45 });
    measureWords();
  });

  function bind(prog, buf, attrs, stride) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    let offset = 0;
    for (const [name, size] of attrs) {
      const loc = gl.getAttribLocation(prog.p, name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride * 4, offset * 4);
      offset += size;
    }
  }

  function unbindAll() {
    for (let i = 0; i < 5; i++) gl.disableVertexAttribArray(i);
  }

  let last = performance.now();
  function frame(now) {
    // slowed while the visitor holds the pointer down (js/slowmo.js)
    const dt = Math.min((now - last) / 1000, 0.05) * (window.GGTime?.scale ?? 1);
    last = now;
    time += dt;

    const k = 1 - Math.exp(-dt * 3);
    // the scatter eases in fast and settles back slowly once the pointer rests
    if (now - mouse.moved > 900) mouse.target = 0;
    mouse.push += (mouse.target - mouse.push) * (1 - Math.exp(-dt * (mouse.target > mouse.push ? 6 : 1.6)));
    if (reduceMotion) mouse.push = 0;
    const sway = reduceMotion ? 0 : Math.sin(time * 0.4) * 0.12;
    rot.yaw += (rotTarget.yaw + sway - rot.yaw) * k;
    rot.pitch += (rotTarget.pitch - rot.pitch) * k;

    // Scroll through the tall hero: the statement dissolves first, then the figure
    // drifts toward the viewer and fades, handing over to the project orbit
    const range = hero.offsetHeight - H;
    const p = range > 0 ? clamp01(-hero.getBoundingClientRect().top / range) : 0;
    const away = smooth(0.35, 0.95, p);
    const fade = 1 - away;

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    if (loadedAt !== null) {
      // Figure assembles once both the loader and the portrait are ready
      if (pointsReady && assembleFrom === null) assembleFrom = time;
      if (assembleFrom !== null) {
        // hold the logo shape for a beat, then burst into the figure
        const assemble = reduceMotion ? 1 : clamp01((time - assembleFrom - 0.25) / 2.6);
        gl.useProgram(figureProg.p);
        unbindAll();
        bind(figureProg, figureBuf, [['aPos', 3], ['aStart', 3], ['aData', 4], ['aColor', 3]], 13);
        const u = figureProg.u;
        gl.uniform2f(u.uRes, canvas.width, canvas.height);
        gl.uniform2f(u.uOrigin, origin.x * dpr, origin.y * dpr);
        gl.uniform2f(u.uRot, rot.yaw, rot.pitch);
        gl.uniform3f(u.uLogo, logo.x, logo.y, logo.s);
        gl.uniform1f(u.uScale, figH * dpr * (1 + away * 0.35));
        gl.uniform1f(u.uTime, time);
        gl.uniform1f(u.uAssemble, assemble);
        gl.uniform1f(u.uDpr, dpr);
        gl.uniform1f(u.uFade, fade);
        gl.uniform2f(u.uMouse, mouse.x * dpr, mouse.y * dpr);
        gl.uniform1f(u.uPush, mouse.push);
        // on a big screen each photo row spans more pixels: grow the particles to keep it solid
        gl.uniform1f(u.uCover, Math.max(1, (figH / figureRows) / 1.15));
        gl.uniform1f(u.uReach, Math.max(36, figH * 0.06) * dpr);   // the scatter's reach (60% of the first version)
        gl.drawArrays(gl.POINTS, 0, figureCount);
      }

      // Vortex stays centred on the stage, with a dark core behind the statement
      const top = stage.getBoundingClientRect().top;
      Space.set({ cx: W / 2, cy: top + H * 0.46, hole: Math.min(W, H) * 0.2 });

      // Intro first (figure alone, then the statement settles in), then the scroll takes over
      if (!introDone && assembleFrom !== null && introAt === null && time - assembleFrom > INTRO_DELAY) introAt = time;
      if (!introDone && (p > 0.02 || (introAt !== null && time - introAt >= INTRO_TIME))) {
        introDone = true;
        statement.style.opacity = '';
        lastScroll = -1;
      }
      heatWords(dt, introDone && p < 0.12);
      let light = 1;
      if (introDone) {
        // The statement and the moving background fade early so the figure has the stage
        scrollStatement(clamp01(p / 0.5));
      } else {
        const t = introAt === null ? 0 : clamp01((time - introAt) / INTRO_TIME);
        // ease in and out: it lingers large and soft, then glides down and sharpens
        light = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        if (introAt === null) statement.style.opacity = '0';
        else introStatement(t);
      }
      Space.set({ bright: 0.45 * light * (1 - smooth(0, 0.4, p)) });
    }

    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);
})();
