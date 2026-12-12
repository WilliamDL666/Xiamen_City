# 车库其余车型精修 · 第①批私家车（生图建模 2026-12-13，总策划：照 v736 / v738 兰博基尼、宋 PLUS 的标准把剩下的车重做）
# 通用建模脚本：车身用 s2_box 参数化笼子，每款的尺寸、配色、灯 / 格栅 / 尾灯样式、附件都写在 c7_spec.py
# 跑法（一次一台）：blender -b -P tools/v2/bld/cars/c7_car.py -- car_sedan   → assets/cars/car_sedan.glb
#   再跑 doors.py -- car_sedan 拆门（门的轮廓也从 c7_spec 来）
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
from mathutils import Vector
import s2_box as B
import bpy, lib
from lib import mat, box, cyl, bar
import cage as K
import sedan_parts as SP
import parts2 as P2
import street_lib as SL
import carlib as C
import slim
import c7_spec as CS


def ribbon_front(q, lats, z, h, m, front=True, out=.012, rise=0.0, n=9):
    """车头 / 车尾表面一条横带：lats=(内, 外)（只画一侧，配合 sd），rise = 外端抬高"""
    P_, N_ = [], []
    for k in range(n):
        t = k / (n - 1); lat = lats[0] + (lats[1] - lats[0]) * t; zz = z + rise * t * t
        y = q.end_y(zz, front, lat); P_.append(Vector((lat, y + (-.004 if front else .004), zz))); N_.append(Vector((0, -1 if front else 1, 0)))
    K.ribbon(P_, N_, h, m, out=out)
    return P_


def vslat(q, lat, z0, z1, w, m, front=True, out=.02, n=6):
    """车头表面一根竖条（竖格栅、竖尾灯）"""
    P_, N_ = [], []
    for k in range(n):
        z = z0 + (z1 - z0) * k / (n - 1); y = q.end_y(z, front, lat); P_.append(Vector((lat, y, z))); N_.append(Vector((0, -1 if front else 1, 0)))
    K.ribbon(P_, N_, w, m, out=out)


def round_lamp(q, lat, z, r, M, front=True, ring=True):
    yv = q.end_y(z, front, lat); s = -1 if front else 1
    if ring: cyl(lat, yv + s * .012, z, r + .016, .02, M['chrome'], 22, axis='Y')
    cyl(lat, yv + s * .02, z, r, .014, M['head'] if front else M['tail'], 22, axis='Y')
    cyl(lat, yv + s * .028, z, r * .55, .01, M['lens'] if front else M['tail'], 16, axis='Y')


def details(S, q, M, P, D):
    X = S.X; Y = q.Y; L = P['L']; W2 = P['W'] / 2
    M['chrome'] = mat('c_chrome', D.get('chrome', '#d9dde0'), .2)
    M['lbar'] = mat('c_lightbar', D.get('lamp_col', '#2a3036'), .15)
    Mh = M['body'] if D.get('handle') == 'body' else M['chrome']
    zbelt = lambda x: q.belt_z(x)
    four = 'c0' in X or D.get('doors', 4) == 4
    rear_seam = X.get('c0', X['c_glass'] - .02) + .04
    for sd in (1, -1):
        # 门缝、门把手、后视镜
        seams = [[(X['cowl'] + .06, z) for z in (P['zk'] + .06, .6, .8, zbelt(X['cowl'] + .06) - .03)]]
        if four:
            seams.append([((X['b0'] + X['b1']) / 2, z) for z in (P['zk'] + .04, .62, .82, zbelt(X['b0']) - .03)])
            seams.append([(rear_seam, z) for z in (S.WR + .5, .85, zbelt(rear_seam) - .03)])
        else:
            xd = D.get('door2_x', X['b0']); seams.append([(xd, z) for z in (P['zk'] + .04, .62, .82, zbelt(xd) - .03)])
        for pth in seams:
            P_, N_ = SP.surf_pts(q, pth, sd)
            if len(P_) > 1: K.ribbon(P_, N_, .007, M['black'], out=.002)
        hz = D.get('handle_z', None)
        for x in ((X['b0'] - .3, rear_seam - .3) if four else (D.get('door2_x', X['b0']) - .3,)):
            z = hz if hz else zbelt(x) - .1
            P_, N_ = SP.surf_pts(q, [(x - .07, z), (x + .07, z)], sd)
            if len(P_) > 1: K.ribbon(P_, N_, .024, Mh, out=.006)
        x = X['sail'] - .08; p, n = q.on_surface(x, zbelt(x) + .01, sd, 0)
        mm = {'body': M['body'], 'black': M['frame'], 'chrome': M['chrome'], 'roof': M['roof']}[D.get('mirror', 'body')]
        if p is not None: P2.mirror(p, sd, mm, M['frame'], M['black'], D.get('mirror_size', (.21, .11, .12)))
        if D.get('chrome_win'):   # 窗沿镀铬条
            xs = [X['sail'] + .04 + k * (X['c_glass'] - X['sail'] - .08) / 10 for k in range(11)]
            P_, N_ = SP.surf_pts(q, [(x, zbelt(x) + .006) for x in xs], sd)
            if len(P_) > 1: K.ribbon(P_, N_, .016, M['chrome'], out=.004)
        if D.get('arch'):          # 黑色轮眉
            for ax in (S.AXF, S.AXF + S.WB):
                r = S.WR + .08; pts = [(ax - math.cos(math.pi * k / 12) * r, S.WR + math.sin(math.pi * k / 12) * r) for k in range(13)]
                P_, N_ = SP.surf_pts(q, pts, sd)
                if len(P_) > 1: K.ribbon(P_, N_, D['arch'], M['black'], out=.012)
        if D.get('sill'):          # 门槛饰条
            P_, N_ = SP.surf_pts(q, [(x, P['zs'] + .07) for x in (S.AXF + S.WR + .15, S.AXF + S.WB / 2, S.AXF + S.WB - S.WR - .15)], sd)
            if len(P_) > 1: K.ribbon(P_, N_, .03, M['chrome'] if D['sill'] == 'chrome' else M['black'], out=.01)
        if D.get('stripe'):        # 侧面腰带（旅行车木纹）
            z, w, c = D['stripe']; Ms = mat('c_stripe', c, .6)
            P_, N_ = SP.surf_pts(q, [(x, z) for x in [.35 + k * (L - .7) / 16 for k in range(17)]], sd)
            if len(P_) > 1: K.ribbon(P_, N_, w, Ms, out=.006)
        if D.get('step'):          # 侧踏板
            x0, x1 = S.AXF + S.WR + .12, S.AXF + S.WB - S.WR - .12; p, n = q.on_surface((x0 + x1) / 2, P['zs'] + .02, sd, 0)
            if p is not None: box(sd * (abs(p.x) + .05), Y((x0 + x1) / 2), P['zs'] - .02, .14, x1 - x0, .035, M['black'])
        if D.get('rails'):         # 行李架
            lat = sd * W2 * .66; x0, x1 = X['a_top'] + .2, X['roof_end'] - .1
            for xx in (x0, (x0 + x1) / 2, x1): box(lat, Y(xx), q.top_z(xx, lat) - .005, .035, .1, .045, M['frame'])
            bar((lat, Y(x0), q.top_z(x0, lat) + .035), (lat, Y(x1), q.top_z(x1, lat) + .035), .03, .024, M['chrome'] if D['rails'] == 'chrome' else M['frame'])
        # ---- 大灯 ----
        ls = D.get('lamp', 'slim'); lz = D.get('lamp_z', (P['zlb'] + P['zhf']) / 2); l0, l1 = D.get('lamp_lat', (W2 * .55, W2 * .9))
        if ls in ('slim', 'swept'):
            h = D.get('lamp_h', .06 if ls == 'slim' else .085); rise = D.get('lamp_rise', .04)
            l1 = min(l1, W2 * .88)                                                                                     # 外沿别包到翼子板上
            ribbon_front(q, (sd * l0, sd * l1), lz, h, M['lbar'], rise=rise)                                           # 烟熏灯罩
            ribbon_front(q, (sd * (l0 + .015), sd * (l1 - .01)), lz - h * .36, .012, M['head'], rise=rise, out=.016)  # 下沿一道日行灯
            ribbon_front(q, (sd * (l0 + .01), sd * (l1 - .02)), lz + h * .42, .008, M['chrome'], rise=rise, out=.016) # 上沿镀铬眉
            for t in (.3, .62):
                lat = sd * (l0 + (l1 - l0) * t); z = lz + rise * t * t + h * .05; yv = q.end_y(z, True, lat)
                cyl(lat, yv - .01, z, h * .3, .012, M['chrome'], 14, axis='Y'); cyl(lat, yv - .016, z, h * .22, .01, M['head'], 14, axis='Y')
        elif ls == 'round':
            r = D.get('lamp_r', .075); lat = sd * (l0 + l1) / 2; round_lamp(q, lat, lz, r, M)
            if D.get('lamp_drl'):  # 圆灯外一圈日行灯
                yv = q.end_y(lz, True, lat); cyl(lat, yv - .008, lz, r + .03, .01, M['head'], 22, axis='Y')
        elif ls == 'rect':
            yv = q.end_y(lz, True, sd * (l0 + l1) / 2)
            P2.superellipsoid((sd * (l0 + l1) / 2, yv + .004, lz), ((l1 - l0) / 2, .02, D.get('lamp_h', .06)), .3, M['lbar'], 14, 6)
            for t in (.3, .7): cyl(sd * (l0 + (l1 - l0) * t), yv - .016, lz, D.get('lamp_h', .06) * .55, .012, M['lens'], 14, axis='Y')
            ribbon_front(q, (sd * (l0 + .01), sd * (l1 - .01)), lz + D.get('lamp_h', .06) * .75, .012, M['head'], out=.02, n=5)
        # 雾灯
        if D.get('fog'):
            fl, fz = D['fog']; yv = q.end_y(fz, True, sd * fl); cyl(sd * fl, yv - .008, fz, .03, .014, M['lens'], 14, axis='Y')
        # ---- 尾灯 ----
        ts = D.get('tail', 'split'); tz = D.get('tail_z', P['zcr'] + .04)
        if ts in ('split', 'bar'):
            t0, t1 = D.get('tail_lat', (W2 * .55, W2 * .93)); t1 = min(t1, W2 * .86)        # 外沿别超出车尾面（射线打空会飞出去）
            ribbon_front(q, (sd * t0, sd * t1), tz, D.get('tail_h', .07), M['lbar'], front=False, out=.01)
            ribbon_front(q, (sd * (t0 + .01), sd * (t1 - .01)), tz, D.get('tail_h', .07) * .5, M['tail'], front=False, out=.018)
        elif ts == 'vert':
            lat = sd * W2 * D.get('tail_lat1', .86); vslat(q, lat, tz - D.get('tail_v', .2), tz + .06, .1, M['lbar'], front=False, out=.01)
            vslat(q, lat, tz - D.get('tail_v', .2) + .02, tz + .04, .06, M['tail'], front=False, out=.018)
        elif ts == 'round':
            for k, lat in enumerate(D.get('tail_rounds', (W2 * .72,))):
                yv = q.end_y(tz, False, sd * lat); cyl(sd * lat, yv + .012, tz, D.get('tail_r', .055), .02, M['tail'], 20, axis='Y')
        if D.get('reflector'):     # 后保险杠反光片
            yv = q.end_y(P['zk'] + .1, False, sd * W2 * .78); box(sd * W2 * .78, yv + .006, P['zk'] + .1, .1, .015, .025, M['tail'])
        if D.get('exhaust'):       # 排气尾嘴
            for lat in D['exhaust']:
                yv = q.end_y(P['zk'], False, sd * lat); cyl(sd * lat, yv + .02, P['zk'] - .01, .04, .08, M['chrome'], 14, axis='Y')
    # ---- 车头中间：格栅 ----
    g = D.get('grille', 'bars'); gl = D.get('grille_lat', W2 * .52); gz0, gz1 = D.get('grille_z', (P['zk'] + .14, D.get('lamp_z', (P['zlb'] + P['zhf']) / 2) + .03))
    if g == 'closed':        # 封闭前脸：大灯之间一道黑亮带 + 银线
        SL.front_band(q, (-gl, gl), D.get('lamp_z', (P['zlb'] + P['zhf']) / 2), .035, M['lbar'], out=.016, n=21)
        SL.front_band(q, (-gl, gl), D.get('lamp_z', (P['zlb'] + P['zhf']) / 2) + .03, .012, M['head'], out=.022, n=21)
    elif g in ('bars', 'vert', 'hex', 'box', 'mesh'):
        zc, hh = (gz0 + gz1) / 2, gz1 - gz0
        SL.front_band(q, (-gl, gl), zc, hh, M['grille'], out=.008, n=17)                                       # 格栅底板
        SL.front_band(q, (-gl - .01, gl + .01), gz1, .02, M['chrome'] if D.get('surround', True) else M['black'], out=.02, n=17)   # 上沿
        if D.get('surround', True) and g != 'box': SL.front_band(q, (-gl, gl), gz0, .016, M['chrome'], out=.018, n=17)
        if g == 'bars':
            n = D.get('bars', 4); P2.bars_on_front(q, (-gl + .02, gl - .02), [gz0 + hh * (k + 1) / (n + 1) for k in range(n)], D.get('bar_w', .014), M['chrome'] if D.get('bar_chrome', True) else M['trim2'], out=.022)
        elif g == 'vert':
            n = D.get('slats', 13)
            for k in range(n): vslat(q, -gl + .03 + (2 * gl - .06) * k / (n - 1), gz0 + .01, gz1 - .01, .012, M['chrome'], out=.022, n=4)
        elif g == 'box':
            n = D.get('slats', 7)
            for k in range(n): vslat(q, -gl + .04 + (2 * gl - .08) * k / (n - 1), gz0 + .02, gz1 - .02, .03, M['black'] if D.get('slat_black', True) else M['body'], out=.024, n=4)
        elif g in ('hex', 'mesh'):
            P2.hex_grille(q, -gl + .02, gl - .02, gz0 + .01, gz1 - .01, D.get('cell', .05), M['black'], out=.018)
    # 下进气口
    if D.get('lower', True):
        lw = D.get('lower_lat', W2 * .5); lz, lh = D.get('lower_z', (P['zk'] + .08, .1))
        SL.front_band(q, (-lw, lw), lz, lh, M['black'], out=.008, n=15)
        if D.get('lower_mesh'): P2.hex_grille(q, -lw + .02, lw - .02, lz - lh / 2 + .01, lz + lh / 2 - .01, .04, M['grille'], out=.014)
        else: P2.bars_on_front(q, (-lw + .02, lw - .02), (lz,), .01, M['trim2'], out=.016)
    if D.get('lip'): SL.front_band(q, (-W2 * .8, W2 * .8), P['zk'] - .02, .025, M[D['lip']], out=.02, n=17)
    if D.get('bumper') == 'chrome':      # 复古镀铬保险杠
        SL.front_band(q, (-W2 * .9, W2 * .9), P['zk'] + .1, .06, M['chrome'], out=.045, n=21)
        SL.front_band(q, (-W2 * .9, W2 * .9), P['zk'] + .1, .06, M['chrome'], front=False, out=.045, n=21)
    if D.get('bullbar'):                 # 前护杠（越野）
        SL.front_band(q, (-W2 * .7, W2 * .7), P['zk'] + .04, .07, M['black'], out=.05, n=15)
    # 车尾
    if D.get('tail') == 'bar':           # 贯穿尾灯
        SL.front_band(q, (-W2 * .6, W2 * .6), D.get('tail_z', P['zcr'] + .04), .02, M['tail'], front=False, out=.018, n=17)
    if D.get('rear_black', True): SL.front_band(q, (-W2 * .75, W2 * .75), P['zk'] + .06, .12, M['black'], front=False, out=.006)
    if D.get('rear_chrome'): SL.front_band(q, (-W2 * .5, W2 * .5), D['rear_chrome'], .02, M['chrome'], front=False, out=.014, n=13)
    # 尾翼 / 鸭尾
    if D.get('wing'):        # 大尾翼：车顶后端两根立柱 + 翼板
        x = X['roof_end'] - .06; z = q.top_z(x); box(0, Y(x + .12), z + .035, W2 * 1.2, .2, .025, M['black'])
        for sd in (1, -1): box(sd * W2 * .55, Y(x + .06), z + .01, .03, .1, .05, M['black']); box(sd * W2 * .6, Y(x + .12), z + .02, .015, .22, .07, M['black'])
    if D.get('spoiler'):     # 顶扰流
        x = X['roof_end'] - .05; z = q.top_z(x); box(0, Y(x + .03), z - .02, W2 * 1.3, .16, .03, M[D['spoiler']])
    if D.get('ducktail'):    # 尾箱鸭尾
        yv = q.end_y(P['zbelt_r'] + .02, False, 0); box(0, yv - .03, P['zbelt_r'] + .045, W2 * 1.4, .1, .025, M['body'])
    if D.get('spare'):       # 尾门备胎
        z = D['spare']; yv = q.end_y(z, False, 0); r = S.WR * .92
        cyl(0, yv + .1, z, r, .2, mat('c_tire', '#26282b', .9), 22, axis='Y'); cyl(0, yv + .205, z, r * .62, .02, M[D.get('spare_cover', 'body')], 20, axis='Y')
    if D.get('fin'):         # 鲨鱼鳍天线
        x = X['roof_end'] - .3; box(0, Y(x), q.top_z(x) + .02, .05, .16, .05, M['frame'])
    if D.get('bed'):         # 皮卡货斗：斗底、内壁、防滚架、尾门缝
        x0, x1 = D['bed']; zf = P['zbelt_r'] - D.get('bed_depth', .45); w = W2 * .86
        Mbed = mat('c_bedliner', '#2b2d30', .9)
        box(0, Y((x0 + x1) / 2), zf, w * 2, x1 - x0, .03, Mbed)
        for sd in (1, -1): box(sd * w, Y((x0 + x1) / 2), (zf + P['zbelt_r']) / 2, .03, x1 - x0, P['zbelt_r'] - zf, Mbed)
        box(0, Y(x0 + .015), (zf + P['zbelt_r']) / 2, w * 2, .03, P['zbelt_r'] - zf, Mbed); box(0, Y(x1 - .03), (zf + P['zbelt_r']) / 2, w * 2, .03, P['zbelt_r'] - zf, Mbed)
        if D.get('rollbar'):
            xb = x0 + .2; zt = P['zbelt_r'] + .32
            for sd in (1, -1):
                bar((sd * w * .92, Y(xb), P['zbelt_r']), (sd * w * .92, Y(xb), zt), .05, .05, M['black'])
                bar((sd * w * .92, Y(xb), zt), (sd * w * .92, Y(xb + .5), P['zbelt_r']), .045, .045, M['black'])
            bar((-w * .92, Y(xb), zt), (w * .92, Y(xb), zt), .05, .05, M['black'])
    # 雨刮
    zc = zbelt(X['cowl']) + .02
    for lat in (-.05, W2 * .58): bar((lat, Y(X['cowl'] + .05), zc), (lat - W2 * .62, Y(X['cowl'] + .1), zc + .06), .024, .012, M['black'])
    if D.get('extra'): D['extra'](S, q, M, P, D)


def run(key):
    sp = CS.CARS[key]; P = CS.params(key); D = sp.get('det', {})
    S = B.make(P)
    slim.PLANAR, slim.MIN_R = sp.get('planar', 3.0), .4
    slim.install(C, sp.get('budget', 7000), inter=sp.get('inter', 1000), wheel_seg=12)
    w = sp.get('wheel', {})
    bands = tuple((lambda x, a=lo: a, lambda x, b=hi: b, k) for lo, hi, k in sp.get('bands', ()))
    SP.build(key, S, sp['col'], spokes=w.get('spokes', 5), style=w.get('style', 'y'), rim=w.get('rim', .7), inner=sp['inner'], bands=bands,
             det=lambda S_, q, M, sign=False, police=False: details(S, q, M, P, D))


if __name__ == '__main__':
    for k in [a for a in lib.ARGS if a.startswith('car_')][:1]: run(k)
