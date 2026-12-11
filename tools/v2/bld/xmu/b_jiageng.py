# 嘉庚楼群（生图建模 2026-12-11，厦大精修第 ② 批）
# 依据：Esri 卫星图（芙蓉湖西岸一条斜着的脊线串起五栋楼：中间高耸的颂恩楼，南北各两栋长条翼楼，楼之间有连廊；
#   屋顶全是橙红瓦，翼楼正中有一块凸起的歇山，墙是浅色石材；颂恩楼东面正对一大片广场和芙蓉湖）
#   位置、朝向照卫星图量（OSM 156122776 的轮廓和图对不上，只拿来对大致范围）
# 每栋一个 GLB，自带位置（assets/xmu/jg_<key>.json）；连廊放在北边那栋的 GLB 里
# 用法：blender -b -P tools/v2/bld/xmu/b_jiageng.py [-- norender]
import os, sys, json, math
sys.path.insert(0, os.path.dirname(__file__))
import jg
from jg import m, windows, arcade, band, pilasters, balustrade, roof_xieshan, roof_hip, lib
from lib import box, mat
import lib as _lib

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

def walls(x0, x1, y0, y1, z0, nf, colw=3.3, front=True, back=True, ends=True, loggia=True, mw=None):
    """一圈墙面。长边（front/back）照实景：底层拱券外廊、顶层拱券敞廊、中间各层拱窗，红砖腰线；两头只开拱窗"""
    BR, ST, G2 = m('brick'), m('stone'), m('granite2')
    sides = []
    if front: sides.append(((x0, y0), (x1, y0), True))
    if back: sides.append(((x1, y1), (x0, y1), True))
    if ends: sides += [((x0, y1), (x0, y0), False), ((x1, y0), (x1, y1), False)]
    for a, b, lg in sides:
        L = math.dist(a, b); n = max(1, round(L / colw))
        if lg and loggia and nf >= 3:
            arcade(a, b, z0, FH, 1, n, aw=2.2, ah=3.0, mw=mw, depth=1.5)
            windows(a, b, z0 + FH, FH, nf - 2, n, ww=1.3, wh=2.0, arch_floors=tuple(range(nf - 2)), sill=.8, frame=True)
            arcade(a, b, z0 + FH * (nf - 1), FH, 1, n, aw=2.2, ah=3.0, mw=mw, depth=1.5)
        else:
            windows(a, b, z0, FH, nf, n, ww=1.3, wh=2.0, arch_floors=tuple(range(nf)), sill=.8, frame=lg)
        for k in range(1, nf): band(a, b, z0 + FH * k - .05, BR, h=.35, out=.12)
        band(a, b, z0 + FH * nf - .4, ST, h=.5, out=.32)
        band(a, b, z0, G2, h=.35, out=.2)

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
    walls(-W, -CW, -D, D, PL, NF, mw=G); walls(CW, W, -D, D, PL, NF, mw=G)
    roof_hip(-(W + CW) / 2, 0, W - CW + 1.2, D * 2, EV, 4.6, TI, TI2, ov=.9, soffit=SOF)
    roof_hip((W + CW) / 2, 0, W - CW + 1.2, D * 2, EV, 4.6, TI, TI2, ov=.9, soffit=SOF)
    # 正中凸起：高一层，前后凸出，歇山顶山花朝两边长面
    EC = EV + FH
    box(0, 0, PL, CW * 2, CD * 2, EC - PL, G)
    walls(-CW, CW, -CD, CD, PL, NF + 1, colw=3.0, ends=False, mw=G)
    pilasters((-CW, -CD), (CW, -CD), PL, EC - .4, 6, ST, w=.5, out=.25)
    roof_xieshan(0, 0, CW * 2, CD * 2, EC, 7.0, TI, TI2, BR, ov=1.2, lift=.9, axis='y', soffit=SOF)
    # 两头入口：雨篷 + 门
    for sx in (-1, 1):
        box(sx * (W + .05), 0, PL, .12, 3.2, 3.2, m('wood'))
        box(sx * (W + 1.3), 0, PL + 3.6, 2.6, 5.0, .3, ST)
        for sy in (-1, 1): jg.column(sx * (W + 2.3), sy * 2.2, PL, 3.6, r=.22, seg=8)

def songen(SOF):
    """颂恩楼（照实景照片：白色塔楼、竖向白壁柱、深色玻璃；底下两层红砖裙楼，东面绿色大拱门；
    顶上几层收进、拱形窗，盖橙红瓦重檐。总策划要求加红砖和白石横带、竖向壁柱、顶上重檐更醒目）"""
    G2, ST, TI, TI2, BR = m('granite2'), m('stone'), m('tile'), m('tile2'), m('brick')
    WH = mat('jg_white', '#ece8df', .6)          # 塔楼白墙（照片里比花岗岩白）
    GG = mat('jg_ggreen', '#3f7a64', .4)         # 大门的绿色拱
    # 裙楼两层（42×36），红砖墙 + 白石横带
    # 总策划第 ③ 批要求：底下三层做成红砖拱廊裙座（外廊墙挑出 1.4 米，拱洞有进深）
    DEP = 1.4; XS, YS = 21 + DEP, 18 + DEP
    box(0, 0, 0, XS * 2 + 1.6, YS * 2 + 1.6, PL, G2)
    COLL.append([[-XS, -YS], [XS, -YS], [XS, YS], [-XS, YS]])
    ZP = PL + FH * 3
    box(0, 0, PL, 42, 36, ZP - PL, BR)
    for a, b in (((-21, -18), (21, -18)), ((21, 18), (-21, 18)), ((-21, 18), (-21, -18)), ((21, -18), (21, 18))):
        arcade(a, b, PL, FH, 3, max(2, round(math.dist(a, b) / 3.6)), aw=2.3, ah=2.9, mw=BR, depth=DEP)
    band((-XS, -YS), (XS, -YS), PL, G2, h=.4, out=.2); band((XS, YS), (-XS, YS), PL, G2, h=.4, out=.2)
    band((-XS, YS), (-XS, -YS), PL, G2, h=.4, out=.2); band((XS, -YS), (XS, YS), PL, G2, h=.4, out=.2)
    roof_hip(0, 0, XS * 2, YS * 2, ZP, 2.4, TI, TI2, ov=1.0, soffit=SOF)
    # 塔楼 20 层，白墙；每五层一道红砖 + 白石横带；竖向白壁柱（角上加宽）
    NT = 20; FT = 3.9; ET = ZP + FT * NT
    box(0, 0, ZP, 33, 30, ET - ZP, WH)
    SIDES = (((-16.5, -15), (16.5, -15)), ((16.5, 15), (-16.5, 15)), ((-16.5, 15), (-16.5, -15)), ((16.5, -15), (16.5, 15)))
    for a, b in SIDES:
        L = math.dist(a, b)
        windows(a, b, ZP, FT, NT, round(L / 3.4), ww=1.5, wh=2.5, frame=False, surround=False, transom=False, arch_floors=(NT - 2, NT - 1))   # 白墙上白窗套看不出来，省面数
        pilasters(a, b, ZP, ET - .5, round(L / 6.8), ST, w=.9, out=.45)
        pilasters(a, b, ZP, ET - .5, 1, G2, w=1.8, out=.6)                     # 角上宽壁柱
        for k in range(5, NT, 5):
            band(a, b, ZP + FT * k - .55, BR, h=.9, out=.5); band(a, b, ZP + FT * k + .35, ST, h=.35, out=.65)
        band(a, b, ZP, ST, h=.6, out=.5); band(a, b, ET - .7, ST, h=.7, out=.7)
    # 正面（东，+x）中轴一条突出的竖向窗带：白石框，每层一整片宽玻璃
    box(17.35, 0, ZP, 1.7, 8.8, ET - ZP + .6, ST)
    windows((18.2, -4.4), (18.2, 4.4), ZP, FT, NT, 2, ww=3.0, wh=2.9, sill=.5, frame=False, surround=False, arch_floors=(NT - 1,))
    # 重檐下面一圈白石栏杆（挑出 1.8 米的观景廊）
    zS = ET - FT
    box(0, 0, zS - .35, 33 + 3.6, 30 + 3.6, .35, ST)
    XB, YB = 16.5 + 1.65, 15 + 1.65
    for a, b in (((-XB, -YB), (XB, -YB)), ((XB, -YB), (XB, YB)), ((XB, YB), (-XB, YB)), ((-XB, YB), (-XB, -YB))):
        balustrade(a, b, zS, h=1.1, step=1.3)
    # 顶上重檐：下层四坡瓦檐挑出 3 米，上面收进两层的顶楼（拱窗），再盖大歇山
    roof_hip(0, 0, 33, 30, ET, 5.0, TI, TI2, ov=3.0, soffit=SOF)
    E2 = ET + 3.2 + FT * 2
    box(0, 0, ET, 23, 20, E2 - ET, WH)
    for a, b in (((-11.5, -10), (11.5, -10)), ((11.5, 10), (-11.5, 10)), ((-11.5, 10), (-11.5, -10)), ((11.5, -10), (11.5, 10))):
        windows(a, b, ET + 3.2, FT, 2, round(math.dist(a, b) / 3.2), ww=1.5, wh=2.5, arch_top=True, frame=True)
        pilasters(a, b, ET + 3.2, E2 - .4, 1, BR, w=1.2, out=.3)
        band(a, b, E2 - .5, ST, h=.5, out=.4); band(a, b, ET + 3.2, BR, h=.5, out=.3)
    roof_xieshan(0, 0, 23, 20, E2, 12.0, TI, TI2, BR, ov=2.6, lift=1.8, axis='y', soffit=SOF)
    # 东面（本地 +x，朝广场和芙蓉湖）正门：两层高的绿色大拱 + 两边白石柱
    # 绿色大拱门：放在外廊墙线脚前面（线脚挑出 0.15），12 段半圆，白石拱圈 + 拱心石
    gx = 21.0 + DEP + .22; bg = lib.bm_of(GG)
    from mathutils import Vector
    hw, zb, hs = 3.4, PL, 3.4
    for k in range(12):
        t0, t1 = math.pi * k / 12, math.pi * (k + 1) / 12
        jg._q(bg, (gx, -math.cos(t0) * hw, zb + hs + math.sin(t0) * hw), (gx, -math.cos(t1) * hw, zb + hs + math.sin(t1) * hw), (gx, 0, zb + hs))
        r = hw + .3
        jg._strip(ST, (gx + .03, -math.cos(t0) * r, zb + hs + math.sin(t0) * r), (gx + .03, -math.cos(t1) * r, zb + hs + math.sin(t1) * r), .5, (1, 0, 0))
    jg._q(bg, (gx, -hw, zb), (gx, hw, zb), (gx, hw, zb + hs), (gx, -hw, zb + hs))
    for sy in (-1, 1): jg._strip(ST, (gx + .03, sy * (hw + .3), zb), (gx + .03, sy * (hw + .3), zb + hs), .5, (1, 0, 0))
    jg._strip(ST, (gx + .05, 0, zb + hs + hw + .05), (gx + .05, 0, zb + hs + hw + .8), .8, (1, 0, 0))
    jg._q(lib.bm_of(m('void')), (gx + .02, -.9, zb), (gx + .02, .9, zb), (gx + .02, .9, zb + 2.8), (gx + .02, -.9, zb + 2.8))     # 门扇中间的门缝
    for y in (-4.9, 4.9): jg.column(gx + .9, y, PL, 7.6, r=.5)
    box(gx + .5, 0, PL + 7.6, 2.0, 11.6, .6, ST)
    for i in range(3): box(gx + .8 + i * .45, 0, 0, .45, 9.0, PL * (3 - i) / 3, G2)

for i, key in enumerate(ORDER):
    SOF = setup()
    songen(SOF) if key == 'songen' else wing(key, SOF)
    if i + 1 < len(ORDER): corridor(key, ORDER[i + 1], SOF)
    k = 'jg_' + key
    n = jg.finish(k)
    json.dump({'c': list(B[key]), 'face': F, 'coll': COLL}, open(os.path.join(lib.OUT_GLB, k + '.json'), 'w'), indent=1)
    print('TRIS', k, n, flush=True)
