# 汽车第三批 · 车库摩托 2 款（第二版，2026-11-30 返工）：复古踏板摩托 moto_scooter、街车摩托 moto_sport
# 参考：参考图/汽车/moto_scooter_前/后.png、moto_sport_前/后.png；blender -b -P c4_moto.py -- <key>
# 返工要点（总策划验收：玩家会近看）：主要曲面用「低面数笼子 + 细分 2 级」做——
#   踏板车：弧形前挡板（包住车头）、圆鼓鼓的车身侧盖、前挡泥板、坐垫、车把罩；街车：油箱、坐垫、尾罩、前挡泥板
#   管件（车架、前叉、排气、货架、车把）用真正的圆管（沿路径放样），发动机加缸体散热片，前叉减震、圆大灯（镀铬圈 + 灯罩）
# 节点同第一批外卖电动车：body、wheel-front-left（前轮）、wheel-back-left（后轮）、steer（车把组，原点在转向柱顶，本地 Z 沿转向柱，绕本地 Z 转）、eye
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import carlib as C, lib, bpy
from lib import box, cyl, sph, bar, mat
from mathutils import Vector
import parts2 as P2

V = Vector; PI = math.pi
SUB = {'c_body': 1, 'i_seat': 1, 'c_side': 1, 'c_body2': 1, 'c_muffler': 1, 'c_head': 1}   # 第③批：两轮车 8000 面以内（坐垫降到 1 级）   # 这些材质的网格整体细分（都是放样出来的笼子）：大曲面 2 级，简单的 1 级（面数控制在 1.5 万以内）


def _se(c, s, e):   # 超椭圆坐标
    return math.copysign(abs(c) ** e, c), math.copysign(abs(s) ** e, s)


def loft_y(secs, m, seg=12):
    """沿 Y 放样：secs=[(y, z 中心, 半宽, 半高, e[, x 中心])]，截面超椭圆（e 越小越方，1 = 椭圆）；两头封口。是细分前的笼子"""
    bm = lib.bm_of(m); R = []
    for sec in secs:
        y, cz, hw, hh, e = sec[:5]; cx = sec[5] if len(sec) > 5 else 0.0
        ring = []
        for k in range(seg):
            a = 2 * PI * k / seg; u, w = _se(math.cos(a), math.sin(a), e)
            ring.append(bm.verts.new((cx + hw * u, y, cz + hh * w)))
        R.append(ring)
    for A, B in zip(R, R[1:]):
        for k in range(seg): bm.faces.new((A[k], A[(k + 1) % seg], B[(k + 1) % seg], B[k]))
    bm.faces.new(R[0][::-1]); bm.faces.new(R[-1])


def loft_z(secs, m, seg=12):
    """沿 Z 放样（水平截面）：secs=[(z, y 中心, 半宽, 前凸, 后凸)]，截面前后不对称（前面鼓、后面平一点）——踏板车的弧形前挡板"""
    bm = lib.bm_of(m); R = []
    for z, yc, w, df, db in secs:
        ring = []
        for k in range(seg):
            a = 2 * PI * k / seg; c, s = math.cos(a), math.sin(a)
            ring.append(bm.verts.new((w * math.copysign(abs(c) ** .8, c), yc + (df if s < 0 else db) * s, z)))
        R.append(ring)
    for A, B in zip(R, R[1:]):
        for k in range(seg): bm.faces.new((A[k], A[(k + 1) % seg], B[(k + 1) % seg], B[k]))
    bm.faces.new(R[0][::-1]); bm.faces.new(R[-1])


def pipe(pts, r, m, seg=8, cap=True):
    """圆管：沿路径 pts 放样（r 可以是每个点一个半径的列表），截面始终垂直于路径"""
    bm = lib.bm_of(m); pts = [V(p) for p in pts]; R = []; nprev = None
    rs = r if isinstance(r, (list, tuple)) else [r] * len(pts)
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        n = nprev if nprev is not None else (V((0, 0, 1)) if abs(t.z) < .9 else V((1, 0, 0))).cross(t)
        n = (n - t * n.dot(t)).normalized(); b = t.cross(n); nprev = n
        R.append([bm.verts.new(p + (n * math.cos(2 * PI * k / seg) + b * math.sin(2 * PI * k / seg)) * rs[i]) for k in range(seg)])
    for A, B in zip(R, R[1:]):
        for k in range(seg): bm.faces.new((A[k], A[(k + 1) % seg], B[(k + 1) % seg], B[k]))
    if cap: bm.faces.new(R[0][::-1]); bm.faces.new(R[-1])


def fender(c, R, hw, th, m, a0, a1, n=8):
    """挡泥板：沿车轮外圈的弧放样，截面是扁的超椭圆（宽 hw、厚 th），细分后很圆润；角度从车头方向（−Y）起往上为正"""
    bm = lib.bm_of(m); R_ = []; seg = 8
    for k in range(n + 1):
        a = math.radians(a0 + (a1 - a0) * k / n); rad = V((0, -math.cos(a), math.sin(a)))
        ctr = V((0, c[0], c[1])) + rad * (R + th + .02)
        ring = []
        for j in range(seg):
            b = 2 * PI * j / seg; u, w = _se(math.cos(b), math.sin(b), .6)
            ring.append(bm.verts.new(ctr + V((hw * u, 0, 0)) + rad * th * w))
        R_.append(ring)
    for A, B in zip(R_, R_[1:]):
        for j in range(seg): bm.faces.new((A[j], A[(j + 1) % seg], B[(j + 1) % seg], B[j]))
    bm.faces.new(R_[0][::-1]); bm.faces.new(R_[-1])


def subdivide_named(prefix):
    for o in bpy.data.objects:
        if o.type != 'MESH' or not o.name.startswith(prefix): continue
        lv = next((v for k, v in SUB.items() if ('__' + k) in o.name), 0)
        if lv:
            for md in list(o.modifiers):
                if md.type == 'BEVEL': o.modifiers.remove(md)
            s = o.modifiers.new('ss', 'SUBSURF'); s.levels = lv; s.render_levels = lv


def finish(key, YF, YR, R, W, rim_col, spokes, style, steer_loc, steer_tilt, eye, steer_build, rimr=.62):
    body, bo = C.group('body', bevel=0); subdivide_named('body__')
    for nm, y in (('wheel-front-left', YF), ('wheel-back-left', YR)):
        lib.BMS.clear(); P2.wheel2(R, W, mat('c_tire', '#26282b', .9), mat('c_rim', rim_col, .4, .3), mat('c_wheelin', '#1c1e21', .7), spokes, style, rimr, side=1, seg=16, dish=.02)
        C.group(nm, loc=(0, y, R), bevel=0)
    lib.BMS.clear(); steer_build()
    st, so = C.group('steer', loc=steer_loc, rot=(math.radians(-steer_tilt), 0, 0), bevel=0); subdivide_named('steer__')
    e = bpy.data.objects.new('eye', None); bpy.context.scene.collection.objects.link(e); e.location = eye
    nb = C.tris(bo); nw = C.tris([o for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith('wheel-')]); ns = C.tris(so)
    fp = C.export(key); print(f'EXPORTED {key} body={nb} wheels={nw} steer={ns} -> {fp}', flush=True)
    print(f'EYE {key} gltf=({eye[0]:.3f}, {eye[2]:.3f}, {-eye[1]:.3f})', flush=True)


# ------------------------------------------------------------------ 复古踏板摩托：奶油黄、弧形前挡板包住车头、圆鼓鼓的侧盖、宽脚踏板、棕坐垫、镀铬后货架
def scooter():
    lib.reset()
    YF, YR, R = -.62, .58, .23
    cr = mat('c_body', '#efe0a8', .45); crs = mat('c_side', '#efe0a8', .45); cr2 = mat('c_body2', '#e6d3a0', .5); seat = mat('i_seat', '#7a4a2c', .75); dark = mat('c_frame', '#3a3d41', .6)
    chrome = mat('c_trim', '#dcdad2', .25, .6); black = mat('c_black', '#26282b', .6); rub = mat('c_rubber', '#5b5348', .85)
    head = mat('c_headlight', '#fff4dc', .3, 0, 1.6, lit=True); tail = mat('c_taillight', '#e2403a', .35, 0, 1.4, lit=True); amber = mat('c_amber', '#f0a030', .3, 0, 1.0, lit=True)
    gauge = mat('i_gauge', '#7fe0ff', .2, 0, 1.4, lit=True); grip = mat('c_grip', '#7a4a2c', .8)
    for m in (dark, chrome, black, rub, head, tail, amber, gauge, grip): lib.bevel(m, 0)
    # 前挡泥板：包住前轮上半圈（细分曲面）
    fender((YF, R), R, .11, .03, cr, 15, 160, 6)
    # 前叉（单侧摇臂式）+ 鼓刹盖
    pipe([(.07, YF, R), (.07, YF + .05, R + .2), (.05, -.5, .8)], .028, dark)
    cyl(.07, YF, R, .05, .03, chrome, 14, axis='X')
    cyl(-.07, YF, R, .12, .006, chrome, 20, axis='X'); box(-.075, YF + .07, R + .05, .03, .06, .08, mat('c_caliper', '#8a8f94', .4, .4))   # 照维斯帕 Primavera：前碟刹 + 卡钳
    # 弧形前挡板（前面鼓、背面平，下宽中鼓上收、往后倾），整块细分曲面；中间一道镀铬饰条
    loft_z([(.24, -.45, .26, .1, .035), (.42, -.49, .3, .13, .04), (.64, -.52, .29, .13, .04), (.86, -.52, .23, .11, .035), (1.0, -.5, .14, .08, .03), (1.07, -.48, .08, .045, .02)], cr, 16)   # 比车座宽、包住车头（返修加宽 25%）
    pipe([(0, -.632, .32), (0, -.648, .6), (0, -.632, .88)], .012, chrome)
    for sd in (1, -1): P2.superellipsoid((sd * .2, -.58, .86), (.035, .03, .025), .6, amber, 10, 6)
    # 宽脚踏板（略圆的板，细分）+ 防滑胶条
    loft_y([(-.44, .26, .17, .055, .3), (-.1, .25, .185, .055, .3), (.12, .26, .18, .06, .3), (.24, .31, .15, .07, .35)], cr2, 10)
    for k in range(6): box(0, -.4 + k * .1, .305, .3, .035, .012, rub)
    # 后车身：一整块圆鼓鼓的侧盖（尾部收窄上翘），细分曲面；侧面散热槽
    loft_y([(.02, .36, .1, .1, .7), (.16, .45, .21, .19, .6), (.4, .5, .255, .245, .55), (.64, .55, .235, .235, .55), (.84, .61, .14, .16, .6), (.93, .64, .05, .07, .7)], crs, 16)   # 侧盖 1 级细分（截面加密到 16 段补圆润，面数压回 1.5 万内）
    for sd in (1, -1):
        for k in range(3): box(sd * .245, .44 + k * .06, .56, .012, .04, .014, dark)
    # 坐垫（棕色、圆润，细分）+ 坐垫下黑边
    loft_y([(-.02, .76, .1, .045, .5), (.12, .79, .165, .065, .45), (.44, .8, .165, .065, .45), (.62, .79, .13, .055, .5)], seat)
    box(0, .3, .725, .3, .64, .02, black)
    # 镀铬后货架（圆管）+ 尾灯 + 转向灯
    for sd in (1, -1): pipe([(sd * .14, .55, .8), (sd * .14, .78, .82), (sd * .12, .86, .8)], .013, chrome)
    for k in range(4): pipe([(-.14, .6 + k * .07, .82), (.14, .6 + k * .07, .82)], .01, chrome, 6)
    box(0, .91, .63, .15, .04, .08, tail)
    pipe([(0, .88, .58), (0, .96, .5)], .012, dark, 6); box(0, .97, .4, .18, .015, .1, dark)                                   # 牌照架（车牌由 vehicle_plates 贴）
    box(0, .975, .36, .06, .012, .02, tail)
    for sd in (1, -1): P2.superellipsoid((sd * .17, .88, .62), (.03, .02, .02), .6, amber, 8, 5)
    # 发动机 / 无级变速罩（左侧、圆润）+ 排气管（圆管 + 圆润消声器）
    P2.superellipsoid((.13, .38, .26), (.07, .22, .1), .7, cr2, 14, 8)
    cyl(.1, YR, R, .09, .07, dark, 18, axis='X')
    pipe([(-.05, .1, .2), (-.1, .25, .18), (-.13, .42, .24)], .022, chrome)
    loft_y([(.4, .25, .045, .045, 1, -.13), (.5, .27, .065, .065, 1, -.13), (.72, .32, .06, .06, 1, -.13), (.78, .33, .035, .035, 1, -.13)], mat('c_muffler', '#cfcbc0', .3, .5), 10)
    pipe([(-.08, .05, .22), (-.24, .14, .02)], .015, dark)                                       # 侧撑
    def st():
        # 车把罩（圆润、细分）+ 圆大灯（镀铬圈 + 灯罩）+ 车把（圆管）+ 棕握把 + 圆后视镜 + 仪表
        loft_y([(-.13, .02, .07, .06, .6), (-.05, .03, .16, .085, .55), (.05, .02, .15, .08, .55), (.12, .0, .07, .05, .6)], cr)
        cyl(0, -.17, .03, .1, .06, chrome, 24, axis='Y'); cyl(0, -.18, .03, .085, .02, head, 24, axis='Y')
        pipe([(-.38, .02, .0), (-.15, .0, .02), (.15, .0, .02), (.38, .02, .0)], .014, chrome)
        for sd in (1, -1):
            pipe([(sd * .3, .02, .0), (sd * .4, .02, .0)], .022, grip)
            pipe([(sd * .2, .0, .02), (sd * .25, .02, .2), (sd * .27, .03, .3)], .009, chrome, 6)
            sph(sd * .27, .03, .33, .045, chrome, 12, sz=.6)
        box(0, .08, .09, .1, .02, .05, gauge)
    finish('moto_scooter', YF, YR, R, .11, '#d8d3c4', 6, 'spoke', (0, -.52, 1.0), 18, (0, .2, 1.58), st)


# ------------------------------------------------------------------ 街车摩托：红色油箱、裸露四缸（缸体散热片）、四根排气弯管 + 消声器、倒置前叉、圆大灯、短尾
def sport():
    lib.reset()
    YF, YR, R = -.72, .68, .3
    red = mat('c_body', '#d63a30', .35); black = mat('c_black', '#26282b', .6); eng = mat('c_engine', '#3a3d41', .45, .3); fin = mat('c_fin', '#5a5e63', .4, .4)
    alu = mat('c_trim', '#b9bec3', .3, .6); seat = mat('i_seat', '#2a2c30', .8); gold = mat('c_fork', '#c9a24a', .3, .7)
    head = mat('c_headlight', '#fff4dc', .3, 0, 1.6, lit=True); tail = mat('c_taillight', '#e2403a', .35, 0, 1.4, lit=True); amber = mat('c_amber', '#f0a030', .3, 0, 1.0, lit=True)
    gauge = mat('i_gauge', '#7fe0ff', .2, 0, 1.4, lit=True); exh = mat('c_exhaust', '#cfcac2', .22, .7); spring = mat('c_spring', '#d8442c', .4)
    for m in (black, alu, gold, head, tail, amber, gauge, exh, spring, fin): lib.bevel(m, 0)
    lib.bevel(eng, .02)
    hd = V((0, -.5, .98))
    # 车架（黑色圆管）：转向头 → 油箱下脊梁 → 座下；两侧下管抱住发动机
    pipe([hd, (0, -.25, .9), (0, .05, .82), (0, .4, .78), (0, .62, .82)], .03, black)
    for sd in (1, -1):
        pipe([hd + V((sd * .05, 0, -.04)), (sd * .11, -.32, .62), (sd * .12, -.12, .36), (sd * .12, .12, .34)], .022, black)
        pipe([(sd * .12, .1, .38), (sd * .1, .4, .34), (sd * .07, YR, R)], [.035, .03, .025], alu)          # 摇臂
    # 倒置前叉：上段金色粗管 + 下段黑色细管 + 叉帽；上下连接板
    ax = V((0, YF, R)); top = V((0, -.53, 1.02)); mid = ax.lerp(top, .42)
    for sd in (1, -1):
        o = V((sd * .085, 0, 0))
        pipe([ax + o, mid + o], .026, black); pipe([mid + o, top + o], .04, gold); cyl(sd * .085, top.y, top.z, .03, .03, black, 10)
    box(0, top.y, top.z - .02, .26, .08, .04, black); box(0, top.y + .02, top.z - .14, .24, .07, .04, black)
    fender((YF, R), R, .07, .022, red, 40, 125, 6)
    cyl(-.09, YF, R, .14, .008, alu, 24, axis='X'); cyl(.09 - .008, YF, R, .14, .008, alu, 24, axis='X')              # 前双碟
    for sd in (1, -1): box(sd * .1, YF + .04, R + .1, .03, .07, .1, black)                                              # 卡钳
    # 红色油箱（鼓鼓的、两侧收腰）+ 油箱盖；黑色坐垫（细分）；红色短尾罩（细分）
    loft_y([(-.53, .97, .09, .065, .6), (-.4, 1.02, .19, .12, .55), (-.2, 1.01, .215, .125, .55), (-.04, .96, .17, .1, .6), (.04, .92, .1, .07, .6)], red)
    cyl(0, -.3, 1.135, .04, .015, alu, 14)
    loft_y([(.0, .9, .11, .045, .5), (.18, .905, .145, .06, .45), (.4, .93, .125, .055, .45), (.55, .965, .08, .04, .5)], seat)
    loft_y([(.44, .9, .11, .05, .6), (.6, .94, .095, .06, .6), (.78, .97, .06, .05, .6), (.86, .975, .03, .03, .7)], red)
    box(0, .88, .95, .1, .04, .045, tail)
    pipe([(0, .76, .9), (0, .9, .78), (0, .98, .62)], .02, black); box(0, .99, .6, .17, .02, .11, black)               # 牌照架
    for sd in (1, -1): pipe([(sd * .05, .9, .74), (sd * .12, .92, .74)], .008, black, 6); P2.superellipsoid((sd * .13, .92, .74), (.025, .03, .02), .6, amber, 8, 5)
    for sd in (1, -1): box(sd * .14, .22, .66, .02, .2, .14, black)                                                    # 侧板
    # 发动机：曲轴箱 + 四个缸（一片片散热片）+ 缸头盖 + 前面的水箱
    box(0, -.04, .22, .44, .5, .3, eng); P2.superellipsoid((-.24, -.02, .32), (.03, .12, .1), .7, eng, 12, 6); P2.superellipsoid((.24, -.02, .32), (.03, .12, .1), .7, eng, 12, 6)
    for j in range(8):
        t = j / 7; y = -.1 - .07 * t; z = .54 + .27 * t
        bar((-.22, y, z), (.22, y, z), .2 - .03 * (j % 2), .012, fin)                                                 # 散热片（一片宽一片窄）
    for k in range(4): x = -.165 + k * .11; bar((x, -.1, .52), (x, -.17, .82), .085, .085, eng)                         # 缸体
    loft_y([(-.26, .86, .2, .04, .4), (-.16, .88, .22, .05, .4), (-.06, .86, .2, .04, .4)], mat('c_head', '#8f949a', .3, .6), 10)   # 缸头盖
    box(0, -.4, .64, .4, .05, .34, black)
    for k in range(6): box(0, -.43, .5 + k * .055, .38, .01, .012, alu)                                                 # 水箱格栅
    # 四根排气弯管（圆管）→ 集合 → 消声器（右下、上翘，细分）
    for k in range(4):
        x = -.165 + k * .11
        pipe([(x, -.2, .62), (x, -.3, .52), (x * .7, -.34, .34), (x * .45, -.24, .2), (x * .2 + .06, -.02, .16), (.1, .18, .2)], .02, exh, 8)
    pipe([(.1, .18, .2), (.14, .34, .27)], .03, exh)
    loft_y([(.32, .27, .05, .05, 1, .15), (.4, .3, .075, .075, 1, .15), (.68, .38, .07, .07, 1, .15), (.74, .4, .04, .04, 1, .15)], mat('c_muffler', '#c8c3ba', .25, .7), 12)
    # 照本田 CB650R：后碟刹 + 卡钳、链条（大小链轮 + 上下两道链）、后轮小挡泥
    cyl(-.1, YR, R, .11, .006, alu, 20, axis='X'); box(-.11, YR - .06, R + .06, .03, .06, .08, black)
    cyl(.12, YR, R, .12, .008, black, 18, axis='X'); cyl(.12, .06, .26, .045, .02, black, 12, axis='X')
    for z0, z1 in ((.26 + .045, R + .12), (.26 - .045, R - .12)): bar((.13, .06, z0), (.13, YR, z1), .012, .016, mat('c_chain', '#55595e', .5, .5))
    fender((YR, R), R, .06, .018, black, 70, 140, 4)
    # 后单减震（黑杆 + 红弹簧圈）
    pipe([(0, .3, .7), (0, .42, .42)], .022, black)
    for k in range(7):
        c_ = V((0, .3, .7)).lerp(V((0, .42, .42)), .15 + k * .1)
        bar(c_ + V((-.04, 0, 0)), c_ + V((.04, 0, 0)), .02, .012, spring)
    for sd in (1, -1): pipe([(sd * .12, .26, .4), (sd * .2, .26, .38)], .015, alu, 6)                                   # 脚踏
    pipe([(-.08, .1, .26), (-.24, .18, .02)], .016, black)                                                             # 侧撑
    def st():
        # 圆大灯：黑灯壳 + 镀铬圈 + 灯罩；圆仪表；车把（黑圆管）+ 握把；后视镜
        sph(0, -.13, -.12, .1, black, 16, sz=.9); cyl(0, -.2, -.12, .1, .04, alu, 24, axis='Y'); cyl(0, -.205, -.12, .086, .02, head, 24, axis='Y')
        cyl(0, .04, .06, .065, .04, black, 18); cyl(0, .04, .085, .055, .004, gauge, 18)
        pipe([(-.4, .03, .0), (-.15, .0, .03), (.15, .0, .03), (.4, .03, .0)], .015, black)
        for sd in (1, -1):
            pipe([(sd * .32, .03, .0), (sd * .42, .035, .0)], .022, black)
            pipe([(sd * .22, .0, .03), (sd * .26, .0, .2), (sd * .29, .0, .27)], .008, black, 6)
            P2.superellipsoid((sd * .31, .0, .3), (.06, .012, .04), .7, black, 12, 6)
            P2.superellipsoid((sd * .14, -.16, -.12), (.025, .02, .02), .6, amber, 8, 5)
    finish('moto_sport', YF, YR, R, .17, '#2a2c2f', 5, 'y', (0, -.52, 1.06), 24, (0, .22, 1.62), st, rimr=.66)


ALL = {'moto_scooter': scooter, 'moto_sport': sport}
if __name__ == '__main__':
    for k in (lib.ARGS or list(ALL)): ALL[k]()
