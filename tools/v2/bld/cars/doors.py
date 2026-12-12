# 车门拆分（生图建模 2026-12-03，总策划派活「上下车要打开车门，不要放一块板子当车门」）
# 用法：blender -b -P tools/v2/bld/cars/doors.py -- car_benz_s [car_mint ...] [norender]
# 读 assets/cars/<key>.glb（已经由各车的建模脚本做好：body / wheel-* / interior / steer / eye），按下面 SPEC 里每扇门的侧视轮廓
#   把车身外壳、车窗玻璃、门上的小件（把手、后视镜、门缝线、镀铬条）、车里的门内饰板 / 扶手切出来，做成独立节点，再导出回原文件：
#   door_fl / door_fr / door_rl / door_rr   （f 前 r 后，l 左 = +X = 驾驶座一侧，r 右）
#     节点原点 = 铰链（门前沿、车身外表面），glTF 里绕本地 Y 轴转就是开门：左门 rotation.y 往负转（门尾往 +X 甩出去），右门往正转
#     门里面：门内饰板（i_door，和内饰同色）、门边厚度（车身色）；车身上门洞一圈门框（c_jamb 深灰），开门看不到空洞
#   cam_driver  空节点：驾驶员眼睛（= eye，车内视角用）
#   interior 里补一块车顶内衬（i_headliner），车里抬头不会看到天
# 已经拆过（有 door_* 节点）的文件跳过；改车身要先重跑那台车的建模脚本，再跑这个
import bpy, bmesh, math, os, sys, json
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import lib
import lux as LX

ROOT = lib.ROOT; OUT = os.path.join(ROOT, 'assets', 'cars'); IMG = os.path.join(ROOT, 'docs', 'img', 'cars', 'doors')
SKIP_MAT = ('liner', 'under', 'wheelin')
TEST = next((a[5:] for a in lib.ARGS if a.startswith('test=')), None)   # test=<目录>：结果和对照图写到那里，不覆盖 assets
if TEST: IMG = TEST


def sedan4(cowl, b0, b1, c, zk, zbelt, zrail, a_top, c_top=None, front_off=.06):
    """四门三厢 / 两厢：前门 = A 柱下缘到 B 柱，后门 = B 柱到 C 柱；窗沿以上前门前沿顺着 A 柱斜上去，B 柱留在车身上"""
    xm = (b0 + b1) / 2; x0 = cowl + front_off; z1 = zrail - .012; ct = c if c_top is None else c_top
    return [('f', [(x0, zk), (xm, zk), (xm, zbelt), (b0, zbelt), (b0, z1), (a_top + .04, z1), (x0, zbelt)]),
            ('r', [(xm, zk), (c, zk), (c, zbelt), (ct, z1), (b1, z1), (b1, zbelt), (xm, zbelt)])]


def coupe2(cowl, x1, zk, zbelt, zrail, a_top, x1_top=None, front_off=.06):
    x0 = cowl + front_off; z1 = zrail - .012
    return [('f', [(x0, zk), (x1, zk), (x1 if x1_top is None else x1_top, z1), (a_top + .04, z1), (x0, zbelt)])]


# 每台车：doors（侧视轮廓，x 从车头量、z 离地）、roof（车顶内衬：x0, x1, 顶高, 半宽）、inner（门内饰色）
SPEC = {
    'car_exec': dict(doors=sedan4(1.85, 3.05, 3.13, 3.88, .42, 1.0, 1.42, 2.55), roof=(2.6, 3.95, 1.42, .7)),
    'car_lambo': dict(doors=coupe2(1.46, 2.93, .27, .69, 1.085, 2.32, x1_top=2.93), roof=(2.32, 3.15, 1.12, .55)),   # 生图建模 12-11：剪刀门（游戏里绕横轴往上翻）
    'car_evsuv': dict(doors=sedan4(1.5, 2.74, 2.82, 3.6, .43, 1.08, 1.6, 2.2), roof=(2.2, 4.38, 1.63, .72)),   # 生图建模 12-11：宋 PLUS EV 这一级
    'car_evmini': dict(doors=coupe2(.64, 1.76, .33, .98, 1.55, 1.08), roof=(1.08, 2.96, 1.58, .62)),            # 生图建模 12-11：宏光 MINIEV 这一级，两门
    'car_wedge': dict(doors=coupe2(1.392, 2.79, .27, .693, 1.06, 2.212, x1_top=2.79), roof=(2.212, 3.0, 1.135, .52)),   # 生图建模 12-11：Huracán 这一级，剪刀门
}

try:                                   # 生图建模 12-13：车库其余车型精修第①批，门轮廓写在 c7_spec.py
    import c7_spec
    SPEC.update(c7_spec.door_specs(sedan4, coupe2))
except ImportError: pass

def auto_spec(shell, ymin, W2):
    """老车：从车模本身认门。门缝 = 车身侧面竖着的黑色细条（各车脚本 common_details / det 画的门缝线），
    窗沿 = 门缝线顶端，车顶边 = 侧窗玻璃最高处，A 柱顶 = 侧窗玻璃顶上最靠前的点。认不出来返回 None"""
    seams, glass_top, glass_front, wr = [], [], [], None
    for ob in shell:
        M = ob.matrix_world; bm = bmesh.new(); bm.from_mesh(ob.data); bm.transform(M)
        mn = [sl.material.name if sl.material else '' for sl in ob.material_slots]
        blk = [f for f in bm.faces if 'black' in mn[f.material_index]]
        for isl in islands(bm, blk):
            vs = [v.co for f in isl for v in f.verts]; c = sum(vs, Vector()) / len(vs)
            ey = max(v.y for v in vs) - min(v.y for v in vs); ez = max(v.z for v in vs) - min(v.z for v in vs)
            if c.x > W2 * .6 and ez > .2 and ey < .06: seams.append((c.y - ymin, min(v.z for v in vs), max(v.z for v in vs)))
        for f in bm.faces:
            if 'glass' in mn[f.material_index] and f.normal.x > .5:
                for v in f.verts: glass_top.append(v.co.copy())
        bm.free()
    if len(seams) < 2 or not glass_top: return None
    seams.sort(); xs = []
    for x, z0, z1 in seams:
        if not xs or x - xs[-1][0] > .08: xs.append([x, z0, z1])
    zrail = max(v.z for v in glass_top) + .01
    a_top = min(v.y for v in glass_top if v.z > zrail - .07) - ymin - .02
    zbelt = sum(z1 for _, _, z1 in xs) / len(xs) + .03
    zk = min(z0 for _, z0, _ in xs) - .12
    X = [x for x, _, _ in xs]
    roof = (a_top + .06, X[-1], zrail + .045, W2 - .3)
    if len(X) >= 3:
        xm = X[1]; return sedan4(X[0] - .06, xm - .04, xm + .04, X[2], zk, zbelt, zrail, a_top, front_off=.06), roof
    return coupe2(X[0] - .06, X[1], zk, zbelt, zrail, a_top), roof


def import_glb(fp):
    lib.reset()
    bpy.ops.import_scene.gltf(filepath=fp)


def poly_in(poly, x, z):
    c = False; n = len(poly)
    for i in range(n):
        (x1, z1), (x2, z2) = poly[i], poly[(i + 1) % n]
        if (z1 > z) != (z2 > z) and x < (x2 - x1) * (z - z1) / (z2 - z1 + 1e-12) + x1: c = not c
    return c


def islands(bm, faces):
    """faces 里按共边连成的块"""
    left = set(faces); out = []
    while left:
        f = left.pop(); stack = [f]; isl = [f]
        while stack:
            g = stack.pop()
            for e in g.edges:
                for h in e.link_faces:
                    if h in left: left.remove(h); stack.append(h); isl.append(h)
        out.append(isl)
    return out


def mesh_from(name, mats, faces_by_mat, xform):
    """faces_by_mat: {mat_index: [[Vector...]...]}（世界坐标）→ 新网格（顶点减去 xform 平移）"""
    bm = bmesh.new(); cache = {}
    def V(p):
        k = (round(p.x, 5), round(p.y, 5), round(p.z, 5))
        if k not in cache: cache[k] = bm.verts.new(p - xform)
        return cache[k]
    for mi, polys in faces_by_mat.items():
        for P in polys:
            vs = [V(p) for p in P]
            if len(set(vs)) < 3: continue
            try: f = bm.faces.new(vs); f.material_index = mi
            except ValueError: pass
    return bm


def bm_to_obj(bm, name, mats, parent=None, loc=(0, 0, 0)):
    for f in bm.faces: f.smooth = True
    th = math.radians(35)
    for e in bm.edges:
        if len(e.link_faces) != 2 or e.calc_face_angle(0) > th: e.smooth = False
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(m)
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    ob.parent = parent; ob.location = loc
    return ob


def faces_world(ob, faces):
    M = ob.matrix_world; out = {}
    for f in faces: out.setdefault(f.material_index, []).append([M @ v.co for v in f.verts])
    return out


def rebuild(ob, bm):
    """把改过的 bmesh 写回物体（按 35° 重新分光滑 / 硬边，丢掉导入时的自定义法线）"""
    for f in bm.faces: f.smooth = True
    th = math.radians(35)
    for e in bm.edges:
        if len(e.link_faces) != 2 or e.calc_face_angle(0) > th: e.smooth = False
    me = ob.data
    bm.to_mesh(me); bm.free()
    for a in ('custom_normal',):
        if a in me.attributes: me.attributes.remove(me.attributes[a])


def get_mat(name, col, rough=.85):
    m = bpy.data.materials.get(name)
    if m: return m
    m = lib.mat(name, col, rough); m['toy'] = 1; return m


def roof_liner(shell, inter, col):
    """车顶内衬：车身笼子外壳的车顶那一片（朝上、最高那一截）往下 3.5 厘米、反过来，贴在车顶里面"""
    for o in [o for o in bpy.data.objects if o.name.startswith('interior__i_headliner')]: bpy.data.objects.remove(o)
    m = get_mat('i_headliner', col, .95); polys = []
    for ob in [o for o in shell if 'body_cage' in o.name] or shell:
        bm = bmesh.new(); bm.from_mesh(ob.data); bm.transform(ob.matrix_world)
        mn = [sl.material.name if sl.material else '' for sl in ob.material_slots]
        zmax = max(v.co.z for v in bm.verts); W2 = max(abs(v.co.x) for v in bm.verts)
        for f in bm.faces:
            c = f.calc_center_median()
            if f.normal.z > .55 and c.z > zmax - .14 and abs(c.x) < W2 * .86 and 'glass' not in mn[f.material_index]:
                polys.append([v.co - Vector((0, 0, .035)) for v in reversed(f.verts)])
        bm.free()
    if polys:
        bm = mesh_from('hl', [m], {0: polys}, Vector()); bm_to_obj(bm, 'interior__i_headliner', [m], inter)


def fix_cam(cd, need=.35, need_up=.30):
    """cam_driver 往前 / 两侧 / 上方（驾驶员会看的方向）离车里东西至少 need 米（游戏里镜头近裁剪面 0.3 米）；
    不够就往下、往车里、往后挪一点（挪得最少的那个），挪不到就取最好的"""
    from mathutils.bvhtree import BVHTree
    V_, F_ = [], []
    for ob in bpy.data.objects:
        if ob.type != 'MESH': continue
        M = ob.matrix_world; mn = [sl.material.name if sl.material else '' for sl in ob.material_slots]; base = len(V_)
        V_ += [M @ v.co for v in ob.data.vertices]
        F_ += [[base + i for i in p.vertices] for p in ob.data.polygons if 'glass' not in (mn[p.material_index] if mn else '')]
    T_ = BVHTree.FromPolygons(V_, F_)
    dirs = []
    for i in range(900):
        y = 1 - 2 * (i + .5) / 900; r = math.sqrt(1 - y * y); th = i * 2.39996; d = Vector((math.cos(th) * r, math.sin(th) * r, y))
        if -d.y > .15: dirs.append(d)              # 车头 −Y：只看前半球
    def clear(p):     # 返回「最紧的那个方向」还差多少（≥ 0 就够）+ need：正上方（抬头）只要 need_up，平时看不到，不为它把人压矮（玩法设计 12-03：S 级被压到 1.10 米像坐得太矮）
        best = 9
        for d in dirs:
            h = T_.ray_cast(p, d, 1.0)
            if h[0] is not None: best = min(best, (h[0] - p).length - (need_up if d.z > .55 else need) + need)
        return best
    p0 = cd.location.copy(); s = 1 if p0.x > 0 else -1; c0 = clear(p0)
    if c0 >= need: print('  cam_driver 余量', round(c0, 3), flush=True); return
    cands = sorted(((dz, dx, dy) for dz in [k * .02 for k in range(11)] for dx in [k * .02 for k in range(10)] for dy in [k * .03 for k in range(5)]), key=lambda t: t[0] + t[1] + t[2])
    best = (c0, p0)
    for dz, dx, dy in cands:
        p = p0 + Vector((-s * dx, dy, -dz)); c = clear(p)
        if c > best[0]: best = (c, p)
        if c >= need: break
    cd.location = best[1]; print('  cam_driver 挪', tuple(round(v, 3) for v in best[1] - p0), '余量', round(c0, 3), '→', round(best[0], 3), flush=True)


def fix_only(key):
    """已经拆过门的车：只重做车顶内衬 + 校 cam_driver"""
    fp = os.path.join(OUT, key + '.glb'); import_glb(fp)
    body = bpy.data.objects['body']; inter = bpy.data.objects.get('interior'); cd = bpy.data.objects.get('cam_driver'); eye = bpy.data.objects.get('eye')
    shell = [o for o in body.children if o.type == 'MESH' and 'jamb' not in o.name]
    if inter and not (SPEC.get(key) or {}).get('no_liner'): roof_liner(shell, inter, (SPEC.get(key) or {}).get('headliner', '#d9d6cf'))   # 敞篷车没有顶
    if cd is None and eye: cd = bpy.data.objects.new('cam_driver', None); bpy.context.scene.collection.objects.link(cd); cd.location = eye.matrix_world.translation.copy()
    if cd: cd.location = eye.matrix_world.translation.copy() if eye else cd.location; fix_cam(cd)
    dst = fp if TEST is None else os.path.join(TEST, key + '.glb')
    LX.apply_uvs()
    bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_apply=True, export_extras=True, export_yup=True, export_texcoords=True, export_normals=True,
                              use_selection=False, export_cameras=False, export_lights=False)
    print('FIXED', key, flush=True)


def process(key, render=True):
    fp = os.path.join(OUT, key + '.glb'); sp = SPEC.get(key) or dict(doors='auto')
    import_glb(fp)
    if any(o.name.startswith('door_') for o in bpy.data.objects): print('SKIP（已经拆过门）', key, flush=True); return
    body = bpy.data.objects['body']; inter = bpy.data.objects.get('interior'); eye = bpy.data.objects.get('eye')
    for o in bpy.data.objects: o.select_set(False)
    shell = [o for o in body.children if o.type == 'MESH']
    imeshes = [o for o in (inter.children if inter else []) if o.type == 'MESH']
    # 车身前沿：x 从车头量 → Blender y = ymin + x
    ref = [o for o in shell if 'body_cage' in o.name] or shell        # 车身笼子外壳的车头 = 建模脚本里 x = 0（保险杠、备胎这些小件不算）
    ymin = min((o.matrix_world @ Vector(c)).y for o in ref for c in o.bound_box)
    W2 = max(abs((o.matrix_world @ Vector(c)).x) for o in shell for c in o.bound_box)
    Y = lambda x: ymin + x
    if sp.get('doors') == 'auto':
        dd = auto_spec(shell, ymin, W2)
        if not dd: print('认不出门缝，跳过', key, flush=True); return
        dd, roof = dd; sp = dict(sp, doors=dd, roof=sp.get('roof', roof)); print('AUTO', key, [(t, [(round(x, 2), round(z, 2)) for x, z in p]) for t, p in dd], flush=True)
    mat_trim = bpy.data.materials.get('i_trim') or get_mat('i_trim', '#55595f')
    mat_door_in = get_mat('i_door', sp.get('inner', '#' + ''.join(f'{int(round(min(1, max(0, c)) ** (1 / 2.2) * 255)):02x}' for c in mat_trim.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value[:3])), .85)
    mat_jamb = get_mat('c_jamb', '#2c2e31', .8)
    body_mat = bpy.data.materials.get('c_body')
    doors = []
    for tag, poly in sp['doors']:
        for s, sn in ((1, 'l'), (-1, 'r')): doors.append(dict(name=f'door_{tag}{sn}', s=s, poly=poly))
    # ---- 1) 沿门缝切开（只切这一侧、门轮廓附近的面），再把门里的面挑出来 ----
    per_door = {d['name']: [] for d in doors}   # [(ob, faces_by_mat_world, is_shell_part)]
    jamb_edges = {d['name']: [] for d in doors}
    for ob in shell:
        bm = bmesh.new(); bm.from_mesh(ob.data); bm.transform(ob.matrix_world)
        mnames = [s.material.name if s.material else '' for s in ob.material_slots]
        for d in doors:
            s, poly = d['s'], d['poly']; xs = [p[0] for p in poly]; zs = [p[1] for p in poly]
            for i in range(len(poly)):
                (xa, za), (xb, zb) = poly[i], poly[(i + 1) % len(poly)]
                n = Vector((0, -(zb - za), (xb - xa))).normalized()      # 平面过这条边、沿车宽方向
                co = Vector((0, Y(xa), za))
                def near(f):   # 面的包围盒和门轮廓的包围盒（放宽 15 厘米）有交集：长条镀铬条也切得到
                    vy = [v.co.y - ymin for v in f.verts]; vz = [v.co.z for v in f.verts]
                    return s * f.calc_center_median().x > .25 and max(vy) >= min(xs) - .15 and min(vy) <= max(xs) + .15 and max(vz) >= min(zs) - .15 and min(vz) <= max(zs) + .15
                geom = [f for f in bm.faces if near(f)]
                if not geom: continue
                es = list({e for f in geom for e in f.edges}); vs = list({v for f in geom for v in f.verts})
                bmesh.ops.bisect_plane(bm, geom=geom + es + vs, dist=1e-5, plane_co=co, plane_no=n)
        bm.faces.ensure_lookup_table()
        free = [f for f in bm.faces if not any(k in mnames[f.material_index] for k in SKIP_MAT)]
        taken = set()
        for isl in islands(bm, free):
            vs_ = [v.co for f in isl for v in f.verts]
            ext = max(max(v.y for v in vs_) - min(v.y for v in vs_), max(v.z for v in vs_) - min(v.z for v in vs_))
            big = ext > .55            # 车身外壳、玻璃、贯穿的镀铬条 / 门槛条：按每个面切；小件（后视镜、把手）整块跟门走
            shellp = big and len(isl) > 200     # 真正的车身外壳（铰链位置只看它；后视镜面多但不大，不算）
            for d in doors:
                s, poly = d['s'], d['poly']
                if big:
                    sel = [f for f in isl if f not in taken and s * f.calc_center_median().x > .25 and poly_in(poly, f.calc_center_median().y - ymin, f.calc_center_median().z)
                           and not (f.normal.z > .8 and f.calc_center_median().z > poly[0][1] + .3)]
                else:   # 小件（把手、后视镜、门缝线）：整块按中心判
                    c = sum((f.calc_center_median() for f in isl), Vector()) / len(isl)
                    sel = [f for f in isl if f not in taken] if (s * c.x > .25 and poly_in(poly, c.y - ymin, c.z)) else []
                if sel:
                    taken.update(sel); per_door[d['name']].append((ob, faces_world(ob, sel), big, shellp))
        # 删掉拿走的面；记下车身新露出来的边（门框）
        selset = taken
        if selset:
            bnd = set()
            for f in selset:
                for e in f.edges:
                    if any(g not in selset for g in e.link_faces): bnd.add(e)
            for d in doors:
                s, poly = d['s'], d['poly']
                for e in bnd:
                    c = (e.verts[0].co + e.verts[1].co) / 2
                    if s * c.x > .25 and len([g for g in e.link_faces if g not in selset]) == 1:
                        g = [g for g in e.link_faces if g not in selset][0]
                        if mnames[g.material_index] and 'glass' not in mnames[g.material_index]:
                            # 离这扇门轮廓近（门框外沿）
                            if any(poly_in(poly, c.y - ymin + dx, c.z + dz) for dx in (-.03, 0, .03) for dz in (-.03, 0, .03)):
                                jamb_edges[d['name']].append((e.verts[0].co.copy(), e.verts[1].co.copy()))
            bmesh.ops.delete(bm, geom=list(selset), context='FACES')
        bm.transform(ob.matrix_world.inverted())
        rebuild(ob, bm)
    # ---- 2) 车里：门内饰板（i_trim 整块）、扶手（i_dash 里顺着车长的细长块）跟门走 ----
    for ob in imeshes:
        mname = ob.material_slots[0].material.name if ob.material_slots else ''
        if mname in ('i_seat', 'i_seat2', 'i_seat_quilt', 'i_floor', 'i_carpet', 'i_belt'): continue
        bm = bmesh.new(); bm.from_mesh(ob.data); bm.transform(ob.matrix_world); taken = set()
        for isl in islands(bm, list(bm.faces)):
            vs = [v.co for f in isl for v in f.verts]; c = sum(vs, Vector()) / len(vs)
            ext = Vector((max(v.x for v in vs) - min(v.x for v in vs), max(v.y for v in vs) - min(v.y for v in vs), max(v.z for v in vs) - min(v.z for v in vs)))
            if mname != 'i_trim' and not (ext.y > .2 and ext.x < .12): continue      # 门板上顺着车长的细长件（扶手、木纹饰板、镀铬条、氛围灯）跟门走
            if abs(c.x) < W2 - .42 or ext.x > .2: continue
            for d in doors:
                if d['s'] * c.x > 0 and poly_in(d['poly'], c.y - ymin, max(c.z, d['poly'][0][1] + .01)):
                    taken.update(isl); per_door[d['name']].append((ob, faces_world(ob, isl), False, False)); break
        if taken: bmesh.ops.delete(bm, geom=list(taken), context='FACES')
        bm.transform(ob.matrix_world.inverted()); rebuild(ob, bm)
    # ---- 3) 每扇门：新节点（原点在铰链），外壳 + 门内饰板 + 门边厚度；车身门框 ----
    made = []
    for d in doors:
        parts = per_door[d['name']]
        if not parts: print('  门没切到东西', d['name'], flush=True); continue
        s = d['s']
        allv = [p for (_, fb, big, sh) in parts if sh for polys in fb.values() for P in polys for p in P]
        if not allv: allv = [p for (_, fb, _, _) in parts for polys in fb.values() for P in polys for p in P]
        yf = min(p.y for p in allv); hx = max(s * p.x for p in allv if p.y < yf + .2) * s
        hinge = Vector((hx, yf + .01, sum(p.z for p in allv) / len(allv)))
        emp = bpy.data.objects.new(d['name'], None); bpy.context.scene.collection.objects.link(emp); emp.location = hinge
        k = 0; shell_polys = []
        for (src, fb, big, sh) in parts:
            mats = [sl.material for sl in src.material_slots]
            bm = mesh_from(d['name'], mats, fb, hinge)
            bm_to_obj(bm, f"{d['name']}__{src.name.split('__')[-1]}_{k}", mats, emp); k += 1
            if sh:
                for mi, polys in fb.items():
                    nm = mats[mi].name if mats[mi] else ''
                    if 'glass' in nm or nm.startswith('i_') or 'light' in nm: continue
                    shell_polys += polys
        # 门内饰板：外壳往里 4.5 厘米、反过来；门边：外壳边界一圈连到内饰板
        TH = .045; inner, edge = [], []
        def inw(p): return Vector((p.x - s * TH, p.y, p.z))
        for P in shell_polys: inner.append([inw(p) for p in reversed(P)])
        cnt = {}
        for P in shell_polys:
            for i in range(len(P)):
                a, b = P[i], P[(i + 1) % len(P)]
                ka = (round(a.x, 4), round(a.y, 4), round(a.z, 4)); kb = (round(b.x, 4), round(b.y, 4), round(b.z, 4))
                kk = (ka, kb) if ka < kb else (kb, ka); cnt.setdefault(kk, [0, a, b]); cnt[kk][0] += 1
        for kk, (n, a, b) in cnt.items():
            if n == 1:
                q = [a, b, inw(b), inw(a)]; edge.append(q); edge.append(list(reversed(q)))
        mats = [mat_door_in, body_mat or mat_door_in]
        bm = mesh_from('in', mats, {0: inner, 1: edge}, hinge); bm_to_obj(bm, f"{d['name']}__inner", mats, emp)
        # 车身门框：门洞边往里 6 厘米（两面都画）
        jq = []
        for a, b in jamb_edges[d['name']]:
            q = [a, b, Vector((b.x - s * .06, b.y, b.z)), Vector((a.x - s * .06, a.y, a.z))]; jq.append(q); jq.append(list(reversed(q)))
        if jq:
            bm = mesh_from('jamb', [mat_jamb], {0: jq}, Vector()); bm_to_obj(bm, f"body__jamb_{d['name']}", [mat_jamb], body)
        made.append((d['name'], tuple(round(v, 3) for v in hinge), len(parts)))
    # ---- 4) 车顶内衬、cam_driver ----
    if inter: roof_liner(shell, inter, sp.get('headliner', '#d9d6cf'))
    if eye:
        cd = bpy.data.objects.new('cam_driver', None); bpy.context.scene.collection.objects.link(cd); cd.location = eye.matrix_world.translation.copy()
        fix_cam(cd)
    # ---- 导出 ----
    dst = fp if TEST is None else os.path.join(TEST, key + '.glb')
    LX.apply_uvs()
    bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_apply=True, export_extras=True, export_yup=True, export_texcoords=True, export_normals=True,
                              use_selection=False, export_cameras=False, export_lights=False)
    print('DOORS', key, made, flush=True)
    if render: render_open(key, made)


def render_open(key, made):
    """对照图：门全开（左门 −65°、右门 +65°），内饰显示"""
    sc = bpy.context.scene
    try: sc.render.engine = 'BLENDER_EEVEE'
    except Exception: sc.render.engine = 'BLENDER_EEVEE_NEXT'
    sc.render.resolution_x, sc.render.resolution_y = 900, 640
    w = bpy.data.worlds.new('w'); sc.world = w
    try: w.use_nodes = True
    except Exception: pass
    bg = w.node_tree.nodes.get('Background'); bg.inputs[0].default_value = (.82, .86, .9, 1); bg.inputs[1].default_value = 1.0
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 3.4; so = bpy.data.objects.new('sun', sun); so.rotation_euler = (math.radians(50), 0, math.radians(35)); sc.collection.objects.link(so)
    me = bpy.data.meshes.new('g'); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=14); bm.to_mesh(me); bm.free()
    g = bpy.data.objects.new('g', me); sc.collection.objects.link(g); g.data.materials.append(lib.mat('gnd', '#dfe3e6', .9))
    cdat = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cdat); sc.collection.objects.link(cam); sc.camera = cam
    os.makedirs(IMG, exist_ok=True)
    def shoot(nm, loc, tgt, lens=40):
        cam.location = loc; cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); cdat.lens = lens
        sc.render.filepath = os.path.join(IMG, f'{key}_{nm}.png'); bpy.ops.render.render(write_still=True); print('RENDERED', sc.render.filepath, flush=True)
    shoot('外观_前', (5.4, -6.4, 2.3), (0, 0, .75), 45)
    shoot('外观_后', (-5.0, 6.6, 2.4), (0, 0, .75), 45)
    cd = bpy.data.objects.get('cam_driver')
    if cd:
        e = cd.location; shoot('车内', (e.x, e.y, e.z), (e.x - .25, e.y - 6, e.z - .55), 18)
        shoot('车内_侧', (e.x, e.y + .05, e.z), (e.x - 6, e.y - 2.2, e.z - .9), 18)
    for d, h, n in made:
        o = bpy.data.objects[d]; o.rotation_euler = (0, 0, math.radians(-65 if d.endswith('l') else 65))   # Blender Z 朝上、车头 −Y：左门（+X）门尾往 +X 甩 = 绕 Z 负转（glTF 里同样是绕 Y 负转）
    shoot('开门', (6.2, -5.2, 2.6), (0, 0, .7))
    shoot('开门_右后', (-5.5, 5.5, 2.4), (0, 0, .7))


if __name__ == '__main__':
    keys = [a for a in lib.ARGS if a.startswith('car_')]
    for k in keys:
        if 'fix' in lib.ARGS: fix_only(k)
        else: process(k, render='norender' not in lib.ARGS)
