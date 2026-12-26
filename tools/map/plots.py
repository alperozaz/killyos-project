# After places.py and water.py: gives every house its plot. python plots.py IN_DIR OUT_DIR
# A block is shared out between its buildings, each plot reaches the pavement in front of it, and is walled, fenced or hedged the way that kind of
# house is here, with a gate on the street. Named villa compounds get villas, guest houses their balconies. Houses that can be entered get a door and a room.
import sys,json,glob,re,math,random,collections,numpy as np,shapely
from shapely import STRtree
from shapely.geometry import Polygon,LineString,MultiPoint,Point,box
from shapely.affinity import translate,rotate
SRC,OUT=sys.argv[1:3]; TS=1024; J=lambda r:json.dumps(r,ensure_ascii=False,separators=(',',':')); T={}; BL=[]; RD=[]; AR=[]; SH=[]; H={}
def undo(a,X=0,Z=0):
    x=z=0; o=[]
    for i in range(0,len(a),2): x+=a[i]; z+=a[i+1]; o.append((x/10+X,z/10+Z))
    return o
def enc(P,X,Z):
    o=[]; a=b=0
    for x,z,*_ in P: x=round((x-X)*10); z=round((z-Z)*10); o+=[x-a,z-b]; a,b=x,z
    return o
SIDE={2:2,3:2,4:2,5:1.4}
for f in glob.glob(f'{SRC}/t_*.json'):
    i,j=map(int,re.findall(r'-?\d+',f.split('/')[-1])); L=T[i,j]=json.load(open(f)); X,Z=i*TS,j*TS; n=0; D=next((r[1] for r in L if r[0]=='d'),None)
    def dens(x,z):
        if not D: return 0
        u,v=max(0,min(15.999,x/64)),max(0,min(15.999,z/64)); a,b=int(u),int(v); p,q=u-a,v-b; g=lambda k:D[k]/9
        return (g(b*17+a)*(1-p)+g(b*17+a+1)*p)*(1-q)+(g(b*17+17+a)*(1-p)+g(b*17+18+a)*p)*q
    for r in L:
        if r[0]=='b':
            p=Polygon(undo(r[3],X,Z)); p=p if p.is_valid else max(shapely.get_parts(p.buffer(0)),key=lambda q:q.area); BL.append(dict(r=r,t=(i,j),n=n,g=p,st=r[1],h=r[2]/10,s=[],name=r[4] if len(r)>4 else '')); n+=1
        if r[0]=='r' and len(r[5])>3:
            q=undo(r[5]); m=len(r[5])>>2<<1; mid=(sum(r[5][0:m+1:2])/10,sum(r[5][1:m+2:2])/10); RD.append((LineString([(x+X,z+Z) for x,z in q]),r[3]/10,r[1],SIDE.get(r[1],0) if dens(*mid)>.22 else 0))
        if r[0]=='a' and len(r[2])>5: AR.append((r[1],Polygon(undo(r[2],X,Z)).buffer(0)))
        if r[0]=='h': H[i,j]=np.cumsum(r[1]).reshape(65,65)/10
    by=[b for b in BL if b['t']==(i,j)]
    for r in L:
        if r[0]=='s': by[r[3]]['s'].append(r); SH.append((X+r[4]/10,Z+r[5]/10,math.radians(r[6]),r[7]/10))
def land(x,z):
    i,j=math.floor(x/TS),math.floor(z/TS); h=H.get((i,j))
    if h is None: return 0
    u,v=(x-i*TS)/16,(z-j*TS)/16; a,b=min(63,int(u)),min(63,int(v)); p,q=u-a,v-b
    return (h[b,a]*(1-p)+h[b,a+1]*p)*(1-q)+(h[b+1,a]*(1-p)+h[b+1,a+1]*p)*q
# compounds of detached villas, by the name on the map: centre and how far they reach
SITES={r[0]:(r[2],r[3]) for r in json.load(open(f'{SRC}/names.json')) if r[4]=='@house'}; REACH={'Kilyos Tepe':210,'Sinemköy Sitesi':230,'Bizim Tepe Sitesi':210,'Alarko 4 Mevsim Sitesi':230,'Marenegro Sitesi':170,'Arıköy Sitesi':330,'Ramkent Sitesi':230,'Dalia Tiny Town':60}
ALL=STRtree([b['g'] for b in BL]); RT=STRtree([r[0] for r in RD]); H1=lambda n:(math.sin(n*127.1)*43758.5453)%1; seed=lambda b:round(b['g'].centroid.x,1)*.37+round(b['g'].centroid.y,1)*.73
# ---------- what kind of house it is ----------
VOW=collections.Counter()
for q,b in enumerate(BL):
    c=b['g'].centroid; a=b['g'].area; site=next((n for n,(x,z) in SITES.items() if math.hypot(c.x-x,c.y-z)<REACH.get(n,0)),None); b['c']=c; near=[m for m in ALL.query(b['g'].buffer(4)) if m!=q and BL[m]['g'].distance(b['g'])<4 and BL[m]['st']!=7]; lone=not near
    nr=min((RD[m][0].distance(c)-RD[m][1]/2 for m in RT.query(c.buffer(60))),default=60); hotel=any(r[1]=='hotel' for r in b['s']); b['kind']=None; s=seed(b)
    if b['st'] in(6,10,14,8,15,16,11,5): continue
    if b['st']==9: b['kind']='school' if any(r[1]=='school' for r in b['s']) or a>380 else 'civic'; continue
    if b['st']==7 or a<34: continue
    if hotel: b['kind']='hotel'; b['r'][1]=22; b['r'][2]=max(b['r'][2],95 if a<260 else 125)
    elif site=='Dalia Tiny Town': b['kind']='village'
    elif site and a<520 and not b['s']: b['kind']='villa'; b['r'][1]=21 if H1(s+2)<.34 else 20; b['r'][2]=95 if a<150 and H1(s)<.5 else 65 if a<330 else 95
    elif lone and not b['s'] and 78<a<330 and c.x<-1350 and c.y>300 and H1(s+5)<.6: b['kind']='villa'; b['r'][1]=21 if H1(s+2)<.4 else 20; b['r'][2]=65 if H1(s)<.6 else 95
    elif b['st'] in(1,2) or b['st']==12 and a<200: b['kind']='village'
    else: b['kind']='flats'
    VOW[b['kind']]+=1
# ---------- sharing out the ground ----------
pts=[]; own=[]
for q,b in enumerate(BL):
    if b['st']==10: continue
    e=b['g'].exterior; n=max(4,int(e.length/1.6))
    for k in range(n): p=e.interpolate((k+.5)/n,normalized=True); c=b['c']; l=math.hypot(p.x-c.x,p.y-c.y) or 1; pts.append((p.x-(p.x-c.x)/l*.05+k*1e-5,p.y-(p.y-c.y)/l*.05+q*1e-6)); own.append(q)
V=shapely.get_parts(shapely.voronoi_polygons(MultiPoint(pts))); PT=STRtree([Point(p) for p in pts]); cell=collections.defaultdict(list)
for k,m in zip(*PT.query(V,predicate='contains')): cell[own[m]].append(V[k])
LOT=box(-9.9,-7.9,11.1,15.7); WET=[g for t,g in AR if t in(8,9,10,3,4,5,16,19,21)]; WT=STRtree(WET); MARG={'village':6.5,'villa':10,'flats':4.2,'hotel':6,'school':17,'civic':6}
index=json.load(open(f'{SRC}/index.json')); runs=[LineString([(p[k]/10,p[k+1]/10) for k in range(0,len(p),6)]).buffer(3.4) for r in index if r[0]=='w' for p in[r[1]] if len(p)>=12]; RU=STRtree(runs) if runs else None
fronts=[Polygon([(x+math.cos(a)*u+math.sin(a)*v,z-math.sin(a)*u+math.cos(a)*v) for u,v in((-w/2-.5,-.2),(w/2+.5,-.2),(w/2+.5,3.4),(-w/2-.5,3.4))]) for x,z,a,w in SH]; FT=STRtree(fronts)
puts=[Point(X*TS+r[2]/10,Z*TS+r[3]/10).buffer(1.6) for (X,Z),L in T.items() for r in L if r[0]=='p' and r[1] in('bus','fuel','put','lights','sign','board','market','bazaar','fountain','block')]; UT=STRtree(puts)
big=lambda g:max((p for p in shapely.get_parts(g) if p.geom_type=='Polygon'),key=lambda p:p.area,default=None)
def roads(g,R,extra): # every street and path near g, as wide as asphalt and pavement together
    return shapely.union_all([RD[m][0].buffer(RD[m][1]/2+(RD[m][3] or (.9 if RD[m][2]<8 else .3))+extra,cap_style='flat' if RD[m][2]>7 else 'round') for m in RT.query(g.buffer(R)) if RD[m][2]<11])
def outside(b,mx,mz,dx,dz): # the way out of a wall
    ox,oz=dz,-dx
    return (-ox,-oz) if b['g'].contains(Point(mx+ox*.3,mz+oz*.3)) else (ox,oz)
def street(p): m=RT.query_nearest(p,all_matches=False)[0]; return m,RD[m][0].distance(p)-RD[m][1]/2
def home(b): # the wall with the door in it, and the largest room behind that wall
    best=None; co=list(b['g'].exterior.coords)
    for (ax,az),(bx,bz) in zip(co,co[1:]):
        l=math.hypot(bx-ax,bz-az)
        if l<4.4: continue
        dx,dz=(bx-ax)/l,(bz-az)/l; mx,mz=(ax+bx)/2,(az+bz)/2; ox,oz=outside(b,mx,mz,dx,dz)
        if any(BL[m] is not b and BL[m]['st']!=10 and BL[m]['g'].distance(Point(mx+ox*e,mz+oz*e))<.9 for e in(1.1,2.2) for m in ALL.query(Point(mx+ox*e,mz+oz*e).buffer(1.2))): continue
        w=min(l-.3,10.4); d=0
        for D in(9.4,8.6,7.8,7,6.2,5.4,4.6):
            for sh in(0,.5,-.5,1.2,-1.2):
                if abs(sh)>(l-w)/2+.01 and sh: continue
                R=Polygon([(mx+dx*(a+sh)-ox*e,mz+dz*(a+sh)-oz*e) for a,e in((-w/2+.1,.12),(w/2-.1,.12),(w/2-.1,D),(-w/2+.1,D))])
                if b['g'].buffer(.12).contains(R): d=D; break
            if d: break
        if not d:
            for W in(8,6.6,5.4,4.6):
                if W>=w: continue
                for D in(8.6,7,5.4,4.6):
                    for t in np.arange(-(l-W)/2+.15,(l-W)/2,.6):
                        R=Polygon([(mx+dx*(a+t)-ox*e,mz+dz*(a+t)-oz*e) for a,e in((-W/2+.1,.12),(W/2-.1,.12),(W/2-.1,D),(-W/2+.1,D))])
                        if b['g'].buffer(.12).contains(R): d=D; sh=float(t); break
                    if d: break
                if d: w=W; break
        if not d or w*d<20: continue
        _,sd=street(Point(mx+ox*2,mz+oz*2)); s=min(w*d,80)*.12-max(0,sd)*.55
        if best is None or s>best[0]: best=(s,mx+dx*sh,mz+dz*sh,ox,oz,w,d)
    return best
stat=collections.Counter(); out=collections.defaultdict(list); walls=[]; order=sorted((q for q,b in enumerate(BL) if b['kind']),key=lambda q:(BL[q]['kind']!='villa',q)); fence=0; laid=[]; P0={}
for q in order:
    b=BL[q]; g=b['g']; k=b['kind']; s=seed(b); M=MARG[k]; _,sd=street(g.centroid); sd=min((RD[m][0].distance(g)-RD[m][1]/2-RD[m][3] for m in RT.query(g.buffer(24)) if RD[m][2]<8),default=99)
    if g.distance(LOT)<1 : b['door']=None; continue
    M=max(M,min(sd+.6,M+5)) if sd<M+5 else M; C=shapely.union_all(cell[q]) if cell[q] else g; R=C.intersection(g.buffer(M,join_style='mitre',mitre_limit=1.6))
    N=[roads(g,M+14,-.12),LOT.buffer(1.2)]+[WET[m] for m in WT.query(R)]+[BL[m]['g'].buffer(.04) for m in ALL.query(R) if m!=q]+([runs[m] for m in RU.query(R)] if RU else [])
    R=big(shapely.union_all([R,g]).difference(shapely.union_all(N)).buffer(-.45,join_style='mitre').buffer(.45,join_style='mitre',mitre_limit=2))
    if R is None or R.area<g.area*.9+8: stat['no plot']+=1; R=None
    else: R=Polygon(R.exterior).simplify(.25)
    hm=None
    if k in('village','villa','flats') and not b['s']: hm=home(b)
    b['hm']=hm; P0[q]=R
    if hm: door=(hm[1]+hm[3]*.3,hm[2]+hm[4]*.3)
    elif b['s']: r=b['s'][0]; X,Z=b['t'][0]*TS,b['t'][1]*TS; door=(X+r[4]/10,Z+r[5]/10)
    else: m,_=street(b['c']); p=RD[m][0].interpolate(RD[m][0].project(b['c'])); e=g.exterior; p=e.interpolate(e.project(p)); door=(p.x,p.y)
    b['door']=door
    if R is None: continue
    ring=LineString(R.exterior.coords); RB=roads(R,8,.55); st=ring.intersection(RB); D=Point(door); gate=None
    if st.length>1.2: gate=min((ln.interpolate(ln.project(D)) for ln in shapely.get_parts(st) if ln.length>.8),key=lambda p:p.distance(D),default=None)
    if gate is None: gate=ring.interpolate(ring.project(D))
    # a corner is no place for a gate
    w={'village':1.9,'villa':3.6,'flats':3.4,'hotel':5,'school':5.5,'civic':4.5}[k]; hole=gate.buffer(w/2); kind={'village':1,'villa':2,'flats':0,'hotel':0,'school':3,'civic':0}[k]; X,Z=b['t'][0]*TS,b['t'][1]*TS
    out[b['t']].append(['v',kind,enc(list(R.exterior.coords)[:-1],X,Z),round((gate.x-X)*10),round((gate.y-Z)*10),round((door[0]-X)*10),round((door[1]-Z)*10),round(w*10)]); stat[k]+=1
    dice=H1(s+7); front,back={'village':((6,6,8,2,None)[int(dice*5)],(8,2,2,8,None)[int(H1(s+8)*5)]),'villa':((6,7,6)[int(dice*3)],(7,7,8)[int(H1(s+8)*3)]),'flats':((None,None,6)[int(dice*3)],(None,8,8,None)[int(H1(s+8)*4)]),'hotel':(None,8),'school':(6,6),'civic':(None,8)}[k]
    no=[hole,g.buffer(.5),roads(R,8,-.3)]+[fronts[m] for m in FT.query(R.buffer(2))]+[puts[m] for m in UT.query(R.buffer(2))]+[BL[m]['g'].buffer(.3) for m in ALL.query(R.buffer(1)) if m!=q]+[laid[m] for m in range(max(0,len(laid)-400),len(laid)) if laid[m].distance(R)<1]
    cut=shapely.union_all(no)
    for t,ln in((front,st),(back,ring.difference(RB))):
        if t is None: continue
        for p in shapely.get_parts(shapely.line_merge(ln.difference(cut)) if ln.geom_type!='LineString' else ln.difference(cut)):
            if p.geom_type!='LineString' or p.length<1.3: continue
            c=p.interpolate(.5,normalized=True); ti,tj=math.floor(c.x/TS),math.floor(c.y/TS)
            if (ti,tj) not in T: continue
            out[ti,tj].append(['w',t,enc(p.simplify(.1).coords,ti*TS,tj*TS)]); laid.append(p.buffer(.8)); fence+=p.length
    # a pool where a villa has the room, lying level with its house
    if k=='villa' and H1(s+13)<.42 and R.area>g.area+90:
        free=R.buffer(-1.5).difference(g.buffer(1.6)).difference(LineString([gate,D]).buffer(2.6))
        for part in sorted((p for p in shapely.get_parts(free) if p.geom_type=='Polygon' and p.area>30),key=lambda p:-p.area)[:2]:
            hit=0; c=part.representative_point(); m=max(zip(g.exterior.coords,g.exterior.coords[1:]),key=lambda e:math.hypot(e[1][0]-e[0][0],e[1][1]-e[0][1])); a=math.degrees(math.atan2(m[1][1]-m[0][1],m[1][0]-m[0][0]))
            for px,pz in[(c.x,c.y)]+[(part.bounds[0]+(part.bounds[2]-part.bounds[0])*u/6,part.bounds[1]+(part.bounds[3]-part.bounds[1])*v/6) for u in range(1,6) for v in range(1,6)]:
                for W,D2 in((8,4),(6.5,3.4)):
                    for t in(0,90):
                        r=rotate(box(px-W/2,pz-D2/2,px+W/2,pz+D2/2),a+t)
                        if part.contains(r) and max(land(*p) for p in r.exterior.coords)-min(land(*p) for p in r.exterior.coords)<.9: hit=r; break
                    if hit: break
                if hit: break
            if hit: i,j=math.floor(px/TS),math.floor(pz/TS); out[i,j].append(['a',10,enc(list(hit.exterior.coords)[:-1],i*TS,j*TS)]); stat['pools']+=1; break
    # a fruit tree or two in the garden
    if k in('village','villa'):
        free=R.buffer(-1.4).difference(g.buffer(2.4)).difference(LineString([gate,D]).buffer(1.6)); rnd=random.Random(round(s*10))
        if free.area>14:
            x0,z0,x1,z1=free.bounds; n=0
            for _ in range(14):
                p=Point(rnd.uniform(x0,x1),rnd.uniform(z0,z1))
                if free.contains(p) and not any(shapely.box(p.x-3,p.y-3,p.x+3,p.y+3).contains(Point(o)) for o in b.get('tr',[])):
                    b.setdefault('tr',[]).append((p.x,p.y)); i,j=math.floor(p.x/TS),math.floor(p.y/TS); out[i,j].append(['p','fruit',round((p.x-i*TS)*10),round((p.y-j*TS)*10)]); n+=1
                    if n>=(3 if free.area>70 else 1): break
# ---------- houses one can go into ----------
for b in BL:
    hm=b.get('hm')
    if not hm: continue
    if b['kind']=='flats' and H1(seed(b)+3)>.6: continue
    _,x,z,ox,oz,w,d=hm; X,Z=b['t'][0]*TS,b['t'][1]*TS; out[b['t']].append(['s','home',{'villa':'Villa','flats':'Flat','village':'House'}[b['kind']],b['n'],round((x-X)*10),round((z-Z)*10),round(math.degrees(math.atan2(ox,oz))),round(w*10),round(d*10),0]); stat['homes '+b['kind']]+=1
for (i,j),L in T.items(): open(f'{OUT}/t_{i}_{j}.json','w').write('[\n'+',\n'.join(map(J,L+out[i,j]))+'\n]\n')
print(dict(VOW)); print(dict(stat),'walls %.1f km'%(fence/1000))
