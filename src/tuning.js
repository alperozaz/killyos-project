// Everything that can be bolted onto a car, what it goes on, how big and heavy it is, and what it changes. Data only.
const { min, max } = Math, C = ['sedan', 'taxi', 'hatch', 'nine', 'muscle', 'roadster'], B = ['suv', 'pickup', 'van', 'jimny', 'vitara'], L = ['truck', 'bus'], F = ['fire'], BUG = ['beetle'];
// g: the place on the car, n: name, on: what it fits, kg, box: how wide, how high, how long it is in his arms, t: seconds of work, at: where he stands for it, say: a word on it
// fx: pull, top: engine. soft: grip in sand and mud. grip: cornering. wade: deeper water, in metres. guard: share of a crash that gets through. dead: how much less a body slows it. hurt: how much harder it hits one. loud: noise. lamp: light. glass: how long the windows hold. tank: litres. rad: what gets through to the radiator. eat: thirst. rise: metres
export const KIT = {
  bull: { g: 'front', n: 'Bull bar', on: [...B, ...L, ...F], kg: 24, box: [1.76, .21, .63], t: 12, at: 'hood', fx: { guard: .55, dead: .45, rad: .35 }, say: 'Keeps the radiator whole when something gets hit' },
  winch: { g: 'front', n: 'Winch bumper', on: B, kg: 38, box: [2.01, .52, .41], t: 15, at: 'hood', fx: { guard: .7, dead: .7, rad: .6, winch: 1 }, say: 'Steel, with a winch that pulls it out of mud and water' },
  ram: { g: 'front', n: 'Spiked ram', on: [...C, ...B, ...L, ...F], kg: 42, box: [1.82, .48, .67], t: 15, at: 'hood', fx: { guard: .4, dead: .12, hurt: 1.8, rad: .2, pull: .97, top: .97 }, say: 'Goes through a crowd without slowing' },
  sport: { g: 'front', n: 'Sport bumper', on: C, kg: 9, box: [1.90, .38, .61], t: 10, at: 'hood', fx: { top: 1.03 }, say: 'Low, with fog lamps' },
  skid: { g: 'skid', n: 'Skid plate', on: [...C, ...B], kg: 14, box: [.90, .22, .54], t: 9, at: 'hood', low: 1, fx: { rad: .4, guard: .85, soft: .06 }, say: 'Aluminium under the nose' },
  scoop: { g: 'hood', n: 'Bonnet scoop', on: ['sedan', 'taxi', 'hatch', 'suv', 'pickup', 'muscle', 'vitara'], kg: 4, box: [.52, .13, .46], t: 7, at: 'hood', fx: { pull: 1.04 }, say: 'Cold air for the engine' },
  spots: { g: 'lamps', n: 'Spotlights', on: [...C, ...B, ...L, ...F, ...BUG], kg: 5, box: [1.07, .28, .10], t: 7, at: 'hood', fx: { lamp: 1.7 }, say: 'Four round ones over the bumper' },
  bar: { g: 'lamps', n: 'Roof light bar', on: [...C, ...B, ...L, ...F, ...BUG], kg: 5, box: [1.16, .14, .10], t: 8, at: 'door', fx: { lamp: 2.4 }, say: 'Turns the road ahead into day' },
  rack: { g: 'roof', n: 'Roof rack', on: ['sedan', 'taxi', 'hatch', 'suv', 'van', 'muscle', 'jimny', 'vitara', 'beetle'], kg: 16, box: [1.53, .21, 1.28], t: 10, at: 'door', fx: { top: .97, eat: 1.04, rack: 1 }, say: 'Carries what will not go in the boot' },
  rbox: { g: 'roof', n: 'Roof box', on: ['sedan', 'taxi', 'hatch', 'suv', 'muscle', 'jimny', 'vitara'], kg: 12, box: [1.46, .42, 1.28], t: 8, at: 'door', fx: { top: .98, eat: 1.03, rbox: 1 }, say: 'A dry box with a lid for small things' },
  skirts: { g: 'side', n: 'Side skirts', on: C, kg: 7, box: [1.68, .17, .24], t: 9, at: 'door', low: 1, fx: { top: 1.02 }, say: 'Painted with the car' },
  steps: { g: 'side', n: 'Side steps', on: B, kg: 12, box: [1.66, .13, .30], t: 9, at: 'door', low: 1, fx: { guard: .95 }, say: 'Chequer plate' },
  slider: { g: 'side', n: 'Rock sliders', on: B, kg: 26, box: [1.64, .18, .23], t: 11, at: 'door', low: 1, fx: { guard: .8, soft: .05 }, say: 'Tube she can be dragged over stones on' },
  wide: { g: 'arches', n: 'Wide arches', on: [...C, 'suv', 'pickup', 'jimny', 'vitara'], kg: 7, box: [.94, .25, .24], t: 11, at: 'door', low: 1, fx: { grip: 1.06 }, say: 'Bolted on, with the wheels further out' },
  mesh: { g: 'mesh', n: 'Window mesh', on: [...C, ...B, ...L, ...F, ...BUG], kg: 11, box: [.88, .09, .60], t: 12, at: 'door', fx: { glass: 4 }, say: 'Hands do not come through it' },
  lip: { g: 'wing', n: 'Boot lip', on: C, kg: 2, box: [1.44, .10, .17], t: 5, at: 'boot', fx: { top: 1.01 }, say: 'Small, painted with the car' },
  gt: { g: 'wing', n: 'Big wing', on: C, kg: 6, box: [1.45, .35, .27], t: 8, at: 'boot', fx: { grip: 1.12, top: .98 }, say: 'Holds the tail down in fast bends' },
  steel: { g: 'rear', n: 'Steel rear bumper', on: ['suv', 'pickup', 'van', 'jimny', 'vitara'], kg: 30, box: [2.05, .23, .38], t: 12, at: 'boot', fx: { guard: .85 }, say: 'With shackles and a step' },
  snorkel: { g: 'snorkel', n: 'Snorkel', on: [...B, 'truck'], kg: 4, box: [1.22, .74, .21], t: 10, at: 'hood', fx: { wade: .55 }, say: 'Breathes above the roof, so deep water does not drown her' },
  loud: { g: 'pipe', n: 'Sport exhaust', on: [...C, ...B, ...BUG], kg: 11, box: [.95, .14, .33], t: 9, at: 'boot', low: 1, fx: { pull: 1.06, top: 1.03, loud: 1.45 }, say: 'Twin tips. Everything hears it' },
  quiet: { g: 'pipe', n: 'Quiet silencer', on: [...C, ...B, ...L, ...F, ...BUG], kg: 14, box: [.84, .17, .62], t: 9, at: 'boot', low: 1, fx: { pull: .97, loud: .5 }, say: 'Half as loud as she left the factory' },
  stacks: { g: 'pipe', n: 'Upright pipes', on: ['pickup', 'truck'], kg: 16, box: [1.39, .15, .33], t: 11, at: 'boot', fx: { pull: 1.05, loud: 1.3, wade: .12 }, say: 'Two chrome stacks behind the cab' },
  turbo: { g: 'motor', n: 'Turbo kit', on: [...C, ...B, ...L], kg: 13, box: [.39, .26, .33], t: 18, at: 'hood', fx: { pull: 1.32, top: 1.12, eat: 1.15, loud: 1.08 }, say: 'Much harder pull' },
  range: { g: 'tank', n: 'Long-range tank', on: [...C, ...B, ...L, ...F, ...BUG], kg: 12, box: [.68, .26, .39], t: 14, at: 'boot', low: 1, fx: { tank: 45 }, say: '45 litres more' },
  low: { g: 'susp', n: 'Lowering springs', on: [...C, ...BUG], kg: 9, box: [.33, .18, .32], t: 16, at: 'door', low: 1, fx: { rise: -.055, grip: 1.14, soft: -.18, wade: -.08 }, say: 'Sits down on the road and holds it' },
  lift: { g: 'susp', n: 'Lift kit', on: [...C, ...B, 'truck', ...BUG], kg: 22, box: [.51, .22, .42], t: 20, at: 'door', low: 1, fx: { rise: .10, soft: .16, wade: .16, grip: .95, top: .97 }, say: 'Longer springs, ten centimetres more air under her' },
};
// the places, in the order the screen shows them
export const SPOTS = { front: 'Front', lamps: 'Extra lights', hood: 'Bonnet', snorkel: 'Air intake', motor: 'Engine', pipe: 'Exhaust', susp: 'Suspension', skid: 'Underneath', arches: 'Wheel arches', side: 'Sides', roof: 'Roof', wing: 'Spoiler', rear: 'Back bumper', mesh: 'Windows', tank: 'Fuel tank' };
export const fits = (id, k) => KIT[id].on.includes(k), choices = (g, k) => Object.keys(KIT).filter(id => KIT[id].g === g && fits(id, k));
// what it goes on, in words
export const goesOn = id => { const on = KIT[id].on, c = C.every(k => on.includes(k)), b = B.every(k => on.includes(k)), l = L.every(k => on.includes(k)), N = { suv: '4×4s', pickup: 'pickups', van: 'vans', truck: 'trucks', bus: 'buses', jimny: 'small 4×4s', vitara: 'light 4×4s', beetle: 'beetles', nine: 'sports cars', roadster: 'roadsters', muscle: 'muscle cars', fire: 'fire engines' }; if (c && b && l) return 'anything'; const o = [...(c ? ['cars'] : []), ...on.filter(k => !C.includes(k)).map(k => N[k])]; return o.length > 1 ? o.slice(0, -1).join(', ') + ' and ' + o.at(-1) : o[0]; };
// ---------- wheels ----------
// q on a wheel: how it is made. on: what sort of car. k: taller. The effects count by how many of the four are on
export const ROLLS = {
  white: { n: 'white steel wheel', on: ['car', 'big'], fx: {} }, alloy: { n: 'alloy wheel', on: ['car', 'big'], fx: { grip: .02 } }, mesh: { n: 'mesh wheel', on: ['car'], fx: { grip: .05, top: .01 } }, dish: { n: 'deep dish wheel', on: ['car'], fx: { grip: .08 } },
  at: { n: 'all-terrain wheel', on: ['car', 'big', 'lorry'], k: 1.06, fx: { soft: .24, grip: -.03, wade: .03 } }, mud: { n: 'mud wheel', on: ['big', 'lorry'], k: 1.13, fx: { soft: .42, grip: -.10, top: -.05, loud: .08, wade: .07 } }, bead: { n: 'beadlock mud wheel', on: ['big'], k: 1.13, fx: { soft: .48, grip: -.08, top: -.05, loud: .08, wade: .07, flat: 1 } },
};
const WR = { sedan: .312, taxi: .312, hatch: .30, van: .345, suv: .385, pickup: .385, truck: .43, bus: .49, beetle: .325, nine: .325, roadster: .295, muscle: .335, jimny: .355, vitara: .355, fire: .47 };
// how much higher the body stands than it left the factory
export const riseOf = (k, r) => { const w = r?.ws ? r.ws.reduce((s, q) => s + ((ROLLS[q]?.k || 1) - 1), 0) / 4 * WR[k] : 0; return w + (KIT[r?.kit?.susp]?.fx.rise || 0); };
// all the effects of what is on it, in one
export function effect(k, r) {
  const o = { pull: 1, top: 1, soft: 0, grip: 1, wade: 0, guard: 1, dead: 1, hurt: 1, loud: 1, lamp: 1, glass: 1, tank: 0, rad: 1, eat: 1, flat: 0, winch: 0, rack: 0, rbox: 0 }, add = new Set(['soft', 'wade', 'tank', 'winch', 'rack', 'rbox']);
  for (const g in r?.kit || {}) { const f = KIT[r.kit[g]]?.fx; for (const q in f) if (q in o) o[q] = add.has(q) ? o[q] + f[q] : o[q] * f[q]; }
  for (const w of r?.ws || []) { const f = ROLLS[w]?.fx; for (const q in f) o[q] += f[q] / 4; } o.grip = max(.7, o.grip); return o;
}
// ---------- whole builds, to try on ----------
export const LOOKS = {
  car: { street: ['Street', { kit: { front: 'sport', side: 'skirts', wing: 'lip', pipe: 'loud', susp: 'low' }, ws: 'alloy' }], racer: ['Track day', { kit: { front: 'sport', side: 'skirts', wing: 'gt', hood: 'scoop', pipe: 'loud', susp: 'low', motor: 'turbo', arches: 'wide' }, ws: 'mesh', art: 'stripes' }], rally: ['Rally', { kit: { lamps: 'spots', skid: 'skid', hood: 'scoop', susp: 'lift', roof: 'rack', pipe: 'loud' }, ws: 'at', art: 'number' }], waste: ['Wasteland', { kit: { front: 'ram', mesh: 'mesh', roof: 'rack', lamps: 'bar', susp: 'lift', arches: 'wide' }, ws: 'at' }], sleeper: ['Quiet one', { kit: { pipe: 'quiet', motor: 'turbo', tank: 'range' } }] },
  big: { trail: ['Trail', { kit: { front: 'bull', lamps: 'spots', snorkel: 'snorkel', side: 'steps', susp: 'lift' }, ws: 'at' }], mud: ['Mud', { kit: { front: 'winch', lamps: 'bar', snorkel: 'snorkel', side: 'slider', susp: 'lift', skid: 'skid', arches: 'wide', rear: 'steel' }, ws: 'mud' }], long: ['Long way round', { kit: { front: 'bull', roof: 'rack', tank: 'range', snorkel: 'snorkel', lamps: 'bar', side: 'steps' }, ws: 'at' }], waste: ['Wasteland', { kit: { front: 'ram', mesh: 'mesh', lamps: 'bar', roof: 'rack', susp: 'lift', side: 'slider', rear: 'steel' }, ws: 'bead' }], town: ['Town', { kit: { pipe: 'quiet', side: 'steps' }, ws: 'alloy' }] },
  lorry: { ram: ['Snowplough', { kit: { front: 'ram', lamps: 'bar', mesh: 'mesh' }, ws: 'mud' }], long: ['Long haul', { kit: { front: 'bull', lamps: 'spots', tank: 'range', pipe: 'stacks' } }], quiet: ['Night run', { kit: { pipe: 'quiet', mesh: 'mesh' } }] },
};
// ---------- paint ----------
// what else can be sprayed. TWO: which part wears the second colour
export const TWO = { none: 'One colour', roof: 'Roof', hood: 'Bonnet', both: 'Roof and bonnet', low: 'Below the crease', top: 'Everything above it' }, ART = { none: 'Plain', stripes: 'Racing stripes', side: 'Side stripe', number: 'Number 13', check: 'Checkers' }, TRIM = { none: 'As it was', black: 'Black', chrome: 'Chrome', paint: 'Painted' };
export const ROLLC = { Silver: '#b4b8bb', Black: '#1d1d20', White: '#dcd8cc', Gold: '#b08632', Bronze: '#7a5a38', Red: '#a3231c' };
// a record as a menu or a save hands it over, put right
export function tidyKit(k, r) { const o = {}; if (r?.kit) { o.kit = {}; for (const g in r.kit) if (KIT[r.kit[g]]?.g === g && fits(r.kit[g], k)) o.kit[g] = r.kit[g]; } if (r?.ws) o.ws = [0, 1, 2, 3].map(i => ROLLS[r.ws[i]] ? r.ws[i] : 0); for (const q of ['two', 'art', 'trim', 'c2', 'rim']) if (r?.[q] && r[q] !== 'none') o[q] = r[q]; return o; }
// the parts as things to carry: x_ and the name
export const CARGO = Object.fromEntries(Object.entries(KIT).map(([id, P]) => ['x_' + id, { n: P.n, r: min(.42, max(P.box[0], P.box[2]) / 2 * .62), h: P.box[1], two: 1, kg: [P.kg, 0], hug: min(.33, P.box[0] * .36), foot: [min(1.7, P.box[0]), P.box[2]] }]));
export const kitOf = t => t && t.k.startsWith('x_') && KIT[t.k.slice(2)] ? t.k.slice(2) : null;
// ---------- what somebody else had already done to a car left in the street ----------
const H = (a, b, c = 0) => { const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return v - Math.floor(v); };
const FOUND = { roadster: [.30, [{ pipe: 'loud' }, { wing: 'lip', susp: 'low' }], [0, 'mesh']], muscle: [.45, [{ hood: 'scoop' }, { pipe: 'loud' }, { pipe: 'loud', wing: 'lip' }, { susp: 'low' }], [0, 'dish']], nine: [.35, [{ wing: 'gt' }, { pipe: 'loud', susp: 'low' }, { pipe: 'loud' }], [0, 'mesh']], beetle: [.22, [{ roof: 'rack' }, { pipe: 'loud' }, { susp: 'low' }], [0, 'white']], jimny: [.55, [{ susp: 'lift', lamps: 'bar' }, { front: 'winch', snorkel: 'snorkel' }, { front: 'bull', roof: 'rack' }, { side: 'slider' }], [0, 'mud', 'bead']], vitara: [.35, [{ roof: 'rack' }, { front: 'bull', lamps: 'spots' }, { side: 'steps' }], [0, 'at', 'alloy']], sedan: [.09, [{ pipe: 'loud', wing: 'lip' }, { wing: 'gt', side: 'skirts' }, { roof: 'rack' }, { front: 'sport', susp: 'low' }], [0, 'alloy', 'mesh', 'dish']], hatch: [.13, [{ pipe: 'loud', wing: 'gt' }, { roof: 'rbox' }, { front: 'sport', side: 'skirts', susp: 'low' }, { lamps: 'spots', skid: 'skid' }], [0, 'mesh', 'dish', 'at']], taxi: [.05, [{ roof: 'rack' }], [0]], suv: [.55, [{ front: 'bull' }, { roof: 'rack', side: 'steps' }, { front: 'bull', lamps: 'spots', side: 'steps' }, { susp: 'lift', snorkel: 'snorkel', lamps: 'bar' }, { front: 'winch', susp: 'lift', side: 'slider' }], ['at', 0, 'alloy', 'mud']], pickup: [.55, [{ front: 'bull' }, { lamps: 'bar' }, { side: 'steps', front: 'bull' }, { susp: 'lift', pipe: 'stacks' }, { front: 'winch', snorkel: 'snorkel', rear: 'steel' }], ['at', 'mud', 0, 'white']], van: [.12, [{ roof: 'rack' }, { side: 'steps' }], [0]], truck: [.18, [{ front: 'bull' }, { lamps: 'spots' }], [0]] };
export function born(c) { if (c.wreck !== undefined || !FOUND[c.k]) return null; if (c.born !== undefined) return c.born; const [p, L, W] = FOUND[c.k], h = n => H(c.x * .53, c.z * .71, n); if (h(1) > p) return c.born = null; const w = W[h(3) * W.length | 0]; return c.born = { kit: { ...L[h(2) * L.length | 0] }, ...(w ? { ws: [w, w, w, w] } : 0) }; }
// lying about where people worked on cars, or were on their way to: thing, x, height over the ground, z, how it is turned, and for a wheel its sort
export const LEFT = [
  ['loud', -875.4, 0, -21.5, 0.3], ['wheel', -872, 0, -19.6, 0, 'at', 'big'], ['wheel', -869.5, 0, -18.5, 1, 'at', 'big'], ['low', -870.7, 0, -14.4, 0.8], ['sport', -878, 0, -12.7, 2.9], ['skirts', -1879.4, 0, 903.5, 1.1],
  ['gt', -1876, 0, 904.8, 0.4], ['lip', -1878.1, 0, 901.2, 2.2], ['wheel', -1874.2, 0, 907.8, 0, 'dish', 'car'], ['wheel', -1875, 0, 909.7, 2, 'dish', 'car'], ['bull', -134.4, 0, 219.5, 1.2], ['wheel', -133.4, 0, 223, 0.6, 'mud', 'big'],
  ['spots', -135.7, 0, 217.2, 0.2], ['lift', -127, 0, 227.9, 1.9], ['ram', 15.6, 0, -562.5, 1.5], ['mesh', 18.6, 0, -545.6, 0.5], ['wheel', 17.8, 0, -551.8, 0, 'bead', 'big'], ['wheel', 16.9, 0, -556.3, 0.7, 'mesh', 'car'],
  ['rack', 13.8, 0, -572.4, 1.7], ['rbox', 76.1, 0, 55.3, 0.4], ['bar', -160.5, 0, 61.6, 0.4], ['winch', -165.6, 0, 64.3, 0.5], ['snorkel', -168.9, 0, 69, 2.0], ['steps', 98.8, 0, -68.2, 0.9],
  ['slider', 95.3, 0, -73.8, 0.6], ['range', -884.4, 0, -25.5, 0.4], ['scoop', -877.6, 0, -25.4, 1.3], ['turbo', -1663.8, 0, 865, 0.6], ['wheel', -1657.3, 0, 866.2, 0, 'at', 'car'], ['quiet', 2971, 0, -4380.8, 0.2],
  ['wheel', 2977.7, 0, -4384, 0.9, 'mud', 'big'], ['skid', -293, 0, -3541.3, 0.7], ['wide', 1165.4, 0, -4260.5, 1.0], ['stacks', 1164.1, 0, -4269.7, 0.3], ['wheel', -411.6, 0, 1588, 0, 'mud', 'big'], ['wheel', -413.7, 0, 1589, 1, 'mud', 'big'],
  ['wheel', -413.5, 0, 1591.4, 2, 'mud', 'big'], ['wheel', -411.2, 0, 1591.8, 0.4, 'mud', 'big'], ['steel', -415.6, 0, 1588.9, 1.3], ['lift', -409.7, 0, 1593, 0.8],
];
