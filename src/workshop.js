// The workshop for cars. What is bolted on comes off anywhere, with a tool roll. It goes back on, or onto another car, only at a garage: his own yard, or a car workshop in town.
// Trying things on is free. Fitting them takes the part itself, out of his arms, off the ground or out of a boot close by, and time.
import * as THREE from 'three';
import { BODY, topOf } from './coachwork.js';
import { KIT, SPOTS, ROLLS, LOOKS, TWO, ART, TRIM, ROLLC, LEFT, fits, choices, goesOn, kitOf, tidyKit } from './tuning.js';
import { CLASS, state } from './spares.js';
import { PAINTS } from './garage.js';
import { FIX } from './drive.js';
import { listed } from './sim.js';
const { sin, cos, abs, min, max, hypot, round, sign, PI, atan2 } = Math, body = k => BODY[k === 'taxi' ? 'sedan' : k], cap = t => t[0].toUpperCase() + t.slice(1), low = id => KIT[id].n.toLowerCase(), clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, NEAR = 14;
const COATS = { col: 2, two: 1, art: 1, trim: 1, rim: 1 }, lin = h => new THREE.Color(h).toArray().map(v => +v.toFixed(3)), WHERE = 'Parts turn up in car workshops, petrol stations, scrapyards, hardware shops and the fire station, in boots, on truck beds, and bolted onto other cars.';
// what can only be done with the car up on a proper floor
const DEEP = new Set(['susp', 'motor']);
export class Workshop {
  constructor(a) { Object.assign(this, { a, c: null, tab: 'looks', q: null, t: 0, sig: '', line: null }); }
  get s() { return this.a.sim.s; }
  // ---------- where it can be done ----------
  here(x = this.a.me.p.x, z = this.a.me.p.z) { const { city, net } = this.a; if (net.guest && city.inLot(x, z, 9) || this.a.base.list.some(s => s.t === 'garage' && s.lv > 3 && hypot(s.x - x, s.z - z) < 9)) return 1; for (const q of city.around(x, z, 20)) for (const s of q.shops) if ((s.k === 'auto' || s.k === 'moto') && hypot((s.mx ?? s.x) - x, (s.mz ?? s.z) - z) < 15 + (s.mr || 0) * .5) return 1; return 0; }
  // the nearest car that could be worked on
  near(r = 7) { let o = null, bd = r; const { me, cars } = this.a; cars.near(r + 3, c => { if (c.wreck !== undefined || c.by) return; const d = hypot(c.x - me.p.x, c.z - me.p.z) - body(c.k).S[0][0] + 2; if (d < bd) { bd = d; o = c; } }); return o && { c: o, d: bd }; }
  // ---------- by hand ----------
  // where he stands for it, and where it is
  stand(c, at) { const { cars, drive, me } = this.a, K = body(c.k); if (at === 'hood') return drive.hood(c); const P = cars.places(c).filter(p => p.id === at && (at === 'boot' || !p.i)).sort((p, q) => hypot(p.x - me.p.x, p.z - me.p.z) - hypot(q.x - me.p.x, q.z - me.p.z))[0]; if (P) return { ...P, y: P.y ?? .6 }; const z = K.bed ? K.bed[1] : K.S.at(-1)[0], [x, Z] = cars.world(c, 0, z), [X, W] = cars.world(c, 0, z - .45); return { x, z: Z, y: .6, stand: [X, W, c.yaw] }; }
  what(c) { return this.a.cars.dressed(c === this.c ? { ...c, try: null } : c)?.kit || {}; }
  // why it will not come off, or go on
  held(c, g) { const { cars } = this.a, P = { id: 'roof' }, b = g === 'roof' && this.s.box[cars.key(c, P)]; return b && (b.w.length || Object.keys(b.i).length) ? `Empty the roof ${cars.on(c, 'roof') === 'rbox' ? 'box' : 'rack'} first` : ''; }
  no(c, g) { return this.a.spares.no(c) || this.held(c, g) || (DEEP.has(g) && !this.here() ? 'Only at a garage' : ''); }
  why(c, id) { return !fits(id, c.k) ? `It goes on ${goesOn(id)}` : this.held(c, KIT[id].g) || this.a.spares.no(c) || (this.here() ? '' : 'Only at a garage: his own, or a car workshop'); }
  off(c, g) {
    const { a } = this, id = this.what(c)[g]; if (!id) return; if (this.s.lug) return a.toast('His hands are full. Put that down first.', 1); const K = KIT[id], p = this.stand(c, K.at);
    a.spares.job(c, p.stand, `Unbolting the ${low(id)}`, K.t * .6, r => { if (r.kit?.[g] !== id || this.s.lug || this.held(c, g)) return; this.set(c, g, null); a.spares.hand({ k: 'x_' + id }, p.x, c.y + (p.y || .6), p.z, c.yaw); a.snd.play('clank', .7); a.toast(`${K.n} off. It goes on ${goesOn(id)}.`); }, K.low);
  }
  on(c) {
    const { a } = this, t = this.s.lug, id = kitOf(t); if (!id) return; const no = this.why(c, id); if (no) return a.toast(`${no}.`, 1); const K = KIT[id], p = this.stand(c, K.at);
    a.spares.job(c, p.stand, `Fitting the ${low(id)}`, K.t, r => { if (this.s.lug !== t || this.held(c, K.g)) return; const old = r.kit?.[K.g]; a.spares.give(); this.set(c, K.g, id); if (old) a.spares.hand({ k: 'x_' + old }, p.x, c.y + (p.y || .6), p.z, c.yaw); a.sim.add('sad', -.03); a.snd.play('done'); a.toast(`${K.n} fitted. ${K.say}.`); }, K.low);
  }
  // one place on the car changes hands
  set(c, g, id) { const { a } = this, r = c.auto, k = { ...(r.kit || {}) }; if (id) k[g] = id; else delete k[g]; r.kit = k; this.settle(c); const f = this.s.loot['c' + c.id]; if (f?.[2] > a.drive.tank(c)) f[2] = a.drive.tank(c); }
  settle(c) { c.fx = null; c.ut = 0; const L = this.a.cars.live.get(c.id); if (L && this.a.cars.skin(c) !== L.skin) { const N = this.a.cars.redo(c); N.set = 1; N.g.position.set(c.x, c.y + N.up, c.z); N.g.rotation.set(c.tip || 0, c.yaw, c.bank || 0, 'YXZ'); this.a.cars.under(c); } }
  // ---------- the choices at each place on it ----------
  choices(c, p, add) {
    if (c.wreck !== undefined) return; const { a } = this, lug = this.s.lug, id = kitOf(lug), k = this.what(c), at = { hood: 'hood', door: 'door', boot: 'boot', roof: 'door' }[p.id], G = this.here(), mine = Object.keys(k).filter(g => p.id === 'roof' ? g === 'roof' : KIT[k[g]].at === at);
    if (p.id !== 'roof') add('Work on the car', () => this.open(c), { sub: 'Parts, wheels and paint', no: a.spares.no(c) && !a.sim.tooled ? 'Needs a tool roll' : c.on ? 'Turn the engine off first' : G ? '' : 'Only at a garage: his own, or a car workshop', far: 1 });
    if (id && (p.id !== 'roof' || KIT[id].g === 'roof')) add(k[KIT[id].g] ? `Swap the ${low(k[KIT[id].g])} for the ${low(id)}` : `Fit the ${low(id)}`, () => this.on(c), { sub: KIT[id].say, no: this.why(c, id) });
    const take = g => [`Take the ${low(k[g])} off`, () => this.off(c, g), { sub: `${KIT[k[g]].kg} kg`, no: lug ? 'His hands are full' : this.no(c, g) }]; if (mine.length > 1) add('Take off what is bolted on', null, { sub: mine.map(g => low(k[g])).join(', '), more: () => { const L = []; for (const g of mine) { const [n, act, x] = take(g); L.push({ n, act, ...x }); } return { title: 'Take it off', info: '', L }; } }); else if (mine.length) add(...take(mine[0]));
    if (p.id === 'hood' && a.drive.gear(c).winch) add('Winch it forward', () => this.winch(c), { sub: this.pull(c)?.why || 'Six metres, on the battery', no: this.stuck(c) });
  }
  // with a part in his arms, right by the place it goes
  offer(put) {
    const { a } = this, { x, z } = a.me.p, t = this.s.lug, id = kitOf(t); if (!id || !a.sim.tooled || !this.here()) return;
    a.cars.near(3, c => { if (c.wreck !== undefined || c.by || c.on || !fits(id, c.k) || this.what(c)[KIT[id].g]) return; const p = this.stand(c, KIT[id].at), d = min(hypot(p.x - x, p.z - z), hypot(p.stand[0] - x, p.stand[1] - z) + .1); if (d < 1) put(max(.04, d * .6 - .12), { id: 'fitcar', c, do: () => this.on(c), label: `Fit the ${low(id)} to the ${a.drive.name(c)}` }); });
  }
  // ---------- the winch ----------
  stuck(c) { const { drive, net } = this.a; if (c.by) return `${net.called(c.by)} is in it`; if (drive.cond(c).battery < .3) return 'The battery is flat'; if (drive.cond(c).tyres < 0) return 'She stands on a block'; return this.pull(c) ? '' : 'Nothing ahead to pull her towards'; }
  // the way that is driest and clear: a tree to tie to if there is one, a stake in the ground if not
  pull(c) {
    const { a } = this, { city, world, cars } = a, K = body(c.k), z0 = K.S[0][0]; let best = null, bs = -1e9; const w0 = city.depth(c.x, c.z);
    for (const da of [0, .25, -.25, .5, -.5, .8, -.8]) { const y = c.yaw + da, sx = sin(y), sz = cos(y); let n = 0; for (let d = 1; d <= 6; d++) { const X = c.x + sx * (z0 + d), Z = c.z + sz * (z0 + d); if (city.solid(X, Z, K.w * .8) || city.kind(X, Z) === 255) break; n = d; } if (n < 1.5) continue; const X = c.x + sx * n, Z = c.z + sz * n, s = (w0 - city.depth(X, Z)) * 8 + n * .4 - abs(da) * 1.2; if (s > bs) { bs = s; best = { y, d: n, sx, sz, w: city.depth(X, Z) }; } }
    if (!best) return null; const [fx, fz] = cars.world(c, 0, z0); let hook = null, hd = 24; for (const t of world.trees) { if (t.gone) continue; const dx = t.x - fx, dz = t.z - fz, f = dx * best.sx + dz * best.sz, l = abs(dx * best.sz - dz * best.sx); if (f > best.d + 1.5 && f < hd && l < f * .3) { hd = f; hook = [t.x, t.y + .55, t.z]; } } if (hook) best.why = 'Round the tree ahead'; else { const D = best.d + 3.4, X = fx + best.sx * D, Z = fz + best.sz * D; hook = [X, city.land(X, Z) + .12, Z]; best.why = 'To a stake in the ground'; } return { ...best, hook };
  }
  winch(c) {
    const { a } = this, { drive, cars, sim, snd, toast } = a, P = this.pull(c); if (!P) return; const K = body(c.k), s = this.a.spares.side(c) ? -1 : 1, st = cars.world(c, s * (K.w + .62), K.axle[0] - .2), key = 'v|auto|' + c.id; c.on = 0; drive.take(c); const from = { x: c.x, z: c.z, yaw: c.yaw }, wet = a.city.depth(c.x, c.z);
    a.closePanel(); a.go([st[0], st[1], c.yaw - s * PI / 2], () => a.claim(key, () => { this.cable(1); let was = 0, n = 0; const dy = Math.atan2(sin(P.y - from.yaw), cos(P.y - from.yaw)); a.perform('standwork', { off: () => { a.net.drop(key); this.cable(0); c.v = 0; drive.keep(); }, dur: 4 + P.d * 1.5, kind: 'work', bar: 'The winch takes up the cable', tick: u => {
      const k = clamp((u - .12) / .84), e = k * P.d; c.roll = (c.roll || 0) + (e - was) / K.r; was = e; c.x = from.x + P.sx * e; c.z = from.z + P.sz * e; c.yaw = from.yaw + dy * min(1, k * 1.6); drive.rest(c, 1 / 60); this.draw_(c, P.hook); if (++n % 26 === 1 && k > 0 && k < 1) { snd.play('ratchet', .5); a.horde.noise(c.x, c.z, 12, .02, 'winch'); }
    }, end: () => { a.free(); c.auto.c.battery = max(0, c.auto.c.battery - .05); sim.did('mech', 3); snd.play('clank', .6); const w = a.city.depth(c.x, c.z); toast(wet > .3 && w <= .3 ? 'Out of the water.' : w > .3 ? 'Still wet. Once more.' : 'Moved her as far as the cable goes.'); a.save(); } }); }, 'Somebody is at the wheel.'));
  }
  cable(on) { if (on && !this.line) { this.line = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, 1, 5).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: 0x6d7074 })); this.line.frustumCulled = false; this.a.scene.add(this.line); } if (this.line) this.line.visible = false; }
  draw_(c, h) { const K = body(c.k), [x, z] = this.a.cars.world(c, 0, K.S[0][0] + .22), y = c.y + K.S[1][1] + .02, m = this.line; if (!m) return; m.visible = true; const dx = h[0] - x, dy = h[1] - y, dz = h[2] - z, l = hypot(dx, dy, dz); m.position.set((x + h[0]) / 2, (y + h[1]) / 2, (z + h[2]) / 2); m.rotation.set(-Math.asin(dy / l), atan2(dx, dz), 0, 'YXZ'); m.scale.set(1, 1, l); }
  // ---------- parts lying where people left them ----------
  scatter() { const { a } = this, { x, z } = a.me.p, s = this.s; LEFT.forEach((v, i) => { const [id, X, Y, Z, yaw, q, cl] = v, key = 'xp' + i; if (abs(X - x) > 58 || abs(Z - z) > 58 || s.loot[key] || !a.city.square(X, Z)?.plan) return; s.loot[key] = [1, 1]; if (s.things.some(t => t.id === key)) return; s.things.push({ ...(id === 'wheel' ? { k: 'wheel', e: .85, c: cl || 'big', ...(q ? { q } : 0) } : { k: 'x_' + id }), id: key, x: X, y: +(a.city.floor(X, Z) + Y).toFixed(3), z: Z, a: yaw || 0 }); }); }
  // ---------- the screen ----------
  open(c) { const { a } = this; if (!c || c.by || a.keys_.deny(c)) return; if (!this.here()) return a.toast('Only at a garage: his own, or a car workshop.', 1); this.c = c; a.cars.make(c); this.q = null; this.want = null; a.open('auto', this.tab); a.view.hg = this.span(c); }
  span(c) { return { bus: 11.5, truck: 8.4, van: 6.6 }[c.k] || 5.8; }
  shut() { const { c } = this; if (!c) return; this.c = null; this.q = null; this.want = null; if (c.try) { c.try = null; this.settle(c); } }
  // as it really is, everything put in
  real(c = this.c) { const r = c.auto || this.a.cars.dressed({ ...c, try: null }) || {}, o = tidyKit(c.k, r); return { kit: {}, two: 'none', art: 'none', trim: 'none', rim: 'none', c2: '#1d1c1c', ...o, ws: o.ws || [0, 0, 0, 0], col: (c.auto || c).col.map(v => +v.toFixed(3)) }; }
  get now() { return this.c.try || this.real(); }
  wear(o) { const { c } = this, w = { ...this.now, ...o }; for (const g in w.kit) if (!w.kit[g]) delete w.kit[g]; c.try = w; if (!this.changes().length) c.try = null; this.settle(c); }
  // what is different: { g, id } a part, { w, q } a wheel, { p } a coat of paint
  changes(R = this.real(), W = this.now) {
    const L = []; for (const g in SPOTS) if ((R.kit[g] || '') !== (W.kit[g] || '')) L.push({ g, id: W.kit[g] || null, was: R.kit[g] || null }); for (const w of [0, 1, 2, 3]) if ((R.ws[w] || 0) !== (W.ws[w] || 0)) L.push({ w, q: W.ws[w] || 0 }); for (const p in COATS) if (JSON.stringify(R[p]) !== JSON.stringify(W[p]) || p === 'two' && W.two !== 'none' && R.c2 !== W.c2 || p === 'art' && W.art !== 'none' && W.two === 'none' && R.c2 !== W.c2) L.push({ p }); return L;
  }
  // every part and wheel close enough to be fetched: in his arms, on the ground, in a boot or on a rack
  pool() { const { a } = this, { x, z } = a.me.p, s = this.s, o = [], add = (t, take) => { if (kitOf(t) || t.k === 'wheel') o.push({ t, take, used: 0 }); }; if (s.lug) add(s.lug, () => { s.lug = null; }); for (const t of s.things) if (hypot(t.x - x, t.z - z) < NEAR) add(t, () => { const i = s.things.indexOf(t); if (i >= 0) s.things.splice(i, 1); }); a.cars.near(NEAR + 4, c => { for (const p of ['boot', 'roof']) { const b = s.box[a.cars.key(c, { id: p })]; for (const t of b?.w || []) add(t, () => { const i = b.w.indexOf(t); if (i >= 0) b.w.splice(i, 1); a.cars.fill(c); }); } }); return o; }
  find(P, q) { const cl = CLASS[this.c.k], L = P.filter(v => !v.used && (q.id ? kitOf(v.t) === q.id : v.t.k === 'wheel' && v.t.c === cl && (v.t.q || 0) === q.q)); return L.sort((u, v) => (v.t.e || 1) - (u.t.e || 1))[0]; }
  // which of the changes can be made, and what is missing for the others
  plan(L = this.changes()) { const P = this.pool(), ok = [], lack = []; for (const q of L) { if (q.p || q.g && !q.id) { ok.push(q); continue; } const v = this.find(P, q); if (v) { v.used = 1; ok.push(q); } else lack.push(q); } return { ok, lack, cans: ok.reduce((n, q) => n + (COATS[q.p] || 0), 0), t: ok.reduce((n, q) => n + this.time(q), 0) / this.a.sim.rate('mech') }; }
  time(q) { return q.p ? COATS[q.p] * 6 : q.g ? q.id ? KIT[q.id].t + (q.was ? KIT[q.was].t * .4 : 0) : KIT[q.was].t * .6 : 8; }
  names(L) { const o = {}; for (const q of L) { const n = q.id ? low(q.id) : ROLLS[q.q]?.n || 'plain wheel'; o[n] = (o[n] || 0) + 1; } return Object.entries(o).map(([n, k]) => k > 1 ? `${k} ${n}s` : n).join(', '); }
  // ---------- doing it ----------
  fit() {
    const { a, c } = this, { sim, toast, me } = a, L = this.changes(), P = this.plan(L); if (!P.ok.length || me.mode !== 'free' || c.by) return; const no = a.spares.no(c) || P.ok.map(q => q.g ? this.held(c, q.g) : '').find(Boolean); if (no) return toast(`${no}.`, 1); if (sim.n('paint') < P.cans) return toast('Out of spray paint.', 1);
    if (this.s.lug && !kitOf(this.s.lug) && this.s.lug.k !== 'wheel') a.carry.drop(); this.want = this.now; c.try = null; this.settle(c); a.drive.take(c); this.q = P.ok; this.n = 0; a.view.hg = max(a.view.hg, this.span(c)); this.next();
  }
  next() {
    const { a, c } = this, { sim, snd, toast } = a, q = this.q?.shift(), key = 'v|auto|' + c?.id; if (!c) return; if (!q) { this.q = null; const n = this.n; this.back(); snd.play('done'); if (n) { sim.add('boredom', -.05 - n * .01); sim.add('sad', -.05); toast(n > 4 ? `The ${a.drive.name(c)} looks like a different car.` : 'Done.'); } a.draw(); return a.save(); }
    const K = q.g && KIT[q.id || q.was], p = q.w !== undefined ? a.spares.at(c, q.w) : this.stand(c, K ? K.at : 'door'), low_ = q.w !== undefined || K?.low, bar = q.w !== undefined ? `Wheel ${q.w + 1} of 4: ${ROLLS[q.q]?.n || 'plain wheel'}` : q.p ? { col: 'Spraying the body', two: 'Masking off, spraying the second colour', art: 'Laying down the artwork', trim: 'Doing the trim', rim: 'Spraying the wheels' }[q.p] : q.id ? `Fitting the ${low(q.id)}` : `Unbolting the ${low(q.was)}`;
    let begun = 0; this.step = () => { if (begun) return 0; begun = 1; if (hypot(a.me.p.x - c.x, a.me.p.z - c.z) > 5.5) return 0; go(); return 1; }; const go = () => { begun = 1; a.claim(key, () => a.perform(low_ ? 'kneel' : 'standwork', { off: () => a.net.drop(key), dur: this.time(q) / sim.rate('mech'), skill: 'mech', kind: 'work', bar, end: () => { a.free(); if (Math.random() < sim.slip * .5) { sim.add('pain', .1); toast('Slipped. Skinned a knuckle.', 1); this.back(); return a.perform('hurt'); } this.apply(q, p); this.next(); a.draw(); } }), 'Somebody is at the wheel.'); }; a.go(p.stand, go);
  }
  apply(q, p) {
    const { a, c } = this, r = c.auto, { sim, snd } = a, W = this.want, side = a.spares.side(c) ? -1 : 1, down = t => { const n = this.n % 5, [x, z] = a.cars.world(c, side * (body(c.k).w + 1.15), 1.3 - n * .75), ok = a.city.free(x, z, .2); a.carry.add({ ...t, ...(ok ? { x: +x.toFixed(2), y: +a.city.floor(x, z, c.y + .5).toFixed(3), z: +z.toFixed(2), a: +(c.yaw + PI / 2).toFixed(3) } : 0) }); };
    if (q.p) { if (sim.n('paint') < COATS[q.p]) return; sim.take({ paint: COATS[q.p] }); if (q.p === 'col') r.col = W.col; else { if (W[q.p] === 'none') delete r[q.p]; else r[q.p] = W[q.p]; if (/two|art/.test(q.p)) r.c2 = W.c2; } snd.play('stuff'); }
    else { const v = q.g && !q.id ? null : this.find(this.pool(), q); if (!v && !(q.g && !q.id)) return; v?.take(); if (q.g) { this.set(c, q.g, q.id); if (q.was) down({ k: 'x_' + q.was }); } else { const w = r.w = [...a.spares.rims(c)], old = w[q.w], was = r.ws?.[q.w]; w[q.w] = v.t.e; r.ws = [0, 1, 2, 3].map(i => i === q.w ? q.q : r.ws?.[i] || 0); r.c.tyres = min(...w); if (old >= 0) down({ k: 'wheel', e: old, c: CLASS[c.k], ...(was ? { q: was } : 0) }); } snd.play('clank', .8); a.horde.noise(c.x, c.z, 7, .02, 'work'); }
    this.n++; sim.did('mech', 3); this.settle(c); c.lights &= 1;
  }
  // stopped halfway, or finished: what he still wants stays tried on
  back() { const { c, want } = this; this.q = null; this.want = null; if (!c || !want) return; if (this.a.panel === 'auto') { c.try = want; if (!this.changes().length) c.try = null; } this.settle(c); }
  // ---------- pages ----------
  page(tab) {
    const { a, c } = this; this.tab = tab; const W = this.now, R = this.real(), cl = CLASS[c.k], P = this.pool(), chip = (k, v, n, on) => `<button data-a="@${k}" data-v="${v}" class="${on ? 'on' : ''}">${n}</button>`, dots = (k, table, cur, label, hex) => `<div class="chips dots" role="group" aria-label="${label}">${Object.entries(table).map(([n, h]) => `<button class="sw${cur(h) ? ' on' : ''}" style="background:${h}" data-a="@${k}" data-v="${h}" aria-label="${label}: ${n}" title="${n}"></button>`).join('')}</div>`;
    const row = (k, v, x, n, on, say, sub, dim) => `<button class="row pick${on ? ' on' : ''}${dim ? ' dim' : ''}" data-a="@${k}" data-k="${x}" data-v="${v}"><b>${n}</b><span>${say}</span>${sub ? `<small>${sub}</small>` : ''}</button>`;
    if (tab === 'looks') { const L = LOOKS[cl], same = o => JSON.stringify(this.build(o).kit) === JSON.stringify(W.kit) && this.build(o).ws.join() === W.ws.join(); return `<div class="chips">${Object.entries(L).map(([v, o]) => chip('look', v, o[0], same(o[1]))).join('')}${chip('bare', 1, 'As it left the factory', !Object.keys(W.kit).length && !W.ws.some(Boolean))}</div><p style="margin-top:14px">Trying things on is free. To fit them he needs the parts themselves: in his arms, on the ground close by, or in a boot or on a truck bed within ${NEAR} metres.</p><h3>Within reach</h3>${this.lying(P)}<p>${WHERE}</p>`; }
    if (tab === 'parts') return Object.entries(SPOTS).map(([g, t]) => { const L = choices(g, c.k); if (!L.length) return ''; return `<h3>${t}</h3>` + row('part', '', g, 'Standard', !W.kit[g], R.kit[g] ? '' : 'On it') + L.map(id => { const has = P.some(v => kitOf(v.t) === id), it = R.kit[g] === id; return row('part', id, g, KIT[id].n, W.kit[g] === id, it ? 'On it' : has ? 'Here' : 'Not here', `${KIT[id].say}. ${KIT[id].kg} kg`, !it && !has); }).join(''); }).join('') + `<p style="margin-top:14px">${WHERE}</p>`;
    if (tab === 'wheels') { const n = q => P.filter(v => v.t.k === 'wheel' && v.t.c === cl && (v.t.q || 0) === q).length, on = q => R.ws.filter(w => (w || 0) === q).length, L = ['0', ...Object.keys(ROLLS).filter(q => ROLLS[q].on.includes(cl))], F = { at: 'Better in sand and mud', mud: 'Made for mud and sand, slower on the road', bead: 'Goes on even with a flat', mesh: 'Light, good grip', dish: 'Wide, the most grip on the road', alloy: 'Lighter, a little more grip', white: 'Plain steel, painted' }; return L.map(v => { const q = v === '0' ? 0 : v, k = on(q), h = n(q); return row('wheels', v, '', cap(ROLLS[q]?.n || 'plain wheel').replace(/wheel$/, 'wheels'), W.ws.every(w => (w || 0) === q), k === 4 ? 'On it' : `${k ? `${k} on it, ` : ''}${h || 'none'} here`, F[q] || 'As they came', k < 4 && !h); }).join('') + `<h3>Colour of the wheels</h3>` + `<div class="chips">${chip('rim', 'none', 'As they came', W.rim === 'none')}</div>` + dots('rim', ROLLC, h => W.rim === h, 'Wheel colour'); }
    if (tab === 'paint') { const eq = h => lin(h).every((v, i) => abs(v - W.col[i]) < .012), set = (k, T) => `<div class="chips">${Object.entries(T).map(([v, n]) => chip(k, v, n, W[k] === v)).join('')}</div>`; return `<h3>Main colour</h3>${dots('col', PAINTS, eq, 'Main colour')}<h3>Second colour on</h3>${set('two', TWO)}<h3>Artwork</h3>${set('art', ART)}<h3>Second colour</h3>${dots('c2', PAINTS, h => W.c2 === h, 'Second colour')}<h3>Bumpers and mirrors</h3>${set('trim', TRIM)}<p style="margin-top:14px">Two cans for the body, one for each of the others.</p>`; }
    const k = a.drive.cond(c), seen = a.drive.seen(c), f = a.cars.tank(c); return Object.keys(FIX).map(i => { const F = FIX[i], v = k[i], bad = v < .3, no = v < 0 ? { battery: 'Bring one in his arms', radiator: 'Bring one in his arms', engine: 'Fit spark plugs under the bonnet', tyres: 'A wheel is off. Bring one' }[i] : !a.sim.has(F.use) ? `Needs ${listed(F.use)}` : ''; return `<div class="row" style="border:1px solid var(--line)"><b>${F.n}</b>${bad && v >= 0 ? `<button data-a="@mend" data-v="${i}" ${no ? 'disabled' : ''}>${F.job}</button>` : `<span>${v < 0 ? 'None in her' : round(v * 100) + '%'}</span>`}<span class="bar"><em class="${v < .3 ? 'low' : v < .65 ? 'mid' : ''}" style="width:${max(0, v) * 100}%"></em></span>${bad ? `<small>${no || listed(F.use)}</small>` : ''}</div>`; }).join('') + `<p>Tank: ${f === null ? 'not looked at yet' : `${f.toFixed(1)} of ${a.drive.tank(c)} L`}. Bodywork ${round((c.auto?.hp ?? 1) * 100)}%.</p>${c.auto?.hp < .95 ? `<button data-a="@beat" ${a.sim.n('scrap') < 2 ? 'disabled' : ''}>Beat the dents out</button><p style="margin-top:8px">2 × scrap metal.</p>` : ''}`;
  }
  lying(P) { const L = P.map(v => a_(this.a.carry.text(v.t))); function a_(t) { return cap(t); } const o = {}; for (const t of L) o[t] = (o[t] || 0) + 1; const e = Object.entries(o); return e.length ? `<p>${e.slice(0, 14).map(([n, k]) => k > 1 ? `${k} × ${n}` : n).join('<br>')}</p>` : '<p>No parts here yet.</p>'; }
  build(o) { const k = this.c.k, kit = {}; for (const g in SPOTS) { const id = o.kit?.[g]; if (id && fits(id, k)) kit[g] = id; } const q = ROLLS[o.ws]?.on.includes(CLASS[k]) ? o.ws : 0; return { kit, ws: [q, q, q, q], art: o.art || 'none' }; }
  foot() {
    const { a, c } = this; if (!c || this.q || a.me.mode === 'act') return ''; const L = this.changes(); if (!L.length) return ''; const P = this.plan(L), have = a.sim.n('paint'), short = have < P.cans, no = !P.ok.length || short; return `<span>${L.length === 1 ? '1 change' : L.length + ' changes'}<small class="${no || P.lack.length ? 'no' : ''}">${P.ok.length ? `${round(P.t)} seconds of work${P.cans ? `, ${P.cans} of ${have} paint cans` : ''}` : ''}${P.lack.length ? `${P.ok.length ? '. ' : ''}Not here: ${this.names(P.lack)}` : ''}</small></span><button data-a="@undo">Put back</button><button class="go" data-a="@fit" ${no ? 'disabled' : ''}>${P.lack.length && P.ok.length ? 'Fit what is here' : 'Fit it'}</button>`;
  }
  // the cars and bikes he could turn to instead
  others() { const o = [], { me, cars } = this.a; cars.near(9, c => { if (c.wreck === undefined && !c.by && hypot(c.x - me.p.x, c.z - me.p.z) < 9) o.push(c); }); if (this.c && !o.includes(this.c)) o.unshift(this.c); return o.slice(0, 5); }
  click(a, k, v) {
    const { c } = this, A = this.a; if (a === 'car') { let t = null; A.cars.near(14, q => { if (String(q.id) === v) t = q; }); if (t && t !== c) { this.shut(); this.open(t); } return; } if (!c || this.q) return; if (a === 'undo') { c.try = null; this.settle(c); return A.draw(); } if (a === 'fit') { this.fit(); return A.draw(); } if (a === 'mend') return A.drive.mend(c, v);
    if (a === 'beat') return A.spares.job(c, this.stand(c, 'door').stand, 'Beating the dents out', 14, r => { if (A.sim.n('scrap') < 2) return; A.sim.take({ scrap: 2 }); r.hp = min(1, r.hp + .4); r.glass = 1; A.snd.play('done'); A.toast('Straighter than it was.'); });
    if (a === 'part') this.wear({ kit: { ...this.now.kit, [k]: v || null } }); if (a === 'wheels') { const q = v === '0' ? 0 : v; this.wear({ ws: [q, q, q, q] }); } if (a === 'look') this.wear(this.build(LOOKS[CLASS[c.k]][v][1])); if (a === 'bare') this.wear({ kit: {}, ws: [0, 0, 0, 0] }); if (a === 'col') this.wear({ col: lin(v) }); if (['two', 'art', 'trim', 'rim', 'c2'].includes(a)) { const o = { [a]: v }; if (a === 'c2' && this.now.two === 'none' && this.now.art === 'none') o.two = 'roof'; this.wear(o); } A.draw();
  }
  // ---------- every frame ----------
  update(dt) {
    if ((this.t -= dt) > 0) return; this.t = .5; const { a, c } = this; a.sim.yard = this.here(); if (a.city) this.scatter(); if (this.line?.visible && !/act/.test(a.me.mode)) this.line.visible = false; if (!c) return;
    if (a.panel !== 'auto') return this.shut(); if (c.by || !this.here()) return a.closePanel(); if (this.q && a.me.mode === 'free' && !this.step?.()) { this.back(); a.draw(); } const sig = JSON.stringify([a.drive.cond(c), c.auto?.hp, a.me.mode === 'act', this.pool().map(v => v.t.k + (v.t.q || '')), a.sim.n('paint')]); if (sig !== this.sig) { this.sig = sig; a.draw(); }
  }
}
