# -*- coding: utf-8 -*-
"""建筑分类重建 · 第一批：给城里每栋楼定 11 类之一，再圈出小区和园区。

只读：v2/data/c/*.json（楼）、raw/osm_north/osm.json 和 tools/raw/osm.json（OSM 标签、名字、海岸线）、v2/data/world.json、v2/data/map.json。
产出：
  v2/data/bld_types.json      楼的编号（块 i_j + 在块里 b 数组的下标）→ 类；小区、园区多边形
  docs/img/建筑分类/分类总览.png  每类一种颜色
用法：python tools/v2/bld_types.py            （加 --noimg 不出图）
分法（从上往下，先中先得）：
  不动：厦大、寺庙、鼓浪屿（老别墅，单独留着）
  factory 工业园区：OSM 工业用地 / 厂房仓库标签 / 名字带厂、工业、物流、仓；火炬、湖里工业区片区里的矮大楼
  mall 大型商场：OSM 商场、百货、大型超市所在的大楼，或商业用地里占地大、不太高的楼
  market 社区超市：超市、便利店点位所在的矮楼
  office 写字楼：标了办公、商业、酒店的高楼；商业用地里的高楼；原来分成 office 的
  village 城中村：城中村片区（曾厝垵、黄厝、何厝……）里又小又密的矮楼，名字带村、社的住宅地
  villa 别墅区：标了独栋、别墅的；名字带别墅、墅、山庄、庄园的小区里的矮楼
  oldres 老旧小区：老城、湖里老区、厦禾路、莲坂一带不高的楼；名字带新村的；原来的 old
  seaview 海景大平层：离海 350 米内、24 米以上的住宅
  lux 豪华小区：五缘湾、观音山、环岛路沿线、筼筜湖边、会展中心附近 18 米以上的住宅
  better 改善型住宅：45 米以上的高层住宅，或花园、苑、府这类小区里 30 米以上的
  res 普通住宅：其余住宅
"""
import glob, json, math, os, sys, collections
import shapely
from shapely.geometry import Polygon, Point, LineString, MultiPolygon
from shapely.ops import unary_union
from shapely.strtree import STRtree

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
LAT0, LON0 = 24.443, 118.090
KX, KY = math.cos(math.radians(LAT0)) * 111320, 110574
P = lambda lon, lat: ((lon - LON0) * KX, -(lat - LAT0) * KY)
TYPES = ['oldres', 'res', 'better', 'lux', 'seaview', 'villa', 'village', 'office', 'mall', 'market', 'factory']
CN = {'oldres': '老旧小区', 'res': '普通住宅', 'better': '改善型住宅', 'lux': '豪华小区', 'seaview': '海景大平层', 'villa': '别墅区',
      'village': '城中村', 'office': '写字楼', 'mall': '大型商场', 'market': '社区超市', 'factory': '工业园区'}
STY = ['low', 'mid', 'res', 'office', 'old', 'villa', 'xmu', 'temple']      # build_world.py 里的 8 种（只读）

# ---------- 楼 ----------
B = []          # [块, 下标, 多边形, 高, 原样式, 名字]
for f in sorted(glob.glob(os.path.join(ROOT, 'v2', 'data', 'c', '*.json'))):
    k = os.path.basename(f)[:-5]
    for i, b in enumerate(json.load(open(f, encoding='utf-8')).get('b', [])):
        try: pg = Polygon(b['p']).buffer(0)
        except Exception: pg = None
        if pg is None or pg.is_empty: pg = Point(b['p'][0]).buffer(1)
        B.append([k, i, pg, b['h'], STY[b['s']], b.get('n', '')])
print('楼', len(B))
cen = [b[2].centroid for b in B]
area = [b[2].area for b in B]

# ---------- OSM ----------
els = json.load(open(os.path.join(ROOT, 'raw', 'osm_north', 'osm.json'), encoding='utf-8'))['elements']
old = json.load(open(os.path.join(ROOT, 'tools', 'raw', 'osm.json'), encoding='utf-8'))['elements']
def wline(w): return [P(p['lon'], p['lat']) for p in w['geometry']]
def wpoly(w):
    try:
        if len(w.get('geometry') or []) < 4: return None
        g = Polygon(wline(w)).buffer(0); return g if g.area > 1 else None
    except Exception: return None
def rpoly(r):          # 多重多边形：外圈拼起来
    try:
        outs = [LineString([P(p['lon'], p['lat']) for p in m['geometry']]) for m in r.get('members', []) if m.get('role') == 'outer' and m.get('geometry')]
        g = unary_union([Polygon(l.coords).buffer(0) for l in outs if len(l.coords) > 3 and l.is_ring])
        return g if g.area > 1 else None
    except Exception: return None
def geom(e): return wpoly(e) if e['type'] == 'way' else rpoly(e) if e['type'] == 'relation' else None
def pt(e):
    if e['type'] == 'node': return Point(*P(e['lon'], e['lat']))
    g = e.get('geometry'); return Point(*P(sum(p['lon'] for p in g) / len(g), sum(p['lat'] for p in g) / len(g))) if g else None

LU = []          # 用地：[多边形, 类型, 名字]
OB = []          # OSM 楼：[多边形, 标签]
SHOP = []        # 店：[点, 类型, 名字]
WATER = []
GREEN = []       # 公园、林地、山地：里面的零散矮楼不动
PUB = []         # 学校、医院、体育馆、车站：不进 11 类，留着不动
for e in els:
    t = e.get('tags', {})
    if not t: continue
    if t.get('landuse') in ('residential', 'industrial', 'commercial', 'retail') or t.get('amenity') == 'university':
        g = geom(e)
        if g is not None: LU.append([g, t.get('landuse') or 'university', t.get('name', '')])
    if 'building' in t:
        g = geom(e)
        if g is not None: OB.append([g, t])
    if t.get('shop') in ('mall', 'department_store', 'supermarket', 'convenience', 'general', 'greengrocer', 'wholesale'):
        p = pt(e)
        if p is not None: SHOP.append([p, t['shop'], t.get('name', '')])
    if t.get('amenity') in ('school', 'hospital', 'kindergarten', 'college', 'university', 'clinic') or t.get('leisure') in ('stadium', 'sports_centre') or t.get('building') in ('school', 'hospital', 'kindergarten', 'university', 'college', 'stadium', 'train_station', 'transportation', 'church', 'public'):
        g = geom(e)
        if g is not None: PUB.append(g)
    if t.get('natural') == 'water' and e['type'] in ('way', 'relation'):
        g = geom(e)
        if g is not None and g.area > 5e4: WATER.append([g, t.get('name', '')])
# poi.json 里名字是超市、便利店、商场的也算店
for x, z, n, k in json.load(open(os.path.join(ROOT, 'v2', 'data', 'poi.json'), encoding='utf-8')):
    if any(w in n for w in ('超市', '生鲜', '便利', '菜市', '永辉', '见福', '罗森', '美宜佳', '全家')): SHOP.append([Point(x, z), 'supermarket' if '超市' in n or '生鲜' in n else 'convenience', n])
    elif any(w in n for w in ('购物中心', '商场', '百货', '商业广场', '万达')): SHOP.append([Point(x, z), 'mall', n])
for e in old + els:
    t = e.get('tags', {})
    if t.get('leisure') in ('park', 'garden', 'nature_reserve') or t.get('landuse') in ('forest', 'meadow', 'grass', 'cemetery') or t.get('natural') in ('wood', 'scrub', 'heath', 'bare_rock', 'grassland', 'cliff'):
        g = geom(e)
        if g is not None: GREEN.append(g)
coast = []
for e in old + els:
    if e.get('type') == 'way' and e.get('tags', {}).get('natural') == 'coastline' and e.get('geometry'):
        coast.append(LineString(wline(e)))
SEA = unary_union(coast)
print('用地', collections.Counter(l[1] for l in LU), 'OSM楼', len(OB), '店', len(SHOP), '水面', len(WATER), '海岸线', len(coast))

def named_way(k):
    return unary_union([LineString(wline(e)) for e in els if e['type'] == 'way' and k in e.get('tags', {}).get('name', '') and len(e.get('geometry') or []) > 1])
C = lambda x, z, r: Point(x, z).buffer(r)

# ---------- 片区（游戏坐标，照 OSM 里的地名、站名定中心） ----------
Z_OLD = unary_union([
    Polygon([P(118.066, 24.4475), P(118.100, 24.4475), P(118.100, 24.4680), P(118.066, 24.4680)]),   # 思明老城：中山路、大同路、开元路、鹭江道里边
    named_way('厦禾路').buffer(260),                                                                      # 厦禾路两边
    C(2600, -4000, 480),                                                                                   # 莲坂
    C(1250, -7250, 750),                                                                                   # 湖里老区（湖里大道、湖里公园一带）
])
Z_VIL = {'曾厝垵': C(2800, 1450, 480), '黄厝': C(6700, -350, 520), '何厝': C(9910, -5000, 420), '前埔': C(8240, -3300, 380),
         '塘边': C(2835, -7265, 380), '高林': C(9700, -7550, 450), '钟宅': C(6670, -8100, 450), '枋湖': C(4500, -7750, 420)}
ZV = unary_union(list(Z_VIL.values()))
hd = named_way('环岛')
YD = unary_union([w for w, n in WATER if '筼筜' in n]) if any('筼筜' in n for _, n in WATER) else C(-600, -4200, 900)
Z_LUX = {'五缘湾': C(8300, -7300, 1000), '观音山': C(9930, -5850, 750), '环岛路': hd.buffer(320) if not hd.is_empty else C(0, 0, 1),
         '筼筜湖': YD.buffer(320), '会展中心': C(8800, -2500, 750)}
ZL = unary_union(list(Z_LUX.values()))
# 工业区：照 OSM 街名手圈（12-20 总策划定）。圈里占地 600 ㎡以上、30 米以下的算工业，小楼照旧
Z_IND = {'湖里老工业区': Polygon([(1230, -7590), (1790, -7625), (1800, -8540), (1230, -8545)]),                      # 华荣路（西）、华光路（东）、兴隆路（南）往北到长乐路
         '火炬园': Polygon([(2400, -7420), (2638, -7535), (2932, -7705), (3351, -7858), (3450, -8450), (2400, -8150)]),   # 兴隆路以北，火炬路、火炬二三路，往北过火炬路
         '东渡港后方': unary_union([LineString(wline(e)) for e in els if e['type'] == 'way' and e.get('tags', {}).get('name') == '东渡路' and min(p['lat'] for p in e['geometry']) > 24.488]).buffer(260)}   # 东渡路北段两边
ZI = unary_union(list(Z_IND.values()))
# 鼓浪屿：map.json 陆地里包着 world.gly 那一块
_gc = Point(*json.load(open(os.path.join(ROOT, 'v2', 'data', 'world.json'), encoding='utf-8'))['gly'])
GLY = next((Polygon(pg[0]).buffer(40) for pg in json.load(open(os.path.join(ROOT, 'v2', 'data', 'map.json'), encoding='utf-8'))['land'] if len(pg[0]) > 3 and Polygon(pg[0]).buffer(0).contains(_gc)), _gc.buffer(1100))
zp = lambda g: shapely.prepared.prep(g)
zOLD, zV, zL, zI, zG = zp(Z_OLD), zp(ZV), zp(ZL), zp(ZI), zp(GLY)
zP = zp(unary_union(PUB)) if PUB else None
import numpy as np
_gw = json.load(open(os.path.join(ROOT, 'v2', 'data', 'world.json'), encoding='utf-8'))['grid']
_GH = np.fromfile(os.path.join(ROOT, 'v2', 'data', _gw['bin']), dtype='<i2').reshape(_gw['nz'], _gw['nx']) / 10
def elev(x, z):
    i, j = int((z - _gw['z0']) / _gw['cell']), int((x - _gw['x0']) / _gw['cell'])
    return float(_GH[min(max(i, 0), _gw['nz'] - 1), min(max(j, 0), _gw['nx'] - 1)])
HILL = 45          # 地面高过这个（米）算山上
zGR = zp(unary_union(GREEN).buffer(0)) if GREEN else None

# ---------- 索引 ----------
luT = STRtree([l[0] for l in LU]); obT = STRtree([o[0] for o in OB]); shT = STRtree([s[0] for s in SHOP]); cT = STRtree(cen)
def lu_at(c):
    best = None
    for k in luT.query(c):
        if LU[k][0].contains(c) and (best is None or LU[k][0].area < LU[best][0].area): best = k
    return LU[best] if best is not None else None
def ob_at(pg, c):
    best, ba = None, 0
    for k in obT.query(pg):
        g = OB[k][0]
        a = g.intersection(pg).area if g.intersects(pg) else 0
        if a > ba: ba, best = a, k
    return OB[best][1] if best is not None and ba > .3 * min(pg.area, OB[best][0].area) else {}
def shop_near(pg, r=12):
    return [SHOP[k] for k in shT.query(pg.buffer(r)) if SHOP[k][0].distance(pg) <= r]
def dense(i, r=40):         # 四周 r 米内的矮楼数
    return sum(1 for k in cT.query(cen[i].buffer(r)) if B[k][3] <= 24 and cen[k].distance(cen[i]) <= r)
def alone(i, r=150, n=8):     # 山里：OSM 和地形都没标出岛中部那些山，用「150 米内连自己不到 8 栋楼」认
    return sum(1 for k in cT.query(cen[i].buffer(r)) if cen[k].distance(cen[i]) <= r) < n
dsea = [SEA.distance(c) for c in cen] if not SEA.is_empty else [1e9] * len(B)

IND_W = ('厂', '工业', '物流', '仓储', '仓库', '工贸', '制造', '机械', '电子', '码头堆场')
VIL_W = ('村', '社')
VILLA_W = ('别墅', '墅', '山庄', '庄园')
NICE_W = ('花园', '苑', '府', '湾', '公馆', '名城', '国际', '壹号', '御', '尚')
OLDN_W = ('新村', '宿舍', '小区', '里')

# 每个住宅小区挑一栋做社区超市：小区里最大的那栋一两层的房子（其余的会所、车棚照别的规则分）
MK = set()
for g, lt, ln in LU:
    if lt != 'residential' or '村' in ln: continue
    cand = [k for k in cT.query(g) if B[k][3] <= 8 and 150 < area[k] < 1500 and g.contains(cen[k])]
    if cand: MK.add(max(cand, key=lambda k: area[k]))
# ---------- 分 ----------
T = []; why = collections.Counter(); unsure = collections.Counter()
for i, (ck, bi, pg, h, s, nm) in enumerate(B):
    c, A = cen[i], area[i]
    if s in ('xmu', 'temple'): T.append(-1); why['不动·' + s] += 1; continue
    if zP is not None and zP.contains(c): T.append(-1); why['不动·学校医院车站体育馆'] += 1; continue
    if zG.contains(c): T.append(-1); why['不动·鼓浪屿'] += 1; continue
    tg = ob_at(pg, c); bt = tg.get('building', ''); lu = lu_at(c); lut, lun = (lu[1], lu[2]) if lu else ('', '')
    nm2 = nm + '|' + tg.get('name', '') + '|' + lun
    sh = shop_near(pg)
    def put(t, w): T.append(TYPES.index(t)); why[t + '·' + w] += 1
    # 工业
    if lut == 'industrial' or bt in ('industrial', 'manufacture', 'warehouse') or (any(k in nm2 for k in IND_W) and h < 40):
        put('factory', '标签或名字'); continue
    if zI.contains(c) and h < 30 and A >= 600: put('factory', '手圈工业区'); continue
    # 商场
    mall = [x for x in sh if x[1] in ('mall', 'department_store')] or (A > 1500 and [x for x in sh if x[1] in ('supermarket', 'wholesale')])
    if mall and A > 1200: put('mall', '店点'); continue
    if (bt in ('retail', 'commercial') or lut in ('retail', 'commercial')) and A > 6000 and h < 45: put('mall', '大占地商业'); continue
    if any(k in nm for k in ('购物', '商场', '百货', '万达', '商城')) and A > 2000: put('mall', '名字'); continue
    # 社区超市
    if sh and h <= 18 and A < 4000: put('market', '店点'); continue
    if bt == 'retail' and h <= 15: put('market', '零售楼'); continue
    if i in MK and not zV.contains(c): put('market', '小区里最大的一两层房子'); unsure['小区里最大的一两层房子当社区超市'] += 1; continue
    # 写字楼
    if bt in ('office', 'commercial', 'hotel') and h >= 24: put('office', '标签'); continue
    if lut == 'commercial' and h >= 30: put('office', '商业用地'); continue
    if s == 'office': put('office', '原 office'); continue
    if any(k in nm for k in ('大厦', '中心', '写字楼', '银行', '酒店')) and h >= 40: put('office', '名字'); continue
    # 别墅
    if bt in ('house', 'detached', 'bungalow') and h <= 14 and A < 600 and not zV.contains(c): put('villa', '标签'); continue
    if any(k in nm2 for k in VILLA_W) and h <= 15: put('villa', '名字'); continue
    # 城中村
    small = h <= 24 and A < 700
    if small and zV.contains(c): put('village', '片区'); continue
    if small and any(k in lun for k in VIL_W) and '新村' not in lun: put('village', '村社用地'); continue
    # 老旧
    if s == 'old' or (zOLD.contains(c) and h < 36): put('oldres', '老城片区'); continue
    if any(k in nm2 for k in ('新村', '宿舍')) and h < 36: put('oldres', '名字'); continue
    # 海景、豪华
    if h >= 24 and dsea[i] < 350: put('seaview', '离海近'); continue
    if h >= 18 and zL.contains(c): put('lux', '片区'); continue
    # 改善、普通
    if h >= 45 or (h >= 30 and any(k in lun for k in NICE_W)): put('better', '高层'); continue
    if h <= 12 and A < 400 and not zV.contains(c) and (elev(c.x, c.y) > HILL or (zGR is not None and zGR.contains(c)) or alone(i)): T.append(-1); why['不动·公园林地山里的小房子'] += 1; continue
    if h <= 12 and A < 400:          # 片区外的一到三层小楼：厦门岛上多是自建房，当城中村
        if dense(i) >= 5: put('village', '密集矮楼'); unsure['片区外的密集矮楼当城中村'] += 1; continue
        put('village', '零散矮楼'); unsure['片区外零散矮楼当城中村（有些是公园、山里的小房子）'] += 1; continue
    if 12 < h < 24 and not lu: put('oldres', '多层无小区名'); unsure['不在小区里的多层（4～7 层）当老旧'] += 1; continue
    put('res', '其余')
print('\n'.join(f'  {k}: {v}' for k, v in sorted(why.items(), key=lambda x: -x[1])))

# ---------- 每类统计 ----------
def pct(a, q): a = sorted(a); return a[min(len(a) - 1, int(len(a) * q))] if a else 0
ST = {}
for ti, t in enumerate(TYPES):
    ix = [i for i in range(len(B)) if T[i] == ti]
    A = [area[i] for i in ix]; H = [B[i][3] for i in ix]
    ST[t] = {'n': len(ix), 'area': [round(pct(A, .05)), round(pct(A, .5)), round(pct(A, .95))], 'h': [round(pct(H, .05), 1), round(pct(H, .5), 1), round(pct(H, .95), 1)]}

# ---------- 小区、园区多边形 ----------
# 1) OSM 住宅用地、工业用地：按里头楼最多的那类定类型
# 2) 没落在 OSM 用地里的楼：同类的楼各往外 14 米并起来，再缩回 10 米，≥3 栋的算一个
ZONES = []
used = [False] * len(B)
RESI = {'oldres', 'res', 'better', 'lux', 'seaview', 'villa', 'village'}
for g, lt, ln in LU:
    if lt not in ('residential', 'industrial') or g.area < 3000: continue
    ix = [k for k in cT.query(g) if T[k] >= 0 and g.contains(cen[k])]
    if len(ix) < 2: continue
    cnt = collections.Counter(TYPES[T[k]] for k in ix)
    if lt == 'industrial': t = 'factory'
    else:
        rc = collections.Counter({k: v for k, v in cnt.items() if k in RESI})
        if not rc: continue
        t = rc.most_common(1)[0][0]
    for k in ix: used[k] = True
    ZONES.append({'t': t, 'n': ln, 'src': 'osm', 'nb': len(ix), 'g': g})
for t in RESI | {'factory'}:
    ix = [k for k in range(len(B)) if T[k] == TYPES.index(t) and not used[k]]
    if not ix: continue
    U = unary_union([B[k][2].buffer(14, 2) for k in ix]).buffer(-10, 2)
    for g in (U.geoms if hasattr(U, 'geoms') else [U]):
        if g.is_empty or g.area < 1500: continue
        n = sum(1 for k in cT.query(g) if T[k] == TYPES.index(t) and not used[k] and g.contains(cen[k]))
        if n >= 3: ZONES.append({'t': t, 'n': '', 'src': 'cluster', 'nb': n, 'g': g})
zc = collections.Counter(z['t'] for z in ZONES)
print('小区/园区', len(ZONES), dict(zc), 'OSM', sum(z['src'] == 'osm' for z in ZONES))

# ---------- 写出 ----------
def ring(g):
    g = g.simplify(2.5)
    if isinstance(g, MultiPolygon): g = max(g.geoms, key=lambda q: q.area)
    return [[round(x, 1), round(z, 1)] for x, z in list(g.exterior.coords)[:-1]]
byc = collections.defaultdict(list)
for i, b in enumerate(B): byc[b[0]].append(T[i])
out = {'note': '建筑分类 · 第一批（tools/v2/bld_types.py 生成）。b：块 i_j → 每栋楼的类下标（按块里 b 数组顺序，-1 = 不动：厦大、寺庙、鼓浪屿、学校医院车站体育馆、公园林地山里的小房子）。z：小区、园区多边形。',
       'types': TYPES, 'names': [CN[t] for t in TYPES], 'stats': ST,
       'zones_src': {'Z_OLD': '思明老城、厦禾路、莲坂、湖里老区', 'Z_VIL': list(Z_VIL), 'Z_LUX': list(Z_LUX), 'Z_IND': list(Z_IND)},
       'b': {k: v for k, v in sorted(byc.items())},
       'z': [{'t': TYPES.index(z['t']), 'n': z['n'], 'src': z['src'], 'nb': z['nb'], 'p': ring(z['g'])} for z in ZONES if not z['g'].is_empty]}
json.dump(out, open(os.path.join(ROOT, 'v2', 'data', 'bld_types.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('写出 v2/data/bld_types.json', round(os.path.getsize(os.path.join(ROOT, 'v2', 'data', 'bld_types.json')) / 1024), 'KB')
for t in TYPES: print(f"  {CN[t]:6s} {ST[t]['n']:6d} 栋  占地 {ST[t]['area']}  高 {ST[t]['h']}  小区 {zc.get(t, 0)}")
print('  不动', T.count(-1))
print('拿不准', dict(unsure))

# ---------- 总览图 ----------
if '--noimg' in sys.argv: sys.exit()
from PIL import Image, ImageDraw, ImageFont
COL = {'oldres': (150, 110, 80), 'res': (230, 230, 200), 'better': (120, 200, 120), 'lux': (240, 190, 40), 'seaview': (40, 200, 230),
       'villa': (250, 130, 170), 'village': (220, 70, 40), 'office': (70, 110, 240), 'mall': (170, 80, 220), 'market': (40, 160, 90), 'factory': (10, 10, 10)}
wd = json.load(open(os.path.join(ROOT, 'v2', 'data', 'world.json'), encoding='utf-8'))
x0, z0, x1, z1 = wd['bounds']; SC = .22
Wd, Hd = int((x1 - x0) * SC), int((z1 - z0) * SC)
im = Image.new('RGB', (Wd, Hd + 120), (28, 48, 70)); d = ImageDraw.Draw(im, 'RGBA')
tr = lambda pts: [((x - x0) * SC, (z - z0) * SC) for x, z in pts]
mp = json.load(open(os.path.join(ROOT, 'v2', 'data', 'map.json'), encoding='utf-8'))
for pg in mp['land']:
    for r_, rr in enumerate(pg):
        if len(rr) > 2: d.polygon(tr(rr), fill=(104, 108, 100) if r_ == 0 else (28, 48, 70))
for pg in mp['water']:
    for rr in pg[:1]:
        if len(rr) > 2: d.polygon(tr(rr), fill=(28, 48, 70))
for z in ZONES:
    g = z['g'].simplify(2)
    for q in (g.geoms if hasattr(g, 'geoms') else [g]):
        d.polygon(tr(q.exterior.coords), fill=COL[z['t']] + (55,), outline=COL[z['t']] + (200,))
for i, b in enumerate(B):
    col = COL[TYPES[T[i]]] if T[i] >= 0 else (160, 160, 160)
    g = b[2]
    for q in (g.geoms if hasattr(g, 'geoms') else [g]):
        if q.geom_type == 'Polygon': d.polygon(tr(q.exterior.coords), fill=col)
def font(sz):
    for f in ('C:/Windows/Fonts/msyh.ttc', 'C:/Windows/Fonts/simhei.ttf'):
        if os.path.exists(f): return ImageFont.truetype(f, sz)
    return ImageFont.load_default()
F, F2 = font(26), font(20)
for nmz, g in list(Z_VIL.items()) + list(Z_LUX.items()) + list(Z_IND.items()):
    c = g.centroid if nmz not in ('环岛路', '筼筜湖') else g.representative_point()
    d.text(((c.x - x0) * SC, (c.y - z0) * SC), nmz, fill=(255, 255, 255, 230), font=F2, stroke_width=2, stroke_fill=(0, 0, 0))
y = Hd + 14
for k, t in enumerate(TYPES + ['keep']):
    xx = 20 + (k % 6) * 330; yy = y + (k // 6) * 48
    d.rectangle([xx, yy, xx + 32, yy + 32], fill=COL.get(t, (160, 160, 160)))
    lab = (CN[t] + f' {ST[t]["n"]} 栋') if t != 'keep' else f'不动（厦大、寺庙、鼓浪屿、学校医院、山里公园小房子）{T.count(-1)} 栋'
    d.text((xx + 42, yy), lab, fill=(240, 240, 240), font=F)
os.makedirs(os.path.join(ROOT, 'docs', 'img', '建筑分类'), exist_ok=True)
im.save(os.path.join(ROOT, 'docs', 'img', '建筑分类', '分类总览.png'))
im.resize((Wd // 3, (Hd + 120) // 3)).save(os.path.join(ROOT, 'docs', 'img', '建筑分类', '分类总览_小.jpg'), quality=85)
print('图 docs/img/建筑分类/分类总览.png', im.size)
