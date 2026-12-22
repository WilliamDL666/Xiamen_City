# -*- coding: utf-8 -*-
"""四座商场的地面停车位和地库出入口位置（地编 12-23，总策划第 4 条）。只读，只出位置，不改游戏文件。

规则：
  停车位 2.5 × 5.3 米，排成一排一排，前面留 6 米车道能开进去；只放在商场地块里「现成的车道面」上，
  避开：车流的车道（车道中心线两边 3.5 米）、人行道、外墙 4 米内（消防通道）、门口 12 米内、门前广场（宝龙水幕广场）。
  地库口：外墙每 4 米试一个点，外面 12 米落在车道面上、离支路近、离主干道远、离正门远的，挑两个（进、出），相隔 ≥ 30 米。
出：docs/img/四座商场/停车_*.png，docs/img/四座商场/停车.json（stalls：[x, z, 朝向角]，和城市数据 pk 一样；garage：[x, z, 朝外角, 宽]）。
用法：python tools/v2/mall_parking.py
"""
import json, math, os
from shapely.geometry import Polygon, Point, LineString, box
from shapely.ops import unary_union
from shapely import affinity

HERE = os.path.dirname(os.path.abspath(__file__))
_src = open(os.path.join(HERE, 'mall_sites.py'), encoding='utf-8').read().split('# 1 磐基')[0]
G = {'__file__': os.path.join(HERE, 'mall_sites.py')}; exec(_src, G)
J, CFG, osm_near, city, bbx, shell_tripo, shell_zhonghua, draw, OUT = G['J'], G['CFG'], G['osm_near'], G['city'], G['bbx'], G['shell_tripo'], G['shell_zhonghua'], G['draw'], G['OUT']
LANES = json.load(open(J('v2', 'data', 'street.json'), encoding='utf-8'))['lanes']
MAIN = ('motorway', 'trunk', 'primary', 'secondary', 'motorway_link', 'trunk_link', 'primary_link', 'secondary_link')

def lanes_in(bb):
    R = box(*bb); out = []
    for l in LANES:
        p = l['p']
        if len(p) > 1 and any(bb[0] < x < bb[2] and bb[1] < z < bb[3] for x, z in p[::4] + [p[-1]]): out.append(LineString(p))
    return unary_union(out) if out else LineString()

def front_pt(sh, d=0):
    fx, fz = math.sin(sh['f']), math.cos(sh['f']); far = LineString([(sh['x'], sh['z']), (sh['x'] + fx * 400, sh['z'] + fz * 400)])
    q = far.intersection(sh['all'].exterior); q = q if q.geom_type == 'Point' else min(q.geoms, key=lambda g: g.distance(Point(sh['x'], sh['z'])))
    return Point(q.x + fx * d, q.y + fz * d)

def stalls_in(R, reach, W=2.5, D=5.3, AIS=6.0):
    """R：能停的面；reach：车能开到的面（含 R）。每个连通块按最小外接矩形的长边排，一排一排贪心放"""
    out = []; taken = []
    for comp in (R.geoms if hasattr(R, 'geoms') else [R]):
        if comp.area < W * D * 3: continue
        mr = comp.minimum_rotated_rectangle; c = list(mr.exterior.coords)
        e = max(((c[i], c[i + 1]) for i in range(2)), key=lambda e: math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]))
        ang = math.atan2(e[1][1] - e[0][1], e[1][0] - e[0][0]); ca, sa = math.cos(ang), math.sin(ang)
        loc = affinity.rotate(comp, -ang, origin=(0, 0), use_radians=True); x0, y0, x1, y1 = loc.bounds
        reachL = affinity.rotate(reach, -ang, origin=(0, 0), use_radians=True)
        y = y0
        while y + D <= y1 + .01:
            best = []
            for side in (1, -1):                                     # 车头朝哪边：前面那条 6 米要能开
                row = []
                xs = x0
                while xs + W <= x1 + .01:
                    st = box(xs, y, xs + W, y + D); ai = box(xs, y + D, xs + W, y + D + AIS) if side == 1 else box(xs, y - AIS, xs + W, y)
                    if loc.contains(st) and reachL.buffer(.3).contains(ai) and not any(st.intersects(t) for t in taken): row.append((st, side))
                    xs += W
                if len(row) > len(best): best = row
            if len(best) >= 3:
                for st, side in best:
                    taken.append(st.buffer(-.05)); cx, cy = st.centroid.x, st.centroid.y
                    wx, wz = cx * ca - cy * sa, cx * sa + cy * ca
                    out.append((round(wx, 2), round(wz, 2), round(ang + math.pi / 2 * side, 3)))
                y += D + (AIS if best[0][1] == 1 else 0) + .01
            else: y += .5
    return out

def trees_in(bb):
    out = []
    for (i, j), d in G['chunks_in'](bb): out += [Point(t[0], t[1]) for t in d.get('t', [])]
    return out

def garages(sh, car, roads, door, avoid, n=2):
    ring = sh['all'].exterior; Lr = ring.length; cands = []
    main = unary_union([l for l, nm, k in roads if k in MAIN]) if any(k in MAIN for _, _, k in roads) else LineString()
    side = unary_union([l for l, nm, k in roads if k not in MAIN]) if any(k not in MAIN for _, _, k in roads) else LineString()
    for i in range(int(Lr / 4)):
        p = ring.interpolate(i * 4); q = ring.interpolate(i * 4 + 1)
        tx, tz = q.x - p.x, q.y - p.y; l = math.hypot(tx, tz) or 1; nx, nz = tz / l, -tx / l
        if sh['all'].contains(Point(p.x + nx * 2, p.y + nz * 2)): nx, nz = -nx, -nz
        o = Point(p.x + nx * 12, p.y + nz * 12)
        if not car.contains(o) or avoid.contains(o) or min(main.distance(o) if not main.is_empty else 999, side.distance(o) if not side.is_empty else 999) > 45: continue
        dm = main.distance(o) if not main.is_empty else 999; ds = side.distance(o) if not side.is_empty else 999; dd = door.distance(p)
        if dm < 10 or dd < 40: continue
        cands.append((ds - min(dm, 60) * .2 - min(dd, 120) * .1, p, math.atan2(nx, nz)))
    cands.sort(key=lambda c: c[0]); pick = []
    for c in cands:
        if all(c[1].distance(q[1]) >= 30 for q in pick): pick.append(c)
        if len(pick) == n: break
    return [(round(p.x, 1), round(p.y, 1), round(a, 3), 7.0) for _, p, a in pick]

RES = {}
CAP = {'paji': 40, 'zhonghua': 30, 'powerlong': 60, 'wanda': 120}     # 地面车位封顶：大头在地库
def run(key, name, sh, plot, doors, plaza=None, fn=None):
    bb = bbx(plot.union(sh['all']), 40)
    B, car, side, foot, pk = city(bb); o, rd, st = osm_near(bb, 40); ln = lanes_in(bb)
    door_pts = [Point(*d) for d in doors]
    hid = [(h['x'], h['z'], h['r']) for h in CFG.get(key, {}).get('cityHide', [])] if key in CFG else []
    keepB = unary_union([b['g'].buffer(3) for b in B if not any(math.hypot(b['c'][0] - x, b['c'][1] - z) < r for x, z, r in hid) and not b['g'].intersects(sh['all'])])
    trees = unary_union([t.buffer(1.6) for t in trees_in(bb)]) if trees_in(bb) else Polygon()
    avoid = unary_union([ln.buffer(3.5) if not ln.is_empty else Polygon(), side, foot, keepB, trees, sh['all'].buffer(4), *[d.buffer(12) for d in door_pts]] + ([plaza] if plaza is not None else []))
    # 先用现成车道面；不够就用地块里的空地（要新铺沥青）
    carR = car.intersection(plot).difference(avoid)
    openR = plot.intersection(sh['all'].buffer(45)).difference(car).difference(avoid)
    # 只留连得上路的空地块（离车流车道 25 米内：隔着人行道和一小段要新修的进出车道）
    if not ln.is_empty: openR = unary_union([q for q in (openR.geoms if hasattr(openR, 'geoms') else [openR]) if q.distance(ln) < 25])
    reach = car.union(openR).intersection(plot.buffer(15)).difference(sh['all'].buffer(1))
    S1 = stalls_in(carR.buffer(-.05).buffer(.05), reach) if carR.area > 40 else []
    S2 = stalls_in(openR.difference(unary_union([Point(x, z).buffer(3.2) for x, z, a in S1]) if S1 else Polygon()).buffer(-.05).buffer(.05), reach)
    S = S1 + S2; R = carR.union(openR)
    sideR = unary_union([l for l, nm, k in rd if k not in MAIN]) if any(k not in MAIN for _, _, k in rd) else ln
    S = sorted(S, key=lambda p: (0 if (p in S1) else 1, sideR.distance(Point(p[0], p[1]))))[:CAP[key]]; S1 = [p for p in S if p in S1]; S2 = [p for p in S if p not in S1]
    gar = garages(sh, car.union(openR).union(plot.difference(keepB)), rd, door_pts[0], unary_union([side] + ([plaza] if plaza is not None else [])))
    RES[key] = {'名称': name, '停车位': len(S), '其中现成车道面上': len(S1), '要新铺的': len(S2), '可停面㎡': round(R.area), '地库口': gar, 'stalls': S,
                '说明': '停车位只放在地块里现成的车道面上；地库口 [x, z, 朝外角, 宽 7 米]，第一个当入口、第二个当出口'}
    # 图：城市底图 + 外壳 + 停车位（白框）+ 地库口（红箭头）+ 可停面（浅绿）
    hidB = [b for b in B if any(math.hypot(b['c'][0] - x, b['c'][1] - z) < r for x, z, r in hid)]
    L = (B, car, side, foot, [(x, z, a) for x, z, a in S], hidB, [])
    notes = [f'{name}：停车位 {len(S)} 个（白框），地库口 {len(gar)} 个（红箭头），浅绿 = 地块里能停的车道面 {R.area:.0f}㎡；门 12 米内、外墙 4 米内、人行道、车流车道两边 3.5 米不停']
    draw(fn, bb, name + ' · 停车和地库口', {'city': L, 'osm': [(plot, '地块', '')], 'roads': rd, 'stops': st, 'doors': [(x, z, '门') for x, z in doors]}, sh, notes=notes)
    from PIL import Image, ImageDraw
    im = Image.open(os.path.join(OUT, fn)); d = ImageDraw.Draw(im, 'RGBA'); SC = 1100 / max(bb[2] - bb[0], bb[3] - bb[1]); T = lambda x, z: ((x - bb[0]) * SC, (z - bb[1]) * SC)
    for q in (R.geoms if hasattr(R, 'geoms') else [R]):
        if q.geom_type == 'Polygon' and not q.is_empty: d.polygon([T(*p) for p in q.exterior.coords], fill=(140, 255, 160, 70))
    if plaza is not None:
        for q in (plaza.geoms if hasattr(plaza, 'geoms') else [plaza]): d.polygon([T(*p) for p in q.exterior.coords], outline=(80, 200, 255, 255))
    for x, z, a, w in gar:
        fx, fz = math.sin(a), math.cos(a); p0 = T(x, z); p1 = T(x + fx * 16, z + fz * 16)
        d.line([p0, p1], fill=(255, 40, 40, 255), width=6); d.ellipse([p0[0] - 6, p0[1] - 6, p0[0] + 6, p0[1] + 6], fill=(255, 40, 40))
    im.save(os.path.join(OUT, fn))
    print(name, '停车位', len(S), '现成车道面上', len(S1), '新铺', len(S2), '可停面', round(R.area), '地库口', gar)

# 磐基：外壳四周 70 米（没有 OSM 地块）
sh = shell_tripo('paji'); fp = front_pt(sh)
run('paji', '磐基中心', sh, sh['all'].buffer(70), [(fp.x, fp.y)], fn='停车_磐基.png')
# 中华城：OSM「中华城-北区」商业用地 + 楼四周 40 米
sh = shell_zhonghua()
lu = [g for g, n, k in osm_near([-1450, -1600, -1050, -1150], 0)[0] if n.startswith('中华城')]
run('zhonghua', '中华城', sh, unary_union(lu + [sh['all'].buffer(40)]), [(-1236.1, -1325.1)], fn='停车_中华城.png')
# 宝龙一城：OSM 地块；正门外到吕岭路那一块是水幕广场
sh = shell_tripo('powerlong'); SITE = next(g for g, n, k in osm_near([7700, -5250, 8150, -4850], 0)[0] if n == '宝龙一城')
fp = front_pt(sh); fx, fz = math.sin(sh['f']), math.cos(sh['f'])
plaza = Polygon([(fp.x - fz * 45, fp.y + fx * 45), (fp.x + fz * 45, fp.y - fx * 45), (fp.x + fz * 45 + fx * 60, fp.y - fx * 45 + fz * 60), (fp.x - fz * 45 + fx * 60, fp.y + fx * 45 + fz * 60)]).intersection(SITE)
run('powerlong', '宝龙一城', sh, SITE, [(fp.x, fp.y)], plaza=plaza, fn='停车_宝龙一城.png')
# 湖里万达：OSM「万达广场」地块；三个门（北正门、西次门、南门对金街）；南门外 40 米留给金街
sh = shell_tripo('wanda'); WL = next(g for g, n, k in osm_near([8150, -7350, 8550, -6880], 0)[0] if n == '万达广场')
W = G['place'](sh['x'], sh['z'], sh['f'])
# 门的位置（脚本局部 Blender 坐标 → 游戏局部 (bx, -by)，再减去导入时的原点偏移 (1.0, 2.8)）
LB = lambda bx, by: W(bx - 1.0, -by - 2.8)
dN = LB(-5.7, -122.3); dW = LB(72.5, -50.8); dS = LB(-6.0, 124.5)
fs = (math.sin(sh['f']), math.cos(sh['f']))
gold = Polygon([LB(-40, 125), LB(30, 125), LB(30, 170), LB(-40, 170)]).intersection(WL)
run('wanda', '湖里万达广场', sh, WL, [dN, dW, dS], plaza=gold, fn='停车_湖里万达.png')

json.dump(RES, open(os.path.join(OUT, '停车.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('写出 docs/img/四座商场/停车.json')
