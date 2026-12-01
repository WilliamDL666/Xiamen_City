# 检查：湖面（city.js 按 v2/data/c/*.json 的 water 画）是不是浮在岸边地面上（地编 水边返修，2026-11-30）
# 每个湖沿岸线每隔一段取点，往湖外 3 米看地面高：湖面比这点地面还高 5 厘米以上 = 水像一块板浮在地上
# 只看城区（湖面 < 10 米）：山里的水库按山形走，不算
import json, glob, os
import numpy as np
from shapely.geometry import Polygon, Point
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'v2', 'data')
W = json.load(open(os.path.join(R, 'world.json'), encoding='utf8')); G = W['grid']
GH = np.fromfile(os.path.join(R, G['bin']), dtype=np.int16).reshape(G['nz'], G['nx']) / 10
def gr(x, z):
    i = (x - G['x0']) / G['cell']; j = (z - G['z0']) / G['cell']; i0 = int(max(0, min(G['nx'] - 2, np.floor(i)))); j0 = int(max(0, min(G['nz'] - 2, np.floor(j)))); a = min(1, max(0, i - i0)); b = min(1, max(0, j - j0))
    return GH[j0, i0] * (1 - a) * (1 - b) + GH[j0, i0 + 1] * a * (1 - b) + GH[j0 + 1, i0] * (1 - a) * b + GH[j0 + 1, i0 + 1] * a * b
n = bad = lakes = badl = 0; ex = []
for f in glob.glob(os.path.join(R, 'c', '*.json')):
    for lvl, r in json.load(open(f, encoding='utf8')).get('water', []):
        if lvl >= 10: continue
        lakes += 1; poly = Polygon(r[0]); b0 = bad
        ring = poly.exterior; L = ring.length; m = max(4, int(L / 8))
        for k in range(m):
            p = ring.interpolate(k / m, normalized=True); q = ring.interpolate((k + .01) / m, normalized=True)
            dx, dz = q.x - p.x, q.y - p.y; l = (dx * dx + dz * dz) ** .5 or 1; nx, nz = -dz / l, dx / l
            o = Point(p.x + nx * 3, p.y + nz * 3)
            if poly.contains(o): o = Point(p.x - nx * 3, p.y - nz * 3)
            n += 1
            if lvl > gr(o.x, o.y) + .05: bad += 1; ex.append((round(p.x), round(p.y), round(lvl - gr(o.x, o.y), 2)))
        if bad > b0: badl += 1
print(f'城区湖 {lakes} 个、岸边取点 {n} 个：湖面高出岸外地面的点 {bad} 个（{badl} 个湖）', ex[:6])
