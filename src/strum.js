// The guitar: taken off its stand or out of a house, worn at a shoulder like a rifle, played wherever he stands or sits, and hung back where one is missing.
// That it is a club as well when it is raised lies with the other weapons (armoury.js, fight.js).
import { mark } from './inside.js';
import { LENT } from './goods.js';
const { atan2 } = Math;
// where it lies against him, sitting and standing: the place and the turn
export const LAP = [[-.13, .79, .175], [-.10, .06, .40]], STRAP = [[-.13, 1.075, .168], [-.04, .05, .36]];
export class Strum {
  constructor(a) { this.a = a; LENT.gone = (s, f) => this.gone(s, f); this.mine = a.props.guitar.clone(true); }
  // which place on him has it, -1 for none
  get at() { const { slots: S, at } = this.a.sim.s; return S[at]?.k === 'guit' ? at : S.findIndex(i => i?.k === 'guit'); }
  // he plays his own, and it is not on his back meanwhile
  get own() { return !!this.a.me.act?.own; }
  // ---------- playing it ----------
  play() {
    const { a } = this, { me, toast } = a; if (this.at < 0 || me.dead || this.own) return; if (me.wheels || a.cabin.on) return toast('No room to play in here.', 1); if (me.swim) return toast('Both arms are busy keeping him afloat.'); if (me.mode !== 'free' && !me.sat) return;
    a.closePanel(); if (a.carry.lug) a.carry.drop(); if (me.lie > .3) return a.prone.up(); if (!this.told) { this.told = 1; toast(a.coarse ? 'It lifts his mood, and it can be heard 9 m off.' : 'It lifts his mood, and it can be heard 9 m off. Hold Tab to swing it instead.'); }
    me.sneak = 0; a.perform('strum', { loop: 1, kind: 'guitar', own: 1, stop: 'Stop playing' });
  }
  // put g where it belongs on him. how: 1 in his lap, 2 on the strap
  lay(g, how) { const [p, r] = how > 1 ? STRAP : LAP; g.position.set(...p); g.rotation.set(...r); }
  // what is on show: the one he plays, and the one on the stand in the garage. how: 0 when he does not play
  show(how) {
    const { a, mine } = this, { hero, world, props, me, sim } = a; if (how) { if (mine.parent !== hero.group) hero.group.add(mine); if (this.how !== how) this.lay(mine, how); } else if (mine.parent) mine.removeFromParent(); this.how = how;
    const g = props.guitar; if (g.parent !== world.guitarStand) world.guitarStand.add(g); g.visible = !sim.s.boards.gt && !(how && me.act?.stand);
  }
  // ---------- taking one and putting it back ----------
  // off the stand in the garage, or from where it stands in a house (s, f)
  gone(s, f) { return s ? this.a.rooms.at(s)['gt' + mark(s, f)] : this.a.sim.s.boards.gt; }
  set(s, f, v) { const { a } = this; if (s) { const r = a.rooms.of(s); if (v) r['gt' + mark(s, f)] = 1; else delete r['gt' + mark(s, f)]; a.shops.redraw(s); } else a.sim.s.boards.gt = v; }
  move(s, f, o, take) {
    const { a } = this, { me, carry, sim, toast, snd } = a, key = `gt|${s ? s.id + mark(s, f) : 'home'}`, st = s ? a.rooms.face(s, f) : o.stand; if (carry.lug) carry.drop();
    a.go(st, () => a.claim(key, () => {
      a.free(); a.net.drop(key); if (!!this.gone(s, f) === !!take) return toast(take ? 'Somebody has taken it.' : 'There is one here already.', 1);
      if (take) { this.set(s, f, 1); carry.belt({ k: 'guit', e: 1, x: me.p.x, y: me.p.y, z: me.p.z, a: me.yaw }); }
      else { const n = this.at, S = sim.s.slots; if (n < 0) return; if (sim.s.at === n) me.weapon = 0; S[n] = null; this.set(s, f, 0); snd.play('wood', .6); a.arms.change(); }
      a.draw(); a.save();
    }), s ? {} : { ghost: 1 });
  }
  // the lines of the list. s, f: the house and the piece, or nothing for the garage; o: the spot in the garage
  choices(add, s, f, o, play) {
    if (!this.gone(s, f)) { add('Play it', play, { sub: 'Heard 9 m off' }); add('Take it along', () => this.move(s, f, o, 1), { sub: 'Worn at a shoulder, played anywhere' }); } else add('Put his guitar back', () => this.move(s, f, o, 0), { no: this.at < 0 ? 'He has none with him' : '' });
  }
}
