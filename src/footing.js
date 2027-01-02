// The land where a house stands in it: cut exactly along the outline of the house. Outside, the hill runs up to the wall; inside lies the level ground of the house; between them stands the cut itself
import * as THREE from 'three';
const { min, max, hypot } = Math;
// the outline in triangles, each running so that its inside is on the left of every side
const tris = b => b.tri ??= (() => { const P = []; for (let i = 0; i < b.p.length; i += 2) P.push(new THREE.Vector2(b.p[i] + b.X, b.p[i + 1] + b.Z)); return THREE.ShapeUtils.triangulateShape(P, []).map(f => { const q = f.map(i => [P[i].x, P[i].y]); if ((q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]) < 0) q.reverse(); return q; }); })();
// a convex piece parted by a line: what is left of it, what is right of it
function part(p, a, b) { const L = [], R = [], s = q => (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]); for (let i = 0; i < p.length; i++) { const u = p[i], v = p[(i + 1) % p.length], c = s(u), d = s(v); if (c >= 0) L.push(u); if (c <= 0) R.push(u); if (c > 0 && d < 0 || c < 0 && d > 0) { const k = c / (c - d), m = u.map((w, j) => w + (v[j] - w) * k); L.push(m); R.push(m); } } return [L, R]; }
const size = p => { let a = 0; for (let i = 0; i < p.length; i++) { const u = p[i], v = p[(i + 1) % p.length]; a += u[0] * v[1] - v[0] * u[1]; } return a < 0 ? -a : a; };
// one triangle of the land, [x, z, ...] at its corners: the pieces outside every house, and the pieces inside one
export function cut(t, houses) {
  let out = [t]; const ins = []; for (const b of houses) for (const f of tris(b)) { const next = []; for (let p of out) { let gone = false; for (let i = 0; i < 3; i++) { const [l, r] = part(p, f[i], f[(i + 1) % 3]); if (r.length > 2 && size(r) > 1e-4) next.push(r); if (l.length < 3 || size(l) < 1e-4) { gone = true; break; } p = l; } if (!gone) ins.push([p, b]); } out = next; }
  return [out, ins];
}
// the upright of the cut: seen from within where the hill is higher, from without where the house stands above it
export function face(b, land, add) {
  const n = b.p.length; for (let i = 0; i < n; i += 2) { const j = (i + 2) % n, ax = b.p[i] + b.X, az = b.p[i + 1] + b.Z, dx = b.p[j] + b.X - ax, dz = b.p[j + 1] + b.Z - az, l = hypot(dx, dz), m = max(1, Math.ceil(l)); if (l < .05) continue; const nx = -dz / l, nz = dx / l, y = k => land(ax + dx * k / m + nx * .02, az + dz * k / m + nz * .02); let a = y(0);
    for (let k = 0; k < m; k++) { const c = y(k + 1); add([ax + dx * k / m, az + dz * k / m], [ax + dx * (k + 1) / m, az + dz * (k + 1) / m], a, c, nx, nz); a = c; } }
}
