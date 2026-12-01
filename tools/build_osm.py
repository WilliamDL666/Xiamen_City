"""把 OpenStreetMap 数据和 AWS 地形高程转成游戏用的 assets/xiamen.json。

用法：python tools/build_osm.py
输入：tools/raw/osm.json（Overpass 导出，out geom）、tools/raw/dem/14_x_y.png（terrarium 高程瓦片）
坐标：以 (24.443N, 118.090E) 为原点，x 向东、z 向南，单位米。
数据版权：© OpenStreetMap contributors（ODbL），高程来自 AWS Terrain Tiles。
"""
import heapq, json, math, os, glob, hashlib
import numpy as np
from PIL import Image
from shapely.geometry import LineString, Polygon, Point, box, MultiPolygon
from shapely.ops import linemerge, split, unary_union
import shapely

ROOT = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(ROOT, 'raw')
OUT = os.path.join(ROOT, '..', 'assets', 'xiamen_osm.json')
LAT0, LON0 = 24.443, 118.090
S, W, N, E = 24.418, 118.050, 24.468, 118.130
KX, KY = math.cos(math.radians(LAT0)) * 111320, 110574


def xy(lon, lat):            # 计算用：x 东、y 北
    return ((lon - LON0) * KX, (lat - LAT0) * KY)


def rnd(key, a, b):          # 按 OSM id 定下来的随机数，每次生成结果一样
    h = int(hashlib.md5(str(key).encode()).hexdigest()[:8], 16) / 0xFFFFFFFF
    return a + (b - a) * h


els = json.load(open(os.path.join(RAW, 'osm.json'), encoding='utf-8'))['elements']
ways = [e for e in els if e['type'] == 'way' and 'geometry' in e]

# ---------- 高程：terrarium 瓦片拼起来，按经纬度双线性取值 ----------
Z = 14
tiles = {}
for f in glob.glob(os.path.join(RAW, 'dem', '*.png')):
    _, x, y = os.path.basename(f)[:-4].split('_')
    a = np.asarray(Image.open(f).convert('RGB'), dtype=np.float64)
    tiles[(int(x), int(y))] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768


def elev(lon, lat):
    n = 2 ** Z
    fx = (lon + 180) / 360 * n
    r = math.radians(lat)
    fy = (1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * n
    tx, ty = int(fx), int(fy)
    px, py = (fx - tx) * 256 - .5, (fy - ty) * 256 - .5
    t = tiles.get((tx, ty))
    if t is None:
        return 0.0
    x0, y0 = int(max(0, min(254, math.floor(px)))), int(max(0, min(254, math.floor(py))))
    ax, ay = min(1, max(0, px - x0)), min(1, max(0, py - y0))
    return float(t[y0, x0] * (1 - ax) * (1 - ay) + t[y0, x0 + 1] * ax * (1 - ay) + t[y0 + 1, x0] * (1 - ax) * ay + t[y0 + 1, x0 + 1] * ax * ay)


# ---------- 陆地：用海岸线（陆地在左手边）把范围框切开，每块按左右投票判陆/海 ----------
x0, y0 = xy(W, S)
x1, y1 = xy(E, N)
B = box(x0, y0, x1, y1)
coast = [LineString([xy(p['lon'], p['lat']) for p in w['geometry']]) for w in ways if w.get('tags', {}).get('natural') == 'coastline']
merged = linemerge(coast)
lines = list(merged.geoms) if hasattr(merged, 'geoms') else [merged]
pieces = list(split(B, unary_union(lines)).geoms)
votes = [0] * len(pieces)
for ln in coast:
    c = list(ln.coords)
    for i in range(0, len(c) - 1, 3):
        (ax_, ay_), (bx_, by_) = c[i], c[i + 1]
        dx, dy = bx_ - ax_, by_ - ay_
        L = math.hypot(dx, dy)
        if L < 1e-6:
            continue
        mx, my = (ax_ + bx_) / 2, (ay_ + by_) / 2
        for k, pc in enumerate(pieces):
            if pc.contains(Point(mx - dy / L * 3, my + dx / L * 3)):
                votes[k] += 1
            elif pc.contains(Point(mx + dy / L * 3, my - dx / L * 3)):
                votes[k] -= 1
land = unary_union([pc for pc, v in zip(pieces, votes) if v > 0]).buffer(0)
land_polys = list(land.geoms) if isinstance(land, MultiPolygon) else [land]
print('陆地块数', len(land_polys), '面积 km²', round(land.area / 1e6, 2))
landp = shapely.prepared.prep(land)
gx, gy = xy(118.0665, 24.4475)              # 鼓浪屿大概的中心
gly = max(land_polys, key=lambda p: -p.distance(Point(gx, gy)) if p.area < 3e6 else -1e9)
glyp = shapely.prepared.prep(gly)


def ring_out(r, tol=2.0):
    r = LineString(r).simplify(tol).coords
    return [[round(x, 1), round(-y, 1)] for x, y in r]   # 输出成 x 东、z 南


# ---------- 高程网格：20 米一格；海里压到 -6，陆地 = 高程 + 1 ----------
CELL = 20
nx_, ny_ = int((x1 - x0) / CELL) + 1, int((y1 - y0) / CELL) + 1
gxs = x0 + np.arange(nx_) * CELL
gys = y1 - np.arange(ny_) * CELL                 # 第 0 行在最北边（z 最小）
GX, GY = np.meshgrid(gxs, gys)
inl = shapely.contains_xy(land, GX, GY)
H = np.zeros_like(GX)
for j in range(ny_):
    for i in range(nx_):
        lon, lat = LON0 + GX[j, i] / KX, LAT0 + GY[j, i] / KY
        H[j, i] = max(elev(lon, lat), 0) + 1.0 if inl[j, i] else -6.0
print('高程网格', nx_, 'x', ny_, '最高', round(H.max(), 1), '米')


def ground(x, y):
    i, j = (x - x0) / CELL, (y1 - y) / CELL
    i0, j0 = int(max(0, min(nx_ - 2, math.floor(i)))), int(max(0, min(ny_ - 2, math.floor(j))))
    a, b = min(1, max(0, i - i0)), min(1, max(0, j - j0))
    return float(H[j0, i0] * (1 - a) * (1 - b) + H[j0, i0 + 1] * a * (1 - b) + H[j0 + 1, i0] * (1 - a) * b + H[j0 + 1, i0 + 1] * a * b)


# ---------- 区域：中山路老城、厦大校园 ----------
oldtown = Polygon([xy(118.068, 24.4535), xy(118.090, 24.4535), xy(118.090, 24.4625), xy(118.068, 24.4625)])
campus = unary_union([Polygon([xy(p['lon'], p['lat']) for p in w['geometry']]) for w in ways
                      if w.get('tags', {}).get('amenity') == 'university' and len(w['geometry']) > 3]).buffer(0)
print('厦大校园面积 km²', round(campus.area / 1e6, 3))

# ---------- 楼 ----------
buildings = []
for w in ways:
    t = w.get('tags', {})
    if 'building' not in t or len(w['geometry']) < 4:
        continue
    poly = Polygon([xy(p['lon'], p['lat']) for p in w['geometry']]).buffer(0)
    if poly.is_empty or poly.area < 25:
        continue
    if isinstance(poly, MultiPolygon):
        poly = max(poly.geoms, key=lambda p: p.area)
    poly = poly.simplify(0.6)
    c = poly.centroid
    if not landp.contains(c):
        continue
    kind, name = t.get('building'), t.get('name', '')
    style = 'city'
    if glyp.contains(c):
        style = 'gly'
    elif campus.contains(c):
        style = 'xmu'
    elif oldtown.contains(c):
        style = 'old'
    if '寺' in name or '南普陀' in name:
        style = 'temple'
    h = None
    try:
        if 'height' in t:
            h = float(t['height'].replace('m', '').strip())
        elif 'building:levels' in t:
            h = float(t['building:levels']) * 3.2
    except ValueError:
        h = None
    if h is None:
        k = w['id']
        if style == 'gly':
            h = rnd(k, 7, 13)
        elif style in ('xmu', 'temple'):
            h = rnd(k, 12, 22)
        elif style == 'old':
            h = rnd(k, 9, 20)
        elif kind in ('house', 'detached', 'shed', 'garage', 'roof', 'hut'):
            h = rnd(k, 4, 9)
        elif kind in ('apartments', 'residential'):
            h = rnd(k, 18, 60)
        elif kind in ('commercial', 'office', 'hotel', 'retail'):
            h = rnd(k, 24, 85)
        else:
            h = rnd(k, 10, 36) if poly.area < 1500 else rnd(k, 14, 50)
    mr = poly.minimum_rotated_rectangle
    rc = list(mr.exterior.coords)
    e1, e2 = (rc[1][0] - rc[0][0], rc[1][1] - rc[0][1]), (rc[2][0] - rc[1][0], rc[2][1] - rc[1][1])
    rect = [round(mr.centroid.x, 1), round(-mr.centroid.y, 1), round(math.hypot(*e1), 1), round(math.hypot(*e2), 1), round(math.atan2(e1[0], -e1[1]), 3)]
    buildings.append({'p': ring_out(poly.exterior.coords, 0.4), 'h': round(h, 1), 'g': round(ground(c.x, c.y), 1),
                      's': style, 'n': name, 'r': rect})
print('楼', len(buildings))

# ---------- 路 ----------
WIDTH = {'motorway': 18, 'trunk': 18, 'primary': 16, 'secondary': 13, 'tertiary': 10, 'unclassified': 8, 'residential': 7,
         'living_street': 6, 'pedestrian': 8, 'service': 4.5, 'primary_link': 8, 'secondary_link': 7, 'tertiary_link': 7}
roads, graph, nodepos, wayname = [], {}, {}, {}
for w in ways:
    t = w.get('tags', {})
    hw = t.get('highway')
    if hw not in WIDTH:
        continue
    pts = [xy(p['lon'], p['lat']) for p in w['geometry']]
    tunnel, bridge = t.get('tunnel') in ('yes', 'building_passage'), t.get('bridge') == 'yes'
    if not tunnel:
        roads.append({'p': [[round(x, 1), round(-y, 1), round(ground(x, y), 1)] for x, y in pts], 'w': WIDTH[hw], 't': hw,
                      'n': t.get('name', ''), 'b': 1 if bridge else 0})
    ids = w['nodes']
    for a, b, pa, pb in zip(ids, ids[1:], pts, pts[1:]):
        nodepos[a], nodepos[b] = pa, pb
        if tunnel:
            continue
        L = math.hypot(pb[0] - pa[0], pb[1] - pa[1])
        nm = t.get('name', '')
        f = 0.25 if nm in ('中山路', '鹭江道', '演武路', '演武大桥') else (0.6 if hw in ('primary', 'secondary', 'trunk') else 2.5)
        graph.setdefault(a, []).append((b, L * f, nm, bridge))
        graph.setdefault(b, []).append((a, L * f, nm, bridge))
print('路', len(roads))


# ---------- 开车路线：中山路东头 → 鹭江道 → 演武路 → 演武大桥东头，Dijkstra ----------
def nodes_named(nm):
    return {a for a, lst in graph.items() for (b, _, n, _) in lst if n == nm}


zs, yw = nodes_named('中山路'), nodes_named('演武大桥')
start = max(zs, key=lambda a: nodepos[a][0])       # 中山路最东
end = max(yw, key=lambda a: nodepos[a][0])         # 演武大桥最东
dist, prev = {start: 0}, {}
pq = [(0, start)]
while pq:
    d, a = heapq.heappop(pq)
    if a == end:
        break
    if d > dist.get(a, 1e18):
        continue
    for b, c, nm, br in graph.get(a, []):
        nd = d + c
        if nd < dist.get(b, 1e18):
            dist[b], prev[b] = nd, (a, nm, br)
            heapq.heappush(pq, (nd, b))
path, a = [], end
while a != start:
    p, nm, br = prev[a]
    path.append((a, nm, br))
    a = p
path.append((start, '中山路', False))
path.reverse()
route = [[round(nodepos[a][0], 1), round(-nodepos[a][1], 1), nm, 1 if br else 0] for a, nm, br in path]
names = []
for r in route:
    if not names or names[-1] != r[2]:
        names.append(r[2])
L = sum(math.hypot(route[i + 1][0] - route[i][0], route[i + 1][1] - route[i][1]) for i in range(len(route) - 1))
print('路线', len(route), '个点', round(L), '米，经过：', names)

# ---------- 水、绿地、山峰 ----------
water, green, pitch, track = [], [], [], []
for w in ways:
    t = w.get('tags', {})
    if len(w['geometry']) < 4 or w['geometry'][0] != w['geometry'][-1]:
        continue
    ring = [xy(p['lon'], p['lat']) for p in w['geometry']]
    if Polygon(ring).area < 80:
        continue
    if t.get('natural') == 'water':
        water.append(ring_out(ring))
    elif t.get('leisure') == 'track':
        track.append(ring_out(ring))
    elif t.get('leisure') == 'pitch':
        pitch.append(ring_out(ring))
    elif t.get('leisure') in ('park', 'garden') or t.get('landuse') in ('grass', 'forest', 'park', 'recreation_ground', 'cemetery') or t.get('natural') in ('wood', 'scrub'):
        green.append(ring_out(ring, 3))
peaks = []
for e in els:
    if e['type'] == 'node' and e.get('tags', {}).get('natural') == 'peak':
        x, y = xy(e['lon'], e['lat'])
        peaks.append([round(x, 1), round(-y, 1), round(ground(x, y), 1), e['tags'].get('name', '')])

# ---------- 地表类型：0 城区硬地、1 绿地山林、2 沙滩（陆地上挨着海的低处） ----------
greenu = unary_union([Polygon([(x, -z) for x, z in r]) for r in green if len(r) > 3]).buffer(0)
MK = np.zeros(H.shape, dtype=np.int8)
MK[shapely.contains_xy(greenu, GX, GY) & inl] = 1
MK[(H > 16) & inl] = 1
sea = ~inl
near = np.zeros_like(sea)
for dj in (-2, -1, 0, 1, 2):
    for di in (-2, -1, 0, 1, 2):
        near |= np.roll(np.roll(sea, dj, 0), di, 1)
MK[inl & near & (H < 4)] = 2
camp = [b for b in buildings if b['s'] == 'xmu']
xmu_c = [round(sum(sum(p[0] for p in b['p']) / len(b['p']) for b in camp) / max(1, len(camp)), 1),
         round(sum(sum(p[1] for p in b['p']) / len(b['p']) for b in camp) / max(1, len(camp)), 1)]

# ---------- 真实店铺（tools/raw/poi.json，Overpass 导出：有名字的商店、餐馆、咖啡、酒店、银行……） ----------
shops = []
pf = os.path.join(RAW, 'poi.json')
if os.path.exists(pf):
    seen = set()
    for e in json.load(open(pf, encoding='utf-8'))['elements']:
        t = e.get('tags', {})
        # 优先中文名；只有英文名的几家按常用中文名对照
        cjk = lambda s: any('一' <= ch <= '鿿' for ch in s or '')
        nm = next((t[k] for k in ('name:zh', 'name:zh-Hans', 'name', 'brand:zh', 'brand') if cjk(t.get(k))), t.get('name') or '')
        nm = {'luckin coffee': '瑞幸咖啡', 'Luckin Coffee': '瑞幸咖啡', 'Millenium Harbour View': '千禧海景酒店', 'Starbucks': '星巴克',
              "McDonald's": '麦当劳', 'KFC': '肯德基', 'Lawson': '罗森', 'FamilyMart': '全家', '7-Eleven': '7-11便利店'}.get(nm.strip(), nm)
        nm = nm.strip().rstrip('·').strip()
        lat, lon = (e.get('lat'), e.get('lon')) if 'lat' in e else (e.get('center', {}).get('lat'), e.get('center', {}).get('lon'))
        if not nm or lat is None:
            continue
        x, y = xy(lon, lat)
        key = (nm, round(x / 30), round(y / 30))
        if key in seen:
            continue
        seen.add(key)
        kind = t.get('amenity') or t.get('tourism') or ('shop' if 'shop' in t else 'other')
        shops.append([round(x, 1), round(-y, 1), nm, kind])
print('店铺', len(shops))

tw = xy(118.0837, 24.43836)
gc = gly.centroid
out = {
    'note': '© OpenStreetMap contributors (ODbL) · 高程：AWS Terrain Tiles',
    'origin': [LAT0, LON0], 'bounds': [round(x0, 1), round(-y1, 1), round(x1, 1), round(-y0, 1)],
    'land': [{'o': ring_out(p.exterior.coords), 'h': [ring_out(i.coords) for i in p.interiors]} for p in land_polys if p.area > 2000],
    'grid': {'x0': round(x0, 1), 'z0': round(-y1, 1), 'cell': CELL, 'nx': nx_, 'nz': ny_, 'h': [int(round(v * 10)) for v in H.ravel()], 'm': [int(v) for v in MK.ravel()]},
    'xmu': xmu_c, 'shops': shops,
    'buildings': buildings, 'roads': roads, 'route': route, 'water': water, 'green': green, 'pitch': pitch, 'track': track, 'peaks': peaks,
    'towers': [round(tw[0], 1), round(-tw[1], 1)], 'gly': [round(gc.x, 1), round(-gc.y, 1)],
}
os.makedirs(os.path.dirname(OUT), exist_ok=True)
json.dump(out, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('写出', OUT, round(os.path.getsize(OUT) / 1e6, 2), 'MB')
