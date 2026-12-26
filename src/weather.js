// The weather over the Black Sea coast, and what it does to him: fronts that come and go, wind, rain that soaks in, and how warm he is in what he wears.
import { toWorld, toLocal, within } from './inside.js';
import * as THREE from 'three';
import { G } from './world.js';
import { WET } from './paint.js';
import { stats, HOODED, HOLDS, POUCH } from './garb.js';
const { min, max, abs, sin, cos, PI, floor, round, hypot } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;


const roll = (n, s) => { const v = sin(n * 127.1 + s * 311.7) * 43758.5453; return v - floor(v); }, wave = (x, s) => { const i = floor(x), t = x - i, k = t * t * (3 - 2 * t); return lerp(roll(i, s), roll(i + 1, s), k); };
// what the sky does at an hour counted from the first midnight. The same seed gives the same weather to everyone
export function skyAt(H, seed = 37) {
  const h = H % 24, year = (292 + H / 24 - 19) / 365, f = .62 * wave(H / 27, seed) + .38 * wave(H / 9, seed + 7), cloud = ss(.36, .60, f), rain = ss(.60, .78, f) * (.65 + .35 * wave(H / 1.3, seed + 3)), wind = 1.5 + 8 * wave(H / 15, seed + 11) ** 1.6 + 4.5 * rain;
  const t = 14.6 - 9.2 * cos((year - 35 / 365) * 2 * PI) + 3.4 * (1 - .55 * cloud) * cos((h - 14.5) / 24 * 2 * PI) + 5 * (wave(H / 61, seed + 23) - .5) - 2.6 * rain - .8 * cloud; return { t, rain, cloud, wind, snow: rain > 0 && t < 1.2 ? 1 : 0 };
}
export const blow = w => w < 2.5 ? 'still' : w < 5.5 ? 'light wind' : w < 9 ? 'windy' : 'strong wind', falls = n => n.rain < .04 ? n.cloud > .7 ? 'overcast' : n.cloud > .3 ? 'cloudy' : 'clear' : n.snow ? 'snow' : n.rain < .35 ? 'light rain' : n.rain < .75 ? 'rain' : 'heavy rain';
const FALL = 9.5, N = 1500, H = 11;
export class Weather {
  constructor(a) {
    this.a = a; this.now = skyAt(41); this.shelter = 0; this.wetT = 0; const P = [], K = []; for (let i = 0; i < N; i++) { const x = Math.random(), y = Math.random(), z = Math.random(), s = .8 + Math.random() * .4; P.push(x, y, z, x, y, z); K.push(0, s, 1, s); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(K, 2)); const u = this.u = { t: { value: 0 }, c: { value: new THREE.Vector3() }, box: { value: new THREE.Vector3(10, H, 10) }, w: { value: new THREE.Vector2() }, a: { value: 0 }, sn: { value: 0 }, tint: { value: new THREE.Color() }, dry: { value: new THREE.Vector4(0, 0, 0, 1) }, dr: { value: new THREE.Vector2(-1, 0) }, lean: { value: new THREE.Vector3() } }; this.dir = new THREE.Vector3();
    // streaks fall through a box that goes where the camera looks; under his roof there are none
    this.drops = new THREE.LineSegments(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: `attribute vec2 k;uniform float t,sn;uniform vec3 c,box;uniform vec2 w,dr;uniform vec3 lean;uniform vec4 dry;varying float o;
      void main(){float f=mix(${FALL.toFixed(1)},1.3,sn)*k.y;vec3 v=vec3(w.x,-f,w.y);vec3 p=position*box+v*t;p=c+vec3(mod(p.x-c.x,box.x)-box.x*.5,mod(p.y-c.y,box.y)-1.5,mod(p.z-c.z,box.z)-box.z*.5);p-=v*k.x*mix(.045,.022,sn);if(sn>.5)p.xz+=vec2(sin(t*1.3+position.x*40.),cos(t*1.1+position.z*40.))*.16;
      o=1.-.6*k.x;if(dr.x>0.)for(int i=0;i<5;i++){vec2 q=p.xz+(i<4?lean.xy*(lean.z+float(i)-p.y):vec2(0.))-dry.xy,e=vec2(dot(q,vec2(dry.w,-dry.z)),dot(q,dry.zw));if(abs(e.x)<dr.x&&e.y<0.&&e.y>-dr.y)o=0.;}gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: 'uniform float a;uniform vec3 tint;varying float o;void main(){if(o<.02)discard;gl_FragColor=vec4(tint,a*o);}' }));
    this.drops.frustumCulled = false; this.drops.visible = false; this.drops.renderOrder = 6; a.scene.add(this.drops);
    // where drops hit the ground
    const r = new THREE.RingGeometry(.55, 1, 7).rotateX(-PI / 2); this.rings = new THREE.InstancedMesh(r, new THREE.MeshBasicMaterial({ color: 0xb8c4cc, transparent: true, opacity: .34, depthWrite: false }), 70); this.rings.frustumCulled = false; this.rings.count = 0; this.hits = Array.from({ length: 70 }, () => ({ l: 0, x: 0, y: 0, z: 0 })); this.o = new THREE.Object3D(); a.scene.add(this.rings); this.grey = new THREE.Color();
  }
  get hours() { const s = this.a.sim.s; return s.day * 24 + s.min / 60; }
  // what his clothes do, all together: how warm they are, and how much rain and wind they keep off
  wear() {
    const { a } = this, l = a.look(), ride = !!a.riding && l.helmet !== 'none', up = l.hood === 'up' && HOODED[l.top] && !ride, of = s => stats(s, s === 'hat' && l.hat === 'capback' ? 'cap' : l[s]), top = of('top'), shirt = of('shirt'), legs = of('legs'), shoes = of('shoes'), gloves = of('gloves'), mask = of('mask'), head = ride ? of('helmet') : of('hat'), hood = up ? [0, .18, top[2], top[3]] : [0, 0, 0, 0], H = i => max(head[i], hood[i]);
    return { clo: top[1] + shirt[1] + legs[1] + shoes[1] + gloves[1] + mask[1] + head[1] + hood[1] + of('pack')[1] + of('gear')[1] + of('vest')[1], rain: H(2) * .22 + max(top[2], shirt[2]) * .46 + legs[2] * .22 + shoes[2] * .10, wind: H(3) * .15 + max(top[3], shirt[3]) * .55 + legs[3] * .22 + shoes[3] * .04 + gloves[3] * .04 };
  }
  update(dt) {
    const { a, u } = this, { me, sim, shops } = a, n = this.now = this.pinned || skyAt(this.hours, sim.s.sky ?? 37), home = a.inside(me.p), room = shops.in, roof = home || !!room, shed = roof ? null : a.city.sheltered(me.p), eyes = a.eyes.on, sp = a.riding ? abs(a.riding.v) : 0, fire = a.base.fires?.some(f => hypot(f.x - me.p.x, f.z - me.p.z) < 3.2) ? 1 : a.rooms.near(me.p) ? .4 : 0, warm = home && fire || a.rooms.warm;
    // the ground gets wet in minutes and takes hours to dry
    if (this.last === undefined || abs(this.hours - this.last) > .3) WET.value = max(...[0, 1, 2].map(h => clamp(skyAt(this.hours - h, sim.s.sky ?? 37).rain * 2.2 - h * .3))); else WET.value = clamp(WET.value + (n.rain > .04 ? dt / 60 * (1.5 + n.rain * 5) : -dt / 60 * .35)); this.last = this.hours;
    { const l = a.look(); sim.holds = (HOLDS[l.pack] || 0) + (POUCH[l.vest] || 0); sim.heavy = l.vest === 'plate' ? 1.18 : 1; } sim.air = { t: n.t + (roof ? 3.5 : 0) + (warm ? 6 : 0) + fire * 11, wind: roof ? 0 : n.wind * .7 + sp, rain: roof || shed ? 0 : n.snow ? n.rain * .35 : n.rain, roof, fire, swim: me.swim ? 1 : 0, busy: me.v > .3 && !sp ? .6 : 0, w: this.wear() }; this.shelter += ((roof ? 1 : shed ? .6 : 0) - this.shelter) * min(1, dt * 6);
    // clouds dim the sun and grey the sky
    const k = n.cloud, W = a.world; W.sun.intensity *= 1 - .74 * k; W.hemi.intensity *= 1 + (.42 - .16 * n.rain) * k * (1 - .8 * W.dark); this.grey.setScalar((W.hemi.color.r + W.hemi.color.g + W.hemi.color.b) / 3); W.hemi.color.lerp(this.grey, k * .55); W.sun.color.lerp(this.grey, k * .4);
    a.snd.rain?.(n.snow ? 0 : n.rain, this.shelter, n.wind);
    const on = n.rain > .04; this.drops.visible = this.rings.visible = on; if (!on) return; u.t.value += dt; const f = eyes ? a.eyes.at : a.view.c, R = eyes ? 16 : clamp(a.view.h * 2.1, 14, 46), side = n.wind * .22; u.c.value.set(f.x, (eyes ? f.y : me.p.y) + (eyes ? -1 : 0), f.z); u.box.value.set(R, eyes ? 9 : max(H, a.view.h * .9), R); const d = .8 + sin(this.hours * .2) * .5; u.w.value.set(sin(d) * side, cos(d) * side); u.sn.value = n.snow; u.a.value = (n.snow ? .8 : .20 + .22 * n.rain) * (a.calm ? .7 : 1); const day = clamp(W.hemi.intensity * .55, .25, 1); u.tint.value.setRGB(.70 * day, .77 * day, .84 * day); this.drops.geometry.setDrawRange(0, 2 * round(N * clamp(.25 + .75 * n.rain)));
    // from above none is drawn across the floor he is on or the walls round it either, though it falls in front of the house
    if (roof && !eyes) { const d = a.cam.getWorldDirection(this.dir); u.lean.value.set(d.x / d.y, d.z / d.y, me.p.y); } else u.lean.value.set(0, 0, 0);
    if (home) { u.dry.value.set((G.x0 + G.x1) / 2, G.z1, 0, 1); u.dr.value.set((G.x1 - G.x0) / 2, G.z1 - G.z0); } else if (room) { u.dry.value.set(...toWorld(room, 0, 0), sin(room.a), cos(room.a)); u.dr.value.set(room.w / 2, room.d); } else if (shed) { const s = sin(shed.a), c = cos(shed.a); u.dry.value.set(shed.x + s * 6.5, shed.z + c * 6.5, s, c); u.dr.value.set(4.7, 13); } else u.dr.value.set(-1, 0);
    let i = 0; if (!n.snow) for (const q of this.hits) { if ((q.l -= dt) <= 0) { if (Math.random() > .25 + n.rain) continue; const r = (eyes ? 7 : min(16, a.view.h * .8)) * Math.sqrt(Math.random()), t = Math.random() * 6.3; q.x = f.x + cos(t) * r + (eyes ? sin(a.eyes.yaw) * 5 : 0); q.z = f.z + sin(t) * r + (eyes ? cos(a.eyes.yaw) * 5 : 0); if (a.inside(q) || room && this.under(room, q)) { q.l = 0; continue; } q.y = a.city.floor(q.x, q.z, me.p.y + 1); q.l = .22; } this.o.position.set(q.x, q.y + .02, q.z); this.o.scale.setScalar(.015 + (.22 - q.l) * .32); this.o.updateMatrix(); this.rings.setMatrixAt(i++, this.o.matrix); } this.rings.count = i; this.rings.instanceMatrix.needsUpdate = true;
  }
  under(s, p) { return within(s, ...toLocal(s, p.x, p.z)); }
  // rain and wind cover the noise he makes
  get hush() { return 1 - .35 * this.now.rain - .1 * clamp((this.now.wind - 6) / 6); }
  get line() { return `${round(this.now.t)}°, ${falls(this.now)}`; }
  // the next change worth knowing about
  forecast() { const s = this.a.sim.s.sky ?? 37, h0 = this.hours, wet = skyAt(h0, s).rain > .04; for (let i = 1; i < 40; i++) { const n = skyAt(h0 + i, s); if (n.rain > .04 !== wet) { const t = i < 3 ? 'within the hour or two' : i < 9 ? `in about ${i} hours` : i < 24 ? 'by this time tomorrow' : 'the day after tomorrow'; return wet ? `The rain stops ${t}.` : `${n.snow ? 'Snow' : 'Rain'} ${t}.`; } } return wet ? 'No end to the rain.' : 'Dry for the next day and a half.'; }
  // how he is doing against it, for the clothes and health screens
  card() {
    const { sim } = this.a, A = sim.air; if (!A) return ''; const W = this.wear(), d = sim.feel(A, 1.9), s = sim.s, say = (s.chill || 0) > .62 ? 'He is shivering' : (s.chill || 0) > .2 ? 'He is cold' : (s.heat || 0) > .3 ? 'He is too hot' : d < -7 ? 'Far too thin for this' : d < -2 ? 'A bit thin for this' : d > 12 ? 'Far too warm for this' : d > 6 ? 'A bit warm for this' : 'Right for this weather', bar = (n, v) => `<span class="lv"><i>${n}</i><u><em style="width:${round(clamp(v) * 100)}%"></em></u></span>`;
    return `<div class="air"><b>${say}</b><small>Outside ${this.line}, ${blow(this.now.wind)}${s.wet > .12 ? `. His clothes are ${s.wet > .6 ? 'soaked' : 'damp'}` : ''}.</small>${bar('Warmth', W.clo / 5)}${bar('Rain', W.rain)}${bar('Wind', W.wind)}</div>`;
  }
}
