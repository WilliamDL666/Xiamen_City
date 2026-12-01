# 汽车第二批（街上车流）里拼装件做的四款：观光电瓶车、快递三轮车、普通电动自行车、共享单车（2026-11-30）
# 参考：参考图/汽车/<key>_前.png、_后.png；blender -b -P c3_small.py -- <key>（不给就四款都做）
# 坐标：Blender，车头朝 −Y、原点在底面中心；骑手 / 司机直接拼进模型（street.js 合成一个几何体，跟车一起动）；共享单车只停在路边，不带人
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import bpy, lib
from lib import mat, box, cyl, sph, bar, loft, rrect
from mathutils import Vector
import carlib as C
import parts2 as P2
import street_lib as SL


def M(key, col, r=.55, **k): return mat(key, col, r, **k)
def lit(key, col, e=1.4): return mat(key, col, .3, 0, e, lit=True)


def fender(y, R, w, m, x=0, a0=20, a1=160, n=6):
    """贴着轮胎的挡泥板弧（bar 拼）"""
    for k in range(n):
        A = math.radians(a0 + (a1 - a0) * k / n); B_ = math.radians(a0 + (a1 - a0) * (k + 1) / n); r = R + .04
        bar((x, y - math.cos(A) * r, R + math.sin(A) * r), (x, y - math.cos(B_) * r, R + math.sin(B_) * r), w, .025, m, up=(0, -math.cos((A + B_) / 2), math.sin((A + B_) / 2)))


# ------------------------------------------------------------------ 观光电瓶车：四排座、白车身、浅蓝顶棚、没有车门
def cart(lo):
    L, W, R = 5.0, 1.45, .28; Y0 = -L / 2; yF, yR = Y0 + .95, Y0 + .95 + 3.25
    Mw = M('c_body', '#f2f3f0', .5); Mrf = M('c_roof', '#9fcdea', .5); Mst = M('i_seat', '#e3d2b0', .85); Mfl = M('i_floor', '#7d8287', .9)
    Mg = mat('c_glass', '#8fa9b4', .08, .1, alpha=.38, glass=True); Mk = M('c_black', '#2a2c2f', .6); Mgr = M('c_trim', '#b9bec2', .4)
    Mh = lit('c_headlight', '#fff6dc', 1.6); Mt = lit('c_taillight', '#e2403a'); Mam = lit('c_amber', '#f0a030', 1.0); Mpo = M('c_post', '#eef0ee', .5)
    for m in (Mst, Mfl, Mg, Mk, Mgr, Mh, Mt, Mam, Mrf, Mpo): lib.bevel(m, 0)
    lib.bevel(Mw, 0 if lo else .04)
    SL.extrude_profile(SL.arch_profile(Y0 + .05, L / 2, .25, .64, [(yF, R + .07), (yR, R + .07)], r_top=.1, z_arch=R), -W / 2, W / 2, Mw)
    box(0, Y0 + .42, .55, W - .06, .78, .52, Mw)                                         # 车头（圆润的前机盖）
    box(0, Y0 + .06, .28, W + .02, .14, .2, Mgr)                                         # 前保险杠
    for sd in (1, -1):
        cyl(sd * .5, Y0 + .02, .82, .085, .04, Mh, 12, axis='Y'); box(sd * .5, Y0 + .03, .7, .14, .03, .05, Mam)
        box(sd * .58, L / 2 + .01, .5, .1, .02, .16, Mt)
    if not lo:
        for k in range(4): box(0, Y0 + .03, .42 + k * .04, .7, .02, .015, Mk)            # 前格栅横条
    # 挡风玻璃（斜）+ 黑框 + 仪表台 + 方向盘
    bar((0, Y0 + .78, 1.05), (0, Y0 + .9, 1.86), 1.32, .02, Mg)
    for sd in (1, -1): bar((sd * .68, Y0 + .78, 1.05), (sd * .68, Y0 + .9, 1.88), .05, .05, Mpo)
    box(0, Y0 + .9, .82, W - .1, .3, .3, M('i_dash', '#5a5f64', .7))
    if not lo:
        cyl(.32, Y0 + 1.1, 1.08, .17, .03, Mk, 14, axis='Y', rot=0); bar((.32, Y0 + 1.0, .95), (.32, Y0 + 1.12, 1.08), .04, .04, Mk)
    box(0, (Y0 + 1.0 + L / 2) / 2, .62, W - .06, L / 2 - Y0 - 1.0, .03, Mfl)             # 地板
    rows = [Y0 + 1.42, Y0 + 2.42, Y0 + 3.42, Y0 + 4.42]
    for y in rows:                                                                        # 四排座：米色坐垫 + 靠背 + 白座箱 + 两头白扶手
        box(0, y, .62, W - .2, .4, .16, Mw); box(0, y, .78, W - .14, .46, .12, Mst); box(0, y + .24, .9, W - .14, .08, .46, Mst)
        if not lo:
            for sd in (1, -1): bar((sd * .68, y - .2, .8), (sd * .68, y - .2, 1.08), .04, .04, Mpo); bar((sd * .68, y - .2, 1.08), (sd * .68, y + .2, 1.08), .04, .04, Mpo)
    for y in (Y0 + 1.15, Y0 + 2.15, Y0 + 3.15, Y0 + 4.15, L / 2 - .08):                     # 顶棚立柱
        for sd in (1, -1): bar((sd * .68, y, .62), (sd * .68, y, 1.9), .055, .055, Mpo)
    lib.bevel(Mrf, 0 if lo else .05)
    box(0, (Y0 + .82 + L / 2) / 2, 1.88, W + .12, L / 2 - Y0 - .9 + .1, .1, Mrf)              # 浅蓝顶棚
    if not lo:
        for k in range(8): box(0, Y0 + 1.1 + k * .5, 1.98, W - .1, .05, .015, M('c_roofrib', '#8bbfe0', .5))
    # 司机 + 两个乘客
    SL.rider((.32, Y0 + 1.42, .84), shirt='#3f8f6a', arms_to=(.32, Y0 + 1.08, 1.08))
    if not lo:
        SL.rider((-.3, Y0 + 2.42, .84), shirt='#e2554a', pants='#5a6f8f', hair='#6b4a32')
    C.group('body', bevel=0)
    SL.wheels(.95, 3.25, 1.28, R, .18, dict(rim='#c9ced2', dish=.04), 6, 'steel', .6, Y=lambda x: x + Y0, seg=12, simple=lo)


# ------------------------------------------------------------------ 快递三轮车：米色半封闭驾驶室 + 天蓝顶 + 深灰带门货箱
def trike(lo):
    L, R = 3.1, .27; Y0 = -L / 2; yF, yR = Y0 + .45, Y0 + .45 + 2.0
    Mb = M('c_body', '#ece0c4', .55); Mbl = M('c_roof', '#6ba7d8', .5); Mbox = M('c_box', '#55595f', .6); Mk = M('c_black', '#2a2c2f', .6)
    Mg = mat('c_glass', '#8fa9b4', .08, .1, alpha=.38, glass=True); Ms = M('i_seat', '#3d5f92', .8); Mfl = M('i_floor', '#4a4e53', .9)
    Mh = lit('c_headlight', '#fff6dc', 1.6); Mt = lit('c_taillight', '#e2403a'); Mam = lit('c_amber', '#f0a030', 1.0)
    for m in (Mk, Mg, Ms, Mfl, Mh, Mt, Mam): lib.bevel(m, 0)
    for m in (Mb, Mbl, Mbox): lib.bevel(m, 0 if lo else .04)
    # 车头整流罩（包住前轮上半）+ 天蓝前挡泥 + 大灯 + 格栅
    P2.superellipsoid((0, yF - .02, .72), (.36, .3, .3), .45, Mb, 10 if lo else 16, 6 if lo else 10)
    fender(yF, R, .26, Mbl, n=4 if lo else 7)
    for sd in (1, -1): box(sd * .22, yF - .3, .78, .14, .04, .1, Mh); box(sd * .33, yF - .26, .78, .06, .04, .08, Mam)
    box(0, yF - .31, .64, .26, .03, .1, Mk)
    bar((0, yF + .04, R), (0, yF + .1, .9), .06, .06, Mk)                                                 # 前叉
    # 驾驶室：地板、侧围板、前后立柱、斜挡风、仪表台、天蓝顶棚、座椅、车把
    box(0, Y0 + 1.0, .42, 1.1, 1.0, .08, Mfl)
    for sd in (1, -1):
        box(sd * .57, Y0 + 1.0, .42, .04, .95, .32, Mb); box(sd * .57, Y0 + 1.0, .42, .05, .95, .06, Mbl)
        bar((sd * .52, Y0 + .62, .98), (sd * .5, Y0 + .82, 1.9), .06, .06, Mb); bar((sd * .58, Y0 + 1.45, .45), (sd * .58, Y0 + 1.45, 1.92), .07, .07, Mb)
    bar((0, Y0 + .62, .98), (0, Y0 + .82, 1.88), .98, .02, Mg)
    box(0, Y0 + .66, .86, 1.08, .26, .18, Mb)
    box(0, Y0 + 1.15, 1.9, 1.24, 1.35, .08, Mbl)
    box(0, Y0 + 1.25, .66, .5, .42, .12, Ms); box(0, Y0 + 1.46, .78, .5, .08, .5, Ms); box(0, Y0 + 1.25, .5, .44, .36, .16, Mk)
    bar((-.32, Y0 + .9, 1.06), (.32, Y0 + .9, 1.06), .03, .03, Mk)
    if not lo:
        for sd in (1, -1):
            cyl(sd * .32 - (.06 if sd > 0 else 0), Y0 + .9, 1.06, .025, .08, Mk, 8, axis='X')
            bar((sd * .62, Y0 + .7, 1.0), (sd * .74, Y0 + .64, 1.2), .03, .03, Mk); box(sd * .76, Y0 + .64, 1.22, .05, .1, .16, Mk)   # 后视镜
    # 货箱：深灰圆角大箱 + 侧门缝 + 把手 + 后双开门；底盘；天蓝后挡泥
    y0b, y1b = Y0 + 1.5, L / 2 - .02
    box(0, (y0b + y1b) / 2, .5, 1.26, y1b - y0b, 1.45, Mbox)
    if not lo:
        Mseam = M('c_seam', '#3e4247', .6)
        for sd in (1, -1):
            for y in (y0b + .08, (y0b + y1b) / 2, y1b - .08): box(sd * .632, y, .58, .01, .025, 1.3, Mseam)
            box(sd * .636, (y0b + y1b) / 2 - .12, 1.1, .015, .05, .18, Mk); box(sd * .636, (y0b + y1b) / 2 + .12, 1.1, .015, .05, .18, Mk)
            box(sd * .632, (y0b + y1b) / 2, .58, .01, y1b - y0b - .1, .025, Mseam); box(sd * .632, (y0b + y1b) / 2, 1.86, .01, y1b - y0b - .1, .025, Mseam)
        box(0, y1b + .003, 1.2, .02, .01, 1.3, Mseam); box(.1, y1b + .01, 1.15, .04, .02, .16, Mk); box(-.1, y1b + .01, 1.15, .04, .02, .16, Mk)
    box(0, (y0b + y1b) / 2, .34, .9, y1b - y0b, .16, Mk)
    for sd in (1, -1):
        fender(yR, R, .2, Mbl, x=sd * .52, a0=10, a1=170, n=4 if lo else 7)
        box(sd * .5, y1b + .01, .45, .12, .02, .08, Mt); box(sd * .36, y1b + .01, .45, .1, .02, .08, Mam)
    SL.rider((0, Y0 + 1.25, .74), shirt='#2b7fd6', pants='#3d4a63', helmet='#f2f2ee', arms_to=(0, Y0 + .9, 1.06))
    C.group('body', bevel=0)
    for nm, y, x in (('wheel-front-left', yF, 0), ('wheel-back-left', yR, .52), ('wheel-back-right', yR, -.52)):
        lib.BMS.clear()
        if lo: cyl(-.08, 0, 0, R, .16, M('c_tire', '#26282b', .9), 10, axis='X'); cyl(.082, 0, 0, R * .6, .01, M('c_rim', '#e2d6bc', .45), 10, axis='X')
        else: P2.wheel2(R, .16, M('c_tire', '#26282b', .9), M('c_rim', '#e2d6bc', .45), M('c_wheelin', '#1c1e21', .7), 6, 'spoke', .62, side=1 if x >= 0 else -1, seg=12, dish=.02)
        C.group(nm, loc=(x, y, R), bevel=0)


# ------------------------------------------------------------------ 普通电动自行车：浅粉车身 + 奶白前护板 / 脚踏板，前车篮、小挡风、灰坐垫带靠背
def ebike(lo):
    YF, YR, R = -.6, .6, .2
    Mp = M('c_body', '#f0b2b6', .5); Mc = M('c_body2', '#efe2cc', .5); Ms = M('i_seat', '#5b5d61', .85); Mk = M('c_black', '#2a2c2f', .6)
    Mg = mat('c_glass', '#d8e2ea', .08, .1, alpha=.38, glass=True); Mh = lit('c_headlight', '#fff6dc', 1.6); Mt = lit('c_taillight', '#e2403a'); Mam = lit('c_amber', '#f0a030', 1.0)
    Mtr = M('c_trim', '#c3c9ce', .35)
    for m in (Mk, Mg, Mh, Mt, Mam, Mtr, Ms): lib.bevel(m, 0)
    for m in (Mp, Mc): lib.bevel(m, 0 if lo else .015)
    fender(YF, R, .11, Mp, n=4 if lo else 6)
    for sd in (1, -1): bar((sd * .06, YF, R), (sd * .055, YF + .1, .82), .03, .03, Mk)
    loft([(rrect(0, -.46, .17, .05, .04, 3), .3), (rrect(0, -.5, .21, .065, .05, 3), .66), (rrect(0, -.54, .19, .07, .05, 3), .95)], Mp)
    box(0, -.42, .3, .3, .05, .6, Mc)                                                     # 前护板背面（奶白）
    cyl(0, -.6, .88, .09, .04, Mtr, 14, axis='Y'); cyl(0, -.615, .88, .072, .015, Mh, 14, axis='Y')
    box(0, -.1, .25, .32, .6, .07, Mc)                                                    # 脚踏板
    P2.superellipsoid((0, .34, .5), (.17, .45, .22), .4, Mp, 12 if lo else 16, 8)
    box(0, .2, .32, .3, .5, .1, Mc)
    P2.superellipsoid((0, .24, .76), (.15, .32, .06), .5, Ms, 12, 6)
    box(0, .7, .58, .2, .04, .07, Mt)
    if not lo:
        box(0, .58, .82, .28, .04, .3, Ms)                                                # 小靠背
        for sd in (1, -1): bar((sd * .13, .3, .7), (sd * .13, .62, .72), .025, .025, Mc); bar((sd * .13, .62, .72), (sd * .13, .58, .95), .025, .025, Mc)   # 后货架
        for sd in (1, -1): P2.superellipsoid((sd * .18, -.56, .78), (.025, .02, .02), .6, Mam, 8, 5)
        # 前车篮：奶白框 + 横竖格
        box(0, -.74, .6, .36, .26, .02, Mc)
        for z in (.7, .84): box(0, -.74, z, .36, .26, .015, Mc)
        for k in range(5): box(-.16 + k * .08, -.87, .6, .012, .012, .25, Mc)
        for k in range(4): box(.175, -.84 + k * .075, .6, .012, .012, .25, Mc); box(-.175, -.84 + k * .075, .6, .012, .012, .25, Mc)
        bar((0, -.6, .7), (0, -.62, .84), .03, .03, Mk)
    else:
        box(0, -.74, .6, .36, .26, .25, Mc)
    bar((-.32, -.5, 1.12), (.32, -.5, 1.12), .025, .025, Mk)
    bar((0, -.56, .88), (0, -.5, 1.12), .045, .045, Mp)
    bar((0, -.58, 1.14), (0, -.64, 1.42), .38, .015, Mg)                                  # 小挡风
    if not lo:
        for sd in (1, -1): bar((sd * .22, -.5, 1.12), (sd * .27, -.48, 1.36), .012, .012, Mk); sph(sd * .28, -.48, 1.4, .05, Mp, 10)   # 圆后视镜（粉）
        bar((-.1, .05, .26), (-.26, .12, .02), .025, .025, Mk)                            # 侧撑
    SL.rider((0, .2, .8), shirt='#4f86e0', pants='#3d4a63', helmet='#f2c21b', arms_to=(0, -.5, 1.12))
    C.group('body', bevel=0)
    for nm, y in (('wheel-front-left', YF), ('wheel-back-left', YR)):
        lib.BMS.clear()
        if lo: cyl(-.05, 0, 0, R, .1, M('c_tire', '#26282b', .9), 10, axis='X'); cyl(.052, 0, 0, R * .6, .01, M('c_rim', '#e8dcc6', .45), 10, axis='X')
        else: P2.wheel2(R, .1, M('c_tire', '#26282b', .9), M('c_rim', '#e8dcc6', .45), M('c_wheelin', '#1c1e21', .7), 6, 'spoke', .64, side=1, seg=12, dish=.02)
        C.group(nm, loc=(0, y, R), bevel=0)


# ------------------------------------------------------------------ 共享单车：浅绿一体式低跨车架、实心胎、粗辐条轮、深灰前车筐和坐垫（不带标志）
def bike_share(lo):
    YF, YR, R = -.54, .54, .33
    Mg = M('c_body', '#93d6b2', .5); Mk = M('c_black', '#3a3d41', .6); Ms = M('i_seat', '#5b5d61', .85); Mt = lit('c_taillight', '#e2403a')
    for m in (Mg, Mk, Ms, Mt): lib.bevel(m, 0)
    bb = Vector((0, .02, .32)); hd = Vector((0, -.4, .95)); st = Vector((0, .14, .86))
    bar(hd, Vector((0, -.18, .42)), .07, .06, Mg); bar(Vector((0, -.18, .42)), bb, .07, .06, Mg); bar(bb, st, .06, .06, Mg)        # 低跨下管 + 立管
    for sd in (1, -1):
        bar(bb + Vector((sd * .05, 0, 0)), Vector((sd * .06, YR, R)), .035, .035, Mg); bar(st + Vector((sd * .04, 0, -.1)), Vector((sd * .06, YR, R)), .03, .03, Mg)   # 后叉
        bar(Vector((sd * .05, YF, R)), hd + Vector((sd * .03, 0, -.05)), .035, .035, Mg)                                               # 前叉
    bar(st, st + Vector((0, .04, .18)), .03, .03, Mk); box(0, .2, 1.05, .16, .26, .06, Ms)                                            # 座杆 + 坐垫
    bar(hd, hd + Vector((0, -.04, .2)), .04, .04, Mk); bar((-.28, -.42, 1.17), (.28, -.42, 1.17), .03, .03, Mk)                      # 车把
    box(.05, .02, .27, .07, .5, .12, Mg)                                                                                              # 链盒
    fender(YF, R, .07, Mg, n=4 if lo else 6); fender(YR, R, .07, Mg, a0=30, a1=170, n=4 if lo else 6)
    box(0, YR + .36, .66, .05, .02, .04, Mt)
    if not lo:
        box(0, -.6, .86, .34, .28, .02, Mk)
        for z in (.95, 1.06): box(0, -.6, z, .34, .28, .02, Mk)                                                                       # 前车筐（深灰网）
        for k in range(5): box(-.15 + k * .075, -.735, .86, .015, .015, .21, Mk)
        for k in range(4):
            for sd in (1, -1): box(sd * .17, -.71 + k * .075, .86, .015, .015, .21, Mk)
        bar((0, -.46, .9), (0, -.5, 1.0), .03, .03, Mk)
        for sd in (1, -1): box(sd * .12, .02, .32, .1, .04, .02, Mk)                                                                 # 脚蹬
        bar((-.06, .3, .28), (-.2, .36, .02), .025, .025, Mk)                                                                        # 侧撑
    else:
        box(0, -.6, .86, .34, .28, .2, Mk)
    C.group('body', bevel=0)
    for nm, y in (('wheel-front-left', YF), ('wheel-back-left', YR)):
        lib.BMS.clear()
        if lo: cyl(-.025, 0, 0, R, .05, M('c_tire', '#3a3d41', .9), 12, axis='X'); cyl(.027, 0, 0, R * .2, .01, Mg, 8, axis='X')
        else:
            Mt_ = M('c_tire', '#3a3d41', .9); Mr_ = M('c_rim', '#93d6b2', .45)
            for k in range(18):
                a0, a1 = 2 * math.pi * k / 18, 2 * math.pi * (k + 1) / 18
                bar((0, math.cos(a0) * (R - .025), math.sin(a0) * (R - .025)), (0, math.cos(a1) * (R - .025), math.sin(a1) * (R - .025)), .05, .05, Mt_, up=(0, math.cos((a0 + a1) / 2), math.sin((a0 + a1) / 2)))
                bar((0, math.cos(a0) * (R - .07), math.sin(a0) * (R - .07)), (0, math.cos(a1) * (R - .07), math.sin(a1) * (R - .07)), .035, .03, Mr_, up=(0, math.cos((a0 + a1) / 2), math.sin((a0 + a1) / 2)))
            for k in range(8):
                a = 2 * math.pi * k / 8; bar((0, 0, 0), (0, math.cos(a) * (R - .08), math.sin(a) * (R - .08)), .03, .03, Mr_)
            cyl(-.04, 0, 0, .045, .08, Mr_, 10, axis='X')
        C.group(nm, loc=(0, y, R), bevel=0)


ALL = {'cart_sightseeing': cart, 'trike_express': trike, 'ebike_city': ebike, 'bike_share': bike_share}
if __name__ == '__main__':
    for k in (lib.ARGS or list(ALL)):
        SL.export_two(k, ALL[k])
