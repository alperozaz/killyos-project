// Cars left in the street: which door, the glass or the crowbar, what is on the seats and in the boot, and the fuel in the tank.
import * as THREE from 'three';
import { BODY, hung } from './coachwork.js';
import { carLoot, boot, WEAPONS, LUGS } from './sim.js';
import { CLASS, spare } from './spares.js';
import { MADE } from './armoury.js';
import { ware, layout } from './wares.js';
import { sorted, told } from './loot.js';
import { PEER, LIFT } from './anims.js';
const { sin, cos, abs, min, max, hypot, PI, random, floor } = Math, NAME = { sedan: 'car', hatch: 'car', taxi: 'taxi', van: 'van', truck: 'truck', bus: 'bus', suv: '4x4', pickup: 'pickup' }, body = k => BODY[k === 'taxi' ? 'sedan' : k], BACK = { van: 'the back doors', truck: 'the tailgate', pickup: 'the tailgate' }, OPEN = new Set(['truck', 'pickup']), INTO = { van: 'in the back of the van', truck: 'on the truck bed', pickup: 'in the bed of the pickup' }, one = new THREE.Color(), cap = s => s.replace(/^./, c => c.toUpperCase());
const locked = c => { const v = sin(c.x * 12.99 + c.z * 78.23) * 43758.5; return c.k !== 'truck' && v - floor(v) < .42; };
export { NAME as CALLED, body };
// ---------- jerrycans, crates and tyres in the boot ----------
// how wide and how long each one stands, and how much height and length there is to load
const FOOT = { jerry: [.19, .35], water: [.19, .31], crate: [.52, .41], tyre: [.62, .62], wheel: [.62, .62], mwheel: [.65, .65], batt: [.19, .28], rad: [.60, .12], gasb: [.32, .32], ...Object.fromEntries(Object.entries(MADE).map(([k, K]) => [k, [K.w, K.d]])) }, HIGH = { hatch: .60, suv: .75, van: 1.35, pickup: .80, truck: 1.05 }, LONG = { van: 2.3, pickup: 1.75, truck: 3.0 };
// packed as they would really go in, the big ones first: { t, x, z: the middle of it, y, a, b, h, r: turned }. x runs across from the left, z from where loading begins. What finds no room is left out
export function pack(l, w, d, H) {
  const out = [], e = 1e-6, big = t => FOOT[t.k][0] * FOOT[t.k][1]; for (const t of [...l].sort((p, q) => big(q) - big(p))) {
    const [A, B] = FOOT[t.k], h = LUGS[t.k].h; let hit = null; if (LUGS[t.k].two) for (const o of out) if (o.t.k === t.k) { const y = max(...out.filter(q => q.x === o.x && q.z === o.z).map(q => q.y + q.h)); if (y + h <= H + e) { hit = { x: o.x, z: o.z, y, r: o.r }; break; } }
    const X = [0, ...out.map(o => o.x + o.a / 2)].sort((p, q) => p - q), Z = [0, ...out.map(o => o.z + o.b / 2)].sort((p, q) => p - q); for (const r of A === B ? [0] : [0, 1]) { const a = r ? B : A, b = r ? A : B; for (const z of Z) { if (hit || z + b > d + e) break; for (const x of X) if (x + a <= w + e && !out.some(o => x < o.x + o.a / 2 - e && x + a > o.x - o.a / 2 + e && z < o.z + o.b / 2 - e && z + b > o.z - o.b / 2 + e)) { hit = { x: x + a / 2, z: z + b / 2, y: 0, r }; break; } } }
    if (hit) out.push({ t, h, a: hit.r ? B : A, b: hit.r ? A : B, ...hit });
  } return out;
}
const BLOCK = new THREE.BoxGeometry(.26, 1, .20).translate(0, .5, 0), BLOCKM = new THREE.MeshLambertMaterial({ color: 0x6b4a2c });
export class Cars {
  constructor(a) { this.a = a; this.live = new Map(); this.wrecks = a.world.wrecks.map(([x, z, yaw], i) => ({ id: 'w' + i, wreck: i, k: 'sedan', x, z, yaw, y: -.10, len: 2, col: [.20, .085, .045] })); }
  get s() { return this.a.sim.s; }
  rec(c) { return this.s.loot['c' + c.id] ??= [0, 0]; }
  // how much is in the tank, once he has had a look
  fuel(c) { return c.wreck !== undefined ? this.s.wrecks[c.wreck]?.[2] || 0 : this.s.loot['c' + c.id]?.[2] || 0; }
  world(c, x, z) { const s = sin(c.yaw), o = cos(c.yaw); return [c.x + x * o + z * s, c.z - x * s + z * o]; }
  // every place on a car where something can be done: where it is and where he stands for it
  places(c, flap) {
    const K = body(c.k), W = K.w, L = [], z2 = (K.bed ? K.bed[1] : K.S.at(-2)[0]), add = (id, x, z, sx, sz, yaw, o) => { const [px, pz] = this.world(c, x, z), [ax, az] = this.world(c, sx, sz); L.push({ id, x: px, z: pz, stand: [ax, az, c.yaw + yaw], ...o }); };
    if (c.wreck === undefined) for (const s of [1, -1]) { K.doors.forEach(([a, b], i) => { const m = (a + b) / 2 - .05; add('door', s * W, m, s * (W + .36), m - .08, -s * PI / 2, { s, i, y: K.belt * .8 }); }); } if (flap || this.fuel(c) > .05) for (const s of [1, -1]) { const m = K.axle[1] - (K.bed ? -1.1 : .1); add('flap', s * W, m, s * (W + .42), m, -s * PI / 2, { s, y: c.wreck === undefined ? K.belt * .8 : .7 }); }
    if (c.k !== 'bus') add('boot', 0, z2, 0, z2 - .40, 0, { y: K.tub ? K.tub[3] + .25 : 1.3 }); return L;
  }
  near(r, f) { const { me, world, drive } = this.a, { x, z } = me.p; for (const c of drive.list) if (abs(c.x - x) < r + 6 && abs(c.z - z) < r + 6) f(c); for (const q of world.city.around(x, z, r + 3)) for (const c of q.cars || []) if (abs(c.x - x) < r + 6 && abs(c.z - z) < r + 6) f(c); for (const c of this.wrecks) if (abs(c.x - x) < r + 4 && abs(c.z - z) < r + 4) f(c); }
  shutTight(c) { return locked(c) && !(this.rec2(c) & 1); }
  rec2(c) { return this.s.loot['c' + c.id]?.[0] || 0; }
  label(c, p) {
    if (c.by) return `Get in beside ${this.a.net.called(c.by)}`;
    const n = NAME[c.k], r = this.s.loot['c' + c.id], done = r?.[1] || 0; if (p.id === 'hood') return this.a.drive.seen(c) ? `Under the bonnet: ${this.a.drive.state(c)}` : `Look under the bonnet of the ${n}`; if (this.rideable(c, p)) return `Get in the ${n}`; if (p.id === 'flap') return `Siphon the ${c.wreck !== undefined ? 'wreck' : n} (about ${this.fuel(c).toFixed(1)} L)`; const kept = this.s.box['c' + c.id + (p.id === 'boot' ? 'b' : 'd')];
    if (c.wreck !== undefined) return this.s.box[c.id] || this.a.yard.left(c.wreck) ? 'Open the boot of the wreck' : 'The wreck is stripped bare'; const crow = this.a.sim.worn('crowbar'), e = kept ? '' : done & (p.id === 'boot' ? 2 : 1) ? ', empty' : '';
    if (p.id === 'door') return this.shutTight(c) ? crow ? `Pry the ${n} open` : `Smash the ${n}'s window` : `Open the ${n} door${e}`; if (OPEN.has(c.k)) return `Drop the tailgate${e}`; const w = BACK[c.k] || 'the boot'; return !this.shutTight(c) || this.rec2(c) & 2 ? `Open ${w}${e}` : crow ? `Pry ${w} open` : `${w === 'the boot' ? 'The boot is' : 'The back doors are'} locked. Get in at the front, or bring a crowbar`;
  }
  // a front door he has been through already: from now on it is there to get in by
  rideable(c, p) { return p.id === 'door' && !p.i && c.wreck === undefined && !this.shutTight(c) && (!!c.auto || this.known(c, p) !== undefined); }
  // ---------- for the list of choices ----------
  title(c, p) { const n = NAME[c.k]; if (p.id === 'hood') return cap(`${n}, under the bonnet`); return cap(c.wreck !== undefined ? 'boot of the wreck' : p.id === 'door' ? `${n}, ${p.i ? 'back' : 'front'} door` : `${n}, ${{ van: 'back doors', truck: 'tailgate', pickup: 'tailgate' }[c.k] || 'boot'}`); }
  isOpen(c, p) { const L = this.live.get(c.id); return !!L && this.parts(L, p).some(d => d.to); }
  close(c, p) { const L = this.live.get(c.id); if (L) for (const d of this.parts(L, p)) d.to = 0; }
  // how much is known to be in there, 0 for nothing, nothing at all when he has not looked
  known(c, p) { const b = this.s.box[this.key(c, p)]; return b ? Object.keys(b.i).length + b.w.length : (this.s.loot['c' + c.id]?.[1] || 0) & (p.id === 'boot' ? 2 : 1) ? 0 : undefined; }
  key(c, p) { return c.wreck !== undefined ? c.id : 'c' + c.id + (p.id === 'boot' ? 'b' : 'd'); }
  // litres in the tank, or null when nobody has dipped it
  tank(c) { return c.wreck !== undefined ? this.fuel(c) : this.s.loot['c' + c.id]?.[2] ?? null; }
  // the filler cap, and the side of the car he is on
  // a car between him and where he is going: the corner to walk round first
  round(x, z, X, Z) {
    let best = null; this.near(5, c => { const K = body(c.k), s = sin(c.yaw), o = cos(c.yaw), L = (x, z) => { const a = x - c.x, b = z - c.z; return [a * o - b * s, a * s + b * o]; }, w = K.w + .2, f = K.S[0][0] + .2, b = (K.bed ? K.bed[1] : K.S.at(-1)[0]) - .2, P = L(x, z), Q = L(X, Z);
      const cut = (p, q) => { let t0 = 0, t1 = 1; for (const [i, lo, hi] of [[0, -w, w], [1, b, f]]) { const d = q[i] - p[i]; if (abs(d) < 1e-6) { if (p[i] <= lo || p[i] >= hi) return 0; continue; } let u = (lo - p[i]) / d, v = (hi - p[i]) / d; if (u > v) [u, v] = [v, u]; t0 = max(t0, u); t1 = min(t1, v); } return t1 - t0 > .02; }; if (!cut(P, Q)) return;
      const g = .3, C = [[w + g, f + g], [-w - g, f + g], [-w - g, b - g], [w + g, b - g]], D = (p, q) => hypot(p[0] - q[0], p[1] - q[1]); let m = 1e9, u = null; for (const i of C) { if (cut(P, i) || D(P, i) < .12) continue; if (!cut(i, Q)) { const d = D(P, i) + D(i, Q); if (d < m) { m = d; u = i; } } for (const j of C) { if (j === i || cut(i, j) || cut(j, Q)) continue; const d = D(P, i) + D(i, j) + D(j, Q); if (d < m) { m = d; u = i; } } } if (u) best = this.world(c, u[0], u[1]); }); return best;
  }
  cap(c) { const { x, z } = this.a.me.p; return this.places(c, 1).filter(p => p.id === 'flap').sort((p, q) => hypot(p.x - x, p.z - z) - hypot(q.x - x, q.z - z))[0]; }
  roll(c) { return this.rec(c)[2] ??= random() < .45 ? +(1 + random() * (c.k === 'truck' || c.k === 'bus' ? 9 : c.k === 'suv' || c.k === 'pickup' ? 6 : 4)).toFixed(1) : 0; }
  dip(c) { const { a } = this, p = this.cap(c); a.go(p.stand, () => a.perform('standwork', { dur: 1.3, kind: 'work', hush: 1, bar: 'Checking the tank', end: () => { a.free(); const l = this.roll(c); a.toast(l ? `About ${l.toFixed(1)} litres in there.${a.carry.can(c.x, c.z, 5) ? '' : ' Bring a jerrycan.'}` : 'The tank is dry.'); a.save(); } })); }
  // with a hand on the glass. What he sees there is what he will find
  peek(c, p) { const { a } = this; a.go(p.stand, () => { PEER.y = 1.05; PEER.z = .5; PEER.low = 0; a.perform('peer', { dur: 1.3, kind: 'work', hush: 1, bar: 'Looking in', end: () => { a.free(); const b = this.known(c, p) === 0 ? null : this.stuff(c, p), t = b && told(b.i, b.w); if (b) { this.make(c); this.fill(c); } a.toast(t ? `On the seats: ${t}.` : 'Nothing on the seats.'); a.save(); } }); }); }
  spot(put) { const { x, z } = this.a.me.p; this.near(3, c => { for (const p of this.places(c)) { const d = min(hypot(p.x - x, p.z - z), hypot(p.stand[0] - x, p.stand[1] - z) + .1); if (d < .92) put(max(.12, d * .7), { id: 'car', c, p, label: this.label(c, p) }); } if (c.wreck === undefined) { const p = this.a.drive.hood(c), d = min(hypot(p.x - x, p.z - z), hypot(p.stand[0] - x, p.stand[1] - z) + .1); if (d < .92) put(max(.3, d * .7 + .15), { id: 'car', c, p, label: this.label(c, p) }); } }); }
  // ---------- doing it ----------
  // how: smash or pry, when he has been told which
  use({ c, p, how }) {
    if (c.by) return this.a.hop({ k: 'auto', i: c.id }, c);
    const { a } = this, { me, sim, toast, snd, horde, fx } = a, n = NAME[c.k], wreck = c.wreck !== undefined; if (p.id === 'hood') return a.drive.seen(c) ? this.hoodUp(c) ? a.list({ id: 'car', c, p }) : a.go(p.stand, () => { this.lift(c); a.free(); a.list({ id: 'car', c, p }); }) : a.drive.check(c); if (how === 'in' || !how && this.rideable(c, p)) return a.drive.enter(c, p); if (p.id === 'flap') { const r = wreck ? this.s.wrecks[c.wreck] : this.rec(c); return a.yard.siphon(p.x, p.z, r[2], l => { r[2] = l < .05 ? 0 : l; }, wreck ? 8 : 7, p.stand); }
    if (wreck && !this.s.box[c.id] && !a.yard.left(c.wreck)) return toast('Nothing left. Someone might leave more in a few days.'); const back = p.id === 'boot', shut = !wreck && !(back && OPEN.has(c.k)) && this.shutTight(c) && !(back && this.rec2(c) & 2), crow = how !== 'smash' && sim.worn('crowbar'); if (shut && back && !crow) return toast(`${c.k === 'van' ? 'The back doors are' : 'The boot is'} locked. Get in at the front and pull the release, or pry it with a crowbar.`, 1);
    // on the side of the door he is closest to, out of its way as it swings
    a.go(p.stand, () => {
      const L = this.make(c), swing = () => { for (const d of this.parts(L, p)) d.to = 1; snd.play(back ? 'boot' : 'door'); horde.noise(p.x, p.z, 5, 0, 'car door'); this.inside(c, p); }; if (!shut) return swing();
      if (crow) return a.perform('standwork', { dur: 2.6 / sim.rate('pry'), skill: 'pry', kind: 'work', bar: `Crowbar: prying the ${back ? 'boot' : 'door'}`, end: () => { this.rec(c)[0] |= back ? 2 : 1; a.fight.wear(.004, 'crowbar'); horde.noise(p.x, p.z, 10 * (1 - .4 * sim.skill('pry')), .05, 'crowbar'); sim.did('pry', 2); snd.play('clank'); swing(); } });
      a.perform('standwork', { dur: .75, kind: 'work', bar: 'Smashing the window', end: () => { this.rec(c)[0] |= 1; snd.play('glass'); horde.noise(p.x, p.z, 20, .35, 'glass'); fx.burst('glass', p.x, c.y + 1.05, p.z, 0, 0, 14, .6); for (const d of this.parts(L, p)) if (d.glass) d.glass.visible = false; if (random() < .22) { a.yard.alarm = { x: c.x, z: c.z, t: 13, n: 0 }; toast('The alarm still works. Get away from here.', 1); } swing(); } });
    });
  }
  parts(L, p) { return p.id === 'boot' ? L.back : L.doors.filter(d => d.s === p.s && d.i === p.i); }
  // what is in the front or in the boot of a car on the street, settled the first time anyone looks
  stuff(c, p) { const { a, s } = this, back = p.id === 'boot', r = this.rec(c), first = !a.sim.owns('crowbar') && !Object.keys(s.loot).some(k => k[0] === 'c' && s.loot[k][1]) && !Object.keys(s.box).some(k => k.endsWith('b') && s.box[k].w.some(i => i.k === 'crowbar')); const b = s.box[this.key(c, p)]; if (b) return b; const n = s.box[this.key(c, p)] = sorted({ ...carLoot(c.k, back), ...(first && back ? { crowbar: 1 } : 0) }); if (back && random() < .34) { const t = spare('wheel', random, CLASS[c.k]); if (this.room(c, t, n)) n.w.push(t); } return n; }
  goods(c, p) {
    const { a } = this, s = this.s, key = this.key(c, p), bit = p.id === 'boot' ? 2 : 1; let b = s.box[key]; if (c.wreck !== undefined) { if (b) return b; const n = a.yard.left(c.wreck); if (!n) return { i: {}, w: [] }; b = s.box[key] = sorted(boot(0)); if (!Object.keys(s.wrecks).length && !a.sim.owns('crowbar')) b.w.push({ k: 'crowbar', e: .9 }); s.wrecks[c.wreck] = [n - 1, s.day, random() < .5 ? +(1.5 + random() * 2.5).toFixed(1) : 0]; if (s.wrecks[c.wreck][2]) a.toast('There is fuel in the tank.'); return b; }
    const r = this.rec(c); if (p.id !== 'boot') r[0] |= 1; if (r[2] === undefined && this.roll(c)) a.toast('There is still fuel in the tank.'); return b || (r[1] & bit ? { i: {}, w: [] } : this.stuff(c, p));
  }
  inside(c, p) {
    const { a } = this, s = this.s, back = p.id === 'boot', wreck = c.wreck !== undefined, K = body(c.k), key = this.key(c, p), bit = back ? 2 : 1, b = this.goods(c, p);
    PEER.y = back ? (K.tub ? K.tub[3] : K.bed[3]) + .14 : K.belt - .22; PEER.z = back ? .62 : .60; PEER.low = !back && (K === BODY.sedan || K === BODY.hatch || K === BODY.suv) ? 1 : 0; this.fill(c); const title = `${{ boot: { van: 'Back of the van', truck: 'Truck bed', pickup: 'Bed of the pickup' }[c.k] || (wreck ? 'Boot of the wreck' : `Boot of the ${NAME[c.k]}`), door: `Front of the ${NAME[c.k]}` }[p.id]}`.replace('Front of the bus', 'Inside the bus');
    a.loot.look({ key, name: title, i: b.i, w: b.w, empty: () => { if (!wreck) this.rec(c)[1] |= bit; }, filled: () => { if (!wreck) this.rec(c)[1] &= ~bit; }, change: () => this.fill(c), big: back ? t => this.room(c, t, b) : null, into: this.into(c) }, 'peer', .55, c.yaw + (back ? PI : p.s * PI / 2));
  }
  // ---------- big things, out of his arms and into the boot ----------
  // the floor in there: how wide, how long, how high, and the packing turned into places on the car. A boot fills from the back seats, an open bed or a van from the tail
  bay(c, l) { const K = body(c.k), T = K.bed || K.tub, open = LONG[c.k], w = T[2] * 1.8, d = open || abs(T[0] - T[1]) - .08; return { d, open, list: pack(l, w, d, HIGH[c.k] || .47).map(o => ({ ...o, x: o.x - w / 2, y: T[3] + .012 + o.y, z: open ? T[1] + .06 + o.z : T[0] - .04 - o.z })) }; }
  big(b) { return b ? b.w.filter(t => LUGS[t.k]) : []; }
  // what keeps him from lifting the lid
  barred(c, p) { return c.wreck === undefined && !OPEN.has(c.k) && this.shutTight(c) && !(this.rec2(c) & 2); }
  room(c, t, b = this.s.box[this.key(c, { id: 'boot' })]) { const l = [...this.big(b), t]; return this.bay(c, l).list.length === l.length; }
  into(c) { return INTO[c.k] || 'in the boot'; }
  // his arms are full and he stands at the back of a car
  offer(c) { if (c.by || c.k === 'bus' || abs(c.v || 0) > .3) return null; const p = this.places(c).find(p => p.id === 'boot'); return this.barred(c, p) ? null : p; }
  at(c, o) { return this.make(c).g.localToWorld(new THREE.Vector3(o.x, o.y, o.z)).toArray(); }
  // stand at the tail, nobody else in it, the lid up
  tail(c, p, then) { const { a } = this, key = 'b|' + this.key(c, p), off = () => a.net.drop(key); a.closePanel(); a.go(p.stand, () => a.claim(key, () => { const L = this.make(c), shut = L.back.some(d => !d.to); for (const d of L.back) d.to = 1; if (shut) { a.snd.play('boot'); a.horde.noise(p.x, p.z, 5, 0, 'car door'); } if (then(L, off) === 0) { off(); a.free(); } }, 'Somebody is already going through that.')); }
  stow({ c, p }) {
    const { a } = this, { carry, toast, snd } = a, s = this.s, t = s.lug; if (!t) return; const n = carry.name(t), full = `No room left ${this.into(c)} for the ${n}.`; if (this.barred(c, p)) return this.use({ c, p }); if (!this.room(c, t)) return toast(full, 1);
    this.tail(c, p, (L, off) => {
      const key = this.key(c, p), new_ = !s.box[key], b = this.goods(c, p); if (s.lug !== t || !this.room(c, t, b)) { toast(full, 1); return 0; } const found = new_ && told(b.i, b.w); this.fill(c); const o = this.bay(c, [...this.big(b), t]).list.find(o => o.t === t), [x, y, z] = this.at(c, o); let done = 0; carry.grasp(t, x, y, z);
      a.perform('lift', { laying: 1, off, tick: () => { if (done || a.me.act.t < LIFT) return; done = 1; if (s.lug !== t) return; const g = carry.mesh.get(t), from = g && [g.position.clone(), g.quaternion.clone()]; s.lug = null; for (const k of ['x', 'y', 'z', 'a']) delete t[k]; b.w.push(t); s.box[key] = b; if (c.wreck === undefined) this.rec(c)[1] &= ~2; this.fill(c, from && { t, from }); snd.play('set'); if (t.l > 1) snd.play('slosh', .6); a.horde.noise(x, z, 4); }, end: () => { a.free(); toast(`The ${n} is ${this.into(c)}.${found ? ` Already in there: ${found}.` : ''}`); a.draw(); a.save(); } });
    });
  }
  // and out again
  unstow({ c, p, t }) {
    const { a } = this, { carry, toast } = a, s = this.s; if (s.lug) return toast('His hands are full. Put that down first.', 1); if (this.barred(c, p)) return this.use({ c, p });
    this.tail(c, p, (L, off) => {
      const key = this.key(c, p), b = s.box[key], q = b && (b.w.includes(t) ? t : b.w.find(q => q.k === t.k && q.l === t.l) || b.w.find(q => q.k === t.k)); if (!q || s.lug) { toast('Somebody else was quicker.', 1); return 0; } const o = this.bay(c, this.big(b)).list.find(o => o.t === q), P = o ? this.at(c, o) : [p.x, 1, p.z]; let done = 0; carry.grasp(q, ...P); this.fill(c);
      a.perform('lift', { off, tick: () => { if (done || a.me.act.t < LIFT) return; done = 1; const i = b.w.indexOf(q); if (i < 0 || s.lug) return; b.w.splice(i, 1); if (!b.w.length && !Object.keys(b.i).length) { delete s.box[key]; if (c.wreck === undefined) this.rec(c)[1] |= 2; } carry.from_(q, P, c.yaw + (o?.r ? PI / 2 : 0)); this.fill(c); }, end: () => { a.free(); a.draw(); a.save(); } });
    });
  }
  // somebody else has put something in or taken it out
  came(key) { for (const L of this.live.values()) { const id = L.c.wreck === undefined ? 'c' + L.c.id : L.c.id; if (key === id || key === id + 'b' || key === id + 'd') this.fill(L.c); } }
  // ---------- the car he has opened, in pieces ----------
  make(c) {
    let L = this.live.get(c.id); if (L) return L; const { scene, world } = this.a, st = world.city.street, h = hung(c.k), g = new THREE.Group(), im = (geo, m) => { const q = new THREE.InstancedMesh(geo, m, 1); q.setMatrixAt(0, new THREE.Matrix4()); q.setColorAt(0, one.setRGB(...(c.col || [1, 1, 1]))); q.frustumCulled = false; q.castShadow = m === st.car; q.receiveShadow = true; if (m !== st.car) q.renderOrder = 4; return q; }; g.add(im(h.shell, st.car), im(h.glass, st.pane));
    const hang = (d, door) => { const p = new THREE.Group(), o = { p, to: 0, k: 0, s: d.s, i: d.i, axis: d.axis, dir: d.axis === 'x' ? (OPEN.has(c.k) ? -1 : 1) : door ? -d.s : d.s, open: d.axis === 'x' && c.k === 'truck' ? 2.95 : d.axis === 'x' && c.k === 'pickup' ? 1.55 : d.open }; p.position.set(...d.h); if (d.body) p.add(im(d.body, st.car)); if (d.glass) p.add(o.glass = im(d.glass, st.pane)); g.add(p); return o; }; L = { c, g, doors: h.doors.map(d => hang(d, 1)), back: h.back.map(d => hang(d)), goods: new THREE.Group() }; if (h.hood) { L.hood = hang(h.hood); L.hood.dir = -1; L.under = {}; for (const k in h.under) g.add(L.under[k] = im(h.under[k], st.car)); } g.add(L.goods); const part = (geo, p) => { const w = new THREE.Group(); w.position.set(...p); w.userData.y = p[1]; w.add(im(geo, st.car)); g.add(w); return w; }; L.wheels = h.wheels.map(w => part(w.body, w.at)); L.helm = part(h.helm, h.helmAt); L.helm.rotation.x = .45;
    if (c.ch && (c.up || c.wreck === undefined)) { st.matrix(c, g.matrix); g.matrix.decompose(g.position, g.quaternion, g.scale); st.hide(c, 1); world.city.dirty = 1; } else { g.position.set(c.x, c.y, c.z); g.rotation.y = c.yaw; } scene.add(g); g.updateMatrixWorld(true); this.live.set(c.id, L); this.fill(c); this.under(c); return L;
  }
  // the bonnet up or down
  lift(c, up = 1) { const h = this.make(c).hood; if (!h || h.to === up) return; h.to = up; this.a.reach.shown = ' '; this.a.snd.play('boot', .7); }
  hoodUp(c) { return !!this.live.get(c.id)?.hood?.to; }
  // which parts are in it, which wheels are on it, and the block it stands on where one is missing
  under(c) {
    const L = this.live.get(c.id); if (!L || c.wreck !== undefined) return; const k = this.a.drive.cond(c); if (L.under) for (const i in L.under) L.under[i].visible = k[i] >= 0; const w = c.auto?.w; if (!w && !L.blocks) return; const K = body(c.k); L.blocks ??= [0, 1, 2, 3].map(i => { const m = new THREE.Mesh(BLOCK, BLOCKM); m.castShadow = m.receiveShadow = true; m.scale.set(1, K.sill - .02, 1); m.position.set((i < 2 ? 1 : -1) * K.w * .74, 0, K.axle[i % 2] + (i % 2 ? K.ar + .16 : -K.ar - .16)); L.g.add(m); return m; }); L.wheels.forEach((q, i) => { const off = !!w && w[i] < 0; q.visible = !off; L.blocks[i].visible = off; });
  }
  // what lies on the seats and in the boot, so that he and the player see the same things
  // slide: what has just been put in glides from his hands to its place
  fill(c, slide) {
    const L = this.live.get(c.id); if (!L) return; const K = body(c.k), G = L.goods, s = this.s; G.clear(); L.slide = null;
    // from z0, nearest to him, on to z1: weapons first, then the small things. top: what they lie on
    const lay = (b, x, y, z0, z1, w, most, top = () => 0) => { if (!b) return; let at = z0; for (const t of b.w) if (WEAPONS[t.k]) { const m = this.a.arms.lying(t.k); m.position.set(x, y + .02 + top(x, at + .07), at + .07); m.rotation.y = PI / 2; G.add(m); at += .14; } const left = z1 - at; for (const [k, X, Z, r] of layout(b.i, w, max(.2, left), most)) { const m = ware(k), z = at + left / 2 + Z; m.position.set(x + X, y + .012 + top(x + X, z), z); m.rotation.y = r; G.add(m); } };
    const T = K.bed || K.tub, B = s.box[this.key(c, { id: 'boot' })]; if (T && B) {
      const Y = this.bay(c, this.big(B)), top = (x, z) => max(0, ...Y.list.map(o => abs(x - o.x) < o.a / 2 && abs(z - o.z) < o.b / 2 ? o.y - T[3] + (o.t.k === 'jerry' ? .36 : o.h) : 0)); for (const o of Y.list) { const m = this.a.carry.model(o.t.k, o.t); m.position.set(o.x, o.y, o.z); m.rotation.y = (o.r ? PI / 2 : 0) + (o.t.l === undefined ? 0 : sin(o.x * 31 + o.z * 17) * .06); G.add(m); if (slide?.t === o.t) { const p = G.worldToLocal(slide.from[0].clone()), q = slide.from[1].clone().premultiply(G.getWorldQuaternion(new THREE.Quaternion()).invert()); L.slide = { m, p, q, P: m.position.clone(), Q: m.quaternion.clone(), k: 0 }; m.position.copy(p); m.quaternion.copy(q); } }
      const e = Y.list.map(o => Y.open ? o.z + o.b / 2 : o.z - o.b / 2), z0 = Y.open ? max(T[1] + .07, ...e) : c.wreck !== undefined ? (T[0] + T[1]) / 2 - .31 : (T[0] + T[1]) / 2 - Y.d / 2, z1 = Y.open ? min(z0 + (c.k === 'van' ? 1 : 1.1), T[1] + .06 + Y.d) : min(z0 + Y.d, ...e); lay(B, 0, T[3], z0, z1, K.bed ? 1.7 : T[2] * 1.8, K.bed ? 16 : c.wreck !== undefined ? 12 : 14, top);
    }
    if (c.wreck !== undefined) return; const D = s.box['c' + c.id + 'd'], [z, n] = K.seats[0], sy = K.belt - .46 + .095; lay(D, n === 1 ? .62 : n === 3 ? 0 : -.36, sy, z - .17, z + .25, n === 3 ? 1.1 : .44, 9);
  }
  update(dt) {
    const { x, z } = this.a.me.p; for (const c of this.wrecks) if (hypot(c.x - x, c.z - z) < 75) this.make(c);
    // what lies on an open bed is there to see from afar
    if ((this.look = (this.look || 0) - dt) < 0) { this.look = .6; this.near(58, c => { if (OPEN.has(c.k) && !this.live.has(c.id) && this.known(c, { id: 'boot' })) this.make(c); }); }
    for (const [id, L] of this.live) {
      const c = L.c, d = hypot(c.x - x, c.z - z), K = body(c.k), gone = c.ch && !c.ch.cars?.includes(c); let shut = 1; const S = L.slide; if (S) { const u = S.k = min(1, S.k + dt / .22), e = u * u * (3 - 2 * u); S.m.position.lerpVectors(S.p, S.P, e); S.m.position.y += sin(u * PI) * .06; S.m.quaternion.slerpQuaternions(S.q, S.Q, e); if (u >= 1) L.slide = null; } for (const q of [...L.doors, ...L.back, ...(L.hood ? [L.hood] : [])]) { if (d > K.S[0][0] + 2.6 || c === this.a.drive.at && abs(c.v) > 1) q.to = 0; if (q.k !== q.to) { q.k += max(-dt * 2.6, min(dt * 2.4, q.to - q.k)); if (q.k <= 0 && !q.to) this.a.snd.play(q.axis === 'x' ? 'boot' : 'door', .5); const u = q.k * q.k * (3 - 2 * q.k) * q.open * q.dir; q.axis === 'x' ? q.p.rotation.x = u : q.p.rotation.y = u; } if (q.k > 0) shut = 0; }
      if (gone || d > (c.auto ? 115 : c.wreck === undefined ? OPEN.has(c.k) && L.goods.children.length ? 75 : 34 : 90) && (shut || c.auto)) this.drop(id, L); }
  }
  drop(id, L) { L.g.removeFromParent(); this.live.delete(id); if (L.c.wreck === undefined && L.c.ch?.cars?.includes(L.c)) { this.a.world.city.street.hide(L.c, 0); this.a.world.city.dirty = 1; } }
  reset() { for (const [id, L] of this.live) this.drop(id, L); }
}
