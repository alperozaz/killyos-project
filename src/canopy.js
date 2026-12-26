// The roof over a petrol station's pumps. From above it fades out while he is under it or hidden behind it, and comes back when he leaves; its shadow stays, and so does the dry ground beneath.
import * as THREE from 'three';
import { box, merge } from './geo.js';
import { boardOf } from './blocks.js';
const { sin, cos, tan, abs, min, max } = Math, HW = 4.8, HD = 6.55, LOW = 4.64, TOP = 5.37;
// r: { x, y, z, a, n }. a: which way its long side runs. c: the square it stands in
export function canopy(c, r) {
  const g = new THREE.Group(), [bg, fg] = boardOf({ n: r.n, k: 'fuel' }), cv = document.createElement('canvas'); cv.width = 1024; cv.height = 128; const q = cv.getContext('2d'); q.fillStyle = bg; q.fillRect(0, 0, 1024, 58); q.fillStyle = fg; q.fillRect(0, 50, 1024, 3); q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = '700 40px Oswald, "Arial Narrow", sans-serif'; q.fillText(r.n.toLocaleUpperCase('tr'), 512, 27); for (let i = 0; i < 34; i++) { q.fillStyle = `rgba(30,24,18,${.03 + i % 5 * .02})`; q.fillRect(i * 131 % 1024, 0, 3 + i % 6 * 5, 58); }
  // the rest of the sheet: plain brand colour, roof, ceiling, lamps
  [bg, '#a9a69c', '#d9d7cd', '#f4f2e6'].forEach((k, i) => { q.fillStyle = k; q.fillRect(i * 256, 64, 256, 64); });
  const flat = (g, i) => { const U = g.attributes.uv; for (let k = 0; k < U.count; k++) U.setXY(k, (i * 256 + 128) / 1024, .25); return g; }, name = (g, u) => { const U = g.attributes.uv; for (let k = 0; k < U.count; k++) { const e = (k / 4 | 0) < 2; U.setXY(k, e ? (512 + (U.getX(k) - .5) * u) / 1024 : (256 * .5) / 1024, e ? 1 - (1 - U.getY(k)) * 57 / 128 : .25); } return g; };
  const m = new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(cv) }); m.map.colorSpace = THREE.SRGBColorSpace; m.map.anisotropy = 8; m.emissive.set(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = 0; const roof = new THREE.Mesh(merge([flat(box(HW * 2 - .1, .1, HD * 2 - .1, 0, 4.86, 0), 1), flat(box(HW * 2 - .1, .06, HD * 2 - .1, 0, 4.72, 0), 2), ...[-1, 1].map(e => name(box(.1, .73, HD * 2, e * HW, (LOW + TOP) / 2, 0), 1024)), ...[-1, 1].map(e => flat(box(HW * 2, .73, .1, 0, (LOW + TOP) / 2, e * HD), 0)), ...[-1, 1].flatMap(x => [1.3, 3.9].flatMap(u => [-4.2, 0, 4.2].map(z => flat(box(.5, .05, .9, x * u, 4.67, z), 3))))]), m);
  roof.castShadow = roof.receiveShadow = true; roof.userData.own = 1; g.add(roof); g.position.set(r.x - c.x, r.y, r.z - c.z); g.rotation.y = r.a; r.m = m; r.k = 1; return g;
}
const inside = (r, x, z, e) => { const dx = x - r.x, dz = z - r.z, s = sin(r.a), c = cos(r.a); return abs(dx * c - dz * s) < HW + e && abs(dx * s + dz * c) < HD + e; };
// the one he stands under, if any
export const over = (list, p, e = 0) => list.find(r => p.y < r.y + 4 && inside(r, p.x, p.z, e));
// does it hide him from a camera that looks down at this pitch? checked at his feet and his head
const hides = (r, p, v) => inside(r, p.x, p.z, .4) || [.1, 1.8].some(h => { const t = (r.y + LOW - p.y - h) / tan(max(.2, v.pitch)); return t > 0 && inside(r, p.x + sin(v.yaw) * t, p.z + cos(v.yaw) * t, .7); });
// room: he is indoors, where the roof out front only covers up the shop
// day: light thrown back up from the forecourt, without which the ceiling is black
export function fade(list, dt, p, v, eyes, room, day) { for (const r of list) { if (!r.m) continue; r.m.emissiveIntensity = .2 * day; const to = !eyes && (room ? Math.hypot(r.x - p.x, r.z - p.z) < 24 : p.y < r.y + 4 && hides(r, p, v)) ? 0 : 1; if (r.k === to) continue; r.k = to > r.k ? min(1, r.k + dt * 4) : max(0, r.k - dt * 4); if (eyes) r.k = 1; const m = r.m, h = r.k < 1; if (m.alphaHash !== h) { m.alphaHash = h; m.needsUpdate = true; } m.opacity = r.k; m.colorWrite = m.depthWrite = r.k > .02; } }
