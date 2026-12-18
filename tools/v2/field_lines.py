"""按主城原有的球场边界拼合切片，通过福建 OSM 的 sport 类型决定场线。需要 Shapely 2 和 osmium。"""
import json
import math
from pathlib import Path
from collections import Counter
import osmium
from shapely.geometry import Polygon,Point
from shapely import union_all
base=Path(__file__).resolve().parents[2]
data=base/'v2/data'
parts=[]
for f in sorted((data/'c').glob('*.json')):
    for outer,*holes in json.loads(f.read_bytes())['green'].get('pitch',[]):
        if len(outer)>2:
            parts.append(Polygon(outer,holes).buffer(0))
fields=union_all(parts)
osm=osmium.FileProcessor(str(base/'raw/osm_north/fujian-latest.osm.pbf'),osmium.osm.NODE|osmium.osm.WAY).with_locations()
osm.with_filter(osmium.filter.EntityFilter(osmium.osm.WAY)).with_filter(osmium.filter.KeyFilter('sport'))
k=math.cos(math.radians(24.443))*111320
names=[]
for w in osm:
    if not w.nodes or len(w.nodes)<4:continue
    loc=w.nodes[0].location
    if not loc.valid() or not 118.05<loc.lon<118.22 or not 24.41<loc.lat<24.54:continue
    p=Polygon([((n.lon-118.09)*k,(24.443-n.lat)*110574) for n in w.nodes])
    names.append((p.centroid,w.tags.get('sport','')))
out=[]
for p in fields.geoms:
    q=p.minimum_rotated_rectangle
    if p.area<68 or p.area<q.area*.8:continue
    a,b,c,d=list(q.exterior.coords)[:4]
    L,W=math.dist(a,b),math.dist(a,d)
    if W>L:L,W,b=W,L,d
    if W<5.5 or L<11 or L>144 or W>95:continue
    x,z=q.centroid.coords[0]
    kind=min(((q.centroid.distance(u),s)for u,s in names if p.contains(u)),default=(0,''))[1]
    if not kind:kind='soccer' if L>42 and W>22 else 'basketball' if L>=20 else 'badminton'
    if kind not in ('tennis','soccer','basketball','volleyball','badminton','football','multi'):continue
    if kind in ('football','multi'):kind='soccer' if L>42 else 'basketball'
    out.append([kind,round(x,2),round(z,2),round(math.atan2(b[1]-a[1],b[0]-a[0]),5),round(L,2),round(W,2)])
print(Counter(f[0] for f in out))
print([f for f in out if f[-1]>38])
(data/'field_lines.json').write_text(json.dumps({'source':'© OpenStreetMap contributors ODbL','fields':sorted(out)},separators=(',',':')),encoding='utf8')
