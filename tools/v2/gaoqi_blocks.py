"""岛北新增地块。根目录执行 python tools/v2/gaoqi_blocks.py。
输入原游戏 3D-GloBFP Che 等 2024 (CC BY 4.0)、Geofabrik 福建 OSM (ODbL)，
及同版 gaoqi_land.json 与 gaoqi_roads.json。依赖 osmium、Pillow、Shapely 2。无需 GDAL。
输出沿用游戏原点、世界米坐标，按分区传给现有 city.buildBuildings。
"""
import itertools
import json
import math
import mmap
import random
import struct
from collections import Counter
from pathlib import Path

import osmium
from PIL import Image, ImageDraw, ImageChops

root = Path(__file__).resolve().parents[2]
base = root/'v2/data'
raw = root/'raw'
K = math.cos(math.radians(24.443))*111320
rng = random.Random(4893)
load = lambda p: json.loads(p.read_text(encoding='utf8'))
land = load(base/'gaoqi_land.json')
roads = load(base/'gaoqi_roads.json')['roads']
W,H = 12700,5800
# 每米一像素。边界预留 1 米用于栅格化时坐标取整。
def px(x,z):
    return round(x+1500),round(z+13600)
def path(p):
    return [px(*q[:2]) for q in p]
def project(lon,lat):
    return round((lon-118.09)*K,1),round((24.443-lat)*110574,1)
def shapes():
    # SHP 主体为未压缩 Polygon，DBF 单列 Height。通过包围盒跳过厦门岛以外的百万条记录。
    shp=next((raw/'gbfp').glob('2274*.shp'))
    with shp.open('rb') as fs,shp.with_suffix('.dbf').open('rb') as fd, \
            mmap.mmap(fs.fileno(),0,access=mmap.ACCESS_READ) as sh, \
            mmap.mmap(fd.fileno(),0,access=mmap.ACCESS_READ) as db:
        h0,stride=struct.unpack_from('<HH',db,8)
        assert db[32:38]==b'Height' and stride==25 and struct.unpack_from('<i',sh,32)[0]==5
        k=100
        while k<len(sh):
            i,length=struct.unpack_from('>ii',sh,k)
            o=k+8
            k=o+length*2
            if length<22:continue
            typ,x0,y0,x1,y1,num,count=struct.unpack_from('<i4dii',sh,o)
            if typ!=5 or not (118.075<x0<118.20 and 24.51497<y0<24.565):continue
            off=h0+(i-1)*stride
            height=float(db[off+1:off+stride])
            parts=(*struct.unpack_from('<'+str(num)+'i',sh,o+44),count)
            for j,m in zip(parts,parts[1:]):
                p=[project(*struct.unpack_from('<dd',sh,o+44+4*num+v*16)) for v in range(j,m-1)]
                if len(p)>2 and signed(p)>0:yield p,height

def signed(p):
    return .5*sum(a*d-b*c for (a,b),(c,d) in zip(p,p[1:]+p[:1]))
def tags():
    ways=osmium.FileProcessor(str(raw/'osm_north/fujian-latest.osm.pbf'),osmium.osm.NODE|osmium.osm.WAY).with_locations()
    ways.with_filter(osmium.filter.EntityFilter(osmium.osm.WAY)).with_filter(osmium.filter.KeyFilter(
        'building','leisure','landuse','natural','man_made','aeroway','railway','highway','waterway'))
    for o in ways:
        if not o.nodes: continue
        p=o.nodes[0].location
        if p.valid() and 118.06<p.lon<118.22 and 24.51<p.lat<24.57:
            yield o.id,dict(o.tags),[project(n.location.lon,n.location.lat) for n in o.nodes]
def limit(a,b,x):
    return max(a,min(b,x))
def clean(p):
    # 仅删除共线和 10 厘米以下的毛刺，不以外包矩形替代真实楼基。
    out=[]
    for a,b in itertools.groupby(p):
        out.append(a)
    if out[-1]==out[0]:out.pop()
    for _ in range(2):
        if len(out)<4:break
        r=[]
        for j,(x,z) in enumerate(out):
            x0,z0=out[j-1];x1,z1=out[(j+1)%len(out)]
            if abs((x1-x0)*(z-z0)-(x-x0)*(z1-z0))>.105*math.hypot(x1-x0,z1-z0):
                r.append((x,z))
        out=r
    return out

# 先清海、湖、机场、跑道、路基与步道，再落楼、货场设备、植被。互不覆盖。
blocked=Image.new('1',(W,H),1)
mask=ImageDraw.Draw(blocked)
use=Image.new('L',(W,H))
zones=ImageDraw.Draw(use)
for p in land['land']:
    mask.polygon(path(p),fill=0);mask.line(path(p),fill=1,width=5)
for p in land['water']:
    mask.polygon(path(p),fill=1);mask.line(path(p),fill=1,width=6)
for p in land['green']:
    zones.polygon(path(p),fill=6)
osm=[]
for i,t,p in tags():
    if len(p)<2:continue
    a=path(p)
    closed=len(p)>3 and p[0]==p[-1]
    if t.get('aeroway') in ('aerodrome','apron','terminal','taxiway','runway'):
        if closed:mask.polygon(a,fill=1)
        mask.line(a,fill=1,width=44 if t.get('aeroway')=='terminal' else 10,joint='curve')
    if t.get('leisure') in ('pitch','track','swimming_pool','golf_course') or t.get('landuse') in ('military','railway') or t.get('natural') in ('wetland','mud','beach'):
        if closed:mask.polygon(a,fill=1)
    if t.get('railway') in ('rail','light_rail') or t.get('waterway') in ('river','canal','stream'):
        mask.line(a,fill=1,width=14)
    if t.get('highway') in ('footway','cycleway','path','steps','pedestrian'):
        mask.line(a,fill=1,width=7)
    if not closed:continue
    z={'industrial':4,'warehouse':4,'residential':2,'commercial':3,'retail':3,'forest':6,'recreation_ground':6,'education':5}.get(t.get('landuse'))
    if z:zones.polygon(a,fill=z)
    if t.get('building') not in (None,'no','roof','construction','shed','storage_tank','bridge'):
        osm.append((p[:-1],t))
for x,z in [(3756,-10387),(5382,-11452)]:
    u,v=px(x,z);mask.ellipse((u-44,v-44,u+44,v+44),fill=1)
for level,w,n,one,p,name in roads:
    a=path(p);r=math.ceil(w/2+3.9)
    mask.line(a,fill=1,width=2*r+1,joint='curve')
    for u,v in (a[0],a[-1]):mask.ellipse((u-r,v-r,u+r,v+r),fill=1)
blocked.paste(1,(0,px(0,-7962)[1],W,H))

def free(p):
    a=path(p)
    xs,zs=zip(*a)
    x,z=min(xs),min(zs);w,h=max(xs)-x+1,max(zs)-z+1
    if x<0 or z<0 or x+w>=W or z+h>=H or h<2 or w<2:return False
    part=blocked.crop((x,z,x+w,z+h))
    if not part.getbbox():return True
    shape=Image.new('1',(w,h));ImageDraw.Draw(shape).polygon([(u-x,v-z) for u,v in a],fill=1)
    return ImageChops.logical_and(part,shape).getbbox() is None

# 西北海天集装箱作业区。沿 OSM 长直岸线向陆侧排布，保留车道和作业间距。
def shore(a,b):
    x=-1024+a*.96245-b*.27145
    z=-8128+a*.27145+b*.96245
    return round(x,1),round(z,1)
def footprint(a,b,w,d):
    return [shore(a+i*w/2,b+j*d/2)for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
def reserve(p):
    if not free(p):return False
    mask.polygon(path(p),fill=1);return True
cranes=[];cargo=[]
for k in range(10):
    z=-64-127*k
    if reserve(footprint(28,z,38,27)):cranes.append(shore(28,z))
for x in range(63,301,17):
    for z in range(-22,-1300,-33):
        if ((-z)//33)%8==4 or x in (148,250):continue
        if reserve(footprint(x,z,13.4,27.5)):cargo.append([*shore(x,z),rng.randrange(1,5)])

# 使用高程数据打底。在局部道路边缘收窄越界的实测楼基，完全重叠时舍弃。
blocks=[];counts=Counter()
def add(p,h,extra=None):
    area=signed(p)
    if abs(area)<34 or abs(area)>32500:return
    if area<0:p=p[::-1]
    p=clean(p)
    if len(p)<3:return
    x=sum(u for u,v in p)/len(p);z=sum(v for u,v in p)/len(p)
    a,c=px(x,z)
    if not (0<=a<W and 0<=c<H) or blocked.getpixel((a,c)):return
    if not reserve(p):
        for k in (.935,.81,.66):
            scaled=[(round(x+(u-x)*k,1),round(z+(v-z)*k,1)) for u,v in p]
            if k*k*abs(area)>33 and reserve(scaled):
                p=scaled;break
        else:return
    zone=use.getpixel((a,c))
    kind=(extra or {}).get('building')
    if kind in ('school','university','college'):zone=5
    if kind in ('commercial','office','hotel','retail'):zone=3
    if kind in ('industrial','warehouse'):zone=4
    if x<300 and z>-10300 and h<35:zone=4
    if zone==4 and abs(area)>420 and h<28:style=8
    elif h>=47:style=3 if zone==3 or h>110 else 2
    elif zone==5:style=6
    elif zone==3 and h>20:style=3
    elif zone==2 or h>27:style=2
    elif h>13:style=1
    elif zone==6 and abs(area)<310:style=5
    else:style=0
    h=round(limit(3.4,184,h),1)
    blocks.append([style,h,[n for point in p for n in point]])
    counts[style]+=1

deferred=[]
for p,h in shapes():
    n=len(blocks)
    add(p,h)
    if len(blocks)==n:deferred.append((p,h))
measured=len(blocks)
for p,t in osm:
    try:h=float(t['height']) if 'height' in t else float(t.get('building:levels',3))*3.3
    except ValueError:h=9.9
    add(p,h,t)

# 预留两个航站楼陆侧停车场。机场模型单独铺地、分车位及引导车流。
for a,b,c,d in [(-727,-412,610,766),(1145,1600,795,1010)]:
    mask.polygon(path([(3837.7185+r*.78897041+n*.61443119,-11205.083-r*.61443119+n*.78897041)
                       for r,n in [(a,c),(a,d),(b,d),(b,c)]]),fill=1)

# 复核近路口被整栋剔除的原始图斑。只截短侵入预留区的一端，不把楼搬到邻地。
# 先保留完整的测绘楼、OSM 楼、绿地和全部交通设施。切后保留面积至少一半。
import shapely
from shapely.geometry import Polygon
from shapely.affinity import rotate
from shapely.geometry.polygon import orient
def trim(p,h):
    area=signed(p)
    if not 68<area<32500:return
    a=path(p)
    xs,zs=zip(*a)
    l,t,r,b=min(xs),min(zs),max(xs)+1,max(zs)+1
    if l<1 or t<1 or r>=W or b>=H:return
    part=blocked.crop((l,t,r,b))
    if part.getextrema()[0]:return
    shape=Image.new('1',part.size)
    ImageDraw.Draw(shape).polygon([(u-l,v-t) for u,v in a],fill=1)
    if sum(ImageChops.logical_and(part,shape).histogram()[1:])>.48*area:return
    if ImageChops.logical_and(use.crop((l,t,r,b)).point(lambda i:255 if i==6 else 0,'1'),shape).getbbox():return
    orig=Polygon(p)
    if not orig.is_valid:return
    # 沿楼体最长边建立局部坐标系。占用像素投影的四个边界限定可保留的矩形。
    (x,z),(u,v)=max(zip(p,p[1:]+p[:1]),key=lambda a:math.dist(*a))
    angle=math.atan2(v-z,u-x)
    q=rotate(orig,-angle,origin=(x,z),use_radians=True)
    a,b,c,d=q.bounds
    occ=ImageChops.logical_and(part,shape)
    cs,sn=math.cos(angle),math.sin(angle)
    pixels=occ.load()
    pts=[((i+l-1500-x)*cs+(j+t-13600-z)*sn+x,(j+t-13600-z)*cs-(i+l-1500-x)*sn+z)
         for j in range(occ.height) for i in range(occ.width) if pixels[i,j]]
    if not pts:return
    for _ in range(4):
        if not pts:break
        choices=[]
        for dir in range(4):
            near=[]
            for i,j in pts:
                ds=i-a,c-i,j-b,d-j
                if ds[dir]==min(ds):near.append(ds[dir])
            if near:choices.append((len(near)/(max(near)+1.6),dir,max(near)+1.6))
        _,side,cut=max(choices)
        if side==0:a+=cut
        elif side==1:c-=cut
        elif side==2:b+=cut
        else:d-=cut
        if min(c-a,d-b)<5:return
        pts=[(i,j) for i,j in pts if a-1.45<i<c+1.45 and b-1.45<j<d+1.45]
    fit=q.intersection(shapely.box(a,b,c,d))
    if fit.geom_type!='Polygon' or fit.area<max(38,area*.51):return
    f=rotate(fit,angle,origin=(x,z),use_radians=True)
    out=[(round(i,1),round(j,1))for i,j in orient(f).exterior.coords[:-1]]
    if free(out) and free(clean(out)):add(out,h)
basecount=len(blocks)
for p,h in deferred:trim(p,h)
print('OSM建筑补充',basecount-measured,'道路边界复核',len(deferred),'保留原址楼体',len(blocks)-basecount)
# 临街布置路灯、花池、公共候车亭和便民小铺。每处完整占地先过道路、建筑、海岸、机场掩膜。
street=[]
for level,w,n,one,p,name in roads:
    if w<6:continue
    for (x,z),(u,v) in zip(p,p[1:]):
        L=math.hypot(x-u,z-v)
        if L<23:continue
        for j in range(max(1,round(L/39))):
            f=(j+.48)/max(1,round(L/39))
            for side in [-1,1]:
                if w<10 and j%2!=(side+1)//2:continue
                c=(u-x)*side/L;s=(z-v)*side/L
                m=x+(u-x)*f;l=z+(v-z)*f
                def coord(dx,d):
                    return round(m+dx*c-(w*.5+d)*s,1),round(l-dx*s-(w*.5+d)*c,1)
                def place(k,d,W,D):
                    if reserve([coord(i*W/2,d+h*D/2)for i,h in [(-1,-1),(-1,1),(1,1),(1,-1)]]):
                        street.append([*coord(0,d),round(math.atan2(s,c),4),k])
                        return True
                zone=px(*coord(0,20))
                if not (1<=zone[0]<W-1 and 1<=zone[1]<H-1):continue
                typ=use.getpixel(zone)
                if not place(0,6.4,2.3,2.3):continue
                if typ in (4,6) or m<250 or level<=1:
                    place(1,14,19,3)
                elif rng.random()<(.49 if typ in (2,3) else .22):
                    if not place(3,22,23,13):place(1,14,17,3)
                else:place(2 if rng.random()<.18 else 1,14,17,4)
print('路边设施',Counter(q[3]for q in street))
# 用相同掩膜筛选实景绿地与沿路行道树。近海湿地区保留低矮粉白芦苇。
trees=[]
def grow(x,z,h,k):
    a,c=px(x,z);r=math.ceil(h*.34+.8)
    if not(r<a<W-r and r<c<H-r) or blocked.getpixel((a,c)):return
    if blocked.crop((a-r,c-r,a+r+1,c+r+1)).getbbox():return
    trees.append([int(round(x)),int(round(z)),round(h,1),k])
    mask.ellipse((a-r,c-r,a+r,c+r),fill=1)
for level,w,n,one,p,name in roads:
    if w<6:continue
    # 依据道路走向留出树冠净空。对角街道的 1 米网格安全距更宽，不能只按正轴算。
    palm=level<3 and (not name or any(k in name for k in ('五缘','环岛','高崎','机场','金山','枋钟')))
    for a,b in zip(p,p[1:]):
        x,z=a[:2];dx,dz=b[0]-x,b[1]-z
        L=math.hypot(dx,dz)
        if L<9:continue
        for j in range(max(1,round(L/11))):
            u=(j+.36)/max(1,round(L/11))
            d=w/2+10.63
            for k in [-d,d]:
                grow(x+u*dx+dz*k/L,z+u*dz-dx*k/L,rng.uniform(6.4,9.3),1 if palm else 2 if j%9==3 else 0)
for p in land['green']:
    xs,zs=zip(*p)
    x0,z0=min(xs),min(zs)
    area=abs(signed(p))
    local=Image.new('1',(math.ceil(max(xs)-x0)+3,math.ceil(max(zs)-z0)+3))
    ImageDraw.Draw(local).polygon([(round(x-x0),round(z-z0))for x,z in p],fill=1)
    for _ in range(min(7200,round(area/91))):
        u=rng.randrange(local.width);v=rng.randrange(local.height)
        if not local.getpixel((u,v)):continue
        x,z=x0+u,z0+v
        reed=x>7000 and z>-9700 and rng.random()<.33
        grow(x,z,rng.uniform(1,1.67) if reed else rng.uniform(5.4,10),3 if reed else (2 if rng.random()<.14 else 0))
# 配合绿地和居住街坊散布成簇乔木，留出门前空间。
for _ in range(5400):
    x,z=rng.randrange(340,10530),rng.randrange(-12700,-7980)
    if use.getpixel(px(x,z))==4:continue
    for i in range(6):
        grow(x+rng.randrange(-24,25),z+rng.randrange(-21,22),rng.uniform(5.8,10.2),2 if i==4 else 0)
out=base/'gaoqi_blocks.json'
out.write_text(json.dumps({'credit':'3D-GloBFP © Che et al. 2024 CC BY 4.0 · © OpenStreetMap contributors ODbL',
    'b':blocks,'t':trees,'cranes':cranes,'cargo':cargo,'street':street},ensure_ascii=False,separators=(',',':')),encoding='utf8')
print('图幅原建筑',measured,'OSM补楼',basecount-measured,'分类',counts,'植被',len(trees),'岸桥',len(cranes),'箱组',len(cargo),'字节',out.stat().st_size)
