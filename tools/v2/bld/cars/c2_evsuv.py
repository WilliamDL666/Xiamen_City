# 纯电城市 SUV car_evsuv（生图建模 2026-12-11，用户：「车要像网上一样真实」，替换 Codex 的程序车）
# 参照：比亚迪宋 PLUS EV 这一级的紧凑纯电 SUV——封闭前脸、细长大灯中间一道银色横饰条连起来、大梯形下进气口、两角竖导流槽；
#   车身侧面银色窗框线、黑 B/C 柱、车顶行李架、黑轮眉 + 下护板、19 寸双色多辐轮毂；车尾贯穿尾灯、黑色后包围、顶扰流
# 车长按游戏目录 4.65 米（实车 4.785）；不贴官方车标
# 跑法：blender -b -P tools/v2/bld/cars/c2_evsuv.py → assets/cars/car_evsuv.glb；再跑 doors.py -- car_evsuv 拆四个门
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
from mathutils import Vector
import s2_box as B

P = dict(L=4.65, W=1.89, AXF=.92, WB=2.72, WR=.37, WW=.23, TRACK=1.6,
         zb=.2, zs=.33, zk=.43, zl=.63, zlb=.82, zcr=.96, zhf=.9, zhr=1.08, zbelt=1.08, zbelt_r=1.15, zrail=1.6, zroof=1.67,
         cowl=1.5, sail=1.66, a_top=2.2, b0=2.74, b1=2.82, c0=3.6, c1=3.68, c_glass=4.02, roof_end=4.38, deck=4.52,
         hw=[(0, .86), (.92, .945), (3.7, .945), (4.65, .885)], shoulder=.06, tumble=.11, rf=.45, rb=.26, p=2.5, ends=.3, ends_r=.06,
         lamp=(0, 9), front='closed', clad=True, lower_grille=False, fog_vent=False, tail=('cr', 0, 9), pillar_mat='frame', apillar_mat='frame',
         arch_gap=.05, hood_ridge=.012, roof_crown=.03)
S = B.make(P)
import bpy, lib
from lib import mat, box, cyl, bar
import cage as K
import sedan_parts as SP
import parts2 as P2
import street_lib as SL
import carlib as C
import slim

KEY = 'car_evsuv'
COL = dict(body='#e3e5df', body2='#e3e5df', roof='#e3e5df', frame='#1f2225', rim='#3a3e43', hub='#c3c8cc', trim='#c4c9cd', grille_bar='#2a2d31', dish=.06,
           glass='#4f6570', seat='#3a3330', seat2='#b9a58d', dash='#2a2d31', itrim='#4a423b', ihead='#3a3330', headliner='#cfc9bf')


def det(S_, q, M, sign=False, police=False):
    X = S.X; Y = q.Y
    Mlb = mat('c_lightbar', '#1b1e22', .25)
    Mch = mat('c_chrome', '#d9dde0', .2)
    for sd in (1, -1):
        # 门缝 + 门把手（隐藏式，平的一条）+ 后视镜
        for pth in ([(X['cowl'] + .06, z) for z in (.48, .62, .82, q.belt_z(X['cowl'] + .06) - .03)],
                    [((X['b0'] + X['b1']) / 2, z) for z in (.46, .62, .82, q.belt_z(X['b0']) - .03)],
                    [(X['c0'] + .04, z) for z in (S.WR + .52, .85, q.belt_z(X['c0']) - .03)]):
            P_, N_ = SP.surf_pts(q, pth, sd)
            if len(P_) > 1: K.ribbon(P_, N_, .007, M['black'], out=.002)
        for x in (X['b0'] - .32, X['c0'] - .3):
            P_, N_ = SP.surf_pts(q, [(x - .07, .99), (x + .07, .99)], sd)
            if len(P_) > 1: K.ribbon(P_, N_, .025, Mch, out=.006)
        x = X['sail'] - .08; p, n = q.on_surface(x, q.belt_z(x) + .01, sd, 0)
        if p is not None: P2.mirror(p, sd, M['frame'], M['frame'], M['black'], (.22, .12, .13))
        # 银色窗框线：窗沿一条，顺着 A 柱外侧和车顶边到 D 柱
        P_, N_ = SP.surf_pts(q, [(x, q.belt_z(x) + .006) for x in [X['sail'] + .04 + k * (X['c_glass'] - X['sail'] - .08) / 10 for k in range(11)]], sd)
        if len(P_) > 1: K.ribbon(P_, N_, .018, Mch, out=.004)
        # 黑色轮眉
        for ax in (S.AXF, S.AXF + S.WB):
            r = S.WR + .05 + .03; pts = [(ax - math.cos(math.pi * k / 12) * r, S.WR + math.sin(math.pi * k / 12) * r) for k in range(13)]
            P_, N_ = SP.surf_pts(q, pts, sd)
            if len(P_) > 1: K.ribbon(P_, N_, .07, M['black'], out=.012)
        # 银色门槛饰条
        P_, N_ = SP.surf_pts(q, [(x, S.WR + .1) for x in (S.AXF + S.WR + .15, S.AXF + S.WB / 2, S.AXF + S.WB - S.WR - .15)], sd)
        if len(P_) > 1: K.ribbon(P_, N_, .03, Mch, out=.01)
        # 行李架：两根纵杆 + 三个支脚
        lat = sd * .6; x0, x1 = X['a_top'] + .25, X['roof_end'] - .12
        for xx in (x0, (x0 + x1) / 2, x1): box(lat, Y(xx), q.top_z(xx, lat) - .01, .035, .1, .04, M['frame'])
        bar((lat, Y(x0), q.top_z(x0, lat) + .03), (lat, Y(x1), q.top_z(x1, lat) + .03), .03, .024, Mch)
        # 细长大灯：一整条贴着车头表面、外端往上翘的黑灯罩，上沿一条白色日行灯，里面两颗透镜
        P_, N_ = [], []
        for k in range(9):
            lat = .5 + k * .04; z = .83 + (k / 8) ** 2 * .05; y = q.end_y(z, True, sd * lat)
            P_.append(Vector((sd * lat, y - .004, z))); N_.append(Vector((0, -1, 0)))
        K.ribbon(P_, N_, .075, Mlb, out=.012)
        K.ribbon([p + Vector((0, 0, .03)) for p in P_], N_, .016, M['head'], out=.02)
        for lat in (sd * .6, sd * .69):
            z = .83 + ((abs(lat) - .5) / .32) ** 2 * .05; yv = q.end_y(z, True, lat); cyl(lat, yv - .012, z - .008, .022, .012, M['lens'], 12, axis='Y')
        # 两角竖导流槽（黑）
        lat = sd * .74; yv = q.end_y(.5, True, lat); box(lat, yv + .005, .5, .07, .03, .22, M['black'])
        # 尾灯两端加厚（L 形）
        box(sd * .76, q.end_y(.98, False, sd * .76) - .006, .98, .16, .03, .1, M['tail'])
    # 前脸：大灯之间一道银色横饰条，下面一条黑亮带；大梯形下进气口（黑 + 横格）；银色下唇
    SL.front_band(q, (-.6, .6), .855, .02, Mch, out=.03, n=21)
    SL.front_band(q, (-.58, .58), .8, .05, Mlb, out=.02, n=21)
    SL.front_band(q, (-.5, .5), .48, .2, M['black'], out=.008, n=15)
    P2.bars_on_front(q, (-.46, .46), (.42, .48, .54), .012, M['trim2'], out=.02)
    SL.front_band(q, (-.46, .46), .34, .02, Mch, out=.014)
    # 车尾：贯穿尾灯（黑底 + 红芯）、黑色后包围、银色护板、车牌下面的反光条
    SL.front_band(q, (-.78, .78), .99, .07, Mlb, front=False, out=.012, n=21)
    SL.front_band(q, (-.74, .74), .995, .03, M['tail'], front=False, out=.02, n=21)
    SL.front_band(q, (-.72, .72), .46, .2, M['black'], front=False, out=.006)
    SL.front_band(q, (-.45, .45), .4, .03, Mch, front=False, out=.012)
    for sd in (1, -1): box(sd * .66, q.end_y(.5, False, sd * .66) - .008, .5, .1, .02, .025, M['tail'])
    # 顶扰流 + 鲨鱼鳍 + 雨刮
    x = X['roof_end'] - .06; z = q.top_z(x); box(0, Y(x + .03), z - .025, 1.16, .16, .03, M['body'])
    box(0, Y(X['roof_end'] - .4), q.top_z(X['roof_end'] - .4) - .01, .06, .18, .07, M['frame'])
    zc = q.belt_z(X['cowl']) + .02
    for lat in (-.05, .52): bar((lat, Y(X['cowl'] + .05), zc), (lat - .58, Y(X['cowl'] + .1), zc + .06), .024, .012, M['black'])


if __name__ == '__main__':
    slim.PLANAR, slim.MIN_R = 3.5, .4                           # SUV 侧面、车顶大片平面多，可以多并一些
    slim.install(C, 5400, inter=800, wheel_seg=12)            # 导出前减面：拆门还会补四块门内衬（约 3500 面），所以这里压到 6000，整车最后 1 万以内
    io = dict(seat_x=2.36, hip=.66, floor=.42, rear_x=3.22, lat=.4, dash_x=1.66, steer_r=.18, rear_end=3.95,
              doors=[(1.75, 2.78), (2.78, 3.64)])
    SP.build(KEY, S, COL, spokes=5, style='y', rim=.72, inner=io, det=det)
