// Furniture that comes apart with a screwdriver, and what he learns by it: how the piece is made, so that he can build it again anywhere.
// What he builds stands where he puts it. He can sit on it, sleep in it, keep things in it, work at it, carry it off or unscrew it again. The bedroll he lies on belongs here too.
import * as THREE from 'three';
import { box, rbox, rod } from './geo.js';
import { LUGS, WEAPONS, listed } from './sim.js';
import { CLOTH } from './look.js';
import { apart, wornIn } from './garb.js';
import { aisle } from './goods.js';
import { PEER } from './anims.js';
const { sin, cos, abs, min, max, hypot, atan2, ceil, PI } = Math, cap = s => s.replace(/^./, c => c.toUpperCase());
// use: what it is for. need: what goes into it. t: seconds. note: a word on it
export const JOIN = {
  fchair: { use: 'sit', need: { plank: 2, screw: 8 }, t: 9, note: 'Somewhere to sit and eat' },
  flow: { need: { plank: 2, screw: 6 }, t: 8, note: 'Things can stand on it' },
  ftable: { need: { plank: 4, screw: 10 }, t: 13, note: 'Things can stand on it' },
  fshelf: { use: 'keep', need: { plank: 4, screw: 12 }, t: 14, note: 'Keeps his things. Everyone can reach them' },
  fchest: { use: 'keep', need: { plank: 5, screw: 14 }, t: 17, note: 'Keeps his things' },
  farm: { use: 'sit', need: { plank: 3, screw: 10, rag: 5 }, t: 16, note: 'The best seat there is' },
  fbed: { use: 'sleep', need: { plank: 5, screw: 14, linen: 1, rag: 4 }, t: 20, note: 'Sleep in it. Too big to carry in one piece' },
  fwrack: { use: 'keep', known: 1, need: { plank: 2, screw: 8, nails: 6 }, t: 11, most: 6, note: 'Hangs on a wall. Six weapons, the long ones too, where everyone can see them' },
  fcab: { use: 'keep', need: { sheet: 3, scrap: 4, screw: 16 }, t: 26, most: 12, long: 6, note: 'Takes long guns and can be locked. Too big to carry' },
  fbench: { use: 'work', need: { plank: 6, screw: 16, scrap: 2 }, t: 22, note: 'Everything he makes at the bench at home, he can make here. Too big to carry' },
};
// which pieces of furniture show him how what is made
const SHOWS = { h_books: ['fshelf'], pantry: ['fshelf'], chest: ['fchest'], ward: ['fchest'], drawer: ['fchest'], shoes: ['fshelf'], gon: ['fshelf'], table: ['ftable', 'fchair'], sdesk: ['ftable', 'fchair'], desk: ['ftable'], low: ['flow'], night: ['flow'], tv: ['flow'], sofa: ['farm'], arm: ['farm'], wait: ['fchair'], dbed: ['fbed'], bed: ['fbed'], bunk: ['fbed'], bench: ['fbench'], locker: ['fcab'] };
export const shows = f => SHOWS[f.t] || SHOWS[aisle(f).t] || [];
// everything comes out whole, and that is enough to build the same thing again. Y: what is left of it when it is broken up
export function whole(f, Y) {
  const o = { ...Y }; if (o.nails) { o.screw = ceil(o.nails * 1.5); delete o.nails; } const n = {}; for (const k of shows(f)) for (const i in JOIN[k].need) if (i !== 'linen') n[i] = (n[i] || 0) + JOIN[k].need[i]; for (const i in n) o[i] = max(o[i] || 0, n[i]); return o;
}
const legs = (k, m, w, d, h, t = .045) => { for (const x of [1, -1]) for (const z of [1, -1]) k.add(m, box(t, h, t, x * (w / 2 - t / 2), h / 2, z * (d / 2 - t / 2))); };
const planks = (k, m, n, w, d, y, t = .024) => { for (let i = 0; i < n; i++) k.add(m, box(w, t, d / n - .006, 0, y, -d / 2 + d / n * (i + .5))); };
// plain work from planks: the origin on the floor in the middle, the front towards +Z
export const PIECESHAPE = {
  fchair: k => { legs(k, 'wood', .42, .42, .44); for (const x of [1, -1]) k.add('wood', box(.045, .46, .035, x * .1875, .66, -.1925, -.06)); planks(k, 'ply', 3, .43, .43, .452); for (const y of [.66, .80]) k.add('ply', box(.40, .075, .018, 0, y, -.198 - (y - .6) * .05, -.06)); for (const z of [.18, -.18]) k.add('wood', box(.34, .035, .022, 0, .22, z)); for (const x of [.18, -.18]) k.add('wood', box(.022, .035, .34, x, .16, 0)); },
  flow: k => { legs(k, 'wood', .80, .44, .38); planks(k, 'ply', 3, .84, .48, .392); for (const z of [.17, -.17]) k.add('wood', box(.72, .05, .022, 0, .345, z)); k.add('ply', box(.74, .016, .36, 0, .13, 0)); },
  ftable: k => { legs(k, 'wood', 1.10, .66, .72, .06); planks(k, 'ply', 5, 1.18, .72, .734, .028); for (const z of [.28, -.28]) k.add('wood', box(.98, .08, .024, 0, .675, z)); for (const x of [.50, -.50]) k.add('wood', box(.024, .08, .54, x, .675, 0)); k.add('wood', box(.98, .045, .03, 0, .20, 0), box(.03, .045, .56, .505, .20, 0), box(.03, .045, .56, -.505, .20, 0)); },
  fshelf: k => { for (const x of [1, -1]) k.add('wood', box(.026, 1.15, .30, x * .397, .575, 0)); for (const y of [.07, .42, .77, 1.135]) k.add('ply', box(.77, .024, .29, 0, y, 0)); for (const y of [.18, .5, .82, 1.06]) k.add('ply', box(.80, .10, .012, 0, y, -.147)); },
  fchest: k => { k.add('wood', box(.86, .02, .46, 0, .84, 0), box(.024, .80, .43, .408, .43, 0), box(.024, .80, .43, -.408, .43, 0), box(.80, .78, .014, 0, .43, -.21), box(.80, .05, .42, 0, .045, 0)); k.add('dark', box(.79, .74, .39, 0, .44, -.012)); for (const y of [.20, .45, .70]) { k.add('ply', box(.775, .225, .022, 0, y, .204)); for (const x of [.2, -.2]) k.add('dark', rod([x - .05, y, .232], [x + .05, y, .232], .008, .008, 6), box(.012, .012, .02, x - .045, y, .222), box(.012, .012, .02, x + .045, y, .222)); } },
  farm: k => { legs(k, 'wood', .74, .70, .16, .06); k.add('olive', rbox(.60, .17, .62, .04, 0, .36, .03), rbox(.60, .52, .15, .05, 0, .66, -.27, -.16)); k.add('wood', box(.72, .12, .68, 0, .21, 0)); for (const x of [1, -1]) { k.add('wood', box(.05, .36, .05, x * .345, .40, .30), box(.05, .42, .05, x * .345, .42, -.28)); k.add('ply', rbox(.10, .035, .68, .012, x * .345, .60, 0)); } k.add('leather', rbox(.44, .06, .10, .02, 0, .86, -.245, -.16)); },
  fbed: k => { for (const x of [1, -1]) for (const [z, h] of [[-.96, .86], [.96, .50]]) k.add('wood', box(.07, h, .07, x * .44, h / 2, z)); for (const x of [1, -1]) k.add('wood', box(.028, .15, 1.88, x * .45, .29, 0)); for (const y of [.55, .74]) k.add('ply', box(.82, .13, .022, 0, y, -.96)); k.add('ply', box(.82, .16, .022, 0, .36, .96)); for (let i = 0; i < 9; i++) k.add('ply', box(.86, .018, .10, 0, .33, -.80 + i * .20)); k.add('cream', rbox(.86, .13, 1.86, .035, 0, .41, 0)); k.add('white', rbox(.56, .09, .32, .04, 0, .51, -.72)); k.add('olive', rbox(.90, .035, 1.18, .016, 0, .478, .34), box(.012, .16, 1.16, .452, .41, .34), box(.012, .16, 1.16, -.452, .41, .34)); },
  fwrack: k => { for (const x of [.40, -.40]) k.add('wood', box(.07, 1.24, .028, x, 1.14, -.062)); for (const y of [.60, 1.68]) k.add('ply', box(1.14, .09, .022, 0, y, -.040)); for (let i = 0; i < 6; i++) for (const x of [.40, -.40]) k.add('dark', rod([x, .74 + i * .17, -.05], [x, .752 + i * .17, .060], .007, .007, 6), rod([x, .752 + i * .17, .060], [x, .775 + i * .17, .064], .007, .006, 6)); },
  fcab: k => { k.add('dark', box(.70, 1.68, .012, 0, .88, -.198), box(.70, .02, .38, 0, 1.40, -.01)); k.add('steel', box(.74, .06, .42, 0, .03, 0), box(.74, .03, .42, 0, 1.745, 0), ...[1, -1].map(x => box(.018, 1.69, .42, x * .361, .885, 0))); for (const x of [1, -1]) { k.add('steel', box(.035, 1.64, .020, x * .335, .89, .205), box(.030, 1.64, .020, x * .017, .89, .205)); for (const y of [.09, .60, 1.39, 1.70]) k.add('steel', box(.33, .035, .020, x * .175, y, .205)); for (let i = 1; i < 4; i++) k.add('steel', rod([x * (.017 + i * .080), .09, .205], [x * (.017 + i * .080), 1.70, .205], .0055, .0055, 6)); } k.add('brass', box(.05, .065, .028, 0, .98, .226)); k.add('chrome', rod([-.014, 1.01, .230], [-.014, 1.045, .230], .005, .005, 6), rod([.014, 1.01, .230], [.014, 1.045, .230], .005, .005, 6), rod([-.014, 1.045, .230], [.014, 1.045, .230], .005, .005, 6)); },
  fbench: k => { legs(k, 'wood', 1.42, .60, .86, .085); planks(k, 'ply', 4, 1.56, .68, .885, .05); for (const z of [.25, -.25]) k.add('wood', box(1.26, .10, .035, 0, .80, z)); planks(k, 'ply', 3, 1.30, .54, .24); k.add('wood', box(1.50, .30, .022, 0, 1.06, -.325)); k.add('steel', rbox(.13, .10, .16, .012, .56, .96, .25), box(.13, .09, .03, .56, .975, .37), rod([.56, .95, .30], [.56, .95, .46], .012), rod([.49, .95, .455], [.63, .95, .455], .007)); k.add('red', rod([-.52, .925, .10], [-.52, .925, -.12], .013)); k.add('dark', box(.10, .035, .04, -.52, .928, -.14)); for (const x of [-.5, -.3, -.1]) k.add('steel', rod([x, .98, -.31], [x, 1.14, -.31], .008)); },
};
const SOFT = new THREE.MeshLambertMaterial({ color: 0xffffff }), mats = {}, soft = c => mats[c] ??= Object.assign(SOFT.clone(), { color: new THREE.Color(c) });
export const roll = t => { const c = CLOTH[apart(t.g || 'pack.roll.Olive').c] || '#4c5a38', g = new THREE.Group(), add = (m, ...L) => L.forEach(q => { const o = new THREE.Mesh(q, m); o.castShadow = o.receiveShadow = true; g.add(o); }), n = new THREE.Color(c); add(soft('#' + n.clone().multiplyScalar(.62).getHexString()), rbox(.70, .035, 1.90, .016, 0, .018, 0)); add(soft(c), rbox(.66, .05, 1.26, .024, 0, .058, .28), rbox(.30, .02, .16, .01, .16, .088, -.30, 0, .12)); add(soft('#b9b09a'), rbox(.60, .03, .50, .014, 0, .050, -.62)); add(soft('#' + n.lerp(new THREE.Color('#8a8578'), .5).getHexString()), rbox(.42, .085, .24, .04, 0, .092, -.76)); return g; };

export class Joiner {
  constructor(a) { this.a = a; }
  get s() { return this.a.sim.s; }
  // what he turns the screws with
  get tool() { const { sim } = this.a; return sim.n('driver') ? 'screwdriver' : sim.home || sim.n('roll') ? 'tool roll' : ''; }
  knows(k) { return !!(JOIN[k].known || this.s.know?.[k]); }
  get known() { return Object.keys(JOIN).filter(k => this.knows(k)); }
  // one more look inside: what he did not know before
  learn(L) { const o = this.s.know ??= {}, n = L.filter(k => !o[k]); for (const k of n) o[k] = 1; return n.map(k => LUGS[k].n.toLowerCase()); }
  told(L) { return L.length ? ` He has seen how a ${L.join(' and a ')} ${L.length > 1 ? 'are' : 'is'} made, and can build ${L.length > 1 ? 'them' : 'one'}.` : ''; }
  id(t) { return t.id ??= 'f' + Math.random().toString(36).slice(2, 9); }
  key(t) { return 'j' + this.id(t); }
  // the friend who sits or lies on it
  by(t) { const { net } = this.a; return net.on && net.mates.find(p => p.on && p.card.bed && hypot(p.x - t.x, p.z - t.z) < .8)?.name || ''; }
  empty(t) { const b = this.s.box['j' + t.id]; return !b || this.a.loot.bare(b); }
  // ---------- building ----------
  // where it is going to stand: in front of him, its front towards him
  site(k) {
    const { a } = this, p = a.carry.place({ k }), K = LUGS[k]; if (!K.wall) return { ...p, a: a.me.yaw + PI };
    // flat against the wall he is facing
    const o = a.shops.in && !a.shops.in.base ? a.shops.in.a : 0, y = o + Math.round((a.me.yaw - o) / (PI / 2)) * PI / 2, X = sin(y), Z = cos(y), q = { x: a.me.p.x, z: a.me.p.z }; for (let i = 0; i < 32; i++) { const n = { x: q.x + X * .05, z: q.z + Z * .05 }, m = { ...n, y: a.me.p.y }; a.world.collide(m, K.r, []); if ((m.x - n.x) * X + (m.z - n.z) * Z < -.01) return [.45, 0, -.45].some(e => a.sight.ray(q.x + Z * e, q.z - X * e, X * .4, Z * .4) >= 1) ? { far: 1 } : hypot(q.x - a.me.p.x, q.z - a.me.p.z) < .3 ? { near: 1 } : { x: q.x, y: a.me.p.y, z: q.z, a: y + PI }; q.x = n.x; q.z = n.z; } return { far: 1 };
  }
  make(k) {
    const { a } = this, { sim, toast, me } = a, J = JOIN[k], n = LUGS[k].n.toLowerCase(); if (!this.knows(k)) return; if (!sim.has(J.need)) return toast(`Needs ${listed(J.need)}.`, 1); if (!this.tool) return toast('Needs a screwdriver or a tool roll.', 1); if (me.swim || me.mode !== 'free' && me.mode !== 'act') return toast('Not from here.', 1);
    a.closePanel(); if (me.mode === 'act') a.free(); if (a.carry.lug) a.carry.drop(); const p = this.site(k); if (p.far) return toast('It has to hang on a wall. Stand in front of one.', 1); if (p.near) return toast('Too close. A step back from the wall.', 1); if (hypot(p.x - me.p.x, p.z - me.p.z) < LUGS[k].d * .5) return toast('Not enough room in front of him.', 1);
    a.perform('kneel', { dur: J.t / sim.rate('build'), skill: 'build', kind: 'work', bar: `${cap(this.tool)}: building a ${n}`, end: () => { a.free(); if (!sim.has(J.need)) return; sim.take(J.need); const t = { k, x: +p.x.toFixed(2), y: +p.y.toFixed(3), z: +p.z.toFixed(2), a: +p.a.toFixed(3) }; this.id(t); this.s.things.push(t); sim.did('build', 3); sim.add('boredom', -.08); sim.add('sad', -.04); a.snd.play('done'); a.horde.noise(t.x, t.z, 5); toast(`The ${n} stands.${a.arms.left()}`); a.draw(); a.save(); } });
  }
  // ---------- what it is for ----------
  label(t) { const n = LUGS[t.k].n.toLowerCase(), u = t.k === 'bedroll' ? 'sleep' : JOIN[t.k]?.use; return u === 'sit' ? `Sit down on the ${n}` : u === 'sleep' ? t.k === 'bedroll' ? 'Sleep on the bedroll' : 'Sleep in the bed' : u === 'keep' ? this.shut(t) ? `The ${n} is locked` : t.k === 'fwrack' ? this.empty(t) ? 'Hang weapons on the rack' : 'Look over the weapon rack' : this.empty(t) ? `Put things in the ${n}` : `Look in the ${n}` : u === 'work' ? 'Craft at the workbench' : LUGS[t.k].fix ? '' : `Pick up the ${n}`; }
  // the point in front of it, and the way he faces there. back: from behind will do as well
  stand(t, back) { const { me } = this.a, K = LUGS[t.k], c = cos(t.a), s = sin(t.a), dx = me.p.x - t.x, dz = me.p.z - t.z, lx = dx * c - dz * s, lz = dx * s + dz * c, q = back && lz < 0 ? -1 : 1, x = max(-K.w / 2 + .2, min(K.w / 2 - .2, back ? lx : 0)), z = q * (K.d / 2 + .30); return [t.x + x * c + z * s, t.z - x * s + z * c, t.a + (q > 0 ? PI : 0)]; }
  side(t) { const { me } = this.a, K = LUGS[t.k], c = cos(t.a), s = sin(t.a), dx = me.p.x - t.x, dz = me.p.z - t.z, q = dx * c - dz * s < 0 ? -1 : 1, x = q * (K.w / 2 + .32); return [t.x + x * c, t.z - x * s, t.a - q * PI / 2]; }
  use(t) {
    const { a } = this, { me, sim, toast } = a, u = t.k === 'bedroll' ? 'sleep' : JOIN[t.k]?.use; if (!u) return LUGS[t.k].fix ? 0 : a.carry.lift(t);
    if (u === 'keep') return this.open(t); if (u === 'work') return a.go(this.stand(t), () => { a.free(); a.open('bench'); });
    const w = this.by(t); if (w) return toast(`${w} is there.`, 1); if (a.carry.lug) a.carry.drop(); const out = [me.p.x, me.p.z];
    if (u === 'sit') return a.go([t.x + sin(t.a) * .04, t.z + cos(t.a) * .04, t.a], () => a.perform('sit', { loop: 1, kind: 'sit', seat: 1, out, dy: t.k === 'farm' ? 0 : -.03 }), { ghost: 1 });
    const no = a.rooms.wary(); if (no) return toast(`${no}.`, 1); if (sim.s.needs.tired < .18) return toast('Not tired enough to sleep.'); a.go(this.side(t), () => { if (t.k === 'fbed' && a.shops.in && !a.shops.in.base) a.rooms.den(a.shops.in); a.perform('sleep', { loop: 1, kind: 'sleep', bed: [t.x, t.y + (t.k === 'bedroll' ? .075 : .475), t.z, t.a], out }); });
  }
  claim(t) { return { k: 'thing', id: t.id, n: t.k === 'bedroll' ? 'his bedroll' : 'the bed he built', st: () => this.side(t), at: () => [t.x, t.y + (t.k === 'bedroll' ? .075 : .475), t.z, t.a] }; }
  // a lock on it: whose it is. Alone, every lock is his own
  mine(t) { const { net } = this.a; return !net.on || t.lock === 1 || t.lock === net.name; }
  shut(t) { return !!t.lock && !this.mine(t); }
  lock(t, on) { const { a } = this; a.go(this.stand(t), () => { a.free(); if (!this.s.things.includes(t) || this.shut(t)) return; t.lock = on ? a.net.on ? a.net.name : 1 : 0; a.snd.play('ui'); a.toast(on ? `Locked. ${a.net.on ? 'Nobody else gets in without a crowbar.' : 'Only he has the key.'}` : 'Unlocked. Anyone can open it.'); a.save(); }); }
  force(t) { const { a } = this; a.go(this.stand(t), () => a.perform('search', { dur: 9, kind: 'work', bar: 'Crowbar: breaking the lock', end: () => { a.free(); if (!this.s.things.includes(t)) return; t.lock = 0; a.snd.play('lid'); a.horde.noise(t.x, t.z, 24); a.toast('The lock gives way. Everything for a long way round heard it.'); a.draw(); a.save(); } })); }
  // what may go in: a weapon t, or a thing id
  fits(k, b) { const J = JOIN[k], n = LUGS[k].n.toLowerCase(); return !J.most ? null : (t, id) => id ? k === 'fwrack' ? 'Only weapons hang on a rack.' : '' : b.w.length >= J.most ? `The ${n} is full.` : WEAPONS[t.k].long && J.long && b.w.filter(t => WEAPONS[t.k]?.long).length >= J.long ? `No room for another long one in the ${n}.` : ''; }
  // the weapons on a rack and behind the bars, where everybody sees them
  dress(g, t) {
    const L = (this.s.box['j' + t.id]?.w || []).filter(t => WEAPONS[t.k]), key = L.map(t => t.k).join(), { arms } = this.a, O = g.userData; if ((O.key || '') === key) return; O.key = key; O.arms?.removeFromParent(); const G = O.arms = new THREE.Group(); g.add(G); let n = 0, m = 0;
    for (const { k } of L) { const o = new THREE.Group(), q = arms.model(k), e = arms.ext[k]; q.position.z = -(e.a + e.b) / 2; o.add(q); if (t.k === 'fwrack') { o.rotation.y = PI / 2; o.position.set(0, .775 + n++ * .17, .025); } else if (WEAPONS[k].long) { o.rotation.x = -PI / 2; o.position.set(-.27 + n++ * .108, .075 + (e.b - e.a) / 2, .02); } else { if (m > 3) continue; o.rotation.set(0, PI / 2, 0); o.position.set(m % 2 ? .15 : -.15, 1.47, -.10 + (m >> 1) * .14); m++; } G.add(o); }
  }
  open(t, grab) { const { a } = this, { loot } = a, k = this.key(t), n = LUGS[t.k].n; if (this.shut(t)) return a.toast(`Locked. ${t.lock} has the key.`, 1); if (grab) loot.grab = 1; a.go(this.stand(t, t.k === 'fshelf'), () => { const b = loot.book(k, () => ({})); PEER.y = t.y - a.me.p.y + .8; PEER.z = .5; PEER.low = 0; loot.look({ key: k, name: n, i: b.i, w: b.w, tight: 1, fits: this.fits(t.k, b), none: 'Empty. Drag something across to keep it here.', shut: () => { if (loot.bare(b)) delete this.s.box[k]; a.save(); } }, 'peer', .4); }); }
  // hands on it: nobody else may have been quicker
  grab(t, then) { const { a } = this, { net } = a, go = () => { a.carry.lose(t); then(); a.draw(); a.save(); }; if (!this.s.things.includes(t)) return; if (!net.on) return go(); net.grab('things', t, ok => { if (ok) go(); else a.toast('Somebody else has it already.', 1); }); }
  // apart again: everything that went into it comes back
  pull(t) { const { a } = this, { sim } = a, J = JOIN[t.k], n = LUGS[t.k].n.toLowerCase(); a.go(this.stand(t, 1), () => a.perform('search', { dur: J.t * .6 / sim.rate('build'), skill: 'build', kind: 'work', bar: `${cap(this.tool)}: taking the ${n} apart`, end: () => { a.free(); if (!this.empty(t)) return a.toast('Empty it first.', 1); this.grab(t, () => { sim.give(J.need); a.snd.play('set'); a.toast(`${cap(listed(J.need))}.${a.arms.left()}${this.told(this.learn([t.k]))}`); }); } })); }
  // everything a right click offers on a piece he or a friend has built
  menu(t, add, up, say) {
    const { a } = this, { sim } = a, K = LUGS[t.k], J = JOIN[t.k], tool = this.tool, full = this.empty(t) ? '' : 'Empty it first', w = this.a.rooms.wary();
    if (t.k === 'bedroll') { add('Sleep on it', () => this.use(t), { no: w || (sim.s.needs.tired < .18 ? 'Not tired enough' : '') }); a.death.offer(add, this.claim(t)); add('Roll it up', () => this.rollUp(t), { sub: wornIn(a.look(), 'pack') ? 'Goes into his bag' : 'Goes on his back' }); return 'Something to sleep on, anywhere'; }
    if (J.use === 'sit') { add('Sit down', () => this.use(t), { sub: 'Rests him and lifts his mood' }); for (const e of a.edible(2)) add(`Sit down and ${e.v} the ${e.n}`, () => { this.use(t); const go = () => { if (a.me.act?.seat) a.consume(e.k); else if (a.me.mode !== 'free') setTimeout(go, 120); }; setTimeout(go, 120); }, { sub: 'Better than standing up' }); }
    if (J.use === 'sleep') { add('Sleep', () => this.use(t), { no: w || (sim.s.needs.tired < .18 ? 'Not tired enough' : '') }); a.death.offer(add, this.claim(t)); } const bar = this.shut(t); if (bar) add('Break the lock', () => this.force(t), { sub: 'Crowbar, 9 seconds. The whole street hears it', no: sim.worn('crowbar') ? '' : 'Needs a crowbar' }); else if (J.use === 'keep') { add(full ? 'Look inside' : 'Put things in', () => this.open(t)); if (full) add('Take everything', () => this.open(t, 1)); if (t.k === 'fcab') add(t.lock ? 'Unlock it' : 'Lock it', () => this.lock(t, !t.lock), { sub: t.lock ? 'Then anyone can open it' : 'Then only he can open it' }); }
    if (J.use === 'work') { add('Work at it', () => this.use(t)); for (const r of a.recipes().slice(0, 5)) add(`Make: ${r.name.toLowerCase()}`, () => a.craft(r), { sub: listed(r.need) }); }
    if (!K.fix) add(say('pick it up'), up(), { sub: `${K.kg[0]} kg, both arms`, no: full }); add('Unscrew it', () => this.pull(t), { sub: `${cap(listed(J.need))}. Hardly a sound`, no: bar ? 'It is locked' : full || (tool ? '' : 'Needs a screwdriver or a tool roll') }); return t.lock ? bar ? `Locked by ${t.lock}` : 'Locked. He has the key' : J.note;
  }
  // ---------- furniture that was already there ----------
  choice(s, f, Y, add) { const { a } = this, { sim } = a, W = whole(f, Y), L = shows(f), n = L.filter(k => !this.knows(k)).map(k => LUGS[k].n.toLowerCase()), tool = this.tool; add('Unscrew it', () => a.uses.at(s, f, `${cap(tool)}: taking the ${aisle(f).n} apart`, 13, () => { a.uses.gone(s, f); sim.give(W); a.snd.play('set'); a.horde.noise(a.me.p.x, a.me.p.z, 4); a.toast(`${cap(listed(W))}.${a.arms.left()}${this.told(this.learn(L))}`); }, 'search'), { sub: `${cap(listed(W))}. ${n.length ? `Shows him how to build a ${n.join(' and a ')}` : 'Hardly a sound'}`, no: !a.uses.bare(s, f) ? 'Empty it first' : tool ? '' : 'Needs a screwdriver or a tool roll' }); }
  // ---------- the bedroll ----------
  // from: 'worn' for the one on his back, otherwise the box it lies in
  layOut(id, from) {
    const { a } = this, { me, toast, sim } = a, take = () => { if (from === 'worn') { if (wornIn(a.look(), 'pack') !== id) return 0; a.restyle({ pack: 'none' }); return 1; } const o = a.dress.from(from); if (!o?.[id]) return 0; if (!--o[id]) delete o[id]; if (from === 'box') a.loot.took(); return 1; }; if (me.swim) return toast('Not in the water.', 1); if (me.mode !== 'free' && !(me.mode === 'act' && a.panel)) return toast('Not from here.', 1);
    if (!take()) return; a.closePanel(); if (me.mode === 'act') a.free(); if (a.carry.lug) a.carry.drop(); const p = this.site('bedroll'), t = { k: 'bedroll', g: id, x: +p.x.toFixed(2), y: +p.y.toFixed(3), z: +p.z.toFixed(2), a: +(me.yaw + PI / 2).toFixed(3) }; this.id(t); let done = 0; const put = () => { if (done) return; done = 1; this.s.things.push(t); a.reach.t = 0; a.save(); };
    a.perform('kneel', { dur: 2.2, kind: 'work', bar: 'Laying out the bedroll', off: put, end: () => { put(); a.snd.play('rustle'); a.free(); toast(sim.s.needs.tired < .18 ? 'The bedroll is down. He is not tired yet.' : 'The bedroll is down.'); a.draw(); } });
  }
  rollUp(t) { const { a } = this, g = t.g || 'pack.roll.Olive'; a.go(this.side(t), () => a.perform('kneel', { dur: 2.4, kind: 'work', bar: 'Rolling up the bedroll', end: () => { a.free(); if (this.by(t)) return a.toast(`${this.by(t)} is lying on it.`, 1); this.grab(t, () => { a.snd.play('rustle'); const { v, c } = apart(g); if (!wornIn(a.look(), 'pack')) { a.restyle({ pack: v, packCol: c }); a.toast('The bedroll is on his back.'); } else { a.dress.keep(g); a.toast('The bedroll is in his bag.'); } }); } })); }
  // a bench close enough to make things at
  get place() { const { me } = this.a, t = this.s.things.find(t => t.k === 'fbench' && hypot(t.x - me.p.x, t.z - me.p.z) < 2.4 && abs(t.y - me.p.y) < 1); return t ? this.stand(t) : null; }
  // the list of what he knows, for the building screen
  page(row) { const { sim } = this.a, L = this.known, tool = this.tool; return L.map(k => row(k, LUGS[k].n, JOIN[k].need, `${JOIN[k].note}.`, tool ? '' : 'Needs a screwdriver or a tool roll')).join('') + (L.length < 4 ? '<p>Take a piece of furniture apart with a screwdriver and he learns how it is made. Then he can build it anywhere.</p>' : ''); }
}
