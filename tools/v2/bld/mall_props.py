# 商场物件精修（总策划 12-24，用户要求用 Blender MCP 做）
# 一件一个网格，颜色写在顶点色里（游戏里一份材质画完），倒角圆润、哑光糖果色，照 SM / 万象城店内样板。
# 用法：在开着的 Blender 里 exec 本文件，再调 build(['fridge', ...])；export() 写 assets/mall/wd_props.glb
# 坐标：米；原点在底面中心；正面朝 -Y（导出后朝 +Z），Z 朝上。
# 换色：机身、车身用固定色号（KEY），游戏里按色号替换，不用另存一份。
import bpy, bmesh, math, os
from mathutils import Vector, Matrix

ROOT = 'F:/ZUOPINJI/XiamenToyCity'
PI, TAU = math.pi, math.pi * 2
WHITE, CREAM, SILVER, STEEL, INK = '#fff8ec', '#fff0d2', '#c9ced4', '#8f989f', '#2a2b2f'
RED, DEEP, ORANGE, AMBER, BLUE, NAVY, GREEN, TEAL = '#d8392f', '#96241f', '#f08a35', '#ffc84f', '#4aa3d8', '#254866', '#5fae5a', '#266f64'
GOLD, WOOD, WOODL, PINK, SKY, GLASS = '#ce9451', '#a8603a', '#d59a5c', '#f09aa8', '#a8dcf0', '#36505f'


def lin(h):
    h = h.lstrip('#')
    return tuple((c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))) + (1.0,)


class Prop:
    """往一个 bmesh 里攒零件，每个面带自己的颜色"""
    def __init__(s, name):
        s.name, s.bm = name, bmesh.new()
        s.cl = s.bm.loops.layers.float_color.new('Color')

    def _add(s, b, col, mx=None):
        if mx is not None:
            b.transform(mx)
        bmesh.ops.recalc_face_normals(b, faces=b.faces)
        c, m = lin(col), {}
        for v in b.verts:
            m[v] = s.bm.verts.new(v.co)
        for f in b.faces:
            try:
                nf = s.bm.faces.new([m[v] for v in f.verts])
            except ValueError:
                continue
            for l in nf.loops:
                l[s.cl] = c
        b.free()

    def box(s, col, c, size, r=.012, seg=2, rot=(0, 0, 0)):
        b = bmesh.new()
        bmesh.ops.create_cube(b, size=1)
        b.transform(Matrix.Diagonal((*size, 1)))
        r = min(r, min(size) * .49)
        if r < .0045:                                                                  # 贴片大小的零件：不倒角，看不出来
            r = 0
        elif r < .016:
            seg = 1
        if r > .0005:
            bmesh.ops.bevel(b, geom=b.edges[:] + b.verts[:], offset=r, segments=seg, profile=.5, affect='EDGES')
        s._add(b, col, Matrix.Translation(c) @ Matrix.Rotation(rot[2], 4, 'Z') @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[0], 4, 'X'))

    def ball(s, col, c, r, n=16, m=10, rot=(0, 0, 0)):
        r = (r, r, r) if isinstance(r, (int, float)) else r
        big = max(r)
        n, m = (min(n, 8), min(m, 5)) if big < .035 else (min(n, 12), min(m, 8)) if big < .11 else (min(n, 16), min(m, 10)) if big < .2 else (min(n, 22), min(m, 14))
        b = bmesh.new()
        bmesh.ops.create_uvsphere(b, u_segments=n, v_segments=m, radius=1)
        s._add(b, col, Matrix.Translation(c) @ Matrix.Rotation(rot[2], 4, 'Z') @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[0], 4, 'X') @ Matrix.Diagonal((*r, 1)))

    def lathe(s, col, prof, c, axis='Z', n=24):
        """prof: [(半径, 高)…]；半径 0 收成一点"""
        b, rows, big = bmesh.new(), [], max(q[0] for q in prof)
        n = min(n, 10 if big < .04 else 14 if big < .08 else 28)
        for r, z in prof:
            rows.append([b.verts.new((0, 0, z))] if r < 1e-5 else [b.verts.new((r * math.cos(i / n * TAU), r * math.sin(i / n * TAU), z)) for i in range(n)])
        for a, d in zip(rows, rows[1:]):
            for i in range(n):
                j = (i + 1) % n
                q = [a[i % len(a)], a[j % len(a)], d[j % len(d)], d[i % len(d)]]
                q = list(dict.fromkeys(q))
                if len(q) > 2:
                    b.faces.new(q)
        for row in (rows[0], rows[-1]):
            if len(row) > 1:
                b.faces.new(row)
        R = {'Z': Matrix.Identity(4), 'Y': Matrix.Rotation(PI / 2, 4, 'X'), 'X': Matrix.Rotation(PI / 2, 4, 'Y')}[axis]  # Y：高的一头朝 -Y（正面）
        s._add(b, col, Matrix.Translation(c) @ R)

    def torus(s, col, c, R, r, axis='X', n=24, m=8, arc=(0, TAU)):
        full = abs(arc[1] - arc[0] - TAU) < 1e-4
        pts = [Vector((0, math.cos(t) * R, math.sin(t) * R)) for t in (arc[0] + (arc[1] - arc[0]) * i / n for i in range(n if full else n + 1))]
        M = {'X': Matrix.Identity(4), 'Y': Matrix.Rotation(PI / 2, 4, 'Z'), 'Z': Matrix.Rotation(PI / 2, 4, 'Y')}[axis]
        s.tube(col, [M @ p + Vector(c) for p in pts], r, m, closed=full, smooth=0)

    def tube(s, col, pts, r, m=8, closed=False, smooth=4):
        """沿折线扫一根圆管；smooth = 每段再插几点（样条）；r 可以是一个数或每点一个数"""
        P = [Vector(p) for p in pts]
        big = max(r) if isinstance(r, (list, tuple)) else r
        m, smooth = min(m, 5 if big < .009 else 6 if big < .016 else 8 if big < .03 else 12), min(smooth, 3)
        if smooth and len(P) > 2:
            Q = []
            for i in range(len(P) - 1):
                p0, p1, p2, p3 = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
                for k in range(smooth):
                    t = k / smooth
                    Q.append(.5 * ((2 * p1) + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
            P = Q + [P[-1]]
        b, rows, N = bmesh.new(), [], len(P)
        up = None
        for i, p in enumerate(P):
            d = (P[(i + 1) % N] - P[i - 1]) if closed else (P[min(i + 1, N - 1)] - P[max(i - 1, 0)])
            d.normalize()
            if up is None:
                up = Vector((0, 0, 1)) if abs(d.z) < .9 else Vector((1, 0, 0))
            u = (up - d * up.dot(d)).normalized()
            up, w = u, d.cross(u)
            rr = r[min(int(i / max(N - 1, 1) * (len(r) - 1) + .5), len(r) - 1)] if isinstance(r, (list, tuple)) else r
            rows.append([b.verts.new(p + u * math.cos(k / m * TAU) * rr + w * math.sin(k / m * TAU) * rr) for k in range(m)])
        for i in range(N if closed else N - 1):
            a, d = rows[i], rows[(i + 1) % N]
            for k in range(m):
                b.faces.new([a[k], a[(k + 1) % m], d[(k + 1) % m], d[k]])
        if not closed:
            b.faces.new(rows[0])
            b.faces.new(rows[-1])
        s._add(b, col)

    def slab(s, col, poly, th, c, axis='X', r=.01, seg=2):
        """平面轮廓挤出一块厚板；axis 是厚度方向；poly 是另外两轴的点"""
        b = bmesh.new()
        put = {'X': lambda a, z, t: (t, a, z), 'Y': lambda a, z, t: (a, t, z), 'Z': lambda a, z, t: (a, z, t)}[axis]
        lo = [b.verts.new(put(a, z, -th / 2)) for a, z in poly]
        hi = [b.verts.new(put(a, z, th / 2)) for a, z in poly]
        b.faces.new(lo)
        b.faces.new(hi[::-1])
        for i in range(len(poly)):
            j = (i + 1) % len(poly)
            b.faces.new([lo[i], lo[j], hi[j], hi[i]])
        if r:
            rim = [e for e in b.edges if all(v in lo for v in e.verts) or all(v in hi for v in e.verts)]
            bmesh.ops.bevel(b, geom=rim, offset=min(r, th * .45), segments=seg, profile=.5, affect='EDGES')
        s._add(b, col, Matrix.Translation(c))

    def done(s, x=0.0, angle=38):
        old = bpy.data.objects.get(s.name)
        if old:
            me = old.data
            bpy.data.objects.remove(old)
            bpy.data.meshes.remove(me)
        me = bpy.data.meshes.new(s.name)
        s.bm.to_mesh(me)
        s.bm.free()
        for p in me.polygons:
            p.use_smooth = True
        me.set_sharp_from_angle(angle=math.radians(angle))
        me.color_attributes.active_color = me.color_attributes['Color']
        me.materials.append(material())
        o = bpy.data.objects.new(s.name, me)
        o.location.x = x
        bpy.context.scene.collection.objects.link(o)
        me.calc_loop_triangles()
        return o, len(me.loop_triangles)


def material():
    m = bpy.data.materials.get('mall_props')
    if m:
        return m
    m = bpy.data.materials.new('mall_props')
    m.use_nodes = True
    nt = m.node_tree
    p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    a = nt.nodes.new('ShaderNodeVertexColor')
    a.layer_name = 'Color'
    nt.links.new(a.outputs[0], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = .62
    m['toy'] = 1
    return m


# ------------------------------------------------------------------ 五件样板
def fridge(p):
    """十字对开门冰箱 0.91 × 0.74 × 1.84"""
    p.box(STEEL, (0, .04, .94), (.88, .60, 1.76), .02)                               # 箱体侧板
    p.box(INK, (0, .0, .045), (.80, .56, .07), .01)                                  # 底座
    for x in (-.36, .36):
        for y in (-.18, .26):
            p.lathe(INK, [(.03, 0), (.03, .03), (.02, .045)], (x, y, 0), n=10)
    F = -.305                                                                          # 门板中心
    for sx in (-1, 1):
        p.box(WHITE, (sx * .2285, F, 1.300), (.445, .085, 1.03), .026, 3)            # 上面两扇
        p.box(WHITE, (sx * .2285, F, .425), (.445, .085, .69), .026, 3)              # 下面两扇
        for z0, z1 in ((.93, 1.50), (.34, .70)):                                       # 竖把手：两个座加一根圆杆
            x = sx * .045
            p.tube(SILVER, [(x, F - .085, z0), (x, F - .085, z1)], .0135, 10, smooth=0)
            for z in (z0 + .035, z1 - .035):
                p.box(SILVER, (x, F - .06, z), (.022, .05, .03), .006)
        p.box(INK, (sx * .39, -.20, 1.835), (.09, .12, .022), .008)                  # 门铰链盖
    p.box(INK, (0, F + .02, .782), (.86, .06, .014), .003)                           # 上下门中缝
    # 左上门：取水口、屏幕
    x = -.255
    p.box(SILVER, (x, F - .042, 1.36), (.215, .016, .40), .012)
    p.box(INK, (x, F - .050, 1.325), (.175, .012, .27), .010)
    p.box(BLUE, (x, F - .052, 1.515), (.15, .010, .055), .006)
    for i in range(3):
        p.box(CREAM, (x - .045 + i * .045, F - .0575, 1.515), (.022, .004, .012), .002, 1)
    p.box(STEEL, (x, F - .064, 1.430), (.055, .03, .028), .006)
    p.lathe(SKY, [(.030, 0), (.036, .085), (.032, .085), (.027, .008), (0, .008)], (x, F - .075, 1.215), n=14)  # 水杯
    p.box(SILVER, (x, F - .072, 1.205), (.15, .055, .014), .005)
    # 右上门：商标牌、能效贴、冰箱贴
    p.box(GOLD, (.26, F - .044, 1.70), (.12, .008, .026), .003)
    p.box(AMBER, (.33, F - .044, 1.52), (.095, .005, .15), .004, 1)
    for i, c in enumerate((GREEN, '#a5c84a', ORANGE, RED)):
        p.box(c, (.318 + i * .006, F - .048, 1.565 - i * .025), (.042 + i * .012, .004, .014), .002, 1)
    p.box(WHITE, (.33, F - .048, 1.468), (.07, .004, .022), .002, 1)
    p.lathe(RED, [(.026, 0), (.026, .008), (.018, .014), (0, .016)], (.20, F - .042, 1.22), 'Y', 14)
    p.box(SKY, (.335, F - .047, 1.17), (.06, .008, .075), .006, rot=(0, .16, 0))


def washer(p):
    """滚筒洗衣机 0.60 × 0.64 × 0.86"""
    p.box(WHITE, (0, .02, .455), (.60, .56, .80), .028, 3)
    p.box(SILVER, (0, .02, .857), (.605, .575, .022), .010)                          # 台面
    p.box(INK, (0, -.225, .058), (.55, .06, .05), .008)
    for x in (-.24, .24):
        for y in (-.18, .22):
            p.lathe(INK, [(.028, 0), (.028, .04), (.018, .06)], (x, y, 0), n=10)
    F = -.262
    p.box(SILVER, (0, F - .008, .765), (.565, .026, .125), .014)                     # 控制面板
    p.box(WHITE, (-.175, F - .022, .765), (.185, .02, .088), .010)                   # 洗衣液盒
    p.box(STEEL, (-.175, F - .034, .738), (.10, .012, .014), .005)
    p.lathe(INK, [(.050, 0), (.050, .010), (.040, .014)], (0, F - .018, .765), 'Y', 24)
    p.lathe(CREAM, [(.036, 0), (.036, .026), (.030, .034), (0, .036)], (0, F - .026, .765), 'Y', 20)
    p.box(RED, (0, F - .063, .782), (.007, .006, .026), .002, 1)
    p.box(NAVY, (.155, F - .022, .775), (.135, .012, .058), .008)
    for i in range(3):
        p.box(SKY, (.115 + i * .04, F - .0295, .778), (.022, .004, .028), .002, 1)
    for i in range(4):
        p.lathe((GREEN, STEEL, STEEL, ORANGE)[i], [(.0085, 0), (.0085, .006), (0, .008)], (.10 + i * .037, F - .020, .727), 'Y', 10)
    c = (0, F, .405)                                                                   # 舱门
    p.lathe(STEEL, [(.225, 0), (.225, .014), (.205, .026)], c, 'Y', 32)
    p.torus(SILVER, (0, F - .030, .405), .188, .027, 'Y', 32, 10)
    p.lathe(INK, [(.172, 0), (.172, .024), (.160, .030)], c, 'Y', 32)
    p.lathe(GLASS, [(.158, .028), (.142, .044), (.108, .058), (.060, .066), (0, .068)], c, 'Y', 28)  # 鼓起的玻璃
    for x, z, r, col in ((-.070, -.070, .050, RED), (-.005, -.098, .058, AMBER), (.066, -.078, .052, BLUE), (.030, -.045, .044, CREAM), (-.040, -.040, .036, PINK)):
        p.ball(col, (x, F - .040, .405 + z), (r, .030, r * .66), 12, 8, (0, x * 4, 0))                 # 里面的衣服
    p.tube(WHITE, [(-.088, F - .061, .468), (-.050, F - .069, .497), (.0, F - .071, .508)], .006, 6)   # 玻璃反光条
    p.box(CREAM, (.199, F - .052, .405), (.034, .030, .105), .010)                   # 拉手
    p.box(STEEL, (-.215, F - .022, .405), (.030, .028, .115), .008)                  # 铰链
    p.box(AMBER, (-.235, F - .020, .625), (.075, .005, .095), .003, 1)               # 能效贴
    for i, k in enumerate((GREEN, ORANGE, RED)):
        p.box(k, (-.243 + i * .005, F - .0235, .650 - i * .020), (.032 + i * .010, .004, .011), .002, 1)
    p.lathe(STEEL, [(.036, 0), (.036, .008), (0, .010)], (.225, F - .018, .125), 'Y', 16)              # 滤网盖


def _wheel(p, c, R, tyre, rim=SILVER, hub=CREAM, w=.028, spokes=8, n=24):
    x, y, z = c
    p.torus(tyre, c, R - w * .55, w * .62, 'X', n, 8)
    p.torus(rim, c, R - w * 1.35, w * .30, 'X', n, 4)
    p.lathe(hub, [(0, -w * .75), (R * .17, -w * .75), (R * .21, -w * .3), (R * .21, w * .3), (R * .17, w * .75), (0, w * .75)], c, 'X', 14)
    for i in range(spokes):
        a = i / spokes * TAU
        L = R - w * 1.5
        p.box(rim, (x, y + math.cos(a) * L * .55, z + math.sin(a) * L * .55), (.007, L * .92, .009), .002, 1, (a, 0, 0))


def stroller(p, main=RED):
    """婴儿推车 0.56 × 0.95 × 1.08，前轮朝 -Y"""
    for sx in (-1, 1):
        x = sx * .235
        p.tube(SILVER, [(x, -.36, .15), (x, .02, .42), (x, .27, .72), (x, .43, 1.00)], .0135, 10)       # 前腿一路到把手
        p.tube(SILVER, [(x, .30, .13), (x, .10, .40), (x, -.08, .60)], .0125, 10)                         # 后腿
        p.lathe(INK, [(0, -.018), (.030, -.018), (.034, 0), (.030, .018), (0, .018)], (x, .035, .435), 'X', 14)
        p.box(INK, (x, -.36, .135), (.045, .055, .075), .012)
        for dx in (-.030, .030):
            _wheel(p, (x + dx, -.38, .085), .085, INK, main, CREAM, .022, 5, 14)
        _wheel(p, (x + sx * .03, .31, .125), .125, INK, main, CREAM, .028, 7, 18)
    p.tube(STEEL, [(-.28, .31, .125), (.28, .31, .125)], .010, 8, smooth=0)
    p.tube(SILVER, [(-.235, .43, 1.00), (-.21, .465, 1.045), (0, .475, 1.055), (.21, .465, 1.045), (.235, .43, 1.00)], .0135, 10)
    p.tube(WOOD, [(-.17, .469, 1.049), (0, .475, 1.055), (.17, .469, 1.049)], .022, 12)                   # 把手皮套
    # 座舱：厚底、靠背、侧围
    p.box(main, (0, -.095, .475), (.40, .36, .085), .036, 3, (-.10, 0, 0))
    p.box(main, (0, .150, .690), (.40, .085, .46), .038, 3, (-.42, 0, 0))
    p.box(CREAM, (0, -.10, .523), (.325, .30, .050), .024, 3, (-.10, 0, 0))
    p.box(CREAM, (0, .110, .695), (.310, .050, .38), .024, 3, (-.42, 0, 0))
    p.box(AMBER, (0, .118, .845), (.20, .055, .085), .026, 3, (-.42, 0, 0))                                # 小枕头
    for sx in (-1, 1):
        p.slab(main, [(-.27, .47), (-.24, .56), (-.06, .60), (.12, .72), (.23, .88), (.27, .86), (.16, .62), (.06, .45), (-.10, .42)], .034, (sx * .205, 0, 0), 'X', .012)
        p.tube(DEEP, [(sx * .075, .075, .80), (sx * .072, .0, .64), (sx * .05, -.05, .555)], .011, 6)      # 安全带
    p.box(INK, (0, -.065, .560), (.055, .035, .030), .009)
    p.tube(WOOD, [(-.205, -.20, .60), (-.19, -.285, .635), (0, -.315, .645), (.19, -.285, .635), (.205, -.20, .60)], .020, 10)  # 扶手
    p.box(main, (0, -.305, .385), (.32, .035, .20), .016, 2, (.25, 0, 0))                                  # 脚托
    p.box(INK, (0, -.335, .275), (.33, .115, .026), .011, 2, (.12, 0, 0))
    # 遮阳篷：一瓣一瓣的弧壳，奶油和主色相间
    b0, n, R = Vector((0, .13, .84)), 5, .245
    for i in range(n):
        a0, a1 = math.radians(28 + i * 27), math.radians(28 + (i + 1) * 27)
        col = main if i % 2 == 0 else CREAM
        b, rows = bmesh.new(), []
        for k in range(4):
            a = a0 + (a1 - a0) * k / 3
            bulge = 1 + .035 * math.sin(k / 3 * PI)
            rows.append([(t, a, bulge) for t in [j / 14 for j in range(15)]])
        lay = []
        for off in (0, -.014):
            g = []
            for row in rows:
                g.append([b.verts.new(b0 + Vector((-(R - .012 + off) * math.cos(t * PI), -(R * 1.12 + off) * bu * math.sin(t * PI) ** .75 * math.cos(a), (R * 1.12 + off) * bu * math.sin(t * PI) ** .75 * math.sin(a)))) for t, a, bu in row])
            lay.append(g)
        for g, flip in zip(lay, (0, 1)):
            for q in range(3):
                for j in range(14):
                    f = [g[q][j], g[q][j + 1], g[q + 1][j + 1], g[q + 1][j]]
                    b.faces.new(f[::-1] if flip else f)
        for q in (0, 3):
            for j in range(14):
                b.faces.new([lay[0][q][j], lay[1][q][j], lay[1][q][j + 1], lay[0][q][j + 1]])
        p._add(b, col)
    a = math.radians(28)
    p.tube(GOLD, [b0 + Vector((-(R - .010) * math.cos(t / 14 * PI), -R * 1.12 * math.sin(t / 14 * PI) ** .75 * math.cos(a), R * 1.12 * math.sin(t / 14 * PI) ** .75 * math.sin(a))) for t in range(15)], .010, 6, smooth=0)
    for sx in (-1, 1):
        p.lathe(GOLD, [(0, -.012), (.026, -.012), (.026, .012), (0, .012)], (sx * .24, .13, .84), 'X', 14)
    # 购物篮
    p.box(INK, (0, .02, .215), (.36, .40, .022), .009)
    for y in (-.17, .21):
        p.box(main, (0, y, .270), (.36, .016, .10), .007)
    for x in (-.178, .178):
        p.box(main, (x, .02, .270), (.016, .38, .10), .007)
    p.box(AMBER, (-.07, .10, .275), (.14, .13, .10), .018)
    p.ball(BLUE, (.09, .09, .280), .055, 14, 9)


def bike(p, main=RED):
    """16 寸儿童自行车，带辅助轮、车筐；车头朝 -Y"""
    R = .205
    fw, rw, z = (0, -.36, R), (0, .33, R), R
    _wheel(p, fw, R, INK, main, SILVER, .036, 10, 24)
    _wheel(p, rw, R, INK, main, SILVER, .036, 10, 24)
    head0, head1, seat, bb = (0, -.245, .485), (0, -.215, .600), (0, .135, .515), (0, .045, .225)
    p.tube(main, [head1, (0, -.10, .465), (0, .02, .375), bb], .022, 10)                                  # 弯下管
    p.tube(main, [(0, -.235, .520), (0, -.08, .425), (0, .105, .400)], .019, 10)
    p.tube(main, [bb, seat], .020, 10, smooth=0)
    p.tube(main, [head0, head1], .028, 12, smooth=0)
    p.box(SILVER, (0, -.262, .474), (.112, .046, .034), .012)                                             # 叉肩
    for sx in (-1, 1):
        p.tube(main, [(sx * .018, .06, .228), (sx * .046, .20, .212), (sx * .046, .33, z)], .0125, 8)
        p.tube(main, [(sx * .016, .110, .425), (sx * .046, .20, .345), (sx * .046, .33, z)], .0115, 8)
        p.tube(SILVER, [(sx * .044, -.262, .470), (sx * .046, -.290, .400), (sx * .046, -.36, z)], .0135, 8)
        # 辅助轮
        p.tube(SILVER, [(sx * .05, .33, z), (sx * .115, .345, .165), (sx * .135, .35, .075)], .010, 8)
        _wheel(p, (sx * .155, .35, .068), .068, INK, AMBER, CREAM, .024, 5, 12)
        # 车把、把套、彩带
        p.tube(SILVER, [(0, -.205, .675), (sx * .07, -.200, .690), (sx * .16, -.165, .735), (sx * .215, -.120, .742)], .0115, 8)
        p.tube(AMBER, [(sx * .195, -.137, .741), (sx * .270, -.075, .742)], .019, 10, smooth=0)
        p.lathe(AMBER, [(0, -.006), (.027, -.006), (.027, .006), (0, .006)], (sx * .273, -.073, .742), 'X', 12)
        for k, c in enumerate((RED, BLUE, CREAM)):
            p.tube(c, [(sx * .275, -.07 + k * .008, .740), (sx * .300, -.055 + k * .012, .69), (sx * .292, -.05 + k * .018, .62)], .0048, 5)
        # 曲柄、脚踏
        a = .55 if sx > 0 else .55 + PI
        e = (sx * .062, .045 + math.cos(a) * .095, .225 + math.sin(a) * .095)
        p.tube(SILVER, [(sx * .050, .045, .225), e], .0095, 8, smooth=0)
        p.box(INK, (sx * .098, e[1], e[2]), (.066, .058, .020), .007)
        p.box(AMBER, (sx * .098, e[1] - .030, e[2]), (.040, .005, .010), .002, 1)
    p.tube(SILVER, [head1, (0, -.205, .675)], .017, 10, smooth=0)
    p.lathe(SILVER, [(0, -.055), (.018, -.055), (.018, .055), (0, .055)], bb, 'X', 12)
    p.slab(CREAM, [(.015 + math.cos(t) * .058, .225 + math.sin(t) * .058) for t in [PI * .5 + i / 10 * PI for i in range(11)]] + [(.345, .185), (.365, .205), (.345, .232)], .022, (.052, 0, 0), 'X', .008)  # 链罩
    p.lathe(main, [(0, 0), (.030, 0), (.026, .012), (0, .014)], (.060, .045, .225), 'X', 14)
    # 挡泥板
    for (cx, cy, cz), a0, a1 in ((fw, 25, 135), (rw, 40, 165)):
        n = 12
        b, g = bmesh.new(), []
        for i in range(n + 1):
            t = math.radians(a0 + (a1 - a0) * i / n)
            g.append([b.verts.new((dx, cy + math.cos(t) * (R + .022 - abs(dx) * .22 + o), cz + math.sin(t) * (R + .022 - abs(dx) * .22 + o))) for o in (0, .007) for dx in (-.034, -.017, .017, .034)])
        for i in range(n):
            for (q0, q1) in ((0, 1), (1, 2), (2, 3), (7, 6), (6, 5), (5, 4), (4, 0), (3, 7)):
                b.faces.new([g[i][q0], g[i][q1], g[i + 1][q1], g[i + 1][q0]])
        for e in (g[0], g[-1]):
            b.faces.new([e[k] for k in (0, 1, 2, 3, 7, 6, 5, 4)])
        p._add(b, CREAM)
    # 坐垫
    p.tube(SILVER, [seat, (0, .150, .590)], .014, 10, smooth=0)
    p.ball(INK, (0, .195, .612), (.082, .088, .034), 18, 10)
    p.ball(INK, (0, .105, .612), (.036, .100, .028), 14, 9)
    p.ball(main, (0, .200, .628), (.060, .062, .026), 16, 9)
    # 车筐：细条编的，留得出缝
    cx, cy = 0, -.335
    for i, zz in enumerate((.545, .590, .635, .680)):
        w, d = .098 + i * .008, .064 + i * .006
        p.tube(WOODL, [(cx + math.copysign(abs(math.cos(t)) ** .5, math.cos(t)) * w, cy + math.copysign(abs(math.sin(t)) ** .5, math.sin(t)) * d, zz) for t in [k / 20 * TAU for k in range(20)]], .0085 if i < 3 else .012, 6, closed=True, smooth=0)
    for k in range(12):
        t = (k + .5) / 12 * TAU
        u, v = math.copysign(abs(math.cos(t)) ** .5, math.cos(t)), math.copysign(abs(math.sin(t)) ** .5, math.sin(t))
        p.tube(WOOD, [(cx + u * .098, cy + v * .064, .54), (cx + u * .122, cy + v * .082, .682)], .0062, 5, smooth=0)
    p.box(WOODL, (cx, cy, .540), (.19, .122, .014), .006)
    p.tube(SILVER, [(0, -.255, .60), (0, -.285, .60)], .010, 6, smooth=0)
    for k in range(6):                                                                                     # 筐上小花
        t = k / 6 * TAU
        p.ball(CREAM, (math.cos(t) * .019, cy - .090, .615 + math.sin(t) * .019), (.012, .006, .012), 8, 6)
    p.ball(AMBER, (0, cy - .095, .615), .010, 8, 6)
    p.lathe(SILVER, [(.022, 0), (.021, .012), (.012, .022), (0, .024)], (.085, -.196, .706), n=14)        # 铃铛
    p.lathe(RED, [(.020, 0), (.020, .008), (.012, .014), (0, .015)], (0, .345, .440), 'Y', 14)
    p.tube(SILVER, [(-.0, .335, .42), (0, .335, .46)], .008, 6, smooth=0)


def bear(p):
    """坐着的大公仔熊，高 1.32"""
    FUR, DARK, FACE = '#c8823a', '#a5652a', '#f4e0c0'
    p.ball(FUR, (0, .04, .41), (.335, .300, .390), 28, 18)                                                # 身子
    p.ball(FACE, (0, -.090, .400), (.225, .190, .265), 24, 14)                                            # 肚皮
    p.ball(FUR, (0, -.01, .955), (.300, .275, .265), 28, 18)                                              # 头
    for sx in (-1, 1):
        p.ball(FUR, (sx * .215, .015, 1.170), (.105, .070, .105), 18, 12)
        p.ball(FACE, (sx * .218, -.040, 1.168), (.066, .034, .066), 14, 9)
        p.tube(FUR, [(sx * .255, .00, .640), (sx * .390, -.110, .500), (sx * .375, -.260, .385)], [.085, .100, .098], 14)   # 胳膊
        p.ball(FUR, (sx * .370, -.275, .372), (.112, .105, .108), 18, 12)
        p.ball(DARK, (sx * .352, -.362, .360), (.060, .026, .056), 14, 8)
        p.tube(FUR, [(sx * .170, -.05, .165), (sx * .250, -.260, .150), (sx * .300, -.430, .160)], [.140, .145, .135], 14)  # 腿
        p.ball(FUR, (sx * .305, -.455, .185), (.150, .095, .185), 20, 12)                                  # 脚掌
        p.ball(FACE, (sx * .312, -.525, .165), (.082, .034, .080), 16, 9)
        for k in (-1, 0, 1):
            p.ball(FACE, (sx * .312 + k * .062, -.520, .292 - abs(k) * .018), (.028, .024, .028), 10, 7)
        p.ball(INK, (sx * .108, -.258, 1.005), (.033, .022, .040), 14, 10)                                 # 眼睛
        p.ball('#ffffff', (sx * .108 - .011, -.279, 1.020), (.011, .007, .012), 8, 6)
        p.tube(DARK, [(sx * .150, -.243, 1.072), (sx * .108, -.258, 1.088), (sx * .070, -.262, 1.080)], .009, 6)
        p.ball(PINK, (sx * .190, -.226, .912), (.042, .018, .028), 12, 7)
        p.tube(INK, [(0, -.3845, .892), (sx * .022, -.3790, .880), (sx * .040, -.3720, .887)], .0055, 6)    # 嘴
        # 蝴蝶结
        p.ball(RED, (sx * .100, -.262, .706), (.100, .042, .068), 16, 10, (0, sx * .22, 0))
        p.ball(DEEP, (sx * .072, -.292, .706), (.040, .018, .024), 10, 7, (0, sx * .22, 0))
        p.tube(RED, [(sx * .020, -.270, .690), (sx * .070, -.295, .600), (sx * .085, -.300, .520)], [.022, .030, .036], 8)
    p.ball(FACE, (0, -.270, .915), (.128, .118, .092), 20, 12)                                             # 嘴套
    p.ball(INK, (0, -.385, .955), (.046, .030, .034), 16, 10)
    p.tube(INK, [(0, -.390, .930), (0, -.3845, .892)], .0055, 6, smooth=0)
    p.ball('#ffffff', (-.014, -.408, .966), (.012, .007, .008), 8, 6)
    p.torus(RED, (0, .0, .715), .235, .045, 'Z', 28, 10)                                                   # 围脖
    p.ball(AMBER, (0, -.300, .706), (.040, .034, .046), 14, 10)
    p.ball(FUR, (0, .345, .200), .085, 14, 10)                                                             # 尾巴
    for i in range(5):                                                                                     # 肚子缝线
        p.box(DARK, (0, -.283 + abs(i - 2) * .008, .300 + i * .052), (.040, .010, .008), .003, 1)
    p.slab(RED, [(math.sin(t) ** 3 * .050 + .105, .355 + (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) * .0031) for t in [k / 20 * TAU for k in range(20)]], .030, (0, -.262, 0), 'Y', .006)


ALL = {'fridge': fridge, 'washer': washer, 'stroller': stroller, 'bike': bike, 'bear': bear}


def clear():
    for o in list(bpy.context.scene.objects):
        bpy.data.objects.remove(o)


def build(keys=None, gap=1.15):
    x, out = 0, []
    for k in keys or ALL:
        p = Prop(k)
        ALL[k](p)
        o, n = p.done(x)
        x += gap
        d = o.dimensions
        out.append(f'{k}: {n} 面, {d.x:.2f}×{d.y:.2f}×{d.z:.2f}')
    return out


def export(path='assets/mall/wd_props.glb', keys=None):
    bpy.ops.object.select_all(action='DESELECT')
    keep = []
    for k in keys or ALL:
        o = bpy.data.objects[k]
        keep.append((o, o.location.x))
        o.location.x = 0
        o.select_set(True)
    f = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(f), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_texcoords=False, export_vertex_color='ACTIVE', export_extras=True, export_animations=False)
    for o, x in keep:
        o.location.x = x
    import runpy                                                                          # 去掉多出来的白色那份、压小
    return f, runpy.run_path(ROOT + '/tools/v2/bld/mall_props_pack.py')['pack'](f)
