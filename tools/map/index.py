import pickle,json,shapely,numpy as np,math,collections,re,sys
from shapely.ops import linemerge
OUT=sys.argv[1]; I=pickle.load(open('bk/index.pkl','rb')); B=pickle.load(open('bk/terrain.pkl','rb')); g2=pickle.load(open('bk/geo2.pkl','rb')); import pyarrow.parquet as pq
J=lambda r:json.dumps(r,ensure_ascii=False,separators=(',',':')); fl=lambda g,t=0:[int(round(v)) for c in (shapely.simplify(g,t) if t else g).coords for v in c[:2]]
def save(n,L): s='[\n'+',\n'.join(map(J,L))+'\n]\n'; open(f'{OUT}/{n}.json','w').write(s); print(n,len(L),round(len(s)/1e3),'KB')
MAH=I['mah']; mt=shapely.STRtree([g for _,g,_ in MAH]); box=B['box']
def mah(x,z): r=mt.query(shapely.Point(x,z),predicate='within'); return int(r[0]) if len(r) else -1
L=[['map',1024,round(B['g0'],2),round(math.atan2(B['north'][0],B['north'][1]),5)]+[round(v,8) for v in B['frame']],['t',[v for t in I['tiles'] for v in t]]]
for n,G,c in MAH:
    p=max(shapely.get_parts(G),key=lambda q:q.area); 
    if not p.intersects(box): p2=[]
    q=shapely.intersection(p,box); q=p if q.is_empty else max(shapely.get_parts(q),key=lambda q:q.area); r=q.representative_point(); L.append(['m',n,c,int(r.x),int(r.y),fl(p.exterior,14)])
T=I['tun']; at={t[6]:i for i,t in enumerate(T)}
for n,(x,z),(dx,dz),far,l,w,k in T: L.append(['u',n,round(x,1),round(z,1),round(dx,3),round(dz,3),at.get(far,-1),l,round(w,1)])
save('index',L)
# overview
O=[]
for p in shapely.get_parts(shapely.simplify(shapely.intersection(B['sea'],box.buffer(300)),9)):
    if p.area>4000: O.append(['c',fl(p.exterior)]+[fl(h) for h in p.interiors if shapely.Polygon(h).area>3000])
G=collections.defaultdict(list)
for k,n,g,w in I['roads']:
    if k<=4 and g.length>5: G[k,n].append(g)
for (k,n),l in sorted(G.items(),key=lambda q:-q[0][0]):
    m=linemerge(l) if len(l)>1 else l[0]
    for p in shapely.get_parts(m):
        if p.length>25: O.append(['r',k,n or '',fl(p,5)])
lt=pq.read_table('ovd/land.parquet')['class'].to_pylist(); lu=pq.read_table('ovd/landuse.parquet')['class'].to_pylist(); gr=[g for g,c in zip(g2['land'],lt) if c in('forest','wood') and g.geom_type.endswith('Polygon')]+[g for g,c in zip(g2['landuse'],lu) if c in('park','cemetery') and g.geom_type.endswith('Polygon')]
u=shapely.simplify(shapely.intersection(shapely.union_all([shapely.make_valid(g) for g in gr]).buffer(3),box),14)
for p in shapely.get_parts(u):
    if p.geom_type=='Polygon' and p.area>9000: O.append(['g',fl(p.exterior)]+[fl(h) for h in p.interiors if shapely.Polygon(h).area>9000])
save('overview',O)
# search
N=[]; S=collections.defaultdict(list)
for k,n,g,w in I['roads']:
    if n: q=g.interpolate(.5,normalized=True); S[n].append((q.x,q.y,g.length))
for n,l in S.items():
    by=collections.defaultdict(list)
    for x,z,q in l: by[mah(x,z)].append((x,z,q))
    for m,v in by.items(): x,z,_=max(v,key=lambda a:a[2]); N.append([n,m,int(x),int(z),0])
ns=len(N); KEEP={'market','bazaar','fuel','hardware','moto','hunt','pharmacy','clinic','police','fish','sport'}
for k,n,x,z,cn,m in I['shops']:
    if k in KEEP or cn: N.append([n,m,int(x),int(z),k])
for x,z,n in I['free']: N.append([n,mah(x,z),int(x),int(z),'fuel'])
for x,z,n in I['baz']: N.append([n,mah(x,z),int(x),int(z),'bazaar'])
for n,x,z,y,h in I['big']:
    if y in(6,8,9,3,4) or h>45: N.append([n[:40],mah(x,z),int(x),int(z),{6:'mosque',8:'church'}.get(y,'place')])
pl=pq.read_table('ovd/place.parquet',columns=['names','taxonomy','confidence']); 
for g,n,t,c in zip(g2['place'],pl['names'].to_pylist(),pl['taxonomy'].to_pylist(),pl['confidence'].to_pylist()):
    h='/'.join((t or {}).get('hierarchy') or []); q=n['primary'] if n else ''
    if not box.contains(g) or not q or len(q)>42 or re.search(r'\d{7}',q): continue
    if c>.75 and (re.search(r'beach$|historic_site|museum|/park$|stadium|ferry|castle|lighthouse|college_univ',h) and not re.search(r'rental|condomin',h) or 'shopping_mall' in h and re.search('avm|park|mall|center|merkez|city|çarşı',q,re.I)): N.append([q,mah(g.x,g.y),int(g.x),int(g.y),'mall' if 'mall' in h else 'place'])
save('names',N); print('streets',ns)
