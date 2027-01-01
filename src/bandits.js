// The bandits: groups of people with a camp, a house or the open road, who stand guard, sit by the fire, search, warn, shoot, take cover, run and give up.
// Who they are comes from people.js, where they live from camps.js. Here is what they do.
// A band near a player is run by one game, the first that comes close; the others see what that game tells them.
// What has to last is kept in the save under s.bands: who is dead, who was hurt, what they think of whom, whether the place was found or taken.
import * as THREE from 'three';
import { BANDS, BAND, GANGS, FIRES, ROUTES, REACH, COVER, layout, posts, duty, beat, spot, roams } from './camps.js';
import { roster, pockets, TRAITS, LINES } from './people.js';
import { Hero } from './hero.js';
import { Others } from './others.js';
import { Animator, ANIMS, locomotion, stance, gripOf, cycleTime, mixPose, newPose, upper, ss } from './anims.js';
import { WEAPONS, ITEMS, isDrink } from './sim.js';
import { own } from './field.js';
import { root } from './inside.js';
import { BUILD } from './build.js';
const { sin, cos, atan2, hypot, abs, min, max, round, floor, random, sign, PI } = Math, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt)), wrap = a => atan2(sin(a), cos(a)), any = l => l[random() * l.length | 0], r1 = v => round(v * 10) / 10, r2 = v => round(v * 100) / 100, V = new THREE.Vector3();
const NEAR = 112, FAR = 150, DAY = 1440, WALK = 1.12, STOP = 90, REST = 30, STATES = ['post', 'look', 'warn', 'fight', 'flee', 'yield', 'fall', 'down', 'rise', 'reel', 'dead', 'leave'], CALM = { post: 1, look: 1, warn: 1 }, LOW = { fall: 1, down: 1, rise: 1 };
const ACTS = ['stand', 'sit', 'warm', 'search', 'talk'], FALL = 1.9, RISE = 1.1, WEEK = 7 * DAY;
// the round of a band on the road: its corners, how far each is from the start, and how long it is
// a raid: the open space before the garage door, the shelves inside, how rarely it comes (in days), what they are after
const YARD = [1.2, 9.4], SHELF = [.3, .6], REST_ = 5, GRUDGE = -.4, WANT = ['food', 'med', 'ammo', 'aid', 'weapon', 'gun'];
const LOOPS = {}; const loop = id => LOOPS[id] ??= (() => { const r = ROUTES[id], P = [], D = [0]; for (let i = 0; i < r.length; i += 2) P.push([r[i], r[i + 1]]); P.push(P[0]); for (let i = 1; i < P.length; i++) D.push(D[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, D, L: D.at(-1) }; })();
const along = (id, s) => { const { P, D, L } = loop(id); s = (s % L + L) % L; let i = 1; while (i < D.length - 1 && D[i] < s) i++; const k = (s - D[i - 1]) / (D[i] - D[i - 1] || 1), a = P[i - 1], b = P[i]; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), atan2(b[0] - a[0], b[1] - a[1])]; };
export class Bandits {
  constructor(a) { Object.assign(this, { a, live: new Map(), list: [], ids: new Map(), t: 0, look_: 0, make: 0, shots: [], fires: [], told: {}, lines: new Map(), rosters: {}, on: true }); this.O = new Others(a, a.net); this.flash = 0; }
  get s() { return this.a.sim.s.bands ??= {}; }
  get now() { const s = this.a.sim.s; return s.day * DAY + s.min; }
  st(id) { return this.s[id] ??= {}; }
  get me_() { return this.a.net.on ? this.a.net.name : 'you'; }
  people(b) { if (b.own) return this.a.settlers.men(b); const n = this.s[b.id]?.n || 0, k = b.id + n; return this.rosters[k] ??= roster(b, n); }
  band_(id) { return BAND.get(id) || this.a.settlers.band(id); }
  // the box with what one of them has on him
  bag(q) { return (q.band.b.own ? 'ownp' + q.i : 'man' + q.id); }
  // do these two bands go for each other? Another gang always. His own people only leave those alone who leave him alone
  quarrel(P, Q) { const w = P.b.own ? P : Q.b.own ? Q : null, o = w === P ? Q : P; if (!w) return P.b.g !== Q.b.g; return !o.b.own && (o.b.k === 'raid' || this.hates(o, w.b.who) || (o.anger['*own'] || 0) > this.t); }
  // everybody who can be hit: the dead and them. Only those with a body near enough to matter
  get all() { const H = this.a.horde.list; return this.list.length ? [...H, ...this.list] : H; }

  // ---------- where they are ----------
  // how far the ones on the road have come by now. They stop every so often to look through things, and stay where they are at night
  dist(b, t = this.now) { const d = floor(t / DAY), m = clamp(t - d * DAY - 380, 0, 860), full = (d * 860 + m) * WALK * 1.5, C = STOP + REST, k = floor(full / C); return k * STOP + min(STOP, full - k * C) + (this.s[b.id]?.o || 0) + this.offset(b); }
  offset(b) { return b.id.charCodeAt(0) * 37 + b.id.charCodeAt(3) * 211; }
  pausing(b) { const t = this.now, d = floor(t / DAY), m = t - d * DAY; if (m < 380 || m > 1240) return 2; const full = (d * 860 + m - 380) * WALK * 1.5, C = STOP + REST; return full % C > STOP ? 1 : 0; }
  where(b) { const B = this.live.get(b.id); if (!roams(b)) return [b.x, b.z]; if (B?.q.length) { let x = 0, z = 0, n = 0; for (const q of B.q) if (q.st !== 'dead') { x += q.x; z += q.z; n++; } if (n) return [x / n, z / n]; } if (b.k === 'raid') return this.s[b.id]?.at || [1e9, 1e9]; return along(b.id, B?.hold ?? this.dist(b)); }
  // wiped out: nobody left
  gone(b) { const s = this.s[b.id]; return !!s?.w; }

  // ---------- what they think of him ----------
  // -1 they shoot on sight, 0 a stranger, 1 one of theirs
  mood(b, who) { if (b.own) return 1; const s = this.s, boss = this.people(b)[0]; return clamp(TRAITS[boss.trait].mood + (s[b.g]?.['m_' + who] || 0) + (s[b.id]?.['m_' + who] || 0), -1, 1); }
  // what one band is told the whole gang hears of, by and by: half as much
  feel(b, who, d) { if (b.own) return; const s = this.st(b.id), g = this.st(b.g), k = 'm_' + who; s[k] = r2(clamp((s[k] || 0) + d, -1.3, 1.3)); g[k] = r2(clamp((g[k] || 0) + d * .4, -1, 1)); this.a.save(); }
  hates(B, who) { if (B.b.own || B.grace?.[who] > this.t) return false; return (B.anger[who] || 0) > this.t || this.mood(B.b, who) <= -.5; }
  anger(B, who, s = 60) { B.anger[who] = max(B.anger[who] || 0, this.t + s); }

  // ---------- coming into being and going again ----------
  wake(b, told) {
    const S = this.st(b.id), B = { b, q: [], by: 0, heard: -9, anger: {}, warn: null, sent: 0, age: 0, seenT: 0, heat: 0, near: 0, nearT: 0, hold: undefined, chatT: 8 + random() * 20 }; this.live.set(b.id, B); if (b.own) { this.a.settlers.muster(B); return B; } const R = this.people(b), H = this.a.sim.s.min / 60, P = posts(b), n0 = S.n || 0; let k = 0; const lead = b.k === 'pack' ? along(b.id, this.dist(b)) : b.k === 'raid' ? [...S.at || this.where(b), atan2(YARD[0] - (S.at?.[0] || 0), YARD[1] - (S.at?.[1] || 0))] : null;
    for (const m of R) {
      const d = S['d' + m.i]; if (!d && b.k === 'raid' && !S.go && !told) continue; if (d && (d[3] || this.now - d[2] > 2 * DAY)) continue; const post = d ? P[m.i] || ['round', 0, 0, 0] : duty(b, m.i, H, R.length); let x, z, yaw = 0; if (d) [x, z] = d; else if (lead) { const s = m.i ? (m.i % 2 ? 1.1 : -1.1) : 0; x = lead[0] + cos(lead[2]) * s - sin(lead[2]) * m.i * 1.1; z = lead[1] - sin(lead[2]) * s - cos(lead[2]) * m.i * 1.1; yaw = lead[2]; } else if (post[0] === 'round') { const l = beat(b), [u, v] = l[(k = (k + 2) % l.length)]; [x, z] = spot(b, u, v); } else { [x, z] = spot(b, ...(post[0] === 'bed' ? post.slice(5, 7) : post.slice(1, 3))); yaw = (b.a + post[3]) * PI / 180; }
      this.mint(B, m, { id: `${b.id}-${n0}-${m.i}`, x, z, yaw, d, post, leg: k });
    }
    for (const l of layout(b)) if (FIRES[l[0]]) { const [x, z] = spot(b, l[1], l[2]); this.fires.push({ b: b.id, x, z, y: this.a.city.land(x, z) + FIRES[l[0]], big: l[0] === 'campfire', cook: l[0] === 'stove', n: 0 }); } if (b.k === 'pack') this.fires.push({ b: b.id, pack: 1, x: 0, z: 0, y: 0, n: 0 }); return B;
  }
  // one of them, there where he stands. d: he is dead already
  mint(B, m, { id, x, z, yaw = 0, y, d, post = ['own', 0, 0, 0], leg = 0 }) {
      const S = this.st(B.b.id), q = { man: 1, get by() { return this.band.by; }, id, i: m.i, m, b: null, band: B, K: { arm: this.armour(m), id: 'bandit', look: m.look }, k: 0, name: m.name, x, z, y: 0, yaw, v: 0, phase: random(), st: d ? 'dead' : 'post', t: d ? 99 : 0, hp: S['h' + m.i] ?? m.hp, aware: 0, sense: random() * .3, eye: 0, px: 0, pz: 0, d: 99, cool: 0, post, leg, act: 0, rdy: 0, mag: 0, spare: 0, foe: null, crawl: false, up: !d && post[0] === 'tower' ? post[4] : 0, h: { s: random(), splay: random() }, disarmed: S['k' + m.i] ? 1 : 0, gait: .9 + random() * .2, card: { sl: [], at: -1, h: [] }, props: {}, says: '', sayT: 0, slot: m.i };
      q.g = q.up ? this.a.city.land(x, z) + q.up : this.a.city.floor(x, z, y ?? (d ? undefined : 1e9)); this.weapons(q); q.gun = m.gun && !q.disarmed ? m.gun : null; if (q.gun) { const W = WEAPONS[q.gun]; q.mag = W.mag; q.spare = W.mag * 3 + 6; } B.q.push(q); this.list.push(q); this.ids.set(q.id, q); return q;
  }
  armour(m) { return ARM[m.look.vest] || 0; }
  // which weapons hang on them, and which one they reach for
  weapons(q) { const { m } = q, l = q.disarmed ? [] : [m.gun, m.blade].filter(Boolean), S = [null, null, null, null]; for (const k of l) { const n = (WEAPONS[k].long ? [0, 1] : [2, 3]).find(n => !S[n]); S[n ?? 3] = k; } q.card.sl = S; q.rearm = 1; }
  // his own people save their rounds: one or two of the dead are a matter for a blade
  best(q) { const f = q.foe?.q; if (q.band.b.own && f && !f.man && q.m.blade !== 'fists' && q.hp > q.m.hp * .45 && this.a.horde.list.filter(z => z.st !== 'dead' && hypot(z.x - q.x, z.z - q.z) < 9).length < 3) return q.m.blade; return q.gun && (q.mag > 0 || q.spare > 0) && (q.band.b.own || !q.foe || this.dares(q.band, q, q.foe)) ? q.gun : q.disarmed ? 'fists' : q.m.blade; }
  sleep(B) { if (B.b.own) this.a.settlers.part(B); if (!B.by) this.keep(B); for (const q of B.q) this.drop(q); this.live.delete(B.b.id); this.fires = this.fires.filter(f => f.b !== B.b.id); }
  drop(q) { this.a.bows.shed(q); this.bare(q); this.list.splice(this.list.indexOf(q), 1); if (this.ids.get(q.id) === q) this.ids.delete(q.id); }
  bare(q) { q.tag?.remove(); q.tag = null; if (q.H) { this.O.forget(q); q.H = null; } q.b = null; }
  // wounds and the way they have come, written down
  keep(B) { const S = this.st(B.b.id); for (const q of B.q) if (q.st !== 'dead' && q.st !== 'leave') { const h = round(q.hp); if (h < q.m.hp) S['h' + q.i] = h; else delete S['h' + q.i]; } if (B.hold !== undefined) { S.o = round(((S.o || 0) + B.hold - this.dist(B.b))); B.hold = undefined; } }
  body(q) { q.H = new Hero(q.m.look); q.pose = newPose(); q.anim = new Animator(); this.a.scene.add(q.H.group); q.b = { g: q.H.group, rig: q.H.rig, m: q.H.body }; q.rearm = 1; }

  // ---------- each frame ----------
  update(dt, view) {
    if (!this.on) return; const { a } = this, { me, net } = a; this.t += dt; if ((this.look_ -= dt) <= 0) { this.look_ = .5; this.survey(); this.grudge(); }
    for (const S of [...this.shots]) if ((S.t -= dt) <= 0) { this.shots.splice(this.shots.indexOf(S), 1); if (this.alive(S.f)) { this.at(S.f); if (!this.sees(S.q, S.f.x, S.f.z, S.f.y)) continue; } this.hurt(S.f, S.d, S.k, S.q); }
    for (const B of this.live.values()) { B.age += dt; if (B.by) { this.follow(B, dt); continue; } if (me.dead && net.on) { const [x, z] = this.where(B.b); if (net.close(x, z, NEAR)) continue; } B.busy = 0; B.heat = max(0, B.heat - dt * .018); if ((B.nearT -= dt) <= 0) { B.nearT = .8; const [x, z] = this.where(B.b); B.near = a.horde.list.reduce((n, o) => n + (o.st !== 'dead' && hypot(o.x - x, o.z - z) < 42 ? 1 : 0), 0); } for (const q of B.q) { this.run(B, q, dt); if (!CALM[q.st] && q.st !== 'dead' && q.st !== 'leave' || q.st === 'warn') B.busy = 1; } this.road(B, dt); this.party(B, dt); this.group(B, dt); if (net.on && net.mates.length && (B.sent -= dt) <= 0) { B.sent = B.busy ? .14 : .3; this.send(B); } }
    this.apart(dt); this.draw(dt, view); this.burn(dt); this.tags(dt);
  }
  // who has come close, and who is far enough to be forgotten
  survey() {
    const { a } = this, { me, net, city } = a, own = a.settlers.bands(); for (const B of [...this.live.values()]) if (B.b.own && !own.includes(B.b)) this.sleep(B); for (const b of [...BANDS, ...own]) {
      let B = this.live.get(b.id); const [x, z] = this.where(b), d = hypot(x - me.p.x, z - me.p.z), S = this.s[b.id];
      if (b.k === 'raid' && !S?.at) continue; if (B && b.k === 'raid' && !S.go) { for (const q of [...B.q]) if (q.st !== 'dead') { B.q.splice(B.q.indexOf(q), 1); this.drop(q); } if (!B.q.length) { this.sleep(B); continue; } } if (S?.w && b.k !== 'raid' && !S.cl && this.now - S.w > WEEK && d > 170 && !net.close(x, z, 170) && (!net.on || net.keeper)) { this.settle(b); continue; }
      if (!B) { if (d < NEAR && !me.dead && city.square(x, z)?.plan) { B = this.wake(b); if (net.on) { const p = net.close(x, z, NEAR); if (b.f ? b.f !== net.name && net.mates.some(p => p.name === b.f) : p && !net.first(x, z)) { B.by = b.f ? net.mates.find(p => p.name === b.f).id : p.id; B.heardT = this.t; } } } continue; }
      if (d > FAR) { this.sleep(B); continue; } if (b.own) a.settlers.muster(B); if (B.by && !(b.f && b.f !== net.name) && this.t - B.heardT > 1.8 && !me.dead) { B.by = 0; for (const q of B.q) { q.foe = null; if (q.st === 'fight' || q.st === 'warn') this.go(q, 'post'); } }
      if (!B.by && me.dead && net.on) { B.sent = 9; } if (!b.own && !S?.sn && B.seenT > 1.2 && !roams(b)) { this.st(b.id).sn = 1; a.toast(b.k === 'base' ? `A stronghold. This is where ${GANGS[b.g].n} live. It is on the map now.` : `A ${b.k === 'camp' ? 'camp' : 'house'} of ${GANGS[b.g].n}. It is on the map now.`); a.save(); }
    }
  }
  // somebody else has moved into an empty camp
  settle(b) { const S = this.st(b.id), n = (S.n || 0) + 1, sn = S.sn, { loot, box } = this.a.sim.s; for (const k in S) delete S[k]; S.n = n; if (sn) S.sn = 1; for (const [, u, v, , l] of layout(b)) if (l) { const [x, z] = spot(b, u, v); for (const o of [loot, box]) for (const k in o) if (k[0] === 'z') { const p = this.stallAt(k); if (p && hypot(p.x - x, p.z - z) < 1) delete o[k]; } } for (const k in box) if (k.startsWith(`man${b.id}-`)) delete box[k]; this.a.save(); }
  stallAt(k) { const m = /^z(-?[\d.]+),(-?[\d.]+)$/.exec(k); return m ? { x: +m[1], z: +m[2] } : null; }

  // ---------- one of them, one frame ----------
  go(q, st, o) { if (q.fix) this.a.settlers.rise(q); if (st === 'post') { q.wk = null; q.plan = null; q.pt = 0; q.dt = 0; } q.hunt = null; q.st = st; q.t = 0; q.act = 0; Object.assign(q, o); }
  run(B, q, dt) {
    const { a } = this, { me, city } = a; q.t += dt; q.cool = max(0, q.cool - dt); q.d = hypot(q.x - me.p.x, q.z - me.p.z); if (q.st === 'leave') return; q.pz_ = q.fix; const dead = q.st === 'dead'; if (dead && q.t > 3 && abs(q.px) + abs(q.pz) < .01) return; if (q.daze > 0) q.daze -= dt; else if (!dead && !LOW[q.st] && (q.sense -= dt) <= 0) { q.sense = .22 + random() * .06; this.think(B, q); }
    q.want = 0; if (q.sw && (q.sw.t += dt * 1.05) > ANIMS[q.sw.k].dur) q.sw = null; if (q.load > 0 && (q.load -= dt) <= 0) { const W = WEAPONS[q.gun], n = min(W.mag, q.spare); q.mag = n; q.spare -= n; }
    this['do_' + q.st]?.(B, q, dt); q.v = damp(q.v, q.want, q.want > q.v ? 5 : 9, dt); q.rdy = damp(q.rdy, q.aim ? 1 : 0, 9, dt); q.kick = max(0, (q.kick || 0) - dt * 7);
    if (abs(q.px) + abs(q.pz) > .01) { q.x += q.px * dt; q.z += q.pz * dt; const k = Math.exp(-7 * dt); q.px *= k; q.pz *= k; q.moved = 1; } if (q.fix) { q.px = q.pz = 0; q.v = 0; q.moved = 0; return; } if (q.moved) { q.moved = 0; if (!q.up) a.world.collide(this.box(q), .24); } if (q.v > .05) q.phase = (q.phase + dt / cycleTime(q.v)) % 1; const g = q.up ? city.land(q.x, q.z) + q.up : city.floor(q.x, q.z, q.g + .4); q.g = abs(g - q.g) > .9 ? damp(q.g, g, 5, dt) : g;
  }
  box(q) { return { get x() { return q.x; }, set x(v) { q.x = v; }, get z() { return q.z; }, set z(v) { q.z = v; }, get y() { return q.g; } }; }
  // towards a place, round whatever is in the way. Gives back how far it still is
  walk(q, x, z, speed, dt, face) {
    if (q.up) return 0; const d = hypot(x - q.x, z - q.z); if (d < .25) return d; const { city, way } = this.a; let gx = x, gz = z;
    // getting nowhere: he thinks about the way round, and keeps to it
    if (q.path && (hypot(q.pTo[0] - x, q.pTo[1] - z) > 3 || (q.pT -= dt) <= 0)) q.path = null; while (q.path?.length && hypot(q.path[0][0] - q.x, q.path[0][1] - q.z) < .5) q.path.shift(); if (q.path && !q.path.length) q.path = null; if (q.path) [gx, gz] = q.path[0];
    if ((q.ckT = (q.ckT ?? 0) + dt) > .9) { if (q.ckX !== undefined && speed > .4 && d > 1.1 && !q.shut && !q.route && q.ckT < 1.2 && hypot(q.x - q.ckX, q.z - q.ckZ) < .3) { q.path = this.trek(q, x, z); if (q.path) { q.pTo = [x, z]; q.pT = 25; } else q.ckT = -2.5; q.eye = 0; } if (q.ckT > 0) q.ckT = 0; q.ckX = q.x; q.ckZ = q.z; }
    const dx = gx - q.x, dz = gz - q.z;
    if ((q.eye -= dt) <= 0) {
      q.eye = .22 + random() * .08; const A = atan2(dx, dz), ok = (A, l) => city.clear(q.x, q.z, q.x + sin(A) * l, q.z + cos(A) * l, .27, 0, q.g), l = min(hypot(dx, dz), 3.2); let to = A; const N = this.a.nav, yard = !q.route && N.covers(q.x, q.z) && N.covers(x, z); q.shut = null; if (q.path) { q.side = 0; if (!ok(A, min(l, 1.2)) && q.v < .2 && q.pT < 24) q.path = null; } else if (yard && !N.open(q.x, q.z, x, z)) { const [X, Z, s] = N.step(N.field(x, z, 2), q.x, q.z); to = atan2(X - q.x, Z - q.z); if (s && s.t !== 'window') { if (this.a.base.edge(s, q.x, q.z)[2] < .75) q.shut = s; } q.eye = .12; } else if (!ok(A, l)) { to = null; const f = q.foe && q.foe.me && d < 30 && (q.seen || this.t - (q.lastT || 0) < 4) ? this.a.estate.hunt(q.x, q.z, q.g) || way.step(q.x, q.z) : null; if (f) to = atan2(f[0] - q.x, f[1] - q.z); else { const s = q.side ||= random() < .5 ? 1 : -1; for (const k of [.4, .8, 1.25, 1.7, 2.2]) { if (ok(A + k * s, 2)) { to = A + k * s; break; } if (ok(A - k * s, 2)) { to = A - k * s; q.side = -s; break; } } } if (to === null) to = q.yaw + 2 + random() * 2; q.eye = .4; } else q.side = 0; q.to = to;
      // standing still although he means to walk: something small is in the way
      if (q.wasX !== undefined && speed > .4 && hypot(q.x - q.wasX, q.z - q.wasZ) < .06 && q.v > .4) { q.to += (random() < .5 ? 1 : -1) * (1 + random()); q.eye = .6; } q.wasX = q.x; q.wasZ = q.z;
    }
    if (q.shut) { this.batter(q, dt); return d; } const to = q.to ?? atan2(dx, dz); q.want = speed; const back = face !== undefined ? abs(wrap(to - face)) : 0; this.turn(q, face ?? to, dt, 7); q.dir = face !== undefined ? wrap(to - q.yaw) : 0; const m = (face !== undefined ? 1 : clamp(1.25 - abs(wrap(to - q.yaw)) * .8, .1)) * q.v * (back > 1.9 ? .8 : 1) * dt; q.x += sin(to) * m; q.z += cos(to) * m; q.moved = 1; return d;
  }
  // the way there over open ground, as a list of corners: the nearest he can get when there is no way all the way
  trek(q, x, z) {
    const { city } = this.a, C = .8, R = 34, X = q.x, Z = q.z, W = 2 * R + 1, seen = new Map([[R * W + R, -1]]), open = [[R * W + R, 0, hypot(x - X, z - Z)]], free = new Map(), at = k => [X + (k % W - R) * C, Z + (floor(k / W) - R) * C], ok = k => { let v = free.get(k); if (v === undefined) { const [a, b] = at(k); free.set(k, v = city.free(a, b, .3) && !(city.depth(a, b) > .5) ? 1 : 0); } return v; }; let best = R * W + R, bh = hypot(x - X, z - Z) - .4;
    for (let n = 0; n < 900 && open.length; n++) {
      let m = 0; for (let i = 1; i < open.length; i++) if (open[i][1] + open[i][2] < open[m][1] + open[m][2]) m = i; const [k, g, h] = open[m]; open[m] = open.at(-1); open.pop(); if (h < bh) { bh = h; best = k; } if (h < C) break; const i = k % W, j = floor(k / W);
      for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { if (i + u < 0 || j + v < 0 || i + u >= W || j + v >= W) continue; const o = (j + v) * W + i + u; if (seen.has(o) || !ok(o) || u && v && (!ok(j * W + i + u) || !ok((j + v) * W + i))) continue; const [a, b] = at(o); if (hypot(a - x, b - z) > R) continue; seen.set(o, k); open.push([o, g + hypot(u, v) * C, hypot(a - x, b - z)]); }
    }
    if (best === R * W + R) return null; const P = []; for (let k = best; k >= 0 && k !== R * W + R; k = seen.get(k)) P.unshift(at(k)); const L = []; let from = [X, Z]; for (let i = 0; i < P.length; i++) if (i === P.length - 1 || !city.clear(...from, ...P[i + 1], .28, 0, q.g)) { L.push(P[i]); from = P[i]; } return L;
  }
  // a door, a fence or a shutter in the way: gates are opened, the rest is beaten down
  batter(q, dt) {
    const s = q.shut, { a } = this, { base, snd, fx } = a, [x, z] = s.t === 'door' ? (([p, r, c, e]) => [min(max(q.x, p), c), min(max(q.z, r), e)])(base.box(s)) : base.edge(s, q.x, q.z), yaw = hypot(x - q.x, z - q.z) > .05 ? atan2(x - q.x, z - q.z) : q.yaw; q.want = 0; if (this.turn(q, yaw, dt, 8) > .5) return; if (/gate|hdoor/.test(s.t) && !s.o) { base.toggle(s, base.sideOf(s, q)); snd.by(q).play('shut'); q.shut = null; q.eye = 0; return; } if (q.sw || (q.bat = (q.bat || 0) - dt) > 0) return; q.bat = .9 + random() * .5; q.arm = q.disarmed ? 'fists' : q.m.blade; q.sw = { k: q.disarmed ? 'hook' : gripOf(q.arm) === 'two' ? 'hew' : 'smash', t: 0, done: 1 };
    const metal = s.t === 'shutter' || s.t === 'mesh' || s.lv > 1; snd.by(q).play(metal ? 'clang' : 'thud'); fx.burst(metal ? 'metal' : 'wood', x, q.g + 1.2, z, -sin(q.yaw), -cos(q.yaw), 5, .5); a.horde.noise(q.x, q.z, 34, .1, 'banging'); if (base.hurt(s, (s.t === 'shutter' ? .55 : 1) * (18 + 16 * q.m.skill.brawl), a.sim.s.boards)) { fx.burst(metal ? 'metal' : 'wood', s.x, 1, s.z, 0, 0, 16, 1); snd.by(q).play('crash'); a.horde.on.broke?.(s); q.shut = null; }
  }
  turn(q, yaw, dt, k = 5) { const w = wrap(yaw - q.yaw); q.yaw += clamp(w * k, -5.5, 5.5) * dt; return abs(w); }
  say(q, l, all) { if (!l || q.sayT > 1.2 && !all) return; const t = Array.isArray(l) ? any(l) : l; q.says = t; q.sayT = 2.2 + t.length * .06; if (q.d < 40) this.a.net.ev({ t: 'bs', i: q.id, s: t }, q.x, q.z, 40); }

  // ---------- eyes and ears ----------
  // everybody worth noticing: { me | p | q, x, z, y, name }
  folk() {
    if (this.folkT === this.t) return this.folk_; this.folkT = this.t; const { a } = this, { me, net } = a, L = []; if (!me.dead && a.playing) L.push({ me: 1, hid: a.seats.hid, name: this.me_, x: me.p.x, z: me.p.z, y: me.p.y, v: me.wheels ? 9 : me.bed ? max(me.v, min(9, Math.abs(a.bed.v))) : me.v, low: me.lie > .4 ? .35 : me.sneak ? .55 : 1, armed: a.raised() && a.arms.k !== 'fists', gun: a.raised() && !!WEAPONS[a.arms.k]?.gun, yaw: me.yaw, cab: me.cab, wheels: me.wheels, say: 'you' });
    for (const p of net.mates) if (p.on) L.push({ p, hid: p.card.seat?.n > 100 && !!p.card.seat.c && a.net.vehicle(p.card.seat.of)?.k === 'van', name: p.name, x: p.x, z: p.z, y: p.y, v: p.v || 0, low: p.pose && p.pose.hipY < -.25 ? .55 : 1, armed: 0, gun: !!WEAPONS[p.card.sl?.[p.card.at]]?.gun, yaw: p.yaw || 0, cab: 0, wheels: !!p.card.seat }); return this.folk_ = L;
  }
  alive(f) { if (!f) return false; if (f.q) return f.q.st !== 'dead' && f.q.st !== 'leave' && f.q.st !== 'yield' && this.has(f.q); if (f.me) return !this.a.me.dead; return f.p.on && !f.p.dead; }
  has(q) { return q.man ? this.ids.get(q.id) === q : this.a.horde.list.includes(q); }
  // where the one he is after is now
  at(f) { if (f.q) { f.x = f.q.x; f.z = f.q.z; f.y = f.q.g; f.v = f.q.v || 0; f.low = f.q.crawl || LOW[f.q.st] ? .6 : 1; } else { const n = this.folk().find(o => f.me ? o.me : o.p === f.p); if (n) Object.assign(f, { x: n.x, z: n.z, y: n.y, v: n.v, low: n.low, cab: n.cab, wheels: n.wheels, gun: n.gun, hid: n.hid }); } return f; }
  // is there nothing between his eyes and that place: no wall of a building, room, garage or palisade, no floor and no hill. From a tower he looks over the fence
  sees(q, x, z, y = q.g) {
    const { a } = this, { city } = a, l = hypot(x - q.x, z - q.z); if (abs(y - q.g) > 5 || a.toss.hazy(q.x, q.z, x, z)) return false; if (!q.up) { const A = city.room(q.x, q.z, .05, q.g), C = city.room(x, z, .05, y); if (A !== C && (A?.base || C?.base || A && C && root(A) === root(C)) && (!A || !C || root(A) !== root(C) || abs(y - q.g) > 2)) return false; if (!a.nav.sees(q.x, q.z, x, z)) return false; }
    if (!city.clear(q.x, q.z, x, z, 0, 0, q.up ? city.land(q.x, q.z) : q.g)) return false; for (let i = 1, n = min(9, Math.ceil(l / 5)); i < n; i++) { const t = i / n; if (city.land(lerp(q.x, x, t), lerp(q.z, z, t)) > lerp(q.g + 1.5, y + 1.2, t) + .25) return false; } return true;
  }
  // shut in the back of a van he is out of everybody's sight (seats.js)
  range(q, f) { if (f.hid) return 0; const { horde } = this.a, night = horde.dark > .5 ? .5 : 1; return min(68, (30 + 22 * q.m.skill.eye) * night * (f.low ?? 1) * (f.wheels ? 1.35 : 1) * (this.a.weather?.now?.fog ? 1 - .5 * this.a.weather.now.fog : 1) * (q.up ? 1.3 : 1) * (q.act === 4 ? .12 : 1)); }
  // one of his own stands in the way of the bullet
  mate(q, f, d) { const s = (f.x - q.x) / d, c = (f.z - q.z) / d; return q.band.q.some(o => { if (o === q || o.st === 'dead' || o.st === 'leave' || o.up || LOW[o.st]) return false; const u = (o.x - q.x) * s + (o.z - q.z) * c; return u > .4 && u < d - .3 && abs((o.x - q.x) * c - (o.z - q.z) * s) < .38; }); }

  // ---------- keeping quiet ----------
  // inside their own palisade a shot does not matter much. Anywhere else it fetches every one of the dead in earshot
  safe(B, q) { return B.b.k === 'base' && hypot(q.x - B.b.x, q.z - B.b.z) < REACH.base; }
  // does this one fire, with what has happened so far? It takes less when he is hurt, when they are few, when somebody points a gun at him, and more when the dead are close
  dares(B, q, f) {
    const W = WEAPONS[q.gun]; if (W.bow || (W.loud || 50) < 16) return true; const T = TRAITS[q.m.trait], z = f.q && !f.q.man, n = q.dead || 0; if (this.safe(B, q)) return !z || q.up || n > 2 || q.hp < q.m.hp * .5; if (z) return n > T.many || n > 1 && q.hp < q.m.hp * .4; if (q.fires > this.t) return true;
    const d = hypot(f.x - q.x, f.z - q.z), up = B.q.filter(o => !['dead', 'leave', 'yield', 'flee'].includes(o.st)).length, k = B.heat + (f.gun ? .3 : 0) + (d < 5 ? .12 : 0) + .5 * (1 - q.hp / q.m.hp) + (up < 2 ? .15 : 0) - min(.3, B.near * .04) - (this.a.horde.dark > .5 ? .06 : 0); if (k < T.hush) return false; q.fires = this.t + 12; if (!B.loud && B.heat < .6) this.say(q, LINES.loud, 1); B.loud = this.t; return true;
  }
  // he, or a friend, has put down one of the dead that was after them
  helped(z, from) {
    const B = z.prey?.band, who = from > 0 ? this.a.net.who.get(from)?.name : this.me_; if (!B || B.b.own || B.by || !who) return; const n = (B.help ??= {})[who] = (B.help[who] || 0) + 1; if (n > 4) return; this.feel(B.b, who, .05); if (n !== 2) return; const q = B.q.filter(q => CALM[q.st] || q.st === 'fight').sort((p, q) => p.d - q.d)[0]; (B.grace ??= {})[who] = this.t + 60; B.anger[who] = 0; if (B.warn?.name === who) B.warn = null; if (q) this.say(q, LINES.thanks, 1); for (const q of B.q) if (q.foe && (q.foe.me ? who === this.me_ : q.foe.p?.name === who)) { q.foe = null; if (q.st === 'fight') this.go(q, 'post'); }
  }
  think(B, q) {
    const { a } = this, { b } = B, F = this.folk(); q.aim = 0;
    if (q.act === 4 && random() < .7) return; // asleep
    // people: he has to look for a moment before he is sure
    const now = q.now = {}; let near = null, nd = 1e9; for (const f of F) { const d = hypot(f.x - q.x, f.z - q.z), R = this.range(q, f); let s = (q.eyes ??= {})[f.name] || 0; if (d < R && this.sees(q, f.x, f.z, f.y)) { now[f.name] = 1; const ahead = cos(atan2(f.x - q.x, f.z - q.z) - q.yaw); s = min(1.6, s + .24 * (ahead > .15 ? 1.9 - 1.5 * d / R : d < 4 ? .8 : .22) * (q.st === 'post' && q.post[0] === 'sit' ? .7 : 1)); if (d < nd && s > .75) { nd = d; near = f; } } else s = max(0, s - .08); q.eyes[f.name] = s; if (f.me && s > .4 && d < 60) B.seenT += .25; }
    if (q.st === 'yield' || q.st === 'flee' || q.st === 'leave') return; const mine = q.foe;
    // an enemy: somebody they have a quarrel with, another gang, the dead when they are close
    let foe = null, fd = 1e9; for (const f of F) { const d = hypot(f.x - q.x, f.z - q.z); if (now[f.name] && (q.eyes[f.name] || 0) > .75 && this.hates(B, f.name) && !(B.truce > this.t && d > 3 && !((q.sore?.[f.name] || -9) > this.t - 5)) && d < fd) { fd = d; foe = f; } }
    for (const o of this.list) { if (o.band === B || !this.quarrel(B, o.band) || o.st === 'dead' || o.st === 'yield' || o.st === 'leave') continue; const d = hypot(o.x - q.x, o.z - q.z); if (d < min(fd, 42) && this.sees(q, o.x, o.z, o.g)) { fd = d; foe = { q: o, x: o.x, z: o.z, y: o.g }; } }
    // the dead: the closest of them, and how many there are. From a certain number on nobody else matters
    let zn = null, zd = 1e9, n = 0; for (const z of a.horde.list) { if (z.st === 'dead') continue; const d = hypot(z.x - q.x, z.z - q.z); if (d > 13 || q.up && d > 11) continue; const after = z.prey === q || z.prey?.band === B || z.st === 'chase' && d < 9; if (!(d < 5.5 || after) || !this.sees(q, z.x, z.z, z.g)) continue; if (d < 9) n++; if (d < zd) { zd = d; zn = z; } } q.dead = n;
    const T = TRAITS[q.m.trait], man = o => o && !(o.q && !o.q.man), swamped = zn && !b.own && !q.up && n >= T.many; let turn = 0; if (zn && (zd < fd - 3 || swamped)) { if (swamped && (man(foe) || man(mine))) { if (!(B.truce > this.t - 12)) this.say(q, LINES.swarm, 1); B.truce = this.t + 5; turn = 1; } fd = zd; foe = { q: zn, x: zn.x, z: zn.z, y: zn.g }; }
    if (swamped && !this.safe(B, q) && n >= T.many + 3 && T.nerve < 1 && q.st !== 'fall' && q.st !== 'down') { q.foe = foe; this.go(q, 'flee', { goal: null }); this.say(q, LINES.flood); return; } if (B.truce > this.t && man(mine) && !foe && !((q.sore?.[mine.me ? this.me_ : mine.p?.name] || -9) > this.t - 5)) { q.foe = null; if (q.st === 'fight') this.go(q, 'post'); }
    // whoever is being warned off has gone out of sight: he does not talk to a wall, he goes and looks
    if (q.st === 'warn' && B.warn?.q === q) { const w = B.warn, f = F.find(f => f.name === w.name); if (now[w.name]) { w.s = this.t; w.at = [f.x, f.z]; } else if (this.t - (w.s ??= this.t) > 2.5) { B.warn = null; this.go(q, 'look', { goal: w.at || [q.x, q.z], until: 8, there: 0 }); } }
    if (foe) { q.lastT = this.t; if (!mine || !this.alive(mine) || !same(mine, foe) && (turn && man(mine) || fd < hypot(mine.x - q.x, mine.z - q.z) * .7)) this.engage(B, q, foe); else q.seen = 1; return; }
    q.seen = 0; if (mine && (!this.alive(mine) || this.t - (q.lastT || 0) > (mine.q && !mine.q.man ? 3 : 14))) { const was = mine; q.foe = null; if (q.st === 'fight') { if (this.alive(was) && !(was.q && !was.q.man)) { this.say(q, LINES.lost); this.go(q, 'look', { goal: [was.x, was.z], hunt: [was.x, was.z], until: 16 + random() * 12, there: 0 }); } else this.go(q, 'post'); } }
    if (q.foe) return;
    // a stranger on their ground
    if (near && !B.warn && !b.own && CALM[q.st] && b.k !== 'raid') { const m = this.mood(b, near.name), R = roams(b) ? 9 : b.k === 'base' ? 38 : REACH[b.k] + 5, [cx, cz] = roams(b) ? [q.x, q.z] : [b.x, b.z], inn = hypot(near.x - cx, near.z - cz) < R || nd < 9 || near.armed && nd < 24 && abs(wrap(atan2(q.x - near.x, q.z - near.z) - near.yaw)) < .2; if (inn && m >= .35) { if (!(B.hey?.[near.name] > this.t) && nd < 14) { (B.hey ??= {})[near.name] = this.t + 90; this.say(q, LINES.hey); q.turnT = 3; q.face = [near.x, near.z]; } } else if (inn) { const o = this.voice(B, near, q); B.warn = { name: near.name, q: o, t: 0, n: 0, from: hypot(near.x - cx, near.z - cz), best: hypot(near.x - cx, near.z - cz) }; this.go(o, 'warn'); this.say(o, LINES.halt[o.m.trait], 1); } }
  }
  // the one who does the talking: whoever stands nearest to the stranger and has nothing better to do
  voice(B, f, q) { let o = q, bd = hypot(f.x - q.x, f.z - q.z); for (const p of B.q) if (p !== q && p.st === 'post' && p.act !== 1 && p.act !== 4) { const d = hypot(f.x - p.x, f.z - p.z); if (d < bd && this.sees(p, f.x, f.z, f.y)) { bd = d; o = p; } } return o; }
  // there is something to fight: he says so, and the others hear of it
  engage(B, q, f) {
    if (q.out && (!f.q || f.q.man)) return; q.route = 0; const dead = f.q && !f.q.man; q.foe = { ...f }; q.lastT = this.t; q.seen = 1; if (B.b.own && q.disarmed && !dead) { if (q.st !== 'flee') this.go(q, 'flee', { goal: null }); return; } if (q.st !== 'fight') { this.go(q, 'fight', { wait: .35 + random() * .7 * (1.3 - q.m.skill.aim), mv: null }); if (B.warn?.q === q) B.warn = null; if (this.t - B.heard > 9) { B.heard = this.t; this.say(q, dead ? LINES.dead : f.q ? LINES.rival : this.safe(B, q) ? LINES.home : q.gun && !this.dares(B, q, f) ? LINES.hush : LINES.fight, 1); } }
    if (!dead && B.b.k === 'base') this.alarm(B); if (!dead) for (const o of B.q) if (o !== q && !o.foe && !o.out && CALM[o.st] && hypot(o.x - q.x, o.z - q.z) < 48) { o.foe = { ...f }; o.lastT = this.t; o.seen = 0; this.go(o, 'fight', { wait: .8 + random() * 1.8, mv: null }); }
  }
  // somebody beats on a pan, and nobody in the camp sleeps through that
  alarm(B) { if (B.bell > this.t - 45) return; B.bell = this.t; const { b } = B, { a } = this; for (const k of [0, .35, .7, 1.05]) setTimeout(() => { if (this.live.get(b.id) === B) a.snd.by({ x: b.x, z: b.z }).play('clang', .8); }, k * 1000); this.own = B; a.horde.noise(b.x, b.z, 30, 0, 'an alarm'); this.own = null; for (const q of B.q) if (q.act === 4 && q.st === 'post') { this.a.settlers.rise(q); q.up_ = this.t + 60; } }
  // the whole band: the one who warns, and what they say to each other in the quiet hours
  group(B, dt) {
    const { b } = B, w = B.warn; if (w) {
      w.t += dt; const f = this.folk().find(f => f.name === w.name), { q } = w; if (!f || q.st !== 'warn') { B.warn = null; if (q.st === 'warn') this.go(q, 'post'); return; } const [cx, cz] = roams(b) ? [q.x, q.z] : [b.x, b.z], d = hypot(f.x - cx, f.z - cz), R = (roams(b) ? 9 : b.k === 'base' ? 38 : REACH[b.k] + 5) + 4; w.best = min(w.best, d);
      if (d > R || d > w.from + 9) { this.say(q, LINES.good); B.warn = null; this.go(q, 'post'); return; } const hold = TRAITS[q.m.trait].hold * (f.armed ? .55 : 1), closer = d < w.from - 5; if (d > w.from + 2.5) w.t = min(w.t, hold * .5); if (!w.n && (w.t > hold || closer)) { w.n = 1; w.t = 0; w.from = d; this.say(q, LINES.last, 1); } else if (w.n && (w.t > hold * .75 || closer)) { B.warn = null; this.anger(B, w.name, 90); this.feel(b, w.name, -.12); this.engage(B, q, f); }
    }
    if (!B.busy && b.k !== 'raid' && (B.chatT -= dt) <= 0 && (b.own || !(B.near > 5) || this.t % 9 < .1)) { B.chatT = (b.own ? 40 : 14) + random() * (b.own ? 60 : 22); const q = any(B.q.filter(q => q.st === 'post' && q.d < 24 && q.act !== 4)); if (q) b.own ? this.a.settlers.chat(q) : this.say(q, LINES.chat); }
  }
  // the ones on the road. The first of them keeps to the round, the others keep to the first
  road(B, dt) {
    const { b } = B; if (b.k !== 'pack') return; const L = B.q.filter(q => q.st !== 'dead' && q.st !== 'leave'), lead = L[0]; if (!lead) return; if (B.busy) { B.hold ??= lead.way ?? this.dist(b); B.camp = null; return; }
    if (B.hold !== undefined || lead.way !== undefined && this.dist(b) - lead.way > 70) { const S = this.st(b.id); S.o = round(((S.o || 0) + (B.hold ?? lead.way) - this.dist(b))); B.hold = undefined; } const { a } = this; if (B.near > 2 && !(B.hushT > this.t) && a.horde.list.some(z => z.st !== 'dead' && hypot(z.x - lead.x, z.z - lead.z) < 24 && this.sees(lead, z.x, z.z, z.g))) { B.hushT = this.t + 80; B.slow = this.t + 14; this.say(lead, LINES.ahead); } const s = this.dist(b); B.at = along(b.id, s); B.goal = s; B.rest = this.pausing(b);
    if (B.rest < 2) B.camp = null; else if (!B.camp) { const [x, z, a] = B.at; B.camp = [x, z]; for (const [u, v] of [[6, 0], [-6, 0], [8, 3], [-8, 3], [7, -5], [-7, -5], [11, 0], [-11, 0]]) { const X = x + cos(a) * u + sin(a) * v, Z = z - sin(a) * u + cos(a) * v; if (this.a.city.free(X, Z, 1.3) && this.a.city.clear(x, z, X, Z, .3)) { B.camp = [X, Z]; break; } } }
  }
  // ---------- a score to settle ----------
  // where a raid is bound for. yard: the open space they make for, shelf: where the things are, n: what it is called
  aim(S) {
    const { a } = this, t = S.t && a.settlers.board(S.t); if (!t) return { yard: YARD, shelf: SHELF, n: 'the garage', lot: 1 }; const L = a.settlers.stores(t).filter(o => o.t && Object.keys(o.i).length), o = L[0]; let shelf = [t.x, t.z, t.y]; if (o) for (const w of [0, PI, PI / 2, -PI / 2]) { const x = o.x + sin(o.a + w) * .75, z = o.z + cos(o.a + w) * .75; if (a.settlers.free(x, z, o.y)) { shelf = [x, z, o.y]; break; } } return { yard: [t.x, t.z], shelf, n: 'the base', t, o };
  }
  // which of his places he is at: 1 the garage, or the noticeboard of a base
  home() { const { me, city, net, settlers } = this.a; if (net.guest && city.inLot(me.p.x, me.p.z, 14)) return 1; return settlers.boards().filter(t => settlers.his(t) && (!net.on || t.by === net.name) && hypot(t.x - me.p.x, t.z - me.p.z) < 24)[0] || null; }
  // once an hour of the game's time: he is at home, awake, and somebody has good reason to be angry with him. It does not happen often
  grudge() {
    const { a } = this, { me } = a, h = floor(this.now / 60); if (h === this.hour) return; const first = this.hour === undefined; this.hour = h; const at = this.home(); if (first || me.dead || !a.playing || !at || me.act?.kind === 'sleep' || random() > .05) return; const g = Object.keys(GANGS).filter(g => (this.s[g]?.['m_' + this.me_] || 0) <= GRUDGE && BANDS.some(b => b.g === g && !roams(b) && !this.gone(b))); if (g.length) this.raid(any(g), 0, at);
  }
  // a few of them set out. Gives back whether they found a place to come from
  raid(g, now, at = 1) {
    const { a } = this, { city } = a, b = BAND.get(g + '9'), last = max(-1e9, ...Object.keys(GANGS).map(k => this.s[k + '9']?.last ?? -1e9)); if (BANDS.some(b => b.k === 'raid' && this.s[b.id]?.go) || !now && this.now - last < REST_ * DAY) return false;
    const t = at === 1 ? null : at, P = this.route(t); if (!P) return false; const B = this.live.get(b.id); if (B) this.sleep(B); this.settle(b); Object.assign(this.st(b.id), { go: this.me_, at: [P[0], P[1]], way: P, last: round(this.now), ...(t ? { t: t.id } : {}) }); a.save(); this.look_ = 0; return true;
  }
  // the way they come, walked backwards once: from the gate outwards over ground that is open, until somewhere far enough and out of sight
  route(t) {
    const { a } = this, { city, base } = a, C = 1.5, Y = t ? [t.x, t.z] : YARD; let ring = null; if (t) for (let i = 0; i < 48 && !ring; i++) { const w = random() * 6.3, r = 9 + i * .3, x = t.x + sin(w) * r, z = t.z + cos(w) * r; if (city.free(x, z, .5) && !city.room(x, z) && !base.near(x, z, 1.2) && !(city.depth(x, z) > .15)) ring = [x, z]; } if (t && !ring) return null; const gate = base.list.find(s => s.t === 'gate' && s.p === undefined), from = ring || [gate && [gate.x + sign(gate.x - .3) * (abs(gate.x) > 8 ? 1.6 : 0), gate.z + (gate.z > 12 ? 1.8 : 0)], [1.2, 17.6], [-4, 17.6], [6, 17.6], [0, 19.5]].filter(Boolean).find(p => city.free(p[0], p[1], .4)); if (!from) return null;
    const key = (i, j) => (i + 200) * 400 + j + 200, par = new Map([[key(0, 0), null]]), at = (i, j) => [from[0] + i * C, from[1] + j * C], q = [[0, 0]], ends = []; for (let n = 0; n < q.length && n < 9000; n++) { const [i, j] = q[n], [x, z] = at(i, j); if (hypot(x - Y[0], z - Y[1]) > 62) { ends.push(q[n]); continue; } for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = key(i + u, j + v); if (par.has(k)) continue; const [X, Z] = at(i + u, j + v); if (city.inLot(X, Z, 1.3) || !city.free(X, Z, .45) || city.depth(X, Z) > .15 || city.room(X, Z) || !city.clear(x, z, X, Z, .3)) { par.set(k, 0); continue; } par.set(k, q[n]); q.push([i + u, j + v]); } }
    for (let n = 0; n < 24 && ends.length; n++) { let e = ends[random() * ends.length | 0]; const [x, z] = at(...e); if (!city.square(x, z)?.plan || !city.free(x, z, 1) || a.nav.sees(a.me.p.x, a.me.p.z, x, z)) continue; const P = []; let last = at(...e); P.push(...last); for (let p = par.get(key(...e)), was = last; p; p = par.get(key(...p))) { const c = at(...p); if (!city.clear(last[0], last[1], c[0], c[1], .4) || hypot(c[0] - last[0], c[1] - last[1]) > 14) { P.push(...was); last = was; } was = c; } P.push(...from); return P.map(r1); } return null;
  }
  // the party as a whole: when it is over
  party(B, dt) {
    const { b } = B; if (b.k !== 'raid') return; const S = this.st(b.id); if (!S.go) return; const { a } = this, L = B.q.filter(q => q.st !== 'dead' && q.st !== 'leave'), R = B.r ??= { t: 0, k: 0 }; R.t += dt; this.anger(B, S.go, 5); const f = this.folk().find(f => f.name === S.go);
    if (!R.told && f?.me && L.some(q => q.d < 46)) { R.told = 1; a.toast(`Somebody is coming towards ${this.aim(S).n}, and not to say hello.`, 1); a.snd.play('heart', .7); } if (!R.said && L.some(q => { const { yard } = this.aim(S); return hypot(q.x - yard[0], q.z - yard[1]) < 13; })) { R.said = 1; this.say(L[0], LINES.raid, 1); }
    if (!R.off && (R.t > 260 || !f && R.t > 20 || R.got >= L.length && R.got)) { R.off = 1; const q = L[0]; for (const o of L) { o.out = 1; if (o.st === 'fight' || o.st === 'look') { o.foe = null; this.go(o, 'post'); } } if (q) this.say(q, R.got ? LINES.away : LINES.enough, 1); } if (!L.length) { delete S.go; delete S.way; const G = this.st(b.g), k = 'm_' + (f?.name || this.me_); S.last = round(this.now); G[k] = r2(min(.2, (G[k] || 0) + .3)); a.save(); }
  }
  do_raid(B, q, dt) {
    const R = B.r ??= { t: 0, k: 0 }, { a } = this, S = this.st(B.b.id); q.aim = 0; q.low = 0; if (q.ran && !q.out) q.out = 1; if (R.off || q.out || !S.go) { q.act = 0; q.out = 1; const [X, Z] = S.at, W = S.way || [X, Z]; q.leg_ ??= W.length / 2; const n = max(0, q.leg_ - 1); q.route = n < W.length / 2 - 1; if (this.walk(q, W[n * 2], W[n * 2 + 1], 3, dt) < 1.2 && n) q.leg_ = n; q.gone = (q.gone || 0) + dt; if (hypot(q.x - X, q.z - Z) < 4 || q.d > 70 || q.d > 42 && !q.shown || q.gone > 60 && !q.shown) q.st = 'leave'; return; }
    const W = S.way || []; q.leg_ ??= 1; if (!q.inn && q.leg_ < W.length / 2) { const n = q.leg_; q.route = 1; if (this.walk(q, W[n * 2] + (q.slot % 2 ? .4 : -.4), W[n * 2 + 1], (n < W.length / 2 - 2 ? 2.2 : 1.5) * q.gait, dt) < 1.3) q.leg_++; q.act = 0; return; } q.route = 0; if (S.t) return this.do_plunder(B, q, dt, R, S); const near = hypot(q.x - YARD[0], q.z - YARD[1]), inn = near < 5.5 || q.inn; if (inn) q.inn = 1; if (q.pick > 0) { q.act = 3; if ((q.pick -= dt) <= 0) { q.act = 0; this.steal(B, q); q.out = 1; q.t = 0; R.got = (R.got || 0) + 1; this.say(q, LINES.away); } return; } q.act = 0; const g = inn ? [SHELF[0] + (q.slot % 3 - 1) * .8, SHELF[1] + (q.slot > 2 ? .9 : 0)] : [YARD[0] + (q.slot - 1) * 1.4, YARD[1] + 1]; if (this.walk(q, g[0], g[1], (near > 30 ? 2.2 : 1.5) * q.gait, dt) < 1.1 && inn) { q.pick = 4 + random() * 2; this.say(q, LINES.take); }
  }
  // the same at a base he has built: over his floors and through his doors, or through what stands in the way
  do_plunder(B, q, dt, R, S) {
    const { a } = this, { base } = a, T = q.T_ ??= this.aim(S), [x, z, y] = T.shelf; if (!T.t) { q.out = 1; return; } if (q.shut) { q.act = 0; if (!base.list.includes(q.shut) || q.shut.o) q.shut = null; else return this.batter(q, dt); }
    if (q.pick > 0) { q.act = 3; if ((q.pick -= dt) <= 0) { q.act = 0; this.steal(B, q, T); q.out = 1; q.t = 0; R.got = (R.got || 0) + 1; this.say(q, LINES.away); } return; } q.act = 0; const d = hypot(x - q.x, z - q.z); if (d < 1.1 + q.slot * .25 && abs(q.g - y) < 1.4) { q.pick = 4 + random() * 2; this.say(q, LINES.take); return; }
    const e = q.noT > 0 ? -1 : a.settlers.step(q, x, z, y, 1.6 * q.gait, dt); if (e >= 0) { if (e < .4) { q.pick = 4; } return; } if (!(q.noT > 0)) q.noT = 4; q.noT -= dt; if (this.walk(q, x, z, 1.5, dt) > .8 && q.v < .5) { const s = base.near(q.x, q.z, 1.1, s => own(s) && s.p === undefined && !s.o && BUILD[s.t].block !== 'none', q.g); if (s) q.shut = s; }
  }
  // what the shelves lose. It is in the pockets of the one who took it, should somebody catch up with him
  steal(B, q, T) { const I = T?.o ? T.o.i : T ? {} : this.a.sim.s.inv, L = Object.keys(I).filter(k => I[k] > 0 && ITEMS[k] && WANT.includes(ITEMS[k][1]) && !k.startsWith('key.')).sort(() => random() - .5).slice(0, 2), o = {}; for (const k of L) { const n = min(4, max(1, round(I[k] * .3))); I[k] -= n; if (I[k] <= 0) delete I[k]; o[k] = n; } if (L.length) { this.st(B.b.id)['l' + q.i] = o; this.a.toast(T ? 'Somebody is going through the stores of the base.' : 'Somebody is at the garage shelves.', 1); this.a.save(); } }

  // where on the round he is nearest to
  onto(q, id, s) { let best = s, bd = 1e9; for (let k = -90; k <= 30; k += 3) { const p = along(id, s + k), d = hypot(p[0] - q.x, p[1] - q.z); if (d < bd) { bd = d; best = s + k; } } return best; }

  // ---------- what they do ----------
  do_post(B, q, dt) {
    const { b } = B; if (b.own) return this.a.settlers.live(B, q, dt); if (b.k === 'pack') return this.do_road(B, q, dt); if (b.k === 'raid') return this.do_raid(B, q, dt); if ((q.dt = (q.dt || 0) - dt) <= 0) { q.dt = 1.5; let P = duty(b, q.i, this.a.sim.s.min / 60, this.people(b).length); if (P[0] === 'bed' && (q.up_ > this.t || B.near > 7)) P = posts(b)[q.i]; if (P !== q.post && P) { if (q.fix) this.a.settlers.rise(q); q.post = P; q.t = 0; q.act = 0; } }
    const [k, u, v, a, h] = q.post; if (k === 'bed') return this.do_bed(B, q, dt); if (q.turnT > 0) { q.turnT -= dt; this.turn(q, atan2(q.face[0] - q.x, q.face[1] - q.z), dt, 3); return; }
    if (k === 'round') { const l = beat(b), p = l[q.leg % l.length], [x, z] = spot(b, ...p); if (q.stay > 0) { q.stay -= dt; q.act = q.search ? 3 : 0; if (!q.search && random() < dt * .3) q.lookY = q.yaw + (random() - .5) * 2; if (q.lookY !== undefined && !q.search) this.turn(q, q.lookY, dt, 2); return; } if (this.walk(q, x, z, .95 * q.gait, dt) < .8 || q.t > 60) { q.leg++; q.t = 0; q.search = random() < .3 ? 1 : 0; q.stay = q.search ? 4 + random() * 5 : 1.5 + random() * 7; q.lookY = undefined; } return; }
    const [x, z] = spot(b, u, v), yaw = (b.a + a) * PI / 180, d = q.up ? 0 : hypot(x - q.x, z - q.z); if (d > .45 && q.t < 90) { this.walk(q, x, z, (d > 14 ? 1.7 : 1.05) * q.gait, dt); q.act = 0; return; }
    if (k === 'sit') { q.x = damp(q.x, x, 6, dt); q.z = damp(q.z, z, 6, dt); this.turn(q, yaw, dt, 5); q.act = 1; return; } const act = { warm: 2, work: 3, mend: 5, cook: 6 }[k]; if (act) { this.turn(q, yaw, dt, 4); q.act = act; if (act === 5 && (q.knock = (q.knock || 0) - dt) <= 0) { q.knock = .82; if (q.d < 30) this.a.snd.by(q).play('tap', .3); } return; } q.act = 0; if ((q.scan = (q.scan || 0) - dt) <= 0) { q.scan = 3 + random() * 6; q.off = (random() - .5) * (k === 'tower' ? 2.6 : 1.4); } this.turn(q, yaw + (q.off || 0), dt, 1.6);
  }
  // in to where he sleeps, and down. A noise close by, a blow or the alarm gets him up again
  do_bed(B, q, dt) {
    const { b } = B, [, u, v, a, h, eu, ev] = q.post; if (q.fix) { const [x, y, z, w] = q.fix, k = 1 - Math.exp(-6 * dt); q.x += (x - q.x) * k; q.z += (z - q.z) * k; q.g += (y - q.g) * k; q.yaw += wrap(w - q.yaw) * k; q.act = 4; return; }
    const [x, z] = spot(b, eu, ev), d = hypot(x - q.x, z - q.z); q.act = 0; if (d > .6 && (q.t < 40 || q.shown)) { this.walk(q, x, z, (d > 14 ? 1.7 : 1) * q.gait, dt); return; } const [X, Z] = spot(b, u, v); q.from = [x, z, this.a.city.land(x, z)]; q.fix = [X, this.a.city.land(X, Z) + h, Z, (b.a + a) * PI / 180];
  }
  do_road(B, q, dt) {
    if (!B.at) return; const { b } = B, night = B.rest === 2, L = B.q.filter(o => o.st !== 'dead' && o.st !== 'leave'), n = L.indexOf(q), lead = L[0]; if (B.busy) { q.act = 0; if (random() < dt * .3) q.lookY = q.yaw + (random() - .5) * 2.4; if (q.lookY !== undefined) this.turn(q, q.lookY, dt, 2); return; } if (q.way === undefined || q.lost > 3) { q.way = this.onto(q, b.id, B.goal); q.lost = 0; } const end = n ? min(lead.way ?? B.goal, B.goal) - n * 1.5 : B.goal, P = along(b.id, q.way), gap = hypot(P[0] - q.x, P[1] - q.z); q.lost = gap > 9 ? (q.lost || 0) + dt : 0;
    // there, and it is time to look round or to sit down for the night
    if (B.rest && end - q.way < 4) { const [x, z] = night && B.camp || B.at, g = q.slot * 2.4 + 1, R = night ? 1.3 : 2.2 + q.slot * .7, X = x + sin(g) * R, Z = z + cos(g) * R; if (hypot(X - q.x, Z - q.z) > .7 && q.t < 40) { this.walk(q, X, Z, 1.05 * q.gait, dt); q.act = 0; return; } if (night) { this.turn(q, atan2(x - q.x, z - q.z), dt, 4); q.act = q.slot % 3 === 2 ? 0 : 2; } else { q.act = q.slot % 2 ? 3 : 0; if (random() < dt * .3) q.lookY = q.yaw + (random() - .5) * 2.4; if (q.lookY !== undefined && !q.act) this.turn(q, q.lookY, dt, 2); } return; }
    const slow = B.slow > this.t; q.low = slow ? 1 : 0; q.t = 0; q.act = 0; if (gap < 2.6 && q.way < end) q.way = min(end, q.way + max(.6, 3 * dt)); const side = n ? (n % 2 ? 1.1 : -1.1) : 0, X = P[0] + cos(P[2]) * side, Z = P[1] - sin(P[2]) * side, d = hypot(X - q.x, Z - q.z), off = end - q.way; q.slow = d > .5 && q.v < .35 ? (q.slow || 0) + dt : 0;
    // hopelessly stuck while nobody looks: a little further on he is free again
    if (q.slow > 6 && !q.shown) { q.slow = 0; q.x = P[0]; q.z = P[1]; } if (d > .5) this.walk(q, X, Z, clamp(.8 + off * .12 + max(0, d - 2) * .2, .7, slow ? .9 : 2.6), dt); else this.turn(q, P[2], dt, 3);
  }
  do_look(B, q, dt) {
    const [x, z] = q.goal; q.low = 1; if (q.t > (q.until || 12)) { this.say(q, LINES.back); return this.go(q, 'post'); } if (!q.there) { if (this.walk(q, x, z, (q.hunt ? 1.9 : 1.5) * q.gait, dt) > 1.4 && (q.wt = (q.wt || 0) + dt) < 11) return; q.there = 1; q.wt = 0; q.nt = 1.6 + random() * 2.6; }
    if ((q.scan = (q.scan || 0) - dt) <= 0) { q.scan = .8 + random() * 1.2; q.lookY = q.yaw + (random() - .5) * 3.4; } this.turn(q, q.lookY ?? q.yaw, dt, 3);
    // somebody he has lost: round the next corner, and the one after that
    if (q.hunt && (q.nt -= dt) <= 0) { q.nt = 1; const [X, Z] = q.hunt, { city } = this.a; for (let i = 0; i < 8; i++) { const w = random() * 6.3, R = 4 + random() * 9, u = X + sin(w) * R, v = Z + cos(w) * R; if (!city.free(u, v, .4) || this.sees(q, u, v) && i < 5) continue; q.goal = [u, v]; q.there = 0; if (random() < .4) this.say(q, LINES.seek); break; } }
  }
  do_warn(B, q, dt) { const f = this.folk().find(f => f.name === B.warn?.name); if (!f || B.warn.q !== q) return this.go(q, 'post'); this.turn(q, atan2(f.x - q.x, f.z - q.z), dt, 6); q.low = 1; q.aim = B.warn.n ? 1 : 0; q.pitch = 0; }
  do_fight(B, q, dt) {
    const { a } = this, f = q.foe; if (!f || !this.alive(f)) { q.foe = null; q.aim = 0; if ((q.lull = (q.lull || 0) + dt) > 1.1) { q.lull = 0; this.go(q, 'post'); if (B.b.k === 'pack' && B.heat > .35 && !(B.off > this.t)) { B.off = this.t + 90; this.say(q, LINES.move, 1); const S = this.st(B.b.id); S.o = round((S.o || 0) + 50); } } return; } q.lull = 0; if (q.seen) this.at(f); const dx = f.x - q.x, dz = f.z - q.z, d = hypot(dx, dz) || .01, yaw = atan2(dx, dz), k = this.best(q), W = WEAPONS[k], T = TRAITS[q.m.trait], fists = W.bare, gun = W.gun, S = q.m.skill; q.arm = k; q.low = 1; q.wait -= dt;
    const dead = f.q && !f.q.man, run = 2.7 + S.run * 1.5;
    // at home nobody runs out after somebody beyond the fence, but for the hot-headed: they get behind something that looks at the gate
    if (B.b.k === 'base' && !q.up && !dead && !(q.load > 0) && q.m.trait !== 'hothead' && d > 7 && hypot(f.x - B.b.x, f.z - B.b.z) > 29 && this.safe(B, q) && !(q.seen && gun && d < W.reach * .95)) { const [u, v] = COVER[q.slot % COVER.length], [x, z] = spot(B.b, u, v); q.mv = null; if (q.stuck < 9 && hypot(x - q.x, z - q.z) > .8) { q.stuck = q.v < .3 ? q.stuck + dt : 0; q.aim = 0; this.walk(q, x, z, run, dt); } else { q.aim = 1; this.turn(q, yaw, dt, 5); } if (!q.seen && q.lastT < this.t - 9 && q.t > 9) q.lastT -= dt; return; } q.stuck = 0;
    // he has a gun but does not want to use it, and the other one points his: the careful ones wait behind something for him to come closer
    if (!gun && q.gun && f.gun && q.seen && d > 5 && T.hush > .3 && (q.dither = (q.dither || 0) + dt) < 7) { if (!q.mv && !(q.wait > 0)) { q.mv = this.cover(q, f, d); q.mvT = q.t + 3; q.wait = 2; } if (q.mv) { if (this.walk(q, q.mv[0], q.mv[1], run, dt) < .7 || q.t > q.mvT) q.mv = null; } else { q.aim = 1; this.turn(q, yaw, dt, 6); } return; } if (q.gun && q.mag <= 0 && q.spare > 0 && !(q.load > 0)) { q.load = WEAPONS[q.gun].load * 1.5 + .6; q.mv = null; if (random() < .4) this.say(q, LINES.load); }
    if (gun && !(q.gun && q.load > 0 && d < 2.4)) {
      // from a distance: to a place from where he can see the other, a few shots, and on to the next, behind something when he is the careful sort
      q.pitch = clamp(atan2(f.y + (f.low < .6 ? .3 : 1.15) - q.g - 1.42, d), -.9, .6); const R = W.reach * (W.bow ? .8 : .95), like = clamp(R * .42 * T.near, 4, 19); if (q.load > 0) { q.aim = 0; if (!q.mv && !q.up) q.mv = this.cover(q, f, d) || null; if (q.mv) { if (this.walk(q, q.mv[0], q.mv[1], run, dt) < .7 || q.t > q.mvT) q.mv = null; } else this.turn(q, yaw, dt); return; }
      if (q.mv) { if (this.walk(q, q.mv[0], q.mv[1], run * (q.seen && d < 9 ? .8 : 1), dt, q.seen && d < 12 && !q.mv[2] ? yaw : undefined) < .7 || q.t > q.mvT) { q.mv = null; q.wait = max(q.wait, .15 + random() * .3); } return; }
      if (q.seen && d < R) { q.aim = 1; const off = this.turn(q, yaw, dt, 9); if (q.wait <= 0 && off < .12 && q.rdy > .85) { this.shoot(B, q, f, d, W, k); q.burst = (q.burst || 0) + 1; const most = W.auto ? 4 : W.bolt || W.bow || W.mag < 3 ? 1 : 2; if (q.burst >= most) { q.burst = 0; q.wait = (W.bow ? 1.6 : .8) + random() * 1.1 + (1 - S.aim) * .7; const rnd = random(); if (!q.up && !dead && rnd < .75) { q.mv = rnd < .45 * T.near ? this.cover(q, f, d) : this.beside(q, f, d, like); q.mvT = q.t + 3; } } else q.wait = W.gap + (W.auto ? .02 : .22) + random() * .1; } return; }
      if (q.up) { this.turn(q, yaw, dt); q.aim = 1; return; } if (d > 5 || !q.seen) this.walk(q, f.x, f.z, d > R ? run : 1.7, dt); if (!q.seen && d < 2) q.lastT = min(q.lastT, this.t - 11); return;
    }
    // hand to hand
    q.pitch = 0; const R = W.reach * .92, reach = f.wheels ? R + .5 : R; if (q.up) { q.up = 0; } if (q.sw) { this.turn(q, yaw, dt, 5); q.aim = 1; const A = ANIMS[q.sw.k], hit = A.ev.find(e => e[1] === 'hit')?.[0] ?? .3; if (!q.sw.done && q.sw.t >= hit) { q.sw.done = 1; if (d < reach + .35 && abs(wrap(yaw - q.yaw)) < .8 && a.nav.reach(q.x, q.z, f.x, f.z)) { const D = W.dmg * (.55 + .5 * S.brawl); this.hurt(f, D, 'blow', q, dx / d, dz / d, W.knock); a.snd.by(q).play('hit'); } } return; }
    if (d > reach) { q.aim = d < 4 ? 1 : 0; const wide = d < 5 && q.slot % 2 ? 1.1 : 0; this.walk(q, f.x + cos(yaw) * wide, f.z - sin(yaw) * wide, d < 1.9 ? 1.5 : run, dt); return; } q.aim = 1; if (this.turn(q, yaw, dt, 8) < .4 && q.wait <= 0) { const g = gripOf(k); q.sw = { k: fists ? any(['jab', 'cross', 'hook']) : W.point ? 'thrust' : g === 'two' ? 'hew' : random() < .3 ? 'smash' : 'swing', t: 0 }; q.wait = .75 + random() * .8 * (1.4 - S.brawl); a.snd.by(q).play('whoosh', .7); } else if (d < .75) { q.x -= dx / d * dt; q.z -= dz / d * dt; q.moved = 1; }
  }
  // a few steps to the side, closer or further off as he likes it
  beside(q, f, d, like) { const { city } = this.a, a = atan2(q.x - f.x, q.z - f.z); for (let i = 0; i < 6; i++) { const w = (random() < .5 ? 1 : -1) * (.25 + random() * .4), R = lerp(d, like, .4 + random() * .4), x = f.x + sin(a + w) * R, z = f.z + cos(a + w) * R; if (hypot(x - q.x, z - q.z) < 9 && city.free(x, z, .4) && this.sees({ ...q, x: f.x, z: f.z, up: 0 }, x, z)) return [x, z, 0]; } return null; }
  // somewhere close by where the other cannot see him
  cover(q, f, d) { const { city } = this.a; let best = null, bs = 9; for (let i = 0; i < 10; i++) { const a = random() * 6.3, r = 2.5 + random() * 6, x = q.x + sin(a) * r, z = q.z + cos(a) * r; if (!city.free(x, z, .4) || hypot(x - f.x, z - f.z) < min(5, d * .7)) continue; const hid = !this.a.nav.sees(f.x, f.z, x, z) || this.behind(f, x, z), s = r * .1 + (hid ? 0 : 5); if (hid && s < bs) { bs = s; best = [x, z, 1]; } } return best; }
  // a car or a hut between the two
  behind(f, x, z) { for (const c of this.a.city.around(x, z, 4)) if (c.cir) for (const [X, Z, r] of c.cir) { if (r < .35 || hypot(X - x, Z - z) > 2.4) continue; const dx = f.x - x, dz = f.z - z, l = hypot(dx, dz) || 1, t = ((X - x) * dx + (Z - z) * dz) / l; if (t > 0 && abs((X - x) * dz - (Z - z) * dx) / l < r) return true; } return false; }
  do_flee(B, q, dt) {
    const f = q.foe; q.aim = 0; q.low = 0; if (f && this.alive(f)) this.at(f); const d = f ? hypot(f.x - q.x, f.z - q.z) : 99, hid = d > 34 || q.t > 7 && d > 20 && !this.sees(q, f.x, f.z); if (hid || q.t > 26) { q.want = 0; q.act = 3; if ((q.heal = (q.heal || 0) + dt) > 4.5) { q.heal = 0; q.hp = max(q.hp, q.m.hp * .55); q.foe = null; q.ran = this.t; this.go(q, 'post'); } return; }
    q.heal = 0; if (!q.goal || (q.gt = (q.gt || 0) - dt) <= 0) { q.gt = 2.5; const a = f ? atan2(q.x - f.x, q.z - f.z) : random() * 6.3, { b } = B; let g = null; if (!roams(b) && hypot(b.x - q.x, b.z - q.z) > 60) g = [b.x, b.z]; for (let i = 0; i < 7 && !g; i++) { const w = a + (random() - .5) * (.6 + i * .4), x = q.x + sin(w) * 18, z = q.z + cos(w) * 18; if (this.a.city.free(x, z, .4)) g = [x, z]; } q.goal = g || [q.x + sin(a) * 12, q.z + cos(a) * 12]; } this.walk(q, q.goal[0], q.goal[1], 3.3 + q.m.skill.run * 1.5, dt);
  }
  // hands up. He waits to hear what becomes of him, and slips away when nobody looks
  do_yield(B, q, dt) { const f = q.foe; q.aim = 0; q.low = 0; if (!f || !this.alive(f) || q.t > 75) return this.go(q, 'flee', { goal: null }); this.at(f); const d = hypot(f.x - q.x, f.z - q.z); this.turn(q, atan2(f.x - q.x, f.z - q.z), dt, 4); if (d > 22) this.go(q, 'flee', { goal: null }); }
  do_reel(B, q) { if (q.t > .7) this.go(q, q.foe ? 'fight' : 'post', { wait: .2 }); }
  do_fall(B, q) { if (q.t > FALL + .2) this.go(q, 'down', { until: .6 + random() * 1.6 }); }
  do_down(B, q) { if (q.t > q.until) this.go(q, 'rise'); }
  do_rise(B, q) { if (q.t > RISE) this.go(q, q.foe ? 'fight' : 'post', { wait: .4 }); }

  // ---------- shots and blows ----------
  shoot(B, q, f, d, W, k) {
    const { a } = this, { fx, snd, net, horde, city } = a, S = q.m.skill; this.at(f); if (!this.sees(q, f.x, f.z, f.y)) { q.seen = 0; q.wait = .3; q.burst = 0; if (!q.up) { q.mv = this.beside(q, f, d, d); q.mvT = q.t + 3; } return; } if (!q.up && this.mate(q, f, d)) { q.wait = .25; q.mv = this.beside(q, f, d, d); q.mvT = q.t + 2; return; } const s = sin(q.yaw), c = cos(q.yaw), y = q.g + 1.42, o = V.set(q.x + s * .55, y, q.z + c * .55); q.mag--; q.kick = 1; const night = horde.dark > .5 ? .72 : 1, cab = f.cab ? .5 : 1, hid = (f.low ?? 1) < .8 && !f.q && this.behind({ x: q.x, z: q.z }, f.x, f.z), p = clamp((.34 + .5 * S.aim) * (1.15 - .75 * d / W.reach) * (f.v > 2.2 ? .55 : f.v > .8 ? .78 : 1) * (.5 + .5 * (f.low ?? 1)) * night * (W.pellets ? 1.25 : 1) * (q.v > .6 ? .5 : 1) * (hid ? .25 : 1), .02, .88), hit = random() < p, e = hit ? .08 : .35 + d * .05, w = random() * 6.3, X = f.x + sin(w) * e, Z = f.z + cos(w) * e, Y = f.y + (f.low < .6 ? .3 : 1.15) + (random() - .5) * e; let D = W.dmg * (W.pellets ? lerp(2.6, .7, clamp(d / W.reach)) : 1);
    if (W.bow) { const v = W.as === 'cross' ? 42 : 34, t = d / v, vx = (X - o.x) / t, vz = (Z - o.z) / t, vy = (Y - o.y) / t + 4.9 * t; a.bows.launch({ k: W.ammo === 'bolt' ? 'bolt' : W.ammo === 'stone' ? 'stone' : 'arrow', f: [o.x, o.y, o.z], v: [vx, vy, vz], fly: 1, i: `${q.id}.${round(this.t * 100)}` }); net.ev({ t: 'arrow', i: `${q.id}.${round(this.t * 100)}`, k: W.ammo === 'bolt' ? 'bolt' : W.ammo === 'stone' ? 'stone' : 'arrow', a: [o.x, o.y, o.z].map(r2), v: [vx, vy, vz].map(r2) }, o.x, o.z, 170); snd.by(q).play(W.ammo === 'bolt' ? 'snap' : W.ammo === 'stone' ? 'flick' : 'twang'); if (hit) this.shots.push({ t, f, d: D, k: 'arrow', q }); this.own = B; horde.noise(q.x, q.z, 8, 0, 'a bowstring'); this.own = null; return; }
    const far = hit ? 1 : 1.35, end = [o.x + (X - o.x) * far, o.y + (Y - o.y) * far, o.z + (Z - o.z) * far]; if (!hit) { const k = a.sight.ray(o.x, o.z, end[0] - o.x, end[2] - o.z); if (k < 1) { for (let i = 0; i < 3; i++) end[i] = [o.x, o.y, o.z][i] + (end[i] - [o.x, o.y, o.z][i]) * k; fx.burst('dust', ...end, -s, -c, 5, .6); } } fx.tracer(o, end); fx.muzzle(o, q.yaw, q.pitch || 0, 1); a.shops.flash(o); snd.by(q).play(W.snd || 'shot'); net.ev({ t: 'shot', s: W.snd || 'shot', a: [o.x, o.y, o.z].map(r2), b: end.map(r2), y: r2(q.yaw), p: r2(q.pitch || 0) }, q.x, q.z, 150); this.own = B; horde.noise(q.x, q.z, min(60, W.loud || 50), .5, 'shot'); this.own = null;
    if (!hit) { if (f.me && d < 40) { a.sim.add('stress', .012); if (random() < .5) snd.by({ x: end[0], z: end[2], y: end[1] }).play('thwack', .5); } else if (f.me === undefined && f.q) return; return; } if (cab < 1 && random() > cab) { snd.by(q).play('clang'); const at = a.drive.at; if (f.me && at?.auto) at.auto.hp = max(0, at.auto.hp - .012); return; } this.hurt(f, D, 'shot', q, s, c, W.knock);
  }
  // what it does to whoever it was meant for
  hurt(f, D, how, q, dx = sin(q.yaw), dz = cos(q.yaw), knock = .2) {
    const { a } = this; if (!this.alive(f)) return; if (f.q) { if (f.q.man) this.strike(f.q, D, dx, dz, { knock: knock * .6, by: q }); else { a.horde.strike(f.q, D, dx, dz, { knock, from: -1 }); if (f.q.st !== 'dead' && !f.q.by) f.q.prey = q; } return; }
    // he is not as easy to kill as the dead: the same bullet does about a sixth
    const d = r1(min(how === 'blow' ? 16 : 26, D * .14)), o = { t: 'hurt', w: how, d, by: q.name }; if (f.me) { a.struck({ name: q.name }, o); if (a.me.dead) this.feel(q.band.b, this.me_, .25); } else a.net.to(f.p.id, o);
  }
  // the same words the dead answer to. by: another bandit, from: a friend, neither: me
  strike(q, dmg, dx, dz, { knock = .2, push = 1, leg = 0, from = 0, by = null, z = null } = {}) {
    const { a } = this, { net, fx } = a, B = q.band; if (q.st === 'dead' || q.st === 'leave') return; const y = q.g + (LOW[q.st] ? .3 : 1.3); fx.burst('blood', q.x, y, q.z, dx, dz, 6 + dmg * .14, .8); if (B.by) { net.to(B.by, { t: 'bh', i: q.id, d: r1(dmg), x: r2(dx), z: r2(dz), k: r2(knock), p: r2(push), l: leg, n: by || z ? 1 : 0 }); return; }
    const who = by || z ? null : from ? net.who.get(from)?.name : this.me_, was = q.st; if (!z) B.heat = min(1.5, B.heat + .16); if (who) { (q.sore ??= {})[who] = this.t; if (B.grace) delete B.grace[who]; if (B.help) B.help[who] = 0; } if (q.fix) a.settlers.rise(q); q.hp -= dmg * (B.b.own && !who ? .62 : 1) * (1 - q.K.arm) * (LOW[q.st] ? 1.3 : 1) * .82; if (!q.up) { q.px += dx * 2 * push; q.pz += dz * 2 * push; } if (random() < .5) fx.stain(q.x + dx * .3, q.z + dz * .3, .25 + random() * .35, q.g); a.snd.by(q).play('oof', .7, q.m.f ? 1.35 : .95);
    if (by?.band.b.own) B.anger['*own'] = this.t + 120; if (who && B.b.own) { if (q.hp >= 1) a.settlers.hit(q, who); } else if (who) { this.anger(B, who, 150); this.feel(B.b, who, q.hp <= 0 ? was === 'yield' ? -.6 : -.3 : -.12); const f = this.folk().find(f => f.name === who); if (f) { q.eyes ??= {}; q.eyes[who] = 1.6; if (q.hp > 0 && was !== 'yield') this.engage(B, q, f); for (const o of B.q) if (o !== q && CALM[o.st]) (o.eyes ??= {})[who] = max(o.eyes[who] || 0, .9); } } else if (by && q.hp > 0 && was !== 'yield' && !q.foe) this.engage(B, q, { q: by, x: by.x, z: by.z, y: by.g });
    if (q.hp < 1) return this.kill(q, from, who); if (was === 'yield') { if (random() < .5) this.go(q, 'flee', { goal: null }); return; } if (LOW[q.st]) return; if (random() < knock && !q.up) this.go(q, 'fall'); else if (q.st !== 'flee') { q.sw = null; if (!q.up || random() < .4) this.go(q, 'reel'); } this.nerve(B, q);
  }
  stun(q, t) { const B = q.band; if (B.by) return this.a.net.to(B.by, { t: 'bh', i: q.id, s: t }); if (q.st === 'dead') return; q.daze = max(q.daze || 0, t); q.eyes = {}; q.foe = null; if (!LOW[q.st]) this.go(q, 'reel'); }
  kill(q, from = 0, who) {
    const { a } = this, B = q.band, S = this.st(B.b.id); q.up = 0; B.heat = min(1.5, B.heat + .3); this.go(q, 'dead', { hp: 0, t: LOW[q.st] ? FALL : 0, foe: null, aim: 0, sw: null, says: '', sayT: 0 }); if (B.warn?.q === q) B.warn = null; a.fx.stain(q.x, q.z, .9, q.g); S['d' + q.i] = [r1(q.x), r1(q.z), round(this.now)]; delete S['h' + q.i]; for (const o of B.q) if (o !== q && o.st !== 'dead' && o.st !== 'leave') { this.nerve(B, o); } const o = B.q.find(o => o.st === 'fight' && o !== q); if (o && random() < .6) this.say(o, LINES.down, 1);
    if (B.b.own) a.settlers.died(q); else this.count(B); if (who) { if (who === this.me_) a.sim.add('stress', .04); } a.save();
  }
  // nobody left: the place is empty from now on
  count(B) { const S = this.st(B.b.id); if (S.w || this.people(B.b).some(m => !S['d' + m.i])) return; S.w = round(this.now); if (!roams(B.b)) this.a.toast(`${B.b.k === 'base' ? `The stronghold of ${GANGS[B.b.g].n}` : 'Their ' + (B.b.k === 'camp' ? 'camp' : 'house')} is empty. Somebody else will move in one day, unless you put up your own colours.`); }
  // has he had enough? The more it hurts and the fewer are left, the sooner
  nerve(B, q) {
    if (!q.foe || !['fight', 'reel', 'fall'].includes(q.st) || q.foe.q && !q.foe.q.man && q.hp > q.m.hp * .3) return; const T = TRAITS[q.m.trait], mine = B.b.own, all = mine ? B.q.length : this.people(B.b).length, up = B.q.filter(o => o.st !== 'dead' && o.st !== 'leave' && o.st !== 'yield' && (o.st !== 'flee' || mine && o.disarmed)).length, boss = B.q[0]?.i === 0 && B.q[0].st !== 'dead', fear = .78 * (1 - q.hp / q.m.hp) + .55 * (1 - up / all) + (q.ran && this.t - q.ran < 40 ? .1 : 0) - (boss && q.m.trait === 'loyal' ? .15 : 0) - (mine ? .2 : 0); if (fear < T.nerve + (q.brave ??= (random() - .5) * .16)) return;
    const f = this.at(q.foe), d = hypot(f.x - q.x, f.z - q.z), human = !f.q; q.sw = null; if (human && d < 9 && !q.up && random() < T.yield) { this.go(q, 'yield'); this.say(q, LINES.yield, 1); } else { q.up = 0; this.go(q, 'flee', { goal: null }); this.say(q, LINES.run); }
  }
  // something was heard. The quiet ones go and see
  heard(x, z, r, not) { for (const B of this.live.values()) { if (B.by || B === not) continue; let n = 0; for (const q of B.q) { if (q.st !== 'post' || q.up || q.post[0] === 'boss' || B.b.own && (q.fix || B.b.k === 'walk' || q.post[0] !== 'guard')) continue; const d = hypot(q.x - x, q.z - z); if (d > r * (q.act === 4 ? .4 : .85) || d < 1.5 || n > 1) continue; if (B.b.k === 'raid') continue; if (B.b.k !== 'pack' && hypot(x - B.b.x, z - B.b.z) > 75) { q.turnT = 3; q.face = [x, z]; continue; } if (B.lastH > this.t - 6) continue; if (!n) this.say(q, LINES.heard); n++; this.go(q, 'look', { goal: [x + (random() - .5) * 3, z + (random() - .5) * 3], until: 11 + random() * 6, there: 0 }); } if (n) B.lastH = this.t; } }
  noise(x, z, r, what) { if (r >= 34) for (const B of this.live.values()) { const [X, Z] = this.where(B.b); if (hypot(X - x, Z - z) < 70) B.heat = min(1.5, B.heat + (what === 'shot' ? .4 : .12)); } if (r >= 6 && this.live.size) this.heard(x, z, r, this.own); }
  // he goes through their things: whoever sees it does not like it
  theft(x, z) { const b = BANDS.find(b => b.x !== undefined && hypot(b.x - x, b.z - z) < REACH[b.k]), B = b && this.live.get(b.id); if (!B) return; for (const q of B.q) if (q.st !== 'dead' && q.st !== 'leave' && q.st !== 'yield' && q.act !== 4 && hypot(q.x - x, q.z - z) < 24 && this.sees(q, x, z) && ((q.eyes?.[this.me_] || 0) > .3 || q.d < 6)) { if (this.mood(b, this.me_) >= .8) return; this.say(q, LINES.thief, 1); this.feel(b, this.me_, -.35); if (B.by) this.a.net.to(B.by, { t: 'bt', b: b.id }); else { this.anger(B, this.me_, 120); const f = this.folk().find(f => f.me); if (f) this.engage(B, q, f); } return; } }

  // ---------- the dead against them ----------
  // one of the dead has them in its nose. Gives back true when it has been seen to for this frame
  hunt(z, dt) {
    const { a } = this, { horde, me } = a; if (!this.list.length || z.by) return false; if ((z.preyT = (z.preyT || 0) - dt) <= 0) { z.preyT = .5; let best = null, bd = z.prey ? 11 : 8; if (['idle', 'walk', 'chase'].includes(z.st) || z.prey) for (const q of this.list) { if (q.st === 'dead' || q.st === 'leave' || q.up) continue; const d = hypot(q.x - z.x, q.z - z.z); if (d < bd && abs(q.g - z.g) < 2 && a.nav.sees(z.x, z.z, q.x, q.z)) { bd = d; best = q; } } if (best && z.st === 'chase' && (z.d ?? 99) < bd * .8) best = null; z.prey = best; if (!best && z.st === 'lunge' && z.on_) { z.on_ = 0; horde.go(z, 'idle', { wait: 2 }); } }
    const q = z.prey; if (!q || !['idle', 'walk', 'chase', 'lunge'].includes(z.st) || !this.has(q) || q.st === 'dead') { if (q) { z.prey = null; if (z.st === 'chase' || z.on_) { z.on_ = 0; horde.go(z, 'idle', { wait: 1 + random() * 3 }); } } return false; } const dx = q.x - z.x, dz = q.z - z.z, d = hypot(dx, dz); z.mem = 3;
    if (z.st === 'lunge') { if (!z.on_) return false; z.v = damp(z.v, 0, 8, dt); z.yaw += clamp(wrap(atan2(dx, dz) - z.yaw), -1.6 * dt, 1.6 * dt); if (!z.bit && z.t > .55) { z.bit = 1; if (d < 1.25) this.strike(q, 11 * (z.K.str || 1), dx / (d || 1), dz / (d || 1), { knock: .06, push: .3, z }); } if (z.t > 1.25) { z.on_ = 0; horde.go(z, 'chase', { cool: .4 + random() * .6 }); } return true; } if (z.st !== 'chase') { horde.go(z, 'chase'); horde.moan(z); } if (d < .98 && z.cool <= 0) { z.on_ = 1; horde.go(z, 'lunge', { bit: 0 }); return true; } if (d > .7) horde.move(z, dt, q.x, q.z, z.crawl ? .46 : z.gait); return true;
  }

  // ---------- told to the others ----------
  send(B) { const L = B.q.filter(q => q.st !== 'leave').map(q => [q.i, r2(q.x), r2(q.z), r2(q.g), r2(wrap(q.yaw)), r2(q.v), STATES.indexOf(q.st), r2(min(99, q.t)), (q.aim ? 1 : 0) | (q.low ? 2 : 0) | (q.load > 0 ? 4 : 0) | (q.disarmed ? 8 : 0), q.arm || 0, q.act, r2(q.pitch || 0), q.sw ? q.sw.k : 0, r2(q.phase)]), [x, z] = this.where(B.b); this.a.net.ev({ t: 'bd', b: B.b.id, n: this.s[B.b.id]?.n || 0, q: L }, x, z, 135); }
  // what another game says about them. 1: it was meant for me
  event(p, o) {
    if (o.t === 'bs') { const q = this.ids.get(String(o.i)); if (q) { q.says = String(o.s).slice(0, 90); q.sayT = 2.2 + q.says.length * .06; } return 1; }
    if (o.t === 'bd') { const b = this.band_(String(o.b)); if (!b || !Array.isArray(o.q) || b.f && b.f !== p.name) return 1; let B = this.live.get(b.id); if ((this.s[b.id]?.n || 0) !== (o.n || 0)) { this.st(b.id).n = +o.n || 0; if (B) { this.sleep(B); B = null; } } if (!B) { const { me } = this.a, L = o.q[0]; if (!L || hypot(L[1] - me.p.x, L[2] - me.p.z) > FAR - 10 || !this.a.city.square(L[1], L[2])?.plan) return 1; B = this.wake(b, 1); B.by = p.id; } if (!B.by) { if (p.id > this.a.net.id) return 1; B.by = p.id; } else if (B.by !== p.id) { if (p.id > B.by && this.t - B.heardT < 1.8) return 1; B.by = p.id; } B.heardT = this.t;
      for (const l of o.q) { const q = B.q.find(q => q.i === l[0]); if (!q || !l.every(v => typeof v === 'string' || Number.isFinite(v))) continue; const st = STATES[l[6]] || 'post', [, x, z, g, yaw, v, , t, f, arm, act, pitch, sw, ph] = l; if (st !== q.st) { if (st === 'dead') { q.sw = null; this.a.fx.stain(x, z, .9, g); } q.st = st; q.t = t; } else if (abs(q.t - t) > .5) q.t = t; q.nx = x; q.nz = z; q.ny = yaw; q.nv = v; q.ng = g; q.aim = f & 1; q.low = f & 2 ? 1 : 0; q.loadS = f & 4; if (f & 8 && !q.disarmed) { q.disarmed = 1; q.gun = null; this.weapons(q); } q.arm = arm || null; q.act = act; q.pitch = pitch; if (sw && ANIMS[sw] && (!q.sw || q.sw.k !== sw)) q.sw = { k: sw, t: 0, done: 1 }; if (abs(q.phase - ph) > .3) q.phase = ph; if (hypot(x - q.x, z - q.z) > 5) { q.x = x; q.z = z; q.yaw = yaw; } } return 1; }
    if (o.t === 'bh') { const q = this.ids.get(String(o.i)); if (q && !q.band.by) o.s ? this.stun(q, min(9, +o.s || 0)) : this.strike(q, min(400, +o.d || 0), +o.x || 0, +o.z || 0, { knock: +o.k || 0, push: +o.p || 0, leg: +o.l || 0, from: o.n ? 0 : p.id, z: o.n ? 1 : null }); return 1; }
    if (o.t === 'bt') { const B = this.live.get(o.b); if (B && !B.by) { this.anger(B, p.name, 120); const f = this.folk().find(f => f.p === p), q = B.q.find(q => CALM[q.st]); if (f && q) this.engage(B, q, f); } return 1; }
    if (o.t === 'bc') { const q = this.ids.get(String(o.i)); if (q && !q.band.by) this.told_(q, String(o.c), p.name); return 1; } return 0;
  }
  follow(B, dt) { const { me } = this.a; for (const q of B.q) { q.t += dt; q.d = hypot(q.x - me.p.x, q.z - me.p.z); if (q.sw && (q.sw.t += dt * 1.05) > ANIMS[q.sw.k].dur) q.sw = null; if (q.nx === undefined) continue; const k = 1 - Math.exp(-9 * dt); q.nx += sin(q.ny) * q.nv * dt * .5 * (CALM[q.st] ? 1 : 0); q.nz += cos(q.ny) * q.nv * dt * .5 * (CALM[q.st] ? 1 : 0); q.x += (q.nx - q.x) * k; q.z += (q.nz - q.z) * k; q.g += (q.ng - q.g) * k; q.yaw += wrap(q.ny - q.yaw) * k; q.v = damp(q.v, q.nv, 8, dt); q.rdy = damp(q.rdy, q.aim ? 1 : 0, 9, dt); if (q.v > .05) q.phase = (q.phase + dt / cycleTime(q.v)) % 1; if (q.d < 60 && q.st !== 'dead' && (this.look_ > .48)) { if (this.a.nav.sees(me.p.x, me.p.z, q.x, q.z)) B.seenT += .5; } } }
  // they do not walk through one another, nor through him
  apart(dt) { const L = this.list, { me } = this.a; for (let i = 0; i < L.length; i++) { const p = L[i]; if (p.st === 'dead' || p.st === 'leave' || p.up || p.fix || p.band.by) continue; for (let j = 0; j < L.length; j++) { const q = L[j]; if (i === j || q.st === 'dead' || q.st === 'leave' || q.up || q.fix) continue; const dx = p.x - q.x, dz = p.z - q.z, d2 = dx * dx + dz * dz; if (d2 < .3 && d2 > 1e-6) { const d = Math.sqrt(d2), k = (.55 - d) * min(1, dt * 6); p.x += dx / d * k; p.z += dz / d * k; } } if (!me.dead && !me.wheels && abs(p.g - me.p.y) < 1.4) { const dx = p.x - me.p.x, dz = p.z - me.p.z, d = hypot(dx, dz), r = LOW[p.st] ? .3 : .48; if (d < r && d > 1e-4) { p.x += dx / d * (r - d); p.z += dz / d * (r - d); } } } }

  // ---------- the looks of it ----------
  draw(dt, view) {
    const { a } = this, { me, sight, coarse } = a, most = coarse ? 8 : 20; this.make -= dt; const L = this.list.filter(q => q.st !== 'leave').sort((p, q) => p.d - q.d); let n = 0; for (const q of L) {
      const near = hypot(q.x - view.x, q.z - view.z) < view.r && n < most; if (!near) { if (q.H) { if (n >= most + 3 || q.d > 105) this.bare(q); else q.H.group.visible = false; } q.shown = 0; continue; } n++; if (!q.H) { if (this.make > 0) continue; this.make = .09; this.body(q); }
      const G = q.H.group, on = q.st === 'dead' || q.up || sight.spots(q, dt); G.visible = on; q.shown = on; if (!on) continue; q.still = q.st === 'dead' && q.t > 2.6 ? (q.still || 0) + dt : 0; G.position.set(q.x, q.g, q.z); G.rotation.set(0, q.yaw, 0); if (q.still > .4) continue; this.pose(q, dt);
    } for (const q of this.list) if (q.st === 'leave' && q.H) this.bare(q);
  }
  pose(q, dt) {
    const t = q.t, c = this.t + q.h.s * 7, { st } = q, H = q.H, k = q.arm || (q.gun && q.st !== 'dead' && (q.post[0] === 'guard' || q.post[0] === 'tower' || q.post[0] === 'round') && !q.act ? q.gun : null), out = !!k && k !== 'fists' && !['dead', 'yield', 'fall', 'down', 'rise'].includes(st) && !(q.act && CALM[st]) && (st !== 'post' || q.gun === k && q.post[0] !== 'boss'), W = k && WEAPONS[k]; let key = 'go', fade = .24, fn;
    if (st === 'dead') { key = 'dead'; fade = .12; fn = p => ANIMS.die.f(p, min(t, FALL)); } else if (st === 'fall') { key = 'dead'; fade = .1; fn = p => ANIMS.die.f(p, min(t, FALL)); } else if (st === 'down') { key = 'dead'; fn = p => ANIMS.die.f(p, FALL); } else if (st === 'rise') { key = 'rise'; fn = p => ANIMS.die.f(p, FALL * (1 - ss(0, RISE, t))); } else if (st === 'reel') { key = 'reel'; fade = .06; fn = p => ANIMS.hurt.f(p, min(t, .69)); }
    else if (st === 'yield') { key = 'yield'; fn = p => { locomotion(p, { v: q.v, phase: q.phase, t: c }); hands(p, c); } ; }
    else if (q.act && q.v < .15) { const A = [0, ANIMS.sit, ANIMS.idlewarm, ANIMS.search, ANIMS.sleep, ANIMS.nail, ANIMS.boil][q.act] || ANIMS.search; key = 'act' + q.act; fade = .4; fn = p => A.f(p, c); }
    else { const up = q.rdy, low = out && W.long && (q.low || CALM[st]) ? 1 : 0, S = { kind: k ? gripOf(k) : 'fists', up: ss(0, 1, up), low, pitch: (q.pitch || 0) * up, load: q.load > 0 && q.gun ? 1 - q.load / (WEAPONS[q.gun].load * 1.5 + .6) : 0, kick: q.kick || 0, still: 1 - ss(.1, .7, q.v), t: c }; fn = p => { locomotion(p, { v: q.v, phase: q.phase, crouch: 0, t: c, armed: out ? 1 : 0, dir: q.dir ? [sin(q.dir), cos(q.dir)] : [0, 1] }); if (out || up > .02) stance(p, S); }; }
    let p = q.anim.update(dt, key, fn, fade); if (q.sw) { const A = ANIMS[q.sw.k], u = q.sw.t, w = ss(0, .08, u) * (1 - ss(A.dur - .16, A.dur, u)), s = newPose(); A.f(s, u, null); p = mixPose(q.mix ??= newPose(), p, s, w, q.v < .4 ? null : upper); } H.update(dt, p, st === 'dead' && t > 1.2); const held = out || q.sw && k !== 'fists' && k ? k : null, slot = held ? q.card.sl.indexOf(k) : -1; q.card.at = slot; this.O.hands(q, held ? W.left ? [null, k] : [k] : q.act === 5 && q.v < .15 ? ['hammer'] : q.act === 6 && q.v < .15 ? ['spoon'] : []); this.arms(q);
  }
  arms(q) { if (q.act === 4 && !q.lain) { q.lain = 1; this.O.arms(q, 1); return; } if (q.act === 4) return; if (q.lain) { q.lain = 0; q.rearm = 1; } if (q.disarmed || q.st === 'dead' && this.emptied(q)) { if (q.bareA) return; q.bareA = 1; this.O.arms(q, 1); return; } this.O.arms(q); }
  emptied(q) { const b = this.a.sim.s.box[this.bag(q)]; return b && !b.w?.length; }
  // the fires in the camps, as long as somebody is there to keep them
  burn(dt) {
    const { a } = this, { me, fx } = a, wet = a.weather?.now?.rain > .5; let best = null, bd = 26; for (const f of this.fires) { const B = this.live.get(f.b); if (!B) continue; if (f.pack) { f.on = B.rest === 2 && !B.busy && B.camp; if (f.on) { [f.x, f.z] = B.camp; f.y = a.city.land(f.x, f.z) + .06; f.big = 1; } } else f.on = B.q.some(q => q.st !== 'dead' && q.st !== 'leave') && (f.big || (f.cook ? B.q.some(q => q.act === 6) : a.horde.dark > .3)); if (!f.on) continue; const d = hypot(f.x - me.p.x, f.z - me.p.z); if (d > 80) continue; f.n += dt * (d < 40 ? 26 : 12) * (f.big ? 1.2 : .8); while (f.n > 1) { f.n--; fx.flame(f.x + (random() - .5) * .3, f.y, f.z + (random() - .5) * .3, f.big ? .85 : .6); } if (random() < dt * (wet ? 5 : 2.5)) a.smoke.puff(f.x, f.y + .7, f.z, .2, .1, 2); if (d < bd) { bd = d; best = f; } } this.warm = best && bd < 3.2 ? 1 : 0;
    if (best && a.horde.dark > .25 && !(a.toss.fires?.length)) { a.shops.flash(V.set(best.x, best.y + .8, best.z)); a.shops.light.intensity = (best.big ? 15 : 9) + random() * 6; }
  }
  // the light of the fires in the air
  glow(add) { for (const f of this.fires) if (f.on) add(f.x, f.y + .7, f.z, f.big ? 4.6 : 3.2, f.big ? .65 : .45); }
  // names of those close by, and what they say
  tags(dt) {
    const { a } = this, { me, eyes } = a, box = this.el ??= (() => { const e = document.createElement('div'); e.id = 'folk'; document.body.append(e); return e; })(), show = a.playing && a.view.mode === 'play'; box.hidden = !show; if (!show) return; const cam = eyes.on ? eyes.cam : a.cam;
    for (const q of this.list) { q.sayT = max(0, q.sayT - dt); const say = q.sayT > 0 && q.st !== 'dead' ? q.says : '', on = q.shown && q.st !== 'dead' && (say && q.d < 45 || q.d < (q.act === 4 ? 1.7 : 5) && (CALM[q.st] || q.st === 'yield')); let t = q.tag; if (!on) { if (t) t.hidden = true; continue; } V.set(q.x, q.g + (LOW[q.st] ? .6 : q.act === 4 ? .75 : q.act === 1 ? 1.5 : q.act === 3 ? 1.4 : 2.02), q.z).project(cam); if (!t) { t = q.tag = document.createElement('div'); t.append(document.createElement('b'), document.createElement('span')); t.firstChild.textContent = q.name; box.append(t); } const out = V.z > 1 || abs(V.x) > 1.05 || abs(V.y) > 1.05; t.hidden = out; if (out) continue; t.style.transform = `translate(${round((V.x + 1) / 2 * innerWidth)}px,${round((1 - V.y) / 2 * innerHeight)}px) translate(-50%,-100%)`; if (t.lastChild.textContent !== say) t.lastChild.textContent = say; }
  }

  // ---------- what he can do with them ----------
  things(add, far, x, z) {
    for (const q of this.list) { if (q.st === 'leave' || !q.H || far(q.x, q.z)) continue; if (q.st === 'dead') { const pack = this.a.sim.s.box[this.bag(q)]; if (q.t < 1.2 || (q.band.b.own ? !pack || this.a.loot.bare(pack) : pack && this.a.loot.bare(pack))) continue; add({ key: 'man' + q.id, o: { id: 'man', q }, n: q.name, x: q.x, y: q.g + .16, z: q.z, w: 1.3, h: .5, d: 1.3, r: .5, go: () => { const l = hypot(q.x - x, q.z - z) || 1, k = min(l, .72) / l; return [q.x + (x - q.x) * k, q.z + (z - q.z) * k]; }, show: () => [{ skin: q.H.body }] }); } else if (q.st === 'yield' || CALM[q.st] && !this.hates(q.band, this.me_) && !q.up) add({ key: 'man' + q.id, o: { id: 'man', q }, n: q.name, x: q.x, y: q.g + .9, z: q.z, w: .6, h: 1.75, d: .6, r: .6, go: () => { const l = hypot(q.x - x, q.z - z) || 1, k = min(l, 1.15) / l; return [q.x + (x - q.x) * k, q.z + (z - q.z) * k]; }, show: () => [{ skin: q.H.body }] }); }
    for (const b of BANDS) { const S = this.s[b.id]; if (!S?.w || b.k === 'pack') continue; const l = layout(b).find(l => l[0] === 'banner'), p = l && spot(b, l[1], l[2]); if (!p || far(...p)) continue; const y = this.a.city.land(...p); add({ key: 'flag' + b.id, o: { id: 'flag', b }, n: S.cl ? `Colours of ${S.cl === 'you' ? 'your own' : S.cl}` : 'Their colours', x: p[0], y: y + 1.4, z: p[1], w: .7, h: 2.8, d: .5, r: .6, show: () => { const c = [...this.a.city.around(p[0], p[1], 1)][0]; return c ? this.a.reach.prop(c, p[0], p[1]) : []; } }); }
  }
  // the ones he can do something with when he presses F
  spot(x, z, put) { for (const q of this.list) { if (!q.H) continue; const d = hypot(q.x - x, q.z - z); if (d > 1.5) continue; if (q.st === 'dead') { const b = this.a.sim.s.box[this.bag(q)]; if (q.t > 1.2 && d < 1.15 && !(b ? this.a.loot.bare(b) : q.band.b.own)) put(d * .6, { id: 'man', q, label: `Search ${q.name}` }); } else if (q.st === 'yield') put(d * .5, { id: 'man', q, label: `Go through ${q.name}'s pockets` }); else if (CALM[q.st] && !this.hates(q.band, this.me_) && this.a.arms.k === 'fists') put(d * .9, { id: 'man', q, label: `Talk to ${q.name}` }); } }
  use(o) { if (o.id === 'flag') return this.claim(o.b); const { q } = o; if (q.st === 'dead' || q.st === 'yield') return this.search(q); if (q.band.b.own) return this.a.settlers.talk('p' + q.i); this.talk(q); }
  search(q) {
    const { a } = this, { sim } = a, key = this.bag(q), m = q.m, W = m.gun && WEAPONS[m.gun], yaw = atan2(q.x - a.me.p.x, q.z - a.me.p.z), back = q.st === 'dead' ? .55 : .8, took = this.st(q.band.b.id)['k' + q.i]; a.go([q.x - sin(yaw) * back, q.z - cos(yaw) * back, yaw], () => { const had = sim.s.box[key], b = a.loot.book(key, () => { if (q.band.b.own) return {}; const o = pockets(m, W?.ammo, took ? [] : [m.gun, m.blade]), l = this.st(q.band.b.id)['l' + q.i]; for (const k in l) o[k] = (o[k] || 0) + l[k]; return o; }); a.loot.look({ key, name: q.st === 'dead' ? 'In the pockets' : `What ${q.name} carries`, i: b.i, w: b.w, none: 'Empty pockets.', keep: 1, change: () => { if (q.st !== 'dead' && !b.w.length) this.order(q, 'disarm'); q.rearm = 1; }, shut: () => { if (q.st !== 'dead' && !b.w.length) this.order(q, 'disarm'); } }, q.st === 'dead' ? 'search' : 'peer', q.st === 'dead' ? 1.1 : .7); });
  }
  order(q, c) { if (q.band.by) this.a.net.to(q.band.by, { t: 'bc', i: q.id, c }); else this.told_(q, c, this.me_); }
  // what somebody has told one of them to do
  told_(q, c, who) {
    const B = q.band, S = this.st(B.b.id); if (c === 'disarm') { if (q.disarmed) return; q.disarmed = 1; q.gun = null; q.arm = null; q.bareA = 0; S['k' + q.i] = 1; this.weapons(q); this.a.save(); }
    if (c === 'free' && q.st === 'yield') { this.say(q, LINES.free, 1); this.feel(B.b, who, .22); this.go(q, 'flee', { goal: null }); q.eyes = {}; if (q.disarmed) q.quits = 1; for (const f in B.anger) if (f === who) B.anger[f] = min(B.anger[f], this.t + 25); }
    if (c === 'food') { this.say(q, LINES.food, 1); this.feel(B.b, who, .2); B.anger[who] = 0; if (B.warn?.name === who) B.warn = null; q.turnT = 4; const f = this.folk().find(f => f.name === who); if (f) q.face = [f.x, f.z]; if (q.st === 'warn') this.go(q, 'post'); } if (c === 'hey') { q.turnT = 4; const f = this.folk().find(f => f.name === who); if (f) q.face = [f.x, f.z]; }
  }
  talk(q) { const m = this.mood(q.band.b, this.me_), { a } = this; this.order(q, 'hey'); q.sayT = 0; a.snd.play('ui', .5); if (m >= .35 && !(q.gave > this.t)) { q.gave = this.t + 400; const b = BANDS.find(b => b.x !== undefined && b.g !== q.band.b.g && !this.s[b.id]?.sn && !this.gone(b)); if (b && random() < .6) { this.st(b.id).sn = 1; this.say(q, `${GANGS[b.g].n.replace(/^t/, 'T')} sit near ${GANGS[b.g].at}. I'll mark it for you.`); a.save(); return; } } this.say(q, m >= .1 ? LINES.chat : m > -.3 ? LINES.halt[q.m.trait] : LINES.last); }
  // the list behind the right click. add(name, what, { sub, no })
  choices(o, add) {
    const { a } = this, { sim } = a; if (o.id === 'flag') { const S = this.s[o.b.id]; if (S.cl) { add('Take your colours down', () => this.claim(o.b, 1), { sub: 'Others may move in then' }); return { title: 'Colours over the camp', info: S.cl === 'you' ? 'This camp is yours' : `This camp belongs to ${S.cl}` }; } add('Put up your own colours', () => this.claim(o.b), { sub: 'Nobody else moves in here. 1 rag', no: sim.has({ rag: 1 }) ? '' : 'Needs a rag' }); return { title: 'Colours over the camp', info: 'Nobody lives here any more' }; }
    const { q } = o, T = TRAITS[q.m.trait], f = q.m.f ? 1 : 0; if (q.st === 'dead') { if (a.bows.has(q)) add('Pull the arrows out', () => a.bows.unpin(q), { sub: `${a.bows.has(q)} in there` }); add('Search the body', () => this.search(q)); return { title: q.name, info: q.band.b.own ? 'Lived in the base' : `One of ${GANGS[q.band.b.g].n}` }; } if (q.band.b.own) return a.settlers.choices(q, add);
    if (q.st === 'yield') { add('Go through the pockets', () => this.search(q), { sub: q.disarmed ? '' : 'Take the weapon as well' }); add('Let go', () => this.order(q, 'free'), { sub: 'The others will hear of it' }); add('Ask where they live', () => this.ask(q)); return { title: q.name, info: 'Has given up' }; }
    const m = this.mood(q.band.b, this.me_), food = Object.keys(sim.s.bag).filter(k => ITEMS[k]?.[1] === 'food' && sim.s.bag[k] > 0).sort((p, k) => (isDrink?.(p) ? 1 : 0) - (isDrink?.(k) ? 1 : 0))[0]; add('Talk', () => this.talk(q)); add('Hand over something to eat', () => { if (!(sim.s.bag[food] > 0)) return; sim.s.bag[food]--; if (!sim.s.bag[food]) delete sim.s.bag[food]; this.order(q, 'food'); a.snd.play('rustle'); a.draw(); a.save(); }, { sub: food ? ITEMS[food][0] : '', no: food ? '' : 'Nothing to eat in the bag' });
    return { title: q.name, info: `${GANGS[q.band.b.g].n.replace(/^t/, 'T')}. ${m >= .35 ? 'Knows you, and lets you be' : m > -.1 ? 'Does not know you' : 'Does not trust you'}. ${T.says[f]}` };
  }
  ask(q) { const { b } = q.band, L = BANDS.filter(o => o.g === b.g && !roams(o) && !this.s[o.id]?.sn && !this.gone(o)), o = L[0]; if (q.asked || !o) return this.say(q, ['That\'s all I know.', 'I told you everything.'], 1); q.asked = 1; this.st(o.id).sn = 1; this.say(q, o.k === 'base' ? 'The big camp. Out in the open, past the houses. I\'ll show you on the map.' : o.k === 'camp' ? 'There are some of us in the woods. Here, on the map.' : 'We have a house. This one.', 1); this.a.toast('It is on the map now.'); this.a.save(); }
  claim(b, off) { const { a } = this, S = this.st(b.id); if (off) { delete S.cl; S.w = round(this.now); a.toast('Your colours are down.'); return a.save(); } if (S.cl) return; if (!a.sim.has({ rag: 1 })) return a.toast('A rag would do for a flag.', 1); a.perform('nail', { dur: 3, kind: 'work', bar: 'Putting up your colours', end: () => { a.free(); if (!a.sim.has({ rag: 1 })) return; a.sim.take({ rag: 1 }); S.cl = this.me_; a.snd.play('done'); a.toast('This camp is yours now. Nobody else will move in.'); a.draw(); a.save(); } }); }
  // the console: for trying them out. An answer that begins with ! is a no
  test(k) {
    const { a } = this, { me, city } = a; if (k === 'map' || k === 'all') { for (const b of BANDS) if (!roams(b)) this.st(b.id).sn = 1; return 'Every place of theirs is on the map now.'; }
    if (k === 'friends' || k === 'enemies' || k === 'strangers') { const v = k === 'friends' ? 1 : k === 'enemies' ? -1 : 0; for (const g in GANGS) this.st(g)['m_' + this.me_] = v; for (const b of BANDS) if (this.s[b.id]) delete this.s[b.id]['m_' + this.me_]; for (const B of this.live.values()) { if (v >= 0 && B.warn) { const { q } = B.warn; B.warn = null; if (q.st === 'warn') this.go(q, 'post'); } if (v >= 0) for (const q of B.q) if (q.foe?.me) { q.foe = null; if (q.st === 'fight') this.go(q, 'post'); } if (v >= 0) delete B.anger[this.me_]; } return v > 0 ? 'They all like him now.' : v ? 'They all hate him now.' : 'They do not know him any more.'; }
    if (k === 'raid') { const at = this.home(); if (!at) return '!He has to be at the garage or at a noticeboard of his for that.'; const G = Object.keys(GANGS).sort((p, q) => (this.s[p]?.['m_' + this.me_] || 0) - (this.s[q]?.['m_' + this.me_] || 0)); return this.raid(G[0], 1, at) ? 'A few of them are on their way.' : '!There are some on their way already, or no place to come from.'; }
    if (k === 'here') { let best = null, bd = 1e9; for (const b of BANDS) { if (b.k !== 'pack' || this.live.has(b.id) || this.gone(b)) continue; const { L } = loop(b.id); for (let s = 0; s < L; s += 8) { const [x, z] = along(b.id, s), d = hypot(x - me.p.x, z - me.p.z); if (d > 24 && d < bd) { bd = d; best = [b, s]; } } } if (!best || bd > 100) return '!None of them ever comes past here. Try it in a village street.'; const [b, s] = best, S = this.st(b.id), { L } = loop(b.id); S.o = round((S.o || 0) + ((s - this.dist(b)) % L + L) % L); this.look_ = 0; return `A band is ${round(bd)} m from here.`; }
    return '!bandits, bandits here, bandits friends, bandits enemies, bandits strangers, bandits raid.';
  }
  // the places he knows of, for the map: { x, z, n, k, w: empty, cl: his }
  marks() { return BANDS.filter(b => !roams(b) && this.s[b.id]?.sn).map(b => ({ x: b.x, z: b.z, k: b.k, w: this.s[b.id].w, cl: this.s[b.id].cl, n: this.s[b.id].cl ? this.s[b.id].cl === 'you' ? 'Your camp' : `Camp of ${this.s[b.id].cl}` : b.k === 'base' ? GANGS[b.g].n.replace(/^t/, 'T') : b.k === 'camp' ? 'Bandit camp' : 'Bandit house', mood: this.mood(b, this.me_) })); }
}
const ARM = { none: 0, hunter: .12, police: .3, gend: .32, plate: .42 };
const same = (p, q) => p.me ? !!q.me : p.p ? p.p === q.p : p.q === q.q;
// both hands beside the head
const hands = (p, t) => { const b = sin(t * 5) * .012; for (const s of 'LR') { p[`h${s}x`] = .20; p[`h${s}y`] = .28 + b; p[`h${s}z`] = .10; p[`e${s}x`] = .9; p[`e${s}y`] = -.35; p[`e${s}z`] = .1; p['cl' + s] = .02; p['t' + s] = 0; } p.hdRX = .10; p.spRX = -.02; };
