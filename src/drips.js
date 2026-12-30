// Water that comes off roofs and trees: while it rains, and for a while after. And lightning, when he can see the sky.
import * as THREE from 'three';
const { random, sin, cos, min, max, hypot, PI } = Math, N = 46;
export class Drips {
  constructor(a) {
    Object.assign(this, { a, L: Array.from({ length: N }, () => ({ l: 0 })), i: 0, t: 0, edges: [], at: [1e9, 0, 0], left: 0, bolt: 0, sound: 0 }); this.P = new Float32Array(N * 6).fill(-400); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3));
    this.mesh = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xaebcc6, transparent: true, opacity: .42, depthWrite: false, fog: false })); this.mesh.frustumCulled = false; this.mesh.visible = false; a.scene.add(this.mesh);
    this.sky = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xe8eeff, transparent: true, depthWrite: false, fog: false })); this.sky.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(46 * 6), 3)); this.sky.frustumCulled = false; this.sky.visible = false; this.sky.renderOrder = -999; a.scene.add(this.sky);
  }
  // the eaves and the trees within a few steps
  look(x, z) {
    const { city } = this.a; if (hypot(x - this.at[0], z - this.at[1]) < 4 && city.ver === this.at[2]) return; this.at = [x, z, city.ver]; const E = this.edges = []; for (const c of city.around(x, z, 16)) {
      for (const b of c.blds) { if (b.t === 10 || b.t === 14) continue; const q = b.b; if (q[0] + b.X > x + 15 || q[2] + b.X < x - 15 || q[1] + b.Z > z + 15 || q[3] + b.Z < z - 15) continue; const P = b.p, y = city.level(b) + b.h; for (let i = 0; i < P.length; i += 2) { const j = (i + 2) % P.length, ax = P[i] + b.X, az = P[i + 1] + b.Z, dx = P[j] + b.X - ax, dz = P[j + 1] + b.Z - az, l = hypot(dx, dz); if (l > 1) E.push([ax, az, dx, dz, dz / l * -.34, dx / l * .34, y, l]); } }
      for (const t of c.trees || []) if (!t.gone && hypot(t.x - x, t.z - z) < 13) E.push([t.x, t.z, 0, 0, 0, 0, t.y + 2.6 * t.s, 3, 1.5 * t.s]); }
  }
  update(dt, wet, rain, roof) {
    const { a } = this, { me, city, eyes, snd } = a; this.left = rain > .04 ? 1 : max(0, this.left - dt / 150); const k = min(1, wet * 1.4) * (rain > .04 ? 1 : this.left); let any = 0;
    if (k > .06 && !me.cab) { const { x, z } = me.p; this.look(x, z); this.t += dt * k * (a.coarse ? 20 : 40); while (this.t > 1) { this.t--; const e = this.edges[random() * this.edges.length | 0]; if (!e) continue; const u = random(), w = random() * 6.3, r = (e[8] || 0) * random(), X = e[0] + e[2] * u + e[4] + sin(w) * r, Z = e[1] + e[3] * u + e[5] + cos(w) * r; if (hypot(X - x, Z - z) > 13 || roof && hypot(X - x, Z - z) < 2) continue; const f = city.land(X, Z), o = this.L[this.i++ % N], h = min(e[6], f + 9); if (h < f + 1) continue; Object.assign(o, { l: 1, x: X, z: Z, y: h, v: h < e[6] ? 9 : 0, f }); } }
    this.sound -= dt; this.L.forEach((o, i) => { const P = this.P, j = i * 6; if (!o.l) return; any = 1; o.v = min(11, o.v + 9.8 * dt); o.y -= o.v * dt; if (o.y <= o.f + .03) { o.l = 0; P[j + 1] = P[j + 4] = -400; a.weather.splash(o.x, o.f, o.z); if (this.sound < 0 && random() < .5) { this.sound = .13 + random() * .4; const d = hypot(o.x - me.p.x, o.z - me.p.z); if (d < 9) { snd.k = 1 - d / 10; snd.put({ x: o.x, z: o.z, y: o.f, amb: 1 }, () => snd.drip(random() < wet * .8)); snd.k = 1; } } return; } P[j] = P[j + 3] = o.x; P[j + 2] = P[j + 5] = o.z; P[j + 1] = o.y; P[j + 4] = o.y + .05 + o.v * .017; });
    this.mesh.visible = !!any; if (any) this.mesh.geometry.attributes.position.needsUpdate = true; this.sky.visible = !!eyes.on && (this.bolt -= dt) > 0; if (this.sky.visible) this.sky.material.opacity = min(1, this.bolt * 7);
  }
  // a stroke of lightning in that direction, seen only through his own eyes. n: any number, the same one draws the same stroke
  strike(n, far) {
    const P = this.sky.geometry.attributes.position, r = i => { const v = sin(n * 12.9 + i * 78.2) * 43758.5; return v - Math.floor(v); }, w = r(1) * PI * 2, { p } = this.a.me, X = p.x + sin(w) * 420, Z = p.z + cos(w) * 420, s = cos(w), c = -sin(w); let m = 0, y = 250, e = 0; const seg = (a, b, y0, y1) => { if (m < 92) { P.setXYZ(m++, X + s * a, y0, Z + c * a); P.setXYZ(m++, X + s * b, y1, Z + c * b); } };
    for (let i = 0; i < 15; i++) { const q = e + (r(i + 2) - .5) * 34, Y = y - 17; for (const o of [-.35, .35]) seg(e + o, q + o, y, Y); if (r(i + 40) > .66) { let u = q, v = Y; const g = r(i + 60) < .5 ? -1 : 1; for (let j = 0; j < 3; j++) { const U = u + g * (6 + r(i * 3 + j) * 12), V = v - 11; seg(u, U, v, V); u = U; v = V; } } e = q; y = Y; } while (m < 92) P.setXYZ(m++, 0, -400, 0); P.needsUpdate = true; this.bolt = far < 2600 ? .20 : 0;
  }
}
