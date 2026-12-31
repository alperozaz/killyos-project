// What can be cooked, and what a cooked meal is once it is in the bag. Pure data: sim.js and kitchen.js build on it.
// use: what goes in. w: cups of water. by: pan or pot. cut: something has to be cut up first. t: seconds. p: how many meals come out. e: what one of them does for him. drink: from a glass. own: it can be heated in its own can
const { floor, max } = Math;
export const DISH = {
  sucukb: { n: 'Fried sucuk in bread', do: 'Frying sucuk', use: { sucuk: 1, bread: 1 }, by: 'pan', cut: 1, t: 8, e: { hunger: -.56, thirst: .05, sad: -.16, stress: -.05 }, look: ['roll', '#8a2420'] },
  sucuk: { n: 'Fried sucuk', do: 'Frying sucuk', use: { sucuk: 1 }, by: 'pan', cut: 1, t: 6, e: { hunger: -.36, thirst: .05, sad: -.12 }, look: ['tub', '#7a4a2a', '#8a2420'] },
  toast: { n: 'Cheese toast', do: 'Toasting bread', use: { cheese: 1, bread: 1 }, by: 'pan', t: 6, e: { hunger: -.42, sad: -.09 }, look: ['roll', '#efc84a'] },
  fish: { n: 'Fish in bread', do: 'Frying fish', use: { tuna: 1, bread: 1 }, by: 'pan', t: 7, e: { hunger: -.50, sad: -.10 }, look: ['roll', '#b98a6a'] },
  chips: { n: 'Fried potatoes', do: 'Frying potatoes', use: { potato: 2, frying: 1 }, by: 'pan', cut: 1, t: 10, e: { hunger: -.46, thirst: .04, sad: -.14 }, look: ['tub', '#d8a838', '#efc860'] },
  pastat: { n: 'Pasta with tomatoes', do: 'Boiling pasta', use: { pasta: 1, tomato: 1 }, w: 2, by: 'pot', cut: 1, t: 10, p: 2, e: { hunger: -.44, thirst: -.05, sad: -.13 }, look: ['tub', '#d87a3a', '#c23020'] },
  pasta: { n: 'Boiled pasta', do: 'Boiling pasta', use: { pasta: 1 }, w: 2, by: 'pot', t: 9, p: 2, e: { hunger: -.34, sad: -.03 }, look: ['tub', '#e3c26a', '#efd68a'] },
  rice: { n: 'Boiled rice', do: 'Boiling rice', use: { rice: 1 }, w: 2, by: 'pot', t: 9, p: 2, e: { hunger: -.34, sad: -.03 }, look: ['tub', '#ece6d2', '#f6f2e4'] },
  pilav: { n: 'Rice with chickpeas', do: 'Cooking rice', use: { rice: 1, chick: 1 }, w: 2, by: 'pot', t: 10, p: 2, e: { hunger: -.50, sad: -.11 }, back: 'tin', look: ['tub', '#ece2c2', '#c9a25a'] },
  lentil: { n: 'Lentil soup', do: 'Cooking lentil soup', use: { lentil: 1, onion: 1 }, w: 3, by: 'pot', cut: 1, t: 11, p: 2, e: { hunger: -.44, thirst: -.16, sad: -.14, stress: -.03 }, look: ['tub', '#c9762a', '#d88a3a'] },
  stew: { n: 'Potato stew', do: 'Cooking a stew', use: { potato: 2, onion: 1, tomato: 1 }, w: 2, by: 'pot', cut: 1, t: 12, p: 2, e: { hunger: -.50, thirst: -.10, sad: -.15, stress: -.03 }, look: ['tub', '#a8442a', '#d8b058'] },
  beanst: { n: 'Beans in tomato', do: 'Cooking beans', use: { beans: 1, onion: 1, tomato: 1 }, w: 1, by: 'pot', cut: 1, t: 10, p: 2, e: { hunger: -.42, thirst: -.05, sad: -.12 }, back: 'tin', look: ['tub', '#a8381e', '#e4d8b8'] },
  beans: { n: 'Hot beans', do: 'Heating beans', use: { beans: 1 }, by: 'pot', own: 1, t: 5, e: { hunger: -.44, sad: -.08 }, back: 'tin', look: ['tub', '#9c4a24', '#c98a4a'] },
  potato: { n: 'Boiled potatoes', do: 'Boiling potatoes', use: { potato: 2 }, w: 2, by: 'pot', t: 9, e: { hunger: -.42, sad: -.04 }, look: ['tub', '#d8c07a', '#e8d698'] },
  soup: { n: 'Hot soup', do: 'Heating soup', use: { soup: 1 }, w: 1, by: 'pot', t: 5, e: { hunger: -.22, thirst: -.14, sad: -.08 }, look: ['tub', '#d86a2a', '#e8a05a'] },
  coffee: { n: 'Hot coffee', do: 'Making coffee', use: { coffee: 1 }, w: 1, by: 'pot', own: 1, t: 4, e: { thirst: -.18, tired: -.30, stress: -.02, sad: -.08 }, back: 'tin', drink: 1, look: ['cup', '#2c1a10'] },
  tea: { n: 'Tea', do: 'Brewing tea', use: { tea: 1 }, w: 3, by: 'pot', t: 6, p: 3, e: { thirst: -.24, tired: -.10, stress: -.10, sad: -.09 }, drink: 1, look: ['cup', '#8a2a12'] },
};
// what is new in the kitchen, with its kind and what it weighs
export const LARDER = {
  rice: ['Rice', 'food', .5], lentil: ['Red lentils', 'food', .5], onion: ['Onion', 'food', .14], frying: ['Frying oil', 'food', .5], tea: ['Tea leaves', 'food', .1],
  pot: ['Cooking pot', 'tool', .9], lighter: ['Lighter', 'tool', .02], soap: ['Bar of soap', 'tool', .1], funnel: ['Funnel', 'tool', .06], hose: ['Length of hose', 'tool', .35],
};
// where they are to be found, on top of what was there before: [what, how likely, up to how many]
export const LARDERS = {
  h_kit: [['pot', .55], ['lighter', .34], ['rice', .30], ['lentil', .24], ['onion', .28, 3], ['frying', .30], ['tea', .42, 2], ['soap', .18], ['sponge', .20], ['funnel', .10]], h_ktable: [['tea', .10], ['lighter', .12], ['onion', .10, 2]], h_low: [['lighter', .22]], h_night: [['lighter', .10]], h_bath: [['soap', .50]], h_basin: [['soap', .40]],
  h_shelf: [['funnel', .14], ['hose', .16], ['pail', .16]], h_bench: [['funnel', .22], ['hose', .20], ['lighter', .14]],
  kitchen: [['pot', .50], ['lighter', .28], ['frying', .34], ['onion', .28, 3], ['tea', .28, 2]], pantry: [['rice', .34, 2], ['lentil', .30, 2], ['onion', .34, 4], ['frying', .34, 2], ['tea', .28, 2], ['pot', .22]], plates: [['pot', .34], ['tea', .16]], steel: [['pot', .30], ['onion', .18, 3], ['frying', .20]], cups: [['tea', .55, 3], ['pot', .14]],
  grain: [['rice', .50, 3], ['lentil', .46, 3], ['tea', .40, 3]], tins: [['frying', .34, 2]], fruit: [['onion', .50, 5]], clean: [['soap', .60, 4], ['sponge', .50, 2], ['pail', .24]], beauty: [['soap', .60, 4]], sinks: [['soap', .30], ['pail', .14]], snack: [['lighter', .22, 2]],
  bar: [['lighter', .20]], liquor: [['lighter', .40, 3]], booth: [['lighter', .20]], tools: [['funnel', .24], ['hose', .28]], fluids: [['funnel', .46], ['hose', .30]], drumside: [['hose', .45], ['funnel', .40], ['pail', .26]], nails: [['pail', .14]], hoses: [['hose', .55], ['pail', .30]], camp: [['pot', .30], ['lighter', .34]], bric: [['pot', .16], ['lighter', .12]], lockers: [['soap', .14], ['lighter', .10]], b_food: [['pot', .5], ['lighter', .4], ['tea', .5, 3], ['rice', .4, 2]], b_stuff: [['hose', .3], ['pail', .3]],
};
const HALF = t => floor(t * 2);
let hour = () => 0; export const clocked = f => { hour = f; };
// meal.<dish>.<when it was cooked>.<how well, 0 to 9>[.<when it was warmed up again>], in half hours
export const plate = (d, q, at = hour()) => `meal.${d}.${HALF(at)}.${max(0, Math.min(9, floor(q * 10)))}`;
export const rewarm = k => { const [m, d, at, q] = k.split('.'); return [m, d, at, q, HALF(hour())].join('.'); };
export function eaten(k) {
  if (!k.startsWith('meal.')) return null; const [, d, at, q, w] = k.split('.'), D = DISH[d]; if (!D) return null; const now = hour(), age = max(0, now - at / 2), warm = max(0, now - (w === undefined ? at : w) / 2); return { d, D, q: (+q || 0) / 9, age, st: age > 60 ? 'rotten' : age > 36 ? 'stale' : warm < 2 ? 'hot' : warm < 4 ? 'warm' : 'cold' };
}
export const STATE = { hot: 'Straight off the fire. It warms him, too', warm: 'Still warm', cold: 'Cold by now. A fire warms it up again', stale: 'It smells. He can still get it down', rotten: 'Gone off. It would make him ill' };
export const mealName = k => { const m = eaten(k); return m ? `${m.D.n}${m.st === 'cold' ? '' : ', ' + (m.st === 'rotten' ? 'gone off' : m.st)}` : 'Leftovers'; };
const GOOD = { hot: 1.12, warm: 1.04, cold: .9, stale: .62, rotten: .4 };
// what it does for him, as main.js wants it: [move, needs]
export function mealFood(k) { const m = eaten(k); if (!m) return null; const g = (.72 + .5 * m.q) * GOOD[m.st], e = {}; for (const n in m.D.e) { const v = m.D.e[n]; if (/sad|stress/.test(n) && /stale|rotten/.test(m.st)) continue; e[n] = +(v < 0 ? v * g * (/sad/.test(n) && m.st === 'cold' ? .6 : 1) : v).toFixed(3); } if (m.st === 'stale') e.sad = .05; if (m.st === 'rotten') { e.sad = .12; e.pain = .16; e.tired = .12; } return [m.D.drink ? 'drink' : 'eat', e, { chill: m.st === 'hot' ? .25 : m.st === 'warm' ? .12 : 0, ill: m.st === 'rotten' ? 1 : 0 }]; }
