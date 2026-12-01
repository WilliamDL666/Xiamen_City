"""紧凑版厦门地图：把四大地标挤到 1.5 公里见方里（参照重庆演示那种「一小片」的做法）。

用法：python tools/build_compact.py
输入：assets/xiamen_osm.json（tools/build_osm.py 生成的真实数据，用来取鼓浪屿的轮廓、楼、高程，以及真实店铺的先后顺序）
输出：assets/xiamen.json（格式和真实版一样，游戏直接读）
布局（x 向东、z 向南，米）：
  中山路   (260,-720) → (-140,-720)   约 400 米骑楼街，西头接鹭江道和轮渡码头
  鹭江道   沿西海岸往南约 580 米，海对面约 280 米就是鼓浪屿
  双子塔   鹭江道南头转角，紧贴海边
  演武大桥 从转角往东，离岸 60~90 米、贴着海面在海上走约 1 公里，到白城上岸
  厦门大学 演武大桥北岸：芙蓉湖、颂恩楼群、建南大会堂、上弦场；背后五老峰
"""
import json, math, os
import numpy as np
from shapely.geometry import Polygon, Point, LineString
from shapely import affinity
import shapely

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, '..', 'assets', 'xiamen_osm.json')
OUT = os.path.join(ROOT, '..', 'assets', 'xiamen.json')
osm = json.load(open(SRC, encoding='utf-8'))

# ---------- 海岸线（陆地多边形，x 东 z 南） ----------
COAST = [(-235, -3000), (-235, -820), (-242, -520), (-236, -300), (-215, -170), (-160, -85), (-80, -52), (150, -55), (420, -62),
         (700, -58), (900, -45), (975, -5), (1080, 22), (1450, 30), (3000, 30), (3000, -3000)]
main = Polygon(COAST)

# ---------- 鼓浪屿：真实轮廓平移过来，东岸离鹭江道海岸约 280 米 ----------
glyx, glyz = osm['gly']
isl = None
for l in osm['land']:
    p = Polygon(l['o'])
    if p.contains(Point(glyx, glyz)) and p.area < 4e6:
        isl = p
ex = isl.bounds[2]
DX, DZ = (-235 - 280) - ex, -430 - glyz
isl2 = affinity.translate(isl, DX, DZ)
print('鼓浪屿平移', round(DX), round(DZ), '面积', round(isl.area / 1e6, 2), 'km²')

# ---------- 路线 ----------
# 中山路：取 OSM 里真实中山路的走向（东头公园南路 → 西头轮渡海后路，约 1157 米），按 ZS_S 缩小、整体转到东西向，
# 西头对齐 (-140,-720) 接鹭江道。弯道、路口位置都照真实的来，只是缩短了
ZS_S = .42
_zs = [p[:2] for p in osm['route'] if p[2] == '中山路']        # 东 → 西
_w, _e = _zs[-1], _zs[0]
_ang = math.atan2(_e[1] - _w[1], _e[0] - _w[0])                # 真实东头相对西头的方位，转成正东
_ca, _sa = math.cos(-_ang), math.sin(-_ang)


def zs_map(x, z):
    dx, dz = x - _w[0], z - _w[1]
    return (-140 + ZS_S * (dx * _ca - dz * _sa), -720 + ZS_S * (dx * _sa + dz * _ca))


_zl = LineString(_zs)
_zsc = [zs_map(*_zl.interpolate(d).coords[0]) for d in np.linspace(0, _zl.length, 24)]   # 均匀重采样，东 → 西
ZS_ROUTE = [(round(x, 1), round(z, 1), '中山路') for x, z in _zsc]
# 横街：真实和中山路相交的那几条，取交点前后各 70 米的真实走向，同样变换过来（比例也缩小，所以只留一小截）
ZSX = []
for r in osm['roads']:
    if not r.get('n') or r['n'] in ('中山路', '公园南路', '新华路', '海后路', '古城东路'):
        continue
    rl = LineString([q[:2] for q in r['p']])
    x = _zl.intersection(rl)
    if x.is_empty:
        continue
    q = x if x.geom_type == 'Point' else list(x.geoms)[0]
    if any(abs(_zl.project(q) - _zl.project(Point(*zs_inv))) < 30 for zs_inv in [c['_real'] for c in ZSX]):
        continue
    d0 = rl.project(q)
    seg = [rl.interpolate(min(max(d0 + t, 0), rl.length)).coords[0] for t in np.linspace(-80, 80, 9)]
    ZSX.append({'n': r['n'], 'w': max(6, r['w'] * .8), '_real': (q.x, q.y), 'p': [zs_map(*c) for c in seg], 'c': zs_map(q.x, q.y)})
# 局口街：中山路北侧通往大同路的小吃巷（百度地图：局口拌面在思明南路旁小巷、40号海鲜大排档在局口街十六间巷），
# OSM 里没有这条路，按位置放在思明南路和大中路之间，往北伸 34 米
_zr = LineString(_zsc)
_a, _b = [_zr.project(Point(*next(c for c in ZSX if c['n'] == n)['c'])) for n in ('思明南路', '大中路')]
_m = (_a * .62 + _b * .38)
_p0, _p1 = _zr.interpolate(_m - 1), _zr.interpolate(_m + 1)
_tx, _tz = _p1.x - _p0.x, _p1.y - _p0.y
_l = math.hypot(_tx, _tz)
_nx, _nz = -_tz / _l, _tx / _l
if _nz > 0:
    _nx, _nz = -_nx, -_nz                       # 朝北（z 负方向）
_c = _zr.interpolate(_m)
ZSX.append({'n': '局口街', 'w': 5.6, '_real': (0, 0), 'c': (_c.x, _c.y), 'p': [(_c.x + _nx * t, _c.y + _nz * t) for t in range(0, 48, 4)], 'snack': True})
print('中山路横街', [c['n'] for c in ZSX])
ROUTE = ZS_ROUTE + [(-182, -695, '鹭江道'), (-200, -610, '鹭江道'),
         (-206, -470, '鹭江道'), (-203, -330, '鹭江道'), (-185, -215, '鹭江道'), (-148, -128, '鹭江道'), (-92, -78, '鹭江道'), (-20, -40, '演武大桥'),
         (120, 15, '演武大桥'), (300, 40, '演武大桥'), (500, 48, '演武大桥'), (700, 40, '演武大桥'), (860, 20, '演武大桥'), (960, -22, '演武大桥'),
         (1060, -55, '白城'), (1180, -70, '白城')]
TW = (-10, -150)                       # 双子塔地块中心（两塔中点），鹭江道南头转角
XMU = (430, -300)

# ---------- 地形：海边平，往北起山（五老峰、万石山、鸿山），鼓浪屿取真实高程 ----------
CELL = 20
x0, x1, z0, z1 = -2600, 2400, -2600, 1500
nx, nz = int((x1 - x0) / CELL) + 1, int((z1 - z0) / CELL) + 1
gxs, gzs = x0 + np.arange(nx) * CELL, z0 + np.arange(nz) * CELL
GX, GZ = np.meshgrid(gxs, gzs)
inm = shapely.contains_xy(main, GX, GZ)
ini = shapely.contains_xy(isl2, GX, GZ)
H = np.full(GX.shape, -6.0)
peaks = [(680, -1020, 190, 320), (250, -1650, 150, 520), (950, -760, 110, 300), (-150, -2000, 150, 600)]
hm = 1.2 + np.clip((-GZ - 900) * .006, 0, 8)
for px, pz, ph, pr in peaks:
    hm += ph * np.exp(-(((GX - px) ** 2 + (GZ - pz) ** 2) / pr ** 2))
H[inm] = hm[inm]
og = osm['grid']
OH = np.array(og['h'], dtype=np.float32).reshape(og['nz'], og['nx']) / 10


def osmH(x, z):
    i, j = (x - og['x0']) / og['cell'], (z - og['z0']) / og['cell']
    i0, j0 = int(np.clip(np.floor(i), 0, og['nx'] - 2)), int(np.clip(np.floor(j), 0, og['nz'] - 2))
    a, b = np.clip(i - i0, 0, 1), np.clip(j - j0, 0, 1)
    return OH[j0, i0] * (1 - a) * (1 - b) + OH[j0, i0 + 1] * a * (1 - b) + OH[j0 + 1, i0] * (1 - a) * b + OH[j0 + 1, i0 + 1] * a * b


for j in range(nz):
    for i in range(nx):
        if ini[j, i]:
            H[j, i] = max(1.0, osmH(GX[j, i] - DX, GZ[j, i] - DZ))
# 厦大校园、老城压平一些（建筑多的地方不要坡太陡）
for (cx, cz, r) in [(XMU[0], XMU[1], 380), (60, -450, 320), (60, -720, 420)]:
    d = np.sqrt((GX - cx) ** 2 + (GZ - cz) ** 2)
    w = np.clip(1 - d / r, 0, 1) ** .7
    H = np.where(inm, H * (1 - w * .75) + 1.5 * w * .75, H)
# 沙坡尾避风坞：双子塔北面一个长方形内港（卫星图里很显眼），挖成海水
HARBOR = affinity.rotate(Polygon([(-75, -22), (75, -22), (75, 22), (-75, 22)]), -45, origin=(0, 0))
HARBOR = affinity.translate(HARBOR, -35, -300)
inh = shapely.contains_xy(HARBOR, GX, GZ)
H[inh] = -3
inm = inm & ~inh
land = inm | ini
MK = np.zeros(H.shape, np.int8)
campus = Polygon([(230, -520), (820, -520), (860, -95), (240, -95)])
MK[(shapely.contains_xy(campus, GX, GZ)) & land] = 1
MK[(H > 22) & land] = 1
sea = ~land
near = np.zeros_like(sea)
for dj in (-2, -1, 0, 1, 2):
    for di in (-2, -1, 0, 1, 2):
        near |= np.roll(np.roll(sea, dj, 0), di, 1)
MK[land & near & (H < 4)] = 2


def ring(poly, tol=2):
    return [[round(x, 1), round(z, 1)] for x, z in poly.simplify(tol).exterior.coords]


def ell(cx, cz, rx, rz, n=40):
    return [[round(cx + rx * math.cos(2 * math.pi * k / n), 1), round(cz + rz * math.sin(2 * math.pi * k / n), 1)] for k in range(n + 1)]


def gh(x, z):
    i, j = (x - x0) / CELL, (z - z0) / CELL
    i0, j0 = int(np.clip(np.floor(i), 0, nx - 2)), int(np.clip(np.floor(j), 0, nz - 2))
    a, b = np.clip(i - i0, 0, 1), np.clip(j - j0, 0, 1)
    return float(H[j0, i0] * (1 - a) * (1 - b) + H[j0, i0 + 1] * a * (1 - b) + H[j0 + 1, i0] * (1 - a) * b + H[j0 + 1, i0 + 1] * a * b)


# ---------- 鼓浪屿的楼：真实占地平移 ----------
buildings = []
for b in osm['buildings']:
    if b['s'] != 'gly':
        continue
    p = [[round(x + DX, 1), round(z + DZ, 1)] for x, z in b['p']]
    cx, cz = sum(q[0] for q in p) / len(p), sum(q[1] for q in p) / len(p)
    r = b['r']
    buildings.append({**b, 'p': p, 'g': round(gh(cx, cz), 1), 'r': [round(r[0] + DX, 1), round(r[1] + DZ, 1), r[2], r[3], r[4]]})
print('鼓浪屿的楼', len(buildings))

# ---------- 真实店铺：按它们在真实中山路 / 鹭江道上的先后顺序、左右侧，映射到紧凑地图对应路段 ----------
real = osm['route']


def seg_line(name):
    pts = [(p[0], p[1]) for p in real if p[2] == name]
    return LineString(pts) if len(pts) > 1 else None


def comp_line(name):
    return LineString([(x, z) for x, z, n in ROUTE if n == name])


shops = []
for s in osm['shops']:                          # 中山路的真实店：直接用同一个变换搬过来（位置和真实一一对应）
    if _zl.distance(Point(s[0], s[1])) < 70:
        x, z = zs_map(s[0], s[1])
        shops.append([round(x, 1), round(z, 1), s[2], s[3]])
# 百度地图上中山路一带的真实餐饮（OSM 里没有的），按地址大致落在对应路段；位置取路线上的比例 + 侧向偏移（正 = 北侧）
for nm, kind, near, f, side in (('港记茶餐厅', 'restaurant', '思明南路', .03, -1), ('中山路小吃街', 'restaurant', None, .48, 1), ('大中沙茶面', 'restaurant', '和凤街', .0, 1)):
    if near:
        st = _zr.project(Point(*next(c for c in ZSX if c['n'] == near)['c'])) + f * _zr.length + 10
    else:
        st = f * _zr.length
    q0, q1 = _zr.interpolate(st - 1), _zr.interpolate(st + 1)
    tx, tz = q1.x - q0.x, q1.y - q0.y
    l = math.hypot(tx, tz)
    nx_, nz_ = -tz / l, tx / l
    if nz_ > 0:
        nx_, nz_ = -nx_, -nz_
    q = _zr.interpolate(st)
    shops.append([round(q.x + nx_ * 12 * side, 1), round(q.y + nz_ * 12 * side, 1), nm, kind])
for name, maxd in (('鹭江道', 120),):
    rl, cl = seg_line(name), comp_line(name)
    if rl is None:
        continue
    for s in osm['shops']:
        pt = Point(s[0], s[1])
        d = rl.distance(pt)
        if d > maxd:
            continue
        f = rl.project(pt, normalized=True)
        a, b2 = rl.interpolate(max(0, f - .01), normalized=True), rl.interpolate(min(1, f + .01), normalized=True)
        side = math.copysign(1, (b2.x - a.x) * (pt.y - a.y) - (b2.y - a.y) * (pt.x - a.x))
        q = cl.interpolate(f, normalized=True)
        qa, qb = cl.interpolate(max(0, f - .01), normalized=True), cl.interpolate(min(1, f + .01), normalized=True)
        tx, tz = qb.x - qa.x, qb.y - qa.y
        L = math.hypot(tx, tz) or 1
        nxv, nzv = -tz / L, tx / L
        off = side * min(max(d, 12), 30) * -1
        shops.append([round(q.x + nxv * off, 1), round(q.y + nzv * off, 1), s[2], s[3]])
print('映射过来的真实店铺', len(shops))

# 几条配路：思明南路（中山路→双子塔）、大学路（双子塔→厦大西门）、校园里的路
roads = []
_smn = next(c for c in ZSX if c['n'] == '思明南路')['c']
_zcl = LineString([(x, z) for x, z, n in ZS_ROUTE]).buffer(11)
for c in ZSX:                                   # 横街本身：中山路路面以内的那段剪掉（不压在步行街石板上），两头各成一截；老街铺石板，思明南路是柏油
    rest = LineString(c['p']).difference(_zcl)
    for g in (list(rest.geoms) if hasattr(rest, 'geoms') else [rest]):
        if g.length < 4:
            continue
        c.setdefault('m', []).append([round(g.interpolate(.5, normalized=True).x, 1), round(g.interpolate(.5, normalized=True).y, 1)])
        roads.append({'p': [[round(x, 1), round(z, 1), round(gh(x, z), 1)] for x, z in g.coords], 'w': c['w'],
                      't': 'secondary' if c['n'] == '思明南路' else 'living_street', 'n': c['n'], 'b': 0})
for pts, w, t, n in [([(_smn[0], _smn[1]), (62, -560), (50, -400), (30, -260), (0, -190)], 13, 'secondary', '思明南路'),
                     ([(20, -190), (150, -230), (260, -260), (330, -230)], 10, 'tertiary', '大学路'),
                     ([(250, -480), (500, -500), (800, -480)], 7, 'residential', ''),
                     ([(560, -170), (760, -170), (900, -110)], 7, 'residential', '')]:
    g = LineString(pts).difference(_zcl)
    g = max(g.geoms, key=lambda q: q.length) if hasattr(g, 'geoms') else g
    roads.append({'p': [[round(x, 1), round(z, 1), round(gh(x, z), 1)] for x, z in g.coords], 'w': w, 't': t, 'n': n, 'b': 0})

out = {
    'note': '紧凑版：© OpenStreetMap contributors（鼓浪屿轮廓与楼、真实店铺）· 高程：AWS Terrain Tiles · 其余为按实景照片重新布局',
    'origin': osm['origin'], 'bounds': [x0, z0, x1, z1],
    'land': [{'o': ring(main), 'h': []}, {'o': ring(isl2), 'h': []}],
    'grid': {'x0': x0, 'z0': z0, 'cell': CELL, 'nx': nx, 'nz': nz, 'h': [int(round(v * 10)) for v in H.ravel()], 'm': [int(v) for v in MK.ravel()]},
    'buildings': buildings, 'roads': roads,
    'route': [[x, z, n, 1 if n == '演武大桥' else 0] for x, z, n in ROUTE],
    'water': [ell(600, -335, 92, 46)],  # 芙蓉湖：建南楼群北面
    'green': [ring(campus)], 'pitch': [ell(650, -125, 46, 20), ell(400, -190, 40, 20)], 'track': [ell(650, -125, 58, 30), ell(400, -190, 52, 30)],  # 上弦场（红）、西边的田径场 'peaks': [],
    'zsx': [{'n': c['n'], 'w': c['w'], 'x': round(c['c'][0], 1), 'z': round(c['c'][1], 1), 'm': c.get('m', []), 'p': [[round(x, 1), round(z, 1)] for x, z in c['p']], 'snack': c.get('snack', False)} for c in ZSX], 'towers': list(TW), 'harbor': ring(HARBOR, .5), 'gly': [round(glyx + DX, 1), round(glyz + DZ, 1)], 'xmu': list(XMU), 'shops': shops, 'compact': True,
}
json.dump(out, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('写出', OUT, round(os.path.getsize(OUT) / 1e6, 2), 'MB')
