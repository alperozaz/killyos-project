// Through his own eyes: a second camera that sits in the hero's head, the sky and haze it needs, and the mouse that turns it.
import * as THREE from 'three';
import { REACH } from './gaze.js';
import { IDX } from './skeleton.js';
const { sin, cos, PI, min, max, abs, atan, tan, exp } = Math, lerp = (a, b, t) => a + (b - a) * t, damp = (a, b, k, dt) => lerp(a, b, 1 - exp(-k * dt)), clamp = (x, a, b) => x < a ? a : x > b ? b : x;
// hour, straight up, along the horizon, how much cloud shows
const SKY = [[0, 0x04060c, 0x0f1826, .25], [5, 0x060a13, 0x16233a, .3], [6.5, 0x3f5682, 0xd98f62, .8], [9, 0x4f83bb, 0xb9c8cb, 1], [14, 0x3f78b4, 0xb4c6cc, 1], [17, 0x4a78a8, 0xd2bd98, 1], [18.7, 0x343c62, 0xc96a40, .9], [20, 0x0b101f, 0x262b45, .4], [24, 0x04060c, 0x0f1826, .25]];
// looking down at himself: how the body leans (hips forward, spine, hips tilted, boots forward), how far the eyes slip back and up, and how far
// out what he holds is held. First his chest comes into view, further down the belt, the legs and the boots; sitting, his arms, his lap and his knees
const DOWN = { foot: [[.26, -.70, -.10, .12, .05, .06, .15], [.30, -.16, -.17, .55, -.14, .05, .34]], low: [[.24, -1.10, -.20, .10, .04, .06, .20], [.24, -.95, -.20, .20, -.05, .06, .26]], sit: [[0, -.15, 0, 0, -.07, .01, 0], [0, -.15, 0, 0, -.13, .02, 0]], none: [[0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0]] };
const sat = me => (me.wheels || me.mode === 'row') && !(me.host?.n > 100);
export class Eyes {
  constructor(a, canvas) {
    Object.assign(this, { a, V: canvas, want: 0, on: 0, pitch: 0, off: 0, still: 9, had: 0, back: 0, idle: 0, bare: 0, roll: 0, y: null, kick: 0, loose: 0, edge: 0, at: new THREE.Vector3(), v: new THREE.Vector3(), local: [0, 1.69, .11], fov: 64 }); this.cam = new THREE.PerspectiveCamera(64, 1, .045, 900); this.cam.rotation.order = 'YXZ';
    a.scene.fog = this.fog = new THREE.Fog(0x808080, 1e6, 2e6); const u = this.u = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sun: { value: new THREE.Vector3(0, 1, 0) }, glow: { value: new THREE.Color() }, k: { value: new THREE.Vector3() } };
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(700, 24, 16), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthTest: false, depthWrite: false, fog: false, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform vec3 top,low,sun,glow,k;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){vec3 v=normalize(d);float y=max(v.y,0.),s=max(dot(v,sun),0.);vec3 c=mix(low,top,pow(y,.55));vec2 q=v.xz/(y+.16)*1.5+k.y*vec2(.010,.004);float m=n(q)*.55+n(q*2.3+7.)*.28+n(q*5.1+3.)*.17;m=smoothstep(.52,.80,m)*smoothstep(.02,.22,y)*k.x;c=mix(c,mix(low*1.25,glow,.25+.3*s),m*.75);
      c+=glow*(pow(s,900.)*4.*(1.-m*.7)+pow(s,14.)*.16);if(k.z>0.){vec2 g=floor(v.xz/(y+.5)*190.);c+=step(.9975,h(g))*k.z*(1.-m)*smoothstep(.05,.3,y)*vec3(.7,.75,.9);}gl_FragColor=vec4(c,1.);}` })); this.sky.renderOrder = -1000; this.sky.frustumCulled = false; this.sky.visible = false; a.scene.add(this.sky);
    addEventListener('mousemove', e => { if (!this.on || a.busy()) return; const held = document.pointerLockElement === canvas; const mx = max(-250, min(250, e.movementX)), my = max(-250, min(250, e.movementY)); if (abs(e.movementX) > 320 || abs(e.movementY) > 320) return; if (this.skip) this.skip = 0; else if (a.wheel.on || a.emotes.on) { if (held) (a.wheel.on ? a.wheel : a.emotes).nudge(mx, my); return; } else if (a.choose.on) { if (held) a.choose.nudge(my, mx); return; } else if (held || this.loose) this.turn(mx, my); if (!held && this.loose) { const x = e.clientX / innerWidth; this.edge = x >= 0 && x < .05 ? 1 : x > .95 && x <= 1 ? -1 : 0; } }); const out = () => { this.edge = 0; }; addEventListener('mouseout', e => { if (!e.relatedTarget) out(); }); document.documentElement.addEventListener('mouseleave', out); addEventListener('blur', out); document.addEventListener('pointerlockchange', () => { this.edge = 0; this.skip = 1; if (document.pointerLockElement === canvas) { this.had = 1; this.loose = this.idle = 0; clearTimeout(this.wait); } });
  }
  // The browser keeps the mouse inside the game. For a second or so after Esc it refuses, so it is asked again for a while; after that a click asks once more.
  // Only where it has never once agreed does the bare cursor turn the view, and go on turning it at the very edge, never from outside
  grab(more = 6) {
    clearTimeout(this.wait); if (!this.on || this.a.coarse || this.a.busy() || this.held) return; const ask = this.ask = (this.ask || 0) + 1;
    const no = e => { if (ask !== this.ask || this.held) return; clearTimeout(this.wait); this.ask++; if (more && (this.had || e?.name !== 'SecurityError')) this.wait = setTimeout(() => this.grab(more - 1), 400); else if (!this.had && this.on && !this.a.busy()) this.loose = 1; };
    this.wait = setTimeout(no, 700); try { this.V.requestPointerLock()?.catch?.(no); } catch { no(); }
  }
  // back: he is still looking through his own eyes once the screen that wanted the mouse is shut
  let_go() { this.edge = 0; clearTimeout(this.wait); this.back = this.on; if (this.held) document.exitPointerLock(); }
  get held() { return document.pointerLockElement === this.V; }
  // says so when the mouse is free and the view stands still
  tell(dt) { const { a } = this; if (this.back && this.on && !a.busy()) { this.back = 0; this.grab(); } this.idle = this.on && !a.coarse && !this.held && !this.loose && !a.busy() ? this.idle + dt : 0; const b = this.idle > .7 ? 1 : 0; if (b !== this.bare) { this.bare = b; document.body.classList.toggle('bare', !!b); } if (this.told !== this.loose) { this.told = this.loose; document.body.classList.toggle('loose', !!this.loose); } }
  turn(dx, dy, k = 1) { const z = this.fov / 64 * k * this.a.opts.mouse; if (abs(dx) > 400 || abs(dy) > 400) return; if (this.a.opts.flip) dy = -dy; this.off -= dx * .0023 * z; this.pitch = clamp(this.pitch - dy * .0021 * z, -1.35, 1.25); this.still = 0; }
  // which way he looks, and the slope of the look
  get yaw() { return this.a.view.yaw + PI; }
  get slope() { return this.pitch - (this.nod || 0); }
  toggle() { this.want = this.want ? 0 : 1; return this.want; }
  // step in or out. ok: nothing on screen needs the view from above
  gate(ok) {
    const { a } = this, on = this.want && ok ? 1 : 0; if (on === this.on) return; this.on = on; this.sky.visible = !!on; a.hero.faceless(on); a.hero.bow = this.row = null; this.wide = 0; document.body.classList.toggle('eyes', !!on); const { view, me } = a;
    if (on) { view.yaw = view.goal = me.yaw + PI; this.pitch = sat(me) ? -.17 : 0; this.off = 0; this.y = null; this.grab(); } else { this.let_go(); this.back = 0; this.fog.near = 1e6; this.fog.far = 2e6; view.goal = Math.round((view.yaw - PI / 4) / (PI / 2)) * PI / 2 + PI / 4; view.yaw = view.goal; view.c.set(me.p.x, me.p.y + .95, me.p.z); }
  }
  // a number that is none would stay in here for good, since each of these follows from the last
  sane() { for (const [k, d] of [['pitch', 0], ['off', 0], ['roll', 0], ['fov', 64], ['ox', 0], ['oy', 0], ['wide', 0], ['arm', 0], ['pump', 0]]) if (Number.isNaN(this[k])) this[k] = d; if (Number.isNaN(this.y)) this.y = null; if (this.row?.some(Number.isNaN)) this.row = null; }
  // where the hands hang from, in his own space, with the little swing of a walk
  sway(me) { const [x, y, z] = this.local, k = min(1, me.v / 3) * (this.a.calm ? .3 : 1), p = me.phase * PI * 2; return [x + sin(p) * .011 * k, y + abs(cos(p)) * .012 * k - .006 * k, z]; }
  // before the hero moves: turn the view by what the mouse did
  look(dt, keys) {
    const { a } = this, { view, me } = a; this.still += dt; if (this.edge && !a.busy() && !a.choose.on) { this.off += this.edge * 1.5 * dt; this.still = 0; } if (this.kick) { this.pitch = min(1.25, this.pitch + this.kick * dt * 9); this.kick = max(0, this.kick - dt * .9 - this.kick * dt * 9); }
    if (sat(me)) { this.off = clamp(this.off, -2.5, 2.5); if (this.still > 1.1 && !a.cabin.side) { const k = 3 * clamp(abs(a.seat().v) / 5, .15, 1); this.off = damp(this.off, 0, k, dt); this.pitch = damp(this.pitch, -.17, k * .7, dt); } view.yaw = view.goal = a.seat().yaw + this.off + PI; } else { view.yaw += this.off; view.goal = view.yaw; this.off = 0; }
  }
  // how he looks down at himself just now, as a row of DOWN; also tells the hero how to lean
  down(dt, aim) {
    const { me, hero } = this.a, E = x => (x = clamp(x, 0, 1), x * x * (3 - 2 * x)), a = E((-this.pitch - .08) / .5) * (1 - aim), b = E((-this.pitch - .75) / .45), row = (n, i) => lerp(DOWN[n][0][i], DOWN[n][1][i], b) * a, foot = me.mode === 'free' && !(me.sw > .35) && !(me.lie > .3), n = me.mode === 'roll' && this.a.roll.board ? 'none' : sat(me) ? 'sit' : 'none';
    const r = this.row ??= DOWN.none[0].slice(); for (let i = 0; i < r.length; i++) r[i] = damp(r[i], foot ? lerp(row('foot', i), row('low', i), me.crouch) : row(n, i), 16, dt); this.wide = damp(this.wide || 0, 8 * a, 16, dt);
    hero.bow = { hipZ: r[0], spRX: r[1], hipRX: r[2], fLz: r[3], fRz: r[3], oLz: r[6], oRz: r[6], oLy: r[6] * .3, oRy: r[6] * .3 }; this.reach(dt, foot, a); return r;
  }
  // his own arms: looking down, or running, they come forward and out from behind his chest, so he sees them. What he holds in both hands moves over in one piece
  reach(dt, foot, a) {
    const { me, hero, carry } = this.a, run = foot ? clamp((me.v - 2.4) / 1.6, 0, 1) : 0, d = foot ? a : 0, armed = me.weapon && this.a.grip() !== 'fists' && !carry.lug; this.arm = damp(this.arm || 0, d, 10, dt); this.pump = damp(this.pump || 0, run, 6, dt); const w = this.arm, u = max(w, this.pump), b = hero.bow; if (u < .002) return;
    for (const [s, m] of [['L', 1], ['R', -1]]) { b[`h${s}x`] = .075 * w + .02 * u; b[`h${s}y`] = .10 * w + .33 * this.pump * (1 - w); b[`h${s}z`] = .15 * w + .25 * this.pump * (1 - w); b[`e${s}x`] = .7 * w; b[`e${s}y`] = -.3 * w; b[`t${s}`] = -.55 * w; b[`w${s}`] = -.14 * w; b[`c${s}`] = -.08 * w; if (armed) { b[`o${s}x`] = -.075 * w; b[`o${s}y`] += .05 * w; b[`e${m > 0 ? 'L' : 'R'}x`] = .5 * w; } }
  }
  // after he has been posed: put the camera behind his eyes
  place(dt, { aspect, aim = 0, hour, dir, haze, clouds, grey = 0 }) {
    if (sat(this.a.me)) { this.a.view.yaw = this.a.view.goal = this.a.seat().yaw + this.off + PI; }
    const { a, cam, v } = this, { me, hero, view } = a, B = me.bed ? a.bed.car : a.seat(), ride = sat(me), fx = sin(this.yaw), fz = cos(this.yaw); hero.rig.bones[IDX.head].getWorldPosition(v); v.y += .085; if (!Number.isFinite(v.x + v.y + v.z)) v.set(me.p.x, me.p.y + 1.69, me.p.z); const c0 = cos(me.yaw), s0 = sin(me.yaw);
    // walking sways the head less than the body really does, so it stays easy to look at
    const calm = a.calm ? .12 : .5; if (!ride && (me.mode === 'free' || me.act?.walk)) { const lx = v.x - me.p.x, lz = v.z - me.p.z, f = lx * s0 + lz * c0, l = lx * c0 - lz * s0, F = lerp(.02 + me.crouch * .16, f, lerp(calm, 1, me.lie)), S = l * calm * (1 - abs(a.gaze.lean)); v.x = me.p.x + s0 * F + c0 * S; v.z = me.p.z + c0 * F - s0 * S; }
    // what carries him takes his eyes along at once, over every bump; only his own movement is softened
    if (ride && this.on_ === B && this.y !== null) this.y += (B.y || 0) - this.by; this.on_ = ride || me.bed ? B : null; this.by = B?.y || 0;
    this.y = this.y === null || abs(this.y - v.y) > 1.6 ? v.y : damp(this.y, v.y, 15, dt); const reach = ride ? -.02 : .115, lean = a.gaze.lean, out = lean * (ride ? .24 : REACH); this.at.set(v.x + fx * reach - fz * out, this.y - abs(lean) * .05, v.z + fz * reach + fx * out); { const x = this.at.x - me.p.x, z = this.at.z - me.p.z; this.local = me.lie > .01 || ride ? hero.group.worldToLocal(v.copy(this.at)).toArray() : [x * c0 - z * s0, this.at.y - me.p.y, x * s0 + z * c0]; }
    // the hands stay where they were, and so do the sights
    { const [, , , , B, U] = this.down(dt, aim); this.at.x -= fx * B; this.at.z -= fz * B; this.at.y += U; if (me.mode === 'roll' && a.roll.board) { const h = clamp((-this.pitch - .12) / .8, 0, 1), y = a.roll.q.yaw + a.roll.q.spin + a.roll.q.st; this.at.x += (sin(y) * .28 + fx * .10) * h; this.at.z += (cos(y) * .28 + fz * .10) * h; } }
    const T = a.bail.eye(dt); if (T) { this.at.set(lerp(this.at.x, me.p.x, T.w), lerp(this.at.y, me.p.y + T.y, T.w), lerp(this.at.z, me.p.z, T.w)); if (T.w > .5) this.y = null; }
    const sp = ride ? abs(B.v) : 0, wide = clamp(2 * atan(tan(.46) / aspect) * 180 / PI, 64, 86); this.fov = damp(this.fov, min(110, wide + a.opts.fov) * (1 - .20 * aim) + this.wide + (a.calm ? 0 : min(9, sp * .4)), 9, dt); { const X = view.ox / 2, Y = view.oy / 2; this.ox = damp(this.ox || 0, X, 9, dt); this.oy = damp(this.oy || 0, Y, 9, dt); if (abs(this.ox) + abs(this.oy) > .002) cam.setViewOffset(1, 1, this.ox, this.oy, 1, 1); else if (cam.view?.enabled) cam.clearViewOffset(); } if (abs(cam.fov - this.fov) > .02 || cam.aspect !== aspect) { cam.fov = this.fov; cam.aspect = aspect; cam.updateProjectionMatrix(); }
    this.roll = damp(this.roll, (ride ? -B.lean * (a.calm ? .15 : .55) * cos(this.off) : 0) - lean * (a.calm ? .05 : .17), 12, dt); let sx = 0, sy = 0; if (view.sh > 0) { view.sh -= dt; sx = sin(a.clock() * 90) * view.sh * .10 * a.opts.shake; sy = cos(a.clock() * 77) * view.sh * .08 * a.opts.shake; } cam.position.copy(this.at); this.nod = ride ? (B.tip || 0) * .7 * cos(this.off) : 0; cam.rotation.set(this.pitch - this.nod + sx + (T ? T.nod : 0), this.yaw + PI + sy, this.roll + (T ? T.roll : 0));
    const s = SKY; let i = 0; while (hour > s[i + 1][0]) i++; const t = (hour - s[i][0]) / (s[i + 1][0] - s[i][0]), mix = (o, n) => o.setHex(s[i][n]).lerp(this.tc ??= new THREE.Color(), 0).lerp(this.tc.setHex(s[i + 1][n]), t); mix(this.u.top.value, 1); mix(this.u.low.value, 2); if (grey > .01) { const T = this.u.top.value, L = this.u.low.value, m = (L.r + L.g + L.b) / 3 * .62 + (T.r + T.g + T.b) / 3 * .25; L.lerp(this.tc.setRGB(m * .98, m, m * 1.03), grey * .9); T.lerp(this.tc.setRGB(m * .72, m * .76, m * .82), grey * .92); } this.fog.color.copy(this.u.low.value); this.fog.near = haze * .28; this.fog.far = haze; this.u.sun.value.copy(dir); this.u.glow.value.copy(a.world.sun.color).multiplyScalar(min(1.2, .25 + a.world.sun.intensity * .3)); this.u.k.value.set(lerp(s[i][3], s[i + 1][3], t), clouds, hour > 19.5 || hour < 5.5 ? 1 : 0); this.sky.position.copy(this.at); cam.updateMatrixWorld();
  }
}
