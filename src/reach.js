// What the cursor is on: anything he could use lights up, says what it is, and a click sends him to it.
import * as THREE from 'three';
import { CARK } from './street.js';
import { snapVertex } from './psx.js';
import { hung, BODY, topOf } from './coachwork.js';
import { aisle, stock, fixture, SHUT } from './goods.js';
import { facility } from './rooms.js';
import { Quads } from './facade.js';
import { toWorld, wallAt, outOf } from './inside.js';
import { LUGS, called } from './sim.js';
import { nameOfPiece, BUILD } from './build.js';
import { maxHp } from './base.js';
import { mendCost } from './raise.js';
import { G } from './world.js';
const { sin, cos, abs, min, max, hypot, PI } = Math, V = (x, y, z) => new THREE.Vector3(x, y, z), cap = s => s.replace(/^./, c => c.toUpperCase());
// a plain white cut-out of it where it is not hidden, from which the picture gets its lit edge (render.js)
function cutOut() {
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false }), u = m.userData.u = { uD: { value: null }, uR: { value: new THREE.Vector2() } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); snapVertex(s); s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform highp sampler2D uD;uniform vec2 uR;\nvoid main() {float zz=gl_FragCoord.z;if(zz-fwidth(zz)*1.5-2e-4>texture2D(uD,gl_FragCoord.xy/uR).r)discard;'); }; return m;
}
// the same number for the same thing, whether it comes from the cursor or from standing next to it
const ids = new WeakMap(); let nth = 0; const id = o => { if (!ids.has(o)) ids.set(o, ++nth); return ids.get(o); };
export const keyOf = s => { if (!s) return ''; const k = s.id; if (k === 'car' || k === 'stow' || k === 'unstow') return `car${s.c.id}${s.p.id}${s.p.s ?? ''}${s.p.i ?? ''}`; if (k === 'friend') return 'friend' + s.p.id; if (k === 'cat') return 'cat' + s.c.key; if (k === 'body') return 'body' + id(s.q); if (k === 'shelf' || k === 'fit') return `shelf${s.s.id}|${s.f.i}`; if (k === 'reach' || k === 'force' || k === 'door') return 'shop' + s.s.id; if (k === 'pane') return `pane${s.s.id}|${s.p.i}`; if (k === 'pump') return 'pump' + s.p.x + ',' + s.p.z; if (k === 'stall' || k === 'fount') return 'stall' + s.p.id; if (k === 'lift') return 'thing' + id(s.t); if (k === 'heap') return 'heap' + id(s.p); if (k === 'pull') return 'pull' + id(s.p); if (k === 'pins') return 'pins' + id(s.q); if (k === 'twigs') return 'tree' + s.t.id; if (['bike', 'pour', 'strap', 'unstrap'].includes(k)) return 'bike' + s.i; if (k === 'piece' || k === 'mend' || k === 'burn') return 'piece' + id(s.s || s.p); if (k === 'tree') return 'tree' + s.t.id; if (k === 'genfill') return 'gen'; if (k === 'barrel' || k === 'draw') return 'water'; if (k === 'break') return 'bench'; return k; };
// a tailgate in place of a boot lid
const HB = k => k === 'hatch' || k === 'suv';
export class Reach {
  constructor(a) { Object.assign(this, { a, hot: null, soft: '', key: '', after: '', t: 0, k: 0, mat: cutOut(), scene: new THREE.Scene(), shells: [], shown: '', pinned: '', wall: new THREE.BoxGeometry(1, 1, 1), o: V(), d: V(), m: new THREE.Matrix4(), B: new THREE.Box3() }); this.g = new THREE.Group(); this.scene.add(this.g); this.tag = document.getElementById('tag'); this.fix = {}; }
  // ---------- everything in sight that has a use ----------
  // each: { key, hid: the wall it is in has been folded away, n: what it is called, x, y, z, yaw, w, h, d: its box, r: how close he must stand, go: where, show: how it lights up }
  list() {
    const { a } = this, { me, sim, world, shops, horde, base, carry, boat, bs, bikes3d, cars, loot, eyes } = a, { x, z } = me.p, L = [], R = eyes.on ? 7 : 15, far = (X, Z, r = R) => abs(X - x) > r || abs(Z - z) > r, add = o => L.push({ yaw: 0, ...o }), home = a.inside(me.p), room = shops.in;
    if (!me.swim) {
      a.life.things(R, add);
      for (const p of a.net.mates) if (p.on && p.H && !far(p.x, p.z)) { const s = p.card.seat; if (!s) add({ key: 'friend' + p.id, o: { id: 'friend', p }, n: p.name, x: p.x, y: p.y + (p.card.bed ? .5 : .9), z: p.z, w: .6, h: p.card.bed ? 1 : 1.75, d: .6, r: .6, show: () => [{ skin: p.H.body }] }); }
      for (const q of horde.list) if (q.st === 'dead' && !q.looted && q.t > .8 && !far(q.x, q.z)) { const S = q.b.m; add({ key: 'body' + id(q), o: { id: 'body', q }, n: a.fallen.word(q), x: q.x, y: q.g + .16, z: q.z, w: 1.3, h: .5, d: 1.3, r: .5, go: () => { const l = hypot(q.x - x, q.z - z) || 1, k = min(l, .72) / l; return [q.x + (x - q.x) * k, q.z + (z - q.z) * k]; }, show: () => [{ skin: S }] }); }
      for (const t of sim.s.things) if (!far(t.x, t.z) && abs(t.y - me.p.y) < 3) { const g = carry.mesh.get(t), K = LUGS[t.k], l = K ? 0 : .5; if (g) add({ key: 'thing' + id(t), o: { id: 'lift', t, made: K?.w ? 1 : 0, ride: K?.roll && !a.city.room(t.x, t.z, 0, t.y) ? 1 : 0 }, n: cap(carry.text(t)), x: t.x, y: t.y + (K ? K.h / 2 : .08), z: t.z, w: K ? K.w || K.r * 2.1 : .5, h: K ? K.h + .1 : .3, d: K ? K.d || K.long || K.r * 2.1 : .5 + l, yaw: t.a || 0, r: .5, go: K?.w ? () => a.joiner.stand(t, 1) : undefined, show: () => [{ g }] }); }
      a.bows.list(add, far, id); for (const p of sim.s.piles) { if (p.st) continue; const h = loot.heaps.get(p); if (h && !far(p.x, p.z)) add({ key: 'heap' + id(p), o: { id: 'heap', p }, n: 'Things on the ground', x: p.x, y: p.y + .08, z: p.z, w: .8, h: .3, d: .7, yaw: h.g.rotation.y, r: .55, show: () => [{ g: h.g }] }); }
      bs.forEach((q, i) => { if (bikes3d[i] && !far(q.x, q.z)) add({ key: 'bike' + i, o: { id: 'bike', i }, n: q.by ? `Get on behind ${a.net.called(q.by)}` : called(sim.s.bikes[i]), x: q.x, y: q.y + .55, z: q.z, w: .7, h: 1.1, d: 2.1, yaw: q.yaw, r: .55, go: () => a.bikeLocal(.72, -.2, q), show: () => [{ g: bikes3d[i].group }] }); });
      if (room) { for (const f of room.fit) { const [X, Z] = toWorld(room, f.u, f.v); if (far(X, Z)) continue; const o = shops.offer(room, f); if (!o) continue; add({ key: `shelf${room.id}|${f.i}`, o, n: cap(aisle(f).n), x: X, y: room.y + f.h / 2, z: Z, w: f.w, h: f.h, d: f.d, yaw: room.a, r: .5, show: () => [{ geo: this.shelf(room, f), at: this.put(room.x, 0, room.z, 0) }] }); } if (!room.base) add(this.door(room, 1)); for (const p of a.windows.of(room)) if (!far(...wallAt(room, p, p.u, 0))) add(this.pane(room, p, 1)); }
      else {
        cars.near(R, c => { if (c.by) { const K = BODY[c.k === 'taxi' ? 'sedan' : c.k], o = { id: 'car', c, p: { ...cars.places(c).find(p => p.id === 'door' && !p.i), i: 0 } }; add({ key: `ride${c.id}`, o, n: `Get in beside ${a.net.called(c.by)}`, x: c.x, y: (c.y || 0) + .8, z: c.z, w: K.w * 2, h: 1.4, d: K.S[0][0] * 2, yaw: c.yaw, r: .7, show: () => cars.live.get(c.id) ? [{ g: cars.live.get(c.id).g }] : [] }); return; } const K = BODY[c.k === 'taxi' ? 'sedan' : c.k], S = K.S, H = max(...S.map(p => p[1])), z2 = K.bed ? K.bed[1] : S.at(-2)[0]; for (const p of cars.places(c)) { if (p.id === 'flap') continue; if (p.id === 'roof') { const T = topOf(c.k), [X, Z] = cars.world(c, 0, (T.f + T.e) / 2), h = cars.on(c, 'roof') === 'rbox' ? .4 : .2, y = (c.y || 0) + T.y + h / 2 + (cars.live.get(c.id)?.up || 0); add({ key: `car${c.id}roof${p.s}`, o: { id: 'car', c, p }, n: cars.label(c, p), x: X, y, z: Z, w: T.w * 2, h, d: T.f - T.e, yaw: c.yaw, r: .9, go: () => p.stand, show: () => [{ geo: this.wall, at: this.put(X, y, Z, c.yaw).multiply(this.m.makeScale(T.w * 2 + .02, h + .02, T.f - T.e + .02)) }] }); continue; } const back = p.id === 'boot', [a0, a1] = back ? K.bed ? [z2 + .06, z2 - .12] : K.lid && !HB(c.k) ? [K.hinge[0] + .1, z2 - .1] : [z2 + .28, z2 - .15] : K.doors[p.i], lx = back ? 0 : p.s * (K.w - .06), [X, Z] = cars.world(c, lx, (a0 + a1) / 2), y0 = back ? K.bed ? K.bed[3] : K.leaves ? K.leaves[0] : HB(c.k) ? .55 : .52 : K.sill, y1 = back ? K.bed ? K.bed[3] + .5 : K.leaves ? K.leaves[1] : HB(c.k) ? H : K.belt + .06 : H - .06; if (c.wreck !== undefined && !back) continue;
          add({ key: `car${c.id}${p.id}${p.s ?? ''}${p.i ?? ''}`, o: { id: 'car', c, p }, n: cars.label(c, p), x: X, y: (c.y || 0) + (y0 + y1) / 2, z: Z, w: back ? K.w * 1.75 : .26, h: y1 - y0, d: a0 - a1, yaw: c.yaw, r: .55, go: () => p.stand, show: () => this.panel(c, p) }); } if (c.wreck === undefined) { const p = a.drive.hood(c), z1 = S[0][0], i = K.T.indexOf('screen'), z0 = max(z1 - 1.1, S[i][0]), [X, Z] = cars.world(c, 0, (z0 + z1) / 2); add({ key: `car${c.id}hood`, o: { id: 'car', c, p }, n: cars.label(c, p), x: X, y: (c.y || 0) + K.belt - .16, z: Z, w: K.w * 1.7, h: .3, d: max(.2, z1 - z0), yaw: c.yaw, r: .55, go: () => p.stand, show: () => cars.hoodUp(c) ? [{ g: cars.live.get(c.id).hood.p }] : [this.sheet(...(([u, v]) => [u, (c.y || 0) + K.belt - .02, v])(cars.world(c, 0, z1 - .08)), c.yaw, K.w * 1.7, .34)] }); } });
        for (const q of world.city.around(x, z, R)) { for (const p of q.pumps) if (!far(p.x, p.z)) add({ key: 'pump' + p.x + ',' + p.z, o: { id: 'pump', p }, n: `Fuel pump${shops.fuel(p) < .2 ? ', dry' : ''}`, x: p.x, y: p.y + .85, z: p.z, w: .9, h: 1.7, d: .9, r: .6, show: () => this.prop(q, p.x, p.z) }); for (const p of q.stalls) if (!far(p.x, p.z) && !sim.s.loot['z' + p.id]?.[1]) { const y = p.y ?? world.city.land(p.x, p.z), r = p.r || .9; add({ key: 'stall' + p.id, o: { id: 'stall', p }, n: p.l || 'Market stall', x: p.x, y: y + .9, z: p.z, w: r * 1.8, h: 1.9, d: r * 1.8,  r: .5, show: () => this.prop(q, p.x, p.z) }); }
          // shops with the shutter down or the boards up, and the broken ones too small to walk into
          for (const t of q.shops) { if (far(t.mx ?? t.x, t.mz ?? t.z, R + (t.mr || 0))) continue; if (t.open || t.k === 'home') for (const p of a.windows.of(t)) if (!far(...wallAt(t, p, p.u, 0))) add(this.pane(t, p)); if (far(t.x, t.z)) continue; if (t.open) { if (a.rooms.hinged(t) || a.rooms.door(t).b) add(this.door(t)); continue; } if (t.k === 'home') { const ox = sin(t.a), oz = cos(t.a), [X, Z] = toWorld(t, t.u, 0); add({ key: 'shop' + t.id, o: { id: 'force', s: t }, n: `Front door of the ${t.n.toLowerCase()}, locked`, x: X + ox * .06, y: t.y + 1.05, z: Z + oz * .06, yaw: t.a, w: t.dw, h: 2.1, d: .16, r: .6, go: () => [X + ox * .62, Z + oz * .62, t.a + PI], show: () => [this.sheet(X + ox * .09, t.y + 1.06, Z + oz * .09, t.a, t.dw, 2.12)] }); continue; } const shut = t.st > 1; if (!shut && sim.s.loot[t.id]?.[1] & 1) continue; const ox = sin(t.a), oz = cos(t.a), w = (t.w0 ?? t.w) - .1; add({ key: 'shop' + t.id, o: { id: shut ? 'force' : 'reach', s: t }, n: shut ? `${t.n}, ${t.st > 2 ? 'boarded up' : 'shutter down'}` : `Search ${t.n} from the door`, x: t.x + ox * .1, y: t.y + 1.3, z: t.z + oz * .1, yaw: t.a, w, h: 2.5, d: .2, r: .5, go: () => { const u = max(-w / 2 + .3, min(w / 2 - .3, (x - t.x) * oz - (z - t.z) * ox)); return [t.x + oz * u + ox * .6, t.z - ox * u + oz * .6, t.a + PI]; }, show: () => [this.sheet(t.x + ox * .11, t.y + 1.3, t.z + oz * .11, t.a, w, 2.5)] }); } }
        if (a.net.guest) for (const s of base.list) if (!far(s.x, s.z) && (s.p !== undefined || s.up !== undefined || ['gate', 'fire', 'bed'].includes(s.t) || s.hp < maxHp(s) * .8 && mendCost(s))) { const b = base.box(s), h = BUILD[s.t].h; add({ key: 'piece' + id(s), o: { id: 'piece', s }, n: s.t === 'gate' ? s.o ? 'Close the gate' : 'Open the gate' : nameOfPiece(s), x: (b[0] + b[2]) / 2, y: h / 2, z: (b[1] + b[3]) / 2, w: max(.3, b[2] - b[0]), h, d: max(.3, b[3] - b[1]), r: .6, show: () => [{ g: s.g }] }); }
        if (sim.can('chop')) for (const t of world.trees) if (!t.gone && !far(t.x, t.z, 6)) add({ key: 'tree' + t.id, o: { id: 'tree', t }, n: 'Fell the tree', x: t.x, y: t.y + 1.2 * t.s, z: t.z, w: .7, h: 2.4 * t.s, d: .7, r: .5, show: () => { const P = t.ch.props[t.k]; return P ? [{ geo: this.of(t.k), at: this.inst(t.ch, P, t.i) }] : []; } });
      }
      if (boat.s && !far(boat.s[0], boat.s[1])) add({ key: 'boat', o: { id: 'boat' }, n: 'Rowing boat', x: boat.s[0], y: boat.g.position.y + .2, z: boat.s[1], w: 1.3, h: .8, d: 3, yaw: boat.g.rotation.y, r: .8, show: () => [{ g: boat.g }] });
      if (a.net.guest && abs(x) < 14 && abs(z) < 22) for (const s of world.spots) { if (s.id.startsWith('win')) { if (!far(s.x, s.z)) add({ hid: !this.seen(world.boards[s.id][0].parent), key: s.id, o: s, n: s.label, x: s.x, y: 1.5, z: s.z, w: .3, h: 1.05, d: 1.35, r: s.r, go: () => s.stand, show: () => [this.sheet(s.x, 1.51, s.z, PI / 2, 1.34, 1.04)] }); continue; } if (s.id === 'shutter') { if (far(s.x, s.z) || base.shutter.hp <= 0 && !mendCost(base.shutter)) continue; const [d0, d1] = G.door, X = (d0 + d1) / 2, up = base.shutter.open, H = up ? .3 : world.front ? 2.26 : .22, Y = up ? world.front ? 2.36 : .12 : H / 2 + .02; add({ key: s.id, o: s, n: s.label, x: X, y: Y, z: G.z1 + .02, w: d1 - d0, h: H, d: .3, r: s.r, go: () => z > G.z1 ? [-2, G.z1 + .74, PI] : s.stand, show: () => [this.sheet(X, Y, G.z1 + .02, 0, d1 - d0, H)] }); continue; }
        const g = s.id === 'rack' ? a.arms.rack : s.id === 'guitar' ? world.guitarStand : world.it[s.id]; if (!g || far(s.x, s.z) || s.id !== 'gen' && !home) continue; const F = this.fix[s.id] ??= (() => { const b = this.B.setFromObject(g); return b.isEmpty() ? null : [b.getCenter(V()), b.getSize(V())]; })(); if (!F) continue; if (s.id === 'rack') delete this.fix.rack; const [c, e] = F; add({ key: s.id, o: s, n: s.label, x: c.x, y: c.y, z: c.z, w: e.x + .06, h: e.y + .06, d: e.z + .06, r: s.r, go: () => s.stand, show: () => [{ g }] }); }
    } return L;
  }
  // a front door that can be shut and opened
  door(t, inn) { const ox = sin(t.a), oz = cos(t.a), [X, Z] = toWorld(t, t.u, 0), k = inn ? -1 : 1; return { key: 'shop' + t.id, o: { id: 'door', s: t }, n: this.a.rooms.doorName(t), x: X - ox * .06, y: t.y + 1.05, z: Z - oz * .06, yaw: t.a, w: t.dw, h: 2.1, d: .2, r: .6, go: () => [X + ox * .66 * k, Z + oz * .66 * k, t.a + (inn ? 0 : PI)], show: () => [this.sheet(X - ox * .05, t.y + 1.06, Z - oz * .05, t.a, t.dw, 2.12)] }; }
  // one of its windows
  pane(t, p, inn) { const A = outOf(t, p), [X, Z] = wallAt(t, p, p.u, inn ? 0 : -(p.F?.ins || 0)), h = p.hi - p.lo; return { key: `pane${t.id}|${p.i}`, o: { id: 'pane', s: t, p }, n: this.a.windows.name(t, p), x: X, y: t.y + p.lo + h / 2, z: Z, yaw: A, w: p.w, h, d: .2, r: .6, go: () => this.a.windows.stand(t, p, inn) || undefined, show: () => [this.sheet(X, t.y + p.lo + h / 2, Z, A, p.w, h)] }; }
  // a flat pane standing in for something that is part of a wall
  sheet(x, y, z, yaw, w, h) { return { geo: this.wall, at: this.put(x, y, z, yaw).multiply(this.m.makeScale(w, h, .04)) }; }
  put(x, y, z, yaw) { return new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z); }
  of(k) { return this.a.world.city.street.mesh(k).geometry; }
  inst(ch, P, i) { const m = new THREE.Matrix4().fromArray(P.m, i * 16); m.elements[12] += ch.x; m.elements[14] += ch.z; return m; }
  // whatever stands in the street right there
  prop(ch, x, z) { const o = []; for (const k in ch.props) { if (CARK.includes(k)) continue; const P = ch.props[k]; for (let i = 0; i * 16 < P.m.length; i++) if (hypot(P.m[i * 16 + 12] + ch.x - x, P.m[i * 16 + 14] + ch.z - z) < .25) o.push({ geo: this.of(k), at: this.inst(ch, P, i) }); } return o; }
  shelf(s, f) { const key = `${s.id}|${f.i}`; if (this.sk !== key) { this.sk = key; this.sg?.dispose(); const q = new Quads(), [X, Z] = toWorld(s, f.u, f.v), x = X - s.x, z = Z - s.z; fixture(q, s, f, x, s.y + .005, z, s.a + ({ 1: PI / 2, '-1': -PI / 2, 4: PI }[f.side] || 0), 0); this.sg = q.build(); } return this.sg; }
  // the door or the lid itself, wherever it has swung to
  panel(c, p) {
    const { cars, world } = this.a, L = cars.live.get(c.id), back = p.id === 'boot'; if (L) { const D = cars.parts(L, p), o = D.map(d => ({ g: d.p })); if (D.some(d => d.k > .5)) o.push({ g: L.goods }); return o; } const h = hung(c.k), M = world.city.street.matrix(c, new THREE.Matrix4()); return (back ? h.back : h.doors.filter(d => d.s === p.s && d.i === p.i)).flatMap(d => [d.body, d.glass].filter(Boolean).map(geo => ({ geo, at: M.clone().multiply(this.m.makeTranslation(...d.h)) })));
  }
  // ---------- the line of sight ----------
  hit(c, o, d) { const s = sin(c.yaw), k = cos(c.yaw), X = o.x - c.x, Z = o.z - c.z, O = [X * k - Z * s, o.y - c.y, X * s + Z * k], D = [d.x * k - d.z * s, d.y, d.x * s + d.z * k], H = [c.w / 2, c.h / 2, c.d / 2]; let a = -1e9, b = 1e9; for (let i = 0; i < 3; i++) { if (abs(D[i]) < 1e-7) { if (abs(O[i]) > H[i]) return 1e9; continue; } const t0 = (-H[i] - O[i]) / D[i], t1 = (H[i] - O[i]) / D[i]; a = max(a, min(t0, t1)); b = min(b, max(t0, t1)); } return a < b && b > 0 ? a : 1e9; }
  // cur: the cursor in pixels, or nothing when there is none
  look(cur, cam) {
    const { a } = this, { eyes, me } = a; if (eyes.on) { this.o.copy(eyes.cam.position); eyes.cam.getWorldDirection(this.d); } else { const x = cur[0] / innerWidth * 2 - 1, y = 1 - cur[1] / innerHeight * 2; this.o.set(x, y, -1).unproject(cam); this.d.set(x, y, 1).unproject(cam).sub(this.o).normalize(); }
    const all = this.list(); let best = null, bt = 1e9; for (const c of all) { if (c.hid) continue; const t = this.hit(c, this.o, this.d) + (c.key.startsWith('stall') ? .3 : 0); if (t < bt) { bt = t; best = c; } }
    if (best) { const dx = best.x - me.p.x, dz = best.z - me.p.z, d = hypot(dx, dz) || 1, free = a.sight.ray(me.p.x, me.p.z, dx, dz) * d; if (free < d - max(best.w, best.d) / 2 - .35 || eyes.on && bt > 6.5) best = null; } this.all = all; return best;
  }
  // what the use key should go for: the thing he was sent to, then the thing under the cursor
  get want() { return this.after || this.key; }
  // the thing the use key stands for, for its list of choices: what he is next to, or else what the cursor is on. Nothing when there is no list for it
  about(spot) { if (!spot) return this.hot; const k = keyOf(spot); return this.list().find(c => c.key === k) || null; }
  // while the list of choices is open the thing it is about stays lit, wherever the cursor goes
  pin(h) { this.pinned = h?.key || ''; this.t = 0; if (h) { this.hot = h; this.key = h.key; } }
  off() { this.hot = null; this.key = ''; }
  // on: may the cursor be used just now. near: what the use key would do from here
  update(dt, on, cur, cam, near) {
    const { a } = this; if ((this.t -= dt) < 0) { this.t = .06; if (this.pinned) { this.hot = this.list().find(c => c.key === this.pinned) || null; if (!this.hot) this.pinned = ''; } else this.hot = on ? this.look(cur, cam) : null; this.key = this.hot?.key || ''; const k = this.key || (on !== false || a.coarse ? keyOf(near) : ''); if (k !== this.shown) { this.shown = k; const c = this.hot || k && (this.all || []).find(c => c.key === k) || k && this.list().find(c => c.key === k); this.light(c && !c.hid ? c.show() : []); this.k = 0; } this.faint = !this.key; }
    this.k = min(1, this.k + dt * 6); this.pow = this.k * (this.faint ? .38 : .86 + .14 * sin(a.clock() * 4.2));
    const T = this.tag, h = this.hot, show = h && !this.pinned && !a.eyes.on && keyOf(near) !== h.key; T.hidden = !show; if (show) { if (T.textContent !== h.n) T.textContent = h.n; T.style.transform = `translate(${min(cur[0] + 18, innerWidth - 230)}px,${cur[1] + 16}px)`; } document.body.classList.toggle('usable', !!h && !a.eyes.on);
  }
  // how brightly, once the shells lie where their things now are. rt: the picture, whose depth says what is hidden
  lit(rt) { let n = 0; for (const s of this.shells) { if (s.src) { s.m.matrix.copy(s.src.matrixWorld); s.m.visible = this.seen(s.src); } if (s.m.visible) n = 1; } this.u ??= this.mat.userData.u; this.u.uD.value = rt.depthTexture; this.u.uR.value.set(rt.width, rt.height); return n * (this.pow || 0); }
  seen(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; }
  light(L) {
    for (const s of this.shells) { s.m.removeFromParent(); } this.shells = []; const add = (m, src, at) => { m.matrixAutoUpdate = false; m.frustumCulled = false; if (at) m.matrix.copy(at); this.g.add(m); this.shells.push({ m, src }); };
    for (const q of L) { if (q.skin) { const m = new THREE.SkinnedMesh(q.skin.geometry, this.mat); m.bind(q.skin.skeleton, q.skin.bindMatrix); add(m, q.skin); } else if (q.geo) add(new THREE.Mesh(q.geo, this.mat), null, q.at); else q.g?.traverse(o => { if (o.isSkinnedMesh || !o.isMesh || !o.geometry?.attributes.position || o.userData.noglow) return; add(new THREE.Mesh(o.geometry, this.mat), o); }); }
  }
  // where he has to stand for it
  stand(h) { const { me } = this.a; let st = h.go?.(); if (!st) { const dx = me.p.x - h.x, dz = me.p.z - h.z, s = sin(h.yaw), k = cos(h.yaw), lx = dx * k - dz * s, lz = dx * s + dz * k, X = max(-h.w / 2, min(h.w / 2, lx)), Z = max(-h.d / 2, min(h.d / 2, lz)), l = hypot(lx - X, lz - Z) || 1, g = h.r * .8, px = X + (lx - X) / l * g, pz = Z + (lz - Z) / l * g; st = [h.x + px * k + pz * s, h.z - px * s + pz * k]; } return [st[0], st[1], st[2] ?? Math.atan2(h.x - st[0], h.z - st[1])]; }
  // over there first, unless he is there already, and then whatever was chosen
  send(h, act) { const { a } = this; if (keyOf(a.spot) === h.key || keyOf(h.o) === keyOf(a.spot)) return act(); a.go(this.stand(h), () => { a.halfFree(); act(); }); }
  // a click: at once if he stands by it, or after a walk. true when the click was for this
  click() {
    const { a, hot: h } = this, { me } = a; if (!h || me.mode !== 'free' || a.horde.list.some(q => q.st !== 'dead' && q.st !== 'idle' && hypot(q.x - me.p.x, q.z - me.p.z) < 3.2)) return false; if (keyOf(a.spot) === h.key) { a.use(); return true; }
    const key = h.key; a.snd.play('ui'); a.go(this.stand(h), () => { a.halfFree(); this.after = key; this.wait = .5; }); return true;
  }
  // he has got there: use it
  arrived(spot, dt) { if (!this.after) return; if (keyOf(spot) === this.after) { this.after = ''; this.a.use(); } else if ((this.wait -= dt) < 0) this.after = ''; }
}

