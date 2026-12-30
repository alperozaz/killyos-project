// What else a thing is good for: the list a right click opens on anything in the bag, on the shelves or in a box, and the work behind each line.
import { mark, boxOf, toLocal, root } from './inside.js';
import { ITEMS, WEAPONS, RECIPES, LUGS, SLOTS, FILL, TINS, KG, listed, isDrink } from './sim.js';
import { isGarb, apart, PIECES } from './garb.js';
import { SAYS } from './crude.js';
import { TELLS } from './decorate.js';
import { aisle } from './goods.js';
import { facility } from './rooms.js';
import { mealNote } from './kitchen.js';
const { min, max, hypot, atan2, round, floor, random, PI } = Math, cap = t => t.replace(/^./, c => c.toUpperCase()), low = k => (WEAPONS[k]?.name || ITEMS[k][0]).toLowerCase(), pc = e => `${round(e * 100)}% sound`;
// what it is for, in one line
const WHAT = {
  foul: 'Black with soot. Sandpaper brings two of them back to life', mbatt: 'Charged. It goes into any motorcycle', mflat: 'Dead. Battery acid may wake it up', mchain: 'Fits either motorcycle', carbv: 'A clean one, off a V-twin', carba: 'A clean one, off an Alp X', plug: 'For a motorcycle, one or two. A car takes four',
  tin: 'Holds nothing, but it clatters. Thrown, it draws them to where it lands', ebot: 'Holds water or petrol. Thrown, it breaks, and so does a window', pbot: 'Light, and fills at any tap', ejar: 'Holds water. Thrown, it breaks', gbot: 'Water in a glass bottle', wjar: 'Water in a jar', stone: 'Goes through a window. Puts an edge on a blade too', fuel: 'Most of a litre. A rag in the neck makes a petrol bomb', bomb: 'Burns where it breaks, for a quarter of an hour. Keep well back',
  curtain: 'A lot of cloth. Good for a bag, or for rags', linen: 'Thin cloth. Good for a bag, or for rags, and it hides a window', rag: 'Two make a bandage. It mops up, too', drag: 'Needs washing before it is any use on a wound', needle: 'Closes a deep wound, and sews a proper bag', scissors: 'Gets more out of every cloth, and trims a beard', opener: 'Opens cans without a mess', sand: 'Puts an edge back on a blade', tape: 'Mends a loose handle', nails: 'For boards over windows and doors', plank: 'For boards over windows and doors, and for building', roll: 'Lets him work on an engine or a lock away from home', sheet: 'For facing walls', scrap: 'Nails and sheets are made of it', wire: 'For wiring, and for barbed wire', barb: 'Slows and cuts whatever walks into it', log: 'Three planks, once it is sawn', seed: 'Plant it at home', rounds: 'For the 9 mm pistol and the MP5', cart: 'For the long rifles: the hunting rifle, the Mauser, the G3, the MPT-76 and the Bora', shells: 'For every shotgun', r765: 'For the old Kırıkkale pistol', r38: 'For the revolver', r45: 'For the .45 army pistol', r22: 'For the .22 rifle. Small, quiet and light', r556: 'For the MPT-55', r39: 'For the AK-47',
  gren: 'Pull the pin and be somewhere else. Four seconds. Brings down whatever stands within five metres, him too', stun: 'A bang and a flash. Whatever is near it stands dazed for a while', smoke: 'Two minutes of thick smoke. They cannot see through it', gunkit: 'Rods, brushes and oil. Puts a gun right, again and again', screw: 'Holds furniture together. They come out whole with a screwdriver', driver: 'Takes furniture apart without breaking it, and shows him how it is made', soup: 'Better with hot water', rubber: 'Patches tubes', glue: 'Patches tubes', card: 'A head gasket can be cut from it', bandage: 'Stops bleeding. It has to be changed once it is dirty', disinfect: 'Keeps a wound from festering', pills: 'Fights infection for a day', asp: 'Takes the edge off pain', mag: 'Something to read', potato: 'Better boiled. It can be planted, too',
};
Object.assign(WHAT, SAYS, TELLS, { rice: 'Has to be boiled first', lentil: 'For soup, with an onion', onion: 'For soups and stews', frying: 'For fried potatoes', tea: 'Three glasses, once there is hot water', pot: 'To boil things in. It is good for frying at a pinch', lighter: 'A flame at once. Without one it takes two pieces of wood and patience', soap: 'Gets dirt out of a wound, and lifts his mood', funnel: 'Not a drop goes past the filler neck', hose: 'Gets fuel out of a tank fast, and without spilling it' });
// how many rags a piece of clothing tears into
const CLOTH = { tee: 2, band: 2, henley: 2, stripe: 2, tank: 1, short: 1, roll: 2, jeans: 3, ripped: 2, work: 3, cargo: 3, high: 3, leggings: 2, shorts: 2, fleece: 3, hoodie: 4, parka: 4, flannel: 3, trucker: 3, cut: 2, bandit: 1, gaiter: 1, wrap: 1, wraps: 1, sack: 3 };
const rags = id => { const { s, v } = apart(id); return /top|shirt|legs|mask|hat|gloves/.test(s) || v === 'sack' ? CLOTH[v] || 0 : 0; };
// what comes out of furniture that is taken to pieces
const WOOD = { plank: 2, nails: 6 }, METAL = { scrap: 2 }, YIELD = { ward: { plank: 4, nails: 8 }, chest: { plank: 3, nails: 6 }, shoes: { plank: 1, nails: 4 }, coats: { plank: 1, scrap: 1 }, table: { plank: 3, nails: 6 }, low: { plank: 1, nails: 4 }, night: { plank: 1, nails: 3 }, desk: { plank: 2, nails: 6 }, sdesk: { plank: 1, scrap: 1 }, tv: { plank: 1, wire: 2, scrap: 1 }, sofa: { plank: 2, rag: 4, nails: 6 }, arm: { plank: 1, rag: 2, nails: 4 }, wait: { scrap: 2 }, dbed: { plank: 3, nails: 6, scrap: 2 }, bed: { scrap: 3, rag: 1 }, bunk: { scrap: 4 }, set: { wire: 2, scrap: 1 }, gon: { scrap: 2, sheet: 1 }, disp: { scrap: 2, wire: 1 }, till: { plank: 1, wire: 1, scrap: 1 }, rail: METAL, peg: WOOD, drawer: WOOD, cab: { scrap: 3 }, locker: { sheet: 1, scrap: 2 }, crate: { plank: 3, nails: 8 }, stackup: { plank: 1, nails: 2 }, cold: { wire: 3, scrap: 2, sheet: 1 }, fridge: { wire: 2, scrap: 2 } }, SHEETS = { dbed: 2, bed: 1, bunk: 2 };
const OWN = { h_books: { plank: 4, nails: 8 }, h_ktable: { plank: 3, nails: 6 }, pantry: { plank: 3, nails: 6 } };
Object.assign(YIELD, { vit: { plank: 3, nails: 6 }, dry: { scrap: 1, wire: 1 }, plainb: { plank: 2, nails: 4 }, counter: { plank: 3, nails: 6 }, steel: { scrap: 3 }, sinks: { scrap: 3 }, pallet: { plank: 3, nails: 8 }, barric: { plank: 4, nails: 8 }, upturn: { plank: 3, nails: 6 } });
export const yieldOf = f => OWN[f.t] || YIELD[aisle(f).t] || null;
export class Uses {
  constructor(a) { this.a = a; a.city.fitted = s => this.fit(s); }
  // ---------- a hand for the work ----------
  // key: the move he makes. The bag may stay open, a box he is looking into may not
  work(bar, dur, end, key = 'rip', o = {}) {
    const { a } = this, { me } = a; const C = a.cabin; if (C.on ? !C.ready : me.wheels || me.mode === 'row') return a.toast(C.on ? C.why() : 'Not from the saddle.', 1); if (C.on && o.st) return a.toast('Get out first.', 1); if (a.panel === 'loot') a.closePanel(); if (me.swim) return a.toast('Not in the water.'); if (!me.idle) return;
    const k = 'skill' in o ? o.skill : /^(Fill|Wash|Unload|Pour|Trim|Dry|Cutting his)/.test(bar) ? null : 'craft', go = () => a.perform(key, { dur: dur / a.sim.rate(k), skill: k, kind: 'work', bar, ...o, st: undefined, end: () => { a.free(); end(); a.draw(); a.save(); } }); o.st ? a.go(o.st, go) : go();
  }
  // so much of this turned into so much of that
  turn(bar, dur, need, out, say, key, o) { this.work(bar, dur, () => { const { sim, toast } = this.a; if (!sim.has(need)) return; sim.take(need); for (const k in out) if (out[k]) sim.keep(k, out[k]); if (say) toast(say); }, key, o); }
  // what he opens a can with
  get opener() { const { sim } = this.a; return sim.n('opener') ? 'can opener' : sim.can('cut') ? low(sim.can('cut').k) : sim.home ? 'opener from the wall' : sim.n('roll') ? 'tool roll' : ''; }
  get cutter() { const { sim } = this.a; return sim.n('scissors') ? 'scissors' : sim.can('cut') ? low(sim.can('cut').k) : sim.tooled ? 'tools' : ''; }
  // scissors or a blade: more of the cloth comes out whole
  get keen() { const { sim } = this.a; return !!(sim.n('scissors') || sim.can('cut')); }
  // running or standing water close by: { n, left, st: where to stand, use(cups) }
  water() {
    const { a } = this, { sim, me, shops, rooms, city } = a, s = sim.s, { x, z } = me.p, t = shops.in, lug = s.lug; if (sim.home) return { n: 'the water barrel', left: floor(s.water), st: [3.55, -2.4, PI / 2], use: n => { s.water -= n; } };
    if (t) { const [U, V] = toLocal(t, x, z), L = t.fit.filter(f => /tap|kitchen/.test(facility(f)) && hypot(f.u - U, f.v - V) < 12).map(f => { const w = rooms.frame(t, f).at(0, f.d / 2), p = rooms.by(t, ...w); return p && { p, w, d: hypot(p[0] - x, p[1] - z) }; }).filter(Boolean).sort((p, q) => p.d - q.d)[0]; if (L) return { n: 'the tap', left: rooms.water(t), st: [...L.p, atan2(L.w[0] - L.p[0], L.w[1] - L.p[1])], use: n => { rooms.of(root(t)).w = rooms.water(t) - n; } }; }
    const T = s.things.find(i => i.k === 'ftank' && i.l >= 1 && hypot(i.x - x, i.z - z) < 2.2 && Math.abs(i.y - me.p.y) < 1.5); if (T) return { n: 'the water tank', left: floor(T.l), st: a.joiner.stand(T), use: n => { T.l = +(T.l - n).toFixed(2); } };
    for (const q of city.around(x, z, 4)) for (const p of q.stalls) if (p.l && !p.t && hypot(p.x - x, p.z - z) - (p.r || .9) < 1.6) return { n: 'the fountain', left: 99, st: [x, z, atan2(p.x - x, p.z - z)], use: () => { } };
    const can = lug && LUGS[lug.k].wet ? lug : s.things.find(i => LUGS[i.k]?.wet && i.l >= 1 && hypot(i.x - x, i.z - z) < 2.4); return can ? { n: `the ${LUGS[can.k].n.toLowerCase()}`, left: floor(can.l), st: null, use: n => { can.l -= n; } } : null;
  }
  // every empty that can take water, as many as there is water for. k: only this kind, n: only so many
  fill(k, n = 99) {
    const { a } = this, { sim } = a, W = this.water(); if (!W || W.left < 1) return a.toast(W ? `${cap(W.n)} is empty.` : 'No water close by.', 1); const L = k ? [k] : Object.keys(FILL), m = min(n, W.left, L.reduce((q, i) => q + sim.n(i), 0)); if (!m) return;
    this.work(m > 1 ? `Filling ${m} bottles` : `Filling the ${/jar/.test(k) ? 'jar' : 'bottle'}`, 1.6 + m * .8, () => { let left = min(m, W.left), got = 0; for (const i of L) while (left && sim.n(i)) { sim.take({ [i]: 1 }); sim.keep(FILL[i], 1); W.use(1); left--; got++; } a.snd.play('slosh'); if (got) a.toast(`${got > 1 ? `${got} filled` : 'Filled'} from ${W.n}.`); }, 'search', { st: W.st, hush: 1, tick: () => { if (!((this.g = (this.g || 0) + 1) % 26)) a.snd.play('glug', .5); } });
  }
  empties() { return Object.keys(FILL).reduce((q, k) => q + this.a.sim.n(k), 0); }
  // rags come clean in a cup of water for every four
  wash() {
    const { a } = this, { sim } = a, W = this.water(), own = ['wbot', 'gbot', 'wjar'].find(k => sim.n(k)), m = min(8, sim.n('drag')); if (!m) return; const n = Math.ceil(m / 4), tap = W && W.left >= n; if (!tap && !own) return a.toast('No water close by.', 1); const q = tap ? m : min(4, m);
    this.work(q > 1 ? `Washing ${q} rags` : 'Washing the rag', 2.2 + q * .5, () => { if (tap) W.use(n); else { sim.take({ [own]: 1 }); sim.left(own); } const r = min(q, sim.n('drag')); sim.take({ drag: r }); sim.keep('rag', r); a.snd.play('slosh'); a.toast(r > 1 ? `${r} clean rags.` : 'Clean enough.'); }, 'search', { st: tap ? W.st : null, hush: 1 });
  }
  // he eats a thing from the bag. A can has to come open first
  eat(k) { const { a } = this; if (a.panel === 'loot') a.closePanel(); if (a.me.idle) a.consume(k); else if (a.cabin.on) a.cabin.have(k); }
  bash(k, then) { const { a } = this; let n = 0; this.work('Bashing the can open', 3.6, () => then(), 'search', { hush: 1, tick: u => { if (u * 6 > n + .5) { n++; a.snd.play('clank', .8); a.horde.noise(a.me.p.x, a.me.p.z, 9, .12, 'hammering'); } } }); }
  // a bag of cloth: straight onto his back when nothing hangs there
  bag(style, cloth, need) {
    const { a } = this, { sim } = a, id = `pack.${style}.${cloth}`, kg = { sack: 5, sewn: 7 }[style], n = style === 'sewn' ? 'stitched bag' : 'makeshift bag';
    this.work(style === 'sewn' ? 'Sewing a bag' : 'Knotting the cloth into a bag', style === 'sewn' ? 11 : 5, () => { if (!sim.has(need)) return; sim.take(need); if (a.look().pack === 'none') { a.restyle({ pack: style, packCol: cloth }); sim.holds = kg; a.snd.play('strap'); a.toast(`The ${n} is on his back. He can carry ${kg} kg more.`); } else { sim.keep(id, 1); a.toast(`Made: ${n}. It carries ${kg} kg when he wears it.`); } sim.did('craft', 3); }, style === 'sewn' ? 'sew' : 'rip', { hush: style !== 'sewn' });
  }
  // cloth into rags. More of it comes out whole with scissors or a knife
  tear(k, n, dur = 3) { const { sim } = this.a, m = n + (this.keen ? max(1, round(n * .4)) : 0); this.turn(`${this.keen ? 'Cutting' : 'Tearing'} it into rags`, dur, { [k]: 1 }, { rag: m }, `${m} clean rag${m > 1 ? 's' : ''}.`); }
  // a wound that a rag, spirits or a needle can do something for
  sore(f) { return this.a.sim.s.wounds.filter(f).sort((p, q) => q.germs - p.germs || q.bleed - p.bleed)[0]; }
  tend(w, need, dur, bar, end, key = 'bandage') { const { a } = this, { sim } = a; this.work(bar, dur, () => { if (!sim.has(need) || !sim.s.wounds.includes(w)) return; end(); w.q = max(w.q || 0, Math.round(sim.skill('aid') * 100) / 100); a.snd.play('done', .6); }, key, { skill: 'aid' }); }

  // ---------- weapons ----------
  // the ways this one can be put right: { n, act, sub, no }
  mends(i, from) {
    const { sim, toast } = this.a, L = [], n = low(i.k), up = (d, m) => { i.e = max(i.e, min(m, i.e + d)); toast(`The ${n} is ${pc(i.e)}.`); }, add = (t, need, d, m, bar, key, use = need, x = {}) => L.push({ n: t, act: () => this.work(bar, 5, () => { if (!sim.has(need)) return; sim.take(use); x.end?.(); up(d, m); }, key), sub: x.sub ?? listed(need), no: i.e >= m - .005 ? 'Nothing to gain' : sim.has(need) ? '' : `Needs ${listed(need)}` });
    if (WEAPONS[i.k].edge) { from !== 'stone' && (sim.n('sand') || !sim.n('stone')) ? add('Sharpen it', { sand: 1 }, .28, .97, `Sharpening the ${n}`, 'whet') : add('Sharpen it on a stone', { stone: 1 }, .12, .75, `Sharpening the ${n}`, 'whet', {}, { sub: 'The stone keeps' }); }
    if (WEAPONS[i.k].bow) { i.k === 'sling' ? add('Put new bands on', { rubber: 1 }, .45, .95, 'Tying new bands on', 'sew') : add('Put a new string on', { string: 1 }, .35, .92, `Stringing the ${n}`, 'sew'); return L; } if (WEAPONS[i.k].crude) add('Wind wire round the breech', { wire: 1 }, .30, .85, 'Winding wire round it', 'whet'); if (WEAPONS[i.k].grip) add('Tape the handle', { tape: 1 }, .18, .85, 'Taping the handle', 'bandage'); if (i.k === 'bat') add('Put new nails in', { nails: 4 }, .25, .95, 'Driving nails', 'search');
    if (WEAPONS[i.k].gun) { const oil = sim.n('lube') ? 'lube' : 'oil'; add('Clean and oil it', { rag: 1, [oil]: 1 }, .30, .97, `Cleaning the ${n}`, 'whet', { rag: 1 }, { sub: '1 rag, and a little oil', end: () => sim.keep('drag', 1) }); add('Go through it with the cleaning kit', { gunkit: 1 }, 1, 1, `Stripping and cleaning the ${n}`, 'whet', {}, { sub: 'As good as new. The kit keeps' }); } return L;
  }
  arm(at, id, add) {
    const { a } = this, { sim, me, loot, arms } = a, him = at === 'him', b = loot.box, q = +id.slice(1), i = him ? sim.s.slots[q] : b?.w[q]; if (!i) return ['', '']; const W = WEAPONS[i.k], there = this.there(b); if (!W) { add('Take it', () => loot.take(id)); return [LUGS[i.k].n, a.carry.full(i) || (LUGS[i.k].two ? 'Carried in both arms' : 'Carried in one hand')]; }
    if (him) {
      const on = me.weapon && sim.s.at === q; if (a.panel !== 'loot') { add(on ? 'Put it away' : 'Take it in hand', () => arms.act('hand', q)); add(q < 2 ? 'Other shoulder' : 'Other side', () => arms.act('other', q)); } if (i.m > 0) add('Unload it', () => this.work('Unloading', 1.2, () => { if (!i.m) return; const m = i.m, k = i.amm || W.ammo; i.m = 0; sim.put(k, m); a.snd.play('rack'); a.toast(`${cap(listed({ [k]: m }))} out of the ${low(i.k)}.`); }, 'rip', { hush: 1 }), { sub: listed({ [i.amm || W.ammo]: i.m }) });
      for (const m of this.mends(i)) add(m.n, m.act, m); add(there, () => loot.put(id));
    } else add('Take it', () => loot.take(id)); return [W.name, `${W.left ? `Hits for up to ${W.dmg}` : W.gun ? `${i.m} of ${W.mag} loaded, hits for ${W.dmg}` : `Hits for ${W.dmg}`}, ${W.long || W.both ? 'two hands' : 'one hand'}, ${pc(i.e)}`];
  }
  there(b, one) { return b?.key === 'ground' ? one ? 'Put one down' : 'Put it down' : b?.key === 'store' ? one ? 'Put one on the shelf' : 'Put it on the shelf' : one ? 'Put one in' : 'Put it in'; }

  // ---------- the list ----------
  // at: him, or the box he has open. id: the thing, '@n' a weapon on him, '#n' one in the box, or 'lug'
  list(at, id) {
    const { a } = this, { sim, loot, dress } = a, b = loot.box, L = [], add = (n, act, x) => { L.push({ n, act, ...x }); }, shelf = b?.key === 'store'; if (id === 'lug') { const t = sim.s.lug; if (!t) return { title: '', info: '', L }; if (b?.big) add('Put it in', () => loot.put('lug'), { no: b.big(t) ? '' : 'No room left in there' }); add('Put it down', () => { a.closePanel(); a.carry.lay(); }); return { title: LUGS[t.k].n, info: a.carry.full(t) || 'In both arms', L }; }
    if (id[0] === '@' || id[0] === '#') { const [title, info] = this.arm(at, id, add); return { title, info, L }; }
    if (isGarb(id)) { const g = at === 'box' && shelf ? 'inv' : at, o = dress.list(g, id), n = rags(id), more = { sack: 0 }; if ((at === 'him' || shelf) && n) o.L.splice(1, 0, { n: 'Tear it into rags', act: () => this.tear(id, n, 2.5), sub: `${n}${this.keen ? ' or more' : ''} clean rags` }); return o; }
    const n = (at === 'him' ? sim.s.bag : b?.i)?.[id] || 0; if (!n) return { title: ITEMS[id][0], info: 'None left', L }; if (at === 'him' || shelf) this.uses(id, add);
    else if (a.food(id)) add(id === 'mag' ? 'Take it and read' : isDrink(id) ? 'Drink it now' : 'Eat it now', () => { if (loot.take(id, 1)) this.eat(id); }, { sub: this.can(id) });
    if (at === 'box') { add(n > 1 ? 'Take one' : 'Take it', () => loot.take(id, 1)); if (n > 1) add(`Take all ${n}`, () => loot.take(id), { sub: `${(n * KG[id]).toFixed(1)} kg` }); } else { add(this.there(b, n > 1), () => loot.put(id, 1)); if (n > 1) add(b?.key === 'ground' ? `Put all ${n} down` : b?.key === 'store' ? `Put all ${n} on the shelf` : `Put all ${n} in`, () => loot.put(id)); }
    return { title: `${ITEMS[id][0]}${n > 1 ? `, ${n}` : ''}`, info: /^key\./.test(id) ? 'Starts her, and shows where she stands on the map' : /^cast\./.test(id) ? 'With a piece of scrap, a workbench turns it into a key' : mealNote(id) && `${mealNote(id)}. ${this.taste(id)}` || WHAT[id] || this.taste(id) || (ITEMS[id][1] === 'part' ? 'A part for the motorcycles' : ''), L };
  }
  menu(at, id, x, y) { this.a.loot.sel = null; this.a.choose.popup(() => this.list(at, id), x, y); }
  can(k) { return TINS[k] ? this.opener ? `Opens with the ${this.opener}` : 'Nothing to open it with. Bashed open, half is lost. Heard 9 m off' : ''; }
  // what it does for him, in words
  taste(k) { const E = this.a.food(k)?.[1]; if (!E) return ''; const { hunger: h = 0, thirst: t = 0, sad = 0, tired = 0, stress = 0 } = E; return cap([h < -.4 ? 'a whole meal' : h < -.24 ? 'filling' : h < -.14 ? 'a decent bite' : h < 0 ? 'a mouthful' : '', t < -.35 ? 'quenches his thirst' : t < -.05 ? 'wets his mouth' : t > 0 ? 'leaves him thirsty' : '', sad < -.07 ? 'cheers him up' : '', tired < -.05 ? 'wakes him up' : tired > .04 ? 'makes him drowsy' : '', stress < -.2 ? 'steadies his nerves' : ''].filter(Boolean).join(', ')); }
  uses(id, add) {
    const { a } = this, { sim, fight, carry, me } = a, s = sim.s, n = sim.n(id), need = c => sim.has(c) ? '' : `Needs ${listed(c)}`, W = this.water(), type = ITEMS[id][1];
    if (a.food(id)) add(id === 'mag' ? 'Read it' : isDrink(id) ? 'Drink it' : 'Eat it', () => this.eat(id), { sub: this.can(id) });
    const open = this.sore(w => !w.clean), bare = this.sore(w => !w.on), old = this.sore(w => w.on && (w.poor || w.old > 18)), deep = this.sore(w => w.k !== 'scratch' && !w.st);
    if (id === 'raki' && open) add(`Clean the ${open.at} with it`, () => this.tend(open, { raki: 1 }, 3, 'Pouring rakı over it', () => { sim.take({ raki: 1 }); sim.left('raki'); open.clean = 1; open.germs = max(0, open.germs - .25); sim.add('pain', .14); a.snd.play('oof', .6); }), { sub: 'Burns, but it works. All of it goes' });
    if (/^(wbot|gbot|wjar|beer)$/.test(id)) { if (!LUGS[s.lug?.k]?.wet && id !== 'beer' && sim.n('drag')) add('Wash the dirty rags with it', () => this.wash()); add('Pour it away', () => this.work('Pouring it out', 1.1, () => { if (!sim.n(id)) return; sim.take({ [id]: 1 }); sim.left(id); a.snd.play('slosh', .6); }, 'rip', { hush: 1 }), { sub: 'Leaves the empty' }); }
    if (FILL[id]) { const no = !W ? 'No tap, barrel or fountain close by' : W.left < 1 ? `${cap(W.n)} is empty` : ''; add('Fill it with water', () => this.fill(id, 1), { sub: W ? `From ${W.n}` : '', no }); if (n > 1) add(`Fill all ${n}`, () => this.fill(id), { no }); }
    if (id === 'ebot') { const can = s.lug?.k === 'jerry' ? s.lug : carry.can(me.p.x, me.p.z, 2.6); add('Fill it with petrol', () => this.work('Pouring petrol into the bottle', 2.4, () => { if (!sim.n('ebot') || can.l < .7) return; can.l -= .7; sim.take({ ebot: 1 }); sim.keep('fuel', 1); }, 'search', { hush: 1, tick: () => { } }), { sub: can ? `${can.l.toFixed(1)} L in the can` : '', no: !can ? 'No jerrycan close by' : can.l < .7 ? 'The can is empty' : '' }); }
    if (id === 'fuel') { const can = s.lug?.k === 'jerry' ? s.lug : carry.can(me.p.x, me.p.z, 2.6); add('Stuff a rag in the neck', () => this.turn('Making a petrol bomb', 2.2, { fuel: 1, rag: 1 }, { bomb: 1 }, 'One petrol bomb. G brings it to hand.'), { sub: 'Makes a petrol bomb. 1 clean rag', no: need({ rag: 1 }) }); if (can) add('Pour it back in the can', () => this.work('Pouring it back', 1.8, () => { if (!sim.n('fuel')) return; can.l = min(LUGS.jerry.max, can.l + .7); sim.take({ fuel: 1 }); sim.left('gbot'); }, 'search', { hush: 1 })); }
    if (id === 'tin') add('Cut three open for scrap', () => this.turn('Cutting cans flat', 4, { tin: 3 }, { scrap: 1 }, 'One piece of scrap.', 'search'), { sub: this.cutter ? `With the ${this.cutter}` : '', no: n < 3 ? 'Needs three' : this.cutter ? '' : 'Needs a knife or scissors' });
    if (id === 'curtain' || id === 'linen') {
      const col = id === 'curtain' ? 'Oxblood' : 'Bone', k = id === 'curtain' ? 4 : 5, two = n > 1 ? { [id]: 2 } : { curtain: 1, linen: 1 }; add('Make a bag of it', () => this.bag('sack', col, { [id]: 1 }), { sub: 'Knotted by hand. Carries 5 kg more' }); add('Sew a proper bag', () => this.bag('sewn', id === 'curtain' ? 'Oxblood' : 'Stone', two), { sub: 'Two cloths. Carries 7 kg more', no: n < 2 && !sim.has(two) ? 'Needs two cloths' : sim.n('needle') ? '' : 'Needs a needle and thread' });
      add('Tear it into rags', () => this.tear(id, k, 4), { sub: `${k}${this.keen ? ' or more' : ''} clean rags` });
    }
    if (id === 'rag') { add('Roll a bandage', () => this.turn('Rolling a bandage', 2.6, { rag: 2 }, { bandage: 1 }, 'One bandage.', 'bandage'), { sub: '2 clean rags', no: need({ rag: 2 }) }); if (s.wet > .15) add('Dry himself with it', () => this.turn('Drying off', 3, { rag: 1 }, { drag: 1 }, '', 'bandage', { tick: u => { if (u > .95) s.wet = max(0, s.wet - .02); } }), { sub: 'It comes away dirty' }); }
    if ((id === 'rag' || id === 'drag') && bare) add(`Tie it round the ${bare.at}`, () => this.tend(bare, { [id]: 1 }, 2.4, `Tying up the ${bare.at}`, () => { sim.take({ [id]: 1 }); bare.on = 1; bare.bleed = 0; bare.poor = 1; if (id === 'drag') bare.germs = min(1, bare.germs + .12); }), { sub: id === 'drag' ? 'Stops the blood. It may fester' : 'Stops the blood, but it is no bandage' });
    if (id === 'drag') { const own = ['wbot', 'gbot', 'wjar'].some(k => sim.n(k)); add(n > 1 ? `Wash them` : 'Wash it', () => this.wash(), { sub: W?.left ? `In water from ${W.n}` : own ? 'With a bottle of his water' : '', no: W?.left || own ? '' : 'Needs water' }); }
    if (id === 'bandage') { add(bare ? `Bandage the ${bare.at}` : old ? `Change the one on the ${old.at}` : 'Bandage a wound', () => { if (a.panel === 'loot') a.closePanel(); fight.treat('bandage', bare || old); }, { no: bare || old ? '' : 'Nothing to bandage' }); }
    if (id === 'disinfect') add(open ? `Clean the ${open.at}` : 'Clean a wound', () => { if (a.panel === 'loot') a.closePanel(); fight.treat('disinfect', open); }, { no: open ? '' : 'No wound to clean' }); if (id === 'pills' || id === 'asp') add('Take one', () => { if (a.panel === 'loot') a.closePanel(); fight.treat(id); }, { no: id === 'asp' ? s.needs.pain > .05 ? '' : 'Nothing hurts' : sim.sick > .1 || s.wounds.length ? '' : 'He is not ill' });
    if (id === 'needle') add(deep ? `Stitch the ${deep.at}` : 'Stitch a wound', () => this.tend(deep, { needle: 1 }, 6, `Stitching the ${deep.at}`, () => { deep.st = 1; deep.bleed = 0; if (!deep.clean) deep.germs = min(1, deep.germs + .05); sim.add('pain', .2); sim.add('stress', .06); a.snd.play('oof', .5); }, 'sew'), { sub: 'Hurts. It heals half as fast again', no: deep ? '' : 'Nothing deep enough' });
    if (id === 'scissors') { const l = a.look(); add('Trim his beard', () => this.work('Trimming', 5, () => { a.restyle({ beard: 'stubble' }); sim.add('sad', -.05); a.snd.play('done', .5); }, 'rip', { hush: 1 }), { no: /none|stubble/.test(l.beard) ? 'Nothing to trim' : '' }); add('Cut his hair short', () => this.work('Cutting his hair', 7, () => { a.restyle({ hair: 'crop' }); sim.add('sad', -.04); }, 'rip', { hush: 1 }), { no: /crop|buzz|bald/.test(l.hair) ? 'It is short' : '' }); }
    if (id === 'potato') add('Cut it up for planting', () => this.turn('Cutting it up', 2, { potato: 1 }, { seed: 2 }, 'Two seed potatoes.', 'rip', { hush: 1 }), { sub: '2 seed potatoes', no: sim.can('cut') || sim.home ? '' : 'Needs a knife' });
    const M = { string: 'Put a new', rubber: 'Put new', wire: 'Wind', sand: 'Sharpen', stone: 'Sharpen', tape: 'Tape', nails: 'Put new', lube: 'Clean', oil: 'Clean', gunkit: 'Go' }[id]; if (M) for (const i of s.slots) if (i) for (const m of this.mends(i, id)) if (m.n.startsWith(M)) add(`${m.n.replace(/ it\b| the handle/, t => t === ' it' ? ` the ${low(i.k)}` : ` the handle of the ${low(i.k)}`)}${/^Put/.test(m.n) ? ` the ${low(i.k)}` : ''}`, m.act, { sub: m.sub, no: m.no });
    for (const r of [...(/^(key|cast)\./.test(id) ? a.keys_.recipes() : []), ...RECIPES]) if (r.need[id] && !(r.id === 'bomb' && id === 'fuel') && r.id !== 'bandage') add(`Make: ${r.name.toLowerCase()}`, () => { if (a.panel === 'loot') a.closePanel(); a.closePanel(); a.craft(r); }, { sub: listed(r.need), no: a.bench.no(r) });
    if (id === 'foul') add('Sand the soot off', () => this.turn('Sanding the plugs clean', 4, { foul: 2, sand: 1 }, { plug: 2 }, 'Two clean plugs. They will spark.', 'search'), { sub: '2 plugs, 1 sandpaper', no: need({ foul: 2, sand: 1 }) }); if (id === 'mflat') add('Top up the cells', () => this.turn('Topping up the cells', 6, { mflat: 1, acid: 1 }, { mbatt: 1 }, 'It holds a charge again.', 'search'), { sub: '1 battery acid', no: need({ acid: 1 }) });
    if (a.toss?.can(id)) add('Throw it', () => { a.closePanel(); a.toss.ready(id); }, { sub: a.toss.say(id) });
  }

  // ---------- furniture ----------
  // still full, or something he needs there
  bare(s, f) { const { a } = this, b = a.sim.s.box[boxOf(s, f)], o = a.shops.offer(s, f); return b ? a.loot.bare(b) : !(o?.id === 'shelf' && !o.late); }
  choices(s, f, add) {
    this.a.renew.choice(s, f, add);
    const { a } = this, { sim } = a, Y = yieldOf(f), T = aisle(f).t, own = a.rooms.at(s), sheets = SHEETS[T]; if (sheets && !own['y' + mark(s, f)]) add('Take the bed sheets off', () => this.at(s, f, 'Stripping the bed', 3, () => { a.rooms.of(s)['y' + mark(s, f)] = 1; this.came(s); sim.give({ linen: sheets, feather: sheets * 5 }); a.toast(`${sheets > 1 ? 'Two sheets' : 'One sheet'}, and feathers out of the pillow.`); }, 'drape'), { sub: 'Cloth for a bag, for rags, or for a window' });
    if (Y) { a.joiner.choice(s, f, Y, add); const k = ['crowbar', 'sledge', 'hammer', 'axe', 'hatchet'].map(k => sim.worn(k)).find(Boolean), t = { crowbar: 7, sledge: 5 }[k?.k] || 9; add('Break it up', () => this.at(s, f, `Breaking the ${aisle(f).n} up`, t, () => { this.gone(s, f); sim.give(Y); a.fight.wear(.006, k.k); a.snd.play('crash', .45); a.horde.noise(a.me.p.x, a.me.p.z, 14, .3, 'crash'); a.toast(`${cap(listed(Y))}.${a.arms.left()}`); }, 'pry'), { sub: `${cap(listed(Y))}. Quicker, but heard 14 m off`, no: !this.bare(s, f) ? 'Empty it first' : k ? '' : 'Needs a crowbar, a hammer or an axe' }); }
  }
  // that piece is no more
  gone(s, f) { const { a } = this; a.rooms.of(s)['x' + mark(s, f)] = 1; delete a.sim.s.box[boxOf(s, f)]; this.came(s); }
  at(s, f, bar, dur, end, key) { const { a } = this, F = a.rooms.frame(s, f), w = F.at(0, 0), p = a.rooms.by(s, ...F.at(0, f.d / 2 + .3)) || [a.me.p.x, a.me.p.z]; this.work(bar, dur, () => { if (s.fit.some(q => q.i === f.i)) end(); }, key, { skill: /apart$| up$/.test(bar) ? 'build' : null, st: [...p, atan2(w[0] - p[0], w[1] - p[1])] }); }
  // furniture that is gone or stripped, in this building: when it is laid out, and whenever that changes here or in a friend's game
  fit(s) { const o = this.a.sim.s.room?.[s.id]; if (!s.fit) return 0; const all = s.all ??= s.fit; let d = 0; if (o) for (const f of all) { const b = o['y' + mark(s, f)] ? 1 : 0; if ((f.strip || 0) !== b) { f.strip = b; d = 1; } } const N = this.a.renew, mv = N?.shift(s, all); N?.sync(s); const L = o ? all.filter(f => !o['x' + mark(s, f)]) : all; if (L.length !== s.fit.length || mv) { s.fit = [...L]; d = 1; } return d; }
  came(s) { if (s.fit && this.fit(s)) { this.a.shops.redraw(s); this.a.reach.t = 0; } }
}
