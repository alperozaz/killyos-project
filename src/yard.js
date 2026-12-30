// Things to do outdoors: gates, fires, vegetables, the generator, trees, wrecks and pockets.
import { grows, ripe } from './season.js';
import { BUILD, nameOfPiece } from './build.js';
import { maxHp } from './base.js';
import { mendCost } from './raise.js';
import { LUGS, pockets, listed, called } from './sim.js';
import { keyOf } from './reach.js';
import { sorted } from './loot.js';
import { PEER } from './anims.js';
const { hypot, min, max, atan2, random, PI, sin, cos } = Math, TANK = 11;
export class Yard {
  constructor(a) { this.a = a; this.tip = null; }
  // the nearest thing here worth a key press, or null
  spot() {
    const { me, base, horde, world, sim } = this.a, { x, z } = me.p, inv = sim.stock; let best = null, bd = 9; const want = this.a.reach.want, put = (d, o) => { if (want && keyOf(o) === want) d -= 5; if (d < bd) { bd = d; best = o; } };
    if (this.a.net.guest) for (const s of base.list) { const [a, b, c, e] = base.box(s), d = hypot(x - min(max(x, a), c), z - min(max(z, b), e)); if (d > .95) continue; const n = nameOfPiece(s).toLowerCase(), L = l => put(d, { id: 'piece', s, label: l });
      if (s.p !== undefined) L(`Carry on building the ${n}`); else if (s.up !== undefined) L(`Carry on reinforcing`); else if (s.t === 'gate') L(s.o ? 'Close the gate' : 'Open the gate'); else if (s.t === 'fire') L(s.fuel > 0 ? `Feed the fire (${s.fuel.toFixed(0)} h left)` : 'Light the fire (1 plank)'); else if (s.t === 'bed') L(s.age === undefined ? inv.seed > 0 ? 'Plant a seed potato' : 'Needs a seed potato' : s.age >= 72 ? 'Dig up the potatoes' : s.wet > 4 ? `Growing, ready in ${ripe(s.age, this.a.weather.year)}` : 'Water the bed (1 cup)');
      const c2 = s.p === undefined && s.up === undefined && s.t !== 'gate' && s.hp < maxHp(s) * .8 && mendCost(s); if (c2) put(d + .1, { id: 'mend', s, label: `Mend the ${n} (${listed(c2)})` }); }
    for (const q of horde.list) if (q.st === 'dead' && !q.looted && q.t > .8) { const d = hypot(q.x - x, q.z - z); if (d < 1.15) put(d * .6, { id: 'body', q, label: this.a.fallen.word(q) }); }
    this.a.cars.spot(put); this.a.loot.spot(put); this.a.bows.spot(put); this.a.bandits.spot(x, z, put); this.a.shops.spot(put); if (sim.can('chop')) for (const t of world.trees) if (!t.gone && Math.abs(t.x - x) < 1.4) { const d = hypot(t.x - x, t.z - z) - t.c[2]; if (d < .75) put(d + .2, { id: 'tree', t, label: 'Fell the tree' }); }
    return best && { ...best, d: bd };
  }
  left(i) { const { sim } = this.a, [n, d] = sim.s.wrecks[i] || [3, sim.s.day]; return min(3, n + ((sim.s.day - d) / 2 | 0)); }
  // out of a tank and into a can. l: what the tank holds, keep(n): what is left of it
  // what stands close enough to a pump for its hose: { n: name, l: in the tank, max, no: why not, x, z, add(litres) }
  atPump(p) {
    const { a } = this, L = [], { cars, drive } = a; a.bs.forEach((q, i) => { const r = a.sim.s.bikes[i]; if (hypot(q.x - p.x, q.z - p.z) < 4.2) L.push({ n: called(r), l: r.fuel, max: TANK, x: q.x, z: q.z, no: q.by ? `${a.net.called(q.by)} is riding it` : q.on ? 'Kill the engine first' : '', add: n => { r.fuel = min(TANK, r.fuel + n); } }); });
    cars.near(6, c => { if (c.wreck !== undefined || hypot(c.x - p.x, c.z - p.z) > 4.6) return; const l = cars.tank(c), max = drive.tank(c); L.push({ n: drive.name(c), l, max, x: c.x, z: c.z, no: c.by ? `${a.net.called(c.by)} is driving` : c.on ? 'Turn the engine off first' : '', c, add: n => { const r = cars.rec(c); r[2] = min(max, r[2] + n); } }); });
    return L.map(v => ({ ...v, no: v.no || (v.l !== null && v.l > v.max - .3 ? 'The tank is full' : '') }));
  }
  // no power, so the pump is turned by its emergency crank: slow, and it squeaks
  crank(p, v) {
    const { a } = this, { shops, snd, horde, toast } = a, left = shops.fuel(p); if (left < .2) return toast('Nothing left in the tanks.', 1); if (v.no) return toast(`${v.no}.`, 1); if (v.c) { v.l = a.drive.fuel(v.c); a.drive.take(v.c); } const n = min(left, v.max - v.l); if (n < .1) return toast('The tank is full.', 1);
    const s = Math.hypot(a.me.p.x - p.x, a.me.p.z - p.z) || 1, X = p.x + (a.me.p.x - p.x) / s * .86, Z = p.z + (a.me.p.z - p.z) / s * .86; a.go([X, Z, atan2(p.x - X, p.z - Z)], () => { let was = 0, w = 0; a.perform('standwork', { dur: 2 + n * .32, kind: 'work', bar: `Cranking petrol into the ${v.n}`, tick: u => { const k = max(0, (u - .08) / .92), d = (k - was) * n; was = k; v.add(d); const l = max(0, shops.fuel(p) - d); shops.book('f' + p.id)[1] = l; if (!(w++ % 40)) { snd.play('ratchet', .6); horde.noise(p.x, p.z, 9, 0, 'the pump'); } }, end: () => { a.free(); toast(`${n.toFixed(1)} litres into the ${v.n}. ${shops.fuel(p) < .2 ? 'That was the last of it.' : `About ${shops.fuel(p).toFixed(0)} left in the ground.`}`); a.draw(); a.save(); } }); });
  }
  siphon(x, z, l, keep, noise = 7, stand, most = 9) {
    const { a } = this, { me, toast, snd, carry, horde } = a, t = carry.can(x, z, 5); if (!t) return toast('You need a jerrycan here. Carry one over, or bring it on a motorcycle.', 1); const n = min(l, LUGS.jerry.max - t.l, most); if (n < .1) return toast('The jerrycan is full.', 1);
    a.go(stand || [me.p.x, me.p.z, atan2(x - me.p.x, z - me.p.z)], () => { let was = 0; a.perform('search', { dur: (2.2 + n * .45) / a.sim.rate('mech'), skill: 'mech', kind: 'work', bar: 'Siphoning into the jerrycan', tick: u => { const k = max(0, (u - .3) / .7), d = (k - was) * n; was = k; t.l = min(LUGS.jerry.max, t.l + d); l -= d; keep(max(0, l)); }, end: () => { a.free(); snd.play('slosh'); horde.noise(x, z, noise, 0, 'siphoning'); toast(`${n.toFixed(1)} litres. The can holds ${t.l.toFixed(1)}.`); a.draw(); a.save(); } }); });
  }
  use(s) {
    const { a } = this, { me, sim, base, snd, toast, horde } = a, inv = sim.stock, done = m => { a.free(); if (m) toast(m); a.draw(); a.save(); }, face = (x, z) => atan2(x - me.p.x, z - me.p.z);
    if (s.id === 'mend') return a.builder.work({ k: 'fix', s: s.s }); if (s.id === 'piece') {
      const p = s.s; if (p.p !== undefined) return a.builder.work({ k: 'build', s: p }); if (p.up !== undefined) return a.builder.work({ k: 'up', s: p }); if (p.t === 'gate') { base.toggle(p, base.sideOf(p, me.p)); snd.play('gate'); horde.noise(p.x, p.z, 5); return a.save(); }
      if (p.t === 'fire') { if (!(inv.plank > 0)) return toast('No planks to burn.', 1); if (p.fuel > 20) return toast('It will burn all night as it is.'); return a.go(base.standBy(p, me.p), () => a.perform('search', { dur: 1.2, kind: 'work', bar: 'Feeding the fire', end: () => { sim.take({ plank: 1 }); p.fuel = (p.fuel || 0) + 4; done(); } })); }
      if (p.t === 'bed') { if (p.age === undefined) { if (!(inv.seed > 0)) return toast('No seed potatoes. Farmers carry them.', 1); return a.go(base.standBy(p, me.p), () => a.perform('search', { dur: 3 / sim.rate('grow'), skill: 'grow', kind: 'work', bar: 'Planting', end: () => { sim.take({ seed: 1 }); p.age = 0; p.wet = 0; done(`Planted. Water it once a day, and it is ready in about ${ripe(0, a.weather.year)}.`); } })); } if (p.age >= 72) return a.go(base.standBy(p, me.p), () => a.perform('search', { dur: 3.4 / sim.rate('grow'), skill: 'grow', kind: 'work', bar: 'Digging', end: () => { const n = 5 + (random() * 4 + 3.4 * sim.skill('grow') | 0); sim.did('grow', 4); delete p.age; delete p.wet; sim.give({ potato: n, seed: 2 }); sim.add('sad', -.12); done(`${n} potatoes, and two to plant.`); } })); if (p.wet > 4) return toast('Damp enough for today.'); if (sim.s.water < 1) return toast('The water barrel is empty.', 1); return a.go(base.standBy(p, me.p), () => a.perform('search', { dur: 1.6 / sim.rate('grow'), skill: 'grow', kind: 'work', bar: 'Watering', end: () => { sim.s.water--; p.wet = 26; snd.play('gulp'); done(); } })); } return; }
    if (s.id === 'body') { const { q } = s, yaw = face(q.x, q.z); return a.go([q.x - sin(yaw) * .55, q.z - cos(yaw) * .55, yaw], () => { const p = q.his && a.fallen.pile(q.id); if (p) return a.loot.look({ key: 'body', hold: 'body' + q.id, loose: 1, name: a.fallen.name(p), i: p.o, w: [], none: 'Nothing left on it.', wear: () => a.fallen.clothes(p).length > 1 && a.net.name === (p.b.n || a.net.name) ? () => a.fallen.dress(p) : null, empty: () => { q.looted = 1; a.fallen.empty(p); } }, 'search', 1.1); const b = a.net.pack(q, () => sorted(pockets(q.K.id))); a.loot.look({ key: 'body', hold: 'body' + q.id, loose: 1, name: 'In the pockets', i: b.i, w: b.w, none: 'Empty pockets.', empty: () => { q.looted = 1; }, shut: () => { if (a.loot.bare(b)) q.looted = 1; } }, 'search', 1.1); }); }
    if (s.id === 'tree') { const { t } = s, yaw = face(t.x, t.z), d = t.c[2] + .62; return a.go([t.x - sin(yaw) * d, t.z - cos(yaw) * d, yaw + .1], () => a.perform('chop', { dur: 7.2 * (.8 + .3 * t.s) * (sim.can('chop')?.k === 'hatchet' ? 1.5 : 1) / sim.rate('strong'), skill: 'strong', kind: 'work', bar: 'Felling', tick: u => { sim.exert(.0006); }, end: () => { if (t.gone || sim.s.felled.includes(t.id)) return done('It is down already.'); this.falls(t, yaw); horde.noise(t.x, t.z, 32, .7, 'falling tree'); a.fight.wear(.02, sim.can('chop')); sim.s.felled.push(t.id); sim.give({ log: 2 }); done(`Two good logs. Saw them at the workbench.${a.arms.left()}`); } })); }
  }
  // over it goes, whoever swung the axe
  falls(t, dir = t.x * 7 % 6.3) { const { world, nav, snd, me } = this.a; if (this.tip) { world.fell(this.tip.t); nav.stale = 1; } this.tip = { t, k: 0, dir }; snd.play('timber', max(0, 1.1 - hypot(t.x - me.p.x, t.z - me.p.z) / 60)); }
  generator() { const { a } = this, { sim, snd, toast } = a, g = sim.s.gen; if (g.on) { g.on = 0; snd.play('pull', .5); return toast('Generator off. Quieter, and dark.'); } if (g.fuel < .05) return toast('The generator is dry. Carry a jerrycan over and pour.', 1); g.on = 1; snd.play('pull'); toast(`Generator running. About ${Math.round(g.fuel / .25)} hours of fuel.`); }
  shutter() {
    const { a } = this, { base, me, sim, snd, toast } = a, S = base.shutter, out = me.p.z > S.z + .05; if (S.hp <= 0) return a.builder.work({ k: 'fix', s: S }); const bad = !S.open ? null : a.bikeCircles().some(([x, z, r]) => Math.abs(z - S.z) < r + .12 && x > -1.7 && x < 1.9) ? 'A motorcycle is in the doorway.' : null; if (bad) return toast(bad, 1);
    a.go(out ? [-2.0, S.z + .72, PI] : [-2.0, S.z - .56, 0], () => a.perform('haul', { dur: 1.9, kind: 'work', bar: S.open ? 'Pulling the shutter down' : 'Raising the shutter', end: () => { base.toggle(S); snd.play('shut'); a.horde.noise(S.x, S.z, 12, .05, 'shutter'); a.free(); a.save(); } }));
  }
  // game hours pass for everything that grows, burns or fills
  tick(h) {
    const { sim, base, toast } = this.a, s = sim.s, g = s.gen; if (g.on) { g.fuel -= .25 * h; if (g.fuel <= 0) { g.fuel = 0; g.on = 0; const { net, me } = this.a; if (!net.on || net.guest && hypot(me.p.x - 5.6, me.p.z - .4) < 45) toast('The generator coughs and dies. Out of fuel.', 1); } } for (const p of base.list) { if (p.p !== undefined) continue; if (p.t === 'rain') s.water = min(60, s.water + h / 3); if (p.t === 'fire' && p.fuel > 0) p.fuel = max(0, p.fuel - h); if (p.t === 'bed' && p.age !== undefined && p.wet > 0) { p.age += min(h, p.wet) * grows(this.a.weather.year); p.wet = max(0, p.wet - h); } }
  }
  update(dt) { const A = this.alarm; if (A) { if ((A.n -= dt) <= 0) { A.n = .62; const { me, snd, horde } = this.a; snd.by(A).play('alarm', max(0, 1.1 - hypot(A.x - me.p.x, A.z - me.p.z) / 55)); horde.noise(A.x, A.z, 42, .28, 'car alarm'); } if ((A.t -= dt) <= 0) this.alarm = null; } const T = this.tip; if (!T) return; T.k += dt; const { world, nav, fx } = this.a, u = min(1, T.k / 1.15), f = u * u; if (T.k < 4) { if (u >= 1 && !T.hit) { T.hit = 1; for (let i = 1; i < 6; i++) fx.burst('leaf', T.t.x + sin(T.dir) * i * T.t.s, T.t.y + .4, T.t.z + cos(T.dir) * i * T.t.s, 0, 0, 5, .7); } world.tilt(T.t, f * .985, T.dir); } else { world.fell(T.t); nav.stale = 1; this.tip = null; } }
}
