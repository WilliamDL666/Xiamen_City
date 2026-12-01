# 取桥面上某处的位置/朝向（截图摆车用）：python deck_at.py 编号 比例 偏移
import json, math, sys, os
W = json.load(open(os.path.join(os.path.dirname(__file__), '..', '..', 'v2', 'data', 'world.json'), encoding='utf8'))
def at(i, f, off):
    p = W['decks'][i]['p']; Ls = [0]
    for k in range(len(p) - 1): Ls.append(Ls[-1] + math.hypot(p[k + 1][0] - p[k][0], p[k + 1][1] - p[k][1]))
    s = Ls[-1] * f; k = 0
    while k < len(p) - 2 and Ls[k + 1] < s: k += 1
    t = (s - Ls[k]) / ((Ls[k + 1] - Ls[k]) or 1); x = p[k][0] + (p[k + 1][0] - p[k][0]) * t; z = p[k][1] + (p[k + 1][1] - p[k][1]) * t; y = p[k][2] + (p[k + 1][2] - p[k][2]) * t
    dx = p[k + 1][0] - p[k][0]; dz = p[k + 1][1] - p[k][1]; l = math.hypot(dx, dz); nx, nz = -dz / l, dx / l
    return [round(x - nx * off, 1), round(z - nz * off, 1), round(y, 2), round(math.atan2(dx, dz), 3)]
for a in sys.argv[1:]:
    i, f, o = a.split(','); print(a, at(int(i), float(f), float(o)))
