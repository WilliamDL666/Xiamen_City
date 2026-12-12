# 汽车外壳第二版（生图建模 2026-11-30，方案 A 返工）：沿特征线布线的细分曲面笼子 → 整车一张封闭网格
# 做法：
#   1. 每条「特征线」（车底中线、门槛、腰线折痕、肩线、窗沿、车顶边……）是一条从车头到车尾的 3D 曲线：给侧视高度 z(x)、俯视半宽 lat(x) 的控制点，
#      两端按圆角收到中线（lat=0），车头 / 车尾的侧视轮廓由每条线的起止 x 决定。所有特征线在同一组「站位」取点，相邻两条线、相邻两个站位围成一个四边面
#   2. 左右镜像 → 一张封闭网格；每个面按位置挑材质（车窗、灯、格栅、车身……）；特征线可以加折痕
#   3. Catmull-Clark 细分 1 级 → 轮拱：布尔减圆柱（封闭网格，切口干净、轮罩内衬自动生成）
#   4. 车窗：窗面往里挤 4 厘米，侧壁 = 黑色窗框，窗面删掉换成半透明曲面玻璃；灯 / 格栅 / 尾灯：往里挤，底面换灯 / 格栅材质
# 坐标：x = 离车头的距离（0..L），lat = 半宽，z 朝上；Blender 里 Y = x - L/2（车头朝 -Y），驾驶座在 +X
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
try:      # 在 Blender 外面也能 import（只用特征线几何时）
    import bpy, bmesh
    from mathutils import Vector, Matrix
    from mathutils.bvhtree import BVHTree
    import lib
except ImportError: bpy = None


# ------------------------------------------------------------------ 插值
def pchip(pts):
    """单调三次插值（Fritsch-Carlson）：过控制点、不过冲；pts=[(x,v)...] x 递增；也可以直接给常数"""
    if isinstance(pts, (int, float)): c = float(pts); return lambda x: c
    if callable(pts): return pts
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]; n = len(xs)
    if n == 1: return lambda x: ys[0]
    h = [xs[i + 1] - xs[i] for i in range(n - 1)]; d = [(ys[i + 1] - ys[i]) / h[i] for i in range(n - 1)]
    m = [0.0] * n; m[0] = d[0]; m[-1] = d[-1]
    for i in range(1, n - 1):
        if d[i - 1] * d[i] <= 0: m[i] = 0.0
        else:
            w1 = 2 * h[i] + h[i - 1]; w2 = h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])
    def f(x):
        if x <= xs[0]: return ys[0] + m[0] * (x - xs[0]) * 0
        if x >= xs[-1]: return ys[-1]
        k = 0
        while x > xs[k + 1]: k += 1
        t = (x - xs[k]) / h[k]; t2 = t * t; t3 = t2 * t
        return (2 * t3 - 3 * t2 + 1) * ys[k] + (t3 - 2 * t2 + t) * h[k] * m[k] + (-2 * t3 + 3 * t2) * ys[k + 1] + (t3 - t2) * h[k] * m[k + 1]
    return f


def endround(u, p):
    u = min(max(u, 0.0), 1.0); return (1 - (1 - u) ** p) ** (1 / p)


class Row:
    """一条特征线。xs/xe：车头 / 车尾在中线上的位置；lat、z：控制点（或函数 x→值）；rf/rb：俯视圆角长度；p：圆角形状（2 = 圆，越大越方）"""
    def __init__(s, name, xs, xe, lat, z, rf=.35, rb=.3, p=2.2, center=False):
        s.name = name; s.xs = xs; s.xe = xe; s.lat = pchip(lat); s.z = pchip(z); s.rf = rf; s.rb = rb; s.p = p; s.center = center

    def x_of(s, t, L, F, R):
        if t <= F: return s.xs + t * (F - s.xs) / F
        if t >= L - R: return (L - R) + (t - (L - R)) * (s.xe - (L - R)) / R
        return t

    def at(s, t, L, F, R):
        x = s.x_of(t, L, F, R)
        if s.center: return x, 0.0, s.z(x)
        e = min(endround((x - s.xs) / s.rf, s.p), endround((s.xe - x) / s.rb, s.p))
        return x, max(s.lat(x), 0.0) * e, s.z(x)


# ------------------------------------------------------------------ 笼子 → 网格
class Body:
    """sp: L、W、rows（Row 列表，从车底中线到车顶中线）、st（站位 t 列表，0..L）、F/R（车头 / 车尾过渡区长度）"""
    def __init__(s, sp):
        s.sp = sp; s.L = sp['L']; s.Lc = sp.get('Lc', s.L); s.rows = sp['rows']; s.st = sp['st']; s.F = sp.get('F', .7); s.R = sp.get('R', .6)
        s.ri = {r.name: i for i, r in enumerate(s.rows)}
        s.P = [[r.at(t, s.L, s.F, s.R) for r in s.rows] for t in s.st]   # P[j][i] = (x, lat, z)

    def Y(s, x): return x - s.Lc / 2          # Lc：整车长（货车的车头笼子比整车短，原点要在整车中间）

    def row_at(s, name, x):
        r = s.rows[s.ri[name]]
        # 反解：给 x 求这条线上的点（中段 t = x）
        return r.at(x, s.L, s.F, s.R) if s.F <= x <= s.L - s.R else r.at(s._t_of(r, x), s.L, s.F, s.R)

    def _t_of(s, r, x):
        lo, hi = 0.0, s.L
        for _ in range(40):
            m = (lo + hi) / 2
            if r.x_of(m, s.L, s.F, s.R) < x: lo = m
            else: hi = m
        return (lo + hi) / 2

    def cage(s, face_mat, mats, creases=()):
        """face_mat(i, j, x, lat, z) → 材质名（i = 下面那条特征线的序号，j = 站位序号）；creases: [(特征线名, x0, x1, 值)] 或 [('@st', j, i0, i1, 值)]"""
        me = bpy.data.meshes.new('cage'); bm = bmesh.new()
        names = list(mats.keys()); midx = {n: k for k, n in enumerate(names)}
        nS, nR = len(s.st), len(s.rows); V = {}
        def vert(j, i, sd):
            x, lat, z = s.P[j][i]
            on_c = lat < 1e-6
            key = (j, i, 0 if on_c else sd)
            if key not in V: V[key] = bm.verts.new((sd * lat if not on_c else 0.0, s.Y(x), z))
            return V[key]
        F = {}
        for j in range(nS - 1):
            for i in range(nR - 1):
                x = sum(s.P[jj][ii][0] for jj in (j, j + 1) for ii in (i, i + 1)) / 4
                lat = sum(s.P[jj][ii][1] for jj in (j, j + 1) for ii in (i, i + 1)) / 4
                z = sum(s.P[jj][ii][2] for jj in (j, j + 1) for ii in (i, i + 1)) / 4
                mn = face_mat(i, j, x, lat, z)
                if mn == 'hole': continue          # 生图建模 12-13：开口（敞篷车顶、皮卡货斗）
                for sd in (1, -1):
                    q = [vert(j, i, sd), vert(j + 1, i, sd), vert(j + 1, i + 1, sd), vert(j, i + 1, sd)]
                    uq = []
                    for v in q:
                        if v not in uq: uq.append(v)
                    if len(uq) < 3: continue
                    if sd < 0: uq.reverse()
                    try:
                        f = bm.faces.new(uq); f.material_index = midx[mn]; f.smooth = True; F[(j, i, sd)] = f
                    except ValueError: pass
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        # 折痕
        cl = bm.edges.layers.float.get('crease_edge') or bm.edges.layers.float.new('crease_edge')
        for c in creases:
            if c[0] == '@st':
                _, j, i0, i1, val = c
                for i in range(i0, i1):
                    for sd in (1, -1):
                        e = bm.edges.get((vert(j, i, sd), vert(j, i + 1, sd)))
                        if e: e[cl] = val
            else:
                nm, x0, x1, val = c; i = s.ri[nm]
                for j in range(nS - 1):
                    if x0 <= s.P[j][i][0] <= x1 and x0 <= s.P[j + 1][i][0] <= x1:
                        for sd in (1, -1):
                            e = bm.edges.get((vert(j, i, sd), vert(j + 1, i, sd)))
                            if e: e[cl] = val
        bm.to_mesh(me); bm.free()
        for n in names: me.materials.append(mats[n])
        ob = bpy.data.objects.new('body_cage', me); bpy.context.scene.collection.objects.link(ob)
        s.mat_names = names
        return ob


def apply_mods(ob):
    dg = bpy.context.evaluated_depsgraph_get(); ev = ob.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=True, depsgraph=dg)
    ob.modifiers.clear(); old = ob.data; ob.data = me; bpy.data.meshes.remove(old)
    return ob


def subdivide(ob, levels=1):
    m = ob.modifiers.new('ss', 'SUBSURF'); m.levels = levels; m.render_levels = levels; m.quality = 3
    try: m.use_creases = True
    except Exception: pass
    return apply_mods(ob)


def cut_wheel_wells(ob, wells, liner):
    """wells: [(x 轴心离车头, z 轴心, 半径, 内侧 lat, 外侧 lat)]；两侧都切；切出来的面用 liner 材质"""
    L = ob['L']
    if liner.name not in [m.name for m in ob.data.materials]: ob.data.materials.append(liner)
    for (x, z, r, lin, lout) in wells:
        for sd in (1, -1):
            bm = bmesh.new()
            bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=40, radius1=r, radius2=r, depth=lout - lin)
            for v in bm.verts: v.co = Vector((v.co.z + sd * (lin + lout) / 2, v.co.x + x - L / 2, v.co.y + z))
            me = bpy.data.meshes.new('cut'); bm.to_mesh(me); bm.free(); me.materials.append(liner)
            c = bpy.data.objects.new('cut', me); bpy.context.scene.collection.objects.link(c)
            b = ob.modifiers.new('bool', 'BOOLEAN'); b.operation = 'DIFFERENCE'; b.object = c; b.solver = 'EXACT'
            try: b.material_mode = 'TRANSFER'
            except Exception: pass
            apply_mods(ob); bpy.data.objects.remove(c)


def recess(bm, faces, depth, wall_mat, cap_mat=None, delete_cap=False):
    """把一组面往里挤 depth（沿区域法线）：侧壁 = wall_mat；底面换 cap_mat，或删掉（车窗开口）。返回底面"""
    faces = [f for f in faces if f.is_valid]
    if not faces: return []
    ret = bmesh.ops.extrude_face_region(bm, geom=faces, use_keep_orig=False)
    cap = [g for g in ret['geom'] if isinstance(g, bmesh.types.BMFace)]
    bmesh.ops.delete(bm, geom=faces, context='FACES_ONLY')     # extrude_face_region 不删原来的面（Blender 的挤出操作是自己再删一遍）
    for f in cap: f.normal_update()
    cv = {v for f in cap for v in f.verts}; nrm = {v: Vector() for v in cv}
    for f in cap:
        for v in f.verts: nrm[v] += f.normal
    for v in cv:
        if nrm[v].length > 0: v.co -= nrm[v].normalized() * depth
    capset = set(cap)
    for v in cv:
        for f in v.link_faces:
            if f not in capset: f.material_index = wall_mat
    if cap_mat is not None:
        for f in cap: f.material_index = cap_mat
    if delete_cap:
        bmesh.ops.delete(bm, geom=cap, context='FACES_ONLY'); return []
    return cap


def bisect_split(bm, pts, L):
    """沿侧视折线 pts=[(x,z)...] 把网格切一刀（每段一个平面），后面按面中心在线上 / 线下分材质"""
    for k, ((x0, z0), (x1, z1)) in enumerate(zip(pts, pts[1:])):
        dx, dz = x1 - x0, z1 - z0; n = Vector((0, -dz, dx)).normalized()
        lo = -1e9 if k == 0 else x0 - .02; hi = 1e9 if k == len(pts) - 2 else x1 + .02     # 每段只切自己那一截（不然一刀切穿整车，面数翻倍）
        fs = [f for f in bm.faces if any(lo <= v.co.y + L / 2 <= hi for v in f.verts) and min(v.co.z for v in f.verts) - .05 < max(z0, z1) and max(v.co.z for v in f.verts) + .05 > min(z0, z1)]
        if not fs: continue
        es = list({e for f in fs for e in f.edges}); vs = list({v for f in fs for v in f.verts})
        bmesh.ops.bisect_plane(bm, geom=vs + es + fs, dist=1e-5, plane_co=Vector((0, (x0 + x1) / 2 - L / 2, (z0 + z1) / 2)), plane_no=n)


def finish(ob, mats, split=None, glass_off=.016, win_depth=.035, tail_outline=False, bands=()):
    """细分 + 轮拱之后：两色分界、车窗开口 + 玻璃、灯 / 尾灯 / 格栅凹进去。mats：材质名 → 材质（要和 ob 上的一致，缺的补上）"""
    me = ob.data
    names = [m.name for m in me.materials]
    def mi(key):
        m = mats[key]
        if m.name not in names: me.materials.append(m); names.append(m.name)
        return names.index(m.name)
    for k in mats: mi(k)
    bm = bmesh.new(); bm.from_mesh(me); L = ob['L']
    def fx(f): c = f.calc_center_median(); return c.y + L / 2, c.z, abs(c.x)
    if split is not None:
        xs = [i * L / 40 for i in range(41)]; bisect_split(bm, [(x, split(x)) for x in xs][::4] + [(L, split(L))], L)
        bi, b2 = mi('body'), mi('body2')
        for f in bm.faces:
            if f.material_index == bi:
                x, z, _ = fx(f)
                if z > split(x): f.material_index = b2
    # 色带：bands = [(下沿函数, 上沿函数, 材质名)]，车身色的面落在两条线之间就换色（警车蓝腰线 / 蓝裙边）
    for lo, hi, key in bands:
        xs = [i * L / 48 for i in range(49)]
        for fn in (lo, hi):
            if fn is not None: bisect_split(bm, [(x, fn(x)) for x in xs][::3] + [(L, fn(L))], L)
        bi, ki = mi('body'), mi(key)
        for f in bm.faces:
            if f.material_index == bi:
                x, z, _ = fx(f)
                if (lo is None or z > lo(x)) and (hi is None or z < hi(x)): f.material_index = ki
    bm.normal_update()
    # 玻璃：车窗面复制一份往里收
    wi = mi('win'); gbm = bm.copy()
    bmesh.ops.delete(gbm, geom=[f for f in gbm.faces if f.material_index != wi], context='FACES')
    gbm.normal_update()
    for v in gbm.verts:
        n = Vector()
        for f in v.link_faces: n += f.normal
        if n.length: v.co -= n.normalized() * glass_off
    gme = bpy.data.meshes.new('glass'); gbm.to_mesh(gme); gbm.free()
    for m in me.materials: gme.materials.append(m)
    gob = bpy.data.objects.new('body_glass', gme); bpy.context.scene.collection.objects.link(gob)
    for p in gme.polygons: p.use_smooth = True
    # 开口 + 窗框
    fr = mi('frame')
    recess(bm, [f for f in bm.faces if f.material_index == wi], win_depth, fr, delete_cap=True)
    # 灯：凹进去，底面再内缩一圈做发光轮廓
    def lamp(key, depth, ring_key, ring_w, cap_key=None):
        if key not in mats: return
        k = mi(key); fs = [f for f in bm.faces if f.material_index == k]
        cap = recess(bm, fs, depth, fr if key != 'tail' else mi('tailframe') if 'tailframe' in mats else fr, mi(cap_key) if cap_key else None)
        if ring_key and cap:
            r = bmesh.ops.inset_region(bm, faces=cap, thickness=ring_w, depth=0, use_even_offset=True)
            for f in r['faces']: f.material_index = mi(ring_key)
    lamp('lamp', .03, 'head', .014)
    if tail_outline: lamp('tail', .02, 'tail', .022, cap_key='tailframe')      # 深色灯罩 + 一圈红色灯带
    else: lamp('tail', .018, 'tailframe' if 'tailframe' in mats else None, .012)
    for key, d in (('grille', .035), ('black', .035)):
        if key in mats:
            k = mi(key); recess(bm, [f for f in bm.faces if f.material_index == k], d, mi('black') if 'black' in mats else fr)
    bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    return gob


def ribbon(pts, nrms, w, m, out=.003):
    """贴着车身的一条细带（门缝、腰线饰条……）：pts 是车身表面上的点、nrms 是法线"""
    bm = lib.bm_of(m); prev = None
    for k, (p, n) in enumerate(zip(pts, nrms)):
        t = (pts[min(k + 1, len(pts) - 1)] - pts[max(k - 1, 0)]).normalized(); s = n.cross(t).normalized()
        a = bm.verts.new(p + n * out + s * w / 2); b = bm.verts.new(p + n * out - s * w / 2)
        if prev: bm.faces.new((prev[0], prev[1], b, a))
        prev = (a, b)


class Query:
    """给内饰 / 小件用：在成品车身上打射线量尺寸（代替旧版 Car 的 surf_y / zt / roof_z）"""
    def __init__(s, body, ob, cab):
        s.b = body; s.L = body.Lc; s.W = body.sp['W']; s.cab = cab; s.sp = body.sp
        bm = bmesh.new(); bm.from_mesh(ob.data); bm.transform(ob.matrix_world); s.bvh = BVHTree.FromBMesh(bm); bm.free()
    def Y(s, x): return x - s.L / 2
    def surf_y(s, x, z):
        h = s.bvh.ray_cast(Vector((3, s.Y(x), z)), Vector((-1, 0, 0)))
        return h[0].x if h[0] is not None else s.W / 2 * .9
    def top_z(s, x, lat=0.0):
        h = s.bvh.ray_cast(Vector((lat, s.Y(x), 5)), Vector((0, 0, -1)))
        return h[0].z if h[0] is not None else 1.0
    def zt(s, x): return s.b.row_at('g0', x)[2]
    def belt_z(s, x): return s.b.row_at('g0', x)[2]
    def roof_z(s, x): return s.b.row_at('top', x)[2]
    def end_y(s, z, front=True, lat=0.0):
        d = Vector((0, 1, 0)) if front else Vector((0, -1, 0))
        h = s.bvh.ray_cast(Vector((lat, -s.L if front else s.L, z)), d)
        return h[0].y if h[0] is not None else (-s.L / 2 if front else s.L / 2)
    def on_surface(s, x, z, side=1, out=.004):
        """车身侧面 (x, z) 处的点和法线（往外偏 out）"""
        h = s.bvh.ray_cast(Vector((side * 3, s.Y(x), z)), Vector((-side, 0, 0)))
        if h[0] is None: return None, None
        return h[0] + h[1] * out, h[1]
