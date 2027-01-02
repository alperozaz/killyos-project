// How the dead move. Same rig as the hero, none of the grace. `z` holds one body's habits:
// lean, tilt, drag (which leg trails), hang (a dead arm), all fixed when it spawns.
import { locomotion, k, ss, clamp, lerp } from './anims.js';
import { flinch, held as gripped } from './moves.js';
const { sin, cos, PI, abs, max, min } = Math;
export const habits = r => ({ s: r() * 90, lean: .10 + r() * .22, tilt: (r() - .5) * .62, drag: r() < .5 ? 'L' : 'R', trail: r(), hang: r() < .4 ? (r() < .5 ? 'L' : 'R') : '', twist: (r() - .5) * .4, splay: r() });
// point a hand at a place in the body's own space: palm down, fingers hooked
function claw(p, s, w, x, y, z, curl = .35, up = 0) {
  const m = s === 'L' ? 1 : -1; p['o' + s] = p['q' + s] = w; p['o' + s + 'x'] = x * m; p['o' + s + 'y'] = y; p['o' + s + 'z'] = z;
  p['fd' + s + 'x'] = -.12 * m; p['fd' + s + 'y'] = -.25 + up; p['fd' + s + 'z'] = 1; p['td' + s + 'x'] = -m; p['td' + s + 'y'] = .15 + up * .3; p['td' + s + 'z'] = up * .4;
  p['c' + s] = lerp(p['c' + s], curl, w); p['th' + s] = lerp(p['th' + s], .1, w); p['e' + s + 'x'] = .8; p['e' + s + 'y'] = -.5; p['e' + s + 'z'] = -.5;
}
export function shamble(p, z, c) {
  const { v = 0, phase = 0, t = 0, reach = 0, fast = 0 } = c, T = t + z.s, m = ss(0, .5, v), ph = phase * PI * 2, d = z.drag, o = d === 'L' ? 'R' : 'L', lag = z.trail * (1 - fast);
  locomotion(p, { v: max(v, .001), phase, t: T, tired: .5 });
  // the trailing foot scrapes instead of lifting
  p['f' + d + 'y'] = lerp(p['f' + d + 'y'], min(p['f' + d + 'y'], .115), .9 * lag); p['f' + d + 'p'] *= 1 - .7 * lag; p['f' + d + 't'] *= 1 - .7 * lag; p['f' + d + 'w'] += .55 * lag; p['k' + d] += .1 * lag; p['f' + o + 'w'] += .12;
  const sway = sin(ph + .6) * m, idle = (1 - m); p.hipY -= .025 + .03 * lag * max(0, sin(ph + (d === 'L' ? 0 : PI))) * m;
  p.hipRX += z.lean * .35; p.spRX += z.lean + .10 * fast + .06 * sin(T * .7) * idle; p.spRZ += sway * .13 + z.tilt * .18 + .09 * sin(T * .43) * idle; p.hipRZ += sway * .05; p.spRY += z.twist * (1 - reach) + .10 * sin(T * .37) * idle; p.hipX += .02 * sin(T * .43) * idle;
  p.hdRX = -z.lean * .7 - .1 * reach + .12 * (1 - reach) + .05 * sin(T * 1.3); p.hdRZ = z.tilt * (1 - .5 * reach) + .06 * sin(T * .9); p.hdRY = -p.spRY * .6 + .22 * sin(T * .31) * (1 - reach) + (Math.sin(T * 5.1) > .985 ? .2 : 0);
  for (const s of 'LR') {
    const g = s === z.hang ? 0 : reach, q = sin(ph + (s === 'L' ? 0 : PI)) * m; // limp arms swing late
    p['h' + s + 'x'] = lerp(p['h' + s + 'x'], .06, .6); p['h' + s + 'y'] = lerp(p['h' + s + 'y'], -.525, .7); p['h' + s + 'z'] = lerp(p['h' + s + 'z'], .10 + q * .08 + z.lean * .3, .8); p['c' + s] = .34; p['w' + s] = .25;
    if (g > 0) claw(p, s, g, .15 + .03 * sin(T * 2.1 + (s === 'L' ? 0 : 2)), 1.27 - fast * (.10 + .16 * (s === z.drag)) + (.07 + .06 * fast) * sin(T * (1.7 + 5 * fast) + (s === 'L' ? 0 : 1.6)) + p.hipY - z.lean * .12, .50 - .10 * fast * (s === z.drag) + .05 * sin(T * 2.6 + (s === 'L' ? 1 : 3)) + z.lean * .2);
  }
}
// arms go up, then the whole body falls on you, teeth first
export const LUNGE = { dur: 1.25, hit: .55 };
export function lunge(p, z, t) {
  shamble(p, z, { t, reach: 1 }); const a = k(t, 0, 0, .34, 1, .55, 0), b = k(t, .32, 0, .55, 1, .80, .9, 1.25, 0);
  p.spRX += -.30 * a + .52 * b; p.hipRX += .16 * b; p.hdRX += -.25 * a - .30 * b; p.hdRZ += .2 * b * (z.tilt > 0 ? 1 : -1); p.hipZ += -.05 * a + .17 * b; p.hipY -= .05 * b; const s = z.drag === 'L' ? 'R' : 'L'; p['f' + s + 'z'] += .30 * b; p['f' + z.drag + 'z'] -= .10 * b; p['f' + z.drag + 'p'] = .5 * b; p['f' + z.drag + 'y'] = .098 + .05 * b;
  for (const h of 'LR') { const m = h === z.hang ? .5 : 1; claw(p, h, m, .20 - .10 * b, 1.30 + .28 * a - .12 * b, .40 + .02 * a + .24 * b, lerp(.2, .75, b), .5 * a); }
}
// both fists on whatever is in the way
export const BASH = { period: 1.3, ev: [.36, .92] };
export function bash(p, z, t) {
  shamble(p, z, { t }); const u = ((t + z.s) % BASH.period) / BASH.period * BASH.period, one = q => k(u, q - .30, 0, q - .10, 1, q, -.25, q + .22, 0), L = one(BASH.ev[0]), R = one(BASH.ev[1]), hit = max(-min(L, 0), -min(R, 0));
  p.fLz = .10; p.fRz = -.20; p.fRp = .25; p.fRy = .125; p.hipZ = .05 + hit * .08; p.hipRX += .10; p.spRX += .10 + hit * .4; p.spRY = (R - L) * .32; p.hdRY = -p.spRY * .7; p.hdRX = -.12 - hit * .3;
  for (const [h, q] of [['L', L], ['R', R]]) { claw(p, h, 1, .15, 1.30 + .22 * max(0, q) - .07 * max(0, -q * 4), .40 - .14 * max(0, q) + .13 * max(0, -q * 4), .8, max(0, q) * .9); }
}
export const REEL = .62;
export function reel(p, z, t, side = 1, how = 0) { shamble(p, z, { t }); flinch(p, k(t, 0, 0, .08, 1, .24, .8, REEL, 0) * 1.15, side, how, z.drag); }
// a hand over its mouth from behind
export function held(p, z, t, eyes) { shamble(p, z, { t }); gripped(p, t, z.hang === 'R' ? 0 : 1, eyes); }
// w runs 0 standing to 1 flat on the back
function onBack(p, z, w, t = 0) {
  const e = w * w * (3 - 2 * w); p.hipRX = lerp(p.hipRX, -PI / 2, e); p.hipRY = lerp(p.hipRY, 0, e); p.hipRZ = lerp(p.hipRZ, z.twist * .3, e); p.hipY = lerp(p.hipY, -.857, w ** 1.6); p.hipZ = lerp(p.hipZ, -.42, ss(0, .9, w)); p.hipX = lerp(p.hipX, 0, w);
  p.spRX = lerp(p.spRX, .05, e); p.spRZ = lerp(p.spRZ, z.tilt * .3, e); p.spRY = lerp(p.spRY, 0, e); p.hdRX = lerp(p.hdRX, .05, e); p.hdRY = lerp(p.hdRY, z.tilt * 1.6, e); p.hdRZ = lerp(p.hdRZ, 0, e);
  for (const [s, b] of [['L', z.splay], ['R', 1 - z.splay]]) { const up = .30 * b * (1 - z.trail * .5); p['f' + s + 'x'] = lerp(p['f' + s + 'x'], .13 + .14 * b, w); p['f' + s + 'y'] = lerp(p['f' + s + 'y'], .085 + (up > .15 ? .012 : 0), w) + .16 * sin(w * PI) * b; p['f' + s + 'z'] = lerp(p['f' + s + 'z'], .43 - up, w); p['f' + s + 'p'] = lerp(p['f' + s + 'p'], up > .15 ? -.1 : -1.05, e); p['f' + s + 'w'] = lerp(p['f' + s + 'w'], .45, e); p['f' + s + 't'] = 0; p['k' + s] = lerp(p['k' + s], .5 + .5 * b, e);
    p['h' + s + 'x'] = lerp(p['h' + s + 'x'], .20 + .20 * b, e); p['h' + s + 'y'] = lerp(p['h' + s + 'y'], -.40 + .62 * b * (z.hang === s ? 0 : 1), e); p['h' + s + 'z'] = lerp(p['h' + s + 'z'], -.085, e); p['e' + s + 'x'] = 1; p['e' + s + 'y'] = -.4; p['e' + s + 'z'] = -.2; p['c' + s] = .45; p['t' + s] = -.9 * e; p['o' + s] *= 1 - e; p['q' + s] *= 1 - e; }
}
function onFront(p, z, w) {
  const e = w * w * (3 - 2 * w), kn = ss(0, .5, w) * (1 - ss(.5, 1, w)); p.hipRX = lerp(p.hipRX, PI / 2, ss(.35, 1, w)); p.hipRY = lerp(p.hipRY, 0, e); p.hipRZ = lerp(p.hipRZ, z.twist * .25, e); p.hipY = lerp(p.hipY, -.862, ss(0, 1, w)); p.hipZ = lerp(p.hipZ, .30, w); p.hipX = lerp(p.hipX, 0, w);
  p.spRX = lerp(p.spRX, -.04, e) + .3 * kn; p.spRZ = lerp(p.spRZ, z.tilt * .3, e); p.spRY = lerp(p.spRY, 0, e); p.hdRX = lerp(p.hdRX, .02, e); p.hdRY = lerp(p.hdRY, z.tilt > 0 ? 1.15 : -1.15, e); p.hdRZ = lerp(p.hdRZ, 0, e);
  for (const [s, b] of [['L', z.splay], ['R', 1 - z.splay]]) { p['f' + s + 'x'] = lerp(p['f' + s + 'x'], .12 + .20 * b, w); p['f' + s + 'y'] = lerp(p['f' + s + 'y'], .125, w); p['f' + s + 'z'] = lerp(p['f' + s + 'z'], -.56 + .16 * b, w); p['f' + s + 'p'] = lerp(p['f' + s + 'p'], 2.6, e); p['f' + s + 't'] = 0; p['f' + s + 'w'] = .2; p['k' + s] = lerp(p['k' + s], .4 + .9 * b, e);
    p['h' + s + 'x'] = lerp(p['h' + s + 'x'], .16 + .14 * b, e); p['h' + s + 'y'] = lerp(p['h' + s + 'y'], -.36 + .64 * b, e); p['h' + s + 'z'] = lerp(p['h' + s + 'z'], .075, e); p['e' + s + 'x'] = 1; p['e' + s + 'y'] = -.2; p['e' + s + 'z'] = .1; p['c' + s] = .4; p['t' + s] = 1.0 * e; p['o' + s] *= 1 - e; p['q' + s] *= 1 - e; }
}
export const FALL = .62;
// front: which way it goes down. Also the pose of every body lying in the yard.
export function fall(p, z, t, front) { const w = clamp(t / FALL); if (w < 1) shamble(p, z, { t: 0 }); else locomotion(p, { t: 0 }); front ? onFront(p, z, w ** 1.35) : onBack(p, z, w ** 1.35); if (t > FALL && t < FALL + .16) { const b = sin((t - FALL) / .16 * PI); p.hipY += .025 * b; p.spRX += (front ? -.1 : .12) * b; } }
// the strings cut: down on the knees, a moment there, and over on the face
export function crumple(p, z, t) {
  shamble(p, z, { t: 0 }); const a = ss(0, .40, t), b = clamp((t - .46) / .52), n = sin(clamp((t - .36) / .2) * PI) * .03; p.hipRX = lerp(p.hipRX, .05, a); p.hipY = lerp(p.hipY, -.50 - n, a); p.hipZ = lerp(p.hipZ, .03, a); p.spRX = lerp(p.spRX, .30 + .25 * ss(.3, .6, t), a); p.hdRX = lerp(p.hdRX, .55, a); p.hdRZ = lerp(p.hdRZ, z.tilt * .8, a); for (const s of 'LR') { p['f' + s + 'x'] = lerp(p['f' + s + 'x'], .13, a); p['f' + s + 'y'] = lerp(p['f' + s + 'y'], .125, a); p['f' + s + 'z'] = lerp(p['f' + s + 'z'], -.42, a); p['f' + s + 'p'] = lerp(p['f' + s + 'p'], 1.3, a); p['f' + s + 't'] = lerp(p['f' + s + 't'], -1.1, a); p['h' + s + 'y'] = lerp(p['h' + s + 'y'], -.50, a); p['h' + s + 'z'] = lerp(p['h' + s + 'z'], .08, a); p['o' + s] *= 1 - a; p['q' + s] *= 1 - a; }
  if (b > 0) onFront(p, z, b ** 1.5); if (t > .98 && t < 1.14) { const q = sin((t - .98) / .16 * PI); p.hipY += .022 * q; p.spRX -= .08 * q; }
}
export const RISE = 2.1;
export function rise(p, z, t, front) {
  shamble(p, z, { t }); const u = clamp(t / RISE), d = ss(.34, .62, u), up = ss(.62, 1, u), low = { hipY: p.hipY, hipRX: p.hipRX, hipZ: p.hipZ };
  if (u < .5) (front ? onFront : onBack)(p, z, 1 - ss(.08, .5, u) * .62);
  // up through a crouch with both hands on the ground
  const w = ss(.22, .52, u) * (1 - up); if (w > 0) { p.hipY = lerp(p.hipY, -.48, w); p.hipRX = lerp(p.hipRX, .75, w); p.spRX = lerp(p.spRX, .62, w); p.hdRX = lerp(p.hdRX, -.55, w); p.hipZ = lerp(p.hipZ, -.10, w); p.fLz = lerp(p.fLz, .14, w); p.fRz = lerp(p.fRz, -.22, w); p.fRy = lerp(p.fRy, .16, w); p.fRp = lerp(p.fRp, .6, w); p.fLy = lerp(p.fLy, .098, w); p.fLp = lerp(p.fLp, 0, w); p.kL = lerp(p.kL, .4, w); p.kR = lerp(p.kR, .4, w); for (const h of 'LR') claw(p, h, w * (1 - ss(.55, .8, u)), .26, .06, .42, .1); }
}
// legs gone, still coming. Hands plant and drag at exactly the crawling speed
export function crawl(p, z, c) {
  const { phase = 0, v = 0, t = 0 } = c, m = ss(0, .2, v); onFront(p, z, 1); p.hipRX = 1.48; p.hipY = -.85; p.spRX = -.52 + .05 * sin(phase * PI * 2); p.hdRX = -.62 + .06 * sin(t * 1.3); p.hdRY = .25 * sin(t * .6); p.hipRZ = .10 * sin(phase * PI * 2) * m; p.spRZ = -.16 * sin(phase * PI * 2) * m;
  p.fLx = .13; p.fRx = .17; p.fLz = -.56; p.fRz = -.52; for (const [s, o] of [['L', 0], ['R', .5]]) { const u = (phase + o) % 1, f = u < .55 ? lerp(1.22, .80, u / .55) : lerp(.80, 1.22, (u - .55) / .45), y = u < .55 ? .05 : .05 + .15 * sin((u - .55) / .45 * PI); claw(p, s, 1, .24, y * m + .05 * (1 - m), lerp(1.08, f, m), .25); }
}
export const CRAWL = .42 / .55; // metres per cycle
// over a window sill: w from 0 outside to 1 inside; the caller moves the body
export function climb(p, z, w) { shamble(p, z, { t: w * 3, reach: 1 }); const q = sin(w * PI); p.hipRX = lerp(p.hipRX, 1.05, q); p.spRX = lerp(p.spRX, .15, q); p.hdRX = lerp(p.hdRX, -.75, q); p.hipY = lerp(p.hipY, -.30, q); const g = p.hipY; for (const [s, o] of [['L', .12], ['R', -.12]]) { const l = sin(clamp(w + o) * PI); p['f' + s + 'y'] = lerp(p['f' + s + 'y'], .52 + g * .2, l); p['f' + s + 'z'] = lerp(p['f' + s + 'z'], -.34 + (w > .5 ? .5 * (w - .5) * 2 : 0), l); p['f' + s + 'p'] = .5 * l; claw(p, s, 1, .22, lerp(1.2, .55, ss(.1, .4, w)) + g * .2, lerp(.45, .5, q), .3); } }
