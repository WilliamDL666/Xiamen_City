# 出租车街车用的两档（生图建模 2026-11-30 降面数）：car_taxi.glb 是第一批玩家能开的车（1.25 万面、带内饰），街上车流原来只有这一档、多远都画它还投影。
# 这里减出 car_taxi_st.glb（近处，约 4000 面）和 car_taxi_lo.glb（远处，约 1200 面），都去掉内饰 / 方向盘 / eye；车灯、车窗这些小件不减（一减就碎）
# 用法：blender -b -P tools/v2/bld/cars/taxi_lo.py
import bpy, os
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
SRC = os.path.join(ROOT, 'assets', 'cars', 'car_taxi.glb')
for suf, target in (('_st', 4000), ('_lo', 1200)):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=SRC)
    def under(o, name):
        p = o
        while p:
            if p.name.split('.')[0] == name: return True
            p = p.parent
        return False
    for o in list(bpy.context.scene.objects):
        if under(o, 'interior') or under(o, 'eye') or under(o, 'steer'): bpy.data.objects.remove(o, do_unlink=True)
    obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    tri = lambda o: sum(len(p.vertices) - 2 for p in o.data.polygons)
    keep = lambda o: any(k in (o.active_material.name if o.active_material else '') for k in ('light', 'amber', 'sign', 'glass'))
    total = sum(tri(o) for o in obs); fixed = sum(tri(o) for o in obs if keep(o))
    r = min(1.0, max(.05, (target - fixed) / max(1, total - fixed)))
    for o in obs:
        if keep(o) or tri(o) < 40 or r >= .999: continue
        m = o.modifiers.new('dec', 'DECIMATE'); m.decimate_type = 'COLLAPSE'; m.ratio = r; m.use_collapse_triangulate = True
    out = os.path.join(ROOT, 'assets', 'cars', 'car_taxi' + suf + '.glb')
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_apply=True, export_extras=True, export_yup=True,
                              export_texcoords=False, export_normals=True, export_cameras=False, export_lights=False)
    dg = bpy.context.evaluated_depsgraph_get(); after = 0
    for o in obs:
        e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); after += len(me.loop_triangles); e.to_mesh_clear()
    print('TAXI', suf, total, '->', after, flush=True)
