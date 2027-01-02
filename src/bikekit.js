// Shared motorcycle bits: materials, paint jobs, decals and the shapes several parts need.
import * as THREE from 'three';
import * as T from './tex.js';
import { rod, box, rbox, turn, at, v3, pipe, stations } from './geo.js';
import { PAINTS } from './garage.js';
import { snapVertex } from './psx.js';
const { PI, sin, cos, abs, min, max } = Math;
export const S2 = [1, -1];
const grimeU = () => ({ g: { value: 0 }, gt: { value: T.pixTex() }, soil: { value: new THREE.Vector4() } });
export function mat({ add, ...o }, env, rust = [.20, .095, .045]) {
  const m = new THREE.MeshPhongMaterial({ shininess: 50, specular: 0x666666, ...o }); if (env) { m.envMap = T.envTex(); m.combine = env > .4 && !add ? THREE.MixOperation : THREE.AddOperation; m.reflectivity = env; }
  const u = m.userData.u = grimeU(), R = rust.map(v => v.toFixed(3)).join();
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 rP,rN;varying float rY;uniform vec4 soil;').replace('#include <begin_vertex>', '#include <begin_vertex>\nrP=position;rN=normal;rY=(modelMatrix*vec4(position,1.)).y-soil.w;'); snapVertex(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 rP,rN;varying float rY;uniform vec4 soil;uniform float g;uniform sampler2D gt;')
      .replace('#include <specularmap_fragment>', `#include <specularmap_fragment>
      vec3 bw=pow(abs(normalize(rN)),vec3(6.));bw/=bw.x+bw.y+bw.z;vec3 q=rP*1.45;vec2 gv=texture2D(gt,q.zy).rg*bw.x+texture2D(gt,q.xz).rg*bw.y+texture2D(gt,q.xy).rg*bw.z;
      float gk=smoothstep(1.02-g*1.0,1.25-g*.75,gv.r+.12*bw.y); diffuseColor.rgb*=.74+.52*gv.g; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${R})*(.45+gv.g*1.1),gk*.92); diffuseColor.rgb*=1.-g*.22; specularStrength*=(1.-gk)*(1.-g*.45)*(.6+.8*gv.g);
      if(soil.x+soil.y+soil.z>.004){float sx=pow(soil.x,.7);vec2 g2=texture2D(gt,rP.zy*4.1).rg*bw.x+texture2D(gt,rP.xz*4.1).rg*bw.y+texture2D(gt,rP.xy*4.1).rg*bw.z;float nm=gv.r*.55+g2.r*.45,hi=smoothstep(.45+1.*sx,.10+.5*sx,rY),du=clamp(soil.y*(.25+.8*gv.g)*(.45+.55*hi),0.,.75)*(1.-.5*soil.z),mk=smoothstep(.0,.16,nm-(1.-sx*1.05*hi-.12*sx))*step(.004,soil.x);diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.22*soil.z),vec3(.30,.25,.18),du);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.060,.037,.021),vec3(.150,.100,.060),g2.g*.6+gv.g*.4)*(1.-.28*soil.z),mk*.96);specularStrength=mix(specularStrength*(1.-du)*(1.+.8*soil.z),.35*soil.z,mk);}`)
      // parts thinner than a pixel must not sparkle: fade the highlight where the surface turns faster than pixels can show, and cap what is left
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nvec3 nx=dFdx(normal),ny=dFdy(normal);float nk=smoothstep(.05,.6,dot(nx,nx)+dot(ny,ny));specularStrength*=1.-.92*nk;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(mix(1.1,.04,nk)));'); };
  return m;
}
const DS = THREE.DoubleSide;
export const MATS = {
  chrome: () => mat({ color: 0xb9bcc0, specular: 0xffffff, shininess: 110 }, .72), steel: () => mat({ color: 0x74777a, specular: 0x999999, shininess: 40 }, .16), alu: () => mat({ color: 0x9b9d9c, specular: 0xaaaaaa, shininess: 30 }, .2), rim: () => mat({ color: 0xb9bcc0, specular: 0xffffff, shininess: 90 }, .3),
  black: () => mat({ color: 0x1b1c1f, specular: 0x555555, shininess: 40 }, .05), plastic: () => mat({ color: 0x1a1a1d, specular: 0x2c2c30, shininess: 14, side: DS }, 0, [.13, .11, .09]), frame: () => mat({ color: 0x141517, specular: 0x888888, shininess: 70 }, .07), tread: () => mat({ color: 0xffffff, specular: 0x222222, shininess: 8, map: treadTex() }, 0, [.17, .14, .11]), rubber: () => mat({ color: 0x1d1c1d, specular: 0x343230, shininess: 12 }, 0, [.17, .14, .11]),
  leather: () => mat({ color: 0x2e1a10, specular: 0x443322, shininess: 22 }, 0, [.12, .09, .07]), hide: () => mat({ color: 0x4a2c18, specular: 0x332211, shininess: 14 }, 0, [.12, .09, .07]), brass: () => mat({ color: 0xb58a3c, specular: 0xffdd99, shininess: 60 }, .25), gold: () => mat({ color: 0x8f7030, specular: 0x8a7048, shininess: 40 }, .12), white: () => mat({ color: 0xd8d2c2, specular: 0x444444 }, 0), red: () => mat({ color: 0x8a120c, specular: 0xff8877, shininess: 80, emissive: 0x000000 }, .1),
  wrap: () => mat({ color: 0x8d7f66, specular: 0x111111, shininess: 4 }, 0, [.1, .08, .06]), cloth: () => mat({ color: 0x4f5636, specular: 0x111111, shininess: 3 }, 0, [.1, .08, .06]), wood: () => mat({ color: 0x7a5a38, specular: 0x111111, shininess: 3 }, 0, [.1, .07, .05]), lens: () => mat({ color: 0xd9d6c4, specular: 0xffffff, shininess: 120, emissive: 0x000000 }, .3), amber: () => mat({ color: 0xb35a10, specular: 0xffcc88, shininess: 90 }, .1),
  glass: () => mat({ color: 0x3c474d, specular: 0x333333, shininess: 40, transparent: true, opacity: .45, side: DS, depthWrite: false }, .07), decal: () => { const m = mat({ color: 0xffffff, specular: 0x222222, map: decals(), alphaTest: .5, polygonOffset: true, polygonOffsetFactor: -2 }, 0); return m; },
  paint: () => mat({ color: 0xffffff, specular: 0x999999, shininess: 130, side: DS, add: true }, .13), trimP: () => mat({ color: 0xffffff, specular: 0xffffff, shininess: 100, side: DS, add: true }, .1),
};
MATS.side = MATS.paint;

// moulded road tread: zigzag centre rib, cut blocks either side, angled shoulder lugs. U runs round the tyre, V across it.
let tt; function treadTex() {
  if (tt) return tt; const [c, g] = T.canvas(64, 128); g.fillStyle = '#080808'; g.fillRect(0, 0, 64, 128); const lug = (...p) => { for (const d of [-64, 0, 64]) { const q = p.map((v, i) => i % 2 ? v : v + d); g.save(); g.translate(0, 2); poly(g, '#3d3b3a', ...q); g.restore(); poly(g, '#262527', ...q); } };
  lug(0, 57, 16, 53, 32, 57, 48, 53, 64, 57, 64, 71, 48, 75, 32, 71, 16, 75, 0, 71); for (const [m, d] of [[v => v, 0], [v => 128 - v, 32]]) for (const o of [0, 32]) { const L = p => lug(...p.map((v, i) => i % 2 ? m(v) : v + o + d)); L([2, 34, 25, 31, 29, 49, 13, 52, 5, 48]); L([4, 2, 27, 2, 25, 26, 0, 29]); }
  tt = T.toTex(c, { nearest: true }); return tt;
}

// ---------- stickers ----------
const FONT = (n, w = 800, i = '') => `${i} ${w} ${n}px "Saira Extra Condensed","Arial Narrow",sans-serif`;
const REC = { alp: [0, 0, 104, 40], alpr: [0, 44, 104, 30], plate: [110, 0, 78, 48], no: [110, 52, 96, 96], dial: [0, 80, 48, 48], dash: [52, 80, 52, 32], beta: [0, 132, 100, 40], eye: [210, 0, 40, 30],
  lens: [256, 0, 96, 96], derby: [356, 0, 96, 96], dial2: [256, 100, 96, 96], batt: [356, 100, 88, 60], skull: [446, 164, 64, 64], tyre: [0, 256, 200, 30], cast: [0, 290, 200, 40], cc: [0, 334, 132, 52], hazard: [0, 390, 160, 40], tail: [256, 200, 64, 40], bagtag: [330, 200, 72, 40], knee: [0, 436, 120, 64], race: [210, 260, 96, 96] };
const SHEET = 512;
let dc, lim = 0; function decals() {
  if (dc) return dc; const [c, g] = T.canvas(SHEET), at = (k, f) => { g.save(); g.translate(REC[k][0], REC[k][1]); lim = REC[k][2]; f(REC[k][2], REC[k][3]); g.restore(); }, tx = (t, x, y, s, col, i = 'italic') => { g.font = FONT(s, 800, i); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(t, x, y, min(x, lim - x) * 2 - 10); };
  at('alp', (w, h) => { tx('Alp', w * .33, h / 2 + 2, 42, '#141416'); tx('X', w * .78, h / 2 + 2, 46, '#c4241a'); }); at('alpr', (w, h) => { tx('Alp', w * .33, h / 2 + 2, 32, '#c4241a'); tx('X', w * .76, h / 2 + 2, 34, '#c4241a'); });
  at('plate', (w, h) => { g.fillStyle = '#e8e4d6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1a1a1c'; g.lineWidth = 3; g.strokeRect(2.5, 2.5, w - 5, h - 5); tx('KLY 19', w / 2, h / 2 + 2, 24, '#1a1a1c', ''); }); at('no', (w, h) => { g.fillStyle = '#ece7d8'; g.fillRect(0, 0, w, h); tx('13', w / 2, h / 2 + 4, 84, '#17171a', ''); });
  at('dial', w => { g.fillStyle = '#e6e0cf'; g.beginPath(); g.arc(24, 24, 24, 0, 7); g.fill(); g.strokeStyle = '#17171a'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { const a = 2.4 + i * .56; g.beginPath(); g.moveTo(24 + cos(a) * 21, 24 + sin(a) * 21); g.lineTo(24 + cos(a) * 15, 24 + sin(a) * 15); g.stroke(); } g.strokeStyle = '#c4241a'; g.lineWidth = 3; g.beginPath(); g.moveTo(24, 24); g.lineTo(10, 30); g.stroke(); });
  at('dash', (w, h) => { g.fillStyle = '#0c1012'; g.fillRect(0, 0, w, h); g.fillStyle = '#9fc6bd'; g.fillRect(4, 24, 30, 4); tx('0', 40, 14, 22, '#9fc6bd', ''); g.fillStyle = '#d8762a'; g.fillRect(4, 5, 14, 3); });
  const disc = (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, ringOf = (x, y, r, w, f) => { g.strokeStyle = f; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); };
  // fluted glass with the bulb showing through
  at('lens', w => { ringOf(48, 48, 43, 5, '#6d6a5e'); g.save(); g.beginPath(); g.arc(48, 48, 41, 0, 7); g.clip(); g.fillStyle = '#8f8b7b'; for (let i = 0; i < 12; i++) g.fillRect(4 + i * 8, 0, 2, 96); g.fillStyle = '#77735f'; g.fillRect(0, 30, 96, 2); g.fillRect(0, 64, 96, 2); g.restore(); disc(48, 48, 13, '#5b594f'); disc(48, 48, 10, '#fff3cf'); });
  at('derby', () => { ringOf(48, 48, 44, 4, '#1a1a1c'); for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2; g.fillStyle = '#1a1a1c'; g.save(); g.translate(48 + cos(a) * 36, 48 + sin(a) * 36); g.rotate(a); g.fillRect(-3, -2, 6, 4); g.restore(); } g.fillStyle = '#8e1a14'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2 - PI / 2, r = i % 2 ? 11 : 27; g.lineTo(48 + cos(a) * r, 48 + sin(a) * r); } g.fill(); disc(48, 48, 8, '#e6e0cf'); });
  at('dial2', () => { disc(48, 48, 47, '#14151a'); ringOf(48, 48, 44, 3, '#d9d2bd'); for (let i = 0; i < 11; i++) { const a = 2.36 + i * .47; g.strokeStyle = i > 8 ? '#c4241a' : '#e6e0cf'; g.lineWidth = 4; g.beginPath(); g.moveTo(48 + cos(a) * 40, 48 + sin(a) * 40); g.lineTo(48 + cos(a) * 30, 48 + sin(a) * 30); g.stroke(); } tx('KM/H', 48, 70, 17, '#e6e0cf', ''); g.strokeStyle = '#e2762c'; g.lineWidth = 5; g.beginPath(); g.moveTo(48, 48); g.lineTo(23, 62); g.stroke(); disc(48, 48, 6, '#e2762c'); });
  at('batt', (w, h) => { g.fillStyle = '#d9a21f'; g.fillRect(0, 0, w, h); g.fillStyle = '#17171a'; g.fillRect(0, 0, w, 16); tx('12 V', w / 2, 37, 34, '#17171a', ''); g.fillStyle = '#b3211a'; g.fillRect(6, 50, 14, 5); g.fillRect(68, 50, 14, 5); });
  at('skull', () => { disc(32, 26, 22, '#e6e0cf'); g.fillStyle = '#e6e0cf'; g.fillRect(20, 40, 24, 18); disc(23, 27, 6.5, '#17171a'); disc(41, 27, 6.5, '#17171a'); poly(g, '#17171a', 32, 33, 36, 42, 28, 42); g.fillStyle = '#17171a'; for (const x of [25, 31, 37]) g.fillRect(x, 48, 2.5, 10); });
  at('tyre', (w, h) => tx('ROADKILL', w / 2, h / 2 + 2, 31, '#cfc6ac', '')); at('cast', (w, h) => tx("KILLYO'S", w / 2, h / 2 + 2, 38, '#34363a', '')); at('cc', (w, h) => { tx('1200', w / 2 + 2, h / 2 + 5, 54, '#17171a'); tx('1200', w / 2, h / 2 + 2, 54, '#d9cba6'); });
  at('hazard', (w, h) => { g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.fillStyle = '#d9a21f'; g.fillRect(0, 0, w, h); for (let i = -1; i < 6; i++) poly(g, '#17171a', i * 32, h, i * 32 + 16, h, i * 32 + 40, 0, i * 32 + 24, 0); }); at('tail', (w, h) => { g.fillStyle = '#5c0d09'; for (let i = 0; i < 4; i++) g.fillRect(0, 4 + i * 10, w, 3); for (let i = 0; i < 5; i++) g.fillRect(6 + i * 13, 0, 2, h); });
  at('bagtag', (w, h) => { g.fillStyle = '#c4a24a'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a1b10'; g.fillRect(4, 4, w - 8, h - 8); tx('IDLE', w / 2, h / 2 + 2, 28, '#c4a24a', ''); });
  at('race', (w, h) => tx('13', w / 2, h / 2 + 4, 88, '#17171a', '')); at('knee', () => { g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const q = 10 + abs(i - 2) * 6, y = 10 + i * 11; g.lineWidth = 5; g.strokeStyle = '#3b393a'; g.beginPath(); g.moveTo(q, y); g.lineTo(120 - q, y); g.stroke(); } });
  dc = T.toTex(c, { repeat: false, nearest: true }); return dc;
}
// sticker facing +Z, w × h metres
export const sticker = (k, w, h) => { const g = new THREE.PlaneGeometry(w, h), [x, y, a, b] = REC[k], u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, (x + u.getX(i) * a) / SHEET, 1 - (y + (1 - u.getY(i)) * b) / SHEET); return g; };
export const flank = (k, s, w, h, x, y, z, rx = 0) => at(at(sticker(k, w, h), 0, 0, 0, 0, s * PI / 2), s * x, y, z, rx);

// ---------- paint jobs ----------
// Drawn on a 100 × 50 side view with the front on the left. q squeezes circles where the panel is stretched.
const poly = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); }, tone = (c, k) => { const x = new THREE.Color(c); return '#' + (k < 0 ? x.lerp(new THREE.Color(0), -k) : x.lerp(new THREE.Color(1, 1, 1), k)).getHexString(); };
const ART = {
  plain() { }, stripes(g, b, t) { g.fillStyle = t; g.fillRect(-2, 1.5, 104, 5.5); g.fillRect(-2, 9, 104, 1.3); }, twotone(g, b, t) { poly(g, t, -2, 24, 22, 26, 60, 29, 102, 24, 102, 52, -2, 52); g.strokeStyle = tone(t, .5); g.lineWidth = 1.1; g.beginPath(); g.moveTo(-2, 22); g.lineTo(22, 24); g.lineTo(60, 27); g.lineTo(102, 22); g.stroke(); },
  scallop(g, b, t) { g.beginPath(); g.moveTo(-2, 5); g.bezierCurveTo(30, 6, 50, 10, 74, 9); g.bezierCurveTo(48, 13, 34, 16, 24, 19); g.bezierCurveTo(46, 19, 74, 21, 94, 20); g.bezierCurveTo(66, 25, 42, 27, 24, 28); g.bezierCurveTo(40, 30, 56, 32, 70, 35); g.bezierCurveTo(44, 37, 20, 40, -2, 43); g.fillStyle = t; g.fill(); g.strokeStyle = tone(t, .6); g.lineWidth = 1; g.stroke(); },
  flames(g, b, t) { for (const [c, k] of [[tone(t, -.55), 1.09], [t, 1], ['#e9c04a', .66]]) { g.fillStyle = c; g.beginPath(); g.moveTo(-3, 2); for (const [x, y, r] of [[58, 6, 20], [84, 15, 30], [66, 24, 22], [90, 31, 26], [52, 40, 14]]) { g.quadraticCurveTo(x * k * .55, y - 5, x * k, y - 1); g.quadraticCurveTo(x * k * .62, y + 1.5, r * k, y + 4.5); } g.lineTo(-3, 48); g.fill(); } },
  pin(g, b, t) { g.strokeStyle = t; g.lineWidth = 1; for (const o of [0, 3]) { g.beginPath(); g.moveTo(-2, 12 + o); g.bezierCurveTo(30, 10 + o, 60, 14 + o, 88 - o * 2, 24); g.bezierCurveTo(60, 34 - o, 30, 37 - o, -2, 36 - o); g.stroke(); } g.beginPath(); g.moveTo(88, 24); g.lineTo(99, 24); g.moveTo(80, 15); g.quadraticCurveTo(92, 16, 88, 24); g.quadraticCurveTo(92, 32, 80, 33); g.stroke(); },
  number(g, b, t, q) { g.fillStyle = t; g.fillRect(-2, 21, 104, 6); g.fillStyle = '#ece6d4'; g.beginPath(); g.ellipse(47, 24, 17 * q, 17, 0, 0, 7); g.fill(); g.strokeStyle = '#17171a'; g.lineWidth = 1.6; g.stroke(); },
  checker(g, b, t) { for (let i = 0; i < 18; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2 && i > j) { g.fillStyle = t; g.fillRect(30 + i * 4, 15 + j * 4.6, 4.1, 4.7); } g.fillStyle = t; g.fillRect(-2, 12, 104, 1.2); g.fillRect(-2, 35, 104, 1.2); },
  bolt(g, b, t) { const p = [-2, 20, 40, 14, 36, 22, 72, 17, 66, 25, 102, 22, 56, 34, 62, 27, 26, 33, 32, 25, -2, 31]; poly(g, tone(t, -.65), ...p.map((v, i) => i % 2 ? v + 2 : v)); poly(g, t, ...p); },
  shark(g, b, t, q) { poly(g, '#17171a', -3, 21, 30, 24, 57, 20, 49, 34, 24, 41, -3, 42); poly(g, '#8e1a14', -3, 23, 30, 26, 53, 22.500, 46, 32, 24, 38.500, -3, 39.500); for (let i = 0; i < 9; i++) { const x = -2 + i * 5.6; poly(g, '#ece6d4', x, 22.6 + (i < 5 ? i * .55 : 3.2 - (i - 4) * .7), x + 5.4, 23 + (i < 5 ? i * .55 : 3 - (i - 4) * .8), x + 2.7, 29 + (i < 5 ? i * .5 : 0)); poly(g, '#ece6d4', x, 40 - i * .8, x + 5.2, 39.500 - i * .9, x + 2.6, 33.500 - i * .4); } g.fillStyle = '#ece6d4'; g.beginPath(); g.ellipse(27, 14, 6.4 * q, 4.6, 0, 0, 7); g.fill(); g.fillStyle = '#17171a'; g.beginPath(); g.ellipse(25, 14.500, 2.6 * q, 2.6, 0, 0, 7); g.fill(); poly(g, '#17171a', 14, 8, 38, 10, 37, 13, 16, 11); },
  camo(g, b, t) { const r = T.rng(7), c = [t, tone(b, -.5), tone(b, .18), '#23241c']; for (let i = 0; i < 46; i++) { const x = r() * 104 - 2, y = r() * 52, w = 5 + r() * 11, h = 3 + r() * 5; g.fillStyle = c[i % 4]; g.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28, d = .6 + r() * .7; g.lineTo(x + cos(a) * w * d, y + sin(a) * h * d); } g.fill(); } },
};
function finish(c, g, cfg) {
  const { width: w, height: h } = c, im = g.getImageData(0, 0, w, h), D = im.data, n = T.noise(128, 10, 9), m = T.noise(128, 7, 23), r = T.rng(77), f = cfg.finish; for (let i = 0; i < w * h; i++) {
    const x = i % w, y = i / w | 0, j = (x >> 1) % 128 + ((y >> 1) % 128) * 128; let k = .92 + .16 * n[j]; if (f === 'flake') k *= r() > .86 ? 1.45 : .92 + r() * .14; const o = f === 'patina' ? m[j] * 1.25 + n[(x % 128) + (y % 128) * 128] * .45 : 0; for (let q = 0; q < 3; q++) { let v = D[i * 4 + q] * k; if (o > .92) v = [96, 54, 30][q] * (.6 + .9 * n[(x % 128) + (y % 128) * 128]); else if (o > .87) v = v * .55 + [150, 140, 126][q] * .45; D[i * 4 + q] = v; }
  } g.putImageData(im, 0, 0);
}
function lettering(g, t, x, y, s, w, col, edge) { g.font = FONT(s, 800, 'italic'); g.textAlign = 'center'; g.textBaseline = 'middle'; const k = min(1, w / max(1, g.measureText(t).width)); g.save(); g.translate(x, y); g.scale(k, 1); g.lineJoin = 'round'; if (edge) { g.lineWidth = s * .13; g.strokeStyle = edge; g.strokeText(t, 0, 0); } g.fillStyle = col; g.fillText(t, 0, 0); g.restore(); }
const lum = c => { const x = new THREE.Color(c); return x.r * .3 + x.g * .6 + x.b * .1; };
export function tankTex(cfg) {
  const N = 384, [c, g] = T.canvas(N), b = PAINTS[cfg.paint], t = PAINTS[cfg.trim], u = N / 100; g.fillStyle = b; g.fillRect(0, 0, N, N);
  for (const s of S2) {
    g.setTransform(0, u, s * u, 0, s > 0 ? 0 : N, 0); g.save(); g.beginPath(); g.rect(-2, 0, 104, 50); g.clip(); ART[cfg.livery](g, b, t, 1);
    // light along the shoulder, shade under the belly
    g.globalAlpha = .16; g.fillStyle = '#ffffff'; g.fillRect(-2, 9, 104, 3); g.globalAlpha = .28; g.fillStyle = '#000000'; g.fillRect(-2, 38, 104, 12); g.globalAlpha = 1; g.restore();
    g.setTransform(0, s * u, s * u, 0, s > 0 ? 0 : N, s > 0 ? 0 : N); const X = v => s > 0 ? v : 100 - v, big = (y, h, w, x) => { lettering(g, cfg.badge, X(x) + .7, y + .9, h, w, '#141113'); lettering(g, cfg.badge, X(x), y, h, w, '#f0e8d2', '#141113'); }; if (cfg.livery === 'number') lettering(g, '13', X(44), 25, 27, 30, '#17171a'); else if (cfg.tank === 'blade' || cfg.model === 'quad') { /* the name is on the wings */ } else if (cfg.badge && cfg.livery !== 'shark') big(24, 15, 50, 41); else if (cfg.badge) big(26, 9, 32, 67);
  } g.setTransform(1, 0, 0, 1, 0, 0); finish(c, g, cfg); return T.toTex(c, { nearest: true });
}
export function fenderTex(cfg) {
  const [c, g] = T.canvas(64), b = PAINTS[cfg.paint], t = PAINTS[cfg.trim], l = cfg.livery; g.fillStyle = b; g.fillRect(0, 0, 64, 64); g.fillStyle = t; if (l === 'stripes' || l === 'number') { g.fillRect(23, 0, 7, 64); g.fillRect(34, 0, 7, 64); } if (l === 'twotone' || l === 'scallop') { g.fillRect(0, 0, 14, 64); g.fillRect(50, 0, 14, 64); } if (l === 'pin') { g.fillRect(12, 0, 2, 64); g.fillRect(50, 0, 2, 64); } if (l === 'checker') for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.fillRect(24 + j * 4, i * 4, 4, 4); if (l === 'camo') { g.scale(.64, 1.28); ART.camo(g, b, t); g.setTransform(1, 0, 0, 1, 0, 0); } finish(c, g, cfg); return T.toTex(c, { nearest: true });
}
// flat side panels are mapped straight from the side: z -.86…+.48, y .66…1.04, left flank on the top half
export const SV = { z0: -.86, z1: .48, y0: .66, y1: 1.04 };
export const sideUV = (s, y, z) => { const x = (SV.z1 - z) / (SV.z1 - SV.z0), v = (SV.y1 - y) / (SV.y1 - SV.y0); return s > 0 ? [x, 1 - v / 2] : [1 - x, .5 - v / 2]; };
export function sideTex(cfg) {
  const W = 512, H = 192, [c, g] = T.canvas(W, H * 2), b = PAINTS[cfg.paint], t = PAINTS[cfg.trim], ink = lum(b) > .16 ? '#141416' : '#e6e1d2', px = z => (SV.z1 - z) / (SV.z1 - SV.z0) * W, py = y => (SV.y1 - y) / (SV.y1 - SV.y0) * H; g.fillStyle = b; g.fillRect(0, 0, W, H * 2);
  for (const s of S2) {
    const o = s > 0 ? 0 : H; g.save(); g.beginPath(); g.rect(0, o, W, H); g.clip(); g.setTransform(s, 0, 0, 1, s > 0 ? 0 : W, o); g.save(); g.scale(px(-.2) / 100, py(.82) / 50); g.beginPath(); g.rect(-2, -2, 104, 54); g.clip(); ART[cfg.livery](g, b, t, .62); g.restore();
    if (cfg.model === 'quad') {
      poly(g, tone(b, -.34), px(.50), py(.70), px(.30), py(.72), px(.06), py(.75), px(-.10), py(.84), px(-.10), py(.66), px(.50), py(.66)); poly(g, t, px(.46), py(.752), px(.26), py(.765), px(.05), py(.80), px(.26), py(.785));
      g.setTransform(1, 0, 0, 1, 0, o); const X = z => s > 0 ? px(z) : W - px(z); lettering(g, cfg.livery === 'number' ? '13' : cfg.badge || '', X(.19), py(.895), cfg.livery === 'number' ? 52 : 40, cfg.livery === 'number' ? 54 : 104, ink, lum(b) > .16 ? null : '#17171a'); g.restore(); continue;
    }
    if (cfg.model === 'sport') {
      // a bright edge under the shoulder, the name on the wing and the size on the tail
      poly(g, tone(b, -.38), px(.52), py(.812), px(.40), py(.69), px(.33), py(.70), px(.20), py(.80), px(.06), py(.85), px(.24), py(.835)); poly(g, t, px(.50), py(.828), px(.26), py(.848), px(.02), py(.872), px(.26), py(.862)); poly(g, tone(b, -.34), px(-.31), py(.77), px(-.46), py(.752), px(-.64), py(.806), px(-.83), py(.886), px(-.62), py(.836));
      g.setTransform(1, 0, 0, 1, 0, o); const X = z => s > 0 ? px(z) : W - px(z), ol = lum(b) > .16 ? null : '#17171a'; lettering(g, cfg.livery === 'number' ? '13' : cfg.badge || '', X(.232), py(.914), cfg.livery === 'number' ? 38 : 27, cfg.livery === 'number' ? 44 : 104, ink, ol); g.font = FONT(26, 800, 'italic'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink; g.fillText('800', X(-.60), py(.852)); g.restore(); continue;
    }
    // factory shading: dark inlay hooked around the lower front, light upper edge
    poly(g, '#17171a', px(.46), py(.875), px(.36), py(.884), px(.20), py(.872), px(.04), py(.856), px(-.06), py(.853), px(-.21), py(.835), px(-.21), py(.81), px(.46), py(.82)); poly(g, '#17171a', px(.45), py(.905), px(.395), py(.925), px(.330), py(.912), px(.300), py(.882), px(.45), py(.86)); g.strokeStyle = tone(b, .55); g.lineWidth = 2.5; g.beginPath(); for (const [z, y] of [[.40, .925], [.24, .992], [.10, 1.002], [.02, .963], [-.06, .893]]) g.lineTo(px(z), py(y)); g.stroke();
    poly(g, tone(b, -.32), px(-.30), py(.735), px(-.44), py(.72), px(-.60), py(.775), px(-.84), py(.86), px(-.84), py(.80), px(-.30), py(.66));
    g.setTransform(1, 0, 0, 1, 0, o); const X = z => s > 0 ? px(z) : W - px(z); if (cfg.livery === 'number') lettering(g, '13', X(.155), py(.940), 54, 62, '#17171a'); else if (cfg.badge) lettering(g, cfg.badge, X(.125), py(.935), 48, 104, ink, lum(b) > .16 ? null : '#17171a'); const f = X(-.500), q = py(.775); g.font = FONT(34, 800, 'italic'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink; g.fillText('Alp', f - 13, q); g.fillStyle = '#c4241a'; g.font = FONT(40, 800, 'italic'); g.fillText('X', f + 17, q); g.restore();
  } g.setTransform(1, 0, 0, 1, 0, 0); finish(c, g, cfg); return T.toTex(c, { nearest: true });
}

// ---------- shapes ----------
export const shift = (k, d) => ({ add(m, ...g) { k.add(m, ...g.flat().map(x => x.translate(...d))); return this; } });
export const bolt = (x, y, z, r = .006, h = .008) => spun([[0, -h / 2], [r, -h / 2], [r, h / 2], [0, h / 2]], 6, 'x', x, y, z);
export const fwd = (p, x, y, z, n = 24, rx = 0) => at(at(turn(p, 0, 0, 0, n), 0, 0, 0, 0, -PI / 2), x, y, z, rx);
export const aft = (p, x, y, z, n = 24, rx = 0) => at(at(turn(p, 0, 0, 0, n), 0, 0, 0, 0, PI / 2), x, y, z, rx);
// aim a shape built along +X from a towards b
export const along = (g, a, b) => { const d = v3(b).clone().sub(v3(a)).normalize(); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d)); return g.translate(...v3(a)); };
export const springs = (a, b, r, n, w = .0045) => { a = v3(a); b = v3(b); const d = b.clone().sub(a), l = d.length(), g = new THREE.TubeGeometry(new (class extends THREE.Curve { getPoint(t, o = new THREE.Vector3()) { const w = t * n * PI * 2; return o.set(cos(w) * r, t * l, sin(w) * r); } })(), n * 7, w, 3); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return g.translate(a.x, a.y, a.z); };
const surf = (P, U, nu, nv, flip) => { const I = []; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; flip ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
// curved mudguard: angle 0 points up, positive toward the front
export function fender([, y, z], R, a0, a1, w, n = 12, crown = .034) { const m = 6, P = [], U = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, e = min(1, min(i, n - i) / 1.6 + .66); for (let j = 0; j <= m; j++) { const b = (j / m - .5) * PI * .96, r = R + crown * cos(b) - .012, x = w * e * sin(b); P.push(x, y + cos(a) * r, z + sin(a) * r); U.push(j / m, i / n); } } return surf(P, U, m, n, 1); }
// windscreen or cowl: a slice of a cone around a vertical axis at z = zc. rows: [y, radius, z shift, half angle]
export function cowl(zc, rows, n = 8) { const P = [], U = []; rows.forEach(([y, r, dz, a], j) => { for (let i = 0; i <= n; i++) { const t = (i / n * 2 - 1) * a; P.push(sin(t) * r, y, zc + dz + cos(t) * r); U.push(i / n, j / (rows.length - 1)); } }); return surf(P, U, n, rows.length - 1, 0); }
// flat-faced body panel from a side outline [z, y]; x0 at the rim, x1 on the raised face
export function panel(pts, s, x0, x1, inset = .84) {
  const n = pts.length, cz = pts.reduce((a, p) => a + p[0], 0) / n, cy = pts.reduce((a, p) => a + p[1], 0) / n, fx = (x, z, y) => typeof x === 'function' ? x(z, y) : x, O = pts.map(([z, y]) => [s * fx(x0, z, y), y, z]), I = pts.map(([z, y]) => { const q = cz + (z - cz) * inset, r = cy + (y - cy) * inset; return [s * fx(x1, q, r), r, q]; }), P = [], U = [];
  const tri = (a, b, c) => { const nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]); for (const p of (nx * s < 0 ? [a, c, b] : [a, b, c])) { P.push(...p); U.push(...sideUV(s, p[1], p[2])); } };
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(O[i], O[j], I[j]); tri(O[i], I[j], I[i]); } for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(I.map(p => new THREE.Vector2(p[2], p[1])), [])) tri(I[a], I[b], I[c]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g;
}

// ---------- crisp and surface-hugging shapes ----------
// lathe around Y whose profile edges stay sharp. Runs from the bottom centre outwards, up, and back in.
export function spin(prof, n = 14) {
  const P = [], N = [], U = [], I = []; for (let j = 0; j < prof.length - 1; j++) { const a = prof[j], b = prof[j + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, o = P.length / 3; for (let i = 0; i <= n; i++) { const t = i / n * PI * 2, S = sin(t), C = cos(t); for (const q of [a, b]) { P.push(q[0] * S, q[1], q[0] * C); N.push(dy / l * S, -dx / l, dy / l * C); U.push(i / n, q[1]); } } for (let i = 0; i < n; i++) { const q = o + i * 2; if (a[0] > 1e-5) I.push(q, q + 2, q + 1); if (b[0] > 1e-5) I.push(q + 1, q + 2, q + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
const DIR = { x: [0, 0, -PI / 2], X: [0, 0, PI / 2], y: [0, 0, 0], Y: [PI, 0, 0], z: [PI / 2, 0, 0], Z: [-PI / 2, 0, 0] };
// the same, pointing along an axis: x, y, z, or X, Y, Z for the negative direction
export const spun = (prof, n, dir, x, y, z) => at(at(spin(prof, n), 0, 0, 0, ...DIR[dir]), x, y, z);
// flat plate lying in the xz plane with its corners cut
export const plate = (w, d, t, r, x = 0, y = 0, z = 0) => at(rbox(w, d, t, r, 0, 0, 0, PI / 2), x, y, z);
// skin rings of points into a closed, flat-shaded solid
export function hull(rings) {
  const P = [], K = rings[0].length, mid = r => r.reduce((a, p) => [a[0] + p[0] / K, a[1] + p[1] / K, a[2] + p[2] / K], [0, 0, 0]), tri = (a, b, c, o) => { const n = new THREE.Vector3().crossVectors(new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2])); (n.x * (a[0] - o[0]) + n.y * (a[1] - o[1]) + n.z * (a[2] - o[2]) < 0 ? [a, c, b] : [a, b, c]).forEach(p => P.push(...p)); };
  for (let j = 0; j < rings.length - 1; j++) { const A = rings[j], B = rings[j + 1], m = mid(A), q = mid(B), o = m.map((v, i) => (v + q[i]) / 2); for (let i = 0; i < K; i++) { const n = (i + 1) % K; tri(A[i], A[n], B[n], o); tri(A[i], B[n], B[i], o); } }
  for (const [r, o] of [[rings[0], mid(rings[1])], [rings[rings.length - 1], mid(rings[rings.length - 2])]]) for (let i = 1; i < K - 1; i++) tri(r[0], r[i], r[i + 1], o);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.computeVertexNormals(); return g;
}
// flat bar bent along a path. Its face looks sideways, or up and down with flat = true.
export function strap(pts, w, t, n = 8, flat = false) { const c = new THREE.CatmullRomCurve3(pts.map(v3)), R = []; for (let i = 0; i <= n; i++) { const p = c.getPoint(i / n), d = c.getTangent(i / n), l = Math.hypot(d.y, d.z) || 1, u = [0, -d.z / l, d.y / l], a = flat ? [w / 2, 0, 0] : u.map(v => v * w / 2), b = flat ? u.map(v => v * t / 2) : [t / 2, 0, 0]; R.push([[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([e, f]) => [p.x + a[0] * e + b[0] * f, p.y + a[1] * e + b[1] * f, p.z + a[2] * e + b[2] * f])); } return hull(R); }
const out = (P, U, nu, nv, o) => { const g = surf(P, U, nu, nv, 0), j = (nv >> 1) * (nu + 1) + (nu >> 1), n = g.attributes.normal; if (n.getX(j) * (P[j * 3] - o[0]) + n.getY(j) * (P[j * 3 + 1] - o[1]) + n.getZ(j) * (P[j * 3 + 2] - o[2]) >= 0) return g; return surf(P, U, nu, nv, 1); };
// where the surface of a loft is, so other things can sit on it
export function skin(sec, sub = 2) {
  const S = stations(sec, sub), up = S[S.length - 1][0] > S[0][0]; const at = z => { let i = 0; while (i < S.length - 2 && (up ? S[i + 1][0] < z : S[i + 1][0] > z)) i++; const a = S[i], b = S[i + 1], u = max(0, min(1, (z - a[0]) / (b[0] - a[0]))); return a.map((v, k) => v + (b[k] - v) * u); };
  return { S, at, x(z, y) { const [, w, b, t, e = 2.4, cx = 0] = at(z), v = min(1, abs(y - (b + t) / 2) / ((t - b) / 2)); return cx + w * (1 - v ** e) ** (1 / e); }, top(z, x) { const [, w, b, t, e = 2.4, cx = 0] = at(z), v = min(1, abs(x - cx) / w); return (b + t) / 2 + (t - b) / 2 * (1 - v ** e) ** (1 / e); } };
}
// rounded pad moulded to the flank of a loft
export function pad(sk, s, zc, yc, hz, hy, off = .006, pw = 2.8, n = 14) { const P = [], U = [], R = [[1, -.004], [.94, off * .8], [.80, off], [.4, off], [0, off]]; for (const [r, o] of R) for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, c = cos(a), d = sin(a), z = zc + hz * r * Math.sign(c) * abs(c) ** (2 / pw), y = yc + hy * r * Math.sign(d) * abs(d) ** (2 / pw); P.push(s * (sk.x(z, y) + o), y, z); U.push(i / n, r); } return out(P, U, n, R.length - 1, [0, yc, zc]); }
// sticker that follows the flank of a loft
export function wrapOn(sk, s, key, zc, yc, w, h, off = .002, nz = 6, ny = 3) { const [rx, ry, rw, rh] = REC[key], P = [], U = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nz; i++) { const u = i / nz, v = j / ny, z = zc + s * w * (.5 - u), y = yc + h * (.5 - v); P.push(s * (sk.x(z, y) + off), y, z); U.push((rx + u * rw) / SHEET, 1 - (ry + v * rh) / SHEET); } return out(P, U, nz, ny, [0, yc, zc]); }
// band around a loft at one station, from angle a0 to a1 (0 is the top, positive to the left)
export function hoop(sk, z, wz, off, a0 = -PI, a1 = PI, n = 14) { const P = [], U = [], f = (z, o, a) => { const [, w, b, t, e = 2.4, cx = 0] = sk.at(z), S = sin(a), C = cos(a); return [cx + (w + o) * Math.sign(S) * abs(S) ** (2 / e), (b + t) / 2 + ((t - b) / 2 + o) * Math.sign(C) * abs(C) ** (2 / e), z]; }; [[-.5, -.001], [-.42, off], [.42, off], [.5, -.001]].forEach(([q, o], j) => { for (let i = 0; i <= n; i++) { P.push(...f(z + q * wz, o, a0 + (a1 - a0) * i / n)); U.push(i / n, j / 3); } }); const c = sk.at(z); return out(P, U, n, 3, [c[5] ?? 0, (c[2] + c[3]) / 2, z]); }
// piping sewn round the widest line of a seat or bag
export function piping(sk, r = .006, inset = 0, lift = 0) { const L = sk.S.map(q => [(q[5] ?? 0) + q[1] - inset, (q[2] + q[3]) / 2 + lift, q[0]]), R = sk.S.map(q => [(q[5] ?? 0) - q[1] + inset, (q[2] + q[3]) / 2 + lift, q[0]]).reverse(), all = [...L, ...R]; return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(all.map(v3), true), all.length * 2, r, 4, true); }
// mudguard with a crown, side skirts, a rolled edge and a dark inside. Angle 0 is up, positive is forward.
const CS = [[-1, -1], [-1, 0], [-.88, .5], [-.52, .88], [0, 1], [.52, .88], [.88, .5], [1, 0], [1, -1]];
export function mudguard(k, [, cy, cz], R, a0, a1, w, { crown = .026, skirt = .03, n = 12, m = 'paint', edge = 'trimP', tip = [.72, .72], flare = [0, 0] } = {}) {
  const sect = (u, o) => { const a = a0 + (a1 - a0) * u, e0 = min(1, u * n / 1.6), e1 = min(1, (1 - u) * n / 1.6), e = min(tip[0] + (1 - tip[0]) * e0, tip[1] + (1 - tip[1]) * e1), f = flare[0] * max(0, 1 - u * 4) ** 2 + flare[1] * max(0, 1 - (1 - u) * 4) ** 2; return CS.map(([x, h]) => { const r = R + f + o + (h >= 0 ? h * crown : h * skirt * min(e0, e1)); return [(w + o) * x * e, cy + cos(a) * r, cz + sin(a) * r]; }); };
  const S = Array.from({ length: n + 1 }, (_, i) => sect(i / n, 0)), Q = Array.from({ length: n + 1 }, (_, i) => sect(i / n, -.004)), U = S.flatMap((r, i) => r.flatMap((_, j) => [j / 8, i / n])); k.add(m, out(S.flat(2), U, 8, n, [0, cy, cz])); k.add('plastic', out(Q.flat(2), U, 8, n, [0, cy, cz]));
  for (const j of [0, 8]) k.add(edge, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(S.map(r => v3(r[j]))), n, .0042, 4)); for (const r of [S[0], S[n]]) k.add(edge, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(r.map(v3)), 8, .0042, 4));
}
// fairing: rows of [y, half-width, depth, z of the axis, half angle], with round holes [x, y, r] cut for lamps
export function shell(rows, n = 14, sub = 2, holes = []) {
  const S = stations(rows, sub), N = n + 1, P = [], U = [], at = y => { let i = 0; while (i < S.length - 2 && S[i + 1][0] < y) i++; const a = S[i], b = S[i + 1], u = max(0, min(1, (y - a[0]) / (b[0] - a[0]))); return a.map((v, k) => v + (b[k] - v) * u); }, zAt = (x, y) => { const [, rx, rz, zc] = at(y); return zc + rz * Math.sqrt(max(0, 1 - (x / rx) ** 2)); };
  S.forEach(([y, rx, rz, zc, a], j) => { for (let i = 0; i <= n; i++) { const t = (i / n * 2 - 1) * a; P.push([sin(t) * rx, y, zc + cos(t) * rz]); U.push(i / n, j / (S.length - 1)); } });
  const keep = [], cut = new Set(), used = new Set(); for (let j = 0; j < S.length - 1; j++) for (let i = 0; i < n; i++) { const c = [j * N + i, j * N + i + 1, (j + 1) * N + i, (j + 1) * N + i + 1], x = (P[c[0]][0] + P[c[3]][0]) / 2, y = (P[c[0]][1] + P[c[3]][1]) / 2; if (holes.some(([hx, hy, r]) => Math.hypot(x - hx, y - hy) < r && P[c[0]][2] > S[j][3])) c.forEach(v => cut.add(v)); else { keep.push(c); c.forEach(v => used.add(v)); } }
  for (const v of cut) if (used.has(v)) { const p = P[v], [hx, hy, r] = [...holes].sort((a, b) => abs(Math.hypot(p[0] - a[0], p[1] - a[1]) - a[2]) - abs(Math.hypot(p[0] - b[0], p[1] - b[1]) - b[2]))[0], d = Math.hypot(p[0] - hx, p[1] - hy) || 1; p[0] = hx + (p[0] - hx) / d * r; p[1] = hy + (p[1] - hy) / d * r; p[2] = zAt(p[0], p[1]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(keep.flatMap(([a, b, c, d]) => [a, b, c, b, d, c])); g.computeVertexNormals();
  const rim = holes.map(([hx, hy, r]) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => { const a = i / 12 * PI * 2, x = hx + cos(a) * r, y = hy + sin(a) * r; return new THREE.Vector3(x, y, zAt(x, y) + .001); }), true), 20, .007, 5, true));
  const edge = [Array.from({ length: N }, (_, i) => P[i]), Array.from({ length: N }, (_, i) => P[(S.length - 1) * N + i]), S.map((_, j) => P[j * N]), S.map((_, j) => P[j * N + n])].map(l => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l.map(v3)), l.length * 2, .0045, 4)); return { g, rim, edge, zAt };
}
// a bent plate across the bike: rows of [y, z]
export function panelPlate(w, rows, t = .006) { const P = [], I = []; rows.forEach(([y, z], j) => { const q = w * (j === 0 || j === rows.length - 1 ? .72 : 1); for (const [x, u] of [[-q - .012, .045], [-q, 0], [q, 0], [q + .012, .045]]) P.push(x, y + u * (z < .28 ? 1 : .2), z - u * (z < .28 ? .1 : 1)); if (j) for (let i = 0; i < 3; i++) { const a = (j - 1) * 4 + i, b = a + 1, c = a + 4, d = c + 1; I.push(a, b, c, b, d, c); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); return g; }
