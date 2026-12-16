# 生图建模 12-17：交易行图标里要新画的五张，Cycles 渲染，256×256 透明 webp（先渲 512 再由 PIL 缩小）
#   haixian 海鲜干货、cart 小推车、crate 货箱、app_trade「行情」App、app_news「早报」App
# 用法（项目根目录）：blender -b -P tools/v2/bld/trade/trade_icons.py -- haixian cart …（不给就五张全做）
#   渲染结果先放 tools/v2/bld/trade/_out/<id>.png，再跑 python tools/v2/bld/trade/pack_icons.py 缩成 webp
# 坐标：正面朝 −Y，右边 +X，单位随意（取景按包围盒收紧）
import bpy, bmesh, math, os, sys, random
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '_out'); os.makedirs(OUT, exist_ok=True)
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
PI, TAU = math.pi, math.tau; V = Vector; MATS = {}


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [1]


def M(name, col, rough=.55, col2=None, kind=None, scale=6, metal=0, bump=0):
    """哑光材质；kind='wood' 加木纹、'noise' 加深浅斑"""
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = lin(col); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if kind:
        tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); tx = nt.nodes.new('ShaderNodeTexNoise'); rp = nt.nodes.new('ShaderNodeValToRGB')
        mp.inputs['Scale'].default_value = (1, 14, 14) if kind == 'wood' else (1, 1, 1); tx.inputs['Scale'].default_value = scale; tx.inputs['Detail'].default_value = 3
        rp.color_ramp.elements[0].color = lin(col2 or col); rp.color_ramp.elements[1].color = lin(col); rp.color_ramp.elements[0].position = .35; rp.color_ramp.elements[1].position = .62
        nt.links.new(tc.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], tx.inputs[0]); nt.links.new(tx.outputs[0], rp.inputs[0]); nt.links.new(rp.outputs[0], b.inputs['Base Color'])
        if bump: bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; nt.links.new(tx.outputs[0], bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
    MATS[name] = m; return m


PAR = None      # 当前父物体：整组一起摆


def obj(bm, m, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0, seg=3, smooth=True):
    me = bpy.data.meshes.new('m'); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); me.materials.append(m); o = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(o)
    o.location = loc; o.rotation_euler = rot; o.parent = PAR
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.harden_normals = True
    return o


def group(loc=(0, 0, 0), rot=(0, 0, 0), s=1, parent=None):
    global PAR
    e = bpy.data.objects.new('g', None); bpy.context.scene.collection.objects.link(e); e.location = loc; e.rotation_euler = rot; e.scale = (s, s, s); e.parent = parent; PAR = e; return e


def box(sx, sy, sz, m, loc, rot=(0, 0, 0), r=.02):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Diagonal((sx, sy, sz, 1))); return obj(bm, m, loc, rot, min(r, min(sx, sy, sz) * .45))


def cyl(r, h, m, loc, rot=(0, 0, 0), r2=None, bevel=.01, n=48):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=h); return obj(bm, m, loc, rot, bevel)


def ball(r, m, loc, s=(1, 1, 1), rot=(0, 0, 0), n=32):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=n // 2, radius=r, matrix=Matrix.Diagonal((*s, 1))); return obj(bm, m, loc, rot)


def tube(pts, r, m, loc=(0, 0, 0), rot=(0, 0, 0), closed=False, n=12):
    """沿折线的圆管；r 可以是每点一个半径"""
    bm = bmesh.new(); pts = [V(p) for p in pts]; N = len(pts); rs = r if isinstance(r, (list, tuple)) else [r] * N; R = []; prev = None
    for i, p in enumerate(pts):
        t = ((pts[(i + 1) % N] - pts[i - 1]) if closed else (pts[min(i + 1, N - 1)] - pts[max(i - 1, 0)])).normalized()
        u = prev if prev else (V((0, 0, 1)) if abs(t.z) < .9 else V((1, 0, 0))).cross(t); u = (u - t * u.dot(t)).normalized(); prev = u; w = t.cross(u)
        R.append([bm.verts.new(p + (u * math.cos(TAU * k / n) + w * math.sin(TAU * k / n)) * rs[i]) for k in range(n)])
    for a, b in zip(R, R[1:] + (R[:1] if closed else [])):
        for k in range(n): bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
    if not closed: bm.faces.new(R[0]); bm.faces.new(R[-1])
    return obj(bm, m, loc, rot)


def smooth(P, k=8, closed=False):
    """过点的圆滑曲线（Catmull-Rom）"""
    P = [V(p) for p in P]; n = len(P); out = []
    for i in range(n if closed else n - 1):
        a, b, c, d = (P[(i + j) % n] if closed else P[min(max(i + j, 0), n - 1)] for j in (-1, 0, 1, 2))
        for q in range(k): t = q / k; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out if closed else out + [P[-1]]


def ring(R, r, m, loc=(0, 0, 0), rot=(0, 0, 0), n=64): return tube([(math.cos(TAU * k / n) * R, math.sin(TAU * k / n) * R, 0) for k in range(n)], r, m, loc, rot, True)


def slab(pts, th, m, loc=(0, 0, 0), rot=(0, 0, 0), r=.02, seg=4):
    """XZ 平面上的多边形往 Y 挤出厚度 th"""
    bm = bmesh.new(); a = [bm.verts.new((x, -th / 2, z)) for x, z in pts]; b = [bm.verts.new((x, th / 2, z)) for x, z in pts]; n = len(a); bm.faces.new(a); bm.faces.new(b[::-1])
    for i in range(n): bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]))
    return obj(bm, m, loc, rot, r, seg)


def rrect(w, h, r, n=14):
    P = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, PI / 2), (-w / 2 + r, -h / 2 + r, PI), (w / 2 - r, -h / 2 + r, PI * 1.5)):
        P += [(cx + math.cos(a0 + PI / 2 * k / n) * r, cy + math.sin(a0 + PI / 2 * k / n) * r) for k in range(n + 1)]
    return P


W1 = lambda: M('wood', '#d79a5c', .6, '#b97a42', 'wood', 3, bump=.08)
W2 = lambda: M('wood2', '#b37440', .6, '#935a2e', 'wood', 3, bump=.08)
W3 = lambda: M('wood3', '#e8b77c', .6, '#d09a5e', 'wood', 3, bump=.08)


# ------------------------------------------------------------------ 海鲜干货：竹匾里一堆虾干、干贝，后面靠着两片鱿鱼干
def shrimp(loc, rz, tilt, s=1.0, c=0):
    m = M(f'shrimp{c}', ('#e8702c', '#dd5f22')[c], .45, ('#f08d48', '#e87c38')[c], 'noise', 9); m2 = M('shrimp_tail', '#c8471c', .5)
    g = group(loc, (tilt, 0, rz), s); n = 8
    for k in range(n):                                   # 一节一节的身子，弯成钩
        a = .3 + k * .5; r = .062 * (1 - k * .075); ball(r, m, (math.cos(a) * .105, math.sin(a) * .105, 0), (.82, 1, .95), (0, 0, a), 20)
    a = .3; ball(.07, m, (math.cos(a - .42) * .115, math.sin(a - .42) * .115, 0), (.85, 1.25, .95), (0, 0, a - .42), 20)      # 头
    ex, ey = math.cos(a - .72) * .14, math.sin(a - .72) * .14
    for sd in (1, -1):
        ball(.013, M('ink', '#2c2522', .3), (ex, ey, sd * .045))
        tip = V((ex + .12, ey - .13, sd * .08)) * s; ct, st = math.cos(tilt), math.sin(tilt); ty, tz = tip.y * ct - tip.z * st, tip.y * st + tip.z * ct; wx, wy = loc[0] + tip.x * math.cos(rz) - ty * math.sin(rz), loc[1] + tip.x * math.sin(rz) + ty * math.cos(rz)
        if not (math.hypot(wx, wy) > .5 and loc[2] + tz < .36): tube([(ex, ey, sd * .02), (ex + .03, ey - .09, sd * .05), (ex + .12, ey - .13, sd * .08)], [.006, .005, .002], m2)      # 会穿出篮子的须不画
        a2 = .3 + n * .5; ball(.04, m2, (math.cos(a2) * .1, math.sin(a2) * .1, sd * .028), (.5, 1.25, .28), (0, 0, a2 + sd * .1), 14)
    for k in range(4): a = 1.0 + k * .45; tube([(math.cos(a) * .06, math.sin(a) * .06, 0), (math.cos(a + .2) * .022, math.sin(a + .2) * .022, .01)], [.008, .004], m2)
    return g


def squid(loc, rot, s=1.0):
    """鱿鱼干：压扁的筒身，尾巴两片圆鳍，身上几道晒干的纵纹，头和须朝上"""
    m, dk = M('squid', '#dd9f5c', .5, '#b9713a', 'noise', 4, bump=.2), M('squid2', '#a9632f', .55); g = group(loc, rot, s)
    half = [(.0, -.5), (.1, -.46), (.24, -.36), (.27, -.24), (.18, -.14), (.145, -.04), (.16, .1), (.17, .24), (.13, .34), (.06, .37)]
    P = smooth([(x, 0, z) for x, z in half] + [(-x, 0, z) for x, z in half[:0:-1]], 6, True); slab([(p.x, p.z) for p in P], .05, m, r=.022)
    for x in (-.08, 0, .08): tube(smooth([(x * .6, -.027, -.34), (x * 1.1, -.029, -.05), (x, -.027, .26)]), [.004] + [.009] * 15 + [.004], dk, n=8)
    ball(.085, m, (0, -.005, .41), (1, .5, .85));
    for sd in (1, -1): ball(.018, M('ink', '#2c2522', .3), (sd * .05, -.04, .42))
    for k in range(7): x = (k - 3) * .026; w = .03 * (-1) ** k; tube(smooth([(x, 0, .45), (x * 1.9 + w * .4, -.01, .55), (x * 3 - w, -.02, .65), (x * 3.6 + w, -.04, .73 - .02 * abs(k - 3))]), [.019 - .013 * i / 24 for i in range(25)], m)


def haixian():
    rnd = random.Random(4); bam, bam2 = M('bamboo', '#e3b46c', .6, '#cf9a4f', 'noise', 8), M('bamboo2', '#c98f45', .6)
    g = group(); cyl(.5, .03, bam, (0, 0, .03), r2=.52)
    for k in range(5):                                   # 编的筐壁：上下错开的波浪竹条
        z = .06 + k * .042; R = .53 + k * .018; N = 168
        tube([(math.cos(TAU * i / N) * (R + .013 * math.sin(i * PI / 4 + k * PI)), math.sin(TAU * i / N) * (R + .013 * math.sin(i * PI / 4 + k * PI)), z) for i in range(N)], .021, bam, closed=True, n=8)
    for i in range(42): a = TAU * (i + .5) / 42; tube([(math.cos(a) * .525, math.sin(a) * .525, .03), (math.cos(a) * .61, math.sin(a) * .61, .27)], .013, bam2, n=8)
    ring(.618, .034, bam2, (0, 0, .28)); ball(.5, M('cloth', '#f3e3c0', .8), (0, 0, .13), (1.02, 1.02, .22))
    squid((-.2, .2, .5), (-.5, -.3, .1), .95); squid((.2, .23, .48), (-.55, .34, -.1), .9)
    amb, amb2 = M('scallop', '#dd9a38', .5, '#c67e26', 'noise', 10, bump=.2), M('scallop2', '#e8b058', .5, '#d08f38', 'noise', 10, bump=.2)
    for i in range(17):                                  # 干贝：一粒粒短圆柱，侧面有丝
        ly = i // 8; a = i * 2.4; r = .052 * math.sqrt(i % 8 + .4) * (1.15 if ly == 0 else .85); x, y, z = .27 + math.cos(a) * r, -.17 + math.sin(a) * r * 1.2, .27 + ly * .075
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=36, radius1=.066, radius2=.06, depth=.078)
        for v in bm.verts: k_ = 1 + .05 * math.cos(math.atan2(v.co.y, v.co.x) * 12); v.co.x *= k_; v.co.y *= k_
        global PAR; PAR = g; obj(bm, (amb, amb2)[i % 2], (x, y, z), (rnd.uniform(-.5, .5), rnd.uniform(-.5, .5), a), .012)
    for i in range(12):                                  # 虾干堆
        ly = 0 if i < 7 else 1 if i < 11 else 2; a = i * 2.4; r = (.095, .07, .03)[ly] * math.sqrt(i % 8 + .5); shrimp((-.2 + math.cos(a) * r, -.16 + math.sin(a) * r, .28 + ly * .075), rnd.uniform(0, TAU), rnd.uniform(-.35, .35), 1.16, i % 2)
    return dict(elev=38, az=-90)


# ------------------------------------------------------------------ 货箱：木板大箱，斜撑、铁角、绳提手，箱盖开一条缝露出稻草
def woodbox(w, d, h, loc=(0, 0, 0), brace=True, rows=3):
    w1, w2 = W1(), W2(); x, y, z = loc; t = .05; sh = h / rows
    box(w - .06, d - .06, h - .04, M('dark', '#6b4022', .8), (x, y, z + h / 2 - .02))
    for k in range(rows):
        for sd in (1, -1):
            box(w, t, sh - .02, w1, (x, y + sd * (d / 2 - t / 2), z + sh * (k + .5)), r=.014)
            box(d - .04, t, sh - .02, w1, (x + sd * (w / 2 - t / 2), y, z + sh * (k + .5)), (0, 0, PI / 2), r=.014)
    for sx in (1, -1):
        for sy in (1, -1):
            box(h, .12, .045, w2, (x + sx * (w / 2 - .06), y + sy * (d / 2 + .015), z + h / 2), (PI / 2, PI / 2, 0), r=.012); box(h, .12, .045, w2, (x + sx * (w / 2 + .015), y + sy * (d / 2 - .04), z + h / 2), (0, PI / 2, 0), r=.012)
    for zz in (.06, h - .06): box(w - .2, .045, .12, w2, (x, y - d / 2 - .015, z + zz), r=.012); box(d - .16, .045, .12, w2, (x + w / 2 + .015, y, z + zz), (0, 0, PI / 2), r=.012)
    if brace:
        L = math.hypot(w - .24, h - .24); box(L, .04, .12, w2, (x, y - d / 2 - .012, z + h / 2), (0, -math.atan2(h - .24, w - .24), 0), r=.012)
        L = math.hypot(d - .2, h - .24); box(L, .04, .12, w2, (x + w / 2 + .012, y, z + h / 2), (0, -math.atan2(h - .24, d - .2), PI / 2), r=.012)


def crate():
    g = group(); w, d, h = 1.1, .9, .78; woodbox(w, d, h); rnd = random.Random(2); st = M('straw', '#f0cf7c', .8)
    iron = M('iron', '#5b6068', .4, metal=.5); gold = M('nail', '#e8c070', .35, metal=.6)
    for sx in (1, -1):
        for zz in (.06, h - .06): ball(.022, gold, (sx * (w / 2 - .06), -d / 2 - .04, zz), (1, .5, 1)); ball(.022, gold, (w / 2 + .04, sx * (d / 2 - .05), zz), (.5, 1, 1))
    for i in range(90):                                  # 缝里露出来的稻草
        a = rnd.uniform(-.48, .48); y = -d / 2 + rnd.uniform(0, .1); tube([(a, y + .12, h - .03), (a + rnd.uniform(-.05, .05), y, h + .05 + rnd.uniform(0, .04)), (a + rnd.uniform(-.1, .1), y - rnd.uniform(.03, .12), h + rnd.uniform(-.05, .05))], [.009, .008, .004], st, n=6)
    lid = group((0, d / 2, h + .03), (.2, 0, 0), parent=g)                 # 箱盖：后沿贴住、前沿翘起
    for k in range(4): box(w + .06, (d + .06) / 4 - .012, .05, W3(), (0, -(d + .06) / 4 * (k + .5) + .03, .03), r=.014)
    for sx in (1, -1): box(d, .1, .045, W2(), (sx * .38, -d / 2, .075), (0, 0, PI / 2), r=.012)
    global PAR; PAR = g
    tube(smooth([(w / 2 + .02, -.17, .52), (w / 2 + .1, -.14, .42), (w / 2 + .13, 0, .36), (w / 2 + .1, .14, .42), (w / 2 + .02, .17, .52)]), .028, M('rope', '#e6c788', .8, '#c39d5c', 'noise', 30))
    return dict(elev=26, az=-58)


# ------------------------------------------------------------------ 小推车：两只红圈大轮的木板车，上面一箱橙子、两只纸箱、一只麻袋
def cart():
    g = group(); w1, w2, w3 = W1(), W2(), W3(); red = M('red', '#d9513f', .45); tire = M('tire', '#3a3d43', .7); gold = M('gold', '#e8b94e', .35, metal=.3); global PAR
    L, D, z = 1.5, .95, .5                               # 车身沿 X，把手在 +X 那头
    for k in range(5): box(L, D / 5 - .012, .05, w3 if k % 2 else w1, (0, -D / 2 + D / 5 * (k + .5), z), r=.012)
    for sd in (1, -1):
        for zz in (.11, .25): box(L + .04, .045, .11, w1, (0, sd * (D / 2 + .01), z + zz), r=.014)
        for x in (-.6, 0, .6): box(.07, .04, .36, w2, (x, sd * (D / 2 + .05), z + .14), r=.012)
        tube([(-L / 2 + .1, sd * .3, z - .05), (.75, sd * .3, z - .03), (1.02, sd * .3, z + .16), (1.2, sd * .3, z + .42)], .035, w2); tube([(.62, sd * .3, z - .04), (.7, sd * .3, .02)], .032, w2)
    for x in (-L / 2, L / 2):
        for zz in (.11, .25): box(D, .045, .11, w1, (x, 0, z + zz), (0, 0, PI / 2), r=.014)
    tube([(1.2, -.42, z + .42), (1.2, .42, z + .42)], .03, tire)
    for sd in (1, -1): cyl(.046, .22, red, (1.2, sd * .33, z + .42), (PI / 2, 0, 0), bevel=.015)
    cyl(.03, D + .3, tire, (-.12, 0, .36), (PI / 2, 0, 0))
    for sd in (1, -1):
        y = sd * (D / 2 + .17); r = (PI / 2, 0, 0); ring(.32, .045, tire, (-.12, y, .365), r); ring(.272, .026, red, (-.12, y, .365), r); cyl(.07, .1, gold, (-.12, y, .365), r, bevel=.02)
        for k in range(8): a = TAU * k / 8; tube([(-.12, y, .365), (-.12 + math.cos(a) * .265, y, .365 + math.sin(a) * .265)], .02, w3)
    # 货：橙子木箱、大小两只纸箱、麻袋
    woodbox(.62, .62, .34, (-.38, -.06, z + .03), brace=False, rows=2); org, lf = M('orange', '#f7922b', .5, '#f2801c', 'noise', 40, bump=.1), M('leaf', '#5fa348', .5); rnd = random.Random(1)
    for i in range(15):
        ly = 0 if i < 10 else 1; a = i * 2.4; rr = (.08 if ly == 0 else .07) * math.sqrt((i if ly == 0 else i - 10) + .4); x, y, zz = -.38 + math.cos(a) * rr, -.06 + math.sin(a) * rr, z + .42 + ly * .11; ball(.092, org, (x, y, zz), (1, 1, .94)); ball(.012, lf, (x + .01, y - .03, zz + .083))
    for x, y, r in ((-.45, -.2, .4), (-.25, -.1, 2.2)): ball(.07, lf, (x, y, z + .64), (1.2, .5, .12), (.3, .2, r))
    card, tape = M('card', '#d2a26a', .7, '#c8955b', 'noise', 4), M('tape', '#f1e0bb', .4)
    for s, loc, rz in (((.56, .7, .4), (.34, .02, z + .23), 0), ((.42, .46, .3), (.36, .05, z + .585), .16)):
        box(*s, card, loc, (0, 0, rz), r=.016); box(.09, s[1] + .006, s[2] + .006, tape, loc, (0, 0, rz), r=.01)
    box(.16, .008, .1, M('label', '#fffaf0', .6), (.5, -.335, z + .2), r=.004)
    return dict(elev=24, az=-66)


# ------------------------------------------------------------------ App 图标：圆角方块底 + 立体小图案（和手机里现有的一套一样，正面看）
def tile(c1, c2):
    m = bpy.data.materials.new('tile'); m.use_nodes = True; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = .5
    tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange'); rp = nt.nodes.new('ShaderNodeValToRGB'); mr.inputs[1].default_value = -1; mr.inputs[2].default_value = 1
    rp.color_ramp.elements[0].color = lin(c2); rp.color_ramp.elements[1].color = lin(c1); nt.links.new(tc.outputs['Object'], sp.inputs[0]); nt.links.new(sp.outputs[2], mr.inputs[0]); nt.links.new(mr.outputs[0], rp.inputs[0]); nt.links.new(rp.outputs[0], b.inputs['Base Color'])
    slab(rrect(2, 2, .5), .24, m, (0, .12, 0), r=.07, seg=6)


def app_trade():                                         # 行情：奶油色小黑板架 + 三根往上的彩柱 + 一支往上的箭头 + 金币
    group(); tile('#3fa9dd', '#2178bd')
    cream, navy = M('cream', '#fff3dc', .5), M('navy', '#2d5a78', .6)
    slab(rrect(1.46, 1.2, .16), .13, W1(), (0, -.09, .1), r=.035); slab(rrect(1.26, 1.0, .09), .05, cream, (0, -.155, .1), r=.015)
    for sd in (1, -1): box(.1, .09, .34, W2(), (sd * .42, -.06, -.62), (0, sd * -.16, 0), r=.03)
    for k, (h, c) in enumerate(((.24, '#59b96b'), (.4, '#f5b73d'), (.56, '#ee6a4d'))): slab(rrect(.22, h, .05), .13, M('bar%d' % k, c, .45), (-.4 + k * .33, -.24, -.33 + h / 2), r=.03)
    red = M('arrow', '#e5483a', .4); P = [(-.5, -.3, .02), (-.22, -.3, .2), (.04, -.3, .17), (.42, -.3, .46)]; tube(P, .042, red, n=16); ball(.042, red, P[0])
    slab([(.56, .58), (.3, .535), (.5, .33)], .1, red, (0, -.3, 0), r=.03)
    gold, gold2 = M('coin', '#f8c53e', .3, metal=.25), M('coin2', '#e39a22', .35, metal=.25)
    for x, z, y in ((.6, -.56, -.38), (.36, -.66, -.5)):
        cyl(.23, .09, gold, (x, y, z), (PI / 2, 0, 0), bevel=.025, n=64); ring(.165, .016, gold2, (x, y - .05, z), (PI / 2, 0, 0)); slab([(0, .085), (.085, 0), (0, -.085), (-.085, 0)], .03, gold2, (x, y - .05, z), r=.008)
    return dict(app=True)


def app_news():                                          # 早报：一份对折的报纸（照片 + 灰条，不写字），后面升起的太阳
    g = group(); tile('#ffcb57', '#f59a35'); global PAR
    sun, ray = M('sun', '#ff7a45', .45), M('ray', '#fff0c2', .5); sz = .28; cyl(.4, .1, sun, (0, -.06, sz), (PI / 2, 0, 0), bevel=.04, n=64)
    for k in range(9):
        a = PI * k / 8; r1 = .62 if k % 2 == 0 else .57; A, B = ((math.cos(a) * r, -.05, sz + math.sin(a) * r) for r in (.5, r1)); tube([A, B], .034, ray, n=14); ball(.034, ray, A); ball(.034, ray, B)
    paper, shade, ink, inkl = M('paper', '#fffdf5', .6), M('paper2', '#e9e2d2', .65), M('ink2', '#4c5a68', .6), M('inkl', '#b9c0c4', .6)
    n = group((0, -.16, -.3), (.0, -.09, 0), parent=g)
    slab(rrect(1.42, .98, .06), .06, shade, (.07, .04, -.05), (0, .05, 0), r=.02); slab(rrect(1.42, .98, .06), .07, paper, (0, 0, 0), r=.022)
    y = -.042; box(.98, .02, .11, ink, (-.12, y, .36), r=.006); cyl(.065, .02, sun, (.56, y, .36), (PI / 2, 0, 0), bevel=.005); box(1.26, .012, .014, ink, (0, y, .265), r=.003)
    slab(rrect(.66, .52, .035), .025, M('sky', '#7cc7ea', .5), (-.3, y, -.06), r=.006); slab([(-.33, 0), (-.33, .1), (-.2, .2), (-.06, .09), (.1, .24), (.25, .12), (.33, .16), (.33, 0)], .022, M('hill', '#67b36a', .5), (-.3, y - .012, -.32), r=.006)
    box(.66, .022, .1, M('sea', '#3f86c0', .5), (-.3, y - .022, -.28), r=.006); cyl(.05, .02, ray, (-.12, y - .012, .11), (PI / 2, 0, 0), bevel=.005)
    for k in range(6): w = (.54, .54, .4, .54, .54, .3)[k]; box(w, .014, .045, inkl, (.11 + w / 2, y, .17 - k * .098), r=.005)
    box(1.2, .014, .035, inkl, (0, y, -.4), r=.005)
    return dict(app=True)


# ------------------------------------------------------------------ 棚拍：大柔光 + 暖补光；小图标和现有生活图标一样不带地面影子，App 图标正面正交
def render(key, o):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.samples = 96; cy.use_denoising = True; cy.max_bounces = 5; cy.device = 'CPU'
    sc.render.threads_mode = 'FIXED'; sc.render.threads = 8
    sc.render.resolution_x = sc.render.resolution_y = 512; sc.render.film_transparent = True; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = 0
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (1, .95, .89, 1); bg.inputs[1].default_value = .56
    bpy.context.view_layer.update(); pts = [ob.matrix_world @ V(c) for ob in sc.objects if ob.type == 'MESH' for c in ob.bound_box]
    mn, mx = (V([f(p[i] for p in pts) for i in range(3)]) for f in (min, max)); ctr, size = (mn + mx) / 2, (mx - mn).length
    app = o.get('app'); e, a = math.radians(o.get('elev', 0)), math.radians(o.get('az', -90)); dv = V((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))); right = V((-math.sin(a), math.cos(a), 0)); up = dv.cross(right)
    def area(d, en, sz, col):
        l = bpy.data.lights.new('l', 'AREA'); l.energy = en * size * size; l.size = sz * size; l.color = col; lo = bpy.data.objects.new('l', l); sc.collection.objects.link(lo); lo.location = ctr + d.normalized() * size * 1.7; lo.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    area(dv * .6 - right * .9 + V((0, 0, 1.3)), 25, .9, (1, .96, .9)); area(dv * .9 + right * 1.2 + V((0, 0, .3)), 7, 1.2, (1, .9, .8)); area(-dv * .5 + right * .5 + V((0, 0, 1.2)), 12, .7, (.92, .96, 1))
    cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam); sc.camera = cam
    if app: cd.type = 'ORTHO'; cd.ortho_scale = 2.06; cam.location = (0, -6, 0); cam.rotation_euler = (PI / 2, 0, 0)
    else:
        from bpy_extras.object_utils import world_to_camera_view
        real = [ob.matrix_world @ v.co for ob in sc.objects if ob.type == 'MESH' for v in ob.data.vertices]
        cd.lens = 85; d = size * 2.6; tgt = ctr.copy()
        for _ in range(8):
            cam.location = tgt + dv * d; cam.rotation_euler = dv.to_track_quat('Z', 'Y').to_euler(); bpy.context.view_layer.update(); q = [world_to_camera_view(sc, cam, p) for p in real]
            x0, x1, y0, y1 = min(p.x for p in q), max(p.x for p in q), min(p.y for p in q), max(p.y for p in q); span = d * 36 / 85
            tgt += right * ((x0 + x1) / 2 - .5) * span + up * ((y0 + y1) / 2 - .5) * span; d *= max(x1 - x0, y1 - y0) / .9
    sc.render.filepath = os.path.join(OUT, key + '.png'); bpy.ops.render.render(write_still=True); print('ICON', key, flush=True)


ALL = dict(haixian=haixian, cart=cart, crate=crate, app_trade=app_trade, app_news=app_news)
for k in [a for a in ARGS if a in ALL] or list(ALL):
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); PAR = None; render(k, ALL[k]())
