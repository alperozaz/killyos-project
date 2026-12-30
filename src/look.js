// What the hero can look like. Pure data: the hero builder and the menus both read it.
export const CLOTH = { Black: '#201f23', Charcoal: '#3b3b42', Slate: '#5d6672', Stone: '#8f8a7d', Bone: '#cdc2a6', White: '#e2ddd0', Umber: '#5d4e47', Tan: '#a98557', Cognac: '#7e4726', Copper: '#9a6040', Oxblood: '#611c1e', Red: '#a6261e', Rust: '#a64d20', Mustard: '#c89726', Forest: '#1b3d35', Olive: '#515533', Green: '#23805a', Teal: '#215a66', Navy: '#222e4b', Indigo: '#3b5275', Faded: '#7491b0', 'Hi-vis': '#c6dd22' };
export const SKIN = { Porcelain: '#e6b898', Fair: '#d9a380', Warm: '#cd9c83', Olive: '#c79068', Tanned: '#b27a50', Brown: '#8a5636', Deep: '#5c3826' };
// skin tones that never appear in the menus
export const FLESH = { ...SKIN, Ash: '#9a9f8c', Moss: '#8b9574', Clay: '#a08a74', Lilac: '#93889a', Umbral: '#5f5a4c' };
export const HAIRC = { Black: '#17130f', 'Dark brown': '#2c1d13', Brown: '#51341f', Auburn: '#6b2c17', Dirty: '#80623a', Blond: '#b89250', Grey: '#77736c', White: '#cfcac0' };
export const EYES = { Brown: '#5a3216', 'Light brown': '#80542a', Hazel: '#77602a', Green: '#4c7a4c', Blue: '#4d84a8', Grey: '#7f8f96' };
export const LOOK = {
  body: { m: 'Male', f: 'Female' },
  build: { lean: 'Lean', solid: 'Solid', heavy: 'Heavy' },
  face: { long: 'Long', square: 'Square jaw', oval: 'Oval', lean: 'Lean', broad: 'Broad', heart: 'Heart', round: 'Round' },
  nose: { straight: 'Straight', long: 'Long', roman: 'Roman', broad: 'Broad', small: 'Small' },
  brows: { natural: 'Natural', heavy: 'Heavy', arched: 'Arched', thin: 'Thin' },
  hair: { curls: 'Curls', tied: 'Small tail', slick: 'Slicked back', quiff: 'Quiff', crop: 'Short', messy: 'Messy', curtains: 'Curtains', pixie: 'Pixie', bob: 'Bob', fringe: 'Long, fringe', long: 'Long', waves: 'Waves', pony: 'High ponytail', braid: 'Plait', bun: 'Top knot', buns: 'Two buns', shave: 'Side shave', locs: 'Locs', mohawk: 'Mohawk', buzz: 'Buzz cut', bald: 'Bald' },
  beard: { none: 'Clean', stubble: 'Stubble', moustache: 'Big moustache', pencil: 'Trim moustache', handlebar: 'Handlebar', goatee: 'Goatee', full: 'Full beard' },
  makeup: { none: 'None', liner: 'Eyeliner', lips: 'Lipstick', both: 'Both', smoky: 'Smoky', paint: 'War paint' },
  ears: { none: 'None', studs: 'Studs', hoops: 'Hoops' },
  mark: { none: 'None', scar: 'Scar', bruise: 'Black eye', plaster: 'Plaster', tattoo: 'Neck tattoo' },
  hat: { none: 'None', cap: 'Baseball cap', angry: 'Angry-face cap', capback: 'Cap, backwards', beanie: 'Beanie', wrap: 'Head wrap', brim: 'Wide brim', beret: 'Beret', helm: 'Combat helmet', riot: 'Riot helmet' },
  eyewear: { none: 'None', aviator: 'Aviators', square: 'Square shades', round: 'Round shades', goggles: 'Goggles' },
  mask: { none: 'None', bandit: 'Bandana', gaiter: 'Neck gaiter', respirator: 'Respirator' },
  helmet: { none: 'None', modular: 'Street fighter', full: 'Retro full-face', mx: 'Motocross', open: 'Open face', half: 'Half shell' },
  top: { none: 'No jacket', biker: 'Biker leather', crop: 'Cropped leather', racer: 'Café racer', bomber: 'Bomber', coat: 'Long leather', fleece: 'Fleece', parka: 'Hooded jacket', hoodie: 'Hoodie', trucker: 'Denim jacket', cut: 'Denim cut', flannel: 'Flannel' },
  vest: { none: 'None', police: 'Police vest', gend: 'Gendarmerie vest', plate: 'Plate carrier', hunter: 'Hunting vest' },
  hood: { down: 'Hood down', up: 'Hood up' },
  patch: { none: 'None', skull: 'Skull', piston: 'Pistons', thirteen: 'Thirteen', wings: 'Wings', rocker: 'Club rocker' },
  shirt: { tee: 'T-shirt', band: 'Band tee', henley: 'Henley', stripe: 'Striped', tank: 'Tank top', short: 'Cropped tee', roll: 'Roll neck', gown: 'Hospital gown', none: 'No shirt' },
  legs: { jeans: 'Jeans', ripped: 'Ripped jeans', work: 'Work trousers', cargo: 'Cargos', leather: 'Leathers', high: 'High-waisted', leggings: 'Leggings', shorts: 'Shorts, tights', none: 'No trousers' },
  shoes: { engineer: 'Engineer boots', hiker: 'Hikers', combat: 'Combat boots', hightop: 'High-tops', mxboot: 'Motocross boots', none: 'Barefoot' },
  gloves: { none: 'None', fingerless: 'Fingerless', leather: 'Leather', moto: 'Armoured', wraps: 'Hand wraps' },
  pack: { none: 'None', backpack: 'Backpack', roll: 'Bedroll', sling: 'Sling bag', sack: 'Makeshift bag', sewn: 'Stitched bag', school: 'School bag', duffel: 'Duffel bag', hike: 'Hiking pack' },
  gear: { none: 'None', watch: 'Watch', tyre: 'Tyre pauldron', knees: 'Knee pads', belt: 'Tool belt', all: 'The lot' },
};
export const COLOURS = { hairCol: 'hair', topCol: 'top', shirtCol: 'shirt', legsCol: 'legs', shoesCol: 'shoes', hatCol: 'hat', glovesCol: 'gloves', packCol: 'pack', helmetCol: 'helmet' };
const base = { body: 'm', build: 'solid', face: 'square', nose: 'straight', brows: 'natural', makeup: 'none', ears: 'none', skin: 'Olive', eyes: 'Brown', hair: 'slick', hairCol: 'Dark brown', beard: 'stubble', mark: 'none', hat: 'none', hatCol: 'Black', eyewear: 'none', mask: 'none', helmet: 'none', helmetCol: 'Black', top: 'biker', topCol: 'Black', hood: 'down', patch: 'none', shirt: 'tee', shirtCol: 'White', legs: 'jeans', legsCol: 'Indigo', shoes: 'engineer', shoesCol: 'Black', gloves: 'none', glovesCol: 'Black', pack: 'none', packCol: 'Tan', vest: 'none', gear: 'none' };
// `you` is the owner of the Alp X: shop clothes and street riding kit
export const PRESETS = {
  you: ['You', { ...base, build: 'lean', face: 'long', nose: 'long', brows: 'heavy', skin: 'Warm', eyes: 'Light brown', hair: 'curls', hairCol: 'Black', beard: 'moustache', hat: 'angry', hatCol: 'Mustard', top: 'fleece', topCol: 'Forest', shirt: 'tee', shirtCol: 'White', legs: 'work', legsCol: 'Umber', shoes: 'hiker', shoesCol: 'Tan', gear: 'watch', helmet: 'modular', helmetCol: 'Copper' }],
  youride: ['You, riding', { ...base, build: 'lean', face: 'long', nose: 'long', brows: 'heavy', skin: 'Warm', eyes: 'Light brown', hair: 'curls', hairCol: 'Black', beard: 'moustache', eyewear: 'square', top: 'parka', topCol: 'Black', shirt: 'tee', shirtCol: 'White', legs: 'work', legsCol: 'Umber', shoes: 'hightop', shoesCol: 'Green', gloves: 'moto', glovesCol: 'Hi-vis', pack: 'backpack', packCol: 'Tan', gear: 'watch', helmet: 'modular', helmetCol: 'Copper' }],
  rider: ['Rider', { ...base, body: 'f', build: 'lean', face: 'heart', skin: 'Fair', eyes: 'Green', brows: 'arched', hair: 'waves', hairCol: 'Auburn', beard: 'none', makeup: 'liner', ears: 'hoops', top: 'crop', topCol: 'Black', shirt: 'tank', shirtCol: 'White', legs: 'high', legsCol: 'Indigo', shoes: 'engineer', gloves: 'fingerless', helmet: 'open', helmetCol: 'Oxblood' }],
  wrench: ['Wrench', { ...base, body: 'f', face: 'round', skin: 'Brown', eyes: 'Brown', nose: 'broad', brows: 'natural', hair: 'locs', hairCol: 'Black', beard: 'none', ears: 'studs', hat: 'wrap', hatCol: 'Red', top: 'none', shirt: 'tank', shirtCol: 'Bone', legs: 'cargo', legsCol: 'Olive', shoes: 'combat', gloves: 'wraps', gear: 'belt', helmet: 'half', helmetCol: 'Mustard' }],
  punk: ['Punk', { ...base, body: 'f', build: 'lean', face: 'lean', skin: 'Porcelain', eyes: 'Blue', nose: 'small', brows: 'thin', hair: 'shave', hairCol: 'Blond', beard: 'none', makeup: 'smoky', ears: 'studs', top: 'cut', topCol: 'Charcoal', patch: 'skull', shirt: 'band', shirtCol: 'Black', legs: 'shorts', legsCol: 'Faded', shoes: 'combat', gloves: 'fingerless', helmet: 'mx', helmetCol: 'Bone' }],
  scout: ['Scout', { ...base, body: 'f', face: 'oval', skin: 'Olive', eyes: 'Hazel', brows: 'natural', hair: 'braid', hairCol: 'Dark brown', beard: 'none', hat: 'beanie', hatCol: 'Mustard', top: 'parka', topCol: 'Olive', shirt: 'henley', shirtCol: 'Bone', legs: 'work', legsCol: 'Tan', shoes: 'hiker', shoesCol: 'Cognac', gloves: 'leather', glovesCol: 'Tan', pack: 'backpack', packCol: 'Umber', helmet: 'modular', helmetCol: 'Olive' }],
  drifter: ['Drifter', { ...base, eyes: 'Blue', patch: 'skull', gloves: 'fingerless', helmet: 'open', mark: 'scar' }],
  noir: ['Noir', { ...base, face: 'lean', skin: 'Fair', eyes: 'Grey', hair: 'slick', hairCol: 'Black', top: 'coat', topCol: 'Black', shirt: 'henley', shirtCol: 'Bone', legs: 'jeans', legsCol: 'Charcoal', gloves: 'leather', helmet: 'full' }],
  outlaw: ['Outlaw', { ...base, build: 'heavy', face: 'broad', skin: 'Tanned', hair: 'long', hairCol: 'Brown', beard: 'full', hat: 'wrap', hatCol: 'Red', eyewear: 'round', top: 'cut', topCol: 'Indigo', patch: 'rocker', shirt: 'tank', shirtCol: 'Black', legs: 'jeans', legsCol: 'Charcoal', gloves: 'fingerless', gear: 'belt', helmet: 'half' }],
  greaser: ['Greaser', { ...base, build: 'lean', skin: 'Porcelain', eyes: 'Green', hair: 'quiff', hairCol: 'Black', beard: 'none', top: 'racer', topCol: 'Oxblood', patch: 'thirteen', shirt: 'tee', legs: 'jeans', legsCol: 'Navy', shoes: 'hightop', shoesCol: 'Black', helmet: 'open', helmetCol: 'Bone' }],
  road: ['Road warrior', { ...base, face: 'square', skin: 'Tanned', hair: 'mohawk', hairCol: 'Auburn', beard: 'goatee', eyewear: 'goggles', mask: 'bandit', top: 'biker', topCol: 'Cognac', patch: 'wings', shirt: 'tank', shirtCol: 'Charcoal', legs: 'leather', legsCol: 'Black', shoes: 'mxboot', gloves: 'moto', glovesCol: 'Oxblood', pack: 'roll', packCol: 'Olive', gear: 'all', helmet: 'mx', helmetCol: 'Olive' }],
  mechanic: ['Mechanic', { ...base, build: 'heavy', face: 'broad', skin: 'Brown', hair: 'buzz', hairCol: 'Black', beard: 'handlebar', hat: 'capback', hatCol: 'Navy', top: 'flannel', topCol: 'Red', shirt: 'henley', shirtCol: 'Stone', legs: 'cargo', legsCol: 'Olive', shoes: 'combat', gloves: 'wraps', gear: 'belt', helmet: 'open', helmetCol: 'Mustard' }],
};
export const FRESH_LOOK = PRESETS.you[1];
const tables = { ...LOOK, skin: SKIN, eyes: EYES, ...Object.fromEntries(Object.keys(COLOURS).map(k => [k, k === 'hairCol' ? HAIRC : CLOTH])) };
// a complete, valid look; anything missing or unknown comes from the starting one
export const tidy = l => { const o = { ...FRESH_LOOK }; for (const k in o) if (l && tables[k]?.[l[k]] !== undefined) o[k] = l[k]; return o; };
// looks saved before there was a choice of body: the first "You" becomes the current one, others keep their plain features
export const renew = l => { if (!l || l.body) return tidy(l); const you = l.face === 'oval' && l.hair === 'crop' && l.beard === 'moustache' && l.hairCol === 'Black' && l.skin === 'Fair'; return tidy({ ...l, body: 'm', ...Object.fromEntries((you ? ['face', 'nose', 'brows', 'skin', 'eyes', 'hair'] : []).map(k => [k, FRESH_LOOK[k]])), ...(you ? {} : { nose: 'straight', brows: 'natural' }) }); };
// what changes with the body, and what each one starts with
export const HEAD = ['face', 'nose', 'brows', 'hair', 'beard', 'makeup', 'ears'];
export const HEADS = { m: { face: 'square', nose: 'straight', brows: 'natural', hair: 'crop', beard: 'stubble', makeup: 'none', ears: 'none' }, f: { face: 'heart', nose: 'straight', brows: 'arched', hair: 'waves', beard: 'none', makeup: 'liner', ears: 'studs' } };
// nobody is found walking about like this
const BARE = { shirt: ['none', 'gown'], legs: ['none'], shoes: ['none'] };
export const randomLook = () => { const o = {}, odds = p => Math.random() < p; for (const k in FRESH_LOOK) { const v = Object.keys(tables[k]).filter(q => !BARE[k]?.includes(q)); o[k] = v[Math.random() * v.length | 0]; } for (const [k, p] of [['hat', .5], ['mask', .8], ['eyewear', .6], ['mark', .6], ['pack', .5], ['vest', .85]]) if (odds(p)) o[k] = 'none'; if (o.body === 'f') o.beard = 'none'; else { if (odds(.92)) o.makeup = 'none'; if (odds(.75)) o.ears = 'none'; } return o; };
