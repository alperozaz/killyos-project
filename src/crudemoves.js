// How he moves with what he made himself: drawing a bow and a slingshot, spanning a crossbow, thrusting and throwing a spear. Hung into the tables of anims.js.
import { ANIMS, STANCE, DRAW, HELD, stance, fist, front, clamp, lerp, ss, k } from './anims.js';
const { sin, cos, PI, max, min } = Math, norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), stand = (p, t) => ANIMS.idle.f(p, t);
// a fist round a shaft that has to point exactly along td, whatever the wrist would rather do
const shaft = (p, s, w, g, fd, td, curl) => { const q = norm(td), f = fd[0] * q[0] + fd[1] * q[1] + fd[2] * q[2]; fist(p, s, w, g, add(fd, q, -f), q, curl); };
// ---------- bow and slingshot ----------
// the grip, the way it points and which way is up, [from the chest] and [from the eye]; back: from the grip to his fingers, at rest and at full draw
const BOWS = {
  bow: { low: [[[.27, -.50, .17], [-.10, -.42, 1], [.50, .80, .30]], [[.25, -.40, .44], [-.35, -.05, 1], [.85, .55, .10]]], up: [[[.02, .035, .655], [0, 0, 1], [-.10, 1, 0]], [[-.030, -.092, .600], [.040, .035, 1], [-.34, 1, 0]]], back: [.15, .575], far: [.15, .43] },
  sling: { low: [[[.24, -.50, .12], [0, -.5, 1], [0, 1, .4]], [[.22, -.33, .44], [-.25, 0, 1], [.35, 1, 0]]], up: [[[.02, .005, .590], [0, 0, 1], [0, 1, 0]], [[-.02, -.175, .520], [.02, .02, 1], [.10, 1, 0]]], back: [.05, .435], far: [.05, .385] },
};
function archer(p, { kind, up = 0, low = 0, eye, pitch = 0, still = 1, t = 0 }) {
  const w = max(up, low); if (w <= .001) return; const K = BOWS[kind], e = eye ? 1 : 0, u = up / w, D = DRAW.d * u, tire = DRAW.shake || 0, base = eye || [p.hipX, 1.468 + p.hipY, p.hipZ + .02], cp = cos(pitch), sp = sin(pitch), turn = v => [v[0], v[1] * cp + v[2] * sp, v[2] * cp - v[1] * sp];
  // side on: the left shoulder towards the mark, the head turned over it
  const y = -(kind === 'bow' ? .84 : .60) * (.55 + .45 * max(D, DRAW.set || 0)); p.spRY = lerp(p.spRY, y * .56, up); p.hipRY = lerp(p.hipRY, y * .44, up * still); p.hdRY = lerp(p.hdRY, -y * .96, up); p.spRX = lerp(p.spRX, .02 - pitch * .45, up); p.hdRX = lerp(p.hdRX, .02 - pitch * .3, up); p.spRZ *= 1 - up * .8; p.hipRZ *= 1 - up * still * .7;
  p.fLz += .17 * up * still; p.fLx += .02 * up * still; p.fRz -= .16 * up * still; p.fRx += .05 * up * still; p.fRw = lerp(p.fRw, .75, up * still); p.hipY -= .03 * up * still;
  const sway = (.004 + .010 * tire) * sin(t * 1.7), jit = .004 * tire * sin(t * 23); let [g, d, v] = K.low[e].map((a, i) => mix(a, K.up[e][i], u)); g = [g[0] + jit, g[1] + sway - (1 - max(D, DRAW.set || 0)) * .10 * u, g[2]]; d = norm(d); if (e) { g = turn(g); d = turn(d); v = turn(v); } else if (u > .3) d = norm([d[0], d[1] + sp * u, d[2]]); if (!e) g = [g[0], g[1] + sp * .55 * u, g[2] - (1 - cp) * .2 * u]; g = add(g, base);
  fist(p, 'L', w, g, d, v, .88); p.eLx = lerp(p.eLx, .8, w); p.eLy = lerp(p.eLy, u > .5 ? -.35 : -.6, w); p.clL = lerp(p.clL, .03, up);
  // the right hand: at the string while there is something on it, on its way over his shoulder for the next one otherwise
  if (up > .02) {
    const back = lerp(...(e ? K.far : K.back), D), n = add(add(g, d, -back), e ? turn([-.012 * D, -.004, 0]) : [-.012 * D, 0, 0]), f = 1 - (DRAW.nock ?? 1), o = sin(PI * clamp(f)), away = eye ? add(eye, turn([-.22, -.30, .22])) : kind === 'bow' ? [-.16, 1.60 + p.hipY, -.10] : [-.20, 1.02 + p.hipY, .10], h = mix(n, away, f > 0 ? ss(0, 1, min(1, f * 1.6)) : 0);
    fist(p, 'R', up, h, e ? turn([.30, .12, 1]) : [.30 + .45 * D, .05, 1 - .2 * D], v, lerp(.72, .45, o)); p.thR = lerp(p.thR, .55, up); p.eRx = lerp(p.eRx, 1, up); p.eRy = lerp(p.eRy, lerp(-.5, .28, D), up); p.eRz = lerp(p.eRz, -1, up); p.clR = lerp(p.clR, .04 + .10 * D, up); }
}
STANCE.bow = STANCE.sling = archer;
// ---------- crossbow ----------
// held as a gun is. To span it the nose goes down, the left hand hauls the string back to the nut, and then a bolt goes on
STANCE.cross = (p, S) => {
  stance(p, { ...S, kind: 'shotgun', load: 0 }); const l = S.load; if (!(l > 0)) return; const w = clamp(l * 9) * clamp((1 - l) * 7), { eye, pitch = 0 } = S, B = eye ? front(p, eye, pitch * .4) : { at: [p.hipX, 1.468 + p.hipY, p.hipZ + .02], turn: v => v }, T = v => B.turn(v), haul = k(l, .08, 0, .20, .12, .38, .55, .42, .50, .62, 1, .68, 1, .74, 0), bolt = ss(.70, .78, l);
  const a = lerp(eye ? .62 : 1.02, eye ? .22 : .40, bolt), d = norm([.12, -sin(a), cos(a)]), x = norm([cos(.12), 0, -sin(.12)]), v = norm([d[1] * x[2] - d[2] * x[1], d[2] * x[0] - d[0] * x[2], d[0] * x[1] - d[1] * x[0]]), g = add(B.at, T(eye ? [-.11, lerp(-.17, -.19, bolt), lerp(.30, .32, bolt)] : [-.15, lerp(-.20, -.24, bolt), lerp(.14, .20, bolt)]));
  const q = .78, fd = d.map((n, i) => n * cos(q) - v[i] * sin(q)), td = v.map((n, i) => n * cos(q) + d[i] * sin(q)), D = T(d), U = T(v); if (!eye) { p.spRX = lerp(p.spRX, .34 + .10 * sin(haul * PI), w); p.hdRX = lerp(p.hdRX, .20, w); p.spRY = lerp(p.spRY, -.20, w); p.hipY -= .04 * w; }
  fist(p, 'R', max(w, .001), g, T(fd), T(td), .84); const z = lerp(.40, .15, haul), at = add(add(g, D, z), U, .098), belt = eye ? add(eye, T([.20, -.42, .20])) : [.17, 1.02 + p.hipY, .16], on = add(add(g, D, .30), U, .10), r = [-D[2], 0, D[0]];
  const to = l < .70 ? at : mix(mix(at, belt, ss(.68, .78, l)), on, ss(.80, .90, l)); fist(p, 'L', w, to, norm(add(r, U, -.55)), D, .8); p.eLx = lerp(p.eLx, .9, w); p.eLy = lerp(p.eLy, -.2, w); p.eRx = lerp(p.eRx, .8, w);
};
// ---------- spear ----------
// the back hand low at his hip, the front one well up the shaft. slide: how far apart they are
const both = (p, w, g, d, B, slide = .56, over = 0) => { const T = v => B.turn(v), at = v => add(T(v), B.at), q = norm(d); shaft(p, 'R', w, at(g), T(over ? [.1, .8, .5] : [.25, -.75, .65]), T(q), .9); shaft(p, 'L', w, at(add(g, q, slide)), T([-.45, -.55, .70]), T(q), .85); p.eRx = lerp(p.eRx, .9, w); p.eRy = lerp(p.eRy, over ? .4 : -.15, w); p.eLx = lerp(p.eLx, .7, w); p.eLy = lerp(p.eLy, -.7, w); };
const SP = { low: [[[-.25, -.42, .02], [.30, .42, .85]], [[-.25, -.36, .18], [.16, .34, 1]]], up: [[[-.25, -.30, -.02], [.22, .17, 1]], [[-.22, -.26, .10], [.10, .14, 1]]] };
STANCE.spear = (p, { up = 0, low = 0, eye, pitch = 0, still = 1, t = 0 }) => {
  const w = max(up, low); if (w <= .001) return; const e = eye ? 1 : 0, u = up / w, [g, d] = SP.low[e].map((a, i) => mix(a, SP.up[e][i], u)), B = eye ? front(p, eye, pitch) : { at: [p.hipX, 1.468 + p.hipY, p.hipZ + .02], turn: v => v }; g[1] += sin(t * 1.6) * .005;
  p.spRY = lerp(p.spRY, -.34, up); p.hipRY = lerp(p.hipRY, -.26, up * still); p.hdRY = lerp(p.hdRY, .56, up); p.spRX = lerp(p.spRX, .14, up); p.hdRX = lerp(p.hdRX, -.10, up); p.spRZ *= 1 - up * .8; p.fLz += .22 * up * still; p.fRz -= .18 * up * still; p.fRp += .24 * up * still; p.fRy += .022 * up * still; p.hipY -= .07 * up * still; both(p, w, g, d, B, e ? .36 : .52);
};
// S: [drawn back, home, held, back again], far: how far it goes
const jab = (p, t, [a, b, c, d], far, E, dip = 0) => {
  const x = k(t, 0, 0, a, -1, b, 1, c, .94, d, 0), X = max(0, x), n = max(0, -x); stand(p, 0); p.hipRZ = p.hipX = p.spRZ = 0; p.fLx = .15; p.fRx = .17; p.kL = p.kR = .3; p.fLz = .22 + (.10 + far * .5) * X; p.fLy = .098 + .05 * sin(PI * clamp((t - a) / (b - a))) * far * 2; p.fRz = -.22; p.fRw = .5; p.fRp = .2 + .5 * X; p.fRy = .098 + .02 + .05 * X; p.hipY = -.08 - .05 * X; p.hipZ = -.06 * n + (.14 + far * .35) * X;
  p.hipRY = -.30 - .10 * n + .22 * X; p.spRY = -.36 - .16 * n + .52 * X; p.hdRY = -(p.hipRY + p.spRY) * .92; p.spRX = .12 + .20 * X; p.hdRX = -.10 - .12 * X; p.breath = 0; p.cL = p.cR = .9;
  const e = E ? 1 : 0, B = E ? front(p, E.eye, E.pitch) : { at: [p.hipX, 1.468 + p.hipY, p.hipZ + .02], turn: v => v }; if (E) for (const q of ['spRX', 'spRY', 'hipRY', 'hdRX', 'hdRY', 'hipZ']) p[q] *= .35;
  const g0 = SP.up[e][0], g = [lerp(g0[0], e ? -.10 : -.11, X), lerp(g0[1], (e ? -.17 : -.14) - dip * (e ? .03 : .10), X), g0[2] - .13 * n + (e ? .20 : .34) * X], q = mix(SP.up[e][1], [.05, .035 - dip * (e ? .22 : .42), 1], X); both(p, 1, g, q, B, e ? .36 - .16 * X : .52 - .30 * X);
};
ANIMS.thrust = { name: 'Spear thrust', dur: .66, prop: 'spear', ev: [[.14, 'swish'], [.24, 'hit']], f: (p, t, E) => jab(p, t, [.13, .24, .31, .66], .12, E) };
ANIMS.lance = { name: 'Lunge with the spear', dur: .98, prop: 'spear', ev: [[.24, 'whoosh'], [.37, 'hit']], f: (p, t, E) => jab(p, t, [.22, .37, .50, .98], .34, E) };
ANIMS.low = { name: 'Spear, at the legs', dur: .70, prop: 'spear', ev: [[.15, 'swish'], [.26, 'hit']], f: (p, t, E) => jab(p, t, [.14, .26, .33, .70], .18, E, 1) };
// the shaft comes round with the whole body behind it
ANIMS.sweep = { name: 'Sweep with the shaft', dur: 1.0, prop: 'spear', ev: [[.32, 'whoosh'], [.44, 'hit']], f: (p, t, E) => {
  const S = [.30, .44, .60, 1.0], [a, b, c, d] = S, e = E ? 1 : 0, r = k(t, 0, .2, a, -1.45, b, .10, c, 1.15, d, .2), l = k(t, 0, 0, a * .8, 1, c, 1, d, 0), x = k(t, a, 0, b, 1, c, 1, d, 0), g0 = SP.up[e][0], P = e ? [[-.24, -.20, .22], [-.20, -.20, .36], [-.10, -.24, .34]] : [[-.26, -.16, .04], [-.20, -.20, .28], [-.06, -.24, .24]]; stand(p, 0); p.hipRZ = p.hipX = p.spRZ = p.breath = 0; p.fLx = .16; p.fRx = .17; p.kL = p.kR = .3; p.fLz = .20 + .12 * x; p.fRz = -.22; p.fRw = .5; p.fRp = .2 + .4 * x; p.fRy = .12 + .04 * x; p.hipY = -.09 - .03 * x; p.hipZ = .08 * x;
  const u = E ? .4 : 1; p.hipRY = k(t, 0, -.26, a, -.62, b, .05, c, .40, d, -.26) * u; p.spRY = k(t, 0, -.34, a, -.60, b, .12, c, .52, d, -.34) * u; p.hdRY = -(p.hipRY + p.spRY) * .9; p.spRX = .16 * u; p.hdRX = -.08; p.cL = p.cR = .9; const B = E ? front(p, E.eye, E.pitch) : { at: [p.hipX, 1.468 + p.hipY, p.hipZ + .02], turn: v => v }; both(p, 1, [0, 1, 2].map(i => k(t, 0, g0[i], a, P[0][i], b, P[1][i], c, P[2][i], d, g0[i])), mix(SP.up[e][1], [sin(r), .03, cos(r)], l), B, e ? .34 : .46);
} };
// over the shoulder, the point at the mark. w: how far it is up
const hurl = (r, lift = 0) => norm([.10, sin(r) + lift, cos(r)]);
STANCE.hurl = (p, w, eye, pitch = 0, t = 0) => {
  if (w < .01) return; const s = sin(t * 2.1) * .006; if (eye) { const B = front(p, eye, pitch); shaft(p, 'R', w, add(B.turn([-.21, -.045 + s, .10]), B.at), B.turn([.05, .9, .3]), B.turn(hurl(.10)), .85); p.eRx = lerp(p.eRx, .9, w); p.eRy = lerp(p.eRy, -.2, w); return; }
  p.spRY = lerp(p.spRY, -.52, w); p.hipRY = lerp(p.hipRY, -.34, w); p.hdRY += .84 * w; p.spRX = lerp(p.spRX, -.08, w); p.fLz += .18 * w; p.fRz -= .14 * w; p.fRw = lerp(p.fRw, .6, w); const h = p.hipY; shaft(p, 'R', w, [-.33, 1.66 + h + s, -.14], [.05, .9, .35], hurl(.16), .85); fist(p, 'L', w * .85, [.12, 1.42 + h, .46], [-.1, .2, 1], [-1, .2, 0], .35); p.eRx = lerp(p.eRx, 1, w); p.eRy = lerp(p.eRy, .25, w);
};
ANIMS.hurl = { name: 'Throw the spear', dur: .72, at: .26, prop: '', ev: [[.18, 'whoosh']], f: (p, t, E) => {
  stand(p, 0); const K = (...a) => k(t, ...a); p.spRY = K(0, -.52, .13, -.74, .26, .30, .42, .56, .72, 0); p.hipRY = K(0, -.34, .13, -.46, .26, .18, .42, .28, .72, 0); p.hdRY = -(p.spRY + p.hipRY) * .92; p.spRX = K(0, -.08, .13, -.20, .26, .24, .42, .46, .72, .04); p.hdRX = -p.spRX * .6; p.hipZ = K(0, 0, .13, -.06, .26, .12, .42, .16, .72, 0); p.hipY = K(0, 0, .26, -.05, .42, -.09, .72, 0); p.hipRZ = p.hipX = 0;
  p.fLz = K(0, .20, .11, .16, .26, .38, .72, .14); p.fLy = .098 + .06 * sin(PI * clamp((t - .10) / .16)); p.fRz = -.18; p.fRp = K(.11, 0, .26, .55, .42, .7, .72, 0); p.fRy = .098 + K(.11, 0, .26, .05, .42, .06, .72, 0); const open = K(.25, .85, .29, .2), r = K(0, .16, .13, .22, .26, .06, .42, -.9, .72, -.6);
  if (E) { const B = front(p, E.eye, E.pitch); for (const q of ['spRY', 'hipRY', 'spRX', 'hipZ']) p[q] *= .3; p.hdRY = 0; shaft(p, 'R', 1, add(B.turn([K(0, -.21, .13, -.24, .26, -.12, .42, .02, .72, -.24), K(0, -.045, .13, .0, .26, .01, .42, -.34, .72, -.44), K(0, .10, .13, -.06, .26, .52, .42, .50, .72, .26)]), B.at), B.turn([.05, .9, .3]), B.turn(hurl(r)), open); }
  else { const h = p.hipY; shaft(p, 'R', 1, [K(0, -.33, .13, -.36, .26, -.16, .42, .06, .72, -.26), h + K(0, 1.66, .13, 1.68, .26, 1.80, .42, 1.14, .72, 1.12), K(0, -.14, .13, -.30, .26, .40, .42, .46, .72, .16)], [.05, .9, .35], hurl(r), open); fist(p, 'L', K(0, .85, .42, .5, .72, 0), [K(0, .12, .26, .32), 1.42 + h - K(.1, 0, .32, .28), K(0, .46, .30, .02)], [-.1, .1, 1], [-1, .2, 0], .4); } p.eRx = 1; p.eRy = K(0, .25, .26, .15, .42, -.4);
} };
// arms up over his head for an arrow stuck high in a wall, or down to one in the ground: the same for both, REACH says where (carry.js)
HELD.cross = HELD.shotgun;
