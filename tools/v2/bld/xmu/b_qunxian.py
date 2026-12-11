# 群贤楼群（生图建模 2026-12-11，厦大精修第 ② 批；同日返修：总策划嫌太素、看不出五栋）
# 依据：维基共享资源实景照片（群贤楼正面、两翼、外廊拱券、陈嘉庚像和花坛；照片只放 scratchpad 看，不进仓库）
#   + Esri 卫星图（五栋一字排开、廊子相连，朝南对着广场）+ OSM 占地 156122784
# 照片里看到的：
#   - 群贤楼居中最高：下面两层米黄花岗岩（底层三个拱门、二层方窗、红砖壁柱），上面收进一层红漆木柱木窗，
#     外面一圈腰檐，顶上闽南式大歇山（屋脊两头高高翘起的燕尾），瓦是灰绿色
#   - 两翼同安、集美：两层，往后退一点，正面是拱券外廊，灰绿瓦歇山顶
#   - 两头囊萤、映雪：两层，往前凸，两头各有一个朝前的歇山山花，比翼楼高半层
#   - 楼之间一层的连廊；群贤楼正前方圆形花坛（红花 + 绿篱）中间陈嘉庚铜像
# 出三个 GLB，共用一个原点（fp_b2.json 的 qunxian）：qx_west（囊萤 + 廊）、qx_center（同安 + 群贤 + 集美 + 铜像花坛）、qx_east（廊 + 映雪）
# 用法：blender -b -P tools/v2/bld/xmu/b_qunxian.py [-- norender]
import os, sys, json, math
sys.path.insert(0, os.path.dirname(__file__))
import jg
from jg import m, windows, arcade, band, pilasters, balustrade, roof_xieshan, roof_hip, roof_gable, lib
from lib import box, cyl, mat

FP = json.load(open(os.path.join(os.path.dirname(__file__), 'fp_b2.json'), encoding='utf-8'))['qunxian']
FH, PL = 4.2, .8                 # 层高、台基
COLL = []                        # 碰撞多边形（游戏本地坐标 [lx, lz]，lz = -y），写进 json 给 xmu.js

def setup():
    lib.reset()
    lib.OUT_GLB = os.path.join(lib.ROOT, 'assets', 'xmu'); lib.OUT_IMG = os.path.join(lib.ROOT, 'docs', 'img', 'xmu')
    jg.M.clear(); COLL.clear()
    for k in ('stone', 'glass', 'mgreen2', 'brick', 'void', 'red'): lib.bevel(m(k), 0)
    return mat('jg_soffit', '#8f8676', .9)

def rect(x0, x1, y0, y1): COLL.append([[x0, -y0], [x1, -y0], [x1, -y1], [x0, -y1]])

def bar(x0, x1, yf, yb, nf, SOF, cross=(), rise=4.4):
    """一栋外廊楼：x0..x1 长，yf 前墙、yb 后墙，nf 层；正面拱券外廊（假洞，白石拱圈）；cross：朝前歇山山花的中心 x"""
    G, G2, ST, GR, GR2, BR = m('granite'), m('granite2'), m('stone'), m('mgreen'), m('mgreen2'), m('brick')
    EV = PL + FH * nf; rect(x0, x1, yf - .4, yb)
    box((x0 + x1) / 2, (yf + yb) / 2 - .3, 0, x1 - x0 + .6, yb - yf + 1.2, PL, G2)        # 台基
    box((x0 + x1) / 2, (yf + yb) / 2, PL, x1 - x0, yb - yf, EV - PL, G)                    # 墙身
    n = max(2, round((x1 - x0) / 3.6))
    arcade((x0, yf), (x1, yf), PL, FH, nf, n, aw=2.4, ah=3.4)
    windows((x1, yb), (x0, yb), PL, FH, nf, n, ww=1.2, wh=2.0, frame=False)                 # 后墙
    for a, b in (((x0, yb), (x0, yf)), ((x1, yf), (x1, yb))):
        windows(a, b, PL, FH, nf, max(1, round((yb - yf) / 3.6)), ww=1.2, wh=2.0, frame=False)
    for a, b in (((x0, yf), (x1, yf)), ((x0, yb), (x0, yf)), ((x1, yf), (x1, yb)), ((x1, yb), (x0, yb))):
        for k in range(1, nf): band(a, b, PL + FH * k - .1, BR, h=.4, out=.14)            # 红砖腰线
        band(a, b, EV - .45, ST, h=.45, out=.3)                                              # 檐下白石线脚
        band(a, b, PL, G2, h=.35, out=.2)
    balustrade((x0 + .5, yf - .25), (x1 - .5, yf - .25), PL + FH, h=.9, step=.6)          # 二层外廊栏杆
    roof_xieshan((x0 + x1) / 2, (yf + yb) / 2, x1 - x0, yb - yf, EV, rise, GR, GR2, BR, ov=1.3, lift=1.2, axis='x', soffit=SOF)
    for cx in cross:                 # 朝前的歇山山花：往前凸 1.6 米，高半层
        w = 9.0; EZ = EV + 2.0; yf2 = yf - 1.6
        rect(cx - w / 2, cx + w / 2, yf2, yb)
        box(cx, (yf2 + yb) / 2, PL, w, yb - yf2, EZ - PL, G)
        windows((cx - w / 2, yf2), (cx + w / 2, yf2), PL, FH, nf, 2, ww=1.4, wh=2.5, arch_top=True, sill=.8)
        pilasters((cx - w / 2, yf2), (cx + w / 2, yf2), PL, EZ - .4, 1, BR, w=.7, out=.14)  # 两边红砖壁柱
        for k in range(1, nf): band((cx - w / 2, yf2), (cx + w / 2, yf2), PL + FH * k - .1, BR, h=.4, out=.16)
        band((cx - w / 2, yf2), (cx + w / 2, yf2), EZ - .45, ST, h=.45, out=.32)
        roof_xieshan(cx, (yf2 + yb) / 2, w, yb - yf2, EZ, rise + 1.6, GR, GR2, BR, ov=1.2, lift=1.4, axis='y', soffit=SOF)
    return EV

def corridor(x0, x1, y0, y1, SOF):
    """两栋之间的连廊：一层，白石柱 + 灰绿瓦两坡顶"""
    ST, GR, GR2, G2 = m('stone'), m('mgreen'), m('mgreen2'), m('granite2')
    box((x0 + x1) / 2, (y0 + y1) / 2, 0, x1 - x0, y1 - y0, PL, G2)
    n = max(2, round((x1 - x0) / 3.2)) + 1
    for yy in (y0 + .3, y1 - .3):
        for i in range(n): jg.column(x0 + (x1 - x0) * i / (n - 1), yy, PL, 3.4, r=.22, seg=8)
        box((x0 + x1) / 2, yy, PL + 3.4, x1 - x0, .5, .35, ST)
    roof_gable((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, PL + 3.75, 1.3, GR, ST, GR2, ov=.5, axis='x', soffit=SOF)

def qunxian_hall(SOF):
    """群贤楼（居中主楼）：两层花岗岩 + 腰檐 + 收进的红漆顶层 + 闽南大歇山"""
    G, G2, ST, GR, GR2, BR, RD = m('granite'), m('granite2'), m('stone'), m('mgreen'), m('mgreen2'), m('brick'), m('red')
    x0, x1, yf, yb = -11.5, 11.3, -16.5, 3.7; cx = (x0 + x1) / 2
    E1 = PL + FH * 2
    rect(x0, x1, yf - 1.2, yb)
    box(cx, (yf + yb) / 2 - .3, 0, x1 - x0 + .8, yb - yf + 1.4, PL, G2)
    box(cx, (yf + yb) / 2, PL, x1 - x0, yb - yf, E1 - PL, G)
    # 正面：底层正中三个拱门、两边各一个窗；二层五个方窗；红砖壁柱分开开间
    arcade((cx - 6.6, yf), (cx + 6.6, yf), PL, FH, 1, 3, aw=3.0, ah=3.7)
    windows((x0, yf), (cx - 6.6, yf), PL, FH, 1, 1, ww=1.4, wh=2.4, sill=.9)
    windows((cx + 6.6, yf), (x1, yf), PL, FH, 1, 1, ww=1.4, wh=2.4, sill=.9)
    windows((x0, yf), (x1, yf), PL + FH, FH, 1, 5, ww=1.6, wh=2.6, sill=.8)
    pilasters((x0, yf), (x1, yf), PL, E1 - .4, 4, BR, w=.8, out=.16)
    for a, b in (((x0, yb), (x0, yf)), ((x1, yf), (x1, yb))):
        windows(a, b, PL, FH, 2, 5, ww=1.3, wh=2.2, sill=.9, frame=False)
    windows((x1, yb), (x0, yb), PL, FH, 2, 5, ww=1.3, wh=2.2, frame=False)
    for a, b in (((x0, yf), (x1, yf)), ((x0, yb), (x0, yf)), ((x1, yf), (x1, yb)), ((x1, yb), (x0, yb))):
        band(a, b, PL + FH - .1, BR, h=.45, out=.16); band(a, b, PL, G2, h=.35, out=.2)
    box(cx, yf - .6, PL + FH - .15, 13.6, 1.2, .35, ST)                                     # 拱门上的挑檐
    balustrade((cx - 6.8, yf - 1.1), (cx + 6.8, yf - 1.1), PL + FH + .2, h=.9, step=.55)
    # 腰檐：一圈灰绿瓦（四坡，中间被顶层盖住）
    roof_hip(cx, (yf + yb) / 2, x1 - x0, yb - yf, E1, 2.4, GR, GR2, ov=1.8, soffit=SOF)
    # 顶层收进：红漆木柱、红木窗
    w2, y20, y21 = 17.0, yf + 3.0, yb - 2.5; E2 = E1 + 1.6 + FH
    box(cx, (y20 + y21) / 2, E1, w2, y21 - y20, E2 - E1, RD)
    windows((cx - w2 / 2, y20), (cx + w2 / 2, y20), E1 + 1.6, FH, 1, 5, ww=1.8, wh=2.4, sill=.4, frame=False, surround=False)
    windows((cx + w2 / 2, y21), (cx - w2 / 2, y21), E1 + 1.6, FH, 1, 5, ww=1.8, wh=2.4, sill=.4, frame=False, surround=False)
    for i in range(6): jg.column(cx - w2 / 2 + .3 + (w2 - .6) * i / 5, y20 - .5, E1 + .9, E2 - E1 - .9, r=.28, mc=RD, seg=8)
    # 顶上闽南大歇山：脊沿面宽，燕尾高翘
    roof_xieshan(cx, (y20 + y21) / 2, w2, y21 - y20, E2, 7.6, GR, GR2, BR, ov=2.0, lift=1.9, axis='x', soffit=SOF)
    # 背后附楼（两层平顶）
    rect(-7.25, 6.75, 3.7, 15.5); box(-.25, 9.6, 0, 14.0, 11.8, E1, G)
    windows((6.75, 3.7), (6.75, 15.5), PL, FH, 2, 3, ww=1.2, wh=2.0, frame=False)
    windows((-7.25, 15.5), (-7.25, 3.7), PL, FH, 2, 3, ww=1.2, wh=2.0, frame=False)
    windows((6.75, 15.5), (-7.25, 15.5), PL, FH, 2, 4, ww=1.2, wh=2.0, frame=False)
    balustrade((-7.0, 15.3), (6.5, 15.3), E1, h=.9)
    for i in range(4): box(cx, yf - 1.5 - i * .45, 0, 9.0, .45, PL * (4 - i) / 4, G2)   # 门前台阶

def statue(x=0.0, y=-35.0):
    """陈嘉庚铜像 + 圆形花坛（红花、绿篱、花岗岩边）"""
    G2, BZ = m('granite2'), m('bronze')
    hedge, flower = mat('jg_hedge', '#3f6b34', .9), mat('jg_flower', '#c8302a', .85)
    cyl(x, y, 0, 8.2, .45, G2, seg=28); cyl(x, y, .45, 7.6, .35, hedge, seg=28); cyl(x, y, .8, 6.6, .12, flower, seg=28)
    cyl(x, y, .8, 2.6, .5, hedge, seg=16)
    box(x, y, .8, 2.4, 2.4, 3.6, G2); box(x, y, 4.4, 2.8, 2.8, .3, G2)
    cyl(x, y, 4.7, .62, 2.2, BZ, seg=10, r2=.48)        # 长衫
    cyl(x, y, 6.9, .45, .55, BZ, seg=10, r2=.3)          # 肩、颈
    cyl(x, y, 7.45, .26, .5, BZ, seg=10, r2=.2)          # 头
    for sx in (-1, 1): cyl(x + sx * .55, y, 5.6, .14, 1.4, BZ, seg=6)
    COLL.append([[x + 8.2 * math.cos(t), -(y + 8.2 * math.sin(t))] for t in [k * math.pi / 4 for k in range(8)]])

def out(key):
    n = jg.finish(key)
    json.dump({'c': FP['c'], 'face': FP['face'], 'coll': [[[round(a, 2), round(b, 2)] for a, b in q] for q in COLL]}, open(os.path.join(lib.OUT_GLB, key + '.json'), 'w'), indent=1)
    print('TRIS', key, n, flush=True)

# 西：囊萤楼（往前凸，两头山花）+ 连廊
SOF = setup()
bar(-107.6, -53.6, -15.5, -2.2, 2, SOF, cross=(-102.4, -58.8))
corridor(-53.6, -39.3, -11.6, -8.0, SOF)
out('qx_west')
# 中：同安（退后）+ 群贤（居中最高、往前凸）+ 集美（退后）+ 铜像花坛
SOF = setup()
bar(-39.3, -11.5, -12.6, -2.2, 2, SOF)
bar(11.3, 37.2, -12.6, -1.2, 2, SOF)
qunxian_hall(SOF)
statue()
out('qx_center')
# 东：连廊 + 映雪楼
SOF = setup()
corridor(37.2, 54.5, -11.2, -6.6, SOF)
bar(54.5, 107.7, -14.5, -.6, 2, SOF, cross=(59.8, 102.4))
out('qx_east')
