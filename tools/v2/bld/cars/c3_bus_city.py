# 厦门公交车 bus_city（街上车流，2026-11-30）：12 米低地板纯电公交，天蓝车头 + 车顶 + 窗带，侧面下半白色，一道蓝色斜弧线（厦门公交实拍配色）
# 参考：参考图/汽车/bus_city_前.png、_后.png；不建文字、广告、线路牌
# 乘客门开在右侧（Blender −X，靠路边；参考图是 AI 画反了的左侧），前门在前轮前面、中门在两轴之间；车里几排蓝色座椅 + 黄扶手杆剪影
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import bpy, lib
from lib import mat, box, cyl, bar
import carlib as C
import street_lib as SL

KEY = 'bus_city'
L, W, WR = 12.0, 2.5, .5
Y0, Y1 = -L / 2, L / 2
AXF, WB = 2.55, 5.9
yF, yR = Y0 + AXF, Y0 + AXF + WB
ZB, ZW0, ZW1, ZT = .32, 1.34, 2.62, 3.05            # 车身底、窗下沿、窗上沿、车顶


def build(lo=False, col=None, doors=((-5.9, -4.75), (.3, 1.5)), swoosh=True, roof_pods=((-2.6, 2.6, 1.7), (3.0, 1.6, 1.5))):
    col = col or dict(body='#4cb0e6', body2='#f1f2ef', accent='#2b86d6', rim='#c9ced2')
    Mb = mat('c_body', col['body'], .5); Mw = mat('c_body2', col['body2'], .5); Ma = mat('c_accent', col['accent'], .5)
    Mg = mat('c_glass', '#33424d', .08, .1, alpha=.42, glass=True); Mf = mat('c_frame', '#26292c', .55); Mk = mat('c_black', '#2a2c2f', .6)
    Mh = mat('c_headlight', '#fff6dc', .3, 0, 1.6, lit=True); Mt = mat('c_taillight', '#e2403a', .35, 0, 1.4, lit=True); Mam = mat('c_amber', '#f0a030', .3, 0, 1.0, lit=True)
    Mgr = mat('c_trim', '#b9bec2', .4); Ms = mat('i_seat', '#3c78c8', .8); Mp = mat('i_pole', '#e8c23a', .4); Mfl = mat('i_floor', '#55595e', .9)
    Md = mat('c_sign', '#2a2418', .5, 0, .4, lit=True)
    for m in (Mf, Mk, Mg, Mh, Mt, Mam, Mgr, Ms, Mp, Mfl, Md, Ma): lib.bevel(m, 0)   # 只给车身倒角（零碎件倒角面数翻几倍）
    arches = [(yF, WR + .1), (yR, WR + .1)]
    # 车身：下半白（带轮拱）、上半蓝（圆角车顶）
    SL.extrude_profile(SL.arch_profile(Y0, Y1, ZB, ZW0 - .04, arches, z_arch=WR), -W / 2, W / 2, Mw)
    SL.extrude_profile(SL.arch_profile(Y0, Y1, ZW0 - .04, ZT, [], r_top=.28), -W / 2, W / 2, Mb)
    box(0, Y0 - .005, ZB, W + .01, .04, ZW0 - .04 - ZB, Mb)                     # 车头下半也是蓝的
    box(0, Y1 + .005, ZB, W + .01, .04, .3, Mgr)                                  # 后保险杠
    box(0, Y0 - .02, ZB - .02, W + .04, .14, .26, Mgr)                            # 前保险杠
    # 前挡风（大面积）+ 黑边 + 上面空白路牌屏（不写字）
    box(0, Y0 - .03, .98, W - .16, .02, 1.74, Mf); box(0, Y0 - .045, 1.03, W - .26, .02, 1.64, Mg)
    box(0, Y0 - .05, 2.74, 1.9, .02, .22, Md)
    for sd in (1, -1):
        box(sd * .92, Y0 - .03, .62, .42, .03, .16, Mh); box(sd * .92, Y0 - .03, .8, .42, .03, .06, Mam)
        # 大后视镜：从车顶前角伸出去的弯臂 + 竖长镜壳
        bar((sd * 1.18, Y0 + .05, 2.86), (sd * 1.42, Y0 - .32, 2.7), .05, .05, Mf); bar((sd * 1.42, Y0 - .32, 2.7), (sd * 1.44, Y0 - .36, 2.45), .05, .05, Mf)
        box(sd * 1.45, Y0 - .38, 2.0, .09, .14, .45, Mf)
        # 尾灯竖条 + 后窗
        box(sd * 1.05, Y1 + .02, .62, .22, .03, .55, Mt)
    box(0, Y1 + .02, 1.9, W - .3, .03, .82, Mf); box(0, Y1 + .035, 1.95, W - .4, .02, .72, Mg)
    # 侧窗：两侧窗带（黑框 + 玻璃 + 竖窗框），右侧（−X）在门的位置换成落地玻璃门
    for sd in (1, -1):
        x = sd * (W / 2 + .005)
        box(x, (Y0 + .3 + Y1 - .35) / 2, ZW0, .02, Y1 - .35 - Y0 - .3, ZW1 - ZW0, Mf)
        box(x + sd * .006, (Y0 + .35 + Y1 - .4) / 2, ZW0 + .05, .02, Y1 - .4 - Y0 - .35, ZW1 - ZW0 - .1, Mg)
        y = Y0 + .3
        while y < Y1 - .5:
            box(x + sd * .012, y, ZW0, .02, .07, ZW1 - ZW0, Mf); y += 1.22
        if sd < 0:
            for d0, d1 in doors:
                box(x + sd * .01, (d0 + d1) / 2, ZB + .1, .03, d1 - d0 + .1, ZW1 - ZB - .1, Mf)
                for h in (0, 1): box(x + sd * .02, d0 + .05 + h * (d1 - d0) / 2 + (d1 - d0) / 4 - .02, ZB + .16, .02, (d1 - d0) / 2 - .12, ZW1 - ZB - .24, Mg)
        # 蓝色斜弧线：车头下面低、往车尾抬高（门的地方断开）
        if swoosh:
            nS = 12 if lo else 30; ys = [Y0 + .6 + k * (L - 1.0) / nS for k in range(nS + 1)]
            zl = lambda y: .72 + .52 * max(0.0, (y - Y0 - .6) / (L - 1.0)) ** 1.6
            segs, cur = [], []
            for y in ys:
                inside = sd < 0 and any(d0 - .05 < y < d1 + .05 for d0, d1 in doors) or any(abs(y - a) < WR + .14 for a, _ in arches)
                if inside:
                    if len(cur) > 1: segs.append(cur)
                    cur = []
                else: cur.append(y)
            if len(cur) > 1: segs.append(cur)
            for s_ in segs:
                SL.side_strip(sd * (W / 2 + .004), [(y, zl(y)) for y in s_], [(y, zl(y) + .13) for y in s_], Ma, sd)
                SL.side_strip(sd * (W / 2 + .004), [(y, zl(y) + .18) for y in s_], [(y, zl(y) + .22) for y in s_], Ma, sd)
    # 车顶空调 / 电池舱
    Mb2 = mat('c_roof', col.get('roof', col['body']), .45)
    for y, ln, wd in roof_pods:
        lib.bevel(Mb2, 0 if lo else .08); box(0, y, ZT - .02, wd, ln, .28, Mb2)
        for k in range(0 if lo else 6): box(0, y - ln / 2 + .3 + k * (ln - .6) / 5, ZT + .26, wd * .7, .05, .012, Mk)
    # 车里：地板、两排蓝座椅、黄扶手杆（隔着玻璃看得到的剪影）
    box(0, 0, .55, W - .1, L - .3, .04, Mfl)
    y = yF + .6
    while y < Y1 - .6 and not lo:
        for sd in (1, -1):
            if sd < 0 and any(d0 - .3 < y < d1 + .3 for d0, d1 in doors): continue
            box(sd * .72, y, .95, .85, .42, .1, Ms); box(sd * .72, y + .2, 1.0, .85, .06, .5, Ms)
        y += .82
    if not lo:
        for y in (yF + .2, 0, yR + .5):
            for sd in (1, -1): cyl(sd * .35, y, .6, .025, 1.9, Mp, 6)
        bar((.35, Y0 + 1, 2.45), (.35, Y1 - .6, 2.45), .035, .035, Mp); bar((-.35, Y0 + 1, 2.45), (-.35, Y1 - .6, 2.45), .035, .035, Mp)
    lib.bevel(Mb, 0 if lo else .04); lib.bevel(Mw, 0 if lo else .04)
    body, bo = C.group('body', bevel=0)
    SL.wheels(AXF, WB, 2.06, WR, .3, dict(rim=col['rim'], dish=.06), 8, 'steel', .62, Y=lambda x: x + Y0, seg=14, simple=lo)
    return body


if __name__ == '__main__':
    SL.export_two(KEY, build)
