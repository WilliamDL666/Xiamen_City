"""从福建 OSM 提取厦门本岛被旧北界截去的部分。根目录运行 python tools/v2/gaoqi_land.py。
© OpenStreetMap contributors · ODbL，经 Geofabrik 福建摘录，与原底图同投影。
"""
from pathlib import Path
import math, json, osmium

src = Path("raw/osm_north/fujian-latest.osm.pbf")
out = Path("v2/data/gaoqi_land.json")
K = 111320 * math.cos(math.radians(24.443))
SEAM = -7960
def project(p):
    return [round((p.lon-118.09)*K, 2), round((24.443-p.lat)*110574, 2)]

def area(r):
    return abs(sum(a*d-b*c for (a,b),(c,d) in zip(r,r[1:]+r[:1])))/2

def contains(p,ring):
    x,z=p
    return sum((b>z)!=(d>z) and x<(c-a)*(z-b)/(d-b)+a
               for (a,b),(c,d) in zip(ring,ring[1:]))%2

def clip(r):
    # 将穿过北界的边截在同一条线上，旧地形南侧不变。
    p=[]
    for a,b in zip(r,r[1:]):
        if a[1]<SEAM:
            p.append(a)
        if (a[1]<SEAM)!=(b[1]<SEAM):
            p.append([round(a[0]+(b[0]-a[0])*(SEAM-a[1])/(b[1]-a[1]),2),SEAM])
    return p

def segments(r):
    # 同一海岸若多次穿过边界，逐段截取，按出入口位置拼成不自交的独立陆块。
    cut=next(i for i,p in enumerate(r) if p[1]>SEAM)
    parts={}
    path=[]
    for p in clip(r[cut:]+r[1:cut+1]):
        path.append(p)
        if p[1]==SEAM and len(path)>1:
            parts[path[0][0]]=path
            path=[]
    print("seam",[(s,line[-1][0]) for s,line in parts.items()])
    east=next(iter(parts))>next(iter(parts.values()))[-1][0]
    while parts:
        s,pts=parts.popitem()
        while True:
            x=pts[-1][0]
            nx=min((k for k in [s,*parts] if k>x),default=None) if east else max((k for k in [s,*parts] if k<x),default=None)
            if nx==s:
                yield pts
                break
            pts+=parts.pop(nx)

def read():
    fp=osmium.FileProcessor(str(src),osmium.osm.NODE|osmium.osm.WAY).with_locations()
    fp.with_filter(osmium.filter.EntityFilter(osmium.osm.WAY)).with_filter(osmium.filter.KeyFilter('natural','water','landuse','leisure','aeroway','place','tourism','man_made'))
    for w in fp:
        if not w.nodes: continue
        p=w.nodes[0].location
        if not p.valid() or not (118<p.lon<118.30 and 24.39<p.lat<24.64): continue
        t=dict(w.tags)
        if p.lat<24.512 and t.get("natural")!="coastline": continue
        yield w.id,t,[project(n.location) for n in w.nodes]

def main():
    data=list(read())
    coasts={tuple(p[0]):p for i,t,p in data if t.get("natural")=="coastline"}
    rings=[]
    while coasts:
        _,q=coasts.popitem()
        r=q.copy()
        while tuple(r[-1]) in coasts:
            r.extend(coasts.pop(tuple(r[-1]))[1:])
        if r[0]==r[-1]: rings.append(r)
    island=max(rings,key=area)
    assert 110e6<area(island)<160e6
    land=list(segments(island))
    islets=[r[:-1] for r in rings if r is not island and -13200<r[0][1]<SEAM and -2100<r[0][0]<11200]
    piers=[p for _,t,p in data if t.get('man_made')=='pier' and 7400<p[0][0]<10300 and -11000<p[0][1]<-8900 and len(p)>1]
    print("island km²",round(area(island)/1e6,3),"add",round(sum(map(area,land))/1e6,3),min(island,key=lambda p:p[1]))
    water,green,zones=[],[],[]
    for i,t,r in data:
        if r[0]!=r[-1] or len(r)<4:continue
        a=t.get('natural')
        if a=='water' or t.get('landuse')=='reservoir': group=water
        elif a in ('wood','scrub','grassland','wetland') or t.get('leisure') in ('park','garden') or t.get('landuse') in ('forest','grass','meadow'):group=green
        elif t.get('aeroway')=='aerodrome' or t.get('landuse') in ('residential','commercial','industrial','retail','village_green','railway','brownfield','construction'):
            q=clip(r)
            if len(q)>2 and area(q)>1500 and contains(q[0],island):zones.append([t.get('aeroway') or t['landuse'],q])
            continue
        else: continue
        q=clip(r)
        if len(q)<3 or area(q)<360 or not contains(q[0],island):continue
        if 'name' in t and area(q)>10000:print(t['name'],q[0],int(area(q)))
        group.append(q)
    res={'land':land,'islets':islets,'piers':piers,'water':water,'green':green,'zones':zones}
    print({k:len(v) for k,v in res.items()})
    out.write_text(json.dumps(res,ensure_ascii=False,separators=(',',':')),encoding='utf8')

if __name__=='__main__':main()
