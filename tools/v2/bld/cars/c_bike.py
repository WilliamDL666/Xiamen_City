# 外卖电动车：城市外卖骑手常用的踏板式电动自行车，后座方形保温箱，车身黄、箱子黄（不写字），带脚撑；车长 1.8 米
# 节点：body、wheel-front-left（前轮）、wheel-back-left（后轮）、steer（车把 + 仪表 + 后视镜 + 前挡风，绕本地 Z 转；本地 Z 沿转向柱）、eye（骑手眼睛）
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carlib as C, lib, bpy
from lib import box, cyl, sph, bar, mat, prism, rrect, loft, ellipse
from mathutils import Vector
lib.reset()
Y_F, Y_R, R = -.64, .62, .24
yel = mat('c_body', '#f2c230', .5); dark = mat('c_frame', '#3a3d41', .6); seat = mat('i_seat', '#2f3236', .85); black = mat('c_black', '#26282b', .6)
glass = mat('c_glass', '#bcd4dc', .08, .1, alpha=.4, glass=True); head = mat('c_headlight', '#fff4dc', .3, 0, 1.6, lit=True); tail = mat('c_taillight', '#e2403a', .35, 0, 1.4, lit=True)
trim = mat('c_trim', '#c3c9ce', .4); tire = mat('c_tire', '#2b2d30', .9); rim = mat('c_rim', '#3a3d41', .5); gauge = mat('i_gauge', '#7fe0ff', .2, 0, 1.4, lit=True)
for m, w in ((yel, .025), (dark, .015), (seat, .03), (black, .01)): lib.bevel(m, w)
# 前挡泥板 + 前叉
box(0, Y_F + .02, R + R + .03, .13, .34, .04, yel)   # 前挡泥板（贴着轮胎顶）
for sd in (1, -1): bar((sd * .07, Y_F, R), (sd * .06, Y_F + .1, .82), .035, .035, dark)
# 前护板（腿部挡板）：竖着的圆角板，上宽下窄，往后倾一点
loft([(rrect(0, -.5, .2, .06, .05, 4), .32), (rrect(0, -.53, .24, .07, .06, 4), .7), (rrect(0, -.58, .22, .08, .06, 4), .98)], yel)
box(0, -.47, .32, .34, .06, .62, dark)                     # 护板背面（深灰，脚那面）
cyl(0, -.66, .9, .1, .05, black, 24, axis='Y'); cyl(0, -.69, .9, .085, .02, head, 24, axis='Y')   # 圆大灯
for sd in (1, -1): box(sd * .17, -.66, .72, .05, .04, .03, head)   # 转向灯
# 脚踏板
box(0, -.12, .26, .34, .62, .07, dark); box(0, -.12, .33, .3, .58, .01, black)
# 后车身：圆润的鼓包 + 坐垫 + 尾灯 + 后挡泥
loft([(rrect(0, .38, .16, .34, .12, 5), .3), (rrect(0, .4, .2, .44, .16, 5), .55), (rrect(0, .38, .19, .44, .15, 5), .78)], yel)
loft([(rrect(0, .32, .17, .36, .13, 5), .78), (rrect(0, .32, .17, .35, .13, 5), .86), (rrect(0, .33, .14, .3, .1, 5), .92)], seat)
box(0, .86, .6, .2, .04, .08, tail)
box(0, Y_R + .05, R + .18, .12, .4, .04, dark)
bar((.1, .2, .3), (.1, Y_R, R), .06, .05, dark)            # 后摇臂（电机那侧）
cyl(.1, Y_R, R, .1, .06, dark, 20, axis='X')                # 轮毂电机罩
for sd in (1, -1): bar((sd * .14, .72, .62), (sd * .12, Y_R + .08, R + .05), .04, .04, dark)   # 后减震
# 外卖箱：方盒 + 盖缝 + 两侧把手 + 下面的铁架
box(0, .62, .98, .46, .44, .42, yel); box(0, .62, 1.33, .47, .45, .015, black); box(0, .62, 1.4, .46, .44, .02, yel)
for sd in (1, -1): box(sd * .24, .62, 1.15, .015, .14, .04, black)
for sd in (1, -1): bar((sd * .2, .45, .9), (sd * .2, .82, .9), .03, .03, dark); bar((sd * .2, .82, .9), (sd * .17, .8, .78), .03, .03, dark)
# 脚撑（侧撑，放下）
bar((-.12, .05, .3), (-.3, .1, .02), .03, .03, dark)
body, bo = C.group('body', bevel=.0)
# 轮子
for nm, y in (('wheel-front-left', Y_F), ('wheel-back-left', Y_R)):
    C.wheel_geo(R, .1, tire, rim, rim, 5, 'spoke', 26, .6, side=1)
    C.group(nm, loc=(0, y, R), bevel=0)
# 车把（单独成物体：原点在转向柱顶，本地 Z 沿转向柱）
bar((-.34, 0, 0), (.34, 0, 0), .03, .03, dark)
for sd in (1, -1): cyl(sd * .3, 0, 0, .022, .1, black, 10, axis='X') if sd > 0 else cyl(-.4, 0, 0, .022, .1, black, 10, axis='X')
box(0, .02, -.06, .2, .08, .12, yel)                        # 车把罩
box(0, .05, .0, .14, .01, .07, gauge)                       # 仪表（发光）
for sd in (1, -1): bar((sd * .22, 0, 0), (sd * .28, .03, .25), .015, .015, dark); box(sd * .3, .03, .25, .12, .02, .07, black)   # 后视镜
loft([([(-.18, -.06), (.18, -.06), (.18, -.05), (-.18, -.05)], .05), ([(-.15, -.12), (.15, -.12), (.15, -.11), (-.15, -.11)], .35)], glass)   # 前小挡风
st, so = C.group('steer', loc=(0, -.46, 1.08), rot=(math.radians(-18), 0, 0), bevel=.01)
eye = bpy.data.objects.new('eye', None); bpy.context.scene.collection.objects.link(eye); eye.location = (0, .2, 1.62)
n_b = C.tris(bo); n_w = C.tris([o for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith('wheel-')]); n_s = C.tris(so)
fp = C.export('bike_delivery'); print(f'EXPORTED bike_delivery body={n_b} wheels={n_w} steer={n_s} -> {fp}', flush=True)
if 'norender' not in lib.ARGS:
    for o in C.render_views('bike_delivery', 2.6, (0, .2, 1.62), (0, -6, .9)): print('RENDERED', o, flush=True)
