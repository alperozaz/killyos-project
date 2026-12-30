# After stations.py: a small clinic for each of the villages round Kilyos, on open and level ground by the road. None of them is real, the names are made up.
# python clinics.py OUT_DIR      runs once on a finished map; to move a clinic take map/ back from git first
import json,sys,math,shapely
from shapely.geometry import Polygon,LineString,Point
from shapely.strtree import STRtree
OUT=sys.argv[1]; J=lambda r:json.dumps(r,ensure_ascii=False,separators=(',',':')); TS=1024; SIDE={2:2,3:2,4:2,5:1.4}
def undo(a):
    x=z=0; o=[]
    for i in range(0,len(a),2): x+=a[i]; z+=a[i+1]; o.append((x/10,z/10))
    return o
def enc(p):
    o=[]; a=b=0
    for x,z in p: x,z=round(x*10),round(z*10); o+=[x-a,z-b]; a,b=x,z
    return o
# the village, about where its middle is, and how far from there it may stand
S=[('Demirciköy Sağlık Ocağı',(-1800,870),420),('Gümüşdere Sağlık Ocağı',(1200,-4330),420),('Kısırkaya Sağlık Ocağı',(3000,-4260),520),('Uskumruköy Sağlık Ocağı',(-230,-3560),520)]
W,D,HW,HD,FV=22,23,14.4,9.4,11.2          # the plot, the house on it, and how far back it stands
names=json.load(open(f'{OUT}/names.json')); dm=lambda v:round(v*10)
if any('Sağlık Ocağı' in r[0] for r in names): sys.exit('This map has its clinics already.')
def dump(n,L): open(f'{OUT}/{n}.json','w').write('[\n'+',\n'.join(map(J,L))+'\n]\n')
def grid(L):
    a=0; h=[]
    for v in next(r for r in L if r[0]=='h')[1]: a+=v; h.append(a/10)
    return h,round(math.sqrt(len(h)))
for name,(cx,cz),far in S:
    best=None
    for i in range(math.floor((cx-far)/TS),math.floor((cx+far)/TS)+1):
        for j in range(math.floor((cz-far)/TS),math.floor((cz+far)/TS)+1):
            f=f't_{i}_{j}'
            try: L=json.load(open(f'{OUT}/{f}.json'))
            except FileNotFoundError: continue
            X,Z=i*TS,j*TS; H,n=grid(L); at=lambda x,z:H[min(n-1,round(z/TS*(n-1)))*n+min(n-1,round(x/TS*(n-1)))]
            B=[Polygon(undo(r[3])).buffer(1.5) for r in L if r[0]=='b']; R=[(LineString(undo(r[5])),r[3]/10,r[1]) for r in L if r[0]=='r' and len(r[5])>3]
            full=B+[g.buffer(w/2+SIDE.get(k,0)+.2) for g,w,k in R]+[Polygon(undo(r[2])).buffer(1) for r in L if r[0]=='a' and r[1]!=2]+[LineString(undo(r[2])).buffer(.3) for r in L if r[0]=='w' and r[1] not in(7,8)]+[Point(r[2]/10,r[3]/10).buffer(1) for r in L if r[0]=='p' and r[1] not in('fruit','tree','sign')]
            T=STRtree(full); V=[Polygon(undo(r[2])).buffer(0) for r in L if r[0]=='v']; TV=STRtree(V) if V else None; TB=STRtree(B) if B else None
            for road,w,k in R:
                if not 2<=k<=5 or road.length<W+4: continue
                t=W/2+2
                while t<road.length-W/2-2:
                    c=road.interpolate(t); t+=6
                    if math.hypot(c.x+X-cx,c.y+Z-cz)>far: continue
                    a,b=road.interpolate(t-6-W/2),road.interpolate(t-6+W/2); m=math.hypot(b.x-a.x,b.y-a.y)
                    if m<W*.985: continue
                    for sd in(1,-1):
                        ux,uz=(b.x-a.x)/m,(b.y-a.y)/m; nx,nz=-uz*sd,ux*sd; e=w/2+SIDE.get(k,0)+.5+max(0,max((p.x-c.x)*nx+(p.y-c.y)*nz for p in(a,b,c))); P=lambda u,v:(c.x+ux*u+nx*(e+v),c.y+uz*u+nz*(e+v)); q=[P(-W/2,0),P(W/2,0),P(W/2,D),P(-W/2,D)]; plot=Polygon(q); x0,z0,x1,z1=plot.bounds
                        if min(x0,z0)<3 or max(x1,z1)>TS-3 or len(T.query(plot,predicate='intersects')): continue
                        hs=[at(*p) for p in q+[P(0,D/2)]]; steep=max(hs)-min(hs)
                        if steep>2.2: continue
                        yard=sum(V[g].intersection(plot).area for g in TV.query(plot,predicate='intersects')) if TV else 0; near=len(TB.query(plot.buffer(60),predicate='intersects')) if TB else 0
                        score=math.hypot(c.x+X-cx,c.y+Z-cz)/60+steep*2+yard/60-min(near,8)*.5
                        if not best or score<best[0]: best=(score,f,X,Z,(c.x,c.y),(ux,uz),(nx,nz),e,plot,road,k,steep,yard,near)
    if not best: sys.exit(name+': no room for it')
    score,f,X,Z,c,(ux,uz),(nx,nz),e,plot,road,k,steep,yard,near=best; P=lambda u,v:(c[0]+ux*u+nx*(e+v),c[1]+uz*u+nz*(e+v)); face=round(math.degrees(math.atan2(-nx,-nz))); L=json.load(open(f'{OUT}/{f}.json')); keep=[]; gone={}; ring=plot.buffer(1)
    for r in L:
        o=[r]
        if r[0]=='p' and r[1] in('fruit','tree','sign') and ring.contains(Point(r[2]/10,r[3]/10)): o=[]
        if r[0]=='w':
            g=LineString(undo(r[2]))
            if g.intersects(ring): o=[['w',r[1],enc(h.coords)] for h in shapely.get_parts(g.difference(ring)) if h.length>1.5]
        if r[0]=='v':
            g=Polygon(undo(r[2])).buffer(0)
            if g.intersects(plot) and g.intersection(plot).area>.5: h=max(shapely.get_parts(g.difference(plot.buffer(.4))),key=lambda h:h.area,default=None); o=[r[:2]+[enc(h.simplify(.2).exterior.coords[:-1])]+r[3:]] if h and h.area>g.area*.4 else []
        if o!=[r]: gone[r[0]]=gone.get(r[0],0)+1
        keep+=o
    L=keep; n=sum(r[0]=='b' for r in L); L.append(['a',22,enc(plot.exterior.coords[:-1])]); p,r=road.interpolate(road.project(Point(P(-W/2+4.4,-e)))),P(-W/2+4.4,4); L.append(['r',7,-1,46,16,enc([(p.x,p.y),r])])
    L.append(['b',1,69,enc([P(-HW/2,FV),P(HW/2,FV),P(HW/2,FV+HD),P(-HW/2,FV+HD)])]); x,z=P(0,FV); L.append(['s','clinic',name,n,dm(x),dm(z),face,dm(HW-.4),dm(HD-.4),0]); names.append([name,-1,round(x+X),round(z+Z),'clinic'])
    x,z=P(-9.6,14.6); L.append(['p','put',dm(x),dm(z),'bin2',(face+90)%360])
    for a in((-W/2+.4,D-.4,W/2-.4,D-.4),(-W/2+.4,3,-W/2+.4,D-.4),(W/2-.4,3,W/2-.4,D-.4)): L.append(['w',2,enc([P(*a[:2]),P(*a[2:])])])
    dump(f,L); x,z=P(0,FV); print(name,'by a road of kind',k,'faces',face,'door at',round(x+X),round(z+Z),'slope',round(steep,1),'gardens',round(yard),'houses near',near,'cleared',gone)
open(f'{OUT}/names.json','w').write(J(names) if '\n' not in open(f'{OUT}/names.json').read().strip() else '[\n'+',\n'.join(map(J,names))+'\n]\n')
