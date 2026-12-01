# 地铁地面出入口周边（地编，2026-12-01）：口前铺装小广场 + 接到最近人行道 / 路的步道 + 把盖住口子的中央绿化带挖开
# 输入：v2/entrances.js（地铁口的门口位置 door、楼梯往下的方向 yaw）、v2/data/c/*.json（城市块：车道 car、人行道 side、步道 foot）、v2/data/street.json（中央绿化带 med）
# 输出：v2/data/metro_pads.json
#   pads：每个口一块铺装（出入口局部坐标 u 沿楼梯往下、v 横向：u −7 ~ 10、v ±5.5 的长方形，减掉车道）
#   paths：广场没挨着人行道 / 步道时，从广场边到最近的人行道、步道（没有就到路边）铺一条 3 米宽的步道（减掉车道）
#   medCut：street.json med 的序号 → 挖掉「雨棚 + 广场 + 步道」以后剩下的几块（street.js 读了替换）
#   moved：雨棚压在车道上的口，挪到最近不压车道的地方（metro.py 的 MANUAL 读它）
#   check：每个口的检查结果（压不压车道、在不在绿化带上、广场挨不挨人行道、步道多长）
# 用法：python tools/v2/metro_pads.py
import json, math, os, re
from shapely.geometry import Polygon, MultiPolygon, LineString, Point, box
from shapely.ops import unary_union, nearest_points
from shapely import affinity

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
V2 = os.path.join(ROOT, 'v2')
src = open(os.path.join(V2, 'entrances.js'), encoding='utf-8').read()
ENTS = []
for m in re.finditer(r"\{id: '(metro_[^']+)', name: '([^']+)'.*?door: \[([-\d.]+), ([-\d.]+)\].*?yaw: ([-\d.]+)", src):
    ENTS.append({'id': m.group(1), 'name': m.group(2), 'x': float(m.group(3)), 'z': float(m.group(4)), 'yaw': float(m.group(5))})
ST = json.load(open(os.path.join(V2, 'data', 'street.json'), encoding='utf-8'))
MED = ST.get('med', [])
CH = 256

def chunkData(x, z, r=120):
    out = []
    for i in range(math.floor((x - r) / CH), math.floor((x + r) / CH) + 1):
        for j in range(math.floor((z - r) / CH), math.floor((z + r) / CH) + 1):
            p = os.path.join(V2, 'data', 'c', f'{i}_{j}.json')
            if os.path.exists(p): out.append(json.load(open(p, encoding='utf-8')))
    return out
def polys(rings_list):
    out = []
    for r in rings_list:
        try:
            pg = Polygon(r[0], r[1:]).buffer(0)
            if not pg.is_empty: out.append(pg)
        except Exception: pass
    return out
# 楼梯口的真实位置、朝向：照 metro.js（data/metro.json 的门口 + 「通道接站厅近的那一头 / 换乘厅」算出来的往下方向），不用 entrances.js 的 yaw
#   （2026-12-01 生图建模查「地铁口进不去」时发现：用 entrances.js 挖楼梯洞会漏，莲花路口 1B 等 4 块地台伸进楼梯口，当时手改了 metro_pads.json；这里同步成同一个算法）
MJ = json.load(open(os.path.join(V2, 'data', 'metro.json'), encoding='utf-8'))
CU = 32
def stairE(E):
    sid, ref = E['id'][len('metro_'):].rsplit('_', 1)
    S = next((s for s in MJ['stations'] if s['id'] == sid), None)
    e = next((x for x in (S or {}).get('ents', []) if str(x.get('ref')) == ref), None)
    if not e: return E
    sa, ca = math.sin(S['yaw']), math.cos(S['yaw']); dx, dz = e['x'] - S['x'], e['z'] - S['z']; eu, ev = dx * sa + dz * ca, dx * ca - dz * sa
    tu, tv = math.copysign(CU - .2, eu or 1), max(-7, min(7, ev)); bd = math.hypot(tu - eu, tv - ev)
    cl = lambda x, a, b: max(a, min(b, x))
    for h in S.get('halls', []):
        if h.get('walkway'): continue
        for hu, hv in [[h['u0'] + .2, cl(ev, h['v0'] + 2.5, h['v1'] - 2.5)], [h['u1'] - .2, cl(ev, h['v0'] + 2.5, h['v1'] - 2.5)], [cl(eu, h['u0'] + 2.5, h['u1'] - 2.5), h['v0'] + .2], [cl(eu, h['u0'] + 2.5, h['u1'] - 2.5), h['v1'] - .2]]:
            d = math.hypot(hu - eu, hv - ev)
            if d < bd: bd, tu, tv = d, hu, hv
    du, dv = tu - eu, tv - ev; L = math.hypot(du, dv) or 1; du /= L; dv /= L
    return dict(E, x=e['x'], z=e['z'], yaw=math.atan2(du * sa + dv * ca, du * ca - dv * sa))
def frame(E):   # 局部 (u, v) → 世界：u 沿楼梯往下（yaw 方向），v 横向
    s, c = math.sin(E['yaw']), math.cos(E['yaw'])
    return lambda u, v: (E['x'] + u * s + v * c, E['z'] + u * c - v * s)
def rect(E, u0, u1, v0, v1):
    P = frame(E); return Polygon([P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)])
def rings(g):
    if g.is_empty: return []
    gs = list(g.geoms) if hasattr(g, 'geoms') else [g]
    out = []
    for p in gs:
        if p.geom_type != 'Polygon' or p.area < .5: continue
        out.append([[[round(x, 2), round(z, 2)] for x, z in p.exterior.coords[:-1]]] + [[[round(x, 2), round(z, 2)] for x, z in h.coords[:-1]] for h in p.interiors])
    return out

medPolys = []
for k, m in enumerate(MED):
    try:
        pg = Polygon(m['o']).buffer(0)
        medPolys.append(pg)
    except Exception: medPolys.append(Polygon())

OUT = {'pads': [], 'paths': [], 'medCut': {}, 'moved': {}, 'check': []}
cutAll = []
for E in ENTS:
    D = chunkData(E['x'], E['z'])
    car = unary_union([p for d in D for p in polys(d.get('car', []))]) if D else Polygon()
    walk = unary_union([p for d in D for p in polys(d.get('side', [])) + polys(d.get('foot', []))]) if D else Polygon()
    bld = unary_union([Polygon(b['p']).buffer(0) for d in D for b in d.get('b', []) if len(b['p']) >= 3 and Polygon(b['p']).buffer(0).distance(Point(E['x'], E['z'])) < 60]) if D else Polygon()   # 楼的占地（雨棚、楼梯不能压进楼里）
    car = unary_union([car, bld]) if not bld.is_empty else car   # 下面「车道」一律当「不能压的地方」：车道 + 楼
    near_med = [k for k, pg in enumerate(medPolys) if not pg.is_empty and pg.distance(Point(E['x'], E['z'])) < 40]
    med = unary_union([medPolys[k] for k in near_med]) if near_med else Polygon()
    K = rect(E, -1, 9, -3.4, 3.4)   # 雨棚 + 楼梯口的占地
    onCar = K.intersection(car).area
    moved = None
    if onCar > 1.0:   # 雨棚压在车道上：往四周找最近一个不压车道、落在人行道 / 步道 / 绿地上的位置（朝向不变）
        best = None
        for r in range(1, 41):
            for a in range(0, 360, 10):
                dx, dz = r * math.cos(math.radians(a)), r * math.sin(math.radians(a))
                E2 = dict(E, x=E['x'] + dx, z=E['z'] + dz); K2 = rect(E2, -1, 9, -3.4, 3.4)
                if K2.intersection(car).area < .05 and (K2.intersection(walk).area > 5 or K2.intersection(med).area > 5):
                    best = (r, E2); break
            if best: break
        if best:
            moved = [round(best[1]['x'], 1), round(best[1]['z'], 1)]; OUT['moved'][E['id']] = moved
            E = dict(E, x=moved[0], z=moved[1]); K = rect(E, -1, 9, -3.4, 3.4)
    pad = rect(E, -7, 10, -5.5, 5.5).difference(car.buffer(.3))
    STAIR = rect(stairE(E), -.05, 14.6, -2.45, 2.45)   # 用 metro.js 实际的门口、朝向   # 楼梯口（往下 14 米、4.4 米宽，地面挖了洞）：铺装别盖住
    # 广场只要和雨棚连着的那一块（被车道切开的碎块不要）
    if pad.geom_type == 'MultiPolygon': pad = max(pad.geoms, key=lambda g: g.intersection(K).area)
    path = Polygon()
    walkOut = walk.difference(med.buffer(.5)) if not med.is_empty else walk   # 绿化带里面的小路不算：要接到绿化带外面的人行道
    touch = pad.buffer(.6).intersects(walkOut)
    if not touch:
        tgt = walkOut if not walkOut.is_empty and walkOut.distance(pad) < 60 else car.buffer(.3)
        if not tgt.is_empty:
            a, b = nearest_points(pad, tgt)
            L = a.distance(b)
            if L > .3:
                path = LineString([a, b]).buffer(1.5, cap_style=2).difference(car.buffer(.3)).difference(pad)
    cut = unary_union([K.buffer(1.0), pad, path]) if not path.is_empty else unary_union([K.buffer(1.0), pad])
    cutAll.append(cut)
    OUT['pads'].append({'id': E['id'], 'rings': rings(pad.difference(STAIR)), 'x': E['x'], 'z': E['z']})
    if not path.is_empty: OUT['paths'].append({'id': E['id'], 'rings': rings(path.difference(STAIR))})
    OUT['check'].append({'id': E['id'], 'name': E['name'], 'onCar_m2': round(onCar, 1), 'moved': moved, 'onMedian_m2': round(K.intersection(med).area, 1),
                         'padTouchesWalk': bool(touch), 'path_m': round(path.area / 3, 1) if not path.is_empty else 0, 'pad_m2': round(pad.area, 1)})

# 挖的地方整个落在绿化带中间时，剩下的是一块带洞的多边形；street.js 的绿篱只认外圈——顺着洞的中心横切一刀，切成几块不带洞的
from shapely.ops import split
def unhole(pieces):
    done, todo = [], [q for q in pieces if q.geom_type == 'Polygon']
    while todo:
        q = todo.pop()
        if not q.interiors: done.append(q); continue
        hc = Polygon(q.interiors[0]).centroid; x0, z0, x1, z1 = q.bounds; mr = q.minimum_rotated_rectangle.exterior.coords
        ax, az = mr[1][0] - mr[0][0], mr[1][1] - mr[0][1]; bx, bz = mr[2][0] - mr[1][0], mr[2][1] - mr[1][1]
        if math.hypot(ax, az) < math.hypot(bx, bz): ax, az = bx, bz
        L = math.hypot(ax, az) or 1; nx, nz = -az / L, ax / L; D = (x1 - x0) + (z1 - z0)
        parts = split(q, LineString([(hc.x - nx * D, hc.y - nz * D), (hc.x + nx * D, hc.y + nz * D)]))
        if len(parts.geoms) > 1: todo += [g for g in parts.geoms if g.geom_type == 'Polygon']
        else: done.append(Polygon(q.exterior))
    return done
# 中央绿化带：被挖到的整块换成挖剩下的几块（里面的小绿篱 i 也照样挖）
CUT = unary_union(cutAll)
for k, m in enumerate(MED):
    pg = medPolys[k]
    if pg.is_empty or not pg.intersects(CUT): continue
    rest = pg.difference(CUT)
    pieces = list(rest.geoms) if hasattr(rest, 'geoms') else [rest]
    pieces = unhole(pieces)
    rep = []
    inner = []
    for ring in m.get('i', []):
        try:
            ip = Polygon(ring).buffer(0).difference(CUT)
            inner += unhole(list(ip.geoms) if hasattr(ip, 'geoms') else [ip])
        except Exception: pass
    for p in pieces:
        if p.geom_type != 'Polygon' or p.area < 2: continue
        ii = [q for q in inner if q.geom_type == 'Polygon' and q.area > .5 and p.contains(q.representative_point())]
        rep.append({'o': [[round(x, 2), round(z, 2)] for x, z in p.exterior.coords[:-1]], 'i': [[[round(x, 2), round(z, 2)] for x, z in q.exterior.coords[:-1]] for q in ii], 'k': m.get('k')})
    OUT['medCut'][k] = rep
# 挪过的口记到 metro_moved.json（累加，不清掉）：metro.py 读它重算楼梯、通道；再跑这个工具时那些口已经不压车道，不会再挪
mp = os.path.join(V2, 'data', 'metro_moved.json'); MV = json.load(open(mp, encoding='utf-8')) if os.path.exists(mp) else {}
MV.update(OUT['moved']); json.dump(MV, open(mp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
op = os.path.join(V2, 'data', 'metro_pads.json')
json.dump(OUT, open(op, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('写出', op, '；绿化带挖了', len(OUT['medCut']), '块；挪了', OUT['moved'])
for c in OUT['check']: print(c)
