# 厢式货车（第二版外壳，2026-11-30）：平头蓝色驾驶室（细分笼子）+ 白色圆角货厢（顶上一道道加强筋、侧拉门、红白反光条、后双开门带窗）+ 黑色底盘
# 参考：参考图/汽车/car_van_前.png、_后.png；整车 4.8 米，驾驶室 1.75 米
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
from mathutils import Vector
import s2_box as B

LT = 4.62
def _fm(i, j, x, lat, z, r, X):
    if i in (r['sill'], r['rock']) and x < .35: return 'black'                       # 前保险杠（黑）
    if i in (r['low'], r['lampb']) and x < .3 and lat > .5: return 'lamp'             # 方形大灯（两角）
    if i in (r['low'], r['lampb']) and x < .14 and lat <= .5: return 'grille'          # 两灯之间的横格栅
    return None
P = dict(L=1.75, Lc=LT, W=1.86, AXF=.66, WB=2.86, WR=.25, WW=.19, TRACK=1.5,      # 驾驶室比第一版宽 12 厘米、高 13 厘米（照参考图）
         zb=.46, zs=.55, zk=.62, zl=.82, zlb=.95, zcr=1.1, zhf=1.16, zhr=1.19, zbelt=1.22, zbelt_r=1.26, zrail=2.08, zroof=2.15,
         cowl=.1, sail=.3, a_top=.54, b0=1.33, b1=1.4, c_glass=1.5, roof_end=1.68, deck=1.73,
         hw=[(0, .88), (.3, .93), (1.75, .93)], shoulder=.03, tumble=.035, rf=.2, rb=.06, rb_top=.04, p=3.2, ends=.04, ends_r=.01,
         lamp=(0, 9), front='closed', upper_chrome=False, clad=False, tail=('cr', 0, 9), rear_lower='black',
         lower_grille=False, fog_vent=False, face_mat_extra=_fm, arch_gap=.04, hood_ridge=0, roof_crown=.01)
S = B.make(P)
import bpy, lib
from lib import mat, box, cyl, bar
import cage as K
import sedan_parts as SP
import parts2 as P2

REF = KEY = 'car_van'
COL = dict(body='#2f3f99', body2='#2f3f99', roof='#2f3f99', frame='#25282b', rim='#a9afb5', hub='#a9b0b6', trim='#c9ced2', dish=.04,
           seat='#4a4e55', seat2='#4a4e55', dash='#2c2f33', itrim='#5c6168', ihead='#3e4248', headliner='#cfd2d6')


def det(S_, q, M, sign=False, police=False):
    X = S.X; Y = q.Y
    Mbox = mat('c_box', '#d6d8d6', .55); Mrib = mat('c_boxrib', '#c4c7c6', .5); Mred = mat('c_reflect', '#d8332c', .4); Mwht = mat('c_reflect2', '#eeeeea', .4)
    for sd in (1, -1):
        # 车门缝 + 门把手 + 大后视镜（黑臂）
        for pth in ([(X['cowl'] + .25, z) for z in (.6, .8, 1.0, q.belt_z(X['cowl'] + .25) - .03)],
                    [(X['b0'] - .02, z) for z in (.6, .8, 1.0, q.belt_z(X['b0']) - .03)]):
            P_, N_ = SP.surf_pts(q, pth, sd)
            if len(P_) > 1: K.ribbon(P_, N_, .008, M['black'], out=.002)
        p, n = q.on_surface(X['b0'] - .2, 1.05, sd, 0)
        if p is not None: P2.door_handle(p, n, sd, M['frame'], M['black'], .12)
        x = X['sail'] - .05; p, n = q.on_surface(x, q.belt_z(x) + .05, sd, 0)
        if p is not None:
            bar(p, p + Vector((sd * .16, -.04, .1)), .03, .03, M['frame'])
            box(p.x + sd * .2, p.y - .04, p.z + .02, .09, .06, .26, M['frame'])
            box(p.x + sd * .2, p.y - .005, p.z + .04, .07, .01, .22, M['black'])
    # 雨刮 + 前保险杠里一道横槽
    zc = q.belt_z(X['cowl']) + .02
    for lat in (-.05, .5): bar((lat, Y(X['cowl'] + .03), zc), (lat - .55, Y(X['cowl'] + .05), zc + .1), .025, .012, M['black'])
    P2.bars_on_front(q, (-.46, .46), (.86, .9, .94, .98), .014, M['black'], out=.03)   # 格栅横条
    for sd in (1, -1):                                                    # 大灯外侧琥珀色转向灯 + 下保险杠雾灯
        yv = q.end_y(.9, True, sd * .86); box(sd * .86, yv - .004, .84, .05, .02, .12, mat('c_amber', '#f0a030', .3, 0, 1.0, lit=True))
        yv = q.end_y(.68, True, sd * .7); cyl(sd * .7, yv + .004, .68, .045, .02, M['lens'], 14, axis='Y')
    # ---------------- 货厢：圆角盒 + 顶筋 + 侧拉门 + 反光条 + 后门 ----------------
    x0, x1 = 1.77, LT - .02; z0, z1 = .8, 2.3; hwb = .93          # 货厢贴着驾驶室后背、坐在底盘大梁上
    lib.bevel(Mbox, .06); box(0, Y((x0 + x1) / 2), z0, hwb * 2, x1 - x0, z1 - z0, Mbox)
    n = 9
    for k in range(n):                                                     # 顶上横向加强筋（往里收，不出货厢）
        xx = x0 + .18 + k * (x1 - x0 - .36) / (n - 1); box(0, Y(xx), z1 - .005, hwb * 2 - .12, .05, .025, Mrib)
    for sd in (1, -1):
        X0 = sd * (hwb + .002)
        # 侧拉门框（深色细线）+ 门把手 + 导轨
        for (xa, za, xb, zb_) in ((2.7, .95, 2.7, 2.18), (3.7, .95, 3.7, 2.18), (2.7, 2.18, 3.7, 2.18), (2.7, .95, 3.7, .95)):
            K.ribbon([Vector((X0, Y(xa), za)), Vector((X0, Y(xb), zb_))], [Vector((sd, 0, 0))] * 2, .012, M['black'], out=.002)
        box(X0 + sd * .01, Y(3.6), 1.45, .02, .03, .14, M['frame'])
        box(X0 + sd * .01, Y(3.2), 2.22, .02, 1.2, .03, Mrib)
        # 红白反光条（下沿）
        for k in range(13):
            xx = x0 + .15 + k * .2; box(X0 + sd * .004, Y(xx), .88, .008, .19, .05, Mred if k % 2 else Mwht)
        # 底盘大梁 + 侧护栏
        box(sd * .42, Y((x0 + x1) / 2 - .1), .64, .1, x1 - x0 - .4, .14, M['frame'])      # 大梁：缩在货厢底下，不外露
        # 尾灯：货厢后下角竖条
        box(sd * .82, Y(x1) + .005, .92, .1, .02, .32, M['tail'])
        # 货厢下的深灰侧护板（参考图：货厢底下一整条，后轮处留出轮拱）——货厢不再「悬着」
        Msk = mat('c_skirt', '#3a3d42', .7); axr = S.AXF + S.WB; rw = S.WR + .1
        for xa, xb in ((x0 + .02, axr - rw), (axr + rw, x1 - .02)):
            box(sd * (hwb - .04), Y((xa + xb) / 2), .46, .05, xb - xa, .35, Msk)
        box(sd * (hwb - .04), Y(axr), .46 + rw * 2 - .02, .05, rw * 2, .35 - rw * 2 + .02 + .1, Msk)
    # 后门：中缝 + 两个把手 + 左门上一块深色窗 + 车牌位
    yb = Y(x1) + .002
    K.ribbon([Vector((0, yb, .86)), Vector((0, yb, 2.26))], [Vector((0, 1, 0))] * 2, .012, M['black'], out=.002)
    for lt in (-.08, .08): box(lt, yb + .01, 1.4, .03, .02, .15, M['frame'])
    box(-.48, yb + .004, 1.5, .6, .01, .5, M['black'])
    box(0, yb + .005, .9, .36, .01, .12, M['frame'])
    box(0, Y(x1 - .08), .5, hwb * 2 - .1, .12, .14, M['frame'])           # 后保险杠（货厢下沿底下）
    box(0, yb + .003, 2.24, .28, .01, .05, M['tail'])                      # 高位刹车灯


if __name__ == '__main__':
    io = dict(seat_x=1.05, hip=.86, floor=.62, rear=False, lat=.42, dash_x=.4, dash_z=1.18, steer_r=.2, steer_tilt=40, rear_end=1.65, doors=[(.4, 1.36)])
    SP.build(KEY, S, COL, spokes=6, style='steel', rim=.66, inner=io, det=det)
