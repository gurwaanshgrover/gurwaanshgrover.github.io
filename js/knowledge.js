/* Knowledge on board: a space station turns in a pinned section, and its areas of
 * knowledge come up beside it one after another, each held for as long as it takes
 * to read, then the next; the cycle pauses while the section is off screen.
 * - The station is modelled in three.js after an orbital ring station: a spine of
 *   stacked modules with docking ports and an antenna mast, three rings of segmented
 *   habitat (largest on top) with lit windows and collars, lattice-truss spokes, and
 *   framed solar arrays between them.
 * - Everything is painted on canvases at load (weathered hull plating with its own
 *   relief map, solar cells, the light the metal reflects), so there
 *   are no model or image files to download.
 * - When the section arrives the station drifts closer, then turns a little for
 *   each area; the ring (or spine) of the active area lights its windows in that
 *   area's colour.
 */
(() => {
  const section = document.querySelector('.kn');
  if (!section) return;

  const stage = section.querySelector('.kn__stage');
  const canvas = section.querySelector('.kn__station');
  const mods = [...section.querySelectorAll('.kn-mod')];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

  const COLOURS = [0x8fb0ff, 0x9a7bff, 0xff8aa8, 0xffbe7a, 0x7fe0c0];

  // ---------- Areas, one at a time, for as long as it takes to read ----------
  let active = -1;
  let steps = 0;                              // areas shown so far: the station keeps turning forward
  let seenAt = null;                          // when the section first came into view
  let inView = false;
  let timer = 0;

  // a beat to take in the title, then time for each skill's words
  const readTime = (m) => {
    const words = m.querySelector('.kn-mod__skills').textContent.trim().split(/\s+/).length;
    return 2000 + words * 330;
  };

  function show(idx) {
    active = idx;
    mods.forEach((m, i) => {
      m.classList.toggle('is-on', i === idx);
      m.classList.toggle('is-past', i < idx);
    });
    section.style.setProperty('--kn-hue', `#${COLOURS[idx].toString(16)}`);
  }

  function next() {
    clearTimeout(timer);
    if (!inView) return;
    show((active + 1) % mods.length);
    steps++;
    timer = setTimeout(next, readTime(mods[active]));
  }

  // runs while most of the stage is on screen, and picks up where it left off
  function check() {
    const r = stage.getBoundingClientRect();
    const shown = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) / Math.max(1, Math.min(r.height, innerHeight));
    const now = shown > 0.6;
    if (now === inView) return;
    inView = now;
    clearTimeout(timer);
    if (!inView) return;
    if (seenAt === null) seenAt = performance.now();
    // the first area waits a moment for the station to arrive
    timer = setTimeout(next, active < 0 ? 900 : readTime(mods[active]));
  }
  addEventListener('scroll', check, { passive: true });
  addEventListener('resize', check);
  check();

  // ---------- Renderer ----------
  const THREE = window.THREE;
  if (!THREE || !canvas) { section.classList.add('no-3d'); return; }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    section.classList.add('no-3d');
    return;
  }
  const mobile = matchMedia('(max-width: 820px)').matches;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.physicallyCorrectLights = false;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 600);

  // the scene is built the first time the visitor nears the section, so it never
  // slows the page's first load
  let started = false;
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting || started) return;
    started = true;
    io.disconnect();
    build();
  }, { rootMargin: '150% 0px' }).observe(section);

  function build() {
    // ---------- Painted textures ----------
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

    function canvasOf(w, h, draw) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      draw(c.getContext('2d'), w, h);
      return c;
    }
    function texture(c, srgb) {
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      if (srgb) t.encoding = THREE.sRGBEncoding;
      return t;
    }

    // smooth value noise that tiles both ways (for clouds and grime)
    function fbm(w, h, cells, octaves) {
      const out = new Float32Array(w * h);
      let amp = 1, total = 0;
      for (let o = 0; o < octaves; o++) {
        const cw = cells * (1 << o);
        const ch = Math.max(2, Math.round(cw * h / w));
        const grid = Array.from({ length: cw * ch }, () => rnd());
        const at = (x, y) => grid[(y % ch) * cw + (x % cw)];
        for (let y = 0; y < h; y++) {
          const gy = (y / h) * ch, y0 = Math.floor(gy), fy = gy - y0, sy = fy * fy * (3 - 2 * fy);
          for (let x = 0; x < w; x++) {
            const gx = (x / w) * cw, x0 = Math.floor(gx), fx = gx - x0, sx = fx * fx * (3 - 2 * fx);
            const a = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * sx;
            const b = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * sx;
            out[y * w + x] += (a + (b - a) * sy) * amp;
          }
        }
        total += amp;
        amp *= 0.5;
      }
      for (let i = 0; i < out.length; i++) out[i] /= total;
      return out;
    }

    // Hull plating: plates of varied grey, seams, rivets, vents and weathering.
    // The same layout is drawn twice: in colour, and as a relief (bump) map.
    const PW = 1024, PH = 512;
    const plates = [];
    for (let y = 0; y < PH; y += 64) {
      for (let x = 0; x < PW;) {
        const w = 48 + Math.floor(rnd() * 140);
        plates.push({ x, y, w: Math.min(w, PW - x), h: 64, l: rnd(), vent: rnd() < 0.22, hatch: rnd() < 0.1, stripe: rnd() < 0.06, lamp: rnd() < 0.12 });
        x += w;
      }
    }
    const grime = fbm(256, 128, 6, 4);
    const hullColour = canvasOf(PW, PH, (g) => {
      for (const p of plates) {
        const l = Math.round(150 + p.l * 60);
        g.fillStyle = `rgb(${l},${l + 1},${l + 4})`;
        g.fillRect(p.x, p.y, p.w, p.h);
        if (p.stripe) { g.fillStyle = 'rgba(190,70,40,.75)'; g.fillRect(p.x + 6, p.y + 6, p.w - 12, 6); }
        if (p.vent) {
          g.fillStyle = 'rgba(30,34,40,.8)';
          for (let i = 0; i < 5; i++) g.fillRect(p.x + 8, p.y + 14 + i * 7, Math.min(40, p.w - 16), 3);
        }
        if (p.hatch) { g.strokeStyle = 'rgba(40,44,50,.7)'; g.lineWidth = 2; g.strokeRect(p.x + 10, p.y + 10, Math.min(36, p.w - 20), 40); }
        if (p.lamp) { g.fillStyle = 'rgba(255,220,160,.95)'; g.fillRect(p.x + p.w - 14, p.y + 26, 6, 10); }
        g.fillStyle = 'rgba(60,62,66,.7)';
        for (let rx = p.x + 5; rx < p.x + p.w - 3; rx += 10) { g.fillRect(rx, p.y + 3, 1.5, 1.5); g.fillRect(rx, p.y + p.h - 5, 1.5, 1.5); }
      }
      // seams
      g.fillStyle = 'rgba(25,27,30,.85)';
      for (const p of plates) { g.fillRect(p.x, p.y, 2, p.h); g.fillRect(p.x, p.y, p.w, 2); }
      // weathering: soot and sun-bleaching in soft patches
      const img = g.getImageData(0, 0, PW, PH);
      for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
        const n = grime[Math.floor(y / 4) * 256 + Math.floor(x / 4)];
        const k = 0.78 + n * 0.38;
        const i = (y * PW + x) * 4;
        img.data[i] *= k; img.data[i + 1] *= k; img.data[i + 2] *= k * 0.99;
      }
      g.putImageData(img, 0, 0);
    });
    const hullBump = canvasOf(PW, PH, (g) => {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, PW, PH);
      for (const p of plates) {
        g.fillStyle = `rgb(${120 + Math.round(p.l * 30)},${120 + Math.round(p.l * 30)},${120 + Math.round(p.l * 30)})`;
        g.fillRect(p.x + 2, p.y + 2, p.w - 2, p.h - 2);
        if (p.vent) { g.fillStyle = '#303030'; for (let i = 0; i < 5; i++) g.fillRect(p.x + 8, p.y + 14 + i * 7, Math.min(40, p.w - 16), 3); }
        if (p.hatch) { g.strokeStyle = '#404040'; g.lineWidth = 2; g.strokeRect(p.x + 10, p.y + 10, Math.min(36, p.w - 20), 40); }
        g.fillStyle = '#d0d0d0';
        for (let rx = p.x + 5; rx < p.x + p.w - 3; rx += 10) { g.fillRect(rx, p.y + 3, 1.5, 1.5); g.fillRect(rx, p.y + p.h - 5, 1.5, 1.5); }
      }
      g.fillStyle = '#202020';
      for (const p of plates) { g.fillRect(p.x, p.y, 2, p.h); g.fillRect(p.x, p.y, p.w, 2); }
    });

    // Solar cells in a fine grid, with the bus bars
    const solarCanvas = canvasOf(512, 512, (g, w, h) => {
      const grad = g.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#22346e');
      grad.addColorStop(0.5, '#0f1b44');
      grad.addColorStop(1, '#1a2a60');
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 16) {
        g.fillStyle = `rgba(${40 + rnd() * 20},${60 + rnd() * 30},${130 + rnd() * 40},.5)`;
        g.fillRect(x + 1, y + 1, 14, 30);
      }
      g.fillStyle = 'rgba(190,200,220,.85)';
      for (let y = 0; y < h; y += 128) g.fillRect(0, y, w, 3);
      g.fillRect(w / 2 - 2, 0, 4, h);
    });

    // what the metal reflects: black sky, a blue Earth below, the sun
    const envCanvas = canvasOf(512, 256, (g, w, h) => {
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#000000');
      grad.addColorStop(0.48, '#05070d');
      grad.addColorStop(0.56, '#2b4f9e');
      grad.addColorStop(0.75, '#5b86d6');
      grad.addColorStop(1, '#c9d8f2');
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
      const sun = g.createRadialGradient(w * 0.62, h * 0.32, 0, w * 0.62, h * 0.32, 40);
      sun.addColorStop(0, 'rgba(255,250,235,1)');
      sun.addColorStop(1, 'rgba(255,250,235,0)');
      g.fillStyle = sun;
      g.fillRect(0, 0, w, h);
    });
    {
      const env = texture(envCanvas, true);
      env.mapping = THREE.EquirectangularReflectionMapping;
      const pm = new THREE.PMREMGenerator(renderer);
      scene.environment = pm.fromEquirectangular(env).texture;
      pm.dispose();
    }

    const colourTex = texture(hullColour, true);
    const bumpTex = texture(hullBump, false);
    const hullCache = new Map();
    function hull(rx, ry, tint = 0xffffff) {
      const key = `${rx}:${ry}:${tint}`;
      if (!hullCache.has(key)) {
        const map = colourTex.clone(); map.needsUpdate = true; map.repeat.set(rx, ry);
        const bump = bumpTex.clone(); bump.needsUpdate = true; bump.repeat.set(rx, ry);
        hullCache.set(key, new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 0.018, color: tint, metalness: 0.6, roughness: 0.42, envMapIntensity: 1.1 }));
      }
      return hullCache.get(key);
    }
    const dark = new THREE.MeshStandardMaterial({ color: 0x24272e, metalness: 0.8, roughness: 0.35 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xc9a14a, metalness: 1, roughness: 0.32 });   // foil insulation
    const solarTex = texture(solarCanvas, true);
    const solar = new THREE.MeshStandardMaterial({ map: solarTex, metalness: 0.75, roughness: 0.22, envMapIntensity: 1.4, side: THREE.DoubleSide });

    // ---------- Building blocks ----------
    const dummy = new THREE.Object3D();
    function instanced(geom, mat, place, count) {
      const m = new THREE.InstancedMesh(geom, mat, count);
      for (let i = 0; i < count; i++) {
        dummy.position.set(0, 0, 0); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1);
        place(dummy, i);
        dummy.updateMatrix();
        m.setMatrixAt(i, dummy.matrix);
      }
      m.castShadow = m.receiveShadow = true;
      return m;
    }
    function mesh(geom, mat) {
      const m = new THREE.Mesh(geom, mat);
      m.castShadow = m.receiveShadow = true;
      return m;
    }

    // a square lattice truss along +x, `len` long: four rails and zig-zag braces
    const railGeo = new THREE.BoxGeometry(1, 0.05, 0.05);
    const braceGeo = new THREE.CylinderGeometry(0.018, 0.018, 1, 5);
    function truss(len, size) {
      const g = new THREE.Group();
      const h = size / 2;
      const corners = [[h, h], [h, -h], [-h, h], [-h, -h]];
      g.add(instanced(railGeo, dark, (d, i) => { d.position.set(len / 2, corners[i][0], corners[i][1]); d.scale.x = len; }, 4));
      const bays = Math.max(2, Math.round(len / size));
      const bay = len / bays;
      const diag = Math.hypot(bay, size);
      const up = new THREE.Vector3(0, 1, 0);
      const dir = new THREE.Vector3();
      // zig-zag braces on all four faces of each bay
      g.add(instanced(braceGeo, hull(1, 1), (d, i) => {
        const b = Math.floor(i / 4), side = i % 4;
        const x = b * bay + bay / 2;
        const flip = b % 2 ? 1 : -1;
        if (side < 2) { d.position.set(x, 0, side ? h : -h); dir.set(bay, size * flip, 0); }
        else { d.position.set(x, side === 2 ? h : -h, 0); dir.set(bay, 0, size * flip); }
        d.quaternion.setFromUnitVectors(up, dir.normalize());
        d.scale.y = diag;
      }, bays * 4));
      return g;
    }

    const station = new THREE.Group();
    scene.add(station);

    // ---------- Spine: stacked modules, ribs, docking ports, mast ----------
    const spineBand = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: new THREE.Color(0xffd9a0), emissiveIntensity: 0.8 });
    {
      const core = mesh(new THREE.CylinderGeometry(0.46, 0.46, 15, 32), hull(6, 10));
      core.position.y = 0.5;
      station.add(core);
      const stack = [[6.4, 0.9, 1.4], [5, 0.62, 0.7], [3.4, 1.05, 1.5], [1.6, 0.8, 1.1], [-0.2, 1.1, 1.4], [-1.9, 0.72, 0.9], [-3.6, 1.0, 1.5], [-5.2, 0.74, 1.0], [-6.5, 0.55, 1.2]];
      stack.forEach(([y, r, hgt], k) => {
        const m = mesh(new THREE.CylinderGeometry(r, r, hgt, 40), hull(Math.round(r * 5), 1, k % 3 ? 0xffffff : 0xe8e4dc));
        m.position.y = y;
        station.add(m);
        for (const s of [-1, 1]) {
          const rib = mesh(new THREE.TorusGeometry(r + 0.02, 0.045, 8, 48), dark);
          rib.rotation.x = Math.PI / 2;
          rib.position.y = y + (s * hgt) / 2;
          station.add(rib);
        }
        // a ring of portholes on the bigger modules
        if (r > 0.8) {
          station.add(instanced(new THREE.BoxGeometry(0.07, 0.12, 0.04), spineBand, (d, i) => {
            const a = (i / 16) * Math.PI * 2;
            d.position.set(Math.cos(a) * (r + 0.01), y, Math.sin(a) * (r + 0.01));
            d.rotation.y = -a + Math.PI / 2;
          }, 16));
        }
        // docking ports sticking out sideways on some modules
        if (k % 3 === 1) {
          for (const a of [0.4, 0.4 + Math.PI]) {
            const port = mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.7, 20), hull(1, 1));
            port.position.set(Math.cos(a) * (r + 0.32), y, Math.sin(a) * (r + 0.32));
            port.rotation.z = Math.PI / 2;
            port.rotation.y = -a;
            station.add(port);
            const lip = mesh(new THREE.TorusGeometry(0.24, 0.04, 8, 24), dark);
            lip.position.set(Math.cos(a) * (r + 0.68), y, Math.sin(a) * (r + 0.68));
            lip.rotation.y = -a + Math.PI / 2;
            station.add(lip);
          }
        }
        // gold foil on one module
        if (k === 5) {
          const foil = mesh(new THREE.CylinderGeometry(r + 0.01, r + 0.01, hgt * 0.5, 40, 1, true), gold);
          foil.position.y = y;
          station.add(foil);
        }
      });
      // mast, dish and radiators on top
      const mast = truss(4.2, 0.28);
      mast.rotation.z = Math.PI / 2;
      mast.position.y = 7.1;
      station.add(mast);
      const tip = mesh(new THREE.CylinderGeometry(0.02, 0.04, 2.2, 6), dark);
      tip.position.y = 12.4;
      station.add(tip);
      const dish = mesh(new THREE.SphereGeometry(0.9, 32, 12, 0, Math.PI * 2, 0, Math.PI / 3.2), hull(2, 1));
      dish.material = dish.material.clone();
      dish.material.side = THREE.DoubleSide;
      dish.position.set(0.7, 9.6, 0.2);
      dish.rotation.z = -1.2;
      station.add(dish);
      const radiators = instanced(new THREE.BoxGeometry(0.03, 1.8, 0.9), new THREE.MeshStandardMaterial({ color: 0xeef0f4, metalness: 0.2, roughness: 0.6 }), (d, i) => {
        d.position.set(i ? -0.75 : 0.75, 5, 0);
      }, 2);
      station.add(radiators);
      // the engine end at the bottom
      const bell = mesh(new THREE.CylinderGeometry(0.3, 0.6, 0.9, 32, 1, true), dark);
      bell.material = dark.clone();
      bell.material.side = THREE.DoubleSide;
      bell.position.y = -7.6;
      station.add(bell);
    }

    // ---------- Rings: segmented habitat on truss spokes, with solar arrays ----------
    const RINGS = [
      { y: 3.9, R: 6.0, tube: 0.5, spokes: 6, segs: 12, speed: 0.05 },
      { y: -0.2, R: 4.6, tube: 0.45, spokes: 6, segs: 10, speed: -0.07 },
      { y: -4.1, R: 3.2, tube: 0.38, spokes: 4, segs: 8, speed: 0.1 },
    ];
    const winGeo = new THREE.BoxGeometry(0.1, 0.07, 0.03);
    const greebleGeo = new THREE.BoxGeometry(1, 1, 1);
    const rings = RINGS.map((cfg) => {
      const g = new THREE.Group();
      g.position.y = cfg.y;
      station.add(g);
      const bandMat = new THREE.MeshStandardMaterial({ color: 0x080808, emissive: new THREE.Color(0xffd9a0), emissiveIntensity: 0.9 });

      // habitat segments with a small gap, joined by collars
      const seg = (Math.PI * 2) / cfg.segs;
      const arcLen = seg * 0.9;
      const tubeGeo = new THREE.TorusGeometry(cfg.R, cfg.tube, 24, 36, arcLen);
      const collarGeo = new THREE.CylinderGeometry(cfg.tube * 1.08, cfg.tube * 1.08, seg * cfg.R * 0.14, 28);
      const ribGeo = new THREE.TorusGeometry(cfg.tube * 1.04, 0.035, 6, 28);
      for (let i = 0; i < cfg.segs; i++) {
        const a0 = i * seg;
        const holder = new THREE.Group();
        holder.rotation.y = -a0;
        const t = mesh(tubeGeo, hull(5, 2, i % 4 === 2 ? 0xe9e3d6 : 0xffffff));
        t.rotation.x = Math.PI / 2;
        holder.add(t);
        g.add(holder);

        // the collar at the joint, laid along the ring
        const aj = a0 + arcLen + (seg - arcLen) / 2;
        const c = mesh(collarGeo, hull(2, 1));
        c.position.set(Math.cos(aj) * cfg.R, 0, Math.sin(aj) * cfg.R);
        c.lookAt(0, 0, 0);
        c.rotateZ(Math.PI / 2);
        g.add(c);
        // ribs around the segment
        for (const f of [0.25, 0.5, 0.75]) {
          const ar = a0 + arcLen * f;
          const rib = mesh(ribGeo, dark);
          rib.position.set(Math.cos(ar) * cfg.R, 0, Math.sin(ar) * cfg.R);
          rib.lookAt(0, 0, 0);
          rib.rotateY(Math.PI / 2);
          g.add(rib);
        }
      }

      // two rows of lit windows round the outside of the ring
      const nWin = Math.round(cfg.R * 26);
      g.add(instanced(winGeo, bandMat, (d, i) => {
        const row = i % 2;
        const a = (Math.floor(i / 2) / (nWin / 2)) * Math.PI * 2;
        const local = (a % seg) / seg;
        const r = cfg.R + cfg.tube * 0.99;
        d.position.set(Math.cos(a) * r, row ? 0.1 : -0.1, Math.sin(a) * r);
        d.rotation.y = Math.PI / 2 - a;
        if (local > 0.88) d.scale.set(0, 0, 0);    // none on the collars
      }, nWin));

      // equipment on top of the ring: boxes, tanks, antennas
      g.add(instanced(greebleGeo, hull(1, 1), (d, i) => {
        const a = rnd() * Math.PI * 2;
        d.position.set(Math.cos(a) * cfg.R, cfg.tube * 0.92, Math.sin(a) * cfg.R);
        d.rotation.y = -a - Math.PI / 2;
        d.scale.set(0.18 + rnd() * 0.5, 0.08 + rnd() * 0.22, 0.14 + rnd() * 0.22);
      }, Math.round(cfg.R * 9)));
      g.add(instanced(greebleGeo, dark, (d, i) => {
        const a = rnd() * Math.PI * 2;
        d.position.set(Math.cos(a) * (cfg.R - cfg.tube * 0.7), -cfg.tube * 0.7, Math.sin(a) * (cfg.R - cfg.tube * 0.7));
        d.rotation.y = -a - Math.PI / 2;
        d.scale.set(0.3 + rnd() * 0.4, 0.12, 0.12 + rnd() * 0.15);
      }, Math.round(cfg.R * 6)));

      // spokes (lattice trusses with a pressurised tube alongside), solar arrays between
      for (let i = 0; i < cfg.spokes; i++) {
        const a = (i / cfg.spokes) * Math.PI * 2;
        const len = cfg.R - cfg.tube - 0.8;
        const arm = new THREE.Group();
        arm.rotation.y = -a;
        g.add(arm);
        const tr = truss(len, 0.34);
        tr.position.x = 0.8;
        arm.add(tr);
        const tube = mesh(new THREE.CylinderGeometry(0.16, 0.16, len, 16), hull(1, 3));
        tube.rotation.z = Math.PI / 2;
        tube.position.set(0.8 + len / 2, 0.3, 0);
        arm.add(tube);
        const pod = mesh(new THREE.BoxGeometry(0.8, 0.5, 0.55), hull(1, 1));
        pod.position.set(0.8 + len * 0.55, -0.05, 0);
        arm.add(pod);

        // a solar array on a mast between this spoke and the next, framed in metal
        const mid = a + Math.PI / cfg.spokes;
        const holder = new THREE.Group();
        holder.rotation.y = -mid;
        g.add(holder);
        const inner = 1.3;
        const outer = cfg.R - cfg.tube - 0.35;
        const span = outer - inner;
        const width = 2 * (inner + span / 2) * Math.sin(Math.PI / cfg.spokes) * 0.66;
        const panels = 3;
        for (let k = 0; k < panels; k++) {
          const pw = span / panels - 0.06;
          const p = mesh(new THREE.BoxGeometry(pw, 0.025, width), solar);
          p.position.set(inner + pw / 2 + k * (pw + 0.06), 0.02, 0);
          p.rotation.x = 0.16;
          holder.add(p);
        }
        const spar = mesh(new THREE.BoxGeometry(span, 0.06, 0.06), dark);
        spar.position.set(inner + span / 2, 0.02, 0);
        holder.add(spar);
      }

      // hub where the spokes meet the spine, with a bearing ring
      const hub = mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.7, 40), hull(4, 1));
      g.add(hub);
      const bearing = mesh(new THREE.TorusGeometry(0.98, 0.07, 10, 48), gold);
      bearing.rotation.x = Math.PI / 2;
      g.add(bearing);
      return { g, bandMat, cfg };
    });

    // stars far behind
    {
      const n = 1400;
      const pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const u = rnd() * 2 - 1, t = rnd() * Math.PI * 2, r = 300;
        const s = Math.sqrt(1 - u * u);
        pos.set([Math.cos(t) * s * r, Math.abs(u) * r * 0.9 + 10, Math.sin(t) * s * r - 120], i * 3);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.9, sizeAttenuation: false, transparent: true, opacity: 0.7 })));
    }

    // ---------- Light: a hard sun with shadows, Earth's blue bounce, a cool rim ----------
    const sun = new THREE.DirectionalLight(0xfff2e0, 3.2);
    sun.position.set(14, 12, 10);
    sun.castShadow = true;
    sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 60 });
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.02;
    sun.target = station;
    scene.add(sun);
    scene.add(new THREE.HemisphereLight(0x7a9cff, 0x0a1230, 0.5));
    const rim = new THREE.DirectionalLight(0x8fb0ff, 1.2);
    rim.position.set(-10, -4, -10);
    scene.add(rim);

    // the whole station leans toward the viewer, like the reference photo
    station.rotation.set(0.42, 0, -0.22);

    // ---------- Layout ----------
    let W = 0, H = 0, wide = true;
    function resize() {
      W = stage.clientWidth;
      H = stage.clientHeight;
      wide = W >= 820;
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.5 : 1.75));
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
    }
    addEventListener('resize', resize);
    resize();

    // the pointer nudges the camera a little
    const look = { x: 0, y: 0, tx: 0, ty: 0 };
    stage.addEventListener('pointermove', (e) => {
      look.tx = (e.clientX / innerWidth - 0.5);
      look.ty = (e.clientY / innerHeight - 0.5);
    }, { passive: true });

    // only draw while the section is on screen
    let visible = false;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { rootMargin: '100px' }).observe(section);

    const glow = new THREE.Color();
    let turn = 0;
    let time = 0;
    let last = performance.now();
    function frame(now) {
      requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, 0.05) * (window.GGTime?.scale ?? 1);
      last = now;
      if (!visible) return;
      time += reduceMotion ? 0 : dt;

      // the station drifts in when the section arrives; a narrow screen sees
      // less across, so there the camera stands further back
      const near = seenAt === null ? 0 : smooth(0, 2200, now - seenAt);
      const fit = Math.max(1, 0.8 / camera.aspect);
      const dist = ((wide ? 52 : 46) - near * 16) * fit;
      look.x += (look.tx - look.x) * 0.05;
      look.y += (look.ty - look.y) * 0.05;
      camera.position.set(look.x * 3, 2 + look.y * -2, dist);
      camera.lookAt(0, 0, 0);
      // on a wide screen the station sits right of the text; on a phone, up top
      station.position.set(wide ? 6.2 : 0, wide ? 0 : 3.2 * fit, 0);
      // a slow drift, plus a turn toward a new face for each area
      turn += (steps * 1.25 - turn) * (1 - Math.exp(-dt * 1.6));
      station.rotation.y = turn + time * 0.03;

      rings.forEach((r, i) => {
        r.g.rotation.y += r.cfg.speed * dt * (reduceMotion ? 0 : 1);
        // the ring of the active area takes its colour and brightens
        const on = active === i;
        glow.setHex(on ? COLOURS[active] : 0xffd9a0);
        r.bandMat.emissive.lerp(glow, 0.08);
        r.bandMat.emissiveIntensity += ((on ? 4 : 0.9) - r.bandMat.emissiveIntensity) * 0.08;
      });
      // areas four and five light the spine
      const spineOn = active >= 3;
      glow.setHex(spineOn ? COLOURS[active] : 0xffd9a0);
      spineBand.emissive.lerp(glow, 0.08);
      spineBand.emissiveIntensity += ((spineOn ? 4 : 0.8) - spineBand.emissiveIntensity) * 0.08;

      renderer.render(scene, camera);
    }
    requestAnimationFrame(frame);
  }
})();
