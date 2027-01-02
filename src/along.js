// People of his base who ride with somebody. Each of them has a seat of their own, like a player: beside the driver, in the back seat, in the bed of a pickup,
// in the back of a van or behind him on a motorcycle. Whoever finds no seat left runs after it and goes home.
// q.ride = { of: { k, i }, n, x, z, a, t }: which vehicle, which seat (over 100: on the floor in the back, at x, z), since when
import { HOLD } from './seats.js';
import { seatsOf } from './others.js';
import { ANIMS, seated, pillion } from './anims.js';
const { abs, hypot, min, PI } = Math, r2 = v => Math.round(v * 100) / 100, SIT = [.36, .34], BACKN = 100;
export class Along {
  constructor(a) { this.a = a; }
  // the vehicle somebody is in, and where in it he sits. f: one of bandits.folk()
  of(f) {
    const { a } = this, { me } = a; if (!f) return null; if (!f.me) { const s = f.p.card.seat; return s?.k === 'auto' || s?.k === 'bike' ? { k: s.k, i: s.i } : s?.k === 'pass' ? { k: s.of.k, i: s.of.i } : null; }
    return me.bed ? me.bed.of : me.mode === 'drive' && a.drive.at ? { k: 'auto', i: a.drive.at.id } : me.mode === 'ride' ? { k: 'bike', i: a.bs.indexOf(a.bike()) } : me.mode === 'pass' ? me.host?.of || null : null;
  }
  at(of) { return of ? this.a.net.vehicle(of) : null; }
  aboard(of, not) { return this.a.bandits.list.filter(q => q !== not && q.ride && q.st === 'leave' && q.ride.of.k === of.k && q.ride.of.i === of.i); }
  // the seats they have. seats.js and pets.js keep others off those
  seats(c, not) { return this.aboard({ k: 'auto', i: c.id }, not).map(q => q.ride.n); }
  pillion(i) { return this.aboard({ k: 'bike', i }).length > 0; }
  // what they take up on the floor in the back
  blocks(c) { return this.aboard({ k: 'auto', i: c.id }).filter(q => q.ride.n > BACKN).map(q => [q.ride.x, q.ride.z, ...SIT]); }
  // is anybody of the players on that seat
  held(of, n) { const { a } = this, same = o => o && o.k === of.k && o.i === of.i, h = a.me.bed || (a.me.mode === 'pass' ? a.me.host : null); return h && same(h.of) && h.n === n || a.net.mates.some(p => { const s = p.card.seat; return p.on && s?.k === 'pass' && same(s.of) && s.n === n; }); }
  // the best seat left, or null
  pick(of) {
    const { a } = this, c = this.at(of); if (!c) return null; if (of.k === 'bike') return a.sim.s.bikes[of.i]?.load || this.held(of, 1) || this.pillion(of.i) ? null : { of: { ...of }, n: 1 };
    const full = a.seats.taken(c), free = n => !full.has(n) && !this.held(of, n), n = seatsOf(c.k).findIndex((_, i) => free(i + 1)) + 1; if (n) return { of: { ...of }, n };
    const H = HOLD[c.k]; if (!H || c.k === 'bus') return null; for (let i = 1; i <= H.n; i++) if (free(BACKN + i)) { const s = a.seats.room(c, ...SIT, (i % 2 ? -1 : 1) * 9, 9); return s ? { of: { ...of }, n: BACKN + i, x: s[0], z: s[1], a: s[0] > .1 ? -PI / 2 : s[0] < -.1 ? PI / 2 : 0 } : null; } return null;
  }
  // in with them. 0: there is no seat
  board(q, f) {
    const { a } = this, of = this.of(f), c = this.at(of), r = c && this.pick(of); if (!r) return 0; a.settlers.rise(q); r.t = 0; r.from = [q.x, q.g, q.z]; q.ride = r; q.st = 'leave'; q.act = 0; q.v = 0; q.aim = 0; q.sw = null; if (q.d < 30) a.snd.by(q).play(of.k === 'bike' ? 'chain' : r.n > BACKN ? 'land' : 'door', .6);
    if (of.k === 'auto' && r.n < BACKN) { const p = this.door(c, r.n); if (p) a.seats.flap(c, p); } return 1;
  }
  door(c, n) { const row = a => a.id === 'door' && a.i === Math.max(0, this.a.seats.row(c, n)), x = seatsOf(c.k)[n - 1]?.[0] || 0, L = this.a.cars.places(c).filter(row); return L.find(p => p.s * x > 0) || L[0]; }
  // out again, beside the door
  leave(q) {
    const { a } = this, r = q.ride, c = this.at(r.of), p = c && r.of.k === 'auto' && r.n < BACKN && this.door(c, r.n), x = c?.x ?? q.x, z = c?.z ?? q.z, y = c?.y ?? q.g, G = a.settlers, s = p && G.free(p.stand[0], p.stand[1], y) ? p.stand : G.spot(x, z, r.of.k === 'bike' ? .9 : 1.5, 6, y) || [x, z]; if (p) a.seats.flap(c, p);
    q.ride = null; delete q.card.seat; q.rearm = 1; q.x = s[0]; q.z = s[1]; q.g = a.city.floor(s[0], s[1], y + .5); q.yaw = c?.yaw ?? q.yaw; q.v = 0; q.st = 'post'; q.t = 0; if (q.anim) q.anim.key = ''; q.H?.setRiding(false); if (q.d < 30) a.snd.by(q).play(r.of.k === 'bike' ? 'step' : 'door', .5);
  }
  // those who ride with somebody, in the game that looks after them
  tick(B) {
    const { a } = this, T = a.bandits, f = T.folk().find(f => f.name === B.b.f); for (const q of B.q) {
      const r = q.ride; if (!r) continue; const c = this.at(r.of), of = this.of(f); if (c) { q.x = c.x; q.z = c.z; q.g = c.y || 0; q.yaw = c.yaw; } q.d = hypot(q.x - a.me.p.x, q.z - a.me.p.z);
      if (!f && !a.me.dead && !(c && abs(c.v || 0) < 1.6)) { if (!c) this.leave(q); continue; } if (!c) { this.leave(q); continue; } if (this.held(r.of, r.n)) { const n = this.pick(r.of); if (n) Object.assign(r, n); else this.leave(q); continue; }
      if (of && of.k === r.of.k && of.i === r.of.i || abs(c.v || 0) > 1.6) continue; this.leave(q); if (!f) a.settlers.goHome('p' + q.i);
    }
  }
  // told to the other games, and heard from them
  word(q) { const r = q.ride; return r ? [r.of.k, r.of.i, r.n, r2(r.x || 0), r2(r.z || 0), r2(r.a || 0)].join('|') : ''; }
  hear(q, s) {
    const L = String(s || '').split('|'), n = +L[2]; if (L.length !== 6 || L[0] !== 'auto' && L[0] !== 'bike' || !(n > 0 && n < 120) || L.slice(3).some(v => !Number.isFinite(+v))) { if (q.ride) { q.ride = null; delete q.card.seat; q.rearm = 1; if (q.anim) q.anim.key = ''; q.H?.setRiding(false); } return; }
    const i = L[0] === 'bike' ? +L[1] : L[1]; if (q.ride && q.ride.n === n && String(q.ride.of.i) === L[1]) Object.assign(q.ride, { x: +L[3], z: +L[4], a: +L[5] }); else q.ride = { of: { k: L[0], i }, n, x: +L[3], z: +L[4], a: +L[5], t: 1 };
  }
  // one of them in the seat. 0: the vehicle is not there
  draw(q, dt) {
    const { a } = this, r = q.ride, c = this.at(r.of), G = q.H.group; if (!c) return 0; const bike = r.of.k === 'bike', P = bike ? null : a.drive.hold(c, r.n), g = bike ? a.rig(r.of.i).points(c.steer || 0) : null, back = r.n > BACKN, t = a.bandits.t + q.h.s * 7; if (q.card.seat?.n !== r.n || q.card.seat.of !== r.of) { q.card.seat = { k: 'pass', of: r.of, n: r.n }; q.rearm = 1; q.H.setRiding(bike); }
    if (!a.bandits.O.ride(G, r, dt)) return 0; if (r.t < 1) { r.t = min(1, r.t + dt / .6); if (r.from) { const k = 1 - r.t * r.t * (3 - 2 * r.t), p = G.position; p.x += (r.from[0] - p.x) * k; p.y += (r.from[1] - p.y) * k; p.z += (r.from[2] - p.z) * k; } }
    const p = q.anim.update(dt, 'ride' + (bike ? 'b' : back ? 'g' : 'c'), p => back ? ANIMS.ground.f(p, t) : bike ? pillion(p, { g, t, lean: g.four ? 0 : c.lean || 0, v: abs(c.v || 0), on: c.on }) : seated(p, { ...P, t }), .3); q.H.update(dt, p); q.card.at = -1; a.bandits.O.hands(q, []); a.bandits.O.arms(q); return 1;
  }
}
