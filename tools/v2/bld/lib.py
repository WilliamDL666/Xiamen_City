# 大型建筑 Blender 建模公共库（玩具风精修）
# 每栋楼一个脚本 tools/v2/bld/b_<key>.py：import lib，用下面的工具拼模型，最后 lib.finish('<key>')
#   → 导出 assets/bld/<key>.glb，并渲染正面 / 背面 3/4 对照图到 docs/img/bld/
# 用法：blender -b -P tools/v2/bld/b_<key>.py            （只导出 + 渲染）
#       blender -b -P tools/v2/bld/b_<key>.py -- norender （只导出）
#
# 坐标约定（和 v2/xmmarks.js 的 put() 一致）：
#   · 单位米；原点 = 占地中心、地面高度；Blender 里正面朝 -Y（导出 glTF 后就是正面朝 +Z），Z 朝上
#   · 游戏里 local (lx, lz) → 世界 [x + lx·cos f + lz·sin f, z − lx·sin f + lz·cos f]；Blender (bx, by) = (lx, −lz)
# 风格约定（统一玩具风精修）：哑光糖果色、方块带倒角、不用照片贴图；玻璃 = 浅天蓝、少反光
#   · 材质带自定义属性 toy=1（导出成 glTF extras → three.js 里是 material.userData.toy，toyfy 不再二次处理）
#   · 玻璃材质另带 glass=1；夜里要亮的窗（室内暖光面）用 lit=1，游戏接入时按这个开自发光
import bpy, bmesh, math, os, sys
from mathutils import Vector, Matrix

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
OUT_GLB = os.path.join(ROOT, 'assets', 'bld')
OUT_IMG = os.path.join(ROOT, 'docs', 'img', 'bld')
REF = os.path.join(ROOT, '参考图', '生成参考_24张')
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
TAU = math.pi * 2


# ------------------------------------------------------------------ 场景
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.unit_settings.system = 'METRIC'
    MATS.clear(); BMS.clear(); BEV.clear()
    return sc


# ------------------------------------------------------------------ 材质
MATS = {}

def _lin(h):
    return tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5))

def mat(name, col, rough=.62, metal=0.0, emit=0.0, alpha=1.0, glass=False, lit=False):
    """玩具风哑光材质。col 是 sRGB 十六进制；名字相同就复用"""
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name)
    try: m.use_nodes = True
    except Exception: pass
    b = m.node_tree.nodes.get('Principled BSDF')
    c = _lin(col) + (1,)
    b.inputs['Base Color'].default_value = c
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit > 0:
        b.inputs['Emission Color'].default_value = c; b.inputs['Emission Strength'].default_value = emit
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        try: m.surface_render_method = 'BLENDED'
        except Exception: pass
    m['toy'] = 1
    if glass: m['glass'] = 1
    if lit: m['lit'] = 1
    m.diffuse_color = c          # 视口颜色
    MATS[name] = m
    return m

def glass(name='glass', col='#8ec5ea', rough=.1, metal=.25):
    """玩具风玻璃：浅天蓝、低粗糙、一点点金属感（反射天空但不发黑）"""
    return mat(name, col, rough, metal, glass=True)

# 常用调色板（糖果色但不刺眼；同一种颜色在不同楼之间尽量共用）
P = dict(
    white='#f4f2ec', cream='#efe4cc', stone='#e3d3b0', sand='#d9c39a', pink_stone='#c99a84', brown='#9a6a50',
    brick='#c8553f', green_tile='#3f8f6a', red='#d2453a', gold='#e2b85a', silver='#c9d0d6', steel='#9aa4ac',
    dark='#3c4650', navy='#2b4f7e', mullion='#e8eef2', roof='#b8bfc4', tree='#6fbf73', trunk='#8a5e3a',
)


# ------------------------------------------------------------------ 网格（按材质攒 bmesh，最后每种材质一个物体）
BMS = {}
BEV = {}      # 材质名 → 倒角宽度（0 = 不倒角）

def bevel(m, w):
    """单独给某种材质设倒角宽度（0 = 不倒角；细横带、密竖框这种多的东西别倒角，面数会翻几倍）"""
    BEV[m.name] = w; return m

def bm_of(m, bevel=None):
    if m.name not in BMS: BMS[m.name] = (m, bmesh.new())
    if bevel is not None: BEV[m.name] = bevel
    return BMS[m.name][1]

def _mx(x, y, z, sx, sy, sz, rz=0.0):
    return Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Diagonal((sx, sy, sz, 1))

def box(x, y, z, sx, sy, sz, m, rz=0.0):
    """(x, y, z) 是底面中心；sx×sy×sz；绕 Z 转 rz"""
    bmesh.ops.create_cube(bm_of(m), size=1, matrix=Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Translation((0, 0, sz / 2)) @ Matrix.Diagonal((sx, sy, sz, 1)))

def bar(p, q, w, h, m, up=(0, 0, 1)):
    """两点之间一根方杆（截面 w×h）"""
    p, q = Vector(p), Vector(q); d = q - p; L = d.length
    if L < 1e-6: return
    z = d.normalized(); u = Vector(up)
    if abs(z.dot(u)) > .99: u = Vector((1, 0, 0))
    x = u.cross(z).normalized(); y = z.cross(x)
    R = Matrix(((x[0], y[0], z[0], 0), (x[1], y[1], z[1], 0), (x[2], y[2], z[2], 0), (0, 0, 0, 1)))
    bmesh.ops.create_cube(bm_of(m), size=1, matrix=Matrix.Translation((p + q) / 2) @ R @ Matrix.Diagonal((w, h, L, 1)))

def cyl(x, y, z, r, h, m, seg=24, r2=None, axis='Z', rot=0.0):
    """圆柱/圆台，(x,y,z) 是底面中心；axis='X'/'Y' 横放"""
    R = Matrix.Identity(4) if axis == 'Z' else Matrix.Rotation(math.pi / 2, 4, 'Y' if axis == 'X' else 'X')
    M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rot, 4, 'Z') @ R @ Matrix.Translation((0, 0, h / 2))
    bmesh.ops.create_cone(bm_of(m), cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h, matrix=M)

def sph(x, y, z, r, m, seg=24, sz=1.0, half=False):
    """球（half=True 只要上半球，做穹顶）"""
    bm = bm_of(m)
    res = bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(6, seg // 2), radius=r, matrix=Matrix.Translation((x, y, z)) @ Matrix.Diagonal((1, 1, sz, 1)))
    if half:
        kill = [v for v in res['verts'] if v.co.z < z - 1e-4]
        bmesh.ops.delete(bm, geom=kill, context='VERTS')


# ------------------------------------------------------------------ 平面轮廓（2D 点列，逆时针）
def area2(pts):
    return sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1] for i in range(len(pts))) / 2

def ccw(pts):
    return list(pts) if area2(pts) > 0 else list(reversed(pts))

def rrect(cx, cy, hx, hy, r, seg=8):
    """圆角矩形（半宽 hx、半深 hy、圆角 r）"""
    r = min(r, hx - 1e-3, hy - 1e-3); o = []
    for ux, uy, a0 in ((1, 1, 0), (-1, 1, .5), (-1, -1, 1), (1, -1, 1.5)):
        for k in range(seg + 1):
            a = (a0 + k / seg * .5) * math.pi
            o.append((cx + ux * (hx - r) + math.cos(a) * r, cy + uy * (hy - r) + math.sin(a) * r))
    return o

def ellipse(cx, cy, a, b, n=48, t0=0.0, t1=TAU):
    full = abs(t1 - t0 - TAU) < 1e-6
    return [(cx + math.cos(t0 + (t1 - t0) * k / n) * a, cy + math.sin(t0 + (t1 - t0) * k / n) * b) for k in range(n if full else n + 1)]

def chamfer_rect(cx, cy, hx, hy, c):
    return [(cx + hx - c, cy - hy), (cx + hx, cy - hy + c), (cx + hx, cy + hy - c), (cx + hx - c, cy + hy), (cx - hx + c, cy + hy), (cx - hx, cy + hy - c), (cx - hx, cy - hy + c), (cx - hx + c, cy - hy)]

def offset(pts, d):
    """轮廓整体往外（d>0）/ 往里（d<0）偏移；斜接，适合凸的或比较圆顺的轮廓"""
    pts = ccw(pts); n = len(pts); o = []
    for i in range(n):
        a, b, c = Vector(pts[i - 1]), Vector(pts[i]), Vector(pts[(i + 1) % n])
        e1 = (b - a).normalized(); e2 = (c - b).normalized()
        n1 = Vector((e1.y, -e1.x)); n2 = Vector((e2.y, -e2.x))
        m = (n1 + n2); m = m.normalized() if m.length > 1e-6 else n1
        k = d / max(.25, m.dot(n1))
        o.append(tuple(b + m * k))
    return o

def perim(pts):
    return sum((Vector(pts[(i + 1) % len(pts)]) - Vector(pts[i])).length for i in range(len(pts)))

def resample(pts, step, closed=True):
    """沿轮廓每 step 米取一个点：返回 [(位置, 切线, 外法线, 弧长)]（外法线按逆时针轮廓算）"""
    pts = ccw(pts) if closed else list(pts); n = len(pts); out = []; s0 = 0.0
    segs = [(Vector(pts[i]), Vector(pts[(i + 1) % n])) for i in range(n if closed else n - 1)]
    L = sum((b - a).length for a, b in segs); cnt = max(1, round(L / step)); st = L / cnt
    k = 0; acc = 0.0
    for a, b in segs:
        l = (b - a).length
        if l < 1e-9: continue
        t = (b - a) / l; nrm = Vector((t.y, -t.x))
        while k < cnt + (0 if closed else 1) and k * st <= acc + l + 1e-6:
            out.append((a + t * (k * st - acc), t, nrm, k * st)); k += 1
        acc += l
    return out


# ------------------------------------------------------------------ 立体
def prism(pts, z0, z1, m, cap_top=True, cap_bot=False):
    """竖直挤出一个多边形（侧面 + 顶盖）"""
    bm = bm_of(m); pts = ccw(pts)
    lo = [bm.verts.new((x, y, z0)) for x, y in pts]; hi = [bm.verts.new((x, y, z1)) for x, y in pts]
    n = len(pts)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((lo[i], lo[j], hi[j], hi[i]))
    if cap_top: bm.faces.new(hi)
    if cap_bot: bm.faces.new(list(reversed(lo)))

def ring(outer, inner, z0, z1, m):
    """带洞的环形板（外轮廓 + 内轮廓，点数要一样）：楼层横带、挑出的阳台板"""
    bm = bm_of(m); outer = ccw(outer); inner = ccw(inner); n = len(outer)
    oL = [bm.verts.new((x, y, z0)) for x, y in outer]; oH = [bm.verts.new((x, y, z1)) for x, y in outer]
    iL = [bm.verts.new((x, y, z0)) for x, y in inner]; iH = [bm.verts.new((x, y, z1)) for x, y in inner]
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((oL[i], oL[j], oH[j], oH[i]))          # 外侧面
        bm.faces.new((iL[j], iL[i], iH[i], iH[j]))          # 内侧面
        bm.faces.new((oH[i], oH[j], iH[j], iH[i]))          # 顶
        bm.faces.new((oL[j], oL[i], iL[i], iL[j]))          # 底

def loft(rings, m, cap_top=True):
    """一串 [(轮廓点列, z)] 依次连起来（点数要一样）：收分的塔身、帆形顶"""
    bm = bm_of(m); vs = []
    for pts, z in rings:
        pts = ccw(pts) if len(pts) > 2 else pts
        vs.append([bm.verts.new((x, y, z)) for x, y in pts])
    n = len(vs[0])
    for a, b in zip(vs, vs[1:]):
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((a[i], a[j], b[j], b[i]))
    if cap_top: bm.faces.new(vs[-1])

def floor_bands(pts, z0, z1, fh, m, out=.25, th=.45, skip_top=True):
    """玻璃幕墙每层一道横带（往外挑 out 米，厚 th 米）"""
    inner = offset(pts, -.3); outer = offset(pts, out)
    z = z0 + fh
    while z < z1 - (fh * .5 if skip_top else 0):
        ring(outer, inner, z - th / 2, z + th / 2, m); z += fh

def mullions(pts, z0, z1, step, m, w=.18, d=.3, closed=True, skip=None):
    """竖向窗框 / 竖鳍：沿轮廓每 step 米一根，从 z0 到 z1；skip(弧长, 位置) 返回 True 的跳过"""
    for p, t, nrm, s in resample(pts, step, closed):
        if skip and skip(s, p): continue
        c = p + nrm * (d / 2 - .05)
        box(c.x, c.y, z0, w, d, z1 - z0, m, rz=math.atan2(t.y, t.x))

def wall_windows(p0, p1, z0, z1, cols, rows, wall_m, win_m, frame_m=None, inset=.25, wf=.55, hf=.6, sill=None, frame=.12):
    """一面实墙（石材/砖）上开一排排窗：墙是 p0→p1 的竖直板（外法线朝右手 = 逆时针轮廓的外侧），
    窗是退进去 inset 米的玻璃，四周窗套凸出 frame 米。cols × rows 格，每格里窗占 wf × hf"""
    p0, p1 = Vector(p0), Vector(p1); L = (p1 - p0).length; t = (p1 - p0) / L; nrm = Vector((t.y, -t.x)); rz = math.atan2(t.y, t.x)
    cw, rh = L / cols, (z1 - z0) / rows
    # 墙体做成窗间墙 + 窗下墙，真的留洞，AO 才有深度
    for r in range(rows):
        zb = z0 + r * rh; zw0 = zb + rh * (1 - hf) * .55; zw1 = zw0 + rh * hf
        for c in range(cols):
            u0 = c * cw; uw0 = u0 + cw * (1 - wf) / 2; uw1 = uw0 + cw * wf
            for a, b, za, zb2 in ((u0, uw0, zb, zb + rh), (uw1, u0 + cw, zb, zb + rh), (uw0, uw1, zb, zw0), (uw0, uw1, zw1, zb + rh)):
                if b - a < 1e-3 or zb2 - za < 1e-3: continue
                cc = p0 + t * ((a + b) / 2) - nrm * (inset / 2)
                box(cc.x, cc.y, za, b - a, inset, zb2 - za, wall_m, rz)
            cc = p0 + t * ((uw0 + uw1) / 2) - nrm * (inset - .04)
            box(cc.x, cc.y, zw0, uw1 - uw0, .08, zw1 - zw0, win_m, rz)
            if frame_m:
                ff = p0 + t * ((uw0 + uw1) / 2) + nrm * (frame / 2)
                for za, hh in ((zw0 - .12, .14), (zw1 - .02, .14)):
                    box(ff.x, ff.y, za, uw1 - uw0 + .24, frame, hh, frame_m, rz)
                for uu in (uw0 - .06, uw1 + .06):
                    f2 = p0 + t * uu + nrm * (frame / 2)
                    box(f2.x, f2.y, zw0 - .02, .12, frame, zw1 - zw0 + .04, frame_m, rz)
                if sill:
                    s2 = p0 + t * ((uw0 + uw1) / 2) + nrm * (sill / 2)
                    box(s2.x, s2.y, zw0 - .2, uw1 - uw0 + .4, sill, .1, frame_m, rz)

def railing(pts, z, h, m, post=1.2, w=.06, closed=True):
    """一圈栏杆：扶手 + 立柱"""
    pts2 = ccw(pts) if closed else list(pts); n = len(pts2)
    for i in range(n if closed else n - 1):
        a, b = Vector(pts2[i]) , Vector(pts2[(i + 1) % n])
        bar((a.x, a.y, z + h), (b.x, b.y, z + h), w * 1.6, w * 1.6, m)
    for p, t, nrm, s in resample(pts, post, closed):
        box(p.x, p.y, z, w, w, h, m)

def tree(x, y, z, s=1.0, m_leaf=None, m_trunk=None):
    """玩具树：圆柱树干 + 两三个圆球树冠"""
    ml = m_leaf or mat('tree', P['tree'], .8); mt = m_trunk or mat('trunk', P['trunk'], .8)
    cyl(x, y, z, .12 * s, 1.0 * s, mt, seg=8)
    sph(x, y, z + 1.5 * s, .7 * s, ml, seg=12)
    sph(x + .35 * s, y + .1 * s, z + 1.2 * s, .45 * s, ml, seg=10)


# ------------------------------------------------------------------ 收尾：建物体、倒角、平滑、导出、渲染
def build(default_bevel=.08, smooth_angle=35):
    objs = []
    for name, (m, bm) in BMS.items():
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        th = math.radians(smooth_angle)
        for f in bm.faces: f.smooth = True
        for e in bm.edges:
            if len(e.link_faces) != 2 or e.calc_face_angle(0) > th: e.smooth = False
        me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(m)
        ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
        bw = BEV.get(name, default_bevel)
        if bw > 0 and not m.get('glass'):
            bv = ob.modifiers.new('bv', 'BEVEL'); bv.width = bw; bv.segments = 2; bv.limit_method = 'ANGLE'; bv.angle_limit = math.radians(50)
            try: bv.harden_normals = True
            except Exception: pass
        objs.append(ob)
    BMS.clear()
    return objs

def tri_count():
    dg = bpy.context.evaluated_depsgraph_get(); n = 0
    for ob in bpy.context.scene.objects:
        if ob.type == 'MESH':
            e = ob.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); n += len(me.loop_triangles); e.to_mesh_clear()
    return n

def export(key):
    os.makedirs(OUT_GLB, exist_ok=True)
    fp = os.path.join(OUT_GLB, key + '.glb')
    bpy.ops.export_scene.gltf(filepath=fp, export_format='GLB', export_apply=True, export_extras=True, export_yup=True,
                              export_texcoords=False, export_normals=True, use_selection=False, export_cameras=False, export_lights=False)
    return fp

def _world():
    sc = bpy.context.scene
    w = bpy.data.worlds.new('sky'); sc.world = w
    try: w.use_nodes = True
    except Exception: pass
    nt = w.node_tree; nt.nodes.clear()
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); ramp = nt.nodes.new('ShaderNodeValToRGB')
    bg = nt.nodes.new('ShaderNodeBackground'); out = nt.nodes.new('ShaderNodeOutputWorld')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0]); nt.links.new(sep.outputs[2], ramp.inputs[0])
    cr = ramp.color_ramp; cr.elements[0].position = .45; cr.elements[0].color = _lin('#e9e3d6') + (1,)
    cr.elements[1].position = .75; cr.elements[1].color = _lin('#7fb4e6') + (1,)
    nt.links.new(ramp.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = .55; nt.links.new(bg.outputs[0], out.inputs[0])

def render(key, views=('front', 'back'), dist=None, elev=28, res=(1100, 1330)):
    """高位 3/4 视角（和参考图一样：正面 = 从左前方 45°，背面 = 从右后方），透明底，再和参考图拼成对照图"""
    sc = bpy.context.scene
    try: sc.render.engine = 'BLENDER_EEVEE'
    except Exception: sc.render.engine = 'BLENDER_EEVEE_NEXT'
    sc.render.resolution_x, sc.render.resolution_y = res; sc.render.film_transparent = True
    sc.view_settings.view_transform = 'AgX' if 'AgX' in [x.identifier for x in sc.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Filmic'
    try: sc.view_settings.look = 'AgX - Medium High Contrast'
    except Exception: pass
    try:
        sc.eevee.taa_render_samples = 32; sc.eevee.use_raytracing = True
        sc.eevee.use_shadows = True
    except Exception: pass
    _world()
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 4.2; sun.angle = math.radians(6); sun.color = (1, .96, .9)
    so = bpy.data.objects.new('sun', sun); so.rotation_euler = (math.radians(50), 0, math.radians(-35)); sc.collection.objects.link(so)
    # 包围盒定机位
    mn = Vector((1e9,) * 3); mx = Vector((-1e9,) * 3)
    for ob in sc.objects:
        if ob.type != 'MESH': continue
        for c in ob.bound_box:
            w = ob.matrix_world @ Vector(c); mn = Vector(map(min, mn, w)); mx = Vector(map(max, mx, w))
    ctr = (mn + mx) / 2; size = (mx - mn).length
    cd = bpy.data.cameras.new('cam'); cd.type = 'ORTHO'; cd.sensor_fit = 'AUTO'; cd.clip_end = size * 10
    cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
    outs = []
    os.makedirs(OUT_IMG, exist_ok=True)
    for v in views:
        az = math.radians(-135 if v == 'front' else 45)        # 正面朝 -Y：从左前方（-X,-Y）看
        d = dist or size * 3
        e = math.radians(elev)
        cam.location = ctr + Vector((math.cos(az) * math.cos(e), math.sin(az) * math.cos(e), math.sin(e))) * d
        cam.rotation_euler = (ctr - cam.location).to_track_quat('-Z', 'Y').to_euler(); cd.ortho_scale = size
        # 把整栋楼框进画面：按包围盒 8 个角投影收紧焦距
        bpy.context.view_layer.update()
        from bpy_extras.object_utils import world_to_camera_view
        for _ in range(3):
            pts = [world_to_camera_view(sc, cam, Vector((x, y, z))) for x in (mn.x, mx.x) for y in (mn.y, mx.y) for z in (mn.z, mx.z)]
            ext = max(max(abs(p.x - .5), abs(p.y - .5)) for p in pts) * 2
            cd.ortho_scale *= max(ext, 1e-3) / .92; bpy.context.view_layer.update()
        fp = os.path.join(OUT_IMG, f'{key}_{v}.png'); sc.render.filepath = fp
        bpy.ops.render.render(write_still=True); outs.append(fp)
    return outs

def compare(key, refs):
    """渲染图 vs 参考图并排（白底），存 docs/img/bld/<key>_对照.jpg；Blender 自带 Python 没有 PIL 就跳过（外面再拼）"""
    try:
        from PIL import Image
    except Exception:
        print('NO_PIL_SKIP_COMPARE'); return None

def finish(key, bevel=.08, render_views=True, **kw):
    build(bevel)
    n = tri_count()
    fp = export(key)
    print(f'EXPORTED {key} tris={n} -> {fp}', flush=True)
    if render_views and 'norender' not in ARGS:
        for o in render(key, **kw): print('RENDERED', o, flush=True)
    return n
