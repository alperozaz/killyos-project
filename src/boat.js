// A small wooden rowing boat, kept at the pier in Kilyos: getting in and out, the oars, how she carries her way and where she runs aground.
import * as THREE from 'three';
import { SOLE } from './swim.js';
const { sin, cos, min, max, abs, hypot, atan2, sign, PI } = Math, lerp = (a, b, t) => a + (b - a) * t, damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt)), ss = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, wrap = a => atan2(sin(a), cos(a));
const LEN = [-1.62, 1.78], SEAT = .30, FLOOR = .085, IN = .56, OUT = 1.62, DRAUGHT = .17;
// half her beam, her keel and her gunwale at a point along her
const beam = z => z > .05 ? .67 * (1 - ((z - .05) / 1.76) ** 2.5) : lerp(.50, .67, ss(LEN[0], .05, z)), keel = z => -.15 + .42 * ss(1.0, 1.85, z) ** 1.4, top = z => .38 + .05 * (z / 1.6) ** 2 + (z > 0 ? .09 * (z / 1.7) ** 2 : 0);
const V = (x, y, z) => new THREE.Vector3(x, y, z), X1 = V(1, 0, 0), q = new THREE.Quaternion(), v = V(), v2 = V();
function hull() {
  const P = [], C = [], I = [], col = s => new THREE.Color(s).toArray(), white = col('#ddd8c8'), blue = col('#2d6f86'), red = col('#7c2f22'), wood = [col('#8a6238'), col('#7a5430'), col('#96703f')], n = 14, m = 6, at = (z, s, k) => [beam(z) * s ** .52 * k, lerp(keel(z), top(z), s ** 1.55) + (1 - k) * .4 * (1 - s), z];
  const face = (a, b, c, d, u) => { const o = P.length / 3; P.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) C.push(...u); I.push(o, o + 1, o + 2, o, o + 2, o + 3); }, box = (x, y, z, w, h, d, u) => { const e = (i, j, k) => [x + i * w / 2, y + j * h / 2, z + k * d / 2]; face(e(-1, 1, 1), e(1, 1, 1), e(1, 1, -1), e(-1, 1, -1), u); face(e(-1, -1, 1), e(1, -1, 1), e(1, 1, 1), e(-1, 1, 1), u); face(e(1, -1, -1), e(-1, -1, -1), e(-1, 1, -1), e(1, 1, -1), u); face(e(1, -1, 1), e(1, -1, -1), e(1, 1, -1), e(1, 1, 1), u); face(e(-1, -1, -1), e(-1, -1, 1), e(-1, 1, 1), e(-1, 1, -1), u); face(e(-1, -1, -1), e(1, -1, -1), e(1, -1, 1), e(-1, -1, 1), u); };
  const Z = i => lerp(LEN[0], LEN[1], i / n), side = (sg, k, j, i) => { const p = at(Z(i), j / m, k); return [p[0] * sg, p[1], p[2]]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) for (const g of [1, -1]) {
    // each plank overlaps the one below it a little, as clinker does
    const lap = p => [p[0] * 1.018 + g * .004, p[1], p[2]], a = side(g, 1, j, i), b = side(g, 1, j, i + 1), c = side(g, 1, j + 1, i + 1), d = side(g, 1, j + 1, i), u = j < 2 ? red : j === m - 1 ? blue : white; g > 0 ? face(lap(b), lap(a), d, c, u) : face(lap(a), lap(b), c, d, u); const e = side(g, .95, j, i), f = side(g, .95, j, i + 1), h = side(g, .95, j + 1, i + 1), l = side(g, .95, j + 1, i), w = wood[(j + (g > 0)) % 3]; g > 0 ? face(e, f, h, l, w) : face(f, e, l, h, w);
    if (j === m - 1) { const o = p => [p[0] * 1.045, p[1] + .022, p[2]], r = p => [p[0], p[1] + .022, p[2]]; g > 0 ? face(o(d), r(l), r(h), o(c), blue) : face(r(l), o(d), o(c), r(h), blue); g > 0 ? face(d, o(d), o(c), c, blue) : face(o(d), d, c, o(c), blue); g > 0 ? face(r(l), l, h, r(h), wood[2]) : face(l, r(l), r(h), h, wood[2]); }
  }
  // transom, stem, floor, thwarts
  for (let j = 0; j < m; j++) { const a = side(1, 1, j, 0), b = side(-1, 1, j, 0), c = side(-1, 1, j + 1, 0), d = side(1, 1, j + 1, 0); face(b, a, d, c, j < 2 ? red : white); const s = p => [p[0] * .95, p[1], p[2] + .035]; face(s(a), s(b), s(c), s(d), wood[0]); } box(0, top(LEN[0]) + .012, LEN[0] + .015, beam(LEN[0]) * 2 + .03, .03, .06, blue); box(0, .33, LEN[1] - .02, .055, .52, .06, blue);
  for (let k = -3; k <= 3; k++) { const w = .115, x = k * .125, z1 = 1.32 - abs(k) * .20, z0 = LEN[0] + .1; box(x, FLOOR - .012, (z0 + z1) / 2, w, .024, z1 - z0, wood[(k + 3) % 3]); } for (const [z, w] of [[-1.38, .36], [0, .26], [.98, .22]]) { const b = beam(z) * 1.86; box(0, SEAT - .02, z, b, .04, w, wood[2]); box(0, SEAT - .11, z, .05, .16, w * .7, wood[1]); }
  const steel = col('#5b6063'); for (const g of [1, -1]) for (const z of [-.30, .30]) { const x = g * (beam(z) + .008), y = top(z); box(x, y + .035, z, .07, .03, .12, wood[1]); for (const e of [-.035, .035]) box(x, y + .085, z + e, .016, .075, .014, steel); } box(0, top(1.6) + .05, 1.6, .03, .06, .03, steel);
  return mesh(P, C, I);
}
function oar() { const P = [], C = [], I = [], wood = new THREE.Color('#a9854f').toArray(), tip = new THREE.Color('#d9d3c0').toArray(), dark = new THREE.Color('#2b2622').toArray(), tube = (x0, x1, r0, r1, u) => { const o = P.length / 3, n = 6; for (let i = 0; i <= n; i++) { const a = i / n * PI * 2; P.push(x0, cos(a) * r0, sin(a) * r0, x1, cos(a) * r1, sin(a) * r1); C.push(...u, ...u); if (i < n) I.push(o + i * 2, o + i * 2 + 1, o + i * 2 + 2, o + i * 2 + 1, o + i * 2 + 3, o + i * 2 + 2); } }; tube(-IN - .10, -IN + .10, .017, .019, dark); tube(-IN + .10, 1.10, .025, .019, wood); tube(-.07, .07, .031, .031, dark);
  const B = [[1.05, .02], [1.18, .062], [OUT, .075]]; for (let i = 0; i < 2; i++) for (const g of [1, -1]) { const o = P.length / 3, [a, h] = B[i], [b, k] = B[i + 1], z = g * .008; P.push(a, -h, z, b, -k, z, b, k, z, a, h, z); for (let j = 0; j < 4; j++) C.push(...(i ? tip : wood)); g > 0 ? I.push(o, o + 1, o + 2, o, o + 2, o + 3) : I.push(o, o + 2, o + 1, o, o + 3, o + 2); } return mesh(P, C, I); }
let mat = null; const mesh = (P, C, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const f = g.toNonIndexed(); f.computeVertexNormals(); const m = new THREE.Mesh(f, mat ??= new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x222018, shininess: 18, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; return m; };
export class Boat {
  constructor(a, scene) { this.a = a; this.g = new THREE.Group(); this.g.rotation.order = 'YXZ'; this.g.add(hull()); this.oars = [1, -1].map(() => { const p = new THREE.Group(), m = oar(); p.add(m); p.m = m; this.g.add(p); return p; }); scene.add(this.g); this.t = 0; this.v = 0; this.turn = 0; this.u = 0; this.amt = 0; this.ship = 1; this.lean = 0; this.grips = [[.1, .5, .3], [-.1, .5, .3]]; this.tilt = [0, 0]; }
  get s() { return this.a.sim.s.boat; }
  // what the first-person view needs to know of her, as if she were a motorcycle
  get saddle() { return { x: this.s[0], z: this.s[1], yaw: this.s[2], v: this.v, lean: 0, tip: 0 }; }
  get on() { return this.a.me.mode === 'row'; }
  get yaw() { return this.s[2]; }
  // the way he faces from the thwart: the stern, as rowers do. Through his own eyes he pushes the oars and sees where he is going
  get face() { return this.a.eyes.on ? 1 : -1; }
  level(x = this.s[0], z = this.s[1]) { const W = this.a.city.water; W.shape(x, z); return W.lv === W.lv ? W.lv : null; }
  // the least water under her, and whether it is a pier that is in the way
  under(x, z, a) { let d = 9; const s = sin(a), c = cos(a), W = this.a.city.water; for (const [u, w] of [[0, 1.62], [.45, .9], [-.45, .9], [.62, 0], [-.62, 0], [.45, -1.45], [-.45, -1.45]]) d = min(d, W.depth(x + c * u + s * w, z - s * u + c * w)); return d; }
  near() { const { me } = this.a, s = this.s, dx = me.p.x - s[0], dz = me.p.z - s[1], f = dx * sin(s[2]) + dz * cos(s[2]), l = dx * cos(s[2]) - dz * sin(s[2]); return hypot(max(0, abs(f) - 1.6), max(0, abs(l) - .6)); }
  spot() { const { me } = this.a; if (!this.s || this.guest || me.mode !== 'free' || abs(me.p.y - this.g.position.y) > 1.6) return null; const d = this.near(); return d < 1.15 ? { id: 'boat', x: this.s[0], z: this.s[1], d: d * .8 + .15, label: 'Get in the boat' } : null; }
  enter(quick) { const { me, hero, carry, toast, arms, snd, coarse } = this.a; if (carry.lug) carry.drop(); if (me.weapon) arms.stowAway(); me.swing = 0; me.sneak = 0; me.from = [me.p.clone(), me.yaw]; me.mode = 'row'; me.act = null; me.rb = quick ? 1 : 0; me.swim = 0; this.v = 0; this.u = .6; hero.setRiding?.(false); snd.play('wood', .8); if (!quick) toast(coarse ? 'Stick up and down to row, sideways to turn. Use to get out.' : 'W and S to row, A and D to turn, Shift to pull hard, F to get out.'); }
  // out onto the pier if it is alongside, else where he can stand, else into the water
  leave() {
    const { me, city, snd, hero, save, anim } = this.a, W = city.water, [x, z] = this.s, L = this.level() ?? W.sea; let best = null; for (let i = 0; i < 24; i++) for (const r of [1.1, 1.5, 1.95, 2.35]) { const a = i * PI / 12, px = x + sin(a) * r, pz = z + cos(a) * r, f = abs(sin(a) * r * sin(this.yaw) + cos(a) * r * cos(this.yaw)), l = abs(sin(a) * r * cos(this.yaw) - cos(a) * r * sin(this.yaw)); if (f < 1.75 && l < .85) continue; const h = W.deck(px, pz), d = W.depth(px, pz), c = r + (h !== null ? 0 : d < .9 ? 3 + d : 8); if ((h !== null ? h - L < 1.4 : 1) && (!best || c < best[0]) && !city.solid(px, pz, .3)) best = [c, px, pz, h, d]; }
    if (!best) return; const [, px, pz, h, d] = best; me.p.set(px, h ?? (d > 1.2 ? L - SOLE : city.floor(px, pz)), pz); me.yaw = atan2(px - x, pz - z); me.v = 0; me.mode = 'free'; me.act = null; me.sw = d > 1.2 && h === null ? 1 : 0; this.v = 0; this.a.net.drop('boat'); if (h === null) { snd.play('plunge', d > 1 ? .8 : .4); this.a.swim.splash(px, pz, d > 1 ? 1 : .5, 14); } else snd.play('wood', .7); save();
  }
  // ix turns her, iy pulls her along
  row(dt, ix, iy) {
    const { me, sim, snd, keys, horde, world, city, swim } = this.a, s = this.s, N = sim.s.needs, L = sim.skill('row'), hard = (keys.ShiftLeft || keys.ShiftRight) && N.exertion < .85, want = min(1, hypot(ix, iy)); me.rb = min(1, me.rb + dt / .55); this.amt = damp(this.amt, want > .05 ? 1 : 0, 6, dt);
    const rate = (hard ? .72 : .5) * (1 - N.exertion * .25), was = this.u; if (this.amt > .05) this.u = (this.u + dt * rate * (.35 + .65 * this.amt)) % 1; const drive = this.u < .45 ? sin(this.u / .45 * PI) : 0; if (this.u < was) { snd.play('oar', .8); } if (was < .06 && this.u >= .06 && this.amt > .3) { snd.play('paddle', .55); for (const g of [1, -1]) { const p = this.blade(g); swim.ring(p[0], p[1], .7, .5); } horde.noise(s[0], s[1], hard ? 9 : 5, 0, 'oars'); }
    this.go = iy; this.st = ix; this.v += (iy * drive * (hard ? 5.2 : 3.5) * (1 + .4 * L) - this.v * (abs(this.v) * .30 + .42)) * dt; this.turn += (-ix * drive * 3.6 - this.turn * 1.5) * dt; sim.exert(dt * (want > .05 ? (hard ? .016 : .002) * (1 - .5 * L) : -.02)); if (want > .3) sim.did('row', dt * (hard ? 1.5 : 1));
    const a = s[2] + (this.turn - ix * 0) * dt, old = this.under(...s), n = max(1, Math.ceil(abs(this.v) * dt / .12)); if (this.under(s[0], s[1], a) >= min(DRAUGHT, old - 1e-4)) s[2] = wrap(a); else this.turn *= -.25;
    for (let i = 0; i < n; i++) { const p = { x: s[0] + sin(s[2]) * this.v * dt / n, z: s[1] + cos(s[2]) * this.v * dt / n, y: this.g.position.y }; city.edged = 0; world.collide(p, .6, null, 0, 99); if (city.edged) { if (!(this.edgeT > this.t)) { this.edgeT = this.t + 9; this.a.toast('The current turns you back. It is too far out for a boat this size.'); } this.v *= .6; }
      if (this.under(p.x, p.z, s[2]) >= min(DRAUGHT, this.under(...s) - 1e-4)) { s[0] = p.x; s[1] = p.z; } else { if (abs(this.v) > .35) { snd.play('thud', min(1, abs(this.v) * .5)); this.lean = .05 * sign(this.v); if (!(this.agT > this.t)) { this.agT = this.t + 6; if (city.water.deck(p.x + sin(s[2]) * 1.7 * sign(this.v), p.z + cos(s[2]) * 1.7 * sign(this.v)) === null) this.a.toast('She is touching the bottom.'); } } this.v *= -.15; break; } }
    if (abs(this.v) > .7 && (this.wake = (this.wake || 0) + dt * abs(this.v)) > 1.1) { this.wake = 0; swim.ring(s[0] - sin(s[2]) * 1.5 * sign(this.v), s[1] - cos(s[2]) * 1.5 * sign(this.v), .9, .3); }
    const H = this.level(); me.p.set(s[0], (H ?? me.p.y + .35) - .35, s[1]); me.yaw = s[2]; me.v = 0;
  }
  blade(g) { const p = this.oars[g > 0 ? 0 : 1]; p.updateWorldMatrix(true, false); v.set(OUT - .15, 0, 0).applyMatrix4(p.matrixWorld); return [v.x, v.z]; }
  update(dt) {
    this.t += dt; const { me } = this.a, s = this.s; if (!s) { this.g.visible = false; return; } const far = hypot(s[0] - me.p.x, s[1] - me.p.z); this.g.visible = far < 170; if (far > 170) return; const { g, t, guest: O } = this, L = this.level(), on = this.on || !!O?.in, sea = L !== null && abs(L - this.a.city.water.sea) < .01 ? 1 : .35, dry = this.under(...s) < .10;
    g.position.set(s[0], (L ?? this.a.city.floor(s[0], s[1]) + .12) + (dry ? .02 : sin(t * 1.3) * .014 * sea), s[1]); this.lean = damp(this.lean, 0, 2.5, dt); const load = on ? 0 : 0; g.rotation.set(sin(t * .9 + 1) * .010 * sea + this.lean - (on ? this.v * .008 : 0), s[2], sin(t * 1.17) * .022 * sea + (on ? this.turn * .05 : 0) + load);
    // somebody else at the oars
    if (O) { this.u = O.u; this.turn = O.turn; this.v = O.v; this.go = O.go; this.st = O.st; this.amt = O.amt; }
    // the oars: caught, drawn, feathered and swung back, or laid along the thwarts
    this.ship = damp(this.ship, on && (O || me.rb > .5) ? 0 : 1, 5, dt); const u = this.u, F = O ? O.face : this.face, A = this.amt, iy = this.go || 0, ix = this.st || 0, rest = 1 - A; this.reach = 0;
    [1, -1].forEach((m, i) => { // m: his left or right hand
      const p = this.oars[i], side = m * F, pw = iy - ix * side * (abs(iy) < .2 ? 1 : .7), dir = (pw < -.05 ? -1 : 1) * F * -1, k = min(1, max(.15, abs(pw))) * A, sweep = u < .45 ? lerp(1, -1, ss(0, .45, u)) : lerp(-1, 1, ss(.52, .96, u)), wet = u < .45 ? ss(0, .05, u) * (1 - ss(.40, .45, u)) : 0;
      // th: how far the hand is from the chest, seen from the thwart
      const th = lerp(.10, sweep * dir * .58 * k, A), ph = lerp(.10, lerp(.13, .335, wet), A), z = .30, x = beam(z) + .01, y = top(z) + .10, d = v.set(m * cos(th) * cos(ph), -sin(ph), -sin(th) * cos(ph)); this.grips[i] = [m * x - d.x * IN, y - d.y * IN, z - d.z * IN]; this.reach += th / 1.16;
      const D = v2.set(d.x * F, d.y, d.z * F).normalize(); q.setFromUnitVectors(X1, D); p.position.set(m * x * F, y, z * F); if (this.ship > .001) { p.position.lerp(v.set(side * .24, SEAT + .035, -.42), this.ship); q.slerp(new THREE.Quaternion().setFromUnitVectors(X1, v.set(0, .0, 1)), this.ship); } p.quaternion.copy(q); p.m.rotation.x = (1 - wet) * A * 1.25 * (1 - this.ship) + this.ship * 1.5;
    }); this.lp = damp(this.lp || 0, this.reach, 14, dt);
  }
  // for the hero's pose, and where he sits
  get pose() { return { seat: SEAT, floor: FLOOR, grips: this.grips, lean: this.lp || 0, t: this.t }; }
  place(H, from) { const { me } = this.a; this.g.updateWorldMatrix(true, false); this.g.matrixWorld.decompose(v, q, v2); if (this.face < 0) q.multiply(new THREE.Quaternion(0, 1, 0, 0)); const w = ss(0, 1, me.rb); if (w < 1) { const y = v.y; H.position.lerpVectors(from[0], v, w); H.position.y = lerp(from[0].y, y, w) + sin(w * PI) * .3; H.quaternion.setFromAxisAngle(V(0, 1, 0), from[1]).slerp(q, w); } else { H.position.copy(v); H.quaternion.copy(q); } }
}
