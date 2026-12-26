// Every texture in the game is painted here at boot, at PS2-ish resolutions.
import * as THREE from 'three';
export const rng = s => () => (s = Math.imul(s ^ s >>> 15, 1 | s), s ^= s + Math.imul(s ^ s >>> 7, 61 | s), ((s ^ s >>> 14) >>> 0) / 4294967296);
export function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; }
export function toTex(c, { srgb = true, repeat = true, nearest = false } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (nearest) t.magFilter = THREE.NearestFilter;
  t.anisotropy = 4; return t;
}
// tileable value noise, 0..1
export function noise(size, cells, seed = 1, oct = 4) {
  const out = new Float32Array(size * size); let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++, cells *= 2, amp *= .5) {
    const r = rng(seed + o * 97), g = Float32Array.from({ length: cells * cells }, r); tot += amp;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const fx = x / size * cells, fy = y / size * cells, ix = fx | 0, iy = fy | 0; let u = fx - ix, v = fy - iy; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      const G = (a, b) => g[(a % cells) + (b % cells) * cells];
      out[x + y * size] += amp * ((G(ix, iy) * (1 - u) + G(ix + 1, iy) * u) * (1 - v) + (G(ix, iy + 1) * (1 - u) + G(ix + 1, iy + 1) * u) * v);
    }
  }
  return out.map(v => v / tot);
}
export function paint(size, fn) {
  const [c, g] = canvas(size), im = g.createImageData(size, size);
  for (let i = 0; i < size * size; i++) { const v = fn(i % size, i / size | 0, i); im.data[i * 4] = v[0]; im.data[i * 4 + 1] = v[1]; im.data[i * 4 + 2] = v[2]; im.data[i * 4 + 3] = v[3] ?? 255; }
  g.putImageData(im, 0, 0); return [c, g];
}
const grey = v => [v, v, v];
const cache = {}, once = (k, f) => () => cache[k] ??= f();
// detail maps: mid grey = no change
export const leatherTex = once('leather', () => {
  const a = noise(128, 5, 3), b = noise(128, 26, 9, 2);
  const [c, g] = paint(128, (x, y, i) => grey(128 + (a[i] - .5) * 110 + (Math.abs(b[i] - .5) < .06 ? -26 : 8)));
  const r = rng(5); g.lineWidth = .7; for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(230,220,210,${.12 + r() * .25})`; const x = r() * 128, y = r() * 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 22, y + (r() - .5) * 22); g.stroke(); }
  return toTex(c, { srgb: false });
});
export const denimTex = once('denim', () => { const a = noise(128, 6, 11), r = rng(2); return toTex(paint(128, (x, y, i) => grey(128 + ((x + y) % 4 < 2 ? 15 : -15) + (a[i] - .5) * 90 + (r() - .5) * 34))[0], { srgb: false }); });
export const clothTex = once('cloth', () => { const a = noise(128, 5, 21), r = rng(4); return toTex(paint(128, (x, y, i) => grey(126 + (x % 2 ? 6 : -6) + (a[i] - .5) * 80 + (r() - .5) * 14))[0], { srgb: false }); });
export const skinTex = once('skin', () => { const a = noise(128, 8, 31), r = rng(6); return toTex(paint(128, (x, y, i) => grey(128 + (a[i] - .5) * 60 + (r() - .5) * 16))[0], { srgb: false }); });
export const hairTex = once('hair', () => { const r = rng(8), col = Array.from({ length: 128 }, () => r()), a = noise(128, 4, 5); return toTex(paint(128, (x, y, i) => grey(128 + (col[(x + Math.round(a[i] * 14)) % 128] - .5) * 120))[0], { srgb: false }); });
export const grimeTex = once('grime', () => { const a = noise(128, 5, 41), b = noise(128, 20, 43, 3); return toTex(paint(128, (x, y, i) => grey(Math.min(255, Math.max(0, (a[i] * .7 + b[i] * .5 - .38) * 420))))[0], { srgb: false }); });
// the chrome look: a hand painted environment, the way a PS2 garage would fake it
export const envTex = once('env', () => {
  const [c, g] = canvas(256, 128), l = g.createLinearGradient(0, 0, 0, 128);
  [[0, '#cfd8e2'], [.2, '#8b9cad'], [.44, '#e9d2b0'], [.5, '#f4b56e'], [.53, '#2a2320'], [.7, '#4a4038'], [1, '#17130f']].forEach(s => l.addColorStop(...s)); g.fillStyle = l; g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#fff8e8'; g.filter = 'blur(2px)'; [[30, 18, 44, 7], [120, 14, 60, 8], [200, 22, 30, 6]].forEach(a => g.fillRect(...a));
  g.fillStyle = '#1b1715'; const r = rng(3); for (let i = 0; i < 24; i++) { const h = 3 + r() * 14; g.fillRect(r() * 256, 65 - h, 4 + r() * 14, h); }
  const t = toTex(c); t.mapping = THREE.EquirectangularReflectionMapping; return t;
});
// hard surfaces: red = where rust starts, green = fingerprints and scuffs. Big square texels on purpose.
export const pixTex = once('pix', () => { const a = noise(128, 9, 41, 3), b = noise(128, 32, 43, 2), c = noise(128, 11, 47, 3), r = rng(12), Q = v => Math.max(0, Math.min(255, Math.round(v * 9) / 9 * 255)); const t = toTex(paint(128, (x, y, i) => [Q((a[i] * .75 + b[i] * .5 - .42) * 1.75), Q(.5 + (c[i] - .5) * 1.3 + (r() - .5) * .28), 0])[0], { srgb: false, nearest: true }); return t; });
