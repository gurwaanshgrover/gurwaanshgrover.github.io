/* Contact page: the view through the porthole.
 * A full-canvas shader ray-traces the Earth from high orbit: the curved limb
 * and its thin blue atmosphere, a sunlit crescent fading into night, city
 * lights scattered over the dark side, drifting clouds and stars behind.
 * The pointer turns the view a touch; the header's motion toggle freezes it.
 */
(() => {
  const canvas = document.querySelector('.ct__view');
  if (window.Space) Space.set({ bright: 0, speed: 0 }, true);
  requestAnimationFrame(() => document.body.classList.add('is-ready'));
  if (!canvas) return;
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
  if (!gl) return;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const motionToggle = document.querySelector('[data-motion-toggle]');

  const vs = `
    attribute vec2 aQuad;
    void main() { gl_Position = vec4(aQuad, 0.0, 1.0); }`;

  const fs = `
    precision highp float;
    uniform vec2 uRes;
    uniform float uTime;
    uniform vec2 uLook;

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
    mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
    mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }

    void main() {
      vec2 px = gl_FragCoord.xy;
      vec2 uv = (px - uRes * 0.5) / uRes.y;           // y up, window height = 1

      // stars
      vec2 cell = floor(px / 2.5);
      float st = hash(vec3(cell, 4.0));
      float star = step(0.9975, st) * (0.35 + 0.65 * hash(vec3(cell, 5.0)));
      star *= 0.75 + 0.25 * sin(uTime * (1.0 + st * 3.0) + st * 50.0);
      vec3 col = vec3(0.004, 0.006, 0.014) + vec3(0.85, 0.9, 1.0) * star;

      // camera in high orbit, the horizon tilted a little across the window
      float alt = 0.22;
      vec3 ro = vec3(0.0, 1.0 + alt, 0.0);
      float dep = acos(1.0 / (1.0 + alt));
      float roll = -0.07;
      uv = mat2(cos(roll), sin(roll), -sin(roll), cos(roll)) * uv;
      float fov = 0.72;
      float hy = 0.06 + uLook.y * 0.03;                 // horizon a little above centre
      float pitch = -dep - atan(hy * fov);
      vec3 rd = normalize(vec3(uv.x * fov, uv.y * fov, 1.0));
      float cp = cos(pitch), sp = sin(pitch);
      rd = vec3(rd.x, rd.y * cp + rd.z * sp, -rd.y * sp + rd.z * cp);
      rd = rotY(uLook.x * 0.06) * rd;

      // the sun sits low on the far left, just behind the horizon: a lit crescent, the rest in night
      vec3 sun = normalize(vec3(-0.85, -0.1, 0.52));

      float b = dot(ro, rd);
      float c2 = dot(ro, ro) - 1.0;
      float disc = b * b - c2;
      if (disc > 0.0 && -b - sqrt(disc) > 0.0) {
        float t = -b - sqrt(disc);
        vec3 n = normalize(ro + rd * t);
        vec3 q = rotX(uTime * 0.004) * n;
        float h = fbm(q * 5.0 + 3.1);
        float land = smoothstep(0.5, 0.53, h);
        vec3 ocean = mix(vec3(0.006, 0.03, 0.09), vec3(0.015, 0.09, 0.2), smoothstep(0.34, 0.5, h));
        float dry = fbm(q * 11.0 + 9.0);
        vec3 ground = mix(vec3(0.08, 0.14, 0.06), vec3(0.38, 0.31, 0.2), smoothstep(0.45, 0.66, dry));
        vec3 surf = mix(ocean, ground, land);
        float cl = smoothstep(0.56, 0.8, fbm(rotX(uTime * 0.006) * n * 8.0 + vec3(0.0, 0.0, uTime * 0.008)));

        float ndl = dot(n, sun);
        float day = smoothstep(-0.12, 0.35, ndl);
        vec3 lit = surf * (0.15 + 1.6 * max(ndl, 0.0));
        lit = mix(lit, vec3(0.95, 0.97, 1.0) * (0.12 + 0.9 * max(ndl, 0.0)), cl * 0.85);
        vec3 hv = normalize(sun - rd);
        lit += (1.0 - land) * (1.0 - cl) * pow(max(dot(n, hv), 0.0), 90.0) * 0.9 * day;
        lit *= day;

        // city lights on the night side: clustered, warm, dimmed under cloud
        float town = smoothstep(0.5, 0.74, fbm(q * 18.0 + 1.7));
        float spark = pow(noise(q * 900.0), 6.0) * 7.0 + pow(noise(q * 140.0), 4.0) * 0.8;
        float lights = land * town * spark * (1.0 - day) * (1.0 - cl * 0.85);
        lit += vec3(1.0, 0.64, 0.3) * lights * 1.1;

        // a faint earthshine so the night side still reads as a sphere
        lit += vec3(0.01, 0.02, 0.05) * (1.0 - day);

        // haze thickens towards the limb, blue where the sun reaches it
        float view = max(dot(n, -rd), 0.0);
        float haze = pow(1.0 - view, 4.0);
        vec3 air = vec3(0.3, 0.55, 1.0) * (0.06 + 0.9 * smoothstep(-0.25, 0.4, ndl));
        col = mix(lit, air, clamp(haze, 0.0, 0.9));
      } else {
        // the thin atmosphere above the horizon, brightest towards the sun
        float tc = max(-b, 0.0);
        vec3 near = normalize(ro + rd * tc);
        float above = length(ro + rd * tc) - 1.0;
        float sunSide = smoothstep(-0.35, 0.6, dot(near, sun));
        col += vec3(0.3, 0.56, 1.0) * exp(-max(above, 0.0) * 120.0) * (0.25 + 1.1 * sunSide);
        col += vec3(0.1, 0.2, 0.5) * exp(-max(above, 0.0) * 22.0) * (0.08 + 0.35 * sunSide);
      }

      gl_FragColor = vec4(col, 1.0);
    }`;

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, vs));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog);
  gl.useProgram(prog);
  const u = {
    res: gl.getUniformLocation(prog, 'uRes'),
    time: gl.getUniformLocation(prog, 'uTime'),
    look: gl.getUniformLocation(prog, 'uLook'),
  };

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aQuad = gl.getAttribLocation(prog, 'aQuad');
  gl.enableVertexAttribArray(aQuad);
  gl.vertexAttribPointer(aQuad, 2, gl.FLOAT, false, 0, 0);

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  resize();
  addEventListener('resize', resize);

  const mouse = { x: 0, y: 0 };
  const look = { x: 0, y: 0 };
  addEventListener('pointermove', (e) => {
    mouse.x = e.clientX / innerWidth - 0.5;
    mouse.y = e.clientY / innerHeight - 0.5;
  }, { passive: true });

  let time = 20;
  let last = performance.now();
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const paused = reduceMotion || motionToggle?.getAttribute('aria-pressed') === 'true';
    if (!paused) time += dt;
    const k = 1 - Math.exp(-dt * 2.5);
    look.x += (mouse.x - look.x) * k;
    look.y += (mouse.y - look.y) * k;
    if (visible) {
      gl.uniform2f(u.res, canvas.width, canvas.height);
      gl.uniform1f(u.time, time);
      gl.uniform2f(u.look, look.x, look.y);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
