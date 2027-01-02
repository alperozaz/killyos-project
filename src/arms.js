// His weapons: one slung at each shoulder, one at each side, the rest on the garage wall. How they hang on whatever he is wearing,
// taking one in hand and putting it back, and their pictures in the corner of the screen and in the menu.
import * as THREE from 'three';
import { rbox, box, rod, pipe } from './geo.js';
import { mk, BLADE, LEAD, sheath, club } from './props.js';
import { WEAPONS, SLOTS, ITEMS, LUGS } from './sim.js';
import { AMMO } from './armoury.js';
import { MOVES } from './moves.js';
import { kitOf, KIT } from './tuning.js';
import { build } from './cycles.js';
import { flexed, quiver } from './crudeparts.js';
const { sin, cos, abs, min, max, hypot, atan2, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, X1 = V(1, 0, 0);
// orientation with Z along d and Y as near to u as it will go
const face = (d, u) => { const z = d.clone().normalize(), x = u.clone().cross(z).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z)); };
export class Arms {
  constructor(a) { Object.assign(this, { a, hung: [null, null, null, null], ext: {}, pic: {}, stale: 1, spilt: [], tucked: [], wall: 0, ray: new THREE.Raycaster(), t: 0, dur: 0, out: -1, in: -1, lookKey: null, bar: '' }); this.rack = new THREE.Group(); const w = a.world.walls.find(w => w.n[0] === 1).full; w.add(this.rack); w.add(mk(k => { k.add('ply', box(.026, 1.22, 1.16, 4.583, 1.42, .10)); for (let i = 0; i < 6; i++) for (const z of [-.26, .40]) k.add('wood', rbox(.095, .026, .034, .004, 4.53, .925 + i * .19, z), rbox(.02, .05, .034, .004, 4.488, .945 + i * .19, z)); })); }
  get S() { return this.a.sim.s.slots; }
  // what he is fighting with this moment: bare hands until something is drawn
  get k() { const { me, sim } = this.a; return me.weapon && sim.item ? sim.item.k : this.club ? 'board' : 'fists'; }
  // the skateboard in his hand does for a club when nothing else is drawn. up: 0..1, how far it has gone from hanging at his side into both hands
  get club() { const { me, sim } = this.a, t = sim.s.lug; return t?.k === 'skate' && me.mode === 'free' && !me.swim && !(me.weapon && sim.item) ? t : null; }
  get deck() { const t = this.club; return t && this.up > .5 ? (this.decks ??= new Map()).get(t.p || 0) || this.decks.set(t.p || 0, club(t.p || 0)).get(t.p || 0) : null; }
  hoist(dt) { const { me } = this.a, on = this.club && (me.rdy > .05 || me.swing > 0 && MOVES[me.swingK]?.two); this.up = max(0, min(1, (this.up || 0) + (on ? dt / .11 : -dt / .16))); }

  // ---------- models ----------
  // laid out straight: the shaft or barrel along +Z, sights or blade towards +Y, the grip at the origin
  // it: the thing itself, for what comes in several colours
  model(k, it) {
    const src = this.a.props[k], o = WEAPONS[k]?.board ? build({ k: 'skate', p: it?.p || 0 }).g : src.clone(true), g = new THREE.Group(); if (o.userData.flex) flexed(o, o.userData.flex, 0); o.userData = {}; o.position.set(0, 0, 0); o.quaternion.identity(); if (src.userData.aim) o.applyMatrix4(src.userData.aim); g.add(o); if (!this.ext[k]) {
      // how far it reaches, and which way its heavy side points
      let a = 9, b = -9, best = 0, roll = 0, half = 0; g.updateMatrixWorld(true); const v = V(); g.traverse(m => { if (!m.isMesh) return; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); a = min(a, v.z); b = max(b, v.z); const h = hypot(v.x, v.y); if (h > best) { best = h; roll = PI / 2 - atan2(v.y, v.x); } half = max(half, abs(v.x)); } }); this.ext[k] = { a, b, roll: WEAPONS[k]?.gun || WEAPONS[k]?.board || WEAPONS[k]?.play ? 0 : roll, half };
    } o.applyMatrix4(new THREE.Matrix4().makeRotationZ(this.ext[k].roll)); return g;
  }
  // flat on the ground
  lying(k) { const g = new THREE.Group(), m = this.model(k), e = this.ext[k]; m.rotation.z = PI / 2; m.position.set(WEAPONS[k].gun ? .05 : 0, .024, -(e.a + e.b) / 2); g.add(m); return g; }

  // ---------- how they hang on him ----------
  // feel for the surface of whatever he has on, in the rest pose
  probe(o, d) { const { ray } = this; this.skin ??= new THREE.Mesh(undefined, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); this.skin.geometry = this.a.hero.body.geometry; ray.set(o, d); ray.far = 3; return ray.intersectObject(this.skin, false)[0]?.point; }
  dress() {
    const { a, hung, S } = this, { hero } = a, B = Object.fromEntries(hero.rig.bones.map(b => [b.name, b])), at = { chest: V(0, 1.25, -.012), hips: V(0, .975, 0) }, pack = ['backpack', 'roll', 'sewn', 'school', 'hike', 'sack'].includes(hero.look.pack); this.stale = 0; this.lookKey = hero.look; hung.forEach(h => { if (!h) return; h.g.removeFromParent(); h.tube?.removeFromParent(); h.strap?.removeFromParent(); h.strap?.traverse(m => m.geometry?.dispose()); }); const back = (x, y) => this.probe(V(x, y, -1), V(0, 0, 1))?.z ?? -.14, front = (x, y) => this.probe(V(x, y, 1), V(0, 0, -1))?.z ?? .13;
    S.forEach((it, n) => {
      if (!it) return hung[n] = null; const { k } = it, W = WEAPONS[k], g = new THREE.Group(), m = this.model(k, it), e = this.ext[k], s = n % 2 ? 1 : -1; g.add(m); let strap = null, tube = null;
      if (n < 2) {
        // two points down the back give the slope it lies along; beside a pack rather than on top of it.
        // Axes ride head up. Guns and the bat hang barrel down and a little outwards, clear of his legs, and further out over a saddle
        const dn = !W.up, xb = dn ? (pack ? .235 : .165) + (this.sat ? .13 : 0) : pack ? .196 : .068, xt = dn ? pack ? .205 : .095 : pack ? .205 : .150, yb = dn ? .80 : 1.02, gap = pack ? .035 : e.half + .012, zb = min(...(dn ? [1.02, .90, .78, .64] : [1.02, .90, 1.12]).map(y => back(s * xb, y))) - gap, zt = min(back(s * xt, 1.42), back(s * xt, 1.36), dn ? back(s * xt, 1.28) : 0) - gap, lo = V(s * xb, yb, zb), hi = V(s * xt, 1.42, zt), d = hi.clone().sub(lo).normalize(), butt = W.gun ? .80 : .86, o = dn ? hi.clone().addScaledVector(d.negate(), ((W.top || 1.56) - 1.42) / d.y - e.a) : lo.clone().addScaledVector(d, (butt - 1.02) / d.y - e.a), at_ = y => (y - o.y) / d.y, tie = dn ? [max(e.a + .05, at_(1.48)), at_(1.03)] : [min(lerp(e.a, e.b, .86), at_(1.45)), lerp(e.a, e.b, .14)];
        m.quaternion.copy(face(d, V(s, 0, 0))); m.position.copy(o).sub(at.chest); B.chest.add(g); const p = q => o.clone().addScaledVector(d, q).add(V(s * (W.gun ? .034 : 0), 0, 0)), top = this.probe(V(s * .118, 2, -.015), V(0, -1, 0))?.y ?? 1.53, zf = front(s * .118, 1.40), zm = front(s * .135, 1.24), xs = abs(this.probe(V(s * .33, 1.12, .0), V(-s, 0, 0))?.x ?? .17), ts = this.probe(V(s * .128, 2, -.07), V(0, -1, 0))?.y ?? 1.5, pts = [p(tie[0]), V(s * .128, ts + .004, -.07), V(s * .120, top + .006, -.012), V(s * .118, lerp(top, 1.40, .4), lerp(-.012, zf, .72) + .012), V(s * .118, 1.38, zf + .012), V(s * .138, 1.24, zm + .012), V(s * (xs + .012), 1.11, .02), V(s * (xs * .84), 1.03, min(zb, zt) * .75), p(tie[1])].map(q => q.sub(at.chest));
        strap = mk(q => { q.add('leather', pipe(pts, .0115, 30, 5, .4)); }); B.chest.add(strap); if (BLADE[k]) this.scabbard(m, k); if (W.bow && !pack && !S.some((o, j) => j < n && o && WEAPONS[o.k].bow && WEAPONS[o.k].long)) { tube = this.tube ? this.tube.clone(true) : (this.tube = quiver(mk)); tube.position.set(-s * .085, -.16, back(-s * .06, 1.22) + .012 - .022); tube.rotation.set(.05, 0, s * .34); B.chest.add(tube); tube.traverse(o => { o.userData.worn = 1; }); }
      } else if (W.board) {
        // upright behind his hip in a loop on the belt, the grip side to him and the wheels away from him
        const N = V(s * (pack ? .93 : .72), 0, pack ? -.37 : -.69), at_ = [1.0, .9, .82].map(y => { const p = this.probe(V(N.x * .6, y, N.z * .6), N.clone().negate()); return p ? hypot(p.x, p.z) : .16; }), y = pack ? .84 : .90, r = max(...at_) + .012, D = .118; m.quaternion.copy(face(V(-s * .05, -1, .04), N.clone().negate())); m.position.set(N.x * (r + D), y - .975, N.z * (r + D)); g.add(m); B.hips.add(g);
        strap = mk(q => { q.add('leather', rbox(.226, .030, .008, .003, 0, .036, D + .006), rbox(.226, .030, .008, .003, 0, .036, D - .030), rbox(.008, .030, .044, .003, .112, .036, D - .012), rbox(.008, .030, .044, .003, -.112, .036, D - .012)); }); strap.quaternion.copy(face(N, V(0, 1, 0))); strap.position.set(N.x * r, y - .975 + .10, N.z * r); strap.children.forEach(c => { c.position.z -= D; }); g.add(strap);
      } else {
        const Z = -.062, x = abs(this.probe(V(s * .40, .955, Z), V(-s, 0, 0))?.x ?? .16), y = 1.0, low = abs(this.probe(V(s * .34, .80, Z), V(-s, 0, 0))?.x ?? .16); g.position.set(s * (max(x, low - .01) + (W.gun ? .030 : BLADE[k] ? .018 : .024)), y - .975, Z); g.rotation.y = -s * .30; B.hips.add(g);
        if (W.gun) { const L = W.as === 'pistol' ? max(.15, e.b) : .26; m.quaternion.copy(face(V(0, -1, 0), V(0, 0, 1))); m.position.set(0, .018, -.05); strap = mk(q => { q.add('leather', rbox(W.as === 'pistol' ? .040 : .056, L, .056, .008, 0, -L / 2 - .017, .010), rbox(.010, .13, .040, .004, -s * .020, .015, -.004), rbox(.046, .016, .062, .004, 0, -.020, .010)); }); g.add(strap); }
        else if (BLADE[k]) { m.quaternion.copy(face(V(0, -1, -.12), V(0, 0, 1))); m.position.set(0, .070, -.012); this.scabbard(m, k); strap = mk(q => { q.add('leather', rbox(.012, .075, .030, .003, -s * .012, -.010, -.012)); }); g.add(strap); }
        else if (W.down) { m.quaternion.copy(face(V(0, -1, 0), V(0, 0, -1))); m.position.set(0, .030, .01); strap = mk(q => { q.add('leather', rbox(.044, .026, .044, .006, 0, -.02, .01)); }); g.add(strap); }
        else { m.quaternion.copy(face(V(0, 1, 0), V(0, 0, -1))); m.position.set(0, .055 - e.b, .008); strap = mk(q => { q.add('leather', rbox(.042, .030, .050, .006, 0, -.055, .008), rbox(.008, .10, .030, .003, -s * .018, -.01, .008)); }); g.add(strap); }
      } g.traverse(o => { o.userData.worn = 1; }); hung[n] = { k, g, m, strap, tube, board: W.board, turn: g.quaternion.clone(), side: n > 1 ? B[n === 2 ? 'thighR' : 'thighL'] : null };
    });
  }
  // the sheath a blade goes into. m is the weapon as it hangs, turned so that its heavy side is up
  scabbard(m, k) { const s = mk(q => q.add('leather', sheath(k))); s.applyMatrix4(new THREE.Matrix4().makeRotationZ(this.ext[k].roll + LEAD)); m.add(s); }
  // the spares, long ones above, up to six rows
  hang() {
    const { rack, a } = this, R = a.sim.s.rack; this.wall = R.length + R.map(i => i.k).join(); for (const c of [...rack.children]) rack.remove(c); const long = R.filter(i => WEAPONS[i.k].long), small = R.filter(i => !WEAPONS[i.k].long); let row = 5; const put = (i, z, d = 1) => { const g = this.model(i.k), e = this.ext[i.k]; g.quaternion.copy(face(V(0, 0, -d), V(0, 1, 0))); g.position.set(4.525, .955 + row * .19 + (WEAPONS[i.k].gun ? -.004 : .012), z + d * (e.a + e.b) / 2); rack.add(g); };
    for (const i of long.slice(0, 5)) { put(i, .10); row--; } for (let j = 0; j < small.length && row >= 0; j++) { put(small[j], j % 2 ? .36 : -.17); if (j % 2) row--; }
  }

  // ---------- taking one in hand ----------
  // n: key 0..3. The same one again puts it away
  draw(n) {
    const { a } = this, { sim, me, toast, snd, guns } = a, it = this.S[n], C = a.cabin; if (me.mode !== 'free' && !(C.on && !me.act)) return; C.sit(); if (me.swim) return toast('Both arms are busy keeping him afloat.'); if (!it) return n > 1 && a.carry.lug?.k === 'skate' ? this.sling(n) : toast(`Nothing on the ${SLOTS[n][0].toLowerCase()}.`); if (WEAPONS[it.k].board) return C.on ? toast('Not in here.') : this.unsling(n); const was = me.weapon && sim.item ? sim.s.at : -1; if (was === n) return this.stowAway();
    if ((WEAPONS[it.k].long || WEAPONS[it.k].both) && a.carry.lug || a.carry.two) a.carry.drop(); guns.drop(); guns.jam = 0; sim.s.at = n; me.weapon = 1; this.move(was, n); snd.play('sling');
  }
  // the skateboard: out of his hand and onto his side, and back
  sling(to) { const { a, S } = this, { sim, me } = a, t = sim.s.lug, n = to ?? (!S[2] ? 2 : 3); if (t?.k !== 'skate' || me.mode !== 'free') return; if (n < 2 || S[n]) return a.toast('Both sides are taken.', 1); sim.s.lug = null; a.carry.now = ''; S[n] = { k: 'board', e: t.e ?? 1, p: t.p || 0 }; a.snd.play('sling'); this.change(); }
  unsling(n) { const { a, S } = this, { sim, carry } = a, i = S[n]; if (carry.lug) carry.drop(); S[n] = null; sim.s.lug = carry.last = { k: 'skate', p: i.p || 0, ...i.e < 1 && { e: i.e } }; carry.now = ''; carry.took(); this.change(); }
  stowAway() { const { me, sim, snd, guns } = this.a; if (!me.weapon) return; if (sim.item) { this.move(sim.s.at, -1); snd.play('sling', .7); } me.weapon = 0; guns.drop(); }
  move(out, into) { this.out = out; this.in = into; this.t = 0; this.dur = (out >= 0 ? .30 : 0) + (into >= 0 ? .34 : 0); }
  // what to say about weapons that found no place on him
  left() { const l = this.spilt.splice(0), h = this.a.inside(this.a.me.p); const w = this.heavy ? ' He cannot carry it all; the rest lies at his feet.' : ''; this.heavy = 0; const u = this.tucked.splice(0); if (u.length) return ` The ${u.map(k => WEAPONS[k].name.toLowerCase()).join(' and the ')} ${u.length > 1 ? 'go' : 'goes'} in the bag.${w}`; return l.length ? ` No free place on him for the ${l.map(k => WEAPONS[k].name.toLowerCase()).join(' and the ')}: ${h ? 'on the wall' : 'at his feet'}.${w}` : w; }
  // which place the hand is at, and how far through that reach it is
  get reach() { if (this.t >= this.dur) return null; const a = this.out >= 0 ? .30 : 0; return this.t < a ? [this.out, this.t / a] : [this.in, (this.t - a) / .34]; }
  // the place whose weapon is in his hand rather than on him
  get held() { const { me, sim, toss } = this.a, r = this.reach, C = this.a.cabin; if (me.act?.own) return this.a.strum.at; if (C?.on) return me.weapon && sim.item && !me.act && (C.k > .25 || this.a.guns.load > 0) ? sim.s.at : -1; if (toss?.spear && me.mode === 'free' && !r) return toss.gone ? -1 : this.S.findIndex(i => i?.k === 'spear'); if (me.mode !== 'free' && me.mode !== 'goto') return -1; if (r) return r[0] === this.out && r[1] < .5 ? this.out : r[0] === this.in && r[1] >= .5 ? this.in : -1; return me.weapon && sim.item ? sim.s.at : -1; }
  // everything that has to leave or join him goes through these
  change() { this.stale = 1; const { sim, me, guns } = this.a; guns.drop(); if (!sim.item) me.weapon = 0; this.dur = 0; this.a.draw(); this.a.save(); }
  act(v, n) {
    const { a, S } = this, { sim, toast, snd, me, carry } = a, s = sim.s, R = s.rack, home = a.inside(me.p), it = S[n]; if (!me.idle) return;
    if (v === 'hand') { if (me.sat) a.cancel(); return this.draw(n), a.draw(); } snd.play('sling'); if (v === 'other') { const o = n ^ 1;[S[n], S[o]] = [S[o], S[n]]; if (s.at === n) s.at = o; else if (s.at === o) s.at = n; return this.change(); }
    if (v === 'off') { if (!it) return; S[n] = null; const wall = home && !WEAPONS[it.k].board; if (wall) R.push(it); else carry.add({ ...it }); toast(`${WEAPONS[it.k].name} ${wall ? 'on the wall' : 'put down'}.`); return this.change(); }
    if (v === 'take') { const i = R[n]; if (!i) return; return a.net.grab('rack', i, ok => { const j = R.indexOf(i); if (!ok || j < 0) { toast('Somebody else has taken that.', 1); return a.draw(); } R.splice(j, 1); const w = carry.swapFor(i.k); if (w >= 0) { const o = S[w], b = WEAPONS[o.k].board; b ? carry.add({ ...o }) : R.push(o); toast(`The ${WEAPONS[o.k].name.toLowerCase()} goes on the ${b ? 'floor' : 'wall'}.`); S[w] = i; } else if (sim.hang(i) < 0) sim.pack(i); this.change(); }); }
    if (v === 'bag') return this.tuck(n); if (v === 'wear') return this.wear(n);
    if (v === 'pick') { const t = this.near()[n]; if (t) { a.closePanel(); carry.lift(t); } }
  }
  // from his side into the bag, and back out of it. With both sides taken, the one that has to make room goes in instead
  tuck(n) { const { a, S } = this, i = S[n]; if (!i || WEAPONS[i.k].long) return; if (WEAPONS[i.k].board) return a.toast('It is too big for the bag.', 1); if (!a.sim.fits(i.k)) return a.toast('Too heavy. Put something down first.', 1); S[n] = null; if (a.sim.s.at === n) a.me.weapon = 0; a.sim.stash.push(i); a.snd.play('stuff'); this.change(); }
  wear(m, to) { const { a, S } = this, L = a.sim.stash, i = L[m]; if (!i) return; const n = to ?? (!S[2] ? 2 : !S[3] ? 3 : a.sim.s.at === 2 || WEAPONS[S[2].k].board ? 3 : 2), old = S[n]; L.splice(m, 1); S[n] = i; if (old) { WEAPONS[old.k].board ? a.carry.add({ ...old }) : L.push(old); if (a.sim.s.at === n) a.me.weapon = 0; } a.snd.play('sling'); this.change(); }
  // decks: skateboards too
  near(decks) { const { me, sim } = this.a; return sim.s.things.filter(t => (WEAPONS[t.k] || decks && t.k === 'skate') && hypot(t.x - me.p.x, t.z - me.p.z) < 2.6 && abs(t.y - me.p.y) < 1.4); }

  // ---------- every frame ----------
  update(dt) {
    const { a } = this, { me } = a, s = a.sim.s; this.t += dt; const sat = me.wheels && me.mode !== 'roll' || me.mode === 'row'; if (this.stale || this.lookKey !== a.hero.look || this.set !== s.slots || this.sat !== sat) { this.set = s.slots; this.sat = sat; this.dress(); } if (this.wall !== s.rack.length + s.rack.map(i => i.k).join()) this.hang(); const h = this.held, chop = me.act?.key === 'chop' ? s.slots.indexOf(a.sim.can('chop')) : -1; this.show(h, chop, me.act?.bed || me.act?.seat, me.cab);
  }
  // h: the one in his hand, chop: the one he works with. Lying or sitting he has them off his back
  // cab: in a car, where nothing taller than he is has room
  show(h, chop, sit, cab) {
    const q = this.q ??= new THREE.Quaternion(), one = this.one ??= new THREE.Quaternion(); this.hung.forEach((g, n) => { if (!g) return; g.g.visible = !this.a?.me?.bared; const here = g.g.visible && n !== h && n !== chop && !(n < 2 && (sit || cab && WEAPONS[g.k].top)) && !(g.board && (sit || cab)); if (g.board) g.strap.visible = here; g.m.visible = here; if (g.tube) g.tube.visible = !sit; if (n < 2) g.strap.visible = here; else g.g.quaternion.copy(one).slerp(q.copy(g.side.quaternion), g.board && !this.sat ? .16 : .72).multiply(g.turn); });
  }

  // ---------- pictures ----------
  // each thing is photographed once, from the side
  // p: which of its colours
  icon(k, p) {
    const pk = p ? k === 'pet' ? `pet:${p}` : `${k}::${p}` : k; if (this.pic[pk]) return this.pic[pk]; const { a } = this, r = a.gfx.r, W = 176, H = 72, sc = new THREE.Scene(), gun = WEAPONS[k]?.gun, g = WEAPONS[k] ? this.model(k, { p }) : a.carry.model(pk), turn = new THREE.Group(); turn.add(g); if (WEAPONS[k]?.board) turn.rotation.z = -1.15; else if (WEAPONS[k]?.play) turn.rotation.set(-.10, 0, PI); else if (WEAPONS[k] && !gun) turn.rotation.x = -.16; else if (gun) turn.rotation.x = -.05; else turn.rotation.y = -.5; sc.add(turn, new THREE.HemisphereLight(0xf2ead8, 0x7a6a58, 2.6)); const l = new THREE.DirectionalLight(0xfff0d8, 3.2); l.position.set(-2, 3, 1.5); sc.add(l); sc.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(turn, true), c = b.getCenter(V()), size = b.getSize(V()), w = max(size.z, size.y * W / H) * 1.06, h = w * H / W, cam = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, .1, 8); cam.position.set(c.x - 4, c.y + (LUGS[k] ? .9 : 0), c.z); cam.lookAt(c); const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 }), col = r.getClearColor(new THREE.Color()), al = r.getClearAlpha(), was = r.getRenderTarget(); const see = a.world.see.value, cut = see.clone(); see.set(1e6, 1e6, 0); r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(sc, cam); see.copy(cut); const px = new Uint8Array(W * H * 4); r.readRenderTargetPixels(rt, 0, 0, W, H, px); r.setRenderTarget(was); r.setClearColor(col, al); rt.dispose();
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), im = x.createImageData(W, H); for (let y = 0; y < H; y++) for (let i = 0; i < W * 4; i++) { const v = px[(H - 1 - y) * W * 4 + i]; im.data[y * W * 4 + i] = i % 4 === 3 ? v : 255 * (v / 255) ** (1 / 2.2); } x.putImageData(im, 0, 0); return this.pic[pk] = cv.toDataURL();
  }
  img(k, t) { return `<img src="${this.icon(k, k === 'pet' ? t?.c : /^(board|skate)$/.test(k) ? t?.p : 0)}" alt="" draggable="false">`; }
  // the boxes in the corner: what each key brings out
  quick() {
    const { a, S } = this, { sim, me, guns, carry } = a, at = me.weapon && sim.item ? sim.s.at : -1, lug = carry.lug, aid = this.aid && (this.aidT = (this.aidT || 0) - 1) > 0 ? this.aid : (this.aidT = 12, this.aid = a.fight.aid()), key = S.map((i, n) => i ? `${i.k}${i.p || ''}${i.m ?? ''}${WEAPONS[i.k].bow ? a.bows.kind(i) + a.bows.count(i) : WEAPONS[i.k].gun ? sim.n(WEAPONS[i.k].ammo) : ''}${i.e * 20 | 0}` : '-').join('|') + at + (at >= 0 ? guns.load > 0 ? 'r' : guns.jam ? 'j' : '' : '') + (lug ? lug.k + (lug.q || '') + carry.full(lug) : '') + (aid.id || '') + (aid.why ? +aid.bad : 2) + sim.n(aid.id || 'bandage'); if (key === this.bar) return; this.bar = key;
    const el = document.getElementById('quick'); el.innerHTML = (lug ? `<button class="lug" data-q="lug" aria-label="Put down the ${carry.name(lug)}"><kbd>${a.prefs.show('G')}</kbd>${this.img(lug.k, lug)}<span><b>${carry.name(lug).replace(/^./, c => c.toUpperCase())}</b><small>${kitOf(lug) ? `${KIT[kitOf(lug)].kg} kg` : carry.full(lug) || 'In both arms'}</small></span>${carry.name(lug).length > 11 ? '' : '<em>Put down</em>'}</button>` : '') + S.map((i, n) => { const W = i && WEAPONS[i.k]; return `<button class="q${n === at ? ' on' : ''}${i ? '' : ' none'}" data-q="${n}" aria-label="${n + 1}: ${W ? W.name : 'nothing'}, ${SLOTS[n][0].toLowerCase()}"><kbd>${n + 1}</kbd>${W ? `${this.img(i.k, i)}<b>${W.q || W.name.replace(/^9 mm |^Police |^Hunting (?=r)/, '').replace(/^./, c => c.toUpperCase())}</b>${W.bow ? `<span class="${a.bows.count(i)[2] ? '' : 'dry'}">${n === at && guns.load > 0 ? '…' : a.bows.count(i)[0]}<i>${a.bows.count(i)[1] === '' ? '' : '/' + a.bows.count(i)[1]}</i></span>` : W.gun ? `<span class="${i.m && !(n === at && guns.jam) ? '' : 'dry'}">${n === at && guns.load > 0 ? '…' : n === at && guns.jam ? '!' : i.m}<i>/${sim.n(W.ammo)}</i></span>` : ''}${i.e < .995 ? `<u style="width:${i.e * 100}%" class="${i.e < .3 ? 'low' : i.e < .6 ? 'mid' : ''}"></u>` : ''}` : `<b>${SLOTS[n][0]}</b>`}</button>`; }).join('') + (() => { const k = aid.id || 'bandage', c = sim.n(k); return `<button class="heal${aid.act ? ' want' : c ? '' : ' none'}" data-q="aid" aria-label="5: quick heal, ${ITEMS[k][0].toLowerCase()}, ${c}"><kbd>5</kbd><img src="${a.loot.pic(k)}" alt="" draggable="false"><b>${aid.act ? ITEMS[k][0].replace(/^Clean /, '').replace(/^./, c => c.toUpperCase()) : aid.bad ? 'Needs care' : 'Heal'}</b><span class="${aid.bad ? 'dry' : ''}">${c}</span></button>`; })();
  }
  // the weapons page of the bag
  page() {
    const { a, S } = this, { sim, me, carry } = a, s = sim.s, home = a.inside(me.p), info = i => { const W = WEAPONS[i.k]; return W.board ? `Hangs in a loop on his belt. In his hand it can be ridden, or swung: hits for ${W.dmg}, reaches ${W.reach.toFixed(1)} m` : `${W.bow ? a.bows.about(i) : W.gun ? `${i.m} of ${W.mag} loaded, ${sim.n(W.ammo)} spare. Hits for ${W.dmg}${W.pellets > 1 ? ` a pellet, ${W.pellets} pellets` : ''}, good to ${W.reach} m` : `Hits for ${W.dmg}, reaches ${W.reach.toFixed(1)} m`}. ${W.long || W.both ? 'Two hands' : 'One hand'}, ${Math.round(i.e * 100)}% sound`; }, busy = me.idle ? '' : 'disabled', b = (v, n, t, on) => `<button data-a="slot" data-k="${v}" data-v="${n}" class="${on ? 'on' : ''}" ${busy}>${t}</button>`;
    const spot = (n) => { const i = S[n], on = me.weapon && s.at === n; return `<div class="gun${on ? ' on' : ''}"><header><kbd>${n + 1}</kbd><span>${SLOTS[n][0]}</span></header>${i ? `${this.img(i.k, i)}<b>${WEAPONS[i.k].name}</b><small>${info(i)}</small><div class="chips">${b('hand', n, on ? 'Put away' : 'Take in hand', on)}${b('other', n, SLOTS[n][1] ? 'Other shoulder' : 'Other side')}${n > 1 && !WEAPONS[i.k].board ? b('bag', n, 'Put in the bag') : ''}${b('off', n, home && !WEAPONS[i.k].board ? 'Hang on the wall' : 'Put down')}</div>` : `<small>${n < 2 ? 'Free. Rifles, shotguns, axes, bats and other long things go here.' : 'Free. Pistols, knives, swords, batons, hand tools and a skateboard go here.'}</small>`}</div>`; };
    const row = (i, btn, d) => `<div class="gun row1">${this.img(i.k)}<div><b>${WEAPONS[i.k].name}</b><small>${info(i)}</small></div>${btn}</div>`, far = this.near(), ammo = AMMO.filter(k => sim.n(k) > 0);
    return `<div class="body"><h3>On him</h3>${[0, 1, 2, 3].map(spot).join('')}${far.length ? `<h3>Lying here</h3>${far.map((t, n) => row(t, b('pick', n, 'Pick up'))).join('')}` : ''}${sim.stash.length ? `<h3>In the bag</h3>${sim.stash.map((i, n) => row(i, b('wear', n, 'Wear'))).join('')}` : ''}<h3>On the garage wall</h3>${s.rack.length ? home ? s.rack.map((i, n) => row(i, b('take', n, 'Take'))).join('') : `<p>${s.rack.map(i => WEAPONS[i.k].name).join(', ')}. Go home to change weapons.</p>` : '<p>Nothing. What you hang up at home waits here.</p>'}<h3>Ammunition</h3>${ammo.length ? ammo.map(k => `<div class="kv"><span>${ITEMS[k][0]}</span><span>${sim.n(k)}</span></div>`).join('') : '<p>None.</p>'}</div>`;
  }
}
const lerp = (a, b, t) => a + (b - a) * t;
