// Off the ground: a jump, over a garden wall with one hand on it, and up and over a fence. What can be got over, what it costs, and who else manages it.
import { OVER } from './anims.js';
import { BUILD, widthOf } from './build.js';
import { own, yawOf, local } from './field.js';
const { sin, cos, min, max, abs, hypot, atan2, random } = Math, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, wrap = a => atan2(sin(a), cos(a)), lerp = (a, b, t) => a + (b - a) * t;
// the garden walls and fences of the streets: how high, how thick, what they are called, and whether they tear at the hands
const WALL = { 0: [1.7, .2, 'the wall'], 1: [1.5, .2, 'the fence'], 2: [1.7, .1, 'the wire fence', .3], 3: [1.29, .12, 'the rails'], 4: [1.07, .1, 'the railing'], 6: [1.45, .22, 'the railings', .22], 7: [1.28, .72, 'the hedge', .1], 8: [1.18, .28, 'the wall'], 10: [2.45, .2, 'the palisade'] };
// what somebody built in a yard and can be got over
const BUILT = { rail: 'the railing', dgate: 'the gate', hwall: 'the wall', hdoor: 'the wall', hwin: 'the wall', garage: 'the garage', low: 'the barrier', bed: 'the vegetable bed', spikes: 'the spikes', wire: 'the barbed wire', mesh: 'the fence', wall: 'the wall', gate: 'the gate' };
// as high as one hand and a swing will do, and as high as he can pull himself
export const EASY = 1.34, TOP = 2.12;
export class Leap {
  constructor(a) { Object.assign(this, { a, t: 0, near: null, land: 0 }); }
  // the first thing in the way of someone at (x, z) going (dx, dz), within R metres: { n: name, x, z of the middle of it, dx, dz straight across, d how far, w how thick, top, rip }
  ahead(x, z, dx, dz, R) {
    const { city, base } = this.a; let best = null, bd = R; const put = (px, pz, d, nx, nz, w, h, n, rip) => { if (d >= bd) return; if (nx * dx + nz * dz < 0) { nx = -nx; nz = -nz; } if (nx * dx + nz * dz < .35) return; bd = d; best = { x: px, z: pz, d, nx, nz, w, h, n, rip: rip || 0 }; };
    for (const c of city.around(x, z, R + 1)) { const X = x - c.X, Z = z - c.Z, ex = dx * R, ez = dz * R; for (const w of c.walls) { const W = WALL[w.t]; if (max(X, X + ex) < w.b[0] || min(X, X + ex) > w.b[2] || max(Z, Z + ez) < w.b[1] || min(Z, Z + ez) > w.b[3]) continue; for (let i = 0; i + 3 < w.p.length; i += 2) { const a = w.p[i] - X, b = w.p[i + 1] - Z, p = w.p[i + 2] - w.p[i], q = w.p[i + 3] - w.p[i + 1], D = ex * q - ez * p; if (!D) continue; const t = (a * q - b * p) / D, u = (a * ez - b * ex) / D; if (t < 0 || t > 1 || u < 0 || u > 1) continue; const l = hypot(p, q) || 1; W ? put(x + ex * t, z + ez * t, t * R, -q / l, p / l, W[1], W[0], W[2], W[3]) : put(x + ex * t, z + ez * t, t * R, -q / l, p / l, .2, 9, 'that'); } } }
    for (const s of base.list) { if (s.p !== undefined || s.gone || s.o || !BUILT[s.t] || abs(s.x - x) > R + 4 || abs(s.z - z) > R + 4) continue; if (own(s)) {
        // turned any which way: seen from its own side. A house wall goes up two metres and more, too high for anybody
        const y = this.a.me.p.y, B = BUILD[s.t]; if (s.y > y + 1.6 || s.y + B.h < y + .3) continue; const A = yawOf(s), [u, v] = local(s, x, z), du = dx * Math.cos(A) - dz * Math.sin(A), dv = dx * Math.sin(A) + dz * Math.cos(A), t = dv ? -v / dv : -1; if (t < 0 || t > R || abs(u + du * t) > widthOf(s.t) / 2 + .05) continue; const b = bd; put(x + dx * t, z + dz * t, t, Math.sin(A), Math.cos(A), B.d, B.h, BUILT[s.t], s.t === 'wire' ? .6 : s.t === 'spikes' ? .3 : s.t === 'mesh' ? .15 : 0); if (bd < b) best.y0 = s.y; continue; } const B = BUILD[s.t], v = s.r % 2, off = v ? s.x - x : s.z - z, go = v ? dx : dz, t = go ? off / go : -1; if (t < 0 || t > R) continue; const px = x + dx * t, pz = z + dz * t; if (abs(v ? pz - s.z : px - s.x) > widthOf(s.t) * (s.w || 1) / 2 + .05) continue; put(px, pz, t, v ? 1 : 0, v ? 0 : 1, B.d, B.h, BUILT[s.t], s.t === 'wire' ? .6 : s.t === 'spikes' ? .3 : s.t === 'mesh' ? .15 : 0); }
    if (!best) return null; const o = best, k = min(1, .75 + (o.nx * dx + o.nz * dz) * .25); let cx = lerp(o.nx, dx, .5), cz = lerp(o.nz, dz, .5); const l = hypot(cx, cz) || 1; o.dx = cx / l; o.dz = cz / l; o.k = k; const g = e => city.land(o.x - o.nz * e, o.z + o.nx * e); o.top = (o.y0 ?? max(g(0), (g(.5) + g(-.5)) / 2)) + o.h; return o;
  }
  // room to come down on the far side: [x, z, height of the ground], or null. far: how much further than he must
  beyond(o, far, y) {
    const { world, city, bikeCircles, carry } = this.a, c = o.dx * o.nx + o.dz * o.nz; for (const e of far ? [far, .3, 0] : [.12, 0]) { const d = (o.w / 2 + .42) / max(.5, c) + e, x = o.x + o.dx * d, z = o.z + o.dz * d; if (!city.inside(x, z) || city.room(x, z, 0, y)) continue; const g = city.floor(x, z, max(y, o.top)), q = { x, z, y: g }; world.collide(q, .25, [...bikeCircles(), ...carry.circles()], 0, 99); if (hypot(q.x - x, q.z - z) > .05) continue; const s = (o.w / 2 + .03) / max(.5, c); if (city.crossed(o.x + o.dx * s, o.z + o.dz * s, x, z)) continue; return [x, z, g, d]; } return null;
  }
  // what he could get over from where he is. dx, dz: the way he goes or looks. run: how fast
  look(dx, dz, run = 0) {
    const { me, city } = this.a; if (me.swim || me.air || city.room(me.p.x, me.p.z, 0, me.p.y)) return null; const o = this.ahead(me.p.x, me.p.z, dx, dz, run > 2.4 ? 1.95 : run > .6 ? 1.5 : 1.2); if (!o) return null; o.up = o.top - me.p.y; return o;
  }
  // Space. dx, dz: where he is going, or where he looks when he stands still
  go(dx, dz, moving, run) {
    const { a } = this, { me, sim, toast, carry } = a; if (me.air || me.hop || me.swim || me.bed) return; if (me.swing > .25) return; const tired = sim.s.needs.exertion, o = this.look(dx, dz, moving ? me.v : 0);
    if (o && o.up > .3) { const name = o.n; if (o.up > TOP) return toast(`${cap(name)} is too high.`, 1); if (carry.lug) return toast('Not with his hands full. G puts it down.', 1); if (tired > .92) return toast('Too worn out to get over that.', 1); if (this.over(o, moving && run && me.v > 2.4, moving)) return; if (!moving) return toast('There is no room to come down on the other side.', 1); }
    if (carry.two) return toast('Not with that in his arms.', 1); if (tired > .92) return toast('Too worn out to jump.', 1); if (me.wet > .55) return toast('The water is too deep to jump in.', 1);
    const v = moving ? max(me.v, .9) : 0, s = sim.skill('climb'); me.sneak = 0; me.hop = { x: dx, z: dz, v }; a.swim.fall = -(2.75 + .55 * s) * (carry.lug ? .75 : 1) * (1 - .15 * tired); me.air = 1; me.fk = null; a.arms.dur = 0; sim.exert(.045 * (1 - .4 * s)); a.snd.play('rustle', .5); sim.did('climb', .25);
  }
  // in the air he goes where he jumped, and can bend that only a little
  fly(dt, wx, wz) {
    const { me, eyes, tread } = this.a, h = me.hop, l = hypot(wx, wz); if (l > .1) { h.x += (wx / l - h.x) * min(1, dt * 1.6); h.z += (wz / l - h.z) * min(1, dt * 1.6); const m = hypot(h.x, h.z) || 1; h.x /= m; h.z /= m; if (h.v < 1.2) h.v += dt * 1.8; } me.v = h.v; if (eyes.on) me.yaw += clamp(wrap(me.face - me.yaw), -8 * dt, 8 * dt); else if (h.v > .5) me.yaw += clamp(wrap(atan2(h.x, h.z) - me.yaw), -5 * dt, 5 * dt); tread(dt, h.x, h.z, .27);
    // jumped a step too soon: he takes the wall as he comes to it instead of sliding down it
    if (me.air && !me.swim && !h.no && h.v > .8 && l > .1 && !this.a.carry.lug) { const o = this.ahead(me.p.x, me.p.z, h.x, h.z, .5 + h.v * .06); if (o) { o.up = o.top - me.p.y; const v = me.v; me.v = h.v; if (o.up < TOP && this.over(o, h.v > 2.4, 1)) { me.air = 0; this.a.swim.fall = 0; return; } me.v = v; h.no = 1; } }
    h.v = me.v;
  }
  update(dt) {
    const { me, snd, horde, sim } = this.a; this.land = max(0, this.land - dt); if (me.hop && (!me.air || me.swim || me.mode !== 'free')) { const v = me.hop.v; me.hop = null; if (!me.swim && me.mode === 'free') { this.land = .26; snd.play('step', 1); snd.play('thud', .22); horde.noise(me.p.x, me.p.z, v > 3 ? 8.5 : 5, 0, 'running'); } }
    if ((this.t -= dt) > 0) return; this.t = .14; this.near = null; if (me.mode !== 'free' || me.bed || me.air || me.lie > .3 || this.a.busy()) return; const y = this.a.eyes.on ? me.face : me.yaw, o = this.look(sin(y), cos(y), me.v); if (o && o.up > .3 && o.up < TOP) this.near = o;
  }
  // over it. run: without breaking his stride, on: he means to go on the other side
  over(o, run, on) {
    const { a } = this, { me, sim, snd, horde, look } = a, hard = o.up > EASY, R = !hard && run, at = this.beyond(o, R ? .55 : 0, me.p.y); if (!at) return false; const s = sim.skill('climb'), F = me.p.clone(), [tx, tz, y1] = at, dx = tx - F.x, dz = tz - F.z, d = hypot(dx, dz), ax = o.x - F.x, az = o.z - F.z, A = (ax * dx + az * dz) / d, v0 = me.v, L = hard ? o.top - .80 : o.top + .24 - .95, quiet = me.sneak, drop = F.y - y1; if (o.top - y1 > 4.6) { a.toast('Too far down on the other side.', 1); return true; }
    const dur = (hard ? 2.05 : R ? max(.62, d / max(3.3, v0)) : quiet ? on ? clamp(d / 1.3, .9, 1.35) : 1.35 : on ? clamp(d / 1.75, .72, 1.25) : 1.05) * (1 - (R ? .1 : .28) * s) * (1 + .25 * sim.s.needs.exertion) * (hard && o.up > 1.75 ? 1.2 : 1); Object.assign(OVER, { a: A, d, k: 0, h: o.top, y: F.y, up: 0, v: on ? v0 : 0, ph: me.phase, u: 0, w: o.w }); me.yaw = atan2(dx, dz); me.sneak = 0; me.hop = null; snd.play('rustle', .7); a.arms.dur = 0;
    // before the wall and after it: how far from it he leaves the ground and comes down
    const b0 = min(A, .85), b1 = min(d - A, .8), arc = q => q < 0 ? max(0, 1 - (q / b0) ** 2) : max(0, 1 - (q / b1) ** 2);
    a.perform(hard ? 'scale' : 'hurdle', { kind: 'climb', dur, flow: hard ? .9 : 1, tick: u => {
      const O = OVER; O.u = u; if (hard) { O.k = ss(.03, .36, u) * (A - .24) + ss(.42, .66, u) * .48 + ss(.66, .92, u) * (d - A - .24); O.up = ss(.12, .42, u) - ss(.64, .90, u); me.p.y = u < .5 ? lerp(F.y, L, ss(.12, .42, u)) : lerp(L, y1, ss(.64, .90, u) ** 1.4); }
      else { const e = on ? u : ss(0, 1, u) * .55 + u * .45; O.k = e * d; O.ph = (me.phase + e * d / 2.6) % 1; const q = O.k - A; O.up = arc(q); const g = lerp(F.y, y1, ss(-.35, .45, q)); me.p.y = g + max(.1, L - lerp(F.y, y1, .45)) * O.up; } me.p.x = F.x + dx / d * O.k; me.p.z = F.z + dz / d * O.k; O.y = me.p.y;
      if (u > .4 && !O.said) { O.said = 1; snd.play(o.n === 'the wire fence' || o.n === 'the fence' ? 'fence' : o.n === 'the hedge' ? 'rustle' : 'thud', .3); }
    }, end: () => {
      OVER.said = 0; me.p.set(tx, y1, tz); a.free(); me.phase = OVER.ph; const g = a.going(me.yaw); me.v = g ? min(g, R ? max(2.6, min(v0, 4.1)) : 1.7) : R ? 1.8 : .4; me.sneak = quiet; this.land = R ? .2 : .26; snd.play('step', 1); sim.exert((hard ? .11 : .05) * (1 - .45 * s)); sim.did('climb', hard ? 1.6 : 1); horde.noise(tx, tz, quiet ? 2.5 : R ? 8.5 : hard ? 7 : 4.5, 0, 'running');
      if (drop > 1.6) a.windows.fell([tx, tz]); else if (random() < (hard ? .16 : R ? .10 : .02) * (1 - s) * (1 + sim.s.needs.exertion)) { sim.add('pain', .05); snd.play('oof', .5); me.v *= .4; a.toast('He caught his foot on the way over.'); } const G = look().gloves; if (o.rip && random() < o.rip * (1 - .7 * s) * (G === 'leather' || G === 'moto' ? .1 : G === 'none' ? 1 : .6)) { sim.wound('scratch', random() < .5 ? 'left hand' : 'right hand'); snd.play('tear', .5); a.toast(`${cap(o.n)} tore his hand.`, 1); } a.save();
    } }); return true;
  }
  // one of the dead on his heels: the low wall between them and him that it can fall over. [x, z in front of it, x, z beyond, x, z of the wall, how high]
  low(q, tx, tz) {
    const dx = tx - q.x, dz = tz - q.z, l = hypot(dx, dz); if (l < .4) return null; const { city } = this.a, o = this.ahead(q.x, q.z, dx / l, dz / l, min(l, 7)); if (!o || o.h > 1.46 || o.top - q.g > 1.7) return null; const a = o.w / 2 + .34, x0 = o.x - o.dx * a, z0 = o.z - o.dz * a, x1 = o.x + o.dx * (a + .1), z1 = o.z + o.dz * (a + .1); if (!city.free(x1, z1, .2, 1) || city.solid((q.x + x0) / 2, (q.z + z0) / 2, .2) || city.land(x1, z1) < q.g - 2.5) return null; return [x0, z0, x1, z1, o.x, o.z, o.h];
  }
}
const cap = s => s[0].toUpperCase() + s.slice(1);
