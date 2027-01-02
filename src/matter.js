// What a thing is made of is what it sounds like: a guitar rings its strings on somebody's head, a pan is a bell, a bat is a knock and a car door is a drum.
// Everything that touches, falls, is set down or is hit asks here. Each material is a handful of tones that die away at their own pace, made once and kept (audio.js plays them).
import { BODY } from './coachwork.js';
import { WEAPONS, ITEMS } from './sim.js';
const { sin, cos, hypot, max, min, abs, random, PI, exp, round } = Math, map = o => Object.fromEntries(Object.entries(o).flatMap(([m, l]) => l.split(' ').map(k => [k, m])));
// t: [hertz, how loud, seconds until it is gone]. n: the crack of the first touch [hertz, how loud, seconds]. g: how loud it all is. r: how much the pitch differs from one to the next
export const TONES = {
  pan: { t: [[392, .9, .9], [861, 1, .8], [1423, .7, .6], [2210, .5, .42], [3180, .35, .3], [4320, .2, .2]], n: [2600, .5, .012], g: .30 },
  ping: { t: [[176, .5, .10], [1725, .8, .34], [2280, 1, .42], [3960, .5, .26], [5650, .28, .18]], n: [3400, .5, .008], g: .24 },
  tube: { t: [[508, 1, .75], [1402, .85, .6], [2743, .5, .42], [4536, .3, .26], [1434, .4, .5]], n: [3000, .5, .008], g: .22 },
  iron: { t: [[940, 1, .20], [1452, .8, .17], [2310, .6, .13], [3570, .4, .10], [5020, .2, .07]], n: [2400, .8, .010], g: .30 },
  blade: { t: [[2130, .6, .30], [3460, 1, .42], [5240, .7, .34], [7480, .4, .22]], n: [6200, .6, .020], g: .13 },
  sword: { t: [[1180, .6, .7], [2090, 1, .95], [3720, .8, .8], [5610, .5, .5], [7900, .3, .3]], n: [5200, .6, .020], g: .14 },
  spade: { t: [[322, .7, .35], [741, 1, .55], [1268, .8, .42], [2034, .5, .30], [3120, .3, .2]], n: [2200, .7, .012], g: .27 },
  bat: { t: [[214, .8, .07], [588, 1, .055], [1130, .6, .035], [1920, .35, .022]], n: [1800, .8, .006], g: .55, r: .14 },
  stick: { t: [[610, 1, .045], [1370, .7, .03], [2350, .4, .02]], n: [2600, .7, .005], g: .42, r: .2 },
  board: { t: [[168, .8, .10], [402, 1, .08], [733, .7, .05], [1290, .4, .03]], n: [1500, .8, .008], g: .55, x: [[1900, .5, .05], [2680, .4, .05]] },
  hollow: { t: [[104, 1, .16], [187, .8, .13], [318, .5, .09], [590, .3, .05]], n: [700, .7, .018], g: .70 },
  sheet: { t: [[121, .8, .40], [207, 1, .42], [338, .8, .36], [529, .7, .30], [804, .5, .24], [1262, .4, .18], [1985, .25, .12]], n: [1500, .9, .035], g: .36 },
  tin: { t: [[1260, .8, .07], [2030, 1, .09], [3290, .7, .07], [4810, .4, .05]], n: [3800, .7, .010], g: .22, r: .16 },
  glass: { t: [[2590, .8, .20], [4220, 1, .26], [6540, .6, .16], [8700, .3, .1]], n: [7000, .3, .004], g: .15, r: .12 },
  brass: { t: [[4150, 1, .10], [6030, .8, .12], [7800, .5, .08]], n: [6500, .3, .004], g: .11, r: .2, x: [[4480, .8, .05], [6900, .6, .09], [5200, .7, .14]] },
  stone: { t: [[820, .6, .022], [1710, .7, .018], [2980, .5, .012]], n: [1900, 1, .030], g: .50, r: .2 },
  soil: { t: [[92, .8, .07], [150, .5, .05]], n: [420, 1, .055], g: .55, r: .2 },
  rubber: { t: [[78, 1, .13], [131, .8, .11], [246, .4, .07]], n: [300, .5, .020], g: .75 },
  hard: { t: [[346, 1, .05], [705, .8, .035], [1480, .5, .02]], n: [1400, .7, .012], g: .40, r: .12 },
  coin: { t: [[2350, 1, .6], [3540, .7, .5], [4700, .5, .35]], n: [3000, .5, .02], g: .14, x: [[180, 1, .09], [4150, .5, .12], [5230, .5, .17]] },
};
// what is in his hand when he strikes
const ARMS = map({ strings: 'guit', pan: 'skillet', ping: 'abat', tube: 'pipe crowbar pipegun', iron: 'wrench hammer sledge hatchet axe faxe', blade: 'knife chef doner hknife bayonet cleaver', sword: 'machete yatagan kilic katana', spade: 'shovel', bat: 'bat hbat', stick: 'rollpin baton spear bow', board: 'board' });
// what comes out of a cupboard, falls out of a hand or flies through the air. Whatever is not here is soft
const THINGS = map({ tin: 'beans peaches tuna coffee cola corn chick dolma soup tin polish paint cleaner lighter gbot', glass: 'beer raki olives jam honey wjar ebot ejar bomb tiles pane bulb acid disinfect foul', brass: 'rounds cart shells r765 r38 r45 r22 r556 r39 nails screw link needle opener', iron: 'plug scrap gren stun smoke pads mchain carbv carba gunkit driver scissors pistol p765 rev38 p45', tube: 'funnel', stone: 'stone', board: 'plank log', stick: 'stick roller arrow arrowm arrowf bolt boltm boltf', hard: 'wbot milk juice oil lube pbot fuel pills asp mbatt halva drag', sheet: 'sheet', pan: 'pot frying' });
const BIG = map({ hard: 'water pail batt flow farm', sheet: 'jerry rad gasb ffridge ftank ffire fsolar', hollow: 'crate fshelf fcrate fward fchest fbed fbench fwrack fcab ftable fboard x_rbox', board: 'skate fchair', rubber: 'tyre tball', tube: 'cycle fbunk', pan: 'fstove', wheel: 'wheel mwheel' });
const DOORS = map({ coin: 'till', sheet: 'locker truck depot oven wash', hollow: 'drawer cab desk ward chest kitch night basin pallet', fridge: 'fridge' });
// what sounds alike in a hand or a bag, and the one sound each sort has
const SORT = map({ metal: 'tin iron tube pan sheet blade sword spade ping brass coin', glass: 'glass', wood: 'board stick bat hollow', hard: 'hard stone rubber', strings: 'strings' }), LIKE = { metal: 'tin', glass: 'glass', wood: 'stick', hard: 'hard', strings: 'strings' };
const bank = {}, mine = (c, dur) => c.createBuffer(1, c.sampleRate * dur | 0, c.sampleRate);
// one of a few takes of a material, each a little different
function take(c, m) {
  const L = bank[m] ??= [], was = L.was; if (L.length < 4) L.push(m === 'strings' ? strings(c) : struck(c, TONES[m])); let i = L.length < 4 ? L.length - 1 : random() * L.length | 0; if (i === was && L.length > 1) i = (i + 1) % L.length; L.was = i; return L[i];
}
function struck(c, T) {
  const R = c.sampleRate, dur = min(1.3, max(.12, ...T.t.map(q => q[2] * 1.25)) + (T.x ? .2 : 0)), B = mine(c, dur), d = B.getChannelData(0), one = (at, f, a, s) => { const i0 = at * R | 0, w = 2 * PI * f / R, k = exp(-6.2 / (s * R)), ph = random() * .6; let e = a; for (let i = i0; i < d.length && e > 1e-4; i++, e *= k) d[i] += e * sin(w * (i - i0) + ph) * min(1, (i - i0) / 12); };
  const tune = 1 + (random() - .5) * (T.r ?? .06); for (const [f, a, s] of T.t) one(0, f * tune * (1 + (random() - .5) * .012), a * (.55 + random() * .45), s * (.85 + random() * .3)); for (const [f, a, at] of T.x || []) one(at * (.8 + random() * .5), f * tune, a * (.5 + random() * .5), .06);
  const [f, a, s] = T.n, k = exp(-6.2 / (s * 3 * R)), q = min(.95, 2 * PI * f / R); let lo = 0, e = a * 1.6; for (let i = 0; i < d.length && e > 1e-4; i++, e *= k) { lo += q * ((random() * 2 - 1) - lo); d[i] += lo * e; } return finish(d, R), B;
}
// the strings of a guitar that somebody has just been hit with: all of them at once, none of them quite in tune, and the box behind them. Each string is a loop of noise that wears itself smooth (Karplus and Strong)
function strings(c) {
  const R = c.sampleRate, B = mine(c, 1.9), d = B.getChannelData(0), off = random() * 5 | 0; [82.4, 110, 146.8, 196, 246.9, 329.6].forEach((f, n) => {
    if (random() < .2 && n !== off) return; f *= 1 + (random() - .55) * .035; const N = round(R / f), L = new Float32Array(N), at = random() * .022 * R | 0, a = .5 + random() * .5, keep = .9965 - .0006 * n; let s = 0; for (let i = 0; i < N; i++) { s += .62 * ((random() * 2 - 1) - s); L[i] = s; }
    for (let i = at, j = 0; i < d.length; i++) { const k = (j + 1) % N, v = L[j]; d[i] += v * a * .55; L[j] = keep * (.5 * v + .5 * L[k]); j = k; } });
  for (const [f, a, s] of [[98, .9, .16], [204, .8, .12], [392, .5, .07], [820, .3, .03]]) for (let i = 0, e = a, k = exp(-6.2 / (s * R)); i < d.length && e > 1e-4; i++, e *= k) d[i] += e * sin(2 * PI * f * i / R); return finish(d, R), B;
}
const finish = (d, R) => { let m = 0; for (const v of d) m = max(m, abs(v)); const n = .02 * R | 0; for (let i = 0; i < d.length; i++) d[i] *= (i > d.length - n ? (d.length - i) / n : 1) / (m || 1); };
// played by audio.js, wherever the sound is. soft: it landed in something that swallows the ring
export function ring(s, m, hz = 1, soft = 0) {
  const { c } = s, v = s.k ?? 1, T = TONES[m], g = (m === 'strings' ? .24 : T.g) * v; if (!c || g < .002) return; const t = c.currentTime, b = c.createBufferSource(), a = c.createGain(); b.buffer = take(c, m); b.playbackRate.value = hz * (.97 + random() * .06); a.gain.setValueAtTime(g, t); let out = a; if (soft && m !== 'strings') { a.gain.setTargetAtTime(0, t + .012, .07); const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 3800; a.connect(f); out = f; } else if (v < .55) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900 + 11000 * v; a.connect(f); out = f; } b.connect(a); out.connect(s.to); b.start(t);
}
export class Matter {
  constructor(a) { this.a = a; this.heard = {}; }
  arm(k) { return ARMS[k] || ''; }
  thing(k) { return THINGS[k] || ARMS[k] || ''; }
  // at: where, when it is not he who does it
  say(m, v, at, hz) { if (!m) return; const { snd } = this.a; (at ? snd.by(at, 0) : snd).play('~' + m, v, hz); }
  // the weapon k comes down on a body. hard: how much there is on it that is not soft, a helmet or a vest
  blow(k, v = 1, at, hard = 0) { const m = ARMS[k]; if (m) this.say(m === 'blade' || m === 'sword' ? hard ? m : '' : hard > .3 || m === 'strings' ? m : m + '.', v, at); if (hard > .3) this.say('hard', v * .8, at); }
  // the weapon k, or anything else, against something that does not give. on: what at() says it is
  clash(k, on, v = 1, at) { const { snd } = this.a, m = ARMS[k] || THINGS[k]; if (m) this.say(m, v, at, .96 + random() * .1); this.of(on, v, at); if (!m && !on) snd.play('thud', v * .6); }
  of(on, v = 1, at) { const { snd } = this.a, go = (n, g) => (at ? snd.by(at, 0) : snd).play(n, v * g); if (on === 'metal') { this.say('sheet', v * .9, at); go('clang', .45); } else if (on === 'link') go('fence', .9); else if (on === 'wood') { this.say('hollow', v * .8, at); go('wood', .5); } else if (on === 'glass') this.say('glass', v, at); else if (on === 'rubber') this.say('rubber', v, at); else if (on === 'soil') this.say('soil', v, at); else if (on) this.say('stone', v, at); }
  // taken, put away: one sound for what it is, however many there are of it, and the same one for everything like it. Several things at once: one sound for each sort
  sort(k) { const m = this.thing(k); return /\./.test(k) && !/^(helmet|gear|vest)/.test(k) || /^(rag|curtain|linen|bandage|feather)$/.test(k) ? 'cloth' : /^helmet/.test(k) ? 'hard' : SORT[m] || (WEAPONS[k] ? 'metal' : 'soft'); }
  touch(...ks) {
    const { snd } = this.a, now = this.a.clock(), L = [...new Set(ks.flat().map(k => this.sort(k)))].filter(q => !(now - (this.heard[q] ?? -9) < .45)); if (!L.length) return; for (const q of L) this.heard[q] = now;
    snd.play(L.every(q => q === 'cloth') ? 'rustle' : 'stuff', L.some(q => LIKE[q]) ? .5 : .9); L.filter(q => LIKE[q]).slice(0, 3).forEach((q, i) => { const go = () => this.say(LIKE[q], i ? .3 : .4, null, 1.05 + random() * .12); i ? setTimeout(go, i * 110) : go(); });
  }
  // set down, loaded, dropped. t: the thing
  down(t, v = 1, at) { const k = t?.k, m = BIG[k] || (/^x_/.test(k) ? 'iron' : /^flant$/.test(k) ? 'tin' : THINGS[k] || ''), { snd } = this.a, go = (n, g) => (at ? snd.by(at, 0) : snd).play(n, v * g); if (k === 'bedroll') return go('rustle', 1); go('set', m ? .55 : 1); if (m === 'wheel') { this.say('rubber', v * .8, at); this.say('iron.', v * .35, at); } else this.say(m + (/sheet|pan/.test(m) ? '.' : ''), v * .6, at); }
  // the door or the drawer of a piece of furniture
  open(k, v = 1) { const m = DOORS[k], { snd } = this.a; snd.play('lid', v * (m ? .35 : .5)); if (m === 'fridge') { this.say('rubber', v * .4); this.say('glass.', v * .35); } else if (m) this.say(m + (m === 'sheet' ? '.' : ''), v * .45); }
  // a point in the world and what stands there: metal, link, wood, glass, stone, soil or nothing
  at(x, z, y, r = .3) {
    const { a } = this, { city, base, cars } = a; let hit = ''; const car = c => { const K = BODY[c.k === 'taxi' ? 'sedan' : c.k]; if (hit || !K) return; const dx = x - c.x, dz = z - c.z; if (hypot(dx, dz) > 7) return; const s = sin(c.yaw), o = cos(c.yaw), u = dx * o - dz * s, w = dx * s + dz * o, h = y - (c.y || 0); if (abs(u) < K.w + r && w < K.S[0][0] + r && w > K.S.at(-1)[0] - r && h > -.1 && h < max(...K.S.map(p => p[1])) + .1) hit = h > K.belt + .02 ? 'glass' : h < .3 ? 'rubber' : 'metal'; };
    for (const c of a.drive.list) if (abs(c.x - x) < 8 && abs(c.z - z) < 8) car(c); if (!hit) for (const q of city.around(x, z, 8)) for (const c of q.cars || []) car(c); if (hit) return hit; if (a.bs?.some(b => hypot(b.x - x, b.z - z) < .55 + r && y - (b.y || 0) < 1.1)) return 'metal';
    for (const t of a.world.trees) if (!t.gone && abs(t.x - x) < 1 && hypot(t.x - x, t.z - z) < t.c[2] * .8 + r * .6 && y < t.y + 2.6 * t.s) return 'wood'; const s = base.near(x, z, r + .1, s => base.solid(s), y - .9); if (s) return s.t === 'mesh' && s.lv < 2 ? 'link' : s.t === 'shutter' || s.lv > 1 ? 'metal' : 'wood'; if (y - city.floor(x, z, y) < .16) return city.room?.(x, z, 0, y) ? 'wood' : [0, 1, 2, 3, 4, 7, 12, 13, 15, 22, 23].includes(city.kind(x, z)) ? 'soil' : 'stone'; return '';
  }
  // the first hard thing in front of him within reach: [what, x, z] or null
  ahead(yaw, R, y) { const { me, sight } = this.a, s = sin(yaw), c = cos(yaw), w = sight.ray(me.p.x, me.p.z, s * R, c * R) * R; for (let d = .35; d <= R; d += .15) { const x = me.p.x + s * d, z = me.p.z + c * d, m = this.at(x, z, y, .05); if (m) return [m, x, z]; if (d >= w) break; } return w < R ? ['stone', me.p.x + s * w, me.p.z + c * w] : null; }
  // where a bullet ended that hit nobody
  bullet(p, e) { const dx = e[0] - p[0], dz = e[2] - p[2], l = hypot(dx, dz) || 1, x = e[0] + dx / l * .15, z = e[2] + dz / l * .15, at = { x: e[0], z: e[2], y: e[1] }, { a } = this; a.near(x, z, 45, v => { if (v < .06) return; const m = this.at(x, z, e[1], .25) || 'stone'; setTimeout(() => this.of(m, v * .7, at), min(400, l / 340 * 1000 + 40)); }); }
}
