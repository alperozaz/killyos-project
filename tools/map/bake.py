import pyarrow.parquet as pq, shapely, numpy as np, math, pickle, json, re, os, sys, time, collections, unicodedata
from shapely import STRtree
from shapely.ops import substring, linemerge
from multiprocessing import Pool
T0=time.time(); say=lambda *a:print(round(time.time()-T0,1),*a,flush=True)
OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True)
B=pickle.load(open('bk/terrain.pkl','rb')); g1=pickle.load(open('bk/geo1.pkl','rb')); g2=pickle.load(open('bk/geo2.pkl','rb')); HG=B['H']; gx0,gz0=B['gx0'],B['gz0']; tx0,tx1,tz0,tz1=B['t']; BOX=B['box']; SEA=B['sea']; TS=1024; shapely.prepare(BOX)
def T(n): return pq.read_table(f'ovd/{n}.parquet')
prim=lambda c:[(x or {}).get('primary') if x else None for x in c.to_pylist()]
def Hs(x,z):
    u=(np.asarray(x)-gx0)/16; v=(np.asarray(z)-gz0)/16; i=np.clip(u.astype(int),0,HG.shape[1]-2); j=np.clip(v.astype(int),0,HG.shape[0]-2); u=u-i; v=v-j
    return ((HG[j,i]*(1-u)+HG[j,i+1]*u)*(1-v)+(HG[j+1,i]*(1-u)+HG[j+1,i+1]*u)*v)/10
def grid(A,x,z): return A[np.clip(((np.asarray(z)-gz0)/16).round().astype(int),0,A.shape[0]-1),np.clip(((np.asarray(x)-gx0)/16).round().astype(int),0,A.shape[1]-1)]
LOT=shapely.box(-13,-13,14.4,14.5)
# ---------- districts and neighbourhoods ----------
d=T('div'); dn=prim(d['names']); ds=d['subtype'].to_pylist(); dc=d['class'].to_pylist(); mah=[(n,shapely.make_valid(G)) for n,s,c,G in zip(dn,ds,dc,g2['div']) if s in('macrohood','neighborhood') and n and 'Mahalle' in n and G.geom_type.endswith('Polygon')]; cty=[(n,shapely.make_valid(G)) for n,s,c,G in zip(dn,ds,dc,g2['div']) if s=='county' and c=='land']
ct=STRtree([G for _,G in cty]); mt=STRtree([G for _,G in mah])
def county(p): r=ct.query(p,predicate='within'); return cty[r[0]][0] if len(r) else ''
mah=[(re.sub(r' Mahallesi$','',n),G,county(G.representative_point())) for n,G in mah]; say('mahalle',len(mah),collections.Counter(m[2] for m in mah).most_common(12)); print([m[0] for m in mah if m[2]=='Sarıyer'])
def mahof(P): # vectorised
    r=np.full(len(P),-1); q=mt.query(P,predicate='within'); r[q[0]]=q[1]; return r
# ---------- roads ----------
s=T('seg'); nm=prim(s['names']); cl=s['class'].to_pylist(); sub=s['subclass'].to_pylist(); st=s['subtype'].to_pylist(); fl=s['road_flags'].to_pylist(); ac=s['access_restrictions'].to_pylist(); sf=s['road_surface'].to_pylist(); con=s['connectors'].to_pylist(); SG=g1['seg']
CL={'motorway':0,'trunk':1,'primary':2,'secondary':3,'tertiary':4,'residential':5,'unclassified':5,'living_street':6,'pedestrian':6,'service':7,'unknown':7,'track':8,'path':9,'footway':9,'cycleway':9,'bridleway':9,'steps':10}
WD={0:(11,11),1:(12,9),2:(9.5,7.2),3:(8.5,6.8),4:(7.2,6),5:(5.6,5),6:(5,4.6),7:(4,3.6),8:(3,3),9:(1.8,1.8),10:(2.4,2.4)}
ins=shapely.intersects(BOX,SG); roads=[]; br=[]; tn=[]; rail=[]; con_at=collections.defaultdict(list)
def oneway(a): return any(q['access_type']=='denied' and q.get('when') and q['when'].get('heading')=='backward' and not q['when'].get('mode') for q in a or [])
den=B['den']
for i in np.nonzero(ins)[0]:
    G=SG[i]
    if st[i]=='rail':
        if cl[i] in('tram','funicular','narrow_gauge') : rail.append(G)
        continue
    if st[i]!='road' or cl[i] not in CL or sub[i] in('crosswalk',) : continue
    k=CL[cl[i]]; ow=oneway(ac[i]); w=WD[k][1 if ow else 0]
    if sub[i]=='link': w=5
    if sub[i] in('driveway','parking_aisle','alley'): w=3.4
    if sub[i]=='sidewalk' or cl[i]=='footway': w=1.8
    if cl[i]=='pedestrian': w=6
    unp=any((q['value'] in('unpaved','dirt','gravel')) for q in sf[i] or []) or k==8; rg=[]; skip=0
    for f in fl[i] or []:
        for v in f['values']:
            if v in('is_bridge','is_tunnel'): rg.append((*(f['between'] or (0,1)),v))
            if v in('is_under_construction',) and k<4: skip=1
            if v=='is_indoor': skip=1
    if skip: continue
    if LOT.intersects(G) and k>=7: G=shapely.difference(G,LOT); 
    if G.is_empty: continue
    L=G.length; base=dict(k=k,n=nm[i],w=w,f=(1 if ow else 0)|(4 if unp else 0)); 
    if not rg or G.geom_type!='LineString': 
        for q in ([G] if G.geom_type=='LineString' else G.geoms): roads.append({**base,'g':q})
    else:
        cut=sorted({0.,1.,*(float(x) for r in rg for x in r[:2])})
        for a,b in zip(cut,cut[1:]):
            if b-a<1e-4: continue
            m=(a+b)/2; f=[r[2] for r in rg if r[0]<=m<=r[1]]; q=substring(G,a,b,normalized=True)
            if q.geom_type!='LineString' or q.length<.5: continue
            (br if 'is_bridge' in f else tn if 'is_tunnel' in f else roads).append({**base,'g':q})
    if nm[i] and k<=7:
        for c in con[i] or []: con_at[c['connector_id']].append((i,c['at']))
say('roads',len(roads),'bridge pieces',len(br),'tunnel pieces',len(tn),'rail',len(rail))
key=lambda c:(round(c[0]*2),round(c[1]*2))
def comps(P):
    nd={}; adj=collections.defaultdict(list)
    for i,r in enumerate(P): 
        a,b=key(r['g'].coords[0]),key(r['g'].coords[-1]); r['a'],r['b']=a,b; adj[a].append(i); adj[b].append(i); nd[a]=r['g'].coords[0]; nd[b]=r['g'].coords[-1]
    seen=set(); out=[]
    for i in range(len(P)):
        if i in seen: continue
        q=[i]; seen.add(i); C=[]
        while q:
            j=q.pop(); C.append(j)
            for n in(P[j]['a'],P[j]['b']):
                for m in adj[n]:
                    if m not in seen: seen.add(m); q.append(m)
        out.append(C)
    return out,nd,adj
ground=set()
for r in roads: ground.add(key(r['g'].coords[0])); ground.add(key(r['g'].coords[-1]))
rtall=STRtree([r['g'] for r in roads]); decks=[]
C,nd,adj=comps(br); low=0
for c in C:
    ns={n for i in c for n in(br[i]['a'],br[i]['b'])}; fix={n for n in ns if len(adj[n])==1 or n in ground}
    if len(fix)<2: fix=ns
    h={n:float(Hs(*nd[n])) for n in ns}; 
    for _ in range(200):
        for n in ns-fix: w=[(1/max(1,br[i]['g'].length),h[br[i]['b'] if br[i]['a']==n else br[i]['a']]) for i in adj[n]]; h[n]=sum(a*b for a,b in w)/sum(a for a,_ in w)
    clear=0; pts=[]
    for i in c:
        g=br[i]['g']; L=g.length; t=np.linspace(0,L,max(2,int(L/12)+1)); q=[g.interpolate(x) for x in t]; hh=h[br[i]['a']]+(h[br[i]['b']]-h[br[i]['a']])*t/L; e=hh-Hs([p.x for p in q],[p.y for p in q]); clear=max(clear,e.max()); pts.append((br[i],[(p.x,p.y,z) for p,z in zip(q,hh)]))
    if clear<3.2: low+=len(c); roads+= [{k:v for k,v in br[i].items() if k not in'ab'} for i in c]
    else: decks+=pts
say('decks',len(decks),'at grade',low)
# tunnels: portal to portal
C,nd,adj=comps(tn); tun=[]; short=0
for c in C:
    L=sum(tn[i]['g'].length for i in c); k=min(tn[i]['k'] for i in c)
    if L<70 or k>7: short+=len(c); roads+= [{k:v for k,v in tn[i].items() if k not in'ab'} for i in c if k<=10]; continue
    ns={n for i in c for n in(tn[i]['a'],tn[i]['b'])}; ends=[n for n in ns if len(adj[n])==1]
    for n in ends:
        i=adj[n][0]; dist={n:0}; q=[n]
        while q:
            m=q.pop(0)
            for j in adj[m]: o=tn[j]['b'] if tn[j]['a']==m else tn[j]['a']; D=dist[m]+tn[j]['g'].length; (o not in dist or D<dist[o]-1e-6) and (dist.__setitem__(o,D),q.append(o))
        far=max((e for e in ends if e!=n and e in dist),key=lambda e:dist[e],default=None)
        if far is None: continue
        co=list(tn[i]['g'].coords); co=co if key(co[0])==n else co[::-1]; dx,dz=co[1][0]-co[0][0],co[1][1]-co[0][1]; l=math.hypot(dx,dz) or 1
        name=collections.Counter(tn[j]['n'] for j in c if tn[j]['n']).most_common(1); tun.append([name[0][0] if name else 'Tünel',nd[n],(dx/l,dz/l),far,round(dist[far]),tn[i]['w'],n])
say('tunnel ends',len(tun),'short',short)
RG=np.array([r['g'] for r in roads]); RT=STRtree(RG); RK=np.array([r['k'] for r in roads]); DR=np.nonzero(RK<=7)[0]; DT=STRtree(RG[DR])
# street name plates at corners
P=[];seen=collections.defaultdict(list)
for cid,l in con_at.items():
    names={nm[i] for i,_ in l}
    if len(names)<2: continue
    done=set()
    for i,at in l:
        if nm[i] in done: continue
        G=SG[i]; L=G.length; o=G.interpolate(at,normalized=True); q=G.interpolate(min(L,at*L+9) if at<.9 else max(0,at*L-9)); dx,dz=q.x-o.x,q.y-o.y; l2=math.hypot(dx,dz)
        if l2<4: continue
        dx/=l2; dz/=l2; w=WD[CL[cl[i]]][1 if oneway(ac[i]) else 0]/2+1.1; x,z=o.x+dx*6.5-dz*w,o.y+dz*6.5+dx*w
        if any(math.hypot(a-x,b-z)<70 for a,b in seen[nm[i]]) or LOT.buffer(2).contains(shapely.Point(x,z)): continue
        done.add(nm[i]); seen[nm[i]].append((x,z)); P.append((x,z,nm[i],math.atan2(dx,dz)))
say('street signs',len(P))
# ---------- buildings ----------
b=T('bld'); bg=g1['bld']; bc=b['class'].to_pylist(); bs=b['subtype'].to_pylist(); bh=b['height'].to_pylist(); bf=b['num_floors'].to_pylist(); bn=prim(b['names'])
bg=shapely.simplify(bg,.45); bg=np.array([max(shapely.get_parts(q),key=lambda p:p.area,default=None) if q.geom_type!='Polygon' else q for q in bg],dtype=object); ok=np.array([q is not None and q.geom_type=='Polygon' and q.area>9 for q in bg]); ok&=shapely.contains(BOX,shapely.centroid(np.where(ok,bg,shapely.Point(0,0)))); ok&=~shapely.intersects(LOT,np.where(ok,bg,shapely.Point(9e5,0))); ix=np.nonzero(ok)[0]; BG=bg[ix]; say('buildings',len(BG))
# streets stay open: trim whatever the outlines lay across them
q=STRtree(BG).query(RG[DR],predicate='intersects'); hit=collections.defaultdict(list)
for r,k in zip(*q): hit[k].append(DR[r])
trim=0
for k,rs in hit.items():
    cut=shapely.union_all([RG[r].buffer(roads[r]['w']/2+.25,cap_style='flat') for r in rs]); n=shapely.difference(BG[k],cut); 
    n=max((p for p in shapely.get_parts(n) if p.geom_type=='Polygon'),key=lambda p:p.area,default=None)
    if n is not None and n.area>14: BG[k]=shapely.simplify(n,.3); trim+=1
    else: BG[k]=None
keep=np.array([q is not None and q.geom_type=='Polygon' and len(q.exterior.coords)>3 for q in BG]); BG=BG[keep]; ix=ix[keep]; say('trimmed',trim,'left',len(BG))
BG=shapely.polygons([shapely.get_exterior_ring(q) for q in BG]); BG=shapely.orient_polygons(BG) if hasattr(shapely,'orient_polygons') else BG; AR=shapely.area(BG); CE=shapely.centroid(BG); CX,CZ=shapely.get_x(CE),shapely.get_y(CE); BM=mahof(CE); BT=STRtree(BG)
FL={'Kumköy (Kilyos)':3,'Demirciköy':2,'Zekeriyaköy':2,'Uskumruköy':2,'Gümüşdere':2,'Garipçe':2,'Rumelifeneri':2,'Kısırkaya':2,'Rumelikavağı':3,'Yeni Mahalle':3,'Merkez':4,'Maden':4,'Büyükdere':4,'Çayırbaşı':4,'Kireçburnu':4,'Tarabya':4,'Yeniköy':3,'İstinye':4,'Emirgan':3,'Baltalimanı':3,'Rumelihisarı':3,'Bahçeköy Merkez':3,'Bahçeköy Yeni Mahalle':3,'Bahçeköy Kemer':3,'Maslak':6,'Ayazağa':5,'Huzur':6,'Levent':2,'Konaklar':3,'Etiler':4,'Bebek':4,'Arnavutköy':4,'Kuruçeşme':3,'Poyraz':2,'Anadolufeneri':2}
FC={'Sarıyer':4,'Beşiktaş':5,'Şişli':6,'Beyoğlu':5,'Kâğıthane':6,'Fatih':5,'Üsküdar':5,'Ümraniye':5,'Beykoz':3,'Eyüpsultan':5,'Gaziosmanpaşa':5,'Çekmeköy':4}
OLD={'Beyoğlu','Fatih'}; YALI={'Yeniköy','Emirgan','Büyükdere','Tarabya','Kireçburnu','Rumelihisarı','Bebek','Arnavutköy','Kuruçeşme','Ortaköy','Yeni Mahalle','Rumelikavağı','Kuzguncuk','Beylerbeyi','Çengelköy','Kandilli','Anadolu Hisarı','Kanlıca','Çubuklu','Paşabahçe','İncirköy','Göksu'}; bump=grid(B['bump'],CX,CZ); SD=shapely.distance(CE,SEA)
hs=(np.abs(np.sin(CX*12.9898+CZ*78.233)*43758.5453)%1); hs2=(np.abs(np.sin(CX*39.34+CZ*11.13)*24634.63)%1); STY=np.zeros(len(BG),int); HT=np.zeros(len(BG))
S1={'house','detached','villa','bungalow','semidetached_house','terrace','farm','cabin','static_caravan','houseboat','stilt_house'}; S9={'school','university','public','hospital','government','college','kindergarten','civic','fire_station','library','sports_hall','sports_centre','train_station','transportation','stadium','grandstand','military'}; S5={'industrial','warehouse','hangar','factory','manufacture','storage_tank','barn','cowshed','stable'}
for i in range(len(BG)):
    o=ix[i]; c=bc[o]; a=AR[i]; m,cn=(mah[BM[i]][0],mah[BM[i]][2]) if BM[i]>=0 else('',''); f=FL.get(m,FC.get(cn,3)); y=0
    if a<34 or c in('shed','garage','garages','hut','kiosk','guardhouse','toilets','service','parking'): f=1; y=7
    elif c in S1: f=min(3,f); y=1
    elif c=='mosque': y=6; f=3
    elif c in('church','cathedral','chapel','synagogue','monastery','religious','shrine','temple'): y=8; f=4
    elif c in S9: y=9; f=4
    elif c in S5: y=5; f=2
    elif c=='roof' or c=='carport': y=10; f=1.5
    elif c=='greenhouse': y=11; f=1
    elif c in('office','commercial','retail','supermarket'): y=3; f=max(3,f)
    else:
        if a<75: f=min(f,3)
        f+= int(hs[i]>.72)-int(hs[i]<.2); f=max(1,f)
        if f<=3 and a<260: y=1
        if m in('Maslak','Esentepe','Levent','Huzur') and a>900 and hs[i]>.35: f=14+hs2[i]*14; y=4
        elif cn in OLD and hs[i]>.35: y=12
        elif cn!='Beşiktaş' and a<150 and hs2[i]<.10: y=13; f=min(f,3)
        if m in YALI and a<330 and SD[i]<420 and hs2[i]<.42 and c is None: y=2; f=min(4,max(2,f))
        elif a>2600 and y==0: y=3; f=min(f,4)
    if y in(0,3,4) and a>350 and bump[i]>14 and not bf[o]: f=max(f,bump[i]*1.7/3.1); y=4 if f>11 else y
    if bf[o]: f=min(bf[o],70)
    h=bh[o] if bh[o] and bh[o]<320 else f*3.05+(.5 if f>1 else .2)
    if y not in(6,8,10,5) and h>42: y=4
    if y==6: h=6+min(8,a/60)
    if y==5 and not bh[o]: h=7+hs[i]*3
    STY[i]=y; HT[i]=h
say('styles',collections.Counter(STY.tolist()),'tall',int((HT>60).sum()))
# ---------- shops ----------
pl=T('place'); pg=g2['place']; pn=prim(pl['names']); tx=pl['taxonomy'].to_pylist(); cf=pl['confidence'].to_pylist(); inb=shapely.contains(BOX,pg)
CHAIN=[(r'^migros|^m ?jet',"Migros",'market'),(r'^macro ?center','Macrocenter','market'),(r'^carrefour','CarrefourSA','market'),(r'^b[iİ]m\b(?! ?mer)','BİM','market'),(r'^a ?-?101\b','A101','market'),(r'^(ş|s)ok( |$|market|mini)','ŞOK','market'),(r'^file\b','File','market'),(r'^hakmar','Hakmar','market'),(r'^happy ?center','Happy Center','market'),(r'^gratis\b','Gratis','cosmetics'),(r'^watsons','Watsons','cosmetics'),(r'^rossmann','Rossmann','cosmetics'),(r'^opet\b','Opet','fuel'),(r'^shell\b','Shell','fuel'),(r'^petrol ofisi','Petrol Ofisi','fuel'),(r'^bp\b','BP','fuel'),(r'^total\b','TotalEnergies','fuel'),(r'^aytemiz','Aytemiz','fuel'),(r'^starbucks','Starbucks','cafe'),(r'^kahve d(ü|u)nyas','Kahve Dünyası','cafe'),(r'^mado\b','Mado','cafe'),(r'^simit saray','Simit Sarayı','bakery'),(r'^burger king','Burger King','food'),(r"^mc ?donald",'McDonald’s','food'),(r'^popeyes','Popeyes','food'),(r'^domino','Domino’s','food'),(r'^kfc\b','KFC','food'),(r'^teknosa','Teknosa','electronics'),(r'^media ?markt','MediaMarkt','electronics'),(r'^koçtaş','Koçtaş','hardware'),(r'^bauhaus','Bauhaus','hardware'),(r'^lc ?wa[iı]k[iı]k[iı]','LC Waikiki','clothes'),(r'^decathlon','Decathlon','sport'),(r'^d&r\b','D&R','books'),(r'^tekel\b','Tekel','tekel'),(r'^flo\b','Flo','shoes'),(r'^koton\b','Koton','clothes'),(r'^arçelik','Arçelik','electronics'),(r'^komagene','Komagene','food'),(r'^espresso ?lab','Espressolab','cafe')]
CHAIN=[(re.compile(a,re.I),n,k) for a,n,k in CHAIN]
RULE=[('grocery','market'),('superstore','market'),('warehouse_club','market'),('convenience','bakkal'),('discount_store','bakkal'),('produce_store','manav'),('fishmonger','fish'),('seafood_market','fish'),('butcher','butcher'),('liquor','tekel'),('winery','tekel'),('tobacco','tekel'),('food_and_beverage_store','bakkal'),('farmers_market','bazaar'),('flea_market','bazaar'),('shopping/market','bazaar'),('pharmacy','pharmacy'),('bakery','bakery'),('candy','bakery'),('dessert','bakery'),('delicatessen','butcher'),('coffee_shop','cafe'),('tea_room','cafe'),('casual_eatery/cafe','cafe'),('bar','bar'),('alcoholic','bar'),('hardware_store','hardware'),('building_supply','hardware'),('home_improvement','hardware'),('nursery_and_garden','garden'),('auto_parts','auto'),('motorsports','moto'),('motorcycle','moto'),('boat_parts','auto'),('hunting','hunt'),('outdoor_store','hunt'),('sport','sport'),('electronics','electronics'),('appliance','electronics'),('shoe','shoes'),('jewelry','jewel'),('fashion','clothes'),('book','books'),('office_supply','books'),('toys','books'),('pet_store','pet'),('department_store','clothes'),('flowers','garden'),('second_hand','junk'),('antique','junk'),('beauty','cosmetics'),('furniture','furniture'),('home_goods','furniture'),('hardware_home','furniture'),('fabric','clothes'),('restaurant','food'),('eatery','food'),('food_and_drink','food')]
def kind(h,n):
    for r,cn,k in CHAIN:
        if r.search(n): return k,cn,.35
    l=n.lower().replace('i̇','i')
    if re.search(r'eczane',l): return 'pharmacy',None,.45
    if re.search(r'\b(semt|salı|sali|çarşamba|perşembe|cuma|cumartesi|pazartesi|halk|köylü)\w* pazar',l): return 'bazaar',None,.2
    if re.search(r'balıkçılar|balık pazar',l): return 'fish',None,.4
    if re.search(r'nalbur|hırdavat',l): return 'hardware',None,.45
    if re.search(r'\bmarket\b|gıda|bakkal|süpermarket|şarküteri',l) and 'shopping' in h: return ('market' if 'süper' in l else 'bakkal'),None,.45
    if re.search(r'\bbüfe',l): return 'bakkal',None,.45
    if re.search(r'\bmanav',l): return 'manav',None,.45
    if re.search(r'\bkasap|kasab',l): return ('food' if 'ızgara' in l else 'butcher'),None,.45
    if re.search(r'\bfırın|börek|pastane|unlu mam',l): return 'bakery',None,.45
    if re.search(r'moto(r|siklet|kur)\b|motorcycle',l) and ('shopping' in h or 'automotive' in h or 'vehicle' in h): return 'moto',None,.45
    if re.search(r'(oto|lastik|akü).*(tamir|servis|yedek|lastik)|oto sanayi|rot balans',l) or 'automotive_service' in h or 'vehicle_service' in h and 'rental' not in h: return ('auto',None,.6) if not re.search(r'rent|kiralama|sigorta',l) else None
    if 'gas_station' in h: return 'fuel',None,.4
    if h.startswith('health_care') and re.search(r'hospital',h): return 'clinic',None,.75
    if 'police_station' in h: return 'police',None,.7
    if not(h.startswith('shopping') or h.startswith('food_and_drink')): return None
    if 'shopping_mall' in h: return None
    if 'vehicle_dealer' in h and 'motorcycle' not in h: return None
    for a,k in RULE:
        if a in h and k=='bazaar' and not re.search(r'pazar[ıi]?\b|bazaar',l): return 'manav',None,.6
        if a in h: return k,None,(.62 if k in('food','cafe','bar','furniture','clothes','jewel') else .5)
    return None
def clean(n):
    n=re.split(r'\s[|/•]\s| - |, ',n)[0]; n=re.sub(r'[\(\[].*?[\)\]]|\+?\d[\d ]{6,}|https?\S+|www\.\S+|@\S+','',n); n=''.join(c for c in n if ord(c)<0x2100 or c in'’'); n=re.sub(r'\s+',' ',n).strip(' -.,'); return n if len(n)<=34 else n[:35].rsplit(' ',1)[0][:34]
SZ={'market':(11,13),'bakkal':(5,7),'manav':(5,6),'fish':(5,6),'butcher':(5,6),'tekel':(4.5,6),'pharmacy':(5.5,7),'bakery':(5.5,7),'cafe':(6.5,8),'bar':(6.5,8),'food':(7,9),'hardware':(6,9),'garden':(5,6),'auto':(7,9),'moto':(7,9),'hunt':(5,7),'sport':(8,10),'electronics':(7,9),'shoes':(6,8),'jewel':(4,5),'clothes':(7,9),'books':(5.5,8),'pet':(5,6),'junk':(6,8),'cosmetics':(6,9),'furniture':(9,11),'clinic':(8,10),'police':(8,9),'fuel':(6,6)}
PR={'market':9,'fuel':9,'bazaar':9,'pharmacy':8,'police':8,'clinic':7,'hardware':7,'moto':7,'hunt':7,'bakkal':6,'fish':6,'bakery':5,'auto':6,'butcher':5,'manav':5,'tekel':5}
cand=[]; 
for i in np.nonzero(inb)[0]:
    if not pn[i]: continue
    h='/'.join((tx[i] or {}).get('hierarchy') or []); r=kind(h,pn[i])
    if not r: continue
    k,cn,mn=r
    if cf[i]<mn: continue
    n=cn or clean(pn[i])
    if len(n)<2: continue
    cand.append((-(PR.get(k,3)+(2 if cn else 0)+cf[i]),i,k,n,1 if cn else 0))
cand.sort(); say('shop candidates',len(cand),collections.Counter(c[2] for c in cand).most_common(40))
norm=lambda n:re.sub(r'\W','',unicodedata.normalize('NFKD',n).lower())
seen=collections.defaultdict(list); shops=collections.defaultdict(list); used=collections.defaultdict(list); rooms=collections.defaultdict(list); free=[]; baz=[]; lost=0; deep=0; edges={}
def edge(bi):
    if bi in edges: return edges[bi]
    co=list(BG[bi].exterior.coords); E=[]
    for (ax,az),(bx,bz) in zip(co,co[1:]):
        l=math.hypot(bx-ax,bz-az)
        if l<3.3: continue
        dx,dz=(bx-ax)/l,(bz-az)/l; ox,oz=dz,-dx; mx,mz=(ax+bx)/2,(az+bz)/2
        if BG[bi].contains(shapely.Point(mx+ox*.3,mz+oz*.3)): ox,oz=-ox,-oz
        p=shapely.Point(mx+ox*1.6,mz+oz*1.6); o=BT.query(p,predicate='within'); bad=len(o)>0; ds=[]
        for t in(.2,.5,.8): r=DT.query_nearest(shapely.Point(ax+dx*l*t+ox,az+dz*l*t+oz),all_matches=False); ds.append(RG[DR[r[0]]].distance(shapely.Point(ax+dx*l*t,az+dz*l*t))-roads[DR[r[0]]]['w']/2)
        E.append((min(ds)+(40 if bad else 0),ax,az,dx,dz,ox,oz,l,len(E)))
    edges[bi]=E; return E
def put(bi,x,z,k,n,cn):
    w0,d0=SZ[k]; E=sorted(edge(bi),key=lambda e:max(0,e[0])+.35*shapely.LineString([(e[1],e[2]),(e[1]+e[3]*e[7],e[2]+e[4]*e[7])]).distance(shapely.Point(x,z)))
    for e in E[:6]:
        s0,ax,az,dx,dz,ox,oz,l,ei=e
        if s0>30: continue
        c=(x-ax)*dx+(z-az)*dz; U=sorted(used[bi,ei]); gaps=[]; a=.25
        for u,v in U+[(l-.25,9e9)]:
            if u-a>=3: gaps.append((a,u))
            a=max(a,v+.15)
        if not gaps: continue
        g=min(gaps,key=lambda g:max(0,g[0]-c,c-g[1])); w=min(w0,g[1]-g[0]); t=min(max(c,g[0]+w/2),g[1]-w/2); px,pz=ax+dx*t,az+dz*t; dd=0; H=w/2-.12
        for d in(d0,d0*.75,d0*.55,4,3,2.4):
            if d>d0: continue
            R=shapely.Polygon([(px-dx*H-ox*.12,pz-dz*H-oz*.12),(px+dx*H-ox*.12,pz+dz*H-oz*.12),(px+dx*H-ox*d,pz+dz*H-oz*d),(px-dx*H-ox*d,pz-dz*H-oz*d)])
            if BG[bi].buffer(.15).contains(R) and not any(R.intersects(q) for q in rooms[bi]): dd=d; rooms[bi].append(R.buffer(.2)); break
        used[bi,ei].append((t-w/2,t+w/2)); shops[bi].append((k,n,px,pz,math.atan2(ox,oz),w,dd,cn)); return dd or .01
    return 0
for _,i,k,n,cn in cand:
    p=pg[i]; x,z=p.x,p.y; q=norm(n); R=90 if cn else 45
    if any(math.hypot(a-x,b-z)<R for a,b in seen[q]): continue
    if LOT.buffer(6).contains(p): continue
    if k=='bazaar': baz.append((x,z,n)); seen[q].append((x,z)); continue
    o=BT.query(p,predicate='within'); 
    if not len(o):
        o=BT.query_nearest(p,max_distance=30 if k!='fuel' else 16,all_matches=False)
    if k=='fuel': free.append((x,z,n)); seen[q].append((x,z)); continue
    r=put(int(o[0]),x,z,k,n,cn) if len(o) and STY[o[0]] not in(6,10,11) and AR[o[0]]>18 else 0
    if r: seen[q].append((x,z)); deep+=r>1
    else: lost+=1
say('shops placed',sum(len(v) for v in shops.values()),'with a room',deep,'no wall left',lost,'fuel',len(free),'bazaars',len(baz)); print([b[2] for b in baz][:60])
# ---------- open ground ----------
AT={'grass':0,'garden':0,'park':0,'recreation_ground':0,'dog_park':0,'nature_reserve':None,'national_park':None,'golf_course':0,'meadow':0,'grassland':0,'greenfield':0,'village_green':0,'flowerbed':0,'allotments':12,'farmland':12,'farmyard':12,'orchard':12,'wood':1,'forest':1,'shrub':2,'scrub':2,'heath':2,'shrubbery':2,'beach':3,'sand':3,'cemetery':4,'grave_yard':4,'pitch':5,'track':5,'playground':17,'plaza':6,'pedestrian':6,'bare_rock':11,'rock':11,'residential':13,'commercial':14,'retail':14,'industrial':14,'railway':14,'construction':15,'brownfield':15,'quarry':15,'school':18,'university':18,'hospital':14,'college':18,'kindergarten':18,'religious':6}
areas=[]
for n in('landuse','land'):
    t=T(n)
    for G,c in zip(g2[n],t['class'].to_pylist()):
        a=AT.get(c)
        if a is None or not G.geom_type.endswith('Polygon'): continue
        areas.append((a,shapely.simplify(shapely.make_valid(G),.8)))
inf=T('infra'); ic=inf['class'].to_pylist(); inn=prim(inf['names']); pts=[]; wl=[]
PK={'bus_stop':'bus','traffic_signals':'lights','bench':'bench','street_lamp':'lamp','power_tower':'pylon','fountain':'fount','drinking_water':'fount','ferry_terminal':'ferry','subway_station':'metro','minaret':'minaret','waste_disposal':'skip','recycling':'skip','mobile_phone_tower':'mast'}
for G,c,n in zip(g2['infra'],ic,inn):
    if c in PK: p=G if G.geom_type=='Point' else G.centroid; pts.append((PK[c],p.x,p.y,n))
    elif c in('parking','parking_space') and G.geom_type.endswith('Polygon'): areas.append((7,shapely.make_valid(G)))
    elif c in('wall','fence','retaining_wall','city_wall') and G.geom_type=='LineString': wl.append((1 if c=='fence' else 0,shapely.simplify(G,.5)))
    elif c=='pier' and G.geom_type.endswith('Polygon'): areas.append((19,shapely.make_valid(G)))
lt=T('land'); 
for G,c in zip(g2['land'],lt['class'].to_pylist()):
    if c=='tree' and G.geom_type=='Point': pts.append(('tree',G.x,G.y,None))
    if c=='tree_row' and G.geom_type=='LineString': pts+= [('tree',q.x,q.y,None) for q in(G.interpolate(d) for d in np.arange(2,G.length,8))]
areas.append((8,SEA)); streams=[]
for G,c in zip(g1['water'],g1['wc']):
    if G.geom_type.endswith('Polygon') and c not in('ocean','sea','strait','bay'): areas.append((10 if c in('swimming_pool','reflecting_pool') else 9,shapely.simplify(G,.4)))
    elif G.geom_type.endswith('LineString') and c in('river','stream','canal'): streams.append((G,5 if c!='stream' else 2.2))
ORD={13:0,14:1,15:1,18:2,0:3,12:3,2:4,1:5,4:6,3:7,11:7,17:8,5:8,6:8,7:8,10:9,9:9,8:10,19:11}; areas.sort(key=lambda a:ORD[a[0]]); AG=np.array([a[1] for a in areas]); ATT=STRtree(AG); say('areas',len(areas),'points',len(pts),'walls',len(wl),'streams',len(streams))
tl=lambda x,z:(math.floor(x/TS),math.floor(z/TS)); byb=collections.defaultdict(list); byp=collections.defaultdict(list); bys=collections.defaultdict(list); bydk=collections.defaultdict(list)
for i in range(len(BG)): byb[tl(CX[i],CZ[i])].append(i)
for p in pts: byp[tl(p[1],p[2])].append(p)
for x,z,n,a in P: bys[tl(x,z)].append((x,z,n,a))
def head(x,z):
    r=DT.query_nearest(shapely.Point(x,z),all_matches=False)[0]; g=RG[DR[r]]; d=g.project(shapely.Point(x,z)); q=g.interpolate(d); return math.atan2(q.x-x,q.y-z),g.distance(shapely.Point(x,z))-roads[DR[r]]['w']/2
for x,z,n in free: a,ds=head(x,z); byp[tl(x,z)].append(('fuel',x,z,n,a))
for x,z,n in baz: a,ds=head(x,z); byp[tl(x,z)].append(('bazaar',x,z,n,a))
SR=STRtree([g for g,_ in streams]); WR=STRtree([g for _,g in wl]); RR=STRtree(rail)
dm=lambda v:int(round(v*10))
def enc(co,X,Z):
    o=[];px=pz=0
    for x,z,*_ in co: a,b=dm(x-X),dm(z-Z); o+= [a-px,b-pz]; px,pz=a,b
    return o
def tile(t):
    i,j=t; X,Z=i*TS,j*TS; bx=shapely.box(X,Z,X+TS,Z+TS); pad=bx.buffer(14,join_style='mitre'); 
    if not BOX.intersects(bx): return None
    a,b=(j*TS-int(gz0))//16,(i*TS-int(gx0))//16; h=HG[a:a+65,b:b+65]; f=h.ravel(); L=[]; J=lambda r:L.append(json.dumps(r,ensure_ascii=False,separators=(',',':')))
    J(['h',[int(f[0])]+np.diff(f).astype(int).tolist()]); J(['d',np.round(B['den'][a:a+65:4,b:b+65:4]*9).astype(int).ravel().tolist()]); names=[]; ni={}
    def N(n):
        if not n: return -1
        if n not in ni: ni[n]=len(names); names.append(n)
        return ni[n]
    R=[]; nb=0
    for q in sorted(ATT.query(pad,predicate='intersects')):
        g=shapely.intersection(AG[q],pad); 
        for p in shapely.get_parts(g):
            if p.geom_type=='Polygon' and p.area>4: R.append(['a',areas[q][0],enc(p.exterior.coords[:-1],X,Z)]+[enc(h.coords[:-1],X,Z) for h in p.interiors if shapely.Polygon(h).area>12])
    for q in SR.query(pad,predicate='intersects'):
        for p in shapely.get_parts(shapely.intersection(streams[q][0],pad)):
            if p.geom_type=='LineString': R.append(['r',12,-1,dm(streams[q][1]),0,enc(shapely.simplify(p,.6).coords,X,Z)])
    rr=RT.query(pad,predicate='intersects'); rr=sorted(rr,key=lambda r:-roads[r]['k'])
    for q in rr:
        r=roads[q]; m=shapely.intersection(shapely.simplify(r['g'],.25),pad)
        for p in shapely.get_parts(m):
            if p.geom_type=='LineString' and p.length>.6: R.append(['r',r['k'],N(r['n']),dm(r['w']),r['f'],enc(p.coords,X,Z)])
    for q in RR.query(pad,predicate='intersects'):
        for p in shapely.get_parts(shapely.intersection(rail[q],pad)):
            if p.geom_type=='LineString': R.append(['r',11,-1,14,0,enc(shapely.simplify(p,.3).coords,X,Z)])
    for r,p in decks:
        if any(X-20<=x<X+TS+20 and Z-20<=z<Z+TS+20 for x,z,_ in p): R.append(['k',N(r['n']),dm(r['w']),r['k'],[v for x,z,hh in p for v in(dm(x-X),dm(z-Z),dm(hh))]])
    for q in byb.get(t,[]):
        R.append(['b',int(STY[q]),dm(HT[q]),enc(BG[q].exterior.coords[:-1],X,Z)]+([bn[ix[q]]] if bn[ix[q]] and (HT[q]>40 or AR[q]>2500 or STY[q] in(6,8,9)) else []))
        for k,n,px,pz,an,w,d_,cn in shops.get(q,[]): R.append(['s',k,n,nb,dm(px-X),dm(pz-Z),round(math.degrees(an)),dm(w),dm(d_),cn])
        nb+=1
    for p in byp.get(t,[]): R.append(['p',p[0],dm(p[1]-X),dm(p[2]-Z),p[3] or '']+([round(math.degrees(p[4]))] if len(p)>4 else []))
    for x,z,n,a in bys.get(t,[]): R.append(['p','sign',dm(x-X),dm(z-Z),n,round(math.degrees(a))])
    for q in WR.query(bx,predicate='intersects'):
        for p in shapely.get_parts(shapely.intersection(wl[q][1],bx)):
            if p.geom_type=='LineString' and p.length>1.5: R.append(['w',wl[q][0],enc(p.coords,X,Z)])
    J(['n',names]); [J(r) for r in R]; s='[\n'+',\n'.join(L)+'\n]\n'
    if len(R)<=1 and (h<=0).mean()>.98 : 
        s='[\n'+',\n'.join(L[:3]+[json.dumps(r,separators=(',',':')) for r in R])+'\n]\n'
    open(f'{OUT}/t_{i}_{j}.json','w').write(s); return i,j,len(s),nb
if __name__=='__main__':
    ts=[(i,j) for i in range(tx0,tx1+1) for j in range(tz0,tz1+1)]
    with Pool(4) as po: r=[q for q in po.imap_unordered(tile,ts,chunksize=4) if q]
    say('tiles',len(r),'MB',round(sum(q[2] for q in r)/1e6,1),'largest',sorted(r,key=lambda q:-q[2])[:3])
    pickle.dump(dict(tiles=[(q[0],q[1]) for q in r],tun=tun,mah=[(n,G,c) for n,G,c in mah],shops=[(s[0],s[1],s[2],s[3],s[7],int(BM[b])) for b,l in shops.items() for s in l],free=free,baz=baz,big=[(bn[ix[q]],CX[q],CZ[q],int(STY[q]),HT[q]) for q in range(len(BG)) if bn[ix[q]]],
        roads=[(r['k'],r['n'],r['g'],r['w']) for r in roads if r['k']<=7]+[(r['k'],r['n'],r['g'],r['w']) for r,_ in decks]),open('bk/index.pkl','wb')); say('index saved')
