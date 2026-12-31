// Pieces that stand anywhere, at any angle and height: what they stop, what can be stood on, what they hide, what they keep dry, and where the next one fits on.
// In the garage's yard everything stands square to the world and at one height, and base.js looks after it. A piece with a heading (a) of its own is looked after here.
import { BUILD, rectsOf, platesOf, covers, widthOf, ST } from './build.js';
const { sin, cos, abs, min, max, hypot, floor, round, PI, sqrt } = Math, G = 4, wrap = a => Math.atan2(sin(a), cos(a));
export const yawOf = s => (s.a || 0) + (s.r || 0) * PI / 2;
export const own = s => s.a !== undefined;
// from the piece's own plan to the world and back. u: along it, v: to its front
export const world = (s, u, v, a = yawOf(s)) => [s.x + u * cos(a) + v * sin(a), s.z - u * sin(a) + v * cos(a)];
export const local = (s, x, z, a = yawOf(s)) => { const p = x - s.x, q = z - s.z, c = cos(a), n = sin(a); return [p * c - q * n, p * n + q * c]; };
const boxOf = P => [min(...P.map(p => p[0])), min(...P.map(p => p[1])), max(...P.map(p => p[0])), max(...P.map(p => p[1]))];
export const cornersOf = (s, [a, b, c, d]) => [world(s, a, b), world(s, c, b), world(s, c, d), world(s, a, d)];
const HEAD = 1.6, STEP = .55;
export class Field {
  constructor() { this.grid = new Map(); this.ver = 0; this.n = 0; }
  // everything that stands, sorted into squares
  fill(list) {
    const g = this.grid = new Map(), put = (o, b) => { for (let i = floor(b[0] / G); i <= floor(b[2] / G); i++) for (let j = floor(b[1] / G); j <= floor(b[3] / G); j++) { const k = i * 8192 + j; let c = g.get(k); if (!c) g.set(k, c = { solid: [], plate: [] }); c[o.plate ? 'plate' : 'solid'].push(o); } };
    this.n = 0; for (const s of list) {
      if (!own(s) || s.p !== undefined && s.p < .3) continue; this.n++; const y = s.y || 0, a = yawOf(s), c = cos(a), n = sin(a);
      for (const q of rectsOf(s)) { const o = { s, x: s.x, z: s.z, c, n, u0: q[0], v0: q[1], u1: q[2], v1: q[3], y0: y + q[4], y1: y + q[5], see: q[6] }; put(o, boxOf(cornersOf(s, q)).map((v, i) => v + (i < 2 ? -.6 : .6))); }
      if (s.p === undefined) for (const q of platesOf(s)) { const o = { plate: 1, s, x: s.x, z: s.z, c, n, u0: q[0], v0: q[1], u1: q[2], v1: q[3], h0: y + q[4], h1: y + q[5], roof: covers(s) }; put(o, boxOf(cornersOf(s, q))); }
    } this.ver++; this.cov = null;
  }
  cell(x, z) { return this.n ? this.grid.get(floor(x / G) * 8192 + floor(z / G)) : null; }
  // ---------- walking ----------
  // out of whatever he is in. y undefined: a vehicle, which bumps into everything that stands on its ground
  collide(p, r) {
    const C = this.cell(p.x, p.z); if (!C) return 0; let hit = 0; const y = p.y ?? 0; for (const o of C.solid) {
      if (y > o.y1 - .3 || y + HEAD < o.y0) continue; const dx = p.x - o.x, dz = p.z - o.z, u = dx * o.c - dz * o.n, v = dx * o.n + dz * o.c, a = min(max(u, o.u0), o.u1), b = min(max(v, o.v0), o.v1), e = u - a, f = v - b, q = e * e + f * f; if (q > r * r || o.s.t === 'ramp' && (o.u1 - o.u0 < 1 ? abs(u) < 1.25 : v < o.v0)) continue; let U, V;
      if (q > 1e-9) { const l = sqrt(q); U = a + e / l * r; V = b + f / l * r; } else { const d = [u - o.u0, o.u1 - u, v - o.v0, o.v1 - v], i = d.indexOf(min(...d)); U = i === 0 ? o.u0 - r : i === 1 ? o.u1 + r : u; V = i === 2 ? o.v0 - r : i === 3 ? o.v1 + r : v; }
      p.x = o.x + U * o.c + V * o.n; p.z = o.z - U * o.n + V * o.c; hit = 1;
    } return hit;
  }
  // the highest floor no more than a step above y, or null
  floor(x, z, y) { const C = this.cell(x, z); if (!C) return null; let g = null; for (const o of C.plate) { const dx = x - o.x, dz = z - o.z, u = dx * o.c - dz * o.n, v = dx * o.n + dz * o.c; if (u < o.u0 || u > o.u1 || v < o.v0 || v > o.v1) continue; const h = o.h0 + (o.h1 - o.h0) * (v - o.v0) / (o.v1 - o.v0); if (h <= y + STEP && (g === null || h > g)) g = h; } return g; }
  // is something solid within r of here? at the height of somebody standing at y
  full(x, z, r, y, not) { const C = this.cell(x, z); if (!C) return false; for (const o of C.solid) { if (o.s === not || y !== undefined && (y > o.y1 - .3 || y + HEAD < o.y0)) continue; const dx = x - o.x, dz = z - o.z, u = dx * o.c - dz * o.n, v = dx * o.n + dz * o.c; if (hypot(u - min(max(u, o.u0), o.u1), v - min(max(v, o.v0), o.v1)) < r) return true; } return false; }
  // the piece that a shot ends in at this point, or nothing
  hit(x, y, z) { const C = this.cell(x, z); if (!C) return null; for (const o of C.solid) { if (y < o.y0 || y > o.y1 || o.see && o.s.t !== 'hwin' && o.s.t !== 'low') continue; if (o.s.t === 'hwin' && y > o.y0 + 1 && y < o.y0 + 1.9) continue; const dx = x - o.x, dz = z - o.z, u = dx * o.c - dz * o.n, v = dx * o.n + dz * o.c; if (u > o.u0 - .02 && u < o.u1 + .02 && v > o.v0 - .02 && v < o.v1 + .02) return o.s; } return null; }
  // does a straight line meet something? how: 'look' only what hides, 'arm' whatever stops a hand or a shot too, 'walk' everything solid. The piece itself, or null
  cross(x0, z0, x1, z1, how, y, r = 0) {
    if (!this.n) return null; const l = hypot(x1 - x0, z1 - z0), n = max(1, Math.ceil(l / 2)), seen = new Set(); for (let i = 0; i <= n; i++) { const C = this.cell(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n); if (!C) continue; for (const o of C.solid) { if (seen.has(o)) continue; seen.add(o); if (how === 'look' && o.see) continue; if (y !== undefined && (o.y1 < y + (how === 'walk' ? .35 : 1.25) || o.y0 > y + 1.5)) continue; if (this.cut(o, x0, z0, x1, z1, r) !== null) return o.s; } } return null;
  }
  // how far along the line it enters that box, or null
  cut(o, x0, z0, x1, z1, r = 0) { const L = (x, z) => { const p = x - o.x, q = z - o.z; return [p * o.c - q * o.n, p * o.n + q * o.c]; }, [a, b] = L(x0, z0), [c, d] = L(x1, z1); let t0 = 0, t1 = 1; for (const [p, q, lo, hi] of [[a, c - a, o.u0 - r, o.u1 + r], [b, d - b, o.v0 - r, o.v1 + r]]) { if (abs(q) < 1e-7) { if (p < lo || p > hi) return null; continue; } const m = (lo - p) / q, n = (hi - p) / q; t0 = max(t0, min(m, n)); t1 = min(t1, max(m, n)); } return t0 <= t1 ? t0 : null; }
  // what hides, as lines on the plan, round a place
  *walls(x, z, R, y) { if (!this.n) return; const seen = new Set(); for (let i = floor((x - R) / G); i <= floor((x + R) / G); i++) for (let j = floor((z - R) / G); j <= floor((z + R) / G); j++) for (const o of this.grid.get(i * 8192 + j)?.solid || []) { if (seen.has(o) || o.see || o.y1 < y + 1.5 || o.y0 > y + 1.6) continue; seen.add(o); const w = o.u1 - o.u0 >= o.v1 - o.v0, a = w ? [o.u0 - .04, (o.v0 + o.v1) / 2, o.u1 + .04, (o.v0 + o.v1) / 2] : [(o.u0 + o.u1) / 2, o.v0 - .04, (o.u0 + o.u1) / 2, o.v1 + .04]; yield [o.x + a[0] * o.c + a[1] * o.n, o.z - a[0] * o.n + a[1] * o.c, o.x + a[2] * o.c + a[3] * o.n, o.z - a[2] * o.n + a[3] * o.c]; } }
  // ---------- a roof over his head ----------
  // null, or { x, z, a: the middle of its front and the way that looks, w, d, y: how high, shut: how much of the way round is walled in }
  cover(p) {
    const C = this.cell(p.x, p.z); if (!C) return null; const key = `${this.ver}|${floor(p.x * 2)}|${floor(p.z * 2)}|${floor(p.y)}`; if (this.cov?.key === key) return this.cov.v; const over = (x, z) => { let b = null; for (const o of this.cell(x, z)?.plate || []) { if (!o.roof || o.h0 < p.y + 1.7 || o.h0 > p.y + 7) continue; const dx = x - o.x, dz = z - o.z, u = dx * o.c - dz * o.n, v = dx * o.n + dz * o.c; if (u > o.u0 && u < o.u1 && v > o.v0 && v < o.v1 && (!b || o.h0 < b.h0)) b = o; } return b; };
    const o = over(p.x, p.z); let v = null; if (o) {
      // how far the same roof goes, along its own two directions
      const go = (dx, dz) => { let l = 0; while (l < 14 && over(p.x + dx * (l + .5), p.z + dz * (l + .5))) l += .5; return l + .25; }, [e, w, f, b] = [go(o.c, -o.n), go(-o.c, o.n), go(o.n, o.c), go(-o.n, -o.c)], N = 12; let shut = 0; for (let i = 0; i < N; i++) { const a = i / N * 2 * PI; if (this.cross(p.x, p.z, p.x + sin(a) * 12, p.z + cos(a) * 12, 'arm', p.y)) shut++; }
      const m = (e - w) / 2, a = Math.atan2(o.n, o.c); v = { x: p.x + o.c * m + o.n * f, z: p.z - o.n * m + o.c * f, a, w: (e + w) / 2, d: f + b, y: o.h0, shut: shut / N, s: o.s };
    } this.cov = { key, v }; return v;
  }
  // ---------- one piece ----------
  // the nearest point of what is solid about it: [x, z, how far]
  edge(s, x, z) { const [u, v] = local(s, x, z); let best = null; const L = rectsOf(s); for (const [a, b, c, d] of L.length ? L : platesOf(s)) { const p = min(max(u, a), c), q = min(max(v, b), d), e = hypot(u - p, v - q); if (!best || e < best[2]) best = [p, q, e]; } if (!best) { const w = widthOf(s.t) / 2, d = BUILD[s.t].d / 2, p = min(max(u, -w), w), q = min(max(v, -d), d); best = [p, q, hypot(u - p, v - q)]; } const [X, Z] = world(s, best[0], best[1]); return [X, Z, best[2]]; }
}
// ---------- the plan of a house: squares of two metres, and the lines between them ----------
const K = c => Math.round(c / 2) * 2;
// where on the plan a piece is, seen from square 0,0 of the plan F { x, z, a }
export function onPlan(F, s) { const [u, v] = local(F, s.x, s.z, F.a); return [u, v]; }
export class Plan {
  // the pieces that share a plan with whatever stands next to this place
  constructor(list, x, z, R = 5.5) {
    this.F = null; let bd = R; for (const s of list) { const B = BUILD[s.t]; if (!own(s) || !B.at || s.gone) continue; const d = hypot(s.x - x, s.z - z); if (d < bd) { bd = d; this.near = s; } } const s = this.near; if (!s) return;
    const [ox, oz] = BUILD[s.t].at === 'cell' ? [s.x, s.z] : world(s, 0, -1); this.F = { x: ox, z: oz, a: s.a, y: s.y };
    this.L = list.filter(q => own(q) && !q.gone && BUILD[q.t].at && abs(wrap((q.a - s.a) * 4)) < .02 && hypot(q.x - x, q.z - z) < 40).map(q => { const [u, v] = local(this.F, q.x, q.z, this.F.a); return { s: q, u, v, y: q.y, B: BUILD[q.t] }; });
  }
  cell(u, v, y, f = q => q.B.at === 'cell') { return this.L.find(q => f(q) && abs(q.u - u) < .3 && abs(q.v - v) < .3 && abs(q.y - y) < .5)?.s; }
  line(u, v, y, f = q => q.B.at === 'edge' && !/stairs|steps/.test(q.s.t)) { return this.L.find(q => f(q) && abs(q.u - u) < .3 && abs(q.v - v) < .3 && abs(q.y - y) < .5)?.s; }
  // is there a flight of stairs under or over this square, at the storey that starts at y?
  flight(u, v, y) { return this.L.find(q => q.s.t === 'stairs' && abs(q.y - y) < .5 && (() => { const [a, b] = local({ x: q.u, z: q.v }, u, v, (q.s.r || 0) * PI / 2); return abs(a) < .5 && abs(b) < 1.5; })())?.s; }
  // something underneath that holds it: a wall on one of its four lines, or a neighbour that has one, two squares away at most
  held(u, v, y, deep = 2, seen = new Set()) { const k = u + ',' + v; if (seen.has(k)) return false; seen.add(k); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (this.line(u + a, v + b, y - ST, q => q.B.hold && q.s.p === undefined)) return true; if (deep) for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (this.cell(u + a, v + b, y) && this.held(u + a, v + b, y, deep - 1, seen)) return true; return false; }
  at(u, v) { return world(this.F, u, v, this.F.a); }
}
// where a piece of a house would go, for a cursor at (x, z). o: { land(x,z), floor(x,z,y), y: how high he stands, a: the way things face where nothing stands yet, turn: quarter turns by hand }
export function fit(list, t, x, z, o) {
  const B = BUILD[t], P = new Plan(list, x, z), res = (u, v, y, r, more) => { const [X, Z] = P.at(u, v); return { x: X, z: Z, a: P.F.a, y, r: (r % 4 + 4) % 4, ...more }; }, ground = (X, Z, a, w, d) => { const L = []; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) L.push(o.land(X + i * w * cos(a) + j * d * sin(a), Z - i * w * sin(a) + j * d * cos(a))); return [min(...L), max(...L)]; };
  // nothing to join on to
  if (!P.F) { if (B.at === 'cell') { const [lo, hi] = ground(x, z, o.a, 1, 1); if (t === 'roof') return { x, z, a: o.a, r: 0, y: hi + ST, why: 'A roof needs walls or frames under it' }; 
      // the first floor of a house: a little above the highest ground round it, so that the next ones fit on too. Turning it lifts it
      const top = max(hi, min(ground(x, z, o.a, 5, 5)[1], lo + 1)) + .12 + (o.turn % 6) * .3; return { x, z, a: o.a, r: 0, y: top, leg: 1, lift: 1, why: hi - lo > 2 || top - lo > 2.35 ? o.turn % 6 ? 'Too high above the ground' : 'Too steep here' : null }; } if (t === 'stairs' || t === 'steps' || t === 'rail') return { x, z, a: o.a, r: o.turn % 4, y: o.floor(x, z, o.y), why: 'Goes on the edge of a floor' }; const r = o.turn % 4, a = o.a + r * PI / 2; return { x, z, a: o.a, r, y: min(o.land(x + cos(a), z - sin(a)), o.land(x - cos(a), z + sin(a)), o.land(x, z)) }; }
  // the storey he is on
  const Y = [...new Set(P.L.map(q => q.y))].sort((p, q) => abs(p - o.y) - abs(q - o.y))[0], [cu, cv] = local(P.F, x, z, P.F.a), u = K(cu), v = K(cv);
  if (B.at === 'cell') {
    const low = y => { const [X, Z] = P.at(u, v), [lo, hi] = ground(X, Z, P.F.a, 1, 1); return { lo, hi }; }, { lo, hi } = low(); let y = Y; const here = P.cell(u, v, Y);
    if (t === 'roof' || here) y = Y + ST; if (y === Y) { const under = P.cell(u, v, Y - ST), g = !under && lo > Y - 2.35, held = P.held(u, v, Y); if (P.flight(u, v, Y - ST)) return res(u, v, y, 0, { why: 'The stairs come up through here' }); return res(u, v, y, 0, { leg: g && !held ? 1 : 0, why: hi > Y - .02 ? 'The ground is too high here' : g || held ? null : under ? 'Nothing underneath to carry it' : 'Too far above the ground' }); }
    return res(u, v, y, 0, { leg: 0, why: P.cell(u, v, y) ? 'Something is already built there' : P.flight(u, v, y - ST) ? 'The stairs come up through here' : P.held(u, v, y) ? null : 'Needs a wall or a frame under one of its edges' });
  }
  const du = cu - u, dv = cv - v, side = abs(du) > abs(dv), E = side ? [u + (du > 0 ? 1 : -1), v] : [u, v + (dv > 0 ? 1 : -1)], out = side ? du > 0 ? 1 : 3 : dv > 0 ? 0 : 2, n = side ? [du > 0 ? 1 : -1, 0] : [0, dv > 0 ? 1 : -1], inn = P.cell(u, v, Y), far = P.cell(u + n[0] * 2, v + n[1] * 2, Y);
  if (t === 'stairs') { const w = [E[0] + n[0], E[1] + n[1]]; const up = P.cell(u, v, Y + ST) || P.cell(...w, Y + ST); return res(...E, Y, out, { why: !inn ? 'Starts from a floor' : up ? 'Leave the floor above it open' : P.flight(u, v, Y) || P.flight(...w, Y) ? 'There are stairs here already' : null }); }
  if (t === 'steps') { const [r, base] = inn ? [out, 1] : far ? [(out + 2) % 4, 1] : [out, 0], [X, Z] = P.at(...E), a = P.F.a + r * PI / 2, g = o.land(X + sin(a) * 1.4, Z + cos(a) * 1.4), h = Y - g; return res(...E, g, r, { h: +h.toFixed(3), why: !base ? 'Goes on the edge of a floor' : inn && far ? 'There is a floor on both sides' : h > 1.7 ? 'Too high for steps' : h < .1 ? 'Not needed here, he just walks up' : P.line(...E, g, q => q.s.t === 'steps') ? 'There are steps here already' : null }); }
  const base = inn || far, y = base ? Y : (() => { const [X, Z] = P.at(...E), a = P.F.a + out * PI / 2; return min(o.land(X + cos(a), Z - sin(a)), o.land(X - cos(a), Z + sin(a))); })(), r = (inn || !far ? out : out + 2) + (o.turn % 2 ? 2 : 0), had = P.line(...E, y);
  return res(...E, y, r, { why: had ? 'Something is already built there' : t === 'rail' && !base ? 'Goes on the edge of a floor' : null });
}
// do two boxes on the plan overlap? each { x, z, a, w, d } with w and d half sizes
export function overlap(p, q) { for (const [m, n] of [[p, q], [q, p]]) for (const a of [m.a, m.a + PI / 2]) { const ax = cos(a), az = -sin(a), R = o => abs(cos(o.a) * ax - sin(o.a) * az) * o.w + abs(sin(o.a) * ax + cos(o.a) * az) * o.d; if (abs((n.x - m.x) * ax + (n.z - m.z) * az) >= R(m) + R(n)) return false; } return true; }
// ---------- finding a way through what has been built, stairs and all ----------
const D = .3, D8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.42], [1, -1, 1.42], [-1, 1, 1.42], [-1, -1, 1.42]], tag = (i, j, y) => (i + 4e4) * 1e9 + (j + 4e4) * 1e3 + round(y / 1.2) + 500;
export class Maze {
  // o: { floor(x,z,y), free(x,z,y) }: the ground there, and whether a body fits
  constructor(o) { this.o = o; this.m = new Map(); this.to = null; }
  // steps to (x, z) at height y from everywhere within R of it
  flood(x, z, y, R = 13) {
    const m = this.m = new Map(), { floor: ground, free } = this.o, i0 = floor(x / D), j0 = floor(z / D), n = R / D, H = [], full = new Map(), ok = (i, j, y) => { const k = tag(i, j, y); let v = full.get(k); if (v === undefined) full.set(k, v = free((i + .5) * D, (j + .5) * D, y)); return v; }; this.to = [x, z, y];
    const push = v => { let i = H.length; H.push(v); while (i > 0) { const p = (i - 1) >> 1; if (H[p].d <= v.d) break; H[i] = H[p]; i = p; } H[i] = v; }, pop = () => { const t = H[0], v = H.pop(); if (H.length) { let i = 0; for (; ;) { let q = i * 2 + 1; if (q >= H.length) break; if (q + 1 < H.length && H[q + 1].d < H[q].d) q++; if (H[q].d >= v.d) break; H[i] = H[q]; i = q; } H[i] = v; } return t; };
    const a = { i: i0, j: j0, y, d: 0 }; m.set(tag(i0, j0, y), a); push(a); while (H.length) { const c = pop(); if (c.done) continue; c.done = 1; for (const [p, q, w] of D8) { const i = c.i + p, j = c.j + q; if (abs(i - i0) > n || abs(j - j0) > n) continue; if (p && q && (!ok(c.i + p, c.j, c.y) || !ok(c.i, c.j + q, c.y))) continue; const h = ground((i + .5) * D, (j + .5) * D, c.y); if (abs(h - c.y) > .62 || !ok(i, j, h)) continue; const k = tag(i, j, h), e = c.d + w, was = m.get(k); if (was && was.d <= e) continue; const v = { i, j, y: h, d: e }; m.set(k, v); push(v); } }
  }
  // where to go next from here, a few squares ahead, or null where no way leads
  step(x, z, y) {
    const get = (i, j, y) => this.m.get(tag(i, j, y)) || this.m.get(tag(i, j, y + .6)) || this.m.get(tag(i, j, y - .6)); let i = floor(x / D), j = floor(z / D), c = get(i, j, y); if (!c) { let b = 9; for (const [p, q, w] of D8) { const v = get(i + p, j + q, y); if (v && v.d + w < (c ? b : 1e9)) { c = v; b = v.d + w; } } if (!c) return null; return [(c.i + .5) * D, (c.j + .5) * D]; }
    if (c.d < 1.5) return this.to; for (let n = 0; n < 3; n++) { let b = c; for (const [p, q] of D8) { const v = get(c.i + p, c.j + q, c.y); if (v && v.d < b.d - .5 && abs(v.y - c.y) < .65 && (!p || !q || get(c.i + p, c.j, c.y) && get(c.i, c.j + q, c.y))) b = v; } if (b === c || n && !this.o.free((x + (b.i + .5) * D) / 2, (z + (b.j + .5) * D) / 2, y)) break; c = b; } return [(c.i + .5) * D, (c.j + .5) * D];
  }
}
