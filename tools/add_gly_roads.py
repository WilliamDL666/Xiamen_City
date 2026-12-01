"""把鼓浪屿岛上的真实小路（OSM）按和楼一样的平移量搬进 assets/xiamen.json 的 glyroads 字段。

鼓浪屿的楼在 build_compact.py 里是“真实占地整体平移”过来的，这里用同一个平移量，
小路和楼的相对位置就和真实一致（龙头路两边的店、晃岩路通日光岩……）。
用法：python tools/add_gly_roads.py      （在 build_compact.py 之后跑）
"""
import json, os
from shapely.geometry import Polygon, Point, LineString

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, '..', 'assets', 'xiamen_osm.json')
OUT = os.path.join(ROOT, '..', 'assets', 'xiamen.json')
osm = json.load(open(SRC, encoding='utf8'))
out = json.load(open(OUT, encoding='utf8'))

glyx, glyz = osm['gly']
isl = None
for l in osm['land']:
    p = Polygon(l['o'])
    if p.contains(Point(glyx, glyz)) and p.area < 4e6:
        isl = p
ex = isl.bounds[2]
DX, DZ = (-235 - 280) - ex, -430 - glyz            # 和 build_compact.py 里一样
roads = []
for r in osm['roads']:
    line = LineString([(p[0], p[1]) for p in r['p']])
    if not isl.buffer(5).contains(line.interpolate(.5, normalized=True)):
        continue
    roads.append({'n': r.get('n') or '', 't': r['t'], 'w': r['w'], 'p': [[round(x + DX, 1), round(z + DZ, 1)] for x, z, *_ in r['p']]})
out['glyroads'] = roads
json.dump(out, open(OUT, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print('平移', round(DX, 1), round(DZ, 1), '岛上小路', len(roads), '条，其中龙头路', sum(1 for r in roads if r['n'] == '龙头路'), '段')
