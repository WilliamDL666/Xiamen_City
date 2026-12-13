"""只读巡检主城所有分块，用本地 Terrarium 高程生成东坪山与万石山的增量层。
运行 python tools/v2/atlas_surface.py。不会重建全城、改变楼号、修改 grid.bin。
"""
from pathlib import Path
import json, math
from collections import Counter
import numpy as np
from PIL import Image,ImageDraw
ROOT=Path(__file__).resolve().parents[2]
D=ROOT/'v2/data'
def read(path):
    return json.loads(path.read_text(encoding='utf8'))
W=read(D/'world.json')
G=W['grid']
old=np.fromfile(D/'grid.bin',dtype='<i2').reshape(G['nz'],G['nx'])/10
l,t,r,b=200,-2300,5300,650
X,Z=np.meshgrid(np.arange(l,r,10),np.arange(t,b,10))
a=old[(Z-G['z0'])//10,(X-G['x0'])//10]
assert a.shape==X.shape
h,w=a.shape
def smooth(v):
    u=np.clip(v,0,1)
    return u*u*(3-2*u)
def fade(x,z,rx,rz):
    return smooth((1-np.hypot((X-x)/rx,(Z-z)/rz))*3.2)
def blur(src,n):
    for i in range(n):
        p=np.pad(src,1,mode='edge')
        src=(4*src+p[1:-1,:-2]+p[1:-1,2:]+p[:-2,1:-1]+p[2:,1:-1])/8
    return src
def uv(pts):
    return [(round((x-l)/10),round((z-t)/10)) for x,z,*_ in pts]
def layer():
    return Image.new('L',(w,h))
roads,guard=layer(),layer()
rd,protect=ImageDraw.Draw(roads),ImageDraw.Draw(guard)
for idx,road in enumerate(W['decks']):
    if idx in (292,293,299,300,301,302,315,333):continue  # 这组山间桥另随地形抬升，保留原离地高度。
    if len(road['p'])>=2:protect.line(uv(road['p']),1,14)
for x,z in uv(W['portals']):protect.ellipse((x-11,z-11,x+11,z+11),1)
n=Counter()
water=[]
report=[]
for i,j,_ in W['chunks']:
    k=f'{i}_{j}'
    d=read(D/'c'/f'{k}.json')
    n.update(blocks=1,buildings=len(d['b']),trees=len(d['t']),roads=len(d['car']),water=len(d['water']))
    area=old[max(0,(j*256-G['z0'])//10):(j*256+256-G['z0'])//10,max(0,(i*256-G['x0'])//10):(i*256+256-G['x0'])//10]
    step=max([np.abs(np.diff(area,axis=ax)).max(initial=0) for ax in (0,1)])
    report.append([i,j,len(d['b']),len(d['t']),len(d['car']),len(d['water']),int((area==2).sum()),round(step,1)])
    if i*256>r or (i+1)*256<l or j*256>b or (j+1)*256<t:continue
    for poly in d['car']:rd.polygon(uv(poly[0]),1)
    for m,(level,poly) in enumerate(d['water']):water.append((k,m,level,poly))
print(dict(n))
print('相邻格高差超过30米的分块（含岸线）',sum(row[-1]>30 for row in report))
raw=ROOT/'raw'/'atlas873'
if raw.is_dir():
    (raw/'blocks.csv').write_text('分区东,分区南,基础楼,树,车行面,水面,标高2米格数,最大相邻高差米\n'+'\n'.join(','.join(map(str,a)) for a in report),encoding='utf-8-sig')
lat=np.radians(24.443-Z/110574)
lon=118.09+X/(111320*math.cos(math.radians(24.443)))
tx=(lon+180)/360*16384
ty=(1-np.arcsinh(np.tan(lat))/math.pi)*8192
dem=np.zeros_like(tx)
for i in range(int(tx.min()),int(tx.max())+1):
    for j in range(int(ty.min()),int(ty.max())+1):
        a0=np.asarray(Image.open(ROOT/f'tools/raw/dem/14_{i}_{j}.png').convert('RGB'),dtype=float)
        values=a0[...,0]*256+a0[...,1]+a0[...,2]/256-32768
        use=(tx>=i)&(tx<i+1)&(ty>=j)&(ty<j+1)
        dem[use]=values[((ty[use]-j)*256).astype(int),((tx[use]-i)*256).astype(int)]
# 在居民区和南麓逐渐回到原标高，保留高架、隧道口以及上李水库水位。
weight=np.maximum(fade(3690,-946,1590,1570),fade(2820,-886,950,1060))
weight*=smooth((4920-X)/520)*smooth((Z+2280)/470)*smooth((585-Z)/525)*smooth((dem-39)/56)
weight*=1-np.maximum(np.array(guard),blur(np.array(guard,dtype=float),42))
target=a+weight*(np.maximum(2,blur(dem,8)*.92+1.2)-a)
# 林地边界过去高差过大，局部柔化，西门、索道和校园不抬升。
ridge=np.maximum(fade(736,-594,535,410),fade(1380,-770,746,772))
target+=ridge*(blur(a,83)-a)
shore=read(D/'shore.json')['lakes']
fixed=a.copy()
pins=layer()
draw=ImageDraw.Draw(pins)
lakeUpdates={}
levels={}
def pin(poly,lvl):
    shape=layer()
    pi=ImageDraw.Draw(shape)
    pi.polygon(uv(poly[0]),1)
    pi.line(uv(poly[0]),1,4)
    use=np.asarray(shape)>0
    fixed[use]=lvl+.64
    draw.bitmap((0,0),shape.point(lambda p:p*255),1)
for no,(lvl,poly) in enumerate(shore):
    x,z=poly[0][0]
    if l<x<r and t<z<b:
        v=uv(poly[0])
        height=np.median([target[j,i] for i,j in v if 0<=i<w and 0<=j<h])
        val=round(float(height)-.64,1) if height>7 else lvl
        levels[no]=val
        pin(poly,val)
        if val!=lvl:lakeUpdates[no]=val
for k,m,level,poly in water:
    if level>=3:
        if poly[0][0][0]>2100:pin(poly,level)
    else:
        x,z=poly[0][0]
        nearest=min(levels,key=lambda no:min((u-x)**2+(v-z)**2 for u,v in shore[no][1][0]))
        if nearest in lakeUpdates:lakeUpdates[k+'_'+str(m)]=levels[nearest]
pinned=np.array(pins)>0
target[pinned]=fixed[pinned]
pad=np.array(guard)>0
outer=(np.minimum.reduce([X-l,r-X,Z-t,b-Z])<35)|pad
asphalt=np.array(roads)>0
# 平滑路槽，控制坡度，避免接缝。水面和保护区不可移动。
near=(weight>.001)|(ridge>.001)|pinned
active=blur(near.astype(float),80)>.03
for _ in range(90):
    NB=[np.roll(target,sg,ax)for ax in [0,1] for sg in [-1,1]]
    avg=sum(NB)*.25
    target+=(avg-target)*np.where(asphalt,.86,.34)
    target[pinned]=fixed[pinned]
    target[outer|(~active)]=a[outer|(~active)]
# 外沿按连续权重衔接，禁止平滑迭代在未处理区切出新的断崖。
taper=np.maximum(smooth(ridge*2.5),smooth(blur(near.astype(float),125)*1.7)*smooth((X-2040)/310))
target=a+(target-a)*taper*smooth((np.minimum.reduce([X-l,r-X,Z-t,b-Z])-30)/180)
target[pinned&(X>2550)&~pad]=fixed[pinned&(X>2550)&~pad]
data=np.rint(target*10).astype('<i2')
delta=data-np.rint(a*10).astype('<i2')
assert np.max(abs(delta[pad]),initial=0)==0
print('净高差',np.abs(np.diff(data.astype(float),axis=1)).max()/10);print('变化格数',np.count_nonzero(delta),'水位',lakeUpdates)
for x,z in [(4020,-1160),(440,-530),(430,-530),(3400,-450),(3900,170),(620,-1020),(285,-1020),(1100,-550)]:
    i,j=uv([(x,z)])[0]
    print((x,z),a[j,i],data[j,i]/10)
out=D/'ridge.bin'
out.write_bytes(delta.tobytes())
(D/'ridge.json').write_text(json.dumps(dict(x=l,z=t,nx=w,nz=h,lakes=lakeUpdates),ensure_ascii=False)+'\n',encoding='utf8')
