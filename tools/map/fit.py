# Between bake.py and clip.py: broadens the streets and takes the buildings off them.
# python fit.py BAKED_DIR OUT_DIR E,N E,N ...      the corners of the area, metres east and north of the garage
# Real lanes here are 3 to 5 m wide and the outlines come from aerial photos, so many houses end up on the asphalt. Every street gets room for
# a parked car on each side and one passing between; houses in the way are pushed back behind the pavement, and only trimmed where they cannot move.
import json,sys,os,math,re,shutil,collections,numpy as np,shapely
from shapely import STRtree
from shapely.geometry import Polygon,LineString,Point,box
from shapely.affinity import translate
from shapely.ops import nearest_points
SRC,OUT=sys.argv[1:3]; CORNERS=[tuple(map(float,v.split(','))) for v in sys.argv[3:]]; TS=1024; J=lambda r:json.dumps(r,ensure_ascii=False,separators=(',',':')); rd=lambda n:json.load(open(f'{SRC}/{n}.json')); os.makedirs(OUT,exist_ok=True)
def undo(a,X,Z):
    x=z=0; o=[]
    for i in range(0,len(a),2): x+=a[i]; z+=a[i+1]; o.append((x/10+X,z/10+Z))
    return o
def enc(P,X,Z):
    o=[]; a=b=0
    for x,z,*_ in P: x=round((x-X)*10); z=round((z-Z)*10); o+=[x-a,z-b]; a,b=x,z
    return o
A=next(r for r in rd('index') if r[0]=='map')[3]; n=(math.sin(A),math.cos(A)); e=(-n[1],n[0]); at=lambda E,N:(e[0]*E+n[0]*N,e[1]*E+n[1]*N)
AREA=Polygon([at(e,n) for e,n in CORNERS]).buffer(330); b=AREA.bounds; TL=[(i,j) for i in range(int(b[0]//TS),int(b[2]//TS)+1) for j in range(int(b[1]//TS),int(b[3]//TS)+1) if os.path.exists(f'{SRC}/t_{i}_{j}.json') and AREA.intersects(box(i*TS,j*TS,i*TS+TS,j*TS+TS))]
LOT=box(-9.4,-7.4,10.6,15.2)
# asphalt width by class, one way or not, named or not
def width(k,w,one,name):
    if w==5 and k<5 and one: return 6
    if k==2: return w if one else 11
    if k==3: return 8.6 if one else 10.6
    if k==4: return 8.2 if one else 9.4
    if k==5: return 7.8
    if k==6: return 7
    if k==7: return 7.4 if name else 4.6 if w<3.8 else 6
    return 3.8 if k==8 else w
SIDE={2:2,3:2,4:2,5:1.4,6:.7,7:.5}; GAP=.35
T={}; RD=[]; BL=[]; edge=[]
for i,j in TL:
    L=T[i,j]=rd(f't_{i}_{j}'); X,Z=i*TS,j*TS; nm=[]; nb=0
    for r in L:
        if r[0]=='n': nm=r[1]
        if r[0]=='r' and r[1]<11:
            name=nm[r[2]] if r[2]>=0 else ''; w=width(r[1],r[3]/10,r[4]&1,name); r[3]=round(w*10); RD.append(dict(r=r,t=(i,j),g=LineString(undo(r[5],X,Z)),k=r[1],w=w,n=name))
        if r[0]=='b': p=Polygon(undo(r[3],X,Z)); p=p if p.is_valid else max(shapely.get_parts(p.buffer(0)),key=lambda q:q.area); BL.append(dict(r=r,t=(i,j),i=nb,g0=p,g=p,o=[0.,0.],st=r[1],s=[],cut=0)); nb+=1
    by=[b for b in BL if b['t']==(i,j)]
    for r in L:
        if r[0]=='s': by[r[3]]['s'].append(r)
        if r[0]=='p' and r[1]=='minaret':
            q=min((b for b in by if b['st']==6),key=lambda b:b['g'].distance(Point(X+r[2]/10,Z+r[3]/10)),default=None)
            if q and q['g'].distance(Point(X+r[2]/10,Z+r[3]/10))<25: q.setdefault('m',[]).append(r)
# a drive or a footpath that runs into a house stops at its wall
RT=STRtree([r['g'] for r in RD]); BT=STRtree([b['g'] for b in BL]); cutn=0
for q,r in enumerate(RD):
    if r['k']<6 or r['n'] or r['k']==10: continue
    X,Z=r['t'][0]*TS,r['t'][1]*TS; pad=box(X-13.7,Z-13.7,X+TS+13.7,Z+TS+13.7); co=r['g'].coords; loose=[]
    for p in(co[0],co[-1]): P=Point(p); loose.append(pad.contains(P) and not any(RD[m]['g'].distance(P)<.6 for m in RT.query(P.buffer(1)) if m!=q and not(RD[m]['t']!=r['t'] and RD[m]['k']==r['k'])))
    if not any(loose): continue
    hit=[BL[m]['g'].buffer(r['w']/2+.4) for m in BT.query(r['g'].buffer(6)) if BL[m]['g'].distance(r['g'])<r['w']/2+.3 and BL[m]['st']!=10]
    if not hit: continue
    parts=[p for p in shapely.get_parts(r['g'].difference(shapely.union_all(hit))) if p.length>4]
    if len(parts)==1 and all(l or parts[0].distance(Point(c))<.5 for l,c in zip(loose,(co[0],co[-1]))): r['g']=parts[0]; cutn+=1
    elif not parts and r['k']>6 and all(loose[:1]) and r['g'].length<40: r['g']=None; cutn+=1
RD=[r for r in RD if r['g'] is not None]; dead={id(r['r']) for L in T.values() for r in []}
live={id(r['r']):r for r in RD}
for (i,j),L in T.items():
    L[:]=[r for r in L if r[0]!='r' or r[1]>10 or id(r) in live]
    for r in L:
        if id(r) in live: r[5]=enc(live[id(r)]['g'].coords,i*TS,j*TS)
# ---------- push the houses back ----------
ST=[r for r in RD if r['k']<=7]; RT=STRtree([r['g'] for r in ST]); REACH=[r['w']/2+SIDE.get(r['k'],1)+GAP for r in ST]; RC=[r['w']/2+GAP+.45 for r in ST]
for b in BL: b['rs']=[] if b['st']==10 or not AREA.intersects(b['g']) else [int(m) for m in RT.query(b['g'].buffer(17)) if ST[m]['g'].distance(b['g'])<17]
PAIR=[]; q=BT.query([b['g0'].buffer(9) for b in BL],predicate='intersects')
for a,c in zip(*q):
    if a<c and BL[a]['st']!=10 and BL[c]['st']!=10: PAIR.append((int(a),int(c),BL[a]['g0'].intersection(BL[c]['g0']).area))
was=sum(1 for b in BL if any(ST[m]['g'].distance(b['g'])<ST[m]['w']/2 for m in b['rs'])); CAP=7.5
def move(b,dx,dz):
    o=b['o']; o[0]+=dx; o[1]+=dz; l=math.hypot(*o)
    if l>CAP: o[0]*=CAP/l; o[1]*=CAP/l
    b['g']=translate(b['g0'],*o); b['mv']=1
def push(b,g,c):
    P=b['g']; d=P.distance(g)
    if d>=c-.02: return 0
    if d>.05: p,q=nearest_points(P,g); ux,uz=(p.x-q.x)/d,(p.y-q.y)/d; s=c-d
    else:
        C=P.centroid; q=g.interpolate(g.project(C)); l=math.hypot(C.x-q.x,C.y-q.y)
        if l<.3: t=g.project(C); a,z=g.interpolate(max(0,t-2)),g.interpolate(t+2); m=math.hypot(z.x-a.x,z.y-a.y) or 1; ux,uz=(z.y-a.y)/m,-(z.x-a.x)/m
        else: ux,uz=(C.x-q.x)/l,(C.y-q.y)/l
        s=c-min((x-q.x)*ux+(z-q.y)*uz for x,z in P.exterior.coords)
    move(b,ux*min(s,3)*1.01,uz*min(s,3)*1.01); return 1
for it in range(40):
    m=0
    for b in BL:
        for k in b['rs']: m+=push(b,ST[k]['g'],REACH[k])
        if b['g'].distance(LOT)<1.6: m+=push(b,LOT.exterior,1.7)
    f=0
    for a,c,base in PAIR:
        P,Q=BL[a],BL[c]
        if not('mv' in P or 'mv' in Q) or not P['g'].intersects(Q['g']): continue
        I=P['g'].intersection(Q['g'])
        if I.area<base+.25: continue
        R=I.minimum_rotated_rectangle
        if R.geom_type!='Polygon': continue
        z=list(R.exterior.coords); s1=(z[1][0]-z[0][0],z[1][1]-z[0][1]); s2=(z[2][0]-z[1][0],z[2][1]-z[1][1]); u=s1 if math.hypot(*s1)<math.hypot(*s2) else s2; l=math.hypot(*u) or 1; ca,cc=P['g'].centroid,Q['g'].centroid; sg=1 if (cc.x-ca.x)*u[0]+(cc.y-ca.y)*u[1]>0 else -1; k=min(l,2.5)*.52*sg/l
        fa,fc=(.3,.7) if len(P['rs'])>len(Q['rs']) else (.7,.3) if len(Q['rs'])>len(P['rs']) else (.5,.5); move(P,-u[0]*k*fa*2,-u[1]*k*fa*2); move(Q,u[0]*k*fc*2,u[1]*k*fc*2); f+=1
    if it%8==0 or not m+f: print('pass',it,'off roads',m,'apart',f,flush=True)
    if not m+f: break
# ---------- what could not move far enough is trimmed ----------
def tidy(g):
    g=max((p for p in shapely.get_parts(g) if p.geom_type=='Polygon'),key=lambda p:p.area,default=None)
    if g is None: return None
    g=g.buffer(-1.2,join_style='mitre').buffer(1.2,join_style='mitre',mitre_limit=2.5); g=max((p for p in shapely.get_parts(g) if p.geom_type=='Polygon'),key=lambda p:p.area,default=None)
    if g is None or g.is_empty: return None
    g=Polygon(g.exterior).simplify(.45); return g if g.area>24 and g.geom_type=='Polygon' else None
gone=0
def trim(b,cut):
    global gone
    g=tidy(b['g'].difference(cut)); a=b['g0'].area; b['cut']=1
    if g is None or g.area<a*.34: b['g']=None; gone+=1
    else: b['g']=g
for b in BL:
    N=[ST[k]['g'].buffer(RC[k]) for k in b['rs'] if ST[k]['g'].distance(b['g'])<RC[k]-.05]
    if N: trim(b,shapely.union_all(N))
for a,c,base in PAIR:
    P,Q=BL[a],BL[c]
    if P['g'] is None or Q['g'] is None or not P['g'].intersects(Q['g']) or P['g'].intersection(Q['g']).area<base+1.2: continue
    s,k=(P,Q) if P['g'].area<Q['g'].area else (Q,P); trim(s,k['g'].buffer(.05))
# ---------- shops keep to their house ----------
LB=[b for b in BL if b['g'] is not None]; G=STRtree([b['g'] for b in LB]); lost=[]; seated=0
def walls(g):
    c=list(shapely.geometry.polygon.orient(g).exterior.coords)
    for (ax,az),(bx,bz) in zip(c,c[1:]):
        l=math.hypot(bx-ax,bz-az)
        if l>.5: yield (ax+bx)/2,(az+bz)/2,(bx-ax)/l,(bz-az)/l,l
def seat(b,x,z,w0,d0):
    best=None
    for mx,mz,dx,dz,l in walls(b['g']):
        if l<3.4: continue
        ox,oz=dz,-dx
        if b['g'].contains(Point(mx+ox*.3,mz+oz*.3)): ox,oz=-ox,-oz
        o=Point(mx+ox*2,mz+oz*2)
        if len(G.query(o,predicate='within')): continue
        k=RT.query_nearest(o,all_matches=False)[0]; s=max(0,ST[k]['g'].distance(o)-ST[k]['w']/2)*1.3+math.hypot(mx-x,mz-z)*.6
        if best is None or s<best[0]: best=(s,mx,mz,dx,dz,ox,oz,l)
    if not best: return None
    s,mx,mz,dx,dz,ox,oz,l=best; w=min(w0,l-.4); H=w/2-.12; dd=0
    for d in(d0,d0*.75,d0*.55,4,3,2.4):
        if d<=d0 and b['g'].buffer(.15).contains(Polygon([(mx+dx*a-ox*q,mz+dz*a-oz*q) for a,q in((-H,.12),(H,.12),(H,d),(-H,d))])): dd=d; break
    return mx,mz,math.degrees(math.atan2(ox,oz)),w,dd
for b in BL:
    X,Z=b['t'][0]*TS,b['t'][1]*TS; took=[]
    for r in list(b['s']):
        x,z=X+r[4]/10+b['o'][0],Z+r[5]/10+b['o'][1]
        if b['g'] is not None and not b['cut']: r[4]=round((x-X)*10); r[5]=round((z-Z)*10); continue
        s=seat(b,x,z,r[7]/10,(r[8] or 60)/10) if b['g'] is not None and not took else None
        if s is None: lost.append(r[2]); b['s'].remove(r); r[0]='x'; continue
        took.append(1); seated+=1; r[4]=round((s[0]-X)*10); r[5]=round((s[1]-Z)*10); r[6]=round(s[2]); r[7]=round(s[3]*10); r[8]=round(s[4]*10)
    for r in b.get('m',[]): r[2]+=round(b['o'][0]*10); r[3]+=round(b['o'][1]*10)
# ---------- signs and lamps back on the pavement, garden walls out of the street ----------
for (i,j),L in T.items():
    X,Z=i*TS,j*TS; out=[]; idx={}; new=0; by={id(b['r']):b for b in BL if b['t']==(i,j)}
    for r in L:
        if r[0]=='b':
            b=by[id(r)]
            if b['g'] is None: continue
            idx[b['i']]=new; new+=1; g=b['g']; g=shapely.geometry.polygon.orient(g,1 if b['g0'].exterior.is_ccw else -1)
            if 'mv' in b or b['cut']: r[3]=enc(list(g.exterior.coords)[:-1],X,Z)
        elif r[0]=='x': continue
        elif r[0]=='p' and r[1] in('sign','tree','bench','skip','lamp','lights'):
            x,z=X+r[2]/10,Z+r[3]/10
            for _ in range(6):
                k=[m for m in RT.query(Point(x,z).buffer(7)) if ST[m]['g'].distance(Point(x,z))<ST[m]['w']/2+.75]; 
                if not k: break
                for m in k:
                    g=ST[m]['g']; q=g.interpolate(g.project(Point(x,z))); d=math.hypot(x-q.x,z-q.y); f=ST[m]['w']/2+.8
                    if .02<d<f: x,z=q.x+(x-q.x)/d*f,q.y+(z-q.y)/d*f
            r[2],r[3]=round((x-X)*10),round((z-Z)*10)
        elif r[0]=='w':
            g=LineString(undo(r[2],X,Z)); N=[ST[m]['g'].buffer(REACH[m]-.3) for m in RT.query(g.buffer(8)) if ST[m]['g'].distance(g)<REACH[m]]+[LB[m]['g'].buffer(.1) for m in G.query(g)]
            if N:
                for p in shapely.get_parts(g.difference(shapely.union_all(N))):
                    if p.geom_type=='LineString' and p.length>1.5: out.append(['w',r[1],enc(p.coords,X,Z)])
                continue
        out.append(r)
    for r in out:
        if r[0]=='s': r[3]=idx[r[3]]
    open(f'{OUT}/t_{i}_{j}.json','w').write('[\n'+',\n'.join(map(J,out))+'\n]\n')
for f in('overview','names'): shutil.copy(f'{SRC}/{f}.json',f'{OUT}/{f}.json')
I=rd('index'); keep=set(TL)
for r in I:
    if r[0]=='t': r[1]=[v for i in range(0,len(r[1]),2) if (r[1][i],r[1][i+1]) in keep for v in(r[1][i],r[1][i+1])]
open(f'{OUT}/index.json','w').write('[\n'+',\n'.join(map(J,I))+'\n]\n')
mv=[math.hypot(*b['o']) for b in BL if 'mv' in b and b['g'] is not None]; bad=[b for b in LB if any(ST[k]['g'].distance(b['g'])<ST[k]['w']/2+.3 for k in b['rs'])]; tight=[b for b in LB if any(ST[k]['g'].distance(b['g'])<REACH[k]-.3 for k in b['rs'])]
print('buildings',len(BL),'on a widened road before',was,'after',len(bad),'| moved',len(mv),'median %.1f p95 %.1f m'%(np.median(mv),np.percentile(mv,95)),'| trimmed',sum(b['cut'] for b in LB),'gone',gone,'narrow pavement',len(tight),'| paths cut short',cutn,'| shops reseated',seated,'lost',lost)
