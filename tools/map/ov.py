import requests,re,io,struct,sys,concurrent.futures as cf,threading,time
import pyarrow.parquet as pq, pyarrow as pa
B='https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/'; REL='release/2026-12-16.0/'
loc=threading.local()
def S():
    if not hasattr(loc,'s'): loc.s=requests.Session()
    return loc.s
def files(t):
    x=S().get(B+'?list-type=2&prefix='+REL+t+'/',timeout=30).text
    return list(zip(re.findall('<Key>(.*?)</Key>',x),map(int,re.findall(r'<Size>(\d+)</Size>',x))))
def rng(k,a,b,tries=5):
    for i in range(tries):
        try:
            r=S().get(B+k,headers={'Range':f'bytes={a}-{b-1}'},timeout=120)
            if r.status_code in(200,206) and len(r.content)==b-a: return r.content
        except Exception as e: err=e
        time.sleep(1+i)
    raise IOError((k,a,b))
class RF(io.RawIOBase):
    def __init__(s,k,n): s.k=k; s.n=n; s.p=0; s.c={}
    def readable(s): return True
    def seekable(s): return True
    def seek(s,o,w=0): s.p=o if w==0 else s.p+o if w==1 else s.n+o; return s.p
    def tell(s): return s.p
    def read(s,n=-1):
        if n<0: n=s.n-s.p
        a=s.p; b=min(s.n,a+n)
        for (x,y),d in s.c.items():
            if x<=a and b<=y: s.p=b; return d[a-x:b-x]
        d=rng(s.k,a,b); s.c[(a,b)]=d
        if len(s.c)>40: s.c.pop(next(iter(s.c)))
        s.p=b; return d
    def readinto(s,b): d=s.read(len(b)); b[:len(d)]=d; return len(d)
def foot(f):
    k,n=f; t=rng(k,n-8,n); return struct.unpack('<I',t[:4])[0]
if __name__=='__main__':
    for t in sys.argv[1:]:
        F=files(t); T=time.time(); print(t,[round(foot(f)/1e6,2) for f in F[:3]],round(time.time()-T,1),'s')
