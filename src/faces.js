// What is particular to one model: round mudguards, lamps on the wings, grilles, the things that stand on a roof. Inspired by, never copied: no names, no badges.
import * as THREE from 'three';
import { box, rbox, rod, at } from './geo.js';
const { sin, cos, min, max, PI, abs } = Math, lerp = (a, b, t) => a + (b - a) * t, two = [1, -1], LENS = '#dcdfdb', AMB = '#c8701e', RED = '#96170f', DARK = '#131415';
const mesh = (pos, idx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
// a net of rows of points, turned so that it faces away from the point in
const net = (rows, mid) => { const n = rows[0].length, pos = rows.flat(2), idx = []; for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i + 1 < n; i++) { const a = j * n + i; idx.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); } const g = mesh(pos, idx), N = g.attributes.normal, P = g.attributes.position; let d = 0; for (let i = 0; i < P.count; i++) d += (P.getX(i) - mid[0]) * N.getX(i) + (P.getY(i) - mid[1]) * N.getY(i) + (P.getZ(i) - mid[2]) * N.getZ(i); if (d < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals(); } return g; };
// a band along the flank from a to b: what lies on a door goes with the door when it opens
const along = (c, s, a, b, col, t, fn) => { let at = a; const go = (l, p, q) => { if (p - q > .03) c.put(l, col, t, fn(p, q)); }; if (c.near) for (const d of c.parts.doors.filter(d => d.s === s).sort((p, q) => q.z[0] - p.z[0])) { const [p, q] = d.z; if (p > at + .001 && q >= at || q >= at) continue; if (p <= b) break; go(c.sh, at, max(p, b)); go(d.body, min(at, p) - .008, max(q, b) + .008); at = max(q, b); } go(c.sh, at, b); };
// a lamp in a bowl of its own: ring, glass, bulb. tilt: how far it looks up
const lamp = (c, x, y, z, r, tilt, d, paint) => { const q = (g, o) => g.rotateX(PI / 2).translate(0, 0, o).rotateX(-tilt).translate(x, y, z), n = c.near ? 18 : 8; if (d) c.put(c.sh, ...paint, q(new THREE.CylinderGeometry(r * 1.08, r * .80, d, n), -d / 2)); c.put(c.sh, c.CHR, 0, q(new THREE.CylinderGeometry(r * 1.08, r * 1.12, .035, n), .010)); c.put(c.sh, LENS, 0, q(new THREE.CylinderGeometry(r * .78, r * .96, .030, n), .030)); if (c.near) { c.put(c.sh, '#a9aeb0', 0, q(new THREE.CylinderGeometry(r * .70, r * .72, .004, n), .047)); c.put(c.sh, '#f2f0e4', 0, q(new THREE.CylinderGeometry(r * .34, r * .36, .004, 10), .050)); } (c.parts.lampG ??= []).push(q(new THREE.CylinderGeometry(r * .86, r * .86, .004, 14), .054)); };
// half an egg lying in the paint, and the end of an exhaust pipe, wide or round
const egg = (x, y, z, n) => new THREE.SphereGeometry(1, n, max(5, n >> 1)).scale(x, y, z), tip = (x, y, z, k) => new THREE.CylinderGeometry(.030, .030, .10, 12).rotateX(PI / 2).scale(k, k > 1 ? 1 : k, 1).translate(x, y, z);
const tail = (c, ...g) => (c.parts.tailG ??= []).push(...g.map(q => q.clone().scale(1.02, 1.02, 1.004)));

export const EXTRA = {
  // four round mudguards bolted on from outside, a running board between them, lamps on the front ones
  beetle(c) {
    const { K, W, put, coat, sh, near, CHR, PLA, RUB, hug, stud, lidP, hoodP, no } = c, X = .775, n = near ? 14 : 7, m = near ? 5 : 2;
    for (const s of two) {
      for (const [e, zc] of [[1, K.axle[0]], [-1, K.axle[1]]]) {
        // round the wheel from its foot by the sill to the one under the bumper, a quarter of an ellipse across
        const rows = [], lip = []; for (let j = 0; j <= m; j++) { const t = j / m * PI / 2, row = []; for (let i = 0; i <= n; i++) { const a = lerp(-.10, PI + .04, i / n), up = max(0, sin(a)), R = K.ar + lerp(.02, .165, cos(t)) * (.55 + .45 * up), y = K.sill + sin(a) * R, z = zc + e * -cos(a) * R * (cos(a) < 0 ? 1.06 : 1.0), w = W(z, max(K.sill, y)) - .03, out = lerp(w, X - .07 * abs(cos(a)) ** 4, sin(t)); row.push([s * out, y, z]); if (j === m) lip.push([s * (out - .035), y - sin(a) * .012, z]); } rows.push(row); }
        const mid = [s * .3, K.sill, zc]; coat(sh, 'body', net(rows, mid)); if (near) { put(sh, '#161617', 0, net([rows.at(-1), lip], [s * 2, K.sill, zc])); }
      }
      const a = K.axle[0] - K.ar - .02, b = K.axle[1] + K.ar + .02; put(sh, RUB, 0, box(.20, .035, a - b, s * .655, K.sill - .015, (a + b) / 2)); if (near) put(sh, CHR, 0, box(.012, .020, a - b, s * .757, K.sill - .010, (a + b) / 2));
      lamp(c, s * .575, .690, 1.545, .098, .24, .20, c.P_('body')); if (near) put(sh, AMB, 0, rbox(.055, .045, .12, .02, s * .575, .815, 1.34, -.2));
      const t = rbox(.095, .185, .05, .03, s * .605, .62, -1.625, .32); put(sh, RED, 0, t); tail(c, t); if (near) { put(sh, CHR, 0, rbox(.110, .200, .04, .03, s * .605, .62, -1.610, .32)); put(sh, AMB, 0, rbox(.085, .045, .05, .015, s * .605, .692, -1.606, .32)); }
      // a blade of chrome in front and behind, with two horns
      for (const [e, z, y] of [[1, 1.86, K.bumper], [-1, -1.90, K.bumper + .02]]) { if (e > 0 ? no('front') : no('rear')) continue; if (s > 0) { const P = [[-.74, z - e * .20], [-.66, z - e * .05], [-.35, z], [.35, z], [.66, z - e * .05], [.74, z - e * .20]]; put(sh, CHR, 0, P.slice(1).map((p, i) => { const q = P[i], dx = p[0] - q[0], dz = p[1] - q[1], l = Math.hypot(dx, dz); return at(rbox(l + .012, .085, .028, .010), (p[0] + q[0]) / 2, y, (p[1] + q[1]) / 2, 0, -Math.atan2(dz, dx)); })); put(sh, '#3a3b3d', 0, two.map(s => box(.04, .05, .24, s * .34, y, z - e * .13))); } put(sh, CHR, 0, rbox(.045, .17, .05, .018, s * .34, y + .02, z + e * .018)); }
    }
    if (near) {
      // the strip and handle on the front lid, slots for air in the back one
      put(hoodP.body, CHR, 0, c.over(3, [-.012, .012], .006), c.over(4, [-.012, .012], .006), hug(1, -.06, .06, .60, .63, .022, 2)); { const i = c.K.T.indexOf('lid'), a = c.S[i], d = c.S[i + 1]; for (let k = 0; k < 7; k++) { const u = .16 + k * .085, y = lerp(a[1], d[1], u) + .05, z = lerp(a[0], d[0], u) - .055 - .03 * u; for (const s of two) put(lidP.body, '#101112', 0, box(.20, .012, .012, s * .15, y, z, .7)); } } put(lidP.body, CHR, 0, rbox(.10, .035, .05, .012, 0, .735, -1.755));
      put(sh, '#77797b', 0, two.map(s => rod([s * .16, .34, -1.60], [s * .16, .335, -1.93], .022, .022, 8))); put(sh, '#0b0b0c', 0, two.map(s => rod([s * .16, .335, -1.925], [s * .16, .335, -1.934], .016, .016, 8)));
    }
  },
  // egg shaped lamps lying in the wings with the indicator running into them, one smooth piece in front and behind, slots over the engine
  nine(c) {
    const { K, W, put, coat, sh, near, hug, lidP, S, kit, no, face } = c, F = '#0d0e0f';
    for (const s of two) {
      const at = (g, x, y, z) => g.rotateY(s * .34).rotateX(.34).translate(s * x, y, z), e = at(egg(.112, .060, .220, near ? 16 : 8), .600, .722, 1.735); put(sh, '#cfd2cf', 0, e); (c.parts.lampG ??= []).push(at(egg(.085, .056, .110, 12), .592, .734, 1.772));
      if (near) { put(sh, '#2b2d2f', 0, at(egg(.120, .050, .230, 16), .602, .718, 1.732)); put(sh, '#f4f2e8', 0, at(egg(.052, .052, .066, 10), .585, .738, 1.765)); put(sh, AMB, 0, at(egg(.062, .048, .062, 10), .648, .706, 1.855)); }
      const X = (a, b) => s > 0 ? [a, b] : [-b, -a], r = hug(-1, ...X(.43, .775), .655, .775, .014, 4); put(sh, RED, 0, r); tail(c, ...[hug(-1, ...X(.44, .60), .665, .715, .018, 2), hug(-1, ...X(.64, .76), .665, .765, .018, 2)].flat()); if (near) { put(sh, '#d6d0c8', 0, hug(-1, ...X(.43, .775), .752, .778, .018, 4), hug(-1, ...X(.52, .63), .705, .752, .018, 2)); put(sh, AMB, 0, box(.012, .075, .10, s * (W(-1.72, .72) + .003), .72, -1.72)); }
      if (near && !no('front')) { put(sh, F, 0, hug(1, ...X(.34, .69), .345, .435, .010, 4)); put(sh, '#2c2e31', 0, hug(1, ...X(.35, .68), .385, .395, .016, 4)); put(sh, AMB, 0, box(.012, .035, .11, s * (W(1.55, .56) + .004), .58, 1.56)); }
      if (near) { put(sh, '#a4a7a9', 0, tip(s * .50, .315, -2.00, 1.5)); put(sh, '#08090a', 0, tip(s * .50, .315, -2.045, 1.2)); for (const e of [1, -1]) { const y = e > 0 ? .505 : .505; if (e > 0) put(sh, '#1a1b1c', 0, hug(1, ...X(0, .70), y - .004, y + .003, .004, 4)); else put(sh, '#1a1b1c', 0, hug(-1, ...X(0, .74), .615, .622, .004, 4)); } }
    }
    if (near) { if (!no('front')) put(sh, F, 0, hug(1, -.30, .30, .335, .445, .010, 4)); put(sh, '#111213', 0, hug(-1, -.66, .66, .29, .335, .006, 5)); c.PLATE(-1, .525, .016);
      const i = K.T.indexOf('lid'), a = S[i], d = S[i + 1]; for (let k = 0; k < 10; k++) { const u = .20 + k * .068, y = lerp(a[1], d[1], u) + .035, z = lerp(a[0], d[0], u) - .035; put(lidP.body, '#101112', 0, box(.74 - k * .010, .010, .014, 0, y, z, .30)); } if (!kit.wing) put(lidP.body, RED, 0, rbox(.24, .022, .03, .008, 0, 1.055, -1.262, .3)); } else c.PLATE(-1, .525, .016);
  },
  // two flat slits for the indicators over a small mouth like a smile, and a lid on each side of the bonnet with a round lamp under it
  roadster(c) {
    const { K, W, put, coat, sh, near, hug, PLA, P_, no, face, top } = c, F = '#0d0e0f';
    if (near && !no('front')) { for (const [a, b, y0, y1] of [[-.42, .42, .315, .425], [-.52, -.42, .335, .405], [.42, .52, .335, .405]]) put(sh, F, 0, hug(1, a, b, y0, y1, .020, 4)); put(sh, '#1a1b1c', 0, hug(1, -.72, .72, .497, .503, .004, 6)); } else if (!near) put(sh, F, 0, hug(1, -.46, .46, .325, .42, .008, 2));
    for (const s of two) { const X = (a, b) => s > 0 ? [a, b] : [-b, -a]; put(sh, LENS, 0, hug(1, ...X(.37, .60), .555, .605, .014, 3)); put(sh, AMB, 0, box(.012, .045, .12, s * (W(1.52, .54) + .004), .55, 1.52), box(.012, .035, .10, s * (W(-1.56, .58) + .004), .56, -1.56)); if (near) put(sh, AMB, 0, hug(1, ...X(.56, .64), .555, .605, .017, 1));
      // an oval behind: red, amber in its middle, a white round one further in
      put(sh, RED, 0, hug(-1, ...X(.36, .68), .625, .745, .014, 4)); tail(c, ...[hug(-1, ...X(.38, .48), .640, .73, .018, 1)].flat()); if (near) { put(sh, AMB, 0, hug(-1, ...X(.58, .67), .637, .733, .018, 1)); put(sh, '#d6d0c8', 0, hug(-1, ...X(.50, .565), .645, .725, .018, 1)); }
      // the lid of the lamp: [the part, where it turns]
      const zc = 1.47, yc = .722, x = s * .475, L = []; { const g = rbox(.245, .030, .20, .012, x, yc + .004, zc, .17); coat(L, 'hood', g); put(L, '#17181a', 0, new THREE.CylinderGeometry(.098, .10, .10, near ? 18 : 8).rotateX(0).translate(x, yc - .065, zc + .005)); put(L, '#b9bcbe', 0, new THREE.CylinderGeometry(.092, .092, .012, near ? 16 : 8).translate(x, yc - .118, zc + .005)); put(L, LENS, 0, new THREE.CylinderGeometry(.080, .084, .012, near ? 16 : 8).translate(x, yc - .124, zc + .005)); } (c.parts.pops ??= []).push({ body: near ? L : [], glass: [], hinge: [x, yc - .02, zc - .10] }); if (!near) put(sh, ...P_('hood'), rbox(.245, .030, .20, .012, x, yc + .004, zc, .17)); else put(sh, '#1a1b1c', 0, rbox(.262, .006, .218, .003, x, yc + .006, zc, .17));
      (c.parts.lampG ??= []).push(new THREE.CylinderGeometry(.082, .082, .006, 16).rotateX(PI / 2).translate(x, yc + .078, zc - .10 + .135)); }
    if (near) { put(sh, '#1a1b1c', 0, hug(-1, -.72, .72, .595, .601, .004, 6)); c.PLATE(-1, .665, .014); put(sh, '#8b8d8f', 0, tip(-.42, .30, -1.84, 1)); put(sh, '#08090a', 0, tip(-.42, .30, -1.88, .8)); } else c.PLATE(-1, .665, .014);
  },
  // a wide dark mouth with a lamp at each end and one outside it, three upright bars of light behind
  pony() {}, muscle(c) {
    const { K, W, put, coat, sh, near, CHR, PLA, hug, stud, lift, P_, kit, hoodP, over, S } = c, y0 = .545, y1 = .735, gw = .60;
    put(sh, '#0e0f10', 0, hug(1, -gw, gw, y0, y1, .012, 6)); if (near) { for (let i = 0; i < 6; i++) put(sh, '#2c2e31', 0, hug(1, -gw + .02, gw - .02, y0 + .022 + i * .028, y0 + .028 + i * .028, .018, 6)); for (const y of [y0, y1 - .012]) put(sh, CHR, 0, hug(1, -gw - .01, gw + .01, y, y + .012, .024, 6)); put(sh, CHR, 0, rbox(.16, .045, .03, .012, 0, .64, c.face(1, 0, .64) + .03)); }
    for (const s of two) for (const [x, r] of [[.715, .088], [.47, .070]]) { const y = .64; put(sh, near ? CHR : '#55585a', 0, stud(1, s * x, y, r * 1.14, .020, .04, near ? 18 : 8)); put(sh, LENS, 0, stud(1, s * x, y, r, .032, .04, near ? 16 : 8)); c.parts.lampAt0 ??= []; c.parts.lampAt0.push([s * x, y, r * .9]); if (near) { put(sh, '#a9aeb0', 0, stud(1, s * x, y, r * .74, .036, .01, 14)); put(sh, '#f2f0e4', 0, stud(1, s * x, y, r * .40, .039, .01, 10)); } }
    for (const s of two) for (let i = 0; i < 3; i++) { const x = .44 + i * .125, g = hug(-1, s > 0 ? x : -x - .085, s > 0 ? x + .085 : -x, .765, .890, .020, 1); put(sh, RED, 0, g); g.forEach?.(q => tail(c, q)); if (near) put(sh, '#17181a', 0, hug(-1, s > 0 ? x - .010 : -x - .095, s > 0 ? x + .095 : -x + .010, .755, .900, .010, 1)); }
    if (near) {
      put(sh, '#1c1d1f', 0, hug(-1, -.38, .38, .775, .88, .008, 2)); put(sh, CHR, 0, c.parts.stud ? null : stud(-1, 0, .828, .045, .026, .02));
      // a dark mouth in each flank behind the door, a crease leading to it, and two pipes
      for (const s of two) { put(sh, '#111213', 0, lift([[-.60, .66], [-.80, .68], [-.80, .80], [-.60, .84]], s, .006)); coat(sh, 'body', lift([[-.56, .64], [-.60, .66], [-.60, .84], [-.56, .86]], s, .030), null); along(c, s, .98, -.56, ...P_('body'), (a, b) => lift([[a, .700], [b, .700], [b, .712], [a, .712]], s, .006)); }
      put(sh, '#8b8d8f', 0, two.map(s => rod([s * .52, .28, -1.9], [s * .52, .275, -2.30], .032, .032, 9))); put(sh, '#0b0b0c', 0, two.map(s => rod([s * .52, .275, -2.296], [s * .52, .275, -2.304], .025, .025, 9)));
      if (!kit.hood) { const z = [1.46, .98], y = z => lerp(.885, .935, (1.55 - z) / .81) + .030, g = rbox(.44, .055, z[0] - z[1], .018, 0, y(1.22) + .015, 1.22, .055); coat(hoodP.body, 'hood', g); put(hoodP.body, '#0e0f10', 0, box(.36, .030, .01, 0, y(1.46) + .018, 1.462)); }
      if (!c.o.art && !c.o.two) for (const e of two) for (let i = 0; i < c.K.T.length; i++) { const t = c.K.T[i]; if (!/hood|roof|lid/.test(t)) continue; const W0 = [e * .11, e * .32].sort((a, b) => a - b), q = over(i, W0, .004); put(t === 'hood' ? hoodP.body : t === 'lid' ? c.lidP.body : sh, '#e4e0d4', 0, q); }
    }
  },
  // round lamps and five slots in one dark mask, gutters, hinges on the tailgate
  jimny(c) {
    const { K, put, coat, sh, near, CHR, PLA, hug, stud, roof, W, lidP } = c, xm = .70; put(sh, '#17181a', 0, hug(1, -xm, xm, .745, .985, .008, 2));
    for (const s of two) { const x = s * .575, y = .865; put(sh, near ? '#4a4d50' : DARK, 0, stud(1, x, y, .108, .020, .04, near ? 18 : 8)); put(sh, LENS, 0, stud(1, x, y, .092, .030, .04, near ? 16 : 8)); (c.parts.lampAt0 ??= []).push([x, y, .084]); if (near) { put(sh, '#a9aeb0', 0, stud(1, x, y, .070, .034, .01, 14)); put(sh, '#f2f0e4', 0, stud(1, x, y, .038, .037, .01, 10)); } put(sh, AMB, 0, stud(1, s * .725, .885, .030, .016, .03, near ? 10 : 6)); }
    for (let i = 0; i < (near ? 5 : 0); i++) { const x = -.30 + i * .15; put(sh, '#07080a', 0, hug(1, x - .045, x + .045, .785, .945, .014, 1)); put(sh, '#5b5f62', 0, hug(1, x - .054, x - .045, .778, .952, .022, 1), hug(1, x + .045, x + .054, .778, .952, .022, 1)); }
    for (const s of two) { const X = (a, b) => s > 0 ? [a, b] : [-b, -a], by = K.bumper; if (!c.no('rear')) { put(sh, RED, 0, hug(-1, ...X(.46, .74), by - .055, by + .055, .096, 1)); tail(c, ...[hug(-1, ...X(.47, .58), by - .045, by + .045, .100, 1)].flat()); if (near) { put(sh, AMB, 0, hug(-1, ...X(.60, .665), by - .045, by + .045, .100, 1)); put(sh, '#d6d0c8', 0, hug(-1, ...X(.668, .73), by - .045, by + .045, .100, 1)); } } } c.PLATE(-1, K.bumper, .104);
    if (near) for (const s of two) { put(sh, '#1d1e20', 0, rod([s * (W(-.5, roof - .05) + .012), roof - .02, .42], [s * (W(-.5, roof - .05) + .012), roof - .02, -1.60], .012, .012, 5)); } put(lidP.body, near ? PLA : PLA, 0, near ? [.85, 1.25].map(y => box(.10, .05, .03, .70, y, c.face(-1, .7, y) - .012)) : null);
  },
  // swept lamps with a grille of upright chrome teeth between them, a deep dark mouth with a silver chin, rails on a black roof
  vitara(c) {
    const { put, sh, near, coat, hug, PLA, CHR, roof, W, no, lidP, lift, stud } = c, F = '#101113', SIL = '#a3a7a9';
    for (const s of two) {
      const X = (a, b) => s > 0 ? [a, b] : [-b, -a];
      if (near) put(sh, F, 0, hug(1, ...X(.40, .80), .795, .945, .008, 5)); put(sh, LENS, 0, hug(1, ...X(.43, .785), .815, .925, .016, near ? 5 : 2)); (c.parts.lampAt0 ??= []).push([...X(.46, .62), .83, .91]); if (near) { put(sh, '#f4f2e8', 0, stud(1, s * .51, .87, .042, .022, .01, 14)); put(sh, '#8d9294', 0, hug(1, ...X(.43, .785), .918, .93, .020, 5), hug(1, ...X(.58, .785), .812, .826, .020, 3)); put(sh, AMB, 0, hug(1, ...X(.74, .79), .84, .90, .019, 1)); }
      // the lamps behind reach round onto the lid
      put(sh, RED, 0, hug(-1, ...X(.60, .785), .80, .965, .012, 2)); tail(c, ...[hug(-1, ...X(.62, .775), .83, .90, .016, 2)].flat()); put(near ? lidP.body : sh, RED, 0, hug(-1, ...X(.44, .595), .82, .935, .016, 2)); put(sh, RED, 0, lift([[-1.80, .965], [-1.984, .965], [-2.032, .82], [-1.90, .82]], s, .010));
      if (near) { if (!no('front')) { put(sh, '#2a2c2e', 0, stud(1, s * .655, .60, .072, .010, .03, 16)); put(sh, LENS, 0, stud(1, s * .655, .60, .046, .018, .03, 14)); put(sh, SIL, 0, hug(1, ...X(.42, .80), .435, .470, .034, 4), hug(1, ...X(.755, .80), .47, .66, .026, 1)); put(sh, '#e6e6df', 0, hug(1, ...X(.735, .758), .50, .64, .026, 1)); } put(sh, '#7a1712', 0, hug(-1, ...X(.60, .74), .55, .58, .060, 2)); along(c, s, .84, -.84, PLA, 0, (a, b) => lift([[a, .44], [b, .44], [b, .50], [a, .50]], s, .012)); if (!c.no('roof')) { put(sh, '#b4b8ba', 0, rod([s * .53, roof + .050, .02], [s * .53, roof + .045, -1.30], .014, .014, 6), rod([s * .53, roof + .050, .02], [s * .55, roof - .005, .20], .014, .012, 6), rod([s * .53, roof + .045, -1.30], [s * .54, roof - .03, -1.46], .014, .012, 6)); } put(sh, '#8d9294', 0, box(.010, .05, .13, s * (W(1.0, .99) + .006), 1.0, .99)); }
    }
    put(sh, F, 0, hug(1, -.40, .40, .80, .945, .010, 5)); if (near) { for (let i = 0; i < 4; i++) put(sh, '#33363a', 0, hug(1, -.39, .39, .815 + i * .034, .821 + i * .034, .014, 5)); for (const x of [-.34, -.235, -.13, .13, .235, .34]) put(sh, CHR, 0, hug(1, x - .019, x + .019, .812, .935, .022, 1)); put(sh, CHR, 0, hug(1, -.42, .42, .938, .948, .022, 6)); }
    if (!no('front')) { put(sh, F, 0, hug(1, -.52, .52, .42, .70, .008, 6)); put(sh, PLA, 0, hug(1, -.80, .80, .385, .435, .030, 8)); if (near) { for (let i = 0; i < 3; i++) put(sh, '#33363a', 0, hug(1, -.50, .50, .60 + i * .03, .607 + i * .03, .014, 5)); put(sh, SIL, 0, hug(1, -.46, .46, .455, .468, .020, 6)); } }
    if (!no('rear')) { put(sh, PLA, 0, hug(-1, -.80, .80, .40, .625, .045, 8)); if (near) put(sh, '#6d7174', 0, hug(-1, -.56, .56, .42, .475, .056, 6)); } c.PLATE(-1, .80, .016); if (near) { put(lidP.body, '#111', 0, rod([0, 1.11, -1.985], [.30, 1.19, -1.945], .008, .006, 4)); coat(lidP.body, 'roof', rbox(1.10, .025, .16, .010, 0, 1.545, -1.70, -.12)); put(lidP.body, '#5d120c', 0, rbox(.26, .018, .02, .006, 0, 1.53, -1.775)); }
  },
  // shutters down both sides and behind, a white band, the ladder, hose reels, and blue lights over the cab
  fire(c) {
    const { K, W, put, sh, near, CHR, PLA, hug, stud, lift, roof, Z2, parts } = c, SIL = '#a5a9aa', sheet = (a, b, y0, y1, s, off) => { const L = [], n = near ? Math.ceil((a - b) / .45) : 1, ys = [y0, ...(near ? [.9, 1.05, K.belt * .8, 1.36, K.belt] : []).filter(y => y > y0 + .02 && y < y1 - .02), y1]; for (let i = 0; i < n; i++) for (let j = 0; j + 1 < ys.length; j++) { const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n); L.push(lift([[p, ys[j]], [q, ys[j]], [q, ys[j + 1]], [p, ys[j + 1]]], s, off)); } return L; }, bays = [[.44, -.62, .98], [-.68, -1.26, .98], [-2.50, -3.38, .98], [-1.30, -2.44, 1.42]];
    for (const s of two) {
      for (const [a, b, y0] of bays) { put(sh, SIL, 0, sheet(a, b, y0, 1.51, s, .008), sheet(a, b, 1.53, 2.36, s, .008)); if (!near) continue; for (let y = y0 + .06; y < 2.34; y += .085) if (abs(y - 1.52) > .02) put(sh, '#85898a', 0, lift([[a, y], [b, y], [b, y + .012], [a, y + .012]], s, .012)); put(sh, '#2b2d2f', 0, lift([[a - .2, y0 + .03], [b + .2, y0 + .03], [b + .2, y0 + .06], [a - .2, y0 + .06]], s, .020)); for (const z of [a, b]) put(sh, '#3a3c3e', 0, lift([[z + .018, y0], [z - .018, y0], [z - .018, 1.51], [z + .018, 1.51]], s, .016), lift([[z + .018, 1.53], [z - .018, 1.53], [z - .018, 2.36], [z + .018, 2.36]], s, .016)); }
      along(c, s, 3.44, .58, '#e4e0d4', 0, (a, b) => sheet(a, b, 1.20, 1.32, s, .012)); along(c, s, 3.44, .58, '#d8b020', 0, (a, b) => sheet(a, b, 1.155, 1.185, s, .012)); put(sh, '#e4e0d4', 0, sheet(.58, -1.24, .84, .94, s, .012), sheet(-2.54, -3.44, .84, .94, s, .012));
      put(sh, '#5d6163', 0, [[1.32, .46]].map(([z, y]) => box(.20, .03, .80, s * (K.w - .04), y, z))); if (near) put(sh, '#1a1b1d', 0, [[1.32, .46]].map(([z, y]) => box(.18, .006, .76, s * (K.w - .04), y + .018, z)));
      // hand rails up the crew door, a coil of hose behind the cab
      if (near) { put(sh, CHR, 0, rod([s * (W(.70, 1.6) + .05), 1.15, .74], [s * (W(.70, 2.1) + .05), 2.2, .74], .016, .016, 6)); put(sh, '#3b3e41', 0, box(.03, .03, 5.6, s * 1.06, roof + .10, -.55)); for (const z of [2.2, 1, -.3, -1.6, -3.2]) put(sh, '#3b3e41', 0, box(.03, .10, .03, s * 1.06, roof + .05, z)); }
    }
    // the shutter at the back, with the pump under it
    put(sh, SIL, 0, box(1.66, 1.30, .02, 0, 1.68, Z2 - .045)); if (near) { for (let y = 1.07; y < 2.3; y += .085) put(sh, '#85898a', 0, box(1.66, .012, .012, 0, y, Z2 - .058)); put(sh, '#2b2d2f', 0, box(.5, .035, .03, 0, 1.06, Z2 - .065), box(1.72, .04, .03, 0, 2.35, Z2 - .05)); for (const x of [-.45, 0, .45]) put(sh, x ? '#b02018' : '#8f9396', 0, new THREE.CylinderGeometry(.075, .085, .12, 10).rotateX(PI / 2).translate(x, .84, Z2 - .08)); for (const s of two) put(sh, CHR, 0, rod([s * .98, .8, Z2 - .08], [s * .98, 2.4, Z2 - .08], .018, .018, 6)); }
    // the ladder, lying on its frame, and the blue bar
    for (const s of two) put(sh, '#c3c7c9', 0, box(.05, .10, 5.6, s * .24 - .35, roof + .26, -.35)); if (near) { for (let z = 2.3; z > -3.1; z -= .30) put(sh, '#aeb2b4', 0, rod([-.59, roof + .26, z], [-.11, roof + .26, z], .016, .016, 5)); for (const z of [1.9, -2.9]) put(sh, '#3b3e41', 0, box(1.9, .05, .06, 0, roof + .17, z), box(.05, .14, .06, .8, roof + .10, z), box(.05, .14, .06, -.8, roof + .10, z)); put(sh, '#8a8378', 0, [0, 1, 2].map(i => new THREE.TorusGeometry(.20 + i * .055, .032, 6, 16).rotateX(PI / 2).translate(.56, roof + .09 + i * .02, -1.4))); put(sh, '#b02018', 0, rbox(.62, .22, .80, .03, .56, roof + .14, .6)); }
    if (!c.no('roof')) { put(sh, '#1d1f22', 0, box(1.7, .05, .26, 0, roof + .03, 2.86)); const g = two.map(s => rbox(.52, .13, .24, .04, s * .56, roof + .12, 2.86)); put(sh, '#1f4fb0', 0, g); put(sh, '#d9dcd8', 0, rbox(.50, .11, .22, .03, 0, roof + .11, 2.86)); parts.blue = g.map(q => q.clone()); }
    // the front: lamps in a white bumper band, a grille, the word nobody can misread is left to the colour
    for (const s of two) { const X = (a, b) => s > 0 ? [a, b] : [-b, -a]; put(sh, DARK, 0, hug(1, ...X(.64, 1.08), .87, 1.09, .006, 2)); put(sh, LENS, 0, hug(1, ...X(.66, .96), .89, 1.07, .018, 2)); (c.parts.lampAt0 ??= []).push([...X(.68, .94), .905, 1.055]); put(sh, AMB, 0, hug(1, ...X(.98, 1.07), .89, 1.07, .016, 1)); if (near) put(sh, '#f2f0e4', 0, stud(1, s * .74, .98, .060, .026, .01), stud(1, s * .88, .98, .060, .026, .01)); }
    put(sh, DARK, 0, hug(1, -.58, .58, .88, 1.10, .006, 3)); if (near) { for (let i = 0; i < 4; i++) put(sh, '#77807c', 0, hug(1, -.56, .56, .90 + i * .052, .912 + i * .052, .018, 3)); put(sh, '#e4e0d4', 0, hug(1, -1.06, 1.06, 1.20, 1.34, .006, 6)); }
  },
};
delete EXTRA.pony;
