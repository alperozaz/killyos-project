// The dead: what they notice, where they go, what they do when they get there. They stand about until something is heard, or until
// he walks right up to them. Every sound carries a distance and fetches so many; nothing comes for him otherwise.
import { root } from './inside.js';
import * as THREE from 'three';
import { Rig, newPose } from './rig.js';
import { Animator, cycleTime, clamp, lerp } from './anims.js';
import { KINDS, buildKind } from './corpse.js';
import { isHis } from './fallen.js';
import { IDX } from './skeleton.js';
import { arms, OFF, BURST } from './gore.js';
import * as M from './deadmoves.js';
const { sin, cos, PI, abs, min, max, hypot, random, atan2, sign, floor, round } = Math, wrap = a => atan2(sin(a), cos(a)), damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const HOME = { x: .3, z: .4 }, ORDER = [0, 6, 3, 7, 2, 1, 5, 8, 4, 9, 10, 11];

const LOWS = { down: 1, fall: 1, rise: 1 }, STATES = ['idle', 'walk', 'chase', 'lunge', 'bash', 'climb', 'reel', 'fall', 'down', 'rise', 'dead', 'held'];
// the same habits on every screen, drawn from its number
const seeded = n => () => { n = n + 0x6d2b79f5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
class Body {
  constructor() { this.g = new THREE.Group(); this.rig = new Rig(); this.g.add(this.rig.root); this.m = new THREE.SkinnedMesh(new THREE.BufferGeometry()); this.m.bind(this.rig.skeleton, new THREE.Matrix4()); this.m.castShadow = this.m.receiveShadow = true; this.m.frustumCulled = false; this.g.add(this.m); this.anim = new Animator(); }
  dress(k, size) { this.m.geometry = k.geo; this.m.material = k.mat; this.rig.shoulders(k.look.body === 'f' ? .024 : 0); this.g.scale.setScalar(size); this.anim = new Animator(); this.g.visible = true; this.rig.bones[IDX.head].scale.setScalar(1); this.cut = 0; }
}
export class Horde {
  // on: { bite, broke, under, alarm, drawn, kill }
  constructor(app, on, cap) { const { scene, world, base, nav, me, snd, fx } = app; Object.assign(this, { app, on, cap, scene, world, base, nav, me, snd, fx }); this.list = []; this.pool = []; this.kinds = {}; this.clock = 0; this.spawnT = 2; this.sideT = 0; this.warmT = .4; this.din = null; this.loud = null; this.toldT = -99; this.ids = new Map(); this.nid = random() * 0xffffff | 0; }
  get sim() { return this.app.sim; }
  get z() { return this.sim.s.z; }
  get city() { return this.world.city; }
  // just out of sight, however far out the camera is
  get rim() { const v = this.app.view; if (this.app.eyes.on) return 36; return max(20, v.h * max(1, v.a) * .56 + 5); }
  // models are painted one at a time so nothing stutters
  warm(dt) { if ((this.warmT -= dt) > 0) return; this.warmT = .22; const i = ORDER.find(i => !this.kinds[i]); if (i === undefined) this.warmT = 1e9; else this.kinds[i] = buildKind(i); }
  kind(want) { const odd = random() < .05, ready = ORDER.filter(i => this.kinds[i] && !KINDS[i].rare === !odd); if (want !== undefined && !this.kinds[want]) this.kinds[want] = buildKind(want); return want ?? ready[random() * ready.length | 0] ?? (this.kinds[0] = buildKind(0), 0); }
  // o.g: the height of the floor, when it is not the street
  add(x, z, o = {}) {
    const { net } = this.app, id = o.id || (net?.on ? (net.id << 24 | (this.nid = this.nid + 1 & 0xffffff)) >>> 0 : 0), his = isHis(id) ? 1 : 0, R = id ? seeded(id) : random, k = his ? 0 : this.kind(o.k), K = his ? this.app.fallen.kind(id) : this.kinds[k]; if (!K) return null; const b = this.pool.pop() || new Body(), h = M.habits(R); if (K.lost && h.hang) h.hang = K.lost; b.dress(K, his ? 1 : .95 + R() * .09); this.scene.add(b.g);
    const q = { x, z, k, K, b, h, yaw: random() * 6.3, v: 0, phase: random(), st: 'idle', t: 0, wait: random() * 5, hp: K.hits * (.85 + R() * .3), aware: 0, mem: 0, cool: 0, dull: 0, hx: x, hz: z, px: 0, pz: 0, y: 0, sense: random() * .2, moan: random() * 9, stuck: 0, g: this.city.floor(x, z, o.g), gait: K.gait * (.85 + R() * .3), ...o, k, id, his }; this.list.push(q); if (id) this.ids.set(id, q); if (q.m) this.app.gore.fit(q); return q;
  }
  drop(q) { if (q.his) this.app.fallen.bare(q); const i = this.list.indexOf(q); if (i >= 0) this.list.splice(i, 1); if (q.id) this.ids.delete(q.id); this.scene.remove(q.b.g); if (this.pool.length < 8) this.pool.push(q.b); }
  // for good. The others are told
  lose(q) { const { net } = this.app; this.app.bows?.shed(q); if (net.on && !q.by) net.gone.push(q.id); this.drop(q); }
  clear() { for (const q of [...this.list]) this.lose(q); }
  // everybody a blow or a bullet can meet: the dead, and the bandits
  get foes() { return this.app.bandits?.all || this.list; }
  get alive() { return this.list.filter(q => q.st !== 'dead'); }
  save() { return this.list.filter(q => q.st !== 'dead' && !q.his).map(q => [+q.x.toFixed(1), +q.z.toFixed(1), q.k, round(q.hp), q.came || q.off ? 1 : 0, q.crawl ? 1 : 0, ...q.m ? [q.m] : []]); }
  // whoever had come for a noise wanders off again after a load
  load(l = []) { this.din = this.loud = null; for (const [x, z, k, hp, s, c, m] of l) { const q = this.add(x, z, { k, hp, crawl: !!c, m: m & 15 }); if (s) this.leave(q); } }

  // ---------- what they notice ----------
  // sound carries, further at night: whoever is in earshot walks over. pull: how many more it fetches from beyond, in an ordinary street
  noise(x, z, r, pull = 0, what = 'noise', far) {
    if (!far) this.app.net.noise(x, z, r, what); this.app.life?.noise(x, z, r); this.app.bandits?.noise(x, z, r, what);
    r *= this.app.weather?.hush ?? 1;     const night = this.dark > .5, L = this.loud; r *= night ? 1.2 : 1; if (!far && r > 8 && (!L || this.clock - L.t > 2.6 || r >= L.r * .8)) this.loud = { what, r, t: this.clock };
    if (pull && this.level) { let D = this.din; if (!D || hypot(D.x - x, D.z - z) > 30 && !this.me.wheels) { D = this.din = { n: 0, need: .5 + random() * .9, dir: random() * 6.3 }; this.sideT = 1.5 + random() * 3; } D.x = x; D.z = z; D.t = this.clock; D.what = what; D.n = min(this.me.wheels ? 4 : 11, D.n + pull * (night ? 1.4 : 1) * this.level * (.3 + this.city.density(x, z))); }
    const at = this.city.room(x, z, 0, this.me.p.y)?.y ?? this.city.land(x, z); for (const q of this.list) { if (q.by || q.daze > 0 || ['dead', 'chase', 'lunge', 'climb', 'fall', 'down', 'held'].includes(q.st)) continue; const d = hypot(q.x - x, q.z - z); if (d < r * (.8 + .4 * q.h.splay)) { q.goal = [x + (random() - .5) * min(4, d * .25), z + (random() - .5) * min(4, d * .25), at]; q.heard = max(q.heard || 0, 12 + d * 1.3); q.off = 0; q.dull = 0; if (q.st === 'idle') this.go(q, 'walk'); } }
  }
  // a clatter somewhere else turns even those who are after him, once they have lost sight of him
  lure(x, z, r) { const at = this.city.room(x, z, 0, this.me.p.y)?.y ?? this.city.land(x, z); for (const q of this.list) if (!q.by && q.st === 'chase' && q.mem < 6.3 && hypot(q.x - x, q.z - z) < r) { q.goal = [x + (random() - .5) * 2, z + (random() - .5) * 2, at]; q.heard = 14; q.off = 0; q.aware = 0; this.go(q, 'walk'); } }
  // someone is on the way over, or already after him
  get coming() { const { p } = this.me; return this.list.some(q => q.st !== 'dead' && (q.st === 'chase' || q.heard > 0 && !q.off) && hypot(q.x - p.x, q.z - p.z) < 45); }
  // their eyes are poor. Glass and gloom: through a shop window they notice him from about half as far
  look(q, me) {
    const dx = me.p.x - q.x, dz = me.p.z - q.z, d = hypot(dx, dz), day = clamp(1 - this.dark), dim = this.app.weather?.sight ?? 1, lit = this.lit ? 1 : 0; q.d = d; let R = lerp(4.2, 8.5, max(day, lit * .6)) * (me.crouch > .5 ? (me.lie > .6 ? .3 : me.v > 1.6 ? .66 : .5) * (1 - .4 * this.sim.skill('sneak')) : 1) * (q.st === 'chase' ? 1.6 : 1) * dim; if (me.dead) R = 0; if (d < R) { const A = this.city.room(q.x, q.z, .05, q.g), B = this.city.room(me.p.x, me.p.z, .05, me.p.y); if (A !== B) R *= A && B && root(A) === root(B) ? abs(q.g - me.p.y) < 1.9 ? 1 : 0 : A?.base || B?.base ? 0 : .55; } const front = (dx * sin(q.yaw) + dz * cos(q.yaw)) / (d || 1), near = me.crouch > .5 ? (me.lie > .6 ? .5 : me.v > 1.6 ? 1 : .7) * (1 - .4 * this.sim.skill('sneak')) : 1.4;
    const saw = d < R && (front > .2 || d < near || q.st === 'chase') && abs(q.g - me.p.y) < 4 && this.nav.sees(q.x, q.z, me.p.x, me.p.z) && !this.app.toss?.hazy(q.x, q.z, me.p.x, me.p.z) && !this.app.seats?.hid; if (saw) { q.aware += .2 * (1.7 - 1.3 * d / R); if (q.aware > .7 || q.st === 'chase') { q.mem = 7; q.seen = [me.p.x, me.p.z, me.p.y]; q.off = 0; if (q.st !== 'chase' && ['idle', 'walk', 'bash'].includes(q.st)) { if (q.st !== 'bash' || this.nav.open(q.x, q.z, me.p.x, me.p.z)) { this.go(q, 'chase'); this.moan(q, 1.25); } } } } else { q.aware = max(0, q.aware - .04); if (q.st === 'chase' && (q.mem -= .2) <= 0) { q.goal = q.seen; q.heard = 6; this.go(q, 'walk'); } }
    return saw;
  }
  moan(q, k = 1) { const d = q.d ?? 20; if (d < 22) this.snd.by(q).play('moan', clamp(1.15 - d / 22) * k, (q.K.look.body === 'f' ? 1.35 : 1) * (.85 + q.h.splay * .35)); q.moan = 4 + random() * 9; }
  go(q, st, o) { q.st = st; q.t = 0; Object.assign(q, o); }

  // ---------- being hit ----------
  // dir: unit vector of the blow. knock: chance of going down. at, bit, sev, boom, crack, crush: where it lands and what it may take off (gore.js)
  strike(q, dmg, dx, dz, { knock = .2, push = 1, leg = 0, from = 0, side = 0, how = 0, end, at = 0, bit = 0, sev = 0, boom = 0, crack = 0, crush = 0 } = {}) {
    const { gore } = this.app; if (q.st === 'dead') { if (crush && !(q.m & OFF)) { if (q.by) { if (q.by > 0) this.app.net.send({ k: 'hit', z: q.id, o: { d: 0, x: dx, z: dz, u: crush } }); } else { const [, off] = gore.take(q, 0, { crush }); if ((q.crush || 0) >= 1) gore.lose(q, OFF | BURST, dx, dz); } } return; } if (q.man) return this.app.bandits.strike(q, dmg, dx, dz, arguments[4]); const { net } = this.app; if (q.by) { const y = q.g + (LOWS[q.st] || q.crawl ? .2 : 1.35); if (end !== 3) this.fx.burst('blood', q.x, y, q.z, dx, dz, 6 + min(dmg, 160) * .16, .8); if (q.by > 0) net.send({ k: 'hit', z: q.id, o: { d: round(dmg * 10) / 10, x: dx, z: dz, k: knock, p: push, l: leg, y: side, h: how, e: end || 0, a: at, b: bit, v: sev, m: boom, r: crack, u: crush } }); return; } net.zT = 0; const low = q.st === 'down' || q.st === 'fall' || q.crawl, soft = 1 - (q.K.arm || 0), limp = q.crawl, [less, off, boot] = gore.take(q, dmg, { at, bit, sev, boom, crack, crush }); dmg = less; q.hp -= boot ? dmg * (off ? 9 : 1.35) : dmg * soft * (low ? 1.35 : 1); if (off) { gore.lose(q, off, dx, dz, .6 + push * .25); if (off & OFF) q.hp = min(q.hp, 0); } q.px += dx * 2.2 * push; q.pz += dz * 2.2 * push; const y = q.g + (low ? .2 : 1.35); if (end !== 3) this.fx.burst('blood', q.x, y, q.z, dx, dz, 6 + min(dmg, 160) * .16, .8); if (end !== 3 && random() < .6) this.fx.stain(q.x + dx * .3 + (random() - .5) * .4, q.z + dz * .3 + (random() - .5) * .4, .25 + random() * .4, q.g);
    const f = dx * sin(q.yaw) + dz * cos(q.yaw), front = f > 0; const W = from > 0 && net.who.get(from), S = W ? W.at : [this.me.p.x, this.me.p.z]; if (from >= 0) { q.mem = W ? 3.4 : 7; q.seen = [S[0], S[1]]; }
    side ||= random() < .5 ? 1 : -1; if (q.hp <= 0) return this.kill(q, front, from, end); if (q.crip && !q.crawl) q.crawl = 1; if (q.crawl && !limp) { if (q.st === 'down') return this.go(q, 'chase'); return this.go(q, 'fall', { front: q.st === 'fall' ? q.front : 1, spin: 0, t: q.st === 'fall' ? q.t : 0 }); } if (low) { if (!q.crawl && random() < leg) { q.crawl = 1; this.go(q, 'chase'); } else q.t = max(0, q.t - (crush ? .8 : .3)); return; }
    if (random() < knock) this.go(q, 'fall', { front, spin: side * random() * (how ? .5 : 1.5) }); else if (q.st !== 'climb') this.go(q, 'reel', { side, how });
  }
  // somebody has it from behind and holds it. off: let go again
  grab(q, off) { if (q.man) return this.app.bandits.grab(q, off); if (q.by > 0) this.app.net.send({ k: 'hit', z: q.id, o: { c: off ? 2 : 1 } }); if (off) { if (q.st === 'held') { q.mem = 4; q.seen = [this.me.p.x, this.me.p.z]; this.go(q, 'chase', { cool: .3 }); } } else if (!LOWS[q.st] && q.st !== 'dead') { q.v = 0; this.go(q, 'held'); } }
  // blind and deaf for so many seconds: they stand where they are
  stun(q, t) { if (q.st === 'dead') return; if (q.man) return this.app.bandits.stun(q, t); if (q.by) { if (q.by > 0) this.app.net.send({ k: 'hit', z: q.id, o: { s: t } }); return; } q.daze = max(q.daze || 0, t); q.aware = q.mem = q.heard = 0; q.goal = null; if (!q.crawl && !['fall', 'down', 'climb', 'rise'].includes(q.st)) this.go(q, 'reel', { side: random() < .5 ? 1 : -1 }); }
  // from: a friend did it. Below nought: neither he nor a friend
  // end: 1 it folds up on the spot
  kill(q, front = random() < .5, from = 0, end) { if (q.man) return this.app.bandits.kill(q, from, from > 0 ? this.app.net.who.get(from)?.name : this.app.bandits.me_); if (q.prey?.man && from >= 0) this.app.bandits.helped(q, from); const lying = q.st === 'down' || q.crawl; this.go(q, 'dead', { front: lying ? (q.crawl ? 1 : q.front) : front, t: lying ? M.FALL : 0, how: lying ? 0 : end & 1 || end !== 2 && random() < .3 ? 1 : 0, spin: 0 }); if (q.how === 1) q.front = 1; q.aware = 0; if (q.his) this.app.fallen.felled(q); if (from > 0) this.app.net.to(from, { t: 'kill' }); else if (!from) this.z.kills++; const F = this.z.fell ??= []; F.push([round(q.x), round(q.z), this.now]); if (F.length > 90) F.shift(); this.snd.by(q).play('splat', clamp(1.2 - (q.d ?? 9) / 18)); this.fx.stain(q.x, q.z, .9 + random() * .5, q.g); if (!from) this.on.kill?.(q); }

  // ---------- each frame ----------
  update(dt, { dark, lit, view, level }) {
    this.clock += dt; this.dark = dark; this.lit = lit; this.level = level; const { me, nav } = this; this.director(dt, level); let threat = 0; const rim = this.rim;
    this.bikes = this.app.bikeCircles(); for (const q of [...this.list]) {
      if (q.by) { this.follow(q, dt, view); continue; } q.t += dt; q.cool = max(0, q.cool - dt); const dead = q.st === 'dead'; if (q.daze > 0 && !dead) { q.daze -= dt; q.sense = .3; if (['chase', 'walk', 'bash'].includes(q.st)) this.go(q, 'idle', { wait: 1e9 }); if (q.daze <= 0 && q.st === 'idle') q.wait = q.t + 1; } if (!dead) { if ((q.sense -= dt) <= 0) { q.sense = .2; this.look(q, me); } if ((q.moan -= dt) <= 0) this.moan(q, q.st === 'chase' ? .9 : .5); if (q.st === 'chase' || q.st === 'lunge') threat = max(threat, 1 - (q.d ?? 99) / 12); }
      if (dead) q.d = hypot(q.x - me.p.x, q.z - me.p.z); if (q.off && !dead && q.d > rim && !this.app.net.close(q.x, q.z, 40)) { this.lose(q); continue; } if (q.d > max(72, rim + 30)) { this.pass(q); continue; } if (q.st === 'chase' || q.heard > 0) q.dull = 0; else if (!dead && (q.dull += dt) > 40 && q.came && !q.off && (q.st === 'idle' || q.st === 'walk')) this.leave(q);
      if (dead || !this.app.bandits?.hunt(q, dt)) this[q.st]?.(q, dt); if (dead && (q.t > 1 && abs(q.px) + abs(q.pz) < .01)) { if (q.his && this.app.fallen.pile(q.id)) { } else if (q.t > 150 && q.d > 12 && !this.app.net.close(q.x, q.z, 12) || q.t > 600) { this.lose(q); continue; } }
      if (q.spin) { q.yaw += q.spin * 3 * dt; q.spin *= Math.exp(-4 * dt); if (abs(q.spin) < .01) q.spin = 0; } if (abs(q.px) + abs(q.pz) > .01) { q.x += q.px * dt; q.z += q.pz * dt; const k = Math.exp(-7 * dt); q.px *= k; q.pz *= k; if (q.st !== 'climb') this.world.collide(this.box(q), .22); }
      q.g = this.city.floor(q.x, q.z, q.g); this.pose(q, dt, view);
    }
    // bodies do not pass through each other
    const L = this.list; for (let i = 0; i < L.length; i++) { const a = L[i]; if (a.st === 'dead' || a.st === 'climb') continue; for (let j = i + 1; j < L.length; j++) { const b = L[j]; if (b.st === 'dead' || b.st === 'climb' || abs(a.g - b.g) > 1.4) continue; const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz, r = a.st === 'down' || b.st === 'down' ? .34 : .54; if (d2 < r * r && d2 > 1e-6) { const d = Math.sqrt(d2), k = (r - d) * .5 * min(1, dt * 9), ka = a.by ? 0 : k, kb = b.by ? 0 : k; a.x -= dx / d * ka; a.z -= dz / d * ka; b.x += dx / d * kb; b.z += dz / d * kb; } } }
    for (const p of this.app.net.mates) if (p.on && !p.card.seat) for (const q of L) if (!q.by && q.st !== 'dead' && q.st !== 'climb' && abs(q.g - p.y) < 1.4) { const dx = q.x - p.x, dz = q.z - p.z, d = hypot(dx, dz), r = LOWS[q.st] ? .3 : .46; if (d < r && d > 1e-4) { q.x += dx / d * (r - d); q.z += dz / d * (r - d); } }
    for (const q of L) if (!q.by && q.st !== 'dead' && q.st !== 'climb' && q.st !== 'held' && !me.dead && abs(q.g - me.p.y) < 1.4) { const dx = q.x - me.p.x, dz = q.z - me.p.z, d = hypot(dx, dz), r = me.wheels || me.bed ? 0 : LOWS[q.st] ? .3 : .46; if (d < r && d > 1e-4) { q.x += dx / d * (r - d); q.z += dz / d * (r - d); } }
    // and nobody is squeezed through a wall that was built
    const F = this.base.field; if (F.n) for (const q of L) { if (q.by || q.st === 'dead') continue; const w = q.was, near = F.cell(q.x, q.z); if (near && w && q.st !== 'climb' && hypot(q.x - w[0], q.z - w[1]) < 1 && F.cross(w[0], w[1], q.x, q.z, 'walk', q.g)) { q.x = w[0]; q.z = w[1]; q.g = w[2]; } if (near) { (q.was ??= [])[0] = q.x; q.was[1] = q.z; q.was[2] = q.g; } else q.was = null; }
    this.threat = threat;
  }
  // ---------- shared with the others ----------
  // Every one of them is looked after by one game, the nearest player's. The rest see it from what that game sends, 28 bytes each time
  write(v, o, q) {
    v.setUint32(o, q.id, true); v.setFloat32(o + 4, q.x, true); v.setFloat32(o + 8, q.z, true); v.setInt16(o + 12, clamp(round(q.g * 100), -32767, 32767), true); v.setUint8(o + 14, q.k | (q.m & 15) << 4); v.setUint8(o + 15, max(0, STATES.indexOf(q.st)) | (q.m >> 4 & 3) << 4); v.setUint8(o + 16, (q.crawl ? 1 : 0) | (q.front ? 2 : 0) | (q.side > 0 ? 4 : 0) | (q.came ? 8 : 0) | (q.off ? 16 : 0) | (q.looted ? 32 : 0) | (q.how || 0) << 6);
    v.setUint8(o + 17, round(wrap(q.yaw) / PI * 127) & 255); v.setUint8(o + 18, clamp(q.v * 60, 0, 255)); v.setUint8(o + 19, clamp(q.hp, 0, 255)); v.setUint16(o + 20, min(65535, q.t * 100), true); v.setInt16(o + 22, (q.y || 0) * 1000, true); v.setUint16(o + 24, (q.st === 'climb' ? q.w || 0 : q.phase) * 65535, true); v.setUint8(o + 26, min(255, q.heard || 0)); v.setUint8(o + 27, min(255, (q.burn || 0) * 10));
  }
  read(v, o) { const f = v.getUint8(o + 16), st = STATES[v.getUint8(o + 15) & 15] || 'idle', w = v.getUint16(o + 24, true) / 65535; return { id: v.getUint32(o, true), x: v.getFloat32(o + 4, true), z: v.getFloat32(o + 8, true), g: v.getInt16(o + 12, true) / 100, k: min(KINDS.length - 1, v.getUint8(o + 14) & 15), m: v.getUint8(o + 14) >> 4 | (v.getUint8(o + 15) >> 4 & 3) << 4, st, crawl: f & 1, front: f & 2 ? 1 : 0, side: f & 4 ? 1 : -1, came: f & 8 ? 1 : 0, off: f & 16 ? 1 : 0, looted: f & 32 ? 1 : 0, how: f >> 6 & 3, yaw: v.getInt8(o + 17) / 127 * PI, v: v.getUint8(o + 18) / 60, hp: v.getUint8(o + 19), t: v.getUint16(o + 20, true) / 100, y: v.getInt16(o + 22, true) / 1000, phase: st === 'climb' ? 0 : w, w: st === 'climb' ? w : 0, heard: v.getUint8(o + 26), burn: v.getUint8(o + 27) / 10 }; }
  // to whoever has a player within sight of them. Those that only stand or lie are told of once a second
  share(mates, all) {
    const L = [], G = new Map(), { p } = this.me; for (const q of this.list) {
      if (q.by) continue; let best = null, bd = 110; for (const m of mates) { const d = hypot(m.at[0] - q.x, m.at[1] - q.z); if (d < bd) { bd = d; best = m; } } if (!best) continue; const still = q.st === 'idle' || q.st === 'dead' || q.st === 'down'; if (all || !still || q.told !== q.st) { q.told = q.st; L.push(q); }
      // somebody else is a good deal closer: his game takes over
      if (q.t > .3 && (q.st === 'idle' || q.st === 'walk' || q.st === 'chase') && bd < hypot(p.x - q.x, p.z - q.z) * .7 - .5) { if (!G.has(best)) G.set(best, []); G.get(best).push(q); }
    }
    for (let i = 0; i < L.length; i += 200) { const l = L.slice(i, i + 200), v = new DataView(new ArrayBuffer(1 + l.length * 28)); v.setUint8(0, 2); l.forEach((q, j) => this.write(v, 1 + j * 28, q)); this.app.net.line.ws.readyState === 1 && this.app.net.line.ws.send(v.buffer); } for (const [m, l] of G) this.hand(m, l.slice(0, 50));
  }
  hand(m, l) { const n = v => round(v * 100) / 100; this.app.net.give(m, l.map(q => ({ id: q.id, x: n(q.x), z: n(q.z), g: n(q.g), k: q.k, st: q.st, crawl: q.crawl ? 1 : 0, front: q.front ? 1 : 0, came: q.came ? 1 : 0, off: q.off ? 1 : 0, looted: q.looted ? 1 : 0, how: q.how || 0, m: q.m || 0, yaw: n(q.yaw), v: n(q.v), hp: n(q.hp), t: n(q.t), phase: n(q.phase), heard: n(q.heard || 0), burn: n(q.burn || 0), goal: q.goal && q.goal.map(n), seen: q.seen && q.seen.map(n), hx: n(q.hx), hz: n(q.hz) }))); for (const q of l) { q.by = m.id; q.age = 0; q.nx = q.x; q.nz = q.z; q.ny = q.yaw; } }
  // too far off for me. The nearest of the others has it from here on, or nobody
  pass(q) { const m = this.app.net.close(q.x, q.z, 95); if (m && this.app.net.sent(q)) return this.hand(m, [q]); this.lose(q); }
  // mine from now on
  take(z) {
    if (!Number.isFinite(z.x + z.z) || !z.id) return; let q = this.ids.get(z.id); const st = { lunge: 'chase', climb: 'walk', bash: 'walk' }[z.st] || (STATES.includes(z.st) ? z.st : 'idle'); if (!q) { q = this.add(z.x, z.z, { ...this.plain(z), st }); if (!q) return; } else { const { k, m, ...o } = this.plain(z); Object.assign(q, o); this.go(q, st, { t: z.t || 0 }); if (m & ~q.m) this.app.gore.lose(q, m, 0, 0, 0); }
    q.by = 0; q.lent = 1; q.told = ''; q.y = 0; q.on = null; q.mem = 3.4; q.seen = z.seen || z.goal || [q.x, q.z]; if (st === 'walk') q.goal = z.goal || [q.x + sin(q.yaw) * 4, q.z + cos(q.yaw) * 4]; q.hx = z.hx ?? q.x; q.hz = z.hz ?? q.z; if (st === 'down') q.until = 1.5; if (st === 'idle') q.wait = q.t + random() * 5; q.sense = random() * .2; q.d = hypot(q.x - this.me.p.x, q.z - this.me.p.z); this.app.net.pockets(q);
  }
  plain(z) { const o = {}; for (const k of ['id', 'x', 'z', 'g', 'k', 'yaw', 'v', 'hp', 't', 'phase', 'heard', 'side', 'how', 'burn', 'm']) if (Number.isFinite(z[k])) o[k] = z[k]; for (const k of ['crawl', 'front', 'came', 'off', 'looted']) o[k] = z[k] ? 1 : 0; return o; }
  // news of one that somebody else looks after
  echo(z) {
    if (!Number.isFinite(z.x + z.z)) return; let q = this.ids.get(z.id); if (q && !q.by) { if (!q.his || q.lent) return; q.by = 1; } if (!q) { if (hypot(z.x - this.me.p.x, z.z - this.me.p.z) > 125) return; q = this.add(z.x, z.z, { ...this.plain(z), st: z.st, w: z.w, y: z.y }); if (!q) return; q.nx = z.x; q.nz = z.z; q.ny = z.yaw; this.app.net.pockets(q); }
    if (z.m & ~q.m) this.app.gore.lose(q, z.m, sin(z.yaw) * -.5, cos(z.yaw) * -.5); if (q.st !== z.st) { if (z.st === 'dead') { this.snd.by(q).play('splat', clamp(1.2 - (q.d ?? 9) / 18)); this.fx.stain(z.x, z.z, .9 + random() * .5, q.g); } q.st = z.st; q.t = z.t; } else if (abs(q.t - z.t) > .5) q.t = z.t; q.by ||= 1; if (q.by < 0) q.by = 1; q.age = 0; q.nx = z.x; q.nz = z.z; q.ny = z.yaw; q.nv = z.v; q.g = z.g; q.hp = z.hp; q.crawl = z.crawl; q.front = z.front; q.side = z.side; q.how = z.how; q.came = z.came; q.off = z.off; q.heard = z.heard; q.burn = z.burn; if (z.looted) q.looted = 1; q.yy = z.y; q.w = z.w; if (hypot(z.x - q.x, z.z - q.z) > 5) { q.x = z.x; q.z = z.z; q.yaw = z.yaw; }
  }
  follow(q, dt, view) {
    const { me } = this; q.t += dt; q.age = (q.age || 0) + dt; q.d = hypot(q.x - me.p.x, q.z - me.p.z); if (q.age > (q.by < 0 ? 12 : 4.5) || q.d > 130) return this.drop(q); const go = min(q.age, .5) * (q.nv || 0), k = 1 - Math.exp(-9 * dt); q.x += (q.nx + sin(q.ny) * go - q.x) * k; q.z += (q.nz + cos(q.ny) * go - q.z) * k; q.yaw += wrap(q.ny - q.yaw) * k; q.v = damp(q.v, q.nv || 0, 6, dt); q.y = damp(q.y, q.yy || 0, 9, dt); if (q.st === 'climb') q.w = min(1, (q.w || 0) + dt / 2.5);
    q.phase = (q.phase + (q.crawl ? q.v / M.CRAWL : 1 / cycleTime(q.v, 0) * min(1, q.v / .3)) * dt) % 1; if (q.st !== 'dead') { if ((q.moan -= dt) <= 0) this.moan(q, q.st === 'chase' ? .9 : .5); if (q.st === 'bash') { const n = q.t / (M.BASH.period / 2) | 0; if (n !== q.bn) { q.bn = n; this.snd.by(q).play('thud', clamp(1.25 - q.d / 24)); } } } this.pose(q, dt, view);
  }
  box(q) { return { get x() { return q.x; }, set x(v) { q.x = v; }, get z() { return q.z; }, set z(v) { q.z = v; }, get y() { return q.g; } }; }
  // walk forward, never sideways, so the feet stay planted
  move(q, dt, tx, tz, want) {
    const dx = tx - q.x, dz = tz - q.z, dy = wrap(atan2(dx, dz) - q.yaw), rate = (q.crawl ? 1.5 : 2.6 + q.gait) * dt; q.yaw += clamp(dy, -rate, rate); let slow = 1; const trap = this.base.near(q.x, q.z, .12, s => s.p === undefined && (s.t === 'spikes' || s.t === 'wire' || s.t === 'cans'), q.g); if (trap) slow = this.trap(q, trap, dt);
    const wade = 1 - min(.6, this.city.depth(q.x, q.z) * .75), go = want * slow * wade * (abs(dy) > 1.3 ? .15 : abs(dy) > .6 ? .6 : 1); q.v = damp(q.v, go, 5, dt); const ox = q.x, oz = q.z; q.x += sin(q.yaw) * q.v * dt; q.z += cos(q.yaw) * q.v * dt; this.world.collide(this.box(q), .24, this.bikes); const real = hypot(q.x - ox, q.z - oz) / max(dt, 1e-4); q.stuck = real < q.v * .3 && want > .1 ? q.stuck + dt : max(0, q.stuck - dt * 2); if (real < q.v * .6) q.v = max(real, q.v - dt * 3);
    q.phase = (q.phase + (q.crawl ? q.v / M.CRAWL : 1 / cycleTime(q.v, 0) * min(1, q.v / .3)) * dt) % 1;
  }
  trap(q, s, dt) {
    if (s.t === 'cans') { if (!(s.rung > this.clock)) { s.rung = this.clock + 7; s.shake = .5; this.snd.by(q).play('cans', clamp(1.3 - q.d / 30)); this.on.alarm?.(s); } return 1; } const B = s.t === 'spikes' ? [.32, 15] : [.16, 4.5]; q.sore = (q.sore || 0) + B[1] * dt; if (q.sore > 11) { this.snd.by(q).play(s.t === 'spikes' ? 'splat' : 'wire', clamp(.8 - q.d / 22)); this.fx.burst('blood', q.x, q.g + (q.crawl ? .2 : .8), q.z, 0, 0, 5, .5); q.hp -= q.sore; q.sore = 0; if (this.base.hurt(s, 6)) this.on.broke?.(s); if (q.hp <= 0) this.kill(q, true); } return B[0];
  }
  // head for a point, through whatever is weakest
  travel(q, dt, tx, tz, speed, ty) {
    const { nav } = this, here = nav.covers(q.x, q.z); if (q.stuck > 1.1) { q.stuck = 0; const s = this.base.near(q.x, q.z, .55, s => this.base.solid(s), q.g); if (s && random() < .7) return this.go(q, 'bash', { on: s, back: q.st, until: 5 }); q.veer = 1; q.vy = q.yaw + (random() < .5 ? 1 : -1) * (1 + random()); } if (q.veer > 0) { q.veer -= dt; return this.move(q, dt, q.x + sin(q.vy), q.z + cos(q.vy), speed); }
    // a way in or out that is quicker than the door: up to that window, through the glass and the boards, and over the sill
    if (!here) { const W = this.app.windows, E = W.entry(q, tx, tz, ty); if (E) { const [x, z] = E.from, e = hypot(x - q.x, z - q.z); if (e < .42) { const B = W.block(E.s, E.p); q.ent = null; return W.solid(B) ? this.go(q, 'bash', { on: B, back: q.st, until: 7 + random() * 5 }) : this.go(q, 'climb', { x0: q.x, z0: q.z, x1: E.to[0], z1: E.to[1], via: [B.x, B.z], sill: E.p.lo, back: q.st }); } if (!E.out && (q.inT = (q.inT || 0) - dt) <= 0) { q.inT = .2; q.inP = this.app.rooms.way(q.x, q.z, x, z, 1, q.g, q.g); } const P = !E.out && q.inP || E.from; return this.move(q, dt, P[0], P[1], speed); } }
    // a front door shut in its face
    if (!here && (q.door = (q.door || 0) - dt) <= 0) { q.door = .4; const D = this.app.rooms.barred(q.x, q.z, tx, tz); if (D) return this.go(q, 'bash', { on: D, back: q.st, until: 7 + random() * 5 }); }
    // indoors: through the doors of the rooms and round the furniture
    if (!here) { if ((q.inT = (q.inT || 0) - dt) <= 0) { q.inT = .16 + random() * .06; q.inP = this.app.rooms.way(q.x, q.z, tx, tz, 1, q.g, ty); } if (q.inP) return this.move(q, dt, q.inP[0], q.inP[1], speed); }
    // a garden wall between them and him that it can see him over: it falls across that sooner than go all the way round
    if (!here && q.st === 'chase' && !q.crawl && q.mem > 5.5) { if ((q.lwT = (q.lwT ?? random() * .8) - dt) <= 0) { q.lwT = .5 + random() * .7; q.lw = q.d < 24 && random() < .7 ? this.app.leap.low(q, tx, tz) : null; } if (q.lw) { const W = q.lw, e = hypot(W[0] - q.x, W[1] - q.z); if (e < .3) { q.lw = null; return this.go(q, 'climb', { x0: q.x, z0: q.z, x1: W[2], z1: W[3], via: [W[4], W[5]], sill: W[6], back: 'chase', trip: random() < .75 }); } return this.move(q, dt, W[0], W[1], speed); } }
    // out in the streets: straight there if nothing is in between, otherwise follow the way to the hero
    if (!here) { if ((q.eye = (q.eye || 0) - dt) <= 0) { q.eye = .28 + random() * .1; q.clr = this.city.clear(q.x, q.z, tx, tz, .26, 0, q.g); if (q.st === 'chase' && this.app.estate.near) { if (abs(this.me.p.y - q.g) > 1) q.clr = false; q.hw = q.clr ? null : this.app.estate.hunt(q.x, q.z, q.g); } else q.hw = null; if (!q.clr && !q.hw && this.base.field.n && (q.st === 'chase' || q.heard > 0)) { const l = hypot(tx - q.x, tz - q.z) || 1, k = min(1, .8 / l), s = this.base.field.cross(q.x, q.z, q.x + (tx - q.x) * k, q.z + (tz - q.z) * k, 'walk', q.g); if (s && this.base.solid(s)) return this.go(q, 'bash', { on: s, back: q.st, until: 7 + random() * 4 }); } } if (q.hw) return this.move(q, dt, q.hw[0], q.hw[1], speed); const c = q.st === 'chase', p = c ? this.me.p : this.din, w = c ? this.app.way : this.app.trail; if (!q.clr && p && hypot(tx - p.x, tz - p.z) < (c ? 26 : 5)) { const s = w.step(q.x, q.z); if (s) return this.move(q, dt, s[0], s[1], speed); } return this.move(q, dt, tx, tz, speed); }
    if (nav.open(q.x, q.z, tx, tz)) return this.move(q, dt, tx, tz, speed); const f = nav.field(clamp(tx, -16, 18), clamp(tz, -14, 23)), [x, z, s] = nav.step(f, q.x, q.z); if (s) { const e = this.base.edge(s, q.x, q.z)[2]; if (e < .42) { if (s.t === 'window') { const n = this.sim.s.boards[s.id]; if (!n && !q.crawl) { const out = s.id === 'winL' ? -1 : 1, from = (q.x - s.x) * out > 0 ? 1 : -1; return this.go(q, 'climb', { x0: q.x, z0: q.z, x1: s.x - out * from * .62, z1: s.z, via: null, back: q.st }); } } return this.go(q, 'bash', { on: s, back: q.st, until: 7 + random() * 4 }); } }
    this.move(q, dt, x, z, speed);
  }
  idle(q, dt) { q.v = damp(q.v, 0, 6, dt); if (q.t > q.wait) { q.wait = 3 + random() * 9; const a = random() * 6.3, r = 1 + random() * 5; q.goal = [q.hx + sin(a) * r, q.hz + cos(a) * r]; if (this.city.free(...q.goal, .25)) this.go(q, 'walk'); else q.wait = q.t + 1; } }
  // strolling round where he stands, or over to whatever made the noise
  walk(q, dt) { const h = q.heard = max(0, (q.heard || 0) - dt), [x, z, y = q.g] = q.goal || [q.x, q.z], d = hypot(x - q.x, z - q.z); if (d < (h ? 1.3 : .7) && abs(y - q.g) < 1.3 || q.t > (h ? 100 : 45)) { if (h) { if (!q.his) { q.hx = q.x; q.hz = q.z; } q.heard = 0; } return this.go(q, 'idle', { wait: 1 + random() * 6 }); } if (!h && q.t > .5 && this.nav.covers(q.x, q.z) && !this.nav.open(q.x, q.z, x, z)) return this.go(q, 'idle', { wait: 1 + random() * 4 }); this.travel(q, dt, x, z, q.crawl ? .34 : (h ? .9 : .5) * min(q.gait, 1.3), y); }
  chase(q, dt) {
    const { me } = this; if (me.dead) return this.go(q, 'walk', { goal: [me.p.x, me.p.z, me.p.y], heard: 9 }); const [tx, tz, ty = q.g] = q.mem > 3.5 || !q.seen ? [me.p.x, me.p.z, me.p.y] : q.seen, G = me.cab && !q.crawl ? this.app.panes.goal(q) : null, [hx, hz] = G ? [G.hx, G.hz] : [me.p.x, me.p.z], d = hypot(me.p.x - q.x, me.p.z - q.z), R = me.cab ? this.app.drive.reach(q) : me.wheels ? 1.15 : me.bed ? q.crawl || abs(this.app.bed.v) > 4 ? 0 : 1.18 : q.crawl ? .85 : .98, dy = abs(wrap(atan2(hx - q.x, hz - q.z) - q.yaw)); if (G) { q.late = G.on || d > R || q.v > .3 ? 0 : (q.late || 0) + dt; if (G.on && dy >= .7) { q.v = damp(q.v, 0, 9, dt); q.yaw += clamp(wrap(atan2(hx - q.x, hz - q.z) - q.yaw), -3 * dt, 3 * dt); return; } } if ((G?.on || d < R && (!G || q.late > 5)) && dy < .7 && abs(q.g - me.p.y) < (me.bed ? 1.6 : 1.1) && q.cool <= 0 && this.clock > (this.turnT || 0) && this.nav.reach(q.x, q.z, me.p.x, me.p.z)) { this.turnT = this.clock + (this.list.length > 14 ? .75 : 1.05); this.snd.by(q).play('snarl', 1, .8 + q.h.splay * .5); return this.go(q, 'lunge', { bit: 0 }); }
    if (d < .62 && abs(q.g - me.p.y) < (me.bed ? 1.6 : 1.2)) { q.v = damp(q.v, 0, 9, dt); const w = wrap(atan2(me.p.x - q.x, me.p.z - q.z) - q.yaw); q.yaw += clamp(w, -3 * dt, 3 * dt); return; } if (G) { if (G.on) { q.v = damp(q.v, 0, 9, dt); return; } return this.move(q, dt, G.x, G.z, q.gait * (.9 + .1 * sin(this.clock + q.h.s))); } this.travel(q, dt, tx, tz, q.crawl ? .46 * (.35 + .325 * arms(q)) : q.gait * (.9 + .1 * sin(this.clock + q.h.s)), ty);
  }
  lunge(q, dt) { const { me } = this, L = M.LUNGE; q.v = damp(q.v, 0, 8, dt); const G = me.cab && !q.crawl ? this.app.panes.goal(q) : null, d = hypot(me.p.x - q.x, me.p.z - q.z), w = wrap(atan2((G ? G.hx : me.p.x) - q.x, (G ? G.hz : me.p.z) - q.z) - q.yaw); if (q.t < L.hit) q.yaw += clamp(w, -1.6 * dt, 1.6 * dt); if (!q.bit && q.t >= L.hit) { q.bit = 1; if ((G?.on ? 1 : 0) || d < (me.cab ? this.app.drive.reach(q) + .2 : me.wheels || me.bed ? 1.35 : 1.18) && abs(w) < .85 && this.nav.reach(q.x, q.z, me.p.x, me.p.z) && random() < [.45, .74, 1][arms(q)]) this.on.bite?.(q); } if (q.t > L.dur) this.go(q, 'chase', { cool: .25 + random() * .5 }); }
  // nothing more to hear: back to wherever they came from
  leave(q) { const { p } = this.me, a = atan2(q.x - p.x, q.z - p.z) + (random() - .5); q.came = 0; q.off = 1; q.goal = [q.x + sin(a) * 44, q.z + cos(a) * 44]; q.heard = 25; q.on = null; this.go(q, 'walk'); }
  bash(q, dt) {
    q.v = damp(q.v, 0, 10, dt); const s = q.on, n = s?.t === 'window' ? this.sim.s.boards[s.id] : 1; if (!s || s.gone || !this.base.solid(s) || !n || q.t > q.until) return this.go(q, q.back === 'chase' ? 'chase' : 'walk', { on: null }); const [x, z] = s.t === 'door' || s.t === 'window' ? (([a, b, c, d]) => [min(max(q.x, a), c), min(max(q.z, b), d)])(this.base.box(s)) : this.base.edge(s, q.x, q.z), w = wrap(atan2(x - q.x, z - q.z) - q.yaw); q.yaw += clamp(w, -4 * dt, 4 * dt);
    const e = hypot(x - q.x, z - q.z); if (e > .42) { q.x += (x - q.x) / e * dt * .5; q.z += (z - q.z) / e * dt * .5; } const P = M.BASH.period, u = q.t + (q.crawl ? 0 : q.h.s), lap = floor(u / P), ph = u - lap * P, h = lap * 2 + (ph >= M.BASH.ev[1] ? 2 : ph >= M.BASH.ev[0] ? 1 : 0); if (q.hits !== undefined && h > q.hits) { const k = clamp(1.25 - q.d / 24), link = s.t === 'mesh' && s.lv < 2, metal = s.t === 'shutter' || link || s.lv > 1 && s.t !== 'garage'; this.snd.by(q).play(link ? 'fence' : metal ? 'clang' : 'thud', k * (metal && !link ? .6 : 1)); if (!link) this.app.matter.say(metal ? 'sheet' : s.win && s.p && !(this.app.windows.at(s.s, s.p.i)?.b > 0) ? 'glass.' : 'hollow', k * .8, { x, z, y: q.g + 1.2 }); if (random() < .45) this.fx.burst(metal ? 'metal' : 'wood', x, q.g + 1.2, z, -sin(q.yaw), -cos(q.yaw), 4, .5); this.on.under?.(s); if (this.base.hurt(s, 1.15 * q.K.str * (q.crawl ? .5 : 1) * (.3 + .35 * arms(q)), this.sim.s.boards)) { this.fx.burst(metal ? 'metal' : 'wood', s.x, 1, s.z, 0, 0, 16, 1); this.snd.by(q).play('crash', clamp(1.3 - q.d / 30)); this.on.broke?.(s); } } q.hits = h;
  }
  climb(q, dt) {
    if (q.via) { const w = clamp(q.t / 2.5), e = w * w * (3 - 2 * w), [vx, vz] = q.via, a = hypot(vx - q.x0, vz - q.z0), b = hypot(q.x1 - vx, q.z1 - vz), k = e * (a + b), f = k < a; q.x = f ? lerp(q.x0, vx, k / a) : lerp(vx, q.x1, (k - a) / b); q.z = f ? lerp(q.z0, vz, k / a) : lerp(vz, q.z1, (k - a) / b); q.yaw += wrap(atan2(q.x1 - q.x0, q.z1 - q.z0) - q.yaw) * min(1, dt * 8); q.y = sin(w * PI) ** .7 * q.sill * .86; q.w = w; if (w >= 1) { q.y = 0; if (q.trip) { q.trip = 0; this.snd.by(q).play('thud', clamp(1.1 - q.d / 26)); return this.go(q, 'fall', { front: 1, via: null }); } this.go(q, q.back === 'chase' ? 'chase' : 'walk', { via: null }); } return; }
    const w = clamp(q.t / 2.5), e = w * w * (3 - 2 * w); q.x = lerp(q.x0, q.x1, e); q.z = lerp(q.z0, q.z1, min(1, w * 3)); const y = atan2(q.x1 - q.x0, 0); q.yaw += wrap(y - q.yaw) * min(1, dt * 8); q.y = sin(w * PI) ** .7 * .80; q.w = w; if (w >= 1) { q.y = 0; this.go(q, q.back === 'chase' ? 'chase' : 'walk'); } }
  reel(q, dt) { q.v = 0; if (q.t > M.REEL) this.go(q, 'chase', { cool: .5 }); }
  fall(q, dt) { q.v = 0; if (q.t > M.FALL + .3) this.go(q, 'down', { until: 1 + random() * 2.2 }); }
  down(q) { if (q.crawl ? q.t > .35 : q.t > q.until) this.go(q, q.crawl ? 'chase' : 'rise'); }
  rise(q) { if (q.t > M.RISE) this.go(q, 'chase', { cool: .2 }); }
  held(q, dt) { q.v = damp(q.v, 0, 12, dt); if (q.t > 2.4) this.go(q, 'chase', { cool: .3 }); }
  pose(q, dt, view) {
    const g = q.b.g, dx = q.x - view.x, dz = q.z - view.z, on = dx * dx + dz * dz < view.r * view.r && (q.st === 'dead' ? !this.app.sight.off(q.x, q.g, q.z) : this.app.sight.spots(q, dt)); g.visible = on; if (!on) return; g.position.set(q.x, q.g + q.y, q.z); g.rotation.y = q.yaw; if (q.still > .4) return; q.still = q.st === 'dead' && q.t > M.FALL + 1.2 ? (q.still || 0) + dt : 0;
    const h = q.h, t = q.t, c = this.clock, z = q.crawl; let key = 'go', fade = .3, fn;
    if (q.st === 'dead') { key = 'dead'; fade = q.how === 1 ? .22 : .12; fn = q.how === 1 ? p => M.crumple(p, h, t) : p => M.fall(p, h, t, q.front); } else if (q.st === 'held') { key = 'held'; fade = .16; fn = p => M.held(p, h, t, this.app.eyes.on && this.app.stealth.on?.q === q); } else if (q.st === 'fall') { key = 'fall'; fade = .08; fn = p => M.fall(p, h, t, q.front); } else if (q.st === 'down') { key = 'fall'; fn = p => M.fall(p, h, 2, q.front); } else if (z) { key = 'crawl'; fn = p => { M.crawl(p, h, { phase: q.phase, v: q.v, t: c + h.s }); if (q.st === 'lunge') { const w = sin(clamp(t / M.LUNGE.dur) * PI); p.spRX -= .25 * w; p.oRz += .15 * w; p.oRy += .30 * w; } }; }
    else if (q.st === 'lunge') { key = 'lunge'; fade = .14; fn = p => M.lunge(p, h, t); } else if (q.st === 'bash') { key = 'bash'; fn = p => M.bash(p, h, t); } else if (q.st === 'reel') { key = 'reel'; fade = .06; fn = p => M.reel(p, h, t, q.side, q.how); } else if (q.st === 'rise') { key = 'rise'; fade = .15; fn = p => M.rise(p, h, t, q.front); } else if (q.st === 'climb') { key = 'climb'; fn = p => M.climb(p, h, q.w || 0); }
    else { q.rc = damp(q.rc || 0, q.st === 'chase' && q.d < 9 ? 1 : 0, 3, dt); fn = p => M.shamble(p, h, { v: q.v, phase: q.phase, t: c, reach: q.rc, fast: clamp((q.v - 1.3) / .7) }); }
    q.b.rig.solve(q.b.anim.update(dt, key, fn, fade));
  }

  // ---------- how many, and where ----------
  far(x, z) { const { me } = this; if (hypot(x - me.p.x, z - me.p.z) < this.rim || this.city.inLot(x, z, .2) || this.app.net.close(x, z, 34)) return false; const e = this.app.eyes; if (!e.on) return true; const a = wrap(atan2(x - me.p.x, z - me.p.z) - e.yaw); return abs(a) > 1.1 || !this.nav.sees(me.p.x, me.p.z, x, z); }
  place(cx, cz, r) { for (let i = 0; i < 30; i++) { const a = random() * 6.3, d = Math.sqrt(random()) * r, x = cx + sin(a) * d, z = cz + cos(a) * d; if (!this.far(x, z) || !this.city.inside(x, z) || !this.city.free(x, z, .4)) continue; return [x, z]; } return null; }
  get now() { const s = this.sim.s; return s.day * 1440 + s.min; }
  // how many stand about here: more where the houses are close, fewer for days after he has put some down, none by the garage
  crowd(x, z) { const { now } = this, gone = (this.z.fell || []).filter(f => now - f[2] < 5760 && hypot(f[0] - x, f[1] - z) < 60).length; return max(0, round((3.8 + min(3, (this.sim.s.day - 19) * .2)) * this.level * (.35 + 1.1 * this.city.density(x, z))) - gone); }
  director(dt, level) {
    const n = this.alive.length, { me } = this, { net } = this.app; if (me.dead && net.on) return; if (!level) { if (n) this.clear(); this.din = null; return; }
    if ((this.spawnT -= dt) <= 0) { this.spawnT = 3; const R = this.rim + 11, want = this.crowd(me.p.x, me.p.z), loose = this.list.filter(q => q.st !== 'dead' && !q.came && !q.off && !(net.on && q.d > 60)).length; if (loose < want && n < this.cap) { const a = me.wheels ? me.yaw + (random() - .5) * 2.6 : random() * 6.3, c = this.place(me.p.x + sin(a) * R, me.p.z + cos(a) * R, 10); if (c && hypot(c[0] - HOME.x, c[1] - HOME.z) > 50) for (let i = 0, m = 1 + random() * 2.4 | 0; i < m && loose + i < want; i++) { const p = this.place(c[0], c[1], 4) || c; this.add(p[0], p[1]); } } }
    // what the noise has fetched: they come out of the side streets one by one, and to the noise, not to him
    const D = this.din; if (!D) return; const still = this.clock - D.t; if (still > 15 && (D.n -= dt * .05) < .1) { this.din = null; return; } const off = hypot(D.x - me.p.x, D.z - me.p.z); if (D.n < D.need || n >= this.cap || off > 60 || me.wheels && abs(this.app.bike().v) > 5 || (this.sideT -= dt) > 0) return;
    this.sideT = 1.4 + random() * 3.2; if (random() < .15) D.dir += 1.2 + random() * 2; const R = this.rim + 6, c = off > this.rim + 3 && random() < .6 ? this.place(D.x, D.z, 8) : this.place(D.x + sin(D.dir) * R, D.z + cos(D.dir) * R, 8); if (!c) { D.dir += .5; this.sideT = .2; return; }
    D.n -= 1; D.need = .5 + random() * .9; const q = this.add(c[0], c[1], { came: 1, heard: 70, goal: [D.x + (random() - .5) * 3, D.z + (random() - .5) * 3] }); this.go(q, 'walk'); if (this.clock - this.toldT > 75) this.on.drawn?.(D.what, atan2(c[0] - me.p.x, c[1] - me.p.z)); this.toldT = this.clock;
  }
}
