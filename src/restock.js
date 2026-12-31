// Loot comes back. A game week after a place was first searched it fills again, with other things than the last time, once nobody is near:
// houses, shops, stalls, the cars in the street and the tanks of the petrol stations. What somebody put away himself is never touched, and neither is a home.
// The book of it lies with the rest of s.loot, so everyone who plays there shares it. '@' and a place: [since when, how often it has filled, somebody lives there]. '=' and a box: [he keeps things in it]
import { LUGS } from './sim.js';
import { TURN } from './goods.js';
const { hypot } = Math, WEEK = 7, NEAR = 45, EVERY = 4;
// whose is it? a building with all its floors, or c, z, f: a car, a stall, a petrol station
const BOOK = /^(?:q?(-?\d+,-?\d+)(?:\^-?\d+)?|([czf]-?\d+,-?\d+))$/, BOX = /^(?:q?(-?\d+,-?\d+)(?:\^-?\d+)?\||(c-?\d+,-?\d+)[bdr]$|(z-?\d+,-?\d+)$)/;
export const placeOf = (k, box) => { const m = (box ? BOX : BOOK).exec(k); return m && (m[1] || m[2] || m[3]) || ''; };
export class Restock {
  constructor(a) { Object.assign(this, { a, t: 1, last: new Map() }); TURN.of = id => this.s.loot?.['@' + id]?.[1] || 0; }
  get s() { return this.a.sim.s; }
  get now() { return Math.round((this.s.day + this.s.min / 1440) * 1000) / 1000; }
  // he has put something of his own in there
  his(key) { if (placeOf(key, 1)) this.s.loot['=' + key] = [1]; }
  // the one place he calls his shelter
  den() { const L = this.s.loot, id = this.s.den?.id, was = this.was; if (was && was !== id && L['@' + was]) L['@' + was][2] = 0; this.was = id; if (id && placeOf(id)) { const b = L['@' + id] ??= [0, 0, 0]; if (!b[2]) b[2] = 1; } }
  lived(p, x, z) { const { a } = this; return !!(this.s.loot['@' + p]?.[2] || a.estate.close(x, z) || this.s.things.some(t => LUGS[t.k]?.w && hypot(t.x - x, t.z - z) < 9)); }
  // runs: this game keeps the clock, so it does the filling for everybody
  update(dt, runs) { if ((this.t -= dt) > 0) return; this.t = EVERY; this.den(); if (runs) this.sweep(); }
  sweep() {
    const { a, s } = this, L = s.loot, now = this.now, P = new Map(), at = (p, c, k) => { let q = P.get(p); if (!q) P.set(p, q = { l: [], b: [] }); q[c].push(k); };
    // a world from before this was kept: nobody can say any more what in those boxes was put there by hand, so all of it stays
    if (!L['=']) { for (const k in s.box) if (!a.loot.bare(s.box[k])) this.his(k); L['='] = [1]; }
    for (const k in L) { const p = placeOf(k); if (p) at(p, 'l', k); } for (const k in s.box) { const p = placeOf(k, 1); if (p) at(p, 'b', k); }
    for (const [p, q] of P) {
      const car = p[0] === 'c'; if (car && s.autos[p.slice(1)]) continue; q.b = q.b.filter(k => { const m = L['=' + k]; if (!m?.[0]) return true; if (!a.loot.bare(s.box[k])) return false; m[0] = 0; return true; });
      const used = q.b.length || q.l.some(k => car || p[0] === 'f' || L[k].some((v, i) => i && v)), b = L['@' + p]; if (!used && !b?.[0]) continue; if (!b?.[0]) { const B = L['@' + p] ??= [0, 0, 0]; B[0] = now; continue; }
      if (now - b[0] < WEEK) { if (!used) b[0] = 0; continue; } const [x, z] = p.replace(/^[czf]/, '').split(',').map(Number); if (this.watched(x, z) || !/^[czf]/.test(p) && this.lived(p, x, z)) continue; this.fill(p, q, b);
    }
  }
  watched(x, z) { const { me, net } = this.a; return hypot(me.p.x - x, me.p.z - z) < NEAR || net.on && net.mates.some(m => hypot(m.at[0] - x, m.at[1] - z) < NEAR); }
  // with others about it takes three rounds, a few seconds apart so that each has reached everybody: out with the leftovers, away with the box, and then the book. In that order everybody hears of it
  fill(p, { l, b }, book) {
    const { a, s } = this, L = s.loot, on = a.net.on, T = performance.now(); if (on) { if (T - (this.last.get(p) ?? -1e9) < 3000) return; this.last.set(p, T); } if (b.length) { for (const k of b) { const o = s.box[k]; if (on && !a.loot.bare(o)) { for (const i in o.i) delete o.i[i]; o.w.length = 0; } else delete s.box[k]; } if (on) return; }
    for (const k of l) { const r = L[k]; if (p[0] === 'f') r[1] = a.shops.full(p.slice(1)); else if (p[0] === 'c') { r[1] = 0; r.length = 2; } else for (let i = 1; i < r.length; i++) r[i] = 0; }
    book[0] = 0; book[1] = (book[1] || 0) + 1; this.fresh(p);
  }
  // what stands on the shelves is laid out anew
  fresh(p) { const { a } = this, t = !/^[czf]/.test(p) && a.net.tile(p); if (!t) return; for (const o of new Set([t, ...(t.P?.T || [])])) { if (!o) continue; for (const f of o.fit || []) delete f.has; a.shops.redraw(o); } }
}
