// Houses once stood on ground levelled to the middle height of their plot. Now each stands at the height of its own front door and the hill goes on round it (city.js, level).
// What older worlds have standing, lying or parked there is lifted or lowered with the floor or the ground it was on: once for every large square of the map, by whoever loads it first
const { floor, abs, hypot } = Math, TILE = 1024, CH = 64;
export const EVEN = '%';
export class Relief {
  constructor(a) { this.a = a; this.t = 0; }
  // how much higher the floor or the ground is there now
  by(x, z) {
    const { city } = this.a; for (const b of city.spill.get((floor(x / CH) + 4096) * 8192 + floor(z / CH) + 4096) || []) if (city.holds(b, x, z)) {
      if (!b.shops.length || b.shops.some(s => s.k === 'home')) return city.level(b) - city.was(b); let best = null, d = 1e9; for (const s of b.shops) { const e = hypot(s.x - x, s.z - z); if (e < d) { d = e; best = s; } } const [u, v] = city.porch(best, .4); return city.bed(u, v) - city.before(u, v);
    }
    return city.water.deck(x, z) !== null ? 0 : city.bed(x, z) - city.before(x, z);
  }
  ready(i, j) { const T = this.a.city.tiles; if (!T.get(i + ',' + j)?.ch) return false; for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) { const t = T.get((i + u) + ',' + (j + v)); if (!t || !t.none && !t.ch) return false; } return true; }
  at(x, z) { return this.ready(floor(x / TILE), floor(z / TILE)); }
  // his own place in the world, and the bed he wakes in, when he comes back to one
  own(P, s) { if (!s.even && P?.length > 3 && P[3] !== undefined && this.a.city.tiles.get(floor(P[0] / TILE) + ',' + floor(P[1] / TILE))?.ch) P[3] += this.by(P[0], P[1]); if (!s.even) s.even = 1; return P; }
  update(dt) {
    if ((this.t -= dt) > 0) return; this.t = .8; const { a } = this, s = a.sim.s, B = s.bed?.at; if (s.even === 1) { if (!B) s.even = 2; else if (this.at(B[0], B[2])) { B[1] += this.by(B[0], B[2]); s.even = 2; } }
    if (s.loot[EVEN]) return; for (const t of a.city.tiles.values()) if (t.ch) { const k = EVEN + t.i + ',' + t.j; if (s.loot[k] || !this.ready(t.i, t.j)) continue; a.claim(k, () => { if (!s.loot[k]) { this.shift(t.i, t.j); s.loot[k] = [1]; } a.net.drop?.(k); }); return; }
  }
  shift(i, j) {
    const { a } = this, s = a.sim.s, { city } = a, inn = (x, z) => floor(x / TILE) === i && floor(z / TILE) === j && !city.inLot(x, z), C = [];
    // what he has built moves as one: pieces that touch belong together
    const P = a.base.list.filter(p => p.a !== undefined && p.y !== undefined), seen = new Set(); for (const p of P) { if (seen.has(p)) continue; const L = [p]; seen.add(p); for (const q of L) for (const r of P) if (!seen.has(r) && hypot(r.x - q.x, r.z - q.z) < 3.4) { seen.add(r); L.push(r); } if (!inn(p.x, p.z)) continue; const D = L.map(q => this.by(q.x, q.z)).sort((m, n) => m - n); C.push([L, D[D.length >> 1]]); }
    let n = 0; const rows = []; for (const t of [...s.things, ...s.piles, ...Object.values(s.autos)]) if (t.y !== undefined && inn(t.x, t.z)) { const c = C.find(([L]) => L.some(p => hypot(p.x - t.x, p.z - t.z) < 2.6)); rows.push([t, c ? c[1] : this.by(t.x, t.z)]); }
    for (const [L, d] of C) if (abs(d) > .02) { for (const p of L) p.y = Math.round((p.y + d) * 1000) / 1000; n++; } for (const [t, d] of rows) if (abs(d) > .02) { t.y = Math.round((t.y + d) * 1000) / 1000; n++; }
    for (const c of a.drive.list) if (inn(c.x, c.z)) c.y = city.floor(c.x, c.z, c.y + this.by(c.x, c.z) + .4); for (const q of a.bs) if (inn(q.x, q.z)) q.y = city.floor(q.x, q.z, (q.y || 0) + this.by(q.x, q.z) + .4);
    if (n) { a.base.rebuild(); a.things?.sync?.(); } this.n = n;
  }
}
