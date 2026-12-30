// What hangs in the air: fog that thickens with distance from him, low mist that drifts over the ground, and the light of lamps and headlights made visible in it.
// The fog costs nothing extra: every material works it out as it is drawn. Light and mist are one more pass over the picture, at half its size, and only while there is something to show.
import * as THREE from 'three';
import { wallAt, outOf } from './inside.js';
import { body } from './cars.js';
const { min, max, abs, sin, cos, hypot, PI } = Math, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, MOST = 8, DEEP = 130;
// From above, the camera hangs 130 m off (main.js), so distance is counted from the middle of the picture instead, nothing nearer to the camera than that is any deeper in it, and fog never closes completely. The dead (FOGLESS) stand out of it
const C = THREE.ShaderChunk; C.fog_vertex = C.fog_vertex.replace('vFogDepth = - mvPosition.z;', `vFogDepth=isOrthographic?length(vec3(mvPosition.xy,min(0.,mvPosition.z+${DEEP}.))):-mvPosition.z;`);
C.fog_fragment = C.fog_fragment.replace('gl_FragColor.rgb = mix(', 'if(isOrthographic)fogFactor*=.70;\n#ifdef FOGLESS\nfogFactor*=.5;\n#endif\ngl_FragColor.rgb = mix(');
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene(); sc.add(quad); quad.frustumCulled = false;
export class Air {
  constructor(a, gfx) {
    Object.assign(this, { a, gfx, n: 0, t: 0, on: 0, L: [], c: new THREE.Color(), v: new THREE.Vector3(), w: new THREE.Vector3(), wait: 0, spots: [] }); gfx.air = this; const V = () => Array.from({ length: MOST }, () => new THREE.Vector4());
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    // P: where the light is, and how far it reaches. D: which way it points, and the cosine of half its width (-1: all round). K: colour and strength
    const u = this.u = { d: { value: null }, inv: { value: new THREE.Matrix4() }, P: { value: V() }, D: { value: V() }, K: { value: V() }, n: { value: 0 }, mist: { value: new THREE.Vector4() }, ms: { value: new THREE.Vector4() }, t: { value: 0 }, most: { value: .3 } };
    this.mat = new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;uniform sampler2D d;uniform mat4 inv;uniform vec4 P[${MOST}],D[${MOST}],K[${MOST}],mist,ms;uniform int n;uniform float t,most;
      float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
      void main(){vec2 q=u*2.-1.;float z=texture2D(d,u).r;vec4 a=inv*vec4(q,-1.,1.),b=inv*vec4(q,z*2.-1.,1.);vec3 A=a.xyz/a.w,B=b.xyz/b.w,R=B-A;float l=length(R);R/=l;l=min(l,400.);vec3 o=vec3(0.);
        float j=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
        for(int i=0;i<${MOST};i++){if(i>=n)break;vec3 e=A-P[i].xyz;float r=P[i].w,m=dot(e,R),c=dot(e,e)-r*r,k=m*m-c;if(k<=0.)continue;k=sqrt(k);float t0=max(0.,-m-k),t1=min(l,-m+k);
          // only the stretch inside the cone counts
          if(D[i].w>-.5){float w=D[i].w*D[i].w,x=dot(R,D[i].xyz),y=dot(e,D[i].xyz),a=x*x-w,b=x*y-w*m,s=b*b-a*(y*y-w*dot(e,e));if(abs(a)<1e-4)a=1e-4;if(s<0.){if(a<0.||y+x*t0<0.)continue;}else{s=sqrt(s);float r0=(-b-s)/a,r1=(-b+s)/a;if(a<0.){t0=max(t0,r1);t1=min(t1,r0);if(y+x*(t0+t1)*.5<0.)continue;}else if(x>0.)t0=max(t0,r1);else t1=min(t1,r0);}}
          if(t1<=t0)continue;float s=(t1-t0)/7.,g=0.;
          for(int y=0;y<7;y++){vec3 p=A+R*(t0+(float(y)+j)*s)-P[i].xyz;float w=length(p),f=1.-w/r;if(f<=0.)continue;f*=f;f*=smoothstep(0.,.45,w)/(.9+w*(D[i].w<-.5?1.2:.30));if(D[i].w>-.5)f*=smoothstep(D[i].w,mix(D[i].w,1.,.85),dot(p/max(w,.001),D[i].xyz));g+=f;}
          o+=K[i].rgb*(1.-exp(-g*s*K[i].w));}
        o=min(o,vec3(most));
        // mist lies in the low places near the ground and thins out round him
        if(mist.w>.01&&z<.99999){float y=B.y-ms.y,w=length(B.xz-ms.xz),f=ns(B.xz*.16+vec2(t*.05,t*.03))*.6+ns(B.xz*.43-vec2(t*.03,-t*.06))*.4;o+=mist.rgb*mist.w*smoothstep(.34,.78,f)*smoothstep(2.6,.2,abs(y))*smoothstep(2.2,ms.w,w)*(1.-.75*smoothstep(12.,26.,w));}
        gl_FragColor=vec4(o,1.);}` });
  }
  get may() { const { opts, coarse } = this.a; return opts.beams ?? !coarse; }
  page() { return `<h3>Beams of light and drifting mist</h3><div class="chips">${[[1, 'On'], [0, 'Off']].map(([v, n]) => `<button data-a="beams" data-v="${v}" class="${this.may === !!v ? 'on' : ''}">${n}</button>`).join('')}</div>`; }
  // one light for this frame. reach in metres, wide: half its angle, or nothing for all round
  add(x, y, z, reach, col, k, dx = 0, dy = -1, dz = 0, wide) { const { me } = this.a, d = hypot(x - me.p.x, z - me.p.z); if (k < .01 || d > reach + 34) return; const l = hypot(dx, dy, dz) || 1; this.L.push({ x, y, z, reach, col, k, D: [dx / l, dy / l, dz / l, wide ? cos(wide) : -1], d: d - reach * .5 }); }
  // the headlights of whatever drives or stands with its lights on. own: he is at the wheel
  heads(q, car, own) { const s = sin(q.yaw), c = cos(q.yaw), e = this.a.eyes.on, K = car ? body(q.k) : null, R = e ? 24 : 15, k = own && e ? .22 : .42, dy = -.07 - (q.tip || 0); for (const o of K ? [-.62, .62] : [0]) { const f = K ? K.S[1][0] + .15 : .74, w = K ? o * K.w : 0, y = K ? K.light[1] : .84; this.add(q.x + s * f + c * w, (q.y || 0) + y, q.z + c * f - s * w, R, WARM, k, s, dy, c, K ? .30 : .36); } }
  gather() {
    const { a } = this, { world, base, me, drive, bs, sim, toss, shops } = a, W = world, b = a.bike(); this.L.length = 0;
    if (abs(me.p.x) < 60 && abs(me.p.z) < 70) { if (W.on) { const p = W.lamp.position; this.add(p.x, p.y - .7, p.z, 3.4, LAMP, .5, 0, -1, 0, .78); if (W.dark) { const q = W.pl.position; this.add(q.x, q.y, q.z, 7.5, LAMP, 1.0, 0, -1, 0, .62); for (const [id, x, o] of [['winL', W.lamp.position.x - 5.2, -1], ['winR', W.lamp.position.x + 4.2, 1]]) { const g = 1 - (sim.s.boards[id] || 0) / 3; if (g > 0) this.add(x, 1.55, id === 'winL' ? -.8 : -1.1, 4.6, LAMP, .5 * g, o, -.42, 0, .42); } } }
      for (const l of base.glow) if (l.intensity > 1) { const p = l.position, f = l.distance < 10; this.add(p.x, p.y, p.z, f ? 3.2 : 4.5, f ? FIRE : LAMP, (f ? .55 : .5) * min(1, l.intensity / 20)); } }
    if (me.mode === 'ride' && b.lights && b.on) this.heads(b, 0, 1); const D = drive.at, lit = c => c.lights && !c.auto?.nb && (c.on || (c.auto?.c.battery ?? 1) >= .3); if (D && lit(D)) this.heads(D, 1, 1); for (const c of drive.list) if (c !== D && lit(c)) this.heads(c, 1); for (const q of bs) if (q.lights && q.on && !(q === b && me.mode === 'ride')) this.heads(q, 0);
    a.bandits.glow((x, y, z, r, k) => this.add(x, y, z, r, FIRE, k)); for (const F of toss.fires) this.add(F.x, F.y + .7, F.z, 4.2, FIRE, .8 * min(1, F.t / 3));
    // a stove burning in the house he is in shines out of the windows nearest to him
    const s = shops.in; if (s && W.dark && a.rooms.fire(s) > 0) { if ((this.wait -= 1) < 0 || this.of !== s) { this.of = s; this.wait = 20; this.spots = a.windows.of(s).filter(p => { const W = a.windows.at(s, p.i); return !W?.b && !W?.k; }).map(p => { const [x, z] = wallAt(s, p, p.u, -.1), A = outOf(s, p); return { x, z, y: s.y + (p.lo + p.hi) / 2, A, d: hypot(x - me.p.x, z - me.p.z) }; }).sort((p, q) => p.d - q.d).slice(0, 3); } for (const p of this.spots) this.add(p.x, p.y, p.z, 4.4, FIRE, .6, sin(p.A), -.4, cos(p.A), .44); }
    return this.L.sort((p, q) => p.d - q.d).slice(0, MOST);
  }
  // after the weather has said how thick it is
  update(dt) {
    const { a, u } = this, { weather, world, eyes, me, view } = a, n = weather.now, F = n.fog || 0, dark = clamp(world.dark), wet = n.snow ? .4 * n.rain : n.rain, f = a.scene.fog; this.t = (this.t + dt * (1 + n.wind * .3)) % 5000; const H = world.hemi, c = this.c.copy(H.color).multiplyScalar(H.intensity * (.20 + .06 * (1 - dark))); { const g = (c.r + c.g + c.b) / 3; c.r += (g * .97 - c.r) * .7; c.g += (g - c.g) * .7; c.b += (g * 1.05 - c.b) * .7; }
    // seen from above it begins a few steps away from him, and rain draws a thin veil over what is far off
    if (!eyes.on) { const v = max(F, .34 * clamp(wet - .3)); f.color.copy(c); if (v > .02) { f.near = lerp(26, 3.6, F); f.far = lerp(150, clamp(9 + view.h * 1.2, 16, 28), v ** .55); } else { f.near = 1e6; f.far = 2e6; } } else if (F > .02) { f.color.lerp(c, F * .8); eyes.u.low.value.lerp(f.color, F); eyes.u.top.value.lerp(f.color, F * .92); eyes.u.glow.value.multiplyScalar(1 - .8 * F); eyes.u.k.value.x *= 1 - F; if (F > .5) eyes.u.k.value.z = 0; }
    this.on = 0; if (!this.may || view.mode !== 'play' && view.mode !== 'title') return; const L = this.gather(), air = (.085 + .30 * F + .12 * wet) * (eyes.on ? .7 : 1), day = lerp(.16 + .5 * F, 1, dark); L.forEach((l, i) => { u.P.value[i].set(l.x, l.y, l.z, l.reach * (1 + .25 * F)); u.D.value[i].set(...l.D); u.K.value[i].set(l.col[0], l.col[1], l.col[2], l.k * air * day); }); u.n.value = L.length;
    const m = clamp(F * 1.1) * (a.inside(me.p) || a.shops.in ? .35 : 1); u.mist.value.set(c.r, c.g, c.b, m * (eyes.on ? .30 : lerp(.17, .34, dark))); u.ms.value.set(me.p.x, me.p.y, me.p.z, eyes.on ? 16 : 8); u.t.value = this.t; u.most.value = (.10 + .02 * dark) * (eyes.on ? .5 : 1); this.on = L.length || m > .02 ? 1 : 0;
  }
  // what lies out of his sight goes grey in fog, not black
  veil(U) { const F = this.a.weather.now.fog || 0, c = this.a.scene.fog.color; U.fg.value.set(c.r * .42, c.g * .42, c.b * .42, .8 * F * (1 - .85 * U.k.value.y)); }
  // called with the finished picture and its depth, before it is put on the screen
  draw(r, rt, camera) { if (!this.on) return null; const w = rt.width >> 1, h = rt.height >> 1; if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h); this.u.d.value = rt.depthTexture; this.u.inv.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); quad.material = this.mat; r.setRenderTarget(this.rt); r.render(sc, cam); return this.rt.texture; }
}
const WARM = [1, .86, .62], LAMP = [1, .74, .42], FIRE = [1, .48, .16];
