// Getting stuck and getting out again: wheels that dig into mud and sand, people who push, and a tow rope from one vehicle to another.
// How deep a car stands in it is c.dug, 0 to 1. It is kept with the car (auto.dug), so everybody sees it. The rope is auto.tow on one of the two: [the other one, which end of this one, which end of that one], 1 the front and -1 the back.
import * as THREE from 'three';
import { body } from './cars.js';
import { SPEC } from './drive.js';
import { CARS } from './street.js';
const { sin, cos, abs, min, max, hypot, PI, atan2, sign, tan } = Math, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, wrap = a => atan2(sin(a), cos(a));
// how long the rope is, how deep is too deep to drive out of, and how many seconds one alone needs to push a plain car out of the worst of it
const ROPE = 4.6, DEEP = .3, ALONE = 24;
const back = K => K.bed ? K.bed[1] : K.S.at(-1)[0], low = t => t[0].toLowerCase() + t.slice(1);
export class Mire {
  constructor(a) { this.a = a; this.tie = null; this.ropes = new Map(); }
  // ---------- sinking in ----------
  // one frame at the wheel. E: the ground, own: how much it bothers this car, ld: what is on it, help: who pushes
  sink(c, E, own, ld, help, dt, go) {
    const v = abs(c.v), need = E.bog * min(1.15, own) * (1 + ld.m * .9) - DEEP, k = clamp(1 - v / 7) * (help ? .05 : 1), most = clamp(need * 3.3); let d = c.dug || 0; if (need > 0 && (go || v > .3) && d < most) d = min(most, d + need * k * (.16 + .75 * (c.spin || 0)) * dt); else if (need <= 0) d -= v * .22 * dt; if (help) d -= help * dt / ALONE / SPEC[c.k].kg * (go ? 2.8 : 1); c.dug = max(0, d);
    if (d > .22 && v < .4 && go) { if ((c.sunk = (c.sunk || 0) + dt) > .9 && !c.told) { c.told = 1; this.a.toast(this.a.net.on ? 'The wheels have dug in. Friends can push, or pull her out on a rope.' : 'The wheels have dug in. Push her out, winch her out, or pull her out with another car.', 1); } } else { c.sunk = 0; if (d < .08) c.told = 0; } this.note(c);
  }
  // written down with the car, so that it lasts and the others see it
  note(c) { const r = c.auto, d = +(c.dug || 0).toFixed(1); if ((r.dug || 0) !== d) r.dug = d; }
  // ---------- pushing ----------
  at(c) { const { net, me } = this.a, L = (net.mates || []).filter(p => p.on && p.card.push?.[0] === c.id).map(p => [p.card.push[1], .8]); if (me.push?.id === c.id && me.act?.key === 'heave') L.push([me.push.s, me.push.k]); return L; }
  // which way they push, all together, and how many there are
  help(c) { const L = this.at(c); return L.length ? { n: L.reduce((n, q) => n + q[1], 0), f: L.reduce((n, q) => n + q[0] * q[1], 0) } : null; }
  noPush(c) { const { a } = this; return a.carry.lug ? 'His hands are full' : a.drive.cond(c).tyres < 0 ? 'She stands on a block' : abs(c.v || 0) > 1.5 ? 'It is moving' : a.city.depth(c.x, c.z) > .7 ? 'The water is too deep' : a.sim.s.needs.exertion > .85 ? 'Out of breath' : ''; }
  push(c, s) {
    const { a } = this, { me, net, sim } = a, no = this.noPush(c); if (no) return a.toast(`${no}.`, 1); a.drive.take(c); a.closePanel(); const x = this.gap(c, s), go = this.spot(c, s, x); a.go([go[0], go[1], go[2]], () => {
      if (this.noPush(c)) return a.free(); const key = 'push|' + c.id, P = me.push = { id: c.id, c, s, x, k: .8 + .5 * sim.skill('strong'), key, own: !net.on, t: 0 }; if (net.on) net.hold(key, ok => { if (me.push === P) P.own = ok; else if (ok) net.drop(key); });
      a.perform('heave', { loop: 1, kind: 'push', skill: 'strong', stop: 'Stop pushing', off: () => { if (P.own) net.drop(key); if (me.push === P) me.push = null; if (!c.by && a.drive.at !== c) { c.v = 0; this.note(c); a.drive.keep(); } a.save(); } });
    }, { ghost: 1 });
  }
  gap(c, s) { const n = this.at(c).filter(q => q[0] === s).length; return [.32, -.32, .62, -.62, 0][min(n, 4)]; }
  spot(c, s, x) { const K = body(c.k), z = s > 0 ? back(K) - .36 : K.S[0][0] + .36, [X, Z] = this.a.cars.world(c, x, z); return [X, Z, c.yaw + (s > 0 ? 0 : PI)]; }
  shove(dt) {
    const { a } = this, { me, sim, city, net } = a, P = me.push; if (!P) return; if (me.act?.key !== 'heave') { me.push = null; if (P.own) net.drop(P.key); return; } const { c } = P, [x, z, yaw] = this.spot(c, P.s, P.x); me.p.set(x, city.floor(x, z, c.y + .6), z); me.yaw = me.face = yaw; me.v = 0; P.t += dt; sim.exert(dt * (.085 - .03 * sim.skill('strong'))); if (sim.s.needs.exertion > .97) { a.toast('Out of breath.', 1); return a.free(); } if (abs(c.v || 0) > 2.6) { a.toast('And away she goes.'); return a.free(); }
    if ((P.g = (P.g || 0) - dt) < 0) { P.g = 1.9 + Math.random(); a.snd.play('rustle', .5); a.horde.noise(x, z, 5, 0, 'pushing'); } if (!P.own && net.on && !c.by && (P.ask = (P.ask || 0) + dt) > 1) { P.ask = 0; net.hold(P.key, ok => { if (me.push === P) P.own = ok; else if (ok) net.drop(P.key); }); }
    // whoever stands behind wheels that spin gets it all
    if (P.s > 0 && c.by && c.hb && !c.lk && abs(c.v) < 3) { const g = a.chassis.ground(x, z, c.y, 1); if (g.soft && g.kind) { me.mud = min(1, (me.mud || 0) + dt * .35); if (me.mud > .3 && !P.mud) { P.mud = 1; sim.add('sad', .03); a.toast('Mud all over him.'); } } }
    if (P.own && !c.by && a.drive.at !== c) this.roll(c, dt);
  }
  // nobody at the wheel: it goes straight, as far as they can move it
  roll(c, dt) {
    const { a } = this, { drive, chassis, world } = a, K = body(c.k), H = this.help(c), S = SPEC[c.k]; if (!H) return; const E = chassis.ground(c.x, c.z, c.y, chassis.own(c)), d0 = c.dug || 0; c.dug = max(0, d0 - H.n * dt / ALONE / S.kg); this.note(c); const kg = S.kg * (1 + chassis.load(c).m), down = sin(c.tip) * 5.2, pull = H.f * .62 / kg + down, hold = .16 + E.roll * .25 + c.dug * 6, top = min(1.35, .5 * abs(H.f) / kg + max(0, down * sign(H.f) - hold) * 2.5); /* a car is heavy: one alone only creeps it along, two are twice as fast, and downhill it goes by itself */ let v = c.v || 0; if (v || abs(pull) > hold) { v += (pull - sign(v || pull) * hold) * dt; if (sign(v) !== sign(c.v || v)) v = 0; } v = clamp(v, -max(top, abs(c.v || 0) - dt), max(top, abs(c.v || 0) - dt)); if (!v) { c.v = 0; const P = a.me.push; if (d0 > .05) this.creak(c, dt); else if (P?.c === c && P.t > 2.5 && !P.told) { P.told = 1; a.toast(H.n > 1.3 ? 'She will not move.' : 'Too heavy for him alone.', 1); } return; }
    const sx = sin(c.yaw), sz = cos(c.yaw), [R, Zs] = CARS[c.k], others = a.bikeCircles(null, c); for (const o of Zs) { if (o * v < 0) continue; const x = c.x + sx * (o + v * dt), z = c.z + sz * (o + v * dt), p = { x, z, y: c.y }; world.collide(p, R - .05, others, 1); if (hypot(p.x - x, p.z - z) > .004) { c.v = 0; return; } } c.v = v; c.x += sx * v * dt; c.z += sz * v * dt; c.roll = (c.roll || 0) + v * dt / K.r; drive.rest(c, dt);
  }
  creak(c, dt) { if ((this.ck = (this.ck || 0) - dt) < 0) { this.ck = 2.4; this.a.snd.play('wade', .3); } }
  // ---------- the rope ----------
  point(c, e) { const K = body(c.k), [x, z] = this.a.cars.world(c, 0, e > 0 ? K.S[0][0] + .06 : back(K) - .06); return [x, c.y + .46 - (e > 0 ? 1 : -1) * sin(c.tip || 0) * 2, z]; }
  car(id) { return this.a.drive.list.find(c => c.id === id); }
  // the other end of it: { c: the other vehicle, mine: which end of this one, its: which end of that one, at: the one it is written down with }
  link(c) { const t = c.auto?.tow; if (t) { const q = this.car(t[0]); if (q) return { c: q, mine: t[1], its: t[2], at: c }; } for (const q of this.a.drive.list) if (q.auto.tow && q.auto.tow[0] === c.id) return { c: q, mine: q.auto.tow[2], its: q.auto.tow[1], at: q }; return null; }
  // is it pulled along by somebody else at this moment
  led(c) { const l = this.link(c); return !!l && !!l.c.by && !c.by; }
  behind(c) { const l = this.link(c); return l && (l.c.by || this.a.drive.at === l.c) ? l.c : null; }
  end(c) { const { p } = this.a.me; return hypot(...[0, 2].map(i => this.point(c, 1)[i] - [p.x, 0, p.z][i])) < hypot(...[0, 2].map(i => this.point(c, -1)[i] - [p.x, 0, p.z][i])) ? 1 : -1; }
  stand(c, e) { const K = body(c.k), [x, z] = this.a.cars.world(c, .3, e > 0 ? K.S[0][0] + .55 : back(K) - .55); return [x, z, c.yaw + (e > 0 ? PI : 0)]; }
  no(c) { const { a } = this; return c.by ? `${a.net.called(c.by)} is in it` : a.carry.lug ? 'His hands are full' : this.link(c) ? 'There is a rope on her already' : ''; }
  choices(c, p, add) {
    if (c.wreck !== undefined) return; const { a } = this, { sim } = a, l = this.link(c), T = this.tie, e = p.id === 'hood' ? 1 : p.id === 'boot' ? -1 : this.end(c), side = e > 0 ? 'front' : 'back', t = T && this.car(T.id); if (p.id === 'boot' || p.id === 'hood' || c.dug > .15 || a.drive.at === c) { const s = p.id === 'hood' ? -1 : 1; add(s > 0 ? 'Push it forward' : 'Push it back', () => this.push(c, s), { sub: c.dug > .15 ? 'Out of the ground. Slow and hard work alone' : 'Somebody at the wheel helps', no: this.noPush(c) }); if (p.id === 'door') add('Push it back', () => this.push(c, -1), { no: this.noPush(c) }); }
    if (l) add('Untie the tow rope', () => this.untie(c), { sub: `To the ${low(a.drive.name(l.c))}` }); else if (T && T.id === c.id) add('Take the rope off again', () => { this.tie = null; a.snd.play('rustle'); }); else if (T && t) { const P = this.point(c, e), Q = this.point(t, T.e), far = hypot(P[0] - Q[0], P[2] - Q[2]) > ROPE + 1.6; add('Tie the other end here', () => this.knot(c, e), { sub: `At the ${side}. The other end is on the ${low(a.drive.name(t))}`, no: this.no(c) || (far ? 'Too far apart. Bring them closer together' : '') }); } else if (sim.n('towrope')) add('Tie the tow rope on', () => this.first(c, e), { sub: `At the ${side}. Then the other end to another vehicle`, no: this.no(c) });
  }
  // both ends are tied where he stands at them
  bow(c, e, then) { const { a } = this, no = this.no(c); if (no) return a.toast(`${no}.`, 1); a.drive.take(c); a.closePanel(); a.go(this.stand(c, e), () => a.perform('kneel', { loop: 0, dur: 2.6, kind: 'work', bar: 'Tying the rope', skill: 'mech', end: () => { a.free(); if (!this.no(c)) then(); } }), { ghost: 1 }); }
  first(c, e) { this.bow(c, e, () => { const { a } = this; if (!a.sim.n('towrope')) return; this.tie = { id: c.id, e }; a.snd.play('rustle'); a.toast('One end is on. Take the other to a second vehicle, close by.'); }); }
  knot(c, e) { this.bow(c, e, () => { const { a } = this, T = this.tie, q = T && this.car(T.id); if (!q || this.link(q) || q === c || !a.sim.n('towrope')) return; a.sim.take({ towrope: 1 }); this.tie = null; c.auto.tow = [q.id, e, T.e]; q.ld = c.ld = null; a.snd.play('rustle'); a.toast('Tied. Drive off gently, in the low gears.'); a.save(); }); }
  untie(c) { const { a } = this, l = this.link(c); if (!l) return; a.closePanel(); a.go(this.stand(c, l.mine), () => a.perform('kneel', { loop: 0, dur: 1.8, kind: 'work', bar: 'Untying the rope', end: () => { a.free(); if (this.link(c)?.at !== l.at) return; l.at.auto.tow = 0; c.ld = l.c.ld = null; a.sim.give({ towrope: 1 }); a.snd.play('rustle'); a.save(); } }), { ghost: 1 }); }
  // c goes, and q comes after on the rope. mine: this player is at the wheel of c, and feels it
  follow(c, dt, mine) {
    const l = this.link(c); if (!l || l.c.by || l.c === this.a.drive.at) return; const { a } = this, q = l.c, K = body(q.k), wb = K.axle[0] - K.axle[1], S = SPEC[q.k], A = this.point(c, l.mine), e = l.its; let B = this.point(q, e), dx = A[0] - B[0], dz = A[2] - B[2], d = hypot(dx, dz); if (d > ROPE + 6) { if (mine) { l.at.auto.tow = 0; a.toast('The rope has come off.', 1); } return; } let v = q.v || 0; const gap = d - ROPE; let go = 0;
    if (gap > 0) { const u = atan2(dx, dz), h = q.yaw + (e > 0 ? 0 : PI), g = wrap(u - h), dug = q.dug || 0; q.steer = clamp(e > 0 ? g : -g, -.6, .6); if (!q.taut) { q.taut = 1; if (mine && abs(c.v) > 1.5) { a.snd.play('thud', min(1, abs(c.v) * .12)); a.view.sh = a.calm ? 0 : max(a.view.sh || 0, .05); } } if (dug > .12) { if (mine) q.dug = max(0, dug - dt * .30 * clamp(.35 + c.thr) * SPEC[c.k].kg / S.kg); go = min(gap, dt * .25 * (1 - dug)); } else { go = min(gap / max(.4, cos(g)), 14 * dt); if (dug) q.dug = max(0, dug - go * .2); } if (mine) this.note(q); q.yaw += go * tan(clamp(g, -.62, .62)) / wb; v = go / max(dt, .004) * e; }
    else { q.taut = 0; v -= sign(v) * min(abs(v), (d < ROPE * .5 ? 9 : 2.2) * dt); go = abs(v) * dt; } const s = sign(v || 1), sx = sin(q.yaw) * s, sz = cos(q.yaw) * s, [R, Zs] = CARS[q.k], others = [...a.bikeCircles(null, q)].filter(o => hypot(o[0] - c.x, o[1] - c.z) > 3.2); if (go > 0) { let ox = 0, oz = 0; q.x += sx * go; q.z += sz * go; for (const o of Zs) { const x = q.x + sin(q.yaw) * o, z = q.z + cos(q.yaw) * o, p = { x, z, y: q.y }; a.world.collide(p, R - .1, others, 1); ox += p.x - x; oz += p.z - z; } if (hypot(ox, oz) > .002) { q.x += ox; q.z += oz; if (ox * sx + oz * sz < -.3 * hypot(ox, oz)) v *= .3; } }
    q.v = v; q.dist = v * dt; q.roll = (q.roll || 0) + q.dist / K.r; a.drive.rest(q, min(dt, .1)); if (!mine) return; B = this.point(q, e); dx = A[0] - B[0]; dz = A[2] - B[2]; d = hypot(dx, dz); const left = d - ROPE; if (left > .02) { const X = dx / d, Z = dz / d, f = sin(c.yaw) * X + cos(c.yaw) * Z; if (c.v * f > 0) { c.v *= 1 - f * f * min(1, dt * 14); c.x -= X * min(left, .5); c.z -= Z * min(left, .5); } }
  }
  // ---------- every frame ----------
  update(dt) {
    const { a } = this, { drive, me } = a; this.shove(dt); if (me.mud) me.mud = max(0, me.mud - dt * (a.sim.s.wet > .5 ? .03 : .0012)); for (const c of drive.list) if (c.by && c.by !== a.net.id) this.follow(c, dt, 0);
    // what somebody else has moved a little way comes there smoothly
    for (const c of drive.list) { const t = c.to; if (!t) continue; if (c.by || c.go || drive.at === c || this.led(c)) { c.to = null; continue; } const k = 1 - Math.exp(-dt * (c.auto.rl ? 7 : 3.2)), X = c.x, Z = c.z; c.x = lerp(c.x, t.x, k); c.z = lerp(c.z, t.z, k); c.yaw += wrap(t.yaw - c.yaw) * k; c.roll = (c.roll || 0) + ((c.x - X) * sin(c.yaw) + (c.z - Z) * cos(c.yaw)) / body(c.k).r; if (hypot(t.x - c.x, t.z - c.z) < .012) { Object.assign(c, { x: t.x, z: t.z, yaw: t.yaw, y: t.y }); c.to = null; } drive.rest(c, min(dt, .1)); }
    if (this.tie) { const c = this.car(this.tie.id), P = c && this.point(c, this.tie.e); if (!c || c.by || me.dead || !a.sim.n('towrope') || hypot(P[0] - me.p.x, P[2] - me.p.z) > 11) { this.tie = null; a.toast('He lets the rope go and rolls it up.'); } } this.draw();
  }
  draw() {
    const { a } = this, seen = new Set(), { p } = a.me; const put = (id, A, B) => { if (hypot(A[0] - p.x, A[2] - p.z) > 70) return; seen.add(id); let m = this.ropes.get(id); if (!m) { m = new THREE.InstancedMesh(new THREE.CylinderGeometry(.017, .017, 1, 5).rotateX(PI / 2), new THREE.MeshLambertMaterial({ color: 0xc9a13a }), 9); m.frustumCulled = false; m.castShadow = true; a.scene.add(m); this.ropes.set(id, m); this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(0, 0, 0, 'YXZ'); this.V = new THREE.Vector3(); this.W = new THREE.Vector3(); } const d = hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]), sag = .5 * Math.sqrt(max(0, ROPE * ROPE - d * d)) * .8, pt = i => { const t = i / 9, x = lerp(A[0], B[0], t), z = lerp(A[2], B[2], t); return [x, max(a.city.floor(x, z, max(A[1], B[1]) + .3) + .02, lerp(A[1], B[1], t) - sag * 4 * t * (1 - t)), z]; }; let q = pt(0); for (let i = 0; i < 9; i++) { const n = pt(i + 1), x = n[0] - q[0], y = n[1] - q[1], z = n[2] - q[2], l = hypot(x, y, z) || .001; m.setMatrixAt(i, this.M.compose(this.V.set((q[0] + n[0]) / 2, (q[1] + n[1]) / 2, (q[2] + n[2]) / 2), this.Q.setFromEuler(this.E.set(-Math.asin(y / l), atan2(x, z), 0)), this.W.set(1, 1, l * 1.03))); q = n; } m.instanceMatrix.needsUpdate = true; };
    for (const c of a.drive.list) { const t = c.auto.tow, q = t && this.car(t[0]); if (q) put(c.id, this.point(c, t[1]), this.point(q, t[2])); } if (this.tie) { const c = this.car(this.tie.id); if (c) put('me', this.point(c, this.tie.e), [p.x + sin(a.me.yaw) * .25, p.y + .85, p.z + cos(a.me.yaw) * .25]); } for (const [id, m] of this.ropes) if (!seen.has(id)) { a.scene.remove(m); m.geometry.dispose(); m.material.dispose(); this.ropes.delete(id); }
  }
}
