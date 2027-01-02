// Throwing: what he can throw, the arc that shows where it will come down, the flight itself, and what it does there: glass breaks, cans clatter, a petrol
// bomb burns. Whatever makes a noise makes it where it lands, and that is where the dead go.
import { wallAt, outOf, FH } from './inside.js';
import * as THREE from 'three';
import { ware } from './wares.js';
import { ITEMS, EMPTY, TINS, WEAPONS } from './sim.js';
import { DRAW } from './anims.js';
import { BODY } from './coachwork.js';
const { min, max, hypot, abs, sin, cos, atan2, sqrt, round, floor, random, PI } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), G = 9.8, bell = () => random() + random() - 1, STEP = 1 / 40;
const GLASS = { glass: 1, r: 22, pull: .22, what: 'breaking glass', win: 1, dmg: 9, knock: .22 }, HEAVY = { r: 14, pull: .12, what: 'a full can', win: 1, dmg: 13, knock: .30, snd: 'thud' }, SOFT = { r: 6, pull: 0, what: 'a soft thud', win: 0, dmg: 1, knock: 0, snd: 'thud' };
// R: how far, r: heard so far from where it lands, win: chance that a window goes, glass: it breaks itself
const THROW = {
  // his spear: taken off him, not out of the bag
  spear: { R: 24, r: 7, pull: 0, what: 'a spear', win: .8, dmg: 105, knock: .5, arm: 1 },
  tin: { R: 15, r: 17, pull: .16, what: 'a rattling can', win: .5, dmg: 3, knock: .04, snd: 'cans', hop: 2 }, ebot: { ...GLASS, R: 17 }, ejar: { ...GLASS, R: 15 }, stone: { R: 20, r: 13, pull: .10, what: 'a thrown stone', win: 1, dmg: 12, knock: .25, snd: 'thud', hop: 1 }, pbot: { ...SOFT, R: 9, hop: 1 }, bomb: { ...GLASS, R: 16, fire: 1 },
  // fuse: seconds until it goes off, wherever it has come to lie by then
  gren: { R: 25, r: 75, pull: 1.3, what: 'an explosion', win: .9, dmg: 5, knock: .1, snd: 'clank', hop: 2, fuse: 3.6 }, stun: { R: 25, r: 48, pull: .5, what: 'a stun grenade', win: .9, dmg: 4, knock: .1, snd: 'clank', hop: 2, fuse: 2.2 }, smoke: { R: 24, r: 11, pull: 0, what: 'a hissing can', win: .8, dmg: 4, knock: .1, snd: 'clank', hop: 2, fuse: 1.8 },
  beans: { ...HEAVY, R: 16, hop: 1 }, peaches: { ...HEAVY, R: 16, hop: 1 }, tuna: { ...HEAVY, R: 18, hop: 1 }, cola: { ...HEAVY, R: 17, hop: 1 }, coffee: { ...HEAVY, R: 17, hop: 1 }, wbot: { ...SOFT, R: 14, r: 9, dmg: 5, knock: .1, win: .5, hop: 1 }, beer: { ...GLASS, R: 17 }, gbot: { ...GLASS, R: 16 }, wjar: { ...GLASS, R: 15 }, fuel: { ...GLASS, R: 16 }, raki: { ...GLASS, R: 17 }, olives: { ...GLASS, R: 15 }, honey: { ...GLASS, R: 15 }, potato: { ...SOFT, R: 17, r: 7, dmg: 3, win: .25, hop: 1 }, apple: { ...SOFT, R: 17 }, tomato: { ...SOFT, R: 15, r: 4 },
  // what a dog brings back (fetch.js)
  tball: { ...SOFT, R: 23, r: 4, hop: 4 }, stick: { ...SOFT, R: 19, r: 6, dmg: 2, hop: 1 },
};
const FIRST = Object.keys(THROW), LOW = new Set(['down', 'fall', 'rise']), COL = { ground: 0xf2ead8, wall: 0xb9b2a2, pane: 0xffc94a, dead: 0xff5a3c, car: 0xffc94a, water: 0x8fc4e0 };
export class Toss {
  constructor(a, scene) {
    Object.assign(this, { a, on: 0, k: null, w: 0, air: [], fires: [], live: [], fog: [], models: {}, T: null, end: null, yaw: 0, gone: 0, told: 0, wait: 0 }); const M = o => new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false, ...o });
    this.dots = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), M({ opacity: .95 }), 64); this.ring = new THREE.Mesh(new THREE.RingGeometry(.82, 1, 32), M({ opacity: .95, side: THREE.DoubleSide })); this.spot = new THREE.Mesh(new THREE.CircleGeometry(.16, 12), M({ opacity: .95, side: THREE.DoubleSide })); this.ring.add(this.spot); for (const m of [this.dots, this.ring]) { m.visible = false; m.frustumCulled = false; m.renderOrder = 60; scene.add(m); } this.spot.renderOrder = 61; this.scene = scene; this.m4 = new THREE.Matrix4(); this.v = new THREE.Vector3(); this.v2 = new THREE.Vector3(); this.ray = new THREE.Raycaster();
  }
  can(k) { return !!THROW[k]; }
  arm(k) { return !!THROW[k].arm; }
  // what it does where it lands, in a few words
  say(k) { const T = THROW[k]; return T.arm ? 'It can be pulled out again' : `${T.fuse ? `Goes off ${T.fuse.toFixed(1)} seconds after he lets go. ` : T.fire ? 'Burns where it lands. ' : T.glass ? 'Breaks. ' : ''}Heard ${T.r} m off from there`; }
  list() { return FIRST.filter(k => this.has(k)); }
  // in the bag, or a spear at his shoulder
  has(k) { const { sim } = this.a; return THROW[k].arm ? !!sim.worn(k) : sim.n(k) > 0; }
  get spear() { return this.on && !!THROW[this.k]?.arm; }
  // ---------- in hand ----------
  toggle() {
    const { a } = this, { me } = a; if (this.on) return this.off(); if (me.mode !== 'free' || me.dead) return; const L = this.list(); if (me.weapon && a.arms.k === 'spear') return this.ready('spear'); if (L.length) return this.ready(L.includes(this.last) ? this.last : L[0]); this.gather(() => this.ready('stone'));
  }
  // bare ground outside always has a stone in it
  get outside() { const { a } = this, { me } = a; return !a.city.room(me.p.x, me.p.z, 0, me.p.y) && !a.inside(me.p) && !(me.wet > .3); }
  // and under a tree lies a stick
  get wood() { const { a } = this, { p } = a.me, near = t => !t.gone && hypot(t.x - p.x, t.z - p.z) < 6; return this.outside && (a.world.trees.some(near) || a.city.trees.some(near)); }
  gather(then, k = 'stone') { const { a } = this, { me, sim } = a; if (me.mode !== 'free' || me.swim) return; if (!this.outside) return a.toast('Nothing to throw. Empty bottles and cans will do, and outside there are stones.'); a.perform('search', { dur: 1.1, kind: 'work', hush: 1, bar: `Looking for a ${k}`, end: () => { a.free(); sim.keep(k, 1); if (k === 'stone' && a.city.kind(me.p.x, me.p.z) === 3 && random() < .4) { sim.keep('feather', 2); a.toast('A stone, and two gull feathers.'); } a.snd.play('stuff'); a.draw(); a.save(); then?.(); } }); }
  ready(k) {
    const { a } = this, { me, sim, arms, carry } = a; if (me.mode !== 'free' || me.dead) return; if (me.swim) return a.toast('Not in the water.'); if (carry.two) return a.toast(`Put the ${carry.name(carry.lug)} down first.`); if (!THROW[k] || !this.has(k)) return; if (!this.on) { this.was = undefined; if (me.weapon && sim.item) { this.was = sim.s.at; arms.stowAway(); } } a.builder.stop(); a.choose.close(); a.lower(); if (!this.on) this.tapped = null; this.on = 1; this.k = this.last = k; a.snd.play('stuff', .6);
    if (!this.told) { this.told = 1; a.toast(a.coarse ? 'Tap where it should go, then Throw.' : a.eyes.on ? 'Click to throw. R brings something else, right click puts it away.' : 'Point and click. R brings something else, right click puts it away.'); }
  }
  off(quiet) { if (!this.on) return; this.on = 0; this.T = this.end = null; const { a } = this, n = this.was; this.was = undefined; if (!quiet && n !== undefined && a.sim.s.slots[n] && a.me.mode === 'free' && !a.me.weapon) a.arms.draw(n); else if (!quiet) a.snd.play('stuff', .5); }
  next() { const L = this.list(); if (L.length < 2) return this.a.toast('Nothing else to throw.'); this.ready(L[(L.indexOf(this.k) + 1) % L.length]); }
  // the line under the picture while something is in his hand
  get label() { const { a, k } = this; if (!this.has(k)) { const L = a.fetch.brings(k); return L ? `${L.p.n} ${L.p.t ? 'brings it back' : 'goes after it'}` : ITEMS[k][0]; } const T = THROW[k], n = a.sim.n(k), e = this.end?.kind; if (T.arm) return `${ITEMS[k][0]}. ${e === 'dead' ? 'Hits one of them' : e === 'pane' ? this.end.W.b ? 'Sticks in the boards' : 'Goes through the window' : e === 'water' ? 'Lands in the water' : 'Lands there. It can be pulled out again'}`; return `${ITEMS[k][0]}${n > 1 ? `, ${n}` : ''}. ${e === 'pane' ? this.end.W.b ? 'The boards will stop it' : T.win >= 1 ? 'Breaks the window' : T.win ? 'May break the window' : 'Will not break the window' : e === 'dead' ? 'Hits one of them' : e === 'car' ? T.win >= .5 ? 'Hits the car. There may be an alarm' : 'Hits the car' : `Heard ${T.r} m off from there`}`; }
  // the thing as it lies in his palm: along the hand, held in the middle
  model(k) { return this.models[k] ??= this.make(k); }
  make(k) { const g = new THREE.Group(), m = ware(k), b = new THREE.Box3().setFromObject(m); m.rotation.x = PI / 2; m.position.z = -(b.max.y + b.min.y) * .5 + .01; g.add(m); return g; }
  get hand() { return this.on && !this.spear && !this.gone && this.has(this.k) && this.a.me.mode === 'free' ? this.model(this.k) : null; }

  // ---------- where to ----------
  get from() {
    // from his hand as it goes past his head
    const { me, eyes } = this.a, y = this.yaw, s = sin(y), c = cos(y); if (eyes.on) { const { at } = eyes; return [at.x + s * .30 - c * .16, at.y + .02, at.z + c * .30 + s * .16]; } return [me.p.x + s * .30 - c * .14, me.p.y + 1.66 - .55 * me.crouch, me.p.z + c * .30 + s * .14];
  }
  // how far off the mark it may come down, for each metre
  get wild() { const { me, sim } = this.a, N = sim.s.needs; return (1 - .65 * sim.skill('toss')) * (.034 + .035 * N.stress + .03 * N.exertion + .03 * N.pain + min(.05, me.v * .012)); }
  // how far he can throw this one
  far(k) { return THROW[k].R * (1 + .35 * this.a.sim.skill('toss')); }
  // a finger says where, and then another button throws
  tap(x, y) { this.tapped = this.pick([x, y]); this.wait = 0; }
  // the point under the cursor, on the land itself
  below(x, y) {
    const { cam, me, city, shops } = this.a, up = shops.in ? .3 : .6; this.ray.setFromCamera({ x: x / innerWidth * 2 - 1, y: 1 - y / innerHeight * 2 }, cam); const { origin: o, direction: d } = this.ray.ray; if (d.y > -.02) return null; let h = me.p.y, X, Z; for (let i = 0; i < 6; i++) { const s = (h - o.y) / d.y; X = o.x + d.x * s; Z = o.z + d.z * s; h = city.floor(X, Z, shops.in && city.room(X, Z, 0, me.p.y) ? me.p.y + up : max(me.p.y, city.land(X, Z)) + .6); } return { x: X, y: h, z: Z };
  }
  aim() {
    const { a } = this, { me, eyes, city } = a; if (eyes.on) { this.yaw = eyes.yaw; return null; } if (!a.touch) return this.pick(a.cursor()); const t = this.tapped; if (t?.q) { if (t.q.st === 'dead') this.tapped = null; else { t.x = t.q.x; t.z = t.q.z; } } if (t) return { ...t };
    const d = 6, x = me.p.x + sin(me.yaw) * d, z = me.p.z + cos(me.yaw) * d; return { x, y: city.floor(x, z, me.p.y + 1.2), z };
  }
  // one of them, a window, or the ground there
  pick([cx, cy]) {
    const { a } = this, { me, horde, cam, city, windows } = a, R = this.far(this.k), on = (x, y, z) => { this.v.set(x, y, z).project(cam); return hypot((this.v.x + 1) / 2 * innerWidth - cx, (1 - this.v.y) / 2 * innerHeight - cy); }; let T = null, bd = 34;
    for (const q of horde.foes) { if (q.st === 'dead' || hypot(q.x - me.p.x, q.z - me.p.z) > R || q.inView <= 0) continue; const y = q.g + (q.crawl || LOW.has(q.st) ? .2 : 1.2), d = on(q.x, y, q.z); if (d < bd) { bd = d; T = { x: q.x, y, z: q.z, q }; } } if (T) return T; const px = innerHeight / (cam.top - cam.bottom || 9) * (cam.zoom || 1);
    const g = this.below(cx, cy); if (!g) return null; bd = 1e9; for (const c of city.around(g.x, g.z, 14)) for (const q0 of c.shops) { if (hypot((q0.mx ?? q0.x) - me.p.x, (q0.mz ?? q0.z) - me.p.z) > R + (q0.mr ?? q0.w) || !(q0.open || q0.k === 'home')) continue; const s = a.shops.in?.base === q0 ? a.shops.in : q0, inn = a.shops.in === s; for (const p of windows.of(s)) { const A = outOf(s, p), sn = sin(A), cs = cos(A), [x, z] = wallAt(s, p, p.u, 0), y = s.y + (p.lo + p.hi) / 2, side = (me.p.x - x) * sn + (me.p.z - z) * cs; if (hypot(x - me.p.x, z - me.p.z) > R || side > 0 === inn) continue; const d = on(x, y, z); if (d < bd && d < max(26, min(p.w, p.hi - p.lo) * .5 * px)) { bd = d; T = { x, y, z, p, s }; } } }
    if (!T) a.cars.near(R, c => { const K = BODY[c.k === 'taxi' ? 'sedan' : c.k], e = hypot(c.x - me.p.x, c.z - me.p.z); if (!K || c.by || e > R || e < 1.6) return; const y = (c.y || 0) + (K.belt + max(...K.S.map(p => p[1]))) / 2, d = on(c.x, y, c.z); if (d < bd && d < 1.05 * px) { bd = d; T = { x: c.x, y, z: c.z, c }; } }); return T || g;
  }
  // the push it needs to get there: flat for something close, a high arc for something far
  // the ground or the storey below a point in the air
  under(x, z, y, k) { const { city } = this.a; return city.floor(x, z, city.room(x, z, 0, y - 1.4) ? y - 1.4 : y + k); }
  push(f, T, k) { const R = this.far(k); let dx = T.x - f[0], dz = T.z - f[2], d = hypot(dx, dz) || .01, dy = T.y - f[1]; if (d > R) { dx *= R / d; dz *= R / d; d = R; T.far = 1; if (!T.q && !T.p && !T.c) dy = this.under(f[0] + dx, f[2] + dz, this.a.me.p.y + .9, 1.1) - f[1]; } const t = THROW[k].arm ? max(.16, d / (10 + d * .42)) : T.p || T.q || T.c ? max(.22, d / (6.6 + d * .45)) : max(.34, d / (5 + d * .32)), v = [dx / t, (dy + G / 2 * t * t) / t, dz / t]; return v; }
  // through his own eyes: the way he looks, and a little up
  fling(f, k) { const { eyes } = this.a, p = clamp(eyes.pitch + .16, -1.2, 1.1), v = sqrt(this.far(k) * G) * .96; return [sin(eyes.yaw) * cos(p) * v, sin(p) * v, cos(eyes.yaw) * cos(p) * v]; }
  // the whole way, until something stops it. [x, y, z] in steps of a fortieth of a second, and what it comes up against. ghost: the dead in the way count
  fly(f, v, ghost, o) {
    const { a } = this, { city, windows, sight, horde, cars } = a, vh = hypot(v[0], v[2]) || .001, dx = v[0] / vh, dz = v[2] / vh, P = [], M = 34, ox = o ? o[0] : f[0], oz = o ? o[1] : f[2], lead = (f[0] - ox) * dx + (f[2] - oz) * dz, reach = (x, z) => sight.ray(x, z, dx * M, dz * M) * M; let wall = reach(ox, oz), end = null, h = windows.cross(ox, oz, ox + dx * M, oz + dz * M, undefined, undefined, 1), tp = h ? h.t * M : 1e9; if (tp > wall + .7) tp = 1e9;
    const L = []; if (ghost) for (const q of horde.foes) if (q.st !== 'dead' && hypot(q.x - f[0], q.z - f[2]) < M) L.push(q); const C = []; cars.near(24, c => { const K = BODY[c.k === 'taxi' ? 'sedan' : c.k]; if (K && !c.by) C.push([c, K, max(...K.S.map(p => p[1])), hypot(c.x - f[0], c.z - f[2])]); }); let [x, y, z] = f, vy = v[1], d = lead;
    for (let i = 0; i < 200 && !end; i++) {
      const X = x + v[0] * STEP, Z = z + v[2] * STEP, B = y + vy * STEP - G / 2 * STEP * STEP; let Y = B; vy -= G * STEP; P.push([x, y, z]); const D = d + vh * STEP, cut = (at, kind, o) => { const k = clamp((at - d) / (D - d || 1)); end = { kind, x: x + (X - x) * k, y: y + (Y - y) * k, z: z + (Z - z) * k, nx: -dx, nz: -dz, ...o }; };
      if (D >= tp) { const { s, p, W } = h, k = clamp((tp - d) / (D - d || 1)), at = y + (Y - y) * k - s.y, face = { nx: sin(outOf(s, p)), nz: cos(outOf(s, p)) }; if (v[0] * face.nx + v[2] * face.nz > 0) { face.nx *= -1; face.nz *= -1; } if (at < p.lo || at > p.hi) { cut(tp, 'wall', face); break; } if (W.b || !windows.gone(W)) { cut(tp, 'pane', { s, p, W, ...face }); break; } wall = tp + .4 + reach(ox + dx * (tp + .4), oz + dz * (tp + .4)); tp = 1e9; }
      if (D >= wall - .10) { cut(wall - .10, 'wall'); break; }
      for (const q of L) { const e = hypot(q.x - X, q.z - Z), low = q.crawl || LOW.has(q.st); if (e < (low ? .5 : .36) && Y > q.g - .1 && Y < q.g + (low ? .6 : 1.88)) { cut(D, 'dead', { q }); break; } } if (end) break;
      for (const [c, K, H, e] of C) { if (hypot(c.x - X, c.z - Z) > 7 || e < 0) continue; const s = sin(c.yaw), o = cos(c.yaw), u = (X - c.x) * o - (Z - c.z) * s, w = (X - c.x) * s + (Z - c.z) * o; if (abs(u) < K.w && w < K.S[0][0] && w > K.S.at(-1)[0] && Y < (c.y || 0) + H && Y > (c.y || 0) + .15) { cut(D, 'car', { c, high: Y > (c.y || 0) + K.belt - .05 }); break; } } if (end) break;
      const s = city.room(X, Z, 0, Y - 1.4); if (s && Y > s.y + FH - .16 && Y - s.y < FH + .2 && vy > 0) { Y = s.y + FH - .16; vy = -vy * .2; } const g = city.floor(X, Z, s ? Y - 1.4 : Y + .5), wet = city.depth(X, Z); if (wet > .15 && Y <= g + wet) { cut(D, 'water'); end.y = g + wet; end.nx = end.nz = 0; break; } if (Y <= g + .03) { cut(D, 'ground'); end.y = g + .03; end.nx = end.nz = 0; break; } x = X; y = Y; z = Z; d = D;
    }
    end ??= { kind: 'ground', x, y, z, nx: 0, nz: 0 }; P.push([end.x, end.y, end.z]); return { P, end, v: [v[0], vy, v[2]] };
  }

  // ---------- away ----------
  go() {
    const { a } = this, { me } = a; if (!this.on || this.gone || !this.has(this.k) || me.swing > 0 || me.mode !== 'free' || this.w < .6) return; if (!a.eyes.on && !this.T) return; const act = this.spear ? 'hurl' : 'toss'; me.swingK = act; me.swing = 1e-6 + a.anims[act].dur; me.swingE = 0; me.rate = 1; me.s0 = 0; me.aim = a.eyes.on ? null : this.yaw; this.hold = a.anims[act].at; this.mark = this.T; a.snd.play('whoosh', .7);
  }
  release() {
    const { a, k } = this, { me, sim, eyes } = a, f = this.from; if (!this.has(k)) return; let v; const w = this.wild; if (eyes.on || !this.mark) v = this.fling(f, k); else { const T = { ...this.mark }; if (T.q) { T.x = T.q.x; T.z = T.q.z; } const d = hypot(T.x - f[0], T.z - f[2]) * w * .9; T.x += bell() * d; T.z += bell() * d; if (T.p || T.q || T.c) T.y += bell() * d * .6; v = this.push(f, T, k); } if (eyes.on) v = v.map(q => q * (1 + bell() * w)); if (THROW[k].arm) return this.spear_(f, v); sim.take({ [k]: 1 }); sim.exert(.018); sim.did('toss', 1); this.gone = .5; { const A = this.start(k, f, v, [me.p.x, me.p.z]); a.fetch.thrown(k, A.end); } const n = q => round(q * 100) / 100; a.net.ev({ t: 'toss', k, a: f.map(n), v: v.map(n) }, f[0], f[2], 90); a.draw(); a.save();
  }
  start(k, f, v, o, hop = 0, ghost = 0) { const m = ware(k), g = new THREE.Group(), b = new THREE.Box3().setFromObject(m); m.position.y = -(b.max.y + b.min.y) / 2; g.add(m); g.position.set(...f); this.scene.add(g); const A = { k, g, hop, ghost, t: 0, spin: hop ? 7 : 11 + random() * 5, dir: atan2(v[0], v[2]), ...this.fly(f, v, 0, o) }; g.rotation.y = A.dir; A.fuse = THROW[k].fuse; this.air.push(A); return A; }
  // the spear leaves his hand and his shoulder, and flies as an arrow does
  spear_(f, v) { const { a } = this, { me, sim } = a, S = sim.s.slots, n = S.findIndex(i => i?.k === 'spear'), i = S[n]; S[n] = null; this.was = undefined; a.arms.change(); sim.exert(.05); sim.did('toss', 1); this.gone = .55; const l = sim.skill('toss'); a.bows.launch({ k: 'spear', f, v, e: i.e, dmg: WEAPONS.spear.cast * (.7 + .3 * i.e) * (1 + .35 * l), knock: .5, at: [me.p.x, me.p.z] }); }
  // somebody else threw it: only the look of it
  see(o) { if (!THROW[o.k] || !Array.isArray(o.a) || !Array.isArray(o.v) || this.air.length > 30) return; const n = L => [0, 1, 2].map(i => clamp(+L[i] || 0, -1e5, 1e5)), v = n(o.v); if (hypot(...v) > 40) return; this.start(o.k, n(o.a), v, undefined, 0, 1); }

  // ---------- where it lands ----------
  land(A) {
    const { a } = this, { fx, snd, horde, me, windows } = a, { k, ghost } = A, T = THROW[k], E = A.end, vol = max(.12, 1.1 - hypot(E.x - me.p.x, E.z - me.p.z) / 34), speak = (r, pull, what) => { if (!ghost) { horde.noise(E.x, E.z, r, pull, what); horde.lure(E.x, E.z, r); } }; let { kind } = E, soft = 0;
    if (kind === 'water') { if (T.fuse) this.live.push({ k, ghost, t: A.fuse, x: E.x, y: E.y, z: E.z }); fx.burst('water', E.x, E.y, E.z, 0, 0, 8, .6); snd.by(E).play('wade', vol * .6); if (!ghost && a.fetch.swims(k)) a.fetch.lies(k, null, E.x, E.y, E.z); return; }
    if (kind === 'dead' && !ghost) { const l = hypot(A.v[0], A.v[2]) || 1; horde.strike(E.q, T.dmg, A.v[0] / l, A.v[2] / l, { knock: T.knock, push: .35 }); a.sim.add('stress', -.01); a.sim.did('toss', 2); }
    if (kind === 'dead') snd.by(E).play('hit', vol * .7);
    if (kind === 'pane') { if (E.W.b) { snd.by(E).play('wood', vol); kind = 'wall'; } else if (!ghost && random() < T.win) { windows.force(E.s); windows.crack(E.s, E.p); soft = 1; } else if (!ghost || T.win < 1) snd.by(E).play('thud', vol * .6); else soft = 1; }
    if (kind === 'car' && !ghost) this.car(E, T, vol); else if (kind === 'car') snd.by(E).play('clang', vol * .6);
    if (T.glass) {
      snd.by(E).play('glass', vol); fx.burst('glass', E.x, E.y + .05, E.z, E.nx * .5, E.nz * .5, 16, .7); if (EMPTY[k] && !T.fire) fx.burst('water', E.x, E.y + .1, E.z, E.nx * .3, E.nz * .3, 7, .4); speak(T.r, T.pull, T.what); if (T.fire && !ghost) this.burn(E.x + E.nx * .4, E.z + E.nz * .4, this.under(E.x + E.nx * .4, E.z + E.nz * .4, E.y, .5), ghost); return;
    }
    if (!A.quiet && !T.fuse) speak(T.r * (A.hop ? .7 : 1), A.hop ? 0 : T.pull, T.what); snd.by(E).play(T.snd, vol * (A.hop ? .55 : 1)); { const v = vol * (A.hop ? .4 : .75), m = a.matter.thing(k); a.matter.say(m && kind === 'dead' ? m + '.' : m, v, E); if (kind !== 'dead' && kind !== 'car') a.matter.of(a.matter.at(E.x - E.nx * .15, E.z - E.nz * .15, E.y, .15) || (kind === 'ground' ? 'soil' : 'stone'), v * .6, E); } if (kind !== 'dead') fx.burst('dust', E.x, E.y + .04, E.z, E.nx * .3, E.nz * .3, 4, .4);
    // through the pane, off the wall, or on along the ground
    const [vx, vy, vz] = A.v, g = this.under(E.x, E.z, E.y, .3), hops = T.hop || 0, on = (x, z, y, o) => { const B = this.start(k, [E.x + E.nx * .06, E.y + .02, E.z + E.nz * .06], [x, y, z], o, A.hop + 1, ghost); B.quiet = 1; B.fuse = A.fuse; };
    if (soft) return on(vx * .35, vz * .35, .6, [E.x + vx * .05, E.z + vz * .05]); if (E.y > g + .25 && A.hop < 4) return on(E.nx * abs(vx) * .22 + E.nx * .3, E.nz * abs(vz) * .22 + E.nz * .3, .3); if (A.hop < hops && hypot(vx, vz) > 1.2) { E.nx = E.nz = 0; return on(vx * .30, vz * .30, min(2, abs(vy) * .28)); } if (T.fuse) { const m = ware(k), b = new THREE.Box3().setFromObject(m); m.position.set(E.x, g + (b.max.x - b.min.x) / 2, E.z); m.rotation.set(PI / 2, A.dir + 1, 0, 'YXZ'); this.scene.add(m); this.live.push({ k, ghost, t: A.fuse, x: E.x, y: g + .05, z: E.z, m }); return; } if (!ghost) this.lie(k, E.x, g, E.z);
  }
  // it stays there and can be picked up again
  lie(k, x, y, z) { const { a } = this, s = a.sim.s; let p = s.piles.find(q => !q.b && hypot(q.x - x, q.z - z) < .7 && abs(q.y - y) < .5); if (!p) { if (s.piles.length > 160) { const i = s.piles.findIndex(q => q.toss && Object.keys(q.o).every(k => THROW[k])); if (i >= 0) s.piles.splice(i, 1); } s.piles.push(p = { x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2), o: {}, toss: 1 }); } p.o[k] = (p.o[k] || 0) + 1; p.new = 1; a.fetch.lies(k, p, p.x, p.y, p.z); a.save(); }
  car(E, T, vol) {
    const { a } = this, { cars, snd, fx, horde } = a, { c } = E, up = E.high && T.win && random() < T.win && c.wreck === undefined && !c.smashed; if (!up) { snd.by(E).play('clang', vol * .8); horde.noise(E.x, E.z, 14, .1, 'a hit car'); return; }
    snd.by(E).play('glass', vol); fx.burst('glass', E.x, E.y, E.z, E.nx * .5, E.nz * .5, 14, .6); horde.noise(E.x, E.z, 20, .25, 'breaking glass'); c.smashed = 1; const tight = cars.shutTight(c), p = cars.places(c).filter(p => p.id === 'door' && !p.i).sort((p, q) => hypot(p.x - E.x, p.z - E.z) - hypot(q.x - E.x, q.z - E.z))[0]; if (p) for (const d of cars.parts(cars.make(c), p)) if (d.glass) d.glass.visible = false; a.panes.adopt(c); if (tight) { cars.rec(c)[0] |= 1; if (random() < .4) { a.yard.alarm = { x: c.x, z: c.z, t: 16, n: 0 }; a.toast('That set the alarm off. They will all go there.', 1); } }
  }
  // whoever threw it says where it burns, so that it burns in the same spot for everybody. T: how long, R: how far across, high: up in a wall, still: without the roar
  burn(x, z, y, ghost, { T = 15, R = 1.7, high = 0, still = 0 } = {}) { const { a } = this, wet = a.bows.rain(x, z, y); [x, y, z] = [x, y, z].map(v => round(v * 100) / 100); a.near(x, z, 40, g => a.snd.by({ x, y, z }).play(still ? 'flare' : 'whoosh', g)); a.shops.flash(this.v2.set(x, y + 1, z)); if (!ghost) a.net.ev({ t: 'fire', e: [x, y, z], T, R, h: high, q: still }, x, z, 170); if (wet > .8) T *= .4; this.fires.push({ x, y, z, t: T, T, R, high, n: 0, f: 0, ghost }); if (this.fires.length > 40) this.fires.shift(); }

  // ---------- every frame ----------
  update(dt, sit) {
    const { a } = this, { me } = a; if (this.on && (me.mode !== 'free' || me.weapon || me.swim || me.dead || a.carry.two || a.builder.on || a.raised())) this.off(1); this.gone = max(0, this.gone - dt); this.w = clamp(this.w + (this.on && !a.panel ? dt / .18 : -dt / .22)); if (this.on && !this.gone && !this.has(this.k) && !a.fetch.brings(this.k)) { const L = this.list(); L.length ? this.k = this.last = L[0] : this.off(); }
    if (this.hold > 0 && (this.hold -= dt) <= 0) { if (this.on && /toss|hurl/.test(me.swingK)) this.release(); } DRAW.hurl = this.spear || me.swing > 0 && me.swingK === 'hurl' ? 1 : 0; this.draw(this.on && this.has(this.k) && !a.panel && !this.gone && !(this.hold > 0)); for (const A of [...this.air]) this.move(A, dt); for (const L of [...this.live]) if ((L.t -= dt) <= 0) { this.live.splice(this.live.indexOf(L), 1); L.m?.removeFromParent(); this.bang(L.k, L.x, L.y, L.z, L.ghost); } this.blaze(dt); this.haze(dt);
  }
  draw(on) {
    const { a, dots, ring } = this, { eyes } = a; if (!on) { dots.visible = ring.visible = false; return; } if (eyes.on || (this.wait -= 1) <= 0 || !this.end) { this.wait = 1; const T = this.T = this.aim(); if (T) { const { me } = a; if (hypot(T.x - me.p.x, T.z - me.p.z) > .4) this.yaw = atan2(T.x - me.p.x, T.z - me.p.z); } else if (!eyes.on) { dots.visible = ring.visible = false; return; } const f = this.from, F = this.fly(f, eyes.on ? this.fling(f, this.k) : this.push(f, T, this.k), 1, [a.me.p.x, a.me.p.z]); this.end = F.end; this.P = F.P; }
    const { P, end } = this, N = P.length, n = min(60, max(4, floor(N / 2))), col = new THREE.Color(end.kind === 'pane' && (end.W.b || !THROW[this.k].win) ? COL.wall : COL[end.kind]), far = eyes.on ? eyes.at : null, slide = (performance.now() / 500) % 1; let m = 0; for (let i = 0; i < n; i++) { const t = (i + slide) / n * (N - 1), j = min(N - 2, floor(t)), k = t - j, p = P[j], q = P[j + 1], x = p[0] + (q[0] - p[0]) * k, y = p[1] + (q[1] - p[1]) * k, z = p[2] + (q[2] - p[2]) * k; let s = .034 + .018 * t / N; if (far) { const d = hypot(x - far.x, y - far.y, z - far.z); if (d < 1.1) continue; s = .006 * d + .004; } dots.setMatrixAt(m++, this.m4.makeScale(s, s, s).setPosition(x, y, z)); } dots.count = m; dots.instanceMatrix.needsUpdate = true; dots.material.color.copy(col); dots.visible = true;
    const d = hypot(end.x - a.me.p.x, end.z - a.me.p.z), r = end.kind === 'dead' ? .45 : clamp(d * this.wild * 1.3, .22, 1.6); ring.visible = true; ring.material.color.copy(col); this.spot.material.color.copy(col); const flat = !end.nx && !end.nz || end.kind === 'dead'; ring.position.set(end.x + end.nx * .05, end.kind === 'dead' ? end.q.g + .06 : end.y + (flat ? .05 : 0), end.z + end.nz * .05); ring.rotation.set(flat ? -PI / 2 : 0, flat ? 0 : atan2(end.nx, end.nz), 0); ring.scale.setScalar(flat ? r : min(r, .5)); this.spot.scale.setScalar(min(1.4, .3 / ring.scale.x));
  }
  move(A, dt) {
    const { a } = this, { P, g } = A; A.t += dt; if (A.fuse && (A.fuse -= dt) <= 0) { g.removeFromParent(); this.air.splice(this.air.indexOf(A), 1); return this.bang(A.k, g.position.x, g.position.y, g.position.z, A.ghost); } const i = A.t / STEP, N = P.length - 1, j = min(N, floor(i)), k = min(1, i - j), p = P[j], q = P[min(N, j + 1)], x = p[0] + (q[0] - p[0]) * k, y = p[1] + (q[1] - p[1]) * k, z = p[2] + (q[2] - p[2]) * k; g.position.set(x, y, z); g.rotation.set(A.t * A.spin, A.dir, 0, 'YXZ'); if (A.k === 'bomb') a.fx.flame(x, y + .1, z, .3);
    // whoever walked into its way in the meantime
    if (!A.hop && !A.ghost && j < N) for (const w of a.horde.foes) { if (w.st === 'dead') continue; const low = w.crawl || LOW.has(w.st); if (hypot(w.x - x, w.z - z) < (low ? .5 : .36) && y > w.g - .1 && y < w.g + (low ? .6 : 1.88)) { A.end = { kind: 'dead', q: w, x, y, z, nx: -sin(A.dir), nz: -cos(A.dir) }; A.P.length = j + 1; break; } } if (j >= A.P.length - 1 || i >= A.P.length - 1) { g.removeFromParent(); this.air.splice(this.air.indexOf(A), 1); this.land(A); }
  }
  // fire on the ground: it burns whoever stands in it, him too
  blaze(dt) {
    const { a } = this, { me, horde, sim } = a, many = max(1, this.fires.length * .5); for (const F of [...this.fires]) { F.t -= dt * (1 + 5 * a.bows.rain(F.x, F.z, F.y)); if (F.t <= 0) { this.fires.splice(this.fires.indexOf(F), 1); continue; } const r = F.R * min(1, (F.T - F.t) * 3 + .3) * min(1, F.t / 3 + .3); if (hypot(F.x - me.p.x, F.z - me.p.z) < 60) F.f += dt * min(85, 24 + 36 * F.R) / many; if (a.bows.rain(F.x, F.z, F.y) > .1 && random() < dt * 9) a.smoke.puff(F.x, F.y + .4, F.z, .2, .1, 1.6); while (F.f > 1) { F.f--; const g = random() * 6.3, d = sqrt(random()) * r; a.fx.flame(F.x + cos(g) * d, F.y + .04, F.z + sin(g) * d, (1.3 + (1 - d / r) * 1.5) * min(1, .35 + F.R * .4)); if (random() < .10) a.smoke.puff(F.x + cos(g) * d, F.y + 1.1, F.z + sin(g) * d, .2, .1, 2.6); } if (hypot(F.x - me.p.x, F.z - me.p.z) < 40) { a.shops.flash(this.v2.set(F.x, F.y + .9, F.z)); a.shops.light.intensity = (15 + random() * 9) * min(1, F.t / 3) * min(1, .3 + F.R * .42); } if ((F.n -= dt) > 0) continue; F.n = .4; const e = me.wheels ? 99 : hypot(F.x - me.p.x, F.z - me.p.z); if (e < 26) a.snd.by(F).play('rustle', .35 * (1 - e / 26)); if (F.high) continue; if (!F.ghost) for (const q of [...horde.foes]) if (q.st !== 'dead' && hypot(q.x - F.x, q.z - F.z) < r + .2 && abs(q.g - F.y) < 1.2) { a.bows.ignite(q, 5); if (F.R > 1) horde.strike(q, 9, 0, 0, { knock: .10, push: 0 }); }
      if (e < r && abs(me.p.y - F.y) < 1 && !me.dead && !me.cab) { sim.hurt(.035 * min(1, .45 + F.R * .35)); sim.add('pain', .06); a.flash(.7); if (!F.told) { F.told = 1; a.snd.play('oof'); a.toast('He is standing in the fire.', 1); } if (sim.s.hp <= 0) a.die(); } }
  }
  // ---------- grenades ----------
  // the thrower's game deals with the dead, everybody's own game with himself
  bang(k, x, y, z, ghost) {
    const { a } = this, { me, horde, sim, fx, snd, windows, view } = a, T = THROW[k], e = hypot(x - me.p.x, z - me.p.z), clear = !me.dead && abs(me.p.y - y) < 2.2 && horde.nav.sees(x, z, me.p.x, me.p.z), vol = max(.1, 1.15 - e / 70), each = (R, f) => { if (!ghost) for (const q of [...horde.foes]) { const dx = q.x - x, dz = q.z - z, d = hypot(dx, dz); if (q.st !== 'dead' && d < R && abs(q.g - y) < 2.2 && horde.nav.sees(x, z, q.x, q.z)) f(q, d, dx / (d || 1), dz / (d || 1)); } }; if (!ghost) { horde.noise(x, z, T.r, T.pull, T.what); horde.lure(x, z, T.r); }
    if (k === 'smoke') { snd.by({ x, y, z }).play('swish', min(1, vol)); snd.by({ x, y, z }).play('rustle', min(1, vol)); this.fog.push(this.cloud(x, y, z)); return; } snd.by({ x, y, z }).play('boom', min(1, vol)); if (k === 'gren') snd.by({ x, y, z }).play('crash', min(1, vol) * .7); a.shops.flash(this.v2.set(x, y + 1, z)); if (!a.calm && e < 30) view.sh = max(view.sh || 0, .5 * (1 - e / 30));
    if (k === 'stun') { for (let i = 0; i < 6; i++) a.smoke.puff(x, y + .3, z, bell() * .8, bell() * .8, 2.4); each(8, (q, d) => { horde.stun(q, 9 - d * .5); if (!ghost) sim.did('toss', 1); }); if (clear && e < 7) { this.white(1 - e / 9); sim.add('stress', .10 * (1 - e / 8)); sim.add('pain', .04); if (e < 3) a.toast('Too close. His ears are ringing.', 1); } return; }
    fx.burst('dust', x, y + .1, z, 0, 0, 22, 2.6); fx.burst('metal', x, y + .2, z, 0, 0, 12, 3); for (let i = 0; i < 16; i++) fx.flame(x + bell() * .9, y + random() * .9, z + bell() * .9, 2.6 + random() * 1.6); for (let i = 0; i < 14; i++) a.smoke.puff(x + bell() * .8, y + .4 + random() * .8, z + bell() * .8, bell() * 1.6, bell() * 1.6, 3); if (hypot(x - me.p.x, z - me.p.z) < 60) fx.stain(x, z, 1.8, y);
    each(6.5, (q, d, dx, dz) => { horde.strike(q, d < 2.6 ? 400 : 190 * (1 - d / 7.2), dx, dz, { knock: 1 - d / 12, push: 3.4 * (1 - d / 7.5), leg: .5, at: [0, 1, 2, 2, 3][random() * 5 | 0], boom: clamp(1.15 - d / 3.6) }); sim.did('toss', 2); }); if (!ghost) for (const c of a.city.around(x, z, 12)) for (const q0 of c.shops) { if (hypot((q0.mx ?? q0.x) - x, (q0.mz ?? q0.z) - z) > 9 + (q0.mr ?? q0.w) || !(q0.open || q0.k === 'home')) continue; const s = a.shops.in?.base === q0 ? a.shops.in : q0; for (const p of windows.of(s)) { const [wx, wz] = wallAt(s, p, p.u, 0); if (hypot(wx - x, wz - z) < 7.5 && abs(s.y + p.lo - y) < 2.4) windows.crack(s, p, 1); } }
    if (clear && e < 6.5) { const d = (e < 2 ? 1.1 : .85 * (1 - e / 6.8)) * (1 - .55 * a.fight.guard('chest')); sim.hurt(d); sim.add('pain', d * .5); sim.add('stress', .15); a.flash(1); snd.play('oof'); if (d > .25 && sim.s.hp > 0) sim.wound('cut', ['left forearm', 'right forearm', 'shin', 'calf'][random() * 4 | 0]); if (sim.s.hp <= 0) a.die(); }
  }
  // everything goes white for a moment
  white(k) { if (!this.sheet) { this.sheet = document.createElement('div'); this.sheet.style.cssText = 'position:fixed;inset:0;background:#fff;pointer-events:none;opacity:0;z-index:4'; document.body.append(this.sheet); } const s = this.sheet.style; s.transition = 'none'; s.opacity = clamp(k) * (this.a.calm ? .45 : .96); void this.sheet.offsetWidth; s.transition = 'opacity 2.6s ease-out'; s.opacity = 0; }
  // smoke that lies there for a while: nobody sees through it
  cloud(x, y, z) {
    if (!this.puffs) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(214,212,204,.95)'); r.addColorStop(.55, 'rgba(204,202,194,.55)'); r.addColorStop(1, 'rgba(200,198,190,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); this.puffs = new THREE.CanvasTexture(c); }
    const g = new THREE.Group(), L = Array.from({ length: 26 }, (_, i) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.puffs, transparent: true, depthWrite: false, opacity: 0, rotation: random() * 6.3 })), w = i * 2.4, d = sqrt((i + .5) / 26); g.add(m); return { m, x: sin(w) * d, z: cos(w) * d, y: random(), s: 1.6 + random() * 1.3, r: bell() * .12, p: random() * 6 }; }); g.position.set(x, y, z); this.scene.add(g); return { x, y, z, t: 0, r: 0, g, L };
  }
  haze(dt) { const F = this.fog; if (!F.length) return; const lit = .14 + .52 * (1 - clamp(this.a.horde.dark || 0)); for (const c of [...F]) { c.t += dt; if (c.t > 70) { c.g.removeFromParent(); for (const q of c.L) q.m.material.dispose(); F.splice(F.indexOf(c), 1); continue; } const k = min(1, c.t / 6), out = clamp((70 - c.t) / 14); c.r = 4.2 * (1 - (1 - k) ** 2) * (.6 + .4 * out); for (const q of c.L) { const R = c.r * .82; q.m.position.set(q.x * R + sin(c.t * .3 + q.p) * .2, .5 + q.y * (.6 + 1.7 * k) + sin(c.t * .4 + q.p) * .12, q.z * R + cos(c.t * .26 + q.p) * .2); q.m.scale.setScalar(q.s * (.5 + .8 * k)); q.m.material.rotation += q.r * dt; q.m.material.opacity = .5 * min(1, c.t / 1.2) * out; q.m.material.color.setScalar(lit); } } }
  // smoke between two places
  hazy(x, z, X, Z) { for (const c of this.fog) { if (c.r < 1 || c.t > 64) continue; const dx = X - x, dz = Z - z, l = dx * dx + dz * dz || 1e-6, t = clamp(((c.x - x) * dx + (c.z - z) * dz) / l); if (hypot(x + dx * t - c.x, z + dz * t - c.z) < c.r * .8) return 1; } return 0; }
  reset() { for (const L of this.live) L.m?.removeFromParent(); for (const c of this.fog) c.g.removeFromParent(); this.live = []; this.fog = []; for (const A of this.air) A.g.removeFromParent(); this.air = []; this.fires = []; this.on = 0; this.w = 0; }
}
