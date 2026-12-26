// What he has on: the clothes screen, putting pieces on and taking them off, hoods up and down, caps the right way round and back to front.
import { ITEMS, KG } from './sim.js';
import { ARMOUR, PIECES, SLOT, HOODED, HOLDS, isGarb, apart, wornIn, stats } from './garb.js';
const { round, min, max } = Math, FIXED = { shirt: 1, legs: 1, shoes: 1 }, ORDER = ['hat', 'eyewear', 'mask', 'vest', 'top', 'shirt', 'gloves', 'legs', 'shoes', 'pack', 'gear', 'helmet'], low = id => PIECES[id][0].toLowerCase().replace('t-shirt', 'T-shirt'), kg = w => w < .095 ? `${round(w * 1000)} g` : `${w.toFixed(1)} kg`;
// a cap by its two ways round
const HARDHAT = h => h === 'brim' || h === 'helm' || h === 'riot';
const turned = l => l.hat === 'capback' ? 1 : 0;
export class Dress {
  constructor(a) { Object.assign(this, { a, sel: null, last: [0, ''] }); this.wire(document.getElementById('panel')); }
  get l() { return this.a.look(); }
  on(s) { return wornIn(this.l, s); }
  // everything he wears: [slot, piece]
  get worn() { return ORDER.map(s => [s, this.on(s)]); }
  // where a piece can come from: his bag, the shelves at home, or whatever box is open
  from(at) { const { sim, loot } = this.a, s = sim.s; return at === 'inv' ? s.inv : at === 'box' ? loot.box?.i : s.bag; }
  count(id) { const { sim } = this.a; return (sim.s.bag[id] || 0) + (sim.home ? sim.s.inv[id] || 0 : 0); }
  change(o) { this.a.restyle(o); const { me } = this.a; if (me.mode === 'free' && !me.act) { me.fk = o.hat || o.hood || o.eyewear || o.mask ? 'hair' : 'jacket'; me.ft = 0; } this.a.snd.play('stuff'); this.a.draw(); this.a.save(); }
  wear(at, id) {
    const { a, l } = this, { sim } = a, o = this.from(at), { s, v, c } = apart(id); if (!o?.[id]) return; const old = this.on(s), look = { [s]: v }, P = sim.s.patches ??= {}; if (c) look[s + 'Col'] = c; if (s === 'top') { if (old && l.patch !== 'none') P[old] = l.patch; look.patch = P[id] || 'none'; if (!HOODED[v]) look.hood = 'down'; }
    if (!--o[id]) delete o[id]; if (at === 'box') a.loot.took(); if (s === 'gear' && l.gear === 'all') for (const g of ['watch', 'knees', 'belt', 'tyre']) this.keep(`gear.${g}`); else if (old) this.keep(old, at === 'inv' ? 'inv' : ''); this.sel = ['worn', s]; this.change(look); a.toast(old ? `${PIECES[id][0]} on, ${low(old)} off.` : `${PIECES[id][0]} on.`);
  }
  strip(s) {
    const { a, l } = this, id = this.on(s); if (FIXED[s]) return; if (s === 'gear' && l.gear === 'all') for (const g of ['watch', 'knees', 'belt', 'tyre']) this.keep(`gear.${g}`); else if (id) { if (s === 'top' && l.patch !== 'none') (a.sim.s.patches ??= {})[id] = l.patch; this.keep(id); }
    this.sel = null; this.change({ [s]: 'none', ...(s === 'top' ? { patch: 'none', hood: 'down' } : {}) }); a.toast(`${id ? PIECES[id][0] : 'The lot'} off.`);
  }
  // off his back and into the bag, or on the ground when the bag is full
  keep(id, to) { const { sim, loot, toast } = this.a, s = sim.s; if (to === 'inv') { s.inv[id] = (s.inv[id] || 0) + 1; return; } if (sim.room(id) > 0) s.bag[id] = (s.bag[id] || 0) + 1; else { loot.heap(id, 1); toast(`No room for the ${low(id)}. It is on the ground.`, 1); } }
  drop(at, id, n = 1) { const { a } = this, o = this.from(at); if (!o?.[id]) return; if (!(o[id] -= n)) delete o[id]; a.loot.heap(id, n); this.sel = null; a.snd.play('stuff'); a.draw(); a.save(); }
  hood() { const { l, a } = this, up = l.hood !== 'up'; if (up && HARDHAT(l.hat)) return a.toast('Not over that hat. Take it off first.', 1); this.change({ hood: up ? 'up' : 'down' }); }
  cap() { const { l } = this; if (l.hat === 'capback') this.change({ hat: this.a.sim.s.angry ? 'angry' : 'cap' }); else { this.a.sim.s.angry = l.hat === 'angry' ? 1 : 0; this.change({ hat: 'capback' }); } }
  // ---------- what can be done with a piece ----------
  // at: worn, or where it lies. key: the slot when it is worn, else the piece
  list(at, key) {
    const L = [], l = this.l, add = (n, act, x) => { L.push({ n, act, ...x }); };
    if (at === 'worn') {
      const id = this.on(key), lot = key === 'gear' && l.gear === 'all'; if (!id && !lot) return { title: SLOT[key], info: 'Nothing', L }; const v = l[key];
      if (HOODED[v]) add(l.hood === 'up' ? 'Hood down' : 'Hood up', () => this.hood(), { sub: l.hood === 'up' ? '' : 'Keeps rain and wind off his head', no: l.hood !== 'up' && HARDHAT(l.hat) ? 'Not over that hat' : '' }); if (['cap', 'angry', 'capback'].includes(v)) add(turned(l) ? 'Turn it to the front' : 'Turn it backwards', () => this.cap());
      if (id && v === 'roll' && key === 'pack') add('Lay it out and sleep on it', () => this.a.joiner.layOut(id, 'worn'), { sub: 'Anywhere he likes' });
      add('Take it off', () => this.strip(key), { sub: FIXED[key] ? '' : 'Goes into his bag', no: FIXED[key] ? 'Put another one on instead' : '' }); return { title: lot ? 'Watch, pads, belt and tyre' : PIECES[id][0], info: this.word(id), L };
    }
    const { s } = apart(key), old = this.on(s), n = this.from(at)?.[key] || 0, bed = key.startsWith('pack.roll'); if (bed) add('Lay it out to sleep on', () => this.a.joiner.layOut(key, at === 'him' ? 'bag' : at)); add(bed ? 'Tie it on his back' : 'Wear it', () => this.wear(at, key), { sub: old ? `The ${low(old)} comes off` : '' }); if (at === 'box') add('Take it', () => this.a.loot.take(key, 1)); else if (this.a.panel === 'loot' && at === 'him') add('Put it in', () => this.a.loot.put(key, 1)); else add('Put it down', () => this.drop(at === 'him' ? 'bag' : at, key), { sub: n > 1 ? `One of ${n}` : '' });
    return { title: PIECES[key][0], info: this.word(key), L };
  }
  // what it does, in a few words
  word(id) { if (!id) return ''; const { s, v } = apart(id), [w, clo, rain, wind] = stats(s, v), T = clo > 1.4 ? 'Very warm' : clo > .8 ? 'Warm' : clo > .35 ? 'Fairly warm' : clo > .12 ? 'Light' : '', R = rain > .7 ? 'keeps rain out' : rain > .35 ? 'sheds some rain' : clo > .15 ? 'soaks through' : '', W = wind > .7 && 'windproof'; return [T, R, W, s === 'pack' && (v === 'roll' ? 'something to sleep on' : `carries ${HOLDS[v]} kg more`), (ARMOUR[s]?.[v] || 0) > .3 && 'stops most bites where it covers him', kg(w)].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase()); }
  menu(at, key, x, y) { if (at === 'worn' && !this.list(at, key).L.length) return; this.sel = [at, key]; this.a.choose.popup(() => this.list(at, key), x, y); }
  // ---------- the window ----------
  cell(at, key, id, n = 1) { const on = this.sel?.[0] === at && this.sel[1] === key, l = this.l, note = at !== 'worn' ? '' : key === 'top' && l.hood === 'up' ? '<b>Hood up</b>' : key === 'hat' && turned(l) ? '<b>Back</b>' : ''; return `<button class="cell${on ? ' on' : ''}" data-w="${at}" data-i="${key}" aria-label="${at === 'worn' ? SLOT[key] + ': ' : ''}${PIECES[id][0]}" aria-pressed="${on}"><img src="${this.a.loot.pic(id)}" alt="" draggable="false">${n > 1 ? `<b>${n}</b>` : note}<span>${PIECES[id][0]}</span></button>`; }
  page() {
    const { a, sel } = this, { sim } = a, s = sim.s, L = o => Object.keys(o).filter(k => isGarb(k) && o[k] > 0).sort((p, q) => ORDER.indexOf(apart(p).s) - ORDER.indexOf(apart(q).s) || p.localeCompare(q)), bag = L(s.bag), inv = sim.home ? L(s.inv) : [], free = this.worn.filter(([, id]) => !id).map(([k]) => SLOT[k].toLowerCase()).filter(k => k !== 'extras' || this.l.gear === 'none');
    const left = `<section class="pane"><h3>Wearing</h3>${a.weather?.card?.() || ''}<div class="grid" data-s="worn">${this.worn.map(([k, id]) => id ? this.cell('worn', k, id) : k === 'gear' && this.l.gear === 'all' ? this.cell('worn', k, 'gear.belt') : '').join('')}</div>${free.length ? `<p class="bare">Nothing on: ${free.join(', ')}.</p>` : ''}</section>`;
    const right = `<section class="pane"><h3>In his bag</h3><div class="grid" data-s="wbag">${bag.map(k => this.cell('bag', k, k, s.bag[k])).join('') || '<p>No spare clothes. Look in wardrobes, chests of drawers and shoe racks.</p>'}</div>${inv.length ? `<h3>On the shelves</h3><div class="grid" data-s="winv">${inv.map(k => this.cell('inv', k, k, s.inv[k])).join('')}</div>` : ''}</section>`;
    const q = sel && this.list(...sel), note = q?.L.length ? `<div><b>${q.title}</b><small>${q.info}</small></div>${q.L.map((o, i) => `<button data-a="dress" data-v="${i}" ${o.no ? 'disabled' : ''} class="${i ? '' : 'go'}">${o.n}</button>`).join('')}` : `<p>${a.coarse ? 'Tap a piece to see what he can do with it.' : 'Right click a piece for what he can do with it. A double click puts it on or takes it off.'}</p>`;
    return `<div class="body two dress">${left}${right}</div><div class="note">${note}</div>`;
  }
  // the same, one under the other, for the character screen where he stands in full view
  mirror() { const m = /<div class="body two dress">([^]*)<\/div><div class="note">([^]*)<\/div>$/.exec(this.page()); return `<div class="note mir">${m[2]}</div><div class="two dress mir">${m[1]}</div>`; }
  act(i) { const q = this.sel && this.list(...this.sel).L[i]; if (q && !q.no) q.act(); }
  wire(P) {
    const cell = e => e.target.closest?.('.cell[data-w]'); P.addEventListener('contextmenu', e => { if (cell(e)) e.preventDefault(); }); P.addEventListener('pointerdown', e => { const { a } = this; if (a.choose.on) a.choose.close(); const c = cell(e); if (c && e.button === 2) this.menu(c.dataset.w, c.dataset.i, e.clientX, e.clientY); }, true);
    P.addEventListener('click', e => { const c = cell(e); if (!c) return; const { w: at, i } = c.dataset, k = at + i, now = e.timeStamp, twice = this.last[1] === k && now - this.last[0] < 380; this.last = twice ? [0, ''] : [now, k]; if (twice) { this.sel = null; return at === 'worn' ? FIXED[i] ? this.a.draw() : this.strip(i) : this.wear(at, i); } this.sel = this.sel?.[0] === at && this.sel[1] === i ? null : [at, i]; this.a.snd.play('ui'); this.a.draw(); P.querySelector(`.cell[data-w="${at}"][data-i="${i}"]`)?.focus({ preventScroll: true }); });
  }
}
