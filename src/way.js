// Finding a way through the streets: a fine grid that travels with the hero. Everyone near him uses it.
import { bumps, toLocal } from './inside.js';
const N = 84, C = .6, SQ = Math.SQRT2, { floor, hypot, abs, min, max } = Math, D8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, SQ], [1, -1, SQ], [-1, 1, SQ], [-1, -1, SQ]];
export class Way {
  constructor(city) { this.c = city; this.s = new Uint8Array(N * N); this.e = new Uint8Array(N * N); this.f = new Float32Array(N * N).fill(1e9); this.x0 = 1e9; this.z0 = 1e9; this.ver = -1; this.row = N; this.q = Array.from({ length: 512 }, () => []); }
  covers(x, z) { return x > this.x0 && z > this.z0 && x < this.x0 + N * C && z < this.z0 + N * C; }
  // rows are filled a few at a time, so moving on never costs a whole frame
  update(x, z, rows = 14) {
    const c = this.c; if (this.row >= N && (abs(x - this.x0 - N * C / 2) > 9 || abs(z - this.z0 - N * C / 2) > 9 || this.ver !== c.ver || this.fv !== c.built?.ver)) { this.nx = (floor(x / C) - N / 2) * C; this.nz = (floor(z / C) - N / 2) * C; this.row = 0; this.b = new Uint8Array(N * N); this.g = new Uint8Array(N * N); this.nv = c.ver; this.fv = c.built?.ver; }
    if (this.row < N) { for (let n = 0; n < rows && this.row < N; n++, this.row++) for (let i = 0; i < N; i++) { const X = this.nx + (i + .5) * C, Z = this.nz + (this.row + .5) * C; if (!this.open(X, Z)) this.b[this.row * N + i] = 1; else this.g[this.row * N + i] = c.between(X, Z, C); } if (this.row >= N) { this.s = this.b; this.e = this.g; this.x0 = this.nx; this.z0 = this.nz; this.ver = this.nv; this.to = -1; } }
    if (!this.covers(x, z)) return; let k = this.cell(x, z); if (this.s[k]) k = this.free(k, x, z); if (k !== this.to) { this.to = k; this.flood(k); }
  }
  open(x, z) { const c = this.c, W = c.walled(x, z); if (W) return W > 1; const s = c.room(x, z) || c.nearDoor(x, z, 1); if (s) { if (c.built?.full(x, z, .2)) return false; const [u, v] = toLocal(s, x, z); return !bumps(s, u, v).some(f => { const r = f.t ? .2 : .12; return abs(u - f.u) < f.w / 2 + r && abs(v - f.v) < f.d / 2 + r; }); } return c.free(x, z, .2, 1); }
  // a wall too thin for the grid stands between two cells side by side
  bar(v, a, b) { const { e } = this; return a ? e[a > 0 ? v : v - 1] & 1 : e[b > 0 ? v : v - N] & 2; }
  barred(v, a, b) { return a && b ? this.bar(v, a, 0) || this.bar(v, 0, b) || this.bar(v + a, 0, b) || this.bar(v + b * N, a, 0) : this.bar(v, a, b); }
  cell(x, z) { return floor((z - this.z0) / C) * N + floor((x - this.x0) / C); }
  // the nearest open cell on this side of the walls
  free(k, x, z) { let b = 9, o = k; const i0 = k % N, j0 = floor(k / N); for (let j = max(0, j0 - 3); j <= min(N - 1, j0 + 3); j++) for (let i = max(0, i0 - 3); i <= min(N - 1, i0 + 3); i++) { const d = hypot(this.x0 + (i + .5) * C - x, this.z0 + (j + .5) * C - z); if (!this.s[j * N + i] && d < b && !this.c.crossed(x, z, this.x0 + (i + .5) * C, this.z0 + (j + .5) * C)) { b = d; o = j * N + i; } } return o; }
  // steps to the hero from every cell, spreading outwards in rings
  flood(k) {
    const { f, s, q } = this, B = q.length; f.fill(1e9); f[k] = 0; for (const l of q) l.length = 0; q[0].push(k); let left = 1; for (let r = 0; left > 0 && r < B * 4; r++) { const l = q[r % B]; for (let n = 0; n < l.length; n++) { const v = l[n], d = f[v]; left--; if (floor(d) !== r) continue; const i = v % N, j = floor(v / N); for (const [a, b, w] of D8) { const p = i + a, m = j + b; if (p < 0 || m < 0 || p >= N || m >= N) continue; const u = m * N + p; if (s[u] || a && b && (s[j * N + p] || s[m * N + i]) || this.barred(v, a, b)) continue; const e = d + w; if (e < f[u] - 1e-4) { f[u] = e; q[floor(e) % B].push(u); left++; } } } l.length = 0; }
  }
  // the next point on the way to the hero, or null when there is none: two cells on, unless that cuts a corner
  step(x, z) { if (!this.covers(x, z)) return null; let k = this.cell(x, z); if (this.s[k]) k = this.free(k, x, z); let i = k % N, j = floor(k / N), b = this.f[k]; if (b > 1e8) return null; for (let n = 0; n < 2; n++) { let bi = -1, bj = 0, v0 = this.f[j * N + i]; for (const [a, c] of D8) { const p = i + a, m = j + c; if (p < 0 || m < 0 || p >= N || m >= N) continue; if (a && c && (this.s[j * N + p] || this.s[m * N + i]) || this.barred(j * N + i, a, c)) continue; const v = this.f[m * N + p]; if (v < v0) { v0 = v; bi = p; bj = m; } } if (bi < 0) break; const X = this.x0 + (bi + .5) * C, Z = this.z0 + (bj + .5) * C; if (n && !(this.open(x + (X - x) * .33, z + (Z - z) * .33) && this.open(x + (X - x) * .66, z + (Z - z) * .66))) break; i = bi; j = bj; } return [this.x0 + (i + .5) * C, this.z0 + (j + .5) * C]; }
}
