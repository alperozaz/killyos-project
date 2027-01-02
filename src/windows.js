// The windows of every building: glass that breaks, curtains that are drawn or taken down, boards nailed across, and a way in or out for him and for the dead.
import { LAYER as L } from './facade.js';
import * as THREE from 'three';
import { local as toLocal, global as toWorld } from './shops.js';
import { ironed, barred } from './blocks.js';
import { wallAt, wallOf, outOf, root } from './inside.js';
import { listed } from './sim.js';
import { VAULT, PEER } from './anims.js';
const { min, max, abs, hypot, floor, round, ceil, sin, cos, PI, random } = Math, H = (a, b = 0, c = 0) => { const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return v - floor(v); }, lin = s => new THREE.Color(s).toArray();
const DRAPE = ['#a8937a', '#7a4a44', '#5f7280', '#8a8f6a', '#c9bda0'], WOOD = ['#9e7845', '#8f6c3e', '#aa8350'], HOLD = 45, GLASS = 16;
// every opening of a front from foot to head; the ones that reach the floor are doors
export const gape = s => s.gape || s.holes.map(([a, b, lo, hi]) => [a, b, max(0, lo), hi]);
// ---------- how they look from inside: rods, cloth and boards ----------
export function hang(q, s, y, wid) {
  if (!s.panes) return; let p, A; const bx = (u, v, w, d, y0, h, c, l = L.white) => { const [x, z] = wallAt(s, p, u, v); q.box(x - s.x, y + y0, z - s.z, w, h, d, A, lin(c), l, l); }, own = DRAPE[H(s.x, s.z, 29.9) * 5 | 0], dark = c => '#' + [1, 3, 5].map(i => round(parseInt(c.slice(i, i + 2), 16) * .82).toString(16).padStart(2, '0')).join('');
  for (p of s.panes) {
    const { i, a, b, lo, hi, u, w, n, W, F } = p; if (!W.b && !W.k) continue; A = outOf(s, p); wid(!F ? 3 : F.a === 'v' ? F.o < 0 ? 0 : 1 : F.o < 0 ? 3 : 2);
    for (let r = 0; r < W.b; r++) { const y0 = (n > 1 || lo < .6 ? [1.30, .72, 1.88] : [lo + .52, lo + .10, lo + .94])[r]; for (let k = 0; k < n; k++) bx(a + w * (k + .5) / n + (H(s.x, i, r) - .5) * .08, .03 + (k % 2) * .03, w / n + (n > 1 ? .16 : .36), .035, y0 + (H(s.z, r, k) - .5) * .06, .16, WOOD[(r + k + i) % 3], L.fwood); }
    if (!W.k) continue; const top = min(hi + .1, 2.52), foot = lo > .6 ? lo - .5 : .12, c = W.k === 2 ? ['#cfc9ba', '#b9c2c4', '#c8b8a8'][H(s.x, i, 5) * 3 | 0] : own, d = dark(c), v = W.b ? .165 : .13;
    if (W.k === 1) bx(u, v, w + .5, .03, top, .03, '#6a5a44');
    if (W.k === 2) { if (W.c) { bx(u, v - .02, w + .22, .02, lo > .6 ? lo - .16 : .2, top - (lo > .6 ? lo - .16 : .2), c); for (const e of [-.3, .02, .33]) bx(u + e * w, v - .012, .03, .02, lo > .6 ? lo - .1 : .3, top - (lo > .6 ? lo : .4), d); } else for (let k = 0; k < 3; k++) bx(a - .06 + k * .07, v + (k % 2) * .02, .07, .05, foot + .2, top - foot - .2, k % 2 ? d : c); continue; }
    if (W.c) { const m = round((w + .3) / .105); for (let k = 0; k < m; k++) bx(a - .15 + (w + .3) * (k + .5) / m, v + (k % 2 ? .012 : -.012), (w + .3) / m + .012, .035, foot, top - foot, k % 2 ? d : c); }
    else for (const e of [a - .1, b + .1]) for (let k = 0; k < 3; k++) bx(e + (k - 1) * .09, v + (k % 2) * .02, .085, .05, foot, top - foot, k % 2 ? d : c);
  } wid(-1);
}
// the glass itself. seg(window, from, to, foot, head, uv, layer, tint, how far out at either end)
export function glaze(s, seg) {
  for (const p of s.panes || []) {
    const { a, b, lo, hi, W } = p; if (W.g > 1) continue;
    if (dom(s, p)) { const l = W.g ? L.shard : [L.pane[0], 1], t = [1, 1, 1]; if (W.o) { const h = (b - a) / 2 - .06; seg(p, a + .06, a + .16, lo + .06, hi - .06, [0, 0, .5, 1], l, t, .06, .06 - h); seg(p, b - .16, b - .06, lo + .06, hi - .06, [.5, 0, 1, 1], l, t, .06 - h, .06); } else seg(p, a, b, lo, hi, [0, 0, 1, 1], l, t, .1, .1); continue; }
    const n = max(1, round((b - a) / 2.2)); for (let k = 0; k < n; k++) if (!W.g || H(s.x, k, a) >= .25) seg(p, a + (b - a) * k / n, a + (b - a) * (k + 1) / n, lo, 2.52, [k, 0, k + 1, 1], W.g ? L.shard : L.pane);
  }
}
// an ordinary window, not the shopfront
const dom = (s, p) => s.k === 'home' || !!p.F;
// more than this from the ground up to the floor inside, and the sill is out of reach
const HIGH = 1.5;
const blind = W => W.c && W.k || W.b > 2;
export class Windows {
  constructor(a, city) { Object.assign(this, { a, c: city, bl: new Map(), fresh: new Map(), ver: 0 }); city.windowed = s => this.sync(s); }
  // the windows of a place: { i, a, b: from and to along its wall, lo, hi, u: the middle, w: width, n: planks to a row, iron: bars outside, F: which wall, when it is not the front }
  of(s) { if (!s.holes) return []; if (s.ope?.of === s.holes) return s.ope; const o = []; gape(s).forEach(([a, b, lo, hi], i) => { if (lo > .1 && b - a > .5) o.push({ i: s.ids?.[i] ?? i, a, b, lo, hi, u: (a + b) / 2, w: b - a, n: s.k === 'home' ? 1 : max(1, round((b - a) / 1.6)), iron: s.k === 'home' && ironed(s, s.cz, a + s.off) }); }); for (const w of s.wins || []) o.push({ i: w.i, a: w.at - w.w / 2, b: w.at + w.w / 2, lo: w.lo, hi: w.hi, u: w.at, w: w.w, n: 1, iron: barred(s, w), F: w.F }); o.of = s.holes; return s.ope = o; }
  // c: curtain drawn. k: 0 none, 1 a curtain, 2 a bed sheet. g: 0 whole, 1 broken, 2 no glass left. o: opened. b: boards. hp: what the next blow has to get through
  at(s, i) { const r = this.a.rooms.at(s)['n' + i]; if (r) return r; const k = `${s.id}.${s.st}.${i}`; let f = this.fresh.get(k); if (!f) { const p = this.of(s).find(p => p.i === i), home = s.k === 'home', e = p.F ? i * .37 + (s.lv || 0) * 1.9 : s.off || 0, K = (home && (!s.use || s.use === 'home') || s.lv) && p.lo < 1 && H(s.x + p.a + e, s.z, 61) < .84 ? 1 : 0; this.fresh.set(k, f = { c: K && H(s.x + p.a + e, s.z, 62) < .2 ? 1 : 0, k: K, g: p.F ? s.st === 1 && H(s.x, p.a + e, 63) < .3 ? 1 : 0 : s.k === 'fire' ? 2 : s.st !== 1 ? 0 : home && H(s.x, p.a + e, 3) <= .4 ? 2 : 1, o: 0, b: 0, hp: GLASS }); } return f; }
  own(s, i) { const r = this.a.rooms.of(s), k = 'n' + i; return r[k] ??= { ...this.at(s, i) }; }
  // what can be seen through and reached through, worked out again whenever something about them changes
  sync(s) {
    if (!s.holes) return; s.panes = this.of(s).map(p => ({ ...p, W: this.at(s, p.i) })); const D = gape(s).filter(([, , lo]) => lo <= .1).map(([a, b]) => [a, b]); s.see = s.shut ? [] : [...D]; s.arm = s.shut ? [] : [...D];
    for (const p of s.panes) { if (!blind(p.W) || s.peek === p.i) s.see.push([p.a, p.b, p.F]); if ((p.W.g || p.W.o) && p.W.b < 3 && !(p.W.c && p.W.k)) s.arm.push([p.a, p.b, p.F]); }
  }
  show(s, quiet) { this.sync(s); this.ver++; this.c.ver++; this.a.shops.redraw(s, 1); if (!quiet) this.a.save(); }
  // another player did something to one of them. d: the fields that came in
  came(s, d) { const L = (s.panes || []).filter(p => 'n' + p.i in d); if (!L.length) return; const { me, snd } = this.a; for (const p of L) if (this.at(s, p.i).g === 1 && !p.W.g) { const [x, z] = wallAt(s, p, p.u, 0), e = hypot(x - me.p.x, z - me.p.z); if (e < 40) snd.by({ x, z, y: s.y }).play('glass', max(.1, 1 - e / 40)); } this.show(s, 1); }
  // ---------- getting through ----------
  gone(W) { return W.g > 0 || W.o; }
  passable(p, W) { return this.gone(W) && !W.b && !p.iron; }
  // where one stands on either side of it. in: the nearest bit of floor
  // how far the floor inside lies above the ground outside it
  above(s, p) { if (p.hi_ === undefined) { const [x, z] = this.outer(s, p); p.hi_ = s.y - this.c.land(x, z); } return p.hi_; }
  outer(s, p) { return wallAt(s, p, p.u, -.62 - (p.F?.ins || 0)); }
  inner(s, p) { const R = this.a.rooms; if (p.fit !== s.fit) { p.fit = s.fit; const G = R.grid(s), k = R.cell(s, G, ...toLocal(s, ...wallAt(s, p, p.u, .5)), 1.9); p.in = k < 0 ? null : toWorld(s, ...R.mid(s, G, k)); } return p.in; }
  // the way in (or out) one of the dead picks: the door, or whichever window gives soonest. null: the door
  entry(q, tx, tz, ty) {
    if (q.crawl) return null; const t = this.a.horde.clock, k = q.ent; if (k && t < k.t && k.v === this.ver) return k.o; const o = this.pick(q, tx, tz, ty); q.ent = { t: t + .5 + random() * .3, v: this.ver, o }; return o;
  }
  pick(q, tx, tz, ty) {
    const { c } = this, s0 = c.room(q.x, q.z, .05, q.g), s1 = c.room(tx, tz, .05, ty); if (s0 === s1 || s0 && s1 || s0?.base) return null; const s = root(s0 || s1), [u, v] = toLocal(s, q.x, q.z), out = !s0, d = this.a.rooms.door(s), was = q.ent?.o, near = p => { const w = this.inner(s, p); if (!w || out) return w; const [a, b] = wallOf(s, p, w[0], w[1]); return abs(a - p.u) < .9 && b < 1.3; };
    if (out && (abs(s.mx - q.x) > s.mr + 2.4 || abs(s.mz - q.z) > s.mr + 2.4)) return null; let best = abs(u - s.u) + (out ? max(0, v) : max(0, v - 1)) + (s.shut ? 7 + d.b * 7 : 0), hit = null;
    for (const p of this.of(s)) { if (p.iron || this.above(s, p) > HIGH) continue; const [a, b] = wallOf(s, p, q.x, q.z), o = b + (p.F?.ins || 0); if (out && (o > 0 || o < -2.4)) continue; const W = this.at(s, p.i), n = abs(a - p.u) + (out ? 0 : max(1, b)) + (this.gone(W) ? 2.6 : 9) + W.b * 7 - (was?.p.i === p.i ? 2.5 : 0); if (n < best && near(p)) { best = n; hit = p; } }
    if (!hit) return null; const O = this.outer(s, hit), I = this.inner(s, hit); return { s, p: hit, out, from: out ? O : I, to: out ? I : O };
  }
  // the same shape as a piece of the yard's walls, for them to beat on
  block(s, p) { const k = `${s.id}|${p.i}`; let q = this.bl.get(k); if (!q) { const [x, z] = wallAt(s, p, p.u, 0); this.bl.set(k, q = { t: 'door', win: 1, rooms: this, x, z, lv: 1, r: 0, hp: 1 }); } q.s = s; q.p = p; return q; }
  solid(q) { const W = this.at(q.s, q.p.i); return W.b > 0 || !this.gone(W); }
  hit(q, d) {
    const { s, p } = q, W = this.own(s, p.i); W.hp -= d; if (W.hp > 0) return false; if (!this.gone(W)) { this.crack(s, p, 1); W.hp = HOLD; return !W.b; } if (W.b > 0) { W.b--; W.hp = HOLD; this.show(s); return !W.b; } return true;
  }
  // the glass goes. how loud, and who did it
  crack(s, p, near) {
    const { a } = this, W = this.own(s, p.i), [x, z] = wallAt(s, p, p.u, 0), A = outOf(s, p), e = hypot(x - a.me.p.x, z - a.me.p.z); if (W.g) return; W.g = 1; W.hp = HOLD; a.snd.by({ x, z, y: s.y }).play('glass', max(.12, 1.1 - e / 34)); a.fx.burst('glass', x, s.y + (p.lo + p.hi) / 2, z, -sin(A) * .4, -cos(A) * .4, p.w > 2 ? 26 : 16, .7); a.horde.noise(x, z, near ? 9 : 20, near ? .04 : .3, 'glass'); if (s.open) this.show(s);
  }
  // whatever flies from one place to the other and has a whole pane in its way: { s, p, x, z, t } of the first one. arm: broken ones count too
  cross(x0, z0, x1, z1, y0, y1, all) {
    let best = null; const inn = this.a.shops.in; for (const c of this.c.around(x0, z0, 30)) for (const S of c.shops) {
      if (!S.holes || !S.rects || !S.open && S.k !== 'home' || abs(S.mx - x0) > 34 + S.mr || abs(S.mz - z0) > 34 + S.mr) continue; const s = inn?.base === S ? inn : S, [u0, v0] = toLocal(s, x0, z0), [u1, v1] = toLocal(s, x1, z1);
      for (const p of this.of(s)) { const F = p.F, c = F ? F.c : 0, [a0, b0, a1, b1] = F?.a === 'v' ? [v0, u0 - c, v1, u1 - c] : [u0, v0 - c, u1, v1 - c]; if (b0 > 0 === b1 > 0) continue; const t = b0 / (b0 - b1), u = a0 + (a1 - a0) * t; if (u < p.a || u > p.b || best && best.t < t) continue; const y = y0 + (y1 - y0) * t - s.y; if (y0 !== undefined && (y < p.lo || y > p.hi)) continue; const W = this.at(s, p.i); if (!all && this.gone(W)) continue; best = { s, p, W, t, x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t }; }
    } return best;
  }
  // a weapon swung at one: true when the glass took it
  struck(yaw, R) { const { me } = this.a, h = this.cross(me.p.x, me.p.z, me.p.x + sin(yaw) * R, me.p.z + cos(yaw) * R); if (!h || h.W.b && h.s === this.a.shops.in) return 0; this.force(h.s); this.crack(h.s, h.p); return 1; }
  // a bullet on its way from p to where it ended up, [x, y, z]
  shot(p, to) { for (let n = 0; n < 2; n++) { const h = this.cross(p.x, p.z, to[0], to[2], p.y, to[1]); if (!h) return; this.force(h.s); this.crack(h.s, h.p); } }
  // a house nobody has been in yet: the front door is still locked, but someone is getting in another way
  force(s) { const { a, c } = this; s = root(s); if (s.open) return; a.shops.book(s.id)[0] = 1; Object.assign(a.rooms.own(s), { c: 1, b: 0, hp: 60, br: 0 }); c.redo(s); }
  // ---------- what he can do with one ----------
  inn(s) { const { p } = this.a.me; return this.c.room(p.x, p.z, .05, p.y) === s; }
  name(s, p) { const W = this.at(s, p.i), t = dom(s, p) ? 'Window' : 'Shop window'; return `${t}${W.b ? `, ${W.b} board${W.b > 1 ? 's' : ''} up` : W.g ? ', broken' : W.o ? ', open' : ''}`; }
  label(s, p) { const W = this.at(s, p.i), inn = this.inn(s); if (inn && W.k) return W.c ? 'Open the curtains' : 'Draw the curtains'; if (this.passable(p, W)) return inn ? this.above(s, p) > 1.6 ? 'Climb out and drop to the ground' : 'Climb out of the window' : this.above(s, p) > HIGH ? this.name(s, p) : 'Climb in through the window'; return this.name(s, p); }
  // a window he stands at, for the use key
  spot(s, u, v, put) {
    if (s.rects && (abs(u) > s.w / 2 + 1.8 || v < -1.8 || v > s.d + 1.8)) return; let inn; for (const p of this.of(s)) { const F = p.F, [a, b] = !F ? [u, v] : F.a === 'u' ? [u, (F.c - v) * F.o] : [v, (F.c - u) * F.o], o = b < 0 ? min(0, b + (F?.ins || 0)) : b; if (a < p.a - .1 || a > p.b + .1 || o > .95 || o < -.95) continue; if ((inn ??= this.inn(s)) !== b > 0) continue; put(abs(o) + .42, { id: 'pane', s, p, label: this.label(s, p) }); return; }
  }
  use(o) { const { s, p } = o, W = this.at(s, p.i); if (o.how) return this.act(s, p, o.how, o); if (this.inn(s) && W.k) return this.act(s, p, 'draw'); if (this.passable(p, W)) return this.climb(s, p); this.a.list(o); }
  cost(s, p) { return { plank: p.n, nails: 4 * p.n }; }
  cloths(p) { return max(1, round(p.w / 2.2)); }
  choices({ s, p }, add) {
    const { a } = this, { sim } = a, W = this.at(s, p.i), inn = this.inn(s), go = (how, x) => () => this.act(s, p, how, x), need = c => sim.has(c) ? '' : `Needs ${listed(c)}`, B = this.cost(s, p), m = this.cloths(p), home = dom(s, p), up = this.above(s, p), high = inn ? up > 4.6 : up > HIGH, crow = sim.worn('crowbar') ? '' : sim.owns('crowbar') ? 'The crowbar hangs on the wall at home' : 'Needs a crowbar', out = 'Only from the inside', cloth = W.k === 2 ? 'the sheet' : 'the curtains';
    if (W.k) { add(W.c ? `Open ${cloth}` : `Draw ${cloth}`, go('draw'), { sub: W.c ? '' : 'Nobody sees in, and he cannot see out', no: inn ? '' : out }); if (inn && blind(W) && W.b < 3) add('Peek out past the edge', go('peek'), { sub: 'As long as he stands there' }); add(`Take ${cloth} down`, go('down'), { sub: `Gives ${listed({ [W.k === 2 ? 'linen' : 'curtain']: m })}. Cloth for a bag or for rags`, no: inn ? '' : out }); }
    else { const N = home ? {} : { nails: 2 * m }; let n = 0; for (const [k, t] of [['curtain', 'Hang curtains'], ['linen', 'Nail a bed sheet over it']]) if (sim.n(k)) { n = 1; const c = { [k]: m, ...N, ...(k === 'linen' ? { nails: 2 * m } : 0) }; add(t, go('hang', { k, c }), { sub: listed(c), no: inn ? need(c) : out }); } if (!n && inn) add('Cover it', null, { no: 'Needs a curtain or a bed sheet' }); }
    if (home && !W.g) add(W.o ? 'Shut it' : 'Open it', go('sash'), { sub: W.o ? '' : 'Wide enough to climb through', no: !inn && !W.o ? 'It is latched on the inside' : W.b ? 'Boards are in the way' : '' });
    add(inn ? 'Climb out' : 'Climb in', go('climb'), { sub: inn && up > 1.6 ? `${up > 3.4 ? 'Four' : up > 2.5 ? 'Three' : 'Two'} metres down. It will hurt` : W.g === 1 ? 'There is still glass in the frame. It cuts' : '', no: high ? inn ? 'Nobody walks away from a drop like that' : 'The sill is out of reach from down here' : p.iron ? 'Iron bars across it' : W.b ? 'Boards are in the way' : !this.gone(W) ? home ? 'It is shut' : 'The glass is whole' : '' });
    add(W.b ? 'Nail another board across' : 'Nail a board across', go('board'), { sub: `${listed(B)}${W.b === 2 ? '. Nothing sees in or out after this one' : ''}`, no: !inn ? out : W.b > 2 ? 'Boarded up tight' : need(B) }); if (W.b) { if (inn) add('Pull a board off', go('off'), { sub: 'Gives the wood back' }); else add('Lever a board out of the frame', go('tear'), { sub: 'Crowbar. Heard 14 m off', no: p.iron ? 'Iron bars across it' : crow || (W.g ? '' : 'The glass is in front of it') }); }
    if (!inn && home && !W.g && !W.o && !p.iron) add('Lever it open', go('lever'), { sub: 'Crowbar. Heard 5 m off', no: W.b ? 'Boards are behind it' : crow }); if (!inn && !W.g && !W.b) { const k = a.toss.list()[0]; add('Throw something at it', () => a.toss.toggle(), { sub: k ? 'From as far off as he likes. Point and click' : '', no: k ? '' : 'Nothing to throw. A bottle or a stone would do' }); } if (!W.g) add('Smash the glass', go('smash'), { sub: 'Heard 20 m off, and it draws them' }); if (W.g === 1) add('Knock the last glass out', go('knock'), { sub: 'Safe to climb through after that. Heard 8 m off' });
    // new glass, and glass for another window
    if (W.g) { const c = { pane: m, nails: 4 * m }; add('Put new glass in', go('glaze', { c }), { sub: listed(c), no: !inn ? out : W.b ? 'Boards are in the way' : need(c) }); } else if (home && !W.b && inn && !W.o) add('Take the pane out', go('unglaze'), { sub: `Gives ${listed({ pane: m })}, in one piece`, no: a.uses.cutter || sim.n('driver') ? '' : 'Needs a knife, a screwdriver or tools' });
    return [p.iron ? 'Iron bars outside' : '', W.g > 1 ? 'No glass in it' : W.g ? 'Broken' : W.o ? 'Open' : home ? 'Shut' : 'Whole', W.b ? `${W.b} of 3 boards up` : '', W.k ? `${W.k === 2 ? 'sheet' : 'curtains'} ${W.c ? 'drawn' : 'open'}` : ''].filter(Boolean).join(', ').toLowerCase().replace(/^./, c => c.toUpperCase());
  }
  stand(s, p, inn) { const q = inn ? this.inner(s, p) : this.outer(s, p); if (!q) return null; const [x, z] = wallAt(s, p, p.u, 0); return [q[0], q[1], Math.atan2(x - q[0], z - q[1])]; }
  act(s, p, how, x = {}) {
    const { a } = this, { sim, me } = a, inn = this.inn(s), st = this.stand(s, p, inn), W = this.at(s, p.i), get = () => this.own(s, p.i); if (!st) return a.toast('He cannot get to it with that in the way.', 1); if (how === 'climb') return this.climb(s, p);
    const work = (dur, bar, end, key = 'drape', o = {}) => a.go(st, () => { const k = /^Claw/.test(bar) ? 'build' : /^Crowbar|^Knock/.test(bar) ? 'pry' : / the window$/.test(bar) ? null : 'craft'; a.perform(key, { dur: dur / sim.rate(k), skill: k, kind: 'work', bar, ...o, end: () => { a.free(); end(get()); if (s.open) this.show(s); a.draw(); a.save(); } }); }), m = this.cloths(p), item = W.k === 2 ? 'linen' : 'curtain';
    if (how === 'draw') return a.go(st, () => a.perform('drape', { dur: .75, kind: 'work', hush: 1, end: () => { const q = get(); q.c = q.c ? 0 : 1; a.snd.play('rustle', 1); a.free(); this.show(s); a.draw(); } }));
    if (how === 'peek') return a.go(st, () => { PEER.y = 1.5; PEER.z = .3; PEER.low = 0; s.peek = p.i; this.sync(s); this.c.ver++; a.toast('He holds the edge back and looks out.'); a.perform('peer', { loop: 1, hush: 1, kind: 'look', off: () => { delete s.peek; this.sync(s); this.c.ver++; } }); });
    if (how === 'down') return work(2.4 * m, 'Taking it down', q => { sim.give({ [item]: m }); q.k = q.c = 0; a.snd.play('tear', .4); }); if (how === 'hang') return work(2.6 * m, x.k === 'linen' ? 'Claw hammer: nailing the sheet up' : 'Hanging the curtains', q => { if (!sim.has(x.c)) return; sim.take(x.c); q.k = x.k === 'linen' ? 2 : 1; q.c = 1; a.snd.play('rustle'); }, x.k === 'linen' ? 'nail' : 'drape');
    if (how === 'sash') return work(.9, W.o ? 'Shutting the window' : 'Opening the window', q => { q.o = q.o ? 0 : 1; q.hp = GLASS; a.snd.play('lid', .5); });
    if (how === 'glaze') { const c = x.c; return work(5 * m, 'Setting new glass', q => { if (!q.g || q.b || !sim.has(c)) return; sim.take(c); q.g = q.o = 0; q.hp = GLASS; sim.did('build', 1.5); sim.add('sad', -.03); a.toast('Whole again. No more draught.'); }); }
    if (how === 'unglaze') return work(4 * m, 'Easing the glass out', q => { if (q.g || q.b) return; q.g = 2; q.o = 0; q.hp = HOLD; sim.give({ pane: m }); });
    if (how === 'board') { const B = this.cost(s, p); if (!sim.has(B)) return a.toast(`Needs ${listed(B)}.`, 1); return work(3.4 * max(1, p.n * .7), `Claw hammer: board ${W.b + 1} of 3`, q => { if (!sim.has(B) || q.b > 2) return; sim.take(B); q.b++; q.hp = q.g || q.o ? HOLD : GLASS; if (q.o && !q.g) q.o = 0; sim.add('stress', -.05); }, 'nail'); }
    if (how === 'off') return work(2.2, 'Claw hammer: pulling a board off', q => { if (q.b > 0) { q.b--; sim.give({ plank: p.n, nails: 2 * p.n }); } }, 'pryw');
    if (how === 'tear') { if (!sim.worn('crowbar')) return a.toast('Needs a crowbar.', 1); return work(4.2, 'Crowbar: levering a board out', q => { if (q.b > 0) { q.b--; q.hp = HOLD; } a.snd.play('crash', .5); a.horde.noise(st[0], st[1], 14 * (1 - .4 * sim.skill('pry')), .1, 'crash'); a.fight.wear(.008, 'crowbar'); }, 'pry'); }
    if (how === 'lever') { if (!sim.worn('crowbar')) return a.toast('Needs a crowbar.', 1); return work(4.4, 'Crowbar: levering the window open', () => { this.force(s); const q = get(); q.o = 1; a.horde.noise(st[0], st[1], 5 * (1 - .4 * sim.skill('pry')), 0, 'crash'); a.fight.wear(.005, 'crowbar'); a.toast('The latch gives. Quiet enough.'); if (s.open) this.show(s); }, 'pry'); }
    if (how === 'smash') { const bare = !sim.item; return a.go(st, () => { let done = 0; a.perform(bare ? 'shove' : 'swing', { dur: bare ? .8 : .95, kind: 'work', hush: 1, tick: u => { if (done || u < .5) return; done = 1; this.force(s); this.crack(s, p); if (bare) this.cut(.45, 'Glass in his hand.'); }, end: () => { a.free(); a.draw(); a.save(); } }); }); }
    if (how === 'knock') return work(2.4, 'Knocking the glass out of the frame', q => { q.g = 2; q.hp = HOLD; a.snd.play('glass', .4); a.horde.noise(st[0], st[1], 8, .03, 'glass'); }, 'pry');
  }
  // glass and skin. gloves take most of it
  cut(odds, say) { const { a } = this, g = a.look().gloves; if (random() > odds * (g === 'leather' || g === 'moto' ? .12 : g === 'none' ? 1 : .7)) return; a.sim.wound('cut', random() < .5 ? 'left hand' : 'right hand'); a.sim.add('pain', .06); a.snd.play('oof', .6); a.toast(say, 1); }
  // down from the floor above
  fell(at) { const { a } = this, { sim } = a; a.snd.play('thud', 1); a.snd.play('oof', .9); a.horde.noise(at[0], at[1], 12, .05, 'thud'); sim.add('pain', .22); sim.exert?.(.1); if (random() < .55) sim.wound(random() < .3 ? 'cut' : 'scratch', random() < .5 ? 'shin' : 'ankle'); a.toast('A hard landing. His ankles will remember it.', 1); }
  climb(s, p) {
    const { a } = this, { me, sim } = a, inn = this.inn(s), W = this.at(s, p.i), st = this.stand(s, p, inn), to = inn ? this.outer(s, p) : this.inner(s, p); if (this.above(s, p) > (inn ? 4.6 : HIGH)) return a.toast(inn ? 'Nobody walks away from a drop like that.' : 'The sill is out of reach from down here.', 1); if (p.iron) return a.toast('There are iron bars across it.', 1); if (!this.passable(p, W)) return a.toast(W.b ? 'Boarded up.' : 'It is shut.', 1); if (a.carry.lug) return a.toast('Not with his hands full.', 1); if (!st || !to || inn && !this.c.free(to[0], to[1], .24)) return a.toast('There is no room to land on the other side.', 1);
    const wash = W.k && W.c; a.go(st, () => {
      const F = [me.p.x, me.p.y, me.p.z], [mx, mz] = wallAt(s, p, p.u, 0), d0 = hypot(mx - F[0], mz - F[2]), d1 = hypot(to[0] - mx, to[1] - mz), y1 = inn ? this.c.floor(to[0], to[1], root(s).y) : s.y, drop = F[1] - y1, yaw = Math.atan2(to[0] - F[0], to[1] - F[2]); VAULT.h = s.y + p.lo; VAULT.y = F[1]; VAULT.a = d0; VAULT.d = d0 + d1; VAULT.T = (p.lo < .6 ? 1.25 : 1.75) * (1 - .28 * sim.skill('climb')); me.yaw = yaw; if (wash) { this.own(s, p.i).c = 0; this.show(s); }
      a.perform('vault', { kind: 'climb', dur: VAULT.T, flow: .88, tick: u => { const e = VAULT.e(u), k = e * VAULT.d, [x, z] = k < d0 ? [F[0] + (mx - F[0]) * k / d0, F[2] + (mz - F[2]) * k / d0] : [mx + (to[0] - mx) * (k - d0) / d1, mz + (to[1] - mz) * (k - d0) / d1]; me.p.set(x, drop > 1.6 ? k < d0 ? F[1] : F[1] - drop * ((k - d0) / d1) ** 2 : F[1] + (y1 - F[1]) * e, z); VAULT.y = me.p.y; }, end: () => { me.p.set(to[0], y1, to[1]); a.free(); me.v = drop > 1.6 ? 0 : min(1.7, a.going(me.yaw)); sim.exert?.(.04 * (1 - .4 * sim.skill('climb'))); sim.did('climb', 1); if (drop > 1.6) this.fell(to); if (W.g === 1) this.cut(.5, 'The glass left in the frame caught his hand.'); a.save(); } });
    }, { loose: 1 });
  }
}
