# 汽车第三批 · 车库新车 9 款（玩家能开，2026-11-30）：第一批标准（细分笼子外壳 + 驾驶舱内饰 interior + 方向盘 steer + 驾驶员眼睛 eye）
# 参考：参考图/汽车/<key>_前.png、_后.png；blender -b -P c4_garage.py -- <key>（不给就全做）
# 三厢（行政轿车、新能源轿跑）也用两厢模板 s2_box：车顶在 roof_end 收住，后挡斜下来到 deck，后面一段平的尾箱
# 节点 / 材质约定同第一批（交接里写过）：wheel-*、interior（默认藏）、steer（绕本地 Z 转）、eye；glass=1、lit=1
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
from mathutils import Vector
import s2_box as B
import bpy, lib
from lib import mat, box, cyl, bar, sph
import cage as K
import sedan_parts as SP
import parts2 as P2
import street_lib as SL

V = Vector
INT = dict(seat='#3e4248', seat2='#3e4248', dash='#2c2f33', itrim='#55595f', ihead='#3a3e44', headliner='#c9ccd0')


def arch_flares(S, q, M, m, w=.07, out=.012):
    for sd in (1, -1):
        for ax in (S.AXF, S.AXF + S.WB):
            r = S.WR + .05 + .035; pts = [(ax - math.cos(math.pi * k / 12) * r, S.WR + math.sin(math.pi * k / 12) * r) for k in range(13)]
            P_, N_ = SP.surf_pts(q, pts, sd)
            if len(P_) > 1: K.ribbon(P_, N_, w, m, out=out)


def roof_rails(S, q, M, m, lat=.6, h=.06, cross=0, mc=None):
    X = S.X; x0, x1 = X['a_top'] + .2, X['roof_end'] - .12
    for sd in (1, -1):
        l = sd * lat
        for xx in (x0, x1): box(l, q.Y(xx), q.top_z(xx, l) - .01, .05, .1, h, m)
        bar((l, q.Y(x0), q.top_z(x0, l) + h), (l, q.Y(x1), q.top_z(x1, l) + h), .045, .03, m)
    for k in range(cross):
        xx = x0 + .2 + k * (x1 - x0 - .4) / max(1, cross - 1); z = q.top_z(xx, 0) + h + .02
        bar((-lat, q.Y(xx), z), (lat, q.Y(xx), z), .04, .03, mc or m)


def vbars(q, lats, z0, z1, w, m, out=.03):
    for lat in lats:
        P_, N_ = [], []
        for z in (z0, (z0 + z1) / 2, z1): P_.append(V((lat, q.end_y(z, True, lat), z))); N_.append(V((0, -1, 0)))
        K.ribbon(P_, N_, w, m, out=out)


def io_of(P, seat_dx=-.38, hip=None, two_door=False, rear=True):
    X = P; b0 = (P['b0'] + P['b1']) / 2
    io = dict(seat_x=b0 + seat_dx, hip=hip if hip is not None else P['zs'] + .2, floor=P['zs'] - .02, rear_x=b0 + seat_dx + .88, lat=P['W'] / 2 - .5,
              dash_x=P['cowl'] + .12, steer_r=.18, rear_end=P['c_glass'] - .05, doors=[(P['cowl'] + .18, b0), (b0, P.get('c0', P['c_glass']))])
    if two_door: io['doors'] = [(P['cowl'] + .18, P['c_glass'] - .3)]
    if not rear: io['rear'] = False
    return io


CARS = {}
def car(key):
    def d(f): CARS[key] = f; return f
    return d


# ------------------------------------------------------------------ 行政轿车：修长黑色三厢、大直瀑格栅、细长大灯、多辐大轮毂、镀铬窗线
@car('car_exec')
def exec_():
    P = dict(L=5.1, W=1.9, AXF=1.0, WB=3.05, WR=.36, WW=.24, TRACK=1.62,
             zb=.2, zs=.32, zk=.42, zl=.62, zlb=.78, zcr=.88, zhf=.84, zhr=.98, zbelt=1.0, zbelt_r=1.03, zrail=1.42, zroof=1.48,
             cowl=1.85, sail=2.0, a_top=2.55, b0=3.05, b1=3.13, c_glass=3.9, roof_end=4.0, deck=4.5,
             hw=[(0, .88), (1.0, .95), (4.2, .95), (5.1, .9)], shoulder=.06, tumble=.12, rf=.32, rb=.3, p=3.0, ends=.1, ends_r=.08,
             lamp=(.4, .6), front='grille', grille_lat=.36, upper_chrome=True, clad=False, tail=('cr', .2, .5), pillar_mat='frame', apillar_mat='frame',
             upper_bars=(), fog_lat=.74, fog_z=.44, arch_gap=.05, hood_ridge=.012, roof_crown=.025, lower_grille=False, fog_vent=False)
    P['grille_rows'] = (4, 5)
    S = B.make(P)
    COL = dict(body='#1e2124', body2='#1e2124', roof='#1e2124', frame='#1a1c1e', rim='#c9ced2', trim='#d9dde0', grille_bar='#c9ced2', dish=.05, **INT, )
    COL.update(seat='#cdbfa8', seat2='#cdbfa8', itrim='#8a6d50', ihead='#cdbfa8')
    def det(S_, q, M, *a):
        X = S.X
        SL.common_details(S, q, M, seams=[X['cowl'] + .06, (X['b0'] + X['b1']) / 2, X['c_glass'] - .02], handles=[X['b0'] - .3, X['c_glass'] - .3], handle_mat=M['trim'])
        vbars(q, [-.34 + k * .0567 for k in range(13)], .5, .86, .016, M['trim'])
        SL.front_band(q, (-.38, .38), .88, .03, M['trim'], out=.03); SL.front_band(q, (-.38, .38), .48, .03, M['trim'], out=.03)
        for sd in (1, -1):
            yv = q.end_y(.8, True, sd * .64); box(sd * .64, yv + .008, .8, .3, .02, .035, M['head'])
            P_, N_ = SP.surf_pts(q, [(x, q.belt_z(x) + .005) for x in (X['cowl'] + .1, X['b0'], X['c_glass'] - .05)], sd)   # 镀铬窗线
            if len(P_) > 1: K.ribbon(P_, N_, .02, M['trim'], out=.004)
            P_, N_ = SP.surf_pts(q, [(x, S.WR + .12) for x in (S.AXF + .5, S.AXF + S.WB / 2, S.AXF + S.WB - .5)], sd)        # 镀铬门槛条
            if len(P_) > 1: K.ribbon(P_, N_, .025, M['trim'], out=.004)
        SL.front_band(q, (-.7, .7), .92, .03, M['tail'], front=False, out=.008)
        SL.front_band(q, (-.5, .5), .42, .025, M['trim'], front=False, out=.01)
        for sd in (1, -1): box(sd * .4, q.end_y(.38, False, sd * .4) - .01, .38, .16, .03, .06, M['trim'])        # 排气口镀铬框
    io = io_of(P); io['steer_tilt'] = 62
    return S, COL, det, io, dict(spokes=14, style='spoke', rim=.72)


# ------------------------------------------------------------------ 新能源轿跑：溜背、冰川蓝、黑色全景玻璃车顶、隐藏门把手、贯穿尾灯
@car('car_evsedan')
def evsedan():
    P = dict(L=4.8, W=1.86, AXF=.92, WB=2.92, WR=.35, WW=.23, TRACK=1.6,
             zb=.16, zs=.28, zk=.36, zl=.56, zlb=.7, zcr=.82, zhf=.72, zhr=.92, zbelt=.95, zbelt_r=1.0, zrail=1.36, zroof=1.42,
             cowl=1.55, sail=1.72, a_top=2.25, b0=2.75, b1=2.82, c_glass=3.72, roof_end=3.25, deck=4.5,
             hw=[(0, .84), (.92, .93), (3.9, .93), (4.8, .86)], shoulder=.07, tumble=.14, rf=.5, rb=.35, p=2.5, ends=.3, ends_r=.08,
             lamp=(0, 9), front='closed', clad=False, tail=('cr', 0, 9), pillar_mat='frame', apillar_mat='frame',
             lower_grille=False, fog_vent=False, arch_gap=.05, hood_ridge=.01, roof_crown=.02)
    S = B.make(P)
    COL = dict(body='#9cc3da', body2='#9cc3da', roof='#2a3138', frame='#202326', rim='#3a3e43', trim='#c9ced2', dish=.06, **INT)
    COL.update(seat='#e8e4dc', seat2='#e8e4dc', ihead='#e8e4dc', itrim='#c9c4ba')
    def det(S_, q, M, *a):
        X = S.X
        SL.common_details(S, q, M, seams=[X['cowl'] + .06, (X['b0'] + X['b1']) / 2, X['c_glass'] - .05], handles=[], mirror_mat=M['body'])
        for sd in (1, -1):
            for x in (X['b0'] - .3, X['c_glass'] - .45):           # 隐藏式门把手：只一条细缝
                P_, N_ = SP.surf_pts(q, [(x - .07, q.belt_z(x) - .1), (x + .07, q.belt_z(x) - .1)], sd)
                if len(P_) > 1: K.ribbon(P_, N_, .012, M['black'], out=.002)
            P_, N_ = [], []
            for k in range(5): lat = sd * (.5 + k * .07); z = .72 + k * .012; P_.append(V((lat, q.end_y(z, True, lat), z))); N_.append(V((0, -1, 0)))
            K.ribbon(P_, N_, .03, M['head'], out=.02)                # 细长上挑的大灯
            yv = q.end_y(.46, True, sd * .7); box(sd * .7, yv + .01, .46, .04, .03, .12, M['frame'])
        SL.front_band(q, (-.45, .45), .38, .07, M['black'], out=.008)
        SL.front_band(q, (-.76, .76), .9, .03, M['tail'], front=False, out=.01, n=17)   # 贯穿尾灯
        SL.front_band(q, (-.6, .6), .4, .12, M['black'], front=False, out=.006)
    io = io_of(P, hip=.48); io['steer_tilt'] = 64
    return S, COL, det, io, dict(spokes=5, style='y', rim=.7)


# ------------------------------------------------------------------ 旅行车：奶油白、原木色腰线、长平顶载物舱、车顶行李架
@car('car_wagon')
def wagon():
    P = dict(L=4.8, W=1.84, AXF=.9, WB=2.8, WR=.34, WW=.22, TRACK=1.56,
             zb=.2, zs=.32, zk=.42, zl=.6, zlb=.78, zcr=.9, zhf=.86, zhr=1.0, zbelt=1.04, zbelt_r=1.08, zrail=1.58, zroof=1.64,
             cowl=1.45, sail=1.6, a_top=2.05, b0=2.55, b1=2.62, c0=3.5, c1=3.58, c_glass=4.45, roof_end=4.64, deck=4.75,
             hw=[(0, .86), (.9, .92), (4.0, .92), (4.8, .88)], shoulder=.05, tumble=.1, rf=.32, rb=.18, p=3.0, ends=.12, ends_r=.03,
             lamp=(.45, .5), front='grille', grille_lat=.42, upper_chrome=True, clad=False, tail=('cr', .14, .6), pillar_mat='frame', apillar_mat='frame',
             upper_bars=(.66, .7, .74, .78), fog_lat=.72, fog_z=.46, arch_gap=.05, hood_ridge=.012, roof_crown=.02, lower_grille=False)
    P['grille_rows'] = (4, 5)
    S = B.make(P)
    COL = dict(body='#ece0c6', body2='#ece0c6', roof='#ece0c6', frame='#2a2c2f', rim='#d9cdb2', trim='#c9ced2', grille_bar='#c9ced2', grille='#8e9499', accent='#b07a3c', dish=.05, **INT)   # 格栅浅灰（参考图是镀铬横条）
    COL.update(seat='#cdb894', seat2='#cdb894', ihead='#cdb894', itrim='#8a6d50')
    def det(S_, q, M, *a):
        X = S.X
        SL.common_details(S, q, M, seams=[X['cowl'] + .06, (X['b0'] + X['b1']) / 2, X['c0'] + .03], handles=[X['b0'] - .28, X['c0'] - .28])
        roof_rails(S, q, M, mat('c_rack', '#7a5634', .6), lat=.62, h=.08, cross=3)
        Mlow = mat('c_lower', '#8c7d6c', .7)
        for sd in (1, -1):
            P_, N_ = SP.surf_pts(q, [(x, S.WR + .1) for x in (S.AXF + S.WR + .1, S.AXF + S.WB / 2, S.AXF + S.WB - S.WR - .1)], sd)
            if len(P_) > 1: K.ribbon(P_, N_, .16, Mlow, out=.006)          # 灰褐下裙
        SL.front_band(q, (-.7, .7), .36, .12, Mlow, out=.008); SL.front_band(q, (-.7, .7), .4, .14, Mlow, front=False, out=.008)
    io = io_of(P)
    return S, COL, det, io, dict(spokes=6, style='spoke', rim=.66, bands=((lambda x: .82, lambda x: .87, 'accent'),))


# ------------------------------------------------------------------ 性能两厢：亮黄车身 + 黑车顶、蜂窝大格栅、宽轮眉、尾翼、四出排气、红卡钳
@car('car_hothatch')
def hothatch():
    P = dict(L=4.2, W=1.82, AXF=.8, WB=2.6, WR=.34, WW=.25, TRACK=1.6,
             zb=.15, zs=.26, zk=.35, zl=.55, zlb=.72, zcr=.84, zhf=.76, zhr=.96, zbelt=.98, zbelt_r=1.05, zrail=1.4, zroof=1.46,
             cowl=1.3, sail=1.45, a_top=1.95, b0=2.45, b1=2.52, c_glass=3.5, roof_end=3.94, deck=4.1,
             hw=[(0, .86), (.8, .93), (3.4, .93), (4.2, .88)], shoulder=.07, tumble=.15, rf=.45, rb=.3, p=2.6, ends=.24, ends_r=.06,
             lamp=(.42, .52), front='closed', clad=False, tail=('cr', .2, .56), pillar_mat='frame', apillar_mat='frame',
             lower_grille=False, fog_vent=False, arch_gap=.05, hood_ridge=.016, roof_crown=.03)
    S = B.make(P)
    COL = dict(body='#f0c21a', body2='#f0c21a', roof='#202326', frame='#202326', rim='#2a2c2f', trim='#2e3236', caliper='#d8332c', dish=.07, **INT)
    COL.update(seat='#2a2c30', seat2='#2a2c30', ihead='#d8332c', itrim='#3a3d42')
    def det(S_, q, M, *a):
        X = S.X
        SL.common_details(S, q, M, seams=[X['cowl'] + .06, (X['b0'] + X['b1']) / 2, X['c_glass'] - .05], handles=[X['b0'] - .26, X['c_glass'] - .28], mirror_mat=M['roof'])
        arch_flares(S, q, M, M['black'], w=.09, out=.018)
        P2.hex_grille(q, -.5, .5, .3, .58, .045, M['black'], out=.014)
        for sd in (1, -1):
            yv = q.end_y(.7, True, sd * .62); box(sd * .62, yv + .008, .7, .26, .02, .05, M['head'])
            P_, N_ = SP.surf_pts(q, [(x, S.WR + .06) for x in (S.AXF + S.WR + .14, S.AXF + S.WB / 2, S.AXF + S.WB - S.WR - .14)], sd)
            if len(P_) > 1: K.ribbon(P_, N_, .1, M['black'], out=.01)     # 侧裙
        # 尾翼（两根黑立柱 + 翼片）、黑色后扩散器、四出排气
        x = X['roof_end'] - .02; z = q.top_z(x)
        for sd in (1, -1): bar((sd * .45, q.Y(x - .05), z - .02), (sd * .45, q.Y(x + .05), z + .1), .04, .04, M['roof'])
        lib.bevel(M['roof'], .02); box(0, q.Y(x + .06), z + .1, 1.3, .22, .04, M['roof'])
        SL.front_band(q, (-.68, .68), .36, .16, M['black'], front=False, out=.008)
        for lat in (-.5, -.38, .38, .5): cyl(lat, q.end_y(.32, False, lat) - .06, .32, .045, .1, M['trim'], 14, axis='Y')
    io = io_of(P, hip=.47); io['steer_tilt'] = 62
    return S, COL, det, io, dict(spokes=6, style='y', rim=.7)


# ------------------------------------------------------------------ 硬派越野：方盒子、竖直前脸、圆大灯、外挂备胎、黑宽轮眉、粗纹越野胎
@car('car_offroad')
def offroad():
    def _fm(i, j, x, lat, z, r, X):
        if i in (r['sill'], r['rock']) and x < .3: return 'black'
        if i in (r['low'], r['lampb']) and x < .14 and lat < .52: return 'grille'
        return None
    P = dict(L=4.7, W=1.92, AXF=.85, WB=2.85, WR=.42, WW=.3, TRACK=1.64,
             zb=.34, zs=.48, zk=.58, zl=.8, zlb=.96, zcr=1.06, zhf=1.12, zhr=1.18, zbelt=1.22, zbelt_r=1.24, zrail=1.88, zroof=1.94,
             cowl=1.3, sail=1.42, a_top=1.64, b0=2.4, b1=2.48, c0=3.45, c1=3.55, c_glass=4.3, roof_end=4.6, deck=4.66,
             hw=[(0, .92), (.3, .96), (4.4, .96), (4.7, .94)], shoulder=.04, tumble=.06, rf=.14, rb=.1, p=4.0, ends=.03, ends_r=.02, rb_top=.04,
             lamp=(0, 9), front='closed', clad=True, tail=('cr', 0, 9), pillar_mat='frame', apillar_mat='frame', face_mat_extra=_fm,
             lower_grille=False, fog_vent=False, arch_gap=.06, hood_ridge=0, roof_crown=.01)
    S = B.make(P)
    COL = dict(body='#c8b086', body2='#c8b086', roof='#c8b086', frame='#25282b', rim='#2a2c2f', trim='#3a3d42', grille_bar='#2a2c2f', dish=.07, **INT)
    COL.update(seat='#3a3530', seat2='#3a3530', itrim='#4a443d')
    def det(S_, q, M, *a):
        X = S.X
        SL.common_details(S, q, M, seams=[X['cowl'] + .06, (X['b0'] + X['b1']) / 2, X['c0'] + .02], handles=[X['b0'] - .3, X['c0'] - .3], mirror_mat=M['body'], mirror_size=(.22, .12, .16))
        arch_flares(S, q, M, M['black'], w=.12, out=.03)
        P2.bars_on_front(q, (-.46, .46), (.84, .9, .96, 1.02), .026, M['black'], out=.03)
        for sd in (1, -1):                                         # 圆大灯：黑圈 + 白灯 + 发光环
            yv = q.end_y(.98, True, sd * .64); cyl(sd * .64, yv - .005, .98, .12, .03, M['black'], 18, axis='Y'); cyl(sd * .64, yv - .02, .98, .09, .02, M['head'], 18, axis='Y')
            P_, N_ = SP.surf_pts(q, [(x, S.WR + .12) for x in (S.AXF + .55, S.AXF + S.WB / 2, S.AXF + S.WB - .55)], sd)
            if P_: bar(P_[0] + V((sd * .12, 0, -.06)), P_[-1] + V((sd * .12, 0, -.06)), .14, .04, M['black'])   # 侧踏板
        box(0, q.end_y(.6, True, 0) - .1, .5, 1.9, .2, .26, M['black'])           # 黑色前保险杠 + 拖钩
        for sd in (1, -1): box(sd * .55, q.end_y(.6, True, 0) - .22, .55, .06, .06, .1, M['trim'])
        # 后面外挂备胎（黑胎 + 黑辋）+ 竖条尾灯
        yb = q.end_y(1.2, False, 0)
        cyl(0, yb, 1.2, .4, .26, mat('c_tire', '#26282b', .9), 22, axis='Y'); cyl(0, yb + .26, 1.2, .26, .02, M['frame'], 18, axis='Y')
        for sd in (1, -1): box(sd * .86, q.end_y(1.1, False, sd * .86) - .01, 1.1, .1, .03, .36, M['tail'])
        box(0, q.end_y(.6, False, 0) + .08, .5, 1.9, .16, .22, M['black'])
        roof_rails(S, q, M, M['black'], lat=.7, h=.05, cross=0)
    io = io_of(P, hip=.74); io['floor'] = .5; io['steer_tilt'] = 58
    return S, COL, det, io, dict(spokes=6, style='y', rim=.6)


# ------------------------------------------------------------------ 皮卡：双排座橙色、敞开货斗 + 黑色防滚架
@car('car_pickup')
def pickup():
    LT = 5.3
    P = dict(L=3.38, Lc=LT, W=1.88, AXF=.96, WB=3.16, WR=.38, WW=.26, TRACK=1.62,
             zb=.32, zs=.46, zk=.56, zl=.76, zlb=.94, zcr=1.06, zhf=1.06, zhr=1.18, zbelt=1.22, zbelt_r=1.24, zrail=1.82, zroof=1.88,
             cowl=1.4, sail=1.54, a_top=2.0, b0=2.5, b1=2.58, c_glass=3.18, roof_end=3.26, deck=3.36,
             hw=[(0, .88), (.96, .94), (3.38, .94)], shoulder=.05, tumble=.1, rf=.28, rb=.04, rb_top=.03, p=3.2, ends=.08, ends_r=.005,
             lamp=(.42, .52), front='grille', grille_lat=.44, upper_chrome=False, clad=False, tail=('cr', 0, 9), pillar_mat='frame', apillar_mat='frame',
             upper_bars=(.86, .92, .98, 1.04), fog_lat=.72, fog_z=.56, arch_gap=.06, hood_ridge=.015, roof_crown=.015, lower_grille=False, rear_lower='body')
    P['grille_rows'] = (4, 5)
    S = B.make(P)
    COL = dict(body='#e5742c', body2='#e5742c', roof='#e5742c', frame='#25282b', rim='#9aa0a6', trim='#3a3d42', grille_bar='#2e3236', dish=.06, **INT)
    def det(S_, q, M, *a):
        X = S.X; Y = q.Y
        SL.common_details(S, q, M, seams=[X['cowl'] + .06, (X['b0'] + X['b1']) / 2], handles=[X['b0'] - .28, X['c_glass'] - .3], mirror_mat=M['frame'], mirror_size=(.22, .12, .15))
        arch_flares(S, q, M, M['black'], w=.08, out=.016)
        Mb = M['body']; x0, x1 = 3.41, LT - .02; zt = 1.24; zbot = .5; hb = .94; axr = S.AXF + S.WB; tw = .09
        # 货斗（返修：和驾驶室连成一整车）：两侧斗壁和驾驶室一样宽、一样从门槛高度起，一直到窗沿高度；后轮在斗壁的轮拱里（和前轮一样大）
        lib.bevel(Mb, .025)
        for sd in (1, -1):
            xa, xb = (sd * hb - tw, sd * hb) if sd > 0 else (sd * hb, sd * hb + tw)
            SL.extrude_profile(SL.arch_profile(Y(x0), Y(x1), zbot, zt, [(Y(axr), S.WR + .1)], z_arch=S.WR), xa, xb, Mb)
            box(sd * (hb - tw / 2), Y((x0 + x1) / 2), zt, tw + .02, x1 - x0, .04, M['black'])                  # 斗沿黑色护条
            box(sd * .84, Y(x1) + .01, .92, .14, .03, .32, M['tail'])
            r_ = S.WR + .1 + .035; pts = [(axr - math.cos(math.pi * k / 12) * r_, S.WR + math.sin(math.pi * k / 12) * r_) for k in range(13)]   # 后轮拱黑轮眉（和前轮一样）
            bm_pts = [V((sd * (hb + .012), Y(x), z)) for x, z in pts]
            if len(bm_pts) > 1: K.ribbon(bm_pts, [V((sd, 0, 0))] * len(bm_pts), .08, M['black'], out=.0)
        box(0, Y(x1 - tw / 2), zbot, hb * 2, tw, zt - zbot, Mb); box(0, Y(x1) + .003, 1.0, .5, .01, .06, M['black'])   # 尾门（整块，和斗壁一样高）+ 把手
        box(0, Y(x0 + tw / 2), zbot + .3, hb * 2, tw, zt - zbot - .3, Mb)                                        # 前壁（贴着驾驶室后背）
        box(0, Y((x0 + x1) / 2), .86, hb * 2 - tw * 2, x1 - x0 - tw * 2, .04, M['black'])                        # 斗底（黑色内衬）
        for sd in (1, -1): box(sd * (hb - tw - .005), Y((x0 + x1) / 2), .9, .01, x1 - x0 - tw * 2, zt - .9, M['black'])   # 斗壁内侧（黑色内衬）
        box(0, Y((x0 + x1) / 2), .42, 1.1, x1 - x0, .1, M['frame'])                                              # 斗下面的大梁（缩在里面）
        box(0, Y(x1) + .05, .44, hb * 2 + .04, .14, .18, M['black'])                                             # 后保险杠
        # 防滚架（返修，照参考图）：贴着驾驶室后窗的一道弯管拱门，顶比车顶（1.88）略低；两根斜撑往后落在货斗前部的斗沿上
        from c4_moto import pipe
        xh, zh, lat, rc = x0 + .16, 1.78, .8, .16
        hoop = [(lat, Y(xh), zt), (lat, Y(xh), zh - rc)]
        hoop += [(lat - rc + rc * math.cos(math.pi / 2 * k / 4), Y(xh), zh - rc + rc * math.sin(math.pi / 2 * k / 4)) for k in range(1, 5)]
        hoop += [(-x_, y_, z_) for x_, y_, z_ in reversed(hoop)]
        pipe(hoop, .038, M['black'], 10)
        for sd in (1, -1):
            pipe([(sd * lat, Y(xh), zh - .26), (sd * (lat + .01), Y(xh + .62), zt + .02)], .032, M['black'], 10)   # 斜撑
            for xf in (xh, xh + .64): box(sd * lat, Y(xf), zt + .01, .1, .1, .02, M['black'])                          # 落脚板
        box(0, q.end_y(.6, True, 0) - .06, .48, 1.86, .14, .22, M['black'])
    io = io_of(P, hip=.7); io['floor'] = .48; io['rear_end'] = 3.2; io['steer_tilt'] = 58
    return S, COL, det, io, dict(spokes=6, style='y', rim=.62)


# ------------------------------------------------------------------ 中大型 SUV：高大方正、深灰车身、浅灰哑光大格栅、银色行李架和护板
@car('car_bigsuv')
def bigsuv():
    P = dict(L=5.0, W=1.96, AXF=1.0, WB=2.95, WR=.4, WW=.26, TRACK=1.68,
             zb=.25, zs=.38, zk=.48, zl=.7, zlb=.9, zcr=1.04, zhf=1.04, zhr=1.18, zbelt=1.2, zbelt_r=1.24, zrail=1.8, zroof=1.86,
             cowl=1.55, sail=1.7, a_top=2.15, b0=2.75, b1=2.83, c0=3.75, c1=3.85, c_glass=4.6, roof_end=4.86, deck=4.96,
             hw=[(0, .92), (1.0, .98), (4.2, .98), (5.0, .95)], shoulder=.05, tumble=.1, rf=.28, rb=.18, p=3.2, ends=.08, ends_r=.03,
             lamp=(.42, .56), front='grille', grille_lat=.5, upper_chrome=False, clad=True, tail=('cr', .14, .55), pillar_mat='frame', apillar_mat='frame',
             upper_bars=(.76, .82, .88, .94, 1.0), fog_lat=.74, fog_z=.56, arch_gap=.06, hood_ridge=.016, roof_crown=.02, lower_grille=False)
    P['grille_rows'] = (4, 5)
    S = B.make(P)
    COL = dict(body='#46494e', body2='#46494e', roof='#46494e', frame='#25282b', rim='#9aa0a6', trim='#b4b9bd', grille_bar='#b4b9bd', dish=.06, **INT)
    COL.update(seat='#8a7a68', seat2='#8a7a68', ihead='#8a7a68')
    def det(S_, q, M, *a):
        X = S.X
        SL.common_details(S, q, M, seams=[X['cowl'] + .06, (X['b0'] + X['b1']) / 2, X['c0'] + .03], handles=[X['b0'] - .3, X['c0'] - .3], handle_mat=M['trim'], mirror_size=(.24, .12, .15))
        P2.bars_on_front(q, (-.5, .5), (.76, .82, .88, .94, 1.0), .03, M['trim'], out=.032)
        SL.front_band(q, (-.6, .6), .42, .1, M['trim'], out=.012); SL.front_band(q, (-.6, .6), .46, .1, M['trim'], front=False, out=.012)
        roof_rails(S, q, M, M['trim'], lat=.66, h=.07, cross=0)
        for sd in (1, -1):
            yv = q.end_y(.94, True, sd * .7); box(sd * .7, yv + .008, .94, .28, .02, .05, M['head'])
            P_, N_ = SP.surf_pts(q, [(x, S.WR + .14) for x in (S.AXF + .6, S.AXF + S.WB / 2, S.AXF + S.WB - .6)], sd)
            if len(P_) > 1: K.ribbon(P_, N_, .04, M['trim'], out=.02)
        SL.front_band(q, (-.6, .6), 1.08, .03, M['tail'], front=False, out=.01)
    io = io_of(P, hip=.64); io['floor'] = .42; io['steer_tilt'] = 60
    return S, COL, det, io, dict(spokes=10, style='spoke', rim=.66)


# ------------------------------------------------------------------ 小型 SUV：樱花粉 + 白车顶、黑轮眉下护板、银色护板、银行李架
@car('car_mini_suv')
def mini_suv():
    P = dict(L=4.2, W=1.8, AXF=.82, WB=2.6, WR=.35, WW=.22, TRACK=1.56,
             zb=.22, zs=.34, zk=.44, zl=.64, zlb=.82, zcr=.94, zhf=.92, zhr=1.06, zbelt=1.08, zbelt_r=1.12, zrail=1.6, zroof=1.66,
             cowl=1.3, sail=1.44, a_top=1.9, b0=2.4, b1=2.48, c_glass=3.75, roof_end=4.02, deck=4.14,
             hw=[(0, .84), (.82, .9), (3.5, .9), (4.2, .86)], shoulder=.05, tumble=.12, rf=.42, rb=.3, p=2.6, ends=.18, ends_r=.05,
             lamp=(.42, .5), front='closed', clad=True, tail=('cr', .2, .55), pillar_mat='frame', apillar_mat='frame',
             lower_grille=False, fog_vent=False, arch_gap=.05, hood_ridge=.012, roof_crown=.03)
    S = B.make(P)
    COL = dict(body='#eba6b6', body2='#eba6b6', roof='#f2efe9', frame='#26292c', rim='#b8bec4', trim='#c9ced2', dish=.05, **INT)
    COL.update(seat='#d8cfc4', seat2='#d8cfc4', ihead='#e8a6b4', itrim='#d8cfc4')
    def det(S_, q, M, *a):
        X = S.X
        SL.common_details(S, q, M, seams=[X['cowl'] + .06, (X['b0'] + X['b1']) / 2, X['c_glass'] - .05], handles=[X['b0'] - .26, X['c_glass'] - .3], mirror_mat=M['roof'])
        arch_flares(S, q, M, M['black'], w=.08, out=.016)
        P2.hex_grille(q, -.32, .32, .66, .78, .04, M['black'], out=.012)
        SL.front_band(q, (-.5, .5), .4, .1, M['trim'], out=.012); SL.front_band(q, (-.5, .5), .44, .1, M['trim'], front=False, out=.012)
        roof_rails(S, q, M, M['trim'], lat=.6, h=.07)
        for sd in (1, -1):
            yv = q.end_y(.86, True, sd * .62); cyl(sd * .62, yv - .005, .86, .09, .02, M['black'], 16, axis='Y'); cyl(sd * .62, yv - .02, .86, .07, .02, M['head'], 16, axis='Y')
    io = io_of(P, hip=.58)
    return S, COL, det, io, dict(spokes=10, style='spoke', rim=.66)


# ------------------------------------------------------------------ 复古小圆车：两门、天蓝 + 白圆顶、圆大灯、椭圆格栅、奶白小保险杠
@car('car_retro')
def retro():
    P = dict(L=3.7, W=1.66, AXF=.62, WB=2.4, WR=.3, WW=.2, TRACK=1.42,
             zb=.18, zs=.3, zk=.4, zl=.6, zlb=.74, zcr=.84, zhf=.84, zhr=.94, zbelt=.98, zbelt_r=1.0, zrail=1.42, zroof=1.54,
             cowl=1.0, sail=1.12, a_top=1.42, b0=2.25, b1=2.32, c_glass=2.95, roof_end=3.15, deck=3.5,
             hw=[(0, .74), (.62, .82), (3.0, .82), (3.7, .76)], shoulder=.06, tumble=.14, rf=.62, rb=.55, p=2.0, ends=.2, ends_r=.2,
             lamp=(0, 9), front='closed', clad=False, tail=('cr', 0, 9), pillar_mat='frame', apillar_mat='frame',
             lower_grille=False, fog_vent=False, arch_gap=.05, hood_ridge=.02, roof_crown=.07)
    S = B.make(P)
    COL = dict(body='#9fcbe6', body2='#9fcbe6', roof='#f2efe6', frame='#2a2c2f', rim='#efe6d2', trim='#efe6d2', dish=.04, **INT)
    COL.update(seat='#e8dcc4', seat2='#e8dcc4', ihead='#e8dcc4', itrim='#e8dcc4', dash='#9fcbe6')
    def det(S_, q, M, *a):
        X = S.X
        SL.common_details(S, q, M, seams=[X['cowl'] + .08, X['c_glass'] - .3], handles=[X['c_glass'] - .45], handle_mat=M['trim'], mirror_mat=M['trim'], mirror_size=(.12, .1, .1))
        Mc = M['trim']
        for sd in (1, -1):
            yv = q.end_y(.76, True, sd * .48); cyl(sd * .48, yv - .01, .76, .13, .04, Mc, 20, axis='Y'); cyl(sd * .48, yv - .04, .76, .105, .02, M['head'], 20, axis='Y')   # 圆大灯
            cyl(sd * .7, q.end_y(.56, True, sd * .7) - .02, .56, .04, .02, mat('c_amber', '#f0a030', .3, 0, 1.0, lit=True), 12, axis='Y')
            cyl(sd * .6, q.end_y(.74, False, sd * .6) + .01, .74, .07, .02, M['tail'], 14, axis='Y')
        P2.superellipsoid((0, q.end_y(.55, True, 0) + .01, .55), (.28, .04, .1), .5, Mc, 16, 8)                 # 椭圆格栅框
        P2.bars_on_front(q, (-.24, .24), (.5, .54, .58, .62), .012, M['frame'], out=.04)
        for front in (True, False):                                                                            # 奶白小保险杠（带两个护角）
            SL.front_band(q, (-.74, .74), .38, .08, Mc, front=front, out=.04, n=15)
            for sd in (1, -1): box(sd * .4, q.end_y(.42, front, sd * .4) + (-.06 if front else .06), .3, .06, .06, .2, Mc)
    io = io_of(P, two_door=True, hip=.5); io['rear_x'] = io['seat_x'] + .8; io['rear_end'] = 3.0
    return S, COL, det, io, dict(spokes=12, style='spoke', rim=.62)


if __name__ == '__main__':
    for k in (lib.ARGS or list(CARS)):
        S, COL, det, io, kw = CARS[k]()
        SP.build(k, S, COL, inner=io, det=det, spokes=kw['spokes'], style=kw['style'], rim=kw['rim'], bands=kw.get('bands', ()))
