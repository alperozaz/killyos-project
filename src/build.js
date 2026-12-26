// Everything that can be built: what it costs, how much it takes, what it does. Pure data.
// block: solid (nobody passes), slow (only the dead push through), none
// sight: hides you. over: you can swing across it. cost, hp and seconds are per level
export const BUILD = {
  wall: { name: 'Plank wall', group: 'Walls', block: 'solid', sight: 1, h: 2.05, d: .14, lv: [{ cost: { plank: 4, nails: 8 }, hp: 240, t: 8 }, { name: 'Sheet-metal wall', cost: { sheet: 2, nails: 8 }, hp: 620, t: 7 }], note: 'Solid and blocks their sight' },
  gate: { name: 'Gate', group: 'Walls', block: 'solid', sight: 1, h: 2.05, d: .14, door: 1, lv: [{ cost: { plank: 4, nails: 8, scrap: 2 }, hp: 200, t: 9 }, { name: 'Sheet-metal gate', cost: { sheet: 2, nails: 6 }, hp: 520, t: 6 }], note: 'Wide enough for a motorcycle' },
  mesh: { name: 'Chain-link panel', group: 'Walls', block: 'solid', h: 1.95, d: .10, lv: [{ cost: { scrap: 3 }, hp: 170, t: 7 }, { name: 'Boarded chain-link', sight: 1, cost: { plank: 3, nails: 6 }, hp: 400, t: 6 }], note: 'They can see through it, and so can you' },
  low: { name: 'Barrier', group: 'Walls', block: 'solid', over: 1, h: .98, d: .34, lv: [{ cost: { plank: 2, nails: 4 }, hp: 130, t: 5 }], note: 'Swing over the top of it' },
  spikes: { name: 'Spikes', group: 'Traps', block: 'slow', over: 1, h: .9, d: .9, slow: .35, dps: 16, lv: [{ cost: { plank: 3, nails: 2 }, hp: 170, t: 7 }], note: 'They walk straight onto it' },
  wire: { name: 'Barbed wire', group: 'Traps', block: 'slow', over: 1, h: .8, d: .75, slow: .18, dps: 4, lv: [{ cost: { barb: 2, plank: 1 }, hp: 210, t: 6 }], note: 'Holds them where you can reach them' },
  cans: { name: 'Tin-can alarm', group: 'Traps', block: 'none', over: 1, h: .5, d: .2, lv: [{ cost: { tin: 3, wire: 1 }, hp: 40, t: 4 }], note: 'Rattles when something walks through' },
  lamp: { name: 'Work light', group: 'Yard', block: 'solid', over: 1, w: .5, h: 2.7, d: .5, light: 1, lv: [{ cost: { scrap: 2, bulb: 1, wire: 2 }, hp: 80, t: 7 }], note: 'Needs the generator running' },
  fire: { name: 'Burn barrel', group: 'Yard', block: 'solid', over: 1, w: .66, h: .9, d: .66, light: 1, lv: [{ cost: { scrap: 2, sheet: 1 }, hp: 160, t: 5 }], note: 'Light and company. Burns planks' },
  rain: { name: 'Rain collector', group: 'Yard', block: 'solid', w: 1.2, h: 1.7, d: 1.2, lv: [{ cost: { plank: 3, sheet: 1, nails: 6 }, hp: 140, t: 9 }], note: 'About 8 cups of water a day' },
  bed: { name: 'Vegetable bed', group: 'Yard', block: 'solid', over: 1, h: .5, d: 1.0, lv: [{ cost: { plank: 3, nails: 6 }, hp: 140, t: 7 }], note: 'Plant, water daily, dig up potatoes' },
  deck: { name: 'Deck', group: 'Yard', block: 'none', over: 1, flat: 1, h: .1, d: 2, lv: [{ cost: { plank: 4, nails: 8 }, hp: 200, t: 6 }], note: 'Boards underfoot. It starts to feel like home' },
  // not for sale, but it can be mended
  shutter: { hidden: 1, block: 'solid', sight: 1, w: 3.6, h: 2.3, d: .22, lv: [{ name: 'Roller shutter', cost: { sheet: 3, scrap: 3 }, hp: 600, t: 10 }] },
};
export const widthOf = t => BUILD[t].w ?? 2;
export const levelOf = s => BUILD[s.t].lv[(s.lv || 1) - 1];
export const nameOfPiece = s => levelOf(s).name || BUILD[s.t].name;


// the chain-link fence that came with the yard, panel by panel, with a gap where the gate was
export const YARD = { x0: -8.6, x1: 9.8, z0: -6.5, z1: 14.4, gate: [-3, 3] };
export function yardFence() {
  const { x0, x1, z0, z1, gate: [a, b] } = YARD, out = [], rail = (p, q, r) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l / 2.3); for (let i = 0; i < n; i++) { const k = (i + .5) / n; out.push({ t: 'mesh', x: +(p[0] + (q[0] - p[0]) * k).toFixed(3), z: +(p[1] + (q[1] - p[1]) * k).toFixed(3), r, w: +(l / n / 2).toFixed(4), lv: 1, hp: 170 }); } };
  rail([x0, z0], [x1, z0], 2); rail([x0, z0], [x0, z1], 3); rail([x1, z0], [x1, z1], 1); rail([x0, z1], [a, z1], 0); rail([b, z1], [x1, z1], 0); out[4].hp = 60; out[12].hp = 95; out[21].hp = 80; return out;
}
