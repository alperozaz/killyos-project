// What everybody leaves behind on the ground: footprints and tyre tracks in snow, sand and mud, dust and wet soles on hard floors, blood that is trodden about, rubber on the road.
// Nothing here is saved or sent. Each player's game draws them from the feet and wheels it sees, his own, his friends' and the dead's.
import { ride } from './rides.js';
import * as THREE from 'three';
import { LOOKS, SNOW, HOUR } from './season.js';
import { WET } from './paint.js';
import { body } from './cars.js';
const { sin, cos, min, max, abs, hypot, PI, atan2, exp, sqrt } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
// kinds of mark: colour at its deepest, how much its edges catch the light
const SN = 0, SAND = 1, MUD = 2, DUST = 3, DAMP = 4, BLOOD = 5, RUBBER = 6, DIRT = 7;
const TINT = [[.44, .54, .72], [.56, .51, .44], [.38, .34, .30], [.80, .78, .74], [.62, .63, .66], [.60, .13, .11], [.42, .42, .44], [.66, .56, .45]], EDGE = [1.7, 1.7, 1.6, .7, 0, 0, 0, 0];
// what the ground is, by its number in the plan (paint.js): 1 sand, 2 earth that is mud when wet and dusty when dry, 3 grass, soft only when wet
const EARTH = { 3: 1, 12: 2, 13: 2, 15: 2, 22: 2, 23: 2, 0: 3, 1: 3, 2: 3, 4: 3, 7: 3 };
const HARD = { 5: 1, 6: 1, 20: 1, 21: 1, 24: 1, 25: 1 };
// the pictures, side by side: a boot, the shuffling foot of the dead, a road tyre, a knobbly one, something dragged. Grey is level ground, black deepest, white thrown up
const COLS = 5, CW = 64, CH = 256;
function sheet() {
  const D = new Uint8Array(COLS * CW * CH * 4), sole = (x, y) => { const el = (cx, cy, rx, ry) => (hypot((x - cx) / rx, (y - cy) / ry) - 1) * min(rx, ry); return min(el(.001, -.094, .040, .045), el(.003, .054, .049, .084), el(.005, -.03, .037, .10) + .003); };
  const rim = d => .26 * exp(-(((d - .012) / .009) ** 2)), pit = d => ss(.005, -.007, d), H = [
    (x, y) => { const d = sole(x, y); return -pit(d) * (.80 + .20 * Math.sign(sin(y * 420 + abs(x) * 160))) * (d > -.007 ? 1 : .94) + rim(d); },
    (x, y) => { const d = sole(x, y), s = max(abs(x - .004) - .034, y - .02, -y - .17); return max(-1, -pit(d) * .85 - ss(.006, -.012, s) * .45) + rim(min(d, s + .004)); },
    // the tyres: x from -1 to 1 is half as wide again as the tyre, y runs round once
    (x, y) => { const a = abs(x), d = a - .64, g = min(abs(a - .22), abs(a)) < .035 ? .45 : 1, sipe = sin((y * 14 + a * 1.5) * 2 * PI) > .72 && a > .26 ? .55 : 1; return -ss(.05, -.05, d) * g * sipe + .30 * exp(-(((a - .80) / .09) ** 2)); },
    (x, y) => { const a = abs(x), row = (y * 9 + (a > .24 ? .5 : 0)) % 1, k = a < .20 ? ss(.62, .50, row) : a > .28 && a < .64 ? ss(.70, .56, row) : 0; return -ss(.05, -.05, a - .64) * (.35 + .65 * k) + .34 * exp(-(((a - .80) / .10) ** 2)); },
    (x, y) => { const a = abs(x + .06 * sin(y * 2 * PI) + .03 * sin(y * 14 * PI)); return -ss(.78, .45, a) * (.58 + .10 * sin(x * 17 + sin(y * 2 * PI) * .8) + .06 * sin(x * 41 + 2 * sin(y * 4 * PI + 1) * .4)) + .24 * exp(-(((a - .84) / .07) ** 2)); },
  ];
  for (let c = 0; c < COLS; c++) for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { const u = (i + .5) / CW * 2 - 1, v = (j + .5) / CH, h = c < 2 ? H[c](u * .085, (v - .5) * .36) : H[c](u, v), e = ss(1, .92, abs(u)) * (c < 2 ? ss(0, .03, v) * ss(1, .97, v) : 1), o = (j * COLS * CW + c * CW + i) * 4; D[o] = D[o + 1] = D[o + 2] = clamp(.5 + .5 * h * e) * 255; D[o + 3] = 255; }
  const t = new THREE.DataTexture(D, COLS * CW, CH); t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
// a ring of marks: the oldest makes room for the newest
class Ring {
  constructor(scene, mat, n) {
    this.n = n; this.i = 0; const g = this.g = new THREE.BufferGeometry(), I = new Uint32Array(n * 6), A = (k, s) => { const a = new THREE.BufferAttribute(new Float32Array(n * 4 * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }; for (let i = 0; i < n; i++) I.set([0, 1, 2, 0, 2, 3].map(k => k + i * 4), i * 6); g.setIndex(new THREE.BufferAttribute(I, 1)); this.P = A('position', 3); this.U = A('uv', 2); this.D = A('dir', 2); this.K = A('k', 3); g.setDrawRange(0, 0);
    const m = this.m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = -2; m.matrixAutoUpdate = false; scene.add(m);
  }
  // corners round the mark, how far through the picture each is, which way it points, and what it is
  put(c, uv, d, kind, born, s) { const i = this.i++ % this.n, o = i * 4; for (let k = 0; k < 4; k++) { this.P.setXYZ(o + k, c[k][0], c[k][1], c[k][2]); this.U.setXY(o + k, uv[k][0], uv[k][1]); this.D.setXY(o + k, d[0], d[1]); this.K.setXYZ(o + k, kind, born, s); } for (const a of [this.P, this.U, this.D, this.K]) { a.addUpdateRange(o * a.itemSize, 4 * a.itemSize); a.needsUpdate = true; } this.g.setDrawRange(0, min(this.i, this.n) * 6); }
}
const V = new THREE.Vector3(), V2 = new THREE.Vector3();
export class Tracks {
  constructor(a) {
    this.a = a; this.wear = new Array(8).fill(0); this.soles = new WeakMap(); this.wheels = new WeakMap(); this.last = null; const u = this.u = { tx: { value: sheet() }, W: { value: this.wear }, T: { value: TINT.map(c => new THREE.Vector3(...c)) }, E: { value: EDGE }, L: { value: new THREE.Vector3() }, me: { value: new THREE.Vector2() }, snow: LOOKS.snow };
    // the ground's own colour, times what is written here, times two: half is no change, less is darker, more is brighter
    const mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcColorFactor, vertexShader: 'attribute vec2 dir;attribute vec3 k;varying vec2 vU,vD;varying vec3 vK,vW;void main(){vU=uv;vD=dir;vK=k;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: `uniform sampler2D tx;uniform float W[8],E[8];uniform vec3 T[8],L;uniform vec2 me;varying vec2 vU,vD;varying vec3 vK,vW;\n${SNOW}
      void main(){float mir=step(9.5,vK.x);int k=int(vK.x-mir*10.+.5);float s=vK.z*(1.-smoothstep(.35,1.,W[k]-vK.y))*(1.-smoothstep(44.,60.,distance(vW.xz,me)));if(k==0)s*=snowOn(vW,1.,0.);if(s<.02)discard;
      vec2 e=vec2(${(1.4 / (COLS * CW)).toFixed(5)},${(1.4 / CH).toFixed(5)});float h=texture2D(tx,vU).r,gx=texture2D(tx,vU+vec2(e.x,0.)).r-texture2D(tx,vU-vec2(e.x,0.)).r,gy=texture2D(tx,vU+vec2(0.,e.y)).r-texture2D(tx,vU-vec2(0.,e.y)).r;
      vec2 g=vec2(vD.y,-vD.x)*gx*(1.-2.*mir)+vD*gy;float deep=clamp((.5-h)*2.,0.,1.),up=clamp((h-.5)*2.,0.,1.);vec3 c=mix(vec3(1.),T[k],deep*s)*(1.+(up*.18-dot(g,L.xy)*L.z)*E[k]*s);gl_FragColor=vec4(clamp(c,0.,1.9)*.5,.5);}` });
    const few = matchMedia('(pointer:coarse)').matches; this.feet = new Ring(a.scene, mat, few ? 700 : 1600); this.lines = new Ring(a.scene, mat, few ? 1500 : 4200);
  }
  // ---------- the ground ----------
  // what a foot or a wheel leaves here: [kind, how deep]. c: what still sticks to it from before
  ground(x, z, y, c, heavy) {
    const { a } = this, { city } = a; const lot = city.inLot(x, z), land = city.land(x, z), deck = abs(y - (lot ? 0 : land)) > .2; if (!deck && city.depth(x, z) > .03) { c.wet = 1; c.mud = c.red = 0; return null; } const roofed = lot ? a.inside({ x, y, z }) : !!city.room(x, z, 0, y), k = city.kind(x, z), sea = city.paint.sea.value, wet = WET.value;
    if (roofed) return this.carried(c, 1); if (LOOKS.snow.value > .10 && land > sea + .3) { c.snow = 1; c.wet = max(c.wet, .7); return [SN, deck ? .8 : HARD[k] ? .7 : 1]; } const e = deck || lot ? 0 : EARTH[k];
    // the last stretch before the water is smooth, wet sand: clear prints, gone with the next waves
    if (e === 1) { c.dust = 1; return land < sea + .35 ? [SAND, .95, .55] : [SAND, .85]; } if ((e === 2 || e === 3) && wet > (e === 2 ? .18 : .45)) { c.mud = 1; c.wet = max(c.wet, .6); return [MUD, (e === 2 ? .65 : .30) + .30 * wet + (heavy ? .12 : 0)]; } if (e === 2) { c.dust = 1; return [DUST, heavy ? .9 : .7]; } if (e === 3) return heavy ? [DUST, .45] : null; return this.carried(c, 0);
  }
  carried(c, dry) { if (c.red > .05) { c.red *= .80; return [BLOOD, min(1, c.red * 1.1)]; } if (c.mud > .06) { c.mud *= .87; return [DIRT, c.mud]; } if (c.wet > .06 && (dry || WET.value < .35)) { c.wet *= .87; return [DAMP, c.wet]; } return null; }
  high(x, z, y) { const { city } = this.a, h = city.inLot(x, z) ? 0 : city.land(x, z); return (abs(h - y) > .2 ? y : h) + .012; }
  // ---------- feet ----------
  // a print at (x, z), pointing (dx, dz). m: -1 for the right foot
  print(x, z, y, dx, dz, m, c, dead, size = 1) {
    const pool = this.a.fx.pools; if (pool) for (const p of pool) if (abs(p[1] - z) < p[2] * .42 && abs(p[0] - x) < p[2] * .42 && abs(p[3] - y) < .8) { c.red = 1; break; } const g = this.ground(x, z, y, c); if (!g) return; const [kind, s, old = 0] = g, W = .085 * size, L = .18 * size, col = dead ? 1 : 0, u0 = (col + .02) / COLS, u1 = (col + .98) / COLS, at = (a, b) => { const X = x + dz * a + dx * b, Z = z - dx * a + dz * b; return [X, this.high(X, Z, y), Z]; };
    const a = m < 0 ? u1 : u0, b = m < 0 ? u0 : u1; this.feet.put([at(-W, -L), at(W, -L), at(W, L), at(-W, L)], [[a, 0], [b, 0], [b, 1], [a, 1]], [dx, dz], kind + (m < 0 ? 10 : 0), this.wear[kind] - old, s); return kind;
  }
  // both feet of somebody with bones: a print where one stands still on the ground
  walk(o, rig, x, y, z, dt) {
    let F = this.soles.get(o); if (!F) { const b = n => rig.bones.find(q => q.name === n); this.soles.set(o, F = { rig, x, z, m: 1, c: { wet: 0, mud: 0, red: 0 }, f: ['L', 'R'].map((s, i) => ({ a: b('foot' + s), t: b('toe' + s), m: i ? -1 : 1, x: 1e9, z: 0, on: 0, px: 0, pz: 0 })) }); } if (F.rig !== rig) { this.soles.delete(o); return; }
    for (const f of F.f) { if (!f.a || !f.t) continue; V.setFromMatrixPosition(f.a.matrixWorld); V2.setFromMatrixPosition(f.t.matrixWorld); if (hypot(V.x - x, V.z - z) > 1.6) continue; const still = hypot(V.x - f.px, V.z - f.pz) < max(.004, dt * .9), low = V2.y - y < .075 && V.y - y < .17; f.px = V.x; f.pz = V.z; if (!low) { f.on = 0; continue; } if (!still || f.on && hypot(V.x - f.x, V.z - f.z) < .26) continue; const dx = V2.x - V.x, dz = V2.z - V.z, l = hypot(dx, dz) || 1; if (hypot(V.x - f.x, V.z - f.z) < .12) { f.on = 1; continue; } f.on = 1; f.x = V.x; f.z = V.z; F.x = x; F.z = z; F.m = f.m; this.print(V.x + dx / l * .06, V.z + dz / l * .06, y, dx / l, dz / l, f.m, F.c); }
    // at a handful of pictures a second a foot can come down and lift again unseen: then by the distance
    const dx = x - F.x, dz = z - F.z, d = hypot(dx, dz); if (d > 3.5) { F.x = x; F.z = z; } else if (d > ((o.v || 0) > 2.5 ? 2 : 1.1)) { F.x = x; F.z = z; F.m = -F.m; this.print(x + dz / d * .1 * F.m, z - dx / d * .1 * F.m, y, dx / d, dz / d, F.m, F.c); }
  }
  // the dead: by the distance they have come
  shuffle(q) { let F = this.soles.get(q); if (!F) this.soles.set(q, F = { x: q.x, z: q.z, m: 1, c: { wet: 0, mud: 0, red: .5 } }); const dx = q.x - F.x, dz = q.z - F.z, d = hypot(dx, dz), step = (q.v || 0) > 2 ? 1.05 : .55; if (q.crawl) { this.drag(q, q.x, q.z, q.g, .27, 4, 0, 1.6); F.x = q.x; F.z = q.z; return; } if (d < step) return; F.x = q.x; F.z = q.z; if (d > 2.5) return; F.m = -F.m; const s = sin(q.yaw), c = cos(q.yaw); this.print(q.x + c * .09 * F.m, q.z - s * .09 * F.m, q.g, s, c, F.m, F.c, 1); }
  // ---------- wheels, and whatever is dragged ----------
  // one line on the ground. o, i: whose, and which of his. w: how wide the picture lies, col: which one
  drag(o, x, z, y, w, col, i = 0, long = .5, skid = 0) {
    let A = this.wheels.get(o); if (!A) this.wheels.set(o, A = []); const T = A[i] ??= { x, z, l: null, d: 0, c: { wet: 0, mud: 0, red: 0 } }, dx = x - T.x, dz = z - T.z, d = hypot(dx, dz), seg = .26 + min(.6, (abs(o.v) || 0) * .022); if (d > 3.5) { T.x = x; T.z = z; T.l = null; return; } if (d < seg) return; const ux = dx / d, uz = dz / d, g = this.ground(x, z, y, T.c, 1) || (skid ? [RUBBER, .8] : null), edge = (X, Z) => [[X - uz * w, this.high(X - uz * w, Z + ux * w, y), Z + ux * w], [X + uz * w, this.high(X + uz * w, Z - ux * w, y), Z - ux * w]], now = edge(x, z), was = T.l && T.l[2] * ux + T.l[3] * uz > .3 ? T.l : [...edge(T.x, T.z), ux, uz];
    if (g) { const u0 = (col + .02) / COLS, u1 = (col + .98) / COLS, v0 = T.d / long, v1 = (T.d + d) / long; this.lines.put([was[0], was[1], now[1], now[0]], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], [ux, uz], g[0], this.wear[g[0]] - (g[2] || 0), g[1]); } T.d = (T.d + d) % (long * 64); T.x = x; T.z = z; T.l = [now[0], now[1], ux, uz];
  }
  bike(q, R) { const v = hypot(q.v, q.w || 0), P = this.a.bikeLocal, knobs = R.elec && R.plugs === 1; if (v < .12) return; if (R.four) { const skid = q.lk || q.hb || q.spin > .35 || abs(q.w || 0) > 1.2 ? 1 : 0; for (const s of [-1, 1]) { const [x, z] = P(s * .44, -.60, q); this.drag(q, x, z, q.y || 0, .15, 3, s > 0 ? 0 : 1, .6, skid); if (abs(q.steer || 0) > .05 || v < 3 || q.lk) { const [X, Z] = P(s * .44, .64, q); this.drag(q, X, Z, q.y || 0, .14, 3, s > 0 ? 2 : 3, .6, q.lk ? 1 : 0); } } return; } const skid = q.lk || q.hb || q.spin > .35 || abs(q.w || 0) > 1.2 ? 1 : 0, w = knobs ? .085 : .095, [x, z] = P(0, -.70, q); this.drag(q, x, z, q.y || 0, w, knobs ? 3 : 2, 0, .55, skid); if (abs(q.steer || 0) > .05 || v < 3) { const [X, Z] = P(0, .74, q); this.drag(q, X, Z, q.y || 0, w, knobs ? 3 : 2, 1, .55); } }
  car(c) { const v = hypot(c.v, c.w || 0); if (v < .12) return; const K = body(c.k), big = K.w > 1 ? .26 : .19, x = K.w - big / 2 - .012, skid = c.lk || c.hb || c.spin > .3 || abs(c.w || 0) > 1.3 ? 1 : 0, col = c.k === 'suv' || c.k === 'pickup' || c.k === 'truck' ? 3 : 2; for (const s of [-1, 1]) { const [X, Z] = this.a.cars.world(c, s * x, K.axle[1]); this.drag(c, X, Z, c.y || 0, big * .78, col, s > 0 ? 0 : 1, .75, skid); if (abs(c.steer || 0) > .06 || v < 2 || c.lk) { const [A, B] = this.a.cars.world(c, s * x, K.axle[0]); this.drag(c, A, B, c.y || 0, big * .78, col, s > 0 ? 2 : 3, .75, c.lk || abs(c.w || 0) > 1.3 ? 1 : 0); } } }
  // ---------- every frame ----------
  update(dt) {
    const { a, wear: W, u } = this, { me, net, sim, weather, world, city } = a; if (!a.playing || !city.square(me.p.x, me.p.z)?.plan) return; const H = sim.s.day * 24 + sim.s.min / 60, h = this.last === null ? 0 : clamp(H - this.last, 0, 24) * HOUR; this.last = H; const n = weather.now, rain = n.snow ? 0 : n.rain, wind = n.wind || 0;
    // how fast each kind of mark goes: 1 is all of it. Falling snow fills them, rain and wind smooth them, damp dries
    const R = [(n.snow ? n.rain / 70 : 0) + rain / 90 + 1 / 5400, 1 / (1500 / (.4 + wind * .15)) + rain / 160, 1 / 1800 + rain / 320, 1 / 900 + rain / 25 + wind / 6000, 1 / 60, 1 / 1200 + rain / 80, 1 / 5400 + rain / 1500, 1 / 1200 + rain / 70]; for (let i = 0; i < 8; i++) W[i] += h * R[i];
    const d = world.dir, l = d ? hypot(d.x, d.z) || 1 : 1; if (d) u.L.value.set(d.x / l, d.z / l, clamp((world.sun.intensity || 0) * .55, .15, 1.5) * (1 - .6 * (n.cloud || 0))); u.me.value.set(me.p.x, me.p.z); const near = q => hypot(q.x - me.p.x, q.z - me.p.z) < 52;
    if (me.mode === 'free' && me.lie > .6) this.drag(me, me.p.x, me.p.z, me.p.y, .27, 4, 0, 1.6); else if ((me.mode === 'free' || me.mode === 'goto') && !me.swim && !me.hop && !me.dead) this.walk(me, a.hero.rig, me.p.x, me.p.y, me.p.z, dt);
    for (const p of net.who?.values?.() || []) if (p.on && p.H && !p.dead && !p.card.seat && !p.card.bed && near(p)) this.walk(p, p.H.rig, p.x, p.y, p.z, dt);
    for (const q of a.horde.foes) if (q.st !== 'dead' && near(q)) this.shuffle(q);
    a.bs.forEach((q, i) => { if (near(q)) this.bike(q, ride(sim.s.bikes[i].model)); }); for (const c of a.drive.list) if (near(c)) this.car(c); a.roll.lines((o, x, z, y, w, col, i) => this.drag(o, x, z, y, w, col, i, .4));
  }
}
