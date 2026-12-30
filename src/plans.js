// Which plan a building has. Every building was laid out anew once (plots.js, furnish.js), but not under the feet of people who had already been there:
// a place somebody had searched, stored something in, nailed up, claimed or taken furniture from before that keeps its old rooms for good, with every box where it was.
// The list is made once, when an old save or an old shared world is opened for the first time, and stays with it: { v: 1, id: [places], at: [spots] }. Everyone who plays there is told it, so all see the same rooms.
// where the hospital in Kilyos stands, as in ward.js
const WARD = [-24, -1.6];
const { abs, sin, cos, round } = Math, CUTS = 500, parts = L => { const o = []; for (let i = 0; i < L.length; i += CUTS) o.push(L.slice(i, i + CUTS)); return o; }; let ids = new Set(), spots = new Map();
// nobody has been anywhere yet
export const NEWLY = () => ({ v: 1, id: [], at: [] });
// boxes, books, rooms: what is written down about places, each under the name of a place. L: every spot where somebody left something, lives or stands
export function traces(boxes, books, rooms, L) {
  const I = new Set(), A = new Set(), id = k => { const m = /^q?(-?\d+,-?\d+)(?=$|[\^|])/.exec(k); if (m) I.add(m[1]); }; for (const o of [boxes, books, rooms]) for (const k in o || {}) id(k); for (const p of L) if (p && Number.isFinite(p[0]) && Number.isFinite(p[1])) A.add(round(p[0]) + ',' + round(p[1])); return { v: 1, id: parts([...I]), at: parts([...A]) };
}
// the bed that is his own
const lain = s => [s?.bed?.at && [s.bed.at[0], s.bed.at[2]]];
// from a save. d: { sim, pos }
export function ofSave(s, pos) { const at = L => (L || []).map(t => [t.x, t.z]); return traces(s.box, s.loot, s.room, [pos, s.den && [s.den.x, s.den.z], ...lain(s), ...at(s.things), ...at(s.piles), ...at(s.base), ...(s.bikes || []).map(b => b.pos), ...Object.values(s.autos || {}).map(c => [c.x, c.z])]); }
// from the world a server keeps, with everybody who has ever played in it
export function ofWorld(W, people) { const at = c => Object.values(W[c] || {}).map(t => [t.x, t.z]); return traces(W.box, W.loot, W.room, [...Object.values(people || {}).flatMap(q => [q.pos, q.person?.den && [q.person.den.x, q.person.den.z], ...lain(q.person)]), ...at('things'), ...at('piles'), ...at('base'), ...at('autos'), ...Object.values(W.bikes || {}).map(b => b.pos)]); }
// the list of the game in play
export function keep(p) { ids = new Set((p?.id || []).flat()); spots = new Map(); for (const k of (p?.at || []).flat()) { const [x, z] = k.split(',').map(Number), c = round(x / 32) + ',' + round(z / 32); (spots.get(c) || spots.set(c, []).get(c)).push([x, z]); } }
// does this one keep its old rooms? The hospital always does: its beds are written down
export function old(s) {
  if (s.k === 'clinic' && abs(s.x - WARD[0]) < 3 && abs(s.z - WARD[1]) < 3 || ids.has(s.id)) return true; if (!spots.size) return false; const p = s.b.p, X = s.b.X, Z = s.b.Z; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i] + X); c = Math.max(c, p[i] + X); b = Math.min(b, p[i + 1] + Z); d = Math.max(d, p[i + 1] + Z); }
  for (let i = round((a - 2) / 32); i <= round((c + 2) / 32); i++) for (let j = round((b - 2) / 32); j <= round((d + 2) / 32); j++) for (const [x, z] of spots.get(i + ',' + j) || []) if (x > a - 1.5 && x < c + 1.5 && z > b - 1.5 && z < d + 1.5) return true; return false;
}
