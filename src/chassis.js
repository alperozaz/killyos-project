// What carries a car: a spring at every wheel, the grip of the ground under it, how heavy it is loaded, and what its tyres throw up.
// drive.js decides how hard he pulls, brakes and steers. This says what comes of it.
import { ride } from './rides.js';
import { body } from './cars.js';
import { SPEC } from './drive.js';
import { KIT } from './tuning.js';
import { WET } from './paint.js';
import { LOOKS } from './season.js';
import { KG, LUGS } from './sim.js';
import { partKg } from './spares.js';
const { sin, cos, abs, min, max, hypot, PI, random, atan2, sign, floor, exp } = Math, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, damp = (a, b, k, dt) => lerp(a, b, 1 - exp(-k * dt));
const G = 9.81;
// the ground by its number in the plan (paint.js). grip dry, grip wet, how rough in metres, how much it holds the wheels back in m/s2, how deep it lets them in dry and wet, and what it throws up
const HARD = [.98, .74, .003, 0, 0, 0, ''], SOIL = [.66, .40, .020, .5, 0, .35, 'grass'];
const LAND = {
  0: SOIL, 1: [.62, .38, .032, .7, 0, .45, 'earth'], 2: [.60, .38, .034, .8, 0, .40, 'grass'], 3: [.48, .55, .020, 1.2, .55, .42, 'sand'], 4: [.68, .44, .014, .4, 0, .25, 'grass'], 5: [.80, .60, .003, 0, 0, 0, ''], 7: [.68, .44, .012, .4, 0, .25, 'grass'], 8: [.45, .45, .020, 1.5, .70, .70, 'sand'], 9: [.50, .45, .045, 1.1, .50, .60, 'mud'],
  11: [.80, .58, .045, .4, 0, 0, 'earth'], 12: [.56, .28, .040, 1.0, .10, .80, 'earth'], 13: [.68, .42, .012, .4, 0, .25, 'grass'], 15: [.66, .32, .026, .5, 0, .60, 'earth'], 22: [.72, .42, .022, .2, 0, .30, 'earth'], 23: [.68, .40, .020, .3, 0, .35, 'earth'], 24: [.80, .60, .050, .3, 0, 0, ''],
};
// what dust and dirt look like in the air
const TINT = { sand: [.62, .55, .43], earth: [.45, .37, .28], grass: [.40, .36, .28], mud: [.24, .19, .14], '': [.62, .61, .60] };
// waves: how often it rocks in a second. zeta: how soon that stops. up, down: how far a wheel moves. h: how high the weight sits
const HANG = { sedan: [1.5, .34, .10, .11, .62], taxi: [1.45, .32, .10, .11, .62], hatch: [1.6, .34, .10, .11, .60], suv: [1.3, .30, .17, .17, .86], pickup: [1.35, .27, .17, .17, .84], van: [1.4, .30, .12, .13, .92], truck: [1.5, .24, .16, .15, 1.15], bus: [1.2, .28, .13, .13, 1.2], beetle: [1.35, .28, .12, .13, .60], nine: [2.0, .42, .08, .09, .50], roadster: [1.8, .36, .09, .10, .46], muscle: [1.5, .30, .10, .12, .58], jimny: [1.45, .28, .17, .17, .84], vitara: [1.45, .30, .15, .15, .78], fire: [1.3, .28, .13, .13, 1.3] };
const h2 = (a, b) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); }, noise = (x, z) => { const i = floor(x), j = floor(z), u = x - i, v = z - j, U = u * u * (3 - 2 * u), W = v * v * (3 - 2 * v); return lerp(lerp(h2(i, j), h2(i + 1, j), U), lerp(h2(i, j + 1), h2(i + 1, j + 1), U), W) - .5; };
// stones, ruts and tufts too small to be drawn as land: a wheel feels them all the same
export const bumps = (x, z, r) => r > .004 ? r * (1.3 * noise(x * .55, z * .55) + 1.1 * noise(x * 1.4 + 7, z * 1.4)) : 0;
export class Chassis {
  constructor(a) { this.a = a; this.hiss = 0; }
  // the ground at a place: { mu, rough, roll, bog, kind }. own: how much soft ground bothers what stands on it, 1 for a plain car, 0 for one made for it
  ground(x, z, y, own = 1) {
    const { city } = this.a, lot = city.inLot(x, z), up = !lot && abs(y - city.land(x, z)) > .9, L = lot || up || y !== undefined && city.ramps?.hard(x, z, y) ? HARD : LAND[city.kind(x, z)] || HARD, w = WET.value, sn = up ? 0 : LOOKS.snow.value, soft = L[4] || L[5]; let mu = lerp(L[0], L[1], w); if (sn > .1) mu *= lerp(1, soft ? .62 : .48, min(1, sn * 1.4)); const good = 1 - clamp(own); if (soft || sn > .1) mu += (.86 - mu) * .5 * good;
    return { mu, rough: L[2], roll: (L[3] + sn * .5) * (.35 + .65 * clamp(own)), bog: max(0, lerp(L[4], L[5], w)), kind: L[6], soft: soft ? 1 : 0, wet: w };
  }
  own(c) { return clamp(SPEC[c.k].soft - this.a.drive.gear(c).soft, 0, 1.2); }
  // ---------- what is on it ----------
  // kg: all of it. f, r: how far that presses the front and the back down
  load(c) {
    const t = this.a.clock(); if (c.ld && t - c.ld.t < .7) return c.ld; const { a } = this, s = a.sim.s, S = SPEC[c.k], K = body(c.k), wb = K.axle[0] - K.axle[1]; let F = 0, R = 0; const add = (kg, z) => { const u = clamp((z - K.axle[1]) / wb, -.35, 1.2); F += kg * u; R += kg * (1 - u); };
    if (c.auto && a.cars.key) { const back = K.bed || K.rear || K.lorry ? ((K.bed || K.tub)[0] + (K.bed || K.tub)[1]) / 2 : K.axle[1] - .35, q = s.box[a.cars.key(c, { id: 'boot' })]; if (q) { for (const w of a.cars.big(q)) add(LUGS[w.k] ? partKg(w) || LUGS[w.k].kg[0] + LUGS[w.k].kg[1] * (w.l || 0) : 0, back); for (const i in q.i || {}) add((KG[i] || .3) * q.i[i], back); }
      for (const i of a.haul?.on?.(c) || []) add(ride(s.bikes[i].model).kg, a.haul.spot(c, s.bikes[i].nth || 0)[2]); for (const n of a.seats.taken(c)) add(80, n > 100 ? back : 0); if (a.me.bed && a.bed.car === c) add(80, a.me.bed.z); for (const g in c.auto.kit || {}) { const P = KIT[c.auto.kit[g]]; if (P) add(P.kg * .7, P.at === 'hood' ? K.axle[0] : P.at === 'boot' ? K.axle[1] : 0); } }
    const rope = a.mire.link(c), M = 1150 * S.kg, kg = F + R, w = 2 * PI * this.hang(c)[0], s0 = G / (w * w); return c.ld = { t, kg, m: kg / M + (rope && !rope.c.by ? SPEC[rope.c.k].kg / S.kg * .8 : 0), f: clamp(2 * F / M * s0, -.02, .10), r: clamp(2 * R / M * s0, -.02, .13) };
  }
  hang(c) { const H = HANG[c.k], q = c.auto?.kit?.susp; const O = q === 'low' ? [H[0] * 1.35, .42, .06, .07, H[4] - .05] : q === 'lift' ? [H[0] * .92, H[1], H[2] + .07, H[3] + .09, H[4] + .10] : H, w = 1 - min(1, (c.auto?.c.springs ?? 1) / .6); return w > 0 ? [O[0] * (1 - .12 * w), O[1] * (1 - .6 * w), O[2] * (1 - .55 * w), O[3], O[4]] : O; }
  // ---------- the springs ----------
  // where each wheel is in the car's own space: left front, left back, right front, right back, as they were hung (cars.js)
  spots(c) { const K = body(c.k); return c.sp4 ??= [[.7, K.axle[0]], [.7, K.axle[1]], [-.7, K.axle[0]], [-.7, K.axle[1]]]; }
  // down again after a jump, or hard into a hole. d: m/s downwards. A small one costs nothing, a big one bends springs, holes a tyre or the radiator and hurts who sits in her
  land(c, t, d) {
    const { a } = this, { sim, snd, view } = a, k = c.auto.c, G = a.drive.gear(c), S = SPEC[c.k], kit = c.auto.kit || {}, tough = (kit.susp === 'lift' ? 1.45 : kit.susp === 'low' ? .8 : 1) * (S.soft < .5 ? 1.2 : 1), e = max(0, d / tough - 5.4), L = sim.skill('drive'); if (d > 1.1) { snd.play('thud', clamp(d / 6, .25, 1)); if (!a.calm) view.sh = max(view.sh || 0, min(.3, d * .032)); } if (d > 3) a.horde.noise(c.x, c.z, 12 + d * 1.6, .1, 'a car coming down');
    if (!e) { if (t > .5) { sim.add('boredom', -.05); sim.add('sad', -.02); } if (t > .75) a.toast(`${t.toFixed(1)} seconds in the air.`); return; }
    snd.play('clank'); k.springs = max(.08, (k.springs ?? 1) - e * .06); if (k.tyres > 0) k.tyres = max(.12, k.tyres - e * .035 * (.5 + Math.random())); if (k.radiator > 0) k.radiator = max(.08, k.radiator - max(0, e - .8) * .06 * G.rad); c.auto.hp = max(0, c.auto.hp - e * .012 * G.guard); c.v *= 1 - min(.5, e * .06); const pain = max(0, e - .6) * .05 * (1 - .3 * L); this.jolt(pain); if (pain > .02) for (const p of a.net.mates || []) { const s = p.card.seat; if (s?.k === 'pass' && s.of.i === c.id) a.net.to(p.id, { t: 'jolt', p: +(pain * (s.n > 100 ? 1.6 : 1)).toFixed(3) }); }
    a.toast(k.springs < .3 ? 'The springs are bent. She sits on her wheels now.' : k.tyres < .3 ? 'A tyre burst when she came down.' : k.radiator < .3 && k.radiator > 0 ? 'Something under the nose is leaking.' : e > 2.5 ? 'That landing hurt.' : 'She came down hard.', 1); a.save();
  }
  jolt(p) { const { a } = this; if (!(p > 0)) return; a.sim.add('pain', min(.5, p)); a.sim.add('stress', min(.1, p)); if (p > .28) a.sim.hurt(min(.3, (p - .28) * .8)); if (!a.calm) a.view.sh = max(a.view.sh || 0, min(.3, p * 1.5)); if (p > .05) a.snd.play('oof', .7); }
  flat(c, i) { return !i && c.auto?.c.tyres < .3 ? .05 : 0; }
  // set down where it stands, with nothing moving
  settle(c) { c.vy = c.vt = c.vb = 0; c.air = 0; c.up4 = null; c.g4 = null; }
  // one frame of it. ax: how hard it pulls or brakes, ay: how hard it is thrown sideways, in m/s2
  spring(c, dt, ax = 0, ay = 0) {
    const { city, cars } = this.a; if (!city.square(c.x, c.z)?.plan) return; const [hz, z0, up, down, h] = this.hang(c), P = this.spots(c), L = this.load(c), w = 2 * PI * hz, k = w * w, s0 = G / k, wb = P[0][1] - P[1][1], pf = -P[1][1] / wb / 2, pr = P[0][1] / wb / 2, kp = (wb / 2) ** 2 * .95, kr = .46, D = 2 * z0 * w, sp = abs(c.v || 0), own = this.own(c);
    const G4 = c.g4; if (!G4 || hypot(c.x - c.gx, c.z - c.gz) > 5) { this.settle(c); const m = P.map(([x, z]) => { const [X, Z] = cars.world(c, x, z); return city.floor(X, Z, c.y + .5); }); if (G4) c.y = (m[0] + m[1] + m[2] + m[3]) / 4; c.g4 = P.map(([x, z]) => { const [X, Z] = cars.world(c, x, z); return city.floor(X, Z, c.y + .5); }); }
    P.forEach(([x, z], i) => { const [X, Z] = cars.world(c, x, z), r = sp > .05 ? this.ground(X, Z, c.y, own).rough : null; let g = city.floor(X, Z, c.y + .5); if (r !== null) c.b4 = Object.assign(c.b4 || [0, 0, 0, 0], { [i]: bumps(X, Z, r) }); g += (c.b4?.[i] || 0) - (c.dug || 0) * (i % 2 ? .19 : .16); if (c.y - g > 6) g = c.y - 6; c.g4[i] = damp(c.g4[i], g, 12 + sp * 5, dt); });
    c.gx = c.x; c.gz = c.z; const n = max(1, Math.ceil(dt / .008)), q = dt / n; let y = c.y + .01, tip = c.tip, bank = c.bank, vy = c.vy || 0, vt = c.vt || 0, vb = c.vb || 0, on = 0, hit = 0; const F = [0, 0, 0, 0];
    for (let s = 0; s < n; s++) {
      let fy = 0, ft = 0, fb = 0; on = 0; for (let i = 0; i < 4; i++) {
        const [x, z] = P[i], front = i % 2 === 0, m = front ? pf : pr, e = (front ? L.f : L.r) + this.flat(c, i), B = y - z * tip + x * bank, V = vy - z * vt + x * vb, d = c.g4[i] - B, t = d + s0 - e; if (t <= 0) { F[i] = 0; continue; } on++; let f = t * k - V * D; if (d > up) { f += (d - up) * k * 7 - V * D * 1.5; hit = max(hit, -V); } f = clamp(f, 0, 70) * m; F[i] = f; fy += f; ft -= f * z; fb += f * x;
      }
      const c0 = on / 4; vy += (fy - G) * q; vt += (ft / kp - ax * h / kp * c0) * q; vb += (fb / kr + ay * h / kr * c0 - (bank * k * .35 + vb * D * .3) * c0) * q; vt *= 1 - .25 * q; vb *= 1 - .25 * q; y += vy * q; tip += vt * q; bank += vb * q; tip = clamp(tip, -.75, .75); bank = clamp(bank, -.6, .6);
    }
    // it never falls through what it drives on
    const low = (c.g4[0] + c.g4[1] + c.g4[2] + c.g4[3]) / 4; if (y < low - up - .16) { y = low - up - .16; vy = max(vy, 0); } c.y = y - .01; c.tip = tip; c.bank = bank; c.vt = vt; c.vb = vb; const was = c.air || 0; c.air = on ? 0 : was + dt; c.con = on / 4; if (was > .12 && on) c.landed = { t: was, d: -(c.vy || 0) }; else c.landed = null; c.vy = vy; c.hit = hit; this.wheels(c);
  }
  // how far each wheel hangs down or is pushed up now. Also for a car somebody else drives, from nothing but where it is
  wheels(c, look) {
    const [, , up, down] = this.hang(c), P = this.spots(c), { city, cars } = this.a, o = c.up4 ??= [0, 0, 0, 0]; P.forEach(([x, z], i) => { let g = c.g4?.[i]; if (look || g === undefined) { const [X, Z] = cars.world(c, x, z); g = city.floor(X, Z, c.y + .5) - (c.dug || 0) * (i % 2 ? .19 : .16); } o[i] = clamp(g - (c.y + .01 - z * c.tip + x * c.bank), -down, up + .02); });
  }
  // ---------- sliding ----------
  // the car has turned by a. What it had of speed goes on the way it went, and the tyres pull it round, as hard as they hold: hold in m/s2
  slip(c, a, hold, dt) { const s = sin(a), k = cos(a), v = c.v, w = c.w || 0, was = hypot(v, w); let V = v * k + w * s, W = w * k - v * s; const d = hold * dt; if (abs(W) <= d) { W = 0; V = sign(V || 1) * was; } else W -= sign(W) * d; c.v = V; c.w = W; }
  // ---------- what comes off the wheels ----------
  // how: 0 rolling, 1 spinning or sliding. at: which wheels
  spray(c, dt, how, at = [1, 3]) {
    const { a } = this, sp = hypot(c.v || 0, c.w || 0), wet = a.city.depth(c.x, c.z) > .05; if (wet || (c.air || 0) > .05) return; c.st = (c.st || 0) + dt * (how > .15 ? 24 + 34 * how : sp > 5 ? sp * .55 : 0); if (c.st < 1) return; const n = min(3, c.st | 0); c.st -= n; const P = this.spots(c); for (let j = 0; j < n; j++) {
      const i = at[random() * at.length | 0], [x, z] = P[i], X0 = body(c.k).w - .14, [X, Z] = a.cars.world(c, sign(x) * X0, z - .25), g = this.ground(X, Z, c.y, 1), y = c.g4?.[i] ?? c.y, b = -sin(c.yaw), d = -cos(c.yaw), s = sign(c.v || 1); this.fling(X, Z, y + .06, b * s, d * s, g, how, sp);
    }
  }
  bike(b, dt, how) { const { a } = this, sp = hypot(b.v, b.w || 0); if (a.city.depth(b.x, b.z) > .05) return; b.st = (b.st || 0) + dt * (how > .15 ? 12 + 16 * how : sp > 5 ? sp * .4 : 0); if (b.st < 1) return; b.st = 0; const [X, Z] = a.bikeLocal(0, -.95, b); this.fling(X, Z, b.y + .05, -sin(b.yaw), -cos(b.yaw), this.ground(X, Z, b.y, 1), how * .8, sp); }
  fling(X, Z, y, dx, dz, g, how, sp) {
    const { a } = this, T = TINT[g.kind], mud = g.soft && g.wet > .3 && LOOKS.snow.value < .1; if (!g.kind) { if (how > .3 && g.wet < .5) a.smoke.puff(X, y, Z, dx * .6 + (random() - .5) * .8, dz * .6 + (random() - .5) * .8, 1.6 + 1.6 * how, T); else if (g.wet > .4 && sp > 7) a.smoke.puff(X, y, Z, dx * 1.5, dz * 1.5, .55, [.66, .69, .72]); return; }
    if (LOOKS.snow.value > .12) return a.smoke.puff(X, y, Z, dx * (1 + how * 3) + random() - .5, dz * (1 + how * 3) + random() - .5, .7 + how, [.86, .88, .92]); if (mud) { if (how > .15 || sp > 7 && random() < .5) a.fx.burst('mud', X, y, Z, dx * (.5 + how * 1.6), dz * (.5 + how * 1.6), how > .15 ? 3 : 1, .7 + how * .7); return; }
    a.smoke.puff(X, y, Z, dx * (.6 + how * 1.8) + random() - .5, dz * (.6 + how * 1.8) + random() - .5, (g.kind === 'grass' ? .5 : 1.2) * (.6 + how * 1.2 + min(1, sp / 25)), T); if (how > .5) a.fx.burst('dust', X, y, Z, dx * how, dz * how, 1, .7);
  }
  // ---------- what is heard of it ----------
  // the loudest of all the tyres near him that slide, once a frame
  update(dt) {
    const { a } = this, { p } = a.me; let v = 0, soft = 0, sp = 0; const hear = (q, y) => { const how = max(q.lk ? 1 : 0, q.hb ? .8 : 0, (q.spin || 0) * .8, clamp((abs(q.w || 0) - .8) / 4)); if (how < .1 || q.air > .05) return; const s = hypot(q.v || 0, q.w || 0) + (q.spin || 0) * 8, d = hypot(q.x - p.x, q.z - p.z), k = how * clamp(s / 9) * clamp(1.1 - d / 45); if (k > v) { v = k; sp = s; soft = this.ground(q.x, q.z, y ?? q.y, 1).kind ? 1 : 0; } }; for (const c of a.drive.list) hear(c); for (const b of a.bs) hear(b); a.snd.skid?.(v, soft, sp);
  }
}
