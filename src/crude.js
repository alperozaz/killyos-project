// What he makes himself to fight with: the tables. The shapes are in crudeparts.js, what flies and burns in bows.js.
// bow: it shoots something that can be seen flying. left: held in the left hand while the right one draws. both: takes two hands although it hangs at his side.
// kinds: what it shoots, the plain one first. v: metres a second at full draw. draw: seconds to get there. top: how high up his back it reaches. point: a thrust, not a swing.
// crude: it can jam however well it is kept, and burst when it is not
export const CRUDE = {
  bow: { name: 'Bow', long: 1, gun: 1, bow: 1, left: 1, as: 'bow', ammo: 'arrow', kinds: ['arrow', 'arrowm', 'arrowf'], mag: 1, mix: [0, 0], top: 1.74, dmg: 62, reach: 40, v: 40, draw: 1.15, knock: .20, wear: .006, heavy: 1, gap: .55, load: .5, loud: 5, spread: .042, jolt: 0, pellets: 1, snd: 'twang' },
  xbow: { name: 'Crossbow', long: 1, gun: 1, bow: 1, as: 'cross', ammo: 'bolt', kinds: ['bolt', 'boltm', 'boltf'], mag: 1, mix: [0, 0], dmg: 96, reach: 50, v: 54, knock: .42, wear: .005, heavy: 1.2, gap: .4, load: 3.6, loud: 8, spread: .018, jolt: .03, pellets: 1, snd: 'snap' },
  sling: { name: 'Slingshot', gun: 1, bow: 1, left: 1, both: 1, as: 'sling', ammo: 'stone', kinds: ['stone'], mag: 1, mix: [0, 0], dmg: 27, reach: 22, v: 29, draw: .55, knock: .10, wear: .006, heavy: 1, gap: .4, load: .4, loud: 4, spread: .052, jolt: 0, pellets: 1, snd: 'flick' },
  spear: { name: 'Spear', long: 1, two: 1, point: 1, as: 'spear', edge: 1, grip: 1, top: 2.12, dmg: 56, cast: 105, reach: 2.30, knock: .20, wear: .008, heavy: .95 },
  pipegun: { name: 'Pipe shotgun', q: 'Pipe gun', long: 1, gun: 1, crude: 1, as: 'shotgun', snd: 'boom', jolt: .13, ammo: 'shells', mag: 1, mix: [0, 0], dmg: 30, reach: 10, knock: .72, wear: .022, heavy: 1.2, gap: .6, load: 2.8, loud: 80, spread: .125, pellets: 7 },
};
// dmg: how the point multiplies the blow. frail: how often it snaps when it is pulled out again. fire: burns where it strikes, and is used up by that
export const SHOTS = {
  arrow: { n: 'wooden', dmg: 1, frail: .26 }, arrowm: { n: 'metal-tipped', dmg: 1.42, frail: .10 }, arrowf: { n: 'fire', dmg: .80, frail: 1, fire: 1 },
  bolt: { n: 'wooden', dmg: 1, frail: .22, short: 1 }, boltm: { n: 'metal-tipped', dmg: 1.38, frail: .08, short: 1 }, boltf: { n: 'fire', dmg: .80, frail: 1, fire: 1, short: 1 }, stone: { n: '', dmg: 1, blunt: 1 }, spear: { n: '', dmg: 1, frail: 0 },
};
export const STUFF = {
  arrow: ['Wooden arrow', 'ammo', .035], arrowm: ['Metal-tipped arrow', 'ammo', .05], arrowf: ['Fire arrow', 'ammo', .06], bolt: ['Wooden bolt', 'ammo', .03], boltm: ['Metal-tipped bolt', 'ammo', .045], boltf: ['Fire bolt', 'ammo', .05],
  stick: ['Straight stick', 'raw', .12], string: ['Strong string', 'raw', .02], feather: ['Feather', 'raw', .002],
  // for dogs, and for him
  tball: ['Tennis ball', 'raw', .058],
};
// any: it needs no bench, only a blade (cut) or his hands. know: what he has to be good at first, either of them, and how good. arm: a weapon on him that goes into it.
// back: the empty that is left over. fresh: how sound it comes out before his skill is added
const cut = 'Knife or saw';
export const CRAFTS = [
  { id: 'string', n: 2, name: 'Strong string, two', need: { rag: 1 }, tool: 'Bare hands', any: 1, t: 4, note: 'Twisted out of cloth. For bows, arrows and bindings' }, { id: 'stick', n: 4, name: 'Straight sticks, four', need: { plank: 1 }, tool: cut, any: 1, cut: 1, t: 4, note: 'Split off a plank. They also come off any tree' },
  { id: 'sling', name: 'Slingshot', need: { stick: 1, rubber: 1, rag: 1 }, tool: cut, any: 1, cut: 1, t: 6, fresh: .8, note: 'Shoots stones, almost without a sound' }, { id: 'spear', name: 'Spear', need: { plank: 1, scrap: 1, string: 1 }, tool: cut, any: 1, cut: 1, t: 8, fresh: .75, note: 'Keeps them at two metres. G throws it' },
  { id: 'bow', name: 'Bow', need: { plank: 1, string: 2 }, tool: cut, any: 1, cut: 1, t: 11, fresh: .7, note: 'Hold to draw, let go to shoot. They do not hear it' }, { id: 'arrow', n: 4, name: 'Wooden arrows, four', need: { stick: 4, feather: 4, string: 1 }, tool: cut, any: 1, cut: 1, t: 7, note: 'Points hardened in a flame. One in four snaps when it is pulled out' },
  { id: 'arrowm', n: 4, name: 'Metal-tipped arrows, four', need: { arrow: 4, scrap: 1 }, tool: 'Metal file', t: 7, know: { bow: .14, craft: .14 }, note: 'Go deeper and last longer' }, { id: 'arrowf', n: 4, name: 'Fire arrows, four', need: { arrow: 4, rag: 1, fuel: 1 }, back: 'ebot', tool: 'Bare hands', t: 5, know: { bow: .14, craft: .20 }, note: 'Set alight whatever they strike. Not in the rain' },
  { id: 'xbow', name: 'Crossbow', need: { plank: 2, scrap: 2, string: 2, wire: 1, nails: 4 }, tool: 'Hand saw', t: 16, fresh: .72, know: { bow: .34, craft: .34 }, note: 'Slow to span, then ready for as long as he likes' }, { id: 'bolt', n: 6, name: 'Wooden bolts, six', need: { stick: 4, feather: 3, string: 1 }, tool: cut, any: 1, cut: 1, t: 7, know: { bow: .34, craft: .34 }, note: 'For the crossbow' },
  { id: 'boltm', n: 6, name: 'Metal-tipped bolts, six', need: { bolt: 6, scrap: 1 }, tool: 'Metal file', t: 7, know: { bow: .34, craft: .34 }, note: 'Go through a vest' }, { id: 'boltf', n: 4, name: 'Fire bolts, four', need: { bolt: 4, rag: 1, fuel: 1 }, back: 'ebot', tool: 'Bare hands', t: 5, know: { bow: .34, craft: .34 }, note: 'Set alight whatever they strike. Not in the rain' },
  { id: 'pipegun', name: 'Pipe shotgun', arm: 'pipe', need: { plank: 1, nails: 4, wire: 1, tape: 1 }, tool: 'Hand drill', t: 15, fresh: .62, know: { craft: .34, mech: .34 }, note: 'One shell at a time, everywhere at once. It jams, and a worn one can burst in his hands' }, { id: 'bomb', name: 'Petrol bomb', need: { fuel: 1, rag: 1 }, tool: 'Bare hands', any: 1, t: 2.5, note: 'Burns where it breaks. Rain puts it out' },
];
// what each thing is for, in one line (uses.js)
export const SAYS = {
  arrow: 'For the bow. It can be pulled out and used again, until it snaps', arrowm: 'For the bow. Goes deeper than a wooden one and seldom snaps', arrowf: 'For the bow. Sets them and the ground alight. Rain puts it out', bolt: 'For the crossbow', boltm: 'For the crossbow. Goes through a vest', boltf: 'For the crossbow. Sets them and the ground alight. Rain puts it out',
  stick: 'For arrows, bolts and a slingshot, and to throw for a dog', tball: 'Thrown, it hops a long way, and a dog brings it back', string: 'For bows, arrows and bindings', feather: 'Keeps an arrow straight. Pillows are full of them, and gulls drop them on the beach',
};
// where the makings lie besides: more lines for the tables of shops and houses (goods.js, home.js)
export const FINDS = { timber: [['stick', .45, 8]], camp: [['arrow', .22, 6], ['string', .35, 2]], sports: [['tball', .55, 3], ['arrow', .20, 5], ['arrowm', .08, 4]], craft: [['string', .60, 3], ['feather', .45, 8], ['stick', .35, 6]], boat: [['string', .50, 3]], h_bench: [['tball', .10], ['string', .30, 2]], h_shelf: [['tball', .08], ['string', .22, 2], ['stick', .12, 6]], h_chest: [['tball', .05], ['string', .08]] };
