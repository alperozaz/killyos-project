// Out of a vehicle that has not stopped: at a crawl he just steps down, faster he runs it out or rolls over his shoulder, and fast he goes tumbling.
// What he left rolls on without him, a car until it has lost its way or met a wall, a motorcycle until it falls over.
import { ANIMS, hold, lerp, ss, clamp } from './anims.js';
import { K, hardK } from './paint.js';
const { sin, cos, abs, min, max, hypot, atan2, round, sign, random, exp, PI } = Math, TAU = PI * 2, damp = (a, b, k, dt) => lerp(a, b, 1 - exp(-k * dt)), wrap = a => atan2(sin(a), cos(a)), at = (t, ...k) => { for (let i = 0; i < k.length - 2; i += 2) if (t < k[i + 2]) return lerp(k[i + 1], k[i + 3], ss(k[i], k[i + 2], t)); return k.at(-1); };
// m/s: below the first it is a step down, and above the second he is asked whether he means it. LIE: how far over a fallen motorcycle leans
const STEP = 2.3, SURE = 8, DOWN = 1.35, LIE = 1.24, NOHIT = new Set(), FIRM = new Set([K.road, K.walk, K.plaza, K.park, K.pier, K.floor, K.lot, K.trade, K.school, K.play, K.town]), LOOSE = { [K.sand]: .45, [K.grass]: .62, [K.wood]: .66, [K.scrub]: .6, [K.farm]: .5, [K.yard]: .7, [K.bare]: .75, [K.dirt]: .75, [K.path]: .8, [K.pitch]: .65, [K.rock]: 1.15 };
// what the pose goes by: u how far down he is, a how far round, w how much of a roll it is
const F = { k: 'tumble', u: 0, a: 0, w: 0, s: 1 };
ANIMS.fling = { name: 'Jump from a vehicle', dur: 2.6, f: p => {
  if (F.k === 'tuck') { const w = F.w, D = ANIMS.guard; D.f(p, 0); const l = (k, v) => { p[k] = lerp(p[k], v, w); }; l('hipY', -.53); l('hipZ', -.10); l('hipRX', .62); l('spRX', .95); l('hdRX', .55); l('hipRY', 0); l('spRY', .25 * F.s); for (const [s, m] of [['L', 1], ['R', -1]]) { l('f' + s + 'x', .12 * m); l('f' + s + 'y', .11); l('f' + s + 'z', .02 + .10 * (m === F.s)); l('f' + s + 'p', .2); l('k' + s, .3); } hold(p, 'L', w, [.20, .34, .34], [-.5, -.7, .4], [-.6, .3, .6], .4); hold(p, 'R', w, [-.20, .34, .34], [.5, -.7, .4], [.6, .3, .6], .4); return; }
  ANIMS.die.f(p, F.u); const w = F.w, c = sin(F.a), d = sin(F.a * .5 + 1); p.hdRY *= 1 - w * .6; p.hdRX += .25 * w; p.spRX += .18 * w; p.spRY += .22 * c * w;
  for (const [s, m] of [['L', 1], ['R', -1]]) { const q = m > 0 ? c : -c; p['h' + s + 'x'] = lerp(p['h' + s + 'x'], .20 + .16 * max(0, q), w); p['h' + s + 'y'] = lerp(p['h' + s + 'y'], .02 - .18 * max(0, d * m), w); p['h' + s + 'z'] = lerp(p['h' + s + 'z'], .40 - .16 * max(0, q), w); p['t' + s] = lerp(p['t' + s], .2, w); p['f' + s + 'x'] += .10 * max(0, q) * m * w; p['f' + s + 'y'] += (.03 + .20 * max(0, -q)) * w; p['f' + s + 'z'] += (.10 + .16 * max(0, -q)) * w; p['k' + s] += .5 * w; }
} };
// a motorcycle on its side, and up again
const U = { k: 0 };
ANIMS.raise = { name: 'Stand a motorcycle up', dur: 2.1, ev: [[.35, 'rustle'], [1.55, 'clank']], f: (p, t) => {
  ANIMS.lift.f(p, 0); const u = t / 2.1, k = ss(.28, .80, u), d = at(u, 0, 0, .24, 1, .34, 1, .80, .1, 1, 0), g = at(u, .06, 0, .22, 1, .86, 1, 1, 0); U.k = k; p.hipRZ = p.hipX = p.hipRY = 0; p.hipY = -.06 - .40 * d; p.hipZ = -.14 * d; p.hipRX = .18 + .62 * d; p.spRX = .16 + .34 * d; p.hdRX = -.25 * d; p.fLx = .17; p.fRx = -.0 + .17; p.fLz = .16; p.fRz = -.16; p.fRp = .25 * k * (1 - ss(.9, 1, u));
  for (const [s, m] of [['L', 1], ['R', -1]]) { hold(p, s, g, [.27 * m, lerp(.34, .96, k), lerp(.40, .44, k)], [-.2 * m, -.1, 1], [-m, .2, 0], .8); p['e' + s + 'x'] = .7; }
} };

export class Bail {
  constructor(a) { this.a = a; this.ask = -9; this.S = null; this.L = new Map(); this.lifts = new Map(); }
  // how fast he is going, in whatever it is
  get v() { const { me, drive, roll, bed } = this.a, q = me.bed ? bed.car : me.mode === 'drive' ? drive.at : me.mode === 'ride' ? this.a.bike() : me.mode === 'pass' ? this.a.host : me.mode === 'roll' ? roll.q : null; return q ? hypot(q.v || 0, q.w || 0) : 0; }
  // the word for it on F
  word(still) { const v = this.v; return v > STEP ? 'Jump out' : still; }
  hint() { const v = this.v; return v > 17 ? 'At this speed it may kill him' : v > SURE ? 'At this speed he will be badly hurt' : v > 4.5 ? 'That will hurt' : v > STEP ? 'He can run it out' : ''; }
  // true once it is dealt with. Below a crawl the usual ways of getting out do it
  out(sure) {
    const { a } = this, { me, toast, drive, bed } = a, v = this.v, bike = me.mode === 'ride'; if (v < (bike ? 1.3 : .35)) return 0; if (me.mode === 'drive' && me.rb < 1) return 1;
    if (!sure && v > SURE && a.clock() - this.ask > 3.5) { this.ask = a.clock(); toast(`${round(v * 3.6)} km/h. ${this.hint()}. ${a.coarse ? 'Tap Use' : 'F'} again to jump.`, 1); return 1; } this.ask = -9;
    const q = me.bed ? bed.car : me.mode === 'drive' ? drive.at : bike ? a.bike() : a.host; if (!q) return 0; const car = q.auto, hat = a.fight.guard('head'), e = me.bed ? bed.exits(q) : bike || !car ? this.side(q, bike ? -.33 : -.6) : me.mode === 'pass' && a.seats.in ? a.seats.exit(q) : drive.exits(q, me.mode === 'pass' ? a.cabin.seat : null);
    if (!e) return toast(car ? 'Something is in the way. No room to jump here.' : 'No room to jump here.', 1), 1; const back = me.bed ? abs(e[2]) < .6 : car && a.seats.in, s = back ? 0 : sign(e[2] || 1), V = q.v || 0, w = q.w || 0, sx = sin(q.yaw), cz = cos(q.yaw), push = v < STEP ? .35 : car ? 1.2 : 2, X = sx * V + cz * w + (back ? -sx * .5 : cz * s * push), Z = cz * V - sx * w + (back ? -cz * .5 : -sx * s * push), y = me.bed ? me.p.y : (q.y || 0) + (car ? .28 : .35), yaw = q.yaw;
    if (me.bed) bed.leave({ quiet: 1 }); else if (me.mode === 'drive') { const k = drive.leave(1, 1); this.flap(q, s); this.loose(q, 'auto'); if (k) toast(k); } else if (bike) { const k = a.dismount(1); this.loose(q, 'bike', -s); if (k) toast(k); } else { if (car) this.flap(q, s); a.hopOff(1); }
    me.p.set(e[0], y, e[1]); me.yaw = yaw; this.fall(X, Z, hat, V < 0 ? -s : s); a.save(); return 1;
  }
  // the one in front has gone, and the motorcycle with him on it goes over
  thrown(q) { const { a } = this, { me } = a, v = q.v || this.last || 5, hat = a.fight.guard('head'), e = this.side(q, -.6), y = (q.y || 0) + .35, yaw = q.yaw; a.hopOff(1); if (e) me.p.set(e[0], y, e[1]); this.fall(sin(yaw) * v, cos(yaw) * v, hat, e ? e[2] : 0); a.toast('The rider is gone.', 1); }
  flap(q, s) { const { a } = this, c = a.cars.live.get(q.id), d = c?.doors.find(o => !o.i && o.s === s) || null; a.snd.play('door'); if (d) { d.to = d.k = .9; setTimeout(() => { d.to = 0; }, 900); } }
  // beside a motorcycle, on whichever side there is room
  side(q, z) { const { city, world, me } = this.a; for (const s of random() < .5 ? [1, -1] : [-1, 1]) for (const x of [.74, .6]) { const [X, Z] = this.a.bikeLocal((x + (q.R?.wide || 0)) * s, z, q); if (city.free(X, Z, .24, 1) && abs(city.floor(X, Z, (q.y || 0) + .4) - (q.y || 0)) < 1.2) return [X, Z, s]; } return null; }

  // ---------- what becomes of him ----------
  // how hard the ground is: 1 is a road
  ground(x, z, y) { const { city, weather } = this.a; if (city.depth(x, z) > .35) return .3; const k = city.kind(x, z), h = FIRM.has(k) || hardK(k) || city.room(x, z, 0, y) || city.inLot(x, z) ? 1 : LOOSE[k] ?? .75; return h * (1 - .3 * min(1, (weather.lies || 0) * 1.3)); }
  // X, Z: how he leaves it, in m/s. hat: how much his helmet takes
  // out: the side of the vehicle he comes off, and falls away from
  fall(X, Z, hat = 0, out = 0) {
    const { a } = this, { me, sim, toast, snd, swim } = a, v = hypot(X, Z), dir = v > .05 ? atan2(X, Z) : me.yaw, lv = sim.skill('climb'), tired = sim.s.needs.exertion, x = clamp((v - STEP) / 9, 0, 1.3) * (1 - .3 * lv) * (1 + .3 * tired); me.act = null; me.mode = 'free'; me.v = 0; me.swing = 0; me.safe = max(me.safe || 0, 1); me.phase = random();
    sim.did('climb', min(2, .2 + v * .12)); if (v < STEP) { me.p.y = a.city.floor(me.p.x, me.p.z, me.p.y + .2); me.yaw = dir; me.v = v; snd.play('step', .8); return; }
    me.yaw = v < 6 ? dir : me.yaw; snd.play('rustle', .8); if (!(random() < x * 2.2)) { me.hop = { x: X / v, z: Z / v, v: min(4.8, v), no: 1 }; swim.fall = -1; me.air = 1; me.v = me.hop.v; if (v > 3.6) { sim.add('pain', (v - 3.5) * .014); snd.play('oof', .4); } toast('He lands running.'); return; }
    const k = random() < x * 1.05 ? 'tumble' : 'tuck', s = -out || (random() < .5 ? 1 : -1); this.S = { k, v, dir, s, hat, v0: v, vy: -(k === 'tuck' ? 1.5 : 1.1), st: 'air', t: 0, tt: 0, a: 0, n: 0, lt: 0, spin: (random() - .5) * min(2.2, v * .1), bad: 0 }; Object.assign(F, { k, u: 0, a: 0, w: 0, s });
    a.perform('fling', { dur: 99, tick: () => this.tick(), spin: this.S, off: () => { this.S = null; } });
  }
  // the blow when he comes down. The faster, the likelier that it is a bad one
  land() {
    const { a, S } = this, { me, sim, snd, toast, horde, view } = a, v = S.v0, g = this.ground(me.p.x, me.p.z, me.p.y), lv = sim.skill('climb'), L = a.look(), r = clamp((v - 3) / 26, 0, 1.2) * g ** .7 * (1 - .3 * lv) * (S.k === 'tuck' ? .4 : 1), bad = S.k === 'tumble' && random() < clamp(r * 1.3 - .09), cov = (L.top !== 'none' ? .45 : 0) + (L.legs !== 'none' && !/short/i.test(L.legs) ? .30 : 0) + (L.gloves && L.gloves !== 'none' ? .2 : 0); S.bad = bad; S.r = r; S.g = g;
    snd.play('thud', clamp(.4 + v * .05)); snd.play('oof', clamp(.4 + r * 1.2)); if (!a.calm) view.sh = max(view.sh || 0, min(.32, .08 + v * .012)); horde.noise(me.p.x, me.p.z, 8 + v * .7, 0, 'crash'); this.dust(g, 5 + v * .5);
    if (sim.god) return; sim.add('pain', .03 + .45 * r + (bad ? .15 : 0)); sim.add('stress', .03 + .10 * r); sim.hurt(r * (.05 + .09 * random()) + (bad ? .08 + .46 * r * r * (.7 + .6 * random()) : 0));
    const at = ['left hand', 'right hand', 'left forearm', 'right forearm', 'left thigh', 'shin'], n = min(4, (r * 3.4 * random() + r * .6 + (random() < .5 ? .5 : 0) | 0) + (bad ? 1 : 0)); let cut = 0, got = 0; for (let i = 0; i < n; i++) { const deep = bad && !i || random() < r * .45; if (!deep && random() < cov * .6) continue; sim.wound(deep ? 'cut' : 'scratch', at.splice(random() * at.length | 0, 1)[0]); got++; cut ||= deep; } if (S.k === 'tumble' && random() < r * .55 * (1 - hat01(S.hat))) { sim.wound('cut', 'head'); cut = 1; } else if (S.hat > .5 && S.k === 'tumble' && random() < r) S.saved = 1;
    S.say = S.k === 'tuck' ? got ? 'He rolls and comes up on his feet, with skin missing.' : 'He rolls over his shoulder and comes up on his feet.' : bad ? 'He is badly hurt.' : cut ? 'He is bleeding.' : got ? 'Skin off, nothing worse.' : 'Bruised, nothing worse.'; if (S.saved) S.say += ' The helmet took the worst of it.'; if (sim.s.hp <= 0) S.say = '';
  }
  dust(g, n) { const { a } = this, { me } = a; a.fx.burst('dust', me.p.x, me.p.y + .1, me.p.z, sin(this.S.dir) * .6, cos(this.S.dir) * .6, min(16, n * (g < 1 ? 1.3 : .6)) | 0, .5); }
  tick() {
    const { a, S } = this, { me, city, world, sim, snd, horde } = a; if (!S || !me.act) return; const dt = min(.05, me.act.t - S.lt); S.lt = me.act.t; if (dt <= 0) return; S.t += dt; S.tt += dt; const end = () => { const say = S.say; a.free(); a.anim.key = ''; if (say) a.toast(say, S.bad ? 1 : 0); a.save(); };
    // on the way, and into whatever stands there
    if (S.v > .02) {
      const d = S.v * dt, n = max(1, Math.ceil(d / .22)); for (let i = 0; i < n; i++) { const x = me.p.x + sin(S.dir) * d / n, z = me.p.z + cos(S.dir) * d / n; me.p.x = x; me.p.z = z; world.collide(me.p, .25, a.bikeCircles(), 0, 99); const X = me.p.x - x, Z = me.p.z - z, l = hypot(X, Z); if (l < .002) continue; const into = -(X * sin(S.dir) + Z * cos(S.dir)) / l; if (into > .35 && S.v > 2.5) { const h = S.v * into; snd.play('thud', clamp(h * .12)); a.matter.of(a.matter.ahead(S.dir, .7, me.p.y + .4), clamp(h / 12), me.p); horde.noise(me.p.x, me.p.z, 9 + h, 0, 'crash'); if (!sim.god && S.k === 'tumble') { sim.add('pain', h * .018); sim.hurt(max(0, h - 4) * .016); if (h > 7 && random() < .5) { S.bad = 1; S.say = 'He is badly hurt.'; } } S.v *= .25; S.dir = atan2(X * .8 + sin(S.dir) * .5, Z * .8 + cos(S.dir) * .5); break; } else if (into > .1) S.v *= 1 - into * .3; }
    }
    const f = city.floor(me.p.x, me.p.z, me.p.y + .15), up = me.p.y - f; if (S.st === 'air' || up > .12) { S.vy += 9.81 * dt; me.p.y = max(f, me.p.y - S.vy * dt); if (me.p.y <= f + .001) { if (S.st !== 'air' && S.vy > 4) { snd.play('thud', .8); if (!sim.god) { sim.add('pain', (S.vy - 3.6) * .04); sim.hurt((S.vy - 4) * .018); } } S.vy = 0; } } else { me.p.y = f; S.vy = 0; }
    // into the water, and the swimming takes it from there
    if (city.depth(me.p.x, me.p.z) > .55 && me.p.y < f + .5) { a.swim.splash(me.p.x, me.p.z, min(1.6, .6 + S.v * .06), 26); snd.play('plunge', .8); S.say = ''; return end(); }
    if (S.k === 'tuck') {
      if (S.st === 'air') { F.w = ss(0, .2, S.t); me.yaw += wrap(S.dir - me.yaw) * min(1, dt * 16); if (S.t > .16 && me.p.y <= f + .01) { S.st = 'roll'; this.land(); } } else if (S.st === 'roll') { S.v = max(1.6, S.v - dt * (2.4 + S.v * .35)); S.a = min(TAU, S.a + clamp(S.v / .42, 5.5, 11) * dt); F.w = S.a > 5.2 ? 1 - ss(5.2, TAU, S.a) * .55 : 1; if (S.a >= TAU) { S.st = 'up'; S.t = 0; } } else { F.w = .45 * (1 - ss(0, .3, S.t)); S.v = max(1.2, S.v - dt * 4); if (S.t >= .26) { const v = S.v, d = S.dir; end(); me.v = min(3, v); me.yaw = d; } } return sim.s.hp <= 0 ? a.die?.() : undefined;
    }
    const side = wrap(S.dir - S.s * PI / 2); if (S.st === 'air') {
      F.u = lerp(.35, DOWN, ss(0, .30, S.t)); F.w = ss(.05, .3, S.t); me.yaw += wrap(side - me.yaw) * min(1, dt * 9); S.a += S.s * -2.2 * dt; if (S.t > .22 && me.p.y <= f + .01) { S.st = 'roll'; this.land(); }
    } else if (S.st === 'roll') {
      F.u = DOWN; const s0 = S.v; S.v = max(0, S.v - dt * ((3.4 + S.v * .42) * (1 + (1 - min(1, S.g)) * .8))); me.yaw += wrap(side + sin(S.a * .5) * .22 + S.spin * S.tt * .3 - me.yaw) * min(1, dt * 8); if (S.v > 1.1) { S.a -= S.s * min(12.5, S.v / .26) * dt; const n = abs(S.a) / PI | 0; if (n !== S.n) { S.n = n; snd.play('thud', clamp(.12 + S.v * .035)); snd.play('rustle', .5); this.dust(S.g, 2 + S.v * .4); } } else { const to = round(S.a / TAU) * TAU; S.a = damp(S.a, to, 7, dt); F.w = damp(F.w, 0, 5, dt); if (S.v <= 0 && abs(S.a - to) < .03) { S.a = 0; S.st = 'lie'; S.t = 0; } }
      if (s0 && sim.s.hp <= 0 && S.v < 3) { S.v = 0; return a.die?.(); }
    } else if (S.st === 'lie') { F.w = damp(F.w, 0, 6, dt); if (sim.s.hp <= 0) return a.die?.(); if (S.t > .15 + (S.r || 0) * .7 + (S.bad ? 1.3 : 0)) { S.st = 'up'; S.t = 0; } } else { const T = 1.15 + (S.bad ? .8 : 0) + (S.r || 0) * .4; F.w = 0; F.u = DOWN * (1 - ss(0, T, S.t)); if (S.t >= T) return end(); } F.a = S.a;
  }
  // he turns over as a whole: round his own length along the ground, or head over heels
  turn(H) { const { S } = this, hid = !!S && this.a.eyes.on && S.st !== 'up' && S.st !== 'lie'; if (hid || this.hid) H.visible = !hid; this.hid = hid; if (!S || !S.a) return; const c = S.k === 'tuck' ? .44 : .15, a = S.a, s = sin(a), k = cos(a), y = H.rotation.y; if (S.k === 'tuck') { H.rotateX(a); H.position.y += c - c * k; H.position.x -= sin(y) * c * s; H.position.z -= cos(y) * c * s; } else { H.rotateZ(a); H.position.y += c - c * k + .05 * abs(s); H.position.x += cos(y) * c * s; H.position.z -= sin(y) * c * s; } }

  // through his own eyes: low over the ground, tipping with him, and not from inside his jacket
  eye(dt) { const { S, a } = this, E = this.E ??= { w: 0, y: 1, nod: 0, roll: 0 }, on = S && S.st !== 'up' && S.st !== 'lie', calm = a.calm ? .25 : 1; E.w = on ? min(1, E.w + dt * 9) : max(0, E.w - dt * 4); if (on) { const u = sin(S.a / 2); E.y = damp(E.y, S.k === 'tuck' ? 1.0 - .5 * abs(u) : lerp(1.3, .34, ss(0, .3, S.t + (S.st === 'roll' ? 1 : 0))), 14, dt); E.nod = S.k === 'tuck' ? -1.0 * abs(u) * calm : 0; E.roll = S.k === 'tuck' ? 0 : sin(S.a) * .6 * calm; } else { E.nod = damp(E.nod, 0, 8, dt); E.roll = damp(E.roll, 0, 8, dt); if (!E.w) E.y = 1.3; } return E.w > 0 || abs(E.roll) + abs(E.nod) > .002 ? E : null; }

  // ---------- what becomes of the vehicle ----------
  // s: which way a motorcycle goes over, away from him
  loose(q, k, s = random() < .5 ? 1 : -1) {
    const { a } = this, i = k === 'bike' ? a.bs.indexOf(q) : q.id, r = k === 'bike' ? a.sim.s.bikes[i] : q.auto, v = abs(q.v), key = k === 'bike' ? 'v|bike' + i : 'v|auto|' + i; q.go = { k, i, r, key, t: 0, v0: v, pull: (random() - .5) * .22, s, up: clamp((v - 1) * .10, .25, 1.6), spin: (random() - .5) * 2.4, hit: new Set() }; r.rl = 1; this.L.set(key, q); q.brake = q.lk = q.hb = 0; q.thr = 0; q.to = null; a.net.soon?.(k === 'bike' ? 'bikes' : 'autos', 0);
  }
  // it stands, or it lies
  still(q) {
    const g = q.go; if (!g) return; const { a } = this; q.go = null; q.v = q.w = q.dist = 0; q.spin = q.lk = q.hb = q.brake = q.thr = 0; q.up = 0; delete g.r.rl; this.L.delete(g.key); if (g.k === 'auto') { a.mire.note(q); a.drive.keep(); } a.net.drop(g.key); a.save();
  }
  reset() { for (const q of [...this.L.values()]) { q.go = null; q.v = 0; } this.L.clear(); }
  // nobody is left who looks after it: the game was closed while it rolled. It stays where it got to
  orphans(dt) {
    if ((this.ot = (this.ot || 0) - dt) > 0) return; this.ot = .5; const { a } = this, T = this.lost ??= new Map(), all = [...a.sim.s.bikes.map((r, i) => [a.bs[i], r, 1]), ...a.drive.list.map(c => [c, c.auto, 0])]; for (const [q, r, two] of all) { if (!r?.rl || !q || q.go || q.by || a.drive.at === q || a.riding === q) { T.delete(r); continue; } const at = q.x + q.z * 7, w = T.get(r); if (!w || abs(w[0] - at) > .02) { T.set(r, [at, 0]); continue; } if ((w[1] += .5) < (a.net.on ? 7 : 1)) continue; T.delete(r); delete r.rl; if (two && !q.R.four) r.dn ||= 1; q.v = 0; a.save(); }
  }
  update(dt) {
    this.orphans(dt);
    const { a } = this, { me, net, drive } = a; if (me.mode === 'pass' && abs(a.host?.v || 0) > .5) this.last = a.host.v; for (const q of [...this.L.values()]) { const g = q.go; g.t += dt; if (g.k === 'auto') { const far = hypot(q.x - me.p.x, q.z - me.p.z) > 160; if (q.by || q === drive.at || far) { this.still(q); continue; } const v = q.v; drive.step(dt, g.pull * ss(.4, 2.5, g.t), 0, NOHIT, 0, 0, q); if (abs(q.v) < .28 && abs(v) < .5 || g.t > 60) this.still(q); } else this.coast(q, dt); net.soon?.(g.k === 'auto' ? 'autos' : 'bikes'); }
    a.sim.s.bikes.forEach((r, i) => { const q = a.bs[i]; if (!q || q.go || q.by || r.up) return; if (q.to) { const t = q.to, k = 1 - exp(-dt * 7); q.x = lerp(q.x, t[0], k); q.z = lerp(q.z, t[1], k); q.yaw += wrap(t[2] - q.yaw) * k; if (hypot(t[0] - q.x, t[1] - q.z) < .02) { [q.x, q.z, q.yaw] = t; q.to = null; } } if (r.dn) { const w = this.lifts.get(i) || 0, to = -r.dn * LIE * (1 - w) - .11 * w; q.lean = q.dnT ? w ? to : damp(q.lean, to, 9, dt) : to; q.dnT = 1; q.steer = damp(q.steer, -.42 * r.dn * (1 - w), 6, dt); q.up = 0; q.on = 0; this.rise(q, i, 1 - w); } else if (q.dnT) { q.dnT = 0; q.hang = 0; q.lean = q === a.bike() ? q.lean : a.stood(q); } });
  }
  // a motorcycle on her side rests on bar end and peg: how far that keeps the wheels' line off the ground
  rise(q, i, w) { q.hang = .10 * clamp(w); }
  // on her own two wheels for a bit, then over, and along the ground
  coast(q, dt) {
    const { a } = this, g = q.go, { city, world, snd, horde, fx, sim } = a, B = a.bikes3d[g.i], c = g.r.cond, soft = this.ground(q.x, q.z, q.y) < .9, wet = city.depth(q.x, q.z); let v = abs(q.v); const way = sign(q.v || 1), four = q.R.four; q.dist = q.v * dt; q.w = (q.w || 0) * (1 - min(1, dt * 3)); if (q.man) q.man = q.man > .01 ? q.man * (1 - min(1, dt * 7)) : 0; if (four) { /* it stays on its wheels and rolls out */ v -= (.9 + v * .06 + (soft ? 1.4 : 0)) * dt; v += sin(q.tip || 0) * 4 * dt; q.steer = (q.steer || 0) * (1 - min(1, dt * 2)) + g.pull * .2 * dt; q.lean = q.roll || 0; q.yaw += v * Math.tan(q.steer) / 1.24 * dt; if (v < .25) v = 0; } else if (g.t < g.up && !g.down) { const u = g.t / g.up; v -= (.9 + v * .05 + (soft ? 2 : 0)) * dt; q.lean = -g.s * LIE * .28 * u ** 3 + sin(g.t * 8.5) * .05 * (1 - u * .5); q.steer = -q.lean * .6; q.yaw -= q.lean * v * .10 * dt; } else {
      g.down ??= 0; g.down += dt; const u = ss(0, .38, g.down); q.lean = lerp(-g.s * LIE * .28, -g.s * LIE, u); q.steer = damp(q.steer, -.42 * g.s, 8, dt); this.rise(q, g.i, u); if (u >= 1 && !g.lay) { g.lay = 1; if (q.on) { q.on = 0; q.rpm = 0; snd.play('cough', .5); } snd.play('clang', clamp(.35 + v * .05)); snd.play('thud', .5); horde.noise(q.x, q.z, 11 + v, .1, 'crash'); fx.burst('dust', q.x, q.y + .1, q.z, 0, 0, 8, .5); this.hurt(B, c, v * .010); } if (g.lay) { q.dist *= .3; v -= (soft ? 7.5 : 4.4) * dt; q.yaw += g.spin * clamp(v / 9) * dt; if (v > 2 && !soft && (g.sc = (g.sc || 0) - dt) < 0) { g.sc = .09; const [x, z] = a.bikeLocal(g.s * .5, .1, q); fx.burst('brass', x, q.y + .05, z, -sin(q.yaw) * .3, -cos(q.yaw) * .3, 2, .45); } if (v > 1.5 && (g.sn = (g.sn || 0) - dt) < 0) { g.sn = .34; snd.play('rustle', .4); snd.play('clank', clamp(v * .03, .08, .4)); } } }
    if (wet > .1) v -= v * min(1, dt * wet * 5); v = max(0, v); const d = g.d ??= q.yaw + (way < 0 ? PI : 0); if (!g.lay) g.d = q.yaw + (way < 0 ? PI : 0); const n = max(1, Math.ceil(v * dt / .25)), others = a.bikeCircles(q); for (let i = 0; i < n && v > 0; i++) { q.x += sin(g.d) * v * dt / n; q.z += cos(g.d) * v * dt / n; for (const [e, f] of g.lay ? [[0, 0]] : four ? [[.38, .58], [-.38, .58], [.38, -.55], [-.38, -.55]] : [[0, .55], [0, -.55]]) { const [x, z] = g.lay ? [q.x, q.z] : a.bikeLocal(e, f, q), p = { x, z, y: q.y }; world.collide(p, g.lay ? .5 : .26, others, 1); const X = p.x - x, Z = p.z - z, l = hypot(X, Z); if (l < .001) continue; q.x += X; q.z += Z; const into = -(X * sin(g.d) + Z * cos(g.d)) / l; if (into > .35) { if (v > 3) { snd.play('hit'); snd.play('clang', clamp(v * .06)); horde.noise(q.x, q.z, 13 + v, .15, 'crash'); this.hurt(B, c, v * .014); } v *= .2; if (!g.lay) g.t = max(g.t, g.up); } } }
    for (const z of horde.foes) { if (z.st === 'dead' || v < 3 || g.hit.has(z) || hypot(z.x - q.x, z.z - q.z) > .95) continue; g.hit.add(z); horde.strike(z, v * 12, sin(g.d), cos(g.d), { knock: 1, push: v * .3, leg: .7 }); snd.play('hit'); v *= .75; g.t = max(g.t, g.up); } q.v = v * way; const was = q.v; a.runDown(q, .52 + q.R.wide, 1.25, -1.25); if (was && !q.v) v = 0;
    if (four) { if (v < .05 || g.t > 40) { q.on = 0; this.still(q); } } else if (g.lay && v < .08) { g.r.dn = g.s; q.dnT = 1; this.still(q); } else if (g.t > 30) { g.r.dn = g.s; this.still(q); }
  }
  hurt(B, c, k) { for (const [p, w] of [['forks', 1], ['headlight', 1.4], ['brakes', .4], ['frontWheel', .5]]) if (c[p] > 0) { c[p] = max(.08, c[p] - k * w * (.5 + random())); B?.setCond(p, c[p]); } }
  // ---------- up again ----------
  lies(i) { return this.a.sim.s.bikes[i]?.dn || 0; }
  raise(i) {
    const { a } = this, q = a.bs[i], r = a.sim.s.bikes[i], { me, sim, toast, carry, net } = a; if (!r?.dn) return; if (q.by || q.go || r.rl) return toast('Not while it moves.', 1); if (carry.lug) return toast('His hands are full.', 1); if (sim.s.needs.exertion > .85) return toast('Out of breath.', 1); a.closePanel();
    const sx = r.dn, key = 'v|bike' + i, spot = d => a.bikeLocal(sx * d, -.05, q), [x, z] = spot(1.30), yaw = q.yaw - sx * PI / 2; a.go([x, z, yaw], () => a.claim(key, () => { a.perform('raise', { skill: 'strong', tick: () => { const k = U.k, [X, Z] = spot(lerp(1.30, .70, k)); me.p.x = X; me.p.z = Z; this.lifts.set(i, k); }, off: () => { const k = this.lifts.get(i) || 0; this.lifts.delete(i); if (k > .97) { delete r.dn; q.lean = -.11; } net.drop(key); a.save(); }, end: () => { this.lifts.set(i, 1); sim.exert(.16 * (1 - .4 * sim.skill('strong'))); a.free(); toast('Back on her stand.'); } }); }, 'Somebody is at it already.'), { ghost: 1 });
  }
}
const hat01 = h => clamp(h * .95);
