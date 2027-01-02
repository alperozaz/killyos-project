// What the crosshair is really on. A body is a handful of thick lines between its joints, as it stands, leans or crawls that moment, so a shot hits what is seen there and nothing beside it.
import * as THREE from 'three';
import { IDX } from './skeleton.js';
const { sqrt, hypot, max, min, tan } = Math, clamp = x => x < 0 ? 0 : x > 1 ? 1 : x, V = new THREE.Vector3();
// from joint to joint, how thick, what part of him that is (1 head, 2 legs, 3 arms) and which limb (gore.js). The head goes from its joint upwards
const PARTS = [['head', null, .112, 1, 16], ['neck', 'hips', .150], ['uarmL', 'uarmR', .105], ['thighL', 'thighR', .115], ...['L', 'R'].flatMap((s, i) => [['uarm' + s, 'farm' + s, .066, 3, 1 << i], ['farm' + s, 'hand' + s, .056, 3, 1 << i, 1], ['thigh' + s, 'shin' + s, .092, 2, 4 << i], ['shin' + s, 'foot' + s, .072, 2, 4 << i, 1], ['foot' + s, 'toe' + s, .055, 2, 4 << i, 1]])].map(([a, b, r, h, w, o]) => [IDX[a], b && IDX[b], r, h || 0, w || 0, h === 1 ? 16 : o ? w : 0]);
const kept = new WeakMap();
// where its joints are now. b: { g: the group it moves with, rig }. now: the same figure means the same moment
function joints(b, now) {
  let K = kept.get(b.rig); if (K && K.now === now) return K; if (!K) kept.set(b.rig, K = { P: PARTS.map(() => new Float32Array(6)), k: 1 }); K.now = now; b.g.updateWorldMatrix(true, true); const B = b.rig.bones; K.k = V.setFromMatrixColumn(B[0].matrixWorld, 1).length();
  PARTS.forEach(([i, j], n) => { const m = B[i].matrixWorld.elements, p = K.P[n]; if (j === null) for (let q = 0; q < 3; q++) { p[q] = m[12 + q] + m[4 + q] * .035; p[q + 3] = m[12 + q] + m[4 + q] * .135; } else { const w = B[j].matrixWorld.elements; for (let q = 0; q < 3; q++) { p[q] = m[12 + q]; p[q + 3] = w[12 + q]; } } }); return K;
}
// the line from o along the heading (s, c) and the slope, against one body: [how far off on the level, how high in the world, is it the head, -, which part, which limb], or null
export function through(b, o, s, c, slope, now) {
  if (!b?.rig?.bones || !b.g.visible) return undefined; const K = joints(b, now), l = sqrt(1 + slope * slope), d = [s / l, slope / l, c / l]; let hit = null;
  for (let n = 0; n < PARTS.length; n++) {
    if (PARTS[n][5] & b.cut) continue; const p = K.P[n], r = PARTS[n][2] * K.k, e = [p[3] - p[0], p[4] - p[1], p[5] - p[2]], w = [o[0] - p[0], o[1] - p[1], o[2] - p[2]], E = e[0] * e[0] + e[1] * e[1] + e[2] * e[2], de = d[0] * e[0] + d[1] * e[1] + d[2] * e[2], dw = d[0] * w[0] + d[1] * w[1] + d[2] * w[2], ew = e[0] * w[0] + e[1] * w[1] + e[2] * w[2], q = E - de * de;
    let u = clamp(q > 1e-7 ? (ew - de * dw) / q : 0), t = u * de - dw; if (t < .1) continue; const D = hypot(w[0] + d[0] * t - e[0] * u, w[1] + d[1] * t - e[1] * u, w[2] + d[2] * t - e[2] * u), R = r + .010 + .0015 * t; if (D > R) continue; t -= sqrt(R * R - D * D) * .7; if (!hit || t < hit[3]) hit = [t / l, o[1] + d[1] * t, PARTS[n][3] === 1 ? 1 : 0, t, PARTS[n][3], PARTS[n][4] & 15];
  }
  return hit;
}
// seen from above: the part of a body nearest to a point on the screen, [which part, which limb, how high]. on: (x, y, z) to the screen. px: pixels to a metre there
export function under(b, on, cx, cy, px, now) {
  if (!b?.rig?.bones || !b.g.visible) return [0, 0, 1.2]; const K = joints(b, now); let best = 1e9, hit = [0, 0, 1.2]; for (let n = 0; n < PARTS.length; n++) {
    if (PARTS[n][5] & b.cut) continue; const p = K.P[n], A = on(p[0], p[1], p[2]), B = on(p[3], p[4], p[5]), ex = B[0] - A[0], ey = B[1] - A[1], u = clamp(((cx - A[0]) * ex + (cy - A[1]) * ey) / (ex * ex + ey * ey || 1)), d = hypot(cx - A[0] - ex * u, cy - A[1] - ey * u) / (PARTS[n][2] * K.k * px); if (d < best) { best = d; hit = [PARTS[n][3], PARTS[n][4] & 15, p[1] + (p[4] - p[1]) * u]; }
  } return hit;
}
// how far that line goes before it meets a wall, the floor or the slope of the land. a: the game. R: no further than this
export function stretch(a, o, s, c, slope, R) {
  const { city, sight, me } = a; let L = max(.05, sight.ray(o[0], o[2], s * R, c * R) * R); const room = city.room(o[0], o[2], 0, me.p.y); if (room) { if (slope < -.01) L = min(L, (o[1] - me.p.y) / -slope); return L; } if (slope > .6) return L;
  const y = f => o[1] + slope * f - city.land(o[0] + s * f, o[2] + c * f); let was = 0; for (let f = .4; was < L; f += max(.5, f * .06)) { const g = min(f, L); if (y(g) < 0) { let p = was, q = g; for (let i = 0; i < 7; i++) { const m = (p + q) / 2; y(m) < 0 ? q = m : p = m; } return q; } was = g; } return L;
}
