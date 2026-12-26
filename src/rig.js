// Runtime rig. Animations write high-level controls (hips, spine, foot and hand
// targets); solve() turns them into bone rotations with two-bone IK, so feet
// stay planted and hands really hold what they are holding.
import * as THREE from 'three';
import { BONES, IDX, ARM_DIR, PALM_N } from './skeleton.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const rest = BONES.map(b => V(...b.pos)), par = BONES.map(b => b.parent ? IDX[b.parent] : -1);

const D = {
  hipX: 0, hipY: 0, hipZ: 0, hipRX: 0, hipRY: 0, hipRZ: 0, spRX: 0, spRY: 0, spRZ: 0, hdRX: 0, hdRY: 0, hdRZ: 0, breath: 0,
};
for (const s of 'LR') Object.assign(D, {
  ['f' + s + 'x']: .115, ['f' + s + 'y']: .098, ['f' + s + 'z']: -.02, ['f' + s + 'p']: 0, ['f' + s + 'w']: .16, ['f' + s + 'r']: 0, ['f' + s + 't']: 0, ['k' + s]: .16,
  ['cl' + s]: 0, ['cf' + s]: 0,
  ['h' + s + 'x']: .035, ['h' + s + 'y']: -.525, ['h' + s + 'z']: .035, ['e' + s + 'x']: .45, ['e' + s + 'y']: 0, ['e' + s + 'z']: -1,
  ['t' + s]: .35, ['w' + s]: .08, ['v' + s]: 0, ['c' + s]: .38, ['th' + s]: .3,
  ['o' + s]: 0, ['o' + s + 'x']: 0, ['o' + s + 'y']: 1, ['o' + s + 'z']: .3,
  ['q' + s]: 0, ['fd' + s + 'x']: 0, ['fd' + s + 'y']: 0, ['fd' + s + 'z']: 1, ['td' + s + 'x']: 0, ['td' + s + 'y']: 1, ['td' + s + 'z']: 0,
});
export const KEYS = Object.keys(D);
export const newPose = () => ({ ...D });
export const resetPose = p => Object.assign(p, D);
export function mixPose(out, a, b, t, filter) { for (const k of KEYS) { const u = filter ? t * filter(k) : t; out[k] = a[k] + (b[k] - a[k]) * u; } return out; }
// 1 for controls above the waist, 0 below: lets a swing play over a walk
export const upper = k => /^(sp|hd|cl|cf|h[LR]|e[LR]|t[LR]|w[LR]|v[LR]|c[LR]|o[LR]|q[LR]|fd|td)/.test(k) ? 1 : 0;

const _m = new THREE.Matrix4(), a1 = V(), a2 = V(), a3 = V(), qa = Q(), qb = Q(), e = new THREE.Euler();
// rotation whose x axis = dir and whose xy plane contains `side`
function basis(q, dir, side) { a1.copy(dir).normalize(); a3.crossVectors(a1, side).normalize(); a2.crossVectors(a3, a1); return q.setFromRotationMatrix(_m.makeBasis(a1, a2, a3)); }
const eq = (q, x, y, z, o = 'YXZ') => q.setFromEuler(e.set(x, y, z, o));

export class Rig {
  constructor() {
    this.bones = BONES.map(b => { const o = new THREE.Bone(); o.name = b.name; return o; });
    BONES.forEach((b, i) => { const o = this.bones[i]; if (b.parent) { this.bones[par[i]].add(o); o.position.subVectors(rest[i], rest[par[i]]); } else o.position.copy(rest[i]); });
    this.root = this.bones[0]; this.g = BONES.map(Q); this.p = rest.map(v => v.clone());
    const inv = rest.map(v => new THREE.Matrix4().makeTranslation(-v.x, -v.y, -v.z));
    this.skeleton = new THREE.Skeleton(this.bones, inv);
    this.sock = {};
    this.limb = {};
    for (const [s, m] of [['L', 1], ['R', -1]]) {
      const arm = V(ARM_DIR[0] * m, ARM_DIR[1], 0), palm = V(PALM_N[0] * m, PALM_N[1], 0);
      const h = new THREE.Object3D(); h.position.copy(arm).multiplyScalar(.082).addScaledVector(palm, .026); this.bones[IDX['hand' + s]].add(h); this.sock[s] = h;
      const mk = (a, b, c, pole) => { const A = rest[IDX[a + s]], B = rest[IDX[b + s]], C = rest[IDX[c + s]]; const d1 = B.clone().sub(A), d2 = C.clone().sub(B); return { i: IDX[a + s], j: IDX[b + s], k: IDX[c + s], l1: d1.length(), l2: d2.length(), r1: basis(Q(), d1, pole).invert(), r2: basis(Q(), d2, pole).invert() }; };
      this.limb['arm' + s] = mk('uarm', 'farm', 'hand', V(0, 0, -1)); this.limb['leg' + s] = mk('thigh', 'shin', 'foot', V(0, 0, 1));
      Object.assign(this.limb['arm' + s], { arm, palm, m, hr: basis(Q(), arm, V(0, 0, 1)).invert() });
    }
    this.t = V(); this.pole = V(); this.v = V(); this.inset = 0;
  }
  // narrower shoulders: bring both shoulder joints in by d metres
  shoulders(d) { this.inset = d; for (const [s, m] of [['L', 1], ['R', -1]]) { const i = IDX['uarm' + s]; this.bones[i].position.x = rest[i].x - rest[par[i]].x - d * m; } }
  place(n) { const i = IDX[n], q = par[i]; this.p[i].subVectors(rest[i], rest[q]); if (this.inset && n.startsWith('uarm')) this.p[i].x -= this.inset * Math.sign(rest[i].x); this.p[i].applyQuaternion(this.g[q]).add(this.p[q]); return i; }
  ik(L, target, pole) {
    const A = this.p[L.i], B = this.p[L.j], C = this.p[L.k], { l1, l2 } = L, dir = this.v.subVectors(target, A);
    let d = dir.length(); dir.divideScalar(d || 1); d = Math.min(Math.max(d, Math.abs(l1 - l2) + .02), (l1 + l2) * .9992);
    const x = (d * d + l1 * l1 - l2 * l2) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    B.copy(A).addScaledVector(dir, x).addScaledVector(pole, h); C.copy(A).addScaledVector(dir, d);
    basis(this.g[L.i], a1.subVectors(B, A).clone(), pole).multiply(L.r1); basis(this.g[L.j], a1.subVectors(C, B).clone(), pole).multiply(L.r2);
  }
  solve(p) {
    const g = this.g, P = this.p, I = IDX;
    P[0].set(p.hipX, p.hipY, p.hipZ).add(rest[0]); eq(g[0], p.hipRX, p.hipRY, p.hipRZ);
    const chain = (n, f, x, y, z) => { const i = this.place(n); g[i].copy(g[par[i]]).multiply(eq(qa, x * f, y * f, z * f)); };
    chain('spine', .45, p.spRX, p.spRY, p.spRZ); chain('chest', .55, p.spRX + p.breath * .5, p.spRY, p.spRZ);
    chain('neck', .4, p.hdRX - p.breath * .4, p.hdRY, p.hdRZ); chain('head', .6, p.hdRX, p.hdRY, p.hdRZ);
    const chest = g[I.chest];
    for (const s of ['L', 'R']) {
      const leg = this.limb['leg' + s], arm = this.limb['arm' + s], m = arm.m;
      // leg
      this.place('thigh' + s); this.t.set(p['f' + s + 'x'] * m, p['f' + s + 'y'], p['f' + s + 'z']);
      this.pole.set(p['k' + s] * m, 0, 1).applyQuaternion(eq(qa, 0, p.hipRY * .6 + p['f' + s + 'w'] * m * .4, 0));
      // lying down, the knees point at the sky or the floor instead of forward
      const ly = Math.min(1, Math.max(0, (Math.abs(p.hipRX) - .7) / .5)); if (ly > 0) { this.pole.lerp(this.v.set(p['k' + s] * m, -Math.sign(p.hipRX), .2), ly); }
      this.ik(leg, this.t, this.pole);
      eq(g[leg.k], p['f' + s + 'p'], p['f' + s + 'w'] * m, p['f' + s + 'r'] * m);
      const toe = this.place('toe' + s); g[toe].copy(g[leg.k]).multiply(eq(qa, p['f' + s + 't'], 0, 0));
      // arm
      const c = this.place('clav' + s); g[c].copy(chest).multiply(eq(qa, 0, -p['cf' + s] * m, (p['cl' + s] + p.breath * .6) * m)); this.place('uarm' + s);
      this.t.set((rest[I['uarm' + s]].x * m - this.inset + p['h' + s + 'x']) * m, rest[I['uarm' + s]].y + p['h' + s + 'y'], rest[I['uarm' + s]].z + p['h' + s + 'z']).sub(rest[I.chest]).applyQuaternion(chest).add(P[I.chest]);
      this.t.lerp(this.v.set(p['o' + s + 'x'], p['o' + s + 'y'], p['o' + s + 'z']), p['o' + s]);
      this.pole.set(p['e' + s + 'x'] * m, p['e' + s + 'y'], p['e' + s + 'z']).applyQuaternion(chest);
      this.ik(arm, this.t, this.pole);
      const f = g[arm.j], hq = g[arm.k];
      hq.copy(f).multiply(qa.setFromAxisAngle(arm.arm, p['t' + s] * m)).multiply(qa.setFromAxisAngle(this.v.set(0, 0, 1), -p['w' + s] * m)).multiply(qa.setFromAxisAngle(arm.palm, p['v' + s] * m));
      if (p['q' + s] > .001) { basis(qb, V(p['fd' + s + 'x'], p['fd' + s + 'y'], p['fd' + s + 'z']), V(p['td' + s + 'x'], p['td' + s + 'y'], p['td' + s + 'z'])).multiply(arm.hr); hq.slerp(qb, p['q' + s]); }
      // share the wrist twist with the forearm so the cuff does not candy-wrap
      qa.copy(f).invert().multiply(hq); const tw = 2 * Math.atan2(qa.x * arm.arm.x + qa.y * arm.arm.y, qa.w), wrap = Math.atan2(Math.sin(tw), Math.cos(tw));
      f.multiply(qb.setFromAxisAngle(arm.arm, wrap * .5));
      const cu = p['c' + s], ax = this.v.set(0, 0, 1);
      const fa = this.place('finA' + s); g[fa].copy(hq).multiply(qa.setFromAxisAngle(ax, -cu * 1.45 * m)); const fb = this.place('finB' + s); g[fb].copy(g[fa]).multiply(qa.setFromAxisAngle(ax, -cu * 1.75 * m));
      const th = this.place('thumb' + s); g[th].copy(hq).multiply(qa.setFromAxisAngle(arm.arm, p['th' + s] * 1.0 * m)).multiply(qa.setFromAxisAngle(ax, -p['th' + s] * .5 * m));
    }
    // coat tails follow the legs, trail in the wind, and drape over a seat
    qb.copy(g[0]).invert(); const fw = s => { a1.set(0, -1, 0).applyQuaternion(g[I['thigh' + s]]).applyQuaternion(qb); return Math.atan2(a1.z, -a1.y); }, fl = fw('L'), fr = fw('R'), sit = f => { const u = Math.min(1, Math.max(0, (f - .7) / .5)); return u * u * (3 - 2 * u); }, W = this.wind || 0, sb = (sit(fl) + sit(fr)) / 2;
    for (const [n, x, z] of [['tailB', (Math.max(0, -fl, -fr) * .85 + .06) * (1 - sb) + 1.0 * sb + W, 0], ['tailL', -fl * .8 * (1 - sit(fl)) - .3 * sit(fl) + W * .5, .10 + .35 * sit(fl)], ['tailR', -fr * .8 * (1 - sit(fr)) - .3 * sit(fr) + W * .5, -.10 - .35 * sit(fr)]]) { const i = this.place(n); g[i].copy(g[0]).multiply(eq(qa, x, 0, z)); }
    // long hair hangs straight down when the head tips, and streams out in the wind
    const hi = this.place('hair'), tip = Math.asin(Math.max(-1, Math.min(1, -a1.set(0, 0, 1).applyQuaternion(g[I.head]).y))); g[hi].copy(g[I.head]).multiply(eq(qa, Math.max(-.5, Math.min(.35, -tip * .8)) + Math.min(1.1, W * 1.1), 0, 0));
    this.root.position.copy(P[0]); this.root.quaternion.copy(g[0]);
    for (let i = 1; i < g.length; i++) this.bones[i].quaternion.copy(g[par[i]]).invert().multiply(g[i]);
  }
}
