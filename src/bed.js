// On the open bed of a pickup or a truck: he climbs up at the tail, walks about, sits down, and fights from there while a friend drives.
// He stays on his own feet the whole time, so everything he can do on the ground he can do here. Only the floor under him belongs to the vehicle.
// me.bed = { of, n, x, z, a: where in the vehicle's own space, q: which way it pointed a frame ago, l: the bedroll he lies on }
import * as THREE from 'three';
import { body } from './cars.js';
import { HOLD, STAND, LIE, BACKN } from './seats.js';
import { cycleTime, HAUL, lerp } from './anims.js';
const { sin, cos, min, max, abs, atan2, hypot, sign, PI, round } = Math, clamp = (x, a, b) => x < a ? a : x > b ? b : x, wrap = a => atan2(sin(a), cos(a)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), ss = t => t * t * (3 - 2 * t);
const V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ');
// faster than this nobody climbs up or down in peace
const STILL = 1.6;
// sitting on the floor with his knees up. w: 0 on his feet, 1 down
export function squat(p, w) {
  const k = ss(clamp(w, 0, 1)), y0 = p.hipY; p.hipY = lerp(p.hipY, -.80, k); p.hipZ = lerp(p.hipZ, -.16, k); p.hipRX = lerp(p.hipRX, -.16, k); p.spRX = lerp(p.spRX, .30, k); p.hdRX = lerp(p.hdRX, -.10, k); for (const s of 'LR') { p['f' + s + 'x'] = lerp(p['f' + s + 'x'], .15, k); p['f' + s + 'y'] = lerp(p['f' + s + 'y'], .105, k); p['f' + s + 'z'] = lerp(p['f' + s + 'z'], .40, k); p['f' + s + 'p'] = lerp(p['f' + s + 'p'], 0, k); p['k' + s] = lerp(p['k' + s], .22, k); } return p.hipY - y0;
}
export class Bed {
  constructor(a) { Object.assign(this, { a, w: 0, sit: 0, ax: 0, az: 0, tx: 0, tz: 0, v: 0, told: 0, grip: 0 }); }
  get on() { return this.a.me.bed || null; }
  get car() { const h = this.on; return h ? this.a.net.vehicle(h.of) : null; }
  has(c) { return !!HOLD[c?.k]?.open; }
  // is this friend in the same vehicle, at the wheel or on a seat
  with(m) { const s = m.card.seat, i = this.on?.of.i; return !!s && i !== undefined && (s.k === 'auto' ? s.i === i : s.of?.k === 'auto' && s.of.i === i); }
  // sitting or down on one knee he does not fall about
  get low() { return this.sit || this.a.me.crouch > .5; }
  // ---------- up and down ----------
  enter(c) {
    const { a } = this, { me, toast, seats, drive, cars, net } = a, no = seats.bar(c); if (no) return toast(`${no}.`, 1); if (me.swim) return; const full = seats.taken(c), n = [...Array(HOLD[c.k].n)].map((_, i) => BACKN + 1 + i).find(i => !full.has(i)), key = `v|auto|${c.id}|${n}`, p = cars.places(c).find(q => q.id === 'boot'); if (!p || !n) return;
    a.closePanel(); a.go(p.stand, () => a.claim(key, () => {
      const s = seats.room(c, STAND, STAND); if (!s || abs(c.v || 0) > STILL || hypot(me.p.x - p.stand[0], me.p.z - p.stand[1]) > 2.5) { net.drop(key); a.free(); if (!s) toast('No room left to stand up there.', 1); return; } drive.take(c); seats.flap(c, p); const from = me.p.clone(), y = () => (c.y || 0) + (cars.make(c).up || 0) + HOLD[c.k].y; let got = 0; a.snd.play('rustle', .6);
      a.perform('climb', { kind: 'climb', dur: .95, off: () => { if (!got) net.drop(key); }, tick: u => { const k = ss(min(1, u / .62)), f = clamp((u - .34) / .5, 0, 1), [tx, tz] = cars.world(c, ...s), Y = y(); me.p.set(from.x + (tx - from.x) * f, from.y + (Y - from.y) * k, from.z + (tz - from.z) * f); HAUL.y = Y - me.p.y; HAUL.z = max(.02, .34 * (1 - f) + .1); }, end: () => {
        got = 1; if (me.dead) return net.drop(key); me.bed = { of: { k: 'auto', i: c.id }, n, x: s[0], z: s[1], a: wrap(me.yaw - c.yaw), q: c.yaw }; a.free(); me.v = 0; me.sneak = me.prone = 0; this.sit = this.ax = this.az = 0; this.v = c.v || 0; a.reach.pin(null); a.snd.play('land', .5); a.sim.did('climb', .5); const who = c.by ? net.driver(c)?.name : '';
        toast(`${who ? `Up behind ${who}. ` : ''}${a.coarse ? 'Tap Use to get down.' : 'F gets him down, Space sits him down. His weapons work up here.'}`); a.save();
      } });
    }, 'Somebody was quicker.'), { ghost: 1 });
  }
  // where he could come down: over the tail or a side, the nearest first
  exits(c, h = this.on) {
    const { a } = this, { city, cars, drive } = a, K = body(c.k), T = HOLD[c.k], z = clamp(h.z, T.b + .3, T.f - .3), C = drive.circles(c), L = [[clamp(h.x, -.5, .5), T.b - .55, h.z - T.b], [K.w + .40, z, K.w - h.x + .25], [-K.w - .40, z, K.w + h.x + .25]].sort((p, q) => p[2] - q[2]);
    for (const [x, Z] of L) { const q = cars.world(c, x, Z); if (city.free(q[0], q[1], .26, 1) && !C.some(o => hypot(o[0] - q[0], o[1] - q[1]) < o[2] + .27) && abs(city.floor(q[0], q[1], c.y + .3) - c.y) < 1.2) return [...q, x, Z]; } return null;
  }
  // quiet: taken off by something else, and set on the ground. jump: whatever the speed
  leave({ quiet, jump } = {}) {
    const { a } = this, { me, toast, net, city, swim } = a, h = this.on, c = this.car; if (!h) return; const v = c ? abs(c.v || 0) : 0; if (!quiet && !jump && v > STILL) return toast(a.coarse ? 'Not at this speed.' : 'Not at this speed. Hold F to jump off all the same.', 1); const at = c && this.exits(c); if (!at && !quiet) return toast('No room to get down here.', 1);
    if (me.act) a.free(); net.drop(`v|auto|${h.of.i}|${h.n}`); me.bed = null; this.sit = this.w = 0; if (!at) { if (c) { const [x, z] = a.cars.world(c, 0, HOLD[c.k].b - .6); me.p.set(x, city.floor(x, z, c.y + .5), z); } return; } const y = me.p.y; me.p.x = at[0]; me.p.z = at[1]; if (quiet) { me.p.y = city.floor(at[0], at[1], (c.y || 0) + .5); return; }
    // the last step down is a small jump, and off a moving one a hard one
    me.p.y = y; const s = sign(c.v || 1), dx = at[0] - c.x, dz = at[1] - c.z, l = hypot(dx, dz) || 1, fast = v > STILL; me.hop = fast ? { x: sin(c.yaw) * s, z: cos(c.yaw) * s, v: min(4.6, v * .5), no: 1 } : { x: dx / l, z: dz / l, v: .5, no: 1 }; swim.fall = fast ? -.8 : -.4; me.air = 1; me.v = me.hop.v; me.yaw = fast ? atan2(me.hop.x, me.hop.z) : me.yaw; a.snd.play('rustle', .6);
    if (fast) { const k = max(0, v - 3); a.sim.add('pain', k * .03); a.sim.hurt(k * .012); a.snd.play('oof', min(1, .3 + k * .05)); if (v > 9 && Math.random() < min(.8, (v - 8) * .08)) a.sim.wound('scratch', Math.random() < .5 ? 'left forearm' : 'right forearm'); toast(v > 9 ? 'He hits the road hard.' : 'He lands running.'); } a.save();
  }
  // where he is put down when the game is loaded again
  spot() { const c = this.car; return c ? this.exits(c) : null; }
  // ---------- moving about ----------
  tread(dt, gx, gz) {
    const { a } = this, { me, seats } = a, h = this.on, c = this.car; if (!c) return; const T = HOLD[c.k], top = abs(c.v || 0) > 4 ? .7 : 1.6; if (this.sit && me.v > .3) this.stand(); me.v = min(me.v, top); const s = sin(c.yaw), o = cos(c.yaw), x = gx * o - gz * s, z = gx * s + gz * o, B = seats.blocks(c), d = me.v * dt, ok = (X, Z) => seats.fits(c, X, Z, STAND, STAND, B), stuck = !ok(h.x, h.z), ox = h.x, oz = h.z, nx = clamp(h.x + x * d, STAND - T.w, T.w - STAND), nz = clamp(h.z + z * d, T.b + STAND, T.f - STAND);
    if (stuck || ok(nx, h.z)) h.x = nx; if (stuck || ok(h.x, nz)) h.z = nz; const real = hypot(h.x - ox, h.z - oz) / max(dt, 1e-4); if (real < me.v * .55) me.v = damp(me.v, real, 27, dt); const was = me.phase; me.phase = (me.phase + dt / cycleTime(me.v, me.crouch > .5) * min(1, me.v / .25)) % 1; if (me.v > .4 && (was < .5) !== (me.phase < .5) && me.crouch < .5) a.snd.play('step', .35); me.wet = 0; me.air = 0;
  }
  stand() { if (!this.sit) return; this.sit = 0; this.a.snd.play('rustle', .4); }
  toggle() { const { me } = this.a; if (me.act || me.swing > 0) return; if (this.sit) return this.stand(); this.sit = 1; me.sneak = 0; me.v = 0; this.a.snd.play('rustle', .5); }
  // ---------- once a frame, when the vehicles stand where they are ----------
  carry(dt, H) {
    const { a } = this, { me, eyes, view } = a, h = this.on, c = this.car; if (!h) return; if (!c || me.mode === 'dead') return this.leave({ quiet: 1 }); const T = HOLD[c.k], L = a.cars.make(c), turn = wrap(c.yaw - h.q); h.q = c.yaw; if (hypot(me.p.x - c.x, me.p.z - c.z) > 60) me.p.set(c.x, c.y, c.z);
    // the bed turns under him, and what he looks at turns with it
    me.yaw += turn; me.face += turn; if (me.aim !== null) me.aim += turn; if (eyes.on) { view.yaw += turn; view.goal = view.yaw; }
    // pushed about by bends, the brake and the throttle
    const v = c.v || 0, k = 1 - Math.exp(-5 * dt), hit = v - this.v; if (dt > 0) { this.ax += (clamp(-v * turn / dt, -14, 14) - this.ax) * k; this.az += (clamp(-hit / dt, -16, 16) - this.az) * k; } if (abs(v) < abs(this.v) - 5 && abs(this.v) > 6) this.thrown(abs(this.v) - abs(v)); this.v = v; const A = hypot(this.ax, this.az), firm = this.low || me.act?.kind === 'sleep' || h.l;
    if (!firm && A > 4) { const p = min(.9, (A - 4) * .16) * dt / A, B = a.seats.blocks(c), X = clamp(h.x + this.ax * p, STAND - T.w, T.w - STAND), Z = clamp(h.z + this.az * p, T.b + STAND, T.f - STAND); if (a.seats.fits(c, X, h.z, STAND, STAND, B)) h.x = X; if (a.seats.fits(c, h.x, Z, STAND, STAND, B)) h.z = Z; if (A > 6.5 && a.clock() - (this.told || -99) > 45) { this.told = a.clock(); a.toast(a.coarse ? 'Hard to stand up here. Crouching or sitting keeps him steady.' : 'Hard to stand up here. Space sits him down, C crouches.'); } }
    if (h.l && me.act?.kind !== 'sleep') { h.l = 0; const s = a.seats.room(c, STAND, STAND, h.x, h.z); if (s) [h.x, h.z] = s; } if (h.l) me.yaw = c.yaw + PI; h.a = wrap(me.yaw - c.yaw); this.w = clamp(this.w + (this.sit && !h.l ? dt / .45 : -dt / .4), 0, 1);
    L.g.updateMatrixWorld(true); V.set(h.x, T.y + (h.l ? .075 : 0), h.z).applyMatrix4(L.g.matrixWorld); me.p.copy(V); H.position.copy(V);
    // he leans against it
    const lean = firm ? .25 : 1, lx = clamp(-this.ax * .016, -.16, .16) * lean, lz = clamp(-this.az * .016, -.16, .16) * lean, ca = cos(h.a), sa = sin(h.a); this.tx = damp(this.tx, lx * sa + lz * ca, 8, dt); this.tz = damp(this.tz, lz * sa - lx * ca, 8, dt); H.quaternion.copy(L.g.quaternion).multiply(Q.setFromEuler(E.set(h.l ? 0 : this.tx, h.a, h.l ? 0 : this.tz)));
  }
  // stopped dead by a wall or a tree
  thrown(dv) { const { a } = this, { me } = a; if (me.dead || a.clock() - (this.hitT ?? -9) < 1) return; this.hitT = a.clock(); const k = this.low ? .5 : 1; a.sim.add('pain', dv * .02 * k); a.sim.add('stress', .1); if (dv > 8) a.sim.hurt((dv - 7) * .012 * k); a.snd.play('thud', .8); a.snd.play('oof', .7); if (me.act) a.cancel(); if (me.swing <= 0) { me.swingK = 'hurt'; me.swing = a.anims.hurt.dur; me.swingE = 0; me.rate = 1; me.aim = null; me.from = 0; } a.toast('Thrown against the cab.', 1); }
  // ---------- sleeping there ----------
  why(c = this.car) { const { a } = this, { horde, seats } = a; return !seats.bedroll(c) ? 'Needs a bedroll up here, or on him' : a.sim.s.needs.tired < .18 ? 'Not tired enough' : horde.coming || horde.threat > .1 ? 'Not with them out there' : !seats.room(c, ...LIE) ? 'No room to lie down with all that up here' : ''; }
  sleep() { const { a } = this, h = this.on, c = this.car, no = this.why(); if (no) return a.toast(`${no}.`, 1); const [x, z] = a.seats.room(c, ...LIE, h.x, h.z); this.sit = 0; Object.assign(h, { x, z, l: a.seats.bedroll(c) }); a.snd.play('rustle'); a.perform('sleep', { loop: 1, kind: 'sleep' }); }
  // ---------- the bag and the list on F ----------
  bag() { const { a } = this, { cars, loot } = a, c = this.car; if (!c) return; const p = { id: 'boot' }, key = cars.key(c, p), claim = 'b|' + key; a.claim(claim, () => { const b = cars.goods(c, p); loot.show({ key, name: c.k === 'truck' ? 'Bed of the truck' : 'Bed of the pickup', i: b.i, w: b.w, empty: () => { cars.rec(c)[1] |= 2; }, filled: () => { cars.rec(c)[1] &= ~2; }, change: () => cars.fill(c), none: 'Nothing up here.', tight: 1, shut: () => a.net.drop(claim) }); }, 'Somebody is already going through that.'); }
  list() {
    const { a } = this, { me } = a, c = this.car, L = [], add = (n, act, x) => L.push({ n, act, ...x }), v = c ? abs(c.v || 0) : 0, title = `On the ${HOLD[c?.k]?.name || 'bed'}`; if (!c) return { title, info: '', L };
    if (me.act) { add(me.act.kind === 'sleep' ? 'Wake up' : 'Stop that', () => a.cancel()); return { title, info: me.act.bar || '', L }; } add(v > STILL ? 'Jump off' : 'Get down', () => this.leave({ jump: 1 }), { sub: v > 9 ? 'At this speed that will hurt badly' : v > 4 ? 'He will feel that' : '' }); add(this.sit ? 'Stand up' : 'Sit down', () => this.toggle(), { sub: a.coarse ? '' : 'Space' }); add('Open the bag', () => this.bag(), { sub: 'With what lies up here' }); add('Lie down on the bedroll', () => this.sleep(), { no: this.why(c), sub: 'Under the open sky, and everything can see him' }); return { title, info: v > .6 ? `${round(v * 3.6)} km/h` : '', L };
  }
  menu() { const { a } = this, v = V.copy(a.hero.group.position); v.y += 1.2; v.project(a.eyes.on ? a.eyes.cam : a.cam); a.choose.popup(() => this.list(), a.eyes.on ? innerWidth / 2 : clamp((v.x + 1) / 2, .1, .8) * innerWidth, a.eyes.on ? innerHeight / 2 : clamp((1 - v.y) / 2, .1, .7) * innerHeight); a.choose.on.cab = 1; }
  get keys() { return [['F', 'Get down, hold for more'], ['Space', this.sit ? 'Stand up' : 'Sit down']]; }
}
