/* Cuts the portrait out of its photo so it can be rebuilt from stars.
 * Used by the home hero (hero.js) and the About scene (about-page.js).
 * mask(img, oval) → { w, h, lum, keep }: per-pixel luminance and a keep flag.
 * A transparent PNG is used as-is; an opaque photo has its light studio
 * background flood-filled away from the edges (and is clipped to `oval`).
 */
window.GGPortrait = (() => {
  function mask(img, oval) {
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, w, h).data;
    const n = w * h;
    const lum = new Float32Array(n);
    const keep = new Uint8Array(n);
    let opaque = true;
    for (let i = 0; i < n; i++) {
      lum[i] = (0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]) / 255;
      keep[i] = d[i * 4 + 3] > 128 ? 1 : 0;
      if (d[i * 4 + 3] < 250) opaque = false;
    }
    if (!opaque) return { w, h, lum, keep };

    const inside = (px, py, inset = 0) => !oval
      || ((px - oval.cx) / (oval.rx - inset)) ** 2 + ((py - oval.cy) / (oval.ry - inset)) ** 2 <= 1;

    // Flood the light background in from the frame edges
    const bg = new Uint8Array(n);
    const stack = [];
    const seed = (px, py) => {
      const i = py * w + px;
      if (inside(px, py, 4) && lum[i] > 0.72 && !bg[i]) { bg[i] = 1; stack.push(i); }
    };
    for (let px = 0; px < w; px++) { seed(px, 0); seed(px, h - 1); }
    for (let py = 0; py < h; py++) { seed(0, py); seed(w - 1, py); }
    // the oval rim is also background
    for (let a = 0; a < Math.PI * 2; a += 0.004) {
      if (!oval) break;
      const px = Math.round(oval.cx + (oval.rx - 5) * Math.cos(a));
      const py = Math.round(oval.cy + (oval.ry - 5) * Math.sin(a));
      if (px >= 0 && py >= 0 && px < w && py < h) seed(px, py);
    }
    while (stack.length) {
      const i = stack.pop();
      const px = i % w;
      const py = (i / w) | 0;
      for (const [nx, ny] of [[px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1]]) {
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = ny * w + nx;
        if (!bg[j] && lum[j] > 0.66 && Math.abs(lum[j] - lum[i]) < 0.04) { bg[j] = 1; stack.push(j); }
      }
    }
    for (let i = 0; i < n; i++) {
      keep[i] = !bg[i] && inside(i % w, (i / w) | 0, 3) ? 1 : 0;
    }
    return { w, h, lum, keep };
  }


  return { mask };
})();
