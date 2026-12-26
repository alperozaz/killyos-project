# After overlap.py: a yard walled in on every side, or with less than a metre to squeeze through, gets an opening 2 m wide where the wall is nearest to the front door. Can be run again.
# gates.py map
import sys, json, glob, os, math
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import unary_union
from shapely.strtree import STRtree
from shapely import get_parts
D, TILE, R, BODY, HALF = sys.argv[1], 1024, 25, .4, .55

def undo(a, X, Z):
    x = z = 0; o = []
    for i in range(0, len(a), 2): x += a[i]; z += a[i + 1]; o.append((x / 10 + X, z / 10 + Z))
    return o
def enc(p, X, Z):
    o = []; a = b = 0
    for x, z in p: x, z = round((x - X) * 10), round((z - Z) * 10); o += [x - a, z - b]; a, b = x, z
    return o

files = {f: json.load(open(f)) for f in sorted(glob.glob(os.path.join(D, 't_*.json')))}
B, W, H = [], [], []
for f, L in files.items():
    i, j = map(int, os.path.basename(f)[2:-5].split('_')); X, Z = i * TILE, j * TILE; own = []
    for r in L:
        if r[0] == 'b': g = Polygon(undo(r[3], X, Z)).buffer(0); own.append(g); r[1] != 10 and B.append(g)
        if r[0] == 'w' and len(r[2]) > 3: W.append([LineString(undo(r[2], X, Z)), f, r])
        if r[0] == 's': a = math.radians(r[6]); H.append((r[4] / 10 + X, r[5] / 10 + Z, math.sin(a), math.cos(a), r[7] / 10))
TB, TW, made, left, touched = STRtree(B), STRtree([w[0] for w in W]), 0, 0, set()
for x, z, s, c, w in H:
    P = Point(x + s * 1.4, z + c * 1.4); frame = box(P.x - R, P.y - R, P.x + R, P.y + R); near = [int(k) for k in TW.query(frame)]
    if not near: continue
    house = unary_union([B[k].buffer(BODY, join_style=2) for k in TB.query(frame)])
    for turn in range(5):
        lines = {k: W[k][0] for k in near}; free = frame.difference(house).difference(unary_union([g.buffer(HALF) for g in lines.values()])); parts = [g for g in get_parts(free) if g.area > .3]
        here = min(parts, key=lambda g: g.distance(P), default=None)
        if here is None or here.distance(P) > 1.5 or here.intersects(frame.exterior): break
        best = None; rest = [g for g in parts if g is not here]
        for k, g in lines.items():
            if g.length < 2 or W[k][2][1] == 1: continue # not in the fence round the edge of the map
            for q in get_parts(g):
                n = max(1, int(q.length / .5))
                for m in range(n + 1):
                    t = min(max(m * q.length / n, 1), q.length - 1)
                    if q.length < 2: continue
                    p = q.interpolate(t); e = p.distance(P)
                    if best and e >= best[0]: continue
                    # room on both sides of it, and what lies behind leads somewhere else
                    if here.distance(p) < HALF + .1:
                        o = min(rest, key=lambda h: h.distance(p), default=None)
                        if o is not None and o.distance(p) < HALF + .1: best = (e, k, p)
        if not best: left += 1; break
        k, p = best[1:]; g = W[k][0].difference(p.buffer(1)); W[k][0] = g; touched.add(k); made += 1
for k in touched:
    g, f, r = W[k]; i, j = map(int, os.path.basename(f)[2:-5].split('_')); L = files[f]; n = next(n for n, q in enumerate(L) if q is r); L[n:n + 1] = [['w', r[1], enc(h.coords, i * TILE, j * TILE)] for h in get_parts(g) if h.length > .3]
for f in {W[k][1] for k in touched}: open(f, 'w').write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in files[f]) + '\n]\n')
print('openings made:', made, 'yards still shut:', left)
