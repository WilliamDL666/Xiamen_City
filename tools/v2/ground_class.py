# 全图灰地面分类（地编 2026-12-18，任务书 docs/任务书_1218_全图灰地面.md 第一节）
# 露底色的地分成「草」和「铺装」两类：存草的多边形，没存的就是铺装。楼脚一圈、楼和人行道之间的窄缝是铺装，其余铺草，草一直铺到路缘脚下。
# 存成 v2/data/g/块.json，每块 4×4 个地块（和游戏里的远处合块一样大），游戏加载地块时读。
# 用法：python tools/v2/ground_class.py x0 z0 x1 z1 [x0 z0 x1 z1 …]   只算碰到这些框的地块；可以反复跑，已有的保留
import json, os, random, sys
from shapely.geometry import Polygon, box, MultiPolygon
from shapely.ops import unary_union
from shapely.validation import make_valid
from shapely import set_precision
CH, BLK, M, OUT = 256, 4, 44, 'v2/data/g'
def rings(p): return p if isinstance(p[0][0], (list, tuple)) else [p]
def poly(p):
    r = [[(q[0], q[1]) for q in k] for k in rings(p) if len(k) > 2]
    if not r: return None
    g = Polygon(r[0], r[1:]); return g if g.is_valid else make_valid(g).buffer(0)
_c = {}
def tile(i, j):
    if (i, j) not in _c:
        f = f'v2/data/c/{i}_{j}.json'
        if not os.path.exists(f): _c[i, j] = None; return None
        d = json.load(open(f, encoding='utf-8')); g = lambda l: [q for q in (poly(p) for p in l) if q is not None and not q.is_empty]
        _c[i, j] = dict(b=g([b['p'] if isinstance(b, dict) else b[0] for b in d['b']]), side=g(d['side']), car=g(d['car']), foot=g(d['foot']), sand=g(d['green'].get('sand', [])), green=g([p for v in d['green'].values() for p in v]), t=[t[:2] for t in d['t']], water=g([w[1] for w in d['water']]))
    return _c[i, j]
# 分区（ground_zones.py）：x 港口厂区工地军事铁路鼓浪屿不铺，c 城中村和老城铺浅色水泥地；这两类里都不出草、不补树（着色器按 g_zones.json 自己画）
_Z = json.load(open('v2/data/g_zones.json')) if os.path.exists('v2/data/g_zones.json') else {'x': [], 'c': []}
_zr = lambda r: [(r[k], r[k + 1]) for k in range(0, len(r), 2)]
ZONE = unary_union([Polygon(_zr(p[0]), [_zr(h) for h in p[1:]]).buffer(0) for p in _Z['x'] + _Z['c']] or [Polygon()])
def near(i, j, k, bx): return unary_union([q for a in (-1, 0, 1) for b in (-1, 0, 1) for q in ((tile(i + a, j + b) or {}).get(k) or []) if q.intersects(bx)] or [Polygon()])
def grass(i, j):
    try: return _grass(i, j)
    except Exception as e:   # 个别地块多边形自相交，GEOS 报错：把这块的输入全修一遍再算
        for k in [(i + a, j + b) for a in (-1, 0, 1) for b in (-1, 0, 1)]:
            t = tile(*k)
            if t: _c[k] = {n: v if n == 't' else [set_precision(make_valid(q).buffer(0), .05) for q in v] for n, v in t.items()}
        try: return _grass(i, j)
        except Exception as e2: print('地块', i, j, '算不了，整块按铺装：', str(e2)[:60]); return []
def _grass(i, j):
    bx = box(i * CH, j * CH, (i + 1) * CH, (j + 1) * CH); big = bx.buffer(M, join_style=2); b, side, car = (near(i, j, k, big) for k in ('b', 'side', 'car')); J = dict(join_style=2, mitre_limit=2)
    foot = b.buffer(2.6, **J)                                                       # 楼脚散水和宅前路
    shut = unary_union([b, side]).buffer(4.5, **J).buffer(-4.5, **J)                # 楼与楼、楼与人行道之间 9 米以内的窄缝
    pave = unary_union([foot, shut.intersection(b.buffer(9.2))])
    g = big.difference(pave).difference(near(i, j, 'sand', big).buffer(1))
    g = g.buffer(-1.5, **J).buffer(1.5, **J)                                        # 不到 3 米宽的草条不留
    g = g.difference(walks(i, j, bx, g, side, car))
    g = g.difference(ZONE.intersection(big))
    hard = unary_union([car, side]); parts = [p for p in (g.geoms if isinstance(g, MultiPolygon) else [g]) if p.difference(hard).area > 45]
    g = unary_union(parts).buffer(-.8).buffer(1.6).buffer(-.8).intersection(bx).simplify(.12)   # 草块的角修圆一点
    return [p for p in (g.geoms if hasattr(g, 'geoms') else [g]) if p.geom_type == 'Polygon' and p.area > 1]
# 院子小路：每栋楼从离人行道 / 马路最近的那面墙拉一条 1.6 米宽的铺装路过去（草里要穿 3 米以上才铺；15 米内已有一条就不重复）
def walks(i, j, bx, g, side, car):
    from shapely.geometry import LineString
    from shapely.ops import nearest_points
    hard = unary_union([side, car]); out = []
    if hard.is_empty or g.is_empty: return Polygon()
    for b in [q for a in (-1, 0, 1) for c in (-1, 0, 1) for q in ((tile(i + a, j + c) or {}).get('b') or [])]:
        if b.area < 120 or not b.intersects(bx.buffer(20)) or b.distance(g) > 3: continue
        p, q = nearest_points(b, hard); L = LineString([p, q])
        if not 4 < L.length < 45 or L.intersection(g).length < 3 or any(L.distance(o) < 15 for o in out): continue
        out.append(L)
    return unary_union([L.buffer(.8, cap_style=2) for L in out] or [Polygon()])
# 楼间草地里补树：离楼 5 米、离路 2.5 米、树与树 9 米以上；本来就是公园绿地的不补
def trees(i, j, g):
    bx = box(i * CH, j * CH, (i + 1) * CH, (j + 1) * CH); b = near(i, j, 'b', bx.buffer(60)); lawn = unary_union(g or [Polygon()]).difference(near(i, j, 'green', bx).buffer(3)).difference(near(i, j, 'foot', bx).buffer(2))
    ok = lawn.difference(b.buffer(5)).difference(unary_union([near(i, j, 'car', bx), near(i, j, 'side', bx)]).buffer(2.5)).intersection(b.buffer(38)).intersection(bx.buffer(-1)); R = random.Random(i * 977 + j); old = [tuple(t) for t in tile(i, j)['t']]; out = []
    if ok.is_empty: return out
    from shapely.prepared import prep
    from shapely.geometry import Point
    P = prep(ok); x0, z0 = i * CH, j * CH
    for a in range(0, 26):
        for c in range(0, 26):
            x, z = x0 + (a + R.random()) * CH / 26, z0 + (c + R.random()) * CH / 26; kind, s, go = R.choice((2, 2, 1)), .72 + R.random() * .34, R.random() < .72
            if go and P.contains(Point(x, z)) and all((x - q[0]) ** 2 + (z - q[1]) ** 2 > 81 for q in old): old.append((x, z)); out += [round((x - x0) * 10), round((z - z0) * 10), kind, round(s * 100)]
    return out
def main(a):
    os.makedirs(OUT, exist_ok=True); boxes = [box(*a[k:k + 4]) for k in range(0, len(a), 4)]; todo = {}
    for f in os.listdir('v2/data/c'):
        i, j = map(int, f[:-5].split('_'))
        if any(b.intersects(box(i * CH + 1, j * CH + 1, (i + 1) * CH - 1, (j + 1) * CH - 1)) for b in boxes): todo.setdefault((i // BLK, j // BLK), []).append((i, j))
    n = 0
    for (bi, bj), l in sorted(todo.items()):
        f = f'{OUT}/{bi}_{bj}.json'; o = json.load(open(f)) if os.path.exists(f) else {}
        for i, j in l:   # 坐标都是相对地块左上角的分米整数，首尾相接排成一串
            g = grass(i, j); o[f'{i}_{j}'] = dict(g=[[[v for x, z in r.coords[:-1] for v in (round((x - i * CH) * 10), round((z - j * CH) * 10))] for r in (p.exterior, *p.interiors)] for p in g], t=trees(i, j, g)); n += 1
        json.dump(o, open(f, 'w'), separators=(',', ':'))
    json.dump(sorted(f[:-5] for f in os.listdir(OUT) if f != 'index.json'), open(f'{OUT}/index.json', 'w'))
    print('算了', n, '个地块，', len(todo), '个文件，共', sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT)) // 1024, 'KB')
main(list(map(float, sys.argv[1:])))
