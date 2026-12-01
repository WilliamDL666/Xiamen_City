# 检查：树冠和桥面（高架、匝道、天桥）相交的有多少棵（地编 高架返修，2026-11-30）
# 树冠按 city.js 的玩具树估：水平半径 3.0×s、从离地 2.6×s 到 9.0×s（s = 树的缩放，林地树再 ×1.1）；地面统一 2 米（见地编-交接.md）
# 桥面板：桥面高 y 往下 1.4 米（桥身）到往上 1.1 米（护栏）；水平方向离桥中线 < 半宽 + 树冠半径 就算碰到
# 规则（--rule）：
#   old  v=363～371：离地不到 14 米的桥面底下、桥边 3 米内不长树
#   new  v=372 起：任何桥面投影外扩 3 米再加树冠半径内都不长树，不管桥多高（和 landmarks.js 的 ctx.noTree 一样）
import json, math, glob, os, sys
from shapely.geometry import LineString, Point
from shapely.strtree import STRtree
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'v2', 'data')
W = json.load(open(os.path.join(R, 'world.json'), encoding='utf8'))
G = 2.0
segs = []
for d in W['decks']:
    p = d['p']
    for k in range(len(p) - 1):
        segs.append((LineString([p[k][:2], p[k + 1][:2]]), p[k][2], p[k + 1][2], d['w'] / 2))
T = STRtree([s[0] for s in segs])
def deck_y(s, x, z):
    ln, y0, y1 = s[0], s[1], s[2]; t = ln.project(Point(x, z), normalized=True); return y0 + (y1 - y0) * t
def removed(rule, x, z, sc):
    for i in T.query(Point(x, z).buffer(30)):
        s = segs[i]; d = s[0].distance(Point(x, z))
        if rule == 'old' and d <= s[3] + 3 and deck_y(s, x, z) - G < 14: return True
        if rule == 'new' and d <= s[3] + 3 + 3.0 * sc: return True
    return False
def hits(x, z, sc):
    r, y0, y1 = 3.0 * sc, G + 2.6 * sc, G + 9.0 * sc
    for i in T.query(Point(x, z).buffer(r + 10)):
        s = segs[i]
        if s[0].distance(Point(x, z)) >= s[3] + r: continue
        y = deck_y(s, x, z)
        if y1 > y - 1.4 and y0 < y + 1.1: return True
    return False
for rule in sys.argv[1:] or ['old', 'new']:
    n = cut = bad = 0; ex = []
    for f in glob.glob(os.path.join(R, 'c', '*.json')):
        for t in json.load(open(f, encoding='utf8')).get('t', []):
            x, z, ty, s = t[0], t[1], t[2], t[3] * (1.1 if t[2] == 0 else 1); n += 1
            if removed(rule, x, z, s): cut += 1; continue
            if hits(x, z, s): bad += 1; ex.append((round(x), round(z)))
    print(f'规则 {rule}：全城 {n} 棵树，桥边不种 {cut} 棵，树冠和桥面相交 {bad} 棵', ex[:8])
