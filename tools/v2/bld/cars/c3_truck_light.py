# 小货车 truck_light（街上车流，2026-11-30）：城市轻型平板小货车，单排蓝色平头驾驶室（第一批厢式货车的车头笼子改），蓝色栏板货斗（横筋），
# 驾驶室后面一道护栏架，黑色底盘大梁 + 红白反光侧护栏，黑色前保险杠 + 横格栅 + 方形大灯 + 琥珀转向灯
# 参考：参考图/汽车/truck_light_前.png、_后.png；车长 5.0 米
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
from mathutils import Vector
import s2_box as B

LT = 5.0
def _fm(i, j, x, lat, z, r, X):
    if i in (r['sill'], r['rock']) and x < .35: return 'black'
    if i in (r['low'], r['lampb']) and x < .3 and lat > .52: return 'lamp'
    if i in (r['low'], r['lampb']) and x < .14 and lat <= .52: return 'grille'
    return None
P = dict(L=1.78, Lc=LT, W=1.8, AXF=.98, WB=2.8, WR=.38, WW=.2, TRACK=1.5,
         zb=.5, zs=.6, zk=.68, zl=.88, zlb=1.02, zcr=1.16, zhf=1.22, zhr=1.25, zbelt=1.28, zbelt_r=1.32, zrail=1.93, zroof=2.0,
         cowl=.1, sail=.3, a_top=.52, b0=1.36, b1=1.43, c_glass=1.53, roof_end=1.7, deck=1.76,
         hw=[(0, .85), (.3, .9), (1.78, .9)], shoulder=.03, tumble=.035, rf=.2, rb=.06, rb_top=.04, p=3.2, ends=.04, ends_r=.01,
         lamp=(0, 9), front='closed', upper_chrome=False, clad=False, tail=('cr', 0, 9), rear_lower='black',
         lower_grille=False, fog_vent=False, face_mat_extra=_fm, arch_gap=.05, hood_ridge=0, roof_crown=.01)
S = B.make(P)
import bpy, lib
from lib import mat, box, cyl, bar
import cage as K
import sedan_parts as SP
import parts2 as P2
import street_lib as SL

KEY = 'truck_light'
COL = dict(body='#2d6bc9', body2='#2d6bc9', roof='#2d6bc9', frame='#25282b', rim='#c8c4b8', trim='#c9ced2', dish=.05)


def det(S_, q, M):
    X = S.X; Y = q.Y
    Mbed = mat('c_bed', '#2d6bc9', .5); Mrib = mat('c_bedrib', '#2a62b8', .5); Mred = mat('c_reflect', '#d8332c', .4); Mwht = mat('c_reflect2', '#eeeeea', .4)
    for m in (Mbed, Mrib, Mred, Mwht): lib.bevel(m, 0)
    for sd in (1, -1):
        P_, N_ = SP.surf_pts(q, [(X['b0'] - .02, z) for z in (.75, 1.0, q.belt_z(X['b0']) - .03)], sd)
        if len(P_) > 1: K.ribbon(P_, N_, .008, M['black'], out=.002)
        p, n = q.on_surface(X['b0'] - .2, 1.15, sd, 0)
        if p is not None: P2.door_handle(p, n, sd, M['frame'], M['black'], .12)
        x = X['sail'] - .05; p, n = q.on_surface(x, q.belt_z(x) + .05, sd, 0)
        if p is not None:
            bar(p, p + Vector((sd * .16, -.04, .1)), .03, .03, M['frame']); box(p.x + sd * .2, p.y - .04, p.z + .02, .09, .06, .28, M['frame'])
    zc = q.belt_z(X['cowl']) + .02
    for lat in (-.05, .5): bar((lat, Y(X['cowl'] + .03), zc), (lat - .55, Y(X['cowl'] + .05), zc + .1), .025, .012, M['black'])
    P2.bars_on_front(q, (-.48, .48), (.92, .97, 1.02), .016, M['black'], out=.03)
    for sd in (1, -1):
        yv = q.end_y(.98, True, sd * .82); box(sd * .82, yv - .004, .92, .06, .02, .14, mat('c_amber', '#f0a030', .3, 0, 1.0, lit=True))
        yv = q.end_y(.66, True, sd * .7); cyl(sd * .7, yv + .004, .66, .045, .02, M['lens'], 10, axis='Y')
    # ---------------- 底盘 + 货斗 ----------------
    x0, x1 = 1.84, LT - .04; z0 = 1.0; hb = .9; hs = .42
    for sd in (1, -1): box(sd * .4, Y((x0 + x1) / 2 - .3), .7, .1, x1 - x0 + .8, .16, M['frame'])          # 大梁
    box(0, Y((x0 + x1) / 2), z0 - .1, hb * 2, x1 - x0, .1, M['frame'])                                     # 货斗底横梁
    box(0, Y((x0 + x1) / 2), z0, hb * 2, x1 - x0, .06, Mbed)                                                # 货斗底板
    for sd in (1, -1):                                                                                       # 两侧栏板 + 横筋
        box(sd * (hb - .02), Y((x0 + x1) / 2), z0, .04, x1 - x0, hs, Mbed)
        for z in (z0 + .14, z0 + .28): box(sd * (hb + .002), Y((x0 + x1) / 2), z, .02, x1 - x0 - .06, .04, Mrib)
        for k in range(4): box(sd * (hb + .004), Y(x0 + .05 + k * (x1 - x0 - .1) / 3), z0, .02, .06, hs, Mrib)
    box(0, Y(x1 - .02), z0, hb * 2, .04, hs, Mbed); box(0, Y(x1) + .002, z0 + .2, hb * 2 - .06, .02, .04, Mrib)   # 后栏板
    box(0, Y(x0 + .02), z0, hb * 2, .04, hs + .1, Mbed)                                                      # 前栏板
    # 驾驶室后面的护栏架（蓝管）
    for sd in (1, -1): bar((sd * .82, Y(x0 + .06), z0 + .5), (sd * .82, Y(x0 + .06), 2.12), .06, .06, Mbed)
    bar((-.82, Y(x0 + .06), 2.12), (.82, Y(x0 + .06), 2.12), .06, .06, Mbed)
    # 红白反光侧护栏（两根横杆，前后轮之间）
    axr = S.AXF + S.WB
    for sd in (1, -1):
        for z in (.62, .82):
            n = 6; a, b = 1.84, axr - S.WR - .15
            for k in range(n): box(sd * (hb - .06), Y(a + (k + .5) * (b - a) / n), z, .04, (b - a) / n, .07, Mred if k % 2 else Mwht)
        box(sd * .82, Y(x1) + .01, .8, .14, .02, .12, M['tail']); box(sd * .62, Y(x1) + .01, .8, .1, .02, .12, mat('c_amber', '#f0a030', .3, 0, 1.0, lit=True))
    box(0, Y(x1 - .1), .6, hb * 2 - .2, .1, .12, M['frame'])                                                 # 后防护杠


if __name__ == '__main__':
    SL.build_car(KEY, S, COL, det, spokes=6, style='steel', rim=.6)
    SL.finish(KEY, target=5500, lo=2000)
