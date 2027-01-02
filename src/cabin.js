// Everything he does without getting out: his bag, a drink, a bandage and a nap from the seat of a car or the saddle of a motorcycle,
// the window beside him, and leaning out of it with a gun.
import * as THREE from 'three';
import { body } from './cars.js';
import { seatsOf } from './others.js';
import { ITEMS, WEAPONS } from './sim.js';
import { ANIMS } from './anims.js';
import { newPose, mixPose, upper } from './rig.js';
const { sin, cos, min, max, abs, atan2, hypot, PI } = Math, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, wrap = a => atan2(sin(a), cos(a)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), ss = t => t * t * (3 - 2 * t), cap = t => t.replace(/^./, c => c.toUpperCase());
// what goes down with one hand on the wheel
export const QUICK = ['wbot', 'gbot', 'cola', 'juice', 'milk', 'coffee', 'biscuit', 'nuts', 'choc', 'crisps', 'apple', 'simit', 'lokum'];
// how far round he can point: through his own window, across to the other one, from a saddle. From straight ahead towards that side
const ARC = { own: [-.15, 2.45], over: [.75, 2.30], bike: [-.25, 2.60], behind: [.45, 2.95] };
const bit = (s, i) => (s > 0 ? 1 : 2) << i * 2;
export class Cabin {
  constructor(a) { Object.assign(this, { a, side: 0, was: 1, k: 0, tw: 0, wait: 0, o: new THREE.Vector3(), q: newPose(), p: newPose(), w: 0, was_: '' }); }
  // ---------- where he sits ----------
  get on() { const m = this.a.me.mode; return m === 'drive' || m === 'ride' || m === 'pass' && !!this.a.me.host; }
  get wheel() { return this.a.me.mode !== 'pass'; }
  get car() { return this.a.me.cab ? this.a.seat() : null; }
  get v() { return abs(this.a.seat()?.v || 0); }
  // hands free for something
  get ready() { const { me } = this.a; return this.on && me.rb >= 1 && !me.act && !me.dead && !this.side && (!this.wheel || this.v < .6); }
  why() { const { me } = this.a; return this.side ? 'Sit back in first.' : me.act ? 'One thing at a time.' : this.wheel && this.v >= .6 ? 'Stop first. Hold F for a drink or a bite on the move.' : 'Not now.'; }
  // across, along, which side the window is on (0 for the middle of a bench) and which row of doors
  get seat() { const { me, drive } = this.a, c = this.car; if (!c) return null; const K = body(c.k); if (this.a.seats.in) { const h = me.host; return { x: h.x, z: h.z, s: 0, i: 99 }; } if (this.wheel) { const [x, , z] = drive.seat(c); return { x, z, s: 1, i: 0 }; } const [x, z] = seatsOf(c.k)[me.host.n - 1] || [-.36, 0], i = K.seats.findIndex(q => q[0] === z), row = K.seats[i] || [0, 2]; return { x, z, s: row[1] === 3 && abs(x) < .1 ? 0 : x >= 0 ? 1 : -1, i: max(0, i) }; }
  // ---------- the windows ----------
  gone(c) { return (c.auto?.glass ?? 1) <= 0 || !!(c.auto?.smash); }
  has(c, i) { return !!body(c.k).doors[i]; }
  open(c, s, i) { return !!((c.auto?.win || 0) & bit(s, i)) || !i && this.gone(c); }
  wind(c, s, i, down) { const r = c.auto; if (!r || !this.has(c, i)) return; const was = r.win || 0; r.win = down ? was | bit(s, i) : was & ~bit(s, i); if (!r.win) delete r.win; this.a.snd.play('ratchet', .35); this.a.cars.panes(c); this.a.save(); }
  // ---------- leaning out ----------
  // s: 1 left, -1 right. Returns whether the key was his to use
  lean(s) {
    const { a } = this, { me, guns, toast, snd } = a; if (!this.on || me.rb < 1 || a.panel || a.seats.in) return 0; if (!guns.W) { const i = a.sim.s.slots.findIndex(q => q && WEAPONS[q.k]?.gun); if (i < 0) return 0; toast(`Draw a gun first: ${i + 1}.`, 1); return 1; } if (me.act) return toast(this.why(), 1), 1; if (this.side) { const same = this.side === s; this.sit(); if (same) return 1; }
    const W = guns.W, c = this.car, one = W.as === 'pistol'; if (W.left) { toast(`No room to draw a ${W.name.toLowerCase()} in here.`.replace('in here', c ? 'in here' : 'up here'), 1); return 1; } if (this.wheel && !one) { toast(c ? 'One hand stays on the wheel. A pistol would do.' : 'One hand stays on the bars. A pistol would do.', 1); return 1; }
    this.wait = 0; if (c) {
      const S = this.seat; if (!this.has(c, S.i)) return toast('No window there that opens.', 1), 1; const own = S.s === s; if (!own) { const who = this.beside(s); if (who) return toast(`${who} is in the way on that side.`, 1), 1; }
      if (!this.open(c, s, S.i)) { this.wind(c, s, S.i, 1); this.wait = .7; } this.arc = own ? ARC.own : ARC.over; this.own = own;
    } else { this.own = 1; this.arc = this.wheel ? ARC.bike : ARC.behind; }
    this.side = this.was = s; me.face = me.yaw + s * PI / 2; snd.play('sling', .5); if (!this.told) { this.told = 1; toast(a.coarse ? 'Aim with a tap, Fire shoots.' : `He leans out. Click to shoot, ${s > 0 ? 'Q' : 'E'} again to sit back.`); } return 1;
  }
  sit() { if (!this.side) return; this.side = 0; this.a.guns.want = 0; }
  // the friend on that side of him, in the same row
  beside(s) { const { a } = this, { me, net } = a, c = this.car, S = this.seat; if (!c || !S) return ''; const mine = p => { const q = p.card.seat; return q && (q.k === 'auto' && q.i === c.id ? { x: a.drive.seat(c)[0], i: 0 } : q.k === 'pass' && q.of.k === 'auto' && q.of.i === c.id ? (() => { const [x, z] = seatsOf(c.k)[q.n - 1] || [0, 0]; return { x, i: max(0, body(c.k).seats.findIndex(r => r[0] === z)) }; })() : null); }; for (const p of net.mates || []) { const q = mine(p); if (q && q.i === S.i && (q.x - S.x) * s > .1) return p.name; } return ''; }
  // out: far enough out to shoot, and to be grabbed. o: where his shoulders are then
  get out() { return this.k > .5; }
  get pistol() { return this.wheel && this.k > .01; }
  // ---------- once a frame, while he sits ----------
  update(dt, act) {
    const { a } = this, { me, guns } = a; if (!this.on || me.dead) { this.side = this.k = 0; this.wait = 0; return; } if (me.act && !me.act.key) me.act = null; if (this.wheel && this.v > 1 && (a.panel === 'loot' || a.panel === 'bag' || a.panel === 'health')) a.closePanel(); if (this.side && (!guns.W || a.panel && a.panel !== 'loot' && a.panel !== 'bag')) this.sit(); if (this.side && this.wheel && guns.W?.as !== 'pistol') this.sit();
    if (this.wait > 0) this.wait -= dt; const to = this.side && !(this.wait > 0) ? 1 : 0; this.k = to ? min(1, this.k + dt / .34) : max(0, this.k - dt / .28); me.rdy = this.k; me.steady = this.k >= 1 ? me.steady + dt : 0;
    if (this.k > 0) { const S = this.seat, s = this.was, x = S ? this.own ? s * (body(this.car.k).w + .12) : S.x + s * .1 : s * .18, z = S ? S.z + .05 : 0, V = a.seat(), c = cos(me.yaw), n = sin(me.yaw); this.o.set(V.x + x * c + z * n, (V.y || 0) + (S ? body(this.car.k).belt + .30 : 1.25), V.z - x * n + z * c); }
    if (this.side) { a.level(); const [lo, hi] = this.arc, r = wrap(me.face - me.yaw) * this.side, w = r < lo - (PI - hi + lo) / 2 ? r + 2 * PI : r; this.off = r < lo || r > hi; me.face = me.yaw + this.side * clamp(w, lo, hi); if (this.wheel && this.v > 1) a.sim.did('shoot', 0); }
    this.tw = wrap(me.face - me.yaw); if (this.out && a.trigger() && guns.W?.auto && !(guns.gap > 0)) guns.pull(); guns.update(dt, me.face);
  }
  // a click, or Fire on a phone
  fire() { if (!this.side || this.k < .8) return 0; this.a.guns.pull(); return 1; }
  // one of the dead at the window he hangs out of, or beside an open one, needs no glass broken
  exposed(q) {
    const { a } = this, c = this.car, S = this.seat; if (!c || !S) return 0; const s = (q.x - c.x) * cos(c.yaw) - (q.z - c.z) * sin(c.yaw) >= 0 ? 1 : -1, z = (q.x - c.x) * sin(c.yaw) + (q.z - c.z) * cos(c.yaw); if (abs(z - S.z) > 1.3) return 0; if (this.out && this.own && s === this.was) return 1; return S.s === s && this.open(c, s, S.i) && !(this.a.drive.gear(c).glass > 1);
  }
  // ---------- how he looks doing it ----------
  pose(p) {
    const { a } = this, { me } = a; { const A = me.act, w = this.w = damp(this.w, A ? 1 : 0, 9, a.dt || .016); if (A) this.key = A; const K = A || this.key; if (w > .01 && K && ANIMS[K.key] && !(a.seats.in && K.kind === 'sleep')) { const q = Object.assign(this.q, newPose()); ANIMS[K.key].f(q, K.t); const dy = p.hipY - q.hipY, dz = p.hipZ - q.hipZ; for (const s of 'LR') { q['o' + s + 'y'] += dy; q['o' + s + 'z'] += dz; } if (K.kind === 'sleep') { p.hdRX += .55 * w; p.hdRZ += .25 * w * (this.seat?.s || 1); p.spRX += .06 * w; } else p = mixPose(this.p, p, q, w, k => /^(sp|hip)/.test(k) ? 0 : /^hd/.test(k) ? this.car ? .35 : 1 : upper(k)); } }
    if (this.k > .001) {
      const w = ss(this.k), s = this.was, t = this.tw * w, S = this.seat, W = S && this.own ? 1 : 0, eye = a.eyes.on ? a.eyes.local : null, RZ = W * s * .78 * w; if (W) { const d = max(0, body(this.car.k).w - abs(S.x)); p.hipX += s * w * min(.30, d * .55); p.hipY += .14 * w; }
      const at = [p.hipX + sin(RZ) * .46, 1.468 + p.hipY - (1 - cos(RZ)) * .46, p.hipZ + .02]; a.stance(p, { kind: a.grip(), up: w, low: 0, eye, at, twist: t, one: this.wheel ? 1 : 0, pitch: a.eyes.on ? a.eyes.pitch : a.guns.tilt || 0, load: a.guns.load > 0 && !a.guns.fix ? 1 - a.guns.load / a.guns.dur : 0, kick: a.guns.kick, still: 0, t: a.clock() });
      p.spRZ = p.spRZ * (1 - w) - RZ * .8; p.hipRZ -= RZ * .2; p.hdRZ += RZ * .45; const h = W ? -s * .45 * w : t * .22; p.hipRY += h; p.spRY += t * .84 - h; p.hdRY += t * .16; if (W) for (const f of 'LR') { p['f' + f + 'x'] -= (f === 'L' ? 1 : -1) * s * .16 * w; p['k' + f] -= .3 * w; }
    } return p;
  }
  // what his hands hold meanwhile: right, left
  hands() { const { a } = this, { me, props } = a, A = me.act && ANIMS[me.act.key]; if (!A || me.act.kind === 'sleep' || me.act.kind === 'look') return this.k > .25 || this.a.guns.load > 0 ? [props[a.arms.k], null] : [null, null]; return A.prop === 'can' ? [props.spoon, props.can] : [props[A.prop2 === 'bottle' ? 'bottle' : A.prop] || null, null]; }
  // ---------- the bag, and the list on F ----------
  // the front of the car lies beside the bag, and on a saddle the ground does
  bag() {
    const { a } = this, c = this.car, { cars, loot } = a; if (!this.ready) return a.toast(this.why(), 1); if (!c) return a.open('bag'); const back = a.seats.in && c.k === 'van', p = { id: back ? 'boot' : 'door' }, bit = back ? 2 : 1, key = cars.key(c, p), claim = 'b|' + key, show = () => { const b = cars.goods(c, p); loot.show({ key, name: back ? 'Back of the van' : c.k === 'bus' ? 'Inside the bus' : `Front of the ${a.drive.name(c)}`, i: b.i, w: b.w, empty: () => { cars.rec(c)[1] |= bit; }, filled: () => { cars.rec(c)[1] &= ~bit; }, change: () => cars.fill(c), none: back ? 'Nothing in here.' : 'Nothing on the seats.', tight: 1, shut: () => a.net.drop(claim) }); };
    a.claim(claim, show, back ? 'Somebody is already going through that.' : 'Somebody is already going through the front.');
  }
  // the best thing at hand for hunger or thirst
  bites(t) { const { sim, food } = this.a; return Object.keys(sim.s.bag).filter(k => { const F = food(k); return F && sim.n(k) > 0 && k !== 'water' && F[0] === t && (!this.wheel || this.v < .6 || QUICK.includes(k)); }).sort((p, q) => (QUICK.includes(q) - QUICK.includes(p)) || sim.n(q) - sim.n(p)); }
  have(k) { const { a } = this, { me } = a; if (me.act || me.rb < 1 || this.side) return a.toast(this.why(), 1); if (this.wheel && this.v >= .6 && (!this.car || !QUICK.includes(k))) return a.toast('Not at this speed.', 1); a.consume(k); if (me.act) me.act.quick = 1; }
  sleep() {
    const { a } = this, { me, sim, toast, horde } = a, c = this.car; if (!this.ready) return toast(this.why(), 1); if (c.on && this.wheel) return toast('Turn the engine off first.', 1); if (horde.coming || horde.threat > .1) return toast('Not with them out there.'); if (sim.s.needs.tired < .18) return toast('Not tired enough to sleep.'); a.perform('sleep', { loop: 1, kind: 'sleep' });
  }
  list() {
    const { a } = this, { me, sim, drive, arms, guns, toast } = a, s = sim.s, c = this.car, V = a.seat(), L = [], add = (n, act, x) => L.push({ n, act, ...x }), go = this.v >= .6, busy = this.ready ? '' : this.why(), low = k => ITEMS[k][0].toLowerCase(); const title = c ? `${cap(drive.name(c))}, ${a.seats.in ? c.k === 'bus' ? 'in the aisle' : 'in the back' : this.wheel ? 'at the wheel' : a.seats.name(c, me.host.n)}` : this.wheel ? 'In the saddle' : 'Riding behind';
    const H = a.seats.in; if (H) a.seats.list(add, busy); else add(a.bail.word(c ? 'Get out' : 'Get off'), () => { if (!me.act && a.bail.out(1)) return; a.use(); }, { sub: a.bail.hint() }); if (me.act) { add(me.act.kind === 'sleep' ? 'Wake up' : 'Stop that', () => a.cancel()); return { title, info: me.act.bar || '', L }; } a.seats.moves(add, busy);
    add('Open the bag', () => this.bag(), { no: busy, sub: H && c.k === 'van' ? 'With what lies in here' : c ? 'With what lies on the seats' : '' }); const D = this.bites('drink')[0], E = this.bites('eat')[0], ok = !go || !this.wheel || !!c; if (ok) { if (D) add(`Drink the ${low(D)}`, () => this.have(D), { sub: `${sim.n(D)} on him` }); if (E) add(`Eat the ${low(E)}`, () => this.have(E), { sub: `${sim.n(E)} on him` }); }
    const w = sim.worst, sore = s.wounds.find(q => !q.clean); if (w) add(`Bandage the ${w.at}`, () => a.fight.treat('bandage'), { no: busy || (sim.n('bandage') ? '' : 'No bandages') }); if (sore && sim.n('disinfect')) add(`Clean the ${sore.at}`, () => a.fight.treat('disinfect', sore), { no: busy }); if (s.needs.pain > .25 && sim.n('asp')) add('Take painkillers', () => a.fight.treat('asp'), { no: busy });
    if (sim.n('mag') && !(this.wheel && !c)) add('Read a magazine', () => a.consume('mag'), { no: busy }); if (c && !H && (s.needs.tired >= .18 || !this.wheel)) add('Sleep in the seat', () => this.sleep(), { no: busy || (c.on && this.wheel ? 'Turn the engine off first' : s.needs.tired < .18 ? 'Not tired enough' : ''), sub: 'Less rest than in a bed' });
    if (c) { const S = this.seat; if (S.s && this.has(c, S.i) && !(this.gone(c) && !S.i)) { const o = this.open(c, S.s, S.i); add(o ? 'Wind the window up' : 'Wind the window down', () => { this.sit(); this.wind(c, S.s, S.i, !o); }, { sub: o ? 'Keeps hands and rain out' : 'To shoot out of, or for air' }); } }
    if (H) { } else if (guns.W) for (const [q, n] of [[1, 'left'], [-1, 'right']]) add(this.side === q ? 'Sit back in' : `Lean out on the ${n}`, () => this.lean(q), { sub: a.coarse ? '' : q > 0 ? 'Q' : 'E' }); else if (s.slots.some(i => i && WEAPONS[i.k].gun)) add('Take a gun in hand', () => { const n = s.slots.findIndex(i => i && WEAPONS[i.k].gun && (!this.wheel || WEAPONS[i.k].as === 'pistol')); n < 0 ? toast('Only a pistol will do with one hand on the wheel.', 1) : arms.draw(n); });
    if (this.wheel && c) { if (c.auto.key || c.on) add(c.on ? 'Turn the engine off' : 'Start the engine', () => a.hit.add('Space')); add(c.lights ? 'Lights off' : 'Lights on', () => a.hit.add('KeyL')); } return { title, info: go ? `${Math.round(this.v * 3.6)} km/h` : '', L };
  }
  get keys() { const { guns, seats } = this.a; if (seats.in) return seats.keys; return guns.W ? [['Q E', this.side ? 'Sit back in, other side' : 'Lean out to shoot'], ...(this.side ? [['Click', 'Fire'], ['R', 'Reload']] : [])] : [['1-4', 'Weapons']]; }
  menu() { const { a } = this, v = this.v3 ??= new THREE.Vector3(), H = a.hero.group.position; v.set(H.x, H.y + 1.2, H.z).project(a.eyes.on ? a.eyes.cam : a.cam); a.choose.popup(() => this.list(), a.eyes.on ? innerWidth / 2 : clamp((v.x + 1) / 2, .1, .8) * innerWidth, a.eyes.on ? innerHeight / 2 : clamp((1 - v.y) / 2, .1, .7) * innerHeight); a.choose.on.cab = 1; }
}
