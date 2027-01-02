// Work with the hands on what is being built: which job sounds and looks like what. Alike jobs share one movement and one sound.
//   hammer and nails  planks going up, a floor, a roof            saw              cutting the planks first
//   wrench and screws sheet metal, hinges, lamps, furniture       shovel           beds, posts, spikes
//   pliers            barbed wire, chain-link, tin cans           brush            paint, paper, tiles, scrubbing
// and a crowbar for everything that comes down again. A piece goes through several of them one after another: STAGES below
import * as THREE from 'three';
import { ANIMS, hold, fist as grab, lerp, ss, k } from './anims.js';
const { sin, cos, PI, abs, hypot } = Math, TAU = PI * 2, unit = v => { const l = hypot(...v) || 1; return v.map(x => x / l); };
// a fist round something that runs exactly along d, the fingers as near to f as that allows
const fist = (p, s, w, g, f, d) => { const n = unit(d), e = f[0] * n[0] + f[1] * n[1] + f[2] * n[2]; grab(p, s, w, g, f.map((v, i) => v - n[i] * e), n); };
// borrowed from the ones that are there already
const stand = ANIMS.idle.f, still = p => { p.hipRZ = p.hipX = p.spRZ = p.hipRY = p.spRY = 0; }, down = (p, t) => { ANIMS.search.f(p, t); p.hipRX = .34; p.spRX = .62; p.hdRX = .02; p.hdRY = 0; p.spRY = 0; };

// one foot forward, the board across in the left hand, long strokes with the right
ANIMS.saw = { name: 'Saw a plank', loop: 1, prop: 'saw', left: 'board', period: .92, ev: [[.06, 'saw'], [.54, 'sawb']], f: (p, t) => {
  stand(p, t); still(p); const u = t / .92 % 1, q = (1 - cos(u * TAU)) / 2, w = ss(0, .25, t); p.fLx = .17; p.fRx = .17; p.fLz = .20; p.fRz = -.16; p.kL = p.kR = .3; p.hipY = -.09; p.hipRX = .22 * w; p.hipZ = -.06; p.spRX = (.36 + .05 * q) * w; p.spRY = (-.10 + .12 * q) * w; p.hdRX = .14; p.hdRY = -.06;
  fist(p, 'L', w, [.25, .80, .43], [0, -.75, -.66], [-1, 0, .02]); fist(p, 'R', w, [-.13, lerp(1.03, .94, q), lerp(.14, .33, q)], [0, -.90, -.42], unit([0, -.42, .90])); p.eRx = .7; p.eRy = .25; p.eLx = .85;
} };
// driven in, a foot on it, up and over the shoulder side
ANIMS.dig = { name: 'Dig', loop: 1, prop: 'shovel', period: 2.1, ev: [[.20, 'dig'], [.70, 'soil']], f: (p, t) => {
  stand(p, t); still(p); const u = t / 2.1 % 1, w = ss(0, .3, t), a = k(u, 0, .1, .10, 0, .22, 1, .36, 1, .56, .30, .72, .05, 1, .1), b = k(u, .34, 0, .56, 1, .68, 1, .84, 0), c = k(u, .54, 0, .70, 1, .78, 1, .96, 0), y = lerp(1.02, .80, a) - .04 * b, n = unit([lerp(.06, .62, c), lerp(-.93, -.30, b) + .12 * c, lerp(.36, .95, b) - .5 * c]);
  p.fLx = .17; p.fRx = .17; p.fLz = .24; p.fRz = -.14; p.kL = p.kR = .35; p.hipY = -.07 - .09 * a; p.hipRX = (.16 + .16 * a) * w; p.hipZ = -.05; p.spRX = (.28 + .24 * a - .12 * b) * w; p.spRY = (-.14 + .62 * c) * w; p.hipRY = .22 * c * w; p.hdRX = .12; p.hdRY = -.1 - .1 * c;
  const g = [lerp(-.03, .12, c), y, lerp(.50, .42, b)]; fist(p, 'L', w, g.map((v, i) => v + n[i] * .20), [-.55, -.35, .75], n); fist(p, 'R', w, g.map((v, i) => v - n[i] * .24), [.55, -.3, .8], n); p.eRx = .9; p.eLx = .85; p.eRy = .15; p.eLy = -.3;
} };
// a twist of the pliers, and the other hand pulls it tight
const twist = (p, t, y, z) => { const w = ss(0, .25, t), a = t / 1.1 * TAU, s = sin(a), q = ss(.55, .75, t / 1.1 % 1) * (1 - ss(.88, 1, t / 1.1 % 1)); fist(p, 'R', w, [-.11, y + .015 * s, z], unit([.75, -.25 + .45 * s, .6]), unit([.35, .75, .55])); hold(p, 'L', w, [.12 + .07 * q, y - .01 + .05 * q, z + .01], [-.65, -.1, .75], [-.3, .9, .25], .88); p.eRx = p.eLx = .85; p.eLy = -.3; };
ANIMS.bind = { name: 'Twist wire', loop: 1, prop: 'pliers', period: 1.1, ev: [[.22, 'twist'], [.64, 'tug']], f: (p, t) => { stand(p, t); still(p); p.hipRX = .10; p.spRX = .20; p.hdRX = .24; p.hipY = -.03; p.fLx = p.fRx = .16; p.fLz = .09; p.fRz = -.08; twist(p, t, 1.08, .38); } };
ANIMS.bindlow = { ...ANIMS.bind, name: 'Twist wire (low)', f: (p, t) => { down(p, t); twist(p, t, .42, .50); } };
// up, down, and a little further along
ANIMS.brush = { name: 'Brush on a wall', loop: 1, prop: 'roller', period: 1.5, ev: [[.04, 'brush'], [.52, 'brushb']], f: (p, t) => {
  stand(p, t); still(p); const w = ss(0, .3, t), q = (1 - cos(t / 1.5 * TAU)) / 2, x = -.10 + .20 * sin(t * .55), y = lerp(1.02, 1.62, q); p.hipRX = .04; p.spRX = lerp(.16, -.03, q) * w; p.spRY = -.10 * w + x * .5; p.hdRX = lerp(.14, -.16, q); p.hdRY = -.05 + x * .4; p.hipY = -.05 * (1 - q); p.fLx = p.fRx = .16; p.fLz = .12; p.fRz = -.09;
  fist(p, 'R', w, [x - .06, y, .36 + .03 * sin(q * PI)], [.1, -.35, .93], unit([.05, .86, .50])); p.eRx = .85; p.eRy = -.1; hold(p, 'L', w * .7, [.24, .98, .20], [0, -.6, .8], [-.8, .5, .2], .3);
} };
ANIMS.brushlow = { ...ANIMS.brush, name: 'Brush on the floor', f: (p, t) => { down(p, t); const w = ss(0, .3, t), q = (1 - cos(t / 1.5 * TAU)) / 2, x = -.06 + .16 * sin(t * .55); fist(p, 'R', w, [x - .08, .25, lerp(.42, .68, q)], [.05, -.85, .5], unit([.1, .25, .96])); p.spRX += .10 * q; hold(p, 'L', w, [.22, .12, .50], [-.1, -.5, .9], [-.9, .1, .3], .2); } };
// the same hammer as on a wall, on the knees and over the head
ANIMS.naillow = { ...ANIMS.nail, name: 'Hammer a floor', f: (p, t) => {
  down(p, t); const u = (t % .82) / .82, h = k(u, 0, .8, .25, 1, .42, 0, .55, .12, 1, .8), w = ss(0, .25, t); p.spRX -= .10 * h; p.spRY = -.10 * h;
  hold(p, 'R', w, [-.11 - .02 * h, .24 + .26 * h, .50 - .10 * h], [.08, lerp(-1, -.35, h), lerp(.02, .9, h)], [.05, lerp(.05, .9, h), lerp(1, .36, h)]); hold(p, 'L', w, [.10, .16, .58], [-.5, -.7, .5], [-.3, .3, .9], .6); p.eRx = p.eLx = .8;
} };
ANIMS.nailup = { ...ANIMS.nail, name: 'Hammer overhead', f: (p, t) => {
  stand(p, t); still(p); const u = (t % .82) / .82, h = k(u, 0, .8, .25, 1, .42, 0, .55, .12, 1, .8), w = ss(0, .25, t); p.fLx = p.fRx = .16; p.fLz = .13; p.fRz = -.10; p.spRX = -.08 - .03 * h; p.hdRX = -.42; p.spRY = -.10 * h;
  hold(p, 'R', w, [-.13 - .02 * h, 1.84 - .15 * h, .24 - .02 * h], [.05, lerp(.98, .55, h), lerp(.2, -.8, h)], [.05, lerp(-.2, .8, h), lerp(.98, .55, h)]); hold(p, 'L', w, [.12, 1.84, .27], [-.3, .9, .2], [-.3, -.1, .9], .5); p.eRx = p.eLx = .8;
} };
// down again: the board gives with a creak, a sheet with a clank
ANIMS.pryw = { ...ANIMS.pry, name: 'Lever a board off', ev: [[.40, 'creak'], [.66, 'wood']] };
ANIMS.prym = { ...ANIMS.pry, name: 'Lever a sheet off', ev: [[.40, 'strap'], [.66, 'clank']] };
// laying something soft out, or rolling it up
ANIMS.spread = { ...ANIMS.search, name: 'Lay it out', ev: [[.25, 'rustle'], [.75, 'rustle']] };

// branches stacked up for a fire
ANIMS.stack = { ...ANIMS.search, name: 'Stack wood', ev: [[.35, 'wood'], [.85, 'rustle']] };

// ---------- what comes after what ----------
// [up to which share of the work, the movement]. By level of the piece; the last one stands for all above it
const P = (...l) => l, NAIL = [[1, 'nail']], LOW = P([.24, 'saw'], [1, 'naillow']), WALL = P([.24, 'saw'], [1, 'nail']), METAL = [[1, 'standwork']];
const STAGES = {
  wall: [WALL, METAL], hwall: [WALL, METAL], gate: [P([.22, 'saw'], [.72, 'nail'], [1, 'standwork']), METAL], dgate: [P([.22, 'saw'], [.72, 'nail'], [1, 'standwork']), METAL], hdoor: [P([.22, 'saw'], [.72, 'nail'], [1, 'standwork']), METAL], hwin: [P([.22, 'saw'], [.68, 'nail'], [1, 'standwork']), NAIL],
  mesh: [[[1, 'bind']], NAIL], low: [LOW], spikes: [P([.35, 'saw'], [1, 'dig'])], wire: [P([.35, 'dig'], [1, 'bindlow'])], cans: [[[1, 'bindlow']]], lamp: [P([.7, 'standwork'], [1, 'bind'])], fire: [[[1, 'kneel']]], rain: [P([.2, 'saw'], [.65, 'nail'], [1, 'standwork'])], bed: [P([.2, 'saw'], [.5, 'naillow'], [1, 'dig'])],
  deck: [LOW], floor: [LOW], steps: [LOW], ramp: [P([.25, 'saw'], [.6, 'naillow'], [1, 'nail'])], stairs: [P([.25, 'saw'], [.6, 'naillow'], [1, 'nail'])], hframe: [WALL], rail: [WALL], roof: [P([.24, 'saw'], [1, 'nailup'])], shutter: [METAL],
  garage: [P([.2, 'dig'], [.4, 'saw'], [1, 'naillow']), WALL, P([.15, 'saw'], [1, 'nailup']), METAL],
};
const BOUND = { mesh: 1, wire: 1, cans: 1 };
// what a piece s needs just now. job: build, up, fix or down. y: how high he stands
export function stages(s, job, y = 0) {
  const all = STAGES[s.t] || [WALL], lv = s.lv || 1, L = all[Math.min(all.length, job === 'up' ? lv + 1 : lv) - 1], last = L[L.length - 1][1], over = s.t === 'roof' && (s.y || 0) < y + .6 ? 'naillow' : null, turn = m => m === 'nailup' && over ? over : m;
  if (job === 'down') return [[1, BOUND[s.t] && lv < 2 ? last : /^(standwork|kneel)$/.test(last) && lv > (s.t === 'garage' ? 3 : 1) || /^(fire|lamp|shutter)$/.test(s.t) ? 'prym' : 'pryw']];
  if (job === 'fix') return [[1, turn(last === 'dig' ? 'naillow' : s.t === 'lamp' ? 'standwork' : /^(gate|dgate|hdoor|hwin|rain)$/.test(s.t) && lv < 2 ? 'nail' : last)]];
  return L.map(([u, m]) => [u, turn(m)]);
}
// a piece of furniture, by what goes into it
export const making = J => J.bare ? [[1, 'stack']] : J.need.plank > 1 ? [[.3, 'saw'], ...(J.need.nails ? [[1, 'naillow']] : [[1, 'kneel']])] : J.need.sheet || J.need.scrap ? [[1, 'kneel']] : [[1, 'bindlow']];
// the one for how far he is. from: how much of it was done before
export const shifts = (L, from = 0) => { const at = u => { const e = from + (1 - from) * u; return (L.find(l => e < l[0] - 1e-6) || L[L.length - 1])[1]; }; return { key: at(0), shift: at }; };

// ---------- what he has in his hands ----------
const bit = (g, c, sh = .1) => new THREE.Mesh(g, new THREE.MeshPhongMaterial({ color: c, flatShading: true, shininess: 260 * sh, specular: sh > .2 ? 0x777777 : 0x151515 })), slab = (w, h, d, x = 0, y = 0, z = 0, rx = 0) => new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z), rod = (r, l, x = 0, y = 0, z = 0) => new THREE.CylinderGeometry(r, r, l, 7).rotateX(PI / 2).translate(x, y, z);
// a: how a hand turns what it holds, so that the teeth point down and the roller lies across
const tool = (a, ...m) => { const g = new THREE.Group(); g.add(...m); m.forEach(o => o.geometry.rotateZ(a)); g.traverse(o => { o.castShadow = true; }); return g; };
export const TOOLS = {
  saw: () => { const s = new THREE.Shape(); s.moveTo(.06, -.055); for (let i = 0; i < 22; i++) { const z = .06 + i * .02; s.lineTo(z + .010, -.064); s.lineTo(z + .020, -.055); } s.lineTo(.50, -.015); s.lineTo(.06, .045); return tool(-.72, bit(new THREE.ExtrudeGeometry(s, { depth: .0025, bevelEnabled: false }).rotateY(-PI / 2), '#b9bec2', .5), bit(slab(.022, .12, .035, 0, 0, 0, -.25), '#8a4b2a'), bit(slab(.022, .03, .09, 0, .05, .04), '#8a4b2a'), bit(slab(.022, .03, .08, 0, -.045, .045), '#8a4b2a')); },
  board: () => tool(1.42, bit(slab(.13, .028, 1.15, 0, 0, .34), '#a67c4b'), bit(slab(.132, .010, .004, 0, 0, .916), '#d2ab72')),
  pliers: () => { const g = tool(0, bit(slab(.012, .016, .13, .012, 0, -.02), '#b3261c'), bit(slab(.012, .016, .13, -.012, 0, -.02), '#b3261c'), bit(slab(.030, .018, .022, 0, 0, .055), '#5b6065', .4), bit(slab(.011, .014, .055, .007, 0, .09), '#73797e', .4), bit(slab(.011, .014, .055, -.007, 0, .09), '#73797e', .4)); g.children.forEach(m => m.geometry.scale(1.5, 1.5, 1.5)); return g; },
  roller: () => tool(-.79, bit(rod(.015, .15, 0, 0, 0), '#c98a1e'), bit(rod(.005, .12, 0, 0, .13), '#9aa0a4', .4), bit(slab(.13, .008, .008, .0, -.0, .19), '#9aa0a4', .4), bit(new THREE.CylinderGeometry(.030, .030, .20, 9).rotateZ(PI / 2).translate(0, -.012, .20), '#e6e0d0')),
};
