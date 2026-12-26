// The road in front of the bike, drawn from above into a small picture. Buildings and trees that hide any of it from the camera open up (see onRoad in facade.js).
import * as THREE from 'three';
import { ROAD } from './facade.js';
const { min, max, abs, hypot, floor, sin, cos } = Math, S = 256, SPAN = 230, HN = 33, near = (x, z, p, i) => { const ax = p[i], az = p[i + 1], dx = p[i + 2] - ax, dz = p[i + 3] - az, l = dx * dx + dz * dz || 1e-9, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / l)); return [ax + dx * t, az + dz * t, hypot(ax + dx * t - x, az + dz * t - z), t]; };
export class Ahead {
  constructor(city) { this.c = city; const c = document.createElement('canvas'); c.width = c.height = S; this.g = c.getContext('2d'); this.t = ROAD.rdT.value = new THREE.CanvasTexture(c); this.t.flipY = false; this.t.generateMipmaps = false; this.t.minFilter = THREE.LinearFilter; this.H = new Uint8Array(HN * HN * 4); this.h = ROAD.rdH.value = new THREE.DataTexture(this.H, HN, HN); this.h.magFilter = this.h.minFilter = THREE.LinearFilter; this.at = null; this.wait = 0; this.path = []; }
  // every street piece near by, once, in world metres
  streets(x, z, R) { const o = [], seen = new Set(); for (const c of this.c.around(x, z, R)) for (const r of c.roads) { if (r.k > 8 || seen.has(r)) continue; seen.add(r); r.wp ??= Float64Array.from(r.p, (v, i) => v + (i % 2 ? c.Z : c.X)); o.push(r); } return o; }
  // follow the street the way the bike points, then the straightest way on, for L metres
  trace(x, z, yaw, L) {
    const R = this.streets(x, z, L), hx = sin(yaw), hz = cos(yaw); let best = null, bs = 15; for (const r of R) for (let i = 0; i + 3 < r.wp.length; i += 2) { const q = near(x, z, r.wp, i); if (q[2] > 14) continue; const dx = r.wp[i + 2] - r.wp[i], dz = r.wp[i + 3] - r.wp[i + 1], l = hypot(dx, dz) || 1, a = (dx * hx + dz * hz) / l, s = max(0, q[2] - r.w / 2) + q[2] * .2 + (1 - abs(a)) * 5 + (r.k > 7 ? 2 : 0); if (s < bs) { bs = s; best = { r, i, d: a < 0 ? -1 : 1, x: q[0], z: q[1] }; } }
    const out = []; if (!best) return { out, R }; let { r, i, d } = best, px = best.x, pz = best.z, left = L, leg = { r, p: [px, pz] }; out.push(leg); const been = new Set([r]);
    for (let hop = 0; hop < 60 && left > 0; hop++) {
      const P = r.wp; let j = d > 0 ? i + 2 : i, ux = hx, uz = hz; while (j >= 0 && j < P.length && left > 0) { const dx = P[j] - px, dz = P[j + 1] - pz, l = hypot(dx, dz); if (l > .01) { ux = dx / l; uz = dz / l; const k = min(1, left / l); px += dx * k; pz += dz * k; left -= l; leg.p.push(px, pz); } j += d * 2; }
      let nx = null, ns = 1.9; for (const q of R) { if (been.has(q)) continue; for (let m = 0; m + 3 < q.wp.length; m += 2) { const s = near(px, pz, q.wp, m); if (s[2] > 1.6) continue; const dx = q.wp[m + 2] - q.wp[m], dz = q.wp[m + 3] - q.wp[m + 1], l = hypot(dx, dz); if (l < .05) continue; const a = (dx * ux + dz * uz) / l; for (const e of [1, -1]) { if (e > 0 ? s[3] > .999 && m + 4 >= q.wp.length : s[3] < .001 && m === 0) continue; const c = 1 - a * e + (q.n && q.n === r.n ? -.35 : 0) + (q.k > 7 ? .4 : 0) + s[2] * .1; if (c < ns) { ns = c; nx = { r: q, i: m, d: e }; } } } }
      if (!nx) break; ({ r, i, d } = nx); been.add(r); leg = { r, p: [px, pz] }; out.push(leg);
    } return { out, R };
  }
  draw(x, z, yaw, L) {
    const { g } = this, k = S / SPAN, ox = x + sin(yaw) * 55 - SPAN / 2, oz = z + cos(yaw) * 55 - SPAN / 2, { out, R } = this.trace(x, z, yaw, L), back = this.trace(x, z, yaw + Math.PI, 34).out; this.path = out; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.setTransform(k, 0, 0, k, -ox * k, -oz * k); g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; const stroke = (p, w) => { g.lineWidth = w; g.beginPath(); for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); g.stroke(); };
    stroke([x - sin(yaw) * 6, z - cos(yaw) * 6, x + sin(yaw) * 16, z + cos(yaw) * 16], 9); const on = new Set(out.map(l => l.r)); for (const l of [...out, ...back]) stroke(l.p, l.r.w + 5);
    // the first stretch of every side street
    for (const q of R) { if (on.has(q) || q.k > 7) continue; const P = q.wp; let hit = -1; for (let m = 0; m < P.length && hit < 0; m += 2) if (abs(P[m] - x) < L && abs(P[m + 1] - z) < L) for (const l of out) { for (let i = 0; i + 3 < l.p.length; i += 2) if (near(P[m], P[m + 1], l.p, i)[2] < 1.6) { hit = m; break; } if (hit >= 0) break; } if (hit < 0) continue; for (const d of [-2, 2]) { const p = [P[hit], P[hit + 1]]; let left = 26; for (let m = hit + d; m >= 0 && m < P.length && left > 0; m += d) { const a = p.at(-2), b = p.at(-1), l = hypot(P[m] - a, P[m + 1] - b), f = l > left ? left / l : 1; p.push(a + (P[m] - a) * f, b + (P[m + 1] - b) * f); left -= l; } if (p.length > 2) stroke(p, q.w + 4); } }
    g.setTransform(1, 0, 0, 1, 0, 0); g.strokeStyle = '#000'; g.lineWidth = 4; g.strokeRect(0, 0, S, S); this.t.needsUpdate = true; const y = this.y = this.c.land(x, z), st = SPAN / (HN - 1); for (let j = 0; j < HN; j++) for (let i = 0; i < HN; i++) this.H[(j * HN + i) * 4] = max(0, min(255, Math.round(((this.c.land(ox + i * st, oz + j * st) - y) / 64 + .5) * 255))); this.h.needsUpdate = true;
    ROAD.rdA.value.set(ox, oz, 1 / SPAN, ROAD.rdA.value.w); this.at = [x, z, yaw];
  }
  off() { ROAD.rdA.value.w = 0; this.at = null; }
  // on: riding. yaw, pitch: the camera's
  update(dt, on, x, z, head, L, yaw, pitch) {
    const A = ROAD.rdA.value; A.w += ((on ? 1 : 0) - A.w) * (1 - Math.exp(-dt * 5)); if (!on) { if (A.w < .02) { A.w = 0; this.at = null; } } else { this.wait -= dt; const a = this.at; if (!a || this.wait <= 0 && (hypot(x - a[0], z - a[1]) > 2.5 || abs(Math.sin((head - a[2]) / 2)) > .06)) { this.wait = .12; this.draw(x, z, head, L); } }
    if (A.w > 0) { const c = cos(pitch) / sin(pitch); ROAD.rdB.value.set(sin(yaw) * c, cos(yaw) * c, this.y || 0); }
  }
}
