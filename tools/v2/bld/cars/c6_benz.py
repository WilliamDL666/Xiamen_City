# 奔驰（生图建模 2026-12-03，总策划派活：用户「我的车可不可以加个奔驰什么的，你建模。上车下车要打开车门，然后可以切换车内视角」）
# blender -b -P tools/v2/bld/cars/c6_benz.py -- car_benz_s [car_benz_g] [norender]
# 每台车：笼子车身（同 c4_garage 的 s2_box 模板）→ 导出 → doors.py 切出四扇门（door_fl / door_fr / door_rl / door_rr，原点在铰链）
#   + 车顶内衬 + cam_driver；内饰在 carlib.interior 上加奔驰的屏、氛围灯
# 参考照片（Wikimedia Commons，记进 参考图/汽车/奔驰_参考图清单.md）：
#   S 级 W223：File:Mercedes-Benz_W223_1X7A7340.jpg（前 3/4）、File:Mercedes-Benz_S-Klasse_(W223)_S_580_4MATIC_(2023)_(53491181527).jpg（后 3/4）
#   G 级 W463：File:Mercedes-Benz_G-Klasse_(W463)_G_500_(2019)_(52715750126).jpg（前 3/4，石墨灰）
# 尺寸（官方参数）：S 级长轴距 5290 × 1921 × 1503，轴距 3216，20 寸轮；G 级 4825（不含备胎）× 1931 × 1969，轴距 2890，20 寸轮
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
import carlib as C
import c4_garage as G4
V = Vector

EXTRA = {}           # key → 内饰加料（在 carlib.interior 后面画进 interior 组）
_interior0 = C.interior
def _interior(q, M, io):
    info = _interior0(q, M, io)
    f = EXTRA.get(CUR[0])
    if f: f(q, M, io, info)
    return info
C.interior = _interior
CUR = [None]
import bmesh


def _steer_thin(M_wheel, M_hub, R=.178):
    """方向盘（奔驰）：照真车外径约 38 厘米、轮辋粗 2.4 厘米（通用的 3.6 厘米显得笨重），三辐 + 气囊盖"""
    TAU = math.tau; bm = lib.bm_of(M_wheel); seg, ss = 32, 8; r = .012; rings = []
    for k in range(seg):
        a = TAU * k / seg; c = V((math.cos(a) * R, math.sin(a) * R, 0)); nrm = V((math.cos(a), math.sin(a), 0))
        rings.append([bm.verts.new(c + nrm * math.cos(TAU * j / ss) * r + V((0, 0, 1)) * math.sin(TAU * j / ss) * r) for j in range(ss)])
    for k in range(seg):
        A, B_ = rings[k], rings[(k + 1) % seg]
        for j in range(ss): bm.faces.new((A[j], B_[j], B_[(j + 1) % ss], A[(j + 1) % ss]))
    for a in (0, math.pi, -math.pi / 2): bar((0, 0, .008), (math.cos(a) * R, math.sin(a) * R, 0), .03, .01, M_wheel, up=(0, 0, 1))
    cyl(0, 0, -.01, .055, .045, M_hub, 18)
C.steer_geo = _steer_thin


def star(c, r, m, axis='Y', th=.012):
    """奔驰三叉星：一圈 + 三根辐条（axis：圆面朝哪个轴）"""
    n = 20
    for k in range(n):
        a0, a1 = math.tau * k / n, math.tau * (k + 1) / n
        p = lambda a: (V((c[0] + math.cos(a) * r, c[1], c[2] + math.sin(a) * r)) if axis == 'Y' else V((c[0] + math.cos(a) * r, c[1] + math.sin(a) * r, c[2])))
        bar(p(a0), p(a1), th * 1.4, th, m, up=(0, 1, 0) if axis == 'Y' else (0, 0, 1))
    for k in range(3):
        a = math.pi / 2 + math.tau * k / 3
        q = V((c[0] + math.cos(a) * r, c[1], c[2] + math.sin(a) * r)) if axis == 'Y' else V((c[0] + math.cos(a) * r, c[1] + math.sin(a) * r, c[2]))
        bar(V(c), q, th * 1.6, th, m, up=(0, 1, 0) if axis == 'Y' else (0, 0, 1))


def screens(q, M, io, info, wide=True, center=True, amb='#7fb8ff'):
    """奔驰内饰：驾驶员面前一块悬浮的大仪表屏（黑框 + 发光屏），中控竖屏 / 横屏，仪表台一条氛围灯"""
    lat, sy, sz = info['steer']; dx = io['dash_x']; Y = q.Y
    dz = io.get('dash_z', q.zt(q.cab['ws']) + .02)
    blk = mat('i_bezel', '#121315', .3)
    scr = mat('i_screen_benz', '#2f5878', .25, 0, 1.0, lit=True)     # 深蓝灰的屏（游戏里 lit 材质按名字带 screen 给 0.9 发光，颜色压暗免得一片亮青）
    g = lib.BMS.get('i_gauge')
    if g: g[1].clear()            # 去掉通用内饰那块亮青色仪表（换成下面奔驰的屏）
    # 总策划 12-03：方向盘太大太高（几乎占满车内视角屏幕中间）。照真车坐姿：方向盘中心在眼睛前 0.58 米、下 0.38 米，
    #   从驾驶座看只露在视野下方三分之一，上沿大概在仪表屏中间。同时去掉通用内饰驾驶员面前那个高高的仪表罩方盒（顶比仪表台高 12 厘米，挡视线）
    ex, ey, ez = info['eye']; info['steer'] = (lat, max(ey - .58, Y(dx + .44)), ez - io.get('steer_dz', .4))   # 方向盘不进仪表台（台子后沿 dash_x + 0.34）
    dm = lib.BMS.get('i_dash')
    if dm:
        y0 = Y(dx + .2); kill = [f for f in dm[1].faces if all(abs(v.co.x - lat) < .19 and abs(v.co.y - y0) < .07 and dz + .015 < v.co.z < dz + .125 for v in f.verts)]
        if kill: bmesh.ops.delete(dm[1], geom=kill, context='FACES')
    dz += io.get('scr_dz', 0)     # S 级：仪表屏、中控屏往下放 7 厘米，屏顶低于眼睛约 0.16 米、方向盘上沿在屏中间
    if wide:     # 一整块横贯驾驶员面前到中控的双联屏（G 级）
        box(lat * .45, Y(dx + .3), dz - .02, .8, .03, .14, blk); box(lat * .45, Y(dx + .316), dz - .01, .76, .006, .11, scr)
    else:        # S 级：仪表悬浮屏 + 中控竖屏
        box(lat, Y(dx + .3), dz + .0, .36, .03, .12, blk); box(lat, Y(dx + .316), dz + .01, .33, .006, .095, scr)
    if center:
        box(0, Y(dx + .3), dz - .42, .24, .04, .34, blk); box(0, Y(dx + .322), dz - .41, .21, .006, .31, scr)
    am = mat('i_ambient', amb, .3, 0, 1.4, lit=True)
    dw = q.surf_y(dx + .15, dz - .1) * 2 - .2
    box(0, Y(dx + .36), dz - .16, dw, .012, .012, am)                                                     # 仪表台氛围灯
    for sd in (1, -1):
        for xa, xb in io.get('doors', []):
            box(sd * (q.surf_y((xa + xb) / 2, io['hip'] + .4) - .1), Y((xa + xb) / 2), io['hip'] + .42, .012, (xb - xa) * .7, .012, am)   # 门板氛围灯（跟门板一起切进门里）


# ------------------------------------------------------------------ 奔驰 S 级（W223）：曜岩黑、镀铬框横条格栅 + 立标、细长大灯、横向三角尾灯、隐藏式门把手
def benz_s():
    P = dict(L=5.29, W=1.92, AXF=.98, WB=3.216, WR=.36, WW=.25, TRACK=1.66,
             zb=.16, zs=.3, zk=.42, zl=.6, zlb=.76, zcr=.88, zhf=.8, zhr=.96, zbelt=.99, zbelt_r=1.02, zrail=1.43, zroof=1.5,
             cowl=1.95, sail=2.12, a_top=2.68, b0=3.2, b1=3.28, c_glass=4.12, roof_end=4.24, deck=4.74,
             hw=[(0, .86), (.5, .94), (1.0, .96), (4.3, .96), (5.0, .93), (5.29, .86)], shoulder=.06, tumble=.13, rf=.36, rb=.34, p=2.8, ends=.1, ends_r=.1,
             lamp=(.42, .58), front='grille', grille_lat=.37, upper_chrome=True, clad=False, tail=('cr', .14, .32), pillar_mat='frame', apillar_mat='frame',
             upper_bars=(), fog_lat=.74, fog_z=.44, arch_gap=.05, hood_ridge=.014, roof_crown=.03, lower_grille=True, fog_vent=True, lower_lat=.5)
    P['grille_rows'] = (4, 5)
    S = B.make(P)
    COL = dict(body='#16181b', body2='#16181b', roof='#16181b', frame='#121315', rim='#c3c8cc', trim='#d8dcdf', grille_bar='#c9ced2', grille='#1a1c1f', dish=.05,
               seat='#d6c4a6', seat2='#d6c4a6', dash='#2a2b2e', itrim='#5a3e2b', ihead='#d6c4a6', headliner='#d9d3c7')
    def det(S_, q, M, *a):
        X = S.X; Y = q.Y
        SL.common_details(S, q, M, seams=[X['cowl'] + .06, (X['b0'] + X['b1']) / 2, X['c_glass'] - .02], handles=[X['b0'] - .34, X['c_glass'] - .36], handle_mat=M['trim'],
                          mirror_mat=M['body'], mirror_size=(.2, .1, .12))
        # 格栅：镀铬外框（上宽下窄的梯形）+ 四条横的镀铬条 + 中间一根竖条
        ztop, zbot = .86, .5
        SL.front_band(q, (-.36, .36), ztop, .035, M['trim'], out=.035); SL.front_band(q, (-.32, .32), zbot, .035, M['trim'], out=.035)
        G4.vbars(q, [-.355, .355], zbot, ztop, .03, M['trim'], out=.035)
        P2.bars_on_front(q, (-.33, .33), (.57, .64, .71, .78), .018, M['trim'], out=.03)
        G4.vbars(q, [0], zbot, ztop, .02, M['trim'], out=.034)
        # 引擎盖立标（三叉星），盖前沿正中
        yh = q.end_y(.86, True, 0); zh = q.top_z(.15, 0) if hasattr(q, 'top_z') else .9
        cyl(0, Y(.16), zh - .01, .03, .03, M['trim'], 12); star((0, Y(.16), zh + .065), .045, M['trim'], 'Y', .007)
        # 大灯：细长、往外侧上挑（两段发光条）+ 下面镀铬进气口框
        for sd in (1, -1):
            for lat, z, w in ((.58, .79, .2), (.74, .81, .14)):
                box(sd * lat, q.end_y(z, True, sd * lat) - .004, z - .02, w, .03, .04, M['head'])
            SL.front_band(q, (sd * .52 if sd > 0 else -.82, .82 if sd > 0 else -.52), .38, .02, M['trim'], out=.03, n=6)
            P_, N_ = SP.surf_pts(q, [(x, q.belt_z(x) + .006) for x in (X['cowl'] + .12, X['b0'], X['c_glass'] - .06)], sd)          # 镀铬窗线
            if len(P_) > 1: K.ribbon(P_, N_, .018, M['trim'], out=.004)
            P_, N_ = SP.surf_pts(q, [(x, S.WR + .1) for x in (S.AXF + .5, S.AXF + S.WB / 2, S.AXF + S.WB - .5)], sd)             # 镀铬门槛条
            if len(P_) > 1: K.ribbon(P_, N_, .03, M['trim'], out=.004)
        # 车尾：两边横向三角尾灯 + 中间镀铬条 + 车标 + 梯形双排气镀铬框
        for sd in (1, -1):
            SL.front_band(q, (.26, .9) if sd > 0 else (-.9, -.26), .93, .06, M['tail'], front=False, out=.01, n=8)
            box(sd * .5, q.end_y(.4, False, sd * .5) + .01, .36, .24, .03, .07, M['trim'])
        SL.front_band(q, (-.26, .26), .9, .018, M['trim'], front=False, out=.012, n=6)
        star((0, q.end_y(.98, False, 0) + .015, .98), .045, M['trim'], 'Y', .006)
        SL.front_band(q, (-.6, .6), .5, .02, M['trim'], front=False, out=.01)
    io = G4.io_of(P, seat_dx=-.28); io['steer_tilt'] = 62
    io.update(dash_z=.93, steer_dz=.40, scr_dz=-.07)   # 总策划 12-03：座椅往后 10 厘米（眼睛离方向盘 0.58 米），仪表台压低 5 厘米
    def inner(q, M, io_, info): screens(q, M, io_, info, wide=False, center=True, amb='#ffb070')
    doors = dict(doors=__import__('doors').sedan4(P['cowl'], P['b0'], P['b1'], P['c_glass'] - .02, P['zk'], P['zbelt'], P['zrail'], P['a_top']),
                 roof=(P['a_top'] + .05, P['roof_end'] - .1, P['zroof'], .68), headliner=COL['headliner'])
    return S, COL, det, io, dict(spokes=10, style='multi', rim=.72), inner, doors


# ------------------------------------------------------------------ 奔驰 G 级（W463A）：石墨灰方盒子、圆大灯 LED 光圈、翼子板上转向灯、三横条格栅 + 大星标、外挂备胎、黑轮眉、侧踏板
def benz_g():
    def _fm(i, j, x, lat, z, r, X):
        if i in (r['low'], r['lampb']) and x < .14 and lat < .5: return 'grille'
        return None
    P = dict(L=4.82, W=1.93, AXF=.86, WB=2.89, WR=.39, WW=.29, TRACK=1.64,
             zb=.27, zs=.46, zk=.6, zl=.82, zlb=.98, zcr=1.08, zhf=1.14, zhr=1.2, zbelt=1.3, zbelt_r=1.31, zrail=1.92, zroof=1.97,
             cowl=1.5, sail=1.62, a_top=1.78, b0=2.62, b1=2.72, c0=3.62, c1=3.74, c_glass=4.5, roof_end=4.76, deck=4.8,
             hw=[(0, .92), (.25, .965), (4.6, .965), (4.82, .94)], shoulder=.03, tumble=.05, rf=.12, rb=.08, p=4.4, ends=.02, ends_r=.02, rb_top=.03,
             lamp=(0, 9), front='closed', clad=False, tail=('cr', 0, 9), pillar_mat='frame', apillar_mat='frame', face_mat_extra=_fm,
             lower_grille=False, fog_vent=False, arch_gap=.07, hood_ridge=0, roof_crown=.008)
    S = B.make(P)
    COL = dict(body='#5b5f63', body2='#5b5f63', roof='#5b5f63', frame='#1d1f21', rim='#25272a', trim='#c9ced2', grille='#1c1e20', grille_bar='#2a2c2f', dish=.07,
               seat='#26282b', seat2='#26282b', dash='#202224', itrim='#2e3033', ihead='#26282b', headliner='#3a3c3f')
    def det(S_, q, M, *a):
        X = S.X; Y = q.Y
        SL.common_details(S, q, M, seams=[X['cowl'] + .06, (X['b0'] + X['b1']) / 2, X['c0'] + .03], handles=[X['b0'] - .32, X['c0'] - .3], handle_mat=M['trim'],
                          mirror_mat=M['body'], mirror_size=(.22, .12, .17))
        G4.arch_flares(S, q, M, M['black'], w=.13, out=.03)                                                     # 黑色宽轮眉
        # 格栅：黑底 + 三条车身色横条 + 正中大星标（镀铬）
        P2.bars_on_front(q, (-.44, .44), (.9, .98, 1.06), .04, M['body'], out=.03)
        star((0, q.end_y(.98, True, 0) - .045, .98), .12, M['trim'], 'Y', .012)
        for sd in (1, -1):
            yv = q.end_y(1.0, True, sd * .67)                                                                     # 圆大灯：黑圈 + 灯 + LED 光圈
            cyl(sd * .67, yv - .01, 1.0, .125, .035, M['black'], 22, axis='Y'); cyl(sd * .67, yv - .03, 1.0, .1, .02, M['head'], 22, axis='Y')
            for k in range(22):
                a0, a1 = math.tau * k / 22, math.tau * (k + 1) / 22
                bar(V((sd * .67 + math.cos(a0) * .108, yv - .046, 1.0 + math.sin(a0) * .108)), V((sd * .67 + math.cos(a1) * .108, yv - .046, 1.0 + math.sin(a1) * .108)), .014, .01, M['head'], up=(0, 1, 0))
            # 翼子板上的转向灯（G 级招牌）
            zt = q.top_z(.25, sd * .82); box(sd * .82, Y(.28), zt - .01, .09, .16, .06, mat('c_amber', '#f0a030', .3, 0, 1.0, lit=True))
            # 侧踏板 + 腰部防擦条
            P_, N_ = SP.surf_pts(q, [(x, S.WR + .14) for x in (S.AXF + .55, S.AXF + S.WB / 2, S.AXF + S.WB - .55)], sd)
            if P_: bar(P_[0] + V((sd * .1, 0, -.1)), P_[-1] + V((sd * .1, 0, -.1)), .16, .035, M['black'])
            P_, N_ = SP.surf_pts(q, [(x, .98) for x in (X['cowl'] + .1, X['b0'], X['c0'], X['c_glass'] - .1)], sd)
            if len(P_) > 1: K.ribbon(P_, N_, .05, M['black'], out=.01)
        # 前保险杠（黑）+ 拖钩；后保险杠
        box(0, q.end_y(.6, True, 0) - .05, .46, 1.84, .13, .22, M['black'])
        # 后面：外挂备胎（车身色罩）+ 竖条尾灯 + 星标
        yb = q.end_y(1.0, False, 0); zw = 1.0
        cyl(0, yb, zw, .38, .24, mat('c_tire', '#26282b', .9), 24, axis='Y'); cyl(0, yb + .24, zw, .32, .03, M['body'], 24, axis='Y')
        star((0, yb + .275, zw), .09, M['trim'], 'Y', .01)
        for sd in (1, -1): box(sd * .86, q.end_y(1.1, False, sd * .86) - .01, 1.02, .1, .03, .3, M['tail'])
        box(0, q.end_y(.6, False, 0) + .05, .46, 1.84, .12, .2, M['black'])
    io = G4.io_of(P, seat_dx=-.2, hip=.86); io['floor'] = .62; io['steer_tilt'] = 60
    io.update(steer_dz=.42)        # 总策划 12-03：座椅往后 18 厘米，方向盘离眼睛 0.58 米、往下 0.42 米
    def inner(q, M, io_, info): screens(q, M, io_, info, wide=True, center=False, amb='#8fc8ff')
    doors = dict(doors=__import__('doors').sedan4(P['cowl'], P['b0'], P['b1'], P['c0'] + .03, P['zk'], P['zbelt'], P['zrail'], P['a_top']),
                 roof=(P['a_top'] + .05, P['roof_end'] - .12, P['zroof'], .78), headliner=COL['headliner'])
    return S, COL, det, io, dict(spokes=6, style='y', rim=.62), inner, doors


CARS = {'car_benz_s': benz_s, 'car_benz_g': benz_g}

if __name__ == '__main__':
    import doors as DR
    for k in [a for a in lib.ARGS if a in CARS] or list(CARS):
        S, COL, det, io, kw, inner, dsp = CARS[k]()
        CUR[0] = k; EXTRA[k] = inner
        SP.build(k, S, COL, inner=io, det=det, spokes=kw['spokes'], style=kw['style'], rim=kw['rim'])
        DR.SPEC[k] = dsp
        DR.process(k, render='norender' not in lib.ARGS)
