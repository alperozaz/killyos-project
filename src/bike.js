// A motorcycle built from separate, removable parts, in any combination the garage offers.
import * as THREE from 'three';
import { pipe, rod, rbox, Kit, v3 } from './geo.js';
import { MATS, springs, tankTex, fenderTex, sideTex } from './bikekit.js';
import { B, chassis, GRIPS, SEATS, pegAt } from './bikeparts.js';
import { PAINTS, METALS, RIMS, HIDES, tidyCfg } from './garage.js';
const { sin } = Math;
// id: [name, how far it moves when the bike is pulled apart, name on the Alp X, on the Poyraz, on the Katır]
export const PARTS = {
  frame: ['Frame', [0, 0, 0]], engine: ['V-twin engine', [0, 0, 0], 'Single-cylinder engine', 'Parallel twin engine'], plugs: ['Spark plugs', [.32, .22, .1], 'Spark plug', 'Spark plugs', 'Spark plug'], carb: ['Carburettor', [-.42, .05, .12], 'Throttle body', 'Throttle bodies', 'Throttle body'], battery: ['Battery', [.42, .1, -.1]], chain: ['Drive chain', [.38, -.05, -.15]],
  exhaust: ['Exhaust', [-.45, -.05, -.12]], tank: ['Fuel tank', [0, .42, .06], 'Tank and shrouds', 'Tank and shrouds', 'Tank and side covers'], seat: ['Seat', [0, .40, -.18]], shocks: ['Rear shocks', [0, .16, -.34], 'Monoshock'], rearWheel: ['Rear wheel', [0, 0, -.55], 'Rear wheel', 'Rear wheel', 'Rear wheels'], frontWheel: ['Front wheel', [0, 0, .58], 'Front wheel', 'Front wheel', 'Front wheels'],
  forks: ['Forks', [0, .02, .30], 'Forks', 'Forks', 'Front suspension'], bars: ['Handlebars', [0, .5, .22]], headlight: ['Headlight', [0, .16, .62]], brakes: ['Brakes', [.34, 0, .42]], fenders: ['Fenders', [0, .22, -.12], 'Bodywork', 'Bodywork', 'Mudguards'], taillight: ['Tail light', [0, .1, -.72]],
  fairing: ['Fairing', [0, .34, .80]], luggage: ['Luggage', [0, .42, -.62]], guard: ['Protection', [0, -.06, .34]],
};
export const partName = (id, model) => PARTS[id][{ alpx: 2, sport: 3, quad: 4 }[model] ?? 0] ?? PARTS[id][model === 'vtwin' ? 0 : 2] ?? PARTS[id][0];
// what turns with the bars. On the quad that is only the bars, and each front wheel turns on a pivot of its own
const STEER = ['frontWheel', 'forks', 'bars', 'headlight', 'brakes', 'fairing'], FRONT = { fenders: 'frontFender', guard: 'frontGuard' };
// which parts need new geometry when an option changes; null means all of them
const AFFECTS = { model: null, stance: null, tank: ['tank'], seat: ['seat', 'taillight', 'frame'], bars: ['bars'], mirrors: ['bars'], forks: ['forks'], lamp: ['headlight', 'fairing'], fairing: ['fairing'], wheels: ['frontWheel', 'rearWheel'], tyres: ['frontWheel', 'rearWheel', 'fenders', 'taillight'], fenders: ['fenders', 'taillight', 'frame'], exhaust: ['exhaust', 'luggage'], covers: ['engine'], air: ['carb'], pegs: ['frame'], luggage: ['luggage'], guard: ['guard', 'fenders'] };
const FLASH = ['lens', 'red', 'glass', 'decal'];

// one headlight for them all: it hangs on the one he rides
const LAMP = new THREE.SpotLight(0xffe2b0, 0, 14, .5, .6, 1.2);
// parts that are seen to be gone once they are out
const HIDE = new Set(['plugs', 'battery', 'chain', 'carb', 'frontWheel', 'rearWheel']);
export class Bike {
  constructor(cfg) {
    this.soil = { value: new THREE.Vector4() }; this.group = new THREE.Group(); this.lean = new THREE.Group(); this.group.add(this.lean); this.cfg = tidyCfg(cfg); this.explode = 0; this.parts = {}; this.fx = {};
    // steering pivots around the raked head tube
    this.steerA = new THREE.Group(); this.steerB = new THREE.Group(); this.steerC = new THREE.Group(); this.steerA.add(this.steerB); this.steerB.add(this.steerC); this.lean.add(this.steerA); this.front = new THREE.Group(); this.steerC.add(this.front); this.kick = new THREE.Group(); this.stand = new THREE.Group(); this.lean.add(this.kick, this.stand);
    for (const id in PARTS) { const g = new THREE.Group(); g.name = id; (STEER.includes(id) ? this.front : this.lean).add(g); this.parts[id] = { g, cond: 1, mats: {}, missing: false }; } for (const id in FRONT) this.front.add(this.fx[id] = new THREE.Group());
    for (const id of ['frontWheel', 'rearWheel']) { const s = new THREE.Group(), i = new THREE.Group(); s.add(i); this.parts[id].g.add(s); this.parts[id].spin = s; this.parts[id].inner = i; }
    this.lamp = LAMP; if (!LAMP.parent) this.light(); this.fit();
  }
  sm(m) { this.shared ??= {}; return this.shared[m] ??= MATS[m](); }
  mat(id, m) { const p = this.parts[id].mats; if (!p[m]) { p[m] = MATS[m](); if (p[m].userData.u) p[m].userData.u.soil = this.soil; } return p[m]; }
  clear(o) { for (const c of [...o.children]) if (c.isMesh) { c.geometry.dispose(); o.remove(c); } }
  // set up the chassis geometry, then every part on it
  fit() {
    const G = this.G = chassis(this.cfg); this.axle = [G.AR[1], G.AR[2]]; this.steerA.position.set(...G.HEAD); this.steerA.rotation.x = -G.rake; this.steerC.rotation.x = G.rake; this.front.position.set(...G.HEAD.map(v => -v));
    for (const [id, a] of [['frontWheel', G.AF], ['rearWheel', G.AR]]) { const p = this.parts[id]; p.spin.position.set(...a); p.inner.position.set(...a.map(v => -v)); }
    const on = (g, turns) => { const h = turns ? this.front : this.lean; if (g.parent !== h) h.add(g); }; for (const id of STEER) on(this.parts[id].g, !G.quad || id === 'bars' || id === 'fairing'); for (const id in FRONT) on(this.fx[id], !G.quad); this.stand.visible = !G.quad;
    for (const id of ['frontWheel', 'rearWheel']) { const p = this.parts[id]; if (G.quad && !p.twin) { const s = p.twin = new THREE.Group(), i = s.inner = new THREE.Group(); s.add(i); p.g.add(s); s.rotation.order = 'YXZ'; } if (p.twin) p.twin.visible = G.quad; p.spin.rotation.order = 'YXZ'; if (G.quad) { p.spin.position.x = G.hw; p.twin.position.set(-G.hw, ...p.spin.position.toArray().slice(1)); p.twin.inner.position.copy(p.inner.position); } else p.spin.rotation.y = 0; }
    this.clear(this.kick); if (G.kick) { this.kick.position.set(...G.kick); const k = new Kit(); k.add('steel', pipe([[0, 0, 0], [-.012, .08, -.004], [-.018, .185, -.006]], .010, 8, 8), rod([-.01, .185, -.006], [-.085, .185, -.006], .009)); k.add('rubber', rod([-.028, .185, -.006], [-.085, .185, -.006], .015)); k.build(m => this.sm(m), this.kick); }
    this.clear(this.stand); this.stand.position.set(...G.stand); const s = new Kit(), h = G.stand[1]; s.add('steel', pipe([[0, 0, 0], [.065, -h * .46, .03], [.127, -h * .84, .055]], .011, 8, 8), rbox(.055, .010, .046, .003, .135, -h * .865, .058, 0, 0, -.12), springs([.003, .010, -.05], [.060, -h * .42, .02], .007, 7)); s.build(m => this.sm(m), this.stand);
    this.lampY = .84 + G.dH[1]; if (this.lamp.parent === this.front) this.lamp.position.y = this.lampY; for (const id in PARTS) this.rebuild(id); this.tint();
  }
  rebuild(id) {
    const p = this.parts[id], host = p.inner || p.g, k = new Kit(); this.clear(host); B[id](k, this.cfg, this.G); k.build(m => this.mat(id, m), host); if (FRONT[id]) { this.clear(this.fx[id]); const f = new Kit(); B[FRONT[id]](f, this.cfg, this.G); f.build(m => this.mat(id, m), this.fx[id]); }
    if (p.twin) { for (const m of [...p.twin.inner.children]) p.twin.inner.remove(m); if (this.G.quad) for (const m of host.children) if (m.isMesh) { const w = new THREE.Mesh(m.geometry, m.material); w.castShadow = w.receiveShadow = true; p.twin.inner.add(w); } }
    for (const h of [host, this.fx[id]]) h?.children.forEach(m => { if (m.material === p.mats.glass) { m.castShadow = false; m.renderOrder = 2; } }); this.setCond(id, p.cond);
  }
  // colours and textures only; no new geometry
  tint() {
    const c = this.cfg, key = [c.paint, c.trim, c.livery, c.finish, c.badge, c.model].join(); if (key !== this.key) { this.key = key; this.tx?.forEach(t => t.dispose()); this.tx = [tankTex(c), fenderTex(c), sideTex(c)]; }
    const [met, env] = METALS[c.metal], hide = HIDES[c.hide], fin = { gloss: [90, .06], satin: [16, .02], flake: [120, .13], patina: [10, 0] }[c.finish];
    for (const [id, { mats: m }] of Object.entries(this.parts)) { m.chrome?.color.set(met); if (m.chrome) { m.chrome.reflectivity = env; m.chrome.combine = env > .3 ? THREE.MixOperation : THREE.AddOperation; m.chrome.specular.set(env > .3 ? 0xffffff : 0x555555); m.chrome.needsUpdate = true; } m.frame?.color.set(PAINTS[c.frameCol]); if (m.rim) { m.rim.color.set(RIMS[c.rims]); m.rim.reflectivity = c.rims === 'Chrome' ? .7 : c.rims === 'Gold' ? .3 : .06; m.rim.specular.set(RIMS[c.rims]).multiplyScalar(c.rims === 'Chrome' ? 1.3 : .8); m.rim.combine = c.rims === 'Chrome' ? THREE.MixOperation : THREE.AddOperation; m.rim.needsUpdate = true; } m.leather?.color.set(hide); m.trimP?.color.set(PAINTS[c.trim]); for (const k of ['paint', 'side', 'trimP']) if (m[k]) { if (k !== 'trimP') m[k].map = k === 'side' ? this.tx[2] : id === 'tank' ? this.tx[0] : this.tx[1]; m[k].shininess = fin[0]; m[k].reflectivity = fin[1]; m[k].specular.set(c.finish === 'gloss' || c.finish === 'flake' ? 0x6e6a62 : 0x33322e); m[k].needsUpdate = true; } } for (const m of Object.values(this.shared || {})) if (m === this.shared.chrome) m.color.set(met);
  }
  // move to a new setup, rebuilding as little as possible
  apply(cfg) { const n = tidyCfg(cfg), todo = new Set(); let all = false; for (const k in n) if (n[k] !== this.cfg[k]) { if (AFFECTS[k] === null) all = true; else (AFFECTS[k] || []).forEach(i => todo.add(i)); } this.cfg = n; if (all) this.fit(); else { todo.forEach(i => this.rebuild(i)); this.tint(); } if (this.lit) this.highlight(this.lit); }
  set(k, v) { this.apply({ ...this.cfg, [k]: v }); }
  setCond(id, c) { const p = this.parts[id]; p.cond = c; for (const m of Object.values(p.mats)) m.userData.u.g.value = Math.max(0, 1 - Math.max(0, c)) * .95; if (HIDE.has(id) && p.missing !== c < 0) { this.setMissing(id, c < 0); this.blocks(); } }
  // what it stands on while a wheel is off
  blocks() { const off = this.parts.frontWheel.missing || this.parts.rearWheel.missing; if (off && !this.block) { this.block = new THREE.Mesh(new THREE.BoxGeometry(.24, .20, .30).translate(0, .10, .02), new THREE.MeshLambertMaterial({ color: 0x6b4a2c })); this.block.castShadow = this.block.receiveShadow = true; this.group.add(this.block); } if (this.block) this.block.visible = off; }
  setMissing(id, m) { this.parts[id].missing = m; this.parts[id].g.visible = !m; }
  highlight(id) { this.lit = id; for (const [n, p] of Object.entries(this.parts)) for (const [mn, m] of Object.entries(p.mats)) if (!FLASH.includes(mn)) m.emissive.setHex(n === id ? 0x4a1508 : 0); }
  get tris() { let n = 0; this.group.traverse(o => { if (o.isMesh && !o.isSkinnedMesh) n += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; }); return n | 0; }
  // o: {dist travelled this frame, steer, lean, on, kick 0..1, flat}
  update(dt, o) {
    const G = this.G, t = this.t = (this.t || 0) + dt; this.parts.frontWheel.spin.rotation.x += o.dist / G.Rf; this.parts.rearWheel.spin.rotation.x += o.dist / G.Rr; if (G.quad) for (const [p, a] of [[this.parts.frontWheel, o.steer], [this.parts.rearWheel, 0]]) { p.spin.rotation.y = a; p.twin.rotation.set(-p.spin.rotation.x, a + Math.PI, 0); } this.steerB.rotation.y = o.steer; this.lean.rotation.z = o.lean; this.lean.position.y = o.on ? .0016 * sin(t * 61) : 0;
    this.kick.rotation.x = o.kick; this.stand.rotation.set((o.stand ?? 1) ? 0 : 1.35, 0, (o.stand ?? 1) ? 0 : .5); const e = this.explode; for (const [id, p] of Object.entries(this.parts)) { const d = PARTS[id][1]; p.g.position.set(d[0] * e, d[1] * e, d[2] * e); } this.fx.fenders.position.set(0, .13 * e, .62 * e); this.fx.guard.position.set(0, .1 * e, 1.0 * e); if (G.kick) this.kick.position.x = G.kick[0] - .3 * e; this.steerA.position.z = G.HEAD[2] + .12 * e;
    const L = o.lights ? 1 : 0; if (this.lamp.parent === this.front) { if (this.long !== !!o.long) { this.long = !!o.long; this.lamp.distance = o.long ? 60 : 14; this.lamp.decay = o.long ? .95 : 1.2; this.lamp.target.position.set(0, o.long ? .35 : .1, o.long ? 13 : 4); } this.lamp.intensity = L * (o.long ? 78 : 26); } this.parts.headlight.mats.lens?.emissive.setRGB(2.4 * L, 2.1 * L, 1.5 * L); this.parts.taillight.mats.red?.emissive.setRGB((o.brake ? 2.6 : 1) * L, .05 * L, .03 * L);
  }
  light() { this.front.add(this.lamp, this.lamp.target); this.lamp.position.set(0, this.lampY ?? .84, .66); this.long = null; this.lamp.intensity = 0; }
  // contact points for the rider, in this.lean space
  points(steer) {
    const c = this.cfg, H = this.G, { grip, dir, reach } = GRIPS[c.bars]; this.steerB.updateMatrixWorld(true); this.lean.updateWorldMatrix(true, true); const inv = this.lean.matrixWorld.clone().invert(), M = this.front.matrixWorld;
    const P = a => { const v = v3(a).clone().applyMatrix4(M).applyMatrix4(inv); return [v.x, v.y, v.z]; }, D = a => { const v = v3(a).clone().transformDirection(M).transformDirection(inv); return [v.x, v.y, v.z]; };
    // palm sits on top of the grip: fingers wrap forward and down, thumbs point inboard
    const mk = s => { const o = P([s * grip[0], grip[1] + H.dH[1], grip[2] + H.dH[2]]), out = D([s * dir[0], dir[1], dir[2]]), td = out.map(v => -v); const fwd = v3([0, -.55, .85]); fwd.addScaledVector(v3(out), -fwd.dot(v3(out))).normalize(); const palmDown = new THREE.Vector3().crossVectors(v3(td), fwd).multiplyScalar(s > 0 ? 1 : -1); return { fd: [fwd.x, fwd.y, fwd.z], td, w: [0, 1, 2].map(i => o[i] - fwd.getComponent(i) * .082 - palmDown.getComponent(i) * .030 + out[i] * .022) }; };
    const L = mk(1), R = mk(-1), sz = SEATS[c.seat]; return { gripL: L.w, gfL: L.fd, gtL: L.td, gripR: R.w, gfR: R.fd, gtR: R.td, seat: [0, sz[0] + H.dS[1], sz[1]], peg: pegAt(c, H), kick: H.kick ? [-.22, .39 + .185, -.17] : null, reach, steer, four: H.quad };
  }
}
