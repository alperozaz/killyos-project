// What stands about the place for whoever finds it: the motorcycles left all over Kilyos, and the stretch of sand a new life begins on.
import { BUILDS } from './garage.js';
const H = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
// [model, build, x, z, facing, litres in the tank, what is broken on it]. With nothing broken it only wants fuel
const LEFT = [
  ['vtwin', 'scrambler', 278.7, -66.2, 1.6, .4, []], // the hotels above the town beach
  ['alpx', 'tracker', 401.2, 31, 0, 0, ['battery']], // the castle
  ['alpx', 'stealth', 334.4, 138.9, .8, 1.9, ['chain']], // the barracks gate
  ['vtwin', 'cruiser', 66.8, 13, 2.4, 2.6, ['plugs']], // the tea gardens
  ['vtwin', 'tracker', 432.1, 394, 2.4, 0, ['carb', 'frontWheel']], // Dalyan
  ['vtwin', 'rat', 15.2, -559.4, 1.6, 3.1, ['frontWheel', 'plugs', 'brakes']], // the scrapyard
  ['vtwin', 'cafe', -134.8, 219.5, 0, .2, []], // the motorcycle shop
  ['alpx', 'factory', -412, 1590.4, 1.6, 0, []], ['alpx', 'rally', -405, 1605, 1.6, 2.2, ['frontWheel', 'plugs']], // the motocross track
  ['alpx', 'retro', 767, 618, 1.6, .9, ['carb']], // the cape
  ['vtwin', 'bagger', -1871.2, 907.3, 0, 4.2, ['chain']], // the car wash in Demirciköy
  ['vtwin', 'scrambler', 215.9, -374.2, 2.4, 0, ['frontWheel'], { paint: 'Petrol blue', trim: 'Bone' }], // Solar Beach
  ['vtwin', 'cruiser', 1567, -2654.6, 2.4, 0, [], { paint: 'Dried blood' }], ['alpx', 'stealth', 901.7, -1855.2, 1.6, 1.2, ['battery', 'chain']], // the hotel by the lake, the campus
  ['vtwin', 'bagger', 1866.5, -3441.2, 2.4, 3.4, ['battery', 'plugs'], { paint: 'Primer black', livery: 'plain' }], ['vtwin', 'chopper', -280.3, -3520.5, .8, 1.4, ['carb']], // the police school, the pub in Uskumruköy
  ['alpx', 'rally', 1103, -4288.6, 0, 0, ['plugs']], ['vtwin', 'waste', 2724.4, -3964, 2.4, 2.8, []], // Gümüşdere, Kısırkaya
  // from here on they came with a later version: the three by the start of the motocross track
  ['alpx', 'cross', -393.9, 1562.9, .96, 1.6, []], ['alpx', 'cross', -418.8, 1567, 2.46, .7, ['chain'], { paint: 'School bus', trim: 'Primer black' }], ['alpx', 'cross', -404.9, 1613.7, 1.47, 0, ['plugs'], { paint: 'Petrol blue', trim: 'White' }],
  // and these with the one after: the road bikes by the hotels and the shop, the quads where the road ends
  ['sport', 'street', -144.6, 221.4, 1.2, 1.1, []], ['sport', 'track', 285.1, -73.9, 1.6, .3, ['battery']], ['sport', 'night', -1866.4, 909.1, .4, 2.4, ['plugs', 'chain']],
  ['quad', 'farm', 1096.5, -4284.2, .6, 1.8, []], ['quad', 'beach', 212.4, -376.2, 1.2, 0, ['battery']], ['quad', 'hunter', -398.6, 1584.2, 2.1, .9, ['plugs']],
];
// how many there were in each version: a save from before gets only the ones it has not had
export const WILD = [0, 18, 21, 27];
// what somebody left standing out in the weather. base: a sound machine of that model
export const strays = (base, had = 0) => LEFT.map(([m, b, x, z, yaw, fuel, bad, o], i) => { const r = base(m), n = BUILDS[m][b][0]; for (const k in r.cond) r.cond[k] = +(bad.includes(k) ? .05 + .14 * H(i, k.length) : .42 + .46 * H(i + k.length, k.charCodeAt(0) + k.charCodeAt(1))).toFixed(2); return { ...r, cfg: { model: m, ...BUILDS[m][b][1], ...o }, fuel, pos: [x, z, yaw], w: i + 1, n: m === 'alpx' ? (b === 'factory' ? 'Track Alp X' : `Alp X ${n.toLowerCase()}`) : m === 'sport' ? `Poyraz ${n.toLowerCase()}` : m === 'quad' ? `Katır ${n.toLowerCase()}` : n }; }).slice(WILD[had]);
// jerrycans standing by some of them: x, height, z, litres
export const CANS = [[279.2, -15.74, -64.8, 1.4], [16.6, 24.09, -558.8, 0], [-133.8, -7.17, 220.6, 3], [402.6, -17.19, 31.6, 2.2], [-410.6, 58.95, 1591, 6], [-1869.8, 104.78, 907.9, 1], [217.3, -18.95, -373.6, 0], [1567.5, -12.41, -2653.2, 4], [1867.9, 65.24, -3440.6, 2], [1103, 13.28, -4287.1, 5], [2725.8, 63.87, -3963.4, 0]].map(([x, y, z, l], i) => ({ k: 'jerry', l, x, y, z, a: i * 1.7, w: 1 }));
// dry sand a few steps from the water, all along the town beach: x, z, height; a place each for more people than will ever land at once
export const SHORE = [[297, -83, -18.35], [309, -83, -18.63], [321, -74, -18.22], [288, -86, -18.69], [333, -74, -18.77], [315, -77, -18.19], [342, -71, -18.68], [327, -74, -18.59], [351, -71, -18.81], [261, -86, -17.89], [252, -92, -17.92], [246, -98, -18.46], [240, -104, -18.42], [234, -110, -18.17], [231, -116, -18.46], [228, -119, -18.32], [225, -122, -17.93], [222, -128, -18.14], [357, -65, -18.73], [363, -59, -18.73], [282, -86, -18.48]];
