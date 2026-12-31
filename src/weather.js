// The weather over the Black Sea coast, and what it does to him: fronts that come and go, wind, rain that soaks in, and how warm he is in what he wears.
import { toWorld, toLocal, within } from './inside.js';
import * as THREE from 'three';
import { G } from './world.js';
import { WET, POOL, SHEEN } from './paint.js';
import { breeze } from './sway.js';
import { Drips } from './drips.js';
import { stats, HOODED, HOLDS, POUCH } from './garb.js';
import { yearAt, warmth, seasonOf, seaCold, tell, SEASON } from './season.js';
import { SKIES } from './skies.js';
const { min, max, abs, sin, cos, PI, floor, round, hypot } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;


const roll = (n, s) => { const v = sin(n * 127.1 + s * 311.7) * 43758.5453; return v - floor(v); }, wave = (x, s) => { const i = floor(x), t = x - i, k = t * t * (3 - 2 * t); return lerp(roll(i, s), roll(i + 1, s), k); };
// what the sky does at an hour counted from the first midnight. The same seed gives the same weather to everyone. Winters are wet and stormy, summers dry
export function skyAt(H, seed = 37) {
  const h = H % 24, q = yearAt(H), dry = -.055 * cos((q - .39) * 2 * PI), f = .62 * wave(H / 27, seed) + .38 * wave(H / 9, seed + 7) + dry, cloud = ss(.36, .60, f), rain = ss(.60, .78, f) * (.65 + .35 * wave(H / 1.3, seed + 3)), wind = 1.5 + 8 * wave(H / 15, seed + 11) ** 1.6 + 4.5 * rain;
  const t = warmth(q) + 3.4 * (1 - .55 * cloud) * cos((h - 14.5) / 24 * 2 * PI) + 5 * (wave(H / 61, seed + 23) - .5) - 2.6 * rain - .8 * cloud; return { t, rain, cloud, wind, snow: rain > 0 && t < 2 ? 1 : 0, fog: fogAt(H, seed, q, h, wind, rain) };
}
// Fog comes on still nights and is thickest a little after sunrise. In spring it rolls in from the cold sea at any hour; summers hardly have any
const hill = (q, m) => { const d = abs((q - m + 1.5) % 1 - .5) / .13; return Math.exp(-d * d); };
function fogAt(H, seed, q, h, wind, rain) {
  const calm = (1 - ss(3.6, 6.6, wind)) * (1 - ss(.12, .5, rain)); if (calm < .01) return 0; const bell = (m, w) => { const d = (h - m + 36) % 24 - 12; return Math.exp(-d * d / (w * w)); }, spring = hill(q, .13);
  return ss(.36, .60, wave(H / 17, seed + 31) * max(bell(7, 3.4), .7 * bell(1, 5), .30 + .45 * spring) * (.52 + .30 * spring + .44 * hill(q, .66) + .22 * hill(q, .9)) * 1.25) * calm;
}
// how deep the snow lies, counted hour by hour from the middle of the last summer. 1 covers everything
const lies = { seed: 0, h: 0, d: 0 };
export function snowAt(H, seed = 37) {
  const h1 = floor(H); if (lies.seed !== seed || h1 < lies.h || h1 - lies.h > 700) { const back = (yearAt(H) + .625) % 1; lies.seed = seed; lies.h = floor(H - back * 672); lies.d = 0; }
  const on = (d, n, k) => clamp(d + k * (n.snow ? n.rain * .24 : n.t > .8 ? -(n.t - .8) * .009 - n.rain * .08 : 0), 0, 1.4); for (; lies.h < h1; lies.h++) lies.d = on(lies.d, skyAt(lies.h + .5, seed), 1); return min(1, on(lies.d, skyAt(h1 + .5, seed), H - h1));
}
export const blow = w => w < 2.5 ? 'still' : w < 5.5 ? 'light wind' : w < 9 ? 'windy' : 'strong wind', falls = n => n.rain < .04 && n.fog > .22 ? n.fog > .55 ? 'fog' : 'mist' : n.rain < .04 ? n.cloud > .7 ? 'overcast' : n.cloud > .3 ? 'cloudy' : 'clear' : n.snow ? 'snow' : n.rain < .35 ? 'light rain' : n.rain < .75 ? 'rain' : n.wind > 9.5 ? 'storm' : 'heavy rain';
// Drops live in one box that fills space by repeating. From above it is always as large as the view, so a drop keeps its place in the picture when the view widens or narrows
const FALL = 9.5, SNOWS = 1.35, N = 1200, STEP = [.8, .9, 1, 1.1, 1.2];
export class Weather {
  constructor(a) {
    this.a = a; this.now = skyAt(41); this.shelter = 0; this.wetT = 0; const P = [], K = []; for (let i = 0; i < N; i++) { const x = Math.random(), y = Math.random(), z = Math.random(), s = STEP[Math.random() * 5 | 0]; P.push(x, y, z, x, y, z); K.push(0, s, 1, s); }
    const g = new THREE.BufferGeometry(), v = (...n) => ({ value: new THREE.Vector3(...n) }); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(K, 2)); const u = this.u = { t: { value: 0 }, c: v(), O: v(), X: v(16, 9, 16), st: v(0, .3, 0), eye: { value: new THREE.Vector4() }, a: { value: 0 }, sn: { value: 0 }, tint: { value: new THREE.Color() }, dry: { value: new THREE.Vector4(0, 0, 0, 1) }, dr: { value: new THREE.Vector2(-1, 0) }, lean: v(), me: v(), V: v(0, 1, 0), rot: { value: new THREE.Vector2(0, 1) } }; this.dir = new THREE.Vector3(); this.was = null; this.gone = new THREE.Vector3();
    // X: the size of the box, O: how far they have fallen and drifted by now, in boxes, st: from the head of a streak to its tail. Under his roof there are none
    this.drops = new THREE.LineSegments(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: `attribute vec2 k;uniform float t,sn;uniform vec3 c,O,X,st,lean,me,V;uniform vec2 dr,rot;uniform vec4 dry,eye;varying float o;
      void main(){vec3 q=fract(position+vec3(O.x,O.y*k.y,O.z)),b=vec3(q.x-.5,q.y-.16,q.z-.5)*X,p=c+vec3(b.x*rot.y+b.z*rot.x,b.y,b.z*rot.y-b.x*rot.x);
      // it fades in at the top of its box and out at the sides and close to the eye
      vec3 e=abs(q-.5)*2.;o=(1.-smoothstep(.80,1.,max(e.x,e.z)))*smoothstep(1.,.85,q.y)*smoothstep(0.,.05,q.y);if(eye.w>.5)o*=smoothstep(1.6,6.5,distance(p,eye.xyz));
      // thinner in front of him, whichever way the picture is turned
      else{vec3 h=p-me;h-=V*dot(h,V);o*=mix(.22,1.,smoothstep(.7,3.4,length(h)));}float seen=o;p+=st*k.x*(.75+.25*k.y);if(sn>.5)p.xz+=vec2(sin(t*1.3+position.x*40.),cos(t*1.1+position.z*40.))*.16;
      o*=1.-.75*k.x*(1.-sn);if(dr.x>0.)for(int i=0;i<5;i++){vec2 q=p.xz+(i<4?lean.xy*(lean.z+float(i)-p.y):vec2(0.))-dry.xy,e=vec2(dot(q,vec2(dry.w,-dry.z)),dot(q,dry.zw));if(abs(e.x)<dr.x&&e.y<0.&&e.y>-dr.y)o=0.;}gl_Position=seen<.03?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: 'uniform float a;uniform vec3 tint;varying float o;void main(){if(o<.01)discard;gl_FragColor=vec4(tint,a*o);}' }));
    this.drops.frustumCulled = false; this.drops.visible = false; this.drops.renderOrder = 6; a.scene.add(this.drops);
    // where drops hit the ground
    const r = new THREE.RingGeometry(.55, 1, 7).rotateX(-PI / 2); this.rings = new THREE.InstancedMesh(r, new THREE.MeshBasicMaterial({ color: 0xb8c4cc, transparent: true, opacity: .24, depthWrite: false }), 70); this.rings.frustumCulled = false; this.rings.count = 0; this.drip = new Drips(a); this.hits = Array.from({ length: 70 }, () => ({ l: 0, x: 0, y: 0, z: 0 })); this.o = new THREE.Object3D(); a.scene.add(this.rings); this.grey = new THREE.Color();
  }
  get year() { return this.pinned?.q ?? yearAt(this.hours); }
  get hours() { const s = this.a.sim.s; return s.day * 24 + s.min / 60; }
  // held at one kind of weather from the console, at whatever warmth the hour has. Snow needs frost
  held(s) { const S = SKIES[s.air_?.k]?.[1]; if (!S) return null; const { t } = skyAt(this.hours, s.sky ?? 37); return { snow: 0, fog: 0, ...S, t: S.snow ? min(t, -2) : S.rain ? max(t, 2.5) : t }; }
  // what his clothes do, all together: how warm they are, and how much rain and wind they keep off
  wear() {
    const { a } = this, l = a.look(), ride = !!a.riding && l.helmet !== 'none', up = l.hood === 'up' && HOODED[l.top] && !ride, of = s => stats(s, s === 'hat' && l.hat === 'capback' ? 'cap' : l[s]), top = of('top'), shirt = of('shirt'), legs = of('legs'), shoes = of('shoes'), gloves = of('gloves'), mask = of('mask'), head = ride ? of('helmet') : of('hat'), hood = up ? [0, .18, top[2], top[3]] : [0, 0, 0, 0], H = i => max(head[i], hood[i]);
    return { clo: top[1] + shirt[1] + legs[1] + shoes[1] + gloves[1] + mask[1] + head[1] + hood[1] + of('pack')[1] + of('gear')[1] + of('vest')[1], rain: H(2) * .22 + max(top[2], shirt[2]) * .46 + legs[2] * .22 + shoes[2] * .10, wind: H(3) * .15 + max(top[3], shirt[3]) * .55 + legs[3] * .22 + shoes[3] * .04 + gloves[3] * .04 };
  }
  update(dt) {
    const { a, u } = this, { me, sim, shops } = a, n = this.now = this.pinned || this.held(sim.s) || skyAt(this.hours, sim.s.sky ?? 37), home = a.inside(me.p), room = shops.in, shed0 = home || room ? null : a.city.sheltered(me.p), snug = shed0?.shut >= .7, roof = home || !!room || snug, shed = roof ? null : shed0, eyes = a.eyes.on, sp = a.riding ? abs(a.riding.v) : me.bed ? abs(a.bed.v) * .7 : 0, fire = a.base.fires?.some(f => hypot(f.x - me.p.x, f.z - me.p.z) < 3.2) || a.bandits?.warm || a.estate.heat(me.p) > .9 ? 1 : a.estate.heat(me.p) ? .4 : a.rooms.near(me.p) ? .4 : 0, warm = home && fire || a.rooms.warm || roof && a.estate.heat(me.p, 8);
    // the ground gets wet in minutes and takes hours to dry
    if (this.last === undefined || abs(this.hours - this.last) > .3) WET.value = max(...[0, 1, 2].map(h => clamp(skyAt(this.hours - h, sim.s.sky ?? 37).rain * 2.2 - h * .3))); else WET.value = clamp(WET.value + (n.rain > .04 ? dt / 60 * (1.5 + n.rain * 5) : -dt / 60 * .35)); { const had = this.last === undefined || abs(this.hours - this.last) > .3; if (had) { let p = 0; for (let h = 9; h >= 0; h--) p = this.fill(p, this.pinned || this.held(sim.s) || skyAt(this.hours - h, sim.s.sky ?? 37), 90); POOL.value = p; } else POOL.value = this.fill(POOL.value, n, dt); SHEEN.value.w = n.snow ? 0 : clamp(n.rain * 1.5); SHEEN.value.z = (SHEEN.value.z + dt) % 900; } this.last = this.hours;
    { const l = a.look(); sim.holds = (HOLDS[l.pack] || 0) + (POUCH[l.vest] || 0); sim.heavy = l.vest === 'plate' ? 1.18 : 1; } sim.air = { t: n.t + (roof ? 3.5 : 0) + (warm ? 6 : 0) + fire * 11, wind: roof || a.seats.dry ? 0 : n.wind * .7 + sp, rain: roof || shed || a.seats.dry ? 0 : n.snow ? n.rain * .35 : n.rain, roof, fire, swim: me.swim ? 1 : 0, busy: me.v > .3 && !sp ? .6 : 0, w: this.wear(), sea: seaCold(yearAt(this.hours)) }; this.shelter += ((roof ? 1 : shed ? .6 : 0) - this.shelter) * min(1, dt * 6);
    // clouds dim the sun and grey the sky
    { const H = this.hours, q = yearAt(H), sn = this.pinned?.lies ?? max(snowAt(H, sim.s.sky ?? 37), n.lies || 0); this.q = q; this.lies = sn; tell(this.pinned?.q ?? q, sn); }
    const k = n.cloud, W = a.world; breeze(dt, n.wind, .8 + sin(this.hours * .2) * .5); this.shed = shed; W.sun.intensity *= 1 - .74 * k; W.hemi.intensity *= 1 + (.42 - .16 * n.rain) * k * (1 - .8 * W.dark); this.grey.setScalar((W.hemi.color.r + W.hemi.color.g + W.hemi.color.b) / 3); W.hemi.color.lerp(this.grey, k * .55); W.sun.color.lerp(this.grey, k * .4);
    SHEEN.sky.value.copy(W.hemi.color).multiplyScalar(W.hemi.intensity * .30); this.drip.update(dt, n.snow ? 0 : WET.value, n.snow ? 0 : n.rain, roof);
    a.snd.rain?.(n.snow ? 0 : n.rain, this.shelter, n.wind);
    const on = n.rain > .04; this.drops.visible = on; this.rings.visible = on || WET.value > .05; if (!on) { this.was = null; return void this.ripple(dt, 0, 0, eyes); } u.me.value.set(me.p.x, me.p.y + .9, me.p.z); a.cam.getWorldDirection(u.V.value); this.fall(dt, eyes ? a.eyes.at : a.view.c, eyes, n); const f = u.c.value, day = clamp(W.hemi.intensity * .55, .25, 1); u.sn.value = n.snow; u.a.value = (n.snow ? .72 : .13 + .10 * n.rain) * (a.calm ? .7 : 1); { const d = day * (1 - .42 * clamp(W.dark)); u.tint.value.setRGB(.70 * d, .77 * d, .84 * d); } this.drops.geometry.setDrawRange(0, 2 * round(N * (n.snow ? clamp(.25 + .75 * n.rain) : clamp(.16 + .54 * n.rain))));
    // from above none is drawn across the floor he is on or the walls round it either, though it falls in front of the house
    if (roof && !eyes) { const d = a.cam.getWorldDirection(this.dir); u.lean.value.set(d.x / d.y, d.z / d.y, me.p.y); } else u.lean.value.set(0, 0, 0);
    if (home) { u.dry.value.set((G.x0 + G.x1) / 2, G.z1, 0, 1); u.dr.value.set((G.x1 - G.x0) / 2, G.z1 - G.z0); } else if (room) { u.dry.value.set(...toWorld(room, 0, 0), sin(room.a), cos(room.a)); u.dr.value.set(room.w / 2, room.d); } else if (shed0?.w) { u.dry.value.set(shed0.x, shed0.z, sin(shed0.a), cos(shed0.a)); u.dr.value.set(shed0.w, shed0.d); } else if (shed) { const s = sin(shed.a), c = cos(shed.a); u.dry.value.set(shed.x + s * 6.5, shed.z + c * 6.5, s, c); u.dr.value.set(4.7, 13); } else u.dr.value.set(-1, 0);
    this.ripple(dt, n.snow ? 0 : n.rain, room, eyes);
  }
  // Puddles fill in a few minutes of rain and last for hours after it, longer when it is cold
  fill(p, n, dt) { return clamp(p + (n.rain > .04 && !n.snow ? dt / 60 * (.10 + n.rain * .55) : -dt / 60 * (.035 + max(0, n.t) * .0016 + n.wind * .002))); }
  // where drops hit the ground. rain: how many fall by themselves. Those that drip from a roof come in through splash()
  ripple(dt, rain, room, eyes) {
    const { a } = this, f = this.u.c.value, { me } = a; let i = 0; for (const q of this.hits) { if ((q.l -= dt) <= 0) { if (!rain || Math.random() > .16 + .6 * rain) continue; const r = (eyes ? 7 : min(16, a.view.h * .8)) * Math.sqrt(Math.random()), t = Math.random() * 6.3; q.x = f.x + cos(t) * r + (eyes ? sin(a.eyes.yaw) * 5 : 0); q.z = f.z + sin(t) * r + (eyes ? cos(a.eyes.yaw) * 5 : 0); if (a.inside(q) || room && this.under(room, q)) { q.l = 0; continue; } q.y = a.city.floor(q.x, q.z, me.p.y + 1); q.l = .22; } this.o.position.set(q.x, q.y + .02, q.z); this.o.scale.setScalar(.015 + (.22 - q.l) * .32); this.o.updateMatrix(); this.rings.setMatrixAt(i++, this.o.matrix); } this.rings.count = i; if (i) this.rings.instanceMatrix.needsUpdate = true;
  }
  splash(x, y, z) { const q = this.hits[this.hi = ((this.hi || 0) + 1) % 70]; q.x = x; q.y = y; q.z = z; q.l = .22; }
  // how far one can see through it, in his eyes and in theirs: 1 on a clear day
  get sight() { const n = this.now; return 1 - .42 * (n.fog || 0) - .16 * this.gale - (n.snow ? .12 * n.rain : 0); }
  get gale() { const n = this.now; return n.snow ? 0 : clamp((n.rain - .6) / .35) * clamp((n.wind - 6) / 5); }
  // and where the haze closes when he looks through his own eyes
  far(h) { const n = this.now, F = max(n.fog || 0, n.snow ? .55 * n.rain : .42 * clamp((n.rain - .3) / .7)); return h * (1 - F) ** 1.5 + min(h, 30) * (1 - (1 - F) ** 1.5); }
  // Moves every drop on by one step. They come down at their own speed whatever he does. At a walk they hang in the world; faster than that they are carried along with the picture,
  // since a view that rushes at the rain, or away from it backwards, would otherwise overtake it and show it going up
  fall(dt, at, eyes, n) {
    const { u, gone, a } = this, F = n.snow ? SNOWS : FALL, d = .8 + sin(this.hours * .2) * .5, side = n.wind * (n.snow ? .16 : .20), h = a.view.h, X = u.X.value.set(eyes ? 20 : h * 2.2, eyes ? 13 : h * 1.25, eyes ? 20 : h * 2.2), O = u.O.value, wrap = (v, m) => ((v % m) + m) % m; u.t.value = (u.t.value + dt) % 1000;
    if (this.was && dt > 0) { let x = (this.was.x - at.x) / dt, z = (this.was.z - at.z) / dt; const v = hypot(x, z), most = eyes ? max(1, F * .5) : max(.8, F * .28), k = v > most ? most / v : 1, e = v > 90 ? 0 : min(1, dt * 6); gone.x += (x * k - gone.x) * e; gone.z += (z * k - gone.z) * e; } this.was = (this.was || new THREE.Vector3()).copy(at); u.c.value.copy(at); u.eye.value.set(at.x, at.y, at.z, eyes ? 1 : 0);
    // seen from above the drops turn with the picture, or half of them would swing upwards on the screen while it turns
    const R = u.rot.value; if (!eyes) R.set(sin(a.view.yaw), cos(a.view.yaw)); const x = sin(d) * side + gone.x, z = cos(d) * side + gone.z, bx = x * R.y - z * R.x, bz = x * R.x + z * R.y, T = n.snow ? .024 : .026 + (eyes ? 0 : min(.022, h * .0009)); u.st.value.set(-x * T, F * T, -z * T); O.set(wrap(O.x + bx * dt / X.x, 1), wrap(O.y - F * dt / X.y, 10), wrap(O.z + bz * dt / X.z, 1));
  }
  under(s, p) { return within(s, ...toLocal(s, p.x, p.z)); }
  // rain and wind cover the noise he makes
  get hush() { const n = this.now; return (1 - .35 * n.rain - .1 * clamp((n.wind - 6) / 6) - .12 * this.gale) * (1 - .22 * (n.fog || 0)); }
  get line() { return `${round(this.now.t)}°, ${falls(this.now)}`; }
  // the next change worth knowing about
  // the rain, and how long the season has left
  forecast() { const S = seasonOf(this.a.sim.s.day), cap = w => w[0].toUpperCase() + w.slice(1); return `${this.ahead()} ${cap(S.next)} begins ${S.left > 1 ? `in ${S.left} days` : 'tomorrow'}.`; }
  ahead() { const f = this.misty(); return this.dry() + (f ? ' ' + f : ''); }
  misty() { if (this.held(this.a.sim.s) || this.now.fog > .4) return ''; const s = this.a.sim.s.sky ?? 37, h0 = this.hours; for (let i = 1; i < 20; i++) if (skyAt(h0 + i, s).fog > .5) { const h = (h0 + i) % 24; return `Fog ${i < 3 ? 'is coming in' : h < 5 ? 'in the night' : h < 11 ? 'in the morning' : h < 18 ? 'by the afternoon' : 'towards evening'}.`; } return ''; }
  dry() { if (this.held(this.a.sim.s)) return 'The weather holds.'; const s = this.a.sim.s.sky ?? 37, h0 = this.hours, wet = skyAt(h0, s).rain > .04; for (let i = 1; i < 40; i++) { const n = skyAt(h0 + i, s); if (n.rain > .04 !== wet) { const t = i < 3 ? 'within the hour or two' : i < 9 ? `in about ${i} hours` : i < 24 ? 'by this time tomorrow' : 'the day after tomorrow'; return wet ? `The rain stops ${t}.` : `${n.snow ? 'Snow' : 'Rain'} ${t}.`; } } return wet ? 'No end to the rain.' : 'Dry for the next day and a half.'; }
  // how he is doing against it, for the clothes and health screens
  card() {
    const { sim } = this.a, A = sim.air; if (!A) return ''; const S = seasonOf(sim.s.day); const W = this.wear(), d = sim.feel(A, 1.9), s = sim.s, say = (s.chill || 0) > .62 ? 'He is shivering' : (s.chill || 0) > .2 ? 'He is cold' : (s.heat || 0) > .3 ? 'He is too hot' : d < -7 ? 'Far too thin for this' : d < -2 ? 'A bit thin for this' : d > 12 ? 'Far too warm for this' : d > 6 ? 'A bit warm for this' : 'Right for this weather', bar = (n, v) => `<span class="lv"><i>${n}</i><u><em style="width:${round(clamp(v) * 100)}%"></em></u></span>`;
    return `<div class="air"><b>${say}</b><small>${S.n[0].toUpperCase()}${S.n.slice(1)}, day ${S.d} of ${SEASON}. Outside ${this.line}, ${blow(this.now.wind)}${s.wet > .12 ? `. His clothes are ${s.wet > .6 ? 'soaked' : 'damp'}` : ''}.</small>${bar('Warmth', W.clo / 5)}${bar('Rain', W.rain)}${bar('Wind', W.wind)}</div>`;
  }
}
