// Seeing people behind things. A building that hides him turns to clear glass, all of it at once and evenly, and its rooms are not drawn meanwhile.
// Everything else stays solid, vehicles above all: whoever is behind it shows through as a flat shape.
import * as THREE from 'three';
import { CUT } from './facade.js';
const { min, max, hypot, sin, cos, tan } = Math, MOST = 12, inside = (b, X, Z) => { const p = b.p, n = p.length, x = X - b.X, z = Z - b.Z; let o = false; for (let i = 0, j = n - 2; i < n; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) o = !o; return o; };
export class Veil {
  constructor(app) { this.a = app; this.gone = new Map(); this.want = new Map(); this.near = []; this.at = [1e9, 0]; this.wait = 0; this.shapes = new Shapes(app); }
  // the buildings round about, once every few steps
  gather(x, z, R) { const { city } = this.a; if (hypot(x - this.at[0], z - this.at[1]) < 6 && this.ver === city.ver && this.R === R) return; this.at = [x, z]; this.ver = city.ver; this.R = R; this.near = []; for (const c of city.around(x, z, R)) for (const b of c.blds) if (b.t !== 10 && b.g !== undefined && b.X + b.b[0] < x + R && b.X + b.b[2] > x - R && b.Z + b.b[1] < z + R && b.Z + b.b[3] > z - R) this.near.push(b); }
  // the buildings a line crosses on its way up to the camera, as far as they are high enough to be in the way. up: how much it climbs per metre
  cross(x, z, y, ux, uz, up, f) {
    for (const b of this.near) {
      const L = (b.g + b.h + .4 - y) / up; if (L <= 0) continue; const px = x - b.X, pz = z - b.Z, q = b.b, ex = px + ux * L, ez = pz + uz * L; if (max(px, ex) < q[0] || min(px, ex) > q[2] || max(pz, ez) < q[1] || min(pz, ez) > q[3]) continue; const p = b.p, n = p.length;
      for (let i = 0; i < n; i += 2) { const j = (i + 2) % n, ax = p[i] - px, az = p[i + 1] - pz, bx = p[j] - px, bz = p[j + 1] - pz, s = ux * az - uz * ax, t = ux * bz - uz * bx; if (s > 0 === t > 0) continue; const k = s / (s - t), d = (ax + (bx - ax) * k) * ux + (az + (bz - az) * k) * uz; if (d > .1 && d < L) { f(b); break; } }
    }
  }
  // f: he. on: out of doors, seen from above
  update(dt, f, on) {
    const { a } = this, { view, me } = a, W = this.want; for (const [b, t] of W) if (t - dt > 0) W.set(b, t - dt); else W.delete(b);
    if ((this.wait -= dt) <= 0) {
      this.wait = .1; if (on) {
        const ux = sin(view.yaw), uz = cos(view.yaw), up = tan(view.pitch), n = new Map(); this.gather(f.x, f.z, me.wheels ? 110 : 60); for (const e of [-.3, .3]) for (const h of [.5, 1.1, 1.65]) this.cross(f.x + uz * e, f.z - ux * e, f.y + h, ux, uz, up, b => n.set(b, (n.get(b) || 0) + 1)); for (const [b, k] of n) if (k > 2) W.set(b, .45);
        // riding: whatever stands before the road ahead as well
        if (me.wheels) { let left = min(70, view.h * 2.4), last = null; for (const { p } of a.world.city.ahead.path) for (let i = 0; i < p.length && left > 0; i += 2) { if (last) { const dx = p[i] - last[0], dz = p[i + 1] - last[1], l = hypot(dx, dz), m = Math.ceil(l / 6); for (let j = 1; j <= m && left > 0; j++, left -= l / m) { const x = last[0] + dx * j / m, z = last[1] + dz * j / m; this.cross(x, z, a.world.city.land(x, z) + .4, ux, uz, up, b => W.set(b, .45)); } } last = [p[i], p[i + 1]]; } }
      }
    }
    for (const b of W.keys()) if (!this.gone.has(b) && this.gone.size < MOST) this.gone.set(b, 0); for (const [b, k] of this.gone) { const v = on || !a.eyes.on ? k + dt * (W.has(b) && on ? 4.5 : -3.5) : 0; if (v <= 0) this.gone.delete(b); else this.gone.set(b, min(1, v)); }
    let i = 0; for (const [b, k] of this.gone) { CUT.goneI.value[i].set(b.id, k); CUT.goneB.value[i++].set(b.X + b.b[0] - .4, b.Z + b.b[1] - .4, b.X + b.b[2] + .4, b.Z + b.b[3] + .4); } for (; i < MOST; i++) CUT.goneI.value[i].set(-99, 0); a.world.city.ghosts(this.gone);
  }
  // in a building: a wall never gives away who is behind it there
  indoors(q) { return this.near.some(b => inside(b, q.x, q.z)); }
}
// People behind something solid, drawn as flat shapes: he, his friends, and the living and the dead he can see
const HIS = [.92, .66, .30], FRIEND = [.30, .62, .95], LIVING = [.62, .64, .60], DEAD = [.62, .16, .10];
class Shapes {
  constructor(app) {
    this.a = app; this.sc = new THREE.Scene(); this.sc.matrixWorldAutoUpdate = false; const u = this.u = { root: { value: new THREE.Vector4() }, tall: { value: 1.7 }, dT: { value: null }, R: { value: new THREE.Vector2() }, deep: { value: 1 }, tint: { value: new THREE.Color() } }, m = this.sc.overrideMaterial = new THREE.MeshBasicMaterial({ depthTest: false, depthWrite: false });
    // only for somebody who is mostly out of sight, so that legs behind a table stay plain legs
    m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform highp sampler2D dT;uniform vec4 root;uniform vec2 R;uniform float deep,tall;varying float vK;').replace('#include <project_vertex>', '#include <project_vertex>\n{float n=0.;for(int i=0;i<5;i++){vec4 c=projectionMatrix*viewMatrix*vec4(root.xyz+vec3(0.,tall*(.16+.2*float(i)),0.),1.);n+=step(root.w,(c.z*.5+.5-texelFetch(dT,clamp(ivec2((c.xy*.5+.5)*R),ivec2(0),ivec2(R)-1),0).r)*deep);}vK=step(3.5,n);if(n<3.5)gl_Position=vec4(2.,2.,2.,1.);}');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform highp sampler2D dT;uniform vec4 root;uniform float deep;uniform vec3 tint;varying float vK;').replace('#include <dithering_fragment>', 'if((gl_FragCoord.z-texelFetch(dT,ivec2(gl_FragCoord.xy),0).r)*deep<root.w)discard;gl_FragColor=vec4(tint,1.);'); };
  }
  who() {
    const { a } = this, { me, net, bandits, horde, veil, view } = a, L = []; if (a.eyes.on || view.mode !== 'play') return L; const room = a.shops.in, f = me.p, R = view.h * max(1, view.a) * .7 + 3, ok = q => hypot(q.x - f.x, q.z - f.z) < R + 8 && (room ? a.world.city.room(q.x, q.z, 0, q.g ?? q.y) === room : !veil.indoors(q));
    const back = a.seats.in; if ((!me.cab || back) && !me.swim && !me.dead) L.push([a.hero.group, f, HIS, back ? .2 : me.wheels ? 1.2 : .6, back ? back.l ? .3 : 1.25 : me.lie ? .5 : 1.7]); const O = []; for (const p of net.mates) if (p.on && p.H?.group.visible && !p.veh && ok(p)) O.push([p.H.group, p.H.group.position, FRIEND, ...(p.card.seat?.n > 100 ? [.2, p.card.seat.l ? .3 : 1.25] : [.6, 1.7])]); for (const q of bandits.list) if (q.shown && !q.ride && q.H?.group.visible && q.st !== 'dead' && q.act !== 4 && !q.up && ok(q)) O.push([q.H.group, q.H.group.position, q.band?.b.own ? FRIEND : LIVING, .6, 1.7]); for (const q of horde.list) if (q.b?.g.visible && q.st !== 'dead' && ok(q)) O.push([q.b.g, q.b.g.position, DEAD, .6, 1.6]);
    const d = o => hypot(o[1].x - f.x, o[1].z - f.z); return L.concat(O.length > 1 ? O.sort((p, q) => d(p) - d(q)).slice(0, a.coarse ? 5 : 12) : O);
  }
  // rt: the finished picture, whose depth says what is hidden. to: where the shapes go. false when there are none
  draw(r, rt, to, cam) {
    if (!cam.isOrthographicCamera) return false; const L = this.who(); if (!L.length) return false; const { u, sc } = this, al = r.getClearAlpha(), was = r.getClearColor(new THREE.Color()), au = r.autoClear; u.dT.value = rt.depthTexture; u.R.value.set(rt.width, rt.height); u.deep.value = cam.far - cam.near; r.setRenderTarget(to); r.setClearColor(0, 0); r.clear(); r.autoClear = false;
    for (const [g, p, c, off, tall] of L) { u.root.value.set(p.x, p.y, p.z, off); u.tall.value = tall; u.tint.value.setRGB(...c); sc.children = [g]; r.render(sc, cam); } sc.children = []; r.autoClear = au; r.setClearColor(was, al); return true;
  }
}
