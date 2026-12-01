# 夜景轮廓灯带的数据（生图建模 2026-12-01）：从城市块数据里挑出高楼（≥ 70 米），从 world.json 里挑出高架 / 桥面（平均离地 > 8 米）
# 输出 v2/data/night_outline.json：{b: [[x0,z0,x1,z1,...], g, h], d: [[x,z,y, x,z,y, ...], w]}，坐标保留 1 位小数
# 用法：python tools/v2/night_outline.py
import json, glob, os, statistics
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
V2 = os.path.join(ROOT, 'v2')
seen, B = set(), []
for f in glob.glob(os.path.join(V2, 'data', 'c', '*.json')):
    for b in json.load(open(f, encoding='utf-8')).get('b', []):
        if b['h'] < 50 or len(b['p']) < 3 or len(b['p']) > 24: continue
        k = (round(b['p'][0][0], 1), round(b['p'][0][1], 1))
        if k in seen: continue
        seen.add(k)
        B.append([[round(v, 1) for q in b['p'] for v in q], round(b.get('g', 2), 2), round(b['h'], 1)])
W = json.load(open(os.path.join(V2, 'data', 'world.json'), encoding='utf-8'))
D = []
for e in W['decks']:
    if statistics.mean(p[2] for p in e['p']) <= 8 or len(e['p']) < 2: continue
    D.append([[round(v, 1) for p in e['p'] for v in p], round(e.get('w', 8), 1)])
json.dump({'b': B, 'd': D}, open(os.path.join(V2, 'data', 'night_outline.json'), 'w', encoding='utf-8'), separators=(',', ':'))
print('高楼', len(B), '桥面', len(D))
