// Single source of truth for the hero's rest pose (A-pose, facing +Z, metres).
// Used by the figure builder and by the rig, so they can never disagree.
const S = Math.sin(40 * Math.PI / 180), C = Math.cos(40 * Math.PI / 180);
export const UARM = 0.29, FARM = 0.262, HAND = 0.1;
const sh = [0.186, 1.468, -0.012];
const el = [sh[0] + S * UARM, sh[1] - C * UARM, sh[2]];
const wr = [el[0] + S * FARM, el[1] - C * FARM, sh[2]];
export const ARM_DIR = [S, -C, 0];          // left arm; mirror x for right
export const PALM_N = [-C, -S, 0];          // left palm normal (faces the thigh)
const along = (d, p = 0) => [wr[0] + S * d + PALM_N[0] * p, wr[1] - C * d + PALM_N[1] * p, wr[2]];
const L = {
  clav: ['chest', [0.035, 1.465, 0.0]],
  uarm: ['clav', sh],
  farm: ['uarm', el],
  hand: ['farm', wr],
  finA: ['hand', along(0.092, 0.002)],
  finB: ['finA', along(0.128, 0.004)],
  thumb: ['hand', [along(0.03)[0], along(0.03)[1], wr[2] + 0.028]],
  thigh: ['hips', [0.095, 0.945, 0.0]],
  shin: ['thigh', [0.112, 0.515, 0.012]],
  foot: ['shin', [0.122, 0.098, -0.022]],
  toe: ['foot', [0.134, 0.032, 0.098]],
};
export const BONES = [
  { name: 'hips', parent: null, pos: [0, 0.975, 0] },
  { name: 'spine', parent: 'hips', pos: [0, 1.08, -0.008] },
  { name: 'chest', parent: 'spine', pos: [0, 1.25, -0.012] },
  { name: 'neck', parent: 'chest', pos: [0, 1.515, -0.026] },
  { name: 'head', parent: 'neck', pos: [0, 1.615, -0.012] },
];
for (const [sfx, m] of [['L', 1], ['R', -1]])
  for (const [n, [p, q]] of Object.entries(L))
    BONES.push({ name: n + sfx, parent: L[p] ? p + sfx : p, pos: [q[0] * m, q[1], q[2]] });
// coat tails: three loose panels that hang from the hips
for (const [n, x, z] of [['tailB', 0, -.1], ['tailL', .13, .02], ['tailR', -.13, .02]]) BONES.push({ name: n, parent: 'hips', pos: [x, .95, z] });
// loose hair hangs from the back of the head
BONES.push({ name: 'hair', parent: 'head', pos: [0, 1.78, -.12] });
export const IDX = Object.fromEntries(BONES.map((b, i) => [b.name, i]));
