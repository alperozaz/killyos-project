# Builds the named places: python places.py DIR
# A name on the map has to be the real thing in the game, so each gets its own ground, buildings, fences, props, a name board and something worth searching.
# The names and positions are real; how each one is laid out is ours, fitted between the houses and streets that are already there.
import sys,json,glob,re,math,random
import shapely, shapely.ops
from shapely.geometry import Polygon,Point,LineString,box
from shapely.affinity import rotate,translate
OUT=sys.argv[1]; save=lambda n,d:open(f'{OUT}/{n}.json','w').write(json.dumps(d,ensure_ascii=False,separators=(',',':')))
rnd=random.Random(5); T={}; BL=[]; RD=[]; AR=[]; H={}
def undo(a):
    o=[]; x=z=0
    for i in range(0,len(a),2): x+=a[i]; z+=a[i+1]; o.append((x/10,z/10))
    return o
for f in glob.glob(f'{OUT}/t_*.json'):
    i,j=map(int,re.findall(r'-?\d+',f.split('/')[-1])); L=T[i,j]=json.load(open(f)); at=lambda a:[(x+i*1024,z+j*1024) for x,z in undo(a)]
    for r in L:
        if r[0]=='b': BL.append((Polygon(at(r[3])).buffer(0),r))
        if r[0]=='r' and len(r[5])>3: RD.append((LineString(at(r[5])),r[3]/10,r[1]))
        if r[0]=='a' and len(r[2])>5: AR.append((r[1],Polygon(at(r[2]),[at(h) for h in r[3:]]).buffer(0)))
        if r[0]=='h': a=r[1][0]; h=[a]; [h.append(h[-1]+v) for v in r[1][1:]]; H[i,j]=h
I=json.load(open(f'{OUT}/index.json')); E=Polygon(list(zip(*[iter(next(r for r in I if r[0]=='e')[1])]*2))); N=json.load(open(f'{OUT}/names.json'))
def land(x,z):
    i,j=math.floor(x/1024),math.floor(z/1024); h=H.get((i,j))
    if not h: return 0
    u,v=(x-i*1024)/16,(z-j*1024)/16; a,b=min(63,int(u)),min(63,int(v)); p,q=u-a,v-b; k=b*65+a; return ((h[k]*(1-p)+h[k+1]*p)*(1-q)+(h[k+65]*(1-p)+h[k+66]*p)*q)/10
BT=shapely.STRtree([b[0] for b in BL]); RT=shapely.STRtree([r[0].buffer(r[1]/2) for r in RD]); SEA=shapely.union_all([a for t,a in AR if t in(8,9,10)]); SAND=[a for t,a in AR if t==3]; GR=shapely.union_all([a for t,a in AR if t in(4,5)]); used=[]
RB=[r[0].buffer(r[1]/2) for r in RD]
LOT=box(-10,-8,11.2,16)
# room for this shape with a gap g to walls and streets?
def free(g,gap=1.2,foot=0,grave=1):
    if not E.buffer(-6).contains(g) or g.intersects(SEA) or grave and g.intersects(GR) or g.intersects(LOT): return 0
    if any(g.distance(u)<.6 for u in used): return 0
    if any(BL[q][0].distance(g)<gap for q in BT.query(g.buffer(gap))): return 0
    return not any((foot==0 or RD[q][2]<8) and RB[q].distance(g)<gap*.7 for q in RT.query(g.buffer(gap)))
def rect(x,z,w,h,a): return translate(rotate(box(-w/2,-h/2,w/2,h/2),-a,use_radians=True),x,z) # a: yaw, width along (cos a,-sin a), depth along (sin a, cos a)
def slope(g): c=[land(*p) for p in g.exterior.coords]+[land(g.centroid.x,g.centroid.y)]; return max(c)-min(c)
# the nearest fairly flat plot of w by h
def plot(x,z,w,h,R,step=5,gap=1.6,steep=.35,foot=1):
    # everything in the way, once
    loc=Point(x,z).buffer(R+max(w,h)); no=shapely.union_all([BL[q][0].buffer(gap,quad_segs=2) for q in BT.query(loc)]+[RB[q].buffer(gap*.7,quad_segs=2) for q in RT.query(loc) if foot==0 or RD[q][2]<8]+[u.buffer(.6,quad_segs=2) for u in used if u.intersects(loc)]+[SEA.intersection(loc),GR.intersection(loc),LOT,loc.difference(E.buffer(-6))]); shapely.prepare(no); best=None
    for dx,dz in sorted(((a,b) for a in range(-R,R+1,step) for b in range(-R,R+1,step)),key=lambda q:q[0]*q[0]+q[1]*q[1]):
            d=math.hypot(dx,dz)
            if d>R or best and d>best[0]: break
            if no.intersects(Point(x+dx,z+dz)): continue
            for k in range(12 if w!=h else 6):
                a=k*math.pi/12; g=rect(x+dx,z+dz,w,h,a)
                if no.intersects(g): continue
                s=d+slope(g)*steep*20/max(w,h)*8
                if best is None or s<best[0]: best=(s,x+dx,z+dz,a,g)
    return best and best[1:]
def tile(x,z): return math.floor(x/1024),math.floor(z/1024)
def add(rec,x,z): T[tile(x,z)].append(rec)
def dl(pts,i,j):
    o=[]; a=b=0
    for x,z in pts: x=round((x-i*1024)*10); z=round((z-j*1024)*10); o+=[x-a,z-b]; a,b=x,z
    return o
def put(k,x,z,yaw=0): i,j=tile(x,z); T[i,j].append(['p','put',round((x-i*1024)*10),round((z-j*1024)*10),k,round(math.degrees(yaw))%360])
def stash(x,z,aisle,label,prop,yaw=0): put(f'{prop}|{aisle}|{label}',x,z,yaw)
def split(g):
    x0,z0,x1,z1=g.bounds
    for i in range(math.floor(x0/1024),math.floor(x1/1024)+1):
        for j in range(math.floor(z0/1024),math.floor(z1/1024)+1):
            if (i,j) in T: yield i,j,g.intersection(box(i*1024,j*1024,i*1024+1024,j*1024+1024))
def ground(t,g):
    for i,j,p in split(g):
        for q in shapely.get_parts(p):
            if q.geom_type=='Polygon' and q.area>1: T[i,j].append(['a',t,dl(list(q.exterior.coords)[:-1],i,j)])
def lines(g): # the whole pitch goes to every tile it touches, so the markings stay square
    for i,j,_ in split(g): T[i,j].append(['a',16,dl(list(g.exterior.coords)[:-1],i,j)])
def fence(t,pts):
    for a,b in zip(pts,pts[1:]):
        n=max(1,math.ceil(math.dist(a,b)/24))
        for k in range(n): p,q=[(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u) for u in(k/n,(k+1)/n)]; i,j=tile(*p); T[i,j].append(['w',t,dl([p,q],i,j)])
def house(st,h,g): c=g.centroid; i,j=tile(c.x,c.y); T[i,j].append(['b',st,round(h*10),dl(list(g.exterior.coords)[:-1],i,j)]); used.append(g)
def off(x,z,a,u,v): return x+math.cos(a)*u+math.sin(a)*v,z-math.sin(a)*u+math.cos(a)*v
def road(x,z,mk=7):
    best=None
    for q in RT.query(Point(x,z).buffer(150)):
        l,w,k=RD[q]
        if k>mk: continue
        d=l.distance(Point(x,z))
        if best is None or d<best[0]: p=l.interpolate(l.project(Point(x,z))); best=(d,p.x,p.y,w)
    return best
# the name board stands by the way in, facing whoever comes
def board(n,k,x,z,near=None):
    x0,z0=near or (x,z); r=road(x0,z0); tx,tz=(r[1],r[2]) if r and r[0]<70 else (x0+1,z0)
    for R in range(0,40,1):
        for q in range(max(1,R*4)):
            a=q/max(1,R*4)*math.tau; X,Z=x0+math.sin(a)*R,z0+math.cos(a)*R; X,Z=X+(tx-x0)*(.75 if r and r[0]<70 else 0),Z+(tz-z0)*(.75 if r and r[0]<70 else 0)
            if free(Point(X,Z).buffer(1.3),.7,1,0):
                yaw=math.atan2(tx-X,tz-Z); i,j=tile(X,Z); T[i,j].append(['p','board',round((X-i*1024)*10),round((Z-j*1024)*10),f'{n}|{k}',round(math.degrees(yaw))%360]); used.append(Point(X,Z).buffer(.8)); return
    print('  no room for a board:',n)
def scatter(k,x,z,R,n,r=.8,yaw=None,tries=40,on=None,foot=1):
    c=0
    for _ in range(n*tries):
        if c>=n: return c
        a=rnd.random()*math.tau; d=R*math.sqrt(rnd.random()); X,Z=x+math.sin(a)*d,z+math.cos(a)*d; g=Point(X,Z).buffer(r)
        if on is not None and not on.contains(g) or not free(g,.6,0): continue
        put(k,X,Z,rnd.random()*math.tau if yaw is None else yaw); used.append(g); c+=1
    return c
# ---------- the motocross track: a loop with jumps, a bump grid over the ground, berms on the outside of the bends
LOOP=[(.08,.08),(.30,.07),(.62,.08),(.90,.09),(.97,.22),(.88,.35),(.64,.34),(.43,.36),(.34,.49),(.45,.62),(.70,.60),(.91,.64),(.97,.79),(.88,.93),(.60,.92),(.30,.93),(.09,.92),(.03,.78),(.12,.64),(.19,.48),(.12,.34),(.03,.21)]
def track(n,x,z):
    for w,h in((132,84),(120,78),(110,72),(100,66)):
        P=plot(x,z,w,h,300,10,3,.6,0)
        if P: break
    else: return print('  no room for the track')
    X,Z,a,g=P; used.append(g); print('  track',w,h,'at',round(X),round(Z),'rise',round(slope(g),1)); C=[off(X,Z,a,(u-.5)*w,(v-.5)*h) for u,v in LOOP]; L=[]
    for i in range(len(C)):
        p=[C[(i+q)%len(C)] for q in(-1,0,1,2)]
        for s in range(12): t=s/12; L.append(tuple(.5*((2*p[1][c])+(-p[0][c]+p[2][c])*t+(2*p[0][c]-5*p[1][c]+4*p[2][c]-p[3][c])*t*t+(-p[0][c]+3*p[1][c]-3*p[2][c]+p[3][c])*t**3) for c in(0,1)))
    ln=LineString(L+[L[0]]); tot=ln.length; S=[0]
    for p,q in zip(L,L[1:]+[L[0]]): S.append(S[-1]+math.dist(p,q))
    s_at=lambda u,v:ln.project(Point(*off(X,Z,a,(u-.5)*w,(v-.5)*h))); ramp=lambda t:t*t*(3-2*t)
    J=[('table',s_at(.55,.08),1.7),('one',s_at(.76,.09),1.1),('whoops',s_at(.66,.34),.5),('double',s_at(.62,.6),1.5),('table',s_at(.62,.92),1.9),('one',s_at(.3,.93),1.3),('one',s_at(.15,.55),.9)]
    def top(s):
        o=0
        for k,c,hh in J:
            d=(s-c+tot/2)%tot-tot/2
            if k=='table': o=max(o,hh*(ramp((d+9)/6.5) if -9<d<-2.5 else 1 if -2.5<=d<=2.5 else ramp((10-d)/7.5) if 2.5<d<10 else 0))
            if k=='one': o=max(o,hh*(ramp((d+5.5)/5.5) if -5.5<d<=0 else ramp((6-d)/6) if 0<d<6 else 0))
            if k=='double':
                for m in(-6,6): e=d-m; o=max(o,hh*(ramp((e+5)/5) if -5<e<=0 else ramp((5-e)/5) if 0<e<5 else 0))
            if k=='whoops' and abs(d)<14: o=max(o,hh*(.5+.5*math.cos(d/4*math.tau))*min(1,(14-abs(d))/2))
        return o
    x0,z0,x1,z1=[f(v) for f,v in zip((math.floor,math.floor,math.ceil,math.ceil),g.bounds)]; nx,nz=x1-x0+1,z1-z0+1; G=[]
    for zz in range(nz):
        for xx in range(nx):
            p=Point(x0+xx,z0+zz); d=ln.distance(p); v=0
            if d<9:
                s=ln.project(p); v=top(s)*(1 if d<3.4 else ramp(max(0,(6.4-d)/3))) if d<6.4 else 0; A,B,D=[ln.interpolate((s+e)%tot) for e in(-5,0,5)]; t0=math.atan2(B.x-A.x,B.y-A.y); t1=math.atan2(D.x-B.x,D.y-B.y); k=math.atan2(math.sin(t1-t0),math.cos(t1-t0))/5
                side=(p.x-B.x)*math.cos(t1)-(p.y-B.y)*math.sin(t1); outw=-side*(1 if k>0 else -1)
                if abs(k)>.045 and outw>1: v=max(v,min(1,abs(k)/.1)*1.15*ramp(min(1,(outw-1)/3))*(1 if outw<5 else ramp(max(0,(8-outw)/3))))
            G.append(round(v*100))
    I.append(['g',x0,z0,nx,nz,[G[0]]+[q-p for p,q in zip(G,G[1:])]]); pts=L+[L[0]]
    ground(20,g.buffer(-1,join_style=2)); cur=[pts[0]]
    for p,q in zip(pts,pts[1:]):
        cur.append(q)
        if tile(*p)!=tile(*q) or q is pts[-1]: i,j=tile(*cur[0]); T[i,j].append(['r',8,-1,66,12,dl(cur,i,j)]); cur=[p,q]
    R=lambda u,v:off(X,Z,a,(u-.5)*w,(v-.5)*h); hd=lambda s:(lambda p,q:math.atan2(q.x-p.x,q.y-p.y))(ln.interpolate(s%tot),ln.interpolate((s+1)%tot))
    s0=s_at(.24,.07); p=ln.interpolate(s0); put('arch',p.x,p.y,hd(s0)); s1=s_at(.13,.075); p=ln.interpolate(s1); put('gate',p.x,p.y,hd(s1))
    s=0
    while s<tot: # tyres mark the inside of the bends, straw bales the outside, flags the jumps
        A,B,D=[ln.interpolate((s+e)%tot) for e in(-5,0,5)]; t0,t1=math.atan2(B.x-A.x,B.y-A.y),math.atan2(D.x-B.x,D.y-B.y); k=math.atan2(math.sin(t1-t0),math.cos(t1-t0))/5; yaw=(t0+t1)/2; m=-1 if k>0 else 1
        if abs(k)>.05:
            for o,q in((-4.4,'tyres'),(8.6,'bale')):
                x2,z2=B.x-math.cos(yaw)*m*-o*1,B.y+math.sin(yaw)*m*-o*1
                if ln.distance(Point(x2,z2))>4: put(q,x2,z2,yaw)
        s+=2.6 if abs(k)>.05 else 4
    for k,c,hh in J:
        p=ln.interpolate(c-7); y=hd(c)
        for e in(-4.6,4.6): put('flag',p.x+math.cos(y)*e,p.y-math.sin(y)*e,y)
    # pits in the middle of the lower loop
    px,pz=R(.62,.21); put('tent',*R(.55,.21),a); put('tent',*R(.62,.21),a); stash(*R(.72,.2),'spares','Search the pit crate','chest',a); stash(*R(.74,.22),'fluids','Search the fuel and oil','drums',a+.4); put('mx',*R(.68,.23),a+.7); put('mx',*R(.49,.2),a+2.2); stash(*R(.45,.215),'tyre','Search the tyre pile','tyres',a); stash(*R(.58,.22),'drink','Search the cool box','cooler',a); put('stand',*R(.55,.475),a+math.pi); put('flood',*R(.5,.215),a); put('flood',*R(.62,.77),a); put('mx',*R(.5,.78),a+1.2); stash(*R(.72,.77),'tools','Search the toolbox','chest',a); scatter('cone',X,Z,40,6)
    fence(2,[R(-.01,-.02),R(1.01,-.02),R(1.01,1.02),R(-.01,1.02),R(-.01,.3)]); return X,Z,R(-.03,.12)
def pitch(n,x,z):
    big=[a for t,a in AR if t==5 and a.distance(Point(x,z))<20 and a.area>2500]
    if big:
        g=big[0].minimum_rotated_rectangle; c=list(g.exterior.coords); l0,l1=math.dist(c[0],c[1]),math.dist(c[1],c[2]); e=(c[1][0]-c[0][0],c[1][1]-c[0][1]) if l0<l1 else (c[2][0]-c[1][0],c[2][1]-c[1][1]); a=math.atan2(-e[1],e[0]); X,Z=g.centroid.x,g.centroid.y; w,h=min(l0,l1)-5,max(l0,l1)-6; m=rect(X,Z,w,h,a); lines(m); used.append(big[0]); u=1
        for s in(-1,1): put('goal',*off(X,Z,a,0,s*(h/2+.4)),a+(math.pi if s>0 else 0))
        for i in(-1,1):
            for j in(-1,1):
                p=off(X,Z,a,i*(w/2+3),j*(h/2-14)); put('corner',*off(X,Z,a,i*w/2,j*h/2),a)
                if not any(BL[q][0].distance(Point(p))<.8 for q in BT.query(Point(p).buffer(1))): put('flood',*p,math.atan2(X-p[0],Z-p[1]))
        for i in(-1,1):
            for d in(6,8,10,12):
                P=[rect(*off(X,Z,a,i*(w/2+d),j),4.6,12,a) for j in(-13,0,13)]; O=[p for p in P if not any(BL[q][0].distance(p)<.7 for q in BT.query(p.buffer(1))) and not any(RB[q].intersects(p) for q in RT.query(p))]
                if len(O)>1:
                    for p in O: put('stand',p.centroid.x,p.centroid.y,a+(-math.pi/2 if i>0 else math.pi/2)); used.append(p)
                    break
        for j in(-8,8): put('dug',*off(X,Z,a,-w/2-2.2,j),a+math.pi/2)
        stash(*off(X,Z,a,-w/2-2.2,3),'sports','Search the kit bags','bags',a); stash(*off(X,Z,a,-w/2-2,-3),'drink','Search the water crates','cooler',a); return X,Z,None
    for w,h in((22,42),(18,34),(15,28)):
        P=plot(x,z,w+3,h+3,220,5,1.4,.6,1)
        if P: break
    else: return print('  no room for a pitch')
    X,Z,a,g=P; used.append(g); print('  pitch',w,h,'at',round(X),round(Z)); ground(5,rect(X,Z,w+2.4,h+2.4,a)); lines(rect(X,Z,w,h,a)); W,Q=w/2+1.2,h/2+1.2; o=lambda u,v:off(X,Z,a,u,v); fence(5,[o(-W,-2),o(-W,-Q),o(W,-Q),o(W,Q),o(-W,Q),o(-W,0)])
    for s in(-1,1): put('goal2',*o(0,s*(h/2+.3)),a+(math.pi if s>0 else 0))
    for i,j in((-1,-1),(1,1),(-1,1),(1,-1)): put('flood',*o(i*(W-.3),j*(h/2-4)),math.atan2(-i*math.cos(a),i*math.sin(a)))
    stash(*o(-W+1,1.6),'sports','Search the lost property box','chest',a); return X,Z,o(-W-1.5,-1)
def horse(n,x,z):
    for w,h in((26,50),(22,42),(18,34)):
        P=plot(x,z,w+9,h+2,240,6,1.6,.5,0)
        if P: break
    else: return print('  no room for an arena')
    X,Z,a,g=P; used.append(g); o=lambda u,v:off(X,Z,a,u-4.5,v); print('  arena',w,h,'at',round(X),round(Z),'rise',round(slope(g),1)); ground(21,rect(*o(0,0),w,h,a)); W,Q=w/2,h/2; fence(3,[o(W,-1.6),o(W,-Q),o(-W,-Q),o(-W,Q),o(W,Q),o(W,1.6)])
    for u,v,y in((-W*.4,-Q*.5,.2),(W*.4,-Q*.15,-.4),(-W*.35,Q*.25,1.2),(W*.3,Q*.6,.1),(0,-Q*.78,1.5)): put('hjump',*o(u,v),a+y)
    house(7,3.1,rect(*o(W+5,-Q*.42),4.6,h*.42,a)); put('trough',*o(W+1.6,3.6),a+math.pi/2); stash(*o(W+3.4,Q*.42),'tack','Search the tack room chest','chest',a+math.pi/2)
    for k in range(7): put('bale',*o(W+3+(k%3)*1.5,Q*.62+(k//3)*1.2),a)
    stash(*o(W+5.4,Q*.42),'soil','Search the feed sacks','sacks',a); return X,Z,o(W+2.4,0)
def beach(n,x,z):
    p=Point(x,z); c=sorted((s.distance(p),q) for q,s in enumerate(SAND) if s.area>300); c=[SAND[q] for d,q in c if d<150][:1]; hue=rnd.randrange(5); n0=0
    if c:
        s=shapely.union_all([q for q in SAND if q.distance(c[0])<3]); q=shapely.ops.nearest_points(s,p)[0]; X,Z=q.x,q.y; sh=SEA.boundary; m=sh.interpolate(sh.project(Point(X,Z))); dd=SEA.distance(Point(X,Z))
        if dd>24: X,Z=m.x+(X-m.x)*17/dd,m.y+(Z-m.y)*17/dd # a name inland still belongs to the strip by the water
        m2=sh.interpolate(sh.project(Point(X,Z))+14); a=math.atan2(-(m2.y-m.y),m2.x-m.x); yaw=math.atan2(m.x-X,m.y-Z); inn=s.buffer(-1.4); cand=[]
        for i in range(-16,17):
            for j in range(-14,15):
                P=off(m.x,m.y,a,i*4.2,j*4.6); g=Point(P).buffer(1.9); d=SEA.distance(Point(P))
                if 7<d<26 and math.dist(P,(X,Z))<62 and inn.contains(g) and rnd.random()<.86: cand.append((math.dist(P,(X,Z)),P,g))
        for d,P,g in sorted(cand,key=lambda q:q[0])[:26]:
            if free(g,.8,1): put(f'umb{hue}',*P,yaw+(rnd.random()-.5)*.3); used.append(g); n0+=1
        for r in(14,22,30,40):
            hit=0
            for k in range(24):
                P=(X+math.sin(k/24*math.tau)*r,Z+math.cos(k/24*math.tau)*r); g=Point(P).buffer(2.6)
                if s.buffer(6).contains(g) and SEA.distance(g)>9 and free(g,1,1): stash(*P,'beachbar','Search the beach bar',f'kiosk{hue}',math.atan2(X-P[0],Z-P[1])); used.append(g); hit=1; break
            if hit: break
        for r in(10,18,26,34):
            hit=0
            for k in range(24):
                P=(X+math.sin(k/24*math.tau)*r,Z+math.cos(k/24*math.tau)*r); g=Point(P).buffer(1.4)
                if inn.contains(g) and 5<SEA.distance(g)<16 and free(g,.6,1): stash(*P,'rescue','Search the lifeguard tower','tower',math.atan2(m.x-P[0],m.y-P[1])); used.append(g); hit=1; break
            if hit: break
        if n0>12:
            g=plot(X,Z,9,17,60,4,1,.2,1)
            if g and s.contains(g[3]): put('net',g[0],g[1],g[2]); used.append(g[3])
        scatter('boat',X,Z,50,2,1.6,on=inn); scatter('ring',X,Z,40,4,.5,on=inn)
    else: # a rocky shore: timber decks with a parasol each, as close to the water as the ground allows
        sh=SEA.boundary; m=sh.interpolate(sh.project(p)); X,Z=x,z; d0=p.distance(m); s0=sh.project(p)
        if d0>160: return None
        for e in range(-90,91,6):
            q=sh.interpolate(s0+e); r=sh.interpolate(s0+e+2); a=math.atan2(-(r.y-q.y),r.x-q.x)
            for d in(4,7,10,14):
                hit=0
                for sg in(1,-1):
                    P=off(q.x,q.y,a,0,sg*d); g=Point(P).buffer(2.5)
                    if SEA.distance(g)>.6 and SEA.distance(g)<9 and free(g,.8,1): put(f'deck{hue}',*P,math.atan2(q.x-P[0],q.y-P[1])); used.append(g); n0+=1; hit=1; break
                if hit: break
            if n0>13: break
        g=plot(m.x,m.y,5,5,70,4,1,.3,1)
        if g: stash(g[0],g[1],'beachbar','Search the beach bar',f'kiosk{hue}',math.atan2(m.x-g[0],m.y-g[1])); used.append(g[3]); X,Z=(m.x+g[0]*2)/3,(m.y+g[1]*2)/3
    print('  parasols',n0); return round(X),round(Z),None
def castle(n,x,z):
    P=plot(x,z,27,23,120,4,1.2,.4,1) or plot(x,z,22,18,140,4,1.2,.4,1)
    if not P: return print('  no room for the castle')
    X,Z,a,g=P; c=g.exterior.coords; w=math.dist(c[0],c[1]); h=math.dist(c[1],c[2]); w,h=(27,23) if max(w,h)>24 else (22,18); U,V=w/2-3,h/2-3; o=lambda u,v:off(X,Z,a,u,v); used.append(g); print('  castle',w,h,'at',round(X),round(Z),'rise',round(slope(g),1)); r=road(X,Z); s=1 if not r or (r[1]-X)*math.sin(a)+(r[2]-Z)*math.cos(a)>0 else -1
    used.pop(); ground(6,rect(X,Z,2*U,2*V,a))
    for i in(-1,1):
        for j in(-1,1): q=o(i*U,j*V); house(14,7.6,Polygon([(q[0]+math.sin(k/8*math.tau)*2.9,q[1]+math.cos(k/8*math.tau)*2.9) for k in range(8)]))
    t=1.5; house(14,5.2,rect(*o(0,-s*V),2*U-4.6,t,a)); [house(14,5.2,rect(*o(i*U,0),t,2*V-4.6,a)) for i in(-1,1)]; l=(2*U-4.6-3.6)/2; [house(14,5.2,rect(*o(i*(1.8+l/2),s*V),l,t,a)) for i in(-1,1)]
    put('cannon',*o(-U*.45,s*V*.35),a+(0 if s>0 else math.pi)); put('cannon',*o(U*.45,s*V*.35),a+(0 if s>0 else math.pi)); put('mast',*o(0,0),a); stash(*o(-U*.45,-s*V*.45),'castle','Search the army crates','ammo',a); stash(*o(U*.4,-s*V*.5),'rations','Search the ration boxes','ammo',a+.4); stash(*o(U*.55,-s*V*.2),'field','Search the field kit','ammo',a+1.5); put('sandbag',*o(-2.6,s*(V+2.6)),a); put('sandbag',*o(2.6,s*(V+2.6)),a); used.append(g); return X,Z,o(4.6,s*(V+3.4))
def restyle(x,z,st,h,R=30):
    c=sorted((b[0].distance(Point(x,z)),-b[0].area,q) for q,b in enumerate(BL) if b[0].distance(Point(x,z))<R and b[0].area>70)
    if not c: return None
    b=BL[c[0][2]]; b[1][1]=st; b[1][2]=round(h*10); return b[0]
def mosque(n,x,z):
    if not any(b[1][1]==6 and b[0].distance(Point(x,z))<30 for b in BL): restyle(x,z,6,8.5); print('  now a mosque')
    P=plot(x,z,5,5,60,3,1,.3,1)
    if P: put('fountain||Drink at the fountain',P[0],P[1],P[2]); used.append(P[3])
    return x,z,None
def church(n,x,z):
    g=restyle(x,z,15,9); print('  church',g and round(g.area)); P=plot(x,z,3,3,40,3,.8,.3,1)
    if P: stash(P[0],P[1],'churchbox','Search the parish chest','chest',P[2]); used.append(P[3])
    return x,z,None
def tomb(n,x,z):
    P=plot(x,z,6,6,90,3,.8,.3,1)
    if not P: return print('  no room for the tomb')
    X,Z,a,g=P; house(16,3.0,Polygon([(X+math.sin(k/8*math.tau)*2.5,Z+math.cos(k/8*math.tau)*2.5) for k in range(8)])); used.append(g); print('  tomb at',round(X),round(Z),'moved',round(math.hypot(X-x,Z-z))); return X,Z,None
def park(n,x,z):
    P=plot(x,z,13,13,70,3,1,.3,0) or plot(x,z,9,9,80,3,1,.3,0) or plot(x,z,9,9,80,3,1,.3,1)
    if P:
        X,Z,a,g=P; w=13 if g.area>120 else 9; used.append(g); k=w/13; o=lambda u,v:off(X,Z,a,u*k,v*k); ground(17,rect(X,Z,w,w,a)); put('swing',*o(-3.6,-2.6),a); put('slide',*o(3.4,-2),a+.4); put('seesaw',*o(-2.6,3.4),a+.8); put('gazebo' if w>9 else 'spring',*o(3.2,3.6),a); [put('bench',*o(u,v),a+y) for u,v,y in((-6,1,math.pi/2),(0,6,math.pi))]
        P=plot(X,Z,4,4,40,3,.8,.3,1)
        if P: put('fountain||Drink at the fountain',P[0],P[1],P[2]); used.append(P[3])
        x,z=X,Z
    print('  playground',bool(P)); scatter('bench',x,z,26,3,1); scatter('bin2',x,z,24,2,.5)
    if 'Zambak' in n: print('  lilies',scatter('lily',x,z,34,46,.4,foot=1))
    return x,z,None
def view(n,x,z):
    sh=SEA.boundary; m=sh.interpolate(sh.project(Point(x,z))); P=plot((x+m.x)/2,(z+m.y)/2,12,6,130,4,1,.2,1)
    if not P: return print('  no room for the look-out')
    X,Z,a,g=P; used.append(g); sg=1 if (m.x-X)*math.sin(a)+(m.y-Z)*math.cos(a)>0 else -1; o=lambda u,v:off(X,Z,a,u,v*sg); y=a+(0 if sg>0 else math.pi); ground(6,g); fence(4,[o(-6,0),o(-6,2.8),o(6,2.8),o(6,0)]); [put('bench',*o(u,-.4),y) for u in(-3.6,0,3.6)]; put('scope',*o(-1.8,2.1),y); put('scope',*o(1.8,2.1),y); put('bin2',*o(5.2,-1.6),y); print('  look-out',round(X),round(Z)); return X,Z,None
def site(n,x,z):
    r=road(x,z)
    if r: # a guard's booth and a raised barrier by the street in
        for R in range(0,60,4):
            for k in range(12):
                a=k/12*math.tau; X,Z=r[1]+math.sin(a)*(R*.5+r[3]/2+2),r[2]+math.cos(a)*(R*.5+r[3]/2+2); g=Point(X,Z).buffer(1.5)
                if free(g,.8,1): q=road(X,Z); stash(X,Z,'booth','Search the gatekeeper’s booth','booth',math.atan2(q[1]-X,q[2]-Z)); used.append(g); return x,z,(X,Z)
    return x,z,None
def grave(n,x,z):
    r=road(x,z); q=(r[1],r[2]) if r and r[0]<120 else (x,z); P=plot(*q,4,4,60,3,.8,.3,1)
    if P: put('fountain||Drink at the fountain',P[0],P[1],P[2]); used.append(P[3])
    return x,z,q
F=dict(track=track,stadium=pitch,horse=horse,beach=beach,castle=castle,mosque=mosque,church=church,tomb=tomb,park=park,view=view,house=site,grave=grave,bazaar=lambda n,x,z:(x,z,None))
ORDER=['castle','track','stadium','horse','tomb','church','mosque','park','view','beach','bazaar','grave','house']
W=[r for r in N if isinstance(r[4],str) and r[4][1:] in F]
for r in sorted(W,key=lambda r:ORDER.index(r[4][1:])):
    print(r[4],r[0]); q=F[r[4][1:]](r[0],r[2],r[3])
    if q: r[2],r[3]=round(q[0]),round(q[1]); board(r[0],r[4][1:],r[2],r[3],q[2])
    else: board(r[0],r[4][1:],r[2],r[3])
save('names',N); save('index',I)
for (i,j),L in T.items(): save(f't_{i}_{j}',L)
