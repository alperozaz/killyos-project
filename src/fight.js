// Swinging, shoving, stomping, and what happens when they get hold of you.
import { Vector3 } from 'three';
import { ANIMS, ss, newPose, mixPose, upper } from './anims.js';
import { MOVES, VARY, next, style } from './moves.js';
import { IDX } from './skeleton.js';
import { WEAPONS, WOUNDS } from './sim.js';
import { armOf } from './skills.js';
import { ARMOUR } from './garb.js';
import { through } from './aim.js';
import { arms, LEGS as BELOW, OFF } from './gore.js';
const { sin, cos, abs, max, min, hypot, atan2, random, PI } = Math, wrap = a => atan2(sin(a), cos(a));
// how often each garment stops teeth and nails
const SKINS = { top: { biker: .62, crop: .55, racer: .60, coat: .64, parka: .36, bomber: .40, trucker: .34, fleece: .28, flannel: .16, hoodie: .22, cut: .20 }, gloves: { moto: .75, leather: .62, wraps: .34, fingerless: .26 }, legs: { leather: .62, work: .34, cargo: .32, jeans: .30, high: .28, ripped: .14 }, shoes: { engineer: .8, mxboot: .85, combat: .75, hiker: .6, hightop: .3 } };
const PARTS = [['left forearm', 'top', 5], ['right forearm', 'top', 4], ['left hand', 'gloves', 3], ['right hand', 'gloves', 2], ['shoulder', 'top', 3], ['neck', 'mask', 1.4], ['chest', 'top', 2.4], ['side', 'top', 1.8], ['head', 'hat', 1.3]], LEGS = [['shin', 'legs', 3], ['ankle', 'shoes', 3], ['calf', 'legs', 2]];
// what a vest covers
const UNDER = { chest: 1, side: 1, shoulder: .45 };
const WORN = { top: 'jacket', gloves: 'gloves', legs: 'trousers', shoes: 'boots', mask: 'mask' };
const V = new Vector3(), fxHead = ({ fx }, h, y) => { for (let i = 0; i < 3; i++) { const w = random() * 6.3; fx.burst('blood', h[0], y + .12, h[1], sin(w), cos(w), 8, .9); } fx.stain(h[0], h[1], .5, y); };
const LOW = q => q.st === 'down' || q.st === 'fall' || q.crawl;
// a leg is not bandaged on the move
export const afoot = w => /thigh|leg|shin|knee|calf|foot|ankle/.test(w.at) ? { walk: 0, still: `He has to stand still to see to his ${w.at}.` } : { walk: 1 };
export class Fight {
  constructor(a) { Object.assign(this, { a, run: {}, more: null, tie: null, into: null, boot: null, dash: null, stop: 0, foot: 0 }); }
  // how much his vest or his helmet stops, 0 to 1
  guard(at) { const l = this.a.look(); return at === 'head' ? this.a.riding && l.helmet !== 'none' ? .92 : ARMOUR.hat[l.hat] || 0 : (ARMOUR.vest[l.vest] || 0) * (UNDER[at] || 0); }
  // nearest of the dead in front, standing ones first
  target(yaw, R, wide, low) { const { me, horde } = this.a; let best = 9, hit = null; for (const q of horde.foes) { if (q.st === 'dead' || q.st === 'yield' || !!LOW(q) !== !!low) continue; const dx = q.x - me.p.x, dz = q.z - me.p.z, d = hypot(dx, dz); if (d > R) continue; const w = abs(wrap(atan2(dx, dz) - yaw)); if (w > wide && d > .7) continue; const s = d + w * .5; if (s < best) { best = s; hit = q; } } return hit; }
  // where the head of somebody on the ground is. Out of his bones while he is drawn, otherwise a body length from where he fell
  head(q) { const b = q.b?.rig?.bones[IDX.head]; if (b && q.b.g.visible) { q.b.g.updateWorldMatrix(true, true); V.setFromMatrixPosition(b.matrixWorld); if (hypot(V.x - q.x, V.z - q.z) < 2) return [V.x, V.z]; } const f = q.man || q.crawl || q.front ? 1 : -1; return [q.x + sin(q.yaw) * f, q.z + cos(q.yaw) * f]; }
  // somebody on the ground whose head a boot can get to: { q, h: where it is }. dead: one that no longer moves, when he looks at its head
  under(yaw, wide, dead) { const { me, horde, nav } = this.a; let best = 9, hit = null; for (const q of horde.foes) { if (dead ? q.st !== 'dead' || q.man || q.m & OFF || q.t < .9 || q.t > 200 : !LOW(q) || q.st === 'dead' || q.st === 'yield') continue; if (abs(q.g - me.p.y) > .7 || hypot(q.x - me.p.x, q.z - me.p.z) > 2.9) continue; const h = this.head(q), dx = h[0] - me.p.x, dz = h[1] - me.p.z, d = hypot(dx, dz), b = hypot(q.x - me.p.x, q.z - me.p.z); if (min(d, b - .3) > 1.25 || d > 1.9 || !nav.reach(me.p.x, me.p.z, h[0], h[1]) || dead && !this.eyed(h)) continue; const w = min(abs(wrap(atan2(dx, dz) - yaw)), abs(wrap(atan2(q.x - me.p.x, q.z - me.p.z) - yaw))); if (w > wide && d > .8) continue; const s = d + w * .4; if (s < best) { best = s; hit = { q, h }; } } return hit; }
  // is he looking right at that spot on the ground
  eyed(h) { const { eyes, guns } = this.a; return eyes.on ? eyes.slope < -.45 : !!guns.spot && !guns.mark && hypot(guns.spot[0] - h[0], guns.spot[1] - h[1]) < .55; }
  // the part of a body his eyes or the cursor are on: [1 head 2 legs 3 arms, which limb]
  zone(q) { const { eyes, guns, me, clock } = this.a; if (eyes.on) { const T = q.b && through(q.b, [eyes.at.x, eyes.at.y, eyes.at.z], sin(eyes.yaw), cos(eyes.yaw), eyes.slope, clock()); return T ? [T[4], T[5]] : [0, 0]; } return me.rdy > .3 && guns.mark === q && guns.zone ? guns.zone : [0, 0]; }
  // forget the blow that was to come next
  fresh() { this.more = this.tie = this.into = this.boot = null; this.stop = 0; }
  attack(k = 'swing', yaw) {
    if (this.a.me.swim) return;
    const { a } = this, { me, sim, over, carry } = a; if (k === 'swing' && me.swing <= 0 && a.stealth.go()) return;
    // a click while the last blow is still on its way is kept, and follows on from it
    if (me.swing > 0 && me.mode === 'free' && k === 'swing' && MOVES[me.swingK] && !a.stealth.on && !WEAPONS[a.arms.k].gun) { this.more = { yaw, t: .7 }; return; }
    if (me.swing > 0 || me.mode !== 'free') return; if (sim.s.needs.exertion > .93 && k !== 'shove') return a.toast('Too exhausted to swing.', 1); const kind = a.arms.k, W = WEAPONS[kind], from = yaw ?? me.yaw, one = carry.lug && !carry.two, bat = W.board; if (W.play && k === 'swing' && !a.raised() && !(a.coarse && this.target(from, 2.4, 1.9, 0))) return a.strum.play(); if (me.lie > .3 && !(W.gun && !W.left && k === 'swing')) { a.prone.up(); return; } if (W.bare && k === 'swing' && sim.s.slots.some(i => i && !WEAPONS[i.k].board) && !this.told) { this.told = 1; a.toast(a.coarse ? 'Bare hands. Tap a weapon in the corner to draw it.' : 'Bare hands. 1 to 4 draw a weapon.'); } if (carry.lug && !(bat && (k === 'swing' || a.arms.up > .3)) && (k === 'shove' || carry.two || W.long || W.both)) carry.drop(); if (bat) { me.auto = max(me.auto, .9); if (yaw !== undefined) me.face = yaw; } a.arms.dur = 0; if (W.gun && k === 'swing') { me.auto = 1; if (yaw !== undefined) me.face = yaw; return a.guns.pull(); }
    const set = me.rdy > .8 && k !== 'shove', wide = yaw === undefined ? 1.9 : .9; let t = this.target(from, k === 'shove' ? 1.4 : W.reach + .5, wide, 0), slow = 1, low = null, at = null; this.into = this.boot = null;
    if (k === 'swing') {
      if (!t && !me.bed && (low = this.under(from, wide) || (a.raised() || a.eyes.on && me.rdy > .3) && this.under(from, .8, 1))) { k = low.q.crawl && random() < .5 ? 'punt' : this.foot ? 'stompl' : 'stomp'; this.foot ^= 1; this.boot = low; at = low.h; } else {
        k = next(this.run, style(kind, one), a.clock()); const d = t ? hypot(t.x - me.p.x, t.z - me.p.z) : 1; if (/knee|elbow|ribs/.test(k) && d > 1.0) k = k === 'knee' ? 'upper' : 'cross'; if (/kick|knee/.test(k) && (me.bed || me.v > 2)) k = 'hook'; slow = W.heavy; if (W.bare) { me.auto = max(me.auto, .9); me.face = t ? atan2(t.x - me.p.x, t.z - me.p.z) : from; }
        // a step into it when the other one is just out of reach
        if (t && !me.bed && me.v < 2) { const r = (MOVES[k].reach || W.reach) * (W.bare ? .70 : .74); if (d > r) this.into = { q: t, r, most: .5 }; }
      }
    } at ??= t && [t.x, t.z]; const M = MOVES[k];
    me.aim = at ? atan2(at[0] - me.p.x, at[1] - me.p.z) : yaw ?? null; over.key = ''; me.swingK = k; me.swing = ANIMS[k].dur; me.s0 = 0; me.hard = 1; me.tilt = (random() - .5) * .44; if (this.tie) me.s0 = .05; else if (set && !M.foot && !W.bare) { me.s0 = W.point || M.one ? M.big ? .12 : .07 : M.big ? .28 : .22; me.hard = me.steady > .5 ? 1.35 : 1.12; } me.swing -= me.s0; me.steady = 0; me.swingE = 0; const L = sim.skill(k === 'shove' || M.foot ? 'fists' : armOf(kind, W)); me.rate = (1 + .16 * L) * (.95 + random() * .10) / (slow * (1 + sim.s.needs.exertion * .35 + sim.s.needs.pain * .25)); sim.exert((1 - .35 * L) * M.ex * slow);
  }
  // every frame: how far the blow is, the step that goes with it, and the next one when it has been asked for
  update(dt) {
    const { a } = this, { me, world } = a; if (me.swing <= 0) { if (this.more) { const m = this.more; this.more = null; if (me.mode === 'free' && !me.dead) this.attack('swing', m.yaw === undefined ? undefined : me.face); } this.tie = null; return; } if (this.stop > 0) { this.stop -= dt; return; } me.swing = max(0, me.swing - dt * me.rate); const A = ANIMS[me.swingK], M = MOVES[me.swingK]; if (!M || me.mode !== 'free') return this.fresh(); const t = A.dur - me.swing, hit = A.ev.find(e => e[1] === 'hit' || e[1] === 'stomp')?.[0] ?? .3, left = (hit - t) / me.rate;
    if (left > 0 && (this.into || this.boot)) {
      let x, z, far; if (this.boot) { const { q } = this.boot, h = this.boot.h = this.head(q), s = sin(me.yaw), c = cos(me.yaw), f = me.swingK === 'punt' ? .60 : .32, o = me.swingK === 'stompl' ? .06 : -.06; if (hypot(h[0] - me.p.x, h[1] - me.p.z) > .2) me.aim = atan2(h[0] - me.p.x, h[1] - me.p.z); x = h[0] - s * f - c * o - me.p.x; z = h[1] - c * f + s * o - me.p.z; far = hypot(x, z); } else { const { q, r } = this.into; x = q.x - me.p.x; z = q.z - me.p.z; const d = hypot(x, z) || 1; far = min(d - r, this.into.most); x *= far / d; z *= far / d; if (far <= 0) { this.into = null; return; } }
      if (far > .01) { const k = min(1, dt / max(dt, left * .85), 3.6 * dt / far), ox = me.p.x, oz = me.p.z; me.p.x += x * k; me.p.z += z * k; world.collide(me.p, .25, a.bikeCircles()); if (this.into) this.into.most -= hypot(me.p.x - ox, me.p.z - oz); }
    }
    if (this.more && (this.more.t -= dt) <= 0) this.more = null; if (this.more && t > hit + (A.dur - hit) * .64) { const m = this.more, l = this.last; this.more = null; me.swing = 0; this.tie = l && { ...l }; this.attack('swing', m.yaw === undefined ? undefined : me.face); if (me.swing <= 0) this.tie = null; }
  }
  // the pose of it, laid over whatever his legs are doing. S: what main.js knows of his eyes
  act(pose, S) {
    const { a } = this, { me, eyes, snd } = a, k = me.swingK, A = ANIMS[k], t = A.dur - me.swing, s0 = me.s0 || 0, full = me.v < .4 || /^(stomp|punt|slit|snap|kick|knee)/.test(k), q = newPose(), f = full ? null : upper; VARY.r = me.tilt || 0; VARY.side = me.hs?.[0] || 1; VARY.how = me.hs?.[1] || 0; A.f(q, t, eyes.on ? { eye: S.eye, pitch: S.pitch } : null);
    if (this.tie) { const e = ss(s0, s0 + .20, t); if (e < 1) pose = mixPose(this.was ??= newPose(), pose, this.tie, 1 - e, f); else this.tie = null; } const w = ss(s0, s0 + (this.tie ? .18 : .08), t) * (1 - ss(A.dur - .16, A.dur, t)); pose = mixPose(me.mp ??= newPose(), pose, q, w, f); Object.assign(this.last ??= newPose(), pose);
    if (A.ev && me.swingE < A.ev.length && t >= A.ev[me.swingE][0]) { const e = A.ev[me.swingE++][1]; if (e === 'whoosh' || e === 'swish') snd.play(e); if (e === 'hit' || e === 'stomp' || k === 'shove') a.stealth.on ? a.stealth.cut() : this.land(k); } return pose;
  }
  // A quick step to one side or back with the guard up, instead of a jump. It gets him out of a recovery, and out of a pair of hands
  slip(dx, dz) { const { a } = this, { me, sim, guns, snd } = a; if (guns.W || !(me.rdy > .3) || me.air || me.hop || me.bed || me.swim || me.lie > .1 || a.carry.lug || this.dash || a.stealth.on) return 0; if (sim.s.needs.exertion > .92) return 0; const A = ANIMS[me.swingK]; if (me.swing > 0 && MOVES[me.swingK] && A.dur - me.swing < (A.ev.at(-1)?.[0] || 0)) return 1; me.swing = 0; this.fresh(); this.dash = { x: dx, z: dz, t: .30 }; me.sneak = 0; me.safe = max(me.safe, .24); sim.exert(.042); snd.play('rustle', .6); return 1; }
  slide(dt) { const { me } = this.a, d = this.dash, u = d.t / .30; if ((d.t -= dt) <= 0) this.dash = null; return me.v = 4.9 * u ** .7 + .3; }
  // the moment a blow arrives
  land(k) {
    const { a } = this, { me, sim, horde, nav, snd, world, view, fx } = a, W = WEAPONS[a.arms.k], M = MOVES[k] || {}, N = sim.s.needs, R = k === 'shove' ? 1.18 : M.foot ? 1.05 : M.reach || W.reach, force = (1 - .35 * N.exertion) * (1 - .25 * N.pain) * (N.hunger > .7 ? .85 : 1) * (N.tired > .7 ? .85 : 1), got = [], hand = k === 'shove' || M.foot ? 'fists' : armOf(a.arms.k, W), L = sim.skill(hand), kn = M.kn ?? (M.big ? 1.9 : 1), side = M.side || (random() < .5 ? 1 : -1);
    // the sole comes down where the head is
    if (this.boot) { const { q } = this.boot, h = this.head(q), f = k === 'punt' ? .60 : .32, o = k === 'stompl' ? .06 : -.06, x = me.p.x + sin(me.yaw) * f + cos(me.yaw) * o, z = me.p.z + cos(me.yaw) * f - sin(me.yaw) * o; this.boot = null; if ((q.st === 'dead' || LOW(q)) && hypot(h[0] - x, h[1] - z) < .34) { const d = hypot(q.x - me.p.x, q.z - me.p.z) || 1, B = { engineer: 1.2, combat: 1.2, mxboot: 1.25, hiker: 1.1, none: .6 }[a.look().shoes] ?? 1, D = (k === 'punt' ? 92 : 118) * B * (q.man ? 1 : .42) * (.9 + random() * .2) * force * (1 + .35 * L), was = q.st; horde.strike(q, D, k === 'punt' ? sin(me.yaw) : (q.x - me.p.x) / d, k === 'punt' ? cos(me.yaw) : (q.z - me.p.z) / d, { knock: 0, push: k === 'punt' ? .45 : .05, crush: q.man ? 0 : max(.26, .36 * B) * (1 + .4 * L) * (k === 'punt' ? .8 : 1) }); if (was !== 'dead') sim.did('fists', 1); snd.play('stomp'); snd.play('splat', .9); fxHead(a, h, q.g); if (was !== 'dead') sim.add('stress', q.st === 'dead' ? -.03 : -.005); this.stop = .07; if (!a.calm) view.sh = .2; return horde.noise(me.p.x, me.p.z, 9, .05, 'fight'); } }
    for (const q of horde.foes) { if (q.st === 'dead') continue; const low = LOW(q); if (M.foot ? !low : low && k === 'shove') continue; const dx = q.x - me.p.x, dz = q.z - me.p.z, d = hypot(dx, dz) || .01; if (d > R + (low ? .25 : .12) || (dx * sin(me.yaw) + dz * cos(me.yaw)) / d < (d < .6 ? -.2 : W.point && k !== 'shove' && k !== 'sweep' && !M.foot ? .80 : .38) || abs(q.g - me.p.y) > (me.bed ? 1.7 : 1.1) || !nav.reach(me.p.x, me.p.z, q.x, q.z)) continue; got.push([d + (low && !M.foot ? 1 : 0), q, dx / d, dz / d]); }
    got.sort((x, y) => x[0] - y[0]); const n = k === 'shove' ? 3 : (M.big || M.two || k === 'sweep') && !M.one && !W.bare ? 2 : 1; for (const [, q, dx, dz] of got.slice(0, n)) {
      sim.did(hand, k === 'shove' ? .5 : 1);
      if (k === 'shove') { horde.strike(q, 4, dx, dz, { knock: .42 * force * (1 + .3 * L), push: 1.7, side, how: 2 }); snd.play('thud', .8); continue; } const sneak = (q.man ? a.bandits.blind(q) : (q.st === 'idle' || q.st === 'walk') && q.aware < .5) ? 2.6 : 1, dmg = (M.foot ? 58 : W.dmg * (M.m ?? (M.big ? 1.45 : 1)) * me.hard) * (.85 + random() * .3) * force * sneak * (1 + .4 * L), Z = M.foot ? [0, 0] : this.zone(q), at = Z[0] || (/^(low|sweep)$/.test(k) ? BELOW : 0), G = M.foot || W.bare ? {} : a.gore.edge(a.arms.k, M.big, sim.item?.e, force, L); horde.strike(q, at === 1 ? dmg * 1.25 : dmg, dx, dz, { knock: W.knock * kn * force * (1 + .25 * L), push: M.foot ? .1 : M.push || 1, leg: M.foot ? 0 : k === 'low' || k === 'sweep' ? .5 : .3, at, bit: Z[1], ...G, side, how: M.how || 0 }); snd.play(M.foot ? 'stomp' : 'hit'); if (!M.foot) a.matter.blow(a.arms.k, M.big ? 1 : .8, null, q.man ? 0 : q.K.arm || 0); if (!W.bare || M.foot) snd.play('splat', .7); else if (M.big) snd.play('thud', .7); sim.add('stress', q.st === 'dead' ? -.03 : -.005); if (!a.calm) view.sh = M.big ? .18 : .12; this.stop = M.big ? .085 : W.cut ? .03 : .05;
      if (!M.foot) this.wear(W.wear * (M.big ? 1.4 : 1) * (1 - .4 * L));
    }
    if (got.length) return horde.noise(me.p.x, me.p.z, 11, .07, 'fight'); if (M.foot) return; if (k !== 'shove' && !W.bare && a.windows.struck(me.yaw, R)) return;
    const d = world.dummy.position, dx = d.x - me.p.x, dz = d.z - me.p.z, l = hypot(dx, dz); if (l < 1.75 && (dx * sin(me.yaw) + dz * cos(me.yaw)) / l > .4) { world.wob = 1; this.stop = .04; sim.did(hand, .35); world.hd = { x: sin(me.yaw), z: -cos(me.yaw) }; snd.play('hit'); a.matter.blow(a.arms.k, .8); sim.add('stress', -.03); sim.add('boredom', -.02); if (!a.calm) view.sh = .12; horde.noise(me.p.x, me.p.z, 11, .07, 'fight'); return; }
    // nobody there, but a car, a wall or a fence: it rings, his hands feel it, and everybody hears
    if (k === 'shove') return; const h = a.matter.ahead(me.yaw, R * .86, me.p.y + .8); if (!h) return; if (W.bare) { a.matter.of(h[0], .4); return horde.noise(h[1], h[2], 7, .05, 'fight'); } a.matter.clash(a.arms.k, h[0], .9); this.wear(W.wear * .6); this.stop = .06; if (!a.calm) view.sh = .1; fx.burst(h[0] === 'metal' || h[0] === 'link' ? 'metal' : h[0] === 'wood' ? 'wood' : 'dust', h[1], me.p.y + 1.1, h[2], -sin(me.yaw), -cos(me.yaw), 4, .5); horde.noise(h[1], h[2], h[0] === 'metal' ? 16 : 10, .07, 'fight');
  }
  // k: the tool that did the work, when it is not the one he fights with
  wear(d, k) {
    const { sim, toast, snd, me, arms } = this.a, S = sim.s.slots, b = !k && arms.club; if (d && b) { b.e = (b.e ?? 1) - d; if (b.e > 0) return; sim.s.lug = null; snd.play('crash', .7); toast('The skateboard snapped.', 1); return this.a.draw(); } const i = k ? k.k ? k : sim.worn(k) : sim.item; if (!d || !i) return; i.e -= d; if (i.e > 0) return; const n = sim.lose(i), out = n === sim.s.at; snd.play('crash', .7); toast(`The ${WEAPONS[i.k].name.toLowerCase()} broke.`, 1);
    // another one comes to hand by itself if there is one
    if (out) { const m = [n ^ 1, 0, 1, 2, 3].find(m => S[m]); if (m !== undefined) sim.s.at = m; else me.weapon = 0; this.a.guns.drop(); } arms.stale = 1; this.a.draw();
  }
  bite(q) {
    const { a } = this, { me, sim, snd, toast, view, fx, look } = a; if (me.dead || me.safe > 0) return; me.safe = 1; a.stealth.drop(); const L = look(), set = q.crawl || me.bed ? LEGS : PARTS; let r = random() * set.reduce((s, p) => s + p[2], 0), P = set[0]; for (const p of set) if ((r -= p[2]) <= 0) { P = p; break; } const slot = P[1], arm = this.guard(P[0]), skin = slot === 'mask' ? (L.mask !== 'none' ? .3 : 0) : SKINS[slot]?.[L[slot]] || 0, guard = 1 - (1 - arm) * (1 - skin); if (!a.calm) view.sh = .24; a.flash(1);
    if (me.mode !== 'free' && (!me.wheels || a.cabin.on && me.act)) { if (me.act) me.act.chair = null; a.halt(); a.free(); } if (me.mode === 'free' && me.swing <= .2) { this.fresh(); me.hs = [random() < .5 ? 1 : -1, [0, 0, 1, 3][random() * 4 | 0]]; me.swingK = 'hurt'; me.s0 = 0; me.swing = ANIMS.hurt.dur; me.swingE = 0; me.rate = 1.1; me.aim = null; } if (me.mode === 'ride') { const b = a.bike(); b.v *= .5; } if (me.mode === 'roll') a.roll.grabbed();
    if (random() < guard) { snd.play('tear'); snd.play('thud', .5); sim.add('pain', .05); sim.add('stress', .07); sim.hurt(.012); return toast(`The ${arm > skin ? slot === 'hat' ? a.riding ? 'helmet' : L.hat === 'helm' || L.hat === 'riot' ? 'helmet' : 'hat' : 'vest' : WORN[slot]} took it.`); }
    const x = arms(q) ? random() : 1, k = x < .56 ? 'scratch' : x < .82 ? 'cut' : 'bite'; sim.wound(k, P[0]); snd.play('oof'); snd.play('splat', .8); fx.burst('blood', me.p.x, me.p.y + (q.crawl || me.bed ? .3 : 1.25), me.p.z, sin(me.yaw), cos(me.yaw), 9, .7); fx.stain(me.p.x, me.p.z, .4, me.p.y); toast(k === 'bite' ? `Bitten on the ${P[0]}. Disinfect it, soon.` : `${WOUNDS[k].name} on the ${P[0]}.`, 1); if (sim.s.hp <= 0) a.die();
  }
  // what would do him most good this moment, out of what he has: { id, act, why }. Blood first, then dirt, fever and pain
  aid() {
    const { a } = this, { sim } = a, s = sim.s, has = k => sim.n(k) > 0, open = s.wounds.filter(w => !w.clean).sort((p, q) => q.germs - p.germs)[0], w = sim.worst, by = (id, re) => { let act; a.uses.uses(id, (n, f, x) => { if (re.test(n) && !x?.no) act = f; }); return act && { id, act }; }, use = (id, w) => ({ id, act: () => this.treat(id, w) });
    if (w) { const q = has('bandage') ? use('bandage', w) : !w.on && (has('rag') && by('rag', /^Tie it/) || has('drag') && by('drag', /^Tie it/)); if (q) return q; }
    if (open) { const q = has('disinfect') ? use('disinfect', open) : has('raki') && by('raki', /^Clean/); if (q) return q; }
    if (sim.sick > .2 && has('pills')) return use('pills'); if (s.needs.pain > .15 && has('asp')) return use('asp');
    return { why: w ? 'Nothing to stop the blood with. A bandage or a rag would do.' : open ? 'No disinfectant for the wound.' : sim.sick > .2 ? 'He needs antibiotics.' : s.needs.pain > .15 ? 'No painkillers.' : 'Nothing to treat.', bad: !!(w || open || sim.sick > .2) };
  }
  quick() { const { a } = this, { me } = a; if (me.dead || a.panel && a.panel !== 'bag' && a.panel !== 'health') return; if (me.wheels && !a.cabin.on) return a.toast('Get off first.', 1); if (!me.idle) return; const q = this.aid(); if (q.act) q.act(); else a.toast(q.why, q.bad ? 1 : 0); }
  // use: 'bandage', 'disinfect' or 'pills'. Without a wound, sees to the worst one
  treat(use = 'bandage', w = null) {
    const { a } = this, { sim, me, toast } = a; if (a.cabin.on) { if (!a.cabin.ready) return toast(a.cabin.why(), 1); } else if (me.wheels) return toast('Get off first.', 1); if (!me.idle) return; w ??= sim.worst; if (use === 'bandage' && !w) return toast('Nothing is bleeding.'); if (!(sim.n(use) > 0)) return toast({ bandage: 'No bandages. Two rags make one at the workbench.', disinfect: 'No disinfectant.', pills: 'No antibiotics.', asp: 'No painkillers.' }[use], 1);
    if (use === 'asp') return a.perform('eat', { dur: 1.6, kind: 'heal', bar: 'Swallowing painkillers', end: () => { sim.take({ asp: 1 }); sim.add('pain', -.4); a.free(); a.draw(); a.save(); } });
    if (use === 'pills') return a.perform('eat', { dur: 2, kind: 'heal', bar: 'Swallowing antibiotics', end: () => { sim.treat(null, 'pills'); toast('A day of cover.'); a.free(); a.draw(); a.save(); } }); a.perform('bandage', { dur: (use === 'bandage' ? 3.2 : 2.6) / sim.rate('aid'), skill: 'aid', ...afoot(w), kind: 'heal', bar: `${use === 'bandage' ? 'Bandaging' : 'Cleaning'} the ${w.at}`, end: () => { if (sim.s.wounds.includes(w)) sim.treat(w, use); a.snd.play('done', .7); a.free(); a.draw(); a.save(); } });
  }
}
