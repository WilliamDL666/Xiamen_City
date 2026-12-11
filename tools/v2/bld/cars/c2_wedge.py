# 楔形剪刀门超跑 car_wedge（生图建模 2026-12-11，用户：「车要像网上一样真实」，替换 Codex 的程序车）
# 参照：兰博基尼 Huracán EVO 这一级的 V10 中置超跑，比 Aventador 小一圈；
#   车头上表面两角细长灯罩里一道 Y 形日行灯、车头两侧大进气口三根横格栅、门后低处六边形侧进气、车身色后视镜；
#   车尾：细的 Y 形尾灯、一整块黑色蜂窝格栅、中间偏高两根大排气、扩散器竖片、鸭尾扰流；后机盖六道横百叶（不是玻璃）
# 车身：s2_wedge.py（按比例缩的 s2_lambo 笼子）。游戏里保留剪刀门（目录写着「真剪刀门」）；不贴官方车标
# 跑法：blender -b -P tools/v2/bld/cars/c2_wedge.py → assets/cars/car_wedge.glb；再跑 doors.py -- car_wedge 拆门
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import bpy
from mathutils import Vector
import lib
from lib import mat, box, cyl, bar
import cage as K
import s2_wedge as S
import sedan_parts as P
import parts2 as P2
import carlib as C
import slim

KEY = 'car_wedge'
COL = dict(body='#edbc32', roof='#edbc32', frame='#1b1d20', rim='#2b2d30', hub='#3a3d41', dish=.06, caliper='#d8352a', seat='#1f2124', seat2='#d9b03a', dash='#1d1f22',
           grille='#17181a', grille_bar='#3c4045', itrim='#26282b', ihead='#1f2124', headliner='#26282b', trim='#7d8388', glass='#5f7a86', head='#f4f7ff', tail='#ff3b2f')
SX, SL = S.SX, S.SL


def top_path(q, pts, out=.004):
    P_, N_ = [], []
    for x, lat in pts:
        h = q.bvh.ray_cast(Vector((lat, q.Y(x), 5)), Vector((0, 0, -1)))
        if h[0] is not None: P_.append(h[0] + h[1] * out); N_.append(h[1])
    return P_, N_


def rear_path(q, pts, out=.006):
    P_, N_ = [], []
    for lat, z in pts:
        y = q.end_y(z, False, lat); P_.append(Vector((lat, y + out, z))); N_.append(Vector((0, 1, 0)))
    return P_, N_


def det(S_, q, M, sign=False, police=False):
    X = S.X; Y = q.Y
    lib.bevel(M['black'], 0)
    for sd in (1, -1):
        # 细长大灯：车头上表面两角一条窄灯罩，里面一道 Y 形日行灯（比 Aventador 的细、更斜）
        P_, N_ = top_path(q, [(.14, sd * .6), (.3, sd * .7), (.5, sd * .74), (.66, sd * .7)], .003)
        if len(P_) > 1: K.ribbon(P_, N_, .12, M['lamp'], out=.003)
        for path in ([(.62, sd * .7), (.42, sd * .735)], [(.42, sd * .735), (.2, sd * .63)], [(.42, sd * .735), (.28, sd * .8)]):
            P_, N_ = top_path(q, path, .003)
            if len(P_) > 1: K.ribbon(P_, N_, .025, M['head'], out=.007)
        # 车头两侧大进气口：三根横格栅 + 一根竖分隔
        for z in (.18, .23, .28):
            P_, N_ = [], []
            for lat in (.46, .58, .7):
                y = q.end_y(z, True, sd * lat); P_.append(Vector((sd * lat, y - .01, z))); N_.append(Vector((0, -1, 0)))
            K.ribbon(P_, N_, .014, M['trim2'], out=.01)
        y = q.end_y(.24, True, sd * .58); box(sd * .58, y + .005, .24, .02, .05, .16, M['black'])
        # 门缝
        for pth in ([(X['cowl'] + .06, z) for z in (.26, .4, .55, q.belt_z(X['cowl'] + .06) - .02)],
                    [(X['b0'] + .02, z) for z in (.27, .42, .6, q.belt_z(X['b0']) - .02)]):
            P_, N_ = P.surf_pts(q, pth, sd)
            if len(P_) > 1: K.ribbon(P_, N_, .007, M['black'], out=.002)
        # 六边形侧进气：门后低处，前窄后宽的黑口（几条竖片拼成梯形），上沿一道车身色折边
        for k in range(6):
            x = X['b0'] + .08 + k * .07; top = .5 + k * .028; bot = .36 + k * .006
            P_, N_ = P.surf_pts(q, [(x, z) for z in (bot, (bot + top) / 2, top)], sd)
            if len(P_) > 1: K.ribbon(P_, N_, .072, M['grille'], out=.004)
        P_, N_ = P.surf_pts(q, [(X['b0'] + .05, .51), (X['b0'] + .28, .57), (X['b0'] + .5, .65)], sd)
        if len(P_) > 1: K.ribbon(P_, N_, .025, M['body'], out=.014)
        # 后视镜
        x = X['sail'] + .04; z = q.belt_z(x) + .02; p, n = q.on_surface(x, z, sd, 0)
        if p is not None: P2.mirror(p, sd, M['body'], M['frame'], M['black'], (.16, .085, .085))
        # 细的 Y 形尾灯：先一条黑底，再三条红色细带
        P_, N_ = rear_path(q, [(sd * .4, .58), (sd * .88, .6)], .003)
        K.ribbon(P_, N_, .09, M['black'], out=.002)
        for path in ([(sd * .42, .58), (sd * .66, .585)], [(sd * .66, .585), (sd * .86, .63)], [(sd * .66, .585), (sd * .86, .54)]):
            P_, N_ = rear_path(q, path, .006)
            K.ribbon(P_, N_, .022, M['tail'], out=.004)
        # 中间偏高两根大排气（EVO 那样）
        ze = .44; lat = sd * .14; yv = q.end_y(ze, False, lat)
        cyl(lat, yv - .05, ze, .062, .16, M['trim'], 16, axis='Y'); cyl(lat, yv + .03, ze, .05, .012, M['black'], 16, axis='Y')
    # 车头中间：前铲
    P2.splitter(q, .82, .14, .085, M['black'])
    # 车尾：一整块黑色蜂窝格栅（两排）+ 扩散器竖片
    for z in (.36, .5):
        P_, N_ = rear_path(q, [(-.84, z), (0, z), (.84, z)], .003)
        K.ribbon(P_, N_, .13, M['grille'], out=.002)
    for lat in (-.55, -.32, .32, .55):
        y = q.end_y(.2, False, lat); box(lat, y - .1, .19, .018, .28, .11, M['black'])
    # 后机盖：六道横百叶
    xs0, xs1 = X['roof_end'] + .12, X['deck'] - .05
    for k in range(6):
        x = xs0 + k * (xs1 - xs0) / 5
        P_, N_ = top_path(q, [(x, -.4), (x, 0), (x, .4)], .004)
        if len(P_) > 1: K.ribbon(P_, N_, .04, M['black'], out=.006)
    # 鸭尾扰流：车尾上沿翘起一道黑色唇
    xt = S.L - .22
    P_, N_ = top_path(q, [(xt, -.78), (xt, 0), (xt, .78)], .004)
    if len(P_) > 1: K.ribbon(P_, N_, .06, M['black'], out=.03)
    # 雨刮
    zc = q.belt_z(X['cowl']) + .02
    bar((.33, Y(X['cowl'] + .08), zc), (-.33, Y(X['cowl'] + .14), zc + .04), .02, .01, M['black'])


if __name__ == '__main__':
    slim.install(C, 7000, inter=1100, wheel_seg=12)   # 拆两扇门还会补 1000 多面，整车 1 万以内
    io = dict(seat_x=2.5, hip=.26, floor=.14, rear=False, lat=.36,   # 车顶低：座椅放低、往前、往里，头枕才不顶出车顶
               dash_x=1.89, steer_r=.17, steer_tilt=70, rear_end=3.05, doors=[(1.6, 2.86)])
    P.build(KEY, S, COL, spokes=5, style='y', rim=.8, inner=io, det=det, tail_outline=False)
