// Where a sound is, as he hears it: left or right, how much of it the walls and the distance keep back, and how the room he is in throws it back.
// audio.js asks here for every sound that has a place. Nothing in here makes a sound of its own.
import { root, roomAt, toLocal, flight } from './inside.js';
const { sin, cos, min, max, hypot, abs } = Math, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, OPEN = 18000;
export class Ears {
  constructor(a) { Object.assign(this, { a, t: 0, here: null, wet: 0, hall: 0, duck: 1, near: 0 }); a.snd.ears = this; }
  // what is round a spot: the garage, a floor of a building, or nothing for the open air
  place(x, z, y) { const { a } = this; if (a.inside({ x, z })) return { g: 1, root: 'garage' }; const s = a.city.room(x, z, 0, y); return s ? { s, root: root(s), y: s.y, r: roomAt(s, ...toLocal(s, x, z)) } : null; }
  // pan: -1 left to 1 right. cut: nothing above so many hertz comes through. g: how much of its loudness is left
  // the voices and steps of the dead (q.vital) always come through clearly enough to be told apart
  hear(q) {
    const { a, here } = this, { me, view, eyes, sight } = a, dx = q.x - me.p.x, dz = q.z - me.p.z, d = hypot(dx, dz), side = dx * cos(view.yaw) - dz * sin(view.yaw), o = { pan: clamp(side / hypot(d, 2.4) * .9, -.9, .9), cut: min(OPEN, 17000 / (1 + d / 26)), g: 1 };
    // behind his back it is a little duller, which tells front from back
    if (eyes.on && d > 1) { const f = -(dx * sin(view.yaw) + dz * cos(view.yaw)) / d; if (f < 0) o.cut *= 1 + .5 * f; }
    const there = q.sky ? null : this.place(q.x, q.z, q.y), sees = () => d < 1.2 || d < 70 && sight.S.length > 0 && sight.sees(me.p.x, me.p.z, q.x, q.z), lo = (c, g) => { o.cut = min(o.cut, c); o.g *= g; };
    if (!here && !there) { if (d > 4 && !me.wheels && !q.sky && !sees()) lo(4600, .9); }
    else if (q.sky) lo(1300, .55);
    else if (here && there && here.root === there.root) { if (here.g) { } else if (abs(here.y - there.y) > 1.6) lo(620, .62); else if (here.r !== there.r) sees() ? lo(6500, .95) : lo(1700, .8); }
    else sees() ? lo(1900, .78) : lo(680, .56);
    if (me.cab && d > 1.6) lo(2600, .8); const n = a.weather.now; o.g *= 1 - .3 * clamp((d - 10) / 40) * max(n.rain > .6 ? n.rain : 0, n.fog || 0); if (q.vital) { o.cut = max(o.cut, 1100); o.g = max(o.g, .72); } return o;
  }
  // a few times a second: what room he is in, and whether danger is near enough for the weather to keep quiet
  update(dt) {
    if ((this.t -= dt) > 0) return; this.t = .12; const { a } = this, { me, snd, horde } = a, p = me.p, H = this.here = this.place(p.x, p.z, p.y); let wet = 0, hall = 0;
    if (H?.g) wet = .13; else if (H) { const [u, v] = toLocal(H.s, p.x, p.z), t = H.s.stair, m = H.r ? (H.r.u1 - H.r.u0) * (H.r.v1 - H.r.v0) : 12; wet = .32 * clamp((m - 14) / 130) ** .8; if (t && (flight(H.s, u, v) !== null || hypot(u - clamp(u, t.u0, t.u1), v - clamp(v, t.v0, t.v1)) < 1)) hall = .34; }
    else if (a.weather.shed) wet = .06; this.wet = wet; this.hall = hall;
    // whoever is awake and close: it need not have seen him yet
    let k = horde.threat || 0; for (const q of horde.list) if (q.st !== 'dead') { const d = hypot(q.x - p.x, q.z - p.z), r = q.st === 'idle' ? 9 : 17; if (d < r) k = max(k, .35 + .65 * (1 - d / r)); } this.near = k; this.duck = 1 - .72 * clamp(k * 1.25); snd.room(wet, hall, this.duck); if (!snd.lp) return;
    // what goes on and on: the generator, the nearest fire, the surf, the loudest engine, the radio
    snd.hangs('gen', { x: 5.6, z: .4, y: 0 }); const F = (a.base.fires || []).map(f => [hypot(f.x - p.x, f.z - p.z), f]).sort((u, v) => u[0] - v[0])[0]; snd.hangs('fire', F && !a.rooms.near(p) ? { x: F[1].x, z: F[1].z, y: 0 } : null); snd.engineAt(this.motor || null); snd.rp = a.radio ? { x: a.radio.x, z: a.radio.z, y: p.y } : null;
    if ((this.seaT = (this.seaT || 0) - 1) < 0 && a.city.water) { this.seaT = 8; const W = a.city.water, s = W.surf(p.x, p.z), gx = W.surf(p.x + 6, p.z) - s, gz = W.surf(p.x, p.z + 6) - s, l = hypot(gx, gz); snd.hangs('sea', l > .5 && s < 140 ? { x: p.x - gx / l * max(4, s), z: p.z - gz / l * max(4, s), y: 0, amb: 1 } : null, 1); }
  }
}
