# 小型两厢车 car_hatch（街上车流，2026-11-30）：中国常见的小型两厢家用车，柠檬黄车身，黑色窗框，前脸横格栅 + 下进气格栅 + 圆雾灯，竖长尾灯，车顶天线
# 参考：参考图/汽车/car_hatch_前.png、_后.png；车长 4.0 米
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
from mathutils import Vector
import s2_box as B

P = dict(L=4.0, W=1.7, AXF=.76, WB=2.45, WR=.3, WW=.19, TRACK=1.46,
         zb=.17, zs=.28, zk=.38, zl=.58, zlb=.76, zcr=.88, zhf=.78, zhr=.98, zbelt=1.0, zbelt_r=1.06, zrail=1.46, zroof=1.53,
         cowl=1.25, sail=1.4, a_top=1.92, b0=2.42, b1=2.5, c_glass=3.42, roof_end=3.78, deck=3.93,
         hw=[(0, .78), (.76, .85), (3.3, .85), (4.0, .8)], shoulder=.05, tumble=.12, rf=.55, rb=.32, p=2.2, ends=.34, ends_r=.05,
         lamp=(.55, .5), front='closed', grille_lat=.3, grille_rows=None, upper_chrome=False, clad=False, tail=('cr', .2, .58), pillar_mat='frame', apillar_mat='frame',
         upper_bars=(.66, .7), fog_lat=.64, fog_z=.42, arch_gap=.045, hood_ridge=.01, roof_crown=.04, lower_lat=.4, lower_grille=False)
P['grille_rows'] = (5,)
S = B.make(P)
import bpy, lib
from lib import mat, box, cyl, bar
import cage as K
import sedan_parts as SP
import parts2 as P2
import street_lib as SL

KEY = 'car_hatch'
COL = dict(body='#e8d14a', body2='#e8d14a', roof='#e8d14a', frame='#26292c', rim='#b8bec4', trim='#c9ced2', grille_bar='#2e3236', dish=.04)


def det(S_, q, M):
    X = S.X; Y = q.Y
    SL.common_details(S, q, M, seams=[X['cowl'] + .06, (X['b0'] + X['b1']) / 2, X['c_glass'] - .05], handles=[X['b0'] - .26, X['c_glass'] - .28], mirror_mat=M['body'])
    # 前脸（参考图）：两灯之间一条圆润的窄上格栅、下面一块大的圆角梯形下格栅（细横条），两侧小圆雾灯嵌在深色小凹窝里
    Mg_ = mat('c_grillein', '#2b2e32', .6)
    P2.superellipsoid((0, q.end_y(.67, True, 0) + .02, .67), (.3, .05, .055), .3, Mg_, 16, 8)
    P2.bars_on_front(q, (-.27, .27), (.655, .685), .01, M['trim2'], out=.03)
    P2.superellipsoid((0, q.end_y(.42, True, 0) + .03, .42), (.4, .06, .09), .3, Mg_, 16, 8)
    P2.bars_on_front(q, (-.34, .34), (.38, .42, .46), .01, M['trim2'], out=.05)     # 下格栅细横条
    for sd in (1, -1):
        yv = q.end_y(.42, True, sd * .64); P2.superellipsoid((sd * .64, yv + .015, .42), (.075, .035, .06), .4, Mg_, 12, 6)   # 雾灯小凹窝
        cyl(sd * .64, yv - .015, .42, .04, .02, M['lens'], 14, axis='Y')                                                         # 圆雾灯
        yv = q.end_y(.7, True, sd * .6); box(sd * .62, yv + .01, .72, .08, .02, .05, mat('c_amber', '#f0a030', .3, 0, 1.0, lit=True))   # 转向灯
    # 尾门：上沿小扰流、牌照凹槽、黑色后下护板
    x = X['roof_end'] - .03; box(0, Y(x + .06), q.top_z(x) - .02, 1.0, .14, .04, M['body'])
    box(0, q.end_y(.7, False, 0) - .004, .7, .44, .01, .14, M['frame'])
    SL.front_band(q, (-.62, .62), .38, .12, M['black'], front=False, out=.006)
    for sd in (1, -1): cyl(sd * .5, q.end_y(.36, False, sd * .5) - .01, .36, .03, .02, M['tail'], 10, axis='Y')
    # 车顶天线
    x = X['roof_end'] - .3; z = q.top_z(x); bar((0, Y(x), z), (0, Y(x + .12), z + .22), .025, .025, M['frame'])


if __name__ == '__main__':
    SL.build_car(KEY, S, COL, det, spokes=6, style='spoke', rim=.66)
    SL.finish(KEY, target=5500, lo=2000)
