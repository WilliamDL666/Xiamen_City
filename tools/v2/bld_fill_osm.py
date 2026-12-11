"""会展北空块补楼（地编 2026-12-11，总策划：CNBH 来之前先按 OSM 轮廓 + 规则高度补）

GBFP 原始数据在会展北（数据块 36～41 / −16～−13）整片没楼；北边界那一排（j = −32 和 27_−31）也空着。
不补：鹭江宾馆（鹭江道骑楼段另有处理）、会展中心（单独建模）、望湖塔、东渡和零星一两栋来历不明的。这里把本地 OSM 福建包里落在这些空块的楼轮廓取出来，
按楼的类型给规则高度，写进 tools/v2/bld_add.json（auto=1 的条目每次重写，手工条目不动）。之后跑 bld_audit.py 生成 hfix.json。
  python tools/v2/bld_fill_osm.py raw/empty_osm.json
raw/empty_osm.json 由 osmium 从 raw/osm_north/fujian-latest.osm.pbf 取（空块里 building=* 的闭合 way）。
规则（CNBH 到了再按实测改）：
  禅院 / 寺 11 米（寺庙样式）；hospital 24 米；industrial 12 米；detached 别墅 3 层；apartments 占地 ≥ 250 m² 18～33 层，小的 6 层；
  commercial / hotel / 名字带酒店：占地 ≤ 4000 m² 当塔楼 60～100 米，更大的当裙楼 24 米；
  yes：≥ 6000 m² 24 米，300～6000 m² 18 米，小的 7 米
跳过：已单独建模的（海峡大剧院）、bld_add.json 里手工补过的（建发国际、中航紫金）、超过 20% 压在车道/人行道上的
"""
import json, math, os, sys, hashlib
from shapely.geometry import Polygon

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
ADD = os.path.join(os.path.dirname(__file__), 'bld_add.json')
SKIP_ID = {1130611208, 488160152, 1331600300, 1331600303}       # 海峡大剧院（tripo theatre）、手工补过的


def hsh(k): return int(hashlib.md5(str(k).encode()).hexdigest()[:8], 16) / 0xffffffff


def main(src):
    O = json.load(open(src, encoding='utf-8'))
    A = json.load(open(ADD, encoding='utf-8'))
    manual = [it for it in A['items'] if not it.get('auto')]
    MP = [Polygon(it['p']).buffer(0) for it in manual]
    roads = {}
    # 全城车道中心线（street.json lanes）：楼轮廓里落进车道点（2 米一探）就不补 —— 只查本块路面多边形会漏掉跨块的路（v746 原石滩酒店压在路上成了空气墙）
    import shapely, numpy as np
    from shapely.strtree import STRtree
    LP = []
    for l in json.load(open(os.path.join(ROOT, 'v2', 'data', 'street.json'), encoding='utf-8'))['lanes']:
        p = l['p']
        for k in range(len(p)):
            LP.append(p[k])
            if k + 1 < len(p): LP.append(((p[k][0] + p[k + 1][0]) / 2, (p[k][1] + p[k + 1][1]) / 2))
    LP = np.array(LP); LT = STRtree(shapely.points(LP[:, 0], LP[:, 1]))
    out, sk = [], {'模型/手工': 0, '压路': 0}
    for o in O:
        i, j = map(int, o['ck'].split('_'))
        if not ((36 <= i <= 41 and -16 <= j <= -13) or j == -32 or o['ck'] == '27_-31'): continue   # 会展北 + 北边界那一排（总策划批）
        if o['id'] in SKIP_ID: sk['模型/手工'] += 1; continue
        pg = Polygon(o['p']).buffer(0)
        if pg.is_empty or pg.area < 14: continue
        if any(pg.intersection(m).area > .3 * pg.area for m in MP): sk['模型/手工'] += 1; continue
        if o['ck'] not in roads:
            c = json.load(open(os.path.join(ROOT, 'v2', 'data', 'c', o['ck'] + '.json'), encoding='utf-8'))
            rr = []
            for k in ('car', 'side'):
                for r in c.get(k, []):
                    try: rr.append((Polygon(r[0], r[1:]) if isinstance(r[0][0], list) else Polygon(r)).buffer(0))
                    except Exception: pass
            roads[o['ck']] = rr
        if sum(pg.intersection(r).area for r in roads[o['ck']]) > .2 * pg.area: sk['压路'] += 1; continue
        if len(LT.query(pg.buffer(1.5), predicate='contains')): sk['压车道'] = sk.get('压车道', 0) + 1; continue
        t = o['t']; b = t['building']; a = pg.area; n = t.get('name', ''); hh = hsh(o['id'])
        if '禅院' in n or '寺' in n: h, s = 11, 'temple'
        elif b == 'hospital': h, s = 24, 'mid'
        elif b == 'industrial': h, s = 12, 'low'
        elif b == 'detached': h, s = 3 * 3 + 1.5, 'villa'
        elif b == 'apartments': h, s = ((18 + round(hh * 15)) * 3 + 1.5, 'res') if a >= 250 else (6 * 3 + 1.5, 'mid')
        elif b in ('commercial', 'hotel') or '酒店' in n: h, s = (60 + round(hh * 40), 'office') if a <= 4000 else (24, 'mid')
        else: h, s = (24, 'mid') if a >= 6000 else ((18, 'mid') if a >= 300 else (7, 'low'))
        out.append({'name': n or f'OSM {o["id"]}', 'src': f'OSM way {o["id"]} building={b}；高度按规则（CNBH 到了再改）', 'p': [list(q) for q in pg.simplify(.45).exterior.coords][:-1],
                    'h': round(h, 1), 's': s, 'auto': 1})
    A['items'] = manual + out
    json.dump(A, open(ADD, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    import collections
    print('补', len(out), '栋', dict(collections.Counter(x['s'] for x in out)), '跳过', sk)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'raw', 'empty_osm.json'))
