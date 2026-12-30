// Cooking: what there is to cook with, what stands in for a thing he has not got, the kitchen screen, and the fire under it. The dishes are in meals.js.
// Nothing here ever stops him for good: a pan can be a pot, a sheet of metal or the bare hob, a pot can be an empty can, a knife his hands. It takes longer and turns out worse.
import { DISH, plate, rewarm, eaten, STATE } from './meals.js';
import { ITEMS, WEAPONS, TINS, listed } from './sim.js';
import { boxOf, root } from './inside.js';
import { stock } from './goods.js';
import { facility } from './rooms.js';
import { picture } from './wares.js';
const { min, max, hypot, floor, round } = Math, cap = s => s.replace(/^./, c => c.toUpperCase()), SELF = ['wbot', 'gbot', 'wjar'];
export class Kitchen {
  constructor(a) { this.a = a; this.at = null; }
  // ---------- what he has to do it with: { n, k: its picture, v: how fast, q: how much worse it turns out } ----------
  weapon(k) { const { a } = this, { sim } = a, s = sim.s, t = a.shops.in; return !!(sim.worn(k) || sim.home && s.rack.some(i => i.k === k) || t && t.fit.some(f => s.box[boxOf(t, f)]?.w.some(i => i.k === k))); }
  // a pot: on him, in a cupboard he has opened here, or the one standing on the stove
  get crock() { const { a } = this, { sim } = a, t = a.shops.in; return !!(sim.n('pot') || t && t.fit.some(f => { const b = sim.s.box[boxOf(t, f)]; return b ? b.i.pot > 0 : facility(f) === 'kitchen' && !a.shops.took(t, f) && stock(t, f).pot > 0; })); }
  pan(open) { const { sim } = this.a, L = [[this.weapon('skillet'), 'frying pan', 'skillet', 1, 0], [this.crock, 'cooking pot', 'pot', .8, -.08], [sim.n('sheet'), 'piece of sheet metal', 'sheet', .6, -.22], [open && sim.n('stick'), 'stick over the flames', 'stick', .6, -.20], [sim.n('tin'), 'flattened can', 'tin', .5, -.28], [1, open ? 'embers' : 'bare hob', '', .4, -.36]].find(q => q[0]); return { n: L[1], k: L[2], v: L[3], q: L[4] }; }
  pot(D) { const { sim } = this.a, L = [[this.crock, 'cooking pot', 'pot', 1, 0], [D?.own, 'can it came in', 'tin', .8, -.06], [this.weapon('skillet'), 'frying pan', 'skillet', .7, -.10], [sim.n('tin'), 'empty can', 'tin', .5, -.22]].find(q => q[0]); return L ? { n: L[1], k: L[2], v: L[3], q: L[4] } : null; }
  knife() { const { a } = this, { sim } = a, h = sim.can('cut'), box = ['knife', 'chef', 'hknife', 'cleaver'].find(k => this.weapon(k)); return h ? { n: WEAPONS[h.k].name.toLowerCase(), k: h.k, v: 1, q: 0 } : box ? { n: WEAPONS[box].name.toLowerCase(), k: box, v: 1, q: 0 } : sim.n('scissors') ? { n: 'scissors', k: 'scissors', v: .85, q: -.05 } : { n: 'bare hands', k: '', v: .7, q: -.14 }; }
  // ---------- something to make a flame with ----------
  flame() { const { sim } = this.a; return sim.n('lighter') ? { n: 'a lighter', t: 0 } : sim.n('stone') && (sim.can('cut') || sim.can('chop')) ? { n: 'a stone and a blade', t: 5 } : { n: 'two pieces of wood', t: 11 }; }
  // ---------- where it is cooked ----------
  // on a stove in a building
  hob(s, f, soba) {
    const { a } = this, R = a.rooms; return { n: soba ? 'Wood stove' : 'Kitchen', open: 0, here: () => a.shops.in === s, go: then => a.go(R.face(s, f), then), heat: () => soba ? R.fire(s) > 0 ? '' : 'The fire is out' : R.gas(s) > 0 ? '' : R.at(root(s)).g === -1 ? 'No gas bottle' : 'No gas left', say: () => soba ? 'The stove is burning' : (g => g ? `Gas for ${g} meal${g > 1 ? 's' : ''}` : R.at(root(s)).g === -1 ? 'No gas bottle' : 'The gas bottle is empty')(R.gas(s)), spend: () => { if (!soba) R.of(root(s)).g = R.gas(s) - 1; }, tap: () => R.water(s), draw: n => { R.of(root(s)).w = R.water(s) - n; } };
  }
  // over a burning barrel
  barrel(p) { const { a } = this; return { n: 'Over the fire', open: 1, here: () => hypot(p.x - a.me.p.x, p.z - a.me.p.z) < 4 && a.base.list.includes(p), go: then => a.go(a.base.standBy(p, a.me.p), then), heat: () => p.fuel > 0 ? '' : 'The fire is out', say: () => `Burning, ${Math.ceil(p.fuel || 0)} h left`, spend: () => { }, tap: () => 0, draw: () => { } }; }
  // water: from the tap, from whatever stands close by, or out of his own bottles
  wet() {
    const { a, at } = this, { sim } = a, t = at.tap(), W = t ? null : a.uses.water(), near = W && !/tap/.test(W.n) ? W : null, own = SELF.reduce((n, k) => n + sim.n(k), 0), left = max(0, floor(t)) + (near ? floor(near.left) : 0) + own; return { left, n: t ? 'in the tank' : near ? `in ${near.n}` : own ? 'in his bottles' : '', use: n => { let m = min(n, max(0, floor(t))); if (m) at.draw(m); n -= m; if (n && near) { m = min(n, floor(near.left)); near.use(m); n -= m; } for (const k of SELF) while (n > 0 && sim.n(k)) { sim.take({ [k]: 1 }); sim.left(k); n--; } } };
  }
  // ---------- one dish ----------
  // with: what he would do it with here
  how(D) { const { at } = this, v = D.by === 'pot' ? this.pot(D) : this.pan(at.open), c = D.cut ? this.knife() : null; return { v, c }; }
  no(d) { const { a, at } = this, { sim } = a, D = DISH[d], W = this.wet(); return at.heat() || (sim.has(D.use) ? '' : `Needs ${listed(Object.fromEntries(Object.entries(D.use).filter(([k, n]) => sim.n(k) < n)))}`) || (this.how(D).v ? '' : 'Needs a pot, a pan or an empty can') || (W.left < (D.w || 0) ? `Needs ${D.w} cup${D.w > 1 ? 's' : ''} of water` : '') || (Object.keys(D.use).some(k => TINS[k]) && !a.uses.opener ? 'Nothing to open the can with' : ''); }
  time(D) { const { v, c } = this.how(D), { sim } = this.a; return (D.t / (v?.v || 1) + (c ? 1.6 / c.v : 0)) / sim.rate('cook'); }
  good(D) { const { v, c } = this.how(D); return max(.05, min(.99, .56 + .42 * this.a.sim.skill('cook') + (v?.q || 0) + (c?.q || 0))); }
  start(d, eat) {
    const { a, at } = this, { sim } = a, D = DISH[d], no = this.no(d); if (no) return a.toast(`${no}.`, 1); a.closePanel(); if (a.carry.two) a.carry.drop();
    at.go(() => a.perform(D.by === 'pot' ? 'boil' : 'cook', { dur: this.time(D), skill: 'cook', kind: 'work', bar: D.do, end: () => {
      a.free(); this.at = at; if (!at.here()) return; if (this.no(d)) return a.toast(`${this.no(d)}.`, 1); const q = this.good(D), W = this.wet(); sim.take(D.use); if (D.use.frying && Math.random() < .65) sim.keep('frying', 1); at.spend(); if (D.w) W.use(D.w); if (D.back) sim.keep(D.back, 1); const k = plate(d, q), n = D.p || 1; sim.keep(k, n); sim.did('cook', 2); a.snd.play('done', .6); if (eat) { a.draw(); a.save(); return a.consume(k); } a.toast(`${cap(D.n.toLowerCase())}${n > 1 ? ` for ${n}` : ''}, in his bag. Best while it is hot.`); a.draw(); a.save();
    } }));
  }
  cold() { const { sim } = this.a; return Object.keys(sim.s.bag).filter(k => { const m = eaten(k); return m && /cold|warm/.test(m.st); }); }
  // everything that has gone cold, in one go
  warm() {
    const { a, at } = this, { sim } = a, L = this.cold(), no = at.heat(); if (!L.length) return; if (no) return a.toast(`${no}.`, 1); a.closePanel(); if (a.carry.two) a.carry.drop();
    at.go(() => a.perform('boil', { dur: 3.4 / (this.pot({ own: 1 }).v) / sim.rate('cook'), skill: 'cook', kind: 'work', bar: 'Warming it up', end: () => { a.free(); if (!at.here() || at.heat()) return; at.spend(); for (const k of L) { const n = sim.s.bag[k] || 0; if (!n) continue; delete sim.s.bag[k]; const w = rewarm(k); sim.s.bag[w] = (sim.s.bag[w] || 0) + n; } a.toast('Hot again.'); a.draw(); a.save(); } }));
  }
  open(at) { this.at = at; const { a } = this; at.go(() => { a.free(); a.open('cook'); }); }
  // what a right click on a stove or a fire adds to its list
  choices(at, add) {
    this.at = at; const { a } = this, { sim } = a, no = at.heat(), can = Object.keys(DISH).filter(d => !this.no(d)).sort((p, q) => DISH[p].e.hunger - DISH[q].e.hunger || 0); add('Cook', () => this.open(at), { sub: can.length ? `${can.length} thing${can.length > 1 ? 's' : ''} he can make now` : no ? '' : 'Nothing he can make with what he has', no }); for (const d of can.slice(0, 2)) add(`${DISH[d].drink ? 'Make' : 'Cook'}: ${DISH[d].n.toLowerCase()}`, () => { this.at = at; this.start(d); }, { sub: `${cap(listed(DISH[d].use))}${DISH[d].p > 1 ? `. Enough for ${DISH[d].p}` : ''}` }); if (this.cold().length) add('Warm up what he has', () => { this.at = at; this.warm(); }, { no });
  }
  // ---------- the screen ----------
  img(k) { const { a } = this; return k ? WEAPONS[k] ? a.arms.img(k) : `<img src="${picture(a.gfx.r, k)}" alt="" draggable="false">` : '<i></i>'; }
  page() {
    const { a, at } = this, { sim } = a; if (!at) return ''; const W = this.wet(), hot = at.heat(), tool = (t, q, none) => `<div class="${q ? q.q < 0 ? 'poor' : 'ok' : 'none'}">${q ? this.img(q.k) : '<i></i>'}<b>${t}</b><small>${q ? q.q < 0 ? `${cap(q.n)}. Slower, and worse` : cap(q.n) : none}</small></div>`;
    const L = Object.keys(DISH).map(d => { const D = DISH[d], miss = Object.entries(D.use).filter(([k, n]) => sim.n(k) < n).length; return { d, D, no: this.no(d), miss, h: Object.keys(D.use).length - miss }; }).sort((p, q) => !!p.no - !!q.no || (p.no ? q.h - p.h || p.miss - q.miss : 0)), row = ({ d, D, no }) => { const { v, c } = this.how(D), T = a.uses.taste(plate(d, this.good(D))); return `<div class="row dish${no ? ' off' : ''}">${this.img('meal.' + d)}<b>${D.n}${D.p > 1 ? ` <span>for ${D.p}</span>` : ''}</b><small>${T}</small><small class="need">${Object.entries(D.use).map(([k, n]) => `<span class="${sim.n(k) < n ? 'no' : ''}">${n > 1 ? n + ' × ' : ''}${ITEMS[k][0]}</span>`).join('')}${D.w ? `<span class="${W.left < D.w ? 'no' : ''}">${D.w} cup${D.w > 1 ? 's' : ''} of water</span>` : ''}</small>${no ? `<small class="no">${no}</small>` : `<small>${v ? `${D.by === 'pot' ? 'In' : 'On'} the ${v.n}`.replace('On the frying', 'In the frying').replace('On the cooking', 'In the cooking').replace('On the embers', 'In the embers') : ''}${c ? `, cut up with ${/hands|scissors/.test(c.n) ? c.n : 'the ' + c.n}` : ''}. ${round(this.time(D))} s</small>`}<div class="go2"><button data-a="cookit" data-v="${d}" ${no ? 'disabled' : ''}>${D.drink ? 'Make' : 'Cook'}</button><button data-a="cookeat" data-v="${d}" ${no ? 'disabled' : ''}>${D.drink ? 'And drink' : 'And eat'}</button></div></div>`; };
    const can = L.filter(q => !q.no), not = L.filter(q => q.no), cold = this.cold(); return `<div class="body cook"><p class="stock"><b class="${hot ? 'no' : ''}">${at.say()}</b> <b class="${W.left ? '' : 'no'}">${W.left ? `${W.left} cups of water ${W.n}` : 'No water'}</b></p><div class="tools3">${tool('To fry in', this.pan(at.open))}${tool('To boil in', this.pot(), 'Nothing. An empty can would do')}${tool('To cut with', this.knife())}</div>${cold.length ? `<button class="big plain" data-a="rewarm" ${hot ? 'disabled' : ''}>Warm up what has gone cold</button>` : ''}<h3>He can make now</h3>${can.map(row).join('') || `<p>${hot ? `${hot}.` : 'Nothing with what he has. Look through cupboards for pasta, rice, potatoes, sucuk and bread.'}</p>`}<h3>What else he knows</h3>${not.map(row).join('')}</div>`;
  }
  click(k, v) { if (k === 'cookit') this.start(v); else if (k === 'cookeat') this.start(v, 1); else if (k === 'rewarm') this.warm(); }
  // the fire went out, or he walked off
  update() { const { a, at } = this; if (a.panel === 'cook' && at && !at.here()) a.closePanel(); }
}
export const mealNote = k => { const m = eaten(k); return m ? STATE[m.st] : ''; };
