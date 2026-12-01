# 薄荷小圆车（第二版外壳，2026-11-30）：圆滚滚的小型纯电城市车，薄荷绿车身 + 奶白悬浮车顶 + 黑立柱，圆形镀铬圈大灯，竖条胶囊尾灯
# 参考：参考图/汽车/car_mint_前.png、_后.png
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
from mathutils import Vector
import s2_box as B

P = dict(L=3.1, W=1.56, AXF=.52, WB=2.08, WR=.25, WW=.18, TRACK=1.36,
         zb=.15, zs=.26, zk=.34, zl=.52, zlb=.66, zcr=.8, zhf=.8, zhr=.93, zbelt=.99, zbelt_r=1.02, zrail=1.5, zroof=1.6,
         cowl=.74, sail=.88, a_top=1.22, b0=1.82, b1=1.9, c_glass=2.48, roof_end=2.84, deck=3.0,
         hw=[(0, .72), (.52, .78), (2.6, .78), (3.1, .74)], shoulder=.06, tumble=.13, rf=.5, rb=.42, p=2.1, ends=.12, ends_r=.07,
         lamp=(0, 9), front='closed', lower_lat=.4, fog_vent=False, tail=('cr', 0, 9), pillar_mat='frame', apillar_mat='frame',
         arch_gap=.04, hood_ridge=.004, roof_crown=.05)
S = B.make(P)
import bpy, lib
from lib import mat, box, cyl, bar
import cage as K
import sedan_parts as SP
import parts2 as P2

REF = KEY = 'car_mint'
COL = dict(body='#83c4a2', body2='#d2cec6', roof='#d2cec6', frame='#2e3236', rim='#2f3236', hub='#3a3d41', trim='#cdd2d6', dish=.04,
           seat='#d8cfbf', seat2='#d8cfbf', dash='#4a4f54', itrim='#d2c9bb', ihead='#cfc6b6', headliner='#e6e0d6')


def det(S_, q, M, sign=False, police=False):
    X = S.X; Y = q.Y
    for sd in (1, -1):
        for pth in ([(X['cowl'] + .05, z) for z in (.36, .5, .7, q.belt_z(X['cowl'] + .05) - .03)],
                    [((X['b0'] + X['b1']) / 2, z) for z in (.34, .5, .7, q.belt_z(X['b0']) - .03)],
                    [(X['c_glass'] - .05, z) for z in (S.WR + .43, .75, q.belt_z(X['c_glass']) - .03)]):
            P_, N_ = SP.surf_pts(q, pth, sd)
            if len(P_) > 1: K.ribbon(P_, N_, .007, M['black'], out=.002)
        for x in (X['b0'] - .25, X['c_glass'] - .3):
            p, n = q.on_surface(x, .86, sd, 0)
            if p is not None: P2.door_handle(p, n, sd, M['body2'], M['black'], .12)
        x = X['sail'] - .06; p, n = q.on_surface(x, q.belt_z(x) + .01, sd, 0)
        if p is not None: P2.mirror(p, sd, M['body2'], M['frame'], M['black'], (.17, .11, .13))
        # 圆形大灯：镀铬圈 + 黑底 + 白色灯珠 + 一圈发光环
        lat, z = sd * .47, .74; yv = q.end_y(z, True, lat)
        cyl(lat, yv - .012, z, .155, .03, M['trim'], 24, axis='Y')
        cyl(lat, yv - .024, z, .13, .015, M['lamp'], 22, axis='Y')
        cyl(lat, yv - .032, z, .112, .012, M['head'], 22, axis='Y')
        cyl(lat, yv - .04, z, .09, .012, M['lamp'], 18, axis='Y')
        box(lat, yv - .05, z - .02, .11, .012, .04, M['lens'])
        # 下保险杠两侧竖条日行灯
        lat2 = sd * .62; yv = q.end_y(.42, True, lat2); box(lat2, yv - .006, .36, .03, .02, .12, M['head'])
        # 尾灯：车尾两角竖的胶囊红灯（深色底 + 红芯）
        lat3 = sd * .6; yv = q.end_y(.86, False, lat3)
        P2.superellipsoid((lat3, yv + .005, .86), (.065, .02, .12), .6, M['tailframe'], 12, 8)
        P2.superellipsoid((lat3, yv + .018, .86), (.045, .012, .095), .6, M['tail'], 12, 8)
        lat4 = sd * .52; yv = q.end_y(.42, False, lat4); box(lat4, yv + .004, .4, .1, .02, .03, M['tail'])
    # 前下格栅横条 + 雨刮 + 后扰流 + 第三刹车灯
    P2.bars_on_front(q, (-.36, .36), (.39, .44), .014, M['trim2'], out=.026)
    zc = q.belt_z(X['cowl']) + .02
    for lat in (-.05, .42): bar((lat, Y(X['cowl'] + .05), zc), (lat - .48, Y(X['cowl'] + .1), zc + .05), .022, .011, M['black'])
    xs = X['roof_end'] - .02; z = q.top_z(xs) - .02
    box(0, Y(xs + .02), z, .8, .1, .03, M['roof']); box(0, Y(xs + .07), z + .004, .26, .01, .018, M['tail'])


if __name__ == '__main__':
    io = dict(seat_x=1.5, hip=.56, floor=.3, rear_x=2.25, lat=.36, dash_x=.84, steer_r=.17, rear_end=2.75, doors=[(.9, 1.86), (1.86, 2.48)])
    SP.build(KEY, S, COL, spokes=5, style='steel', rim=.66, inner=io, det=det)
