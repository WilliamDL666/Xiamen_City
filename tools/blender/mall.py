"""双子塔底下的商场（厦门海峡世茂广场 / 世茂 Emall）——Blender 脚本，照百度街景建。

街景里看到的：
  - 平面是圆角矩形，转角是整段圆弧（不是直角），外墙白色/米白石材
  - 每层一道厚厚的白色石材横带，中间一条往里缩的深色玻璃带
  - 首层：沿街是往里退的玻璃店面，外面一排白色圆柱，柱子上一圈连续的白色雨棚板
  - 上面一层体量往里收，大片实墙（游戏里挂 LED 大屏）+ 竖向的玻璃窄条
  - 帆形裙楼底下另有一段两层的低裙房
用法："C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/blender/mall.py -- assets/towers
输出 mall.glb，网格按材质分开（游戏里按名字上材质）：mall_stone 石材、mall_glass 玻璃、mall_col 圆柱和雨棚
坐标和 towers.glb 一样：原点在两塔中点地面，X 沿两塔连线。下面的平面坐标直接写游戏里的 (x, z)，脚本里换成 Blender 的 y = -z。
"""
import bpy, bmesh, math, os, sys

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'assets/towers')
os.makedirs(OUT, exist_ok=True)


def rrect(x0, x1, z0, z1, r, seg=10, grow=0.0):
    """圆角矩形外轮廓（游戏坐标 x,z，逆时针），grow 往外扩（负数往里缩）。"""
    x0, x1, z0, z1, r = x0 - grow, x1 + grow, z0 - grow, z1 + grow, max(.5, r + grow)
    pts = []
    for cx, cz, a0 in ((x1 - r, z1 - r, 0), (x0 + r, z1 - r, 90), (x0 + r, z0 + r, 180), (x1 - r, z0 + r, 270)):
        for k in range(seg + 1):
            a = math.radians(a0 + 90 * k / seg)
            pts.append((cx + r * math.cos(a), cz + r * math.sin(a)))
    return pts


class B:
    def __init__(self):
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new('UVMap')

    def V(self, x, y, z):                      # 游戏坐标 → Blender（y 向上 → z 向上，z → -y）
        return self.bm.verts.new((x, -z, y))

    def wall(self, pts, y0, y1, flip=False):
        n = len(pts)
        lo = [self.V(x, y0, z) for x, z in pts]
        hi = [self.V(x, y1, z) for x, z in pts]
        per = 0.0
        for i in range(n):
            j = (i + 1) % n
            L = math.dist(pts[i], pts[j])
            f = [lo[i], lo[j], hi[j], hi[i]]
            uvs = [(per, y0), (per + L, y0), (per + L, y1), (per, y1)]          # UV 按米：u 沿周长 / 3 米，v 高度 / 3.3 米（一格一扇玻璃、一层）
            if flip:
                f, uvs = f[::-1], uvs[::-1]
            face = self.bm.faces.new(f)
            for l, (u, v) in zip(face.loops, uvs):
                l[self.uv].uv = (u / 3.0, v / 3.3)
            per += L

    def cap(self, pts, y, up=True):
        vs = [self.V(x, y, z) for x, z in pts]
        self.bm.faces.new(vs if up else vs[::-1])

    def ring(self, outer, inner, y, up=True):
        """两条同样点数的轮廓之间的一圈水平面（檐口、雨棚的上下面）。"""
        n = len(outer)
        o = [self.V(x, y, z) for x, z in outer]
        i_ = [self.V(x, y, z) for x, z in inner]
        for k in range(n):
            j = (k + 1) % n
            f = [o[k], o[j], i_[j], i_[k]]
            self.bm.faces.new(f[::-1] if up else f)

    def slab(self, outer, inner, y0, y1):
        self.wall(outer, y0, y1)
        self.wall(inner, y0, y1, flip=True)
        self.ring(outer, inner, y1, True)
        self.ring(outer, inner, y0, False)

    def cyl(self, x, z, r, y0, y1, seg=14):
        import mathutils
        bmesh.ops.create_cone(self.bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=y1 - y0,
                              matrix=mathutils.Matrix.Translation((x, -z, (y0 + y1) / 2)))

    def box(self, x, z, w, d, y0, y1):
        import mathutils
        bmesh.ops.create_cube(self.bm, size=1, matrix=mathutils.Matrix.Translation((x, -z, (y0 + y1) / 2)) @ mathutils.Matrix.Diagonal((w, d, y1 - y0, 1)))

    def done(self, name):
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces)
        me = bpy.data.meshes.new(name)
        self.bm.to_mesh(me)
        self.bm.free()
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        return ob


def block(st, gl, co, x0, x1, z0, z1, r, floors, fh, base=0.0, shop=True):
    """一段商场体量：首层店面 + 雨棚 + 圆柱，上面每层石材横带 + 缩进的玻璃带，顶上压顶。"""
    out = rrect(x0, x1, z0, z1, r)
    y = base
    top = base + floors * fh
    if shop:
        gh = fh + .6
        gl.wall(rrect(x0, x1, z0, z1, r, grow=-2.6), y, y + gh)                      # 往里退的玻璃店面
        co.slab(rrect(x0, x1, z0, z1, r, grow=2.2), rrect(x0, x1, z0, z1, r, grow=-2.6), y + gh, y + gh + .55)   # 一圈白色雨棚板
        # 圆柱：沿外轮廓每 8 米一根
        per = 0
        for k in range(len(out)):
            a, b = out[k], out[(k + 1) % len(out)]
            L = math.dist(a, b)
            t = (8 - per % 8) % 8
            while t < L:
                co.cyl(a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L, .42, y, y + gh)
                t += 8
            per += L
        st.slab(out, rrect(x0, x1, z0, z1, r, grow=-2.6), y + gh + .55, y + gh + 1.6)
        y += gh + 1.6
    while y < top - .5:
        band = 1.5
        gl.wall(rrect(x0, x1, z0, z1, r, grow=-.6), y, min(top, y + fh - band))       # 缩进 0.6 米的玻璃带
        y2 = min(top, y + fh - band)
        st.slab(out, rrect(x0, x1, z0, z1, r, grow=-.6), y2, min(top, y2 + band))     # 石材横带（上下面都封住，看得出厚度）
        y = y2 + band
    st.slab(rrect(x0, x1, z0, z1, r, grow=.35), rrect(x0, x1, z0, z1, r, grow=-.6), top, top + .9)   # 压顶
    st.cap(rrect(x0, x1, z0, z1, r, grow=-.6), top + .3)
    return top


for ob in list(bpy.data.objects):
    bpy.data.objects.remove(ob)
st, gl, co = B(), B(), B()
H1 = block(st, gl, co, -98, 98, -52, 46, 20, 5, 4.6)                 # 主体：五层，约 24 米
# 上面收进的一层：大片实墙（挂大屏）+ 竖向玻璃窄条
x0, x1, z0, z1, r = -66, 74, -36, 32, 16
st.wall(rrect(x0, x1, z0, z1, r), H1 + .9, H1 + 8.5)
st.slab(rrect(x0, x1, z0, z1, r, grow=.4), rrect(x0, x1, z0, z1, r, grow=-.5), H1 + 8.5, H1 + 9.3)
st.cap(rrect(x0, x1, z0, z1, r), H1 + 8.9)
for p in rrect(x0, x1, z0, z1, r, seg=4)[::2]:
    gl.box(p[0], p[1], 1.4, 1.4, H1 + 1.4, H1 + 8.0)
# 帆楼底下的低裙房：两层
block(st, gl, co, -204, -92, -36, 12, 12, 2, 4.6, shop=True)
st.done('mall_stone')
gl.done('mall_glass')
co.done('mall_col')
bpy.ops.object.select_all(action='SELECT')
path = os.path.join(OUT, 'mall.glb')
bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_materials='NONE')
print('导出', path, round(os.path.getsize(path) / 1e6, 2), 'MB', '主体高', H1)
