# 越野 SUV（第二版外壳，2026-11-30）：方正紧凑型 SUV，墨绿车身，黑色轮眉 + 下护板，银色前后护板，大格栅，行李架
# 参考：参考图/汽车/car_suv_前.png、_后.png
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
from mathutils import Vector
import s2_box as B

P = dict(L=4.5, W=1.86, AXF=.9, WB=2.7, WR=.36, WW=.23, TRACK=1.58,
         zb=.22, zs=.32, zk=.42, zl=.6, zlb=.8, zcr=.94, zhf=.93, zhr=1.08, zbelt=1.1, zbelt_r=1.13, zrail=1.62, zroof=1.68,
         cowl=1.55, sail=1.72, a_top=2.15, b0=2.75, b1=2.83, c0=3.55, c1=3.63, c_glass=4.05, roof_end=4.36, deck=4.47,
         hw=[(0, .86), (.9, .93), (3.6, .93), (4.5, .88)], shoulder=.06, tumble=.1, rf=.3, rb=.2, p=3.0, ends=.08, ends_r=.05,
         lamp=(.42, .46), front='grille', grille_lat=.46, upper_chrome=False, clad=True, tail=('cr', .3, .45), arch_gap=.05,
         upper_bars=(.66, .73, .8, .87), fog_lat=.7, fog_z=.5, hood_ridge=.015)
S = B.make(P)
import bpy, lib
from lib import mat, box, cyl, bar
import cage as K
import sedan_parts as SP
import parts2 as P2

REF = KEY = 'car_suv'
COL = dict(body='#3e5538', body2='#3e5538', roof='#3e5538', frame='#25282b', rim='#8d9399', hub='#8d9399', trim='#b9bec2', grille_bar='#3d4146', dish=.07,
           seat='#4a4038', seat2='#4a4038', dash='#2c2f33', itrim='#5a5047', ihead='#3e352e', headliner='#c9c4bc')


def det(S_, q, M, sign=False, police=False):
    X = S.X; Y = q.Y
    for sd in (1, -1):
        for pth in ([(X['cowl'] + .06, z) for z in (.46, .6, .8, q.belt_z(X['cowl'] + .06) - .03)],
                    [((X['b0'] + X['b1']) / 2, z) for z in (.44, .6, .8, q.belt_z(X['b0']) - .03)],
                    [(X['c0'] + .04, z) for z in (S.WR + .5, .85, q.belt_z(X['c0']) - .03)]):
            P_, N_ = SP.surf_pts(q, pth, sd)
            if len(P_) > 1: K.ribbon(P_, N_, .007, M['black'], out=.002)
        for x in (X['b0'] - .3, X['c0'] - .28):
            p, n = q.on_surface(x, 1.0, sd, 0)
            if p is not None: P2.door_handle(p, n, sd, M['body'], M['black'])
        x = X['sail'] - .08; p, n = q.on_surface(x, q.belt_z(x) + .01, sd, 0)
        if p is not None: P2.mirror(p, sd, M['body'], M['frame'], M['black'], (.22, .12, .14))
        # 黑色轮眉：沿轮拱外缘一圈弧形宽带
        for ax in (S.AXF, S.AXF + S.WB):
            r = S.WR + .05 + .035; pts = []
            for k in range(13):
                a = math.pi * (k / 12); xx = ax - math.cos(a) * r; zz = S.WR + math.sin(a) * r
                pts.append((xx, zz))
            P_, N_ = SP.surf_pts(q, pts, sd)
            if len(P_) > 1: K.ribbon(P_, N_, .075, M['black'], out=.012)
        # 行李架：两根纵杆 + 三个支脚
        lat = sd * .58; x0, x1 = X['a_top'] + .25, X['roof_end'] - .1
        z0 = q.top_z(x0, lat); z1 = q.top_z(x1, lat)
        for xx in (x0, (x0 + x1) / 2, x1): box(lat, Y(xx), q.top_z(xx, lat) - .01, .05, .1, .06, M['frame'])
        bar((lat, Y(x0), z0 + .06), (lat, Y(x1), z1 + .06), .04, .03, M['trim'])
    # 格栅横条（深色）+ 下护板（银）+ 雾灯
    P2.bars_on_front(q, (-.42, .42), (.66, .73, .8, .87), .03, M['trim2'], out=.03)
    P2.bars_on_front(q, (-.5, .5), (.38,), .07, M['trim'], out=.008)
    for sd in (1, -1):
        yv = q.end_y(.52, True, sd * .7); cyl(sd * .7, yv + .01, .52, .04, .02, M['lens'], 14, axis='Y')
    # 后护板（银）+ 尾门把手条 + 雨刮
    P_, N_ = [], []
    for k in range(11):
        lat = -.5 + k * .1; P_.append(Vector((lat, q.end_y(.4, False, lat), .4))); N_.append(Vector((0, 1, 0)))
    K.ribbon(P_, N_, .07, M['trim'], out=.006)
    P_, N_ = [], []
    for k in range(7):
        lat = -.3 + k * .1; P_.append(Vector((lat, q.end_y(1.0, False, lat), 1.0))); N_.append(Vector((0, 1, 0)))
    K.ribbon(P_, N_, .03, M['trim'], out=.006)
    zc = q.belt_z(X['cowl']) + .02
    for lat in (-.05, .5): bar((lat, Y(X['cowl'] + .05), zc), (lat - .55, Y(X['cowl'] + .1), zc + .06), .025, .012, M['black'])
    # 大灯透镜
    for sd in (1, -1):
        for k in range(2):
            lat = .62 + k * .1; yv = q.end_y(.87, True, sd * lat); cyl(sd * lat, yv + .004, .87, .024, .02, M['trim'], 12, axis='Y')


if __name__ == '__main__':
    io = dict(seat_x=2.35, hip=.68, floor=.42, rear_x=3.2, lat=.39, dash_x=1.65, steer_r=.18, rear_end=3.9,
              doors=[(1.75, 2.79), (2.79, 3.59)])
    SP.build(KEY, S, COL, spokes=5, style='y', rim=.68, inner=io, det=det)
