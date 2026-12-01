# 新能源网约车 car_ev_ride（街上车流，2026-11-30）：纯电紧凑型掀背，珍珠白车身，封闭前脸 + 贯穿式细灯带，黑色窗框 / 下护板 / 轮眉，尾部贯穿红色灯带
# 参考：参考图/汽车/car_ev_ride_前.png、_后.png；车长 4.4 米
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
from mathutils import Vector
import s2_box as B

P = dict(L=4.4, W=1.82, AXF=.8, WB=2.7, WR=.33, WW=.21, TRACK=1.56,
         zb=.18, zs=.3, zk=.42, zl=.64, zlb=.8, zcr=.92, zhf=.84, zhr=1.04, zbelt=1.04, zbelt_r=1.08, zrail=1.5, zroof=1.58,
         cowl=1.42, sail=1.58, a_top=2.12, b0=2.66, b1=2.74, c_glass=3.62, roof_end=4.12, deck=4.3,
         hw=[(0, .84), (.86, .91), (3.56, .91), (4.4, .86)], shoulder=.06, tumble=.12, rf=.55, rb=.3, p=2.3, ends=.36, ends_r=.06,
         lamp=(0, 9), front='closed', clad=False, lower_grille=False, fog_vent=False, tail=('cr', 0, 9), pillar_mat='frame', apillar_mat='frame',
         arch_gap=.05, hood_ridge=.008, roof_crown=.03)
S = B.make(P)
import bpy, lib
from lib import mat, box, cyl, bar
import cage as K
import sedan_parts as SP
import parts2 as P2
import street_lib as SL

KEY = 'car_ev_ride'
COL = dict(body='#e9e6e0', body2='#e9e6e0', roof='#e9e6e0', frame='#26292c', rim='#3a3e43', trim='#c4c9cd', grille_bar='#2e3236', dish=.05)


def det(S_, q, M):
    X = S.X; Y = q.Y
    SL.common_details(S, q, M, seams=[X['cowl'] + .06, (X['b0'] + X['b1']) / 2, X['c_glass'] - .05], handles=[X['b0'] - .28, X['c_glass'] - .3], mirror_mat=M['body'])
    for sd in (1, -1):
        for ax in (S.AXF, S.AXF + S.WB):                      # 黑色轮眉
            r = S.WR + .05 + .03; pts = [(ax - math.cos(math.pi * k / 12) * r, S.WR + math.sin(math.pi * k / 12) * r) for k in range(13)]
            P_, N_ = SP.surf_pts(q, pts, sd)
            if len(P_) > 1: K.ribbon(P_, N_, .06, M['black'], out=.01)
        # 细长大灯：两端各一段亮条，下面竖一道日行灯
        yv = q.end_y(.55, True, sd * .74); box(sd * .74, yv + .008, .5, .035, .03, .16, M['head'])
        P_, N_ = SP.surf_pts(q, [(x, S.WR + .06) for x in (S.AXF + S.WR + .12, (S.AXF + S.WB / 2), S.AXF + S.WB - S.WR - .12)], sd)   # 细黑门槛
        if len(P_) > 1: K.ribbon(P_, N_, .09, M['black'], out=.006)
    Mlb = mat('c_lightbar', '#1d2024', .25)
    SL.front_band(q, (-.74, .74), .86, .085, Mlb, out=.022, n=21)              # 贯穿灯带的黑色灯罩（参考图：前脸一整条黑亮带）
    SL.front_band(q, (-.68, .68), .865, .038, M['head'], out=.045, n=21)            # 中间一条白色 LED 贯穿灯带
    SL.front_band(q, (-.42, .42), .4, .06, M['black'], out=.006)               # 下进气口
    SL.front_band(q, (-.4, .4), .32, .016, M['trim'], out=.012)               # 银色下唇
    SL.front_band(q, (-.74, .74), 1.0, .028, M['tail'], front=False, out=.008)   # 尾部贯穿灯带
    for sd in (1, -1): box(sd * .7, q.end_y(.98, False, sd * .7) - .006, .98, .2, .03, .08, M['tail'])
    SL.front_band(q, (-.7, .7), .44, .16, M['black'], front=False, out=.006)   # 黑色后包围
    for sd in (1, -1): box(sd * .62, q.end_y(.44, False, sd * .62) - .01, .44, .03, .02, .1, M['tail'])   # 后雾灯竖条
    # 车顶后扰流 + 鲨鱼鳍
    x = X['roof_end'] - .05; z = q.top_z(x); box(0, Y(x + .08), z - .03, 1.2, .2, .04, M['body'])
    box(0, Y(X['roof_end'] - .35), q.top_z(X['roof_end'] - .35) - .01, .06, .18, .07, M['frame'])


if __name__ == '__main__':
    SL.build_car(KEY, S, COL, det, spokes=5, style='y', rim=.68)
    SL.finish(KEY, target=6000, lo=2000)
