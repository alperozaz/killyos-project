// In the water: wading, swimming, falling off the pier, pulling oneself out, and the rings and splashes all of that makes.
import * as THREE from 'three';
import { HAUL } from './anims.js';
const { sin, cos, min, max, abs, hypot, random, atan2, PI } = Math, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
// how far under the surface his soles are while he swims, and how deep it must be before he has to
export const SOLE = 1.05; const DEEP = 1.26, STAND = 1.14, N = 40;
export class Swim {
  constructor(a, scene) {
    this.a = a; this.t = 0; this.fall = 0; this.beat = 0; this.tw = 0; this.edge = null;
    const g = new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2); this.r = Array.from({ length: N }, () => ({ l: 0 })); this.i = 0; g.setAttribute('q', this.q = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2));
    this.im = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 1 } }, vertexShader: 'attribute vec2 q;varying vec2 u;varying vec2 w;varying float far;void main(){u=position.xz;w=q;vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);far=projectionMatrix[3][3]>.5?1.:smoothstep(.5,4.,-p.z);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying float far;varying vec2 u;varying vec2 w;uniform float k;void main(){float d=length(u),r=mix(.35,.9,1.-w.x),e=smoothstep(r-.16,r-.02,d)*smoothstep(r+.10,r,d)*(.5+.5*sin(atan(u.y,u.x)*7.+w.x*9.)*sin(atan(u.y,u.x)*3.+1.)),f=smoothstep(.34,.0,d)*w.y;float a=(e*.6+f*.45)*w.x*mix(.22,1.,far);if(a<.01)discard;gl_FragColor=vec4(vec3(.52,.60,.59)*k,a);}' }), N); this.im.frustumCulled = false; this.im.renderOrder = 3; this.im.count = 0; scene.add(this.im); this.o = new THREE.Object3D();
  }
  // a ring on the water, s across when it has spread. foam: 0..1 white in the middle
  ring(x, z, s = 1, foam = 0, y = this.level(x, z)) { if (y === null) return; Object.assign(this.r[this.i++ % N], { l: 1, x, z, y, s, f: foam, k: .8 + random() * .3 }); }
  level(x, z) { const W = this.a.city.water; W.shape(x, z); return W.lv === W.lv ? W.lv : null; }
  splash(x, z, pow = 1, n = 12) { const y = this.level(x, z); if (y === null) return; this.a.fx.burst('water', x, y + .02, z, 0, 0, n, pow); this.ring(x, z, .5 + pow * .8, 1, y); }
  // set his height for where he now is, and see whether he is on his feet, afloat or in the air
  sense(dt) {
    const { a } = this, { me, city, snd, sim } = a, wet = me.wet = city.depth(me.p.x, me.p.z), L = wet > 0 ? this.level(me.p.x, me.p.z) : 0, g = city.floor(me.p.x, me.p.z, me.p.y), was = me.swim;
    if (me.swim ? wet < STAND : !(wet > DEEP && me.p.y < L - .75)) me.swim = 0; else if (!me.swim) this.begin(); const y = me.swim ? L - SOLE + sin(this.t * 1.7) * .02 : g;
    if ((me.p.y > y + .32 || me.hop && (this.fall < 0 || me.p.y > y)) && !me.swim) { this.fall += 9.81 * dt; me.p.y -= this.fall * dt; me.air = 1; if (wet > .3 && me.p.y < L - .1 && !this.hitw) { this.hitw = 1; snd.play('plunge', min(1, .4 + this.fall * .12)); this.splash(me.p.x, me.p.z, min(1.5, .5 + this.fall * .2), 26); a.horde.noise(me.p.x, me.p.z, 9, 0, 'splash'); this.fall *= .4; } if (me.p.y <= y) { me.p.y = y; if (this.fall > 5 && wet < .5) { snd.play('thud', .6); sim.add('pain', (this.fall - 4.6) * .04); } if (this.fall >= 0) { this.fall = 0; this.hitw = 0; me.air = 0; } } }
    else { this.fall = 0; this.hitw = 0; me.air = 0; me.p.y = me.swim || me.sw > .05 ? damp(me.p.y, y, 7, dt) : y; }
    if (was && !me.swim && !me.wetTold) { me.wetTold = 1; }
  }
  begin() { const { me, arms, carry, toast, coarse } = this.a; me.swim = 1; me.sneak = 0; me.swing = 0; if (me.weapon) arms.stowAway(); if (carry.lug) carry.drop(); if (!this.told) { this.told = 1; toast(coarse ? 'Swimming. It wears you out, so mind how far you go.' : 'Swimming. Shift goes faster and tires you sooner.'); } }
  // what the water takes off his pace on foot
  get drag() { const w = this.a.me.wet || 0; return w < .05 ? 1 : max(.3, 1 - w * .62); }
  speed(run) { const { sim } = this.a, e = sim.s.needs.exertion; return (run && e < .85 ? 1.55 : .92) * (1 - .3 * e) * (1 + .45 * sim.skill('swim')); }
  update(dt) {
    const { a } = this, { me, sim, snd, toast, fx, city } = a; this.t += dt; me.sw = damp(me.sw || 0, me.swim && !me.wheels && me.mode !== 'row' ? 1 : 0, me.swim ? 9 : 6, dt); const on = me.mode === 'free' || me.mode === 'goto', d = me.wet || 0;
    if (me.mode === 'row' || me.wheels) { me.wet = 0; me.swim = 0; } if (!me.dead && on && me.swim) {
      const go = min(1, me.v / .8), fast = me.v > 1.15 * (1 + .45 * sim.skill('swim')), h = (this.beat += dt * (go < .15 ? .55 : fast ? .82 : .62)); me.stroke = h % 1; me.crawl = damp(me.crawl || 0, fast ? 1 : 0, 4, dt); { const L = sim.skill('swim'); sim.exert(dt * (go < .15 ? -.012 * (1 + L) : (fast ? .034 : .0042) * (1 - .55 * L))); if (go > .4) sim.did('swim', dt * (fast ? 1.5 : 1)); } sim.soak(1);
      if ((h % 1) < (this.was || 0)) { snd.play('paddle', go < .15 ? .35 : fast ? .9 : .6); const f = go < .15 ? 0 : .55; this.ring(me.p.x + sin(me.yaw) * f, me.p.z + cos(me.yaw) * f, .8 + go * .5, go * .5); if (fast) fx.burst('water', me.p.x - sin(me.yaw) * .6, me.p.y + SOLE, me.p.z - cos(me.yaw) * .6, -sin(me.yaw) * .4, -cos(me.yaw) * .4, 5, .6); if (go > .3) a.horde.noise(me.p.x, me.p.z, fast ? 6 : 2.5, 0, 'splashing'); } this.was = h % 1;
      if (sim.s.needs.exertion > .97) { this.tw -= dt; sim.hurt(dt * .035 * (1 - .5 * sim.skill('swim'))); if (this.tw < 0) { this.tw = 5; toast('Going under. Stop and float, or get out of the water.', 1); snd.play('gulp'); } } else this.tw = 0;
    } else if (on && d > .06 && !me.air) { sim.soak(min(1, d / 1.1)); if (me.v > .4 && (this.beat += dt * me.v * 1.3) > 1) { this.beat = 0; snd.play('wade', min(1, .35 + d * .6)); this.ring(me.p.x, me.p.z, .5 + me.v * .25, .35 * me.v); if (me.v > 2.4 && d < .6) this.splash(me.p.x, me.p.z, .55, 6); } }
    // the way up onto a pier from the water beside it
    this.edge = null; if (me.swim && me.mode === 'free') { const W = city.water, L = me.p.y + SOLE; for (const D of W.cell(me.p.x, me.p.z).decks) { if (!D.pier) continue; let best = null; for (let i = 0; i < 16; i++) for (const r of [.75, 1.1]) { const x = me.p.x + sin(i * PI / 8) * r, z = me.p.z + cos(i * PI / 8) * r, h = W.top(D, x, z); if (h !== null && h - L < 1.3 && (!best || r < best[3])) best = [x, z, h, r]; } if (best) this.edge = best; } }
    let n = 0; const o = this.o; for (const p of this.r) { if (p.l <= 0) continue; p.l -= dt * p.k; if (p.l <= 0) continue; const s = p.s * (.25 + (1 - p.l) * 1.1); o.position.set(p.x, p.y + .012 + n * .0003, p.z); o.scale.set(s, 1, s); o.updateMatrix(); this.im.setMatrixAt(n, o.matrix); this.q.setXY(n, p.l, p.f); n++; } this.im.count = n; this.im.instanceMatrix.needsUpdate = true; this.q.needsUpdate = true; this.im.material.uniforms.k.value = .12 + a.world.sun.intensity * .38;
  }
  spot() { return this.edge ? { id: 'climb', x: this.edge[0], z: this.edge[1], d: this.edge[3], label: 'Climb onto the pier' } : null; }
  // up with the arms, a knee over, and stand
  climb(x, z, y) {
    const { a } = this, { me, snd } = a, from = me.p.clone(), dx = x - from.x, dz = z - from.z, l = hypot(dx, dz) || 1, tx = x + dx / l * .35, tz = z + dz / l * .35; me.yaw = atan2(dx, dz); me.swim = 0; me.v = 0; snd.play('plunge', .35); this.splash(from.x, from.z, .6, 10);
    a.perform('climb', { kind: 'climb', y, flow: .9, tick: u => { const up = min(1, u / .62), k = up * up * (3 - 2 * up), f = max(0, min(1, (u - .34) / .46)); me.p.y = from.y + (y - from.y) * k; me.p.x = from.x + (tx - from.x) * f; me.p.z = from.z + (tz - from.z) * f; HAUL.y = y - me.p.y; HAUL.z = max(.02, hypot(x - me.p.x, z - me.p.z) * (1 - f) + .12); }, end: () => { me.p.set(tx, y, tz); a.free(); me.v = min(1.7, a.going(me.yaw)); a.sim.did('climb', 1); a.save(); } });
  }
}
