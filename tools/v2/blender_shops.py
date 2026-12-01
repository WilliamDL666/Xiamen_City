# 世茂商场 16 种店铺的店内场景：Blender 里用基本体搭出来，从店门口往里拍一张，拼成一张大图给游戏里橱窗后面用
# 用法：blender -b -P tools/v2/blender_shops.py -- <输出目录> [店号 ...]，再跑 python tools/v2/stitch_shops.py <输出目录> 拼成 assets/mall/shop_interiors.jpg
# S3 高清版（2026-11-30）：每格 2048×1152；Cycles + OIDN 降噪、AgX 色调；平滑着色 + 大倒角；Q 版小人露脸（刘海不再盖住脸）；墙面/天花/角落补细节
# 店的顺序和 v2/mall.js 里 NMV 一样：潮玩、比萨、冰室、眼镜、影城、美妆集合、咖啡、服饰、珠宝、生活馆、书店、茶饮、数码、美妆、火锅、运动
import bpy, bmesh, math, random, sys, os
from mathutils import Matrix, Vector

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.abspath('shops_out')
os.makedirs(OUT, exist_ok=True)
W, D, H = 8.0, 5.2, 4.5          # 店面宽 8 米、进深 6 米、拍到的高度 4.5 米（门口那个口子正好占满画面）
RX, RY = 2048, 1152

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    try:
        pr = bpy.context.preferences.addons['cycles'].preferences
        for t in ('OPTIX', 'CUDA', 'HIP'):
            try:
                pr.compute_device_type = t; pr.get_devices()
                if any(d.type == t for d in pr.devices):
                    for d in pr.devices: d.use = d.type == t
                    sc.cycles.device = 'GPU'; break
            except Exception: pass
    except Exception: pass
    sc.cycles.samples = int(os.environ.get('SHOP_SAMPLES', '160')); sc.cycles.use_denoising = True
    try: sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    except Exception: pass
    sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 3; sc.cycles.glossy_bounces = 3; sc.cycles.transparent_max_bounces = 8
    sc.cycles.sample_clamp_indirect = 6.0
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = RX, RY, 100
    sc.view_settings.view_transform = 'AgX'
    try: sc.view_settings.look = 'AgX - Medium High Contrast'
    except Exception: pass
    sc.view_settings.exposure = float(os.environ.get('SHOP_EXPOSURE', '0.35'))
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.55, 0.52, 0.48, 1); bg.inputs[1].default_value = 0.25
    return sc

MATS = {}
def mat(name, col, rough=0.5, metal=0.0, emit=0.0, alpha=1.0):
    k = (name, col, rough, metal, emit, alpha)
    if k in MATS: return MATS[k]
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    c = tuple(int(col[i:i + 2], 16) / 255 for i in (1, 3, 5)); c = tuple(x * .88 + .07 for x in c); c = tuple(x ** 2.2 for x in c) + (1,)   # 往糖果色靠：整体提亮、去掉死黑
    b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = max(rough, .45) if metal < .5 else rough; b.inputs['Metallic'].default_value = metal * .5
    if emit > 0:
        b.inputs['Emission Color'].default_value = c; b.inputs['Emission Strength'].default_value = emit * 1.6
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        try: b.inputs['Transmission Weight'].default_value = .6
        except Exception: pass
        try: m.surface_render_method = 'BLENDED'
        except Exception: pass
    MATS[k] = m; return m

def floor_mat(col, rough):
    """地砖：两种接近的颜色棋盘格 + 细缝，box 的 UV 是 0~1，所以按 8 米宽算格子数"""
    k = ('floorT', col, rough)
    if k in MATS: return MATS[k]
    m = bpy.data.materials.new('floorT'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    c = tuple((int(col[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5))
    tc = nt.nodes.new('ShaderNodeTexCoord'); ck = nt.nodes.new('ShaderNodeTexChecker'); ck.inputs['Scale'].default_value = 1.0
    mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (W / 0.8, D / 0.8, 1)
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector']); mp.inputs['Scale'].default_value = (1 / 0.8, 1 / 0.8, 1)
    nt.links.new(mp.outputs['Vector'], ck.inputs['Vector'])
    ck.inputs['Color1'].default_value = c + (1,); ck.inputs['Color2'].default_value = tuple(x * 0.86 for x in c) + (1,)
    nt.links.new(ck.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough
    MATS[k] = m; return m

class B:
    """按材质攒 bmesh，最后每种材质一个物体（快）"""
    def __init__(s): s.bms = {}
    def bm(s, m):
        if m not in s.bms: s.bms[m] = bmesh.new()
        return s.bms[m]
    def box(s, x, y, z, sx, sy, sz, m, rz=0):        # (x,y,z) 是底面中心
        M = Matrix.Translation((x, y, z + sz / 2)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Diagonal((sx, sy, sz, 1))
        bmesh.ops.create_cube(s.bm(m), size=1, matrix=M)
    def cyl(s, x, y, z, r, h, m, seg=16, r2=None, axis='Z'):
        R = Matrix.Identity(4) if axis == 'Z' else Matrix.Rotation(math.pi / 2, 4, 'X' if axis == 'Y' else 'Y')
        M = Matrix.Translation((x, y, z)) @ R @ Matrix.Translation((0, 0, h / 2))
        bmesh.ops.create_cone(s.bm(m), cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h, matrix=M)
    def sph(s, x, y, z, r, m, seg=12, sz=1.0):
        M = Matrix.Translation((x, y, z)) @ Matrix.Diagonal((1, 1, sz, 1))
        bmesh.ops.create_uvsphere(s.bm(m), u_segments=seg, v_segments=max(6, seg // 2), radius=r, matrix=M)
    def done(s):
        for m, bm in s.bms.items():
            me = bpy.data.meshes.new(m.name); bm.to_mesh(me); bm.free(); me.materials.append(m)
            for p in me.polygons: p.use_smooth = True
            try: me.set_sharp_from_angle(angle=math.radians(40))      # 平滑着色：圆的东西变圆，方块棱角保持硬边
            except Exception: pass
            ob = bpy.data.objects.new(m.name, me); bpy.context.scene.collection.objects.link(ob)
            if not m.name.startswith(('floor', 'wall', 'side', 'ceil', 'panel', 'skin', 'eye', 'hair', 'blush', 'mouth', 'cord')):
                bv = ob.modifiers.new('bv', 'BEVEL'); bv.width = 0.028; bv.segments = 3; bv.limit_method = 'ANGLE'; bv.harden_normals = True   # 玩具风：倒角加大（原 1.2 厘米 → 2.8 厘米）
                try: bv.clamp_overlap = True
                except Exception: pass

def light(x, y, z, e=300, size=1.2, col=(1, .93, .82)):
    ld = bpy.data.lights.new('l', 'AREA'); ld.energy = e; ld.size = size; ld.color = col
    ob = bpy.data.objects.new('l', ld); ob.location = (x, y, z); bpy.context.scene.collection.objects.link(ob)

def camera():
    cd = bpy.data.cameras.new('cam'); cd.sensor_fit = 'HORIZONTAL'; cd.sensor_width = 36
    dist = 14.0; cd.lens = 36 / 2 / (W / 2 / dist)                   # 门口 8 米宽正好占满画面宽
    cd.shift_y = (H / 2 - 1.65) / W                                # 机位在人眼高度 1.65，画面上下正好是 0~4.5 米
    ob = bpy.data.objects.new('cam', cd); ob.location = (0, -dist, 1.65); ob.rotation_euler = (math.pi / 2, 0, 0)
    bpy.context.scene.collection.objects.link(ob); bpy.context.scene.camera = ob

def room(b, wall, floor, ceil='#f4f2ec', side=None, floor_r=0.3, lights=True, ceil_e=1.8):
    b.box(0, D / 2, -0.05, W + 0.4, D, 0.05, floor_mat(floor, floor_r))
    b.box(0, D - .01, 0, W, .03, .12, mat('skirt', '#3a3530', .5))
    for sx in (-1, 1): b.box(sx * (W / 2 - .01), D / 2, 0, .03, D, .12, mat('skirt', '#3a3530', .5))
    b.box(0, D + 0.05, 0, W + 0.4, 0.1, H + 0.6, mat('wall', wall, 0.7))
    for sx in (-1, 1): b.box(sx * (W / 2 + 0.05), D / 2, 0, 0.1, D + 0.2, H + 0.6, mat('side', side or wall, 0.7))
    b.box(0, D / 2, H + 0.3, W + 0.4, D + 0.2, 0.08, mat('ceil', ceil, 0.8))
    if lights:
        for i in range(3):
            for j in range(3):
                b.box(-2.6 + i * 2.6, 1.2 + j * 1.8, H + 0.26, 1.2, 0.3, 0.03, mat('panel', '#fff4e0', 0.5, emit=ceil_e))
        for i in range(3): light(-2.6 + i * 2.6, 2.8, H + 0.1, e=260, size=2.0)
        light(0, 0.8, H, e=180, size=3)
    # 精修：后墙顶上一道暖光灯槽、两侧墙一道腰线、天花两排轨道射灯
    b.box(0, D - .04, H + .12, W, .06, .05, mat('cove', '#fff1d6', .4, emit=3.0))
    for sx in (-1, 1):
        b.box(sx * (W / 2 - .02), D / 2, 1.0, .04, D, .04, mat('rail', '#d8d2c8', .4))
        b.box(sx * 2.9, D / 2, H + .2, .05, D - .6, .04, mat('track', '#2b2b2b', .4))
        for k in range(4): b.cyl(sx * 2.9, .9 + k * 1.15, H + .06, .05, .14, mat('track', '#2b2b2b', .4), seg=12); b.cyl(sx * 2.9, .9 + k * 1.15, H + .045, .035, .02, mat('spotl', '#fff0d0', .3, emit=8), seg=12)
    # 两侧墙各一幅画（灯箱画）、门口两角一盆绿植
    for sx in (-1, 1):
        c = R.choice(['#f2c230', '#4a9fd8', '#e86a5a', '#6fbf73', '#f29bb8'])
        b.box(sx * (W / 2 - .03), 3.6, 2.4, .04, 1.1, .8, mat('frame', '#2b2b2b', .4)); b.box(sx * (W / 2 - .06), 3.6, 2.45, .03, .95, .7, mat('art' + c, c, .5, emit=.5))
        b.cyl(sx * 3.55, .55, 0, .2, .45, mat('pot', '#efe9e0', .4), seg=20, r2=.16)
        for k in range(5): b.sph(sx * 3.55 + R.uniform(-.12, .12), .55 + R.uniform(-.12, .12), .65 + k * .14, .2 - k * .02, mat('leaf', '#5fa65a', .7), seg=12)

R = random.Random(7)
PAL = ['#e86a5a', '#4a9fd8', '#f2c230', '#6fbf73', '#f29bb8', '#9b7fd4', '#ffffff', '#2b2b2b', '#e8a33d', '#3fb6a8']
def prods(b, x0, x1, y, z, rows, dz, depth=0.25, kind='box', pal=PAL, gap=0.03, wmin=.08, wmax=.18, hmax=None):
    for r in range(rows):
        x = x0
        while x < x1:
            w = R.uniform(wmin, wmax); h = R.uniform(.12, hmax or dz * .8); c = R.choice(pal)
            if x + w > x1: break
            if kind == 'box': b.box(x + w / 2, y, z + r * dz, w - gap, depth * R.uniform(.6, 1), h, mat('p' + c, c, 0.45))
            elif kind == 'bottle': b.cyl(x + w / 2, y, z + r * dz, w * .32, h, mat('p' + c, c, 0.25), seg=10)
            x += w

def shelf_wall(b, x0, x1, y, rows, z0=0.3, dz=0.42, col='#ffffff', item='box', pal=PAL, depth=0.35, back=None):
    if back: b.box((x0 + x1) / 2, y + depth / 2 + .03, 0, x1 - x0, .04, z0 + rows * dz + .1, mat('sb' + back, back, .6))
    for r in range(rows + 1): b.box((x0 + x1) / 2, y, z0 + r * dz - .03, x1 - x0, depth, .03, mat('sh' + col, col, 0.4))
    for x in (x0, x1): b.box(x, y, 0, .04, depth, z0 + rows * dz, mat('sh' + col, col, 0.4))
    prods(b, x0 + .05, x1 - .05, y, z0, rows, dz, depth * .8, kind=item, pal=pal)

def table(b, x, y, top='#a8794e', r=0.45, h=0.74, round_=True, leg='#2b2b2b'):
    if round_: b.cyl(x, y, h - .04, r, .04, mat('t' + top, top, .4), seg=24)
    else: b.box(x, y, h - .04, r * 2, r * 2, .04, mat('t' + top, top, .4))
    b.cyl(x, y, 0, .04, h - .04, mat('leg', leg, .4, .6))

def chair(b, x, y, col='#2b2b2b', face=0.0):
    m = mat('c' + col, col, .5)
    b.box(x, y, .44, .42, .42, .05, m, face)
    bx, by = x - math.sin(face) * .2, y - math.cos(face) * .2
    b.box(bx, by, .44, .42 if abs(math.cos(face)) > .5 else .04, .04 if abs(math.cos(face)) > .5 else .42, .45, m)
    for dx in (-.18, .18):
        for dy in (-.18, .18): b.cyl(x + dx, y + dy, 0, .015, .44, mat('leg', '#2b2b2b', .4, .6), seg=6)

HAIR = ['#3a2c26', '#1d1a18', '#6b4a32', '#b0703a', '#2b2f3a']
def person(b, x, y, col, s=1.0, hair=None, hat=None):   # Q 版小人（和游戏里 toy.js 一个路子）：大圆头、圆身子、短腿、豆豆眼；脸朝镜头（-y）
    s *= .92; hair = hair or R.choice(HAIR)
    for dx in (-.1, .1): b.cyl(x + dx * s, y, .07 * s, .085 * s, .34 * s, mat('pl', '#3a3f47', .6), seg=12); b.sph(x + dx * s, y - .04 * s, .06 * s, .1 * s, mat('shoe', '#f4f4f2', .5), seg=12, sz=.6)
    b.cyl(x, y, .38 * s, .25 * s, .46 * s, mat('pc' + col, col, .7), seg=20, r2=.2 * s); b.sph(x, y, .4 * s, .25 * s, mat('pc' + col, col, .7), seg=16, sz=.5)
    for dx in (-.27, .27): b.cyl(x + dx * s, y, .48 * s, .065 * s, .3 * s, mat('pc' + col, col, .7), seg=10); b.sph(x + dx * s, y, .46 * s, .07 * s, mat('skin', '#f6d2b8', .6), seg=10)
    hz = 1.18 * s; b.sph(x, y, hz, .33 * s, mat('skin', '#f6d2b8', .6), seg=24, sz=.94)
    b.sph(x, y + .09 * s, hz + .07 * s, .335 * s, mat('hair' + hair, hair, .7), seg=24, sz=.88)                        # 头发：往后、往上偏，脸露出来
    b.sph(x, y - .13 * s, hz + .19 * s, .25 * s, mat('hair' + hair, hair, .7), seg=20, sz=.45)                           # 刘海：一片扁圆，在眉毛上面，不挡眼睛
    for dx in (-.11, .11):
        b.sph(x + dx * s, y - .3 * s, hz - .02 * s, .042 * s, mat('eye', '#1d1a18', .3), seg=10, sz=1.25)
        b.sph(x + (dx * 1.55) * s, y - .27 * s, hz - .1 * s, .045 * s, mat('blush', '#f59a9a', .6), seg=10, sz=.5)
    b.sph(x, y - .31 * s, hz - .13 * s, .03 * s, mat('mouth', '#c0504a', .5), seg=8, sz=.5)
    if hat: b.cyl(x, y + .02 * s, hz + .2 * s, .3 * s, .1 * s, mat('hat' + hat, hat, .6), seg=20, r2=.26 * s); b.cyl(x, y - .1 * s, hz + .2 * s, .2 * s, .02 * s, mat('hat' + hat, hat, .6), seg=20)

def counter(b, x, y, w, col='#f4f1ea', top='#3a3330', h=1.0, d=0.7):
    b.box(x, y, 0, w, d, h, mat('ct' + col, col, .4)); b.box(x, y, h, w + .1, d + .1, .05, mat('tp' + top, top, .25))

def lightbox(b, x, y, z, w, h, col, e=2.5):
    b.box(x, y, z, w, .06, h, mat('lb' + col, col, .4, emit=e))

def pendant(b, x, y, z=3.0, col='#ffd9a0', r=.18):
    b.cyl(x, y, z + r, .006, H - z, mat('cord', '#222222', .5), seg=6); b.sph(x, y, z, r, mat('pd' + col, col, .4, emit=6))

# ------------------------------------------------------------------ 16 种店
def s_toy(b):           # 潮玩（泡泡玛特）：白墙、一格一格的玻璃展柜摆满公仔、中间展台
    room(b, '#f7f5f2', '#d9d6d2')
    for c in range(10):
        for r in range(5):
            x, z = -3.6 + c * .8, .5 + r * .62
            b.box(x, D - .2, z, .72, .32, .02, mat('gl', '#ffffff', .1))
            col = R.choice(PAL); b.cyl(x, D - .2, z + .02, .09, .2, mat('f' + col, col, .4)); b.sph(x, D - .2, z + .3, .1, mat('fh' + col, R.choice(['#ffe0c8', '#ffffff', col]), .4))
    lightbox(b, 0, D - .1, 3.6, 3.0, .6, '#ff6f91', 3)
    for sx in (-1, 1):
        b.box(sx * 1.6, 3.0, 0, 1.6, .9, .9, mat('wt', '#ffffff', .3))
        for k in range(6): col = R.choice(PAL); b.cyl(sx * 1.6 - .6 + k * .24, 3.0 + R.uniform(-.25, .25), .9, .07, .16, mat('f' + col, col, .4)); b.sph(sx * 1.6 - .6 + k * .24, 3.0, 1.14, .08, mat('fh' + col, col, .4))
    for sx in (-1, 1): shelf_wall(b, sx * 3.9 - .0, sx * 3.9 + .01, 3, 0, col='#ffffff')
    person(b, 2.6, 1.8, '#ff6f91')

def s_pizza(b):         # 比萨：红蓝配色、柜台、后面烤炉、墙上菜单灯箱、几张桌子
    room(b, '#f2efe8', '#8a6a4a', side='#d2382f')
    b.box(0, D + .0, 3.3, W, .05, 1.2, mat('band', '#1f4fa0', .5))
    counter(b, 0, 4.4, 6.0, '#d2382f', '#2b2b2b', 1.05, .8)
    b.box(-2, D - .5, 0, 1.6, .9, 1.6, mat('oven', '#3a3a3a', .4, .6)); b.box(-2, D - .96, .7, 1.0, .02, .35, mat('fire', '#ff7a1a', .3, emit=8))
    for k in range(3): lightbox(b, .6 + k * 1.3, D - .02, 2.0, 1.1, .8, ['#ffd24a', '#ffffff', '#ffd24a'][k], 2)
    for x, y in ((-2.6, 1.6), (0, 2.0), (2.6, 1.6)):
        table(b, x, y, '#ffffff', .4); chair(b, x - .6, y, '#1f4fa0', math.pi / 2); chair(b, x + .6, y, '#1f4fa0', -math.pi / 2)
    for k in range(5): b.cyl(-1.2 + k * .6, 4.4, 1.1, .17, .03, mat('pz', '#e8a33d', .6), seg=20)
    person(b, 1.0, 5.0, '#d2382f')

def s_bingshi(b):       # 港式冰室：绿色瓷砖墙、红色卡座、小方桌、霓虹灯管
    room(b, '#3f8f6a', '#e8e0d0', side='#f2efe8')
    for x in range(-3, 4, 2):
        b.box(x, D - .35, 0, 1.6, .6, .5, mat('booth', '#b8312a', .5)); b.box(x, D - .1, .5, 1.6, .15, .7, mat('booth', '#b8312a', .5))
        table(b, x, D - 1.1, '#f2efe8', .35, round_=False)
    for x in (-2.5, 0, 2.5): table(b, x, 2.3, '#f2efe8', .35, round_=False); chair(b, x - .55, 2.3, '#7a4a2a', math.pi / 2); chair(b, x + .55, 2.3, '#7a4a2a', -math.pi / 2)
    b.box(0, D - .03, 3.2, 3.6, .04, .06, mat('neon', '#ff5a8a', .3, emit=12)); b.box(0, D - .03, 3.5, 2.4, .04, .06, mat('neon2', '#5affd0', .3, emit=12))
    for k in range(4): b.box(-1.8 + k * 1.2, D - .03, 2.6, .5, .04, .5, mat('neon3', '#ffd24a', .3, emit=6))
    for k in range(8): pendant(b, -3.5 + k, 1.0 + (k % 2) * 2.4, 3.1, '#ffe2a0', .14)

def s_glasses(b):       # 眼镜：白色极简、墙上一排排细层板摆眼镜、中间白展台、镜子
    room(b, '#ffffff', '#cfcac2')
    for x in (-3.2, 3.2): lightbox(b, x, D - .06, .3, 1.0, 2.2, '#c9b8a4', 1.2)
    b.box(0, 1.6, 0, 1.6, .6, .45, mat('sofa', '#3a3a3a', .7)); b.box(0, 1.35, .45, 1.6, .12, .45, mat('sofa', '#3a3a3a', .7))
    for sx in (-1, 1):
        for r in range(8):
            z = .9 + r * .3; b.box(sx * 2, D - .1, z, 3.4, .14, .015, mat('gs', '#e8e8e8', .3))
            for k in range(14):
                x = sx * 2 - 1.55 + k * .24; m = mat('fr' + str(k % 3), ['#111111', '#7a4a2a', '#c9a35a'][k % 3], .3, .5)
                for dx in (-.045, .045): b.cyl(x + dx, D - .12, z + .03, .035, .006, m, seg=12, axis='Y')
    b.box(0, D - .08, .2, .9, .05, 2.6, mat('mirror', '#dfe6ea', .05, 1.0))
    for x in (-1.6, 1.6):
        b.box(x, 2.6, 0, 1.4, .7, 1.0, mat('wt', '#ffffff', .3))
        for k in range(5): b.box(x - .5 + k * .25, 2.6, 1.0, .14, .05, .04, mat('g1', '#111111', .3, .5))
    lightbox(b, 0, D - .05, 3.6, 2.4, .4, '#111111', 0.0)

def s_cinema(b):        # 影城大堂：深色墙、海报灯箱、售票台、红地毯
    room(b, '#24222a', '#5a1d1d', ceil='#1a1a1e', ceil_e=0.6)
    counter(b, 0, D - 1.4, 5.0, '#2b2a30', '#c9a35a', 1.1, .8)
    b.box(0, D - .05, 1.6, 5.4, .05, 1.6, mat('scr', '#3a6fc0', .3, emit=2.5))
    for sx in (-1, 1):
        for k in range(3): b.box(sx * (W / 2 - .06), 1.0 + k * 1.6, .9, .05, 1.0, 1.6, mat('ps' + str(k), ['#ff8a5a', '#5a8aff', '#ffd24a'][k], .3, emit=3))
    for k in range(6): b.sph(-3 + k * 1.2, 2.5, H - .1, .12, mat('spot', '#fff0d0', .3, emit=10))
    b.box(-3.2, 2.2, 0, .8, .7, 1.6, mat('pop', '#d2382f', .4)); b.box(-3.2, 2.2, 1.6, .7, .6, .5, mat('popg', '#ffe9a0', .3, emit=2))
    light(0, 3, H - .2, e=300, size=3, col=(1, .85, .7))
    for k in range(5): b.cyl(-1.6 + k * .8, 2.6, 0, .03, .95, mat('post', '#c9a35a', .2, 1.0))
    b.box(0, 2.6, .85, 3.2, .02, .04, mat('rope', '#9e1c1c', .8))
    for k in range(4): person(b, -1.5 + k * .8, 3.3, R.choice(PAL))
    for k in range(3): b.box(-2.2 + k * 2.2, D - .05, 3.3, 1.6, .05, .7, mat('ps' + str(k), ['#ff8a5a', '#5a8aff', '#ffd24a'][k], .3, emit=3))

def s_beauty_mix(b):    # 美妆集合店：绿色、三排中岛货架摆满小瓶子、靠墙货架、镜子
    room(b, '#f4f1ea', '#e6e2da')
    b.box(0, D - .05, 3.4, W, .05, .6, mat('gb', '#2f7a52', .5))
    shelf_wall(b, -3.8, 3.8, D - .3, 6, item='bottle', col='#ffffff', pal=['#f29bb8', '#ffffff', '#2f7a52', '#c9a35a', '#e86a5a', '#9b7fd4'], back='#eaf2ec')
    for x in (-2.4, 0, 2.4):
        b.box(x, 2.6, 0, .9, 2.2, 1.3, mat('gond', '#ffffff', .4))
        for sy in (-1, 1): prods(b, x - .4, x + .4, 2.6 + sy * .9, 1.3, 1, .3, .12, kind='bottle', pal=['#f29bb8', '#2f7a52', '#ffffff', '#c9a35a'])
        prods(b, x - .4, x + .4, 2.6, 1.3, 1, .25, .8, kind='bottle')

def s_coffee(b):        # 咖啡：木吧台、咖啡机、黑板菜单、吊灯、几张圆桌
    room(b, '#e8dcc8', '#6b4a32', side='#f2ebde')
    counter(b, .8, 4.6, 5.0, '#7a5034', '#e8e2d6', 1.05, .7)
    b.box(-.2, 4.6, 1.1, .8, .45, .5, mat('esp', '#c9ced2', .2, .9)); b.box(1.6, 4.6, 1.1, .5, .4, .35, mat('grinder', '#2b2b2b', .3, .4))
    b.box(.8, D - .05, 1.8, 3.2, .05, 1.3, mat('chalk', '#2a2a28', .9))
    for k in range(6): b.box(-.4 + (k % 3) * 1.0, D - .08, 2.1 + (k // 3) * .5, .7, .02, .05, mat('chalkt', '#f2efe8', .9, emit=.6))
    shelf_wall(b, -3.8, -1.8, D - .25, 4, col='#7a5034', pal=['#c9a35a', '#ffffff', '#6b4a32', '#3a6a4a'])
    for x, y in ((-2.6, 1.6), (-.6, 2.4), (1.8, 1.6), (3.0, 3.0)):
        table(b, x, y, '#e8e2d6', .35); chair(b, x - .55, y, '#3a3330', math.pi / 2); chair(b, x + .55, y, '#3a3330', -math.pi / 2)
    for k in range(5): pendant(b, -1.2 + k * .9, 4.4, 2.6, '#ffcf8a', .13)
    person(b, 1.2, 5.3, '#2b2b2b')

def s_fashion(b):       # 服饰：衣架挂满衣服、墙上叠放的衣服、两个模特
    room(b, '#f2efe8', '#bfb2a0')
    for x0 in (-3.0, 0.4):
        b.box(x0 + 1.3, 2.6, 1.55, 2.6, .03, .03, mat('rod', '#c9ced2', .2, .9))
        for sx in (x0, x0 + 2.6): b.cyl(sx, 2.6, 0, .02, 1.6, mat('rod', '#c9ced2', .2, .9))
        for k in range(18): c = R.choice(['#2b2b2b', '#e8e2d6', '#7a8a9a', '#a35a4a', '#556b4a', '#ffffff', '#c9a35a']); b.box(x0 + .15 + k * .13, 2.6, .55, .03, .5, .95, mat('cl' + c, c, .8))
    for r in range(4):
        b.box(0, D - .25, .6 + r * .55, W - .4, .45, .03, mat('wsh', '#a8794e', .5))
        for k in range(16): c = R.choice(['#2b2b2b', '#e8e2d6', '#7a8a9a', '#a35a4a', '#ffffff']); b.box(-3.6 + k * .48, D - .25, .63 + r * .55, .38, .32, .2, mat('fold' + c, c, .8))
    for x in (-3.4, 3.4): b.box(x, 4.6, 0, .3, .3, .05, mat('base', '#2b2b2b', .4)); b.cyl(x, 4.6, .05, .02, 1.0, mat('rod', '#c9ced2', .2, .9)); b.cyl(x, 4.6, 1.0, .2, .65, mat('dress' + str(x), '#e8e2d6' if x < 0 else '#2b2b2b', .8), r2=.16); b.sph(x, 4.6, 1.8, .11, mat('mq', '#f2efe8', .4))

def s_jewel(b):         # 珠宝：深木 + 金色、U 形玻璃柜台、射灯
    room(b, '#3a2a20', '#efe6d6', ceil='#efe6d6')
    b.box(0, D - .05, 2.4, 2.4, .05, 1.0, mat('gold', '#d1a85a', .25, 1.0))
    for x, y, w, d, rz in ((0, D - 1.6, 5.0, .6, 0), (-2.8, 3.0, 2.6, .6, math.pi / 2), (2.8, 3.0, 2.6, .6, math.pi / 2)):
        b.box(x, y, 0, w, d, .85, mat('cab', '#2a1d16', .4), rz); b.box(x, y, .85, w, d, .3, mat('glass', '#dfefff', .05, alpha=.25), rz)
        for k in range(10):
            t = (k + .5) / 10 - .5; px, py = (x + t * w, y) if rz == 0 else (x, y + t * w)
            b.sph(px, py, .92, .035, mat('au', '#ffd27a', .2, 1.0, emit=.5))
    for k in range(8): b.sph(-3.2 + k * .9, 2.4, H - .1, .08, mat('spot', '#fff0d0', .3, emit=12))
    light(0, 3.0, H - .3, e=380, size=3, col=(1, .9, .75))
    person(b, 0, D - .9, '#2b2b2b')
    for x in (-2.6, -1.3, 1.3, 2.6):
        b.box(x, D - .3, .9, 1.1, .4, 1.4, mat('wcab', '#2a1d16', .4)); b.box(x, D - .1, .9, 1.0, .02, 1.3, mat('wcabl', '#fff2d8', .3, emit=1.2))
        for k in range(6): b.sph(x - .4 + k * .16, D - .3, 1.3 + (k % 2) * .5, .04, mat('au', '#ffd27a', .2, 1.0, emit=.5))
    b.cyl(0, 2.2, 0, .5, .95, mat('cab', '#2a1d16', .4), seg=24); b.cyl(0, 2.2, .95, .48, .35, mat('glass', '#dfefff', .05, alpha=.25), seg=24); b.sph(0, 2.2, 1.05, .08, mat('au', '#ffd27a', .2, 1.0, emit=.5))

def s_lifestyle(b):     # 生活馆：白色货架一排排、各色小商品、红色点缀
    room(b, '#ffffff', '#e6e2da')
    b.box(0, D - .05, 3.5, W, .05, .5, mat('red', '#d2382f', .5))
    shelf_wall(b, -3.8, 3.8, D - .3, 6, col='#ffffff', back='#fafafa')
    for x in (-2.2, 0, 2.2):
        b.box(x, 2.8, 0, 1.2, 1.6, .25, mat('wt', '#ffffff', .4))
        for r in range(3):
            b.box(x, 2.8, .45 + r * .38, 1.2, 1.6, .03, mat('wt', '#ffffff', .4))
            prods(b, x - .55, x + .55, 2.8 - .5, .48 + r * .38, 1, .3, .5); prods(b, x - .55, x + .55, 2.8 + .5, .48 + r * .38, 1, .3, .5)

def s_books(b):         # 书店：整面木书架、中间平台上堆着书、暖色吊灯
    room(b, '#5e3e26', '#8a6a4a', ceil='#e8dcc8')
    bc = ['#c0392b', '#2f6fc0', '#e8a33d', '#3f8f45', '#ece6da', '#5a4a8a', '#1d1d20', '#d86f97', '#b88f5f', '#6fb7a8']
    shelf_wall(b, -3.9, 3.9, D - .25, 8, z0=.15, dz=.42, col='#7a5034', pal=bc, depth=.3, back='#4a3020')
    for sx in (-1, 1):
        for r in range(9): b.box(sx * 3.8, 3.0, .15 + r * .42, .3, 4.0, .03, mat('wsh2', '#7a5034', .6))
        for r in range(8):
            y = 1.1
            while y < 4.9: h = R.uniform(.25, .36); w = R.uniform(.04, .07); c = R.choice(bc); b.box(sx * 3.8, y, .18 + r * .42, .22, w, h, mat('bk' + c, c, .8)); y += w + .005
    for x in (-1.4, 1.4):
        b.box(x, 2.8, 0, 1.6, 1.0, .8, mat('tb', '#a8794e', .5))
        for k in range(8): c = R.choice(bc); b.box(x - .6 + (k % 4) * .4, 2.6 + (k // 4) * .4, .8, .3, .22, .04 + R.random() * .12, mat('bk' + c, c, .8))
    for k in range(4): pendant(b, -2.4 + k * 1.6, 2.8, 2.7, '#ffcf8a', .16)

def s_tea(b):           # 茶饮：白色柜台、后墙菜单灯箱、一排杯子
    room(b, '#ffffff', '#d8d4cc')
    counter(b, 0, 4.2, 6.4, '#ffffff', '#e8e2d6', 1.05, .7)
    for k in range(4): lightbox(b, -2.4 + k * 1.6, D - .03, 2.0, 1.4, 1.0, ['#f6cf5a', '#f29bb8', '#8fdcc0', '#ffffff'][k], 2.2)
    b.box(0, D - .03, 3.3, 5.0, .04, .5, mat('acc', '#e86a5a', .5, emit=1))
    for k in range(12): c = R.choice(['#f6cf5a', '#f29bb8', '#8fdcc0', '#e8c49a']); b.cyl(-2.6 + k * .45, 4.1, 1.1, .05, .16, mat('cup' + c, c, .3), seg=10)
    for k in range(3): b.box(1.5 + k * .5, 4.6, 1.1, .3, .3, .6, mat('mach', '#c9ced2', .2, .8))
    for x in (-2.6, -1.6, 2.2, 3.0): b.cyl(x, 1.6, 0, .2, .7, mat('stool', '#f29bb8', .5))
    for k in range(3): person(b, -1.0 + k * .7, 3.0 - k * .1, R.choice(PAL))
    for x in (-3.4, 3.4): shelf_wall(b, x - .5, x + .5, D - .3, 4, z0=.4, col='#ffffff', item='bottle', pal=['#f6cf5a', '#f29bb8', '#8fdcc0'])
    person(b, -.5, 4.9, '#f29bb8'); person(b, .8, 4.9, '#f29bb8')

def s_digital(b):       # 数码：白色长桌摆满手机电脑、后墙大屏、木色点缀
    room(b, '#f2f2f0', '#cfcfcf')
    b.box(0, D - .05, 1.2, 5.6, .05, 2.2, mat('big', '#2a6fd0', .2, emit=2.5))
    for x in (-3.0, 3.0): b.box(x, D - .05, 0, 1.6, .1, 3.6, mat('woodp', '#c49a6c', .6))
    for y in (2.0, 3.8):
        b.box(0, y, 0, 5.0, 1.0, .85, mat('wt', '#ffffff', .3))
        for k in range(8):
            x = -2.2 + k * .63
            if k % 3 == 0: b.box(x, y, .85, .34, .24, .015, mat('lap', '#c9ced2', .2, .8)); b.box(x, y + .12, .86, .34, .015, .22, mat('lapscr', '#1a3050', .2, emit=1.5))
            else: b.box(x, y, .85, .08, .16, .012, mat('ph', '#1a1a1a', .2, emit=.0)); b.box(x, y, .862, .07, .14, .002, mat('phs', '#3a7fc0', .2, emit=2))
    person(b, 2.2, 2.9, '#ff7a1a')
    for x0 in (-3.9, 2.9):
        for r in range(4):
            b.box(x0 + .5, D - .2, .9 + r * .5, 1.0, .25, .02, mat('wt', '#ffffff', .3))
            for k in range(4): b.box(x0 + .15 + k * .23, D - .2, .92 + r * .5, .12, .02, .22, mat('phs', '#3a7fc0', .2, emit=2))
    person(b, -1.2, 2.9, '#4a9fd8'); person(b, .6, 1.2, '#e86a5a')

def s_makeup(b):        # 美妆：粉色、后墙货架小瓶子、带灯泡的镜子、凳子
    room(b, '#fbe3ec', '#f4f1ea')
    shelf_wall(b, -3.8, 3.8, D - .3, 5, z0=.5, col='#ffffff', item='bottle', pal=['#f29bb8', '#ffffff', '#c9a35a', '#d2382f', '#2b2b2b', '#f6dcc0'], back='#fff5f8')
    for x in (-2.4, 0, 2.4):
        b.box(x, 3.0, 0, 1.4, .6, .9, mat('wt', '#ffffff', .3)); b.box(x, 3.25, .9, 1.0, .04, .8, mat('mir', '#e8eef2', .05, 1.0))
        for k in range(8): a = k / 8 * math.pi * 2; b.sph(x + math.cos(a) * .55, 3.22, 1.3 + math.sin(a) * .45, .04, mat('bulb', '#fff6e0', .3, emit=8))
        prods(b, x - .6, x + .6, 2.85, .9, 1, .2, .2, kind='bottle', pal=['#f29bb8', '#c9a35a', '#d2382f'])
        b.cyl(x, 2.4, 0, .18, .55, mat('stool', '#f29bb8', .5))

def s_hotpot(b):        # 火锅：深木墙、红灯笼、木桌上一锅红汤、椅子
    room(b, '#4a2a1a', '#6b4a32', ceil='#3a2418', ceil_e=0.8)
    for x, y in ((-2.6, 1.8), (0, 1.8), (2.6, 1.8), (-1.3, 4.0), (1.3, 4.0)):
        table(b, x, y, '#7a5034', .5, round_=False); b.cyl(x, y, .74, .24, .1, mat('pot', '#c9ced2', .2, .9), seg=20); b.cyl(x, y, .83, .22, .02, mat('soup', '#c0301a', .3, emit=.6), seg=20)
        for a in range(4): f = a * math.pi / 2; chair(b, x + math.sin(f) * .7, y + math.cos(f) * .7, '#3a2418', f + math.pi)
    for k in range(7): b.sph(-3.3 + k * 1.1, 2.0 + (k % 2) * 1.8, 3.4, .22, mat('lantern', '#e0301a', .5, emit=5), sz=1.25)
    b.box(0, D - .05, 1.0, 4.0, .05, 2.0, mat('fan', '#c0301a', .6, emit=.4))
    light(0, 3, 3.6, e=300, size=3, col=(1, .7, .5))

def s_sport(b):         # 运动：黑橙配色、一整面鞋墙、服装架、试鞋凳
    room(b, '#2a2b2f', '#bfbfbf', side='#f2f2f0')
    b.box(0, D - .03, 3.3, W, .04, .3, mat('or', '#ff7a1a', .5, emit=1.5))
    for r in range(7):
        b.box(0, D - .2, .4 + r * .4, W - .6, .3, .02, mat('ssh', '#d8d8d8', .3))
        for k in range(12): c = R.choice(['#ffffff', '#ff7a1a', '#2b2b2b', '#4a9fd8', '#e86a5a']); b.box(-3.4 + k * .62, D - .2, .42 + r * .4, .3, .14, .1, mat('sh' + c, c, .5)); b.box(-3.33 + k * .62, D - .2, .52 + r * .4, .14, .12, .06, mat('sh' + c, c, .5))
    for x0 in (-3.2, 1.0):
        b.box(x0 + 1.1, 2.4, 1.5, 2.2, .03, .03, mat('rod', '#c9ced2', .2, .9))
        for k in range(14): c = R.choice(['#2b2b2b', '#ff7a1a', '#ffffff', '#4a9fd8']); b.box(x0 + .1 + k * .15, 2.4, .6, .03, .45, .85, mat('cl' + c, c, .8))
    b.box(0, 3.8, 0, 2.4, .5, .45, mat('bench', '#2b2b2b', .5))
    person(b, -1.5, 4.2, '#ff7a1a')

SHOPS = [s_toy, s_pizza, s_bingshi, s_glasses, s_cinema, s_beauty_mix, s_coffee, s_fashion, s_jewel, s_lifestyle, s_books, s_tea, s_digital, s_makeup, s_hotpot, s_sport]
only = [int(a) for a in sys.argv[sys.argv.index('--') + 2:]] if '--' in sys.argv and len(sys.argv) > sys.argv.index('--') + 2 else range(len(SHOPS))
for i in only:
    sc = reset(); MATS.clear(); b = B(); SHOPS[i](b)
    R2 = random.Random(100 + i)
    for k in range(2 + i % 2): person(b, R2.choice([-1, 1]) * R2.uniform(1.0, 3.0), R2.uniform(.9, 1.4), R2.choice(PAL + ['#2b2b2b', '#e8e2d6']), hat=R2.choice([None, None, '#f2c230', '#e86a5a', '#4a9fd8']))
    b.done(); camera()
    sc.render.filepath = os.path.join(OUT, 'shop_%02d.png' % i)
    bpy.ops.render.render(write_still=True)
    print('RENDERED', i, flush=True)
