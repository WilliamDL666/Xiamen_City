# 群贤楼群（生图建模 2026-12-11，厦大精修第 ② 批）
# 依据：Esri 卫星图（整组五栋一字排开、廊子相连，朝南对着广场和演武场；每栋两层、前面一道外廊、橙红瓦歇山顶，
#   囊萤、同安、映雪三栋西头和正中的群贤楼各有一个朝前的歇山山花；群贤楼三层，背后一块附楼）+ OSM 占地 156122784
# 从西到东：囊萤、同安、群贤、集美、映雪（OSM 里单独标「囊萤楼」「映雪楼」的两块是别的楼，这里按整组排）
# 出三个 GLB，共用一个原点（fp_b2.json 的 qunxian）：qx_west（囊萤 + 廊）、qx_center（同安 + 群贤 + 集美）、qx_east（廊 + 映雪）
# 用法：blender -b -P tools/v2/bld/xmu/b_qunxian.py [-- norender]
import os, sys, json, math
sys.path.insert(0, os.path.dirname(__file__))
import jg
from jg import m, windows, band, balustrade, roof_xieshan, roof_gable, lib
from lib import box, mat

FP = json.load(open(os.path.join(os.path.dirname(__file__), 'fp_b2.json'), encoding='utf-8'))['qunxian']
FH, PL = 4.0, .8                 # 层高、台基
VD = 2.6                         # 外廊进深
COLL = []                        # 碰撞多边形（游戏本地坐标 [lx, lz]，lz = -y），写进 json 给 xmu.js

def setup():
    lib.reset()
    lib.OUT_GLB = os.path.join(lib.ROOT, 'assets', 'xmu'); lib.OUT_IMG = os.path.join(lib.ROOT, 'docs', 'img', 'xmu')
    jg.M.clear(); COLL.clear()
    for k in ('stone', 'glass', 'tile2', 'brick'): lib.bevel(m(k), 0)
    return mat('jg_soffit', '#8f8676', .9)

def bar(x0, x1, yf, yb, nf, SOF, cross=(), roof=True, rise=4.2):
    """一栋外廊楼：x0..x1 长，yf 前沿（含外廊）到 yb 后墙；nf 层；cross：朝前歇山山花的中心 x 列表"""
    G, G2, ST, TI, TI2, BR = m('granite'), m('granite2'), m('stone'), m('tile'), m('tile2'), m('brick')
    EV = PL + FH * nf; yw = yf + VD                       # 檐口高、主墙前沿
    COLL.append([[x0, -yf + .3], [x1, -yf + .3], [x1, -yb], [x0, -yb]])
    box((x0 + x1) / 2, (yf + yb) / 2 - .3, 0, x1 - x0 + .6, yb - yf + 1.2, PL, G2)        # 台基
    box((x0 + x1) / 2, (yw + yb) / 2, PL, x1 - x0, yb - yw, EV - PL, G)                    # 墙身
    n = max(2, round((x1 - x0) / 3.3))
    windows((x0, yw), (x1, yw), PL, FH, nf, n, ww=1.3, wh=2.3, arch_top=True, sill=.8)     # 外廊里面的门窗（拱）
    windows((x1, yb), (x0, yb), PL, FH, nf, n, ww=1.2, wh=2.0, frame=False)                 # 后墙
    for a, b in (((x0, yb), (x0, yw)), ((x1, yw), (x1, yb))):
        windows(a, b, PL, FH, nf, max(1, round((yb - yw) / 3.4)), ww=1.2, wh=2.0, frame=False)
    for a, b in (((x0, yb), (x0, yw)), ((x1, yw), (x1, yb)), ((x1, yb), (x0, yb))):
        for k in range(1, nf): band(a, b, PL + FH * k - .05, BR, h=.32, out=.12)          # 红砖腰线
        band(a, b, EV - .4, ST, h=.4, out=.25)
    # 外廊：每层楼板 + 前排白石柱 + 楼上宝瓶栏杆；廊顶檐口线
    cols = max(3, round((x1 - x0) / 3.4)) + 1
    for k in range(nf):
        z = PL + FH * k
        if k: box((x0 + x1) / 2, (yf + yw) / 2, z - .3, x1 - x0, VD, .3, ST)
        for i in range(cols):
            x = x0 + .4 + (x1 - x0 - .8) * i / (cols - 1)
            jg.column(x, yf + .4, z, FH - .35, r=.26, seg=8)
        if k: balustrade((x0 + .4, yf + .4), (x1 - .4, yf + .4), z, h=.95, step=.6)
        box((x0 + x1) / 2, yf + .4, z + FH - .35, x1 - x0, .7, .35, ST)                    # 柱顶的梁
        box(x0 + .1, (yf + yw) / 2, z, .2, VD, FH, G)                                       # 外廊两头的山墙
        box(x1 - .1, (yf + yw) / 2, z, .2, VD, FH, G)
    box((x0 + x1) / 2, (yf + yw) / 2, EV - .3, x1 - x0, VD, .3, ST)
    band((x0, yf), (x1, yf), EV - .4, ST, h=.4, out=.3)
    if roof: roof_xieshan((x0 + x1) / 2, (yf + yb) / 2, x1 - x0, yb - yf, EV, rise, TI, TI2, BR, ov=1.0, lift=.7, axis='x', soffit=SOF)
    # 朝前的歇山山花：前面凸出一块，高半层，山花朝前（正脊前后向）
    for cx in cross:
        w = 9.0; EZ = EV + 1.4
        box(cx, (yf - .8 + yb) / 2, PL, w, yb - yf + .8, EZ - PL, G)
        windows((cx - w / 2, yf - .8), (cx + w / 2, yf - .8), PL, FH, nf, 2, ww=1.4, wh=2.4, arch_top=True, sill=.8)
        for k in range(1, nf): band((cx - w / 2, yf - .8), (cx + w / 2, yf - .8), PL + FH * k - .05, BR, h=.32, out=.12)
        band((cx - w / 2, yf - .8), (cx + w / 2, yf - .8), EZ - .4, ST, h=.4, out=.3)
        roof_xieshan(cx, (yf - .8 + yb) / 2, w, yb - yf + .8, EZ, rise + 1.2, TI, TI2, BR, ov=1.0, lift=.8, axis='y', soffit=SOF)
    return EV

def corridor(x0, x1, y0, y1, SOF):
    """两栋之间的连廊：一层，白石柱 + 两坡顶"""
    ST, TI, TI2, G2 = m('stone'), m('tile'), m('tile2'), m('granite2')
    box((x0 + x1) / 2, (y0 + y1) / 2, 0, x1 - x0, y1 - y0, PL, G2)
    n = max(2, round((x1 - x0) / 3.2)) + 1
    for yy in (y0 + .3, y1 - .3):
        for i in range(n): jg.column(x0 + (x1 - x0) * i / (n - 1), yy, PL, 3.4, r=.22, seg=8)
        box((x0 + x1) / 2, yy, PL + 3.4, x1 - x0, .5, .35, ST)
    roof_gable((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, PL + 3.75, 1.3, TI, ST, TI2, ov=.5, axis='x', soffit=SOF)

def out(key):
    n = jg.finish(key)
    json.dump({'c': FP['c'], 'face': FP['face'], 'coll': [[[round(a, 2), round(b, 2)] for a, b in q] for q in COLL]}, open(os.path.join(lib.OUT_GLB, key + '.json'), 'w'), indent=1)
    print('TRIS', key, n, flush=True)

# 西：囊萤楼 + 连廊
SOF = setup()
bar(-107.6, -53.6, -15.5, -2.2, 2, SOF, cross=(-102.0,))
corridor(-53.6, -39.3, -11.6, -8.0, SOF)
out('qx_west')
# 中：同安 + 群贤 + 集美
SOF = setup()
bar(-39.3, -11.5, -14.5, -2.2, 2, SOF, cross=(-34.5,))
bar(11.3, 37.2, -14.5, -1.2, 2, SOF)
G, ST, TI, TI2, BR = m('granite'), m('stone'), m('tile'), m('tile2'), m('brick')
EVc = bar(-11.5, 11.3, -14.5, 3.7, 3, SOF, roof=False)
roof_xieshan(-.1, -5.4, 22.8, 18.2, EVc, 6.0, TI, TI2, BR, ov=1.3, lift=1.0, axis='y', soffit=SOF)   # 群贤楼：山花朝前的大歇山
COLL.append([[-7.25, -3.7], [6.75, -3.7], [6.75, -15.5], [-7.25, -15.5]]); box(-.25, 9.6, 0, 14.0, 11.8, PL + FH * 2, G)                                                           # 背后附楼（两层平顶）
windows((6.75, 3.7), (6.75, 15.5), PL, FH, 2, 3, ww=1.2, wh=2.0, frame=False)
windows((-7.25, 15.5), (-7.25, 3.7), PL, FH, 2, 3, ww=1.2, wh=2.0, frame=False)
windows((6.75, 15.5), (-7.25, 15.5), PL, FH, 2, 4, ww=1.2, wh=2.0, frame=False)
balustrade((-7.0, 15.3), (6.5, 15.3), PL + FH * 2, h=.9)
# 群贤楼正门：门前三级台阶 + 门楣
box(0, -14.6, PL, 3.4, .15, 3.6, m('wood'))
for i in range(3): box(0, -15.6 - i * .45, 0, 7.0, .45, PL * (3 - i) / 3, m('granite2'))
out('qx_center')
# 东：连廊 + 映雪楼
SOF = setup()
corridor(37.2, 54.5, -11.2, -6.6, SOF)
bar(54.5, 107.7, -14.5, -.6, 2, SOF, cross=(60.0,))
out('qx_east')
