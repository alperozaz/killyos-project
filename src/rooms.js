// What the furniture does, in any building: beds to sleep in, seats, taps, stoves, radios, books and workbenches, a front door that shuts, and the place he calls his shelter.
import { aisle, chairs, SHUT } from './goods.js';
import { local as toLocal, global as toWorld } from './shops.js';
import { listed, ITEMS, WOUNDS } from './sim.js';
import { root, solids, flight, footing, mark, boxOf, up, FH } from './inside.js';
const { min, max, abs, hypot, floor, ceil, round, atan2, sin, cos, PI } = Math, H = (a, b = 0, c = 0) => { const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return v - floor(v); }, NONE = {}, cap = s => s.replace(/^./, c => c.toUpperCase());
const FAC = { dbed: 'bed', bed: 'bed', bunk: 'bed', exam: 'bed', sofa: 'seat', arm: 'seat', wait: 'seat', table: 'seat', desk: 'seat', kitch: 'kitchen', stove: 'kitchen', basin: 'tap', tub: 'tap', sink1: 'tap', sinks: 'tap', shower: 'tap', wc: 'tap', cooler: 'tap', soba: 'soba', set: 'radio', guitar: 'guitar', bench: 'bench' }, TOP = { dbed: .485, bed: .47, bunk: .475, exam: .69 };
// what can be cooked: what goes in, cups of water, what it does for him. Hot food warms him as well
export const MEALS = [
  { n: 'Fry the sucuk with bread', use: { sucuk: 1, bread: 1 }, w: 0, e: { hunger: -.56, thirst: .05, sad: -.16, stress: -.05 } }, { n: 'Fry the sucuk', use: { sucuk: 1 }, w: 0, e: { hunger: -.36, thirst: .05, sad: -.12 } }, { n: 'Boil pasta with tomatoes', use: { pasta: 1, tomato: 1 }, w: 2, e: { hunger: -.58, thirst: -.06, sad: -.13 } }, { n: 'Boil the pasta', use: { pasta: 1 }, w: 2, e: { hunger: -.46, sad: -.05 } },
  { n: 'Boil two potatoes', use: { potato: 2 }, w: 2, e: { hunger: -.42, sad: -.04 } }, { n: 'Heat up the beans', use: { beans: 1 }, w: 0, e: { hunger: -.44, sad: -.08 }, out: { tin: 1 } }, { n: 'Fry the fish on bread', use: { tuna: 1, bread: 1 }, w: 0, e: { hunger: -.50, sad: -.10 } }, { n: 'Melt the cheese on bread', use: { cheese: 1, bread: 1 }, w: 0, e: { hunger: -.42, sad: -.09 } }, { n: 'Make a hot coffee', use: { coffee: 1 }, w: 1, e: { thirst: -.18, tired: -.30, stress: -.02, sad: -.08 }, drink: 1 },
];
export const BOARD = { plank: 1, nails: 4 }, MEND = { plank: 2, nails: 8 };
export const facility = f => /^(h_books|library|books)$/.test(f.t) ? 'books' : FAC[aisle(f).t] || null;
export class Rooms {
  constructor(a, city) { this.a = a; this.c = city; this.t = 0; this.doors = new Map(); city.brokeAt = s => this.door(s).br; city.shutAt = s => { const d = this.door(s); return s.k === 'home' ? d.c && !d.br ? 1 : 0 : d.b > 0 ? 1 : 0; }; }
  get st() { return this.a.sim.s.room ??= {}; }
  at(s) { return this.st[s.id] || NONE; }
  of(s) { return this.st[s.id] ??= {}; }
  // ---------- what is left in the pipes ----------
  // the mains are dead: what runs is what stands in the tank on the roof. The gas is whatever is in the bottle under the sink
  // one tank and one bottle for the whole building, whichever floor he is on
  water(s) { s = root(s); return this.at(s).w ?? floor(((s.k === 'home' ? 10 : 24) + H(s.x, s.z, 41) * (s.k === 'home' ? 34 : 60)) * (1 + max(0, (s.nf || 1) - 1) * .4)); }
  gas(s) { s = root(s); const r = H(s.x, s.z, 43); return max(0, this.at(s).g ?? (r < .22 ? 0 : 2 + floor(r * 9))); }
  // the bottle under the hob, out and in. -1: there is none
  bottle(s, f) {
    const { a } = this, { sim } = a, R = root(s), t = sim.s.lug, mine = t?.k === 'gasb', none = this.at(R).g === -1; if (t && !mine) return a.toast('His hands are full. Put that down first.', 1); if (!sim.tooled && !sim.n('driver') && !sim.worn('wrench')) return a.toast('Needs a tool roll or a screwdriver for the hose clamp.', 1);
    this.do(s, f, 'search', { dur: 4 / sim.rate('mech'), skill: 'mech', kind: 'work', bar: mine ? 'Hose on, clamp tight, valve open' : 'Valve shut, hose off' }, () => { const l = this.gas(R), [x, z] = this.frame(s, f).at(0, 0); if (mine) { if (sim.s.lug !== t) return; sim.s.lug = null; this.of(R).g = t.l; } else { if (this.at(R).g === -1 || sim.s.lug) return; this.of(R).g = -1; } if (!mine || !none) a.carry.from_({ k: 'gasb', l }, [x, a.me.p.y, z], a.me.yaw); a.snd.play('clank', .4); a.toast(mine ? `Gas for ${t.l} meal${t.l === 1 ? '' : 's'}.` : l ? `A gas bottle, good for ${l} meal${l === 1 ? '' : 's'}.` : 'An empty gas bottle.'); });
  }
  books(s, f) { return this.at(s)['b' + mark(s, f)] ?? 2 + floor(H(s.x, f.i + (s.lv || 0) * 97, 44) * 4); }
  fire(s) { return this.at(s).f || 0; }
  has(s, k) { return s.fit?.find(f => aisle(f).t === k); }
  // ---------- where he stands, sits and lies ----------
  frame(s, f) { const yaw = s.a + ({ 1: PI / 2, '-1': -PI / 2, 4: PI }[f.side] || 0), along = abs(f.side) === 1, [x, z] = toWorld(s, f.u, f.v); return { yaw, w: along ? f.d : f.w, d: along ? f.w : f.d, at: (a, o) => [x + cos(yaw) * a + sin(yaw) * o, z - sin(yaw) * a + cos(yaw) * o], to: (X, Z) => [cos(yaw) * (X - x) - sin(yaw) * (Z - z), sin(yaw) * (X - x) + cos(yaw) * (Z - z)] }; }
  // the place on this piece nearest to him: [x, z, yaw]
  seats(s, f) {
    const F = this.frame(s, f), T = aisle(f).t, { me } = this.a, [a] = F.to(me.p.x, me.p.z); if (T === 'sofa') { const m = max(0, F.w / 2 - .48); return [[...F.at(max(-m, min(m, a)), F.d / 2 - .13), F.yaw]]; } if (T === 'arm') return [[...F.at(0, F.d / 2 - .13), F.yaw]]; if (T === 'wait') { const n = max(1, round(F.w / .56)); return Array.from({ length: n }, (_, i) => [...F.at(-F.w / 2 + F.w * (i + .5) / n, F.d / 2 - .06), F.yaw]); }
    return chairs(s, f).filter(c => !c[3]).map(([p, o, y]) => { const [x, z] = F.at(p, o), Y = F.yaw + y; return [x + sin(Y) * .16, z + cos(Y) * .16, Y]; });
  }
  seat(s, f) { const { me } = this.a; return this.seats(s, f).sort((p, q) => hypot(p[0] - me.p.x, p[1] - me.p.z) - hypot(q[0] - me.p.x, q[1] - me.p.z))[0]; }
  // ---------- a way round the furniture ----------
  // which bits of the floor are taken, in squares of 20 cm. The box round the place, with whatever is not a room blocked out
  grid(s) {
    if (s.grid?.fit === s.fit) return s.grid; const C = .2, nu = ceil(s.w / C), nv = ceil(s.d / C), b = new Uint8Array(nu * nv).fill(1), R = .25, hw = s.w / 2, col = (u, e) => max(0, min(nu, ceil((u + hw) / C - .5 + e))), row = (v, e) => max(0, min(nv, ceil(v / C - .5 + e)));
    for (const r of s.rects) for (let j = row(r.v0, 0), J = row(r.v1, 0), i0 = col(r.u0, 0), i1 = col(r.u1, 0); j < J; j++) b.fill(0, j * nu + i0, j * nu + i1); const shut = (u0, u1, v0, v1, R) => { for (let j = row(v0 - R, 0), J = row(v1 + R, 0), i0 = col(u0 - R, 0), i1 = col(u1 + R, 0); j < J; j++) { const v = (j + .5) * C, y = max(0, v0 - v, v - v1); for (let i = i0; i < i1; i++) { const u = (i + .5) * C - hw, x = max(0, u0 - u, u - u1); if (x * x + y * y < R * R) b[j * nu + i] = 1; } } };
    for (const F of s.faces) F.a === 'u' ? shut(F.lo, F.hi, F.c, F.c, R + .1) : shut(F.c, F.c, F.lo, F.hi, R + .1); for (const f of solids(s)) shut(f.u - f.w / 2, f.u + f.w / 2, f.v - f.d / 2, f.v + f.d / 2, R);
    // a flight that goes on up from a floor in the middle is no way across it
    const t = s.stair; if (t && s.lv && s.lv < s.nf - 1) { const q = t.run * .35; t.ax === 'u' ? shut(t.u0 + q, t.u1 - q, t.v0, t.v1, .01) : shut(t.u0, t.u1, t.v0 + q, t.v1 - q, .01); } return s.grid = { fit: s.fit, C, nu, nv, b, to: -1, f: new Float32Array(nu * nv) };
  }
  // the middle of square k
  mid(s, G, k) { return [(k % G.nu + .5) * G.C - s.w / 2, ((k / G.nu | 0) + .5) * G.C]; }
  cell(s, G, u, v, most = 1.3) { let best = most, k = -1; const i0 = floor((u + s.w / 2) / G.C), j0 = floor(v / G.C), n = ceil(most / G.C); for (let j = max(0, j0 - n); j <= min(G.nv - 1, j0 + n); j++) for (let i = max(0, i0 - n); i <= min(G.nu - 1, i0 + n); i++) { if (G.b[j * G.nu + i]) continue; const d = hypot((i + .5) * G.C - s.w / 2 - u, (j + .5) * G.C - v); if (d < best) { best = d; k = j * G.nu + i; } } return k; }
  flood(G, k) { if (G.to === k) return; G.to = k; const { nu, nv, b, f } = G; f.fill(1e9); f[k] = 0; let q = [k]; while (q.length) { const n = []; for (const c of q) { const i = c % nu, j = c / nu | 0; for (const [x, y, w] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.42], [1, -1, 1.42], [-1, 1, 1.42], [-1, -1, 1.42]]) { const p = i + x, m = j + y, t = m * nu + p; if (p < 0 || m < 0 || p >= nu || m >= nv || b[t] || x && y && (b[j * nu + p] || b[m * nu + i])) continue; if (f[c] + w < f[t] - 1e-4) { f[t] = f[c] + w; n.push(t); } } } q = n; } }
  clear(s, G, u0, v0, u1, v1) { const n = ceil(hypot(u1 - u0, v1 - v0) / .1); for (let i = 1; i < n; i++) { const a = floor((u0 + (u1 - u0) * i / n + s.w / 2) / G.C), c = floor((v0 + (v1 - v0) * i / n) / G.C); if (a < 0 || c < 0 || a >= G.nu || c >= G.nv || G.b[c * G.nu + a]) return false; } return true; }
  // the next point on the way there: through the doors of the rooms, round the table and up or down the stairs. null when nothing indoors is in the way. y, ty: how high up it starts and ends
  way(x, z, tx, tz, dead, y, ty) {
    const { c } = this, s = c.room(x, z, .05, y), e0 = c.room(tx, tz, .05, ty); if (!s && !e0) return null;
    if (!s) { const e = root(e0), [u, v] = toLocal(e, x, z); if (dead && v < -2.2) return null; if (v < 0 && abs(u - e.u) < .3) return (dead || this.pass(e)) && toWorld(e, e.u, .5); return abs(u + (e.off || 0)) < (e.w0 ?? e.w) / 2 + 1 && v < 0 ? toWorld(e, e.u, -.7) : null; }
    const [u, v] = toLocal(s, x, z), b = root(s), to = e0 && root(e0) === b ? e0.lv || 0 : 0; let e = e0; const t = s.stair;
    if (t && (b.nf || 1) > 1) {
      // k: along the flight, a little past its head and its foot. On the slope he goes on to one end or the other
      const at = k => { const q = t.up > 0 ? k * t.run : (1 - k) * t.run, m = t.ax === 'u' ? (t.v0 + t.v1) / 2 : (t.u0 + t.u1) / 2; return t.ax === 'u' ? toWorld(s, t.u0 + q, m) : toWorld(s, m, t.v0 + q); }, k = flight(s, u, v), h = ((y ?? s.y) - b.y) / FH, j = floor(h + .04), f = h - j;
      if (k !== null && f > .05 && f < .95) return at(to > j ? 1.28 : -.28); if (to !== (s.lv || 0)) { const go = to > (s.lv || 0) ? 0 : 1, [p, q] = toLocal(s, ...at(go ? 1.22 : -.22)), a = t.ax === 'u' ? u : v, o = t.ax === 'u' ? v : u, m = t.ax === 'u' ? (t.v0 + t.v1) / 2 : (t.u0 + t.u1) / 2, L = ((a - (t.ax === 'u' ? t.u0 : t.v0)) * t.up + (t.up > 0 ? 0 : t.run)) / t.run; if (abs(o - m) < .24 && (go ? L < 1.32 && L > .9 : L > -.32 && L < .1)) return at(.5); [tx, tz] = toWorld(s, p, q); e = s; }
    }
    const G = this.grid(s); let [p, q] = toLocal(s, tx, tz); if (e !== s) { if (v < .75 && abs(u - s.u) < .32) return (dead || this.pass(s)) && toWorld(s, s.u, -.9); [p, q] = [s.u, .4]; } if (this.clear(s, G, u, v, p, q)) return toWorld(s, p, q);
    const k = this.cell(s, G, p, q), o = this.cell(s, G, u, v, .8); if (k < 0 || o < 0) return null; this.flood(G, k); if (G.f[o] > 1e8) return null; let i = o, far = o; for (let n = 0; n < 14; n++) { const a = i % G.nu, b = i / G.nu | 0; let m = i; for (let y = -1; y < 2; y++) for (let w = -1; w < 2; w++) { const P = a + w, Q = b + y, t = Q * G.nu + P; if (P < 0 || Q < 0 || P >= G.nu || Q >= G.nv || G.b[t] || w && y && (G.b[b * G.nu + P] || G.b[Q * G.nu + a])) continue; if (G.f[t] < G.f[m]) m = t; } if (m === i) break; i = m; if (n < 2 || this.clear(s, G, u, v, ...this.mid(s, G, i))) far = i; else break; } return toWorld(s, ...this.mid(s, G, far));
  }
  // a shut door on the way: he opens it, unless it is nailed up
  pass(s) { const d = this.door(s); if (s.k !== 'home') return !d.b; if (!d.c || d.br) return true; if (d.b) return false; this.swing(s, 0); return true; }
  // where to stand for something in this room: free floor next to it that he can get to
  by(s, x, z) { const G = this.grid(s), [u, v] = toLocal(s, x, z), { me } = this.a, o = this.cell(s, G, ...toLocal(s, me.p.x, me.p.z)); if (o < 0) return null; this.flood(G, o); let best = 1.6, k = -1; for (let c = 0; c < G.b.length; c++) { if (G.b[c] || G.f[c] > 1e8) continue; const [p, q] = this.mid(s, G, c), d = hypot(p - u, q - v) + G.f[c] * .004; if (d < best) { best = d; k = c; } } return k < 0 ? null : toWorld(s, ...this.mid(s, G, k)); }
  // ---------- what is on offer ----------
  // the short line for the use key
  label(s, f) {
    const k = facility(f), T = aisle(f), n = T.n, w = this.water(s); return { bed: `Sleep in the ${n}`.replace('bunks', 'bunk').replace('examination table', 'examination table'), seat: f.t === 'h_sofa' || T.t === 'sofa' ? 'Sit on the sofa' : T.t === 'arm' ? 'Sit in the armchair' : 'Sit down', kitchen: 'Cook, or drink from the tap', tap: w < 1 ? 'The taps are dry' : T.t === 'wc' ? 'Drink from the cistern' : T.t === 'cooler' ? 'Drink from the cooler' : 'Drink from the tap', soba: this.fire(s) > 0 ? `Feed the stove (${ceil(this.fire(s))} h left)` : 'Light the stove (1 plank)', radio: this.on(s, f) ? 'Turn the radio off' : 'Turn the radio on', guitar: 'Play the guitar', books: this.books(s, f) ? 'Read a book' : 'Nothing here he has not read', bench: 'Work at the bench' }[k];
  }
  on(s, f) { const r = this.a.radio; return !!r && r.id === s.id && r.i === f.i; }
  // everything a right click offers. add(name, act, more)
  choices(s, f, add) {
    const { a } = this, { sim, me, carry } = a, S = sim.s, N = S.needs, k = facility(f), T = aisle(f).t, w = this.water(s), lug = S.lug, dry = w < 1 ? 'The tank on the roof is empty' : '', need = c => sim.has(c) ? '' : `Needs ${listed(c)}`; let info = '';
    if (k === 'bed') { add('Sleep', () => this.sleep(s, f), { no: this.wary() || (N.tired < .18 ? 'Not tired enough' : '') }); info = 'He makes the place his shelter'; a.death.offer(add, { k: 'fit', id: s.id, i: mark(s, f), n: `the ${aisle(f).n} in ${s.k === 'home' ? `the ${s.n.toLowerCase()}` : s.n}`, st: () => this.face(s, f), at: () => { const F = this.frame(s, f), [x, z] = F.at(0, T === 'dbed' ? F.d * .22 : 0); return [x, s.y + TOP[T], z, F.yaw + PI / 2]; }, then: () => this.den(s) }); }
    if (k === 'seat') { if (this.seat(s, f)) { add('Sit down', () => this.sit(s, f), { sub: 'Rests him and lifts his mood' }); if (sim.n('mag')) add('Read a magazine', () => this.sit(s, f, () => this.mag())); } if (T === 'table' || T === 'sofa') for (const e of a.edible(2)) add(`Sit down and ${e.v} the ${e.n}`, () => this.sit(s, f, () => a.consume(e.k)), { sub: 'Better than standing up' }); }
    if (k === 'kitchen' || k === 'soba' && this.fire(s) > 0) { const g = this.gas(s), hot = k === 'soba' || g > 0; info = k === 'soba' ? '' : `${g ? `Gas for ${g} meal${g > 1 ? 's' : ''}` : this.at(root(s)).g === -1 ? 'No gas bottle' : 'The gas bottle is empty'}, ${w} cups of water`; if (k === 'kitchen') { const none = this.at(root(s)).g === -1, tool = sim.tooled || sim.n('driver') ? '' : 'Needs a tool roll or a screwdriver'; if (lug?.k === 'gasb') add(none ? 'Connect the gas bottle' : 'Swap the gas bottle for this one', () => this.bottle(s, f), { sub: `His: ${carry.full(lug)}`, no: tool }); else if (!none) add('Take the gas bottle', () => this.bottle(s, f), { sub: g ? `Cooks ${g} meal${g > 1 ? 's' : ''} in any kitchen` : 'Empty', no: lug ? 'His hands are full' : tool }); } let n = 0; for (const m of MEALS) if (sim.has(m.use) && n++ < 5) add(m.n, () => this.cook(s, f, m), { sub: listed(m.use), no: !hot ? this.at(root(s)).g === -1 ? 'No gas bottle' : 'No gas left' : w < m.w ? `Needs ${m.w} cup${m.w > 1 ? 's' : ''} of water` : '' }); if (!n) add('Cook something', null, { no: 'Nothing on him to cook. Pasta, potatoes, beans, sucuk, coffee' }); }
    if (k === 'soba') { const F = this.fire(s); info = F > 0 ? `Burning, ${ceil(F)} h left` : 'Cold'; add(F > 0 ? 'Put a plank in' : 'Light it', () => this.feed(s, f), { sub: '1 plank, 3 hours. Warms the whole place', no: F > 15 ? 'It is full' : need({ plank: 1 }) }); if (S.wet > .1 && F > 0) add('Dry his clothes by it', () => this.dry(s, f)); }
    if (k === 'tap' || k === 'kitchen' && T !== 'stove' || T === 'stove') {
      if (k === 'tap') info = dry || `${w} cups left in the tank`; add(T === 'wc' ? 'Drink from the cistern' : 'Drink', () => this.drink(s, f), { sub: T === 'wc' ? 'Clean enough' : '', no: dry }); if (N.thirst > .5) add('Drink his fill', () => this.drink(s, f, 1), { no: dry }); if (lug?.k === 'water') add('Fill the water can', () => this.fill(s, f), { sub: `${lug.l.toFixed(0)} of 40 L in it`, no: dry || (lug.l > 39 ? 'The can is full' : '') });
      if (T !== 'cooler' && T !== 'wc') { const h = S.wounds.filter(q => !q.clean).length; add(T === 'tub' ? 'Take a cold bath' : 'Wash', () => this.wash(s, f), { sub: `${T === 'tub' ? 6 : 2} cups${h ? '. Cleans his wounds' : ''}`, no: w < (T === 'tub' ? 6 : 2) ? 'Not enough water' : '' }); }
    }
    if (k === 'radio') add(this.on(s, f) ? 'Turn it off' : 'Turn it on', () => this.radio(s, f), { sub: this.on(s, f) ? '' : 'Heard 6 m off' }); if (k === 'guitar') add('Play it', () => this.guitar(s, f), { sub: 'Heard 9 m off' });
    if (k === 'books') { const n = this.books(s, f); info = n ? `${n} he has not read` : 'He has read them all'; add('Read a book', () => this.read(s, f), { sub: 'Passes the time', no: n ? '' : 'Nothing here he has not read' }); }
    if (k === 'bench') { add('Work at it', () => this.bench(s, f)); if (lug?.k === 'crate') add('Break the crate up', () => this.crate(s, f), { sub: '3 planks and some nails' }); for (const r of a.recipes().slice(0, 5)) add(`Make: ${r.name.toLowerCase()}`, () => { this.stand(s, f); a.craft(r); }, { sub: listed(r.need) }); } return info;
  }
  // the use key: the plain thing to do with it
  use(o) {
    const { s, f } = o, { a } = this, k = facility(f), N = a.sim.s.needs; if (k === 'bed') return this.sleep(s, f); if (k === 'seat') return this.sit(s, f); if (k === 'soba') return this.feed(s, f); if (k === 'tap') return this.drink(s, f); if (k === 'radio') return this.radio(s, f); if (k === 'guitar') return this.guitar(s, f); if (k === 'books') return this.read(s, f); if (k === 'bench') return this.bench(s, f);
    if (N.thirst > .3 && this.water(s) >= 1 && !(this.gas(s) && MEALS.some(m => a.sim.has(m.use) && this.water(s) >= m.w))) return this.drink(s, f); return a.list(o);
  }
  // ---------- doing it ----------
  wary() { return this.a.horde.coming || this.a.horde.threat > 0 ? 'Not with them so close' : ''; }
  face(s, f) { const { me } = this.a, F = this.frame(s, f), [p, o] = F.to(me.p.x, me.p.z), [x, z] = F.at(max(-F.w / 2 + .1, min(F.w / 2 - .1, p)), max(-F.d / 2, min(F.d / 2, o))); return [me.p.x, me.p.z, atan2(x - me.p.x, z - me.p.z)]; }
  do(s, f, key, o, end) { const { a } = this; a.go(o.st || this.face(s, f), () => a.perform(key, { ...o, st: undefined, end: () => { a.free(); end(); a.draw(); a.save(); } })); }
  den(s) { s = root(s); const { a } = this, S = a.sim.s, d = S.den; if (d?.id === s.id) return; const [x, z] = toWorld(s, s.u ?? 0, -.6); S.den = { id: s.id, x: +x.toFixed(1), z: +z.toFixed(1), n: s.n }; a.toast(`${s.k === 'home' ? `This ${s.n.toLowerCase()}` : s.n} is his shelter now.`); }
  sleep(s, f) {
    const { a } = this, { me, sim } = a, no = this.wary(); if (no) return a.toast(`${no}.`, 1); if (sim.s.needs.tired < .18) return a.toast('Not tired enough to sleep.'); if (a.carry.lug) a.carry.drop(); const F = this.frame(s, f), T = aisle(f).t, [p, o] = F.to(me.p.x, me.p.z), [x, z] = F.at(0, T === 'dbed' ? (o < 0 ? -1 : 1) * F.d * .22 : 0), out = [me.p.x, me.p.z];
    a.go(this.face(s, f), () => { this.den(s); a.perform('sleep', { loop: 1, kind: 'sleep', bed: [x, s.y + TOP[T], z, F.yaw + PI / 2], out }); });
  }
  // sit down on it, and then do something else there. key: what he does with his hands
  sit(s, f, then, key = 'sit', o = {}) { const { a } = this, { me } = a, q = this.seat(s, f); if (!q) return a.toast('Every chair is on the floor.', 1); if (a.carry.lug) a.carry.drop(); const out = [me.p.x, me.p.z], y = aisle(f).t === 'sofa' || aisle(f).t === 'arm' ? 0 : -.03; a.go(q, () => { a.perform(key, { loop: 1, kind: 'sit', seat: 1, out, dy: y, ...o }); then?.(); }, { ghost: 1 }); }
  mag() { const { a } = this, m = a.me.act; a.perform('read', { ...this.keep(m), dur: 7, loop: 0, kind: 'sit', bar: 'Reading a magazine', end: () => { a.sim.take({ mag: 1 }); a.sim.add('boredom', -.5); a.sim.add('stress', -.16); a.sim.add('sad', -.06); this.lean(m); } }); }
  keep(m) { return m?.seat ? { seat: 1, out: m.out, dy: m.dy } : {}; }
  // back to just sitting there
  lean(m) { const { a } = this; if (m?.seat) a.perform('sit', { loop: 1, kind: 'sit', ...this.keep(m) }); else a.free(); a.draw(); a.save(); }
  drink(s, f, all) { const { a } = this, { sim } = a, N = sim.s.needs; if (this.water(s) < 1) return a.toast('The tap coughs. The tank on the roof is empty.', 1); const one = () => a.perform('drink', { end: () => { this.of(root(s)).w = this.water(s) - 1; sim.add('thirst', -.42); a.free(); a.draw(); a.save(); if (all && N.thirst > .12 && this.water(s) >= 1) one(); } }); a.go(this.face(s, f), one); }
  fill(s, f) { const { a } = this, t = a.sim.s.lug, n = min(this.water(s), floor(40 - t.l)); this.do(s, f, 'search', { dur: 2.4, kind: 'work', bar: 'Filling the water can' }, () => { t.l += n; this.of(root(s)).w = this.water(s) - n; a.toast(`${t.l.toFixed(0)} litres in the can.`); }); }
  wash(s, f) {
    const { a } = this, { sim } = a, S = sim.s, tub = aisle(f).t === 'tub', n = tub ? 6 : 2; this.do(s, f, 'search', { dur: tub ? 9 : 4.5, kind: 'work', bar: tub ? 'A cold bath' : 'Washing' }, () => { this.of(root(s)).w = this.water(s) - n; sim.add('stress', tub ? -.22 : -.08); sim.add('sad', tub ? -.14 : -.05); if (tub) { sim.soak(.55); S.heat = max(0, (S.heat || 0) - .5); } else S.heat = max(0, (S.heat || 0) - .15); let w = 0; for (const q of S.wounds) if (!q.clean) { q.germs = max(0, q.germs - (tub ? .16 : .10)); w = 1; } a.toast(tub ? 'Ice cold, and worth it. Get dry.' : w ? 'Washed the dirt out of it. Alcohol would do better.' : 'That feels better.'); });
  }
  cook(s, f, m) { const { a } = this, { sim } = a; this.do(s, f, 'cook', { dur: 6.5 / sim.rate('cook'), skill: 'cook', kind: 'work', bar: m.n.replace(/^Fry/, 'Frying').replace(/^Boil/, 'Boiling').replace(/^Heat/, 'Heating').replace(/^Melt/, 'Melting').replace(/^Make/, 'Making') }, () => { if (!sim.has(m.use)) return; sim.take(m.use); if (facility(f) === 'kitchen') this.of(root(s)).g = this.gas(s) - 1; if (m.w) this.of(root(s)).w = this.water(s) - m.w; a.perform(m.drink ? 'drink' : 'eat', { end: () => { const good = 1 + .4 * sim.skill('cook'); for (const k in m.e) sim.add(k, m.e[k] < 0 ? m.e[k] * good : m.e[k]); if (m.out) sim.give(m.out); sim.s.chill = max(0, (sim.s.chill || 0) - .22); a.free(); a.toast(m.drink ? 'Hot coffee. Things look different.' : 'A hot meal.'); a.draw(); a.save(); } }); }); }
  feed(s, f) { const { a } = this, { sim } = a, F = this.fire(s); if (F > 15) return a.toast('It is packed full.'); if (!sim.has({ plank: 1 })) return a.toast('Needs a plank to burn.', 1); this.do(s, f, 'search', { dur: F > 0 ? 1.6 : 3.4, kind: 'work', bar: F > 0 ? 'Feeding the stove' : 'Lighting the stove' }, () => { sim.take({ plank: 1 }); this.of(s).f = F + 3; this.glow(s, 1); a.toast(F > 0 ? 'It takes it with a crackle.' : 'The stove is lit. The place will warm up.'); }); }
  dry(s, f) { const { a } = this, S = a.sim.s; this.do(s, f, 'idlewarm', { dur: 8, kind: 'work', bar: 'Drying off by the stove' }, () => { S.wet = max(0, S.wet - .6); S.chill = max(0, (S.chill || 0) - .3); }); }
  radio(s, f) { const { a } = this; a.go(this.face(s, f), () => { const [x, z] = toWorld(s, f.u, f.v), on = !this.on(s, f); a.tune(on ? { id: s.id, i: f.i, x, z } : null); this.glow(s, 1); a.free(); }); }
  guitar(s, f) {
    const { a } = this, { me } = a, L = s.fit.filter(q => facility(q) === 'seat' && this.seats(s, q).length).sort((p, q) => hypot(p.u - f.u, p.v - f.v) - hypot(q.u - f.u, q.v - f.v)), q = L[0], b = this.has(s, 'dbed') || this.has(s, 'bed'); if (!q && !b) return a.toast('Nowhere to sit and play.', 1); if (a.carry.lug) a.carry.drop();
    const back = () => { s.away = undefined; a.shops.redraw(s); }, take = () => { s.away = f.i; a.shops.redraw(s); }; a.go(this.face(s, f), () => { a.free(); take(); if (!q) return a.perform('guitar', { loop: 1, kind: 'guitar', out: [me.p.x, me.p.z], off: back }); const [x, z, y] = this.seat(s, q), st = this.by(s, x, z) || [me.p.x, me.p.z]; this.lent = back; a.go([st[0], st[1], atan2(x - st[0], z - st[1])], () => { const out = [me.p.x, me.p.z]; a.go([x, z, y], () => { this.lent = null; a.perform('guitar', { loop: 1, kind: 'guitar', seat: 1, out, off: back }); }, { ghost: 1 }); }); });
  }
  read(s, f) {
    const { a } = this, { me, sim } = a, n = this.books(s, f); if (!n) return a.toast('He has read everything here.'); const L = s.fit.filter(q => facility(q) === 'seat' && this.seats(s, q).length).sort((p, q) => hypot(p.u - f.u, p.v - f.v) - hypot(q.u - f.u, q.v - f.v)), q = L[0], end = m => { this.of(s)['b' + mark(s, f)] = this.books(s, f) - 1; sim.add('boredom', -.6); sim.add('stress', -.2); sim.add('sad', -.08); if (H(s.x, n, 47) < .3) { sim.did('mech', 16); a.toast('A repair manual. He picked something up from it.'); } else a.toast(['A thriller. The butler did it.', 'Poems. Better than expected.', 'Half a romance. The end is torn out.', 'A history of the Bosphorus forts.', 'A sea novel. He can hear the waves from here.'][floor(H(s.z, n, 48) * 5)]); this.lean(m); }, o = m => ({ dur: 11, kind: 'sit', bar: 'Reading', end: () => end(m), ...this.keep(m) });
    a.go(this.face(s, f), () => { if (!q) return a.perform('readup', o(null)); a.free(); const [x, z, y] = this.seat(s, q), st = this.by(s, x, z) || [me.p.x, me.p.z]; if (a.carry.lug) a.carry.drop(); a.go([st[0], st[1], atan2(x - st[0], z - st[1])], () => { const out = [me.p.x, me.p.z]; a.go([x, z, y], () => { const m = { seat: 1, out, dy: /sofa|arm/.test(aisle(q).t) ? 0 : -.03 }; a.perform('read', o(m)); }, { ghost: 1 }); }); });
  }
  stand(s, f) { this.work = this.face(s, f); }
  bench(s, f) { const { a } = this; this.stand(s, f); a.go(this.work, () => { a.free(); a.open('bench'); }); }
  crate(s, f) { const { a } = this, S = a.sim.s; this.do(s, f, 'craft', { dur: 3, kind: 'work', bar: 'Breaking the crate up' }, () => { if (S.lug?.k !== 'crate') return; S.lug = null; a.carry.took?.(); a.sim.give({ plank: 3, nails: 8 }); }); }
  // the bench he is working at, as long as he is still in that room
  get place() { const w = this.work, s = this.a.shops.in; return w && s && this.c.room(w[0], w[1], 0, this.a.me.p.y) === s && hypot(w[0] - this.a.me.p.x, w[1] - this.a.me.p.z) < 6 ? w : this.a.joiner?.place || null; }
  // ---------- the front door ----------
  door(s) { return this.at(s).d || (this.fresh ??= {})[s.id + s.st] || (this.fresh[s.id + s.st] = { c: 0, b: 0, hp: 60, br: s.st === 1 ? 1 : 0 }); }
  own(s) { const r = this.of(s); return r.d ??= { ...this.door(s) }; }
  swing(s, c) { const d = this.own(s); d.c = c; this.a.snd.play('lid', .7); this.show(s); }
  // the house front is only raised again when the door itself has moved
  show(s) { const d = this.door(s); if (!!s.shut !== !!this.c.shutAt(s) || s.k === 'home' && !!s.broke !== !!d.br) this.c.redo(s); this.a.shops.redraw(s); this.a.save(); }
  hinged(s) { return s?.k === 'home' && s.open && !s.base; }
  // shops have lost their doors: a gap that boards can close
  doorName(s) { const d = this.door(s); if (s.k !== 'home') return d.b ? `Doorway, ${d.b} board${d.b > 1 ? 's' : ''} across it` : 'Doorway'; return d.br ? 'Front door, broken' : d.c ? d.b ? `Front door, ${d.b} board${d.b > 1 ? 's' : ''} across it` : 'Front door, shut' : 'Front door, open'; }
  doorLabel(s) { const d = this.door(s); if (s.k !== 'home') return d.b ? 'Pull a board off the doorway' : 'Nail a board across the doorway (1 plank, 4 nails)'; return d.br ? 'Mend the front door (2 planks, 8 nails)' : d.b ? 'Nailed up. Right click to take a board off' : d.c ? 'Open the front door' : 'Shut the front door'; }
  // in the way of a shut door: is anyone standing in it?
  held(s) { return [this.a.me.p, ...this.a.horde.foes.filter(q => q.st !== 'dead')].some(q => { const [u, v] = toLocal(s, q.x, q.z); return abs(u - s.u) < s.dw / 2 && abs(v) < .26; }); }
  useDoor(o) {
    const { a } = this, { s } = o, { me, sim } = a, d = this.door(s), [, v] = toLocal(s, me.p.x, me.p.z), st = [...toWorld(s, s.u, v < 0 ? -.72 : .72), s.a + (v < 0 ? PI : 0)], work = (dur, bar, end, key = 'craft') => a.go(st, () => a.perform(key, { dur: dur / sim.rate(/^Crowbar/.test(bar) ? 'pry' : 'build'), skill: /^Crowbar/.test(bar) ? 'pry' : 'build', kind: 'work', bar, end: () => { end(); this.show(s); a.free(); a.draw(); a.save(); } })), how = o.how || (s.k !== 'home' ? d.b ? 'off' : 'board' : d.br ? 'mend' : d.b ? 'off' : 'turn');
    if (how === 'mend') { if (!sim.has(MEND)) return a.toast(`Needs ${listed(MEND)} to hang it again.`, 1); return work(6, 'Hanging the door again', () => { sim.take(MEND); Object.assign(this.own(s), { br: 0, c: 0, b: 0, hp: 60 }); }); }
    if (how === 'board') { if (!sim.has(BOARD)) return a.toast(`Needs ${listed(BOARD)}.`, 1); return work(3.4, `Claw hammer: board ${d.b + 1} of 3`, () => { const q = this.own(s); if (this.held(s) && !q.c) return a.toast('Something is in the doorway.', 1); sim.take(BOARD); q.c = 1; q.br = 0; q.b++; q.hp = 45; sim.add('stress', -.06); }, 'nail'); }
    if (how === 'off') { if (v < 0) return a.toast('It is nailed up from the inside.', 1); return work(2.2, 'Claw hammer: pulling a board off', () => { const q = this.own(s); if (q.b > 0) { q.b--; if (!q.b && s.k !== 'home') q.c = 0; sim.give({ plank: 1, nails: 2 }); } }, 'pry'); }
    if (how === 'tear') { if (!sim.worn('crowbar')) return a.toast('Needs a crowbar.', 1); return work(4.2, 'Crowbar: levering a board out', () => { const q = this.own(s); if (q.b > 0) { q.b--; q.hp = 45; if (!q.b && s.k !== 'home') q.c = 0; } a.snd.play('crash', .5); a.horde.noise(st[0], st[1], 14, .1, 'crash'); a.fight.wear(.008, 'crowbar'); }, 'pry'); }
    if (hypot(st[0] - me.p.x, st[1] - me.p.z) > 1.1) return a.go(st, () => { a.free(); this.turn(s); }); this.turn(s);
  }
  turn(s) { const d = this.door(s); if (d.br || d.b || s.k !== 'home') return; if (!d.c && this.held(s)) return this.a.toast('Something is in the doorway.', 1); this.swing(s, d.c ? 0 : 1); }
  doorChoices(s, add) {
    const { a } = this, { sim, me } = a, d = this.door(s), [, v] = toLocal(s, me.p.x, me.p.z), need = c => sim.has(c) ? '' : `Needs ${listed(c)}`, go = how => () => this.useDoor({ s, how }); if (d.br && s.k === 'home') add('Hang it again', go('mend'), { sub: listed(MEND), no: need(MEND) }); else { if (s.k === 'home') add(d.c ? 'Open it' : 'Shut it', go('turn'), { sub: d.c ? '' : 'Keeps them out of sight and out of the house', no: d.b ? 'It is nailed up' : '' }); add('Nail a board across it', go('board'), { sub: listed(BOARD), no: v < 0 ? 'Only from the inside' : d.b > 2 ? 'Boarded up tight' : need(BOARD) }); if (d.b) add('Pull a board off', go('off'), { sub: 'Gives the plank back', no: v < 0 ? 'Only from the inside' : '' }); if (d.b && v < 0) add('Lever a board out', go('tear'), { sub: 'Crowbar. Heard 14 m off', no: sim.worn('crowbar') ? '' : 'Needs a crowbar' }); }
    if (sim.s.den?.id !== s.id) add('Make this his shelter', () => { this.den(s); a.save(); }, { sub: 'Marked on the map' }); if (s.k !== 'home') return d.b ? `${d.b} of 3 boards up` : 'Open to the street'; return d.br ? 'Broken off its hinges' : d.c ? d.b ? `Shut, ${d.b} of 3 boards up` : 'Shut' : 'Open';
  }
  // the door as something the dead can hit: the same shape as a piece of the yard's walls
  block(s) { let q = this.doors.get(s.id); if (!q) { const [x, z] = toWorld(s, s.u, .02); this.doors.set(s.id, q = { t: 'door', rooms: this, x, z, lv: 1, r: 0, hp: 1 }); } q.s = s; return q; }
  solid(q) { return this.c.shutAt(q.s); }
  hit(q, d) { const D = this.own(q.s); q.t0 = 1; D.hp -= d; if (D.hp > 0) return false; if (D.b > 0) { D.b--; D.hp = 45; if (!D.b && q.s.k !== 'home') { D.c = 0; this.show(q.s); return true; } this.show(q.s); return false; } D.br = 1; D.c = 0; D.hp = 0; this.show(q.s); return true; }
  // a shut door between this one and where it wants to go
  barred(x, z, tx, tz) { for (const c of this.c.around(x, z, 1)) for (const s of c.shops) { if (!s.shut || abs(s.x - x) > 30 || abs(s.z - z) > 30) continue; const [u, v] = toLocal(s, x, z); if (abs(u - s.u) > max(.8, s.dw / 2 + .15) || abs(v) > .95) continue; const [, w] = toLocal(s, tx, tz); if (v < 0 !== w < 0 && (w > 0 ? w < s.d : 1)) return this.block(s); } return null; }
  // ---------- each frame ----------
  glow(s, draw) { const L = {}; for (const f of s.fit || []) { const T = aisle(f).t; if (T === 'soba' && this.fire(s) > 0 || T === 'set' && this.on(s, f)) L[f.i] = 1; } s.lit = L; s.leaf = this.hinged(s) || this.door(s).b ? this.door(s) : null; if (draw) this.a.shops.redraw(s); }
  // sitting by a lit stove
  near(p) { const s = this.a.shops.in; if (!s || !(this.fire(s) > 0)) return 0; const f = this.has(s, 'soba'); if (!f) return 0; const [u, v] = toLocal(s, p.x, p.z); return hypot(u - f.u, v - f.v) < 3.2 ? 1 : 0; }
  get warm() { const s = this.a.shops.in, b = s && root(s); if (!s) return 0; for (let i = 0; i < (b.nf || 1); i++) if (this.st[i ? `${b.id}^${i}` : b.id]?.f > 0) return 1; return 0; }
  tick(h) { for (const id in this.st) { const r = this.st[id]; if (r.f > 0 && (r.f -= h) <= 0) { delete r.f; for (const t of this.a.shops.mesh.keys()) if (t.id === id) this.glow(t, 1); } } }
  update(dt) {
    if ((this.t -= dt) > 0) return; this.t = .3; const { a } = this, s = a.shops.in, S = a.sim.s, L = []; if (this.lent && a.me.mode !== 'goto') { this.lent(); this.lent = null; }
    if (s) for (const f of s.fit) { const key = boxOf(s, f), b = S.box[key]; if (!b) continue; if (a.loot.box?.key === key) { L.push(b.i); continue; } if (a.loot.bare(b)) { delete S.box[key]; a.shops.empty(s, f, 1); a.shops.redraw(s); } else L.push(b.i); } a.sim.shelves = L;
  }
}
