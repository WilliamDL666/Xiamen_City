# 地铁 1 号线跨海段（高崎—集美学村）过场布景的数据（地编，2026-11-30）
# 输入：raw/osm4/osm.json（Overpass，ODbL，北纬 24.53–24.62、东经 118.03–118.17：海岸线、桥、海堤路、龙舟池、地标、地铁线）
#       raw/gbfp/*.shp（3D-GloBFP，CC BY 4.0：楼的占地 + 高度）
# 输出：v2/data/crosssea.json —— 全部换算到「布景坐标」：
#   沿真实的线路方向（高崎隧道口 → 集美学村站）为 +Z，+X 是车头朝前时的左手边（和 metro_ride.js 的 SW(lx, lz) 一致）
#   隧道口在 lz = Z0，集美学村站中心在 lz = LST（= Z0 + 隧道口到车站的真实距离）；1:1，不缩放
# 用法：python tools/v2/crosssea.py
import json, math, os, sys
import shapefile
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
D = json.load(open(os.path.join(ROOT, 'raw', 'osm4', 'osm.json'), encoding='utf-8'))
E = D['elements']
NODE = {e['id']: (e['lat'], e['lon']) for e in E if e['type'] == 'node'}
WAYS = {e['id']: e for e in E if e['type'] == 'way'}

LAT0, LON0 = 24.56, 118.09
KX, KY = 111320 * math.cos(math.radians(LAT0)), 110574
def en(lat, lon): return ((lon - LON0) * KX, (lat - LAT0) * KY)   # 东、北（米）

# ---- 布景坐标轴：隧道口 → 集美学村站 ----
PORTAL = en(24.5517, 118.1028)            # OSM 1 号线：地下段 833916365 和跨海桥 521564651 的接点（高崎海堤公园旁）
STATION = en(24.56658, 118.08735)         # OSM 集美学村站（railway=station）
ux, uy = STATION[0] - PORTAL[0], STATION[1] - PORTAL[1]; DL = math.hypot(ux, uy); ux /= DL; uy /= DL
Z0 = -120.0                                # 隧道口在布景 z = −120（列车从 z = −300 出发，先在隧道里跑 180 米）
LST = round(Z0 + DL, 1)
def st(lat, lon):
    e, n = en(lat, lon); dx, dy = e - PORTAL[0], n - PORTAL[1]
    return (round(dx * -uy + dy * ux, 1), round(Z0 + dx * ux + dy * uy, 1))   # (lx 左正, lz 前正)
def wpts(w): return [st(*NODE[n]) for n in w['nodes'] if n in NODE]

# 布景范围（只要窗外看得见的）
X0, X1, ZA, ZB = -4400.0, 4400.0, -1600.0, LST + 3400.0
def inR(p, pad=0): return X0 - pad <= p[0] <= X1 + pad and ZA - pad <= p[1] <= ZB + pad

def simp(pts, tol):   # Douglas–Peucker
    if len(pts) < 3: return pts
    a, b = pts[0], pts[-1]; dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz) or 1e-9; im, dm = 0, 0
    for i in range(1, len(pts) - 1):
        d = abs((pts[i][0] - a[0]) * dz - (pts[i][1] - a[1]) * dx) / L
        if d > dm: im, dm = i, d
    if dm <= tol: return [a, b]
    return simp(pts[:im + 1], tol)[:-1] + simp(pts[im:], tol)

def simpRing(p, tol):   # 闭合多边形：去掉重复的收尾点，从离起点最远的点劈成两半各自简化
    if len(p) > 1 and p[0] == p[-1]: p = p[:-1]
    if len(p) < 4: return p
    k = max(range(len(p)), key=lambda i: (p[i][0] - p[0][0]) ** 2 + (p[i][1] - p[0][1]) ** 2)
    return simp(p[:k + 1], tol)[:-1] + simp(p[k:] + [p[0]], tol)[:-1]

# ---- 1. 陆地：海岸线（陆地在走向左边）画成线 → 分块填色 → 每块看它在最近那段海岸线的哪一边 ----
CELL = 6.0
NX, NZ = int((X1 - X0) / CELL), int((ZB - ZA) / CELL)
def gx(p): return ((p[0] - X0) / CELL, (ZB - p[1]) / CELL)   # 图像坐标（z 大的在上）
coast = [wpts(w) for w in WAYS.values() if w.get('tags', {}).get('natural') == 'coastline']
img = Image.new('L', (NX, NZ), 0); dr = ImageDraw.Draw(img)
for c in coast:
    for i in range(len(c) - 1): dr.line([gx(c[i]), gx(c[i + 1])], fill=255, width=1)
segs = [(c[i], c[i + 1]) for c in coast for i in range(len(c) - 1)]
def side(p):   # >0：在最近那段海岸线左边（陆地）
    best, sv = 1e18, 0
    for a, b in segs:
        dx, dz = b[0] - a[0], b[1] - a[1]; L2 = dx * dx + dz * dz or 1e-9; t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L2))
        d = (a[0] + dx * t - p[0]) ** 2 + (a[1] + dz * t - p[1]) ** 2
        if d < best: best, sv = d, (dx * (p[1] - a[1]) - dz * (p[0] - a[0]))
    return -sv   # 布景坐标里 +X 是左手：叉积符号要翻一下（下面用龙舟池、集美学村站核过方向）
px = img.load(); lab = 1
for j in range(0, NZ, 3):
    for i in range(0, NX, 3):
        if px[i, j] != 0: continue
        p = (X0 + (i + .5) * CELL, ZB - (j + .5) * CELL)
        ImageDraw.floodfill(img, (i, j), 254 if side(p) > 0 else 1)
        lab += 1
# 海岸线本身那一像素：随旁边的
land = [[0] * NX for _ in range(NZ)]
for j in range(NZ):
    for i in range(NX):
        v = px[i, j]
        if v == 255: v = max(px[max(0, i - 1), j], px[min(NX - 1, i + 1), j])
        land[j][i] = 1 if v == 254 else 0
# 核方向：集美学村站、陈嘉庚纪念馆在陆地上，两座桥中间的海面是水
chk = {'集美学村站': st(24.56658, 118.08735), '陈嘉庚纪念馆': st(24.5726, 118.1024), '海峡中间': st(24.558, 118.094), '高崎': st(24.545, 118.11)}
def landAt(p): i, j = int((p[0] - X0) / CELL), int((ZB - p[1]) / CELL); return land[j][i] if 0 <= i < NX and 0 <= j < NZ else -1
print('核方向', {k: landAt(v) for k, v in chk.items()})
if landAt(chk['陈嘉庚纪念馆']) != 1 or landAt(chk['海峡中间']) != 0:   # 方向反了：整张翻过来
    land = [[1 - v for v in row] for row in land]; print('翻转陆地/海', {k: landAt(v) for k, v in chk.items()})
# 按行压成一段段 [行, 起列, 止列]
runs = []
for j in range(NZ):
    row, i = land[j], 0
    while i < NX:
        if row[i]:
            k = i
            while k < NX and row[k]: k += 1
            runs.append([j, i, k]); i = k
        else: i += 1
img2 = Image.new('RGB', (NX, NZ), (40, 90, 130)); p2 = img2.load()
for j, a, b in runs:
    for i in range(a, b): p2[i, j] = (150, 175, 120)

# ---- 2. 线状：桥、海堤路、旧鹰厦线、海岸线（做护岸石） ----
def lines(pred, tol=2.0):
    out = []
    for w in WAYS.values():
        t = w.get('tags', {})
        if pred(t):
            p = [q for q in wpts(w)]
            if len(p) >= 2 and any(inR(q, 200) for q in p): out.append((w['id'], t, simp(p, tol)))
    return out
R = {'bridges': [], 'roads': [], 'rail': [], 'coast': []}
BR = {'厦门大桥': ('xmdq', 23.5), '杏林大桥': ('xl', 31), '集美大桥': ('jmdq', 33), '翔安大桥': ('xa', 30), '海堤路': ('ht', 20)}
for wid, t, p in lines(lambda t: t.get('name') in BR):
    k, wd = BR[t['name']]
    R['bridges' if t.get('bridge') else 'roads'].append({'k': k, 'name': t['name'], 'w': wd, 'bridge': bool(t.get('bridge')), 'p': p})
for wid, t, p in lines(lambda t: t.get('railway') in ('rail', 'abandoned') and (t.get('bridge') or '海堤' in t.get('name', ''))):
    R['rail'].append({'name': t.get('name', ''), 'bridge': bool(t.get('bridge')), 'abandoned': t.get('railway') == 'abandoned', 'p': p})
for wid, t, p in lines(lambda t: t.get('highway') in ('trunk', 'primary', 'secondary') and not t.get('bridge') and t.get('name') not in BR, 4):
    if sum(1 for q in p if inR(q)) >= 2: R['roads'].append({'k': 'road', 'name': t.get('name', ''), 'w': 14 if t['highway'] == 'trunk' else 11, 'bridge': False, 'p': p})
for c in coast:
    p = simp(c, 1.5)
    # 只留布景范围里的那几段
    cur = []
    for q in p:
        if inR(q, 50): cur.append(q)
        elif cur: (R['coast'].append(cur) if len(cur) > 1 else None); cur = []
    if len(cur) > 1: R['coast'].append(cur)

# ---- 3. 面：龙舟池、杏林湾水库（湖面） ----
ponds = []
for w in WAYS.values():
    t = w.get('tags', {})
    if t.get('natural') == 'water' and w['nodes'][0] == w['nodes'][-1]:
        p = simpRing(wpts(w), 1.0)
        if len(p) >= 3 and all(inR(q) for q in p): ponds.append({'name': t.get('name', ''), 'p': p})

# ---- 4. 地标 ----
LM = {}
for w in WAYS.values():
    t = w.get('tags', {}); n = t.get('name', '')
    if n in ('南薰楼', '陈嘉庚纪念馆', '嘉庚体育馆', '嘉庚图书馆') and w['nodes'][0] == w['nodes'][-1]: LM[n] = {'p': simpRing(wpts(w), .5)}
for e in E:
    if e['type'] == 'node' and e.get('tags', {}).get('name') in ('陈嘉庚墓', '海堤纪念碑', '海堤', '集美学村', '浔尾寨遗址'):
        LM.setdefault('点·' + e['tags']['name'], {'at': st(e['lat'], e['lon'])})

# ---- 5. 楼（3D-GloBFP）：布景范围里、高于 5 米的；集美学村核心区（龙舟池—南薰楼—嘉庚公园一带）标成嘉庚风格 ----
def jg(p):   # 集美学村核心区（按 OSM：南薰楼、龙舟池、陈嘉庚纪念馆、嘉庚图书馆的范围外扩一点）
    lat0, lat1, lon0, lon1 = 24.5655, 24.5845, 118.0870, 118.1065
    return p
# 先把核心区换成布景坐标的多边形（经纬度矩形四个角）
JGQ = [st(24.5655, 118.0870), st(24.5655, 118.1065), st(24.5845, 118.1065), st(24.5845, 118.0870)]
def pip(poly, x, z):
    ins = False
    for i in range(len(poly)):
        a, b = poly[i], poly[i - 1]
        if (a[1] > z) != (b[1] > z) and x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]: ins = not ins
    return ins
# 经纬度包围盒（布景范围四角换回去，粗一点）
def back(lx, lz):
    dz = lz - Z0; e = PORTAL[0] + dz * ux + lx * -uy; n = PORTAL[1] + dz * uy + lx * ux
    return (LAT0 + n / KY, LON0 + e / KX)
cs = [back(x, z) for x in (X0, X1) for z in (ZA, ZB)]
LA0, LA1, LO0, LO1 = min(c[0] for c in cs), max(c[0] for c in cs), min(c[1] for c in cs), max(c[1] for c in cs)
SR = shapefile.Reader(os.path.join(ROOT, 'raw', 'gbfp', '2274_117.5_23.75_118.75_25.0_fujianCN.shp'))
blds = []; nall = 0
for sr in SR.iterShapeRecords(bbox=[LO0, LA0, LO1, LA1]):
    sh = sr.shape; b = sh.bbox
    if b[0] < LO0 or b[2] > LO1 or b[1] < LA0 or b[3] > LA1: continue
    h = float(sr.record[0]); nall += 1
    pts = sh.points[:sh.parts[1]] if len(sh.parts) > 1 else sh.points
    p = [st(la, lo) for lo, la in pts]
    if not all(inR(q) for q in p): continue
    a = 0
    for i in range(len(p)): a += p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1]
    a = abs(a) / 2
    if h < 5 and a < 600: continue
    if a < 25: continue
    p = simpRing(p, .8)
    if len(p) < 3: continue
    cx, cz = sum(q[0] for q in p) / len(p), sum(q[1] for q in p) / len(p)
    blds.append({'p': p, 'h': round(max(3.5, h), 1), 'jg': 1 if pip(JGQ, cx, cz) else 0})
print('楼', len(blds), '（范围内总数', nall, '）嘉庚风格', sum(b['jg'] for b in blds))

OUT = {
    'basis': 'OSM（raw/osm4，ODbL）：海岸线、厦门大桥/杏林大桥/集美大桥/海堤路、旧鹰厦线海堤段、龙舟池、南薰楼等；3D-GloBFP（CC BY 4.0）楼高；1:1，沿隧道口→集美学村站真实方向',
    'Z0': Z0, 'LST': LST, 'len': round(DL, 1), 'range': [X0, X1, ZA, ZB],
    'land': {'x0': X0, 'z1': ZB, 'cell': CELL, 'nx': NX, 'nz': NZ, 'runs': runs},
    'bridges': R['bridges'], 'roads': R['roads'], 'rail': R['rail'], 'coast': R['coast'], 'ponds': ponds, 'landmarks': LM,
    'blds': blds,
}
op = os.path.join(ROOT, 'v2', 'data', 'crosssea.json')
json.dump(OUT, open(op, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('写出', op, os.path.getsize(op) // 1024, 'KB；隧道口→车站', round(DL), '米，LST =', LST, '；陆地行段', len(runs), '；桥', [(b['name'], len(b['p'])) for b in R['bridges']])
# 俯视检查图
dr2 = ImageDraw.Draw(img2)
for b in R['bridges'] + R['roads']:
    dr2.line([gx(q) for q in b['p']], fill=(230, 230, 230) if b['bridge'] else (120, 120, 120), width=3 if b['bridge'] else 1)
for b in R['rail']: dr2.line([gx(q) for q in b['p']], fill=(200, 120, 60), width=2)
for b in blds: dr2.polygon([gx(q) for q in b['p']], fill=(200, 80, 60) if b['jg'] else (min(255, 120 + int(b['h'])), 120, 160))
dr2.line([gx((0, -300)), gx((0, LST))], fill=(255, 140, 0), width=3)
for k, v in chk.items(): dr2.ellipse([gx(v)[0] - 5, gx(v)[1] - 5, gx(v)[0] + 5, gx(v)[1] + 5], outline=(255, 255, 0))
img2.save(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'crosssea_check.png'))
