// Things too big for a pocket: jerrycans, water cans, crates, tyres, and weapons left lying about.
// Each stands somewhere real and stays there. Lifting, carrying, pouring, tying onto a motorcycle, and being kicked over.
import * as THREE from 'three';
import { rod, rbox, box, pipe } from './geo.js';
import { M, mk } from './props.js';
import { LUGS, WEAPONS, SLOTS, called } from './sim.js';
import { LIFT, REACH, POUR, clamp, lerp } from './anims.js';
import { keyOf } from './reach.js';
import { part, state, partKg } from './spares.js';
import { PIECESHAPE, roll as bedroll } from './joinery.js';
import { MADE } from './armoury.js';
import { wheelOf } from './coachwork.js';
import { loose } from './bodykit.js';
import { CARGO, ROLLS, kitOf, goesOn } from './tuning.js';
import { build, isRoll, specOf } from './cycles.js';
const { sin, cos, abs, min, max, hypot, atan2, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), TANK = 11, GEN = 10, BARREL = 60;
// standing on the floor with the origin underneath, the long side and the spout along +Z
const SHAPE = {
  jerry: k => {
    k.add('can', rbox(.158, .335, .305, .028, 0, .180, 0), rbox(.150, .30, .322, .024, 0, .180, 0)); for (const s of [1, -1]) k.add('can', box(.008, .33, .026, s * .080, .180, 0, .72), box(.008, .33, .026, s * .080, .180, 0, -.72), rbox(.010, .29, .022, .004, s * .079, .180, .118), rbox(.010, .29, .022, .004, s * .079, .180, -.118));
    for (const x of [-.042, 0, .042]) k.add('dark', rod([x, .345, -.108], [x, .428, -.082], .009), rod([x, .345, .070], [x, .428, .050], .009), rod([x, .432, -.088], [x, .432, .056], .0105));
    k.add('dark', rod([0, .330, .112], [0, .372, .158], .030, .027, 10), rod([0, .372, .158], [0, .392, .180], .034, .034, 10), box(.012, .006, .05, 0, .372, .120, -.7), box(.162, .014, .31, 0, .010, 0)); k.add('white', box(.0835 * 2, .052, .10, 0, .182, 0));
  },
  water: k => {
    k.add('jug', rbox(.155, .30, .262, .040, 0, .158, 0), rbox(.128, .05, .200, .020, 0, .318, -.012)); for (const y of [.085, .158, .231]) k.add('jug', rbox(.162, .014, .268, .006, 0, y, 0)); k.add('white', rod([0, .318, .096], [0, .352, .116], .030, .028, 10), box(.004, .10, .13, .0795, .162, 0), box(.004, .10, .13, -.0795, .162, 0));
    k.add('jug', pipe([[0, .325, -.098], [0, .392, -.090], [0, .402, -.040], [0, .398, .024], [0, .335, .044]], .0145, 14, 6));
  },
  pail: k => {
    const t = p => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(Math.max(q[0], .0001), q[1])), 18); k.add('blue', t([[0, .004], [.098, 0], [.103, .006], [.128, .232], [.134, .238], [.134, .246], [.126, .246], [.100, .012], [0, .012]])); k.add('steel', pipe([[-.130, .226, 0], [-.128, .300, 0], [-.090, .378, 0], [0, .402, 0], [.090, .378, 0], [.128, .300, 0], [.130, .226, 0]], .0042, 26, 5)); k.add('white', rod([-.045, .4015, 0], [.045, .4015, 0], .011, .011, 8));
  },
  crate: k => {
    const W = .46, D = .38, H = .32; for (const x of [1, -1]) for (const z of [1, -1]) k.add('wood', box(.038, H, .038, x * (W / 2 - .032), H / 2, z * (D / 2 - .032))); for (const y of [.055, .160, .265]) for (const s of [1, -1]) k.add('ply', box(W, .088, .014, 0, y, s * (D / 2 - .006)), box(.014, .088, D - .03, s * (W / 2 - .006), y, 0));
    k.add('wood', box(W - .03, .014, D - .03, 0, .02, 0)); for (const s of [1, -1]) k.add('dark', pipe([[s * .232, .262, -.055], [s * .256, .222, -.03], [s * .256, .222, .03], [s * .232, .262, .055]], .008, 8, 5), box(.004, .06, .12, s * .234, .165, 0)); k.add('dark', box(.13, .05, .004, 0, .162, .191), box(.13, .05, .004, 0, .162, -.191));
  },
  tyre: k => { const t = (R, r, y, n = 20) => new THREE.TorusGeometry(R, r, 7, n).rotateX(PI / 2).translate(0, y, 0); k.add('rubber', t(.246, .066, .068)); k.add('dark', t(.198, .026, .040, 16), t(.198, .026, .096, 16)); for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2; k.add('dark', box(.020, .086, .030, cos(a) * .305, .068, sin(a) * .305, 0, -a)); } },
  // a wheel lies on its side, the outer face up
  wheel: k => { const t = (R, r, y, n = 20) => new THREE.TorusGeometry(R, r, 7, n).rotateX(PI / 2).translate(0, y, 0), c = (r, h, y, n = 18) => new THREE.CylinderGeometry(r, r, h, n).translate(0, y, 0); k.add('rubber', t(.232, .072, .10), c(.262, .15, .10, 20)); k.add('steel', c(.196, .155, .10), t(.186, .012, .182, 18)); k.add('dark', c(.150, .012, .176)); k.add('steel', c(.058, .03, .182, 12), ...[0, 1, 2, 3, 4].map(i => box(.052, .016, .11, sin(i * 1.2566) * .105, .183, cos(i * 1.2566) * .105, 0, i * 1.2566))); for (let i = 0; i < 5; i++) k.add('dark', new THREE.CylinderGeometry(.011, .011, .02, 6).translate(sin(i * 1.2566 + .63) * .040, .200, cos(i * 1.2566 + .63) * .040)); for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2; k.add('dark', box(.016, .13, .020, cos(a) * .302, .10, sin(a) * .302, 0, -a)); } },
  mwheel: k => { const t = (R, r, y, n = 24) => new THREE.TorusGeometry(R, r, 7, n).rotateX(PI / 2).translate(0, y, 0); k.add('rubber', t(.278, .046, .06)); k.add('steel', t(.234, .012, .06), new THREE.CylinderGeometry(.034, .034, .11, 12).translate(0, .06, 0), new THREE.CylinderGeometry(.105, .105, .006, 20).translate(0, .092, 0)); for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2, b = a + (i % 2 ? .28 : -.28), h = i % 2 ? .085 : .035; k.add('chrome', rod([cos(b) * .032, h, sin(b) * .032], [cos(a) * .232, .06, sin(a) * .232], .0028, .0028, 4)); } for (let i = 0; i < 26; i++) { const a = i / 26 * PI * 2; k.add('dark', box(.012, .07, .024, cos(a) * .318, .06, sin(a) * .318, 0, -a)); } },
  // a cast one with five spokes, and the two of a quad's axle, one on the other
  mwheelsport: k => { const t = (R, r, y, n = 24) => new THREE.TorusGeometry(R, r, 7, n).rotateX(PI / 2).translate(0, y, 0), c = (r, h, y, n = 18) => new THREE.CylinderGeometry(r, r, h, n).translate(0, y, 0); k.add('rubber', t(.262, .062, .07)); k.add('steel', t(.214, .020, .07), c(.040, .12, .07, 12), ...[0, 1, 2, 3, 4].map(i => box(.030, .034, .17, sin(i * 1.2566) * .122, .07, cos(i * 1.2566) * .122, 0, i * 1.2566))); k.add('dark', t(.125, .010, .125, 18), c(.018, .13, .07, 8)); },
  mwheelquad: k => { const t = (R, r, y, n = 20) => new THREE.TorusGeometry(R, r, 7, n).rotateX(PI / 2).translate(0, y, 0), c = (r, h, y, n = 18) => new THREE.CylinderGeometry(r, r, h, n).translate(0, y, 0); for (const y of [.11, .34]) { k.add('rubber', t(.222, .084, y), c(.255, .17, y, 20)); k.add('steel', c(.150, .176, y), t(.146, .010, y + .088, 18), c(.040, .03, y + .095, 10)); k.add('dark', c(.110, .010, y + .088)); for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; k.add('dark', box(.024, .15, .034, cos(a) * .300, y, sin(a) * .300, 0, -a)); } } },
  batt: k => { k.add('dark', rbox(.17, .15, .255, .012, 0, .078, 0), box(.176, .018, .262, 0, .145, 0)); k.add('blue', box(.174, .07, .20, 0, .072, 0)); k.add('white', box(.177, .03, .13, 0, .078, 0)); k.add('steel', rod([.045, .153, .085], [.045, .178, .085], .010, .009, 8), rod([.045, .153, -.085], [.045, .178, -.085], .010, .009, 8)); k.add('red', rod([.045, .153, .085], [.045, .162, .085], .016, .016, 8)); for (let i = 0; i < 6; i++) k.add('white', rod([-.04, .153, -.09 + i * .036], [-.04, .160, -.09 + i * .036], .009, .009, 7)); k.add('leather', pipe([[0, .15, -.10], [0, .215, -.085], [0, .228, 0], [0, .215, .085], [0, .15, .10]], .008, 14, 5)); },
  rad: k => { k.add('dark', box(.56, .045, .062, 0, .378, 0), box(.56, .045, .062, 0, .022, 0), rod([.20, .39, .01], [.20, .39, .075], .017, .017, 8), rod([-.22, .03, .01], [-.22, .03, .075], .017, .017, 8), rod([-.18, .40, 0], [-.18, .425, 0], .022, .022, 8)); k.add('steel', box(.012, .33, .05, .272, .2, 0), box(.012, .33, .05, -.272, .2, 0), box(.53, .31, .022, 0, .2, 0)); for (let i = 0; i < 17; i++) k.add('tin', box(.006, .31, .034, -.25 + i * .03125, .2, 0)); },
  gasb: k => { const c = (r, h, y, r2 = r) => new THREE.CylinderGeometry(r2, r, h, 18).translate(0, y + h / 2, 0); k.add('blue', c(.148, .36, .06), c(.148, .05, .42, .120), c(.120, .035, .47, .06)); k.add('dark', c(.125, .06, 0), c(.140, .012, .055)); k.add('white', c(.1495, .10, .19)); k.add('steel', c(.018, .04, .50), rod([0, .53, 0], [.05, .53, 0], .010, .010, 7)); for (const s of [0, 1, 2]) { const a = s * PI * 2 / 3; k.add('blue', box(.035, .10, .008, sin(a) * .092, .535, cos(a) * .092, 0, a)); } k.add('blue', new THREE.TorusGeometry(.094, .010, 6, 18).rotateX(PI / 2).translate(0, .582, 0)); },
};
Object.assign(SHAPE, PIECESHAPE);
// where a hand takes hold: height and how far towards the spout; for two hands, how far each is from the middle
const GRIP = { jerry: [.432, -.016], water: [.402, -.010], pail: [.402, 0], batt: [.228, 0], gasb: [.580, 0], skate: [.075, 0] }, HUG = { cycle: .20, crate: .262, tyre: .318, wheel: .318, mwheel: .330, rad: .290 }; for (const k in MADE) if (MADE[k].hug) HUG[k] = MADE[k].hug; for (const k in CARGO) HUG[k] = CARGO[k].hug;
// a van's wheel is bigger than a car's, and a lorry's bigger again
// a skateboard hangs from his hand nose up, its top against his leg
const UPRIGHT = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, -1), V(-1, 0, 0), V(0, 1, 0)));
const SIZE = { rad: { big: 1.12, lorry: 1.3 } }, sized = (g, t) => { const s = SIZE[t.k]?.[t.c]; if (s) g.scale.setScalar(s); return g; };

export class Carry {
  constructor(a) { Object.assign(this, { a, mesh: new Map(), roll: new Map(), tied: [], w: 0, k: 1, now: '', from: { p: V(), q: new THREE.Quaternion() }, p: V(), q: new THREE.Quaternion(), ray: new THREE.Raycaster(), din: 0 }); this.jet = new THREE.Mesh(new THREE.CylinderGeometry(.007, .005, 1, 5).translate(0, -.5, 0), new THREE.MeshBasicMaterial({ color: 0xb08a3a, transparent: true, opacity: .75 })); this.jet.visible = false; a.scene.add(this.jet); }
  get s() { return this.a.sim.s; }
  // what is in his arms, if anything
  get lug() { return this.s.lug; }
  get kg() { const l = this.lug; return l ? partKg(l) || LUGS[l.k].kg[0] + LUGS[l.k].kg[1] * (l.l || 0) : 0; }
  get two() { return this.lug ? LUGS[this.lug.k].two || 0 : 0; }
  name(t) { return t.k === 'pet' ? this.a.pets.get(t.i)?.n || 'animal' : (WEAPONS[t.k] || {}).name?.toLowerCase() || (isRoll(t) ? specOf(t).n : t.k === 'wheel' && ROLLS[t.q] ? ROLLS[t.q].n : LUGS[t.k].n.toLowerCase()); }
  full(t) { if (isRoll(t)) return this.a.roll.about(t); if (kitOf(t)) return `fits ${goesOn(kitOf(t))}`;  return t.k === 'jerry' ? `${t.l.toFixed(1)} L` : LUGS[t.k]?.wet ? t.l < .5 ? 'empty' : `${Math.round(t.l)} cups` : t.k === 'gasb' ? t.l < 1 ? 'empty' : `${t.l} meals` : part(t) ? state(t) : ''; }
  text(t) { const f = this.full(t); return this.name(t) + (f ? ` (${f})` : ''); }
  model(k, t) { if (k.includes(':')) { const [a, c, p] = k.split(':'); k = a; t = { k, c, p: +p }; } if (isRoll({ k })) { const b = build(t || { k }); b.pose({ steer: .30, crank: .5 }); return b.g; } const x = kitOf({ k }); if (k === 'pet') return this.a.pets.held(t?.c); if (x || k === 'wheel') { const g = new THREE.Group(), m = new THREE.InstancedMesh(x ? loose(x) : wheelOf(t?.c || 'car', t?.q), this.a.city.street.car, 1); m.setMatrixAt(0, new THREE.Matrix4()); m.setColorAt(0, new THREE.Color(1, 1, 1)); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; g.add(m); return g; } return k === 'bedroll' ? bedroll(t || {}) : WEAPONS[k] ? this.a.arms.lying(k) : t ? sized(mk(SHAPE[k === 'mwheel' && (t.c === 'sport' || t.c === 'quad') ? k + t.c : k]), t) : mk(SHAPE[k]); }
  // everything of one kind, wherever it is: [thing, where, x, z]
  all(k) { const { s } = this, o = []; if (s.lug && (!k || s.lug.k === k)) o.push([s.lug, 'hand', this.a.me.p.x, this.a.me.p.z]); for (const t of s.things) if (!k || t.k === k) o.push([t, 'ground', t.x, t.z]); this.a.bs.forEach((q, i) => { const l = s.bikes[i].load; if (l && (!k || l.k === k)) o.push([l, called(s.bikes[i]), q.x, q.z]); }); return o; }
  // a jerrycan to siphon into: with him, at his feet or on a bike close by. The one with the most room
  can(x, z, r = 4) { return [...this.all('jerry'), ...this.a.cars.boxes().flatMap(q => q.b.w.filter(t => t.k === 'jerry').map(t => [t, 'boot', x, z]))].filter(([, , X, Z]) => hypot(X - x, Z - z) < r).map(q => q[0]).sort((a, b) => a.l - b.l)[0] || null; }
  // how far the arm he carries with slows him
  get drag() { return this.lug ? 1 - (min(.30, this.kg * .011) + (this.two ? .06 : 0)) * (1 - .5 * this.a.sim.skill('strong')) : 1; }

  // ---------- what can be done from here ----------
  bikesNear(f) { const { a } = this, { x, z } = a.me.p; a.bs.forEach((q, i) => { if (q.by) return; const c = cos(q.yaw), s = sin(q.yaw), dx = x - q.x, dz = z - q.z, lx = dx * c - dz * s, lz = dx * s + dz * c, d = hypot(max(0, abs(lx) - .32 - q.R.wide), max(0, abs(lz) - .75)); if (d < .72) f(i, lx, lz, d, called(this.s.bikes[i]), this.s.bikes[i]); }); }
  spot(rival) {
    const { a, s, lug } = this, { me, base } = a, { x, z } = me.p, look = a.eyes.on ? a.eyes.yaw : me.yaw; let best = null, bd = 9; const put = (d, o) => { if (d < bd) { bd = d; best = o; } };
    if (lug) {
      const n = this.name(lug); a.spares.offer(put); a.workshop.offer(put); this.bikesNear((i, lx, lz, d, B, r) => { if (lug.k === 'jerry' && lug.l > .05 && r.fuel < TANK - .1 && lz > -.62) put(d, { id: 'pour', i, lx, label: `Pour into the ${B} (${r.fuel.toFixed(1)} of ${TANK} L)` }); else if (!r.load && !LUGS[lug.k].w && lug.k !== 'pet' && LUGS[lug.k].roll !== 1) put(d, { id: 'strap', i, lx, label: `Tie the ${n} onto the ${B}` }); else put(d, { id: 'bike', i, label: `Put the ${n} down and get on the ${B}` }); });
      if (lug.k === 'jerry' && lug.l > .05) a.cars.near(3, c => { if (c.wreck !== undefined || c.by) return; const p = a.cars.cap(c), d = min(hypot(p.x - x, p.z - z), hypot(p.stand[0] - x, p.stand[1] - z)), f = a.cars.tank(c); if (d < 1.05 && !(f > a.drive.tank(c) - .5)) put(d * .7, { id: 'pourcar', c, label: `Pour into the ${a.drive.name(c)}${f === null ? '' : ` (${f.toFixed(1)} of ${a.drive.tank(c)} L)`}` }); });
      a.cars.near(3, c => { for (const p of a.cars.offer(c)) { const d = min(hypot(p.x - x, p.z - z), hypot(p.stand[0] - x, p.stand[1] - z) + .1); if (d < .92 && lug.k !== 'pet' && a.cars.room(c, lug, undefined, p)) put(max(.07, d * .7 - .05), { id: 'stow', c, p, label: `Put the ${n} ${a.cars.into(c, p)}` }); } });
      if (a.net.guest && lug.k === 'jerry' && lug.l > .05 && s.gen.fuel < GEN - .1) { const d = hypot(max(0, abs(x - 5.6) - .43), max(0, abs(z - .4) - .28)); if (d < .95) put(d, { id: 'genfill', label: `Pour into the generator (${s.gen.fuel.toFixed(1)} of ${GEN} L)` }); }
      if (LUGS[lug.k].wet) { const d = hypot(x - 3.9, z + 2.45); if (d < 1.1) if (lug.l >= 1 && s.water < BARREL) put(d * .5, { id: 'barrel', label: `Empty the ${n} into the barrel` }); else if (lug.l < 1 && s.water >= 1) put(d * .5, { id: 'draw', label: `Fill the ${n} from the barrel` }); }
      if (lug.k === 'crate' && hypot(x - .15, z + 2.55) < 1.1) put(.1, { id: 'break', label: 'Break the crate up for planks' });
      if (this.two && !LUGS[lug.k].roll && lug.k !== 'pet') for (const p of base.list) if (p.t === 'fire' && p.p === undefined && p.up === undefined && hypot(p.x - x, p.z - z) < 1.15) put(.1, { id: 'burn', p, label: `Burn the ${n}` });
      if (!best && LUGS[lug.k].wet && lug.l >= 1 && s.needs.thirst > .2) put(3, { id: 'sip', label: `Drink from the ${n}` });
      if (!best && LUGS[lug.k].roll === 2 && !a.city.room(x, z, 0, me.p.y)) put(3, { id: 'ride', t: lug, label: 'Ride the skateboard' });
      return best && { ...best, d: bd };
    }
    // whatever he faces counts as nearer
    for (const t of s.things) { const dx = t.x - x, dz = t.z - z, d = this.off(t, x, z); if (d > .98 || abs(t.y - me.p.y) > (t.st ? 2.4 : 1.3)) continue; const e = d + .45 * (1 - cos(atan2(dx, dz) - look)) - (t.y - me.p.y) * .05; const g = a.reach.want === keyOf({ id: 'lift', t }) ? e - 6 : e; if (g < rival) put(g, { id: 'lift', t }); }
    // out of a stack, always the top one
    if (best) { for (let up = 1; up;) up = 0, s.things.some(o => LUGS[o.k] && o.y > best.t.y + .02 && o.y < best.t.y + .6 && hypot(o.x - best.t.x, o.z - best.t.z) < .25 && (best.t = o, up = 1)); const w = LUGS[best.t.k]?.w; if (w) best.made = 1; best.ride = LUGS[best.t.k]?.roll && !a.city.room(best.t.x, best.t.z, 0, best.t.y) ? 1 : 0; best.label = best.ride ? `Ride the ${this.name(best.t)}` : w ? a.joiner.label(best.t) : this.pickText(best.t); }
    this.bikesNear((i, lx, lz, d, B, r) => { if (r.load && lz < -.5) put(d * .5, { id: 'unstrap', i, lx, label: `Take the ${this.text(r.load)} off the ${B}` }); }); return best && { ...best, d: bd };
  }
  // how far he is from it: from the edge, for things as long as furniture
  off(t, x, z) { const K = LUGS[t.k], dx = x - t.x, dz = z - t.z; if (K?.long) { const c = cos(t.a || 0), n = sin(t.a || 0); return hypot(max(0, abs(dx * c - dz * n) - .12), max(0, abs(dx * n + dz * c) - K.long / 2)) + .2; } if (!K?.w) return hypot(dx, dz); const c = cos(t.a || 0), n = sin(t.a || 0); return hypot(max(0, abs(dx * c - dz * n) - K.w / 2), max(0, abs(dx * n + dz * c) - K.d / 2)) + (K.flat ? .1 : .22); }
  // hands round it where it stands, or where it is going to stand
  grasp(t, x, y, z) { this.reach(x, y + (GRIP[t.k]?.[0] ?? LUGS[t.k].h * .55), z, 'L', HUG[t.k]); }
  // out of a boot and into his arms, from the place P where it stood
  from_(t, P, yaw) { const { mesh } = this; let g = mesh.get(t); if (!g) { mesh.set(t, g = this.model(t.k, t)); this.a.scene.add(g); } g.position.set(...P); g.rotation.set(0, yaw, 0); this.s.lug = t; this.last = t; this.now = 'boot'; this.took(); }
  // a weapon needs a free place; without one it changes places with what hangs there
  // -1: there is a free place for it. -2: there is not, but it goes into the bag
  swapFor(k) { const S = this.s.slots, set = WEAPONS[k].long ? [0, 1] : [2, 3]; return set.some(n => !S[n]) ? -1 : this.a.sim.fits(k) && !WEAPONS[k].play ? -2 : set.includes(this.s.at) ? this.s.at : set[0]; }
  pickText(t) { if (!WEAPONS[t.k]) return `Pick up the ${this.text(t)}`; const n = this.swapFor(t.k); return n < 0 ? `Take the ${this.name(t)}` : `Swap the ${WEAPONS[this.s.slots[n].k].name.toLowerCase()} for the ${this.name(t)}`; }

  // ---------- doing it ----------
  use(o) {
    const { a, s } = this, { me, toast, snd } = a, done = m => { a.free(); if (m) toast(m); a.draw(); a.save(); };
    if (['pour', 'strap', 'unstrap'].includes(o.id) && a.bs[o.i].by) { toast(`${a.net.called(a.bs[o.i].by)} is riding it.`, 1); return 1; }
    if (a.spares.use(o)) return 1; if (o.id === 'ride' || o.id === 'lift' && o.ride) { a.roll.mount(o.t); return 1; } if (o.id === 'lift') { o.made ? a.joiner.use(o.t) : this.lift(o.t); return 1; } if (o.id === 'pour') { this.fillBike(o); return 1; }
    if (o.id === 'pourcar') { a.drive.pour(o.c); return 1; } if (o.id === 'stow' || o.id === 'unstow') { a.cars[o.id](o); return 1; }
    if (o.id === 'strap') { const r = s.bikes[o.i], B = called(r); if (a.bs[o.i].on) { toast('Kill the engine first.', 1); return 1; } this.toBike(o, -.62, () => a.claim('v|bike' + o.i, () => { const t = s.lug; if (!t || r.load) { a.net.drop('v|bike' + o.i); return a.free(); } s.lug = null; r.load = t; a.matter.down(t, .8); a.perform('lash', { off: () => a.net.drop('v|bike' + o.i), dur: 1.7, kind: 'work', bar: `Tying the ${this.name(t)} on`, end: () => done(`The ${this.name(t)} rides with the ${B}.`) }); })); return 1; }
    if (o.id === 'unstrap') { const r = s.bikes[o.i]; this.toBike(o, -.62, () => a.claim('v|bike' + o.i, () => a.perform('lash', { off: () => a.net.drop('v|bike' + o.i), dur: .9, kind: 'work', bar: 'Undoing the straps', end: () => { if (!s.lug && r.load) { s.lug = r.load; r.load = null; this.took(); } done(); } }))); return 1; }
    if (o.id === 'genfill') { a.go([5.6, me.p.z > .4 ? 1.24 : -.42, me.p.z > .4 ? PI : 0], () => { POUR.y = .74; POUR.z = .66; const g = s.gen; this.flow(GEN - g.fuel, n => { g.fuel += n; }, 'Fuelling the generator', () => done(`About ${Math.round(g.fuel / .25)} hours of fuel in the generator.`)); }); return 1; }
    if (o.id === 'barrel') { a.go([3.55, -2.4, PI / 2], () => { POUR.y = 1.10; POUR.z = .60; this.flow(BARREL - s.water, n => { s.water = min(BARREL, s.water + n); }, 'Filling the barrel', () => { s.water = Math.round(s.water); done(`${s.water} cups in the barrel.`); }); }); return 1; }
    if (o.id === 'draw') { a.go([3.55, -2.4, PI / 2], () => a.perform('search', { dur: 3, kind: 'work', bar: `Filling the ${this.name(s.lug)}`, end: () => { const n = min(LUGS[s.lug.k].max, s.water); s.water -= n; s.lug.l = n; snd.play('slosh'); done(); } })); return 1; }
    if (o.id === 'fount') { a.go([me.p.x, me.p.z, atan2(o.p.x - me.p.x, o.p.z - me.p.z)], () => a.perform('search', { dur: 4, kind: 'work', bar: `Filling the ${this.name(s.lug)}`, end: () => { s.lug.l = LUGS[s.lug.k].max; snd.play('slosh'); done(`Full. ${s.lug.l} cups of it.`); } })); return 1; }
    if (o.id === 'sip') { a.perform('drink', { walk: 0, end: () => { if (s.lug) s.lug.l = max(0, s.lug.l - 1); a.sim.add('thirst', -.45); done(); } }); return 1; }
    if (o.id === 'break') { a.go([.15, -2.38, PI], () => a.perform('craft', { dur: 3.4 / a.sim.rate('build'), skill: 'build', kind: 'work', bar: 'Claw hammer: breaking the crate up', end: () => { s.lug = null; a.sim.give({ plank: 3, nails: 6 }); snd.play('done'); done('Three planks and a few nails.'); } })); return 1; }
    if (o.id === 'burn') { const t = s.lug; s.lug = null; o.p.fuel = min(24, (o.p.fuel || 0) + (t.k === 'tyre' ? 10 : 8)); snd.play('set'); done(t.k === 'tyre' ? 'Thick black smoke, and it will burn for hours.' : 'That will burn for a while.'); return 1; }
  }
  toBike(o, lz, then) { const { a } = this, q = a.bs[o.i], side = o.lx < 0 ? -1 : 1, [x, z] = a.bikeLocal(side * (.64 + q.R.wide), lz, q); a.go([x, z, q.yaw - side * PI / 2], then); }
  fillBike(o) { const { a, s } = this, q = a.bs[o.i], r = s.bikes[o.i], B = called(r); if (q.on) return a.toast('Kill the engine first.', 1); this.toBike(o, .12, () => { POUR.y = this.top(a.bikes3d[o.i], [.04, .12, .20]); POUR.z = .66; this.flow(TANK - r.fuel, n => { r.fuel += n; }, `Filling the ${B}`, () => { a.free(); a.toast(`${B}: ${r.fuel.toFixed(1)} of ${TANK} litres. ${s.lug?.l > .05 ? `${s.lug.l.toFixed(1)} left in the can.` : 'The can is empty.'}`); a.draw(); a.save(); }); }); }
  // it runs out as he pours, so stopping halfway leaves the rest in the can
  flow(room, give, bar, end) { const { a } = this, t = this.lug; if (!t) return a.free(); const K = LUGS[t.k], fuel = t.k === 'jerry', neat = !fuel || a.sim.n('funnel') > 0, lost = neat ? 0 : .06, n = min(room / (1 - lost), t.l), rate = K.max / (fuel && neat ? 8 : 11), dur = .75 + n / rate; let was = 0; POUR.l = t.l / K.max; a.perform('pour', { dur, kind: 'work', bar, tick: u => { const k = clamp((u * dur - .55) / (dur - .75)), d = (k - was) * n; was = k; t.l = max(0, t.l - d); give(d * (1 - lost)); POUR.l = t.l / K.max; this.wet = k > 0 && k < 1; }, end: () => { this.wet = 0; if (t.l < .02) t.l = 0; end(); } }); }
  took() { const { snd } = this.a; this.a.me.weapon &&= this.two ? 0 : WEAPONS[this.a.sim.weapon].long || WEAPONS[this.a.sim.weapon].both ? 0 : 1; if (this.lug.l > 1) snd.play('slosh'); snd.play('set', .5); }
  // then: what he goes on to do with it. slot: whose place a weapon takes, when he has been told
  lift(t, then, slot) {
    const { a, s } = this, { me } = a, K = LUGS[t.k], dx = t.x - me.p.x, dz = t.z - me.p.z, d = hypot(dx, dz) || .01, to = atan2(dx, dz), side = K && !K.two ? 'L' : 'R', yaw = to - (K?.two ? 0 : side === 'L' ? .55 : -.5), far = K?.two ? .52 : .46, near = d > .66 || d < .34 || !!K?.w, st = K?.w ? a.joiner.stand(t, 1) : [t.x - sin(to) * far, t.z - cos(to) * far, yaw]; let got = 0;
    if (K?.fix) return; if (K?.w && !a.joiner.empty(t)) return a.toast('Empty it first.', 1); a.go(near ? st : [me.p.x, me.p.z, yaw], () => {
      if (!s.things.includes(t)) return a.free(); this.reach(t.x, t.y + (GRIP[t.k]?.[0] ?? (K ? K.h * .55 : .04)), t.z, side, HUG[t.k]); const take = () => { got = 1; if (!s.things.includes(t)) return; this.lose(t); if (K) { s.lug = t; delete t.y; if (K.roll) delete t.l; this.took(); } else this.belt(t, slot); }; let asked = 0;
      // with others about, his hand waits on it for the moment it takes to hear that nobody was quicker
      a.perform('lift', { tick: () => { if (got || me.act.t < LIFT) return; if (!a.net.on) return take(); const A = me.act; A.t = LIFT; if (!asked) { asked = 1; a.net.grab('things', t, ok => { if (me.act !== A) return; if (ok) return take(); a.free(); a.toast('Somebody else has it already.', 1); }); } }, end: () => { a.free(); a.draw(); a.save(); if (got) then?.(); } });
    }, { near: near ? 0 : 1 });
  }
  reach(x, y, z, side, two = 0) { const { me } = this.a, c = cos(me.yaw), s = sin(me.yaw), dx = x - me.p.x, dz = z - me.p.z; Object.assign(REACH, { at: [dx * c - dz * s, y - me.p.y, dx * s + dz * c], side, two }); }
  belt(t, slot) { const { a, s } = this, { sim, snd, toast } = a, i = { k: t.k, e: t.e }; if (t.p !== undefined) i.p = t.p; if (t.m !== undefined) i.m = t.m; if (t.amm) i.amm = t.amm; const n = slot ?? this.swapFor(t.k); this.slot = n; if (n >= 0) { const old = s.slots[n]; if (s.at === n) a.me.weapon = 0; s.slots[n] = i; a.guns.drop(); this.add({ ...old, x: t.x, y: t.y, z: t.z, a: t.a }); toast(`${WEAPONS[t.k].name} on the ${SLOTS[n][0].toLowerCase()}. The ${WEAPONS[old.k].name.toLowerCase()} stays here.`); } else if (n === -2) { sim.pack(i); toast(`The ${WEAPONS[t.k].name.toLowerCase()} goes in the bag.`); } else { const m = this.slot = sim.hang(i); toast(`${WEAPONS[t.k].name} on the ${SLOTS[m][0].toLowerCase()}.`); } snd.play('sling'); a.arms.stale = 1; }
  // put down where he stands: bend, or let go at once
  lay() { const { a, s } = this, { me } = a, t = this.lug; if (!t || me.mode !== 'free' || me.swing > 0) return; const p = this.place(t), K = LUGS[t.k]; let done = 0; if (p.near) me.yaw += 0; this.reach(p.x, p.y + (GRIP[t.k]?.[0] ?? K.h * .55), p.z, 'L', HUG[t.k]); this.aim = p; a.perform('lift', { laying: 1, tick: () => { if (!done && me.act.t >= LIFT) { done = 1; if (s.lug === t) this.drop(p); } }, end: () => { a.free(); a.save(); } }); }
  drop(p = this.lug && this.place(this.lug)) { const { a, s } = this, t = s.lug; if (!t) return; if (t.k === 'pet') return a.pets.down(t, p); s.lug = null; Object.assign(t, { x: p.x, y: p.y, z: p.z, a: p.a }); s.things.push(t); a.matter.down(t); if (t.l > 1) a.snd.play('slosh', .6); a.horde.noise(t.x, t.z, 4); }
  // a place on the floor beside him, or on top of what stands there
  place(t, side = 1) {
    const { a } = this, { me, world, city } = a, K = LUGS[t.k], c = cos(me.yaw), s = sin(me.yaw), [lx, lz] = K?.w ? [0, .34 + K.d / 2] : K?.two ? [0, .50] : K ? [.36 * side, .20] : [-.30 * side, .28], r = K?.r || .1, q = { x: me.p.x + lx * c + lz * s, z: me.p.z - lx * s + lz * c, y: me.p.y }; let on = null; if (K) for (const o of this.s.things) if (LUGS[o.k] && !LUGS[o.k].roll && hypot(o.x - q.x, o.z - q.z) < (o.k === t.k ? .30 : .16) && abs(o.y - me.p.y) < 1.1 && (!on || o.y > on.y)) on = o;
    if (on && LUGS[on.k].two && on.y + LUGS[on.k].h - me.p.y < 1.05) return { x: on.x, y: on.y + LUGS[on.k].h, z: on.z, a: me.yaw };
    world.collide(q, r, [...a.bikeCircles(), ...(K ? this.circles(t) : [])]); const dx = q.x - me.p.x, dz = q.z - me.p.z; if (hypot(dx, dz) > (K?.w ? .75 + K.d / 2 : .85) || a.sight.ray(me.p.x, me.p.z, dx, dz) < 1) { q.x = me.p.x; q.z = me.p.z; } return { x: q.x, y: city.floor(q.x, q.z, me.p.y), z: q.z, a: K?.w && !K.flat ? me.yaw + PI : K?.roll === 1 ? me.yaw + PI / 2 : me.yaw };
  }
  // something new in the world, at his feet
  add(t) { if (WEAPONS[t.k]?.board) { t.k = 'skate'; if (!(t.e < 1)) delete t.e; } if (t.x === undefined) { const p = this.place(t, this.s.things.length % 2 ? 1 : -1); Object.assign(t, p); } this.s.things.push(t); return t; }
  // gone from the ground; what stood on it comes down
  lose(t) { const T = this.s.things, i = T.indexOf(t); if (i < 0) return; T.splice(i, 1); const h = LUGS[t.k]?.h; if (h) for (const o of T) if (o.y > t.y + .02 && o.y < t.y + 1.4 && hypot(o.x - t.x, o.z - t.z) < .25) o.y = max(t.y, o.y - h); }
  circles(not) { const { x, z } = this.a.me.p, o = []; for (const t of this.s.things) { const K = LUGS[t.k]; if (!K || K.flat || t === not || abs(t.y - this.a.me.p.y) > 2 || abs(t.x - x) > 6 || abs(t.z - z) > 6) continue; if (!K.w || abs(K.w - K.d) < .1) { o.push([t.x, t.z, K.r]); continue; } const l = max(K.w, K.d), r = min(K.w, K.d) / 2, n = Math.ceil((l - 2 * r) / (r * 1.2)), A = (t.a || 0) + (K.w > K.d ? PI / 2 : 0); for (let i = 0; i <= n; i++) { const e = (i / n - .5) * (l - 2 * r); o.push([t.x + sin(A) * e, t.z + cos(A) * e, r]); } } return o; }

  // ---------- on a motorcycle ----------
  // the highest point of the machine at these places along it
  top(bike, zs) { const { ray } = this; let y = 0; bike.group.updateMatrixWorld(true); for (const z of zs) { const o = bike.lean.localToWorld(V(0, 2.2, z)), d = V(0, -1, 0).transformDirection(bike.lean.matrixWorld); ray.set(o, d); ray.far = 3; const h = ray.intersectObject(bike.lean, true).find(h => h.object.isMesh && !h.object.userData.load); if (h) y = max(y, bike.lean.worldToLocal(h.point).y); } return y || .8; }
  tie() {
    const { a, s, tied } = this; a.bikes3d.forEach((B, i) => { const l = s.bikes[i].load, c = B.cfg, key = l ? [l.k, c.seat, c.luggage, c.fenders, c.stance, c.exhaust, c.tyres].join() : '', T = tied[i]; if (!l && !T || T && T.l === l && T.key === key) return; if (T) T.g.removeFromParent(); if (!l) return tied[i] = null;
      const g = this.model(l.k, l), K = LUGS[l.k], wide = K.two ? .2 : .1, z = c.luggage === 'top' ? -.80 : K.two ? -.76 : -.70; g.traverse(o => { o.userData.load = 1; }); const y = max(.60, this.top(B, [z - wide * .8, z, z + wide * .8])); g.position.set(0, y - .004, z); if (!K.two) g.rotation.y = PI / 2;
      const b = K.two ? null : mk(k => { for (const x of [-.075, .075]) k.add('leather', rbox(.166, K.h * .77, .024, .004, 0, K.h * .395, x)); k.add('steel', box(.170, .03, .034, 0, K.h * .5, .075), box(.170, .03, .034, 0, K.h * .5, -.075)); }) || mk(k => { const h = K.h, r = l.k === 'crate' ? .242 : .32; k.add('leather', pipe([[-r, -.02, 0], [-r, h * .5, 0], [-r + .01, h + .006, 0], [0, h + .012, 0], [r - .01, h + .006, 0], [r, h * .5, 0], [r, -.02, 0]], .009, 18, 5)); }); if (b) { b.traverse(o => { o.userData.load = 1; }); g.add(b); }
      B.lean.add(g); tied[i] = { l, key, g }; });
  }

  // ---------- every frame, after he has been posed ----------
  // where the thing in his arms is just now
  where() { const { me } = this.a, A = me.act; return me.mode === 'act' ? A.key === 'pour' ? 'pour' : A.key === 'lift' ? 'hand' : 'floor' : me.mode === 'clip' || me.mode === 'dead' || me.wheels ? 'floor' : 'hand'; }
  // low: a chest or a chair is held further down when he looks out of his own eyes, or he would see nothing else. Between the shelves of a bookcase he can see
  hold(eye) { const { me } = this.a, K = LUGS[this.lug.k]; return { lap: this.lug.k === 'pet' ? 1 : 0, low: eye && K.w && K.h < 1 ? max(.10, min(.28, (this.lug.k === 'fchair' ? .85 : K.h) / 2 - .15)) : 0, two: HUG[this.lug.k] || 0, w: this.w * (1 - (this.a.arms.up || 0)), kg: this.kg, eye, phase: me.phase, v: me.v }; }
  update(dt) {
    const { a, s, mesh } = this, { me, hero, scene, city } = a, { x, z } = me.p, seen = new Set(); this.tie(); const lug = s.lug, w = lug ? this.where() : ''; this.w = lug && w === 'hand' && me.mode !== 'act' ? min(1, this.w + dt / .22) : max(0, this.w - dt / .16);
    const get = t => { let g = mesh.get(t); if (!g) { g = this.model(t.k, t); mesh.set(t, g); scene.add(g); } seen.add(t); return g; };
    for (const t of s.things) { if (hypot(t.x - x, t.z - z) > 75) continue; const g = get(t); g.position.set(t.x, t.y, t.z); g.rotation.set(0, t.a || 0, 0); g.visible = !a.sight.off(t.x, t.y, t.z); if (isRoll(t)) a.roll.rests(g, t); if (t.st) a.bows.lean(g, t); if (t.k === 'fwrack' || t.k === 'fcab') a.joiner.dress(g, t); }
    if (lug) {
      const g = get(lug), { p, q, from } = this, c = cos(me.yaw), n = sin(me.yaw), K = LUGS[lug.k]; if (w !== this.now) { from.p.copy(this.last === lug ? g.position : V(1e9)); from.q.copy(g.quaternion); this.k = 0; this.now = w; }
      q.setFromAxisAngle(UP, me.yaw); if (w === 'hand') { const S = hero.rig.sock, m = K.two ? 0 : .07 * sin(me.phase * PI * 2) * min(1, me.v); S.L.getWorldPosition(p); if (K.two) { p.add(S.R.getWorldPosition(this.t ??= V())).multiplyScalar(.5); } if (lug.k === 'pet') g.userData.live?.(a.clock()); else if (K.two) { p.y -= K.h * (/tyre|wheel/.test(lug.k) ? .5 : K.roll ? .80 : .36); const f = K.foot ? .02 + min(.22, K.foot[1] * .38) : .055; p.x += n * f; p.z += c * f; if (K.roll) q.multiply((this.r ??= new THREE.Quaternion()).setFromAxisAngle(UP, PI / 2)); } else if (K.roll) { q.multiply((this.r ??= new THREE.Quaternion()).setFromAxisAngle(V(1, 0, 0), m)).multiply(UPRIGHT); p.sub((this.t ??= V()).set(0, .075, -.02).applyQuaternion(q)); } else { q.multiply((this.r ??= new THREE.Quaternion()).setFromAxisAngle(V(1, 0, 0), m)); const [gy, gz] = GRIP[lug.k]; p.sub((this.t ??= V()).set(0, gy, gz).applyQuaternion(q)); } }
      else if (w === 'pour') { const [X, Y, Z] = POUR.at; p.set(x + X * c + Z * n, me.p.y + Y, z - X * n + Z * c); q.multiply((this.r ??= new THREE.Quaternion()).setFromAxisAngle(V(1, 0, 0), POUR.a)); }
      else { const X = K.two ? .66 : .50, Z = .04; p.set(x + X * c + Z * n, 0, z - X * n + Z * c); p.y = city.floor(p.x, p.z, me.p.y); }
      this.k = min(1, this.k + dt / .2); if (this.k < 1 && from.p.x < 1e8) { const u = this.k * this.k * (3 - 2 * this.k); g.position.lerpVectors(from.p, p, u); g.quaternion.copy(from.q).slerp(q, u); } else { g.position.copy(p); g.quaternion.copy(q); } g.visible = !a.arms.deck;
      const J = this.jet; J.visible = !!(w === 'pour' && this.wet); if (J.visible) { J.position.set(0, .385, .172).applyQuaternion(g.quaternion).add(g.position); J.scale.set(1, .10, 1); J.material.color.setHex(K.wet ? 0x9cc4d4 : 0xb08a3a); }
    } else { this.now = ''; this.jet.visible = false; } this.last = lug;
    for (const [t, g] of mesh) if (!seen.has(t)) { g.removeFromParent(); mesh.delete(t); }
  }
  // the dead stumble over things, and a motorcycle sends them flying
  knock(dt) {
    const { a, roll } = this, { me, world, city, snd } = a, b = a.riding; this.din -= dt; for (const t of this.s.things) {
      const K = LUGS[t.k]; if (!K || K.w || abs(t.x - me.p.x) > 40 || abs(t.z - me.p.z) > 40) continue; let mx = 0, mz = 0; for (const q of a.horde.list) { if (q.by || q.st === 'dead' || q.st === 'idle' || abs(q.g - t.y) > .5) continue; const dx = t.x - q.x, dz = t.z - q.z, d = hypot(dx, dz) || .01, o = K.r + .17 - d; if (o > 0) { mx += dx / d * o; mz += dz / d * o; } }
      if (b && abs(b.v) > .6) { const dx = t.x - b.x, dz = t.z - b.z, c = cos(b.yaw), s = sin(b.yaw), l = dx * c - dz * s, f = dx * s + dz * c; if (abs(l) < K.r + .24 && abs(f) < 1.12 + K.r) { const k = Math.sign(l || 1); roll.set(t, [s * b.v * .75 + (c * k + Math.random() - .5) * 1.5, c * b.v * .75 - (s * k + Math.random() - .5) * 1.5, (Math.random() - .5) * 9]); b.v *= 1 - min(.3, (K.kg[0] + K.kg[1] * (t.l || 0)) * .014); } }
      const v = roll.get(t); if (v) { mx += v[0] * dt; mz += v[1] * dt; t.a += v[2] * dt; const n = hypot(v[0], v[1]), k = max(0, 1 - 5.5 * dt / (n || 1)); v[0] *= k; v[1] *= k; v[2] *= k; if (n < .12) roll.delete(t); } if (!mx && !mz) continue;
      const p = { x: t.x + mx, z: t.z + mz, y: t.y }, up = v ? 0 : t.y - city.floor(t.x, t.z, t.y); world.collide(p, K.r * .8); t.x = p.x; t.z = p.z; if (K.roll === 1) t.l = 1; t.y = city.floor(t.x, t.z, t.y) + (up > .05 ? up : 0); if (this.din < 0) { this.din = .5; snd.play(t.k === 'jerry' ? 'clank' : 'thud', max(0, .5 - hypot(t.x - me.p.x, t.z - me.p.z) / 40)); }
    }
  }
  reset() { for (const g of this.mesh.values()) g.removeFromParent(); this.mesh.clear(); this.roll.clear(); for (const T of this.tied) T?.g.removeFromParent(); this.tied = []; this.w = 0; this.now = ''; this.wet = 0; }
}
