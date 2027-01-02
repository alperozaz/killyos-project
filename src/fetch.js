// Fetch: he throws a ball, a stick, a can or a plastic bottle (throw.js), and an animal that trusts him goes after it. A dog brings it back in its mouth and
// lays it at his feet, or puts it in his hand when he stands still. A cat hunts it down and only now and then brings it along.
import { DOGS } from './dogs.js';
import { ware } from './wares.js';
const { min, max, abs, hypot, atan2, random, sin, cos, PI } = Math;
// what they play with, and what of it floats
export const TOYS = new Set(['tball', 'stick', 'tin', 'pbot']), FLOATS = new Set(['tball', 'stick', 'pbot']);
// how near an animal has to be to care, how many throws until it has had enough, and how long it rests then
const DOG = 16, CAT = 10, ENOUGH = 12, REST = 60;
const NEED = 'A ball, a stick, an empty can or a plastic bottle';
export class Fetch {
  constructor(a) { this.a = a; this.t = 0; this.raft = null; }
  // the best of what he has on him
  get toy() { return [...TOYS].find(k => this.a.sim.n(k) > 0) || ''; }
  // is one of them bringing him this? Then he waits for it with an empty hand
  brings(k) { for (const L of this.a.pets.live.values()) if (L.p.t === k || L.st === 'fetch' && L.toy?.keep && L.toy.k === k) return L; return null; }
  get can() { const { me } = this.a; return !me.dead && me.crouch < .5 && me.lie < .3; }
  // the line in an animal's menu
  offer(L, add) { const { a } = this, k = this.toy, dog = L.k === 'dog'; add('Throw something for it', () => a.toss.ready(k), { g: '', sub: dog ? 'It brings it back' : 'It hunts it, and may bring it back', no: !k ? NEED : L.tire > this.t ? 'It has to get its breath back' : '' }); }
  // he has let go of one. E: where it is going to come down
  thrown(k, E) {
    if (!TOYS.has(k) || !this.can) return; const { a } = this, { me, pets } = a, near = [], d = L => hypot(L.x - me.p.x, L.z - me.p.z); let worn = null;
    for (const L of pets.live.values()) { const { p } = L; if (L.in_ || p.v || p.t || p.m !== 'follow' && p.m !== 'home' || !/^(rest|greet|tobed)$/.test(L.st) || d(L) > (L.k === 'dog' ? DOG : CAT) || abs(L.y - me.p.y) > 2.5) continue; if (L.tire > this.t) { worn ??= L; continue; } near.push(L); }
    near.sort((p, q) => (p.k === 'dog' ? 0 : 1) - (q.k === 'dog' ? 0 : 1) || d(p) - d(q)); let n = 0; for (const L of near) { const dog = L.k === 'dog'; if (dog && n || !dog && random() > .8) { L.glee = 1.5; continue; } const keep = dog || !n && random() < .3 ? 1 : 0; if (keep) n++; L.st = 'fetch'; L.pose = 'stand'; L.goal = null; L.lift = 0; L.toy = { k, x: E.x, y: E.y, z: E.z, t: 0, keep, late: dog ? .12 : .3 }; }
    if (!near.length && worn && !(this.said > this.t)) { this.said = this.t + 20; a.toast(`${worn.p.n} watches it fly. It has run enough for now.`); }
  }
  // it has come to rest: in this heap on the ground, or floating on the water (p is null)
  lies(k, p, x, y, z) {
    for (const L of this.a.pets.live.values()) if (L.st === 'fetch' && L.toy?.k === k && !L.toy.lies && !L.p.t) { Object.assign(L.toy, { x, y, z, lies: 1, p }); if (!p) this.float(k, x, y, z); }
  }
  // does a dog swim for it?
  swims(k) { return FLOATS.has(k) && !!this.brings(k); }
  float(k, x, y, z) { this.sink(); const g = this.raft = ware(k); g.position.set(x, y - .03, z); g.userData.y = y - .03; this.a.scene.add(g); }
  sink() { this.raft?.removeFromParent(); this.raft = null; }
  // in its mouth, across it. Anybody's animal: k is '' when there is nothing
  bite(L, k) {
    if ((L.bit || '') === (k || '')) return; L.bitG?.removeFromParent(); L.bitG = null; L.bit = k || ''; if (!k) return; const dog = L.k === 'dog', s = 1 / (dog ? DOGS[L.coat].size * L.head.scale.x : 1), g = L.bitG = ware(k); g.scale.setScalar(s); const long = k === 'stick'; g.rotation.set(0, long ? PI / 2 : 0, long ? 0 : k === 'tball' ? 0 : PI / 2); const c = k === 'tball' ? .034 : k === 'tin' ? .05 : .11, [y, z] = dog ? [-.040, .135] : [-.030, .060];
    g.position.set(long || k === 'tball' ? 0 : c * s, y - (k === 'tball' ? .030 * s : .006), z + (k === 'tball' ? .01 : 0)); L.head.add(g);
  }
  // what it has goes down where it stands
  spill(L) { const { p } = L, { a } = this; if (!p.t) return; const k = p.t; delete p.t; this.bite(L, ''); a.toss.lie(k, L.x, a.city.floor(L.x, L.z, L.y + .3), L.z); }
  quit(L) { L.st = 'rest'; L.pose = 'stand'; L.t = 1; if (L.toy && !L.toy.p) this.sink(); L.toy = null; }
  // it was fun: for the animal and for him
  fun(L, s) {
    const { a } = this, { sim } = a; L.glee = 3; sim.add('boredom', -.045 * s); sim.add('sad', -.030 * s); sim.add('stress', -.025 * s); L.p.q = min(100, L.p.q + s); if (this.t - (L.ran || -99) > 90) L.runs = 0; L.ran = this.t; L.runs = (L.runs || 0) + 1;
    if (L.runs >= ENOUGH) { L.runs = 0; L.tire = this.t + REST; L.pose = 'loaf'; L.t = 9; a.toast(`${L.p.n} has run enough, and lies down.`); if (L.k === 'dog') a.life.pant?.(L); }
  }
  go(L, x, z, y, top, go) {
    const { a } = this, { pets } = a; if ((L.look = (L.look || 0) - a.dt) < 0) { L.look = .22; L.open = abs(y - L.y) < 1.5 && pets.way(L.x, L.z, x, z, L.y); L.in = L.open ? null : a.rooms.way(L.x, L.z, x, z, 0, L.y, y) || null; } if (L.in && !L.open) { L.ghost = 1; return go(L.in[0], L.in[1], max(1.4, min(top, 3))); } go(x, z, top);
  }
  // every step of one that is at it (pets.js). d: how far he is, o: what body() is told, go: where to
  step(L, dt, d, dx, dz, ride, o, go, run) {
    const { a } = this, { me, sim, toss, snd } = a, { p } = L, T = L.toy ??= { k: p.t, t: 0, keep: 1 }, dog = L.k === 'dog', size = dog ? DOGS[L.coat].size : .4; T.t += dt; o.tail = 1;
    if (!p.t) { // on the way out
      if (T.t < T.late) { o.face = atan2(T.x - L.x, T.z - L.z); return; } const e = hypot(T.x - L.x, T.z - L.z), near = dog ? .44 * size + .10 : .26; if (T.t > 16 || !T.lies && T.t > 7 || T.p && !(T.p.o[T.k] > 0) || d > 60) return this.quit(L);
      if (!T.at && e > (T.lies ? near : 1.1)) { L.pose = 'stand'; return this.go(L, T.x, T.z, T.y, min(run, 1.2 + e * 2.4), go); } o.face = atan2(T.x - L.x, T.z - L.z); if (!T.lies) { L.pose = dog ? 'guard' : 'crouch'; return; }
      if (!T.at) { T.at = 1; T.w = dog ? .30 : 1.3; if (!dog) L.hop = .32; a.near(L.x, L.z, 12, v => snd.play('rustle', v * .4)); } if ((T.w -= dt) > 0) { L.pose = dog ? 'eat' : 'crouch'; return; }
      if (!T.keep) { this.quit(L); L.pose = random() < .5 ? 'groom' : 'loaf'; L.t = 3; return this.fun(L, .5); }
      if (T.p) { if (--T.p.o[T.k] <= 0) delete T.p.o[T.k]; if (!Object.keys(T.p.o).length) { const P = sim.s.piles, i = P.indexOf(T.p); if (i >= 0) P.splice(i, 1); } } else this.sink(); p.t = T.k; this.bite(L, p.t); T.t = 0; L.look = 0; a.save(); return;
    }
    // and back with it
    if (T.t > 45) { this.spill(L); return this.quit(L); } const y = abs(me.p.y - L.y); if (ride || d > 5 || y > .9) { T.g = 0; a.pets.follow(L, d, dx, dz, ride, o, go, run); return; } if (d > .95) { T.g = 0; L.pose = 'stand'; return this.go(L, me.p.x, me.p.z, me.p.y, min(run, 1 + d * 1.6), go); }
    o.face = atan2(dx, dz); L.pose = 'sit'; if ((T.g = (T.g || 0) + dt) < .45) return; const k = p.t, still = me.v < .2 && !me.swim && !me.dead && !a.carry.two && sim.room(k) > 0; delete p.t; this.bite(L, '');
    if (still) { sim.keep(k, 1); snd.play('stuff', .6); } else { const x = L.x + sin(L.yaw) * .35, z = L.z + cos(L.yaw) * .35; toss.lie(k, x, a.city.floor(x, z, L.y + .3), z); snd.play('rustle', .3); }
    if (!this.told) { this.told = 1; a.toast(still ? `${p.n} brings it back.` : `${p.n} lays it at his feet. Standing still, he gets it into his hand.`); } this.quit(L); L.pose = 'sit'; L.t = 3; this.fun(L, 1); a.draw(); a.save();
  }
  update(dt) { this.t += dt; const g = this.raft; if (!g) return; g.position.y = g.userData.y + .012 * sin(this.t * 2.2); g.rotation.set(.1 * sin(this.t * 1.7), this.t * .3, PI / 2); if (![...this.a.pets.live.values()].some(L => L.st === 'fetch' && L.toy && !L.toy.p)) this.sink(); }
}
