// The other players: what their games say about them is played back a little late, so that it runs smoothly,
// and here are their bodies, clothes, weapons, vehicles and names.
import * as THREE from 'three';
import { sideOf } from './coachwork.js';
import { Hero } from './hero.js';
import { Arms } from './arms.js';
import { KEYS, newPose } from './rig.js';
import { ANIMS, ss } from './anims.js';
import { club } from './props.js';
import { body } from './cars.js';
import { TAKEN } from './ward.js';
// how low his hips are on a chair with the guitar: what is below that is the ground
let low; const seated = () => { if (low === undefined) { const p = newPose(); ANIMS.strumsit.f(p, 1); low = p.hipY; } return low; };
const { hypot, min, max, abs, sin, cos, atan2, PI, round } = Math, lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, wrap = a => atan2(sin(a), cos(a)), turn = (a, b, t) => a + wrap(b - a) * t, damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const KIND = { ride: 1, drive: 2, row: 3, pass: 4, roll: 5 }, SEAT = { bike: 1, auto: 2, boat: 3, pass: 4, roll: 5 }, ANG = 32767 / PI, FINE = 8192, SEE = 125;
const UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), Qa = new THREE.Quaternion(), Qb = new THREE.Quaternion(), ONE = new THREE.Vector3(), BACK = new THREE.Quaternion(0, 1, 0, 0);
// where people can sit besides the driver: across and along, row by row
const seats = {}; export const seatsOf = k => seats[k] ??= body(k).seats.flatMap(([z, n], row) => (n === 1 ? [.62] : n === 2 ? (x => [x, -x])(sideOf(body(k))) : n === 4 ? [.92, .52, -.52, -.92] : [.5, 0, -.5]).slice(row ? 0 : 1).map(x => [x, z])).slice(0, 18);
export class Others {
  constructor(a, net) { Object.assign(this, { a, net }); this.dv = new DataView(new ArrayBuffer(420)); }
  forget(p) { const { H, F } = p; p.tag?.remove(); p.tag = null; p.lug?.removeFromParent(); p.lug = null; p.on = 0; if (!H) return; H.group.removeFromParent(); for (const m of [H.body, H.foot, H.road]) m.geometry.dispose(); H.mat.map?.dispose(); H.mat.dispose(); H.rig.skeleton.dispose(); F?.hung.forEach(h => h?.strap?.traverse(m => m.geometry?.dispose())); p.H = p.F = null; }
  // something about him is new: his clothes, his weapons, what is in his hands
  dress(p, o) { if (!o || o.look) p.relook = 1; if (!o || o.sl) p.rearm = 1; }

  // ---------- my own movements, as the others get them ----------
  pack() {
    const { a, dv: v } = this, { me, hero, drive, boat, carry } = a, P = hero.pose, H = hero.group; if (!P) return null; const k = me.bed ? 4 : KIND[me.mode] || 0, up = me.bed && a.bed.car ? a.cars.make(a.bed.car) : null, lug = carry.lug && !a.arms.deck && carry.mesh.get(carry.lug), i16 = (o, x) => v.setInt16(o, clamp(round(x), -32767, 32767), true), f32 = (o, x) => v.setFloat32(o, x, true), at = (o, p) => { f32(o, p.x); f32(o + 4, p.y); f32(o + 8, p.z); }, quat = (o, q) => { i16(o, q.x * 32767); i16(o + 2, q.y * 32767); i16(o + 4, q.z * 32767); i16(o + 6, q.w * 32767); };
    v.setUint8(0, 1); v.setUint8(1, (hero.riding ? 1 : 0) | (hero.asleep ? 2 : 0) | (lug ? 4 : 0) | (!k || me.bed || me.rb >= 1 ? 8 : 0) | (up ? 16 : 0)); v.setUint16(2, performance.now() & 65535, true); at(4, H.position); quat(16, up ? Qb.copy(up.g.quaternion).invert().multiply(H.quaternion) : H.quaternion); i16(24, me.v * 256); v.setUint8(26, k); v.setUint8(27, k === 1 ? a.bs.indexOf(a.bike()) : 0); let o = 28;
    if (k && k !== 4) {
      const q = k === 1 ? a.bike() : k === 2 ? drive.at : null, b = boat.s, [x, y, z, yaw, tip, lean, steer, vel, more, thr, bits] = q ? [q.x, q.y, q.z, q.yaw, q.tip, k === 1 ? q.lean : q.bank, q.steer, q.v, k === 1 && q.man ? -q.man : max(0, q.kickT || 0), q.thr, (q.on ? 1 : 0) | (q.lights ? 2 : 0) | (q.brake ? 4 : 0) | (q.up ? 8 : 0) | (q.lk ? 16 : 0) | (q.hb || q.spin > .3 || abs(q.w || 0) > 1.3 ? 32 : 0)] : k === 5 ? a.roll.wire() : [b[0], boat.g.position.y, b[1], b[2], boat.u, boat.turn, boat.st || 0, boat.v, boat.go || 0, boat.amt, (me.rb > .5 ? 1 : 0) | (boat.face > 0 ? 2 : 0)];
      f32(o, x); f32(o + 4, y || 0); f32(o + 8, z); i16(o + 12, wrap(yaw) * ANG); i16(o + 14, tip * FINE); i16(o + 16, lean * FINE); i16(o + 18, steer * FINE); i16(o + 20, vel * 256); i16(o + 22, more * FINE); v.setUint8(o + 24, clamp(thr || 0) * 255); v.setUint8(o + 25, bits); o += 26;
    }
    if (lug) { at(o, lug.position); quat(o + 12, lug.quaternion); o += 20; } for (const n of KEYS) { i16(o, P[n] * FINE); o += 2; } return v.buffer.slice(0, o);
  }
  // ---------- and theirs, as they come in ----------
  moved(p, v) {
    if (v.byteLength < 28 + KEYS.length * 2) return; const now = performance.now() / 1000, i16 = o => v.getInt16(o, true), f32 = o => v.getFloat32(o, true), at = o => [f32(o), f32(o + 4), f32(o + 8)], quat = o => new THREE.Quaternion(i16(o), i16(o + 2), i16(o + 4), i16(o + 6)).normalize(), f = v.getUint8(1), k = v.getUint8(26), S = p.snaps, ms = v.getUint16(2, true);
    if (!S.length || now - p.heard > 8) { S.length = 0; p.tt = 0; p.off = undefined; p.jit = .02; p.iv = .12; p.lag = .15; p.T = -1; } else { const d = ((ms - p.ms) & 65535) / 1000; if (d > 32) return; p.tt += d; p.iv = lerp(p.iv, min(d, 1.1), d > p.iv ? .5 : .12); } p.ms = ms; p.heard = now;
    let o = 28, veh = null, lug = null; if (k && k !== 4) { if (v.byteLength < 54 + KEYS.length * 2) return; veh = { at: at(o), yaw: i16(o + 12) / ANG, tip: i16(o + 14) / FINE, lean: i16(o + 16) / FINE, steer: i16(o + 18) / FINE, v: i16(o + 20) / 256, more: i16(o + 22) / FINE, thr: v.getUint8(o + 24) / 255, bits: v.getUint8(o + 25) }; o += 26; } if (f & 4) { if (v.byteLength < o + 20 + KEYS.length * 2) return; lug = [at(o), quat(o + 12)]; o += 20; }
    const pose = new Float32Array(KEYS.length); for (let i = 0; i < pose.length; i++, o += 2) pose[i] = i16(o) / FINE; const s = { t: p.tt, f, at: at(4), q: quat(16), v: i16(24) / 256, k, veh, lug, pose }; if (!s.at.every(Number.isFinite) || veh && !veh.at.every(Number.isFinite) || lug && !lug[0].every(Number.isFinite)) return;
    // the least delay seen lately tells how his clock stands to mine, and what comes later than that is the wobble of the line
    const e = now - s.t; p.off = p.off === undefined ? e : min(e, p.off + .0015); p.jit = max(e - p.off, p.jit * .96); S.push(s); if (S.length > 40) S.shift();
  }

  // ---------- once a frame, before anything is placed ----------
  play(dt) {
    const now = performance.now() / 1000, { net, a } = this; for (const p of net.who.values()) {
      const S = p.snaps; if (p.card.seat && p.card.seat.k !== 'pass' && !p.veh && !p.dead) net.seated(p); if (!S.length || p.dead) continue; p.lag = damp(p.lag, clamp(p.iv * 1.15 + p.jit + .02, .07, .9), 1.5, dt); const T = p.T = max(p.T, now - p.off - p.lag); while (S.length > 1 && S[1].t <= T) S.shift(); let s = S[0], n = S[1] || s, u = n === s ? 0 : clamp((T - s.t) / (n.t - s.t)), over = n === s ? clamp(T - s.t, 0, .35) : 0; if (hypot(n.at[0] - s.at[0], n.at[2] - s.at[2]) > 14 + 60 * (n.t - s.t)) u = u > .5 ? 1 : 0;
      const q = p.s ??= { q: new THREE.Quaternion(), lug: [[0, 0, 0], new THREE.Quaternion()] }; q.a = s; q.b = n; q.u = u; q.f = u > .5 ? n.f : s.f; q.k = u > .5 ? n.k : s.k; q.v = lerp(s.v, n.v, u); q.x = lerp(s.at[0], n.at[0], u); q.y = lerp(s.at[1], n.at[1], u); q.z = lerp(s.at[2], n.at[2], u); q.q.slerpQuaternions(s.q, n.q, u); q.has = s.lug && n.lug ? 1 : 0; if (q.has) { for (let i = 0; i < 3; i++) q.lug[0][i] = lerp(s.lug[0][i], n.lug[0][i], u); q.lug[1].slerpQuaternions(s.lug[1], n.lug[1], u); }
      p.x = q.x; p.y = q.y; p.z = q.z; p.v = q.v; p.at = [q.x, q.z]; const A = s.veh, B = n.veh; if (!p.veh || !A || !B || s.k !== n.k || SEAT[p.card.seat.k] !== s.k) continue; const W = p.veh, x = lerp(A.at[0], B.at[0], u), y = lerp(A.at[1], B.at[1], u), z = lerp(A.at[2], B.at[2], u), yaw = turn(A.yaw, B.yaw, u), v = lerp(A.v, B.v, u), go = v * over, X = x + sin(yaw) * go, Z = z + cos(yaw) * go, L = f => lerp(A[f], B[f], u), bits = (u > .5 ? B : A).bits;
      if (W.onroll) { W.q = { x: X, y, z: Z, st: yaw, tw: turn(A.tip, B.tip, u), whip: turn(A.lean, B.lean, u), steer: L('steer'), v, crank: turn(A.more, B.more, u), bits }; continue; }
      if (W.boat) { const b = a.sim.s.boat, o = a.boat; b[0] = X; b[1] = Z; b[2] = yaw; o.guest = { u: A.tip > B.tip + .3 ? (A.tip + (B.tip + 1 - A.tip) * u) % 1 : L('tip'), turn: L('lean'), st: L('steer'), v, go: L('more'), amt: L('thr'), in: bits & 1, face: bits & 2 ? 1 : -1 }; net.boatWas = [X, Z, yaw, 0]; continue; }
      W.dist = bits & 16 ? 0 : v * dt; Object.assign(W, { x: X, y, z: Z, yaw, tip: L('tip'), steer: L('steer'), v, thr: L('thr'), on: bits & 1, lights: bits & 2 ? 1 : 0, brake: bits & 4 ? 1 : 0, lk: bits & 16 ? 1 : 0, hb: bits & 32 ? 1 : 0 }); if (s.k === 1) { W.lean = L('lean'); W.up = bits & 8 ? 1 : 0; W.kickT = max(0, L('more')); W.man = max(0, -L('more')); W.rpm = W.on ? damp(W.rpm || 800, W.thr * 2400 + abs(v) / (24 * (W.R?.rev || 1)) * 2600 + 820, 6, dt) : 0; } else { W.bank = L('lean'); if (W.on) a.drive.rev(W, dt); else W.rpm = 0; }
    }
  }

  // ---------- after the vehicles stand where they are ----------
  draw(dt) {
    const { a, net } = this, { me } = a; let built = 0; if (me.mode === 'pass' && me.host) this.ride(a.hero.group, me.host, dt, 1);
    for (const p of net.who.values()) {
      if (p.dead) { p.deadT += dt; if (p.bed && p.deadT > TAKEN && !p.s?.bed) { const B = p.bed.at; p.s = { q: new THREE.Quaternion().setFromAxisAngle(UP, B[3]), lug: [[0, 0, 0], new THREE.Quaternion()], x: B[0], y: B[1], z: B[2], v: 0, f: 0, k: 0, bed: B }; p.x = B[0]; p.y = B[1]; p.z = B[2]; } if (!p.s && p.at && !p.off) { const [x, z] = p.at; if (a.city.square(x, z)?.plan) { p.s = { q: new THREE.Quaternion(), lug: [[0, 0, 0], new THREE.Quaternion()], x, z, y: a.city.floor(x, z, 1e9), v: 0, f: 0, k: 0 }; p.x = x; p.z = z; p.y = p.s.y; } } } const s = p.s, d = s ? hypot(s.x - me.p.x, s.z - me.p.z) : 1e9;
      if (d > 200 && p.H) this.forget(p); if (!s || d > SEE) { if (p.H) p.H.group.visible = false; if (p.lug) p.lug.visible = false; p.on = 0; continue; }
      if (!p.H) { if (built || !p.card.look) continue; built = 1; p.H = new Hero(p.card.look); a.scene.add(p.H.group); p.props = {}; p.pose = newPose(); p.relook = 0; p.rearm = 1; } else if (p.relook && !built) { built = 1; p.relook = 0; p.H.wear(p.card.look); }
      const { H, card } = p, G = H.group; p.on = 1; G.visible = true; if (H.riding !== !!(s.f & 1)) H.setRiding(!!(s.f & 1));
      if (p.dead && s.bed) { Object.assign(p.pose, newPose()); ANIMS.sleep.f(p.pose, p.deadT); G.position.set(s.x, s.y, s.z); G.quaternion.copy(s.q); H.update(dt, p.pose, true); this.hands(p, []); this.arms(p, 1); if (p.lug) p.lug.visible = false; continue; }
      if (p.dead && a.fallen.shows(p.id)) { G.visible = false; p.on = 0; continue; }
      if (p.dead) { const t = min(p.deadT, ANIMS.die.dur); Object.assign(p.pose, newPose()); ANIMS.die.f(p.pose, t); G.position.set(s.x, s.y, s.z); if (s.k) { s.k = 0; G.rotation.set(0, 0, 0); } H.update(dt, p.pose, p.deadT > 1.2); this.hands(p, []); this.arms(p, 1); if (p.lug) p.lug.visible = false; continue; }
      if (!s.a) { G.visible = false; p.on = 0; continue; } const A = s.a.pose, B = s.b.pose; KEYS.forEach((k, i) => { p.pose[k] = lerp(A[i], B[i], s.u); }); if (!this.seat(p, G, s)) { G.position.set(s.x, s.y, s.z); G.quaternion.copy(s.q); } H.update(dt, p.pose, !!(s.f & 2)); this.hands(p, card.h || []); this.arms(p);
      if (p.lugk !== card.lug) { p.lug?.removeFromParent(); p.lug = null; p.lugk = card.lug; if (card.lug) { p.lug = a.carry.model(card.lug); a.scene.add(p.lug); } } if (p.lug) { p.lug.visible = !!s.has; if (s.has) { p.lug.position.set(...s.lug[0]); p.lug.quaternion.copy(s.lug[1]); } }
      p.x = G.position.x; p.y = G.position.y; p.z = G.position.z; if (!card.seat && a.sight.off(p.x, p.y, p.z)) { G.visible = false; if (p.lug) p.lug.visible = false; }
    }
  }
  // sat on the machine itself, so that nobody slides about on it
  seat(p, G, s) {
    const { a, net } = this, c = p.card.seat; if (!c || !s.k || !(s.f & 8) || SEAT[c.k] !== s.k) return 0; if (c.k === 'pass') return this.ride(G, c, 0, 0, s.f & 16 ? s.q : null); const q = p.veh; if (!q || q.onroll) return 0;
    if (c.k === 'bike') { const B = a.rig(c.i); B.lean.updateWorldMatrix(true, false); B.lean.matrixWorld.decompose(G.position, G.quaternion, ONE); return 1; } if (c.k === 'auto') { const L = a.cars.make(q), [x, , z] = a.drive.seat(q); L.g.updateMatrixWorld(true); G.position.set(x, 0, z).applyMatrix4(L.g.matrixWorld); G.quaternion.copy(L.g.quaternion); return 1; }
    a.boat.g.updateWorldMatrix(true, false); a.boat.g.matrixWorld.decompose(G.position, G.quaternion, ONE); if ((a.boat.guest?.face ?? -1) < 0) G.quaternion.multiply(BACK); return 1;
  }
  // taken along by somebody else. mine: I am the one, and climb on over half a second
  ride(G, h, dt = 0, mine, turn) {
    const { a, net } = this, { me } = a, q = net.vehicle(h.of); if (!q) return 0; if (h.of.k === 'bike') { const B = a.rig(h.of.i); B.lean.updateWorldMatrix(true, false); B.lean.matrixWorld.decompose(V, Qa, ONE); } else { const L = a.cars.make(q), [x, z] = seatsOf(q.k)[h.n - 1] || [0, 0]; L.g.updateMatrixWorld(true); if (h.n > 100 && a.seats.has(q)) { const [X, Y, Z, A] = a.seats.at(G, h, q.k, dt || a.dt || .016, mine); V.set(X, Y, Z).applyMatrix4(L.g.matrixWorld); Qa.copy(L.g.quaternion).multiply(turn || Qb.setFromAxisAngle(ONE.set(0, 1, 0), A)); ONE.set(1, 1, 1); } else { V.set(x, 0, z).applyMatrix4(L.g.matrixWorld); Qa.copy(L.g.quaternion); } }
    const w = mine ? ss(0, 1, me.rb) : 1; if (w >= 1) { G.position.copy(V); G.quaternion.copy(Qa); return 1; } const y = lerp(me.from[0].y, V.y, w) + sin(w * PI) * .16; G.position.lerpVectors(me.from[0], V, w); G.position.y = y; G.quaternion.copy(Qb.setFromAxisAngle(ONE.set(0, 1, 0), me.from[1])).slerp(Qa, w); return 1;
  }
  // what he holds. Every one of them needs his own copy of it
  prop(p, k) { if (typeof k === 'string' && k.startsWith('t:')) { const T = this.a.toss, i = k.slice(2); return T.can(i) ? p.props[k] ??= T.make(i) : null; } if (typeof k === 'string' && /^b:\d+$/.test(k)) return p.props[k] ??= club(+k.slice(2) % 64); const src = this.a.props[k]; if (!src || !Object.hasOwn(this.a.props, k)) return null; return p.props[k] ??= src.clone(true); }
  hands(p, [r, l, guitar, flat]) {
    const { H } = p, { a } = this, G = H.group; H.hold('R', r ? this.prop(p, r) : null); H.hold('L', l ? this.prop(p, l) : null); this.a.bows.string(H); if (p.gt !== guitar) { p.gt = guitar; const g = this.prop(p, 'guitar'); if (guitar) { G.add(g); a.strum.lay(g, guitar); } else g.removeFromParent(); }
    /* down on the ground with it */ if (guitar === 1 && p.pose) a.strum.lay(this.prop(p, 'guitar'), 1, [0, p.pose.hipY < -.6 ? p.pose.hipY - seated() : 0]); if (guitar === 2 && p.pose) { const w = ss(.08, .6, p.v || 0); a.strum.lay(this.prop(p, 'guitar'), 2, [p.pose.hipX * w, p.pose.hipY * w]); } const k = flat?.[0]; if (p.fl !== k) { if (p.fl) this.prop(p, p.fl)?.removeFromParent(); p.fl = k; } if (k) { const q = this.prop(p, k); if (q) { G.add(q); q.visible = true; q.position.set(+flat[1] || 0, +flat[2] || 0, +flat[3] || 0); q.rotation.set(k === 'book' ? .62 : 0, 0, 0); } }
  }
  // his weapons hang on him the way mine do on me
  arms(p, bare) {
    const { a } = this, { H, card } = p, F = p.F ??= Object.assign(Object.create(Arms.prototype), { a: { hero: H, props: a.props, sim: { s: { slots: [] } } }, hung: [null, null, null, null], ext: a.arms.ext, pic: {}, spilt: [], ray: new THREE.Raycaster(), t: 0, dur: 0, out: -1, in: -1 }), sat = !!card.seat && !a.bed.has(a.net.vehicle(card.seat.of)); if (p.rearm || F.lookKey !== H.look || F.sat !== sat || F.bare !== bare) { p.rearm = 0; F.sat = sat; F.bare = bare; F.a.sim.s.slots = [0, 1, 2, 3].map(n => { const [k, c] = String(!bare && card.sl?.[n] || '').split(':'); return k && Object.hasOwn(a.props, k) ? { k, p: +c || 0 } : null; }); F.dress(); } F.show(card.at ?? -1, -1, card.bed, card.seat?.k === 'auto' || sat && card.seat?.of?.k === 'auto');
  }

  // ---------- names over their heads ----------
  tags() {
    const { a, net } = this, { me, eyes } = a, cam = eyes.on ? eyes.cam : a.cam, box = net.el.names, W = innerWidth, H = innerHeight, show = a.playing && a.view.mode === 'play'; box.hidden = !show; if (!show) return;
    for (const p of net.who.values()) {
      const d = p.on ? hypot(p.x - me.p.x, p.z - me.p.z) : 1e9, say = p.sayT > 0 ? p.says : ''; let t = p.tag; if (d > 70 || d > 25 && eyes.on && !say) { if (t) t.hidden = true; continue; } if (!t) { t = p.tag = document.createElement('div'); t.append(document.createElement('b'), document.createElement('span')); t.firstChild.textContent = p.name; box.append(t); }
      const low = p.dead || p.card.zz ? .5 : p.card.bed ? .9 : p.card.seat ? p.card.seat.k === 'bike' || p.card.seat.of?.k === 'bike' ? 1.75 : 2.0 : 2.02; V.set(p.x, p.y + low, p.z).project(cam); const out = V.z > 1 || abs(V.x) > 1.05 || abs(V.y) > 1.05; t.hidden = out; if (out) continue; t.style.transform = `translate(${round((V.x + 1) / 2 * W)}px,${round((1 - V.y) / 2 * H)}px) translate(-50%,-100%)`; const c = p.dead ? 'gone' : p.card.hp < .3 ? 'low' : ''; if (t.className !== c) t.className = c; if (t.lastChild.textContent !== say) t.lastChild.textContent = say;
    }
  }
}
