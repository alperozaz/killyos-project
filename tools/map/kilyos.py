# After clip.py: puts back Kilyos businesses the city-wide filter had dropped, and tidies names.
# python kilyos.py OUT_DIR
import json,sys,math,glob,shapely,re
from shapely.geometry import Polygon,LineString,Point
OUT=sys.argv[1]; J=lambda r:json.dumps(r,ensure_ascii=False,separators=(',',':'))
def save(n,L): open(f'{OUT}/{n}.json','w').write('[\n'+',\n'.join(map(J,L))+'\n]\n')
def undo(a):
    x=z=0; o=[]
    for i in range(0,len(a),2): x+=a[i]; z+=a[i+1]; o.append((x/10,z/10))
    return o
# public buildings, each on its own real building: kind, name, x, z, frontage width, room depth
CIVIC=[('gendarme','Kilyos Jandarma Karakolu',368,108,9,8),('army','Jandarma Kışlası',332,151,10,8),('police','Polis Meslek Yüksekokulu',1865,-3452,9,8),('coast','Kilyos Kıyı Emniyeti',417,538,8,8),('clinic','Kilyos Hastanesi',-20,-3,9,8),('fire','Kilyos İtfaiye İstasyonu',-157,71,13,10),
  ('office','Kilyos Muhtarlığı',1,125,6,7),('office','Demirciköy Muhtarlığı',-1803,872,6,7),('office','Gümüşdere Muhtarlığı',1276,-4334,6,6),('school','Kumköy İlkokulu',-3,52,9,8),('school','Kumköy Ortaokulu',-9,89,9,8),('school','Gümüşdere İlkokulu',1092,-4348,8,7),('school','Anafartalar Okulu',-230,-2747,9,8),('school','Boğaziçi Üniversitesi Sarıtepe',864,-1843,10,8),
  ('hotel','Yuva Hotel',157,-19,8,8),('hotel','Kilya Hotel',181,-21,6,6),('hotel','Erzurumlu Otel',281,-6,9,9),('hotel','Yalı Otel',301,-50,8,8),('hotel','Kumköy Aile Pansiyonu',25,-110,6,6),('hotel','Goga Hotels',1577,-2653,8,8),('vet','Gümüşdere Veteriner Kliniği',1167,-4327,6,7)]
# buildings the baked map lacks: outline, style, height. The hospital is real (it touched the garage's own plot, so it loses two metres on the street side);
# the fire station is made up, on an empty plot by the main road: no map source lists one in Kilyos
NEW=[([(-12.3,5.7),(-16.4,-13.2),(-26,-11),(-21.9,7.9)],9,9.6),([(-169,67.1),(-155.8,59.8),(-150.5,69.4),(-163.6,76.7)],9,6.6)]
# real places with map coordinates (game metres), kind, frontage width, room depth
ADD=[('pharmacy','Kumköy Eczanesi',-56,-52,5.5,7),('bakkal','Başar Gıda',91,-22,5,7),('hardware','Dalmış İnşaat',98,-65,6,8),('pet',"Tıngır's Pet Shop",18,91,5,6),('food','Meşhur Köfteci',247,-76,6,7),('cosmetics','Kilyos Beauty Center',-141,18,6,7),('junk','Kumköy Hurdacı',19,-579,7,8),('moto','Motocross Park Kilyos',-104,231,7,9),
  ('food','Mako Balık',-55,1777,7,8),('food','Del Pineta',-1208,941,7,9),('food','Laurel İstanbul',-1191,1022,8,9),('cafe','Oto Cafe',-1874,911,6,6),('hardware','Yorka İnşaat',-269,-3526,6,8),('food','Gümüş Vadi Restaurant',989,-4169,7,9),('food','Famos Sarıyer',1397,-2723,7,8)]
DROP={'Vakkorama Cafe ZORLU CENTER','Kısırkaya Onda Marina Restaurant','Manzara kahvaltı ızgara evi','Mako Kilyos '}; RENAME={'Ikinci El Kitap Sariyer Kisirkaya':'Kısırkaya İkinci El Kitap','Servet sultan aile çay bahçesi':'Servet Sultan Çay Bahçesi','Wineandmoreuniq':'Wine & More Uniq','Tırmatabeach Aquagrandelounge':'Tırmata Aqua Grande','Tirmata':'Tırmata Beach','Piddepizza':'Pidde Pizza','Alp Soba Sanayi Fabrika Satış':'Alp Soba','Uzunya Beach Restaurant':'Uzunya Restaurant','Manzara Restorant Kısırkaya':'Manzara Restoran','Kilyos Sarıyer İstanbul':'Kilyos Market','Balikci Seref':'Balıkçı Şeref','Filika Balik':'Filika Balık','Gulet Balik':'Gulet Balık','Minik Balik Restaurant':'Minik Balık','Deniz Mavisi':'Deniz Mavisi Balık','Mavi Deniz Balık Resturant':'Mavi Deniz Balık','Sunset Kilyos Balık Restaurantı':'Sunset Kilyos Balık','Lume KİLyos Restaurant':'Lume Kilyos','ZUGA BEACH RESTAURANT & CAFE':'Zuğa Beach Restaurant','Kilyos plaj Restaurant':'Kilyos Plaj Restaurant','Kilyos Aile Cay Bahcesi':'Kilyos Aile Çay Bahçesi','Yılmaz Bufe':'Yılmaz Büfe',"SU'dan Restaurant":'Su’dan Restaurant','Kilyos Antika Eşya Alanlar':'Kilyos Antika','Yılmaz bal köy kahvaltıcısı':'Yılmaz Bal Köy Kahvaltısı','Ūzūm Kızı Balık Restorant':'Üzüm Kızı Balık','ilkay eczanesi':'İlkay Eczanesi','Sarıyertazesüt':'Sarıyer Taze Süt','Demirciköy Sarıyer İstanbul':'Demirciköy Market'}
KIND={'Alp Soba':'hardware','Wine & More Uniq':'tekel','Yılmaz Büfe':'bakkal','Yılmaz Bal Köy Kahvaltısı':'food','Kasap Fuat Izgara':'food','Kilyos Aile Çay Bahçesi':'cafe','Güven Kasap ve Şarküteri':'butcher'}
PLACES=[('castle','Kilyos Kalesi',400,31),('mosque','Kilyos Yeni Cami',-41,-57),('mosque','Kumköy Camii',304,144),('stadium','Kilyos Stadyumu',85,156),('tomb','Aglamış Dede Türbesi',98,-64),('beach','Solar Beach',330,-330),('beach','Nonstop Beach',233,-506),('beach','Zuğa Beach',237,-467),('beach','Baykuş Plajı',211,-401),('beach','Kumköy Sahili',303,220),('beach','Kilyos Plajı',288,-67),('view','Dalyan Burnu',400,330),('park','Kamil İlhan Parkı',-417,381),('park','Abdullah Kaya Parkı',-87,-13),('park','Kum Zambakları Parkı',44,-374),('stadium','Kumköy Halı Saha',-813,0),('house','Belediye Sosyal Tesisleri',32,-601),
  ('mosque','Demirciköy Camii',-1828,857),('park','Demirciköy Parkı',-1840,907),('house','Dalia Tiny Town',-110,1748),('horse','AGB Binicilik Merkezi',-1363,760),('track','Motocross Pisti',-401,1651),('beach','Milo Beach',405,-988),('house','Kilyos Tepe',227,-1044),('beach','Kayalık Beach',763,630),('grave','Kilyos Mezarlığı',-1361,-513),('grave','Ağlamış Dede Mezarlığı',-1185,-354),('grave','Demirciköy Mezarlığı',-1910,964),
  ('beach','Milyon Beach',-719,2222),('beach','Uzunya Plajı',-1186,2617),('house','Sinemköy Sitesi',-2033,1842),('house','Bizim Tepe Sitesi',-2225,1362),('house','Alarko 4 Mevsim Sitesi',-2108,1042),
  ('house','Marenegro Sitesi',310,-1485),('beach','Tırmata Plajı',802,-1588),('beach','Burç Plajı',1148,-2096),('beach','Seanergy Beach',1336,-2351),('beach','Suma Beach',1217,-2522),('beach','Goga Beach',1592,-2636),('beach','Gümüşdere Plajı',1569,-2602),('beach','Beyaz Köşk Plajı',2598,-3563),('beach','Kısırkaya Sahili',3521,-4540),
  ('house','Arıköy Sitesi',-22,-2844),('house','Ramkent Sitesi',2227,-4333),('mosque','Gümüşdere Camii',1306,-4342),('church','Gümüşdere Rum Kilisesi',1069,-4315),('mosque','Kısırkaya Camii',3065,-4094),('grave','Gümüşdere Mezarlığı',1458,-4268),('horse','Carmen Binicilik',1474,-5136),('horse','Murat Boncuk Binicilik',1709,-3986),('horse','Atlıtur Binicilik',1322,-2793)]
T={}; BL=[]; RD=[]
for f in glob.glob(f'{OUT}/t_*.json'):
    i,j=map(int,re.findall(r'-?\d+',f.split('/')[-1])); L=T[i,j]=json.load(open(f)); n=0
    for r in L:
        if r[0]=='b':
            p=Polygon([(x+i*1024,z+j*1024) for x,z in undo(r[3])]); p=p if p.is_valid else p.buffer(0); p=max(shapely.get_parts(p),key=lambda q:q.area); BL.append(dict(t=(i,j),n=n,g=p,st=r[1],shops=0)); n+=1
        if r[0]=='r' and r[1]<8: RD.append((LineString([(x+i*1024,z+j*1024) for x,z in undo(r[5])]),r[3]/10))
for p,st,h in NEW:
    g=Polygon(p); c=g.centroid; t=int(c.x//1024),int(c.y//1024); L=T[t]; m=sum(r[0]=='b' for r in L); X,Z=t[0]*1024,t[1]*1024; o=[]; a=b=0
    for x,z in p: x=round((x-X)*10); z=round((z-Z)*10); o+=[x-a,z-b]; a,b=x,z
    print('new house',[round(g.distance(q['g']),1) for q in BL if q['g'].distance(g)<4],[round(l.distance(g)-w/2,1) for l,w in RD if l.distance(g)<w/2+4]); L.append(['b',st,round(h*10),o]); BL.append(dict(t=t,n=m,g=g,st=st,shops=0))
by={(b['t'],b['n']):b for b in BL}
for t,L in T.items():
    L[:]=[r for r in L if not(r[0]=='s' and r[2] in DROP)]
    for r in L:
        if r[0]=='s': r[2]=RENAME.get(r[2],r[2]); r[1]=KIND.get(r[2],r[1]); by[t,r[3]]['shops']+=1
G=shapely.STRtree([b['g'] for b in BL]); RT=shapely.STRtree([g for g,_ in RD])
for k,n,x,z,w0,d0 in CIVIC+ADD:
    P=Point(x,z); best=None; civ=(k,n,x,z,w0,d0) in CIVIC
    for q in G.query(P.buffer(60)):
        b=BL[q]; g=b['g']; far=g.distance(P)
        if far>(3 if civ else 55) or b['shops'] or b['st'] in(6,10) or not civ and b['st'] in(8,9,11) or g.area<34: continue
        c=list(g.exterior.coords)
        for (ax,az),(bx,bz) in zip(c,c[1:]):
            l=math.hypot(bx-ax,bz-az)
            if l<4.2: continue
            dx,dz=(bx-ax)/l,(bz-az)/l; ox,oz=dz,-dx; mx,mz=(ax+bx)/2,(az+bz)/2
            if g.contains(Point(mx+ox*.3,mz+oz*.3)): ox,oz=-ox,-oz
            o=Point(mx+ox*2.2,mz+oz*2.2)
            if len(G.query(o,predicate='within')): continue
            r=RT.query_nearest(o,all_matches=False)[0]; rd=RD[r][0].distance(o)-RD[r][1]/2; s=max(0,rd)*1.2+far-min(l,w0+2 if civ else 0)
            if best is None or s<best[0]: best=(s,b,mx,mz,dx,dz,ox,oz,l)
    if not best: print('no wall for',n); continue
    s,b,mx,mz,dx,dz,ox,oz,l=best; w=min(w0,l-.5); H=w/2-.12; dd=0
    for d in(d0,d0*.75,d0*.55,4,3,2.4):
        R=Polygon([(mx+dx*a-ox*e,mz+dz*a-oz*e) for a,e in((-H,.12),(H,.12),(H,d),(-H,d))])
        if d<=d0 and b['g'].buffer(.15).contains(R): dd=d; break
    i,j=b['t']; L=T[b['t']]; b['shops']+=1; at=[q for q,r in enumerate(L) if r[0]=='b'][b['n']]+1; L.insert(at,['s',k,n,b['n'],round((mx-i*1024)*10),round((mz-j*1024)*10),round(math.degrees(math.atan2(ox,oz))),round(w*10),round(dd*10),0]); print(n,'->',round(mx),round(mz),'moved',round(math.hypot(mx-x,mz-z)),'m, room',dd)
# Demirciköy holds its market on Mondays; the lists name the village but no street, so it stands on the widest open ground near the headman's office
best=None
for a in range(-150,151,6):
    for b in range(-150,151,6):
        P=Point(-1798+a,831+b); q=min([14]+[BL[m]['g'].distance(P) for m in G.query(P.buffer(14))]+[RD[m][0].distance(P)-RD[m][1]/2 for m in RT.query(P.buffer(20))]); s=q-math.hypot(a,b)*.03
        if best is None or s>best[0]: best=(s,P.x,P.y,q)
_,x,z,q=best; i,j=int(x//1024),int(z//1024); r=RD[RT.query_nearest(Point(x,z),all_matches=False)[0]][0]; w=r.interpolate(r.project(Point(x,z))); T[i,j].append(['p','bazaar',round((x-i*1024)*10),round((z-j*1024)*10),'Demirciköy Pazarı',round(math.degrees(math.atan2(w.x-x,w.y-z)))]); PLACES.append(('bazaar','Demirciköy Pazarı',round(x),round(z))); print('market',round(x),round(z),'open for',round(q),'m')
N=json.load(open(f'{OUT}/names.json')); N=[r for r in N if r[4]==0]; S=[[r[2],-1,round(r[4]/10+i*1024),round(r[5]/10+j*1024),r[1]] for (i,j),L in T.items() for r in L if r[0]=='s']
E=Polygon(list(zip(*[iter(next(r for r in json.load(open(f'{OUT}/index.json')) if r[0]=='e')[1])]*2))); S=[r for r in S if E.contains(Point(r[2],r[3]))]
BUS=[]
for (i,j),L in T.items():
    for r in L:
        if r[0]=='p' and r[1]=='bus' and r[4]: r[4]={'Köyüstü':'Köy Üstü','Gümüşdere Muhtarlık':'Gümüşdere Muhtarlığı','Gümüşdere Muhtarliği':'Gümüşdere Muhtarlığı'}.get(r[4].split(';')[0],r[4].split(';')[0])
        if r[0]=='p' and r[1]=='bus' and r[4] and not any(q[0]==r[4] and math.hypot(q[2]-r[2]/10-i*1024,q[3]-r[3]/10-j*1024)<260 for q in BUS): BUS.append([r[4],-1,round(r[2]/10+i*1024),round(r[3]/10+j*1024),'@bus'])
BUS=[r for r in BUS if E.contains(Point(r[2],r[3]))]
save('names',N+S+[[n,-1,x,z,'@'+k] for k,n,x,z in PLACES if E.contains(Point(x,z))]+BUS); print(len(N),'streets',len(S),'shops',len(PLACES),'places')
for (i,j),L in T.items(): save(f't_{i}_{j}',L)
