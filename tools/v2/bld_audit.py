"""楼高校核 + 乱建清单（地编 2026-12-11，总策划：楼高按真实比例、不乱建乱放）

只读 v2/data/c/*.json，不改数据。输出 raw/bld_audit.json（每栋楼的类型、建议高度、可疑项）和终端统计。
  python tools/v2/bld_audit.py
类型（规则兜底，只在把握大时才夹高度）：
  V 城中村：小楼密挨着（占地 < 450 m²、30 米内 ≥ 8 栋、周围中位占地 < 300 m²）→ 4～7 层
  O 老小区：板楼（长宽比 ≥ 2.2、宽 8～16 米、长 25～95 米），GBFP 量出来 < 40 米 → 6～7 层
  T 新高层：点式塔楼（长宽比 < 2.2、占地 250～1100 m²），120 米内 ≥ 3 栋相似塔楼 → 组内中位数，夹在 18～33 层
  其余（商场、厂房、学校、别墅、骑楼老城、寺庙、厦大、鼓浪屿）不动
可疑（只列清单，删之前要总策划同意）：
  overlap 两栋轮廓重叠超过小的那栋 30%；road 楼和车道 / 人行道重叠超过占地 20%；water 楼压在水面上超过 30%；
  tiny 占地 < 25 m²；thin 最窄处 < 4 米又高过 15 米（细高柱子）
"""
import json, glob, os, math, collections
import numpy as np
import shapely, shapely.prepared
from shapely.geometry import Polygon, Point
from shapely.strtree import STRtree

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
DATA = os.path.join(ROOT, 'v2', 'data')
W = json.load(open(os.path.join(DATA, 'world.json'), encoding='utf-8'))
STY = W['styles']
FLOOR, BASE = 3.0, 1.5          # 住宅层高 3 米 + 首层 / 女儿墙 1.5 米
import re
NOTRES = re.compile('学|校|院|厂|仓|库|医|馆|站|场|中心|酒店|宾馆|大厦|广场|寺|庙|宫|教堂')   # 有名字的公建、厂房、写字楼不按住宅规则改
RULE = {'V': (4, 7), 'Vo': (3, 6), 'O': (6, 7), 'T': (11, 33)}   # Vo：岛外的村子（集美、海沧、翔安一带多是 3～6 层）；T 下限放到 11 层（小高层很多，硬抬到 18 层会抬错）


def lv2h(n): return n * FLOOR + BASE


def polys(geo):
    """world.json 里的多边形 / 多多边形（列表嵌套）→ shapely"""
    out = []
    def walk(g):
        if g and isinstance(g[0][0], (int, float)):
            if len(g) >= 3: out.append(Polygon(g).buffer(0))
        else:
            for q in g: walk(q)
    walk(geo)
    return out


def load():
    B, ROAD, WATER = [], [], []
    for f in sorted(glob.glob(os.path.join(DATA, 'c', '*.json'))):
        ck = os.path.basename(f)[:-5]
        c = json.load(open(f, encoding='utf-8'))
        for i, b in enumerate(c.get('b', [])):
            try: pg = Polygon(b['p']).buffer(0)
            except Exception: continue
            if pg.is_empty: continue
            B.append({'ck': ck, 'i': i, 'b': b, 'pg': pg})
        for k in ('car', 'side'):
            for r in c.get(k, []):
                try:
                    pg = Polygon(r[0], r[1:]).buffer(0) if r and isinstance(r[0][0], list) else Polygon(r).buffer(0)
                    if not pg.is_empty: ROAD.append(pg)
                except Exception: pass
        for r in c.get('water', []):
            try:
                pg = Polygon(r[0], r[1:]).buffer(0) if r and isinstance(r[0][0], list) else Polygon(r).buffer(0)
                if not pg.is_empty: WATER.append(pg)
            except Exception: pass
    return B, ROAD, WATER


def shape(pg):
    mr = pg.minimum_rotated_rectangle
    xs = list(mr.exterior.coords)
    e1, e2 = math.dist(xs[0], xs[1]), math.dist(xs[1], xs[2])
    L, Wd = max(e1, e2), max(.1, min(e1, e2))
    return L, Wd, pg.area / max(mr.area, 1)


def main():
    B, ROAD, WATER = load()
    MP = json.load(open(os.path.join(DATA, 'map.json'), encoding='utf-8'))
    WATER += [Polygon(r[0], r[1:]).buffer(0) if isinstance(r[0][0], list) else Polygon(r).buffer(0) for r in MP['water']]
    WATER = [w for w in WATER if not w.is_empty]
    LAND = [Polygon(r[0], r[1:]).buffer(0) if isinstance(r[0][0], list) else Polygon(r).buffer(0) for r in MP['land']]
    ISL = max((g for g in LAND if g.contains(Point(0, 0))), key=lambda g: g.area, default=None)   # 厦门本岛（原点在思明区）
    ISLp = shapely.prepared.prep(ISL) if ISL is not None else None
    print('楼', len(B), '路面块', len(ROAD), '水面块', len(WATER))
    camp = polys(W.get('campus', []))
    # 厦大校区（生图建模精修，校内楼高以它为准）：OSM way 154986493「厦门大学」外扩 8 米整块跳过（和生图建模的精修范围一致）
    LAT0, LON0 = 24.443, 118.090; KX, KY = math.cos(math.radians(LAT0)) * 111320, 110574
    for e in json.load(open(os.path.join(ROOT, 'raw', 'osm2', 'osm.json'), encoding='utf-8'))['elements']:
        if e.get('type') == 'way' and e['id'] == 154986493 and 'geometry' in e:
            camp.append(Polygon([((g['lon'] - LON0) * KX, -(g['lat'] - LAT0) * KY) for g in e['geometry']]).buffer(8)); break
    else: raise SystemExit('找不到厦大边界 way 154986493')
    campT = STRtree(camp) if camp else None
    pgs = [x['pg'] for x in B]
    T = STRtree(pgs)
    cen = np.array([[x['pg'].centroid.x, x['pg'].centroid.y] for x in B])
    area = np.array([x['pg'].area for x in B])
    H = np.array([x['b']['h'] for x in B], float)
    # 网格找邻居
    G = collections.defaultdict(list)
    for k, (x, z) in enumerate(cen): G[(int(x // 60), int(z // 60))].append(k)
    def near(k, r):
        x, z = cen[k]; gx, gz = int(x // 60), int(z // 60); out = []
        for dx in (-1, 0, 1):
            for dz in (-1, 0, 1):
                for j in G.get((gx + dx, gz + dz), ()):
                    if j != k and (cen[j][0] - x) ** 2 + (cen[j][1] - z) ** 2 < r * r: out.append(j)
        return out
    G2 = collections.defaultdict(list)
    for k, (x, z) in enumerate(cen): G2[(int(x // 150), int(z // 150))].append(k)
    def near2(k, r):
        x, z = cen[k]; gx, gz = int(x // 150), int(z // 150); out = []
        for dx in (-1, 0, 1):
            for dz in (-1, 0, 1):
                for j in G2.get((gx + dx, gz + dz), ()):
                    if j != k and (cen[j][0] - x) ** 2 + (cen[j][1] - z) ** 2 < r * r: out.append(j)
        return out
    def near_pt(x, z, r):
        return [k for k in range(len(B)) if (cen[k][0] - x) ** 2 + (cen[k][1] - z) ** 2 < r * r]
    SH = [shape(p) for p in pgs]
    skip = np.zeros(len(B), bool)
    for k, x in enumerate(B):
        s = STY[x['b']['s']]
        if s in ('villa', 'xmu', 'temple', 'old') or x['b'].get('pr') or NOTRES.search(x['b'].get('n') or ''): skip[k] = True
        elif campT is not None and any(camp[j].contains(Point(*cen[k])) for j in campT.query(Point(*cen[k]))): skip[k] = True
    typ = [''] * len(B)
    for k in range(len(B)):
        if skip[k]: continue
        L, Wd, rect = SH[k]; a = area[k]
        nb = near(k, 30)
        if a < 450 and len(nb) >= 8 and np.median(area[nb]) < 300: typ[k] = 'V' if (ISLp is None or ISLp.contains(Point(*cen[k]))) else 'Vo'; continue
        el = L / Wd
        if el >= 2.2 and 8 <= Wd <= 16 and 25 <= L <= 95 and 10 <= H[k] < 30 and rect > .7:
            rows = [j for j in near2(k, 60) if 8 <= SH[j][1] <= 16 and SH[j][0] / SH[j][1] >= 2.2 and 25 <= SH[j][0] <= 95]
            if len(rows) >= 2: typ[k] = 'O'; continue   # 成排的板楼才算老小区；单栋长条（厂房、仓库、学校）不动
        if el < 2.2 and 250 <= a <= 1100 and rect > .6:
            sim = [j for j in near2(k, 120) if 250 <= area[j] <= 1100 and SH[j][0] / SH[j][1] < 2.2 and abs(area[j] - a) < .45 * a]
            if len(sim) >= 3 and np.median(H[sim + [k]]) >= 30: typ[k] = 'T'
    newH = H.copy()
    for k in range(len(B)):
        t = typ[k]
        if not t: continue
        lo, hi = lv2h(RULE[t][0]), lv2h(RULE[t][1])
        if t == 'T':
            sim = [j for j in near2(k, 120) if typ[j] == 'T' and abs(area[j] - area[k]) < .45 * area[k]] + [k]
            m = float(np.median(H[sim]))
            h = H[k] if abs(H[k] - m) < .3 * m else m          # 和同组差太多（GBFP 量偏了）→ 用同组中位数
            newH[k] = max(lo, h)                     # 不封顶：真有 40 层以上的；GBFP 本身封在 128 米
        else:
            newH[k] = min(hi, max(lo, H[k]))
    # CNBH-10m（Zenodo 10.5281/zenodo.7923866，CC BY 4.0，2020 年）：楼轮廓内的中位高度，tools/v2/cnbh_bld.py 算好放 raw/cnbh/bld_cnbh.json。
    # CNBH 对高楼封顶在 35～40 米、整体往中间挤，不能直接当楼高；只用两条：
    #   ① GBFP ≥ 45 米但 CNBH ≤ 15 米（≥ 4 个格子）：抽 20 栋对卫星图全是矮楼（4 栋已拆）→ 按 CNBH×1.3 估，夹在 3～7 层
    #   ② 同组塔楼规则要往上拉的，CNBH < 20 米就不拉（莲花那栋 47→89 退回）
    CN = {}
    cp = os.path.join(ROOT, 'raw', 'cnbh', 'bld_cnbh.json')
    if os.path.exists(cp):
        for ck, i, h0, med, p90, n in json.load(open(cp)): CN[(ck, i)] = (h0, med, n)
    ncn = collections.Counter()
    for k in range(len(B)):
        r = CN.get((B[k]['ck'], B[k]['i']))
        if not r or abs(r[0] - H[k]) > .06 or r[1] <= 0 or skip[k] and typ[k] != '': continue
        if skip[k]: continue
        if typ[k] == 'T' and newH[k] > H[k] and r[1] < 20: newH[k] = H[k]; typ[k] = ''; ncn['塔楼不拉'] += 1
        elif H[k] >= 45 and r[1] <= 15 and r[2] >= 4: newH[k] = min(lv2h(7), max(lv2h(3), r[1] * 1.3)); typ[k] = 'C'; ncn['猜高压回'] += 1
    print('CNBH', dict(ncn), '（没有 raw/cnbh/bld_cnbh.json 就跳过）' if not CN else '')
    # 地标：维基百科「厦门摩天大楼列表」「List of tallest buildings in Xiamen」的实测高度，按名字对上数据里的楼
    LM = json.load(open(os.path.join(os.path.dirname(__file__), 'landmark_heights.json'), encoding='utf-8'))['items']
    for it in LM:
        if it.get('apply') != 1: continue
        hit = [k for k in near_pt(it['x'], it['z'], it.get('r', 40)) if it['match'] in (B[k]['b'].get('n') or '')]
        for k in hit: newH[k] = it['h']; typ[k] = 'L'
        print('地标', it['name'], it['h'], '对上', len(hit), '栋')
    # 可疑
    sus = collections.defaultdict(list)
    RT = STRtree(ROAD) if ROAD else None
    WT = STRtree(WATER) if WATER else None
    for k, p in enumerate(pgs):
        a = area[k]
        if a < 25 and H[k] > 8: sus['tiny'].append(k)   # 小于 25 m² 又高过 8 米（岗亭、车棚这类矮的不算）
        L, Wd, _ = SH[k]
        if Wd < 4 and H[k] > 15: sus['thin'].append(k)
        if RT is not None:
            ia = sum(p.intersection(ROAD[j]).area for j in RT.query(p))
            if ia > .2 * a: sus['road'].append(k)
        if WT is not None:
            ia = sum(p.intersection(WATER[j]).area for j in WT.query(p))
            if ia > .3 * a: sus['water'].append(k)
        for j in T.query(p):
            if j <= k: continue
            q = pgs[j]
            ia = p.intersection(q).area
            if ia > .3 * min(a, area[j]): sus['overlap'].append((k, int(j)))
    # 乱建处理（总策划批过，见 tools/v2/bld_review.json）：-1 = 删
    RV = json.load(open(os.path.join(os.path.dirname(__file__), 'bld_review.json'), encoding='utf-8'))
    key = {(x['ck'], x['i']): k for k, x in enumerate(B)}
    incamp = lambda k: campT is not None and any(camp[j].contains(Point(*cen[k])) for j in campT.query(Point(*cen[k])))
    nd = collections.Counter()
    for k in sus['tiny']:
        if not incamp(k) and newH[k] > 4: newH[k] = 4.0; typ[k] = typ[k] or 'S'; nd['tiny压4米'] += 1
    for k in sus['thin']:
        if not incamp(k) and not (B[k]['b'].get('n') or ''): newH[k] = -1; typ[k] = 'D'; nd['thin删'] += 1
    for ck, i, h0 in RV['water_del'] + RV['overlap_del']:
        k = key.get((ck, i))
        if k is not None and abs(H[k] - h0) < .06: newH[k] = -1; typ[k] = 'D'; nd['水上/重叠删'] += 1
    for ck, i, h0, why in RV.get('manual_del', []):
        k = key.get((ck, i))
        if k is not None and abs(H[k] - h0) < .06: newH[k] = -1; typ[k] = 'D'; nd['人工删'] += 1
    for ck, i, h0, h1, why in RV.get('manual_h', []):
        k = key.get((ck, i))
        if k is not None and abs(H[k] - h0) < .06: newH[k] = h1; typ[k] = 'M'; nd['人工核高'] += 1
    print('乱建处理', dict(nd))
    # 统计
    ct = collections.Counter(typ)
    print('类型', {k or '不动': v for k, v in ct.items()})
    ch = np.abs(newH - H) > .5
    print('改高度', int(ch.sum()), '栋；', {t: int(((np.array(typ) == t) & ch).sum()) for t in ('V', 'Vo', 'O', 'T', 'L', 'S', 'D', 'C', 'M')})
    for t in ('V', 'Vo', 'O', 'T'):
        m = np.array(typ) == t
        if m.any(): print(t, '改前高度 分位 10/50/90', np.percentile(H[m], [10, 50, 90]).round(1).tolist(), '改后', np.percentile(newH[m], [10, 50, 90]).round(1).tolist())
    print('可疑', {k: len(v) for k, v in sus.items()})
    out = {'note': '地编 bld_audit.py 输出：楼高校核 + 乱建清单（只读，未改数据）', 'rule': RULE, 'floor': FLOOR, 'base': BASE,
           'change': [[B[k]['ck'], B[k]['i'], round(float(H[k]), 1), round(float(newH[k]), 1), typ[k], [round(cen[k][0]), round(cen[k][1])]] for k in np.nonzero(ch)[0]],
           'sus': {kk: ([[B[a]['ck'], B[a]['i'], [round(cen[a][0]), round(cen[a][1])], round(float(area[a])), round(float(H[a]), 1)] for a in v] if kk != 'overlap'
                        else [[B[a]['ck'], B[a]['i'], B[b]['ck'], B[b]['i'], [round(cen[a][0]), round(cen[a][1])]] for a, b in v]) for kk, v in sus.items()}}
    json.dump(out, open(os.path.join(ROOT, 'raw', 'bld_audit.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    print('写出 raw/bld_audit.json')
    # 给游戏用的补丁：数据块 → [[楼序号, 原高, 新高]]；city_hfix.js 读进来，原高对得上才改（数据重建过就不乱改）
    P = collections.defaultdict(list)
    for k in np.nonzero(ch)[0]: P[B[k]['ck']].append([B[k]['i'], round(float(H[k]), 1), round(float(newH[k]), 1)])
    # 补楼（tools/v2/bld_add.json）：数据块 → 楼对象，city.js 读块时接在后面
    G = W['grid']; GI = np.fromfile(os.path.join(DATA, G['bin']), dtype='<i2').reshape(G['nz'], G['nx']) / 10
    def gnd(x, z):
        i = min(G['nx'] - 1, max(0, round((x - G['x0']) / G['cell']))); j = min(G['nz'] - 1, max(0, round((z - G['z0']) / G['cell'])))
        return float(GI[j, i])
    A = collections.defaultdict(list)
    for it in json.load(open(os.path.join(os.path.dirname(__file__), 'bld_add.json'), encoding='utf-8'))['items']:
        pg = Polygon(it['p']); ext = [list(q) for q in pg.exterior.coords][:-1]
        if not pg.exterior.is_ccw: ext = ext[::-1]
        c = pg.centroid
        if it.get('auto') and gnd(c.x, c.y) < .5: nsea = locals().get('nsea', 0) + 1; continue   # 自动补的楼落在游戏的海里（北边界外地形网格没有陆地）不要
        A[f"{math.floor(c.x / W['chunk'])}_{math.floor(c.y / W['chunk'])}"].append({'p': [[round(x, 1), round(z, 1)] for x, z in ext], 'h': it['h'], 's': STY.index(it['s']),
            'g': round(min(gnd(x, z) for x, z in ext), 2), 'k': .5, 'n': it['name'], 'f': []})
        if it['s'] == 'villa':                          # 坡屋顶（同 build_world.py：轮廓接近矩形才盖）
            mr = pg.minimum_rotated_rectangle
            if pg.area / max(mr.area, 1) > .78:
                rc = list(mr.exterior.coords); e1, e2 = (rc[1][0] - rc[0][0], rc[1][1] - rc[0][1]), (rc[2][0] - rc[1][0], rc[2][1] - rc[1][1])
                A[f"{math.floor(c.x / W['chunk'])}_{math.floor(c.y / W['chunk'])}"][-1]['r'] = [round(mr.centroid.x, 2), round(mr.centroid.y, 2), round(math.hypot(*e1), 2), round(math.hypot(*e2), 2), round(math.atan2(e1[1], e1[0]), 4)]
    print('补楼', sum(len(v) for v in A.values()), '栋', {k: len(v) for k, v in A.items()})
    json.dump({'note': '楼高校核补丁（tools/v2/bld_audit.py 生成，地编 12-11）', 'c': P, 'add': A}, open(os.path.join(DATA, 'hfix.json'), 'w', encoding='utf-8'), separators=(',', ':'))
    print('写出 v2/data/hfix.json', len(P), '块')


if __name__ == '__main__':
    main()
