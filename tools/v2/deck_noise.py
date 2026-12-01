# 高架声屏障位置（地编）：桥面哪一侧、哪一段挨着住宅楼，就在那一侧护栏上加半透明声屏障
# 依据：厦门城市高架（仙岳路、成功大道、BRT 高架）穿过小区的路段，临小区一侧装「混凝土防撞墙 + 钢立柱 + 浅蓝透明隔声板」；
#       临海、临公园、临商务楼的路段不装
# 规则：车行桥面（car；演武大桥不装），离地 > 4 米；该侧桥边外 8~70 米内有住宅楼（建筑风格 res）→ 这一小段装；
#       相邻装的段间隔 < 60 米的连起来，连起来后短于 50 米的去掉
# 输入：v2/data/world.json（桥面）、v2/data/c/*.json（楼块）；输出：v2/data/deck_noise.json {桥面编号: [[起点弧长, 终点弧长, 侧], ...]}；侧 1 = 法线 (-dz, dx) 那边（沿桥面前进方向的右手边），-1 = 另一边，和 landmarks.js 桥面 aL / aR 同一套
import json, math, os, glob
from shapely.geometry import Polygon, Point
from shapely.strtree import STRtree
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'v2', 'data')
W = json.load(open(os.path.join(R, 'world.json'), encoding='utf8'))
RES = W['styles'].index('res')
polys = []
for f in glob.glob(os.path.join(R, 'c', '*.json')):
    for b in json.load(open(f, encoding='utf8')).get('b', []):
        if b.get('s') == RES and b.get('h', 0) >= 12 and len(b['p']) >= 3:
            try: polys.append(Polygon(b['p']))
            except Exception: pass
T = STRtree(polys)
print('住宅楼', len(polys))
out = {}
for i, d in enumerate(W['decks']):
    if d['k'] != 'car': continue                 # 演武大桥（main）是临海观景桥，实景没有声屏障
    p = d['p']; hw = d['w'] / 2; ivs = {1: [], -1: []}; s0 = 0
    for k in range(len(p) - 1):
        (x0, z0, y0), (x1, z1, y1) = p[k][:3], p[k + 1][:3]
        L = math.hypot(x1 - x0, z1 - z0)
        if L < .01: continue
        nx, nz = -(z1 - z0) / L, (x1 - x0) / L
        m = max(1, math.ceil(L / 10))
        for j in range(m):
            t = (j + .5) / m; x = x0 + (x1 - x0) * t; z = z0 + (z1 - z0) * t; y = y0 + (y1 - y0) * t
            if y - 2.0 < 4: continue
            for sg in (1, -1):
                c = Point(x + nx * sg * (hw + 39), z + nz * sg * (hw + 39))     # 这一侧桥边外 8~70 米的范围
                near = [polys[q] for q in T.query(c.buffer(31))]
                if any(q.distance(c) < 31 for q in near):
                    ivs[sg].append([s0 + L * j / m, s0 + L * (j + 1) / m])
        s0 += L
    res = []
    for sg, iv in ivs.items():
        mg = []
        for a, b in iv:
            if mg and a - mg[-1][1] < 60: mg[-1][1] = b
            else: mg.append([a, b])
        res += [[round(a, 1), round(b, 1), sg] for a, b in mg if b - a >= 50]
    if res: out[i] = res
json.dump(out, open(os.path.join(R, 'deck_noise.json'), 'w', encoding='utf8'), separators=(',', ':'))
tot = sum(b - a for v in out.values() for a, b, _ in v)
print('有声屏障的桥面', len(out), '总长 %.1f 公里' % (tot / 1000))
