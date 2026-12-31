// The people who live in his bases. A noticeboard makes a place a base: those who pass by read it, and when there is a free bed, something to eat,
// water and a wall or two, somebody comes and asks to stay. They sleep, eat and drink from the stores, and do the work he gives them.
// How they walk, see and fight is in bandits.js, which treats a base as one more band. Who they are, what they need and what they do all day is here.
// Everything that lasts is in the save under s.folk, one entry for each of them:
// s: what they are made from, b: the board they belong to, j: their job, hu, th, mo: hunger, thirst, mood, new: when they came to ask, out: back at, f: whom they follow, d: when they died
import { seed, TRAITS } from './people.js';
import { PRESETS, SKIN, HAIRC, tidy } from './look.js';
import { JOIN } from './joinery.js';
import { DISH, plate } from './meals.js';
import { WEAPONS, ITEMS, isDrink } from './sim.js';
import { apart, isGarb } from './garb.js';
import { opens } from './build.js';
import { own } from './field.js';
import { facility } from './rooms.js';
import { mark, toLocal, roomAt } from './inside.js';
import { mendCost } from './raise.js';
import { maxHp } from './base.js';
const { sin, cos, atan2, hypot, abs, min, max, round, floor, random, PI } = Math, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, any = l => l[random() * l.length | 0], wrap = a => atan2(sin(a), cos(a)), r2 = v => round(v * 100) / 100, cap = s => s.replace(/^./, c => c.toUpperCase()), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// R: how far a base reaches from its board. MOST: how many can live in one. MEAL: what one of them eats in a day, CUPS: and drinks
export const R = 26, MOST = 6, MEAL = .36, CUPS = 2;
const DAY = 1440, D = .4, D8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.42], [1, -1, 1.42], [-1, 1, 1.42], [-1, -1, 1.42]];
export const JOBS = {
  rest: ['Rest', 'Nothing in particular'], guard: ['Stand guard', 'Walks the rounds with the weapon he or she has been given'], cook: ['Cook', 'Raw food becomes meals, and all of it goes further'], farm: ['Farm', 'Waters, digs up and plants again'],
  mend: ['Repair', 'Mends what is damaged, with planks and nails from the stores'], fetch: ['Go and find things', 'Out in the morning, back in the afternoon. Not without danger'], follow: ['Come with me', 'Goes where he goes and fights beside him'],
};
const HE = 'Ahmet Emre Can Murat Deniz Hasan Onur Barış Kerem Mert Yusuf Halil Ozan Tuna Suat Eray Cihan İlker'.split(' '), SHE = 'Zeynep Elif Ayşe Ece Defne Selin Merve Esra İpek Gül Nazlı Melis Burcu Yasemin Leyla Hazal Seda Aslı'.split(' ');
const KINDS = ['drifter', 'mechanic', 'scout', 'wrench', 'rider', 'greaser'], HAIR = { m: ['crop', 'messy', 'buzz', 'curtains', 'quiff', 'long'], f: ['pony', 'bob', 'waves', 'bun', 'braid', 'pixie'] }, TOPS = ['hoodie', 'fleece', 'flannel', 'trucker', 'parka', 'bomber'], CLOTHS = ['Navy', 'Slate', 'Stone', 'Forest', 'Tan', 'Rust', 'Teal', 'Olive', 'Charcoal', 'Umber'];
const WAS = { guard: ['did my service in the gendarmerie', 'was a night watchman'], cook: ['cooked in a restaurant by the sea', 'fed forty children in a school kitchen'], farm: ['grew up on a farm in Gümüşdere', 'kept a garden behind the house'], mend: ['was a carpenter', 'built boats'], fetch: ['delivered parcels in every one of these streets', 'was a postman'] };
export const SAYS = {
  ask: ['I saw the board. Is there a bed left?', 'I can work. All I need is a bed.', 'It is not safe out there alone. May I stay?'], yes: ['Thank you. You won\'t regret it.', 'A bed. A real bed.', 'Just tell me what needs doing.'], no: ['I understand. Good luck to you.', 'Then I will try further on.'],
  fine: ['It is good to sleep behind a door again.', 'Quiet night. I like quiet.', 'Somebody laughed at breakfast. Imagine.', 'We could do with a guitar.', 'I almost forget what is out there.', 'If you find coffee, think of me.'], hungry: ['The stores are empty. Do you know that?', 'When did we last eat something warm?', 'I am hungry.'], dry: ['There is no water left.', 'The tank is dry.'], low: ['I don\'t know how long I will stay.', 'This is not what I came for.'],
  job: ['All right.', 'I will see to it.', 'Consider it done.'], come: ['Right behind you.', 'Let\'s go.'], home: ['I will go back, then.', 'See you at home.'], hurt: ['What was that for?', 'Are you out of your mind?'], back: ['Look what I found.', 'It was quiet out there. Here.'], ouch: ['They nearly had me.', 'I need to sit down.'],
};
// what somebody who goes out brings back: [what, how often, at most]
const FINDS = [['beans', 5, 2], ['pasta', 3, 1], ['rice', 3, 1], ['potato', 3, 4], ['onion', 2, 2], ['tomato', 2, 2], ['tuna', 3, 1], ['bread', 2, 1], ['wbot', 5, 2], ['plank', 5, 4], ['nails', 5, 14], ['scrap', 4, 2], ['screw', 3, 10], ['rag', 4, 3], ['tape', 2, 1], ['wire', 2, 2], ['bandage', 2, 1], ['seed', 2, 2], ['rounds', 1.4, 6], ['shells', 1.2, 3], ['cart', .7, 4], ['asp', 1, 1], ['oil', .8, 1], ['coffee', 1, 1], ['mag', 1, 1]];

export function person(id, s) {
  const Q = seed('f' + s), of = l => l[Q() * l.length | 0], f = Q() < .5, base = PRESETS[of(KINDS)][1], trait = of(['loyal', 'loyal', 'cautious', 'cautious', 'coward', 'hothead', 'greedy']), good = of(Object.keys(WAS)), v = () => round((.18 + Q() * .5) * 100) / 100, name = of(f ? SHE : HE);
  const look = tidy({ ...base, body: f ? 'f' : 'm', build: of(['lean', 'solid', 'lean', 'heavy']), skin: of(Object.keys(SKIN).slice(1, 6)), hair: of(HAIR[f ? 'f' : 'm']), hairCol: of(Object.keys(HAIRC).slice(0, 7)), beard: f ? 'none' : of(['stubble', 'none', 'moustache', 'full', 'none']), makeup: 'none', eyewear: 'none', mask: 'none', hat: Q() < .3 ? of(['beanie', 'cap']) : 'none', hatCol: of(CLOTHS), top: of(TOPS), topCol: of(CLOTHS), legs: of(['jeans', 'work', 'cargo']), legsCol: of(['Indigo', 'Charcoal', 'Umber', 'Olive', 'Black']), shoes: of(['hiker', 'hightop', 'combat']), shoesCol: of(['Black', 'Umber', 'Tan']), patch: 'none', gloves: 'none', vest: 'none', gown: 'none', pack: 'none', gear: 'none', mark: 'none' });
  const skill = { aim: v(), brawl: v(), run: v(), eye: v(), tough: v() }; if (good === 'guard') { skill.aim = min(1, skill.aim + .22); skill.brawl = min(1, skill.brawl + .15); } if (good === 'fetch') skill.run = min(1, skill.run + .3);
  return { i: +id.slice(1), id, name, f, trait, look, skill, good, was: of(WAS[good]), hp: round(76 + skill.tough * 46), loot: 0, gift: Q() < .45 ? of(['hknife', 'pipe', 'hbat', 'hatchet']) : null };
}

export class Settlers {
  constructor(a) { Object.assign(this, { a, made: new Map(), list_: [], t: 0, at: {}, left: [], wayT: 0 }); }
  get s() { return this.a.sim.s; }
  get all() { return this.s.folk ??= {}; }
  get now() { return this.s.day * DAY + this.s.min; }
  get hour() { return this.s.min / 60 % 24; }
  boards() { return this.s.things.filter(t => t.k === 'fboard'); }
  board(id) { return this.s.things.find(t => t.id === id && t.k === 'fboard'); }
  // everybody of one base who is alive, newcomers at the end
  of(t) { return Object.keys(this.all).filter(k => this.all[k].b === t.id && !this.all[k].d).sort((p, q) => (this.all[p].new ? 1 : 0) - (this.all[q].new ? 1 : 0) || +p.slice(1) - +q.slice(1)); }
  who(id) { const p = this.all[id]; let m = this.made.get(id); if (!m || m.s !== p.s) this.made.set(id, m = { s: p.s, m: person(id, p.s) }); return m.m; }
  // is this one of the bases he has something to do with?
  his(t) { const { net, me } = this.a; return !net.on || t.by === net.name || hypot(t.x - me.p.x, t.z - me.p.z) < 70; }

  // ---------- what the place offers ----------
  close(t, o, d = R) { return hypot(o.x - t.x, o.z - t.z) < d; }
  // the boxes they may take from and put into: open to everybody, or the shelves of the garage
  stores(t) { const L = []; for (const o of this.s.things) { const u = JOIN[o.k]?.use; if (u !== 'keep' && u !== 'cool' || o.k === 'fwrack' || o.lock || !this.close(t, o)) continue; L.push({ cool: u === 'cool', x: o.x, z: o.z, y: o.y, a: o.a, t: o, i: (this.s.box['j' + o.id] || {}).i || {}, k: this.s.box['j' + o.id] ? 0 : 'j' + o.id }); } if (this.a.city.inLot(t.x, t.z, 16)) L.push({ home: 1, x: .3, z: .6, y: 0, a: 0, i: this.s.inv }); return L; }
  has(L, need) { return Object.entries(need).every(([k, n]) => L.reduce((s, b) => s + (b.i[k] || 0), 0) >= n); }
  take(L, need) { for (let [k, n] of Object.entries(need)) for (const b of L) { const m = min(n, b.i[k] || 0); if (!m) continue; if (!(b.i[k] -= m)) delete b.i[k]; n -= m; if (n <= 0) break; } }
  give(L, o) { if (!L.length) return; for (const k in o) { const b = k.startsWith('meal.') && L.find(b => b.cool) || L.find(b => b.i[k] > 0) || L.find(b => !b.cool) || L[0]; if (!o[k]) continue; if (b.k) { this.s.box[b.k] = { i: b.i, w: [] }; b.k = 0; } b.i[k] = (b.i[k] || 0) + o[k]; } }
  // how filling something is. Raw things only count when there is somebody to cook them
  fills(k, cook) { if (isDrink(k)) return 0; const v = -(this.a.meal(k)?.[1]?.hunger || 0); if (v > 0) return v; return cook ? { potato: .2, rice: .6, lentil: .6, pasta: .6, onion: .05 }[k] || 0 : 0; }
  food(L, cook) { let n = 0; for (const b of L) for (const k in b.i) if (ITEMS[k]?.[1] === 'food' || k.startsWith('meal.')) n += this.fills(k, cook) * b.i[k]; return n; }
  water(t, L = this.stores(t)) { let n = this.a.city.inLot(t.x, t.z, 16) ? this.s.water : 0; for (const o of this.s.things) if (o.k === 'ftank' && this.close(t, o)) n += o.l || 0; for (const b of L) n += (b.i.wbot || 0) + (b.i.gbot || 0); return floor(n); }
  drink(t, L) { if (this.a.city.inLot(t.x, t.z, 16) && this.s.water >= 1) { this.s.water--; return true; } const o = this.s.things.find(o => o.k === 'ftank' && o.l >= 1 && this.close(t, o)); if (o) { o.l = r2(o.l - 1); return true; } for (const k of ['wbot', 'gbot']) if (this.has(L, { [k]: 1 })) { this.take(L, { [k]: 1 }); return true; } return false; }
  // where they can lie: { x, y, z, a, t }. What stands in a house counts as well as what he built. His own bed stays his own
  beds(t) {
    const { a } = this, B = this.s.bed, L = []; for (const o of this.s.things) { if (!this.close(t, o)) continue; const his = B?.k === 'thing' && B.id === o.id; if (o.k === 'fbunk') { L.push({ x: o.x, y: o.y + .475, z: o.z, a: o.a, t: o }); if (!his) L.push({ x: o.x, y: o.y + 1.355, z: o.z, a: o.a, t: o, top: 1 }); } else if (!his && o.k === 'fbed') L.push({ x: o.x, y: o.y + .475, z: o.z, a: o.a, t: o }); else if (!his && o.k === 'bedroll') L.push({ x: o.x, y: o.y + .075, z: o.z, a: o.a, t: o }); }
    const s = a.city.room(t.x, t.z, 0, t.y); if (s?.fit) { let n = 0; for (const f of s.fit) if (facility(f) === 'bed' && !(B?.k === 'fit' && B.id === s.id && B.i === mark(s, f))) { const [x, y, z, w] = a.rooms.lying(s, f); L.push({ x, y, z, a: w, f, s }); n++; } if (t.hb !== n) t.hb = n; } else for (let i = 0; i < (t.hb || 0); i++) L.push({ far: 1 }); return L;
  }
  hearth(t) { const o = this.s.things.filter(o => JOIN[o.k]?.use === 'stove' && this.close(t, o)).sort((p, q) => (q.f > 0) - (p.f > 0) || (q.k === 'fstove') - (p.k === 'fstove'))[0]; return o || null; }
  // walls or fences round about, or four walls of a house
  walled(t) { const { a } = this; if (a.city.inLot(t.x, t.z, 6) || a.city.room(t.x, t.z, 0, t.y)) return 9; let n = 0; for (const s of a.base.list) if (own(s) && s.p === undefined && !/floor|roof|stairs|steps|bed|lamp/.test(s.t) && this.close(t, s, 20)) n++; return n; }
  // all of it in one place: what the board shows, and why nobody comes
  sum(t) {
    const L = this.stores(t), P = this.of(t), n = P.filter(k => !this.all[k].new).length, cook = P.some(k => this.all[k].j === 'cook') && this.hearth(t), beds = this.beds(t).length, food = this.food(L, cook), water = this.water(t, L), eat = MEAL * (cook ? this.thrift(P) : 1), need = [];
    if (!L.length) need.push('a chest, a crate or a shelf for the stores'); if (beds <= n) need.push(beds ? 'a free bed' : 'beds'); const m = min(MOST, n + 1); if (food < eat * m * 2) need.push('more food'); if (water < CUPS * m * 2) need.push('more water'); if (this.walled(t) < 4) need.push('a few walls or fences round it');
    return { L, P, n, beds, food, water, cook, need, days: n ? food / (eat * n) : food / eat, dry: n ? water / (CUPS * n) : water / CUPS, full: n >= MOST, wait: P.find(k => this.all[k].new) };
  }
  thrift(P) { return P.some(k => this.all[k].j === 'cook' && this.who(k).good === 'cook') ? .6 : .72; }

  // ---------- the hours that pass ----------
  // seen to by one game for everybody
  tick() {
    const { a } = this, h = floor(this.now / 60); if (this.h_ === undefined || h < this.h_ || h - this.h_ > 48) { this.h_ = h; return; } while (this.h_ < h) { this.h_++; for (const t of this.boards()) this.pass(t, this.h_); this.buried(this.h_); a.save(); }
  }
  buried(h) { for (const k in this.all) { const p = this.all[k]; if (p.d ? h * 60 - p.d > 2 * DAY : !this.board(p.b)) { delete this.all[k]; if (p.d) { const S = this.s.bands?.[p.db], i = k.slice(1); if (S) for (const f of 'dhkl') delete S[f + i]; } delete this.s.box['own' + k]; } } }
  pass(t, h) {
    const { a } = this, H = h % 24, now = h * 60, S = this.sum(t), { L, P } = S, eat = S.cook ? this.thrift(P) : 1; let left = P.length;
    if (S.cook && (H === 11 || H === 17)) this.kitchen(t, L, S.n);
    for (const k of P) {
      const p = this.all[k], m = this.who(k), say = (s, bad) => this.tell(t, `${m.name} ${s}`, bad); if (p.new) { if (now - p.new > 14 * 60) { delete this.all[k]; left--; say('got tired of waiting at the board and has moved on.'); } continue; }
      if (p.out) { if (now < p.out) continue; delete p.out; this.returns(t, k, p, m, L, say); if (!this.all[k] || p.d) { left--; continue; } }
      p.hu = r2(clamp((p.hu || 0) + MEAL * eat / 24, -.4, 2)); p.th = r2(clamp((p.th || 0) + CUPS / 24, -1, 9)); if (p.j === 'follow') { if (p.f && !this.near_(p.f)) this.goHome(k); }
      if ([8, 13, 19].includes(H) || p.hu > .4) for (let n = 0; n < 4 && p.hu > .08; n++) { const f = this.pickFood(L); if (!f) break; this.take(L, { [f]: 1 }); p.hu = r2(p.hu - this.fills(f)); } while (p.th >= 1 && this.drink(t, L)) p.th = r2(p.th - 1);
      const bed = P.indexOf(k) < S.beds, w = clamp(.62 + (p.hu < .3 ? .18 : p.hu > .7 ? -.45 : 0) + (p.th < 1.5 ? .08 : p.th > 3 ? -.45 : 0) + (bed ? .06 : -.3) + (S.cook ? .1 : 0) + (S.n > 1 ? .05 : 0) - (p.j === 'fetch' ? .08 : 0) + (p.j === 'rest' ? .04 : 0)); p.mo = r2((p.mo ?? .7) + clamp(w - (p.mo ?? .7), -.028, .03)); const B = this.s.bands?.['h' + t.id], i = k.slice(1); if (B?.['h' + i] && p.hu < .5) { B['h' + i] = round(B['h' + i] + 1.6); if (B['h' + i] >= m.hp) delete B['h' + i]; }
      if (p.mo < .07) { this.leaves(k, `has had enough and is gone. ${p.hu > .7 ? 'There was nothing to eat.' : p.th > 3 ? 'There was nothing to drink.' : 'It was no life.'}`); left--; continue; } if (p.mo < .25 && H === 9) say(p.hu > .7 ? 'is hungry and thinks of leaving.' : p.th > 3 ? 'is thirsty and thinks of leaving.' : 'is not happy here and thinks of leaving.', 1);
      if (p.j === 'farm' && this.awake(k, P, H)) this.till(t, L, m); if (p.j === 'mend' && this.awake(k, P, H)) this.fix(t, L, m); if (p.j === 'fetch' && H >= 8 && H < 13 && p.od !== floor(h / 24) && p.hu < .8) { p.od = floor(h / 24); p.out = now + (5 + (random() * 4 | 0)) * 60; const B = a.bandits.live.get('h' + t.id), q = B?.q.find(q => q.i === m.i); if (q) this.at[k] = [q.x, q.z]; }
    }
    // somebody who has read the board
    if (!S.wait && !S.full && !S.need.length && H > 7 && H < 19 && random() < (S.n ? .05 : .16)) this.comes(t);
  }
  near_(n) { const { net } = this.a; return !net.on || n === net.name || net.mates.some(p => p.name === n); }
  comes(t) { let n; do n = 'p' + (1e5 + random() * 9e5 | 0); while (this.all[n]); let s; const used = new Set(Object.keys(this.all).map(k => this.who(k).name)); for (let i = 0; i < 9; i++) { s = random() * 1e9 | 0; if (!used.has(person(n, s).name)) break; } this.all[n] = { s, b: t.id, j: 'rest', hu: .3, th: 1, mo: .6, new: this.now }; const m = this.who(n); if (m.gift) this.s.box['own' + n] = { i: {}, w: [{ k: m.gift, e: r2(.4 + random() * .5) }] }; this.tell(t, 'Somebody is standing at the noticeboard and asks for a place.'); return n; }
  leaves(k, why) { const p = this.all[k], t = this.board(p.b), m = this.who(k), q = this.body(k); if (q) { q.off = 1; p.off = 1; p.new = undefined; } delete this.all[k]; delete this.s.box['own' + k]; if (why && t) this.tell(t, `${m.name} ${why}`, 1); }
  pickFood(L) { let best = null, bs = -1; for (const b of L) for (const k in b.i) { const v = this.fills(k); if (!(v > 0)) continue; const s = k.startsWith('meal.') ? 9 - Number(k.split('.')[2]) * 1e-6 : 1 - abs(v - .3); if (s > bs) { bs = s; best = k; } } return best; }
  // the cook turns what is raw into meals, as long as there are not enough of them
  kitchen(t, L, n) {
    const f = this.hearth(t); if (!f) return; let have = 0; for (const b of L) for (const k in b.i) if (k.startsWith('meal.')) have += b.i[k]; if (!(f.f > 0)) { if (!this.has(L, { plank: 1 })) return; this.take(L, { plank: 1 }); f.f = f.k === 'fstove' ? 5 : 3; }
    for (let g = 0; g < 4 && have < n; g++) { const k = Object.keys(DISH).filter(k => { const M = DISH[k]; return !M.drink && -M.e.hunger > .3 && this.has(L, M.use) && this.water(t, L) >= (M.w || 0); }).sort((p, q) => (DISH[q].p || 1) * -DISH[q].e.hunger - (DISH[p].p || 1) * -DISH[p].e.hunger)[0]; if (!k) return; const M = DISH[k]; this.take(L, M.use); for (let i = 0; i < (M.w || 0); i++) this.drink(t, L); this.give(L, { [plate(k, .75)]: M.p || 1, ...(M.back ? { [M.back]: 1 } : {}) }); have += M.p || 1; }
  }
  plots(t) { return this.a.base.list.filter(p => p.t === 'bed' && p.p === undefined && this.close(t, p)); }
  till(t, L, m) {
    let n = 0; const most = m.good === 'farm' ? 4 : 2; for (const p of this.plots(t)) { if (n >= most) break; if (p.age === undefined) { if (!this.has(L, { seed: 1 })) continue; this.take(L, { seed: 1 }); p.age = 0; p.wet = 0; n++; } else if (p.age >= 72) { delete p.age; delete p.wet; this.give(L, { potato: 5 + (random() * (m.good === 'farm' ? 6 : 4) | 0), seed: 2 }); n++; } else if (!(p.wet > 4) && this.drink(t, L)) { p.wet = 26; n++; } } if (n) this.a.base.dirty?.();
  }
  harm(t) { return this.a.base.list.filter(p => p.p === undefined && this.close(t, p) && p.hp < maxHp(p) * .96); }
  fix(t, L, m) { let n = m.good === 'mend' ? 3 : 1; for (const p of this.harm(t)) { const c = mendCost(p); if (!c || !this.has(L, c)) continue; this.take(L, c); p.hp = maxHp(p); if (!--n) break; } }
  returns(t, k, p, m, L, say) {
    const armed = this.arms(k), o = {}, n = 3 + round(m.skill.eye * 3) + (m.good === 'fetch' ? 2 : 0), sum = FINDS.reduce((s, f) => s + f[1], 0), r = random(); if (r < (armed.gun ? .006 : armed.blade ? .012 : .03) * (1.3 - m.skill.run)) { p.d = this.now; p.db = 'x'; return this.tell(t, `${m.name} went out this morning and has not come back.`, 1); }
    for (let i = 0; i < n; i++) { let q = random() * sum; for (const [f, w, most] of FINDS) if ((q -= w) <= 0) { o[f] = (o[f] || 0) + 1 + (random() * most | 0); break; } } this.give(L, o); if (r < .14) { const B = (this.s.bands ??= {})['h' + t.id] ??= {}, i = k.slice(1); B['h' + i] = round(max(12, (B['h' + i] ?? m.hp) * (.45 + random() * .3))); } p.back = r < .14 ? 2 : 1; const N = Object.entries(o).slice(0, 4).map(([f, n]) => `${n} × ${ITEMS[f][0].toLowerCase()}`); say(`is back${r < .14 ? ', hurt,' : ''} with ${N.join(', ')}${Object.keys(o).length > 4 ? ' and more' : ''}.`, r < .14);
  }
  // sleeping hours: one who stands guard sleeps by day, a second one by night, so that somebody is always up
  awake(k, P, H = this.hour) { const p = this.all[k]; if (p.new) return true; if (p.j === 'guard') { const n = P.filter(o => this.all[o].j === 'guard').indexOf(k); return n % 2 ? H >= 6 && H < 22 : H < 7 || H >= 14; } const e = (+k.slice(1) % 10) / 10; return H >= 6.3 + e && H < 22 + e; }
  tell(t, s, bad) { const { net } = this.a; if (net.on) net.ev({ t: 'ft', b: t.id, s, bad: bad ? 1 : 0 }, t.x, t.z, 1e6); if (this.his(t)) this.a.toast(s, bad); }
  told(o) { const t = this.board(o.b); if (t && this.his(t)) this.a.toast(String(o.s).slice(0, 160), o.bad ? 1 : 0); }

  // ---------- as bands ----------
  // the bases with somebody in them, and those who are out with one of the players
  bands() {
    const F = this.all, L = [], B = {}; this.keepT = 1; for (const k in F) { const p = F[k]; if (p.d) { (B[p.db] ??= []).push(k); continue; } if (p.out) continue; if (p.j === 'follow' && p.f) (B['w' + p.f] ??= []).push(k); else (B['h' + p.b] ??= []).push(k); }
    for (const id in B) { let b = (this.bs ??= {})[id]; if (id[0] === 'h') { const t = this.board(id.slice(1)); if (!t) continue; b ??= this.bs[id] = { id, k: 'home', g: 'own', own: 1, m: [0, MOST] }; Object.assign(b, { t, x: t.x, z: t.z, a: t.a * 180 / PI, who: t.by || 'you' }); } else if (id[0] === 'w') { const n = id.slice(1), { net, me } = this.a, f = !net.on || n === net.name ? me.p : net.mates.find(p => p.name === n); if (!f) continue; b ??= this.bs[id] = { id, k: 'walk', g: 'own', own: 1, m: [0, MOST], f: n, a: 0 }; Object.assign(b, { x: f.x ?? f.at?.[0], z: f.z ?? f.at?.[1], who: n }); if (!Number.isFinite(b.x)) continue; } else continue; b.l = B[id]; L.push(b); } return this.list_ = L;
  }
  band(id) { return this.bands().find(b => b.id === id); }
  // them as bandits.js wants to have them
  men(b) { return (b.l || []).filter(k => this.all[k]).map(k => this.man(k)); }
  man(k) { const m = this.who(k), A = this.arms(k), g = A.sig; if (m.sig !== g) { m.sig = g; m.gun = A.gun; m.blade = A.blade || 'fists'; m.ammo = A.ammo; m.look_ = this.dressed(k, m); } return { ...m, look: m.look_ }; }
  // what they have on them: the first gun, the first thing to hit with, and the rounds for the gun
  arms(k) { const b = this.s.box['own' + k], w = b?.w || [], gun = w.find(t => WEAPONS[t.k]?.gun)?.k || null, blade = w.find(t => WEAPONS[t.k] && !WEAPONS[t.k].gun)?.k || null; return { gun, blade, ammo: gun ? b.i[WEAPONS[gun].ammo] || 0 : 0, sig: [gun, blade, ...Object.keys(b?.i || {}).filter(isGarb).sort()].join() }; }
  dressed(k, m) { const o = {}, i = this.s.box['own' + k]?.i || {}; for (const g of Object.keys(i)) if (isGarb(g)) { const { s, v, c } = apart(g); o[s] = v; if (c) o[s + 'Col'] = c; } return tidy({ ...m.look, ...o }); }
  body(k) { const i = +k.slice(1); return this.a.bandits.list.find(q => q.band.b.own && q.i === i && q.st !== 'dead'); }
  // who has come, who has gone, and what they have been given since
  muster(B) {
    const T = this.a.bandits, L = this.men(B.b), S = T.st(B.b.id); for (const q of [...B.q]) { const m = L.find(m => m.i === q.i); if (!m) { if (q.st === 'dead' && S['d' + q.i]) continue; if (q.st !== 'leave') this.at['p' + q.i] = [q.x, q.z, q.g]; if (q.off && q.st !== 'leave' && !B.by) { if (q.d > 60 || q.d > 26 && !q.shown || (q.offT = (q.offT || 0) + .5) > 45) q.st = 'leave'; continue; } B.q.splice(B.q.indexOf(q), 1); T.drop(q); continue; } if (q.sig !== m.sig) this.outfit(q, m); }
    for (const m of L) if (!B.q.some(q => q.i === m.i)) { const [x, z, yaw, y] = this.start(B.b, m); this.kit_(B, T.mint(B, m, { id: 'own-' + m.i, x, z, yaw, y: y ?? undefined, d: S['d' + m.i] }), m); } B.q.sort((p, q) => p.i - q.i); B.q.forEach((q, n) => { q.slot = n; });
  }
  kit_(B, q, m) { q.sig = m.sig; q.disarmed = m.gun || m.blade !== 'fists' ? 0 : 1; if (q.st === 'dead') return; this.a.bandits.weapons(q); q.gun = m.gun; this.load(q, m); q.up = 0; }
  // the place is left behind: where each of them was
  part(B) { for (const q of B.q) if (q.st !== 'dead' && q.st !== 'leave') this.at['p' + q.i] = q.from ? [...q.from] : [q.x, q.z, q.g]; }
  chat(q) { const p = this.all['p' + q.i]; if (p && !p.new) this.a.bandits.say(q, p.th > 3 ? SAYS.dry : p.hu > .7 ? SAYS.hungry : (p.mo ?? .7) < .3 ? SAYS.low : SAYS.fine); }
  outfit(q, m) { const T = this.a.bandits; q.sig = m.sig; const l = q.m.look; q.m = m; q.K.look = m.look; q.K.arm = T.armour(m); if (q.H && JSON.stringify(l) !== JSON.stringify(m.look)) q.H.wear(m.look); if (q.st === 'dead') return; q.disarmed = m.gun || m.blade !== 'fists' ? 0 : 1; T.weapons(q); q.gun = m.gun; q.arm = null; q.bareA = undefined; this.load(q, m); }
  load(q, m) { const n = q.gun ? m.ammo : 0, W = q.gun && WEAPONS[q.gun]; q.mag = W ? min(W.mag, n) : 0; q.spare = max(0, n - q.mag); q.had = n; }
  // rounds fired come out of what they carry
  spent(q) { if (!q.gun) return; const n = q.mag + q.spare, u = q.had - n; if (u <= 0) return; q.had = n; const b = this.s.box['ownp' + q.i], k = WEAPONS[q.gun].ammo; if (b?.i[k]) { b.i[k] -= u; if (b.i[k] <= 0) delete b.i[k]; } }
  // where one of them is when the place comes into being round him
  start(b, m) {
    const { city, me } = this.a, k = m.id, p = this.all[k], w = this.at[k]; if (b.k === 'walk') { const f = b; if (w && hypot(w[0] - f.x, w[1] - f.z) < 40) return [w[0], w[1], 0, w[2]]; return [...this.spot(f.x, f.z, 1.6, 4, me.p.y) || [f.x, f.z], 0]; }
    const t = b.t; if (w && hypot(w[0] - t.x, w[1] - t.z) < 60) return [w[0], w[1], 0, w[2]]; if (p?.new && this.now - p.new < 25 || p?.back) for (let i = 0; i < 24; i++) { const a = random() * 6.3, x = t.x + sin(a) * 34, z = t.z + cos(a) * 34; if (city.free(x, z, .4) && !(city.depth(x, z) > .2) && !this.a.nav.sees(me.p.x, me.p.z, x, z)) return [x, z, a + PI]; } return [...this.spot(t.x, t.z, 1.2, 6, t.y) || [t.x, t.z], random() * 6.3, t.y];
  }
  spot(x, z, r0, r1, y) { const C = this.a.bikeCircles(); for (let i = 0; i < 30; i++) { const a = random() * 6.3, r = r0 + (r1 - r0) * i / 30, X = x + sin(a) * r, Z = z + cos(a) * r; if (this.free(X, Z, y) && !C.some(c => hypot(c[0] - X, c[1] - Z) < c[2] + .3)) return [X, Z]; } return null; }

  // ---------- each frame ----------
  update(dt) {
    for (const B of this.a.bandits.live.values()) if (B.b.k === 'walk' && !B.by) this.alight(B); if ((this.t -= dt) > 0) return; this.t = 1.5; const { a } = this; for (const B of a.bandits.live.values()) if (B.b.own && !B.by) for (const q of B.q) if (q.st !== 'dead') { this.spent(q); if (q.hp < q.m.hp && (this.all['p' + q.i]?.hu ?? 1) < .5) q.hp = min(q.m.hp, q.hp + .027); } this.shutAll();
  }
  // the doors they have opened are shut again once nobody stands in them
  shutAll() { const { a } = this, { base, rooms } = a, now = a.bandits.t, busy = (x, z, r) => [a.me.p, ...a.net.mates, ...a.bandits.list.filter(p => p.st !== 'dead')].some(p => hypot(p.x - x, p.z - z) < r); this.left = this.left.filter(([s, t]) => { if (now - t < 1.6) return true; if (now - t > 60) return false; if (s.fit !== undefined || s.rects) { const d = rooms.door(s); if (d.c || d.b || d.br) return false; if (busy(s.x, s.z, 1.5) || rooms.held(s)) return true; rooms.swing(s, 1); return false; } if (!s.o || !base.list.includes(s)) return false; if (busy(s.x, s.z, 1.15)) return true; base.toggle(s); a.snd.by(s).play('shut', .5); return false; }); }
  get P() { return (this.mz ??= this.a.estate.maze(1, (x, z, y) => this.ground(x, z, y))).o; }
  // indoors the plan of the rooms says where there is room, in the yard of the garage what stands there. undefined: neither
  ground(x, z, y) {
    const { city, rooms, world, base } = this.a, s = city.room(x, z, 0, y); if (s && !s.base) { const G = rooms.grid(s), [u, v] = toLocal(s, x, z); if (!s.lv && v < .6 && abs(u - s.u) < .3) return true; const i = floor((u + s.w / 2) / G.C), j = floor(v / G.C); return i >= 0 && j >= 0 && i < G.nu && j < G.nv && !G.b[j * G.nu + i]; }
    const e = this.entry(x, z); if (e) return !rooms.door(e).b; if (!city.inLot(x, z, 1)) return undefined; for (const L of [world.boxes, world.dyn]) for (const [p, q, c, d] of L) if (hypot(x - min(max(x, p), c), z - min(max(z, q), d)) < .24) { if (L === world.dyn && base.near(x, z, .4, s => !own(s) && opens(s))) continue; return false; } for (const [p, q, r] of world.circles) if (hypot(x - p, z - q) < r + .22) return false; return true;
  }
  // the house whose front door this is the step of
  entry(x, z, r = .3, out = 1.2) { for (const c of this.a.city.around(x, z, 1)) for (const s of c.shops) { if (!s.open || s.base || s.lv || abs(s.mx - x) > s.mr + 2 || abs(s.mz - z) > s.mr + 2) continue; const [u, v] = toLocal(s, x, z); if (abs(u - s.u) < r && v > -out && v < .6) return s; } return null; }
  free(x, z, y) { const g = this.P.floor(x, z, y); return abs(g - y) < .8 && this.P.free(x, z, g); }
  // the way from one place to another over floors, stairs and through doors, as a list of corners, or null
  route(x0, z0, y0, x1, z1, y1, most = 4200) {
    const { floor: ground, free } = this.P, I = x => floor(x / D), i1 = I(x1), j1 = I(z1), M = new Map(), H = [], tag = (i, j, y) => (i + 4e4) * 1e8 + (j + 4e4) * 1e3 + round(y / 1.2), h = (i, j) => { const p = abs(i - i1), q = abs(j - j1); return (max(p, q) + .42 * min(p, q)) * 1.25; }, F = new Map(), ok = (i, j, y) => { const k = tag(i, j, y); let v = F.get(k); if (v === undefined) F.set(k, v = free((i + .5) * D, (j + .5) * D, y)); return v; };
    const push = v => { let i = H.length; H.push(v); while (i) { const p = (i - 1) >> 1; if (H[p].f <= v.f) break; H[i] = H[p]; i = p; } H[i] = v; }, pop = () => { const t = H[0], v = H.pop(); if (H.length) { let i = 0; for (; ;) { let q = i * 2 + 1; if (q >= H.length) break; if (q + 1 < H.length && H[q + 1].f < H[q].f) q++; if (H[q].f >= v.f) break; H[i] = H[q]; i = q; } H[i] = v; } return t; };
    const a = { i: I(x0), j: I(z0), y: y0, d: 0, f: 0, p: null }; M.set(tag(a.i, a.j, y0), a); push(a); let n = 0, end = null, best = a, bh = 1e9; while (H.length && n++ < most) { const c = pop(); if (c.x) continue; c.x = 1; const e = h(c.i, c.j); if (e < bh && abs(c.y - y1) < 1.3) { bh = e; best = c; } if (abs(c.i - i1) <= 1 && abs(c.j - j1) <= 1 && abs(c.y - y1) < 1.3) { end = c; break; }
      for (const [p, q, w] of D8) { const i = c.i + p, j = c.j + q; if (p && q && (!ok(c.i + p, c.j, c.y) || !ok(c.i, c.j + q, c.y))) continue; const g = ground((i + .5) * D, (j + .5) * D, c.y); if (abs(g - c.y) > .62 || !ok(i, j, g)) continue; const k = tag(i, j, g), d = c.d + w, o = M.get(k); if (o && o.d <= d) continue; const v = { i, j, y: g, d, f: d + h(i, j), p: c }; M.set(k, v); push(v); } }
    if (!end) { if (bh > 6 || best === a) return null; end = best; } const W = []; for (let c = end; c.p; c = c.p) W.push([(c.i + .5) * D, (c.j + .5) * D, c.y]); W.reverse(); // corners only
    const O = []; let u = [x0, z0, y0]; for (let i = 0; i < W.length;) { let k = i; for (let j = min(W.length - 1, i + 9); j > i; j--) if (this.straight(u, W[j])) { k = j; break; } O.push(W[k]); u = W[k]; i = k + 1; } return O;
  }
  straight(p, q) { const d = hypot(q[0] - p[0], q[1] - p[1]), n = max(1, floor(d / .25)); if (abs(p[2] - q[2]) > .5) return false; for (let i = 1; i <= n; i++) { const x = p[0] + (q[0] - p[0]) * i / n, z = p[1] + (q[1] - p[1]) * i / n; if (!this.free(x, z, p[2])) return false; } return true; }
  // one step of the way there. Gives back how far it still is, or -1 when no way leads there
  step(q, x, z, y, speed, dt) {
    const T = this.a.bandits, { base, snd } = this.a, c = T.t, key = `${x.toFixed(1)},${z.toFixed(1)}`; if (q.wk !== key || q.again) { if (this.wayT > c - .05) { q.want = 0; return 9; } this.wayT = c; q.wk = key; q.again = 0; q.way_ = this.route(q.x, q.z, q.g, x, z, y); q.st_ = [q.x, q.z, c]; q.jam = q.jamK === key ? q.jam || 0 : 0; q.jamK = key; } if (!q.way_) { const l = hypot(x - q.x, z - q.z); if (l < 9 || q.farT > 60) return -1; q.farT = (q.farT || 0) + dt; T.walk(q, x, z, speed, dt); if (c - q.st_[2] > 1.5) q.again = 1; return l; } q.farT = 0;
    const W = q.way_; while (W.length && hypot(W[0][0] - q.x, W[0][1] - q.z) < (W.length > 1 ? .3 : .22)) W.shift(); const g = W[0] || [x, z], dx = g[0] - q.x, dz = g[1] - q.z, d = hypot(dx, dz), far = hypot(x - q.x, z - q.z); if (!W.length && far > .5 && far < .9) { return .2; } if (!W.length) return min(far, .2);
    const yaw = atan2(dx, dz), off = T.turn(q, yaw, dt, 7); q.want = speed * (d < .6 && W.length < 2 ? .6 : 1); const m = min(d, clamp(1.25 - off * .8, .08) * q.v * dt); q.x += sin(yaw) * m; q.z += cos(yaw) * m; q.moved = 1; q.dir = 0;
    if ((q.dT = (q.dT || 0) - dt) <= 0) { q.dT = .16; const s = base.near(q.x, q.z, .85, s => opens(s) && !s.o && s.t !== 'garage' && s.t !== 'shutter', q.g); if (s && this.across(s, q, yaw)) { base.toggle(s, base.sideOf(s, q)); snd.by(q).play('gate', .6); this.left.push([s, T.t]); } const e = this.entry(q.x, q.z, .7, 1), d = e && this.a.rooms.door(e); if (d?.c && !d.b && !d.br && this.a.rooms.pass(e)) this.left.push([e, T.t]); }
    if (c - q.st_[2] > 1.4) { if (hypot(q.x - q.st_[0], q.z - q.st_[1]) < .22) { q.again = 1; if (++q.jam > 3) { q.jam = 0; if (!q.shown || q.d > 30) { const w = W[min(2, W.length - 1)]; q.x = w[0]; q.z = w[1]; q.g = w[2]; } else return -1; } } q.st_ = [q.x, q.z, c]; } return max(far, .5);
  }
  across(s, q, yaw) { const w = atan2(s.x - q.x, s.z - q.z); return abs(wrap(w - yaw)) < 1.2; }

  // ---------- a day in the base ----------
  live(B, q, dt) {
    const T = this.a.bandits, k = 'p' + q.i, p = this.all[k], { b } = B; if (q.off || !p) return this.depart(B, q, dt); if (b.k === 'walk') return this.trail(B, q, dt); if (q.turnT > 0 && !q.fix) { q.turnT -= dt; T.turn(q, atan2(q.face[0] - q.x, q.face[1] - q.z), dt, 4); return; }
    if ((q.pt = (q.pt || 0) - dt) <= 0 || q.pj !== p.j + (p.new ? 1 : 0) || q.plan && !p.new && (q.plan.k !== 'bed') !== this.awake(k, b.l)) { const P = this.choose(B, q, k, p); q.pj = p.j + (p.new ? 1 : 0); if (!q.plan || q.plan.k !== P.k || !(P.k === 'bed' && q.fix && P.hold?.[0] === q.fix[0] && P.hold[1] === q.fix[1]) && hypot(P.x - q.plan.x, P.z - q.plan.z) > .3) { q.plan = P; q.there = 0; q.fails = 0; if (q.fix) this.rise(q); } q.pt = P.t; }
    const P = q.plan; if (!P) { q.act = 0; return; } if (q.fix) { const [x, y, z, a] = q.fix, k = 1 - Math.exp(-7 * dt); q.x += (x - q.x) * k; q.z += (z - q.z) * k; q.g += (y - q.g) * k; q.yaw += wrap(a - q.yaw) * k; q.act = P.act; return; }
    if (!q.there) { q.act = 0; const d = this.step(q, P.x, P.z, P.y ?? q.g, (P.v || 1.05) * q.gait, dt); if (d < 0) { q.fails = (q.fails || 0) + 1; if (P.bed) (q.bad ??= {})[P.bed] = 1; q.pt = min(q.pt, 1 + q.fails * 2); q.plan = null; q.there = 0; return; } if (d < .3) q.there = 1; return; }
    if (P.hold) { q.fix = P.hold; q.from = [q.x, q.z, q.g]; return; } if (P.yaw !== undefined) T.turn(q, P.yaw, dt, 4); else if (!P.act) { if (random() < dt * .3) q.lookY = q.yaw + (random() - .5) * 2.4; if (q.lookY !== undefined) T.turn(q, q.lookY, dt, 2); } q.act = P.act || 0; if (P.act === 5 && (q.knock = (q.knock || 0) - dt) <= 0) { q.knock = .75; if (q.d < 26) this.a.snd.by(q).play('tap', .35); }
  }
  rise(q) { if (!q.fix) return; q.fix = null; q.act = 0; if (q.from) { [q.x, q.z, q.g] = q.from; q.from = null; } q.again = 1; }
  // away from here for good
  depart(B, q, dt) { const T = this.a.bandits; this.rise(q); q.act = 0; const b = B.b; if (!q.goal) { const a = atan2(q.x - b.x, q.z - b.z) + (random() - .5); q.goal = [q.x + sin(a) * 70, q.z + cos(a) * 70]; } T.walk(q, q.goal[0], q.goal[1], 1.5, dt); }
  // what to do next. x, z: where, act: what it looks like, hold: exactly how to lie or sit, t: for how long
  choose(B, q, k, p) {
    const { a } = this, { b } = B, t = b.t, H = this.hour, m = this.who(k), side = (o, r, f = 0, shared) => { for (const w of [f, f + PI, f + PI / 2, f - PI / 2, f + .8, f - .8]) { const x = o.x + sin(o.a + w) * r, z = o.z + cos(o.a + w) * r; if (this.free(x, z, o.y ?? q.g) && (shared || !a.bandits.list.some(p => p !== q && p.st !== 'dead' && p.plan && hypot(p.plan.x - x, p.plan.z - z) < .55))) return { x, z, y: o.y, yaw: atan2(o.x - x, o.z - z) }; } return null; }, idle = () => { const s = this.spot(t.x, t.z, 1.5, 9, t.y) || [q.x, q.z]; return { k: 'idle', x: s[0], z: s[1], y: t.y, t: 8 + random() * 16 }; };
    if (p.new) { const s = side(t, .95); return s ? { k: 'ask', ...s, yaw: undefined, t: 20 } : idle(); } if (p.back) delete p.back;
    if (!this.awake(k, b.l)) { const id = o => o.y.toFixed(2) + o.x.toFixed(1) + o.z.toFixed(1), taken = new Set(B.q.filter(p => p !== q && p.st !== 'dead' && p.plan?.bed).map(p => p.plan.bed)); for (const o of this.beds(t).filter(o => !o.far && !taken.has(id(o)) && !q.bad?.[id(o)])) { const s = o.f ? this.byBed(o) : side({ x: o.x, z: o.z, a: o.a, y: o.t.y }, o.t.k === 'bedroll' ? .6 : .82, PI / 2, 1); if (s) return { k: 'bed', bed: id(o), x: s.x, z: s.z, y: s.y, act: 4, hold: [o.x, o.y, o.z, o.a], t: 40, v: 1 }; } const s = this.spot(t.x, t.z, 1.2, 5, t.y); return s ? { k: 'bed', x: s[0], z: s[1], y: t.y, act: 0, t: 40 } : idle(); }
    const seats = () => this.s.things.filter(o => JOIN[o.k]?.use === 'sit' && this.close(t, o, 18) && !a.bandits.list.some(p => p !== q && p.plan?.o === o && p.st !== 'dead') && hypot(o.x - a.me.p.x, o.z - a.me.p.z) > .4), sit = L => { const o = any(L), s = side(o, .55); return s && { k: 'sit', o, x: s.x, z: s.z, y: s.y, act: 1, hold: [o.x + sin(o.a) * .04, o.y + (o.k === 'farm' ? 0 : -.03), o.z + cos(o.a) * .04, o.a], t: 25 + random() * 35 }; }, fire = this.hearth(t), warm = () => { const s = fire && side(fire, fire.k === 'ffire' ? .95 : .85); return s && { k: 'warm', ...s, act: fire.f > 0 ? 2 : 0, t: 14 + random() * 16 }; };
    const meal = H > 7.6 && H < 8.4 || H > 12.8 && H < 13.6 || H > 18.8 && H < 19.6; if (meal && p.j !== 'guard') { const L = seats(); const P = L.length && sit(L) || warm(); if (P) return P; }
    if (p.j === 'guard') { const L = this.rounds(t, b); if (L.length) { q.leg = ((q.leg ?? (q.i % L.length)) + (random() < .8 ? 1 : 2)) % L.length; const [x, z, y] = L[q.leg], w = atan2(x - t.x, z - t.z); return { k: 'round' + q.leg, x, z, y, yaw: w + (random() - .5), t: 14 + random() * 14, v: 1 }; } return idle(); }
    if (p.j === 'cook' && fire && (H > 10.5 && H < 13 || H > 16.5 && H < 19)) { const s = side(fire, fire.k === 'ffire' ? .8 : .72); if (s) return { k: 'cook', ...s, act: 6, t: 30 }; }
    if (p.j === 'farm') { const L = this.plots(t); if (L.length && random() < .75) { q.row = ((q.row || 0) + 1) % L.length; const o = L[q.row], [x, z] = a.base.standBy(o, q); if (this.free(x, z, q.g)) return { k: 'farm' + q.row, x, z, y: q.g, yaw: atan2(o.x - x, o.z - z), act: 3, t: 12 + random() * 12 }; } }
    if (p.j === 'mend') { const L = this.harm(t), W = L.length ? L : random() < .4 ? a.base.list.filter(o => own(o) && this.close(t, o, 14) && !/floor|roof/.test(o.t)) : []; if (W.length) { const o = any(W), w = o.a ?? 0; for (const s of [1, -1]) { const x = o.x + sin(w) * .62 * s, z = o.z + cos(w) * .62 * s; if (this.free(x, z, o.y ?? q.g)) return { k: 'mend', x, z, y: o.y, yaw: atan2(o.x - x, o.z - z), act: L.length ? 5 : 3, t: 10 + random() * 10 }; } } }
    if (p.j === 'cook' && random() < .4) { const S = this.stores(t).filter(o => o.t), o = S.length && any(S), s = o && side(o, .75); if (s) return { k: 'store', ...s, act: 3, t: 8 + random() * 6 }; }
    const r = random(), L = seats(); return r < .4 && L.length && sit(L) || r < .65 && warm() || idle();
  }
  byBed(o) { const F = this.a.rooms.frame(o.s, o.f), R = p => roomAt(o.s, ...toLocal(o.s, ...p)), at = R(F.at(0, 0)); for (const r of [.32, .45, .6]) for (const [p, q] of [[0, F.d / 2 + r], [F.w / 2 + r, 0], [-F.w / 2 - r, 0], [F.w / 2 + r, F.d * .3], [-F.w / 2 - r, F.d * .3], [0, -F.d / 2 - r]]) { const [x, z] = F.at(p, q); if (at && R([x, z]) !== at) continue; const y = this.a.city.floor(x, z, o.y); if (this.free(x, z, y)) return { x, z, y }; } return null; }
  // where a guard goes: round what has been built, just outside it, or before the door of a house
  rounds(t, b) {
    const { a } = this, c = a.bandits.t; if (b.rd && c - b.rdT < 45) return b.rd; b.rdT = c; const L = [], P = a.base.list.filter(s => this.close(t, s, 20) && s.p === undefined), s = a.city.room(t.x, t.z, 0, t.y), far = P.length ? clamp(max(...P.map(s => hypot(s.x - t.x, s.z - t.z))) + 1.8, 5, 17) : 6; let cx = t.x, cz = t.z, y = t.y; if (s) { cx = s.x + sin(s.a) * 4; cz = s.z + cos(s.a) * 4; y = a.city.land(cx, cz); }
    for (let i = 0; i < 8; i++) { const w = i / 8 * 6.283; for (const r of s ? [4, 2.5, 6] : [far, far * .8, far + 2, far * .6]) { const x = cx + sin(w) * r, z = cz + cos(w) * r, g = a.city.floor(x, z, 1e9); if (abs(g - y) < 2.5 && this.free(x, z, g) && !(a.city.depth(x, z) > .1)) { L.push([x, z, g]); break; } } } return b.rd = L;
  }
  // ---------- out with him ----------
  trail(B, q, dt) {
    const { a } = this, T = a.bandits, { b } = B, k = 'p' + q.i, f = T.folk().find(f => f.name === b.f); if (this.awake && q.fix) this.rise(q); if (!f) { if (a.me.dead || !this.near_(b.f)) this.goHome(k); return; } const d = hypot(f.x - q.x, f.z - q.z), n = B.q.filter(o => o.st !== 'dead').indexOf(q);
    if (f.wheels) { if (f.cab && n < 3) { if (d < 7 && f.v < 9.5) { q.ride = 1; T.say(q, SAYS.come); q.st = 'leave'; if (f.me) a.toast(`${q.name} gets in.`); return; } } if (d > 48) { T.say(q, SAYS.home, 1); if (f.me) a.toast(`${q.name} cannot keep up and goes back to the base.`); return this.goHome(k); } }
    if (d > 34 && !q.shown && !f.wheels) { const s = this.behind(f); if (s) { q.x = s[0]; q.z = s[1]; q.g = a.city.floor(...s, 1e9); } return; } const w = (f.yaw || 0) + PI + (n % 2 ? .7 : -.7) * (1 + n * .2), X = f.x + sin(w) * (1.5 + n * .5), Z = f.z + cos(w) * (1.5 + n * .5), e = hypot(X - q.x, Z - q.z); if (q.turnT > 0) { q.turnT -= dt; T.turn(q, atan2(q.face[0] - q.x, q.face[1] - q.z), dt, 4); return; }
    if (d < 2.6 || e < .7 || f.v < .3 && d < 3.6) { q.act = 0; if (random() < dt * .3) q.lookY = q.yaw + (random() - .5) * 2.4; if (q.lookY !== undefined) T.turn(q, q.lookY, dt, 2); return; }
    const v = clamp(.9 + (d - 2) * .75, .9, 5.4); if ((q.see = (q.see || 0) - dt) <= 0) { q.see = .4; q.line = abs(f.y - q.g) < .9 && a.city.clear(q.x, q.z, f.x, f.z, .25, 0, q.g) && !a.base.field.cross(q.x, q.z, f.x, f.z, 'walk', q.g, .2) && !a.world.blocks?.(q.x, q.z, f.x, f.z); if (!q.line && d < 24) { const t = [round(f.x * 1.4) / 1.4, round(f.z * 1.4) / 1.4, f.y]; if (!q.to_ || hypot(q.to_[0] - t[0], q.to_[1] - t[1]) > 1.2) q.to_ = t; } } if (q.line || d >= 24) { const s = f.v > .3 || d > 5 ? [f.x, f.z] : [X, Z]; T.walk(q, s[0], s[1], v, dt); } else if (q.to_ && this.step(q, q.to_[0], q.to_[1], q.to_[2], v, dt) < 0) T.walk(q, f.x, f.z, v, dt);
  }
  behind(f) { const { a } = this; for (let i = 0; i < 16; i++) { const w = (f.yaw || 0) + PI + (random() - .5) * 2.6, r = 9 + random() * 8, x = f.x + sin(w) * r, z = f.z + cos(w) * r; if (a.city.free(x, z, .35) && !(a.city.depth(x, z) > .3) && (i > 9 || !a.nav.sees(f.x, f.z, x, z))) return [x, z]; } return null; }
  // those in the car get out again when he does. Called for the ones who ride
  alight(B) { const T = this.a.bandits, f = T.folk().find(f => f.name === B.b.f); for (const q of B.q) { if (!q.ride) continue; if (!f) { if (this.a.me.dead) { q.ride = 0; this.goHome('p' + q.i); } continue; } q.x = f.x; q.z = f.z; q.g = f.y; q.d = 1; if (f.wheels) continue; const s = this.spot(f.x, f.z, .9, 4.6, f.y) || [f.x, f.z]; q.ride = 0; q.x = s[0]; q.z = s[1]; q.g = this.a.city.floor(s[0], s[1], 1e9); q.yaw = f.yaw; q.st = 'post'; q.t = 0; } }
  goHome(k) { const p = this.all[k]; if (!p) return; const t = this.board(p.b), { me } = this.a; p.j = p.j0 || 'rest'; delete p.j0; delete p.f; if (t && hypot(t.x - me.p.x, t.z - me.p.z) > 60) delete this.at[k]; this.a.save(); }

  // ---------- what he can do with them ----------
  mood(p) { return p.th > 3 ? 'Thirsty' : p.hu > .7 ? 'Hungry' : (p.mo ?? .7) < .25 ? 'Unhappy' : (p.mo ?? .7) < .5 ? 'Getting by' : (p.mo ?? .7) < .75 ? 'Content' : 'Glad to be here'; }
  health(k) { const p = this.all[k], m = this.who(k), q = this.body(k), h = q ? q.hp : this.s.bands?.['h' + p.b]?.['h' + m.i] ?? m.hp; return clamp(h / m.hp); }
  now_(k) { const p = this.all[k]; return p.out ? 'Out looking for things' : p.j === 'follow' ? p.f === this.a.bandits.me_ ? 'With him' : `With ${p.f}` : !this.awake(k, this.of({ id: p.b })) ? 'Asleep' : JOBS[p.j][0]; }
  // why somebody cannot do that, or nothing
  cannot(k, j) { const p = this.all[k], t = this.board(p.b), { me } = this.a; if (j === 'cook') return this.hearth(t) ? '' : 'Needs a stove or a campfire'; if (j === 'farm') return this.plots(t).length ? '' : 'Needs a potato bed'; if (j === 'fetch' && !this.stores(t).length) return 'Nowhere to put anything'; if (j === 'follow') return p.out ? 'Not back yet' : me.wheels ? 'Not from the seat' : hypot((this.body(k)?.x ?? 1e9) - me.p.x, (this.body(k)?.z ?? 1e9) - me.p.z) > 12 ? 'Too far away' : ''; return ''; }
  set(k, j) {
    const { a } = this, p = this.all[k], T = a.bandits; if (!p || p.new || p.d) return; const no = this.cannot(k, j); if (no) return a.toast(`${no}.`, 1); const q = this.body(k); if (j === 'follow') { p.j0 = p.j === 'follow' ? p.j0 : p.j; p.f = T.me_; } else { delete p.f; delete p.j0; } if (q) this.at[k] = [q.x, q.z, q.g]; p.j = j; if (q) { this.rise(q); T.say(q, j === 'follow' ? SAYS.come : SAYS.job, 1); } T.look_ = 0; a.snd.play('ui'); a.draw(); a.save();
  }
  welcome(k) { const { a } = this, p = this.all[k], t = p && this.board(p.b); if (!p?.new) return; const S = this.sum(t); if (S.n >= S.beds) return a.toast('There is no free bed.', 1); if (S.n >= MOST) return a.toast(`${MOST} is as many as one base can hold.`, 1); delete p.new; const q = this.body(k), m = this.who(k); if (q) a.bandits.say(q, SAYS.yes, 1); a.snd.play('done'); a.toast(`${m.name} stays. ${m.f ? 'She' : 'He'} ${m.was}.`); a.draw(); a.save(); }
  refuse(k) { const p = this.all[k]; if (!p) return; const q = this.body(k); if (q) this.a.bandits.say(q, SAYS.no, 1); this.leaves(k); this.a.draw(); this.a.save(); }
  // through what they carry: weapons, rounds and clothes, to give and to take
  kit(k) {
    const { a } = this, m = this.who(k), q = this.body(k), key = 'own' + k; if (!q) return a.toast(`${m.name} is not here.`, 1); if (hypot(q.x - a.me.p.x, q.z - a.me.p.z) > 14) return a.toast(`${m.name} is too far away.`, 1); a.closePanel(); q.turnT = 4; q.face = [a.me.p.x, a.me.p.z]; const w = atan2(a.me.p.x - q.x, a.me.p.z - q.z), go = [q.x + sin(w) * .95, q.z + cos(w) * .95, w + PI]; a.go(q.fix ? [a.me.p.x, a.me.p.z, w + PI] : go, () => { const b = a.loot.book(key, () => ({})); a.loot.look({ key, name: `What ${m.name} carries`, i: b.i, w: b.w, keep: 1, none: 'Nothing yet. Weapons, rounds and clothes given here are used at once.', change: () => { this.s.box[key] = { i: b.i, w: b.w }; a.bandits.look_ = 0; }, shut: () => a.save() }, 'peer', .4); });
  }
  talk(k) { const p = this.all[k], q = this.body(k), m = this.who(k), T = this.a.bandits; if (!q) return; q.turnT = 4; q.face = [this.a.me.p.x, this.a.me.p.z]; q.sayT = 0; T.say(q, p.new ? random() < .5 ? `I ${m.was}. I can be useful.` : SAYS.ask : p.th > 3 ? SAYS.dry : p.hu > .7 ? SAYS.hungry : (p.mo ?? .7) < .3 ? SAYS.low : random() < .25 ? `I ${m.was}, before all this.` : SAYS.fine, 1); this.a.snd.play('ui', .5); }
  choices(q, add) {
    const k = 'p' + q.i, p = this.all[k], m = this.who.call(this, k); if (!p) return { title: q.name, info: 'On the way out' }; const T = TRAITS[m.trait]; if (p.new) { const S = this.sum(this.board(p.b)); add('Let them stay', () => this.welcome(k), { sub: `${S.n} of ${S.beds} beds taken`, no: S.n >= S.beds ? 'No free bed' : S.n >= MOST ? 'The base is full' : '' }); add('Talk', () => this.talk(k)); add('Send them away', () => this.refuse(k)); return { title: q.name, info: `Asks for a place. ${T.n}. Good at: ${GOOD[m.good]}` }; }
    add('Talk', () => this.talk(k)); add('Give or take things', () => this.kit(k), { sub: 'Weapons, rounds, clothes' }); for (const j in JOBS) { const now = p.j === j && (j !== 'follow' || p.f === this.a.bandits.me_); add(JOBS[j][0], () => this.set(k, j), { sub: j === 'follow' && now ? '' : JOBS[j][1], no: now ? 'Doing that already' : this.cannot(k, j) }); } add('Ask them to leave', () => this.refuse(k), { sub: 'For good' });
    return { title: q.name, info: `${this.now_(k)}. ${this.mood(p)}. ${T.n}, good at ${GOOD[m.good]}. ${round(this.health(k) * 100)}% health` };
  }
  // somebody of his own hits them
  hit(q, who) { const p = this.all['p' + q.i]; if (!p) return; p.mo = r2((p.mo ?? .7) - .22); this.a.bandits.say(q, SAYS.hurt, 1); if (p.mo < .1) this.leaves('p' + q.i, `will not be treated like that${who === 'you' ? '' : ` by ${who}`}, and leaves.`); }
  died(q) { const k = 'p' + q.i, p = this.all[k]; if (!p) return; p.d = round(this.now); p.db = q.band.b.id; const t = this.board(p.b); for (const o of this.of({ id: p.b })) this.all[o].mo = r2(max(.1, (this.all[o].mo ?? .7) - .15)); if (t) this.tell(t, `${q.name} is dead.`, 1); }

  // ---------- the board ----------
  open(t) { const { a } = this; a.go(a.joiner.stand(t), () => { a.free(); this.cur = t.id; a.open('folk'); }); }
  page() {
    const t = this.board(this.cur); if (!t) return '<div class="body"><p>The board is gone.</p></div>'; const S = this.sum(t), bar = (v, c) => `<i class="bar"><b style="width:${round(clamp(v) * 100)}%;background:${c}"></b></i>`, d = v => v >= 99 ? 'plenty' : v < 1 ? 'less than a day' : `${floor(v)} day${floor(v) === 1 ? '' : 's'}`, st = (n, v, bad) => `<div class="stat${bad ? ' no' : ''}"><small>${n}</small><b>${v}</b></div>`;
    const card = k => { const p = this.all[k], m = this.who(k), A = this.arms(k), h = this.health(k); if (p.new) return `<div class="man new"><div class="top"><b>${esc(m.name)}</b><span>Asks for a place</span></div><p>${m.f ? 'She' : 'He'} ${m.was}. ${TRAITS[m.trait].n}.</p><div class="chips"><button class="on" data-a="folk" data-k="yes" data-v="${k}">Let them stay</button><button data-a="folk" data-k="no" data-v="${k}">Send them away</button></div></div>`;
      return `<div class="man"><div class="top"><b>${esc(m.name)}</b><span>${this.now_(k)}. ${this.mood(p)}</span></div><div class="bars"><small>Health</small>${bar(h, h < .4 ? '#c4331f' : '#7f9a5a')}<small>Fed</small>${bar(1 - max(0, p.hu) / 1.1, p.hu > .7 ? '#c4331f' : '#c49a3c')}<small>Mood</small>${bar(p.mo ?? .7, (p.mo ?? .7) < .25 ? '#c4331f' : '#5f8a9a')}</div><p>${TRAITS[m.trait].n}, good at ${GOOD[m.good]}. ${A.gun || A.blade ? cap([A.gun, A.blade].filter(Boolean).map(w => WEAPONS[w].name.toLowerCase()).join(' and ')) + (A.gun ? `, ${A.ammo} rounds` : '') : 'Unarmed'}.</p><div class="chips">${Object.keys(JOBS).map(j => { const no = this.cannot(k, j), on = p.j === j; return `<button data-a="folk" data-k="${j}" data-v="${k}" class="${on ? 'on' : ''}" ${no && !on ? 'disabled' : ''} title="${no || JOBS[j][1]}">${JOBS[j][0]}</button>`; }).join('')}<button data-a="folk" data-k="kit" data-v="${k}">Give or take things</button></div></div>`; };
    return `<div class="body" data-s="folk"><div class="stats">${st('Beds', `${S.n} of ${S.beds}`, S.beds <= S.n)}${st('Food', S.food > 0 ? d(S.days) : 'none', S.days < 2)}${st('Water', S.water > 0 ? d(S.dry) : 'none', S.dry < 2)}${st('People', `${S.n} of ${MOST}`)}</div><p class="where${S.need.length && !S.full ? ' no' : ''}">${S.full ? 'As many as one base can hold.' : S.need.length ? `Nobody will ask to stay until there ${S.need.length > 1 || /s$|^a few/.test(S.need[0]) ? 'are' : 'is'} ${S.need.join(', ').replace(/, ([^,]*)$/, ' and $1')}.` : S.wait ? 'Somebody is waiting for an answer.' : 'Everything is ready. Somebody will read the board one of these days.'}</p>${S.P.map(card).join('') || '<p>Nobody lives here yet. Those who do sleep in the beds within 26 metres and eat and drink from the open chests, crates, shelves, fridges and tanks there. What is locked is left alone.</p>'}</div>`;
  }
  click(k, v) { if (k === 'yes') return this.welcome(v); if (k === 'no') return this.refuse(v); if (k === 'kit') return this.kit(v); this.set(v, k); }
  marks() { return this.boards().filter(t => this.his(t) || t.seen).map(t => ({ x: t.x, z: t.z, n: 'Base', c: this.of(t).length, w: this.of(t).some(k => this.all[k].new) })); }
  // somebody lies in that bed of his
  abed(t) { return this.a.bandits.list.filter(q => q.act === 4 && q.st === 'post' && hypot(q.x - t.x, q.z - t.z) < .4 && abs(q.g - t.y) < 1.6); }
  // the console: for trying it out
  test([w = 'come', n]) {
    const { a } = this, L = this.boards().map(t => [t, hypot(t.x - a.me.p.x, t.z - a.me.p.z)]).sort((p, q) => p[1] - q[1]), t = L[0]?.[0]; if (!t || L[0][1] > 120) return '!There is no noticeboard near here. Build one first.'; if (w === 'come') { const k = this.comes(t); if (n === 'stay') delete this.all[k].new; a.bandits.look_ = 0; return `${this.who(k).name} is on the way to the board.`; } if (w === 'fill') { const S = this.stores(t); if (!S.length) return '!There is no open chest here.'; this.give(S, { beans: 30, pasta: 10, tomato: 10, plank: 30, nails: 90, wbot: 30, seed: 6 }); return 'The stores are full.'; } if (w === 'back') { for (const k of this.of(t)) if (this.all[k].out) this.all[k].out = 1; return 'Whoever is out comes back within the hour.'; } return '!people come, people come stay, people fill, people back.';
  }
}
export const GOOD = { guard: 'standing guard', cook: 'cooking', farm: 'farming', mend: 'repairs', fetch: 'finding things' };
