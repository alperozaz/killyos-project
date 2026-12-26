// The sea, lakes, streams and pools: how high the water stands, how deep it is, and the bed under it. Ground, feet, wheels and the boat all ask here.
// The shapes come from map/index.json (tools/map/water.py); pools come with the tiles.
import * as THREE from 'three';
import * as T from './tex.js';
const { min, max, abs, hypot, floor, ceil, sin, cos, sqrt } = Math, C = 32, REACH = 62, ss = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
const NONE = { segs: [], in: 0, lakes: [], runs: [], decks: [], any: 0 };
export class Water {
  // raw: the lie of the land before any water. sea: its level
  constructor(raw, sea, up = 1) { this.raw = raw; this.sea = sea; this.up = up; this.shore = []; this.lakes = []; this.runs = []; this.decks = []; this.cells = new Map(); this.lv = NaN; this.t = { value: 0 }; }
  load(r) {
    const m = a => Float64Array.from(a, v => v / 10); if (r[0] === 'c') { const p = m(r[1]); for (let i = 0; i + 3 < p.length; i += 2) this.shore.push([p[i], p[i + 1], p[i + 2], p[i + 3]]); }
    if (r[0] === 'l') this.lake(m(r[2]), r[1] / 10 * this.up + this.sea, 0); if (r[0] === 'w') { const p = m(r[1]), o = { p, n: p.length / 6 }; for (let i = 0; i < o.n; i++) p[i * 6 + 2] = p[i * 6 + 2] * this.up + this.sea; this.runs.push(o); }
    if (r[0] === 'j') { const p = m(r[1]); this.decks.push({ pier: 1, p, b: box(p) }); } if (r[0] === 'y') { const p = m(r[4]), at = [0]; for (let i = 2; i < p.length; i += 2) at.push(at[at.length - 1] + hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1])); this.decks.push({ k: r[1], w: r[2] / 10, e: r[3] / 10, p, at, l: at[at.length - 1], b: grow(box(p), r[2] / 20 + .5) }); }
  }
  lake(p, lv, pool) { this.lakes.push({ p, lv, pool, b: box(p) }); if (this.cells.size) this.cells.clear(); this.last = null; }
  // everything that can matter inside one 32 m square, worked out the first time someone asks
  cell(x, z) {
    const i = floor(x / C), j = floor(z / C), k = (i + 4096) * 8192 + j + 4096; if (k === this.lk) return this.lc; let c = this.cells.get(k);
    if (!c) {
      const b = [i * C, j * C, i * C + C, j * C + C], mx = b[0] + C / 2, mz = b[1] + C / 2, near = (q, r) => q[0] < b[2] + r && q[2] > b[0] - r && q[1] < b[3] + r && q[3] > b[1] - r, segs = this.shore.filter(s => near([min(s[0], s[2]), min(s[1], s[3]), max(s[0], s[2]), max(s[1], s[3])], REACH) && seg(mx, mz, s[0], s[1], s[2], s[3])[0] < REACH + C * .71);
      let far = 1e9, side = 0; for (const s of this.shore) { const q = seg(mx, mz, s[0], s[1], s[2], s[3]); if (q[0] < far) { far = q[0]; side = q; } } const runs = []; for (const r of this.runs) for (let n = 0; n + 1 < r.n; n++) { const p = r.p, a = n * 6; if (near([min(p[a], p[a + 6]), min(p[a + 1], p[a + 7]), max(p[a], p[a + 6]), max(p[a + 1], p[a + 7])], 11)) runs.push([r, a]); }
      c = { segs, in: 0, lakes: this.lakes.filter(l => near(l.b, l.pool ? 2 : 8)), runs, decks: this.decks.filter(d => near(d.b, 1)) }; c.any = segs.length || c.lakes.length || runs.length || c.decks.length ? 1 : 0; c.in = this.wetSide(mx, mz, far) ? 1 : 0; if (!c.any && !c.in) c = NONE; this.cells.set(k, c);
    } this.lk = k; return this.lc = c;
  }
  // sea or land, from the closest stretch of shore: the sea lies on its right
  wetSide(x, z, far, S = this.shore) { let a = 0; for (const s of S) { const q = seg(x, z, s[0], s[1], s[2], s[3]); if (q[0] < far + .01) a += ((s[2] - s[0]) * (z - s[1]) - (s[3] - s[1]) * (x - s[0])) / (hypot(s[2] - s[0], s[3] - s[1]) || 1); } return a < 0; }
  // how far the surf is
  surf(x, z) { let d = 1e9; for (const s of this.shore) { const q = seg(x, z, s[0], s[1], s[2], s[3])[0]; if (q < d) d = q; } return d; }
  coast(c, x, z) { let d = 1e9; for (const s of c.segs) { const q = seg(x, z, s[0], s[1], s[2], s[3])[0]; if (q < d) d = q; } return d; }
  // the ground at a point with the beds cut into it. leaves the level of the water above it in lv, NaN where it is dry
  shape(x, z) {
    let y = this.raw(x, z); this.lv = NaN; const c = this.cell(x, z); if (c === NONE) return y;
    for (const l of c.lakes) { const b = l.b, R = l.pool ? 2 : 8; if (x < b[0] - R || x > b[2] + R || z < b[1] - R || z > b[3] + R) continue; const [d, ins] = ring(l.p, x, z); if (ins) { this.lv = l.lv; y = l.lv - (l.pool ? 1.5 * min(1, d / .5) : min(2.6, .16 * d + .012 * d * d)); } else if (l.pool) y = lerp(l.lv + .14, y, ss(.4, 2, d)); else if (d < 8) y = lerp(l.lv + .03, y, ss(0, 8, d)); }
    if (c.runs.length) { let best = 1e9, a = 0, t = 0, R = 0, P = null; for (const [r, i] of c.runs) { const p = r.p, q = seg(x, z, p[i], p[i + 1], p[i + 6], p[i + 7]), e = q[0] - lerp(p[i + 3], p[i + 9], q[1]); if (e < best) { best = e; a = i; t = q[1]; R = q[0]; P = p; } } const at = o => lerp(P[a + o], P[a + 6 + o], t), bk = at(5), L = at(2); if (best < 0) { const u = R / at(3); y = min(y, L - at(4) * (1 - u ** 2.4)); this.lv = L; } else if (best < bk) { const u = best / bk; y = min(y, lerp(L + .02, y, u * .55 + .45 * ss(0, 1, u))); } }
    if (c.segs.length) { const d = this.coast(c, x, z), wet = this.wetSide(x, z, d, c.segs); if (wet) { const k = .85 + .4 * sin(x * .013 + z * .021) * cos(z * .017 - x * .008); this.lv = this.sea; y = this.sea - lerp(k * (d < 14 ? .05 * d : .7 + (d - 14) * .085), 5.4, ss(40, 60, d)); } else if (d < 16) y = lerp(this.sea + .02, y, ss(0, 16, d)); } else if (c.in) { this.lv = this.sea; y = this.sea - 5.4; }
    return y;
  }
  // a bridge or a pier underfoot: its height, or null
  deck(x, z) { const c = this.cell(x, z); if (c === NONE || !c.decks.length) return null; for (const d of c.decks) { const h = this.top(d, x, z); if (h !== null) return h; } return null; }
  top(d, x, z, r = 0) {
    const b = d.b; if (x < b[0] - r || x > b[2] + r || z < b[1] - r || z > b[3] + r) return null; if (d.pier) { const q = ring(d.p, x, z); return q[1] || q[0] < r ? this.sea + .10 + .82 * ss(0, 7, this.coast(this.cell(x, z), x, z)) : null; }
    for (let i = 0; i + 3 < d.p.length; i += 2) { const q = seg(x, z, d.p[i], d.p[i + 1], d.p[i + 2], d.p[i + 3]); if (q[0] > d.w / 2 + r || q[2] < -.02 - r / d.l || q[2] > 1.02 + r / d.l) continue; return this.arch(d, d.at[i / 2] + (d.at[i / 2 + 1] - d.at[i / 2]) * q[1], x, z); } return null;
  }
  // the deck carries the street on as it was before the stream was cut, with a slight rise
  arch(d, s, x, z) { return this.raw(x, z) + .035 + sin(max(0, min(1, s / d.l)) * Math.PI) * (d.k === 9 ? .22 : .10); }
  // metres of water over the bed, 0 where it is dry or under a deck
  depth(x, z) { if (this.cell(x, z) === NONE || this.deck(x, z) !== null) return 0; const y = this.shape(x, z); return this.lv > y ? this.lv - y : 0; }
  // how fine the ground has to be cut inside a box
  grain(b) { let n = 16; for (let x = b[0]; x < b[2] + 1; x += C) for (let z = b[1]; z < b[3] + 1; z += C) { const c = this.cell(min(x, b[2] - .01), min(z, b[3] - .01)); if (c.lakes.length || c.runs.length) return 64; if (c.segs.length) n = 32; } return n; }
  // the water itself over one 64 m square, or null
  surface(X, Z, S = 64) {
    const P = [], D = [], F = [], I = [], cs = []; for (let i = 0; i < S; i += C) for (let j = 0; j < S; j += C) cs.push(this.cell(X + i + 1, Z + j + 1)); if (cs.every(c => c === NONE)) return null;
    const flat = (lv, st, inside) => { const n = S / st, q = new Int32Array((n + 1) * (n + 1)).fill(-1), v = (i, j) => { const k = j * (n + 1) + i; if (q[k] < 0) { const x = X + i * st, z = Z + j * st; q[k] = D.length; P.push(i * st, lv, j * st); D.push(lv - this.shape(x, z)); F.push(0, 0); } return q[k]; }; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = X + (i + .5) * st, z = Z + (j + .5) * st; if (!inside(x, z, st)) continue; const a = v(i, j), b = v(i, j + 1), c = v(i + 1, j), d = v(i + 1, j + 1); I.push(a, b, c, c, b, d); } };
    if (cs.some(c => c.segs.length || c.in)) { const all = cs.every(c => c.in && !c.segs.length); flat(this.sea, all ? 16 : 4, (x, z) => { if (all) return 1; const c = this.cell(x, z); if (!c.segs.length) return c.in; const d = this.coast(c, x, z); return d < 6 || this.wetSide(x, z, d, c.segs); }); }
    for (const l of new Set(cs.flatMap(c => c.lakes))) flat(l.lv, l.pool ? 1 : 2, (x, z, s) => { const q = ring(l.p, x, z); return q[1] || q[0] < (l.pool ? .75 : s * 1.2); });
    // a stream runs downhill, so its water is a ribbon; each length belongs to the square its middle is in
    for (const r of this.runs) { const p = r.p, side = i => { const a = max(0, i - 1) * 6, b = min(r.n - 1, i + 1) * 6, dx = p[b] - p[a], dz = p[b + 1] - p[a + 1], l = hypot(dx, dz) || 1; return [dx / l, dz / l]; }; for (let i = 0; i + 1 < r.n; i++) { const a = i * 6, mx = (p[a] + p[a + 6]) / 2, mz = (p[a + 1] + p[a + 7]) / 2; if (mx < X || mz < Z || mx >= X + S || mz >= Z + S) continue; const o = D.length; for (const j of [i, i + 1]) { const b = j * 6, [dx, dz] = side(j), w = p[b + 3], v = 1.5 / (.6 + p[b + 4] * w * .5); for (const e of [-w - min(.8, p[b + 5]), -w * .55, 0, w * .55, w + min(.8, p[b + 5])]) { const x = p[b] - dz * e, z = p[b + 1] + dx * e; P.push(x - X, p[b + 2], z - Z); D.push(abs(e) > w ? -.05 : p[b + 4] * (1 - (abs(e) / w) ** 2.4)); F.push(dx * v, dz * v); } } for (let k = 0; k < 4; k++) I.push(o + k, o + k + 1, o + k + 5, o + k + 1, o + k + 6, o + k + 5); } }
    if (!I.length) return null; const g = new THREE.BufferGeometry(), A = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); A('position', P, 3); A('normal', D.flatMap(() => [0, 1, 0]), 3); A('dep', D, 1); A('flow', F, 2); g.setIndex(I); const m = new THREE.Mesh(g, this.mat ??= this.paint()); m.receiveShadow = true; m.renderOrder = 2; return m;
  }
  paint() {
    const m = new THREE.MeshPhongMaterial({ specular: 0x0c0c0c, shininess: 26, transparent: true, depthWrite: false }), d = T.grimeTex(), tk = this.t; m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { gd: { value: d }, tk }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float dep;attribute vec2 flow;varying vec3 gw;varying float dp;varying vec2 fl;').replace('#include <begin_vertex>', '#include <begin_vertex>\ngw=(modelMatrix*vec4(position,1.)).xyz;dp=dep;fl=flow;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 gw;varying float dp;varying vec2 fl;uniform sampler2D gd;uniform float tk;float run,foam;
        float g2(vec2 p){float a=fract(tk*.30),b=fract(tk*.30+.5);return mix(texture2D(gd,p-fl*a*.9).r,texture2D(gd,p-fl*b*.9+.31).r,abs(a*2.-1.));}`)
        .replace('#include <map_fragment>', `run=step(.01,dot(fl,fl));vec2 q=gw.xz;float wa=mix(texture2D(gd,mat2(.8,.6,-.6,.8)*q*.031+vec2(tk*.004,tk*.003)).r,g2(q*.21),run),wb=mix(texture2D(gd,mat2(.5,-.866,.866,.5)*q*.083-vec2(tk*.009,tk*.005)).r,g2(q*.47),run),sw=.5+.5*sin(dot(q,vec2(.31,-.52))+wa*13.+wb*5.+tk*.75),rp=clamp((wa-.5)*1.3+(wb-.5)*.9+(1.-run)*sw*sw*sw*.55+.05,0.,1.);
        float lap=dp+(1.-run)*.05*sin(tk*.8+wa*7.)+(wa-.5)*.10;if(lap<0.)discard;foam=(1.-smoothstep(.02,.15,lap))*smoothstep(.40,.62,wb+.22*(1.-run))+run*smoothstep(.62,.80,wa*.5+wb*.5+length(fl)*.09)*(1.-smoothstep(.25,.7,dp));float k=1.-exp(-max(dp,0.)*1.15);
        vec3 deep=mix(vec3(.018,.052,.062),vec3(.058,.125,.134),rp),thin=mix(vec3(.060,.092,.078),vec3(.11,.155,.135),rp);diffuseColor.rgb=mix(thin,deep,k)+foam*vec3(.40,.43,.42);diffuseColor.a=clamp(.26+.70*k+foam*.6+rp*.06,0.,.97);`)
        .replace('#include <specularmap_fragment>', 'float specularStrength=6.*(1.-foam);').replace('#include <normal_fragment_maps>', 'vec2 a=mat2(.94,.34,-.34,.94)*gw.xz*.19+vec2(tk*.021,-tk*.013),b=mat2(.42,-.91,.91,.42)*gw.xz*.13-vec2(tk*.016,tk*.02);normal=normalize(normal+1.1*vec3(texture2D(gd,a).r-texture2D(gd,a+.037).r,0.,texture2D(gd,b).r-texture2D(gd,b+.041).r)+(1.-run)*.1*vec3(cos(dot(gw.xz,vec2(.31,-.52))+tk*.75),0.,0.));');
    }; m.customProgramCacheKey = () => 'water2'; return m;
  }
}
const box = p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < p.length; i += 2) { a = min(a, p[i]); c = max(c, p[i]); b = min(b, p[i + 1]); d = max(d, p[i + 1]); } return [a, b, c, d]; }, grow = (b, r) => [b[0] - r, b[1] - r, b[2] + r, b[3] + r];
// distance to a stretch, how far along it 0..1, and the same unclamped
const seg = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1e-9, u = ((x - ax) * dx + (z - az) * dz) / l, t = u < 0 ? 0 : u > 1 ? 1 : u; return [hypot(ax + dx * t - x, az + dz * t - z), t, u]; };
// distance to an outline, and whether one is inside it
export const ring = (p, x, z) => { let d = 1e9, ins = false; const n = p.length; for (let i = 0, j = n - 2; i < n; j = i, i += 2) { const ax = p[j], az = p[j + 1], bx = p[i], bz = p[i + 1], dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1e-9, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / l)), e = (ax + dx * t - x) ** 2 + (az + dz * t - z) ** 2; if (e < d) d = e; if ((bz > z) !== (az > z) && x < (ax - bx) * (z - bz) / (az - bz) + bx) ins = !ins; } return [sqrt(d), ins]; };
