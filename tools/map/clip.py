# Cuts the baked map down to the part in play and draws a cordon round it.
# python clip.py BAKED_DIR OUT_DIR Sarıyer          one whole district
# python clip.py BAKED_DIR OUT_DIR Sarıyer -1400,1050 2000,1050 2000,-1600 -1400,-1600      only the ground inside these corners, metres east and north of the garage
import json,sys,os,math,glob,shapely,collections
from shapely.geometry import Polygon,LineString,Point,box
from shapely.ops import unary_union
SRC,OUT,D=sys.argv[1:4]; HALF=[tuple(map(float,v.split(','))) for v in sys.argv[4:]]; J=lambda r:json.dumps(r,ensure_ascii=False,separators=(',',':')); rd=lambda n:json.load(open(f'{SRC}/{n}.json')); os.makedirs(OUT,exist_ok=True)
def save(n,L): s='[\n'+',\n'.join(map(J,L))+'\n]\n'; open(f'{OUT}/{n}.json','w').write(s); return len(s)
pts=lambda a:list(zip(a[::2],a[1::2])); fl=lambda g:[int(round(v)) for c in g.coords for v in c[:2]]
def undo(a):
    x=z=0; o=[]
    for i in range(0,len(a),2): x+=a[i]; z+=a[i+1]; o.append((x,z))
    return o
def delta(P):
    o=[]; a=b=0
    for x,z in P: x=int(round(x)); z=int(round(z)); o+=[x-a,z-b]; a,b=x,z
    return o
def poly(p): g=Polygon(p); return g if g.is_valid else g.buffer(0)
I=rd('index'); O=rd('overview'); M=[r for r in I if r[0]=='m']; mine=[i for i,r in enumerate(M) if r[2]==D]; to={k:i for i,k in enumerate(mine)}
U=unary_union([poly(pts(M[i][5])).buffer(2) for i in mine]).buffer(4).buffer(-4); E=U.buffer(22).simplify(5)
if HALF: a=next(r for r in I if r[0]=='map')[3]; n=(math.sin(a),math.cos(a)); e=(-n[1],n[0]); E=Polygon([(n[0]*p+e[0]*q,n[1]*p+e[1]*q) for q,p in HALF]).segmentize(120)
V=E.buffer(210); shapely.prepare(V); shapely.prepare(E)
sea=unary_union([Polygon(pts(r[1]),[pts(h) for h in r[2:]]).buffer(0) for r in O if r[0]=='c'])
T=next(r for r in I if r[0]=='t')[1]; T=[(T[i],T[i+1]) for i in range(0,len(T),2)]; keep=[]; size=0; C=collections.Counter(); line=E.exterior.difference(sea.buffer(6))
for f in glob.glob(f'{OUT}/t_*.json'): os.remove(f)
for i,j in T:
    X,Z=i*1024,j*1024; B=box(X,Z,X+1024,Z+1024)
    if not B.intersects(V): continue
    allin=V.contains(B); at=lambda x,z:allin or V.contains(Point(X+x/10,Z+z/10)); L=[]; names=[]; use={}; nm=lambda k:-1 if k<0 else use.setdefault(names[k],len(use)); bi={}; nb=0; seen=0; tail=[]; walls=[]
    for r in rd(f't_{i}_{j}'):
        t=r[0]
        if t=='n': names=r[1]; seen=len(L); continue
        if t=='a' and not allin and not Polygon([(X+x/10,Z+z/10) for x,z in undo(r[2])]).buffer(0).intersects(V): continue
        if t=='r':
            P=undo(r[5])
            if not allin and not LineString([(X+x/10,Z+z/10) for x,z in P]).intersects(V): continue
            r[2]=nm(r[2]); w=LineString([(X+x/10,Z+z/10) for x,z in P])
            if r[1]<9 and w.intersects(line) and not B.contains(w.intersection(line)): pass
            if r[1]<9 and w.intersects(line):
                for q in shapely.get_parts(w.intersection(line)):
                    if q.geom_type!='Point' or not (X<=q.x<X+1024 and Z<=q.y<Z+1024): continue
                    d=w.project(q); a,b=w.interpolate(max(0,d-2)),w.interpolate(min(w.length,d+2)); tail.append(['p','block',int((q.x-X)*10),int((q.y-Z)*10),r[3],round(math.degrees(math.atan2(b.x-a.x,b.y-a.y)))]); C['block']+=1
        elif t=='k': r[1]=nm(r[1])
        elif t=='b':
            P=undo(r[3]); k=nb; nb+=1
            if not at(*P[0]): continue
            bi[k]=len(bi); walls.append(poly([(X+x/10,Z+z/10) for x,z in P]).buffer(.4))
        elif t=='s':
            if r[3] not in bi: continue
            r[3]=bi[r[3]]
        elif t=='p':
            if not at(r[2],r[3]): continue
        elif t=='w':
            if not at(r[2][0],r[2][1]): continue
        L.append(r); C[t]+=1
    # the cordon: a fence between the houses, broken only where a street is blocked
    if line.intersects(B):
        F=line.intersection(B); F=F.difference(unary_union(walls)) if walls else F
        for q in shapely.get_parts(F):
            if q.geom_type=='LineString' and q.length>1.5: tail.append(['w',1,delta([((x-X)*10,(z-Z)*10) for x,z in q.coords])]); C['fence']+=1
    L[seen:seen]=[['n',list(use)]]; size+=save(f't_{i}_{j}',L+tail); keep.append((i,j))
u=[r for r in I if r[0]=='u']; ki=[k for k,r in enumerate(u) if V.contains(Point(r[2],r[3]))]; at={k:n for n,k in enumerate(ki)}; X=[r for r in I if r[0]=='map']+[['t',[v for t in sorted(keep) for v in t]],['e',fl(E.exterior)]]+[M[i] for i in mine]
for k in ki: r=u[k]; far=u[r[6]] if r[6]>=0 else None; r[6]=at[r[6]] if far and r[6] in at and E.contains(Point(far[2],far[3])) else -1; X.append(r)
save('index',X); N=[[n,to[m],x,z,k] for n,m,x,z,k in rd('names') if m in to and E.contains(Point(x,z))]; save('names',N); R=[]; W=E.buffer(900)
for r in O:
    if r[0]=='r':
        g=LineString(pts(r[3])).intersection(E)
        for q in shapely.get_parts(g):
            if q.geom_type=='LineString' and q.length>15: R.append(['r',r[1],r[2],fl(q)])
        for q in shapely.get_parts(LineString(pts(r[3])).difference(E).intersection(W)):
            if q.geom_type=='LineString' and q.length>60: R.append(['o',r[1],r[2],fl(q)])
    else:
        g=Polygon(pts(r[1]),[pts(h) for h in r[2:]]).buffer(0).intersection(W if r[0]=='g' else box(*W.bounds).buffer(4000))
        for q in shapely.get_parts(g):
            if q.geom_type=='Polygon' and q.area>(300 if HALF else 4000): R.append([r[0],fl(q.exterior)]+[fl(h) for h in q.interiors])
save('overview',R); print(D,len(mine),'mahalle',round(U.area/1e6,1),'km2',len(keep),'tiles',round(size/1e6,1),'MB',dict(C),'names',len(N),'tunnels',len(ki),'edge',len(E.exterior.coords),'land edge km',round(line.length/1e3,1))
