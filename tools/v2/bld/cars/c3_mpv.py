# 商务 MPV car_mpv（街上车流，2026-11-30）：七座商务 MPV，车身高而长，香槟金，大面积镀铬直瀑格栅，侧滑门滑轨，黑色窗框
# 参考：参考图/汽车/car_mpv_前.png、_后.png；车长 5.1 米
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
from mathutils import Vector
import s2_box as B

P = dict(L=5.1, W=1.88, AXF=.92, WB=3.05, WR=.34, WW=.22, TRACK=1.6,
         zb=.18, zs=.3, zk=.4, zl=.62, zlb=.82, zcr=.98, zhf=.9, zhr=1.1, zbelt=1.1, zbelt_r=1.14, zrail=1.8, zroof=1.86,
         cowl=1.12, sail=1.3, a_top=2.15, b0=2.5, b1=2.58, c0=3.78, c1=3.86, c_glass=4.66, roof_end=4.95, deck=5.06,
         hw=[(0, .86), (.92, .94), (4.2, .94), (5.1, .9)], shoulder=.05, tumble=.1, rf=.45, rb=.24, p=2.6, ends=.3, ends_r=.04,
         lamp=(.42, .52), front='grille', grille_lat=.5, upper_chrome=True, clad=False, tail=('cr', .14, .55), pillar_mat='frame', apillar_mat='frame',
         upper_bars=(.6, .65, .7, .75, .8, .85), fog_lat=.74, fog_z=.46, arch_gap=.05, hood_ridge=.012, roof_crown=.03, lower_lat=.5, lower_grille=False)
P['grille_rows'] = (4, 5)
S = B.make(P)
import bpy, lib
from lib import mat, box, cyl, bar
import cage as K
import sedan_parts as SP
import parts2 as P2
import street_lib as SL

KEY = 'car_mpv'
COL = dict(body='#c9b7a2', body2='#c9b7a2', roof='#c9b7a2', frame='#26292c', rim='#b8bec4', trim='#d9dde0', grille_bar='#c9ced2', dish=.05)


def det(S_, q, M):
    X = S.X; Y = q.Y
    SL.common_details(S, q, M, seams=[X['cowl'] + .06, (X['b0'] + X['b1']) / 2, X['c0'] - .02], handles=[X['b0'] - .26, X['b1'] + .32], mirror_mat=M['body'], mirror_size=(.22, .12, .14))
    # 直瀑格栅：一排竖镀铬条 + 上下横框
    for k in range(13):
        lat = -.46 + k * .0767; z0, z1 = .58, .86
        P_, N_ = [], []
        for z in (z0, (z0 + z1) / 2, z1): P_.append(Vector((lat, q.end_y(z, True, lat), z))); N_.append(Vector((0, -1, 0)))
        K.ribbon(P_, N_, .018, M['trim'], out=.03)
    SL.front_band(q, (-.5, .5), .88, .03, M['trim'], out=.03); SL.front_band(q, (-.5, .5), .56, .03, M['trim'], out=.03)
    for sd in (1, -1):
        yv = q.end_y(.86, True, sd * .7); box(sd * .7, yv + .01, .86, .3, .02, .05, M['head'])
        yv = q.end_y(.46, True, sd * .74); box(sd * .74, yv + .01, .46, .05, .03, .14, M['frame'])
        # 侧滑门滑轨（C 柱下一条黑缝）
        P_, N_ = SP.surf_pts(q, [(x, q.belt_z(x) - .02) for x in (X['c0'] - .1, X['c1'] + .2, X['c1'] + .5)], sd)
        if len(P_) > 1: K.ribbon(P_, N_, .02, M['black'], out=.004)
        P_, N_ = SP.surf_pts(q, [(x, .62) for x in (X['b0'] - .4, X['b1'] + .6, X['c1'] + .3)], sd)   # 腰线饰条（镀铬）
        if len(P_) > 1: K.ribbon(P_, N_, .02, M['trim'], out=.004)
    SL.front_band(q, (-.7, .7), .98, .05, M['tail'], front=False, out=.008)   # 尾灯之间一道红条
    box(0, q.end_y(1.1, False, 0) - .004, 1.1, .7, .01, .03, M['trim'])
    SL.front_band(q, (-.7, .7), .42, .12, M['black'], front=False, out=.006)
    x = X['roof_end'] - .05; box(0, Y(x + .05), q.top_z(x) - .02, 1.3, .16, .04, M['body'])


if __name__ == '__main__':
    SL.build_car(KEY, S, COL, det, spokes=10, style='spoke', rim=.66)
    SL.finish(KEY, target=6000, lo=2000)
