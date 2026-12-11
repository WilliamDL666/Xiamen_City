# 嘉庚楼群（生图建模 2026-12-11，厦大精修第 ② 批）
# 依据：Esri 卫星图（芙蓉湖西岸一条斜着的脊线串起五栋楼：中间高耸的颂恩楼，南北各两栋长条翼楼，楼之间有连廊；
#   屋顶全是橙红瓦，翼楼正中有一块凸起的歇山，墙是浅色石材；颂恩楼东面正对一大片广场和芙蓉湖）
#   位置、朝向照卫星图量（OSM 156122776 的轮廓和图对不上，只拿来对大致范围）
# 每栋一个 GLB，自带位置（assets/xmu/jg_<key>.json）；连廊放在北边那栋的 GLB 里
# 用法：blender -b -P tools/v2/bld/xmu/b_jiageng.py [-- norender]
import os, sys, json, math
sys.path.insert(0, os.path.dirname(__file__))
import jg
from jg import m, windows, band, pilasters, balustrade, roof_xieshan, roof_hip, lib
from lib import box, mat

F = -0.4014                       # 长轴方向（卫星图量：从 +x 往 +z 转 23°）
B = {                             # 世界坐标中心（卫星图量）
    'a': (279.5, 260.0), 'b': (256.0, 299.0), 'songen': (221.0, 341.0), 'c': (211.0, 398.0), 'd': (200.0, 444.0)}
ORDER = ['a', 'b', 'songen', 'c', 'd']
FH, PL = 3.6, .6
COLL = []                         # 碰撞多边形（游戏本地 [lx, lz]）；连廊不挡人

def setup():
    lib.reset()
    lib.OUT_GLB = os.path.join(lib.ROOT, 'assets', 'xmu'); lib.OUT_IMG = os.path.join(lib.ROOT, 'docs', 'img', 'xmu')
    jg.M.clear(); COLL.clear()
    for k in ('stone', 'glass', 'tile2', 'brick'): lib.bevel(m(k), 0)
    return mat('jg_soffit', '#8f8676', .9)

def local(key, X, Z):
    """世界 (X, Z) → 这栋楼的 Blender 本地 (x, y)"""
    cx, cz = B[key]; dx, dz = X - cx, Z - cz; c, s = math.cos(F), math.sin(F)
    return dx * c - dz * s, -(dx * s + dz * c)

def walls(x0, x1, y0, y1, z0, nf, colw=3.3, front=True, back=True, ends=True, surround=True):
    BR, ST = m('brick'), m('stone')
    sides = []
    if front: sides.append(((x0, y0), (x1, y0), True))
    if back: sides.append(((x1, y1), (x0, y1), False))
    if ends: sides += [((x0, y1), (x0, y0), False), ((x1, y0), (x1, y1), False)]
    for a, b, fr in sides:
        L = math.dist(a, b)
        windows(a, b, z0, FH, nf, max(1, round(L / colw)), ww=1.3, wh=2.0, arch_top=True, sill=.8, frame=fr, surround=surround)
        for k in range(1, nf): band(a, b, z0 + FH * k - .05, BR, h=.3, out=.1)
        band(a, b, z0 + FH * nf - .4, ST, h=.45, out=.3)
        band(a, b, z0, m('granite2'), h=.35, out=.2)

def corridor(key, nxt, SOF):
    """到下一栋的连廊：两层高的空廊（白石柱 + 平顶 + 瓦檐）"""
    ST, TI = m('stone'), m('tile')
    x0, y0 = local(key, *B[key]); x1, y1 = local(key, *B[nxt])
    L = math.dist((x0, y0), (x1, y1)); rz = math.atan2(y1 - y0, x1 - x0); ux, uy = (x1 - x0) / L, (y1 - y0) / L
    mx, my = (x0 + x1) / 2, (y0 + y1) / 2; H = 7.4
    box(mx, my, 0, L, 4.2, PL, m('granite2'), rz=rz)
    box(mx, my, PL + H, L, 4.6, .45, ST, rz=rz)
    box(mx, my, PL + H + .45, L, 5.4, .25, TI, rz=rz)
    box(mx, my, PL + 3.6, L, 4.2, .25, ST, rz=rz)                         # 二层走道
    n = max(2, int(L / 3.6))
    for i in range(1, n):
        t = L * i / n - L / 2
        for sy in (-1, 1):
            jg.column(mx + ux * t - uy * sy * 1.9, my + uy * t + ux * sy * 1.9, PL, H, r=.2, seg=6)

def wing(key, SOF):
    G, ST, TI, TI2, BR = m('granite'), m('stone'), m('tile'), m('tile2'), m('brick')
    NF = 6; EV = PL + FH * NF; W, D = 28.0, 8.75; CW, CD = 11.0, 12.0
    box(0, 0, 0, W * 2 + 1, D * 2 + 1, PL, m('granite2'))
    COLL.extend([[[-W, -D], [W, -D], [W, D], [-W, D]], [[-CW, -CD], [CW, -CD], [CW, CD], [-CW, CD]]])
    box(0, 0, PL, W * 2, D * 2, EV - PL, G)
    walls(-W, -CW, -D, D, PL, NF); walls(CW, W, -D, D, PL, NF)
    roof_hip(-(W + CW) / 2, 0, W - CW + 1.2, D * 2, EV, 4.6, TI, TI2, ov=.9, soffit=SOF)
    roof_hip((W + CW) / 2, 0, W - CW + 1.2, D * 2, EV, 4.6, TI, TI2, ov=.9, soffit=SOF)
    # 正中凸起：高一层，前后凸出，歇山顶山花朝两边长面
    EC = EV + FH
    box(0, 0, PL, CW * 2, CD * 2, EC - PL, G)
    walls(-CW, CW, -CD, CD, PL, NF + 1, colw=3.0, ends=False)
    pilasters((-CW, -CD), (CW, -CD), PL, EC - .4, 6, ST, w=.5, out=.25)
    roof_xieshan(0, 0, CW * 2, CD * 2, EC, 7.0, TI, TI2, BR, ov=1.2, lift=.9, axis='y', soffit=SOF)
    # 两头入口：雨篷 + 门
    for sx in (-1, 1):
        box(sx * (W + .05), 0, PL, .12, 3.2, 3.2, m('wood'))
        box(sx * (W + 1.3), 0, PL + 3.6, 2.6, 5.0, .3, ST)
        for sy in (-1, 1): jg.column(sx * (W + 2.3), sy * 2.2, PL, 3.6, r=.22, seg=8)

def songen(SOF):
    G, G2, ST, TI, TI2, BR = m('granite'), m('granite2'), m('stone'), m('tile'), m('tile2'), m('brick')
    # 裙楼两层（42×36），塔楼 20 层（33×30），顶上大歇山；中间每五层一道挑檐
    box(0, 0, 0, 44, 38, PL, G2)
    COLL.append([[-21, -18], [21, -18], [21, 18], [-21, 18]])
    ZP = PL + FH * 2
    box(0, 0, PL, 42, 36, ZP - PL, G)
    walls(-21, 21, -18, 18, PL, 2, colw=3.5)
    roof_hip(0, 0, 42, 36, ZP, 1.6, TI, TI2, ov=1.0, soffit=SOF)
    NT = 20; FT = 3.9; ET = ZP + FT * NT
    box(0, 0, ZP, 33, 30, ET - ZP, G)
    for a, b in (((-16.5, -15), (16.5, -15)), ((16.5, 15), (-16.5, 15)), ((-16.5, 15), (-16.5, -15)), ((16.5, -15), (16.5, 15))):
        L = math.dist(a, b)
        windows(a, b, ZP, FT, NT, round(L / 3.4), ww=1.4, wh=2.3, frame=False, surround=False, arch_floors=(NT - 1,))
        pilasters(a, b, ZP, ET - .5, round(L / 6.8), ST, w=.7, out=.3)
        for k in range(5, NT, 5): band(a, b, ZP + FT * k - .1, BR, h=.5, out=.35)
        band(a, b, ET - .5, ST, h=.5, out=.4)
    for k in (5, 10, 15):            # 挑檐（小四坡瓦檐一圈）
        z = ZP + FT * k
        for a, b in (((-16.5, -15), (16.5, -15)), ((16.5, 15), (-16.5, 15)), ((-16.5, 15), (-16.5, -15)), ((16.5, -15), (16.5, 15))):
            band(a, b, z + .4, TI, h=.25, out=.9)
    # 顶上重檐：下层一圈四坡瓦檐，上面收进一层的顶楼（两层高），再盖大歇山——从地上看得出屋顶
    roof_hip(0, 0, 33, 30, ET, 4.0, TI, TI2, ov=2.0, soffit=SOF)
    E2 = ET + 2.6 + FT * 2
    box(0, 0, ET, 22, 19, E2 - ET, G)
    for a, b in (((-11, -9.5), (11, -9.5)), ((11, 9.5), (-11, 9.5)), ((-11, 9.5), (-11, -9.5)), ((11, -9.5), (11, 9.5))):
        windows(a, b, ET + 2.6, FT, 2, round(math.dist(a, b) / 3.2), ww=1.4, wh=2.4, arch_top=True, frame=False)
        band(a, b, E2 - .4, ST, h=.45, out=.3)
    roof_xieshan(0, 0, 22, 19, E2, 9.0, TI, TI2, BR, ov=1.8, lift=1.3, axis='y', soffit=SOF)
    # 东面（朝广场、芙蓉湖 = 本地 +x？）正门：门廊四柱
    for y in (-4.4, -1.5, 1.5, 4.4): jg.column(22.5, y, PL, 7.0, r=.4)
    box(22.5, 0, PL + 7.0, 4.0, 11.0, .5, ST)
    box(21.05, 0, PL, .12, 3.6, 3.8, m('wood'))
    for i in range(3): box(23.5 + i * .45, 0, 0, .45, 9.0, PL * (3 - i) / 3, G2)

for i, key in enumerate(ORDER):
    SOF = setup()
    songen(SOF) if key == 'songen' else wing(key, SOF)
    if i + 1 < len(ORDER): corridor(key, ORDER[i + 1], SOF)
    k = 'jg_' + key
    n = jg.finish(k)
    json.dump({'c': list(B[key]), 'face': F, 'coll': COLL}, open(os.path.join(lib.OUT_GLB, k + '.json'), 'w'), indent=1)
    print('TRIS', k, n, flush=True)
