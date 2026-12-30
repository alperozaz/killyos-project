// The shapes of what he makes himself: bow, crossbow, slingshot, spear, pipe shotgun, and what they shoot. The parts that move have names; bows.js moves them.
import * as THREE from 'three';
import { rod, box, rbox, ball, pipe, loft, ring, at } from './geo.js';
const S40 = Math.sin(40 * Math.PI / 180), C40 = Math.cos(40 * Math.PI / 180), V = (x, y, z) => new THREE.Vector3(x, y, z);
// from the way a bow is drawn here (the arrow along +Z, the limbs up and down) into the left fist, and from there to how it hangs: the limbs along +Z
const LEFT = new THREE.Matrix4().makeBasis(V(C40, S40, 0), V(0, 0, 1), V(S40, -C40, 0)), ALONG = new THREE.Matrix4().makeRotationX(Math.PI / 2).multiply(LEFT.clone().invert());
// how far the string stands from the grip at rest, and how much further it comes at full draw. tip: where it is tied, from the pivot of the limb. root: the pivots
export const FLEX = { bow: { rest: .15, pull: .43, root: .085, tip: [.525, -.085], turn: .34 }, sling: { rest: .035, pull: .42, fork: [.043, .125] }, xbow: { rest: .400, nut: .150, tip: [.300, -.035], turn: .42 } };
const named = (n, o, g) => { o.name = n; g.add(o); return o; };
// a string or a band: one metre long up the Y axis, stretched between two points later on
const cord = (mk, r, m) => mk(k => k.add(m, new THREE.CylinderGeometry(r, r, 1, 5).translate(0, .5, 0)));
const flight = (k, z, n = 3, l = .085, w = .020) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + .52; k.add(i ? 'cream' : 'red', at(new THREE.BoxGeometry(.0022, w, l), Math.sin(a) * (w / 2 + .003), Math.cos(a) * (w / 2 + .003), z, 0, 0, -a)); } };
// an arrow with its nock at the origin, pointing along +Z
export const LONG = .70, SHORT = .37;
export const shaft = (mk, k0) => mk(k => {
  const s = /^bolt/.test(k0), L = s ? SHORT : LONG, r = s ? .0062 : .0050; k.add('ply', rod([0, 0, 0], [0, 0, L - .02], r, r, 6)); flight(k, s ? .055 : .075, 3, s ? .070 : .095, s ? .016 : .022); k.add('dark', rod([0, 0, 0], [0, 0, .012], r * 1.25, r * 1.25, 6));
  if (/m$/.test(k0)) k.add('steel', at(new THREE.ConeGeometry(.0125, .052, 4), 0, 0, L + .006, Math.PI / 2), rod([0, 0, L - .045], [0, 0, L - .015], r * 1.35, r * 1.35, 6)); else if (/f$/.test(k0)) { k.add('cream', rod([0, 0, L - .085], [0, 0, L - .020], .0165, .0150, 8)); k.add('dark', rod([0, 0, L - .070], [0, 0, L - .062], .0172, .0172, 8), at(new THREE.ConeGeometry(.0075, .03, 5), 0, 0, L - .004, Math.PI / 2)); } else k.add('dark', at(new THREE.ConeGeometry(r * 1.05, .042, 6), 0, 0, L, Math.PI / 2));
});
export function crudeProps(mk, fist) {
  const { bow: B, sling: S, xbow: X } = FLEX, left = g => { const o = new THREE.Group(); g.applyMatrix4(LEFT); g.name = 'held'; o.add(g); o.userData.aim = ALONG; o.userData.left = 1; return o; };
  // ---------- bow ----------
  const bow = new THREE.Group(); bow.add(mk(k => { k.add('wood', loft([[-.10, .0125, -.014, .012, 2.6], [-.05, .0150, -.018, .016, 2.4], [0, .0145, -.017, .015, 2.2], [.05, .0150, -.018, .016, 2.4], [.10, .0125, -.014, .012, 2.6]], 10, 2).rotateX(-Math.PI / 2)); k.add('leather', rod([0, -.048, 0], [0, .048, 0], .0185, .0185, 10)); k.add('cream', rod([0, .080, -.001], [0, .094, -.001], .0165, .0165, 8), rod([0, -.080, -.001], [0, -.094, -.001], .0165, .0165, 8)); }));
  for (const s of [1, -1]) { const g = new THREE.Group(); g.position.set(0, s * B.root, 0); g.add(mk(k => { k.add('ply', loft([[0, .0140, -.0095, .0105, 3], [.18, .0145, .007, .022, 3], [.36, .0120, .040, .052, 3], [.47, .0095, .067, .077, 3], [.545, .0070, .081, .090, 3]], 8, 2).rotateX(-Math.PI / 2).rotateZ(s > 0 ? 0 : Math.PI)); k.add('dark', rod([0, s * .515, -.092], [0, s * .535, -.076], .0085, .0085, 6)); })); named(s > 0 ? 'up' : 'dn', g, bow); }
  named('s1', cord(mk, .0015, 'cream'), bow); named('s2', cord(mk, .0015, 'cream'), bow);
  // ---------- slingshot ----------
  const sling = new THREE.Group(); sling.add(mk(k => { const [fx, fy] = S.fork; k.add('wood', loft([[-.085, .0110, -.013, .013, 2.2], [-.04, .0130, -.015, .015, 2.2], [.03, .0120, -.013, .013, 2.2]], 9, 2).rotateX(-Math.PI / 2), pipe([[0, .018, 0], [fx * .55, .050, 0], [fx, .082, 0], [fx, fy + .012, 0]], .0100, 10, 6), pipe([[0, .018, 0], [-fx * .55, .050, 0], [-fx, .082, 0], [-fx, fy + .012, 0]], .0100, 10, 6)); k.add('leather', rod([0, -.066, 0], [0, .008, 0], .0150, .0150, 9)); k.add('cream', rod([fx, fy - .010, 0], [fx, fy + .004, 0], .0122, .0122, 7), rod([-fx, fy - .010, 0], [-fx, fy + .004, 0], .0122, .0122, 7)); }));
  named('s1', cord(mk, .0036, 'rubber'), sling); named('s2', cord(mk, .0036, 'rubber'), sling); named('pouch', mk(k => k.add('leather', rbox(.050, .026, .010, .002, 0, 0, -.004))), sling);
  // ---------- crossbow ----------
  // the string lies on top of the tiller; spanned, it is hooked over the nut
  const cross = full => { const g = new THREE.Group(), y = .083; g.add(mk(k => {
    k.add('wood', loft([[-.36, .019, -.066, .052, 2.8], [-.20, .020, -.046, .042, 2.6], [-.08, .018, -.026, .030, 2.4], [.02, .019, .004, .068, 2.8]], 12, 2), rbox(.040, .046, .46, .008, 0, .052, .230)); k.add('dark', rbox(.036, .110, .012, .003, 0, -.010, -.362), rbox(.010, .004, .30, .002, .011, .077, .290), rbox(.010, .004, .30, .002, -.011, .077, .290), pipe([[0, .032, .100], [0, .006, .085], [0, -.002, .030], [0, .010, -.02]], .0050, 10, 5), rod([-.020, .072, X.nut], [.020, .072, X.nut], .0125, .0125, 8));
    k.add('steel', rbox(.052, .060, .036, .004, 0, .050, .438), pipe([[-.050, .046, .455], [-.055, .020, .525], [0, .010, .556], [.055, .020, .525], [.050, .046, .455]], .0052, 16, 5)); k.add('cream', rod([0, .024, .410], [0, .078, .410], .0245, .0245, 8)); }));
    for (const s of [1, -1]) { const w = new THREE.Group(); w.position.set(s * .024, y - .012, .440); w.add(mk(k => { k.add('steel', loft([[0, .0145, -.0065, .0065, 3], [.14, .0135, -.016, -.005, 3], [.25, .0110, -.032, -.023, 3], [.312, .0085, -.043, -.035, 3]], 8, 2).applyMatrix4(new THREE.Matrix4().makeBasis(V(0, s, 0), V(0, 0, 1), V(s, 0, 0)))); })); named(s > 0 ? 'up' : 'dn', w, g); }
    named('s1', cord(mk, .0021, 'cream'), g); named('s2', cord(mk, .0021, 'cream'), g); if (full) { const b = shaft(mk, 'boltm'); b.position.set(0, y + .004, X.nut + .010); g.add(b); g.name = 'full'; } return g; };
  const cr = full => { const g = cross(full), o = fist(g, 'cross', [0, .087, .53]); o.userData.full = full; return o; };
  // ---------- spear, and a gun out of a water pipe ----------
  const spear = mk(k => { k.add('ply', loft([[-.80, .0135, -.0135, .0135, 2], [.0, .0145, -.0145, .0145, 2], [.86, .0130, -.0130, .0130, 2]], 9, 2)); k.add('leather', rod([0, 0, -.075], [0, 0, .075], .0175, .0175, 9)); k.add('cream', ...[0, 1, 2, 3, 4].map(i => rod([0, 0, .800 + i * .013], [0, 0, .809 + i * .013], .0178, .0178, 8)));
    k.add('steel', loft([[.835, .0060, -.0115, .0115, 2.2], [.895, .0052, -.0300, .0300, 2], [.955, .0042, -.0250, .0250, 2], [1.055, .0006, -.0008, .0008, 2]], 8, 2)); });
  const pipegun = fist(mk(k => { k.add('steel', rod([0, .066, .015], [0, .066, .60], .0165, .0165, 11), rod([0, .066, -.050], [0, .066, .030], .0225, .0225, 8), rod([0, .066, .570], [0, .066, .612], .0195, .0195, 11), ball(.0062, 0, .092, -.056, 6), rod([0, .066, -.075], [0, .066, -.045], .0085, .0085, 7)); k.add('dark', new THREE.CircleGeometry(.0125, 10).translate(0, .066, .6126), box(.007, .034, .006, 0, .012, .042), rod([.012, .092, -.050], [.030, .100, -.050], .0050, .0050, 6));
    k.add('dark', ...[.110, .122, .134, .340, .352, .364].map(z => rod([0, .055, z], [0, .055, z + .009], .0290, .0290, 9))); k.add('blue', rod([0, .055, .225], [0, .055, .262], .0292, .0292, 9)); k.add('ply', rbox(.040, .034, .44, .006, 0, .032, .195), rbox(.036, .072, .28, .008, 0, -.018, -.215, -.10), rbox(.034, .044, .11, .006, 0, .016, -.045, -.32)); k.add('wood', rbox(.038, .098, .016, .004, 0, -.034, -.355, -.10)); }), 'shotgun', [0, .066, .63]);
  const o = { bow: left(bow), sling: left(sling), xbow: cr(0), xbow_: cr(1), spear, pipegun };
  for (const [k, f] of [['bow', 'bow'], ['sling', 'sling'], ['xbow', 'xbow'], ['xbow_', 'xbow']]) { o[k].userData.flex = f; flexed(o[k], f, k === 'xbow_' ? 1 : 0); }
  // an arrow between his fingers. At the string it lies where the string is, so there it is turned by hand (bows.js)
  for (const k of ['arrow', 'arrowm', 'arrowf']) { const g = new THREE.Group(), s = shaft(mk, k); s.name = 'shaft'; g.add(s); g.userData.nock = k; o['n_' + k] = g; } { const g = new THREE.Group(), s = mk(k => k.add('tin', ball(.012, 0, 0, 0, 7))); s.name = 'shaft'; g.add(s); g.userData.nock = 'stone'; o.n_stone = g; }
  return o;
}
// the string where it belongs for so much of a draw, and the limbs bent to match. at: where the fingers hold it, when they do
const Y = V(0, 1, 0), a_ = V(0, 0, 0), b_ = V(0, 0, 0), known = new WeakMap(), partsOf = o => { let q = known.get(o); if (!q) { q = {}; for (const n of ['up', 'dn', 's1', 's2', 'pouch']) q[n] = o.getObjectByName(n); known.set(o, q); } return q; };
const span = (s, p, q) => { s.position.copy(p); b_.subVectors(q, p); s.scale.set(1, b_.length() || 1e-3, 1); s.quaternion.setFromUnitVectors(Y, b_.normalize()); };
export function flexed(o, k, D, at) {
  const F = FLEX[k], q = partsOf(o), n = V(0, 0, 0); if (!q.s1) return n; if (k === 'xbow') { const y = .083; n.set(0, y, F.rest + (F.nut - F.rest) * D); if (at) n.copy(at); for (const s of [1, -1]) { const w = s > 0 ? q.up : q.dn, r = s * F.turn * D; w.rotation.y = r; a_.set(s * F.tip[0], 0, F.tip[1]).applyAxisAngle(Y, r).add(w.position); a_.y = y - .004; span(s > 0 ? q.s1 : q.s2, a_, n); } return n; }
  n.set(0, 0, -(F.rest + F.pull * D)); if (at) n.copy(at); if (k === 'sling') { const [x, y] = F.fork; q.pouch.position.set(n.x, n.y, n.z); q.pouch.lookAt(q.pouch.parent.localToWorld(V(0, y, 0))); for (const s of [1, -1]) { a_.set(s * x, y - .003, 0); const e = V(n.x + s * .022, n.y, n.z); span(s > 0 ? q.s1 : q.s2, a_, e); } return n; }
  for (const s of [1, -1]) { const w = s > 0 ? q.up : q.dn, r = -s * F.turn * D; w.rotation.x = r; a_.set(0, s * F.tip[0], F.tip[1]).applyAxisAngle(V(1, 0, 0), r).add(w.position); span(s > 0 ? q.s1 : q.s2, a_, n); } return n;
}
// arrows in a leather tube, for his back
export const quiver = mk => mk(k => { k.add('leather', rod([0, 0, 0], [0, .40, 0], .034, .044, 9)); k.add('wood', rod([0, .385, 0], [0, .402, 0], .047, .047, 9), rod([0, .10, 0], [0, .115, 0], .0375, .0375, 9)); for (let i = 0; i < 6; i++) { const a = i * 1.05, x = Math.sin(a) * .020, z = Math.cos(a) * .020, h = .50 + (i % 3) * .022; k.add('ply', rod([x, .30, z], [x * 1.25, h, z * 1.25], .0046, .0046, 5)); k.add(i % 2 ? 'cream' : 'red', box(.0022, .070, .024, x * 1.25, h - .045, z * 1.25, 0, a)); } });
