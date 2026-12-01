# 居民楼低模：把 assets/bld/res_rXX*.glb 减面成 res_rXX*_lo.glb（城里 150 米外用）
# 用法：blender -b -P tools/v2/bld/make_lo.py [-- 目标面数比例，缺省按每栋 ≤ 3500 面]
# 做法：导入 → 每个网格物体加 Decimate（Collapse）→ 应用 → 原样导出（材质、extras 不变）
import bpy, os, glob, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
SRC = os.path.join(ROOT, 'assets', 'bld')
# 参数：-- [目标面数] [后缀]；远景版（生图建模 2026-11-30，300 米外用）：-- 1100 _lo2
ARGV = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
TARGET = float(ARGV[0]) if ARGV else 3500
SUF = ARGV[1] if len(ARGV) > 1 else '_lo'
files = [f for f in sorted(glob.glob(os.path.join(SRC, 'res_r0*.glb'))) if not f.endswith(('_lo.glb', '_lo2.glb'))]
for f in files:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=f)
    obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    tri = lambda o: sum(len(p.vertices) - 2 for p in o.data.polygons)
    total = sum(tri(o) for o in obs) or 1
    tgt = TARGET * (1.6 if os.path.basename(f).startswith(('res_r04', 'res_r05')) else 1.0)
    r = min(1.0, tgt / total)
    for o in obs:
        if r >= .999 or tri(o) < 60: continue
        m = o.modifiers.new('dec', 'DECIMATE'); m.decimate_type = 'COLLAPSE'; m.ratio = max(.08 if SUF == '_lo' else .03, r); m.use_collapse_triangulate = True
    bpy.ops.object.select_all(action='DESELECT')
    out = f[:-4] + SUF + '.glb'
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_apply=True, export_extras=True, export_yup=True,
                              export_texcoords=False, export_normals=True, export_cameras=False, export_lights=False)
    dg = bpy.context.evaluated_depsgraph_get(); after = 0
    for o in obs:
        e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); after += len(me.loop_triangles); e.to_mesh_clear()
    print('LO', os.path.basename(out), total, '->', after, flush=True)
