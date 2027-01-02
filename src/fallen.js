// The body he leaves where he dies. It is a heap like any other, with who he was written on it (b), so nothing in it can be lost or taken twice.
// After a minute it gets up: his face, his clothes, his weapons on its back. It has to be put down before he gets his things back.
import * as THREE from 'three';
import { buildHis } from './corpse.js';
import { Arms } from './arms.js';
import { SLOT, wornIn } from './garb.js';
import { PACE } from './season.js';
const { hypot, abs, max, min, round } = Math, MARK = 0xFB;
// the number it has among the dead, the same in every game
const hash = t => { let h = 0x811c9dc5; for (const c of String(t)) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193); return (h ^ h >>> 24) & 0xffffff; }, numberOf = p => (MARK * 0x1000000 + hash(p.id)) >>> 0;
export const isHis = id => id >>> 24 === MARK;
// how much of a blow each piece of armour keeps off it
const ARMOUR = { vest: { plate: .34, police: .30, gend: .30 }, hat: { helm: .10, riot: .10 } };
export class Fallen {
  constructor(a) { this.a = a; this.t = 0; this.kinds = new Map(); }
  get piles() { return this.a.sim.s.piles; }
  // which heap one of the dead is
  pile(id) { return this.piles.find(p => p.b && numberOf(p) === id); }
  // what is still on it of what he wore
  look(p) { const l = { ...p.b.l }; if (!p.d) return l; for (const s in p.b.c || {}) if (!(p.o[p.b.c[s]] > 0) && SLOT[s]) { l[s] = 'none'; if (s === 'top') { l.patch = 'none'; l.hood = 'down'; } } return l; }
  // painted once, and again when somebody has taken clothes off it
  kind(id) {
    const had = this.kinds.get(id), p = this.pile(id) || had && { ...had.p, o: {}, d: 1 }; if (!p) return null; const l = this.look(p), sig = JSON.stringify(l); if (had?.sig === sig) { had.p = p; return had.K; } if (had) this.shed(had.K);
    const K = { ...buildHis(l), arm: min(.45, (ARMOUR.vest[l.vest] || 0) + (ARMOUR.hat[l.hat] || 0)) }; this.kinds.set(id, { K, sig, p }); return K;
  }
  shed(K) { this.a.gore.shed(K); K.geo.dispose(); K.mat.map?.dispose(); K.mat.dispose(); }
  // his weapons hang on it the way they did on him
  arm(q, p) {
    const F = Object.assign(Object.create(Arms.prototype), { a: { hero: { rig: q.b.rig, body: q.b.m, look: q.K.look, group: q.b.g }, props: this.a.props, sim: { s: { slots: [0, 1, 2, 3].map(i => { const w = p.b.w?.[i]; return w && Object.hasOwn(this.a.props, w.k) ? { k: w.k, p: +w.p || 0 } : null; }) } } }, hung: [null, null, null, null], ext: this.a.arms.ext, pic: {}, spilt: [], ray: new THREE.Raycaster(), t: 0, dur: 0, out: -1, in: -1 }); this.bare(q); if (!F.a.sim.s.slots.some(Boolean)) return; q.F = F; F.dress(); F.show(-1, -1, 0);
  }
  bare(q) { if (!q.F) return; for (const h of q.F.hung) if (h) { h.g.removeFromParent(); h.strap?.removeFromParent(); } q.F = null; }
  // he is still lying there himself: until he has a bed the body is his, unless it is time for it to get up
  held(p) { const { me, net, horde } = this.a; if (horde.now >= p.b.r) return false; if (!net.on) return !!me.dead && !me.ward && me.body === p.id; const o = net.who.get(p.b.i); return !!o?.dead && !o.bed && !o.off; }
  // is it up, or lying there, instead of him
  shows(id) { const p = this.piles.find(p => p.b && p.b.i === id && !p.d); return !!p && this.a.horde.ids.has(numberOf(p)); }
  mine() { const p = this.piles.find(p => p.id === this.a.me.body); return !!p && this.a.horde.ids.has(numberOf(p)); }
  update(dt) {
    if ((this.t -= dt) > 0) return; this.t = .4; const { a } = this, { horde, me, net, opts } = a, seen = new Set(); for (const p of this.piles) {
      if (!p.b || !p.id) continue; const id = numberOf(p), q = horde.ids.get(id), d = hypot(p.x - me.p.x, p.z - me.p.z); if (q || d < 80) seen.add(id);
      if (!q) { if (d > 58 || net.dead || !net.first(p.x, p.z) || !a.city.square(p.x, p.z)?.plan || this.held(p)) continue; this.rise(p, id); continue; }
      if (q.F === undefined) { q.F = null; this.arm(q, p); } if (q.by) { if (p.d && !q.F) continue; if (p.d) this.bare(q); continue; } if (!opts.dead && !p.d) this.felled(q);
      if (hypot(q.x - p.x, q.z - p.z) > 1.5 || abs(q.g - p.y) > 1) this.note(q, p); if (p.hp !== undefined ? abs(p.hp - q.hp) > 1 : q.hp < q.full - 1) p.hp = max(1, round(q.hp));
    }
    for (const q of horde.list) if (q.his && !q.looted && !this.pile(q.id)) q.looted = 1;
    // taken clothes are gone from it once he has shut the window
    for (const [id, o] of this.kinds) { if (!seen.has(id)) { if (horde.ids.has(id)) continue; this.shed(o.K); this.kinds.delete(id); continue; } const p = this.pile(id), q = horde.ids.get(id); if (p && !p.d || !q || a.panel === 'loot') continue; const K = this.kind(id); if (K !== q.K) { q.K = K; this.a.gore.fit(q); q.b.m.material = K.mat; q.still = 0; } }
  }
  note(q, p) { const r = v => round(v * 100) / 100; p.x = r(q.x); p.y = r(q.g); p.z = r(q.z); }
  // there it is: down until its minute is over, up and about after that, dead once it has been put down
  rise(p, id) {
    const { horde, opts } = this.a, left = (p.b.r - horde.now) / PACE, dead = p.d || !opts.dead; const q = horde.add(p.x, p.z, { id, g: p.y + .3, k: 0, his: 1, st: dead ? 'dead' : left > 0 ? 'down' : 'idle', t: dead ? 9 : 0, until: max(.5, left), front: hash(p.id) & 1, yaw: p.b.a || 0, hx: p.b.x ?? p.x, hz: p.b.z ?? p.z }); if (!q) return; q.full = 190; q.hp = p.hp ?? q.full; if (dead) q.aware = 0; q.F = null; this.arm(q, p); if (dead && !p.d) this.felled(q);
  }
  // put down for good: his weapons lie beside it, and the rest is on it
  felled(q) {
    const { a } = this, p = this.pile(q.id); if (!p || p.d) return; if (q.st !== 'dead') a.horde.go(q, 'dead', { front: 1, t: 9 }); this.note(q, p); (p.b.w || []).forEach((w, i) => { if (!w) return; const g = i * 1.7 + p.x; a.carry.add({ ...w, id: undefined, x: q.x + Math.sin(g) * .75, y: q.g, z: q.z + Math.cos(g) * .75, a: g }); }); p.b = { ...p.b, w: [] }; p.d = 1; delete p.hp; this.bare(q); a.save();
  }
  // whose it is, as he is called here
  name(p) { const { net } = this.a; return p.b.n && !(net.on && p.b.n === net.name) && net.on ? `${p.b.n}'s body` : 'His own body'; }
  word(q) { const p = q.his && this.pile(q.id); return p ? `Search ${this.name(p).replace('His', 'his')}` : 'Search the body'; }
  // what is left of his clothes, and whether there are enough of them to be worth putting on in one go
  clothes(p) { return p.d ? Object.entries(p.b.c || {}).filter(([, id]) => p.o[id] > 0) : []; }
  // his own clothes back on, all of them. What he has on now stays here instead
  dress(p) {
    const { a } = this, o = {}, now = a.dress.l; for (const [s, id] of this.clothes(p)) { const [, v, c] = id.split('.'), old = wornIn(now, s); if (old && now.gear !== 'all') p.o[old] = (p.o[old] || 0) + 1; else if (old && s === 'gear') continue; if (!--p.o[id]) delete p.o[id]; o[s] = v; if (c) o[s + 'Col'] = c; if (s === 'top') { o.patch = p.b.l.patch || 'none'; o.hood = 'down'; } }
    a.restyle(o); a.snd.play('stuff'); a.toast('Dressed the way he was.');
  }
  // the last thing is off it
  empty(p) { const L = this.piles, i = L.indexOf(p); if (i >= 0) L.splice(i, 1); }
}
