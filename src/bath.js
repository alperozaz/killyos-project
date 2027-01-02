// Washing: under a shower, in a tub or at a basin. In the first two he takes his clothes off and puts them back on dry, or stays in them and comes out soaked.
// A friend's water is drawn too: card.ba says where somebody is washing (wire).
import * as THREE from 'three';
import { aisle } from './goods.js';
import { ANIMS, hold, clamp, lerp, ss, k } from './anims.js';
const { random, sin, cos, PI, min, max, hypot } = Math, N = 260, SHOWER = 1, TUB = 2;
// ---------- how he does it ----------
// one round of scrubbing: n says what he is at, u how far along. Y, Z: how much lower and further forward his shoulders are than when he stands
const arm = (p, s, t, w, Y, Z) => { const m = s === 'L' ? 1 : -1, o = s === 'L' ? 'R' : 'L', g = .5 - .5 * cos(t * 4.2); hold(p, s, w, [m * .17, 1.24 + Y, .40 + Z], [-m * .2, -.05, 1], [m * .2, 1, 0], .2); hold(p, o, w, [m * lerp(.20, .165, g), lerp(1.38, 1.27, g) + Y, lerp(.17, .36, g) + Z], [m * .9, -.3, .35], [0, .4, .9], .55); p.spRY = m * .10 * w; p.hdRY = m * .28 * w; p.hdRX = .26; };
const hair = (p, t, w, Y, Z) => { const a = sin(t * 9) * .035, b = cos(t * 9) * .03; hold(p, 'R', w, [-.085 + a, 1.765 + Y, .02 + b + Z], [.72, .45, -.5], [.3, -.5, -.8], .35); hold(p, 'L', w, [.085 + a, 1.765 + Y, .02 - b + Z], [-.72, .45, -.5], [-.3, -.5, -.8], .35); p.eRx = .9; p.eLx = .9; p.eRy = p.eLy = .15; p.hdRX = .30 + .03 * sin(t * 9); p.hdRZ = .05 * sin(t * 2); p.spRX += .05; };
const chest = (p, t, w, Y, Z) => { const a = t * 4.6; hold(p, 'R', w, [-.03 + .09 * cos(a), 1.27 + .09 * sin(a) + Y, .185 + Z], [.93, .2, -.2], [.1, .9, .3], .15); hold(p, 'L', w, [.05 + .07 * cos(a + 2), 1.07 + .07 * sin(a + 2) + Y, .19 + Z], [-.93, .2, -.2], [-.1, .9, .3], .15); p.hdRX = .34; p.spRX += .03; };
const face = (p, t, w, Y, Z) => { const b = sin(t * 8) * .022; hold(p, 'R', w, [-.05, 1.60 + b + Y, .165 + Z], [.25, .95, .05], [-.6, 0, -.75], .15); hold(p, 'L', w, [.05, 1.60 - b + Y, .165 + Z], [-.25, .95, .05], [.6, 0, -.75], .15); p.hdRX = .12; p.eRy = p.eLy = -.8; };
const turn = (t, L) => { const T = L.reduce((s, q) => s + q[1], 0); let u = t % T; for (const [f, d] of L) { if (u < d) { return f(u); } u -= d; } };
Object.assign(ANIMS, {
  shower: { name: 'Shower', loop: 1, f: (p, t) => {
    p.fLx = .15; p.fRx = .15; p.fLw = p.fRw = .18; p.fLz = .02; p.fRz = -.02; p.kL = p.kR = .2; p.hipY = -.012; p.breath = sin(t * 1.9) * .025; p.hipRY = .07 * sin(t * .8); p.hipX = .014 * sin(t * .8); p.spRX = .05;
    turn(t, [[() => hair(p, t, 1, 0, 0), 3.4], [() => arm(p, 'L', t, 1, 0, 0), 2.2], [() => arm(p, 'R', t, 1, 0, 0), 2.2], [() => chest(p, t, 1, 0, 0), 2.6], [() => face(p, t, 1, 0, 0), 1.8]]);
  } },
  // from the bottom of the tub: legs out, knees up, the water to his waist
  bathe: { name: 'In the tub', loop: 1, f: (p, t) => {
    p.hipY = .125 - .975; p.hipRX = -.26; p.spRX = .24; p.hipZ = 0; p.breath = sin(t * 1.7) * .03; p.fLx = .11; p.fRx = .11; p.fLz = .66; p.fRz = .60; p.fLy = p.fRy = .105; p.fLp = p.fRp = -.35; p.kL = .18; p.kR = .2; const Y = -.865, Z = -.05;
    turn(t, [[u => { // a double handful over his head
      const h = k(u, 0, 0, .7, 0, 1.35, 1, 1.9, 1, 2.4, 0), d = k(u, 0, 0, .3, 1, .7, 1, 1.0, 0), y = lerp(.33 - .05 * d, 1.0, h), z = lerp(.44, .12, h); hold(p, 'R', 1, [-.075, y, z], [.5, .1 + .5 * h, .8 - .9 * h], [-.5, .5, .3], .55); hold(p, 'L', 1, [.075, y, z], [-.5, .1 + .5 * h, .8 - .9 * h], [.5, .5, .3], .55); p.hdRX = lerp(.30, .16, h); p.spRX += .12 * (1 - h); p.eRx = p.eLx = .8; p.eRy = p.eLy = -.4;
    }, 2.4], [() => hair(p, t, 1, Y, Z), 2.6], [() => arm(p, 'L', t, 1, Y, Z), 2.2], [() => arm(p, 'R', t, 1, Y, Z), 2.2], [() => chest(p, t, 1, Y, Z), 2.4], [u => { // down one shin
      const g = .5 - .5 * cos(u * 4); p.spRX += .30; p.hdRX = .2; hold(p, 'R', 1, [.06, lerp(.46, .24, g), lerp(.36, .56, g)], [.5, -.4, .75], [-.2, .9, .3], .5); hold(p, 'L', 1, [.19, lerp(.45, .23, g), lerp(.37, .57, g)], [-.35, -.4, .8], [.2, .9, .3], .5);
    }, 2.6]]);
  } },
  // at a basin: two handfuls in the face, then his neck and hands
  washup: { name: 'Wash at a basin', loop: 1, f: (p, t) => {
    p.fLx = .15; p.fRx = .15; p.fLz = .05; p.fRz = -.06; p.kL = p.kR = .2; p.breath = sin(t * 1.7) * .02; p.hipZ = -.07; p.hipRX = .18; p.spRX = .42; p.hdRX = .15; const u = t % 4.2, h = k(u, 0, 0, .5, 0, .95, 1, 1.9, 1, 2.3, 0), r = ss(2.3, 2.5, u) * (1 - ss(4, 4.2, u)), a = sin(t * 9) * .03, y = lerp(.97, 1.46, h), z = lerp(.43, .37, h) + .01 * r;
    hold(p, 'R', 1, [-.045 + a * r, y + h * a * .7, z + a * r * .6], [lerp(.5, .25, h), lerp(-.1, .95, h), lerp(.8, .05, h)], [-.5, .5, .3], .4); hold(p, 'L', 1, [.045 - a * r, y - h * a * .7, z - a * r * .6], [lerp(-.5, -.25, h), lerp(-.1, .95, h), lerp(.8, .05, h)], [.5, .5, .3], .4); p.eRy = p.eLy = -.6;
  } },
  // over his head first, then the trousers
  undress: { name: 'Undress', dur: 2.8, f: (p, t) => {
    p.fLx = .15; p.fRx = .15; p.fLz = .03; p.fRz = -.04; p.kL = p.kR = .2; const u = k(t, 0, 0, .35, 0, 1.15, 1, 1.45, 0), d = k(t, 1.4, 0, 1.75, .2, 2.4, 1, 2.8, .1), x = .10 + .10 * u; p.hdRX = .2 - .1 * u; p.spRX = .06 + .75 * d; p.hipRX = .25 * d; p.hipZ = -.10 * d; p.hipY = -.10 * d; p.fLy = .098 + .10 * k(t, 1.9, 0, 2.15, 1, 2.4, 0);
    const y = t < 1.45 ? lerp(1.0, 1.92, u) : lerp(.97, .42, d), z = t < 1.45 ? .19 - .05 * u + .12 * sin(PI * u) : lerp(.14, .30, d); hold(p, 'R', 1, [-x, y, z], [.3, lerp(-.6, .8, u), .6], [.3, .3, .9], .9); hold(p, 'L', 1, [x, y, z], [-.3, lerp(-.6, .8, u), .6], [-.3, .3, .9], .9);
  } },
  // over the rim, one leg after the other
  stepin: { name: 'Step over', dur: 1.3, f: (p, t) => {
    const u = clamp(t / 1.3), l = sin(PI * clamp(u / .5)), r = sin(PI * clamp((u - .45) / .5)); p.fLx = .14; p.fRx = .14; p.kL = p.kR = .25; p.fLy = .098 + .42 * l; p.fLz = .06 + .28 * l; p.fRy = .098 + .40 * r; p.fRz = -.05 + .22 * r; p.spRX = .16; p.hdRX = .35; p.hipRZ = .05 * (r - l); hold(p, 'L', 1, [.42, 1.15, .18], [.6, -.5, .5], [0, .5, .8], .3); hold(p, 'R', 1, [-.40, 1.12, .12], [-.6, -.5, .5], [0, .5, .8], .3);
  } },
});
export class Bath {
  constructor(a) {
    Object.assign(this, { a, wire: 0, D: Array.from({ length: N }, () => ({ l: 0 })), i: 0, hiss: 0, heap: null, pools: new Map(), t: 0 }); this.P = new Float32Array(N * 6).fill(-400); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3));
    this.mesh = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xe4f2fa, transparent: true, opacity: .7, depthWrite: false })); this.mesh.frustumCulled = false; this.mesh.visible = false; a.scene.add(this.mesh); this.mat = new THREE.MeshLambertMaterial({ color: 0x8fb3b8, transparent: true, opacity: .62, depthWrite: false });
  }
  // what the menu says about it: [name, what it does, what stands against it]
  offers(s, f, water, add) {
    const { a } = this, T = aisle(f).t, n = T === 'tub' ? 6 : 4, no = water < n ? 'Not enough water' : '', soap = a.sim.n('soap') ? ', with soap' : '', h = a.sim.s.wounds.some(q => !q.clean) ? '. Cleans his wounds' : '', g = 'Wash';
    add('Undress and wash', () => this.start(s, f, 1), { sub: `${n} cups${soap}${h}. His clothes stay dry`, no: no || a.rooms.wary(), g }); add('Wash with clothes on', () => this.start(s, f, 0), { sub: `${n} cups${soap}${h}. They come out soaked, and he is cold until they dry`, no, g });
  }
  start(s, f, bare) {
    const { a } = this, { rooms, sim, me } = a, T = aisle(f).t, tub = T === 'tub', n = tub ? 6 : 4; if (rooms.water(s) < n) return a.toast('Not enough water in the tank.', 1); if (a.carry.lug) a.carry.drop();
    const F = rooms.frame(s, f), y = s.y, [x, z] = tub ? F.at(-F.w / 2 + .50, 0) : F.at(0, .01), yaw = tub ? F.yaw + PI / 2 : F.yaw, [cx, cz] = F.at(0, 0), dy = tub ? .14 : .125, at = [tub ? TUB : SHOWER, cx, y, cz, F.yaw, F.w, F.d].map(v => Math.round(v * 100) / 100);
    a.go(rooms.face(s, f), () => {
      const out = [me.p.x, me.p.z, me.yaw], look = a.look(), soft = a.undressed(look), half = { ...soft, legs: look.legs, legsCol: look.legsCol, shoes: look.shoes, shoesCol: look.shoesCol }; let over = 0;
      // whatever ends it, he stands beside it again in his own clothes
      const off = () => { if (over) return; over = 1; this.wire = 0; this.pile(null); me.bared = null; a.hero.wear(a.look()); if (!me.dead && hypot(me.p.x - out[0], me.p.z - out[1]) < 2.5) { me.p.x = out[0]; me.p.z = out[1]; } }, wear = l => { if (me.bared === l) return; me.bared = l; a.hero.wear(l || a.look()); a.snd.play('strap', .5); }, o = { off, out, kind: 'work', hush: 1 };
      const slide = (A, B, from, to) => u => { const e = ss(.1, .9, u); me.p.x = lerp(A[0], B[0], e); me.p.z = lerp(A[1], B[1], e); const d = Math.atan2(sin(B[2] - A[2]), cos(B[2] - A[2])); me.yaw = A[2] + d * e; if (a.eyes.on) a.view.yaw = a.view.goal = me.yaw + PI; me.act.dy = lerp(from, to, e) + sin(PI * e) * (tub ? .12 : .03); };
      const dress = end => a.perform('undress', { ...o, bar: 'Getting dressed', tick: u => { if (u > .45 && me.bared === soft) wear(half); if (u > .9 && me.bared) { wear(null); this.pile(null); } }, end }), wash = () => {
        this.wire = at; let m0 = me.mud || 0, sc = 0; if (tub) a.snd.play('slosh'); a.perform(tub ? 'bathe' : 'shower', { ...o, dy, dur: tub ? 14.4 : 12.2, bar: tub ? 'A cold bath' : 'A cold shower', tick: u => {
          me.mud = m0 * (1 - u); if (!bare) sim.soak(min(1, u * 3)); if (!tub) me.yaw = yaw + .9 * sin(u * 9); const w = me.act.t % 14.4; if (tub) { const q = w < .5 ? 1 : w > 1.3 && w < 1.9 ? 2 : 0; if (q && q !== sc) { a.snd.play(q === 1 ? 'slosh' : 'glug', .6); if (q === 2) a.fx.burst('water', me.p.x + sin(me.yaw) * .1, y + 1.1, me.p.z + cos(me.yaw) * .1, sin(me.yaw) * .3, cos(me.yaw) * .3, 16, .5); } sc = q; }
        }, end: () => { this.done(s, tub, bare, n); this.wire = tub ? this.wire : 0; a.perform('stepin', { ...o, dy, tick: slide([x, z, yaw], [out[0], out[1], out[2]], dy, 0), end: () => { this.wire = 0; const fin = () => { a.free(); a.draw(); a.save(); }; bare ? dress(fin) : fin(); } }); } });
      }, into = () => a.perform('stepin', { ...o, tick: slide(out, [x, z, yaw], 0, dy), end: wash });
      if (tub) { this.wire = at; a.snd.play('slosh'); } if (!bare) return into(); this.pile(look, out);
      a.perform('undress', { ...o, bar: 'Undressing', tick: u => { if (u > .42 && !me.bared) wear(half); if (u > .88 && me.bared === half) wear(soft); }, end: into });
    });
  }
  done(s, tub, bare, n) {
    const { a } = this, { sim, rooms, me } = a, S = sim.s, soap = sim.n('soap') > 0; rooms.spend(s, n); me.mud = 0; sim.add('stress', -.22 * (soap ? 1.3 : 1) * (bare ? 1 : .5)); sim.add('sad', -.14 * (soap ? 1.6 : 1) * (bare ? 1 : .5)); if (soap && random() < .1) sim.take({ soap: 1 }); S.heat = max(0, (S.heat || 0) - .5); if (!bare) { sim.soak(1); S.chill = min(1, (S.chill || 0) + .12); }
    let w = 0; for (const q of S.wounds) if (!q.clean) { q.germs = max(0, q.germs - .16 * (soap ? 2.2 : 1)); w = 1; } a.toast(bare ? w ? 'Ice cold, and worth it. His wounds are washed out too.' : 'Ice cold, and worth it. His clothes are still dry.' : 'Clean, and soaked to the skin. He had better get dry.');
  }
  // his clothes, folded on the floor beside him
  pile(l, at) {
    if (this.heap) { this.heap.removeFromParent(); this.heap.traverse(m => { m.geometry?.dispose(); m.material?.dispose(); }); this.heap = null; } if (!l) return; const { a } = this, g = this.heap = new THREE.Group(), c = [0x3c4658, 0x5a5148, 0x8c8578].map(v => new THREE.Color(v)), B = (w, h, d, x, y, z, col, r = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: col })); m.position.set(x, y, z); m.rotation.y = r; m.castShadow = m.receiveShadow = true; g.add(m); };
    if (l.legs !== 'none') B(.32, .045, .26, 0, .023, 0, c[0]); if (l.top !== 'none') B(.33, .06, .27, .01, .075, .01, c[1], .1); if (l.shirt !== 'none') B(.28, .03, .24, 0, .12, 0, c[2], -.07); if (l.shoes !== 'none') for (const e of [0, .12]) B(.09, .08, .25, .24 + e, .04, .02, 0x2c2622, .06 + e); g.position.set(at[0] - sin(at[2]) * .12 + cos(at[2]) * .38, a.me.p.y, at[1] - cos(at[2]) * .12 - sin(at[2]) * .38); g.rotation.y = at[2]; a.scene.add(g);
  }
  // ---------- the water ----------
  update(dt) {
    const { a } = this, { me, net, snd } = a, L = this.wire ? [['', this.wire]] : []; this.t += dt; for (const p of net.mates || []) { const q = p.card.ba; if (p.on && Array.isArray(q) && q.length === 7 && q.every(Number.isFinite) && hypot(q[1] - me.p.x, q[3] - me.p.z) < 30) L.push([p.id, q]); } for (const q of a.bandits.list) if (q.act > 11 && q.shown) { const w = a.household.water(q); if (w) L.push(['q' + q.id, w]); } if (!L.length && !this.pools.size && !this.mesh.visible) return; const seen = new Set();
    for (const [id, [kind, x, y, z, yaw, w, d]] of L) {
      const c = cos(yaw), s = sin(yaw), at = (u, v) => [x + c * u + s * v, z - s * u + c * v]; if (kind === TUB) { seen.add(id); let q = this.pools.get(id); if (!q) { q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 8, 4).rotateX(-PI / 2), this.mat); q.renderOrder = 2; a.scene.add(q); this.pools.set(id, q); q.scale.set(min(2, w) - .16, 1, min(1.2, d) - .16); q.position.set(x, y + .16, z); q.rotation.y = yaw; } q.position.y = min(y + .40, q.position.y + dt * .16); const A = q.geometry.attributes.position; for (let i = 0; i < A.count; i++) A.setY(i, .008 * sin(this.t * 5 + A.getX(i) * 9 + A.getZ(i) * 7)); A.needsUpdate = true; q.geometry.computeVertexNormals(); continue; }
      for (let n = dt * 420; n > random(); n--) { const o = this.D[this.i++ % N], r = random() * .08, b = random() * 6.3, [X, Z] = at(r * cos(b), -d / 2 + .35 + r * sin(b)), q = random() ** .5 * .75, v = q * sin(b), e = q * cos(b); Object.assign(o, { l: 1, x: X, y: y + 2.0, z: Z, vx: s * v + c * e, vz: c * v - s * e, v: 2.2, f: y + .13, b: [x, z, y + .125] }); }
      if ((this.hiss -= dt) < 0) { this.hiss = .22; const k0 = 1 - hypot(x - me.p.x, z - me.p.z) / 12; if (k0 > 0) { snd.k = k0; snd.put({ x, z, y: y + 1, amb: 1 }, () => snd.n(2600 + random() * 500, .5, .022, .55, 'bandpass', 2300)); snd.k = 1; } }
    }
    for (const [id, q] of this.pools) if (!seen.has(id)) { q.position.y -= dt * .25; const y0 = q.userData.y ??= q.position.y; if (y0 - q.position.y > .2) { q.removeFromParent(); q.geometry.dispose(); this.pools.delete(id); } }
    let any = 0; this.D.forEach((o, i) => { const P = this.P, j = i * 6; if (!o.l) return; any = 1; o.v = min(7, o.v + 9.8 * dt); o.x += o.vx * dt; o.z += o.vz * dt; o.y -= o.v * dt; { const r = hypot(o.x - o.b[0], o.z - o.b[1]), h = o.y - o.b[2]; if (h < 1.74 && r < (h > 1.5 ? .10 : h > .8 ? .20 : .07)) { if (random() < .3) o.f = o.y; else { o.v *= .3; const q = .3 / max(.05, r); o.vx = (o.x - o.b[0]) * q; o.vz = (o.z - o.b[1]) * q; } } } if (o.y <= o.f) { o.l = 0; P[j + 1] = P[j + 4] = -400; if (random() < .05) a.fx.burst('water', o.x, o.f + .04, o.z, 0, 0, 1, .25); return; } P[j] = o.x; P[j + 2] = o.z; P[j + 3] = o.x - o.vx * .04; P[j + 5] = o.z - o.vz * .04; P[j + 1] = o.y; P[j + 4] = o.y + .05 + o.v * .034; }); this.mesh.visible = !!any; if (any) this.mesh.geometry.attributes.position.needsUpdate = true;
  }
}
