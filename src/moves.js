// The moves of a fight: cuts from every side, stabs, punches, knees and kicks, boots on a head, and a hand over a mouth from behind.
// What follows what, and how a body takes each of them. Hung into the tables of anims.js.
import { ANIMS, HELD, fist, front, knuckle, guard, punch, UP, KF, EF, ET, KT, hold, clamp, lerp, ss, k, gripOf } from './anims.js';
import { WEAPONS } from './sim.js';
const { sin, cos, PI, max, min, abs, random } = Math, norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)), stand = (p, t) => ANIMS.idle.f(p, t);
// how far this one blow is turned from the book, so that no two are the same, and from which side he is being hit
export const VARY = { r: 0, side: 1, how: 0 };
// the other way about: left for right
export function mirror(p) { for (const n in p) if (/^(f|k|cl|cf|h|e|t|w|v|c|th|o|q|fd|td)L/.test(n)) { const m = n.replace(/^(f|k|cl|cf|h|e|t|w|v|c|th|o|q|fd|td)L/, '$1R'), a = p[n]; p[n] = p[m]; p[m] = a; } for (const s of 'LR') for (const n of ['o', 'fd', 'td']) p[n + s + 'x'] *= -1; for (const n of ['hipX', 'hipRY', 'hipRZ', 'spRY', 'spRZ', 'hdRY', 'hdRZ']) p[n] *= -1; }
const still = p => { stand(p, 0); p.hipRZ = p.hipX = p.spRZ = p.hipRY = p.spRY = p.hdRY = p.breath = 0; };
const chest = p => [p.hipX, 1.468 + p.hipY, p.hipZ + .02];
// the feet under a blow: the lead foot goes forward with it, the other comes up on its ball. The weight drops into a cut from above and comes up with one from below
function feet(p, t, [a, b, c, d], lead, dy, far = 1) {
  const o = lead === 'L' ? 'R' : 'L', up = max(0, dy), dn = max(0, -dy); p.fLx = .16; p.fRx = .17; p.kL = p.kR = .3; p.fLw = .1; p.fRw = .1; p['f' + o + 'w'] = .55; p['f' + lead + 'z'] = k(t, 0, .03, a, .02, b, .30 * far, d, .2 * far); p['f' + lead + 'y'] = .098 + .05 * sin(PI * clamp((t - a) / (b - a))); p['f' + o + 'z'] = -.14; p['f' + o + 'p'] = k(t, a, 0, b, .5, c, .55, d, .1); p['f' + o + 'y'] = .098 + k(t, a, 0, b, .05, c, .055, d, .008);
  p.hipY = k(t, 0, -.03, a, -.07 - .10 * up, b, -.10 - .02 * dn, c, -.13 + .09 * up, d, -.05); p.hipZ = k(t, 0, 0, a, -.06, b, .10, c, .13, d, .05);
}
// One cut. D: the way it travels as he sees it, [+ his left, + up]. S: [drawn back, lands, followed through, home]. The weapon turns in the plane that runs forward and along D:
// back over his shoulder, out in front of him, and past. Whatever leads, leads: the edge looks the way it goes
function cut(p, t, { D, S, two = 0, lead = 'L', reach = 1 }, E) {
  const r = VARY.r, cr = cos(r), sr = sin(r), [dx, dy] = norm([D[0] * cr - D[1] * sr, D[1] * cr + D[0] * sr]), [a, b, c, d] = S, e = E ? 2 : 0, R = HELD[two ? 'two' : 'one'], g0 = R.up[e], q0 = R.up[e + 1]; still(p); feet(p, t, S, lead, dy); const turn = E ? .4 : 1;
  p.hipRY = dx * k(t, 0, 0, a, -.46, b, .20, c, .42, d, 0) * turn; p.spRY = dx * k(t, 0, 0, a, -.60, b, .33, c, .70, d, 0) * turn; p.hdRY = -(p.hipRY + p.spRY) * .84; p.spRX = k(t, 0, .05, a, .04 + dy * .24 + .10 * max(0, dy), b, .22 - dy * .19, c, .30 - dy * .30, d, .08) * turn; p.hdRX = -p.spRX * .6; p.spRZ = k(t, a, -.09 * dx, b, .10 * dx, d, 0) * turn;
  const th = k(t, 0, e ? -1.0 : -1.7, a, e ? -1.3 : two ? -2.35 : -2.25, b, -.04, c, e ? 1.15 : 1.35, d, e ? 1.7 : 2.1), l = k(t, 0, 0, a * .8, 1, c, 1, d, 0), C = cos(th), N = sin(th); let q = norm(mix(q0, [dx * N, dy * N, C], l)), f = mix(R.fd, [dx * C, dy * C, -N], l);
  const P = e ? [[-.07 - dx * .17, -.10 - dy * .15, .40], [-.05, -.12, .52 * reach], [-.05 + dx * .20, -.13 + dy * .13, .46]] : [[-.07 - dx * (two ? .20 : .28), -.01 - dy * .30, dx > 0 ? .08 : .22], [-.03 - dx * .02, (two ? -.20 : -.14) + .03 * dy, .47 * reach], [-.03 + dx * .26, -.16 + dy * .27, .29]], g = [0, 1, 2].map(i => k(t, 0, g0[i], a, P[0][i], b, P[1][i], c, P[2][i], d, g0[i])), B = E ? front(p, E.eye, E.pitch) : { at: chest(p), turn: v => v }, at = v => B.turn(v).map((x, i) => x + B.at[i]);
  fist(p, 'R', 1, at(g), B.turn(f), B.turn(q)); p.eRx = .85; p.eRy = k(t, 0, -.3, a, dx < -.3 ? .25 : -.1 - dy * .3, b, -.15, c, dx > 0 ? .3 : -.3, d, -.3); p.clR = k(t, 0, 0, a, .16 - .14 * dy, b, .05, d, 0); p.thR = .95;
  if (two) { fist(p, 'L', 1, at(g.map((v, i) => v - q[i] * .165)), B.turn(mix([-.5, 0, 1], [-f[0], f[1], abs(f[2]) + .5], .35)), B.turn(q)); p.eLx = .85; p.eLy = -.4; }
  else { p.hLx = k(t, 0, .06, a, .05, b, .22, c, .26, d, .08); p.hLy = k(t, 0, -.3, a, -.16, b, -.32, c, -.34, d, -.4); p.hLz = k(t, 0, .2, a, .34, b, .06, c, -.10, d, .1); p.eLx = .8; p.cL = .6; }
}
// The point first. low: into the belly, from underneath. two: the head of a long weapon driven into a face with both hands
function stab(p, t, { S, low = 0, two = 0, lead = 'L' }, E) {
  const [a, b, c, d] = S, r = VARY.r * .3, e = E ? 2 : 0, R = HELD[two ? 'two' : 'one'], g0 = R.up[e], q0 = R.up[e + 1], x = k(t, 0, 0, a, -1, b, 1, c, .9, d, 0), X = max(0, x), n = max(0, -x), turn = E ? .35 : 1; still(p); feet(p, t, S, lead, low ? .7 : 0, 1.15); p.hipZ += .07 * X;
  p.hipRY = (-.30 * n + .28 * X) * turn; p.spRY = (-.46 * n + .46 * X) * turn; p.hdRY = -(p.hipRY + p.spRY) * .9; p.spRX = (.05 + (low ? .26 * n + .10 * X : .18 * X)) * turn; p.hdRX = -p.spRX * .6;
  const l = k(t, 0, 0, a, 1, c, 1, d, 0), P = e ? low ? [[-.20, -.30, .34], [-.04, -.16, .58]] : two ? [[-.18, -.17, .32], [-.03, -.11, .52]] : [[-.20, -.15, .32], [-.03, -.10, .62]] : low ? [[-.25, -.52, .00], [-.05, -.34, .50]] : two ? [[-.22, -.22, .08], [-.03, -.13, .50]] : [[-.27, -.14, .02], [-.03, -.07, .60]], g = [0, 1, 2].map(i => k(t, 0, g0[i], a, P[0][i], b, P[1][i], c, lerp(P[0][i], P[1][i], .8), d, g0[i])), B = E ? front(p, E.eye, E.pitch) : { at: chest(p), turn: v => v }, at = v => B.turn(v).map((y, i) => y + B.at[i]), q = norm(mix(q0, [r + .05, low ? lerp(.15, .55, X) : two ? .12 : .03, 1], l)), f = mix(R.fd, two ? [.9, -.3, .1] : [.55, -.8, .1], l);
  fist(p, 'R', 1, at(g), B.turn(f), B.turn(q)); p.eRx = lerp(.75, .5, X); p.eRy = -.5; p.thR = .95; p.clR = .08 * X; if (two) { fist(p, 'L', 1, at(g.map((v, i) => v - q[i] * .165)), B.turn([-.6, -.3, .8]), B.turn(q)); p.eLx = .85; p.eLy = -.4; } else { p.hLx = .02; p.hLy = -.18 - .1 * X; p.hLz = lerp(.30, .12, X); p.eLx = .8; p.cL = .6; }
}
// A fist that comes from underneath or goes in low. s: which hand, to: 'chin' or 'ribs'
function under(p, t, s, [a, b, c, d], to, E) {
  const m = s === 'L' ? 1 : -1, o = s === 'L' ? 'R' : 'L', chin = to === 'chin', x = k(t, 0, 0, a, -1, b, 1, c, chin ? 1.25 : .92, d, 0), X = clamp(x), n = clamp(-x), e = E ? 1 : 0; still(p); guard(p, 1, null, 0, 1, 0); const dip = chin ? .13 * n - .05 * X : .12 * max(n, X);
  p.spRY -= m * (.34 * X - .30 * n); p.hipRY -= m * (.30 * X - .24 * n); p.hdRY = -(p.spRY + p.hipRY) * .92; p.hipY -= dip; p.spRX += .14 * n + (chin ? -.16 * X : .16 * X); p.hdRX -= (chin ? -.05 : .12) * X; p.hipZ += .08 * X; p.spRZ -= m * .12 * (chin ? n : max(n, X)); if (s === 'R') { p.fRp += .4 * X; p.fRy += .035 * X; }
  const F = E ? EF : KF, K0 = E ? ET[s] : KT, B = E ? front(p, E.eye, E.pitch) : { at: chest(p), turn: v => v }, g0 = UP[s][e], lo = E ? [m * .17, -.28, .40] : [m * .17, -.34, .16], hi = chin ? E ? [m * .0, -.10, .50] : [m * .0, .07, .42] : E ? [m * .03, -.22, .58] : [m * .0, -.30, .48], g = x < 0 ? mix(g0, lo, n) : mix(t < b ? lo : g0, hi, t < b ? ss(a, b, t) : X); if (chin) g[1] += .12 * max(0, x - 1); else g[0] += m * .12 * sin(PI * clamp(t < b ? ss(a, b, t) : 0));
  const u = max(n * .7, X), fd = mix(F[s], chin ? [0, .95, .35] : [-m * .55, .15, .85], u), td = mix(K0, chin ? [m * .9, 0, .15] : [-m * .2, .95, 0], u); knuckle(p, s, 1, g, fd, td, B); p['e' + s + 'x'] = .6; p['e' + s + 'y'] = -.9; knuckle(p, o, 1, UP[o][e], F[o], E ? ET[o] : KT, B); p.breath = 0;
}
// The elbow goes round where a fist would be too long
function elbow(p, t, [a, b, c, d], E) {
  const x = k(t, 0, 0, a, -.5, b, 1, c, 1.1, d, 0), X = clamp(x), n = clamp(-x * 2); still(p); guard(p, 1, null, 0, 1, 0); p.spRY += .62 * X - .22 * n; p.hipRY += .46 * X - .14 * n; p.hdRY = -(p.spRY + p.hipRY) * .9; p.spRX += .12 * X; p.hipZ += .13 * X; p.fRz = lerp(p.fRz, .10, X); p.fRp += .2 * X; const B = E ? front(p, E.eye, E.pitch) : { at: chest(p), turn: v => v }, e = E ? 1 : 0;
  const g = mix(UP.R[e], E ? [.10, -.09, .42] : [.13, -.02, .20], X); knuckle(p, 'R', 1, g, mix((E ? EF : KF).R, [.95, .1, .1], X), mix(E ? ET.R : KT, [-.1, .1, -.95], X), B); p.eRx = lerp(.55, .75, X); p.eRy = lerp(-.9, .25, X); p.eRz = lerp(-1, 1.3, X); p.clR = .2 * X; knuckle(p, 'L', 1, UP.L[e], (E ? EF : KF).L, E ? ET.L : KT, B);
}
// both hands pull him down, the knee comes up to meet him
function knee(p, t, [a, b, c, d], E) {
  const g = k(t, 0, 0, a, 1, c, 1, d, 0), x = k(t, a, 0, b, 1, c, .7, d, 0); still(p); guard(p, 1 - g * .5, null, 0, 1, 0); p.fLx = .09; p.fLz = .04; p.hipX = .05 * g; p.fRx = .11; p.fRz = lerp(-.24, .33, x); p.fRy = .098 + .50 * x + .05 * g; p.fRp = .5 * g + .5 * x; p.kR = .1; p.hipRX = -.16 * x; p.hipZ = .10 * x; p.hipY = -.05 * g + .03 * x; p.spRX = .10 + .18 * x; p.hipRY = .18 * x; p.spRY = -.08 * g; p.hdRY = 0; p.hdRX = -.1;
  const B = E ? front(p, E.eye, E.pitch) : { at: chest(p), turn: v => v }; for (const [s, m] of [['L', 1], ['R', -1]]) knuckle(p, s, max(g, .01), mix(E ? [m * .14, -.13, .52] : [m * .11, .03, .46], E ? [m * .12, -.25, .42] : [m * .11, -.26, .24], x), [-m * .3, -.2, 1], [-m * .6, .7, 0], B);
}
// the sole of the boot, straight ahead. low: a swing of the foot at a head near the ground
function kick(p, t, [a, b, c, d], low) {
  const u = k(t, 0, 0, a, 1, c, .8, d, 0), x = k(t, a, 0, b, 1, c, .9, c + (d - c) * .5, 0); still(p); if (!low) guard(p, 1, null, 0, 1, 0); p.hipRY = p.spRY = p.hdRY = 0; p.hipX = .055 * u; p.fLx = .085; p.fLz = low ? .05 : .02; p.fLw = .25; p.fLp = 0; p.fLy = .098; p.kL = .35; p.fRx = .07; p.fRw = .05; p.kR = .2; p.hipY = -.05 * u;
  if (low) { const w = k(t, 0, 0, a, 1, b, 0); p.fRz = lerp(lerp(-.035, -.52, w), .64, x); p.fRy = .098 + .20 * w + .20 * x; p.fRp = .9 * w - .25 * x; p.hipRX = .10 * w - .20 * x; p.spRX = .05 + .05 * w + .22 * x; p.hdRX = .22; p.hipZ = .04 * x; p.hipRY = -.2 * w + .3 * x; p.spRY = .2 * w - .35 * x; for (const [s, m] of [['L', 1], ['R', -1]]) { p['h' + s + 'x'] += .22 * u; p['h' + s + 'y'] += .14 * u; p['h' + s + 'z'] += m * (.16 * x - .12 * w); p['c' + s] = .7; } }
  else { p.fRz = lerp(lerp(-.1, .28, u), .82, x); p.fRy = .098 + .46 * u + .28 * x; p.fRp = -.35 * u - .5 * x; p.hipRX = -.10 * u - .22 * x; p.spRX = .05 + .14 * x; p.hipZ = -.02 * u + .05 * x; p.hdRX = .02; }
}
ANIMS.back = { name: 'Backhand swing', dur: .95, prop: 'wrench', ev: [[.32, 'whoosh'], [.43, 'hit']], f: (p, t, E) => cut(p, t, { D: [-1, -.08], S: [.30, .44, .60, .95], lead: 'R' }, E) };
ANIMS.slant = { name: 'Down across', dur: 1.0, prop: 'wrench', ev: [[.35, 'whoosh'], [.47, 'hit']], f: (p, t, E) => cut(p, t, { D: [.66, -.78], S: [.33, .48, .64, 1.0] }, E) };
ANIMS.slantb = { name: 'Down across, backhand', dur: 1.0, prop: 'wrench', ev: [[.35, 'whoosh'], [.47, 'hit']], f: (p, t, E) => cut(p, t, { D: [-.70, -.74], S: [.33, .48, .64, 1.0], lead: 'R' }, E) };
ANIMS.rise = { name: 'Up from below', dur: 1.02, prop: 'wrench', ev: [[.36, 'whoosh'], [.48, 'hit']], f: (p, t, E) => cut(p, t, { D: [.55, .84], S: [.34, .49, .66, 1.02] }, E) };
ANIMS.hewb = { name: 'Two-handed backhand', dur: 1.0, prop: 'axe', ev: [[.35, 'whoosh'], [.46, 'hit']], f: (p, t, E) => cut(p, t, { D: [-1, -.10], S: [.33, .47, .63, 1.0], two: 1, lead: 'R' }, E) };
ANIMS.chopd = { name: 'Two-handed, down across', dur: 1.04, prop: 'axe', ev: [[.37, 'whoosh'], [.50, 'hit']], f: (p, t, E) => cut(p, t, { D: [.62, -.80], S: [.35, .51, .67, 1.04], two: 1 }, E) };
ANIMS.heft = { name: 'Two-handed, up from below', dur: 1.06, prop: 'axe', ev: [[.38, 'whoosh'], [.51, 'hit']], f: (p, t, E) => cut(p, t, { D: [-.50, .86], S: [.36, .52, .69, 1.06], two: 1, lead: 'R' }, E) };
ANIMS.ram = { name: 'Drive the head of it in', dur: .80, prop: 'axe', ev: [[.22, 'swish'], [.33, 'hit']], f: (p, t, E) => stab(p, t, { S: [.20, .33, .44, .80], two: 1 }, E) };
ANIMS.slash = { name: 'Slash', dur: .84, prop: 'knife', ev: [[.26, 'swish'], [.36, 'hit']], f: (p, t, E) => cut(p, t, { D: [1, -.22], S: [.24, .37, .50, .84], reach: 1.05 }, E) };
ANIMS.slashb = { name: 'Backhand slash', dur: .84, prop: 'knife', ev: [[.26, 'swish'], [.36, 'hit']], f: (p, t, E) => cut(p, t, { D: [-1, .10], S: [.24, .37, .50, .84], lead: 'R', reach: 1.05 }, E) };
ANIMS.stab = { name: 'Stab', dur: .78, prop: 'knife', ev: [[.19, 'swish'], [.30, 'hit']], f: (p, t, E) => stab(p, t, { S: [.18, .30, .40, .78] }, E) };
ANIMS.gut = { name: 'Stab from below', dur: .92, prop: 'knife', ev: [[.26, 'swish'], [.39, 'hit']], f: (p, t, E) => stab(p, t, { S: [.25, .39, .54, .92], low: 1 }, E) };
ANIMS.lhook = { name: 'Left hook', dur: .58, ev: [[.13, 'swish'], [.22, 'hit']], f: (p, t, E) => punch(p, t, 'L', [.11, .22, .29, .58], 1, E) };
ANIMS.upper = { name: 'Uppercut', dur: .68, ev: [[.17, 'swish'], [.27, 'hit']], f: (p, t, E) => under(p, t, 'R', [.16, .27, .36, .68], 'chin', E) };
ANIMS.ribs = { name: 'Left to the ribs', dur: .56, ev: [[.13, 'swish'], [.22, 'hit']], f: (p, t, E) => under(p, t, 'L', [.12, .22, .29, .56], 'ribs', E) };
ANIMS.elbow = { name: 'Elbow', dur: .62, ev: [[.13, 'swish'], [.23, 'hit']], f: (p, t, E) => elbow(p, t, [.11, .23, .32, .62], E) };
ANIMS.knee = { name: 'Knee', dur: .78, ev: [[.20, 'swish'], [.33, 'hit']], f: (p, t, E) => knee(p, t, [.17, .33, .42, .78], E) };
ANIMS.kick = { name: 'Front kick', dur: .84, ev: [[.20, 'whoosh'], [.34, 'hit']], f: (p, t) => kick(p, t, [.20, .34, .44, .84]) };
ANIMS.stompl = { name: 'Stomp, left', dur: .85, ev: [[.42, 'stomp']], f: (p, t) => { ANIMS.stomp.f(p, t); mirror(p); } };
ANIMS.punt = { name: 'Kick at a head on the ground', dur: .82, ev: [[.26, 'whoosh'], [.38, 'stomp']], f: (p, t) => kick(p, t, [.24, .38, .48, .82], 1) };

// ---------- from behind ----------
// the left hand goes over the mouth and pulls the head back, the blade goes round the other side and across. Steps away as the body drops
ANIMS.slit = { name: 'Cut a throat from behind', dur: 1.75, ev: [[.84, 'hit']], f: (p, t, E) => {
  const w = ss(0, .26, t) * (1 - ss(1.30, 1.66, t)), pull = k(t, .22, 0, .42, 1, 1.05, 1, 1.35, .2), away = ss(1.05, 1.45, t); still(p); p.fLx = .15; p.fLz = lerp(.02, .24, w) - .16 * away; p.fRx = .17; p.fRz = -.20 - .12 * away; p.fRp = .4 * w; p.fRy = .098 + .035 * w; p.hipY = -.05 * w - .03 * pull; p.hipZ = .10 * w - .05 * pull - .16 * away; p.spRX = .16 * w - .18 * pull * w; p.hipRY = -.12 * w; p.spRY = k(t, .2, 0, .55, .16, .78, .10, .98, -.34, 1.5, 0) * (E ? .4 : 1); p.hdRX = .10 * w; p.hdRY = -p.spRY * .8; p.hdRZ = -.10 * pull;
  const z = .05 * pull - (E ? .15 : 0); hold(p, 'L', w, [lerp(.24, -.01, ss(.05, .26, t)) - .03 * away, 1.575 - (E ? .17 : .005) * pull, .54 - z - .04 * away], [-1, .05, -.18], [.05, 1, .1], lerp(.2, .5, pull)); p.eLx = 1; p.eLy = -.1; p.clL = .12 * w; p.clR = .08 * w;
  const u = ss(.66, .96, t), g = [k(t, 0, -.30, .30, -.30, .58, .06, .68, .085, .98, -.25, 1.3, -.34), k(t, 0, 1.18, .30, 1.38, .58, 1.445, .98, 1.44, 1.3, 1.22) - (E ? .13 * w : 0), k(t, 0, .22, .30, .42, .58, .585, .80, .60, .98, .47, 1.3, .30) - z]; fist(p, 'R', ss(0, .22, t) * (1 - ss(1.45, 1.75, t)), g, mix([.2, -.6, .7], [-.15, -.1, -1], ss(.30, .56, t) * (1 - ss(1.0, 1.3, t))), mix([.1, .7, .7], [lerp(.95, .55, u), .12, lerp(-.05, .55, u)], ss(.28, .54, t) * (1 - ss(1.05, 1.35, t))), .95); p.eRx = .9; p.eRy = lerp(-.4, .05, w); p.thR = .95;
} };
// no blade: the chin in one hand, the back of the head in the other, and round with the whole body
ANIMS.snap = { name: 'Break a neck from behind', dur: 1.7, ev: [[.92, 'hit']], f: (p, t, E) => {
  const w = ss(0, .28, t) * (1 - ss(1.20, 1.55, t)), x = k(t, .40, 0, .74, -.45, .86, -.5, .97, 1, 1.15, .9, 1.45, 0), far = E ? .14 : 0, away = ss(1.05, 1.45, t); still(p); p.fLx = .16; p.fLz = lerp(.02, .22, w) - .14 * away; p.fRx = .18; p.fRz = -.20 - .10 * away; p.fRp = .35 * w; p.fRy = .098 + .03 * w; p.hipY = -.06 * w; p.hipZ = .08 * w - .14 * away; p.spRX = .08 * w; p.spRY = -.30 * x * (E ? .5 : 1); p.hipRY = -.14 * x; p.hdRY = -p.spRY; p.hdRX = .08 * w;
  hold(p, 'R', w, [lerp(-.26, -.02, ss(.05, .28, t)) - .13 * max(0, x), 1.53 - far + .02 * x, .56 + far - .12 * max(0, x)], [1, .1, -.25], [-.05, 1, .1], .5); hold(p, 'L', w, [.10 - .02 * x, 1.64 - far - .02 * x, .36 + far + .10 * max(0, x)], [-.75, .35, .55], [.3, .85, -.3], .3); p.eLx = p.eRx = 1; p.eLy = p.eRy = -.15; p.clL = p.clR = .1 * w;
} };
// the one it is done to: bent back over the arm, both hands at it. Lies on top of however he stands
// eyes: seen from right behind, so he is pulled down instead of back, out of the way of the eyes
export function held(p, t, arms = 1, eyes = 0) {
  const w = ss(0, .30, t), j = sin(t * 17) * .5 + sin(t * 11.3) * .5, f = w * (.6 + .4 * ss(.1, .4, t)); p.hipRX = lerp(p.hipRX, -.05, w); p.spRX = lerp(p.spRX, (eyes ? -.05 : -.24) + .03 * j, w); p.spRY = lerp(p.spRY, .06 * j, w); p.spRZ = lerp(p.spRZ, 0, w); p.hdRX = lerp(p.hdRX, eyes ? -.20 : -.46, w); p.hdRY = lerp(p.hdRY, .05 * j, w); p.hdRZ = lerp(p.hdRZ, .10, w); p.hipZ = lerp(p.hipZ, -.03, w); p.hipY = lerp(p.hipY, eyes ? -.20 : -.05, w); p.hipRY = lerp(p.hipRY, 0, w); p.hipRZ = lerp(p.hipRZ, 0, w);
  p.fLz = lerp(p.fLz, .18 + .03 * j, w); p.fLy = lerp(p.fLy, .098, w); p.fLp = lerp(p.fLp, -.2 - .15 * abs(j), w); p.fRz = lerp(p.fRz, -.02, w); p.fRy = lerp(p.fRy, .11, w); p.fRp = lerp(p.fRp, .2, w); for (const [s, m] of [['L', 1], ['R', -1]]) { const q = f * (s === 'L' ? 1 : arms); hold(p, s, q, [m * .14 + .02 * j, 1.44 + .03 * j * m + p.hipY, .19], [-m * .3, .9, -.1], [-m * .6, .3, -.5], .6); p['e' + s + 'x'] = 1; p['e' + s + 'y'] = -.5; }
}

// ---------- taking it ----------
// Rocked by a blow: side it came from (1: it drove him to his left), how 0 round, 1 doubled over, 2 the head snapped up, 3 driven down. w: how much of it is left
export function flinch(p, w, side, how, z = 0) {
  if (how === 1) { p.spRX += .62 * w; p.hipRX += .16 * w; p.hdRX += .25 * w; p.spRY += .14 * w * side; p.hipZ -= .17 * w; p.hipY -= .09 * w; for (const s of 'LR') { p['h' + s + 'x'] += (-.10 - p['h' + s + 'x']) * .7 * w; p['h' + s + 'y'] += .20 * w; p['h' + s + 'z'] += .20 * w; } }
  else if (how === 2) { p.spRX -= .40 * w; p.hdRX -= .72 * w; p.hdRZ += .15 * w * side; p.hipZ -= .15 * w; p.hipY += .01 * w; for (const s of 'LR') { p['h' + s + 'x'] += .30 * w; p['h' + s + 'y'] += .30 * w; p['h' + s + 'z'] += .10 * w; } }
  else if (how === 3) { p.spRX += .34 * w; p.hdRX += .52 * w; p.hdRZ += .22 * w * side; p.spRZ += .12 * w * side; p.hipY -= .16 * w; p.hipZ -= .06 * w; for (const s of 'LR') { p['h' + s + 'x'] += .12 * w; p['h' + s + 'y'] += .08 * w; } }
  else { p.spRX -= .16 * w; p.spRY += .62 * w * side; p.hdRX -= .18 * w; p.hdRY += .62 * w * side; p.hdRZ += .30 * w * side; p.spRZ -= .12 * w * side; p.hipX += .07 * w * side; p.hipZ -= .09 * w; p.hipY -= .05 * w; for (const s of 'LR') { p['h' + s + 'x'] += .22 * w; p['h' + s + 'y'] += .22 * w; p['h' + s + 'z'] += .12 * w; } }
  const f = z || (side > 0 ? 'L' : 'R'); p['f' + f + 'z'] -= .24 * w; p['f' + f + 'x'] += .05 * w; for (const s of 'LR') p['c' + s] = lerp(p['c' + s], .2, min(1, w));
}
ANIMS.hurt.f = (p, t) => { stand(p, t); flinch(p, k(t, 0, 0, .09, 1, .25, .75, .7, 0), VARY.side, VARY.how); };

// ---------- what follows what ----------
// ex: how tiring. m: how hard. kn: how likely to put somebody down. big: the blow that ends a run. side and how: what it does to a body. body: done without the weapon. reach: how far
export const MOVES = {
  swing: { ex: .05, side: 1 }, back: { ex: .05, side: -1 }, slant: { ex: .055, side: 1, m: 1.1 }, slantb: { ex: .055, side: -1, m: 1.1 }, rise: { ex: .062, side: 1, how: 2, m: 1.25, kn: 1.5, big: 1 }, smash: { ex: .085, how: 3, big: 1 },
  hew: { ex: .05, side: 1, two: 1 }, hewb: { ex: .05, side: -1, two: 1 }, chopd: { ex: .056, side: 1, two: 1, m: 1.1 }, heft: { ex: .068, side: -1, how: 2, two: 1, m: 1.3, kn: 1.7, big: 1 }, cleave: { ex: .085, how: 3, two: 1, big: 1 }, ram: { ex: .036, how: 2, two: 1, m: .6, kn: 1.5, one: 1 },
  slash: { ex: .05, side: 1 }, slashb: { ex: .05, side: -1 }, stab: { ex: .045, how: 1, m: 1.1, one: 1 }, gut: { ex: .07, how: 1, big: 1, m: 1.5, one: 1 },
  thrust: { ex: .036, how: 1, one: 1 }, low: { ex: .038, how: 1, one: 1 }, sweep: { ex: .055, side: 1, m: .9, kn: 3 }, lance: { ex: .06, how: 1, big: 1 },
  jab: { ex: .016, how: 2, m: .85 }, cross: { ex: .024, side: 1 }, hook: { ex: .034, side: 1, big: 1 }, lhook: { ex: .030, side: -1, m: 1.1 }, upper: { ex: .038, how: 2, big: 1, kn: 2.2 }, ribs: { ex: .024, how: 1, side: -1 }, elbow: { ex: .030, side: 1, big: 1 }, knee: { ex: .042, how: 1, big: 1, m: 1.6 }, kick: { ex: .050, how: 1, big: 1, m: 1.3, kn: 2.6, reach: 1.38, push: 2 },
  shove: { ex: .04 }, stomp: { ex: .045, foot: 1 }, stompl: { ex: .045, foot: 1 }, punt: { ex: .045, foot: 1 }, slit: { ex: .05 }, snap: { ex: .11 },
};
const RUNS = {
  fists: [['jab', 'cross', 'hook'], ['jab', 'jab', 'cross', 'lhook'], ['jab', 'cross', 'ribs', 'upper'], ['lhook', 'cross', 'elbow'], ['ribs', 'lhook', 'cross', 'kick'], ['jab', 'ribs', 'knee'], ['cross', 'lhook', 'upper'], ['jab', 'kick']],
  one: [['swing', 'back', 'smash'], ['slant', 'back', 'rise'], ['back', 'slant', 'smash'], ['swing', 'slantb', 'rise'], ['slantb', 'swing', 'back', 'smash'], ['slant', 'slantb', 'smash']],
  knife: [['stab', 'slash', 'gut'], ['slash', 'slashb', 'stab', 'gut'], ['stab', 'stab', 'slashb'], ['slashb', 'slash', 'gut'], ['slash', 'stab', 'slashb', 'gut']],
  two: [['hew', 'hewb', 'cleave'], ['chopd', 'hewb', 'heft'], ['hewb', 'chopd', 'cleave'], ['ram', 'hew', 'heft'], ['chopd', 'ram', 'cleave'], ['hew', 'hewb', 'chopd', 'heft']],
  spear: [['thrust', 'thrust', 'lance'], ['low', 'thrust', 'lance'], ['thrust', 'sweep', 'lance'], ['thrust', 'low', 'sweep'], ['low', 'sweep', 'thrust', 'lance']],
};
// how he fights with this: which of the runs above. one: the other hand is full, so no left
export const style = (kind, one) => { const W = WEAPONS[kind]; return W.bare ? one ? 'right' : 'fists' : W.point ? 'spear' : gripOf(kind) === 'two' ? 'two' : W.cut && W.reach < 1.35 ? 'knife' : 'one'; };
RUNS.right = [['cross', 'hook'], ['cross', 'cross', 'upper'], ['cross', 'elbow'], ['hook', 'cross', 'kick']];
// the next blow. c: { s style, l the run he is in, i how far, t when the last one was, n which run } kept by whoever fights. A pause of a second or so and he begins a new run, never the same twice
export function next(c, s, now) { if (c.s !== s || !c.l || c.i >= c.l.length || now - c.t > 1.5) { const R = RUNS[s]; let n; do n = random() * R.length | 0; while (R.length > 1 && c.s === s && n === c.n); c.s = s; c.n = n; c.l = R[n]; c.i = 0; } c.t = now; return c.l[c.i++]; }
