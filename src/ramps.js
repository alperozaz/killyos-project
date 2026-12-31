// Things out in the world that throw a vehicle into the air: heaps of earth and sand, broken slabs of road, tipped trailers. And the numbers of the wooden ramp he can build himself.
// A ramp lies along v, its low end at -v: whoever drives the way it looks (a) takes off at the far end.
import * as THREE from 'three';
import { box, rod, turn, at, merge } from './geo.js';
import * as T from './tex.js';
const { sin, cos, abs, min, max, hypot, floor, round, PI } = Math, clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, ease = t => t * t * (3 - 2 * t);
// w: half its width, d: half its length, h: how high it throws from
const KIND = { mound: { w: 2.7, d: 4.4, h: 1.1 }, sand: { w: 3.1, d: 5, h: 1.0 }, slab: { w: 1.65, d: 2.7, h: 1.1, hard: 1 }, trailer: { w: 1.3, d: 3.6, h: 1.4, hard: 1 } };
// found by looking for a run-up of 18 m and 26 m to come down on, clear of everything
const SPOTS = [['slab', 300, 80.4, 270], ['slab', 852.6, -3822.27, 330], ['slab', -153.7, -330.85, 30], ['slab', -1303.8, 750.73, 330], ['slab', 1565.4, -3728.3, 251], ['slab', 1554.6, -4685.26, 19], ['slab', -610, -677.6, 270], ['slab', -846.95, -303.4, 120], ['trailer', 246.1, -876.8, 319], ['trailer', 958.5, -3410.53, 41], ['trailer', -1859.6, 890.4, 341], ['trailer', -956, 958.4, 101], ['trailer', -7.6, 275.33, 139], ['trailer', -385.5, 286.6, 139], ['trailer', -432.4, -3287.1, 221], ['sand', 206, -445, 0], ['mound', 263, -2044, 90], ['mound', 1622, -4634, 30], ['mound', -260, 1436, 90], ['mound', -1534, -7, 240], ['mound', 931, -3368, 210], ['mound', -256, 1766, 289], ['mound', 2444, -5411, 150], ['mound', 1610.6, -3741.4, 240], ['mound', 2298.1, -4675.9, 30], ['mound', -444, 1511, 120], ['mound', -1066, 934, 90], ['mound', -434, -2966, 101], ['mound', 478, 434, 180], ['mound', -632, -724, 240], ['mound', -750, -2629, 300], ['mound', 3009, -4501, 120], ['mound', -545, 900, 259], ['mound', 2145, -4966, 180], ['mound', -912, 896, 180], ['mound', 2309, -5536, 60]];
const heap = (K, u, v) => { const t = (v + K.d) / K.d * .93, f = v < -K.d || v > K.d ? 0 : t < 1 ? 1 - (1 - t) ** 1.15 : 1 - ease(clamp((v - .7) / (K.d - .7))), g = 1 - ease(clamp((abs(u) - K.w * .56) / (K.w * .44))); return K.h * f * g; };
export class Ramps {
  constructor(a) {
    this.a = a; a.city.ramps = this; this.near = []; this.t = 0; this.all = SPOTS.map(([k, x, z, d], i) => { const r = d * PI / 180, K = KIND[k]; return { k, K, x, z, a: r, s: sin(r), c: cos(r), i, R: hypot(K.w, K.d) + .8 }; });
  }
  at(q, u, v) { return [q.x + u * q.c + v * q.s, q.z - u * q.s + v * q.c]; }
  // the ground and what lies on it, or null. y: how high whoever asks is, for what he can also be under
  floor(x, z, y) {
    for (const q of this.near) { const p = x - q.x, r = z - q.z; if (p * p + r * r > q.R * q.R) continue; const { K } = q, u = p * q.c - r * q.s, v = p * q.s + r * q.c; if (abs(u) > K.w || abs(v) > K.d) continue; if (!K.hard) { const h = heap(K, u, v); return h > .005 ? this.a.city.land(x, z) + h : null; } const h = q.y0 + (q.y1 - q.y0) * (v + K.d) / (2 * K.d); return h <= y + .55 ? h : null; } return null;
  }
  // hard: boards or concrete underfoot here, not the ground
  hard(x, z, y) { for (const q of this.near) if (q.K.hard && abs(x - q.x) < q.R && abs(z - q.z) < q.R && this.floor(x, z, y) !== null) return 1; return 0; }
  // its far end, and the high half of its sides
  collide(p, r) {
    let hit = 0; const y = p.y ?? 0; for (const q of this.near) { const { K } = q; if (!K.hard) continue; const a = p.x - q.x, b = p.z - q.z; if (a * a + b * b > (q.R + r) ** 2) continue; let u = a * q.c - b * q.s, v = a * q.s + b * q.c; for (const [u0, v0, u1, v1, h] of [[-K.w, K.d - .16, K.w, K.d, .2], [-K.w, K.d * .1, -K.w + .08, K.d, .2], [K.w - .08, K.d * .1, K.w, K.d, .2]]) {
      if (y > q.y0 + (q.y1 - q.y0) * h || (u1 - u0 < 1 ? abs(u) < K.w - .05 : v < v0)) continue; const e = u - max(u0, min(u1, u)), f = v - max(v0, min(v1, v)), l = hypot(e, f); if (l > r) continue; if (l > 1e-6) { u += e / l * (r - l); v += f / l * (r - l); } else if (u1 - u0 > 1) v = v < (v0 + v1) / 2 ? v0 - r : v1 + r; else u = u < 0 ? u0 - r : u1 + r; hit = 1; }
      if (hit) [p.x, p.z] = this.at(q, u, v); } return hit;
  }
  update(dt) {
    if ((this.t -= dt) > 0) return; this.t = .5; const { a } = this, { x, z } = a.me.p, n = this.near.length; for (const q of this.all) { const d = hypot(q.x - x, q.z - z); if (!q.g && d < 125 && [-1, 1].every(e => a.city.square(...this.at(q, 0, e * (q.K.d + 1)))?.plan)) this.make(q); else if (q.g && d > 170) { q.g.traverse(o => o.geometry?.dispose()); q.g.removeFromParent(); q.g = null; } } this.near = this.all.filter(q => q.g); if (n !== this.near.length) a.city.rampVer = (a.city.rampVer || 0) + 1;
  }
  make(q) {
    const { a } = this, { city } = a, { K } = q, M = a.base.mats, g = q.g = new THREE.Group(), r = T.rng(q.i * 31 + 7), add = (m, l) => { const o = new THREE.Mesh(l.length > 1 ? merge(l) : l[0], m); o.castShadow = o.receiveShadow = true; g.add(o); }; const L = v => city.land(...this.at(q, 0, v)); q.y = L(0); q.y0 = L(-K.d) + .02; q.y1 = max(L(K.d), q.y0 - .3) + K.h; g.position.set(q.x, 0, q.z); g.rotation.y = q.a;
    if (!K.hard) {
      this.earth ??= (() => { const [c, x] = T.canvas(64), n = T.noise(64, 9, 77, 3), im = x.createImageData(64, 64); for (let i = 0; i < 4096; i++) { const v = 150 + n[i] * 100 + (i * 7919 % 13) * 2; im.data.set([v, v, v, 255], i * 4); } x.putImageData(im, 0, 0); return new THREE.MeshLambertMaterial({ map: T.toTex(c), vertexColors: true }); })();
      const X = 10, Z = 16, P = [], C = [], U = [], I = [], sand = q.k === 'sand', A = sand ? [.62, .50, .32] : [.17, .115, .07], B = sand ? [.60, .49, .31] : [.10, .11, .045]; for (let j = 0; j <= Z; j++) for (let i = 0; i <= X; i++) { const u = (i / X * 2 - 1) * (K.w + .25), v = (j / Z * 2 - 1) * (K.d + .25), h = heap(K, u, v), [wx, wz] = this.at(q, u, v), e = clamp(h / .35), k = .86 + r() * .28; P.push(u, city.land(wx, wz) + h - (1 - e) * .10 + (h > .15 ? (r() - .5) * .05 : 0), v); U.push(u * .45, v * .45); C.push(...A.map((c, n) => (B[n] + (c - B[n]) * e) * k)); }
      for (let j = 0; j < Z; j++) for (let i = 0; i < X; i++) { const k = j * (X + 1) + i; I.push(k, k + X + 1, k + 1, k + 1, k + X + 1, k + X + 2); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.setIndex(I); G.computeVertexNormals(); add(this.earth, [G]);
      if (!sand) { const S = []; for (let i = 0; i < 9; i++) { const u = (r() - .5) * 2 * K.w, v = (r() - .5) * 2 * K.d, [wx, wz] = this.at(q, u, v), s = .06 + r() * .13; S.push(at(new THREE.IcosahedronGeometry(s, 0), u, city.land(wx, wz) + (abs(u) < 1.4 ? -.4 : heap(K, u, v)), v, r() * 3, r() * 3, 0)); } add(M.slab, S); }
    } else {
      const dy = q.y1 - q.y0, l = hypot(dy, K.d * 2), t = Math.atan2(dy, K.d * 2), my = (q.y0 + q.y1) / 2, tilt = (geo, u, h, v) => at(geo, u, my + h * cos(t) + v * sin(t), v * cos(t) - h * sin(t), -t, 0, 0);
      if (q.k === 'slab') {
        // the edge of a road that has come up: concrete with the asphalt still on it, rods sticking out of the break, and rubble under it
        const S = [tilt(new THREE.BoxGeometry(K.w * 2, .20, l * .97), 0, -.16, -.05)], D = [tilt(new THREE.BoxGeometry(K.w * 2 - .06, .06, l * .95), 0, -.03, -.08)], R = [], Y = []; for (let i = 0; i < 4; i++) S.push(tilt(new THREE.BoxGeometry(.5 + r() * .4, .20, .3 + r() * .2), -1.3 + i * .85, -.17, l / 2 - .10)); for (let i = 0; i < 6; i++) { const u = -1.4 + i * .55 + r() * .1; R.push(rod([u, q.y1 - .16, K.d - .1], [u + (r() - .5) * .2, q.y1 - .05 + r() * .25, K.d + .22 + r() * .25], .012, .012, 5)); } Y.push(tilt(new THREE.BoxGeometry(.11, .012, l * .4), 0, .004, -l * .2), tilt(new THREE.BoxGeometry(.11, .012, l * .22), 0, .004, l * .26));
        for (let i = 0; i < 26; i++) { const u = (r() - .5) * 3.2, v = K.d - .1 - r() * 1.9, top = q.y0 + dy * (v + K.d) / (2 * K.d) - .35, s = .14 + r() * .28, y = q.y1 - K.h + r() * max(.05, top - q.y1 + K.h) - .05; S.push(at(new THREE.DodecahedronGeometry(s, 0), u, y, v, r() * 3, r() * 3, r() * 3)); } for (let i = 0; i < 7; i++) S.push(at(new THREE.DodecahedronGeometry(.07 + r() * .12, 0), (r() - .5) * 4.4, L(K.d + .4) + .04, K.d + r() * .9, r() * 3, r() * 3, 0)); add(M.slab, S); this.tar ??= new THREE.MeshPhongMaterial({ color: 0x3b3b3c, specular: 0x111111, shininess: 12 }); this.line ??= new THREE.MeshLambertMaterial({ color: 0xb9b6a8 }); add(this.tar, D); add(this.line, Y); add(M.rust, R);
      } else {
        // a flat trailer with its nose on the ground and its tail in the air, wheels under the back
        const S = [], W = [], D = []; for (let i = 0; i < 12; i++) W.push(tilt(new THREE.BoxGeometry(K.w * 2 - .1, .05, l / 12 - .015), 0, -.03 + (r() - .5) * .008, -l / 2 + (i + .5) * l / 12)); const uv = m => { const p = m.attributes.uv; for (let i = 0; i < p.count; i++) p.setXY(i, p.getX(i) * 1.2, (p.getY(i) + (r() * 8 | 0)) / 8); return m; }; W.forEach(uv);
        for (const u of [-.55, .55]) S.push(tilt(new THREE.BoxGeometry(.12, .22, l * .98), u, -.18, 0)); for (const u of [-K.w + .04, K.w - .04]) S.push(tilt(new THREE.BoxGeometry(.08, .16, l), u, -.07, 0)); S.push(tilt(new THREE.BoxGeometry(K.w * 2, .18, .10), 0, -.10, l / 2 - .05)); for (let i = 0; i < 4; i++) S.push(tilt(new THREE.BoxGeometry(K.w * 2 - .1, .10, .08), 0, -.14, -l * .36 + i * l * .24)); S.push(rod([-.5, q.y0 - .1, -K.d + .2], [0, q.y0 - .02, -K.d - 1.0], .045, .045, 6), rod([.5, q.y0 - .1, -K.d + .2], [0, q.y0 - .02, -K.d - 1.0], .045, .045, 6));
        const y = q.y1 - K.h; for (const v of [K.d * .30, K.d * .58]) { const Y = y + .46; D.push(rod([-1.05, Y, v], [1.05, Y, v], .05, .05, 6)); for (const u of [-1.02, 1.02]) { D.push(at(new THREE.CylinderGeometry(.46, .46, .24, 14), u, Y, v, 0, 0, PI / 2)); S.push(at(new THREE.CylinderGeometry(.22, .22, .26, 10), u, Y, v, 0, 0, PI / 2)); } } for (const u of [-.7, .7]) { S.push(rod([u, y, K.d - .35], [u, q.y1 - .15, K.d - .35], .05, .05, 6), at(new THREE.BoxGeometry(.26, .03, .26), u, y + .02, K.d - .35, 0, 0, 0)); } for (const u of [-1.05, 1.05]) S.push(tilt(new THREE.BoxGeometry(.18, .09, .03), u, -.12, l / 2 + .01)); add(M.plank, W); add(M.rust, S); add(M.dark, D);
      }
    } a.scene.add(g);
  }
}
