"""白鹭洲的原创白石小像。用 blender -b --factory-startup --python tools/v2/egret_figure.py 生成。
朝向 +Z、Y 竖直。参考 https://www.chinaqw.com/qx/2018/10-03/203968.shtml 的剪影。
"""
import math
from pathlib import Path

import bpy
import bmesh
from mathutils import Matrix, Vector


bpy.ops.wm.read_factory_settings(use_empty=True)
vertices, faces = [], []
pi, cos, sin = math.pi, math.cos, math.sin


def sample(keys, steps):
    """插值中心线及半径，首尾都取实点。"""
    rows = []
    for i in range(len(keys) - 1):
        span = [keys[min(len(keys)-1, max(0, k))] for k in range(i-1, i+3)]
        for j in range(steps):
            t = j / steps
            rows.append(tuple(b + .5*t*(c-a + t*(2*a-5*b+4*c-d + t*(-a+3*b-3*c+d)))
                              for a, b, c, d in zip(*span)))
    return [*rows, keys[-1]]


def surface(rows):
    n, m, base = len(rows[0]), len(rows), len(vertices)
    for ring in rows:
        vertices.extend([(2.25*x, -2.25*z, 2.25*y) for x, y, z in ring])
    for i in range(m-1):
        for j in range(n):
            a, b = base+i*n+j, base+i*n+(j+1) % n
            faces.append((a, b, b+n, a+n))
    faces.append(tuple(range(base+n-1, base-1, -1)))
    faces.append(tuple(range(base+n*(m-1), base+n*m)))


def body(keys, n=22, steps=3, fold=0):
    rows = []
    for x, y, z, w, d in sample(keys, steps):
        row = []
        for j in range(n):
            a = 2*pi*j/n
            k = 1 + fold*(sin(7*a+y*3.4)+.54*cos(5*a-y*2))
            row.append((x+cos(a)*k*w, y, z+sin(a)*k*d))
        rows.append(row)
    surface(rows)


def rope(keys, n=9, steps=3, thick=1):
    rings = []
    data = sample(keys, steps)
    path = [Vector(k[:3]) for k in data]
    for i, p in enumerate(path):
        r = max(.0008, data[i][3])
        t = (path[min(i+1,len(path)-1)]-path[max(0,i-1)]).normalized()
        if i == 0:
            u = Vector((1,0,0)) if abs(t.x)<.92 else Vector((0,0,1))
        u = (u - t.dot(u)*t).normalized()
        v = t.cross(u)
        rings.append([p+u*(r*cos(2*pi*j/n))+v*(r*thick*sin(2*pi*j/n)) for j in range(n)])
    surface(rings)


def oval(p, size, rotation=0, n=11):
    rows = []
    for j in range(9):
        a = (j/8-.5)*pi*.975
        rows.append([Vector(p)+Matrix.Rotation(rotation,3,'X') @
                     Vector((size[0]*cos(a)*cos(i*2*pi/n), size[1]*sin(a), size[2]*cos(a)*sin(i*2*pi/n)))
                     for i in range(n)])
    surface(rows)


# 顺着跪坐姿势铺在石上的长裙，背面的裙摆覆盖小腿，前方有两条隆起的褶线。
body([(0,-.043,-.012,.447,.728),(0,.031,-.005,.477,.751),
      (0,.135,.055,.461,.71),(0,.244,.124,.447,.623),
      (0,.35,.064,.41,.566),(0,.503,-.107,.384,.384),
      (0,.673,-.168,.29,.273),(0,.875,-.17,.218,.193)],
     n=44, steps=3, fold=.053)
for s in (-1,1):
    for j in range(3):
        rope([(s*(.101+.049*j),.72,-.036-.093*j,.004),
              (s*(.211+.069*j),.459,.338-.168*j,.023),
              (s*(.219+.096*j),.318,.569-.164*j,.025),
              (s*(.235+.088*j),.136,.658-.157*j,.018),
              (s*(.268+.109*j),.017,.642-.156*j,.009)], n=7)
    rope([(s*.315,.607,-.219,.023),(s*.418,.367,-.283,.063),
          (s*.487,.171,-.358,.055),(s*.462,.045,-.639,.016)], n=8)

# 披肩、交领衫和束带。
body([(0,.521,-.106,.342,.322),(0,.7,-.168,.283,.246),
      (.006,.822,-.182,.239,.208),(.014,1.036,-.136,.249,.204),
      (.011,1.192,-.091,.304,.24),(.006,1.34,-.057,.336,.241),
      (.006,1.403,-.031,.311,.201),(.01,1.456,-.022,.158,.114),
      (.026,1.553,.04,.112,.105),(.043,1.682,.083,.103,.105)], n=27)
body([(0,.695,-.174,.286,.259),(0,.723,-.169,.304,.269),
      (0,.786,-.182,.285,.231),(0,.807,-.177,.244,.215)], steps=2)
rope([(-.118,1.475,.009,.018),(-.132,1.39,.143,.037),
      (-.012,1.253,.159,.033),(.153,1.096,.047,.024),(.237,.935,-.123,.002)])
rope([(.187,1.425,.03,.01),(.109,1.348,.174,.029),
      (.012,1.267,.159,.02),(-.076,1.21,.123,.006)])

# 低头侧身，眼睑、鼻、唇仅用浅浮雕。
body([(.048,1.488,.248,.034,.022),(.045,1.511,.216,.09,.093),
      (.042,1.566,.153,.164,.17),(.042,1.655,.144,.18,.217),
      (.038,1.76,.119,.186,.219),(.04,1.862,.109,.139,.132),
      (.035,1.904,.083,.055,.061)],n=24)
rope([(.027,1.698,.35,.014),(.026,1.643,.36,.017),
      (.018,1.588,.367,.023),(.024,1.579,.337,.011)],n=9)
for s in (-1,1):
    rope([(.032+s*.035,1.646,.355,.003),(.032+s*.079,1.638,.339,.009),
          (.032+s*.121,1.654,.309,.003)],n=6,steps=2)
    rope([(.032+s*.038,1.685,.354,.003),(.032+s*.081,1.695,.341,.011),
          (.032+s*.139,1.69,.302,.003)],n=6,steps=2)
    oval((.044+s*.166,1.63,.098),(.029,.065,.043),.31,8)
rope([(-.012,1.559,.312,.003),(.029,1.55,.329,.009),(.075,1.557,.31,.003)],n=7)
# 云鬓和垂落至裙摆的发束，额头两侧留空。
body([(.049,1.484,.018,.163,.133),(.044,1.607,.027,.188,.178),
      (.045,1.742,.074,.203,.181),(.042,1.828,.116,.203,.208),
      (.036,1.927,.096,.145,.13),(.045,1.961,.099,.041,.04)],n=24)
for side in (-1,1):
    for j in range(4):
        s=side
        rope([(.04+s*.026,1.842+j*.025,.316-j*.045,.011),
              (.04+s*.155,1.802+j*.019,.279-.035*j,.031),
              (.04+s*(.189+.006*j),1.71,.17-.065*j,.029),
              (.04+s*.181,1.542,.064-.057*j,.031),
              (.068+s*.153,1.422,-.141-.048*j,.018)],n=7,steps=2)
for j in range(9):
    v=(j-4)/4
    rope([(.053+v*.137,1.816,-.019,.055),(.073+v*.166,1.59,-.138,.063),
          (.133+v*.163,1.355,-.256,.057),(.12+v*.142,1.032,-.35,.06),
          (.193+v*.145,.72,-.403,.051),(.153+v*.162,.587-.04*cos(5*v),-.435,.042),
          (.118+v*.198,.442+.094*cos(7*v),-.474,.005)],n=8,steps=3)

# 左肘向前弯、手背靠近脸颊；右臂绕到脑后。白鹭落在空出的右肩上。
rope([(.229,1.374,-.04,.089),(.31,1.331,-.018,.127),(.35,1.171,.132,.097),
      (.371,1.061,.267,.073),(.351,1.08,.325,.076),(.277,1.246,.333,.089),
      (.217,1.477,.265,.052),(.201,1.537,.211,.062),(.204,1.584,.178,.042)],n=13)
rope([(-.21,1.34,-.042,.122),(-.315,1.341,-.085,.106),(-.4,1.337,-.216,.092),
      (-.409,1.422,-.35,.076),(-.342,1.541,-.404,.082),(-.137,1.631,-.274,.053),
      (-.056,1.641,-.145,.065),(-.021,1.626,-.133,.043)],n=13)
for k in range(4):
    rope([(.222-k*.015,1.547,.194,.014),(.211-k*.019,1.613,.192+.024*k,.016),
          (.211-k*.02,1.658-k*.008,.167+.028*k,.01)],n=6,steps=2)
    rope([(-.109,1.625-.018*k,-.193,.015),(-.045,1.653-.02*k,-.159,.018),
          (.009,1.666-.03*k,-.144,.01)],n=6,steps=2)
for s in (-1,1):
    rope([(.24*s,1.355,-.014,.08),(.307*s,1.319,-.015*s,.133),
          (.34*s,1.226 if s>0 else 1.331,.096 if s>0 else -.165,.117)],n=11)

# 小白鹭：细喙，收翅，弧形颈。腿落在披肩上。
for s in (-1,1):
    rope([(-.279+s*.039,1.387,-.027,.014),(-.289+s*.045,1.505,-.025,.012),
          (-.256+s*.036,1.577,-.027,.018)],n=6,steps=2)
    oval((-.269+s*.062,1.549,-.077),(.05,.068,.186),-.305,9)
    for i in range(3):
        rope([(-.262+s*.054,1.593,.013,.024),(-.289+s*.071,1.579-i*.024,-.082,.02),
              (-.27+s*.033,1.476-i*.012,-.251+.017*i,.003)],n=6,steps=2)
oval((-.259,1.576,-.053),(.091,.094,.162),-.292,13)
rope([(-.27,1.568,.016,.078),(-.287,1.647,.081,.05),
      (-.371,1.722,.045,.028),(-.428,1.81,.028,.025),
      (-.44,1.856,.098,.029)],n=9)
oval((-.44,1.857,.109),(.043,.041,.059),.18,10)
rope([(-.44,1.855,.131,.016),(-.467,1.851,.201,.01),(-.516,1.839,.301,.0015)],n=7,steps=2)

mesh = bpy.data.meshes.new('晨鹭 · 白石')
mesh.from_pydata(vertices, [], faces)
mesh.validate()
bm = bmesh.new()
bm.from_mesh(mesh)
bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
bmesh.ops.triangulate(bm, faces=list(bm.faces))
bm.to_mesh(mesh)
bm.free()
for face in mesh.polygons:
    face.use_smooth = True
# 只烘局部遮挡，避免眼睑、衣褶在城市漫射光里融成平白一片。法线/色阶随曲面连续变化。
from mathutils.bvhtree import BVHTree
mesh.update()
tree = BVHTree.FromPolygons(vertices, [tuple(poly.vertices) for poly in mesh.polygons], all_triangles=True)
coat = mesh.color_attributes.new(name="COLOR_0",type='BYTE_COLOR',domain='POINT')
mesh.color_attributes.active_color = coat
occlusion = []
for p in mesh.vertices:
    n=p.normal.copy()
    u=n.orthogonal().normalized()
    v=n.cross(u)
    start=p.co+n*.006
    ao=0
    for i in range(23):
        d=(i+.5)/23
        angle=i*2.399963
        rd=n*math.sqrt(d)+(u*cos(angle)+v*sin(angle))*math.sqrt(1-d)
        hit=tree.ray_cast(start,rd,.63)[3]
        if hit is not None:
            ao+=1-hit/.63
    occlusion.append(max(.18,1-ao/25))
links=[[] for p in mesh.vertices]
for link in mesh.edges:
    i,j=link.vertices
    links[i].append(j); links[j].append(i)
for p in mesh.vertices:
    k=p.index
    neighbors=links[k]
    val=.49*occlusion[k]+.51*sum(occlusion[j] for j in neighbors)/max(1,len(neighbors))
    x,z,y = p.co / 2.25
    if y>1.48 and z>.001 and abs(x)<.251:
        val*=.82
    if 1.622<y<1.659 and .296< -z <.376 and abs(x-.035)>.036:
        val*=.58
    if x<-.287 and y>1.642:
        val=min(1,val*1.21)
    coat.data[k].color=(val*.982,val*.95,min(1,val*.935+(1-val)*.076),1)
sculpt = bpy.data.objects.new('白鹭洲 · 晨鹭', mesh)
bpy.context.collection.objects.link(sculpt)
stone = bpy.data.materials.new('温白花岗石')
stone.diffuse_color=(.945,.862,.762,1)
sculpt.data.materials.append(stone)
path = Path(__file__).resolve().parents[2] / 'assets' / 'xmmarks' / 'dawn_egret.glb'
bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', export_yup=True,
                          export_vertex_color='ACTIVE', export_texcoords=False, export_animations=False)
print('导出',len(mesh.polygons),'面',path)
