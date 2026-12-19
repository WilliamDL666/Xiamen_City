"""1:1 厦门样板区：把 3D-GloBFP 楼（带高度）+ OSM 路/水/绿地/店 + 高程，切成 256 米一块给 v2 引擎用。

用法：python tools/v2/build_world.py
  ⚠ 2026-12-10 北扩以后不要直接重跑覆盖 v2/data：整个重跑会把全城列表（高架、车道、绿化带）的序号打乱，deck_noise / deck_meta / med_fix / metro_pads 都是按序号对的。
    要重建就先 BW_OUT=草稿目录 跑，再用 tools/v2/north_merge.py 旧数据 草稿目录 输出目录 拼（旧范围原样、序号不动），再跑 deck_meta.py / deck_noise.py / night_outline.py。
输入：raw/gbfp/*.shp（3D-GloBFP，CC BY 4.0）、raw/osm2/osm.json（Overpass，ODbL）、
      tools/raw/osm.json（只取海岸线）、tools/raw/dem/14_x_y.png（terrarium 高程）
输出：v2/data/world.json（范围、地形网格、地标线）、v2/data/c/{i}_{j}.json（每块的楼、路面、人行道、标线、绿地、树、灯）、v2/data/poi.json
坐标：原点 (24.443N, 118.090E)，x 东、z 南，单位米（和旧版 assets/xiamen_osm.json 一致）。
"""
import json, math, os, glob, hashlib, random
import numpy as np
from PIL import Image
import shapefile
import shapely
from shapely.geometry import LineString, Polygon, Point, box, MultiPolygon, GeometryCollection
from shapely.ops import linemerge, split, unary_union
from shapely.affinity import rotate as srotate, translate as stranslate

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.environ.get('BW_OUT') or os.path.join(ROOT, 'v2', 'data')   # 2026-12-10 北扩：可以用环境变量 BW_OUT 指到草稿目录
LAT0, LON0 = 24.443, 118.090
KX, KY = math.cos(math.radians(LAT0)) * 111320, 110574
S, W, N, E = 24.425, 118.050, 24.515, 118.200          # 2026-12-10 北边界 24.500 → 24.515（SM 城市广场一带进地图）；厦门岛南半边（中山路、鹭江道、厦大、鼓浪屿、筼筜湖、莲坂、曾厝垵、会展中心）
OSMDIR = 'osm_north'                                   # osm3 + 北扩那一条（tools/v2/osm_pbf_strip.py 从 Geofabrik 福建包裁的）
CH = 256                                               # 一块 256 米


def P(lon, lat):              # → 游戏坐标 (x 东, z 南)
    return ((lon - LON0) * KX, -(lat - LAT0) * KY)


def rnd(key):
    return int(hashlib.md5(str(key).encode()).hexdigest()[:8], 16) / 0xFFFFFFFF


X0, Z1 = P(W, S)
X1, Z0 = P(E, N)
BOX = box(X0, Z0, X1, Z1)
print('范围 x', round(X0), round(X1), 'z', round(Z0), round(Z1))

# ---------- 高程 ----------
Zt = 14
tiles = {}
for f in glob.glob(os.path.join(ROOT, 'tools', 'raw', 'dem', '*.png')):
    _, tx, ty = os.path.basename(f)[:-4].split('_')
    a = np.asarray(Image.open(f).convert('RGB'), dtype=np.float64)
    tiles[(int(tx), int(ty))] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768


def elev_ll(lon, lat):
    n = 2 ** Zt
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


# ---------- 陆地：旧导出里的海岸线（范围更大）把框切开，左手边是陆地 ----------
old = json.load(open(os.path.join(ROOT, 'tools', 'raw', 'osm.json'), encoding='utf-8'))['elements']
els = json.load(open(os.path.join(ROOT, 'raw', OSMDIR, 'osm.json'), encoding='utf-8'))['elements']
bx0, bz1 = P(W - .006, S - .006)
bx1, bz0 = P(E + .006, N + .006)
BIGB = box(bx0, bz0, bx1, bz1)
coast = {}
for w in old + els:
    if w.get('type') == 'way' and w.get('tags', {}).get('natural') == 'coastline' and 'geometry' in w:
        coast[w['id']] = LineString([P(p['lon'], p['lat']) for p in w['geometry']])
coast = list(coast.values())
pieces = list(split(BIGB, unary_union(linemerge(coast))).geoms)
votes = [0] * len(pieces)
for ln in coast:
    c = list(ln.coords)
    for i in range(0, len(c) - 1, 2):
        (ax_, az_), (bx_, bz_) = c[i], c[i + 1]
        dx, dz = bx_ - ax_, bz_ - az_
        L = math.hypot(dx, dz)
        if L < 1e-6:
            continue
        mx, mz = (ax_ + bx_) / 2, (az_ + bz_) / 2
        # 原坐标 (x 东, y 北) 里陆地在左手；换成 z 朝南后，陆地那一侧是 (mx+dz, mz-dx)
        lx, lz = mx + dz / L * 3, mz - dx / L * 3
        rx, rz = mx - dz / L * 3, mz + dx / L * 3
        for k, pc in enumerate(pieces):
            if pc.contains(Point(lx, lz)):
                votes[k] += 1
            elif pc.contains(Point(rx, rz)):
                votes[k] -= 1
land = unary_union([pc for pc, v in zip(pieces, votes) if v > 0]).buffer(0)
landp = shapely.prepared.prep(land)
print('陆地 km²', round(land.area / 1e6, 2))
glyc = Point(*P(118.0665, 24.4475))
lp = list(land.geoms) if isinstance(land, MultiPolygon) else [land]
gly = min([p for p in lp if p.area < 3e6], key=lambda p: p.distance(glyc))
glyp = shapely.prepared.prep(gly.buffer(20))

# ---------- 地形网格 10 米 ----------
CELL = 10
gx0, gz0 = math.floor(X0 / CELL) * CELL - 40, math.floor(Z0 / CELL) * CELL - 40
GNX, GNZ = int((X1 + 40 - gx0) / CELL) + 1, int((Z1 + 40 - gz0) / CELL) + 1
GX, GZ = np.meshgrid(gx0 + np.arange(GNX) * CELL, gz0 + np.arange(GNZ) * CELL)
inl = shapely.contains_xy(land, GX, GZ)
H = np.zeros(GX.shape)
for j in range(GNZ):
    for i in range(GNX):
        lon, lat = LON0 + GX[j, i] / KX, LAT0 - GZ[j, i] / KY
        H[j, i] = max(elev_ll(lon, lat), 0) * .92 + 1.2 if inl[j, i] else -5.0
# 海边一格：陆地压到 1.2，免得高程瓦片把海岸抹成斜坡
sea = ~inl
near = np.zeros_like(sea)
for dj in (-1, 0, 1):
    for di in (-1, 0, 1):
        near |= np.roll(np.roll(sea, dj, 0), di, 1)
H[inl & near] = np.minimum(H[inl & near], 1.4)
print('地形网格', GNX, 'x', GNZ, '最高', round(H.max(), 1))

# ---------- 地形重做：城区地面统一一个水平面，只有山保留起伏 ----------
# 原来直接用高程瓦片：瓦片把楼顶也算进了地面，城区到处是几米到十几米的鼓包和坑（地标、室内常被地面顶穿）。
# 现在：陆地一律 BASE_H；只有 OSM 林地 / 山林公园里、高程明显高出平地的地方（万石山、仙岳山、鼓浪屿日光岩、五老峰……）照高程留着，边上平滑过渡；
#       沙滩从平地斜着入海；桥和高架照旧按 OSM 节点从落地点 5.5% 爬坡（下面「桥和高架的高度」），所以只有上高架的地方有坡。
BASE_H = 2.0
RAW_H = H.copy()
def _blur(a, r):              # 盒式模糊做 3 遍 ≈ 高斯；r 为格数
    a = a.astype(np.float64)
    for _ in range(3):
        for ax in (0, 1):
            pad = [(r + 1, r) if k == ax else (0, 0) for k in range(2)]
            c = np.cumsum(np.pad(a, pad, mode='edge'), axis=ax); n = a.shape[ax]
            a = (np.take(c, np.arange(2 * r + 1, n + 2 * r + 1), axis=ax) - np.take(c, np.arange(0, n), axis=ax)) / (2 * r + 1)
    return a
def _dilate(m):
    o = m.copy()
    for dj in (-1, 0, 1):
        for di in (-1, 0, 1):
            o |= np.roll(np.roll(m, dj, 0), di, 1)
    return o
_HILLT = lambda t: t.get('natural') in ('wood', 'scrub', 'heath', 'bare_rock', 'grassland', 'cliff', 'peak') or t.get('landuse') in ('forest', 'meadow') or t.get('leisure') in ('park', 'garden', 'nature_reserve')
_hp, _bp = [], []
for e in els:
    t = e.get('tags', {})
    isb = t.get('natural') == 'beach'
    if not (_HILLT(t) or isb): continue
    pgs = []
    try:
        if e.get('type') == 'way' and 'geometry' in e and len(e['geometry']) > 3 and e['geometry'][0] == e['geometry'][-1]:
            pgs = [Polygon([P(q['lon'], q['lat']) for q in e['geometry']]).buffer(0)]
        elif e.get('type') == 'relation':
            ls = [LineString([P(q['lon'], q['lat']) for q in m['geometry']]) for m in e.get('members', []) if m.get('role') == 'outer' and len(m.get('geometry') or []) > 1]
            if ls: pgs = list(shapely.ops.polygonize(linemerge(ls)))
    except Exception: pgs = []
    (_bp if isb else _hp).extend(g for g in pgs if g.area > 50)
_HU = unary_union(_hp).buffer(0) if _hp else Polygon()
_ing = shapely.contains_xy(_HU, GX, GZ) & inl
_hill = _ing & (RAW_H > BASE_H + 8)                       # 林地里高出平地 8 米以上才算山
_w = _blur(_hill, 2); _w[_w < .02] = 0; _w = np.clip(_w * 1.6, 0, 1)
Hn = BASE_H + _w * np.clip(RAW_H - BASE_H, 0, None)
# 沙滩：离海越近越低，40 米内从平地降到 0.3 米
_dsea = np.full(H.shape, 1e9); _fr = ~inl; _seen = _fr.copy()
for k in range(1, 6):
    _g = _dilate(_fr) & ~_seen; _dsea[_g] = k * CELL; _seen |= _g; _fr = _g
if _bp:
    _inb = shapely.contains_xy(unary_union(_bp).buffer(15), GX, GZ) & inl
    Hn = np.where(_inb, np.minimum(Hn, .3 + (BASE_H - .3) * np.clip(_dsea / 40, 0, 1)), Hn)
H = np.where(inl, Hn, -5.0)
H[inl & near] = np.minimum(H[inl & near], BASE_H)
print('地形重做：平地', BASE_H, '米；保留起伏的山格', int((_w > .05).sum()), '；沙滩块', len(_bp), '；最高', round(H.max(), 1))


def ground(x, z):
    i, j = (x - gx0) / CELL, (z - gz0) / CELL
    i0, j0 = int(max(0, min(GNX - 2, math.floor(i)))), int(max(0, min(GNZ - 2, math.floor(j))))
    a, b = min(1, max(0, i - i0)), min(1, max(0, j - j0))
    return float(H[j0, i0] * (1 - a) * (1 - b) + H[j0, i0 + 1] * a * (1 - b) + H[j0 + 1, i0] * (1 - a) * b + H[j0 + 1, i0 + 1] * a * b)


ways = [e for e in els if e['type'] == 'way' and 'geometry' in e]
# D6 路网核对（地编，对照高德地图 2026-11-30）：世茂海峡大厦外面一圈环路 + 东北边接进来的进出车道，OSM 标的是 service（服务车道），
#    按 4.2 米细线画，游戏里看着像楼边没有公路；高德地图上是正常的双车道道路（商场正门、3 号入口都开在这圈路上）→ 按 tertiary（双车道街道）画
ROADFIX = {1459712637: 'tertiary', 911417985: 'tertiary'}
for w in ways:
    if w['id'] in ROADFIX and 'highway' in w.get('tags', {}): w['tags'] = dict(w['tags'], highway=ROADFIX[w['id']])
# 八市封路（地编 12-10，总策划）：八市是马路市场、不走车——营平路、古营路整条，开禾路南段（八市那段，第 7 个点 −2077.6, −1990.3 以南）改成步行街；
#   开禾路北段（往思明西路那头）照旧是车行道。v2/bashi.js 的摊位沿这三段摆
BASHI_PED, BASHI_SPLIT = {170666753, 170666758}, (106280928, 6)
_ws = []
for w in ways:
    if w['id'] in BASHI_PED and 'highway' in w.get('tags', {}):
        w['tags'] = dict(w['tags'], highway='pedestrian')
    elif w['id'] == BASHI_SPLIT[0] and len(w['geometry']) > BASHI_SPLIT[1] + 1:
        g, k = w['geometry'], BASHI_SPLIT[1]
        nd = w.get('nodes') or []
        _ws.append(dict(w, id=-w['id'], geometry=g[k:], nodes=nd[k:], tags=dict(w['tags'], highway='pedestrian')))
        w['geometry'], w['nodes'] = g[:k + 1], nd[:k + 1]
ways += _ws


def wline(w):
    return [P(p['lon'], p['lat']) for p in w['geometry']]


cjk0 = lambda s: any('一' <= ch <= '鿿' for ch in s or '')
# ---------- 地标 ----------
named = lambda nm: [w for w in ways if w.get('tags', {}).get('name') == nm and 'highway' in w['tags']]
_old_yanwu = [{'p': [[round(x, 1), round(z, 1)] for x, z in wline(w)], 'lanes': int(w['tags'].get('lanes', 2)), 'oneway': w['tags'].get('oneway') == 'yes',
          'layer': int(w['tags'].get('layer', 1))} for w in named('演武大桥')]
zsl_ln = linemerge([LineString(wline(w)) for w in named('中山路')])
zsl = max(zsl_ln.geoms, key=lambda g: g.length) if hasattr(zsl_ln, 'geoms') else zsl_ln
lj_ln = linemerge([LineString(wline(w)) for w in named('鹭江道')])
ljd = [list(g.coords) for g in (lj_ln.geoms if hasattr(lj_ln, 'geoms') else [lj_ln])]
TW = P(118.0837, 24.43836)
TW = (-639.0, 522.0)          # 两座塔 GBFP 占地中点
TH = -math.pi / 4
cs, sn = math.cos(TH), math.sin(TH)
L2W = lambda lx, lz: (TW[0] + lx * cs + lz * sn, TW[1] - lx * sn + lz * cs)
tower_zone = Polygon([L2W(*q) for q in [(-232, -82), (120, -82), (120, 62), (-232, 62)]])
# D6（地编，对照高德地图）：外环路靠海那一段在 OSM 里画在商场模型占地里面（商场本地 z≈40，模型占地到 z=46），车会从商场靠海那排店铺后面穿过去。
#    高德地图上这段路是贴着裙楼外墙走的（A 座「3号入口」就开在这段路上）→ 把这段的两个节点往外挪到商场本地 z=51：路面外沿离外墙留 1.6 米落客人行道
_W2Ll = lambda x, z: ((x - TW[0]) * cs - (z - TW[1]) * sn, (x - TW[0]) * sn + (z - TW[1]) * cs)
for w in ways:
    if w['id'] != 1459712637: continue
    for nid, g in zip(w['nodes'], w['geometry']):
        if nid in (13387852780, 13387852779):
            lx, lz = _W2Ll(*P(g['lon'], g['lat'])); x, z = L2W(lx, 51.0)
            g['lon'], g['lat'] = LON0 + x / KX, LAT0 - z / KY
campus = unary_union([Polygon(wline(w)) for w in ways if w.get('tags', {}).get('amenity') == 'university' and len(w['geometry']) > 3]).buffer(0)
campusp = shapely.prepared.prep(campus)
oldtown = Polygon([P(118.068, 24.4535), P(118.090, 24.4535), P(118.090, 24.4625), P(118.068, 24.4625)])
oldp = shapely.prepared.prep(oldtown)
zsl_strip = zsl.buffer(24)
zslp = shapely.prepared.prep(zsl_strip)
# 鹭江道靠城里那条车道（单向三车道）：鹭江宾馆往北这一段，沿街铺骑楼（和中山路同一套）
_ljw = {w['id']: w for w in ways if w['id'] in (183328696, 911418001, 72230911)}
ljq, ljqp, ljsea, ljkeep = None, None, None, []
if all(i in _ljw for i in (183328696, 911418001, 72230911)):
    _ll = LineString(wline(_ljw[183328696]) + wline(_ljw[911418001])).intersection(box(-2420, -2230, -1500, -1160))
    ljq = max(_ll.geoms, key=lambda g: g.length) if hasattr(_ll, 'geoms') else _ll
    ljqp = shapely.prepared.prep(ljq.buffer(32))
    ljsea = LineString(wline(_ljw[72230911]))

# ---------- 手工模型替换的地标：厦大建南楼群、嘉庚楼群；鼓浪屿日光岩、郑成功像 ----------
def wcent(name, key=None):
    for w in ways:
        t = w.get('tags', {})
        if t.get('name') == name and (key is None or key in t) and len(w['geometry']) > 3:
            pg = Polygon(wline(w)).buffer(0)
            return pg
    return None
def ncoord(name):
    for e in els:
        if e['type'] == 'node' and e.get('tags', {}).get('name') == name:
            return P(e['lon'], e['lat'])
    return None
LMK, LMZ = {}, []
NOTREE = []          # 地标里不种树的范围（站台、寺院院落……）
FLAT = []            # 要压平地形的地标占地（站房）
jn = wcent('建南大礼堂', 'building')
xc = None
for w in ways:
    t = w.get('tags', {})
    if t.get('leisure') == 'pitch' and len(w['geometry']) > 3:
        pg = Polygon(wline(w)).buffer(0)
        if pg.area > 6000 and jn is not None and pg.centroid.distance(jn.centroid) < 160:
            xc = pg
if jn is not None and xc is not None:
    J, C = jn.centroid, xc.centroid
    Rr = J.distance(C) * 1.02
    aJ = math.atan2(J.x - C.x, J.y - C.y)
    face = lambda x, z: round(math.atan2(C.x - x, C.y - z), 3)
    LMK['jiannan'] = [round(J.x, 1), round(J.y, 1), face(J.x, J.y)]
    wings = []
    for da in (-42, -22, 22, 42):
        a = aJ + math.radians(da)
        x, z = C.x + math.sin(a) * Rr, C.y + math.cos(a) * Rr
        wings.append([round(x, 1), round(z, 1), face(x, z)])
    LMK['wings'] = wings
    LMK['xianchang'] = [[round(x, 1), round(z, 1)] for x, z in list(xc.exterior.coords)[:-1]]
    LMZ += [Point(J.x, J.y).buffer(34)] + [Point(x, z).buffer(30) for x, z, _ in wings]
    LMZ.append(LineString([(C.x, C.y), (J.x, J.y)]).buffer(26))      # 上弦场到建南之间是花岗岩看台（实景照片），数据里的楼不要
jg = wcent('嘉庚楼群', 'building')
if jg is not None:
    mr = jg.minimum_rotated_rectangle; rc = list(mr.exterior.coords)
    e1, e2 = (rc[1][0] - rc[0][0], rc[1][1] - rc[0][1]), (rc[2][0] - rc[1][0], rc[2][1] - rc[1][1])
    ax = e1 if math.hypot(*e1) > math.hypot(*e2) else e2
    L = math.hypot(*ax); ux, uz = ax[0] / L, ax[1] / L
    nx, nz = -uz, ux
    if nz < 0: nx, nz = -nx, -nz            # 正面朝南（芙蓉湖那边）
    c = jg.centroid
    LMK['jiageng'] = {'c': [round(c.x, 1), round(c.y, 1)], 'u': [round(ux, 4), round(uz, 4)], 'face': round(math.atan2(nx, nz), 3), 'len': round(L, 1)}
    LMZ.append(jg.buffer(8))
# 地标模型的摆放：按 OSM 里那栋楼的最小外接矩形定中心和朝向；正面朝向它前面的广场/街道。旧数据里的楼去掉
def place_by(name, face_to=None, pad=6, key=None, extra=None):
    w = next((w for w in ways if w.get('tags', {}).get('name') == name and len(w['geometry']) > 3), None)
    if w is None:
        print('没找到', name); return None
    pg = Polygon(wline(w)).buffer(0)
    mr = pg.minimum_rotated_rectangle; rc = list(mr.exterior.coords)
    e1, e2 = (rc[1][0] - rc[0][0], rc[1][1] - rc[0][1]), (rc[2][0] - rc[1][0], rc[2][1] - rc[1][1])
    L1, L2 = math.hypot(*e1), math.hypot(*e2)
    ax = e1 if L1 >= L2 else e2
    ux, uz = ax[0] / max(L1, L2), ax[1] / max(L1, L2)
    c = mr.centroid
    fx, fz = -uz, ux                      # 默认正面朝短轴方向
    if face_to is not None:
        tx, tz = face_to[0] - c.x, face_to[1] - c.y
        cands = [(ux, uz), (-ux, -uz), (-uz, ux), (uz, -ux)]
        fx, fz = max(cands, key=lambda d: d[0] * tx + d[1] * tz)
    LMK[key or name] = {'c': [round(c.x, 1), round(c.y, 1)], 'face': round(math.atan2(fx, fz), 4), 'len': round(max(L1, L2), 1), 'wid': round(min(L1, L2), 1), **(extra or {})}
    LMZ.append(mr.buffer(pad))
    return LMK[key or name]
# 厦门站：南立面正对南广场
_sq = next((w for w in ways if w.get('tags', {}).get('name') == '厦门站南广场'), None)
place_by('厦门站', face_to=tuple(Polygon(wline(_sq)).centroid.coords[0]) if _sq else None, key='station')
# 站台上方的旧雨棚（数据里是一长条平板楼）也去掉：游戏里按站台重新做白色弧形雨棚
if 'station' in LMK:
    _sc = Point(*LMK['station']['c'])
    for w in ways:
        t = w.get('tags', {})
        if (t.get('railway') == 'platform' or t.get('public_transport') == 'platform') and len(w['geometry']) > 3:
            pg = Polygon(wline(w)).buffer(0)
            if pg.distance(_sc) < 300:
                LMZ.append(pg.buffer(9)); NOTREE.append(pg.buffer(6))
    _sr = Polygon([(LMK['station']['c'][0] + dx, LMK['station']['c'][1] + dz) for dx, dz in ((-110, -110), (110, -110), (110, 110), (-110, 110))])
    NOTREE.append(Point(*LMK['station']['c']).buffer(105))
    FLAT.append(Point(*LMK['station']['c']).buffer(1).union(Polygon([(LMK['station']['c'][0] + math.sin(LMK['station']['face']) * dz * 1 + math.cos(LMK['station']['face']) * dx, LMK['station']['c'][1] + math.cos(LMK['station']['face']) * dz - math.sin(LMK['station']['face']) * dx) for dx, dz in ((-66, -100), (66, -100), (66, 100), (-66, 100))])))
    if _sq: LMZ.append(Polygon(wline(_sq)).buffer(0))

def _sea_dir(x, z, R=260):
    # 往哪个方向走最快到海
    best = None
    for k in range(72):
        a = 2 * math.pi * k / 72
        for d in range(5, R, 5):
            if ground(x + math.sin(a) * d, z + math.cos(a) * d) < 0:
                if best is None or d < best[0]: best = (d, a)
                break
    return best[1] if best else 0.0

def _road_pt(x, z, R=160):
    bd, bp = 1e9, None
    for w in ways:
        if w.get('tags', {}).get('highway') not in ('primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'trunk'): continue
        ln = LineString(wline(w))
        if ln.distance(Point(x, z)) < min(bd, R):
            bd = ln.distance(Point(x, z)); q = ln.interpolate(ln.project(Point(x, z))); bp = (q.x, q.y)
    return bp

# 南普陀寺：放生池在前，殿宇沿中轴往北一进进上山（天王殿、大雄宝殿、大悲殿、藏经阁；钟鼓楼在天王殿前两侧）
# 中轴按 OSM 里天王殿、大雄宝殿、大悲殿的占地（百度地图的殿名点位对得上）：从放生池往北偏东约 27.5° 上山
_pond = Point(165.2, -12.9); _ax = (math.sin(math.radians(27.5)), -math.cos(math.radians(27.5)))
LMK['nanputuo'] = {'o': [_pond.x, _pond.y], 'ax': [round(_ax[0], 4), round(_ax[1], 4)]}
_corr = LineString([(_pond.x + _ax[0] * 14, _pond.y + _ax[1] * 14), (_pond.x + _ax[0] * 185, _pond.y + _ax[1] * 185)]).buffer(34)
LMZ.append(_corr); NOTREE.append(_corr)
# 胡里山炮台：卫星图（GCJ 偏移改正后）上克虏伯大炮在院子南头的圆形炮位里，正对南面的海：正面朝南，整座往南挪，让炮座落在圆炮位上
_hl = (1169.6, 1310.0)
LMK['hulishan'] = {'c': list(_hl), 'face': -0.165}
LMZ.append(Point(*_hl).buffer(52)); NOTREE.append(Point(*_hl).buffer(48))
# 华侨博物院：正面朝最近的马路
_qb = next((w for w in ways if w.get('tags', {}).get('name') == '华侨博物院' and len(w['geometry']) > 3), None)
if _qb is not None:
    _c = Polygon(wline(_qb)).centroid
    place_by('华侨博物院', face_to=_road_pt(_c.x, _c.y), key='qiaobo')
# 轮渡码头（趸船）：长边朝海
_ld = next((w for w in ways if w.get('tags', {}).get('name') == '厦门轮渡码头' and len(w['geometry']) > 3), None)
if _ld is not None:
    _c = Polygon(wline(_ld)).centroid; _a = _sea_dir(_c.x, _c.y)
    place_by('厦门轮渡码头', face_to=(_c.x + math.sin(_a) * 100, _c.y + math.cos(_a) * 100), key='lundu')
# ---------- 第二批地标（照维基共享资源实景照片建模）----------
_W = {w['id']: w for w in ways}
def place_geom(pg, face_to=None, pad=6, key=None, extra=None):
    mr = pg.minimum_rotated_rectangle; rc = list(mr.exterior.coords)
    e1, e2 = (rc[1][0] - rc[0][0], rc[1][1] - rc[0][1]), (rc[2][0] - rc[1][0], rc[2][1] - rc[1][1])
    L1, L2 = math.hypot(*e1), math.hypot(*e2)
    ax = e1 if L1 >= L2 else e2
    ux, uz = ax[0] / max(L1, L2), ax[1] / max(L1, L2)
    c = mr.centroid
    fx, fz = -uz, ux
    if face_to is not None:
        tx, tz = face_to[0] - c.x, face_to[1] - c.y
        cands = [(ux, uz), (-ux, -uz), (-uz, ux), (uz, -ux)]
        fx, fz = max(cands, key=lambda d: d[0] * tx + d[1] * tz)
    LMK[key] = {'c': [round(c.x, 1), round(c.y, 1)], 'face': round(math.atan2(fx, fz), 4), 'len': round(max(L1, L2), 1), 'wid': round(min(L1, L2), 1), **(extra or {})}
    LMZ.append(mr.buffer(pad))
    return LMK[key]
def _lrect(c, f, x0, x1, z0, z1):
    cs, sn = math.cos(f), math.sin(f)
    return Polygon([(c[0] + a * cs + b * sn, c[1] - a * sn + b * cs) for a, b in ((x0, z0), (x1, z0), (x1, z1), (x0, z1))])
def _wpoly(i):
    return Polygon(wline(_W[i])).buffer(0) if i in _W else None
# 会展中心主楼（OSM 里没名字的那栋 426 × 171 米大楼）：正面（中间的「飞碟」大屋顶）朝西边的广场，背后是海
_hz = _wpoly(326732173)
if _hz is not None:
    _c = _hz.centroid; _a = _sea_dir(_c.x, _c.y, 600)
    place_geom(_hz, face_to=(_c.x - math.sin(_a) * 300, _c.y - math.cos(_a) * 300), pad=8, key='huizhan')
    _fp = _lrect(LMK['huizhan']['c'], LMK['huizhan']['face'], -160, 160, 70, 205)          # 正门前的大广场：数据里零碎的楼和树去掉
    LMZ.append(_fp); NOTREE.append(_fp)
    NOTREE.append(_hz.buffer(30)); FLAT.append(_hz.minimum_rotated_rectangle.buffer(14))   # 高程数据把原来的楼顶也算进地面了：压平
# 鼓浪屿钢琴码头：码头楼 + 两条浮码头（OSM 的 pier）
_gq = _wpoly(732161909)
if _gq is not None:
    _c = _gq.centroid; _a = _sea_dir(_c.x, _c.y)
    place_geom(_gq, face_to=(_c.x - math.sin(_a) * 100, _c.y - math.cos(_a) * 100), pad=6, key='gangqin',
               extra={'piers': [[[round(x, 1), round(z, 1)] for x, z in list(_wpoly(i).exterior.coords)[:-1]] for i in (732161911, 732161912) if _wpoly(i) is not None], 'sea': round(_a, 4)})
    NOTREE.append(_gq.buffer(14)); FLAT.append(_gq.buffer(16))
# 菽庄花园：四十四桥（OSM 线）、枕流石、渡月亭（桥上那个转角）、真率亭
if 145410699 in _W:
    _br = wline(_W[145410699]); _rk = _wpoly(1526681209)
    LMK['shuzhuang'] = {'bridge': [[round(x, 1), round(z, 1)] for x, z in _br], 'rock': [round(_rk.centroid.x, 1), round(_rk.centroid.y, 1)] if _rk is not None else None,
                        'pav': [[round(_br[4][0], 1), round(_br[4][1], 1)], [-2591.0, 114.0]]}
    LMZ.append(LineString(_br).buffer(4)); NOTREE.append(LineString(_br).buffer(5))
    for q in LMK['shuzhuang']['pav']: LMZ.append(Point(*q).buffer(5))
# 中山公园南门：公园南边界正中，正面朝公园南路
_zp = next((w for w in ways if w.get('tags', {}).get('name') == '中山公园' and w['tags'].get('leisure') == 'park' and len(w['geometry']) > 3), None)
if _zp is not None:
    _pp = Polygon(wline(_zp)).buffer(0); _rd = Point(-590, -1797)
    from shapely.ops import nearest_points
    _g = nearest_points(_pp.exterior, _rd)[0]
    _rl = unary_union([LineString(wline(w)) for w in ways if w.get('tags', {}).get('name') == '公园南路' and 'highway' in w['tags']])
    _q = nearest_points(_rl, _g)[0] if not _rl.is_empty else _rd                                # 正面垂直朝向公园南路
    _f = math.atan2(_q.x - _g.x, _q.y - _g.y)
    LMK['zsgate'] = {'c': [round(_g.x, 1), round(_g.y, 1)], 'face': round(_f, 4)}
    _fp = _lrect((_g.x, _g.y), _f, -24, 24, -14, _g.distance(_q) + 4)
    LMZ.append(_fp); NOTREE.append(_fp.buffer(4)); FLAT.append((_fp.buffer(3), float(ground(_q.x, _q.y))))      # 门前到马路压成和路面一样高（不留坎）
# 曾厝垵牌坊：百度地图「曾厝垵牌坊」点位（BD-09 → WGS84）旁边那条巷子（OSM 479151613）上，横跨巷子
_zl = _W.get(479151613)
if _zl is not None:
    _ln = LineString(wline(_zl)); _d = _ln.project(Point(3056.6, 1676.3)); _q = _ln.interpolate(_d); _p = (round(_q.x, 1), round(_q.y, 1))
    _a, _b = _ln.interpolate(max(0, _d - 6)), _ln.interpolate(min(_ln.length, _d + 6))
    LMK['zcagate'] = {'c': list(_p), 'face': round(math.atan2(_b.x - _a.x, _b.y - _a.y), 4)}          # 横跨巷子：正面顺着巷子方向
    LMZ.append(Point(*_p).buffer(7)); NOTREE.append(Point(*_p).buffer(8))
# 沙坡尾避风坞：水面轮廓（游戏里在里面摆渔船、砌花岗岩驳岸）
_sp = _wpoly(785097854)
if _sp is not None:
    LMK['shapowei'] = {'ring': [[round(x, 1), round(z, 1)] for x, z in list(_sp.simplify(.8).exterior.coords)[:-1]]}
# ---------- 第三批：厦大西校门、植物园大门、白鹭女神像 ----------
def _gate_on(poly_way, road_pt, key, half=26, back=-12, front=14):
    if poly_way is None: return
    from shapely.ops import nearest_points
    _pg = Polygon(wline(poly_way)).buffer(0); _r = Point(*road_pt)
    _g = nearest_points(_pg.exterior, _r)[0]
    _f = math.atan2(_r.x - _g.x, _r.y - _g.y) if _g.distance(_r) > .5 else 0.0
    LMK[key] = {'c': [round(_g.x, 1), round(_g.y, 1)], 'face': round(_f, 4)}
    _fp = _lrect((_g.x, _g.y), _f, -half, half, back, front)
    LMZ.append(_fp); NOTREE.append(_fp.buffer(3)); FLAT.append((_fp.buffer(2), float(ground(_g.x, _g.y))))
_gate_on(next((w for w in ways if w.get('tags', {}).get('name') == '厦门大学' and w['tags'].get('amenity') == 'university' and len(w['geometry']) > 3), None), (-163, 346), 'xmgate')   # 西校门在演武路、群贤路口（百度地图「厦门大学西大门」点位；进门顺群贤路往东是群贤楼）
_gate_on(next((w for w in ways if w.get('tags', {}).get('name') == '厦门市园林植物园' and len(w['geometry']) > 3), None), (-135, -1486), 'zwgate', half=20)   # 植物园西门：卫星图（GCJ 改正后）上入口广场靠马路那头，正对马路
_gd = ncoord('白鹭女神')
if _gd:
    LMK['goddess'] = {'c': [round(_gd[0], 1), round(_gd[1], 1)], 'face': round(math.pi / 2, 4)}
    LMZ.append(Point(*_gd).buffer(8)); NOTREE.append(Point(*_gd).buffer(10))
# 白鹭洲公园西入口广场（百度地图相册实景：浅粉褐色铺装大广场，几丛高高的大王椰，矮绿篱花坛）：白鹭洲路东边草坪上
BLZ_PLAZA = [(-284.0, -3628.0), (-236.0, -3628.0), (-236.0, -3592.0), (-284.0, -3592.0)]   # 避开穿过草坪的那条路（原来放在 -3660 一带压到了路）
BLZ_PALM = []
for _cx, _cz in ((-280, -3624), (-240, -3624), (-280, -3596), (-240, -3596), (-260, -3631), (-260, -3589)):
    for _k in range(3): BLZ_PALM.append((_cx + math.cos(_k * 2.1 + _cx) * 2.4, _cz + math.sin(_k * 2.1 + _cz) * 2.4))
NOTREE.append(Polygon(BLZ_PLAZA).buffer(3))
# ---------- 第四批：鼓浪屿老建筑（八卦楼、协和礼拜堂、黄荣远堂、海天堂构中楼）----------
def _path_pt(x, z, R=80):
    bd, bp = 1e9, None
    for w in ways:
        if w.get('tags', {}).get('highway') not in ('pedestrian', 'footway', 'living_street', 'path', 'residential', 'service', 'steps'): continue
        ln = LineString(wline(w)); d = ln.distance(Point(x, z))
        if d < min(bd, R): bd = d; q = ln.interpolate(ln.project(Point(x, z))); bp = (q.x, q.y)
    return bp
for _nm, _key, _pad in (('鼓浪屿风琴博物馆', 'bagua', 4), ('协和礼拜堂', 'xiehe', 4), ('黄荣远堂别墅', 'huangry', 4)):
    _w = next((w for w in ways if w.get('tags', {}).get('name') == _nm and 'building' in w.get('tags', {}) and len(w['geometry']) > 3), None)
    if _w is None: print('没找到', _nm); continue
    _pg = Polygon(wline(_w)).buffer(0); _c = _pg.centroid
    place_geom(_pg, face_to=_path_pt(_c.x, _c.y), pad=_pad, key=_key); NOTREE.append(_pg.buffer(6))
_ht = next((w for w in ways if w.get('tags', {}).get('name') == '海天堂构' and len(w['geometry']) > 3), None)
if _ht is not None:
    _pg = Polygon(wline(_ht)).buffer(0); _c = _pg.centroid; _q = _path_pt(_c.x, _c.y, 120)
    LMK['haitian'] = {'c': [round(_c.x, 1), round(_c.y, 1)], 'face': round(math.atan2(_q[0] - _c.x, _q[1] - _c.y), 4) if _q else 0.0}
    _r = _lrect(LMK['haitian']['c'], LMK['haitian']['face'], -15, 15, -12, 14); LMZ.append(_r.buffer(2)); NOTREE.append(_r.buffer(3))   # 按模型占地清掉旧楼
# ---------- 第五批：凯宾斯基、佰翔澜悦（原威斯汀）、中华城；东渡邮轮中心的邮轮 ----------
for _id, _key in ((386932613, 'kempinski'), (538106995, 'westin'), (1490462363, 'zhonghua')):
    _pg = _wpoly(_id)
    if _pg is None: print('没找到', _key); continue
    _c = _pg.centroid
    place_geom(_pg, face_to=_road_pt(_c.x, _c.y, 200), pad=5, key=_key); NOTREE.append(_pg.buffer(8))
_yl = next((w for w in ways if w.get('tags', {}).get('name') == '邮轮中心' and len(w['geometry']) > 3), None)
if _yl is not None:
    _pg = Polygon(wline(_yl)).buffer(0); _c = _pg.centroid; _a = _sea_dir(_c.x, _c.y, 400)
    _d = 0
    while _d < 400 and ground(_c.x + math.sin(_a) * _d, _c.y + math.cos(_a) * _d) > -1.5: _d += 4
    LMK['cruise'] = {'c': [round(_c.x + math.sin(_a) * (_d + 24), 1), round(_c.y + math.cos(_a) * (_d + 24), 1)], 'face': round(_a, 4)}
# 厦门国际邮轮中心航站楼（OSM 160424437「东渡码头」，wikipedia zh:厦门国际邮轮中心；维基共享资源实景照片 + Esri 卫星图）：
# 一长排银白色贝壳状弧形屋顶、两层深色玻璃幕墙，正门红字招牌；南头接一条长长的登船廊道（OSM 1498777417）。游戏里单独建模（cruise.js），地面压平
_ct = _wpoly(160424437); _cc = _wpoly(1498777417)
if _ct is not None:
    _p = _ct.simplify(.6)
    LMK['cterm'] = {'p': [[round(x, 1), round(z, 1)] for x, z in list(_p.exterior.coords)[:-1]], 'g': BASE_H,
                    'corr': [[round(x, 1), round(z, 1)] for x, z in list(_cc.simplify(.5).exterior.coords)[:-1]] if _cc is not None else None}
    LMZ.append(_ct.buffer(3)); NOTREE.append(_ct.buffer(10)); FLAT.append((_ct.buffer(8), 4.6))
    if _cc is not None: LMZ.append(_cc.buffer(2)); NOTREE.append(_cc.buffer(4)); FLAT.append((_cc.buffer(3), 4.6))
    print('邮轮中心航站楼', round(_ct.area), 'm²', '廊道' if _cc is not None else '没有廊道')
else: print('没找到 邮轮中心航站楼')
# ---------- 第六批：鹭江道的鹭江宾馆、海关大楼（正面朝海）----------
for _id, _key in ((484696392, 'lujiang'), (1035586789, 'customs')):
    _pg = _wpoly(_id)
    if _pg is None: print('没找到', _key); continue
    _c = _pg.centroid; _a = _sea_dir(_c.x, _c.y, 300)
    place_geom(_pg, face_to=(_c.x + math.sin(_a) * 100, _c.y + math.cos(_a) * 100), pad=4, key=_key); NOTREE.append(_pg.buffer(6))
# 鹭江道两栋超高层（维基“厦门最高建筑列表”+ 实景照片）：财富中心 192.45 米、建设银行大厦 176.68 米（尖顶 197），游戏里单独建模
for _id, _key, _h in ((539949218, 'fortune', 192.5), (539949219, 'ccb', 176.7), (539949220, 'coast', 110.0)):   # coast：海岸国际酒店（鹭江道 96 号钻石海岸，现外滩美居酒店）弧面玻璃板楼，门牌有 25 楼，按约 32 层估
    _pg = _wpoly(_id)
    if _pg is None: print('没找到', _key); continue
    LMK[_key] = {'p': [[round(x, 1), round(z, 1)] for x, z in list(_pg.exterior.coords)[:-1]], 'h': _h, 'g': round(min(ground(x, z) for x, z in _pg.exterior.coords), 2)}
    LMZ.append(_pg.buffer(2)); NOTREE.append(_pg.buffer(4))
_xib = _wpoly(1248805601)          # 国际银行大厦（鹭江道 8 号，37 层）：OSM 只有地块，塔楼按地块往里收 3 米摆
if _xib is not None:
    _p = _xib.buffer(-3).simplify(.5)
    LMK['xib'] = {'p': [[round(x, 1), round(z, 1)] for x, z in list(_p.exterior.coords)[:-1]], 'h': 145.0, 'g': round(min(ground(x, z) for x, z in _p.exterior.coords), 2)}
    LMZ.append(_xib.buffer(1)); NOTREE.append(_xib.buffer(2))
# 厦门绿发新时代广场（原厦门国际中心，339.88 米，福建最高；维基共享资源实景照片）：浅蓝玻璃方塔，顶上朝海一面一个方形空中开口（红柱红阳台）
_lf = _wpoly(1387656050)
if _lf is not None:
    LMK['lvfa'] = {'p': [[round(x, 1), round(z, 1)] for x, z in list(_lf.exterior.coords)[:-1]], 'h': 339.9, 'g': round(min(ground(x, z) for x, z in _lf.exterior.coords), 2)}
    LMZ.append(_lf.buffer(2)); NOTREE.append(_lf.buffer(4))
# 中山路 × 思明南路 东北角：莱雅百货（维基共享资源实景照片：大圆弧转角、乳黄墙白巨柱、顶上三个白穹顶、屋顶种树）
# 局部坐标：c 是两道临街墙线的交点，a 沿中山路往东，b 沿思明南路往北；临中山路的墙离街心 8.5 米（和骑楼齐），临思明南路的墙离东边那条单行线 10 米
if 1336352376 in _W:
    _I = Point(-1391, -1515)
    _s0 = zsl.project(_I); _pa, _pb = zsl.interpolate(_s0 - 15), zsl.interpolate(_s0 + 45)
    _ax, _az = _pb.x - _pa.x, _pb.y - _pa.y; _l = math.hypot(_ax, _az); _ax, _az = _ax / _l, _az / _l
    if _ax < 0: _ax, _az = -_ax, -_az
    _sl = LineString(wline(_W[1336352376])); _t0 = _sl.project(_I); _qa, _qb = _sl.interpolate(_t0 - 30), _sl.interpolate(_t0 + 30)
    _bx, _bz = _qb.x - _qa.x, _qb.y - _qa.y; _l = math.hypot(_bx, _bz); _bx, _bz = _bx / _l, _bz / _l
    if _bz > 0: _bx, _bz = -_bx, -_bz                       # b 朝北（z 变小）
    _n1 = (_az, -_ax) if _az * 0 - _ax < 0 else (-_az, _ax)  # 中山路往北的法线
    if _n1[1] > 0: _n1 = (-_n1[0], -_n1[1])
    _n2 = (-_bz, _bx) if -_bz > 0 else (_bz, -_bx)            # 思明南路往东的法线
    _q0 = _sl.interpolate(_t0)
    _p1 = (_I.x + _n1[0] * 8.5, _I.y + _n1[1] * 8.5); _p2 = (_q0.x + _n2[0] * 10, _q0.y + _n2[1] * 10)
    # 两条线 p1 + s·a 与 p2 + t·b 求交
    _den = _ax * (-_bz) - _az * (-_bx)
    _s = ((_p2[0] - _p1[0]) * (-_bz) - (_p2[1] - _p1[1]) * (-_bx)) / _den
    _cx, _cz = _p1[0] + _ax * _s, _p1[1] + _az * _s
    _R, _Ls, _Lt, _D = 15.0, 42.0, 40.0, 18.0
    _loc = lambda s, t: (_cx + _ax * s + _bx * t, _cz + _az * s + _bz * t)
    _ring = [_loc(_R - _R * math.cos(k / 12 * math.pi / 2), _R - _R * math.sin(k / 12 * math.pi / 2)) for k in range(13)]
    _ring = [_loc(0, _Lt)] + _ring + [_loc(_Ls, 0), _loc(_Ls, _D), _loc(_D, _D), _loc(_D, _Lt)]
    _lp = Polygon(_ring).buffer(0)
    LMK['laiya'] = {'c': [round(_cx, 2), round(_cz, 2)], 'a': [round(_ax, 4), round(_az, 4)], 'b': [round(_bx, 4), round(_bz, 4)], 'R': _R, 'Ls': _Ls, 'Lt': _Lt, 'D': _D,
                    'p': [[round(x, 1), round(z, 1)] for x, z in list(_lp.exterior.coords)[:-1]], 'g': round(min(ground(x, z) for x, z in _ring), 2)}
    LMZ.append(_lp.buffer(1.5)); NOTREE.append(_lp.buffer(2))
# ---------- 鹭江道北段（第一码头一带；卫星图 + OSM）：裕景中心大基坑、北边两栋在建塔楼工地、海边一排码头 ----------
# 裕景中心（在建）：整块地挖成基坑，北半边一圈圆形围护（卫星图量：圆心约 -2297,-2170，半径 54 米），南半边斜撑钢支撑
_yj = _wpoly(1164817421)
if _yj is not None:
    _p = _yj.simplify(.5)
    LMK['yjsite'] = {'p': [[round(x, 1), round(z, 1)] for x, z in list(_p.exterior.coords)[:-1]], 'g': round(min(ground(x, z) for x, z in _p.exterior.coords), 2),
                     'ring': [-2297.0, -2170.0, 54.0]}
    LMZ.append(_yj.buffer(1)); NOTREE.append(_yj.buffer(1))
    FLAT.append((_yj.buffer(3), 5.0))                                  # 高程里有老楼顶和洼坑（-5 ~ 14 米）：整块压到路面高度
# 北边工地（OSM landuse=construction，里头两栋椭圆塔楼轮廓）：卫星图上是两个椭圆基坑 + 三台黄色塔吊
_s2 = _wpoly(1136170771)
if _s2 is not None:
    _p = _s2.simplify(.5)
    LMK['ljsite2'] = {'p': [[round(x, 1), round(z, 1)] for x, z in list(_p.exterior.coords)[:-1]], 'g': round(min(ground(x, z) for x, z in _p.exterior.coords), 2),
                      'ov': [[[round(x, 1), round(z, 1)] for x, z in list(_wpoly(i).simplify(.4).exterior.coords)[:-1]] for i in (1560157098, 1560157099) if _wpoly(i) is not None]}
    LMZ.append(_s2.buffer(1)); NOTREE.append(_s2.buffer(1))
    FLAT.append((_s2.buffer(3), 5.5))
# 帝景苑（湖滨南路 1-17 号；OSM 三块 62 层 251.1 米的楼，百度地图相册实景 + 效果图）：五栋细高塔楼，左低右高一字排开，
# 香槟白立面密排竖向白色线条、圆角叠层阳台、顶上深灰色退台塔冠；两块长的地各两栋，方的一栋。游戏里单独建模
_djt = [(_i, _wpoly(_i)) for _i in (1387656049, 1387656048, 1387656047)]
_djt = [(i, g) for i, g in _djt if g is not None]
if _djt:
    LMK['dijing'] = {'t': [{'p': [[round(x, 1), round(z, 1)] for x, z in list(g.simplify(.4).exterior.coords)[:-1]], 'g': round(min(ground(x, z) for x, z in g.exterior.coords), 2)} for i, g in _djt], 'h': 251.1}
    for i, g in _djt: LMZ.append(g.buffer(2)); NOTREE.append(g.buffer(5))
# 帝景苑二期（OSM landuse=construction「4#，5#，7#楼地下室及上部工程」）：围挡里两栋在建核心筒 + 塔吊
_djs = _wpoly(1387656046)
if _djs is not None:
    _p = _djs.simplify(.5)
    LMK['djsite'] = {'p': [[round(x, 1), round(z, 1)] for x, z in list(_p.exterior.coords)[:-1]], 'g': round(min(ground(x, z) for x, z in _p.exterior.coords), 2)}
    LMZ.append(_djs.buffer(1)); NOTREE.append(_djs.buffer(1))
# 第一码头客运站（OSM 732161930，维基共享资源 2021 年实景照片）：两层白楼，正中山墙门廊朝马路，屋顶红字「轮渡公司」「第一码头」
_dy = _wpoly(732161930)
if _dy is not None:
    _p = _dy.simplify(.3)
    LMK['dyterm'] = {'p': [[round(x, 1), round(z, 1)] for x, z in list(_p.exterior.coords)[:-1]], 'g': round(max(ground(x, z) for x, z in _p.exterior.coords), 2)}
    LMZ.append(_dy.buffer(1)); NOTREE.append(_dy.buffer(3))
# 钟鼓索道两头的站房（OSM 旧导出 308159965 北站、308159966 南站）：GBFP 把南站量成 18.8 米的楼，换成手工站房（xmmarks.js）
for _p in ([(-94, -1374), (-85, -1374), (-83, -1354), (-92, -1353)], [(0, -427), (3, -400), (18, -402), (15, -428)]):
    _pg = Polygon(_p); LMZ.append(_pg.buffer(4)); NOTREE.append(_pg.buffer(7))
# 码头：OSM man_made=pier。浮码头（趸船）面高 1.2 米，带雨棚；固定码头面高跟岸边一样；两点的线是引桥（有盖栈桥）
LJPIER = []
_PONROOF = {128680489: '#5f9a6c', 128680497: '#5f9a6c', 732161929: '#eeeeea', 128680493: '#eeeeea', 128680509: '#eeeeea', 128680478: None}
_landb = land.boundary
def _shore_y(g):
    q = _landb.interpolate(_landb.project(g.centroid))
    return float(min(4.0, max(2.2, ground(q.x, q.y))))
for w in ways:
    t = w.get('tags', {})
    if t.get('man_made') != 'pier' or len(w['geometry']) < 2: continue
    pts = wline(w); cx = sum(p[0] for p in pts) / len(pts); cz = sum(p[1] for p in pts) / len(pts)
    if not (-2600 < cx < -2300 and -2720 < cz < -1870): continue
    closed = len(pts) > 3 and math.hypot(pts[0][0] - pts[-1][0], pts[0][1] - pts[-1][1]) < .5
    if closed:
        pg = Polygon(pts).buffer(0).simplify(.3)
        if pg.is_empty or pg.area < 20: continue
        LMZ.append(pg.buffer(1))                                          # 压在码头上的 GBFP 楼块去掉
        if w['id'] in _PONROOF: LJPIER.append({'k': 'pon', 'p': [[round(x, 1), round(z, 1)] for x, z in list(pg.exterior.coords)[:-1]], 'y': 1.2, 'roof': _PONROOF[w['id']]})
        else: LJPIER.append({'k': 'deck', 'id': w['id'], 'p': [[round(x, 1), round(z, 1)] for x, z in list(pg.exterior.coords)[:-1]], 'y': round(_shore_y(pg), 2)})
    else:
        ln = LineString(pts)
        if ln.length < 4: continue
        # 引桥两头：在陆上的那头接地面高度，在海里的那头接趸船 1.2 米
        ys = []
        for x, z in (pts[0], pts[-1]):
            ys.append(round(float(max(1.2, ground(x, z))) if land.contains(Point(x, z)) else 1.2, 2))
        if ys[0] == ys[1] == 1.2: ys = [1.2, round(_shore_y(ln), 2)] if Point(pts[-1]).distance(_landb) < Point(pts[0]).distance(_landb) else [round(_shore_y(ln), 2), 1.2]
        LJPIER.append({'k': 'gang', 'l': [[round(x, 1), round(z, 1)] for x, z in pts], 'y': ys})
# 第一码头大栈桥（OSM 718087008）：卫星图上栈桥中线一排白色膜结构伞棚，桥头平台一列大伞棚
LJTENT = [[round(-2390 + (-2468 + 2390) * (k + .5) / 6, 1), round(-2323 + (-2333 + 2323) * (k + .5) / 6, 1), 11.5] for k in range(6)] + \
         [[-2487.0, round(-2312 - k * 17, 1), 14.0] for k in range(5)]
print('鹭江道北段 码头', len(LJPIER), '伞棚', len(LJTENT), '工地', [k for k in ('yjsite', 'ljsite2', 'djsite') if k in LMK], '帝景苑', len(LMK.get('dijing', {}).get('t', [])))
# ---------- 第七批：海峡大剧院、筼筜书院 ----------
for _nm, _key in (('海峡大剧院', 'theatre'), ('筼筜书院', 'shuyuan')):
    _w = next((w for w in ways if w.get('tags', {}).get('name') == _nm and 'building' in w.get('tags', {}) and len(w['geometry']) > 3), None)
    if _w is None: print('没找到', _nm); continue
    _pg = Polygon(wline(_w)).buffer(0); _c = _pg.centroid
    place_geom(_pg, face_to=_road_pt(_c.x, _c.y, 250), pad=6, key=_key); NOTREE.append(_pg.buffer(10))
# ---------- 第八批：鼓浪屿天主堂、前日本驻厦门领事馆（正面朝最近的小路）----------
for _id, _key in ((164669122, 'catholic'), (174195995, 'jpcons')):
    _pg = _wpoly(_id)
    if _pg is None: print('没找到', _key); continue
    _c = _pg.centroid
    place_geom(_pg, face_to=_path_pt(_c.x, _c.y, 60), pad=4, key=_key); NOTREE.append(_pg.buffer(6))
# 鼓浪屿这几栋都在坡上：按模型占地把地面压平（不然低的一侧露出一大截挡土台）
for _k, _hw, _hd in (('bagua', 23, 27), ('xiehe', 8, 15), ('huangry', 12, 16), ('haitian', 11, 11), ('catholic', 8, 20), ('jpcons', 16, 15), ('hulishan', 44, 31),
                     ('zhonghua', 117, 32), ('lujiang', 31, 24), ('customs', 18, 15), ('kempinski', 63, 31), ('westin', 41, 31)):
    if _k in LMK: FLAT.append(_lrect(LMK[_k]['c'], LMK[_k]['face'], -_hw, _hw, -_hd, _hd).buffer(3))
rg = ncoord('日光岩')
if rg: LMK['riguang'] = [round(rg[0], 1), round(rg[1], 1)]; LMZ.append(Point(*rg).buffer(45))
zc = ncoord('郑成功塑像')
if zc: LMK['zcg'] = [round(zc[0], 1), round(zc[1], 1)]; LMZ.append(Point(*zc).buffer(14))
LMZU = shapely.prepared.prep(unary_union(LMZ)) if LMZ else None
print('手工地标', list(LMK.keys()))

# ---------- 路面：机动车道并成一块（路口自然连起来），人行道是外扩一圈减去车道 ----------
CW = {'trunk': 20, 'primary': 16, 'secondary': 12, 'tertiary': 9, 'unclassified': 7, 'residential': 6.5, 'living_street': 5,
      'service': 4.2, 'trunk_link': 7.5, 'primary_link': 7, 'secondary_link': 6.5, 'tertiary_link': 6}
FW = {'pedestrian': 7, 'footway': 2.6, 'path': 2.2, 'steps': 2.6, 'cycleway': 2.6}
SIDE = {'trunk': 3.5, 'primary': 4.5, 'secondary': 4, 'tertiary': 3.2, 'unclassified': 2.2, 'residential': 2.2, 'living_street': 1.4}
car, foot, side, decks, marks, roadlines, deckraw, ugraw = [], [], [], [], [], [], [], []
# 中山路老城片区（百度街景 2016 年升平路：窄马路、窄人行道、楼贴着人行道、没有行道树、路缘画禁停黄线、中间没有护栏）
OLDT = Polygon([(-2290, -1990), (-1250, -1990), (-1250, -1240), (-2290, -1240)])
OLDP = shapely.prepared.prep(OLDT)
_oldSmall = lambda ln, hw: hw in ('tertiary', 'residential', 'unclassified', 'living_street') and OLDP.contains(ln.interpolate(.5, normalized=True))
# 曾厝垵渔村（Esri 卫星图量的密集村落范围）：村里的小路实景是只走人的石板巷（照片里巷口牌坊下全是行人），不画成通车的柏油路
ZCZV = Polygon([(2810, 1195), (3290, 1195), (3290, 1560), (3250, 1700), (2810, 1690)])
_zczn = 0
# 没标车道数的单行道：OSM 里分幅路的一幅、辅路，按双向路宽度铺会宽出一倍（湖滨南路一幅主路铺成 16 米、辅路 12 米）→ 按实景常见车道数给宽度
from shapely.strtree import STRtree
ONEW = {'trunk': 11.0, 'primary': 10.2, 'secondary': 7.2, 'tertiary': 6.8}
def _wdOld(t, hw, one):
    wd = CW[hw]; lanes = t.get('lanes')
    try:
        if lanes: return max(wd * .6, float(lanes) * 3.4 + (0 if one else .6))
    except ValueError: pass
    return ONEW.get(hw, wd) if one else wd
# 地编 2026-12-03 地面道路标准化（总策划：地面路按标准断面加宽）：车行道宽 = 车道数 × 车道宽 + 两边路缘带各 0.5 米
#   车道宽：快速路 / 主干道 / 次干道 / 匝道 3.5 米，支路 3.25 米，小区路 / 无等级路 3.0 米
#   车道数：OSM 标了的照标；没标的按等级（双向 / 单向）：快速路 6 / 3，主干道 4 / 3，次干道 4 / 2（老城片区 2 / 2），支路 2 / 2，其余 2 / 1，匝道 1
#   只加宽不收窄；加宽后路缘 + 人行道不能压楼（下面按楼距限宽）
LANEW = {'trunk': 3.5, 'primary': 3.5, 'secondary': 3.5, 'tertiary': 3.25, 'unclassified': 3.0, 'residential': 3.0,
         'trunk_link': 3.5, 'primary_link': 3.5, 'secondary_link': 3.5, 'tertiary_link': 3.5}
DEFL = {'trunk': (6, 3), 'primary': (4, 3), 'secondary': (4, 2), 'tertiary': (2, 2), 'unclassified': (2, 1), 'residential': (2, 1),
        'trunk_link': (1, 1), 'primary_link': (1, 1), 'secondary_link': (1, 1), 'tertiary_link': (1, 1)}
def _lanesN(t, hw, one, ln=None):
    try:
        n = int(float(t.get('lanes'))) if t.get('lanes') else 0
    except ValueError: n = 0
    if n > 0: return n
    if hw not in DEFL: return 2 if not one else 1
    if hw == 'secondary' and not one and ln is not None and OLDP.contains(ln.interpolate(.5, normalized=True)): return 2
    return DEFL[hw][1 if one else 0]
# 地编 2026-12-10 路面返修（用户拍板）：除 service（小区内部路、停车场通道、巷子）外，地面车行道至少 7 米（双车道断面）；高架匝道走高架那套断面，不在这里
MINW = 7.0
def _wd0(t, hw, one, ln=None):
    old = _wdOld(t, hw, one)
    if hw not in DEFL: return old if hw == 'service' else max(old, MINW)
    return max(old, _lanesN(t, hw, one, ln) * LANEW[hw] + 1.0, MINW)
# 辅路外挪（百度街景 湖滨南路辅路：主路和辅路之间是一条 4~5 米的绿篱 + 大树带）：OSM 里辅路的中心线画得贴着主路，
# 铺开宽度后两块路面几乎连在一起 → 和主干道平行、空当不到 4 米的那一段往外推，推到留出 4 米
def _flat(t):
    try: lay = int((t.get('layer') or '0').split(';')[0])
    except ValueError: lay = 0
    return lay == 0 and t.get('bridge') not in ('yes', 'viaduct') and t.get('tunnel') not in ('yes', 'building_passage', 'culvert') and t.get('covered') != 'yes'
_nodew = {}
for w in ways:
    if w.get('tags', {}).get('highway') in CW:
        for n_ in w.get('nodes', []): _nodew.setdefault(n_, []).append(w['id'])
def _dens8(raw):
    pts = [raw[0]]
    for a, b in zip(raw, raw[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1]); k = max(1, int(L // 8))
        for i in range(1, k + 1): pts.append((a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k))
    return pts
def _ends(w, group):
    if not w.get('nodes'): return [False, False]
    return [all(x in group for x in _nodew.get(w['nodes'][e], [])) and len(_nodew.get(w['nodes'][e], [])) <= 2 for e in (0, -1)]
def _smooth(sh, free):
    if not free[0]: sh[0] = (0.0, 0.0)
    if not free[-1]: sh[-1] = (0.0, 0.0)
    out = []
    for i in range(len(sh)):
        J = range(max(0, i - 1), min(len(sh), i + 2)); out.append((sum(sh[j][0] for j in J) / len(J), sum(sh[j][1] for j in J) / len(J)))
    if not free[0]: out[0] = (0.0, 0.0)
    if not free[-1]: out[-1] = (0.0, 0.0)
    return out
_SHIFT = {}
# 分幅主干道（两条反向单行道）：OSM 两幅中心线常只隔 6~9 米，铺开 10 米宽就叠成一块，中间放不下护栏
# → 两幅叠在一起的段各往外推一半，推到中间留 1 米（百度街景 湖滨南路：两幅主路之间一道白色钢护栏）
_M1 = {w['id']: w for w in ways if w.get('tags', {}).get('highway') in ('trunk', 'primary', 'secondary') and w['tags'].get('oneway') == 'yes' and _flat(w['tags']) and len(w['geometry']) >= 2}
_M1L = list(_M1.values()); _M1G = [LineString(wline(w)) for w in _M1L]; _M1W = [_wd0(w['tags'], w['tags']['highway'], True) for w in _M1L]
_M1T = STRtree(_M1G)
for ii, w in enumerate(_M1L):
    wd = _M1W[ii]; pts = _dens8(wline(w)); sh = []
    for i, (px, pz) in enumerate(pts):
        a = pts[max(0, i - 1)]; b = pts[min(len(pts) - 1, i + 1)]
        tx, tz = b[0] - a[0], b[1] - a[1]; T = math.hypot(tx, tz) or 1; tx, tz = tx / T, tz / T
        pp = Point(px, pz); best = None
        for k_ in _M1T.query(pp.buffer(20)):
            if k_ == ii: continue
            ml = _M1G[k_]; d = ml.distance(pp)
            if d < .8 or d > 20: continue
            pr = ml.project(pp); q0 = ml.interpolate(max(0, pr - 1)); q1 = ml.interpolate(min(ml.length, pr + 1))
            ox, oz = q1.x - q0.x, q1.y - q0.y; oT = math.hypot(ox, oz) or 1
            if (ox * tx + oz * tz) / oT > -.9: continue                     # 只认反向的那一幅
            need = (wd + _M1W[k_]) / 2 + 1.0 - d
            if need <= 0: continue
            if best is None or d < best[0]:
                q = ml.interpolate(pr); best = (d, (px - q.x) / d, (pz - q.y) / d, min(5.0, need / 2))
        sh.append((best[1] * best[3], best[2] * best[3]) if best else (0.0, 0.0))
    sm = _smooth(sh, _ends(w, _M1))
    if max(math.hypot(*v) for v in sm) > .3: _SHIFT[w['id']] = [(x + dx, z + dz) for (x, z), (dx, dz) in zip(pts, sm)]
print('分幅主路推开', len(_SHIFT), '条 / 候选', len(_M1))
_MAINS = []
for w in ways:
    t = w.get('tags', {}); hw = t.get('highway')
    if hw in ('trunk', 'primary') and _flat(t) and len(w['geometry']) >= 2:
        _MAINS.append((LineString(_SHIFT.get(w['id']) or wline(w)), _wd0(t, hw, t.get('oneway') == 'yes')))
_MT = STRtree([m[0] for m in _MAINS]) if _MAINS else None
_cand = {w['id']: w for w in ways if w.get('tags', {}).get('highway') in ('secondary', 'tertiary', 'unclassified') and w['tags'].get('oneway') == 'yes' and _flat(w['tags']) and len(w['geometry']) >= 2 and w['id'] not in _SHIFT}
_n0 = len(_SHIFT)
if _MT is not None:
    for wid, w in _cand.items():
        t = w['tags']; wd = _wd0(t, t['highway'], True)
        pts = _dens8(wline(w)); free = _ends(w, _cand)
        sh = []
        for i, (px, pz) in enumerate(pts):
            a = pts[max(0, i - 1)]; b = pts[min(len(pts) - 1, i + 1)]
            tx, tz = b[0] - a[0], b[1] - a[1]; T = math.hypot(tx, tz) or 1; tx, tz = tx / T, tz / T
            pp = Point(px, pz); best = None
            for k_ in _MT.query(pp.buffer(26)):
                ml, mw = _MAINS[k_]; d = ml.distance(pp)
                if d < .5 or d > 26: continue
                pr = ml.project(pp); q0 = ml.interpolate(max(0, pr - 1)); q1 = ml.interpolate(min(ml.length, pr + 1))
                ox, oz = q1.x - q0.x, q1.y - q0.y; oT = math.hypot(ox, oz) or 1
                if abs(ox * tx + oz * tz) / oT < .9: continue
                gap = d - mw / 2 - wd / 2
                if gap < -3.0 or gap >= 4: continue
                if best is None or d < best[0]:
                    q = ml.interpolate(pr); best = (d, (px - q.x) / d, (pz - q.y) / d, min(7.0, 4 - gap))
            sh.append((best[1] * best[3], best[2] * best[3]) if best else (0.0, 0.0))
        sm = _smooth(sh, free)
        if max(math.hypot(*v) for v in sm) > .3:
            _SHIFT[wid] = [(x + dx, z + dz) for (x, z), (dx, dz) in zip(pts, sm)]
print('辅路外挪', len(_SHIFT) - _n0, '条 / 候选', len(_cand))
# 楼距限宽：先读一遍楼的占地（GBFP 卫星图轮廓 + OSM 楼），沿路每 8 米量路中线到楼的距离（两头 10 米不量，那是路口），
#   取近的那一成（10% 分位，个别伸到路上的错轮廓不算）减人行道宽、减 0.3 米 = 一半宽的上限；加宽不超过它（原来就比它宽的照旧）
import shapefile as _shf
_EB = []
_R0 = _shf.Reader(os.path.join(ROOT, 'raw', 'gbfp', '2274_117.5_23.75_118.75_25.0_fujianCN.shp'))
for _k in range(len(_R0)):
    _sh = _R0.shape(_k); _b = _sh.bbox
    if not (_b[0] > W and _b[2] < E and _b[1] > S and _b[3] < N): continue
    _pp = _sh.points[:(_sh.parts[1] if len(_sh.parts) > 1 else len(_sh.points))]
    if len(_pp) >= 4:
        try:
            _g = Polygon([P(*q) for q in _pp]).buffer(0)
            if _g.area >= 14: _EB.append(_g)
        except Exception: pass
for w in ways:
    if 'building' in w.get('tags', {}) and len(w.get('geometry', [])) > 3:
        try: _EB.append(Polygon(wline(w)).buffer(0))
        except Exception: pass
_EBT = STRtree(_EB)
def _bclear(ln, sw):
    L = ln.length; out = []
    s_ = 10.0
    while s_ < L - 10:
        q = ln.interpolate(s_); near = _EBT.query(q.buffer(30))
        out.append(min([_EB[k].distance(q) for k in near] or [30]))
        s_ += 8
    if not out: return 1e9
    return float(np.percentile(out, 10)) - sw - .3
_nwide = [0, 0, 0]
for w in ways:
    t = w.get('tags', {})
    hw = t.get('highway')
    if hw not in CW and hw not in FW:
        continue
    try:
        lay_ = int((t.get('layer') or '0').split(';')[0])
    except ValueError:
        lay_ = 0
    if t.get('tunnel') in ('yes', 'building_passage', 'culvert'):
        if t.get('tunnel') == 'yes' and hw in CW:
            ugraw.append({'nodes': w['nodes'], 'pts': wline(w), 'w': CW[hw], 'kind': 'tunnel', 'layer': min(-1, lay_)})
        continue
    if lay_ < 0 or t.get('covered') == 'yes' or t.get('location') == 'underground':   # 地道、下穿通道：地面上不画，下面单独做路堑
        if hw in CW and t.get('covered') != 'yes':
            wd_ = CW[hw]
            try:
                if t.get('lanes'): wd_ = max(wd_ * .6, float(t['lanes']) * 3.4 + (0 if t.get('oneway') == 'yes' else .6))
            except ValueError: pass
            ugraw.append({'nodes': w['nodes'], 'pts': wline(w), 'w': wd_, 'kind': 'trench', 'layer': lay_})
        continue
    if t.get('name') == '演武大桥' and hw in CW:
        deckraw.append({'nodes': w['nodes'], 'pts': wline(w), 'w': int(t.get('lanes', 2)) * 3.5 + 1.6, 'layer': int(t.get('layer', '1') or 1), 'kind': 'main', 'lanes': int(t.get('lanes', 2)), 'via': t.get('bridge') == 'viaduct'})
        continue
    pts = _SHIFT.get(w['id']) or wline(w)
    if len(pts) < 2:
        continue
    ln = LineString(pts)
    lanes = t.get('lanes')
    one = t.get('oneway') == 'yes'
    if hw in CW:
        wd = _wd0(t, hw, one, ln); _wo = _wdOld(t, hw, one)
        if wd > _wo + .05:
            _sw = (min(SIDE[hw], 2.0) if _oldSmall(ln, hw) else SIDE[hw]) if hw in SIDE else 0
            _lim = 2 * _bclear(ln, _sw)
            if _lim < wd: _nwide[2] += 1
            wd = max(_wo, min(wd, _lim), 0 if hw == 'service' else MINW); _nwide[0 if wd > _wo + .05 else 1] += 1   # 楼距限宽也不低于 7 米
        if hw in ('residential', 'service', 'unclassified', 'living_street') and ln.intersection(ZCZV).length >= .5 * ln.length:
            foot.append(ln.buffer(2.4, cap_style=1, join_style=2)); _zczn += 1
            continue
        if t.get('name') == '中山路':          # 中山路是步行街：石板路面，骑楼另做
            foot.append(ln.buffer(8.3, cap_style=2, join_style=2))
            continue
        br = t.get('bridge') in ('yes', 'viaduct') or int(t.get('layer', '0') or 0) > 0
        if br:
            deckraw.append({'nodes': w['nodes'], 'pts': pts, 'w': _wo + 1, 'layer': max(1, int(t.get('layer', '1') or 1)), 'kind': 'car', 'lanes': 0, 'via': t.get('bridge') == 'viaduct'})
            continue
        car.append(ln.buffer(wd / 2, cap_style=1, join_style=2))
        if hw in SIDE:
            side.append(ln.buffer(wd / 2 + (min(SIDE[hw], 2.0) if _oldSmall(ln, hw) else SIDE[hw]), cap_style=1, join_style=2))   # 老城：窄人行道
        roadlines.append((ln, wd, hw, one, _lanesN(t, hw, one, ln) if wd >= _lanesN(t, hw, one, ln) * 3.0 + .5 else max(1, int(wd // 3.25)), t.get('name', '')))   # 车道数按标准断面（加宽受楼距限制没够宽的按实际宽度折算）
    else:
        if t.get('bridge') in ('yes', 'viaduct') and hw != 'pedestrian':
            deckraw.append({'nodes': w['nodes'], 'pts': pts, 'w': FW[hw] + 1.2, 'layer': max(1, int(t.get('layer', '1') or 1)), 'kind': 'foot', 'lanes': 0})
            continue
        foot.append(ln.buffer(FW[hw] / 2, cap_style=1, join_style=2))
carU = unary_union(car).buffer(0)
print('地面路按标准断面加宽', _nwide[0], '条；楼太近没加宽', _nwide[1], '条；受楼距限制的', _nwide[2], '条')
print('曾厝垵村里改成步行巷的路', _zczn)
# 单独建模的高楼（按 OSM 轮廓/地块）让开车行道：轮廓压到路面的部分裁掉（路边留 1.5 米）
for _k in ('fortune', 'ccb', 'xib', 'lvfa', 'coast'):
    if _k in LMK and 'p' in LMK[_k]:
        _pg = Polygon(LMK[_k]['p']).buffer(0); _cl = _pg.difference(carU.buffer(1.5))
        if not _cl.is_empty and _cl.area < _pg.area - 2:
            _cl = max(_cl.geoms, key=lambda q: q.area) if hasattr(_cl, 'geoms') else _cl
            LMK[_k]['p'] = [[round(x, 1), round(z, 1)] for x, z in list(_cl.simplify(.4).exterior.coords)[:-1]]
            print('地标让路', _k, round(_pg.area), '→', round(_cl.area))
sideU = unary_union(side).difference(carU).buffer(0)
footU = unary_union(foot).difference(carU).difference(sideU).buffer(0)
# ---------- 沿道路修整地形：每条路取纵断面、沿路平滑（±45 米），路面和两边 10 米过渡带压到这个坡度上 ----------
# 高程瓦片 10 米一格、还混着楼和树：不修的话路面会跟着噪点起伏、上坡下坡也不顺
SUMH = np.zeros(H.shape); SUMW = np.zeros(H.shape); BMAX = np.zeros(H.shape)
for ln, wd, hw, one, nl, nm in roadlines:
    L = ln.length
    if L < 8: continue
    n = max(2, int(L / 5) + 1)
    ss = np.linspace(0, L, n)
    P_ = [ln.interpolate(v) for v in ss]
    raw = np.array([ground(q.x, q.y) for q in P_])
    if raw.max() < .5: continue
    k = max(1, int(45 / (L / (n - 1))))
    pad = np.pad(raw, k, mode='edge'); ker = np.ones(2 * k + 1) / (2 * k + 1)
    sm_ = np.convolve(pad, ker, mode='valid')
    rc, rb = wd / 2 + 3, 10.0
    for q, hs in zip(P_, sm_):
        i0, i1 = int((q.x - rc - rb - gx0) / CELL), int((q.x + rc + rb - gx0) / CELL) + 1
        j0, j1 = int((q.y - rc - rb - gz0) / CELL), int((q.y + rc + rb - gz0) / CELL) + 1
        i0, j0 = max(0, i0), max(0, j0); i1, j1 = min(GNX - 1, i1), min(GNZ - 1, j1)
        if i1 < i0 or j1 < j0: continue
        xs = gx0 + np.arange(i0, i1 + 1) * CELL; zs = gz0 + np.arange(j0, j1 + 1) * CELL
        dd = np.hypot(xs[None, :] - q.x, zs[:, None] - q.y)
        wgt = np.clip(1 - (dd - rc) / rb, 0, 1)
        SUMH[j0:j1 + 1, i0:i1 + 1] += wgt * hs; SUMW[j0:j1 + 1, i0:i1 + 1] += wgt
        np.maximum(BMAX[j0:j1 + 1, i0:i1 + 1], wgt, out=BMAX[j0:j1 + 1, i0:i1 + 1])
msk = (SUMW > 0) & inl
Hroad = np.where(SUMW > 0, SUMH / np.maximum(SUMW, 1e-6), H)
H = np.where(msk, H * (1 - BMAX) + Hroad * BMAX, H)
print('沿路修整地形格子', int(msk.sum()))

# ---------- 桥和高架的高度：按 OSM 节点连接算 ----------
# 落地点：和地面道路共用的节点（包括主线中间接进来的匝道节点）。跨过地面道路/铁路的桥按 layer 抬高；
# 只跨水、跨空地的桥贴近地面；匝道以 5.5% 的坡度从落地点升起、并顺着连接爬到主线的高度
import heapq
from collections import defaultdict
groundN = set()
for w in ways:
    t = w.get('tags', {})
    if 'highway' in t and t.get('tunnel') not in ('yes', 'building_passage') and not (t.get('bridge') in ('yes', 'viaduct') or int((t.get('layer') or '0').split(';')[0] or 0) > 0):
        groundN.update(w.get('nodes', []))
rail = unary_union([LineString(wline(w)).buffer(4) for w in ways if w.get('tags', {}).get('railway') in ('rail', 'light_rail', 'subway') and w['tags'].get('tunnel') != 'yes' and len(w['geometry']) > 1]) if any(w.get('tags', {}).get('railway') for w in ways) else Polygon()
underP = shapely.prepared.prep(unary_union([carU, rail]).buffer(0))
HL = {1: 7.0, 2: 12.5, 3: 17.5, 4: 22.5, 5: 27.0}
SLOPE = .055
coord, adj, Tn = {}, defaultdict(list), defaultdict(float)
for dw in deckraw:
    ln = LineString(dw['pts'])
    L = ln.length
    over = False
    s_ = 20.0
    while s_ < L - 20:
        q = ln.interpolate(s_)
        if underP.contains(q):
            over = True; break
        s_ += 4
    if dw['kind'] == 'main':
        T = HL.get(dw['layer'], 7) if over else 6.0
    elif dw['kind'] == 'foot':
        T = 5.6 if over else 1.6
    else:
        # 标了 viaduct 的就是高架（哪怕底下没有路）；layer ≥ 2 也是高架
        T = HL.get(dw['layer'], 7) if (over or dw.get('via') or dw['layer'] >= 2) else 2.2
    dw['over'], dw['T'] = over, T
    for nid, (x, z) in zip(dw['nodes'], dw['pts']):
        coord[nid] = (x, z); Tn[nid] = max(Tn[nid], T)
    for a, b, pa, pb in zip(dw['nodes'], dw['nodes'][1:], dw['pts'], dw['pts'][1:]):
        Lab = math.hypot(pb[0] - pa[0], pb[1] - pa[1]); adj[a].append((b, Lab)); adj[b].append((a, Lab))
# 高的往低的地方顺坡传（匝道爬到主线高度）
hq = [(-v, n) for n, v in Tn.items()]
heapq.heapify(hq)
while hq:
    v, n = heapq.heappop(hq); v = -v
    if v < Tn[n] - 1e-6: continue
    for m, Lm in adj[n]:
        nv = v - SLOPE * Lm
        if nv > Tn[m] + 1e-6: Tn[m] = nv; heapq.heappush(hq, (-nv, m))
# 离落地点的距离
dist = {n: 0.0 for n in coord if n in groundN}
hq = [(0.0, n) for n in dist]
while hq:
    d, n = heapq.heappop(hq)
    if d > dist.get(n, 1e18): continue
    for m, Lm in adj[n]:
        nd = d + Lm
        if nd < dist.get(m, 1e18): dist[m] = nd; heapq.heappush(hq, (nd, m))
hAbove = {n: min(Tn[n], SLOPE * dist.get(n, 1e18)) for n in coord}
yanwu = []
for dw in deckraw:
    out = []
    pts, ns = dw['pts'], dw['nodes']
    for k in range(len(pts) - 1):
        (ax_, az_), (bx_, bz_) = pts[k], pts[k + 1]
        L = math.hypot(bx_ - ax_, bz_ - az_); m = max(1, int(L / 6))
        ha, hb = hAbove[ns[k]], hAbove[ns[k + 1]]
        for j in range(m):
            f = j / m; x, z = ax_ + (bx_ - ax_) * f, az_ + (bz_ - az_) * f
            out.append([round(x, 1), round(z, 1), round(max(ground(x, z), 0) + ha + (hb - ha) * f + .05, 2)])
    x, z = pts[-1]; out.append([round(x, 1), round(z, 1), round(max(ground(x, z), 0) + hAbove[ns[-1]] + .05, 2)])
    decks.append({'p': out, 'w': round(dw['w'], 1), 'layer': dw['layer'], 'k': dw['kind'], 'lanes': dw['lanes'], 'over': dw['over']})
# ---------- 地道：隧道洞口；没盖顶的下穿道做成路堑（从接地面的点按 5.5% 往下，最深 6.5 米/层），地形挖下去 ----------
portals, trenches = [], []
for ug in ugraw:
    if ug['kind'] != 'tunnel': continue
    for k, k2 in ((0, 1), (len(ug['pts']) - 1, len(ug['pts']) - 2)):
        if ug['nodes'][k] in groundN and 0 <= k2 < len(ug['pts']):
            (x, z), (x2, z2) = ug['pts'][k], ug['pts'][k2]
            portals.append([round(x, 1), round(z, 1), round(math.atan2(x2 - x, z2 - z), 3), round(ug['w'] + 2, 1)])
# 路堑：节点图上量离接地点的距离
tadj, tco, tT = defaultdict(list), {}, {}
TR = [ug for ug in ugraw if ug['kind'] == 'trench']
for ug in TR:
    for nid, q in zip(ug['nodes'], ug['pts']):
        tco[nid] = q; tT[nid] = max(tT.get(nid, 0), 6.5 * min(3, -ug['layer']))
    for a, b, pa, pb in zip(ug['nodes'], ug['nodes'][1:], ug['pts'], ug['pts'][1:]):
        Lab = math.hypot(pb[0] - pa[0], pb[1] - pa[1]); tadj[a].append((b, Lab)); tadj[b].append((a, Lab))
tdist = {n: 0.0 for n in tco if n in groundN}
hq = [(0.0, n) for n in tdist]
while hq:
    d, n = heapq.heappop(hq)
    if d > tdist.get(n, 1e18): continue
    for m, Lm in tadj[n]:
        nd = d + Lm
        if nd < tdist.get(m, 1e18): tdist[m] = nd; heapq.heappush(hq, (nd, m))
tDepth = {n: min(tT[n], SLOPE * tdist.get(n, 1e18)) for n in tco}
carP0 = shapely.prepared.prep(carU)
cutM = np.zeros(H.shape, dtype=bool); cutY = np.full(H.shape, 1e9)
for ug in TR:
    out = []; pts, ns = ug['pts'], ug['nodes']
    for k in range(len(pts) - 1):
        (ax_, az_), (bx_, bz_) = pts[k], pts[k + 1]; L = math.hypot(bx_ - ax_, bz_ - az_); m = max(1, int(L / 5))
        for j in range(m):
            f = j / m; x, z = ax_ + (bx_ - ax_) * f, az_ + (bz_ - az_) * f
            dep = tDepth[ns[k]] + (tDepth[ns[k + 1]] - tDepth[ns[k]]) * f; g = ground(x, z)
            out.append([round(x, 1), round(z, 1), round(g - dep, 2), round(g, 2)])
    x, z = pts[-1]; g = ground(x, z); out.append([round(x, 1), round(z, 1), round(g - tDepth[ns[-1]], 2), round(g, 2)])
    trenches.append({'p': out, 'w': round(ug['w'], 1)})
    # 挖地形：路面范围内（跨过去的地面道路下面不挖，那就是下穿）
    for x, z, y, g in out:
        if g - y < .8: continue
        r = ug['w'] / 2 + 1
        i0, i1 = max(0, int((x - r - gx0) / CELL)), min(GNX - 1, int((x + r - gx0) / CELL) + 1)
        j0, j1 = max(0, int((z - r - gz0) / CELL)), min(GNZ - 1, int((z + r - gz0) / CELL) + 1)
        for jj in range(j0, j1 + 1):
            for ii in range(i0, i1 + 1):
                cx, cz = gx0 + ii * CELL, gz0 + jj * CELL
                if math.hypot(cx - x, cz - z) <= r and not carP0.contains(Point(cx, cz)):
                    cutM[jj, ii] = True; cutY[jj, ii] = min(cutY[jj, ii], y - .4)
H = np.where(cutM, np.minimum(H, cutY), H)
print('隧道洞口', len(portals), '下穿路堑', len(trenches), '挖地形格子', int(cutM.sum()))
print('桥/高架', len(decks), '跨路的', sum(d['over'] for d in decks), '人行天桥', sum(d['k'] == 'foot' for d in decks))
print('车道 km²', round(carU.area / 1e6, 3), '人行道', round(sideU.area / 1e6, 3), '步道', round(footU.area / 1e6, 3))
carP, sideP = shapely.prepared.prep(carU.buffer(.5)), shapely.prepared.prep(sideU)

# ===== 地编 2026-12-03 地面道路标准化（用户截图 docs/img/用户反馈/1203_斑马线和路面标线乱.webp；总策划：路口合成一块铺装、里面不画车道线，
#   斑马线垂直于路、白色 0.45 米条 0.6 米缝、和停止线对齐，杆子只立在人行道 / 隔离带上）=====
# 路口：两条以上的路（不算 service、living_street）在同一处相交 / 搭上，那一处伸出去的「路臂」≥ 3 条。
# 每条路臂从路口中心往外每 1 米取一道横断面：这道横断面还压着别的路（方向差 > 20°）的车行道，就还在路口里；第一次不压了，路口到这为止（d）。
#   斑马线：d 往外 1 米起铺，长 zl（主干道 5 米、次干道 / 支路 4 米、小路 3 米），宽 = 这条路的车行道宽，条纹顺着路走、方向取脚下的路向——和路垂直。
#   停止线：斑马线外 1.5 米，只画进路口那半幅（单行道驶出路口的那臂不画），0.4 米宽白实线。
#   导向箭头：停止线外 6 米，每条进口车道一个（最左转弯、最右直右、其余直行）。
#   路口铺装：路口范围 + 斑马线 + 停止线这一段，所有车道线、黄线、边线都断开。
# 有信号的路口（两条以上不同名的主次干道 / 支路相交）：每臂斑马线 + 停止线 + 箭头 + 红绿灯；
# 主路上的小路口（只有一条主次干道）：只在小路那几臂画斑马线（主路的线在路口范围里照样断开）。
from shapely.ops import substring as _substr
from shapely.prepared import prep as _prep
from shapely.strtree import STRtree as _STR
MAJ = ('trunk', 'primary', 'secondary', 'tertiary')
if os.environ.get('ROADDUMP'):      # 调路口用：路网算完存一份就退出（ROADDUMP=文件路径）
    import pickle
    pickle.dump({'roadlines': roadlines, 'carU': carU, 'sideU': sideU, 'marks0': len(marks)}, open(os.environ['ROADDUMP'], 'wb')); raise SystemExit
def _junctions():
    _JRI = [i for i, r in enumerate(roadlines) if r[2] not in ('service', 'living_street') and r[1] >= 4]
    _JRL = [roadlines[i][0] for i in _JRI]
    _JT = _STR(_JRL)
    _PF = {i: roadlines[i][0].buffer(roadlines[i][1] / 2, cap_style=2, join_style=2) for i in _JRI}
    _PFL = {i: _prep(g) for i, g in _PF.items()}
    def _tan(ln, s):
        L = ln.length; a = ln.interpolate(max(0, s - 1.5)); b = ln.interpolate(min(L, s + 1.5))
        dx, dz = b.x - a.x, b.y - a.y; T = math.hypot(dx, dz) or 1
        return dx / T, dz / T
    _jp = []
    for a in _JRI:
        la = roadlines[a][0]
        for kk in _JT.query(la.buffer(1.5)):
            b = _JRI[kk]
            if b <= a: continue
            lb = roadlines[b][0]
            P = []
            x = la.intersection(lb)
            P += [g for g in (x.geoms if hasattr(x, 'geoms') else [x]) if isinstance(g, Point)]
            for e in (Point(la.coords[0]), Point(la.coords[-1])):
                if e.distance(lb) < 1.5: P.append(e)
            for e in (Point(lb.coords[0]), Point(lb.coords[-1])):
                if e.distance(la) < 1.5: P.append(e)
            for p in P: _jp.append((p.x, p.y, a, b))
    _cl, _cg = [], {}
    for x, z, a, b in _jp:
        kx, kz = int(x // 4), int(z // 4); hit = None
        for di in (-1, 0, 1):
            for dj in (-1, 0, 1):
                for c in _cg.get((kx + di, kz + dj), []):
                    if math.hypot(c['x'] - x, c['z'] - z) < 3: hit = c; break
                if hit: break
            if hit: break
        if hit is None:
            hit = {'x': x, 'z': z, 'r': set()}; _cl.append(hit); _cg.setdefault((kx, kz), []).append(hit)
        hit['r'].update((a, b))
    JX = []
    for c in _cl:
        C = Point(c['x'], c['z']); arms = []
        for i in c['r']:
            ln = roadlines[i][0]; L = ln.length; s = ln.project(C)
            if s > 2: arms.append([i, s, -1])
            if L - s > 2: arms.append([i, s, 1])
        corner = False
        if len(arms) == 2:                                    # 两条路首尾相接：拐角大于 35° 的转角也当路口（转角里不画线，不画斑马线）；顺着走的是同一条路接续
            (i1, s1, g1), (i2, s2, g2) = arms
            t1, t2 = _tan(roadlines[i1][0], s1), _tan(roadlines[i2][0], s2)
            if (g1 * t1[0]) * (g2 * t2[0]) + (g1 * t1[1]) * (g2 * t2[1]) < math.cos(math.radians(145)): continue
            corner = True
        elif len(arms) < 3: continue
        near = [_JRI[k] for k in _JT.query(C.buffer(45))]
        for arm in arms:
            i, s0, sg = arm; ln, wd = roadlines[i][0], roadlines[i][1]; L = ln.length
            a0, a1 = (s0, min(L, s0 + 42)) if sg > 0 else (max(0, s0 - 42), s0)
            seg42 = _substr(ln, a0, a1)
            others = [k for k in near if k != i and _PFL[k].intersects(seg42)]
            d, s = 0.0, 0.0
            while s <= 40:
                st = s0 + sg * s
                if st < 0 or st > L: break
                p = ln.interpolate(st); tx, tz = _tan(ln, st); h = wd / 2 - .3
                cs = LineString([(p.x + tz * h, p.y - tx * h), (p.x - tz * h, p.y + tx * h)])
                hit = False
                for k in others:
                    if not _PFL[k].intersects(cs): continue
                    lk = roadlines[k][0]; ux, uz = _tan(lk, lk.project(p))
                    if abs(ux * tx + uz * tz) < .94: hit = True; break
                if not hit: break
                d = s; s += 1
            arm.append(d + .5)
        c['arms'] = arms
        names = {roadlines[i][5] for i in c['r'] if roadlines[i][2] in MAJ}           # 没名字的主次干道合算一个（单行道分岔不当成两条路相交）
        c['sig'] = len(names) >= 2 and not corner
        c['maj'] = len(names) >= 1 and not corner
        JX.append(c)
    def _armpoly(i, s0, sg, a, b, extra=.6):
        ln, wd = roadlines[i][0], roadlines[i][1]; L = ln.length
        u0, u1 = (s0 + a, s0 + b) if sg > 0 else (s0 - b, s0 - a)
        u0, u1 = max(0, u0), min(L, u1)
        if u1 - u0 < .05: return None
        return _substr(ln, u0, u1).buffer(wd / 2 + extra, cap_style=2, join_style=2)
    _cores = []
    for c in JX:
        ps = [q for q in (_armpoly(i, s0, sg, 0, d) for i, s0, sg, d in c['arms']) if q is not None]
        c['core'] = unary_union(ps).buffer(.3) if ps else Point(c['x'], c['z']).buffer(3)
        _cores.append(c['core'])
    _coreT = _STR(_cores)
    zebras, stopl, arrows = [], [], []
    _zT = []
    # 同一条路上相距 35 米以内、横路同名的两个路口（双幅路相交时的四个口）：中间那段整段算路口，里面不画线
    _rjs = defaultdict(list)
    for ci, c in enumerate(JX):
        for i, s0, sg, d in c['arms']: _rjs[i].append((s0, ci))
    for ci, c in enumerate(JX):
        cutp = []
        for i, s0, sg, d in c['arms']:
            ln, wd, hw, one, nl, nm = roadlines[i]; L = ln.length
            cutlen = d
            ok = c['maj'] and hw in CW and hw not in ('service', 'living_street') and wd >= 5.5 and (c['sig'] or hw not in MAJ)
            zl = 5.0 if hw in ('trunk', 'primary') else 4.0 if hw in MAJ or hw.endswith('_link') else 3.0
            rem = (L - s0) if sg > 0 else s0
            # 斑马线从路口边外 1 米起，往外一米一米挪（最多 12 米），挪到：不压别的路口、不压别的路的车行道（并进来 / 分岔的路也算）、
            #   脚下这段路是直的（斑马线两头路向差 < 8°）、在车行道上——第一个满足的位置铺；都不满足就不铺
            found = None
            for ex in range(0, 13) if ok else []:
                z0 = d + 1.0 + ex; sz = z0 + zl / 2
                if rem < sz + zl / 2 + 6: break
                st = s0 + sg * sz; p = ln.interpolate(st)
                _pa, _pb = ln.interpolate(max(0, st - zl / 2 - 1)), ln.interpolate(min(L, st + zl / 2 + 1)); tx, tz = _pb.x - _pa.x, _pb.y - _pa.y; _tl = math.hypot(tx, tz) or 1; tx, tz = tx / _tl, tz / _tl   # 斑马线整段长度上的平均路向
                t1, t2 = _tan(ln, max(0, st - zl / 2)), _tan(ln, min(L, st + zl / 2))
                if t1[0] * t2[0] + t1[1] * t2[1] < math.cos(math.radians(8)): continue
                ux, uz = sg * tx, sg * tz
                vx, vz = uz, -ux
                rect = Polygon([(p.x + ux * su + vx * sv, p.y + uz * su + vz * sv) for su, sv in ((-zl / 2, -wd / 2), (zl / 2, -wd / 2), (zl / 2, wd / 2), (-zl / 2, wd / 2))])
                if not carP.contains(p) or any(k != ci and _cores[k].intersects(rect) for k in _coreT.query(rect)): continue
                _rs = rect.buffer(-.3); clash = False
                for kk in _JT.query(_rs):
                    k = _JRI[kk]
                    if k == i: continue
                    if _PFL[k].intersects(_rs) and _PF[k].intersection(_rs).area > .5:
                        lk = roadlines[k][0]; _tb = _tan(lk, lk.project(p)); wk = roadlines[k][1]
                        if abs(_tb[0] * tx + _tb[1] * tz) > .985 and lk.buffer(wk / 2).intersection(ln).length > 25 and (wk < wd or (wk == wd and k > i)): continue   # 同向并排、比自己窄的那条压着不算（斑马线铺在宽的那条上）
                        clash = True; break
                if clash: continue
                found = (z0, p, ux, uz); break
            if found:
                z0, p, ux, uz = found
                dup = any(math.hypot(q[0] - p.x, q[1] - p.y) < 4 for q in _zT if abs(math.cos(q[2] - math.atan2(ux, uz))) > .9)
                if not dup:
                    a_ = math.atan2(ux, uz)
                    zebras.append([round(p.x, 2), round(p.y, 2), round(a_, 4), round(wd, 1), zl, 1 if c['sig'] else 0, i, sg])
                    _zT.append((p.x, p.y, a_))
                    cutlen = z0 + zl
                    if c['sig'] and wd >= 6:
                        ss = z0 + zl + 1.5; stS = s0 + sg * ss
                        if 0 <= stS <= L:
                            q = ln.interpolate(stS); tx, tz = _tan(ln, stS); ux, uz = sg * tx, sg * tz; Rx, Rz = uz, -ux
                            inc = (not one) or sg < 0
                            if inc:
                                lo, hi = (.3, wd / 2 - .3) if not one else (-wd / 2 + .3, wd / 2 - .3)
                                stopl.append(LineString([(q.x + Rx * lo, q.y + Rz * lo), (q.x + Rx * hi, q.y + Rz * hi)]))
                                cutlen = ss + .3
                                sa = ss + 6
                                if rem >= sa + 6:
                                    q2 = ln.interpolate(s0 + sg * sa); tx, tz = _tan(ln, s0 + sg * sa); ux, uz = sg * tx, sg * tz; Rx, Rz = uz, -ux
                                    per = max(1, nl // 2) if not one else max(1, nl)
                                    lw = (wd / 2) / per if not one else wd / per
                                    for k in range(per):
                                        off = (k + .5) * lw if not one else -wd / 2 + (k + .5) * lw
                                        t_ = 0 if per == 1 else (1 if per >= 3 else 3) if k == 0 else 2 if k == per - 1 else 0
                                        arrows.append([round(q2.x + Rx * off, 2), round(q2.y + Rz * off, 2), round(math.atan2(-ux, -uz), 3), t_])
            _nm = {roadlines[k][5] for k in c['r'] if k != i and roadlines[k][5]}
            _nx = [abs(s1 - s0) for s1, cj in _rjs[i] if cj != ci and (s1 - s0) * sg > 1 and abs(s1 - s0) <= 35 and _nm & {roadlines[k][5] for k in JX[cj]['r'] if k != i}]   # 只连「横路是同一条（同名）」的两个口：双幅路相交那个方框
            if _nx: cutlen = max(cutlen, min(_nx))
            q = _armpoly(i, s0, sg, 0, cutlen)
            if q is not None: cutp.append((i, q))
        c['cut'] = cutp
    print('路口', len(JX), '有信号', sum(c['sig'] for c in JX), '斑马线', len(zebras), '停止线', len(stopl), '导向箭头', len(arrows))
    # 每条路要断开标线的范围：它所在的每个路口（整个路口 + 各臂斑马线 / 停止线段），
    # 加上压在别的路（不是首尾相接的同一条路）车行道上的那段（斜着并进来的路、分岔、贴着走叠在一起的路）——重叠的路面就是路口，里面一律不画线
    _rcut, _rcutE = defaultdict(list), defaultdict(list)
    for c in JX:
        rs = c['r']
        for i in rs:
            _rcut[i] += [q for _, q in c['cut']]
    for i in _JRI + [i for i, r in enumerate(roadlines) if r[2] == 'living_street']:   # 地编 12-10：生活街道也画标线了，压在别的路面上那段一样断开
        ln, wd = roadlines[i][0], roadlines[i][1]
        for kk in _JT.query(ln.buffer(wd / 2)):
            k = _JRI[kk]
            if k == i: continue
            wk = roadlines[k][1]
            lk = roadlines[k][0]
            cont = False
            for e in (0, -1):
                for f in (0, -1):
                    if Point(ln.coords[e]).distance(Point(lk.coords[f])) < 1.0 and not any(math.hypot(c['x'] - ln.coords[e][0], c['z'] - ln.coords[e][1]) < 3 for c in _cg.get((int(ln.coords[e][0] // 4), int(ln.coords[e][1] // 4)), [])):   # 接口是路口（分岔）的不算首尾相接
                        ta = _tan(ln, 0 if e == 0 else ln.length); tb = _tan(lk, 0 if f == 0 else lk.length)
                        if abs(ta[0] * tb[0] + ta[1] * tb[1]) > .85: cont = True
            if cont: continue
            g = lk.buffer(max(.5, wk / 2), cap_style=3, join_style=2)        # 两头方头（往外多半个路宽）：路头搭在别的路上那一块也算
            _ov = g.intersection(ln)
            if not _ov.is_empty and _ov.length > 0:                            # 同向并排叠着走的两条（OSM 主路 + 辅路画得挤在一起）：只断窄的那条，宽的照画
                _m = _ov.interpolate(.5, normalized=True); _ta = _tan(ln, ln.project(_m)); _tb = _tan(lk, lk.project(_m))
                if _ov.length > 25 and abs(_ta[0] * _tb[0] + _ta[1] * _tb[1]) > .985 and not (wk > wd or (wk == wd and k < i)):
                    _rcutE[i].append(g); continue                              # 宽的那条：车道线照画，路边白实线在窄的那条路面里断开（合起来的路面只在外沿留边线）
            if g.intersects(ln): _rcut[i].append(g)
    return _JRI, JX, zebras, stopl, arrows, _rcut, _rcutE
_JRI, JX, zebras, stopl, arrows, _rcut, _rcutE = _junctions()

# 标线：双向路中间双黄线，多车道白虚线，边线白实线
# 路口里不画：一条路碰上差不多宽或更宽的路，就在对方车行道范围内（路口点周围）把自己的标线断开——实景标线停在停止线/斑马线前，
# 支路的双黄线不会一直画到主路中间
from shapely.strtree import STRtree as _STR
_mkT = _STR([r[0] for r in roadlines])
def _mkadd(tp, g, cut):
    if g.is_empty: return
    if cut is not None and not cut.is_empty:
        g = g.difference(cut)
    for q in (g.geoms if hasattr(g, 'geoms') else [g]):
        if isinstance(q, LineString) and q.length >= 3: marks.append((tp, q))
_nmc = 0
for _i, (ln, wd, hw, one, lanes, nm) in enumerate(roadlines):
    if hw == 'service' or wd < 6:   # 地编 12-10：生活街道加宽到 7 米以后也画标线
        continue
    seg = ln.simplify(.3)
    _cut = unary_union(_rcut[_i]) if _rcut.get(_i) else None          # 地编 12-03：按上面量出来的路口范围断开（原来按相交点画圆断，同一条路断成两段的接口处也断）
    if _cut is not None: _nmc += 1
    _m0 = len(marks)
    if not one:
        for o in (-.15, .15):
            marks.append(('y', seg.offset_curve(o)))
        per = max(1, lanes // 2)
        for k in range(1, per):
            for sd in (-1, 1):
                marks.append(('d', seg.offset_curve(sd * (k * (wd / 2) / per))))
    else:
        for k in range(1, max(1, lanes)):
            marks.append(('d', seg.offset_curve(-wd / 2 + k * wd / lanes)))
    if _oldSmall(ln, hw):                                                         # 老城小马路：路缘一道禁停黄线
        for sd in (-1, 1):
            marks.append(('y', seg.offset_curve(sd * (wd / 2 - .35))))
    else:                                                                         # 地编 12-10（用户样板）：每条车行道两侧连续白色边实线，路口处断开（原来只有快速路、主次干道有）
        for sd in (-1, 1):
            marks.append(('e', seg.offset_curve(sd * (wd / 2 - .5))))
    _new = marks[_m0:]; del marks[_m0:]
    _cutE = unary_union(_rcut.get(_i, []) + _rcutE[_i]) if _rcutE.get(_i) else _cut
    for tp, g in _new: _mkadd(tp, g, _cutE if tp == 'e' else _cut)
print('标线在路口断开的路', _nmc)
for _g in stopl: marks.append(('s', _g))


# ---------- 楼 ----------
R = shapefile.Reader(os.path.join(ROOT, 'raw', 'gbfp', '2274_117.5_23.75_118.75_25.0_fujianCN.shp'))
osm_bld = []
for w in ways:
    t = w.get('tags', {})
    if 'building' in t and len(w['geometry']) > 3:
        try:
            osm_bld.append((Polygon(wline(w)).buffer(0), t))
        except Exception:
            pass
from shapely.strtree import STRtree
obt = STRtree([p for p, _ in osm_bld])
streetP = shapely.prepared.prep(unary_union([carU, sideU, footU]).buffer(0))
STY = ['low', 'mid', 'res', 'office', 'old', 'villa', 'xmu', 'temple']
nosmh = 0
buildings = []
skipped = {'tower': 0, 'zsl': 0, 'sea': 0}
# 楼的占地减掉路面（车道、人行道、步道）：GBFP 轮廓是从卫星图提的，有不少伸到路上（走路、开车会被挡）；被路切开的拆成几栋
STREETU = unary_union([carU, sideU, footU]).buffer(0)
# 球场、跑道（含手工补的厦大两圈跑道）：楼也不能占
HANDTRACK = (1485932619, 1485989280)
_sp = []
for w in ways:
    t = w.get('tags', {})
    if t.get('leisure') in ('pitch', 'track') and len(w['geometry']) > 3 and w['geometry'][0] == w['geometry'][-1]:
        try:
            pg = Polygon(wline(w)).buffer(0)
        except Exception:
            continue
        _sp.append(pg)
        if w['id'] in HANDTRACK: _sp.append(pg.buffer(10, join_style=1))
SPORTU = unary_union(_sp).buffer(0) if _sp else Polygon()
# 大球场、田径场压平（实景里都是平的，DEM 把上弦场做成了斜坡）：场内取 30% 分位高程，场外 18 米内平滑过渡
nflat = 0
for sp_ in list(SPORTU.geoms if hasattr(SPORTU, 'geoms') else [SPORTU]) + FLAT:
    fixlv = None
    if isinstance(sp_, tuple): sp_, fixlv = sp_                       # (范围, 指定高度)：压到这个高度
    if not isinstance(sp_, Polygon) or (sp_.area < 4000 and fixlv is None and not any(sp_ is f for f in FLAT)): continue
    bx0, by0, bx1, by1 = sp_.bounds
    i0, i1 = max(0, int((bx0 - 25 - GX[0, 0]) / CELL)), min(GX.shape[1], int((bx1 + 25 - GX[0, 0]) / CELL) + 2)
    j0, j1 = max(0, int((by0 - 25 - GZ[0, 0]) / CELL)), min(GX.shape[0], int((by1 + 25 - GZ[0, 0]) / CELL) + 2)
    if i1 <= i0 or j1 <= j0: continue
    sx_, sz_ = GX[j0:j1, i0:i1], GZ[j0:j1, i0:i1]
    dd = shapely.distance(sp_, shapely.points(sx_, sz_))
    inn = dd == 0
    if inn.sum() < 3: continue
    Hs = H[j0:j1, i0:i1]
    if fixlv is None and (Hs[inn] < 0).any(): continue
    lv = float(np.percentile(Hs[inn], 50)) if fixlv is not None else float(np.percentile(Hs[inn], 30))   # 地面已统一成平面：原来写死的高度（补高程瓦片的坑）不再用
    ww = np.clip(1 - dd / 18, 0, 1); ww = ww * ww * (3 - 2 * ww)
    H[j0:j1, i0:i1] = Hs * (1 - ww) + lv * ww
    nflat += 1
print('压平的球场', nflat)
# 手工补的珍珠湾沙滩：曾厝垵西边这段海岸，环岛路和海之间的整条带子（去掉路面）
_bx = box(2080, 1300, 2880, 2060)
_cl = land.boundary.intersection(_bx)
_strip = land.intersection(_cl.buffer(48)).intersection(_bx).difference(carU.buffer(2.5)).difference(sideU.buffer(.5)).buffer(-1).buffer(1)
HANDBEACH = unary_union([g for g in (_strip.geoms if hasattr(_strip, 'geoms') else [_strip]) if isinstance(g, Polygon) and g.area > 300 and g.distance(_cl) < 3]).buffer(0)
print('手工沙滩 m²', round(HANDBEACH.area), '球场跑道 m²', round(SPORTU.area))
CLIPU = unary_union([STREETU, SPORTU, HANDBEACH]).buffer(0)
CLIPP = shapely.prepared.prep(CLIPU)
nclip = [0, 0]
nsliv = [0]
def gbfp_pieces():
    for sr in R.iterShapeRecords():
        b = sr.shape.bbox
        if not (b[0] > W and b[2] < E and b[1] > S and b[3] < N):
            continue
        pts = sr.shape.points
        parts = list(sr.shape.parts) + [len(pts)]
        rings_ = [[P(*q) for q in pts[parts[i]:parts[i + 1]]] for i in range(len(parts) - 1)]
        rings_ = [r for r in rings_ if len(r) >= 4]
        if not rings_:
            continue
        rings_.sort(key=lambda r: -Polygon(r).area)
        ring = rings_[0]
        try:
            outer = Polygon(ring)
            holes_ = [r for r in rings_[1:] if outer.contains(Polygon(r).representative_point()) and Polygon(r).area > 12]
            poly = Polygon(ring, holes_).buffer(0)
        except Exception:
            continue
        if poly.is_empty or poly.area < 14:
            continue
        a0, clipped = poly.area, False
        if CLIPP.intersects(poly):
            # 大半压在球场/跑道上的，是数据把楼画错了位置：整栋不要
            try:
                if poly.intersection(SPORTU).area > .3 * a0:
                    nsliv[0] += 1; continue
            except Exception:
                pass
            clipped = True
            try:
                cut = poly.difference(CLIPU).buffer(-.2).buffer(.2)
            except Exception:
                cut = poly
            if cut.area < poly.area - .5: nclip[0] += 1
            poly = cut
        for g in (poly.geoms if hasattr(poly, 'geoms') else [poly]):
            if isinstance(g, Polygon) and g.area >= 14:
                # 裁剩下的细条、小碎块（还顶着整栋楼的高度）不要
                if clipped and (g.buffer(-3).is_empty or (g.area < .25 * a0 and g.area < 400)):
                    nsliv[0] += 1; continue
                yield g.simplify(.45), sr
class _Rec:
    def __init__(self, h): self.record = [h]
nosmx = [0]
def osm_extra():
    """鼓浪屿：GBFP 漏了不少楼（卫星图上密密麻麻），OSM 里画了的补进来。高度用 OSM 层数，没有就 2~3 层。"""
    _gb = [Polygon(b['p']).buffer(0) for b in buildings if glyp.contains(Point(*b['p'][0]))]
    _gt = STRtree(_gb)
    for op, tt in osm_bld:
        if op.is_empty or op.area < 14 or not glyp.contains(op.centroid): continue
        if sum(_gb[k].intersection(op).area for k in _gt.query(op)) > .3 * op.area: continue
        try:
            lv = float(tt.get('building:levels', 0) or 0)
        except ValueError:
            lv = 0
        h = lv * 3.3 + 1.2 if lv else 7.5 + rnd(('glyh', round(op.centroid.x, 1))) * 4
        poly = op
        if CLIPP.intersects(poly):
            try:
                poly = poly.difference(CLIPU).buffer(-.2).buffer(.2)
            except Exception:
                pass
        for g in (poly.geoms if hasattr(poly, 'geoms') else [poly]):
            if isinstance(g, Polygon) and g.area >= 14 and not g.buffer(-1.5).is_empty:
                nosmx[0] += 1
                yield g.simplify(.45), _Rec(h)
# 高楼实测高度（维基百科“厦门最高建筑列表”等）：GBFP 把鹭江道几栋超高层量成了几米到几十米，
# 又被鹭江道骑楼当矮楼换掉。OSM 有楼轮廓的直接用 OSM 轮廓（压掉底下的 GBFP 碎块）；只有地块的按地块改高度。
HFIX_OSM = {}                    # 财富中心、建设银行大厦改成单独建模（LMK['fortune'] / LMK['ccb']），这里只压掉底下的 GBFP 碎块
HFIX_AREA = {1248805607: 95.6, 539711827: 16.0}   # 海滨大厦（鹭江道 52 号，24 层）；国际银行大厦单独建模 LMK['xib']；体育中心东南粉红屋顶长楼（12-10 游泳馆搬走后还给城市，生成高度 41 米太高，卫星图是低层）   # 海滨大厦（鹭江道 52 号，24 层）
_hfo, _hfa = [], []
for w in ways:
    if w['id'] in HFIX_OSM or w['id'] in HFIX_AREA:
        try: pg = Polygon(wline(w)).buffer(0)
        except Exception: continue
        (_hfo if w['id'] in HFIX_OSM else _hfa).append((pg, HFIX_OSM.get(w['id']) or HFIX_AREA[w['id']]))
_hfo += [(Polygon(LMK[k]['p']).buffer(0), None) for k in ('fortune', 'ccb', 'xib', 'lvfa', 'coast') if k in LMK]
class _FixRec(_Rec):
    fix = True
def hfix_extra():
    for pg, h in _hfo:
        if h is None: continue
        p = pg
        if CLIPP.intersects(p):
            try: p = p.difference(CLIPU).buffer(-.2).buffer(.2)
            except Exception: pass
        for g in (p.geoms if hasattr(p, 'geoms') else [p]):
            if isinstance(g, Polygon) and g.area >= 60: yield g.simplify(.45), _FixRec(h)
nhfix = [0, 0]
_DK = []
for _d in decks:
    _pp = _d['p']
    for _i in range(len(_pp) - 1):
        (_x1, _z1, _y1), (_x2, _z2, _y2) = _pp[_i], _pp[_i + 1]
        _DK.append((LineString([(_x1, _z1), (_x2, _z2)]).buffer(_d.get('w', 8) / 2 + 1.5, cap_style=2), min(_y1, _y2), max(_y1, _y2)))
_DKT = STRtree([q[0] for q in _DK]) if _DK else None
ndeck = [0, 0]
_HBP = shapely.prepared.prep(_wpoly(539949217)) if _wpoly(539949217) is not None else None
# 白城（厦大东边、演武路北边的教工宿舍一片，往东到环岛路边那排联排）：卫星图上清一色橙红瓦四坡顶，不是平顶白盒子
# 红瓦坡顶片区（照 Esri 卫星图圈的）：(范围, 楼高上限)
_PRZ = [(shapely.prepared.prep(Polygon(pg)), hm) for pg, hm in (
    ([(850, 670), (1400, 670), (1400, 840), (1730, 840), (1730, 975), (1270, 975), (1250, 1000), (850, 1000)], 26),   # 白城教工宿舍
    ([(2620, 700), (2950, 700), (2950, 830), (2900, 925), (2620, 925)], 18),                                          # 曾厝垵北边一排排联排小楼
    ([(2570, 1120), (2910, 1090), (2910, 1470), (2600, 1470), (2560, 1290)], 18),                                     # 曾厝垵西边斜着的几排联排（中间白色平顶多层不算）
)]
nbch = [0]
# 寺庙宫观：宗教用地 / 宗教场所范围（佛、道、民间信仰，或名字带寺宫庙庵岩祠）里的楼 → 寺庙样式（红墙、重檐金黄瓦顶），墙身限高
_TPL = []
for w in ways:
    t = w.get('tags', {}); nm_ = t.get('name', '')
    if len(w['geometry']) < 4 or not (t.get('landuse') == 'religious' or t.get('amenity') == 'place_of_worship'): continue
    if t.get('religion') in ('christian', 'muslim') or any(x in nm_ for x in ('教堂', '天主', '礼拜', '少年宫', '文化宫', '清真')): continue
    if t.get('religion') in ('buddhist', 'taoist', 'chinese_folk') or any(x in nm_ for x in ('寺', '宫', '庙', '庵', '岩', '祠')):
        try: _TPL.append(Polygon(wline(w)).buffer(0))
        except Exception: pass
_TPLP = shapely.prepared.prep(unary_union(_TPL)) if _TPL else None
ntpl = [0]
import itertools
for poly, sr in itertools.chain(gbfp_pieces(), osm_extra(), hfix_extra()):
    c = poly.centroid
    _isfix = getattr(sr, 'fix', False)
    if not _isfix and any(poly.intersection(pg).area > .3 * poly.area for pg, _ in _hfo if pg.intersects(poly)):
        nhfix[0] += 1; continue
    if LMZU is not None and LMZU.contains(c):
        skipped['tower'] += 1
        continue
    if tower_zone.contains(c):
        skipped['tower'] += 1
        continue
    if zslp.contains(c) and zsl.distance(c) < 22:
        skipped['zsl'] += 1
        continue
    g = ground(c.x, c.y)
    if g < 0 and not landp.contains(c):
        skipped['sea'] += 1
        continue
    h = max(3.2, float(sr.record[0]))
    _ljhit = ljq is not None and ljqp.contains(c) and 4 < ljq.distance(c) < 32 and ljq.distance(c) < ljsea.distance(c)
    name, kind = '', ''
    for k in obt.query(c):
        if osm_bld[k][0].contains(c):
            name, kind = osm_bld[k][1].get('name', ''), osm_bld[k][1].get('building', '')
            if osm_bld[k][1].get('tourism') == 'hotel': kind = 'hotel'      # 海岸国际酒店这类：玻璃幕墙，不当住宅楼
            if osm_bld[k][1].get('amenity') == 'ferry_terminal': h = min(h, 12.0)
            if osm_bld[k][1].get('amenity') == 'shelter': h = min(h, 5.0)              # 候车棚、雨棚   # 码头候船楼都是两三层（卫星图影子很短），GBFP 量成了 44 米
            # OSM 标了高度/层数的用 OSM 的（GBFP 的高度把超高层压到了 128 米以下）
            tt = osm_bld[k][1]
            try:
                oh = float(str(tt['height']).replace('m', '').strip()) if tt.get('height') else (float(tt['building:levels']) * 3.3 + 2 if tt.get('building:levels') else None)
            except ValueError:
                oh = None
            if oh and oh > 3:
                h = oh; nosmh += 1
            break
    if abs(c.x + 2390) < 12 and abs(c.y + 1988) < 12 and h > 14: h = 10.0      # 旅游客运码头北边栈桥上的白顶小楼（卫星图影子很短）
    # 第一码头：BRT 高架底下的公交场站棚子（卫星图是一长条灰顶棚 + 停车场，GBFP 量成 13.6 米把高架包进楼里）、栈桥根上的小楼
    if abs(c.x + 2323) < 30 and abs(c.y + 2380) < 30 and h > 6: h = 5.5
    if abs(c.x + 2370) < 8 and abs(c.y + 2355) < 8 and h > 10: h = 8.0
    if _HBP is not None and _HBP.contains(c) and h > 4.5: h = 4.5               # 海滨公园里的小卖部、公厕都是一层（卫星图）
    if _isfix:
        h = float(sr.record[0]); kind = 'office'; nhfix[1] += 1
    else:
        for pg, hh in _hfa:
            if pg.contains(c) and poly.area > 300:
                h = hh; nhfix[1] += 1; break                     # 海滨大厦是米黄面砖楼，不改成玻璃
    if _ljhit:                       # 鹭江道沿街：矮楼换成骑楼；高楼留着（游戏里骑楼绕开它）
        if h <= 30:
            skipped['ljq'] = skipped.get('ljq', 0) + 1; continue
        ljkeep.append([[round(x, 1), round(z, 1)] for x, z in poly.exterior.coords])
    # 高架/桥从楼里穿过去：桥下净空够就把楼压到桥面下 2 米，不够就不要这栋楼（实景里桥下不会有楼挡着）
    if _DKT is not None:
        _gb = ground(c.x, c.y); _cut = None
        for _k in _DKT.query(poly):
            _dp, _ylo, _yhi = _DK[_k]
            if _ylo > _gb + h or _yhi < _gb + 2.5: continue
            if poly.intersection(_dp).area > 4: _cut = _ylo if _cut is None else min(_cut, _ylo)
        if _cut is not None:
            if _cut - _gb >= 8: h = min(h, _cut - _gb - 2); ndeck[0] += 1
            else: ndeck[1] += 1; continue
    seed = rnd((round(c.x, 1), round(c.y, 1)))
    if glyp.contains(c):
        s = 'villa'
        h = min(h, 16)
    elif campusp.contains(c):
        s = 'xmu'
    elif '寺' in name or kind in ('temple', 'church'):
        s = 'temple'
    elif _TPLP is not None and h < 40 and _TPLP.contains(c):
        s = 'temple'; h = min(h, 11.0); ntpl[0] += 1
    elif oldp.contains(c) and h < 26:
        s = 'old'
    elif h >= 50:
        s = 'office' if (poly.area > 1400 and seed < .55) or kind in ('commercial', 'office', 'hotel') else 'res'
    elif h >= 20:
        s = 'mid'
    else:
        s = 'low'
    gs = [ground(x, z) for x, z in poly.exterior.coords]
    ext = list(poly.exterior.coords)[:-1]
    hls = []
    for hr in poly.interiors:
        hc = list(hr.coords)[:-1]
        if len(hc) >= 3 and Polygon(hc).area > 12:
            if Polygon(hc).exterior.is_ccw:          # 天井的环反过来（顺时针），外法线朝天井里
                hc = hc[::-1]
            hls.append([[round(x, 1), round(z, 1)] for x, z in hc])
    # 统一成逆时针（x 东、z 南 的平面里看是顺时针……按 shapely 的 x-y 有向面积 > 0）
    if Polygon(ext).exterior.is_ccw is False:
        ext = ext[::-1]
    # 朝街的墙（往外 4 米落在路面/人行道上）：首层做店面
    fr = []
    for k in range(len(ext)):
        (ax_, az_), (bx_, bz_) = ext[k], ext[(k + 1) % len(ext)]
        dx, dz = bx_ - ax_, bz_ - az_
        L = math.hypot(dx, dz)
        if L < 2.5:
            continue
        # shapely 的 ccw 是按 (x, z) 当作 (x, y) 算的；这种环的外法线是 (dz, -dx)
        if streetP.contains(Point((ax_ + bx_) / 2 + dz / L * 4, (az_ + bz_) / 2 - dx / L * 4)):
            fr.append(k)
    bo = {'hl': hls} if hls else {}
    bo.update({'p': [[round(x, 1), round(z, 1)] for x, z in ext], 'h': round(h, 1), 's': STY.index(s),
          'g': round(min(gs), 2), 'k': round(seed, 3), 'n': name, 'f': fr})
    if s in ('low', 'mid') and poly.area < 1500 and any(h < hm and zp.contains(c) for zp, hm in _PRZ):
        bo['pr'] = 1; nbch[0] += 1
    # 曾厝垵：牌坊两边转角楼是红砖墙（照片），村里矮楼也有一部分是闽南红砖（约两成）
    if s in ('low', 'mid', 'res', 'old') and ZCZV.contains(c) and h <= 18:
        _gz = LMK.get('zcagate', {}).get('c')
        if (_gz and c.distance(Point(*_gz)) < 28) or (seed * 7.31) % 1 < .22: bo['rb'] = 1
    if s in ('villa', 'xmu', 'temple') or bo.get('pr'):
        mr = poly.minimum_rotated_rectangle
        if poly.area / max(mr.area, 1) > (.55 if s == 'temple' else .78):     # 寺庙殿宇不规整也盖坡顶（照外接矩形）
            rc = list(mr.exterior.coords)
            e1, e2 = (rc[1][0] - rc[0][0], rc[1][1] - rc[0][1]), (rc[2][0] - rc[1][0], rc[2][1] - rc[1][1])
            bo['r'] = [round(mr.centroid.x, 2), round(mr.centroid.y, 2), round(math.hypot(*e1), 2), round(math.hypot(*e2), 2), round(math.atan2(e1[1], e1[0]), 4)]
    buildings.append(bo)
# 反向再配一次：OSM 标了高度的楼 → 和它重叠最多的那栋 GBFP 楼（两套轮廓偏得多时中心点配不上）
_bt = STRtree([Polygon(b['p']).buffer(0) for b in buildings])
for opoly, tt in osm_bld:
    try:
        oh = float(str(tt['height']).replace('m', '').strip()) if tt.get('height') else (float(tt['building:levels']) * 3.3 + 2 if tt.get('building:levels') else None)
    except ValueError:
        oh = None
    if not oh or oh < 40 or opoly.is_empty: continue
    if LMZU is not None and LMZU.contains(opoly.centroid): continue      # 已经单独建模的地标（绿发中心等）：别把高度安到旁边的楼上
    best, ba = None, 0
    for k in _bt.query(opoly.buffer(15)):
        a_ = _bt.geometries[k].intersection(opoly.buffer(15)).area
        if a_ > ba: ba, best = a_, k
    if best is not None and buildings[best]['h'] < oh * .9:
        buildings[best]['h'] = round(oh, 1); buildings[best]['n'] = buildings[best]['n'] or tt.get('name', '')
        if oh >= 50 and STY[buildings[best]['s']] in ('low', 'mid'): buildings[best]['s'] = STY.index('office' if tt.get('building') in ('commercial', 'office', 'hotel') else 'res')
        nosmh += 1
# 鼓浪屿老城补密：卫星图上房子挨着房子，两套数据都只画了一部分，中间空出大片灰地。
# 只在四周 40 米内已经有 ≥5 栋真楼的地方（老城里），离路、绿地/林地/石头、水、地标都留开，补 2~3 层小楼，朝向跟最近的真楼一致。
def _gly_infill(gly=gly, glyp=glyp, sty='villa', hb=6.8, hr=4.2, G=13.0, edge=25, rbp=0.0, tag='gf', gap=2.2, sz=(7, 8), sb=1.6, ntr=3):
    _obs = []
    for w in ways:
        t = w.get('tags', {})
        if not (t.get('leisure') in ('park', 'garden', 'pitch', 'playground') or t.get('landuse') in ('grass', 'forest', 'cemetery', 'meadow') or t.get('natural') in ('wood', 'scrub', 'bare_rock', 'water', 'beach', 'rock', 'cliff') or t.get('amenity') in ('parking', 'school')):
            continue
        if len(w.get('geometry', [])) < 4: continue
        try:
            p = Polygon(wline(w)).buffer(0)
        except Exception:
            continue
        if p.area > 30 and glyp.intersects(p): _obs.append(p.buffer(2))
    gb = [(Polygon(b['p']).buffer(0), b) for b in buildings if glyp.contains(Point(*b['p'][0]))]
    gt = STRtree([p for p, _ in gb])
    obsU = unary_union(_obs + [STREETU.buffer(sb), Polygon() if not LMZ else unary_union(LMZ).buffer(4)]).buffer(0)
    taken = [p.buffer(gap) for p, _ in gb]
    tk = STRtree(taken) if taken else None
    obsP = shapely.prepared.prep(obsU)
    x0, z0, x1, z1 = gly.bounds
    out = []
    newp = []
    for i in range(int((x1 - x0) / G) + 1):
        for j in range(int((z1 - z0) / G) + 1):
            cx = x0 + (i + .5) * G + (rnd(('gfx', i, j)) - .5) * 5
            cz = z0 + (j + .5) * G + (rnd(('gfz', i, j)) - .5) * 5
            c = Point(cx, cz)
            if not glyp.contains(c) or gly.exterior.distance(c) < edge: continue
            near = [k for k in gt.query(c.buffer(40)) if gb[k][0].distance(c) < 40]
            if len(near) < 5: continue
            # 朝向：最近那栋真楼的最小外接矩形
            k0 = min(near, key=lambda k: gb[k][0].distance(c))
            rc = list(gb[k0][0].minimum_rotated_rectangle.exterior.coords)
            ang = math.atan2(rc[1][1] - rc[0][1], rc[1][0] - rc[0][0])
            for tr in range(ntr):
                w_ = sz[0] + rnd(('gfw', i, j, tr)) * 4 - tr * 1.2
                d_ = sz[1] + rnd(('gfd', i, j, tr)) * 4 - tr * 1.2
                ux, uz, vx, vz = math.cos(ang), math.sin(ang), -math.sin(ang), math.cos(ang)
                rect = Polygon([(cx + ux * a * w_ / 2 + vx * b * d_ / 2, cz + uz * a * w_ / 2 + vz * b * d_ / 2) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
                if obsP.intersects(rect) or not glyp.contains(rect): continue
                if tk is not None and any(taken[k].intersects(rect) for k in tk.query(rect)): continue
                if any(q.intersects(rect) for q in newp if q.distance(rect) < 3): continue
                if LMZU is not None and LMZU.intersects(rect): continue
                gs = [ground(x, z) for x, z in list(rect.exterior.coords)[:-1]]
                if min(gs) < .5 or max(gs) - min(gs) > 3.5: continue
                newp.append(rect.buffer(gap))
                ext = list(rect.exterior.coords)[:-1]
                if Polygon(ext).exterior.is_ccw is False: ext = ext[::-1]
                fr = []
                for k in range(4):
                    (ax_, az_), (bx_, bz_) = ext[k], ext[(k + 1) % 4]
                    dx, dz = bx_ - ax_, bz_ - az_; L = math.hypot(dx, dz)
                    if L > 2.5 and streetP.contains(Point((ax_ + bx_) / 2 + dz / L * 4, (az_ + bz_) / 2 - dx / L * 4)): fr.append(k)
                seed = rnd((round(cx, 1), round(cz, 1)))
                bo = {'p': [[round(x, 1), round(z, 1)] for x, z in ext], 'h': round(hb + rnd((tag + 'h', i, j)) * hr, 1), 's': STY.index(sty),
                      'g': round(min(gs), 2), 'k': round(seed, 3), 'n': '', 'f': fr}
                if sty == 'villa': bo['r'] = [round(cx, 2), round(cz, 2), round(w_, 2), round(d_, 2), round(ang, 4)]
                if rbp and rnd((tag + 'rb', i, j)) < rbp: bo['rb'] = 1
                out.append(bo)
                break
    return out
_gfill = _gly_infill()
buildings += _gfill
# 曾厝垵渔村补密：Esri 卫星图上村里是房子挨房子的白灰平顶，中间只剩 2~5 米的窄巷（照片里巷子两边一溜店面）；
# 数据里的楼稀，空出大片灰地。按鼓浪屿那套补 3~5 层小楼（白墙为主，约两成闽南红砖），巷子（步行巷/路面）两边留开
_zfill = _gly_infill(ZCZV, shapely.prepared.prep(ZCZV), 'low', 9.5, 6.5, 8.0, 8, .22, 'zf', gap=1.4, sz=(6, 7), sb=.8, ntr=4)
buildings += _zfill
print('曾厝垵补密', len(_zfill))
# ---------- 楼与楼不穿模：按「有名字 > 占地大 > 高」排先后，先到的占位；后来的减掉已占的地方（留 0.3 米缝），剩下不到四成或不足 15 平米就不要 ----------
def _bpoly(b):
    try: return Polygon(b['p'], [h for h in b.get('hl', []) if len(h) >= 3]).buffer(0)
    except Exception: return Polygon(b['p']).buffer(0)
_bp = [_bpoly(b) for b in buildings]
_ord = sorted(range(len(buildings)), key=lambda i: (0 if buildings[i].get('n') else 1, -_bp[i].area, -buildings[i]['h']))
_grid, _keep, _nov = {}, [], [0, 0]
_cells = lambda g: [(a, c) for a in range(int(g.bounds[0] // 40), int(g.bounds[2] // 40) + 1) for c in range(int(g.bounds[1] // 40), int(g.bounds[3] // 40) + 1)]
for i in _ord:
    b, pg = buildings[i], _bp[i]
    if pg.is_empty: continue
    near = {k for cc in _cells(pg) for k in _grid.get(cc, [])}
    hits = [_bp[k] for k in near if _bp[k].intersects(pg) and _bp[k].intersection(pg).area > .5]
    if hits:
        rest = pg.difference(unary_union(hits).buffer(.3))
        pcs = [q for q in (rest.geoms if hasattr(rest, 'geoms') else [rest]) if isinstance(q, Polygon)]
        big = max(pcs, key=lambda q: q.area) if pcs else None
        if big is None or big.area < max(15, .4 * pg.area) or big.buffer(-1.2).is_empty:
            _nov[1] += 1; continue
        big = big.simplify(.3)
        ext = list(big.exterior.coords)[:-1]
        if Polygon(ext).exterior.is_ccw is False: ext = ext[::-1]
        hls = []
        for hr in big.interiors:
            hc = list(hr.coords)[:-1]
            if len(hc) >= 3 and Polygon(hc).area > 12:
                if Polygon(hc).exterior.is_ccw: hc = hc[::-1]
                hls.append([[round(x, 1), round(z, 1)] for x, z in hc])
        fr = []
        for k in range(len(ext)):
            (ax_, az_), (bx_, bz_) = ext[k], ext[(k + 1) % len(ext)]
            dx, dz = bx_ - ax_, bz_ - az_; L = math.hypot(dx, dz)
            if L >= 2.5 and streetP.contains(Point((ax_ + bx_) / 2 + dz / L * 4, (az_ + bz_) / 2 - dx / L * 4)): fr.append(k)
        b['p'] = [[round(x, 1), round(z, 1)] for x, z in ext]; b['f'] = fr
        if hls: b['hl'] = hls
        else: b.pop('hl', None)
        if 'r' in b:
            mr = big.minimum_rotated_rectangle
            if big.area / max(mr.area, 1) > (.55 if STY[b['s']] == 'temple' else .78):
                rc = list(mr.exterior.coords); e1, e2 = (rc[1][0] - rc[0][0], rc[1][1] - rc[0][1]), (rc[2][0] - rc[1][0], rc[2][1] - rc[1][1])
                b['r'] = [round(mr.centroid.x, 2), round(mr.centroid.y, 2), round(math.hypot(*e1), 2), round(math.hypot(*e2), 2), round(math.atan2(e1[1], e1[0]), 4)]
            else: b.pop('r', None)
        _bp[i] = Polygon(b['p']).buffer(0); _nov[0] += 1
    _keep.append(i)
    for cc in _cells(_bp[i]): _grid.setdefault(cc, []).append(i)
buildings = [buildings[i] for i in sorted(_keep)]
# 地编 12-10：3D-GloBFP 误识别的假楼（卫星图核过，那里是人行道/空地），楼心离这些点 3 米内的整栋去掉
#   (2821.6, -4815.5)：莲花路口 1B 口门外 7×4.5 米、44 米高的一条，卫星图上是人行道和行道树
BLD_DROP_PTS = [(2821.6, -4815.5)]
_nd = len(buildings)
buildings = [b for b in buildings if not any(_bpoly(b).centroid.distance(Point(*q)) < 3 for q in BLD_DROP_PTS)]
print('卫星图核过的假楼去掉', _nd - len(buildings), '栋')
print('楼与楼去重叠：裁掉重叠部分', _nov[0], '栋，整栋去掉', _nov[1], '栋')
print('高架下压低的楼', ndeck[0], '去掉的楼', ndeck[1]); print('红瓦坡顶片区', nbch[0], '寺庙宫观里的楼', ntpl[0], '范围', len(_TPL))
print('楼', len(buildings), '跳过', skipped, '被路面裁过的', nclip[0], '裁剩碎条去掉', nsliv[0], '用了 OSM 高度的', nosmh, '鼓浪屿补的 OSM 楼', nosmx[0], '鼓浪屿老城补密', len(_gfill), '高楼实测高度（压掉碎块, 改高）', nhfix)
# ---------- 楼不陷进地里、门前和路面平齐（玩家要求）----------
# 首层高 = 门前街道路面的高度（每条边往外 3~10 米落在路/人行道上的点取中位数），没有临街就取占地最低处；
# 但最多比占地最高处低 4 米（陡坡上别挖大坑，剩下的让楼墙往下砌）。房子底下、四周一圈（占到的地形格子四个角）比首层高的地形一律削到首层高度；
# 车行道上的格子不动，保证路面平整
_carNo = shapely.prepared.prep(carU.buffer(1.0))
_stP = streetP
_ncut, _cutmax = 0, 0.0
_order = sorted(range(len(buildings)), key=lambda k: -Polygon(buildings[k]['p']).area)     # 大楼先定
for _k in _order:
    _b = buildings[_k]; _pp = _b['p']
    try: _poly = Polygon(_pp).buffer(0)
    except Exception: continue
    if _poly.is_empty: continue
    _gs = [ground(x, z) for x, z in _pp]; _glo, _ghi = min(_gs), max(_gs)
    if _ghi < .5: continue                                                   # 海边、填海的平地不用管
    _cx, _cz = _poly.centroid.x, _poly.centroid.y; _fh = []
    for _i in range(len(_pp)):
        (_ax, _az), (_bx, _bz) = _pp[_i], _pp[(_i + 1) % len(_pp)]
        _mx, _mz = (_ax + _bx) / 2, (_az + _bz) / 2; _L = math.hypot(_bx - _ax, _bz - _az) or 1
        _nx, _nz = (_bz - _az) / _L, -(_bx - _ax) / _L
        if (_mx - _cx) * _nx + (_mz - _cz) * _nz < 0: _nx, _nz = -_nx, -_nz
        for _d in (3, 6, 10):
            _q = Point(_mx + _nx * _d, _mz + _nz * _d)
            if _stP.contains(_q): _fh.append(ground(_q.x, _q.y)); break
    _base = float(np.median(_fh)) if _fh else _glo
    _base = min(max(_base, _ghi - 4.0), _ghi)
    # 占到的格子（含四周 1.5 米）的四个角
    _x0, _z0, _x1, _z1 = _poly.buffer(1.5).bounds
    _i0, _i1 = max(0, int((_x0 - gx0) // CELL)), min(GNX - 2, int((_x1 - gx0) // CELL))
    _j0, _j1 = max(0, int((_z0 - gz0) // CELL)), min(GNZ - 2, int((_z1 - gz0) // CELL))
    _pb = shapely.prepared.prep(_poly.buffer(1.5))
    for _j in range(_j0, _j1 + 1):
        for _i in range(_i0, _i1 + 1):
            if not _pb.intersects(box(gx0 + _i * CELL, gz0 + _j * CELL, gx0 + (_i + 1) * CELL, gz0 + (_j + 1) * CELL)): continue
            for _jj, _ii in ((_j, _i), (_j, _i + 1), (_j + 1, _i), (_j + 1, _i + 1)):
                if H[_jj, _ii] > _base + .02 and H[_jj, _ii] > 0 and not _carNo.contains(Point(gx0 + _ii * CELL, gz0 + _jj * CELL)):
                    _cutmax = max(_cutmax, float(H[_jj, _ii] - _base)); H[_jj, _ii] = _base; _ncut += 1
    _b['g'] = round(_base, 2)
print('楼不陷地：削平的地形格点', _ncut, '最深削', round(_cutmax, 1), '米')
bld_union =unary_union([Polygon(b['p']).buffer(0) for b in buildings]).buffer(1.2)
bldP = shapely.prepared.prep(bld_union)

# ---------- 绿地、水 ----------
def wpoly(w):
    try:
        return Polygon(wline(w)).buffer(0)
    except Exception:
        return None


greens, waters, trees, lamps = [], [], [], []
OWN_POOL, own_pools = {403660154, 403660155}, []
if not HANDBEACH.is_empty: greens.append((HANDBEACH, 'sand'))
GT = {'park': 'park', 'garden': 'park', 'grass': 'grass', 'forest': 'wood', 'wood': 'wood', 'scrub': 'wood', 'recreation_ground': 'grass',
      'cemetery': 'grass', 'pitch': 'pitch', 'track': 'track', 'meadow': 'grass', 'golf_course': 'grass', 'beach': 'sand', 'stadium': 'grass'}
for w in ways:
    t = w.get('tags', {})
    if len(w['geometry']) < 4 or w['geometry'][0] != w['geometry'][-1]:
        continue
    kind = GT.get(t.get('leisure')) or GT.get(t.get('landuse')) or GT.get(t.get('natural'))
    if t.get('natural') == 'water' or t.get('leisure') == 'swimming_pool':
        p = wpoly(w)
        if p is not None and p.area > 30:
            waters.append(p)
            if w.get('id') in OWN_POOL:   # 地编 12-10：厦门市游泳馆的两块池子照样挖低（湖底 = 水位 − 1），但不出湖水面——v2/swimhall.js 自己做池子
                own_pools.append(p)
        continue
    if not kind:
        continue
    p = wpoly(w)
    if p is None or p.area < 60:
        continue
    greens.append((p, kind))
    # 手工补的跑道：厦大上弦场、演武运动场（OSM 只画了中间草坪，高德上是带红色跑道的田径场）——草坪外扩 10 米一圈圆角跑道
    if w['id'] in HANDTRACK:
        greens.append((p.buffer(10, join_style=1).difference(p).buffer(0), 'track'))
    # 田径场（OSM 常标成 pitch + sport=athletics/running）：外圈 7 米是红色跑道
    # 大足球场（> 1.1 万平方米，标准田径场带跑道的尺寸；比如厦大上弦场、演武运动场）也算
    if kind == 'pitch' and (any(k in (t.get('sport') or '') for k in ('athletics', 'running')) and p.area > 3000 or not any(k in (t.get('sport') or '') for k in ('tennis', 'basketball', 'badminton', 'volleyball')) and p.area > 11000):
        ring_ = p.difference(p.buffer(-7)).buffer(0)
        if not ring_.is_empty: greens.append((ring_, 'track'))
for e in els:
    if e['type'] == 'relation' and e.get('tags', {}).get('natural') == 'water':
        from shapely.ops import polygonize
        ls = lambda role: [LineString([P(q['lon'], q['lat']) for q in m['geometry']]) for m in e.get('members', []) if m.get('role') == role and 'geometry' in m and len(m['geometry']) > 1]
        op = unary_union(list(polygonize(unary_union(ls('outer'))))).buffer(0)
        ip = unary_union(list(polygonize(unary_union(ls('inner'))))).buffer(0) if ls('inner') else Polygon()
        wp = op.difference(ip).buffer(0)
        if not wp.is_empty:
            waters.append(wp)
waterU = unary_union(waters).buffer(0) if waters else Polygon()
# 地编 12-10（总策划同意）：楼（3D-GloBFP）和 OSM 水面轮廓对不齐，小区水池会压进楼里，shore.json 一压地面楼角就站进水里
# → 楼占地外扩 1.5 米从水面扣掉（tools/v2/water_dry_bld.py 对现成块做同样的事，两边常数一致）
DRY_BLD = 1.5
if not waterU.is_empty:
    _wb = [p for p in (_bpoly(b) for b in buildings) if not p.is_empty and p.intersects(waterU)]
    if _wb:
        waterU = waterU.difference(unary_union([p.buffer(DRY_BLD) for p in _wb])).buffer(0)
    print('水面扣掉楼脚', len(_wb), '栋')
# 每片湖一个统一水位（岸边高程的中位数），湖底压到水位下 1 米——不再按块各算各的、也不会有地形从水里拱出来
WCOMP = []
for wc in (waterU.geoms if hasattr(waterU, 'geoms') else [waterU]):
    if not isinstance(wc, Polygon) or wc.area < 30: continue
    ex = wc.exterior
    shore = [ground(ex.interpolate(f, normalized=True).x, ex.interpolate(f, normalized=True).y) for f in np.linspace(0, 1, 40)]
    shore = [v for v in shore if v > -1]
    if not shore: continue
    lvl = max(float(np.median(shore)) - .3, .2)
    if wc.distance(land.boundary) < 25:      # 和海连着的（避风坞、海湾）：就是海平面
        lvl = .25
    WCOMP.append((wc, round(lvl, 2)))
    if 'shapowei' in LMK and wc.buffer(2).contains(Point(*LMK['shapowei']['ring'][0])): LMK['shapowei']['lvl'] = round(lvl, 2)
    mn = shapely.contains_xy(wc, GX, GZ)
    H[mn] = np.minimum(H[mn], lvl - 1.0)
print('湖', len(WCOMP))
print('绿地', len(greens), '水面', len(waters))

# 空地：离楼、路都远的陆地，厦门实际上大多是绿化/荒草——当草地铺，稀疏种树
_t = time.time() if 'time' in dir() else 0
busy = unary_union([bld_union.buffer(9), carU.buffer(7), sideU.buffer(2), footU.buffer(2), waterU.buffer(2)] + [g for g, _ in greens]).buffer(0)
openA = land.intersection(BOX).difference(busy).buffer(-1).buffer(1)
openP = [g for g in (openA.geoms if hasattr(openA, 'geoms') else [openA]) if isinstance(g, Polygon) and g.area > 500]
greens += [(g.simplify(1.5), 'open') for g in openP]
print('空地当草地', len(openP), '块，km²', round(sum(g.area for g in openP) / 1e6, 2))
rng = random.Random(7)
sportP = shapely.prepared.prep(unary_union([g for g, k in greens if k in ('pitch', 'track', 'sand')]).buffer(1)) if any(k in ('pitch', 'track', 'sand') for _, k in greens) else None
NOTREE.append(zsl_strip)          # 中山路骑楼街（百度街景 2020 中华电影院门口）：街上没有成排行道树，骑楼楼身里更不能长树——这条带子原来被「山上种树」撒满了
NOTREEP = shapely.prepared.prep(unary_union(NOTREE)) if NOTREE else None
blocked = lambda x, z: bldP.contains(Point(x, z)) or carP.contains(Point(x, z)) or (sportP is not None and sportP.contains(Point(x, z))) or (NOTREEP is not None and NOTREEP.contains(Point(x, z)))   # 球场、跑道上不种树
# 公园、林地里撒树
for p, kind in greens:
    if kind not in ('park', 'wood', 'grass', 'open'):
        continue
    dens = {'wood': 170, 'park': 280, 'grass': 1000, 'open': 700}[kind]   # 用户：树不用那么多 → 密度降到原来约三分之一       # 空地：卫星图上厦门的边角地大多是成片树冠（胡里山、曾厝垵后山），不是光草地
    n = int(p.area / dens)
    pp = shapely.prepared.prep(p)
    minx, minz, maxx, maxz = p.bounds
    k = 0
    for _ in range(n * 3):
        if k >= n:
            break
        x, z = rng.uniform(minx, maxx), rng.uniform(minz, maxz)
        if pp.contains(Point(x, z)) and not blocked(x, z) and not waterU.contains(Point(x, z)):
            trees.append([round(x, 1), round(z, 1), 0 if kind == 'wood' else rng.choice([0, 1, 2]), round(rng.uniform(.8, 1.35), 2)])
            k += 1
# 山上（地势高、没楼没路的地方）也是树
for j in range(0, GNZ, 2):
    for i in range(0, GNX, 2):
        if H[j, i] > 14 and inl[j, i]:
            for _ in range(1):          # 原来每 20 米一格撒 3 棵，太密
                x, z = GX[j, i] + rng.uniform(0, 20), GZ[j, i] + rng.uniform(0, 20)
                if BOX.contains(Point(x, z)) and not blocked(x, z) and not footU.contains(Point(x, z)):
                    trees.append([round(x, 1), round(z, 1), 0, round(rng.uniform(.8, 1.3), 2)])
_LJCB = land.boundary.intersection(lj_ln.buffer(120)) if lj_ln is not None else Point(1e7, 1e7)
_rb = random.Random(99)
for x, z in BLZ_PALM: trees.append([round(x, 1), round(z, 1), 3, round(_rb.uniform(1.45, 1.75), 2)])   # 白鹭洲公园入口广场的大王椰
# 行道树、路灯：主次干道两边
_COAST = land.boundary
for ln, wd, hw, one, lanes, nm in roadlines:
    if hw not in ('trunk', 'primary', 'secondary', 'tertiary'):
        continue
    L = ln.length
    sw = SIDE.get(hw, 3)
    for sd in (-1, 1):
        o = ln.offset_curve(sd * (wd / 2 + min(1.6, sw * .45)))
        if o.is_empty:
            continue
        s = 6.0
        while s < o.length:
            q = o.interpolate(s)
            if not bldP.contains(q) and not carP.contains(q) and not (NOTREEP is not None and NOTREEP.contains(q)) and not _oldSmall(ln, hw):   # 老城小马路没有行道树（街景）
                ty = 3 if nm in ('鹭江道', '演武路') else 1
                if nm == '演武路' and q.y < 450: ty = 1
                if '环岛' in nm and hw in ('trunk', 'primary'):     # 百度街景 环岛南路（书法广场段）：靠海那侧是成排的椰子、大王椰，靠山那侧才是大榕树
                    _c0 = ln.interpolate(ln.project(q))
                    if _COAST.distance(q) < _COAST.distance(_c0) - .5: ty = 3          # 百度街景 演武路厦大西村段：路两边是大树冠的阔叶树（榕树、樟树），椰子只在靠白城海边那段
                # 鹭江道靠海那一排是大树冠的榕树（照片），椰子只在中间分隔带和靠城那边
                if nm == '鹭江道' and _LJCB.distance(q) < _LJCB.distance(ln.interpolate(ln.project(q))) - 1:
                    ty = 1
                trees.append([round(q.x, 1), round(q.y, 1), ty, round(rng.uniform(.9, 1.2), 2) if ty != 1 or (nm not in ('鹭江道', '演武路') and '环岛' not in nm) else round(rng.uniform(1.25, 1.5), 2)])   # 鹭江道、环岛路路边是大树冠的老榕树
            s += 16 + rng.uniform(-2, 2)        # 行道树间距 11 → 16 米
        o2 = ln.offset_curve(sd * (wd / 2 + .55))
        s = 15.0
        while not o2.is_empty and s < o2.length:
            q, q2 = o2.interpolate(s), o2.interpolate(min(o2.length, s + 1))
            if not bldP.contains(q):
                # 灯臂朝路中间
                a = math.atan2(q2.x - q.x, q2.y - q.y)
                lamps.append([round(q.x, 1), round(q.y, 1), round(a + sd * math.pi / 2, 2)])
            s += 32
# ---------- 鹭江道海边步道：岸边一条花岗岩步道 + 一排大榕树（实景照片：榕树垂着气根，圆形石砌树池，石栏杆）----------
ljprom, ljban = [], []
if lj_ln is not None:
    _ljz = lj_ln.buffer(75)
    _cb = land.boundary.intersection(_ljz)
    _st = land.intersection(_cb.buffer(8.5)).intersection(_ljz).difference(carU.buffer(1.5)).difference(sideU).difference(bld_union.buffer(1)).buffer(-.3).buffer(.3)
    _st = [g for g in (_st.geoms if hasattr(_st, 'geoms') else [_st]) if isinstance(g, Polygon) and g.area > 150]
    ljprom = [[[round(x, 1), round(z, 1)] for x, z in g.simplify(.6).exterior.coords] for g in _st]
    _STP = shapely.prepared.prep(unary_union(_st)) if _st else None
    if _STP is not None:
        trees = [t for t in trees if not _STP.contains(Point(t[0], t[1]))]       # 步道上原来的公园树清掉，换成整齐一排榕树
        for seg in (_cb.geoms if hasattr(_cb, 'geoms') else [_cb]):
            if not isinstance(seg, LineString) or seg.length < 12: continue
            s = 4.0
            while s < seg.length - 2:
                q, q2 = seg.interpolate(s), seg.interpolate(min(seg.length, s + 1))
                dx, dz = q2.x - q.x, q2.y - q.y; L = math.hypot(dx, dz) or 1
                for sg in (1, -1):
                    p = Point(q.x - dz / L * 4.8 * sg, q.y + dx / L * 4.8 * sg)
                    if land.contains(p) and _STP.contains(p) and not bldP.contains(p) and not carP.contains(p):
                        ljban.append([round(p.x, 1), round(p.y, 1)])
                        trees.append([round(p.x, 1), round(p.y, 1), 1, round(rng.uniform(1.55, 1.9), 2)])
                        break
                s += 10 + rng.uniform(-1, 1)
print('鹭江道海边步道 块', len(ljprom), '榕树', len(ljban))
# ---------- 海滨公园（鹭江道，厦门旅游客运码头南边；卫星图 + 维基共享资源 2014 年实景照片）----------
# 北段林子：海边步道加宽到 15 米，林子边一排老华盛顿棕榈（照片），一个圆形红花架广场和几条园路；
# 三个白帆底下一块红砖广场；白帆以南到轮渡是一大片浅色铺装广场，一个个圆树池，靠马路一侧一带密林
LJPARK = {}
_hb = _wpoly(539949217)
if _hb is not None and lj_ln is not None:
    _prom = unary_union(_st) if _st else Polygon()
    _hb = _hb.intersection(land).difference(carU.buffer(1.5)).difference(sideU).difference(bld_union.buffer(1)).buffer(0)
    _ax, _nx = (0.57, 0.82), (-0.82, 0.57)                   # 公园长轴（北 → 南）和横向
    def _half(o, fw=True):
        s = 1 if fw else -1
        return Polygon([(o[0] + _nx[0] * a + _ax[0] * b * s, o[1] + _nx[1] * a + _ax[1] * b * s) for a, b in ((-400, 0), (400, 0), (400, 700), (-400, 700))])
    _pieces = lambda g, amin: [p for p in (g.geoms if hasattr(g, 'geoms') else [g]) if isinstance(p, Polygon) and p.area > amin]
    _rings = lambda gs: [[[round(x, 1), round(z, 1)] for x, z in p.simplify(.4).exterior.coords] for p in gs]
    # 北段步道加宽（卫星图：北段步道约 15 米宽）
    _cbh = land.boundary.intersection(_hb.buffer(25))
    _wide = _hb.intersection(_cbh.buffer(15)).intersection(_half((-2318, -1800), False)).difference(_prom).buffer(-.2).buffer(.2)
    # 伞棚底下的红砖广场
    from shapely.geometry import MultiPoint
    _tp = MultiPoint([(-2333, -1791), (-2330, -1777), (-2315, -1763)]).convex_hull.buffer(9).intersection(_hb).difference(_prom).difference(_wide)
    # 南边大广场：伞棚以南，离车行道 18 米以内留给密林
    _pz = _hb.intersection(_half((-2306, -1752))).difference(carU.buffer(18)).difference(_prom).difference(_tp).buffer(-.3).buffer(.3)
    _pz = unary_union(_pieces(_pz, 200)) if _pieces(_pz, 200) else Polygon()
    # 北段园路 + 圆形花架广场（卫星图量：圆心 -2337,-1844）
    _pc = (-2337.0, -1844.0)
    _paths = unary_union([LineString(l).buffer(1.5, cap_style=2) for l in (
        [(-2350, -1890), (-2346, -1872), (-2343, -1856)],              # 北头 → 花架
        [(-2318, -1889), (-2332, -1868), (-2345, -1852)],              # 东北角（马路边）斜插过来
        [(-2333, -1833), (-2331, -1815), (-2329, -1800)],              # 花架 → 伞棚广场
        [(-2326, -1846), (-2316, -1849), (-2303, -1852)],              # 花架 → 鹭江道人行道
        [(-2348, -1841), (-2358, -1838)],                              # 花架 → 海边步道
    )] + [Point(_pc).buffer(13)]).intersection(_hb).difference(_prom).difference(_wide).difference(_tp)
    # 树池：广场里按长轴 20 米、横向 16 米一格（错开半格）
    _pzi = shapely.prepared.prep(_pz.buffer(-4.5)) if not _pz.is_empty else None
    pots = []
    if _pzi is not None:
        for i in range(0, 30):
            for j in range(-6, 7):
                u, v = i * 20 + (8 if j % 2 else 0), j * 16
                x, z = -2306 + _ax[0] * u + _nx[0] * v, -1752 + _ax[1] * u + _nx[1] * v
                if _pzi.contains(Point(x, z)): pots.append([round(x, 1), round(z, 1)])
    # 林子边一排华盛顿棕榈：沿岸线往里 16 米，8 米一棵（只在北段，园路上不种）
    palms = []
    _npart = _hb.intersection(_half((-2318, -1800), False))
    _npP, _pathP = shapely.prepared.prep(_npart.buffer(-1)), shapely.prepared.prep(_paths.buffer(1.5))
    for seg in (_cbh.geoms if hasattr(_cbh, 'geoms') else [_cbh]):
        if not isinstance(seg, LineString) or seg.length < 10: continue
        s = 3.0
        while s < seg.length - 1:
            q, q2 = seg.interpolate(s), seg.interpolate(min(seg.length, s + 1))
            dx, dz = q2.x - q.x, q2.y - q.y; L = math.hypot(dx, dz) or 1
            for sg in (1, -1):
                p = Point(q.x - dz / L * 16.5 * sg, q.y + dx / L * 16.5 * sg)
                if land.contains(p):
                    if _npP.contains(p) and not _pathP.contains(p): palms.append([round(p.x, 1), round(p.y, 1)])
                    break
            s += 8
    _clr = unary_union([_wide, _tp, _pz, _paths] + [Point(p).buffer(3) for p in palms])
    _clrP = shapely.prepared.prep(_clr.buffer(1))
    trees = [t for t in trees if not _clrP.contains(Point(t[0], t[1]))]
    for x, z in pots: trees.append([x, z, 1, round(rng.uniform(1.3, 1.6), 2)])
    LJPARK = {'wide': _rings(_pieces(_wide, 30)), 'tp': _rings(_pieces(_tp, 30)), 'pz': _rings(_pieces(_pz, 100)), 'paths': _rings(_pieces(_paths, 10)),
              'pots': pots, 'palm': palms, 'perg': [_pc[0], _pc[1], 11.0]}
    print('海滨公园 广场', round(_pz.area), '红砖', round(_tp.area), '园路', round(_paths.area), '树池', len(pots), '棕榈', len(palms))
print('树', len(trees), '路灯', len(lamps))

# ---------- 中山路横街：所有和中山路相交的路（有名没名都算），在骑楼那条线上开口 ----------
zsx = []
for w in ways:
    t = w.get('tags', {})
    hw = t.get('highway')
    if not hw or t.get('name') == '中山路' or len(w['geometry']) < 2: continue
    ln = LineString(wline(w))
    if not ln.intersects(zsl.buffer(14)): continue
    wd = CW.get(hw) or FW.get(hw) or 4
    for sd in (-1, 1):
        o = zsl.offset_curve(sd * 8.5)
        if o.is_empty: continue
        it = ln.intersection(o)
        for g in (it.geoms if hasattr(it, 'geoms') else [it]):
            if isinstance(g, Point):
                zsx.append([round(g.x, 1), round(g.y, 1), sd, round(wd / 2 + 1.2, 1)])
print('中山路横街开口', len(zsx))
ljx = []
if ljq is not None:
    for w in ways:
        t = w.get('tags', {}); hw = t.get('highway')
        if not hw or t.get('name') == '鹭江道' or len(w['geometry']) < 2: continue
        ln = LineString(wline(w))
        if not ln.intersects(ljq.buffer(18)): continue
        wd = CW.get(hw) or FW.get(hw) or 4
        for sd in (-1, 1):
            o = ljq.offset_curve(sd * 12.5)
            if o.is_empty: continue
            it = ln.intersection(o)
            for g in (it.geoms if hasattr(it, 'geoms') else [it]):
                if isinstance(g, Point): ljx.append([round(g.x, 1), round(g.y, 1), sd, round(wd / 2 + 1.2, 1)])
    for _p in LMZ:                                   # 地标的占地也让开
        if _p.intersects(ljq.buffer(32)): ljkeep.append([[round(x, 1), round(z, 1)] for x, z in _p.simplify(1).exterior.coords] if _p.geom_type == 'Polygon' else [])
    ljkeep = [r for r in ljkeep if len(r) > 3]
print('鹭江道骑楼：横街开口', len(ljx), '留着的高楼/地标', len(ljkeep), '换掉的矮楼', skipped.get('ljq', 0))

# ---------- 海岸线：沙滩以外的岸边做花岗岩海堤 ----------
beachU = unary_union([g for g, k in greens if k == 'sand']).buffer(12) if any(k == 'sand' for _, k in greens) else Polygon()
cl = land.boundary.intersection(BOX.buffer(-2))
cl = cl.difference(beachU)
coastl = []
for g in (cl.geoms if hasattr(cl, 'geoms') else [cl]):
    if isinstance(g, LineString) and g.length > 8:
        g = g.simplify(.8)
        coastl.append([[round(x, 1), round(z, 1)] for x, z in g.coords])
print('海堤段', len(coastl), '总长 km', round(sum(LineString(c).length for c in coastl) / 1000, 1))

# ---------- 有名字的路（显示「你在哪」用）和几个传送点 ----------
byname = {}
for w in ways:
    t = w.get('tags', {})
    if t.get('highway') in CW or t.get('highway') in FW:
        nm = t.get('name', '')
        if nm and cjk0(nm):
            byname.setdefault(nm, []).append(LineString(wline(w)))
names = []
for nm, ls in byname.items():
    mg = linemerge(ls)
    for g in (mg.geoms if hasattr(mg, 'geoms') else [mg]):
        g = g.simplify(4)
        names.append([nm, [[round(x), round(z)] for x, z in g.coords]])
spots = {}
for nm, ls in byname.items():
    mg = linemerge(ls)
    g = max(mg.geoms, key=lambda q: q.length) if hasattr(mg, 'geoms') else mg
    a_, b_ = g.interpolate(.42, normalized=True), g.interpolate(.44, normalized=True)
    spots[nm] = [round(a_.x, 1), round(a_.y, 1), round(math.atan2(b_.x - a_.x, b_.y - a_.y), 3)]
print('有名字的路', len(byname))

# ---------- POI ----------
RENAME = {'厦门威斯汀酒店': '厦门佰翔澜悦酒店', '威斯汀酒店': '佰翔澜悦酒店', '厦门威斯汀': '厦门佰翔澜悦酒店'}
cjk = lambda s: any('一' <= ch <= '鿿' for ch in s or '')
pois, seen = [], set()
for e in els:
    t = e.get('tags', {})
    nm = next((t[k] for k in ('name:zh', 'name', 'brand:zh', 'brand') if cjk(t.get(k))), '')
    nm = RENAME.get(nm, nm)   # 地编 2026-12-03：OSM 还是旧名的（威斯汀 2026-03-20 改名佰翔澜悦酒店，用户定）
    if not nm:
        continue
    if e['type'] == 'node':
        x, z = P(e['lon'], e['lat'])
    elif 'geometry' in e and ('building' in t or 'amenity' in t or 'tourism' in t or 'leisure' in t or 'historic' in t):
        g = e['geometry']
        x, z = P(sum(q['lon'] for q in g) / len(g), sum(q['lat'] for q in g) / len(g))
    else:
        continue
    kind = t.get('amenity') or t.get('tourism') or t.get('historic') or t.get('leisure') or ('shop' if 'shop' in t else ('transport' if 'public_transport' in t or 'railway' in t else 'building'))
    key = (nm, round(x / 40), round(z / 40))
    if key in seen or not BOX.contains(Point(x, z)):
        continue
    seen.add(key)
    pois.append([round(x, 1), round(z, 1), nm, kind])
print('POI', len(pois))

# ---------- 街景：车道线（车流）、人行道路径（行人）、街具、路边停车、公交站 ----------
def dens(ln, step=4.0):
    L = ln.length
    n = max(1, int(L / step))
    return [[round(ln.interpolate(L * k / n).x, 1), round(ln.interpolate(L * k / n).y, 1)] for k in range(n + 1)]
SPD = {'trunk': 16, 'primary': 13, 'secondary': 11, 'tertiary': 9, 'unclassified': 7, 'residential': 6, 'trunk_link': 10, 'primary_link': 9, 'secondary_link': 8, 'tertiary_link': 7}
lanes_out, pedp, furn, parks = [], [], [], []
for _ri, (ln, wd, hw, one, nl, nm) in enumerate(roadlines):
    if hw not in SPD or ln.length < 12 or nm == '中山路' or zsl.distance(ln) < 6 and zsl.buffer(9).contains(ln.interpolate(.5, normalized=True)):
        continue
    ln2 = ln.simplify(.5)
    per = max(1, nl if one else nl // 2)
    lw = wd / (per if one else per * 2)
    for k in range(per):
        if one:
            off = -wd / 2 + lw * (k + .5)
            o = ln2.offset_curve(off)
            dirs = [(o, False)]
        else:
            off = lw * (k + .5)
            # 中国靠右行驶：顺着画线方向开的车道在右手边。世界坐标 z 朝南，shapely 的正偏移才是行车方向的右手（负的是左手）
            dirs = [(ln2.offset_curve(off), False), (ln2.offset_curve(-off), True)]
        for o, rev in dirs:
            if o.is_empty or not isinstance(o, LineString) or o.length < 8:
                continue
            pts = dens(o, 4)
            if rev:
                pts = pts[::-1]
            lanes_out.append({'p': pts, 'v': SPD[hw], 'r': _ri})          # r：第几条路（check_blockers 分得清是不是同一条路的车道）
    # 人行道上走路的线、街具、停车
    sw = SIDE.get(hw, 0)
    rng2 = random.Random(hash(nm) & 0xffff)
    if sw >= 2:
        for sd in (-1, 1):
            o = ln2.offset_curve(sd * (wd / 2 + sw * .55))
            if not o.is_empty and isinstance(o, LineString) and o.length > 15:
                pedp.append({'p': dens(o, 3), 'w': round(sw * .35, 2), 'n': 1})
            c = ln2.offset_curve(sd * (wd / 2 + .45))
            if c.is_empty or not isinstance(c, LineString):
                continue
            s_ = rng2.uniform(5, 20)
            while s_ < c.length - 3:
                q, q2 = c.interpolate(s_), c.interpolate(min(c.length, s_ + 1))
                a = math.atan2(q2.x - q.x, q2.y - q.y)
                if not bldP.contains(q) and not carP.contains(Point(q.x - math.cos(a) * 0, q.y)):
                    r = rng2.random()
                    tp = 'bin' if r < .35 else 'bollard' if r < .6 else 'hydrant' if r < .7 else 'bench' if r < .85 else 'sign'
                    if tp == 'bench':     # 长椅靠里一点，面朝马路
                        q = c.interpolate(s_)
                        o2 = ln2.offset_curve(sd * (wd / 2 + sw - .7))
                        if not o2.is_empty and isinstance(o2, LineString):
                            q = o2.interpolate(o2.project(q))
                    furn.append([round(q.x, 2), round(q.y, 2), tp, round(a + (sd * math.pi / 2), 3)])
                s_ += rng2.uniform(8, 16)
    # 路边停车：支路、小区路两边，贴着路沿
    if hw in ('residential', 'unclassified', 'tertiary') and not one and wd >= 6.5:
        for sd in (-1, 1):
            c = ln2.offset_curve(sd * (wd / 2 - 1.1))
            if c.is_empty or not isinstance(c, LineString):
                continue
            s_ = 8.0
            while s_ < c.length - 8:
                if rng2.random() < .45:
                    q, q2 = c.interpolate(s_), c.interpolate(s_ + 1)
                    a = math.atan2(q2.x - q.x, q2.y - q.y) + (math.pi if sd > 0 else 0)
                    parks.append([round(q.x, 2), round(q.y, 2), round(a, 3)])
                s_ += 6.2
# 步行街、步道上的行人
for w in ways:
    t = w.get('tags', {})
    if t.get('highway') in ('pedestrian', 'footway', 'living_street') or t.get('name') == '中山路':
        ln = LineString(wline(w))
        if ln.length < 20 or t.get('bridge'):
            continue
        busy = t.get('name') in ('中山路', '龙头路')
        if t.get('name') == '中山路':
            for o in (-10.5, -6, 6, 10.5):
                oc = ln.offset_curve(o)
                if not oc.is_empty and isinstance(oc, LineString):
                    pedp.append({'p': dens(oc, 3), 'w': 1.2, 'n': 6})
        else:
            pedp.append({'p': dens(ln, 3), 'w': .8 if t.get('highway') == 'footway' else 2.5, 'n': 5 if busy else 1})
# 行人只走人行道：路线压到车行道（连同左右摆动的宽度）的那几段裁掉，剩下 8 米以上的段才留着
#（分隔带式的大路是两条单行道，各往两边偏出人行道线，内侧那条会落进隔离带、对向车道；路口处也会横穿别的路）
_carT = STRtree(car)
_np, _len0, _len1 = [], 0.0, 0.0
for _pp in pedp:
    _ln = LineString(_pp['p']); _len0 += _ln.length
    _near = [car[k] for k in _carT.query(_ln.buffer(_pp['w'] + .5))]
    _cut = _ln.difference(unary_union(_near).buffer(_pp['w'] + .4)) if _near else _ln
    for _g in (_cut.geoms if hasattr(_cut, 'geoms') else [_cut]):
        if isinstance(_g, LineString) and _g.length >= 8:
            _len1 += _g.length
            _np.append({**_pp, 'p': [[round(x, 1), round(z, 1)] for x, z in _g.coords]})
print('行人路线裁车道：', len(pedp), '条', round(_len0 / 1000, 1), 'km →', len(_np), '条', round(_len1 / 1000, 1), 'km')
pedp = _np
# 公交站：OSM 的站点，名字是真的
bus = []
for e in els:
    t = e.get('tags', {})
    if e['type'] == 'node' and t.get('highway') == 'bus_stop':
        x, z = P(e['lon'], e['lat'])
        if not BOX.contains(Point(x, z)):
            continue
        # 找最近的车道边，站台立在人行道上、背对建筑
        best = None
        for ln, wd, hw, one, nl, nm in roadlines:
            d = ln.distance(Point(x, z))
            if d < 30 and (best is None or d < best[0]):
                best = (d, ln, wd)
        if not best:
            continue
        _, ln, wd = best
        s0 = ln.project(Point(x, z))
        q, q2 = ln.interpolate(s0), ln.interpolate(min(ln.length, s0 + 1))
        tx, tz = q2.x - q.x, q2.y - q.y
        L = math.hypot(tx, tz) or 1
        nx, nz = -tz / L, tx / L
        sd = 1 if (x - q.x) * nx + (z - q.y) * nz >= 0 else -1
        px, pz = q.x + nx * sd * (wd / 2 + 2.2), q.y + nz * sd * (wd / 2 + 2.2)
        bus.append([round(px, 2), round(pz, 2), round(math.atan2(nx * sd, nz * sd), 3), t.get('name', '')])
print('车道', len(lanes_out), '行人路径', len(pedp), '街具', len(furn), '停车', len(parks), '公交站', len(bus))
# 地编 12-03 地面道路标准化：杆子只立在人行道 / 隔离带上——路灯落进车行道（离路边 0.3 米以内也算）、斑马线前后 1 米内的不要；
# 红绿灯杆在这里定位置写进斑马线数据（[x, z, 角度, 宽, 长, 有灯, 杆x, 杆z, 横臂朝向x, 横臂朝向z, 横臂长]）：
#   进口方向右手边路缘外 1~2.4 米、斑马线外 1~4 米，先找落在人行道上的，没有再找不在车行道、不在楼里的；右手边都不行再试对面路缘；还不行就不立
_carP3 = shapely.prepared.prep(carU.buffer(.3))
_sideP = shapely.prepared.prep(sideU)
_zrect = []
for zb in zebras:
    _ux, _uz = math.sin(zb[2]), math.cos(zb[2]); _vx, _vz = _uz, -_ux; _hl = zb[4] / 2 + 1; _hw = zb[3] / 2 + 1
    _zrect.append(Polygon([(zb[0] + _ux * su + _vx * sv, zb[1] + _uz * su + _vz * sv) for su, sv in ((-_hl, -_hw), (_hl, -_hw), (_hl, _hw), (-_hl, _hw))]))
_zrT = STRtree(_zrect) if _zrect else None
_nl0 = len(lamps)
lamps[:] = [l for l in lamps if not _carP3.contains(Point(l[0], l[1])) and not (_zrT is not None and any(_zrect[k].contains(Point(l[0], l[1])) for k in _zrT.query(Point(l[0], l[1]))))]
print('路灯：车行道 / 斑马线上去掉', _nl0 - len(lamps), '/', _nl0)
_nf0 = len(furn)
furn[:] = [f for f in furn if not _carP3.contains(Point(f[0], f[1]))]          # 长椅等挪到最终位置后再查一遍（原来只查挪之前的点）
print('街具：车行道上去掉', _nf0 - len(furn), '/', _nf0)
def _tlights():
    _ntl = 0
    for zb in zebras:
        x, z, a, w, zl, sig, i, sg = zb
        pole = None
        if sig and ((not roadlines[i][3]) or sg < 0):
            ux, uz = math.sin(a), math.cos(a); Rx, Rz = uz, -ux
            for strict in (True, False):
                for side_ in (1, -1):
                    for lat in (1.0, 1.6, 2.4):
                        for lon in (zl / 2 + 1.0, zl / 2 + 2.5, zl / 2 + 4):
                            px, pz = x + Rx * side_ * (w / 2 + lat) + ux * lon, z + Rz * side_ * (w / 2 + lat) + uz * lon
                            q = Point(px, pz)
                            if _carP3.contains(q) or bldP.contains(q) or (strict and not _sideP.contains(q)): continue
                            pole = (px, pz, -Rx * side_, -Rz * side_); break
                        if pole: break
                    if pole: break
                if pole: break
        if pole:
            zb[5:] = [1, round(pole[0], 2), round(pole[1], 2), round(pole[2], 3), round(pole[3], 3), round(min(5, w * .35), 1)]; _ntl += 1
        else:
            zb[5:] = [0]
    return _ntl
_ntl = _tlights()
print('红绿灯杆', _ntl, '/ 斑马线', len(zebras))
# 夜里灯光图用的点：路灯 + 店面（每段朝街的墙每 4 米一个）
lightpts = [[x, z, round(a, 2)] for x, z, a in lamps]
shoppts = []
for b in buildings:
    if STY[b['s']] not in ('low', 'mid', 'old', 'res') or b['h'] < 6.5:
        continue
    for k in b.get('f', []):
        (ax_, az_), (bx_, bz_) = b['p'][k], b['p'][(k + 1) % len(b['p'])]
        L = math.hypot(bx_ - ax_, bz_ - az_)
        if L < 1: continue
        nx, nz = (bz_ - az_) / L, -(bx_ - ax_) / L
        s2 = 2.0
        while s2 < L - 1:
            shoppts.append([round(ax_ + (bx_ - ax_) * s2 / L + nx * 1.5, 1), round(az_ + (bz_ - az_) * s2 / L + nz * 1.5, 1)])
            s2 += 4
# ---------- 道路护栏（中国城市道路常见做法）----------
# 中央隔离护栏：双向 4 车道以上的快速路/主干道/次干道，沿中线；分幅大路（画成两条单行道的）沿各自靠隔离带那一侧
# 人行道护栏：快速路、主干道沿路缘。路口、斑马线、公交站前后、楼和桥头都留口
rails = []
_rlT = STRtree([r[0] for r in roadlines])
_gaps = []
for i_, (ln_, wd_, hw_, one_, nl_, nm_) in enumerate(roadlines):
    for k_ in _rlT.query(ln_):
        if k_ <= i_: continue
        o_ = roadlines[k_]
        x_ = ln_.intersection(o_[0])
        for g_ in (x_.geoms if hasattr(x_, 'geoms') else [x_]):
            if isinstance(g_, Point): _gaps.append(g_.buffer(max(wd_, o_[1]) / 2 + 6))
    for e_ in (Point(ln_.coords[0]), Point(ln_.coords[-1])): _gaps.append(e_.buffer(wd_ / 2 + 6))    # 路的两头（接路口、断头）
for zb_ in zebras: _gaps.append(Point(zb_[0], zb_[1]).buffer(zb_[3] / 2 + 2.5))
for b_ in bus: _gaps.append(Point(b_[0], b_[1]).buffer(16))
# 留口的范围：原来把所有路口、楼合成一个全城的大多边形再逐条裁，内存吃紧时 GEOS 会 bad allocation；
# 改成按空间索引只取这条路附近的路口和楼来裁，结果一样
_gapL = _gaps + [g.buffer(.5) for g in (bld_union.geoms if hasattr(bld_union, 'geoms') else [bld_union]) if not g.is_empty]
_gapT = STRtree(_gapL)
_gapHit = lambda q: any(_gapL[i].contains(q) for i in _gapT.query(q))
_carIn = carU.buffer(-1.0)          # 地编 12-03：车行道里面（离路边 1 米以上）
_carInT = STRtree([g for g in (_carIn.geoms if hasattr(_carIn, 'geoms') else [_carIn])]); _carInL = list(_carIn.geoms if hasattr(_carIn, 'geoms') else [_carIn])
def _emit(line, kind, off=False):
    if line.is_empty or not isinstance(line, LineString) or line.length < 8: return
    _c = [_gapL[i] for i in _gapT.query(line)]
    if kind != 'm' or off:      # 路边 / 单行道隔离带一侧的护栏：落进别的路车行道里的那段不立（OSM 两条路叠着走，护栏横在车道上）
        _c += [_carInL[i] for i in _carInT.query(line)]
    cut = line.difference(unary_union(_c)) if _c else line
    for g_ in (cut.geoms if hasattr(cut, 'geoms') else [cut]):
        if isinstance(g_, LineString) and g_.length >= 8:
            rails.append({'p': [[round(x, 1), round(z, 1)] for x, z in dens(g_, 2.5)], 'k': kind})
for ln_, wd_, hw_, one_, nl_, nm_ in roadlines:
    if hw_ not in ('trunk', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified'): continue
    if '环岛' in nm_: continue
    if wd_ < 10 and _oldSmall(ln_, hw_): continue                                              # 老城窄马路：实景没有中间护栏
    if hw_ in ('residential', 'unclassified'):                                                   # 小路：只加中间护栏，不加人行道护栏
        if not one_ and wd_ >= 6.4 and ln_.length >= 30: _emit(ln_, 'm')
        continue                     # 环岛路是景观大道：实景照片里中间是宽绿化带、路边是榕树和草坡，没有钢护栏
    if not one_ and (nl_ >= 4 or wd_ >= 7): _emit(ln_, 'm')                                    # 双向的路中间都隔一道护栏（玩家要求：两个方向之间有栏杆）                                                   # 中央隔离护栏
    if one_ and (nl_ >= 2 or (wd_ >= 7 and hw_ in ('trunk', 'primary', 'secondary'))):         # 分幅大路：左边（隔离带那侧）有对向车道才放
        o_ = ln_.offset_curve(-(wd_ / 2 + .5))          # 世界坐标 z 朝南，shapely 的负偏移才是行车方向的左手（隔离带那侧）
        if isinstance(o_, LineString) and not o_.is_empty:
            q_ = ln_.interpolate(.5, normalized=True); q2_ = ln_.interpolate(min(ln_.length, ln_.project(q_) + 1))
            tx_, tz_ = q2_.x - q_.x, q2_.y - q_.y; L_ = math.hypot(tx_, tz_) or 1
            probe = Point(q_.x + tz_ / L_ * (wd_ / 2 + 9), q_.y - tx_ / L_ * (wd_ / 2 + 9))
            if carP.contains(probe) or probe.distance(carU) < 6: _emit(o_, 'm', True)
    if hw_ in ('trunk', 'primary'):                                                             # 人行道护栏：贴路缘
        for sd_ in ((1,) if one_ else (-1, 1)):                     # 单行道只放右手边（人行道那侧）
            o_ = ln_.offset_curve(sd_ * (wd_ / 2 + .35))
            if isinstance(o_, LineString) and not o_.is_empty: _emit(o_, 'g' if nm_ == '鹭江道' else 's')   # 鹭江道（百度街景 开元路口）：人行道边是深色铁艺矮栏杆围着绿篱，不是白钢护栏
# 环岛路靠山那侧人行道外沿：深绿色铁艺矮栏杆（一个个半圆拱交叠），栏杆里侧每 22 米一盏黑色塔头庭院灯
# （百度街景 环岛南路书法广场段：辅路靠山一侧深绿拱形矮栏杆 + 花灌木，林子边立着黑杆、四坡小顶的庭院灯）
glamps = []; _ngr = 0
_FTP = shapely.prepared.prep(footU.buffer(.6))
for ln_, wd_, hw_, one_, nl_, nm_ in roadlines:
    if '环岛' not in nm_ or hw_ not in ('trunk', 'primary') or ln_.length < 20: continue
    sw_ = SIDE.get(hw_, 3)
    for sd_ in (-1, 1):
        o_ = ln_.offset_curve(sd_ * (wd_ / 2 + sw_ - .3))
        if not isinstance(o_, LineString) or o_.is_empty or o_.length < 15: continue
        m_ = o_.interpolate(.5, normalized=True); c_ = ln_.interpolate(ln_.project(m_))
        dx_, dz_ = m_.x - c_.x, m_.y - c_.y; dl_ = math.hypot(dx_, dz_) or 1
        if carP.contains(Point(m_.x + dx_ / dl_ * 6, m_.y + dz_ / dl_ * 6)): continue      # 外面还有路面（隔离带那侧）
        if _COAST.distance(m_) < _COAST.distance(c_): continue                               # 靠海那侧不要
        cut_ = o_.difference(footU.buffer(.6)) if _FTP.intersects(o_) else o_
        for g_ in (cut_.geoms if hasattr(cut_, 'geoms') else [cut_]):
            if isinstance(g_, LineString) and g_.length >= 8: n0_ = len(rails); _emit(g_, 'g'); _ngr += len(rails) - n0_
        o2_ = ln_.offset_curve(sd_ * (wd_ / 2 + sw_ + .5))                          # 灯立在栏杆外侧（街景：林子边）
        if isinstance(o2_, LineString) and not o2_.is_empty:
            st_ = 11.0
            while st_ < o2_.length:
                q_ = o2_.interpolate(st_)
                if not _gapHit(q_) and not carP.contains(q_) and not bldP.contains(q_): glamps.append([round(q_.x, 1), round(q_.y, 1)])
                st_ += 22
print('环岛路铁艺栏杆', _ngr, '段', '庭院灯', len(glamps))
# 分幅大路两条单行道各生成了一道中央护栏，隔离带上并排两道：7 米内重复的只留先到的那道
_mk, _keptM = [], []
for r_ in rails:
    if r_['k'] != 'm': _mk.append(r_); continue
    ln_ = LineString(r_['p'])
    near_ = [q for q in _keptM if q.distance(ln_) < 7]
    if near_:
        cut_ = ln_.difference(unary_union(near_).buffer(7))
        for g_ in (cut_.geoms if hasattr(cut_, 'geoms') else [cut_]):
            if isinstance(g_, LineString) and g_.length >= 8: _mk.append({'p': [[round(x, 1), round(z, 1)] for x, z in g_.coords], 'k': 'm'}); _keptM.append(g_)
    else: _mk.append(r_); _keptM.append(ln_)
rails = _mk
print('道路护栏', len(rails), '段', round(sum(LineString(r['p']).length for r in rails) / 1000, 1), 'km', '（中央', sum(r['k'] == 'm' for r in rails), '人行道', sum(r['k'] == 's' for r in rails), '）')
# ---------- 环岛路中央绿化带（维基共享资源 2023 年「Huandao Road, Xiamen」照片）----------
# 两幅单行道之间：修剪成方墩的绿篱（游戏里起 1 米高），靠车道两边一溜红叶灌木和黄花；中间一丛丛高大的棕榈。
# 宽度按两幅路面之间实际的空当量（每 4 米往左手边探到对向路面为止）
_medq = []
# 只认两幅都是环岛路的空当（不把主路和辅路之间的人行道当成隔离带）
_HDP = shapely.prepared.prep(unary_union([r[0].buffer(r[1] / 2) for r in roadlines if r[3] and '环岛' in r[5] and '辅路' not in r[5] and r[2] in ('trunk', 'primary')]))
_STLH = STRtree([r[0] for r in roadlines])
_isHD = lambda r: r[3] and '环岛' in r[5] and '辅路' not in r[5] and r[2] in ('trunk', 'primary')
for _ri, (ln_, wd_, hw_, one_, nl_, nm_) in enumerate(roadlines):
    if not one_ or '环岛' not in nm_ or '辅路' in nm_ or hw_ not in ('trunk', 'primary'): continue
    L_ = ln_.length; s_ = 0.0; prev = None
    while s_ <= L_:
        q_ = ln_.interpolate(s_); q2_ = ln_.interpolate(min(L_, s_ + 1)) if s_ + 1 <= L_ else q_; q0_ = ln_.interpolate(max(0, s_ - 1))
        tx_, tz_ = q2_.x - q0_.x, q2_.y - q0_.y; T_ = math.hypot(tx_, tz_) or 1; tx_, tz_ = tx_ / T_, tz_ / T_
        nx_, nz_ = tz_, -tx_                                                       # 行车方向左手（隔离带那侧）
        ge = None; d_ = wd_ / 2 + .6
        while d_ < wd_ / 2 + 32:
            pp_ = Point(q_.x + nx_ * d_, q_.y + nz_ * d_)
            if carP.contains(pp_):
                # 碰到路面：最近的那条路得是另一幅环岛路、而且大致平行（第 51 次构建起旧的判断一直不成立，隔离带全没了）
                best_ = None; bd_ = 1e9
                for k_ in _STLH.query(pp_.buffer(14)):
                    if k_ == _ri: continue
                    dd_ = roadlines[k_][0].distance(pp_)
                    if dd_ < bd_: bd_ = dd_; best_ = k_
                ge = None
                if best_ is not None and _isHD(roadlines[best_]) and bd_ < roadlines[best_][1] / 2 + 1:
                    ol_ = roadlines[best_][0]; pr_ = ol_.project(pp_); a_ = ol_.interpolate(max(0, pr_ - 1)); b_ = ol_.interpolate(min(ol_.length, pr_ + 1))
                    ox_, oz_ = b_.x - a_.x, b_.y - a_.y; oT_ = math.hypot(ox_, oz_) or 1
                    if abs(ox_ * tx_ + oz_ * tz_) / oT_ > .85: ge = d_
                if ge is None and d_ < wd_ / 2 + 1.2: d_ += .5; continue       # 刚出门还在自己这幅（路面外扩了半米）
                break
            d_ += .5
        cur = None
        if ge is not None and ge - wd_ / 2 >= 2.5:
            a0, a1 = wd_ / 2 + .35, ge - .35
            cur = ((q_.x + nx_ * a0, q_.y + nz_ * a0), (q_.x + nx_ * a1, q_.y + nz_ * a1))
        if cur and prev:
            pg_ = Polygon([prev[0], cur[0], cur[1], prev[1]])
            if pg_.is_valid and pg_.area > 1 and abs(math.hypot(cur[1][0] - cur[0][0], cur[1][1] - cur[0][1]) - math.hypot(prev[1][0] - prev[0][0], prev[1][1] - prev[0][1])) < 3: _medq.append(pg_)
        prev = cur; s_ += 4
_med = unary_union(_medq).buffer(.2).buffer(-.2).difference(carU.buffer(.35)).difference(bld_union.buffer(.5)) if _medq else Polygon()
_med = [g for g in (_med.geoms if hasattr(_med, 'geoms') else [_med]) if isinstance(g, Polygon) and g.area > 40]
_MDP = shapely.prepared.prep(unary_union(_med)) if _med else None
if _MDP is not None:
    trees = [t for t in trees if not _MDP.contains(Point(t[0], t[1]))]        # 隔离带里原来的行道树拿掉，换成一丛丛棕榈
    _np = 0
    for g_ in _med:
        sk = g_.buffer(-1.6)
        if sk.is_empty: continue
        # 沿一侧边每 26 米一丛（2~3 棵），落到内缩 1.6 米的轮廓上（离两边车道都留开）
        bnd = g_.boundary
        st_ = 8.0; perim = bnd.length
        while st_ < perim / 2:
            q_ = bnd.interpolate(st_)
            c_ = sk.boundary.interpolate(sk.boundary.project(q_))
            for k_ in range(int(rng.uniform(2, 4))):
                px, pz = c_.x + rng.uniform(-1.2, 1.2), c_.y + rng.uniform(-1.2, 1.2)
                if g_.contains(Point(px, pz)): trees.append([round(px, 1), round(pz, 1), 3, round(rng.uniform(1.05, 1.35), 2)]); _np += 1
            st_ += 26 + rng.uniform(-3, 3)
    print('环岛路中央绿化带', len(_med), '块 m²', round(sum(g.area for g in _med)), '棕榈', _np)
# ---------- 主路和辅路之间、分幅大路两幅之间的绿化带（百度街景 湖滨南路辅路：绿篱 + 一排大树，主路一侧照旧有白护栏）----------
# 快速路 / 主干道 / 次干道两侧每 4 米往外探：2.5~20 米内碰到一条大致平行的别的路面，中间这条空当就是绿化带
_STL = STRtree([r[0] for r in roadlines])
_HDU = unary_union(_med) if _med else Polygon()
_gq = []
for _ri, (ln_, wd_, hw_, one_, nl_, nm_) in enumerate(roadlines):
    if hw_ not in ('trunk', 'primary', 'secondary') or '环岛' in nm_: continue
    if OLDP.contains(ln_.interpolate(.5, normalized=True)): continue
    L_ = ln_.length
    for sd_ in (-1, 1):
        s_ = 0.0; prev = None
        while s_ <= L_:
            q_ = ln_.interpolate(s_); q2_ = ln_.interpolate(min(L_, s_ + 1)); q0_ = ln_.interpolate(max(0, s_ - 1))
            tx_, tz_ = q2_.x - q0_.x, q2_.y - q0_.y; T_ = math.hypot(tx_, tz_) or 1; tx_, tz_ = tx_ / T_, tz_ / T_
            nx_, nz_ = tz_ * sd_, -tx_ * sd_
            ge = None; d_ = wd_ / 2 + .6
            while d_ < wd_ / 2 + 20:
                pp_ = Point(q_.x + nx_ * d_, q_.y + nz_ * d_)
                if carP.contains(pp_):
                    best_ = None; bd_ = 1e9
                    for k_ in _STL.query(pp_.buffer(12)):
                        if k_ == _ri: continue
                        dd_ = roadlines[k_][0].distance(pp_)
                        if dd_ < bd_: bd_ = dd_; best_ = k_
                    if best_ is not None and bd_ < roadlines[best_][1] / 2 + 1:
                        ol_ = roadlines[best_][0]; pr_ = ol_.project(pp_); a_ = ol_.interpolate(max(0, pr_ - 1)); b_ = ol_.interpolate(min(ol_.length, pr_ + 1))
                        ox_, oz_ = b_.x - a_.x, b_.y - a_.y; oT_ = math.hypot(ox_, oz_) or 1
                        if abs(ox_ * tx_ + oz_ * tz_) / oT_ > .9: ge = d_
                    break
                d_ += .5
            cur = None
            if ge is not None and ge - wd_ / 2 >= 1.6:
                a0, a1 = wd_ / 2 + .35, ge - .35
                cur = ((q_.x + nx_ * a0, q_.y + nz_ * a0), (q_.x + nx_ * a1, q_.y + nz_ * a1))
            if cur and prev:
                pg_ = Polygon([prev[0], cur[0], cur[1], prev[1]])
                if pg_.is_valid and pg_.area > 1 and abs(math.hypot(cur[1][0] - cur[0][0], cur[1][1] - cur[0][1]) - math.hypot(prev[1][0] - prev[0][0], prev[1][1] - prev[0][1])) < 3: _gq.append(pg_)
            prev = cur; s_ += 4
_gm = unary_union(_gq).buffer(.2).buffer(-.2).difference(carU.buffer(.35)).difference(bld_union.buffer(.5)).difference(_HDU.buffer(1)) if _gq else Polygon()
_gm = [g for g in (_gm.geoms if hasattr(_gm, 'geoms') else [_gm]) if isinstance(g, Polygon) and g.area > 40]
if _gm:
    _GMP = shapely.prepared.prep(unary_union(_gm))
    trees = [t for t in trees if not _GMP.contains(Point(t[0], t[1]))]
    _nt = 0
    for g_ in _gm:
        sk = g_.buffer(-1.2)
        if sk.is_empty: continue
        for gg_ in (sk.geoms if hasattr(sk, 'geoms') else [sk]):
            if not isinstance(gg_, Polygon): continue
            mr_ = gg_.minimum_rotated_rectangle; rc_ = list(mr_.exterior.coords)
            e1 = LineString([rc_[0], rc_[1]]); e2 = LineString([rc_[1], rc_[2]]); ax_ = e1 if e1.length >= e2.length else e2
            mid_ = (ax_.length and LineString([(gg_.centroid.x - (ax_.coords[1][0] - ax_.coords[0][0]) / 2, gg_.centroid.y - (ax_.coords[1][1] - ax_.coords[0][1]) / 2), (gg_.centroid.x + (ax_.coords[1][0] - ax_.coords[0][0]) / 2, gg_.centroid.y + (ax_.coords[1][1] - ax_.coords[0][1]) / 2)]))
            st_ = 4.0
            while st_ < mid_.length:
                q_ = mid_.interpolate(st_)
                if gg_.contains(q_): trees.append([round(q_.x, 1), round(q_.y, 1), 1, round(rng.uniform(1.05, 1.4), 2)]); _nt += 1
                st_ += 9 + rng.uniform(-1, 1)
    _med = _med + _gm
    _MDP = shapely.prepared.prep(unary_union(_med))
    print('主辅路之间、分幅路中间的绿化带', len(_gm), '块 m²', round(sum(g.area for g in _gm)), '树', _nt)
_HDN = len(_med) - len(_gm) if _gm else len(_med)
# 环岛路靠海的路缘：一溜 1 米宽的矮花坛，红、黄花夹绿叶（百度街景 环岛南路书法广场段：路边低低的红黄花带，后面是成排棕榈）
_fbq = []
for ln_, wd_, hw_, one_, nl_, nm_ in roadlines:
    if '环岛' not in nm_ or '辅路' in nm_ or hw_ not in ('trunk', 'primary') or ln_.length < 20: continue
    for sd_ in (-1, 1):
        o_ = ln_.offset_curve(sd_ * (wd_ / 2 + 1.0))
        if not isinstance(o_, LineString) or o_.is_empty or o_.length < 15: continue
        m_ = o_.interpolate(.5, normalized=True); c_ = ln_.interpolate(ln_.project(m_))
        dx_, dz_ = m_.x - c_.x, m_.y - c_.y; dl_ = math.hypot(dx_, dz_) or 1
        far_ = Point(m_.x + dx_ / dl_ * 10, m_.y + dz_ / dl_ * 10)
        if carP.contains(far_): continue                                   # 那一侧还有对向车道 = 中间隔离带那侧，不是海边
        if _COAST.distance(m_) >= _COAST.distance(c_): continue            # 靠山那侧
        _fbq.append(o_.buffer(.55, cap_style=2, join_style=2))
_fb = []
if _fbq:
    _fbu = unary_union(_fbq); _fbu = _fbu.difference(carU.buffer(.25)).difference(unary_union([_gapL[i] for i in _gapT.query(_fbu)]))   # _gapL 里已经含楼（外扩 0.5）
    if _med: _fbu = _fbu.difference(unary_union(_med).buffer(.5))
    _fb = [g for g in (_fbu.geoms if hasattr(_fbu, 'geoms') else [_fbu]) if isinstance(g, Polygon) and g.area > 6]
print('环岛路靠海花坛', len(_fb), '段', round(sum(g.area for g in _fb)), 'm²')
def _dring(g, step=3.0):                                        # 轮廓加密：游戏里顶面贴着地形起伏
    cs = list(g.exterior.coords); out = []
    for (x1, z1), (x2, z2) in zip(cs[:-1], cs[1:]):
        m = max(1, int(math.hypot(x2 - x1, z2 - z1) / step))
        for k in range(m): out.append([round(x1 + (x2 - x1) * k / m, 1), round(z1 + (z2 - z1) * k / m, 1)])
    return out
if _MDP is not None:                                                 # 隔离带里不走行人
    _MU = unary_union(_med).buffer(.3); _np2 = []
    for _pp in pedp:
        ln_ = LineString(_pp['p'])
        if not _MDP.intersects(ln_): _np2.append(_pp); continue
        cut_ = ln_.difference(_MU)
        for g_ in (cut_.geoms if hasattr(cut_, 'geoms') else [cut_]):
            if isinstance(g_, LineString) and g_.length >= 8: _np2.append(dict(_pp, p=[[round(x, 1), round(z, 1)] for x, z in g_.coords]))
    pedp = _np2
    _MUP = shapely.prepared.prep(_MU.union(unary_union(_fb)) if _fb else _MU)          # 长椅、垃圾桶不摆在隔离带、花坛上
    _nf0 = len(furn); furn = [f for f in furn if not _MUP.contains(Point(f[0], f[1]))]
    print('隔离带/花坛上拿掉的街具', _nf0 - len(furn))
medr = []
for _mi, g in enumerate(_med):
    g = g.simplify(.4); inn = g.buffer(-.9)
    medr.append({'o': _dring(g), 'i': [_dring(q) for q in (inn.geoms if hasattr(inn, 'geoms') else [inn]) if isinstance(q, Polygon) and q.area > 8], 'k': 'hd' if _mi < _HDN else 'gr'})
for g in _fb: medr.append({'o': _dring(g.simplify(.3)), 'i': [], 'k': 'fb'})
json.dump({'lanes': lanes_out, 'peds': pedp, 'bus': bus, 'lamps': lightpts, 'shops': shoppts, 'rails': rails, 'med': medr, 'glamps': glamps}, open(os.path.join(OUT, 'street.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

# ---------- 切块 ----------
def rings(geom, tol=.15):
    out = []
    if geom.is_empty:
        return out
    gs = geom.geoms if hasattr(geom, 'geoms') else [geom]
    for g in gs:
        if isinstance(g, Polygon) and g.area > 1:
            g = g.simplify(tol)
            if g.is_empty or not isinstance(g, Polygon):
                continue
            out.append([[[round(x, 2), round(z, 2)] for x, z in list(g.exterior.coords)[:-1]]] +
                       [[[round(x, 2), round(z, 2)] for x, z in list(i.coords)[:-1]] for i in g.interiors])
        elif hasattr(g, 'geoms'):
            out += rings(g, tol)
    return out


def lines(geom):
    if geom.is_empty:
        return []
    gs = geom.geoms if hasattr(geom, 'geoms') else [geom]
    return [[[round(x, 2), round(z, 2)] for x, z in g.coords] for g in gs if isinstance(g, LineString) and g.length > .5]


I0, I1 = math.floor(X0 / CH), math.floor(X1 / CH)
J0, J1 = math.floor(Z0 / CH), math.floor(Z1 / CH)
os.makedirs(os.path.join(OUT, 'c'), exist_ok=True)
for f in glob.glob(os.path.join(OUT, 'c', '*.json')):
    os.remove(f)
bins = {}
key = lambda x, z: (math.floor(x / CH), math.floor(z / CH))
_WP = shapely.prepared.prep(waterU.buffer(-2)) if not waterU.is_empty else None
_nwet = 0
for b in buildings:
    xs, zs = [q[0] for q in b['p']], [q[1] for q in b['p']]
    if _WP is not None and _WP.contains(Point(sum(xs) / len(xs), sum(zs) / len(zs))): _nwet += 1; continue   # 3D-GloBFP 把湖面上的东西（喷泉、船）认成了楼：湖里不要楼
    bins.setdefault(key(sum(xs) / len(xs), sum(zs) / len(zs)), {}).setdefault('b', []).append(b)
print('湖面上去掉的假楼', _nwet)
for tr in trees:
    bins.setdefault(key(tr[0], tr[1]), {}).setdefault('t', []).append(tr)
for lm in lamps:
    bins.setdefault(key(lm[0], lm[1]), {}).setdefault('l', []).append(lm)
for fu in furn:
    bins.setdefault(key(fu[0], fu[1]), {}).setdefault('fu', []).append(fu)
for pk in parks:
    bins.setdefault(key(pk[0], pk[1]), {}).setdefault('pk', []).append(pk)
for zb in zebras:
    bins.setdefault(key(zb[0], zb[1]), {}).setdefault('z', []).append(zb)
markU = {'y': [], 'd': [], 'e': [], 's': []}
for ar in arrows:
    bins.setdefault(key(ar[0], ar[1]), {}).setdefault('ar', []).append(ar)
for tp, g in marks:
    if not g.is_empty:
        markU[tp].append(g)
for tp in markU:
    markU[tp] = unary_union(markU[tp]) if markU[tp] else LineString()
greenK = {}
for p, k in greens:
    greenK.setdefault(k, []).append(p)
greenK = {k: unary_union(v).buffer(0) for k, v in greenK.items()}
cnt = 0
index = []
for i in range(I0, I1 + 1):
    for j in range(J0, J1 + 1):
        cb = box(i * CH, j * CH, (i + 1) * CH, (j + 1) * CH)
        d = bins.get((i, j), {})
        c = {'b': d.get('b', []), 't': d.get('t', []), 'l': d.get('l', []), 'z': d.get('z', []), 'fu': d.get('fu', []), 'pk': d.get('pk', []), 'ar': d.get('ar', []),
             'car': rings(carU.intersection(cb)), 'side': rings(sideU.intersection(cb)), 'foot': rings(footU.intersection(cb)),
             'water': [[lv, rg] for wc, lv in WCOMP if wc.intersects(cb) and not any(wc.intersects(q) for q in own_pools) for rg in rings(wc.intersection(cb), .5)],
             'green': {k: rings(g.intersection(cb), .6) for k, g in greenK.items()},
             'mk': {tp: lines(g.intersection(cb)) for tp, g in markU.items()}}
        c['green'] = {k: v for k, v in c['green'].items() if v}
        empty = not (c['b'] or c['car'] or c['side'] or c['foot'] or c['t'] or c['green'])
        if empty and not shapely.intersects(land, cb):
            continue
        json.dump(c, open(os.path.join(OUT, 'c', f'{i}_{j}.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        index.append([i, j, len(c['b'])])
        cnt += 1
print('块', cnt)

# 鼓浪屿老建筑的落脚点：从正门往外找第一处周围 3 米没有楼的空地（巷子窄，固定距离常落进别人家里）
for _k, _hd in (('bagua', 23), ('xiehe', 14), ('huangry', 13), ('haitian', 10), ('catholic', 12), ('jpcons', 16)):
    if _k not in LMK: continue
    _c, _f = LMK[_k]['c'], LMK[_k]['face']
    _tn = [t for t in trees if abs(t[0] - _c[0]) < 120 and abs(t[1] - _c[1]) < 120]
    _found = False
    for _da in (0, 20, -20, 40, -40, 60, -60, 80, -80):                   # 正前方被挡就斜着找
        if _found: break
        for _d in range(_hd + 8, _hd + 90, 2):
            _a = _f + math.radians(_da)
            _x, _z = _c[0] + math.sin(_a) * _d, _c[1] + math.cos(_a) * _d
            _fx, _fz = _c[0] + math.sin(_f) * (_hd - 1), _c[1] + math.cos(_f) * (_hd - 1)
            _sight = LineString([(_x, _z), (_fx, _fz)])                       # 看过去这一路不能被别的楼挡住
            if not bldP.intersects(Point(_x, _z).buffer(2.5)) and not bldP.intersects(_sight) and not any(math.hypot(t[0] - _x, t[1] - _z) < 4.5 for t in _tn):
                LMK[_k]['spot'] = [round(_x, 1), round(_z, 1)]; _found = True; break
# 站台边离股道中心至少 1.75 米（国铁标准），OSM 画的站台常常压到股道上：把压上去的那条边削掉
_rl = unary_union([LineString(wline(w)) for w in ways if w.get('tags', {}).get('railway') in ('rail', 'disused', 'narrow_gauge') and w['tags'].get('tunnel') != 'yes' and len(w['geometry']) > 1]).buffer(1.75, cap_style=2)
_plats = []
for w in ways:
    if w.get('tags', {}).get('railway') == 'platform' and len(w['geometry']) > 3 and w['geometry'][0] == w['geometry'][-1]:
        pg = Polygon(wline(w)).buffer(0).difference(_rl)
        for q in (pg.geoms if hasattr(pg, 'geoms') else [pg]):
            if q.geom_type == 'Polygon' and q.area > 60:
                # 地下地铁站台不得作为地面铁路设施铺到道路上。
                if _rl.is_empty or q.distance(_rl) > 6 or w["tags"].get("location") == "underground":
                    continue
                q = q.simplify(.15)
                _plats.append([[round(x, 1), round(z, 1)] for x, z in q.exterior.coords])
world = {
    'note': '楼：3D-GloBFP (Che et al. 2024, CC BY 4.0) · 路/水/绿地/店：© OpenStreetMap contributors (ODbL) · 高程：AWS Terrain Tiles',
    'origin': [LAT0, LON0], 'bounds': [round(X0, 1), round(Z0, 1), round(X1, 1), round(Z1, 1)], 'chunk': CH, 'chunks': index,
    'grid': {'x0': gx0, 'z0': gz0, 'cell': CELL, 'nx': GNX, 'nz': GNZ, 'bin': 'grid.bin'},
    'towers': {'x': TW[0], 'z': TW[1], 'th': TH},
    'yanwu': _old_yanwu, 'decks': decks, 'zsx': zsx, 'ljq': [[round(x, 1), round(z, 1)] for x, z in ljq.coords] if ljq is not None else None, 'ljx': ljx, 'ljkeep': ljkeep, 'portals': portals, 'trenches': trenches,
    'rails': [[[round(x, 1), round(z, 1)] for x, z in LineString(wline(w)).simplify(.5).coords] for w in ways if w.get('tags', {}).get('railway') in ('rail', 'disused', 'narrow_gauge') and w['tags'].get('tunnel') != 'yes' and len(w['geometry']) > 1],
    'platforms': _plats,
    'zsl': [[round(x, 1), round(z, 1)] for x, z in zsl.coords],
    'ljprom': ljprom, 'ljban': ljban, 'ljpier': LJPIER, 'ljtent': LJTENT, 'ljpark': LJPARK, 'ljd': [[[round(x, 1), round(z, 1)] for x, z in l] for l in ljd],
    'campus': rings(campus, 2), 'gly': [round(gly.centroid.x, 1), round(gly.centroid.y, 1)],
    'styles': STY, 'names': names, 'spots': spots, 'coast': coastl, 'lmk': LMK,
}
json.dump(world, open(os.path.join(OUT, 'world.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
np.clip(np.round(H * 10), -32000, 32000).astype('<i2').tofile(os.path.join(OUT, 'grid.bin'))
json.dump(pois, open(os.path.join(OUT, 'poi.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
# ---------- 小地图（高德那样的二维导航图）：陆地、水、绿地、道路分级、楼轮廓 ----------
RCLS = {'trunk': 0, 'trunk_link': 1, 'primary': 1, 'primary_link': 2, 'secondary': 2, 'secondary_link': 3, 'tertiary': 3, 'tertiary_link': 3,
        'unclassified': 4, 'residential': 4, 'living_street': 4, 'service': 5, 'pedestrian': 6, 'footway': 7, 'path': 7, 'steps': 7, 'cycleway': 7}
mroads = []
for w in ways:
    t = w.get('tags', {})
    c = RCLS.get(t.get('highway'))
    if c is None or len(w['geometry']) < 2: continue
    if t.get('tunnel') == 'yes': c += 10          # 隧道：虚线
    g = LineString(wline(w)).simplify(1.5)
    mroads.append([c, [[round(x), round(z)] for x, z in g.coords]])
for w in ways:   # 铁路：小地图上 8 类（灰白相间）
    t = w.get('tags', {})
    if t.get('railway') in ('rail', 'disused') and len(w['geometry']) > 1 and t.get('tunnel') != 'yes':
        mroads.append([8, [[round(x), round(z)] for x, z in LineString(wline(w)).simplify(1.5).coords]])
def mrings(geom, tol):
    out = []
    for g in (geom.geoms if hasattr(geom, 'geoms') else [geom]):
        if isinstance(g, Polygon) and g.area > 200:
            g = g.simplify(tol)
            if isinstance(g, Polygon): out.append([[[round(x), round(z)] for x, z in g.exterior.coords]] + [[[round(x), round(z)] for x, z in i.coords] for i in g.interiors])
    return out
mland = mrings(land.intersection(BOX.buffer(300)), 4)
mwater = mrings(waterU, 3)
mgreen = mrings(unary_union([g for g, k in greens if k in ('park', 'wood', 'grass', 'pitch')]).buffer(0), 4)
mbld = [[[round(x), round(z)] for x, z in Polygon(b['p']).simplify(1.2).exterior.coords] for b in buildings if Polygon(b['p']).area > 60]
# ---------- 地图上的地名（像高德那样按缩放分级显示）：[x, z, 名字, 类别, 级别 0~4] ----------
from shapely.ops import polygonize
mlab, _seenl = [], []
def addlab(x, z, nm, cat, rk):
    if not nm or not cjk(nm) or not BOX.contains(Point(x, z)): return
    for (ax, az, an) in _seenl:
        if an == nm and abs(ax - x) < 250 and abs(az - z) < 250: return
    _seenl.append((x, z, nm)); mlab.append([round(x, 1), round(z, 1), nm, cat, rk])
def wpoly(e):
    try:
        if e['type'] == 'way':
            q = wline(e); return Polygon(q).buffer(0) if len(q) > 3 and q[0] == q[-1] else LineString(q)
        ls = [LineString([P(g['lon'], g['lat']) for g in m['geometry']]) for m in e.get('members', []) if m.get('role') == 'outer' and m.get('geometry')]
        pg = list(polygonize(linemerge(ls))) if ls else []
        return unary_union(pg) if pg else None
    except Exception:
        return None
def rpt(g):
    if g is None or g.is_empty: return None
    q = g.representative_point() if g.geom_type in ('Polygon', 'MultiPolygon') else g.interpolate(.5, normalized=True)
    return q.x, q.y
# 1) 地名点：街道、社区、村、岛礁、山峰
_pl = os.path.join(ROOT, 'raw', 'osm_places', 'places.json')
if os.path.exists(_pl):
    for e in json.load(open(_pl, encoding='utf-8'))['elements']:
        t = e.get('tags', {}); nm = t.get('name:zh') or t.get('name', '')
        if e['type'] == 'node': x, z = P(e['lon'], e['lat'])
        elif 'center' in e: x, z = P(e['center']['lon'], e['center']['lat'])
        else: continue
        pk, nt = t.get('place', ''), t.get('natural', '')
        if nm in ('厦门市',): continue
        if pk == 'city': addlab(x, z, nm, 'dist', 0)
        elif pk == 'suburb': addlab(x, z, nm, 'dist', 1)
        elif pk in ('quarter', 'neighbourhood', 'village', 'hamlet'): addlab(x, z, nm, 'comm', 2)
        elif pk in ('island', 'islet'): addlab(x, z, nm.split('-')[0], 'isl', 2)
        elif pk == 'square': addlab(x, z, nm, 'sight', 3)
        elif nt in ('peak', 'hill'): addlab(x, z, nm, 'peak', 1)
        elif nt in ('beach', 'bay', 'cape'): addlab(x, z, nm, 'beach', 2)
# 2) 面状的：湖和水库、山林、沙滩、寺庙、商业区、小区
for e in els:
    t = e.get('tags', {}); nm = t.get('name', '')
    if not nm or e['type'] not in ('way', 'relation'): continue
    if t.get('natural') == 'water' or t.get('water') in ('lake', 'reservoir'): cat, rk = 'water', 1
    elif t.get('natural') == 'wood': cat, rk = 'hill', 1
    elif t.get('natural') == 'beach': cat, rk = 'beach', 2
    elif t.get('landuse') == 'religious': cat, rk = 'sight', 2
    elif t.get('landuse') in ('commercial', 'retail'): cat, rk = 'shop', 3
    elif t.get('landuse') == 'residential': cat, rk = 'res', 3
    elif t.get('waterway') == 'river': cat, rk = 'water', 2
    else: continue
    q = rpt(wpoly(e))
    if q: addlab(q[0], q[1], nm, cat, rk)
# 3) POI：按类别分组、定级
GRP = {'restaurant': 'food', 'fast_food': 'food', 'cafe': 'food', 'bar': 'food', 'pub': 'food', 'ice_cream': 'food', 'food_court': 'food',
       'shop': 'shop', 'marketplace': 'shop', 'hotel': 'hotel', 'hostel': 'hotel', 'resort': 'hotel',
       'attraction': 'sight', 'museum': 'sight', 'viewpoint': 'sight', 'memorial': 'sight', 'artwork': 'sight', 'fort': 'sight', 'theme_park': 'sight', 'zoo': 'sight', 'park': 'sight', 'garden': 'sight',
       'place_of_worship': 'sight', 'gallery': 'sight', 'arts_centre': 'sight', 'theatre': 'sight', 'nature_reserve': 'sight', 'stadium': 'sight', 'exhibition_centre': 'sight', 'cinema': 'sight',
       'school': 'edu', 'college': 'edu', 'university': 'edu', 'kindergarten': 'edu', 'library': 'edu', 'music_school': 'edu',
       'hospital': 'med', 'clinic': 'med', 'doctors': 'med', 'pharmacy': 'med', 'dentist': 'med',
       'bank': 'bank', 'transport': 'trans', 'bus_station': 'trans', 'ferry_terminal': 'trans', 'fuel': 'trans', 'parking': 'trans',
       'townhall': 'gov', 'police': 'gov', 'courthouse': 'gov', 'post_office': 'gov', 'community_centre': 'gov'}
TOP = ('ferry_terminal', 'exhibition_centre', 'stadium', 'university', 'zoo', 'theme_park')
MID = ('attraction', 'museum', 'park', 'place_of_worship', 'hospital', 'college', 'bus_station', 'theatre', 'viewpoint', 'fort', 'memorial', 'nature_reserve', 'garden', 'townhall', 'library', 'marketplace', 'school', 'courthouse', 'gallery', 'arts_centre', 'cinema')
for x, z, nm, kind in sorted(pois, key=lambda p: (p[3] not in TOP, p[3] not in MID)):
    if kind in ('bicycle_rental', 'atm', 'toilets', 'telephone', 'bench', 'post_box', 'photo_booth', 'shelter', 'information', 'yes'): continue
    if any(ch.isdigit() for ch in nm) and kind in ('building', 'transport'): rk = 4
    else: rk = 1 if (kind in TOP or nm.endswith('大学') or nm in ('厦门站', '厦门火车站')) else 2 if kind in MID else 4 if kind == 'transport' else 3
    addlab(x, z, nm, GRP.get(kind, 'other'), rk)
from collections import Counter as _C
print('地名标注', len(mlab), dict(sorted(_C(l[4] for l in mlab).items())))
json.dump({'land': mland, 'water': mwater, 'green': mgreen, 'roads': mroads, 'bld': mbld, 'labels': mlab}, open(os.path.join(OUT, 'map.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('小地图', len(mroads), '条路', len(mbld), '栋楼', round(os.path.getsize(os.path.join(OUT, 'map.json')) / 1e6, 2), 'MB')
tot = sum(os.path.getsize(f) for f in glob.glob(os.path.join(OUT, 'c', '*.json')))
print('world.json', round(os.path.getsize(os.path.join(OUT, 'world.json')) / 1e6, 2), 'MB，块合计', round(tot / 1e6, 2), 'MB')
