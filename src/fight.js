// Swinging, shoving, stomping, and what happens when they get hold of you.
import { ANIMS, clamp, gripOf } from './anims.js';
import { WEAPONS, WOUNDS } from './sim.js';
import { armOf } from './skills.js';
import { ARMOUR } from './garb.js';
const { sin, cos, abs, max, min, hypot, atan2, random, PI } = Math, wrap = a => atan2(sin(a), cos(a));
// how often each garment stops teeth and nails
const SKINS = { top: { biker: .62, crop: .55, racer: .60, coat: .64, parka: .36, bomber: .40, trucker: .34, fleece: .28, flannel: .16, hoodie: .22, cut: .20 }, gloves: { moto: .75, leather: .62, wraps: .34, fingerless: .26 }, legs: { leather: .62, work: .34, cargo: .32, jeans: .30, high: .28, ripped: .14 }, shoes: { engineer: .8, mxboot: .85, combat: .75, hiker: .6, hightop: .3 } };
const PARTS = [['left forearm', 'top', 5], ['right forearm', 'top', 4], ['left hand', 'gloves', 3], ['right hand', 'gloves', 2], ['shoulder', 'top', 3], ['neck', 'mask', 1.4], ['chest', 'top', 2.4], ['side', 'top', 1.8], ['head', 'hat', 1.3]], LEGS = [['shin', 'legs', 3], ['ankle', 'shoes', 3], ['calf', 'legs', 2]];
// what a vest covers
const UNDER = { chest: 1, side: 1, shoulder: .45 };
const WORN = { top: 'jacket', gloves: 'gloves', legs: 'trousers', shoes: 'boots', mask: 'mask' };
// the blow that ends each run of three
const HARD = { smash: 1, cleave: 1, hook: 1, lance: 1 };
const LOW = q => q.st === 'down' || q.st === 'fall' || q.crawl;
export class Fight {
  constructor(a) { this.a = a; }
  // how much his vest or his helmet stops, 0 to 1
  guard(at) { const l = this.a.look(); return at === 'head' ? this.a.riding && l.helmet !== 'none' ? .92 : ARMOUR.hat[l.hat] || 0 : (ARMOUR.vest[l.vest] || 0) * (UNDER[at] || 0); }
  // nearest of the dead in front, standing ones first
  target(yaw, R, wide, low) { const { me, horde } = this.a; let best = 9, hit = null; for (const q of horde.foes) { if (q.st === 'dead' || q.st === 'yield' || !!LOW(q) !== !!low) continue; const dx = q.x - me.p.x, dz = q.z - me.p.z, d = hypot(dx, dz); if (d > R) continue; const w = abs(wrap(atan2(dx, dz) - yaw)); if (w > wide && d > .7) continue; const s = d + w * .5; if (s < best) { best = s; hit = q; } } return hit; }
  attack(k = 'swing', yaw) {
    if (this.a.me.swim) return;
    const { a } = this, { me, sim, over, carry } = a; if (me.swing > 0 || me.mode !== 'free') return; if (sim.s.needs.exertion > .93 && k !== 'shove') return a.toast('Too exhausted to swing.', 1); const kind = a.arms.k, W = WEAPONS[kind], from = yaw ?? me.yaw, one = carry.lug && !carry.two, bat = W.board; if (W.play && k === 'swing' && !a.raised() && !(a.coarse && this.target(from, 2.4, 1.9, 0))) return a.strum.play(); if (me.lie > .3 && !(W.gun && !W.left && k === 'swing')) { a.prone.up(); return; } if (W.bare && k === 'swing' && sim.s.slots.some(i => i && !WEAPONS[i.k].board) && !this.told) { this.told = 1; a.toast(a.coarse ? 'Bare hands. Tap a weapon in the corner to draw it.' : 'Bare hands. 1 to 4 draw a weapon.'); } if (carry.lug && !(bat && (k === 'swing' || a.arms.up > .3)) && (k === 'shove' || carry.two || W.long || W.both)) carry.drop(); if (bat) { me.auto = max(me.auto, .9); if (yaw !== undefined) me.face = yaw; } a.arms.dur = 0; if (W.gun && k === 'swing') { me.auto = 1; if (yaw !== undefined) me.face = yaw; return a.guns.pull(); } const set = me.rdy > .8 && k !== 'shove', wide = yaw === undefined ? 1.9 : .9; let t = this.target(from, k === 'shove' ? 1.4 : W.reach + .5, wide, 0), slow = 1;
    if (k === 'swing') { if (!t && !me.bed && (t = this.target(from, 1.35, wide, 1))) k = 'stomp'; else { const n = me.combo++ % 3; k = W.bare ? one ? ['cross', 'cross', 'hook'][n] : ['jab', 'cross', 'hook'][n]  : W.point ? n === 2 ? 'lance' : 'thrust' : gripOf(kind) === 'two' ? n === 2 ? 'cleave' : 'hew' : n === 2 ? 'smash' : 'swing'; slow = W.heavy; if (W.bare) { me.auto = max(me.auto, .9); me.face = t ? atan2(t.x - me.p.x, t.z - me.p.z) : from; } } }
    me.aim = t ? atan2(t.x - me.p.x, t.z - me.p.z) : yaw ?? null; over.key = ''; me.swingK = k; me.swing = ANIMS[k].dur; me.s0 = 0; me.hard = 1; if (set && k !== 'stomp' && !W.bare) { me.s0 = W.point ? HARD[k] ? .12 : .07 : HARD[k] ? .30 : .24; me.swing -= me.s0; me.hard = me.steady > .5 ? 1.35 : 1.12; } me.steady = 0; me.swingE = 0; const L = sim.skill(k === 'shove' || k === 'stomp' ? 'fists' : armOf(kind, W)); me.rate = (1 + .16 * L) / (slow * (1 + sim.s.needs.exertion * .35 + sim.s.needs.pain * .25)); sim.exert((1 - .35 * L) * { smash: .085, cleave: .085, swing: .05, hew: .05, stomp: .045, thrust: .036, lance: .06, shove: .04, jab: .016, cross: .024, hook: .034 }[k] * slow);
  }
  // the moment a blow arrives
  land(k) {
    const { a } = this, { me, sim, horde, nav, snd, world, view } = a, W = WEAPONS[a.arms.k], N = sim.s.needs, R = k === 'shove' ? 1.18 : k === 'stomp' ? 1.05 : W.reach, force = (1 - .35 * N.exertion) * (1 - .25 * N.pain) * (N.hunger > .7 ? .85 : 1) * (N.tired > .7 ? .85 : 1), got = [], hand = k === 'shove' || k === 'stomp' ? 'fists' : armOf(a.arms.k, W), L = sim.skill(hand);
    for (const q of horde.foes) { if (q.st === 'dead') continue; const low = LOW(q); if (k === 'stomp' ? !low : low && k === 'shove') continue; const dx = q.x - me.p.x, dz = q.z - me.p.z, d = hypot(dx, dz) || .01; if (d > R + (low ? .25 : .12) || (dx * sin(me.yaw) + dz * cos(me.yaw)) / d < (d < .6 ? -.2 : W.point && k !== 'shove' && k !== 'stomp' ? .80 : .38) || abs(q.g - me.p.y) > (me.bed ? 1.7 : 1.1) || !nav.reach(me.p.x, me.p.z, q.x, q.z)) continue; got.push([d + (low && k !== 'stomp' ? 1 : 0), q, dx / d, dz / d]); }
    got.sort((x, y) => x[0] - y[0]); const n = k === 'shove' ? 3 : HARD[k] && !W.bare || k === 'hew' ? 2 : 1; for (const [, q, dx, dz] of got.slice(0, n)) {
      sim.did(hand, k === 'shove' ? .5 : 1);
      if (k === 'shove') { horde.strike(q, 4, dx, dz, { knock: .42 * force * (1 + .3 * L), push: 1.7 }); snd.play('thud', .8); continue; } const sneak = (q.st === 'idle' || q.st === 'walk') && q.aware < .5 ? 2.6 : 1, dmg = (k === 'stomp' ? 58 : W.dmg * (HARD[k] ? 1.45 : 1) * me.hard) * (.85 + random() * .3) * force * sneak * (1 + .4 * L); horde.strike(q, dmg, dx, dz, { knock: W.knock * (HARD[k] ? 1.9 : 1) * force * (1 + .25 * L), push: k === 'stomp' ? .1 : 1, leg: k === 'stomp' ? 0 : .3 }); snd.play(k === 'stomp' ? 'stomp' : 'hit'); snd.play('splat', .7); sim.add('stress', q.st === 'dead' ? -.03 : -.005); if (!a.calm) view.sh = .14;
      if (k !== 'stomp') this.wear(W.wear * (HARD[k] ? 1.4 : 1) * (1 - .4 * L));
    }
    if (got.length) return horde.noise(me.p.x, me.p.z, 11, .07, 'fight'); if (k === 'stomp') return; if (k !== 'shove' && !W.bare && a.windows.struck(me.yaw, R)) return;
    const d = world.dummy.position, dx = d.x - me.p.x, dz = d.z - me.p.z, l = hypot(dx, dz); if (l < 1.75 && (dx * sin(me.yaw) + dz * cos(me.yaw)) / l > .4) { world.wob = 1; sim.did(hand, .35); world.hd = { x: sin(me.yaw), z: -cos(me.yaw) }; snd.play('hit'); sim.add('stress', -.03); sim.add('boredom', -.02); if (!a.calm) view.sh = .12; horde.noise(me.p.x, me.p.z, 11, .07, 'fight'); }
  }
  // k: the tool that did the work, when it is not the one he fights with
  wear(d, k) {
    const { sim, toast, snd, me, arms } = this.a, S = sim.s.slots, b = !k && arms.club; if (d && b) { b.e = (b.e ?? 1) - d; if (b.e > 0) return; sim.s.lug = null; snd.play('crash', .7); toast('The skateboard snapped.', 1); return this.a.draw(); } const i = k ? k.k ? k : sim.worn(k) : sim.item; if (!d || !i) return; i.e -= d; if (i.e > 0) return; const n = sim.lose(i), out = n === sim.s.at; snd.play('crash', .7); toast(`The ${WEAPONS[i.k].name.toLowerCase()} broke.`, 1);
    // another one comes to hand by itself if there is one
    if (out) { const m = [n ^ 1, 0, 1, 2, 3].find(m => S[m]); if (m !== undefined) sim.s.at = m; else me.weapon = 0; this.a.guns.drop(); } arms.stale = 1; this.a.draw();
  }
  bite(q) {
    if (this.a.me.cab && this.a.drive.clawed(q)) return; const { a } = this, { me, sim, snd, toast, view, fx, look } = a; if (me.dead || me.safe > 0) return; me.safe = 1; const L = look(), set = q.crawl || me.bed ? LEGS : PARTS; let r = random() * set.reduce((s, p) => s + p[2], 0), P = set[0]; for (const p of set) if ((r -= p[2]) <= 0) { P = p; break; } const slot = P[1], arm = this.guard(P[0]), skin = slot === 'mask' ? (L.mask !== 'none' ? .3 : 0) : SKINS[slot]?.[L[slot]] || 0, guard = 1 - (1 - arm) * (1 - skin); if (!a.calm) view.sh = .24; a.flash(1);
    if (me.mode !== 'free' && (!me.wheels || a.cabin.on && me.act)) { if (me.act) me.act.chair = null; a.halt(); a.free(); } if (me.mode === 'free' && me.swing <= .2) { me.swingK = 'hurt'; me.s0 = 0; me.swing = ANIMS.hurt.dur; me.swingE = 0; me.rate = 1.1; me.aim = null; } if (me.mode === 'ride') { const b = a.bike(); b.v *= .5; } if (me.mode === 'roll') a.roll.grabbed();
    if (random() < guard) { snd.play('tear'); snd.play('thud', .5); sim.add('pain', .05); sim.add('stress', .07); sim.hurt(.012); return toast(`The ${arm > skin ? slot === 'hat' ? a.riding ? 'helmet' : L.hat === 'helm' || L.hat === 'riot' ? 'helmet' : 'hat' : 'vest' : WORN[slot]} took it.`); }
    const x = random(), k = x < .56 ? 'scratch' : x < .82 ? 'cut' : 'bite'; sim.wound(k, P[0]); snd.play('oof'); snd.play('splat', .8); fx.burst('blood', me.p.x, me.p.y + (q.crawl || me.bed ? .3 : 1.25), me.p.z, sin(me.yaw), cos(me.yaw), 9, .7); fx.stain(me.p.x, me.p.z, .4, me.p.y); toast(k === 'bite' ? `Bitten on the ${P[0]}. Disinfect it, soon.` : `${WOUNDS[k].name} on the ${P[0]}.`, 1); if (sim.s.hp <= 0) a.die();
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
    if (use === 'pills') return a.perform('eat', { dur: 2, kind: 'heal', bar: 'Swallowing antibiotics', end: () => { sim.treat(null, 'pills'); toast('A day of cover.'); a.free(); a.draw(); a.save(); } }); a.perform('bandage', { dur: (use === 'bandage' ? 3.2 : 2.6) / sim.rate('aid'), skill: 'aid', kind: 'heal', bar: `${use === 'bandage' ? 'Bandaging' : 'Cleaning'} the ${w.at}`, end: () => { if (sim.s.wounds.includes(w)) sim.treat(w, use); a.snd.play('done', .7); a.free(); a.draw(); a.save(); } });
  }
}
