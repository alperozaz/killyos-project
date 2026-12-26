// The base as it stands: every built piece, its health, its mesh and its place in the way.
import * as THREE from 'three';
import { BUILD, widthOf, levelOf } from './build.js';
import { buildMats, stage, partsOf, crops } from './pieces.js';
import { G } from './world.js';
import { LOT } from './city.js';
const { PI, sin, cos, abs, min, max, floor, hypot, round } = Math, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const turnXZ = (x, z, r) => r === 0 ? [x, z] : r === 1 ? [z, -x] : r === 2 ? [-x, -z] : [-z, x];
const B4 = { wall: 1, gate: 1, mesh: 1, low: 1 };
// q: how good the hands were that built it
export const maxHp = s => levelOf(s).hp * (1 + (s.q || 0));
export class Base {
  constructor(world) {
    this.world = world; this.mats = buildMats(world.see, world.mats.corr.map); this.list = []; this.ver = 0; this.root = new THREE.Group(); world.scene.add(this.root);
    this.ghostG = new THREE.Group(); this.ghostG.visible = false; world.scene.add(this.ghostG); this.glow = [0, 1].map(() => { const l = new THREE.PointLight(0xffd9a8, 0, 11, 1.4); world.scene.add(l); return l; });
    this.shutter = { t: 'shutter', fixed: 1, x: (G.door[0] + G.door[1]) / 2, z: G.z1 + .02, r: 0, hp: 600, open: 1, y: 1, name: 'Roller shutter' }; this.wins = [['winL', G.x0 - .1, -.8, 3], ['winR', G.x1 + .1, -1.1, 1]].map(([id, x, z, r]) => ({ t: 'window', id, fixed: 1, x, z, r, hp: 0, name: 'Boarded window' }));
    const [d0, d1] = G.door, sm = this.shutM = new THREE.Group(), k = stageMesh([['corr', shutterGeo(d1 - d0)]], this.mats); k.forEach(m => sm.add(m)); const bar = new THREE.Mesh(new THREE.BoxGeometry(d1 - d0, .07, .07), this.mats.yellow); bar.position.y = -1; bar.name = 'bar'; sm.add(bar); bar.castShadow = true; sm.position.set(this.shutter.x, 2.32, this.shutter.z - .06); world.scene.add(sm);
  }
  // ---------- set-up ----------
  load(list, shut) { for (const s of this.list) this.root.remove(s.g); this.list = []; for (const d of list) this.add(d, 1); Object.assign(this.shutter, { hp: 600, open: 1, ...shut }); this.shutter.y = this.shutter.open; this.rebuild(); }
  save() { return this.list.map(({ t, x, z, r, w, lv, hp, p, up, o, age, wet, fuel, lit, v, paid }) => { const d = { t, x, z, r, lv, hp: Math.ceil(hp) }; for (const [k, q] of Object.entries({ w, p, up, o, age, wet, fuel, lit, v, paid })) if (q !== undefined && q !== 0) d[k] = typeof q === 'number' ? +q.toFixed(3) : q; return d; }); }
  add(d, quiet) { const s = { lv: 1, r: 0, v: abs(round(d.x * 3 + d.z * 7)) % 3, ...d }; s.hp ??= maxHp(s); s.g = new THREE.Group(); s.g.position.set(s.x, 0, s.z); s.g.rotation.y = s.r * PI / 2; if (s.w) s.g.scale.x = s.w; s.leaf = 0; this.root.add(s.g); this.list.push(s); this.refresh(s); if (!quiet) this.rebuild(); return s; }
  remove(s) { const i = this.list.indexOf(s); if (i < 0) return; this.list.splice(i, 1); this.root.remove(s.g); s.gone = 1; this.rebuild(); }
  // ---------- looks ----------
  shown(s) { const [n, n1] = partsOf(s.t, s.up !== undefined ? s.lv + 1 : s.lv, s.v); if (s.p !== undefined) return floor(s.p * n + .001); if (s.up !== undefined) return n1 + floor(s.up * (n - n1) + .001); return max(1, n - floor((1 - s.hp / maxHp(s)) * (n - .5))); }
  refresh(s) {
    if (s.fixed) return;
    const lv = s.up !== undefined ? s.lv + 1 : s.lv; let k, sig; if (s.t === 'gate') { const L = { ...s, t: 'leaf' }, [n, n1] = partsOf('leaf', lv, s.v); k = s.p !== undefined ? floor(s.p * n + .001) : s.up !== undefined ? n1 + floor(s.up * (n - n1) + .001) : max(1, n - floor((1 - s.hp / maxHp(s)) * (n - .5))); } else k = this.shown(s); sig = lv + '|' + k + (s.p !== undefined ? 'p' : ''); if (s.sig === sig) return; s.sig = sig; s.g.clear(); s.leafG = null;
    if (s.t === 'gate') { stageMesh(stage('gate', 1, 1, s.v), this.mats).forEach(m => s.g.add(m)); s.leafG = new THREE.Group(); s.leafG.position.set(-.87, 0, 0); if (k) stageMesh(stage('leaf', lv, k, s.v), this.mats).forEach(m => s.leafG.add(m)); s.leafG.rotation.y = s.leaf; s.g.add(s.leafG); }
    else if (k) stageMesh(stage(s.t, lv, k, s.v), this.mats).forEach(m => s.g.add(m));
    if (s.p !== undefined) this.outline(s.t, s.v).forEach(g => { const m = new THREE.Mesh(g[0], this.mats.plan); if (g[1]) m.position.x = g[1]; m.renderOrder = 3; s.g.add(m); });
    s.lamps = s.g.children.filter(m => m.material === this.mats.bulb || m.material === this.mats.ember); s.on = undefined; if (s.t === 'bed') { s.crop = new THREE.Mesh(undefined, this.mats.leaf); s.crop.visible = false; s.crop.castShadow = true; s.g.add(s.crop); s.stageN = -1; }
  }
  outline(t, v = 0) { const o = stage(t, 1, partsOf(t, 1, v)[0], v).map(([, g]) => [g, 0]); if (t === 'gate') o.push(...stage('leaf', 1, partsOf('leaf', 1, v)[0], v).map(([, g]) => [g, -.87])); return o; }
  ghost(t, x, z, r, ok) {
    const G = this.ghostG; G.visible = !!t; if (!t) return; if (G.userData.t !== t) { G.userData.t = t; G.clear(); for (const [g, dx] of this.outline(t)) { const m = new THREE.Mesh(g); m.position.x = dx; m.renderOrder = 4; G.add(m); } } G.position.set(x, .01, z); G.rotation.y = r * PI / 2; for (const m of G.children) m.material = ok ? this.mats.ghost : this.mats.bad;
  }
  // a pale copy laid over a piece that is about to be worked on
  mark(s, bad) { if (this.marked && this.marked !== s && this.marked.hl) { this.marked.g.remove(this.marked.hl); this.marked.hl = null; } this.marked = s; if (!s || s.fixed || s.gone) return; if (s.hl) s.g.remove(s.hl); s.hl = new THREE.Group(); for (const m of s.g.children) if (m.isMesh && m !== s.crop && m.material !== this.mats.plan) { const c = new THREE.Mesh(m.geometry, bad ? this.mats.bad : this.mats.ghost); c.scale.setScalar(1.012); s.hl.add(c); } if (s.leafG) { const l = s.leafG.clone(); l.traverse(m => { if (m.isMesh) m.material = bad ? this.mats.bad : this.mats.ghost; }); s.hl.add(l); } s.g.add(s.hl); }
  // ---------- space ----------
  box(s, pad = 0) { if (s.t === 'door') return [s.x - .25, s.z - .25, s.x + .25, s.z + .25]; const B = BUILD[s.t], hw = (s.t === 'shutter' ? (G.door[1] - G.door[0]) / 2 : s.t === 'window' ? .65 : widthOf(s.t) * (s.w || 1) / 2) + pad, hd = (s.fixed ? .11 : B.d / 2) + pad; return s.r % 2 ? [s.x - hd, s.z - hw, s.x + hd, s.z + hw] : [s.x - hw, s.z - hd, s.x + hw, s.z + hd]; }
  solid(s) { return s.t === 'door' ? !!s.rooms.solid(s) : s.t === 'shutter' ? !s.open && s.hp > 0 : s.t === 'window' ? true : s.p === undefined && BUILD[s.t].block === 'solid' && !s.o; }
  rebuild() {
    const D = []; for (const s of this.list) { if (s.p !== undefined && s.p < .3) continue; const B = BUILD[s.t]; if (B.block === 'none') continue; if (s.o) { for (const e of [-.94, .94]) { const [a, b] = turnXZ(e, 0, s.r); D.push([s.x + a - .07, s.z + b - .07, s.x + a + .07, s.z + b + .07]); } const [a, b] = turnXZ(-.87, 0, s.r), [c, d] = turnXZ(-.87, 1.70 * s.o, s.r); D.push([min(s.x + a, s.x + c) - .05, min(s.z + b, s.z + d) - .05, max(s.x + a, s.x + c) + .05, max(s.z + b, s.z + d) + .05]); } else D.push(Object.assign(this.box(s), { s })); }
    if (this.solid(this.shutter)) D.push(Object.assign(this.box(this.shutter), { s: this.shutter })); this.world.dyn = D; this.ver++;
  }
  ends(s) { const h = widthOf(s.t) * (s.w || 1) / 2; return [-h, h].map(e => { const [a, b] = turnXZ(e, 0, s.r); return [s.x + a, s.z + b]; }); }
  // pull a new wall onto the end of whatever it nearly touches, otherwise onto the grid
  snap(t, x, z, r) {
    const me = { t, x, z, r }; let best = .62, sx = 0, sz = 0, hit = 0; if (B4[t]) { const posts = [[-4.7, 3.7], [4.7, 3.7], [-4.7, -3.7], [4.7, -3.7]]; for (const s of this.list) if (B4[s.t]) posts.push(...this.ends(s)); for (const e of this.ends(me)) for (const q of posts) { const d = hypot(q[0] - e[0], q[1] - e[1]); if (d < best) { best = d; sx = q[0] - e[0]; sz = q[1] - e[1]; hit = 1; } } }
    if (hit) return [+(x + sx).toFixed(3), +(z + sz).toFixed(3)]; const q = [round(x * 2) / 2, round(z * 2) / 2], k = r % 2 ? 0 : 1; if (B4[t]) { const line = this.list.filter(s => B4[s.t] && s.r % 2 === r % 2 && abs((k ? s.z - z : s.x - x)) < .45 && abs(k ? s.x - x : s.z - z) < 9)[0]; if (line) q[k] = k ? line.z : line.x; } return q;
  }
  // why a piece cannot go here, or null
  blocked(t, x, z, r, extra = []) {
    const B = BUILD[t], b = this.box({ t, x, z, r }, -.09); if (b[0] < LOT[0] - .5 || b[2] > LOT[2] + .5 || b[1] < LOT[1] - .5 || b[3] > LOT[3] + .4) return x < -15 || x > 16 || z < -13 || z > 21 ? 'Too far from the garage' : 'Outside the yard'; const over = q => q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1]; if (b[0] < G.x1 && b[2] > G.x0 && b[1] < G.z1 && b[3] > G.z0 && !B.flat) return 'Not inside the garage';
    for (const q of this.world.boxes) if (over(q)) return 'Something is in the way'; for (const [cx, cz, cr] of [...this.world.circles, ...extra]) { const dx = cx - min(max(cx, b[0]), b[2]), dz = cz - min(max(cz, b[1]), b[3]); if (dx * dx + dz * dz < cr * cr) return 'Something is in the way'; }
    if (b[0] < G.door[1] && b[2] > G.door[0] && b[1] < G.z1 + 1.1 && b[3] > G.z1 && B.block === 'solid') return 'That would block the garage door'; for (const s of this.list) { if (BUILD[s.t].flat !== B.flat) continue; const c = this.box(s, -.09); if (B.d < .4 && BUILD[s.t].d < .4 && s.r % 2 !== r % 2) { const [mx, mz] = [abs(s.x - x), abs(s.z - z)]; if (max(mx, mz) > .8) continue; } if (over(c)) return 'Something is already built there'; } return null;
  }
  // the piece under a ray from the camera
  ray(o, d, all) { let best = 1e9, hit = null; for (const s of all ? [...this.list, this.shutter] : this.list) { const [x0, z0, x1, z1] = this.box(s, .06); let a = 0, b = 1e9; for (const [p, q, lo, hi] of [[o.x, d.x, x0, x1], [o.y, d.y, 0, BUILD[s.t].h], [o.z, d.z, z0, z1]]) { if (abs(q) < 1e-6) { if (p < lo || p > hi) b = -1; continue; } const m = (lo - p) / q, n = (hi - p) / q; a = max(a, min(m, n)); b = min(b, max(m, n)); } if (a <= b && a < best) { best = a; hit = s; } } return hit; }
  near(x, z, R, f = () => 1) { let best = R, hit = null; for (const s of this.list) { if (!f(s)) continue; const [a, b, c, e] = this.box(s), d = hypot(x - min(max(x, a), c), z - min(max(z, b), e)); if (d < best) { best = d; hit = s; } } return hit; }
  // a spot to stand while working on a piece, on the side the hero is already on
  standBy(s, p, gap = .62) { const [a, b, c, e] = this.box(s), long = c - a >= e - b, B = BUILD[s.t]; if (B?.flat) return [s.x + (p.x > s.x ? 1.25 : -1.25), min(max(p.z, b), e), p.x > s.x ? -PI / 2 : PI / 2]; if (long) { const z = p.z >= s.z ? e + gap - .1 : b - gap + .1; return [min(max(p.x, a + .35), c - .35), z, p.z >= s.z ? PI : 0]; } const x = p.x >= s.x ? c + gap - .1 : a - gap + .1; return [x, min(max(p.z, b + .35), e - .35), p.x >= s.x ? -PI / 2 : PI / 2]; }
  // ---------- wear ----------
  // returns true when it gives way
  hurt(s, d, boards) { if (s.t === 'door') return s.rooms.hit(s, d); s.shake = .30; if (s.t === 'window') { s.hp -= d; if (s.hp <= 0) { s.hp = 70; boards[s.id]--; return true; } return false; } s.hp -= d; if (s.t === 'shutter') { if (s.hp <= 0) { s.hp = 0; s.open = 1; this.rebuild(); return true; } return false; } if (s.hp <= 0) { this.remove(s); return true; } this.refresh(s); return false; }
  toggle(s, side = 1) { if (s.t === 'shutter') s.open = s.open ? 0 : 1; else s.o = s.o ? 0 : side; this.rebuild(); }
  sideOf(s, p) { const [a, b] = turnXZ(0, 1, s.r); return (p.x - s.x) * a + (p.z - s.z) * b > 0 ? -1 : 1; }
  // ---------- every frame ----------
  update(dt, t, hero, power, frontShown) {
    const S = this.shutter, g = this.shutM; S.y = damp(S.y, S.open ? 1 : 0, 3.2, dt); S.shake = max(0, (S.shake || 0) - dt); const h = 2.26 * (1 - S.y) + .02; g.visible = S.y < .985; g.children[0].scale.y = h; g.getObjectByName('bar').position.y = -h; if (!frontShown) { g.children[0].scale.y = min(h, .2); g.position.y = min(h, .2) + .02; g.getObjectByName('bar').position.y = -min(h, .2); } else g.position.y = 2.32; g.position.z = S.z - .06 + sin(S.shake * 70) * S.shake * .10;
    const lit = []; for (const s of this.list) {
      if (s.shake > 0) { s.shake = max(0, s.shake - dt); s.g.rotation.x = 0; const a = sin(s.shake * 62) * s.shake * .10; s.g.rotation.set(s.r % 2 ? 0 : a, s.r * PI / 2, s.r % 2 ? a : 0, 'YXZ'); if (!s.shake) s.g.rotation.set(0, s.r * PI / 2, 0); }
      if (s.leafG) { const w = s.o ? -s.o * 1.52 : 0; if (abs(s.leaf - w) > .002) { s.leaf = damp(s.leaf, w, 6, dt); s.leafG.rotation.y = s.leaf; } }
      if (s.t === 'lamp' || s.t === 'fire') { const on = s.p === undefined && (s.t === 'lamp' ? power : s.fuel > 0); if (s.on !== on) { s.on = on; for (const m of s.lamps || []) m.material = s.t === 'lamp' ? (on ? this.mats.bulbOn : this.mats.bulb) : on ? this.mats.emberOn : this.mats.ember; } if (on) lit.push([hypot(s.x - hero.x, s.z - hero.z), s]); }
      if (s.t === 'bed' && s.crop) { const n = s.age === undefined ? 0 : s.age >= 72 ? 3 : s.age > 30 ? 2 : s.age > 6 ? 1 : 0; if (n !== s.stageN) { s.stageN = n; s.crop.visible = !!n; if (n) s.crop.geometry = crops[n]; } }
    }
    lit.sort((a, b) => a[0] - b[0]); this.fires = lit.filter(q => q[1].t === 'fire' && q[0] < 14).map(q => q[1]); this.glow.forEach((l, i) => { const s = lit[i]?.[1]; if (!s) { l.intensity = damp(l.intensity, 0, 8, dt); return; } const f = s.t === 'fire', [a, b] = turnXZ(0, f ? 0 : .5, s.r); l.position.set(s.x + a, f ? 1.35 : 2.5, s.z + b); l.color.setHex(f ? 0xff8a3a : 0xffe6bd); l.distance = f ? 9 : 13; l.intensity = f ? 17 + 4 * sin(t * 11) * sin(t * 7.3) : 34; });
  }
}
function stageMesh(st, mats) { return st.map(([m, g]) => { const o = new THREE.Mesh(g, mats[m]); o.castShadow = m !== 'mesh' && m !== 'bulb' && m !== 'ember'; o.receiveShadow = true; return o; }); }
function shutterGeo(w) { const g = new THREE.BoxGeometry(w, 1, .035), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2.2, u.getY(i) * 2.6); return g.translate(0, -.5, 0); }
