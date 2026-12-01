"""行道树（Blender 脚本）：递归长出树干和枝条，枝头挂叶簇面片；叶子贴图用 numpy 现画（带透明）。

用法：blender -b --factory-startup -P tools/blender/trees.py -- assets/trees
输出：tree_a.glb / tree_b.glb / tree_c.glb（每个里两个网格：bark 树皮、leaves 叶片），leaf.png（叶簇贴图，RGBA）
三个品种：
  a  像榕树的大冠幅：粗矮树干，分枝多而开
  b  像小叶榄仁：主干直，枝条一层层水平伸出（厦门街头常见）
  c  一般阔叶行道树：冠形圆、偏高
"""
import bpy, bmesh, math, os, sys, random
import numpy as np
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'assets/trees')
os.makedirs(OUT, exist_ok=True)


# ---------- 叶簇贴图：512×512，几十片叶子随机方向叠在一起，几根细枝 ----------
def leaf_texture(path, seed=3):
    rng = np.random.default_rng(seed)
    S = 512
    img = np.zeros((S, S, 4), np.float32)
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
    # 细枝
    for _ in range(5):
        x0, y0 = S / 2 + rng.normal(0, 30), S * .55 + rng.normal(0, 30)
        a = rng.uniform(0, 2 * math.pi)
        for t in np.linspace(0, 150, 300):
            x, y = int(x0 + math.cos(a) * t), int(y0 + math.sin(a) * t)
            if 2 <= x < S - 2 and 2 <= y < S - 2:
                img[y - 1:y + 2, x - 1:x + 2] = (.22, .16, .1, 1)
    for _ in range(110):
        cx, cy = rng.normal(S / 2, S * .19, 2)
        L, Wd = rng.uniform(28, 52), rng.uniform(11, 19)
        a = rng.uniform(0, 2 * math.pi)
        ca, sa = math.cos(a), math.sin(a)
        x0, x1 = int(max(0, cx - L)), int(min(S, cx + L))
        y0, y1 = int(max(0, cy - L)), int(min(S, cy + L))
        if x1 <= x0 or y1 <= y0:
            continue
        X, Y = xx[y0:y1, x0:x1] - cx, yy[y0:y1, x0:x1] - cy
        u, v = X * ca + Y * sa, -X * sa + Y * ca
        w = Wd * np.sqrt(np.clip(1 - (u / L) ** 2, 0, 1)) * (1 - .35 * (u / L))   # 叶尖收窄
        m = (np.abs(v) < w) & (np.abs(u) < L)
        g = rng.uniform(.75, 1.15)
        base = np.array([.16, .34, .12]) * g + rng.normal(0, .02, 3)
        shade = (.75 + .35 * (u / L + 1) / 2)[..., None] * (1 - .25 * (np.abs(v) < 1.2)[..., None])   # 叶脉稍暗
        col = np.clip(base * shade, 0, 1)
        sub = img[y0:y1, x0:x1]
        sub[m, :3] = col[m]
        sub[m, 3] = 1
    # Blender 图像是从下往上存的
    im = bpy.data.images.new('leaf', S, S, alpha=True)
    im.pixels.foreach_set(img[::-1].ravel())
    im.filepath_raw = path
    im.file_format = 'PNG'
    im.save()
    return im


class TB:
    def __init__(self, rng):
        self.rng = rng
        self.bark = bmesh.new()
        self.bcol = self.bark.loops.layers.color.new('Col')
        self.leaf = bmesh.new()
        self.lcol = self.leaf.loops.layers.color.new('Col')
        self.luv = self.leaf.loops.layers.uv.new('UVMap')
        self.tips = []

    def tube(self, pts, radii, sides=6):
        rings = []
        for k, p in enumerate(pts):
            d = (pts[min(k + 1, len(pts) - 1)] - pts[max(k - 1, 0)]).normalized()
            up = Vector((0, 0, 1)) if abs(d.z) < .95 else Vector((1, 0, 0))
            a = d.cross(up).normalized()
            b = d.cross(a).normalized()
            rings.append([self.bark.verts.new(p + (a * math.cos(2 * math.pi * s / sides) + b * math.sin(2 * math.pi * s / sides)) * radii[k]) for s in range(sides)])
        for k in range(len(rings) - 1):
            for s in range(sides):
                f = self.bark.faces.new([rings[k][s], rings[k][(s + 1) % sides], rings[k + 1][(s + 1) % sides], rings[k + 1][s]])
                for l in f.loops:
                    t = .8 + .25 * self.rng.random()
                    l[self.bcol] = (.19 * t, .14 * t, .1 * t, 1)

    def branch(self, p, d, length, r, depth, sp):
        """sp：品种参数。"""
        n = 5 if depth < 2 else 4
        pts, radii = [p.copy()], [r]
        cur, dd = p.copy(), d.copy()
        for k in range(1, n + 1):
            dd = (dd + Vector((self.rng.uniform(-.15, .15), self.rng.uniform(-.15, .15), sp['rise'] * (1 if depth > 0 else .3)))).normalized()
            if depth > 0:
                dd.z -= sp['droop'] * k / n   # 外圈枝条稍微下垂
                dd.normalize()
            cur = cur + dd * (length / n)
            pts.append(cur.copy())
            radii.append(r * (1 - .55 * k / n))
        self.tube(pts, radii, 6 if depth == 0 else 5)
        if depth >= sp['depth']:
            self.tips.append((cur, dd))
            return
        kids = sp['kids'][depth]
        for q in range(kids):
            t = sp['start'][depth] + (1 - sp['start'][depth]) * (q + self.rng.random() * .6) / kids
            idx = min(n, max(1, int(t * n)))
            base = pts[idx]
            az = 2 * math.pi * q / kids + self.rng.uniform(-.4, .4)
            spread = sp['spread'][depth] + self.rng.uniform(-.15, .15)
            side = Vector((math.cos(az), math.sin(az), 0))
            nd = (d * math.cos(spread) + side * math.sin(spread)).normalized()
            nd.z = max(nd.z, sp['minz'][depth])
            self.branch(base, nd.normalized(), length * sp['ratio'][depth] * self.rng.uniform(.85, 1.1), radii[idx] * .62, depth + 1, sp)

    def leaves(self, sp, center):
        for (p, d) in self.tips:
            for q in range(sp['cards']):
                c = p + Vector((self.rng.gauss(0, .45), self.rng.gauss(0, .45), self.rng.gauss(.1, .35)))
                n = Vector((self.rng.gauss(0, 1), self.rng.gauss(0, 1), self.rng.gauss(.8, .6))).normalized()
                up = Vector((0, 0, 1)) if abs(n.z) < .9 else Vector((1, 0, 0))
                a = n.cross(up).normalized()
                b = n.cross(a).normalized()
                s = sp['card'] * self.rng.uniform(.75, 1.2)
                ang = self.rng.uniform(0, 2 * math.pi)
                a, b = a * math.cos(ang) + b * math.sin(ang), -a * math.sin(ang) + b * math.cos(ang)
                vs = [self.leaf.verts.new(c + (a * x + b * y) * s) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
                f = self.leaf.faces.new(vs)
                # 外层、上面亮，里层、下面暗（代替环境光遮蔽）
                out = (c - center)
                br = .55 + .35 * min(1, out.length / sp['crown']) + .12 * max(-1, min(1, out.z / sp['crown']))
                br *= self.rng.uniform(.9, 1.1)
                for l, (u, v) in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
                    l[self.luv].uv = (u, v)
                    l[self.lcol] = (br, br, br * .95, 1)

    def finish(self):
        obs = []
        for bm, name in ((self.bark, 'bark'), (self.leaf, 'leaves')):
            me = bpy.data.meshes.new(name)
            bm.to_mesh(me)
            bm.free()
            ob = bpy.data.objects.new(name, me)
            bpy.context.scene.collection.objects.link(ob)
            obs.append(ob)
        return obs


SPECIES = {
    'tree_a': dict(seed=11, trunk=2.6, tr=.32, rise=.05, droop=.25, depth=3, kids=[5, 3, 3], start=[.55, .3, .4], spread=[.95, .75, .7], minz=[.15, -.1, -.3], ratio=[.7, .62, .55], cards=14, card=.65, crown=4.5, len0=3.2),
    'tree_b': dict(seed=23, trunk=4.2, tr=.22, rise=-.02, droop=.05, depth=2, kids=[9, 4], start=[.25, .35], spread=[1.45, .55], minz=[-.05, -.15], ratio=[.5, .6], cards=12, card=.55, crown=3.5, len0=5.5),
    'tree_c': dict(seed=37, trunk=3.0, tr=.24, rise=.12, droop=.15, depth=3, kids=[4, 3, 3], start=[.5, .35, .4], spread=[.6, .7, .7], minz=[.3, 0, -.2], ratio=[.68, .6, .55], cards=13, card=.6, crown=3.6, len0=3.6),
}
leaf_texture(os.path.join(OUT, 'leaf.png'))
for name, sp in SPECIES.items():
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob)
    rng = random.Random(sp['seed'])
    t = TB(rng)
    # 树干：先一段直的，再进入分枝
    t.tube([Vector((0, 0, 0)), Vector((0, 0, sp['trunk'] * .5)), Vector((rng.uniform(-.1, .1), rng.uniform(-.1, .1), sp['trunk']))], [sp['tr'] * 1.25, sp['tr'], sp['tr'] * .9], 7)
    top = Vector((0, 0, sp['trunk']))
    t.branch(top, Vector((0, 0, 1)), sp['len0'], sp['tr'] * .9, 0, sp)
    cz = sum((p.z for p, _ in t.tips)) / max(1, len(t.tips))
    t.leaves(sp, Vector((0, 0, cz)))
    bark, leaves = t.finish()
    for ob in (bark, leaves):
        ob.select_set(True)
    path = os.path.join(OUT, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_materials='NONE')
    nb, nl = len(bark.data.polygons), len(leaves.data.polygons)
    print('导出', name, '树皮面', nb, '叶片', nl, round(os.path.getsize(path) / 1e6, 2), 'MB')
