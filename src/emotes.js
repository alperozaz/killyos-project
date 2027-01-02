// Z: what he does for its own sake, out of a ring like the one for throwing. He sits down on the ground or lies back, dances, waves, points, puts a thumb up.
// Friends see all of it, because they are sent his pose (others.js).
import { ANIMS, hold, k, lerp, ss } from './anims.js';
import { Wheel } from './wheel.js';
import { HOUR } from './season.js';
const { sin, cos, abs, max, min, hypot, atan2, PI } = Math, wrap = a => atan2(sin(a), cos(a)), unit = v => { const l = hypot(...v) || 1; return v.map(x => x / l); };
// ---------- the movements ----------
const stand = (p, t) => ANIMS.idle.f(p, t), seat = (p, t) => { ANIMS.guitar.f(p, t); for (const s of 'LR') { p['o' + s] = p['q' + s] = 0; p['h' + s + 'x'] = .05; p['h' + s + 'y'] = -.42; p['h' + s + 'z'] = .22; p['e' + s + 'x'] = .5; p['e' + s + 'y'] = -.3; p['e' + s + 'z'] = -1; p['c' + s] = .4; p['th' + s] = .3; p['cl' + s] = 0; } p.spRX = .16; p.spRZ = p.hdRZ = 0; p.hdRX = .06; p.hdRY = 0; };
// how far up or down he points, and 1 when he sees it with his own eyes: then the hand comes up into view
export const AIM = { pitch: 0, own: 0 };
// on his feet and on a chair. b: the pose under it
const wave = b => (p, t) => { b(p, t); const w = k(t, 0, 0, .32, 1, 1.85, 1, 2.3, 0), s = sin((t - .3) * 11) * k(t, .25, 0, .45, 1, 1.7, 1, 1.9, 0), y = p.hipY; hold(p, 'R', w, [-.33 - .055 * s, 1.70 + y, .16 + p.hipZ], unit([-.42 * s, 1, .10]), [1, .42 * s, 0], .06); p.eRx = lerp(p.eRx, .95, w); p.eRy = lerp(p.eRy, -.35, w); p.clR = .16 * w; p.spRZ += .05 * w; p.hdRZ = -.07 * w; p.hdRX *= 1 - w; };
const thumb = b => (p, t) => { b(p, t); const w = k(t, 0, 0, .28, 1, 1.5, 1, 1.9, 0), n = k(t, .3, 0, .5, 1, .75, 0, .95, .7, 1.2, 0), y = p.hipY; hold(p, 'R', w, [-.20 + .06 * AIM.own, 1.27 + .20 * AIM.own + y + .03 * k(t, .2, 0, .34, 1, .5, 0), .40 + .08 * AIM.own + p.hipZ], unit([.45, 0, .9]), [0, 1, 0], .98); p.thR = lerp(p.thR, -.55, w); p.eRx = lerp(p.eRx, .8, w); p.eRy = lerp(p.eRy, -.7, w); p.hdRX += .16 * n; };
const point = b => (p, t) => { b(p, t); const w = k(t, 0, 0, .25, 1, 1.9, 1, 2.35, 0), a = AIM.pitch, y = p.hipY, j = .025 * k(t, .22, 0, .34, 1, .5, 0, .8, 0, .92, 1, 1.1, 0); hold(p, 'R', w, [-.14, 1.42 + .11 * AIM.own + y + sin(a) * .52, p.hipZ + cos(a) * (.55 + j)], unit([.04, sin(a), cos(a)]), unit([.75, .6, -.1]), .04); p.thR = lerp(p.thR, .7, w); p.eRx = lerp(p.eRx, .8, w); p.eRy = lerp(p.eRy, -.6, w); p.clR = .08 * w; p.cfR = .12 * w; p.spRY += .16 * w; p.hdRY = lerp(p.hdRY, -.10, w); p.hdRX -= a * .5 * w; };
for (const [n, f, name, dur] of [['wave', wave, 'Wave', 2.3], ['point', point, 'Point', 2.35], ['thumb', thumb, 'Thumb up', 1.9]]) { ANIMS[n] = { name, dur, f: f(stand) }; ANIMS[n + 'sit'] = { name: name + ', sitting', dur, f: f(seat) }; }
const legs = p => { p.fLx = .17; p.fLy = .100; p.fLz = .33; p.fLp = 0; p.kL = .18; p.fLw = .12; p.fRx = .20; p.fRy = .105; p.fRz = .60; p.fRp = -.35; p.kR = .55; p.fRw = .45; };
ANIMS.ground = { name: 'Sit on the ground', loop: 1, f: (p, t) => { stand(p, 0); p.breath = sin(t * 1.3) * .012; p.hipX = 0; p.hipY = -.81; p.hipZ = -.16; p.hipRX = -.26; p.hipRY = p.hipRZ = p.spRY = 0; p.spRX = .18; p.spRZ = .04; p.hdRX = -.02 + .03 * sin(t * .5); p.hdRY = .28 * sin(t * .21) + .10 * sin(t * .53); p.hdRZ = 0; legs(p); hold(p, 'L', 1, [.185, .50, .22], unit([-.25, -.55, .8]), unit([-.8, .5, .1]), .30); hold(p, 'R', 1, [-.27, .095, -.44], unit([-.45, -.12, -.88]), unit([.85, .1, -.45]), .05); p.eRx = .7; p.eRy = .1; p.eRz = -.7; p.eLx = .8; p.eLy = -.3; } };
ANIMS.lieback = { name: 'Lie back', loop: 1, f: (p, t) => { stand(p, 0); p.hipX = 0; p.hipRY = p.hipRZ = p.spRY = p.spRZ = 0; p.hipRX = -PI / 2; p.hipY = -.855; p.hipZ = 0; p.spRX = .05; p.breath = sin(t * 1.15) * .022; p.hdRX = .20; p.hdRY = .22 * sin(t * .17); p.fLx = .15; p.fLy = .100; p.fLz = .47; p.fLp = 0; p.kL = .12 + .05 * sin(t * .6); p.fRx = .12; p.fRy = .10; p.fRz = .84; p.fRp = -1.2; p.kR = .3; p.fLw = p.fRw = .12; for (const [s, d] of [['L', 1], ['R', -1]]) { hold(p, s, 1, [.085 * d, .085, -.73], unit([-.75 * d, .1, -.45]), unit([-.3 * d, 0, .9]), .25); p['e' + s + 'x'] = 1; p['e' + s + 'y'] = .2; p['e' + s + 'z'] = .1; } } };
// what is done on a chair, done on the ground: the hands come down with him
export function grounded(p) { const d = -.81 - p.hipY; p.hipY = -.81; p.hipZ = -.16; for (const s of 'LR') p['o' + s + 'y'] += d; legs(p); p.fRz = .42; p.kR = .3; p.fRp = 0; p.fRx = .17; p.fRw = .12; return d; }
// two steps one way, two back, the shoulders against it
const BEAT = .5, hop = u => sin(PI * min(1, max(0, u)));
ANIMS.dance1 = { name: 'Two-step', loop: 1, beat: BEAT, f: (p, t) => {
  stand(p, 0); const b = t / BEAT, u = b % 4, on = k(t, 0, 0, .4, 1), L = k(u, 0, -1, .8, 1, 3, 1, 3.8, -1), R = k(u, 1, -1, 1.8, 1, 2, 1, 2.8, -1), X = k(u, 0, -1, .9, 1, 2, 1, 2.9, -1), s = sin(PI * b), c = abs(cos(PI * b)), W = .12 * on; p.hipX = X * W; p.hipY = -.035 - .035 * c * on; p.hipRZ = -.07 * X * on; p.hipRY = .10 * s * on; p.spRY = -.26 * s * on; p.spRZ = .09 * X * on; p.spRX = .05; p.hdRZ = -.05 * X; p.hdRY = .12 * s; p.hdRX = .05 + .05 * c;
  p.fLx = .11 + L * W; p.fRx = .11 - R * W; p.fLy += .05 * on * (hop(u / .8) + hop((u - 3) / .8)); p.fRy += .05 * on * (hop((u - 1) / .8) + hop((u - 2) / .8)); p.fLz = p.fRz = -.01; p.kL = p.kR = .2; p.fLw = p.fRw = .2; for (const [h, d] of [['L', 1], ['R', -1]]) { p['h' + h + 'x'] = -.03; p['h' + h + 'y'] = lerp(-.5, -.27 + .09 * s * d, on); p['h' + h + 'z'] = lerp(.05, .25 - .05 * s * d, on); p['e' + h + 'x'] = .7; p['e' + h + 'y'] = -.5; p['e' + h + 'z'] = -.8; p['c' + h] = .75; p['t' + h] = 0; }
} };
// one finger for the sky, then across to the other hip, four times a side
ANIMS.dance2 = { name: 'Disco', loop: 1, beat: .46, f: (p, t) => {
  stand(p, 0); const b = t / .46, n = b / 4 | 0, m = n % 2 ? 1 : -1, H = m > 0 ? 'L' : 'R', O = m > 0 ? 'R' : 'L', on = k(t, 0, 0, .4, 1) * k(b % 4, 0, n ? 0 : 1, .35, 1, 3.65, 1, 4, 0), u = b % 2, up = k(u, 0, 0, .4, 1, 1, 1, 1.4, 0, 2, 0), c = abs(cos(PI * b)); p.fLx = p.fRx = .19; p.fLw = p.fRw = .42; p.fLz = p.fRz = 0; p.hipX = lerp(.05, -.06, up) * m * on; p.hipY = -.055 - .025 * c; p.hipRZ = lerp(.09, -.11, up) * m * on; p.hipRY = lerp(-.12, .14, up) * m * on; p.spRY = lerp(-.30, .22, up) * m * on; p.spRZ = lerp(-.06, .10, up) * m * on; p.hdRY = lerp(-.10, .42, up) * m * on; p.hdRX = lerp(.14, -.22, up) * on; p['k' + O] = .2; p['k' + H] = lerp(.1, .5, up); p['f' + O + 'p'] = .3 * up * on; p['f' + O + 'y'] += .03 * up * on;
  const A = [-.10 * m, .96, .26], B = [.46 * m, 1.93, .16], g = A.map((v, i) => lerp(v, B[i], up)), a = sin(PI * up); g[0] += .10 * m * a; g[2] += .22 * a; hold(p, H, on, g, unit([lerp(-.5, .45, up) * m, lerp(-.8, .9, up), .25 + .5 * a]), unit([lerp(.3, -.8, up) * m, lerp(.3, .4, up), .7]), .12); p['th' + H] = .7; p['e' + H + 'x'] = .8; p['e' + H + 'y'] = -.5; p['cl' + H] = .22 * up * on; const h = -m; hold(p, O, 1, [.245 * h, 1.03 + p.hipY, .07], unit([-.55 * h, -.35, .7]), unit([-.2 * h, .5, -.8]), .25); p['e' + O + 'x'] = 1; p['e' + O + 'y'] = .05; p['e' + O + 'z'] = -.5;
} };
// slow and proud, arms wide: a knee up, the other, then down on one knee and a hand to the earth
const LAP = 9.6;
ANIMS.dance3 = { name: 'Zeybek', loop: 1, lap: LAP, f: (p, t) => {
  stand(p, 0); const u = t % LAP, on = k(t, 0, 0, .9, 1), l = k(u, .6, 0, 1.5, 1, 2.1, 1, 2.9, 0), r = k(u, 3.1, 0, 4.0, 1, 4.6, 1, 5.4, 0), d = k(u, 6.0, 0, 6.9, 1, 7.9, 1, 8.9, 0), sw = sin(u / LAP * PI * 4); p.hipX = -.055 * l + .055 * r; p.hipY = -.03 - .44 * d - .02 * (l + r); p.hipZ = -.05 * d; p.hipRZ = .05 * (r - l); p.spRZ = .07 * sw * (1 - d); p.hipRX = .10 * d; p.spRX = -.05 + .36 * d; p.hdRX = -.06 + .16 * d; p.hdRY = .30 * sw * (1 - d); p.spRY = .10 * sw * (1 - d);
  p.fLy += .34 * l; p.fLz = lerp(.03, .24, l) + .27 * d; p.fLp = .25 * l; p.fLx = .12; p.kL = .25; p.fRy = .098 + .34 * r + .03 * d; p.fRz = lerp(-.03, .24, r) - .42 * d; p.fRp = .25 * r + 1.15 * d; p.fRx = .12; p.kR = .2; p.fRt = -.8 * d;
  const q = .05 * sin(u * 2.6) * (1 - d), y = p.hipY + .03; hold(p, 'L', on, [.50, 1.58 + y + .05 * l + q, .12 + .1 * d], unit([.10, 1, .15]), unit([-.7, .1, .7]), .35); const T = [-.50, 1.58 + y + .05 * r - q, .12], G = [-.17, .14, .40], g = T.map((v, i) => lerp(v, G[i], d)); hold(p, 'R', on, g, unit([-.10 + .2 * d, 1 - 1.9 * d, .15 + .5 * d]), unit([.7, .1, .7 - .3 * d]), .35 - .25 * d); p.eLx = p.eRx = 1; p.eLy = -.35; p.eRy = -.35 + .3 * d; p.eLz = p.eRz = -.25; p.clL = p.clR = .14 * on * (1 - d * .5);
} };
// ---------- the ring ----------
const I = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`, HEAD = (x, y) => `<circle cx="${x}" cy="${y}" r="2"/>`;
export const MOVES = {
  wave: { n: 'Wave', s: 'To say hello', i: I(HEAD(11, 5) + '<path d="M11 7.500v7M11 14.500l-2.500 6M11 14.500l2.500 6M11 9.500l-3.500 3.500M11 9.500l4.500-1 1.500-4M19 2.500q1.500 1.500 1 3.500"/>') },
  point: { n: 'Point', s: 'Where the cursor is', i: I(HEAD(7, 5) + '<path d="M7 7.500v7M7 14.500l-2.500 6M7 14.500l2.500 6M7 9.500h9M7 9.500l-3 4M18.500 7l2.500 2.500-2.500 2.500"/>') },
  thumb: { n: 'Thumb up', s: 'All good', i: I('<path d="M8 11v9H4.500v-9zM8 11l3.500-7.500q2.300.2 2 3l-.7 3.500h5q2 .2 1.700 2.200l-1.300 6q-.5 1.800-2.200 1.800H8"/>') },
  dance1: { n: 'Two-step', s: 'A dance. Better with music', i: I(HEAD(12, 5) + '<path d="M12 7.500l-1 7M11 14.500l-4 2.500 1 3.500M11 14.500l4 2 .5 4M11.700 9.500l-4 1.500-.5-3.500M11.700 9.500l4 2 1.500-3"/>') },
  dance2: { n: 'Disco', s: 'A dance. Better with music', i: I(HEAD(11, 6) + '<path d="M11 8.500l-.5 6.500M10.500 15l-3.500 6M10.500 15l4 2.500.5 3.500M11 10.500l4-3 2.500-5M11 10.500l-4 2 2 2.500"/>') },
  dance3: { n: 'Zeybek', s: 'A dance, slow and proud', i: I(HEAD(12, 5) + '<path d="M12 7.500v7M12 14.500l-3.500-1-.5 4M12 14.500l1 6M12 9.500H7L6 5M12 9.500h5l1-4.500"/>') },
  lie: { n: 'Lie back', s: 'Hands behind his head', i: I(HEAD(4.500, 15) + '<path d="M7 16.500h8l3-5 3 7.500M3 20.500h18"/>') },
  sit: { n: 'Sit down', s: 'On the ground. He rests', i: I(HEAD(9, 7) + '<path d="M9 9.500l-1 7.500h5l3-5 2.500 7M8.700 11.500l4.300 1.500 3-1M8.500 11l-3.500 6M3 20.500h18"/>') }
};
const HOLD = .22;
export class Emotes extends Wheel {
  constructor(app) { super(app); this.k = ''; this.pin = 0; }
  list() { return Object.keys(MOVES); }
  get able() { const { a } = this, { me } = a; return (me.mode === 'free' || me.sat || this.at_) && !me.dead && !me.swim && !a.cabin.on && !me.bed && !a.carry.lug && !a.busy(); }
  // what he is at now, if it is one of these
  get at_() { return this.a.me.mode === 'act' && this.a.me.act?.mood || ''; }
  none() { return ''; }
  face(k) { return MOVES[k].i; }
  count() { return ''; }
  get first() { return this.list().indexOf(this.k); }
  info(k) { const M = MOVES[k]; return [M.n, this.at_ === k ? 'Stop' : M.s]; }
  // a tap does the last one again, or stops what he is at. Held, the ring opens; so it does at the first tap, and then it waits for a click
  update(dt, pressed, held) {
    const { a } = this; if (this.on) { if (!this.able) return this.off(); if (this.pin ? pressed : !held && !this.stay) this.pin ? this.off() : this.take(); return; } if (pressed) { if (!this.able) { const { me } = a; if (a.carry.lug && me.mode === 'free') a.toast('Not with his hands full. G puts it down.', 1); return; } this.t = 0; } if (this.t < 0) return;
    if (!held) { this.t = -1; if (this.at_) return a.cancel(); if (this.k) return this.do(this.k); this.pin = 1; return this.open(); } if ((this.t += dt) > HOLD) { this.t = -1; this.pin = 0; this.open(); }
  }
  take() { const k = this.L[this.i]; this.off(); this.pin = 0; if (k) this.do(k); }
  do(k) {
    const { a } = this, { me, toast } = a; if (!this.able || !MOVES[k]) return; if (this.at_ === k) return a.cancel(); this.k = k; if (me.lie > .3) { a.prone.up(); } if (a.toss.on) a.toss.off(1); me.sneak = 0; const o = [me.p.x, me.p.z];
    if (k === 'sit' || k === 'lie') {
      if (me.sat && !me.act.floor) return toast('He is sitting already.'); if (me.wet > .16) return toast('Not in the water.', 1); if (k === 'lie') { let d = 0; for (let i = 0; i < 6; i++) d = a.prone.fit(1); if (d > .06 || hypot(me.p.x - o[0], me.p.z - o[1]) > .9) { [me.p.x, me.p.z] = o; return toast('No room to lie down here.', 1); } }
      a.snd.play('rustle', .45); a.perform(k === 'sit' ? 'ground' : 'lieback', { loop: 1, kind: 'sit', seat: 1, floor: 1, mood: k, out: [me.p.x, me.p.z], stop: 'Get up', tick: () => this.rest(k) }); return;
    }
    if (/^dance/.test(k)) { if (me.sat) a.cancel(); this.n = -1; a.perform(k, { loop: 1, kind: 'dance', mood: k, stop: 'Stop dancing', tick: () => this.groove(k) }); return; }
    if (me.act && !me.sat) a.cancel(); AIM.own = a.eyes.on ? 1 : 0; AIM.pitch = a.eyes.on ? max(-.9, min(1, a.eyes.pitch)) : 0; const y = k === 'point' && !a.eyes.on && !me.sat ? a.level() : undefined; a.perform(k, { mood: k, walk: me.sat ? 0 : 1, tick: () => { if (y !== undefined && Number.isFinite(y) && me.v < .15) me.yaw += wrap(y - me.yaw) * min(1, a.dt * 12); } });
  }
  // the ground is as good as a chair, and lying down he gets back a little of his sleep
  rest(k) { const { a } = this, h = a.dt / HOUR; a.sim.add('tired', -h * (k === 'lie' ? .060 : .022)); if (k === 'lie') a.sim.add('stress', -h * .15); }
  // is there music where he dances: a radio, or a friend with a guitar
  get music() { const { a } = this, { me } = a; return a.radio_() || (a.net.mates || []).some(m => m.on && m.card.gt && hypot(m.x - me.p.x, m.z - me.p.z) < 12); }
  groove(k) {
    const { a } = this, { me, sim, snd } = a, { dt } = a, m = this.music ? 1.7 : 1, h = dt / HOUR * m, A = ANIMS[k]; sim.add('boredom', -h * 1.05); sim.add('sad', -h * .45); sim.add('stress', -h * .55); sim.exert(dt * .060); sim.add('tired', h * .02); if (k === 'dance3' && !a.eyes.on) { const u = me.act.t % LAP; if (u > .4 && u < 5.6) me.yaw += dt * .30; }
    const n = A.beat ? me.act.t / A.beat | 0 : [2.9, 5.4, 6.9, 8.9].filter(x => me.act.t % LAP > x).length + 4 * (me.act.t / LAP | 0); if (n !== this.n) { this.n = n; if (n) a.near(me.p.x, me.p.z, 9, v => snd.play('step', v * (k === 'dance3' ? .5 : .28))); } if ((this.nt = (this.nt || 0) - dt) < 0) { this.nt = 1; a.horde.noise(me.p.x, me.p.z, 3, 0, 'dancing'); }
    if (!this.told) { this.told = 1; a.toast(m > 1 ? 'Music and a dance. That does him good.' : 'It lifts his mood, and more so with a radio or a guitar close by.'); }
  }
}
// lying on a slope: how far he is tipped with it
export function slope(a, dt) { const { me, city } = a; if (me.mode !== 'act' || me.act?.mood !== 'lie') return; const s = sin(me.yaw), c = cos(me.yaw), h = f => city.floor(me.p.x + s * f, me.p.z + c * f, me.p.y + .3), T = max(-.6, min(.6, -atan2(h(.7) - h(-.8), 1.5))) * ss(0, .5, me.act.t); me.tip = (me.tipL = (me.act.t < .05 ? 0 : me.tipL || 0) + (T - (me.act.t < .05 ? 0 : me.tipL || 0)) * min(1, dt * 9)); }
