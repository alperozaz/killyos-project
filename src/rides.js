// How each kind of motorcycle rides. Data only.
// n: what it is called, plugs: spark plugs, rev: how high the engine sings, kg, pull: m/s² at full throttle, top: where the pull is gone (drag takes it well before that), soft: how much sand, mud and grass hold it back (0 is not at all), eat: fuel, loud: how far it is heard, and how much more with the throttle open,
// elec: a starter motor, turn: how far the bars go at a crawl and at speed, base: between the axles, slow: m/s² of braking, lift: how readily the front comes up, wide: half its width where he stands beside it, four: four wheels, so it does not lean and has no stand
export const RIDES = {
  vtwin: { n: 'V-twin', plugs: 2, rev: 1, fits: 'a V-twin', kg: 270, pull: 6.2, top: 25, low: .55, soft: .85, eat: 1, loud: [24, .032, .03], smoke: [2.5, .8], turn: [.70, .065], base: 1.48, slow: 10.4, lift: .55, wide: 0, park: [1.38, .10, 0] },
  alpx: { n: 'Alp X', plugs: 1, rev: 1, fits: 'an Alp X', kg: 150, pull: 7.2, top: 50.5, low: .8, soft: .35, eat: .7, loud: [18, .022, .02], smoke: [1.2, .35], elec: 1, turn: [.70, .081], base: 1.48, slow: 10.4, lift: 1, wide: 0, park: [-.35, .35, 0] },
  sport: { n: 'Poyraz 800', plugs: 2, rev: 1.3, fits: 'a Poyraz', kg: 205, pull: 10.8, top: 79, low: .8, soft: 1.15, eat: 1.1, loud: [20, .026, .034], smoke: [1, .25], elec: 1, turn: [.58, .074], base: 1.46, slow: 11.8, lift: .9, wide: 0, park: [-.35, .35, 0] },
  quad: { n: 'Katır 500', plugs: 1, rev: 0.9, fits: 'a Katır', kg: 290, pull: 6.6, top: 30, low: .8, soft: .06, eat: .9, loud: [20, .026, .024], smoke: [1.4, .5], elec: 1, turn: [.60, .070], base: 1.24, slow: 9.2, lift: .4, wide: .30, four: 1, park: [-.35, .35, 0] },
};
export const ride = m => RIDES[m] || RIDES.vtwin;
