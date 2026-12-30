// What still lives here: street cats, gulls over the shore, crows and pigeons on the ground, and the voices of the hours: birds at first light,
// cicadas in the heat, crickets and an owl at night, dogs far away. Thunder too. Every player sees his own; nothing of it is sent.
import * as THREE from 'three';
import { cat, bird, stride, POSES, COATS, FLOCK, FEATHER } from './critters.js';
import { K } from './paint.js';
import { ANIMS } from './anims.js';
import { Mites } from './mites.js';
const { sin, cos, PI, min, max, abs, floor, round, hypot, atan2, random, sqrt, exp } = Math, lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => x < a ? a : x > b ? b : x, damp = (a, b, k, dt) => lerp(a, b, 1 - exp(-k * dt)), wrap = a => ((a + PI) % (PI * 2) + PI * 2) % (PI * 2) - PI, any = (a, b) => a + random() * (b - a), pick = L => L[random() * L.length | 0];
// the same number for the same place, every time
const H = (x, z, n = 0) => { let h = Math.imul(round(x * 4) | 0, 374761393) ^ Math.imul(round(z * 4) | 0, 668265263) ^ Math.imul(n + 11, 1274126177); h = Math.imul(h ^ h >>> 13, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const NAMES = { tekir: ['Tekir', 'Paşa', 'Çakıl'], sarman: ['Tarçın', 'Sarman', 'Portakal'], duman: ['Duman', 'Bulut', 'Gümüş'], zeytin: ['Zeytin', 'Gece', 'Kömür'], pamuk: ['Pamuk', 'Kartopu', 'Şeker'], frak: ['Badem', 'Penguen', 'Beyefendi'], boncuk: ['Boncuk', 'Yamalı', 'Mozaik'] }, KIND = { tekir: 'tabby', sarman: 'ginger', duman: 'grey', zeytin: 'black', pamuk: 'white', frak: 'black and white', boncuk: 'patched' };
// what a cat will eat, best first
// down on one knee, and a slow hand from its neck to its tail
ANIMS.stroke = { name: 'Stroke a cat', loop: 1, f: (p, t) => { ANIMS.search.f(p, t * .25); const u = t / 1.25 % 1, w = u < .7 ? u / .7 : 1 - (u - .7) / .3, e = w * w * (3 - 2 * w), up = u < .7 ? 0 : sin((u - .7) / .3 * PI) * .07; p.hdRX = .12; p.hdRY = .05; p.spRY = .06 * (e - .5); p.hRx = -.17 + .30 * e; p.hRy = .30 + up; p.hRz = .56; } };
const TREATS = ['tuna', 'sucuk', 'cheese'], FAR = 34, CAT_R = .13;
export class Life {
  constructor(a) {
    Object.assign(this, { a, cats: new Map(), flocks: new Map(), up: [], t: 0, lookT: 0, heard: null, coast: 0, wood: 0, coastT: 0, next: {}, seat: {}, flash: 0, boom: [], stroke: null });
    this.mites = new Mites(a);
    // birds are drawn all at once, per kind: standing, in the air, right wing, left wing
    this.kits = {}; for (const k of FLOCK) { const b = bird(k), n = k === 'gull' ? 26 : 34, I = (g, m) => { const q = new THREE.InstancedMesh(g, FEATHER, m); q.castShadow = true; q.frustumCulled = false; q.count = 0; a.scene.add(q); return q; }; this.kits[k] = { b, sit: I(b.sit, n), fly: I(b.fly, n), wing: I(b.wing, n * 2) }; } this.o = new THREE.Object3D(); this.m = new THREE.Matrix4(); this.w = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); this.v = new THREE.Vector3(); this.s = new THREE.Vector3(1, 1, 1);
  }
  get own() { return this.a.sim.s.cats ??= {}; }
  // a sound out there: a shot, a crash, a shout. Animals mind it more than the dead do
  noise(x, z, r) { if (r < 5) return; if (!this.heard || r >= this.heard.r || this.t - this.heard.t > .4) this.heard = { x, z, r, t: this.t }; }
  // ---------- everything that could frighten them ----------
  scares() {
    const { me, horde, net, drive, bs } = this.a, L = [], w = me.wheels && me.mode !== 'roll', roll = me.mode === 'roll', still = !w && me.v < .15; L.push({ x: me.p.x, z: me.p.z, r: w ? 13 : roll ? 8 : me.lie > .5 ? 1.6 : me.crouch > .5 ? still ? 1.4 : 2.1 : me.v > 3 ? 8 : still ? 3 : 4.6, me: 1, w });
    for (const p of net.who?.values?.() || []) if (p.on && !p.dead) L.push({ x: p.x, z: p.z, r: p.card?.seat ? 12 : 4.6 }); for (const q of horde.list) if (q.st !== 'dead' && hypot(q.x - me.p.x, q.z - me.p.z) < 60) L.push({ x: q.x, z: q.z, r: q.st === 'idle' ? 3 : 6, z_: 1 }); for (const c of drive.list) if (abs(c.v) > 1 && c.by) L.push({ x: c.x, z: c.z, r: 14, w: 1 }); for (const b of bs) if (abs(b.v) > 1 && b.by) L.push({ x: b.x, z: b.z, r: 14, w: 1 });
    const h = this.heard; if (h && this.t - h.t < .3) L.push({ x: h.x, z: h.z, r: min(60, h.r * .8), h: 1 }); return L;
  }
  // ---------- where they live ----------
  find() {
    const { a } = this, { me, city, weather, sim } = a, { x, z } = me.p, h = sim.s.min / 60, n = weather.now, day = h > 6.2 && h < 19.3, foul = n.rain > .45 || n.snow && n.rain > .2; for (const [k, c] of this.cats) if (hypot(c.x - x, c.z - z) > FAR + 14) this.drop(k); for (const [k, f] of this.flocks) if (hypot(f.x - x, f.z - z) > 74 || !day && !f.up) this.flocks.delete(k); if (city.room(x, z, 0, me.p.y)?.up) return;
    // cats: by one house in eighteen, and by places that smell of food
    if (!foul) for (const c of city.around(x, z, FAR)) { for (const s of c.shops) { const f = /fish|butcher|cafe|rest|food|market|pide|kebab|grill/.test(s.k + (s.n || '')), key = `${round(s.x)},${round(s.z)}`; if (this.cats.has(key) || H(s.x, s.z, 40) > (s.k === 'home' ? .055 : f ? .22 : .03) || hypot(s.x - x, s.z - z) > FAR) continue; const n = sin(s.a), m = cos(s.a), i = H(s.x, s.z, 41) < .5 ? 1 : -1; for (const [u, v] of [[1.4, 1.2], [2.4, 1.6], [.6, 2.2], [3.2, 1], [0, 3]]) if (this.settle(key, s.x + m * u * i + n * v, s.z - n * u * i + m * v)) break; } }
    if (!foul && a.net.guest && hypot(x - 7, z - 24) < FAR && !this.cats.has('yard')) for (const [u, v] of [[8.5, 19], [6.5, 21.6], [-6.5, 21.6], [9.5, 23]]) if (this.settle('yard', u, v)) break;
    // birds on the ground, by day: pigeons in the squares, crows on grass and fields, gulls on the sand
    if (day && !foul) { const X0 = round(x / 28), Z0 = round(z / 28); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const X = X0 + i, Z = Z0 + j, key = `${X},${Z}`, D = sim.s.day; if (this.flocks.has(key) || this.gone?.[key] > this.t || H(X, Z, D % 9 + 50) > .30) continue; const q = X * 28 + (H(X, Z, 51) - .5) * 16, w = Z * 28 + (H(X, Z, 52) - .5) * 16, d = hypot(q - x, w - z); if (d < 13 || d > 58) continue; const k = city.kind(q, w); if (k === 255) continue; const G = k === K.sand || k === K.pier ? 'gull' : k === K.plaza || k === K.park || k === K.school || k === K.trade || k === K.lot ? H(X, Z, 53) < .7 ? 'pigeon' : 'crow' : k === K.grass || k === K.farm || k === K.pitch || k === K.play || k === K.scrub || k === K.yard ? 'crow' : 0; if (!G || city.solid(q, w, 1.2) || city.depth(q, w) > .02) { (this.gone ??= {})[key] = this.t + 60; continue; }
      const N = G === 'pigeon' ? 5 + H(X, Z, 54) * 6 | 0 : G === 'gull' ? 3 + H(X, Z, 54) * 4 | 0 : 2 + H(X, Z, 54) * 4 | 0, f = { key, k: G, x: q, z: w, L: [], up: 0 }; for (let b = 0; b < N; b++) { const u = q + any(-2.6, 2.6), v = w + any(-2.6, 2.6); if (city.solid(u, v, .3) || city.depth(u, v) > .02) continue; f.L.push({ x: u, z: v, y: city.floor(u, v), a: any(-3, 3), t: any(0, 4), st: 0, p: 0, g: any(.92, 1.1) }); } if (f.L.length) this.flocks.set(key, f); } }
    // gulls over the water's edge, some of them always in the air
    const want = day && !foul && this.coast > .15 ? round(2 + this.coast * 4) : 0; if (this.up.length < want && random() < .5) this.up.push({ a: any(0, 6.3), R: any(9, 20), h: any(9, 17), d: random() < .5 ? 1 : -1, x: x + any(-18, 18), z: z + any(-18, 18), t: any(0, 9), f: 0, in: 0 }); if (this.up.length > want) this.up.find(b => !b.out && (b.out = 1));
  }
  settle(key, x, z) {
    const { city, sim, scene } = this.a; if (!city.free(x, z, .3) || city.room(x, z, .3) || city.depth(x, z) > .02) return 0; const N = Object.keys(COATS), i = H(x, z, 60) * N.length | 0, coat = key === 'yard' ? 'boncuk' : N[i], c = Object.assign(cat(coat), { key, hx: x, hz: z, x, z, y: city.floor(x, z), yaw: H(x, z, 61) * 6.28, st: 'rest', pose: H(x, z, 62) < .5 ? 'sit' : 'loaf', t: any(3, 12), v: 0, u: 0, bt: 2, blink: 0, sw: any(0, 9), hx_: 0, hY: 0, meow: any(4, 20) }); c.g.position.set(x, c.y, z); c.g.rotation.y = c.yaw; scene.add(c.g); this.cats.set(key, c); return 1;
  }
  drop(k) { const c = this.cats.get(k); if (c) { c.g.removeFromParent(); this.cats.delete(k); } }
  known(c) { return this.own[c.key]?.t || 0; }
  // what he calls it: a colour, until it lets him near
  name(c) { const o = this.own[c.key]; return o?.n || `the ${KIND[c.coat]} cat`; }
  // ---------- the menu, and F ----------
  things(R, add) { const { me } = this.a; for (const c of this.cats.values()) if (hypot(c.x - me.p.x, c.z - me.p.z) < R && c.st !== 'flee') { const n = this.name(c); add({ key: 'cat' + c.key, o: { id: 'cat', c }, n: n[0].toUpperCase() + n.slice(1), x: c.x, y: c.y + .16, z: c.z, w: .4, h: .4, d: .5, r: 1, show: () => [{ g: c.g }] }); } }
  spot(bd) { const { me } = this.a; if (me.mode !== 'free' || this.a.carry.lug || this.a.horde.threat > .1) return null; let b = null; for (const c of this.cats.values()) { const d = hypot(c.x - me.p.x, c.z - me.p.z); if (d < 1.25 && d < bd && c.st !== 'flee') { bd = d; b = c; } } return b && { id: 'cat', c: b, d: bd, label: `Stroke ${this.name(b)}` }; }
  food() { const { sim } = this.a; return TREATS.filter(k => sim.n(k) > 0); }
  menu(c, add) {
    const { a } = this, { sim } = a, T = this.food(), t = this.known(c), W = { tuna: 'tinned tuna', sucuk: 'a slice of sucuk', cheese: 'a piece of cheese' }; add('Stroke it', () => this.pet(c), { sub: t ? '' : 'It may not stay for that' }); for (const k of T) add(`Give it ${W[k]}`, () => this.feed(c, k), { sub: k === 'tuna' && a.uses.can(k) ? a.uses.can(k).replace(/\. .*/, '') : `${sim.n(k)} left`, no: k === 'tuna' && !a.uses.opener ? 'Nothing to open the tin with' : '' }); if (!T.length) add('Feed it', () => { }, { no: 'No fish, sausage or cheese on him' });
    return t > 2 ? 'Knows him, and follows him about' : t > 1 ? 'Knows him' : t ? 'Has eaten from his hand' : 'A street cat, watching him';
  }
  use(s) { if (s.id !== 'cat') return 0; this.pet(s.c); return 1; }
  walk(c, d, then) { const { a } = this, { me } = a, dx = c.x - me.p.x, dz = c.z - me.p.z, l = hypot(dx, dz) || 1; c.st = 'wait'; c.pose = this.known(c) ? 'proud' : 'crouch'; c.t = 6; if (l < d + .25) { me.yaw = atan2(dx, dz); then(); } else a.go([c.x - dx / l * d, c.z - dz / l * d, atan2(dx, dz)], then, l < 2 ? { near: 1 } : {}); }
  // it stays for a stroke if it knows him, or if he is lucky
  pet(c) {
    const { a } = this, { sim, toast, me } = a, t = this.known(c); if (me.mode !== 'free' || c.st === 'flee') return; this.walk(c, .60, () => {
      if (hypot(c.x - me.p.x, c.z - me.p.z) > 1.1) return a.free(); if (!t && random() < .45) { a.free(); this.flee(c, me.p.x, me.p.z); return toast('It slips away under his hand. Something to eat would help.'); }
      c.st = 'petted'; c.t = 9; c.yaw_ = me.yaw + PI / 2; let p = 0; a.perform('stroke', { dur: 4.2, kind: 'work', bar: `Stroking ${this.name(c)}`, tick: () => { if ((p -= 1 / 60) < 0) { p = .42; this.purr(.5); } }, off: () => { c.t = min(c.t, 1); }, end: () => { a.free(); this.calm(c); } });
    });
  }
  calm(c) { const { sim, draw, save, toast } = this.a, o = this.own[c.key] ??= { t: 0 }, H = sim.s.day * 24 + sim.s.min / 60, k = clamp((H - (o.h ?? -99)) / 5, .1, 1); o.h = H; sim.add('stress', -.12 * k); sim.add('sad', -.10 * k); sim.add('boredom', -.10 * k); if (!o.t) o.t = 1; if (k > .5) toast(o.t > 1 ? `${o.n || 'It'} purrs. For a minute it is an ordinary day.` : 'It purrs. For a minute it is an ordinary day.'); c.st = 'rest'; c.pose = 'sit'; c.t = 6; draw(); save(); }
  feed(c, k) {
    const { a } = this, { sim, toast, me, snd } = a; this.walk(c, .95, () => a.perform('lift', { end: () => {
      a.free(); if (!(sim.n(k) > 0)) return; sim.take({ [k]: 1 }); sim.left?.(k); snd.play('set', .5); const o = this.own[c.key] ??= { t: 0 }, was = o.t; o.t = min(4, o.t + 1); if (o.t > 1 && !o.n) { const N = NAMES[c.coat]; o.n = N[H(c.hx, c.hz, 70) * N.length | 0]; } c.st = 'eat'; c.t = 7; c.fx = me.p.x + sin(me.yaw) * .62; c.fz = me.p.z + cos(me.yaw) * .62; sim.add('sad', -.05); toast(o.t === 2 && was < 2 ? `It eats out of his hand. He calls it ${o.n}.` : o.t === 3 && was < 3 ? `${o.n} will come along with him now, when it is quiet.` : 'It eats, with one eye on him.'); a.draw(); a.save();
    } }));
  }
  purr(g) { const { snd } = this.a; for (let i = 0; i < 9; i++) snd.o?.(i % 2 ? 27 : 24, .05 * g, .05, 'sawtooth', 22, i * .042); }
  mew(c, soft) { const { snd, near } = this.a, f = (c.coat === 'zeytin' || c.coat === 'sarman' ? 560 : 660) * any(.94, 1.08); near(c.x, c.z, 16, v => { snd.k = v * (soft ? .5 : .8); try { snd.voice?.(f, .05, soft ? .28 : .55, .68, 2.1); } finally { snd.k = 1; } }); }
  // ---------- cats, every frame ----------
  flee(c, x, z, far = 9) {
    const { city } = this.a, away = atan2(c.x - x, c.z - z); let b = null, bs = -1; for (let i = 0; i < 9; i++) { const y = away + (i % 2 ? 1 : -1) * ceil2(i) * .42, d = far * any(.8, 1.3); let k = 0; for (; k < d; k += .6) if (!this.clear(c.x + sin(y) * k, c.z + cos(y) * k)) break; const s = k - ceil2(i) * 1.1; if (s > bs) { bs = s; b = [c.x + sin(y) * max(0, k - .6), c.z + cos(y) * max(0, k - .6)]; } } c.st = 'flee'; c.to = b; c.t = 5; c.pose = 'stand'; if (random() < .3) this.mew(c, 1);
  }
  clear(x, z) { const { city } = this.a; return city.kind(x, z) !== 255 && !city.solid(x, z, CAT_R) && city.depth(x, z) < .03; }
  tend(c, dt, S) {
    const { a } = this, { me, city, horde } = a, t = this.known(c), dx = me.p.x - c.x, dz = me.p.z - c.z, d = hypot(dx, dz), busy = c.st === 'petted' || c.st === 'eat' || c.st === 'wait'; c.t -= dt; c.sw += dt * (c.v > .1 ? 3 : 1.1); let want = 0, face = null, run = 0;
    if (c.st !== 'flee') for (const s of S) { const e = hypot(s.x - c.x, s.z - c.z), r = s.me && !s.w ? busy ? 0 : me.mode !== 'free' && me.v < 2.4 ? .3 : s.r * (t > 1 ? 0 : t ? .30 : .62) : s.h && busy ? s.r * .3 : s.r; if (e < r) { this.flee(c, s.x, s.z, s.w || s.h ? 13 : 8); break; } }
    if (c.st === 'flee') { run = 1; want = c.to; if (!want || hypot(want[0] - c.x, want[1] - c.z) < .3 || c.t < 0) { c.st = 'rest'; c.pose = random() < .5 ? 'crouch' : 'sit'; c.t = any(4, 9); want = 0; } }
    else if (c.st === 'eat') { const e = hypot(c.fx - c.x, c.fz - c.z); if (e > .24) want = [c.fx, c.fz]; else { c.pose = 'eat'; face = atan2(c.fx - c.x, c.fz - c.z); if ((c.lap = (c.lap || 0) - dt) < 0) { c.lap = .34; a.near(c.x, c.z, 7, v => a.snd.play('eat', v * .12, 1.7)); } } if (c.t < 0) { c.st = 'rest'; c.pose = 'groom'; c.t = 8; } }
    else if (c.st === 'petted') { c.pose = 'proud'; face = c.yaw_; if (c.t < 0) { c.st = 'rest'; c.pose = 'sit'; c.t = 5; } }
    else if (c.st === 'wait') { face = atan2(dx, dz); if (c.t < 0) { c.st = 'rest'; c.t = 2; } }
    else if (t > 1 && me.mode === 'free' && !me.wheels && horde.threat < .1 && (c.st === 'come' || d < 11 && d > 1.6 && (t > 2 || c.hail !== 1)) && !(hypot(c.x - c.hx, c.z - c.hz) > (t > 2 ? 90 : 16))) { // it knows him
      if (c.st !== 'come') { c.st = 'come'; c.hail = 1; if (random() < .7) this.mew(c); } if (d > 1.15 + (c.near ? .7 : 0)) { want = [me.p.x - dx / d * .9 + sin(c.sw * .3) * .4, me.p.z - dz / d * .9 + cos(c.sw * .3) * .4]; run = d > 5 ? .7 : 0; c.near = 0; c.t = any(3, 7); } else { c.near = 1; face = atan2(dx, dz); c.pose = c.t > 1.5 ? 'proud' : 'sit'; if (c.t < 0 && t < 3) { c.st = 'rest'; c.t = 6; } } if (d > 14) { c.st = 'rest'; c.t = 1; }
    } else if (c.st === 'stroll') { want = c.to; if (hypot(want[0] - c.x, want[1] - c.z) < .25 || c.t < 0) { c.st = 'rest'; c.pose = pick(['sit', 'sit', 'groom', 'stand']); c.t = any(5, 14); want = 0; } }
    else { if (c.st !== 'rest') { c.st = 'rest'; c.pose = 'sit'; } if (d > 26) c.hail = 0; if (c.t < 0) { const q = random(), home = hypot(c.x - c.hx, c.z - c.hz) > 5, cold = a.weather.now.t < 8; if (q < (home ? .8 : .34)) { const y = any(-3.1, 3.1), r = any(1.4, 4.5), X = (home ? c.hx : c.x) + sin(y) * r * (home ? .4 : 1), Z = (home ? c.hz : c.z) + cos(y) * r * (home ? .4 : 1); let ok = 1; for (let i = 1; i < 6; i++) if (!this.clear(lerp(c.x, X, i / 5), lerp(c.z, Z, i / 5))) ok = 0; if (ok) { c.st = 'stroll'; c.to = [X, Z]; c.t = 9; } else c.t = 2; } else { c.pose = q < .5 ? 'loaf' : q < .66 ? 'nap' : q < .8 ? 'groom' : q < .86 ? 'stretch' : 'sit'; c.t = c.pose === 'stretch' ? 2.4 : c.pose === 'nap' ? any(14, 40) : any(6, 18) * (cold ? 1.6 : 1); } } }
    // on its feet
    const top = run ? lerp(1.4, 5.4, run) : .62; let v = 0; if (want) { const y = atan2(want[0] - c.x, want[1] - c.z), q = wrap(y - c.yaw); c.yaw += clamp(q, -7 * dt * (1 + run), 7 * dt * (1 + run)); v = top * clamp(1.25 - abs(q), .12, 1); } else if (face !== null) c.yaw += clamp(wrap(face - c.yaw), -3.2 * dt, 3.2 * dt); c.v = damp(c.v, v, want ? 7 : 11, dt); if (c.v > .03) { const X = c.x + sin(c.yaw) * c.v * dt, Z = c.z + cos(c.yaw) * c.v * dt; if (this.clear(X, Z) || !this.clear(c.x, c.z)) { c.x = X; c.z = Z; } else if (c.st === 'flee') this.flee(c, c.x + sin(c.yaw), c.z + cos(c.yaw), 6); else { c.st = 'rest'; c.t = 1; c.v = 0; } }
    c.y = damp(c.y, city.floor(c.x, c.z, c.y + .3), 14, dt); c.g.position.set(c.x, c.y, c.z); c.g.rotation.y = c.yaw;
    // the pose it is on its way into
    const mv = clamp(c.v / .35, 0, 1), P = this.p ??= []; const B = POSES[mv > .3 ? 'stand' : c.pose]; for (let i = 0; i < B.length; i++) P[i] = B[i]; if (mv > .3) { const r = clamp((c.v - 1.2) / 2.6, 0, 1), s = lerp(.17, .36, r); c.u = (c.u + c.v * dt / (s * lerp(1.55, 2.3, r))) % 1; stride(P, c.u, s, lerp(.034, .07, r), r); if (t > 1 && c.st === 'come') { P[20] = -1.45; P[21] = -.12; } else if (r > .4) { P[20] = -.25; P[21] = .02; P[16] = .45; } }
    if (c.pose === 'groom' && mv < .3) { const w = sin(c.sw * 5.2); P[17] += .10 * w; P[5] += .022 * w; } if (c.pose === 'eat' && mv < .3) P[17] += .07 * sin(c.sw * 7);
    // eyes on him, or on whatever moves
    const watch = c.pose !== 'nap' && c.pose !== 'groom' && c.pose !== 'eat' && c.pose !== 'stretch' && d < 11 ? wrap(atan2(dx, dz) - c.yaw) : 0; c.hY = damp(c.hY, abs(watch) < 1.9 ? clamp(watch, -1.35, 1.35) : 0, 5, dt); P[18] += c.hY; if (d < 3 && watch) P[17] -= clamp(.55 - d * .12, 0, .5); const k = mv > .3 ? 26 : 8; for (let i = 0; i < P.length; i++) c.P[i] = damp(c.P[i], P[i], i > 3 && i < 16 ? k * 1.4 : k, dt);
    if ((c.bt -= dt) < -.12) c.bt = any(1.4, 5); c.blink = damp(c.blink, c.pose === 'nap' && mv < .3 ? 1 : c.bt < 0 || c.st === 'petted' ? .9 : t && d < 4 ? .3 : 0, 22, dt); c.set(c.P, { blink: c.blink, sway: sin(c.sw * .9) * (c.st === 'rest' ? .10 : .16), breath: sin(c.sw * 1.7) * .003 }); if ((c.meow -= dt) < 0) { c.meow = any(18, 60); if (d < 8 && c.st !== 'flee' && c.pose !== 'nap') this.mew(c, t < 1); }
  }
  // ---------- birds, every frame ----------
  rise(f, s) {
    const { snd, near } = this.a; f.up = 1; f.L.forEach(b => { const y = atan2(b.x - s.x, b.z - s.z) + any(-.7, .7); Object.assign(b, { st: 1, w: any(0, .45), dir: y, v: any(1.5, 2.6), vy: 0, f: any(0, 1), turn: any(-.25, .25) }); }); near(f.x, f.z, 42, v => { snd.k = v; for (let i = 0; i < 12; i++) snd.later(() => snd.n(f.k === 'pigeon' ? 1500 : 850, .8, .10 * (1 - i / 14), .055), i * any(52, 74)); snd.k = 1; }); if (f.k !== 'pigeon') this.cry(f.k, f.x, f.z);
  }
  cry(k, x, z, g = 1) {
    const { snd, near } = this.a; near(x, z, 70, v => { snd.k = v * g; const at = (ms, f) => snd.later(f, ms); if (k === 'crow') { const n = 2 + random() * 3 | 0, p = any(300, 350); for (let i = 0; i < n; i++) at(i * any(330, 420), () => snd.voice?.(p, .075, .27, .84, 1.55)); } else { const n = 3 + random() * 4 | 0, p = any(1080, 1240); for (let i = 0; i < n; i++) at(i * 235, () => { const q = p * (1 - i * .025); snd.o?.(q * 1.05, .030, .20, 'sawtooth', q * .74); snd.o?.(q * 2.1, .012, .16, 'triangle', q * 1.5); }); } snd.k = 1; });
  }
  put(k, x, y, z, yaw, pitch, roll, g, fl, sit) {
    const K = this.kits[k], { v, q, e, m, w, s } = this; e.set(pitch, yaw, roll); q.setFromEuler(e); m.compose(v.set(x, y, z), q, s.setScalar(g)); if (sit) { if (K.sit.count < K.sit.instanceMatrix.count) K.sit.setMatrixAt(K.sit.count++, m); return; } if (K.fly.count >= K.fly.instanceMatrix.count) return; K.fly.setMatrixAt(K.fly.count++, m); for (const d of [1, -1]) { e.set(0, 0, fl * d); q.setFromEuler(e); w.compose(v.set(K.b.at[0] * d, K.b.at[1], K.b.at[2]), q, s.set(d, 1, 1)); K.wing.setMatrixAt(K.wing.count++, w.premultiply(m)); } s.setScalar(1);
  }
  birds(dt, S) {
    const { a } = this, { me, city } = a; for (const k of FLOCK) { const q = this.kits[k]; q.sit.count = q.fly.count = q.wing.count = 0; }
    for (const [key, f] of this.flocks) {
      if (!f.up) for (const s of S) if (hypot(s.x - f.x, s.z - f.z) < s.r + 2.2) { this.rise(f, s); break; } let live = 0; for (const b of f.L) {
        if (!b.st) { live = 1; b.t -= dt; if (b.t < 0) { b.t = any(.5, 3.2); b.p = random() < .62 ? 1 : 0; if (random() < .4) { b.a += any(-1.3, 1.3); b.go = any(.12, .5); } } if (b.go > 0) { const v = .42 * dt, X = b.x + sin(b.a) * v, Z = b.z + cos(b.a) * v; b.go -= v; if (hypot(X - f.x, Z - f.z) < 4 && !city.solid(X, Z, .2)) { b.x = X; b.z = Z; b.y = city.floor(X, Z); } else b.a += PI * .7; } b.n = damp(b.n || 0, b.p && b.go <= 0 ? .55 + .30 * max(0, sin(this.t * 9 + b.t * 3)) : b.go > 0 ? .05 * sin(this.t * 22) : 0, 14, dt); this.put(f.k, b.x, b.y, b.z, b.a, b.n, 0, b.g, 0, 1); continue; }
        if ((b.w -= dt) > 0) { live = 1; this.put(f.k, b.x, b.y, b.z, b.a, -.2, 0, b.g, 0, 1); continue; }
        b.f += dt * (b.far ? 5 : 8.5); b.v = min(b.v + dt * 5, 9.5); b.vy = damp(b.vy, b.y > city.land(b.x, b.z) + 13 ? .3 : 4.4, 3, dt); b.dir += b.turn * dt; b.x += sin(b.dir) * b.v * dt; b.z += cos(b.dir) * b.v * dt; b.y += b.vy * dt; b.a += clamp(wrap(b.dir - b.a), -9 * dt, 9 * dt); const d = hypot(b.x - me.p.x, b.z - me.p.z); if (d < 62) { live = 1; this.put(f.k, b.x, b.y, b.z, b.a, -b.vy * .07, -b.turn * .8, b.g, sin(b.f * PI * 2 * (f.k === 'pigeon' ? 1.15 : .72)) * .78 + .12); }
      } if (!live) { this.flocks.delete(key); (this.gone ??= {})[key] = this.t + any(120, 260); }
    }
    for (let i = this.up.length - 1; i >= 0; i--) { const b = this.up[i], wind = a.weather.now.wind || 0; b.t += dt; b.in = damp(b.in, b.out ? 0 : 1, .5, dt); const sp = 6.4 / b.R * b.d; b.a += sp * dt; const D = hypot(b.x - me.p.x, b.z - me.p.z); if (D > 40) { b.x = damp(b.x, me.p.x + any(-9, 9), .10, dt); b.z = damp(b.z, me.p.z + any(-9, 9), .10, dt); } const far = (1 - b.in) * 70, x = b.x + sin(b.a) * (b.R + far), z = b.z + cos(b.a) * (b.R + far), y = max(0, city.land(x, z)) + b.h + sin(b.t * .35) * 2.2; if (b.out && b.in < .05) { this.up.splice(i, 1); continue; } const beat = sin(b.t * .55 + i) > .35 ? 1 : 0; b.f = damp(b.f, beat, 2, dt); this.put('gull', x, y, z, b.a + PI / 2 * b.d, sin(b.t * .35 + 1.5) * .06, -b.d * .32, 1.12, .13 + sin(b.t * 15) * .52 * b.f + sin(b.t * 1.7) * .03 * (1 + wind)); if ((b.c = (b.c ?? any(3, 16)) - dt) < 0) { b.c = any(9, 34); this.cry('gull', x, z, .55); } }
    for (const k of FLOCK) { const q = this.kits[k]; for (const o of [q.sit, q.fly, q.wing]) { o.visible = o.count > 0; if (o.count) o.instanceMatrix.needsUpdate = true; } }
  }
  // ---------- the voices of the hour ----------
  every(k, lo, hi, f) { if (this.t < (this.next[k] ?? (this.next[k] = this.t + any(0, hi)))) return; this.next[k] = this.t + any(lo, hi); f(); }
  voices(roof) {
    const { a } = this, { snd, weather, sim } = a; if (!snd.c) return; const n = weather.now, h = sim.s.min / 60, q = weather.year, warm = n.t, dry = n.rain < .06, g = 1, wood = this.wood, night = h > 20.6 || h < 5, still = a.eyes.on ? 1 : .85, o = (f, v, d, t, f2, w) => snd.o(f, v * g * still, d, t, f2, w), from = (k, r) => { const p = this.seat[k]; return !p || hypot(p.x - a.me.p.x, p.z - a.me.p.z) > r * 1.9 || random() < .06 ? this.seat[k] = (w => ({ x: a.me.p.x + sin(w) * r, z: a.me.p.z + cos(w) * r, amb: 1, sky: 1 }))(any(0, 6.3)) : p; }, every = (k, lo, hi, r, f) => this.every(k, lo, hi, () => snd.put(from(k, r), f));
    if (dry && warm > 11 && night) { every('cricket', .55, .95, 9, () => { const f = 4150 + 40 * warm + any(-30, 30), v = .0055 * clamp((warm - 9) / 8, .2, 1); for (let i = 0; i < 3; i++) o(f, v, .028, 'triangle', f * .98, i * .046); }); every('cricket2', .8, 1.7, 14, () => { for (let i = 0; i < 4; i++) o(4900, .0022, .022, 'triangle', 4850, i * .038); }); }
    if (dry && warm > 24 && h > 10 && h < 18.5 && wood > .1) every('cicada', .9, 1.3, 13, () => snd.n(5400, 9, .010 * g * min(1, wood + .3), 1.6, 'bandpass', 5900));
    // small birds: loudest at first light, in spring most of all, hardly any in winter
    const dawn = h > 5.2 && h < 9 ? 1 : h > 17 && h < 19.6 ? .45 : h >= 9 && h <= 17 ? .22 : 0, spring = q < .25 ? 1 : q < .5 ? .7 : q < .75 ? .35 : .15; if (dry && dawn && n.wind < 9) every('song', 1.6 / max(.1, dawn * spring) * .7, 5 / max(.1, dawn * spring), 17, () => { const b = any(2300, 4200), v = .011 * (.4 + .6 * wood), k = random() * 4 | 0, w = any(.3, 1); for (let i = 0, m = 3 + random() * 5 | 0; i < m; i++) { const f = b * (k === 0 ? 1 + .22 * (i % 2) : k === 1 ? 1 - i * .05 : k === 2 ? 1 + .3 * sin(i * 1.7) : 1.1); o(f, v * w, k === 3 ? .045 : .085, 'sine', f * (k === 1 ? .82 : 1.16), i * (k === 3 ? .07 : .125)); } });
    if (dry && night && wood > .22) every('owl', 16, 48, 38, () => { const w = any(.3, .8); for (const [t, d] of [[0, .42], [.75, .16], [.98, .60]]) { o(372, .034 * w, d, 'sine', 338, t); o(744, .006 * w, d, 'sine', 676, t); } });
    if (dry && night && warm > 9 && this.pond > 0) every('frog', .5, 1.6, 16, () => { const f = any(130, 175); for (let i = 0; i < 2; i++) { o(f * 5, .010 * this.pond, .09, 'sawtooth', f * 3.4, i * .13); } });
    if (night && !roof) every('dog', 40, 140, 60, () => { const w = any(.10, .24), p = any(165, 215), m = 2 + random() * 5 | 0; for (let i = 0; i < m; i++) snd.later(() => { snd.k = w; snd.voice(p, .22, .17, .62, 1.25); }, i * any(300, 430)); });
    if (h > 7 && h < 19 && dry) this.every('caw', 24, 80, () => this.cry('crow', a.me.p.x + any(-34, 34), a.me.p.z + any(-34, 34), .8));
  }
  // ---------- thunder ----------
  storm(dt) {
    const { a } = this, { weather, world, snd, sim } = a, n = weather.now, k = n.snow ? 0 : clamp((n.rain - .55) / .4, 0, 1), slot = floor((sim.s.day * 1440 + sim.s.min) / 9); if (k > 0 && this.slot !== undefined && slot !== this.slot && H(slot, 7, 80) < .16 + .38 * k) { const far = lerp(300, 3800, H(slot, 9, 81)); this.flash = 1; this.fl = lerp(1, .35, far / 3800); weather.drip.strike(slot % 9973, far); this.boom.push({ t: this.t + far / 340, far }); } this.slot = slot;
    if (this.flash > 0) { this.flash -= dt * 2.6; const f = this.flash > .78 ? (this.flash - .78) / .22 : this.flash > .55 ? 0 : this.flash > 0 ? this.flash / .55 * .55 : 0, w = f * this.fl * (a.calm ? .15 : 1); if (w > 0) { world.hemi.intensity += 2.4 * w; world.hemi.color.lerp(this.white ??= new THREE.Color(0xc6d4ff), .7 * w); } }
    for (let i = this.boom.length - 1; i >= 0; i--) { const b = this.boom[i]; if (this.t < b.t) continue; this.boom.splice(i, 1); snd.thunder?.(b.far, this.roof); this.loud = this.t + 3.2; }
  }
  // while it thunders nothing else is heard as far
  get cover() { return this.t < (this.loud || 0) ? .45 : 1; }
  // ---------- everything ----------
  update(dt) {
    const { a } = this, { me, city, playing } = a; if (!playing || dt <= 0) return; this.t += dt; this.roof = !!(a.shops.in || a.inside(me.p));
    if ((this.coastT -= dt) < 0) { this.coastT = 1.6; let c = 0, w = 0, p = 0; for (let i = 0; i < 16; i++) for (const r of [12, 26, 44]) { const k = city.kind(me.p.x + sin(i * .393) * r, me.p.z + cos(i * .393) * r); if (k === K.sea) c += r < 30 ? 2 : 1; if (k === K.wood || k === K.scrub) w++; if (k === K.water || k === K.pool) p += r < 20 ? 2 : .6; } this.coast = min(1, c / 26); this.wood = min(1, w / 24); this.pond = min(1, p / 5); }
    if ((this.lookT -= dt) < 0) { this.lookT = .7; this.find(); } const S = this.scares(); for (const c of [...this.cats.values()]) this.tend(c, dt, S); this.birds(dt, S); this.mites.update(dt, this.roof); this.voices(this.roof); this.storm(dt);
  }
}
const ceil2 = i => Math.ceil(i / 2);
