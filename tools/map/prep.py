# stage 1: everything into the game's frame, terrain, helpers
import pyarrow.parquet as pq, pyarrow as pa, shapely, numpy as np, math, pickle, time
from shapely import STRtree
from scipy import ndimage as nd
T0=time.time(); plat,plon=41.24594,29.03715; e2=.00669438; a=6378137; s2=math.sin(math.radians(plat))**2; ky=math.radians(1)*a*(1-e2)/(1-e2*s2)**1.5; kx=math.radians(1)*a/math.sqrt(1-e2*s2)*math.cos(math.radians(plat))
def T(n): return pq.read_table(f'ovd/{n}.parquet')
seg=T('seg'); sg=shapely.from_wkb(seg['geometry'].to_pylist()); nm=[x['primary'] if x else None for x in seg['names'].to_pylist()]
# direction of the street in front of the garage
EN=lambda A:np.c_[(A[:,0]-plon)*kx,(A[:,1]-plat)*ky]; I=[i for i,n in enumerate(nm) if n=='Kalecik Caddesi']; best=min(I,key=lambda i:sg[i].distance(shapely.Point(plon,plat))); L=shapely.transform(sg[best],EN); d=L.project(shapely.Point(0,0)); p,q0,q1=L.interpolate(d),L.interpolate(max(0,d-14)),L.interpolate(min(L.length,d+14)); th=math.atan2(q1.y-q0.y,q1.x-q0.x); nx,ny=math.sin(th),-math.cos(th)
if nx>0: nx,ny=-nx,-ny
# n points from the street into the lot: that is game -z. x is n turned clockwise
ex,ey=ny,-nx; print('road dir',round(math.degrees(th),1),'n',nx,ny,'x axis',ex,ey,'foot',p.x,p.y)
def G(A): E=EN(A); u=E[:,0]-p.x; v=E[:,1]-p.y; return np.c_[u*ex+v*ey+.6, 19-(u*nx+v*ny)]
def inv(x,z): u=(x-.6)*ex+(19-z)*nx+p.x; v=(x-.6)*ey+(19-z)*ny+p.y; return plon+u/kx, plat+v/ky
tr=lambda g:shapely.transform(g,G)
north=(ey, -ny); print('north in game x,z',north)
D=np.load('dem/dem.npy'); D=np.maximum(D,0)
# heights on a 16 m game grid
c=[G(np.array([[lo,la]]))[0] for lo in(28.93,29.14) for la in(41.02,41.27)]; TS=1024; tx0=math.floor(min(q[0] for q in c)/TS); tx1=math.floor(max(q[0] for q in c)/TS); tz0=math.floor(min(q[1] for q in c)/TS); tz1=math.floor(max(q[1] for q in c)/TS); print('tiles',tx0,tx1,tz0,tz1)
box=shapely.Polygon([c[0],c[1],c[3],c[2]]).buffer(-60)
bld=T('bld'); bg=tr(shapely.make_valid(shapely.from_wkb(bld['geometry'].to_pylist()))); ar=shapely.area(bg); ce=shapely.centroid(bg); cx,cz=shapely.get_x(ce),shapely.get_y(ce)
W=(tx1-tx0+1)*64+1; H=(tz1-tz0+1)*64+1; gx=tx0*TS+np.arange(W)*16.; gz=tz0*TS+np.arange(H)*16.
# built-up density
den=np.zeros((H,W)); np.add.at(den,(np.clip(((cz-gz[0])/16).round().astype(int),0,H-1),np.clip(((cx-gx[0])/16).round().astype(int),0,W-1)),ar/256); den=np.clip(nd.gaussian_filter(den,5)*4,0,1)
raw=nd.gaussian_filter(D,1.3); op=nd.gaussian_filter(nd.grey_opening(nd.median_filter(D,3),7),2.4)
X,Z=np.meshgrid(gx,gz); u=(X-.6)*ex+(19-Z)*nx+p.x; v=(X-.6)*ey+(19-Z)*ny+p.y; lon=plon+u/kx; lat=plat+v/ky; N=256*2**13; px=(lon+180)/360*N-4753*256-.5; py=(1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*N-3062*256-.5
s=lambda A:nd.map_coordinates(A,[py,px],order=1,mode='nearest'); A=s(raw)*(1-den)+s(op)*den; bump=np.maximum(0,s(D)-s(op))*den
wat=T('water'); wg=tr(shapely.make_valid(shapely.from_wkb(wat['geometry'].to_pylist()))); wc=wat['class'].to_pylist()
big=[g for g,k in zip(wg,wc) if k in('ocean','sea','strait','bay') and g.geom_type.endswith('Polygon')]; print('sea polys',len(big),[k for k in set(wc)])
sea=shapely.union_all(shapely.intersection(np.array(big),box.buffer(400))); shapely.prepare(sea); P=shapely.points(X.ravel(),Z.ravel()); isea=shapely.contains(sea,P).reshape(H,W); print('sea share',isea.mean())
A=np.where(isea,0,np.maximum(A,1.3)); d1=nd.distance_transform_edt(~isea)*16; A=np.where(isea,0,np.minimum(A,1.3+np.maximum(0,d1-16)*.55))
g0=nd.map_coordinates(A,[[ (2-gz[0])/16],[(0-gx[0])/16]],order=1)[0]; print('garage ground',g0,'m above the sea')
# level the lot, ease back to the slope
r=np.hypot(np.maximum(0,np.abs(X-.6)-14),np.maximum(0,np.abs(Z-4)-18)); w=np.clip(r/42,0,1); w=w*w*(3-2*w); A=g0+(A-g0)*w
pickle.dump(dict(H=np.round((A)*10).astype(int),g0=float(g0),bump=bump,den=den,gx0=float(gx[0]),gz0=float(gz[0]),t=(tx0,tx1,tz0,tz1),box=box,sea=sea,north=north,frame=(plat,plon,kx,ky,p.x,p.y,ex,ey,nx,ny)),open('bk/terrain.pkl','wb'))
def geo(n):
    t=T(n); return t,tr(shapely.from_wkb(t['geometry'].to_pylist()))
pickle.dump(dict(seg=tr(sg),bld=bg,water=wg,wc=wc),open('bk/geo1.pkl','wb')); o={}
for n in('land','landuse','infra','place','div'): t,g=geo(n); o[n]=g
pickle.dump(o,open('bk/geo2.pkl','wb')); print('done',round(time.time()-T0),'s')
