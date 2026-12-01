"""行人（Blender 脚本）：按真人比例拼出来的人，6 套穿着，加一把雨伞。

用法：blender -b --factory-startup -P tools/blender/peds.py -- assets/peds
输出 ped_1.glb … ped_6.glb、umbrella.glb。
走路动画在游戏的顶点着色器里做：每个顶点的 UV 存着它属于哪个部位、绕哪个高度转——
  u = (部位 + 0.5) / 10   部位：0 身体不动、1 左腿、2 右腿、3 左臂、4 右臂
  v = 关节高度（腿是髋 0.93 米，手臂是肩 1.42 米）
人朝 Blender 的 -Y（导出后朝 +Z），身高约 1.7 米，原点在两脚中间。
"""
import bpy, bmesh, math, os, sys
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'assets/peds')
os.makedirs(OUT, exist_ok=True)
HIP, SHO = .93, 1.42


def hexc(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return (*[x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c], 1)


class P:
    def __init__(self):
        self.bm = bmesh.new()
        self.col = self.bm.loops.layers.color.new('Col')
        self.uv = self.bm.loops.layers.uv.new('UVMap')

    def _paint(self, verts, c, part, piv):
        faces = {f for v in verts for f in v.link_faces}
        for f in faces:
            for l in f.loops:
                l[self.col] = c
                l[self.uv].uv = ((part + .5) / 10, piv)

    def cyl(self, a, b, r1, r2, c, part=0, piv=0, seg=8, sy=1.0):
        """从点 a 到点 b 的圆台（r1 在 a 端），sy 是前后方向压扁的比例。"""
        a, b = Vector(a), Vector(b)
        d = b - a
        L = d.length
        rot = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix().to_4x4()
        m = Matrix.Translation((a + b) / 2) @ rot @ Matrix.Diagonal((1, sy, 1, 1))
        res = bmesh.ops.create_cone(self.bm, cap_ends=True, segments=seg, radius1=r1, radius2=r2, depth=L, matrix=m)
        self._paint(res['verts'], c, part, piv)

    def ball(self, p, r, c, part=0, piv=0, s=(1, 1, 1), seg=10):
        m = Matrix.Translation(p) @ Matrix.Diagonal((*s, 1))
        res = bmesh.ops.create_uvsphere(self.bm, u_segments=seg, v_segments=max(5, seg // 2 + 1), radius=r, matrix=m)
        self._paint(res['verts'], c, part, piv)

    def box(self, p, s, c, part=0, piv=0):
        m = Matrix.Translation(p) @ Matrix.Diagonal((*s, 1))
        res = bmesh.ops.create_cube(self.bm, size=1, matrix=m)
        self._paint(res['verts'], c, part, piv)

    def save(self, path):
        me = bpy.data.meshes.new('ped')
        self.bm.to_mesh(me)
        self.bm.free()
        for p in me.polygons:
            p.use_smooth = True
        ob = bpy.data.objects.new('ped', me)
        bpy.context.scene.collection.objects.link(ob)
        bpy.ops.object.select_all(action='DESELECT')
        ob.select_set(True)
        bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_materials='NONE')
        n = len(me.polygons)
        bpy.data.objects.remove(ob)
        return n


def person(v):
    p = P()
    skin, top, bot, hair, shoe = (hexc(v[k]) for k in ('skin', 'top', 'bot', 'hair', 'shoe'))
    fem, dress = v.get('fem', False), v.get('dress', False)
    sh = .19 if not fem else .17           # 肩宽的一半
    for side, part in ((1, 1), (-1, 2)):   # 腿：大腿、小腿、鞋
        x = .09 * side
        legc = skin if dress else bot
        p.cyl((x, 0, .5), (x, 0, HIP), .062, .085, legc, part, HIP)
        p.cyl((x, 0, .09), (x, 0, .5), .045, .062, skin if (dress or v.get('shorts')) else bot, part, HIP)
        p.box((x, -.04, .045), (.1, .26, .09), shoe, part, HIP)
    # 胯、躯干、肩
    if dress:
        p.cyl((0, 0, .52), (0, 0, 1.02), .27, .16, bot, 0, 0, seg=12, sy=.8)      # 裙摆
    else:
        p.cyl((0, 0, .86), (0, 0, 1.0), .15, .16, bot, 0, 0, sy=.7)
    p.cyl((0, 0, 1.0), (0, 0, 1.36), .15 if fem else .16, sh, top, 0, 0, seg=10, sy=.62)
    p.ball((0, 0, 1.37), sh * .98, top, 0, 0, s=(1, .55, .32))
    if fem and not dress:
        p.cyl((0, 0, .93), (0, 0, 1.02), .16, .15, bot, 0, 0, sy=.72)
    # 脖子、头、头发
    p.cyl((0, 0, 1.42), (0, 0, 1.53), .045, .042, skin, 0, 0, seg=7)
    p.ball((0, -.01, 1.625), .105, skin, 0, 0, s=(.92, 1.0, 1.12))
    p.ball((0, .012, 1.66), .112, hair, 0, 0, s=(.95, 1.02, 1.0))                   # 头发包住头顶和后脑
    if v.get('long'):
        p.cyl((0, .06, 1.38), (0, .05, 1.64), .1, .11, hair, 0, 0, seg=8, sy=.6)
    if v.get('tail'):
        p.cyl((0, .1, 1.45), (0, .1, 1.66), .025, .045, hair, 0, 0, seg=6)
    # 手臂：上臂（袖子）、前臂、手
    for side, part in ((1, 3), (-1, 4)):
        x = (sh + .03) * side
        sleeve = top
        p.cyl((x, 0, 1.13), (x, 0, SHO), .045, .055, sleeve, part, SHO)
        p.cyl((x * 1.02, 0, .86), (x, 0, 1.13), .036, .043, top if v.get('longsleeve') else skin, part, SHO)
        p.ball((x * 1.03, -.01, .82), .045, skin, part, SHO, s=(.8, 1, 1.15))
    if v.get('bag'):
        p.box((0, .14, 1.17), (.28, .13, .36), hexc(v['bag']), 0, 0)
    return p


VARIANTS = [
    dict(name='ped_1', skin='#e8bfa0', top='#f2f2ee', bot='#3b4f73', hair='#1b1714', shoe='#e8e8e8'),                                  # 白 T 恤、牛仔裤
    dict(name='ped_2', skin='#d9ab8a', top='#30343b', bot='#b8a582', hair='#141110', shoe='#3a2a20', longsleeve=True),                 # 深色衬衫、卡其裤
    dict(name='ped_3', skin='#f0c9ad', top='#b8323a', bot='#1e1e22', hair='#20160f', shoe='#1a1a1a', fem=True, dress=True, long=True),  # 红上衣黑裙、长发
    dict(name='ped_4', skin='#efc6a8', top='#efd9a0', bot='#efd9a0', hair='#3a2618', shoe='#d8c8b0', fem=True, dress=True, tail=True),  # 浅黄连衣裙、马尾
    dict(name='ped_5', skin='#d7a988', top='#8a8d92', bot='#25262a', hair='#121010', shoe='#f0f0f0', longsleeve=True, bag='#2b3a52'),   # 灰卫衣、背包
    dict(name='ped_6', skin='#f1cbb0', top='#ffffff', bot='#5a7397', hair='#2a1a12', shoe='#c9a27a', fem=True, tail=True),             # 白衬衫、牛仔裤、马尾
]
for ob in list(bpy.data.objects):
    bpy.data.objects.remove(ob)
for v in VARIANTS:
    n = person(v).save(os.path.join(OUT, v['name'] + '.glb'))
    print('导出', v['name'], n, '个面')
# 雨伞：伞面（十瓣微拱）+ 伞骨杆，拿在右手前上方
u = P()
c = hexc('#ffffff')
ribs = 10
top, R, z0 = Vector((-.16, -.22, 2.12)), .55, 1.92
for k in range(ribs):
    a0, a1 = 2 * math.pi * k / ribs, 2 * math.pi * (k + 1) / ribs
    pa = top + Vector((R * math.cos(a0), R * math.sin(a0), z0 - top.z))
    pb = top + Vector((R * math.cos(a1), R * math.sin(a1), z0 - top.z))
    mid = top + Vector((R * .55 * math.cos((a0 + a1) / 2), R * .55 * math.sin((a0 + a1) / 2), (z0 - top.z) * .4))
    for tri in ((top, mid, pa), (top, pb, mid), (mid, pb, pa)):
        f = u.bm.faces.new([u.bm.verts.new(q) for q in tri])
        for l in f.loops:
            l[u.col] = c
            l[u.uv].uv = (.05, 0)
    for tri in ((top, pa, mid), (top, mid, pb), (mid, pa, pb)):                     # 伞面下面也要看得见
        f = u.bm.faces.new([u.bm.verts.new(q + Vector((0, 0, -.005))) for q in tri])
        for l in f.loops:
            l[u.col] = (c[0] * .7, c[1] * .7, c[2] * .7, 1)
            l[u.uv].uv = (.05, 0)
u.cyl((-.16, -.22, 1.05), (-.16, -.22, 2.12), .012, .012, hexc('#333333'), 0, 0, seg=5)
print('导出 umbrella', u.save(os.path.join(OUT, 'umbrella.glb')), '个面')
