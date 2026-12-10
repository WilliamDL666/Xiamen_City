# 12-11真车门：复用原doors.py裁切实际车壳，只补缺少真门的四款。无新素材。
# blender -b -P tools/v2/bld/cars/doors_refine.py -- test=<输出目录> [car_van ...]
import bpy,sys,os,inspect
from mathutils import Vector
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE);sys.path.insert(0,os.path.dirname(HERE))
import doors as D
import lib
ROOT=lib.ROOT
D.SPEC.update({
 'car_van':dict(doors=D.coupe2(.29,1.31,.60,1.24,2.08,.54,front_off=.06),inner='#5c6168'),
 'car_pickup':dict(doors=D.sedan4(1.4,2.5,2.58,3.15,.56,1.23,1.82,2.0),inner='#55595f'),
 'car_mpv':dict(doors=D.sedan4(1.12,2.5,2.58,3.76,.40,1.12,1.80,2.15,c_top=3.76),inner='#b4a18b'),
 'car_convert':dict(doors=D.coupe2(1.3,2.68,.40,1.08,1.47,1.70,x1_top=2.65),inner='#3b3f42',side_min=.78),
})
# Tripo敞篷的座椅和外壳在同一网格，只取外侧，不能把座椅拆成车门。
src=inspect.getsource(D.process).replace("import_glb(fp)\n", "import_glb(fp)\n    side_min=sp.get('side_min',.25)\n").replace("s * f.calc_center_median().x > .25", "s * f.calc_center_median().x > side_min").replace("s * c.x > .25", "s * c.x > side_min").replace("    if inter: roof_liner", "    if inter and key!='car_convert': roof_liner")
exec(src,D.__dict__)
# 保留原Tripo车壳的逐面UV，拆门后外板继续使用原车漆贴图。
uv_faces={};old_faces=D.faces_world;old_mesh=D.mesh_from
keypos=lambda p:tuple(round(v,5) for v in p)
# 替换裁切函数里的取面函数，保留bmesh的loop UV（切面新点已由bisect插值）。
def remember_uv(ob,faces,bm):
 layer=bm.loops.layers.uv.active
 if layer:
  for f in faces:
   points=[ob.matrix_world@l.vert.co for l in f.loops];mat=ob.material_slots[f.material_index].material
   uv_faces[(mat.as_pointer(),tuple(sorted(keypos(p) for p in points)))]= {keypos(p):tuple(l[layer].uv) for p,l in zip(points,f.loops)}
 return old_faces(ob,faces)
src=src.replace('faces_world(ob, sel)', 'remember_uv(ob, sel, bm)').replace('faces_world(ob, isl)', 'remember_uv(ob, isl, bm)')
D.remember_uv=remember_uv;exec(src,D.__dict__)
def mesh_uv(name,mats,faces_by_mat,xform):
 bm=old_mesh(name,mats,faces_by_mat,xform);layer=bm.loops.layers.uv.verify()
 for f in bm.faces:
  mat=mats[f.material_index]
  if not mat:continue
  pts=[l.vert.co+xform for l in f.loops];uv=uv_faces.get((mat.as_pointer(),tuple(sorted(keypos(p) for p in pts))))
  if uv:
   for loop,p in zip(f.loops,pts):loop[layer].uv=uv[keypos(p)]
 return bm
D.mesh_from=mesh_uv
# 原眼位继续保留；本件不改已验收的驾驶相机。
D.fix_cam=lambda *a,**kw:None

def mpv_cabin():
 inter=bpy.data.objects.get('interior')
 if inter:return
 inter=bpy.data.objects.new('interior',None);bpy.context.scene.collection.objects.link(inter)
 def box(name,x,y,z,w,d,h,col):
  bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z));o=bpy.context.object;o.name=name;o.dimensions=(w,d,h);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.parent=inter;o.data.materials.append(D.get_mat(name.split('__')[-1],col));mod=o.modifiers.new('小圆角','BEVEL');mod.width=.025;mod.segments=2
  bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=mod.name)
 box('interior__i_floor',0,.4,.38,1.6,3.6,.06,'#373b3e')
 for y,xs in [(-.42,[-.43,.43]),(.65,[-.43,.43]),(1.65,[-.5,0,.5])]:
  for x in xs:box('interior__i_seat',x,y,.65,.43,.47,.15,'#b9aa94');box('interior__i_back',x,y+.21,.94,.43,.12,.55,'#b9aa94')
 box('interior__i_dash',0,-1.20,1.0,1.55,.28,.21,'#3c4245')
 for name in ['eye','cam_driver']:
  o=bpy.data.objects.get(name) or bpy.data.objects.new(name,None)
  if not o.users_collection:bpy.context.scene.collection.objects.link(o)
  o.location=(.43,-.53,1.36)

def run(key):
 uv_faces.clear();D.process(key,render=False)
 dst=(os.path.join(D.TEST,key+'.glb') if D.TEST else os.path.join(ROOT,'assets','cars',key+'.glb'))
 # 导出后重载，给MPV补驾驶舱，保证开门看得到座椅和地板。
 if key=='car_mpv':
  D.import_glb(dst);mpv_cabin();bpy.ops.export_scene.gltf(filepath=dst,export_format='GLB',export_apply=True,export_extras=True,export_yup=True,export_texcoords=True,export_normals=True,export_cameras=False,export_lights=False)
 print('REFINED',key,dst,flush=True)
if __name__=='__main__':
 keys=[a for a in lib.ARGS if a.startswith('car_')] or list(D.SPEC.keys())[1:]
 for key in keys:run(key)
