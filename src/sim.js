// Survival simulation: needs, inventory, tools, repair jobs, recipes. No rendering here.
import { NEWLY } from './plans.js';
import { yardFence } from './build.js';
import { SKILLS, level as skilled, grade as gradeOf, learnt } from './skills.js';
import { PIECES, PIECEKG } from './garb.js';
import { MORE, ALSO, GOODS, BULK, MADE } from './armoury.js';
import { strays, CANS, WILD } from './wild.js';
import { RIDES, ride } from './rides.js';
import { CARGO } from './tuning.js';
import { CRAFTS } from './crude.js';
import { LARDER, DISH, mealName, clocked } from './meals.js';
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
// Needs run 0 (fine) to 1 (critical). Modelled on Project Zomboid's moodle system.
export const NEEDS = {
  hunger: { name: 'Hunger', lv: ['Peckish', 'Hungry', 'Very hungry', 'Starving'], why: 'Weaker swings, slower recovery', icon: 'M9 3v7a3 3 0 0 0 2 2.8V21M7 3v5M11 3v5M17 3c-2 2-2.5 5-2.5 8H17v10' },
  thirst: { name: 'Thirst', lv: ['Dry mouth', 'Thirsty', 'Parched', 'Dehydrated'], why: 'Stamina drains faster', icon: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z' },
  tired: { name: 'Tiredness', lv: ['Drowsy', 'Tired', 'Very tired', 'Dead on your feet'], why: 'Slower work, more mistakes', icon: 'M20 14A8 8 0 1 1 10 4a7 7 0 0 0 10 10zM15 4h5l-5 5h5' },
  exertion: { name: 'Exertion', lv: ['Winded', 'Out of breath', 'Exhausted', 'Can barely stand'], why: 'You cannot run', icon: 'M12 5v7M12 12c-1 0-2 .5-2 2v3c0 2-1.500 3-3.500 3S3 19 3 16c0-4 2-9 5-9 1.500 0 2 1 2 3M12 12c1 0 2 .5 2 2v3c0 2 1.500 3 3.500 3s3.500-1 3.500-4c0-4-2-9-5-9-1.500 0-2 1-2 3' },
  boredom: { name: 'Boredom', lv: ['Restless', 'Bored', 'Very bored', 'Climbing the walls'], why: 'Feeds unhappiness', icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2' },
  sad: { name: 'Unhappiness', lv: ['Down', 'Low', 'Miserable', 'Hopeless'], why: 'Every job takes longer', icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8.500 9.500v.5M15.500 9.500v.5M8 16.500c2-2.700 6-2.700 8 0' },
  stress: { name: 'Stress', lv: ['On edge', 'Stressed', 'Badly stressed', 'Coming apart'], why: 'You slip and break things', icon: 'M13 2 5 13h6l-1 9 8-12h-6z' },
  pain: { name: 'Pain', lv: ['Sore', 'Hurting', 'Bad pain', 'Agony'], why: 'Slower, weaker hands', icon: 'M6 6l12 12M18 6 6 18M12 2v3M12 19v3M2 12h3M19 12h3' },
};
export const level = v => v > .9 ? 4 : v > .7 ? 3 : v > .5 ? 2 : v > .3 ? 1 : 0;
export const TOOLS = { socket: 'Socket set', spanner: 'Combination spanners', screwdriver: 'Screwdrivers', plugsocket: 'Plug socket', brush: 'Wire brush', gauge: 'Feeler gauge', levers: 'Tyre levers', pump: 'Foot pump', breaker: 'Chain breaker', multimeter: 'Multimeter', iron: 'Soldering iron', hammer: 'Claw hammer', scraper: 'Gasket scraper', hands: 'Bare hands', gun: 'Spray gun' };
export const ITEMS = { beans: ['Canned beans', 'food'], peaches: ['Canned peaches', 'food'], beer: ['Beer', 'food'], coffee: ['Cold coffee', 'food'], plug: ['Spark plug', 'part'], cleaner: ['Carb cleaner', 'part'], acid: ['Battery acid', 'part'], oil: ['Engine oil (litre)', 'part'], lube: ['Chain lube', 'part'], patch: ['Tube patch', 'part'], gasket: ['Head gasket', 'part'], bulb: ['Headlight bulb', 'part'], loom: ['Wiring loom', 'part'], sand: ['Sandpaper', 'part'], polish: ['Metal polish', 'part'], pads: ['Brake pads', 'part'], paint: ['Spray paint', 'part'], rubber: ['Inner tube scrap', 'raw'], glue: ['Rubber cement', 'raw'], card: ['Gasket sheet', 'raw'], wire: ['Copper wire', 'raw'], tape: ['Electrical tape', 'raw'], plank: ['Plank', 'raw'], nails: ['Nails', 'raw'], pistol: ['9 mm pistol', 'weapon'], shotgun: ['Double-barrel shotgun', 'weapon'], rifle: ['Hunting rifle', 'weapon'], g3: ['G3 army rifle', 'weapon'], rounds: ['9 mm rounds', 'ammo'], cart: ['7.62 rifle cartridges', 'ammo'], shells: ['Shotgun shells', 'ammo'], bat: ['Nail bat', 'weapon'], axe: ['Axe', 'weapon'], crowbar: ['Crowbar', 'weapon'], sheet: ['Corrugated sheet', 'raw'], scrap: ['Scrap metal', 'raw'], barb: ['Barbed wire', 'raw'], tin: ['Empty can', 'raw'], log: ['Log', 'raw'], rag: ['Clean rag', 'raw'], seed: ['Seed potato', 'raw'], bandage: ['Bandage', 'aid'], disinfect: ['Disinfectant', 'aid'], pills: ['Antibiotics', 'aid'], potato: ['Potato', 'food'], crisps: ['Crisps', 'food'], link: ['Master link', 'part'], roll: ['Tool roll', 'part'], tuna: ['Tinned tuna', 'food'], olives: ['Jar of olives', 'food'], pasta: ['Makarna, uncooked', 'food'], simit: ['Stale simit', 'food'], bread: ['Hard bread', 'food'], sucuk: ['Sucuk', 'food'], cheese: ['Old kaşar', 'food'], apple: ['Wrinkled apple', 'food'], tomato: ['Soft tomato', 'food'], choc: ['Chocolate bar', 'food'], lokum: ['Box of lokum', 'food'], wbot: ['Bottled water', 'food'], cola: ['Can of cola', 'food'], raki: ['Rakı', 'food'], mag: ['Magazine', 'food'], asp: ['Painkillers', 'aid'], biscuit: ['Biscuits', 'food'], honey: ['Jar of honey', 'food'], milk: ['Long-life milk', 'food'], juice: ['Carton of juice', 'food'], nuts: ['Hazelnuts', 'food'], ration: ['Army ration', 'food'], baton: ['Police baton', 'weapon'], faxe: ['Fire axe', 'weapon'], curtain: ['Curtain', 'raw'], linen: ['Bed sheet', 'raw'], ebot: ['Empty bottle', 'raw'], pbot: ['Empty plastic bottle', 'raw'], ejar: ['Empty jar', 'raw'], gbot: ['Bottle of water', 'food'], wjar: ['Jar of water', 'food'], drag: ['Dirty rag', 'raw'], stone: ['Stone', 'raw'], fuel: ['Bottle of petrol', 'raw'], bomb: ['Petrol bomb', 'ammo'], scissors: ['Scissors', 'tool'], needle: ['Needle and thread', 'tool'], opener: ['Can opener', 'tool'], knife: ['Kitchen knife', 'weapon'] };
Object.assign(ITEMS, PIECES); for (const G of [GOODS, LARDER]) for (const k in G) ITEMS[k] = G[k].slice(0, 2);
// what one of each weighs, in kilograms, and what he can bear: from EASY on it slows him, CAP is all he can lift
export const KG = { guit: 1.9, roll: 2.4, beans: .45, peaches: .5, beer: .55, coffee: .28, plug: .06, cleaner: .4, acid: 1, oil: .9, lube: .35, patch: .06, gasket: .1, bulb: .04, loom: .25, sand: .03, polish: .2, pads: .3, paint: .45, rubber: .1, glue: .05, card: .1, wire: .3, tape: .08, plank: 1.5, nails: .01, rounds: .012, cart: .025, shells: .045, sheet: 2.6, scrap: 1, barb: .9, tin: .05, log: 8, rag: .08, seed: .1, bandage: .05, disinfect: .2, pills: .04, asp: .03, potato: .18, crisps: .08, link: .02, tuna: .19, olives: .5, pasta: .5, simit: .12, bread: .35, sucuk: .3, cheese: .35, apple: .16, tomato: .14, choc: .1, lokum: .35, wbot: .52, cola: .35, raki: .7, mag: .2, biscuit: .2, honey: .45, milk: 1.05, juice: 1.05, nuts: .25, ration: .8, curtain: 1.2, linen: .8, ebot: .3, pbot: .03, ejar: .22, gbot: .8, wjar: .6, drag: .08, stone: .35, fuel: .7, bomb: .75, scissors: .12, needle: .02, opener: .1 }, EASY = 14, CAP = 26;
Object.assign(KG, PIECEKG); for (const G of [GOODS, LARDER]) for (const k in G) KG[k] = G[k][2];
// keys and patterns of locks: one kind for every car and motorcycle there is, named after it. keys.js says how
let call = () => ''; export const naming = f => { call = f; };
const turned = (o, make) => Object.setPrototypeOf(o, new Proxy({}, { get(_, k) { return typeof k === 'string' && /^(key|cast|meal)\../.test(k) ? make(...k.split(/\.(.*)/s)) : Object.prototype[k]; } }));
turned(ITEMS, (kind, id) => kind === 'meal' ? [mealName('meal.' + id), 'food'] : [call(kind, id), 'tool']); turned(KG, kind => kind === 'meal' ? .42 : .03);
const S = (tool, text, t, use) => ({ tool, text, t, use });
const clean = (what, tool = 'socket') => [S(tool, `Unbolt and check the ${what}`, 3), S('brush', 'Brush off the scale', 4, { sand: 1 }), S('hands', 'Polish and refit', 3, { polish: 1 })];
// low: kneel beside it. pos: where to stand in bike space [x, z]
export const JOBS = {
  plugs: { low: 1, pos: [.74, .12], to: 1, fault: 'Fouled black. No spark.', steps: [S('hands', 'Pull the plug leads', 2), S('plugsocket', 'Wind out both old plugs', 4), S('gauge', 'Gap the new plugs to 0.6 mm', 3, { plug: 2 }), S('plugsocket', 'Start by hand, then nip up', 4)] },
  carb: { low: 1, pos: [-.76, .12], to: .95, fault: 'Float bowl full of varnish. Will not fuel.', steps: [S('hands', 'Shut the fuel tap', 2), S('screwdriver', 'Drop the float bowl', 4), S('brush', 'Clean the main and pilot jets', 5, { cleaner: 1 }), S('screwdriver', 'Refit bowl, set mixture 1.5 turns out', 4)] },
  battery: { low: 1, pos: [.74, -.3], to: .9, fault: '3.1 volts. Dry cells.', steps: [S('multimeter', 'Test the terminals', 2), S('spanner', 'Disconnect negative, then positive', 3), S('hands', 'Top up the cells', 4, { acid: 1 }), S('spanner', 'Reconnect, positive first', 3)] },
  chain: { low: 1, pos: [.74, -.42], to: .9, fault: 'Seized and split at the joining link.', steps: [S('breaker', 'Press out the seized link', 4), S('brush', 'Scrub the chain', 4), S('breaker', 'Fit a new master link', 4, { link: 1 }), S('hands', 'Lube every roller', 3, { lube: 1 })] },
  frontWheel: { low: 1, pos: [-.74, .74], to: .92, fault: 'Flat. Nail through the tube.', steps: [S('spanner', 'Slacken the axle nut', 3), S('levers', 'Lever the bead over the rim', 5), S('hands', 'Patch the tube', 4, { patch: 1 }), S('levers', 'Seat the tyre', 4), S('pump', 'Pump to 28 psi', 5)] },
  engine: { low: 1, pos: [-.76, .16], to: .92, fault: 'Blown head gasket. Down on power.', steps: [S('hands', 'Drain the old oil', 3), S('socket', 'Crack the head bolts in sequence', 5), S('scraper', 'Scrape the mating faces', 5), S('socket', 'New gasket, torque in three passes', 6, { gasket: 1 }), S('hands', 'Fill with oil', 3, { oil: 2 })] },
  headlight: { low: 0, pos: [-.42, 1.02], to: 1, fault: 'Dead bulb, chewed wiring.', steps: [S('screwdriver', 'Pull the lens ring', 3), S('iron', 'Solder in a new loom', 5, { loom: 1 }), S('hands', 'Fit the bulb', 2, { bulb: 1 }), S('screwdriver', 'Refit the ring', 2)] },
  brakes: { low: 1, pos: [.74, .62], to: .95, fault: 'Pads worn to metal.', steps: [S('socket', 'Unbolt the caliper', 3), S('hands', 'Swap the pads', 4, { pads: 1 }), S('spanner', 'Bleed the line', 4)] },
  exhaust: { low: 1, pos: [-.80, -.2], to: .95, fault: 'Surface rust.', steps: clean('headers') }, tank: { low: 0, pos: [-.62, .15], to: .97, fault: 'Pitted paint.', steps: [S('spanner', 'Lift the tank', 3), S('hands', 'Sand it back', 5, { sand: 1 }), S('gun', 'Two coats of colour', 5, { paint: 1 })] },
  fenders: { low: 1, pos: [-.80, -.72], to: .97, fault: 'Scabby paint.', steps: [S('hands', 'Sand to bare metal', 5, { sand: 1 }), S('gun', 'Two coats of colour', 5, { paint: 1 })] },
  forks: { low: 1, pos: [-.74, .66], to: .92, fault: 'Stiff stanchions.', steps: clean('fork legs', 'spanner') }, shocks: { low: 1, pos: [.76, -.62], to: .92, fault: 'Rusted springs.', steps: clean('shocks') }, rearWheel: { low: 1, pos: [.78, -.72], to: .92, fault: 'Loose spokes.', steps: [S('spanner', 'True the spokes', 6), S('brush', 'Brush the rim', 4, { sand: 1 })] },
  frame: { low: 1, pos: [.76, .3], to: .92, fault: 'Rust at the welds.', steps: [S('brush', 'Wire-brush the welds', 5, { sand: 1 }), S('gun', 'Touch in the black', 4, { paint: 1 })] }, taillight: { low: 1, pos: [-.5, -1.12], to: 1, fault: 'Bad earth.', steps: [S('screwdriver', 'Clean the earth contact', 4)] }, bars: { low: 0, pos: [-.62, .35], to: 1, fault: 'Pitted chrome.', steps: [S('hands', 'Polish out the pitting', 4, { polish: 1 })] }, seat: { low: 0, pos: [-.62, -.35], to: 1, fault: 'Dry leather.', steps: [S('hands', 'Clean and feed the leather', 4, { polish: 1 })] },
};
// the Alp X is younger, water-cooled and fuel-injected, so some jobs differ
const JOBS_ALP = {
  plugs: { fault: 'Worn electrode. Hard to start.', steps: [S('hands', 'Pull the plug cap', 2), S('plugsocket', 'Wind out the old plug', 3), S('gauge', 'Gap the new plug to 0.8 mm', 3, { plug: 1 }), S('plugsocket', 'Start by hand, then nip up', 3)] },
  carb: { fault: 'Gummed injector. Runs lean.', steps: [S('screwdriver', 'Unclip the throttle body', 3), S('brush', 'Clean the butterfly and injector', 5, { cleaner: 1 }), S('screwdriver', 'Refit and reset the idle', 3)] },
  chain: { fault: 'Dry and slack.', steps: [S('brush', 'Scrub the chain', 4), S('hands', 'Lube every roller', 3, { lube: 1 }), S('spanner', 'Set 35 mm of slack', 3)] },
  engine: { fault: 'Oil change overdue.', steps: [S('spanner', 'Drain the old oil', 3), S('socket', 'Clean the oil strainer', 4), S('gauge', 'Check the valve clearances', 5), S('hands', 'Fill with oil', 3, { oil: 2 })] },
  frontWheel: { fault: 'Soft tyre, slow leak.', steps: [S('levers', 'Lever the bead over the rim', 5), S('hands', 'Patch the tube', 4, { patch: 1 }), S('pump', 'Pump to 26 psi', 4)] },
  shocks: { fault: 'Linkage is dry.', steps: clean('monoshock linkage', 'spanner') }, tank: { fault: 'Scuffed shrouds.' }, fenders: { fault: 'Scratched plastics.' }, headlight: { fault: 'Corroded connector.' }, battery: { fault: 'Barely holds a charge.' },
};
// what the other two need that the Alp X does not
const JOBS_OWN = {
  sport: { plugs: { fault: 'Worn electrodes. Hard to start.', steps: [S('hands', 'Lift the coils off the plugs', 2), S('plugsocket', 'Wind out both plugs', 4), S('gauge', 'Gap the new ones to 0.8 mm', 3, { plug: 2 }), S('plugsocket', 'Start by hand, then nip up', 3)] }, tank: { fault: 'Scuffed tank covers.' } },
  quad: { shocks: { fault: 'Pivots are dry.', steps: clean('swingarm pivots', 'spanner') }, tank: { fault: 'Scuffed side covers.' }, fenders: { fault: 'Cracked mudguards.' } },
};
export const NAMES = Object.fromEntries(Object.entries(RIDES).map(([k, r]) => [k, r.n]));
// damage, reach in metres, chance to put one down, how fast it wears, how tiring it is. long: slung at a shoulder and used with both hands; the rest hang at his side
// what a small weapon weighs in the bag, in kg
export const heft = k => { const W = WEAPONS[k]; return W.both ? 1.8 : W.gun ? 1 : W.cut ? .35 : 1.1; };
export const WEAPONS = { board: { name: 'Skateboard', q: 'Board', board: 1, two: 1, dmg: 36, reach: 1.42, knock: .46, wear: .006, heavy: 1.1 }, fists: { name: 'Bare hands', bare: 1, dmg: 13, reach: 1.05, knock: .22, wear: 0, heavy: .75 }, wrench: { name: 'Wrench', dmg: 31, reach: 1.35, knock: .16, wear: 0, heavy: 1 }, bat: { name: 'Nail bat', long: 1, dmg: 48, reach: 1.62, knock: .26, wear: .012, heavy: 1.1 }, crowbar: { name: 'Crowbar', dmg: 42, reach: 1.45, knock: .36, wear: .002, heavy: 1 }, axe: { name: 'Axe', long: 1, dmg: 68, reach: 1.55, knock: .34, wear: .007, heavy: 1.45 }, baton: { name: 'Police baton', dmg: 37, reach: 1.4, knock: .42, wear: .003, heavy: .8 }, knife: { name: 'Kitchen knife', dmg: 34, reach: 1.15, knock: .08, wear: .010, heavy: .62 }, faxe: { name: 'Fire axe', long: 1, dmg: 80, reach: 1.62, knock: .42, wear: .0035, heavy: 1.55 }, pistol: { name: '9 mm pistol', gun: 1, ammo: 'rounds', mag: 15, dmg: 62, reach: 22, snd: 'shot', jolt: .035, knock: .30, wear: .0016, heavy: 1, gap: .24, load: 1.5, loud: 52, spread: .035, pellets: 1 }, shotgun: { name: 'Shotgun', long: 1, gun: 1, snd: 'boom', jolt: .10, ammo: 'shells', mag: 2, dmg: 34, reach: 13, knock: .75, wear: .0025, heavy: 1.2, gap: .42, load: 2.1, loud: 78, spread: .075, pellets: 7 }, rifle: { name: 'Hunting rifle', long: 1, gun: 1, snd: 'crack', jolt: .11, bolt: 1, ammo: 'cart', mag: 5, dmg: 165, reach: 46, knock: .85, wear: .0014, heavy: 1.2, gap: 1.15, load: 2.6, loud: 86, spread: .011, pellets: 1 }, g3: { name: 'G3 rifle', long: 1, gun: 1, snd: 'crack', jolt: .06, ammo: 'cart', mag: 20, dmg: 116, reach: 40, knock: .6, wear: .0010, heavy: 1.2, gap: .20, load: 1.9, loud: 92, spread: .026, pellets: 1 } };
for (const k in ALSO) Object.assign(WEAPONS[k], ALSO[k]); for (const k in MORE) { WEAPONS[k] = MORE[k]; ITEMS[k] = [MORE[k].name, 'weapon']; }
// the places a weapon hangs on him, in the order of the keys 1 to 4: [name, long weapons only]
export const SLOTS = [['Right shoulder', 1], ['Left shoulder', 1], ['Right side', 0], ['Left side', 0]];
// a weapon is a thing of its own: k what it is, e how sound it is, m how many rounds are in it
export const weapon = (k, e = 1, m) => ({ k, e, ...(WEAPONS[k].gun ? { m: m ?? WEAPONS[k].mix[0] + (Math.random() * (WEAPONS[k].mix[1] - WEAPONS[k].mix[0] + 1) | 0) } : 0) });
// things too big for a pocket. r, h: size on the ground. two: takes both arms. max: what it holds. kg: empty, and for each unit inside
export const LUGS = { jerry: { n: 'Jerrycan', r: .17, h: .45, max: 20, u: 'L', kg: [4, .75] }, water: { n: 'Water can', r: .16, h: .42, max: 40, u: 'cups', wet: 1, kg: [1.2, .3] }, pail: { n: 'Bucket', r: .15, h: .27, max: 16, u: 'cups', wet: 1, kg: [.9, .3] }, crate: { n: 'Crate', r: .27, h: .33, two: 1, kg: [9, 0] }, tyre: { n: 'Tyre', r: .31, h: .136, two: 1, kg: [8, 0] }, cycle: { n: 'Bicycle', r: .28, h: .74, two: 1, roll: 1, long: 1.6, kg: [13, 0] }, skate: { n: 'Skateboard', r: .16, h: .13, roll: 2, flat: 1, kg: [2.8, 0] } };
Object.assign(LUGS, BULK, MADE, CARGO);
export const WOUNDS = { scratch: { name: 'Scratch', hp: .04, bleed: .02, germs: .004, heal: 10, pain: .08 }, cut: { name: 'Deep cut', hp: .09, bleed: .13, germs: .012, heal: 36, pain: .18 }, bite: { name: 'Bite', hp: .14, bleed: .15, germs: .030, heal: 60, pain: .28 } };
// where each bike lives in the garage: x, z, heading
// a motorcycle by the name it goes by
export const called = r => r.n || NAMES[r.model];
// what he is told of a part that is not in it
export const GONE = { plugs: 'There is no spark plug in her.', battery: 'The battery is out.', chain: 'There is no chain on her.', carb: 'It is out. Nothing feeds the engine.', brakes: 'No pads in the caliper.', headlight: 'No bulb in it.', frontWheel: 'The wheel is off. She stands on a block.', rearWheel: 'The wheel is off. She stands on a block.' };
export const PARK = Object.fromEntries(Object.entries(RIDES).map(([k, r]) => [k, r.park]));
export const RECIPES = [
  { id: 'patch', name: 'Tube patch', need: { rubber: 1, glue: 1 }, tool: 'Shears', t: 4, note: 'Fixes a punctured inner tube' }, { id: 'gasket', name: 'Head gasket', need: { card: 1 }, tool: 'Hollow punch', t: 6, note: 'Cut from sheet, traced off the barrel' },
  { id: 'loom', name: 'Wiring loom', need: { wire: 2, tape: 1 }, tool: 'Soldering iron', t: 6, note: 'For the headlight' }, { id: 'link', name: 'Master link', need: { nails: 2 }, tool: 'Bench vise', t: 5, note: 'Filed from nail stock. It will hold.' }, { id: 'bat', name: 'Nail bat', need: { plank: 1, nails: 6 }, tool: 'Claw hammer', t: 6, note: 'Longer reach than the wrench' },
  { id: 'plank', n: 3, name: 'Planks, three', need: { log: 1 }, tool: 'Hand saw', t: 5, note: 'Fell trees with the axe for logs' }, { id: 'nails', n: 10, name: 'Nails, ten', need: { scrap: 1 }, tool: 'Bench vise', t: 4, note: 'Cut and pointed from scrap' }, { id: 'sheet', name: 'Metal sheet', need: { scrap: 4 }, tool: 'Claw hammer', t: 6, note: 'Beaten flat, for facing walls' }, { id: 'barb', n: 2, name: 'Barbed wire, two', need: { scrap: 1, wire: 1 }, tool: 'Pliers', t: 6, note: 'Slows and cuts whatever walks into it' }, { id: 'bandage', name: 'Bandage', need: { rag: 2 }, tool: 'Shears', t: 3, note: 'Stops bleeding' },
];
RECIPES.push(...CRAFTS);
const STOCK = { plug: 3, cleaner: 2, acid: 2, oil: 4, lube: 2, bulb: 2, pads: 2, sand: 10, polish: 10, paint: 14 };
// what is lying around the garage to start building with
const KIT = { plank: 18, nails: 70, sheet: 4, scrap: 8, barb: 4, tin: 4, rag: 4, bandage: 2, disinfect: 1, seed: 4, axe: 1 };
// everything the zombie update added, for new games and old saves alike
function equip(s) {
  if (s.hp !== undefined) return belongings(s); for (const k in KIT) s.inv[k] = (s.inv[k] || 0) + KIT[k];
  return belongings(Object.assign(s, { hp: 1, wounds: [], meds: 0, hand: s.inv.bat ? 'bat' : 'wrench', edge: {}, mag: {}, base: yardFence(), shut: { hp: 600, open: 1 }, gen: { on: 0, fuel: 6 }, z: { kills: 0 }, zs: [], felled: [], wrecks: {}, loot: { ...s.loot }, born: s.day }));
}
// weapons used to be numbers in the bag and the fuel a number of litres. Now each hangs somewhere and stands somewhere
function belongings(s) {
  s.boat ??= [347.8, -95.4, 2.725]; s.wet ??= 0; s.autos ??= {}; if (s.wild && s.wild < WILD.length - 1) { s.bikes.push(...strays(base, s.wild)); s.wild = WILD.length - 1; } if (!s.wild) { s.wild = WILD.length - 1; s.bikes.push(...strays(base)); s.things = [...(s.things || []), ...CANS.map(t => ({ ...t }))]; (s.bag || s.inv).roll = 1; } pack(s); if (!s.garb) { s.garb = 1; for (const k of ['top.hoodie.Navy', 'hat.beanie.Charcoal', 'top.parka.Olive', 'gloves.leather.Black']) s.inv[k] = (s.inv[k] || 0) + 1; }
  if (s.slots) return s; const S = s.slots = [null, null, null, null], rack = s.rack = [], edge = s.edge || {}, mag = s.mag || {}, seen = {}, own = ['wrench']; for (const k in WEAPONS) for (let i = s.inv[k] || 0; i > 0; i--) own.push(k);
  const best = [s.hand, 'pistol', 'crowbar', 'shotgun', 'axe', 'faxe', 'bat', 'wrench', 'baton'], first = own.map((k, i) => [k, best.indexOf(k) + (seen[k] ? 20 : 0), seen[k] = 1]).sort((a, b) => a[1] - b[1]), used = {};
  for (const [k] of first) { const i = used[k] ? weapon(k) : weapon(k, edge[k] ?? 1, mag[k]); used[k] = 1; const n = (WEAPONS[k].long ? [0, 1] : [2, 3]).find(n => !S[n]); if (n === undefined) rack.push(i); else S[n] = i; }
  for (const k in WEAPONS) delete s.inv[k]; s.at = Math.max(0, S.findIndex(i => i && i.k === (s.hand || 'wrench'))); if (!S[s.at]) s.at = 2; for (const k of ['hand', 'edge', 'mag']) delete s[k];
  // the rifle was behind the lockers all along
  rack.push(weapon('rifle', .74, 3)); s.inv.cart = (s.inv.cart || 0) + 5;
  s.lug = null; s.things = [...(s.things || []), { k: 'jerry', l: +(s.can ?? 9).toFixed(2), x: 2.45, y: 0, z: 3.2, a: 0 }, { k: 'water', l: 6, x: 3.52, y: 0, z: -2.72, a: .3 }, { k: 'crate', x: -3.35, y: 0, z: -3.15, a: .12 }, ...[0, 1, 2, 3].map(i => ({ k: 'tyre', x: -1.95 + i % 2 * .03, y: i * .132, z: -3.08, a: i }))]; delete s.can; return s;
}
// what he owns used to be one number for each thing, wherever he was. Now the garage has its shelves and he has his pockets.
// box: what is left in places he has looked into, piles: what he put down in the open
function pack(s) {
  if (s.bag) return; const bag = s.bag = {}, all = ['aid', 'ammo']; s.box = {}; s.piles = []; for (const k in s.loot) if (k[0] === 'c' && s.loot[k][1]) s.loot[k][1] = 3; let food = 3.6;
  for (const k in s.inv) { const t = ITEMS[k]?.[1]; let n = all.includes(t) ? s.inv[k] : t === 'food' ? Math.min(s.inv[k], 2, Math.floor(food / (KG[k] || .3))) : 0; if (n > 0) { bag[k] = n; s.inv[k] -= n; if (t === 'food') food -= n * KG[k]; } if (!s.inv[k]) delete s.inv[k]; }
}
const base = m => m === 'vtwin' ? vtwin() : { ...alpx(), model: m };
const alpx = () => ({ model: 'alpx', cfg: null, prog: {}, fuel: 6.2, pos: null, cond: { frame: .93, engine: .82, plugs: .78, carb: .84, battery: .80, chain: .58, exhaust: .84, tank: .90, seat: .90, shocks: .86, rearWheel: .84, frontWheel: .80, forks: .84, bars: .92, headlight: .92, brakes: .62, fenders: .86, taillight: .94 } });
const vtwin = () => ({ model: 'vtwin', cfg: null, prog: {}, fuel: 1.6, pos: null, cond: { frame: .62, engine: .42, plugs: .1, carb: .15, battery: .1, chain: .12, exhaust: .55, tank: .55, seat: .6, shocks: .5, rearWheel: .55, frontWheel: .06, forks: .55, bars: .6, headlight: .1, brakes: .35, fenders: .5, taillight: .5 } });
// even, loot['%']: nothing in it stands at the heights houses once had (relief.js)
export const fresh = () => equip({ plans: NEWLY(), even: 2, loot: { '%': [1] },
  v: 1, day: 19, min: 17 * 60 + 10, needs: { hunger: .38, thirst: .33, tired: .22, exertion: 0, boredom: .42, sad: .2, stress: .34, pain: 0 },
  map: 1, inv: { beans: 4, peaches: 2, beer: 3, coffee: 2, ...STOCK, rubber: 2, glue: 2, card: 2, wire: 4, tape: 2, plank: 8, nails: 34 }, water: 14, boards: { winL: 0, winR: 0 },
  bikes: [alpx(), vtwin()].map(r => ({ ...r, seen: 1 })), cur: 0, tools: { wear: 0 }, skills: {},
});
// a life that begins on the beach: what he has on, soaked, and empty hands. The garage is still there, with less in it
export function shore() {
  const s = fresh(); Object.assign(s, { min: 7 * 60 + 20, wet: .7, water: 5, bag: {}, slots: [null, null, null, null], at: 0, rack: [weapon('wrench'), weapon('axe', .8)], shore: 1, bikes: s.bikes.map(r => ({ ...r, seen: 0 })), needs: { hunger: .30, thirst: .38, tired: .16, exertion: .3, boredom: .1, sad: .22, stress: .30, pain: .05 } }); s.gen.fuel = 1.5; s.things.find(t => t.k === 'jerry' && !t.w).l = 5; s.inv.roll = 1;
  for (const k in s.inv) if (!k.includes('.')) s.inv[k] = Math.ceil(s.inv[k] * .45); return s;
}
// saves from before there were two bikes held one V-twin at the top level
export function migrate(s, pos) {
  if (!s) return s; if (s.bikes) { if (!s.shore) for (const r of s.bikes) if (!r.w) r.seen = 1; return equip(s); } const v = { ...vtwin(), cond: { ...vtwin().cond, ...s.cond }, prog: s.prog || {}, fuel: s.fuel ?? 1.6, cfg: s.cfg ? { ...s.cfg, model: 'vtwin' } : null }; if (pos && (Math.abs(pos[0]) > 5 || Math.abs(pos[1]) > 4.5)) v.pos = pos; for (const k in STOCK) s.inv[k] = (s.inv[k] || 0) + Math.ceil(STOCK[k] / 2); for (const k of ['cond', 'prog', 'fuel', 'cfg']) delete s[k]; s.bikes = [alpx(), v]; s.cur = 1; return equip(s);
}
// how fast needs grow and how much a blow costs (settings.js). Together both are 1
export const RULES = { needs: 1, harm: 1 };
export class Sim {
  constructor(s) { this.s = s || fresh(); learnt(this.s); clocked(() => this.s.day * 24 + this.s.min / 60); }
  // how good he is at something, 0 to 1, and doing some more of it (skills.js). rate: how fast he works at it, tired and sad as he may be
  skill(k) { return skilled(k, this.s.skills[k]); }
  did(k, n) { const S = this.s.skills, a = gradeOf(this.skill(k)); S[k] = Math.min(SKILLS[k].full, (S[k] || 0) + n); const b = gradeOf(this.skill(k)); if (b > a) this.grew?.(k, b); }
  rate(k) { const n = this.s.needs; return 1 / (1 + n.sad * .5 + Math.max(0, n.tired - .4) + n.pain * .4) * (1 + (k ? this.skill(k) : 0) * .7); }
  get bk() { return this.s.bikes[this.s.cur]; }
  // how she rides, and whether she has a starter motor
  get make() { return ride(this.bk.model); }
  get alp() { return !!this.make.elec; }
  // in the yard he can reach everything on the garage shelves, anywhere else only what he has on him
  has(u) { return Object.entries(u || {}).every(([k, n]) => this.n(k) >= n); }
  // the cupboards he has put things in count too, while he is in the same place. shelves: what is in them (rooms.js)
  n(k) { let n = (this.s.bag[k] || 0) + (this.home ? this.s.inv[k] || 0 : 0); for (const o of this.shelves || []) n += o[k] || 0; return n; }
  get stock() { const o = {}; for (const k of [...Object.keys(this.s.bag), ...(this.home ? Object.keys(this.s.inv) : []), ...(this.shelves || []).flatMap(Object.keys)]) o[k] = this.n(k); return o; }
  // spanners, sockets, levers: they hang in the garage, and anywhere else he needs a roll of them with him
  get tooled() { return !!this.home || !!this.yard || this.n('roll') > 0; }
  // small weapons in the bag. They have no key of their own there, and they weigh
  get stash() { return this.s.stash ??= []; }
  get load() { let w = this.stash.reduce((n, i) => n + heft(i.k), 0); for (const k in this.s.bag) w += this.s.bag[k] * (KG[k] || .3); return w; }
  get cap() { return CAP + (this.holds || 0) + this.skill('strong') * 7; }
  get easy() { return EASY + (this.holds || 0) * .7 + this.skill('strong') * 7; }
  room(k) { return Math.max(0, Math.floor((this.cap - this.load) / (KG[k] || .3) + 1e-6)); }
  // materials come off the shelves first, food and bandages out of his pockets
  take(u) { for (const [k, q] of Object.entries(u || {})) { let n = q; const P = [this.s.bag, ...(this.home ? [this.s.inv] : []), ...(this.shelves || [])]; if (/raw|part/.test(ITEMS[k][1])) P.reverse(); for (const o of P) { const m = Math.min(n, o[k] || 0); if (!m) continue; o[k] -= m; n -= m; if (o[k] < 1) delete o[k]; } } }
  add(n, d) { this.s.needs[n] = clamp(this.s.needs[n] + d); }
  // hours of game time pass; act describes what he is doing
  tick(h, act) {
    const a = (n, r) => this.add(n, r * h), N = this.s.needs, sl = act === 'sleep'; a('hunger', (sl ? .015 : .027) * RULES.needs); a('thirst', (sl ? .018 : .036) * (1 + N.exertion * .6) * RULES.needs); a('tired', sl ? -.125 * (1 + .1 * (N.pain < .3)) : .036 * RULES.needs);
    a('boredom', { sit: -.25, guitar: -1.5, ride: -1.8, row: -1.6, work: -.35, sleep: -.02, radio: -.6 }[act] ?? .07); a('sad', (N.boredom > .5 ? .06 : -.03) + ({ guitar: -.55, ride: -.6, row: -.5, radio: -.12 }[act] ?? 0) + (N.hunger > .7 ? .05 : 0)); a('stress', ({ guitar: -.7, sit: -.35, ride: -.4, row: -.5, sleep: -.12, work: -.05, radio: -.3 }[act] ?? -.03) + (N.thirst > .7 ? .1 : 0)); a('pain', -.08); this.heal(h, act);
    // wet clothes chill him until they dry, in about two hours
    if (this.s.wet > 0) { const w = this.s.wet; a('tired', .03 * w); a('stress', .05 * w); a('sad', .05 * w); if (!this.air) this.s.wet = Math.max(0, w - h * .5); }
    if (this.air) this.body(h, act);
    if (this.apart) return; this.s.min += h * 60; while (this.s.min >= 1440) { this.s.min -= 1440; this.s.day++; }
  }
  // how far the air is from comfortable, in degrees, in what he wears and at what he is doing (met: 1 asleep, 2 walking, 4 running)
  feel(A, met, extra = 0) { const g = A.wind * (1 - A.w.wind), clo = (A.w.clo * .62 + extra) * (1 - .55 * this.s.wet) * (1 - Math.min(.45, .04 * g)); return A.t - (33 - 6.8 * met * (clo + .6 / (1 + .1 * A.wind))) - (A.swim ? A.sea ?? 9 : 0); }
  // rain soaks in, wind and wet draw the heat out of him, and too much on in the sun cooks him
  body(h, act) {
    const s = this.s, A = this.air, N = s.needs, a = (n, r) => this.add(n, r * h), sl = act === 'sleep', d = this.feel(A, sl ? 1 : act === 'ride' || act === 'row' ? 1.6 : 1.5 + 2.3 * N.exertion + A.busy, sl ? 1.1 : 0); this.off = d;
    s.wet = clamp(s.wet + (A.rain > .03 ? A.rain * (1 - A.w.rain) * .9 * h : -h * (A.fire ? 1.8 : A.roof ? .5 : .32 + .02 * A.wind))); s.chill = clamp((s.chill || 0) + (d < -2 ? Math.min(.6, (-d - 2) * .034) : -(.22 + .05 * Math.min(12, d + 2)) - (A.fire ? .5 : 0)) * h); s.heat = clamp((s.heat || 0) + (d > 8 ? Math.min(.35, (d - 8) * .02) : -.35) * h);
    const c = s.chill, t = s.heat; if (c > .2) { a('tired', .05 * c); a('stress', .06 * c); a('sad', .05 * c); a('hunger', .012 * c); } if (c > .8) this.hurt((c - .8) * .3 * h); if (t > .3) { a('thirst', .06 * t); a('tired', .04 * t); if (t > .9) this.hurt(.02 * h); }
  }
  // ---------- health ----------
  wound(k, at) { if (this.god) return; const w = WOUNDS[k]; this.s.wounds.push({ k, at, bleed: 1, on: 0, clean: 0, germs: k === 'bite' ? .1 : 0, h: 0 }); this.hurt(w.hp); this.add('pain', w.pain); this.add('stress', .08); }
  // how fast his body puts itself right, a share of his health an hour, and what holds it back, the worst first.
  // Fed, watered, rested and warm he is back from death's door in about four hours. The hungrier, thirstier or more tired, the slower. Losing blood, in a fever or starving, not at all
  mending(act) {
    const s = this.s, N = s.needs, well = (v, a, b) => 1 - clamp((v - a) / (b - a)), P = [['losing blood', this.bleeding > .004 ? 0 : 1], ['running a fever', this.sick > .35 ? 0 : 1], ['hungry', well(N.hunger, .3, .7)], ['thirsty', well(N.thirst, .3, .7)], ['tired', act === 'sleep' ? 1 : .3 + .7 * well(N.tired, .45, .9)], ['cold', well(s.chill || 0, .2, .7)], ['overheated', well(s.heat || 0, .3, .9)], ['carrying an open or dirty wound', s.wounds.some(w => !w.on && !w.bleed && w.k !== 'scratch' && w.h < 4 || this.foul(w)) ? .6 : 1], ['low in spirits', .7 + .3 * well(Math.max(N.stress, N.sad), .5, 1)], ['out of breath', 1 - .6 * clamp(N.exertion)]];
    const k = P.reduce((a, p) => a * p[1], 1); return { rate: k * .27 * (act === 'sleep' ? 1.6 : act === 'sit' ? 1.4 : 1), k, why: P.filter(p => p[1] < .85).sort((a, b) => a[1] - b[1]).map(p => p[0]) };
  }
  hurt(d) { if (this.god) return; this.s.hp = clamp(this.s.hp - d * RULES.harm); }
  heal(h, act) {
    const s = this.s, N = s.needs, sl = act === 'sleep'; if (s.hp <= 0) return; const M = this.mending(act), fit = .5 + .7 * M.k; s.meds = Math.max(0, s.meds - h); for (const w of s.wounds) { const W = WOUNDS[w.k]; if (!w.on) { s.hp -= W.bleed * w.bleed * h; w.bleed = Math.max(0, w.bleed - h * (w.k === 'scratch' ? 1 : .05)); } if (w.on || !w.bleed) w.h += h * fit * (sl ? 1.6 : 1) * (w.st ? 1.5 : 1) * (1 + .4 * (w.q || 0)); if (w.on) w.old = (w.old || 0) + h; const foul = this.foul(w); w.germs = clamp(w.germs + h * (s.meds || w.clean && !foul ? -.05 : W.germs * (foul ? .9 : w.on ? .45 : 1))); } s.wounds = s.wounds.filter(w => w.h < WOUNDS[w.k].heal || w.germs > .1);
    const sick = this.sick; if (sick > .35) { s.hp -= h * .05 * sick; this.add('tired', h * .03); } if (N.hunger > .97) s.hp -= h * .03; if (N.thirst > .97) s.hp -= h * .06; if (s.hp < 1 && M.rate) { s.hp += h * M.rate; this.add('hunger', h * M.rate * .15); this.add('thirst', h * M.rate * .1); } s.hp = clamp(s.hp);
  }
  // a dressing that does more harm than good by now: a rag, or a bandage from yesterday
  foul(w) { return !!w.on && (!!w.poor || w.old > 18); }
  get bleeding() { return this.s.wounds.reduce((a, w) => a + (w.on ? 0 : WOUNDS[w.k].bleed * w.bleed), 0); }
  get sick() { return this.s.wounds.reduce((a, w) => Math.max(a, w.germs), 0); }
  // the wound that most needs attention, and what to use on it
  get worst() { const c = this.s.wounds.filter(w => !w.on && w.bleed > 0).sort((a, b) => WOUNDS[b.k].bleed * b.bleed - WOUNDS[a.k].bleed * a.bleed)[0]; return c || this.n('bandage') > 0 && this.s.wounds.find(w => this.foul(w)) || null; }
  treat(w, k) { this.take({ [k]: 1 }); this.cure(w, k, this.skill('aid')); }
  // q: how practised the hands are that do it, 0 to 1
  cure(w, k, q = 0) { if (w) { w.q = Math.max(w.q || 0, +(+q || 0).toFixed(2)); if (k !== 'pills') w.germs = clamp(w.germs - .12 * q); } if (k === 'pills') { this.s.meds = 24; for (const q of this.s.wounds) q.germs = clamp(q.germs - .5); } else if (k === 'disinfect') { w.clean = 1; w.germs = clamp(w.germs - .3); this.add('pain', .06); } else { if (w.on) this.keep('drag', 1); Object.assign(w, { on: 1, bleed: 0, old: 0, poor: 0 }); } }
  get ails() { const b = this.bleeding, s = this.sick, o = []; if (b > .004) o.push([b > .3 ? 4 : b > .12 ? 3 : b > .04 ? 2 : 1, { lv: ['Bleeding a little', 'Bleeding', 'Bleeding badly', 'Bleeding out'], why: this.n('bandage') ? 'Bandage it' : 'Make a bandage from rags', icon: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11zM9 15h6M12 12v6', act: 'treat' }]); if (s > .2) o.push([s > .75 ? 4 : s > .5 ? 3 : s > .35 ? 2 : 1, { lv: ['Wound is hot', 'Infected', 'Feverish', 'Blood poisoning'], why: 'Disinfect it or take antibiotics', icon: 'M12 3a2 2 0 0 0-2 2v9a4 4 0 1 0 4 0V5a2 2 0 0 0-2-2zM12 9v8', act: 'wounds' }]); const c = this.s.chill || 0, t = this.s.heat || 0, w = this.s.wet; if (c > .2) o.push([c > .82 ? 4 : c > .62 ? 3 : c > .4 ? 2 : 1, { lv: ['Chilly', 'Cold', 'Shivering', 'Freezing'], why: w > .3 ? 'Wet clothes. Get dry or change' : 'Put on something warmer', icon: 'M12 3v18M4 7.5l16 9M20 7.5l-16 9M12 6l-2-2M12 6l2-2M12 18l-2 2M12 18l2 2', act: 'wear' }]); else if (w > .35) o.push([w > .7 ? 2 : 1, { lv: ['Wet', 'Soaked', '', ''], why: 'It will chill him. Get under a roof', icon: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z', act: 'wear' }]); if (t > .3) o.push([t > .85 ? 3 : t > .6 ? 2 : 1, { lv: ['Too warm', 'Sweating', 'Overheating', ''], why: 'Take a layer off', icon: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2', act: 'wear' }]); return o; }
  // the weapon the last draw picked, drawn or not
  // the skateboard only hangs there, it is never drawn
  get item() { const i = this.s.slots[this.s.at]; return i && !WEAPONS[i.k].board ? i : null; }
  get weapon() { return this.item?.k || 'fists'; }
  // on him: at a shoulder or at his side
  worn(k) { return this.s.slots.find(i => i?.k === k) || this.stash.find(i => i.k === k) || this.beside(i => i.k === k); }
  // a tool or a weapon in the vehicle he stands next to
  beside(f) { for (const w of this.racks || []) { const i = w.find(i => WEAPONS[i.k] && f(i)); if (i) return i; } }
  // whatever he has on him that can do that: cut or chop (armoury.js). The one in his hand first
  can(q) { const h = this.item; return h && WEAPONS[h.k][q] ? h : this.s.slots.find(i => i && WEAPONS[i.k]?.[q]) || this.stash.find(i => WEAPONS[i.k][q]) || this.beside(i => WEAPONS[i.k][q]) || null; }
  owns(k) { return !!(this.worn(k) || this.s.rack.some(i => i.k === k)); }
  // hang a weapon in the first place that fits it; -1 when both are taken
  hang(i) { const S = this.s.slots, n = (WEAPONS[i.k].long ? [0, 1] : [2, 3]).find(n => !S[n]) ?? -1; if (n >= 0) { S[n] = i; if (!S[this.s.at]) this.s.at = n; } return n; }
  // into the bag, if it is small enough and he can still carry it
  fits(k) { return !WEAPONS[k].long && !WEAPONS[k].board && this.load + heft(k) <= this.cap + 1e-6; }
  pack(i) { if (!this.fits(i.k)) return 0; this.stash.push(i); return 1; }
  // gone for good, wherever it was
  lose(i) { const n = this.s.slots.indexOf(i), m = this.stash.indexOf(i); if (n >= 0) this.s.slots[n] = null; else if (m >= 0) this.stash.splice(m, 1); else for (const w of this.racks || []) if (w.includes(i)) w.splice(w.indexOf(i), 1); return n; }
  // weapons he has no place for go to spill()
  give(o, e = 1) { for (const k in o) if (WEAPONS[k]) for (let n = o[k]; n > 0; n--) { const i = weapon(k, e < 1 ? e + (1 - e) * Math.random() : 1); if (this.hang(i) < 0) if (this.pack(i)) this.packed?.(i); else this.spill(i); } else this.put(k, o[k]); }
  // into his pockets as far as they go; the rest onto the shelves at home, or to the ground
  put(k, n) { const s = this.s, m = this.home && /raw|part/.test(ITEMS[k][1]) ? 0 : Math.min(n, this.room(k)); if (m) s.bag[k] = (s.bag[k] || 0) + m; if (n > m) if (this.home) s.inv[k] = (s.inv[k] || 0) + n - m; else this.over(k, n - m); }
  // into the bag as far as it goes, whatever it is, and only what is too much for him elsewhere
  keep(k, n) { const s = this.s, m = Math.min(n, this.room(k)); if (m > 0) s.bag[k] = (s.bag[k] || 0) + m; if (n > m) if (this.home) s.inv[k] = (s.inv[k] || 0) + n - m; else this.over(k, n - m); }
  // the empty that stays in his hand
  left(k) { if (EMPTY[k]) this.keep(EMPTY[k], 1); }
  over(k, n) { this.s.inv[k] = (this.s.inv[k] || 0) + n; }
  spill(i) { this.s.rack.push(i); }
  // 0 dry .. 1 soaked to the skin
  soak(w) { this.s.wet = Math.max(this.s.wet || 0, w); }
  exert(d) { this.add('exertion', d > 0 ? d * .82 * (this.heavy || 1) * (1 + this.s.needs.thirst * .8 + this.s.needs.tired * .5) : d * (1 - this.s.needs.hunger * .5)); }
  get slip() { const n = this.s.needs; return clamp(Math.max(0, n.stress - .4) * .28 + Math.max(0, n.tired - .5) * .25 - this.skill('mech') * .16, 0, .3); }
  job(id) { if (this.bk.cond[id] < 0) return { pos: JOBS[id].pos, low: JOBS[id].low, to: 1, steps: [], p: 0, done: 0, out: 1, fault: GONE[id] }; const j = { ...JOBS[id], ...(this.alp ? JOBS_ALP[id] : 0), ...JOBS_OWN[this.bk.model]?.[id] }, k = this.bk, p = k.prog[id] || 0, c = k.cond[id]; return { ...j, p, step: j.steps[p], done: c >= j.to - .02, fault: c > .7 ? 'Works. Due a service.' : j.fault }; }
  finishStep(id) {
    const k = this.bk, j = this.job(id), p = j.p, st = j.step; if (Math.random() < this.slip) { this.add('stress', .05); this.add('pain', .12); return { slip: 1, msg: 'Slipped. Skinned a knuckle. Do that step again.' }; }
    this.take(st.use); const last = p + 1 >= j.steps.length; if (last) { k.cond[id] = j.to; delete k.prog[id]; this.did('mech', 6); this.add('sad', -.08); this.add('boredom', -.1); return { done: 1 }; } k.prog[id] = p + 1; return {};
  }
  // walk the fault tree the way a mechanic would
  start() {
    const c = this.bk.cond, a = this.alp; if (this.bk.fuel <= .02) return 'Bone dry. Pour some in from a jerrycan.'; if (c.frontWheel < 0 || c.rearWheel < 0) return 'She stands on a block. A wheel is missing.'; if (a && c.battery < 0) return 'Not even a click. There is no battery in her.'; if (a && c.battery < .3) return 'One click, then nothing. The battery is flat.'; if (c.plugs < 0) return `Turns over with no spark. The plug${this.make.plugs === 1 ? ' is' : 's are'} out.`; if (c.carb < 0) return `Spark is good, but the ${a ? 'throttle body' : 'carburettor'} is gone.`;
    if (c.plugs < .3) return `${a ? 'Cranks' : 'Kicks'} over with no spark. Look at the plug${this.make.plugs === 1 ? '' : 's'}.`; if (c.carb < .3) return `Spark is good but it is starving. Look at the ${a ? 'throttle body' : 'carburettor'}.`; return null;
  }
  get canMove() { const c = this.bk.cond; return c.chain < 0 ? 'Engine runs, wheel does not turn. There is no chain on her.' : c.chain < .3 ? 'Engine runs, wheel does not turn. Look at the chain.' : null; }
  get top() { const c = this.bk.cond, { top, low } = this.make; return (c.frontWheel < .3 ? 3.2 : top) * (low + (1 - low) * clamp(c.engine)); }
}
// ---------- finds ----------
export const isDrink = k => /^(beer|coffee|wbot|cola|raki|milk|juice|gbot|wjar)$/.test(k) || k.startsWith('meal.') && !!DISH[k.split('.')[1]]?.drink;
// what is left in his hand when it is eaten or drunk, what an empty holds when it is filled at a tap, and the tins that do not open by themselves
export const EMPTY = { beans: 'tin', peaches: 'tin', tuna: 'tin', corn: 'tin', chick: 'tin', dolma: 'tin', jam: 'ejar', cola: 'tin', coffee: 'tin', beer: 'ebot', raki: 'ebot', gbot: 'ebot', wbot: 'pbot', olives: 'ejar', honey: 'ejar', wjar: 'ejar' }, FILL = { pbot: 'wbot', ebot: 'gbot', ejar: 'wjar' }, TINS = { beans: 1, peaches: 1, tuna: 1, corn: 1, chick: 1, dolma: 1 };
export const pickUp = l => { const o = {}; for (const [q, p, n = 1] of l) if (Math.random() < p) { const L = q.split('|'), k = L[Math.random() * L.length | 0]; o[k] = 1 + (Math.random() * n | 0); } return o; };
const POCKETS = [['rag', .42, 2], ['tin', .16, 2], ['nails', .14, 6], ['crisps', .12], ['bandage', .07], ['beer', .06], ['tape', .06], ['pills', .02], ['pbot', .10], ['ebot', .05], ['needle', .02]];
const CARRY = { police: [['vest.police', .75], ['hat.cap.Navy', .4], ['pistol|p45|p765', .22], ['rounds', .55, 12], ['shells', .16, 5], ['bandage', .2], ['stun', .10]], soldier: [['vest.plate', .75], ['hat.helm.Olive', .7], ['r556', .5, 25], ['cart', .3, 10], ['gren', .16], ['smoke', .14], ['ration', .3], ['bandage', .3, 2], ['bayonet', .22], ['mpt55|g3', .05]], nurse: [['bandage', .55, 2], ['disinfect', .3], ['pills', .25]], road: [['wire', .4, 2], ['scrap', .4, 2]], farmer: [['seed', .5, 3], ['potato', .4, 3], ['cart', .14, 4]], trucker: [['beer', .3, 2], ['tape', .3]], biker: [['lube', .3], ['link', .3], ['crowbar', .15], ['patch', .2]], waitress: [['peaches', .25], ['coffee', .3]], clerk: [['coffee', .3], ['crisps', .3]], camper: [['beans', .4], ['peaches', .3], ['axe', .06], ['cart', .12, 5]], jogger: [['disinfect', .1]], skater: [['crisps', .3], ['bulb', .1]] };
export const pockets = id => pickUp([...POCKETS, ...(CARRY[id] || [])]);
export const boot = first => ({ scrap: 2 + (Math.random() * 3 | 0), ...pickUp([['sheet', .45, 2], ['wire', .4, 2], ['barb', .2, 2], ['rag', .4, 3], ['tape', .25], ['plug', .15], ['bulb', .15], ['crisps', .25, 2], ['beans', .2], ['bandage', .15], ['disinfect', .1], ['pills', .06], ['axe', .04]]), ...(first ? { crowbar: 1 } : 0) });
// what people left in their cars: up front where they sat, and behind
const CABIN = [['mag', .16], ['choc', .14], ['crisps', .16], ['tape', .10], ['rag', .22, 2], ['asp', .12], ['cola', .14], ['wbot', .16], ['bandage', .10], ['bulb', .06], ['lokum', .06], ['tin', .10], ['biscuit', .08], ['pbot', .22, 2], ['ebot', .08], ['opener', .02]], BACK = [['towrope', .09], ['rag', .24, 2], ['scrap', .24, 2], ['oil', .12], ['wbot', .16, 2], ['crowbar', .05], ['jerry', .07], ['wire', .12, 2], ['bandage', .12], ['disinfect', .09], ['patch', .08], ['tuna', .10, 2], ['nails', .12, 12], ['cleaner', .06], ['axe', .02], ['roll', .10], ['acid', .05], ['ebot', .10, 3], ['drag', .16, 2]];
const CARS = { suv: [[['wbot', .24], ['mag', .2]], [['roll', .2], ['jerry', .14], ['wbot', .24, 2], ['bandage', .14], ['patch', .14]]], pickup: [[['tape', .2], ['cola', .2]], [['roll', .26], ['shells', .06, 6], ['jerry', .2], ['plank', .32, 3], ['wire', .28, 2], ['scrap', .3, 3], ['oil', .2]]], taxi: [[['cola', .3], ['mag', .3], ['lokum', .18], ['crisps', .2], ['asp', .14]], []], van: [[], [['roll', .24], ['plank', .36, 4], ['nails', .34, 20], ['sheet', .28, 2], ['wire', .26, 3], ['tape', .26], ['paint', .16, 2], ['scrap', .34, 3], ['tuna', .2, 3], ['wbot', .24, 4], ['pasta', .14, 3]]], truck: [[], [['roll', .22], ['plank', .5, 6], ['sheet', .42, 3], ['nails', .38, 30], ['scrap', .5, 4], ['barb', .28, 2], ['wire', .32, 3], ['oil', .18], ['log', .14, 2]]], bus: [[['rag', .4, 3], ['mag', .4, 2], ['wbot', .4, 3], ['crisps', .35, 2], ['choc', .35, 2], ['bandage', .2], ['asp', .2], ['simit', .2, 2], ['apple', .2, 2]], []], fire: [[['bandage', .5, 2], ['wbot', .6, 3], ['choc', .3, 2]], [['faxe', .9], ['crowbar', .5], ['sledge', .4], ['shovel', .5], ['hatchet', .3], ['bandage', .7, 4], ['disinfect', .4], ['wbot', .7, 6], ['jerry', .4], ['tape', .4], ['towrope', .6]]], nine: [[['mag', .3], ['choc', .2]], []], roadster: [[['mag', .3], ['cola', .2]], []], jimny: [[['wbot', .24], ['mag', .2]], [['roll', .24], ['jerry', .16], ['wbot', .24, 2], ['patch', .2], ['towrope', .3]]], vitara: [[['wbot', .24], ['cola', .2]], [['roll', .16], ['wbot', .24, 2], ['patch', .18], ['towrope', .2]]] };
export const carLoot = (k, back) => pickUp([...(back ? BACK : CABIN), ...(CARS[k]?.[back ? 1 : 0] || [])]);
export const listed = o => Object.entries(o).map(([k, n]) => (n > 1 ? n + ' × ' : '') + (ITEMS[k]?.[0] || LUGS[k].n).toLowerCase()).join(', ');
