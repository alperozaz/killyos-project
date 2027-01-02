// The inside of a building as the game uses it: which floor someone is on, the walls between the rooms, the stairs, the windows on every side, and what stands where.
// A unit (a home or a shop with a front door) keeps the rooms of its ground floor itself. Every floor above is a unit of its own, named after it: id^1, id^2 …
import { building, storey, roll, lights, FH } from './floors.js';
import { fitout } from './fitout.js';
import { premises, storey as storey2 } from './plots.js';
import { furnish as furnish2 } from './furnish.js';
import { old } from './plans.js';
import { below, depth } from './cellar.js';
export { FH };
const { min, max, abs, floor, ceil, round, sin, cos, hypot, PI } = Math, TH = .12;
// u runs along the front from the middle of the building, v from the front inwards
export const toWorld = (s, u, v) => { const ox = sin(s.a), oz = cos(s.a); u += s.off || 0; return [s.x + oz * u - ox * v, s.z - ox * u - oz * v]; }, toLocal = (s, x, z) => { const ox = sin(s.a), oz = cos(s.a), dx = x - s.x, dz = z - s.z; return [dx * oz - dz * ox - (s.off || 0), -(dx * ox + dz * oz)]; };
// a window p in any of its walls: t along that wall, o metres inwards. And back again
export const wallAt = (s, p, t, o) => { const F = p.F; return F ? F.a === 'u' ? toWorld(s, t, F.c - F.o * o) : toWorld(s, F.c - F.o * o, t) : toWorld(s, t, o); }, wallOf = (s, p, x, z) => { const q = toLocal(s, x, z), F = p.F; return F ? F.a === 'u' ? [q[0], (F.c - q[1]) * F.o] : [q[1], (F.c - q[0]) * F.o] : q; };
// the way a wall looks out: front, back, left, right
export const outOf = (s, p) => { const F = p.F; return s.a + (!F ? 0 : F.a === 'u' ? F.o < 0 ? 0 : PI : F.o > 0 ? PI / 2 : -PI / 2); };
export const within = (s, u, v, pad = 0) => s.rects ? s.rects.some(r => u > r.u0 - pad && u < r.u1 + pad && v > r.v0 - pad && v < r.v1 + pad) : abs(u) < s.w / 2 + pad && v > -pad && v < s.d + pad;
// which floor of it holds that spot, for someone at height y. Rooms that belong to a neighbour under the same roof do not
export function holds(s, u, v, pad, y) { if (!within(s, u, v, pad) || y !== undefined && y < 1e8 && y - s.y > (s.nf || 1) * FH - .3) return null; const t = upAt(s, y); if (t.voids) for (const q of t.voids) if (q.shut && abs(u - q.u) < q.w / 2 && abs(v - q.v) < q.d / 2) return null; return t; }
// how far up the flight that spot is: 0 at its foot, 1 at its head, null beside it
export const flight = (s, u, v) => { const t = s.stair; if (!t || u < t.u0 || u > t.u1 || v < t.v0 || v > t.v1) return null; const k = t.ax === 'u' ? (u - t.u0) / t.run : (v - t.v0) / t.run; return t.up > 0 ? k : 1 - k; };
// everything one can bump into in there
export const solids = s => { if (!s.part) return s.fit; const F = s.fit; if (s.sol?.of !== F) { s.sol = F.concat(s.part, s.voids, s.bars); s.sol.of = F; } return s.sol; };
// the few of them close to a spot, from squares of 1.2 m
const CELL = 1.2, NONE = [];
export function bumps(s, u, v) {
  const F = s.fit; let B = s.bp; if (B?.of !== F) { const M = new Map(), P = .9; B = s.bp = { of: F, M }; for (const f of s.part ? [...F, ...s.part, ...s.voids.filter(q => q.shut), ...s.bars] : F) for (let i = floor((f.u - f.w / 2 - P) / CELL), I = floor((f.u + f.w / 2 + P) / CELL); i <= I; i++) for (let j = floor((f.v - f.d / 2 - P) / CELL), J = floor((f.v + f.d / 2 + P) / CELL); j <= J; j++) { const k = i * 4096 + j; let l = M.get(k); if (!l) M.set(k, l = []); l.push(f); } }
  return B.M.get(floor(u / CELL) * 4096 + floor(v / CELL)) || NONE;
}
// the middle of the room this spot is in
export const roomAt = (s, u, v) => s.rooms?.find(r => u >= r.u0 && u <= r.u1 && v >= r.v0 && v <= r.v1) || null;
export const area = s => s.size ?? s.w * s.d;
// the name a piece goes by in boxes and in the notes about a place. Homes were furnished anew once, and what was written down about the old pieces must not land on these
export const mark = (s, f) => (s.k === 'home' && !s.base ? 'q' : '') + f.i, boxOf = (s, f) => `${s.id}|${mark(s, f)}`;
// is this spot part of the outer wall? n: which way that wall lies, 0 left 1 right 2 back 3 front, or -1
export const against = (s, u, v, side, d = .3) => { const [a, o] = { 1: ['v', -1], '-1': ['v', 1], 2: ['u', 1], 4: ['u', -1] }[side] || []; if (!a || !s.faces) return -1; const c = a === 'u' ? v : u, t = a === 'u' ? u : v, F = s.faces.find(F => F.a === a && F.o === o && abs(F.c - c) < d && t > F.lo && t < F.hi); return F ? F.n : -1; };
const has = (L, u, v) => L.some(r => u > r.u0 && u < r.u1 && v > r.v0 && v < r.v1);
// stretches along every line of these rectangles' sides for which ok(side below, side above) holds. calls out(axis, where, from, to)
function sides(L, ok, out) {
  const M = new Map(); for (const r of L) for (const [a, c, lo, hi] of [['u', r.v0, r.u0, r.u1], ['u', r.v1, r.u0, r.u1], ['v', r.u0, r.v0, r.v1], ['v', r.u1, r.v0, r.v1]]) { let k = null; for (const j of [-1, 0, 1]) { const q = M.get(a + (round(c * 25) + j)); if (q && abs(q.c - c) < .045) { k = q; break; } } if (!k) M.set(a + round(c * 25), k = { a, c, I: [] }); k.I.push([lo, hi]); }
  for (const { a, c, I } of M.values()) { const B = [...new Set(I.flat())].sort((x, y) => x - y); let from = null, last = 0; const shut = () => { if (from !== null && last - from > .03) out(a, c, from, last); from = null; }; for (let i = 0; i + 1 < B.length; i++) { const x = B[i], y = B[i + 1], m = (x + y) / 2; if (y - x < .004) continue; const [p, q] = a === 'u' ? [[m, c - .07], [m, c + .07]] : [[c - .07, m], [c + .07, m]]; if (I.some(([l, h]) => l < m && h > m) && ok(p, q)) { if (from === null) from = x; last = y; } else shut(); } shut(); }
}
// ---------- one building ----------
// door: where along the front its door is, as the map knows the front
export function plan(s, door) {
  if (s.P) return s.P; const all = s.b.shops.filter(q => q.d0 ?? q.d).map(q => ({ x: q.x, z: q.z, a: q.a, w: q.w0 ?? q.w, d: q.d0 ?? q.d, k: q.k, n: q.n, holes: q.front, of: q })), me = all.find(q => q.of === s) || { x: s.x, z: s.z, a: s.a, w: s.w0, d: s.d0, k: s.k, n: s.n, holes: s.front, of: s }, main = all.reduce((a, b) => (b.k === 'home') - (a.k === 'home') > 0 || (b.k === 'home') === (a.k === 'home') && b.w * b.d > a.w * a.d ? b : a, me) === me; me.b = { ...s.b, shops: all };
  const g = (old(s) ? building : premises)(me, max(1, round((s.b.h - .3) / FH)), door, main), u0 = min(...g.rects.map(r => r.u0)), u1 = max(...g.rects.map(r => r.u1)), v1 = max(...g.rects.map(r => r.v1)); if (g.stair) g.lo = depth(g, s.n, s.drop?.(g) || 0, roll(s.x, s.z, 61)()); return s.P = { g, door, off: (u0 + u1) / 2, w: u1 - u0, d: v1, L: [], F: [] };
}
function level(s, lv) {
  const { g, off, w, d, L } = s.P; if (L[lv]) return L[lv]; const lo = -(g.lo || 0), f = lv < 0 ? below(g, lv, roll(s.x, s.z, 70 + lv)) : (g.fresh ? storey2 : storey)(g, lv, roll(s.x, s.z, 70 + lv)), W = lights(g, f, lv), S = r => ({ ...r, u0: r.u0 - off, u1: r.u1 - off }), rects = g.rects.map(S), rooms = f.rooms.map(r => ({ ...S(r) })), part = [], gaps = f.doors.map(d => [d.u - off, d.v, d.g, d.a]), faces = [], voids = [], bars = [], t = g.stair ? S(g.stair) : null;
  sides(rooms, (p, q) => has(rects, ...p) && has(rects, ...q), (a, c, lo, hi) => { const G = gaps.filter(q => q[3] === a && abs((a === 'u' ? q[1] : q[0]) - c) < .06).map(q => { const m = a === 'u' ? q[0] : q[1]; return [m - q[2], m + q[2]]; }).filter(q => q[1] > lo && q[0] < hi).sort((x, y) => x[0] - y[0]); let d = lo; for (const [x, y] of [...G, [hi, hi]]) { if (x - d > .02) part.push(a === 'u' ? { u: (d + x) / 2, v: c, w: x - d, d: TH } : { u: c, v: (d + x) / 2, w: TH, d: x - d }); d = max(d, y); } });
  sides(rects, (p, q) => has(rects, ...p) !== has(rects, ...q), (a, c, lo, hi) => { const m = (lo + hi) / 2, o = has(rects, ...(a === 'u' ? [m, c + .07] : [c + .07, m])) ? -1 : 1; faces.push({ a, c, lo, hi, o, n: a === 'v' ? o < 0 ? 0 : 1 : o < 0 ? 3 : 2 }); });
  // what of the box round it all is no room: outside a corner of the building, or walled up. shut: inside the walls
  if (rooms.reduce((a, r) => a + (r.u1 - r.u0) * (r.v1 - r.v0), 0) < w * d - .1) { const uniq = q => q.sort((x, y) => x - y).filter((x, i, A) => !i || x - A[i - 1] > .03), U = uniq([-w / 2, w / 2, ...rooms.flatMap(r => [r.u0, r.u1]), ...rects.flatMap(r => [r.u0, r.u1])]), V = uniq([0, d, ...rooms.flatMap(r => [r.v0, r.v1]), ...rects.flatMap(r => [r.v0, r.v1])]), n = U.length - 1, C = []; for (let j = 0; j + 1 < V.length; j++) for (let i = 0; i < n; i++) { const u = (U[i] + U[i + 1]) / 2, v = (V[j] + V[j + 1]) / 2; C.push(has(rooms, u, v) ? 0 : has(rects, u, v) ? 2 : 1); } for (let k = 0; k < C.length; k++) { const c = C[k]; if (!c) continue; const i = k % n, j = k / n | 0; let i1 = i + 1, j1 = j + 1; while (i1 < n && C[j * n + i1] === c) i1++; const row = q => { for (let x = i; x < i1; x++) if (C[q * n + x] !== c) return 0; return 1; }; while (j1 + 1 < V.length && row(j1)) j1++; for (let y = j; y < j1; y++) for (let x = i; x < i1; x++) C[y * n + x] = 0; voids.push({ u: (U[i] + U[i1]) / 2, v: (V[j] + V[j1]) / 2, w: U[i1] - U[i], d: V[j1] - V[j], shut: c > 1 }); } }
  // the rails of the stairs, across the foot of it on the top floor and across the head of it at the bottom
  if (t) { const X = t.ax, [p0, p1, q0, q1] = X === 'u' ? [t.u0, t.u1, t.v0, t.v1] : [t.v0, t.v1, t.u0, t.u1], bar = (a, b, c, e) => bars.push(X === 'u' ? { u: (a + b) / 2, v: (c + e) / 2, w: b - a, d: e - c, rail: 1 } : { u: (c + e) / 2, v: (a + b) / 2, w: e - c, d: b - a, rail: 1 }); bar(p0, p1, q0 - .03, q0 + .03); bar(p0, p1, q1 - .03, q1 + .03); const end = foot => { const p = t.up > 0 === foot ? p0 : p1; bar(p - .03, p + .03, q0, q1); }; if (lv === g.nf - 1) end(true); if (lv === lo) end(false); }
  const wins = W.map(q => ({ i: q.i, at: q.at - (q.a === 'u' ? off : 0), w: q.w, lo: q.lo, hi: q.hi, F: { a: q.a, c: q.c - (q.a === 'v' ? off : 0), o: q.o, ins: q.ins || 0, sl: q.sl || 0 }, rm: rooms[f.rooms.indexOf(q.rm)] })), first = q => q.F.a === 'u' && q.F.o < 0 && abs(q.F.c) < .05; wins.sort((a, b) => first(b) - first(a) || (first(a) ? a.at - b.at : 0));
  // no window where the hill outside stands above its sill
  if (s.earth) for (let i = wins.length - 1; i >= 0; i--) if (s.earth(wins[i], lv)) wins.splice(i, 1);
  return L[lv] = { f, W, rects, rooms, part, gaps, faces, voids, bars, stair: t, wins };
}
// every room can be walked into: whatever shuts one off, or a good part of one, is left out. P: the plan of the building, all in its own measure
function pathed(s, lv, fit) {
  const l = level(s, lv), { w, d } = s.P, C = .2, R = .27, nu = ceil(w / C), nv = ceil(d / C), hw = w / 2, wall = new Uint8Array(nu * nv).fill(1), N = nu * nv, col = u => max(0, min(nu, ceil((u + hw) / C - .5))), row = v => max(0, min(nv, ceil(v / C - .5))), stamp = (M, f, R) => { const u0 = f.u - f.w / 2, u1 = f.u + f.w / 2, v0 = f.v - f.d / 2, v1 = f.v + f.d / 2; for (let j = row(v0 - R), J = row(v1 + R), a = col(u0 - R), b = col(u1 + R); j < J; j++) { const v = (j + .5) * C, y = max(0, v0 - v, v - v1); for (let i = a; i < b; i++) { const u = (i + .5) * C - hw, x = max(0, u0 - u, u - u1); if (x * x + y * y < R * R) M[j * nu + i] = 1; } } };
  for (const r of l.rooms) for (let j = row(r.v0), J = row(r.v1), a = col(r.u0), b = col(r.u1); j < J; j++) wall.fill(0, j * nu + a, j * nu + b); for (const F of l.faces) stamp(wall, F.a === 'u' ? { u: (F.lo + F.hi) / 2, v: F.c, w: F.hi - F.lo, d: 0 } : { u: F.c, v: (F.lo + F.hi) / 2, w: 0, d: F.hi - F.lo }, R + .1); for (const f of l.part) stamp(wall, f, R); for (const f of l.voids) stamp(wall, f, R); for (const f of l.bars) stamp(wall, f, R);
  const t = l.stair, end = k => { const m = t.up > 0 ? k * t.run : (1 - k) * t.run; return t.ax === 'u' ? [t.u0 + m, (t.v0 + t.v1) / 2] : [(t.u0 + t.u1) / 2, t.v0 + m]; }, cell = (u, v, M) => { const a = floor((u + hw) / C), b = floor(v / C); let best = -1, m = 9; for (let j = max(0, b - 5); j < min(nv, b + 6); j++) for (let i = max(0, a - 5); i < min(nu, a + 6); i++) { const e = Math.sqrt((i - a) ** 2 + (j - b) ** 2); if (e < m && !M[j * nu + i]) { m = e; best = j * nu + i; } } return best; };
  if (t) stamp(wall, { u: (t.u0 + t.u1) / 2, v: (t.v0 + t.v1) / 2, w: t.u1 - t.u0 - .02, d: t.v1 - t.v0 - .02 }, .01); const lo = -(s.P.g.lo || 0), start = lv ? cell(...end(lv > lo ? 1.25 : -.25), wall) : cell(s.w0 === undefined ? 0 : s.P.door - s.P.off, .5, wall); if (start < 0) return fit;
  const gone = new Set(), dist = new Int32Array(N), from = new Int32Array(N), seen = new Uint8Array(N), lab = new Int32Array(N), full = new Uint8Array(N), near = (k, f) => { const i = k % nu; if (i) f(k - 1); if (i < nu - 1) f(k + 1); if (k >= nu) f(k - nu); if (k < N - nu) f(k + nu); };
  for (let turn = 0; turn < 12; turn++) {
    full.set(wall); for (const f of fit) if (!gone.has(f)) stamp(full, f, R); const Q = [start]; seen.fill(0); seen[start] = 1; for (let h = 0; h < Q.length; h++) near(Q[h], k => { if (!seen[k] && !full[k]) { seen[k] = 1; Q.push(k); } });
    // what is cut off: the foot or the head of the stairs, a room nobody can stand in, or a stretch of floor bigger than a chair needs
    let n = 0; lab.fill(0); if (t) for (const e of [...(lv < s.P.g.nf - 1 ? [-.22] : []), ...(lv > lo ? [1.22] : [])]) { const c = cell(...end(e), wall); if (c >= 0 && !seen[c]) lab[c] = ++n; }
    for (const r of l.rooms) { const J0 = row(r.v0), J = row(r.v1), I0 = col(r.u0), I = col(r.u1); let any = 0, some = 0; for (let j = J0; j < J && any < 4; j++) for (let i = I0; i < I; i++) { const k = j * nu + i; if (seen[k]) any++; else if (!wall[k]) some = 1; } if (any < 4 && some) { n++; for (let j = J0; j < J; j++) for (let i = I0; i < I; i++) if (!wall[j * nu + i] && !lab[j * nu + i]) lab[j * nu + i] = n; } }
    for (let k = 0; k < N; k++) if (!full[k] && !seen[k] && !lab[k]) { const L = [k]; n++; lab[k] = n; for (let h = 0; h < L.length; h++) near(L[h], c => { if (!full[c] && !seen[c] && !lab[c]) { lab[c] = n; L.push(c); } }); if (L.length <= 24) for (const c of L) lab[c] = -1; }
    if (!n) break;
    // the way into each that needs the least cleared out
    const hit = new Map(), want = new Set(); for (const c of lab) if (c > 0) want.add(c); if (!want.size) break; dist.fill(1e9); const B = [Q]; for (const k of Q) { dist[k] = 0; from[k] = -1; } for (let c = 0; c < B.length && hit.size < want.size; c++) if (B[c]) for (const k of B[c]) { if (dist[k] !== c) continue; if (lab[k] > 0 && !hit.has(lab[k])) hit.set(lab[k], k); near(k, o => { if (wall[o]) return; const e = c + (full[o] ? 12 : 1); if (e < dist[o]) { dist[o] = e; from[o] = k; (B[e] ??= []).push(o); } }); }
    const was = gone.size; for (let h of hit.values()) for (; h >= 0 && dist[h] > 0; h = from[h]) if (full[h]) { const u = (h % nu + .5) * C - hw, v = ((h / nu | 0) + .5) * C; for (const f of fit) if (!gone.has(f)) { const x = max(0, f.u - f.w / 2 - u, u - f.u - f.w / 2), y = max(0, f.v - f.d / 2 - v, v - f.v - f.d / 2); if (x * x + y * y < R * R) gone.add(f); } } if (gone.size === was) break;
  } return gone.size ? fit.filter(f => !gone.has(f)) : fit;
}
// what stands on a floor. Asked for only once someone comes near enough to see it. A piece keeps its number for good: boxes and saves go by it
function furnish(s, lv, goods, keep) { const { P } = s; return P.F[lv] ??= (() => { const l = level(s, lv), S = P.g.shop, in_ = keep && S ? keep.filter(q => q.u - q.w / 2 > S.u0 - .12 && q.u + q.w / 2 < S.u1 + .12 && q.v + q.d / 2 < S.v1 + .12) : keep, X = P.g.fresh || lv < 0 ? furnish2(P.g, l.f, l.W, lv, roll(s.x, s.z, 90 + lv), goods) : fitout(P.g, l.f, l.W, lv, roll(s.x, s.z, 90 + lv), goods, in_), mv = q => ({ ...q, u: q.u - P.off }); return { fit: pathed(s, lv, X.fit.map(mv)), trim: X.trim.map(mv) }; })(); }
// hang the plan on a unit. fresh: its pieces are made again
function dress(t, s, lv, goods, keep, fitted) {
  const { P } = s, l = level(s, lv); Object.assign(t, { fresh: P.g.fresh || (lv < 0 ? 1 : 0), lo: P.g.lo || 0, off: P.off, w: P.w, d: P.d, rects: l.rects, rooms: l.rooms, part: l.part, gaps: l.gaps, faces: l.faces, voids: l.voids, bars: l.bars, stair: l.stair, wins: l.wins, nf: P.g.nf, lv, wide: l.voids.some(v => !v.shut), size: l.rooms.reduce((a, r) => a + (r.u1 - r.u0) * (r.v1 - r.v0), 0) }); [t.mx, t.mz] = toWorld(t, 0, P.d / 2); t.mr = hypot(P.w / 2, P.d / 2) + .6;
  const lazy = (k, get) => Object.defineProperty(t, k, { configurable: true, enumerable: false, get, set(v) { Object.defineProperty(t, k, { value: v, writable: true, configurable: true, enumerable: false }); } }); t.refit = () => { t.all = null; lazy('fit', () => { t.fit = furnish(s, lv, goods, keep).fit.map(f => ({ ...f })); fitted?.(t); return t.fit; }); }; t.refit(); lazy('trim', () => furnish(s, lv, goods, keep).trim); return t;
}
export function settle(s, goods, keep, fitted) { dress(s, s, 0, goods, keep, fitted); s.goods = goods; s.hook = fitted; for (const t of Object.values(s.P.T || [])) t?.refit(); return s; }
// he has gone far away: what was worked out for it is let go, and comes out the same when it is asked for again
export function forget(s) { if (!s.P) return; s.open = false; s.P = s.hook = s.goods = s.sol = s.refit = s.all = s.grid = null; for (const k of ['fit', 'trim']) Object.defineProperty(s, k, { value: [], writable: true, configurable: true, enumerable: false }); }
// the floor lv above a front door, or below it: -1 is the first one down. Made when it is first asked for
export function up(s, lv) {
  if (!lv) return s; if (!s.P || lv < -(s.lo || 0) || lv >= s.nf) return null; const T = s.P.T ??= []; let t = T[lv]; if (!t) { t = T[lv] = dress({ k: 'home', use: s.k, n: s.n, x: s.x, z: s.z, a: s.a, w0: s.w0, d0: s.d0, bid: s.bid, b: s.b, id: `${s.id}^${lv}`, base: s, st: 0, open: true, shut: 0, u: 1e6, dw: 1, e: 1, holes: [], cz: s.cz }, s, lv, s.goods, undefined, s.hook); } t.y = s.y + lv * FH; return t;
}
// whichever floor of it someone at height y is on
export const upAt = (s, y) => s.base || !s.P || !(s.nf > 1) || y === undefined || y > 1e8 ? s : up(s, max(-(s.lo || 0), min(s.nf - 1, round((y - s.y) / FH))));
export const root = s => s.base || s;
// how high the floor is there, stairs and all
export function footing(s, u, v, y) { const b = root(s), t = flight(s, u, v); if (t === null) return s.y; let best = s.y, m = 1e9; for (let j = -(b.lo || 0); j + 1 < b.nf; j++) { const h = b.y + (j + t) * FH; if (abs(h - y) < m) { m = abs(h - y); best = h; } } return best; }
