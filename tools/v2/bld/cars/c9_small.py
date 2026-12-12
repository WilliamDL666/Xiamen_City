# 车型精修第③批（2026-12-13）：街上的四款小车重做——电动自行车、共享单车、快递三轮、观光电瓶车
# 原来是 c3_small.py 用方盒拼的；这里改成放样曲面 + 细分（c4_moto 的笼子做法）、圆管车架、真车轮，细节照真车补齐
#   ebike_city       照雅迪新国标电动自行车（带脚蹬、前车篮、小挡风、后货架；国标车必须有脚踏）
#   bike_share       照哈啰单车第四代（低跨铝车架、实心胎、五辐一体轮、前车筐、后轮智能锁、链盒）
#   trike_express    照金彭封闭式快递三轮（半封闭驾驶室、弧形前脸、大货箱双开后门）
#   cart_sightseeing 照绿通 LT-S14 四排座电动观光车（圆润前机盖、白车身、浅蓝顶棚、四排座）
# 坐标：Blender，车头朝 −Y、原点在底面中心；节点名、尺寸、骑手和原来一样（street_cars.js 不用改）
# blender -b -P c9_small.py -- <key>（不给就四款都做）；每款导出 <key>.glb 和 <key>_lo.glb
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import bpy, lib
from lib import mat, box, cyl, sph, bar
from mathutils import Vector
import carlib as C
import parts2 as P2
import street_lib as SL
import c4_moto as M4
from c4_moto import loft_y, loft_z, pipe, fender

V = Vector; PI = math.pi
M4.SUB = {'c_body': 1, 'c_body2': 1, 'i_seat': 1, 'c_roof': 1}


def M(key, col, r=.55, **k): return mat(key, col, r, **k)
def lit(key, col, e=1.4): return mat(key, col, .3, 0, e, lit=True)


def finish_body(lo):
    C.group('body', bevel=0)
    if not lo: M4.subdivide_named('body__')


def ring(c, R, r, m, seg=20, rs=6, axis='X'):
    """圆环（轮胎 / 方向盘）：中心 c，大半径 R，管半径 r；axis = 环的转轴"""
    pts = []
    for k in range(seg + 1):
        a = 2 * PI * k / seg; u, w = math.cos(a) * R, math.sin(a) * R
        pts.append(V(c) + (V((0, u, w)) if axis == 'X' else V((u, w, 0)) if axis == 'Z' else V((u, 0, w))))
    pipe(pts, r, m, rs, cap=False)


def basket(cx, cy, z0, w, d, h, m, n=5, r=.007):
    """铁丝车篮：上下两圈框 + 竖条"""
    for z in (z0, z0 + h * .5, z0 + h):
        pipe([(cx - w / 2, cy - d / 2, z), (cx + w / 2, cy - d / 2, z), (cx + w / 2, cy + d / 2, z), (cx - w / 2, cy + d / 2, z), (cx - w / 2, cy - d / 2, z)], r * (1.4 if z != z0 + h * .5 else 1), m, 4, cap=False)
    for k in range(n):
        x = cx - w / 2 + w * k / (n - 1)
        for y in (cy - d / 2, cy + d / 2): pipe([(x, y, z0), (x, y, z0 + h)], r, m, 4)
    for k in range(1, n - 2):
        y = cy - d / 2 + d * k / (n - 2)
        for x in (cx - w / 2, cx + w / 2): pipe([(x, y, z0), (x, y, z0 + h)], r, m, 4)
    box(cx, cy, z0 - .006, w, d, .012, m)


def wheels2(lst, R, W, tire, rim, win, spokes, style, rimr, seg, lo, cal=None):
    for nm, x, y in lst:
        lib.BMS.clear()
        if lo: cyl(-W / 2, 0, 0, R, W, tire, 10, axis='X'); cyl(W / 2 + .002, 0, 0, R * .6, .01, rim, 10, axis='X')
        else: P2.wheel2(R, W, tire, rim, win, spokes, style, rimr, side=1 if x >= 0 else -1, seg=seg, dish=.02, M_cal=cal)
        C.group(nm, loc=(x, y, R), bevel=0)


# ------------------------------------------------------------------ 电动自行车：照雅迪新国标电动自行车
def ebike(lo):
    YF, YR, R = -.6, .6, .2
    Mp = M('c_body', '#f0b2b6', .45); Mc = M('c_body2', '#efe2cc', .5); Ms = M('i_seat', '#5b5d61', .85); Mk = M('c_black', '#2a2c2f', .6)
    Mg = mat('c_glass', '#d8e2ea', .08, .1, alpha=.38, glass=True); Mh = lit('c_headlight', '#fff6dc', 1.6); Mt = lit('c_taillight', '#e2403a'); Mam = lit('c_amber', '#f0a030', 1.0)
    Mtr = M('c_trim', '#c3c9ce', .3); Mw = M('c_wire', '#efe2cc', .5)
    for m in (Mk, Mg, Mh, Mt, Mam, Mtr, Ms, Mp, Mc, Mw): lib.bevel(m, 0)
    sg = 8 if lo else 12
    # 前挡泥板 + 前叉（圆管）+ 鼓刹盖
    fender((YF, R), R, .065, .018, Mp, 20, 150, 4 if lo else 6)
    for sd in (1, -1): pipe([(sd * .055, YF, R), (sd * .05, YF + .06, .56), (sd * .04, -.53, .86)], .018, Mtr, 6)
    if not lo: cyl(.055, YF, R, .06, .025, Mtr, 14, axis='X')
    # 弧形前护板（前面鼓、背面平，往后倾）+ 奶白背板 + 圆大灯（镀铬圈）+ 转向灯
    loft_z([(.3, -.46, .15, .06, .03), (.5, -.5, .19, .08, .035), (.72, -.53, .19, .08, .035), (.9, -.55, .14, .065, .03), (.98, -.55, .08, .045, .02)], Mp, sg)
    loft_z([(.32, -.42, .13, .015, .015), (.86, -.5, .12, .015, .015)], Mc, sg)
    cyl(0, -.6, .8, .075, .03, Mtr, 18, axis='Y'); cyl(0, -.625, .8, .06, .012, Mh, 18, axis='Y')
    for sd in (1, -1): P2.superellipsoid((sd * .17, -.58, .9), (.028, .022, .018), .6, Mam, 8, 5)
    # 脚踏板（奶白、略圆）+ 防滑条
    loft_y([(-.44, .22, .15, .035, .35), (-.1, .22, .16, .035, .35), (.1, .24, .15, .04, .4)], Mc, sg)
    if not lo:
        for k in range(5): box(0, -.38 + k * .1, .255, .24, .025, .008, Mk)
    # 后车身：圆鼓鼓的侧盖（尾部收窄上翘）+ 坐垫 + 小靠背 + 后货架 + 尾灯
    loft_y([(.0, .36, .08, .1, .7), (.12, .44, .16, .17, .6), (.36, .49, .175, .2, .55), (.58, .52, .15, .17, .6), (.72, .56, .06, .08, .7)], Mp, sg)
    loft_y([(.0, .735, .09, .035, .5), (.1, .755, .145, .05, .45), (.42, .765, .145, .05, .45), (.54, .76, .1, .04, .5)], Ms, sg)
    P2.superellipsoid((0, .6, .93), (.13, .035, .1), .5, Ms, 10, 6)
    for sd in (1, -1): pipe([(sd * .13, .3, .7), (sd * .13, .62, .73), (sd * .12, .64, .86)], .012, Mc, 6)
    box(0, .76, .52, .15, .04, .06, Mt)
    for sd in (1, -1): P2.superellipsoid((sd * .14, .74, .55), (.025, .02, .018), .6, Mam, 8, 5)
    # 国标车的脚蹬：中轴 + 两根曲柄 + 脚踏；右侧链罩到后轮
    cyl(-.1, .02, .2, .035, .2, Mk, 10, axis='X')
    for sd in (1, -1):
        pipe([(sd * .1, .02, .2), (sd * .12, .1, .08)], .012, Mk, 6); box(sd * .17, .1, .065, .09, .05, .02, Mk)
    if not lo:
        loft_y([(.0, .2, .035, .04, .8, -.1), (.3, .2, .035, .035, .8, -.1), (YR, R, .03, .05, .8, -.1)], Mk, 8)
        cyl(-.06, YR, R, .08, .12, Mk, 14, axis='X')                                                 # 后轮毂电机
        pipe([(-.1, .05, .22), (-.24, .12, .02)], .012, Mk, 6)                                          # 侧撑
        pipe([(0, YR + .04, R + .22), (0, YR + .1, .3)], .01, Mk, 6); box(0, YR + .12, .2, .15, .012, .1, Mk)   # 牌照架
        box(0, YR + .15, R + .22, .1, .012, .03, Mt)
    # 前车篮（奶白铁丝）+ 篮架
    if lo: box(0, -.74, .6, .34, .24, .24, Mw)
    else:
        basket(0, -.75, .6, .34, .24, .24, Mw); pipe([(0, -.6, .66), (0, -.64, .82)], .012, Mk, 6)
    # 车把：立管 + 横把 + 握把 + 小挡风 + 圆后视镜 + 仪表
    pipe([(0, -.53, .86), (0, -.51, 1.1)], .022, Mp, 8)
    pipe([(-.32, -.48, 1.1), (-.14, -.5, 1.12), (.14, -.5, 1.12), (.32, -.48, 1.1)], .013, Mk, 6)
    for sd in (1, -1):
        pipe([(sd * .27, -.48, 1.1), (sd * .36, -.47, 1.1)], .02, Ms, 8)
        if not lo:
            pipe([(sd * .2, -.5, 1.12), (sd * .25, -.49, 1.3), (sd * .27, -.48, 1.38)], .007, Mk, 4); sph(sd * .27, -.48, 1.41, .045, Mp, 10, sz=.7)
    bar((0, -.58, 1.14), (0, -.63, 1.4), .36, .012, Mg)
    box(0, -.5, 1.12, .12, .05, .04, lit('i_gauge', '#7fe0ff', 1.3))
    SL.rider((0, .2, .8), shirt='#4f86e0', pants='#3d4a63', helmet='#f2c21b', arms_to=(0, -.5, 1.12), seg=6 if lo else 10)
    finish_body(lo)
    T, Rm, Wn = M('c_tire', '#26282b', .9), M('c_rim', '#e8dcc6', .45), M('c_wheelin', '#1c1e21', .7)
    wheels2((('wheel-front-left', 0, YF), ('wheel-back-left', 0, YR)), R, .08, T, Rm, Wn, 6, 'spoke', .64, 14, lo)


# ------------------------------------------------------------------ 共享单车：照哈啰单车第四代（路边成排停，实例多，面数压低）
def bike_share(lo):
    YF, YR, R = -.54, .54, .33
    Mg = M('c_body', '#93d6b2', .45); Mk = M('c_black', '#3a3d41', .6); Ms = M('i_seat', '#4a4c50', .85); Mt = lit('c_taillight', '#e2403a')
    Mw = M('c_wire', '#4a4d52', .6); Mal = M('c_trim', '#c9ced2', .35); Mlk = M('c_lock', '#f2f3f0', .45)
    for m in (Mg, Mk, Ms, Mt, Mw, Mal, Mlk): lib.bevel(m, 0)
    rs = 4 if lo else 5                      # 路边成排停几十辆：管子 5 边、轮圈少分段
    hd = V((0, -.4, .95)); bb = V((0, .02, .3)); st = V((0, .14, .84))
    # 低跨一体车架：弯下管（转向头 → 中轴）、立管、后上叉 / 后下叉、前叉
    pipe([hd, (0, -.33, .7), (0, -.18, .42), (0, -.05, .31), bb], .036, Mg, rs)
    pipe([bb, (0, .08, .55), st], .032, Mg, rs)
    for sd in (1, -1):
        pipe([bb + V((sd * .04, 0, 0)), (sd * .06, YR, R)], .018, Mg, rs)
        pipe([st + V((sd * .03, 0, -.08)), (sd * .06, YR, R)], .016, Mg, rs)
        pipe([(sd * .045, YF, R), (sd * .045, -.47, .72), hd + V((sd * .03, 0, -.06))], .018, Mg, rs)
    pipe([hd - V((0, 0, .08)), hd + V((0, -.02, .12))], .028, Mg, rs)
    # 座杆 + 坐垫（细分的鞍座）
    pipe([st, st + V((0, .04, .16))], .016, Mal, rs)
    loft_y([(.08, 1.0, .04, .025, .6), (.14, 1.02, .07, .035, .5), (.3, 1.03, .1, .04, .5), (.36, 1.02, .08, .03, .6)], Ms, 8)
    # 车把：立管 + 弯把 + 握把 + 车铃
    pipe([(0, -.41, 1.07), (0, -.44, 1.15)], .018, Mk, rs)
    pipe([(-.3, -.36, 1.15), (-.12, -.44, 1.16), (.12, -.44, 1.16), (.3, -.36, 1.15)], .012, Mk, rs)
    for sd in (1, -1): pipe([(sd * .25, -.38, 1.15), (sd * .34, -.34, 1.15)], .02, Ms, rs)
    if not lo: sph(-.14, -.44, 1.19, .022, Mal, 8)
    # 链盒（右侧整块）+ 中轴 + 脚蹬
    loft_y([(-.08, .3, .02, .1, .7, -.07), (.1, .3, .025, .11, .7, -.07), (YR - .05, R + .02, .02, .06, .7, -.07)], Mg, 8)
    for sd in (1, -1):
        pipe([(sd * .08, .02, .3), (sd * .09, .1, .16)], .012, Mk, 5); box(sd * .14, .1, .15, .08, .05, .02, Mk)
    # 挡泥板（前后）+ 后轮智能锁（白盒）+ 尾灯 + 反光片 + 前车筐（深灰网）
    fender((YF, R), R, .045, .012, Mg, 25, 150, 4 if lo else 6); fender((YR, R), R, .045, .012, Mg, 40, 175, 4 if lo else 6)
    box(0, YR - .2, R + .2, .1, .14, .09, Mlk); box(0, YR + .37, .62, .06, .02, .04, Mt)
    if lo: box(0, -.62, .86, .34, .28, .22, Mw)
    else:
        basket(0, -.62, .86, .34, .28, .22, Mw, n=4, r=.006); pipe([(0, -.46, .92), (0, -.5, .86)], .012, Mk, 5)
        pipe([(-.06, .28, .24), (-.2, .36, .02)], .012, Mk, 5)                                                  # 侧撑
    finish_body(lo)
    # 轮子：实心胎（圆环）+ 浅绿五辐一体轮 + 轮心；低模就一个扁圆柱
    for nm, y in (('wheel-front-left', YF), ('wheel-back-left', YR)):
        lib.BMS.clear()
        if lo: cyl(-.025, 0, 0, R, .05, M('c_tire', '#3a3d41', .9), 12, axis='X'); cyl(.027, 0, 0, R * .25, .01, Mg, 8, axis='X')
        else:
            Mt_ = M('c_tire', '#3a3d41', .9); Mr_ = M('c_rim', '#93d6b2', .45)
            ring((0, 0, 0), R - .025, .026, Mt_, 16, 5); ring((0, 0, 0), R - .065, .014, Mr_, 16, 4)
            for k in range(5):
                a = 2 * PI * k / 5 + .3; bar((0, 0, 0), (0, math.cos(a) * (R - .07), math.sin(a) * (R - .07)), .03, .045, Mr_, up=(1, 0, 0))
            cyl(-.04, 0, 0, .05, .08, Mr_, 10, axis='X')
        C.group(nm, loc=(0, y, R), bevel=0)


# ------------------------------------------------------------------ 快递三轮：照金彭封闭式快递三轮
def trike(lo):
    L, R = 3.1, .27; Y0 = -L / 2; yF, yR = Y0 + .45, Y0 + .45 + 2.0
    Mb = M('c_body', '#ece0c4', .5); Mbl = M('c_roof', '#6ba7d8', .45); Mbox = M('c_box', '#55595f', .55); Mk = M('c_black', '#2a2c2f', .6)
    Mg = mat('c_glass', '#8fa9b4', .08, .1, alpha=.38, glass=True); Ms = M('i_seat', '#3d5f92', .8); Mfl = M('i_floor', '#4a4e53', .9)
    Mh = lit('c_headlight', '#fff6dc', 1.6); Mt = lit('c_taillight', '#e2403a'); Mam = lit('c_amber', '#f0a030', 1.0); Mtr = M('c_trim', '#c3c9ce', .3)
    Mseam = M('c_seam', '#3e4247', .6)
    for m in (Mk, Mg, Ms, Mfl, Mh, Mt, Mam, Mtr, Mseam, Mb, Mbl): lib.bevel(m, 0)
    lib.bevel(Mbox, 0 if lo else .04)
    sg = 10 if lo else 14
    # 弧形前脸：包住前轮上半、往上收成驾驶室前围（细分曲面）；天蓝前挡泥；两只大灯（镀铬圈）+ 转向灯 + 中间小格栅
    loft_z([(.3, yF - .02, .3, .2, .22), (.55, yF - .04, .38, .26, .26), (.78, yF + .02, .42, .26, .3), (.98, yF + .08, .44, .2, .3), (1.05, yF + .1, .42, .16, .28)], Mb, sg)
    fender((yF, R), R, .16, .025, Mbl, 15, 165, 4 if lo else 7)
    for sd in (1, -1):
        y_ = yF - .27
        cyl(sd * .22, y_ + .02, .8, .065, .03, Mtr, 16, axis='Y'); cyl(sd * .22, y_ - .005, .8, .052, .012, Mh, 16, axis='Y')
        P2.superellipsoid((sd * .34, y_ + .07, .74), (.03, .025, .025), .6, Mam, 8, 5)
    if not lo:
        for k in range(3): box(0, yF - .29, .6 + k * .05, .22, .02, .015, Mk)
    pipe([(0, yF + .04, R), (0, yF + .12, .9)], .035, Mk, 8)                                                      # 前叉
    # 驾驶室：地板、侧围板（米色 + 天蓝腰线）、前后立柱（圆管）、斜挡风 + 黑框 + 雨刮、仪表台、天蓝弧顶、座椅、车把、后视镜
    box(0, Y0 + 1.0, .4, 1.1, 1.0, .06, Mfl)
    for sd in (1, -1):
        loft_y([(Y0 + .55, .62, .02, .2, .5, sd * .57), (Y0 + 1.48, .62, .02, .2, .5, sd * .57)], Mb, 6)
        box(sd * .58, Y0 + 1.0, .8, .03, .92, .05, Mbl)
        pipe([(sd * .52, Y0 + .62, .98), (sd * .5, Y0 + .82, 1.88)], .03, Mb, 8); pipe([(sd * .58, Y0 + 1.47, .42), (sd * .58, Y0 + 1.47, 1.9)], .035, Mb, 8)
    bar((0, Y0 + .62, .98), (0, Y0 + .82, 1.88), .98, .016, Mg)
    pipe([(-.5, Y0 + .62, .98), (.5, Y0 + .62, .98)], .02, Mk, 6); pipe([(-.5, Y0 + .82, 1.88), (.5, Y0 + .82, 1.88)], .02, Mk, 6)
    if not lo: pipe([(.05, Y0 + .64, 1.02), (.35, Y0 + .69, 1.3)], .008, Mk, 4)                                  # 雨刮
    loft_y([(Y0 + .58, .86, .52, .08, .4), (Y0 + .78, .9, .54, .1, .4)], Mb, 8)
    loft_y([(Y0 + .74, 1.92, .6, .05, .3), (Y0 + 1.1, 1.96, .64, .06, .3), (Y0 + 1.52, 1.94, .64, .05, .3)], Mbl, 10)
    loft_y([(Y0 + 1.08, .66, .24, .05, .4), (Y0 + 1.38, .67, .25, .06, .4)], Ms, 8)
    P2.superellipsoid((0, Y0 + 1.46, .98), (.24, .05, .26), .5, Ms, 10, 6); box(0, Y0 + 1.25, .46, .44, .36, .16, Mk)
    pipe([(-.32, Y0 + .9, 1.06), (-.12, Y0 + .86, 1.08), (.12, Y0 + .86, 1.08), (.32, Y0 + .9, 1.06)], .014, Mk, 6)
    for sd in (1, -1): pipe([(sd * .28, Y0 + .9, 1.06), (sd * .36, Y0 + .91, 1.06)], .02, Mk, 6)
    if not lo:
        box(0, Y0 + .74, .96, .16, .04, .06, lit('i_gauge', '#7fe0ff', 1.3))
        for sd in (1, -1): pipe([(sd * .6, Y0 + .7, 1.0), (sd * .72, Y0 + .64, 1.18)], .01, Mk, 5); P2.superellipsoid((sd * .74, Y0 + .64, 1.24), (.03, .015, .07), .6, Mk, 8, 5)
    # 货箱：深灰圆角大箱 + 横向压筋 + 侧门缝 + 后双开门（铰链 + 两根锁杆）+ 顶上示廓灯；底盘；天蓝后挡泥
    y0b, y1b = Y0 + 1.5, L / 2 - .02
    box(0, (y0b + y1b) / 2, .5, 1.26, y1b - y0b, 1.45, Mbox)
    if not lo:
        for sd in (1, -1):
            for z in (.85, 1.25, 1.65): box(sd * .632, (y0b + y1b) / 2, z, .012, y1b - y0b - .16, .03, Mseam)
            for y in (y0b + .08, y1b - .08): box(sd * .632, y, .58, .01, .025, 1.3, Mseam)
            pipe([(sd * .02, y1b + .02, .6), (sd * .02, y1b + .02, 1.88)], .012, Mtr, 5)
            pipe([(sd * .32, y1b + .02, .6), (sd * .32, y1b + .02, 1.88)], .012, Mtr, 5)
            for z in (.7, 1.75): box(sd * .6, y1b + .01, z, .04, .02, .1, Mk)
            P2.superellipsoid((sd * .5, y1b - .2, 1.96), (.04, .03, .02), .6, Mam, 8, 5)
        box(0, y1b + .004, 1.2, .012, .01, 1.3, Mseam)
    box(0, (y0b + y1b) / 2, .32, .9, y1b - y0b, .16, Mk)
    for sd in (1, -1):        # 后挡泥（天蓝，顺着车轮上沿的弧）+ 尾灯 + 转向灯
        loft_y([(yR - .38, .34, .11, .03, .5, sd * .52), (yR - .2, .55, .12, .03, .5, sd * .52), (yR + .1, .6, .12, .03, .5, sd * .52), (yR + .38, .42, .11, .03, .5, sd * .52)], Mbl, 6)
        box(sd * .5, y1b + .01, .42, .12, .02, .08, Mt); box(sd * .36, y1b + .01, .42, .1, .02, .08, Mam)
    box(0, y1b + .05, .3, 1.0, .06, .06, Mk)                                                                       # 后保险杠
    if not lo: box(0, y1b + .03, .44, .2, .012, .11, Mk)                                                           # 牌照位
    SL.rider((0, Y0 + 1.25, .74), shirt='#2b7fd6', pants='#3d4a63', helmet='#f2f2ee', arms_to=(0, Y0 + .88, 1.07), seg=6 if lo else 10)
    finish_body(lo)
    T, Rm, Wn = M('c_tire', '#26282b', .9), M('c_rim', '#e2d6bc', .45), M('c_wheelin', '#1c1e21', .7)
    wheels2((('wheel-front-left', 0, yF), ('wheel-back-left', .52, yR), ('wheel-back-right', -.52, yR)), R, .16, T, Rm, Wn, 6, 'spoke', .62, 14, lo)


# ------------------------------------------------------------------ 观光电瓶车：照绿通 LT-S14 四排座
def cart(lo):
    L, W, R = 5.0, 1.45, .28; Y0 = -L / 2; yF, yR = Y0 + .95, Y0 + .95 + 3.25
    Mw = M('c_body', '#f2f3f0', .45); Mrf = M('c_roof', '#9fcdea', .45); Mst = M('i_seat', '#e3d2b0', .85); Mfl = M('i_floor', '#7d8287', .9)
    Mg = mat('c_glass', '#8fa9b4', .08, .1, alpha=.38, glass=True); Mk = M('c_black', '#2a2c2f', .6); Mgr = M('c_trim', '#b9bec2', .35)
    Mh = lit('c_headlight', '#fff6dc', 1.6); Mt = lit('c_taillight', '#e2403a'); Mam = lit('c_amber', '#f0a030', 1.0); Mpo = M('c_post', '#eef0ee', .45)
    for m in (Mst, Mfl, Mg, Mk, Mgr, Mh, Mt, Mam, Mrf, Mpo, Mw): lib.bevel(m, 0)
    sg = 6 if lo else 14; ps = 4 if lo else 8
    # 底座：白色侧裙（带轮拱）——沿用原来的轮拱轮廓，车身高度不变
    SL.extrude_profile(SL.arch_profile(Y0 + .05, L / 2, .25, .62, [(yF, R + .07), (yR, R + .07)], r_top=.1, z_arch=R), -W / 2, W / 2, M('c_skirt', '#f2f3f0', .45))   # 侧裙轮廓不细分（细分会把轮拱吃掉）
    # 圆润前机盖（细分）：从保险杠往后抬到挡风下沿；两只大灯嵌在机盖前角（镀铬圈）+ 转向灯 + 下格栅
    loft_y([(Y0 + .02, .46, .58, .16, .35), (Y0 + .2, .58, .68, .22, .3), (Y0 + .5, .66, .7, .24, .3), (Y0 + .8, .74, .7, .2, .3)], Mw, sg)
    for sd in (1, -1):
        y_ = Y0 + .1
        P2.superellipsoid((sd * .46, y_, .66), (.1, .03, .07), .5, Mgr, 10, 6); P2.superellipsoid((sd * .46, y_ - .012, .66), (.08, .03, .055), .5, Mh, 10, 6)
        P2.superellipsoid((sd * .62, y_ + .03, .58), (.03, .02, .02), .6, Mam, 8, 5)
    if not lo:
        for k in range(3): box(0, Y0 + .02, .4 + k * .045, .5, .02, .015, Mk)
    pipe([(-.7, Y0 - .02, .3), (-.3, Y0 - .06, .3), (.3, Y0 - .06, .3), (.7, Y0 - .02, .3)], .05, Mk, ps)                 # 前保险杠（黑色圆杠）
    # 挡风玻璃（斜）+ 黑框 + 雨刮；仪表台 + 方向盘
    bar((0, Y0 + .8, 1.0), (0, Y0 + .92, 1.84), 1.3, .015, Mg)
    for sd in (1, -1): pipe([(sd * .67, Y0 + .79, .95), (sd * .67, Y0 + .92, 1.88)], .03, Mpo, ps)
    pipe([(-.66, Y0 + .8, 1.0), (.66, Y0 + .8, 1.0)], .018, Mk, 6)
    if not lo: pipe([(.05, Y0 + .81, 1.04), (.4, Y0 + .85, 1.3)], .008, Mk, 4)
    loft_y([(Y0 + .82, .82, .66, .12, .4), (Y0 + 1.02, .86, .66, .1, .4)], M('i_dash', '#5a5f64', .7), 8)
    if not lo: ring((.32, Y0 + 1.1, 1.08), .16, .015, Mk, 16, 5, axis='Y')
    pipe([(.32, Y0 + .98, .92), (.32, Y0 + 1.1, 1.08)], .02, Mk, 6)
    if not lo:
        for sd in (1, -1): pipe([(sd * .67, Y0 + .85, 1.2), (sd * .8, Y0 + .8, 1.25)], .01, Mk, 5); P2.superellipsoid((sd * .83, Y0 + .8, 1.25), (.03, .015, .06), .6, Mk, 8, 5)
    # 地板 + 四排座：白座箱、圆润的米色坐垫和靠背（细分）、两头白扶手（圆管）；侧面黑色踏板
    box(0, (Y0 + 1.0 + L / 2) / 2, .6, W - .06, L / 2 - Y0 - 1.0, .03, Mfl)
    rows = [Y0 + 1.42, Y0 + 2.42, Y0 + 3.42, Y0 + 4.42]
    for y in rows:
        box(0, y, .62, W - .2, .4, .16, Mw)
        loft_y([(y - .2, .82, .6, .05, .4), (y + .18, .83, .6, .05, .4)], Mst, 4 if lo else 8)
        if lo: box(0, y + .24, .88, W - .14, .08, .44, Mst)
        else: loft_z([(.88, y + .22, .6, .03, .03), (1.32, y + .26, .58, .035, .035)], Mst, 8)
        if not lo:
            for sd in (1, -1): pipe([(sd * .68, y - .2, .78), (sd * .68, y - .2, 1.06), (sd * .68, y + .18, 1.06), (sd * .68, y + .18, .8)], .016, Mpo, 6)
    if not lo:
        for sd in (1, -1): box(sd * (W / 2 + .03), (Y0 + 1.2 + yR - .4) / 2, .33, .08, yR - .4 - Y0 - 1.2, .03, Mk)
    # 顶棚立柱（圆管）+ 浅蓝弧顶（细分）+ 顶棚加强筋
    for y in (Y0 + 1.15, Y0 + 2.15, Y0 + 3.15, Y0 + 4.15, L / 2 - .08):
        for sd in (1, -1): pipe([(sd * .67, y, .62), (sd * .67, y, 1.9)], .028, Mpo, ps)
    loft_y([(Y0 + .82, 1.9, .74, .05, .3), (Y0 + 1.2, 1.94, .78, .07, .3), (L / 2 - .3, 1.94, .78, .07, .3), (L / 2 + .04, 1.9, .74, .05, .3)], Mrf, 10)
    if not lo:
        for k in range(8): box(0, Y0 + 1.1 + k * .5, 2.0, W - .1, .05, .015, M('c_roofrib', '#8bbfe0', .5))
    # 车尾：保险杠、尾灯、转向灯、牌照位
    box(0, L / 2 + .02, .26, W - .1, .06, .12, Mk)
    for sd in (1, -1): P2.superellipsoid((sd * .56, L / 2 + .01, .5), (.06, .02, .08), .5, Mt, 8, 5); box(sd * .56, L / 2 + .012, .38, .1, .02, .04, Mam)
    if not lo: box(0, L / 2 + .015, .38, .26, .012, .12, Mk)
    # 司机 + 一个乘客
    SL.rider((.32, Y0 + 1.42, .84), shirt='#3f8f6a', arms_to=(.32, Y0 + 1.08, 1.08), seg=6 if lo else 10)
    if not lo: SL.rider((-.3, Y0 + 2.42, .84), shirt='#e2554a', pants='#5a6f8f', hair='#6b4a32')
    finish_body(lo)
    SL.wheels(.95, 3.25, 1.28, R, .18, dict(rim='#c9ced2', dish=.04), 6, 'steel', .6, Y=lambda x: x + Y0, seg=14, simple=lo)


ALL = {'cart_sightseeing': cart, 'trike_express': trike, 'ebike_city': ebike, 'bike_share': bike_share}
if __name__ == '__main__':
    for k in ([a for a in lib.ARGS if a in ALL] or list(ALL)):
        SL.export_two(k, ALL[k])
