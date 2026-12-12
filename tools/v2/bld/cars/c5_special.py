# 汽车第三批（二）· 特种车 8 款进街道车流（2026-11-30）：第二批标准（拼装件、不做内饰、深色车窗、近处 / 远处两档，street_lib.export_two）
# 参考：参考图/汽车/<key>_前.png、_后.png；blender -b -P c5_special.py -- <key>（不给就全做）
# 平头卡车驾驶室（消防、环卫、洒水、搅拌、厢式快递共用）一个函数 coe_cab；车门开在两侧；警灯材质 c_siren_r / c_siren_b（street_cars.js 认出来让它闪）
# 坐标：Blender，车头朝 −Y，原点在底面中心
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import bpy, bmesh, lib
from lib import mat, box, cyl, sph, bar, loft
from mathutils import Vector, Matrix
import carlib as C
import parts2 as P2
import street_lib as SL

V = Vector


def M(key, col, r=.55, **k): return mat(key, col, r, **k)
def lit(key, col, e=1.4): return mat(key, col, .3, 0, e, lit=True)
def mats(lo):
    D = dict(glass=mat('c_glass', '#33424d', .08, .1, alpha=.42, glass=True), frame=M('c_frame', '#26292c'), black=M('c_black', '#2a2c2f', .6), chassis=M('c_chassis', '#2f3236', .7),
             grey=M('c_trim', '#9aa0a6', .45), head=lit('c_headlight', '#fff6dc', 1.6), tail=lit('c_taillight', '#e2403a'), amber=lit('c_amber', '#f0a030', 1.0),
             red=M('c_reflect', '#d8332c', .4), white=M('c_reflect2', '#eeeeea', .4), sr=lit('c_siren_r', '#ff3a30', 1.2), sb=lit('c_siren_b', '#2f6bff', 1.2))
    for m in D.values(): lib.bevel(m, 0)
    return D


def coe_cab(y0, Lc, W, H, Mc, D, lo, zb=.55, crew=False, low_bumper=None):
    """平头驾驶室：前脸竖直、顶角圆；大前挡（黑框）、侧窗、门缝、格栅、大灯、保险杠、大后视镜、顶灯。返回驾驶室后沿 y"""
    lib.bevel(Mc, 0 if lo else .05)
    SL.extrude_profile(SL.arch_profile(y0, y0 + Lc, zb, H, [], r_top=.3), -W / 2, W / 2, Mc)
    ws0 = H * .5 + .12
    box(0, y0 - .012, ws0 - .04, W - .12, .02, H - .3 - ws0 + .08, D['frame']); box(0, y0 - .025, ws0, W - .22, .02, H - .38 - ws0, D['glass'])
    for sd in (1, -1):
        x = sd * (W / 2 + .005)
        box(x, y0 + .2 + (Lc * .42 if not crew else Lc * .3) / 2, ws0 + .06, .02, (Lc * .42 if not crew else Lc * .3), H - .42 - ws0, D['glass'])
        if crew: box(x, y0 + Lc * .55 + Lc * .15, ws0 + .06, .02, Lc * .3, H - .42 - ws0, D['glass'])
        if not lo:
            for yy in ([y0 + .12, y0 + Lc * .62] if not crew else [y0 + .12, y0 + Lc * .5, y0 + Lc - .1]):
                box(x + sd * .004, yy, zb + .1, .01, .02, H - zb - .5, D['black'])
            box(x + sd * .01, y0 + Lc * .5, ws0 - .25, .02, .14, .04, D['grey'])
        # 大后视镜：臂 + 竖长镜壳
        bar((sd * (W / 2 - .05), y0 + .1, H - .55), (sd * (W / 2 + .28), y0 - .12, H - .6), .05, .05, D['frame'])
        box(sd * (W / 2 + .3), y0 - .14, H - 1.05, .1, .14, .5, D['frame'])
        box(sd * (W / 2 - .3), y0 - .03, .78, .36, .04, .2, D['head']); box(sd * (W / 2 - .1), y0 - .03, .78, .1, .04, .2, D['amber'])
        box(sd * (W / 2 - .22), y0 + .1, H + .0, .1, .06, .06, D['amber'])
    box(0, y0 - .03, .78, W * .42, .04, .4, D['black'])                               # 格栅
    if not lo:
        for k in range(4): box(0, y0 - .05, .82 + k * .09, W * .4, .02, .025, D['grey'])
    box(0, y0 - .04, .38 if low_bumper is None else low_bumper, W + .02, .14, .3, D['black'])   # 保险杠
    return y0 + Lc


def chassis(y0, y1, W, z=.55, h=.24, D=None):
    for sd in (1, -1): box(sd * .45, (y0 + y1) / 2, z, .14, y1 - y0, h, D['chassis'])


def guards(y0, y1, W, D, lo, zs=(.6, .82)):
    """红白反光侧护栏（两根横杆）"""
    for sd in (1, -1):
        for z in zs[:1] if lo else zs:
            n = 6
            for k in range(n): box(sd * (W / 2 - .06), y0 + (k + .5) * (y1 - y0) / n, z, .04, (y1 - y0) / n, .08, D['red'] if k % 2 else D['white'])


def wheels(axles, TR, R, W_, rim='#c9ced2', lo=False, dual=()):
    SL.wheels(0, 0, TR, R, W_, dict(rim=rim, dish=.06), 6, 'steel', .6, Y=lambda y: y, seg=12, axles=axles, simple=lo)


S = {}
def veh(k):
    def d(f): S[k] = f; return f
    return d


# ------------------------------------------------------------------ 救护车：高顶厢式、白车身 + 红腰线、车顶红蓝警灯排
@veh('car_ambulance')
def ambulance(lo):
    D = mats(lo); Mw = M('c_body', '#f2f3f1', .5); L, W, R = 5.5, 2.0, .36; y0, y1 = -L / 2, L / 2; yF, yR = y0 + .95, y0 + .95 + 3.6
    lib.bevel(Mw, 0 if lo else .05)
    base = SL.arch_profile(y0, y1, .32, 2.6, [(yF, R + .08), (yR, R + .08)], z_arch=R)[:-2]
    top = [(y1, 2.45), (y1 - .15, 2.6), (y0 + 1.45, 2.62), (y0 + .82, 1.22), (y0 + .1, 1.0), (y0, .82)]
    SL.extrude_profile(base + top, -W / 2, W / 2, Mw)
    bar((0, y0 + .84, 1.24), (0, y0 + 1.42, 2.5), W - .2, .02, D['glass'])                 # 斜前挡
    for sd in (1, -1):
        x = sd * (W / 2 + .005)
        box(x, y0 + 1.75, 1.45, .02, .7, .7, D['glass']); box(x, y0 + 3.3, 1.5, .02, 1.9, .65, D['glass'])
        for z0, z1 in ((1.02, 1.12), (1.18, 1.22)): box(x, 0, z0, .01, L - .6, z1 - z0, D['red'])   # 红腰线
        if not lo:
            for yy in (y0 + 1.2, y0 + 2.25): box(x + sd * .004, yy, .5, .01, .02, 1.75, D['black'])
        box(sd * .72, y1 + .01, .9, .16, .03, .5, D['tail'])
        bar((sd * (W / 2 - .05), y0 + 1.05, 1.32), (sd * (W / 2 + .2), y0 + .95, 1.38), .04, .04, D['frame']); box(sd * (W / 2 + .22), y0 + .93, 1.28, .06, .1, .22, D['frame'])
        box(sd * .68, y0 + .02, .72, .32, .04, .14, D['head'])
        box(sd * (W / 2 - .1), y1 - .1, 2.6, .14, .1, .1, D['sr'] if sd > 0 else D['sb'])     # 车尾两角小警灯
    box(0, y0 + .02, .6, .7, .04, .22, D['black']); box(0, y0 - .02, .3, W + .02, .14, .26, D['black']); box(0, y1 + .02, .3, W + .02, .12, .24, D['black'])
    box(0, y1 + .02, 1.25, W - .5, .02, .9, D['glass']); box(0, y1 + .025, 1.2, .02, .01, 1.1, D['black'])
    for m_, l0 in ((D['sr'], -.6), (D['sb'], -.2), (D['sb'], .2), (D['sr'], .6)): box(l0, y0 + 1.7, 2.62, .36, .3, .12, m_)   # 车顶警灯排：红蓝蓝红
    if not lo: box(0, 1.0, 2.62, 1.0, .9, .14, M('c_roofac', '#dfe2e3', .5))
    C.group('body', bevel=0); wheels([(yF, 'front'), (yR, 'back')], 1.7, R, .23, lo=lo)


# ------------------------------------------------------------------ 消防车：红色加长双排驾驶室 + 厢体（卷帘储物格）+ 车顶折叠云梯
@veh('truck_fire')
def fire(lo):
    D = mats(lo); Mr = M('c_body', '#d8302a', .5); L, W, R = 9.0, 2.5, .5; y0, y1 = -L / 2, L / 2; yF, yR = y0 + 1.5, y0 + 6.3
    yc = coe_cab(y0, 2.7, W, 3.0, Mr, D, lo, crew=True)
    lib.bevel(Mr, 0 if lo else .04)
    box(0, (yc + .05 + y1) / 2, .9, W, y1 - yc - .05, 1.85, Mr)                         # 厢体
    Msh = M('c_shutter', '#c9ced2', .4)
    for sd in (1, -1):
        x = sd * (W / 2 + .004)
        for k in range(3):
            a = yc + .25 + k * (y1 - yc - .5) / 3; b = a + (y1 - yc - .5) / 3 - .12
            box(x, (a + b) / 2, 1.1, .02, b - a, 1.4, Msh)
            if not lo:
                for j in range(8): box(x + sd * .006, (a + b) / 2, 1.18 + j * .16, .01, b - a - .04, .02, D['grey'])
        box(x, (yc + y1) / 2, .92, .03, y1 - yc, .1, D['grey'])
    # 云梯：两根银色梯梁 + 横档，前端伸到驾驶室顶上；后面转台
    Mlad = M('c_ladder', '#a9b0b6', .35); zl = 3.0; zt = 3.42                                   # 云梯是桁架（参考图）：上下两层梯梁 + 竖杆 + 斜撑
    ya, yb_ = y1 - .6, y0 + .5
    for sd in (1, -1):
        bar((sd * .45, ya, zl), (sd * .45, yb_, zl), .1, .14, Mlad); bar((sd * .45, ya, zt), (sd * .45, yb_ + .3, zt), .08, .1, Mlad)
        n = 6 if lo else 12
        for k in range(n + 1):
            yy = ya + (yb_ + .3 - ya) * k / n; bar((sd * .45, yy, zl), (sd * .45, yy, zt), .05, .05, Mlad)
            if k < n and not lo: bar((sd * .45, yy, zl), (sd * .45, ya + (yb_ + .3 - ya) * (k + 1) / n, zt), .04, .04, Mlad)
    for k in range(0 if lo else 22): yy = y0 + .6 + k * (y1 - y0 - 1.3) / 21; bar((-.45, yy, zl), (.45, yy, zl), .04, .04, Mlad)
    box(-.0, yb_ + .1, zl - .05, 1.15, .5, .6, Mlad)                                             # 梯头的工作斗
    box(0, y1 - 1.0, 2.75, 1.2, 1.2, .3, Mr); box(0, y1 - .6, zl - .1, 1.1, .3, .25, Mlad)
    for m_, l0 in ((D['sr'], -.7), (D['sb'], -.25), (D['sr'], .25), (D['sb'], .7)): box(l0, y0 + .5, 3.0, .4, .3, .12, m_)
    for sd in (1, -1): box(sd * .95, y1 + .02, 1.1, .2, .03, .4, D['tail']); box(sd * .95, y1 + .02, 2.3, .14, .03, .14, D['sr'] if sd > 0 else D['sb'])
    if not lo:
        for sd in (1, -1):
            for k in range(8): box(sd * .7, y1 + .05, 1.0 + k * .22, .4, .03, .03, D['grey'])      # 车尾爬梯
    box(0, y1 - .05, .55, W, .12, .3, D['black']); chassis(y0 + 1, y1 - .2, W, D=D)
    C.group('body', bevel=0); wheels([(yF, 'front'), (yR, 'back')], 2.0, R, .32, lo=lo)


# ------------------------------------------------------------------ 环卫车：白驾驶室 + 绿色压缩厢（白波浪条）+ 后填料斗
@veh('truck_sanitation')
def sanitation(lo):
    D = mats(lo); Mw = M('c_body', '#f2f3f1', .5); Mg = M('c_body2', '#7cc243', .5); L, W, R = 6.0, 2.25, .42; y0, y1 = -L / 2, L / 2; yF, yR = y0 + 1.05, y0 + 4.35
    yc = coe_cab(y0, 1.8, W, 2.6, Mw, D, lo)
    lib.bevel(Mg, 0 if lo else .06)
    SL.extrude_profile(SL.arch_profile(yc + .1, y1 - .9, 1.0, 2.7, [], r_top=.25), -W / 2 + .02, W / 2 - .02, Mg)
    # 后填料斗：往后斜的绿色大斗 + 两根液压杆
    pts = [(y1 - .9, .75), (y1 - .02, .75), (y1 - .02, 1.4), (y1 - .5, 2.6), (y1 - .9, 2.6)]
    SL.extrude_profile(pts, -W / 2 + .05, W / 2 - .05, Mg)
    for sd in (1, -1):
        bar((sd * (W / 2 - .02), y1 - 1.6, 1.3), (sd * (W / 2 - .02), y1 - .4, 2.3), .07, .07, D['grey'])
        x = sd * (W / 2 - .015); ys = [yc + .3 + k * (y1 - 1.0 - yc - .3) / 16 for k in range(17)]
        z = lambda y: 1.55 + .25 * math.sin((y - yc) * 1.7)
        SL.side_strip(x, [(y, z(y)) for y in ys], [(y, z(y) + .14) for y in ys], D['white'], sd)
        if not lo: SL.side_strip(x, [(y, z(y) - .26) for y in ys], [(y, z(y) - .2) for y in ys], D['white'], sd)
        box(sd * .9, y1 + .01, .95, .16, .03, .2, D['tail'])
    guards(yc + .2, yR - R - .2, W, D, lo); chassis(y0 + .8, y1 - .3, W, D=D)
    C.group('body', bevel=0); wheels([(yF, 'front'), (yR, 'back')], 1.85, R, .28, lo=lo)


# ------------------------------------------------------------------ 洒水车：白驾驶室 + 浅蓝椭圆大水罐（护栏、爬梯）+ 车尾喷水管
@veh('truck_sprinkler')
def sprinkler(lo):
    D = mats(lo); Mw = M('c_body', '#f2f3f1', .5); Mb = M('c_body2', '#8fc8ea', .45); L, W, R = 8.0, 2.4, .48; y0, y1 = -L / 2, L / 2; yF, yR = y0 + 1.25, y0 + 5.65
    yc = coe_cab(y0, 2.0, W, 2.75, Mw, D, lo)
    a, b = yc + .25, y1 - .9; zc = 1.95; seg = 12 if lo else 20
    bm = lib.bm_of(Mb)
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=1.0, radius2=1.0, depth=b - a, matrix=Matrix.Translation((0, (a + b) / 2, zc)) @ Matrix.Rotation(math.pi / 2, 4, 'X') @ Matrix.Diagonal((1.12, .9, 1, 1)))
    P2.superellipsoid((0, a, zc), (1.12, .22, .9), .9, Mb, seg, 8); P2.superellipsoid((0, b, zc), (1.12, .22, .9), .9, Mb, seg, 8)   # 两头鼓起的封头
    cyl(0, (a + b) / 2, zc + .88, .32, .14, Mb, 14)                                                         # 顶上人孔
    if not lo:
        for sd in (1, -1):                                                                                   # 罐顶护栏
            bar((sd * .55, a + .4, zc + 1.15), (sd * .55, b - .4, zc + 1.15), .04, .04, Mb)
            for yy in (a + .4, (a + b) / 2, b - .4): bar((sd * .55, yy, zc + .82), (sd * .55, yy, zc + 1.15), .04, .04, Mb)
        for k in range(7): bar((.5, b + .25, .9 + k * .25), (-.0, b + .25, .9 + k * .25), .03, .03, Mb)
    for sd in (1, -1): bar((sd * .6, b + .3, .7), (sd * .6, b + .3, 2.6), .05, .05, Mb)
    bar((-1.1, y1 + .1, .55), (1.1, y1 + .1, .55), .1, .1, Mb)                                              # 车尾喷水横管
    if not lo:
        for k in range(7): x = -1.0 + k * .33; bar((x, y1 + .1, .55), (x, y1 + .25, .42), .04, .04, Mb)
    box(0, (a + b) / 2, .9, 1.4, b - a, .2, D['chassis'])
    for sd in (1, -1): box(sd * .95, y1 - .05, .95, .16, .03, .18, D['tail'])
    guards(yc + .2, yR - R - .2, W, D, lo); chassis(y0 + .8, y1 - .2, W, D=D)
    C.group('body', bevel=0); wheels([(yF, 'front'), (yR, 'back')], 1.95, R, .3, lo=lo)


# ------------------------------------------------------------------ 水泥搅拌车：红驾驶室 + 倾斜白色搅拌罐（螺旋纹）+ 料斗 / 溜槽 / 爬梯，三根轴
@veh('truck_mixer')
def mixer(lo):
    D = mats(lo); Mr = M('c_body', '#d8302a', .5); Md = M('c_body2', '#e9e6df', .5); L, W, R = 9.0, 2.5, .5; y0, y1 = -L / 2, L / 2
    yF, yR1, yR2 = y0 + 1.35, y0 + 5.7, y0 + 7.05
    yc = coe_cab(y0, 2.1, W, 2.95, Mr, D, lo)
    # 搅拌罐：沿一根往后上方倾斜的轴放样（前端细、中间最粗、后端收口）
    p0, p1 = V((0, yc + .35, 2.0)), V((0, y1 - 1.1, 2.75)); ax = (p1 - p0); Lx = ax.length; ax.normalize()
    up = V((0, -ax.z, ax.y)); rings = []; seg = 12 if lo else 20
    prof = [(0, .55), (.12, 1.0), (.45, 1.25), (.75, 1.05), (1.0, .55)]
    Mdr = M('c_drum', '#e9e6df', .5); bm = lib.bm_of(Mdr); R_ = []        # c_drum*：街车着色器绕罐轴转（street_cars.js）
    for t, r in prof:
        c = p0 + ax * Lx * t; ring = []
        for k in range(seg):
            a = 2 * math.pi * k / seg; ring.append(bm.verts.new(c + V((math.cos(a) * r, 0, 0)) + up * math.sin(a) * r))
        R_.append(ring)
    for A, B in zip(R_, R_[1:]):
        for k in range(seg): bm.faces.new((A[k], A[(k + 1) % seg], B[(k + 1) % seg], B[k]))
    for ring in (R_[0], R_[-1]): bm.faces.new(ring)
    if not lo:                                                                                               # 螺旋纹（灰条）
        Mh = M('c_drum_helix', '#8f8a80', .5)
        for s in range(2):
            pts = []
            for k in range(41):
                t = k / 40
                rr_ = (1.0 if t < .12 else 1.25 if t < .6 else 1.05 - (t - .6) * 1.2) + .02; a = 2 * math.pi * (t * 2.2 + s * .5)
                pts.append(p0 + ax * Lx * t + V((math.cos(a) * rr_, 0, 0)) + up * math.sin(a) * rr_)
            for q0, q1 in zip(pts, pts[1:]): bar(q0, q1, .08, .03, Mh)
    box(0, p1.y + .3, 2.9, .9, .6, .7, Md); bar((0, p1.y + .5, 2.4), (0, y1 + .3, 1.5), .5, .08, Md)        # 料斗 + 溜槽
    for sd in (1, -1):
        bar((sd * .6, y1 - .5, .9), (sd * .6, y1 - .9, 3.2), .05, .05, D['grey'])
        box(sd * .95, y1 + .01, .95, .16, .03, .18, D['tail'])
    box(0, (yc + p1.y) / 2, 1.0, 1.6, p1.y - yc, .3, D['chassis'])
    guards(yc + .2, yR1 - R - .2, W, D, lo); chassis(y0 + .8, y1 - .2, W, D=D)
    C.group('body', bevel=0); wheels([(yF, 'front'), (yR1, 'mid'), (yR2, 'back')], 2.0, R, .32, lo=lo)


# ------------------------------------------------------------------ 厢式快递货车：白驾驶室 + 深灰长方货厢（后门缝）
@veh('truck_box')
def boxtruck(lo):
    D = mats(lo); Mw = M('c_body', '#f2f3f1', .5); Mg = M('c_body2', '#55595f', .55); L, W, R = 7.0, 2.35, .45; y0, y1 = -L / 2, L / 2; yF, yR = y0 + 1.2, y0 + 4.9
    yc = coe_cab(y0, 2.0, W, 2.8, Mw, D, lo)
    lib.bevel(Mg, 0 if lo else .04)
    box(0, (yc + .1 + y1) / 2, 1.05, W + .05, y1 - yc - .1, 2.25, Mg)
    if not lo:
        Ms = M('c_seam', '#3e4247', .6)
        box(0, y1 + .005, 1.1, .02, .01, 2.15, Ms)
        for sd in (1, -1):
            box(sd * .3, y1 + .01, 1.9, .04, .02, .5, D['grey'])
            for k in range(5): box(sd * (W / 2 + .03), yc + .5 + k * (y1 - yc - 1) / 4, 1.1, .01, .03, 2.15, Ms)
    for sd in (1, -1): box(sd * .95, y1 + .01, .9, .16, .03, .18, D['tail'])
    box(0, y1 - .1, .55, W, .12, .25, D['black'])
    guards(yc + .2, yR - R - .2, W, D, lo); chassis(y0 + .8, y1 - .2, W, D=D)
    C.group('body', bevel=0); wheels([(yF, 'front'), (yR, 'back')], 1.9, R, .3, lo=lo)


# ------------------------------------------------------------------ 旅游大巴：12 米高地板、白车身、蓝色渐变波浪条、大侧窗、行李舱门
@veh('bus_tour')
def tour(lo):
    D = mats(lo); Mw = M('c_body', '#f2f3f1', .5); Mb1 = M('c_accent', '#2b7fd6', .5); Mb2 = M('c_accent2', '#7fbde8', .5)
    L, W, R = 12.0, 2.5, .5; y0, y1 = -L / 2, L / 2; yF, yR = y0 + 2.6, y0 + 8.7
    lib.bevel(Mw, 0 if lo else .06)
    base = SL.arch_profile(y0, y1, .35, 3.45, [(yF, R + .1), (yR, R + .1)], z_arch=R)[:-2]
    SL.extrude_profile(base + [(y1, 3.25), (y1 - .3, 3.45), (y0 + .5, 3.45), (y0 + .05, 3.0), (y0, 1.0)], -W / 2, W / 2, Mw)
    box(0, y0 - .015, 1.45, W - .14, .02, 1.6, D['frame']); bar((0, y0 + .02, 1.5), (0, y0 + .35, 3.25), W - .24, .02, D['glass'])   # 大前挡（稍斜）
    for sd in (1, -1):
        x = sd * (W / 2 + .005)
        box(x, (y0 + .9 + y1 - .4) / 2, 1.85, .02, y1 - y0 - 1.3, 1.25, D['frame']); box(x + sd * .005, (y0 + .95 + y1 - .45) / 2, 1.9, .02, y1 - y0 - 1.4, 1.15, D['glass'])
        if not lo:
            y = y0 + 1.0
            while y < y1 - .5: box(x + sd * .012, y, 1.85, .02, .06, 1.25, D['frame']); y += 1.45
            for k in range(4): a = yF + .7 + k * 1.3; box(x + sd * .004, a, .6, .01, 1.2, .02, D['black']); box(x + sd * .004, a + .6, .6, .01, .02, .95, D['black'])   # 行李舱门缝
        # 蓝色渐变波浪：深蓝在下、浅蓝在上，从车头往后起伏
        ys = [y0 + .4 + k * (L - .8) / (16 if lo else 30) for k in range(17 if lo else 31)]
        z = lambda y: .75 + .35 * math.sin((y - y0) / L * 5.0) + .25 * (y - y0) / L
        SL.side_strip(x + sd * .002, [(y, .45) for y in ys], [(y, z(y)) for y in ys], Mb1, sd)
        SL.side_strip(x + sd * .002, [(y, z(y)) for y in ys], [(y, z(y) + .22) for y in ys], Mb2, sd)
        bar((sd * (W / 2 - .05), y0 + .2, 3.1), (sd * (W / 2 + .3), y0 - .3, 2.9), .05, .05, D['frame']); bar((sd * (W / 2 + .3), y0 - .3, 2.9), (sd * (W / 2 + .3), y0 - .4, 2.4), .05, .05, D['frame'])
        box(sd * (W / 2 + .3), y0 - .42, 2.0, .09, .14, .42, D['frame'])
        box(sd * .9, y0 - .02, .75, .42, .03, .16, D['head']); box(sd * 1.05, y1 + .02, .8, .2, .03, .55, D['tail'])
    if not lo: box(-(W / 2 + .01), y0 + 1.25, .5, .03, .8, 2.3, D['glass'])                                 # 右侧前门（靠路边）
    box(0, y0 - .02, .38, W + .02, .14, .3, D['grey']); box(0, y1 + .02, .4, W + .02, .12, .3, D['grey'])
    box(0, y1 + .02, 2.2, W - .4, .02, .9, D['glass'])
    if not lo:
        for k in range(6): box(0, y1 + .03, 1.0 + k * .1, 1.6, .01, .03, D['frame'])
    lib.bevel(Mw, 0 if lo else .06); box(0, 1.0, 3.42, 1.6, 2.4, .26, M('c_roofac', '#e3e6e7', .5))
    C.group('body', bevel=0); wheels([(yF, 'front'), (yR, 'back')], 2.06, R, .3, lo=lo)


# ------------------------------------------------------------------ 校车：长头、整车亮黄、黑色腰线、窗带、车顶红黄示廓灯
@veh('bus_school')
def school(lo):
    D = mats(lo); My = M('c_body', '#f2c21b', .5); L, W, R = 9.0, 2.4, .48; y0, y1 = -L / 2, L / 2; yF, yR = y0 + .95, y0 + 6.4; yb = y0 + 1.55
    lib.bevel(My, 0 if lo else .06)
    # 长车头：引擎盖 + 两侧翼子板（带前轮拱）
    SL.extrude_profile(SL.arch_profile(y0, yb + .05, .45, 1.45, [(yF, R + .08)], r_top=.18, z_arch=R), -W / 2 + .18, W / 2 - .18, My)
    box(0, y0 - .02, .62, W - .6, .04, .66, D['black'])
    if not lo:
        for k in range(5): box(0, y0 - .045, .68 + k * .12, W - .7, .02, .03, D['grey'])
    for sd in (1, -1): box(sd * (W / 2 - .38), y0 - .02, 1.12, .22, .04, .16, D['head']); box(sd * (W / 2 - .38), y0 - .02, .98, .22, .04, .06, D['amber'])
    box(0, y0 - .05, .38, W + .02, .14, .3, D['black'])
    # 车身：圆角大盒 + 窗带 + 两道黑腰线 + 右前门
    SL.extrude_profile(SL.arch_profile(yb, y1, .45, 3.0, [(yR, R + .1)], r_top=.28, z_arch=R), -W / 2, W / 2, My)
    box(0, yb - .02, 1.5, W - .16, .02, 1.05, D['frame']); box(0, yb - .035, 1.55, W - .26, .02, .95, D['glass'])
    for sd in (1, -1):
        x = sd * (W / 2 + .005)
        box(x, (yb + .6 + y1 - .4) / 2, 1.6, .02, y1 - yb - 1.0, .8, D['frame']); box(x + sd * .005, (yb + .65 + y1 - .45) / 2, 1.64, .02, y1 - yb - 1.1, .72, D['glass'])
        if not lo:
            y = yb + .6
            while y < y1 - .4: box(x + sd * .012, y, 1.6, .02, .07, .8, D['frame']); y += .9
        for z0, z1 in ((1.32, 1.42), (.95, 1.02)): box(x + sd * .006, (yb + y1) / 2, z0, .01, y1 - yb - .1, z1 - z0, D['black'])
        bar((sd * (W / 2 - .2), y0 + .2, 1.45), (sd * (W / 2 + .2), y0 - .05, 1.55), .04, .04, D['frame']); box(sd * (W / 2 + .22), y0 - .07, 1.45, .08, .1, .3, D['frame'])
        box(sd * .95, y1 + .02, .9, .2, .03, .4, D['tail'])
    if not lo: box(-(W / 2 + .012), yb + .5, .5, .03, .75, 2.2, D['glass'])
    for k, m_ in enumerate((D['amber'], D['tail'], D['tail'], D['amber'])):                                  # 车顶前后示廓灯
        box(-.75 + k * .5, yb + .1, 3.0, .16, .1, .1, m_); box(-.75 + k * .5, y1 - .1, 3.0, .16, .1, .1, m_)
    box(0, y1 + .02, 2.0, W - .5, .02, .7, D['glass']); box(0, y1 + .02, .4, W + .02, .12, .3, D['black'])
    C.group('body', bevel=0); wheels([(yF, 'front'), (yR, 'back')], 1.95, R, .3, lo=lo)


if __name__ == '__main__':
    for k in (lib.ARGS or list(S)): SL.export_two(k, S[k])
