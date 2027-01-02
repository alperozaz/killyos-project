// Everything you can bolt on or spray on a motorcycle. Data only.
export const PAINTS = { 'Alpine silver': '#c3c7cb', 'Dried blood': '#7d1a14', 'Primer black': '#1d1c1c', 'Bone': '#cbbd9a', 'Bottle green': '#1f3b2a', 'Petrol blue': '#1d4a5e', 'School bus': '#c98a1b', 'Raw steel': '#8c8f90', 'Signal red': '#b3211a', 'Burnt orange': '#b5501a', 'Olive drab': '#4d5130', 'Desert sand': '#b59a6a', 'Midnight': '#1a2340', 'Plum': '#4a1f3e', 'Acid lime': '#9ab81e', 'White': '#e2dfd6' };
export const METALS = { Chrome: ['#b9bcc0', .72], Blackout: ['#232427', .10], Brass: ['#b58a3c', .38], Copper: ['#a8623c', .38], Raw: ['#7b7872', .10] };
export const RIMS = { Chrome: '#b9bcc0', Black: '#1d1d20', Gold: '#b08632', Red: '#a3231c', White: '#dcd8cc' };
export const HIDES = { Black: '#232224', Oxblood: '#4a1a16', Tan: '#8a5a32', Brown: '#3d2415', Cream: '#c9bb98' };
// option -> [menu title, choices]. `only` limits a choice to one machine.
const O = {
  stance: ['Stance', { stock: 'Stock', raked: 'Raked', chopper: 'Chopped long' }, 'vtwin'],
  tank: ['Tank', { alp: ['Alp X shrouds', 'alpx'], blade: ['Poyraz blades', 'sport'], teardrop: 'Teardrop', peanut: 'Peanut', cafe: 'Café slab', coffin: 'Coffin', jerry: 'Jerrycan' }],
  seat: ['Seat', { split: ['Split sport', 'sport'], enduro: 'Long enduro', solo: 'Sprung solo', bench: 'Tuck and roll', cafe: 'Café hump', king: 'King and queen' }],
  bars: ['Handlebars', { moto: 'Enduro', street: 'Street flat', roadster: 'Roadster', drag: 'Drag bar', clip: 'Clip-ons', ape: 'Ape hangers', zbar: 'Z-bars' }],
  mirrors: ['Mirrors', { none: 'None', sport: 'Sport', round: 'Round', barend: 'Bar-end' }],
  forks: ['Forks', { bare: 'Long travel', gaiter: 'Gaiters', usd: 'Upside-down', springer: 'Springer' }],
  lamp: ['Headlight', { stack: ['Stacked LED', 'sport'], ring: 'LED ring', round: 'Classic round', small: 'Bates', twin: 'Twin', square: 'Square', plate: 'Race plate' }],
  fairing: ['Fairing', { none: 'None', fly: 'Flyscreen', bikini: 'Bikini', batwing: 'Batwing', shield: 'Tall screen' }],
  wheels: ['Wheels', { spoke: 'Wire spokes', vee: 'Split five-spoke', mag: 'Five-spoke mag', star: 'Three-spoke', wagon: 'Wagon spokes', solid: 'Solid disc' }],
  tyres: ['Tyres', { road: 'Road', sport: 'Sport', knobby: 'Knobbly', whitewall: 'Whitewall', fat: 'Fat' }],
  fenders: ['Fenders', { alp: ['Alp X', 'alpx'], sharp: ['Sharp tail', 'sport'], full: 'Full', bobbed: 'Bobbed', mx: 'High motocross', none: 'None' }],
  exhaust: ['Exhaust', { can: ['Factory can', 'alpx'], high: ['High pipe', 'alpx'], stub: ['Stubby', 'alpx'], belly: ['Under the belly', 'sport'], slip: ['Race can', 'sport'], open: ['Open pipe', 'sport'], shotgun: ['Shotgun duals', 'vtwin'], fishtail: ['Fishtails', 'vtwin'], dragpipe: ['Drag pipes', 'vtwin'], wrapped: ['Wrapped shorty', 'vtwin'], scrambler: ['High scrambler', 'vtwin'] }],
  covers: ['Rocker covers', { pan: 'Panhead', knuckle: 'Knucklehead', shovel: 'Shovelhead' }, 'vtwin'],
  air: ['Air cleaner', { round: 'Round', teardrop: 'Teardrop', stack: 'Open stack', filter: 'Cone filter' }, 'vtwin'],
  pegs: ['Footpegs', { mid: 'Mid', forward: 'Forward', rear: 'Rearsets' }],
  luggage: ['Luggage', { none: 'None', leather: 'Saddlebags', hard: 'Hard cases', top: 'Top box', scav: 'Scavenger rig' }],
  guard: ['Protection', { none: 'None', bars: 'Crash bars', skid: 'Skid plate', ram: 'Zombie ram', spikes: 'Ram and spikes' }],
};
// the quad takes nothing but bars and mirrors from the others
const Q = {
  tank: ['Side covers', { mule: 'Farm', hawk: 'Sport' }], seat: ['Seat', { long: 'Long bench', solo: 'Short sport' }], bars: ['Handlebars', { moto: 'Wide', street: 'Flat', roadster: 'Swept back', ape: 'Ape hangers' }], mirrors: O.mirrors,
  lamp: ['Headlights', { pair: 'Two in the nose', pod: 'One on the bars', bar: 'Nose and light bar' }], fairing: ['Screen', { none: 'None', screen: 'Windscreen' }], wheels: ['Wheels', { steel: 'Pressed steel', five: 'Five-spoke alloy', bead: 'Beadlock' }], tyres: ['Tyres', { trail: 'Trail', mud: 'Deep mud', street: 'Street' }],
  fenders: ['Mudguards', { wide: 'Wide', cut: 'Cut short', none: 'None' }], exhaust: ['Exhaust', { mule: 'Quiet can', race: 'Race can', stack: 'Upright stack' }], luggage: ['Luggage', { none: 'None', racks: 'Racks', box: 'Racks and box', scav: 'Scavenger rig' }], guard: ['Protection', { none: 'None', tube: 'Front bumper', bull: 'Bull bar', ram: 'Ram and spikes' }],
};
export const LIVERY = { plain: 'Plain', stripes: 'Racing stripes', twotone: 'Two-tone', scallop: 'Scallops', flames: 'Flames', pin: 'Pinstripes', number: 'Number 13', checker: 'Checkers', bolt: 'Lightning', shark: 'Shark mouth', camo: 'Camouflage' };
export const FINISH = { gloss: 'Gloss', satin: 'Satin', flake: 'Metal flake', patina: 'Rust patina' };
export const optionsFor = m => m === 'quad' ? Object.entries(Q).map(([k, [t, c]]) => [k, t, Object.entries(c)]) : Object.entries(O).filter(([, o]) => !o[2] || o[2] === m).map(([k, [t, c]]) => [k, t, Object.entries(c).filter(([, v]) => !Array.isArray(v) || v[1] === m).map(([i, v]) => [i, Array.isArray(v) ? v[0] : v])]);
export const nameOf = (k, v) => { const c = O[k]?.[1][v] ?? Q[k]?.[1][v] ?? LIVERY[v] ?? FINISH[v] ?? v; return Array.isArray(c) ? c[0] : c; };
export const titleOf = k => O[k]?.[0] ?? { paint: 'Paint', trim: 'Trim colour', livery: 'Tank art', finish: 'Finish', frameCol: 'Frame colour', metal: 'Brightwork', rims: 'Rims', hide: 'Seat leather', badge: 'Lettering' }[k];
const V = { model: 'vtwin', stance: 'stock', tank: 'teardrop', seat: 'solo', bars: 'roadster', mirrors: 'round', forks: 'gaiter', lamp: 'round', fairing: 'none', wheels: 'spoke', tyres: 'road', fenders: 'bobbed', exhaust: 'shotgun', covers: 'pan', air: 'round', pegs: 'mid', luggage: 'none', guard: 'none', livery: 'scallop', finish: 'gloss', paint: 'Dried blood', trim: 'Bone', frameCol: 'Primer black', metal: 'Chrome', rims: 'Chrome', hide: 'Oxblood', badge: 'KILLYO\'S' };
const A = { ...V, model: 'alpx', tank: 'alp', seat: 'enduro', bars: 'moto', mirrors: 'sport', forks: 'bare', lamp: 'ring', wheels: 'spoke', tyres: 'knobby', fenders: 'alp', exhaust: 'can', livery: 'plain', finish: 'satin', paint: 'Alpine silver', trim: 'Primer black', metal: 'Blackout', rims: 'Black', hide: 'Black', badge: 'Beta' };
const P = { ...A, model: 'sport', tank: 'blade', seat: 'split', bars: 'street', forks: 'usd', lamp: 'stack', wheels: 'vee', tyres: 'sport', fenders: 'sharp', exhaust: 'belly', livery: 'plain', finish: 'gloss', paint: 'Petrol blue', trim: 'Primer black', frameCol: 'Primer black', rims: 'Black', badge: 'POYRAZ' };
const K = { ...A, model: 'quad', tank: 'mule', seat: 'long', bars: 'moto', mirrors: 'none', forks: 'usd', lamp: 'pair', fairing: 'none', wheels: 'steel', tyres: 'trail', fenders: 'wide', exhaust: 'mule', luggage: 'racks', guard: 'tube', livery: 'plain', finish: 'satin', paint: 'Bottle green', trim: 'Bone', frameCol: 'Primer black', rims: 'Black', badge: 'KATIR' };
export const DEFAULTS = { vtwin: V, alpx: A, sport: P, quad: K };
// whole builds: each lists only what differs from stock
export const BUILDS = {
  vtwin: {
    bobber: ['Bobber', {}],
    cafe: ['Café racer', { tank: 'cafe', seat: 'cafe', bars: 'clip', mirrors: 'barend', forks: 'usd', lamp: 'round', fairing: 'bikini', fenders: 'none', exhaust: 'wrapped', air: 'stack', pegs: 'rear', livery: 'stripes', paint: 'Bottle green', trim: 'Bone', rims: 'Black', hide: 'Tan' }],
    chopper: ['Chopper', { stance: 'chopper', tank: 'peanut', seat: 'king', bars: 'ape', mirrors: 'none', forks: 'springer', lamp: 'small', fenders: 'bobbed', exhaust: 'fishtail', covers: 'knuckle', air: 'teardrop', pegs: 'forward', livery: 'flames', paint: 'Midnight', trim: 'School bus', hide: 'Black', tyres: 'whitewall' }],
    scrambler: ['Scrambler', { tank: 'peanut', seat: 'enduro', bars: 'moto', forks: 'gaiter', lamp: 'round', tyres: 'knobby', fenders: 'mx', exhaust: 'scrambler', air: 'filter', guard: 'skid', livery: 'twotone', paint: 'Burnt orange', trim: 'Bone', hide: 'Brown' }],
    tracker: ['Flat tracker', { tank: 'cafe', seat: 'cafe', bars: 'roadster', mirrors: 'none', forks: 'usd', lamp: 'plate', wheels: 'star', tyres: 'fat', fenders: 'none', exhaust: 'dragpipe', air: 'filter', livery: 'number', paint: 'School bus', trim: 'Primer black', metal: 'Blackout', rims: 'Gold', hide: 'Black' }],
    cruiser: ['Cruiser', { stance: 'raked', tyres: 'whitewall', fenders: 'full', seat: 'bench', pegs: 'forward', exhaust: 'fishtail', covers: 'shovel', air: 'teardrop', guard: 'bars', livery: 'pin', paint: 'Plum', trim: 'Bone', hide: 'Cream' }],
    bagger: ['Bagger', { stance: 'raked', tank: 'teardrop', fenders: 'full', fairing: 'batwing', luggage: 'hard', seat: 'king', bars: 'zbar', wheels: 'mag', tyres: 'fat', pegs: 'forward', guard: 'bars', livery: 'twotone', paint: 'Primer black', trim: 'Raw steel', hide: 'Black' }],
    rat: ['Rat bike', { tank: 'coffin', seat: 'solo', bars: 'drag', mirrors: 'none', lamp: 'small', wheels: 'solid', tyres: 'fat', fenders: 'none', exhaust: 'wrapped', covers: 'shovel', air: 'stack', luggage: 'leather', livery: 'plain', finish: 'patina', paint: 'Raw steel', trim: 'Primer black', metal: 'Raw', rims: 'Black', hide: 'Brown', badge: 'RATTY' }],
    waste: ['Wasteland', { tank: 'jerry', seat: 'enduro', bars: 'moto', mirrors: 'none', forks: 'springer', lamp: 'twin', fairing: 'none', wheels: 'wagon', tyres: 'knobby', fenders: 'mx', exhaust: 'dragpipe', air: 'filter', luggage: 'scav', guard: 'spikes', livery: 'shark', finish: 'patina', paint: 'Olive drab', trim: 'Signal red', metal: 'Raw', rims: 'Black', hide: 'Brown', badge: 'NO GODS' }],
  },
  sport: {
    street: ['Street', {}],
    track: ['Track day', { bars: 'clip', mirrors: 'none', fairing: 'bikini', pegs: 'rear', exhaust: 'slip', livery: 'number', paint: 'White', trim: 'Signal red', frameCol: 'Raw steel', rims: 'Gold', badge: 'POYRAZ' }],
    night: ['Night rider', { bars: 'drag', mirrors: 'barend', fairing: 'fly', exhaust: 'slip', livery: 'plain', finish: 'satin', paint: 'Primer black', trim: 'Raw steel', frameCol: 'Signal red', rims: 'Red' }],
    fighter: ['Street fighter', { bars: 'moto', mirrors: 'none', lamp: 'twin', fenders: 'none', exhaust: 'open', livery: 'bolt', paint: 'Acid lime', trim: 'Primer black', rims: 'Black', wheels: 'star' }],
    tourer: ['Sport tourer', { bars: 'roadster', fairing: 'shield', luggage: 'hard', livery: 'twotone', paint: 'Alpine silver', trim: 'Midnight', hide: 'Brown', rims: 'Black' }],
    waste: ['Wasteland', { tyres: 'knobby', bars: 'moto', lamp: 'plate', fenders: 'mx', guard: 'spikes', luggage: 'scav', exhaust: 'open', mirrors: 'none', livery: 'camo', finish: 'patina', paint: 'Desert sand', trim: 'Olive drab', metal: 'Raw', hide: 'Brown' }],
  },
  quad: {
    farm: ['Farm mule', {}],
    race: ['Dirt racer', { tank: 'hawk', seat: 'solo', fenders: 'cut', wheels: 'bead', exhaust: 'race', luggage: 'none', guard: 'tube', livery: 'number', finish: 'gloss', paint: 'Signal red', trim: 'White', rims: 'White' }],
    hunter: ['Hunter', { tyres: 'mud', lamp: 'bar', luggage: 'box', guard: 'bull', livery: 'camo', paint: 'Olive drab', trim: 'Desert sand', hide: 'Brown' }],
    beach: ['Beach patrol', { fairing: 'screen', mirrors: 'sport', wheels: 'five', luggage: 'box', livery: 'twotone', finish: 'gloss', paint: 'White', trim: 'Signal red', badge: 'SAHİL' }],
    street: ['Street quad', { tank: 'hawk', seat: 'solo', bars: 'street', lamp: 'pod', fenders: 'cut', wheels: 'five', tyres: 'street', exhaust: 'race', luggage: 'none', guard: 'none', finish: 'gloss', paint: 'School bus', trim: 'Primer black', rims: 'Gold' }],
    waste: ['Wasteland', { bars: 'ape', fenders: 'cut', wheels: 'bead', tyres: 'mud', exhaust: 'stack', lamp: 'bar', luggage: 'scav', guard: 'ram', livery: 'shark', finish: 'patina', paint: 'Raw steel', trim: 'Signal red', metal: 'Raw', hide: 'Brown', badge: 'NO GODS' }],
  },
  alpx: {
    factory: ['Factory', {}],
    cross: ['Motocross', { lamp: 'plate', fenders: 'mx', bars: 'moto', mirrors: 'none', forks: 'usd', exhaust: 'stub', livery: 'number', paint: 'Signal red', trim: 'White', rims: 'Gold', finish: 'gloss', badge: '' }],
    rally: ['Rally', { fairing: 'shield', lamp: 'twin', luggage: 'top', guard: 'bars', exhaust: 'high', livery: 'stripes', paint: 'White', trim: 'Signal red', rims: 'Gold', finish: 'gloss' }],
    tracker: ['Street tracker', { seat: 'cafe', bars: 'roadster', lamp: 'plate', tyres: 'fat', wheels: 'star', fenders: 'none', exhaust: 'stub', livery: 'number', paint: 'School bus', rims: 'Black', mirrors: 'barend' }],
    retro: ['Retro scrambler', { tank: 'teardrop', seat: 'bench', lamp: 'round', forks: 'gaiter', fenders: 'mx', exhaust: 'high', livery: 'twotone', paint: 'Petrol blue', trim: 'Bone', metal: 'Chrome', rims: 'Chrome', hide: 'Tan', finish: 'gloss', mirrors: 'round' }],
    stealth: ['Stealth', { fairing: 'fly', bars: 'drag', mirrors: 'none', forks: 'usd', paint: 'Primer black', trim: 'Raw steel', livery: 'pin', exhaust: 'stub' }],
    waste: ['Wasteland', { lamp: 'twin', luggage: 'scav', guard: 'spikes', exhaust: 'stub', livery: 'camo', finish: 'patina', paint: 'Olive drab', trim: 'Desert sand', metal: 'Raw', mirrors: 'none', hide: 'Brown' }],
  },
};
const COLOUR = { paint: PAINTS, trim: PAINTS, frameCol: PAINTS, metal: METALS, rims: RIMS, hide: HIDES, livery: LIVERY, finish: FINISH };
export const COLOURS = COLOUR;
// a complete, valid config from anything a save or a menu hands over
export function tidyCfg(c = {}) { const m = DEFAULTS[c?.model] ? c.model : 'vtwin', o = { ...DEFAULTS[m] }; for (const [k, , ch] of optionsFor(m)) if (ch.some(([v]) => v === c[k])) o[k] = c[k]; for (const k in COLOUR) if (COLOUR[k][c[k]] !== undefined) o[k] = c[k]; if (typeof c.badge === 'string') o.badge = c.badge === 'DEAD IDLE' ? V.badge : c.badge.slice(0, 10); return o; }
export const randomBuild = m => { const o = { model: m }, p = a => a[Math.random() * a.length | 0]; for (const [k, , ch] of optionsFor(m)) o[k] = p(ch)[0]; for (const k in COLOUR) o[k] = p(Object.keys(COLOUR[k])); if (Math.random() < .5) o.luggage = 'none'; if (Math.random() < .6) o.fairing = 'none'; if (Math.random() < .5) o.guard = 'none'; return { ...DEFAULTS[m], ...o }; };
