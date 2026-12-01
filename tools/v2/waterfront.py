# 水边数据（地编 水边返修，2026-11-30）：城区湖的完整轮廓 → v2/data/shore.json，给 main.js 的 ground() 修岸边地面用
# 背景：地形压平到 2 米以后，建图时把湖底压低到 0.7 米，10 米网格一插值，湖外几米的岸也跟着陷下去；1.7 米的湖面就浮在陷下去的岸上，像一块冰板
# 这里把各分块里被切开的湖面按水位合并回完整的湖，水位统一降到 1.4 米（比 2 米的岸低 0.6 米；原水位 ≥ 3 米的山里水库不动、不写进来）
# main.js：湖外 12 米内的地 ≥ 2 米、湖里的地 ≤ 水位 − 0.8 米；city.js 画湖面时同样按 min(水位, 1.4)
import json, glob, os
from collections import defaultdict
from shapely.geometry import Polygon, MultiPolygon
from shapely.ops import unary_union
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'v2', 'data')
by = defaultdict(list)
for f in glob.glob(os.path.join(R, 'c', '*.json')):
    for lvl, r in json.load(open(f, encoding='utf8')).get('water', []):
        if lvl >= 3: continue
        try: by[round(lvl, 2)].append(Polygon(r[0], r[1:]).buffer(.05))
        except Exception: pass
lakes = []
for lvl, ps in by.items():
    u = unary_union(ps).buffer(-.05)
    for p in (u.geoms if isinstance(u, MultiPolygon) else [u]):
        if p.is_empty or p.area < 20: continue
        p = p.simplify(.4)
        rings = [[[round(x, 1), round(z, 1)] for x, z in list(p.exterior.coords)[:-1]]] + [[[round(x, 1), round(z, 1)] for x, z in list(h.coords)[:-1]] for h in p.interiors if Polygon(h).area > 20]
        lakes.append([round(min(lvl, 1.4), 2), rings])
json.dump({'note': '城区湖（原水位 < 3 米）的完整轮廓，[水位, [外圈, 岛...]]；tools/v2/waterfront.py 生成', 'base': 2.0, 'lakes': lakes}, open(os.path.join(R, 'shore.json'), 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
print('城区湖', len(lakes), '个；顶点', sum(len(r) for _, rs in lakes for r in rs), '；文件', os.path.getsize(os.path.join(R, 'shore.json')) // 1024, 'KB')
