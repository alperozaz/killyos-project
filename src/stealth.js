// Up behind somebody who has not noticed: a hand over the mouth and the blade across, or the neck when there is no blade.
// Who can be taken that way, how the two of them stand together while it lasts, and what it takes to break it off.
import { ANIMS } from './anims.js';
import { WEAPONS } from './sim.js';
const { sin, cos, abs, hypot, atan2, exp } = Math, wrap = a => atan2(sin(a), cos(a)), GAP = .40;
export class Stealth {
  constructor(a) { Object.assign(this, { a, mark: null, on: null, t: 0 }); }
  // which of his places holds the blade for it: the one in his hand, or the shortest he has on him. -1: none
  get blade() { const { me, sim } = this.a, S = sim.s.slots, it = me.weapon && sim.item; if (it && WEAPONS[it.k].cut) return sim.s.at; let n = -1; S.forEach((i, j) => { if (i && WEAPONS[i.k].cut && (n < 0 || WEAPONS[i.k].reach < WEAPONS[S[n].k].reach)) n = j; }); return n; }
  // what he would do with it: nothing when he holds a club, for which there is the blow itself
  get how() { const { me, sim } = this.a; return this.blade >= 0 ? 'slit' : me.weapon && sim.item ? '' : 'snap'; }
  // the nearest one with its back to him that knows nothing of him, or null. wide: how far off his own heading
  find(wide = 1.05) {
    const { a } = this, { me, horde, bandits, nav, eyes } = a; if (me.mode !== 'free' || me.dead || me.swim || me.bed || me.air || me.lie > .3 || a.carry.two || me.swing > 0 || a.sim.s.needs.exertion > .93 || !this.how) return null; const yaw = eyes.on ? me.face : me.yaw; let best = null, bd = 1.32;
    for (const q of horde.foes) {
      const dx = q.x - me.p.x, dz = q.z - me.p.z, d = hypot(dx, dz); if (d > bd || d < .05 || abs(q.g - me.p.y) > .5) continue; if (q.man ? !bandits.blind(q) || !me.sneak && !bandits.hates(q.band, bandits.me_) : q.crawl || !(q.st === 'idle' || q.st === 'walk' || q.st === 'bash') || q.aware > .7) continue;
      if ((dx * sin(q.yaw) + dz * cos(q.yaw)) / d < .42 || abs(wrap(atan2(dx, dz) - yaw)) > wide || !nav.reach(me.p.x, me.p.z, q.x, q.z)) continue; best = q; bd = d;
    } return best;
  }
  look(dt) { if ((this.t -= dt) > 0) return; this.t = .1; const { a } = this; this.mark = !a.panel && !a.builder.on && !a.toss.on ? this.find() : null; }
  get label() { const q = this.mark; if (!q) return ''; const f = q.man ? q.m.f : q.K.look.body === 'f'; return `${this.how === 'slit' ? 'Cut' : 'Break'} ${f ? 'her' : 'his'} ${this.how === 'slit' ? 'throat' : 'neck'}`; }
  // F, or a click with a blade or bare hands. 1: it has begun
  go(key) {
    const { a } = this, { me, sim, arms, guns, snd } = a; if (this.on) return 1; const it = me.weapon && sim.item; if (!key && (it ? !WEAPONS[it.k].cut : arms.club)) return 0; const q = this.find(key ? 1.05 : .8); if (!q) return 0; const k = this.how; if (k === 'slit') { if (a.carry.lug) a.carry.drop(); const n = this.blade; if (!it || sim.s.at !== n) { guns.drop(); sim.s.at = n; me.weapon = 1; a.draw(); } } else if (a.carry.lug) a.carry.drop();
    arms.dur = 0; this.mark = null; this.on = { q, k, t: 0, done: 0 }; me.swingK = k; me.swing = ANIMS[k].dur; me.swingE = 0; me.s0 = 0; me.rate = 1; me.aim = null; me.auto = 0; me.v = 0; a.fight.fresh(); this.hold(q); snd.play('rustle', .6); return 1;
  }
  hold(q, off) { const { a } = this; q.man ? a.bandits.grab(q, off) : a.horde.grab(q, off); }
  // it came to nothing: somebody else got to him first, or the other one got loose
  drop() { const o = this.on; this.on = null; if (!o || o.done) return; this.hold(o.q, 1); const { me } = this.a; if (me.swingK === o.k) me.swing = 0; }
  update(dt) {
    const { a } = this, { me } = a, o = this.on; if (!o) return this.look(dt); const { q } = o; o.t += dt; if (me.swingK !== o.k || me.swing <= 0 || me.dead || me.mode !== 'free') { if (me.swingK !== o.k) o.k = ''; return this.drop(); } me.v = 0; if (o.done) return;
    if (q.st === 'dead' || q.st !== 'held' && (!q.by && !q.band?.by || o.t > .6)) return this.drop(); const s = sin(q.yaw), c = cos(q.yaw), k = 1 - exp(-15 * dt), g = a.eyes.on ? GAP + .30 : GAP; me.p.x += (q.x - s * g - me.p.x) * k; me.p.z += (q.z - c * g - me.p.z) * k; a.world.collide(me.p, .2, []); me.yaw += wrap(q.yaw - me.yaw) * k; if (a.eyes.on) me.lag = 0;
  }
  // the moment itself
  cut() {
    const { a } = this, { me, sim, horde, snd, fx, fight } = a, o = this.on; if (!o || o.done) return; const { q } = o, s = sin(q.yaw), c = cos(q.yaw), slit = o.k === 'slit'; o.done = 1;
    horde.strike(q, 900, s, c, { knock: 0, push: .12, end: slit ? 1 : 3, quiet: slit ? 1 : 2 }); if (slit) { for (const e of [-.5, 0, .5]) fx.burst('blood', q.x + s * .10, q.g + 1.44, q.z + c * .10, sin(q.yaw + e), cos(q.yaw + e), 9, .9); fx.stain(q.x + s * .5, q.z + c * .5, .5, q.g); snd.play('splat', .8); snd.play('swish', .7); fight.wear(WEAPONS[sim.item?.k]?.wear || 0); } else snd.play('snap', .7);
    sim.did('sneak', 4); sim.did(slit ? 'blade' : 'fists', 1); sim.exert(slit ? .05 : .11); sim.add('stress', q.man ? .03 : -.02); horde.noise(me.p.x, me.p.z, 3.2, 0, 'scuffle');
  }
}
