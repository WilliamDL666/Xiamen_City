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
PORTALS = json.load(open(J('v2', 'data', 'world.json'), encoding='utf-8')).get('portals', [])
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

def stalls_in(R, reach, W=2.5, D=5.3, AIS=6.0, MINROW=5):
    """R：能停的面；reach：车能开到的面（含 R）。每个连通块按最小外接矩形的长边排，一排一排贪心放；每排至少 MINROW 个、要连成一排不断开。
    返回排的列表：{'s': [(x, z, 角)], 'g': 这一排车位的面, 'ai': 这一排前面 6 米行车道的面}"""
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
                run = []; xs = x0                                   # 只认连续的一段（中间断开就另起一段），取最长的
                while xs + W <= x1 + .01:
                    st = box(xs, y, xs + W, y + D); ai = box(xs, y + D, xs + W, y + D + AIS) if side == 1 else box(xs, y - AIS, xs + W, y)
                    if loc.contains(st) and reachL.buffer(.3).contains(ai) and not any(st.intersects(t) for t in taken): run.append((st, side, ai))
                    else:
                        if len(run) > len(best): best = run
                        run = []
                    xs += W
                if len(run) > len(best): best = run
            if len(best) >= MINROW:
                rot = lambda g: affinity.rotate(g, ang, origin=(0, 0), use_radians=True)
                S = []
                for st, side, ai in best:
                    taken.append(st.buffer(-.05)); cx, cy = st.centroid.x, st.centroid.y
                    wx, wz = cx * ca - cy * sa, cx * sa + cy * ca
                    S.append((round(wx, 2), round(wz, 2), round(ang + math.pi / 2 * side, 3)))
                out.append({'s': S, 'g': rot(unary_union([b[0] for b in best])), 'ai': rot(unary_union([b[2] for b in best]).buffer(.01))})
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
    out = [(round(p.x, 1), round(p.y, 1), round(a, 3), 7.0) for _, p, a in pick]
    # 12-23：离城市隧道洞口（world.json portals，OSM 的地库坡道）15 米内的，就用那个洞口当地库口：位置、宽照洞口，朝外取和原来朝向近的那一头
    for i, (x, z, a, w) in enumerate(out):
        for px, pz, pa, pw in PORTALS:
            if math.hypot(px - x, pz - z) < 15:
                yo = min((pa, pa + math.pi), key=lambda y: abs((y - a + math.pi) % (2 * math.pi) - math.pi))
                out[i] = (round(px, 1), round(pz, 1), round((yo + math.pi) % (2 * math.pi) - math.pi, 3), round(pw, 1), 'portal'); break
    return [g if len(g) == 5 else g + ('',) for g in out]

RES = {}; CHECK = {}; GAME = {}; DRIVES = []   # DRIVES：所有进出车道（找横在上面的街道护栏）
def stall_rect(x, z, a, W=2.5, D=5.3):                                       # 车位：中心 (x, z)，车身方向角 a（atan2 定义，和 stalls_in 一致），长 5.3、宽 2.5
    c, s_ = math.cos(a), math.sin(a)
    return Polygon([(x + u * c - v * s_, z + u * s_ + v * c) for u, v in ((-D / 2, -W / 2), (D / 2, -W / 2), (D / 2, W / 2), (-D / 2, W / 2))])
def garage_zone(g_):                                                          # 地库口 [x, z, 朝外角（sin, cos 定义）, 宽]：口外 18 米长、7 米宽
    x, z, a, w = g_; fx, fz = math.sin(a), math.cos(a); px, pz = fz, -fx
    return Polygon([(x + px * w / 2 - fx * 1, z + pz * w / 2 - fz * 1), (x - px * w / 2 - fx * 1, z - pz * w / 2 - fz * 1), (x - px * w / 2 + fx * 18, z - pz * w / 2 + fz * 18), (x + px * w / 2 + fx * 18, z + pz * w / 2 + fz * 18)])
CAP = {'paji': 40, 'zhonghua': 30, 'powerlong': 60, 'wanda': 120}     # 地面车位封顶：大头在地库
def run(key, name, sh, plot, doors, plaza=None, fn=None, region=None, nogo=None, pave=False, pave_plaza=None):
    bb = bbx(plot.union(sh['all']), 40)
    B, car, side, foot, pk = city(bb); o, rd, st = osm_near(bb, 40); ln = lanes_in(bb)
    door_pts = [Point(*d) for d in doors]
    hid = [(h['x'], h['z'], h['r']) for h in CFG.get(key, {}).get('cityHide', [])] if key in CFG else []
    keepB = unary_union([b['g'].buffer(3) for b in B if not any(math.hypot(b['c'][0] - x, b['c'][1] - z) < r for x, z, r in hid)])                       # 12-23 修：和外壳挨着、但没藏的楼也要让开（以前漏了，宝龙压了 30_-20#9）
    trees = unary_union([t.buffer(1.6) for t in trees_in(bb)]) if trees_in(bb) else Polygon()
    gar = garages(sh, car.union(plot.difference(keepB)), rd, door_pts[0], unary_union([side] + ([plaza] if plaza is not None else [])))
    if key == 'powerlong': gar = [(8008.0, -5052.0, *gar[0][2:3], 5.2, *gar[0][4:])] + list(gar[1:])      # 12-24：收窄、挪 1.3 米，正好落在东面不开店的那一格，不压旁边的店招
    gzone = [garage_zone(g_[:4]) for g_ in gar]                                  # 地库口外 7 米宽、18 米长留空
    avoid = unary_union(gzone + [ln.buffer(3.5) if not ln.is_empty else Polygon(), side, foot, keepB, trees, sh['all'].buffer(4), *[d.buffer(12) for d in door_pts]] + ([plaza] if plaza is not None else []))
    # 只在楼这一侧：地块去掉车道面、车流车道、人行道以后，和外壳连着的那一块（不过街）
    if region is not None: plot = plot.intersection(region)
    blk = plot.difference(unary_union([car, ln.buffer(3.5) if not ln.is_empty else Polygon(), side]))
    blk = unary_union([q for q in (blk.geoms if hasattr(blk, 'geoms') else [blk]) if q.distance(sh['all']) < 6])
    openR = blk.intersection(sh['all'].buffer(45)).difference(avoid)
    if nogo is not None: openR = openR.difference(nogo)
    carR = Polygon()                                                         # 地块里的车道面都是过路车道，不停车（第一轮查过）
    reach = openR.buffer(.01)
    rows = stalls_in(openR.buffer(-.05).buffer(.05), reach)
    # 成片：相邻的排（车位面 + 行车道面挨着）并成一片；一片不到 10 个的不要
    pieces = []
    for r in rows:
        g = r['g'].union(r['ai']).buffer(.6); hit = [pc for pc in pieces if pc['g'].intersects(g)]
        for pc in hit: pieces.remove(pc)
        pieces.append({'g': unary_union([g] + [pc['g'] for pc in hit]), 'rows': [r] + [x for pc in hit for x in pc['rows']]})
    pieces = [pc for pc in pieces if sum(len(r['s']) for r in pc['rows']) >= 10]
    # 每片接一段 6 米宽进出车道到最近的车道面：从这片行车道的边上找起点，不穿楼、树、外壳、广场和别的车位；过人行道的那段放低路缘
    hard = unary_union([keepB, trees, sh['all'].buffer(1)] + ([plaza] if plaza is not None else []))
    road = car.difference(plot.buffer(-.5)) if not car.is_empty else car
    allst = unary_union([r['g'] for pc in pieces for r in pc['rows']])
    for pc in pieces:
        ai = unary_union([r['ai'] for r in pc['rows']]); best = None
        bd = ai.boundary; n = int(bd.length / 2)
        for i in range(n):
            a0 = bd.interpolate(i * 2); from shapely.ops import nearest_points
            b0 = nearest_points(a0, road)[1]; Lg = LineString([a0, b0])
            if Lg.length > 60 or Lg.length < .5: continue
            band = Lg.buffer(3, cap_style=2)
            if band.intersects(hard): continue
            other = unary_union([r['g'] for q in pieces if q is not pc for r in q['rows']])
            if not other.is_empty and band.intersects(other.buffer(-.1)): continue
            cut = [st for r in pc['rows'] for st in r['s'] if band.contains(Point(st[0], st[1])) or band.distance(Point(st[0], st[1])) < 1.2]   # 进出车道穿过自己这片：让出那几个车位
            sc = Lg.length + 8 * len(cut)
            if best is None or sc < best[0]: best = (sc, Lg, cut)
        pc['drive'] = best[1] if best else None
        if best and best[2]:                                                 # 去掉让出来的车位；断开的排，不到 5 个的那段不要
            cut = set(best[2])
            for r in pc['rows']:
                runs, cur = [], []
                for sl in r['s']:
                    if sl in cut:
                        runs.append(cur); cur = []
                    else: cur.append(sl)
                runs.append(cur); r['s'] = [x for run in runs if len(run) >= 5 for x in run]
            pc['rows'] = [r for r in pc['rows'] if r['s']]
    pieces = [pc for pc in pieces if pc['drive'] is not None]
    # 封顶：先要大片、离支路近的；整片要或不要，不拆
    sideR = unary_union([l for l, nm, k in rd if k not in MAIN]) if any(k not in MAIN for _, _, k in rd) else ln
    pieces.sort(key=lambda pc: (-sum(len(r['s']) for r in pc['rows']), sideR.distance(pc['g'])))
    keep, tot = [], 0
    for pc in pieces:                                                        # 一片就超了封顶：从离进出车道远的排开始去掉，剩下的还连着
        if not keep and sum(len(r['s']) for r in pc['rows']) > CAP[key]:
            o0 = Point(pc['drive'].coords[0]); pc['rows'].sort(key=lambda r: r['g'].distance(o0)); rs = []
            for r in pc['rows']:
                if sum(len(x['s']) for x in rs) + len(r['s']) <= CAP[key]: rs.append(r)
            pc['rows'] = rs
        k = sum(len(r['s']) for r in pc['rows'])
        if tot and tot + k > CAP[key]: continue
        keep.append(pc); tot += k
    pieces = keep
    S1 = []; S2 = [x for pc in pieces for r in pc['rows'] for x in r['s']]; S = S2; R = openR
    drives = [[[round(c, 1) for c in pc['drive'].coords[0]], [round(c, 1) for c in pc['drive'].coords[-1]]] for pc in pieces]
    curbs = []
    for pc in pieces:
        x = pc['drive'].intersection(side)
        for g in (x.geoms if hasattr(x, 'geoms') else [x]):
            if not g.is_empty and g.length > .3: curbs.append([[round(c, 1) for c in g.coords[0]], [round(c, 1) for c in g.coords[-1]]])
    # 地库口留空区的外头要连到路面或行车道上；连不上就接一段进出车道
    gdrive = []
    for gz, g_ in zip(gzone, gar):
        if g_[4] == 'portal': continue                                     # 城市隧道洞口：外面本来就是路
        far = Point(g_[0] + math.sin(g_[2]) * 18, g_[1] + math.cos(g_[2]) * 18)
        aisles = unary_union([r['ai'] for pc in pieces for r in pc['rows']] + [pc['drive'].buffer(3, cap_style=2) for pc in pieces])
        if gz.intersection(car).area > 10 or (not aisles.is_empty and gz.intersection(aisles).area > 10): continue      # 口外留空区本身就搭在路面或行车道上
        from shapely.ops import nearest_points
        tgt = min([nearest_points(far, road)[1]] + ([nearest_points(far, aisles)[1]] if not aisles.is_empty else []), key=far.distance)
        gdrive.append(LineString([far, tgt]))
    drives += [[[round(c, 1) for c in l.coords[0]], [round(c, 1) for c in l.coords[-1]]] for l in gdrive]
    for l in gdrive:
        x = l.intersection(side)
        for g in (x.geoms if hasattr(x, 'geoms') else [x]):
            if not g.is_empty and g.length > .3: curbs.append([[round(c, 1) for c in g.coords[0]], [round(c, 1) for c in g.coords[-1]]])
    # 自查：车位压没藏的楼、挡地库口、压人行道
    SR = [stall_rect(*t) for t in S]
    bad_b = sum(1 for r_ in SR if r_.intersects(keepB.buffer(-2.9)))
    bad_g = sum(1 for r_ in SR if any(r_.intersects(z_) for z_ in gzone))
    bad_s = sum(1 for r_ in SR if r_.intersection(side).area > .5)
    CHECK[name] = {'车位压没藏的楼': bad_b, '挡地库口': bad_g, '压人行道': bad_s}
    # 游戏数据（v2/data/mall_park.json，v2/mall_park.js 用）：铺地面、车位（[x, z, yaw]，和城市 pk 一样：yaw = rotation.y，车头 (sin, cos)）、过人行道的低路缘、地库口、收费范围
    def rings(g):
        out = []
        for q in (g.geoms if hasattr(g, 'geoms') else [g]):
            if q.geom_type == 'Polygon' and q.area > 2: out.append([[round(c, 2) for c in pt] for pt in q.simplify(.05).exterior.coords[:-1]])
        return out
    def polys(g):   # 带洞：[[外圈], [洞], …]
        out = []
        for q in (g.geoms if hasattr(g, 'geoms') else [g]):
            if q.geom_type != 'Polygon' or q.area < 2: continue
            q = q.simplify(.05); out.append([[[round(c, 2) for c in pt] for pt in r.coords[:-1]] for r in [q.exterior] + [i for i in q.interiors if Polygon(i).area > 1]])
        return out
    lotG = unary_union([unary_union([stall_rect(*t) for t in S] + [r['ai'] for pc in pieces for r in pc['rows']] + [pc['drive'].buffer(3, cap_style=2) for pc in pieces]).difference(sh['all']),
                        unary_union(gzone + [l.buffer(3, cap_style=2) for l in gdrive]).difference(sh['fp'].buffer(-.5))]   # 地库口外 18 米只扣楼身，不扣外壳外框（磐基外框把口外那段整个包进去了，铺地没了、成了草地）
                       ).difference(unary_union([side, car])).buffer(-.02).buffer(.02)
    cu = []
    DRIVES.extend([pc['drive'] for pc in pieces] + gdrive + [LineString([(g_[0] + math.sin(g_[2]) * 8, g_[1] + math.cos(g_[2]) * 8), (g_[0] + math.sin(g_[2]) * 21, g_[1] + math.cos(g_[2]) * 21)]) for g_ in gar])   # 地库口外 8～21 米（口外 18 米留空，再到路边护栏）
    gax = [LineString([(g_[0] + math.sin(g_[2]) * 2, g_[1] + math.cos(g_[2]) * 2), (g_[0] + math.sin(g_[2]) * 24, g_[1] + math.cos(g_[2]) * 24)]) for g_ in gar if g_[4] != 'portal']   # 地库口直对着路的（没有另接车道）：口外过人行道也要低路缘
    for l in [pc['drive'] for pc in pieces] + gdrive + gax:
        x = l.intersection(side)
        for g in (x.geoms if hasattr(x, 'geoms') else [x]):
            if not g.is_empty and g.length > .3: cu.append({'a': [round(c, 2) for c in g.coords[0]], 'b': [round(c, 2) for c in g.coords[-1]], 'w': 6})   # a 在停车场一侧，b 在路这一侧
    # 12-23 总策划：宝龙新址地面整片灰蓝没铺装 → 地块里（去掉车道、人行道、步道、停车场、没藏的楼）铺石材，水幕广场铺广场地面
    PV = {}
    if pave:
        # 12-23 第四轮（总策划：铺装边上一圈绿色细线）：原来铺装、广场砖各往里缩 5 厘米、离人行道 0.3 米，中间露出草地。
        #   现在铺装压进人行道、停车位边 0.1 米（铺装抬 0.10，停车位 0.05，压得住），广场砖整块盖在铺装上面（抬 0.13），中间不留缝
        cut = unary_union([car, side.buffer(-.1), foot.buffer(-.1) if not foot.is_empty else Polygon(), lotG.buffer(-.1), keepB, sh['all'].buffer(-1)])
        pp = pave_plaza if pave_plaza is not None else plaza
        cu2 = unary_union([car, side.buffer(-.1), lotG.buffer(-.1), keepB, sh['all'].buffer(-1)])   # 门前广场砖连旧步道一起盖住（12-24 地编：万达北门店面前露出一条旧步道）
        pz = pp.intersection(plot.union(foot) if not foot.is_empty else plot).difference(cu2) if pp is not None else Polygon()
        PV = {'pave': polys(plot.difference(cut)), 'plaza': polys(pz)}
    c0 = sh['all'].centroid; rr = max(Point(c).distance(c0) for c in sh['all'].exterior.coords) + 60
    GAME[key] = {'name': name, 'lots': rings(lotG), 'stalls': [[x, z, round(math.pi / 2 - a, 3)] for x, z, a in S], 'curbs': cu,
                 'garages': [[x, z, a, w] + ([1] if k == 'portal' else []) for x, z, a, w, k in gar], 'fee': [round(c0.x, 1), round(c0.y, 1), round(rr)], 'door': [round(doors[0][0], 1), round(doors[0][1], 1)], **PV}
    RES[key] = {'名称': name, '停车位': len(S), '片数': len(pieces), '每片': [sum(len(r['s']) for r in pc['rows']) for pc in pieces], '地库口': gar, 'stalls': S,
                'drive': drives, 'curb': curbs,
                '说明': '车位成片摆（每排 ≥ 5 个、每片 ≥ 10 个、行车道 6 米），地块空地上新铺；drive = 每片接到路上的进出车道 [起点, 终点]，宽 6 米；curb = 进出车道过人行道的那段，放低路缘、人行道和盲道不断；地库口 [x, z, 朝外角, 宽 7 米]，第一个当入口、第二个当出口；不改城市车流车道数据'}
    # 图：城市底图 + 外壳 + 停车位（白框）+ 地库口（红箭头）+ 可停面（浅绿）
    hidB = [b for b in B if any(math.hypot(b['c'][0] - x, b['c'][1] - z) < r for x, z, r in hid)]
    L = (B, car, side, foot, [(x, z, a) for x, z, a in S], hidB, [])
    notes = [f'{name}：停车位 {len(S)} 个、{len(pieces)} 片（白框），橙线 = 进出车道，黄 = 过人行道放低路缘，红箭头 = 地库口；浅绿 = 能停的空地']
    draw(fn, bb, name + ' · 停车和地库口', {'city': L, 'osm': [(plot, '地块', '')], 'roads': rd, 'stops': st, 'doors': [(x, z, '门') for x, z in doors]}, sh, notes=notes)
    from PIL import Image, ImageDraw
    im = Image.open(os.path.join(OUT, fn)); d = ImageDraw.Draw(im, 'RGBA'); SC = 1100 / max(bb[2] - bb[0], bb[3] - bb[1]); T = lambda x, z: ((x - bb[0]) * SC, (z - bb[1]) * SC)
    for q in (R.geoms if hasattr(R, 'geoms') else [R]):
        if q.geom_type == 'Polygon' and not q.is_empty: d.polygon([T(*p) for p in q.exterior.coords], fill=(140, 255, 160, 70))
    if plaza is not None:
        for q in (plaza.geoms if hasattr(plaza, 'geoms') else [plaza]): d.polygon([T(*p) for p in q.exterior.coords], outline=(80, 200, 255, 255))
    for pc in pieces:
        q = pc['drive'].buffer(3, cap_style=2); d.polygon([T(*p) for p in q.exterior.coords], fill=(255, 150, 40, 200))
        for r in pc['rows']:
            for g in (r['ai'].geoms if hasattr(r['ai'], 'geoms') else [r['ai']]): d.polygon([T(*p) for p in g.exterior.coords], fill=(60, 60, 64, 150))
    for c0, c1 in curbs: d.line([T(*c0), T(*c1)], fill=(255, 230, 40, 255), width=int(6 * SC))
    for gz in gzone: d.polygon([T(*p) for p in gz.exterior.coords], outline=(255, 40, 40, 255))
    for l in gdrive: q = l.buffer(3, cap_style=2); d.polygon([T(*p) for p in q.exterior.coords], fill=(255, 150, 40, 200))
    for x, z, a, w, _k in gar:
        fx, fz = math.sin(a), math.cos(a); p0 = T(x, z); p1 = T(x + fx * 16, z + fz * 16)
        d.line([p0, p1], fill=(255, 40, 40, 255), width=6); d.ellipse([p0[0] - 6, p0[1] - 6, p0[0] + 6, p0[1] + 6], fill=(255, 40, 40))
    im.save(os.path.join(OUT, fn))
    print(name, '停车位', len(S), '片', [sum(len(r['s']) for r in pc['rows']) for pc in pieces], '路缘', len(curbs), '地库口', len(gar))

# 磐基：外壳四周 70 米（没有 OSM 地块）
sh = shell_tripo('paji'); fp = front_pt(sh)
x0_, z0_, x1_, z1_ = sh['all'].bounds                                       # 磐基：只放西侧那片（正门前西南、正南不放；东侧门往希尔顿的步道、下沉花园不放）
run('paji', '磐基中心', sh, sh['all'].buffer(70), [(fp.x, fp.y)], fn='停车_磐基.png', region=box(x0_ - 80, z0_ - 20, x0_ + 25, z1_ - 15))
# 中华城：OSM「中华城-北区」商业用地 + 楼四周 40 米
sh = shell_zhonghua()
lu = [g for g, n, k in osm_near([-1450, -1600, -1050, -1150], 0)[0] if n.startswith('中华城')]
run('zhonghua', '中华城', sh, unary_union(lu + [sh['all'].buffer(40)]), [(-1236.1, -1325.1)], fn='停车_中华城.png')
# 宝龙一城：OSM 地块；正门外到吕岭路那一块是水幕广场
sh = shell_tripo('powerlong'); SITE = next(g for g, n, k in osm_near([7700, -5250, 8150, -4850], 0)[0] if n == '宝龙一城')
fp = front_pt(sh); fx, fz = math.sin(sh['f']), math.cos(sh['f'])
plaza = Polygon([(fp.x - fz * 45, fp.y + fx * 45), (fp.x + fz * 45, fp.y - fx * 45), (fp.x + fz * 45 + fx * 60, fp.y - fx * 45 + fz * 60), (fp.x - fz * 45 + fx * 60, fp.y + fx * 45 + fz * 60)]).intersection(SITE)
run('powerlong', '宝龙一城', sh, SITE, [(fp.x, fp.y)], plaza=plaza, fn='停车_宝龙一城.png', pave=True)
# 湖里万达：OSM「万达广场」地块；三个门（北正门、西次门、南门对金街）；南门外 40 米留给金街
sh = shell_tripo('wanda')
_Wc = G['place'](CFG['wanda']['x'], CFG['wanda']['z'], CFG['wanda']['face'])         # 外壳按楼身碰撞轮廓算（模型外框把金街也包进去了，会压到南边 59 米那栋）
sh['all'] = sh['fp'] = Polygon([_Wc(a_, d_) for a_, d_ in CFG['wanda']['coll'][0]])
WL = next(g for g, n, k in osm_near([8150, -7350, 8550, -6880], 0)[0] if n == '万达广场')
# 门的位置：外壳脚本的 Blender 坐标 (bx, by) → 世界（Blender 原点钉在 mall_wanda_place.py 里的 O0，和外框怎么变无关）
_W0 = G['place'](8363.9, -7118.9, -2.77); O0 = _W0(-1.0, -2.8); LB = lambda bx, by: G['place'](O0[0], O0[1], -2.77)(bx, -by)
dN = LB(-5.7, -122.3); dW = LB(72.5, -50.8); dS = LB(-22.0, 124.7)
gold = Polygon([LB(-49, 125), LB(-1, 125), LB(-1, 175), LB(-49, 175)])
run('wanda', '湖里万达广场', sh, WL, [dN, dW, dS], plaza=gold.buffer(4), nogo=Point(*dN).buffer(50), fn='停车_湖里万达.png',
    pave=True, pave_plaza=unary_union([Point(*dN).buffer(42), Point(*dW).buffer(22), Point(*dS).buffer(16), gold]))   # 12-23：正门前原来是一整片草地，地块铺石材，三个门前和金街铺广场砖

# 12-23 第四轮（总策划：金街门口横着一整条马路护栏）：牌坊正对的马路开过街口——斑马线 + 护栏让开（护栏照下面的办法写进 med_fix.json 的 mall_rails）
_xa, _xb = LB(-22, 171), LB(-22, 260); _xl = LineString([_xa, _xb]); _xd = ((_xb[0] - _xa[0]) / _xl.length, (_xb[1] - _xa[1]) / _xl.length)
_xbb = [min(_xa[0], _xb[0]) - 30, min(_xa[1], _xb[1]) - 30, max(_xa[0], _xb[0]) + 30, max(_xa[1], _xb[1]) + 30]
_xcar = city(_xbb)[1]; _hit = _xl.intersection(_xcar)
_ds = sorted(_xl.project(Point(q)) for g_ in getattr(_hit, 'geoms', [_hit]) for q in getattr(g_, 'coords', []))
_ds = [d_ for d_ in _ds if d_ < 70]                                                   # 只要牌坊前面第一条路（70 米内）
if _ds:
    d0, d1 = _ds[0], _ds[-1]; tx_, tz_ = -_xd[1], _xd[0]; ZB = []
    for k_ in range(int((d1 - d0 - .6) / 1.0) + 1):                                   # 斑马线：顺着车流方向的白条，宽 0.45、间距 1 米、长 5 米
        u0 = d0 + .4 + k_ * 1.0; u1 = min(u0 + .45, d1 - .3)
        if u1 - u0 < .2: continue
        P_ = [(_xa[0] + _xd[0] * u + tx_ * v, _xa[1] + _xd[1] * u + tz_ * v) for u, v in ((u0, -2.5), (u1, -2.5), (u1, 2.5), (u0, 2.5))]
        ZB.append([[[round(x, 2), round(z, 2)] for x, z in P_]])
    GAME['wanda']['zebra'] = ZB
    DRIVES.append(LineString([(_xa[0] + _xd[0] * (d0 - 6), _xa[1] + _xd[1] * (d0 - 6)), (_xa[0] + _xd[0] * (d1 + 6), _xa[1] + _xd[1] * (d1 + 6))]))
    print('金街过街口：马路宽', round(d1 - d0, 1), '米，斑马线', len(ZB), '条')
json.dump(RES, open(os.path.join(OUT, '停车.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
json.dump(GAME, open(J('v2', 'data', 'mall_park.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
# 12-23（磐基地库口人眼截图：人行道护栏一整条横在进出车道上，车进不去）：横穿进出车道 / 地库口外 10 米的街道护栏小段，加进 med_fix.json 的 rails（street.js 不画、不挡）
# 12-23 第五批（总策划：打车实坐，人下来要能走到门口）：打车下车点 → 门口落脚点（v2/entrances.js 的 gate_*）连一条线，前 30 米里横着的街道护栏也让开。
#   下车点是游戏里实坐四趟量的（tools/v2/qa_taxi.js）；宝龙一城、中华城下车后正对一段护栏，人得沿着护栏绕
TAXI_WALK = {'powerlong': ((7930.9, -4885.5), (7960.7, -4985.3)), 'zhonghua': ((-1271.4, -1300.2), (-1238.1, -1322.9)),
             'paji': ((2560.2, -4599.1), (2577.3, -4622.4)), 'wanda': ((8293.7, -7293.8), (8318.1, -7254.8))}
for _k, (_a, _b) in TAXI_WALK.items():
    _L = math.hypot(_b[0] - _a[0], _b[1] - _a[1]); _t = min(1, 30 / _L)
    DRIVES.append(LineString([_a, (_a[0] + (_b[0] - _a[0]) * _t, _a[1] + (_b[1] - _a[1]) * _t)]))
_ST = json.load(open(J('v2', 'data', 'street.json'), encoding='utf-8'))['rails']; _DU = unary_union([d.buffer(3.6) for d in DRIVES])
_cut = [[ri, si] for ri, r in enumerate(_ST) for si, (a, b) in enumerate(zip(r['p'], r['p'][1:])) if LineString([a, b]).intersects(_DU)]
# 商场这边加的单独记在 mall_rails 里：重跑时先把上次加的拿掉再加这次的（别的工具加的不动）
_fp = J('v2', 'data', 'med_fix.json'); _MF = json.load(open(_fp, encoding='utf-8')); _mine = {tuple(x) for x in _MF.get('mall_rails', [])}
_keep = [x for x in _MF.get('rails', []) if tuple(x) not in _mine]; _ks = {tuple(x) for x in _keep}
_MF['rails'] = _keep + [c for c in _cut if tuple(c) not in _ks]; _MF['mall_rails'] = [c for c in _cut if tuple(c) not in _ks]
json.dump(_MF, open(_fp, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('进出车道上的街道护栏小段', len(_cut), '（med_fix.json 里 mall_rails 记着是商场加的）')
print('写出 v2/data/mall_park.json', os.path.getsize(J('v2', 'data', 'mall_park.json')) // 1024, 'KB')
print('写出 docs/img/四座商场/停车.json')
for k, v in CHECK.items(): print('自查', k, v)
