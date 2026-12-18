# 全图灰地面的分区（地编 2026-12-18，总策划：铺全图前先离线排除港口、工地、铁路、机场，老城和城中村配浅色水泥地）
# 出 v2/data/g_zones.json：x = 不铺（保持原样）的多边形，c = 浅色水泥地的多边形；还有一张预览图 docs/img/灰地面/全图分区预览.png
#   x：鼓浪屿整岛（以后单独定）；OSM landuse=industrial（东渡港区、厂区）/ construction / military、码头（名字带「码头」的面，外扩 30 米）、铁路（railway=rail 两边各 12 米）。地图范围里没有机场（机场岛在北边界外）
#   c：中山路老城（build_world.py 的 oldtown 框里，按街区挑楼密、楼小的那些块）；城中村 = 小楼密挨着（占地 < 450 m²、30 米内 ≥ 8 栋、周围中位占地 < 300 m²，和 bld_audit.py 一个标准），外扩 10 米连成片、3000 m² 以上
# 游戏还没用这个文件：等用户看过两处样板、定下铺全图再接进 ground_class.py。用法：python tools/v2/ground_zones.py
import json, math, os, statistics
from shapely.geometry import Polygon, LineString, box, mapping
from shapely.ops import unary_union
from shapely.strtree import STRtree
LAT0, LON0 = 24.443, 118.090; KX, KY = math.cos(math.radians(LAT0)) * 111320, 110574
P = lambda lon, lat: ((lon - LON0) * KX, -(lat - LAT0) * KY)
E = json.load(open('raw/osm3/osm.json', encoding='utf-8'))['elements']; N = {e['id']: e for e in E if e['type'] == 'node'}
def pts(e):
    if e.get('geometry'): return [P(q['lon'], q['lat']) for q in e['geometry']]
    return [P(N[n]['lon'], N[n]['lat']) for n in e.get('nodes', []) if n in N]
X, RAIL = [], []
for e in E:
    if e['type'] != 'way': continue
    t = e.get('tags') or {}; p = pts(e)
    if len(p) < 2: continue
    if t.get('railway') == 'rail': RAIL.append(LineString(p).buffer(12, cap_style=2)); continue
    if len(p) < 4 or p[0] != p[-1]: continue
    g = Polygon(p).buffer(0)
    if t.get('landuse') in ('industrial', 'construction', 'military') or t.get('industrial'): X.append(g)
    elif '码头' in t.get('name', ''): X.append(g.buffer(30))
GLY = unary_union([box(-3700, -1500, -2250, 400), box(-2250, -1150, -1800, 400)])   # 鼓浪屿：小楼密，会被当成城中村；岛上另有讲究，先不铺
x = unary_union(X + RAIL + [GLY])
# 城中村
B = []
for f in os.listdir('v2/data/c'):
    d = json.load(open('v2/data/c/' + f, encoding='utf-8'))
    for b in d['b']:
        r = b['p'] if isinstance(b, dict) else b[0]
        r = r[0] if isinstance(r[0][0], (list, tuple)) else r
        if len(r) > 2:
            g = Polygon([(q[0], q[1]) for q in r]).buffer(0)
            if not g.is_empty: B.append(g)
T = STRtree(B); A = [g.area for g in B]; V = []
for k, g in enumerate(B):
    if A[k] >= 450: continue
    nb = [i for i in T.query(g.centroid.buffer(30)) if B[i].centroid.distance(g.centroid) < 30]
    if len(nb) >= 8 and statistics.median(A[i] for i in nb) < 300: V.append(g)
v = unary_union([g.buffer(10) for g in V]).buffer(-4)
v = unary_union([p for p in getattr(v, 'geoms', [v]) if p.area > 3000])
OLDBOX = box(*P(118.068, 24.4625), *P(118.090, 24.4535))
# 老城按街区收细（12-18 用户定铺全图后）：老城框里被马路围起来的一块块，楼不大（中位占地 < 800 m²、5 栋以上）的街区里，成片小楼外扩 7 米算老城；新小区、公园、操场、大院不算
def oldtown():
    CAR, BL = [], []
    x0, z0, x1, z1 = OLDBOX.bounds
    for i in range(int(x0 // 256) - 1, int(x1 // 256) + 1):
        for j in range(int(z0 // 256) - 1, int(z1 // 256) + 1):
            f = f'v2/data/c/{i}_{j}.json'
            if not os.path.exists(f): continue
            d = json.load(open(f, encoding='utf-8'))
            for q in d['car']:
                r = q if isinstance(q[0][0], (int, float)) else q[0]
                if len(r) > 2: CAR.append(Polygon([(v[0], v[1]) for v in r]).buffer(0))
            for b in d['b']:
                r = b['p'] if isinstance(b, dict) else b[0]; r = r[0] if isinstance(r[0][0], (list, tuple)) else r
                if len(r) > 2: BL.append(Polygon([(v[0], v[1]) for v in r]).buffer(0))
    blocks = OLDBOX.difference(unary_union(CAR).buffer(.5)); TB = STRtree(BL); keep = []
    for g in getattr(blocks, 'geoms', [blocks]):
        if g.area < 300: continue
        bs = [BL[k] for k in TB.query(g) if BL[k].intersects(g)]
        if not bs: continue
        if len(bs) < 5 or statistics.median(b.area for b in bs) >= 800: continue
        sm = unary_union([b.buffer(12) for b in bs if b.area < 1500]).buffer(-5)   # 成片的小楼外扩一圈；空旷的公园、操场留下
        keep.append(sm.intersection(g))
    v = unary_union(keep)
    return unary_union([q for q in getattr(v, 'geoms', [v]) if q.area > 2000])
old = oldtown()
c = unary_union([v, old]).difference(x)
def out(g): return [[[round(q, 1) for xy in r.coords[:-1] for q in xy] for r in (p.exterior, *p.interiors)] for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and p.area > 50]
x = x.simplify(1); c = c.simplify(1)
json.dump({'x': out(x), 'c': out(c)}, open('v2/data/g_zones.json', 'w'), separators=(',', ':'))
W = json.load(open('v2/data/world.json', encoding='utf-8')); n = len(W['chunks']); KB = os.path.getsize('v2/data/g_zones.json') // 1024
gk = sum(os.path.getsize('v2/data/g/' + f) for f in os.listdir('v2/data/g')) / len(json.load(open('v2/data/g/index.json'))) / 16
print(f'不铺 {x.area / 1e6:.1f} km²（港口厂区工地军事 {unary_union(X).area / 1e6:.1f}、铁路 {unary_union(RAIL).area / 1e6:.2f}），水泥地 {c.area / 1e6:.1f} km²（城中村 {len(V)} 栋楼、{v.area / 1e6:.1f} km²；老城 {old.area / 1e6:.2f}），文件 {KB} KB')
print(f'全图 {n} 个地块，按样板每块约 {gk / 1024:.1f} KB 估，铺全图数据约 {n * gk / 1e6:.1f} MB')
# 预览图：灰 = 有地块的地方，红 = 不铺，黄 = 水泥地
from PIL import Image, ImageDraw
b = W['bounds']; S = .1; im = Image.new('RGB', (int((b[2] - b[0]) * S), int((b[3] - b[1]) * S)), (30, 60, 110)); dr = ImageDraw.Draw(im)
for i, j, _ in W['chunks']: dr.rectangle([(i * 256 - b[0]) * S, (j * 256 - b[1]) * S, ((i + 1) * 256 - b[0]) * S, ((j + 1) * 256 - b[1]) * S], fill=(150, 150, 145))
for g, col in ((x, (220, 60, 50)), (c, (240, 200, 70))):
    for p in getattr(g, 'geoms', [g]):
        if p.geom_type == 'Polygon': dr.polygon([((q[0] - b[0]) * S, (q[1] - b[1]) * S) for q in p.exterior.coords], fill=col)
im.save('docs/img/灰地面/全图分区预览.png'); print('预览', im.size)
