// Where he comes round after dying: the hospital in Kilyos, a small clinic in each of the villages, or a bed of his own.
import { shore } from './sim.js';
import { OURS } from './share.js';
export { REST } from './share.js';
// the middle of its front
export const WARD = [-24, -1.6];
// where the beds stand: where he lies [x, y, z, which way], where a friend stands [x, z, which way], and the floor. tools/beds.js works them out from the building
export const BEDS = [[-19.27, .201, 1.42, -1.361, -19.44, .63, .21, 0], [-25.13, .201, -9.6, 3.351, -24.32, -9.77, -1.36, 0], [-13.16, .201, 4.75, .209, -13.97, 4.92, 1.78, 0], [-15.72, .201, 5.85, -1.361, -15.89, 5.04, .21, 0], [-14.4, .201, 1.53, 1.78, -14.23, 2.35, -2.93, 0], [-17.34, 3.251, -12.27, 1.78, -17.16, -11.46, -2.93, 1], [-23.22, 3.251, -3.97, -1.361, -23.39, -4.78, .21, 1], [-20.33, 3.251, -1.01, .209, -21.15, -.84, 1.78, 1], [-23.13, 3.251, -2.84, 1.78, -22.96, -2.03, -2.93, 1], [-15.34, 3.251, 5.77, -1.361, -15.52, 4.96, .21, 1], [-15.87, 3.251, 3.32, 1.78, -15.69, 4.13, -2.93, 1], [-18.71, 6.301, -10.4, -1.361, -18.89, -11.21, .21, 2], [-22.5, 6.301, 2.77, 3.351, -21.69, 2.6, -1.36, 2], [-19.69, 6.301, 2.02, .209, -20.5, 2.19, 1.78, 2], [-15.51, 6.301, -6.31, .209, -16.32, -6.13, 1.78, 2], [-14.47, 6.301, 1.2, -1.361, -14.65, .38, .21, 2], [-16.76, 6.301, -.86, 1.78, -16.58, -.05, -2.93, 2], [-19.92, .421, -4.51, 3.351, -19.18, -4.67, -1.36, 0], [-19.08, .421, -.6, 3.351, -18.35, -.76, -1.36, 0], [-14.22, .421, -.6, .209, -14.96, -.44, 1.78, 0], [-24.68, .421, -7.14, 3.351, -23.94, -7.3, -1.36, 0], [-22.21, .421, 4.5, 3.351, -21.47, 4.34, -1.36, 0]];
// the clinics have theirs worked out when somebody is brought in (death.js)
export const WARDS = [{ n: 'Kilyos Hospital', x: WARD[0], z: WARD[1], beds: BEDS }, { n: 'Demirciköy clinic', x: -1771.9, z: 927 }, { n: 'Gümüşdere clinic', x: 1044.8, z: -4421.4 }, { n: 'Kısırkaya clinic', x: 2930.7, z: -4310.2 }, { n: 'Uskumruköy clinic', x: -390.6, z: -3510.7 }];
export const wardBy = (x, z) => WARDS.reduce((a, b) => Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a);

// how long the body lies where it fell before they have it in bed
export const TAKEN = 3.4;
// what death does not take: what he has learnt, where he fell, which bed is his, and the cats that know him
export const KEPT = ['skills', 'known', 'patches', 'lost', 'bed', 'cats'];
export const kept = s => Object.fromEntries(KEPT.filter(k => s[k] !== undefined).map(k => [k, s[k]]));
// up again: nothing on him, weak and sore, but what he knew he still knows
export function anew(s) {
  const p = shore(); for (const k in s) if (!OURS.includes(k) && !KEPT.includes(k)) delete s[k]; for (const k in p) if (!OURS.includes(k) && !KEPT.includes(k)) s[k] = p[k];
  Object.assign(s, { bag: {}, slots: [null, null, null, null], stash: [], lug: null, wounds: [], hp: .42, wet: 0, shore: 0, born: s.day }); s.cur ??= 0; Object.assign(s.needs, { pain: .28, tired: .25, hunger: .30, thirst: .34, exertion: .2, stress: .2 }); return s;
}
