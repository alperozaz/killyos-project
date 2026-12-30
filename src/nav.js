// Finding a way in. One coarse grid around the garage; a wall is not impassable to the dead,
// only expensive, so a crowd walks to the weakest point and starts hitting it.
import { BUILD, rectsOf } from './build.js';
import { own, cornersOf } from './field.js';
const X0 = -16.5, Z0 = -14.5, C = .5, W = 70, H = 76, N = W * H, R = .26, SQ = Math.SQRT2, { min, max, floor, hypot, abs } = Math;
const D8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, SQ], [1, -1, SQ], [-1, 1, SQ], [-1, -1, SQ]];
const clampi = (v, n) => v < 0 ? 0 : v >= n ? n - 1 : v;
// whether the straight line from one point to the other runs through a box
export const crosses = (ax, az, bx, bz, x0, z0, x1, z1) => { let a = 0, b = 1; for (const [o, d, lo, hi] of [[ax, bx - ax, x0, x1], [az, bz - az, z0, z1]]) { if (abs(d) < 1e-6) { if (o < lo || o > hi) return false; continue; } const u = (lo - o) / d, v = (hi - o) / d; a = max(a, min(u, v)); b = min(b, max(u, v)); } return a < b; };
export class Nav {
  constructor(world, base, app) { Object.assign(this, { world, base, app }); this.stat = new Uint8Array(N); this.base0 = new Uint8Array(N); this.town = null; this.stale = 1; this.who = new Uint8Array(N); this.cost = new Float32Array(N); this.fields = new Map(); this.hk = new Float32Array(N * 4); this.hv = new Int32Array(N * 4); this.bake(); }
  get boards() { return this.app.sim.s.boards; }
  cell(x, z) { return clampi(floor((x - X0) / C), W) + clampi(floor((z - Z0) / C), H) * W; }
  covers(x, z) { return x > X0 && z > Z0 && x < X0 + W * C && z < Z0 + H * C; }
  mark(s, a, b, c, d, f = (x, z) => hypot(x - min(max(x, a), c), z - min(max(z, b), d)) < R) { for (let j = max(0, floor((b - R - Z0) / C)); j <= min(H - 1, floor((d + R - Z0) / C)); j++) for (let i = max(0, floor((a - R - X0) / C)); i <= min(W - 1, floor((c + R - X0) / C)); i++) if (f(X0 + (i + .5) * C, Z0 + (j + .5) * C)) s[i + j * W] = 1; }
  // walls, trees and furniture; again after a tree comes down
  bake() {
    const s = this.base0.fill(0); if (this.town) s.set(this.town); const mark = (a, b, c, d, f) => this.mark(s, a, b, c, d, f);
    for (const [a, b, c, d] of this.world.boxes) mark(a, b, c, d, (x, z) => hypot(x - min(max(x, a), c), z - min(max(z, b), d)) < R); for (const [x0, z0, r] of this.world.circles) mark(x0 - r, z0 - r, x0 + r, z0 + r, (x, z) => hypot(x - x0, z - z0) < r + R * .7); this.ver = -1;
  }
  // the street, parked cars and the neighbours' houses, once those squares have been built
  survey() { const c = this.world.city; if (!this.stale || [0, W * C - .1].some(u => [0, H * C - .1].some(v => !(c.square(X0 + u, Z0 + v)?.st > 2)))) return; this.stale = 0; const t = this.town = new Uint8Array(N); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = X0 + (i + .5) * C, z = Z0 + (j + .5) * C; if (!c.inLot(x, z, .3) && !c.free(x, z, R)) t[i + j * W] = 1; } this.bake(); }
  layer() {
    this.ver = this.base.ver; this.bv = this.boards.winL * 4 + this.boards.winR; this.who.fill(0); this.cost.fill(0); this.refs = [null]; this.fields.clear(); this.stat.set(this.base0); for (const q of this.world.dyn) if (!q.s) this.mark(this.stat, q[0], q[1], q[2], q[3]); this.bikeV = this.parked; for (const [x, z, r] of this.app.bikeCircles(this.app.riding)) if (this.covers(x, z)) this.mark(this.stat, x - r, z - r, x + r, z + r, (p, q) => hypot(p - x, q - z) < r + R * .8);
    const put = (s, c, force, B) => { const n = this.refs.push(s) - 1, [a, b, e, d] = B || this.base.box(s); for (let j = max(0, floor((b - R - Z0) / C)); j <= min(H - 1, floor((d + R - Z0) / C)); j++) for (let i = max(0, floor((a - R - X0) / C)); i <= min(W - 1, floor((e + R - X0) / C)); i++) { const x = X0 + (i + .5) * C, z = Z0 + (j + .5) * C, k = i + j * W; if (hypot(x - min(max(x, a), e), z - min(max(z, b), d)) >= R || (this.stat[k] && !force)) continue; if (!this.who[k] || this.cost[k] > c) { this.who[k] = n; this.cost[k] = c; } } };
    for (const s of this.base.list) if (own(s)) { if (s.p === undefined && abs(s.y) < 1 && this.covers(s.x, s.z)) for (const q of rectsOf(s)) { const P = cornersOf(s, q); put(s, 3 + min(60, s.hp / 16), 0, [min(...P.map(p => p[0])), min(...P.map(p => p[1])), max(...P.map(p => p[0])), max(...P.map(p => p[1]))]); } } else if (this.base.solid(s)) put(s, 3 + min(40, s.hp / 16)); if (this.base.solid(this.base.shutter)) put(this.base.shutter, 3 + this.base.shutter.hp / 16);
    for (const w of this.base.wins) { const n = this.boards[w.id], b = this.base.box(w), f = this.refs.push(w) - 1; for (let j = floor((b[1] + .3 - Z0) / C); j <= floor((b[3] - .3 - Z0) / C); j++) for (let i = floor((b[0] - R - X0) / C); i <= floor((b[2] + R - X0) / C); i++) { const q = i + j * W; this.who[q] = f; this.cost[q] = 5 + n * 5; } }
  }
  // parked motorcycles count as furniture; the one being ridden does not
  get parked() { let s = ''; for (const [x, z] of this.app.bikeCircles(this.app.riding)) s += (x * 4 | 0) + ',' + (z * 4 | 0) + ' '; return s; }
  fresh() { const t = this.app.me.t0; if (t !== this.t0) { this.t0 = t; if (this.bikeV !== this.parked) this.ver = -1; } if (this.ver !== this.base.ver || this.bv !== this.boards.winL * 4 + this.boards.winR) this.layer(); }
  // distance-to-target for every cell, cheapest first
  // hero: gates open for the living, windows and walls do not. 2: the bandits, who break what is in the way but do not climb
  field(x, z, hero) {
    this.fresh(); let c = this.cell(x, z); if (this.stat[c] && !this.who[c]) { let best = 9; const cx = c % W, cz = c / W | 0; for (let j = -3; j < 4; j++) for (let i = -3; i < 4; i++) { const a = cx + i, b = cz + j; if (a < 0 || b < 0 || a >= W || b >= H) continue; const k = a + b * W, d = hypot(X0 + (a + .5) * C - x, Z0 + (b + .5) * C - z); if (!this.stat[k] && d < best) { best = d; c = k; } } }
    const id = c + N * (hero || 0), old = this.fields.get(id); if (old) { this.fields.delete(id); this.fields.set(id, old); return old; } if (this.fields.size > 9) this.fields.delete(this.fields.keys().next().value);
    const f = new Float32Array(N).fill(1e9), { hk, hv, stat, who, cost } = this; let n = 0; const push = (k, v) => { let i = n++; while (i > 0) { const p = (i - 1) >> 1; if (hk[p] <= k) break; hk[i] = hk[p]; hv[i] = hv[p]; i = p; } hk[i] = k; hv[i] = v; }, pop = () => { const v = hv[0], k = hk[--n], u = hv[n]; let i = 0; for (; ;) { let q = i * 2 + 1; if (q >= n) break; if (q + 1 < n && hk[q + 1] < hk[q]) q++; if (hk[q] >= k) break; hk[i] = hk[q]; hv[i] = hv[q]; i = q; } hk[i] = k; hv[i] = u; return v; };
    f[c] = 0; push(0, c); while (n) { const d = hk[0], v = pop(); if (d > f[v]) continue; const i = v % W, j = v / W | 0, here = !who[v] ? 0 : hero ? /gate|hdoor/.test(this.refs[who[v]].t) ? 2 : hero < 2 ? 400 : this.refs[who[v]].t === 'shutter' ? 60 : this.refs[who[v]].t === 'window' ? 900 : 300 : cost[v]; for (const [a, b, w] of D8) { const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= W || q >= H) continue; const k = p + q * W; if (stat[k] && !who[k]) continue; if (a && b) { const m = i + q * W, o = p + j * W; if ((stat[m] || who[m]) || (stat[o] || who[o])) continue; } const e = d + w + here; if (e < f[k] && n < N * 4 - 8) { f[k] = e; push(e, k); } } }
    this.fields.set(id, f); return f;
  }
  // which way from here: [x, z, structure in the way]
  step(f, x, z) {
    let i = clampi(floor((x - X0) / C), W), j = clampi(floor((z - Z0) / C), H), s = null; for (let n = 0; n < 3; n++) { let best = n ? f[i + j * W] : 1e9, bi = -1, bj = 0; for (const [a, b, w] of D8) { const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= W || q >= H) continue; const k = p + q * W, v = f[k]; if (v + w * .5 >= best + .5) continue; if (a && b) { const m = i + q * W, o = p + j * W; if (this.stat[m] || this.who[m] || this.stat[o] || this.who[o]) continue; } if (v < best) { best = v; bi = p; bj = q; } } if (bi < 0) break; i = bi; j = bj; const h = this.who[i + j * W]; if (h) { s = this.refs[h]; break; } }
    return [X0 + (i + .5) * C, Z0 + (j + .5) * C, s];
  }
  // nothing at all to walk into on a straight line
  // whether the straight line is clear. hero: he may end up right beside something he built, as long as the line does not run through it
  open(x0, z0, x1, z1, hero) { this.fresh(); const l = hypot(x1 - x0, z1 - z0), n = Math.ceil(l / .24); for (let i = 1; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; if (!this.covers(x, z)) continue; const k = this.cell(x, z); if (this.stat[k] && l - l * i / n > .5) return false; if (this.who[k] && !(hero && l - l * i / n < .9 && !crosses(x0, z0, x1, z1, ...this.base.box(this.refs[this.who[k]])))) return false; } return true; }
  // is there a way in from outside without breaking anything?
  get shut() { this.fresh(); if (this.sealV === this.ver) return this.seal; this.sealV = this.ver; const seen = new Uint8Array(N), q = [this.cell(0, 6.5)]; seen[q[0]] = 1; this.seal = true; while (q.length) { const v = q.pop(), i = v % W, j = v / W | 0; if (!i || !j || i === W - 1 || j === H - 1) { this.seal = false; break; } for (const k of [v - 1, v + 1, v - W, v + W]) if (!seen[k] && !this.stat[k] && !this.who[k]) { seen[k] = 1; q.push(k); } } return this.seal; }
  // walls and boards stop a look, windows and doorways let it through (sight.js)
  far(x0, z0, x1, z1) { const c = this.world.city; return (!c.inLot(x0, z0) || !c.inLot(x1, z1)) && !c.clear(x0, z0, x1, z1, 0, 1, this.app.me.p.y); }
  sees(x0, z0, x1, z1) { return this.app.sight.sees(x0, z0, x1, z1); }
  // can an arm or a weapon get across?
  reach(x0, z0, x1, z1, mesh) { for (const b of this.world.walled) if (cross(b, x0, z0, x1, z1)) return false; for (const b of this.world.dyn) { const s = b.s; if (!s || BUILD[s.t]?.over || (mesh && s.t === 'mesh' && s.lv < 2)) continue; if (cross(b, x0, z0, x1, z1)) return false; } return !this.far(x0, z0, x1, z1); }
}
function cross([a, b, c, d], x0, z0, x1, z1) { let lo = 0, hi = 1; for (const [p, q, m, n] of [[x0, x1 - x0, a, c], [z0, z1 - z0, b, d]]) { if (abs(q) < 1e-9) { if (p < m || p > n) return false; continue; } const u = (m - p) / q, v = (n - p) / q; lo = max(lo, min(u, v)); hi = min(hi, max(u, v)); } return lo <= hi; }
