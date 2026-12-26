# 兰博基尼式 V12 超跑（生图建模 2026-12-11，总策划：兰博基尼精修，替换 Codex 的方块程序车）
# 外壳：s2_lambo.py（楔形笼子）；这里加细节：Y 形大灯 / 尾灯、车头两侧大进气口格栅、前铲、侧面进气口、后视镜、门缝、
#   发动机舱百叶、固定尾翼、四出排气、扩散器、雨刮；车里座椅、仪表台、方向盘（carlib.interior）
# 跑法：blender -b -P tools/v2/bld/cars/c2_lambo.py → assets/cars/car_lambo.glb；再跑 doors.py -- car_lambo 拆出剪刀门 door_fl / door_fr
# 不贴官方车标
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import bpy, bmesh
from mathutils import Vector
import lib
from lib import mat, box, cyl, bar
import cage as K
import s2_lambo as S
import sedan_parts as P
import parts2 as P2

KEY = 'car_lambo'
COL = dict(body='#e47923', roof='#e47923', frame='#1b1d20', rim='#2e3134', hub='#3a3d41', dish=.06, caliper='#e9c23c', seat='#1f2124', seat2='#c9842f', dash='#1d1f22',
           grille='#17181a', grille_bar='#3c4045', itrim='#26282b', ihead='#1f2124', headliner='#26282b', trim='#7d8388', glass='#5f7a86', head='#f4f7ff', tail='#ff3b2f')


def top_pt(q, x, lat, out=.004):
    h = q.bvh.ray_cast(Vector((lat, q.Y(x), 5)), Vector((0, 0, -1)))
    if h[0] is None: return None, None
    return h[0] + h[1] * out, h[1]


def top_path(q, pts, out=.004):
    P_, N_ = [], []
    for x, lat in pts:
        p, n = top_pt(q, x, lat, out)
        if p is not None: P_.append(p); N_.append(n)
    return P_, N_


def rear_path(q, pts, out=.006):
    """车尾立面上的一串点 (lat, z)"""
    P_, N_ = [], []
    for lat, z in pts:
        y = q.end_y(z, False, lat); P_.append(Vector((lat, y + out, z))); N_.append(Vector((0, 1, 0)))
    return P_, N_


def det(S_, q, M, sign=False, police=False):
    X = S.X; Y = q.Y
    lib.bevel(M['black'], 0)
    for sd in (1, -1):
        # Y 形大灯：车头上表面两角，先一块深色灯罩，再三条发光细带拼成 Y
        P_, N_ = top_path(q, [(.12, sd * .66), (.28, sd * .76), (.48, sd * .78), (.66, sd * .7)], .003)
        if len(P_) > 1: K.ribbon(P_, N_, .2, M['lamp'], out=.003)
        for path in ([(.6, sd * .7), (.4, sd * .78)], [(.4, sd * .78), (.18, sd * .66)], [(.4, sd * .78), (.22, sd * .88)]):
            P_, N_ = top_path(q, path, .003)
            if len(P_) > 1: K.ribbon(P_, N_, .04, M['head'], out=.007)
        # 车头两侧大进气口：三根横格栅
        for z in (.2, .25):
            P_, N_ = [], []
            for lat in (.5, .62, .74):
                y = q.end_y(z, True, sd * lat); P_.append(Vector((sd * lat, y - .01, z))); N_.append(Vector((0, -1, 0)))
            K.ribbon(P_, N_, .018, M['trim2'], out=.01)
        # 门缝：门前沿（A 柱下）、门后沿（侧窗后）
        for pth in ([(X['cowl'] + .06, z) for z in (.26, .4, .55, q.belt_z(X['cowl'] + .06) - .02)],
                    [(X['b0'] + .02, z) for z in (.27, .42, .6, q.belt_z(X['b0']) - .02)]):
            P_, N_ = P.surf_pts(q, pth, sd)
            if len(P_) > 1: K.ribbon(P_, N_, .007, M['black'], out=.002)
        # 侧面进气口：车门后面、后轮前面，一排黑色竖片，上面一道深色唇
        for k in range(7):
            x = X['b0'] + .1 + k * .065
            P_, N_ = P.surf_pts(q, [(x, z) for z in (.42, .52, .62, .7)], sd)
            if len(P_) > 1: K.ribbon(P_, N_, .05, M['grille'], out=.004)
        P_, N_ = P.surf_pts(q, [(X['b0'] + .06, .72), (X['b0'] + .3, .74), (X['b0'] + .54, .75)], sd)
        if len(P_) > 1: K.ribbon(P_, N_, .03, M['black'], out=.012)
        # 肩上的进气口：后翼子板顶上一条斜的黑口
        P_, N_ = top_path(q, [(3.2, sd * .82), (3.4, sd * .86), (3.6, sd * .84)], .003)
        if len(P_) > 1: K.ribbon(P_, N_, .09, M['grille'], out=.004)
        # 后视镜：车身色小镜壳
        x = X['sail'] + .04; z = q.belt_z(x) + .02; p, n = q.on_surface(x, z, sd, 0)
        if p is not None: P2.mirror(p, sd, M['body'], M['frame'], M['black'], (.17, .09, .09))
        # Y 形尾灯：车尾立面两侧
        for path in ([(sd * .44, .56), (sd * .64, .57)], [(sd * .64, .57), (sd * .84, .63)], [(sd * .64, .57), (sd * .84, .5)]):
            P_, N_ = rear_path(q, path, .006)
            K.ribbon(P_, N_, .03, M['tail'], out=.004)
        P_, N_ = rear_path(q, [(sd * .42, .57), (sd * .9, .57)], .003)
        K.ribbon(P_, N_, .17, M['black'], out=.002)
        # 排气：车尾中间下方一组四根
        for lat in (.08, .22):
            ze = .3; yv = q.end_y(ze, False, sd * lat)
            cyl(sd * lat, yv - .04, ze, .045, .14, M['trim'], 16, axis='Y'); cyl(sd * lat, yv + .03, ze, .034, .012, M['black'], 16, axis='Y')
    # 车头中间：前铲
    P2.splitter(q, .86, .15, .09, M['black'])
    # 车尾：一整条黑色格栅带 + 扩散器竖片
    P_, N_ = rear_path(q, [(-.85, .42), (0, .42), (.85, .42)], .003)
    K.ribbon(P_, N_, .12, M['grille'], out=.002)
    for lat in (-.6, -.36, .36, .6):
        y = q.end_y(.2, False, lat); box(lat, y - .1, .19, .02, .3, .12, M['black'])
    # 发动机舱：玻璃上压四条横百叶
    for x in (3.42, 3.56, 3.7, 3.84):
        P_, N_ = top_path(q, [(x, -.42), (x, 0), (x, .42)], .004)
        if len(P_) > 1: K.ribbon(P_, N_, .045, M['black'], out=.006)
    # 固定尾翼：两根立柱 + 一片翼面 + 两块端板
    xs = 4.42; zt = q.top_z(xs, .5); zw = zt + .15
    # box 的 z 是底面标高。支柱四角分别向车壳内插入 18 mm，顶端埋入厚 30 mm 的翼面约 14 mm。
    post_top = round(zw + .014, 3)
    for lat in (-.5, .5):
        for vertex in bmesh.ops.create_cube(lib.bm_of(M['black']), size=1)['verts']:
            dx, dy, dz = vertex.co
            u, station = lat + .04 * dx, xs + .1 * dy
            height = post_top if dz > 0 else q.top_z(station, u) - .018
            vertex.co = (u, Y(station), height)
    box(0, Y(xs + .02), zw, 1.78, .28, .03, M['black'])
    for lat in (-.9, .9):
        box(lat, Y(xs + .02), zw - .02, .02, .3, .09, M['black'])
    # 雨刮（一根）
    zc = q.belt_z(X['cowl']) + .02
    bar((.35, Y(X['cowl'] + .08), zc), (-.35, Y(X['cowl'] + .14), zc + .04), .022, .01, M['black'])


if __name__ == '__main__':
    io = dict(seat_x=2.62, hip=.26, floor=.14, rear=False, lat=.38,   # 12-11 修：原来头枕顶出车顶，座椅放低、往前、往里
               dash_x=1.98, steer_r=.17, steer_tilt=70, rear_end=3.2, doors=[(1.68, 3.0)])
    P.build(KEY, S, COL, spokes=10, style='multi', rim=.8, inner=io, det=det, tail_outline=False)
