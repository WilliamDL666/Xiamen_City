# SM 两期周边：占地多边形、空地格子（不压车道、不压别的楼）、周边摆件 → v2/data/sm_site.json；顺带检查三栋占地和 street.json 每条车道都不相交（生图建模 12-10）
# 用法：python tools/v2/sm_site_gen.py [--png 输出图]
import json, math, glob, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
J = lambda p: json.load(open(os.path.join(ROOT, p), encoding='utf-8'))
cfg = J('v2/data/tripo_landmarks.json')['items']
S1, S2, SB = cfg['sm1'], cfg['sm2'], cfg['sm_bridge']
def W(p, a, b): f = p['face']; return (p['x'] + a * math.cos(f) + b * math.sin(f), p['z'] - a * math.sin(f) + b * math.cos(f))
def rect(p, x0, x1, z0, z1): return [W(p, x0, z0), W(p, x1, z0), W(p, x1, z1), W(p, x0, z1)]
RL = lambda a, b: (a + 24.5, b + 8.7)                     # 二期：圆楼本地 → 外壳本地
def rect2(x0, x1, z0, z1): return [W(S2, *RL(a, b)) for a, b in ((x0, z0), (x1, z0), (x1, z1), (x0, z1))]
FOOT = {
  'sm1': rect(S1, -100.9, 100.9, -53.7, 53.7),
  'sm2_round': [W(S2, *RL(38.8 * math.cos(k * math.pi / 16), 38.8 * math.sin(k * math.pi / 16))) for k in range(32)],
  'sm2_canopy': rect2(-15.5, 15.5, 34, 46),
  'sm2_blue': rect2(-18.3, 40.3, -103.1, -44.5),
  'sm2_red': rect2(-89.3, -54.7, -45.3, 85.3),
  'sm2_link_b': rect2(1.6, 8.4, -45.5, -36),
  'sm2_link_r': rect2(-55.7, -30, -24.2, -16.8),
  'bridge': rect(SB, -48.4, 48.4, -5.6, 4.8),
}
def pip(p, poly):
    c = False
    for i in range(len(poly)):
        a, b = poly[i], poly[i - 1]
        if (a[1] > p[1]) != (b[1] > p[1]) and p[0] < a[0] + (p[1] - a[1]) * (b[0] - a[0]) / (b[1] - a[1]): c = not c
    return c
def segd(p, a, b):
    dx, dz = b[0] - a[0], b[1] - a[1]; L = dx * dx + dz * dz or 1; t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L))
    return math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz)
def polyd(p, poly): return 0 if pip(p, poly) else min(segd(p, poly[i - 1], poly[i]) for i in range(len(poly)))
def seg_x(a, b, c, d):
    o = lambda p, q, r: (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
    return o(a, b, c) * o(a, b, d) < 0 and o(c, d, a) * o(c, d, b) < 0
allp = [q for v in FOOT.values() for q in v]
BX = (min(q[0] for q in allp) - 45, max(q[0] for q in allp) + 45, min(q[1] for q in allp) - 45, max(q[1] for q in allp) + 45)
inbox = lambda p: BX[0] < p[0] < BX[1] and BX[2] < p[1] < BX[3]
lanes = [l for l in J('v2/data/street.json')['lanes'] if any(inbox(q) for q in l['p'])]
def lane_clear(p): return min((min(segd(p, a, b) for a, b in zip(l['p'], l['p'][1:])) - l.get('v', 7) / 2) for l in lanes)
# ---- 检查 1：三栋（含天桥）占地和每条车道（按车道宽度外扩成带子）不相交 ----
rep = []
for k, poly in FOOT.items():
    worst = 1e9
    for l in lanes:
        hw = l.get('v', 7) / 2
        for a, b in zip(l['p'], l['p'][1:]):
            if k == 'bridge': continue                       # 天桥本来就跨马路：只查两座塔（下面单独查）
            d = min([segd(q, a, b) for q in poly] + [segd(a, poly[i - 1], poly[i]) for i in range(len(poly))] + [segd(b, poly[i - 1], poly[i]) for i in range(len(poly))])
            if pip(a, poly) or any(seg_x(a, b, poly[i - 1], poly[i]) for i in range(len(poly))): d = -1
            worst = min(worst, d - hw)
    if k != 'bridge': rep.append((k, round(worst, 2)))
for s, nm in ((-1, 'tower_A'), (1, 'tower_B')):
    poly = rect(SB, s * 48.4 - 6 if s > 0 else -48.4, 48.4 if s > 0 else -36.4, -5.1, 5.1)
    if s > 0: poly = rect(SB, 36.4, 48.4, -5.1, 5.1)
    worst = min(min(segd(q, a, b) for q in poly) - l.get('v', 7) / 2 for l in lanes for a, b in zip(l['p'], l['p'][1:]))
    hit = any(pip(a, poly) for l in lanes for a in l['p'])
    rep.append((nm, round(worst, 2) if not hit else -1)); FOOT[nm] = poly
# ---- 别的城市楼（没被 cityHide 藏的）----
hid = [h for k in ('sm1', 'sm2') for h in cfg[k].get('cityHide', [])]
bld = []
for f in glob.glob(os.path.join(ROOT, 'v2/data/c/*.json')):
    for b in json.load(open(f, encoding='utf-8')).get('b', []):
        p = b['p']
        if not any(inbox(q) for q in p): continue
        cx = sum(q[0] for q in p) / len(p); cz = sum(q[1] for q in p) / len(p)
        if any(math.hypot(cx - h['x'], cz - h['z']) < h['r'] for h in hid): continue
        bld.append(p)
# ---- 空地格子（2 米）：离 SM 占地 30 米以内、不在占地里、离车道边 ≥ 1.2 米、不在别的楼里 ----
G = 2.0; cells = {}
nearF = lambda p: min(polyd(p, v) for k, v in FOOT.items() if k not in ('bridge',))
for i in range(int(BX[0] // G), int(BX[1] // G) + 1):
    for j in range(int(BX[2] // G), int(BX[3] // G) + 1):
        p = ((i + .5) * G, (j + .5) * G)
        dF = nearF(p)
        if dF < .3 or dF > 30: continue
        if lane_clear(p) < 1.2 + G * .71: continue
        if any(pip(p, b) for b in bld): continue
        cells[(i, j)] = round(dF, 1)
# ---- 铺装 / 绿化：离车道边 5 米以内、贴着别的楼的格子做绿化带（草 + 灌木），其余铺地砖 ----
near_b = lambda p: min([polyd(p, b) for b in bld] + [99])
kind = {k: ('g' if (lane_clear(((k[0] + .5) * G, (k[1] + .5) * G)) < 5.2 or near_b(((k[0] + .5) * G, (k[1] + .5) * G)) < 2.5) else 'p') for k in cells}
taken = set()
# 连通块：摆件只能落在自己那期占地四周那一圈（不跳过环路摆到马路对面）
comp = {}
for k0 in cells:
    if k0 in comp: continue
    st = [k0]; comp[k0] = k0
    while st:
        i, j = st.pop()
        for q in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
            if q in cells and q not in comp: comp[q] = k0; st.append(q)
from collections import Counter
def main_comp(keys):
    c = Counter(comp[k] for k in cells if min(polyd(((k[0] + .5) * G, (k[1] + .5) * G), FOOT[f]) for f in keys) < 3)
    return {k for k, n in c.items() if n >= 20}
C1, C2 = main_comp(['sm1']), main_comp(['sm2_round', 'sm2_blue', 'sm2_red'])
OWN = None
def cell_of(p): return (int(math.floor(p[0] / G)), int(math.floor(p[1] / G)))
def free(p, r, need='p'):
    c0 = cell_of(p); n = int(math.ceil(r / G)) + 1
    for i in range(c0[0] - n, c0[0] + n + 1):
        for j in range(c0[1] - n, c0[1] + n + 1):
            q = ((i + .5) * G, (j + .5) * G)
            if math.hypot(q[0] - p[0], q[1] - p[1]) > r: continue
            if (i, j) not in cells or (i, j) in taken or (need and kind[(i, j)] != need and need != 'any') or (OWN and comp[(i, j)] not in OWN): return False
    return True
def take(p, r):
    c0 = cell_of(p); n = int(math.ceil(r / G)) + 1
    for i in range(c0[0] - n, c0[0] + n + 1):
        for j in range(c0[1] - n, c0[1] + n + 1):
            if math.hypot((i + .5) * G - p[0], (j + .5) * G - p[1]) <= r: taken.add((i, j))
def edge_ang(p):                     # 最近那栋的最近边：返回沿边方向的角（atan2(dx, dz)，和游戏里 rotation.y 一样）
    best = (1e9, 0)
    for k, v in FOOT.items():
        if k in ('bridge', 'sm2_round'): continue
        for i in range(len(v)):
            d = segd(p, v[i - 1], v[i])
            if d < best[0]: best = (d, math.atan2(v[i][0] - v[i - 1][0], v[i][1] - v[i - 1][1]))
    return best[1]
def snap(p, r, need='p', R=14):
    for rr in range(0, R + 1, 1):
        for k in range(max(1, rr * 3)):
            a = k * 2 * math.pi / max(1, rr * 3); q = (p[0] + rr * math.cos(a), p[1] + rr * math.sin(a))
            if free(q, r, need): return q
    return None
items = []
def put(kind_, p, r, ang=None, **kw):
    take(p, r); it = {'k': kind_, 'x': round(p[0], 2), 'z': round(p[1], 2), 'a': round(edge_ang(p) if ang is None else ang, 3)}; it.update(kw); items.append(it); return it
L1 = lambda a, b: W(S1, a, b); L2 = lambda a, b: W(S2, *RL(a, b))
# 两期正门前留出走道（铺装照铺，不摆东西）：一期门洞 x ±8、外壳本地 z 47 起往外 18 米；二期圆楼门厅 x ±7、圆楼本地 z 45 起往外 18 米
for (P0, P1, w) in ((L1(0, 47), L1(0, 66), 10), (L2(0, 45), L2(0, 64), 9), (L2(40, -49.8), L2(54, -49.8), 7), (L2(-89, 0), L2(-103, 0), 7)):   # 12-10 加蓝楼东门、红楼西门
    n = 40
    for k in range(n + 1):
        q = (P0[0] + (P1[0] - P0[0]) * k / n, P0[1] + (P1[1] - P0[1]) * k / n); take(q, w)
# 专门的东西（先摆）：立牌、旗杆、大屏、落客区、车库入口
for nm, P0, r, kw, own in (('totem', L1(-110, 38), 2.2, {'t': 'SM城市广场', 's': 'SM CITY XIAMEN'}, 1), ('screen', L1(108, 36), 4.6, {'t': 'SM城市广场'}, 1),
                      ('dropoff', L1(-114, 10), 6.0, {}, 1), ('garage', L1(-30, -64), 6.0, {}, 1), ('garage', L2(0, -118), 6.0, {}, 2),
                      ('totem', L2(-36, 40), 2.2, {'t': 'SM新生活广场', 's': 'SM LIFESTYLE CENTER'}, 2), ('screen', L2(-40, 58), 4.6, {'t': 'SM新生活广场'}, 2),
                      ('dropoff', L2(52, -8), 6.0, {}, 2), ('fountain', L2(-38, -70), 4.5, {}, 2)):
    OWN = C1 if own == 1 else C2
    q = snap(P0, r, 'p' if nm not in ('garage',) else 'any', 24)
    if q: put(nm, q, r, **kw)
    else: print('摆不下', nm)
for t in [it for it in items if it['k'] == 'totem']:
    for d in (4, 6.5, 9):
        q = snap((t['x'] + d * math.sin(t['a']), t['z'] + d * math.cos(t['a'])), .8, 'p', 6)
        if q: put('flag', q, .8, t['a'])
OWN = None
# 停车位：一期背后（东边）那条，OSM 东南角就是露天停车场
for x in range(-95, 96, 3):
    p = L1(x, -62.5)
    if free(p, 2.6, 'p'): put('stall', p, .1, S1['face'])
# 行道树（离楼 6～8 米，间距 10 米）、路灯（离楼 11～13 米，间距 24 米）、花坛（离楼 3 米，间距 16 米）+ 长椅
def ring(d0, d1, gap, r, kind_, need='p'):
    pts = sorted([((i + .5) * G, (j + .5) * G) for (i, j), dF in cells.items() if d0 <= dF <= d1 and (i, j) not in taken], key=lambda q: (round(q[0] / 40), q[1]))
    got = []
    for q in pts:
        if all(math.hypot(q[0] - g[0], q[1] - g[1]) >= gap for g in got) and free(q, r, need): got.append(q); put(kind_, q, r)
ring(2.4, 3.6, 16, 1.4, 'planter')
for it in [i for i in items if i['k'] == 'planter']:
    q = (it['x'] + 2.6 * math.sin(it['a']), it['z'] + 2.6 * math.cos(it['a']))
    if free(q, .9, 'p'): put('bench', q, .9, it['a'])
ring(6, 8, 10, 1.6, 'tree', 'any')
ring(11, 13, 24, .8, 'lamp', 'any')
out = {'note': '生图建模 12-10：SM 两期周边（tools/v2/sm_site_gen.py 生成）。foot：占地多边形（世界坐标，城市树、路灯、街具在里面不画）；pave：铺装格子 [i, j]（2 米一格）；items：摆件',
       'G': G, 'foot': {k: [[round(x, 2), round(z, 2)] for x, z in v] for k, v in FOOT.items()}, 'pave': sorted([[k[0], k[1], 1 if kind[k] == 'g' else 0] for k in cells]), 'items': items, 'check': rep}
if __name__ == '__main__':
    print('车道检查（离车道边最近距离，米；负数 = 相交）：', rep)
    from collections import Counter
    print('铺装格子', len(cells), '其中绿化', sum(1 for v in kind.values() if v == 'g'), '摆件', dict(Counter(i['k'] for i in items)))
    worst = min(lane_clear((i['x'], i['z'])) for i in items); print('摆件离车道边最近', round(worst, 2))
    if '--png' in sys.argv:
        from PIL import Image, ImageDraw
        sc = 2.0; im = Image.new('RGB', (int((BX[1] - BX[0]) * sc), int((BX[3] - BX[2]) * sc)), 'white'); d = ImageDraw.Draw(im)
        T = lambda q: ((q[0] - BX[0]) * sc, (q[1] - BX[2]) * sc)
        for (i, j) in cells: d.rectangle([T((i * G, j * G)), T(((i + 1) * G, (j + 1) * G))], fill=(150, 200, 140) if kind[(i, j)] == 'g' else (200, 190, 160))
        C = {'tree': (20, 120, 40), 'lamp': (240, 180, 0), 'planter': (200, 60, 160), 'bench': (120, 70, 20), 'totem': (0, 60, 220), 'flag': (0, 160, 220), 'screen': (0, 0, 0), 'dropoff': (255, 200, 0), 'garage': (90, 90, 90), 'fountain': (0, 200, 255), 'stall': (255, 255, 255)}
        for it in items: x, z = T((it['x'], it['z'])); rr = 5 if it['k'] in ('screen', 'dropoff', 'garage', 'fountain', 'totem') else 2; d.ellipse([x - rr, z - rr, x + rr, z + rr], fill=C[it['k']])
        for b in bld: d.polygon([T(q) for q in b], outline=(120, 120, 120))
        for l in lanes: d.line([T(q) for q in l['p']], fill=(60, 60, 60), width=max(1, int(l.get('v', 7) * sc)))
        for v in FOOT.values(): d.polygon([T(q) for q in v], outline=(220, 30, 30))
        im.save(sys.argv[sys.argv.index('--png') + 1])
    json.dump(out, open(os.path.join(ROOT, 'v2/data/sm_site.json'), 'w', encoding='utf-8'), ensure_ascii=False)
