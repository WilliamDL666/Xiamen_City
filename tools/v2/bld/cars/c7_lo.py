# 街车两档（生图建模 2026-12-13，第①批精修）：照 taxi_lo.py，把精修车模减成街上车流用的两档
#   <key>_st.glb 近处约 4500 面、<key>_lo.glb 远处约 1500 面（上限 2000）；都去掉内饰 / 方向盘 / 机位 / 门内衬，车灯、车窗不减（一减就碎）
# 用法：blender -b -P tools/v2/bld/cars/c7_lo.py -- car_ev_ride car_hatch car_mpv
import bpy, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
import lib
ROOT = lib.ROOT
DROP = ('interior', 'eye', 'steer', 'cam_driver')


def under(o, names):
    p = o
    while p:
        if p.name.split('.')[0] in names: return True
        p = p.parent
    return False


for key in [a for a in lib.ARGS if a.startswith(('car_', 'truck_'))]:
    src = os.path.join(ROOT, 'assets', 'cars', key + '.glb')
    for suf, target in (('_st', 4500), ('_lo', 1500)):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=src)
        for o in list(bpy.context.scene.objects):
            mn = o.active_material.name if o.type == 'MESH' and o.active_material else ''
            if under(o, DROP) or mn.startswith('i_') or 'jamb' in o.name: bpy.data.objects.remove(o, do_unlink=True)
        obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
        tri = lambda o: sum(len(p.vertices) - 2 for p in o.data.polygons)
        keep = lambda o: any(k in (o.active_material.name if o.active_material else '') for k in ('light', 'glass', 'lamp', 'tail'))
        if suf == '_lo':   # 远处：小件（把手、门缝、雨刮、透镜）直接不要
            for o in list(obs):
                if tri(o) < 60 and not keep(o): bpy.data.objects.remove(o, do_unlink=True)
            obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
        total = sum(tri(o) for o in obs); fixed = sum(tri(o) for o in obs if keep(o))
        r = min(1.0, max(.04, (target - fixed) / max(1, total - fixed)))
        for o in obs:
            if keep(o) or tri(o) < 40 or r >= .999: continue
            m = o.modifiers.new('dec', 'DECIMATE'); m.decimate_type = 'COLLAPSE'; m.ratio = r; m.use_collapse_triangulate = True
        out = os.path.join(ROOT, 'assets', 'cars', key + suf + '.glb')
        bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_apply=True, export_extras=True, export_yup=True,
                                  export_texcoords=False, export_normals=True, export_cameras=False, export_lights=False)
        dg = bpy.context.evaluated_depsgraph_get(); after = 0
        for o in obs:
            e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); after += len(me.loop_triangles); e.to_mesh_clear()
        print('LO', key, suf, total, '->', after, flush=True)
