/* About scene: the star figure from the home hero, standing above a realistic Earth.
 * One WebGL canvas, two passes:
 *   1. a full-screen shader: starfield, and the Earth seen from orbit (procedural
 *      continents and oceans, drifting clouds, day/night with city lights, and a
 *      blue atmosphere on the limb), slowly turning;
 *   2. the portrait as a cloud of stars, built the same way as hero.js, turning
 *      with the mouse.
 * Scrolling tells a short story: an astronaut falls from high orbit while
 * the camera drops toward the horizon (--fall), then the figure appears,
 * framed close on the face, with the name and then the statement
 * (--p on the section).
 */
(() => {
  const section = document.querySelector('.ab-scene');
  const canvas = section?.querySelector('.ab-scene__canvas');
  if (!canvas) return;
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: true });
  if (!gl) return;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };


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

  // ---------- Pass 1: space + Earth ----------
  const earth = program(`
    attribute vec2 aQuad;
    void main() { gl_Position = vec4(aQuad, 0.0, 1.0); }`, `
    precision highp float;
    uniform vec2 uRes;
    uniform float uTime, uLift, uDpr, uDrop;
    uniform vec2 uMouse;

    float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
    float noise(vec3 p) {
      vec3 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
    }
    float fbm(vec3 p) {
      float v = 0.0, a = 0.5;
      for (int i = 0; i < 6; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
      return v;
    }
    mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
    mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }

    void main() {
      vec2 px = gl_FragCoord.xy / uDpr;
      vec2 res = uRes / uDpr;
      // screen space with y up, origin at the centre of the bottom edge, in units of screen width
      vec2 p = vec2((px.x - res.x * 0.5) / res.x, px.y / res.x);

      // ---- plain deep space (no star field) ----
      vec3 col = vec3(0.012, 0.014, 0.025);

      // ---- the Earth, ray-traced from a camera in low orbit looking out to the horizon ----
      vec2 uv = (px - res * 0.5) / res.y;               // y up, screen height = 1
      float alt = 0.06 + min(uDrop, 1.0) * 0.55;         // camera altitude, in Earth radii (high orbit while falling)
      vec3 ro = vec3(0.0, 1.0 + alt, 0.0);
      float dep = acos(1.0 / (1.0 + alt));               // how far the horizon dips below level
      float hy = -0.5 + 0.30 + uLift * 0.06 - uDrop * 0.22; // horizon at 30% from the bottom, lower while falling
      float fov = 0.95;
      float pitch = -dep - atan(hy * fov);
      vec3 rd = normalize(vec3(uv.x * fov, uv.y * fov, 1.0));
      float cp = cos(pitch), sp = sin(pitch);
      rd = vec3(rd.x, rd.y * cp + rd.z * sp, -rd.y * sp + rd.z * cp);
      rd = rotY(uMouse.x * 0.08) * rd;
      vec3 sun = normalize(vec3(-0.35, 0.85, 0.4));

      float b = dot(ro, rd);
      float c2 = dot(ro, ro) - 1.0;
      float disc = b * b - c2;
      if (disc > 0.0 && -b - sqrt(disc) > 0.0) {
        float t = -b - sqrt(disc);
        vec3 n = normalize(ro + rd * t);
        // drift the ground slowly beneath us
        vec3 q = rotX(uTime * 0.006) * n;
        float h = fbm(q * 7.0 + 3.1);
        float land = smoothstep(0.50, 0.535, h);
        vec3 ocean = mix(vec3(0.01, 0.05, 0.13), vec3(0.02, 0.13, 0.26), smoothstep(0.34, 0.5, h));
        float dry = fbm(q * 14.0 + 9.0);
        vec3 ground = mix(vec3(0.09, 0.17, 0.07), vec3(0.40, 0.34, 0.21), smoothstep(0.45, 0.66, dry));
        ground = mix(ground, vec3(0.31, 0.28, 0.23), smoothstep(0.62, 0.76, h));
        vec3 surf = mix(ocean, ground, land);
        float cl = smoothstep(0.5, 0.74, fbm(rotX(uTime * 0.009) * n * 9.0 + vec3(0.0, 0.0, uTime * 0.01)));
        float diff = max(dot(n, sun), 0.0);
        vec3 lit = surf * (0.3 + 1.4 * diff);
        lit = mix(lit, vec3(0.95, 0.97, 1.0) * (0.3 + 0.85 * diff), cl * 0.9);
        // sun glint on open water
        vec3 hv = normalize(sun - rd);
        lit += (1.0 - land) * (1.0 - cl) * pow(max(dot(n, hv), 0.0), 80.0) * 0.8;
        // haze thickens towards the horizon
        float view = max(dot(n, -rd), 0.0);
        float haze = pow(1.0 - view, 5.0);
        col = mix(lit, vec3(0.42, 0.64, 1.0) * (0.55 + 0.6 * diff), clamp(haze * 1.1, 0.0, 0.92));
      } else {
        // the thin bright atmosphere just above the horizon
        float dmin = sqrt(max(dot(ro, ro) - b * b, 0.0)) - 1.0;
        float above = b < 0.0 ? dmin : length(ro) - 1.0;
        col += vec3(0.32, 0.56, 1.0) * exp(-max(above, 0.0) * 160.0) * 0.95;
        col += vec3(0.12, 0.2, 0.45) * exp(-max(above, 0.0) * 30.0) * 0.35;
      }

      // soft vignette
      vec2 sv = px / res;
      col *= 0.6 + 0.4 * smoothstep(1.15, 0.35, length((sv - vec2(0.5, 0.55)) * vec2(1.2, 1.0)));
      gl_FragColor = vec4(col, 1.0);
    }`);

  // ---------- Pass 2: the star figure (same look as hero.js) ----------
  const fig = program(`
    attribute vec3 aPos;
    attribute vec4 aData; // brightness, size, phase, tint
    uniform vec2 uRes, uOrigin, uRot;
    uniform float uScale, uTime, uDpr, uFade;
    varying vec3 vColor;
    varying float vAlpha;
    void main() {
      vec3 p = aPos;
      p.x += 0.002 * sin(uTime * 1.4 + aData.z * 50.0);
      p.y += 0.002 * cos(uTime * 1.1 + aData.w * 40.0);
      float cy = cos(uRot.x), sy = sin(uRot.x);
      p.xz = vec2(cy * p.x + sy * p.z, -sy * p.x + cy * p.z);
      float cp = cos(uRot.y), sp = sin(uRot.y);
      p.yz = vec2(cp * p.y - sp * p.z, sp * p.y + cp * p.z);
      float f = 3.0 / (3.0 - p.z);
      vec2 px = uOrigin + vec2(p.x, -p.y) * f * uScale;
      gl_Position = vec4(px.x / uRes.x * 2.0 - 1.0, 1.0 - px.y / uRes.y * 2.0, 0.0, 1.0);
      gl_PointSize = aData.y * uDpr * f;
      float twinkle = 0.75 + 0.25 * sin(uTime * 2.0 + aData.z * 90.0 + aData.w * 20.0);
      vAlpha = aData.x * twinkle * uFade;
      vColor = mix(vec3(0.42, 0.56, 1.0), vec3(1.0), aData.w);
    }`, `
    precision mediump float;
    varying vec3 vColor;
    varying float vAlpha;
    void main() {
      float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5));
      float m = a * a * vAlpha;
      gl_FragColor = vec4(vColor * m, m);
    }`);

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  let figBuf = null;
  let figCount = 0;
  const img = new Image();
  img.onload = () => {
    const m = GGPortrait.mask(img, { cx: 120, cy: 110, rx: 126, ry: 150 });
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
    const PER_PIXEL = 3;                 // denser, so the zoomed-in face stays clear
    const data = new Float32Array(count * PER_PIXEL * 7);
    let o = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let rep = 0; rep < PER_PIXEL; rep++) {
      if (!keep[y * w + x]) continue;
      const L = lum[y * w + x];
      const edge = !at(x + 2, y) || !at(x - 2, y) || !at(x, y + 2) || !at(x, y - 2);
      const half = Math.max((rowMax[y] - rowMin[y]) / 2, 1);
      const u = (x - (rowMax[y] + rowMin[y]) / 2) / half;
      const depth = Math.sqrt(Math.max(0, 1 - u * u)) * (half / h) * 0.8;
      const fade = 1 - smooth(0.66, 1, y / h);
      const scatter = 1 - fade;
      const sparkle = Math.random() < 0.012;
      data[o++] = (x - pivotX + Math.random() - 0.5) / h + (Math.random() - 0.5) * scatter * 0.14;
      data[o++] = 0.5 - (y + Math.random() - 0.5) / h + (Math.random() - 0.6) * scatter * 0.12;
      data[o++] = depth + (Math.random() - 0.5) * (0.01 + scatter * 0.12);
      const bright = sparkle ? 1 : edge ? 1 : 0.22 + 0.78 * Math.pow(L, 1.05);
      data[o++] = bright * (0.15 + 0.85 * fade);
      data[o++] = sparkle ? 3.6 : edge ? 2.6 : 1.7 + 1.4 * L;
      data[o++] = Math.random();
      data[o++] = sparkle ? 1 : edge ? 0.5 : L;
    }
    figBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, figBuf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    figCount = count * PER_PIXEL;
  };
  img.src = window.PORTRAIT_SRC || 'assets/portrait-source.png';

  // ---------- Layout & input ----------
  let W = 0;
  let H = 0;
  let dpr = 1;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }
  addEventListener('resize', resize);
  resize();

  const mouse = { x: 0, y: 0 };
  const eased = { x: 0, y: 0 };
  addEventListener('pointermove', (e) => {
    mouse.x = e.clientX / innerWidth - 0.5;
    mouse.y = e.clientY / innerHeight - 0.5;
  }, { passive: true });

  function attrib(prog, name, size, stride, offset) {
    const loc = gl.getAttribLocation(prog.p, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride * 4, offset * 4);
    return loc;
  }

  let time = 0;
  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    time += reduceMotion ? 0 : dt;
    const k = 1 - Math.exp(-dt * 3);
    eased.x += (mouse.x - eased.x) * k;
    eased.y += (mouse.y - eased.y) * k;

    const rect = section.getBoundingClientRect();
    if (rect.bottom > 0 && rect.top < innerHeight) {
      const p = clamp01(-rect.top / Math.max(rect.height - innerHeight, 1));
      // the story: the hero (p 0 → .05); the helmet becomes an astronaut
      // reaching out (→ .16) who holds a small Earth (.14 → .28); both fall
      // straight down as the camera drops and the big Earth rises (.3 → .54);
      // the face appears (.52 → .62), then the name and the statement (CSS)
      const heroOut = smooth(0.04, 0.12, p);
      const hold = smooth(0.05, 0.16, p);
      const globe = smooth(0.14, 0.28, p);
      const fall = smooth(0.3, 0.54, p);
      const drop = 1.7 * (1 - smooth(0.3, 0.56, p));   // > 1: Earth still below the screen
      const figFade = smooth(0.52, 0.62, p);
      const lift = smooth(0.6, 1, p);
      section.style.setProperty('--p', p.toFixed(4));
      section.style.setProperty('--a', heroOut.toFixed(4));
      section.style.setProperty('--hold', hold.toFixed(4));
      section.style.setProperty('--globe', globe.toFixed(4));
      section.style.setProperty('--fall', fall.toFixed(4));
      const chapter = p < 0.56 ? '01 · The leap' : '02 · Hello, Earth';
      if (section.dataset.chapter !== chapter) section.dataset.chapter = chapter;

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.disable(gl.BLEND);
      gl.useProgram(earth.p);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      const qLoc = attrib(earth, 'aQuad', 2, 2, 0);
      gl.uniform2f(earth.u.uRes, canvas.width, canvas.height);
      gl.uniform1f(earth.u.uTime, time);
      gl.uniform1f(earth.u.uLift, lift);
      gl.uniform1f(earth.u.uDrop, drop);
      gl.uniform1f(earth.u.uDpr, dpr);
      gl.uniform2f(earth.u.uMouse, eased.x, eased.y);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.disableVertexAttribArray(qLoc);

      if (figBuf && figFade > 0.001) {
        // a close-up: the face fills the upper half of the screen and the
        // shoulders sink into the atmosphere; scrolling pushes in a little more
        const mobile = W < 760;
        const figH = (mobile ? Math.min(H * 1.05, W * 2.1) : Math.min(H * 1.55, W * 1.2)) * (1 + lift * 0.12);
        const faceY = 0.3;                                 // face centre, in figure heights above its middle
        const originY = H * (mobile ? 0.34 : 0.36) + figH * faceY;
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(fig.p);
        gl.bindBuffer(gl.ARRAY_BUFFER, figBuf);
        const l1 = attrib(fig, 'aPos', 3, 7, 0);
        const l2 = attrib(fig, 'aData', 4, 7, 3);
        gl.uniform2f(fig.u.uRes, canvas.width, canvas.height);
        gl.uniform2f(fig.u.uOrigin, (W / 2) * dpr, originY * dpr);
        gl.uniform2f(fig.u.uRot, eased.x * 0.45 + Math.sin(time * 0.4) * 0.08, eased.y * 0.12);
        gl.uniform1f(fig.u.uScale, figH * dpr);
        gl.uniform1f(fig.u.uTime, time);
        gl.uniform1f(fig.u.uFade, figFade);
        gl.uniform1f(fig.u.uDpr, dpr * 1.3);             // slightly larger points at this zoom
        gl.drawArrays(gl.POINTS, 0, figCount);
        gl.disableVertexAttribArray(l1);
        gl.disableVertexAttribArray(l2);
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
