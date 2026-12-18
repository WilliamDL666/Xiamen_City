"""Generate the north-island roads. Run at the project root with pyosmium and Pillow.
Uses the Geofabrik Fujian extract already in raw/osm_north, no network requests.
Don't change the existing street/map files: racing routes index those arrays directly.
"""
import json
import math
from pathlib import Path
from collections import Counter
from PIL import Image, ImageDraw
import osmium

Z_EDGE = -7960
LON = math.cos(math.radians(24.443))*111320
PBF = Path("raw/osm_north/fujian-latest.osm.pbf")
OUT = Path("v2/data/gaoqi_roads.json")
LEVEL = dict(motorway=1,trunk=1,primary=1,secondary=2,tertiary=3,
             residential=4,unclassified=4,living_street=4,service=5)
MIN_LANES = dict(motorway=3,trunk=3,primary=2,secondary=2,tertiary=1)


def project(p):
    return (round((p.lon-118.09)*LON,2), round((24.443-p.lat)*110574,2))


def extract():
    ways = osmium.FileProcessor(str(PBF),osmium.osm.NODE|osmium.osm.WAY).with_locations()
    ways.with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
    ways.with_filter(osmium.filter.KeyFilter("highway","natural"))
    coast, roads = {}, []
    for way in ways:
        if not way.nodes:
            continue
        p = way.nodes[0].location
        if not p.valid() or not (118 < p.lon < 118.3 and 24.39 < p.lat < 24.64):
            continue
        tags = dict(way.tags)
        if tags.get('natural') == 'coastline':
            path = [project(n.location) for n in way.nodes]
            coast[path[0]] = path
            continue
        kind = tags.get('highway','')
        if kind.removesuffix('_link') not in LEVEL or tags.get('area') == 'yes':
            continue
        if tags.get('access') in ('private','no') or tags.get('motor_vehicle')=='no':
            continue
        if tags.get('service') in ('driveway','parking_aisle','emergency_access'):
            continue
        if tags.get('tunnel','no') not in ('no','false','0'):
            continue
        if tags.get('busway')=='lane' and tags.get('motorcar')=='no':
            continue
        ps = [project(n.location) for n in way.nodes]
        if len(ps)>1 and min(z for x,z in ps)<Z_EDGE:
            roads.append((way.id,tags,ps))
    rings = []
    while coast:
        _,line = coast.popitem()
        while line[0] != line[-1] and line[-1] in coast:
            line.extend(coast.pop(line[-1])[1:])
        if line[0]==line[-1]:
            rings.append(line)
    def area(r):
        return abs(sum(a*d-b*c for (a,b),(c,d) in zip(r,r[1:])))/2
    ring=max(rings,key=area)
    assert 110e6<area(ring)<160e6
    return ring,roads


def classify(tags):
    kind=tags['highway']
    base=kind.removesuffix('_link')
    link=kind!=base
    one=tags.get('oneway','yes' if tags.get('junction')=='roundabout' or kind=='motorway' else 'no')
    direct=one in ('yes','-1','true','1')
    n=1 if link or base in ('service','living_street') else MIN_LANES.get(base,1)*(1 if direct else 2)
    try:
        n=max(1,min(6,int(tags['lanes'].split(';')[0])))
    except (ValueError,KeyError):
        pass
    width=round(3.4*n+1,1)
    if not direct and n==1:
        width=5.6
    level=max(3,LEVEL[base]) if link else LEVEL[base]
    return [level,width,n,int(direct)],one=='-1'


def generate():
    ring,ways=extract()
    # Only retain carriageways within Xiamen Island. Clip exact road crossings on the
    # old boundary; roads along a jetty and inter-island bridges stop at the coast.
    mask=Image.new('1',(20480,9000))
    ImageDraw.Draw(mask).polygon([(x+5100,z+16400) for x,z in ring],fill=1)
    def inside(p):
        x,z=p
        if z > Z_EDGE or not (-5100 < x < 15370 and -16400 < z < -7400):
            return False
        return mask.getpixel((int(x+5100),int(z+16400)))
    def cut(a,b):
        if b[1] > Z_EDGE:
            q=(Z_EDGE-a[1])/(b[1]-a[1])
            p=(round(a[0]+q*(b[0]-a[0]),2), Z_EDGE)
            if inside(p):
                return p
        for _ in range(14):
            mid=((a[0]+b[0])/2,(a[1]+b[1])/2)
            if inside(mid):
                a=mid
            else:
                b=mid
        return tuple(round(x,2) for x in a)
    roads=[]
    for wid,tags,ps in ways:
        meta,reverse=classify(tags)
        if reverse:
            ps.reverse()
        path=[]
        name=tags.get('name:zh',tags.get('name',''))
        # 五缘大桥跨湾处位于海岸线之外，但桥两端都属于岛内公路。
        across=name.startswith("五缘大桥") or (
            tags.get("bridge","no") not in ("0","no") and
            inside(ps[0]) and inside(ps[-1]))
        def emit():
            if len(path)>1 and sum(math.dist(a,b) for a,b in zip(path,path[1:]))>1.3:
                roads.append([*meta,path[:],name])
            path.clear()
        def add(p):
            if not path or math.dist(path[-1],p)>.12:
                path.append(p)
        prev=ps[0]
        has=across or inside(prev)
        if has:
            add(prev)
        for p in ps[1:]:
            now=across or inside(p)
            if now:
                if not has:
                    add(cut(p,prev))
                add(p)
            elif has:
                add(cut(prev,p))
                emit()
            prev,has=p,now
        emit()
    print(len(roads),'ways', sum(len(q[4]) for q in roads),'nodes',Counter(q[0] for q in roads))
    out={'source':'© OpenStreetMap contributors, ODbL; Geofabrik Fujian','edge':Z_EDGE,'roads':roads}
    OUT.write_text(json.dumps(out,separators=(',',':'),ensure_ascii=False),encoding='utf8')


if __name__=='__main__':
    generate()
