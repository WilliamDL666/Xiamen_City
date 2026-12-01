# 室内地面/墙面的无缝贴图：Blender 节点程序化生成，正交俯拍一块 1×1 的板，出颜色图和高度图（高度图再转法线图：tools/v2/surfaces_post.py）
# 用法：blender -b -P tools/v2/blender_surfaces.py -- <输出目录> [名字...]
# 无缝：噪声都用 4D 环面坐标（u、v 各绕一圈），条板/格子的块数都是整数，所以四边能接上
import bpy, math, sys, os

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = argv[0] if argv else os.path.abspath('surf_out'); ONLY = set(argv[1:]); os.makedirs(OUT, exist_ok=True)
RES = 1024
TAU = 2 * math.pi

def hexc(h, a=1.0):
    return tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5)) + (a,)

class G:
    def __init__(s, nt): s.nt = nt; s.x = 0
    def node(s, t, **kw):
        n = s.nt.nodes.new(t); n.location = (s.x, 0); s.x += 200
        for k, v in kw.items():
            if k.startswith('_'): setattr(n, k[1:], v)
        for k, v in kw.items():
            if k.startswith('_'): continue
            sock = n.inputs[k] if not isinstance(k, int) else n.inputs[k]
            if hasattr(v, 'is_output') or hasattr(v, 'links'): s.nt.links.new(v, sock)
            else: sock.default_value = v
        return n
    def link(s, a, b): s.nt.links.new(a, b)
    def m(s, op, a, b=0.0, c=None):
        n = s.nt.nodes.new('ShaderNodeMath'); n.operation = op; n.location = (s.x, -300); s.x += 120
        for i, v in enumerate((a, b) if c is None else (a, b, c)):
            if hasattr(v, 'is_output'): s.nt.links.new(v, n.inputs[i])
            else: n.inputs[i].default_value = v
        return n.outputs[0]
    def sep(s, v):
        n = s.node('ShaderNodeSeparateXYZ'); s.link(v, n.inputs[0]); return n.outputs[0], n.outputs[1]
    def comb(s, x, y, z=0.0):
        n = s.nt.nodes.new('ShaderNodeCombineXYZ')
        for i, v in enumerate((x, y, z)):
            if hasattr(v, 'is_output'): s.nt.links.new(v, n.inputs[i])
            else: n.inputs[i].default_value = v
        return n.outputs[0]
    def torus(s, u, v, fu, fv, off=0.0):
        """u,v ∈[0,1) → 4D 环面坐标；fu、fv 是一圈里大约有几个起伏"""
        ru, rv = fu / TAU, fv / TAU
        au, av = s.m('MULTIPLY', u, TAU), s.m('MULTIPLY', v, TAU)
        vec = s.comb(s.m('ADD', s.m('MULTIPLY', s.m('COSINE', au), ru), off), s.m('MULTIPLY', s.m('SINE', au), ru), s.m('MULTIPLY', s.m('COSINE', av), rv))
        return vec, s.m('MULTIPLY', s.m('SINE', av), rv)
    def noise(s, u, v, fu, fv, detail=6, rough=.55, dist=0.0, off=0.0):
        vec, w = s.torus(u, v, fu, fv, off)
        n = s.node('ShaderNodeTexNoise', _noise_dimensions='4D', Scale=1.0, Detail=detail, Roughness=rough, Distortion=dist)
        s.link(vec, n.inputs['Vector']); s.link(w, n.inputs['W']); return n.outputs['Fac']
    def rand(s, a, b=0.0, seed=0.0):          # 按格子编号出一个 0~1 的随机数
        n = s.node('ShaderNodeTexWhiteNoise', _noise_dimensions='3D'); s.link(s.comb(a, b, seed), n.inputs['Vector']); return n.outputs['Value']
    def mix(s, f, a, b):
        n = s.node('ShaderNodeMix', _data_type='RGBA')
        for sock, v in ((n.inputs[0], f), (n.inputs[6], a), (n.inputs[7], b)):
            if hasattr(v, 'is_output'): s.link(v, sock)
            else: sock.default_value = v
        return n.outputs[2]
    def ramp(s, f, stops):
        n = s.node('ShaderNodeValToRGB'); cr = n.color_ramp
        while len(cr.elements) > len(stops): cr.elements.remove(cr.elements[-1])
        while len(cr.elements) < len(stops): cr.elements.new(0.5)
        for e, (p, c) in zip(cr.elements, stops): e.position = p; e.color = hexc(c) if isinstance(c, str) else c
        s.link(f, n.inputs[0]); return n.outputs[0]
    def hsv(s, col, h=0.5, sat=1.0, val=1.0):
        n = s.node('ShaderNodeHueSaturation')
        for k, v in (('Hue', h), ('Saturation', sat), ('Value', val)):
            if hasattr(v, 'is_output'): s.link(v, n.inputs[k])
            else: n.inputs[k].default_value = v
        s.link(col, n.inputs['Color']); return n.outputs['Color']
    def line(s, coord, n, width):              # 一格 n 段，格缝处 → 1
        f = s.m('FRACT', s.m('MULTIPLY', coord, n)); d = s.m('MINIMUM', f, s.m('SUBTRACT', 1.0, f))
        return s.m('LESS_THAN', d, width * n)

# ---------------- 各种面 ----------------
def marble(g, u, v):         # 白色大理石：2×2 块板（1.6 米一张图 → 0.8 米见方），灰褐色细纹 + 大片云纹
    big = g.noise(u, v, 2.5, 2.5, 4, .5); vein = g.noise(u, v, 4, 4, 9, .62, dist=.6, off=3.1)
    vl = g.m('ABSOLUTE', g.m('SUBTRACT', vein, .5)); vv = g.m('SUBTRACT', 1.0, g.m('MINIMUM', g.m('MULTIPLY', vl, 22.0), 1.0))
    base = g.mix(big, hexc('#f1ebe1'), hexc('#ddd3c4')); col = g.mix(g.m('MULTIPLY', vv, .75), base, hexc('#8f7f6a'))
    fine = g.noise(u, v, 40, 40, 2, .5, off=7); col = g.mix(g.m('MULTIPLY', g.m('SUBTRACT', fine, .5), .25), col, hexc('#ffffff'))
    gr = g.m('MAXIMUM', g.line(u, 2, .0012), g.line(v, 2, .0012)); col = g.mix(gr, col, hexc('#a89c8a'))
    return col, g.m('SUBTRACT', 1.0, g.m('MULTIPLY', gr, .8))

def onyx(g, u, v):           # 玛瑙背光墙：琥珀色、一圈圈弯曲的纹带
    n = g.noise(u, v, 2, 3, 10, .6, dist=1.4); bands = g.m('SINE', g.m('MULTIPLY', n, 40.0))
    col = g.ramp(g.m('MULTIPLY_ADD', bands, .5, .5), [(0, '#a8601e'), (.35, '#e0a04c'), (.7, '#f3d39a'), (1, '#fff1cf')])
    sp = g.noise(u, v, 18, 18, 3, .5, off=5); col = g.mix(g.m('MULTIPLY', g.m('GREATER_THAN', sp, .66), .5), col, hexc('#fff6e0'))
    return col, g.m('MULTIPLY', n, .3)

def planks(g, u, v, rows, cols, c0, c1, gap, caulk, grain=1.0, stagger=True, vert=False):
    """条板：rows 行，每行 cols 块，相邻行错缝；每块颜色略有不同，木纹沿板长方向"""
    if vert: u, v = v, u
    row = g.m('FLOOR', g.m('MULTIPLY', v, rows)); sh = g.m('MULTIPLY', g.rand(row, 0.0, 1.0), 1.0) if stagger else 0.0
    uu = g.m('FRACT', g.m('ADD', u, g.m('DIVIDE', sh, cols) if stagger else 0.0)); col_i = g.m('FLOOR', g.m('MULTIPLY', uu, cols))
    r = g.rand(col_i, row, 2.0)
    base = g.mix(r, hexc(c0), hexc(c1))
    gn = g.noise(u, v, 6 * grain, 6 * grain * rows * 5, 6, .6, dist=.3, off=g.m('MULTIPLY', r, 30.0))     # 沿板长方向拉长的木纹
    rings = g.m('SINE', g.m('MULTIPLY', g.noise(u, v, 2, 2 * rows, 3, .5, off=9), 50.0))
    col = g.mix(g.m('MULTIPLY', g.m('MULTIPLY_ADD', rings, .5, .5), .22), base, hexc('#2a170a'))
    col = g.mix(g.m('MULTIPLY', g.m('ABSOLUTE', g.m('SUBTRACT', gn, .5)), 1.2), col, hexc('#3a2010'))
    seam = g.m('MAXIMUM', g.line(v, rows, gap), g.line(uu, cols, gap * .6))
    col = g.mix(seam, col, hexc(caulk))
    return col, g.m('SUBTRACT', 1.0, seam)

def veneer(g, u, v):          # 胡桃木饰面：竖向直纹
    gn = g.noise(u, v, 60, 3, 7, .6, dist=.2); fig = g.noise(u, v, 4, 2, 4, .5, off=4)
    col = g.mix(fig, hexc('#5a3a24'), hexc('#7a5234')); col = g.mix(g.m('MULTIPLY', gn, .55), col, hexc('#2e1a0c'))
    return col, g.m('MULTIPLY', gn, .2)

def mosaic(g, u, v, n=8):    # 泳池马赛克：8×8 小块，青蓝色有深浅，白色勾缝
    a, b = g.m('FLOOR', g.m('MULTIPLY', u, n)), g.m('FLOOR', g.m('MULTIPLY', v, n)); r = g.rand(a, b, 3.0); r2 = g.rand(a, b, 4.0)
    col = g.hsv(g.mix(r, hexc('#3aa6c4'), hexc('#7fd3e2')), h=g.m('MULTIPLY_ADD', r2, .04, .48), sat=1.0, val=1.0)
    sh = g.noise(u, v, 30, 30, 2, .5); col = g.mix(g.m('MULTIPLY', sh, .25), col, hexc('#ffffff'))
    gr = g.m('MAXIMUM', g.line(u, n, .006), g.line(v, n, .006)); col = g.mix(gr, col, hexc('#eef6f6'))
    return col, g.m('SUBTRACT', 1.0, gr)

def carpet_hotel(g, u, v):   # 酒店大堂地毯：深咖底、金色同心圆 + 四角花，地毯绒毛
    du, dv = g.m('SUBTRACT', u, .5), g.m('SUBTRACT', v, .5); r = g.m('SQRT', g.m('ADD', g.m('MULTIPLY', du, du), g.m('MULTIPLY', dv, dv)))
    ring = g.m('LESS_THAN', g.m('ABSOLUTE', g.m('SUBTRACT', g.m('FRACT', g.m('MULTIPLY', r, 9.0)), .5)), .07)
    ring = g.m('MULTIPLY', ring, g.m('LESS_THAN', r, .46))
    cu, cv_ = g.m('ABSOLUTE', du), g.m('ABSOLUTE', dv); corner = g.m('LESS_THAN', g.m('ADD', g.m('ABSOLUTE', g.m('SUBTRACT', cu, .5)), g.m('ABSOLUTE', g.m('SUBTRACT', cv_, .5))), .09)
    fib = g.noise(u, v, 300, 300, 2, .6); blot = g.noise(u, v, 4, 4, 3, .5, off=2)
    col = g.mix(blot, hexc('#3e2e28'), hexc('#54413a')); col = g.mix(g.m('MAXIMUM', ring, corner), col, hexc('#c9a66a'))
    col = g.mix(g.m('MULTIPLY', fib, .35), col, hexc('#1a110c'))
    return col, g.m('MULTIPLY', fib, .5)

def carpet_esport(g, u, v):  # 电竞房：深灰底、紫色方框、青色斜线、细绒
    fib = g.noise(u, v, 260, 260, 2, .6); e = g.m('MAXIMUM', g.line(u, 1, .006), g.line(v, 1, .006))
    dg = g.m('LESS_THAN', g.m('ABSOLUTE', g.m('SUBTRACT', u, v)), .004)
    col = g.mix(g.m('MULTIPLY', fib, .4), hexc('#1d1e26'), hexc('#0e0e14')); col = g.mix(e, col, hexc('#7a4ae8')); col = g.mix(g.m('MULTIPLY', dg, .6), col, hexc('#3ad6f0'))
    return col, g.m('MULTIPLY', fib, .5)

def carpet_ktv(g, u, v):     # KTV：深紫底、彩色小星点
    fib = g.noise(u, v, 260, 260, 2, .6); vo = g.node('ShaderNodeTexVoronoi', _voronoi_dimensions='4D', Scale=1.0, Randomness=1.0)
    vec, w = g.torus(u, v, 9, 9); g.link(vec, vo.inputs['Vector']); g.link(w, vo.inputs['W'])
    dot = g.m('LESS_THAN', vo.outputs['Distance'], .1); hue = vo.outputs['Color']
    col = g.mix(g.m('MULTIPLY', fib, .35), hexc('#2e1a3c'), hexc('#160a20')); col = g.mix(g.m('MULTIPLY', dot, .8), col, g.hsv(hue, sat=1.4, val=1.6))
    return col, g.m('MULTIPLY', fib, .5)

def stone_floor(g, u, v):    # 邮轮中心候船厅：浅灰石材地砖（一张图一块），细碎斑点
    big = g.noise(u, v, 3, 3, 4, .5); sp = g.noise(u, v, 70, 70, 2, .5, off=3); sp2 = g.noise(u, v, 120, 120, 1, .5, off=8)
    col = g.mix(big, hexc('#cbc7bf'), hexc('#b9b4aa')); col = g.mix(g.m('MULTIPLY', g.m('GREATER_THAN', sp, .64), .6), col, hexc('#6f6a62')); col = g.mix(g.m('MULTIPLY', g.m('GREATER_THAN', sp2, .7), .5), col, hexc('#f4f2ee'))
    gr = g.m('MAXIMUM', g.line(u, 1, .002), g.line(v, 1, .002)); col = g.mix(gr, col, hexc('#8a8478'))
    return col, g.m('SUBTRACT', 1.0, gr)

def rubber(g, u, v):         # 健身房橡胶地垫：深灰 + 彩色颗粒，1 张图 1 块
    vo = g.node('ShaderNodeTexVoronoi', _voronoi_dimensions='4D', Scale=1.0); vec, w = g.torus(u, v, 60, 60); g.link(vec, vo.inputs['Vector']); g.link(w, vo.inputs['W'])
    f = vo.outputs['Color']; sel = g.m('GREATER_THAN', g.sep(f)[0], .8); sel2 = g.m('GREATER_THAN', g.sep(f)[1], .86)
    col = g.mix(g.m('MULTIPLY', g.noise(u, v, 200, 200, 2), .3), hexc('#2a2b2e'), hexc('#1a1b1d')); col = g.mix(sel, col, hexc('#55575d')); col = g.mix(sel2, col, hexc('#3a6a9a'))
    gr = g.m('MAXIMUM', g.line(u, 1, .004), g.line(v, 1, .004)); col = g.mix(gr, col, hexc('#111113'))
    return col, g.m('SUBTRACT', 1.0, gr)

SURF = {
    'marble': marble, 'onyx': onyx, 'veneer': veneer, 'mosaic': mosaic, 'carpet_hotel': carpet_hotel, 'carpet_esport': carpet_esport, 'carpet_ktv': carpet_ktv,
    'stone_floor': stone_floor, 'rubber': rubber,
    'oak_planks': lambda g, u, v: planks(g, u, v, 8, 2, '#8a5e3a', '#a87a4e', .0025, '#2a1a10'),                 # 双子塔客房木地板
    'cedar': lambda g, u, v: planks(g, u, v, 8, 1, '#c08a5a', '#d6a272', .0025, '#6a3c20', stagger=False),       # 桑拿房红雪松
    'teak': lambda g, u, v: planks(g, u, v, 16, 2, '#9a6a3e', '#b88456', .0035, '#1c140c'),                     # 邮轮甲板柚木（黑色捻缝）
}

def bake(name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    try: sc.render.engine = 'BLENDER_EEVEE'
    except Exception: sc.render.engine = 'BLENDER_EEVEE_NEXT'
    sc.render.resolution_x = sc.render.resolution_y = RES; sc.render.film_transparent = False
    sc.view_settings.view_transform = 'Standard'; sc.render.filter_size = 0.5
    try: sc.eevee.taa_render_samples = 16
    except Exception: pass
    w = bpy.data.worlds.new('w'); sc.world = w
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=(0, 0, 0)); pl = bpy.context.active_object
    cd = bpy.data.cameras.new('c'); cd.type = 'ORTHO'; cd.ortho_scale = 1.0
    cam = bpy.data.objects.new('c', cd); cam.location = (0, 0, 2); sc.collection.objects.link(cam); sc.camera = cam
    outs = {}
    for kind in ('diff', 'hgt'):
        m = bpy.data.materials.new(name + kind); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
        g = G(nt); tc = g.node('ShaderNodeTexCoord'); u, v = g.sep(tc.outputs['UV'])
        col, h = SURF[name](g, u, v)
        em = g.node('ShaderNodeEmission', Strength=1.0); out = g.node('ShaderNodeOutputMaterial')
        if kind == 'diff': g.link(col, em.inputs['Color'])
        else:
            hv = g.comb(h, h, h); g.link(hv, em.inputs['Color'])
        g.link(em.outputs[0], out.inputs['Surface'])
        pl.data.materials.clear(); pl.data.materials.append(m)
        if kind == 'hgt': sc.view_settings.view_transform = 'Raw' if 'Raw' in [x.identifier for x in sc.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Standard'
        sc.render.filepath = os.path.join(OUT, f'{name}_{kind}.png'); bpy.ops.render.render(write_still=True)
    print('BAKED', name, flush=True)

for nm in SURF:
    if ONLY and nm not in ONLY: continue
    bake(nm)
