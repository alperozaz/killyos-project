// PS2-flavoured output: low internal resolution, 16-bit dithering, a soft
// feedback-style bloom and a warm/green film grade.
import * as THREE from 'three';
import { DEEP, DEN, GLASS } from './facade.js';
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene(); sc.add(quad); quad.frustumCulled = false;
const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mat = (fs, un) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: un, depthTest: false, depthWrite: false });
// A graphics card can hand back a number that is none, or one without end. Left alone, a single such point would spread through the glow as a white blur
const FINE = 'bool bad(vec3 c){uvec3 b=floatBitsToUint(c)&0x7f800000u;return b.x==0x7f800000u||b.y==0x7f800000u||b.z==0x7f800000u;}vec3 fine(vec3 c){return bad(c)?vec3(0.):c;}';
export class PS2 {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    // the graphics card can drop the game (a driver restart, too little memory): three.js builds everything up again once it is back, and until then this says what goes on
    const say = on => { let d = document.getElementById('gone'); if (!on) return d?.remove(); if (d) return; d = document.createElement('div'); d.id = 'gone'; d.textContent = 'The graphics card stopped for a moment. If the picture does not come back, reload the page. Your game is saved.'; document.body.append(d); }; canvas.addEventListener('webglcontextlost', () => { this.lost = 1; this.onlost?.(); say(1); }); canvas.addEventListener('webglcontextrestored', () => { this.lost = 0; say(0); });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.setPixelRatio(1); this.lines = 540;
    const o = { type: THREE.HalfFloatType };
    this.rt = new THREE.WebGLRenderTarget(4, 4, { ...o, samples: 4, depthTexture: new THREE.DepthTexture(4, 4) }); this.seen = new THREE.WebGLRenderTarget(4, 4, { ...o, depthBuffer: false }); this.mark = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter }); this.clear = new THREE.WebGLRenderTarget(4, 4, o); this.hid = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter }); this.b1 = new THREE.WebGLRenderTarget(4, 4, o); this.b2 = new THREE.WebGLRenderTarget(4, 4, o);
    this.bright = mat('varying vec2 u;uniform sampler2D t;uniform vec2 px;' + FINE + 'void main(){vec3 c=vec3(0.);for(int x=-1;x<2;x+=2)for(int y=-1;y<2;y+=2)c+=min(fine(texture2D(t,u+px*vec2(x,y)).rgb),vec3(6.));c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.8,1.9,l),1.);}', { t: { value: null }, px: { value: new THREE.Vector2() } });
    // what he has no sight of: every point of the picture is put back on the plan and looked up in the shadows thrown from his eyes (sight.js)
    // h: the hero. c: middle and scale of the plan. la: the same for the lie of the land. k: strength, 0..1 indoors, 0..1 how open his room is
    this.veil = mat(`varying vec2 u;uniform sampler2D t,d,m,g;uniform mat4 inv;uniform vec2 h;uniform vec3 c,k,up;uniform vec4 la,den,denR,denQ,fg;
      vec3 at(ivec2 q,ivec2 z){q=clamp(q,ivec2(0),z-1);vec4 w=inv*vec4((vec2(q)+.5)/vec2(z)*2.-1.,texelFetch(d,q,0).r*2.-1.,1.);return w.xyz/w.w;}
      // the flatter of the two sides, so that an edge does not pass for a slope
      vec3 side(vec3 a,vec3 o,vec3 b){vec3 p=o-a,q=b-o;return dot(p,p)<dot(q,q)?p:q;}
      void main(){ivec2 q0=ivec2(gl_FragCoord.xy),z=textureSize(d,0);vec3 w=at(q0,z),n=cross(side(at(q0-ivec2(1,0),z),w,at(q0+ivec2(1,0),z)),side(at(q0-ivec2(0,1),z),w,at(q0+ivec2(0,1),z)));n*=(dot(n,up)<0.?-1.:1.)/max(length(n),1e-7);
        vec2 e=h-w.xz;float l=length(e);vec2 p=w.xz+n.xz*.2+e/max(l,.01)*min(l,.12);float s=0.,r=min(.55,.035+l*.022),a=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.989,78.233)))*43758.5)*6.283;
        for(int i=0;i<10;i++){float f=float(i)+.5,b=a+f*2.39996;vec2 q=(p+vec2(cos(b),sin(b))*r*sqrt(f/10.)-c.xy)*c.z;s+=max(abs(q.x),abs(q.y))>1.?1.:texture2D(m,q*.5+.5).r;}s=1.-s*.1;
        // rooms he is not in are darker than the street behind a corner
        vec2 f=(p-c.xy)*c.z*.5+.5;float ins=max(k.y,texture2D(m,f).g*step(max(abs(f.x-.5),abs(f.y-.5)),.5));
        float y=w.y-texture2D(g,(w.xz-la.xy)*la.z*.4848485+.5).r;s=mix(s,1.,smoothstep(1.5,3.3,y)*(1.-ins));
        vec2 v=w.xz-den.xy;v=vec2(v.x*den.w-v.y*den.z,-v.x*den.z-v.y*den.w);if(v.x>denQ.x-.2&&v.x<denQ.y+.2&&v.y>denQ.z-.2&&v.y<denQ.w+.2)s=max(s,denR.w);
        vec3 o=texture2D(t,u).rgb;float b=dot(o,vec3(.3,.59,.11));vec3 x=mix(o,vec3(b),.45)*mix(vec3(.34,.37,.44),vec3(.050,.056,.070),ins);x=mix(x,fg.rgb,fg.a);gl_FragColor=vec4(mix(o,x,(1.-s)*k.x),1.);}`, { t: { value: null }, d: { value: null }, m: { value: null }, g: { value: null }, inv: { value: new THREE.Matrix4() }, h: { value: null }, c: { value: null }, up: { value: new THREE.Vector3() }, k: { value: new THREE.Vector3() }, la: { value: null }, den: DEN.den, denR: DEN.denR, denQ: DEN.denQ, fg: { value: new THREE.Vector4() } });
    this.blur = mat('varying vec2 u;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.2;float w[4];w[0]=.16;w[1]=.12;w[2]=.08;w[3]=.04;for(int i=0;i<4;i++){c+=(texture2D(t,u+d*(float(i)*1.6+1.)).rgb+texture2D(t,u-d*(float(i)*1.6+1.)).rgb)*w[i];}gl_FragColor=vec4(c,1.);}', { t: { value: null }, d: { value: new THREE.Vector2() } });
    this.comp = mat(`varying vec2 u;uniform sampler2D t,b,o,vl,hd,cl;uniform vec2 res,scr,av;uniform float expo,ps2,fade,ok,hk,ck;${FINE}
      float mk(vec2 p){return texture2D(o,p/res).r;}
      float bay(vec2 p){ivec2 i=ivec2(mod(p,4.));int k=i.x+i.y*4;float m[16];m[0]=0.;m[1]=8.;m[2]=2.;m[3]=10.;m[4]=12.;m[5]=4.;m[6]=14.;m[7]=6.;m[8]=3.;m[9]=11.;m[10]=1.;m[11]=9.;m[12]=15.;m[13]=7.;m[14]=13.;m[15]=5.;for(int j=0;j<16;j++)if(j==k)return m[j]/16.;return 0.;}
      void main(){ vec2 p=u*res,s=scr/res; vec2 f=floor(p-.5)+.5,q=p-f; q=clamp((q-.5)*max(s,vec2(1.))*.7+.5,0.,1.);
        vec3 c=texture2D(t,(f+q)/res).rgb;if(bad(c)){c=vec3(0.);float n=0.;for(int i=0;i<8;i++){float a=float(i)*.7853982;vec3 e=texture2D(t,(f+vec2(cos(a),sin(a))*2.)/res).rgb;if(!bad(e)){c+=e;n+=1.;}}c/=max(n,1.);}if(ck>0.){vec4 g=texture2D(cl,(f+q)/res);c=mix(c,g.rgb/(1.+.5*g.rgb),g.a);}{vec3 g=fine(texture2D(b,u).rgb)*.4;float m=max(g.r,max(g.g,g.b));c+=g/(1.+1.8*max(0.,m-.3));} if(av.x>0.){vec3 a=vec3(0.);for(int i=0;i<4;i++)a+=texture2D(vl,u+av*(vec2(float(i&1),float(i>>1))-.5)*1.6).rgb;c+=fine(a)*.25;} c*=expo;
        c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=clamp(c,0.,1.);
        float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,.94); c=mix(c*vec3(.93,1.02,1.03),c*vec3(1.05,1.0,.93),smoothstep(.0,.55,l));
        // people behind something: a flat shape with a brighter edge
        if(hk>0.){vec2 g=floor(p)+.5;vec4 h=texture2D(hd,g/res);if(h.a>.5){float R=max(1.,res.y/540.),n=1.;for(int i=0;i<4;i++){vec2 d=vec2(float(i==0)-float(i==1),float(i==2)-float(i==3));n=min(n,texture2D(hd,(g+d*R)/res).a);}c=mix(c,h.rgb*mix(.42,.95,1.-n),mix(.72,.92,1.-n));}}
        // the thing under the cursor: a lit edge, a little light around it, and a little on it
        if(ok>0.){vec2 g=floor(p)+.5;float R=max(1.,res.y/540.),m=mk(g),e=0.,h=0.;for(int i=0;i<8;i++){float a=float(i)*.7853982;vec2 d=vec2(cos(a),sin(a));e=max(e,mk(g+d*R*1.45));h+=mk(g+d*R*3.2)+mk(g+d.yx*R*5.4)*.6;}e=max(0.,e-m);h=min(1.,h/9.)*(1.-m);float br=smoothstep(.22,.62,l);c=mix(c,mix(vec3(1.,.46,.06),vec3(.95,.27,.01),br),h*(.62+.2*br)*ok);c=mix(c,mix(vec3(1.,.74,.34),vec3(.92,.24,.0),br),e*ok);c+=vec3(1.,.50,.12)*(.035+.20*l)*m*ok;}
        c=pow(c,vec3(1./2.2)); vec2 v=u-.5; c*=1.-dot(v,v)*.42;
        if(ps2>.5){vec3 lv=vec3(47.,47.,47.);c=floor(c*lv+bay(floor(p)))/lv;}
        gl_FragColor=vec4(c*fade,1.);}`, { t: { value: null }, b: { value: null }, res: { value: new THREE.Vector2() }, scr: { value: new THREE.Vector2() }, expo: { value: 1.15 }, ps2: { value: 1 }, fade: { value: 1 }, o: { value: null }, ok: { value: 0 }, hd: { value: null }, hk: { value: 0 }, cl: { value: null }, ck: { value: 0 }, vl: { value: null }, av: { value: new THREE.Vector2() } });
  }
  size(w, h, dpr) {
    const H = this.lines ? Math.min(this.lines, h * dpr) : h * dpr, W = Math.round(w / h * H); this.r.setSize(Math.round(w * dpr), Math.round(h * dpr), false);
    this.rt.setSize(W, H | 0); this.seen.setSize(W, H | 0); this.mark.setSize(W, H | 0); this.hid.setSize(W, H | 0); this.clear.setSize(W, H | 0); this.b1.setSize(W >> 2, H >> 2); this.b2.setSize(W >> 2, H >> 2); this.comp.uniforms.res.value.set(W, H | 0); this.comp.uniforms.scr.value.set(w * dpr, h * dpr); this.comp.uniforms.ps2.value = this.lines ? 1 : 0;
  }
  pass(m, rt) { quad.material = m; this.r.setRenderTarget(rt); this.r.render(sc, cam); }
  // buildings that have turned clear, in a picture of their own that goes over the finished one
  glass(scene, camera, rt) { const { r } = this, bg = scene.background, au = r.autoClear, sh = r.shadowMap.autoUpdate, mw = scene.matrixWorldAutoUpdate, was = camera.layers.mask; scene.traverse(o => { if (o.isLight) o.layers.enable(GLASS); }); scene.background = null; DEEP.value = rt.depthTexture; const al = r.getClearAlpha(), col = r.getClearColor(new THREE.Color()); r.setRenderTarget(this.clear); r.setClearColor(0, 0); r.clear(); r.setClearColor(col, al); r.autoClear = r.shadowMap.autoUpdate = scene.matrixWorldAutoUpdate = false; camera.layers.set(GLASS); r.render(scene, camera); camera.layers.mask = was; scene.background = bg; r.autoClear = au; r.shadowMap.autoUpdate = sh; scene.matrixWorldAutoUpdate = mw; }
  // sight: when given and awake, what lies out of his sight goes dark
  // reach: the things to light up (reach.js)
  // shapes: people behind things (veil.js)
  render(scene, camera, sight, reach, shapes, clear) {
    if (this.lost) return;
    const { r, b1, b2, blur } = this; let { rt } = this; const dim = sight?.on > 0; if (dim) sight.draw(r, camera); r.setRenderTarget(rt); r.render(scene, camera); this.comp.uniforms.hk.value = shapes?.draw(r, rt, this.hid, camera) ? 1 : 0; this.comp.uniforms.hd.value = this.hid.texture; const ok = this.comp.uniforms.ok.value = reach ? reach.lit(rt) : 0; if (ok) { const al = r.getClearAlpha(), was = r.getClearColor(new THREE.Color()); r.setRenderTarget(this.mark); r.setClearColor(0, 1); r.clear(); r.render(reach.scene, camera); r.setClearColor(was, al); this.comp.uniforms.o.value = this.mark.texture; }
    if (clear) { this.glass(scene, camera, rt); this.comp.uniforms.cl.value = this.clear.texture; } this.comp.uniforms.ck.value = clear ? 1 : 0;
    if (dim) { const U = this.veil.uniforms; U.t.value = rt.texture; U.d.value = rt.depthTexture; U.m.value = sight.rt.texture; U.g.value = sight.lie; U.inv.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); U.h.value = sight.u.h.value; U.c.value = sight.u.c.value; U.la.value = sight.lieAt; camera.getWorldDirection(U.up.value).negate(); U.k.value.set(sight.on, sight.inn, 0); this.air?.veil(U); this.pass(this.veil, this.seen); rt = this.seen; }
    { const v = this.air?.draw(r, this.rt, camera), U = this.comp.uniforms; U.vl.value = v; if (v) U.av.value.set(1 / this.air.rt.width, 1 / this.air.rt.height); else U.av.value.set(0, 0); }
    this.bright.uniforms.t.value = rt.texture; this.bright.uniforms.px.value.set(1 / rt.width, 1 / rt.height); this.pass(this.bright, b1);
    for (let i = 0; i < 2; i++) { blur.uniforms.t.value = b1.texture; blur.uniforms.d.value.set((1 + i) / b1.width, 0); this.pass(blur, b2); blur.uniforms.t.value = b2.texture; blur.uniforms.d.value.set(0, (1 + i) / b1.height); this.pass(blur, b1); }
    this.comp.uniforms.t.value = rt.texture; this.comp.uniforms.b.value = b1.texture; this.pass(this.comp, null);
  }
}
