"""每栋楼在 CNBH-10m 里的轮廓内中位高度 → raw/cnbh/bld_cnbh.json（地编 2026-12-11）。先跑 cnbh_crop.py。用法：python -P tools/v2/cnbh_bld.py"""
import sys,json,glob,os,numpy as np
sys.path.insert(0,'tools/v2')
from cnbh_lib import CNBH
import shapely
from shapely.geometry import Polygon
C=CNBH()
R=[]
for f in sorted(glob.glob('v2/data/c/*.json')):
    ck=os.path.basename(f)[:-5]
    for i,b in enumerate(json.load(open(f,encoding='utf-8'))['b']):
        try: pg=Polygon(b['p']).buffer(0)
        except Exception: continue
        x0,z0,x1,z1=pg.bounds
        xs,zs=np.meshgrid(np.arange(x0+2.5,x1,5),np.arange(z0+2.5,z1,5))
        xs,zs=xs.ravel(),zs.ravel()
        m=shapely.contains_xy(pg,xs,zs) if len(xs) else np.zeros(0,bool)
        if not m.any(): c=pg.representative_point(); xs,zs=np.array([c.x]),np.array([c.y]); m=np.array([True])
        r,c=C.rc(xs[m],zs[m]); r=r.astype(int); c=c.astype(int)
        ok=(r>=0)&(r<C.h.shape[0])&(c>=0)&(c<C.h.shape[1])
        v=C.h[r[ok],c[ok]]; v=v[~np.isnan(v)]
        R.append((ck,i,b['h'],float(np.median(v)) if len(v) else -1,float(np.percentile(v,90)) if len(v) else -1,len(v)))
json.dump(R,open('raw/cnbh/bld_cnbh.json','w'))
H=np.array([r[2] for r in R]); M=np.array([r[3] for r in R])
ok=M>0
print('楼',len(R),'有 CNBH',int(ok.sum()))
for lo,hi in [(0,10),(10,20),(20,30),(30,45),(45,60),(60,90),(90,200)]:
    s=ok&(H>=lo)&(H<hi); print(f'GBFP {lo}-{hi}',int(s.sum()),'CNBH 中位',round(float(np.median(M[s])),1) if s.any() else '-', '10/90分位',np.percentile(M[s],[10,90]).round(1).tolist() if s.any() else '')
