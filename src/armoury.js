// Every weapon that came after the first ones, the ammunition they eat and the army and police gear that goes with them. Only tables: the models are in props.js and wares.js.
// as: the pose it is held in and the sights it is drawn to (props.js). auto: it goes on firing while the button is held. mix: how many rounds are in it when it is found
// cut: a blade that opens cans and cuts cloth. chop: fells a tree. edge: can be sharpened. grip: the handle can be taped. two: swung with both hands
// up: rides head up on his back. down: hangs head down at his side, as a blade does in its sheath
import { CRUDE, STUFF } from './crude.js';
import { WARES } from './decorate.js';
export const MORE = {
  // out of kitchens, sheds and children's rooms
  hbat: { name: 'Baseball bat', long: 1, two: 1, grip: 1, dmg: 42, reach: 1.62, knock: .38, wear: .006, heavy: 1.0 },
  abat: { name: 'Aluminium bat', long: 1, two: 1, dmg: 44, reach: 1.62, knock: .42, wear: .0015, heavy: .95 },
  // carried at a shoulder and played anywhere (play), and swung by the neck when it has to be
  guit: { name: 'Guitar', long: 1, two: 1, play: 1, dmg: 35, reach: 1.52, knock: .48, wear: .026, heavy: 1.1 },
  skillet: { name: 'Frying pan', down: 1, dmg: 34, reach: 1.18, knock: .46, wear: .002, heavy: 1.0 },
  rollpin: { name: 'Rolling pin', down: 1, dmg: 26, reach: 1.18, knock: .28, wear: .004, heavy: .8 },
  cleaver: { name: 'Meat cleaver', cut: 1, edge: 1, grip: 1, dmg: 50, reach: 1.15, knock: .13, wear: .006, heavy: .85 },
  chef: { name: 'Chef’s knife', cut: 1, edge: 1, grip: 1, dmg: 39, reach: 1.24, knock: .08, wear: .008, heavy: .64 },
  doner: { name: 'Döner knife', cut: 1, edge: 1, grip: 1, dmg: 45, reach: 1.44, knock: .08, wear: .009, heavy: .72 },
  // for the woods, the garden and the building site
  hknife: { name: 'Hunting knife', cut: 1, edge: 1, grip: 1, dmg: 43, reach: 1.18, knock: .09, wear: .004, heavy: .60 },
  machete: { name: 'Machete', cut: 1, edge: 1, grip: 1, dmg: 57, reach: 1.44, knock: .16, wear: .005, heavy: .92 },
  hatchet: { name: 'Hatchet', chop: 1, edge: 1, grip: 1, dmg: 53, reach: 1.30, knock: .24, wear: .006, heavy: 1.0 },
  hammer: { name: 'Claw hammer', dmg: 35, reach: 1.16, knock: .24, wear: .001, heavy: .85 },
  pipe: { name: 'Steel pipe', grip: 1, dmg: 38, reach: 1.42, knock: .32, wear: .001, heavy: 1.0 },
  shovel: { name: 'Shovel', long: 1, up: 1, two: 1, grip: 1, dmg: 52, reach: 1.74, knock: .46, wear: .004, heavy: 1.25 },
  sledge: { name: 'Sledgehammer', long: 1, up: 1, two: 1, grip: 1, dmg: 94, reach: 1.62, knock: .85, wear: .001, heavy: 2.0 },
  // off the wall, or out of a barracks
  bayonet: { name: 'Bayonet', cut: 1, edge: 1, dmg: 46, reach: 1.28, knock: .09, wear: .003, heavy: .62 },
  yatagan: { name: 'Yatağan', cut: 1, edge: 1, grip: 1, dmg: 63, reach: 1.50, knock: .14, wear: .005, heavy: .86 },
  kilic: { name: 'Kılıç', cut: 1, edge: 1, grip: 1, dmg: 68, reach: 1.62, knock: .16, wear: .005, heavy: .92 },
  katana: { name: 'Katana', long: 1, two: 1, cut: 1, edge: 1, grip: 1, dmg: 80, reach: 1.70, knock: .20, wear: .007, heavy: .95 },
  // pistols
  p765: { name: 'Kırıkkale 7.65 pistol', q: 'Kırıkkale', gun: 1, as: 'pistol', ammo: 'r765', mag: 7, mix: [1, 6], dmg: 47, reach: 17, snd: 'shot', jolt: .028, knock: .22, wear: .0020, heavy: 1, gap: .22, load: 1.4, loud: 44, spread: .044, pellets: 1 },
  rev38: { name: '.38 revolver', gun: 1, as: 'pistol', ammo: 'r38', mag: 6, mix: [1, 5], dmg: 70, reach: 20, snd: 'shot', jolt: .045, knock: .36, wear: .0006, heavy: 1, gap: .44, load: 2.9, loud: 54, spread: .038, pellets: 1 },
  p45: { name: '.45 army pistol', q: '.45 pistol', gun: 1, as: 'pistol', ammo: 'r45', mag: 7, mix: [1, 6], dmg: 86, reach: 20, snd: 'shot', jolt: .055, knock: .44, wear: .0016, heavy: 1, gap: .28, load: 1.5, loud: 58, spread: .040, pellets: 1 },
  // shotguns
  pump: { name: 'Pump shotgun', long: 1, gun: 1, as: 'shotgun', snd: 'boom', jolt: .10, ammo: 'shells', mag: 6, mix: [1, 4], dmg: 34, reach: 14, knock: .75, wear: .0016, heavy: 1.2, gap: .90, bolt: 1, load: 3.4, loud: 80, spread: .070, pellets: 7 },
  autosg: { name: 'Semi-automatic shotgun', q: 'Auto shotgun', long: 1, gun: 1, as: 'shotgun', snd: 'boom', jolt: .09, ammo: 'shells', mag: 5, mix: [1, 3], dmg: 33, reach: 14, knock: .72, wear: .0030, heavy: 1.2, gap: .34, load: 3.0, loud: 80, spread: .070, pellets: 7 },
  sawn: { name: 'Sawn-off shotgun', q: 'Sawn-off', gun: 1, as: 'shotgun', snd: 'boom', jolt: .15, ammo: 'shells', mag: 2, mix: [1, 1], dmg: 36, reach: 8, knock: .85, wear: .0025, heavy: 1.1, gap: .36, load: 2.0, loud: 84, spread: .150, pellets: 8 },
  // rifles
  lr22: { name: '.22 rifle', long: 1, gun: 1, as: 'rifle', snd: 'shot', jolt: .015, ammo: 'r22', mag: 10, mix: [3, 7], dmg: 50, reach: 34, knock: .14, wear: .0012, heavy: 1.1, gap: .28, load: 2.0, loud: 26, spread: .014, pellets: 1 },
  mauser: { name: 'Old Mauser', long: 1, gun: 1, as: 'shotgun', snd: 'crack', jolt: .12, bolt: 1, ammo: 'cart', mag: 5, mix: [1, 3], dmg: 158, reach: 42, knock: .82, wear: .0020, heavy: 1.3, gap: 1.10, load: 2.3, loud: 88, spread: .017, pellets: 1 },
  bora: { name: 'Bora sniper rifle', q: 'Bora', long: 1, gun: 1, as: 'rifle', snd: 'crack', jolt: .11, bolt: 1, ammo: 'cart', mag: 10, mix: [2, 5], dmg: 195, reach: 60, knock: .92, wear: .0008, heavy: 1.35, gap: 1.20, load: 2.2, loud: 90, spread: .0045, pellets: 1 },
  mp5: { name: 'MP5', long: 1, gun: 1, as: 'g3', auto: 1, snd: 'shot', jolt: .018, ammo: 'rounds', mag: 30, mix: [6, 16], dmg: 57, reach: 25, knock: .26, wear: .0007, heavy: 1.0, gap: .080, load: 1.7, loud: 54, spread: .030, pellets: 1 },
  ak47: { name: 'AK-47', long: 1, gun: 1, as: 'g3', auto: 1, snd: 'crack', jolt: .050, ammo: 'r39', mag: 30, mix: [5, 15], dmg: 100, reach: 36, knock: .52, wear: .0003, heavy: 1.2, gap: .105, load: 1.9, loud: 90, spread: .034, pellets: 1 },
  mpt55: { name: 'MPT-55 army rifle', q: 'MPT-55', long: 1, gun: 1, as: 'g3', auto: 1, snd: 'crack', jolt: .030, ammo: 'r556', mag: 30, mix: [5, 15], dmg: 88, reach: 42, knock: .44, wear: .0008, heavy: 1.1, gap: .085, load: 1.6, loud: 86, spread: .021, pellets: 1 },
  mpt76: { name: 'MPT-76 army rifle', q: 'MPT-76', long: 1, gun: 1, as: 'g3', auto: 1, snd: 'crack', jolt: .058, ammo: 'cart', mag: 20, mix: [4, 9], dmg: 124, reach: 44, knock: .62, wear: .0008, heavy: 1.25, gap: .095, load: 1.8, loud: 92, spread: .021, pellets: 1 },
};
// what he makes himself (crude.js)
Object.assign(MORE, CRUDE);
// what the first weapons can do besides: the same words as above
export const ALSO = { knife: { cut: 1, edge: 1, grip: 1 }, axe: { up: 1, two: 1, chop: 1, edge: 1, grip: 1 }, faxe: { up: 1, two: 1, chop: 1, edge: 1, grip: 1 }, bat: { two: 1, grip: 1 }, baton: { grip: 1, down: 1 }, pistol: { as: 'pistol', mix: [3, 8] }, shotgun: { as: 'shotgun', mix: [1, 1] }, rifle: { as: 'rifle', mix: [1, 3] }, g3: { as: 'g3', auto: 1, gap: .11, mix: [4, 12] } };
export const GOODS = {
  r765: ['7.65 mm rounds', 'ammo', .008], r38: ['.38 rounds', 'ammo', .015], r45: ['.45 rounds', 'ammo', .021], r22: ['.22 rounds', 'ammo', .004], r556: ['5.56 mm rounds', 'ammo', .012], r39: ['7.62 × 39 rounds', 'ammo', .017],
  gren: ['Hand grenade', 'ammo', .45], stun: ['Stun grenade', 'ammo', .30], smoke: ['Smoke grenade', 'ammo', .50], gunkit: ['Gun cleaning kit', 'tool', .35], driver: ['Screwdriver', 'tool', .12], screw: ['Screws', 'raw', .006],
  foul: ['Fouled spark plug', 'part', .06], mbatt: ['Motorcycle battery', 'part', 2.6], towrope: ['Tow rope', 'part', 2.2], sponge: ['Sponge', 'tool', .05], mflat: ['Flat motorcycle battery', 'part', 2.6], mchain: ['Drive chain', 'part', 1.4], carbv: ['Carburettor', 'part', 1.3], carba: ['Throttle body', 'part', .9],
  corn: ['Canned sweetcorn', 'food', .35], chick: ['Canned chickpeas', 'food', .45], dolma: ['Tinned dolma', 'food', .40], jam: ['Jar of jam', 'food', .45], halva: ['Halva', 'food', .30], soup: ['Packet soup', 'food', .07],
};
Object.assign(GOODS, STUFF, WARES);
// which ammunition is for what, in words
export const AMMO = ['rounds', 'r765', 'r38', 'r45', 'r22', 'r556', 'r39', 'cart', 'shells', 'arrow', 'arrowm', 'arrowf', 'bolt', 'boltm', 'boltf'];
// parts of machines and pieces of furniture, too big for a pocket. r, h: size on the ground. two: takes both arms. kg: empty, and for each unit inside
// what he builds himself. w, d: across and deep. hug: how far his hands are from the middle when he carries it. fix: too big to carry. flat: he can walk over it
export const MADE = {
  fchair: { n: 'Chair', r: .24, h: .46, w: .43, d: .43, hug: .215, two: 1, kg: [4.5, 0] }, flow: { n: 'Low table', r: .30, h: .405, w: .84, d: .48, hug: .33, two: 1, kg: [5.5, 0] }, ftable: { n: 'Table', r: .42, h: .75, w: 1.18, d: .72, hug: .40, two: 1, kg: [12, 0] }, fshelf: { n: 'Bookcase', r: .26, h: 1.15, w: .82, d: .30, hug: .40, two: 1, kg: [11, 0] },
  fcrate: { n: 'Storage crate', r: .46, h: .72, w: 1.20, d: .72, two: 1, fix: 1, kg: [24, 0] }, fward: { n: 'Wardrobe', r: .46, h: 1.96, w: 1.04, d: .56, two: 1, fix: 1, kg: [34, 0] }, fbunk: { n: 'Bunk bed', r: .52, h: 1.72, w: .98, d: 2.02, two: 1, fix: 1, kg: [44, 0] },
  fstove: { n: 'Wood stove', r: .34, h: .86, w: .62, d: .56, two: 1, fix: 1, kg: [38, 0] }, ffire: { n: 'Campfire', r: .42, h: .30, w: .84, d: .84, two: 1, fix: 1, kg: [6, 0] }, ffridge: { n: 'Fridge', r: .38, h: 1.52, w: .64, d: .62, two: 1, fix: 1, kg: [46, 0] }, fsolar: { n: 'Solar panel', r: .60, h: 1.10, w: 1.50, d: .90, two: 1, fix: 1, kg: [22, 0] },
  fboard: { n: 'Noticeboard', r: .30, h: 1.78, w: 1.02, d: .34, two: 1, fix: 1, kg: [14, 0] }, ftank: { n: 'Water tank', r: .56, h: 1.30, w: 1.06, d: 1.06, two: 1, fix: 1, kg: [30, 0] }, flant: { n: 'Oil lantern', r: .12, h: .36, w: .2, d: .2, kg: [.9, 0] },
  pet: { n: 'Animal', r: .2, h: .26, hug: .15, two: 1, kg: [5, 0] }, fbowl: { n: 'Water bowl', r: .13, h: .07, w: .26, d: .26, flat: 1, kg: [.5, 0] }, fpbed: { n: 'Pet bed', r: .34, h: .17, w: .82, d: .66, hug: .36, two: 1, flat: 1, kg: [3, 0] },
  fchest: { n: 'Chest of drawers', r: .34, h: .85, w: .86, d: .46, hug: .41, two: 1, kg: [16, 0] }, farm: { n: 'Armchair', r: .40, h: .60, w: .80, d: .76, hug: .38, two: 1, kg: [13, 0] }, fbed: { n: 'Bed', r: .50, h: .48, w: .92, d: 1.96, two: 1, fix: 1, kg: [26, 0] }, fbench: { n: 'Workbench', r: .45, h: .91, w: 1.56, d: .68, two: 1, fix: 1, kg: [30, 0] }, fwrack: { n: 'Weapon rack', r: .10, h: 1.80, w: 1.16, d: .16, two: 1, fix: 1, wall: 1, kg: [9, 0] }, fcab: { n: 'Gun cabinet', r: .30, h: 1.76, w: .74, d: .42, two: 1, fix: 1, kg: [38, 0] }, bedroll: { n: 'Bedroll', r: .35, h: .09, w: .70, d: 1.90, fix: 1, flat: 1, kg: [1.3, 0] },
};
export const BULK = {
  batt: { n: 'Car battery', r: .14, h: .235, kg: [13, 0] }, wheel: { n: 'Wheel', r: .31, h: .20, two: 1, kg: [16, 0] }, rad: { n: 'Radiator', r: .28, h: .40, two: 1, kg: [7, 0] }, mwheel: { n: 'Motorcycle wheel', r: .32, h: .12, two: 1, kg: [8, 0] }, gasb: { n: 'Gas bottle', r: .16, h: .58, max: 12, u: 'meals', kg: [10, .3] },
};
