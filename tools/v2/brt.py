# BRT 高架专用道路线（生图建模 2026-11-30，汽车第二批）：给 street.js 跑 BRT 快速公交用
# 依据：OSM 里厦门 BRT 高架是 highway=service + service=bus + bridge=viaduct（bus=designated，layer=2）；
#       build_world.py 已经把它们当成车行高架桥面放进 world.json 的 decks（宽 5.2 米、离地约 14.6 米），这里按几何把对应的桥面找出来
# 输出 v2/data/brt.json：{routes: [{p: [[x, z, y]...]}]}；每幅桥面双向通行（OSM oneway=no），street.js 里车靠右、离桥面中线 1.3 米
import json, math, os
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
LAT0, LON0 = 24.443, 118.090
KX, KY = math.cos(math.radians(LAT0)) * 111320, 110574
P = lambda lon, lat: ((lon - LON0) * KX, -(lat - LAT0) * KY)
els = json.load(open(os.path.join(ROOT, 'raw', 'osm3', 'osm.json'), encoding='utf-8'))['elements']
bus = [e for e in els if e['type'] == 'way' and 'geometry' in e and e.get('tags', {}).get('service') == 'bus' and e['tags'].get('bridge') == 'viaduct']
W = json.load(open(os.path.join(ROOT, 'v2', 'data', 'world.json'), encoding='utf-8'))
decks = W['decks']
pick = set()
for w in bus:
    pts = [P(g['lon'], g['lat']) for g in w['geometry']]
    best = None
    for i, d in enumerate(decks):
        if d['k'] != 'car': continue
        smp = pts[::max(1, len(pts) // 8)]
        s = sum(min(math.hypot(x - q[0], z - q[1]) for q in d['p']) for x, z in smp) / len(smp)
        if best is None or s < best[0]: best = (s, i)
    if best[0] < 3: pick.add(best[1])
L = lambda p: sum(math.hypot(p[k + 1][0] - p[k][0], p[k + 1][1] - p[k][1]) for k in range(len(p) - 1))
routes = [{'i': i, 'p': [[round(q[0], 1), round(q[1], 1), round(q[2], 2)] for q in decks[i]['p']]} for i in sorted(pick) if L(decks[i]['p']) > 150]
for r in routes: r['len'] = round(L(r['p']))
out = {'note': 'BRT 高架专用道（tools/v2/brt.py 从 OSM service=bus 高架 + world.json decks 匹配）；每幅桥面双向（OSM oneway=no，5.2 米宽），车靠右走、离中线 1.3 米', 'routes': [{'p': r['p']} for r in routes]}
json.dump(out, open(os.path.join(ROOT, 'v2', 'data', 'brt.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('BRT 桥面', sorted(pick), '线路', [(r['i'], r['len']) for r in routes])
