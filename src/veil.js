// Who stands behind a building, seen from the camera. The building turns see-through round him, and what is inside it stays out of the picture there.
import { CUT } from './facade.js';
const { min, max, abs, hypot, sin, cos, tan, exp } = Math, MOST = 5;
export class Veil {
  constructor(app) { this.a = app; this.open = new Map(); this.hid = new Set(); this.tall = new Set(); this.near = []; this.at = [1e9, 0]; this.wait = 0; this.list = []; }
  // the buildings round about, once every few steps
  gather(x, z) { const { city } = this.a; if (hypot(x - this.at[0], z - this.at[1]) < 6 && this.ver === city.ver) return; this.at = [x, z]; this.ver = city.ver; this.near = []; for (const c of city.around(x, z, 70)) for (const b of c.blds) if (b.t !== 10 && b.g !== undefined && b.X + b.b[0] < x + 70 && b.X + b.b[2] > x - 70 && b.Z + b.b[1] < z + 70 && b.Z + b.b[3] > z - 70) this.near.push(b); }
  // the buildings a line crosses on its way up to the camera. up: how much it climbs per metre. top: only those that are high enough to be in the way
  cross(x, z, y, ux, uz, up, top, f) {
    for (const b of this.near) {
      const H = b.g + b.h + .4, L = top ? (H - y) / up : 40; if (L <= 0) continue; const px = x - b.X, pz = z - b.Z, q = b.b, ex = px + ux * L, ez = pz + uz * L; if (max(px, ex) < q[0] || min(px, ex) > q[2] || max(pz, ez) < q[1] || min(pz, ez) > q[3]) continue; const p = b.p, n = p.length;
      for (let i = 0; i < n; i += 2) { const j = (i + 2) % n, ax = p[i] - px, az = p[i + 1] - pz, bx = p[j] - px, bz = p[j + 1] - pz, s = ux * az - uz * ax, t = ux * bz - uz * bx; if (s > 0 === t > 0) continue; const k = s / (s - t), d = (ax + (bx - ax) * k) * ux + (az + (bz - az) * k) * uz; if (d > .1 && d < L) { if (f(b)) return; break; } }
    }
  }
  hidden(x, y, z, ux, uz, up) { let n = 0; for (const h of [.45, 1.05, 1.65]) this.cross(x, z, y + h, ux, uz, up, 1, () => { n++; return 1; }); return n > 1; }
  // whoever is in a building is not behind it: a wall never gives away who is inside
  indoors(q) { return this.near.some(b => { const p = b.p, n = p.length, x = q.x - b.X, z = q.z - b.Z; let o = false; for (let i = 0, j = n - 2; i < n; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) o = !o; return o; }); }
  // he, and up to four others he can see
  update(dt, f, on) {
    const { a } = this, { view, me, net, horde, bandits } = a, k = 1 - exp(-dt * 9); if ((this.wait -= dt) <= 0) {
      this.wait = .1; this.list = []; const ux = sin(view.yaw), uz = cos(view.yaw), up = tan(view.pitch); if (on) {
        this.gather(f.x, f.z); const L = []; for (const p of net.mates) if (p.on !== 0 && p.on !== false) L.push(p); for (const q of bandits.list) if (q.shown && q.st !== 'dead') L.push(q); for (const q of horde.list) if (q.b?.g.visible && q.st !== 'dead') L.push(q);
        const O = L.map(q => [hypot(q.x - f.x, q.z - f.z), q]).filter(q => q[0] < 40).sort((p, q) => p[0] - q[0]).map(q => q[1]); if (this.hidden(f.x, f.y, f.z, ux, uz, up)) this.list.push(f); let n = 0; for (const q of O) { if (n > 3) break; if (!this.indoors(q) && this.hidden(q.x, q.g ?? q.y, q.z, ux, uz, up)) { this.list.push(q); n++; } }
      }
      // which buildings must not show their rooms there: all that reach into the way, high or low
      this.hid.clear(); this.tall.clear(); for (const [q] of this.open) this.behind(q, q === f ? CUT.cut.value.x : 1.9, ux, uz, up); for (const q of this.list) if (!this.open.has(q)) { this.open.set(q, 0); this.behind(q, q === f ? CUT.cut.value.x : 1.9, ux, uz, up); }
    }
    for (const [q, w] of this.open) { const v = w + ((this.list.includes(q) ? 1 : 0) - w) * k; if (v < .03 && !this.list.includes(q)) this.open.delete(q); else this.open.set(q, v); } this.f = f;
  }
  behind(q, r, ux, uz, up) { for (let i = -3; i <= 3; i++) this.cross(q.x + uz * r * i / 3, q.z - ux * r * i / 3, 0, ux, uz, up, 0, b => { this.hid.add(b); }); this.cross(q.x, q.z, (q.g ?? q.y) + 1, ux, uz, up, 1, b => { this.tall.add(b.id); }); }
  // where they are in this picture
  place(cam, off) {
    const W = CUT.who.value; let n = 1; W[0].w = 0; for (const [q, w] of this.open) { const i = q === this.f ? 0 : n; if (i >= MOST) continue; if (i) n++; W[i].set(q.x, (q === this.f ? q.y : q.g ?? q.y) + .9, q.z, 1).applyMatrix4(cam.matrixWorldInverse); W[i].w = off ? 0 : w; } for (; n < MOST; n++) W[n].w = 0; { const T = [...this.tall]; CUT.gone.value.set(T[0] ?? -99, T[1] ?? -99, T[2] ?? -99, T[3] ?? -99); } CUT.cut.value.w = this.f ? this.f.y : 0;
  }
}
