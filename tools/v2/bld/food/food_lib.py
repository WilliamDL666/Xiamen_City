# 厦门美食建模公共件（生图建模 2026-12-03）：碗、盘、酱碟、纸托、砂锅、勺子、筷子 + 旋转体 / 圆环 / 小颗粒
# 单位米、Z 朝上、正面朝 -Y（导出 glTF 后正面朝 +Z）；原点 = 底面中心
# 借用 ../lib.py 的材质（mat：玩具风哑光，带 toy=1）、bmesh 攒网格（bm_of / cyl / sph / box / build）
import bpy, bmesh, math, os, sys, random
from mathutils import Vector, Matrix
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import lib
from lib import mat, cyl, sph, box, bar, bm_of

TAU = math.pi * 2
ROOT = lib.ROOT
OUT_GLB = os.path.join(ROOT, 'assets', 'bld', 'food')
OUT_ICON = os.path.join(ROOT, 'assets', 'ui', 'food')
RND = random.Random(7)


def M(name, col, rough=.6, **kw):
    return mat('f_' + name, col, rough, **kw)


# ------------------------------------------------------------------ 基本形
def lathe(prof, m, seg=28, x=0, y=0, z=0, sx=1.0, sy=1.0):
    """旋转体：prof = [(半径, 高度), ...] 从下往上（外壁）再从上往下（内壁）；半径 0 的点自动收成一个尖"""
    bm = bm_of(m); rings = []
    for r, h in prof:
        if r < 1e-6: rings.append([bm.verts.new((x, y, z + h))])
        else: rings.append([bm.verts.new((x + math.cos(a) * r * sx, y + math.sin(a) * r * sy, z + h)) for a in (i / seg * TAU for i in range(seg))])
    for A, B in zip(rings, rings[1:]):
        if len(A) == 1 and len(B) == 1: continue
        if len(A) == 1:
            for i in range(seg): bm.faces.new((A[0], B[i], B[(i + 1) % seg]))
        elif len(B) == 1:
            for i in range(seg): bm.faces.new((A[i], B[0], A[(i + 1) % seg]))
        else:
            for i in range(seg): bm.faces.new((A[i], B[i], B[(i + 1) % seg], A[(i + 1) % seg]))


def torus(x, y, z, R, r, m, seg=18, segr=8, arc=TAU, a0=0.0, rz=0.0, tilt=0.0, sz=1.0):
    """圆环（大肠圈、虾）：arc < 2π 时是一段弧；tilt 绕 X 倾斜"""
    bm = bm_of(m); n = seg if arc >= TAU - 1e-6 else seg + 1; closed = arc >= TAU - 1e-6
    T = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(tilt, 4, 'X') @ Matrix.Diagonal((1, 1, sz, 1))
    rows = []
    for i in range(n):
        a = a0 + arc * i / seg
        c = Vector((math.cos(a) * R, math.sin(a) * R, 0)); d = Vector((math.cos(a), math.sin(a), 0))
        rows.append([bm.verts.new(T @ (c + d * math.cos(b) * r + Vector((0, 0, math.sin(b) * r)))) for b in (j / segr * TAU for j in range(segr))])
    for i in range(n if closed else n - 1):
        A, B = rows[i], rows[(i + 1) % n]
        for j in range(segr): bm.faces.new((A[j], B[j], B[(j + 1) % segr], A[(j + 1) % segr]))
    if not closed:
        for R_ in (rows[0], rows[-1][::-1]): bm.faces.new(R_)


def blob(x, y, z, r, m, sx=1, sy=1, sz=1, rz=0.0, seg=10):
    """压扁 / 拉长的小球（配料、丸子）：(x,y,z) 是球心"""
    bm = bm_of(m)
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(5, seg // 2), radius=r,
                              matrix=Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Diagonal((sx, sy, sz, 1)))


def rbox(x, y, z, sx, sy, sz, m, rz=0.0, ry=0.0, rx=0.0):
    """小方块（底面中心在 x,y,z），可绕三轴转；倒角交给 build 的 bevel"""
    bmesh.ops.create_cube(bm_of(m), size=1, matrix=Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X')
                          @ Matrix.Translation((0, 0, sz / 2)) @ Matrix.Diagonal((sx, sy, sz, 1)))


def sprinkle(n, R, z, m, size=.004, x=0, y=0, kind='cube', h=.003, seed=None):
    """在半径 R 的圆里撒 n 粒碎料（葱花、炸葱酥、芝麻）"""
    rnd = random.Random(seed if seed is not None else n * 31 + int(R * 1000))
    for _ in range(n):
        a = rnd.random() * TAU; r = math.sqrt(rnd.random()) * R
        px, py = x + math.cos(a) * r, y + math.sin(a) * r
        if kind == 'cube': rbox(px, py, z, size, size * (.6 + rnd.random() * .8), h, m, rz=rnd.random() * 3)
        else: blob(px, py, z + size * .3, size, m, sz=.6, seg=6)


# ------------------------------------------------------------------ 容器（实景常见装法）
def bowl(r=.085, h=.072, foot=.042, m=None, rim=None, wall=.005, seg=22, x=0, y=0):
    """瓷碗：外壁弧线、内壁、圈足；rim 给一道碗口色边（沙茶面的白瓷蓝边碗）。返回汤面高度建议值"""
    m = m or M('porcelain', '#f6f4ee', .45)
    prof = [(0, 0.004), (foot - .004, 0.004), (foot, 0), (foot + .004, 0), (foot + .006, .008)]
    for k in range(1, 5):
        t = k / 4; prof.append((foot + (r - foot) * math.sin(t * math.pi / 2), .008 + (h - .008) * (1 - math.cos(t * math.pi / 2)) ** .9))
    prof += [(r - wall * .5, h + .002)]
    inner = [(r - wall, h)]
    for k in range(3, 0, -1):
        t = k / 4; inner.append((foot - .004 + (r - wall - foot + .004) * math.sin(t * math.pi / 2), .012 + (h - .014) * (1 - math.cos(t * math.pi / 2)) ** .9))
    inner.append((0, .012))
    lathe(prof + inner, m, seg, x, y)
    if rim:
        torus(x, y, h - .001, r - wall * .4, wall * .7, rim, seg=seg, segr=4)
    return h * .8


def plastic_bowl(r=.065, h=.055, m=None, x=0, y=0):
    m = m or M('plastic_w', '#f3f1ea', .5)
    lathe([(0, .002), (r * .62, .002), (r * .64, 0), (r, h), (r + .003, h + .002), (r - .003, h + .002), (r * .62 - .003, .005), (0, .005)], m, 22, x, y)
    return h * .75


def plate(r=.1, h=.016, m=None, sx=1.0, sy=1.0, x=0, y=0, seg=26):
    """圆盘 / 椭圆盘（sx、sy 拉伸）：浅、盘边微翘"""
    m = m or M('porcelain', '#f6f4ee', .45)
    lathe([(0, .002), (r * .55, .002), (r * .58, 0), (r * .62, .003), (r * .8, .006), (r, h), (r + .002, h - .002), (r * .97, h - .003), (r * .78, .007), (r * .6, .005), (0, .005)], m, seg, x, y, sx=sx, sy=sy)
    return .006


def saucer(x, y, sauce=None, r=.03, m=None):
    """小酱碟，sauce = 材质（甜辣酱、酱油……）"""
    m = m or M('porcelain', '#f6f4ee', .45)
    lathe([(0, .001), (r * .6, .001), (r, .013), (r + .002, .014), (r - .002, .014), (r * .6 - .002, .004), (0, .004)], m, 24, x, y)
    if sauce: cyl(x, y, .004, r * .82, .005, sauce, seg=20)


def paper_tray(sx=.12, sy=.08, h=.022, m=None, x=0, y=0):
    """牛皮纸托（小吃摊打包）：敞口方盘"""
    m = m or M('kraft', '#c9a46e', .85)
    bm = bm_of(m)
    lo = [(-sx / 2 + .01, -sy / 2 + .01), (sx / 2 - .01, -sy / 2 + .01), (sx / 2 - .01, sy / 2 - .01), (-sx / 2 + .01, sy / 2 - .01)]
    hi = [(-sx / 2, -sy / 2), (sx / 2, -sy / 2), (sx / 2, sy / 2), (-sx / 2, sy / 2)]
    L = [bm.verts.new((x + a, y + b, 0)) for a, b in lo]; H = [bm.verts.new((x + a, y + b, h)) for a, b in hi]
    I = [bm.verts.new((x + a * .96, y + b * .96, h)) for a, b in hi]; IL = [bm.verts.new((x + a * .96, y + b * .96, .002)) for a, b in lo]
    bm.faces.new(L[::-1])
    for i in range(4):
        j = (i + 1) % 4
        bm.faces.new((L[i], L[j], H[j], H[i])); bm.faces.new((H[i], H[j], I[j], I[i])); bm.faces.new((I[i], I[j], IL[j], IL[i]))
    bm.faces.new(IL)
    return .003


def claypot(r=.095, h=.075, m=None, x=0, y=0):
    """砂锅（姜母鸭、海鲜粥）：深棕、外面一圈白釉口、两只小耳"""
    m = m or M('clay', '#4a2e22', .8)
    lathe([(0, .004), (r * .7, .004), (r * .72, 0), (r * .95, .02), (r, h * .6), (r * .96, h), (r * .9, h + .004), (r * .88, h - .004), (r * .9, h * .55), (r * .7, .012), (0, .012)], m, 32, x, y)
    for s in (-1, 1): blob(x + s * (r + .006), y, h * .7, .012, m, sx=.9, sy=1.4, sz=.45, seg=8)
    return h * .75


def spoon(x, y, z, rz=0.0, m=None, s=1.0):
    """瓷汤匙：椭圆小勺 + 上翘的柄"""
    m = m or M('porcelain', '#f6f4ee', .45)
    c, sn = math.cos(rz), math.sin(rz)
    P = lambda a, b, h: (x + (a * c - b * sn) * s, y + (a * sn + b * c) * s, z + h * s)
    blob(*P(0, 0, .006), .016 * s, m, sx=1.25, sy=.85, sz=.45, rz=rz, seg=12)
    bar(P(.016, 0, .007), P(.062, 0, .022), .009 * s, .004 * s, m)


def chopsticks(x, y, z, rz=0.0, m=None, L=.22):
    m = m or M('bamboo', '#d8b47a', .7)
    c, s = math.cos(rz), math.sin(rz)
    for o in (-.007, .007):
        bar((x - c * L / 2 - s * o, y - s * L / 2 + c * o, z), (x + c * L / 2 - s * o * 1.6, y + s * L / 2 + c * o * 1.6, z + .004), .005, .005, m)


def liquid(r, z, m, x=0, y=0, seg=22):
    """汤面 / 粥面：薄圆片"""
    cyl(x, y, z - .004, r, .004, m, seg=seg)


# ------------------------------------------------------------------ 导出 + 图标
def finish(key, icon=True):
    objs = lib.build(0.0, smooth_angle=40)   # 小东西不倒角（倒角修改器会让面数翻几倍），圆润靠形状本身
    n = lib.tri_count()
    os.makedirs(OUT_GLB, exist_ok=True)
    fp = os.path.join(OUT_GLB, key + '.glb')
    bpy.ops.export_scene.gltf(filepath=fp, export_format='GLB', export_apply=True, export_extras=True, export_yup=True,
                              export_texcoords=False, export_normals=True, use_selection=False, export_cameras=False, export_lights=False)
    print(f'FOOD {key} tris={n}', flush=True)
    if icon: render_icon(key)
    return n


def _bounds():
    mn = Vector((1e9,) * 3); mx = Vector((-1e9,) * 3)
    for ob in bpy.context.scene.objects:
        if ob.type != 'MESH': continue
        for c in ob.bound_box:
            w = ob.matrix_world @ Vector(c); mn = Vector(map(min, mn, w)); mx = Vector(map(max, mx, w))
    return mn, mx


def setup_render(res=(256, 256)):
    sc = bpy.context.scene
    try: sc.render.engine = 'BLENDER_EEVEE'
    except Exception: sc.render.engine = 'BLENDER_EEVEE_NEXT'
    sc.render.resolution_x, sc.render.resolution_y = res; sc.render.film_transparent = True
    vt = [x.identifier for x in sc.view_settings.bl_rna.properties['view_transform'].enum_items]
    sc.view_settings.view_transform = 'AgX' if 'AgX' in vt else 'Filmic'
    try: sc.view_settings.look = 'AgX - Base Contrast'
    except Exception: pass
    try: sc.eevee.taa_render_samples = 24; sc.eevee.use_shadows = True
    except Exception: pass
    lib._world()
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 3.6; sun.angle = math.radians(12); sun.color = (1, .97, .92)
    so = bpy.data.objects.new('sun', sun); so.rotation_euler = (math.radians(38), 0, math.radians(-30)); sc.collection.objects.link(so)
    return sc


def render_icon(key, elev=42, az=-112):
    """256×256 透明底图标：左前上方 3/4 俯视，透视，按包围盒收紧"""
    sc = setup_render()
    mn, mx = _bounds(); ctr = (mn + mx) / 2; size = (mx - mn).length
    cd = bpy.data.cameras.new('cam'); cd.lens = 70; cd.clip_start = .005; cd.clip_end = 20
    cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
    a, e = math.radians(az), math.radians(elev)
    dvec = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)))
    from bpy_extras.object_utils import world_to_camera_view
    d = size * 2.2
    for _ in range(6):
        cam.location = ctr + dvec * d; cam.rotation_euler = (ctr - cam.location).to_track_quat('-Z', 'Y').to_euler(); bpy.context.view_layer.update()
        pts = [world_to_camera_view(sc, cam, Vector((x, y, z))) for x in (mn.x, mx.x) for y in (mn.y, mx.y) for z in (mn.z, mx.z)]
        ext = max(max(abs(p.x - .5), abs(p.y - .5)) for p in pts) * 2
        d *= max(ext, 1e-3) / .97
    os.makedirs(OUT_ICON, exist_ok=True)
    sc.render.filepath = os.path.join(OUT_ICON, key + '.png')
    bpy.ops.render.render(write_still=True)
