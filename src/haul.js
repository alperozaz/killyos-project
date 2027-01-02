// Motorcycles taken along: rolled up a pair of planks, or lifted with a friend, onto the bed of a pickup or a truck or into a van.
// Once up there they stay up there, wherever the driver goes. Nothing needs tying down.
import * as THREE from 'three';
import { body } from './cars.js';
import { ride } from './rides.js';
const { sin, cos, min, max, abs, hypot, atan2, PI } = Math, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t), wrap = a => atan2(sin(a), cos(a)), r2 = v => Math.round(v * 100) / 100;
export const HOLDS = { truck: 2, van: 1, pickup: 1 }, WIDE = .74, MID = 2;
const RAMP = 1.75, WORD = { truck: 'onto the truck', van: 'into the van', pickup: 'onto the pickup' };
export class Haul {
  constructor(a) { this.a = a; this.ramps = new Map(); this.seen = new Map(); this.busy = -1; this.car = null; this.v = new THREE.Vector3(); }
  get s() { return this.a.sim.s; }
  under(i) { const id = this.s.bikes[i]?.up; return id ? this.a.drive.list.find(c => c.id === id) || null : null; }
  on(c) { const L = []; if (HOLDS[c.k] && c.id) this.s.bikes.forEach((r, i) => { if (r.up === c.id) L.push(i); }); return L.sort((p, q) => (this.s.bikes[p].nth || 0) - (this.s.bikes[q].nth || 0)); }
  // how much of the width of the bed they stand on
  taken(c) { return this.width(this.on(c)); }
  // a quad stands in the middle and wants the bed to itself
  four(i) { return !!ride(this.s.bikes[i]?.model).four; }
  width(L) { return L.some(i => this.four(i)) ? 1.5 : L.length * WIDE; }
  // where the nth one stands: against her right side, front wheel to the front
  spot(c, n) { const K = body(c.k), T = K.bed || K.tub, back = c.k === 'pickup' ? .02 : c.k === 'van' ? .55 : .75; return [n === MID ? 0 : -T[2] * .9 + WIDE * (n + .5), T[3] + .015, max(T[1] + 1.04 - back * .4, T[0] - 1.12 - (c.k === 'van' ? .35 : 0))]; }
  world(c, x, y, z) { const L = this.a.cars.live.get(c.id); if (L) return L.g.localToWorld(this.v.set(x, y, z)).toArray(); const [X, Z] = this.a.cars.world(c, x, z); return [X, c.y + y - z * sin(c.tip || 0), Z]; }
  // carried along, once a frame, on every screen for itself
  update(dt) { this.s.bikes.forEach((r, i) => { if (i === this.busy) return; if (r.mv || this.seen.has(i)) this.watch(r, i, dt); if (!r.up || r.mv) return; const c = this.under(i), q = this.a.bs[i]; if (!c || !q) return; const [x, y, z] = this.world(c, ...this.spot(c, r.nth || 0)); Object.assign(q, { x, y, z, yaw: c.yaw, tip: c.tip || 0, v: 0, steer: .12 }); }); }
  // ---------- up and down ----------
  hand() { const { me, net } = this.a; return (net.mates || []).find(p => p.on && !p.card.seat && !p.card.bed && hypot(p.x - me.p.x, p.z - me.p.z) < 4.5); }
  planks(c) { const { sim, cars } = this.a, b = this.s.box[cars.key(c, { id: 'boot' })]; return sim.n('plank') + (b?.i.plank || 0) + this.s.piles.reduce((n, p) => n + (hypot(p.x - c.x, p.z - c.z) < 8 ? p.o.plank || 0 : 0), 0); }
  help(c) { const p = this.hand(); return this.planks(c) >= 2 ? 'Two planks for a ramp' : p ? `${p.name} takes the other end` : ''; }
  // why not, or nothing
  no(c, i) { const { keys_: K, bs } = this.a; if (K.shut(c) || K.shut(bs[i])) return 'Locked';
    const { a } = this, q = a.bs[i], L = this.on(c); if (!this.help(c)) return 'Needs two planks for a ramp, or a friend beside him'; if (c.by || abs(c.v) > .1) return 'She is being driven'; if (q.by) return 'Somebody is on it'; if (q.on) return 'Kill the engine first'; if (this.s.lug) return 'His hands are full'; if (this.s.bikes[i].up) return 'She is up already'; if (L.length >= HOLDS[c.k] || L.length && (this.four(i) || this.four(L[0]))) return 'No room for another'; const [r, w] = ['frontWheel', 'rearWheel'].map(k => this.s.bikes[i].cond[k]); if (r < 0 || w < 0) return 'She does not roll without a wheel';
    const box = a.cars.big(this.s.box[a.cars.key(c, { id: 'boot' })]); return a.cars.bay(c, box, null, this.width([...L, i])).list.length < box.length ? 'Too much lying in there' : '';
  }
  tail(c, d = 0) { const K = body(c.k), z = (K.bed || K.tub)[1]; return this.a.cars.world(c, 0, z - d); }
  // the ones that stand within reach of the tail, and the vehicles within reach of one of them
  near(c) { const [x, z] = this.tail(c, 1.5); return this.a.bs.flatMap((q, i) => !this.s.bikes[i].up && hypot(q.x - x, q.z - z) < 5 && abs(q.y - c.y) < 1.5 ? [i] : []); }
  about(i) { const q = this.a.bs[i]; return this.a.drive.list.concat(this.street(q)).filter(c => HOLDS[c.k] && !c.by && hypot(...this.tail(c, 1.5).map((v, j) => v - [q.x, q.z][j])) < 5 && abs(q.y - c.y) < 1.5); }
  street(q) { const L = []; this.a.cars.near(9, c => { if (!c.auto && c.wreck === undefined) L.push(c); }); return L; }
  // ---------- the way up: to the foot of the ramp, up it, along the bed. Every screen draws the same way for itself from what the record says ----------
  lay(i, w) { this.ramps.get(i)?.removeFromParent(); this.ramps.delete(i); if (!w?.plank) return; const { base: a, lip: b } = w, m = this.wood ??= new THREE.MeshLambertMaterial({ color: 0x9a7a4e }), g = new THREE.Group(), d = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); for (const x of w.n === MID ? [-.44, .44] : [-.11, .11]) { const k = new THREE.Mesh(new THREE.BoxGeometry(.19, .035, d + .1), m); k.position.x = x; k.castShadow = k.receiveShadow = true; g.add(k); } g.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); g.lookAt(...b); this.a.scene.add(g); this.ramps.set(i, g); }
  way(c, n, from, plank) { const { cars, city } = this.a, T = body(c.k).bed || body(c.k).tub, S = this.spot(c, n), l = T[1] - RAMP, foot = cars.world(c, S[0], l - .75), q = cars.world(c, S[0], l), lip = this.world(c, S[0], S[1], T[1]); return { c, n, S, T, l, foot, from: from || [...foot, c.yaw], plank, base: [q[0], city.floor(...q, c.y + .4) + .02, q[1]], lip: [lip[0], lip[1] + .01, lip[2]] }; }
  put(q, { c, S, T, l, foot, from, base, lip }, t) {
    const { city, cars } = this.a; let x, y, z, yaw = c.yaw, tip = 0; if (t < .3) { const k = ease(t / .3); x = lerp(from[0], foot[0], k); z = lerp(from[1], foot[1], k); yaw = from[2] + wrap(c.yaw - from[2]) * k; y = city.floor(x, z, c.y + .5); } else { const w = lerp(l - .75, S[2], ease((t - .3) / .7)), h = v => lerp(base[1] - .02, lip[1] - .01, clamp((v - l) / RAMP)), f = h(w + .74), g = h(w - .74); [x, z] = cars.world(c, S[0], w); y = (f + g) / 2; tip = -atan2(f - g, 1.48); }
    Object.assign(q, { x, y, z, yaw, tip, v: 0 });
  }
  // somebody else is at it: mv = vehicle, place, which way, seconds it takes, planks or not
  watch(r, i, dt) {
    const q = this.a.bs[i], m = r.mv; let w = this.seen.get(i); if (!m) { if (w) { this.seen.delete(i); this.lay(i); } return; } const c = this.a.drive.list.find(c => c.id === m[0]); if (!c || !q) return;
    if (!w) { this.seen.set(i, w = { t: 0, w: this.way(c, m[1], m[2] > 0 ? [q.x, q.z, q.yaw] : 0, m[4]) }); this.lay(i, w.w); } w.t += dt; for (const d of this.a.cars.live.get(c.id)?.back || []) d.to = 1; const t = min(1, w.t / m[3]); this.put(q, w.w, m[2] > 0 ? t : 1 - t);
    if (w.t > m[3] + 6) { delete r.mv; if (r.pos) [q.x, q.z, q.yaw, q.y = q.y] = r.pos; q.tip = 0; }
  }
  move(c, i, dir) {
    const { a } = this, { me, city, toast, snd, sim } = a, q = a.bs[i], r = this.s.bikes[i], key = 'v|bike' + i, plank = this.planks(c) >= 2; if (dir < 0) { const no = !plank && !this.hand() ? 'It takes two planks for a ramp, or a friend, to get her down.' : c.by || abs(c.v) > .1 ? 'Not while she is being driven.' : this.s.lug ? 'His hands are full.' : ''; if (no) return toast(no, 1); }
    if (!c.auto) a.drive.take(c); /* a motorcycle he walks beside, a quad he pushes from behind */ const wide = this.four(i), X0 = wide ? 0 : .62, Z0 = wide ? -1.35 : -.25, n = dir > 0 ? this.four(i) ? MID : [0, 1].find(k => !this.on(c).some(j => (this.s.bikes[j].nth || 0) === k)) : r.nth || 0, T = body(c.k).bed || body(c.k).tub, S = this.spot(c, n), foot = a.cars.world(c, S[0], T[1] - RAMP - .75), free = a.cars.world(c, S[0], T[1] - RAMP - 1.35); if (!city.free(...foot, .3, 1)) return toast('No room behind her for a ramp.', 1);
    const side = q => { const z = Z0, x = X0; return [q.x + x * cos(q.yaw) + z * sin(q.yaw), q.z - x * sin(q.yaw) + z * cos(q.yaw)]; }, st = dir > 0 ? [...side(q), q.yaw] : [...a.cars.world(c, S[0] + (wide ? 0 : .7), T[1] - .5), c.yaw];
    a.closePanel(); a.go(st, () => a.claim(key, () => {
      if (r.mv || dir > 0 && (r.up || c.by) || dir < 0 && !r.up) return a.net.drop(key), a.free(); for (const d of a.cars.make(c).back) d.to = 1; this.car = c; snd.play('boot'); const w = this.way(c, n, dir > 0 ? [q.x, q.z, q.yaw] : 0, plank), dur = (plank ? 6.5 : 5) / (1 + sim.skill('strong') * .3); this.lay(i, w); this.busy = i; r.mv = [c.id, n, dir, r2(dur), plank ? 1 : 0]; let mark = 0, done = 0;
      const out = () => { this.lay(i); this.busy = -1; this.car = null; delete r.mv; a.net.drop(key); if (!done && dir > 0) Object.assign(q, { y: city.floor(q.x, q.z, c.y + .5), tip: 0 }); }, step = t => { this.put(q, w, t); const { x, y, z, yaw } = q; me.p.x = x + X0 * cos(yaw) + Z0 * sin(yaw); me.p.z = z - X0 * sin(yaw) + Z0 * cos(yaw); const d = (me.p.x - c.x) * sin(c.yaw) + (me.p.z - c.z) * cos(c.yaw) - w.l; me.p.y = wide && d > 0 ? lerp(w.base[1], w.lip[1], clamp(d / RAMP)) : wide || t < .45 ? city.floor(me.p.x, me.p.z, c.y + .3) : y - .02 * t; me.yaw = yaw; };
      a.perform('push', { dur, kind: 'work', skill: 'strong', bar: dir > 0 ? 'Rolling her up' : 'Rolling her down', off: out, tick: t => { step(dir > 0 ? t : 1 - t); sim.exert(.0009); if (t > mark) { mark += .22; snd.play(mark < .4 ? 'ratchet' : 'wood', .4); } }, end: () => {
        done = 1; if (dir > 0) { step(1); r.up = c.id; r.nth = n; } else { delete r.up; delete r.nth; } a.free(); if (dir > 0) { const e = a.cars.world(c, S[0], T[1] - .6); me.p.set(e[0], city.floor(e[0], e[1], c.y + .3), e[1]); toast(`The ${q.n.replace(/^the /i, '')} is up. She rides along from here.`); } else { const [X, Z] = city.free(...free, .3, 1) ? free : foot; Object.assign(q, { x: X, z: Z, y: city.floor(X, Z, c.y + .4), yaw: c.yaw, tip: 0 }); const [x, z] = side(q); me.p.set(x, city.floor(x, z, q.y + .4), z); toast('Down on her own wheels.'); } me.v = 0; sim.did('strong', 6); a.horde.noise(q.x, q.z, 8, 0, 'planks'); snd.play('set'); a.save();
      } });
    }, 'Somebody is at it already.'), { ghost: 1 });
  }
  // rows in the lists: at the tail of a vehicle, and at a motorcycle
  tailRows(c, add) { if (!HOLDS[c.k] || c.wreck !== undefined) return; const N = i => this.a.bs[i].n.replace(/^the /i, ''); for (const i of this.near(c).slice(0, 2)) add(`Load the ${N(i)}`, () => this.move(c, i, 1), { sub: this.help(c), no: this.no(c, i) }); for (const i of this.on(c)) add(`Roll the ${N(i)} down`, () => this.move(c, i, -1), { sub: this.help(c), no: this.help(c) ? '' : 'Needs two planks for a ramp, or a friend beside him' }); }
  bikeRows(i, add) { const c = this.under(i); if (c) return add('Roll her down', () => this.move(c, i, -1), { sub: this.help(c), no: c.by ? 'She is being driven' : this.help(c) ? '' : 'Needs two planks for a ramp, or a friend beside him' }); for (const q of this.about(i).slice(0, 2)) add(`Load her ${WORD[q.k]}`, () => this.move(q, i, 1), { sub: this.help(q), no: this.no(q, i) }); }
}
