// The guitar: taken off its stand or out of a house, worn at a shoulder like a rifle, played wherever he stands or sits, and hung back where one is missing.
// That it is a club as well when it is raised lies with the other weapons (armoury.js, fight.js).
import { mark } from './inside.js';
import { LENT } from './goods.js';
import { HOUR } from './season.js';
import { Player, TUNES } from './tunes.js';
const { atan2, min, hypot } = Math;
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
    me.sneak = 0; a.perform('strum', { loop: 1, kind: 'guitar', own: 1, walk: me.sat ? 0 : 1, stop: 'Stop playing' });
  }
  // every frame that he plays: the next notes, and another piece at a click
  deed(A, dt) {
    const { a } = this, { sim, me, snd } = a, L = sim.skill('play'); if (A.band !== this.band || !this.band) { const n = this.n = this.n === undefined ? Math.random() * TUNES.length | 0 : (this.n + 1) % TUNES.length; this.band = A.band = new Player(n, L, (m, how, v, d) => snd.play(`^${m},${how},${d * 1000 | 0}`, min(1, v))); a.toast(`${TUNES[n].n}. ${a.coarse ? 'Tap Strike' : 'Click'} for another piece.`); }
    const b = this.band; b.l = L; if (a.hit.has('Strike')) { b.turn(); a.toast(`${b.T.n}.`); } b.tick(dt); this.n = b.n; sim.did('play', dt); this.good(dt, L * .8); if ((this.nt = (this.nt || 0) - dt) < 0) { this.nt = .6; a.horde.noise(me.p.x, me.p.z, 9, .01, 'guitar'); }
  }
  // what it does for whoever hears it, over and above the playing itself
  good(dt, k) { const { sim } = this.a, h = dt / HOUR * k; sim.add('boredom', -h * 1.5); sim.add('sad', -h * .55); sim.add('stress', -h * .7); }
  // what the others get to know: the piece, how well, and since when
  get wire() { const A = this.a.me.act, b = this.band; return A?.band && A.band === b ? [b.n, Math.round(b.l * 10), b.round] : 0; }
  // and friends who play near him. Each game plays the piece itself, so it stays even on a poor line
  friends(dt) {
    const { a } = this; for (const p of a.net.mates || []) { const g = p.card.gt, d = g && p.on ? hypot(p.x - a.me.p.x, p.z - a.me.p.z) : 1e9; if (d > 34) { p.band = null; continue; } const b = p.band ??= new Player(g[0] % TUNES.length | 0, 0, (m, how, v, d) => a.near(p.x, p.z, 30, q => a.snd.play(`^${m},${how},${d * 1000 | 0}`, min(1, v) * q))); b.l = min(1, Math.max(0, g[1] / 10 || 0)); if (b.was !== g[0]) { if (b.was !== undefined && b.n !== g[0]) b.turn(g[0] % TUNES.length | 0); b.was = g[0]; } b.tick(dt); if (d < 10 && !a.me.dead) this.good(dt, .25 + .5 * b.l); }
  }
  // put g where it belongs on him. how: 1 in his lap, 2 on the strap
  lay(g, how, at) { const [p, r] = how > 1 ? STRAP : LAP; g.position.set(p[0] + (at?.[0] || 0), p[1] + (at?.[1] || 0), p[2]); g.rotation.set(...r); }
  // what is on show: the one he plays, and the one on the stand in the garage. how: 0 when he does not play
  show(how) {
    const { a, mine } = this, { hero, world, props, me, sim } = a; if (how) { if (mine.parent !== hero.group) hero.group.add(mine); this.lay(mine, how, how > 1 ? me.act?.band?.at : me.act?.down && [0, me.act.down]); } else if (mine.parent) mine.removeFromParent(); this.how = how;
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
    if (!this.gone(s, f)) { add('Play it', play, { sub: 'Four pieces, heard 9 m off' }); add('Take it along', () => this.move(s, f, o, 1), { sub: 'Worn at a shoulder, played anywhere' }); } else add('Put his guitar back', () => this.move(s, f, o, 0), { no: this.at < 0 ? 'He has none with him' : '' });
  }
}
