# 纯电小方盒 car_evmini（生图建模 2026-12-11，用户：「车要像网上一样真实」，替换 Codex 的程序车）
# 参照：五菱宏光 MINIEV 马卡龙这一级的两门四座微型电车——方盒车身、几乎没有引擎盖、前挡很陡、车尾竖直；
#   车头两角圆角方灯框里一颗圆灯、中间一条横饰板、黑色下格栅；侧面两门 + 后三角窗、黑 B 柱；奶白车顶、白后视镜、白轮毂盖；
#   车尾两角竖长尾灯、大后窗、黑色后包围、车牌凹槽
# 车长按游戏目录 3.05 米（实车 2.92）；不贴官方车标
# 跑法：blender -b -P tools/v2/bld/cars/c2_evmini.py → assets/cars/car_evmini.glb；再跑 doors.py -- car_evmini 拆两个门
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
from mathutils import Vector
import s2_box as B

P = dict(L=3.05, W=1.5, AXF=.5, WB=2.0, WR=.27, WW=.16, TRACK=1.3,
         zb=.15, zs=.26, zk=.33, zl=.55, zlb=.68, zcr=.84, zhf=.84, zhr=.93, zbelt=.98, zbelt_r=1.0, zrail=1.55, zroof=1.62,
         cowl=.64, sail=.78, a_top=1.08, b0=1.72, b1=1.8, c_glass=2.62, roof_end=2.96, deck=3.03,
         hw=[(0, .71), (.5, .75), (2.6, .75), (3.05, .735)], shoulder=.04, tumble=.08, rf=.26, rb=.2, p=3.4, ends=.06, ends_r=.04,
         lamp=(0, 9), front='closed', lower_lat=.4, fog_vent=False, tail=('cr', 0, 9), pillar_mat='frame', apillar_mat='frame',
         arch_gap=.035, hood_ridge=.003, roof_crown=.025)
S = B.make(P)
import bpy, lib
from lib import mat, box, cyl, bar
import cage as K
import sedan_parts as SP
import parts2 as P2
import street_lib as SL
import carlib as C
import slim

KEY = 'car_evmini'
COL = dict(body='#a5cdb9', body2='#f1eee6', roof='#f1eee6', frame='#2e3236', rim='#f1eee6', hub='#f1eee6', trim='#cdd2d6', grille_bar='#2e3236', dish=.03,
           glass='#55707a', seat='#e2dccf', seat2='#a5cdb9', dash='#4a4f54', itrim='#e2dccf', ihead='#d6cfc0', headliner='#ece6db')


def det(S_, q, M, sign=False, police=False):
    X = S.X; Y = q.Y
    for sd in (1, -1):
        # 门缝（一个长门：A 柱下到 B 柱）+ 门把手 + 白后视镜
        for pth in ([(X['cowl'] + .05, z) for z in (.36, .5, .7, q.belt_z(X['cowl'] + .05) - .03)],
                    [((X['b0'] + X['b1']) / 2, z) for z in (.34, .5, .7, q.belt_z(X['b0']) - .03)]):
            P_, N_ = SP.surf_pts(q, pth, sd)
            if len(P_) > 1: K.ribbon(P_, N_, .007, M['black'], out=.002)
        p, n = q.on_surface(X['b0'] - .22, .84, sd, 0)
        if p is not None: P2.door_handle(p, n, sd, M['black'], M['black'], .11)
        x = X['sail'] - .05; p, n = q.on_surface(x, q.belt_z(x) + .01, sd, 0)
        if p is not None: P2.mirror(p, sd, M['body2'], M['frame'], M['black'], (.16, .1, .12))
        # 黑色轮眉（细）
        for ax in (S.AXF, S.AXF + S.WB):
            r = S.WR + .035 + .025; pts = [(ax - math.cos(math.pi * k / 12) * r, S.WR + math.sin(math.pi * k / 12) * r) for k in range(13)]
            P_, N_ = SP.surf_pts(q, pts, sd)
            if len(P_) > 1: K.ribbon(P_, N_, .045, M['black'], out=.01)
        # 车头两角：圆角方灯框（深色）里一颗圆灯 + 一圈白色日行灯
        lat, z = sd * .52, .74; yv = q.end_y(z, True, lat)
        P2.superellipsoid((lat, yv + .004, z), (.15, .02, .1), .35, M['lamp'], 16, 6)
        cyl(sd * .56, yv - .014, z, .07, .014, M['trim'], 20, axis='Y')
        cyl(sd * .56, yv - .022, z, .055, .012, M['head'], 20, axis='Y')
        cyl(sd * .56, yv - .03, z, .036, .01, M['lens'], 16, axis='Y')
        box(sd * .43, yv - .016, z, .06, .012, .05, M['head'])
        # 下保险杠两角圆形雾灯 / 转向灯
        lat2 = sd * .56; yv = q.end_y(.4, True, lat2); cyl(lat2, yv - .006, .4, .035, .012, M['lens'], 14, axis='Y')
        # 车尾两角竖长尾灯：深红框 + 上红下白（倒车灯）
        lat3 = sd * .62; yv = q.end_y(.92, False, lat3)
        P2.superellipsoid((lat3, yv + .004, .92), (.07, .02, .17), .4, M['tailframe'], 12, 8)
        box(lat3, yv + .018, .99, .09, .012, .12, M['tail'])
        box(lat3, yv + .018, .84, .09, .012, .06, M['lens'])
        box(sd * .55, q.end_y(.42, False, sd * .55) + .004, .42, .08, .02, .025, M['tail'])     # 后保险杠反光片
    # 前脸：两灯之间一条横饰板（银）+ 下面黑色下格栅 + 白色下护板
    SL.front_band(q, (-.36, .36), .76, .05, M['trim'], out=.012, n=13)
    SL.front_band(q, (-.42, .42), .45, .14, M['black'], out=.008)
    P2.bars_on_front(q, (-.38, .38), (.42, .47), .012, M['trim2'], out=.02)
    SL.front_band(q, (-.6, .6), .3, .05, M['body2'], out=.01)
    # 车尾：黑色后包围、车牌凹槽框、尾门把手条
    SL.front_band(q, (-.66, .66), .4, .16, M['black'], front=False, out=.006)
    SL.front_band(q, (-.26, .26), .7, .025, M['trim'], front=False, out=.01)
    # 雨刮（前一根，后窗一根）+ 第三刹车灯
    zc = q.belt_z(X['cowl']) + .02
    bar((.4, Y(X['cowl'] + .03), zc), (-.18, Y(X['cowl'] + .07), zc + .1), .02, .01, M['black'])
    xs = X['roof_end'] - .02; z = q.top_z(xs) - .02
    box(0, Y(xs + .03), z, .7, .08, .03, M['roof']); box(0, Y(xs + .07), z + .004, .24, .01, .016, M['tail'])


if __name__ == '__main__':
    slim.install(C, 7000, inter=1500)
    io = dict(seat_x=1.48, hip=.56, floor=.3, rear_x=2.22, lat=.33, dash_x=.82, steer_r=.16, rear_end=2.75, doors=[(.7, 1.76)])
    SP.build(KEY, S, COL, spokes=4, style='steel', rim=.7, inner=io, det=det)
