// Firearms: raising, aiming, firing, reloading. Loud, and everything in earshot comes to look.
import * as THREE from 'three';
import { WEAPONS, ITEMS } from './sim.js';
import { clamp } from './anims.js';
const { sin, cos, tan, abs, max, min, hypot, atan2, random, PI } = Math, wrap = a => atan2(sin(a), cos(a)), bell = () => (random() + random() + random() - 1.5) / .75, LOW = q => q.st === 'down' || q.st === 'fall' || q.crawl;
export class Guns {
  constructor(a) { Object.assign(this, { a, gap: 0, rack: 0, load: 0, kick: 0, want: 0, heat: 0, jam: 0 }); this.m = new THREE.Vector3(); this.line = new THREE.Mesh(new THREE.BoxGeometry(.012, .012, 1).translate(0, 0, .5), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: .34, depthWrite: false, fog: false })); this.line.visible = false; this.line.frustumCulled = false; a.scene.add(this.line); }
  get k() { return this.a.arms.k; }
  get W() { const W = WEAPONS[this.k]; return W.gun ? W : null; }
  get left() { return this.a.sim.item?.m || 0; }
  set left(n) { const i = this.a.sim.item; if (i) i.m = n; }
  // what goes into it: arrows, bolts and stones come in kinds (bows.js)
  get am() { return this.a.bows.kind(); }
  get spare() { return this.W ? this.a.sim.n(this.am) : 0; }
  get verb() { const W = this.W; return W.left ? 'Draw' : W.bow ? 'Shoot' : 'Fire'; }
  // how far a shot may stray: worse on the move, tired, hurt or firing fast; better crouched with the gun held steady
  get spread() { const { me, sim } = this.a, N = sim.s.needs; return this.W.spread * this.a.bows.sway * (1 - .45 * sim.skill(this.W.bow ? 'bow' : 'shoot')) * (.55 + (me.steady > .35 ? 0 : .7) + me.v * .42 + (me.bed ? min(1.5, abs(this.a.bed.v) * .07) * (this.a.bed.low ? .45 : 1) : 0) + (this.a.cabin.on ? min(1.6, this.a.cabin.v * .10) * (this.a.cabin.wheel ? 1.5 : 1) + (this.a.cabin.wheel ? .5 : .1) : 0) + this.heat * .8 + N.pain * .7 + N.tired * .5 + N.exertion * .5 - (me.lie > .8 ? .36 : me.crouch > .5 ? .2 : 0)); }
  pull() { if (this.W.left) return this.a.bows.begin(); if (this.load > 0) return; this.want = .55; }
  reload() {
    const { a, W } = this; const C = a.cabin; if (!W || this.load > 0 || a.me.mode !== 'free' && !(C.on && !a.me.act)) return; if (W.left || W.bow && this.left >= W.mag) return a.bows.swap(); if (a.carry.lug && this.left < W.mag && this.spare) a.carry.drop(); if (this.jam) { this.load = 1.1 * (1 - .35 * a.sim.skill('shoot')); this.fix = 1; a.snd.play('rack'); return; } if (this.left >= W.mag) return a.toast('Already full.'); if (!this.spare) return a.toast(`No ${ITEMS[W.ammo][0].toLowerCase()}${W.bow ? 's' : ''} left.`, 1); this.load = W.load * (C.on && C.wheel && C.v > 1 ? 1.6 : 1) * (1 + a.sim.s.needs.stress * .4) * (1 - .35 * a.sim.skill(W.bow ? 'bow' : 'shoot')); this.dur = this.load; this.fix = 0; if (W.bow) a.sim.exert(.03); a.snd.play(W.bow ? 'span' : 'magout');
  }
  drop() { this.a.bows.drop(); this.load = 0; this.want = 0; this.rack = 0; }
  update(dt, aimYaw) {
    const { a, W } = this, { me, sim, snd } = a; this.gap = max(0, this.gap - dt); if (this.rack > 0 && (this.rack -= dt) <= 0) snd.play('rack', .8); this.heat = max(0, this.heat - dt * 1.7); this.kick = max(0, this.kick - dt * 6.5); if (!W || me.mode !== 'free' && !(a.cabin.on && !me.act)) { this.load = this.want = 0; this.line.visible = false; return; } if (W.left) { this.load = this.want = 0; this.line.visible = false; return a.bows.tend(dt, aimYaw); }
    if (this.load > 0 && (this.load -= dt) <= 0) { if (this.fix) { this.jam = 0; a.toast('Cleared.'); } else { const n = min(W.mag - this.left, this.spare); const k = this.am; if (W.bow) sim.item.amm = k; this.left += n; sim.take({ [k]: n }); a.draw(); a.save(); } this.load = 0; snd.play('rack'); }
    if (this.want > 0) { this.want -= dt; if (me.rdy > .82 && this.gap <= 0 && !(this.load > 0)) { this.want = 0; this.shot(aimYaw); } }
    const on = this.W && me.rdy > .6 && !a.eyes.on && !(this.load > 0); this.line.visible = on; if (on) { const p = this.muzzle(), L = min(W.reach, this.stop(p.x, p.z, aimYaw, W.reach)), hot = this.along(aimYaw).length; this.line.position.copy(p); this.line.rotation.set(0, aimYaw, 0); this.line.scale.set(1, 1, L); this.line.material.color.setHex(hot ? 0xff4a2a : 0xffd9a0); }
  }
  muzzle() { const P = this.a.props, o = P[this.k + '_']?.parent ? P[this.k + '_'] : P[this.k], q = o.userData.muzzle; return o.parent ? o.localToWorld(this.m.copy(q)) : this.m.set(this.a.me.p.x, this.a.me.p.y + 1.4, this.a.me.p.z); }
  // metres until a wall
  stop(x, z, yaw, R) { return max(.5, this.a.sight.ray(x, z, sin(yaw) * R, cos(yaw) * R) * R); }
  // the dead standing in the line of fire, nearest first
  along(yaw, pit) {
    const { me, horde, nav, eyes } = this.a, W = this.W, P = this.a.cabin.k > 0 ? this.a.cabin.o : me.p, s = sin(yaw), c = cos(yaw), oy = eyes.on ? eyes.at.y : 0, ox = eyes.on ? eyes.at.x : P.x, oz = eyes.on ? eyes.at.z : P.z, o = []; for (const q of horde.foes) { if (q.st === 'dead') continue; const dx = q.x - ox, dz = q.z - oz, f = dx * s + dz * c; if (f < .15 || f > W.reach * 1.5) continue; const low = LOW(q), l = abs(dx * c - dz * s); if (l > (low ? .46 : .30)) continue; let y = null; if (pit !== undefined) { y = oy + tan(pit) * f - q.g; if (y < -.12 || y > (low ? .62 : 1.88)) continue; } if (!(q.up ? this.a.bandits.sees(q, ox, oz) : nav.sees(ox, oz, q.x, q.z))) continue; o.push([f, q, low, y, l]); } return o.sort((a, b) => a[0] - b[0]);
  }
  // a friend who stands in the way, closer than the one it was meant for: [how far, who, how high]
  friend(yaw, pit, near) { const { me, nav, eyes, net } = this.a, W = this.W, P = this.a.cabin.k > 0 ? this.a.cabin.o : me.p, s = sin(yaw), c = cos(yaw), oy = eyes.on ? eyes.at.y : 0, ox = eyes.on ? eyes.at.x : P.x, oz = eyes.on ? eyes.at.z : P.z; let hit = null; for (const m of net.mates) { if (!m.on || m.card.bed || me.bed && !(m.card.seat?.n > 100) && this.a.bed.with(m)) continue; const dx = m.x - ox, dz = m.z - oz, f = dx * s + dz * c; if (f < .3 || f > min(near, W.reach * 1.5) || abs(dx * c - dz * s) > .27) continue; let y = 1.2; if (pit !== undefined) { y = oy + tan(pit) * f - m.y; if (y < 0 || y > 1.85) continue; } if (!nav.sees(ox, oz, m.x, m.z)) continue; near = f; hit = [f, m, y]; } return hit; }
  shot(yaw) {
    const { a, W } = this, { me, sim, horde, snd, fx, view, eyes, world } = a, fp = eyes.on; if (this.jam) { snd.play('dry'); return a.toast('Jammed. R clears it.', 1); } if (this.left < 1) { snd.play('dry'); this.gap = .3; return this.spare ? this.reload() : a.toast(`Empty, and no ${ITEMS[W.ammo][0].toLowerCase()} left.`, 1); }
    if (W.bow) return a.bows.bolt(yaw); const edge = sim.item.e; if (W.crude && a.bows.burst(edge)) return; if (edge < .4 && random() < (.4 - edge) * .22) { this.jam = 1; snd.play('dry'); return a.toast('Jammed. R clears it.', 1); }
    this.left--; const sp = this.spread, hits = new Map(), mates = new Map(), p = this.muzzle().clone(); let far = null;
    for (let i = 0; i < W.pellets; i++) {
      const u = yaw + bell() * sp, v = fp ? eyes.pitch + bell() * sp * .8 : undefined, T = this.along(u, v)[0], M = a.net.on && this.friend(u, v, T ? T[0] : 1e9); if (M) { const [f, m, y] = M; mates.set(m, (mates.get(m) || 0) + W.dmg * clamp(1.35 - f / W.reach * .7, .35, 1)); if (!i) far = [m.x, m.y + y, m.z]; continue; } if (T) { const [f, q, low, y] = T, head = low ? 0 : fp ? y > 1.50 : random() < .16 + (me.steady > .6 ? .14 : 0), h = hits.get(q) || { n: 0, d: 0, head: 0, f }; h.n++; h.head ||= head; h.d += W.dmg * (.85 + random() * .3) * (head ? 2.3 : 1) * clamp(1.35 - f / W.reach * .7, .35, 1); hits.set(q, h); if (!i) far = [q.x, q.g + (low ? .3 : y ?? 1.2), q.z]; continue; }
      let L = this.stop(p.x, p.z, u, W.reach * 1.3); if (v !== undefined) { if (v < -.02) L = min(L, (p.y - me.p.y) / tan(-v)); } const x = p.x + sin(u) * L, z = p.z + cos(u) * L, y = v === undefined ? p.y : p.y + tan(v) * L; if (L < W.reach * 1.29) fx.burst('dust', x - sin(u) * .1, max(y, world.city.land(x, z) + .05), z - cos(u) * .1, -sin(u) * .5, -cos(u) * .5, W.pellets > 1 ? 2 : 6, .5); if (!i || !far) far = [x, y, z];
    }
    for (const [, h] of hits) sim.did('shoot', h.head ? 2 : 1); for (const [q, h] of hits) { const push = min(2.6, h.n * (W.pellets > 1 ? .55 : .7)), d = max(.01, h.f); horde.strike(q, h.d, (q.x - me.p.x) / d, (q.z - me.p.z) / d, { knock: min(.95, W.knock * (h.head ? 1.6 : 1) * (W.pellets > 1 ? .3 + h.n * .16 : 1)), push, leg: .3 }); snd.by(q).play('splat', clamp(1.2 - d / 26)); sim.add('stress', q.st === 'dead' ? -.02 : 0); }
    for (const [m, d] of mates) { a.net.to(m.id, { t: 'hurt', w: 'shot', d: Math.round(d) }); fx.burst('blood', m.x, m.y + 1.25, m.z, sin(yaw), cos(yaw), 9, .7); a.toast(`You hit ${m.name}.`, 1); }
    const D = world.dummy.position, dx = D.x - me.p.x, dz = D.z - me.p.z, f = dx * sin(yaw) + dz * cos(yaw); if (!hits.size && f > 0 && f < W.reach && abs(dx * cos(yaw) - dz * sin(yaw)) < .34) { world.wob = 1; sim.did('shoot', .4); world.hd = { x: sin(yaw), z: -cos(yaw) }; snd.play('hit', .6); }
    snd.play(W.snd); if (W.bolt && this.left) this.rack = .42; if (far) { a.windows.shot(p, far); fx.tracer(p, far); const n = v => Math.round(v * 100) / 100; a.net.ev({ t: 'shot', s: W.snd, a: [p.x, p.y, p.z].map(n), b: far.map(n), y: n(yaw), p: fp ? n(eyes.pitch) : 0 }, p.x, p.z, 140); } fx.muzzle(p, yaw, fp ? eyes.pitch : 0, W.long ? 1.5 : 1); a.shops.flash(p); if (W.pellets < 2) fx.burst('brass', p.x - sin(yaw) * .2, p.y, p.z - cos(yaw) * .2, -cos(yaw) * .5, sin(yaw) * .5, 1, .7);
    horde.noise(me.p.x, me.p.z, W.loud, W.loud / 50, 'shot'); this.kick = 1; this.heat = min(1.6, this.heat + (W.pellets > 1 || W.bolt ? .7 : .4)); this.gap = W.gap; if (fp) eyes.kick += W.jolt; if (!a.calm) view.sh = max(view.sh || 0, W.jolt > .05 ? .16 : .08); me.fidget = 6; a.fight.wear(W.wear); if (this.W && !this.left) a.toast(this.spare ? a.coarse ? 'Empty. Tap Reload.' : 'Empty. R to reload.' : 'Empty. That was the last of it.', 1);
  }
}
