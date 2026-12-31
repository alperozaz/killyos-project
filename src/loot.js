// Looking into things and carrying them off: every box, boot, shelf, heap and pocket, his own bag, and the window that shows two of them side by side.
import * as THREE from 'three';
import { ITEMS, KG, WEAPONS, LUGS, SLOTS, weapon, isDrink } from './sim.js';
import { picture, ware, layout } from './wares.js';
import { PEER } from './anims.js';
import { spare, part } from './spares.js';
import { ROLLS } from './tuning.js';

const { min, hypot, abs, round, PI } = Math, ORDER = ['food', 'aid', 'tool', 'ammo', 'wear', 'part', 'raw'], kg = w => w < .095 ? `${round(w * 1000)} g` : `${w.toFixed(1)} kg`, count = i => Object.keys(i).reduce((n, k) => n + i[k], 0);
const TYPE = { food: 'Food and drink', aid: 'First aid', ammo: 'Ammunition', tool: 'Tool', part: 'Machine part', raw: 'Material', wear: 'Clothes' };
// a haul as the shops and cars hand it out, sorted into small things and things with a place of their own
export function sorted(l) {
  const i = {}, w = [], add = (k, n) => { i[k] = (i[k] || 0) + n; }; for (const k in l) { const n = l[k]; if (!(n > 0)) continue; if (k === 'kit') { add('bandage', 2 * n); add('disinfect', n); add('asp', n); } else if (k === 'jerry') w.push({ k, l: min(20, 5 * n) }); else if (WEAPONS[k]) for (let j = 0; j < n; j++) w.push(weapon(k, .55 + .45 * Math.random())); else if (LUGS[k]) for (let j = 0; j < n; j++) w.push(LUGS[k].wet ? { k, l: 0 } : k === 'gasb' ? { k, l: 4 + round(Math.random() * 8) } : spare(k)); else add(k, n); } return { i, w };
}
// a few words on what is there
const lugName = t => t.k === 'wheel' && ROLLS[t.q] ? ROLLS[t.q].n.replace(/^./, c => c.toUpperCase()) : LUGS[t.k].n;
export const told = (i, w) => { const L = [...w.map(t => (WEAPONS[t.k] || {}).name?.toLowerCase() || lugName(t).toLowerCase()), ...Object.entries(i).map(([k, n]) => (n > 1 ? n + ' × ' : '') + ITEMS[k][0].toLowerCase())]; return L.length > 5 ? L.slice(0, 4).join(', ') + ` and ${L.length - 4} more things` : L.join(', '); };
export class Loot {
  constructor(a) { Object.assign(this, { a, box: null, sel: null, one: 0, drag: null, heaps: new Map(), last: [0, ''] }); this.wire(document.getElementById('panel')); }
  get s() { return this.a.sim.s; }
  // what is in a place he has not looked into yet is decided the moment he does, and then it stays
  book(key, make) { return this.s.box[key] ??= sorted(make()); }
  // nothing left there, and nothing worth remembering
  bare(b) { return !Object.keys(b.i).length && !b.w.length; }
  // ---------- the boxes ----------
  store(food) { const s = this.s; return { key: 'store', name: food ? 'Fridge' : 'Garage shelves', i: s.inv, w: food ? [] : s.rack, only: food ? k => ITEMS[k][1] === 'food' : null, none: food ? 'Nothing left in here.' : 'The shelves are bare.' }; }
  near() { const { me } = this.a; return this.s.piles.filter(p => !p.b && !p.st && hypot(p.x - me.p.x, p.z - me.p.z) < 1.7 && abs(p.y - me.p.y) < 1.2).sort((p, q) => hypot(p.x - me.p.x, p.z - me.p.z) - hypot(q.x - me.p.x, q.z - me.p.z))[0]; }
  ground() { const p = this.near(), b = this; return { key: 'ground', name: 'On the ground', i: p ? p.o : {}, get w() { return b.a.arms.near(); }, none: 'Nothing here. Drag something across to put it down.' }; }
  // the heap at his feet, begun if there is none
  heap(k, n) { const { a } = this; let p = this.near(); if (!p) { const q = a.carry.place({ k: 'axe' }); this.s.piles.push(p = { x: +q.x.toFixed(2), y: +q.y.toFixed(2), z: +q.z.toFixed(2), o: {} }); } p.o[k] = (p.o[k] || 0) + n; if (this.box?.key === 'ground') this.box.i = p.o; p.new = 1; return p; }
  // stand there and look in. box: { key, name, i, w, empty(), shut() }
  look(box, pose = 'peer', wait = .45, from) { const { a } = this, { me } = a, grab = this.grab, key = box.key === 'ground' ? null : 'b|' + (box.hold || box.key); let shown = 0; this.grab = 0; const go = () => { this.frame(from); a.perform(pose, { ...(key && a.net.on ? { off: () => a.net.drop(key) } : 0), loop: 1, kind: 'look', tick: () => { if (shown || me.act.t < wait) return; shown = 1; this.show(box); if (grab) this.sweep(); } }); }; if (key) a.claim(key, go, 'Somebody is already going through that.'); else go(); }
  // told to take everything: no window unless something has to stay behind
  sweep() { const b = this.box, t = told({ ...b.i }, [...b.w]), n = Object.keys(b.i).length + b.w.length; this.all(); if (!t) this.a.toast(b.none || 'Nothing left in here.'); else if (!this.box) this.a.toast(`Took ${t}.`); else if (Object.keys(b.i).length + b.w.length === n && !b.w.length) this.say('He cannot carry any more.'); }
  // the view comes closer, and round to the open side when that lies behind: from is the way the opening faces
  frame(from) { const { view, eyes } = this.a; this.back = null; if (eyes.on) return; const B = this.back = { g: view.goal, h: view.hg }; view.hg = B.h1 = min(view.hg, 5); if (from !== undefined) for (const k of [0, 1, -1, 2, -2, 3, -3, 4]) { const d = B.g + k * PI / 4 - from; if (abs(Math.atan2(Math.sin(d), Math.cos(d))) < .95) { view.goal = B.g + k * PI / 4; break; } } B.g1 = view.goal; }
  unframe() { const B = this.back, { view } = this.a; this.back = null; if (!B || view.mode !== 'play') return; if (view.goal === B.g1) view.goal = B.g; if (view.hg === B.h1) view.hg = B.h; }
  // through his own eyes: down into it
  bow(dt) { const { view, eyes, me } = this.a, k = 1 - Math.exp(-dt * 6), d = me.yaw + PI - view.yaw; eyes.pitch += ((PEER.low ? -.38 : -.62) - eyes.pitch) * k; view.goal = view.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * k; }
  show(box) { this.box = box; this.sel = null; this.a.open('loot'); }
  // the window is gone
  shut() { const b = this.box, { me } = this.a; this.cancel(); this.box = null; this.sel = null; this.unframe(); if (b?.shut) b.shut(); if (me.act?.kind === 'look') this.a.halfFree(); }
  // his own bag: next to the shelves at home, and to the ground anywhere else
  bag(food) { this.sel = null; this.box = this.a.sim.home ? this.store(food) : this.ground(); }
  // ---------- moving things ----------
  say(m) { this.a.toast(m, 1); }
  took() { const b = this.box; if (b.key === 'ground') this.s.piles = this.s.piles.filter(p => p.b || Object.keys(p.o).length); else if (b.key !== 'store' && this.bare(b)) { b.empty?.(); if (!b.keep) delete this.s.box[b.key]; } b.change?.(); this.a.draw(); this.a.save(); }
  // out of the box and onto him. n: how many, all when it is left out. quiet: do not complain
  take(id, n = 1e9, quiet, mine) {
    const { a, box: b } = this, { sim, snd, arms, carry } = a, s = this.s; if (!b) return 0;
    if (id[0] === '#') {
      const t = b.w[+id.slice(1)], c = b.key === 'ground' ? 'things' : b.key === 'store' ? 'rack' : ''; if (!t) return 0; const wait = () => { if (mine || !c || !a.net.on) return 0; a.net.grab(c, t, ok => { const i = b.w.indexOf(t); if (ok && i >= 0 && this.box === b) return this.take('#' + i, 1, quiet, 1); if (!ok) this.say('Somebody else was quicker.'); a.draw(); }); return 1; }, out = () => { if (b.key === 'ground') carry.lose(t); else b.w.splice(b.w.indexOf(t), 1); }; if (LUGS[t.k]) { if (s.lug) { if (!quiet) this.say('His hand is full. Put that down first.'); return 0; } if (wait()) return 1; out(); s.lug = t; carry.took(); this.took(); return 1; }
      const free = (WEAPONS[t.k].long ? [0, 1] : [2, 3]).some(q => !s.slots[q]); if (!free && !sim.fits(t.k)) { if (!quiet) this.say(!WEAPONS[t.k].long ? 'Both sides are taken, and it is too heavy for the bag.' : `No free ${WEAPONS[t.k].long ? 'shoulder' : 'side'} for the ${WEAPONS[t.k].name.toLowerCase()}. Drag one of his weapons across first.`); return 0; } if (wait()) return 1; out(); const i = { k: t.k, e: t.e }; if (t.m !== undefined) i.m = t.m; if (t.amm) i.amm = t.amm; if (sim.hang(i) < 0) { sim.pack(i); snd.play('stuff'); } else snd.play('sling'); arms.change(); this.took(); return 1;
    }
    const have = b.i[id] || 0, m = min(n, have, sim.room(id)); if (!m) { if (have && !quiet) this.say('Too heavy. Put something down first.'); return 0; } s.bag[id] = (s.bag[id] || 0) + m; if (!(b.i[id] -= m)) delete b.i[id]; if (this.sel?.[1] === id && !b.i[id]) this.sel = null; if (!quiet) { snd.play('stuff'); if (m < min(n, have)) this.say(`He can carry ${m} of them, no more.`); } this.took(); return m;
  }
  // off him and into the box
  put(id, n = 1e9) {
    const { a, box: b } = this, { snd, arms, carry } = a, s = this.s; if (!b) return; if (id === 'lug') { const t = s.lug; if (!t) return; if (!b.big) { a.closePanel(); return carry.lay(); } if (!b.big(t)) return this.say(`No room left ${b.into} for the ${carry.name(t)}.`); s.lug = null; for (const k of ['x', 'y', 'z', 'a']) delete t[k]; b.w.push(t); this.s.box[b.key] = { i: b.i, w: b.w }; b.filled?.(); snd.play('set'); if (t.l > 1) snd.play('slosh', .6); this.sel = null; return this.took(); }
    if (id[0] === '@' || id[0] === '$') { const q = +id.slice(1), bag = id[0] === '$', t = bag ? a.sim.stash[q] : s.slots[q]; if (!t) return; const no = b.fits ? b.fits(t) : b.tight && WEAPONS[t.k].long ? `The ${WEAPONS[t.k].name.toLowerCase()} is too long for this. A wardrobe, a locker, a car boot or a rack would take it.` : ''; if (no) return this.say(no); a.sim.lose(t); if (b.key === 'ground') carry.add({ ...t }); else (b.key === 'store' ? s.rack : b.w).push(t); snd.play('sling'); arms.change(); return this.took(); }
    const m = min(n, s.bag[id] || 0); if (!m) return; const no = b.fits?.(null, id); if (no) return this.say(no); if (!(s.bag[id] -= m)) delete s.bag[id]; if (b.key === 'ground') this.heap(id, m); else b.i[id] = (b.i[id] || 0) + m; if (this.sel?.[1] === id && !s.bag[id]) this.sel = null; if (b.key !== 'ground' && b.key !== 'store' && !b.loose) { this.s.box[b.key] = { i: b.i, w: b.w }; b.filled?.(); } snd.play('stuff'); this.took();
  }
  // everything he can still carry, light things first so that one plank does not crowd out the bandages
  all() {
    const { a, box: b } = this; if (!b) return; if (!this.list(b.i, b.only).length && !b.w.length) return a.closePanel(); let got = 0; for (const [k] of this.list(b.i, b.only).sort((p, q) => KG[p[0]] - KG[q[0]])) got += this.take(k, 1e9, 1); for (let i = b.w.length; i--;) if (b.key !== 'store' && this.take('#' + i, 1, 1)) got++; if (got) a.snd.play('stuff'); if (this.bare(b)) return a.closePanel(); if (a.net.on && b.key === 'ground' && got) return; this.say(got ? 'The rest is too much for him.' : 'He cannot carry any more.');
  }
  // ---------- the window ----------
  list(o, only) { return Object.entries(o).filter(([k, n]) => n > 0 && ITEMS[k] && (!only || only(k))).sort(([p], [q]) => ORDER.indexOf(ITEMS[p][1]) - ORDER.indexOf(ITEMS[q][1]) || ITEMS[p][0].localeCompare(ITEMS[q][0])); }
  pic(k) { return picture(this.a.gfx.r, k); }
  cell(at, id, n, k = id) { const on = this.sel?.[0] === at && this.sel[1] === id; return `<button class="cell${on ? ' on' : ''}" data-c="${at}" data-i="${id}" aria-label="${ITEMS[k][0]}, ${n}, ${kg(n * KG[k])}" aria-pressed="${on}"><img src="${this.pic(k)}" alt="" draggable="false">${n > 1 ? `<b>${n}</b>` : ''}<span>${ITEMS[k][0]}</span></button>`; }
  big(at, id, t, note = '') { const on = this.sel?.[0] === at && this.sel[1] === id, n = (WEAPONS[t.k] || {}).name || lugName(t), W = WEAPONS[t.k]; return `<button class="cell big1${on ? ' on' : ''}" data-c="${at}" data-i="${id}" aria-label="${n}" aria-pressed="${on}">${this.a.arms.img(t.k)}<span>${n}${W?.gun && !W.left ? `, ${t.m} loaded` : t.l !== undefined || part(t) ? `, ${this.a.carry.full(t)}` : ''}</span>${note}</button>`; }
  page() {
    const { a, box: b } = this, { sim } = a, s = this.s, L = b ? this.list(b.i, b.only) : [], w = b ? b.w : [], H = this.list(s.bag), load = sim.load, sel = this.sel;
    const left = `<section class="pane" data-pane="box"><h3>${a.panel === 'loot' ? 'Inside' : b.name}</h3><div class="grid" data-s="box">${w.map((t, i) => this.big('box', '#' + i, t)).join('')}${L.map(([k, n]) => this.cell('box', k, n)).join('')}${L.length || w.length ? '' : `<p>${b.none || 'Nothing left in here.'}</p>`}</div>${b.wear?.() ? '<button class="big plain" data-a="rewear">Put these clothes back on</button>' : ''}${b.key === 'store' ? '' : `<button class="big" data-a="all" ${L.length || w.length ? '' : 'disabled'}>Take everything${a.coarse ? '' : ' <kbd>F</kbd>'}</button>`}</section>`;
    const right = `<section class="pane" data-pane="him"><h3>On him</h3><div class="slots">${s.slots.map((t, i) => t ? this.big('him', '@' + i, t).replace('<button', i > 1 ? `<button data-side="${i}"` : '<button') : `<div class="cell big1 free"${i > 1 ? ` data-side="${i}"` : ''}><span>${SLOTS[i][0]}</span></div>`).join('')}${s.lug ? this.big('him', 'lug', s.lug, '') : ''}</div><div class="grid" data-s="him">${sim.stash.map((t, i) => this.big('him', '$' + i, t)).join('')}${H.map(([k, n]) => this.cell('him', k, n)).join('') || sim.stash.length && ' ' || '<p>His pockets are empty.</p>'}</div><div class="load"><span>${load.toFixed(1)} of ${sim.cap} kg${load > sim.easy ? '. The weight slows him' : ''}</span><i class="${load > sim.cap * .9 ? 'low' : load > sim.easy ? 'mid' : ''}"><u style="width:${min(100, load / sim.cap * 100)}%"></u></i></div></section>`;
    return `<div class="body two">${left}${right}</div><div class="note">${sel ? this.note() : `<p>${a.coarse ? 'Drag things across, or tap one to see what he can do with it.' : 'Drag things across. A double click moves the lot. A right click shows everything he can do with a thing.'}</p>`}</div>`;
  }
  note() {
    const { a, box: b, sel: [at, id] } = this, him = at === 'him', more = `<button data-a="uses" data-k="${at}" data-v="${id}" aria-haspopup="menu">Uses</button>`, B = (v, n, t, c = '') => `<button data-a="move" data-k="${v}" data-v="${n}" class="${c}">${t}</button>`, there = b.key === 'ground' ? 'Put down' : b.key === 'store' ? 'Put on the shelf' : 'Put in'; if (/^[#@$]/.test(id) || id === 'lug') { const t = id === 'lug' ? this.s.lug : id[0] === '$' ? a.sim.stash[+id.slice(1)] : him ? this.s.slots[+id.slice(1)] : b.w[+id.slice(1)]; if (!t) return ''; const W = WEAPONS[t.k]; return `<div><b>${W ? W.name : LUGS[t.k].n}</b><small>${W ? `Hits for ${W.dmg}. ${W.long ? 'Two hands, worn at the shoulder' : W.both ? 'Two hands, worn at the side' : 'One hand, worn at the side'}. ${round(t.e * 100)}% sound` : `${LUGS[t.k].two ? 'Carried in both arms' : 'Carried in one hand'}. ${kg(LUGS[t.k].kg[0] + LUGS[t.k].kg[1] * (t.l || 0))}`}</small></div>${id === 'lug' ? '' : more}${id[0] === '@' && !W.long ? `<button data-a="slot" data-k="bag" data-v="${id.slice(1)}">Put in the bag</button>` : id[0] === '$' ? `<button data-a="slot" data-k="wear" data-v="${id.slice(1)}">Wear</button>` : ''}${B(him ? 'put' : 'take', 1, him ? id === 'lug' && !b.big ? 'Put down' : there : 'Take', 'go')}`; }
    const n = (him ? this.s.bag : b.i)[id] || 0, T = ITEMS[id]; return `<div><b>${T[0]}</b><small>${T[1] === 'wear' ? this.a.dress.word(id) : TYPE[T[1]]}. ${T[1] === 'wear' && n < 2 ? '' : n > 1 ? `${n} × ${kg(KG[id])}` : kg(KG[id])}</small></div>${him && this.a.food(id) ? `<button data-a="eat" data-v="${id}">${id === 'mag' ? 'Read' : isDrink(id) ? 'Drink' : 'Eat'}</button>` : ''}${T[1] === 'wear' ? `<button data-a="wear" data-k="${him ? 'him' : b.key === 'store' ? 'inv' : 'box'}" data-v="${id}">Wear</button>` : ''}${more}${n > 1 ? B(him ? 'put' : 'take', 1, 'Just one') : ''}${B(him ? 'put' : 'take', 1e9, him ? there : 'Take', 'go')}`;
  }
  act(k, n) { const s = this.sel; if (!s) return; k === 'take' ? this.take(s[1], n) : this.put(s[1], n); }
  // ---------- mouse and finger ----------
  wire(P) {
    const cell = e => e.target.closest?.('.cell[data-c]'); P.addEventListener('contextmenu', e => { if (this.box) e.preventDefault(); });
    P.addEventListener('pointerdown', e => { const c = this.box && cell(e); if (!c) return; if (e.button === 2) { const { c: at, i } = c.dataset; return this.a.uses.menu(at, i, e.clientX, e.clientY); } if (e.button) return; this.drag = { id: e.pointerId, at: c.dataset.c, i: c.dataset.i, x: e.clientX, y: e.clientY, src: c.querySelector('img').src, on: 0, n: e.shiftKey ? 1 : 1e9 }; });
    addEventListener('pointermove', e => { const d = this.drag; if (!d || d.id !== e.pointerId) return; if (!d.on) { if (hypot(e.clientX - d.x, e.clientY - d.y) < 7) return; d.on = 1; d.g = document.createElement('div'); d.g.className = 'ghost'; d.g.innerHTML = `<img src="${d.src}" alt="">`; document.body.append(d.g); document.body.classList.add('dragging'); } d.g.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; const p = this.over(e, d); for (const q of P.querySelectorAll('.pane')) q.classList.toggle('drop', q.dataset.pane === p); });
    addEventListener('pointerup', e => { const d = this.drag; if (!d || d.id !== e.pointerId) return; const p = d.on && this.over(e, d); this.cancel(); if (d.on) this.dragged = e.timeStamp; if (p) p === 'tuck' ? this.a.arms.tuck(+d.i.slice(1)) : p === 'wear' ? this.a.arms.wear(+d.i.slice(1), +document.elementFromPoint(e.clientX, e.clientY).closest('[data-side]')?.dataset.side || undefined) : p === 'him' ? this.take(d.i, d.n) : this.put(d.i, d.n); }); addEventListener('pointercancel', e => { if (this.drag?.id === e.pointerId) this.cancel(); });
    P.addEventListener('click', e => { const c = this.box && cell(e); if (!c) return; const now = e.timeStamp; if (now - (this.dragged ?? -1e9) < 5) return; const { c: at, i } = c.dataset, key = at + i, twice = this.last[1] === key && (now - this.last[0] < 380 || !e.detail && this.sel?.[1] === i); this.last = twice ? [0, ''] : [now, key]; if (twice || e.shiftKey) return at === 'box' ? this.take(i) : this.put(i); this.sel = this.sel?.[0] === at && this.sel[1] === i && e.detail ? null : [at, i]; this.a.snd.play('ui'); this.a.draw(); P.querySelector(`.cell[data-c="${at}"][data-i="${i}"]`)?.focus({ preventScroll: true }); });
  }
  // the other side, if that is where the thing would land. Let go over the street, it goes there
  over(e, d) { const el = document.elementFromPoint(e.clientX, e.clientY), p = el?.closest('.pane')?.dataset.pane; if (p === 'him' && d.at === 'him') { if (d.i[0] === '@' && +d.i[1] > 1 && el.closest('.grid')) return 'tuck'; if (d.i[0] === '$' && el.closest('.slots')) return 'wear'; } if (p) return p !== d.at ? p : null; return !el?.closest('#panel') && d.at === 'him' && this.box?.key === 'ground' ? 'box' : null; }
  cancel() { this.drag?.g?.remove(); this.drag = null; document.body.classList.remove('dragging'); for (const q of document.querySelectorAll('.pane.drop')) q.classList.remove('drop'); }
  // ---------- heaps on the ground ----------
  spot(put) { const { me } = this.a; for (const p of this.s.piles) { if (p.b || p.st) continue; const d = hypot(p.x - me.p.x, p.z - me.p.z); if (d < 1.15 && abs(p.y - me.p.y) < 1.2) put(d * .8, { id: 'heap', p, label: `Look through what lies here (${count(p.o)})` }); } }
  update(dt) {
    const { a, heaps } = this, { me, scene } = a, seen = new Set(); if (this.back && !this.box && me.act?.kind !== 'look') this.unframe(); if (a.eyes.on && me.act?.kind === 'look') this.bow(dt); for (const p of this.s.piles) { if (p.b || hypot(p.x - me.p.x, p.z - me.p.z) > 60) continue; seen.add(p); const key = JSON.stringify(p.o); let h = heaps.get(p); if (h?.key === key) continue; h?.g.removeFromParent(); const g = new THREE.Group(); if (p.st) g.add(a.bows.stuck(p)); else for (const [k, x, z, r] of layout(p.o, .62, .5, 9)) { const m = ware(k); m.position.set(x, 0, z); m.rotation.y = r; g.add(m); } g.position.set(p.x, p.y, p.z); g.rotation.y = p.st ? 0 : p.x * 9; scene.add(g); heaps.set(p, { key, g }); }
    for (const [p, h] of heaps) if (!seen.has(p)) { h.g.removeFromParent(); heaps.delete(p); }
  }
  reset() { for (const h of this.heaps.values()) h.g.removeFromParent(); this.heaps.clear(); this.box = null; this.sel = null; }
}

