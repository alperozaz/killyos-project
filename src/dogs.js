// The shapes of the dogs of these streets: big sandy ones with a black face, yellow, black and patched ones, and three small kinds he can lift.
// A dog has the joints of a cat (critters.js) on longer bones. All measures are for one that stands 60 cm at the shoulder; size makes the others.
import * as THREE from 'three';
import { hide, plain, ball, joints } from './critters.js';
import { rng } from './tex.js';
const { sin, PI, max } = Math;
// ground, second colour, belly and throat, socks, nose, eyes; ear: how they stand; size; small: he can carry it
export const DOGS = {
  kangal: { c: ['#c4a273', '#2b2521', '#ddc9a2', '', '#17141a', '#5a3a1c'], mask: 1, ear: 'drop', dark: 1, size: 1.14, w: 1.10, n: 'big sandy', names: ['Karabaş', 'Aslan', 'Paşa'], curl: 1 },
  kara: { c: ['#26242a', '#1a191d', '#d9d4c8', '#d9d4c8', '#121014', '#4a2f1a'], ear: 'drop', size: 1.0, n: 'black', names: ['Kömür', 'Gece', 'Zeytin'] },
  sari: { c: ['#b78a50', '#8d6535', '#dcc39a', '', '#1b171b', '#5a3a1c'], ear: 'half', size: .96, n: 'yellow', names: ['Sarı', 'Tarçın', 'Buğday'] },
  alaca: { c: ['#e6e0d2', '#7a4a2a', '#efeadd', '#efeadd', '#1b171b', '#4f3217'], patch: 1, ear: 'drop', dark: 1, size: .94, n: 'patched', names: ['Alaca', 'Benek', 'Yamalı'] },
  boz: { c: ['#85817a', '#4c4a48', '#c9c4b8', '#c9c4b8', '#161418', '#8a6a34'], saddle: 1, ear: 'prick', size: 1.0, n: 'grey', names: ['Boz', 'Kurt', 'Duman'] },
  findik: { c: ['#b0763f', '#8a5527', '#e0c59a', '', '#1b171b', '#3a2412'], ear: 'prick', size: .50, small: 1, n: 'small brown', names: ['Fındık', 'Ceviz', 'Kestane'] },
  lokum: { c: ['#ece6d8', '#d3c7ae', '#f3eee2', '', '#1b171b', '#241812'], ear: 'drop', size: .46, w: 1.16, small: 1, n: 'small white', names: ['Lokum', 'Pamuk', 'Köpük'] },
  cin: { c: ['#26242a', '#a0662f', '#c99a62', '#a0662f', '#121014', '#3a2412'], tan: 1, ear: 'half', size: .48, small: 1, n: 'small black and tan', names: ['Cin', 'Maviş', 'Zıpır'] },
};
const skins = new Map(); function skinOf(k) {
  if (skins.has(k)) return skins.get(k); const D = DOGS[k], [a, b, belly, sock] = D.c, W = 64, H = 128, e = document.createElement('canvas'); e.width = W; e.height = H; const x = e.getContext('2d'), r = rng(k.length * 131 + k.charCodeAt(1)), dot = (c, X, Y, w, h) => { x.fillStyle = c; x.fillRect(X | 0, Y | 0, max(1, w | 0), max(1, h | 0)); }, Y = v => H - 1 - v;
  // rows from the bottom: 0 to 63 the body from tail to chest, 64 to 95 the head from neck to nose, 96 to 127 legs and tail from the root to the tip. Across: 32 is the back, both edges the belly
  const blot = (u, v, w, h, c, n = .9) => { for (let i = 0; i < w * h * n; i++) { const p = (r() + r()) / 2, q = (r() + r()) / 2; dot(c, u + p * w, Y(v + q * h), 2, 2); } };
  x.fillStyle = a; x.fillRect(0, 0, W, H); for (let i = 0; i < 260; i++) { x.globalAlpha = .22; dot(b, 14 + r() * 36, r() * H, 1, 3); } x.globalAlpha = 1;
  if (D.saddle) blot(12, 4, 40, 52, b, 1.1); if (D.patch) for (const q of [[14, 30, 26, 22], [34, 6, 22, 18], [8, 66, 24, 24], [36, 70, 20, 18]]) blot(...q, b, 1.3); if (D.tan) { blot(0, 48, 14, 14, b, 1.4); blot(50, 48, 14, 14, b, 1.4); dot(b, 24, Y(87), 4, 3); dot(b, 36, Y(87), 4, 3); }
  for (let v = 0; v < 64; v++) { const w = 7 + sin(v * .4) * 1.4 + (v > 46 ? (v - 46) * .45 : 0); dot(belly, 0, Y(v), w, 1); dot(belly, W - w, Y(v), w + 1, 1); } for (let v = 64; v < 96; v++) { const w = 10 + (v - 64) * .16; dot(belly, 0, Y(v), w, 1); dot(belly, W - w, Y(v), w + 1, 1); }
  if (D.tan) for (let v = 82; v < 96; v++) { dot(b, 0, Y(v), 22, 1); dot(b, 42, Y(v), 22, 1); } if (D.mask) for (let v = 80; v < 96; v++) for (let u = 0; u < W; u++) if (r() < (v - 79) / 6) dot(b, u, Y(v), 1, 1);
  if (sock) dot(sock, 0, Y(122), 64, 11); for (let i = 0; i < 1100; i++) { x.globalAlpha = .10; dot(r() < .5 ? '#000' : '#fff', r() * W, r() * H, 1, 2); } x.globalAlpha = 1;
  const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; const m = new THREE.MeshLambertMaterial({ map: t }); skins.set(k, m); return m;
}
let G = null; const shapes = () => G ??= {
  body: hide([[-.105, .018, .032, .036], [-.088, .012, .074, .074, .078], [-.02, .005, .098, .092, .102], [.08, 0, .090, .086, .082], [.18, 0, .090, .086, .090], [.29, 0, .104, .100, .128], [.38, .004, .104, .106, .136], [.45, .018, .084, .090, .106], [.492, .028, .046, .056, .056]], 10, 0, .5),
  neck: hide([[-.070, -.004, .080, .088], [.05, .004, .067, .074], [.15, .010, .060, .063]], 8, .42, .54), head: hide([[-.092, .002, .038, .044], [-.062, .008, .074, .070], [-.004, .012, .084, .076, .068], [.044, .002, .070, .062, .056], [.074, -.014, .047, .040, .040], [.128, -.024, .039, .031, .033], [.164, -.026, .031, .026, .028], [.178, -.024, .014, .013]], 10, .5, .75),
  up: hide([[0, 0, .044, .060], [.08, 0, .036, .046], [.205, 0, .024, .027]], 7, .75, .86, 'y'), hip: hide([[-.03, 0, .046, .074], [.05, 0, .052, .080], [.13, 0, .034, .048], [.21, 0, .024, .027]], 7, .75, .86, 'y'), low: hide([[0, 0, .024, .027], [.10, 0, .019, .021], [.200, 0, .021, .023]], 7, .86, .96, 'y'), paw: hide([[-.030, 0, .019, .018, .012], [.008, 0, .029, .023, .012], [.046, 0, .021, .013, .012]], 7, .93, .99),
  tail: hide([[0, 0, .025, .025], [.092, 0, .024, .024]], 6, .76, .85), tip: hide([[0, 0, .024, .024], [.06, 0, .018, .018], [.092, 0, .006, .006]], 6, .80, .86)
};
const ear = new THREE.ConeGeometry(.036, .105, 4).rotateY(PI / 4).scale(1, 1, .42), tag = new THREE.BoxGeometry(.020, .016, .006), band = new THREE.TorusGeometry(.072, .011, 5, 14);
const DOG = { L: .44, UP: .205, LOW: .215, HUP: .210, HLOW: .225, w: [.066, .072], dn: [.030, .012], foot: .017 };
// shoulder height, hip height, where the hips are, lean; four feet (x, y, z); neck, head: nod, turn, tilt; tail: root, bend, sideways
export const STANCES = {
  stand: [.475, .470, -.22, 0, .070, 0, .19, .070, 0, .19, .078, 0, -.25, .078, 0, -.25, .62, -.08, 0, 0, -.25, .10, .03],
  sit: [.500, .150, -.145, 0, .060, 0, .135, .060, 0, .135, .120, 0, .060, .120, 0, .060, .95, -.14, 0, 0, .02, 0, .55],
  loaf: [.155, .145, -.22, 0, .085, 0, .385, .085, 0, .385, .125, 0, -.030, .125, 0, -.030, .95, -.10, 0, 0, .06, 0, .55],
  nap: [.150, .140, -.22, .10, .085, 0, .385, .085, 0, .385, .125, 0, -.030, .125, 0, -.030, -.10, .22, .12, .10, .06, 0, .75],
  groom: [.480, .150, -.145, .08, .060, 0, .135, .060, 0, .135, .120, 0, .060, .130, .300, .130, .75, .05, -.45, -.35, .02, 0, .55],
  stretch: [.200, .480, -.24, 0, .085, 0, .400, .085, 0, .400, .078, 0, -.270, .078, 0, -.270, .75, -.20, 0, 0, -.95, -.15, .05],
  eat: [.400, .470, -.22, 0, .085, 0, .20, .085, 0, .20, .078, 0, -.25, .078, 0, -.25, -.95, .30, 0, 0, -.30, .10, .05],
  crouch: [.360, .370, -.22, 0, .080, 0, .20, .080, 0, .20, .085, 0, -.22, .085, 0, -.22, .25, .05, 0, 0, .55, -.25, .03],
  proud: [.480, .472, -.22, 0, .070, 0, .19, .070, 0, .19, .078, 0, -.25, .078, 0, -.25, .88, -.12, 0, 0, -.85, -.15, .03],
  guard: [.455, .470, -.22, 0, .088, 0, .215, .088, 0, .215, .085, 0, -.27, .085, 0, -.27, .30, -.08, 0, 0, -.95, .05, 0]
};
// how far it steps, how high it lifts its feet and where they stand. See stride() in critters.js
export const GAIT = { s: [.40, .78], lift: [.07, .13], at: [.19, -.25, .045], walk: 1.05, run: [2.4, 7.2] };
export function dog(coat) {
  const S = shapes(), m = skinOf(coat), D = DOGS[coat], [a, b, , sock, nose, eye] = D.c, g = new THREE.Group(), add = (p, geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; }, grp = (p, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); p.add(o); return o; };
  const body = grp(g, 0, 0, 0), neck = grp(body, 0, .050, .415), head = grp(neck, 0, .022, .190), legs = [], tail = [], lids = [], ears = []; const B = add(body, S.body, m); B.scale.x = D.w || 1; add(neck, S.neck, m); add(head, S.head, m);
  for (const s of [1, -1]) {
    const e = grp(head, s * (D.ear === 'prick' ? .046 : .064), D.ear === 'prick' ? .070 : .060, -.022), c = add(e, ear, plain(D.dark || D.tan ? b === '#a0662f' ? a : b : a), 0, .046, 0); e.rotation.set(-.10, s * .25, -s * (D.ear === 'prick' ? .22 : D.ear === 'half' ? 1.45 : 2.35)); c.scale.y = D.ear === 'prick' ? 1 : .92; ears.push(e);
    const o = grp(head, s * .040, .026, .056); o.rotation.y = s * .55; const w = add(o, ball, plain(eye)); w.scale.set(.0135, .0125, .008); const p = add(o, ball, plain('#0c0b0d'), 0, 0, .0042); p.scale.set(.0078, .0088, .0048); w.castShadow = p.castShadow = false; lids.push(o);
  }
  // the town has caught, treated and let go the big ones: they wear a yellow tag in one ear
  if (!D.small) { const t = add(ears[0], tag, plain('#e2b52c'), 0, .040, .012); t.castShadow = false; }
  const n = add(head, ball, plain(nose), 0, -.012, .176); n.scale.set(.0165, .0125, .010); n.castShadow = false; if (D.small) head.scale.setScalar(1.22);
  for (let i = 0; i < 4; i++) { const f = i < 2, u = grp(g, 0, 0, 0), k = grp(u, 0, -(f ? DOG.UP : DOG.HUP), 0), p = grp(k, 0, -(f ? DOG.LOW : DOG.HLOW), 0); add(u, f ? S.up : S.hip, m); const l = add(k, S.low, m); l.scale.y = f ? 1.05 : 1.10; add(p, S.paw, sock ? plain(sock) : m, 0, .002, .008); legs.push([u, k, p]); }
  let q = body, z = -.094, y = .040; for (let i = 0; i < 4; i++) { const t = grp(q, 0, y, z); t.rotation.order = 'YXZ'; const o = add(t, i < 3 ? S.tail : S.tip, m); o.rotation.y = PI; tail.push(t); q = t; z = -.086; y = 0; }
  // the collar it gets when it is his
  const collar = add(neck, band, plain('#a8322c'), 0, .006, .085); collar.scale.set(.98, 1.02, 1.3); collar.visible = false;
  g.scale.setScalar(D.size); const C = joints({ g, coat, body, neck, head, legs, tail, lids, ears, collar, P: STANCES.sit.slice(), k: 0 }, DOG); return C;
}
