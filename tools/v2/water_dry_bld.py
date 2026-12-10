# 楼脚不进水（地编 12-10，总策划同意）：块里的水面（c/*.json 的 water）扣掉楼占地外扩 1.5 米
# 背景：楼是 3D-GloBFP、水面是 OSM，两边轮廓对不齐，北边小区水池压进 6 栋楼；waterfront.py 生成 shore.json 后地面一压，楼角就站进水里
# build_world.py 建图时已经做同样的事（DRY_BLD）；这个脚本给现成的块用，跑几遍结果一样。跑完要重跑 waterfront.py
# 用法：python tools/v2/water_dry_bld.py [数据目录，默认 v2/data]
import json, glob, os, sys
from shapely.geometry import Polygon
from shapely.ops import unary_union
DRY_BLD = 1.5
R = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'v2', 'data')
C = {}
for f in glob.glob(os.path.join(R, 'c', '*.json')):
    i, j = map(int, os.path.basename(f)[:-5].split('_'))
    C[(i, j)] = f
def bpoly(b):
    try: return Polygon(b['p'], [h for h in b.get('hl', []) if len(h) >= 3]).buffer(0)
    except Exception:
        try: return Polygon(b['p']).buffer(0)
        except Exception: return Polygon()
def rings(geom, tol=.5):
    out = []
    for g in (geom.geoms if hasattr(geom, 'geoms') else [geom]):
        if isinstance(g, Polygon) and g.area > 1:
            g = g.simplify(tol)
            if g.is_empty or not isinstance(g, Polygon): continue
            out.append([[[round(x, 2), round(z, 2)] for x, z in list(g.exterior.coords)[:-1]]] + [[[round(x, 2), round(z, 2)] for x, z in list(h.coords)[:-1]] for h in g.interiors])
        elif hasattr(g, 'geoms'): out += rings(g, tol)
    return out
BL = {}
def blds(k):
    if k not in BL: BL[k] = [bpoly(b) for b in json.load(open(C[k], encoding='utf-8')).get('b', [])] if k in C else []
    return BL[k]
nf = nb = 0; da = 0.0
for (i, j), f in sorted(C.items()):
    raw = open(f, encoding='utf-8').read(); d = json.loads(raw)
    if not d.get('water'): continue
    ws = []
    for lv, r in d['water']:
        try: ws.append((lv, Polygon(r[0], r[1:]).buffer(0)))
        except Exception: ws.append((lv, None))
    near = [p for di in (-1, 0, 1) for dj in (-1, 0, 1) for p in blds((i + di, j + dj)) if not p.is_empty and any(w is not None and p.distance(w) < DRY_BLD for _, w in ws)]
    if not near: continue
    cut = unary_union([p.buffer(DRY_BLD) for p in near])
    out = []
    for (lv, w), (_, r) in zip(ws, d['water']):
        if w is None or not w.intersects(cut): out.append([lv, r]); continue
        nw = w.difference(cut).buffer(0); da += w.area - nw.area
        out += [[lv, rg] for rg in rings(nw)]
    if out != d['water']:
        d['water'] = out; nf += 1; nb += len(near)
        json.dump(d, open(f, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(f'改了 {nf} 个块，挨着水的楼 {nb} 栋，水面扣掉 {da:.0f} 平方米')
