# 街上车流（汽车第二批，2026-11-30）公共库：第一批的细分笼子模板 + 小件，但不做内饰
#   build_car(key, S, COL, det, ...)：笼子车身 + 轮子 + det 小件 → finish(key)
#   finish(key, target, lo)：整车减面到 target（3k–6k）导出 assets/cars/<key>.glb；再把小件扔掉、减到 lo 导出 <key>_lo.glb（远处用）
#   rider(...)：Q 版骑手 / 司机（电动车、三轮车、观光车用，和街上行人一个画风）
# 节点约定同第一批：wheel-*（轮心原点，street.js 现在不转轮子）、body；材质 toy=1、车窗 glass=1、车灯 lit=1
import os, sys, math, random
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import bpy, bmesh
from mathutils import Vector, Matrix
import lib
from lib import mat, box, cyl, sph, bar
import cage as K
import carlib as C
import parts2 as P2
import sedan_parts as SP


def street_mats(COL):
    """车窗换成深色（街上车不做内饰，看不清里面就行）"""
    COL = dict(COL); COL.setdefault('glass', '#2f3d48')
    return COL


def shell(S, COL, split=None, spokes=6, style='spoke', rim=.66, tail_outline=False, bands=(), seg=14):
    """同 sedan_parts.shell，轮子分段少一点（街上车远看）"""
    b = K.Body(S.spec()); M = SP.materials(COL)
    cage_mats = {k: M[k] for k in ('body', 'body2', 'roof', 'frame', 'win', 'under', 'lamp', 'trim', 'grille', 'black', 'tail')}
    ob = b.cage(S.face_mat, cage_mats, S.CREASES); ob['L'] = b.Lc
    K.subdivide(ob, 1)
    K.cut_wheel_wells(ob, S.WELLS, mat('c_liner', '#26282b', .85))
    if bands: M['accent'] = mat('c_accent', COL.get('accent', '#2e4fa8'), .5)
    gob = K.finish(ob, M, split=split, tail_outline=tail_outline, bands=bands)
    cab = dict(ws=S.X['cowl'], rf=S.X['a_top'], rr=S.X['roof_end'], rw=S.X['deck'], roof=b.row_at('top', (S.X['a_top'] + S.X['roof_end']) / 2)[2])
    q = K.Query(b, ob, cab); q.M = M
    wheels(S.AXF, S.WB, S.TRACK, S.WR, S.WW, COL, spokes, style, rim, b.Y, seg)
    global _WSPEC; _WSPEC = (S.AXF, S.WB, S.TRACK, S.WR, S.WW, COL, rim, b.Y)   # finish() 做远处低模时换成简单轮子
    return ob, gob, b, q


def wheels(AXF, WB, TRACK, WR, WW, COL, spokes=6, style='spoke', rim=.66, Y=lambda x: x, seg=14, axles=None, simple=False):
    """四个轮子（或 axles=[(x, 名字前缀)...] 多根轴）；节点名 wheel-front-left 之类。simple：远处低模用的圆柱轮胎 + 轮毂盘"""
    axles = axles or [(AXF, 'front'), (AXF + WB, 'back')]
    for ax, nm in axles:
        for side, sd in (('left', 1), ('right', -1)):
            lib.BMS.clear()
            if simple:
                cyl(-WW / 2 if sd > 0 else -WW / 2, 0, 0, WR, WW, mat('c_tire', '#26282b', .9), 10, axis='X')
                cyl(WW / 2 + .002 if sd > 0 else -WW / 2 - .012, 0, 0, WR * rim, .01, mat('c_rim', COL['rim'], .42), 10, axis='X')
                C.group(f'wheel-{nm}-{side}', loc=(sd * TRACK / 2, Y(ax), WR), bevel=0); continue
            P2.wheel2(WR, WW, mat('c_tire', '#26282b', .9), mat('c_rim', COL['rim'], .42), mat('c_wheelin', '#1c1e21', .7), spokes, style, rim, side=sd, seg=seg, dish=COL.get('dish', .05))
            C.group(f'wheel-{nm}-{side}', loc=(sd * TRACK / 2, Y(ax), WR), bevel=0)


def build_car(key, S, COL, det, spokes=6, style='spoke', rim=.66, split=None, bands=(), tail_outline=False):
    lib.reset(); random.seed(3)
    COL = street_mats(COL)
    ob, gob, b, q = shell(S, COL, split, spokes, style, rim, tail_outline, bands)
    M = q.M
    lib.BMS.clear()
    det(S, q, M)
    body, bo = C.group('body', bevel=0)
    for o in (ob, gob): o.parent = body; o.name = 'body__' + o.name
    return b, q, M


def common_details(S, q, M, seams=None, handles=None, mirror_size=(.2, .11, .12), mirror_mat=None, handle_mat=None, wiper=True):
    """门缝 + 门把手 + 后视镜 + 雨刮（第一批 det 里重复的那一套）"""
    X = S.X; Y = q.Y
    belt = lambda x: q.belt_z(x) - .03
    seams = seams if seams is not None else [X['cowl'] + .06, (X['b0'] + X['b1']) / 2]
    for sd in (1, -1):
        for x in seams:
            pth = [(x, z) for z in (S.WR + .2, S.WR + .4, .8, belt(x))]
            P_, N_ = SP.surf_pts(q, pth, sd)
            if len(P_) > 1: K.ribbon(P_, N_, .007, M['black'], out=.002)
        for x in (handles if handles is not None else [X['b0'] - .3]):
            p, n = q.on_surface(x, q.belt_z(x) - .12, sd, 0)
            if p is not None: P2.door_handle(p, n, sd, handle_mat or M['body'], M['black'])
        x = X['sail'] - .07; p, n = q.on_surface(x, q.belt_z(x) + .01, sd, 0)
        if p is not None: P2.mirror(p, sd, mirror_mat or M['body'], M['frame'], M['black'], mirror_size)
    if wiper:
        zc = q.belt_z(X['cowl']) + .02
        for lat in (-.05, .5): bar((lat, Y(X['cowl'] + .05), zc), (lat - .52, Y(X['cowl'] + .1), zc + .05), .025, .012, M['black'])


def front_band(q, lats, z, w, m, front=True, out=.006, n=13):
    """车头 / 车尾表面上横贯的一条带（贯穿灯带、镀铬条）"""
    P_, N_ = [], []
    for k in range(n):
        lat = lats[0] + (lats[1] - lats[0]) * k / (n - 1); P_.append(Vector((lat, q.end_y(z, front, lat), z))); N_.append(Vector((0, -1 if front else 1, 0)))
    K.ribbon(P_, N_, w, m, out=out)


# ------------------------------------------------------------------ Q 版小人（骑手 / 司机）
def rider(base, yaw=0.0, seated=True, shirt='#4f86e0', pants='#3d4a63', skin='#f2c9a0', hair='#2b211c', helmet=None, arms_to=None, s=1.0, seg=10):
    """base = 屁股位置（Blender 坐标，车头朝 -Y）；arms_to = 手握的位置（车把）；返回头顶高度"""
    Ms, Mp, Mk, Mh = mat('p_shirt_' + shirt, shirt, .8), mat('p_pants_' + pants, pants, .85), mat('p_skin', skin, .7), mat('p_hair_' + hair, hair, .8)
    bx, by, bz = base
    # 躯干：椭球，稍微前倾
    SP.ellip(Vector((bx, by - .04 * s, bz + .3 * s)), (.17 * s, .12 * s, .26 * s), Ms, seg)
    # 头 + 头发 / 头盔
    hz = bz + .72 * s
    sph(bx, by - .06 * s, hz, .17 * s, Mk, seg)
    if helmet: sph(bx, by - .04 * s, hz + .04 * s, .185 * s, mat('p_helmet_' + helmet, helmet, .4), seg, half=True)
    else: sph(bx, by - .03 * s, hz + .03 * s, .175 * s, Mh, seg, half=True)
    # 腿：坐着 = 大腿往前、小腿往下
    for sd in (1, -1):
        hip = Vector((bx + sd * .09 * s, by, bz + .06 * s))
        knee = hip + Vector((0, -.36 * s, .02 * s)) if seated else hip + Vector((0, 0, -.38 * s))
        foot = knee + Vector((0, -.04 * s, -.38 * s))
        bar(hip, knee, .11 * s, .11 * s, Mp); bar(knee, foot, .1 * s, .1 * s, Mp)
        box(foot.x, foot.y - .05 * s, foot.z - .03 * s, .1 * s, .18 * s, .06 * s, mat('p_shoe', '#2d2f33', .7))
        sh = Vector((bx + sd * .19 * s, by - .05 * s, bz + .48 * s))
        hand = Vector(arms_to) + Vector((sd * .22 * s, 0, 0)) if arms_to else sh + Vector((0, -.3 * s, -.15 * s))
        el = (sh + hand) / 2 + Vector((sd * .04 * s, .04 * s, -.06 * s))
        bar(sh, el, .08 * s, .08 * s, Ms); bar(el, hand, .07 * s, .07 * s, Mk)
    return hz + .17 * s


# ------------------------------------------------------------------ 减面 + 导出
def _meshes(): return [o for o in bpy.data.objects if o.type == 'MESH']


def _apply_all(objs):
    dg = bpy.context.evaluated_depsgraph_get()
    for o in objs:
        if not o.modifiers: continue
        ev = o.evaluated_get(dg); me = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=True, depsgraph=dg)
        o.modifiers.clear(); old = o.data; o.data = me
        if old.users == 0: bpy.data.meshes.remove(old)


def _decimate(target, protect=40):
    objs = _meshes(); _apply_all(objs)
    n = C.tris(objs)
    if n <= target: return n
    big = [o for o in objs if C.tris([o]) > protect and 'light' not in o.name]; nb = C.tris(big); keep = n - nb   # 车灯 / 灯带不减（细条一减就碎）
    r = max(.05, (target - keep) / max(nb, 1))
    for o in big:
        m = o.modifiers.new('dec', 'DECIMATE'); m.decimate_type = 'COLLAPSE'; m.ratio = r
        try: m.use_collapse_triangulate = True
        except Exception: pass
    _apply_all(big)
    return C.tris(_meshes())


_WSPEC = None


def finish(key, target=5000, lo=1200, drop_lo=90, lo_keep=('light', 'amber', 'sign')):   # 车灯小件远处也留着（夜里要亮）
    """target：街上近处用的面数；lo：远处低模面数（小于 drop_lo 面的小件扔掉，名字含 lo_keep 里任一词的保留）"""
    n0 = C.tris(_meshes())
    n1 = _decimate(target)
    fp = C.export(key)
    print(f'EXPORTED {key} raw={n0} street={n1} -> {fp}', flush=True)
    for o in list(_meshes()):
        if (C.tris([o]) < drop_lo and not any(w in o.name for w in lo_keep)) or (_WSPEC and o.name.startswith('wheel-')): bpy.data.objects.remove(o)
    if _WSPEC:                                    # 轮子减面会碎成锯齿：远处低模直接换圆柱轮胎 + 轮毂盘
        for e in [o for o in bpy.data.objects if o.type == 'EMPTY' and o.name.startswith('wheel-')]: bpy.data.objects.remove(e)
        AXF, WB, TR, WR, WW, COL, rim, Yf = _WSPEC; lib.BMS.clear(); wheels(AXF, WB, TR, WR, WW, COL, rim=rim, Y=Yf, simple=True)
        lo = max(200, lo - 4 * 60)
    n2 = _decimate(lo)
    fp2 = C.export(key + '_lo')
    print(f'EXPORTED {key}_lo lo={n2} -> {fp2}', flush=True)
    return n1, n2


# ------------------------------------------------------------------ 大车（公交 / BRT / 观光车 / 小货车车斗）用的拼装件
def arch_profile(y0, y1, z0, z1, arches, r_top=0.0, seg=10, z_arch=None):
    """侧视轮廓（y 从车头 y0 到车尾 y1，z 从 z0 到 z1）：底边按 arches=[(轴心 y, 半径)] 挖半圆轮拱（圆心高 z_arch，默认 z0）；
    r_top：上面两个角的圆角半径。点从车头底角开始沿底边往车尾走，再沿顶边回来"""
    za = z_arch if z_arch is not None else z0
    pts = [(y0, z0)]
    for ay, r in sorted(arches):
        pts.append((ay - r, z0))
        for k in range(seg + 1):
            a = math.pi - math.pi * k / seg; pts.append((ay + math.cos(a) * r, za + math.sin(a) * r))
        pts.append((ay + r, z0))
    pts.append((y1, z0))
    if r_top > 0:
        for k in range(seg + 1):                 # 车尾上角：从侧边转到顶边
            a = math.pi / 2 * k / seg; pts.append((y1 - r_top + r_top * math.cos(a), z1 - r_top + r_top * math.sin(a)))
        for k in range(seg + 1):                 # 车头上角
            a = math.pi / 2 + math.pi / 2 * k / seg; pts.append((y0 + r_top + r_top * math.cos(a), z1 - r_top + r_top * math.sin(a)))
    else:
        pts += [(y1, z1), (y0, z1)]
    out = []
    for p in pts:
        if not out or abs(p[0] - out[-1][0]) > 1e-5 or abs(p[1] - out[-1][1]) > 1e-5: out.append(p)
    if abs(out[0][0] - out[-1][0]) < 1e-5 and abs(out[0][1] - out[-1][1]) < 1e-5: out.pop()
    return out


def extrude_profile(pts, x0, x1, m):
    """侧视轮廓 pts=[(y, z)...]（不闭合的点列，首尾自动连）沿 X 从 x0 拉到 x1：两块 ngon 侧面 + 一圈四边面"""
    bm = lib.bm_of(m)
    A = [bm.verts.new((x0, y, z)) for y, z in pts]; Bv = [bm.verts.new((x1, y, z)) for y, z in pts]
    n = len(pts)
    try: bm.faces.new(A[::-1]); bm.faces.new(Bv)
    except ValueError: pass
    for k in range(n):
        try: bm.faces.new((A[k], A[(k + 1) % n], Bv[(k + 1) % n], Bv[k]))
        except ValueError: pass


def side_strip(x, pts_lo, pts_hi, m, sd=1):
    """车身侧面（x 平面上）的一条色带：下沿 pts_lo、上沿 pts_hi（各是 [(y, z)...]，点数相同）"""
    bm = lib.bm_of(m); prev = None
    for (ya, za), (yb, zb) in zip(pts_lo, pts_hi):
        a = bm.verts.new((x, ya, za)); b = bm.verts.new((x, yb, zb))
        if prev:
            f = (prev[0], a, b, prev[1]) if sd > 0 else (prev[0], prev[1], b, a)
            try: bm.faces.new(f)
            except ValueError: pass
        prev = (a, b)


def export_two(key, make):
    """拼装件做的车（公交、BRT、观光车、三轮、两轮）：不减面（零碎小盒减不动、车身轮廓会被吃掉），
    make(lo=False) 拼近处版导出 <key>.glb；make(lo=True) 拼一个简化版（不倒角、不要车内座椅 / 小件、轮子少分段）导出 <key>_lo.glb"""
    out = []
    for lo in (False, True):
        lib.reset(); make(lo)
        n = C.tris(_meshes()); fp = C.export(key + ('_lo' if lo else ''))
        print(f'EXPORTED {key}{"_lo" if lo else ""} tris={n} -> {fp}', flush=True); out.append(n)
    return out
