# After plots.py: three petrol stations on open ground by the road. None of them is real: no map source lists one near Kilyos, so the names are made up.
# python stations.py OUT_DIR      runs once on a finished map; to move a station take map/ back from git first
import json,sys,math,re,shapely
from shapely.geometry import Polygon,LineString,Point
OUT=sys.argv[1]; J=lambda r:json.dumps(r,ensure_ascii=False,separators=(',',':')); TS=1024; SIDE={2:2,3:2,4:2,5:1.4}
def undo(a):
    x=z=0; o=[]
    for i in range(0,len(a),2): x+=a[i]; z+=a[i+1]; o.append((x/10,z/10))
    return o
def enc(p):
    o=[]; a=b=0
    for x,z in p: x,z=round(x*10),round(z*10); o+=[x-a,z-b]; a,b=x,z
    return o
# name, a point on the street, which side of it (1 or -1), width along the street, depth, then what stands on it.
# u runs along the street from the middle of the plot, v away from it. units: [trade, name, from u, to u]; house: [style, height, front v, depth]
S=[
 dict(n='Poyraz Petrol',at=(-869,-42),sd=1,W=34,D=24,pumps='A',pv=8.6,house=(3,4.4,16.4,7.2),units=[('fuel','Poyraz Petrol',-10.5,1.5),('auto','Poyraz Oto Yağ ve Lastik',1.5,9.5)],
      put=[('totem|Poyraz Petrol',-7,1.3,90),('airpost',12.6,16.2,0),('gascage',-12.6,17,0),('tyres',10.6,17.2,0),('tyres',11.6,18.0,0),('drums|drumside|Search the oil drums',14.6,19,-90),('bin2',-11.2,15.6,0)],wall=[(6,-5.5,.7,6.8,.7)]),
 dict(n='Yeşil Vadi Petrol',at=(-1663,886),sd=-1,W=34,D=24,pumps='B',pv=8.6,house=(1,6.9,16.2,7.4),units=[('fuel','Yeşil Vadi Petrol',-8,.4),('cafe','Yeşil Vadi Çay Evi',.4,8)],
      put=[('totem|Yeşil Vadi Petrol',7,1.3,90),('airpost',-13.6,14.8,90),('gascage',-10,16.9,0),('bin2',9.2,15.4,0),('sacks|soil|Search the sacks',-13,19,0)],wall=[(7,-7,.7,5.4,.7),(7,-16.6,23.6,-9,23.6)]),
 dict(n='Kısırkaya Petrol',at=(2973,-4360),sd=1,W=34,D=24,pumps='C',pv=7.6,house=(1,3.5,14.6,6.6),units=[('fuel','Kısırkaya Petrol',-3.4,3.4)],
      put=[('totem|Kısırkaya Petrol',-6.6,1.4,90),('drums|drumside|Search the oil drums',5.4,16,0),('tyres',-5,16,0),('tyres',-6.1,16.7,0),('tyres',-5.4,17.6,0),('gascage',-9.4,15.4,0),('chest|spares|Search the tool chest',7.4,16.6,-90)],wall=[(2,-16.6,23.6,16.6,23.6)]),
]
names=json.load(open(f'{OUT}/names.json'))
if any(r[4]=='fuel' for r in names): sys.exit('This map has its stations already.')
def dump(n,L): open(f'{OUT}/{n}.json','w').write('[\n'+',\n'.join(map(J,L))+'\n]\n')
for s in S:
    i,j=(math.floor(c/TS) for c in s['at']); X,Z=i*TS,j*TS; f=f't_{i}_{j}'; L=json.load(open(f'{OUT}/{f}.json')); W,D=s['W'],s['D']; q=Point(s['at'][0]-X,s['at'][1]-Z)
    road,w,k=min(((LineString(undo(r[5])),r[3]/10,r[1]) for r in L if r[0]=='r' and r[1]<6 and len(r[5])>3),key=lambda r:r[0].distance(q)); t=road.project(q); c=road.interpolate(t); a,b=road.interpolate(max(0,t-W/2)),road.interpolate(min(road.length,t+W/2)); m=math.hypot(b.x-a.x,b.y-a.y)
    ux,uz=(b.x-a.x)/m,(b.y-a.y)/m; nx,nz=-uz*s['sd'],ux*s['sd']; e=w/2+SIDE.get(k,0)+.3; bow=max(((p.x-c.x)*nx+(p.y-c.y)*nz) for p in(a,b,c)); e+=max(0,bow); P=lambda u,v:(c.x+ux*u+nx*(e+v),c.y+uz*u+nz*(e+v)); dm=lambda v:round(v*10); face=round(math.degrees(math.atan2(-nx,-nz)))
    plot=Polygon([P(-W/2,0),P(W/2,0),P(W/2,D),P(-W/2,D)]); x0,z0,x1,z1=plot.bounds; assert min(x0,z0)>0 and max(x1,z1)<TS,s['n']+': the plot crosses the edge of a map square'
    near=plot.buffer(1); keep=[]; gone={}
    for r in L:
        o=[r]
        if r[0]=='p' and r[1] in('fruit','tree','sign') and near.contains(Point(r[2]/10,r[3]/10)): o=[]
        if r[0]=='w':
            g=LineString(undo(r[2]))
            if g.intersects(near): o=[['w',r[1],enc(h.coords)] for h in shapely.get_parts(g.difference(near)) if h.length>1.5]
        if r[0]=='v':
            g=Polygon(undo(r[2])).buffer(0)
            if g.intersects(plot) and g.intersection(plot).area>.5: h=max(shapely.get_parts(g.difference(plot.buffer(.4))),key=lambda h:h.area,default=None); o=[r[:2]+[enc(h.simplify(.2).exterior.coords[:-1])]+r[3:]] if h and h.area>g.area*.4 else []
        if r[0]=='b': assert not Polygon(undo(r[3])).buffer(.5).intersects(plot),(s['n'],'a house stands there')
        if o!=[r]: gone[r[0]]=gone.get(r[0],0)+1
        keep+=o
    L=keep; n=sum(r[0]=='b' for r in L); st,h,fv,dp=s['house']; u0,u1=s['units'][0][2],s['units'][-1][3]; L.append(['a',22,enc(plot.exterior.coords[:-1])])
    # one way in, one way out; 16: asphalt from edge to edge, no dirt beside it
    for u in(-W/2+4.6,W/2-4.6): p,r=road.interpolate(road.project(Point(P(u,-e)))),P(u,4.5); L.append(['r',7,-1,50,16,enc([(p.x,p.y),r])])
    L.append(['b',st,dm(h),enc([P(u0,fv),P(u1,fv),P(u1,fv+dp),P(u0,fv+dp)])])
    for t,nm,a,b in s['units']: x,z=P((a+b)/2,fv); L.append(['s',t,nm,n,dm(x),dm(z),face,dm(b-a-.3),dm(min(dp-.4,7)),0]); names.append([nm,-1,round(x+X),round(z+Z),t])
    x,z=P(0,s['pv']); L.append(['p','fuel',dm(x),dm(z),f"{s['n']}|{s['pumps']}",face])
    for t,u,v,a in s['put']: x,z=P(u,v); L.append(['p','put',dm(x),dm(z),t,(face+a)%360])
    for t,a,b,g,h in s['wall']: L.append(['w',t,enc([P(a,b),P(g,h)])])
    dump(f,L); print(s['n'],'by a road of kind',k,round(w,1),'m, faces',face,'at',[round(v) for v in(P(0,s['pv'])[0]+X,P(0,s['pv'])[1]+Z)],'cleared',gone)
open(f'{OUT}/names.json','w').write(J(names) if '\n' not in open(f'{OUT}/names.json').read().strip() else '[\n'+',\n'.join(map(J,names))+'\n]\n')
