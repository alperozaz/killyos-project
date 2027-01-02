// Y: the horn of what he drives, the bell of what he pedals, and his own voice when he has neither. All of it carries, and the dead come to it.
const { min } = Math;
// how far each carries, in metres, how many of the dead it fetches from further off, and what it was
const HOW = { horn: [46, .10, 'car horn'], airhorn: [64, .16, 'lorry horn'], siren: [95, .22, 'fire siren'], beep: [38, .07, 'motorcycle horn'], bell: [17, .02, 'bicycle bell'], hey: [27, .04, 'shouting'] };
export class Hail {
  constructor(app) { this.a = app; this.stop = null; this.wait = 0; this.gap = 0; }
  // what Y does now
  get kind() { const { me, drive, roll } = this.a; return me.mode === 'drive' ? drive.at && (drive.at.k === 'fire' ? 'siren' : /^(truck|bus)$/.test(drive.at.k) ? 'airhorn' : 'horn') : me.mode === 'ride' ? 'beep' : me.mode === 'roll' && !roll.board ? 'bell' : 'hey'; }
  get verb() { return { bell: 'Bell', hey: 'Shout', siren: 'Siren' }[this.kind] || 'Horn'; }
  hush() { this.stop?.(); this.stop = null; }
  // pressed: just now. held: still down
  update(dt, pressed, held) {
    const { a } = this, { me, snd, horde, sim } = a; this.wait -= dt; this.gap -= dt; const k = this.kind, q = me.wheels && a.seat() || me.p, L = HOW[k], tell = () => horde.noise(q.x, q.z, ...L);
    if (this.stop && (!held || this.was !== k || me.dead || (this.left -= dt) < 0)) this.hush(); if (this.stop) { if (k === 'siren') a.seat().sir = .7; if (this.gap < 0) { this.gap = .5; tell(); } return; }
    if (!pressed || me.dead || this.wait > 0 || me.act?.kind === 'sleep' || me.swim > .5) return;
    if (k === 'hey') { this.wait = .8; snd.hey(1, snd.her); return tell(); } if (k === 'bell') { this.wait = .3; snd.bell(); return tell(); }
    const e = k === 'beep' ? sim.bk.cond.battery : drive_(a), on = a.seat()?.on; if (e < .12 && !on) { this.wait = .3; snd.play('dry', .5); return a.toast(e < 0 ? 'There is no battery in her. No horn.' : 'The battery is flat. No horn.', 1); }
    this.was = k; this.left = k === 'siren' ? 40 : 6; this.gap = .5; this.stop = snd.horn(k, on ? 1 : min(1, .55 + e * .6), 1); tell();
  }
}
const drive_ = a => a.drive.cond(a.drive.at).battery;
