// A base of his own, wherever that is: where he may build, what lies ready for it, who has power, what holds what up, and the building screen.
import * as THREE from 'three';
import { BUILD, ST, opens } from './build.js';
import { Plan, Maze, own } from './field.js';
import { JOIN } from './joinery.js';
import { ITEMS, LUGS } from './sim.js';
import { root } from './inside.js';
import { SKILLS, GRADES, grade } from './skills.js';
import { stage, partsOf } from './pieces.js';
const { hypot, min, max, abs, floor, sin, cos, PI } = Math, cap = s => s.replace(/^./, c => c.toUpperCase());
// how far from a crafting table he may build, how far a cable reaches, and how far he fetches planks from
export const REACH = 25, CABLE = 25, STORE = 14;
const SUN = 14, DRAW = { lamp: .10, ffridge: .16 };
export const TABS = [['build', 'Building'], ['def', 'Defence'], ['furn', 'Furniture'], ['app', 'Appliances'], ['craft', 'Crafting'], ['light', 'Lighting'], ['farm', 'Farming'], ['garage', 'Garage'], ['renew', 'Renovation']];
const TOOLS = [['fix', 'Mend'], ['up', 'Reinforce'], ['down', 'Take down']];
export class Estate {
  constructor(a) { Object.assign(this, { a, tab: 'build', find: '', pics: {}, t: 0, lights: [] }); a.city.built = a.base.field; a.base.fell = s => this.tumble(s); a.base.powered = s => this.power(s.x, s.z); a.base.more = () => this.lights; }
  get s() { return this.a.sim.s; }
  // ---------- ways through ----------
  // is anything built close to here?
  close(x, z, R = 9) { return !!this.a.base.field.n && !!this.a.base.near(x, z, R, own); }
  // ground: another way to tell whether a body fits on the plain ground there
  maze(doors, ground) { const { city } = this.a, F = this.a.base.field; let C = [], t = -1; return new Maze({ floor: (x, z, y) => city.floor(x, z, y), free: (x, z, y) => { const c = this.a.clock(); if (c !== t) { t = c; C = this.a.carry.circles(); } if (F.full(x, z, .24, y)) { if (!doors) return false; const s = this.a.base.near(x, z, .3, own, y); if (!s || !opens(s) || s.t === 'garage' || F.full(x, z, .24, y, s)) return false; } for (const [a, b, r] of C) if (hypot(a - x, b - z) < r + .2) return false; const g = city.land(x, z); return ground?.(x, z, y) ?? (y > g + .8 || city.free(x, z, .22, 1, 1)); } }); }
  // his own way to (tx, tz): the next step, or nothing where he can walk straight
  way(x, z, tx, tz) {
    const { a } = this, y = a.me.p.y; if (!this.close(x, z) && !this.close(tx, tz) || hypot(tx - x, tz - z) > 12) return null; if (!a.base.field.cross(x, z, tx, tz, 'walk', y, .2) && !a.carry.circles().some(([p, q, r]) => { const dx = tx - x, dz = tz - z, l = dx * dx + dz * dz || 1, k = max(0, min(1, ((p - x) * dx + (q - z) * dz) / l)); return hypot(x + dx * k - p, z + dz * k - q) < r + .2; })) return null;
    const M = this.mine ??= this.maze(1), k = [tx.toFixed(1), tz.toFixed(1), a.base.field.ver, a.sim.s.things.length].join(); if (this.mk !== k) { this.mk = k; M.flood(tx, tz, a.city.floor(tx, tz, y + .3)); } const s = M.step(x, z, y); if (!s) return null; const d = a.base.near(x, z, .75, s => own(s) && opens(s) && !s.o && s.t !== 'garage', y); if (d && a.base.field.cross(x, z, ...[s[0] + (s[0] - x), s[1] + (s[1] - z)], 'walk', y) === d) { a.base.toggle(d, a.base.sideOf(d, a.me.p)); a.snd.play('gate'); } return s;
  }
  // the way to him for somebody who hunts him: up his stairs, through the door he left open
  hunt(x, z, y) { const { a } = this, p = a.me.p; if (!this.near || hypot(x - p.x, z - p.z) > 12) return null; const M = this.theirs ??= this.maze(0), t = a.clock(); if (!(t - this.ht < .7) && (!M.to || hypot(M.to[0] - p.x, M.to[1] - p.z) > .4 || abs(M.to[2] - p.y) > .4 || this.hv !== a.base.field.ver)) { this.ht = t; this.hv = a.base.field.ver; M.flood(p.x, p.z, p.y); } return M.step(x, z, y); }
  // ---------- where ----------
  // a crafting table near enough to build by: true, or why not
  no(x = this.a.me.p.x, z = this.a.me.p.z) {
    const { a } = this, { net, city } = a; if (net.guest && city.inLot(x, z, 16)) return ''; if (city.inLot(x, z, 6)) return 'Not in a yard that belongs to somebody else';
    if (this.s.things.some(t => t.k === 'fbench' && hypot(t.x - x, t.z - z) < REACH) || a.base.list.some(s => s.t === 'garage' && s.lv > 3 && hypot(s.x - x, s.z - z) < REACH)) return ''; const q = a.shops.in, w = a.rooms.place; if (q && w && hypot(a.me.p.x - x, a.me.p.z - z) < REACH) return ''; return `No crafting table within ${REACH} metres`;
  }
  // ---------- what lies ready ----------
  // what is stored in the building he is in counts as if he had it all with him, and the tools kept there too: on every floor, in what he has built there and in what stood there.
  // So does what is in his own chests in the yard right around it, and the shelves of the garage. I: boxes of things, W: weapons and tools
  get stored() {
    const { a } = this, { city, me, sim, net, loot, rooms, joiner } = a, { x, z } = me.p, S = this.s, I = [], W = [], put = (i, w) => { if (i && !I.includes(i)) I.push(i); if (w?.length && !W.includes(w)) W.push(w); }, b = a.shops.in ? root(a.shops.in) : this.beside(x, z), M = b ? null : this.mass(x, z);
    for (const t of S.things) { const u = JOIN[t.k]?.use; if (u !== 'keep' && u !== 'cool' || joiner.shut(t)) continue; const q = S.box['j' + t.id]; if (!q) continue; if (hypot(t.x - x, t.z - z) < STORE || b && hypot(t.x - x, t.z - z) < 90 && (r => r && root(r) === b)(city.room(t.x, t.z, .2, t.y + .3)) || M?.some(s => hypot(s.x - t.x, s.z - t.z) < 2.3)) put(q.i, q.w); }
    if (b) for (const k in S.box) { const n = k.indexOf('|'); if (n > 0 && k.slice(0, n).split('^')[0] === String(b.id)) put(S.box[k].i, S.box[k].w); }
    if (net.guest && city.inLot(x, z, 16)) { if (!sim.home) put(S.inv); put(null, S.rack); } return { I, W };
  }
  // his shelter, when he stands right outside it
  beside(x, z) { const d = this.s.den; if (!d || hypot(x - d.x, z - d.z) > 60) return null; for (const q of this.a.city.around(x, z, 14)) for (const s of q.shops) if (s.id === d.id && hypot(x - s.mx, z - s.mz) < (s.mr || 6) + 5) return s; return null; }
  // all that hangs together with what he has built around him
  mass(x, z) {
    const { base } = this.a, key = [base.field.ver, base.list.length, floor(x / 2), floor(z / 2)].join(); if (this.massK === key) return this.massL; this.massK = key; const L = base.list.filter(s => own(s) && s.p === undefined && hypot(s.x - x, s.z - z) < 60), on = [], todo = L.filter(s => hypot(s.x - x, s.z - z) < 2.6), seen = new Set(todo);
    while (todo.length) { const s = todo.pop(); on.push(s); for (const o of L) if (!seen.has(o) && hypot(o.x - s.x, o.z - s.z) < 2.3) { seen.add(o); todo.push(o); } } return this.massL = on;
  }
  // ---------- what he knows ----------
  // why he cannot make this yet, or nothing
  secret(k) { const J = BUILD[k] || JOIN[k], { sim } = this.a; if (!J.at0 && (BUILD[k] || J.known)) return ''; if (this.s.know?.[k] || J.at0 && sim.skill('build') >= J.at0) return ''; return `${J.at0 ? `Comes with carpentry (${GRADES[grade(J.at0)].toLowerCase()}), from a magazine` : 'From a magazine'}${JOIN[k] ? ' or from taking one apart' : ''}`; }
  // what a magazine shows him: one thing he did not know, now and then
  read() { const L = [...Object.keys(BUILD), ...Object.keys(JOIN)].filter(k => !BUILD[k]?.hidden && this.secret(k)); if (!L.length || Math.random() > .55) return ''; const k = L[Math.random() * L.length | 0]; (this.s.know ??= {})[k] = 1; return this.name(k).toLowerCase(); }
  name(k) { return BUILD[k]?.name || LUGS[k].n; }
  // ---------- what holds what ----------
  // why it cannot be taken down just yet, or nothing
  load(s) {
    if (!own(s) || s.p === 0) return ''; const { list } = this.a.base, B = BUILD[s.t]; if (!B.at || !B.hold && !B.flat) return ''; const P = new Plan(list, s.x, s.z, .5), q = P.L?.find(q => q.s === s); if (!q) return ''; P.L = P.L.filter(o => o.s !== s);
    if (B.hold) return P.L.some(o => o.B.at === 'cell' && abs(o.y - q.y - ST) < .5 && hypot(o.u - q.u, o.v - q.v) < 4.6 && !o.s.leg && !P.held(o.u, o.v, o.y)) ? 'It carries what is above it' : '';
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (P.line(q.u + i, q.v + j, q.y) && !P.cell(q.u + i * 2, q.v + j * 2, q.y)) return 'Take down what stands on it first'; if (P.L.some(o => o.s.t === 'stairs' && abs(o.y - q.y) < .5 && hypot(o.u - q.u, o.v - q.v) < 1.2)) return 'Take the stairs off it first'; return P.L.some(o => o.B.at === 'cell' && abs(o.y - q.y) < .5 && !o.s.leg && hypot(o.u - q.u, o.v - q.v) < 6 && !P.held(o.u, o.v, o.y)) && !s.leg ? 'It carries the piece beside it' : '';
  }
  // a wall is gone: what it held comes down
  tumble(at) {
    const { a } = this, { base, fx, snd, sim, me } = a; if (!own(at)) return; let any = 0; for (let n = 0; n < 12; n++) { const P = new Plan(base.list, at.x, at.z, 9), L = P.L?.filter(o => o.B.at === 'cell' && !o.s.leg && !P.held(o.u, o.v, o.y)) || []; if (!L.length) break; for (const o of L) { any = 1; fx.burst('wood', o.s.x, o.s.y - .2, o.s.z, 0, 0, 18, 1); if (hypot(me.p.x - o.s.x, me.p.z - o.s.z) < 1.3 && me.p.y < o.s.y - 1 && !me.dead) sim.hurt(.10); base.remove(o.s); } }
    for (const s of base.list.filter(s => own(s) && BUILD[s.t].at === 'edge' && hypot(s.x - at.x, s.z - at.z) < 9 && s.y > a.city.land(s.x, s.z) + 1.6)) { const P = new Plan(base.list, s.x, s.z, .5), q = P.L?.find(q => q.s === s); if (q && !P.L.some(o => o.B.at === 'cell' && abs(o.y - q.y) < .5 && hypot(o.u - q.u, o.v - q.v) < 1.2)) { any = 1; base.remove(s); } } if (any) { snd.play('crash'); a.horde.noise(at.x, at.z, 30, .1, 'something falling'); a.toast('Nothing holds it any more, and it all comes down.', 1); }
  }
  // ---------- power ----------
  power(x, z) { const { a } = this, g = this.s.gen; if (g.on && a.city.inLot(x, z, 12)) return true; return this.s.things.some(t => t.k === 'fsolar' && t.e > .02 && hypot(t.x - x, t.z - z) < CABLE); }
  // the hours that pass: the sun on the panels, what burns, what keeps cool, what the rain fills
  tick(h) {
    const { a } = this, { net, weather, city } = a, s = this.s, H = (s.min / 60) % 24, day = max(0, sin((H - 6) / 13 * PI)) * (H > 6 && H < 19 ? 1 : 0), n = weather.now || {}, mine = t => net.first(t.x, t.z);
    for (const t of s.things) { const J = JOIN[t.k]; if (!J?.use || !mine(t)) continue; const dry = () => city.room(t.x, t.z, 0, t.y) || a.base.field.cover({ x: t.x, y: t.y, z: t.z }) || a.inside(t);
      if (J.use === 'power') { if (!dry()) t.e = min(SUN, (t.e || 0) + h * day * 1.15 * (1 - .72 * (n.cloud || 0))); for (const p of a.base.list) if (p.t === 'lamp' && own(p) && p.p === undefined && !day && hypot(p.x - t.x, p.z - t.z) < CABLE) t.e = max(0, (t.e || 0) - h * DRAW.lamp); for (const p of s.things) if (p.k === 'ffridge' && hypot(p.x - t.x, p.z - t.z) < CABLE) t.e = max(0, (t.e || 0) - h * DRAW.ffridge); t.e = +(t.e || 0).toFixed(3); }
      if (J.use === 'stove' && t.f > 0) { t.f = max(0, +(t.f - h * (t.k === 'ffire' && n.rain > .3 && !dry() ? 3 : 1)).toFixed(3)); } if (J.use === 'light' && t.on) { t.f = max(0, +((t.f || 0) - h).toFixed(3)); if (!t.f) t.on = 0; }
      if (J.use === 'tank' && n.rain > .05 && !n.snow && !dry()) t.l = min(J.max, +((t.l || 0) + h * n.rain * 6).toFixed(2));
      if (J.use === 'cool' && this.power(t.x, t.z)) this.chill(s.box['j' + t.id]?.i, t, h);
    } if (s.gen.on && net.guest && net.first(0, 0)) this.chill(s.inv, s.gen, h);
  }
  // a meal in a cold place ages four times slower: the hour it was made moves on with the clock
  chill(o, t, h) { if (!o) return; t.c = (t.c || 0) + h * .75; const n = floor(t.c * 2); if (!n) return; t.c = +(t.c - n / 2).toFixed(3); for (const k of Object.keys(o)) if (k.startsWith('meal.')) { const p = k.split('.'); p[2] = +p[2] + n; const q = p.join('.'); if (q !== k) { o[q] = (o[q] || 0) + o[k]; delete o[k]; } } }
  // fires and lanterns of his that burn, for warmth, light and flames
  update(dt) { if ((this.t -= dt) > 0) return; this.t = .3; const { a } = this, { x, z } = a.me.p; this.near = this.close(x, z); const L = this.lights = []; for (const t of this.s.things) { const u = JOIN[t.k]?.use; if (u !== 'stove' && u !== 'light') continue; const on = u === 'stove' ? t.f > 0 : t.on; if (on && abs(t.x - x) < 40 && abs(t.z - z) < 40) L.push({ t: u === 'light' ? 'flant' : t.k, x: t.x, y: t.y, z: t.z, open: t.k === 'ffire', hot: u === 'stove' }); } }
  // how near a fire of his: 1 an open one, .4 a stove, R: anywhere that far
  heat(p, R = 3.2) { let h = 0; for (const l of this.lights) if (l.hot && hypot(l.x - p.x, l.z - p.z) < R && abs(l.y - p.y) < 2.4) h = max(h, l.open ? 1 : .4); return h; }
  // ---------- pictures ----------
  pic(k) {
    if (this.pics[k]) return this.pics[k]; const { a } = this, r = a.gfx.r, W = 128; const S = this.studio ??= (() => { const sc = new THREE.Scene(), l = new THREE.DirectionalLight(0xfff0d8, 2.6); l.position.set(-2, 3.6, 2.6); sc.add(new THREE.HemisphereLight(0xf2ead8, 0x8a7a68, 2.2), l); return { sc, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 60), rt: new THREE.WebGLRenderTarget(W, W, { samples: 4 }) }; })(), g = new THREE.Group();
    if (BUILD[k]) { const m = a.base.mats, put = (l, x = 0, q = 1) => { for (const [n, geo] of l) { const o = new THREE.Mesh(geo, m[n]); o.position.x = x; o.scale.x = q; g.add(o); } }, lv = k === 'garage' ? 4 : 1; put(stage(k, lv, partsOf(k, lv, 0)[0], 0)); for (const [n, x, q] of { gate: [['leaf', -.87, 1]], hdoor: [['hleaf', -.49, 1]], dgate: [['dleaf', -1.86, 1], ['dleaf', 1.86, -1]] }[k] || []) put(stage(n, 1, partsOf(n, 1, 0)[0], 0), x, q); } else g.add(a.carry.model(k, { k }));
    S.sc.add(g); g.rotation.y = -.5; g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()), P = [0, 1, 2, 3, 4, 5, 6, 7].map(i => new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z)); S.cam.position.copy(c).add(new THREE.Vector3(0, 12, 24)); S.cam.lookAt(c); S.cam.updateMatrixWorld(true); let m = 0; for (const p of P) { p.applyMatrix4(S.cam.matrixWorldInverse); m = max(m, abs(p.x), abs(p.y)); } m *= 1.02; Object.assign(S.cam, { left: -m, right: m, top: m, bottom: -m }); S.cam.updateProjectionMatrix();
    const see = a.world.see.value.clone(); a.world.see.value.set(1e6, 1e6, 0); const col = r.getClearColor(new THREE.Color()), al = r.getClearAlpha(), was = r.getRenderTarget(), sh = r.shadowMap.enabled; r.setRenderTarget(S.rt); r.setClearColor(0, 0); r.clear(); r.render(S.sc, S.cam); const px = new Uint8Array(W * W * 4); r.readRenderTargetPixels(S.rt, 0, 0, W, W, px); r.setRenderTarget(was); r.setClearColor(col, al); a.world.see.value.copy(see); S.sc.remove(g);
    const cv = document.createElement('canvas'); cv.width = cv.height = W; const x = cv.getContext('2d'), im = x.createImageData(W, W); for (let y = 0; y < W; y++) for (let i = 0; i < W * 4; i++) { const v = px[(W - 1 - y) * W * 4 + i]; im.data[y * W * 4 + i] = i % 4 === 3 ? v : 255 * (v / 255) ** (1 / 2.2); } x.putImageData(im, 0, 0); return this.pics[k] = cv.toDataURL();
  }
  // ---------- the building screen ----------
  all(tab) { const o = []; for (const k in BUILD) if (!BUILD[k].hidden && (!tab || BUILD[k].tab === tab)) o.push(k); for (const k in JOIN) if (!tab || (JOIN[k].tab || 'furn') === tab) o.push(k); return o; }
  cost(c) { const { sim } = this.a; return Object.entries(c).map(([k, n]) => { const h = sim.n(k); return `<span class="${h < n ? 'no' : ''}">${n} × ${ITEMS[k][0].toLowerCase()}${h < n ? ` (${h})` : ''}</span>`; }).join(', '); }
  card(k) {
    const { a } = this, B = BUILD[k], J = JOIN[k], c = B ? B.lv[0].cost : J.need, why = this.secret(k), can = !why && a.sim.has(c), tool = J && !J.bare && !a.joiner.tool ? 'Needs a screwdriver or a tool roll' : '';
    return `<button class="card${why ? ' dim' : can ? '' : ' short'}" data-a="plan" data-v="${k}" ${why ? 'disabled' : ''}><img src="${this.pic(k)}" alt=""><b>${this.name(k)}</b><small>${this.cost(c)}</small><span class="say">${why || tool || `${B ? B.note : J.note}.`}</em></button>`;
  }
  page() {
    const { a } = this, no = this.no(), f = this.find.trim().toLowerCase(), L = f ? this.all().filter(k => (this.name(k) + ' ' + (BUILD[k]?.note || JOIN[k].note)).toLowerCase().includes(f)) : this.all(this.tab), far = this.stored.I.filter(i => Object.keys(i).length).length;
    return `<div class="tabs small">${TABS.map(([k, n]) => `<button data-a="btab" data-v="${k}" class="${!f && this.tab === k ? 'on' : ''}">${n}</button>`).join('')}</div><div class="find"><input id="bfind" type="search" placeholder="Search everything he can build" value="${this.find.replace(/"/g, '&quot;')}" aria-label="Search"><div class="chips">${TOOLS.map(([k, n]) => `<button data-a="raise" data-v="${k}">${n}</button>`).join('')}</div></div>
      <div class="body" data-s="build">${!f && this.tab === 'renew' ? a.renew.page() : `<p class="where${no ? ' no' : ''}">${no ? `${no}. Build one first: it is under Crafting. Furniture needs none.` : `Close enough to a crafting table to build.${far ? ' What is stored in this building counts too, on every floor.' : ''}`}</p><div class="cards">${L.map(k => this.card(k)).join('') || '<p>Nothing by that name.</p>'}</div>`}</div>`;
  }
  wire(P) { P.addEventListener('input', e => { if (e.target.id !== 'bfind') return; this.find = e.target.value; const at = e.target.selectionStart; this.a.redraw(); const i = document.getElementById('bfind'); i?.focus(); i?.setSelectionRange(at, at); }); P.addEventListener('keydown', e => { if (e.target.id === 'bfind') { e.stopPropagation(); if (e.key === 'Escape') e.target.blur(); } }); }
  click(k, v) { if (k === 'renew') this.a.renew.click(v); else if (k === 'btab') { this.tab = v; this.find = ''; this.a.redraw(); } else this.a.builder.start(v); }
}
