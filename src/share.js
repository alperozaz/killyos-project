// What belongs to the place and what belongs to each person in it. Playing alone both live in one save. Together the server keeps the place,
// and every player's game keeps a copy of it: a change is sent as a small patch, one line for each thing that changed.
// A patch is [collection, key, op, data]. ops: '!' here is one, whole; '-' it is gone; '*' these fields are now so; '+' so many more or fewer of these
export const PLACE = ['things', 'piles', 'rack', 'base', 'bikes', 'autos', 'box', 'bod', 'loot', 'wrecks', 'room', 'felled', 'fell', 'crowd', 'inv', 'num', 'one', 'bands', 'folk'];
// where things are counted, two people taking from the same heap must not undo each other, so only the difference is sent
export const COUNTS = { inv: 'o', num: 'o', piles: 'o', box: 'i', bod: 'i' };
// things that come and go. News about one that is gone already must not bring half of it back
export const ENTITY = new Set(['things', 'piles', 'rack', 'base']);
// what he has seen is his own affair
export const PRIVATE = { bikes: ['seen'], things: ['seen'], piles: ['new'] };
export const OURS = ['day', 'min', 'sky', 'things', 'piles', 'rack', 'base', 'bikes', 'autos', 'box', 'loot', 'wrecks', 'room', 'felled', 'inv', 'water', 'shut', 'gen', 'boards', 'boat', 'zs', 'z', 'air_', 'plans', 'bands', 'folk'];
const plain = o => o && typeof o === 'object', round = v => typeof v === 'number' ? Math.round(v * 1000) / 1000 : v;
// three decimals are plenty, and what has not changed must read the same every time
export function trim(v) { if (!plain(v)) return round(v); if (Array.isArray(v)) return v.map(trim); const o = {}; for (const k of Object.keys(v).sort()) if (v[k] !== undefined && typeof v[k] !== 'function') o[k] = trim(v[k]); return o; }
const BAD = /^(__proto__|constructor|prototype)$/;
export const fine = k => typeof k === 'string' ? k.length < 80 && !BAD.test(k) : Number.isFinite(k);
const without = (o, ks) => { const r = { ...o }; for (const k of ks) delete r[k]; return r; };

// ---------- from one save to a place and a person, and back ----------
// the person alone. known: the motorcycles and cans he has seen, which his map shows
export function personOf(s) { const own = {}; for (const k in s) if (!OURS.includes(k)) own[k] = s[k]; own.z = { kills: s.z?.kills || 0 }; own.known = [(s.bikes || []).flatMap((r, i) => r.seen ? [i] : []), (s.things || []).filter(t => t.seen && t.id).map(t => t.id)]; return own; }
export function split(s) {
  let n = 0; const id = () => 'a' + (n++).toString(36), W = Object.fromEntries(PLACE.map(c => [c, {}])), own = personOf(s);
  for (const c of ['things', 'piles', 'rack', 'base']) for (const t of s[c] || []) W[c][t.id || id()] = trim(without(t, ['id', ...(PRIVATE[c] || [])])); (s.bikes || []).forEach((r, i) => { W.bikes[i] = trim(without(r, PRIVATE.bikes)); });
  for (const c of ['autos', 'box', 'room', 'loot', 'wrecks', 'bands', 'folk']) for (const k in s[c]) W[c][k] = trim(s[c][k]); for (const t of s.felled || []) W.felled[t] = { v: 1 }; (s.z?.fell || []).forEach((f, i) => { W.fell['f' + i] = { v: f }; });
  W.inv.all = { o: trim(s.inv || {}) }; W.num.all = { o: { water: s.water || 0, gen: s.gen?.fuel || 0 } }; W.one.gen = { on: s.gen?.on || 0 }; W.one.shut = { hp: 600, open: 1, ...s.shut }; W.one.boards = { winL: 0, winR: 0, ...s.boards }; W.one.boat = { p: trim(s.boat) }; W.one.boat.p[3] = 0; W.one.radio = { r: null }; W.one.sky = { k: s.air_?.k || null };
  own.known = [(s.bikes || []).flatMap((r, i) => r.seen ? [i] : []), Object.entries(W.things).flatMap(([k], i) => s.things[i].seen ? [k] : [])];
  return { world: W, person: own, clock: { day: s.day, min: s.min, sky: s.sky ?? 37 } };
}
const copy = o => JSON.parse(JSON.stringify(o));
export function join({ world, person, clock }) {
  const W = copy(world), s = { ...copy(person), day: clock.day, min: clock.min, sky: clock.sky }, [kb, kt] = s.known || [[], []]; for (const c of ['things', 'piles', 'rack', 'base']) s[c] = Object.entries(W[c]).map(([id, t]) => ({ ...t, id }));
  s.bikes = []; for (const i in W.bikes) s.bikes[i] = W.bikes[i]; for (const i of kb) if (s.bikes[i]) s.bikes[i].seen = 1; for (const t of s.things) if (kt.includes(t.id)) t.seen = 1; for (const c of ['autos', 'box', 'room', 'loot', 'wrecks', 'bands', 'folk']) s[c] = W[c] || {}; for (const k in s.box) { s.box[k].i ??= {}; s.box[k].w ??= []; } for (const p of s.piles) p.o ??= {}; for (const k in s.loot) s.loot[k] = listOf(s.loot[k]); for (const k in s.wrecks) s.wrecks[k] = listOf(s.wrecks[k]);
  s.felled = Object.keys(W.felled).map(k => isNaN(k) ? k : +k); s.z = { kills: 0, ...s.z, fell: Object.values(W.fell).map(f => f.v) }; s.inv = W.inv.all?.o || {}; s.water = W.num.all?.o.water || 0; s.gen = { on: W.one.gen?.on || 0, fuel: W.num.all?.o.gen || 0 }; const { hp, open } = W.one.shut || { hp: 600, open: 1 }; s.shut = { hp, open }; s.boards = { winL: 0, winR: 0, ...W.one.boards }; s.boat = [...(W.one.boat?.p || [347.8, -95.4, 2.725])]; s.boat[3] = 0; if (W.one.sky?.k) s.air_ = { k: W.one.sky.k }; else delete s.air_; s.zs = []; s.cur = Math.min(s.cur || 0, s.bikes.length - 1); return s;
}
// a list with numbered fields travels as an object
export const listOf = o => Array.isArray(o) ? o : Object.keys(o).reduce((a, k) => (a[+k] = o[k], a), []);

// ---------- patches ----------
// put a patch into a place kept as plain objects. Gives back what really happened, or null when it changed nothing
export function patch(W, [c, k, op, d]) {
  const C = W[c]; if (!C || !fine(k)) return null;
  // a heap somebody has just added to does not go because somebody else thought it was empty
  if (op === '-') { if (!(k in C) || COUNTS[c] && Object.keys(C[k][COUNTS[c]] || {}).length) return null; delete C[k]; return [c, k, op]; }
  if (!plain(d)) return null; if (!(k in C) && op !== '!' && ENTITY.has(c)) { if (op !== '+') return null; const low = {}; for (const i in d) if (fine(i) && d[i]) low[i] = -d[i]; return [c, k, op, null, low]; }
  if (op === '!') { C[k] = {}; for (const f in d) if (fine(f) && d[f] !== null) C[k][f] = d[f]; return [c, k, op, C[k]]; }
  if (op === '*') { const e = C[k] ??= {}; for (const f in d) if (fine(f)) if (d[f] === null) delete e[f]; else e[f] = d[f]; return [c, k, op, d]; }
  if (op === '+') { const f = COUNTS[c]; if (!f) return null; const m = (C[k] ??= {})[f] ??= {}, did = {}, low = {}; let short = 0; for (const i in d) { if (!fine(i) || !Number.isFinite(d[i])) continue; const was = m[i] || 0, now = Math.max(0, round(was + d[i])); if (Math.abs(now - was - d[i]) > 2e-3) { low[i] = round(now - was - d[i]); short = 1; } if (now) m[i] = now; else delete m[i]; did[i] = round(now - was); } return [c, k, op, did, short ? low : undefined]; }
  return null;
}
// ---------- noticing what changed ----------
// what was last sent or received, field by field as text. An empty field and one that is not there are the same thing. since(): the patches between then and now
export class Shadow {
  constructor() { this.m = Object.fromEntries(PLACE.map(c => [c, new Map()])); }
  static text(v) { return JSON.stringify(trim(v)); }
  // rows: [key, entry] for everything in this collection now. skip(key, field): leave it alone
  since(c, rows, skip) {
    const M = this.m[c], n = COUNTS[c], out = [], here = new Set(), P = PRIVATE[c]; for (const [key, e] of rows) {
      const k = String(key); here.add(k); let S = M.get(k); const fresh = !S; if (!S) M.set(k, S = { f: {}, n: {} }); const set = {}; let any = 0; for (const f in e) { if (f === n || f === 'id' || P?.includes(f) || e[f] == null || typeof e[f] === 'function' || skip?.(k, f)) continue; const t = Shadow.text(e[f]); if (S.f[f] !== t) { S.f[f] = t; set[f] = JSON.parse(t); any = 1; } } for (const f in S.f) if (e[f] == null && !skip?.(k, f)) { delete S.f[f]; set[f] = null; any = 1; }
      if (fresh && ENTITY.has(c)) { if (n) { const m = set[n] = {}; for (const i in e[n]) if (round(e[n][i])) m[i] = S.n[i] = round(e[n][i]); } out.push([c, k, '!', set]); continue; }
      if (any || fresh && !n) out.push([c, k, '*', set]); if (n) { const m = e[n] || {}, d = {}; let some = 0; for (const i in m) { const v = round(m[i]), w = S.n[i] || 0; if (v !== w) { d[i] = round(v - w); S.n[i] = v; some = 1; } } for (const i in S.n) if (!(i in m)) { if (S.n[i]) { d[i] = -S.n[i]; some = 1; } delete S.n[i]; } if (some || fresh && !any) out.push([c, k, '+', d]); }
    }
    for (const [k, S] of M) if (!here.has(k) && !skip?.(k)) { M.delete(k); const d = {}; let some = 0; for (const i in S.n) if (S.n[i]) { d[i] = -S.n[i]; some = 1; } if (some) out.push([c, k, '+', d]); out.push([c, k, '-']); } return out;
  }
  // a patch from somebody else: remember it, so that it is not sent back
  learn([c, k, op, d]) { const M = this.m[c]; k = String(k); if (op === '-') return M.delete(k); let S = M.get(k); if (op === '!') { S = null; op = '*'; } if (!S) M.set(k, S = { f: {}, n: {} }); const n = COUNTS[c]; if (op === '+') { for (const i in d) { const v = Math.max(0, round((S.n[i] || 0) + d[i])); if (v) S.n[i] = v; else delete S.n[i]; } return; } for (const f in d) if (f === n) S.n = { ...d[f] }; else if (d[f] === null) delete S.f[f]; else S.f[f] = Shadow.text(d[f]); }
  start(W) { for (const c of PLACE) { this.m[c].clear(); for (const k in W[c]) this.learn([c, k, '*', W[c][k]]); } }
}
// ---------- beds ----------
// how long somebody who has died lies there by themselves, in seconds: in a bed of their own, and in a hospital. How near to it a friend has to be to get them up
export const REST = { home: 60, ward: 120 }, NEAR = 14;
// a bed as it travels: where he lies [x, y, z, which way], where he stands beside it [x, z, which way]
export const isBed = b => Array.isArray(b) && b.length >= 7 && b.length <= 8 && b.every(Number.isFinite) && Math.max(...b.map(Math.abs)) < 2e4;
// the players' notes to whoever makes the game, as text to read or to send on
export const noteText = L => `Killyo's Project, ${L.length === 1 ? '1 note' : `${L.length} notes`}\n` + L.map((o, i) => `\n${i + 1}. ${o.text}\n   ${[...new Set([o.place, o.sign, o.road, o.area])].filter(Boolean).join(', ')} (x ${o.x}, z ${o.z}, height ${o.y})${o.near?.length ? `. Near: ${o.near.join(', ')}` : ''}\n   ${[o.by && `From ${o.by}`, o.doing, o.sees && `looking at: ${o.sees}`, o.eyes && 'first person'].filter(Boolean).join(', ')}. Day ${o.day}, ${o.time}. Written ${String(o.at).slice(0, 16).replace('T', ' ')}, game of ${o.build}\n${o.errs ? `   What went wrong before it: ${o.errs}\n` : ''}`).join('');
