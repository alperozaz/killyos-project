// Where a big house stands in a hillside: a level yard round it, the hill held back (and the yard held up) by stone walls in two steps with planting between them,
// a railing where one could fall, and steps down the slope. Every height follows from shape(), so the ground he walks on, the walls and the picture agree
import { ring } from './water.js';
import { LAYER } from './facade.js';
const { hypot, min, max, abs, floor, round, atan2, PI } = Math;
// yard: level ground at y. bank: the planted step between the two walls, never more than up above the yard or down below it. soft: before the door and at the way in the ground outside comes up or down to the yard
// hold: lengths of wall; 11 plain, 12 with a railing. hedge: what grows on the step. steps: the way down. Left open between them: the way in, where hill and yard are level
export const SITES = [{
  // Erzurumlu Otel, between Dede Sokağı and Kalecik Caddesi
  y: 1.66, up: 5.25, down: 5.5, soft: [[266.4, -14.4, 2.6, 7], [300.2, .7, 1.7, 5]],
  yard: [257.2, 9.9, 256.9, 10.9, 264.6, 13.5, 266.6, 14.2, 262.7, 27.2, 270, 29.9, 273, 31.7, 285, 30.2, 287.9, 29.5, 299.6, 2.4, 310.7, -23.3, 310.4, -27, 297.5, -31.4, 294.8, -34.2, 292.9, -35.2, 275.2, -40.9, 275, -38.6, 265.2, -10, 263.8, -9.3],
  bank: [271, 28, 270, 29.9, 272.4, 33.4, 286, 31.8, 291.2, 30.9, 303.2, 3, 314, -21.9, 314.2, -26.5, 312.5, -28.7, 298.6, -32.9, 296.4, -35.7, 292.6, -37.1, 275.8, -42.3, 275.2, -40.9, 282, -36],
  clear: [253.5, 10, 283, 38],
  hold: [[12, 265.8, -10.2, 263.8, -9.3, 257.2, 9.9, 256.9, 10.9, 264.6, 13.5, 266.6, 14.2, 262.7, 27.2, 270, 29.9], [11, 270, 29.9, 273, 31.7, 285, 30.2, 287.9, 29.5, 299.3, 3.1], [12, 301.2, -1.5, 310.7, -23.3, 310.4, -27, 297.5, -31.4, 294.8, -34.2, 292.9, -35.2, 275.2, -40.9, 275.1, -39.2],
    [12, 270, 29.9, 272.4, 33.4, 286, 31.8, 291.2, 30.9, 297.6, 16.1], [11, 307.9, -7.9, 314, -21.9, 314.2, -26.5, 312.5, -28.7, 298.6, -32.9, 296.4, -35.7, 292.6, -37.1, 275.8, -42.3, 275.2, -40.9]],
  hedge: [[272.9, 32.7, 285.6, 31.1, 289.2, 30.5, 296.2, 14.4], [307.4, -11.4, 312.3, -22.6, 312.3, -26.9, 298.3, -32]],
  steps: [286.4, 35.6, 291.8, 34.6, 293.6, 31.2, 305.1, 4.6, 303.6, 1.2, 299.2, .2],
  put: [['tree', 291.6, 25.8], ['tree', 294.6, 18.8], ['tree', 303.2, -.4], ['tree', 308.6, -14], ['tree', 311.6, -21], ['bench', 297.3, -8.6, 113], ['bench', 302.2, -20, 113], ['bench', 287.6, 22.6, 113], ['bin', 295.6, -3.8]]
}];
const box = p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < p.length; i += 2) { a = min(a, p[i]); c = max(c, p[i]); b = min(b, p[i + 1]); d = max(d, p[i + 1]); } return [a, b, c, d]; }, ss = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
for (const s of SITES) { const a = box(s.yard), b = box(s.bank); s.b = [min(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), max(a[3], b[3])]; }
const at = (x, z, r = 0) => SITES.find(s => x > s.b[0] - r && x < s.b[2] + r && z > s.b[1] - r && z < s.b[3] + r), zone = (s, x, z) => ring(s.yard, x, z)[1] ? 1 : ring(s.bank, x, z)[1] ? 2 : 0;
// the ground there, out of what it would be without any of this
export function shape(x, z, y) {
  const s = at(x, z); if (!s) return y; for (const [u, v, r0, r1] of s.soft) { const d = hypot(x - u, z - v); if (d < r1) y += (s.y - y) * (1 - ss(r0, r1, d)); } const k = zone(s, x, z); return k === 1 ? s.y : k ? max(s.y - s.down, min(s.y + s.up, y)) : y;
}
// a house that stands in such a yard needs no ground of its own
export const seated = (x, z) => { const s = at(x, z); return !!s && ring(s.yard, x, z)[1]; };
// garden walls the map has there are gone, and so are the odd ends of them in between (clear: x, z to x, z)
export const cleared = (x, z) => { const s = at(x, z, 6); if (!s) return false; const c = s.clear; return zone(s, x, z) > 0 || x > c[0] && z > c[1] && x < c[2] && z < c[3] || min(ring(s.yard, x, z)[0], ring(s.bank, x, z)[0]) < 2.6; };
export const within = b => SITES.some(s => s.b[0] - 1 < b[2] && s.b[2] + 1 > b[0] && s.b[1] - 1 < b[3] && s.b[3] + 1 > b[1]);
// does a wall run through this little square of ground? It is left out there: the wall, its coping and the gutter at its foot cover the gap
export function split(x, z, e, H) { const s = at(x, z, 1); if (!s || max(...H) - min(...H) < .5) return false; const k = zone(s, x, z); return zone(s, x + e, z) !== k || zone(s, x, z + e) !== k || zone(s, x + e, z + e) !== k; }
// ---------- what the map gets on top of its own ----------
const TILE = 1024, tenth = v => round(v * 10), code = (p, X, Z) => { const o = []; let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { const a = tenth(p[i] - X), b = tenth(p[i + 1] - Z); o.push(a - x, b - z); x = a; z = b; } return o; };
export function records(i, j) {
  const X = i * TILE, Z = j * TILE, out = []; for (const s of SITES) {
    const inb = (x, z) => x >= X && z >= Z && x < X + TILE && z < Z + TILE; if (s.b[0] > X + TILE || s.b[2] < X || s.b[1] > Z + TILE || s.b[3] < Z) continue; out.push(['a', 6, code(s.yard, X, Z)]); if (s.steps.length) out.push(['r', 10, -1, 22, 0, code(s.steps, X, Z)]);
    for (const [t, ...p] of [...s.hold, ...s.hedge.map(p => [13, ...p])]) for (let k = 0; k + 3 < p.length; k += 2) for (const L of clip(p.slice(k, k + 4), X, Z)) out.push(['w', t, code(L, X, Z)]);
    for (const [k, x, z, a] of s.put) if (inb(x, z)) out.push(['p', k, tenth(x - X), tenth(z - Z), '', a || 0]);
  } return out;
}
// the part of a straight line that lies in one square of the map
function clip(p, X, Z) { let a = 0, b = 1; const d = [p[2] - p[0], p[3] - p[1]]; for (const [o, e, lo] of [[p[0], d[0], X], [p[1], d[1], Z]]) { if (abs(e) < 1e-6) { if (o < lo || o >= lo + TILE) return []; continue; } const m = (lo - o) / e, n = (lo + TILE - o) / e; a = max(a, min(m, n)); b = min(b, max(m, n)); } return b - a < 1e-3 ? [] : [[p[0] + d[0] * a, p[1] + d[1] * a, p[0] + d[0] * b, p[1] + d[1] * b]]; }
// ---------- the walls ----------
const COPE = [.60, .58, .53], STONES = [[.60, .56, .48], [.55, .52, .46], [.63, .58, .49]], IRON = [.045, .05, .05], DARK = [.05, .05, .045], BED = [.30, .29, .27];
// one straight length of it. The side that lies higher is the one it holds. land: the height of the ground; c: the square it is drawn with
export function retain(q, land, c, w, i) {
  const X = c.X - c.x, Z = c.Z - c.z, ax = w.p[i] + X, az = w.p[i + 1] + Z, dx = w.p[i + 2] - w.p[i], dz = w.p[i + 3] - w.p[i + 1], l = hypot(dx, dz); if (l < .1) return; const ux = dx / l, uz = dz / l, ST = [LAYER.stone[0], 1], PL = [LAYER.plain[0], 1], LF = [LAYER.leaf[0], 1], W = [LAYER.white[0], 1], yaw = atan2(dx, dz) - PI / 2, g = (x, z) => land(x + c.x, z + c.z), dot = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); }; q.id = -7;
  if (w.t === 13) { const n = max(1, round(l / 1.1)), s = l / n; for (let k = 0; k < n; k++) { const e = (k + .5) * s, x = ax + ux * e, z = az + uz * e, r = dot(floor((x + c.x) * 3), floor((z + c.z) * 3)), v = dot(floor((z + c.z) * 5), floor((x + c.x) * 5)), h = .55 + r * .6; q.box(x, g(x, z) - .5, z, s * (.9 + v * .25), h + .5, .62 + v * .3, yaw + (r - .5) * .5, [.075 + r * .05, .115 + v * .05, .045], LF, LF); } return; }
  const mx = ax + dx / 2, mz = az + dz / 2, up = g(mx - uz * .3, mz + ux * .3) > g(mx + uz * .3, mz - ux * .3) ? 1 : -1, nx = -uz * up, nz = ux * up, n = max(1, round(l / 1.6)), P = [], rail = w.t === 12, tone = STONES[floor(dot(floor(w.p[0]), floor(w.p[1])) * 3)];
  for (let k = 0; k <= n; k++) { const e = l * k / n, f = max(.12, min(l - .12, e)), x = ax + ux * f, z = az + uz * f, hi = g(x + nx * .12, z + nz * .12), lo = min(hi, g(x - nx * .12, z - nz * .12)); P.push({ e, x: ax + ux * e, z: az + uz * e, hi, lo }); }
  // v: across the wall, 0 at its face, more towards the hill. Seen from in front of it the quads run the other way round when the hill is on the right
  const at = (p, v, y) => [p.x + nx * v, y, p.z + nz * v], put = (a, b, c, d, N, col, L, uv) => { q.quad(a, b, c, d, N, [0, 0, 1, 1], col, L); q.u.splice(-8, 8, ...uv); }, F = [-nx, 0, -nz], U = [0, 1, 0];
  for (let k = 0; k < n; k++) {
    let a = P[k], b = P[k + 1]; if (max(a.hi - a.lo, b.hi - b.lo) < .2) continue; if (up > 0) [a, b] = [b, a]; const u = a.e / 2, v = b.e / 2, t = .15, y0 = a.lo - .6, y1 = b.lo - .6;
    put(at(a, 0, y0), at(b, 0, y1), at(b, 0, b.hi + .01), at(a, 0, a.hi + .01), F, tone, ST, [u, y0 / 2, v, y1 / 2, v, b.hi / 2, u, a.hi / 2]);
    const uv = d => [u, 0, v, 0, v, d, u, d]; put(at(a, -.09, a.hi - .02), at(b, -.09, b.hi - .02), at(b, -.09, b.hi + t), at(a, -.09, a.hi + t), F, COPE, PL, uv(.1)); put(at(a, -.09, a.hi + t), at(b, -.09, b.hi + t), at(b, .74, b.hi + t), at(a, .74, a.hi + t), U, COPE, PL, uv(.4)); put(at(b, .74, b.hi - .5), at(a, .74, a.hi - .5), at(a, .74, a.hi + t), at(b, .74, b.hi + t), [nx, 0, nz], COPE, PL, uv(.3));
    // the gutter at its foot
    put(at(a, -.74, a.lo + .04), at(b, -.74, b.lo + .04), at(b, .02, b.lo + .04), at(a, .02, a.lo + .04), U, BED, PL, uv(.4)); put(at(a, -.74, a.lo - .4), at(b, -.74, b.lo - .4), at(b, -.74, b.lo + .04), at(a, -.74, a.lo + .04), F, BED, PL, uv(.2));
    const H = min(a.hi - a.lo, b.hi - b.lo), x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, lo = (a.lo + b.lo) / 2; if (H > 2 && k % 2) for (let y = lo + .8; y < lo + H - .8; y += 2.2) q.box(x - nx * .05, y, z - nz * .05, .1, .1, .14, yaw, DARK, W, W);
    if (rail) for (const y of [.35, .66, .98]) for (const f of [1, -1]) { const s = f > 0 ? [a, b] : [b, a]; put(at(s[0], .12, s[0].hi + t + y), at(s[1], .12, s[1].hi + t + y), at(s[1], .12, s[1].hi + t + y + .05), at(s[0], .12, s[0].hi + t + y + .05), F.map(v => v * f), IRON, W, uv(1)); }
  }
  for (let k = 0; k <= n; k++) { const p = P[k], H = p.hi - p.lo; if (H < .2) continue; if (rail) q.box(p.x + nx * .12, p.hi + .1, p.z + nz * .12, .06, 1.1, .06, yaw, IRON, W, W); if (H > 1.2 && (k === 0 || k === n || k % 3 === 0)) q.box(p.x + nx * .04, p.lo - .5, p.z + nz * .04, .5, H + .5 + (k % n ? -.1 : .2), k % n ? .42 : .6, yaw, COPE, PL, PL); }
}
