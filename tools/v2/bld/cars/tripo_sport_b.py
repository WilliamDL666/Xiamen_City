# Tripo 敞篷车（car_convert）第二步：读 tripo_sport_a.py 存的低模 → 拆轮子节点、按烘焙颜色分材质（风挡玻璃 / 大灯 / 尾灯 / 车牌和字改成纯车身色）、
# 方向盘换成能转的 steer、仪表发光、eye → 导出 assets/cars/car_sport.glb
# blender -b -P tripo_sport_b.py [-- red]   （red：车身贴图换成红色；默认保持 Tripo 的薄荷绿）
import bpy, bmesh, os, sys, math, json, colorsys
import numpy as np
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import lib
WORK = os.path.join(lib.ROOT, 'raw', 'tripo', 'work')
RED = 'red' in lib.ARGS
bpy.ops.wm.open_mainfile(filepath=os.path.join(WORK, 'sport_low.blend'))
import lib as L2; L2.MATS.clear(); L2.BMS.clear()
import carlib as C
meta = json.load(open(os.path.join(WORK, 'meta.json')))
lo = bpy.data.objects['lo_all']; me = lo.data

# ---- 烘焙出来的颜色图 → numpy；按需要换色、降一点饱和（游戏灯光会把颜色抬亮抬艳）
ic = bpy.data.images.load(os.path.join(WORK, 'sport_basecolor.png')); W, H = ic.size
px = np.empty(W * H * 4, dtype='f4'); ic.pixels.foreach_get(px); px = px.reshape(H, W, 4)
def sample(u, v):
    x = np.clip((u * W).astype(int), 0, W - 1); y = np.clip((v * H).astype(int), 0, H - 1); return px[y, x, :3]
# 面中心 UV / 位置 / 法线
nP = len(me.polygons); uv = np.empty(len(me.loops) * 2, dtype='f4'); me.uv_layers['UVMap'].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
ls = np.empty(nP, dtype='i4'); me.polygons.foreach_get('loop_start', ls); lt = np.empty(nP, dtype='i4'); me.polygons.foreach_get('loop_total', lt)
fu = np.add.reduceat(uv, ls) / lt[:, None]
ctr = np.empty(nP * 3, dtype='f4'); me.polygons.foreach_get('center', ctr); ctr = ctr.reshape(-1, 3)
grp = np.empty(nP, dtype='i4'); me.attributes['grp'].data.foreach_get('value', grp)
srgb = sample(fu[:, 0], fu[:, 1])              # PNG 读进来的 pixels 本身就是 sRGB 值
mxc, mnc = srgb.max(1), srgb.min(1); V = mxc; Sat = np.where(mxc > 1e-4, (mxc - mnc) / np.maximum(mxc, 1e-4), 0)
r_, g_, b_ = srgb[:, 0], srgb[:, 1], srgb[:, 2]
x, y, z = ctr[:, 0], ctr[:, 1], ctr[:, 2]
S = meta['S']
body = grp == 0
cls = np.zeros(nP, dtype='i4')     # 0 车身贴图 1 玻璃 2 大灯 3 尾灯 4 纯车身色（车牌 / 字）
cls[body & (r_ > .45) & (g_ < .3) & (b_ < .3) & (y > 1.0)] = 3
cls[body & (V > .82) & (Sat < .2) & (y < -1.3) & (z > .55) & (z < 1.25)] = 2
cls[body & (y > -.17 * S) & (y < -.02 * S) & (z > .28 * S) & (V > .5) & (Sat < .16) & (np.abs(x) < .21 * S)] = 1
plate = body & (y > .45 * S) & (np.abs(x) < .17 * S) & (z > .07 * S) & (z < .3 * S) & (cls != 3)
cls[plate] = 4
# 车身主色（绿）：车身面里饱和度最高那批的中位数
bm_ = body & (cls == 0) & (Sat > .2) & (g_ > r_) & (g_ > b_) & (y > .3 * S) & (z > .15 * S) & (z < .28 * S)    # 车尾那一圈车身的颜色
body_rgb = np.median(srgb[bm_], 0) if bm_.sum() > 20 else np.array([.55, .78, .62])
print('CLS', {k: int((cls == k).sum()) for k in range(5)}, 'body_rgb', np.round(body_rgb, 3), flush=True)

# 颜色图处理：车身绿 → 红（可选）；整体降饱和 12%、压暗 8%
s2 = px[:, :, :3].copy()
if RED:
    mx2, mn2 = s2.max(2), s2.min(2); sat2 = (mx2 - mn2) / np.maximum(mx2, 1e-4)
    greenish = (s2[:, :, 1] >= s2[:, :, 0]) & (s2[:, :, 1] >= s2[:, :, 2]) & (sat2 > .12)
    val = mx2; rr = np.stack([val, val * .3, val * .27], 2); s2 = np.where(greenish[:, :, None], s2 * .15 + rr * .85, s2)
    body_rgb = np.array([body_rgb.max(), body_rgb.max() * .3, body_rgb.max() * .27])
# 车身绿往参考图的浅薄荷绿拉（总策划：Tripo 的绿偏灰暗橄榄，参考图是明亮浅薄荷）：只动偏绿的像素，按到中位色的比例乘增益，保留明暗
TARGET = np.array([.6, .8, .69])
mx2, mn2 = s2.max(2), s2.min(2); sat2 = (mx2 - mn2) / np.maximum(mx2, 1e-4)
gm = ((s2[:, :, 1] >= s2[:, :, 0]) & (s2[:, :, 1] >= s2[:, :, 2]) & (sat2 > .08)).astype('f4')
gm = np.clip(gm * np.clip((sat2 - .08) / .1, 0, 1), 0, 1)[:, :, None]
gain = TARGET / np.maximum(body_rgb, 1e-3)
if not RED: s2 = s2 * (1 - gm) + np.clip(s2 * gain, 0, 1) * gm
lum = (s2 * np.array([.299, .587, .114])).sum(2, keepdims=True); s2 = s2 * .96 + lum * .04
# 车头蜂窝格栅：把格栅那块的贴图拉对比、提亮，格子看得出来
gf = np.where(body & (y < -1.55) & (z > .2) & (z < .62) & (np.abs(x) < .55) & (V < .35))[0]
uvs = uv.reshape(-1, 2)
for fi in gf:
    t = uvs[ls[fi]:ls[fi] + lt[fi]]
    if len(t) < 3: continue
    x0p, x1p = int(t[:, 0].min() * W), int(t[:, 0].max() * W) + 1; y0p, y1p = int(t[:, 1].min() * H), int(t[:, 1].max() * H) + 1
    if x1p - x0p > 200 or y1p - y0p > 200: continue
    blk = s2[y0p:y1p, x0p:x1p]
    if blk.size == 0: continue
    s2[y0p:y1p, x0p:x1p] = np.array([.09, .095, .1])          # 格栅底统一深灰，上面再铺一层蜂窝条（几何）
GB = (np.percentile(x[gf], 3), np.percentile(x[gf], 97), np.percentile(z[gf], 3), np.percentile(z[gf], 97)) if len(gf) > 8 else None
print('GRILLE faces', len(gf), 'bounds', GB, flush=True)
px[:, :, :3] = np.clip(s2, 0, 1); ic.pixels.foreach_set(px.ravel()); ic.update()
ic.filepath_raw = os.path.join(WORK, 'sport_basecolor_game.png'); ic.file_format = 'PNG'; ic.save()
inrm = bpy.data.images.load(os.path.join(WORK, 'sport_normal.png')); inrm.colorspace_settings.name = 'Non-Color'; inrm.scale(1024, 1024)

# ---- 材质
def texmat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = ic; nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = inrm; nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = .8
    nt.links.new(tn.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = .58; b.inputs['Metallic'].default_value = 0; m['toy'] = 1; return m
body_p = np.clip(TARGET * .96 + (TARGET * np.array([.299, .587, .114])).sum() * .04, 0, 1) if not RED else body_rgb   # 和贴图同样处理，补丁颜色才对得上
hexs = '#%02x%02x%02x' % tuple(int(v * 255) for v in body_p)
M = [texmat('c_body'), lib.mat('c_glass', '#8fa9b4', .08, .1, alpha=.38, glass=True), lib.mat('c_headlight', '#fff6dc', .3, 0, 1.6, lit=True),
     lib.mat('c_taillight', '#e2403a', .35, 0, 1.4, lit=True), lib.mat('c_flat', hexs, .58)]
me.materials.clear()
for m in M: me.materials.append(m)
me.polygons.foreach_set('material_index', cls)
for p in me.polygons: p.use_smooth = True
me.update()

# ---- 拆轮子：按 grp 分开，原点放轮心
names = meta['groups']
bm = bmesh.new(); bm.from_mesh(me); gl = bm.faces.layers.int.get('grp')
objs = {}
for gi, n in enumerate(names):
    b2 = bm.copy(); gl2 = b2.faces.layers.int.get('grp')
    bmesh.ops.delete(b2, geom=[f for f in b2.faces if f[gl2] != gi], context='FACES')
    m2 = bpy.data.meshes.new(n); b2.to_mesh(m2); b2.free()
    for m in M: m2.materials.append(m)
    o = bpy.data.objects.new(n, m2); bpy.context.scene.collection.objects.link(o); objs[n] = o
bm.free(); bpy.data.objects.remove(lo)
for o in [o for o in bpy.data.objects if o.name.startswith('hi_') or o.name in ('lo_body',)]:
    if o.name not in objs: bpy.data.objects.remove(o)
body_emp = bpy.data.objects.new('body', None); bpy.context.scene.collection.objects.link(body_emp)
objs['lo_body'].name = 'body__shell'; objs['lo_body'].parent = body_emp
for k, c in meta['wheels'].items():
    o = objs['lo_' + k]; cx, cy, cz, r = c
    o.data.transform(__import__('mathutils').Matrix.Translation((-cx, -cy, -cz)))
    emp = bpy.data.objects.new(k, None); bpy.context.scene.collection.objects.link(emp); emp.location = (cx, cy, cz)
    o.name = k + '__mesh'; o.parent = emp

# ---- 方向盘（能转）+ 仪表 + eye
sw = meta['steer']; scx, scy, scz = sw['c']; R = max(sw['size'][0], sw['size'][2] * .9) / 2 * .78
L2.BMS.clear()
C.steer_geo(lib.mat('c_black', '#232528', .6), lib.mat('i_dash', '#26282c', .7), R)
st, so = C.group('steer', loc=(scx, scy, scz), rot=(math.radians(-62), 0, 0), bevel=0)
st.parent = body_emp      # 敞篷车外面看得见方向盘：不放进 interior（interior 只在车内视角才显示）
L2.BMS.clear()
lib.box(scx, scy - .2, scz + .02, .2, .012, .07, lib.mat('i_gauge', '#7fe0ff', .2, 0, 1.4, lit=True), rz=0)    # 方向盘后面一小块发光仪表
inter, io = C.group('interior', bevel=0)
# 蜂窝格栅：在格栅那块上铺六边形细条（浅灰），射线打到车身表面再往外偏一点
if GB:
    from mathutils.bvhtree import BVHTree
    import parts2 as P2
    sh = bpy.data.objects['body__shell']; bmq = bmesh.new(); bmq.from_mesh(sh.data); bvh = BVHTree.FromBMesh(bmq); bmq.free()
    class _Q:
        # 格栅是个深洞：不按每个点打射线（会打到洞里不同深度、条子拉成长斜线），统一贴在开口上沿那条保险杠弧线往里 3 厘米的面上
        def end_y(self, zz, front=True, lat=0.0):
            h = bvh.ray_cast(Vector((lat, -5, GB[3] + .05)), Vector((0, 1, 0))); return (h[0].y if h[0] is not None else -1.95) + .03
    L2.BMS.clear()
    P2.hex_grille(_Q(), GB[0] + .1, GB[1] - .1, GB[2] + .07, GB[3] - .06, .03, lib.mat('c_hex', '#6c7177', .45), out=0, w=.007)
    hx, hxo = C.group('grille_hex', parent=body_emp, bevel=0)
eye = bpy.data.objects.new('eye', None); bpy.context.scene.collection.objects.link(eye)
eye.location = (scx, scy + .72, scz + .4)
# 统计 + 导出
def tris(objs_):
    dg = bpy.context.evaluated_depsgraph_get(); n = 0
    for ob in objs_:
        e = ob.evaluated_get(dg); m = e.to_mesh(); m.calc_loop_triangles(); n += len(m.loop_triangles); e.to_mesh_clear()
    return n
nb = tris([objs['lo_body']]) + tris(so) + (tris(hxo) if GB else 0); nw = tris([o for k, o in objs.items() if 'wheel' in k])
for m in list(bpy.data.materials):
    if m.users == 0 or m.name == 'bake': bpy.data.materials.remove(m)
fp = os.path.join(lib.ROOT, 'assets', 'cars', 'car_convert.glb')
kw = dict(filepath=fp, export_format='GLB', export_apply=True, export_extras=True, export_yup=True, export_texcoords=True, export_normals=True, use_selection=False, export_cameras=False, export_lights=False)
try: bpy.ops.export_scene.gltf(export_image_format='JPEG', export_image_quality=86, **kw)
except TypeError: bpy.ops.export_scene.gltf(**kw)
print(f'EXPORTED car_convert (tripo) body={nb} wheels={nw} size={os.path.getsize(fp) / 1e6:.2f}MB eye_gltf=({eye.location.x:.3f}, {eye.location.z:.3f}, {-eye.location.y:.3f})', flush=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WORK, 'sport_final.blend'))
