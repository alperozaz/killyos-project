// The side windows of a vehicle, each on its own: which one somebody outside stands at, whether the glass is still in it, and how far an arm comes in.
// He can only be got at through the window beside his seat, or through another one that is gone and near enough to reach in by. Everything else is metal. Bullets ask nobody.
// Kept with the vehicle: auto.broke, one bit for every window without glass (the same bits as auto.win, the ones wound down), and auto.crk, how much is left of a cracked one.
import { body } from './cars.js';
import { SPEC } from './drive.js';
const { sin, cos, min, max, abs, hypot, random } = Math, clamp = (x, a, b) => x < a ? a : x > b ? b : x, sign = v => v < 0 ? -1 : 1;
// how far in an arm comes, how far past the edge of a window one can stand and still get at it, and how many crowd round one window
// DEEP: how often one gets in far enough from the other side of the same row
const ARM = .78, BY = .42, ROOM = 2, DEEP = .18;
export const bit = (s, i) => (s > 0 ? 1 : 2) << i * 2;
const ends = K => [K.S[0][0], K.bed ? K.bed[1] : K.S.at(-1)[0]];
export class Panes {
  constructor(a) { this.a = a; }
  get car() { return this.a.me.cab ? this.a.cabin.car : null; }
  // across (to the left) and along, seen from the vehicle
  at(c, q) { const x = q.x - c.x, z = q.z - c.z; return [x * cos(c.yaw) - z * sin(c.yaw), x * sin(c.yaw) + z * cos(c.yaw)]; }
  out(c, x, z) { return [c.x + x * cos(c.yaw) + z * sin(c.yaw), c.z - x * sin(c.yaw) + z * cos(c.yaw)]; }
  // the windows on one side, front to back: { i, f, b }. A row without a door of its own (the bus) has one all the same
  rows(c) { const K = body(c.k), L = K.doors.map((d, i) => ({ i, f: d[0], b: d[1] })); K.seats.forEach((r, i) => { if (!K.doors[i]) L.push({ i, f: r[0] + .5, b: r[0] - .5 }); }); return L; }
  // his own: the side he sits on. In the middle of a bench it is whichever they come to
  own(c, s) { const S = this.a.cabin.seat; return S && (S.s === s || !S.s) ? this.rows(c).find(w => w.i === S.i) : null; }
  mesh(c) { return this.a.drive.gear(c).glass > 1; }
  open(c, s, i) { const r = c.auto; return !!(r && ((r.broke || 0) | (r.win || 0)) & bit(s, i)); }
  break(c, s, i, loud = 1) {
    const { a } = this, r = c.auto; if (!r || this.mesh(c) || (r.broke || 0) & bit(s, i)) return 0; const was = (r.win || 0) & bit(s, i); r.broke = (r.broke || 0) | bit(s, i); if (r.crk) delete r.crk[bit(s, i)]; a.cars.panes(c); if (loud && !was) { const w = this.rows(c).find(w => w.i === i) || { f: 0, b: 0 }, [x, z] = this.out(c, s * (body(c.k).w + .05), (w.f + w.b) / 2); a.snd.by({ x, z, y: c.y + 1 }).play('glass'); a.fx.burst('glass', x, c.y + 1.1, z, 0, 0, 14, .6); a.horde.noise(x, z, 16, .15, 'breaking glass'); } a.save(); return !was;
  }
  // a vehicle that has just become his keeps the windows that were smashed before
  adopt(c) { const L = this.a.cars.live.get(c.id); if (L && c.auto) for (const d of L.doors) if (d.glass && !d.glass.visible) c.auto.broke = (c.auto.broke || 0) | bit(d.s, d.i); }
  say(k, t) { const { a } = this, now = a.clock(), T = this.T ??= {}; if (now - (T[k] ?? -99) < 12) return; T[k] = now; a.toast(t, 1); }
  // ---------- somebody strikes at him from outside ----------
  // q: where they stand. hard: how much of a window one blow takes. Gives back whether the vehicle kept it out
  hit(q, hard = .2) {
    const { a } = this, c = this.car, S = a.cabin.seat; if (!c || !S) return 0; if (a.seats.in) return a.seats.clawed(q) ? 1 : 0;
    // he hangs out of it
    if (a.cabin.exposed(q)) return 0;
    const K = body(c.k), r = c.auto, [l, f] = this.at(c, q), s = sign(l), [F, B] = ends(K), at = { x: q.x, z: q.z, y: c.y + .9 }, metal = () => { a.snd.by(at).play('thud', .8); if (r) r.hp = max(0, r.hp - .004); return 1; }; a.sim.add('stress', .01); if (q.crawl || !r || abs(l) < K.w - .12 || f > F || f < B) return metal();
    const my = this.own(c, s)?.i, mine = w => w.i === my, off = w => f > w.f ? f - w.f : f < w.b ? w.b - f : 0, w = this.rows(c).sort((p, q) => off(p) - off(q)).sort((p, q) => (off(q) < .2 && mine(q)) - (off(p) < .2 && mine(p)))[0]; if (!w || off(w) > BY) return metal(); const own = mine(w), b = bit(s, w.i);
    if (this.mesh(c)) { a.snd.by(at).play('clank', .6); this.say('mesh', 'They are pulling at the mesh. It holds.'); return 1; }
    if (!this.open(c, s, w.i)) { const C = r.crk ??= {}; C[b] = +((C[b] ?? 1) - hard / Math.sqrt(SPEC[c.k].kg)).toFixed(3); r.hp = max(0, r.hp - .006); a.snd.by(at).play('thud', .9); a.matter.of('glass', .35, at); if (C[b] <= .01) { this.break(c, s, w.i); this.say('gone' + own, own ? 'His window is gone. They can reach him.' : 'A window is gone.'); } else if (own) this.say('own', 'They are at his window. Go.'); return 1; }
    // through the hole. His own is right beside him, and the others only as far as an arm is long
    if (own || hypot(s * K.w - S.x, clamp(S.z, w.b, w.f) - S.z) + hypot(0, f - clamp(f, w.b, w.f)) <= ARM) return 0; if (w.i === S.i && random() < DEEP) { this.say('deep', 'One of them hangs half through the other window.'); return 0; } a.snd.by(at).play('rustle', .5); this.say('far', 'They reach in, but not as far as him.'); return 1;
  }
  // a shot that was meant for him goes in by the window on that side
  shot(q) { const c = this.car; if (!c?.auto || this.a.seats.in) return; const S = this.a.cabin.seat, s = sign(this.at(c, q)[0]), w = this.rows(c).find(w => w.i === S.i); if (w) this.break(c, s, w.i); }
  // ---------- where they go to get at him ----------
  // x, z: the next spot to walk to, hx, hz: where he sits, on: there already. Nothing while it drives, or from too far away
  goal(q) {
    const { a } = this, c = this.car, S = a.cabin.seat; if (!c || !S || a.seats.in || abs(c.v) > 1.4) return null; const [l, f] = this.at(c, q), K = body(c.k), [F, B] = ends(K), m = (F + B) / 2; if (hypot(l, max(0, abs(f - m) - (F - B) / 2)) > 5) { q.pn = null; return null; }
    const now = a.clock(), side = sign(l); if (!q.pn || q.pn.c !== c.id || now > q.pn.t || q.pn.S !== S.i + S.x) {
      const mine = S.s || side, o = q.pn; let n = 0; for (const e of a.horde.foes) if (e !== q && e.pn?.own && e.pn.c === c.id && e.st !== 'dead' && hypot(e.x - c.x, e.z - c.z) < 6) n++; q.pn = { c: c.id, S: S.i + S.x, t: now + 3 + random() * 2 };
      const no = (s, i) => (q.shut?.[bit(s, i)] || 0) > now; if ((n < ROOM || o?.own) && !no(mine, S.i)) Object.assign(q.pn, { own: 1, s: mine, i: S.i }); else { const L = this.rows(c).flatMap(w => [1, -1].map(s => ({ s, i: w.i, d: hypot(s * K.w - l, clamp(f, w.b, w.f) - f) + random() * .6 }))).filter(w => !(w.s === mine && w.i === S.i) && !no(w.s, w.i)).sort((p, q) => p.d - q.d); Object.assign(q.pn, L[0] ? { s: L[0].s, i: L[0].i } : { own: 1, s: mine, i: S.i }); }
    }
    const { s, i } = q.pn, w = this.rows(c).find(w => w.i === i) || { f: S.z + .4, b: S.z - .4 }, z = clamp(S.z + ((q.id || 0) % 3 - 1) * .24, w.b + .2, w.f - .1), far = K.w + .44; let X = s * far, Z = z; const on = abs(f - Z) < .26 && abs(l - X) < .55 && side === s;
    // something stands in the way there: he tries another one for a while
    if (!on && q.stuck > .7) { (q.shut ??= {})[bit(s, i)] = now + 30; q.pn.t = q.stuck = 0; }
    // on the wrong side: round whichever end is closer
    if (!on && (side !== s || abs(l) < K.w - .1) && f < F + .25 && f > B - .25) { const e = f + z > F + B ? F + .6 : B - .6; if (side !== s) { X = side * far; Z = e; if (abs(f - e) < .45) X = 0; } else Z = e; } else if (!on && side !== s) { X = s * (far + .15); Z = f > m ? F + .6 : B - .6; }
    const [x, y] = this.out(c, X, Z), [hx, hz] = this.out(c, S.x, S.z); return { x, z: y, hx, hz, on };
  }
}
