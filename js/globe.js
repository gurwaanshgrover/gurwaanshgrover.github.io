/* About story: the small Earth the astronaut holds.
 * A ray-traced globe in its own canvas, in the same style as the big Earth
 * (about-earth.js): continents, oceans, drifting clouds, a sunlit side, city
 * lights on the night side and a blue atmosphere on the rim. It turns slowly
 * and only renders while it is showing (--globe on .ab-scene, set by
 * about-earth.js).
 */
(() => {
  const canvas = document.querySelector('.ab-globe');
  const section = document.querySelector('.ab-scene');
  if (!canvas || !section) return;
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
  if (!gl) return;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const vs = `
    attribute vec2 aQuad;
    varying vec2 vUv;
    void main() { vUv = aQuad; gl_Position = vec4(aQuad, 0.0, 1.0); }`;

  const fs = `
    precision highp float;
    varying vec2 vUv;
    uniform float uTime;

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
      vec2 uv = vUv * 1.18;                       // leave room for the atmosphere
      float r2 = dot(uv, uv);
      vec3 sun = normalize(vec3(-0.6, 0.45, 0.65));
      vec4 col = vec4(0.0);

      if (r2 < 1.0) {
        vec3 n = vec3(uv, sqrt(1.0 - r2));
        vec3 q = rotX(0.35) * rotY(uTime * 0.12) * n;  // tilted axis, slowly turning
        float h = fbm(q * 2.6 + 3.1);
        float land = smoothstep(0.5, 0.53, h);
        vec3 ocean = mix(vec3(0.01, 0.05, 0.14), vec3(0.03, 0.16, 0.32), smoothstep(0.3, 0.5, h));
        float dry = fbm(q * 6.0 + 9.0);
        vec3 ground = mix(vec3(0.1, 0.19, 0.08), vec3(0.45, 0.38, 0.24), smoothstep(0.45, 0.66, dry));
        ground = mix(ground, vec3(0.85, 0.88, 0.92), smoothstep(0.82, 0.9, abs(q.y)));   // polar ice
        vec3 surf = mix(ocean, ground, land);
        float cl = smoothstep(0.52, 0.76, fbm(rotY(uTime * 0.16) * n * 4.0 + vec3(0.0, 0.0, uTime * 0.02)));

        float ndl = dot(n, sun);
        float day = smoothstep(-0.15, 0.25, ndl);
        vec3 lit = surf * (0.12 + 1.5 * max(ndl, 0.0));
        lit = mix(lit, vec3(0.96, 0.97, 1.0) * (0.1 + 0.95 * max(ndl, 0.0)), cl * 0.85);
        vec3 hv = normalize(sun + vec3(0.0, 0.0, 1.0));
        lit += (1.0 - land) * (1.0 - cl) * pow(max(dot(n, hv), 0.0), 60.0) * 0.7 * day;
        lit *= 0.25 + 0.75 * day;
        // city lights on the night side
        float town = smoothstep(0.5, 0.74, fbm(q * 9.0 + 1.7));
        float spark = pow(noise(q * 260.0), 5.0) * 6.0;
        lit += vec3(1.0, 0.66, 0.32) * land * town * spark * (1.0 - day) * (1.0 - cl);
        // atmosphere thickening toward the limb
        float rim = pow(1.0 - n.z, 3.0);
        lit = mix(lit, vec3(0.35, 0.6, 1.0) * (0.25 + day), clamp(rim * 0.85, 0.0, 0.9));
        // soft anti-aliased edge
        float a = smoothstep(1.0, 0.985, sqrt(r2));
        col = vec4(lit * a, a);
      }
      // the glow of the atmosphere beyond the edge
      float d = sqrt(r2) - 1.0;
      if (d > 0.0) {
        float lightSide = 0.35 + 0.65 * max(dot(normalize(vec3(uv, 0.2)), sun), 0.0);
        float g = exp(-d * 22.0) * 0.9 * lightSide;
        col += vec4(vec3(0.35, 0.6, 1.0) * g, g);
      }
      gl_FragColor = col;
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
  const uTime = gl.getUniformLocation(prog, 'uTime');
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'aQuad');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = Math.max(1, Math.round(canvas.clientWidth * dpr));
    if (canvas.width !== size) { canvas.width = size; canvas.height = size; }
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  addEventListener('resize', resize);
  resize();

  let time = 0;
  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!reduceMotion) time += dt;
    const showing = parseFloat(section.style.getPropertyValue('--globe') || 0) > 0.001;
    if (showing) {
      if (canvas.width !== Math.round(canvas.clientWidth * Math.min(window.devicePixelRatio || 1, 2))) resize();
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uTime, time);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
