// Low-poly figure kit: a pixel painter, a texture atlas, and skinned ring meshes.
// Everything the hero wears is made of these three, the way a PlayStation artist
// would have built him: few polygons, one small texture, light painted in by hand.
import * as THREE from 'three';
import { IDX } from './skeleton.js';
import { canvas, rng, noise } from './tex.js';
const { PI, sin, cos, abs, sign, min, max, floor, exp, hypot } = Math;
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
let NZ; const nz = (x, y) => (NZ ??= noise(64, 8, 7, 3))[(x & 63) + (y & 63) * 64];
export const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
export const mixc = (a, b, t) => { a = hex(a); b = hex(b); return '#' + a.map((v, i) => max(0, min(255, Math.round(v + (b[i] - v) * t))).toString(16).padStart(2, '0')).join(''); };
export const dark = (c, t = .4) => mixc(c, '#0c0a12', t), light = (c, t = .3) => mixc(c, '#fff3dc', t);

const q5 = (v, b) => min(255, floor(min(31, v / 255 * 31 + (b - .5) * .55 + .5)) * 8.2258);
// shadows lean blue, lights lean warm; one table per light step and dither cell
const TONE = new Uint8ClampedArray(28 * 16 * 768), READY = new Uint8Array(28 * 16);
function tone(q) { READY[q] = 1; const v = (q >> 4) / 14, b = (BAY[q & 15] + .5) / 16, lo = v < 1, o = q * 768; for (let i = 0; i < 256; i++) { TONE[o + i] = q5(i * v, b); TONE[o + 256 + i] = q5(i * (lo ? v ** 1.04 : v ** .97), b); TONE[o + 512 + i] = q5(i * v ** .86 + (lo ? (1 - v) * 5 : 0), b); } }
// the profile across a crease and its swell along the length, and a sheet of random flecks
const CREASE = Float32Array.from({ length: 113 }, (_, i) => { const z = (i - 63.5) / 16; return -exp(-z * z) + .75 * exp(-((z + 1.7) ** 2)); }), SWELL = Float32Array.from({ length: 65 }, (_, i) => sin(min(1, (i + .5) / 64) * PI) ** .6 || 0), FLECK = (r => Float32Array.from({ length: 65536 }, () => (r() - .5) * 2))(rng(77));

// A small canvas plus a light map. `s` holds painted light (1 = base colour).
// Everything is drawn in units; k real pixels make one unit, so cloth can be finer than its pattern.
export class Px {
  constructor(w, h, c = '#808080', k = 1) { [this.c, this.g] = canvas(w * k, h * k); this.w = w; this.h = h; this.k = k; this.s = new Float32Array(w * h * k * k).fill(1); this.g.fillStyle = c; this.g.fillRect(0, 0, w * k, h * k); this.g.scale(k, k); }
  rect(c, x, y, w, h) { this.g.fillStyle = c; this.g.fillRect(x, y, w, h); return this; }
  poly(c, ...p) { const g = this.g; g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.fill(); return this; }
  line(c, w, ...p) { const g = this.g; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); return this; }
  dash(c, w, d, ...p) { this.g.setLineDash(d); this.line(c, w, ...p); this.g.setLineDash([]); return this; }
  ell(c, x, y, rx, ry = rx, r = 0) { const g = this.g; g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, r, 0, 7); g.fill(); return this; }
  text(c, t, x, y, size, o = {}) { const g = this.g; g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); g.scale(o.sx || 1, 1); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${o.style || ''} 700 ${size}px "Saira Extra Condensed","Arial Narrow",sans-serif`; if (o.edge) { g.strokeStyle = o.edge; g.lineWidth = o.ew || 3; g.strokeText(t, 0, 0); } g.fillStyle = c; g.fillText(t, 0, 0); g.restore(); return this; }
  // draw f at x and at its wrapped copies, for details that cross the seam
  wrap(f) { for (const o of [-this.w, 0, this.w]) { this.g.save(); this.g.translate(o, 0); f(this); this.g.restore(); } return this; }
  shade(f) { const { k, s } = this, w = this.w * k, h = this.h * k; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) s[x + y * w] *= f((x + .5) / w, (y + .5) / h, x, y); return this; }
  // soft dab of light (a>0) or shadow (a<0)
  dab(x, y, rx, ry, a) { const { k, s } = this, w = this.w * k, h = this.h * k; x *= k; y *= k; rx *= k; ry *= k; for (let j = max(0, floor(y - ry * 2)); j < min(h, y + ry * 2); j++) { const e = ((j + .5 - y) / ry) ** 2; for (let i = floor(x - rx * 2); i < x + rx * 2; i++) { const d = ((i + .5 - x) / rx) ** 2 + e; if (d < 4.4) s[((i % w) + w) % w + j * w] *= 1 + a * exp(-d * 1.4); } } return this; }
  // a crease: dark valley with a lit ridge above it
  fold(x0, y0, x1, y1, wd = 1.6, a = .28) { const { k, s } = this, w = this.w * k, h = this.h * k; x0 *= k; y0 *= k; x1 *= k; y1 *= k; wd *= k; const m = min(6 * k, wd * 4), dx = x1 - x0, dy = y1 - y0, l = hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, q = (ny < 0 ? -1 : 1) / wd * 16, ll = 64 / l / l; for (let j = max(0, floor(min(y0, y1) - m)); j < min(h, max(y0, y1) + m); j++) for (let i = floor(min(x0, x1) - m); i < max(x0, x1) + m; i++) { const px = i + .5 - x0, py = j + .5 - y0, t = (px * dx + py * dy) * ll; if (t < 0 || t > 64) continue; const d = (px * nx + py * ny) * q; if (d > -64 && d < 48) s[((i % w) + w) % w + j * w] *= 1 + a * SWELL[t | 0] * CREASE[d + 64 | 0]; } return this; }
  folds(n, seed, a = .22, box = [0, 0, 1, 1]) { const r = rng(seed), { w, h } = this; for (let i = 0; i < n; i++) { const x = (box[0] + r() * (box[2] - box[0])) * w, y = (box[1] + r() * (box[3] - box[1])) * h, l = 5 + r() * 12, an = (r() - .5) * 1.3; this.fold(x - l * cos(an), y - l * sin(an) * .7, x + l * cos(an), y + l * sin(an) * .7, 1.1 + r(), a * (.6 + r() * .7)); } return this; }
  grain(a = .1, k = 1, seed = 0) { return this.shade((u, v, x, y) => 1 + (nz(x * k + seed * 17 | 0, y * k + seed * 29 | 0) - .5) * 2 * a); }
  speck(a = .08, seed = 1) { const { s } = this, n = s.length, o = seed * 7919; for (let i = 0; i < n; i++) s[i] *= 1 + a * FLECK[i + o & 65535]; return this; }
  // bake the light in, step the tones, and dither down to 15-bit colour
  done() {
    const { s, g } = this, w = this.w * this.k, h = this.h * this.k, im = g.getImageData(0, 0, w, h), d = im.data;
    // every outcome of light step, dither cell and channel value is worked out once, then looked up
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const c = (x & 3) + (y & 3) * 4, k = i * 4, q = floor(max(.1, min(1.9, s[i])) * 14 + (BAY[c] + .5) / 20) * 16 + c, o = q * 768; if (!READY[q]) tone(q); d[k] = TONE[o + d[k]]; d[k + 1] = TONE[o + 256 + d[k + 1]]; d[k + 2] = TONE[o + 512 + d[k + 2]]; }
    g.putImageData(im, 0, 0); return this;
  }
}

export class Atlas {
  constructor(size = 512) { this.size = size;[this.c, this.g] = canvas(size); this.x = this.y = this.row = 0; }
  // returns (u, v) -> atlas uv; v runs top to bottom
  put(px, bake = true) {
    if (bake) px.done(); const w = px.w * px.k, h = px.h * px.k, p = 1, S = this.size; if (this.x + w + 2 * p > S) { this.x = 0; this.y += this.row; this.row = 0; } if (this.y + h + 2 * p > S) console.warn('atlas full', w, h);
    const x = this.x + p, y = this.y + p, g = this.g; g.imageSmoothingEnabled = false; for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [0, 0]]) g.drawImage(px.c, x + ox, y + oy); this.x += w + 2 * p; this.row = max(this.row, h + 2 * p);
    const f = (u, v) => [(x + .02 + u * (w - .04)) / S, 1 - (y + .02 + v * (h - .04)) / S]; f.rect = [x / S, 1 - (y + h) / S, w / S, h / S]; f.at = [x, y]; return f;
  }
}

const sp = (v, e) => sign(v) * abs(v) ** (2 / e), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = a => { const l = hypot(...a) || 1; return a.map(v => v / l); };
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], lerp3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const mixw = (a, b, t) => { const o = {}; const p = (w, k) => { if (typeof w === 'string') w = { [w]: 1 }; for (const n in w) o[n] = (o[n] || 0) + w[n] * k; }; p(a, 1 - t); p(b, t); for (const n in o) if (o[n] < .01) delete o[n]; return o; };
// A closed ring of points. `up` points toward the previous row, `fr` is the front;
// angle 0 faces the front and grows to the viewer's right when seen from outside.
export function ring(c, up, fr, rx, rz, w, { n = 10, e = 2.5, a0 = -PI, a1 = PI, f } = {}) {
  const xa = nrm(cross(up, fr)), o = [], full = abs(a1 - a0 - 2 * PI) < 1e-6;
  for (let i = 0; i < (full ? n : n + 1); i++) { const a = a0 + (a1 - a0) * i / n; let x = sp(sin(a), e) * rx, z = sp(cos(a), e) * rz; if (f) [x, z] = f(x, z, a, i); o.push([c[0] + xa[0] * x + fr[0] * z, c[1] + xa[1] * x + fr[1] * z, c[2] + xa[2] * x + fr[2] * z, w]); } o.full = full; return o;
}
export class Fig {
  constructor() { this.P = []; this.N = []; this.U = []; this.S = []; this.W = []; }
  get n() { return this.P.length / 3; }
  vert(p, n, uv, w) {
    this.P.push(p[0], p[1], p[2]); this.N.push(...n); this.U.push(...uv); if (typeof w === 'string') { this.S.push(IDX[w], 0, 0, 0); this.W.push(1, 0, 0, 0); return; }
    const l = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4), t = l.reduce((a, b) => a + b[1], 0); for (let i = 0; i < 4; i++) { this.S.push(l[i] ? IDX[l[i][0]] : 0); this.W.push(l[i] ? l[i][1] / t : 0); }
  }
  tri(v, uv, vn, flat) { const f = nrm(cross(add(v[1], v[0], -1), add(v[2], v[0], -1))); if (!isFinite(f[0]) || hypot(...f) < .5) return; v.forEach((p, i) => { const n = vn ? nrm(add(vn[i].map(x => x * (1 - flat)), f, flat)) : f; this.vert(p, n, uv[i], p[3]); }); }
  // rows run top to bottom. opts: flat (0 smooth .. 1 faceted), top/bot caps, us/vs overrides
  grid(rows, uv, { flat = .55, top = 0, bot = 0, us, vs, wrapN = 0, flip = 0 } = {}) {
    const full = rows[0].full, m = rows[0].length, C = full ? m + 1 : m, R = rows.length, at = (j, i) => rows[j][full ? i % m : i];
    if (!vs) { vs = [0]; for (let j = 1; j < R; j++) { let d = 0; for (let i = 0; i < m; i++) d += hypot(...add(rows[j][i], rows[j - 1][i], -1).slice(0, 3)); vs.push(vs[j - 1] + d / m); } const t = vs[R - 1] || 1; vs = vs.map(v => v / t); }
    us ??= Array.from({ length: C }, (_, i) => i / (C - 1));
    const N = rows.map(r => r.map(() => [0, 0, 0])), acc = (j, i, f) => { const n = N[j][full ? i % m : i]; n[0] += f[0]; n[1] += f[1]; n[2] += f[2]; }, F = [];
    for (let j = 0; j < R - 1; j++) for (let i = 0; i < C - 1; i++) for (const t of [[[j, i], [j + 1, i], [j, i + 1]], [[j, i + 1], [j + 1, i], [j + 1, i + 1]]]) { const q = flip ? [t[0], t[2], t[1]] : t, v = q.map(k => at(...k)), f = cross(add(v[1], v[0], -1), add(v[2], v[0], -1)); q.forEach(k => acc(k[0], k[1], f)); F.push(q); }
    if (wrapN) for (let j = 0; j < R; j++) { const a = N[j][0], b = N[j][m - 1], s = add(a, b); N[j][0] = s; N[j][m - 1] = s; }
    for (const q of F) this.tri(q.map(k => at(...k)), q.map(([j, i]) => uv(us[i], vs[j])), q.map(([j, i]) => nrm(N[j][full ? i % m : i])), flat);
    for (const [on, j, rev] of [[top, 0, 0], [bot, R - 1, 1]]) if (on) { const r = rows[j], c = [0, 1, 2].map(k => r.reduce((a, p) => a + p[k], 0) / m); let w = {}; r.forEach(p => { w = mixw(w, p[3], .5); }); if (typeof on === 'number' && on !== 1) { const o = rows[rev ? R - 2 : 1], d = nrm([0, 1, 2].map(k => c[k] - o.reduce((a, p) => a + p[k], 0) / m)); c[0] += d[0] * on; c[1] += d[1] * on; c[2] += d[2] * on; } c.push(w); for (let i = 0; i < C - 1; i++) { const a = at(j, i), b = at(j, i + 1), t = rev ^ flip ? [a, c, b] : [a, b, c]; const uu = [uv(us[i], vs[j]), uv(us[i + 1], vs[j]), uv((us[i] + us[i + 1]) / 2, rev ? 1 : 0)]; this.tri(t, rev ^ flip ? [uu[0], uu[2], uu[1]] : uu); } }
    return this;
  }
  // tapered box. o centre, x/y/z half-axis vectors, tp scales the +y end, uv one region or {front,side,top}
  block(o, x, y, z, w, uv, { tx = 1, tz = 1, rows } = {}) {
    const p = (a, b, c) => { const kx = b > 0 ? tx : 1, kz = b > 0 ? tz : 1, q = [0, 1, 2].map(i => o[i] + x[i] * a * kx + y[i] * b + z[i] * c * kz); q.push(typeof w === 'function' ? w(q) : w); return q; }, r = k => typeof uv === 'function' ? uv : uv[k] || uv.side || uv.front;
    const f = (a, b, c, d, u) => { const U = [u(0, 0), u(0, 1), u(1, 1), u(1, 0)]; this.tri([a, b, c], [U[0], U[1], U[2]]); this.tri([a, c, d], [U[0], U[2], U[3]]); };
    const hand = cross(x, y)[0] * z[0] + cross(x, y)[1] * z[1] + cross(x, y)[2] * z[2] > 0, g = (a, b, c, d, u) => hand ? f(a, b, c, d, u) : f(d, c, b, a, u);
    g(p(-1, 1, 1), p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), r('front')); g(p(1, 1, -1), p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), r('back')); g(p(1, 1, 1), p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), r('side')); g(p(-1, 1, -1), p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), r('side')); g(p(-1, 1, -1), p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), r('top')); g(p(-1, -1, 1), p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), r('bot')); return this;
  }
  // double-sided flat strip or flap from explicit corners
  quad(a, b, c, d, w, uv, both = 1) { const P = [a, b, c, d].map(p => [p[0], p[1], p[2], p[3] || w]), U = [uv(0, 0), uv(0, 1), uv(1, 1), uv(1, 0)]; this.tri([P[0], P[1], P[2]], [U[0], U[1], U[2]]); this.tri([P[0], P[2], P[3]], [U[0], U[2], U[3]]); if (both) { this.tri([P[2], P[1], P[0]], [U[2], U[1], U[0]]); this.tri([P[3], P[2], P[0]], [U[3], U[2], U[0]]); } return this; }
  // repeat everything added since `from` on his right side
  mirror(from) { const SW = this.sw ??= Object.fromEntries(Object.entries(IDX).map(([k, i]) => [i, /[LR]$/.test(k) && IDX[k.slice(0, -1) + (k.endsWith('L') ? 'R' : 'L')] !== undefined ? IDX[k.slice(0, -1) + (k.endsWith('L') ? 'R' : 'L')] : i])); const e = this.n; for (let i = from; i < e; i += 3) for (const j of [i, i + 2, i + 1]) { this.P.push(-this.P[j * 3], this.P[j * 3 + 1], this.P[j * 3 + 2]); this.N.push(-this.N[j * 3], this.N[j * 3 + 1], this.N[j * 3 + 2]); this.U.push(this.U[j * 2], this.U[j * 2 + 1]); for (let k = 0; k < 4; k++) { this.S.push(SW[this.S[j * 4 + k]]); this.W.push(this.W[j * 4 + k]); } } return this; }
  both(f) { const s = this.n; f(this); return this.mirror(s); }
  geometry() { const g = new THREE.BufferGeometry(), a = (n, d, k, T = Float32Array) => g.setAttribute(n, new THREE.BufferAttribute(new T(d), k)); a('position', this.P, 3); a('normal', this.N, 3); a('uv', this.U, 2); a('skinIndex', this.S, 4, Uint16Array); a('skinWeight', this.W, 4); return g; }
}
