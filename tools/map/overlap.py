# Homes that share their ground with the building next door cannot be walked through: their doors are walled up. Last step, can be run again.
# overlap.py map
import sys, json, glob, os, math
from shapely.geometry import Polygon
from shapely.strtree import STRtree
D, TILE = sys.argv[1], 1024

files = {f: json.load(open(f)) for f in sorted(glob.glob(os.path.join(D, 't_*.json')))}
B, own = [], {}
for f, L in files.items():
    i, j = map(int, os.path.basename(f)[2:-5].split('_')); n = 0
    for r in L:
        if r[0] != 'b': continue
        x = z = 0; p = []
        for k in range(0, len(r[3]), 2): x += r[3][k]; z += r[3][k + 1]; p.append((x / 10 + i * TILE, z / 10 + j * TILE))
        g = Polygon(p).buffer(0); own[f, n] = len(B); n += 1; B.append((g, r[1]))
T, shut = STRtree([b[0] for b in B]), 0
for f, L in files.items():
    new = False
    for r in L:
        if r[0] != 's' or r[1] != 'home': continue
        k = own[f, r[3]]; g = B[k][0]; m = sum(g.intersection(B[q][0]).area for q in T.query(g) if q != k and B[q][1] != 10); v = 2 if m > max(1.2, g.area * .03) else 0
        shut += v > 0
        if r[9] != v: r[9] = v; new = True
    if new: open(f, 'w').write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in L) + '\n]\n')
print('homes walled up:', shut)
