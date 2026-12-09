# 海堤内侧石板步道（landmarks.js「沿岸步道板」，5 米宽）让路：算出每 4 米一段最多能铺多宽才不压到车行道
# 地编 2026-12-10 路面返修（用户截图：鹭江道海边路面上有褐色方块 = 步道板伸进了车道）
# 用法：python tools/v2/prom_width.py   → v2/data/prom_w.json：{"线号_段号_小段号": 石板宽度}，只记不到 5 米的；外侧剩下的铺沥青
#   切分和 landmarks.js 一样：W.coast 每条线每段按 ceil(L / 4) 等分；陆地在 (dz, −dx) 一侧；离车行道留 0.3 米
import json, glob, math, os
from shapely.geometry import Polygon
from shapely.strtree import STRtree
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
D = os.path.join(ROOT, 'v2', 'data')
J = lambda p: json.load(open(p, encoding='utf-8'))
W = J(os.path.join(D, 'world.json'))
car = []
for f in glob.glob(os.path.join(D, 'c', '*.json')):
    for rg in J(f)['car']:
        g = Polygon(rg[0], rg[1:])
        car.append((g if g.is_valid else g.buffer(0)).buffer(.3))
tree = STRtree(car)
out, area = {}, 0.0
for li, line in enumerate(W['coast']):
    for k in range(len(line) - 1):
        (ax, az), (bx, bz) = line[k][:2], line[k + 1][:2]
        L = math.hypot(bx - ax, bz - az)
        n = max(1, math.ceil(L / 4))
        if L < 1e-6:
            continue
        nx, nz = (bz - az) / L, -(bx - ax) / L
        for s in range(n):
            x0, z0 = ax + (bx - ax) * s / n, az + (bz - az) * s / n
            x1, z1 = ax + (bx - ax) * (s + 1) / n, az + (bz - az) * (s + 1) / n
            q = lambda w: Polygon([(x0, z0), (x1, z1), (x1 + nx * w, z1 + nz * w), (x0 + nx * w, z0 + nz * w)])
            near = [car[i] for i in tree.query(q(5))]
            hit = lambda w: any(c.intersection(q(w)).area > .02 for c in near)
            if not near or not hit(5):
                continue
            w = 5.0
            while w > 0 and hit(w):
                w = round(w - .25, 2)
            w = w if w >= 1 else 0   # 不到 1 米的石板不铺；让出来的部分 landmarks.js 铺沥青（板子总宽还是 5 米，盖住海堤边陷下去、露出海水的那一窄条）
            out[f'{li}_{k}_{s}'] = w
            area += (5 - w) * L / n
json.dump(out, open(os.path.join(D, 'prom_w.json'), 'w', encoding='utf-8'), separators=(',', ':'))
print(f'步道板收窄 {len(out)} 小段（其中整段铺沥青的 {sum(1 for v in out.values() if v == 0)}），改铺沥青 {area:.0f} 平方米')
