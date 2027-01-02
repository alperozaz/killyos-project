// On a bicycle or a skateboard: pedalling and pushing, jumps, tricks and what they are worth, falling off, where they are found, and how friends see it.
import * as THREE from 'three';
import { ANIMS, grasp } from './anims.js';
import { build, points, specOf, isRoll, CYCLES, BOARD, PAINTS, DECKS } from './cycles.js';
import { K, hardK } from './paint.js';
const { sin, cos, abs, min, max, hypot, atan2, sign, sqrt, round, floor, random, PI } = Math, lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, wrap = a => atan2(sin(a), cos(a)), cap = s => s.replace(/^./, c => c.toUpperCase());
const H = (a, b, c = 0) => { const v = sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return v - floor(v); };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), v1 = V(), v2 = V(), q1 = new THREE.Quaternion(), ONE = V(1, 1, 1), rot = { x: a => M2.makeRotationX(a), y: a => M2.makeRotationY(a), z: a => M2.makeRotationZ(a) }, move = (x, y, z) => M2.makeTranslation(x, y, z);
const G = 9.2, HARD = new Set([K.road, K.walk, K.plaza, K.park, K.pier, K.floor, K.lot, K.trade, K.school, K.play, K.town]);
// how well a wheel rolls on what is soft
const SOFT = { [K.grass]: .5, [K.wood]: .5, [K.scrub]: .38, [K.sand]: .22, [K.grave]: .6, [K.pitch]: .75, [K.rock]: .4, [K.farm]: .35, [K.yard]: .65, [K.bare]: .65, [K.dirt]: .8, [K.path]: .85, [K.steps]: .45 };
// n: what it is called, d: how long it takes, p: what it is worth, and what turns: the board or the frame (whip), the board along itself (kick), the bars (bar)
const TRICKS = {
  kick: { n: 'kickflip', d: .47, p: 10, kick: 1 }, heel: { n: 'heelflip', d: .47, p: 11, kick: -1 }, shuv: { n: 'pop shove-it', d: .36, p: 7, whip: .5 }, fshuv: { n: 'frontside shove-it', d: .36, p: 8, whip: -.5 }, tre: { n: '360 flip', d: .56, p: 22, kick: 1, whip: 1 }, laser: { n: 'laser flip', d: .58, p: 26, kick: -1, whip: -1 },
  whip: { n: 'tailwhip', d: .58, p: 18, whip: 1 }, bars: { n: 'barspin', d: .44, p: 12, bar: 1 }, owhip: { n: 'opposite tailwhip', d: .60, p: 21, whip: -1 }, obars: { n: 'opposite barspin', d: .46, p: 14, bar: -1 },
};
// ---------- coming off ----------
// v: how fast he was going, s: which side he goes down on
export const BAIL = { v: 4, s: 1 };
const at = (t, ...k) => { for (let i = 0; i < k.length - 2; i += 2) if (t < k[i + 2]) return lerp(k[i + 1], k[i + 3], ss(k[i], k[i + 2], t)); return k.at(-1); };
ANIMS.bail = { name: 'Come off', dur: 1.75, f: (p, t) => {
  const D = ANIMS.die, u = at(t, 0, .25, .26, 1.35, .80, 1.35, 1.55, .12, 1.75, 0); D.f(p, u); const w = at(t, 0, 0, .12, 1, .30, 1, .62, .3, 1.0, 0), r = BAIL.s; p.hipRZ += r * .35 * at(t, 0, 0, .22, 1, .6, .4, 1.1, 0); p.spRY += r * .4 * w; p.hipY += .10 * at(t, 0, 1, .16, 0); p.hdRY *= 1 - w * .5;
  for (const [s, m] of [['L', 1], ['R', -1]]) { p['h' + s + 'x'] = lerp(p['h' + s + 'x'], .20 + .1 * (m === r), w); p['h' + s + 'y'] = lerp(p['h' + s + 'y'], .05, w); p['h' + s + 'z'] = lerp(p['h' + s + 'z'], .44, w); p['t' + s] = lerp(p['t' + s], .1, w); }
} };
const fresh = () => ({ x: 0, y: 0, z: 0, yaw: 0, v: 0, steer: 0, lean: 0, tip: 0, yr: 0, air: 0, vy: 0, dist: 0, crank: PI / 2, spin: 0, sv: 0, flip: 0, kick: 0, whip: 0, bar: 0, pre: 0, ch: 0, pop: 9, push: 0, pushing: 0, st: -1.45, sw: 0, rev: 0, man: 0, bal: 0, up: 0, land: 0, grab: 0, wob: 0, brake: 0 });

export class Roll {
  constructor(a) { Object.assign(this, { a, q: fresh(), t: 0, mesh: new Map(), tr: null, fl: null, co: null, fly: new Map(), seen: new Set(), lookT: 0, noiseT: 0, clack: 0 }); }
  get it() { return this.a.sim.s.roll || null; }
  get on() { return this.a.me.mode === 'roll'; }
  get board() { return this.it?.k === 'skate'; }
  // what the camera and his eyes go by
  get seat() { const { q } = this, o = this.S ??= {}; return Object.assign(o, { x: q.x, y: q.y, z: q.z, v: q.v, yr: q.air ? 0 : q.yr, lean: this.board ? q.lean * .4 : q.lean, tip: q.tip - q.man * .5, yaw: q.yaw + q.spin, lights: 0 }); }
  help(fp) { const b = this.board; return [['W', b ? 'Push' : 'Pedal'], ['S', 'Brake'], ['Shift', 'Harder'], ['A D', 'Steer, spin in the air'], ['Space', 'Jump, hold for more'], ['E Q', b ? 'In the air: flip it' : 'In the air: whip, barspin'], ['S E', b ? 'In the air: shove-it' : 'In the air: whip the other way'], ['C', b ? 'Manual, grab in the air' : 'Wheelie, no hands in the air'], ['Y', b ? 'Shout' : 'Bell'], ['T', fp ? 'View from above' : 'First person'], ['F', 'Get off']]; }
  reset() { if (this.on) this.a.me.mode = 'free'; this.tr = this.fl = this.co = null; this.fly.clear(); this.seen = new Set(); }
  name(t) { return specOf(t).n; }
  // what to say of its colour in the list
  about(t) { const c = t.k === 'skate' ? ['red', 'black', 'blue', 'cream', 'purple', 'green', 'black'][(t.p || 0) % DECKS.length] : ['red', 'blue', 'yellow', 'black', 'cream', 'green', 'orange', 'purple', 'turquoise', 'silver'][(t.p || 0) % PAINTS.length]; return `${cap(c)}${t.f ? ', flat tyre' : ''}`; }
  // how it stands or lies where somebody left it
  rests(g, t) { const o = this.fly.get(t); g.rotation.order = 'YXZ'; if (o) return; if (t.k === 'cycle') { g.rotation.set(0, t.a || 0, t.l ? 1.40 : -.10); if (t.l) g.position.y += .05; } else { g.rotation.set(0, t.a || 0, t.l ? PI : 0); if (t.l) g.position.y += .145; } }

  // ---------- getting on and off ----------
  // t: lying about, or the board in his hand
  mount(t) {
    const { a } = this, { me, sim, carry, toast, net } = a, s = sim.s; if (me.mode !== 'free' || me.swim) return; if (sim.s.needs.exertion > .97) return toast('Too worn out. Catch his breath first.', 1); a.closePanel(); if (t.w) delete t.w;
    if (s.lug === t) { s.lug = null; this.ride(t, me.p.x, me.p.z, me.yaw, me.p.y); return; } if (a.city.room(t.x, t.z, 0, t.y)) return toast('Not in here. Take it outside first.', 1);
    if (carry.lug) carry.drop(); const S = specOf(t), side = t.k === 'cycle' ? .42 : .34, yaw = t.a || 0; let k = 1; { const c = cos(yaw), n = sin(yaw); if ((me.p.x - t.x) * c - (me.p.z - t.z) * n < 0) k = -1; } const X = t.x + cos(yaw) * side * k - sin(yaw) * .1, Z = t.z - sin(yaw) * side * k - cos(yaw) * .1;
    a.go([X, Z, yaw], () => net.grab('things', t, ok => { if (!s.things.includes(t) || !ok) { a.free(); return toast('Somebody else has it already.', 1); } carry.lose(t); a.free(); this.ride(t, t.x, t.z, yaw, t.y); }), { ghost: 1, near: hypot(me.p.x - X, me.p.z - Z) > 2.2 ? 0 : 0 });
  }
  ride(t, x, z, yaw, y) {
    const { a } = this, { me, sim, arms, toast, coarse, snd, city } = a; if (me.weapon) arms.stowAway(); for (const k of ['x', 'y', 'z', 'a', 'l']) delete t[k]; sim.s.roll = t; me.swing = 0; me.sneak = 0; me.prone = 0; me.from = [me.p.clone(), me.yaw]; me.act = null; me.mode = 'roll'; me.rb = 0; me.v = 0;
    this.q = Object.assign(fresh(), { x, z, yaw, y: city.floor(x, z, y ?? me.p.y) }); this.tr = this.fl = this.co = null; snd.play(t.k === 'skate' ? 'wood' : 'rustle', .6); const S = sim.s; if (!(S.tr ??= {}).told?.[t.k]) { (S.tr.told ??= {})[t.k] = 1; toast(coarse ? 'Stick to ride, Hop to jump, Trick in the air, Use to get off.' : t.k === 'skate' ? 'W to push, S to brake, Shift to push harder. Space jumps: hold it for more. In the air E and Q flip the board, A and D turn. C leans back on the tail. F to get off.' : 'W to pedal, S to brake, Shift to go hard. Space hops: hold it for more. In the air E whips the frame round, Q spins the bars, A and D turn. C lifts the front wheel. F to get off.'); }
  }
  // drop: leave it lying, hand: up into his hand
  leave(drop) {
    const { a, q } = this, t = this.it, { me, sim, city, anim, snd } = a; if (!t) return; if (me.mode === 'roll' && !drop) { if (q.air) return; if (abs(q.v) > (t.k === 'skate' ? 2.6 : 1.4)) return this.off(); } sim.s.roll = null; this.co = this.tr = this.fl = null; const Y = me.mode === 'roll' ? q : { x: me.p.x, y: me.p.y, z: me.p.z, yaw: me.yaw };
    if (t.k === 'skate' && !drop && !sim.s.lug) { sim.s.lug = t; me.p.set(Y.x, city.floor(Y.x, Y.z, Y.y), Y.z); me.yaw = Y.yaw; snd.play('wood', .7); a.carry.now = ''; const T = (sim.s.tr ??= {}).told ??= {}; if (!T.side && !(sim.s.slots[2] && sim.s.slots[3])) { T.side = 1; a.toast(a.coarse ? 'Tap an empty box for his side to hang the board there.' : '3 or 4 hangs the board at his side. The same key takes it in hand again.'); } }
    else { const s = t.k === 'cycle' ? .46 : .32, p = { x: Y.x + cos(Y.yaw) * s, z: Y.z - sin(Y.yaw) * s, y: Y.y }; a.world.collide(p, .27, a.bikeCircles(), 0, 99); Object.assign(t, { x: Y.x, y: city.floor(Y.x, Y.z, Y.y), z: Y.z, a: +wrap(Y.yaw).toFixed(3) }); if (drop && t.k === 'cycle') t.l = 1; sim.s.things.push(t); if (me.mode === 'roll') { me.p.set(p.x, city.floor(p.x, p.z, Y.y), p.z); me.yaw = Y.yaw; } snd.play('set', .5); }
    if (me.mode === 'roll') { me.mode = 'free'; me.v = 0; me.act = null; } a.save();
  }
  // a save made in the saddle, or a world he comes back to: it stands beside him
  settle() { const { me, sim, city } = this.a, t = sim.s.roll; if (!t || this.on) return; sim.s.roll = null; Object.assign(t, { x: me.p.x + cos(me.yaw) * .6, z: me.p.z - sin(me.yaw) * .6, a: me.yaw }); t.y = city.floor(t.x, t.z, me.p.y); sim.s.things.push(t); }
  // the dead have hold of him
  grabbed() { const { q, a } = this; q.v *= .45; if (abs(q.v) < 1.6 || random() < .4) this.bail('Pulled off.', .4); }
  // the thing goes on without him: where it ends up is known at once, and it is seen getting there
  loose(v, dir) {
    const { a, q } = this, t = this.it, { me, sim, city, world } = a; this.co = this.tr = this.fl = null; sim.s.roll = null; me.mode = 'free';
    const p = { x: q.x, y: q.y, z: q.z }; let w = v * (t.k === 'skate' ? 1.05 : .8), Y = dir + (random() - .5) * .7; for (let i = 0; i < 60 && w > .15; i++) { const ox = p.x, oz = p.z; p.x += sin(Y) * w * .05; p.z += cos(Y) * w * .05; world.collide(p, .24, a.bikeCircles(), 1); if (hypot(p.x - ox, p.z - oz) < w * .02) w *= .3; w -= (t.k === 'skate' ? 2.4 : 5.2) * .05; } const F = { x: q.x, y: q.y, z: q.z, yaw: q.yaw + q.spin, t: 0, d: .5 + hypot(p.x - q.x, p.z - q.z) * .14, n: random() < .5 ? 1 : -1 }; Object.assign(t, { x: +p.x.toFixed(3), z: +p.z.toFixed(3), y: city.floor(p.x, p.z, q.y), a: +wrap(Y + random() - .5).toFixed(3), l: t.k === 'cycle' || random() < .4 ? 1 : 0 }); this.fly.set(t, F); sim.s.things.push(t);
  }
  // off it on purpose, and it still moves: run out if he can, rolled over the ground if he is too fast for his legs
  off() {
    const { a, q } = this, { me, sim, swim, toast } = a, v = abs(q.v), L = sim.skill(this.board ? 'skate' : 'cycle'); if (v > 8 && a.clock() - (this.ask ?? -9) > 3.5) { this.ask = a.clock(); return toast(`${round(v * 3.6)} km/h. At this speed he will be badly hurt. ${a.coarse ? 'Tap Use' : 'F'} again to jump.`, 1); }
    if (random() < clamp((v - 3) / 5) * (1 - .4 * L)) return this.bail('Too fast for his legs.', 1.25); const dir = q.yaw + (q.v < 0 ? PI : 0), s = random() < .5 ? 1 : -1, x = q.x + cos(dir) * .3 * s, z = q.z - sin(dir) * .3 * s, free = a.city.free(x, z, .22, 1), y = q.y; this.loose(v, dir); me.p.set(free ? x : q.x, y + .12, free ? z : q.z); me.yaw = dir; me.act = null; me.hop = { x: sin(dir), z: cos(dir), v: min(4.8, v), no: 1 }; me.v = me.hop.v; swim.fall = -.5; me.air = 1; a.snd.play('rustle', .6); a.save();
  }
  // off it, and not on purpose
  bail(why, hard = 1) {
    const { a, q } = this, t = this.it, { me, sim, snd, toast, horde, city, world } = a; if (!t || !this.on) return; const v = max(.8, abs(q.v)), dir = q.yaw + (q.v < 0 ? PI : 0), L = a.look(), sk = t.k === 'skate' ? 'skate' : 'cycle', lv = sim.skill(sk), hat = /helm|riot|brain/.test(L.hat), y0 = q.y;
    this.loose(v, dir);
    me.p.set(q.x, max(city.floor(q.x, q.z, q.y), q.y - .1), q.z); me.yaw = dir; BAIL.v = v; BAIL.s = random() < .5 ? 1 : -1; let s = v * .62; snd.play('oof', .9); snd.play('thud', .8); snd.play(t.k === 'skate' ? 'wood' : 'clang', .7); if (!a.calm) a.view.sh = max(a.view.sh || 0, .18); horde.noise(q.x, q.z, 9 + v, 0, 'crash');
    const k = hard * clamp(v / 7, .15, 1.6) * (1 - .35 * lv); sim.add('pain', .02 + .10 * k); sim.add('stress', .03); sim.hurt(.012 * k); if (random() < .42 * k) sim.wound(random() < .75 ? 'scratch' : 'cut', ['left hand', 'right hand', 'left forearm', 'right forearm', 'shin'][random() * 5 | 0]); else if (!hat && random() < .16 * k) sim.wound('cut', 'head'); if (why) toast(why, 1);
    a.perform('bail', { tick: () => { if (s > .05) { const f = 1 / 60, dt = min(.05, me.act.t - (me.act.lt || 0)); me.act.lt = me.act.t; const ox = me.p.x, oz = me.p.z; me.p.x += sin(dir) * s * dt; me.p.z += cos(dir) * s * dt; world.collide(me.p, .27, a.bikeCircles(), 0, 99); s = max(0, s - dt * (3.5 + s * 2)); } const g = city.floor(me.p.x, me.p.z, me.p.y); me.p.y = me.p.y > g + .02 ? max(g, me.p.y - .09) : g; }, end: () => { a.free(); a.save(); } }); if (sim.s.hp <= 0) a.die?.();
  }

  // ---------- tricks ----------
  score(n, p) { const c = this.co ??= { L: [], p: 0, t: 0 }; c.L.push(n); c.p += p; c.t = .5; }
  cash() {
    const c = this.co; this.co = null; if (!c || !c.L.length) return; const { a } = this, { sim, toast, snd } = a, s = sim.s, R = s.tr ??= {}, N = R.n ??= {}, sk = this.board ? 'skate' : 'cycle', real = c.L.filter(n => !/^(ollie|bunny hop)$/.test(n)); let news = ''; for (const n of real) { const k = n.replace(/\s\d+ s$/, ''); if (!N[k]) news ||= k; N[k] = (N[k] || 0) + 1; }
    const pts = round(c.p * (1 + .5 * (c.L.length - 1))); if (!real.length) return void sim.add('boredom', -.006); sim.did(sk, 2.5 + pts * .12); sim.add('boredom', -min(.14, .012 + pts * .0022)); sim.add('sad', -min(.10, .006 + pts * .0014) - (news ? .03 : 0)); sim.add('stress', -min(.06, pts * .0008)); const best = pts > (R.best || 0); if (best) R.best = pts; toast(`${cap(c.L.join(' + '))}. ${pts} points.${news ? ` His first ${news}.` : best && pts > 20 ? ' His best yet.' : ''}`); snd.play('done', .45); a.draw_?.('health');
  }
  start(k) { const { q, a } = this, T = TRICKS[k], L = a.sim.skill(this.board ? 'skate' : 'cycle'); if (this.tr || this.fl) return; this.tr = { ...T, k, u: 0, d: T.d * (1 - .2 * L), w0: q.whip, k0: q.kick, b0: q.bar }; a.snd.play('swish', .35); }

  // ---------- every step in the saddle ----------
  step(dt, ix, iy, hit) {
    const { a, q } = this, t = this.it, { me, sim, snd, city, world, horde, keys, toast } = a; if (!t) { me.mode = 'free'; return; } const S = specOf(t), bd = t.k === 'skate', sk = bd ? 'skate' : 'cycle', L = sim.skill(sk), tired = sim.s.needs.exertion, run = (keys.ShiftLeft || keys.ShiftRight) && tired < .9, hb = S.wb / 2; me.rb = min(1, me.rb + dt / .42); if (me.rb < 1) ix = iy = 0; const now = a.weather.now || {}, wetRoad = now.rain > .1 && !now.snow ? 1 : 0, white = a.weather.lies || 0;
    const kind = city.kind(q.x, q.z), hard = HARD.has(kind) || hardK(kind) || !!city.room(q.x, q.z, 0, q.y) || city.inLot(q.x, q.z); let soft = hard ? 1 - .35 * min(1, white * 1.4) * (bd ? 1.6 : 1) : SOFT[kind] ?? .7; soft = bd ? hard ? soft : max(.05, (soft - .62) * 1.5) : soft + (1 - soft) * S.rough * .7; this.soft = soft; const wasV = q.v; q.pop += dt; q.land = max(0, q.land - dt * 3.2); q.brake = 0; let pedal = 0;
    const h = f => city.floor(q.x + sin(q.yaw) * f, q.z + cos(q.yaw) * f, q.y), g1 = h(hb), g0 = h(-hb), g = (g1 + g0) / 2, deep = city.depth(q.x, q.z);
    if (!q.air) {
      /* once it rolls, a board carries him over a slight rise */ if (abs(q.v) > .3 || iy > 0) q.v += sin(q.tip) * 8.4 * dt * (soft < .5 || bd && iy <= 0 && q.v > 1 && q.tip < 0 && q.tip > -.06 ? .5 : 1);
      if (bd) this.push(dt, iy, run, S, soft, L, tired); else {
        const top = S.top * (run ? 1.42 : 1) * soft * (1 - .3 * ss(.6, 1, tired)) * (t.f ? .42 : 1) * (1 + .12 * L); if (iy > 0 && !q.man) { pedal = 1; if (q.v < top) q.v += iy * S.go * (run ? 1.35 : 1) * (.45 + .55 * soft) * (1 - max(0, q.v) / top) * dt; } else if (iy > 0) pedal = 1; q.v -= sign(q.v) * min(abs(q.v), (.07 + .006 * q.v * q.v + (1 - soft) * (iy > 0 ? .3 : 2.4) + (t.f ? .8 : 0)) * dt);
        if (iy < 0) { q.brake = 1; if (q.v > .15) q.v = max(0, q.v - iy * -1 * 6.4 * (soft < .6 ? .75 : 1) * (wetRoad ? .72 : 1) * (white > .3 ? .5 : 1) * dt); else q.v = max(-.7, q.v - dt * 1.6); } else if (q.v < 0) q.v = min(0, q.v + dt * 3); const climb = max(0, -sin(q.tip)); if (pedal) { q.crank = (q.crank + max(.25, q.v) * dt / (run ? 1.0 : .84)) % (PI * 2); sim.exert(dt * (run ? .019 * (1 - .45 * L) : .0012) + dt * climb * .10 * (1 - .4 * L) + dt * (1 - soft) * .008); } else { sim.exert(-dt * .028); const k = round((q.crank - PI / 2) / PI) * PI + PI / 2; q.crank = damp(q.crank, k, 7, dt); }
      }
      if (deep > (bd ? .06 : .32)) { q.v *= 1 - min(.9, dt * (bd ? 9 : 3 + deep * 5)); if (deep > (bd ? .16 : .62)) { toast(bd ? 'Water. It does not float with him on it.' : 'Too deep to ride through.', 1); q.v = 0; this.leave(1); return; } if ((this.spl = (this.spl || 0) - dt * abs(q.v)) < 0 && abs(q.v) > .8) { this.spl = .9; a.swim.splash(q.x, q.z, .5, 6); snd.play('wade', .5); } }
      // steering: the bars at walking pace, his weight at speed
      const sp = abs(q.v); if (bd) { const R = lerp(2.1, 1.05, ss(0, 9, sp)) * (1 + .2 * L); q.yr = damp(q.yr, -ix * R * (sp < .5 ? .85 : 1) * (q.man > .1 ? .6 : 1), 7, dt); q.steer = 0; q.lean = damp(q.lean, ix * .15, 9, dt); q.wob = sp > 9 ? min(1.2, q.wob + dt * (sp - 9) * .14 * (1 - .85 * L)) : max(0, q.wob - dt * .7); q.yaw += (q.yr + sin(this.t * 23) * q.wob * .8) * dt; if (q.wob > 1.05) return this.bail('Speed wobble. The board shook him off.', 1.2); }
      else { const mx = lerp(.95, .075, ss(0, 12, sp)) * S.turn * (1 + .15 * L); q.steer = damp(q.steer, -ix * mx, lerp(9, 6, ss(0, 9, sp)), dt); q.yr = clamp(q.v * Math.tan(q.steer) / S.wb, -2.7, 2.7); q.yaw += q.yr * dt; q.lean = damp(q.lean, clamp(-Math.atan(q.v * q.yr / 9.81), -.68, .68) + (sp < .7 && iy <= 0 ? -.09 : 0), 8, dt); if (wetRoad + white > .5 && sp > 6 && abs(q.lean) > .46 && random() < dt * 1.6 * (1 - .7 * L)) return this.bail('The wheels slid out from under him.'); }
      // front wheel up, for as long as he can hold it there
      const want = keys.KeyC && sp > 1.1 && me.rb >= 1 && !q.brake; if (want && !q.man) { q.man = .02; q.bal = (random() - .5) * .3; q.mt = 0; } if (q.man) { q.mt += dt; q.bal += (q.bal * 1.05 * ss(.4, 1.4, q.mt) + (random() - .5) * 3.4 + iy * -1.9) * dt * (1 - .6 * L) + sin(this.t * 3.1) * dt * .3; const up = want && q.bal < 1.05 && sp > .7; q.man = up ? damp(q.man, bd ? .29 + .08 * L + q.bal * .16 : .24 + .80 * L + q.bal * (.16 + .08 * L), lerp(9, 6, L), dt) : damp(q.man, 0, 12, dt); if (up && q.bal < -1) q.bal = -1; if (want && q.bal >= 1.05 && sp > 1.5) return this.bail('Too far back.', .7); if (!up && q.man < .03) { if (q.mt > .8) this.score(`${bd ? 'manual' : 'wheelie'} ${q.mt.toFixed(0)} s`, round(q.mt * 6 * (1 + (bd ? 0 : L)))); q.man = 0; q.mt = 0; } }
      // the jump: the longer he holds it, the deeper he goes and the higher he comes up
      if (keys.Space && me.rb >= 1) { q.ch = min(.34, q.ch + dt); q.pre = damp(q.pre, 1, 14, dt); } else if (q.ch > 0 || hit.has('Space') && me.rb >= 1) { const p = max(.2, q.ch / .34); q.ch = 0; if (tired > .95) toast('Too worn out to jump.', 1); else if (bd && soft < .4) toast('It needs something hard under it to jump.', 1); else this.jump(S.hop * (.72 + .28 * p) * (1 + .15 * L) * (1 - .22 * tired) * (t.f ? .6 : 1) * (.75 + .25 * soft)); } else q.pre = damp(q.pre, 0, 12, dt);
      // small wheels stop dead at a kerb
      if (bd && !q.air && q.v > 1.2) { const r = h(hb + .10) - h(hb - .16); if (r > .075) { if (q.v > 2.9) return this.bail('The wheels hit the kerb. Jump up it next time.', .8); q.v = 0; snd.play('wood', .5); } } if (bd && soft < .3 && q.v > 4.4 && wasV > 4.4) return this.bail('The wheels dug in.', .9);
      if (!q.air) { // over an edge he flies on
        const vy = -sin(q.tip) * q.v - G * dt, y = q.y + vy * dt; if (abs(q.v) > 2.2 && y > g + .045) { q.vy = vy; q.y = y; q.air = dt; q.pop = 9; q.sh = 0; } else { q.y = g; q.tip = damp(q.tip, atan2(g0 - g1, S.wb), bd ? 20 : 15, dt); }
      }
    } else if (this.flight(dt, ix, iy, hit, g, g0, g1, S, bd, L)) return;
    if (this.co && !q.air && !q.man && (this.co.t -= dt) < 0) this.cash();
    if (!bd && q.fak && !q.air) { q.spin = damp(q.spin, q.fak, 7, dt); if (abs(q.spin - q.fak) < .05) { q.spin = 0; q.fak = 0; } }
    // along the ground, and into whatever is there
    q.dist += q.v * dt; const sp = abs(q.v), n = max(1, Math.ceil(sp * dt / .24)), oth = a.bikeCircles(); city.edged = 0; for (let i = 0; i < n; i++) { q.x += sin(q.yaw) * q.v * dt / n; q.z += cos(q.yaw) * q.v * dt / n; for (const f of bd ? [.12] : [hb * .8, -hb * .6]) { const x = q.x + sin(q.yaw) * f, z = q.z + cos(q.yaw) * f, p = { x, z, y: q.y }; world.collide(p, .22, oth, 1); const dx = p.x - x, dz = p.z - z; if (!dx && !dz) continue; q.x += dx; q.z += dz; const l = hypot(dx, dz), into = -(dx * sin(q.yaw) + dz * cos(q.yaw)) / (l || 1) * sign(q.v); if (into > .45 && sp > 4.2) { snd.play('hit', .7); return this.bail(sp > 7 ? 'Straight into it.' : 'Over the front.', 1.1); } if (into > .3) q.v *= .3; } } if (city.edged) a.cordon?.();
    for (const z of horde.foes) { if (z.st === 'dead') continue; const dx = z.x - q.x, dz = z.z - q.z, f = dx * sin(q.yaw) + dz * cos(q.yaw), l = dx * cos(q.yaw) - dz * sin(q.yaw); if (abs(l) > .46 || abs(f) > hb + .35 || q.y > (z.g || 0) + 1.2) continue; const s = sign(l || 1), px = cos(q.yaw) * s, pz = -sin(q.yaw) * s; if (sp > 3 && f * q.v > 0) { if (z.run > this.t) continue; z.run = this.t + .7; horde.strike(z, sp * 5, sin(q.yaw) * .8 + px * .6, cos(q.yaw) * .8 + pz * .6, { knock: min(1, sp / 6), push: sp * .25, leg: .3 }); snd.play('hit'); snd.play('splat', .6); q.v *= .55; if (random() < (bd ? .75 : .42) * (1 - .5 * L)) return this.bail('Hit one, and went over it.', .8); } else { z.x += px * (.48 - abs(l)); z.z += pz * (.48 - abs(l)); q.v *= 1 - min(1, dt * 3); } }
    if (sp > 1) sim.did(sk, dt * min(1.4, .4 + sp / 7)); if (sp > 2.5) { sim.add('boredom', -dt * .0009); sim.add('stress', -dt * .0004); }
    if ((this.noiseT -= dt) < 0 && sp > .8) { this.noiseT = .8; horde.noise(q.x, q.z, bd ? 7 + sp * 1.1 : 2.6 + sp * .42, 0, bd ? 'wheels on the road' : 'a bicycle'); }
    this.sounds(dt, sp, bd, hard, pedal, soft); me.p.set(q.x, q.y, q.z); me.yaw = q.yaw; me.v = 0;
  }
  // one foot on the board, the other on the road
  push(dt, iy, run, S, soft, L, tired) {
    const { q } = this, { sim, snd } = this.a, top = S.top * (run ? 1.42 : 1) * (1 + .14 * L) * (1 - .3 * ss(.6, 1, tired)), P = run ? .64 : .92; if (soft < .3) { if (iy > 0 && q.v < .9 && !q.pushing) { if (!(this.softT > this.t)) { this.softT = this.t + 9; this.a.toast('It will not roll on this. F to pick it up.'); } q.v = damp(q.v, .7 * iy, 3, dt); } q.v -= sign(q.v) * min(abs(q.v), (1 - soft) * 4.6 * dt * (iy > 0 && q.v < .8 ? 0 : 1)); }
    if (!q.pushing && iy > .3 && q.v < top && !q.man && q.ch <= 0 && q.pop > .5 && soft >= .3) { q.pushing = 1; q.push = 0; this.shoved = 0; } if (q.pushing) { const was = q.push; q.push += dt / P; if (q.push > .30 && q.push < .62) q.v += (run ? 6.6 : 4.7) * soft * dt * max(.12, 1 - max(0, q.v) / (top * 1.12)) / P * .92; if (was < .32 && q.push >= .32) { snd.play('step', .55); sim.exert(run ? .0085 * (1 - .45 * L) : .0012); } if (q.push >= 1 || keysUp(this.a) && q.push > .66) { q.pushing = 0; q.push = 0; } } else if (iy <= 0) sim.exert(-dt * .028);
    if (iy < 0) { q.brake = 1; if (q.v > .1) q.v = max(0, q.v - 3.6 * -iy * dt); else q.v = max(-.5, q.v - dt); } else if (q.v < 0) q.v = min(0, q.v + dt * 2); q.v -= sign(q.v) * min(abs(q.v), (.045 + .0045 * q.v * q.v) * dt);
  }
  jump(v) { const { q, a } = this, bd = this.board; q.vy = v + max(0, -sin(q.tip) * q.v); q.air = 1e-3; q.pop = 0; q.sh = 0; q.pushing = 0; q.pre = 0; q.hop = 1; if (q.man > .05 && q.mt > .5) this.score(`${bd ? 'manual' : 'wheelie'} ${q.mt.toFixed(0)} s`, round(q.mt * 6)); q.man = 0; q.mt = 0; a.sim.exert(.022 * (1 - .4 * a.sim.skill(bd ? 'skate' : 'cycle'))); a.snd.play(bd ? 'wood' : 'rustle', .8); if (bd) a.snd.play('step', .6); }
  // off the ground. Gives back 1 when he has come off
  flight(dt, ix, iy, hit, g, g0, g1, S, bd, L) {
    const { q, a } = this, { snd, sim, toast, horde, keys } = a; q.air += dt; q.vy -= G * dt; q.y += q.vy * dt; const left = (q.vy + sqrt(max(0, q.vy * q.vy + 2 * G * (q.y - g)))) / G; q.pre = damp(q.pre, 0, 12, dt); q.steer = damp(q.steer, 0, 8, dt); q.lean = damp(q.lean, 0, 6, dt); q.tip = damp(q.tip, q.pop < 9 ? 0 : clamp(-atan2(q.vy, max(3, abs(q.v))) * .5, -.4, .5), 3.5, dt);
    // turning: only when he goes on asking for it
    if (abs(ix) > .4) q.sh = (q.sh || 0) + dt; const R = (bd ? 6.4 : 5.7) * (1 + .22 * L), step = PI, near = round(q.spin / step) * step, set = left < .17 && abs(q.spin) > 1 && abs(near - q.spin) < 1.45; q.sv = abs(ix) > .4 && q.sh > .09 && !set ? damp(q.sv, -ix * R, 16, dt) : damp(q.sv, clamp((near - q.spin) * (set ? 14 : 9), -R * (set ? 1.5 : 1), R * (set ? 1.5 : 1)), set ? 30 : 18, dt); q.spin += q.sv * dt;
    // tricks
    const E = hit.has('KeyE'), Q = hit.has('KeyQ'), T = hit.has('Strike'), dn = iy < -.3 || keys.KeyS, sh = keys.ShiftLeft || keys.ShiftRight; if (!this.tr && !this.fl && (E || Q || T)) { if (bd) this.start(T ? dn ? 'shuv' : ix < -.4 ? 'heel' : iy > .5 ? 'tre' : 'kick' : E ? dn ? 'shuv' : sh ? 'tre' : 'kick' : dn ? 'fshuv' : sh ? 'laser' : 'heel'); else if (T && dn && left > .55) this.fl = { dir: -1, u: 0, d: max(.62, left * .94) }; else this.start(T ? ix < -.4 ? 'bars' : 'whip' : E ? dn ? 'owhip' : 'whip' : dn ? 'obars' : 'bars'); }
    if (!bd && !this.fl && !this.tr && (hit.has('KeyS') || hit.has('KeyW'))) { if (left > .58) { this.fl = { dir: hit.has('KeyS') ? -1 : 1, u: 0, d: max(.62, left * .94) * (1 - .08 * L) }; snd.play('swish', .5); } else if (left > .3 && !this.said) { this.said = 1; toast('Not high enough to go over. Try it off a ramp or a crest.'); } }
    if (this.tr) { const r = this.tr; r.u = min(1, r.u + dt / r.d); const u = r.u < .5 ? 2 * r.u * r.u * .9 + r.u * .1 : 1 - (1 - r.u) ** 2 * 1.9 + (1 - r.u) * -.05 * 0; const e = clamp(lerp(r.u, ss(0, 1, r.u), .6)); q.kick = r.k0 + (r.kick || 0) * PI * 2 * e; q.whip = r.w0 + (r.whip || 0) * PI * 2 * e; q.bar = r.b0 + (r.bar || 0) * PI * 2 * e; if (r.u >= 1) { this.done_(r); } }
    if (this.fl) { const f = this.fl; f.u = min(1, f.u + dt / f.d); q.flip = f.dir * PI * 2 * lerp(f.u, ss(0, 1, f.u), .35); if (f.u >= 1) { q.flip = 0; this.fl = null; (q.did ??= []).push([f.dir < 0 ? 'backflip' : 'frontflip', 45]); } }
    const gr = keys.KeyC && q.air > .1; q.grab = damp(q.grab, gr ? 1 : 0, 14, dt); if (gr) q.gt = (q.gt || 0) + dt;
    if (q.y > g) return 0;
    // ---------- down again ----------
    const slope = (g1 - g0) / S.wb * q.v, d = slope - q.vy, off = wrap(q.spin - round(q.spin / PI) * PI), half = round(q.spin / PI), air = q.air, did = q.did || []; q.y = g; q.air = 0; q.did = null; this.said = 0; q.sv = 0; q.land = clamp(d / 5, .3, 1); snd.play('thud', clamp(d / 7, .2, 1)); if (bd) snd.play('wood', clamp(d / 6, .3, .9)); if (!a.calm && d > 3.5) a.view.sh = max(a.view.sh || 0, min(.2, d * .022)); horde.noise(q.x, q.z, (bd ? 9 : 6) + d * .6, 0, 'running');
    const r = this.tr, luck = random() < .35 + .5 * L; if (r) { if (r.u > (luck ? .80 : .90)) this.done_(r, did); else return this.bail(bd ? 'The board was still turning.' : 'The bike was still turning.', .9), 1; } if (this.fl) { if (this.fl.u > .88) { did.push([this.fl.dir < 0 ? 'backflip' : 'frontflip', 45]); this.fl = null; q.flip = 0; } else return this.bail('Not all the way round.', 1.6), 1; }
    if (abs(off) > .98 - (1 - L) * .12) return this.bail('Came down sideways.', .9), 1; if (d > 9.5 + 2.5 * L) return this.bail('Too high to land.', 1.5), 1; if (q.grab > .5 && q.gt > .1 && !luck && random() < .5) return this.bail('Held on too long.', .9), 1;
    if (q.gt > .16) did.push([bd ? 'grab' : 'no-hander', round(4 + q.gt * 14)]); q.gt = 0; q.v *= 1 - clamp((d - 4.5) * .05 + abs(off) * .35, 0, .5); const name = did.map(x => x[0]), turnN = abs(half) * 180; let p = did.reduce((s, x) => s + x[1], 0) + (q.hop ? 1 : 0) + round(air > .75 ? (air - .6) * 14 : 0) + [0, 7, 18, 34, 55][min(4, abs(half))] * (did.length ? 1.2 : 1); let n = did.length ? `${turnN ? turnN + ' ' : ''}${name.join(' to ')}` : turnN ? `${turnN}` : bd ? 'ollie' : 'bunny hop'; if (air > .95 && !turnN && !did.length) n = `${air.toFixed(1)} s of air`; if (q.hop || turnN || did.length || air > .95) this.score(n, round(p)); q.hop = 0;
    // half a turn: a board rolls either way, a bicycle has to come round
    if (bd) { if (half % 2) { q.sw ^= 1; q.rev ^= 1; q.st = -q.st; } q.spin = 0; } else if (half % 2) { q.fak = (half + sign(half)) * PI; q.v *= .72; } else q.spin = 0; q.whip = bd ? 0 : 0; q.kick = q.bar = 0; if (!bd) sim.did('cycle', .4); else sim.did('skate', .6); return 0;
  }
  done_(r, did) { const { q } = this; (did || (q.did ??= [])).push([r.n, r.p]); if (r.whip && abs(r.whip) === .5) q.rev ^= 1; q.whip = q.kick = q.bar = 0; this.tr = null; this.a.snd.play('strap', .4); }
  sounds(dt, sp, bd, hard, pedal, soft) {
    const { snd } = this.a, { q } = this, on = !q.air && sp > .25; snd.wheels?.(on ? sp : 0, bd ? hard ? 1 : .35 : .16, bd); if (bd && on && hard && (this.clack -= sp * dt) < 0) { this.clack = 1.5 + random() * .3; snd.n(1500 + random() * 500, 2.5, min(.07, .012 + sp * .006), .03); snd.n(300, 1, min(.06, sp * .006), .04, 'lowpass'); }
    // the freewheel ticks while he rests his legs
    if (!bd && on && !pedal && sp > .8 && (this.clack -= sp * dt) < 0) { this.clack = max(.10, sp / 17); snd.n(4200, 5, .014, .012); } this.chain = !bd && pedal ? sp : 0;
  }
  // what the corner of the screen says of him
  get word() { const { q } = this; return q.air ? 'In the air' : q.man > .1 ? this.board ? 'Manual' : 'Wheelie' : this.co ? `${this.co.p} points` : abs(q.v) < .3 ? 'Standing' : this.a.sim.s.needs.exertion > .85 ? 'Out of breath' : q.brake ? 'Braking' : this.board ? q.pushing ? 'Pushing' : 'Rolling' : 'Riding'; }

  // ---------- how he sits and stands on it ----------
  pose(p) { this.board ? this.stance(p) : this.saddle(p); }
  saddle(p) {
    const { q, a } = this, t = this.it; if (!t) return; const S = specOf(t), sp = abs(q.v), P = points(t, q.crank, q.steer), T = this.t, still = 1 - ss(.5, 1.6, sp), hard = (a.keys.ShiftLeft || a.keys.ShiftRight) && a.keys.KeyW, bmx = t.c === 'bmx', want = q.air || q.pre > .1 || q.man > .1 ? 1 : hard && sp > 1 ? .9 : bmx && sp > 1.2 ? .55 : 0; q.up = damp(q.up, want, 9, this.dt || .016); const up = q.up, air = q.air ? min(1, q.air * 7) : 0, rock = hard && !air ? sin(q.crank) : 0;
    p.hipY = P.seat[1] - .975 + .088 + up * (bmx ? .20 : .11) - .20 * q.pre - .13 * q.land + air * .04; p.hipZ = P.seat[2] - .02 + up * (bmx ? .10 : .20) - .14 * q.pre - air * .12 - min(.42, q.man) * .5; p.hipX = .035 * still * (1 - up) - rock * .03;
    // lean forward just far enough for the arms to reach
    const [hx, hy, hz] = P.hands[0], hipY = .975 + p.hipY; let th = -.05; for (; th < 1.25; th += .04) if (hypot(p.hipZ + .46 * sin(th) - hz, hipY + .46 * cos(th) - hy) < .475) break; th = this.th = damp(this.th ?? th, th, 14, this.dt || .016); p.hipRX = th * .52; p.spRX = th * .56; p.hdRX = -th * .72 - .02 + .55 * max(0, q.man - .25); p.hipRZ = -q.lean * .10 + rock * .04; p.spRZ = -q.lean * .12 - rock * .05; p.hdRZ = q.lean * .45; p.spRY = q.steer * -.3; p.hdRY = 0; p.breath = sin(T * (2 + a.sim.s.needs.exertion * 3)) * .02;
    for (const [s, m, i] of [['L', 1, 0], ['R', -1, 1]]) {
      const [fx, fy, fz] = P.feet[i]; p['f' + s + 'x'] = fx * m; p['f' + s + 'y'] = fy + .112; p['f' + s + 'z'] = fz - .055; p['f' + s + 'p'] = .14 + .16 * sin(q.crank + (m < 0 ? PI : 0)); p['f' + s + 'w'] = .07; p['k' + s] = .16 + (bmx ? .22 : 0) * (1 - up);
      const wide = a => a; if (this.tr?.whip && !this.board) { const u = sin(this.tr.u * PI); p['f' + s + 'y'] += .20 * u; p['f' + s + 'z'] -= .05 * u; p['k' + s] += .25 * u; }
      const off = this.tr?.bar ? sin(clamp((this.tr.u - .06) / .88) * PI) ** .5 : q.grab, back = P.back > .5, [X, Y, Z] = P.hands[i]; grasp(p, s, 1 - off, [X, Y, Z], back ? [m * .10, -.42, .90] : [-m * sin(q.steer) * .3, -.34, .94], back ? [-m * .55, .25, .80] : [-m * cos(q.steer), 0, m * sin(q.steer)], .88); if (off > 0) { p['h' + s + 'x'] = lerp(p['h' + s + 'x'], q.grab > .3 ? .50 : .10, off); p['h' + s + 'y'] = lerp(p['h' + s + 'y'], q.grab > .3 ? -.06 : -.20, off); p['h' + s + 'z'] = lerp(p['h' + s + 'z'], q.grab > .3 ? -.02 : .36, off); } p['e' + s + 'x'] = bmx ? 1.0 : .7; p['e' + s + 'y'] = -.5; p['e' + s + 'z'] = -.7;
    }
    // at a standstill the left foot is on the ground
    if (still > 0 && !air && up < .6) { const w = still * (1 - up); p.fLx = lerp(p.fLx, .30, w); p.fLy = lerp(p.fLy, .098, w); p.fLz = lerp(p.fLz, P.seat[2] + .16, w); p.fLp = lerp(p.fLp, 0, w); p.fLw = lerp(p.fLw, .3, w); p.kL = lerp(p.kL, .5, w); if (!bmx) p.hipY -= .03 * w; }
  }
  stance(p) {
    const { q } = this, S = BOARD, dt = this.dt || .016, sp = abs(q.v), u = q.pushing ? q.push : -1, w = u < 0 ? 0 : ss(0, .20, u) * (1 - ss(.74, 1, u)), sg = q.sw ? 1 : -1, air = q.air ? min(1, q.air * 8) : 0; this.pw = damp(this.pw || 0, w, 16, dt); const goal = sg * lerp(PI / 2 - .10, .22, ss(0, 1, this.pw)); q.st = abs(q.st - goal) > 2.4 ? goal : damp(q.st, goal, 15, dt); const th = q.st, c = cos(th), s = sin(th), F = q.sw ? 'R' : 'L', B = q.sw ? 'L' : 'R', set = (k, bx, bz, y, pitch, yaw) => { const x = bx * c - bz * s, z = bx * s + bz * c; p['f' + k + 'x'] = k === 'L' ? x : -x; p['f' + k + 'y'] = y; p['f' + k + 'z'] = z; p['f' + k + 'p'] = pitch; p['f' + k + 'w'] = yaw; }, deck = S.deck + .102;
    const carve = q.yr * .10, low = .15 + .16 * q.pre + .20 * q.land + .10 * this.pw + (q.man > .1 ? .05 : 0) + (sp > 6 ? .05 : 0) + air * .20 + .06 * (q.brake ? 1 : 0); p.hipY = S.deck + .012 - low; p.hipX = 0; const lift = this.tr && this.tr.kick ? sin(this.tr.u * PI) * .15 : this.tr ? sin(this.tr.u * PI) * .11 : 0;
    // the front foot over the bolts, the back one on the tail or down on the road
    const fx = lerp(0, .015, this.pw), fz = lerp(.185, .13, this.pw); set(F, fx, fz + (air && q.pop < .3 ? .05 : 0), deck + lift, lift * 1.2, lerp(.10, .05, this.pw)); let bx = 0, bz = -.265, by = deck + lift + (q.pre > .1 ? .004 : 0), bp = q.pre * .25; const side = -sg; if (u >= 0) { const a = ss(.04, .30, u), b = ss(.30, .62, u), d = ss(.66, .98, u); bx = lerp(lerp(0, -.23 * side * -1, a), 0, d) * -1; bz = lerp(lerp(lerp(-.265, .20, a), -.42, b), -.265, d); by = u < .62 ? lerp(deck, .098, ss(.12, .30, u)) + .10 * sin(clamp(u / .30) * PI) * (u < .30 ? 1 : 0) : lerp(.098, deck, d) + .09 * sin(d * PI); bp = u > .45 && u < .8 ? .7 * ss(.45, .62, u) * (1 - ss(.66, .8, u)) : 0; bx = side * .24 * ss(.02, .2, u) * (1 - ss(.80, 1, u)) * -1; }
    // braking: the back foot dragged along the road
    if (q.brake && sp > .3 && u < 0) { bx = -side * .20; bz = -.10; by = .112; bp = .12; } set(B, bx, bz, by, bp, .14);
    // his weight: over the front foot when he pushes, over the tail with the front up
    const zc = lerp(-.035, .10, this.pw) - q.man * .45 + (q.pre > .1 ? -.02 : 0); p.hipX = -zc * s * .8 + 0; p.hipZ = zc * c * .8 - .035 * (1 - this.pw); p.hipRX = .10 + low * .55 + this.pw * .10; p.spRX = .16 + low * .75 + this.pw * .16; p.hipRZ = carve * sg * .3; p.spRZ = carve * sg * .4; const look = -th * .62; p.hdRX = -p.hipRX - p.spRX * .75 + .05; p.hdRY = clamp(look * .85, -1.05, 1.05); p.spRY = clamp(look * .35, -.4, .4); p.hipRY = 0; p.kL = p.kR = .30; p.breath = sin(this.t * (2 + this.a.sim.s.needs.exertion * 3)) * .02; const spd = min(1, sp / 6), swing = u >= 0 ? sin(u * PI * 2) : 0;
    for (const [k, m] of [['L', 1], ['R', -1]]) { const front = (k === F) ? 1 : -1; p['h' + k + 'x'] = .20 + .10 * spd + .16 * air + .10 * q.man * 3; p['h' + k + 'y'] = -.42 + .06 * spd + .24 * air + .05 * q.wob; p['h' + k + 'z'] = .10 + .05 * front + swing * .16 * -front * this.pw + .06 * q.wob * sin(this.t * 19); p['e' + k + 'x'] = .7; p['c' + k] = .3; } if (q.grab > .01) { const g = q.grab; p.hipY -= .10 * g; const k = B, m = k === 'L' ? 1 : -1; p.spRX += .30 * g; grasp(p, k, g, [m * .02 + (k === 'L' ? .0 : -.0), S.deck + .03, .13], [0, -.95, .25], [m * -1, 0, .1], .8); }
  }

  // ---------- where everything stands ----------
  // from its own space to the world's. Leaves what the feet stand on to the caller
  frame(q, S, out) { out.makeTranslation(q.x, q.y, q.z).multiply(rot.y(q.yaw + q.spin)).multiply(rot.x(q.tip + (q.pop < .5 && q.air ? this.tilt(q) : 0))); if (q.man > .001) out.multiply(move(0, 0, -S.wb / 2)).multiply(rot.x(-q.man)).multiply(move(0, 0, S.wb / 2)); if (q.flip) out.multiply(move(0, .85, 0)).multiply(rot.x(q.flip)).multiply(move(0, -.85, 0)); return out.multiply(rot.z(q.lean)); }
  // nose up as it leaves the ground, level at the top
  tilt(q) { return -(this.board ? .62 : .42) * sin(clamp(q.pop / .34) * PI) ** 1.2 * (this.board ? 1 : .8); }
  // o: { steer, crank, whip, kick, bar, rev, dist }. root: where the thing as a whole stands
  put(m, root, o) {
    m.root.position.copy(root.p); m.root.quaternion.copy(root.q); const h = m.b.cycle ? m.b.head : 0, y = m.b.cycle ? 0 : BOARD.deck - .02; if (m.b.cycle) { m.piv.position.set(0, 0, h); m.piv.rotation.set(0, o.whip || 0, 0); m.b.g.position.set(0, 0, -h); m.b.pose({ steer: (o.steer || 0) + (o.bar || 0) - (o.whip || 0), crank: o.crank, dist: o.dist }); } else { m.piv.position.set(0, y, 0); m.piv.rotation.set(0, (o.whip || 0) + (o.rev ? PI : 0), 0, 'YXZ'); m.in.rotation.set(0, 0, (o.kick || 0) * (o.rev ? -1 : 1)); m.b.g.position.set(0, -y, 0); }
  }
  model(t) { const root = new THREE.Group(), piv = new THREE.Group(), i = new THREE.Group(), b = build(t); i.add(b.g); piv.add(i); root.add(piv); return { root, piv, in: i, b, key: this.key(t) }; }
  key(t) { return `${t.k}${t.c || ''}${t.p || 0}`; }
  get(o, t) { let m = this.mesh.get(o); if (!m || m.key !== this.key(t)) { m?.root.removeFromParent(); m = this.model(t); this.mesh.set(o, m); this.a.scene.add(m.root); } return m; }
  // him, on what he rides
  place(H, from) {
    const { q } = this, { me } = this.a, S = specOf(this.it); this.frame(q, S, M1).decompose(v1, q1, v2); if (this.board) q1.multiply(Q2.setFromAxisAngle(UP, q.st)); const w = ss(0, 1, me.rb); if (w < 1) { H.position.lerpVectors(from[0], v1, w); H.position.y = lerp(from[0].y, v1.y, w) + sin(w * PI) * .14; H.quaternion.setFromAxisAngle(UP, from[1]).slerp(q1, w); } else { H.position.copy(v1); H.quaternion.copy(q1); }
  }
  // what a friend's game needs besides where his body is
  wire() { const { q } = this, tail = q.whip, b = this.board; return [q.x, q.y, q.z, b ? q.st : 0, b ? wrap(q.kick) : wrap(q.bar), wrap(tail), q.steer, q.v, wrap(q.crank), 0, (q.rev ? 1 : 0) | (b ? 2 : 0)]; }
  // the marks they leave. f: given the one who leaves them, where, how wide, which tread and which of the lines it is
  lines(f) {
    const { a, q } = this, { me } = a, two = (o, t, x, y, z, yaw, k) => { if (abs(o.v) < .12) return; const s = sin(yaw), c = cos(yaw), S = specOf(t), h = S.wb / 2; if (t.k === 'skate') for (const m of [1, -1]) f(o, x + c * .09 * m, z - s * .09 * m, y, .022, 4, m > 0 ? 0 : 1); else { f(o, x - s * h, z - c * h, y, S.r * 1.15, t.c === 'city' ? 2 : 3, 0); if (abs(o.steer || 0) > .05 || abs(o.v) < 3) f(o, x + s * h, z + c * h, y, S.r * 1.15, t.c === 'city' ? 2 : 3, 1); } };
    if (this.on && !q.air) two(q, this.it, q.x, q.y, q.z, q.yaw); for (const p of a.net.who?.values?.() || []) { const W = p.veh; if (!W?.onroll || !W.q || !p.on || !p.H) continue; const P = p.H.group.position; if (P.y > a.city.floor(P.x, P.z, P.y) + .12) continue; v1.set(0, 0, 1).applyQuaternion(p.H.group.quaternion); W.v = W.q.v; W.steer = W.q.steer; two(W, W.t, P.x, P.y, P.z, atan2(v1.x, v1.z) - (W.t.k === 'skate' ? W.q.st : 0)); }
  }
  // ---------- every frame ----------
  update(dt) {
    this.t += dt; this.dt = dt; const { a, q } = this, t = this.it, live = new Set(), { me, net } = a; let far = 0, ear = null; if (t && !this.on && a.playing) this.settle(); else if (t && this.on) { const m = this.get('me', t); live.add('me'); this.frame(q, specOf(t), M1).decompose(v1, q1, v2); this.put(m, { p: v1, q: q1 }, q); }
    for (const p of net.who?.values?.() || []) { const W = p.veh; if (!W?.onroll || !p.on || !p.H || !W.q) continue; const o = W.q, H = p.H.group, m = this.get(p.id, W.t); live.add(p.id); q1.copy(H.quaternion); if (W.t.k === 'skate') q1.multiply(Q2.setFromAxisAngle(UP, -o.st)); W.dist = (W.dist || 0) + (o.v || 0) * dt; { const k = 1.1 - hypot(H.position.x - me.p.x, H.position.z - me.p.z) / 24; if (k > far && abs(o.v) > .3) { far = k; ear = [abs(o.v), min(1, k) * (W.t.k === 'skate' ? .9 : .14), W.t.k === 'skate']; } } this.put(m, { p: H.position, q: q1 }, W.t.k === 'skate' ? { whip: o.whip, kick: o.tw, rev: o.bits & 1 } : { whip: o.whip, bar: o.tw, steer: o.steer, crank: o.crank, dist: W.dist }); }
    if (!this.on) a.snd.wheels?.(...ear || [0, 0]);
    for (const [k, m] of this.mesh) if (!live.has(k)) { m.root.removeFromParent(); m.root.traverse(o => o.geometry?.dispose()); this.mesh.delete(k); }
    // on its way without him
    for (const [t, F] of this.fly) { const g = a.carry.mesh.get(t); F.t += dt / F.d; if (F.t >= 1 || !a.sim.s.things.includes(t)) { this.fly.delete(t); if (F.t >= 1) a.snd.play('set', .35); continue; } if (!g) continue; const u = 1 - (1 - F.t) ** 2, b = abs(sin(F.t * PI * 2.2)) * .22 * (1 - F.t); g.rotation.order = 'YXZ'; g.position.set(lerp(F.x, t.x, u), lerp(F.y, t.y, u) + b + (t.k === 'cycle' ? .05 * u : t.l ? .145 * u : 0), lerp(F.z, t.z, u)); const end = t.k === 'cycle' ? 1.40 : t.l ? PI : 0; g.rotation.set(0, F.yaw + wrap(t.a - F.yaw) * u + F.n * PI * 2 * (1 - u) * (t.k === 'skate' ? .5 : .18), end * u + (t.k === 'skate' ? F.n * PI * 2 * (1 - u) * .6 : 0)); }
    if ((this.lookT -= dt) < 0) { this.lookT = .6; if (a.playing) this.scatter(); }
  }

  // ---------- where they are found ----------
  // by the doors of houses, about playgrounds and parks, and where paths go into the woods. Worked out from the place itself, so that it is the same for everybody
  scatter() {
    const { a } = this, { city, me, sim } = a, s = sim.s; for (const c of city.near) { if (!c.plan || c.laid < c.shops.length || this.seen.has(c)) continue; if (max(abs(c.x + 32 - me.p.x), abs(c.z + 32 - me.p.z)) > 110) continue; this.seen.add(c); if (this.seen.size > 900) this.seen = new Set([...this.seen].slice(-400));
      for (const h of c.shops) { if (h.k !== 'home') continue; const r = H(h.x, h.z, 5); if (r > .075) continue; const n = sin(h.a), m = cos(h.a), k = H(h.x, h.z, 6) < .5 ? 1 : -1; for (const [u, v] of [[1.7, .55], [-1.7, .55], [2.3, .6], [-2.3, .6], [1.6, 1.3], [-1.6, 1.3], [3, 1.4], [-3, 1.4]]) { const x = h.x + m * u * k + n * v, z = h.z - n * u * k + m * v; if (this.leaveAt(x, z, r < .046 ? 0 : 1, h.a + PI / 2 + (H(h.x, h.z, 7) - .5) * .5, H(h.x, h.z, 8), 'h')) break; } }
      const X = c.x / 64, Z = c.z / 64, look = (n, f, f2) => { for (let i = 0; i < n; i++) { const x = c.x + 3 + H(X, Z, 20 + i) * 58, z = c.z + 3 + H(X, Z, 60 + i) * 58; if (f(city.kind(x, z), x, z) && f2(x, z)) return 1; } return 0; };
      if (H(X, Z, 1) < .55) look(26, k => k === K.play || k === K.park, (x, z) => this.leaveAt(x, z, H(X, Z, 2) < .55 ? 1 : 2, H(X, Z, 3) * 6.28, H(X, Z, 4), 'p')); if (H(X, Z, 11) < .10) look(26, k => k === K.school || k === K.pitch || k === K.plaza, (x, z) => this.leaveAt(x, z, H(X, Z, 12) < .6 ? 1 : 2, H(X, Z, 13) * 6.28, H(X, Z, 14), 'p'));
      if (H(X, Z, 31) < .16) look(30, (k, x, z) => k !== K.wood && k !== K.sea && k !== K.water && (k === K.path || k === K.dirt || k === K.grass || k === K.walk || k === K.scrub) && [[4, 0], [-4, 0], [0, 4], [0, -4]].some(([u, v]) => city.kind(x + u, z + v) === K.wood), (x, z) => this.leaveAt(x, z, 3, H(X, Z, 33) * 6.28, H(X, Z, 34), 'w'));
    }
  }
  // what: 0 a bicycle for grown-ups, 1 a skateboard, 2 a BMX, 3 a mountain bike. r: the rest of the luck
  leaveAt(x, z, what, yaw, r, tag) {
    const { city, sim } = this.a, s = sim.s, key = `r${tag}${round(x)},${round(z)}`; if (s.loot[key]) return 1; if (!city.free(x, z, .5) || city.room(x, z, .6) || city.inLot(x, z, 1) || city.depth(x, z) > .02) return 0; const y = city.floor(x, z), n = r * 97 % 1; if (abs(city.floor(x + .5, z) - y) > .2 || abs(city.floor(x, z + .5) - y) > .2) return 0; s.loot[key] = [1, 1]; if (s.things.some(t => t.id === key)) return 1;
    const t = what === 1 ? { k: 'skate', p: r * 7 | 0, l: n < .25 ? 1 : 0 } : { k: 'cycle', c: what === 2 ? 'bmx' : what === 3 ? 'mtb' : r < .45 ? 'city' : r < .8 ? 'mtb' : 'bmx', p: r * 53 % 10 | 0, l: n < .4 ? 1 : 0, ...(n > .72 ? { f: 1 } : 0) }; if (!t.l) delete t.l; if (what === 1) yaw += 1.1; s.things.push({ ...t, id: key, x: +x.toFixed(2), y: +y.toFixed(3), z: +z.toFixed(2), a: +wrap(yaw).toFixed(2), w: 1 }); return 1;
  }
}
const Q2 = new THREE.Quaternion(), keysUp = a => !(a.keys.KeyW || a.keys.ArrowUp);
