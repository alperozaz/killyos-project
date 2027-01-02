// The keys to every car and motorcycle, as things: in the ignition, in a pocket, on the ground, on a dead man. Whoever holds one can start
// her, and sees her on the map. A lock can be traced and a key filed for it at a workbench; two bare wires will do without either.
import { ITEMS, naming } from './sim.js';
import { CALLED } from './cars.js';
const cap = t => t.replace(/^./, c => c.toUpperCase()), H = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
// the colour of a car in a word. The paint is kept as light, the eye sees it brighter
export const tone = c => {
  if (!c || c.length < 3) return ''; const [r, g, b] = c.map(v => Math.pow(Math.min(1, Math.max(0, v)), 1 / 2.2)), v = Math.max(r, g, b), d = v - Math.min(r, g, b), s = v ? d / v : 0; if (v < .26) return 'black'; if (s < .16) return v > .84 ? 'white' : v > .58 ? 'silver' : 'grey';
  const h = (v === r ? (g - b) / d + 6 : v === g ? (b - r) / d + 2 : (r - g) / d + 4) % 6 * 60; return h < 14 || h > 340 ? 'red' : h < 70 ? s < .42 && v > .6 ? 'beige' : v < .6 ? 'brown' : h < 38 ? 'orange' : 'yellow' : h < 170 ? 'green' : h < 262 ? 'blue' : 'purple';
};
export class Keys {
  constructor(a) { this.a = a; this.t = 0; naming((kind, id) => { const n = this.called(id); return kind === 'key' ? `Key, ${n}` : `Lock pattern, ${n}`; }); }
  // a motorcycle goes by m and its number, a car by its own id
  id(v) { const i = this.a.bs.indexOf(v); return i < 0 ? '' + v.id : 'm' + i; }
  of(id) { const { a } = this; return /^m\d+$/.test(id) ? a.bs[+id.slice(1)] : a.drive.list.find(c => c.id === id); }
  rec(v) { const i = this.a.bs.indexOf(v); return i < 0 ? v.auto : this.a.sim.s.bikes[i]; }
  called(id) { const { a } = this, v = this.of(id); if (!v) return 'some vehicle'; if (/^m\d+$/.test(id)) return v.n.replace(/^the /i, ''); return `${v.k === 'taxi' ? '' : tone(v.col) + ' '}${CALLED[v.k].replace(/^the /i, '')}`.trim(); }
  // 1 with a key in it, 2 with its wires bared, 0 with neither
  state(v) { const r = this.rec(v); if (!r) return this.a.drive.keyed(v); return r.key ?? (r.w ? H(r.w, 7) < .6 ? 1 : 0 : 1); }
  pocket(v) { return this.a.sim.s.bag['key.' + this.id(v)] || 0; }
  fits(v) { return !!(this.state(v) || this.pocket(v)); }
  // hers to show on the map: one whose key he has, on him or on the shelf at home, or the one he is in
  own(v) { const { a } = this, k = 'key.' + this.id(v), i = a.sim.s.inv[k] && !(a.net.on && !a.net.owner) ? 1 : 0; return !!(this.pocket(v) || i || a.seat() === v && this.state(v) === 1); }
  // getting out of her with the engine off he takes it along
  out(v) { const r = this.rec(v), { a } = this; if (!r || v.on || this.state(v) !== 1) return ''; r.key = 0; if (this.pocket(v)) return ''; a.sim.keep('key.' + this.id(v), 1); return `The key is in his pocket.${r.lk ? '' : a.coarse ? '' : ' U locks her.'}`; }
  // the one he is in or on
  get at() { const { a } = this; return a.me.wheels ? a.seat() : null; }
  // locked: only somebody with the key gets anything out of her. With the key left in and nobody at the wheel a lock is no use
  locked(v) { const r = this.rec(v); return !!r?.lk && !(r.key === 1 && !v.by && this.at !== v); }
  shut(v) { return this.locked(v) && !this.pocket(v) && this.at !== v; }
  // says so, and returns 1, when she is not for him
  deny(v) { if (!v || !this.shut(v)) return 0; this.a.snd.play('ui'); this.a.toast(`Locked. ${this.mine(v) ? 'He has lost the key.' : 'Somebody else has the key.'}`, 1); return 1; }
  mine(v) { const { a } = this, r = this.rec(v); return !a.net.on || r?.lk === a.net.name; }
  // the vehicle he can lock from where he stands: the one he is in, or the closest whose key is in his pocket
  mineNear(r = 14) { const { a } = this, { at } = this, { x, z } = a.me.p; if (at) return !/^(drive|ride)$/.test(a.me.mode) || !this.pocket(at) && this.state(at) !== 1 ? null : at; let o = null, bd = r; const see = v => { const d = Math.hypot(v.x - x, v.z - z); if (d < bd && !v.by && this.pocket(v)) { bd = d; o = v; } }; a.bs.forEach(see); a.cars.near(r, c => { if (c.wreck === undefined) see(c); }); return o; }
  turn(v, on) { const { a } = this; if (!a.bs.includes(v)) a.drive.take(v); const r = this.rec(v); on ??= !r.lk; if (on) r.lk = a.net.on && a.net.name || 1; else delete r.lk; a.snd.play('ui'); a.snd.play('door', .35); a.toast(`${cap(this.called(this.id(v)))}: ${on ? 'locked. Nobody without the key can use her.' : 'unlocked.'}`); a.save(); }
  toggle() { const v = this.mineNear(); if (v) this.turn(v); else this.a.toast('No vehicle close by that he has the key to.', 1); }
  // somebody who played before there were keys keeps what was his
  first() {
    const { a } = this, s = a.sim.s; if (s.keyed) return; s.keyed = 1; const give = v => { if (!this.pocket(v)) s.bag['key.' + this.id(v)] = 1; };
    s.bikes.forEach((r, i) => { if (r.seen && a.bs[i] && (!r.w || !a.net.on)) { give(a.bs[i]); r.key = 0; } }); if (!a.net.on) for (const c of a.drive.list) if (c.auto.key === 1) { give(c); c.auto.key = 0; }
  }
  // no key: held down, Space joins two wires under the dash or the headlamp. Returns whether that is all he can do for now
  wire(v, dt, hold, hit) {
    const { a } = this, r = this.rec(v), { sim, snd } = a; if (this.fits(v)) { this.t = 0; return 0; }
    if (hold || a.coarse && (this.t > 0 || hit.has('Space'))) { this.t += dt * sim.rate('mech'); sim.did('mech', dt); if (Math.floor(this.t * .8) !== Math.floor((this.t - dt) * .8)) snd.play('ui', .4); if (this.t > 6) { this.t = 0; r.key = 2; snd.play('done'); a.toast('Two bare wires and a spark. Space starts her now.'); a.save(); } } else this.t = Math.max(0, this.t - dt * 2); return 1;
  }
  hint(v) { const { a } = this, c = a.coarse; if (v.on) return ''; return this.fits(v) ? this.pocket(v) && !this.state(v) ? 'He has the key.' : this.state(v) === 2 ? 'The wires are bare.' : 'The key is in it.' : c ? 'No key. Tap Swing to hot-wire her.' : 'No key. Hold Space to hot-wire her.'; }
  // ---------- tracing a lock, filing a key ----------
  // where he stands for it
  spot(v, p) { const { a } = this, i = a.bs.indexOf(v); if (i < 0) return (p || a.drive.door(v)).stand; const { p: M } = a.me, s = (M.x - v.x) * Math.cos(v.yaw) - (M.z - v.z) * Math.sin(v.yaw) < 0 ? -1 : 1, [x, z] = a.bikeLocal(s * (.62 + v.R.wide), .3, v); return [x, z, v.yaw - s * Math.PI / 2]; }
  trace(v, p) {
    const { a } = this, { sim } = a, k = 'cast.' + this.id(v); if (!sim.tooled) return a.toast('He needs a tool roll for that.', 1); a.go(this.spot(v, p), () => { if (!v.auto && a.bs.indexOf(v) < 0) a.drive.take(v); a.perform('standwork', { dur: 11 / sim.rate('mech'), skill: 'mech', kind: 'work', hush: 1, bar: 'Feeling out the pins of the lock', end: () => { a.free(); sim.keep(k, 1); sim.did('mech', 5); a.snd.play('done'); a.toast('He has the pattern of the lock. At a workbench, with a piece of scrap, it makes a key.'); a.save(); } }); });
  }
  // what the bench can make of what he carries
  recipes() {
    const { bag, inv } = this.a.sim.s, L = [], ids = [...new Set([...Object.keys(bag), ...(this.a.sim.home ? Object.keys(inv) : [])])].filter(k => /^(cast|key)\./.test(k)).map(k => k.split(/\.(.*)/s).slice(0, 2));
    for (const [kind, id] of ids) { if (kind === 'cast') L.push({ id: 'key.' + id, name: 'Key, ' + this.called(id), need: { ['cast.' + id]: 1, scrap: 1 }, tool: 'File', t: 9, note: 'Filed to the pattern of the lock' }); else L.push({ id: 'key.' + id, n: 2, name: 'Copy of the key, ' + this.called(id), need: { ['key.' + id]: 1, scrap: 1 }, tool: 'File', t: 7, note: 'One to keep, one to lend' }); } return L;
  }
  // the rows for her in a list of what he can do
  choices(v, p, add) {
    const { a } = this, { sim } = a, k = this.id(v), on = v.on ? 'The engine is running' : ''; if (v.by) return; const st = this.state(v), lk = this.locked(v); if (this.pocket(v)) add(lk ? 'Unlock it' : 'Lock it', () => this.turn(v, !lk), { sub: lk ? 'Everybody can use it then' : 'Only somebody with the key can use it then', far: 1 }); if (st === 1) add('Take the key out', () => a.go(this.spot(v, p), () => { a.free(); if (v.on || this.state(v) !== 1) return; if (!a.bs.includes(v)) a.drive.take(v); const r = this.rec(v); r.key = 0; sim.keep('key.' + k, 1); a.snd.play('ui'); a.toast(`${ITEMS['key.' + k][0]}: in his pocket.`); a.save(); }), { no: on, sub: 'Nobody drives off with her then' });
    if (!this.pocket(v) && st !== 1 && !sim.s.bag['cast.' + k]) add('Take a pattern of the lock', () => this.trace(v, p), { no: sim.tooled ? '' : 'Needs a tool roll', sub: 'To file a key for it' });
  }
}
