// Small modelling kit: every hard-surface object is assembled from these.
import * as THREE from 'three';
export const v3 = a => a.isVector3 ? a : new THREE.Vector3(...a);
// one dial for the whole game's polygon budget
export const LOD = .5; const q_ = (n, lo) => Math.max(Math.min(n, lo), Math.round(n * LOD));
const Y = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
export const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(M.compose(new THREE.Vector3(x, y, z), q.setFromEuler(new THREE.Euler(rx, ry, rz)), one));
export function rod(a, b, r, r2 = r, n = 10) { a = v3(a); b = v3(b); const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r2, r, d.length(), q_(n, 6)); return g.applyMatrix4(M.compose(a.clone().add(b).multiplyScalar(.5), q.setFromUnitVectors(Y, d.normalize()), one)); }
export const pipe = (pts, r, n = 24, m = 8, tension = .5) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(v3), false, 'catmullrom', tension), q_(n, 6), r, q_(m, 5));
export const box = (w, h, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => at(new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz);
// box with its long edges knocked off, so it catches light like a casting
export function rbox(w, h, d, r, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  if (r < .005) return box(w, h, d, x, y, z, rx, ry, rz); const a = w / 2, b = h / 2, s = new THREE.Shape([[-a + r, -b], [a - r, -b], [a, -b + r], [a, b - r], [a - r, b], [-a + r, b], [-a, b - r], [-a, -b + r]].map(p => new THREE.Vector2(...p)));
  const k = Math.min(r * .6, d * .3), g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * k, bevelEnabled: true, bevelThickness: k, bevelSize: k, bevelOffset: -k, bevelSegments: 1, curveSegments: 1 }); g.translate(0, 0, -d / 2 + k); return at(g, x, y, z, rx, ry, rz);
}
// profile [radius, x] spun around the X axis
export function turn(prof, x = 0, y = 0, z = 0, n = 28, arc = Math.PI * 2, start = 0) { const g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(Math.max(p[0], .0001), p[1])), q_(n, 6), start, arc); g.rotateZ(-Math.PI / 2); return g.translate(x, y, z); }
export const ball = (r, x, y, z, n = 12) => new THREE.SphereGeometry(r, q_(n, 6), q_(n * .7 | 0, 4)).translate(x, y, z);
export const ring = (R, r, x, y, z, n = 28, m = 8) => new THREE.TorusGeometry(R, r, q_(m, 4), q_(n, 8)).rotateY(Math.PI / 2).translate(x, y, z);
// skin through superellipse sections along z: [z, halfWidth, bottom, top, power, cx]
// the cross-sections a loft really uses once its guide sections are smoothed
export function stations(sec, sub = 4) {
  sub = q_(sub, 1); const S = []; for (let i = 0; i < sec.length - 1; i++) for (let j = 0; j < sub; j++) { const a = sec[Math.max(i - 1, 0)], b = sec[i], c = sec[i + 1], d = sec[Math.min(i + 2, sec.length - 1)], u = j / sub; S.push(b.map((v, k) => .5 * (2 * v + (c[k] - a[k]) * u + (2 * a[k] - 5 * v + 4 * c[k] - d[k]) * u * u + (3 * v - a[k] - 3 * c[k] + d[k]) * u ** 3))); }
  S.push(sec[sec.length - 1]); return S;
}
export function loft(sec, n = 28, sub = 4) {
  n = q_(n, 8); n += n & 1; const S = stations(sec, sub);
  const P = [], U = [], I = [], z0 = S[0][0], z1 = S[S.length - 1][0];
  S.forEach(([z, w, b, t, e = 2.4, cx = 0]) => { for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), f = 2 / e; P.push(cx + w * Math.sign(s) * Math.abs(s) ** f, (b + t) / 2 + (t - b) / 2 * Math.sign(c) * Math.abs(c) ** f, z); U.push(i / n, (z - z0) / (z1 - z0)); } });
  const N = n + 1; for (let j = 0; j < S.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * N + i, b = a + 1, c = a + N, d = c + 1; z1 > z0 ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); }
  for (const [j, f] of [[0, 1], [S.length - 1, 0]]) { const c = P.length / 3, s = S[j]; P.push(s[5] ?? 0, (s[2] + s[3]) / 2, s[0]); U.push(.5, f ? 0 : 1); for (let i = 0; i < n; i++) (f === (z1 > z0 ? 1 : 0)) ? I.push(c, j * N + i, j * N + i + 1) : I.push(c, j * N + i + 1, j * N + i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const nr = g.attributes.normal; for (let j = 0; j < S.length; j++) { const a = j * N, b = a + n, v = new THREE.Vector3(nr.getX(a) + nr.getX(b), nr.getY(a) + nr.getY(b), nr.getZ(a) + nr.getZ(b)).normalize(); nr.setXYZ(a, ...v); nr.setXYZ(b, ...v); } return g;
}
export function merge(list) {
  const P = [], N = [], U = [], I = []; let o = 0;
  for (const g of list) { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = p.count; for (let i = 0; i < c; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); U.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); } if (g.index) for (let i = 0; i < g.index.count; i++) I.push(g.index.getX(i) + o); else for (let i = 0; i < c; i++) I.push(i + o); o += c; g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
// collects geometry by material, then emits one mesh per material
export class Kit {
  constructor() { this.m = new Map(); }
  add(mat, ...g) { if (!this.m.has(mat)) this.m.set(mat, []); this.m.get(mat).push(...g.flat()); return this; }
  build(resolve = m => m, group = new THREE.Group()) { for (const [k, l] of this.m) { const m = new THREE.Mesh(merge(l), resolve(k)); m.castShadow = m.receiveShadow = true; group.add(m); } return group; }
}
