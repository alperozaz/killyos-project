// The shapes of the animals: street cats, and gulls, hooded crows and pigeons, and the joints that dogs.js shares. How they behave is in life.js and pets.js.
import * as THREE from 'three';
import { rng } from './tex.js';
const { sin, cos, PI, min, max, abs, sqrt, atan2, acos, hypot } = Math, lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => x < a ? a : x > b ? b : x;
// a body from rings along Z: [z, y, half width, half height above, below]. u runs round it from the belly, v along it between v0 and v1
export function hide(sec, n, v0 = 0, v1 = 1, axis = 'z') {
  const P = [], U = [], I = [], m = sec.length; sec.forEach(([z, y, w, h, d = h], i) => { for (let j = 0; j <= n; j++) { const a = j / n * PI * 2, c = cos(a); P.push(sin(a) * w, y - c * (c > 0 ? d : h), z); U.push(j / n, lerp(v0, v1, i / (m - 1))); } });
  for (let i = 0; i + 1 < m; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  for (const [i, s] of [[0, 1], [m - 1, 0]]) { const o = P.length / 3, [z, y] = sec[i]; P.push(0, y, z); U.push(.5, i ? v1 : v0); for (let j = 0; j < n; j++) { const a = i * (n + 1) + j; I.push(...(s ? [o, a + 1, a] : [o, a, a + 1])); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  // both ends of a ring share one point
  const N = g.attributes.normal; for (let i = 0; i < m; i++) { const a = i * (n + 1), b = a + n; for (const k of [0, 1, 2]) { const v = (N.array[a * 3 + k] + N.array[b * 3 + k]) / 2; N.array[a * 3 + k] = N.array[b * 3 + k] = v; } } if (axis === 'y') g.rotateX(PI / 2); return g;
}
// ---------- cats ----------
// what colour each one is: ground, stripes or patches, belly, socks, nose, eyes
export const COATS = {
  tekir: ['#86725a', '#3d3228', '#c2ae8b', '', '#a8655a', '#b7b04a'], sarman: ['#cf8a45', '#a65f25', '#efdcbd', '#f3ead9', '#d98a7c', '#d79b3a'], duman: ['#7f858d', '#686e77', '#b9bdc2', '', '#6d5a60', '#8fae5a'],
  zeytin: ['#232127', '#1a181d', '#2b2830', '', '#2c2528', '#c8b43c'], pamuk: ['#ece7dc', '#c9b79a', '#f6f2ea', '#f6f2ea', '#d99a94', '#6f9ec4'], frak: ['#242229', '#1b1a1f', '#efeae0', '#efeae0', '#5c484b', '#7fae58'], boncuk: ['#ebe4d6', '#c57c38', '#f5f0e6', '#f5f0e6', '#d58f86', '#a8a848']
};
const skins = new Map(); function skinOf(k) {
  if (skins.has(k)) return skins.get(k); const [a, b, belly, sock, , ] = COATS[k], W = 64, H = 128, e = document.createElement('canvas'); e.width = W; e.height = H; const x = e.getContext('2d'), r = rng(k.length * 77 + k.charCodeAt(0)), dot = (c, X, Y, w, h) => { x.fillStyle = c; x.fillRect(X | 0, Y | 0, max(1, w | 0), max(1, h | 0)); };
  // rows from the bottom: 0 to 63 the body from tail to chest, 64 to 95 the head from neck to nose, 96 to 127 legs and tail from the root to the tip
  const Y = v => H - 1 - v; x.fillStyle = a; x.fillRect(0, 0, W, H); const stripe = (v, w, c, u0 = 12, u1 = 52) => { for (let u = u0; u < u1; u++) { const q = v + sin(u * .30 + v) * 1.6 + (r() - .5) * 1.4; if (r() < .93) dot(c, u, Y(q + w), 1, w); } };
  if (k === 'tekir' || k === 'sarman' || k === 'duman') { for (let v = 4; v < 62; v += 7) stripe(v, k === 'duman' ? 2 : 3, b); dot(b, 30, Y(63), 4, 64); for (let v = 68; v < 88; v += 5) stripe(v, 2, b, 18, 46); for (const u of [24, 29, 34, 39]) dot(b, u, Y(94), 2, 10); for (let v = 98; v < 126; v += 5) stripe(v, 2, b, 0, 64); }
  if (k === 'boncuk' || k === 'pamuk') for (const [u, v, w, h, c] of k === 'pamuk' ? [[36, 40, 10, 14, b]] : [[20, 34, 20, 20, b], [38, 14, 16, 16, '#2c2830'], [14, 8, 14, 12, b], [34, 86, 14, 16, '#2c2830'], [18, 84, 12, 14, b], [0, 112, 64, 12, '#2c2830']]) for (let i = 0; i < w * h * .9; i++) { const p = (r() + r()) / 2, q = (r() + r()) / 2; dot(c, u + p * w, Y(v + q * h), 2, 2); }
  // lighter below: belly, throat and chin
  if (belly !== a) { for (let v = 0; v < 64; v++) { const w = 7 + sin(v * .4) * 1.3 + (v > 48 ? (v - 48) * .35 : 0); dot(belly, 0, Y(v), w, 1); dot(belly, W - w, Y(v), w + 1, 1); } for (let v = 64; v < 96; v++) { const w = 9 + (v - 64) * .28; dot(belly, 0, Y(v), w, 1); dot(belly, W - w, Y(v), w + 1, 1); } }
  if (sock) dot(sock, 0, Y(119), 64, 9); for (let i = 0; i < 900; i++) { x.globalAlpha = .10; dot(r() < .5 ? '#000' : '#fff', r() * W, r() * H, 1, 2); } x.globalAlpha = 1;
  const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; const m = new THREE.MeshLambertMaterial({ map: t }); skins.set(k, m); return m;
}
const flat = new Map(); export const plain = c => { let m = flat.get(c); if (!m) flat.set(c, m = new THREE.MeshLambertMaterial({ color: c })); return m; };
let G = null; const shapes = () => G ??= {
  body: hide([[-.066, .010, .020, .024], [-.054, .008, .050, .051], [-.015, .004, .066, .064], [.05, .004, .066, .061, .070], [.12, .006, .062, .058, .074], [.19, .008, .062, .062, .074], [.245, .012, .056, .061, .066], [.285, .018, .040, .048], [.300, .020, .016, .020]], 9, 0, .5),
  neck: hide([[-.040, 0, .046, .048], [.03, .004, .042, .044], [.070, .006, .039, .039]], 8, .42, .54), head: hide([[-.052, .002, .026, .030], [-.036, .003, .052, .050], [-.006, .004, .063, .054], [.024, 0, .056, .046], [.044, -.008, .036, .028], [.060, -.010, .024, .020], [.068, -.009, .010, .010]], 10, .5, .75),
  up: hide([[0, 0, .026, .030], [.05, 0, .021, .024], [.115, 0, .0145, .0155]], 6, .75, .86, 'y'), hip: hide([[-.02, 0, .028, .042], [.035, 0, .031, .044], [.08, 0, .021, .026], [.12, 0, .014, .015]], 6, .75, .86, 'y'), low: hide([[0, 0, .0145, .0155], [.06, 0, .0115, .012], [.108, 0, .0125, .013]], 6, .86, .96, 'y'), paw: hide([[-.018, 0, .012, .010, .006], [.004, 0, .0165, .013, .006], [.024, 0, .013, .008, .006]], 6, .93, .99),
  tail: hide([[0, 0, .0135, .0135], [.078, 0, .0125, .0125]], 6, .76, .96), tip: hide([[0, 0, .0125, .0125], [.06, 0, .011, .011], [.082, 0, .004, .004]], 6, .9, .99)
};
export const ball = new THREE.SphereGeometry(1, 7, 5); const ear = new THREE.ConeGeometry(.0215, .046, 4).rotateY(PI / 4).scale(1, 1, .55), inner = new THREE.ConeGeometry(.013, .032, 4).rotateY(PI / 4).scale(1, 1, .4);
// L: from hips to shoulders, UP, LOW: the two bones of a foreleg, HUP, HLOW: of a hind leg, w: how far apart they are, dn: how far under the spine they start, foot: how high a paw is
const CAT = { L: .27, UP: .112, LOW: .118, HUP: .118, HLOW: .124, w: [.034, .038], dn: [.012, .004], foot: .010 }, { UP, LOW, HUP, HLOW } = CAT;
// the joints of a pose, as one row of numbers: shoulder height, hip height, where the hips are, lean; four feet (x, y, z): front left, front right, back left, back right; neck, head: nod, turn, tilt; tail: root, bend, sideways
export const POSES = {
  stand: [.232, .238, -.14, 0, .042, 0, .115, .042, 0, .115, .044, 0, -.150, .044, 0, -.150, .75, -.05, 0, 0, -.55, .16, .05],
  sit: [.292, .088, -.085, 0, .032, 0, .108, .032, 0, .108, .066, 0, .035, .066, 0, .035, .85, -.10, 0, 0, -.06, .0, 1.15],
  loaf: [.092, .088, -.135, 0, .036, .012, .090, .036, .012, .090, .058, 0, -.030, .058, 0, -.030, .85, -.05, 0, 0, .06, .0, 1.05],
  nap: [.084, .088, -.135, 0, .036, .010, .090, .036, .010, .090, .058, 0, -.030, .058, 0, -.030, .10, .30, .30, .15, .06, .0, 1.15],
  groom: [.285, .088, -.085, 0, .012, .230, .205, .032, 0, .108, .066, 0, .035, .066, 0, .035, .30, .85, .10, .1, -.06, .0, 1.15],
  stretch: [.105, .245, -.16, 0, .046, 0, .245, .046, 0, .245, .044, 0, -.165, .044, 0, -.165, .55, -.25, 0, 0, -.95, .28, .05],
  eat: [.165, .236, -.14, 0, .046, 0, .125, .046, 0, .125, .046, 0, -.150, .046, 0, -.150, -.55, .35, 0, 0, -.25, .10, .08],
  crouch: [.150, .165, -.14, 0, .046, 0, .130, .046, 0, .130, .050, 0, -.130, .050, 0, -.130, .35, .05, 0, 0, .05, -.05, .05],
  proud: [.236, .242, -.14, 0, .042, 0, .115, .042, 0, .115, .044, 0, -.150, .044, 0, -.150, .85, -.10, 0, 0, -1.55, -.10, .03]
};
export function cat(coat) {
  const S = shapes(), m = skinOf(coat), [, b, belly, sock, nose, eye] = COATS[coat], g = new THREE.Group(), add = (p, geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; }, grp = (p, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); p.add(o); return o; };
  const body = grp(g, 0, 0, 0), neck = grp(body, 0, .028, .255), head = grp(neck, 0, .012, .098), legs = [], tail = []; add(body, S.body, m); add(neck, S.neck, m); add(head, S.head, m);
  const dark = plain(coat === 'zeytin' || coat === 'frak' ? '#1b191e' : b), pink = plain('#c98f86'), iris = plain(eye), pupil = plain('#0c0b0d'), lids = []; for (const s of [1, -1]) { const e = add(head, ear, coat === 'boncuk' ? plain(s > 0 ? '#c57c38' : '#2c2830') : coat === 'pamuk' ? plain('#ddd2bd') : dark, s * .036, .063, -.012); e.rotation.set(-.12, 0, -s * .30); const i = add(head, inner, pink, s * .035, .060, -.004); i.rotation.copy(e.rotation); const o = grp(head, s * .0285, .014, .0355); o.rotation.y = s * .46; const w = add(o, ball, iris); w.scale.set(.0145, .0132, .0072); const p = add(o, ball, pupil, 0, 0, .0036); p.scale.set(.0048, .0112, .0044); w.castShadow = p.castShadow = false; lids.push(o); }
  const n = add(head, ball, plain(nose), 0, -.002, .0655); n.scale.set(.0062, .0045, .004); n.castShadow = false;
  for (let i = 0; i < 4; i++) { const f = i < 2, u = grp(g, 0, 0, 0), k = grp(u, 0, -(f ? UP : HUP), 0), p = grp(k, 0, -(f ? LOW : HLOW), 0); add(u, f ? S.up : S.hip, m); const l = add(k, S.low, m); if (!f) l.scale.y = HLOW / LOW; add(p, S.paw, sock ? plain(sock) : m, 0, .008, .006); legs.push([u, k, p]); }
  let q = body, z = -.055, y = .022; for (let i = 0; i < 4; i++) { const t = grp(q, 0, y, z); t.rotation.order = 'YXZ'; const o = add(t, i < 3 ? S.tail : S.tip, m); o.rotation.y = PI; tail.push(t); q = t; z = -.074; y = 0; }
  return joints({ g, coat, body, neck, head, legs, tail, lids, P: POSES.sit.slice(), k: 0 }, CAT);
}
// what a pose does to the joints. Adds C.set(P, { blink: 1 shut, sway, breath }): into pose P, with a little life on top
export function joints(C, { L, UP, LOW, HUP, HLOW, w, dn, foot }) {
  const { body, neck, head, legs, tail, lids } = C;
  C.set = (P, { blink = 0, sway = 0, breath = 0 } = {}) => {
    const [hs, hh, zh, lean] = P, dy = clamp(hs - hh, -L * .95, L * .95), zs = zh + sqrt(L * L - dy * dy), pitch = Math.asin(dy / L); body.position.set(0, hh + breath * .4, zh); body.rotation.set(-pitch, 0, lean); body.scale.set(1 + breath * 2, 1 + breath * 2, 1);
    for (let i = 0; i < 4; i++) {
      const f = i < 2, s = i % 2 ? -1 : 1, [u, k, p] = legs[i], a = f ? UP : HUP, b = f ? LOW : HLOW, x = s * P[4 + i * 3], fy = P[5 + i * 3] + foot, fz = P[6 + i * 3], hy = (f ? lerp(hh, hs, .90) : hh) - dn[f ? 0 : 1], hz = f ? lerp(zh, zs, .90) : zh + .012; u.position.set(s * w[f ? 0 : 1], hy, hz);
      const Y = hy - fy, Z = fz - hz, d = clamp(hypot(Y, Z), abs(a - b) + .012, a + b - .001), base = atan2(Z, Y), A = acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)) * (f ? -1 : 1), B = PI - acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1)); u.rotation.set(-(base + A), 0, atan2(x - u.position.x, max(.05, Y)) * .8); k.rotation.x = B * (f ? -1 : 1); p.rotation.x = -(u.rotation.x + k.rotation.x); if (fy > foot + .05) p.rotation.x += .5;
    }
    neck.rotation.set(pitch - P[16] * .9, P[18] * .35, 0); head.rotation.set(P[16] + P[17], P[18] * .65, P[19]); tail[0].rotation.set(pitch - P[20], P[22] * .55 + sway * .4, 0); for (let i = 1; i < 4; i++) tail[i].rotation.set(-P[21] * (1 + i * .25), P[22] * .62 + sway * .35 * i, 0); for (const l of lids) l.scale.y = max(.08, 1 - blink);
  }; C.set(C.P); return C;
}
// four paws: where they are at this point of a stride. u: 0 to 1, s: length of a step, lift, run: how far it is a gallop
const WALK = [.25, .75, 0, .5], RUN = [.52, .62, 0, .10];
export function stride(P, u, s, lift, run, fore = .115, hind = -.150, bob = .022) { for (let i = 0; i < 4; i++) { const t = (u + lerp(WALK[i], RUN[i], run)) % 1, d = lerp(.62, .42, run), k = t < d ? .5 - t / d : -.5 + (t - d) / (1 - d), up = t < d ? 0 : sin((t - d) / (1 - d) * PI); P[5 + i * 3] = up * lift; P[6 + i * 3] = (i < 2 ? fore : hind) + k * s; } if (run > .3) { const w = sin(u * PI * 2); P[0] += w * bob * run; P[1] -= w * bob * run; } return P; }

// ---------- birds ----------
// each: how long the body is, the span of one wing, how high it stands, what colours: back, belly, head, beak, wing, wing tip, legs
const BIRDS = { gull: [.42, .56, .085, '#c3c8cd', '#f2f0ea', '#f4f2ec', '#e0b02e', '#aab2ba', '#2a2a2e', '#d9b04a'], crow: [.37, .40, .080, '#8b8a88', '#96948f', '#1b1b1f', '#151517', '#1c1c21', '#131316', '#19191b'], pigeon: [.25, .29, .048, '#7f8894', '#8d95a2', '#4b5668', '#3b3b40', '#98a1ad', '#4a525e', '#b0534a'] };
const tint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
function join(L) { const P = [], N = [], C = [], I = []; for (const g of L) { const o = P.length / 3, p = g.attributes.position, i = g.index; P.push(...p.array); N.push(...g.attributes.normal.array); C.push(...g.attributes.color.array); if (i) for (let k = 0; k < i.count; k++) I.push(i.getX(k) + o); else for (let k = 0; k < p.count; k++) I.push(k + o); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g; }
// { sit: standing with its wings folded, fly: the body in the air, wing: the right wing, along +X from the shoulder, at: where that shoulder is }
export function bird(k) {
  const [l, w, h, back, bel, hd, bk, wg, tip, leg] = BIRDS[k], s = l / .42, body = (y, up) => { const g = hide([[-.5, 0, .012, .006], [-.36, .002, .055 * s / s, .016], [-.22, .004, .10, .07], [0, .0, .155, .13], [.16, .01, .14, .125], [.27, .03, .075, .08]].map(([z, y, a, b]) => [z * l, y * l, a * l, b * l]), 7); const c = new Float32Array(g.attributes.position.count * 3), A = new THREE.Color(back), B = new THREE.Color(bel); for (let i = 0; i < c.length / 3; i++) (g.attributes.position.getY(i) > .02 * l ? A : B).toArray(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g.rotateX(-up).translate(0, y, 0); };
  const head = (y, z) => [tint(new THREE.SphereGeometry(.088 * l, 7, 5), hd).translate(0, y, z), tint(new THREE.ConeGeometry(.026 * l, .13 * l, 4), bk).rotateX(PI / 2 + .12).translate(0, y - .012 * l, z + .135 * l), ...[1, -1].map(m => tint(new THREE.SphereGeometry(.014 * l, 4, 3), '#0c0b0d').translate(m * .072 * l, y + .02 * l, z + .042 * l))];
  const y = h + .10 * l, fold = m => { const g = new THREE.BufferGeometry(), q = [[.10, .09, .20], [.152, .02, .10], [.135, -.03, -.10], [.060, .012, -.50], [.052, .10, -.22]].map(([a, b, c]) => [a * l * m, b * l, c * l]), P = q.flat(), I = m > 0 ? [0, 2, 1, 0, 3, 2, 0, 4, 3] : [0, 1, 2, 0, 2, 3, 0, 3, 4]; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); tint(g, wg); new THREE.Color(tip).toArray(g.attributes.color.array, 9); return g.rotateX(-.18).translate(0, y, 0); }, legs = [1, -1].map(m => tint(new THREE.CylinderGeometry(.011 * l, .011 * l, h, 3), leg).translate(m * .05 * l, h / 2, .01));
  const sit = join([body(y, .18), ...head(y + .19 * l, .27 * l), tint(new THREE.CylinderGeometry(.05 * l, .085 * l, .16 * l, 6), hd).rotateX(.35).translate(0, y + .11 * l, .235 * l), fold(1), fold(-1), ...legs]), fly = join([body(0, 0), ...head(.035 * l, .33 * l)]);
  // two panels: the arm, and the hand that bends behind it
  const W = new THREE.BufferGeometry(), c = l * .42, P = [0, 0, c * .42, 0, 0, -c * .5, w * .46, .02, c * .52, w * .46, .02, -c * .40, w * .80, .0, c * .12, w * .78, 0, -c * .52, w, -.01, -c * .62]; W.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); W.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6]); W.computeVertexNormals(); tint(W, wg); for (const i of [4, 5, 6]) new THREE.Color(tip).toArray(W.attributes.color.array, i * 3); return { sit, fly, wing: W, at: [.10 * l, .05 * l, .04 * l], l, w, h };
}
export const FLOCK = Object.keys(BIRDS), FEATHER = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
