// Bows, crossbow, slingshot, thrown spears and fire: how they are drawn and aimed, how what they shoot flies, where it sticks and how it is pulled out again, what burns and for how long.
// Nothing in the flight itself asks who shot: launch() takes anybody's arrow, lob() finds the way to any mark.
import * as THREE from 'three';
import { SHOTS, CRUDE } from './crude.js';
import { shaft, flexed, LONG, SHORT, FLEX } from './crudeparts.js';
import { DRAW, clamp } from './anims.js';
import './crudemoves.js';
import { WEAPONS, ITEMS } from './sim.js';
import { mk } from './props.js';
import { BODY } from './coachwork.js';
import { BUILD } from './build.js';
import { outOf, FH } from './inside.js';
import { IDX } from './skeleton.js';
import { GRADES } from './skills.js';
const { sin, cos, tan, atan2, asin, hypot, abs, min, max, sqrt, random, round, floor, exp, PI } = Math, G = 9.8, STEP = 1 / 60, FAR = 72, bell = () => (random() + random() + random() - 1.5) / .75, r2 = v => round(v * 100) / 100, r3 = v => round(v * 1000) / 1000, LOW = q => q.st === 'down' || q.st === 'fall' || q.st === 'rise' || q.crawl;
const V = new THREE.Vector3(), W3 = new THREE.Vector3(), M = new THREE.Matrix4(), N = new THREE.Matrix4(), Q = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1), Z1 = new THREE.Vector3(0, 0, 1);
// how long a fire arrow burns where it sticks, a dead one that has caught fire, and how wide the first is
const EMBER = 14, ALIGHT = 7, SMALL = .62;
export class Bows {
  constructor(a, scene) {
    Object.assign(this, { a, scene, air: [], pins: new Map(), form: {}, free: {}, live: 0, tap: 0, over: 0, nockT: 0, told: 0, n: 0, picked: new Map(), propT: 0, fxT: 0 }); DRAW.d = 0;
    this.dots = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: .8, depthTest: false, depthWrite: false, fog: false }), 26); this.dots.visible = false; this.dots.frustumCulled = false; this.dots.renderOrder = 60; scene.add(this.dots);
  }
  // ---------- what he shoots with ----------
  get W() { const W = this.a.guns.W; return W?.bow ? W : null; }
  // the kind on the string or in the crossbow: the one he chose while there is any of it, else whatever there is
  kind(i = this.a.sim.item) { const W = i && WEAPONS[i.k], { sim } = this.a; if (!W?.kinds) return W?.ammo; if (i.m > 0 && i.amm) return i.amm; return i.amm && sim.n(i.amm) > 0 ? i.amm : W.kinds.find(k => sim.n(k) > 0) || i.amm || W.ammo; }
  // for the box in the corner: how many of this kind, and how many of all kinds together
  count(i) { const W = WEAPONS[i.k], n = this.a.sim.n(this.kind(i)); return W.left ? [n, W.kinds.length > 1 ? W.kinds.reduce((q, k) => q + this.a.sim.n(k), 0) : '', n] : [i.m, n, i.m]; }
  about(i) { const W = WEAPONS[i.k], k = this.kind(i), n = this.a.sim.n(k), what = ITEMS[k][0].toLowerCase() + (n === 1 ? '' : 's'); return `${W.left ? `${n || 'No'} ${what} on him` : `${i.m ? 'Loaded' : 'Not spanned'}, ${n || 'no'} ${what}`}. Hits for up to ${round(W.dmg * SHOTS[k].dmg)}, good to ${W.reach} m, heard ${W.loud} m off`; }
  // R: the next kind of arrow. With the string drawn it is let down first
  swap() {
    const { a, W } = this, { sim, toast, snd } = a, i = sim.item; if (this.live) return this.ease(); const L = W.kinds.filter(k => sim.n(k) > 0), k = this.kind(); if (!L.length) return toast(`No ${ITEMS[W.ammo][0].toLowerCase()}s left.`, 1); const n = L[(L.indexOf(k) + 1) % L.length]; if (n === k) return toast(W.kinds.length > 1 ? `He only has ${ITEMS[k][0].toLowerCase()}s.` : 'Stones are all it takes.');
    if (i.m > 0) { sim.keep(k, i.m); i.m = 0; a.guns.load = a.guns.dur = .9; a.guns.fix = 0; } i.amm = n; this.nockT = .5; snd.play('stuff', .6); toast(`${ITEMS[n][0]}s: ${sim.n(n)}.`); a.draw(); a.save();
  }
  // ---------- drawing ----------
  begin() {
    const { a, W } = this, { sim, me, toast, snd } = a; if (this.live || a.guns.gap > 0) return; if (sim.s.needs.exertion > .93) return toast('Too exhausted to draw it.', 1); const k = this.kind(); if (!(sim.n(k) > 0)) { snd.play('dry', .5); a.guns.gap = .3; return toast(k === 'stone' ? 'No stones. With nothing in his hands, G finds one outside.' : `No ${ITEMS[W.ammo][0].toLowerCase()}s left.`, 1); }
    if (a.carry.lug) a.carry.drop(); this.live = 1; this.over = 0; this.creak = 0; this.tap = 1; if (!this.told) { this.told = 1; toast(a.coarse ? 'Hold the button to draw, let go to shoot. Next changes the arrow.' : `Hold the button to draw, let go to shoot. R lets it down${W.kinds.length > 1 ? ', or changes the arrow' : ''}.`); }
  }
  ease() { if (!this.live) return; this.live = 0; this.a.snd.play('rustle', .5); }
  drop() { this.live = 0; DRAW.d = 0; DRAW.shake = 0; this.dots.visible = false; this.nockT = 0; }
  get least() { return this.tap ? .66 : .34; }
  // each frame while such a thing is in his hand
  tend(dt, yaw) {
    const { a, W } = this, { me, sim, guns, snd } = a, L = sim.skill('bow'), N = sim.s.needs; this.nockT = max(0, this.nockT - dt); DRAW.nock = sim.n(this.kind()) > 0 ? 1 - this.nockT / max(.01, W.load) : 0;
    if (!this.live) { DRAW.d = max(0, DRAW.d - dt * 5); DRAW.shake = max(0, DRAW.shake - dt * 2); this.dots.visible = false; return; }
    if (a.panel || a.builder.on || me.swim || me.lie > .3 || me.swing > 0 && me.swingK === 'hurt' || (a.keys.ShiftLeft || a.keys.ShiftRight) && me.v > 2.5) return this.ease(); me.auto = max(me.auto, .35); if (guns.held) this.tap = 0; if (me.rdy < .7 || this.nockT > 0) return; const held = guns.held && !this.tap;
    // the arm gives out in the end, sooner when he is tired and later when he is used to it
    if (held || DRAW.d < this.least) { if (!this.creak) { this.creak = 1; snd.play('creak', .5); } DRAW.d = min(1, DRAW.d + dt / (W.draw * (1 - .30 * L) * (1 + N.tired * .3 + N.pain * .3))); const s = W.as === 'sling' ? .35 : 1; sim.exert(dt * s * (1 - .45 * L) * (.018 + (DRAW.d >= 1 ? .030 + min(.10, this.over * .016) : 0))); if (DRAW.d >= 1) this.over += dt; } else return this.loose(yaw);
    DRAW.shake = clamp(clamp((this.over - 1.6 - 2.2 * L) / 3.5) + max(0, N.exertion - .6) * 1.2); if (N.exertion > .95) { this.ease(); return a.toast('His arm gives out.', 1); } this.show(yaw);
  }
  // how steady: what the spread is multiplied by
  get sway() { return this.W?.left ? 1.75 - .95 * DRAW.d + DRAW.shake * 1.6 : 1; }
  // how hard it leaves the string at this much of a draw
  power(d) { return .40 + .60 * d; }
  // where it leaves from: before his eyes, or level with his cheek
  from(yaw, pit = 0) { const { me, eyes } = this.a, s = sin(yaw), c = cos(yaw); if (eyes.on) { const { at } = eyes, k = .55 * cos(pit); return [at.x + s * k - c * .03, at.y - .05 + sin(pit) * .55, at.z + c * k + s * .03]; } return [me.p.x + s * .55, me.p.y + (me.lie > .3 ? .34 : 1.50 - .55 * me.crouch), me.p.z + c * .55]; }
  // the low way from f to the mark T at that speed. Too far: as far as it goes. Anybody's mark: [x, y, z]
  lob(f, T, v) { const dx = T[0] - f[0], dz = T[2] - f[2], d = hypot(dx, dz) || .01, dy = T[1] - f[1], q = v ** 4 - G * (G * d * d + 2 * dy * v * v), th = q > 0 ? Math.atan((v * v - sqrt(q)) / (G * d)) : .75, c = cos(th) * v; return [dx / d * c, sin(th) * v, dz / d * c]; }
  // the body he aims at, where it will be when the arrow gets there
  lead(q, f, v) { const low = LOW(q), d = hypot(q.x - f[0], q.z - f[2]), t = d / v, go = q.v > .1 && !low ? q.v * t : 0; return [q.x + sin(q.yaw) * go, q.g + (low ? .22 : 1.22), q.z + cos(q.yaw) * go]; }
  course(yaw, v, f) { const { a, W } = this, { eyes, guns, me } = a; if (eyes.on) { const p = eyes.slope + asin(min(.5, G * 13 / (v * v))) / 2; return [sin(yaw) * cos(p) * v, sin(p) * v, cos(yaw) * cos(p) * v]; } const q = guns.mark; if (q && q.st !== 'dead') return this.lob(f, this.lead(q, f, v), v); const T = guns.spot; if (T) return this.lob(f, [T[0], max(a.city.land(T[0], T[1]), me.p.y) + .05, T[1]], v); const R = W.reach * .55; return this.lob(f, [f[0] + sin(yaw) * R, a.city.land(f[0] + sin(yaw) * R, f[2] + cos(yaw) * R) > me.p.y + 3 ? f[1] : me.p.y + .9, f[2] + cos(yaw) * R], v); }
  loose(yaw) {
    const { a, W } = this, { guns, snd } = a, d = DRAW.d; this.live = 0; this.dots.visible = false; this.nockT = W.load; guns.gap = W.gap; this.fire(yaw, W.v * this.power(d) * (1 + .08 * a.sim.skill('bow')), .30 + .70 * d ** 1.3); DRAW.d = 0; snd.play(W.snd, .5 + .5 * d);
  }
  // the crossbow is always at full strength
  bolt(yaw) { const { a, W } = this, { guns, eyes, sim } = a; guns.left = 0; guns.gap = W.gap; guns.kick = .6; if (eyes.on) eyes.kick += W.jolt; a.snd.play(W.snd); this.fire(yaw, W.v, 1, 1); if (!guns.spare) a.toast('That was the last bolt.', 1); }
  // off it goes. v: how fast, k: share of the full blow, taken: it was off him already
  fire(yaw, v, k, taken) {
    const { a, W } = this, { sim, me, eyes, guns, horde } = a, i = sim.item, kind = i.m > 0 || taken ? i.amm || W.ammo : this.kind(), S = SHOTS[kind], L = sim.skill('bow'), sp = guns.spread, f = this.from(yaw, eyes.on ? eyes.slope : 0); let c = this.course(yaw, v, f); const h = hypot(c[0], c[2]), y = atan2(c[0], c[2]) + bell() * sp, p = atan2(c[1], h) + bell() * sp * .7; c = [sin(y) * cos(p) * v, sin(p) * v, cos(y) * cos(p) * v];
    if (!taken) sim.take({ [kind]: 1 }); let lit = S.fire; if (lit && this.rain(f[0], f[2], f[1]) > .25) { lit = 0; a.toast('Too wet. The rag will not burn.', 1); } this.launch({ k: kind, f, v: c, dmg: W.dmg * S.dmg * k * (1 + .35 * L), knock: W.knock * (.5 + .5 * k), at: [me.p.x, me.p.z], lit }); horde.noise(me.p.x, me.p.z, W.loud, 0, W.as === 'cross' ? 'a crossbow' : 'a bowstring'); me.fidget = 6; me.steady = 0; a.fight.wear(W.wear * (1 - .3 * L)); a.draw(); a.save();
  }
  // where it would go, in dots, while he draws and looks from above
  show(yaw) {
    const { a, dots, W } = this; if (a.eyes.on || DRAW.d < .12) { dots.visible = false; return; } const f = this.from(yaw), v = W.v * this.power(max(DRAW.d, .2)), T = this.trace(f, this.course(yaw, v, f), [a.me.p.x, a.me.p.z], 1), P = T.P, n = 24, L = P.length - 1; if (L < 2) { dots.visible = false; return; } let m = 0; for (let i = 1; i <= n; i++) { const t = i / n * L, j = min(L - 1, floor(t)), k = t - j, s = i === n ? .085 : .020 + .012 * i / n; dots.setMatrixAt(m++, M.makeScale(s, s, s).setPosition(P[j][0] + (P[j + 1][0] - P[j][0]) * k, P[j][1] + (P[j + 1][1] - P[j][1]) * k, P[j][2] + (P[j + 1][2] - P[j][2]) * k)); }
    dots.count = m; dots.instanceMatrix.needsUpdate = true; dots.material.color.setHex(T.end.kind === 'dead' ? 0xff4a2a : 0xffd9a0); dots.material.opacity = .35 + .5 * DRAW.d; dots.visible = true;
  }
  // a gun out of a water pipe. True when nothing comes out of the front
  burst(e) {
    const { a } = this, { sim, snd, toast, fx, me, guns } = a; if (e < .34 && random() < (.36 - e) * .42) { const p = guns.muzzle(); snd.play('boom'); fx.burst('metal', p.x, p.y - .1, p.z, 0, 0, 14, 1.2); for (let i = 0; i < 5; i++) fx.flame(me.p.x, me.p.y + 1.35, me.p.z, .9); a.horde.noise(me.p.x, me.p.z, 80, 1.4, 'shot'); guns.left = 0; guns.kick = 1; sim.wound('cut', random() < .5 ? 'left hand' : 'right hand'); sim.hurt(.10); a.flash(1); snd.play('oof'); a.fight.wear(9); toast('The breech burst in his hands. The pipe shotgun is scrap.', 1); if (sim.s.hp <= 0) a.die(); return 1; }
    if (random() < .045 + (1 - e) * .20) { guns.jam = 1; guns.gap = .3; snd.play('dry'); toast(a.coarse ? 'The shell is stuck. Tap Reload.' : 'The shell is stuck. R knocks it loose.', 1); return 1; } return 0;
  }

  // ---------- the flight ----------
  // the whole way until something that stands still stops it, in steps of a sixtieth of a second. f: from where, v: how fast, o: where whoever shot it stands. live: the dead count too (only to show the way)
  trace(f, v, o, live) {
    const { a } = this, { city, windows, sight, cars, world } = a, vh = hypot(v[0], v[2]) || 1e-3, dx = v[0] / vh, dz = v[2] / vh, P = []; let ox = o ? o[0] : f[0], oz = o ? o[1] : f[2], off = 0, end = null, [x, y, z] = f, vy = v[1], d = (f[0] - ox) * dx + (f[2] - oz) * dz, wall = 1e9, tp = 1e9, h = null;
    // the walls and windows ahead, looked up again every so often, for a window is only noticed close by
    const ahead = (X, Z, at) => { ox = X; oz = Z; off = at; wall = at + sight.ray(X, Z, dx * FAR, dz * FAR) * FAR; h = windows.cross(X, Z, X + dx * 33, Z + dz * 33, undefined, undefined, 1); tp = h ? at + h.t * 33 : 1e9; if (tp > wall + .7) tp = 1e9; }; ahead(ox, oz, 0);
    const near = (X, Z, r) => { const f0 = (X - f[0]) * dx + (Z - f[2]) * dz; return f0 > -3 && f0 < FAR && abs((X - f[0]) * dz - (Z - f[2]) * dx) < r; }, C = [], T = [], B = [], L = []; cars.near(60, c => { const K = BODY[c.k === 'taxi' ? 'sedan' : c.k]; if (K && !c.by && near(c.x, c.z, 7)) C.push([c, K, max(...K.S.map(p => p[1]))]); }); for (const t of world.trees) if (!t.gone && near(t.x, t.z, .5)) T.push(t); for (const b of world.dyn) if (b.s && this.stops(b.s) && near((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, 3)) B.push([b, BUILD[b.s.t]?.h || 1]); const F = city.built?.n ? city.built : null; if (live) for (const q of a.horde.foes) if (q.st !== 'dead' && near(q.x, q.z, .5)) L.push(q);
    for (let i = 0; i < 420 && !end; i++) {
      const X = x + v[0] * STEP, Z = z + v[2] * STEP; let Y = y + vy * STEP - G / 2 * STEP * STEP; vy -= G * STEP; P.push([x, y, z]); const D = d + vh * STEP, cut = (at, kind, q) => { const k = clamp((at - d) / (D - d || 1)); end = { kind, x: x + (X - x) * k, y: y + (Y - y) * k, z: z + (Z - z) * k, ...q }; };
      if (D - off > 27) ahead(x, z, d);
      if (D >= tp) { const { s, p, W } = h, k = clamp((tp - d) / (D - d || 1)), at = y + (Y - y) * k - s.y, n = outOf(s, p); if (at < p.lo || at > p.hi) { cut(tp, 'wall'); break; } if (W.b || !windows.gone(W)) { cut(tp, 'pane', { s, p, W, n }); break; } ahead(ox + dx * (tp - off + .4), oz + dz * (tp - off + .4), tp + .4); }
      if (D >= wall - .02) { cut(wall - .02, 'wall'); break; }
      for (const q of L) { const e = this.pass(x, z, X, Z, q.x, q.z), low = LOW(q), k = e[1], Y0 = y + (Y - y) * k; if (e[0] < (low ? .46 : .32) && Y0 > q.g - .05 && Y0 < q.g + (low ? .6 : 1.86)) { cut(d + (D - d) * k, 'dead', { q }); break; } } if (end) break;
      for (const t of T) { const e = this.pass(x, z, X, Z, t.x, t.z), Y0 = y + (Y - y) * e[1]; if (e[0] < t.c[2] * .8 + .02 && Y0 < t.y + 2.6 * t.s) { cut(d + (D - d) * e[1] - .06, 'tree', { t }); break; } } if (end) break;
      for (const [c, K, H] of C) { if (hypot(c.x - X, c.z - Z) > 7) continue; const s = sin(c.yaw), k = cos(c.yaw), u = (X - c.x) * k - (Z - c.z) * s, w = (X - c.x) * s + (Z - c.z) * k; if (abs(u) < K.w && w < K.S[0][0] && w > K.S.at(-1)[0] && Y < (c.y || 0) + H && Y > (c.y || 0) + .2) { cut(D, 'car', { c }); break; } } if (end) break;
      for (const [b, H] of B) if (Y < H && X > b[0] - .02 && X < b[2] + .02 && Z > b[1] - .02 && Z < b[3] + .02 && !b.s.gone) { cut(D - .03, 'piece', { s: b.s }); break; } if (end) break; if (F) { const s = F.hit(X, Y, Z); if (s) { cut(D - .03, 'piece', { s }); break; } }
      const g0 = city.land(X, Z); if (Y - g0 < 2.3) { const w = this.fence(x, z, X, Z); if (w && Y - g0 < (w[0] === 10 ? 2.3 : w[0] > 5 ? 1.1 : w[0] ? 1.5 : 1.65)) { cut(d + (D - d) * w[1] - .02, 'wall'); break; } }
      const s = city.room(X, Z, 0, Y - 1.4); if (s && Y > s.y + FH - .14 && Y - s.y < FH + .3 && vy > 0) { cut(D, 'wall'); end.y = min(end.y, s.y + FH - .14); break; }
      const g = city.floor(X, Z, s ? Y - 1.4 : Y + .5), wet = city.depth(X, Z); if (wet > .12 && Y <= g + wet) { cut(D, 'water'); end.y = g + wet; break; } if (Y <= g + .01) { const k = clamp((y - g) / (y - Y || 1)); cut(d + (D - d) * k, 'ground'); end.y = g; break; } x = X; y = Y; z = Z; d = D;
    }
    end ??= { kind: 'ground', x, y: city.floor(x, z, y + .5), z }; P.push([end.x, end.y, end.z]); return { P, end, vy };
  }
  // what an arrow does not go through: planks and sheet, not wire mesh, spikes or a lamp post
  stops(s) { const K = BUILD[s.t]; return !K || K.sight || K.lv?.[(s.lv || 1) - 1]?.sight || /^(low|rain|fire|bed)$/.test(s.t); }
  // how close the line from (x, z) to (X, Z) comes to a point, and how far along that is
  pass(x, z, X, Z, px, pz) { const dx = X - x, dz = Z - z, l = dx * dx + dz * dz || 1e-9, t = clamp(((px - x) * dx + (pz - z) * dz) / l); return [hypot(x + dx * t - px, z + dz * t - pz), t]; }
  // a garden wall or a hedge across the way: [what sort, how far along]. Railings let an arrow through
  fence(x0, z0, x1, z1) { for (const c of this.a.city.around(x0, z0, 2)) { const X = x0 - c.X, Z = z0 - c.Z, dx = x1 - x0, dz = z1 - z0; for (const w of c.walls) { if (w.t > 1 && w.t < 6 || max(X, X + dx) < w.b[0] || min(X, X + dx) > w.b[2] || max(Z, Z + dz) < w.b[1] || min(Z, Z + dz) > w.b[3]) continue; for (let i = 0; i + 3 < w.p.length; i += 2) { const a = w.p[i] - X, b = w.p[i + 1] - Z, p = w.p[i + 2] - w.p[i], q = w.p[i + 3] - w.p[i + 1], D = dx * q - dz * p; if (!D) continue; const t = (a * q - b * p) / D, u = (a * dz - b * dx) / D; if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return [w.t, t]; } } } return null; }
  // Anybody's arrow, bolt, stone or spear. o: { k: what, f: [x, y, z], v: metres a second each way, dmg, knock, at: [x, z] where the one who shot it stands, lit: it burns, e: how sound a spear is,
  // foe: it may hit him who plays here, hurt(dmg, A): what that does instead of the usual, name: who shot, fly: only the look of it, for one that somebody else's game looks after }
  launch(o) {
    const A = { t: 0, i: o.i || `${this.a.net.id || 0}.${++this.n}`, ...o, ...this.trace(o.f, o.v, o.at) }; A.g = this.take(o.k); A.sp = hypot(...o.v); A.last = [...o.f]; this.place(A, 0); this.air.push(A);
    if (!o.fly) this.a.net.ev({ t: 'arrow', i: A.i, k: o.k, a: o.f.map(r2), v: o.v.map(r2), l: o.lit ? 1 : 0 }, o.f[0], o.f[2], 170); return A;
  }
  // models in flight are used again and again
  take(k) { const g = this.free[k]?.pop() || this.shape(k).clone(true); this.scene.add(g); return g; }
  give(A) { A.g.removeFromParent(); (this.free[A.k] ??= []).push(A.g); const i = this.air.indexOf(A); if (i >= 0) this.air.splice(i, 1); }
  // the thing with its middle at the origin, pointing along +Z
  shape(k) { if (this.form[k]) return this.form[k]; const g = new THREE.Group(), m = k === 'spear' ? this.a.props.spear.clone(true) : k === 'stone' ? this.a.props.n_stone.clone(true) : shaft(mk, k); m.position.set(0, 0, k === 'spear' ? -.12 : k === 'stone' ? 0 : -(/^bolt/.test(k) ? SHORT : LONG) / 2); m.rotation.set(0, 0, 0); m.visible = true; g.add(m); return this.form[k] = g; }
  place(A, i) { const { P, g } = A, L = P.length - 1, j = min(L - 1, floor(i)), k = min(1, i - j), p = P[max(0, j)], q = P[min(L, j + 1)]; g.position.set(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k); const l = hypot(q[0] - p[0], q[2] - p[2]); if (l > 1e-4) g.rotation.set(-atan2(q[1] - p[1], l), atan2(q[0] - p[0], q[2] - p[2]), A.t * 9 * (A.k === 'spear' ? .2 : 1), 'YXZ'); }
  move(A, dt) {
    const { a } = this, { P, g } = A, L = P.length - 1; A.t += dt; const i = min(L, A.t / STEP), from = A.last; if (A.done) { if ((A.done -= dt) <= 0) this.give(A); return; } this.place(A, i); const { x, y, z } = g.position; if (A.lit) { a.fx.flame(x, y, z, .42); if ((A.sm = (A.sm || 0) + dt) > .06) { A.sm = 0; a.smoke.puff(x, y, z, 0, 0, .35); } }
    // whoever stands in the way of what it has flown since the last look
    if (!A.fly) { const H = this.bodies(A, from, [x, y, z]); if (H) { this.give(A); return this.strike(A, H); } } A.last = [x, y, z]; if (i < L) return; if (A.fly) { A.done = .45; return; } this.give(A); this.land(A);
  }
  // the nearest body on that stretch: the dead, friends, and him when it is meant for him. { q | m | me, y: how high, k: how far along }
  bodies(A, p, q) {
    const { a } = this, { horde, net, me } = a; let best = null, bk = 2; const test = (X, Z, r, y0, y1, o) => { const [e, k] = this.pass(p[0], p[2], q[0], q[2], X, Z), y = p[1] + (q[1] - p[1]) * k; if (e < r && k < bk && y > y0 && y < y1) { bk = k; best = { ...o, y, k }; } };
    for (const w of horde.foes) { if (w.st === 'dead' || A.past?.has(w)) continue; const low = LOW(w); test(w.x, w.z, low ? .46 : .32, w.g - .05, w.g + (low ? .60 : 1.88), { q: w }); }
    if (A.t > .04) { for (const m of net.mates) if (m.on && !m.card.bed) test(m.x, m.z, .27, m.y, m.y + 1.85, { m }); if (A.foe && !me.dead) test(me.p.x, me.p.z, .29, me.p.y, me.p.y + (me.lie > .5 ? .5 : 1.85 - .5 * me.crouch), { me: 1 }); } return best;
  }
  // ---------- what it does to a body ----------
  strike(A, { q, m, y, k }) {
    const { a } = this, { horde, snd, fx, sim, net, me } = a, S = SHOTS[A.k], p = A.last, e = A.g.position, x = p[0] + (e.x - p[0]) * k, z = p[2] + (e.z - p[2]) * k, vh = hypot(A.v[0], A.v[2]) || 1, dx = A.v[0] / vh, dz = A.v[2] / vh, mine = !A.name, end = o => net.ev({ t: 'aend', i: A.i, e: [x, y, z].map(r2), ...o }, x, z, 170), vol = clamp(1.2 - hypot(x - me.p.x, z - me.p.z) / 40);
    if (q) {
      const low = LOW(q), head = !low && y - q.g > 1.50, still = (q.st === 'idle' || q.st === 'walk') && q.aware < .5 ? 1.6 : 1, d = A.dmg * (.88 + random() * .24) * (head ? 2.2 : 1) * still; end({ z: q.id || 0 }); if (A.lit) this.ignite(q, ALIGHT); horde.strike(q, S.short && /m$/.test(A.k) ? d / (1 - .7 * (q.K.arm || 0)) : d, dx, dz, { knock: min(.95, (A.knock || .2) * (head ? 1.8 : 1)), push: S.blunt ? .3 : .55, at: head ? 1 : !low && y - q.g < .75 ? 2 : 0, leg: low ? 0 : y - q.g < .7 ? .5 : .1 }); snd.play(S.blunt ? 'hit' : 'thwack', vol); if (!S.blunt) snd.play('splat', vol * .7);
      if (mine) { sim.did(A.k === 'spear' ? 'toss' : 'bow', head ? 2 : 1); sim.add('stress', q.st === 'dead' ? -.02 : -.004); } if (A.k === 'spear') return this.fall(A, q.x - dx * .25, q.g, q.z - dz * .25, q.st === 'dead' ? 1 : 0); if (S.blunt) return a.toss.lie('stone', q.x - dx * .5, q.g, q.z - dz * .5); if (!A.lit) this.pin(q, A.k, atan2(-dx, -dz) - q.yaw, y - q.g); return;
    }
    end({}); fx.burst('blood', x, y, z, dx, dz, 9, .7); snd.play('thwack', vol); if (m) { net.to(m.id, { t: 'hurt', w: 'shot', d: round(min(110, A.dmg * .9)) }); a.toast(`You hit ${m.name}.`, 1); if (A.k === 'spear') return this.fall(A, m.x - dx * .4, m.y, m.z - dz * .4); return; }
    if (A.hurt) return A.hurt(A.dmg, A); a.struck({ name: A.name || 'Somebody' }, { w: 'shot', d: round(A.dmg) });
  }
  // and where nobody was
  land(A) {
    const { a } = this, { snd, fx, horde, windows, me, net, toss, city } = a, E = A.end, S = SHOTS[A.k], { kind } = E, vol = clamp(1.1 - hypot(E.x - me.p.x, E.z - me.p.z) / 34), yaw = atan2(A.v[0], A.v[2]), pit = atan2(A.vy, hypot(A.v[0], A.v[2])), end = () => net.ev({ t: 'aend', i: A.i, e: [E.x, E.y, E.z].map(r2) }, E.x, E.z, 170);
    if (kind === 'pane' && !E.W.b) { windows.force(E.s); windows.crack(E.s, E.p); fx.burst('glass', E.x, E.y, E.z, sin(yaw) * .6, cos(yaw) * .6, 10, .6); const k = .72, n = .30, f = [E.x + sin(yaw) * n, E.y, E.z + cos(yaw) * n]; const { g, P, end: e0, last, t, ...o } = A; return this.launch({ ...o, f, v: [A.v[0] * k, A.vy * k, A.v[2] * k], at: [f[0], f[2]], dmg: A.dmg * k }); }
    end(); if (kind === 'water') { fx.burst('water', E.x, E.y, E.z, 0, 0, 6, .5); snd.play('wade', vol * .4); if (A.k === 'spear' || S.blunt) return A.k === 'spear' ? this.fall(A, E.x, city.floor(E.x, E.z, E.y), E.z) : 0; if (city.depth(E.x, E.z) < 1.2 && !S.fire) this.stick(A, E.x, city.floor(E.x, E.z, E.y), E.z, yaw, min(pit, -.5), ''); return; }
    const hard = kind !== 'ground'; snd.play(S.blunt ? 'thud' : hard ? 'thwack' : 'set', vol * (hard ? .8 : .5)); if (hard) a.matter.of(kind === 'car' ? 'metal' : kind === 'tree' ? 'wood' : a.matter.at(E.x + sin(yaw) * .15, E.z + cos(yaw) * .15, E.y, .15) || 'stone', vol * .6, E); fx.burst(kind === 'tree' || kind === 'pane' ? 'wood' : kind === 'car' ? 'metal' : 'dust', E.x, max(E.y, .04), E.z, -sin(yaw) * .4, -cos(yaw) * .4, S.blunt ? 5 : 4, .4); horde.noise(E.x, E.z, S.blunt ? 9 : A.k === 'spear' ? 7 : 5, 0, 'a thud'); if (!A.name && !S.blunt) a.sim.did('bow', A.k === 'spear' ? 0 : .06);
    const D = a.world.dummy.position; if (!A.name && hypot(D.x - E.x, D.z - E.z) < .5 && E.y < 1.9) { a.world.wob = 1; a.world.hd = { x: sin(yaw), z: -cos(yaw) }; a.sim.did(A.k === 'spear' ? 'toss' : 'bow', .4); }
    if (kind === 'car') { if (S.blunt || random() < .5) snd.play('clang', vol * .5); if (A.lit) this.blaze(E.x - sin(yaw) * .5, city.floor(E.x, E.z, E.y), E.z - cos(yaw) * .5); const x = E.x - sin(yaw) * .7, z = E.z - cos(yaw) * .7, y = city.floor(x, z, E.y); if (A.k === 'spear') return this.fall(A, x, y, z); if (S.blunt) return toss.lie('stone', x, y, z); if (!S.fire || !A.lit) this.lay(A.k, x, y, z); return; }
    if (S.blunt) { const x = E.x - (hard ? sin(yaw) * .3 : 0), z = E.z - (hard ? cos(yaw) * .3 : 0); return toss.lie('stone', x, city.floor(x, z, E.y + .3), z); }
    if (A.lit) { this.blaze(E.x - (hard ? sin(yaw) * .12 : 0), hard ? E.y : E.y, E.z - (hard ? cos(yaw) * .12 : 0), hard && E.y > city.floor(E.x - sin(yaw) * .2, E.z - cos(yaw) * .2, E.y + .2) + .5); return; }
    if (A.k === 'spear') return this.fall(A, E.x, E.y, E.z, 0, [r2(yaw), r2(hard ? pit : min(pit, -.35)), kind[0]]); this.stick(A, E.x, E.y, E.z, yaw, hard ? pit : min(pit, -.18), kind[0]);
  }
  // a stuck arrow is a heap of one with a direction: [which way, how steep, in what]. So it is kept, shared and taken like everything else on the ground
  stick(A, x, y, z, yaw, pit, what) { this.tidy(); this.a.sim.s.piles.push({ x: r2(x), y: r2(y), z: r2(z), o: { [A.k]: 1 }, toss: 1, st: [r2(yaw), r2(pit), what] }); this.a.save(); }
  lay(k, x, y, z, n = 1) { this.tidy(); this.a.sim.s.piles.push({ x: r2(x), y: r2(y), z: r2(z), o: { [k]: n }, toss: 1, new: 1 }); this.a.save(); }
  // the oldest of his arrows go when there are far too many of them about
  tidy() { const P = this.a.sim.s.piles; if (P.length < 150) return; let n = 0; for (const p of P) if (p.st) n++; if (n < 110) return; const i = P.findIndex(p => p.st && hypot(p.x - this.a.me.p.x, p.z - this.a.me.p.z) > 25); if (i >= 0) P.splice(i, 1); }
  // a spear stays what it is, a weapon on the ground. st: standing in something
  fall(A, x, y, z, body, st) { const { a } = this, e = max(.02, (A.e ?? 1) - (st || body ? .02 : .012)), yaw = atan2(A.v[0], A.v[2]); a.carry.add({ k: 'spear', e: r3(e), x: r2(x), y: r2(y), z: r2(z), a: r2(yaw), ...(st ? { st } : body ? { st: [r2(yaw), -1.05, 'd'] } : 0) }); a.save(); }
  // how a spear or an arrow stands where it struck
  stuck(p) { const k = p.k || Object.keys(p.o)[0], g = new THREE.Group(), m = this.shape(k).clone(true), L = k === 'spear' ? 1.86 : /^bolt/.test(k) ? SHORT : LONG; m.position.set(0, 0, -(L / 2 - (k === 'spear' ? .10 : /^bolt/.test(k) ? .06 : .085))); g.add(m); g.rotation.set(-p.st[1], p.st[0], 0, 'YXZ'); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; }
  lean(g, t) { if (!g.userData.st) { g.userData.st = 1; g.clear(); g.add(this.stuck(t)); } g.rotation.set(0, 0, 0); }

  // ---------- arrows in the dead ----------
  // what sticks in one of them: { i: how many of which, w: nothing, d: where each went in }. With friends it is part of the shared place, under the letter a and its number
  quills(q, make) { const { net } = this.a; const shared = q.id && net.on, B = shared ? net.bod : q, k = shared ? 'a' + q.id : 'quills'; if (!B[k] && make) B[k] = { i: {}, w: [], d: '' }; return B[k]; }
  has(q) { const b = this.quills(q); return b ? Object.values(b.i).reduce((n, v) => n + v, 0) : 0; }
  pin(q, k, ang, h) { const b = this.quills(q, 1); b.i[k] = (b.i[k] || 0) + 1; b.d = [...(b.d ? b.d.split(' ') : []), `${k},${round(atan2(sin(ang), cos(ang)) * 100)},${round(h * 100)}`].slice(-9).join(' '); if (this.a.net.on) this.a.net.look(1); }
  // news of them from a friend's game
  came(k, op, d, D) { if (op === '-') { delete D[k]; return; } const b = D[k] ??= { i: {}, w: [], d: '' }; b.w ??= []; if (op === '+') { for (const i in d) { const v = max(0, (b.i[i] || 0) + d[i]); if (v) b.i[i] = v; else delete b.i[i]; } return; } if (d.d !== undefined) b.d = d.d || ''; if (d.i) b.i = { ...d.i }; }
  // it is gone from here: what stuck in it lies where it was
  shed(q) { const b = this.quills(q); if (!b) return; if (!q.by) for (const k in b.i) if (b.i[k] > 0) this.lay(k, q.x, q.g, q.z, b.i[k]); q.quills = null; if (q.id) delete this.a.net.bod['a' + q.id]; }
  // the shafts themselves, on whichever bone they went into
  quill() {
    const { a, pins } = this, seen = new Set(); for (const q of a.horde.foes) { const b = this.quills(q), n = b && this.has(q); if (!n) continue; const key = b.d + JSON.stringify(b.i); seen.add(q); let P = pins.get(q); if (P?.key === key && P.body === q.b) continue; P?.L.forEach(m => m.removeFromParent()); P = { key, body: q.b, L: [] }; pins.set(q, P); const left = { ...b.i }; for (const w of (b.d || '').split(' ').reverse()) { const [k, an, h] = w.split(','); if (!(left[k] > 0)) continue; left[k]--; P.L.push(this.quillAt(q, k, +an / 100, +h / 100)); } }
    for (const [q, P] of pins) if (!seen.has(q)) { P.L.forEach(m => m.removeFromParent()); pins.delete(q); }
  }
  quillAt(q, k, an, h) { const R = q.b.rig, n = h > 1.52 ? 'head' : h > 1.12 ? 'chest' : h > .88 ? 'hips' : an > 0 ? 'thighL' : 'thighR', b = R.bones[IDX[n]], g = new THREE.Group(), m = this.shape(k).clone(true), L = /^bolt/.test(k) ? SHORT : LONG, r = n === 'head' ? .02 : n[0] === 't' ? -.01 : .05, y = clamp(h, .3, 1.72) - { head: 1.615, chest: 1.25, hips: .975, thighL: .945, thighR: .945 }[n]; m.position.set(0, 0, -L / 2); g.add(m); g.position.set(sin(an) * (r - .02) + (n[0] === 't' ? 0 : sin(an * 7) * .04), y, cos(an) * (r - .02)); g.rotation.set(.06 * sin(an * 5), an + PI, 0, 'YXZ'); b.add(g); return g; }

  // ---------- taking them back ----------
  spot(put) {
    const { a } = this, { me, sim, horde, world } = a, { x, z } = me.p; for (const p of sim.s.piles) if (p.st) { const d = hypot(p.x - x, p.z - z); if (d < 1.1 && abs(p.y - me.p.y) < 2.5) put(d * .7, { id: 'pull', p, label: `Pull the ${this.word(p)} out` }); }
    for (const q of horde.foes) if (q.st === 'dead' && q.t > .8) { const n = this.has(q); if (!n) continue; const d = hypot(q.x - x, q.z - z); if (d < 1.15) put(d * .5, { id: 'pins', q, label: n > 1 ? `Pull the ${n} arrows out` : 'Pull the arrow out' }); }
    if (!sim.can('chop')) for (const t of world.trees) if (!t.gone && abs(t.x - x) < 1.4) { const d = hypot(t.x - x, t.z - z) - t.c[2]; if (d < .7) put(d + .6, { id: 'twigs', t, label: 'Break off straight sticks' }); }
  }
  word(p) { const k = Object.keys(p.o)[0]; return ITEMS[k] ? ITEMS[k][0].toLowerCase() : 'arrow'; }
  // for the cursor (reach.js)
  list(add, far, id) {
    const { a } = this, { sim, horde, me, world } = a; for (const p of sim.s.piles) { const h = p.st && a.loot.heaps.get(p); if (h && !far(p.x, p.z) && abs(p.y - me.p.y) < 3) { const b = .28, c = cos(p.st[1]); add({ key: 'pull' + id(p), o: { id: 'pull', p }, n: `Pull the ${this.word(p)} out`, x: p.x - sin(p.st[0]) * b * c, y: p.y - sin(p.st[1]) * b, z: p.z - cos(p.st[0]) * b * c, w: .34, h: .34, d: .7, yaw: p.st[0], r: .5, show: () => [{ g: h.g }] }); } }
    for (const q of horde.foes) if (q.st === 'dead' && q.looted && q.t > .8 && !far(q.x, q.z) && this.has(q)) add({ key: 'pins' + id(q), o: { id: 'pins', q }, n: 'Pull the arrows out', x: q.x, y: q.g + .16, z: q.z, w: 1.3, h: .5, d: 1.3, r: .5, show: () => [{ skin: q.b.m }] });
    if (!sim.can('chop')) for (const t of world.trees) if (!t.gone && !far(t.x, t.z, 4)) add({ key: 'tree' + t.id, o: { id: 'twigs', t }, n: 'Break off straight sticks', x: t.x, y: t.y + 1.2 * t.s, z: t.z, w: .6, h: 2.2 * t.s, d: .6, r: .5, show: () => { const P = t.ch.props[t.k]; return P ? [{ geo: a.reach.of(t.k), at: a.reach.inst(t.ch, P, t.i) }] : []; } });
  }
  use(s) { if (s.id === 'pull') { this.pull(s.p); return 1; } if (s.id === 'pins') { this.unpin(s.q); return 1; } if (s.id === 'twigs') { this.twigs(s.t); return 1; } return 0; }
  // stand by it, take hold, and out it comes, or half of it
  grip(x, y, z, key, end, still) {
    const { a } = this, { me } = a, dx = x - me.p.x, dz = z - me.p.z, d = hypot(dx, dz), to = d > .05 ? atan2(dx, dz) : me.yaw, st = d > .75 || d < .3 ? [x - sin(to) * .5, z - cos(to) * .5, to + .4] : [me.p.x, me.p.z, to + .4]; a.go(st, () => a.claim(key, () => { a.carry.reach(x, y, z, 'R'); let got = 0; a.perform('lift', { off: () => a.net.drop(key), tick: () => { if (got || me.act.t < .42) return; got = 1; end(); }, end: () => { a.free(); a.draw(); a.save(); } }); }, 'Somebody is at it already.'), { near: d > .3 && d < .75 ? 1 : 0 });
  }
  // how likely it comes out in one piece
  snaps(k) { return random() < SHOTS[k].frail * (1 - .6 * this.a.sim.skill('bow')); }
  pull(p) { const { a } = this, { sim, snd, toast } = a; if (a.net.on && !p.id) a.net.look(1); this.grip(p.x, p.y, p.z, 'a|' + (p.id || 0), () => { const P = sim.s.piles, i = P.indexOf(p), k = Object.keys(p.o)[0]; if (i < 0 || !(p.o[k] > 0)) return toast('Somebody else has it already.', 1); if (!(p.o[k] -= 1)) { delete p.o[k]; P.splice(i, 1); } this.out(k, 1); }); }
  unpin(q) { const { a } = this; this.grip(q.x, q.g + .2, q.z, 'a|z' + q.id, () => { const b = this.quills(q); if (!b || !this.has(q)) return a.toast('Somebody else has them already.', 1); const L = { ...b.i }; let ok = 0, bad = 0; for (const k in L) { delete b.i[k]; const [g, s] = this.out(k, L[k], 1); ok += g; bad += s; } b.d = ''; a.toast(!ok ? bad > 1 ? 'All of them snapped.' : 'It snapped.' : `${ok} arrow${ok > 1 ? 's' : ''} in one piece${bad ? `, ${bad} snapped` : ''}.`, !ok); }); }
  out(k, n, quiet) { const { a } = this, { sim, snd, toast } = a; let ok = 0; for (let i = 0; i < n; i++) if (!this.snaps(k)) ok++; const bad = n - ok, w = ITEMS[k][0].toLowerCase(); if (ok) sim.keep(k, ok); snd.play(ok ? 'sling' : 'wood', .7); if (bad) snd.play('wood', .4); if (quiet) return [ok, bad]; toast(!bad ? n > 1 ? `${n} ${w}s, all in one piece.` : `The ${w} is in one piece.` : ok ? `${ok} ${w}${ok > 1 ? 's' : ''}. ${bad} snapped.` : n > 1 ? 'All of them snapped.' : 'It snapped.', !ok); }
  // a tree has only so many straight ones within reach
  twigs(t) { const { a } = this, { sim } = a, key = t.id + '|' + sim.s.day, n = this.picked.get(key) || 0; if (n > 1) return a.toast('Nothing straight is left within reach. Try another tree.', 1); const yaw = atan2(t.x - a.me.p.x, t.z - a.me.p.z), d = t.c[2] + .5; a.go([t.x - sin(yaw) * d, t.z - cos(yaw) * d, yaw], () => a.perform('drape', { dur: 3.4 / sim.rate('craft'), skill: 'craft', kind: 'work', bar: 'Breaking off sticks', end: () => { this.picked.set(key, n + 1); const m = 3 + (random() * 3 | 0); a.snd.play('wood', .6); a.horde.noise(t.x, t.z, 7, 0, 'a snapping branch'); a.free(); sim.keep('stick', m); a.toast(`${m} straight sticks.`); a.draw(); a.save(); } })); }

  // ---------- fire ----------
  // how much rain falls there, 0 to 1. Nothing under a roof
  rain(x, z, y) { const { weather, city } = this.a, n = weather.now; if (!(n?.rain > .03)) return 0; if (this.a.inside({ x, z }) || city.room(x, z, 0, y) || city.sheltered({ x, y, z })) return 0; return n.snow ? n.rain * .4 : n.rain; }
  // a small fire where a burning arrow came down. high: it hangs in a wall, and burns nobody
  blaze(x, y, z, high) { this.a.toss.burn(x, z, y, 0, { T: EMBER, R: SMALL, high: high ? 1 : 0, still: 1 }); }
  // one of the dead catches fire. from: whose doing, when it was a friend's
  ignite(q, t, from = 0) { if (q.st === 'dead' && q.t > 3) return; if (q.by) { if (q.by > 0 && !((q.litT || 0) > this.a.clock())) { q.litT = this.a.clock() + .8; this.a.net.send({ k: 'hit', z: q.id, o: { f: t } }); } } else if (from) q.litBy = from; else q.litBy = 0; if (this.rain(q.x, q.z, q.g) > .5) t *= .4; if (!(q.burn > 0)) this.a.snd.play('flare', clamp(1.1 - (q.d ?? 9) / 26)); q.burn = max(q.burn || 0, t); }
  burning(dt) {
    const { a } = this, { horde, fx, city, me } = a; let n = 0; for (const q of [...horde.foes]) { if (!(q.burn > 0)) continue; n++; q.burn -= dt * (1 + 5 * this.rain(q.x, q.z, q.g)); if (city.depth(q.x, q.z) > .35) q.burn = 0; if (q.burn <= 0) { q.burn = 0; continue; }
      const near = hypot(q.x - me.p.x, q.z - me.p.z); if (near < 45) { const low = LOW(q) || q.st === 'dead'; q.fl = (q.fl || 0) + dt * (n > 5 ? 14 : 42); while (q.fl > 1) { q.fl--; const g = random() * 6.3, r = low ? random() * .55 : .16; fx.flame(q.x + cos(g) * r, q.g + (low ? .10 : .35 + random() * 1.15), q.z + sin(g) * r, low ? .95 : 1); if (random() < .09) a.smoke.puff(q.x, q.g + (low ? .5 : 1.7), q.z, .1, .1, 1.6); } if (n === 1) { a.shops.flash(V.set(q.x, q.g + 1.1, q.z)); a.shops.light.intensity = 9 + random() * 6; } }
      if (q.by || q.st === 'dead') continue; q.hp -= 9 * dt; q.aware = max(q.aware, .1); if (q.hp <= 0) { horde.kill(q, undefined, q.litBy && a.net.who.has(q.litBy) ? q.litBy : 0); a.net.zT = 0; } }
  }

  // ---------- with the others ----------
  // true when the news was for here
  event(p, o) {
    const { a } = this, n = L => Array.isArray(L) && L.length === 3 && L.every(v => Number.isFinite(v) && abs(v) < 1e5) ? L : null; if (o.t === 'arrow') { const f = n(o.a), v = n(o.v); if (!SHOTS[o.k] || !f || !v || hypot(...v) > 90 || this.air.length > 60) return 1; const i = p.id + ':' + o.i, had = this.air.find(A => A.i === i); if (had) this.give(had); this.launch({ i, k: o.k, f, v, lit: o.l, fly: 1 }); a.near(f[0], f[2], 26, g => a.snd.play(/^bolt/.test(o.k) ? 'snap' : o.k === 'stone' ? 'flick' : o.k === 'spear' ? 'whoosh' : 'twang', g * .7)); return 1; }
    if (o.t === 'aend') { const A = this.air.find(A => A.i === p.id + ':' + o.i), e = n(o.e); if (A) this.give(A); if (e) a.near(e[0], e[2], 30, g => a.snd.play('thwack', g * .7)); return 1; }
    if (o.t === 'fire') { const e = n(o.e); if (e) a.toss.burn(e[0], e[2], e[1], 1, { T: clamp(+o.T || 0, 1, 30), R: clamp(+o.R || 0, .2, 3), high: o.h ? 1 : 0, still: o.q }); return 1; } return 0;
  }

  // ---------- what he holds ----------
  // a bow is in the left hand, and the next arrow in the right. The crossbow has two looks
  hands(R, L) {
    const { a } = this, { props, sim, me } = a; if (R === props.xbow) return [sim.item?.m > 0 ? props.xbow_ : R, L]; if (!R?.userData.left || a.arms.reach) return [R, L]; const k = this.kind(); return [me.rdy > .12 && this.nockT <= WEAPONS[sim.item.k].load * .5 && sim.n(k) > 0 && !(me.swing > 0) ? props['n_' + k] : null, R];
  }
  // the string follows the fingers, on him and on friends alike, for it is only a matter of where the hands are
  string(H) {
    const { L, R } = H.held, X = R?.userData.flex === 'xbow' ? R : null, B = L?.userData.flex ? L : R?.userData.flex && !X ? R : null; if (X) { if (X.userData.full) return; const o = X.children[0].children[0] || X.children[0], g = X.children[0]; g.updateWorldMatrix(true, false); H.rig.sock.L.updateWorldMatrix(true, false); V.setFromMatrixPosition(H.rig.sock.L.matrixWorld).applyMatrix4(N.copy(g.matrixWorld).invert()); const F = FLEX.xbow, on = abs(V.x) < .10 && V.y > .045 && V.y < .20 && V.z < F.rest + .03 && V.z > F.nut - .06; flexed(X, 'xbow', on ? clamp((F.rest - V.z) / (F.rest - F.nut)) : 0); return; }
    if (!B) return; const k = B.userData.flex, F = FLEX[k], g = B.children[0]; if (B !== L || !R?.userData.nock) return void flexed(B, k, 0); g.updateWorldMatrix(true, false); R.updateWorldMatrix(true, false); N.copy(g.matrixWorld).invert(); V.setFromMatrixPosition(R.matrixWorld).applyMatrix4(N); const s = R.getObjectByName('shaft'), on = abs(V.x) < .12 && abs(V.y) < .16 && V.z < -F.rest + .09 && V.z > -(F.rest + F.pull + .12);
    if (!on) { flexed(B, k, 0); s.position.set(0, 0, -.02); s.quaternion.identity(); return; } const n = flexed(B, k, clamp((-V.z - F.rest) / F.pull), V.set(V.x * .6, V.y * .6, min(V.z, -F.rest))); W3.set(k === 'bow' ? -.016 : 0, k === 'bow' ? .004 : .1, 0).sub(n).normalize(); M.compose(n, Q.setFromUnitVectors(Z1, W3), ONE).premultiply(g.matrixWorld).premultiply(N.copy(R.matrixWorld).invert()).decompose(s.position, s.quaternion, W3);
  }

  // ---------- each frame ----------
  update(dt) {
    const { a } = this, { hero, me } = a; if (!a.guns.W?.left || me.mode !== 'free') { this.live = 0; DRAW.d = 0; this.dots.visible = false; } this.string(hero); for (const A of [...this.air]) this.move(A, dt); this.quill(); this.burning(dt);
    // a burning arrow on the string
    const n = hero.held.R?.userData.nock; if ((n && SHOTS[n].fire || hero.held.R === a.props.xbow_ && SHOTS[this.kind()]?.fire) && me.rdy > .5 && (this.fxT -= dt) < 0) { this.fxT = .035; const s = n ? hero.held.R.getObjectByName('shaft') : hero.held.R; s.updateWorldMatrix(true, false); V.set(0, 0, n ? LONG - .05 : 0); if (!n) V.set(0, .02, .1); s.localToWorld(V); if (this.rain(V.x, V.z, V.y) < .25) a.fx.flame(V.x, V.y, V.z, .26); }
    // what an arrow stuck in may be gone since: a felled tree, a wall that came down
    if ((this.propT -= dt) < 0) { this.propT = 1.5; for (const p of a.sim.s.piles) if (p.st && /^[tp]$/.test(p.st[2]) && hypot(p.x - me.p.x, p.z - me.p.z) < 25 && (!a.net.on || a.net.first(p.x, p.z))) { const there = p.st[2] === 't' ? a.world.trees.some(t => !t.gone && hypot(t.x - p.x, t.z - p.z) < t.c[2] + .5) || !a.city.square(p.x, p.z)?.plan : a.base.near(p.x, p.z, .3) || a.world.dyn.some(b => b.s && p.x > b[0] - .3 && p.x < b[2] + .3 && p.z > b[1] - .3 && p.z < b[3] + .3); if (!there) { p.y = r2(a.city.floor(p.x, p.z, p.y)); p.st = [p.st[0], -1.1, 'g']; const h = a.loot.heaps.get(p); if (h) h.key = ''; } } }
  }
  reset() { for (const A of [...this.air]) this.give(A); for (const P of this.pins.values()) P.L.forEach(m => m.removeFromParent()); this.pins.clear(); this.drop(); this.picked.clear(); }
}
// what he has to be good at before he can make a thing, in words
export const wants = (sim, r) => { if (!r.know || Object.entries(r.know).some(([k, l]) => sim.skill(k) >= l)) return ''; return r.know; };
export { CRUDE, GRADES };
