# 外卖电动车（第二版，2026-11-30）：踏板式电动车，黄车身 + 黄保温箱（黑绑带、黑铁架），圆大灯镀铬圈，长黑坐垫，后减震弹簧，前碟刹
# 参考：参考图/汽车/bike_delivery_前.png、_后.png；车长 1.8 米
# 节点：body、wheel-front-left（前轮）、wheel-back-left（后轮）、steer（车把组，绕本地 Z 转；本地 Z 沿转向柱）、eye（骑手眼睛）——和第一版一样
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import carlib as C, lib, bpy
from lib import box, cyl, sph, bar, mat, rrect, loft
from mathutils import Vector
import parts2 as P2
lib.reset()
Y_F, Y_R, R = -.64, .62, .24
yel = mat('c_body', '#dca41c', .5); dark = mat('c_frame', '#34373b', .6); seat = mat('i_seat', '#2a2c30', .85); black = mat('c_black', '#232528', .6)
glass = mat('c_glass', '#bcd4dc', .08, .1, alpha=.4, glass=True); head = mat('c_headlight', '#fff4dc', .3, 0, 1.6, lit=True); tail = mat('c_taillight', '#e2403a', .35, 0, 1.4, lit=True)
trim = mat('c_trim', '#c3c9ce', .35); tire = mat('c_tire', '#26282b', .9); rim = mat('c_rim', '#3a3d42', .45); win = mat('c_wheelin', '#1c1e21', .7)
gauge = mat('i_gauge', '#7fe0ff', .2, 0, 1.4, lit=True); spring = mat('c_spring', '#d8442c', .45); amber = mat('c_amber', '#f0a030', .3, 0, 1.0, lit=True)
for m, w in ((yel, .02), (dark, 0), (black, 0)): lib.bevel(m, w)   # 第③批：深色件不倒角，压到 8000 面内
# 前挡泥板（贴着轮胎的弧）+ 前叉 + 碟刹
for k in range(6):
    a0 = math.radians(20 + k * 22); a1 = math.radians(20 + (k + 1) * 22); r = R + .045
    bar((0, Y_F - math.cos(a0) * r, R + math.sin(a0) * r), (0, Y_F - math.cos(a1) * r, R + math.sin(a1) * r), .12, .02, yel, up=(0, -math.cos((a0 + a1) / 2), math.sin((a0 + a1) / 2)))
for sd in (1, -1): bar((sd * .075, Y_F, R), (sd * .065, Y_F + .1, .84), .035, .035, trim)
cyl(-.075, Y_F, R, .11, .008, trim, 20, axis='X'); box(-.088, Y_F + .07, R + .04, .03, .06, .08, mat('c_caliper', '#8a8f94', .4, .4))   # 照雅迪冠能踏板电动车：前碟刹 + 卡钳
# 前护板（腿部挡板，上宽下窄往后倾）+ 背面 + 圆大灯（镀铬圈）+ 转向灯
loft([(rrect(0, -.5, .2, .06, .05, 4), .32), (rrect(0, -.53, .25, .075, .06, 4), .7), (rrect(0, -.585, .23, .085, .06, 4), 1.0)], yel)
box(0, -.47, .32, .36, .06, .64, dark)
cyl(0, -.67, .9, .115, .04, trim, 24, axis='Y'); cyl(0, -.695, .9, .095, .015, black, 22, axis='Y'); cyl(0, -.705, .9, .075, .012, head, 22, axis='Y')
for sd in (1, -1): P2.superellipsoid((sd * .2, -.62, .76), (.03, .025, .02), .6, amber, 10, 6)
# 脚踏板（黑色防滑面）
box(0, -.12, .26, .36, .64, .07, dark); box(0, -.12, .335, .32, .6, .008, black)
for k in range(5): box(0, -.36 + k * .12, .343, .3, .02, .006, dark)
# 后车身：圆润的大鼓包（超椭球）+ 长坐垫 + 尾灯 + 后挡泥
P2.superellipsoid((0, .36, .54), (.19, .52, .25), .38, yel, 16, 8)
P2.superellipsoid((0, .26, .82), (.17, .4, .07), .5, seat, 12, 6)
box(0, .3, .78, .36, .76, .03, black)                       # 坐垫下沿一圈黑边
box(0, .84, .6, .22, .04, .07, tail); box(0, .845, .55, .26, .03, .02, amber)
bar((0, .84, .52), (0, .9, .44), .03, .02, dark); box(0, .91, .33, .17, .015, .11, dark)          # 牌照架
box(0, Y_R + .06, R + .16, .13, .42, .035, dark)
bar((.1, .2, .3), (.1, Y_R, R), .06, .05, dark); cyl(.1, Y_R, R, .1, .06, dark, 20, axis='X')   # 后摇臂 + 轮毂电机罩
for sd in (1, -1):                                           # 后减震：黑杆 + 红弹簧
    p, q2 = Vector((sd * .15, .74, .66)), Vector((sd * .12, Y_R + .08, R + .05))
    bar(p, q2, .02, .02, dark)
    for k in range(6):
        t = .2 + k * .1; c = p.lerp(q2, t); cyl(c.x - .025, c.y, c.z, .028, .05, spring, 10, axis='X')
# 外卖箱：圆角方盒 + 盖缝 + 两条黑绑带 + 两侧把手 + 铁架
lib.bevel(yel, .03)
box(0, .62, .98, .48, .46, .42, yel); box(0, .62, 1.33, .49, .47, .012, black); box(0, .62, 1.345, .48, .46, .06, yel)
for dy in (-.12, .12):
    box(0, .62 + dy, 1.405, .5, .04, .008, black)            # 顶上绑带
    for sd in (1, -1): box(sd * .245, .62 + dy, .98, .008, .04, .43, black)   # 侧面绑带
for sd in (1, -1): box(sd * .25, .62, 1.18, .012, .14, .035, black)
for sd in (1, -1): bar((sd * .21, .44, .92), (sd * .21, .84, .92), .03, .03, dark); bar((sd * .21, .84, .92), (sd * .17, .8, .78), .03, .03, dark)
box(0, .62, .9, .46, .44, .025, dark)
bar((-.12, .05, .3), (-.3, .1, .02), .03, .03, dark)        # 侧撑（放下）
body, bo = C.group('body', bevel=.0)
# 轮子：深凹 5 辐 + 有厚度的轮胎
for nm, y in (('wheel-front-left', Y_F), ('wheel-back-left', Y_R)):
    lib.BMS.clear(); P2.wheel2(R, .1, tire, rim, win, 5, 'spoke', .62, side=1, seg=16, dish=.03)
    C.group(nm, loc=(0, y, R), bevel=0)
# 车把（原点在转向柱顶，本地 Z 沿转向柱）
lib.BMS.clear()
bar((-.34, 0, 0), (.34, 0, 0), .028, .028, dark)
cyl(.3, 0, 0, .022, .1, black, 10, axis='X'); cyl(-.4, 0, 0, .022, .1, black, 10, axis='X')
P2.superellipsoid((0, .02, -.03), (.12, .06, .07), .55, yel, 14, 8)          # 车把罩
box(0, .07, .0, .14, .01, .07, gauge)
for sd in (1, -1):
    bar((sd * .22, 0, 0), (sd * .27, .03, .26), .012, .012, dark)
    P2.superellipsoid((sd * .29, .03, .29), (.06, .012, .045), .7, black, 12, 6)   # 圆后视镜
loft([([(-.18, -.06), (.18, -.06), (.18, -.05), (-.18, -.05)], .05), ([(-.15, -.12), (.15, -.12), (.15, -.11), (-.15, -.11)], .35)], glass)
st, so = C.group('steer', loc=(0, -.46, 1.08), rot=(math.radians(-18), 0, 0), bevel=.008)
eye = bpy.data.objects.new('eye', None); bpy.context.scene.collection.objects.link(eye); eye.location = (0, .2, 1.62)
n_b = C.tris(bo); n_w = C.tris([o for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith('wheel-')]); n_s = C.tris(so)
fp = C.export('bike_delivery'); print(f'EXPORTED bike_delivery body={n_b} wheels={n_w} steer={n_s} -> {fp}', flush=True)
