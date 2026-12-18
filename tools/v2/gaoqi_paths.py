"""岛北次级铺地。提取现存福建 PBF 里的步道、厂区支路、停车区，均为视觉层。
不把内部车道编入公交、赛车和自动导航，地块细节沿实测的楼外墙放置。
运行 python tools/v2/gaoqi_paths.py，需要 osmium、Shapely 2。
"""
import math,json,osmium
import shapely as sh
from pathlib import Path
from shapely.geometry import Polygon,LineString,box
base=Path(__file__).resolve().parents[2]
data=base/'v2/data'
load=lambda f:json.loads((data/('gaoqi_'+f+'.json')).read_bytes())
land,blocks=load('land'),load('blocks')
def polygon(a):
    return Polygon(a).buffer(0)
island=polygon(land['land'][0]).buffer(-4)
island=island.difference(sh.union_all([polygon(p) for p in land['water']]).buffer(3))
skip=[polygon(p) for k,p in land['zones'] if k in ('aerodrome','railway')]
# 五缘湾专属场景及航站楼，机场前广场采用独立的分层路面。
skip.append(box(6550,-11420,8850,-7970))
for a,b,c,d in [(-727,-412,610,766),(1145,1600,795,1010)]:
    skip.append(Polygon([(3837.7185+r*.78897041+n*.61443119,-11205.083-r*.61443119+n*.78897041)
                         for r,n in [(a,c),(a,d),(b,d),(b,c)]]))
island=island.difference(sh.union_all(skip))
sh.prepare(island)
lots=[(typ,polygon(list(zip(v[::2],v[1::2]))))for typ,_,v in blocks['b']]
protected=[p for _,p in lots]
kerbs=[LineString(p).buffer(w/2+2.8)for _,w,_,_,p,_ in load('roads')['roads']]
for x,z,a in load('yards'):
    s,c=math.sin(a),math.cos(a)
    kerbs.append(Polygon([(x+u*c+v*s,z-u*s+v*c)for u,v in [(-10,0),(10,0),(10,24),(-10,24)]]))
def index(items):
    lookup=sh.STRtree(items)
    def mask(geom):
        return [items[i] for i in lookup.query(geom,predicate='intersects')]
    return mask
built=index(protected)
K=111320*math.cos(math.radians(24.443))
path=base/'raw/osm_north/fujian-latest.osm.pbf'
fp=osmium.FileProcessor(str(path),osmium.osm.NODE|osmium.osm.WAY).with_locations()
fp.with_filter(osmium.filter.EntityFilter(osmium.osm.WAY)).with_filter(osmium.filter.KeyFilter('highway','amenity','aeroway'))
paths=[]
for w in fp:
    if not w.nodes or len(w.nodes)<2:continue
    a=w.nodes[0].location
    if not a.valid() or not(118.07<a.lon<118.22 and 24.509<a.lat<24.58):continue
    t=dict(w.tags)
    if t.get('bridge','no')!='no' or t.get('tunnel','no')!='no' or t.get('indoor') or t.get('level','0')!='0':continue
    ps=[((n.lon-118.09)*K,(24.443-n.lat)*110574) for n in w.nodes]
    if t.get('highway') in ('footway','pedestrian','cycleway','path','steps'):
        if t.get('footway') in ('crossing','sidewalk'):continue
        kind=0
    elif t.get('highway')=='service' and (t.get('service') in ('driveway','parking_aisle','emergency_access') or t.get('access') in ('no','private')):
        kind=1
    else:continue
    line=LineString(ps)
    if not island.intersects(line):continue
    clip=sh.intersection(line,island)
    R=(1.12 if kind==0 else 2.16)
    avoid=built(clip.buffer(R+.5))
    if avoid:clip=clip.difference(sh.union_all(avoid).buffer(R+.5))
    for part in sh.get_parts(clip):
        if part.length<6 or part.geom_type!='LineString':continue
        paths.append([kind,[round(v,2)for q in part.simplify(.18).coords for v in q]])
        kerbs.append(part.buffer(R+.3))
# 将没有内部车道记录的低密度街坊划出门前地坪，按长边、净空与主入口共同确定方向。
kerbs.extend(polygon(r) for r in land['green'])
for x,z,a,k in blocks['street']:
    kerbs.append(box(x-6,z-6,x+6,z+6))
for x,z,h,k in blocks['t']:
    kerbs.append(box(x-1.8,z-1.8,x+1.8,z+1.8))
# 大院内道路常常没有公共导航数据。按厂房主轴寻找能接上外街的直通铺地。
# 这些仅是场景设计。保留独立字段，禁止写入公共路网。
from shapely.affinity import rotate
from shapely.geometry import Point
streets=[LineString(p).buffer(w/2+1) for _,w,_,_,p,_ in load('roads')['roads']]
roadside=index(streets)
hard=protected+kerbs[len(streets):]
nearby=index(hard)
aisles=[]
for typ,ring in land['zones']:
    if typ not in ('commercial','industrial','retail','residential'):continue
    plot=polygon(ring)
    if not (18000<plot.area<450000) or plot.geom_type!='Polygon' or plot.centroid.x<0:continue
    if not island.contains(plot.centroid):continue
    around=roadside(plot.buffer(15))
    if not around:continue
    roads=sh.union_all(around)
    # 沿成片建筑的长向、短向两个方向分别求无障碍区间，尽量延长现有出入口。
    bb=built(plot)
    if len(bb)<3:continue
    angles=[]
    for b in bb:
        (x,y),(u,v)=list(b.minimum_rotated_rectangle.exterior.coords)[:2]
        angles.append((math.atan2(v-y,u-x)*4,min(3200,b.area)))
    heading=math.atan2(sum(math.sin(a)*s for a,s in angles),sum(math.cos(a)*s for a,s in angles))/4
    safe=plot.buffer(9).intersection(island).difference(sh.union_all(nearby(plot.buffer(15))).buffer(3.53))
    if safe.is_empty:continue
    cx,cz=plot.centroid.coords[0]
    rows=[]
    for a in [heading,heading+math.pi/2]:
        tmp=rotate(safe,-a,origin=(cx,cz),use_radians=True)
        xmin,zmin,xmax,zmax=tmp.bounds
        candidates=[]
        for z in range(int(zmin)+3,int(zmax),4):
            for seg in sh.get_parts(tmp.intersection(LineString([(xmin,z),(xmax,z)]))):
                if seg.length<67:continue
                line=rotate(seg,a,origin=(cx,cz),use_radians=True)
                reaches=[roads.distance(Point(pt))<2.8 for pt in line.coords]
                if not any(reaches) or line.intersection(roads).length>line.length*.31:continue
                if line.difference(plot).length>30:continue
                candidates.append((line.length*(1+.42*all(reaches)),z,line))
        picked=[]
        for _,z,line in sorted(candidates,reverse=True,key=lambda c:c[0]):
            if any(line.distance(b)<42 for b in picked):continue
            picked.append(line)
            if len(picked)>=min(4,math.ceil(plot.area/47000)):break
        rows.extend(picked)
    for line in rows:
        aisles.append([round(v,2) for p in line.coords for v in p])
# 先划通道，再找门前铺地。车道边留出取整余量，避免花坛压路。
internal=[LineString(list(zip(v[::2],v[1::2]))).buffer(3.51) for v in aisles]
avoid=index(kerbs+protected+internal)
occupied={}
entries=[]
for typ,b in lots:
    if b.area<125 or b.area>10050 or b.geom_type!='Polygon' or b.centroid.x< -604:continue
    pts=list(sh.geometry.polygon.orient(b).exterior.coords)
    best=sorted(zip(pts,pts[1:]),key=lambda e:-math.dist(*e))
    for (x,z),(X,Z) in best[:4]:
        L=math.hypot(X-x,Z-z)
        if L<12:continue
        u,v=(X-x)/L,(Z-z)/L
        mx,mz=(x+X)/2,(z+Z)/2
        half=min(16,L*.45)
        car=typ in (8,3) or L>20
        depth=10.65 if car else 6.6
        def pt(a,d):return mx+a*u+d*v,mz+a*v-d*u
        q=Polygon([pt(i,j)for i,j in [(-half,.24),(-half,depth),(half,depth),(half,.24)]])
        if not island.contains(q) or avoid(q):continue
        gx,gz=math.floor(mx/50),math.floor(mz/50)
        if any(q.intersects(o) for i in (-1,0,1) for j in (-1,0,1) for o in occupied.get((gx+i,gz+j),[])):continue
        occupied.setdefault((gx,gz),[]).append(q)
        entries.append([round(mx,2),round(mz,2),round(math.atan2(v,-u),5),round(half,2),int(car)])

        break
print('地块内非导航铺地',len(aisles))
print('OSM 步道、服务道、院落铺装',len([p for p in paths if not p[0]]),sum(p[0] for p in paths),len(entries))
(data/'gaoqi_paths.json').write_text(json.dumps({'credit':'© OpenStreetMap contributors ODbL · 3D-GloBFP Che et al. CC BY 4.0','paths':paths,'aisles':aisles,'entries':entries},separators=(',',':')),encoding='utf8')
