import sys,time,concurrent.futures as cf
from ov import *
import pyarrow.compute as pc
t,out=sys.argv[1],sys.argv[2]; cols=sys.argv[3].split(',') if len(sys.argv)>3 else None
X0,Y0,X1,Y1=28.93,41.02,29.14,41.27
def bbs(md):
    ix={md.schema.column(i).path:i for i in range(len(md.schema))}; I=[ix['bbox.'+c] for c in('xmin','xmax','ymin','ymax')]; r=[]
    for g in range(md.num_row_groups):
        G=md.row_group(g); s=[G.column(i).statistics for i in I]
        if s[0].min<=X1 and s[1].max>=X0 and s[2].min<=Y1 and s[3].max>=Y0: r.append(g)
    return r
def one(f):
    k,n=f; L=foot(f); d=rng(k,n-8-L,n); rf=RF(k,n); rf.c[(n-8-L,n)]=d; pf=pq.ParquetFile(pa.PythonFile(rf,'r')); g=bbs(pf.metadata); T=[]
    for i in g:
        q=pf.read_row_group(i,columns=cols); b=q['bbox'].combine_chunks(); m=pc.and_(pc.and_(pc.less_equal(b.field('xmin'),X1),pc.greater_equal(b.field('xmax'),X0)),pc.and_(pc.less_equal(b.field('ymin'),Y1),pc.greater_equal(b.field('ymax'),Y0))); q=q.filter(m)
        if len(q): T.append(q)
    return len(g),T
T0=time.time(); F=files(t); R=[]; ng=0
with cf.ThreadPoolExecutor(12) as ex:
    for g,T in ex.map(one,F): ng+=g; R+=T
q=pa.concat_tables(R,promote_options='permissive'); pq.write_table(q,f'ovd/{out}.parquet'); print(t,len(F),'files',ng,'groups',len(q),'rows',round(time.time()-T0),'s')
