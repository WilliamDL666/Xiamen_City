# 高架桥面 ↔ OSM 原始数据对照表（地编 高架普查，2026-12-01）
# world.json 的 decks 只有几何、宽度、layer，没有路名；这里按首尾点把每条桥面对回 raw/osm3/osm.json 的 way，
# 记下 OSM 编号、路名、ref、等级、layer、oneway、bridge、service，以及首尾 OSM 节点（看两条桥面是不是真的接在一起）
# 输出 v2/data/deck_meta.json：[{id, nm, ref, hw, layer, one, br, svc, n0, n1, nodes, ln（OSM lanes，没有为 0）}, ...]，和 world.json decks 一一对应
# 用法：python tools/v2/deck_meta.py   （需要本机 raw/osm_north/osm.json：osm3 + 2026-12-10 北扩那一条，osm3 的部分原样）
import json, math, os
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
LAT0, LON0 = 24.443, 118.090
KX, KY = math.cos(math.radians(LAT0)) * 111320, 110574
P = lambda lon, lat: ((lon - LON0) * KX, -(lat - LAT0) * KY)
els = json.load(open(os.path.join(ROOT, 'raw', 'osm_north', 'osm.json'), encoding='utf-8'))['elements']
W = json.load(open(os.path.join(ROOT, 'v2', 'data', 'world.json'), encoding='utf-8'))
ways = [e for e in els if e['type'] == 'way' and 'geometry' in e and 'highway' in e.get('tags', {})]
idx = {}
for w in ways:
    g = w['geometry']; a = P(g[0]['lon'], g[0]['lat']); b = P(g[-1]['lon'], g[-1]['lat'])
    idx.setdefault((round(a[0]), round(a[1]), round(b[0]), round(b[1])), []).append(w)
idx1 = {}
for w in ways:
    for q in (w['geometry'][0], w['geometry'][-1]):
        x, z = P(q['lon'], q['lat']); idx1.setdefault((round(x), round(z)), []).append(w)
def segd(o, G):
    best = 1e9
    for k in range(len(G) - 1):
        (ax, az), (bx, bz) = G[k], G[k + 1]; dx, dz = bx - ax, bz - az; l2 = dx * dx + dz * dz or 1
        t = max(0, min(1, ((o[0] - ax) * dx + (o[1] - az) * dz) / l2)); best = min(best, math.hypot(ax + dx * t - o[0], az + dz * t - o[1]))
    return best
out, miss = [], 0
for i, d in enumerate(W['decks']):
    a, b = d['p'][0], d['p'][-1]; hit = None
    for dx in (-1, 0, 1):
        for dz in (-1, 0, 1):
            for w in idx.get((round(a[0]) + dx, round(a[1]) + dz, round(b[0]), round(b[1])), []) + [w for ex in (-1, 0, 1) for ez in (-1, 0, 1) for w in idx.get((round(a[0]) + dx, round(a[1]) + dz, round(b[0]) + ex, round(b[1]) + ez), [])]:
                g = w['geometry']; q0 = P(g[0]['lon'], g[0]['lat']); q1 = P(g[-1]['lon'], g[-1]['lat'])
                if math.hypot(q0[0] - a[0], q0[1] - a[1]) < .3 and math.hypot(q1[0] - b[0], q1[1] - b[1]) < .3: hit = w
    if not hit:   # 2026-12-10 北扩返修：在北缘护岸线裁短的桥面，只有一头对得上 OSM 端点 → 另一头落在这条路的折线上（1 米内）也算
        for e in (a, b):
            for dx in (-1, 0, 1):
                for dz in (-1, 0, 1):
                    for w in idx1.get((round(e[0]) + dx, round(e[1]) + dz), []):
                        G = [P(q['lon'], q['lat']) for q in w['geometry']]; o = b if e is a else a
                        if min(math.hypot(G[k][0] - e[0], G[k][1] - e[1]) for k in (0, -1)) < .3 and segd(o, G) < 1: hit = hit or w
    if not hit: miss += 1; out.append(None); continue
    t = hit['tags']
    out.append({'id': hit['id'], 'nm': t.get('name', ''), 'ref': t.get('ref', ''), 'hw': t.get('highway'), 'layer': t.get('layer', ''), 'one': t.get('oneway', ''),
                'br': t.get('bridge', ''), 'svc': t.get('service', ''), 'n0': hit['nodes'][0], 'n1': hit['nodes'][-1], 'nodes': len(hit['nodes']),
                'ln': int(t['lanes']) if str(t.get('lanes', '')).isdigit() else 0})   # 地编 2026-12-03：OSM lanes（高架标准断面用）
json.dump(out, open(os.path.join(ROOT, 'v2', 'data', 'deck_meta.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('桥面', len(out), '对不上', miss)
