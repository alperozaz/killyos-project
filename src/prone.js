// Flat on the ground: C held lies him down, he crawls on his elbows, shoots steadier from there, and is seen and heard far less.
import { hold, lerp, ss, clamp } from './anims.js';
import { newPose, mixPose } from './rig.js';
const { sin, cos, abs, min, max, hypot, atan2, PI } = Math, wrap = a => atan2(sin(a), cos(a)), arm = k => /^(cl|cf|h[LR]|e[LR]|t[LR]|w[LR]|v[LR]|c[LR]|th|o[LR]|q[LR]|fd|td)/.test(k);
// metres he gets on with one pull of each arm
export const PULL = .86, FLAT = .55;
const UNIT = v => { const l = hypot(...v); return v.map(x => x / l); };
// laid over whatever he was doing. l: 0 on his feet, 1 flat. u: 0..1 through a pull of both arms, v: how fast, gun: 0..1 how much both hands belong to a gun, side: which way he drifts
export function lying(p, { l, u = 0, v = 0, t = 0, gun = 0 }) {
  const m = ss(.03, .3, v), a = u * PI * 2, w1 = ss(0, .42, l), w2 = ss(.30, 1, l), K = newPose(), P = newPose();
  // down on his hands first, one knee under him
  K.hipY = -.50; K.hipZ = -.16; K.hipRX = .98; K.spRX = .34; K.hdRX = -.72; Object.assign(K, { fLx: .13, fLy: .13, fLz: -.10, fLp: .5, kL: .5, fRx: .13, fRy: .13, fRz: -.52, fRp: 1.1, kR: .35 });
  for (const [s, o] of [['L', 1], ['R', -1]]) { hold(K, s, 1, [.20 * o, .06, .52], UNIT([-.1 * o, -.1, 1]), UNIT([-o, .1, 0]), .12); K['e' + s + 'x'] = .6; K['e' + s + 'y'] = -.3; K['e' + s + 'z'] = -.7; }
  // then flat, propped on his elbows. Arm and the other leg go forward together, and the body rolls a little with them
  const r = sin(a) * m; P.hipX = .02 * r; P.hipY = -.855 + .012 * abs(r); P.hipZ = -.10; P.hipRX = 1.50; P.hipRZ = .10 * r; P.hipRY = -.05 * r; P.spRX = -.44 + .03 * sin(a * 2) * m; P.spRZ = -.12 * r; P.hdRX = -.80; P.breath = sin(t * 1.5) * .012;
  for (const [s, o, f] of [['L', 1, 0], ['R', -1, .5]]) {
    const q = (u + f) % 1, k = q < .55 ? lerp(1, 0, q / .55) : ss(.55, 1, q), up = q > .55 ? sin((q - .55) / .45 * PI) : 0, z = lerp(.72, lerp(.58, .86, k), m), y = .055 + .07 * up * m; hold(P, s, 1, [lerp(.17, .20, m) * o, y, z], UNIT([-.38 * o, -.02, 1]), UNIT([-.35 * o, 1, .1]), .3); P['e' + s + 'x'] = .85; P['e' + s + 'y'] = -.15; P['e' + s + 'z'] = .75;
    // the leg on the other side draws up, knee out along the ground
    const g = (u + f + .5) % 1, b = (g < .55 ? 1 - ss(0, .55, g) : ss(.55, 1, g)) * m; P['f' + s + 'x'] = lerp(.15, .30, b); P['f' + s + 'y'] = .10 + .02 * b; P['f' + s + 'z'] = lerp(-.95, -.68, b); P['f' + s + 'p'] = lerp(2.5, 2.2, b); P['f' + s + 'w'] = lerp(.35, .8, b); P['k' + s] = lerp(.6, 1.9, b); P['f' + s + 't'] = -.2;
  }
  const keep = gun > 0 ? k => arm(k) ? 1 - gun : 1 : null, y = p.hdRY; mixPose(p, p, K, w1, keep); mixPose(p, p, P, w2, keep); p.hdRY = y * lerp(1, .6, l);
  if (gun > 0) { p.spRY = lerp(p.spRY, -.16, gun * w2); p.hdRY = lerp(p.hdRY, .1, gun * w2); const g = gun * w2; p.eRx = lerp(p.eRx, .35, g); p.eRy = lerp(p.eRy, -.1, g); p.eRz = lerp(p.eRz, .95, g); }
}
export class Prone {
  constructor(a) { Object.assign(this, { a, held: 0, was: 0, t: 0, v: 0 }); this.q = a.me.p.clone(); }
  // C: a tap stoops, or stands again; held, it lies down. Lying, a tap brings him to a crouch, and held it stands him up
  key(dt, hit, on) {
    const { me } = this.a; if (hit && !me.swim) { this.held = 1; this.t = 0; this.was = me.prone ? 2 : me.sneak ? 1 : 0; if (this.was === 2) this.up(); else if (!this.was) me.sneak = 1; }
    if (!this.held) return; this.t += dt; if (!on) { this.held = 0; if (this.was === 1) me.sneak = 0; } else if (this.t > .3) { this.held = 0; if (this.was === 2) me.sneak = 0; else this.down(); }
  }
  down() {
    const { a } = this, { me, carry, toast } = a; me.sneak = 1; if (me.swim || me.air) return; if (carry.lug) return toast('Not with his hands full. G puts it down.', 1); if (me.wet > .16) return toast('Not in the water.', 1); const o = [me.p.x, me.p.z]; let d = 0; for (let i = 0; i < 6; i++) d = this.fit(1); const far = hypot(me.p.x - o[0], me.p.z - o[1]); me.p.x = o[0]; me.p.z = o[1]; if (d > .06 || far > .9) return toast('No room to lie down here.', 1);
    if (a.toss.on) a.toss.off(); me.prone = 1; a.snd.play('rustle', .45); if (!this.told) { this.told = 1; toast(a.coarse ? 'Flat on the ground. Tap Sneak to get up.' : 'Flat on the ground. C brings him up again.'); }
  }
  // off the ground: to a crouch
  up() { const { me, snd } = this.a; if (!me.prone) return 0; me.prone = 0; me.sneak = 1; snd.play('rustle', .4); return 1; }
  // as long as he is tall: neither his head nor his boots go through a wall. How far he had to give way
  fit(k) { const { me, world } = this.a, { q } = this, s = sin(me.yaw), c = cos(me.yaw); let d = 0; for (const [f, r] of [[.30, .18], [.58, .18], [-.42, .16], [-.84, .15]]) { const x = me.p.x + s * f * k, z = me.p.z + c * f * k; q.set(x, me.p.y, z); world.collide(q, r, null, 0, 99); const X = q.x - x, Z = q.z - z; me.p.x += X; me.p.z += Z; d += hypot(X, Z); } return d; }
  pace(run) { const { sim, me } = this.a; return (me.lie < .9 ? .12 : run ? .98 : .56) * (1 + .35 * sim.skill('sneak')); }
  // every step, whatever he is at
  update(dt) {
    const { me, city, snd, sim, horde } = this.a; if (me.prone && (me.mode !== 'free' || me.swim || me.air || me.dead || me.wet > .24)) me.prone = 0; if (me.prone && me.rdy > .3 && !this.a.guns.W) this.up(); const k = me.mode === 'free' ? me.prone ? dt / .72 : -dt / .62 : -dt / .3; this.v = clamp(this.v + k); me.lie = this.v; if (me.lie <= 0) { me.tip = 0; return; }
    if (me.lie > .25 && me.mode === 'free') this.fit(me.lie);
    // he lies along the slope
    const s = sin(me.yaw), c = cos(me.yaw), h = f => city.floor(me.p.x + s * f, me.p.z + c * f, me.p.y + .3), T = clamp(-atan2(h(.7) - h(-.8), 1.5), -.6, .6) * ss(.2, 1, me.lie); me.tip = (me.tip || 0) + (T - (me.tip || 0)) * min(1, dt * 9);
    if (me.lie > FLAT && me.v > .12) { const o = me.phase; me.phase = (o + me.v * dt / PULL) % 1; if ((o < .5) !== (me.phase < .5)) { snd.play('rustle', me.v > .8 ? .22 : .12); if (me.v > .8) horde.noise(me.p.x, me.p.z, 2.4 * (1 - .4 * sim.skill('sneak')), 0, 'crawling'); } }
  }
}
