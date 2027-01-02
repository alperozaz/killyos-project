// Doing up a place somebody left behind: sweeping it out, paint, wallpaper and tiles, new floors, new glass in the windows, and furniture pushed to where he wants it.
// Everything is kept with the building (sim.s.room): h and l and the number of a room are its walls and its floor, e that it is clean, m and the number of a piece where that stands now.
import * as THREE from 'three';
import { LAYER as L, Quads, swatch } from './facade.js';
import { ITEMS, listed } from './sim.js';
import { roomAt, toLocal, toWorld, mark } from './inside.js';
import { aisle, fixture } from './goods.js';
import { facility } from './rooms.js';
const { min, max, abs, hypot, ceil, floor, round, atan2, PI } = Math, cap = s => s.replace(/^./, c => c.toUpperCase()), rgb = c => new THREE.Color(c).toArray(), one = (k, v) => [L[k][0] + v, 1];
const PLAIN = [['Cream', '#ece4d0'], ['White', '#f4f2ea'], ['Pale green', '#c9d8c2'], ['Pale blue', '#bdd0da'], ['Butter', '#ecdca0'], ['Rose', '#e2bfb4'], ['Terracotta', '#b8694a'], ['Sea green', '#5f8a82'], ['Slate', '#6c7680'], ['Mustard', '#c49a3c']];
const PAPER = [['Striped', 0], ['Flowered', 1], ['Lozenge', 2]], TINT = [['sand', '#ead2a4'], ['green', '#bccfa6'], ['blue', '#aec6d4'], ['rose', '#e2b8b4']], TONE = [['pale', '#c49a6a'], ['brown', '#9a6a40'], ['dark', '#6a4630']];
const cream = () => [L.iwall, rgb('#efe9da'), 2.4];
// put(finish): what it does to the look of a room. of: what it takes, tool: what he needs in his hand, t: seconds a square metre
export const WALLS = {}, FLOORS = {};
PLAIN.forEach(([n, c], i) => { WALLS['a' + i] = { n, g: 'Paint', sw: [L.iwall, c], put: () => ({ h: 0, lo: null, hi: [L.iwall, rgb(c), 2.4], foot: '#efe9da' }) }; });
[['#7f9a86', 'green'], ['#8a9aa6', 'blue'], ['#a98f6a', 'ochre'], ['#a8584a', 'red']].forEach(([c, n], i) => { WALLS['b' + i] = { n: `Cream over ${n}`, g: 'Paint', sw: [L.iwall, '#efe9da', L.iwall, c], put: () => ({ h: 1.2, lo: [L.iwall, rgb(c), 2.4], hi: cream(), foot: '#6a5a48' }) }; });
for (const [n, p] of PAPER) TINT.forEach(([m, c], i) => { WALLS[`p${p}${i}`] = { n: `${n}, ${m}`, g: 'Wallpaper', sw: [one('paper', p), c], put: () => ({ h: 0, lo: null, hi: [one('paper', p), rgb(c), 1.25], foot: '#efe9da' }) }; });
[['White', '#eef2f0'], ['Pale blue', '#c4d8dc'], ['Sand', '#e6d4c4'], ['Green', '#a9c4b0']].forEach(([n, c], i) => { WALLS['t' + i] = { n: `${n} tiles`, g: 'Tiles', sw: [L.iwall, '#efe9da', L.itile, c], put: () => ({ h: 1.6, lo: [L.itile, rgb(c), 1.7], hi: cream(), foot: null }) }; });
WALLS.w0 = { n: 'Wooden panels', g: 'Panels', sw: [L.iwall, '#efe9da', L.fwood, '#ffffff'], put: () => ({ h: 1.1, lo: [L.fwood, [1, 1, 1], 1.4], hi: cream(), foot: '#5a3f28' }) };
TONE.forEach(([n, c], i) => { FLOORS['f' + i] = { n: `Boards, ${n}`, g: 'Boards', sw: [L.board, c], put: () => ({ floor: [L.board, rgb(c)] }) }; FLOORS['q' + i] = { n: `Parquet, ${n}`, g: 'Boards', sw: [L.parq, c], put: () => ({ floor: [L.parq, rgb(c)] }) }; });
[['Old cement tiles', one('karo', 0), '#d8cdb8'], ['Chequered tiles', one('karo', 1), '#e4e2da'], ['White tiles', L.ftile, '#ffffff'], ['Stone chips', L.terra, '#cfc8b8']].forEach(([n, l, c], i) => { FLOORS['k' + i] = { n, g: 'Floor tiles', sw: [l, c], put: () => ({ floor: [l, rgb(c)] }) }; });
const HOW = {
  Paint: { say: 'painting the walls', of: r => ({ emul: ceil(r.wall / 24) }), t: .42, key: 'brush' }, Wallpaper: { say: 'papering the walls', of: r => ({ wpaper: ceil(r.wall / 11) }), t: .6, key: 'brush' }, Tiles: { say: 'tiling the walls', of: r => ({ tiles: ceil(r.wall / 13) }), t: .5, key: 'brush' }, Panels: { say: 'nailing panels up', of: r => ({ plank: ceil(r.round / 1.5), nails: ceil(r.round / 1.5) * 3 }), t: .6, key: 'nail' },
  Boards: { say: 'laying the floor', of: r => ({ plank: ceil(r.area / 1.7), nails: ceil(r.area / 1.7) * 3 }), t: 1.5, key: 'naillow' }, 'Floor tiles': { say: 'laying tiles', of: r => ({ tiles: ceil(r.area / 5) }), t: 1.8, key: 'brushlow' },
};
export const NAMES = { living: 'Living room', lk: 'Living room with a kitchen', sit: 'Sitting room', dining: 'Dining room', kitchen: 'Kitchen', bed: 'Bedroom', child: "Child's room", study: 'Study', work: 'Workroom', bath: 'Bathroom', wc: 'Toilet', wcs: 'Toilets', pantry: 'Larder', store: 'Store room', closet: 'Cupboard', dress: 'Dressing room', hall: 'Hall', way: 'Passage', land: 'Landing', shop: 'Front room', stock: 'Stock room', coldroom: 'Cold room', staff: 'Staff room', office: 'Office', cook: 'Kitchen', oven: 'Bakehouse', guest: 'Guest room', balcony: 'Balcony', class: 'Classroom', books: 'Library', canteen: 'Canteen', ward: 'Ward', cell: 'Cell', arms: 'Armoury', dorm: 'Dormitory', bench: 'Workshop', front: 'Front room', den: 'Den' };
// plumbed in, walled in, or part of the building
const FAST = new Set('kitch stove basin tub shower sink1 sinks wc soba oven truck gunwall swords yard coats hooks peg counter'.split(' ')), SIDES = [2, 1, 4, -1];
const size = r => { const w = r.u1 - r.u0, d = r.v1 - r.v0; return { area: w * d, round: (w + d) * 2, wall: (w + d) * 2 * 2.8 }; };
export class Renew {
  constructor(a) { this.a = a; this.pics = {}; this.t = 0; }
  // ---------- what was done to a floor of a building, put onto its plan ----------
  // true when something looks different from before
  sync(s) { const o = this.a.sim.s.room?.[s.id]; let d = 0; if (s.rooms) s.rooms.forEach((r, i) => { const h = o?.['h' + i], l = o?.['l' + i], e = o?.['e' + i], k = h || l || e ? `${h || ''},${l || ''},${e || ''}` : ''; if ((r.sig || '') === k) return; r.sig = k; r.own = k ? { e, ...WALLS[h]?.put(), ...FLOORS[l]?.put() } : null; r.coat = null; d = 1; }); return d; }
  // where the pieces stand that were moved
  shift(s, all) {
    const o = this.a.sim.s.room?.[s.id], { sim, rooms, radio } = this.a; let d = 0; for (const f of all) { const q = o?.['m' + mark(s, f)], k = q ? q.join() : ''; if ((f.mv || '') === k) continue; f.was ??= [f.u, f.v, f.side, f.w, f.d]; const [u, v, side] = q || f.was, al = abs(f.was[2]) === 1, B = abs(side) === 1; Object.assign(f, { u, v, side, w: al === B ? f.was[3] : f.was[4], d: al === B ? f.was[4] : f.was[3], mv: k }); d = 1; const b = sim.s.bed; if (b?.k === 'fit' && b.id === s.id && String(b.i) === mark(s, f) && Array.isArray(b.at)) this.bed(s, f, b, all); if (radio?.id === s.id && radio.i === f.i) [radio.x, radio.z] = toWorld(s, u, v); } return d;
  }
  // the bed he comes round in went with it: where he lies, and where he stands when he gets up
  bed(s, f, b, all) {
    const { rooms } = this.a, F = rooms.frame(s, f), r = roomAt(s, f.u, f.v), free = ([x, z]) => { const [u, v] = toLocal(s, x, z); return r && u > r.u0 + .28 && u < r.u1 - .28 && v > r.v0 + .28 && v < r.v1 - .28 && !all.some(o => abs(o.u - u) < o.w / 2 + .22 && abs(o.v - v) < o.d / 2 + .22); };
    const at = rooms.lying(s, f), w = [[0, F.d / 2 + .4], [F.w / 2 + .4, 0], [-F.w / 2 - .4, 0], [F.w / 2 + .4, F.d / 3], [-F.w / 2 - .4, F.d / 3], [0, -F.d / 2 - .4]].map(q => F.at(...q)).find(free) || F.at(0, F.d / 2 + .4); b.at = [...at, ...w, atan2(at[0] - w[0], at[2] - w[1])].map(v => round(v * 1000) / 1000);
  }
  // a friend was at it, or he has just finished
  came(s) { if (!s.rooms || !this.sync(s)) return; this.a.shops.repaint(s); for (const t of s.P?.T || []) if (t && this.a.shops.mesh.has(t)) this.a.shops.repaint(t); }
  // ---------- the room he is in ----------
  here() { const { a } = this, s = a.shops.in; if (!s?.rooms) return null; const [u, v] = toLocal(s, a.me.p.x, a.me.p.z), r = roomAt(s, u, v); return r && { s, r, i: s.rooms.indexOf(r), ...size(r) }; }
  name(r) { return NAMES[r.t] || 'Room'; }
  // how pleasant it is: a point each for clean, for walls and for the floor
  nice(q) { const o = q && this.a.rooms.at(q.s); return o ? (o['e' + q.i] ? 1 : 0) + (o['h' + q.i] ? 1 : 0) + (o['l' + q.i] ? 1 : 0) : 0; }
  // hours spent in a room he has done up do him good
  update(dt) { if ((this.t -= dt) > 0) return; this.t = 1; const { a } = this, n = a.me.dead ? 0 : this.nice(this.here()); if (n) { const h = 1 / 90; a.sim.add('sad', -.035 * n * h); a.sim.add('stress', -.05 * n * h); } }
  mop(q) { return { rag: max(1, ceil(q.area / 14)) }; }
  // why he cannot do that just now, or nothing
  bar(g, c) { const { sim } = this.a, w = this.a.rooms.wary(); if (w) return w; if (g === 'Paint' && !sim.n('roller') && !sim.n('rag')) return 'Needs a paint roller, or a rag'; if (g === 'Wallpaper' && !this.a.uses.cutter) return 'Needs scissors or a knife'; if (/iles|Boards|Panels/.test(g) && !sim.tooled && !sim.worn('hammer')) return 'Needs a hammer or a tool roll'; return sim.has(c) ? '' : `Needs ${listed(c)}`; }
  // ---------- doing it ----------
  // round the room from wall to wall. Broken off, he goes on from there the next time
  round(q, bar, dur, key, skill, end) {
    const { a } = this, { s, r } = q, G = a.rooms.grid(s), [mu, mv] = [(r.u0 + r.u1) / 2, (r.v0 + r.v1) / 2], P = [[r.u0 + .5, mv, -PI / 2], [mu, r.v1 - .5, 0], [r.u1 - .5, mv, PI / 2], [mu, r.v0 + .5, PI]], o = a.rooms.cell(s, G, ...toLocal(s, a.me.p.x, a.me.p.z)); if (o >= 0) a.rooms.flood(G, o);
    const L = o < 0 ? [] : P.map(([u, v]) => { const k = a.rooms.cell(s, G, u, v, 1.6); if (k < 0 || G.f[k] > 1e8) return null; const [x, y] = a.rooms.mid(s, G, k); if (x < r.u0 || x > r.u1 || y < r.v0 || y > r.v1) return null; const [X, Z] = toWorld(s, x, y), [bx, bz] = toWorld(s, ...(abs(u - r.u0) < .6 ? [r.u0, y] : abs(u - r.u1) < .6 ? [r.u1, y] : v > mv ? [x, r.v1] : [x, r.v0])); return [X, Z, atan2(bx - X, bz - Z)]; }).filter(Boolean); if (!L.length) L.push([a.me.p.x, a.me.p.z, a.me.yaw]);
    const id = `${s.id}|${q.i}|${bar}`; if (this.half?.id !== id) this.half = { id, n: 0 }; const H = this.half, step = () => { if (H.n >= L.length) { this.half = null; return end(); } a.go(L[H.n], () => a.perform(key, { dur: dur / L.length / a.sim.rate(skill), skill, kind: 'work', bar: `${bar}, ${H.n + 1} of ${L.length}`, end: () => { H.n++; a.free(); step(); } }), { path: 1 }); }; step();
  }
  clean() {
    const q = this.here(), { a } = this; if (!q) return a.toast('Not in here.', 1); const c = this.mop(q), no = this.bar('', c); if (no) return a.toast(`${no}.`, 1); a.closePanel();
    this.round(q, 'Sweeping and wiping', max(6, q.area * .7), 'brushlow', null, () => { if (!a.sim.has(c)) return; a.sim.take(c); a.sim.keep('drag', c.rag); a.rooms.of(q.s)['e' + q.i] = 1; this.came(q.s); a.sim.add('sad', -.05); a.sim.add('stress', -.05); a.snd.play('done', .7); a.toast(`${this.name(q.r)}: clean. It begins to feel like somewhere to live.`); a.draw(); a.save(); });
  }
  coat(k, id) {
    const q = this.here(), { a } = this, F = (k === 'h' ? WALLS : FLOORS)[id]; if (!q || !F) return a.toast('Not in here.', 1); const W = HOW[F.g], c = W.of(q), no = this.bar(F.g, c); if (no) return a.toast(`${no}.`, 1); if (a.rooms.at(q.s)[k + q.i] === id) return a.toast('It looks like that already.'); a.closePanel(); const dab = F.g === 'Paint' && !a.sim.n('roller');
    this.round(q, cap(W.say), max(7, (k === 'h' ? q.wall : q.area) * W.t * (dab ? 1.6 : 1)), W.key, 'build', () => { if (!a.sim.has(c)) return a.toast(`Needs ${listed(c)}.`, 1); a.sim.take(c); if (dab) { a.sim.take({ rag: 1 }); a.sim.keep('drag', 1); } a.rooms.of(q.s)[k + q.i] = id; this.came(q.s); a.sim.did('build', 2); a.sim.add('sad', -.06); a.sim.add('boredom', -.08); a.snd.play('done', .8); a.toast(`${this.name(q.r)}: ${F.n.toLowerCase()}. Looks good.`); a.draw(); a.save(); });
  }
  // ---------- furniture that was there already, somewhere else ----------
  fixed(f) { return FAST.has(aisle(f).t) || facility(f) === 'kitchen'; }
  // for the right click
  choice(s, f, add) { const w = this.a.rooms.wary(), big = f.w * f.d * f.h; add('Move it', () => this.begin(s, f), { sub: big > 1.6 ? 'Heavy. It scrapes across the floor, heard 8 m off' : 'Anywhere on this floor. R turns it', no: this.fixed(f) ? 'It is fixed to the building' : w || (this.a.sim.s.lug ? 'His hands are full' : '') }); }
  begin(s, f) { const { a } = this, b = a.builder; if (a.me.mode !== 'free') return; b.stop(); b.on = { m: { s, f, side: 0 } }; b.key = ''; a.view.hg = max(a.view.hg, 7); if (a.coarse || !b.at) { const p = a.me.p; b.pos = [p.x + Math.sin(a.me.yaw) * 1.2, p.z + Math.cos(a.me.yaw) * 1.2]; } document.body.classList.add('placing'); document.getElementById('toast').classList.remove('on'); }
  turn(on) { const { m } = on; m.side = SIDES[(SIDES.indexOf(this.like(on.q?.side ?? m.f.side)) + 1) % 4]; on.k = ''; }
  like(d) { return d === 1 || d === -1 || d === 4 ? d : 2; }
  // the place for it nearest to a spot on the floor: { u, v, side, w, d, why }
  spot(s, f, u, v, turned) {
    const { a } = this, al = abs(f.side) === 1, W = al ? f.d : f.w, D = al ? f.w : f.d, r = roomAt(s, u, v), q = { u, v, side: turned || this.like(f.side) }; if (!r) return { ...q, w: f.w, d: f.d, why: 'Only on this floor of the building' }; const M = .08;
    if (!turned) { let bd = D / 2 + .55; for (const [d, side] of [[r.v1 - v, 2], [u - r.u0, 1], [v - r.v0, 4], [r.u1 - u, -1]]) if (d < bd) { bd = d; q.side = side; q.wall = 1; } } const B = abs(q.side) === 1, w = B ? D : W, d = B ? W : D; Object.assign(q, { w, d }); if (r.u1 - r.u0 < w + M * 2 || r.v1 - r.v0 < d + M * 2) return { ...q, why: 'The room is too small for it' };
    const snap = (x, lo, hi, l) => x - l / 2 < lo + .30 ? lo + M + l / 2 : x + l / 2 > hi - .30 ? hi - M - l / 2 : x; q.u = snap(u, r.u0, r.u1, w); q.v = snap(v, r.v0, r.v1, d); const over = (U, V, w1, d1, m) => abs(U - q.u) < (w + w1) / 2 + m && abs(V - q.v) < (d + d1) / 2 + m;
    if (s.fit.some(o => o !== f && over(o.u, o.v, o.w, o.d, -.02))) return { ...q, why: 'Something stands there' }; const t = s.stair; if (t && over((t.u0 + t.u1) / 2, (t.v0 + t.v1) / 2, t.u1 - t.u0 + (t.ax === 'u' ? 1.1 : 0), t.v1 - t.v0 + (t.ax === 'u' ? 0 : 1.1), 0) || s.voids?.some(o => over(o.u, o.v, o.w, o.d, 0))) return { ...q, why: 'The stairs need the room' };
    if (!s.lv && over(s.u, .45, s.dw + .1, .9, 0)) return { ...q, why: 'The front door opens there' }; if (s.gaps?.some(([U, V, g, x]) => over(U, V, x === 'u' ? g * 2 : 1.1, x === 'u' ? 1.1 : g * 2, -.02))) return { ...q, why: 'It would stand in the doorway' };
    for (const [x, z, R] of a.carry.circles()) { const [U, V] = toLocal(s, x, z); if (abs(a.me.p.y - s.y) < 1.5 && over(U, V, R * 1.6, R * 1.6, 0)) return { ...q, why: 'Something stands there' }; } if (this.cuts(s, f, q)) return { ...q, why: 'It would block the way' }; return q;
  }
  // would part of the floor be cut off with it standing there?
  cuts(s, f, q) {
    const { rooms, me } = this.a, k = [mark(s, f), q.u.toFixed(2), q.v.toFixed(2), q.side].join(); if (this.ck === k && this.cs === s.fit) return this.cv; this.ck = k; this.cs = s.fit; const G = rooms.grid(s), T = Object.create(s, { fit: { value: s.fit.map(o => o === f ? { ...f, ...q } : o) }, grid: { value: null, writable: true }, sol: { value: null, writable: true } }), N = rooms.grid(T), p = toLocal(s, me.p.x, me.p.z), o = rooms.cell(s, G, ...p), from = s.lv || !(s.u < 1e5) ? p : [s.u, .5], n = rooms.cell(T, N, ...from, 1.6); if (o < 0 || n < 0) return this.cv = true; rooms.flood(G, o); rooms.flood(N, n); let lost = 0; for (let i = 0; i < G.b.length; i++) if (!G.b[i] && G.f[i] < 1e8 && !N.b[i] && N.f[i] > 1e8) lost++; return this.cv = lost > 12;
  }
  // the piece in thin air, wherever the pointer is
  hover(b) {
    const { a } = this, { on } = b, { s, f, side } = on.m; if (a.shops.in !== s || !s.fit.includes(f)) return b.stop(); const g = b.ground(); if (!g) return; const q = on.q = this.spot(s, f, ...toLocal(s, ...g), side); on.why = q.why || null; this.pale(s, f, q); const k = mark(s, f) + on.why; if (k === b.key) return; b.key = k; b.el.hidden = false; const n = cap(aisle(f).n);
    b.el.innerHTML = `<div><b>${n}</b><small>${on.why ? `<span class="no">${on.why}</span>` : 'Click where it should stand'}</small></div><button data-p="turn">Rotate${a.coarse ? '' : ' (R)'}</button>${a.coarse ? `<button class="go" data-p="put" ${on.why ? 'disabled' : ''}>Place</button>` : ''}<button data-p="end">Cancel</button>`;
  }
  pale(s, f, q) {
    const { a } = this; if (this.gh && (!q || this.gh.f !== f)) { this.gh.m.removeFromParent(); this.gh.m.geometry.dispose(); this.gh = null; } if (!q) return; const Y = { 1: PI / 2, '-1': -PI / 2, 4: PI };
    if (!this.gh) { const Q = new Quads(), al = abs(f.side) === 1; Q.id = -20; fixture(Q, s, { ...f, side: 2, w: al ? f.d : f.w, d: al ? f.w : f.d }, 0, 0, 0, 0, 0); this.gh = { f, m: new THREE.Mesh(Q.build(), a.base.mats.ghost) }; a.scene.add(this.gh.m); } const { m } = this.gh, [x, z] = toWorld(s, q.u, q.v); m.material = q.why ? a.base.mats.bad : a.base.mats.ghost; m.position.set(x, s.y + .02, z); m.rotation.y = s.a + (Y[q.side] || 0);
  }
  put(b) {
    const { a } = this, { on } = b; this.hover(b); if (!b.on) return; if (on.why) return a.toast(`${on.why}.`, 1); const { s, f } = on.m, q = on.q, big = f.w * f.d * f.h, far = hypot(q.u - f.u, q.v - f.v), was = f.mv; b.stop(); if (far < .03 && q.side === f.side) return;
    a.go(a.rooms.face(s, f), () => a.perform('pry', { dur: (1.4 + min(4, big * 1.3) + far * .5) / a.sim.rate('strong'), skill: 'strong', kind: 'work', bar: `Moving the ${aisle(f).n}`, tick: () => a.sim.exert?.(.0004 * min(3, big)), end: () => {
      a.free(); if (a.shops.in !== s || !s.fit.includes(f) || f.mv !== was) return; const w = this.spot(s, f, q.u, q.v, q.side); if (w.why) return a.toast(`${w.why}.`, 1); a.rooms.of(s)['m' + mark(s, f)] = [+q.u.toFixed(2), +q.v.toFixed(2), q.side]; a.uses.came(s); a.snd.play('set'); if (big > 1.6) a.horde.noise(a.me.p.x, a.me.p.z, 8, .02, 'thud'); const G = a.rooms.grid(s), k = a.rooms.cell(s, G, ...toLocal(s, a.me.p.x, a.me.p.z), 2.4); if (k >= 0) { const [x, z] = toWorld(s, ...a.rooms.mid(s, G, k)); if (hypot(x - a.me.p.x, z - a.me.p.z) > .15) { a.me.p.x = x; a.me.p.z = z; } } a.draw(); a.save();
    } }), { path: 1 });
  }
  // ---------- the page in the building screen ----------
  pic(F) { return this.pics[F.g + F.n] ??= swatch(...F.sw); }
  page() {
    const { a } = this, q = this.here(); if (!q) return '<p class="where no">Go into a building first. What can be done up here is the room he stands in.</p>'; const { s, r, i } = q, o = a.rooms.at(s), row = (k, T) => { const g = {}; for (const id in T) (g[T[id].g] ??= []).push(id); return Object.entries(g).map(([n, L]) => { const c = HOW[n].of(q), no = this.bar(n, c); return `<h4>${n}<small>${a.estate.cost(c)}${no && !/^Needs \d/.test(no) ? `. <span class="no">${no}</span>` : ''}</small></h4><div class="swat">${L.map(id => `<button data-a="renew" data-v="${k}:${id}" class="${o[k + i] === id ? 'on' : ''}${no ? ' short' : ''}"><img src="${this.pic(T[id])}" alt=""><span>${T[id].n}</span></button>`).join('')}</div>`; }).join(''); }, m = this.mop(q), n = this.nice(q);
    return `<p class="where">${this.name(r)}, ${round(q.area)} m². ${['It has seen better days.', 'It is getting there.', 'A good room to be in.', 'As good as new. It lifts his mood to be in here.'][n]}</p>${o['e' + i] ? '' : `<h4>Clean it<small>${a.estate.cost(m)}</small></h4><button class="big" data-a="renew" data-v="e:" ${this.bar('', m) ? 'disabled' : ''}>Sweep it out and wipe it down</button>`}<h3>Walls</h3>${row('h', WALLS)}<h3>Floor</h3>${row('l', FLOORS)}<p>To move furniture, right click it. Broken windows and doors: right click those, too.</p>`;
  }
  click(v) { const [k, id] = v.split(':'); k === 'e' ? this.clean() : this.coat(k, id); }
}
