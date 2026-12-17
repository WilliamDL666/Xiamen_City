# 地形格子的小修（地编 2026-12-18）：高架落地处的地形太陡，削缓几格。数值是改成多少米，重跑不会叠加。
# 用法：python tools/v2/grid_fix.py [写]   不带「写」只看附近每条车道的地面高度和最大坡，改前 → 改后
import json, array, math, sys
W = json.load(open('v2/data/world.json', encoding='utf-8')); G = W['grid']; F = 'v2/data/' + G['bin']; H = array.array('h', open(F, 'rb').read())
# (4357,-6303) 匝道坡脚：地面在 10 米里从 8.4 跳到 13.7，匝道跟着折出 30% 的坡。内侧两格降半米、外侧两格抬一点，旁边主路基本不动
FIX = {(4360, -6300): 13.0, (4360, -6310): 13.1, (4350, -6300): 10.4, (4350, -6310): 8.8,
  # (4437,-6694) 匝道翻过的土包：削低 1～3 米，匝道不用先爬上去再猛降
  (4430, -6700): 19.6, (4440, -6700): 19.3, (4430, -6690): 20.6, (4440, -6690): 20.4, (4430, -6710): 18.0, (4440, -6710): 17.0, (4420, -6710): 18.2, (4420, -6720): 17.0, (4420, -6700): 19.9}
k = lambda x, z: round((z - G['z0']) / G['cell']) * G['nx'] + round((x - G['x0']) / G['cell'])
N = array.array('h', H)
for (x, z), v in FIX.items(): N[k(x, z)] = round(v * 10)
def g(A, x, z):
    i = (x - G['x0']) / G['cell']; j = (z - G['z0']) / G['cell']; a, b = int(i), int(j); u, v = i - a, j - b; q = b * G['nx'] + a; n = G['nx']
    return ((A[q] * (1 - u) + A[q + 1] * u) * (1 - v) + (A[q + n] * (1 - u) + A[q + n + 1] * u) * v) / 10
for c, l in enumerate(json.load(open('v2/data/street.json', encoding='utf-8'))['lanes']):
    p = [q for q in l['p'] if any(abs(q[0] - x) < 12 and abs(q[1] - z) < 12 for x, z in FIX)]
    if len(p) < 2: continue
    s = lambda A: max(abs(g(A, *a[:2]) - g(A, *b[:2])) / max(1, math.dist(a[:2], b[:2])) for a, b in zip(p, p[1:]))
    m = max(abs(g(H, *q[:2]) - g(N, *q[:2])) for q in p); print('车道', c, '地面最多降', round(m, 2), '最大坡', f'{s(H):.0%} → {s(N):.0%}')
n = 0
for f in {(int(x // 256), int(z // 256)) for x, z in FIX}:
    try: d = json.load(open(f'v2/data/c/{f[0]}_{f[1]}.json', encoding='utf-8'))
    except OSError: continue
    n += sum(any(abs(q[0] - x) < 12 and abs(q[1] - z) < 12 for q in b['p'] for x, z in FIX) for b in d['b'])
print('附近的楼', n)
if '写' in sys.argv: open(F, 'wb').write(N.tobytes()); print('写好')
