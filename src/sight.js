// What he can see from where he stands. Every wall that stops a look is a line on the plan, with gaps at windows and doorways. The same lines settle who
// notices whom, keep the dead he has no sight of out of the picture, and throw shadows from his eyes: whatever lies in one goes dark on screen.
import * as THREE from 'three';
import { DEN } from './facade.js';
import { BUILD } from './build.js';
import { G } from './world.js';
import { toWorld as global, wallAt, outOf, upAt, root, toLocal, roomAt } from './inside.js';
const { abs, min, max, hypot, sin, cos, exp, random } = Math, damp = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt)), HN = 33, SIZE = 512, WIN = [['winL', G.x0 - .09, -1.45, -.15], ['winR', G.x1 + .09, -1.75, -.45]];
export class Sight {
  constructor(app) {
    this.a = app; this.S = []; this.key = ''; this.at = [1e9, 1e9, 0]; this.on = 0; this.inn = 0; this.k = 0; this.wait = 0; const o = { depthBuffer: false, generateMipmaps: false };
    this.rt = new THREE.WebGLRenderTarget(SIZE, SIZE, { ...o, samples: 4 }); this.u = { h: { value: new THREE.Vector2() }, c: { value: new THREE.Vector3(0, 0, .02) } };
    // red: a line and the same line a thousand times as far from the eye (points at infinity are dropped by some drivers). green: the floors of rooms
    const mat = (pos, col) => new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: `uniform vec2 h;uniform vec3 c;void main(){gl_Position=${pos};}`, fragmentShader: `void main(){gl_FragColor=${col};}` }), at = 'vec4((position.xy-c.xy)*c.z,0.,1.)';
    this.scene = new THREE.Scene(); [this.geo, this.rooms] = [[`vec4((position.z>.5?h+(position.xy-h)*1000.-c.xy:position.xy-c.xy)*c.z,0.,1.)`, 'vec4(1.,0.,0.,1.)'], [at, 'vec4(0.,1.,0.,1.)']].map(([p, k]) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), mat(p, k)); m.frustumCulled = false; this.scene.add(m); return m.geometry; }); this.cam = new THREE.Camera();
    this.H = new Uint16Array(HN * HN); this.lie = new THREE.DataTexture(this.H, HN, HN, THREE.RedFormat, THREE.HalfFloatType); this.lie.magFilter = this.lie.minFilter = THREE.LinearFilter; this.lieAt = new THREE.Vector4(0, 0, 1, 1e9);
  }
  // ---------- the walls ----------
  gather(x, z, R) {
    const { city, world, shops: { in: inn }, eyes } = this.a, mine = inn && root(inn), S = this.S = [], F = [], add = (a, b, c, d) => { S.push(a, b, c, d); };
    for (const c of city.around(x, z, R)) for (const b of c.blds) {
      const q = b.b, { X, Z, p: P } = b, n = P.length; if (b.t === 10 || q[0] + X > x + R || q[2] + X < x - R || q[1] + Z > z + R || q[3] + Z < z - R) continue; // of the building he is in only the floor he is on counts
      const shops = b.shops.filter(s => s.open && s.rects).map(s => s === mine ? inn : s), H0 = shops.flatMap(s => this.gaps(s));
      for (let i = 0; i < n; i += 2) {
        const j = (i + 2) % n, ax = P[i] + X, az = P[i + 1] + Z, dx = P[j] + X - ax, dz = P[j + 1] + Z - az, l = hypot(dx, dz); if (l < .02) continue; const ux = dx / l, uz = dz / l, H = [];
        // windows and doors that let a look through
        for (const [x, z, w, nx, nz] of H0) { const sx = x - ax, sz = z - az, t = sx * ux + sz * uz; if (t > 0 && t < l && abs(sz * ux - sx * uz) < .5 && nx * -uz + nz * ux > .8) H.push([max(0, t - w), min(l, t + w)]); }
        if (!H.length) { add(ax, az, ax + dx, az + dz); continue; } H.sort((a, b) => a[0] - b[0]); let d = 0; for (const [a, e] of [...H, [l, l]]) { if (a - d > .02) add(ax + ux * d, az + uz * d, ax + ux * a, az + uz * a); d = max(d, e); }
      }
      for (const s of shops) {
        for (const r of s.rects) F.push([global(s, r.u0, r.v0), global(s, r.u0, r.v1), global(s, r.u1, r.v1), global(s, r.u1, r.v0)]); const d = hypot(s.mx - x, s.mz - z) - s.mr; if (d > 38) continue; const line = (a, c, lo, hi) => add(...(a === 'u' ? [...global(s, lo, c), ...global(s, hi, c)] : [...global(s, c, lo), ...global(s, c, hi)]));
        // walls under the same roof as somebody else's, and those between the rooms when he is close enough to look in
        if (b.shops.length > 1 && !s.base) for (const W of s.faces) { const H = (s.see || []).filter(([, , G]) => G ? G.a === W.a && G.o === W.o && abs(G.c - W.c) < .06 : W.n === 3 && abs(W.c) < .05).sort((p, q) => p[0] - q[0]); let e = W.lo; for (const [p, q] of [...H, [W.hi, W.hi]]) { if (min(p, W.hi) - e > .02) line(W.a, W.c, e, min(p, W.hi)); e = max(e, q); } }
        if (d < 16 || s === inn) for (const p of s.part) p.w > p.d ? line('u', p.v, p.u - p.w / 2, p.u + p.w / 2) : line('v', p.u, p.v - p.d / 2, p.v + p.d / 2);
      }
    }
    // a palisade is higher than anybody's eyes
    for (const c of city.around(x, z, R)) for (const w of c.walls) if (w.t === 10 && w.b[0] + c.X < x + R && w.b[2] + c.X > x - R && w.b[1] + c.Z < z + R && w.b[3] + c.Z > z - R) for (let i = 0; i + 3 < w.p.length; i += 2) add(w.p[i] + c.X, w.p[i + 1] + c.Z, w.p[i + 2] + c.X, w.p[i + 3] + c.Z);
    // the garage: a window lets a look through until its third board is up, the doorway until the shutter is down
    const x0 = G.x0 - .09, x1 = G.x1 + .09, z0 = G.z0 - .09, z1 = G.z1 + .09, B = this.a.sim.s.boards; F.push([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]); add(x0, z0, x1, z0); add(x0, z1, G.door[0], z1); add(G.door[1], z1, x1, z1); for (const [id, X, a, b] of WIN) if (B[id] > 2) add(X, z0, X, z1); else { add(X, z0, X, a); add(X, b, X, z1); }
    for (const b of world.dyn) { const s = b.s; if (!s || !(s.t === 'shutter' || BUILD[s.t]?.sight || BUILD[s.t]?.lv[s.lv - 1]?.sight)) continue; const [a, c, d, e] = b, m = .04; if (d - a > e - c) add(a - m, (c + e) / 2, d + m, (c + e) / 2); else add((a + d) / 2, c - m, (a + d) / 2, e + m); }
    for (const w of this.a.base.field.walls(x, z, R, this.a.me.p.y)) add(...w);
    const quads = (g, L) => { const P = new Float32Array(L.length * 12), I = new Uint32Array(L.length * 6); L.forEach((q, i) => { const o = i * 4; P.set(q, i * 12); I.set([o, o + 1, o + 2, o, o + 2, o + 3], i * 6); }); g.dispose(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); };
    quads(this.geo, Array.from({ length: S.length / 4 }, (_, i) => { const [a, b, c, d] = S.slice(i * 4, i * 4 + 4); return [a, b, 0, c, d, 0, c, d, 1, a, b, 1]; })); quads(this.rooms, F.map(q => q.flatMap(p => [...p, 0])));
  }
  // where a look gets through the outer walls of a place: [x, z of the middle, half as wide, the way that wall looks out]
  gaps(s) { const L = s.see || []; if (s.gapsOf !== L) { s.gapsOf = L; s.gapsL = L.map(([a, b, G]) => { const p = { F: G }, A = outOf(s, p); return [...wallAt(s, p, (a + b) / 2, -(G?.ins || 0)), (b - a) / 2, sin(A), cos(A)]; }); } return s.gapsL; }
  // how far a straight look gets along (dx, dz): 1 when nothing stands in between
  ray(x, z, dx, dz) { const S = this.S; let best = 1; for (let i = 0; i < S.length; i += 4) { const ax = S[i] - x, az = S[i + 1] - z, bx = S[i + 2] - x, bz = S[i + 3] - z; if ((dx * az - dz * ax > 0) === (dx * bz - dz * bx > 0)) continue; const ex = bx - ax, ez = bz - az, t = (ax * ez - az * ex) / (dx * ez - dz * ex); if (t > 0 && t < best) best = t; } return best; }
  sees(x0, z0, x1, z1) { return this.ray(x0, z0, x1 - x0, z1 - z0) >= 1; }
  // is this on another floor than he is? Nothing of that is drawn: not what stands or lies there, not who is there. It goes by the floors of the building he is in,
  // and by floors somebody has built, over his head or under his feet
  off(x, y, z) {
    const { me, eyes, city, base, clock } = this.a; if (eyes.on) return false; const p = me.p, t = clock(); let L = this.lev; if (!L || L.t !== t || L.x !== p.x || L.z !== p.z || L.py !== p.y) { const r = city.room(p.x, p.z, .05, p.y), f = base.field; L = this.lev = { t, x: p.x, z: p.z, py: p.y, r, y: r ? r.y : p.y, over: f.n ? f.cover(p) : null, on: f.n ? f.floor(p.x, p.z, p.y + .3) : null }; }
    const d = y - L.y; if (d < 2.1 && d > -1.3) return false;
    if (L.r) { const q = city.room(x, z, .3, y + .3) || city.room(x, z, .6); if (q && root(q) === root(L.r) && (q !== L.r || q.y < y - 2.1)) return true; }
    if (!base.field.n || hypot(x - p.x, z - p.z) > 30) return false; if (d > 0) return !!L.over && (base.field.floor(x, z, y + .2) ?? -1e9) > p.y + 1.7; return L.on !== null && (base.field.floor(x, z, p.y + .3) ?? -1e9) > y + 1.5;
  }
  // is any of this body in view? a moment's memory, so nobody flickers at a corner
  spots(q, dt) {
    const { me, eyes, city } = this.a; if (eyes.on || !this.S.length || me.wheels && !city.room(q.x, q.z, 0, q.g)) return true;
    if ((q.eyeT = (q.eyeT || 0) - dt) <= 0) { q.eyeT = .07 + random() * .05; const A = city.room(q.x, q.z, .05, q.g), B = city.room(me.p.x, me.p.z, .05, me.p.y); if (A !== B && (A?.base || B?.base || A && B && root(A) === root(B)) && (!A || !B || root(A) !== root(B) || abs(q.g - me.p.y) > 2)) return (q.inView = (q.inView || 0) - dt) > 0; const { x, z } = me.p, dx = q.x - x, dz = q.z - z, l = hypot(dx, dz) || 1, a = -dz / l * .26, b = dx / l * .26; if (this.sees(x, z, q.x, q.z) || this.sees(x, z, q.x + a, q.z + b) || this.sees(x, z, q.x - a, q.z - b)) q.inView = .4; } return (q.inView = (q.inView || 0) - dt) > 0;
  }
  // ---------- each frame ----------
  // want: whether what is out of sight should be dark. home: he is in the garage. room: the shop he is in
  update(dt, { want, home, room }) {
    const { me, city, base, view, eyes, sim } = this.a, { x, z } = me.p, B = sim.s.boards, D = DEN.den.value, R = DEN.denR.value, Q = DEN.denQ.value, pit = view.pitch, inn = home || room ? 1 : 0;
    this.on = eyes.on ? 0 : damp(this.on, want ? 1 : 0, 6, dt); if (this.on < .01) this.on = 0; this.inn = damp(this.inn, inn, 7, dt); this.k = eyes.on ? 0 : damp(this.k, inn && want ? 1 : 0, inn ? 9 : 14, dt); if (this.k < .02) this.k = 0;
    if (home) { D.set((G.x0 + G.x1) / 2, G.z1, 0, 1); R.set((G.x1 - G.x0) / 2, G.z1 - G.z0, 0, 0); Q.set(-R.x, R.x, 0, R.y); } else if (room) { D.set(...global(room, 0, 0), sin(room.a), cos(room.a)); R.set(room.w / 2, room.d, room.y, 0); const r = roomAt(room, ...toLocal(room, x, z)) || this.lastR; if (r) { this.lastR = r; Q.set(r.u0, r.u1, r.v0, r.v1); } } R.w = this.k; DEN.denV.value.set(sin(view.yaw), cos(view.yaw)).multiplyScalar(cos(pit) / sin(pit));
    const key = `${room?.id} ${base.ver} ${base.field.n ? Math.floor(me.p.y / 1.2) : 0} ${B.winL > 2} ${B.winR > 2} ${sim.s.born}`; this.wait -= dt; if (key !== this.key || hypot(x - this.at[0], z - this.at[1]) > 6 || this.at[2] !== city.ver && this.wait <= 0) { this.key = key; this.at = [x, z, city.ver]; this.wait = .25; this.gather(x, z, 74); }
  }
  // shadows from his eyes, straight down on the plan. cam: the camera the picture is taken with
  draw(r, cam) {
    const { me, view, city } = this.a, w = max(abs(cam.left), abs(cam.right)), h = max(abs(cam.top), abs(cam.bottom)) / sin(view.pitch), half = min(68, hypot(w, h) + 2), { c } = view, L = this.lieAt; this.u.h.value.set(me.p.x, me.p.z); this.u.c.value.set(c.x, c.z, 1 / half);
    if (hypot(c.x - L.x, c.z - L.y) > half * .2 || half > L.w || half < L.w * .5 || this.lieV !== city.ver) { this.lieV = city.ver; const s = half * 1.35, st = s * 2 / (HN - 1); L.set(c.x, c.z, 1 / s, half * 1.1); for (let j = 0; j < HN; j++) for (let i = 0; i < HN; i++) { const X = c.x - s + i * st, Z = c.z - s + j * st; this.H[j * HN + i] = THREE.DataUtils.toHalfFloat(city.inLot(X, Z) ? 0 : city.land(X, Z)); } this.lie.needsUpdate = true; }
    r.setRenderTarget(this.rt); r.render(this.scene, this.cam);
  }
}
