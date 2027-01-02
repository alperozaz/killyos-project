// The hero: turns a look into one skinned low-poly mesh, moves it, holds props.
import * as THREE from 'three';
import { Rig } from './rig.js';
import { Fig, Atlas } from './figure.js';
import { buildHead } from './head.js';
import { buildBody } from './wardrobe.js';
import { tidy } from './look.js';
import { toTex } from './tex.js';
import { snapVertex } from './psx.js';
import { IDX } from './skeleton.js';

function skinMaterial() {
  const m = new THREE.MeshLambertMaterial({}), u = m.userData.u = { fr: { value: new THREE.Vector4() }, fo: { value: new THREE.Vector2() }, shut: { value: 0 }, rim: { value: .30 }, own: { value: 0 }, mud: { value: 0 }, wet: { value: 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); snapVertex(s);
    // own: seen from inside his own head. The neck folds down into the neckline and collars lie flat, so nothing stands between his eyes and his chest
    const H = IDX.head.toFixed(1), N = IDX.neck.toFixed(1); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float own;varying vec3 vO;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;')
      .replace('#include <skinbase_vertex>', `#include <skinbase_vertex>\nfloat hd=0.;if(own>.5){mat4 nk=getBoneMatrix(${N});${['x', 'y', 'z', 'w'].map(c => `if(abs(skinIndex.${c}-${H})<.5){hd+=skinWeight.${c};boneMat${c.toUpperCase()}=nk;}`).join('')}}`)
      .replace('#include <skinning_vertex>', 'if(own>.5&&position.y>1.54){transformed.xz=mix(transformed.xz,vec2(0.,-.02),hd);transformed.y=1.54+min(.012,(position.y-1.54)*.2);}\n#include <skinning_vertex>');
    // blinking swaps in a second painted face
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 fr;uniform vec2 fo;uniform float shut,rim,mud,wet;varying vec3 vO;float hm(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}float nm(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hm(i),hm(i+vec2(1.,0.)),f.x),mix(hm(i+vec2(0.,1.)),hm(i+1.),f.x),f.y);}')
      .replace('#include <map_fragment>', 'vec2 q=vMapUv;if(shut>.5&&q.x>fr.x&&q.y>fr.y&&q.x<fr.x+fr.z&&q.y<fr.y+fr.w)q+=fo;vec4 tc=texture2D(map,q);if(tc.a<.5)discard;diffuseColor*=vec4(tc.rgb,1.);\n// soaked clothes are darker; his face and hair hardly\nif(wet>.02)diffuseColor.rgb*=1.-min(1.,wet*1.3)*.58*(1.-smoothstep(1.42,1.56,vO.y))*(.8+.4*nm(vO.xy*13.+vO.z*9.));\n// mud, from the boots upwards\nif(mud>.01){float n=nm(vO.xy*9.+vO.z*7.)*.6+nm(vO.xy*31.+vO.z*23.)*.4,h=smoothstep(.12+1.9*mud,.0+.7*mud,vO.y),k=smoothstep(0.,.14,n-(1.-mud*.25-.85*h*min(1.,mud*1.6+.2)));diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.050,.031,.018),vec3(.125,.084,.051),nm(vO.xy*17.+vO.z*13.)),k*.94);}')
      .replace('#include <opaque_fragment>', 'float f0=pow(1.-saturate(dot(normalize(vNormal),normalize(vViewPosition))),3.);outgoingLight+=(diffuseColor.rgb+.03)*f0*rim;\n#include <opaque_fragment>');
  }; return m;
}
export class Hero {
  constructor(look) {
    this.group = new THREE.Group(); this.rig = new Rig(); this.group.add(this.rig.root); this.mat = skinMaterial();
    this.body = this.skin(); this.foot = this.skin(); this.road = this.skin(); this.riding = false;
    this.blinkT = 2; this.held = { R: null, L: null }; this.tail = 0; this.tv = 0; this.lp = new THREE.Vector3(); this.wear(look);
  }
  skin() { const s = new THREE.SkinnedMesh(new THREE.BufferGeometry(), this.mat); s.bind(this.rig.skeleton, new THREE.Matrix4()); s.castShadow = s.receiveShadow = true; s.frustumCulled = false; this.group.add(s); return s; }
  // rebuild him from a look; takes a few milliseconds, so menus can call it freely
  wear(look) {
    const l = this.look = tidy(look); this.rig.shoulders(l.body === 'f' ? .024 : 0); const A = new Atlas(1024), sh = {}, mk = f => { const F = new Fig(); f(F); return F.geometry(); };
    const g = [mk(F => buildBody(F, A, l)), mk(F => buildHead(F, A, l, false, sh)), mk(F => buildHead(F, A, l, true, sh))];[this.body, this.foot, this.road].forEach((m, i) => { m.geometry.dispose(); m.geometry = g[i]; });
    this.mat.map?.dispose(); const t = this.mat.map = toTex(A.c, { repeat: false, nearest: true }); t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 2; this.mat.needsUpdate = true;
    const u = this.mat.userData.u, r = sh.face.rect, q = sh.shut.rect; u.fr.value.set(...r); u.fo.value.set(q[0] - r[0], q[1] - r[1]); this.tris = g.map(x => x.attributes.position.count / 3); this.setRiding(this.riding);
  }
  // seen from inside his own head: the head leaves the picture but still throws its shadow
  faceless(on) { this.ghost ??= new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); this.foot.material = this.road.material = on ? this.ghost : this.mat; this.mat.userData.u.own.value = +!!on; }
  // looking down at himself he leans back and his hips and boots come forward, so that chest, belt and legs come into view.
  // Only his own picture: friends get the pose as it was. b: what is added to which part of the pose
  arch(p, b) { const q = Object.assign(this.mine ??= {}, p); for (const k in b) q[k] += b[k]; return q; }
  setRiding(on) { this.riding = on; this.foot.visible = !on; this.road.visible = on; }
  hold(side, obj) { if (this.held[side] === obj) return; if (this.held[side]) this.rig.sock[side].remove(this.held[side]); this.held[side] = obj; if (obj) this.rig.sock[side].add(obj); }
  update(dt, pose, asleep) {
    this.pose = pose; this.asleep = !!asleep;
    // coat tails swing on a spring driven by how fast he is moving
    if (dt > 0) { const p = this.group.position, v = Math.min(12, Math.hypot(p.x - this.lp.x, p.z - this.lp.z) / dt); this.lp.copy(p); const want = Math.min(.9, v * .085), h = Math.min(dt, .033); this.tv += ((want - this.tail) * 70 - this.tv * 9) * h; this.tail += this.tv * h; this.rig.wind = this.tail; }
    this.rig.solve(this.bow ? this.arch(pose, this.bow) : pose); this.blinkT -= dt; if (this.blinkT < -.12) this.blinkT = 1.8 + Math.random() * 3.4; this.mat.userData.u.shut.value = +(asleep || this.blinkT < 0);
  }
}
