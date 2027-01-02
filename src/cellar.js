// The floors below the front door. Some buildings have a cellar: most hotels, schools, clinics and blocks of flats, about one house in four, and nobody knows before looking.
// Where a building stands in a slope, whatever lies below the door on the low side is there too, one floor for every storey that shows.
// How such a floor is divided, what its rooms are for, and how dark it is. Nothing here draws anything.
import { areaOf, dim } from './floors.js';
import { storey } from './plots.js';
const { floor, max, min } = Math, FH = 3.05;
const ODDS = { House: .25, Villa: .38, hotel: .9, school: .85, clinic: .85, vet: .4, police: .75, gendarme: .75, army: .7, fire: .5, office: .6, coast: .4, market: .5, furniture: .4, food: .35, bar: .4, cafe: .3 };
// g: the building, n: its name, drop: how far the land falls below the floor behind the door, k: 0..1, the same for this place every time
export function depth(g, n, drop, k) { if (!g.stair) return 0; const low = min(3, max(0, floor((drop - .5) / FH))), p = ODDS[g.k === 'home' ? n : g.k] ?? (g.k === 'home' ? .62 : .25); return max(low, k < p ? 1 : 0); }
// what the rooms down there are for, the most wanted first. Small ones and big ones
const ROOMS = {
  home: [['boiler', 'jars', 'coal', 'laundry'], ['cellar', 'hobby', 'jars']], flats: [['boiler', 'coal', 'lock', 'lock', 'laundry'], ['parking', 'shelter', 'lock', 'bikes', 'lock']],
  hotel: [['boiler', 'linen', 'store', 'jars'], ['parking', 'laundry', 'stock', 'cellar']], school: [['boiler', 'coal', 'store'], ['shelter', 'cellar', 'archive', 'bikes']], clinic: [['boiler', 'store', 'linen'], ['shelter', 'laundry', 'archive', 'cellar']],
  guard: [['boiler', 'cell', 'store'], ['shelter', 'archive', 'parking', 'cellar']], shop: [['boiler', 'store', 'coal'], ['stock', 'cellar', 'stock']]
}, SET = { police: 'guard', gendarme: 'guard', army: 'guard', fire: 'guard', coast: 'guard', office: 'clinic', vet: 'clinic' };
// one floor below ground, lv: -1 the first, r: dice. Only the lowest is a cellar; what lies between it and the door is used like the floors above
export function below(g, lv, r) {
  const q = { ...g, fresh: 1, homes: 0, bays: g.bays }; if (lv > -g.lo) return storey(g.fresh ? q : { ...q, shop: g.shop }, 1, r);
  // the rooms of a store round the stairs, and then what each is for
  const home = g.k === 'home', f = storey({ ...q, flats: false, levels: false, shop: g.rects[0], k: 'cellar', over: 'goods' }, 1, r), [S, B] = ROOMS[home ? g.flats ? 'flats' : 'home' : SET[g.k] || (ROOMS[g.k] ? g.k : 'shop')].map(L => [...L]);
  const list = f.rooms.filter(q => !/^(hall|way|land)$/.test(q.t)).sort((a, b) => areaOf(b) - areaOf(a)); let big = 0, small = 0;
  for (const q of list) { const A = areaOf(q), n = min(dim(q, 'u'), dim(q, 'v')); q.g = 0; let t; if (A > 13 && n > 2.6) { for (let i = 0; i < B.length; i++) { t = B[(big + i) % B.length]; if (t !== 'parking' || A > 30 && n > 4.4 && !big) { big += i + 1; break; } t = 'cellar'; } } else t = A < 2.6 || n < 1.3 ? 'store' : S[small++ % S.length]; q.t = t; }
  // the boiler stands in some room, whatever their sizes
  if (!list.some(q => q.t === 'boiler') && list.length > 1) { const q = list.filter(q => min(dim(q, 'u'), dim(q, 'v')) > 1.7).pop(); if (q) q.t = 'boiler'; }
  for (const q of f.rooms) if (/^(hall|way|land)$/.test(q.t)) q.t = 'under'; return f;
}
// how dark it is down there: 1 with no window at all
export const gloom = (windows, size) => max(.25, 1 - windows * 14 / max(40, size));
