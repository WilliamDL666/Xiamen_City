# 车内饰贴图材质 + 按面投影 UV（生图建模 2026-12-03，奔驰豪华内饰）—— c6_benz.py 建模、doors.py 拆门后导出前都要调 apply_uvs()
# 材质自定义属性（导出成 glTF extras，doors.py 重新导入还在）：
#   uvm='fit'  整张图铺满这个物体自己的包围盒（屏幕：一块屏一种材质），朝驾驶员那面（+Y）左右翻过来，图正着看
#   uvm='tile' 按世界坐标平铺，uvs = 一张图对应多少米（木纹、真皮菱格）
# 贴图同时接到 Emission Color：
#   普通内饰（i_ 开头）发光强度 0.01 → 游戏里车内补光（drive.js cabinLight：emissive = 自身颜色）乘的是贴图，不会把木纹、菱格洗成一片白；
#   屏幕（lit=1、名字带 screen）发光强度 1 → garage.js 给 lit 材质 emissive = 颜色（白）× 贴图，屏幕画面自己亮
import os, bpy, bmesh
from mathutils import Vector
TEX = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tex')


def tex_mat(name, img, rough=.6, metal=0.0, lit=False, uvm='tile', uvs=.25):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name)
    try: m.use_nodes = True
    except Exception: pass
    nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    im = bpy.data.images.load(os.path.join(TEX, img), check_existing=True)
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = im
    nt.links.new(t.outputs['Color'], b.inputs['Base Color']); nt.links.new(t.outputs['Color'], b.inputs['Emission Color'])
    b.inputs['Emission Strength'].default_value = 1.0 if lit else .01
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    m['toy'] = 1; m['uvm'] = uvm; m['uvs'] = uvs
    if lit: m['lit'] = 1
    return m


def apply_uvs():
    """给用了 uvm 材质的物体算 UV：每个面按法线最大的那个轴投影"""
    n = 0
    for ob in bpy.data.objects:
        if ob.type != 'MESH': continue
        mats = [sl.material for sl in ob.material_slots]
        if not any(m is not None and m.get('uvm') for m in mats): continue
        me = ob.data; bm = bmesh.new(); bm.from_mesh(me)
        uv = bm.loops.layers.uv.verify()
        M = ob.matrix_world; P = {v: M @ v.co for v in bm.verts}
        xs = [p.x for p in P.values()]; ys = [p.y for p in P.values()]; zs = [p.z for p in P.values()]
        lo = Vector((min(xs), min(ys), min(zs))); sz = Vector((max(max(xs) - lo.x, 1e-4), max(max(ys) - lo.y, 1e-4), max(max(zs) - lo.z, 1e-4)))
        for f in bm.faces:
            m = mats[f.material_index] if f.material_index < len(mats) else None
            if m is None or not m.get('uvm'): continue
            nw = (M.to_3x3() @ f.normal); ax = max(range(3), key=lambda i: abs(nw[i]))
            for l in f.loops:
                p = P[l.vert]
                if m['uvm'] == 'fit':      # 屏幕：朝 ±Y 的面用 (x, z)，驾驶员朝 −Y 看、右手边是 −X，所以 u 从 +X 往 −X 走
                    if ax == 1: u, v = (lo.x + sz.x - p.x) / sz.x, (p.z - lo.z) / sz.z
                    elif ax == 0: u, v = (p.y - lo.y) / sz.y, (p.z - lo.z) / sz.z
                    else: u, v = (lo.x + sz.x - p.x) / sz.x, (p.y - lo.y) / sz.y
                else:
                    s = float(m.get('uvs', .25)); a, b = [(1, 2), (0, 2), (0, 1)][ax]
                    u, v = p[a] / s, p[b] / s
                l[uv].uv = (u, v)
        bm.to_mesh(me); bm.free(); n += 1
    return n
