// Playing together. The server keeps the place; here his copy of it is kept in step, what he does is told to the others, and what they do is passed on.
// Alone, everything in here answers at once and sends nothing.
import { PACE } from './season.js';
import { TAKEN, kept } from './ward.js';
import { COUNTS, Shadow, listOf, personOf, split, trim } from './share.js';
import { Others } from './others.js';
import { PARK } from './sim.js';
import { FRESH_LOOK, HEAD, randomLook, tidy } from './look.js';
import { tidyCfg } from './garage.js';
import { isRoll } from './cycles.js';
const { hypot, abs, min, max, round, floor } = Math, esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), DAY = 1440, near = (a, b, e = .012) => abs(a - b) < e;
const PIECE = ['t', 'x', 'z', 'r', 'a', 'y', 'h', 'leg', 'w', 'lv', 'hp', 'p', 'up', 'o', 'age', 'wet', 'fuel', 'lit', 'v', 'paid'], ZERO = new Set(['x', 'z', 'r', 'a', 'y', 'p', 'up', 'age', 'wet', 'v']);
// how often each part of the place is looked over for changes, in seconds
const ROUNDS = [[.25, ['things', 'piles', 'rack', 'base', 'inv', 'one']], [.5, ['box', 'bod', 'room', 'felled', 'fell', 'bands', 'folk']], [1, ['loot', 'wrecks', 'bikes', 'autos']], [4, ['num']]];
const clock = t => `${String(t % DAY / 60 | 0).padStart(2, '0')}:${String(t % 60 | 0).padStart(2, '0')}`;
export const metres = d => d < 1000 ? `${round(d)} m` : `${(d / 1000).toFixed(1)} km`;
// a face of his own for somebody new, and the clothes everyone wakes up in
export const stranger = () => { const r = randomLook(), o = { ...FRESH_LOOK }; for (const k of ['body', ...HEAD, 'build', 'skin']) if (r[k] !== undefined) o[k] = r[k]; return tidy(o); };

export class Net {
  constructor(a, line) {
    Object.assign(this, { a, on: !!line, id: 0, owner: true, guest: true, keeper: true, rate: PACE, who: new Map(), people: [], dead: 0, q: 0, n: 0, waits: new Map(), held: new Map(), mine: new Map(), plus: new Map(), bod: {}, name: '', lost: 0 }); if (!line) return;
    const { hi } = line; Object.assign(this, { line, id: hi.id, name: hi.name, server: hi.server, link: hi.link || '', owner: hi.owner, guest: hi.guest, most: hi.most, dead: hi.dead, bed: hi.bed || null, notes: hi.notes || 0, keeperId: hi.keeper, keeper: hi.keeper === hi.id, rate: hi.rate, t: hi.clock.day * DAY + hi.clock.min, srv: hi.clock.day * DAY + hi.clock.min, tag: hi.id.toString(36) + Math.random().toString(36).slice(2, 6), ids: 0, rounds: ROUNDS.map(([t, c]) => ({ e: t, t: Math.random() * t, c })), pub: {}, pubT: 0, saveT: 3, ui: 0, uiT: 0, moveT: 0, zT: 0, near: 0, gone: [], shotT: {} });
    this.sh = new Shadow(); this.sh.start(hi.world); for (const p of hi.players) this.meet(p); for (const k in hi.world.bod) this.bod[k] = { i: hi.world.bod[k].i || {}, w: listOf(hi.world.bod[k].w || []) };
  }
  // once the game stands. Whoever is here alone writes down at once how things are, or the next one's game would do it for him
  start() { if (!this.on) return; this.others = new Others(this.a, this); this.windows(); for (const p of this.who.values()) { this.others.dress(p); this.seated(p); } const { line } = this; for (const m of line.kept.splice(0)) this.hear(m); line.on = m => this.hear(m); line.off = () => this.cut(); if (line.shut) this.cut(); this.idle(); if (!this.who.size) this.look(1); }
  id_() { return this.tag + (this.ids++).toString(36); }
  send(o) { const w = this.line.ws; if (w.readyState === 1) w.send(JSON.stringify(o)); }
  ask(o, cb) { const q = ++this.q; this.waits.set(q, cb); this.send({ ...o, q }); }
  // the others who are alive and here
  get mates() { const o = []; for (const p of this.who.values()) if (!p.dead && p.at) o.push(p); return o; }
  // the nearest of them to a place, if there is one within r
  close(x, z, r) { let o = null; if (this.on) for (const p of this.who.values()) if (!p.dead && p.at) { const d = hypot(p.at[0] - x, p.at[1] - z); if (d < r) { r = d; o = p; } } return o; }
  // has the server heard of this one yet
  sent(q) { return !!q.told; }
  // of everyone here, is he the one nearest to that spot. What makes a noise by itself is heard from one game only
  first(x, z) { if (!this.on) return true; if (this.dead) return false; const { p } = this.a.me, d = hypot(p.x - x, p.z - z); return !this.mates.some(m => { const e = hypot(m.at[0] - x, m.at[1] - z); return e < d || e === d && m.id < this.id; }); }
  // a friend within arm's reach who is bleeding, when there is something to stop it with
  needy() { const { me, sim } = this.a; if (!(sim.n('bandage') > 0)) return null; return this.mates.find(p => p.on && p.card.wn && !p.card.seat && hypot(p.x - me.p.x, p.z - me.p.z) < 1.35 && abs(p.y - me.p.y) < 1) || null; }
  // a friend in a hospital bed he stands at
  patient() { const { me } = this.a; let o = null, m = 1.5; for (const p of this.who.values()) if (p.dead && p.bed && p.deadT > TAKEN) { const B = p.bed.at, d = min(hypot(B[4] - me.p.x, B[5] - me.p.z), hypot(B[0] - me.p.x, B[2] - me.p.z)); if (d < m && abs(me.p.y - B[1]) < 1.2) { m = d; o = p; } } return o; }
  asleep() { if (!this.on) return ''; const L = this.mates.filter(p => !p.card.away), z = L.filter(p => p.card.zz).length + 1; return L.length ? `, ${z} of ${L.length + 1} asleep` : ''; }
  called(id) { return this.who.get(id)?.name || 'Somebody'; }

  // ---------- one at a time ----------
  // a box, a wheel or an oar belongs to one of them for as long as they hold it
  hold(key, cb) { if (!this.on) return cb(true); const h = this.held.get(key); if (h) { this.held.set(key, h + 1); return cb(true); } this.ask({ k: 'hold', key }, r => { if (r.ok) this.held.set(key, 1); cb(r.ok, r.by); }); }
  drop(key) { if (!this.on) return; const h = this.held.get(key); if (!h) return; if (h > 1) return this.held.set(key, h - 1); this.held.delete(key); this.look(1); this.send({ k: 'drop', key }); }
  // something there is only one of: whoever asks first has it
  grab(c, t, cb) { if (!this.on) return cb(true); this.look(1); if (!t.id) return cb(false); this.ask({ k: 'grab', c, id: t.id }, r => { if (r.ok) this.sh.learn([c, t.id, '-']); cb(r.ok); }); }
  // does this game run that engine
  runs(q) { return !this.on || !q.by && (!q.kb || q.kb === this.id); }

  // ---------- the place, as rows ----------
  rows(c) {
    const { a } = this, s = a.sim.s, named = l => { const seen = new Set(); return l.map(t => { if (!t.id || seen.has(t.id)) t.id = this.id_(); seen.add(t.id); return [t.id, t]; }); }, r3 = v => typeof v === 'number' ? round(v * 1000) / 1000 : v;
    if (c === 'things' || c === 'piles' || c === 'rack') return named(s[c]); if (c === 'base') return named(a.base.list).map(([k, p]) => { const o = {}; for (const f of PIECE) if (p[f] !== undefined && (p[f] || ZERO.has(f))) o[f] = f === 'hp' ? Math.ceil(p.hp) : r3(p[f]); return [k, o]; });
    if (c === 'box' || c === 'room' || c === 'loot' || c === 'wrecks' || c === 'bands' || c === 'folk') return Object.entries(s[c] || {}); if (c === 'bod') return Object.entries(this.bod); if (c === 'felled') return s.felled.map(k => [k, { v: 1 }]); if (c === 'fell') return (s.z.fell || []).map(f => [f.join(), { v: f }]); if (c === 'inv') return [['all', { o: s.inv }]]; if (c === 'num') return [['all', { o: { water: s.water, gen: s.gen.fuel } }]];
    if (c === 'one') { const S = a.base.shutter, b = s.boat; return [['gen', { on: s.gen.on ? 1 : 0 }], ['shut', { hp: Math.ceil(S.hp), open: S.open ? 1 : 0 }], ['boards', s.boards], ['boat', { p: [r3(b[0]), r3(b[1]), r3(b[2]), 0] }], ['radio', { r: a.radio || null }], ['dead', { v: a.opts.dead }], ['sky', { k: s.air_?.k || null }]].map(([k, o]) => k === 'boat' && this.boatBy ? [k, { p: this.boatWas }] : [k, o]); }
    // vehicles say where they stand once somebody here has moved them, and whether the engine runs and whose game burns the fuel
    if (c === 'bikes') return s.bikes.map((r, i) => { const q = a.bs[i], p = r.pos || PARK[r.model]; if (!q.by && !q.to && !(r.rl && !q.go) && !r.up && !r.mv && (!near(q.x, p[0]) || !near(q.z, p[1]) || !near(q.yaw, p[2], .004))) r.pos = [r3(q.x), r3(q.z), r3(q.yaw), r3(q.y)]; return [i, { ...r, on: q.on ? 1 : undefined, kb: q.on ? q.kb || q.by || this.id : undefined }]; });
    if (c === 'autos') return a.drive.list.map(q => { const r = q.auto; if (!q.by && !q.to && !(r.rl && !q.go) && !a.mire.led(q) && (!near(q.x, r.x) || !near(q.z, r.z) || !near(q.yaw, r.yaw, .004))) Object.assign(r, { x: r3(q.x), z: r3(q.z), y: r3(q.y), yaw: r3(q.yaw) }); return [q.id, { ...r, on: q.on ? 1 : undefined, kb: q.on ? q.kb || q.by || this.id : undefined }]; }); return [];
  }
  // what rolls on with nobody in it is told of more often
  soon(c, t = .2) { for (const r of this.rounds || []) if (r.c.includes(c)) r.t = min(r.t, t); }
  // what has changed since the last look goes out
  look(all, dt = 0) {
    if (!this.on || this.dead && !all) return; const P = []; for (const r of this.rounds) if ((r.t -= dt) <= 0 || all) { r.t = r.e; for (const c of r.c) { if (!this.guest && (c === 'inv' || c === 'rack')) continue; P.push(...this.sh.since(c, this.rows(c), c === 'bod' ? (k, f) => f === 't' : null)); } } this.post(P);
  }
  post(P) {
    if (!P.length) return; const n = ++this.n; let goods = 0; for (const [c, k, op, d] of P) { const K = c + '|' + k; if (op === '+') this.plus.set(K, n); if (op === '*' || op === '!') { let m = this.mine.get(K); if (!m) this.mine.set(K, m = new Map()); for (const f in d) m.set(f, n); } if (COUNTS[c] || c === 'things' || c === 'rack') goods = 1; } this.send({ k: 'w', n, p: P }); if (goods) this.keep(1);
  }
  // the person: his bag goes right behind the change it came with
  keep(now) { if (!this.on || this.dead || !this.a.playing) return; if (!now) { this.saveT = min(this.saveT, 1.5); return; } this.saveT = 12; const { me, sim } = this.a, look = this.a.look(), t = JSON.stringify([trim(personOf(sim.s)), look]), out = this.a.seats.spot(), at = [out?.[0] ?? me.p.x, out?.[1] ?? me.p.z, me.yaw, me.p.y].map(v => round(v * 100) / 100); if (t === this.told && at.join() === this.toldAt) return; this.told = t; this.toldAt = at.join(); const [person, l] = JSON.parse(t); this.send({ k: 'mine', person, look: l, pos: at }); }

  // ---------- and what the others changed ----------
  // what he has just taken from a heap has to be on its way before the friend's count comes in on top of it.
  // Otherwise the heap would run out here unnoticed, and both would keep the same tins
  settle(c, k) { if (this.dead || !this.guest && c === 'inv') return; this.post(this.sh.since(c, this.rows(c).filter(r => String(r[0]) === k), (q, f) => f === undefined ? q !== k : c === 'bod' && f === 't')); }
  got(p) {
    let [c, k, op, d] = p; if (COUNTS[c]) this.settle(c, String(k)); const m = this.mine.get(c + '|' + k); if (op === '*' && m) { const o = {}; let n = 0; for (const f in d) if (!m.has(f)) { o[f] = d[f]; n = 1; } if (!n) return; d = o; } this.sh.learn([c, k, op, d]); const { a } = this, s = a.sim.s, f = this['at_' + c]; if (COUNTS[c] || c === 'things' || c === 'rack' || c === 'num') this.ui = 1; f?.call(this, k, op, d, s, a);
  }
  static set(o, d) { for (const f in d) if (d[f] === null) delete o[f]; else o[f] = d[f]; return o; }
  static count(o, d) { for (const i in d) { const v = max(0, round(((o[i] || 0) + d[i]) * 1000) / 1000); if (v) o[i] = v; else delete o[i]; } }
  one(L, k, op, d) { const i = L.findIndex(t => t.id === k); if (op === '-') { if (i >= 0) L.splice(i, 1); } else if (i >= 0) Net.set(L[i], d); else if (op === '!') L.push(Net.set({ id: k }, d)); }
  at_things(k, op, d, s) { this.one(s.things, k, op, d); }
  at_rack(k, op, d, s) { this.one(s.rack, k, op, d); }
  at_piles(k, op, d, s) { const p = s.piles.find(p => p.id === k); if (op === '+') { if (p) Net.count(p.o, d); return; } if (op === '-') { if (p) { for (const i in p.o) delete p.o[i]; s.piles.splice(s.piles.indexOf(p), 1); } return; } if (p) Net.set(p, d); else if (op === '!') s.piles.push(Net.set({ id: k, o: {} }, d)); }
  at_base(k, op, d, s, a) {
    const { base } = a, p = base.list.find(p => p.id === k); if (op === '-') { if (p) base.remove(p); return; } if (!p) { if (op === '!') base.add(Net.set({ id: k }, d)); return; } const was = p.hp, o = p.o; Net.set(p, d); if ('o' in d && !!o !== !!p.o) a.near(p.x, p.z, 30, v => a.snd.play('gate', v)); if (d.hp < was) p.shake = .3; if ('p' in d || 'up' in d || 'lv' in d) p.sig = ''; base.refresh(p); if ('p' in d || 'o' in d || 'lv' in d) base.rebuild();
  }
  at_bikes(k, op, d, s, a) { const i = +k, r = s.bikes[i], q = a.bs[i]; if (!r || !d) return; const { on, kb, ...o } = d; Net.set(r, o); if ('on' in d) { q.on = on || 0; if (!on) q.rpm = 0; } if ('kb' in d) q.kb = kb || 0; if ((d.pos || d.up === null) && r.pos && !q.by && !q.go && a.riding !== q) { if (r.rl && Math.hypot(q.x - r.pos[0], q.z - r.pos[1]) < 16) q.to = r.pos.slice(0, 3); else { q.to = null; [q.x, q.z, q.yaw, q.y = q.y] = r.pos; } } const B = a.bikes3d[i]; if (B && d.cfg) { B.apply(tidyCfg({ ...r.cfg, model: r.model })); B.real = B.cfg; } if (B && d.cond) for (const id in d.cond) B.setCond(id, d.cond[id]); }
  at_autos(k, op, d, s, a) {
    if (!d) return; const { drive, city } = a, { on, kb, ...o } = d; let q = drive.list.find(c => c.id === k); if (!q) { for (const ch of city.ch.values()) { const c = ch.cars?.find(c => c.id === k); if (c) { q = drive.take(c); break; } } if (!q) { const r = s.autos[k] = Net.set({}, o); city.taken.add(k); drive.list.push(q = drive.car(k, r)); } } const r = q.auto; Net.set(r, o); if ('on' in d) q.on = on || 0; if ('kb' in d) q.kb = kb || 0; if ('dug' in d && drive.at !== q) q.dug = r.dug || 0; if ('tow' in d) q.ld = null; if (!q.by && !q.go && drive.at !== q && ('x' in d || 'z' in d || 'yaw' in d) && a.mire.behind(q) && Math.hypot(q.x - r.x, q.z - r.z) < 2.5) return; if (!q.by && !q.go && drive.at !== q && q.y !== undefined && ('x' in d || 'z' in d || 'yaw' in d) && Math.hypot(q.x - r.x, q.z - r.z) < (r.rl ? 16 : 3)) q.to = { x: r.x, z: r.z, y: r.y, yaw: r.yaw }; else if (!q.by && !q.go && drive.at !== q && ('x' in d || 'z' in d || 'yaw' in d)) { Object.assign(q, { x: r.x, z: r.z, y: r.y, yaw: r.yaw }); drive.rest(q, 1); }
  }
  box_(D, k, op, d) { if (op === '-') { const b = D[k]; if (b) { for (const i in b.i) delete b.i[i]; b.w.length = 0; delete D[k]; } return; } const b = D[k] ??= { i: {}, w: [] }; if (op === '+') return Net.count(b.i, d); if (d.w) b.w.splice(0, 1e9, ...listOf(d.w)); if (d.i) { for (const i in b.i) delete b.i[i]; Object.assign(b.i, d.i); } }
  at_box(k, op, d, s, a) { this.box_(s.box, k, op, d); a.cars.came(k); }
  at_bod(k, op, d, s, a) { if (k[0] === 'a') return a.bows.came(k, op, d, this.bod); this.box_(this.bod, k, op, d); const q = a.horde.ids.get(+k); if (q) this.pockets(q); }
  pockets(q) { if (q.his) return; const b = this.bod[q.id]; if (!b) return; q.pack = b; q.looted = a_bare(b) ? 1 : 0; }
  // what a dead one had on him, decided by whoever looks first
  pack(q, make) { return q.pack ??= this.on ? this.bod[q.id] ??= make() : make(); }
  // q in front: the rooms of a home. ^ and a number behind: a floor above, which is only of interest once it has been laid out
  tile(id) { const [k, lv] = String(id).replace(/^q/, '').split('^'); for (const c of this.a.city.ch.values()) for (const t of c.shops || []) if (String(t.id) === k) return lv ? t.P?.T?.[lv] || null : t; return null; }
  at_loot(k, op, d, s, a) { if (!d) return; const l = s.loot[k] ??= [0, 0], was = l[0]; for (const f in d) l[f] = d[f] ?? undefined; if (k[0] === '@' && 1 in d) a.restock.fresh(k.slice(1)); const t = this.tile(k); if (!t) return; if ((was & 1) !== (l[0] & 1) && String(t.id) === k) a.city.redo(t); a.shops.redraw(t); }
  at_wrecks(k, op, d, s) { if (d) { const l = s.wrecks[k] ??= []; for (const f in d) l[f] = d[f] ?? undefined; } }
  at_bands(k, op, d, s) { const B = s.bands ??= {}; if (op === '-') delete B[k]; else if (d) Net.set(B[k] ??= {}, d); }
  at_folk(k, op, d, s, a) { const F = s.folk ??= {}; if (op === '-') delete F[k]; else if (d) Net.set(F[k] ??= {}, d); if (a.panel === 'folk') a.draw(); }
  at_room(k, op, d, s, a) { if (!d) return; Net.set((s.room ??= {})[k] ??= {}, d); const t = this.tile(k); if (t) { if (Object.keys(d).some(f => f.startsWith('gt'))) a.shops.redraw(t); if (Object.keys(d).some(f => /^n\d/.test(f))) a.windows.came(t, d); if (Object.keys(d).some(f => /^[xym]q?\d/.test(f))) a.uses.came(t); if (Object.keys(d).some(f => /^[hle]\d/.test(f))) a.renew.came(t); d.d ? a.rooms.show(t) : a.rooms.glow(t, 1); if (!t.base) for (const f of t.P?.T || []) if (f && a.shops.mesh.has(f)) a.rooms.glow(f, 1); } }
  at_felled(k, op, d, s, a) { if (op === '-') return; const id = isNaN(k) ? k : +k; if (s.felled.includes(id)) return; s.felled.push(id); a.city.felled.add(id); const t = a.world.trees.find(t => t.id === id); if (t && !t.gone) { a.yard.falls(t); } }
  at_fell(k, op, d, s) { const F = s.z.fell ??= []; if (d?.v && !F.some(f => f.join() === k)) F.push(listOf(d.v)); }
  at_inv(k, op, d, s) { if (op === '+') Net.count(s.inv, d); else if (d?.o) { for (const i in s.inv) delete s.inv[i]; Object.assign(s.inv, d.o); } }
  at_num(k, op, d, s) { if (op !== '+') return; if (d.water) s.water = max(0, s.water + d.water); if (d.gen) s.gen.fuel = max(0, s.gen.fuel + d.gen); }
  at_one(k, op, d, s, a) { if (!d) return; if (k === 'gen') s.gen.on = d.on || 0; if (k === 'shut') { const S = a.base.shutter; if ('open' in d) { if (S.open !== d.open) a.near(S.x, S.z, 40, v => a.snd.play('shut', v)); S.open = d.open; } if ('hp' in d) S.hp = d.hp; a.base.rebuild(); } if (k === 'boards') { Object.assign(s.boards, d); a.syncCond(); } if (k === 'boat' && d.p) { const p = this.boatWas = listOf(d.p); if (!this.boatBy && a.me.mode !== 'row') for (let i = 0; i < 3; i++) s.boat[i] = p[i]; } if (k === 'radio') a.setRadio(d.r || null); if (k === 'sky' && 'k' in d) { if (d.k) s.air_ = { k: d.k }; else delete s.air_; } if (k === 'dead' && 'v' in d) { a.opts.dead = d.v; if (!d.v) a.horde.clear(); a.draw_('opts'); } }
  // the server has put my changes in: from here on others may write over them
  acked({ n, low, at }) {
    for (const [K, m] of this.mine) { for (const [f, q] of m) if (q <= n) m.delete(f); if (!m.size) this.mine.delete(K); }
    // the exact number, once nothing of mine is on its way any more. What has changed here since the last look stays on top
    for (const c in at || {}) for (const k in at[c]) { const K = c + '|' + k, q = this.plus.get(K); if (q > n) continue; this.plus.delete(K); const S = this.sh.m[c].get(k), o = this.live(c, k); if (!S || !o) continue; for (const i in at[c][k]) { const v = at[c][k][i], more = (o.get(i) || 0) - (S.n[i] || 0); if (near(v, S.n[i] || 0, .0015)) continue; if (v) S.n[i] = v; else delete S.n[i]; o.set(i, max(0, v + more)); this.ui = 1; } }
    // somebody else was quicker: what he took and was no longer there leaves his bag again, and what found no heap to lie on comes back
    if (!low) return; const { sim, toast } = this.a, B = sim.s.bag; let gone = 0; for (const [c, , l] of low) { if (c === 'num') continue; for (const i in l) { if (l[i] > 0) gone = 1; const v = (B[i] || 0) - l[i]; if (v > 0) B[i] = round(v); else delete B[i]; } } if (gone) toast('Somebody else was quicker. Part of that was gone already.', 1); this.ui = 1; this.keep(1);
  }
  live(c, k) { const s = this.a.sim.s, o = c === 'inv' ? s.inv : c === 'piles' ? s.piles.find(p => p.id === k)?.o : c === 'box' ? s.box[k]?.i : c === 'bod' ? this.bod[k]?.i : null; if (o) return { get: i => o[i], set: (i, v) => { if (v) o[i] = v; else delete o[i]; } }; if (c === 'num') return { get: i => i === 'gen' ? s.gen.fuel : s.water, set: (i, v) => { if (i === 'gen') s.gen.fuel = v; else s.water = v; } }; return null; }

  // ---------- who is here ----------
  meet(p) { const { id, name, owner, guest, dead, bed, x, z, ...card } = p, had = this.who.get(id); if (had) this.others?.forget(had); const o = { id, name, owner, guest, dead, bed, off: dead && !bed ? 1 : 0, at: [x, z], card, snaps: [], v: 0, says: '', sayT: 0, deadT: dead ? 9 : 0 }; this.who.set(id, o); this.others?.dress(o); return o; }
  // the server speaks
  hear(m) {
    if (typeof m !== 'string') return this.bin(new DataView(m)); try { m = JSON.parse(m); } catch { return; } const { a } = this, p = this.who.get(m.id); this.heardT = performance.now(); switch (m.k) {
      case 'w': for (const q of m.p) this.got(q); break; case 'a': this.acked(m); break; case 'r': { const f = this.waits.get(m.q); this.waits.delete(m.q); f?.(m); break; }
      case 'in': this.meet(m.p); this.note(`${m.p.name} joined`); this.a.draw_('crew'); break; case 'out': if (p) { this.free(p); for (const q of [...a.bs, ...a.drive.list]) if (q.kb === m.id) q.on = q.kb = 0; this.others.forget(p); this.who.delete(m.id); this.note(`${p.name} left${m.why === 'line went dead' ? ', the line went dead' : ''}`); a.draw_('crew'); } break;
      case 'me': if (p) { Object.assign(p.card, m.o); this.others.dress(p, m.o); if (m.o.seat !== undefined) this.seated(p); } break; case 'say': this.said(m.id === this.id ? this.name : p?.name, m.t, p); break; case 'ev': this.event(p, m.o); break;
      case 'hit': { const q = a.horde.ids.get(m.z); if (q && !q.by) { const o = m.o; if (o.f) a.bows.ignite(q, min(12, +o.f || 0), m.id); else if (o.c) a.horde.grab(q, o.c === 2); else if (o.s) a.horde.stun(q, min(12, +o.s || 0)); else a.horde.strike(q, +o.d || 0, +o.x || 0, +o.z || 0, { knock: o.k, push: o.p, leg: o.l, from: m.id, side: o.y > 0 ? 1 : o.y < 0 ? -1 : 0, how: o.h & 3, end: o.e & 3, at: o.a & 3, bit: o.b & 15, sev: min(1, +o.v || 0), boom: min(1, +o.m || 0), crack: min(1, +o.r || 0), crush: min(1, +o.u || 0) }); } break; }
      case 'give': for (const z of m.z) a.horde.take(z); break; case 'zg': for (const id of m.z) { const q = a.horde.ids.get(id); if (q?.by) a.horde.drop(q); delete this.bod[id]; this.sh.m.bod.delete(String(id)); } break;
      case 'dead': if (p) { p.dead = true; p.deadT = 0; p.bed = null; p.off = 0; this.free(p); this.note(`${p.name} died`); if (!this.dead) { a.toast(`${p.name} died. Their body will be on its feet in a minute.`, 1); a.draw_('crew'); } } break;
      case 'bed': if (m.id === this.id) { this.bed = m.bed; a.death.busy = 0; } else if (p) { p.bed = m.bed; p.off = 0; p.at = [m.bed.at[0], m.bed.at[2]]; this.note(m.bed.home ? `${p.name} lies in their own bed` : `${p.name} is in ${m.bed.n}`); if (!this.dead) { if (!m.bed.home) a.toast(`${p.name} is in ${m.bed.n}, and up again in two minutes. Sooner if one of you gets them out of bed.`); a.draw_('crew'); } } break;
      case 'full': a.death.refused(); break; case 'back': if (p) { p.dead = false; p.bed = null; p.deadT = 0; p.snaps.length = 0; p.s = null; const by = m.by === this.id ? 'You' : m.by ? this.called(m.by) : ''; this.note(by ? `${by} got ${p.name} up` : `${p.name} is up again`); if (by === 'You') { a.toast(`${p.name} is up again. Weak, and with nothing on them.`); a.snd.play('done'); } a.draw_('crew'); } break; case 'wake': this.wake(m.by); break;
      case 'guest': if (m.id === this.id) { this.guest = m.on; a.toast(m.on ? 'You may use the garage now. Come and go as you like.' : 'You can no longer use the garage.', !m.on); a.sim.home = 0; } else if (p) p.guest = m.on; a.draw_('crew'); break; case 'keeper': this.keeperId = m.id; this.keeper = m.id === this.id; break; case 'people': this.people = m.l; a.draw_('crew'); break; case 'link': this.link = m.link; if (m.link) a.toast('Friends can join now. The link is under Friends.'); a.draw_('crew'); break;
      case 'clock': this.srv = m.day * DAY + m.min; this.rate = m.rate; for (const [id, x, z] of m.at) { const q = this.who.get(id); if (q) q.at = [x, z]; } break; case 'no': this.why = m.why; break; case 'last': this.keep(1); break; case 'bye': this.why = m.why; break;
    }
  }
  bin(v) {
    const t = v.getUint8(0); if (t === 1) { let i = 1; while (i + 3 < v.byteLength) { const n = v.getUint16(i, true), p = this.who.get(v.getUint8(i + 2)); if (p) this.others?.moved(p, new DataView(v.buffer, v.byteOffset + i + 2, min(n + 1, v.byteLength - i - 2))); i += n + 3; } return; }
    const { horde } = this.a; for (let i = 1; i + 28 <= v.byteLength; i += 28) { const z = horde.read(v, i); if (t === 3) horde.take(z); else horde.echo(z); }
  }
  // he sat down at a wheel, or got up from one
  seated(p) { const s = p.card.seat; if (p.veh) this.free(p); if (!s) return; if (s.k === 'boat') { this.boatBy = p.id; this.boatWas ??= this.a.sim.s.boat.slice(); p.veh = { boat: 1 }; return; } if (s.k === 'roll') { p.veh = { onroll: 1, t: s.t || { k: 'skate' } }; return; } if (s.k === 'pass') return; const q = this.vehicle(s); if (q) { q.by = p.id; p.veh = q; } }
  free(p) { const q = p.veh; p.veh = null; if (!q || q.onroll) return; if (q.boat) { this.boatBy = 0; Object.assign(this.a.boat, { guest: null, v: 0, turn: 0, amt: 0 }); return; } if (q.by !== p.id) return; q.by = 0; q.v = 0; q.dist = 0; q.steer = q.lean === undefined ? 0 : .32; q.air = 0; q.brake = 0; q.thr = 0; if (q.up !== undefined) q.up = 0; }
  // the motorcycle or car a seat belongs to
  vehicle(s) { return !s ? null : s.k === 'bike' || s.v === 'bike' ? this.a.bs[s.i] : this.a.drive.list.find(c => c.id === s.i) || null; }
  driver(q) { return q?.by ? this.who.get(q.by) : null; }

  // ---------- once a frame ----------
  // before anything is placed: the vehicles the others drive
  before(dt) { if (this.on && this.others) this.others.play(dt); }
  after(dt) { if (this.on && this.others) this.others.draw(dt); }
  // the hour is the same for all
  time(dt) { this.t += dt * this.rate; this.srv += dt * this.rate; const e = this.srv - this.t; if (abs(e) > 4) this.t = this.srv; else this.t += e * min(1, dt * 2); const s = this.a.sim.s; s.day = floor(this.t / DAY); s.min = this.t - s.day * DAY; }
  update(dt) {
    if (!this.on || !this.others) return; const { a } = this, { me, sim, horde } = a; if (this.dead) this.time(dt); if (this.lostC !== !!this.dead) document.body.classList.toggle('lost', this.lostC = !!this.dead); this.look(0, dt); this.others.tags(); if (!this.dead && (this.saveT -= dt) < 0) this.keep(1); this.card(dt); this.move(dt); this.shamble(dt); if ((this.pingT = (this.pingT ?? 5) - dt) < 0) { this.pingT = 5; this.send({ k: 'ping', t: 0 }); }
    if (this.ui && (this.uiT -= dt) < 0) { this.ui = 0; this.uiT = .3; if (!a.loot.drag?.on && /^(loot|bag|bench|build|cook)$/.test(a.panel)) a.draw(); } this.chat(dt);
    // bodies: two people do not stand in the same place
    if (me.mode === 'free' && !me.swim && !me.bed) for (const p of this.mates) { if (!p.on || p.card.seat || p.card.bed) continue; const dx = me.p.x - p.x, dz = me.p.z - p.z, d = hypot(dx, dz); if (d < .44 && d > 1e-3 && abs(me.p.y - p.y) < 1.2) { me.p.x += dx / d * (.44 - d) * min(1, dt * 8); me.p.z += dz / d * (.44 - d) * min(1, dt * 8); } }
  }
  // what the others have to know to draw him. Only what is new is sent
  card(dt) {
    if ((this.pubT -= dt) > 0) return; this.pubT = .12; const { a } = this, { me, sim, arms, carry, drive } = a, s = sim.s, A = me.act, chop = A?.key === 'chop' ? s.slots.indexOf(sim.can('chop')) : -1; const o = {
      look: me.bared || a.look(), ba: a.bath.wire, wt: round((s.wet || 0) * 5) / 5, sl: s.slots.map(i => i ? i.p ? `${i.k}:${i.p}` : i.k : 0), at: chop >= 0 ? chop : arms.held, h: a.holds || [], gt: a.strum.wire, lug: s.lug ? s.lug.k === 'pet' ? `pet:${s.lug.c}:0` : isRoll(s.lug) ? `${s.lug.k}:${s.lug.c || ''}:${s.lug.p || 0}` : s.lug.k : 0, hp: round(s.hp * 20) / 20, wn: s.wounds.filter(w => !w.on).length, dw: s.wounds.filter(w => !w.clean).length, zz: A?.kind === 'sleep' ? 1 : 0, bed: A?.bed || A?.seat ? 1 : 0, push: me.push && A?.key === 'heave' ? [me.push.id, me.push.s] : 0, mud: round((me.mud || 0) * 10) / 10, away: this.hid > 20 ? 1 : 0,
      seat: me.mode === 'ride' ? { k: 'bike', i: a.bs.indexOf(a.bike()) } : me.mode === 'drive' && drive.at ? { k: 'auto', i: drive.at.id } : me.mode === 'row' ? { k: 'boat' } : me.mode === 'roll' && s.roll ? { k: 'roll', t: { k: s.roll.k, c: s.roll.c, p: s.roll.p } } : me.bed ? { k: 'pass', of: me.bed.of, n: me.bed.n, x: round(me.bed.x * 20) / 20, z: round(me.bed.z * 20) / 20, a: round(me.bed.a * 8) / 8, c: 0, l: me.bed.l || 0 } : me.mode === 'pass' ? { k: 'pass', ...me.host, ...(me.host.n > 100 ? { x: round(me.host.x * 20) / 20, z: round(me.host.z * 20) / 20, a: round(me.host.a * 8) / 8 } : 0) } : 0,
    }; const d = {}; let n = 0; for (const k in o) { const t = JSON.stringify(o[k]); if (this.pub[k] !== t) { this.pub[k] = t; d[k] = o[k]; n = 1; } } if (n) this.send({ k: 'me', o: d });
  }
  move(dt) { if (this.dead || (this.moveT -= dt) > 0) return; const { me } = this.a, busy = me.wheels || me.bed || me.swing > 0 || me.mode === 'row', any = this.mates.length && min(...this.mates.map(p => hypot(p.at[0] - me.p.x, p.at[1] - me.p.z))) < 340; this.moveT = !any ? 1 : busy ? .066 : me.v > .1 || me.mode === 'act' || me.rdy > 0 ? .1 : .2; const b = this.others.pack(); if (b && this.line.ws.readyState === 1) this.line.ws.send(b); }
  // the dead he looks after, for whoever is close enough to see them
  shamble(dt) { if ((this.zT -= dt) > 0) return; this.zT = .2; this.zn = (this.zn || 0) + 1; const { horde } = this.a, L = this.mates; if (this.gone.length) { this.send({ k: 'zg', z: this.gone.splice(0, 200) }); } if (!L.length || this.dead) return; horde.share(L, this.zn % 5 === 0); }
  give(p, z) { this.send({ k: 'give', to: p.id, z }); }

  // ---------- things that happen ----------
  ev(o, x, z, r) { if (this.on) this.send({ k: 'ev', o, x, z, r }); }
  to(id, o) { if (this.on) this.send({ k: 'ev', to: id, o }); }
  noise(x, z, r, what) { if (!this.on || r < 5 || !this.who.size) return; const t = performance.now(); if (t - (this.shotT[what] || 0) < (what === 'shot' ? 60 : 450)) return; this.shotT[what] = t; this.ev({ t: 'n', x: round(x * 10) / 10, z: round(z * 10) / 10, r: round(r * 10) / 10, w: what }, x, z, r + 70); }
  event(p, o) {
    if (o?.t === 'ft') return this.a.settlers.told(o); if (!p || !o || this.a.pets.event(p, o) || this.a.bows.event(p, o) || this.a.bandits.event(p, o)) return; const { a } = this, { me, sim, horde, snd, fx, toast } = a; if (o.t === 'n') { horde.noise(o.x, o.z, min(60, +o.r || 0), 0, String(o.w), 1); a.echo(o.w, o.x, o.z); } else if (o.t === 'shot') { const V = o.a, W = o.b; if (Array.isArray(V) && Array.isArray(W)) { const from = a.fx3(V); fx.tracer(from, W); fx.muzzle(from, +o.y || 0, +o.p || 0, 1); a.shops.flash(from); a.near(from.x, from.z, 150, v => snd.play(['shot', 'boom', 'crack'].includes(o.s) ? o.s : 'shot', min(1, v * v))); if (W.length === 3 && W.every(Number.isFinite)) a.matter.bullet([from.x, from.y, from.z], W); } } else if (o.t === 'toss') a.toss.see(o); else if (o.t === 'jolt') { if (me.mode === 'pass' || me.bed) a.chassis.jolt(min(.6, +o.p || 0)); } else if (o.t === 'hurt') a.struck(o.by ? { name: String(o.by).slice(0, 24) } : p, o); else if (o.t === 'kill') { sim.s.z.kills++; sim.add('stress', -.02); } else if (o.t === 'aid') a.tended(p, o); else if (o.t === 'gone' && p.owner) { horde.clear(); horde.spawnT = 45; } else if (o.t === 'fetch' && p.owner && Number.isFinite(o.x + o.z)) { a.jump(o.x + 1.2, o.z + .4, Number.isFinite(o.y) ? o.y : undefined); toast(`${p.name} fetched you.`); } 
  }
  // ---------- dying, and the hospital ----------
  // what he had is on the body, and the body stays. He himself lies in a bed until his time is up or somebody comes
  fall() {
    const { a } = this; a.shed(); this.look(1); for (const k of this.held.keys()) this.send({ k: 'drop', key: k }); this.held.clear(); this.send({ k: 'died', kept: kept(personOf(a.sim.s)) }); this.dead = 1; this.bed = null; this.watch = 0; for (const q of a.horde.list) if (!q.by) Object.assign(q, { by: -1, age: 0, nx: q.x, nz: q.z, ny: q.yaw, nv: 0 });
  }
  // by: the friend who got him up, if there was one
  wake(by) {
    const { a } = this; this.dead = 0; this.bed = this.watching = null; a.death.wake(by && this.who.get(by)?.name); this.told = ''; this.keep(1);
  }

  // ---------- leaving, losing the line, a page out of sight ----------
  cut() { if (this.lost) return; this.lost = 1; const { a } = this, el = this.el.cut, quit = this.why && !/restart/.test(this.why); el.hidden = false; el.innerHTML = quit ? `<h2>${esc(this.why)}</h2><button data-n="again">Join again</button>` : `<h2>Connection lost</h2><p>${esc(this.why || 'Trying to get back in.')}</p>`; if (quit) return; let n = 0; const again = async () => { if (++n === 12) el.insertAdjacentHTML('beforeend', '<p>If it stays like this, the link may have changed. Ask for the new one. Your survivor is kept.</p>'); try { const r = await fetch('api/hello', { cache: 'no-store' }); if (r.ok) { sessionStorage.setItem('dead-idle-back', '1'); return location.reload(); } } catch { } setTimeout(again, 2000); }; setTimeout(again, 1200); }
  // a page nobody looks at gets no frames, so a worker keeps time and the others do not see him freeze
  idle() {
    this.hid = 0; let last = performance.now(); try { const w = this.worker = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),66)'], { type: 'text/javascript' }))); w.onmessage = () => { const now = performance.now(), d = min(1, (now - last) / 1000); last = now; if (!document.hidden) { this.hid = 0; return; } this.hid += d; this.a.pump(d); }; } catch { }
    addEventListener('pagehide', () => { this.look(1); this.keep(1); });
  }
  windows() {
    const mk = (id, h = '') => { const e = document.createElement('div'); e.id = id; e.innerHTML = h; document.body.append(e); return e; }, { a } = this; this.el = { names: mk('names'), chat: mk('chat', '<div id="log" role="log"></div><input id="say" type="text" maxlength="200" autocomplete="off" placeholder="Say something" aria-label="Say something" hidden>'), cut: mk('cut') }; this.el.cut.hidden = true;
    const I = this.el.say = document.getElementById('say'); this.el.log = document.getElementById('log'); I.addEventListener('keydown', e => { e.stopPropagation(); if (e.code === 'Enter' || e.code === 'NumpadEnter') { const t = I.value.trim(); if (t) this.send({ k: 'say', t }); this.talk(0); } if (e.code === 'Escape') this.talk(0); }); I.addEventListener('blur', () => this.talk(0)); this.el.cut.addEventListener('click', e => { if (e.target.dataset.n === 'again') location.reload(); });
    const m = document.createElement('button'); m.dataset.m = 'crew'; m.textContent = 'Friends'; document.getElementById('menu').insertBefore(m, document.querySelector('#menu [data-m=opts]'));
  }
  // ---------- talking ----------
  talk(on) { const I = this.el.say; if (on) { I.hidden = false; I.focus(); this.a.quiet(); } else if (!I.hidden) { I.value = ''; I.hidden = true; I.blur(); } this.el.chat.classList.toggle('open', !!on); }
  line_(h, c = '') { const d = document.createElement('p'); d.className = c; d.innerHTML = h; d.t = 14; this.el.log.append(d); while (this.el.log.children.length > 40) this.el.log.firstChild.remove(); this.el.log.scrollTop = 1e6; }
  said(n, t, p) { this.line_(`<b>${esc(n || '')}</b> ${esc(t)}`); if (p) { p.says = t; p.sayT = 7; } this.a.snd.play('ui', .6); }
  note(t) { this.line_(esc(t), 'sys'); }
  chat(dt) { for (const d of this.el.log.children) if (d.t > 0 && (d.t -= dt) <= 0) d.classList.add('old'); }
  // ---------- the list of people ----------
  page() {
    const { a, people } = this, { me } = a, card = p => { const d = hypot(p.at[0] - me.p.x, p.at[1] - me.p.z), pid = people.find(q => q.on === p.id)?.pid, S = [p.dead ? p.bed ? p.bed.home ? 'dead a moment ago, in their own bed' : `in bed in ${esc(p.bed.n)}` : 'dead' : metres(d) + ' away', p.card.zz ? 'asleep' : '', p.card.away ? 'not at the screen' : '', !p.dead && p.card.hp < .5 ? 'badly hurt' : p.card.wn ? 'bleeding' : ''].filter(Boolean).join(', '); return `<div class="row crew"><b>${esc(p.name)}</b><small>${S}</small><small>${p.owner ? 'The garage is theirs' : p.guest ? 'May use the garage' : 'Not let into the garage'}</small>${p.dead && p.bed && !this.dead ? `<div class="chips"><button data-a="crew" data-k="ward" data-v="${p.id}">Show me the way to the bed</button></div>` : ''}${this.owner && pid ? this.keys(pid, p) : ''}</div>`; };
    const here = [...this.who.values()].sort((p, q) => p.name.localeCompare(q.name)), off = people.filter(p => !p.on); return `<h3>Here now, ${here.length + 1} of ${this.most}</h3><div class="row crew"><b>${esc(this.name)}</b><small>You${this.owner ? '. The garage is yours' : this.guest ? '. You may use the garage' : '. The garage is not open to you'}</small></div>${here.map(card).join('')}${off.length && this.owner ? `<h3>Not here</h3>${off.map(p => `<div class="row crew"><b>${esc(p.name)}</b><small>${p.shut ? 'Shut out' : p.guest ? 'May use the garage' : 'Not let into the garage'}</small>${this.keys(p.pid, p, 1)}</div>`).join('')}` : ''}<h3>Asking friends in</h3><p>${this.link ? 'Send them this link. The password is in it.' : 'Send them this address and the password for friends.'} It has a place for ${this.most}.</p><div class="chips"><button data-a="crew" data-k="link">Copy the ${this.link ? 'link' : 'address'}</button></div><p id="addr">${esc(this.link || location.origin + location.pathname)}</p><h3>Talking</h3><p>${a.coarse ? '' : 'Enter opens the line, Enter again sends it. '}Everyone hears it, wherever they are.</p>${a.coarse ? '<div class="chips"><button data-a="crew" data-k="talk">Say something</button></div>' : ''}`;
  }
  keys(pid, p, off) { if (p.owner) return ''; const b = (k, t) => `<button data-a="crew" data-k="${k}" data-v="${pid}">${t}</button>`; return `<div class="chips">${p.guest ? b('unguest', 'Close the garage to them') : b('guest', 'Let into the garage')}${p.shut ? b('unshut', 'Let back in') : b('shut', off ? 'Shut out' : 'Send away')}${off ? b('free', 'Free the name') : ''}</div>`; }
  act(k, v) { if (k === 'ward') { const p = this.who.get(+v); if (p?.bed) this.a.point(p.bed.at[0], p.bed.at[2], `${p.name}, in bed`); this.a.closePanel(); } if (k === 'link') { const t = this.link || location.origin + location.pathname; navigator.clipboard?.writeText(t).then(() => this.a.toast('Copied.'), () => this.a.toast('Copy the address shown below.')); if (!navigator.clipboard) this.a.toast('Copy the address shown below.'); } if (k === 'talk') { this.a.closePanel(); this.talk(1); } if (k === 'guest' || k === 'unguest') this.send({ k: 'guest', pid: v, on: k === 'guest' }); if (k === 'shut' || k === 'unshut') this.send({ k: 'shut', pid: v, on: k === 'shut' }); if (k === 'free') { this.send({ k: 'free', pid: v }); this.a.toast('That name can be used from another browser now, with a new word.'); } }
}
// ---------- the door ----------
// name, password, the word that is only yours, and in. key: how the server knows this browser again. A link may bring the password after a #. Gives back the line, with everything it has said since
export async function door(server, { bring, fresh }) {
  const $ = i => document.getElementById(i), get = (s, k) => { try { return s.getItem(k); } catch { return null; } }, put = (s, k, v) => { try { s.setItem(k, v); } catch { } }, KEY = 'dead-idle-net'; let mine = {}; try { mine = JSON.parse(get(localStorage, KEY)) || {}; } catch { }
  mine.key ??= Array.from(crypto.getRandomValues(new Uint8Array(18)), b => b.toString(16).padStart(2, '0')).join(''); const back = get(sessionStorage, 'dead-idle-back'), T = $('title'), P = T.querySelector('p'), F = document.createElement('form'); try { sessionStorage.removeItem('dead-idle-back'); } catch { }
  P.textContent = `${server}: you and your friends on the same streets, day and night. The dead hear every one of you.`; $('start').hidden = true; F.id = 'join'; F.innerHTML = '<label>Your name<input type="text" name="name" maxlength="20" autocomplete="username" required></label><label>Password<input type="password" name="pw" autocomplete="current-password" required></label><label id="word">Your own word<input type="text" name="word" maxlength="60" autocomplete="off" autocapitalize="off" spellcheck="false"><small>Choose any word and remember it. With your name and this word you are the same survivor on another browser, or when the link changes.</small></label><button>Join</button>'; $('start').after(F); const S = $('save'), B = F.querySelector('button'), N = F.elements.namedItem('name'), W = F.elements.namedItem('pw'), O = F.elements.namedItem('word'), L = F.querySelector('#word'), say = (t, bad) => { S.textContent = t; S.classList.toggle('no', !!bad); }; N.value = mine.name || ''; W.value = get(sessionStorage, KEY) || ''; if (location.hash.length > 4) { try { W.value = decodeURIComponent(location.hash.slice(1)); put(sessionStorage, KEY, W.value); } catch { } history.replaceState(null, '', location.pathname + location.search); }
  const knows = () => { L.hidden = !!mine.word && N.value.trim() === mine.name; }; knows(); N.addEventListener('input', knows);
  const count = async () => { try { const r = await (await fetch('api/hello', { cache: 'no-store' })).json(); if (!S.textContent || S.dataset.c) { S.dataset.c = 1; S.textContent = !r.started ? 'Nobody has started this world yet. The owner joins first.' : r.here ? `${r.here} of ${r.most} here now.` : 'Nobody is here right now.'; } } catch { } }; count();
  return new Promise(done => {
    const line = { ws: null, hi: null, kept: [], on: null, off: null, shut: 0 }; let busy = 0;
    const begin = ws => {
      F.hidden = true; const D = document.createElement('div'); D.id = 'join'; D.innerHTML = '<h2>Begin the shared world</h2><label>Paste your save, to bring your garage along<textarea spellcheck="false" autocomplete="off"></textarea></label><small>In the game you play alone: Options, Copy this save. Your day, your garage, your motorcycles and everything in it come with you. Friends start on the beach.</small><div class="chips"><button data-n="bring">Begin with my garage</button><button data-n="new">Begin a new world</button></div>'; F.after(D); say('');
      D.addEventListener('click', e => { const n = e.target.dataset.n; if (!n) return; let g; if (n === 'new') g = fresh(); else { try { g = bring(JSON.parse(D.querySelector('textarea').value.trim())); if (!g.sim?.needs || !g.sim.bikes) throw 0; } catch { return say('That is not a save of this game. Copy the whole text and paste it again.', 1); } } const { world, person, clock } = split(g.sim); for (const b of D.querySelectorAll('button')) b.disabled = true; say('Setting it up'); ws.send(JSON.stringify({ k: 'start', plans: g.sim.plans, world, person, clock, look: g.look || stranger(), pos: g.pos })); line.redo = () => { for (const b of D.querySelectorAll('button')) b.disabled = false; }; });
    };
    const go = () => {
      if (busy) return; busy = 1; B.disabled = true; delete S.dataset.c; say('Joining'); let why = '', code = ''; const ws = line.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/`); ws.binaryType = 'arraybuffer'; ws.onopen = () => ws.send(JSON.stringify({ k: 'join', name: N.value.trim(), pw: W.value, word: L.hidden ? '' : O.value, key: mine.key }));
      ws.onmessage = e => {
        if (line.hi) { if (line.on) line.on(e.data); else line.kept.push(e.data); return; } if (typeof e.data !== 'string') return; const m = JSON.parse(e.data); if (m.k === 'no') { why = m.why; code = m.code; if (m.code === 'save') { say(m.why, 1); line.redo?.(); } } else if (m.k === 'start') begin(ws);
        else if (m.k === 'hi') { line.hi = m; mine.name = m.name; mine.word = m.word ? 1 : 0; put(localStorage, KEY, JSON.stringify(mine)); put(sessionStorage, KEY, W.value); F.remove(); $('join')?.remove(); say('Loading the streets'); done(line); }
      };
      ws.onclose = () => { if (line.hi) { line.shut = 1; line.off?.(); return; } busy = 0; B.disabled = false; F.hidden = false; F.parentNode.querySelector('div#join')?.remove(); say(why || 'The server does not answer.', 1); if (code === 'pw') { W.value = ''; W.focus(); } if (code === 'word') { mine.word = 0; knows(); O.focus(); O.select(); } if (back && !why) setTimeout(go, 2500); };
    };
    F.addEventListener('submit', e => { e.preventDefault(); go(); }); if (back && N.value && W.value) go(); else (N.value ? W : N).focus();
  });
}
const a_bare = b => !Object.keys(b.i).length && !b.w.length;
