// The animals that are his: a dog or a cat that has come to trust him. It follows him, waits, rides along in a car, is carried if it is small,
// and lives at his base once it has a bed of its own there. A dog gives warning when the dead or strangers come near.
// They are in his own save, s.pets: { i, k: dog or cat, c: coat, n: name, q: trust, x, y, z: where it is, m: what it is at, v: the vehicle it is in and s: the place in it, b: its bed, B: where that stands }.
// m: 'follow' him, 'stay' where it was told, 'wait' where it lost him, 'home' by its bed. What friends' animals do comes over the net and is only drawn here.
import * as THREE from 'three';
import { KIN, FEELS, TRUSTS, grade, figure } from './life.js';
import { DOGS, STANCES } from './dogs.js';
import { COATS } from './critters.js';
import { TOYS } from './fetch.js';
import { HOLD } from './seats.js';
import { seatsOf } from './others.js';
import { body } from './cars.js';
import { LIFT } from './anims.js';
import { TRAITS } from './people.js';
const { sin, cos, PI, min, max, abs, hypot, atan2, random, round } = Math, lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => x < a ? a : x > b ? b : x, any = (a, b) => a + random() * (b - a), wrap = a => atan2(sin(a), cos(a)), r2 = v => round(v * 100) / 100, cap = s => s.replace(/^./, c => c.toUpperCase());
// how many he can look after, how far off they are still there, how long the trail behind him is, how far from its bed one strays
const MOST = 12, SEEN = 70, TRAIL = 140, YARD = 6.5, POSE = Object.keys(STANCES);
// how far off a dog notices: somebody on the move, one of the dead standing still, strangers. Nearer than BARK it barks unless he is sneaking
const NOSE = { walk: 25, still: 12, man: 30 }, BARK = 11, LOUD = 15;
// lying in his arms: what differs from lying on the ground (see POSES in critters.js), how far it is rolled over and tipped up, and where that is from between his hands
const LAP = { cat: { 4: .030, 5: .020, 6: .075, 7: .030, 8: .008, 9: .060, 11: -.005, 12: .0, 14: .005, 15: -.02, 16: -.30, 17: 1.65, 18: 0, 19: 0, 20: -.5, 21: -.2, 22: .3 }, dog: { 5: .03, 8: .01, 11: .0, 14: .01, 16: -.30, 17: 1.45, 18: 0, 20: -.4, 21: -.2, 22: .2 }, roll: 2.1, tip: .30, at: [-.025, .080, -.085] };
export class Pets {
  constructor(a) { Object.assign(this, { a, live: new Map(), guests: new Map(), trail: [], t: 0, sendT: 0, told: new Map(), toastT: -99, was: '' }); }
  get L() { return this.a.sim.s.pets ??= []; }
  get(i) { return this.L.find(p => p.i === i); }
  small(p) { return p.k === 'cat' || !!DOGS[p.c]?.small; }
  // one that has come to trust him, or one from the console
  adopt(c) {
    const { a } = this, { life, toast } = a; if (this.L.length >= MOST) return toast(`${cap(life.name(c))} would come along, but he has ${MOST} mouths to feed already.`);
    const o = life.own[c.key] ??= {}, p = { i: 'p' + random().toString(36).slice(2, 8), k: c.k, c: c.coat, n: o.n || life.called(c), q: max(TRUSTS, o.q || 0), h: o.h, f: o.f, x: r2(c.x), y: r2(c.y), z: r2(c.z), m: 'follow' }; life.own[c.key] = { p: 1 }; life.cats.delete(c.key); this.L.push(p); this.live.set(p.i, this.dress(c, p));
    toast(`${p.n} trusts him now, and comes along. ${this.small(p) ? 'It can be picked up, ride in a car' : 'It can ride in a car'}, and live at his base if it gets a bed there.`); if (c.k === 'dog') life.bark(c, 2, .6); a.save(); return p;
  }
  dress(c, p) { Object.assign(c, { p, key: p.i, st: 'rest', pose: 'sit', t: any(1, 4), sw: any(0, 9), bt: 2, meow: any(9, 40) }); if (c.collar) c.collar.visible = true; return c; }
  make(p) { const c = this.dress(Object.assign(figure(p.k, p.c), { x: p.x, y: p.y, z: p.z, yaw: any(-3, 3), v: 0, u: 0, blink: 0, hY: 0 }), p); c.g.position.set(c.x, c.y, c.z); this.a.scene.add(c.g); this.live.set(p.i, c); return c; }
  drop(i) { const c = this.live.get(i); if (c) { c.g.removeFromParent(); this.live.delete(i); } }
  reset() { for (const i of [...this.live.keys()]) this.drop(i); for (const g of this.guests.values()) g.g.removeFromParent(); this.guests.clear(); this.trail.length = 0; }
  // ---------- vehicles ----------
  // where an animal can be in one: [x, height, z, which place]. On a seat nobody has, and where there are none left on the floor of a bed or a van
  places(c) {
    const H = HOLD[c.k], K = body(c.k), on = seatsOf(c.k).map(([x, z], i) => [x, K.belt - .375 - .12, z + .04, i + 1]).reverse(); return !H || c.k === 'bus' ? on : [...on, [-.38, H.y, H.b + .45, 201], [.38, H.y, H.b + .45, 202], [-.38, H.y, H.b + 1.2, 203], [.38, H.y, H.b + 1.2, 204]];
  }
  // the places animals have in it, his and everybody's. seats.js keeps people off those
  seats(c) { const S = new Set(); for (const p of this.L) if (p.v === c.id) S.add(p.s); for (const g of this.guests.values()) if (g.car === c.id) S.add(g.seat); return S; }
  free(c) { const { a } = this, full = this.seats(c), men = a.seats.taken(c), me = a.me.mode === 'pass' && a.me.host?.of.k === 'auto' && a.me.host.of.i === c.id ? a.me.host.n : 0; return this.places(c).find(q => !full.has(q[3]) && !men.has(q[3]) && q[3] !== me) || null; }
  car(id) { return this.a.drive.list.find(c => c.id === id) || null; }
  // what he sits in, if an animal can ride in it
  get ride() { const { a } = this, { me } = a; return me.mode === 'drive' ? a.drive.at : me.mode === 'pass' && me.host?.of.k === 'auto' ? this.car(me.host.of.i) : me.bed ? this.car(me.bed.of.i) : null; }
  near(x, z, r = 4.5) { let o = null; for (const c of this.a.drive.list) if (c.wreck === undefined) { const d = hypot(c.x - x, c.z - z) - body(c.k).w; if (d < r) { r = d; o = c; } } return o; }
  why(c) { return !c ? 'No vehicle close by' : abs(c.v || 0) > 1 ? 'It is moving' : this.a.keys_.shut(c) ? 'It is locked' : this.free(c) ? '' : 'No room left in it'; }
  board(p, c, stay) { const q = this.free(c), L = this.live.get(p.i); if (!q) return 0; p.v = c.id; p.s = q[3]; if (stay) p.m = 'stay'; if (L) { L.pose = 'sit'; L.st = 'rest'; L.in_ = 1; L.v = 0; } this.a.near(c.x, c.z, 14, v => this.a.snd.play('rustle', v * .6)); this.a.save(); return 1; }
  // out on the ground beside it, where there is room, as near to him as can be
  out(p) {
    const { a } = this, { city, me } = a, c = this.car(p.v), L = this.live.get(p.i); delete p.v; delete p.s; if (!c) return; const K = body(c.k); let b = null, bd = 1e9; for (const [x, z] of [[K.w + .6, 0], [-K.w - .6, 0], [K.w + .6, -1.1], [-K.w - .6, -1.1], [0, K.S[0][0] + .7], [0, -3.4]]) { const [X, Z] = a.cars.world(c, x, z); if (!city.free(X, Z, .2, 1)) continue; const d = hypot(X - me.p.x, Z - me.p.z); if (d < bd) { bd = d; b = [X, Z]; } }
    [p.x, p.z] = b || [me.p.x, me.p.z]; p.y = city.floor(p.x, p.z, me.p.y + .5); if (L) { L.in_ = 0; this.a.scene.add(L.g); Object.assign(L, { x: p.x, z: p.z, y: p.y + .3, yaw: c.yaw, v: 0, st: 'rest', pose: 'stand', t: 1 }); } a.save();
  }
  // ---------- what he can do with one ----------
  menu(c, add) {
    const { a } = this, { me, life } = a, { p } = c, g = x => ({ g: '', ...x }), in_ = p.v && this.car(p.v), car = in_ ? null : this.near(c.x, c.z), lug = a.sim.s.lug; if (!in_) { life.care(c, add); a.fetch.offer(c, add); }
    if (in_) { add(`Let ${p.n} out`, () => { p.m = 'follow'; this.out(p); }, g({ no: abs(in_.v || 0) > 1 ? 'It is moving' : '' })); return this.word(p); }
    if (p.m === 'follow') add('Stay here', () => this.tell(p, 'stay'), g({ sub: 'It waits until he says otherwise' })); else add('Come along', () => this.tell(p, 'follow'), g({ sub: p.m === 'home' ? 'Until it is sent home' : '' }));
    add('Pick it up', () => this.lift(c), g({ sub: 'In both arms', no: !this.small(p) ? 'Too big to carry' : lug ? 'His hands are full' : '' })); add(`Into the ${car ? a.drive.name(car) : 'car'}`, () => this.send(p, car), g({ sub: 'It rides along until he lets it out', no: this.why(car) }));
    const beds = this.beds(c.x, c.z).filter(t => !t.pet || t.pet.i === p.i), b = beds[0]; if (!p.b) add('Give it the pet bed here', () => this.give(b, p), g({ sub: 'Then it lives here', no: b ? '' : 'Needs a pet bed close by. He can build one' })); else if (p.m !== 'home') add('Send it home', () => this.tell(p, 'home'), g({ sub: 'Back to its own bed' })); return this.word(p);
  }
  word(p) { const c = p.v && this.car(p.v); return `${FEELS[grade(p.q)]}. Trust ${p.q | 0} of 100. ${c ? `In the ${this.a.drive.name(c)}` : { follow: 'Comes along with him', stay: 'Stays where he told it to', wait: 'Waits for him here', home: 'Lives here' }[p.m]}`; }
  // on a vehicle: who can get in, who is in it
  cars(c, add) {
    const { a } = this, { me } = a, lug = a.sim.s.lug; for (const p of this.L) { if (p.v === c.id) add(`Let ${p.n} out`, () => { p.m = 'follow'; this.out(p); }, { g: 'Animals', no: abs(c.v || 0) > 1 ? 'It is moving' : '' }); else if (lug?.k === 'pet' && lug.i === p.i) add(`Put ${p.n} in`, () => { this.down(lug); this.board(p, c, 1); a.toast(`${p.n} settles in.`); }, { g: 'Animals', no: this.why(c) }); else if (!p.v && p.m === 'follow' && hypot(p.x - me.p.x, p.z - me.p.z) < 9) add(`Let ${p.n} jump in`, () => this.send(p, c), { g: 'Animals', sub: 'It rides along until he lets it out', no: this.why(c) }); }
  }
  tell(p, m) {
    const { a } = this, L = this.live.get(p.i); p.m = m; if (L) { L.st = 'rest'; L.t = 0; L.goal = null; if (m === 'stay') L.pose = 'sit'; if (m === 'follow') L.glee = 1.2; } a.toast(m === 'stay' ? `${p.n} stays.` : m === 'home' ? `${p.n} goes home.` : `${p.n} comes along.`); a.snd.play('ui', .5); a.save();
  }
  send(p, c) { const L = this.live.get(p.i); if (!L || this.why(c)) return; L.st = 'board'; L.car = c.id; L.t = 9; L.still_ = 1; this.a.toast(`In you go, ${p.n}.`); }
  // ---------- in his arms ----------
  lift(c) {
    const { a } = this, { me, carry } = a, { p } = c, s = a.sim.s, go = () => { carry.reach(c.x, c.y + .12, c.z, 'L', .15); let got = 0; c.st = 'wait'; c.t = 3; c.pose = 'sit'; a.perform('lift', { tick: () => { if (got || me.act.t < LIFT) return; got = 1; if (p.t) { a.sim.keep(p.t, 1); delete p.t; } s.lug = { k: 'pet', i: p.i, c: p.c }; this.drop(p.i); p.arm = 1; carry.took(); }, end: () => { a.free(); a.draw(); a.save(); } }); };
    if (me.mode !== 'free' || s.lug) return; const dx = c.x - me.p.x, dz = c.z - me.p.z, d = hypot(dx, dz) || 1; c.st = 'wait'; c.t = 8; c.pose = 'sit'; a.go(d < .7 && d > .34 ? [me.p.x, me.p.z, atan2(dx, dz)] : [c.x - dx / d * .52, c.z - dz / d * .52, atan2(dx, dz)], go, { near: d < .7 ? 1 : 0 });
  }
  // put down again, from carry.js: t is what he had in his arms, q where
  down(t, q) {
    const { a } = this, s = a.sim.s, p = this.get(t.i); if (s.lug === t) s.lug = null; if (!p) return; delete p.arm; const { me } = a; Object.assign(p, { x: r2(q?.x ?? me.p.x), y: r2(q?.y ?? me.p.y), z: r2(q?.z ?? me.p.z) }); if (p.b && p.B && hypot(p.B[0] - p.x, p.B[2] - p.z) < YARD) p.m = 'home'; else if (p.m !== 'stay') p.m = 'follow'; const L = this.make(p); L.yaw = me.yaw; L.pose = 'stand'; L.t = 1.5; if (L.k === 'cat' && random() < .5) a.life.mew(L, 1); a.save();
  }
  // what carry.js and the others draw in his arms, from between his two hands: it lies on its back along his left forearm, its head in the crook of it, its paws on its chest, and looks up at him
  held(coat) { if (!COATS[coat] && !DOGS[coat]) coat = 'tekir'; const k = COATS[coat] ? 'cat' : 'dog', c = figure(k, coat), g = c.g; if (c.collar) c.collar.visible = true; const P = KIN[k].P.loaf.slice(), u = k === 'dog' ? DOGS[coat].size : 1; Object.assign(P, LAP[k]); const o = new THREE.Group(), tip = new THREE.Group(); g.rotation.set(0, 0, LAP.roll); g.position.set(0, 0, 0); g.updateMatrix(); const m = new THREE.Vector3(0, P[0] * u, P[2] * .5 * u).applyMatrix4(g.matrix); g.position.copy(m).negate(); tip.rotation.set(0, PI / 2, LAP.tip, 'ZYX'); tip.position.set(...LAP.at); tip.add(g); o.add(tip);
    const live = o.userData.live = t => c.set(P, { blink: (t + P[0] * 50) % 4.3 < .14 ? 1 : .25 + .2 * sin(t * .5), sway: k === 'dog' ? sin(t * 7) * .22 : sin(t * .9) * .16, breath: sin(t * 2) * .004 }); live(0); return o; }
  // ---------- its bed ----------
  beds(x, z, r = 26) { return this.a.sim.s.things.filter(t => t.k === 'fpbed' && hypot(t.x - x, t.z - z) < r).sort((a, b) => hypot(a.x - x, a.z - z) - hypot(b.x - x, b.z - z)); }
  give(t, p) { const { a } = this; if (!t || !p) return; for (const o of a.sim.s.things) if (o.k === 'fpbed' && o.pet?.i === p.i) delete o.pet; t.pet = { i: p.i, n: p.n }; p.b = a.joiner.id(t); p.B = [t.x, t.y, t.z, t.a || 0]; p.m = 'home'; const L = this.live.get(p.i); if (L) { L.goal = [t.x, t.z]; L.st = 'tobed'; L.t = 14; } a.toast(`${p.n} has a bed of its own, and lives here now.`); a.snd.play('done', .7); a.save(); }
  // the list on the bed itself
  bed(t, add) {
    const { a } = this, { me } = a, o = t.pet; if (o) { const p = this.get(o.i); add(`Take it from ${o.n}`, () => { delete t.pet; if (p) { delete p.b; delete p.B; if (p.m === 'home') p.m = 'stay'; } a.toast(`${o.n} has no bed now.`); a.save(); }, { no: p || !a.net.on ? '' : 'Somebody else\'s animal' }); return `${o.n}'s bed`; }
    const L = this.L.filter(p => !p.v && !p.arm && hypot(p.x - t.x, p.z - t.z) < 26); for (const p of L) add(`Give it to ${p.n}`, () => this.give(t, p), { sub: p.b ? 'It moves here from its old bed' : 'Then it lives here' }); if (!L.length) add('Give it to an animal', () => { }, { no: this.L.length ? 'None of his is close by' : 'No dog or cat trusts him yet' }); return 'For a dog or a cat that trusts him';
  }
  use(t) { const { a } = this, p = t.pet ? null : this.L.filter(p => !p.b && !p.v && !p.arm && hypot(p.x - t.x, p.z - t.z) < 26).sort((p, q) => hypot(p.x - t.x, p.z - t.z) - hypot(q.x - t.x, q.z - t.z))[0]; if (p) return this.give(t, p); a.toast(t.pet ? `${t.pet.n}'s bed.` : 'A dog or a cat that trusts him can live here.'); }
  // ---------- every frame ----------
  update(dt) {
    const { a } = this, { me } = a, { x, z, y } = me.p; this.t += dt; const T = this.trail, l = T.at(-1), walk = me.mode !== 'drive' && me.mode !== 'pass' && me.mode !== 'ride' && me.mode !== 'row' && !me.bed; if (walk && (!l || hypot(l[0] - x, l[1] - z) > .55 || abs(l[2] - y) > .5)) { if (l && hypot(l[0] - x, l[1] - z) > 6) T.length = 0; T.push([x, z, y]); if (T.length > TRAIL) T.shift(); } if (!walk) T.length = 0;
    const ride = this.ride, c0 = ride && ride.id; if (this.was && !c0 && !me.dead) for (const p of this.L) if (p.v === this.was && p.m === 'follow') this.out(p); this.was = c0 || ''; let n = 0;
    for (const p of this.L) {
      if (p.arm) { const g = a.sim.s.lug; if (g?.k === 'pet' && g.i === p.i) { p.x = x; p.y = y; p.z = z; continue; } delete p.arm; }
      const c = p.v ? this.car(p.v) : null; if (p.v && !c) { delete p.v; delete p.s; } if (c) { p.x = r2(c.x); p.z = r2(c.z); p.y = r2(c.y); } const d = hypot(p.x - x, p.z - z); let L = this.live.get(p.i); if (d > SEEN) { if (L) this.drop(p.i); if (p.m === 'home' && p.B && !p.v) [p.x, p.y, p.z] = p.B; if (p.m === 'follow' && !p.v) p.m = 'wait'; continue; }
      if (!L) L = this.make(p); if (c) this.sit(L, c, dt); else { L.n = p.m === 'follow' ? n++ : 0; this.live_(L, dt, ride); if (abs(p.x - L.x) + abs(p.z - L.z) > .02) { p.x = r2(L.x); p.y = r2(L.y); p.z = r2(L.z); } } if (L.k === 'dog') this.guard(L, dt);
    }
    for (const i of [...this.live.keys()]) if (!this.get(i) || this.get(i).arm) this.drop(i); a.fetch.update(dt); this.draw(dt); this.share(dt);
  }
  // in a vehicle: it sits, looks about, and lies down on a long way
  sit(L, c, dt) {
    const { a } = this, G = a.cars.make(c).g, q = this.places(c).find(q => q[3] === L.p.s) || this.places(c)[0]; if (L.g.parent !== G) { G.add(L.g); L.hY = 0; } L.g.visible = true; L.in_ = 1; L.x = c.x; L.y = c.y; L.z = c.z; L.t -= dt; if (q[3] < 200 && !this.small(L.p) && L.pose === 'sit') L.pose = 'loaf'; if (L.t < 0) { L.t = any(6, 16); L.pose = q[3] < 200 && !this.small(L.p) || random() < .4 ? 'loaf' : 'sit'; L.peer = any(-1.1, 1.1); } L.sw += dt; L.yaw = 0; L.g.position.set(q[0], q[1], q[2]); L.g.rotation.y = 0; a.life.body(L, dt, { still: 1, t: 3, d: 4, dx: sin(L.peer || 0), dz: cos(L.peer || 0) });
  }
  // on its own feet
  live_(L, dt, ride) {
    const { a } = this, { me, life, city } = a, { p } = L, dx = me.p.x - L.x, dz = me.p.z - L.z, d = hypot(dx, dz), o = { d, dx, dz, t: 3, want: 0, step: (c, X, Z) => this.step(c, X, Z) }, run = L.k === 'dog' ? 7.4 : 6.2, go = (x, z, top) => { o.want = [x, z]; o.top = top; }; L.t -= dt; L.sw += dt * (L.v > .1 ? 3 : 1.1); L.hop = max(0, (L.hop || 0) - dt * 1.6); L.ghost = 0; if (L.in_) { L.in_ = 0; a.scene.add(L.g); } if (L.glee > 0) L.glee -= dt;
    const busy = L.st === 'petted' || L.st === 'eat' || L.st === 'wait' || L.st === 'fetch';
    if (p.t && L.st === 'rest') { L.st = 'fetch'; L.toy = null; } a.fetch.bite(L, p.t);
    if (L.st === 'fetch') a.fetch.step(L, dt, d, dx, dz, ride, o, go, run);
    else if (L.st === 'petted') { L.pose = L.k === 'dog' ? 'sit' : 'proud'; o.face = L.k === 'dog' ? atan2(dx, dz) + .5 : L.yaw_; if (L.t < 0) L.st = 'rest'; }
    else if (L.st === 'wait') { o.face = atan2(dx, dz); if (L.t < 0) L.st = 'rest'; }
    else if (L.st === 'eat') { const e = hypot(L.fx - L.x, L.fz - L.z), far = L.k === 'dog' ? .34 * DOGS[L.coat].size + .06 : .24; if (e > far + .04) go(L.fx, L.fz, .9); else { L.pose = 'eat'; o.face = atan2(L.fx - L.x, L.fz - L.z); if ((L.lap = (L.lap || 0) - dt) < 0) { L.lap = .34; a.near(L.x, L.z, 7, v => a.snd.play('eat', v * .12, L.k === 'dog' ? 1.1 : 1.7)); } } if (L.t < 0) { L.st = 'rest'; L.pose = 'sit'; L.t = 3; } }
    // into a vehicle: because he said so, or because he is in it and it comes along
    else if (L.st === 'board') { const c = this.car(L.car); if (!c || L.t < 0 || this.why(c) || !L.still_ && ride !== c) { L.st = 'rest'; L.still_ = 0; } else { const e = hypot(c.x - L.x, c.z - L.z), K = body(c.k); if (e < max(K.w + .95, 1.7) || e < 3.2 && L.v < .3 && L.t < 6) { const s = L.still_; L.still_ = 0; this.board(p, c, s); return; } go(c.x, c.z, 4.5); } }
    else if (L.st === 'alert') { o.face = atan2(L.ax - L.x, L.az - L.z); L.pose = 'guard'; if (L.t < 0 || d > 9 && p.m === 'follow') { L.st = 'rest'; L.t = 1; } }
    else if (p.m === 'follow') this.follow(L, d, dx, dz, ride, o, go, run);
    else if (p.m === 'home') this.home(L, dt, d, o, go);
    else { // told to stay, or left behind: it looks out for him
      if (p.m === 'wait' && d < 13 && me.mode === 'free' && abs(me.p.y - L.y) < 2.5) { p.m = 'follow'; L.glee = 2.5; life.says(L); a.toast(`${p.n} has waited for him.`); } if (L.t < 0) { L.pose = d < 5 ? 'sit' : ['sit', 'loaf', 'loaf', 'nap', 'groom'][random() * 5 | 0]; L.t = L.pose === 'groom' ? 3 : any(7, 20); }
    }
    o.tail ||= L.glee > 0 || L.k === 'cat' && p.m === 'follow' && d < 4; life.body(L, dt, o); if ((L.meow -= dt) < 0) { L.meow = any(30, 90); if (d < 7 && !busy && L.pose !== 'nap' && !(me.crouch > .5)) { if (L.k === 'cat') life.mew(L, 1); else if (random() < .3) life.whine(L, .4); } }
  }
  // along with him: straight if the way is open, otherwise the way he went himself, through the same doors and up the same stairs
  follow(L, d, dx, dz, ride, o, go, run) {
    const { a } = this, { me, life } = a, { p } = L, y = abs(me.p.y - L.y), gap = (L.k === 'dog' ? 1.35 : 1.1) + .55 * L.n;
    if (ride) { if (abs(ride.v || 0) < 1.4 && d < 14 && this.free(ride)) { L.st = 'board'; L.car = ride.id; L.t = 8; return; } if (d > 34 || abs(ride.v || 0) < .5 && !this.free(ride)) { if (d > 34) p.m = 'wait'; L.pose = 'sit'; return; } return go(me.p.x, me.p.z, run); }
    // on a motorcycle there is no place for it. It runs after him for a while
    if (me.wheels && me.mode !== 'roll' || me.mode === 'row' || me.mode === 'swim' && L.k === 'cat') { if (d > 34) { p.m = 'wait'; L.st = 'rest'; L.t = 0; a.toast(`${p.n} cannot keep up, and waits.`); return; } if (d > 3) go(me.p.x, me.p.z, run); return; }
    if (d < gap + (L.on ? 0 : .8) && y < .9) { L.on = 0; if (d < .55 && me.v > .2) return go(L.x - dx, L.z - dz, 1.2); const o_ = this.crowd(L); if (o_) { L.pose = 'stand'; L.t = .4; return go(L.x + o_[0], L.z + o_[1], .9); } if (L.t < 0) { const long = me.v < .1 ? (L.idle = (L.idle || 0) + 1) : 0; L.pose = me.act?.kind === 'sleep' ? 'nap' : long > 2 ? 'loaf' : 'sit'; L.t = any(4, 9); } if (me.v > .3) { L.idle = 0; if (L.pose !== 'stand') { L.pose = 'stand'; } } return; }
    L.on = 1; L.idle = 0; L.pose = 'stand'; L.t = .6; const top = clamp((d - gap) * 1.5 + me.v * .75, L.k === 'dog' ? 1.1 : .8, run) * (me.crouch > .5 ? .7 : 1);
    if ((L.look = (L.look || 0) - this.a.dt) < 0) { L.look = .22; L.open = y < .7 && this.way(L.x, L.z, me.p.x, me.p.z, L.y); L.in = L.open ? null : a.rooms.way(L.x, L.z, me.p.x, me.p.z, 0, L.y, me.p.y) || null; if (!L.open && !L.in) { const T = this.trail; L.k_ = -1; let n = 1e9, at = -1; for (let i = T.length - 1; i >= 0; i--) { const q = T[i], e = hypot(q[0] - L.x, q[1] - L.z) + abs(q[2] - L.y) * 3; if (e < n) { n = e; at = i; } } for (let i = min(T.length - 1, at + 7); i > at; i -= 2) if (abs(T[i][2] - L.y) < .6 && this.way(L.x, L.z, T[i][0], T[i][1], L.y)) { at = i; break; } L.k_ = min(at + (n < .5 ? 1 : 0), T.length - 1); } }
    if (L.open) { const w = min(.9, d * .25) * (L.n % 2 ? 1 : -1) * Math.ceil(L.n / 2); go(me.p.x - dx / d * gap * .7 + dz / d * w, me.p.z - dz / d * gap * .7 - dx / d * w, top); } else if (L.in) { L.ghost = 1; go(L.in[0], L.in[1], max(top, 1.4)); } else { const T = this.trail, q = T[L.k_]; if (q) { if (hypot(q[0] - L.x, q[1] - L.z) < .35 && L.k_ < T.length - 1) L.k_++; const w = T[L.k_]; L.ghost = 1; go(w[0], w[1], max(top, 1.6)); } else go(me.p.x, me.p.z, top); }
    // lost: shut in behind a door, or he has climbed where it cannot. It finds its own way round, out of sight
    L.lost = L.v < .25 || d > 26 ? (L.lost || 0) + this.a.dt : 0; if (L.lost > (d > 26 ? 2 : 5) && me.mode === 'free') { const T = this.trail, q = T[max(0, T.length - 9)]; L.lost = 0; if (q) { L.x = q[0]; L.z = q[1]; L.y = q[2]; } }
  }
  // the vehicles it has to walk round
  round(c) { if (this.rT !== this.t) { this.rT = this.t; this.ring = this.a.drive.circles(); } return this.ring.filter(q => abs(q[0] - c.x) < 4 && abs(q[1] - c.z) < 4); }
  // another of them in the same spot: which way to step aside
  crowd(L) { for (const o of this.live.values()) if (o !== L && !o.in_ && o.p.i < L.p.i) { const x = L.x - o.x, z = L.z - o.z, e = hypot(x, z), r = .26 + .3 * (this.size(L) + this.size(o)) / 2 + (L.v > .2 ? .12 : 0); if (e < r) return e > .02 ? [x / e, z / e] : [1, 0]; } return null; }
  size(c) { return c.k === 'dog' ? DOGS[c.coat].size : .4; }
  // is there nothing between two places
  way(x, z, X, Z, y) { const { city, nav } = this.a; return city.clear(x, z, X, Z, .15, 0, y) && !(nav.covers(x, z) && nav.covers(X, Z) && !nav.open(x, z, X, Z)); }
  step(c, X, Z) {
    const { a } = this, { city, world } = a, x = c.x, z = c.z; if (city.kind(X, Z) === 255) return; if (c.ghost) { if (city.solid(X, Z, .1)) c.hop = min(.55, (c.hop || 0) + .09); c.x = X; c.z = Z; return; } c.x = X; c.z = Z; world.collide(c, .17, this.round(c)); if (!Number.isFinite(c.x + c.z)) { c.x = x; c.z = z; } if (c.st !== 'rest' || hypot(c.x - x, c.z - z) > hypot(X - x, Z - z) * .4) return; c.stuck = (c.stuck || 0) + 1; if (c.stuck > 40) { c.stuck = 0; c.goal = null; c.t = 0; }
  }
  // at his base: its bed by night and for a nap, a turn round the yard, and to the gate when he comes back
  home(L, dt, d, o, go) {
    const { a } = this, { me, life, sim } = a, { p } = L, B = p.B; if (!B) { p.m = 'stay'; return; } const e = hypot(B[0] - L.x, B[2] - L.z), h = sim.s.min / 60, night = h > 21.5 || h < 6; if ((L.bedT = (L.bedT || 0) - dt) < 0) { L.bedT = 2; if (hypot(B[0] - me.p.x, B[2] - me.p.z) < 40) { const t = sim.s.things.find(t => t.id === p.b); if (!t && sim.s.lug?.id === p.b) return; if (!t) { delete p.b; delete p.B; p.m = 'stay'; return; } p.B = [t.x, t.y, t.z, t.a || 0]; if (t.pet?.i !== p.i) t.pet = { i: p.i, n: p.n }; } if (d > 24) L.away = 1; }
    // home from far off: it goes out of his sight, and is there when he comes
    if (e > 30) { L.pose = 'stand'; if (d > 16 && L.t < 0) { [L.x, L.y, L.z] = B; L.st = 'rest'; return; } return go(L.x - o.dx * 3, L.z - o.dz * 3, 3.4); }
    if (L.away && d < 11 && me.mode === 'free') { L.away = 0; L.glee = 4; L.st = 'greet'; L.t = 6; life.says(L); }
    if (L.st === 'greet') { if (L.t < 0) { L.st = 'rest'; L.goal = null; } else if (d > 1.3) go(me.p.x, me.p.z, 4); else L.pose = 'proud'; return; }
    if (L.st === 'tobed') { if (e < .14) { L.st = 'abed'; L.pose = random() < .5 ? 'loaf' : 'nap'; L.t = night ? any(60, 160) : any(20, 60); L.turn = B[3] + any(-.5, .5) + PI / 2; } else if (L.t < 0) { L.x = B[0]; L.z = B[2]; } else go(B[0], B[2], clamp(e * 2, .5, 1.3)); L.lift = e < .5 ? .10 : 0; L.ghost = e < .7 ? 1 : 0; return; }
    if (L.st === 'tonest') { const N = L.nest; if (!N || L.t < 0) { L.nest = null; L.st = 'rest'; L.lift = 0; return; } if (N.k === 'bowl') { L.nest = null; L.st = 'eat'; L.fx = N.x; L.fz = N.z; L.t = 7; return; } const q = hypot(N.x - L.x, N.z - L.z); if (!L.up_ && hypot(N.X - L.x, N.Z - L.z) < .2) { L.up_ = 1; L.hop = .18; } if (!L.up_) return go(N.X, N.Z, 1); L.ghost = 1; L.lift = N.nest; if (q < .1) { L.st = 'nest'; L.pose = random() < .5 ? 'loaf' : 'nap'; L.t = any(40, 130); L.turn = L.yaw + any(-.6, .6); } else go(N.x, N.z, clamp(q * 2.4, .5, 1.5)); return; }
    if (L.st === 'nest') { const N = L.nest; if (!N) { L.st = 'rest'; return; } L.lift = N.nest; L.ghost = 1; L.x = N.x; L.z = N.z; o.face = L.turn; if (L.t < 0) { if (random() < .45) { L.pose = L.pose === 'nap' ? 'loaf' : 'nap'; L.t = any(30, 80); } else a.household.down(L); } return; }
    if (L.st === 'down') { const N = L.nest; L.ghost = 1; L.lift = 0; if (!N || L.t < 0 || hypot(N.X - L.x, N.Z - L.z) < .15) { if (N && L.t < 0) { L.x = N.X; L.z = N.Z; } L.nest = null; L.up_ = 0; L.st = 'rest'; L.pose = 'stretch'; L.t = 2; return; } return go(N.X, N.Z, 1.4); }
    if (L.nest) { L.nest = null; L.up_ = 0; }
    if (L.st === 'abed') { L.lift = .10; L.x = B[0]; L.z = B[2]; o.face = L.turn; if (L.t < 0) { L.pose = L.pose === 'nap' ? 'loaf' : 'nap'; if (!night && random() < .6) { L.st = 'rest'; L.pose = 'stretch'; L.t = 2; } else L.t = any(20, 60); } return; }
    L.lift = 0; if (L.goal) { if (hypot(L.goal[0] - L.x, L.goal[1] - L.z) < .3 || L.t < 0) { L.goal = null; L.pose = ['sit', 'sit', 'groom', 'loaf', 'stand'][random() * 5 | 0]; L.t = any(4, 14); } else go(...L.goal, L.k === 'dog' ? 1.1 : .7); return; }
    if (L.t < 0) { if (e < 14 && !(L.shoo > a.bandits.t) && random() < .5) { const N = a.household.nest(L, B); if (N) { L.nest = N; L.up_ = 0; L.st = 'tonest'; L.t = 14; return; } } if (night || e > YARD || random() < .35) { L.st = 'tobed'; L.t = 14; return; } for (let i = 0; i < 6; i++) { const w = any(-3.1, 3.1), r = any(1.2, YARD), X = B[0] + sin(w) * r, Z = B[2] + cos(w) * r; if (life.clear(X, Z) && this.way(L.x, L.z, X, Z, L.y)) { L.goal = [X, Z]; L.t = 12; return; } } L.pose = 'sit'; L.t = any(4, 10); }
  }
  // ---------- a dog's nose ----------
  guard(L, dt) {
    if ((L.nose = (L.nose ?? any(0, .6)) - dt) > 0) return; L.nose = .6; const { a } = this, { horde, bandits, me, life, net } = a, { p } = L; if (L.st === 'board' || L.st === 'petted') return; let b = null, bd = 99, hot = 0; const fresh = q => !(this.told.get(q) > this.t), see = (q, x, z, r, h) => { const d = hypot(x - L.x, z - L.z); if (d > r || !fresh(q) || d > bd) return; bd = d; b = [q, x, z, h]; };
    for (const q of horde.list) if (q.st !== 'dead') see(q, q.x, q.z, q.st === 'idle' ? NOSE.still : NOSE.walk, q.st === 'chase' || q.st === 'lunge'); for (const q of bandits.list) if (!q.band.b.own && q.st !== 'dead' && q.st !== 'leave' && q.st !== 'yield' && bandits.mood(q.band.b, bandits.me_) < .35) see(q, q.x, q.z, NOSE.man, q.foe);
    if (!b) return; const [q, x, z] = b, sly = me.crouch > .5 || me.lie > .5, loud = bd < BARK && !sly; for (const o of [...horde.list, ...bandits.list]) if (hypot(o.x - x, o.z - z) < 7) this.told.set(o, this.t + (loud ? 9 : 22)); if (this.told.size > 400) for (const [k, t] of this.told) if (t < this.t) this.told.delete(k);
    if (!L.in_) { L.st = 'alert'; L.ax = x; L.az = z; L.t = 3.5; } if (loud) { const n = 2 + (random() * 3 | 0); life.bark(L, n); horde.noise(L.x, L.z, LOUD * (.6 + .4 * DOGS[L.coat].size), .02, 'bark'); net.ev({ t: 'pv', x: r2(L.x), z: r2(L.z), c: L.coat, n }, L.x, L.z, 80); } else { life.growl(L); net.ev({ t: 'pv', x: r2(L.x), z: r2(L.z), c: L.coat, n: 0 }, L.x, L.z, 24); }
    if (this.t - this.toastT > 14 && hypot(L.x - me.p.x, L.z - me.p.z) < 30) { this.toastT = this.t; const man = !!q.band; a.toast(`${p.n} ${loud ? 'barks at' : 'growls at'} ${man ? 'somebody' : 'something'} ${bd < 6 ? 'close by' : 'to the ' + a.heading(atan2(x - me.p.x, z - me.p.z))}.`); }
  }
  // ---------- friends' animals ----------
  share(dt) {
    const { a } = this, { net, me } = a; if (!net.on || (this.sendT -= dt) > 0) return; this.sendT = .2; if (!this.live.size && !this.sent || !net.close(me.p.x, me.p.z, 110)) return; this.sent = this.live.size; net.ev({ t: 'pets', L: [...this.live.values()].map(c => [c.p.i, c.k, c.coat, r2(c.x), r2(c.y + (c.hop || 0)), r2(c.z), r2(wrap(c.yaw)), r2(c.v), POSE.indexOf(c.v > .12 ? 'stand' : c.pose), c.p.v || 0, c.p.s || 0, c.p.t || 0]) }, me.p.x, me.p.z, 120);
  }
  event(by, o) {
    const { life } = this.a; if (o.t === 'pv') { if (!DOGS[o.c] || !Number.isFinite(o.x + o.z)) return 1; const c = { k: 'dog', coat: o.c, x: o.x, z: o.z }; o.n > 0 ? life.bark(c, min(6, o.n | 0)) : life.growl(c); return 1; } if (o.t !== 'pets') return 0; if (!Array.isArray(o.L)) return 1; const seen = new Set();
    for (const q of o.L.slice(0, MOST)) { if (!Array.isArray(q)) continue; const [i, k, coat, x, y, z, yaw, v, pose, car, seat, toy] = q, id = by.id + '|' + String(i).slice(0, 12); if (!(k === 'dog' ? DOGS : COATS)[coat] || ![x, y, z, yaw, v].every(Number.isFinite)) continue; seen.add(id); let g = this.guests.get(id); if (!g) { g = Object.assign(figure(k, coat), { by: by.id, x, y, z, yaw, v: 0, u: 0, blink: 0, hY: 0, bt: 2, sw: any(0, 9), pose: 'sit', st: 'rest' }); if (g.collar) g.collar.visible = true; this.a.scene.add(g.g); this.guests.set(id, g); } Object.assign(g, { nx: x, ny: y, nz: z, nyaw: yaw, nv: clamp(v, 0, 9), pose: POSE[pose] || 'sit', car, seat, toy: TOYS.has(toy) ? toy : '', at: this.t }); }
    for (const [id, g] of this.guests) if (g.by === by.id && !seen.has(id)) { g.g.removeFromParent(); this.guests.delete(id); } return 1;
  }
  draw(dt) {
    const { a } = this, { me, life, scene } = a; for (const [id, g] of this.guests) {
      if (this.t - g.at > 4) { g.g.removeFromParent(); this.guests.delete(id); continue; } const c = g.car ? this.car(g.car) : null; g.sw += dt * (g.v > .1 ? 3 : 1.1); a.fetch.bite(g, g.toy); if (c) { const G = a.cars.make(c).g, q = this.places(c).find(q => q[3] === g.seat) || this.places(c)[0]; if (g.g.parent !== G) G.add(g.g); g.g.visible = true; g.x = c.x; g.y = c.y; g.z = c.z; g.v = 0; g.g.position.set(q[0], q[1], q[2]); g.g.rotation.y = 0; life.body(g, dt, { still: 1, t: 3 }); continue; } if (g.g.parent !== scene) { scene.add(g.g); g.x = g.nx; g.y = g.ny; g.z = g.nz; }
      const k = 1 - Math.exp(-9 * dt); if (hypot(g.nx - g.x, g.nz - g.z) > 5) { g.x = g.nx; g.z = g.nz; } g.x += (g.nx - g.x) * k; g.y += (g.ny - g.y) * k; g.z += (g.nz - g.z) * k; g.yaw += wrap(g.nyaw - g.yaw) * k; g.v = g.nv; g.g.position.set(g.x, g.y, g.z); g.g.rotation.y = g.yaw; g.g.visible = !a.sight.off(g.x, g.y, g.z); const dx = me.p.x - g.x, dz = me.p.z - g.z; life.body(g, dt, { still: 1, t: 3, d: hypot(dx, dz), dx, dz });
      // body() slows down what has nowhere to go, so the stride is kept going here
      g.v = g.nv;
    }
  }
}
