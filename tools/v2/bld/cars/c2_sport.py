# 红色跑车（第二版外壳，2026-11-30）：两门低趴 coupe，亮红车身 + 黑车顶，宽体轮眉，大尺寸细多辐轮毂
# 参考：参考图/汽车/car_sport_前.png、_后.png（机位见 cams.json）
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import bpy
from mathutils import Vector
import lib
from lib import mat, box, cyl, bar
import cage as K
import s2_sport as S
import sedan_parts as P
import parts2 as P2

REF = 'car_sport'
KEY = 'car_sport'
COL = dict(body='#a8403b', roof='#1f2124', frame='#26282b', rim='#5a5e64', hub='#55595f', dish=.075, seat='#2a2c30', seat2='#2a2c30', dash='#26282c', grille='#1c1d1f', grille_bar='#55595e',
           itrim='#3a3d42', ihead='#a8403b', headliner='#3a3c40', trim='#3a3d42', glass='#7f97a2')


def det(S_, q, M, sign=False, police=False):
    X = S.X; Y = q.Y
    for sd in (1, -1):
        # 门缝（一扇长门）+ 门把手
        for pth in ([(X['cowl'] + .02, z) for z in (.26, .4, .55, .7, q.belt_z(X['cowl'] + .02) - .03)],
                    [(X['c_glass'] - .25, z) for z in (S.WR + .42, .6, .75, q.belt_z(X['c_glass'] - .25) - .03)]):
            P_, N_ = P.surf_pts(q, pth, sd)
            if len(P_) > 1: K.ribbon(P_, N_, .007, M['black'], out=.002)
        p, n = q.on_surface(X['c_glass'] - .5, S.zl(.76), sd, 0)
        if p is not None: P2.door_handle(p, n, sd, M['body'], M['black'], .14)
        # 后视镜：黑底座 + 臂 + 车身色圆角镜壳
        x = X['sail'] - .05; z = q.belt_z(x) + .01; p, n = q.on_surface(x, z, sd, 0)
        if p is not None: P2.mirror(p, sd, M['body'], M['frame'], M['black'], (.19, .11, .11))
        # 两侧竖风口里的格栅条
        for k in range(3):
            lat = sd * (.66 + k * .06); P_, N_ = [], []
            for zz in (.3, .36, .42):
                P_.append(Vector((lat, q.end_y(zz, True, lat), zz))); N_.append(Vector((0, -1, 0)))
            K.ribbon(P_, N_, .012, M['black'], out=.02)
        # 排气：后扩散器两侧各一根粗管
        ze = .3; yv = q.end_y(ze, False, sd * .55)
        cyl(sd * .55, yv - .06, ze, .055, .12, M['trim'], 18, axis='Y'); cyl(sd * .55, yv + .055, ze, .042, .012, M['black'], 18, axis='Y')
        # 大灯：每侧两颗方透镜
        for k in range(2):
            lat = .64 + k * .1; zz = .695
            yv = q.end_y(zz, True, sd * lat)
            box(sd * lat, yv + .002, zz - .018, .06, .02, .036, M['trim'])
    # 蜂窝进气格栅 + 前唇
    P2.hex_grille(q, -.45, .45, .27, .51, .036, M['trim2'], out=.022, w=.01)
    P2.splitter(q, .82, .17, .07, M['black'])
    # 雨刮
    zc = q.belt_z(X['cowl']) + .02
    for lat in (-.05, .5):
        bar((lat, Y(X['cowl'] + .06), zc), (lat - .55, Y(X['cowl'] + .14), zc + .05), .025, .012, M['black'])
    # 鸭尾小扰流：尾箱末端翘起的一条（车身色）
    xs = X['deck'] + .3; z = q.top_z(xs) - .01
    lib.bevel(M['body'], 0)
    box(0, Y(xs + .03), z, 1.46, .24, .05, M['body'])                            # 鸭尾：贴着尾箱末端的一条宽唇（往后伸）


if __name__ == '__main__':
    io = dict(seat_x=2.45, hip=.44, floor=.24, rear=False, lat=.4, dash_x=1.75, steer_r=.17, rear_end=3.3, doors=[(1.8, 3.3)])
    P.build(KEY, S, COL, spokes=6, style='multi', rim=.76, inner=io, det=det, tail_outline=True)
