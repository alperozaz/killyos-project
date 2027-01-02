// What the dead look like. Each kind starts as an ordinary look from the wardrobe, then a
// decay pass repaints its texture by where every texel sits on the body.
import * as THREE from 'three';
import { Fig, Atlas, Px, ring } from './figure.js';
import { buildHead } from './head.js';
import { buildBody } from './wardrobe.js';
import { tidy } from './look.js';
import { BONES, IDX, ARM_DIR } from './skeleton.js';
import { canvas, rng, noise, toTex } from './tex.js';
import { snapVertex } from './psx.js';
const { min, max, hypot, abs, floor, ceil } = Math, P = n => BONES[IDX[n]].pos;

const base = { makeup: 'none', ears: 'none', eyewear: 'none', mask: 'none', gloves: 'none', gear: 'none', vest: 'none', pack: 'none', hat: 'none', helmet: 'none', patch: 'none', mark: 'none', beard: 'none', brows: 'natural', nose: 'straight' };
// gait: metres a second when it has seen you. hits: health. arm: damage its clothes shrug off. str: how hard it works on a wall
export const KINDS = [
  { id: 'trucker', gore: 0.75, skin: 'Ash', gait: .95, hits: 120, str: 1.1, wounds: [[.10, 1.30, .12, .07]], look: { body: 'm', build: 'heavy', face: 'broad', hair: 'messy', hairCol: 'Dirty', beard: 'full', top: 'flannel', topCol: 'Red', shirt: 'tee', shirtCol: 'Bone', legs: 'jeans', legsCol: 'Navy', shoes: 'engineer', shoesCol: 'Umber' } },
  { id: 'jogger', gore: 0.9, skin: 'Moss', gait: 2.15, hits: 75, str: .8, wounds: [[-.08, 1.18, .10, .08]], look: { body: 'f', build: 'lean', face: 'heart', hair: 'pony', hairCol: 'Dark brown', top: 'none', shirt: 'tank', shirtCol: 'Teal', legs: 'leggings', legsCol: 'Black', shoes: 'hightop', shoesCol: 'White' } },
  { id: 'road', gore: 0.55, skin: 'Clay', gait: 1.0, hits: 110, str: 1.2, wounds: [[.12, 1.05, .10, .06]], look: { body: 'm', build: 'solid', face: 'square', hair: 'buzz', hairCol: 'Brown', beard: 'stubble', top: 'trucker', topCol: 'Hi-vis', shirt: 'tee', shirtCol: 'Navy', legs: 'work', legsCol: 'Navy', shoes: 'hiker', shoesCol: 'Tan', gloves: 'fingerless' } },
  { id: 'clerk', gore: 1, skin: 'Ash', gait: .8, hits: 90, str: .8, lost: 'R', wounds: [[-.10, 1.38, .12, .07]], look: { body: 'm', build: 'lean', face: 'lean', hair: 'slick', hairCol: 'Grey', top: 'none', shirt: 'henley', shirtCol: 'White', legs: 'work', legsCol: 'Charcoal', shoes: 'hightop', shoesCol: 'Black' } },
  { id: 'camper', gore: 0.45, skin: 'Lilac', gait: 1.05, hits: 100, str: 1, wounds: [[.06, .74, .12, .07]], look: { body: 'f', face: 'round', hair: 'braid', hairCol: 'Auburn', top: 'parka', topCol: 'Rust', shirt: 'roll', shirtCol: 'Bone', legs: 'cargo', legsCol: 'Stone', shoes: 'hiker', shoesCol: 'Cognac', pack: 'backpack', packCol: 'Teal' } },
  { id: 'biker', gore: 0.6, skin: 'Umbral', gait: .9, hits: 150, str: 1.5, arm: .3, wounds: [[-.13, 1.22, .10, .08]], look: { body: 'm', build: 'heavy', face: 'broad', hair: 'bald', hairCol: 'Black', beard: 'handlebar', top: 'cut', topCol: 'Charcoal', patch: 'rocker', shirt: 'tank', shirtCol: 'Black', legs: 'leather', legsCol: 'Black', shoes: 'engineer', shoesCol: 'Black', gloves: 'wraps' } },
  { id: 'skater', gore: 0.8, skin: 'Moss', gait: 1.55, hits: 80, str: .8, wounds: [[.09, 1.33, -.12, .08]], look: { body: 'm', build: 'lean', face: 'oval', hair: 'curtains', hairCol: 'Blond', top: 'hoodie', topCol: 'Slate', shirt: 'tee', shirtCol: 'White', legs: 'ripped', legsCol: 'Faded', shoes: 'hightop', shoesCol: 'Red' } },
  { id: 'waitress', gore: 0.7, skin: 'Ash', gait: .9, hits: 85, str: .8, lost: 'L', wounds: [[.02, 1.28, .12, .07]], look: { body: 'f', face: 'oval', hair: 'waves', hairCol: 'Black', top: 'none', shirt: 'stripe', shirtCol: 'Red', legs: 'high', legsCol: 'Black', shoes: 'hightop', shoesCol: 'Black' } },
  { id: 'nurse', gore: 0.95, skin: 'Lilac', gait: 1.0, hits: 85, str: .8, wounds: [[-.05, 1.12, .12, .08]], look: { body: 'f', build: 'solid', face: 'broad', hair: 'bun', hairCol: 'Brown', top: 'none', shirt: 'henley', shirtCol: 'Teal', legs: 'work', legsCol: 'Teal', shoes: 'hightop', shoesCol: 'White' } },
  { id: 'farmer', gore: 0.35, skin: 'Clay', gait: .75, hits: 130, str: 1.3, wounds: [[.10, 1.12, .12, .06]], look: { body: 'm', build: 'solid', face: 'long', nose: 'roman', hair: 'crop', hairCol: 'White', beard: 'moustache', top: 'none', shirt: 'roll', shirtCol: 'Olive', legs: 'jeans', legsCol: 'Faded', shoes: 'combat', shoesCol: 'Umber' } },
  // seldom in the street: where they served
  { id: 'police', rare: 1, gore: 0.6, skin: 'Ash', gait: 1.1, hits: 120, str: 1.1, arm: .40, wounds: [[.11, 1.02, .12, .07]], look: { body: 'm', build: 'solid', face: 'square', hair: 'crop', hairCol: 'Black', beard: 'stubble', hat: 'cap', hatCol: 'Navy', top: 'none', shirt: 'henley', shirtCol: 'Navy', vest: 'police', legs: 'cargo', legsCol: 'Navy', shoes: 'combat', shoesCol: 'Black', gloves: 'fingerless' } },
  { id: 'soldier', rare: 1, gore: 0.7, skin: 'Clay', gait: 1.2, hits: 135, str: 1.2, arm: .50, wounds: [[-.10, .98, .12, .07]], look: { body: 'm', build: 'solid', face: 'long', hair: 'buzz', hairCol: 'Brown', beard: 'none', hat: 'helm', hatCol: 'Olive', top: 'none', shirt: 'henley', shirtCol: 'Olive', vest: 'plate', legs: 'cargo', legsCol: 'Olive', shoes: 'combat', shoesCol: 'Umber', gloves: 'fingerless' } },
];

let N; const nz = (x, y) => (N ??= noise(128, 9, 515, 4))[(floor(x) & 127) + (floor(y) & 127) * 128];
const ss = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// walk every triangle through the texture and hand each texel its place on the body
function rot(F, C, kind, seed) {
  const S = C.width, g = C.getContext('2d'), im = g.getImageData(0, 0, S, S), D = im.data, done = new Uint8Array(S * S), r = rng(seed * 77 + 5), ox = r() * 90, oy = r() * 90, hands = [P('handL'), P('finAL')], gore = kind.gore ?? .7, wide = .030 + gore * .045, low = 1.42 - gore * .34, wounds = kind.wounds.map(([x, y, z, q]) => ({ x, y, z, q, a: r() * 3 }));
  const mix = (k, R, G, B, t) => { D[k] += (R - D[k]) * t; D[k + 1] += (G - D[k + 1]) * t; D[k + 2] += (B - D[k + 2]) * t; };
  // dried at the edges, still wet in the middle
  const blood = (k, t, n) => { const w = ss(.75, 1, t) * n; mix(k, 40 + w * 44, 12 - w * 4, 9 - w * 3, min(.93, t)); };
  for (let i = 0; i < F.n; i += 3) {
    const u = [], v = []; for (let j = 0; j < 3; j++) { u.push(F.U[(i + j) * 2] * S); v.push((1 - F.U[(i + j) * 2 + 1]) * S); }
    const den = (v[1] - v[2]) * (u[0] - u[2]) + (u[2] - u[1]) * (v[0] - v[2]); if (abs(den) < .5) continue; const Q = i * 3, head = i >= F.bodyEnd, face = head && i < F.faceEnd;
    for (let y = max(0, floor(min(...v))); y < min(S, ceil(max(...v)) + 1); y++) for (let x = max(0, floor(min(...u))); x < min(S, ceil(max(...u)) + 1); x++) {
      const o = x + y * S; if (done[o]) continue; const a = ((v[1] - v[2]) * (x + .5 - u[2]) + (u[2] - u[1]) * (y + .5 - v[2])) / den, b = ((v[2] - v[0]) * (x + .5 - u[2]) + (u[0] - u[2]) * (y + .5 - v[2])) / den, c = 1 - a - b; if (a < -.03 || b < -.03 || c < -.03) continue; done[o] = 1;
      const X = a * F.P[Q] + b * F.P[Q + 3] + c * F.P[Q + 6], Y = a * F.P[Q + 1] + b * F.P[Q + 4] + c * F.P[Q + 7], Z = a * F.P[Q + 2] + b * F.P[Q + 5] + c * F.P[Q + 8], k = o * 4, n1 = nz((X + Z * .7) * 150 + ox, Y * 150 + oy), n2 = nz((X - Z) * 420 + oy, Y * 420 + ox), n3 = nz((X + Z) * 60 + oy, Y * 50 + ox), L = (D[k] * .3 + D[k + 1] * .59 + D[k + 2] * .11);
      mix(k, L * .90, L * .90, L * .78, face ? .12 : .40);                                     // months of weather
      if (!face) { const s = .70 + n3 * .42; D[k] *= s; D[k + 1] *= s * .985; D[k + 2] *= s * .94; }
      const mud = (1 - ss(.05, .80, Y)) * .75 + .25; mix(k, 50, 41, 30, min(.88, ss(.60 - mud * .42, .86 - mud * .3, n1 * .6 + n2 * .25 + n3 * .15) * mud));
      if (head) { if (!face) { D[k] *= .74; D[k + 1] *= .72; D[k + 2] *= .70; } continue; }
      if (Y > .16 && n3 > .5 && nz((X * 1.6 + Y * .7) * 95 + ox, (Y - X * .4) * 560 + oy) > .735) mix(k, 22, 17, 15, .8);  // rips
      // down the chin and over the chest
      if (Z > 0 && Y < 1.62 && Y > low - .3) { const w = wide * (1 + (1.6 - Y) * .9) + (n1 - .5) * .15; let t = ss(w + .01, w - .05, abs(X + (n3 - .5) * .06)) * ss(low - .12, low + .22, Y + (n2 - .5) * .26); const run = nz(X * 560 + ox, Y * 24 + oy) > .62 ? ss(low - .30, low - .02, Y + (n1 - .5) * .1) * ss(w + .07, w - .01, abs(X)) : 0; t = max(t * (.70 + n2 * .5), run * .75); if (t > .04) blood(k, t, n1); }
      const h = min(...hands.map(q => hypot(abs(X) - q[0], Y - q[1], Z - q[2]))); if (h < .22) { const t = ss(.21, .05, h + (n1 - .5) * .22) * (.35 + n2 * .75) * (.4 + gore * .6); if (t > .05) blood(k, t, n2 * .6); }
      for (const q of wounds) {
        const dx = X - q.x, dy = Y - q.y, d = hypot(dx * 1.25, dy * .85, Z - q.z) * (1 + (n1 - .5) * 1.1 + (n2 - .5) * .5), dr = dy < 0 && abs(dx) < q.q * .75 && Z * q.z > 0 ? ss(q.q * 4.4, 0, -dy) * ss(.45, .60, nz(X * 500 + oy, Y * 20)) : 0;
        if (d < q.q * 1.7) blood(k, ss(q.q * 1.7, q.q * .8, d) * .9, n2); else if (dr > .05) blood(k, dr * .8, .1);
        if (d < q.q * .72) { mix(k, 26 + n2 * 40, 7, 7, .92); const e = Math.sin((dy + abs(dx) * .5 + (n1 - .5) * .02) * 210 + q.a); if (e > .72 && n2 > .36 && d < q.q * .6) mix(k, 126, 108, 78, .85); }
      }
      if (n2 > .76 && n3 > .5) blood(k, .6, 0);
    }
  }
  g.putImageData(im, 0, 0);
}
function material(map) {
  const m = new THREE.MeshLambertMaterial({ map }); m.defines = { FOGLESS: '' };
  m.onBeforeCompile = s => { snapVertex(s); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec4 tc=texture2D(map,vMapUv);if(tc.a<.5)discard;diffuseColor*=vec4(tc.rgb,1.);').replace('#include <opaque_fragment>', 'float f0=pow(1.-saturate(dot(normalize(vNormal),normalize(vViewPosition))),3.);outgoingLight+=(diffuseColor.rgb+.03)*f0*.34;\n#include <opaque_fragment>'); }; return m;
}
// what is left of a colour of skin
const PALE = { Porcelain: 'Ash', Fair: 'Ash', Warm: 'Lilac', Olive: 'Clay', Tanned: 'Clay', Brown: 'Umbral', Deep: 'Umbral' };
// one of the players: his own face and clothes, an hour dead
export const buildHis = l => build({ id: 'his', gore: .42, skin: PALE[l.skin] || 'Ash', gait: 1.12, hits: 190, str: 1.4, wounds: [[.09, 1.30, .12, .07], [-.10, 1.06, .11, .06]], look: l, whole: 1 }, 3);
// geometry and material for one kind; many zombies share it
export const buildKind = i => build(KINDS[i], i);
function build(kind, i) {
  const l = { ...tidy(kind.whole ? kind.look : { ...base, build: 'solid', ...kind.look }), skin: kind.skin, dead: i + 1 }, A = new Atlas(1024), F = new Fig(), red = A.put(new Px(16, 16, '#4a0d0b').speck(.3, 5)), bone = A.put(new Px(8, 8, '#b9ab84').speck(.1, 2));
  buildBody(F, A, l); F.bodyEnd = F.n; buildHead(F, A, l, false, {}); let end = F.n;
  if (kind.lost) { // the arm ends at the elbow
    const s = kind.lost, m = s === 'L' ? 1 : -1, off = new Set(['farm', 'hand', 'finA', 'finB', 'thumb'].map(b => IDX[b + s])), keep = []; for (let t = 0; t < F.n; t += 3) { let k = 0; for (let j = 0; j < 3; j++) if (off.has(F.S[(t + j) * 4])) k++; if (k < 3) keep.push(t); }
    for (const [a, n] of [['P', 3], ['N', 3], ['U', 2], ['S', 4], ['W', 4]]) { const o = []; for (const t of keep) for (let q = t * n; q < (t + 3) * n; q++) o.push(F[a][q]); F[a] = o; } const cut = (F.bodyEnd / 3 + 0) - keep.filter(t => t < F.bodyEnd).length; F.bodyEnd -= cut * 3; F.faceEnd -= cut * 3; end = F.n;
    const e = P('farm' + s), d = [ARM_DIR[0] * m, ARM_DIR[1], 0], U = [-d[0], -d[1], 0], at = (t, q) => ring([e[0] + d[0] * t, e[1] + d[1] * t, e[2]], U, [0, 0, 1], q, q, 'uarm' + s, { n: 7, e: 2 }); F.grid([at(-.03, .052), at(.018, .05), at(.045, .028)], red, { bot: 1, flat: .9 }).grid([at(.03, .014), at(.085, .011)], bone, { bot: 1 });
  }
  const [C, g] = canvas(512); g.drawImage(A.c, 0, 0, 512, 512); rot(F, C, kind, i + 1); const t = toTex(C, { repeat: false, nearest: true }); t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 2;
  return { ...kind, geo: F.geometry(), mat: material(t), tris: F.n / 3, head0: F.bodyEnd, head1: end, red, bone };
}
