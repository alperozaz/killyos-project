// Which seat he takes, and the back of a van. The door he gets in by is where he sits; from there he can slide over.
// In the back of a van he moves about on his feet, pulls the doors shut behind him, and sleeps there if there is a bedroll in it.
// A place in the back is a seat with a number over 100: me.host = { of, n, x, z, a: where in the car's own space, c: doors shut, l: the bedroll he lies on }
import * as THREE from 'three';
import { BODY } from './coachwork.js';
import { seatsOf } from './others.js';
import { roll } from './joinery.js';
import { ANIMS, locomotion, cycleTime } from './anims.js';
import { wornIn } from './garb.js';
const { sin, cos, min, max, abs, atan2, hypot, PI, round } = Math, wrap = a => atan2(sin(a), cos(a)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), clamp = (x, a, b) => x < a ? a : x > b ? b : x, body = k => BODY[k === 'taxi' ? 'sedan' : k], r2 = v => round(v * 100) / 100;
// where there is room to stand: front, back, half width, floor, how far he has to stoop, which doors, how many fit in
export const HOLD = { van: { f: .44, b: -2.44, w: .72, y: .615, low: .62, door: { id: 'boot' }, n: 4, blind: 1, name: 'back of the van', shut: 'the back doors' }, bus: { f: 3.6, b: -4.9, w: .27, y: .47, low: 0, door: { id: 'door', s: -1, i: 0 }, n: 6, name: 'aisle of the bus', shut: 'the door' },
  // open to the sky: bed.js
  pickup: { f: -.64, b: -2.42, w: .76, y: .795, low: 0, door: { id: 'boot' }, n: 4, open: 1, name: 'bed of the pickup' }, truck: { f: .98, b: -2.96, w: .93, y: .955, low: 0, door: { id: 'boot' }, n: 6, open: 1, name: 'bed of the truck' } };
export const LIE = [.31, .96], STAND = .19, BACKN = 100; const isRoll = k => k.startsWith('pack.roll');
export class Seats {
  constructor(a) { Object.assign(this, { a, v: 0, phase: 0, push: 0, mats: new Map(), told: 0 }); }
  key(h) { return `v|${h.of.k}|${h.of.i}|${h.n}`; }
  // ---------- in the back ----------
  get in() { const { me } = this.a, h = me.mode === 'pass' ? me.host : null; return h && h.n > BACKN ? h : null; }
  get car() { return this.in ? this.a.host : null; }
  has(c) { return HOLD[c?.k]; }
  doors(c) { const { cars } = this.a, L = cars.live.get(c.id) || cars.make(c); return cars.parts(L, HOLD[c.k].door); }
  open(c) { return this.doors(c).some(d => d.to); }
  // nobody outside can see him in there
  get hid() { const c = this.car; return !!c && !!HOLD[c.k].blind && !this.open(c); }
  // rain and wind stay out: behind glass, or behind the doors of a van
  get dry() { const { a } = this, c = this.in ? this.car : a.cabin.car; return !!c && (this.in && HOLD[c.k].blind ? !this.open(c) : !((c.auto?.broke || 0) & 3) && !a.cabin.out); }
  swing(c, to, quiet) { const { a } = this, D = this.doors(c); if (!D.some(d => !d.to === !!to)) return; for (const d of D) d.to = to ? 1 : 0; this.push = 0; if (!quiet) { a.snd.play(c.k === 'van' ? 'boot' : 'door'); a.horde.noise(c.x, c.z, 5, 0, 'car door'); } }
  toggle() { const c = this.car; if (!c || this.a.me.act) return; const o = this.open(c); if (!o && abs(c.v || 0) > 1.6) return this.a.toast('Not at this speed.', 1); this.swing(c, !o); if (o && HOLD[c.k].blind) this.a.toast('Shut. Nobody can see him in here.'); }
  // ---------- which seat ----------
  // the numbers of the seats friends sit in
  taken(c, men) { return new Set([...(this.a.net.mates || []).map(p => p.card.seat).filter(s => s?.k === 'pass' && s.of.k === 'auto' && s.of.i === c.id).map(s => s.n), ...this.a.along.seats(c), ...men ? [] : this.a.pets.seats(c)]); }
  // 0 is the wheel, -1 when all are taken. By that door: the seat behind it, and if somebody sits there the next one
  pick(c, p) {
    const K = body(c.k), full = this.taken(c); if (!c.by && (!p || !p.i && p.s > 0)) return 0; p ||= { s: -1, i: 0 }; const z = K.seats[min(p.i || 0, K.seats.length - 1)][0], x = p.s * K.w * .5, L = seatsOf(c.k).map(([X, Z], i) => [i + 1, abs(Z - z) * 3 + abs(X - x)]).filter(q => !full.has(q[0])).sort((q, r) => q[1] - r[1]); return L[0]?.[0] ?? -1;
  }
  row(c, n) { const K = body(c.k), z = n ? seatsOf(c.k)[n - 1]?.[1] : K.seats[0][0]; return K.seats.findIndex(q => q[0] === z); }
  name(c, n) { if (!n) return 'behind the wheel'; if (c.k === 'bus') return 'on a seat'; return this.row(c, n) ? 'in the back seat' : 'in the passenger seat'; }
  // into a seat that is not the driver's
  get(c, p) {
    const { a } = this, { me, carry, toast, net } = a; if (!/^(free|goto|act)$/.test(me.mode) || a.keys_.deny(c)) return; const who = c.by ? net.driver(c)?.name || 'the driver' : ''; if (abs(c.v || 0) > 1.6 || c.auto?.rl) return toast(`Wait until ${who || 'it'} stops.`, 1); if (carry.lug && !who) return toast('His hands are full. Put it down, or in the boot.', 1);
    const n = this.pick(c, p); if (n < 0) return toast('No seat left.', 1); a.closePanel(); if (carry.lug) carry.drop(); const h = { of: { k: 'auto', i: c.id }, n }, D = p?.id === 'door' ? p : null;
    const sit = () => a.claim(this.key(h), () => { if (hypot(c.x - me.p.x, c.z - me.p.z) > (c.k === 'bus' ? 8 : 5) || abs(c.v || 0) > 2.5) return net.drop(this.key(h)); if (!c.auto) { a.drive.take(c); a.cars.rec(c)[0] |= 1; a.drive.fuel(c); } if (D) this.flap(c, D); this.settle(h); a.snd.play('door');
      toast(who ? `With ${who}. ${a.coarse ? 'Tap Use' : 'F'} to get out once it stands.` : `He sits ${this.name(c, n)}. ${a.coarse ? 'Hold Use' : 'Hold F'} to move over, ${a.coarse ? 'tap it' : 'F'} to get out.`); a.save(); }, 'Somebody was quicker.');
    who || !D ? sit() : a.go(D.stand, sit, { ghost: 1 });
  }
  // the door opens for him and falls shut behind him
  flap(c, p) { const D = this.a.cars.parts(this.a.cars.make(c), p); for (const d of D) d.to = 1; setTimeout(() => { for (const d of D) d.to = 0; }, 750); }
  settle(h) { const { a } = this, { me } = a, H = a.hero.group; me.from = me.wheels ? [H.position.clone(), me.yaw] : [me.p.clone(), me.yaw]; me.mode = 'pass'; me.act = null; me.host = h; me.rb = 0; me.v = 0; a.hero.setRiding(false); a.anim.key = ''; this.v = 0; }
  // from one seat to another without getting out. n: 0 for the wheel
  slide(n) {
    const { a } = this, { me, drive, net, toast } = a, c = a.cabin.car; if (!c || me.act || abs(c.v || 0) > .6) return toast(me.act ? 'One thing at a time.' : 'Stop first.', 1); a.cabin.sit(); const old = me.mode === 'pass' ? this.key(me.host) : '';
    if (!n) return c.by ? 0 : a.claim('v|auto|' + c.id, () => { const from = a.hero.group.position.clone(); net.drop(old); me.host = null; drive.board(c); me.from[0].copy(from); me.rb = 0; a.anim.key = ''; a.snd.play('rustle'); toast(a.keys_.fits(c) ? `${a.keys_.hint(c)} Space starts her.` : 'No key. Hold Space to hot-wire her.'); a.save(); }, 'Somebody is at the wheel.');
    const h = { of: { k: 'auto', i: c.id }, n }; a.claim(this.key(h), () => { const from = a.hero.group.position.clone(); if (old) net.drop(old); else drive.leave(1); this.settle(h); me.from[0].copy(from); a.snd.play('rustle'); a.save(); }, 'Somebody was quicker.');
  }
  // what the list on F offers about where he sits
  moves(add, busy) {
    const { a } = this, { me } = a, c = a.cabin.car; if (!c || this.in) return; const full = this.taken(c), n = me.mode === 'drive' ? 0 : me.host.n, r = this.row(c, n), L = seatsOf(c.k).map((_, i) => i + 1).filter(i => !full.has(i) && i !== n), no = busy || (abs(c.v || 0) > .6 ? 'Not while it moves' : '');
    if (n && !c.by) add('Get behind the wheel', () => this.slide(0), { no }); const f = r || !n ? L.find(i => !this.row(c, i)) : 0, seats = body(c.k).seats, b = !r && seats[1] ? L.find(i => this.row(c, i) === 1) : 0; if (f) add('Move to the passenger seat', () => this.slide(f), { no }); if (b) add(c.k === 'bus' ? 'Take a seat in the back' : 'Move to the back seat', () => this.slide(b), { no });
    if (c.k === 'bus') add('Stand up in the aisle', () => this.enter(c), { no });
  }
  // ---------- into the back ----------
  // what stands in there, as rectangles on the floor: [x, z, half across, half along]
  blocks(c) {
    const { a } = this, T = body(c.k).tub, L = []; if (HOLD[c.k].open) { for (const o of a.cars.bay(c, a.cars.big(a.sim.s.box[a.cars.key(c, { id: 'boot' })])).list) if (o.h > .26) L.push([o.x, o.z, o.a / 2, o.b / 2]); for (const i of a.haul.on(c)) { const [x, , z] = a.haul.spot(c, a.sim.s.bikes[i].nth || 0); L.push([x, z, a.haul.four(i) ? .58 : .34, 1.02]); } } if (c.k === 'van' && T) { for (const o of a.cars.bay(c, a.cars.big(a.sim.s.box[a.cars.key(c, { id: 'boot' })])).list) if (o.y < 1.5) L.push([o.x, o.z, o.a / 2, o.b / 2]); const w = a.haul.taken(c); if (w) L.push([-T[2] * .9 + w / 2, -.9, w / 2, 1.35]); }
    for (const p of a.net.mates || []) { const s = p.card.seat; if (s?.k === 'pass' && s.of.i === c.id && s.n > BACKN) L.push(s.l ? [s.x, s.z, ...LIE] : [s.x, s.z, .16, .16]); } return [...L, ...this.a.along.blocks(c)];
  }
  fits(c, x, z, w, d, B) { const Q = HOLD[c.k]; return abs(x) + w <= Q.w + .001 && z + d <= Q.f + .001 && z - d >= Q.b - .001 && !B.some(b => abs(b[0] - x) < b[2] + w - .01 && abs(b[1] - z) < b[3] + d - .01); }
  // the nearest free bit of floor of that size, from the doors or from where he is
  room(c, w, d, x0 = 0, z0 = HOLD[c.k].door.id === 'boot' ? -9 : 9) { const Q = HOLD[c.k], B = this.blocks(c); let m = 1e9, o = null; for (let z = Q.b + d; z <= Q.f - d + .001; z += .08) for (let i = 0, W = Q.w - w; i < 9; i++) { const x = W <= 0 ? 0 : -W + W * i / 4, e = hypot(x - x0, z - z0); if (e < m && this.fits(c, x, z, min(w, Q.w), d, B)) { m = e; o = [r2(x), r2(z)]; } } return o; }
  // why not, if he cannot
  bar(c) { const { a } = this, full = this.taken(c), Q = HOLD[c.k]; return a.carry.lug ? 'His hands are full' : abs(c.v || 0) > .6 ? 'It is moving' : ![...Array(Q.n)].some((_, i) => !full.has(BACKN + 1 + i)) ? 'Full of people already' : !this.room(c, STAND, STAND) ? 'No room left to stand in there' : ''; }
  enter(c) {
    const { a } = this, { me, toast, net, drive } = a; if (HOLD[c.k].open) return a.bed.enter(c); if (a.keys_.deny(c)) return; const no = this.bar(c); if (no) return toast(`${no}.`, 1); const full = this.taken(c), n = [1, 2, 3, 4, 5, 6].map(i => BACKN + i).find(i => !full.has(i)), Q = HOLD[c.k], h = { of: { k: 'auto', i: c.id }, n, x: 0, z: 0, a: 0, c: 0 }, from = a.cabin.car === c, old = from && me.mode === 'pass' ? this.key(me.host) : '';
    const go = () => a.claim(this.key(h), () => { const s = from ? this.room(c, STAND, STAND, me.host?.x || 0, 3.4) : this.room(c, STAND, STAND); if (!s) return net.drop(this.key(h)); drive.take(c); const at = a.hero.group.position.clone(); if (from) old ? net.drop(old) : drive.leave(1); else { a.closePanel(); this.swing(c, 1); } [h.x, h.z] = s; h.c = this.open(c) ? 0 : 1; this.settle(h); if (from) me.from[0].copy(at); this.qy = c.yaw; this.push = 0; a.snd.play('land', .5);
      toast(Q.blind ? a.coarse ? 'Hold Use to shut the doors, or to lie down. Tap it to get out.' : `${this.open(c) ? 'Space shuts the doors behind him.' : ''} Hold F for more, F to get out.` : `${a.coarse ? 'Hold Use' : 'Hold F'} for more.`); a.save(); }, 'Somebody was quicker.');
    from ? go() : a.go(a.cars.places(c).find(p => p.id === 'boot').stand, go, { ghost: 1 });
  }
  // where he comes down again. The doors have to open for that
  exit(c) { const { a } = this, { city, cars } = a, K = body(c.k); if (c.k !== 'van') return a.drive.exits(c); const z = K.S.at(-2)[0] - .5; for (const x of [0, .45, -.45]) { const q = cars.world(c, x, z), C = a.drive.circles(c); if (city.free(q[0], q[1], .26, 1) && !C.some(o => hypot(o[0] - q[0], o[1] - q[1]) < o[2] + .27) && abs(city.floor(q[0], q[1], c.y + .3) - c.y) < 1) return [...q, 0]; } return null; }
  // where he would stand if he got out now, for what is saved
  spot() { const { a } = this, c = a.host; if (a.me.bed) return a.bed.spot(); return c && a.me.cab ? (this.in ? this.exit(c) : a.drive.exits(c)) || null : null; }
  // ---------- once a frame ----------
  step(dt, ix, iy) {
    const { a } = this, { me, view, eyes } = a, h = this.in, c = this.car, Q = HOLD[c.k]; me.rb = min(1, me.rb + dt / .6); if (me.act?.kind !== 'sleep' && h.l) { h.l = 0; const s = this.room(c, STAND, STAND, h.x, h.z); if (s) [h.x, h.z] = s; }
    // the van turns under him, and what he looks at turns with it
    const dq = wrap(c.yaw - (this.qy ?? c.yaw)); this.qy = c.yaw; if (eyes.on && dq) { view.yaw += dq; view.goal = view.yaw; } let want = 0; const fast = abs(c.v || 0) > 4;
    if (!h.l) {
      const cy = cos(view.yaw), sy = sin(view.yaw), go = (ix || iy) && !me.act && me.rb >= 1 && !a.panel; if (go) { const X = ix * cy - iy * sy, Z = -ix * sy - iy * cy, c0 = cos(c.yaw), s0 = sin(c.yaw), x = X * c0 - Z * s0, z = X * s0 + Z * c0, l = hypot(x, z) || 1; want = fast ? .5 : .95; const B = this.blocks(c), d = this.v * dt, stuck = !this.fits(c, h.x, h.z, STAND, STAND, B), nx = clamp(h.x + x / l * d, STAND - Q.w, Q.w - STAND), nz = clamp(h.z + z / l * d, Q.b + STAND, Q.f - STAND); if (stuck || this.fits(c, nx, h.z, STAND, STAND, B)) h.x = nx; if (stuck || this.fits(c, h.x, nz, STAND, STAND, B)) h.z = nz; if (!eyes.on) h.a += wrap(atan2(x, z) - h.a) * min(1, dt * 9); }
      if (eyes.on) h.a += wrap(eyes.yaw - c.yaw - h.a) * min(1, dt * 12); h.a = wrap(h.a); this.v = damp(this.v, want, 8, dt); if (this.v < .02) this.v = 0; this.phase = (this.phase + dt / cycleTime(this.v, Q.low > .3) * min(1, this.v / .25)) % 1;
    } else this.v = 0;
    if (a.hit.has('Space') && !me.act) this.toggle(); h.c = this.open(c) ? 0 : 1; const [x, z] = a.cars.world(c, h.x, h.z); me.p.set(x, (c.y || 0) + Q.y, z); me.yaw = wrap(c.yaw + h.a); me.v = 0; if (!eyes.on) me.face = me.yaw; a.sim.exert(-dt * .04); return abs(c.v || 0) > .5 ? 'ride' : 'sit';
  }
  // the doors as friends in there have left them, and the bedrolls they lie on
  update() {
    const { a } = this, me_ = this.in || a.me.bed, L = []; if (me_) L.push(['me', me_]); for (const p of a.net.mates || []) { const s = p.card.seat; if (p.on !== 0 && s?.k === 'pass' && s.n > BACKN) { L.push([p.id, s]); if (p.hc !== s.c) { p.hc = s.c; const c = a.net.vehicle(s.of); if (c && !HOLD[c.k]?.open) this.swing(c, !s.c, 1); } } else p.hc = undefined; }
    for (const [id, m] of this.mats) if (!L.some(q => q[0] === id && q[1].l === m.l && q[1].of.i === m.i)) { m.g.removeFromParent(); m.g.traverse(o => o.geometry?.dispose()); this.mats.delete(id); }
    for (const [id, h] of L) { if (!h.l) continue; const c = a.net.vehicle(h.of); if (!c) continue; let m = this.mats.get(id); if (!m) this.mats.set(id, m = { l: h.l, i: h.of.i, g: roll({ g: h.l }) }); const G = a.cars.make(c).g; if (m.g.parent !== G) G.add(m.g); m.g.position.set(h.x, HOLD[c.k].y, h.z); m.g.rotation.y = h.a; }
  }
  // his place in the car's own space, for whoever draws him. Friends glide from one report to the next
  at(G, h, k, dt, mine) { const Q = HOLD[k], y = Q.y + (h.l ? .075 : 0); if (mine) return [h.x, y, h.z, h.a]; const s = G.userData.hold, n = s && s.n === h.n && s.i === h.of.i ? s : G.userData.hold = { n: h.n, i: h.of.i, x: h.x, z: h.z, a: h.a }; n.x = damp(n.x, h.x, 9, dt); n.z = damp(n.z, h.z, 9, dt); n.a += wrap(h.a - n.a) * min(1, dt * 9); return [n.x, y, n.z, n.a]; }
  pose(p, t) { const h = this.in, c = this.car; if (!h) return; if (h.l) return ANIMS.sleep.f(p, t); const Q = HOLD[c.k]; locomotion(p, { v: this.v, phase: this.phase, crouch: Q.low, t, armed: 0, turn: 0, dir: [0, 1], tired: 0 }); const k = min(1, abs(c.v || 0) / 8) * (this.a.calm ? .3 : 1); if (k > .01) { p.hipRZ += sin(t * 2.1) * .03 * k; p.spRX += sin(t * 3.3) * .02 * k; } }
  // ---------- sleeping there ----------
  // the bedroll: in the back with him, in his bag, or on his back
  bedroll(c) { const { a } = this, s = a.sim.s, b = s.box[a.cars.key(c, HOLD[c.k].door)], f = o => o && Object.keys(o).find(k => isRoll(k) && o[k] > 0), w = wornIn(a.look(), 'pack'); return f(b?.i) || f(s.bag) || (w && isRoll(w) ? w : '') || ''; }
  why() { const { a } = this, c = this.car, l = this.bedroll(c); return !l ? 'Needs a bedroll in here, or on him' : a.sim.s.needs.tired < .18 ? 'Not tired enough' : HOLD[c.k].blind && this.open(c) ? 'Shut the doors first' : a.horde.coming || a.horde.threat > .1 ? 'Not with them out there' : !this.room(c, ...LIE) ? 'No room to lie down with all that in here' : ''; }
  sleep() { const { a } = this, h = this.in, c = this.car, no = this.why(); if (no) return a.toast(`${no}.`, 1); const [x, z] = this.room(c, ...LIE, h.x, h.z); Object.assign(h, { x, z, a: PI, l: this.bedroll(c) }); a.snd.play('rustle'); a.perform('sleep', { loop: 1, kind: 'sleep' }); }
  // the list on F while he is in there
  list(add, busy) {
    const { a } = this, { me } = a, c = this.car, Q = HOLD[c.k], o = this.open(c); add(a.bail.word('Get out'), () => { if (!me.act && a.bail.out(1)) return; a.use(); }, { sub: a.bail.hint() }); if (me.act) return; add(`${o ? 'Shut' : 'Open'} ${Q.shut}`, () => this.toggle(), { no: !o && abs(c.v || 0) > 1.6 ? 'Not at this speed' : '', sub: Q.blind ? o ? 'Nobody sees him then. Space does it too' : 'Space does it too' : '' });
    add('Lie down on the bedroll', () => this.sleep(), { no: busy || this.why(), sub: 'As good as a bed' }); if (c.k === 'bus') { const n = this.pick(c, { s: -1, i: 1 }); if (n > 0) add('Sit down', () => this.slide(n)); if (!c.by) add('Get behind the wheel', () => this.slide(0), { no: abs(c.v || 0) > .6 ? 'Not while it moves' : '' }); }
  }
  // ---------- the dead outside ----------
  // fists on the metal: true while it keeps them out. Nothing to break here but the catch of the doors, and that takes them a while
  clawed(q) {
    const c = this.car, { a } = this; if (!c || !HOLD[c.k].blind) return null; const z = (q.x - c.x) * sin(c.yaw) + (q.z - c.z) * cos(c.yaw), back = z < body(c.k).S.at(-2)[0] + .5; if (this.open(c)) return back ? 0 : 1; a.snd.play('thud', .9); a.sim.add('stress', .02); if (a.me.act?.kind === 'sleep') a.cancel(); if (back && (this.push += .05) >= 1) { this.swing(c, 1); a.toast('They have the back doors open.', 1); } else if (!(a.clock() - (this.warn ?? -99) < 12)) { this.warn = a.clock(); a.toast('They are beating on the van.', 1); } return 1;
  }
  get keys() { const c = this.car; return [['Space', this.open(c) ? 'Shut the doors' : 'Open the doors'], ['W A S D', 'Move about']]; }
}
