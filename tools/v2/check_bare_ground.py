# 全图露底色的地面普查（总策划 2026-12-18）：路、人行道、步道、绿地、水、楼都没盖到的陆地，游戏里是一片灰
# 用法：python tools/v2/check_bare_ground.py   2 米一格粗算，没算地标广场（ctx.plazas）和湖岸描边，会略偏多
import json,glob,os,re
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
CH=256;N=128;s=N/CH
land=json.load(open('v2/data/map.json',encoding='utf-8'))['land']
def rings(p): return p if isinstance(p[0][0],(list,tuple)) else [p]
boxes=[]
for p in land:
    r=rings(p); xs=[q[0] for q in r[0]]; zs=[q[1] for q in r[0]]; boxes.append((min(xs),min(zs),max(xs),max(zs),r))
def ras(polys,x0,z0,n=N):
    tot=Image.new('1',(n,n))
    for p in polys:
        if isinstance(p[0],(int,float)): continue
        r=rings(p)
        if len(r[0])<3: continue
        m=Image.new('1',(n,n)); d=ImageDraw.Draw(m)
        d.polygon([((x-x0)*s,(z-z0)*s) for x,z,*_ in r[0]],fill=1)
        for h in r[1:]:
            if len(h)>2: d.polygon([((x-x0)*s,(z-z0)*s) for x,z,*_ in h],fill=0)
        tot=Image.fromarray(np.asarray(tot)|np.asarray(m))
    return np.asarray(tot)
T=dict(land=0,bare=0); kinds={'贴着绿地':0,'楼与楼之间':0,'路和人行道外面':0,'大片空地':0}; cells=[]
for f in glob.glob('v2/data/c/*.json'):
    i,j=map(int,os.path.basename(f)[:-5].split('_')); x0,z0=i*CH,j*CH
    L=ras([b[4] for b in boxes if b[0]<x0+CH and b[2]>x0 and b[1]<z0+CH and b[3]>z0],x0,z0)
    if not L.any(): continue
    d=json.load(open(f,encoding='utf-8'))
    road=ras(d['car']+d['side']+d['foot'],x0,z0); gr=ras([p for v in d['green'].values() for p in v],x0,z0)
    wat=ras([w[1] for w in d['water']],x0,z0); bl=ras([b['p'] if isinstance(b,dict) else b[0] for b in d['b']],x0,z0) if d['b'] else np.zeros((N,N),bool)
    bare=L&~road&~gr&~wat&~bl; a=(CH/N)**2
    T['land']+=L.sum()*a; T['bare']+=bare.sum()*a
    near=lambda m,r:np.asarray(Image.fromarray(m.astype('uint8')*255).filter(ImageFilter.MaxFilter(r+1|1)))>0   # r 米以内（方框近似）
    k1=bare&near(gr,8); k2=bare&~k1&near(bl,14); k3=bare&~k1&~k2&near(road,10); k4=bare&~k1&~k2&~k3
    for k,m in zip(kinds,(k1,k2,k3,k4)): kinds[k]+=m.sum()*a
    cells.append((k1.sum()*a+k4.sum()*a,i*CH+128,j*CH+128))
print('陆地 %.1f 平方公里，露底色 %.1f 平方公里，占 %.0f%%'%(T['land']/1e6,T['bare']/1e6,100*T['bare']/T['land']))
for k,v in kinds.items(): print(k,'%.2f 平方公里 %.0f%%'%(v/1e6,100*v/T['bare']))
print('贴绿地和大片空地最多的地方',[(x,z,int(a)) for a,x,z in sorted(cells,reverse=True)[:12]])
print('忠仑公园一带',[(x,z,int(a)) for a,x,z in cells if abs(x-5890)<300 and abs(z+4670)<300])
