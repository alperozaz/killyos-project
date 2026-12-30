// The wind as trees, bushes and grass feel it. One vector for all of them, so a whole park moves without any work for each tree.
import * as THREE from 'three';
// x, y: which way it blows, and how far it bends the top of a tree, in metres. z: how hard the leaves shake. w: a clock that runs faster in a gale
export const WIND = { value: new THREE.Vector4(0, 0, 0, 0) };
// v: metres a second, a: the way it blows
export function breeze(dt, v, a) { const W = WIND.value, k = Math.min(.42, .02 + v * v * .0026); W.x = Math.sin(a) * k; W.y = Math.cos(a) * k; W.z = Math.min(1, v / 11); W.w = (W.w + dt * (.7 + v * .09)) % 4000; }
// high: how tall the thing is, from: where on it the bending begins, k: how easily it bends, leaf: which part of it flutters
const bend = (high, from, k, leaf) => `{mat4 I=instanceMatrix;vec2 o=(modelMatrix*vec4(I[3].xyz,1.)).xz;float s2=dot(I[0].xyz,I[0].xyz),h=max(0.,transformed.y-${from})/${high},ph=o.x*.37+o.y*.53,gu=.62+.38*sin(wind.w*.55-dot(o,normalize(wind.xy+1e-4))*.09);vec2 d=wind.xy*${k}*h*h*(gu+.34*sin(wind.w*1.7+ph)*gu)+${leaf}*wind.z*.045*h*vec2(sin(wind.w*6.1+transformed.x*3.+ph),cos(wind.w*5.3+transformed.z*3.+ph));
  transformed+=vec3(d.x*I[0].x+d.y*I[0].z,0.,d.x*I[2].x+d.y*I[2].z)/max(s2,1e-4);}`;
export const TREE = bend('5.2', '.9', '1.', 'step(.5,tn)'), BUSH = bend('.8', '.05', '.45', '1.'), GRASS = bend('.38', '.02', '.42', '1.');
// lets the wind into a material whose things are drawn many at once
export function swaying(m, how = TREE) {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m); m.onBeforeCompile = (s, r) => { was?.call(m, s, r); s.uniforms.wind = WIND; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 wind;').replace('#include <project_vertex>', how + '\n#include <project_vertex>'); };
  const id = how === TREE ? 't' : how === BUSH ? 'b' : 'g', n = was?.toString().length || 0; m.customProgramCacheKey = () => 'sway' + id + n + (key ? key() : ''); return m;
}
