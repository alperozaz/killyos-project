// Everything that can be built: what it costs, how much it takes, what it does. Pure data.
// block: solid (nobody passes), slow (only the dead push through), none
// sight: hides you. over: you can swing across it. cost, hp and seconds are per level
// tab: where the building screen lists it. at: 'cell' lies on a square of the plan, 'edge' stands on the line between two; without it, wherever he likes
// hold: carries a floor or a roof above it. at0: how good a carpenter he has to be before he works it out for himself
const { min, max } = Math;
export const ST = 2.5, CELL = 2;
export const BUILD = {
  wall: { name: 'Plank wall', tab: 'def', group: 'Walls', block: 'solid', sight: 1, h: 2.05, d: .14, lv: [{ cost: { plank: 4, nails: 8 }, hp: 240, t: 8 }, { name: 'Sheet-metal wall', cost: { sheet: 2, nails: 8 }, hp: 620, t: 7 }], note: 'Solid and blocks their sight' },
  gate: { name: 'Gate', tab: 'def', group: 'Walls', block: 'solid', sight: 1, h: 2.05, d: .14, door: 1, lv: [{ cost: { plank: 4, nails: 8, scrap: 2 }, hp: 200, t: 9 }, { name: 'Sheet-metal gate', cost: { sheet: 2, nails: 6 }, hp: 520, t: 6 }], note: 'Wide enough for a motorcycle' },
  mesh: { name: 'Chain-link panel', tab: 'def', group: 'Walls', block: 'solid', h: 1.95, d: .10, lv: [{ cost: { scrap: 3 }, hp: 170, t: 7 }, { name: 'Boarded chain-link', sight: 1, cost: { plank: 3, nails: 6 }, hp: 400, t: 6 }], note: 'They can see through it, and so can you' },
  low: { name: 'Barrier', tab: 'def', group: 'Walls', block: 'solid', over: 1, h: .98, d: .34, lv: [{ cost: { plank: 2, nails: 4 }, hp: 130, t: 5 }], note: 'Swing over the top of it' },
  spikes: { name: 'Spikes', tab: 'def', group: 'Traps', block: 'slow', over: 1, h: .9, d: .9, slow: .35, dps: 16, lv: [{ cost: { plank: 3, nails: 2 }, hp: 170, t: 7 }], note: 'They walk straight onto it' },
  wire: { name: 'Barbed wire', tab: 'def', group: 'Traps', block: 'slow', over: 1, h: .8, d: .75, slow: .18, dps: 4, lv: [{ cost: { barb: 2, plank: 1 }, hp: 210, t: 6 }], note: 'Holds them where you can reach them' },
  cans: { name: 'Tin-can alarm', tab: 'def', group: 'Traps', block: 'none', over: 1, h: .5, d: .2, lv: [{ cost: { tin: 3, wire: 1 }, hp: 40, t: 4 }], note: 'Rattles when something walks through' },
  lamp: { name: 'Work light', tab: 'light', group: 'Yard', block: 'solid', over: 1, w: .5, h: 2.7, d: .5, light: 1, lv: [{ cost: { scrap: 2, bulb: 1, wire: 2 }, hp: 80, t: 7 }], note: 'Needs the generator running' },
  fire: { name: 'Burn barrel', tab: 'light', group: 'Yard', block: 'solid', over: 1, w: .66, h: .9, d: .66, light: 1, lv: [{ cost: { scrap: 2, sheet: 1 }, hp: 160, t: 5 }], note: 'Light and company. Burns planks' },
  rain: { name: 'Rain collector', tab: 'farm', group: 'Yard', block: 'solid', w: 1.2, h: 1.7, d: 1.2, lv: [{ cost: { plank: 3, sheet: 1, nails: 6 }, hp: 140, t: 9 }], note: 'About 8 cups of water a day' },
  bed: { name: 'Vegetable bed', tab: 'farm', group: 'Yard', block: 'solid', over: 1, h: .5, d: 1.0, lv: [{ cost: { plank: 3, nails: 6 }, hp: 140, t: 7 }], note: 'Plant, water daily, dig up potatoes' },
  deck: { name: 'Deck', tab: 'build', group: 'Yard', block: 'none', over: 1, flat: 1, h: .1, d: 2, lv: [{ cost: { plank: 4, nails: 8 }, hp: 200, t: 6 }], note: 'Boards underfoot. It starts to feel like home' },
  // ---------- a house of his own ----------
  floor: { name: 'Floor', tab: 'build', at: 'cell', flat: 2, block: 'none', h: .14, d: 2, lv: [{ cost: { plank: 4, nails: 8 }, hp: 260, t: 7 }], note: 'Lies level on any slope. On top of walls it is the floor of the next storey' },
  hwall: { name: 'House wall', tab: 'build', at: 'edge', hold: 1, block: 'solid', sight: 1, h: 2.42, d: .14, lv: [{ cost: { plank: 5, nails: 10 }, hp: 300, t: 9 }, { name: 'House wall, metal-clad', cost: { sheet: 2, nails: 8 }, hp: 720, t: 7 }], note: 'Stands on the edge of a floor and carries a roof' },
  hdoor: { name: 'Door', tab: 'build', at: 'edge', hold: 1, block: 'solid', sight: 1, h: 2.42, d: .14, door: 1, lv: [{ cost: { plank: 5, nails: 10, scrap: 2 }, hp: 230, t: 11 }, { name: 'Door, metal-clad', cost: { sheet: 1, nails: 6 }, hp: 560, t: 6 }], note: 'A wall with a door in it' },
  hwin: { name: 'Barred window', tab: 'build', at: 'edge', hold: 1, block: 'solid', see: 1, h: 2.42, d: .14, at0: .10, lv: [{ cost: { plank: 4, nails: 8, scrap: 2 }, hp: 240, t: 10 }, { name: 'Boarded window', sight: 1, cost: { plank: 2, nails: 4 }, hp: 420, t: 4 }], note: 'Light and a look outside. Nothing climbs through the bars' },
  hframe: { name: 'Open frame', tab: 'build', at: 'edge', hold: 1, block: 'posts', h: 2.42, d: .14, lv: [{ cost: { plank: 3, nails: 6 }, hp: 200, t: 6 }], note: 'Two posts and a beam: carries a roof, and he walks through' },
  roof: { name: 'Roof', tab: 'build', at: 'cell', flat: 2, block: 'none', h: .16, d: 2, lv: [{ cost: { plank: 3, sheet: 1, nails: 8 }, hp: 260, t: 8 }], note: 'Keeps the rain out. He can stand on it' },
  stairs: { name: 'Stairs', tab: 'build', at: 'edge', block: 'stairs', h: 2.5, w: 1.9, d: 4, at0: .06, lv: [{ cost: { plank: 12, nails: 26 }, hp: 260, t: 14 }], note: 'Up to the next floor, two squares long. Leave the squares above it open' },
  ramp: { name: 'Ramp', tab: 'build', group: 'Yard', block: 'solid', over: 1, w: 2.6, h: 1.1, d: 4, lv: [{ cost: { plank: 9, nails: 22 }, hp: 300, t: 12 }], note: 'Boards for a jump. Come at the low end with a run-up' },
  steps: { name: 'Steps', tab: 'build', at: 'edge', block: 'stairs', h: 1, w: 1.5, d: 1.5, lv: [{ cost: { plank: 3, nails: 8 }, hp: 160, t: 6 }], note: 'From the ground up to a floor' },
  rail: { name: 'Railing', tab: 'build', at: 'edge', block: 'solid', over: 1, h: .98, d: .1, lv: [{ cost: { plank: 2, nails: 4 }, hp: 110, t: 4 }], note: 'So that he does not walk off the edge' },
  // ---------- for vehicles ----------
  dgate: { name: 'Wide gate', tab: 'garage', group: 'Walls', block: 'solid', sight: 1, w: 4, h: 2.05, d: .14, door: 1, at0: .06, lv: [{ cost: { plank: 8, nails: 18, scrap: 4 }, hp: 320, t: 14 }, { name: 'Wide gate, metal-clad', cost: { sheet: 4, nails: 12 }, hp: 780, t: 10 }], note: 'Four metres. A lorry fits through' },
  garage: { name: 'Garage', tab: 'garage', block: 'garage', w: 6.6, h: 3.05, d: 7.4, lv: [
    { name: 'Garage: slab and frame', cost: { plank: 16, nails: 50, pipe: 2 }, hp: 600, t: 30 }, { name: 'Garage: walls', cost: { plank: 28, nails: 90 }, hp: 1200, t: 40 },
    { name: 'Garage: roof', cost: { plank: 16, sheet: 12, nails: 40 }, hp: 1700, t: 36 }, { name: 'Garage', cost: { sheet: 8, scrap: 12, wire: 4, nails: 20 }, hp: 2400, t: 32 }], note: 'A workshop of his own, in four stages: slab and frame, walls, roof, roller door. Work on vehicles there as in any garage' },
  // not for sale, but it can be mended
  shutter: { hidden: 1, block: 'solid', sight: 1, w: 3.6, h: 2.3, d: .22, lv: [{ name: 'Roller shutter', cost: { sheet: 3, scrap: 3 }, hp: 600, t: 10 }] },
};
export const widthOf = t => BUILD[t].w ?? 2;
// ---------- what a piece is made of, for whoever bumps into it, walks on it or looks past it ----------
// each: [u0, v0, u1, v1, bottom, top, see-through], measured from its middle, its front towards +v
const T = .07;
export function rectsOf(s) {
  const B = BUILD[s.t], w = widthOf(s.t) * (s.w || 1) / 2, h = B.h, lv = s.lv || 1; if (B.block === 'none') return []; const see = !(B.sight || B.lv[lv - 1].sight) || h < 1.4 ? 1 : 0;
  if (B.block === 'posts') return [[-1, -T, -.86, T, 0, h, 1], [.86, -T, 1, T, 0, h, 1]];
  if (s.t === 'hdoor') return [[-1, -T, -.5, T, 0, h, 0], [.5, -T, 1, T, 0, h, 0], s.o ? [-.56, min(0, s.o * .98), -.48, max(0, s.o * .98), 0, 2.02, 0] : [-.5, -T, .5, T, 0, h, 0]];
  if (s.o && (s.t === 'gate' || s.t === 'dgate')) { const L = s.t === 'gate' ? [[-.87, 1.70]] : [[-1.88, 1.86], [1.88, 1.86]]; return [[-w - .01, -T, -w + .13, T, 0, h, 1], [w - .13, -T, w + .01, T, 0, h, 1], ...L.map(([e, l]) => [e - .05, min(0, s.o * l), e + .05, max(0, s.o * l), 0, h, see])]; }
  if (s.t === 'stairs') return [...[[-1.05, 0], [0, 1.05]].flatMap(([a, b]) => { const y = b / 4 * ST + ST / 2 + .4; return [[-.96, a, -.88, b, 0, y, 1], [.88, a, .96, b, 0, y, 1]]; }), [-.96, 1.9, .96, 2, 0, ST - .3, 1]];
  if (s.t === 'steps') return []; if (s.t === 'ramp') return [[-w, 1.84, w, 2, 0, .6, 1], [-w, .2, -w + .08, 2, 0, .5, 1], [w - .08, .2, w, 2, 0, .5, 1]];
  if (s.t === 'garage') { if (lv < 2) return [[-w, -3.7, -w + .2, -3.5], [w - .2, -3.7, w, -3.5], [-w, 3.5, -w + .2, 3.7], [w - .2, 3.5, w, 3.7], [-w, -.1, -w + .2, .1], [w - .2, -.1, w, .1]].map(q => [...q, 0, h, 1]); const L = [[-w, -3.7, -w + .14, 3.7], [w - .14, -3.7, w, 3.7], [-w, -3.7, w, -3.56], [-w, 3.56, -1.9, 3.7], [1.9, 3.56, w, 3.7]]; if (lv > 3 && !s.o) L.push([-1.9, 3.58, 1.9, 3.68]); return L.map(q => [...q, 0, h, 0]); }
  return [[-w, -B.d / 2, w, B.d / 2, 0, h, see]];
}
// what can be stood on: [u0, v0, u1, v1, height at v0, height at v1]
export function platesOf(s) { if (s.t === 'floor') return [[-1.02, -1.02, 1.02, 1.02, 0, 0]]; if (s.t === 'roof') return [[-1.04, -1.04, 1.04, 1.04, .09, .09]]; if (s.t === 'stairs') return [[-1.0, -2.05, 1.0, 2.05, 0, ST]]; if (s.t === 'ramp') return [[-1.3, -2.15, 1.3, 2, .01, 1.1]]; if (s.t === 'steps') return [[-.75, -.05, .75, 1.5, s.h || .5, .02]]; if (s.t === 'garage') return (s.lv || 1) > 2 ? [[-3.3, -3.7, 3.3, 3.7, .02, .02], [-3.4, -3.8, 3.4, 3.8, 3.05, 3.05]] : [[-3.3, -3.7, 3.3, 3.7, .02, .02]]; return []; }
export const covers = s => s.t === 'roof' || s.t === 'floor' || s.t === 'garage' && s.lv > 2;
export const levelOf = s => BUILD[s.t].lv[(s.lv || 1) - 1];
// what opens and shuts, and what to say about it
export const opens = s => /^(gate|hdoor|dgate)$/.test(s.t) || s.t === 'garage' && s.lv > 3;
export const doorWord = s => { const n = { gate: 'gate', dgate: 'gates', hdoor: 'door', garage: 'garage door' }[s.t]; return `${s.o ? s.t === 'garage' ? 'Pull down' : 'Close' : s.t === 'garage' ? 'Roll up' : 'Open'} the ${n}`; };
export const nameOfPiece = s => levelOf(s).name || BUILD[s.t].name;


// the chain-link fence that came with the yard, panel by panel, with a gap where the gate was
export const YARD = { x0: -8.6, x1: 9.8, z0: -6.5, z1: 14.4, gate: [-3, 3] };
export function yardFence() {
  const { x0, x1, z0, z1, gate: [a, b] } = YARD, out = [], rail = (p, q, r) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l / 2.3); for (let i = 0; i < n; i++) { const k = (i + .5) / n; out.push({ t: 'mesh', x: +(p[0] + (q[0] - p[0]) * k).toFixed(3), z: +(p[1] + (q[1] - p[1]) * k).toFixed(3), r, w: +(l / n / 2).toFixed(4), lv: 1, hp: 170 }); } };
  rail([x0, z0], [x1, z0], 2); rail([x0, z0], [x0, z1], 3); rail([x1, z0], [x1, z1], 1); rail([x0, z1], [a, z1], 0); rail([b, z1], [x1, z1], 0); out[4].hp = 60; out[12].hp = 95; out[21].hp = 80; return out;
}
