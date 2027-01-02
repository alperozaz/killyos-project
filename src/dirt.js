// Dirt: mud and dust that build up on vehicles off the road and come off again in rain, deep water or under a sponge, the windscreen with its wipers, and mud on people.
import * as THREE from 'three';
import { body } from './cars.js';
import { carMat, clean } from './street.js';
import { LOOKS } from './season.js';
const { min, max, abs, hypot, sin, cos, round, PI, random } = Math, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const TURN = [.10, 1.70], NEED = { car: 4, bike: 2 };
export class Dirt {
  constructor(a) { this.a = a; this.t = 0; this.clock = 0; this.slow = 0; }
  // what a car is painted with: its own, so that one is filthy and the next one clean
  paint(c) { if (c.paint_) return c.paint_; const soil = clean(), K = body(c.k), S = K.S; soil.edge.value.set(K.sill, S[0][0], K.bed ? K.bed[1] : S.at(-1)[0], K.belt * 1.12); return c.paint_ = { soil, car: carMat(0, soil), pane: carMat(1, soil) }; }
  fit(c, s) { const { soil } = this.paint(c); if (!s) return; soil.wa.value.set(s.x[0], s.x[1], s.y, s.z); soil.wv.value.set(s.v[0], s.v[1], s.len, s.l); c.scr ??= { o: 0, a: 0, b: 0, r: 0, ra: 0, rb: 0, at: TURN[0], d: 0, w: 0 }; }
  // the record it is written down in: a car's own, or a motorcycle's
  rec(q) { return q.auto || this.a.sim.s.bikes[this.a.bs.indexOf(q)] || null; }
  of(q) { const r = this.rec(q); return r?.soil || [0, 0]; }
  // small steps stay with the vehicle, so that the others are not told about every speck
  put(q, m, d) { const r = this.rec(q); if (!r) return; const w = q.soil_ ??= [...this.of(q)]; w[0] = clamp(m); w[1] = clamp(d); const s = r.soil || [0, 0]; if (abs(w[0] - s[0]) > .025 || abs(w[1] - s[1]) > .025 || w[0] === 0 && s[0] || w[1] === 0 && s[1]) r.soil = w.map(v => round(v * 100) / 100); }
  now(q) { const s = this.of(q), w = q.soil_; if (!w || abs(w[0] - s[0]) > .034 || abs(w[1] - s[1]) > .034) return q.soil_ = [...s]; return w; }
  dry(q) { const { a } = this; return !!(a.inside(q) || a.city.sheltered(q)); }
  // off the ground and onto the bodywork. sp: how fast, how: wheels that spin or slide
  drive(q, dt, how) {
    const { a } = this, sp = hypot(q.v || 0, q.w || 0), rain = this.rain(q); let [m, d] = this.now(q); const deep = a.city.depth(q.x, q.z); let hit = 0;
    if (deep > .12) { const k = dt * min(1, deep * 2) * (.10 + min(.35, sp * .06)); m = max(min(m, .04), m - k); d = max(0, d - k * 1.5); hit = -1; }
    else if (!((q.air || 0) > .05) && (sp > 1 || how > .15)) { const g = a.chassis.ground(q.x, q.z, q.y, 1); if (g.kind && LOOKS.snow.value < .12) { const e = min(1.6, sp / 9) + how * 1.6; if (g.soft && g.wet > .3) { hit = e; m += dt * e * .017 * (.6 + .6 * g.wet) * (1.05 - m * .7); } else if (g.wet < .5) d += dt * e * (g.kind === 'grass' ? .004 : .014) * (1.05 - d); } }
    if (rain) { m -= dt * rain * (.0035 + sp * .0003); d -= dt * rain * .02; } this.put(q, m, d); return hit;
  }
  rain(q) { const n = this.a.weather.now; if (!n || n.snow || n.rain < .04) return 0; if (q.dryT === undefined || this.clock > q.dryT) { q.dryT = this.clock + 1.5; q.under = this.dry(q); } return q.under ? 0 : n.rain; }
  // ---------- the windscreen ----------
  screen(c, dt, hit, sp) {
    const s = c.scr, L = this.a.cars.live.get(c.id); if (!s || !L) return; const rain = this.rain(c), [, d] = this.now(c);
    if (hit < 0) { for (const k of ['o', 'a', 'b']) s[k] = max(0, s[k] - dt * .3 * min(1, sp / 4)); s.r = s.ra = s.rb = min(1, s.ra + dt * min(1, sp / 5)); } else if (hit > 0) { const k = dt * hit * .030 * (sp > 2 ? 1 : .2); for (const i of ['o', 'a', 'b']) s[i] = min(.80, s[i] + k * (1 - s[i])); }
    if (rain) { const k = dt * (.25 + rain * 1.1) * (1 + min(1.2, sp / 14)); s.r = min(.85, s.r + k); s.ra = min(.85, s.ra + k); s.rb = min(.85, s.rb + k); for (const i of ['o', 'a', 'b']) s[i] = max(0, s[i] - dt * rain * .012); } else { s.r = max(0, s.r - dt * .03); s.ra = max(0, s.ra - dt * .03); s.rb = max(0, s.rb - dt * .03); }
    // they start by themselves with the engine running, finish the way they are on, and lie down again
    const want = c.on && (rain > 0 || max(s.a, s.b) > .10 || max(s.ra, s.rb) > .25) && !(c.auto?.c?.battery < 0); if (!s.d && want && (s.w -= dt) <= 0) s.d = 1;
    if (s.d) { s.at += s.d * dt * (rain > .5 ? 2.7 : 2.1); const k = rain || s.ra > .2 || s.rb > .2 ? .35 : .62, side = s.d > 0 ? 'a' : 'b'; if (s.was !== s.d) { s.was = s.d; const A = s.d > 0 ? s.b : s.a; s.to = A < .05 ? 0 : A * k; } s[side] = s.to; s['r' + side] = min(s['r' + side], .05); if (s.at >= TURN[1]) { s.at = TURN[1]; s.d = -1; s.b = s.a; s.rb = s.ra; } else if (s.at <= TURN[0]) { s.at = TURN[0]; s.d = 0; s.a = s.b; s.ra = s.rb; s.w = rain > .5 ? .05 : rain ? .9 : .25; } }
    for (const w of L.wipers || []) w.rotation.z = -s.at;
  }
  show(c, dt) {
    const { soil } = this.paint(c), [m, d] = this.now(c), s = c.scr, wet = this.rain(c) || this.a.city.depth(c.x, c.z) > .1 ? 1 : 0; c.wetk = c.wetk === undefined ? wet : wet ? min(1, c.wetk + dt * .12) : max(0, c.wetk - dt / 70); soil.soil.value.set(m, d, c.wetk, 0); if (s) { soil.ww.value.set(s.at, s.a, s.b, s.o); soil.wr.value.set(s.ra, s.rb, s.r, this.clock % 1000); }
  }
  // ---------- washing ----------
  dirty(q) { const [m, d] = this.now(q); return m + d * .8; }
  word(q) { const [m, d] = this.now(q); return m > .6 ? 'Caked in mud' : m > .2 ? 'Muddy' : d > .3 ? 'Dusty' : ''; }
  at(q, s, f = .2) { const { a } = this; if (q.auto) { const [x, z] = a.cars.world(q, s * (body(q.k).w + .42), f); return [x, z, q.yaw - s * PI / 2]; } const c = cos(q.yaw), n = sin(q.yaw); return [q.x + c * s * .72, q.z - n * s * .72, q.yaw - s * PI / 2]; }
  // somewhere along that side where nothing and nobody stands
  spot(q, s) { const { a } = this, C = a.bikeCircles(); for (const f of q.auto ? [.2, -1, 1.2, -.4, .8] : [0]) { const [x, z, w] = this.at(q, s, f), p = { x, z, y: a.me.p.y }; a.world.collide(p, .24, C); if (hypot(p.x - x, p.z - z) < .03 && !(a.net.mates || []).some(m => m.on && hypot(m.x - x, m.z - z) < .62)) return [x, z, w]; } return null; }
  // water close to it: { left, use, n }
  water(q) {
    const { a } = this, { sim, city } = a, s = sim.s; for (let i = 0; i < 12; i++) for (const R of [3, 6]) if (city.depth(q.x + sin(i * PI / 6) * R, q.z + cos(i * PI / 6) * R) > .03) { if (s.lug?.k === 'pail' || s.things.some(t => t.k === 'pail' && hypot(t.x - q.x, t.z - q.z) < 6)) return { left: 99, use: () => { } }; }
    const can = [s.lug, ...s.things].find(t => t && (t.k === 'pail' || t.k === 'water') && t.l >= 1 && (t === s.lug || hypot(t.x - q.x, t.z - q.z) < 5)); if (can) return { left: can.l, use: n => { can.l = max(0, can.l - n); } };
    const T = s.things.find(t => t.k === 'ftank' && t.l >= 1 && hypot(t.x - q.x, t.z - q.z) < 7); if (T) return { left: T.l, use: n => { T.l = +max(0, T.l - n).toFixed(2); } }; if (sim.home && a.inside(q)) return { left: s.water, use: n => { s.water -= n; } }; return null;
  }
  choices(q, add) {
    const { a } = this, { sim } = a, s = q.scr, tool = sim.n('sponge') ? 'sponge' : sim.n('rag') ? 'rag' : '', n = NEED[q.auto ? 'car' : 'bike']; if (s && max(s.o, s.a) > .12) add('Wipe the windscreen', () => this.wipe(q), { no: tool ? '' : 'Needs a sponge or a rag' });
    if (this.dirty(q) < .08) return; const W = this.water(q); add('Wash it', () => this.wash(q), { sub: `${this.word(q) || 'A little dirty'}. ${n} cups of water and ${tool === 'rag' ? 'a rag, slower than a sponge' : 'a sponge'}`, no: !tool ? 'Needs a sponge or a rag' : !W ? 'No water close to it. A full bucket or water can beside it will do' : W.left < n ? 'Not enough water' : abs(q.v || 0) > .3 ? 'It is moving' : '' });
  }
  free() { const { a } = this, g = a.sim.s.lug; if (g) a.carry.drop(); }
  wipe(q) { const { a } = this; this.free(); a.closePanel(); a.go(this.front(q), () => a.perform('standwork', { dur: 2.4, kind: 'work', hush: 1, bar: 'Wiping the windscreen', end: () => { a.free(); Object.assign(q.scr, { o: 0, a: 0, b: 0 }); a.snd.play('rustle', .5); } })); }
  front(q) { const { a } = this, K = body(q.k), z = q.k === 'bus' || q.k === 'truck' ? K.S[0][0] + .4 : (q.scr ? K.axle[0] - .35 : 1), s = z > K.S[0][0] ? 0 : 1, [x, Z] = a.cars.world(q, s * (K.w + .38), z); return [x, Z, s ? q.yaw - PI / 2 : q.yaw + PI]; }
  // both sides of it, one after the other. What is done stays done when he is called away
  wash(q) {
    const { a } = this, { sim } = a, W = this.water(q), n = NEED[q.auto ? 'car' : 'bike'], rag = !sim.n('sponge'), key = q.auto ? 'c' + q.id : 'b' + a.bs.indexOf(q), T = (q.auto ? 5.5 : 3.2) * (rag ? 1.7 : 1) * (.55 + .45 * min(1, this.dirty(q))); if (!W || W.left < n) return; this.free(); a.closePanel(); const { me } = a, S = [1, -1].filter(s => this.spot(q, s)); if (!S.length) return a.toast('No room to stand beside it.', 1); const near = q.auto ? (() => { const [x, z] = this.at(q, 1), [X, Z] = this.at(q, -1); return hypot(x - me.p.x, z - me.p.z) < hypot(X - me.p.x, Z - me.p.z) ? 1 : -1; })() : 1, s0 = S.includes(near) ? near : S[0], from = [...this.now(q)];
    const side = (i, same) => a.go(!same && this.spot(q, i ? -s0 : s0) || this.spot(q, s0) || this.at(q, s0), () => { let last = 0, k = 0; a.perform('standwork', { dur: T, kind: 'work', hush: 1, bar: 'Washing it down', off: () => a.net.drop(key), tick: () => { const u = clamp(me.act.t / T), f = 1 - (i + u) / 2; this.put(q, from[0] * f, from[1] * f); if (q.scr) for (const w of ['o', 'a', 'b']) q.scr[w] = min(q.scr[w], f); q.wetk = min(1, (q.wetk || 0) + (u - last) * .8); last = u; if (u * T > k) { k += .75; a.snd.play('slosh', .35 + random() * .2); const [x, z] = [me.p.x + sin(me.yaw) * .4, me.p.z + cos(me.yaw) * .4]; a.smoke.puff(x, q.y + .5, z, 0, 0, .35, [.72, .76, .80]); } }, end: () => { a.free(); if (!i) { W.use(n); return side(1); } this.put(q, 0, 0); a.net.drop(key); if (rag) { sim.take({ rag: 1 }); sim.keep('drag', 1); } sim.add('sad', -.05); a.toast('Clean again.'); a.save(); } }); }, i && !same ? { lost: () => side(1, 1) } : {});
    a.claim(key, () => side(0));
  }
  // ---------- people ----------
  me(dt) {
    const { a } = this, { me, sim, weather } = a; let m = me.dead ? 0 : me.mud || 0; if (!me.wheels && !me.dead && (me.v > .5 || me.lie > .4)) { const g = me.p.y > a.city.floor(me.p.x, me.p.z, me.p.y) + .3 ? null : a.chassis.ground(me.p.x, me.p.z, me.p.y, 1), wet = g?.kind && g.soft && g.wet > .3 && LOOKS.snow.value < .12; if (wet) { const top = me.lie > .4 ? .85 : me.v > 2.6 ? .34 : .22; if (m < top) m = min(top, m + dt * (me.lie > .4 ? .12 : .012 * me.v)); } }
    if (me.sw > .35 || me.swim) m = max(0, m - dt * .25); me.mud = m;
  }
  update(dt) {
    const { a } = this, { drive, net, me } = a; this.clock += dt; if (!a.playing) return; const mine = q => drive.at === q || a.riding === q; this.me(dt); const all = a.world.city.street.car.userData.soil.soil.value, n = a.weather.now; all.z = n?.rain > .04 && !n.snow ? min(1, all.z + dt * .12) : max(0, all.z - dt / 70);
    for (const c of drive.list) { if (!c.paint_ && !mine(c)) continue; const how = max(c.lk ? .7 : 0, c.hb ? .5 : 0, c.spin || 0), sp = hypot(c.v || 0, c.w || 0); let hit = 0; if (mine(c)) hit = this.drive(c, dt, how); else if (c.by) { if (a.city.depth(c.x, c.z) > .12) hit = -1; else if (sp > 1) { const g = a.chassis.ground(c.x, c.z, c.y, 1); hit = g.kind && g.soft && g.wet > .3 && LOOKS.snow.value < .12 ? min(1.6, sp / 9) : 0; } } if (!c.paint_ || !a.cars.live.has(c.id)) continue; if (c.by || c.on || c.scr?.d || c.scr?.r > 0 || this.rain(c)) this.screen(c, dt, hit, sp); this.show(c, dt); }
    a.bs.forEach((b, i) => { const B = a.bikes3d[i], h = max(b.lk ? .7 : 0, b.spin || 0); if (mine(b)) { this.drive(b, dt, h); if (b.v > 3) { const g = a.city.depth(b.x, b.z) > .05 ? null : a.chassis.ground(b.x, b.z, b.y, 1); if (g?.kind && g.soft && g.wet > .3 && (me.mud || 0) < .55) me.mud = min(.55, (me.mud || 0) + dt * .010 * min(1.5, b.v / 9)); } } if (!B) return; const [m, d] = this.now(b), wet = this.rain(b) ? 1 : 0; b.wetk = b.wetk === undefined ? wet : wet ? min(1, b.wetk + dt * .12) : max(0, b.wetk - dt / 70); B.soil.value.set(m, d, b.wetk, b.y || 0); });
    // the rain washes what stands about. One of them all sees to it
    if ((this.slow += dt) > 4) { const t = this.slow, first = !net.on || !(net.mates || []).some(p => p.id < net.id); this.slow = 0; if (first) for (const q of [...drive.list, ...a.bs]) { if (q.by || mine(q)) continue; const r = this.rain(q), s = this.of(q); if (r && s[0] + s[1] > 0) { const [m, d] = this.now(q); this.put(q, m - t * r * .0035, d - t * r * .02); } } }
    const u = a.hero.mat.userData.u.mud; if (u) { u.value = me.mud || 0; a.hero.mat.userData.u.wet.value = me.bared ? 0 : a.sim.s.wet || 0; } for (const p of net.mates || []) if (p.H) { p.H.mat.userData.u.mud.value = p.card.mud || 0; p.H.mat.userData.u.wet.value = min(1, +p.card.wt || 0); }
  }
}
