// Animation library. Each entry fills a pose for time t (seconds). Locomotion is
// distance-driven: a planted foot moves backwards at exactly the walking speed.
import { newPose, resetPose, mixPose, upper } from './rig.js';
import { RAKE } from './props.js';
import { WEAPONS } from './sim.js';
const { sin, cos, PI, min, max, exp, abs } = Math, TAU = PI * 2;
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// k(t, t0,v0, t1,v1, ...) eased keyframes
export const k = (t, ...a) => { if (t <= a[0]) return a[1]; for (let i = 2; i < a.length; i += 2) if (t < a[i]) return lerp(a[i - 1], a[i + 1], ss(a[i - 2], a[i], t)); return a[a.length - 1]; };

const FOOT = { ballY: .034, dy: .064, dz: -.12 };               // ankle relative to the ball of the foot, flat
function setFoot(p, s, x, ballY, ballZ, pitch, dir = [0, 1]) {
  // positive pitch lifts the heel and pivots on the ball, negative lifts the toe and pivots on the heel
  let y = FOOT.dy, z = FOOT.dz;
  if (pitch > 0) { const c = cos(pitch), n = sin(pitch); [y, z] = [y * c - z * n, y * n + z * c]; }
  else { const c = cos(pitch), n = sin(pitch), hz = .05, hy = .098; const ny = hy * c - hz * n * -1 * -1, nz = hy * n + hz * c; y = ny - FOOT.ballY + .0; z = FOOT.dz - hz + nz; }
  p['f' + s + 'x'] = x + (s === 'L' ? 1 : -1) * dir[0] * ballZ; p['f' + s + 'y'] = FOOT.ballY + ballY + y; p['f' + s + 'z'] = ballZ * dir[1] + z + .1;
  p['f' + s + 'p'] = pitch; p['f' + s + 't'] = pitch > 0 && ballY < .03 ? -pitch * .85 : -max(0, pitch) * .3;
}
// speed (m/s) -> seconds per full cycle
export const cycleTime = (v, crouch) => crouch ? v < 1.2 ? lerp(1.25, .95, clamp(v / 1.2)) : lerp(.95, .64, clamp((v - 1.2) / 1.2)) : v < 2 ? lerp(1.22, .98, clamp(v / 1.6)) : lerp(.86, .66, clamp((v - 2) / 2.6));

export function locomotion(p, c) {
  const { v = 0, phase = 0, crouch = 0, t = 0, armed = 0, turn = 0, tired = 0, dir = [0, 1] } = c;
  const m = ss(0, .7, v), r = ss(2, 3.4, v), br = sin(t * lerp(1.5, 3.4, tired));
  // ---- idle: weight on one leg, a slow shift, breathing
  const shift = sin(t * .31) * .7 + sin(t * .83) * .3;
  const I = newPose();
  I.hipX = -.022 + shift * .008; I.hipY = -.014; I.hipRZ = .035 + shift * .012; I.hipRY = -.07; I.spRZ = -.045 - shift * .012; I.spRY = .06; I.spRX = .02 + tired * .22; I.breath = br * lerp(.018, .06, tired);
  I.hdRY = .05 * sin(t * .4) + .03; I.hdRX = -.01 + tired * .12; I.hdRZ = .02;
  I.fLx = .125; I.fLz = .035; I.fLw = .32; I.kL = .24; I.fRx = .1; I.fRz = -.035; I.fRw = .16;
  I.hLx = .045; I.hLz = .045 + br * .004; I.hRx = .04; I.hRz = .02 + br * .004; I.clL = I.clR = br * .012;
  // ---- gait
  const T = cycleTime(v, crouch), duty = lerp(lerp(.63, .4, r), .66, crouch), stride = v * T * duty, G = newPose(), ph = phase * TAU;
  for (const [s, off] of [['L', 0], ['R', .5]]) {
    const u = (phase + off) % 1, wd = lerp(.092, .06, r) + crouch * .05; let z, y, pt;
    if (u < duty) {
      const q = u / duty; z = lerp(stride / 2, -stride / 2, q); y = 0;
      pt = k(q, 0, lerp(-.34, .02, r) * m, lerp(.16, .1, r), 0, lerp(.62, .5, r), 0, 1, lerp(.62, .85, r) * m);
    } else {
      const q = (u - duty) / (1 - duty), sw = q < .5 ? 2 * q * q : 1 - 2 * (1 - q) * (1 - q); z = lerp(-stride / 2, stride / 2, lerp(q, sw, .7)); if (r > 0) z -= sin(q * PI) * .1 * r;
      y = sin(PI * q ** .8) * lerp(.045, .13, r) * m + r * .22 * exp(-(((q - .3) / .2) ** 2)); pt = k(q, 0, lerp(.62, .85, r) * m, .22, lerp(.75, 1.25, r) * m, .7, lerp(-.05, .1, r) * m, 1, lerp(-.34, .02, r) * m);
    }
    setFoot(G, s, wd, y, z, pt, dir); G['f' + s + 'w'] = lerp(.12, .03, r); G['k' + s] = lerp(.08, .02, r) + crouch * .25;
  }
  const s1 = sin(ph), c1 = cos(ph), c2 = cos(2 * ph), s2 = sin(2 * ph);
  G.hipY = lerp(-.034 - .02 * cos(2 * ph - .5), -.065 - .034 * cos(2 * (ph - TAU * .2)), r); G.hipX = lerp(.024, .010, r) * sin(ph + .25) * 1;
  G.hipRY = lerp(-.13, -.2, r) * c1; G.hipRZ = lerp(.055, .04, r) * sin(ph + .4) * -1; G.hipRX = lerp(.03, .17, r);
  G.spRY = lerp(.24, .42, r) * c1; G.spRZ = lerp(.05, .03, r) * sin(ph + .4) * 1.2; G.spRX = lerp(.0, .16, r) + .015 * c2; G.hdRY = -(G.hipRY + G.spRY) * .9; G.hdRX = lerp(.02, -.22, r) - .015 * c2; G.hdRZ = -G.hipRZ * .3;
  for (const [s, d] of [['L', 1], ['R', -1]]) {
    const sw = -c1 * d;          // arm opposes its leg
    const wx = .055, wy = -.515 + .035 * sw * sw + .02 * max(0, sw), wz = .04 + .2 * sw;
    const rx = lerp(.05, -.045, clamp(sw * .5 + .5)), ry = lerp(-.33, -.17, clamp(sw * .5 + .5)), rz = lerp(-.08, .29, clamp(sw * .5 + .5));
    G['h' + s + 'x'] = lerp(wx, rx, r); G['h' + s + 'y'] = lerp(wy, ry, r); G['h' + s + 'z'] = lerp(wz, rz, r); G['e' + s + 'x'] = lerp(.5, .55, r); G['e' + s + 'y'] = lerp(0, -.3, r);
    G['t' + s] = lerp(.42, .0, r); G['w' + s] = lerp(.1 + .12 * sw, .1, r); G['c' + s] = lerp(.42, .78, r); G['th' + s] = lerp(.35, .75, r); G['cf' + s] = .08 * sw * r; G['cl' + s] = lerp(.01 * s2, .05, r);
  }
  if (tired > 0) { G.spRX += tired * .1 * (1 - r); G.hdRX += tired * .08; }
  mixPose(p, I, G, m);
  if (crouch > 0) {
    const s = crouch; p.hipY -= .27 * s; p.hipRX += .34 * s; p.spRX += .42 * s; p.hdRX -= .55 * s; p.hipZ -= .075 * s; p.kL = lerp(p.kL, .32, s); p.kR = lerp(p.kR, .32, s);
    if (m < 1) { const q = s * (1 - m); p.fLz = lerp(p.fLz, .15, q); p.fRz = lerp(p.fRz, -.2, q); p.fRp = lerp(p.fRp, .55, q); p.fRy = lerp(p.fRy, .165, q); p.fRt = lerp(p.fRt, -.5, q); }
    for (const h of 'LR') { p['h' + h + 'x'] = lerp(p['h' + h + 'x'], .05, s); p['h' + h + 'y'] = lerp(p['h' + h + 'y'], -.36, s); p['h' + h + 'z'] = lerp(p['h' + h + 'z'], .24 + (h === 'L' ? .04 : -.02) - .05 * c1 * m * (h === 'L' ? 1 : -1), s); }
  }
  if (armed) {
    const a = armed * (1 - .75 * r);
    p.hRx = lerp(p.hRx, .06, a); p.hRy = lerp(p.hRy, -.42 + .012 * s2 * m, a); p.hRz = lerp(p.hRz, .16, a); p.tR = lerp(p.tR, .15, a); p.vR = lerp(p.vR, -.25, a); p.cR = lerp(p.cR, .86, armed); p.thR = lerp(p.thR, .9, armed);
  }
  p.hipRZ += turn * .1 * m; p.spRZ += turn * .05 * m; p.hdRY += turn * .3;
  p.hipX -= turn * .03 * m;
}

const stand = (p, t) => locomotion(p, { t });
const breathe = (p, t, a = .02) => { p.breath = sin(t * 1.6) * a; };
// aim a hand override (model space): position, finger direction, thumb direction
export function hold(p, s, w, pos, fd, td, grip = .86) {
  p['o' + s] = p['q' + s] = w;
  ['x', 'y', 'z'].forEach((a, i) => { p['o' + s + a] = pos[i]; p['fd' + s + a] = fd[i]; p['td' + s + a] = td[i]; });
  p['c' + s] = lerp(p['c' + s], grip, w); p['th' + s] = lerp(p['th' + s], grip, w);
}
const norm = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
// hold something so its grip point is at `g` with its shaft along td
export function grasp(p, s, w, g, fd, td, grip) {
  const f = norm(fd), d0 = td[0] * f[0] + td[1] * f[1] + td[2] * f[2], t = norm(td.map((v, i) => v - f[i] * d0)), m = s === 'L' ? 1 : -1;
  const pn = [t[1] * f[2] - t[2] * f[1], t[2] * f[0] - t[0] * f[2], t[0] * f[1] - t[1] * f[0]].map(v => v * m);
  hold(p, s, w, g.map((v, i) => v - f[i] * .082 - pn[i] * .026), f, t, grip);
}
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
// close a hand round something at g: fd the way the fingers leave the palm, td the thumb side
function fist(p, s, w, g, fd, td, curl = .9) { if (w <= .001) return; const f = norm(fd), d0 = td[0] * f[0] + td[1] * f[1] + td[2] * f[2], t = norm(td.map((v, i) => v - f[i] * d0)), m = s === 'L' ? 1 : -1, n = [t[1] * f[2] - t[2] * f[1], t[2] * f[0] - t[0] * f[2], t[0] * f[1] - t[1] * f[0]].map(v => v * m); hold(p, s, w, g.map((v, i) => v - f[i] * .082 + n[i] * .026), f, t, curl); }
// Both hands and the weapon. kind: one (wrench, crowbar, baton), two (bat, axes), pistol, shotgun. low: carried in view, up: raised, ready to strike or fire.
// eye: where he sees from, in his own space, when the camera is there; pitch: how far up he looks. load: 0..1 through a reload. kick: recoil
const HELD = { // right hand, then the way the weapon points (clubs) or shoots (guns): [from the chest] and [from the eye]
  one: { up: [[-.27, .03, .15], [-.02, .86, -.36], [-.27, -.150, .38], [.14, .90, -.22]], low: [[-.20, -.24, .30], [.1, .8, .5], [-.27, -.255, .43], [.06, .62, .78]], fd: [.12, 0, 1] },
  two: { up: [[-.21, -.09, .24], [-.16, .88, -.34], [-.25, -.20, .36], [.10, .90, -.26]], low: [[-.10, -.27, .28], [-.34, .86, .2], [-.23, -.27, .43], [.02, .50, .86]], fd: [.45, 0, 1] },
  pistol: { up: [[-.055, .0, .50], [0, 0, 1], [-.012, -.112, .44], [0, 0, 1]], low: [[-.12, -.30, .30], [.12, -.75, .7], [-.18, -.225, .38], [.10, -.04, 1]] },
  shotgun: { up: [[-.135, -.085, .23], [.05, 0, 1], [-.040, -.150, .20], [.008, .012, 1]], low: [[-.17, -.36, .14], [.62, -.36, .72], [-.17, -.27, .17], [.32, .10, 1]] },
};
// through the scope sits lower than over a bare rib
HELD.rifle = { up: [...HELD.shotgun.up.slice(0, 2), [-.040, -.180, .20], [.008, .012, 1]], low: HELD.shotgun.low }; HELD.g3 = { up: [...HELD.shotgun.up.slice(0, 2), [-.040, -.158, .20], [.008, .010, 1]], low: HELD.shotgun.low };
// stances of their own, and what the hands of an archer are doing: d how far it is drawn, nock 0..1 the next arrow on its way, shake how tired the arm is, hurl a spear is up instead of a bottle (crudemoves.js)
export const STANCE = {}, DRAW = { d: 0, nock: 1, shake: 0, set: 0, hurl: 0 };
export function stance(p, { kind, up = 0, low = 0, eye = null, at = null, twist = 0, one = 0, pitch = 0, load = 0, kick = 0, still = 1, t = 0 }) {
  const w = max(up, low); if (STANCE[kind]) return STANCE[kind](p, { kind, up, low, eye, pitch, load, kick, still, t }); if (w <= .001) return; if (kind === 'fists') return guard(p, up, eye, pitch, still, t); const K = HELD[kind], gun = !K.fd, u = up / w, e = eye ? 2 : 0, base = eye || at || [p.hipX, 1.468 + p.hipY, p.hipZ + .02], ct = cos(twist), st = sin(twist), round = twist ? v => [v[0] * ct + v[2] * st, v[1], v[2] * ct - v[0] * st] : v => v, cp = cos(pitch), sp = sin(pitch), turn = v => [v[0], v[1] * cp + v[2] * sp, v[2] * cp - v[1] * sp], sway = sin(t * 1.5) * .004;
  // shoulders square up to the gun, or wind back behind the club
  const y = kind === 'pistol' ? .05 : gun ? -.42 : kind === 'two' ? -.34 : -.26; p.spRY = lerp(p.spRY, y * .6, up); p.hipRY = lerp(p.hipRY, y * .4, up * still); p.hdRY = lerp(p.hdRY, -y, up); p.spRX = lerp(p.spRX, gun ? .10 - pitch * .3 : .10, up); p.hdRX = lerp(p.hdRX, -.10, up); p.spRZ *= 1 - up * .8; p.hipRZ *= 1 - up * still * .6;
  p.fLz += .16 * up * still; p.fRz -= .13 * up * still; p.fRp += .20 * up * still; p.fRy += .018 * up * still; p.fRx += .03 * up * still; p.hipY -= .045 * up * still;
  let g = mix(K.low[e], K.up[e], u), d = norm(mix(K.low[e + 1], K.up[e + 1], u)); g[1] += sway; if (gun) { const q = load > 0 ? sin(PI * clamp(load * 1.15)) : 0; g = [g[0] + .02 * q, g[1] - .10 * q, g[2] - .05 * q - kick * .055]; d = norm([d[0] + .30 * q, d[1] + .38 * q + kick * (kind === 'pistol' ? .22 : .13), d[2]]); g[1] += kick * .015; } if (eye || gun) { g = round(turn(g)); d = round(turn(d)); } g = g.map((v, i) => v + base[i]);
  if (!gun) { fist(p, 'R', w, g, eye ? turn(K.fd) : K.fd, d); if (kind === 'two') fist(p, 'L', w, g.map((v, i) => v - d[i] * .125), eye ? turn([-.5, 0, 1]) : [-.5, 0, 1], d); else { p.hLx = lerp(p.hLx, -.02, up * .9); p.hLy = lerp(p.hLy, -.24, up * .9); p.hLz = lerp(p.hLz, .30, up * .9); p.cL = lerp(p.cL, .7, up); } }
  else {
    const a = RAKE[kind], n0 = [0, 1, 0], k0 = d[1], v = norm(n0.map((q, i) => q - d[i] * k0)), ca = cos(a), sa = sin(a), fd = d.map((q, i) => q * ca - v[i] * sa), td = v.map((q, i) => q * ca + d[i] * sa); fist(p, 'R', w, g, fd, td, .84); p.eRx = lerp(p.eRx, .55, w); p.eRy = lerp(p.eRy, -.6, w);
    // the left hand steadies the gun, and fetches the rounds
    const r = [-d[2], 0, d[0]], at = kind === 'pistol' ? g.map((q, i) => q + d[i] * .012 - v[i] * .030 - r[i] * .012) : g.map((q, i) => q + d[i] * .30 + v[i] * .012), lf = kind === 'pistol' ? [r[0] * .8 + d[0], r[1] * .8 + d[1] - .1, r[2] * .8 + d[2]] : r, lt = kind === 'pistol' ? v : d, lw = one ? 0 : kind === 'pistol' ? up * w : w, belt = [.16, 1.02 + p.hipY, .16], q = load > 0 ? k(load, 0, 0, .28, 1, .42, 1, .72, 0, 1, 0) : 0;
    fist(p, 'L', max(lw, load > 0 ? sin(PI * clamp(load)) ** .4 : 0), mix(at, belt, q), lf, lt, .72); p.eLx = lerp(p.eLx, .7, w); p.eLy = lerp(p.eLy, -.7, w);
  }
}
// Bare hands. a fist at g (the wrist, measured from the chest or the eye), knuckles along fd, thumb side towards td
const knuckle = (p, s, w, g, fd, td, B) => { hold(p, s, w, B.turn(g).map((v, i) => v + B.at[i]), norm(B.turn(fd)), norm(B.turn(td)), .97); p['e' + s + 'x'] = lerp(p['e' + s + 'x'], .55, w); p['e' + s + 'y'] = lerp(p['e' + s + 'y'], -.9, w); };
const front = (p, eye, pitch = 0) => { const c = cos(pitch), s = sin(pitch); return { eye, at: eye || [p.hipX, 1.468 + p.hipY, p.hipZ + .02], turn: eye ? v => [v[0], v[1] * c + v[2] * s, v[2] * c - v[1] * s] : v => v }; };
// both up in front of the chin, left one leading
const UP = { L: [[.105, .035, .335], [.115, -.265, .40]], R: [[-.105, .015, .225], [-.125, -.285, .32]] }, KF = { L: [-.22, .80, .55], R: [.22, .80, .55] }, KT = [0, .55, -.80], EF = { L: [-.12, .62, .78], R: [.12, .62, .78] }, ET = { L: [-.86, .50, -.18], R: [.86, .50, -.18] };
function guard(p, up, eye, pitch, still, t) {
  const B = front(p, eye, pitch), b = sin(t * 5.2) * .007 * still, e = eye ? 1 : 0; p.spRY = lerp(p.spRY, -.20, up); p.hipRY = lerp(p.hipRY, -.24, up * still); p.hdRY = lerp(p.hdRY, .40, up); p.spRX = lerp(p.spRX, .15, up); p.hdRX = lerp(p.hdRX, -.02, up); p.spRZ *= 1 - up * .8; p.hipRZ *= 1 - up * still * .6;
  p.fLz += .17 * up * still; p.fRz -= .14 * up * still; p.fRp += .34 * up * still; p.fRy += .032 * up * still; p.fRx += .03 * up * still; p.hipY -= (.055 - b) * up * still; for (const s of 'LR') { const g = [...UP[s][e]]; g[1] += b; knuckle(p, s, up, g, eye ? EF[s] : KF[s], eye ? ET[s] : KT, B); p['cl' + s] = lerp(p['cl' + s], .10, up); }
}
// a punch from the guard. s: which hand, S = [drawn back, landed, held, home], over: a hook that comes round instead of straight
function punch(p, t, s, S, over, E) {
  const [a, b, c, d] = S, m = s === 'L' ? 1 : -1, o = s === 'L' ? 'R' : 'L', x = k(t, 0, 0, a, -.22, b, 1, c, .92, d, 0), X = max(0, x); let B = front(p); stand(p, 0); guard(p, 1, null, 0, 1, 0); const y = over ? .62 : s === 'L' ? .16 : .52;
  p.spRY -= m * y * x * .62; p.hipRY -= m * y * x * .5; p.hdRY = -(p.spRY + p.hipRY) * .95; p.spRX += .10 * X; p.hipZ += .07 * X; if (s === 'R') { p.fRp += .35 * X; p.fRy += .03 * X; } else p.fLz += .05 * X; B.at = [p.hipX, 1.468 + p.hipY, p.hipZ + .02];
  const e = E ? 1 : 0, F = E ? EF : KF, K0 = E ? ET[s] : KT; if (E) B = front(p, E.eye, E.pitch); const g0 = UP[s][e], g1 = E ? over ? [m * .01, -.17, .50] : [-m * .015, -.13, .66] : over ? [m * .02, -.02, .47] : [-m * .015, .01, .60], mid = over ? sin(PI * clamp(x)) * .17 : 0, g = g0.map((v, i) => lerp(v, g1[i], x)); g[0] += m * mid; const u = clamp(x), fd = over ? mix(F[s], [-m * .95, .05, .35], u) : mix(F[s], [-m * .04, -.02, 1], u), td = over ? mix(K0, [0, .9, -.2], u) : mix(K0, [-m * .92, .15, 0], u);
  knuckle(p, s, 1, g, fd, td, B); p['e' + s + 'x'] = lerp(.55, .95, u); p['e' + s + 'y'] = lerp(-.9, over ? .15 : -.35, u); p['cl' + s] = lerp(.10, .16, u); knuckle(p, o, 1, UP[o][e], F[o], E ? ET[o] : KT, B); p.breath = 0;
}
// Axes and the bat, both hands on the handle. The shaft goes round in a fan and whatever leads, leads: an edge follows the way it travels.
// S as for strike(). over: straight down from above the head instead of across
// the same blow as he sees it himself: hands and weapon cross in front of his eyes instead of below them
function seen(p, t, S, over, E, two) {
  for (const q of ['spRX', 'hipRX', 'spRY', 'hipRY', 'hdRX', 'hdRY', 'hipZ']) p[q] *= over ? .16 : .5; p.hipY *= .5; const [a, b, c, d] = S, B = front(p, E.eye, E.pitch), R0 = HELD[two ? 'two' : 'one'].up; let g, q, f;
  if (over) { const r = k(t, 0, -.28, a, -.80, b, 1.50, c, 2.05, d, -.28), l = clamp(t / a) * (1 - clamp((t - c) / (d - c))); g = [k(t, 0, R0[2][0], a, -.17, b, -.05, c, -.04, d, R0[2][0]), k(t, 0, R0[2][1], a, .09, b, -.17, c, -.37, d, R0[2][1]), k(t, 0, R0[2][2], a, .26, (a + b) / 2, .40, b, .50, c, .46, d, R0[2][2])]; q = [lerp(R0[3][0], .03, l), cos(r), sin(r)]; f = mix(HELD[two ? 'two' : 'one'].fd, [0, -sin(r), cos(r)], l); }
  else { const r = k(t, 0, -.9, a, -1.15, b, .10, c, 1.45, d, 2.4), e = k(t, 0, 1.25, a, .62, b, .20, c, .02, d, 1.25), l = k(t, 0, 0, a, 1, c, 1, d, 0); g = [k(t, 0, R0[2][0], a, -.27, b, -.05, c, .22, d, R0[2][0]), k(t, 0, R0[2][1], a, -.13, b, -.19, c, -.25, d, R0[2][1]), k(t, 0, R0[2][2], a, .34, b, .50, c, .38, d, R0[2][2])]; q = norm(mix(R0[3], [sin(r) * cos(e), sin(e), cos(r) * cos(e)], l)); f = mix(HELD[two ? 'two' : 'one'].fd, [cos(r), -.15, -sin(r)], l); }
  const T = v => B.turn(v), at = v => T(v).map((x, i) => x + B.at[i]); q = norm(q); fist(p, 'R', 1, at(g), T(f), T(q)); if (two) fist(p, 'L', 1, at(g.map((v, i) => v - q[i] * .14)), T(over ? mix([-.5, 0, 1], f, .7) : [-.5, 0, 1]), T(q)); p.eRx = p.eLx = .8; p.eRy = p.eLy = -.7; p.clR = p.clL = .06;
}
function heave(p, t, S, over, E) {
  strike(p, t, S, over); if (E) return seen(p, t, S, over, E, 1); const [a, b, c, d] = S, h = p.hipY, z = p.hipZ; let g, q, f;
  if (over) { const r = k(t, 0, -.5, a, -1.35, b, 1.62, c, 2.15, d, -.25), e = k(t, 0, .1, a, .06, b, 0, d, .16); g = [k(t, 0, -.16, a, -.06, b, -.03, c, -.03, d, -.21), k(t, 0, 1.40, a, 1.76, (a + b) / 2, 1.80, b, 1.33, c, 1.06, d, 1.38), k(t, 0, .25, a, .10, (a + b) / 2, .28, b, .46, c, .42, d, .25)]; q = [-e, cos(r), sin(r)]; f = [e * .6, -sin(r), cos(r)]; p.spRY *= .5; p.hipRY *= .5; p.hdRY = -(p.spRY + p.hipRY) * .9; }
  else { const r = k(t, 0, -2.4, a, -2.55, b, .05, c, 1.55, d, -2.65), e = k(t, 0, 1.15, a, .62, b, -.04, c, -.10, d, 1.05); g = [k(t, 0, -.21, a, -.27, b, -.03, c, .24, d, -.21), k(t, 0, 1.38, a, 1.42, b, 1.24, c, 1.12, d, 1.38), k(t, 0, .24, a, .05, b, .45, c, .27, d, .24)]; q = [sin(r) * cos(e), sin(e), cos(r) * cos(e)]; const l = k(t, 0, 0, a, .8, b, 1, c, 1, d, 0); f = mix([.45, 0, 1], [cos(r), -.15, -sin(r)], l); }
  g[1] += h; g[2] += z * .6; q = norm(q); fist(p, 'R', 1, g, f, q); fist(p, 'L', 1, g.map((v, i) => v - q[i] * .165), over ? mix([-.5, 0, 1], f, .7) : mix([-.5, 0, 1], [-f[0], f[1], abs(f[2]) + .5], .4), q); p.eRx = .85; p.eRy = over ? .1 : -.25; p.eLx = .85; p.eLy = over ? .1 : -.45; p.clR = p.clL = over ? k(t, 0, 0, a, .28, b, .05, d, 0) : .06;
}
export const gripOf = k => k === 'fists' ? k : WEAPONS[k]?.as || (WEAPONS[k]?.two ? 'two' : 'one');
function kneel(p, t) {
  // left foot flat in front, right knee down
  p.hipY = -.47; p.hipZ = -.10; p.hipRX = .16; p.hipRZ = .03; p.spRX = .30; p.hdRX = .12; breathe(p, t);
  p.fLx = .14; p.fLz = .20; p.fLw = .15; p.kL = .22; p.fRx = .14; p.fRz = -.46; p.fRy = .125; p.fRp = 1.22; p.fRt = -1.2; p.fRw = 0; p.kR = .18;
}
function seat(p, t, h = .47) {
  p.hipY = h - .975 + .075; p.hipZ = -.12; p.hipRX = -.22; p.spRX = .14; breathe(p, t);
  p.fLx = .16; p.fLz = .40; p.kL = .34; p.fRx = .17; p.fRz = .34; p.kR = .4; p.fLw = .25; p.fRw = .3;
}
function strike(p, t, S, over) {
  // S = [windup end, contact, follow end, recover end]
  const [a, b, c, d] = S;
  p.fLx = .16; p.fRx = .17; p.kL = .3; p.kR = .3; p.fLw = .1; p.fRw = .55;
  p.fLz = k(t, 0, .03, a, .02, b, .30, d, .24); p.fLy = .098 + .05 * sin(PI * clamp((t - a) / (b - a))); p.fRz = -.14; p.fRp = k(t, a, 0, b, .5, c, .55, d, .1); p.fRy = .098 + k(t, a, 0, b, .05, c, .055, d, .008);
  p.hipY = k(t, 0, -.03, a, -.07, b, -.10, c, -.13, d, -.05); p.hipZ = k(t, 0, 0, a, -.06, b, .10, c, .13, d, .05);
  p.cR = .92; p.thR = .95; p.cL = .5;
  p.hipRY = k(t, 0, -.1, a, -.5, b, .22, c, .42, d, .0); p.spRY = k(t, 0, 0, a, -.62, b, .35, c, .72, d, .05); p.hdRY = -(p.hipRY + p.spRY) * .82;
  if (over) {
    p.spRX = k(t, 0, .05, a, -.24, b, .42, c, .62, d, .1); p.hipRX = k(t, a, -.02, b, .16, c, .22, d, .04); p.hipRY *= .55; p.spRY *= .55; p.hdRY = -(p.hipRY + p.spRY) * .9; p.hdRX = k(t, a, .1, b, -.2, c, -.3, d, 0);
    p.hRx = k(t, 0, .07, a, .10, b, -.10, c, -.16, d, .07); p.hRy = k(t, 0, -.4, a, .26, (a + b) / 2, .34, b, -.08, c, -.42, d, -.42); p.hRz = k(t, 0, .16, a, -.02, (a + b) / 2, .2, b, .48, c, .33, d, .14);
    p.eRy = k(t, 0, 0, a, .35, b, -.2, d, 0); p.eRx = .75; p.wR = 0; p.vR = k(t, 0, -.2, a, -.75, b, .25, c, .55, d, -.2); p.clR = k(t, 0, 0, a, .35, b, .1, d, 0); p.tR = k(t, 0, .15, a, 0, d, .15);
  } else {
    p.spRX = k(t, 0, .04, a, .02, b, .22, c, .30, d, .06); p.spRZ = k(t, a, -.08, b, .1, d, 0); p.hdRX = k(t, a, 0, b, -.12, d, 0);
    p.hRx = k(t, 0, .07, a, .34, (a + b) / 2, .28, b, -.02, c, -.42, d, .07); p.hRy = k(t, 0, -.4, a, .04, b, -.10, c, -.20, d, -.42); p.hRz = k(t, 0, .16, a, -.22, (a + b) / 2, .30, b, .49, c, .22, d, .14);
    p.eRy = k(t, 0, 0, a, -.25, b, .1, c, .4, d, 0); p.eRx = k(t, a, .8, b, .9, d, .45); p.tR = k(t, 0, .15, a, -.9, b, -1.35, c, -1.5, d, .15); p.vR = k(t, 0, -.2, a, -.7, b, .3, c, .7, d, -.2); p.clR = k(t, 0, 0, a, .2, d, 0); p.cfR = k(t, 0, 0, a, -.25, b, .3, c, .4, d, 0);
  }
  p.hLx = k(t, 0, .1, a, .06, b, .24, c, .3, d, .1); p.hLy = k(t, 0, -.42, a, -.12, b, -.36, c, -.34, d, -.5); p.hLz = k(t, 0, .1, a, .36, b, .02, c, -.16, d, .05); p.eLx = .8; p.breath = 0;
}

// where the hands go for the next thing picked up, poured or put away
export const LIFT = .40, REACH = { at: [.3, .45, .3], two: 0, side: 'L' }, POUR = { l: 1, y: 1, z: .6, a: 0, at: [0, 1, .3] }, PEER = { y: 1, z: .55, low: 0 };
// something in his hands as he goes. two: hugged in front, that far apart; otherwise it hangs from the left hand. kg: what it weighs
export function bear(p, { low = 0, up = 0, two = 0, lap = 0, w = 1, kg = 0, eye = null, phase = 0, v = 0 }) {
  if (w <= .001) return; const h = clamp(kg / 20), m = clamp(v / 1.2), s = sin(phase * TAU);
  // an animal: it lies on his left forearm against his chest, the other arm round it from outside
  if (lap) { const A = eye ? 0 : p.hipRX + .5 * p.spRX, b = .008 * sin(phase * TAU * 2) * m, c = eye ? [eye[0], eye[1] - .40 + b, eye[2] + .37] : [p.hipX, .975 + p.hipY + .20 * cos(A) - .25 * sin(A) + b, p.hipZ + .20 * sin(A) + .25 * cos(A)];
    hold(p, 'L', w, [c[0] - .07, c[1] - .075, c[2] + .01], [-.95, .12, .22], [.1, .45, .88], .30); hold(p, 'R', w, [c[0] + .02, c[1] - .045, c[2] + .105], [.93, .18, -.30], [-.1, .95, .25], .32); p.eLx = lerp(p.eLx, .75, w); p.eLy = lerp(p.eLy, -.8, w); p.eLz = lerp(p.eLz, -.2, w); p.eRx = lerp(p.eRx, .9, w); p.eRy = lerp(p.eRy, -.7, w); p.eRz = lerp(p.eRz, -.1, w); p.spRX = lerp(p.spRX, p.spRX - .05, w); p.spRY *= 1 - w * .7; p.hdRX += .10 * w; p.hdRY = lerp(p.hdRY, p.hdRY * .6 + .10, w); }
  else if (two) { const c = eye ? [eye[0], eye[1] - .56 - low, eye[2] + .40] : [p.hipX, 1.04 + up + p.hipY, p.hipZ + .37 - up * .4 + max(0, p.hipRX) * .25]; for (const [S, d] of [['L', 1], ['R', -1]]) { hold(p, S, w, [c[0] + d * two, c[1], c[2] - .06], [-d * .22, -.30, .92], [0, .95, .3], .34); p['e' + S + 'x'] = lerp(p['e' + S + 'x'], .8, w); p['e' + S + 'y'] = lerp(p['e' + S + 'y'], -.6, w); } p.spRX = lerp(p.spRX, -.05, w * .8); p.spRY *= 1 - w * .7; p.hdRX += .06 * w; }
  else if (eye) { grasp(p, 'L', w, [eye[0] + .27, eye[1] - .36 + .012 * abs(s) * m, eye[2] + .44], [0, -1, .10], [0, 0, 1], .95); p.eLx = lerp(p.eLx, .9, w); }
  else { p.oL *= 1 - w; p.qL *= 1 - w; for (const [k, x] of [['hLx', .085], ['hLy', -.535], ['hLz', .02 + .035 * s * m], ['eLx', .35], ['eLy', 0], ['eLz', -1], ['tL', .0], ['wL', -.04], ['vL', 0], ['cL', .95], ['thL', .95], ['cfL', 0]]) p[k] = lerp(p[k], x, w); p.clL -= .07 * h * w; p.spRZ += .075 * h * w; p.hipX -= .012 * h * w; }
}
// the right hand goes to a shoulder or a side for the weapon there. n: which of the four places, u: 0..1 out and back
export function fetch(p, n, u, eye) { const w = sin(PI * clamp(u)) ** .7, at = [[-.20, 1.60, -.10], [.13, 1.58, -.04], [-.27, 1.03 + p.hipY, .03], [.20, 1.06 + p.hipY, .17]][n]; if (w <= .001) return; grasp(p, 'R', w, at, n < 2 ? [.2, .35, -1] : n === 2 ? [0, -1, -.1] : [.8, -.5, .1], n < 2 ? [n ? .4 : -.2, 1, 0] : [0, -.2, 1], .8); p.eRx = lerp(p.eRx, .95, w); p.eRy = lerp(p.eRy, n < 2 ? .5 : -.1, w); p.clR = lerp(p.clR, n < 2 ? .28 : 0, w); if (n < 2) p.spRY += (n ? .10 : -.14) * w; }

// dur: length, loop, prop: item in hand, ev: [time, name] events
export const ANIMS = {
  idle: { name: 'Idle', loop: 1, f: (p, t) => stand(p, t) },
  tired: { name: 'Exhausted', loop: 1, f: (p, t) => {
    stand(p, t); const b = sin(t * 3.3); p.hipY = -.12; p.hipRX = .5; p.hipZ = -.12; p.spRX = .52 + b * .035; p.hdRX = -.35 - b * .03; p.fLz = .06; p.fRz = .02; p.fLx = .19; p.fRx = .19; p.kL = p.kR = .3; p.hipRY = p.spRY = p.hipRZ = p.spRZ = 0; p.hipX = 0;
    hold(p, 'L', 1, [.215, .60, .16], [-.55, -.75, .35], [-.8, .4, .2], .35); hold(p, 'R', 1, [-.215, .60, .13], [.55, -.75, .35], [.8, .4, .2], .35);
  } },
  jacket: { name: 'Fix the jacket', dur: 2.6, f: (p, t) => {
    stand(p, t); const w = k(t, 0, 0, .55, 1, 1.9, 1, 2.6, 0), tug = k(t, .6, 0, .85, 1, 1.05, .15, 1.3, 1, 1.6, .2, 2, 0);
    for (const s of 'LR') { p['h' + s + 'x'] = lerp(p['h' + s + 'x'], -.045, w); p['h' + s + 'y'] = lerp(p['h' + s + 'y'], -.185 - .05 * tug, w); p['h' + s + 'z'] = lerp(p['h' + s + 'z'], .235, w); p['e' + s + 'x'] = lerp(.45, 1.0, w); p['e' + s + 'y'] = -w * .8; p['t' + s] = lerp(.35, -.2, w); p['c' + s] = lerp(.38, .85, w); p['cl' + s] = tug * .16; p['cf' + s] = -tug * .12; }
    p.spRX = .02 - tug * .07; p.hdRX = w * .06 - tug * .12; p.hdRZ = k(t, .8, 0, 1.2, .14, 1.7, -.12, 2.3, 0); p.hipY -= tug * .006;
  } },
  look: { name: 'Look around', dur: 4, f: (p, t) => { stand(p, t); const y = k(t, 0, 0, .7, .85, 1.7, .8, 2.5, -.8, 3.4, -.75, 4, 0); p.hdRY = y * .8; p.spRY += y * .35; p.hipRY += y * .1; p.hdRX = -.04 + .06 * abs(y); } },
  hair: { name: 'Sweep hair back', dur: 2.2, f: (p, t) => {
    stand(p, t); const w = k(t, 0, 0, .55, 1, 1.35, 1, 2.2, 0), s = k(t, .55, 0, 1.3, 1);
    p.hRx = lerp(p.hRx, -.11, w); p.hRy = lerp(p.hRy, lerp(.29, .375, s), w); p.hRz = lerp(p.hRz, lerp(.13, -.03, s), w); p.eRx = lerp(.45, 1, w); p.eRy = -w * .4; p.eRz = lerp(-1, .5, w); p.clR = w * .28; p.tR = lerp(.35, .3, w); p.wR = w * lerp(.1, .55, s); p.cR = lerp(.38, .16, w); p.hdRX = w * lerp(.12, -.12, s); p.hdRZ = -w * .1; p.spRZ -= w * .04;
  } },
  swing: { name: 'Swing', dur: .95, prop: 'wrench', ev: [[.34, 'whoosh'], [.44, 'hit']], f: (p, t, E) => { strike(p, t, [.32, .45, .60, .95]); if (E) seen(p, t, [.32, .45, .60, .95], 0, E); } },
  smash: { name: 'Overhead smash', dur: 1.1, prop: 'wrench', ev: [[.42, 'whoosh'], [.55, 'hit']], f: (p, t, E) => { strike(p, t, [.40, .56, .70, 1.1], 1); if (E) seen(p, t, [.40, .56, .70, 1.1], 1, E); } },
  hew: { name: 'Two-handed swing', dur: .95, prop: 'axe', ev: [[.34, 'whoosh'], [.44, 'hit']], f: (p, t, E) => heave(p, t, [.32, .45, .60, .95], 0, E) },
  cleave: { name: 'Two-handed cut', dur: 1.1, prop: 'axe', ev: [[.42, 'whoosh'], [.55, 'hit']], f: (p, t, E) => heave(p, t, [.40, .56, .70, 1.1], 1, E) },
  guard: { name: 'Fists up', loop: 1, f: (p, t) => { stand(p, t); guard(p, 1, null, 0, 1, t); } },
  jab: { name: 'Jab', dur: .42, ev: [[.07, 'swish'], [.13, 'hit']], f: (p, t, E) => punch(p, t, 'L', [.05, .13, .18, .42], 0, E) },
  cross: { name: 'Cross', dur: .52, ev: [[.10, 'swish'], [.18, 'hit']], f: (p, t, E) => punch(p, t, 'R', [.08, .18, .24, .52], 0, E) },
  hook: { name: 'Hook', dur: .60, ev: [[.13, 'swish'], [.23, 'hit']], f: (p, t, E) => punch(p, t, 'R', [.11, .23, .30, .60], 1, E) },
  shove: { name: 'Shove', dur: .75, ev: [[.2, 'whoosh']], f: (p, t) => {
    stand(p, t); const w = k(t, 0, 0, .18, 1, .5, 1, .75, 0), x = k(t, .14, 0, .28, 1, .42, 1, .65, 0);
    for (const s of 'LR') { p['h' + s + 'x'] = lerp(p['h' + s + 'x'], -.06, w); p['h' + s + 'y'] = lerp(p['h' + s + 'y'], lerp(-.14, -.03, x), w); p['h' + s + 'z'] = lerp(p['h' + s + 'z'], lerp(.16, .51, x), w); p['e' + s + 'x'] = .9; p['e' + s + 'y'] = -.6; p['t' + s] = lerp(.35, -1.3, w); p['w' + s] = lerp(.08, -1.1, w); p['c' + s] = lerp(.38, .1, w); p['cf' + s] = x * .3; }
    p.hipZ = lerp(-.05 * w, .12, x); p.hipY = -.05 * w - .04 * x; p.spRX = -.08 * w + .3 * x; p.hdRX = -.2 * x; p.fLz = .035 + .24 * x; p.fRz = -.12 * w; p.fRp = .45 * x; p.fRy = .098 + .045 * x;
  } },
  hurt: { name: 'Take a hit', dur: .7, f: (p, t) => { stand(p, t); const w = k(t, 0, 0, .09, 1, .25, .75, .7, 0); p.spRX = -.28 * w; p.spRY = .5 * w; p.hdRX = -.3 * w; p.hdRY = .35 * w; p.hipZ = -.11 * w; p.hipY = -.06 * w; p.fRz = -.035 - .2 * k(t, 0, 0, .14, 1, .45, 1, .7, 0); p.hLx = .075 + .2 * w; p.hLy = -.525 + .2 * w; p.hRx = .08 + .24 * w; p.hRy = -.52 + .26 * w; p.hRz = .02 + .1 * w; p.cL = p.cR = .2; } },
  kneel: { name: 'Wrenching (low)', loop: 1, prop: 'ratchet', ev: [[.25, 'ratchet'], [.62, 'ratchet']], period: .9, f: (p, t) => {
    kneel(p, t); const c = sin(t / .9 * TAU), q = c > 0 ? c : c * .8; p.spRY = -.12 + q * .07; p.hdRX = .22; p.hdRY = -.1 + .04 * sin(t * .7);
    hold(p, 'R', 1, [-.10 - .03 * q, .64 + .06 * q, .50 - .015 * abs(q)], [.25, -.1, .95], [.85, .45 + .45 * q, 0]); hold(p, 'L', 1, [.17, .70, .47], [-.2, .05, 1], [-.35, .9, 0], .5); p.eRx = .9; p.eLx = .9;
  } },
  standwork: { name: 'Wrenching (standing)', loop: 1, prop: 'ratchet', ev: [[.3, 'ratchet'], [.7, 'ratchet']], period: 1, f: (p, t) => {
    stand(p, t); const c = sin(t * TAU); p.hipY = -.06; p.hipRX = .22; p.hipZ = -.09; p.spRX = .36; p.hdRX = .18; p.fLx = .19; p.fRx = .19; p.fLz = .08; p.fRz = -.06; p.kL = p.kR = .25; p.spRY = -.08 + c * .05; p.hipRZ = p.hipX = 0;
    hold(p, 'R', 1, [-.13 - .02 * c, .93 + .05 * c, .47], [.35, -.35, .87], [.85, .5 + .4 * c, .1]); hold(p, 'L', 1, [.18, .95, .45], [-.3, -.5, .8], [-.5, .5, .3], .5); p.eRx = p.eLx = .9;
  } },
  craft: { name: 'Work at the bench', loop: 1, prop: 'hammer', ev: [[.42, 'clank']], period: 1.05, f: (p, t) => {
    stand(p, t); const u = (t % 1.05) / 1.05, h = k(u, 0, 1, .28, 1.25, .4, 0, .5, .16, .6, .1, 1, 1); p.hipRX = .1; p.spRX = .24 + (1 - h) * .06; p.hdRX = .28; p.spRY = -.05 - h * .08; p.hipRZ = p.hipX = 0; p.fLz = .06; p.fRz = -.04;
    hold(p, 'R', 1, [-.14, 1.06 + .24 * h, .43 - .10 * h], [.1, -.2 + .3 * h, 1], [.15, .55 * h + .05, 1 - h * .55]); hold(p, 'L', 1, [.15, 1.02, .42], [-.6, -.3, .8], [-.4, .5, .7], .6); p.eRx = p.eLx = .9;
    // hammer shaft points along the thumb: forward on the blow, up on the lift
    p.tdRx = .1; p.tdRy = lerp(-.05, 1, clamp(h)); p.tdRz = lerp(1, .15, clamp(h)); p.fdRx = .35; p.fdRy = lerp(-.95, .0, clamp(h)); p.fdRz = lerp(-.0, 1, clamp(h));
  } },
  eat: { name: 'Eat from a can', dur: 4.4, prop: 'can', prop2: 'spoon', f: (p, t) => {
    stand(p, t); const w = k(t, 0, 0, .5, 1, 3.9, 1, 4.4, 0), u = ((t - .5) % 1.65) / 1.65, m = t > .5 && t < 3.8 ? k(u, 0, 0, .28, 0, .5, 1, .66, 1, .95, 0) : 0;
    p.eLx = .6; p.eLy = -.6 * w; p.eRx = lerp(.45, .9, w); p.eRy = -.6 * w; p.hdRX = w * lerp(.24, .06, m) + (u > .66 ? .02 * sin(t * 22) * w : 0); p.hipRZ = p.hipX = p.hipRY = p.spRZ = p.spRY = 0; p.hdRY = p.hdRZ = 0;
    grasp(p, 'L', w, [.06, 1.29, .29], [-.9, -.05, .5], [0, 1, .05], .56);
    const lift = sin(m * PI) * .03, gp = mix([-.005, 1.395 + .006 * sin(t * 9) * (1 - m), .235], [-.060, 1.680, .205 + lift], m); grasp(p, 'R', w, gp, mix([.75, .1, .2], [.7, .55, .1], m), mix([.55, -.62, .5], [.52, .12, -.80], m), .85); p.clR = m * .06;
  } },
  drink: { name: 'Drink', dur: 3, prop2: 'bottle', f: (p, t) => {
    stand(p, t); const w = k(t, 0, 0, .7, 1, 2.2, 1, 3, 0), a = k(t, .55, 0, 1, 1, 2, 1, 2.35, 0);
    p.eRx = lerp(.45, .95, w); p.eRy = lerp(0, -.35, w); p.clR = a * .12; p.hdRX = -.36 * a; p.spRX = .02 - .05 * a; if (a > .9) p.hdRX += .015 * sin(t * 14); p.hipRZ = p.hipX = p.hipRY = p.spRZ = p.spRY = 0; p.hdRY = p.hdRZ = 0;
    grasp(p, 'R', w, mix([-.10, 1.40, .27], [-.074, 1.764, .176], a), mix([.8, .1, .45], [.85, .42, .30], a), mix([.1, 1, .05], [.13, -.32, -.93], a), .62);
  } },
  sit: { name: 'Sit back', loop: 1, f: (p, t) => {
    seat(p, t); p.hipRX = -.42; p.spRX = .16; p.hdRX = .12 + .02 * sin(t * .6); p.hdRY = .16 * sin(t * .23);
    hold(p, 'R', 1, [-.27, .60, .13], [.15, -.45, .85], [.8, .4, .1], .3); p.hLx = .36; p.hLy = -.13; p.hLz = -.02; p.eLy = -.5; p.eLz = -.7; p.tL = -.9; p.clL = .12; p.fLz = .5; p.fLp = -.0; p.kL = .45;
  } },
  // S: what his hands are at, out of the piece he plays (tunes.js)
  guitar: { name: 'Play guitar', loop: 1, prop3: 'guitar', period: .6, f: (p, t, S) => {
    seat(p, t); const st = S ? S.st : sin(t * TAU / .6), b = sin(t * TAU / (S ? 3.4 : 2.4)), N = S ? S.neck : k(b, -.4, 1, .4, 0); p.hipRX = -.05; p.spRX = .22 + .03 * abs(st); p.spRZ = b * .05; p.hdRX = .22 + .07 * (S ? S.tap : abs(sin(t * PI / .6))); p.hdRY = .32 + .1 * b; p.hdRZ = b * .07; p.fLp = 0;
    p.fRp = -.22 * (S ? S.tap : max(0, st)); hold(p, 'R', 1, [-.17, .80 + .05 * st, .185], [.75, -.62, .1], [.35, .5, .75], .38); hold(p, 'L', 1, [.435 - .075 * N, .965, .175], [-.18, .75, -.62], [.75, .5, .3], .62); p.eRx = 1; p.eRz = -.6; p.eLy = -.9; p.eLx = .5; p.eLz = -.2; p.eRy = .1; p.clR = .08;
  } },
  // on his feet, the strap over his shoulder, a foot tapping. S.go: how he walks meanwhile; the guitar goes along with his hips (S.at)
  strum: { name: 'Play guitar standing', loop: 1, prop3: 'guitar', strap: 2, period: .6, f: (p, t, S) => {
    const G = S?.go, w = G ? ss(.08, .6, G.v) : 0; if (G) locomotion(p, G); else stand(p, t); const x0 = p.hipX * w, y0 = p.hipY * w, st = S ? S.st : sin(t * TAU / .6), b = sin(t * TAU / (S ? 3.4 : 2.4)) * (1 - w), N = S ? S.neck : k(b, -.4, 1, .4, 0), beat = S ? S.tap : abs(sin(t * PI / .6)), Y = .285 + y0; if (S) S.at = [x0, y0]; p.spRY *= .35; p.hipRZ = lerp(b * .03, p.hipRZ, w); p.spRZ = b * .03; p.hipX = lerp(b * .012, p.hipX, w); p.spRX = .10 + .02 * abs(st); p.hdRX = lerp(.20, .05, w) + .06 * beat; p.hdRY = lerp(.28, .06, w) + .1 * b; p.hdRZ = b * .06;
    if (w < 1) { const q = (1 - w) * (S ? S.tap : max(0, st)); p.fRx = lerp(.17, p.fRx, w); p.fLx = lerp(.15, p.fLx, w); p.fRp = lerp(0, p.fRp, w) + .20 * q; p.fRy += .025 * q; } hold(p, 'R', 1, [-.17 + x0, .80 + Y + .05 * st, .175], [.75, -.62, .1], [.35, .5, .75], .38); hold(p, 'L', 1, [.435 - .075 * N + x0, .965 + Y - .01, .168], [-.18, .75, -.62], [.75, .5, .3], .62); p.eRx = 1; p.eRz = -.6; p.eLy = -.9; p.eLx = .5; p.eLz = -.2; p.eRy = .1; p.clR = .08;
  } },
  sleep: { name: 'Sleep', loop: 1, f: (p, t) => {
    p.hipRX = -PI / 2; p.hipY = -.975 + .125; p.hipZ = 0; p.breath = sin(t * 1.1) * .03; p.hdRX = .1; p.hdRY = .4;
    p.fLx = .13; p.fLy = .12; p.fLz = .86; p.fRx = .12; p.fRy = .1; p.fRz = .83; p.fLp = p.fRp = -1.2; p.fLw = p.fRw = .1; p.kL = p.kR = .2;
    p.hLx = -.09; p.hLy = -.29; p.hLz = .15 + p.breath * .3; p.eLx = 1; p.eLy = -.4; p.tL = .1; p.hRx = .16; p.hRy = -.47; p.hRz = .02; p.cL = .3; p.cR = .5;
  } },
  stomp: { name: 'Stomp', dur: .85, ev: [[.42, 'stomp']], f: (p, t) => {
    stand(p, t); const u = k(t, 0, 0, .28, 1, .42, -.12, .56, 0, .85, 0), w = k(t, 0, 0, .15, 1, .6, 1, .85, 0); p.hipRZ = p.hipRY = p.spRY = p.spRZ = 0; p.hipX = .045 * w; p.fRx = lerp(.10, .06, w); p.fRy = .098 + .40 * max(0, u); p.fRz = lerp(-.035, .27, w); p.fRp = -.12 * max(0, u) + .1 * w; p.fRt = 0; p.kR = .3; p.kL = .3;
    p.hipY = -.03 * w - .06 * max(0, -u * 8); p.spRX = .10 * w + .22 * k(t, .3, 0, .42, 1, .6, .6, .85, 0); p.hdRX = .25 * w; for (const h of 'LR') { p['h' + h + 'x'] += .13 * w; p['h' + h + 'y'] += .13 * w; p['h' + h + 'z'] += .05 * w; p['c' + h] = .7; }
  } },
  chop: { name: 'Swing an axe', loop: 1, prop: 'axe', ev: [[.30, 'whoosh'], [.42, 'chop']], period: 1.55, f: (p, t) => {
    stand(p, t); const u = (t % 1.55) / 1.55, w = k(u, 0, .35, .22, 1, .40, 0, .52, 0, .78, .2, 1, .35), b = u > .22 && u < .45 ? sin((u - .22) / .23 * PI) : 0; p.hipRZ = p.hipX = p.spRZ = 0; p.fLx = .19; p.fRx = .20; p.fLz = .20; p.fRz = -.16; p.fRp = .25 * (1 - w); p.fRy = .098 + .025 * (1 - w); p.kL = p.kR = .3; p.hipY = -.07 - .03 * (1 - w); p.hipZ = lerp(.05, -.05, w);
    p.hipRY = lerp(.15, -.35, w); p.spRY = lerp(.25, -.55, w); p.spRX = lerp(.26, .06, w); p.hdRY = -(p.hipRY + p.spRY) * .85; p.hdRX = .08; p.breath = 0;
    const g = [lerp(-.02, -.36, w), lerp(.98, 1.28, w) + .06 * b, lerp(.42, .02, w) + .10 * b], d = norm([lerp(.42, -.62, w), lerp(.02, .60, w) + .1 * b, lerp(.90, -.42, w) + .8 * b]), f = norm([lerp(.8, .2, w), lerp(-.35, .55, w), lerp(-.45, .8, w)]); grasp(p, 'R', 1, g, f, d, .9); grasp(p, 'L', 1, g.map((v, i) => v - d[i] * .20), [-.75, -.35, .45], d, .9); p.eRx = .9; p.eRy = lerp(-.3, .25, w); p.eLx = .8; p.eLy = -.5;
  } },
  nail: { name: 'Hammer a wall', loop: 1, prop: 'hammer', ev: [[.42, 'nail']], period: .82, f: (p, t) => {
    stand(p, t); const u = (t % .82) / .82, h = k(u, 0, .8, .25, 1, .42, 0, .55, .12, 1, .8), y = 1.24 + .10 * sin(t * .55); p.hipRZ = p.hipX = 0; p.fLz = .12; p.fRz = -.10; p.fLx = p.fRx = .15; p.hipRX = .05; p.spRX = .10 + (1 - h) * .05; p.spRY = -.12 * h; p.hdRX = .10; p.hdRY = -.05;
hold(p, 'R', 1, [-.09 - .03 * h, y - .12 + .05 * h, .37 - .17 * h], [lerp(.2, .1, h), lerp(-.05, .62, h), lerp(1, .78, h)], [.05, lerp(1, .78, h), lerp(.05, -.62, h)]); hold(p, 'L', 1, [.13, y + .03, .40], [-.45, .35, .8], [-.3, .7, .2], .55); p.eRx = p.eLx = .8;
  } },
  search: { name: 'Search', loop: 1, period: 1.4, f: (p, t) => { kneel(p, t); const a = sin(t * 4.4), b = sin(t * 3.1 + 1); p.hipRX = .45; p.hipZ = -.02; p.spRX = .88; p.hdRX = -.05; p.hdRY = .18 * sin(t * 1.3); p.spRY = .08 * a; hold(p, 'R', 1, [-.13 + .05 * a, .25 + .05 * abs(b), .52 + .06 * b], [.1, -.8, .6], [.9, .1, .2], .45); hold(p, 'L', 1, [.14 + .04 * b, .25 + .05 * abs(a), .54 - .06 * a], [-.1, -.8, .6], [-.9, .1, .2], .45); } },
  bandage: { name: 'Bandage an arm', loop: 1, period: 1.1, f: (p, t) => { stand(p, t); const a = t / 1.1 * TAU; p.hipRZ = p.hipX = p.spRY = 0; p.hdRX = .30; p.hdRY = .12; p.spRX = .10; hold(p, 'L', 1, [-.03, 1.16, .31], [-1, .12, .15], [0, .5, 1], .7); hold(p, 'R', 1, [.055, 1.175 + .065 * sin(a), .30 + .065 * cos(a)], [.8, -.25 * sin(a), .3], [.2, .8, -.5], .75); p.eLx = p.eRx = .8; p.eLy = p.eRy = -.6; } },
  // down to whatever REACH says and up again; something changes hands at LIFT
  push: { name: 'Push a motorcycle', loop: 1, f: (p, t) => { locomotion(p, { t, v: 1.15, phase: t / cycleTime(1.15) % 1 }); p.spRX += .26; p.hdRX -= .16; p.spRY -= .10; hold(p, 'L', 1, [-.24, 1.0, .60], [-.25, -.1, 1], [0, 1, .2], .9); hold(p, 'R', 1, [-.46, .90, .18], [-.5, -.5, .6], [0, 1, .3], .4); } },
  heave: { name: 'Push a car', loop: 1, f: (p, t) => { const v = .42; locomotion(p, { t, v, phase: t / cycleTime(v) * .8 % 1 }); p.spRX += .52 + .05 * Math.sin(t * 2.4); p.hdRX -= .30; hold(p, 'L', 1, [.27, 1.0, .60], [.35, -.2, 1], [0, .5, 1], .15); hold(p, 'R', 1, [-.27, 1.0, .60], [-.35, -.2, 1], [0, .5, 1], .15); } },
  lift: { name: 'Pick something up', dur: .84, f: (p, t) => {
    stand(p, t); const w = k(t, 0, 0, LIFT - .06, 1, LIFT + .06, 1, .84, 0), [x, y, z] = REACH.at, d = clamp((1.02 - y) / .9); p.hipRZ = p.hipRY = p.spRZ = p.spRY = p.hipX = 0; p.hipY = lerp(p.hipY, -.05 - .30 * d, w); p.hipZ = -.10 * w * d; p.hipRX = (.10 + .38 * d) * w; p.spRX = (.12 + .50 * d) * w; p.hdRX = -.10 * w; p.spRY = REACH.two ? 0 : -clamp(x, -.4, .4) * .8 * w; p.fLx = p.fRx = .17; p.fLz = .06; p.fRz = -.08; p.fRp = .3 * w * d; p.fRy = .098 + .03 * w * d; p.kL = p.kR = .35;
    const g = [clamp(x, -.5, .5), max(y, .06), clamp(z, -.05, .52)]; if (REACH.two) for (const [s, m] of [['L', 1], ['R', -1]]) hold(p, s, w, [g[0] + m * REACH.two, g[1], g[2] - .05], [-m * .25, -.55, .8], [0, 1, .5], .35); else { const s = REACH.side; grasp(p, s, w, g, [0, -1, .12], [0, 0, 1], .9); p['e' + s + 'x'] = .8; }
  } },
  // tipping a can over a filler neck. POUR: where the neck is, and how full the can still is
  pour: { name: 'Pour from a can', loop: 1, ev: [[.18, 'glug'], [.62, 'glug']], period: .74, f: (p, t) => {
    stand(p, t); const u = ss(0, .55, t), a = POUR.a = lerp(.12, lerp(1.62, .98, POUR.l), u) + .025 * sin(t * 8.5), c = cos(a), s = sin(a); p.hipRZ = p.hipX = p.spRZ = p.spRY = p.hipRY = 0; p.hipRX = .08; p.spRX = .20; p.hdRX = .22; p.hipZ = -.03; p.fLx = p.fRx = .17; p.fLz = .10; p.fRz = -.08;
    // the lip of the spout stays over the neck while the can turns round it
    const at = POUR.at = [-.02, lerp(POUR.y + .10, POUR.y + .045, u) - (.385 * c - .165 * s), lerp(POUR.z - .10, POUR.z - .01, u) - (.385 * s + .165 * c)], P = (y, z) => [at[0], at[1] + y * c - z * s, at[2] + y * s + z * c];
    grasp(p, 'R', 1, P(.435, .0), [.25, -c, -s], [0, -s, c], .9); hold(p, 'L', 1, P(.03, -.10).map((v, i) => v + [.07, -.03, -.05][i]), [-.8, .2, .5], [.1, .8, .3], .35); p.eRx = p.eLx = .85; p.eLy = -.7;
  } },
  // bent over a boot, a seat or a shelf, turning things over with both hands. PEER says how high and how far in
  peer: { name: 'Look inside', loop: 1, period: 1.9, ev: [[.35, 'rustle'], [.85, 'rustle']], f: (p, t) => { stand(p, t); const a = sin(t * 3.3), b = sin(t * 2.3 + 1), k = ss(1.35, .62, PEER.y), w = ss(0, .45, t), l = PEER.low * w; p.hipRZ = p.hipX = 0; p.hipRX = (.10 + .26 * k) * w; p.hipZ = -.06 * k * w; p.hipY = -(.03 + .07 * k) * w - .30 * l; p.spRX = (.16 + .40 * k) * w + .16 * l; p.hdRX = .12 + .06 * b; p.hdRY = .20 * sin(t * 1.1); p.spRY = .07 * a; p.fLx = p.fRx = .15; p.fLz = .13; p.fRz = -.12; hold(p, 'R', w, [-.13 + .06 * a, PEER.y + .05 + .05 * abs(b), PEER.z + .05 * b], [.1, -.8, .6], [.8, .2, .3], .55); hold(p, 'L', w, [.15 + .05 * b, PEER.y + .05 + .05 * abs(a), PEER.z - .03 - .05 * a], [-.1, -.8, .6], [-.8, .2, .3], .55); } },
  lash: { name: 'Tie something down', loop: 1, period: .9, ev: [[.3, 'strap'], [.8, 'strap']], f: (p, t) => { stand(p, t); const a = sin(t * TAU / .9), b = cos(t * TAU / .9); p.hipRZ = p.hipX = 0; p.hipRX = .16; p.spRX = .30; p.hdRX = .20; p.fLx = p.fRx = .17; p.fLz = .08; p.fRz = -.08; p.hipY = -.05; p.spRY = .06 * a; hold(p, 'R', 1, [-.15 - .05 * a, 1.02 + .08 * b, .40], [.3, -.3, .9], [.7, .5, .2], .8); hold(p, 'L', 1, [.15 - .05 * a, 1.00 - .06 * b, .42], [-.3, -.3, .9], [-.7, .5, .2], .8); p.eRx = p.eLx = .9; } },
  haul: { name: 'Haul a chain', loop: 1, ev: [[.2, 'chain'], [.7, 'chain']], period: 1, f: (p, t) => { stand(p, t); const u = t % 1, f = o => { const q = (u + o) % 1; return q < .55 ? ss(0, .55, q) : 1 - ss(.55, 1, q); }, a = f(0), b = f(.5); p.hipRZ = p.hipX = 0; p.fLx = p.fRx = .17; p.fLz = .10; p.fRz = -.10; p.hipY = -.05 - .02 * (a + b); p.spRX = .08 + .08 * (a - .5); p.hdRX = -.18; p.spRY = .12 * (a - b); hold(p, 'R', 1, [-.02, lerp(1.86, 1.12, a), .36], [.45, .2, .8], [.1, 1, 0], .9); hold(p, 'L', 1, [.02, lerp(1.86, 1.12, b), .36], [-.45, .2, .8], [-.1, 1, 0], .9); } },
  die: { name: 'Go down', dur: 1.9, f: (p, t) => {
    stand(p, t); const a = k(t, 0, 0, .55, 1), b = k(t, .75, 0, 1.35, 1), g = k(t, 0, 0, .3, 1, .9, 1, 1.3, 0); p.hipRZ = p.hipX = p.hipRY = p.spRY = p.spRZ = 0; p.breath = 0;
    p.hipY = lerp(-.02, -.46, a) - .40 * b; p.hipZ = lerp(0, .06, a) + .38 * b; p.hipRX = .12 * a + (PI / 2 - .12) * b; p.spRX = .32 * a * (1 - b) - .03 * b; p.hdRX = .35 * a * (1 - b); p.hdRY = -1.1 * b;
    for (const s of 'LR') { p['f' + s + 'x'] = .13 + (s === 'L' ? .10 : 0) * b; p['f' + s + 'z'] = lerp(-.02, -.36, a) - .10 * b; p['f' + s + 'y'] = lerp(.098, .135, a); p['f' + s + 'p'] = 1.35 * a + 1.25 * b; p['f' + s + 't'] = -1.1 * a * (1 - b); p['k' + s] = .3; p['h' + s + 'x'] = lerp(lerp(.04, -.10, g), .24, b); p['h' + s + 'y'] = lerp(lerp(-.52, -.32, g), s === 'L' ? .22 : -.25, b); p['h' + s + 'z'] = lerp(lerp(.03, .20, g), .07, b); p['e' + s + 'x'] = 1; p['t' + s] = lerp(.35, 1, b); }
  } },
};
// ---------- on the motorcycle ----------
// c.g: grip/peg/seat points in the hero's model space, c.lean, c.v, c.kick 0..1
export function riding(p, c) {
  const { g, t = 0, v = 0, lean = 0, kick = 0, thr = 0, man = 0 } = c, st = g.four ? 0 : 1 - ss(.6, 2.4, v), buzz = c.on ? .0022 * sin(t * 61) : 0;
  p.hipX = g.seat[0]; p.hipY = g.seat[1] - .975 + .088 + buzz; p.hipZ = g.seat[2]; const fwd = g.reach;
  p.hipRX = .12 + fwd * .25; p.spRX = .10 + fwd * .75 + thr * .05; p.hdRX = -(p.hipRX + p.spRX) * .8; p.hipRZ = -lean * .12; p.spRZ = -lean * .14; p.hdRZ = lean * .5; p.hdRY = -lean * .35; p.spRY = g.steer * -.35; p.breath = sin(t * 1.7) * .015;
  hold(p, 'L', 1, g.gripL, g.gfL, g.gtL, .78); hold(p, 'R', 1, g.gripR, g.gfR, g.gtR, .78); p.eLx = p.eRx = .85; p.eLy = p.eRy = -.35; p.clL = p.clR = .04;
  p.fLx = lerp(g.peg[0], .34, st); p.fLy = lerp(g.peg[1] + .115, .098, st); p.fLz = lerp(g.peg[2] - .06, g.seat[2] + .20, st); p.kL = lerp(.35, .9, st); p.fLw = lerp(.08, .4, st); p.fLp = lerp(.06, 0, st);
  p.fRx = g.peg[0]; p.fRy = g.peg[1] + .115; p.fRz = g.peg[2] - .06; p.kR = .35; p.fRw = .08; p.fRp = .06;
  p.hipRZ += st * -.05; if (man) { const m = Math.min(1, man / .5); p.hipZ -= .09 * m; p.hipRX += .10 * m; p.spRX += .26 * m; p.hdRX += .16 * m; }
  if (g.four) { p.kL = p.kR = .62; p.fLp = p.fRp = .02; p.fLw = p.fRw = .16; }
  if (kick > 0) {
    // stand on the lever, drop the weight, ride it back up
    const up = k(kick, 0, 0, .35, 1, .5, 1, .62, -.25, .8, .1, 1, 0); p.hipY += .17 * max(0, up) - .02 * max(0, -up); p.hipZ += .10 * max(0, up); p.spRX += .22 * abs(up); p.hdRX += .12 * abs(up);
    p.fRx = .25; p.fRz = g.kick[2] - .04; p.fRy = g.kick[1] + .30 + k(kick, 0, -.12, .35, .12, .5, .12, .62, -.17, .8, -.1, 1, -.12); p.fRp = k(kick, .4, -.1, .6, .35, .85, 0); p.kR = .9;
  }
}
// ---------- player ----------
// pulling himself up onto an edge. HAUL: where the edge is, in his own space
export const HAUL = { y: 1, z: .4 };
ANIMS.climb = { name: 'Climb out', dur: 1.35, f: (p, t) => {
  const u = clamp(t / 1.35), up = ss(0, .62, u), kn = ss(.30, .62, u) * (1 - ss(.72, 1, u)), st = ss(.70, 1, u), w = 1 - ss(.66, .84, u); stand(p, t); p.hipRX = lerp(.18, .62, up) * (1 - st); p.spRX = lerp(.05, .55, up) * (1 - st); p.hdRX = -.35 * (1 - st); p.hipY = lerp(-.03, -.40, kn); p.hipZ = lerp(0, -.10, kn); p.hipRZ = p.spRZ = p.hipX = 0;
  p.fLx = .16; p.fRx = .15; p.fLy = lerp(lerp(-.10, .098, st), .36, kn * .55); p.fLz = lerp(lerp(-.12, .05, st), .30, kn); p.fRy = lerp(-.12, .098, max(st, kn * .8)); p.fRz = lerp(-.20, -.04, st) - .12 * kn; p.kL = .5; p.fLp = .5 * (1 - st) * (1 - kn); p.fRp = lerp(1.1, 0, st);
  for (const [s, m] of [['L', 1], ['R', -1]]) { hold(p, s, w, [m * .27, max(.12, HAUL.y) + .03, HAUL.z + .06], [0, -.12, 1], [-m, 0, 0], .1); p['e' + s + 'x'] = .8; p['e' + s + 'y'] = .5; }
} };
// over a window sill. h: how high it is, y: where his soles are, both in the world. a: how far to the sill, d: the whole way, e: how far along he is at u
export const VAULT = { T: 2.1, h: .95, y: 0, a: .62, d: 1.24, e: u => .5 * ss(.04, .54, u) + .5 * ss(.44, .92, u) };
ANIMS.vault = { name: 'Over the sill', dur: 2.1, ev: [[.25, 'rustle'], [1.3, 'rustle']], f: (p, t) => {
  const V = VAULT, u = clamp(t / (V.T || 2.1)), k = V.e(u) * V.d, H = max(.12, V.h - V.y), low = H < .6, L = ss(.12, .46, u), R = ss(.54, .88, u), mid = sin(clamp((u - .08) / .86) * PI), z = V.a - k; stand(p, t); const up = low ? .10 : .14; p.hipY = up * mid - .05 * (1 - mid) * .4; p.hipRX = (low ? .16 : .42) * mid; p.spRX = (low ? .10 : .46) * mid; p.hdRX = -(low ? .05 : .30) * mid; p.hipRZ = .10 * (L - R) * mid; p.spRZ = -p.hipRZ * .7; p.hipX = p.hipRY = p.spRY = 0;
  const lift = (w, s) => { const a = sin(clamp(w) * PI) ** .7 * (H + .10); p['f' + s + 'y'] = .098 + a; p['f' + s + 'z'] = V.d * w - k + .03; p['f' + s + 'p'] = .35 * sin(clamp(w) * PI); p['k' + s] = .35 + .4 * sin(clamp(w) * PI); }; lift(L, 'L'); lift(R, 'R'); p.fLx = .13; p.fRx = .13;
  if (low) { for (const s of 'LR') { p['a' + s + 'z'] = (p['a' + s + 'z'] || 0); } return; }
  // a hand on the sill going in, the other one on the frame, then the other way about
  const h1 = ss(.02, .14, u) * (1 - ss(.50, .62, u)), h2 = ss(.16, .30, u) * (1 - ss(.80, .92, u)); hold(p, 'R', h1, [-.30, H + .04, z + .02], [0, -.2, 1], [1, 0, 0], .4); hold(p, 'L', h2, [.40, min(1.75, H + .62), z], [0, .3, 1], [0, 1, 0], .7); p.eRx = .8; p.eRy = .1; p.eLx = .85; p.eLy = -.1;
} };
// both hands up on something hanging in front of him, working their way along it
// cloth pulled apart, a needle through it, a blade along a stone
ANIMS.rip = { name: 'Tear cloth', loop: 1, period: .95, ev: [[.42, 'tear']], f: (p, t) => { stand(p, t); const u = (t % .95) / .95, w = ss(0, .22, t), q = k(u, 0, 0, .3, .05, .55, 1, .8, .9, 1, 0); p.hdRX = .30; p.spRX = .10 - .05 * q; p.hipRZ = p.hipX = p.spRY = 0; for (const [s, m] of [['L', 1], ['R', -1]]) { hold(p, s, w, [m * (.045 + .13 * q), 1.16 + .03 * q * m, .34 - .03 * q], [-m * .55, .1, .85], [-m * .2, .9, .1], .9); p['e' + s + 'x'] = .85; p['e' + s + 'y'] = -.5; } } };
ANIMS.sew = { name: 'Sew', loop: 1, period: 1.5, ev: [[.62, 'thread']], f: (p, t) => { stand(p, t); const u = (t % 1.5) / 1.5, w = ss(0, .25, t), q = k(u, 0, 0, .25, -.25, .7, 1, .85, 1, 1, 0); p.hdRX = .36; p.spRX = .12; p.hipRZ = p.hipX = p.spRY = 0; hold(p, 'L', w, [.07, 1.14, .31], [-.8, .1, .6], [-.1, .9, .2], .8); hold(p, 'R', w, [-.03 - .15 * max(0, q), 1.17 + .07 * max(0, q), .32 + .05 * min(0, q)], [.8, .1, .5], [.1, .9, .1], .8); p.eLx = p.eRx = .85; p.eLy = p.eRy = -.5; } };
ANIMS.strumsit = { ...ANIMS.guitar };
ANIMS.whet = { name: 'Work along it', loop: 1, period: .8, ev: [[.3, 'whet']], f: (p, t) => { stand(p, t); const u = (t % .8) / .8, w = ss(0, .25, t), q = k(u, 0, 0, .5, 1, 1, 0); p.hdRX = .34; p.spRX = .14; p.hipRZ = p.hipX = 0; p.spRY = .05 * q; hold(p, 'L', w, [.10, 1.08, .30], [-.9, 0, .5], [0, .9, .3], .85); hold(p, 'R', w, [-.12 + .19 * q, 1.13, .33 + .03 * q], [.6, -.35, .7], [.5, .6, .3], .75); p.eLx = p.eRx = .85; p.eLy = p.eRy = -.6; } };
// A throw, overarm. cock: the arm drawn back while he picks his spot, the other one out in front. w: how far along that is
const FLING = (r, tilt = 0) => [[tilt, cos(r), sin(r)], [1, .1, 0]];
export function cock(p, w, eye, pitch = 0, t = 0) {
  if (DRAW.hurl) return STANCE.hurl(p, w, eye, pitch, t); if (w < .01) return; const sway = sin(t * 2.1) * .006; if (eye) { const B = front(p, eye, pitch), [f, d] = FLING(-.25, .1); hold(p, 'R', w, B.turn([-.215, -.125 + sway, .37]).map((v, i) => v + B.at[i]), norm(B.turn(f)), norm(B.turn(d)), .72); p.eRx = lerp(p.eRx, .8, w); p.eRy = lerp(p.eRy, -.6, w); return; }
  p.spRY = lerp(p.spRY, -.34, w); p.hipRY = lerp(p.hipRY, -.20, w); p.hdRY += .50 * w; p.spRX = lerp(p.spRX, -.05, w); p.fLz += .10 * w; p.fRz -= .08 * w; const [f, d] = FLING(-.45, -.1), h = p.hipY; hold(p, 'R', w, [-.40, 1.63 + h + sway, -.12], norm(f), norm(d), .72); hold(p, 'L', w * .8, [.10, 1.36 + h, .42], [-.1, .25, 1], [-1, .2, 0], .35); p.eRx = lerp(p.eRx, .95, w); p.eRy = lerp(p.eRy, .1, w);
}
ANIMS.toss = { name: 'Throw', dur: .66, at: .24, ev: [[.18, 'swish']], f: (p, t, E) => {
  stand(p, 0); const r = k(t, 0, -.45, .11, -.85, .24, .75, .38, 1.9, .66, 1.1), g = k(t, .23, .75, .27, .15), [f, d] = FLING(r, -.1); p.spRY = k(t, 0, -.34, .11, -.62, .24, .26, .38, .52, .66, 0); p.hipRY = k(t, 0, -.20, .11, -.36, .24, .16, .38, .26, .66, 0); p.hdRY = -(p.spRY + p.hipRY) * .92; p.spRX = k(t, 0, -.05, .11, -.16, .24, .20, .38, .38, .66, .04); p.hdRX = -p.spRX * .6; p.hipZ = k(t, 0, 0, .11, -.05, .24, .08, .38, .11, .66, 0); p.hipY = k(t, 0, 0, .24, -.04, .38, -.07, .66, 0);
  p.fLz = k(t, 0, .13, .11, .10, .24, .30, .66, .14); p.fLy = .098 + .05 * sin(PI * clamp((t - .10) / .14)); p.fRz = -.14; p.fRp = k(t, .11, 0, .24, .5, .38, .6, .66, 0); p.fRy = .098 + k(t, .11, 0, .24, .05, .38, .055, .66, 0);
  if (E) { const B = front(p, E.eye, E.pitch); p.spRY *= .3; p.hipRY *= .3; p.hdRY = 0; p.spRX *= .2; p.hipZ *= .3; hold(p, 'R', 1, B.turn([k(t, 0, -.215, .11, -.27, .24, -.10, .38, .04, .66, -.24), k(t, 0, -.125, .11, -.04, .24, .03, .38, -.34, .66, -.42), k(t, 0, .37, .11, .18, .24, .56, .38, .50, .66, .26)]).map((v, i) => v + B.at[i]), norm(B.turn(f)), norm(B.turn(d)), g); }
  else { const h = p.hipY; hold(p, 'R', 1, [k(t, 0, -.40, .11, -.40, .24, -.16, .38, .06, .66, -.26), h + k(t, 0, 1.63, .11, 1.66, .24, 1.82, .38, 1.16, .66, 1.12), k(t, 0, -.12, .11, -.24, .24, .36, .38, .44, .66, .16)], norm(f), norm(d), g); hold(p, 'L', k(t, 0, .8, .38, .5, .66, 0), [k(t, 0, .10, .24, .30), 1.36 + h - k(t, .1, 0, .3, .22), k(t, 0, .42, .28, .04)], [-.1, .1, 1], [-1, .2, 0], .4); }
  p.eRx = .95; p.eRy = k(t, 0, .1, .24, .1, .38, -.4);
} };
ANIMS.drape = { name: 'Work at a window', loop: 1, period: 1.3, ev: [[.3, 'rustle'], [.9, 'rustle']], f: (p, t) => { stand(p, t); const a = t / 1.3 * PI * 2, w = ss(0, .25, t); p.hdRX = -.10; p.spRX = .06; p.spRY = .10 * sin(a); for (const [s, m] of [['L', 1], ['R', -1]]) { const q = sin(a + (m > 0 ? 0 : 1.6)); hold(p, s, w, [m * (.20 + .11 * q), 1.48 + .09 * cos(a + m), .44], [0, .5, 1], [-m, .2, 0], .55); p['e' + s + 'x'] = .8; p['e' + s + 'y'] = -.25; } } };
// leaning on a crowbar with both hands
ANIMS.pry = { name: 'Lever something open', loop: 1, prop: 'crowbar', period: 1.5, ev: [[.62, 'wood']], f: (p, t) => { stand(p, t); const u = t / 1.5 % 1, q = ss(.18, .48, u) * (1 - ss(.70, .92, u)), w = ss(0, .2, t); p.hipRX = .10 + .12 * q; p.spRX = .16 + .10 * q; p.hdRX = -.06; p.hipZ = -.05 * q; p.fLx = .16; p.fLz = .20; p.fLw = .15; p.fRx = .17; p.fRz = -.20; p.fRw = -.3; p.kL = .35; const g = [-.06, 1.12 - .13 * q, .40 - .16 * q], d = [.12, .55 + .25 * q, .83 - .25 * q], l = Math.hypot(...d), n = d.map(v => v / l); fist(p, 'R', w, g, [.5, -.3, .8], n); fist(p, 'L', w, g.map((v, i) => v + n[i] * .22), [-.5, -.3, .8], n); p.eRx = p.eLx = .85; p.eRy = p.eLy = -.35; } };
// In deep water, soles SOLE under the surface when upright. go 0 floats on the spot, 1 swims; crawl: arm over arm; u: 0..1 through a stroke
export function swimming(p, { go = 0, crawl = 0, u = 0, t = 0, eye = null }) {
  const a = u * TAU, s1 = sin(a), up = 1 - go; p.breath = sin(t * 2.4) * .02;
  // the body lies flatter the faster he goes; the chin stays out
  p.hipRX = lerp(.30, 1.30, go); p.hipY = lerp(-.50, -.17, go) + lerp(.03, .035, go) * sin(a + .6); p.hipZ = lerp(-.06, -.42, go); p.spRX = lerp(.05, -.16, go); p.hdRX = -lerp(.25, .98, go) + crawl * .16; p.hipRY = crawl * s1 * .16; p.hipRZ = -crawl * s1 * .34 * go; p.spRZ = -crawl * s1 * .18; p.hdRZ = crawl * s1 * .25;
  const H = [p.hipX, .975 + p.hipY, p.hipZ];
  for (const [s, m] of [['L', 1], ['R', -1]]) {
    // legs: treading in turns, a frog kick, or a flutter
    const q = a + (m > 0 ? 0 : PI), kick = k(u, 0, 0, .30, 0, .52, 1, .70, 0, 1, 0), fl = sin(t * 11 + (m > 0 ? 0 : PI)), T = [.15 + .07 * cos(q), H[1] - .72 + .13 * sin(q), .08 + .15 * cos(q)], B = [lerp(.12, .36, kick), H[1] - .20 + .02 * kick, H[2] - .80 + .40 * kick], C = [.11, H[1] - .16 + fl * .10, H[2] - .81], G = B.map((v, i) => lerp(v, C[i], crawl)), F = T.map((v, i) => lerp(v, G[i], go));
    p['f' + s + 'x'] = F[0]; p['f' + s + 'y'] = F[1]; p['f' + s + 'z'] = F[2]; p['f' + s + 'p'] = lerp(.75, 2.35 - kick * .7 * (1 - crawl), go); p['f' + s + 'w'] = lerp(.25, .1 + kick * .8 * (1 - crawl), go); p['k' + s] = lerp(.5, .4 + kick * 1.2 * (1 - crawl), go);
    // arms: sculling at the surface, sweeping out together, or over in turns
    const sc = sin(t * 2.6), sw = [lerp(.10, .52, k(u, 0, 0, .15, 0, .42, 1, .62, .1, 1, 0)), 1.02 - .16 * k(u, .1, 0, .42, 1, .66, .2, .85, 0), k(u, 0, .86, .15, .86, .42, .52, .60, .22, .74, .30, .98, .86)], w = (u + (m > 0 ? 0 : .5)) % 1, cr = [.20 + .10 * sin(w * PI), w < .55 ? 1.0 - .46 * sin(PI * w / .55) : 1.0 + .40 * sin(PI * (w - .55) / .45), w < .55 ? lerp(.84, -.50, ss(0, .55, w)) : lerp(-.50, .84, ss(.55, 1, w))];
    const A = [.44 + .10 * sc, 1.0 + .03 * cos(t * 2.6), .30 + .06 * sc], P = sw.map((v, i) => lerp(v, cr[i], crawl)), O = A.map((v, i) => lerp(v, P[i], go)); if (eye) O[1] = min(O[1], eye[1] - .10 + crawl * .1); const fwd = [lerp(.3 * m, 0, go), lerp(-.1, lerp(-.25, w < .55 ? -.9 : -.2, crawl), go), 1];
    hold(p, s, 1, [O[0] * m, O[1], O[2]], norm(fwd), norm([-m, lerp(.2, .1, go), .1]), .22); p['e' + s + 'x'] = 1.1; p['e' + s + 'y'] = lerp(-.3, .5 * crawl, go); p['e' + s + 'z'] = -.5;
  }
}
// Rowing. c.lock: rowlock, c.grip: hand on the loom, both on his left in his own space; the right mirrors it. lean -1 back .. 1 reaching
export function rowing(p, { seat, grips, lean = 0, floor = 0, t = 0 }) {
  p.hipY = seat - .975 + .088; p.hipZ = -.02; p.hipRX = .04 + lean * .14; p.spRX = .16 + lean * .34; p.hdRX = -.12 - lean * .30; p.breath = sin(t * 2) * .02;
  for (const [s, m] of [['L', 1], ['R', -1]]) { p['f' + s + 'x'] = .16; p['f' + s + 'y'] = floor + .115; p['f' + s + 'z'] = .56; p['f' + s + 'p'] = -.35; p['f' + s + 'w'] = .12; p['k' + s] = .3; const g = grips[m > 0 ? 0 : 1]; grasp(p, s, 1, g, [0, -.35, .94], [-m, 0, 0], .92); p['e' + s + 'x'] = .7; p['e' + s + 'y'] = -.8; p['e' + s + 'z'] = -.7; }
}
// At the wheel. wheel: its middle, seat and floor: how high, all from the spot on the road under his seat; turn: how far it is turned
export function driving(p, { seat, low = 0, floor, wheel: [wx, wy, wz], turn = 0, v = 0, on = 0, t = 0 }) {
  p.hipY = seat - .975 + .088 + (on ? .0012 * sin(t * 57) : 0) + min(.006, v * .0004) * sin(t * 9.3); p.hipZ = -.08; p.hipRX = -.20 - low * 1.1; p.spRX = .20 + low * .6; p.hdRX = -.02 + low * .6; p.spRY = turn * .05; p.hdRZ = turn * .04; p.breath = sin(t * 1.6) * .02;
  const a = clamp(turn, -.85, .85); for (const [s, m] of [['L', 1], ['R', -1]]) { p['f' + s + 'x'] = m > 0 ? .17 : .12; p['f' + s + 'y'] = floor + .115; p['f' + s + 'z'] = .52; p['f' + s + 'p'] = -.35; p['f' + s + 'w'] = m > 0 ? .2 : .05; p['k' + s] = m > 0 ? -.12 : .1; const A = m > 0 ? .30 + a : PI - .30 + a, u = cos(A) * .175, h = sin(A) * .175; grasp(p, s, 1, [wx + u, wy + h * .9, wz + h * .435], [-m * .25, .12, .96], [-m * .25, .92, .30], .92); p['e' + s + 'x'] = .8; p['e' + s + 'y'] = -.9; p['e' + s + 'z'] = -.2; }
}
// Taken along: behind the rider with both hands on his waist, or in a seat with the hands on the thighs
export function pillion(p, { g, t = 0, lean = 0, v = 0, on = 0 }) {
  const y = g.seat[1] + .07, z = g.seat[2] - .36; p.hipX = 0; p.hipY = y - .975 + .088 + (on ? .0022 * sin(t * 61) : 0); p.hipZ = z; p.hipRX = .10; p.spRX = .16 + min(.08, v * .004); p.hdRX = -.14; p.hdRY = .16 * sin(t * .31); p.hipRZ = -lean * .10; p.spRZ = -lean * .12; p.hdRZ = lean * .4; p.breath = sin(t * 1.6) * .02;
  for (const [s, m] of [['L', 1], ['R', -1]]) { p['f' + s + 'x'] = .21; p['f' + s + 'y'] = g.peg[1] + .19; p['f' + s + 'z'] = z + .16; p['f' + s + 'p'] = .16; p['f' + s + 'w'] = .16; p['k' + s] = .55; hold(p, s, 1, [m * .165, y + .20, z + .37], [-m * .25, -.05, .95], [-m * .35, .92, .1], .45); p['e' + s + 'x'] = .9; p['e' + s + 'y'] = -.7; p['e' + s + 'z'] = -.2; }
}
export function seated(p, { seat, low = 0, bow = 0, tight = 0, floor, t = 0, on = 0 }) {
  p.hipY = seat - .975 + .088 + (on ? .0012 * sin(t * 57) : 0); p.hipZ = -.08; p.hipRX = -.22 - low * 1.1; p.spRX = .16 + low * .6; p.hdRX = .02 + low * .6; p.hdRY = .28 * sin(t * .27) * sin(t * .11); p.breath = sin(t * 1.5) * .02; if (bow) { p.hipRX += (.02 - p.hipRX) * bow; p.spRX += (.40 - p.spRX) * bow; p.hdRX += (.10 - p.hdRX) * bow; p.hipZ += .06 * bow; }
  for (const [s, m] of [['L', 1], ['R', -1]]) { p['f' + s + 'x'] = .13; p['f' + s + 'y'] = floor + .115; p['f' + s + 'z'] = .46; p['f' + s + 'p'] = -.2; p['f' + s + 'w'] = .12; p['k' + s] = tight ? -.04 : .22; if (tight) p['f' + s + 'x'] = .09; hold(p, s, 1, [m * .15, seat + .20, .25], [-m * .2, -.18, .94], [-m * .4, .9, .1], .3); p['e' + s + 'x'] = .9; p['e' + s + 'y'] = -.8; p['e' + s + 'z'] = -.3; }
}
export class Animator {
  constructor() { this.cur = newPose(); this.from = newPose(); this.out = newPose(); this.tmp = newPose(); this.key = ''; this.t = 0; this.blend = 1; this.bt = .22; this.over = null; }
  // base: function(pose, t) for this frame; key changes trigger a crossfade
  update(dt, key, fn, fade = .24) {
    if (key !== this.key) { mixPose(this.from, this.out, this.out, 0); this.key = key; this.t = 0; this.blend = 0; this.bt = fade; }
    this.t += dt; this.blend = min(1, this.blend + dt / this.bt); resetPose(this.cur); fn(this.cur, this.t);
    mixPose(this.out, this.from, this.cur, ss(0, 1, this.blend));
    return this.out;
  }
}
// the same thing done sitting down: the arms come down with him
const sat = f => (p, t) => { f(p, t); for (const s of 'RL') { p['o' + s + 'y'] -= .43; p['o' + s + 'z'] -= .13; } const { spRX, hdRX } = p; seat(p, t); p.spRX = spRX * .5 + .04; p.hdRX = hdRX; p.hipRX = -.12; };
// a book open in both hands; a page every few seconds
const book = (p, t, y) => { const f = t % 5, w = ss(3.9, 4.2, f) * (1 - ss(4.6, 4.95, f)), x = lerp(-.125, .06, ss(4.2, 4.6, f) * w); p.hdRX = .40 - .05 * sin(t * .5); p.hdRY = .10 * sin(t * .9); hold(p, 'R', 1, [lerp(-.135, x, w), y - .045 + w * .05, .235], [.42, .30, .86], [.35, .90, -.25], .38); hold(p, 'L', 1, [.135, y - .045, .235], [-.42, .30, .86], [-.35, .90, -.25], .38); };
Object.assign(ANIMS, {
  read: { name: 'Read', loop: 1, book: [0, .775, .335], f: (p, t) => { seat(p, t); p.hipRX = -.24; p.spRX = .24; book(p, t, .775); p.kL = .42; p.kR = .42; } },
  readup: { name: 'Read standing', loop: 1, book: [0, 1.19, .345], f: (p, t) => { stand(p, t); p.spRX = .05; book(p, t, 1.19); } },
  // rummaging in his lap
  searchsit: { name: 'Something in his lap', loop: 1, period: 1.4, f: (p, t) => { seat(p, t); const a = sin(t * 4.4), b = sin(t * 3.1 + 1); p.hipRX = -.12; p.spRX = .16; p.hdRX = .42; hold(p, 'R', 1, [-.09 + .03 * a, .74 + .02 * b, .31], [.6, .2, .75], [.3, .9, .1], .7); hold(p, 'L', 1, [.09 + .02 * b, .735 - .02 * a, .30], [-.6, .2, .75], [-.3, .9, .1], .7); } },
  ...Object.fromEntries(['rip', 'sew', 'whet', 'bandage'].map(k => [k + 'sit', { ...ANIMS[k], f: sat(ANIMS[k].f) }])),
  eatsit: { ...ANIMS.eat, f: sat(ANIMS.eat.f) }, drinksit: { ...ANIMS.drink, f: sat(ANIMS.drink.f) },
  cook: { name: 'Cook', loop: 1, prop: 'spoon', pan: [.02, .925, .47], period: 1.2, f: (p, t) => { stand(p, t); const a = t * 5.2; p.spRX = .20; p.hdRX = .30; p.hdRY = .06 * sin(t * .7); grasp(p, 'R', 1, [-.06 + .035 * sin(a), 1.075, .43 + .03 * cos(a)], [.55, -.55, .55], [.1, -.95, .25], .8); hold(p, 'L', 1, [.30, .97, .33], [-.75, -.15, .5], [-.3, .9, .2], .85); } },
  boil: { name: 'Stir a pot', loop: 1, prop: 'spoon', pot: [.02, .925, .47], period: 1.2, f: (p, t) => { stand(p, t); const a = t * 5.2; p.spRX = .20; p.hdRX = .30; p.hdRY = .06 * sin(t * .7); grasp(p, 'R', 1, [-.06 + .035 * sin(a), 1.115, .43 + .03 * cos(a)], [.55, -.55, .55], [.1, -.95, .25], .8); hold(p, 'L', 1, [.30, .97, .33], [-.75, -.15, .5], [-.3, .9, .2], .85); } },
  idlewarm: { name: 'Warm his hands', loop: 1, f: (p, t) => { stand(p, t); const r = .012 * sin(t * 7); p.spRX = .16; p.hdRX = .22; hold(p, 'R', 1, [-.13 + r, .98, .36], [.12, .35, .9], [.85, .4, -.1], .12); hold(p, 'L', 1, [.13 - r, .98, .36], [-.12, .35, .9], [-.85, .4, -.1], .12); } },
});
export { upper, resetPose, newPose, mixPose, fist, front, HELD, knuckle, guard, punch, UP, KF, KT, EF, ET };
// ---------- off the ground ----------
// over a wall. a: how far to it, d: the whole way, k: how far along he is, h: the top of it and y: his soles, both in the world, up: how high he is lifted, 0 to 1,
// v: the pace he came at, ph: where in his stride he was, u: how far through it, w: how thick it is
export const OVER = { a: .6, d: 1.3, k: 0, h: 1, y: 0, up: 0, v: 0, ph: 0, u: 0, w: .2 };
// a foot that has to clear the top. q: where he is, z: how far in front of him the foot is, hang: how high it hangs when nothing makes it go higher
const clearing = (p, s, q, z, hang, pitch) => { const O = OVER, H = O.h - O.y, e = abs(q + z), k = 1 - ss(O.w / 2 + .10, O.w / 2 + .46, e); p['f' + s + 'y'] = .098 + max(hang, (H + .06) * k); p['f' + s + 'z'] = z; p['f' + s + 'p'] = pitch; p['f' + s + 't'] = 0; };
ANIMS.hurdle = { name: 'Vault', dur: 1, f: p => {
  const O = OVER, q = O.k - O.a, H = O.h - O.y, run = clamp(O.v / 3.2), w = ss(0, .22, O.u) * (1 - ss(.80, 1, O.u)), G = newPose(), A = newPose(); locomotion(G, { v: max(O.v, 1.2 * sin(clamp(O.u) * PI)), phase: O.ph });
  // the lead leg goes over stretched out in front, the other one follows with its knee to the side
  const lead = lerp(.10, .52, ss(-.75, -.12, q)) - .42 * ss(.12, .62, q), trail = lerp(-.05, -.42, ss(-.7, -.15, q)) + .72 * ss(.10, .62, q); A.hipY = -.03 * O.up; A.hipZ = 0; A.hipRX = lerp(.10, .30, O.up); A.spRX = lerp(.10, .34, O.up) * (1 - .4 * ss(.1, .6, q)); A.hdRX = -.30 * O.up; A.hipRZ = .20 * O.up; A.spRZ = -.10 * O.up; A.hipRY = -.18 * O.up; A.spRY = .12 * O.up; A.hdRY = .05;
  clearing(A, 'R', q, lead, .16 * O.up, -.15 + .3 * ss(.2, .6, q)); clearing(A, 'L', q, trail, .20 * O.up, lerp(.9, 0, ss(.1, .6, q))); A.fRx = lerp(.12, .20, O.up); A.fLx = lerp(.12, .30, O.up); A.kR = .25; A.kL = .25 + .75 * O.up; A.fRw = .1; A.fLw = .25;
  A.hRx = .30; A.hRy = -.24; A.hRz = .16 - .2 * run; A.eRx = .8; A.eRy = -.1; A.tR = .2; A.cR = .5;
  mixPose(p, G, A, w); const z = -q, g = ss(-.72, -.46, q) * (1 - ss(.26, .50, q)); if (H < 1.15) hold(p, 'L', g, [.34, H + .035, z], [.15, -.15, 1], [-.9, 0, .3], .12); p.eLx = lerp(p.eLx || 0, .9, g); p.eLy = lerp(p.eLy || 0, .1, g);
} };
ANIMS.scale = { name: 'Climb over', dur: 2.05, ev: [[.35, 'rustle'], [1.1, 'rustle']], f: p => {
  const O = OVER, u = O.u, q = O.k - O.a, H = O.h - O.y, z = -q, R = ss(.36, .58, u), L = ss(.50, .74, u), top = O.up; stand(p, u * 2); const on = ss(.02, .14, u) * (1 - ss(.70, .82, u)), fold = ss(.24, .42, u) * (1 - ss(.72, .92, u)); p.hipX = p.spRY = 0; p.hipRZ = .22 * (R - L); p.spRZ = -.16 * (R - L); p.hipRY = -.35 * (R - L); p.hipY = lerp(-.02, -.16, fold) - .06 * ss(.88, .97, u) * (1 - ss(.97, 1, u)); p.hipRX = lerp(.10, .62, fold); p.spRX = lerp(.04, .48, fold); p.hdRX = lerp(-.22, -.50, fold);
  // his boots work up the face of it, then one leg goes over and the other after it
  const scr = sin(clamp((u - .10) / .30) * PI * 3) * (1 - ss(.38, .44, u)) * top, face = min(-.02, z - .24), foot = (s, w, m) => { const over = sin(clamp(w) * PI) ** .7, down = lerp(min(face + .06, .02), .12, w); p['f' + s + 'z'] = lerp(lerp(.03 * m, down, max(top, w)), z + .10, over * .75); p['f' + s + 'y'] = .098 + max(over * (H + .08), .14 * top * (1 - w) + .10 * max(0, m * scr)); p['f' + s + 'p'] = lerp(.55 * top, .1, w); p['f' + s + 'x'] = .13 + .10 * over; p['k' + s] = .3 + .5 * over; }; foot('R', R, 1); foot('L', L, -1);
  hold(p, 'R', on, [-.27, H + .035, z + .02], [.1, -.15, 1], [1, 0, 0], .2); hold(p, 'L', on, [.27, H + .035, z + .02], [-.1, -.15, 1], [-1, 0, 0], .2); p.eLx = p.eRx = .85; p.eLy = p.eRy = .15;
} };
// laid over whatever his legs were doing. w: how much, vy: how fast he rises or falls, v: how fast he goes, land: knees giving as he comes down
export function airborne(p, { w, vy, v, land = 0 }) {
  if (w > 0) { const r = clamp(v / 3), up = clamp(vy / 2.6, -1, 1), t = lerp(.26, .10, clamp(-up)); p.fLy = lerp(p.fLy, .098 + lerp(t, .30, r), w); p.fLz = lerp(p.fLz, lerp(.05, .34, r), w); p.fLp = lerp(p.fLp || 0, lerp(.55, .15, r), w); p.fRy = lerp(p.fRy, .098 + lerp(t * .8, .22, r), w); p.fRz = lerp(p.fRz, lerp(-.06, -.42, r), w); p.fRp = lerp(p.fRp || 0, lerp(.7, 1.05, r), w); p.kL = lerp(p.kL, .3, w); p.kR = lerp(p.kR, .3, w); p.hipRX += .10 * w; p.spRX += .08 * w; p.hdRX -= .08 * w; p.hipY += .02 * w;
    for (const s of 'LR') { p['h' + s + 'x'] = lerp(p['h' + s + 'x'], .20, w * .8); p['h' + s + 'y'] = lerp(p['h' + s + 'y'], -.30 + .10 * max(0, -up), w * .8); p['h' + s + 'z'] += (s === 'L' ? -.06 : .06) * r * w; } }
  if (land > 0) { const k = sin(clamp(land) * PI) * .9; p.hipY -= .13 * k; p.hipRX += .16 * k; p.spRX += .20 * k; p.hdRX -= .22 * k; p.hipZ -= .04 * k; for (const s of 'LR') p['h' + s + 'z'] += .06 * k; }
}
