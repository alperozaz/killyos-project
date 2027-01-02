// The people and the animals of a base make use of what stands there: sofas and chairs, the table at meals, the fridge, the stove, the taps, the shower and the tub, the toilet,
// books, the radio, a television that has power. They take nothing for it beyond what settlers.js has them eat and drink, and they get up when a player wants the place.
// Whoever runs them (settlers.js) asks here what there is and which of it is free. What it looks like follows from a number, q.act, which is all that other games are told.
import * as THREE from 'three';
import { ANIMS } from './anims.js';
import { aisle } from './goods.js';
import { facility } from './rooms.js';
import { JOIN } from './joinery.js';
import { root, up, mark } from './inside.js';
const { sin, cos, atan2, hypot, abs, min, max, random, PI } = Math, any = l => l[random() * l.length | 0], wrap = a => atan2(sin(a), cos(a));
// what they can be at. f: the movement, d: how long one go of it takes, w: and the wait before the next, hand: right and left, flat: on his knees or before him, bare: undressed for it
export const SIT = 1, RUMMAGE = 3, READ = 7, EAT = 8, SIP = 9, READUP = 10, DRINK = 11, SHOWER = 12, TUB = 13, BASIN = 14, OFF = 15, ON = 16, WATCH = 17;
export const ACT = {
  [READ]: { f: 'read', flat: 'book' }, [EAT]: { f: 'eatsit', d: 4.4, w: 1.2, hand: ['spoon', 'can'] }, [SIP]: { f: 'drinksit', d: 3, w: 5, hand: ['bottle'] }, [READUP]: { f: 'readup', flat: 'book' }, [DRINK]: { f: 'drink', d: 3, w: 2.5, hand: ['bottle'] },
  [SHOWER]: { f: 'shower', bare: () => 1 }, [TUB]: { f: 'bathe', bare: () => 1 }, [BASIN]: { f: 'washup' }, [OFF]: { f: 'undress', d: 2.8, w: 99, bare: t => t > 2.3 }, [ON]: { f: 'undress', d: 2.8, w: 99, bare: t => t < .9 }, [WATCH]: { f: 'sit' },
};
export const DRESS = 2.7, WASH = 24 * 60;
const R0 = 18;
export class Household {
  constructor(a) { Object.assign(this, { a, seen: new Map(), quiet: 0, tuned: null, mine: 0, glow: [], t: 0 }); }
  get s() { return this.a.sim.s; }
  // ---------- what there is ----------
  // the floors of the house the board hangs in
  floors(t) { const s = this.a.city.room(t.x, t.z, 0, t.y); if (!s?.fit) return []; const r = root(s); if (r.base || !(r.nf > 1)) return [s]; const lo = r.lo || 0; return Array.from({ length: r.nf + lo }, (_, i) => up(r, i - lo)).filter(f => f?.fit); }
  // everything that can be used, for a few seconds at a time. k: what it is, x, y, z, a: where exactly he is then, X, Z: where he stands before it
  all(t) {
    const now = this.a.bandits.t; let c = this.seen.get(t.id); if (c && now - c.t < 6 && now >= c.t) return c.L; const L = [], { a } = this, { rooms, city } = a; if (!c) this.seen.set(t.id, c = {}); c.t = now; c.L = L;
    const own = this.s.things.filter(o => JOIN[o.k]?.use && hypot(o.x - t.x, o.z - t.z) < R0), desk = this.s.things.filter(o => o.k === 'ftable'), put = o => { o.id = `${o.k}${o.x.toFixed(1)},${o.y.toFixed(1)},${o.z.toFixed(1)}`; L.push(o); };
    for (const o of own) {
      const u = JOIN[o.k].use, front = r => [o.x + sin(o.a) * r, o.z + cos(o.a) * r]; if (u === 'sit') { const soft = o.k === 'farm', [x, z] = front(.04); put({ k: 'seat', soft, x, z, y: o.y + (soft ? 0 : -.03), g: o.y, a: o.a, table: desk.some(d => hypot(d.x - x, d.z - z) < 1.05 && abs(d.y - o.y) < .5), nest: soft ? .44 : 0 }); }
      else if (u === 'tank' && o.l >= 1) put({ k: 'tap', x: o.x, z: o.z, y: o.y, g: o.y, a: o.a, r: .78 }); else if (u === 'cool') put({ k: 'fridge', x: o.x, z: o.z, y: o.y, g: o.y, a: o.a, r: .7, front: 1 }); else if (u === 'sleep' && o.k !== 'bedroll') put({ k: 'bed', x: o.x, z: o.z, y: o.y + .475, g: o.y, a: o.a, r: .95, nest: .5 }); else if (u === 'bowl') put({ k: 'bowl', x: o.x, z: o.z, y: o.y, g: o.y, a: o.a });
    }
    for (const s of this.floors(t)) {
      const sets = s.fit.filter(f => aisle(f).t === 'tv').map(f => { const F = rooms.frame(s, f), [x, z] = F.at(0, 0); return { x, z, a: F.yaw }; }).filter(v => a.estate.power(v.x, v.z)), wet = rooms.water(s) >= 1;
      for (const f of s.fit) {
        const T = aisle(f).t, k = facility(f), F = rooms.frame(s, f), y = s.y, at = (u, v) => { const [x, z] = F.at(u, v); return { x, z }; }, stand = { ...at(0, 0), X: F.at(0, F.d / 2 + .34)[0], Z: F.at(0, F.d / 2 + .34)[1], y, g: y, a: F.yaw, s, f };
        if (k === 'seat') { const P = T === 'sofa' ? [-1, 1].map(m => [...F.at(m * max(0, F.w / 2 - .48), F.d / 2 - .13), F.yaw]).slice(F.w > 1.5 ? 0 : 1) : rooms.seats(s, f), soft = T === 'sofa' || T === 'arm'; for (const [x, z, w] of P) { const tv = sets.find(v => hypot(v.x - x, v.z - z) < 5 && abs(wrap(atan2(v.x - x, v.z - z) - w)) < .7); put({ k: 'seat', soft, x, z, y: y + (soft ? 0 : -.03), g: y, a: w, table: T === 'table', tv: !!tv, nest: soft ? .44 : 0, s, f }); } }
        else if (k === 'bed') { const [x, Y, z, w] = rooms.lying(s, f); put({ k: 'bed', x, z, y: Y, g: y, a: w, nest: Y - y, s, f }); }
        else if (T === 'wc') put({ k: 'wc', ...at(0, F.d / 2 - .22), y: y - .03, g: y, a: F.yaw, s, f });
        else if (T === 'shower' && wet) put({ k: 'wash', act: SHOWER, ...at(0, .01), X: stand.X, Z: stand.Z, y: y + .125, g: y, a: F.yaw, s, f }); else if (T === 'tub' && wet) put({ k: 'wash', act: TUB, ...at(-F.w / 2 + .5, 0), X: stand.X, Z: stand.Z, y: y + .14, g: y, a: F.yaw + PI / 2, s, f });
        else if (T === 'basin' && wet) put({ k: 'basin', ...stand }); else if ((T === 'cooler' || T === 'sink1' || T === 'sinks') && wet) put({ k: 'tap', ...stand }); else if (T === 'fridge') put({ k: 'fridge', ...stand }); else if (k === 'kitchen') put({ k: 'kitchen', ...stand }); else if (k === 'books') put({ k: 'books', ...stand }); else if (k === 'radio') put({ k: 'radio', ...stand });
      }
    }
    if (city.inLot(t.x, t.z, 16)) for (const q of a.world.spots) { const k = { couch: 'seat', fridge: 'fridge', water: 'tap', radio: 'radio' }[q.id]; if (!k || q.id === 'water' && !(this.s.water >= 1)) continue; const [x, z, w] = q.stand; if (k === 'seat') put({ k, soft: 1, x, z, y: 0, g: 0, a: w, nest: .44 }); else put({ k, x: q.x, z: q.z, X: x, Z: z, y: 0, g: 0, a: w + PI, home: 1 }); }
    return L;
  }
  // somebody is there or on his way there. q: who asks
  busy(o, q) {
    const { a } = this, by = (x, z, y, r = .5) => hypot(x - o.x, z - o.z) < r && abs(y - o.g) < 1.2; if (by(a.me.p.x, a.me.p.z, a.me.p.y, .6) || a.net.mates.some(p => p.on && by(p.x, p.z, p.y ?? o.g, .6))) return true;
    for (const p of a.bandits.list) { if (p === q || p.st === 'dead') continue; const P = p.fix || p.plan?.hold; if (P ? by(P[0], P[2], P[1]) : by(p.x, p.z, p.g, .45)) return true; if (!P && p.plan?.of === o.id) return true; }
    for (const c of a.pets.live.values()) if (c !== q && (c.nest ? by(c.nest.x, c.nest.z, c.nest.g) : by(c.x, c.z, c.y, .3))) return true; return false;
  }
  // where he stands before he sits down or steps in
  before(o) {
    const S = this.a.settlers; if (o.k === 'bed' && o.f) { const b = S.byBed(o); return b && [b.x, b.z]; } const L = o.X !== undefined ? [[o.X, o.Z]] : []; if (o.X !== undefined && o.f) for (const r of [.15, .3]) L.push([o.X + sin(o.a) * r, o.Z + cos(o.a) * r]); if (o.r) for (const w of o.front ? [0, .5, -.5] : [0, PI, PI / 2, -PI / 2]) L.push([o.x + sin(o.a + w) * o.r, o.z + cos(o.a + w) * o.r]); if (!L.length) for (const [w, r] of [[0, .5], [.9, .6], [-.9, .6], [PI / 2, .62], [-PI / 2, .62], [0, .72], [PI, .62], [1.2, .85], [-1.2, .85], [.7, .95], [-.7, .95], [0, 1.1]]) L.push([o.x + sin(o.a + w) * r, o.z + cos(o.a + w) * r]);
    return L.find(([x, z]) => S.free(x, z, o.g)) || null;
  }
  // one of them, of this kind: the nearer the likelier
  find(t, q, ok) { const L = this.all(t).filter(o => ok(o) && !(q.sour?.[o.id] > this.a.bandits.t) && !this.busy(o, q)).map(o => [o, (hypot(o.x - q.x, o.z - q.z) + abs(o.g - q.g) * 2 + 2) * (.5 + random())]).sort((p, r) => p[1] - r[1]); for (const [o] of L.slice(0, 4)) { const b = this.before(o); if (b) return [o, b]; } return null; }
  plan([o, [x, z]], act, t, more) { const sits = o.k === 'seat' || o.k === 'wc' || o.k === 'wash'; return { k: act + o.id, of: o.id, x, z, y: o.g, yaw: atan2(o.x - x, o.z - z), act, hold: sits ? [o.x, o.y, o.z, o.a] : undefined, t, v: 1, ...more }; }
  // ---------- what one of them does next ----------
  // at table, once the food has been fetched. fed: is there anything to eat
  meal(t, q, fed) {
    const day = this.s.day * 10 + (this.a.settlers.hour / 6 | 0); if (fed && q.meal !== day) { q.meal = day; const f = this.find(t, q, o => o.k === 'fridge' || o.k === 'kitchen'); if (f) return this.plan(f, RUMMAGE, 5); }
    const f = this.find(t, q, o => o.k === 'seat' && o.table) || this.find(t, q, o => o.k === 'seat'); return f && this.plan(f, fed ? random() < .8 ? EAT : SIP : SIT, 24 + random() * 20);
  }
  // in between. rest: nothing else to do today
  pass(t, q, wet) {
    const H = this.a.settlers.hour, { a } = this, now = this.s.day * 1440 + this.s.min, r = random(), seat = f => this.find(t, q, o => o.k === 'seat' && (!f || f(o))), calm = !(a.horde.threat > 0);
    if (calm && !(now - (q.washed ?? -1e9) < WASH) && (H > 6 && H < 10 || H > 19) && r < .5) { const f = this.find(t, q, o => o.k === 'wash'); if (f) { q.washed = now; return this.plan(f, f[0].act, 13.5, { strip: 1 }); } }
    if (r < .10) { const f = this.find(t, q, o => o.k === 'wc'); if (f) return this.plan(f, random() < .4 ? READ : SIT, 14 + random() * 14); }
    if (r < .20) { const f = this.find(t, q, o => o.k === 'basin'); if (f) return this.plan(f, BASIN, 8.4); } if (r < .30 && wet) { const f = this.find(t, q, o => o.k === 'tap'); if (f) return this.plan(f, DRINK, 5.4); }
    if (r < .36) { const f = this.find(t, q, o => o.k === 'fridge' || o.k === 'kitchen'); if (f) return this.plan(f, RUMMAGE, 5 + random() * 3); }
    if (r < .50) { const f = this.find(t, q, o => o.k === 'books'); if (f) { q.book = now; return this.plan(f, READUP, 9 + random() * 8); } }
    if (calm && r < .58 && H > 16 && H < 22 && now > this.quiet && (!a.radio || this.tuned)) { const f = this.find(t, q, o => o.k === 'radio'); if (f) return this.plan(f, 0, 22 + random() * 20, { tune: f[0] }); }
    if (r < .96) { const f = seat(o => o.tv); if (f && random() < .7) return this.plan(f, WATCH, 40 + random() * 40); const g = (q.book > now - 90 || random() < .25 && this.all(t).some(o => o.k === 'books')) ? READ : wet && random() < .2 ? SIP : SIT, s = seat(o => o.soft) || seat(); if (s) return this.plan(s, g, 30 + random() * 40); } return null;
  }
  // the radio: on while somebody listens, and off when he goes. Whoever turns it off himself has peace until the next day
  listen(q) { const { a } = this, o = q.plan?.tune; if (!o || this.tuned || a.radio || this.s.day * 1440 + this.s.min < this.quiet) return; this.tuned = { q, r: o.home ? { x: o.x, z: o.z } : { id: o.s.id, i: o.f.i, x: o.x, z: o.z } }; this.mine = 1; a.tune(this.tuned.r, 1); if (o.s) a.rooms.glow(o.s, 1); this.mine = 0; }
  retune(r) { if (!this.mine && this.tuned) { this.tuned = null; if (!r) this.quiet = this.s.day * 1440 + this.s.min + 720; } }
  // ---------- making room ----------
  // a player goes to [x, z, which way]: whoever is in that place, or has it in front of him, gets up. near: only that very place
  yield([x, z, w], y, near) {
    const { a } = this, P = [[x, z]]; if (!near && w !== undefined) P.push([x + sin(w) * .7, z + cos(w) * .7]); const there = (X, Z, Y) => abs(Y - y) < 1.5 && P.some(([p, q]) => hypot(X - p, Z - q) < .55);
    for (const q of a.bandits.list) if (q.band.b.own && q.st === 'post' && !q.ride) { if (q.band.by ? q.act && q.act !== 2 && there(q.x, q.z, q.g) : q.fix ? there(q.fix[0], q.fix[2], q.fix[1]) : q.plan?.of && there(q.x, q.z, q.g)) a.bandits.order(q, 'up'); } for (const c of a.pets.live.values()) if (c.nest && there(c.nest.x, c.nest.z, c.nest.g)) { this.down(c); c.shoo = a.bandits.t + 150; }
  }
  up(q) { const { a } = this, P = q.plan; if (!P || !P.of && !P.bed) return; (q.sour ??= {})[P.of || P.bed] = a.bandits.t + 90; if (P.bed) (q.bad ??= {})[P.bed] = 1; a.settlers.rise(q); q.act = 0; q.plan = null; q.pt = 0; if (random() < .6) a.bandits.say(q, any(['All yours.', 'Here, take it.', 'I was done anyway.'])); }
  // ---------- animals ----------
  nest(L, B) { const t = { id: 'pet' + (B[0] | 0) + ',' + (B[2] | 0), x: B[0], y: B[1], z: B[2] }, { a } = this, M = this.all(t).filter(o => (o.nest || o.k === 'bowl') && abs(o.g - L.y) < .8 && hypot(o.x - L.x, o.z - L.z) < 9 && !this.busy(o, L)); for (let i = 0; i < 4 && M.length; i++) { const o = M.splice(random() * M.length | 0, 1)[0], b = o.k === 'bowl' ? [o.x, o.z] : this.before(o); if (b && a.pets.way(L.x, L.z, b[0], b[1], L.y)) return { ...o, X: b[0], Z: b[1] }; } return null; }
  down(L) { L.st = 'down'; L.t = 3; L.pose = 'stand'; }
  // ---------- what it looks like ----------
  // the movement for what q is at, or null. t: how long he has been at it
  pose(q, c) { const A = ACT[q.act]; if (!A) return null; const M = ANIMS[A.f], t = A.d ? min(A.d - .01, q.actT % (A.d + A.w)) : c; return p => M.f(p, t); }
  hands(q) { const A = ACT[q.act]; if (!A || q.v >= .15) return null; return A.flat ? [null, null, 0, [A.flat, ...ANIMS[A.f].book]] : A.hand || []; }
  // what he has on
  dress(q, dt) { if (q.act !== q.act_) { q.act_ = q.act; q.actT = 0; } q.actT += dt; const b = !!ACT[q.act]?.bare?.(q.actT); if (b === !!q.bare) return; q.bare = b; q.H.wear(b ? this.a.undressed(q.m.look) : q.m.look); q.rearm = 1; q.lain = 0; }
  // the water he stands under or sits in, for bath.js
  water(q) {
    if (q.act !== SHOWER && q.act !== TUB) { q.pipe = null; return null; } if (q.pipe?.act === q.act) return q.pipe.L; const { a } = this, s = a.city.room(q.x, q.z, 0, q.g), T = q.act === SHOWER ? 'shower' : 'tub', f = s?.fit?.filter(f => aisle(f).t === T).map(f => [f, hypot(...a.rooms.frame(s, f).to(q.x, q.z))]).sort((p, r) => p[1] - r[1])[0]; if (!f || f[1] > 1.3) return null; const F = a.rooms.frame(s, f[0]), [x, z] = F.at(0, 0); q.pipe = { act: q.act, L: [q.act === SHOWER ? 1 : 2, x, s.y, z, F.yaw, F.w, F.d] }; return q.pipe.L;
  }
  // a television somebody is watching
  screen(q) { if (q.act !== WATCH) { q.tv = null; return null; } if (q.tv) return q.tv; const { a } = this, s = a.city.room(q.x, q.z, 0, q.g), f = s?.fit?.filter(f => aisle(f).t === 'tv').map(f => { const F = a.rooms.frame(s, f), [x, z] = F.at(0, .02); return { x, z, y: s.y + f.h + .36, a: F.yaw, id: s.id + '|' + mark(s, f), d: hypot(x - q.x, z - q.z) }; }).sort((p, r) => p.d - r.d)[0]; return q.tv = f && f.d < 5.5 ? f : null; }
  update(dt) {
    const { a } = this, on = new Map(); this.t += dt; if (this.tuned) { const { q } = this.tuned; if (!q.plan?.tune || q.st !== 'post' || !a.bandits.list.includes(q)) { const r = this.tuned.r; this.tuned = null; this.mine = 1; if (a.radio === r) a.tune(null, 1); this.mine = 0; } }
    for (const q of a.bandits.list) if (q.act === WATCH && q.shown) { const v = this.screen(q); if (v) on.set(v.id, v); } let n = 0; for (const v of on.values()) { let m = this.glow[n]; if (!m) { m = this.glow[n] = new THREE.Mesh(new THREE.PlaneGeometry(.98, .54), new THREE.MeshBasicMaterial()); a.scene.add(m); } n++; m.visible = true; m.position.set(v.x + sin(v.a) * .05, v.y, v.z + cos(v.a) * .05); m.rotation.y = v.a; const k = (this.t * 1.7 | 0) * 12.9898, h = sin(k) * 43758.5453 % 1, l = .55 + .3 * abs(h) + .05 * sin(this.t * 23); m.material.color.setRGB(l * .62, l * (.74 + .1 * h), l); } for (; n < this.glow.length; n++) this.glow[n].visible = false;
  }
}
