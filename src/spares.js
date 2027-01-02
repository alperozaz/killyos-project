// Parts out of one machine and into another: batteries, wheels, radiators, plugs, bulbs. Each is as sound going in as it was coming out.
import { RIDES, ride } from './rides.js';
import { ITEMS, JOBS, called } from './sim.js';
import { BODY } from './coachwork.js';
import { partName } from './bike.js';
import { ROLLS } from './tuning.js';
const { sin, cos, abs, min, max, hypot, floor, round, PI, sign, random } = Math, body = k => BODY[k === 'taxi' ? 'sedan' : k], cap = t => t[0].toUpperCase() + t.slice(1);
const H = (a, b, c = 0) => { const v = sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return v - floor(v); };
// what a wheel or a radiator goes onto
export const CLASS = { sedan: 'car', taxi: 'car', hatch: 'car', suv: 'big', van: 'big', pickup: 'big', truck: 'lorry', bus: 'lorry', beetle: 'car', nine: 'car', roadster: 'car', muscle: 'car', jimny: 'big', vitara: 'big', fire: 'lorry' }, FITS = { car: 'cars', big: 'vans, pickups and 4×4s', lorry: 'lorries and buses', ...Object.fromEntries(Object.entries(RIDES).map(([k, r]) => [k, r.fits])) };
const DIESEL = new Set(['truck', 'bus', 'fire']);
const OUT = {
  battery: { k: 'batt', n: 'battery', t: 5, out: 'Undoing the terminals, lifting the battery out', in: 'Battery in, terminals tight' },
  radiator: { k: 'rad', n: 'radiator', t: 9, own: 1, out: 'Hoses off, unbolting the radiator', in: 'Radiator in, hoses clamped' },
};
// how sound a part is, in a word
const WORDS = { batt: ['flat', 'weak', 'charged'], wheel: ['flat tyre', 'worn', 'good'], mwheel: ['flat tyre', 'worn', 'good'], rad: ['leaking', 'patched', 'sound'] };
export const part = t => !!WORDS[t.k], state = t => { const W = WORDS[t.k]; return W ? W[t.e < .3 ? 0 : t.e < .55 ? 1 : 2] + (t.c ? `, fits ${FITS[t.c]}` : '') : ''; };
export const partKg = t => t.k === 'wheel' ? { car: 15, big: 24, lorry: 48 }[t.c] : t.k === 'rad' ? { car: 6, big: 9, lorry: 18 }[t.c] : 0;
// one found lying about, in a boot or a workshop
export const spare = (k, r = random, c) => k === 'batt' ? { k, e: +(r() < .25 ? .1 + r() * .15 : .5 + r() * .45).toFixed(2) } : k.startsWith('x_') ? { k } : k === 'wheel' ? styled({ k, e: +(r() < .15 ? .1 : .5 + r() * .45).toFixed(2), c: c || (r() < .6 ? 'car' : 'big') }, r) : { k, e: +(r() < .15 ? .1 : .5 + r() * .45).toFixed(2), c: c || (r() < .7 ? 'car' : 'big') };
// one in three is something better than what the factory fitted
const styled = (t, r) => { if (r() < .36) { const L = Object.keys(ROLLS).filter(q => ROLLS[q].on.includes(t.c)); t.q = L[r() * L.length | 0]; } return t; };
// motorcycles: what comes out when it works, what comes out when it does not, with which tool, and how good it is once fitted
const BIKE = {
  plugs: { good: m => ({ plug: ride(m).plugs }), bad: m => ({ foul: ride(m).plugs }), tool: 'plugsocket', out: 'Winding the plugs out', in: 'Wind the working plugs in', to: .95 },
  battery: { good: () => ({ mbatt: 1 }), bad: () => ({ mflat: 1 }), tool: 'spanner', out: 'Leads off, battery out', in: 'Strap in a charged battery', to: .86 }, chain: { good: () => ({ mchain: 1 }), bad: () => ({ scrap: 1 }), tool: 'breaker', out: 'Splitting the chain', in: 'Run a sound chain on and rivet it', to: .80 },
  carb: { good: m => ({ [ride(m).elec ? 'carba' : 'carbv']: 1 }), bad: () => ({ scrap: 1 }), tool: 'screwdriver', out: 'Unclipping it from the manifold', in: 'Bolt a clean one on', to: .82 }, brakes: { good: () => ({ pads: 1 }), bad: () => ({}), tool: 'socket', out: 'Pads out of the caliper', in: 'Slide sound pads in', to: .85 },
  headlight: { good: () => ({ bulb: 1 }), bad: () => ({ wire: 1 }), tool: 'screwdriver', out: 'Lens off, bulb out', in: 'Fit a bulb and close the lens', to: .9 }, frontWheel: { lug: 1, tool: 'spanner', out: 'Axle out, wheel out of the forks', in: 'Wheel in, axle through' }, rearWheel: { lug: 1, tool: 'spanner', out: 'Chain off, axle out, wheel out', in: 'Wheel in, chain on, axle tight' },
};

export class Spares {
  constructor(a) { this.a = a; }
  get s() { return this.a.sim.s; }
  // ---------- cars ----------
  // the four wheels of one: front left, back left, front right, back right. -1 where none is
  rims(c) { if (c.auto?.w) return c.auto.w; const t = this.a.drive.cond(c).tyres, h = i => H(c.id?.length || 1, c.len * 7.3 + (c.auto?.col || c.col || [0])[0] * 91, i), n = floor(h(1) * 4); return [0, 1, 2, 3].map(i => t < 0 ? -1 : i === n ? t : +max(t, .45 + .5 * h(i + 2)).toFixed(2)); }
  at(c, i) { const K = body(c.k), s = i < 2 ? 1 : -1, z = K.axle[i % 2], w = this.a.cars.world(c, s * K.w, z), st = this.a.cars.world(c, s * (K.w + .5), z); return { x: w[0], z: w[1], stand: [st[0], st[1], c.yaw - s * PI / 2] }; }
  // which side of it he is on
  side(c) { const { p } = this.a.me; return (p.x - c.x) * cos(c.yaw) - (p.z - c.z) * sin(c.yaw) >= 0 ? 0 : 2; }
  no(c) { return c.on ? 'Turn the engine off first' : !this.a.sim.tooled ? 'Needs a tool roll' : ''; }
  // put into his arms from where it was
  hand(t, x, y, z, yaw) { this.a.carry.from_(t, [x, y, z], yaw); }
  give() { const t = this.s.lug; this.s.lug = null; return t; }
  // down on it, tools out. st: where he stands. end: once it is done. low: kneeling
  job(c, st, bar, t, end, low) {
    const { a } = this, { sim, toast } = a, key = 'v|auto|' + c.id; if (c.by) return toast(`${a.net.called(c.by)} is in it.`, 1); if (c === a.drive.at) return; if (a.panel !== 'hood') a.closePanel();
    a.go(st, () => a.claim(key, () => a.perform(low ? 'kneel' : 'standwork', { off: () => a.net.drop(key), dur: t / sim.rate('mech'), skill: 'mech', kind: 'work', bar, end: () => { a.free(); if (random() < sim.slip * .7) { sim.add('pain', .1); toast('Slipped. Skinned a knuckle. Try that again.', 1); return a.perform('hurt'); } a.drive.take(c); end(c.auto); sim.did('mech', 4); sim.add('boredom', -.05); a.cars.under(c); a.horde.noise(st[0], st[1], 6, .02, 'work'); a.draw(); a.save(); } }), 'Somebody is at the wheel.'));
  }
  pull(c, i) {
    const { a } = this, O = OUT[i], p = a.drive.hood(c); if (this.s.lug) return a.toast('His hands are full. Put that down first.', 1);
    this.job(c, p.stand, O.out, O.t, r => { const e = r.c[i]; if (e < 0 || this.s.lug) return; r.c[i] = -1; const t = { k: O.k, e: +e.toFixed(2), ...(O.own ? { c: CLASS[c.k] } : 0) }; this.hand(t, p.x, c.y + p.y, p.z, c.yaw); a.snd.play('clank', .5); a.toast(`${cap(O.n)} out: ${state(t).split(',')[0]}.`); });
  }
  push(c, i) {
    const { a } = this, O = OUT[i], p = a.drive.hood(c), t = this.s.lug; if (t?.k !== O.k) return;
    this.job(c, p.stand, O.in, O.t * .9, r => { if (this.s.lug !== t) return; const old = r.c[i]; this.give(); r.c[i] = t.e; if (old >= 0) this.hand({ k: O.k, e: +old.toFixed(2), ...(O.own ? { c: CLASS[c.k] } : 0) }, p.x, c.y + p.y, p.z, c.yaw); a.snd.play('done'); this.tell(c, t.e < .3 ? `${cap(O.n)} in, but it is ${state(t).split(',')[0]}.` : `${cap(O.n)} in.`); });
  }
  // what is left to do on it, after what was just done
  tell(c, m) { const { a } = this, b = a.drive.bad(c); a.toast(`${m} ${b.length ? `Still wrong: ${a.drive.state(c)}.` : a.drive.fuel(c) > .1 ? 'She should go.' : 'All she needs now is fuel.'}`); }
  off(c, i) {
    const { a } = this, p = this.at(c, i); if (this.s.lug) return a.toast('His hands are full. Put that down first.', 1);
    this.job(c, p.stand, 'Jacked up, nuts off, wheel off', 9, r => { const w = r.w = [...this.rims(c)], e = w[i]; if (e < 0 || this.s.lug) return; w[i] = -1; r.c.tyres = min(...w); const q = r.ws?.[i]; if (q) r.ws = r.ws.map((v, j) => j === i ? 0 : v); this.hand({ k: 'wheel', e, c: CLASS[c.k], ...(q ? { q } : 0) }, p.x, c.y + .1, p.z, c.yaw); a.snd.play('clank'); a.toast(`${e < .3 ? 'The flat one is off' : 'Wheel off'}. The ${a.drive.name(c)} stands on a block.`); }, 1);
  }
  on(c, i) {
    const { a } = this, p = this.at(c, i), t = this.s.lug; if (t?.k !== 'wheel') return;
    this.job(c, p.stand, 'Wheel up, nuts on crosswise', 8, r => { if (this.s.lug !== t) return; const w = r.w = [...this.rims(c)], old = w[i]; this.give(); w[i] = t.e; r.c.tyres = min(...w); const q = r.ws?.[i]; if (t.q || q) r.ws = [0, 1, 2, 3].map(j => j === i ? t.q || 0 : r.ws?.[j] || 0); if (old >= 0) this.hand({ k: 'wheel', e: old, c: CLASS[c.k], ...(q ? { q } : 0) }, p.x, c.y + .1, p.z, c.yaw); a.snd.play('done'); this.tell(c, t.e < .3 ? 'Wheel on, but the tyre is flat.' : 'Wheel on.'); }, 1);
  }
  // a repaired tyre: every flat one that is still on
  patched(c) { if (c.auto.w) { c.auto.w = c.auto.w.map(e => e >= 0 && e < .3 ? .92 : e); c.auto.c.tyres = min(...c.auto.w); } }
  plugs(c) { const { a } = this, p = a.drive.hood(c); this.job(c, p.stand, 'Leads off, winding out four plugs', 7, r => { const e = r.c.engine; if (e < 0) return; r.e0 = e; r.c.engine = -1; const o = e < .3 ? { foul: 4 } : { plug: 4 }; a.sim.give(o); a.snd.play('stuff'); a.toast(e < .3 ? `Four plugs, fouled black. Sandpaper may bring them back.${a.arms.left()}` : `Four good spark plugs.${a.arms.left()}`); }); }
  spark(c) { const { a } = this, { sim } = a, p = a.drive.hood(c), n = this.sparks(c); this.job(c, p.stand, 'Four plugs in, leads on', 6, r => { if (!sim.has(n)) return; sim.take(n); r.c.engine = r.e0 >= .3 ? r.e0 : .92; delete r.e0; if (n.oil) delete r.dry; a.snd.play('done'); this.tell(c, 'Four sparks.'); }); }
  sparks(c) { return c.auto?.e0 >= .3 ? { plug: 4 } : { plug: 4, oil: 1 }; }
  bulbs(c) { const { a } = this, p = a.drive.hood(c), n = c.auto?.nb; this.job(c, p.stand, n ? 'Bulbs into both headlamps' : 'Reaching behind the headlamps', 4, r => { if (n ? !a.sim.has({ bulb: 2 }) : r.nb) return; if (n) { a.sim.take({ bulb: 2 }); delete r.nb; } else { r.nb = 1; c.lights = 0; a.sim.give({ bulb: 2 }); } a.snd.play('done', .5); a.toast(n ? 'Both headlamps have a bulb again.' : `Two headlight bulbs.${a.arms.left()}`); }); }
  oil(c) { const { a } = this, p = a.drive.hood(c), n = c.auto?.dry; this.job(c, p.stand, n ? 'Pouring in fresh oil' : 'Plug out, draining the oil', 6, r => { if (n ? !a.sim.has({ oil: 3 }) : r.dry) return; if (n) { a.sim.take({ oil: 3 }); delete r.dry; } else { r.dry = 1; a.sim.give({ oil: 3 }); } a.snd.play('slosh', .6); a.toast(n ? 'Oil up to the mark.' : `Three litres of usable oil.${a.arms.left()}`); }); }
  // the choices under the bonnet and at the wheels
  under(c, add) {
    const { a } = this, D = a.drive, k = D.cond(c), lug = this.s.lug, no = this.no(c), full = lug ? 'His hands are full' : '', cl = CLASS[c.k];
    for (const i in OUT) { const O = OUT[i], mine = lug?.k === O.k, fit = mine && (!O.own || lug.c === cl), w = { k: O.k, e: k[i] }, say = state(w); if (mine) add(k[i] < 0 ? `Fit the ${O.n}` : `Swap the ${O.n} for the one he holds`, () => this.push(c, i), { sub: `His: ${state(lug).split(',')[0]}${k[i] < 0 ? '' : `. In there: ${say}`}`, no: no || (fit ? '' : `That one fits ${FITS[lug.c]}`) }); else if (k[i] >= 0) add(`Take the ${O.n} out`, () => this.pull(c, i), { sub: cap(say), no: full || no }); else add(`Fit a ${O.n}`, null, { no: `Bring one in his arms${O.own ? `, from ${FITS[cl]}` : ''}` }); }
    if (!DIESEL.has(c.k)) if (k.engine >= 0) add('Take the spark plugs out', () => this.plugs(c), { sub: k.engine < .3 ? '4, fouled black' : '4, good', no }); else { const n = this.sparks(c); add('Fit spark plugs', () => this.spark(c), { sub: Object.entries(n).map(([q, m]) => `${m} × ${ITEMS[q][0].toLowerCase()}`).join(', '), no: no || (a.sim.has(n) ? '' : `Needs ${Object.entries(n).map(([q, m]) => `${m} × ${ITEMS[q][0].toLowerCase()}`).join(', ')}`) }); }
    const r = c.auto || {}; if (r.dry) add('Pour oil in', () => this.oil(c), { sub: '3 litres', no: no || (a.sim.has({ oil: 3 }) ? '' : 'Needs 3 × engine oil') }); else if (k.engine >= .3) add('Drain the oil', () => this.oil(c), { sub: '3 litres he can use elsewhere', no });
    if (r.nb) add('Fit headlight bulbs', () => this.bulbs(c), { sub: '2 bulbs', no: no || (a.sim.has({ bulb: 2 }) ? '' : 'Needs 2 × headlight bulb') }); else add('Take the headlight bulbs', () => this.bulbs(c), { sub: '2 bulbs', no });
  }
  wheels(c, add) {
    const w = this.rims(c), lug = this.s.lug, mine = lug?.k === 'wheel', no = this.no(c), s = this.side(c), cl = CLASS[c.k]; for (const i of [s, s + 1]) { const n = i % 2 ? 'back' : 'front', e = w[i], say = e < 0 ? '' : state({ k: 'wheel', e }); if (mine) add(e < 0 ? `Put the wheel on at the ${n}` : `Swap the ${n} wheel for the one he holds`, () => this.on(c, i), { sub: `His: ${state(lug).split(',')[0]}${e < 0 ? '' : `. On it: ${say}`}`, no: no || (lug.c === cl ? '' : `That one fits ${FITS[lug.c]}`) }); else if (e >= 0) add(`Take the ${n} wheel off`, () => this.off(c, i), { sub: cap(say), no: lug ? 'His hands are full' : no }); }
  }
  // ---------- with a part in his arms, what it is good for right here ----------
  offer(put) {
    const { a } = this, { x, z } = a.me.p, t = this.s.lug; if (!t || !part(t) || !a.sim.tooled) return; const D = p => min(hypot(p.x - x, p.z - z), hypot(p.stand[0] - x, p.stand[1] - z) + .1);
    if (t.k === 'mwheel') return a.carry.bikesNear((i, lx, lz, d) => { const r = this.s.bikes[i], id = t.f ? 'frontWheel' : 'rearWheel'; if (r.model === t.c && r.cond[id] < min(.3, t.e)) put(d * .5, { id: 'fitbike', i, part: id, label: `Fit the ${partName(id, t.c).toLowerCase()} to the ${called(r)}` }); });
    a.cars.near(3, c => {
      if (c.wreck !== undefined || c.by || c.on) return; const k = a.drive.cond(c), n = a.drive.name(c);
      if (t.k === 'wheel') { if (t.c !== CLASS[c.k]) return; const w = this.rims(c), s = this.side(c); for (const i of [s, s + 1]) { const d = D(this.at(c, i)); if (w[i] < min(.3, t.e) && d < .95) put(max(.05, d * .6 - .1), { id: 'fitcar', c, do: () => this.on(c, i), label: `${w[i] < 0 ? 'Put the wheel on' : 'Swap the flat wheel on'} the ${n}` }); } return; }
      const i = t.k === 'batt' ? 'battery' : 'radiator', d = D(a.drive.hood(c)); if (d < .95 && k[i] < min(.3, t.e) && (!OUT[i].own || t.c === CLASS[c.k])) put(max(.05, d * .6 - .1), { id: 'fitcar', c, do: () => this.push(c, i), label: `Fit the ${OUT[i].n} to the ${n}` });
    });
  }
  use(o) { if (o.id === 'fitcar') { o.do(); return 1; } if (o.id === 'fitbike') { this.swap(o.part, o.i); return 1; } }
  // what he can do to the part itself, on the ground or in his arms
  own(t, add) {
    const { a } = this, { sim } = a; if (!part(t) || t.e >= .55) return; const [n, use, bar, tool] = t.k === 'batt' ? ['Top up the cells', { acid: 1 }, 'Topping up the cells'] : t.k === 'rad' ? ['Tape it up', { tape: 1 }, 'Taping the leak'] : ['Patch the tyre', { patch: 1 }, 'Patching the tyre and pumping it up', 1];
    add(n, () => { const d = hypot((t.x ?? a.me.p.x) - a.me.p.x, (t.z ?? a.me.p.z) - a.me.p.z) || 1, to = t.x === undefined ? null : [t.x - (t.x - a.me.p.x) / d * .5, t.z - (t.z - a.me.p.z) / d * .5, Math.atan2(t.x - a.me.p.x, t.z - a.me.p.z)], go = () => a.perform(to ? 'kneel' : 'search', { dur: 7 / sim.rate('mech'), skill: 'mech', kind: 'work', bar, end: () => { a.free(); if (!sim.has(use)) return; sim.take(use); t.e = .9; sim.did('mech', 3); a.snd.play('done'); a.toast(`${cap(a.carry.name(t))}: ${state(t).split(',')[0]}.`); a.draw(); a.save(); } }); to ? a.go(to, go) : go(); }, { sub: Object.entries(use).map(([q, m]) => `${m} × ${ITEMS[q][0].toLowerCase()}`).join(', '), no: !sim.has(use) ? `Needs ${ITEMS[Object.keys(use)[0]][0].toLowerCase()}` : tool && !sim.tooled ? 'Needs a tool roll' : '' });
  }
  // ---------- motorcycles ----------
  // for the repair screen: what can be taken out of this one, or put in from another
  bike(id) {
    const B = BIKE[id], r = this.a.sim.bk, e = r.cond[id]; if (!B) return null; const t = this.s.lug, lug = B.lug && t?.k === 'mwheel' && t.c === r.model && !!t.f === (id === 'frontWheel') ? t : null, need = B.lug ? null : B.good(r.model), got = B.lug ? !!lug : this.a.sim.has(need);
    return { out: e >= 0 && !(B.lug && t), full: B.lug && !!t && !lug, in: got && (e < .3 || B.lug && lug.e > e || e < B.to - .1), need, got, e: B.lug ? lug?.e : B.to, word: e < .3 ? 'It does not work.' : 'It works.', lug: B.lug, bad: B.lug ? null : (e < .3 ? B.bad : B.good)(r.model) };
  }
  swap(id, i = this.s.cur, only) {
    const { a } = this, { sim, toast, snd } = a, r = this.s.bikes[i], q = a.bs[i], B = BIKE[id], j = JOBS[id], key = 'v|bike' + i, was = r.cond[id], put = !only; if (q.on) return toast('Kill the engine first.', 1); if (q.by) return toast(`${a.net.called(q.by)} is on it.`, 1); if (!sim.tooled) return toast('Bare hands will not undo that. He needs a tool roll.', 1);
    const w = B.lug ? this.s.lug : null, need = B.lug ? null : B.good(r.model); if (put && !(B.lug ? w?.k === 'mwheel' && w.c === r.model : sim.has(need))) return; if (!put && B.lug && w) return toast('His hands are full. Put that down first.', 1);
    const [x, z, s] = a.beside(j.pos, q), yaw = q.yaw + (s > 0 ? -PI / 2 : PI / 2); a.go([x, z, yaw], () => a.claim(key, () => a.perform(j.low ? 'kneel' : 'standwork', { off: () => a.net.drop(key), dur: (put ? was < 0 ? 5 : 8 : 5) / sim.rate('mech'), skill: 'mech', kind: 'work', bar: put ? B.in : B.out, end: () => {
      a.free(); if (random() < sim.slip * .7) { sim.add('pain', .1); toast('Slipped. Skinned a knuckle. Try that again.', 1); return a.perform('hurt'); } const e = r.cond[id], n = partName(id, r.model).toLowerCase(), [X, Z] = a.bikeLocal(0, id === 'frontWheel' ? .7 : -.7, q); if (put && (B.lug ? this.s.lug !== w : !sim.has(need))) return; if (put) B.lug ? this.give() : sim.take(need);
      if (e >= 0) if (B.lug) this.hand({ k: 'mwheel', e: +e.toFixed(2), c: r.model, ...(id === 'frontWheel' ? { f: 1 } : 0) }, X, q.y + .1, Z, q.yaw); else { const o = (e < .3 ? B.bad : B.good)(r.model); sim.give(o); } delete r.prog[id]; r.cond[id] = put ? B.lug ? w.e : B.to : -1; a.bikes3d[i]?.setCond(id, r.cond[id]); sim.did('mech', 4); snd.play(put ? 'done' : 'clank', .7);
      toast(put ? `${cap(n)} fitted.` : B.lug ? `${cap(n)} off. She stands on a block.` : e < .3 ? `${cap(n)} out. ${id === 'plugs' ? 'Fouled black.' : 'Not worth much.'}` : `${cap(n)} out, and ${n.endsWith('s') && !n.endsWith('ss') ? 'they work' : 'it works'}. It goes into another ${id === 'carb' || B.lug ? called({ model: r.model }) : 'motorcycle'}.${a.arms.left()}`); a.draw(); a.save();
    } })));
  }
}
