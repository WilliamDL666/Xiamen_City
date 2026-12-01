# 厦门 BRT 快速公交 bus_brt（街上车流，2026-11-30）：18 米铰接式公交，两节车厢中间灰色折棚，整车钢蓝色，侧裙一黄一白两条细线（厦门 BRT 实拍配色）
# 参考：参考图/汽车/bus_brt_前.png、_后.png；不建文字和标志。只跑 BRT 高架专用道（street.js）
# 乘客门在右侧（Blender −X）：前节 2 扇、后节 2 扇宽门；三根轴：前轴、前节后轴、后节轴
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import bpy, lib
from lib import mat, box, cyl, bar
import carlib as C
import street_lib as SL

KEY = 'bus_brt'
L, W, WR = 18.0, 2.5, .5
Y0, Y1 = -L / 2, L / 2
YA, YB = 1.55, 2.55                                   # 折棚前后两头
AX = [Y0 + 2.6, YA - 1.6, Y1 - 1.9]                   # 三根轴（y）
ZB, ZW0, ZW1, ZT = .32, 1.3, 2.6, 3.05
DOORS = [(Y0 + .25, Y0 + 1.45), (-3.2, -1.8), (3.6, 5.0), (6.4, 7.6)]


def seg(y0, y1, arches, Mb, Mg, Mf, front=False, rear=False):
    SL.extrude_profile(SL.arch_profile(y0, y1, ZB, ZT, arches, r_top=.28 if (front or rear) else 0, z_arch=WR), -W / 2, W / 2, Mb)
    for sd in (1, -1):
        x = sd * (W / 2 + .005)
        a, b = y0 + (.3 if front else .15), y1 - (.35 if rear else .15)
        box(x, (a + b) / 2, ZW0, .02, b - a, ZW1 - ZW0, Mf); box(x + sd * .006, (a + b) / 2, ZW0 + .05, .02, b - a - .1, ZW1 - ZW0 - .1, Mg)
        y = a
        while y < b - .3: box(x + sd * .012, y, ZW0, .02, .07, ZW1 - ZW0, Mf); y += 1.25


def make(lo=False):
    Mb = mat('c_body', '#5a83b2', .5); Mg = mat('c_glass', '#33424d', .08, .1, alpha=.42, glass=True); Mf = mat('c_frame', '#26292c', .55); Mk = mat('c_black', '#2a2c2f', .6)
    My = mat('c_accent', '#f2c21b', .45); Mwl = mat('c_accent2', '#f2f2ee', .45); Mgr = mat('c_trim', '#9aa3ab', .45); Mbel = mat('c_bellows', '#8c939a', .8)
    Mh = mat('c_headlight', '#fff6dc', .3, 0, 1.6, lit=True); Mt = mat('c_taillight', '#e2403a', .35, 0, 1.4, lit=True); Mam = mat('c_amber', '#f0a030', .3, 0, 1.0, lit=True)
    Ms = mat('i_seat', '#3c6fb8', .8); Mp = mat('i_pole', '#e8c23a', .4); Mfl = mat('i_floor', '#55595e', .9); Md = mat('c_sign', '#2a2418', .5, 0, .4, lit=True)
    for m in (Mg, Mf, Mk, My, Mwl, Mgr, Mbel, Mh, Mt, Mam, Ms, Mp, Mfl, Md): lib.bevel(m, 0)
    lib.bevel(Mb, 0 if lo else .04)
    r = WR + .1
    seg(Y0, YA, [(AX[0], r), (AX[1], r)], Mb, Mg, Mf, front=True)
    seg(YB, Y1, [(AX[2], r)], Mb, Mg, Mf, rear=True)
    # 折棚：灰色波纹（一圈圈竖棱）+ 转盘底座
    box(0, (YA + YB) / 2, ZB + .1, W - .1, YB - YA + .04, ZT - ZB - .18, Mbel)
    for k in range(4 if lo else 9):
        y = YA + .08 + k * (YB - YA - .16) / 8; box(0, y, ZB + .1, W - .02, .04, ZT - ZB - .14, Mgr)
    box(0, (YA + YB) / 2, ZB - .02, 1.6, YB - YA + .6, .14, Mk)
    # 车头：大挡风 + 黑边 + 路牌屏 + 大灯 + 保险杠；车尾：后窗 + 尾灯
    box(0, Y0 - .03, .98, W - .16, .02, 1.72, Mf); box(0, Y0 - .045, 1.03, W - .26, .02, 1.62, Mg); box(0, Y0 - .05, 2.72, 1.9, .02, .22, Md)
    box(0, Y0 - .02, ZB - .02, W + .04, .14, .26, Mgr); box(0, Y1 + .02, ZB, W + .02, .1, .28, Mgr)
    box(0, Y1 + .02, 1.9, W - .3, .03, .8, Mf); box(0, Y1 + .035, 1.95, W - .4, .02, .7, Mg)
    for sd in (1, -1):
        box(sd * .92, Y0 - .03, .62, .42, .03, .16, Mh); box(sd * .92, Y0 - .03, .8, .42, .03, .06, Mam); box(sd * 1.05, Y1 + .03, .62, .22, .03, .55, Mt)
        bar((sd * 1.18, Y0 + .05, 2.86), (sd * 1.42, Y0 - .32, 2.7), .05, .05, Mf); bar((sd * 1.42, Y0 - .32, 2.7), (sd * 1.44, Y0 - .36, 2.45), .05, .05, Mf)
        box(sd * 1.45, Y0 - .38, 2.0, .09, .14, .45, Mf)
        # 侧裙一黄一白两条细线（折棚、轮拱处断开）
        x = sd * (W / 2 + .004)
        cuts = sorted([(a - r - .04, a + r + .04) for a in AX] + [(YA - .02, YB + .02)])
        y = Y0 + .2
        for c0, c1 in cuts + [(Y1 - .2, Y1)]:
            if c0 - y > .1:
                for z0, z1, m in ((.66, .72, My), (.76, .8, Mwl)): box(x, (y + c0) / 2, z0, .01, c0 - y, z1 - z0, m)
            y = max(y, c1)
        if sd < 0:                                       # 右侧宽门（双开落地玻璃门）
            for d0, d1 in DOORS:
                box(x - .01, (d0 + d1) / 2, ZB + .08, .03, d1 - d0 + .1, ZW1 - ZB - .08, Mf)
                for h in (0, 1): box(x - .02, d0 + .05 + h * (d1 - d0) / 2 + (d1 - d0) / 4 - .02, ZB + .14, .02, (d1 - d0) / 2 - .12, ZW1 - ZB - .22, Mg)
    # 车顶空调舱（同色，带散热格）
    for y, ln in ((-5.6, 2.4), (-1.6, 1.4), (5.8, 2.0)):
        box(0, y, ZT - .02, 1.6, ln, .26, Mb)
        for k in range(0 if lo else 6): box(0, y - ln / 2 + .25 + k * (ln - .5) / 5, ZT + .24, 1.1, .05, .012, Mk)
    # 车里：地板、座椅、黄扶手杆剪影
    box(0, 0, .55, W - .1, L - .3, .04, Mfl)
    y = AX[0] + .6
    while y < Y1 - .6 and not lo:
        if not (YA - .3 < y < YB + .3):
            for sd in (1, -1):
                if sd < 0 and any(d0 - .3 < y < d1 + .3 for d0, d1 in DOORS): continue
                box(sd * .72, y, .95, .85, .42, .1, Ms); box(sd * .72, y + .2, 1.0, .85, .06, .5, Ms)
        y += .82
    for y in (() if lo else (AX[0] + .2, -2.5, 4.3, 7.0)):
        for sd in (1, -1): cyl(sd * .35, y, .6, .025, 1.9, Mp, 6)
    body, bo = C.group('body', bevel=0)
    SL.wheels(0, 0, 2.06, WR, .3, dict(rim='#c9ced2', dish=.06), 6, 'steel', .62, Y=lambda x: x,
              axles=[(AX[0], 'front'), (AX[1], 'mid'), (AX[2], 'back')], seg=12, simple=lo)


if __name__ == '__main__':
    SL.export_two(KEY, make)
