// What comes off the dead: arms at the elbow, legs at the knee, heads. What is missing is one number on each of them (q.m), so that it can be saved and sent.
// Their shape without it is cut out of the whole one the first time it is wanted, and so is the piece that lands beside them.
import * as THREE from 'three';
import { Fig, ring } from './figure.js';
import { IDX, BONES, ARM_DIR } from './skeleton.js';
const { sin, cos, min, max, hypot, abs, random, round, PI } = Math, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, P = n => BONES[IDX[n]].pos;
export const AL = 1, AR = 2, LL = 4, LR = 8, OFF = 16, BURST = 32, HEAD = 1, LEGS = 2, ARMS = 3;
const SHIN = (() => { const a = P('thighL'), b = P('shinL'), l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); return b.map((v, i) => (v - a[i]) / l); })();
// what goes with each, the joint it goes at, and what is left sticking out: [thickness at the joint, and the bone inside it]
const LIMB = Object.fromEntries([[AL, 'L', 1, 1], [AR, 'R', -1, 1], [LL, 'L', 1, 0], [LR, 'R', -1, 0]].map(([b, s, m, arm]) => [b, { off: new Set((arm ? ['farm', 'hand', 'finA', 'finB', 'thumb'] : ['shin', 'foot', 'toe']).map(n => IDX[n + s])), at: P((arm ? 'farm' : 'shin') + s), d: arm ? [ARM_DIR[0] * m, ARM_DIR[1], 0] : [SHIN[0] * m, SHIN[1], SHIN[2]], w: (arm ? 'uarm' : 'thigh') + s, r: arm ? .050 : .068, b: arm ? .012 : .017 }]));
const NECK = P('head'), GONE = new Set([IDX.head, IDX.hair]), N = { position: 3, normal: 3, uv: 2, skinIndex: 4, skinWeight: 4 };
// how readily each weapon takes something off, and what it does to a skull as it kills
const SHARP = { axe: .42, faxe: .46, hatchet: .24, machete: .34, cleaver: .20, yatagan: .37, kilic: .41, katana: .52, doner: .10, shovel: .10 }, HEAVY = { sledge: .75, faxe: .30, axe: .22, shovel: .25, bat: .16, hbat: .14, abat: .14, pipe: .10, crowbar: .10, board: .08, guit: .05 };
export const arms = q => (q.m & AL ? 0 : 1) + (q.m & AR ? 0 : 1) - (q.K?.lost ? q.m & (q.K.lost === 'L' ? AL : AR) ? 0 : 1 : 0);
const lidded = q => /^(helm|riot)$/.test(q.K.look?.hat || '');
// a cut through a limb: a red disc with the end of the bone in it. dir 1: what is left on the body, -1: the piece
function stump(F, K, L, dir) { const c = (t, q, w) => ring([0, 1, 2].map(i => L.at[i] + L.d[i] * t * dir), L.d.map(v => -v * dir), [0, 0, 1], q, q, w, { n: 7, e: 2 }), r = L.r; F.grid([c(-.03, r + .002, L.w), c(.012, r, L.w), c(.034, r * .55, L.w)], K.red, { bot: 1, flat: .9 }).grid([c(.020, L.b, L.w), c(.034 + L.b * 2.4, L.b * .8, L.w)], K.bone, { bot: 1 }); }
function neck(F, K, dir) { const c = (y, q) => ring([NECK[0], NECK[1] + y * dir, NECK[2] - .01], [0, 0, dir], [1, 0, 0], q, q, dir > 0 ? 'neck' : 'head', { n: 8, e: 2 }); F.grid([c(-.05, .056), c(-.008, .055), c(.006, .034)], K.red, { bot: 1, flat: .9 }).grid([c(-.002, .018), c(.018, .015)], K.bone, { bot: 1 }); }
// triangles that stay, by the bone each corner hangs on; a head is everything built after the body
function pick(K, want) { const S = K.geo.attributes.skinIndex.array, n = S.length / 12, keep = []; for (let t = 0; t < n; t++) if (want(t, j => S[(t * 3 + j) * 4])) keep.push(t); return keep; }
function gather(K, keep, F, skin) {
  const A = K.geo.attributes, g = new THREE.BufferGeometry(), E = { position: F.P, normal: F.N, uv: F.U, skinIndex: F.S, skinWeight: F.W }; for (const a in N) { if (!skin && /^skin/.test(a)) continue; const k = N[a], s = A[a].array, o = new s.constructor(keep.length * 3 * k + E[a].length); keep.forEach((t, i) => o.set(s.subarray(t * 3 * k, (t + 1) * 3 * k), i * 3 * k)); o.set(E[a], keep.length * 3 * k); g.setAttribute(a, new THREE.BufferAttribute(o, k)); } return g;
}
const head = (K, t) => t * 3 >= K.head0 && t * 3 < K.head1;
// the shape of one without what it has lost
export function carved(K, m) {
  m &= 31; if (!m) return K.geo; const C = K.cuts ??= {}; if (C[m]) return C[m]; const L = [AL, AR, LL, LR].filter(b => m & b && !(K.lost && LIMB[b].w === 'uarm' + K.lost)), F = new Fig(), keep = pick(K, (t, b) => !(m & OFF && (head(K, t) || GONE.has(b(0)) && GONE.has(b(1)) && GONE.has(b(2)))) && !L.some(q => { const o = LIMB[q].off; return o.has(b(0)) && o.has(b(1)) && o.has(b(2)); }));
  for (const b of L) stump(F, K, LIMB[b], 1); if (m & OFF) neck(F, K, 1); return C[m] = gather(K, keep, F, 1);
}
// the piece itself, about the joint it came off at
function piece(K, b) {
  const C = K.bits ??= {}; if (C[b]) return C[b]; const F = new Fig(), L = LIMB[b], keep = pick(K, L ? (t, q) => L.off.has(q(0)) && L.off.has(q(1)) && L.off.has(q(2)) : t => head(K, t)), at = L ? L.at : [NECK[0], NECK[1] + .10, NECK[2]]; L ? stump(F, K, L, -1) : neck(F, K, -1); const g = gather(K, keep, F, 0); g.translate(-at[0], -at[1], -at[2]);
  // it lies along x, so that it can come to rest on its side
  if (L) { g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...L.d), new THREE.Vector3(1, 0, 0))); g.translate(L.w[0] === 'u' ? -.15 : -.20, 0, 0); } return C[b] = g;
}
export const melt = K => { for (const g of [...Object.values(K.cuts || {}), ...Object.values(K.bits || {})]) g.dispose(); K.cuts = K.bits = null; };
export class Gore {
  constructor(a) { this.a = a; this.list = []; this.v = new THREE.Vector3(); }
  // what a weapon in his hand can do. big: the blow with all his weight in it
  edge(k, big, e = 1, force = 1, L = 0) { const q = (big ? 1.5 : 1) * force * (1 + .4 * L); return { sev: (SHARP[k] || 0) * q * (.45 + .55 * clamp(e)), crack: (HEAVY[k] || 0) * q }; }
  // what a shot can do: e, all it brought with it. A pistol never, a rifle now and then, both barrels at arm's length nearly always
  shot(e) { return clamp((e - 95) / 150, 0, .9); }
  // one blow against one of the dead that this game looks after. at: HEAD, LEGS, ARMS or 0. bit: which limb. sev, boom, crack: chances. crush: a boot on the head, 1 is the end of it
  // gives back what is left of the damage, and what came off
  take(q, dmg, { at = 0, bit = 0, sev = 0, boom = 0, crack = 0, crush = 0 }) {
    const hp = q.K.hits, soft = 1 - (q.K.arm || 0), lid = lidded(q) ? .5 : 1, m = q.m || 0, side = (a, b) => random() < .5 ? m & a ? b : a : m & b ? a : b; let off = 0;
    if (crush) { q.crush = (q.crush || 0) + crush * lid ** .7; return q.crush >= 1 || q.hp < hp * .25 ? [q.hp + 1, OFF | BURST, 1] : [min(dmg, max(1, (q.hp - 1) / 1.35)), 0, 1]; }
    if (boom && random() < boom * (at === HEAD ? lid : at ? 1 : .45)) off = at === HEAD ? OFF | BURST : bit || (at === LEGS ? side(LL, LR) : side(AL, AR));
    else if (sev && random() < sev * (.55 + .45 * soft)) { const r = random(), z = at || (r < .5 ? ARMS : r < .74 ? LEGS : HEAD); off = z === HEAD ? dmg * soft >= q.hp || random() < .4 * lid ? OFF : 0 : bit || (z === LEGS ? side(LL, LR) : side(AL, AR)); }
    else if (crack && (at === HEAD || !at && random() < .5) && dmg * soft >= q.hp && random() < crack * lid) off = OFF | BURST;
    if (off & m) off = 0; if (q.K.lost && off === (q.K.lost === 'L' ? AL : AR)) off = 0;
    if (at === LEGS) { q.lame = (q.lame || 0) + dmg / (hp * .62); dmg *= .5; if (q.lame >= 1) q.crip = 1; } else if (at === ARMS) dmg *= .7;
    if (off & OFF) dmg = q.hp / soft + 1; else if (off) dmg += hp * .22; return [dmg, off, 0];
  }
  // off it comes. Nothing flies when it happened before anybody here saw it
  lose(q, off, dx = 0, dz = 0, pow = 1) {
    const old = q.m || 0, n = (old | off) & 63, now = n & ~old; if (!now) return; q.m = n; q.told = ''; q.still = 0; this.fit(q); if (now & (LL | LR)) q.crawl = 1; if (pow && q.b?.g.visible) this.fly(q, now, dx, dz, pow); q.drip = pow ? 9 : 0;
  }
  // the body it is drawn with
  fit(q) { q.b.m.geometry = carved(q.K, q.m || 0); q.b.cut = q.m || 0; }
  fly(q, now, dx, dz, pow) {
    const { a } = this, { fx, snd } = a, B = q.b.rig.bones, v = this.v, s = snd.by(q), k = clamp(1.2 - (q.d ?? 9) / 24, .05); q.b.g.updateWorldMatrix(true, true);
    if (now & OFF) {
      v.setFromMatrixPosition(B[IDX.head].matrixWorld); const [x, y, z] = [v.x, max(v.y, q.g + .1), v.z]; if (now & BURST) { for (let i = 0; i < 4; i++) { const w = random() * 6.3; fx.burst('blood', x, y + .1, z, sin(w) * .6 + dx * .7, cos(w) * .6 + dz * .7, 10, 1.1); } fx.burst('bone', x, y + .1, z, dx, dz, 9, 1.1); fx.burst('meat', x, y + .1, z, dx, dz, 12, 1); for (let i = 0; i < 4; i++) fx.stain(x + dx * i * .22 + (random() - .5) * .7, z + dz * i * .22 + (random() - .5) * .7, .3 + random() * .5, q.g); s.play('splat', k); s.play('stomp', k * .8); }
      else { this.toss(q, OFF, x, y + .1, z, dx * 1.6 * pow + (random() - .5), 2.2 + random(), dz * 1.6 * pow + (random() - .5)); for (let i = 0; i < 3; i++) fx.burst('blood', x, y, z, (random() - .5) * .6, (random() - .5) * .6, 9, 1.15); fx.stain(x, z, .7, q.g); s.play('splat', k); s.play('snap', k * .7); } q.spurt = 1.6;
    }
    for (const b of [AL, AR, LL, LR]) if (now & b) { const L = LIMB[b]; v.setFromMatrixPosition(B[IDX[(L.w[0] === 'u' ? 'farm' : 'shin') + L.w.at(-1)]].matrixWorld); const { x, z } = v, y = max(v.y, q.g + .06); this.toss(q, b, x, y, z, dx * 1.9 * pow + (random() - .5) * 1.2, 1.2 + random() * 1.6, dz * 1.9 * pow + (random() - .5) * 1.2); fx.burst('blood', x, y, z, dx, dz, 14, 1); fx.burst('meat', x, y, z, dx, dz, 4, .8); fx.stain(x + dx * .4, z + dz * .4, .6, q.g); s.play('splat', k); s.play('snap', k * .6); }
  }
  toss(q, b, x, y, z, vx, vy, vz) {
    const g = new THREE.Mesh(piece(q.K, b), q.K.mat); g.castShadow = g.receiveShadow = true; g.scale.setScalar(q.b.g.scale.x); g.position.set(x, y, z); g.rotation.set(random() * 6, random() * 6, random() * 6); this.a.scene.add(g); this.list.push({ g, b, v: [vx, vy, vz], w: [(random() - .5) * 13, (random() - .5) * 9, (random() - .5) * 13], y: q.g, t: 0, r: b === OFF ? .10 : b & 3 ? .045 : .055, K: q.K }); if (this.list.length > 26) this.drop(this.list[0]);
  }
  drop(o) { o.g.removeFromParent(); const i = this.list.indexOf(o); if (i >= 0) this.list.splice(i, 1); }
  // the pieces of a shape that is about to be thrown away go with it
  shed(K) { for (const o of [...this.list]) if (o.K === K) this.drop(o); melt(K); }
  update(dt) {
    const { a } = this, { fx, me } = a; for (const o of [...this.list]) {
      o.t += dt; const p = o.g.position, r = o.g.rotation; if (o.t > 150 || hypot(p.x - me.p.x, p.z - me.p.z) > 70) { this.drop(o); continue; } o.g.visible = !a.sight.off(p.x, o.y, p.z); if (o.lies) continue; const { v, w } = o; v[1] -= 9.5 * dt; const nx = p.x + v[0] * dt, nz = p.z + v[2] * dt; if (a.city.clear && !a.city.clear(p.x, p.z, nx, nz, .05, 0, o.y)) { v[0] *= -.25; v[2] *= -.25; } else { p.x = nx; p.z = nz; } p.y += v[1] * dt; r.x += w[0] * dt; r.y += w[1] * dt; r.z += w[2] * dt;
      const g = a.city.floor(p.x, p.z, o.y) + o.r; if (p.y < g) { p.y = g; const hard = -v[1]; if (hard > 1.2) { a.snd.by({ x: p.x, y: p.y, z: p.z }).play('thud', min(.35, hard * .08)); fx.burst('blood', p.x, g, p.z, 0, 0, 3, .4); if (o.t < 1.5) fx.stain(p.x, p.z, .22 + random() * .2, o.y); } v[1] = hard > .9 ? hard * .28 : 0; const f = o.b === OFF ? .72 : .45; v[0] *= f; v[2] *= f; for (let i = 0; i < 3; i++) w[i] *= f; if (!v[1]) { if (o.b !== OFF) { const e = 1 - Math.exp(-12 * dt); r.x -= sin(r.x * 2) * .5 * e; r.z -= sin(r.z * 2) * .5 * e; } if (hypot(v[0], v[2]) < .06 && (o.rest = (o.rest || 0) + dt) > .5) o.lies = 1; } }
    }
    // what is left of it goes on bleeding for a while
    for (const q of a.horde.list) { if (q.spurt > 0) { q.spurt -= dt; if (q.b.g.visible && random() < dt * 16) { this.v.setFromMatrixPosition(q.b.rig.bones[IDX.neck].matrixWorld); fx.burst('blood', this.v.x, this.v.y + .06, this.v.z, 0, 0, 3, .55 * q.spurt + .2); } } if (q.drip > 0 && q.st !== 'dead') { q.drip -= dt; if (q.b.g.visible && random() < dt * 2.2) fx.stain(q.x + (random() - .5) * .25, q.z + (random() - .5) * .25, .14 + random() * .2, q.g); } }
  }
}
