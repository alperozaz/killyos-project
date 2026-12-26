# Gives the water its shape. Reads the map tiles, writes records into index.json that src/water.js turns into river beds, a sea floor, bridges and piers.
#   python water.py MAP_DIR
# c: a stretch of sea shore, sea always on the same hand. l: a lake, [level, ring]. w: a stream, [x, z, level, half width, depth, bank] at each point, running downhill.
# j: a pier, [ring]. y: a bridge, [kind, width, length of it on dry land at each end, points]. Lengths in decimetres; levels are above the sea.
import json,glob,re,sys,math,collections
import numpy as np, shapely
from shapely.geometry import Polygon,LineString,Point,box
from shapely.ops import unary_union,linemerge,substring
D=sys.argv[1]; T=1024; dm=lambda v:round(v*10)
def undo(a,X,Z):
    x=z=0;o=[]
    for i in range(0,len(a),2): x+=a[i];z+=a[i+1];o.append((x/10+X,z/10+Z))
    return o
A=collections.defaultdict(list);S=[];R=[];B=[];H={};cells=[]
for p in sorted(glob.glob(D+'/t_*.json')):
    i,j=map(int,re.findall(r't_(-?\d+)_(-?\d+)',p)[0]);X,Z=i*T,j*T;cell=box(X,Z,X+T,Z+T);cells.append(cell);names=[]
    for r in json.load(open(p)):
        if r[0]=='h': H[i,j]=np.cumsum(r[1])/10
        if r[0]=='a' and r[1] in(8,9,19): A[r[1]].append(Polygon(undo(r[2],X,Z),[undo(h,X,Z) for h in r[3:]]).buffer(0))
        if r[0]=='b': B.append(Polygon(undo(r[3],X,Z)).buffer(0))
        if r[0]=='r' and len(r[5])>2:
            q=shapely.intersection(LineString(undo(r[5],X,Z)),cell)
            for g in shapely.get_parts(q):
                if g.geom_type=='LineString' and g.length>.3: (S if r[1]==12 else R).append((g,r[3]/10,r[1]))
def hill(x,z):
    h=H.get((math.floor(x/T),math.floor(z/T)))
    if h is None: return 0.
    u=x%T/16;v=z%T/16;a=min(63,int(u));b=min(63,int(v));p=u-a;q=v-b;k=b*65+a
    return float((h[k]*(1-p)+h[k+1]*p)*(1-q)+(h[k+65]*(1-p)+h[k+66]*p)*q)
I=json.load(open(D+'/index.json')); I=[r for r in I if r[0] not in('c','l','w','j','y')]
land=unary_union(cells); rim=land.boundary; sea=unary_union([a.buffer(.02) for a in A[8]])
# ---- shore: where sea meets land, not where the map stops
n=0
for g in shapely.get_parts(sea):
    for ring in [g.exterior,*g.interiors]:
        pts=list(shapely.simplify(LineString(ring.coords),.5).coords)
        if not ring.is_ccw ^ (ring is not g.exterior): pts=pts[::-1]      # the sea always on the same hand
        run=[]
        def out():
            global n
            if len(run)>1: I.append(['c',[dm(v) for q in run for v in q]]); n+=len(run)
        for a,b in zip(pts,pts[1:]):
            m=Point((a[0]+b[0])/2,(a[1]+b[1])/2)
            if rim.distance(m)<16 and rim.distance(Point(a))<16 and rim.distance(Point(b))<16: out(); run=[]; continue
            run=run or [a]; run.append(b)
        out()
print('shore points',n)
# ---- lakes
lakes=[shapely.simplify(g,.5) for g in shapely.get_parts(unary_union([a.buffer(.05) for a in A[9]]))]
LV=[]
for g in lakes:
    c=list(g.exterior.coords)[:-1]; hs=sorted(hill(*q) for q in c); lv=hs[len(hs)//8]-.55; LV.append(lv); I.append(['l',dm(lv),[dm(v) for q in c for v in q]])
print('lakes',[(round(g.area),round(l,1)) for g,l in zip(lakes,LV)])
for g in A[19]: # a rectangle, long sides first
    m=g.minimum_rotated_rectangle; c=list(m.exterior.coords)[:-1]
    if math.dist(c[0],c[1])<math.dist(c[1],c[2]): c=c[1:]+c[:1]
    I.append(['j',[dm(v) for q in c for v in q]]); print('pier',round(g.area),round(m.area),'long',round(math.dist(c[0],c[1])),'to shore',round(g.distance(land.difference(sea)),1))
# ---- streams: one line each, joined over the tile seams
L=[list(g.coords) for g,_,_ in S]; done=False
while not done:
    done=True
    for a in range(len(L)):
        for b in range(len(L)):
            if a==b: continue
            for x,y in((L[a],L[b]),(L[a][::-1],L[b]),(L[a],L[b][::-1])):
                if math.dist(x[-1],y[0])<2.2: L[a]=x+y[1:]; del L[b]; done=False; break
            if not done: break
        if not done: break
BT=shapely.STRtree(B); RT=shapely.STRtree([r[0] for r in R]); side=lambda k:2 if 1<k<5 else 1.4 if k==5 else 0; half=lambda q:R[q][1]/2+side(R[q][2])+.2
bridges=[]; beds=[]; tot=0; fords=0; rnd=lambda i:(math.sin(i*127.1)*43758.5)%1
for si,l in enumerate(L):
    l=LineString(l)
    if l.length<14: continue
    if hill(*l.coords[0])<hill(*l.coords[-1]): l=l.reverse()
    N=max(2,round(l.length/5)); at=np.linspace(0,l.length,N+1); P=[l.interpolate(s) for s in at]; near=RT.query(l,predicate='dwithin',distance=16)
    cross={q:[l.project(g) for g in shapely.get_parts(l.intersection(R[q][0])) if g.geom_type=='Point'] for q in near}
    room=[]; over=[]
    for s,p in zip(at,P):
        c=min([B[q].distance(p) for q in BT.query(p,predicate='dwithin',distance=12)]+[12]); o=0
        for q in near:
            d=R[q][0].distance(p)-half(q); x=min([abs(s-v) for v in cross[q]]+[99])
            if x<half(q)+7: o=max(o,2 if R[q][2]==8 else 1); continue
            c=min(c,d)
        room.append(c-.5); over.append(o)
    # level: the lowest ground near by, a metre cut into it, never running uphill by much
    lo=[min(hill(p.x+a,p.y+b) for a in(-4,0,4) for b in(-4,0,4)) for p in P]; y=[]
    for i in range(N+1): v=min(lo[max(0,i-3):i+4]); y.append(min(v,y[-1]+.02) if i and v-y[-1]<3.4 else v)
    y=[sum(y[max(0,i-2):i+3])/len(y[max(0,i-2):i+3]) for i in range(N+1)]; hw=[];dp=[];bk=[]; lf=-60
    for i,(s,p) in enumerate(zip(at,P)):
        cut=max(.35,hill(p.x,p.y)-(y[i]-1.0)); w=.5+.5*math.sin(s/19+si*2.1)*math.cos(s/47+si); r=room[i]
        ford=over[i]==2 or (not over[i] and r>8 and s-lf>85+70*rnd(si*31+i//8)); 
        if ford: lf=s; fords+=1
        W,De,b=(2.9,.28,cut/.2) if ford else (1.5+1.7*w,.45+1.15*w,cut/.62)
        if over[i]==1: W=min(W,2.1); De=min(De,.8); b=cut/1.1
        if W+b>r: k=max(.25,r/(W+b)); W=max(.8,W*k); b=max(.6,b*k); De=min(De,W*.5)
        hw.append(W);dp.append(De);bk.append(min(b,7))
    f=[i for i in range(N+1) if dp[i]<.3]                             # a ford is as wide as a car
    for i in f:
        for j in(i-1,i+1):
            if 0<=j<=N and room[j]>7: dp[j]=.3; hw[j]=max(hw[j],2.6); bk[j]=max(bk[j],bk[i]*.9)
    rec=[]
    for i,p in enumerate(P): rec+=[dm(p.x),dm(p.y),dm(y[i]-1.0),dm(hw[i]),dm(dp[i]),dm(bk[i])]
    I.append(['w',rec]); tot+=l.length
    bed=unary_union([LineString([P[i],P[i+1]]).buffer(max(hw[i]+bk[i],hw[i+1]+bk[i+1])) for i in range(N)]); beds.append(unary_union([LineString([P[i],P[i+1]]).buffer(max(hw[i]+bk[i]*.75,hw[i+1]+bk[i+1]*.75)) for i in range(N)]))
    for q in near:
        if R[q][2]==8 or not cross[q]: continue
        for v in cross[q]:
            c=l.interpolate(v)
            for g in shapely.get_parts(R[q][0].intersection(bed)):
                if g.geom_type=='LineString' and g.distance(c)<1: bridges.append((q,g,c))
# ---- bridges: the pieces of one street either side of a tile seam are one bridge
out=[]
for q,g,c in bridges:
    k=R[q][2]
    for o in out:
        if o[0]==k and o[1].distance(c)<9: o[2].append(g); break
    else: out.append([k,c,[g],q])
for k,c,G,q in out:
    # two carriageways side by side share one deck: the lines are brought onto their middle and the deck made wider
    big=max(G,key=lambda g:g.length); A=np.array(big.coords); t=(A[-1]-A[0])/np.linalg.norm(A[-1]-A[0]); nn=np.array([-t[1],t[0]]); off=[float(np.dot(np.array(g.interpolate(.5,normalized=True).coords[0])-A[0],nn)) for g in G]; wide=max(off)-min(off)
    if wide>1.5: mid=(max(off)+min(off))/2; s=[float(np.dot(np.array(p)-A[0],t)) for g in G for p in g.coords]; G=[LineString([A[0]+t*min(s)+nn*mid,A[0]+t*max(s)+nn*mid])]
    else: wide=0
    m=linemerge(unary_union(G)) if len(G)>1 else G[0]; m=max(shapely.get_parts(m),key=lambda g:g.length) if m.geom_type!='LineString' else m
    w=R[q][1]+2*side(k)+wide if k!=9 else max(1.6,R[q][1]); road=R[q][0]; s=[road.project(Point(m.coords[0])),road.project(Point(m.coords[-1]))]
    # long enough that the pavements of the street do not dip into the bed either
    e=1.4; a=np.array(m.coords); near=unary_union([b for b in beds if b.distance(c)<3])
    def reach(p,t): # how far past one end the bed still shows under the street
        s=0
        while s<9 and any(near.contains(Point(p+t*(s+.4)+np.array([-t[1],t[0]])*o)) for o in(-w/2,-w/4,w/4,w/2)): s+=.4
        return s
    def onward(p,t,s): # along the street if it goes on there
        for x in R:
            if x[2]==k and x[0].distance(Point(p))<.6:
                for d in(1,-1):
                    z=x[0].project(Point(p))+d*s
                    if 0<=z<=x[0].length:
                        v=np.array(x[0].interpolate(z).coords[0])-p
                        if np.dot(v,t)>.86*s: return p+v
        return p+t*s
    for n in(0,-1):
        o=a[1] if n==0 else a[-2]; t=(a[n]-o)/np.linalg.norm(a[n]-o); s=reach(a[n],t)
        if s>.3 and k!=9: a[n]=onward(a[n],t,s)
    u=(a[0]-a[1])/np.linalg.norm(a[0]-a[1]); v=(a[-1]-a[-2])/np.linalg.norm(a[-1]-a[-2]); a[0]+=u*e; a[-1]+=v*e
    I.append(['y',k,dm(w),dm(e),[dm(t) for z in a for t in z]])
    print('bridge',k,'w',round(w,1),'l',round(LineString(a).length,1),[round(c.x),round(c.y)])
print('streams',len(L),round(tot),'m, fords',fords); json.dump(I,open(D+'/index.json','w'),ensure_ascii=False,separators=(',',':'))
