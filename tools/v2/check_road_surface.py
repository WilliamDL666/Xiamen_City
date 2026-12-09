# 路面检查（地编 2026-12-10，总策划：路面不凹不错不缝、标线连续）
# 用法：python tools/v2/check_road_surface.py   → 打印各类问题的数量和最严重的几处坐标
#   1. 海堤内侧 5 米石板步道（landmarks.js「沿岸步道板」）压到车行道上的地方（截图里路面上的褐色块）
import json, glob, math, os, sys
from shapely.geometry import Polygon, box
from shapely.ops import unary_union
from shapely.strtree import STRtree
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
D = os.path.join(ROOT, 'v2', 'data')
J = lambda p: json.load(open(p, encoding='utf-8'))
W = J(os.path.join(D, 'world.json'))
car = []
for f in glob.glob(os.path.join(D, 'c', '*.json')):
    for rg in J(f)['car']:
        try:
            g = Polygon(rg[0], rg[1:])
            car.append(g if g.is_valid else g.buffer(0))
        except Exception:
            pass
tree = STRtree(car)
bad = []
for li, line in enumerate(W['coast']):
    for k in range(len(line) - 1):
        (ax, az), (bx, bz) = line[k][:2], line[k + 1][:2]
        L = math.hypot(bx - ax, bz - az)
        if L < .01:
            continue
        nx, nz = (bz - az) / L, -(bx - ax) / L      # 陆地一侧（和 landmarks.js landSide 一样）
        q = Polygon([(ax, az), (bx, bz), (bx + nx * 5, bz + nz * 5), (ax + nx * 5, az + nz * 5)])
        a = sum(q.intersection(car[i]).area for i in tree.query(q))
        if a > .5:
            bad.append((round(a, 1), round((ax + bx) / 2, 1), round((az + bz) / 2, 1)))
bad.sort(reverse=True)
print(f'1. 石板步道压车行道：{len(bad)} 段，共 {sum(b[0] for b in bad):.0f} 平方米；最重的：', bad[:12])

# 2. 虚线在地块边界切开以后节奏接不接得上（city.js strip：实 3 米、空 6 米，周期 9 米）
#    同一条线切成两段，前一段末端的相位和后一段起点的相位差多少米（0 = 接上）；改前每段从 0 起算，改后照 city.js：边界切点 (x + z) 模 9 定相位
CH = 256
plen = lambda p: sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(p, p[1:]))
onB = lambda q: abs(q[0] - round(q[0] / CH) * CH) < .03 or abs(q[1] - round(q[1] / CH) * CH) < .03
fB = lambda q: (q[0] + q[1]) % 9
def phase(p):
    """返回 (起点相位, 周期系数)，和 city.js 一样"""
    L, s_, e_ = plen(p), p[0], p[-1]
    if onB(s_) and onB(e_) and L > 30:
        d = (fB(e_) - fB(s_)) % 9
        return fB(s_), (d + 9 * max(1, round((L - d) / 9))) / L
    if onB(s_):
        return fB(s_), 1
    if onB(e_):
        return (fB(e_) - L) % 9, 1
    k = 0
    while k < len(p) - 2 and math.hypot(p[k + 1][0] - p[k][0], p[k + 1][1] - p[k][1]) < .5:
        k += 1
    dx, dz = p[k + 1][0] - p[k][0], p[k + 1][1] - p[k][1]
    return ((p[0][0] * dx + p[0][1] * dz) / (math.hypot(dx, dz) or 1)) % 9, 1
ends = {}
for f in glob.glob(os.path.join(D, 'c', '*.json')):
    for p in J(f)['mk'].get('d', []):
        if len(p) > 1 and plen(p) > .5:
            ends.setdefault((round(p[0][0]), round(p[0][1])), []).append(p)
cd = lambda a: min(a % 9, 9 - a % 9)
mis_old, mis_new, worst = [], [], []
for f in glob.glob(os.path.join(D, 'c', '*.json')):
    for p in J(f)['mk'].get('d', []):
        if len(p) < 2 or not onB(p[-1]):
            continue
        for q in ends.get((round(p[-1][0]), round(p[-1][1])), []):
            if q is p or math.hypot(q[0][0] - p[-1][0], q[0][1] - p[-1][1]) > .1:
                continue
            L = plen(p)
            a0, sa = phase(p)
            b0, _ = phase(q)
            mis_old.append(cd(L))
            m = cd(a0 + L * sa - b0)
            mis_new.append(m)
            if m > .3:
                worst.append((round(m, 2), p[-1]))
ok = lambda m: sum(1 for v in m if v < .3)
print(f'2. 块边界接着的虚线 {len(mis_old)} 处：改前节奏接上 {ok(mis_old)}、平均错开 {sum(mis_old) / max(1, len(mis_old)):.2f} 米；改后接上 {ok(mis_new)}、平均错开 {sum(mis_new) / max(1, len(mis_new)):.2f} 米', sorted(worst, reverse=True)[:5])
