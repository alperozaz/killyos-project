// The PlayStation had no sub-pixel vertices: corners snap to a coarse grid and shimmer.
import * as THREE from 'three';
export const SNAP = { value: new THREE.Vector2(0, 0) };
export function snapVertex(s) { s.uniforms.snapG = SNAP; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 snapG;').replace('#include <project_vertex>', '#include <project_vertex>\nif(snapG.x>0.&&gl_Position.w>.25){gl_Position.xy=(floor(gl_Position.xy/gl_Position.w*snapG+.5)/snapG)*gl_Position.w;}'); }
