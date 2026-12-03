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


import lux as LX
STEER_KIND = ['s']    # 当前在建哪台（方向盘的饰条按车型）


def _steer_thin(M_wheel, M_hub, R=.178):
    """方向盘（奔驰）：外径约 38 厘米、轮辋粗 2.4 厘米；三辐，辐条上银色饰条，左右辐上一块钢琴黑触控键，中间气囊盖 + 三叉星（照 W223 / W463A 实拍）"""
    TAU = math.tau; bm = lib.bm_of(M_wheel); seg, ss = 32, 8; r = .012; rings = []
    for k in range(seg):
        a = TAU * k / seg; c = V((math.cos(a) * R, math.sin(a) * R, 0)); nrm = V((math.cos(a), math.sin(a), 0))
        rings.append([bm.verts.new(c + nrm * math.cos(TAU * j / ss) * r + V((0, 0, 1)) * math.sin(TAU * j / ss) * r) for j in range(ss)])
    for k in range(seg):
        A, B_ = rings[k], rings[(k + 1) % seg]
        for j in range(ss): bm.faces.new((A[j], B_[j], B_[(j + 1) % ss], A[(j + 1) % ss]))
    chrome = mat('i_chrome', '#dfe3e6', .2, .9); piano = mat('i_piano', '#0b0c0e', .12, .2)
    for a in (0, math.pi, -math.pi / 2):
        bar((0, 0, .008), (math.cos(a) * R, math.sin(a) * R, 0), .034, .012, M_wheel, up=(0, 0, 1))
        bar((math.cos(a) * .06, math.sin(a) * .06, .016), (math.cos(a) * (R - .02), math.sin(a) * (R - .02), .016), .008, .004, chrome, up=(0, 0, 1))   # 辐条银色饰条
    for sx in (1, -1): box(sx * .1, 0, .014, .045, .032, .008, piano)          # 左右辐上的触控键
    cyl(0, 0, -.01, .058, .046, M_hub, 20)                                     # 气囊盖
    cyl(0, 0, .036, .034, .004, chrome, 20); star((0, 0, .042), .026, piano, 'Z', .004)   # 中间银圈 + 星标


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


def turbine(c, r, chrome, dark):
    """G 级圆形涡轮出风口：凸出台面的镀铬外圈 + 黑色内腔 + 6 片叶片 + 中心轴（朝 +Y，驾驶员那边）"""
    x, y, z = c
    cyl(x, y - .005, z, r, .03, chrome, 14, axis='Y'); cyl(x, y + .005, z, r * .8, .026, dark, 14, axis='Y')
    for k in range(6):
        a = math.tau * k / 6 + .3
        bar(V((x, y + .028, z)), V((x + math.cos(a) * r * .74, y + .028, z + math.sin(a) * r * .74)), .009, .003, mat('i_ventblade', '#4d5157', .45, .5), up=(0, 1, 0))
    cyl(x, y + .012, z, r * .22, .022, chrome, 10, axis='Y')


def lux_interior(q, M, io, info, kind):
    """奔驰豪华内饰（总策划 12-03：「奔驰车内饰要豪华一些」，照 W223 S 级 / W463A G 级内饰实拍）"""
    lat, sy, sz = info['steer']; dx = io['dash_x']; Y = q.Y; S_ = kind == 's'
    dz0 = io.get('dash_z', q.zt(q.cab['ws']) + .02); fl = io.get('floor', .3); hip = io['hip']; sx = io['seat_x']
    g = lib.BMS.get('i_gauge')
    if g: g[1].clear()            # 去掉通用内饰那块亮青色仪表
    ex, ey, ez = info['eye']; info['steer'] = (lat, max(ey - .58, Y(dx + .44)), ez - io.get('steer_dz', .4))   # 方向盘照真车坐姿（见 12-03 比例那一轮）
    dm = lib.BMS.get('i_dash')
    if dm:                        # 去掉通用的仪表罩方盒
        y0 = Y(dx + .2); kill = [f for f in dm[1].faces if all(abs(v.co.x - lat) < .19 and abs(v.co.y - y0) < .07 and dz0 + .015 < v.co.z < dz0 + .125 for v in f.verts)]
        if kill: bmesh.ops.delete(dm[1], geom=kill, context='FACES')
    mm_ = lib.BMS.get('i_metal')
    if mm_:                       # 去掉通用内饰的球头挡把（S 级是方向盘后的怀挡，G 级换成中控台上的旋钮）
        yg = Y(dx + .55); kill = [f for f in mm_[1].faces if all(abs(v.co.x) < .06 and abs(v.co.y - yg) < .08 for v in f.verts)]
        if kill: bmesh.ops.delete(mm_[1], geom=kill, context='FACES')
    piano = mat('i_piano', '#0b0c0e', .12, .2); chrome = mat('i_chrome', '#dfe3e6', .2, .9); dark = mat('i_ventdark', '#151618', .7)
    leather = mat('i_leather', '#c9b18e' if S_ else '#2a2c2f', .55)
    amb = mat('c_ambient', '#ffb070' if S_ else '#8fc8ff', .3, 0, 1.4, lit=True)        # 氛围灯：不带 i_，车内补光不动它，夜里自己亮
    wood = LX.tex_mat('i_wood', 'benz_wood.png', .35, uvm='tile', uvs=.3) if S_ else None
    trimband = wood or piano                                                            # S 级木纹，G 级钢琴黑
    # ---- 座椅：真皮菱格绗缝（贴图），换掉通用的纯色座椅材质 ----
    qm = LX.tex_mat('i_seat_quilt', 'benz_quilt_beige.png' if S_ else 'benz_quilt_black.png', .6, uvm='tile', uvs=.16)
    for k in ('i_seat', 'i_seat2'):
        if k in lib.BMS: lib.BMS[k] = (qm, lib.BMS[k][1])
    # ---- 地毯 + 脚垫（不同颜色、带包边）----
    carpet = mat('i_carpet', '#4a3a2e' if S_ else '#202123', .95)
    if 'i_floor' in lib.BMS: lib.BMS['i_floor'] = (carpet, lib.BMS['i_floor'][1])
    fm = mat('i_floormat', '#bfa982' if S_ else '#3d4044', .95); fe = mat('i_matedge', '#7a6448' if S_ else '#5a5e63', .8)
    for sd in (1, -1):
        for yy, ln in ((dx + .66, .46), (io.get('rear_x', sx + .82) - .42, .4)):
            box(sd * .4, Y(yy), fl + .02, .44, ln + .02, .008, fe); box(sd * .4, Y(yy), fl + .028, .4, ln, .008, fm)
    # ---- 仪表台：屏（贴图）+ 钢琴黑边框 ----
    dw = q.surf_y(dx + .15, dz0 - .1) * 2 - .2
    dz = dz0 + io.get('scr_dz', 0)
    if S_:
        cl = LX.tex_mat('i_screen_cluster', 'benz_cluster.png', .25, lit=True, uvm='fit')
        nv = LX.tex_mat('i_screen_nav', 'benz_nav_v.png', .25, lit=True, uvm='fit')
        box(lat, Y(dx + .3), dz - .005, .37, .03, .13, piano); box(lat, Y(dx + .316), dz + .01, .34, .006, .1, cl)       # 悬浮仪表屏
        box(0, Y(dx + .3), dz - .43, .25, .04, .36, piano); box(0, Y(dx + .322), dz - .415, .22, .006, .32, nv)          # 中控竖屏
    else:
        wd = LX.tex_mat('i_screen_wide', 'benz_wide.png', .25, lit=True, uvm='fit')
        box(lat * .45, Y(dx + .3), dz - .03, .82, .03, .16, piano); box(lat * .45, Y(dx + .316), dz - .01, .78, .006, .12, wd)   # 横贯双联屏
    # 仪表台横饰板（S 级木纹、G 级钢琴黑）+ 上下两条镀铬细条
    yb = Y(dx + .345); zb = dz0 - (.2 if S_ else .27)        # G 级饰板低一点，让开屏下面两个圆出风口
    box(0, yb, zb, dw, .012, .085, trimband); box(0, yb + .004, zb + .085, dw, .01, .008, chrome); box(0, yb + .004, zb - .008, dw, .01, .008, chrome)
    box(0, Y(dx + .36), zb + (.1 if S_ else -.025), dw, .012, .012, amb)                                     # 饰板上沿（G 级下沿）一条氛围灯
    # ---- 出风口 ----
    if S_:      # 中间一组四格（镀铬框 + 竖隔条）+ 两端横条镀铬出风口
        box(0, Y(dx + .335), dz0 - .08, .3, .02, .055, chrome); box(0, Y(dx + .34), dz0 - .075, .28, .02, .045, dark)
        for k in range(1, 4): box(-.14 + k * .07, Y(dx + .345), dz0 - .075, .008, .012, .045, chrome)
        for sd in (1, -1):
            xv = sd * (dw / 2 - .08); box(xv, Y(dx + .335), dz0 - .085, .12, .02, .07, chrome); box(xv, Y(dx + .34), dz0 - .08, .105, .02, .06, dark)
            for k in range(4): box(xv, Y(dx + .348), dz0 - .075 + k * .015, .1, .012, .004, chrome)
    else:       # G 级：屏下中间两个、两端各一个圆形涡轮出风口；副驾前面一根镀铬拉手
        for x in (-.1, .1): turbine((x, Y(dx + .355), dz0 - .14), .045, chrome, dark)
        for sd in (1, -1): turbine((sd * (dw / 2 - .07), Y(dx + .345), dz0 - .06), .042, chrome, dark)
        bar(V((-.3, Y(dx + .37), dz0 - .02)), V((-.62, Y(dx + .37), dz0 - .02)), .025, .03, chrome)
        for x in (-.3, -.62): bar(V((x, Y(dx + .345), dz0 - .02)), V((x, Y(dx + .37), dz0 - .02)), .02, .02, chrome)
    # ---- 中控台：前段饰板 + 换挡区（钢琴黑面板、镀铬旋钮、触控板）+ 后段真皮扶手 ----
    zc = hip + .1; y0c, y1c = dx + .5, sx + .32
    box(0, Y((y0c + y1c) / 2), fl, .3, y1c - y0c, zc - fl, leather)
    box(0, Y(y0c + .2), zc, .26, .36, .012, trimband); box(0, Y(y0c + .2), zc + .012, .27, .37, .004, chrome)
    box(0, Y(y0c + .48), zc, .24, .2, .016, piano); cyl(-.05, Y(y0c + .48), zc + .016, .028, .02, chrome, 16); box(.05, Y(y0c + .48), zc + .016, .07, .09, .004, dark)
    if not S_:
        for k in range(3): box(-.06 + k * .06, Y(y0c + .06), zc + .012, .03, .05, .014, chrome)            # G 级三个差速锁按键
    box(0, Y(y1c - .17), zc, .24, .34, .07, leather); box(0, Y(y1c - .17), zc + .07, .245, .345, .006, chrome)   # 扶手
    for sd in (1, -1): box(sd * .152, Y((y0c + y1c) / 2), zc - .06, .006, (y1c - y0c) * .9, .01, amb)           # 中控台两侧氛围灯
    # ---- 门板：横饰板 + 镀铬细条 + 氛围灯（细长，doors.py 切门时跟门走）----
    for sd in (1, -1):
        for xa, xb in io.get('doors', []):
            xm = (xa + xb) / 2; ztop = min(q.zt(xa), q.zt(xm), q.zt(xb)) - .03
            w = min(q.surf_y(x_, z_) for x_ in (xa + .05, xm, xb - .05) for z_ in (fl + .1, hip + .25, ztop)) - .05
            L_ = (xb - xa) * .78
            box(sd * (w - .025), Y(xm), hip + .3, .012, L_, .075, trimband); box(sd * (w - .028), Y(xm), hip + .375, .012, L_, .007, chrome)
            box(sd * (w - .03), Y(xm), hip + .42, .012, L_ * .9, .01, amb)
    # ---- 车顶：阅读灯 + 顶置控制盒 + 天窗边框（深色玻璃）----
    rf = q.cab['rf']; zr = q.roof_z(rf + .25)
    box(0, Y(rf + .22), zr - .085, .3, .16, .04, piano if not S_ else mat('i_overhead', '#cfc6b6', .6))
    rl = mat('c_readlamp', '#fff3d6', .3, 0, 1.0, lit=True)
    for sd in (1, -1): box(sd * .1, Y(rf + .22), zr - .09, .07, .05, .006, rl)
    xa, xb = rf + .45, q.cab['rr'] - .35; zf = q.roof_z((xa + xb) / 2) - .06; hw_ = .42
    if xb - xa > .4:
        fr = mat('i_roofframe', '#8f8a80' if S_ else '#3a3b3e', .6); sg = mat('i_sunroof', '#1d2a33', .2, .3)
        box(0, Y((xa + xb) / 2), zf + .005, hw_ * 2 - .06, xb - xa - .06, .006, sg)
        for yy in (xa, xb): box(0, Y(yy), zf, hw_ * 2, .05, .02, fr)
        for sd in (1, -1): box(sd * hw_, Y((xa + xb) / 2), zf, .05, xb - xa, .02, fr)


def _export_uv(key):
    """导出前算 UV，导出时带 UV（贴图）"""
    LX.apply_uvs()
    os.makedirs(C.OUT, exist_ok=True); fp = os.path.join(C.OUT, key + '.glb')
    bpy.ops.export_scene.gltf(filepath=fp, export_format='GLB', export_apply=True, export_extras=True, export_yup=True, export_texcoords=True, export_normals=True,
                              use_selection=False, export_cameras=False, export_lights=False)
    return fp
C.export = _export_uv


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
               seat='#d6c4a6', seat2='#d6c4a6', dash='#2a2b2e', itrim='#5a3e2b', ihead='#d6c4a6', headliner='#e3dccf')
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
    def inner(q, M, io_, info): lux_interior(q, M, io_, info, 's')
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
               seat='#26282b', seat2='#26282b', dash='#202224', itrim='#2e3033', ihead='#26282b', headliner='#2b2c2f')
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
    def inner(q, M, io_, info): lux_interior(q, M, io_, info, 'g')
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
