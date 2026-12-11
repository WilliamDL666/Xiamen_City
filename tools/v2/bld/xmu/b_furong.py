# 芙蓉宿舍楼群 + 南光餐厅（生图建模 2026-12-11，厦大精修第 ③ 批）
# 依据：OSM 占地（芙蓉一 / 二 / 三 / 四、南光餐厅），和 Esri 卫星图对过：
#   芙蓉二、三、四是橙红瓦的长条楼，屋脊中段有一块凸起；芙蓉一（芙蓉湖南边）屋面是灰绿色；南光餐厅在芙蓉一南边，平顶
# 嘉庚风格宿舍：花岗岩墙、朝湖一面每层一道拱券外廊（学生在外廊晾衣服、看湖），背面开窗，正中一座高一层的歇山门楼
# 每栋一个 GLB（assets/xmu/fr_<n>.glb）+ json（c、face、coll、door）；正面朝芙蓉湖
# 用法：blender -b -P tools/v2/bld/xmu/b_furong.py [-- norender]
import os, sys, json, math
sys.path.insert(0, os.path.dirname(__file__))
import jg
from jg import m, windows, arcade, band, pilasters, balustrade, roof_xieshan, roof_hip, lib
from lib import box, mat

FH, PL = 3.4, .6
LAKE = (385.0, 413.0)               # 芙蓉湖中心，楼的正面朝它
OSM = {   # OSM 占地（世界 x, z）
    'fr_1': [[386.7, 590.3], [502.1, 568.2], [499.7, 555.7], [384.2, 577.8]],
    'fr_2': [[550.7, 476.2], [564.2, 473.8], [541.3, 348.6], [527.9, 351.1]],
    'fr_3': [[434.0, 263.3], [528.3, 299.9], [533.5, 286.7], [439.2, 250.1]],
    'fr_4': [[610.5, 576.6], [625.0, 571.3], [590.5, 477.4], [576.0, 482.7]],
    'ng_canteen': [[423.4, 589.6], [425.7, 600.3], [456.1, 593.9], [457.6, 600.6], [500.8, 591.6], [497.1, 574.2]],
}
SPEC = {   # 层数、屋面颜色
    'fr_1': dict(nf=4, roof='green'), 'fr_2': dict(nf=5, roof='red'), 'fr_3': dict(nf=4, roof='red'), 'fr_4': dict(nf=5, roof='red')}
COLL = []

def setup():
    lib.reset()
    lib.OUT_GLB = os.path.join(lib.ROOT, 'assets', 'xmu'); lib.OUT_IMG = os.path.join(lib.ROOT, 'docs', 'img', 'xmu')
    jg.M.clear(); COLL.clear()
    for k in ('stone', 'glass', 'tile2', 'brick'): lib.bevel(m(k), 0)
    return mat('jg_soffit', '#8f8676', .9)

def frame(pts, ref=LAKE):
    """最小外接矩形 → 中心、长、宽、face（正面法线指向 ref）"""
    best = None
    for a in range(180):
        t = math.radians(a); c, s = math.cos(t), math.sin(t)
        us = [x * c + z * s for x, z in pts]; vs = [-x * s + z * c for x, z in pts]
        A = (max(us) - min(us)) * (max(vs) - min(vs))
        if best is None or A < best[0]: best = (A, t, (max(us) + min(us)) / 2, (max(vs) + min(vs)) / 2, max(us) - min(us), max(vs) - min(vs))
    A, t, cu, cv, Lu, Lv = best; c, s = math.cos(t), math.sin(t)
    cx, cz = cu * c - cv * s, cu * s + cv * c
    nx, nz = (-s, c) if Lu >= Lv else (c, s)
    if nx * (ref[0] - cx) + nz * (ref[1] - cz) < 0: nx, nz = -nx, -nz
    return (cx, cz), max(Lu, Lv), min(Lu, Lv), math.atan2(nx, nz)

def to_local(c, face, X, Z):
    dx, dz = X - c[0], Z - c[1]; fc, fs = math.cos(face), math.sin(face)
    return dx * fc - dz * fs, dx * fs + dz * fc          # 游戏本地 (lx, lz)；Blender (x, y) = (lx, −lz)

def to_world(c, face, lx, lz):
    fc, fs = math.cos(face), math.sin(face)
    return c[0] + lx * fc + lz * fs, c[1] - lx * fs + lz * fc

def dorm(L, D, nf, roof, SOF):
    """长条宿舍：正面（−y，朝湖）每层拱券外廊，背面窗；正中门楼高一层、歇山；两翼四坡顶"""
    G, G2, ST, BR = m('granite'), m('granite2'), m('stone'), m('brick')
    TI, TI2 = (m('mgreen'), m('mgreen2')) if roof == 'green' else (m('tile'), m('tile2'))
    X, Y = L / 2, D / 2; EV = PL + FH * nf; DEP = 1.7
    box(0, 0, 0, L + 1, D + DEP * 2 + 1, PL, G2)
    box(0, 0, PL, L, D, EV - PL, G)
    COLL.append([[-X, -Y - DEP], [X, -Y - DEP], [X, Y], [-X, Y]])
    CW = 9.0                                   # 门楼半宽
    ncol = lambda a, b: max(2, round(abs(b - a) / 3.9))
    for x0, x1 in ((-X, -CW), (CW, X)):        # 两翼：外廊 + 背窗 + 腰线
        arcade((x0, -Y), (x1, -Y), PL, FH, nf, ncol(x0, x1), aw=2.3, ah=2.75, mw=G, depth=DEP)
        windows((x1, Y), (x0, Y), PL, FH, nf, max(2, round((x1 - x0) / 3.3)), ww=1.2, wh=1.8, sill=.9, frame=False, arch_floors=(nf - 1,))
        for k in range(1, nf): band((x1, Y), (x0, Y), PL + FH * k - .05, BR, h=.3, out=.12)
        band((x1, Y), (x0, Y), EV - .4, ST, h=.45, out=.3)
    for a, b in (((-X, Y), (-X, -Y)), ((X, -Y), (X, Y))):      # 两头
        windows(a, b, PL, FH, nf, 2, ww=1.2, wh=1.8, frame=False, arch_floors=(nf - 1,))
        band(a, b, EV - .4, ST, h=.45, out=.3)
    # 两翼屋顶（外廊也盖进去）
    wl = X - CW
    for sx in (-1, 1):
        roof_hip(sx * (CW + wl / 2), -DEP / 2, wl + 1.0, D + DEP, EV, 3.6, TI, TI2, ov=.9, soffit=SOF)
    # 正中门楼：凸出外廊 1 米，高一层，红砖壁柱，底层三开间拱门，歇山（山花朝前后）
    EC = EV + FH; YF = -Y - DEP - 1.0
    box(0, (YF + Y) / 2, PL, CW * 2, Y - YF, EC - PL, G)
    COLL.append([[-CW, YF], [CW, YF], [CW, Y], [-CW, Y]])
    arcade((-CW, YF), (CW, YF), PL, FH, 1, 3, aw=3.0, ah=3.2, mw=G, depth=0)
    windows((-CW, YF), (CW, YF), PL + FH, FH, nf, 4, ww=1.3, wh=2.0, frame=True, arch_floors=(nf - 1,))
    pilasters((-CW, YF), (CW, YF), PL, EC - .4, 4, BR, w=.6, out=.2)
    windows((CW, Y), (-CW, Y), PL, FH, nf + 1, 4, ww=1.2, wh=1.8, frame=False)
    for a, b in (((-CW, Y), (-CW, YF)), ((CW, YF), (CW, Y))):
        windows(a, b, EV, FH, 1, 2, ww=1.2, wh=1.8, frame=False, arch_floors=(0,))
    for k in range(1, nf + 1): band((-CW, YF), (CW, YF), PL + FH * k - .05, BR, h=.3, out=.12)
    band((-CW, YF), (CW, YF), EC - .45, ST, h=.5, out=.3)
    balustrade((-CW + .4, YF - .2), (CW - .4, YF - .2), EV, h=.9, step=.9)
    roof_xieshan(0, (YF + Y) / 2, CW * 2, Y - YF, EC, 6.4, TI, TI2, BR, ov=1.3, lift=1.0, axis='y', soffit=SOF)
    # 门口台阶
    for i in range(3): box(0, YF - .45 - i * .45, 0, 7.0, .45, PL * (3 - i) / 3, G2)
    return (0, YF - 2.5)                       # 门口（Blender x, y）

def canteen(SOF):
    """南光餐厅：两层，平顶女儿墙，大窗红砖窗套；正面（朝南）东段正中一座红瓦歇山门廊"""
    G, G2, ST, BR, TI, TI2 = m('granite'), m('granite2'), m('stone'), m('brick'), m('tile'), m('tile2')
    WH = mat('jg_white', '#ece8df', .6)
    H2 = PL + 4.2 * 2
    # 东段宽 17.8、西段窄 11（OSM 西半截靠北边，也就是靠背面）；正门朝南（北边紧挨芙蓉一的后墙），本地 +x 指向东，−y 是正面
    parts = [(-37.5, -4.5, -2.1, 8.9), (-4.5, 37.5, -8.9, 8.9)]   # x0, x1, y0（正面）, y1
    for x0, x1, y0, y1 in parts:
        box((x0 + x1) / 2, (y0 + y1) / 2, 0, x1 - x0 + .8, y1 - y0 + .8, PL, G2)
        box((x0 + x1) / 2, (y0 + y1) / 2, PL, x1 - x0, y1 - y0, H2 - PL, WH)
        COLL.append([[x0, y0], [x1, y0], [x1, y1], [x0, y1]])
        sides = [((x0, y0), (x1, y0)), ((x1, y1), (x0, y1))]
        for a, b in sides:
            windows(a, b, PL, 4.2, 2, max(2, round(abs(b[0] - a[0]) / 4.2)), ww=2.4, wh=2.4, sill=.8, frame=False, surround='brick')
            band(a, b, PL + 4.2 - .1, BR, h=.4, out=.15)
        box((x0 + x1) / 2, (y0 + y1) / 2, H2, x1 - x0 + .5, y1 - y0 + .5, .25, ST)           # 屋面檐口
        for a, b in sides + [((x0, y1), (x0, y0)), ((x1, y0), (x1, y1))]:
            band(a, b, H2 + .25, ST, h=.9, out=.15)                                           # 女儿墙
    for a, b in (((-37.5, 8.9), (-37.5, -2.1)), ((37.5, -8.9), (37.5, 8.9))):
        windows(a, b, PL, 4.2, 2, 2, ww=2.0, wh=2.4, frame=False, surround='brick')
    # 正门门廊：四根白柱 + 红瓦歇山
    PX = 16.5
    for x in (-5.4, -1.8, 1.8, 5.4): jg.column(PX + x, -12.2, PL, 5.6, r=.38, seg=10)
    box(PX, -10.6, PL + 5.6, 13.0, 3.8, .45, ST)
    roof_xieshan(PX, -10.6, 13.0, 3.8, PL + 6.05, 3.2, TI, TI2, BR, ov=.8, lift=.6, axis='x', soffit=SOF)
    box(PX, -8.95, PL, 4.6, .12, 3.4, m('glass'))
    for i in range(3): box(PX, -12.9 - i * .45, 0, 12.0, .45, PL * (3 - i) / 3, G2)
    return (PX, -15.0)

if __name__ == '__main__':          # b_gates.py 会 import 这里的 frame()，那时不重建
    for key in ('fr_1', 'fr_2', 'fr_3', 'fr_4', 'ng_canteen'):
        SOF = setup()
        ref = (470.0, 660.0) if key == 'ng_canteen' else LAKE        # 餐厅正门朝南（北边紧挨芙蓉一）
        c, L, D, face = frame(OSM[key], ref)
        if key == 'ng_canteen':
            door = canteen(SOF)
        else:
            sp = SPEC[key]; door = dorm(round(L - 1.0, 1), round(D - 1.5, 1), sp['nf'], sp['roof'], SOF)
        n = jg.finish(key)
        dw = to_world(c, face, door[0], -door[1])
        json.dump({'c': [round(c[0], 2), round(c[1], 2)], 'face': round(face, 4), 'L': round(L, 1), 'D': round(D, 1),
                   'coll': [[[round(x, 2), round(-y, 2)] for x, y in q] for q in COLL], 'door': [round(dw[0], 2), round(dw[1], 2)]},
                  open(os.path.join(lib.OUT_GLB, key + '.json'), 'w'), indent=1)
        print('TRIS', key, n, 'c', [round(v, 1) for v in c], 'L', round(L, 1), 'D', round(D, 1), 'face', round(face, 3), 'door', [round(v, 1) for v in dw], flush=True)
