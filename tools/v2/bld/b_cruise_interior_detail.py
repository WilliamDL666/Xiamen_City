# 邮轮船内精修：通过本机 Blender MCP 执行，沿现有船坐标制作可复用陈设。
# 不重置用户文件；仅清理本脚本自己的模型集合。风格延续现有哑光邮轮。
import bpy,sys,os,math,json
ROOT='F:/ZUOPINJI/XiamenToyCity'
sys.path.insert(0,ROOT+'/tools/v2/bld')
import lib
from lib import box,cyl,sph,bar,bevel,mat
old=bpy.data.collections.get('邮轮精修')
if old:
 for o in list(old.all_objects):bpy.data.objects.remove(o,do_unlink=True)
 bpy.data.collections.remove(old)
collection=bpy.data.collections.new('邮轮精修');bpy.context.scene.collection.children.link(collection)
lib.MATS.clear();lib.BMS.clear();lib.BEV.clear()
wood=bevel(mat('detail_walnut','#73513b'),.018)
cream=bevel(mat('detail_cream','#e5d8bf'),.022)
fabric=bevel(mat('detail_fabric','#315267'),.055)
linen=bevel(mat('detail_linen','#f6f1e6'),.045)
gold=bevel(mat('detail_brass','#ad8c52',.38,.4),.008)
metal=bevel(mat('detail_metal','#a8b3b9',.35,.5),0)
leaf=bevel(mat('detail_leaf','#427558'),0)
red=bevel(mat('detail_velvet','#793d4a'),.045)
black=bevel(mat('detail_dark','#29323c'),.01)
glow=bevel(mat('detail_lamp','#ffe2ac',emit=.7,lit=True),0)
tea=bevel(mat('detail_tea','#985e2e'),0)
groups=[];blocks=[]
def mark(x,y,z,w,d,h):blocks.append(dict(x0=x-w/2,x1=x+w/2,y0=y-d/2,y1=y+d/2,z0=z,z1=z+h))
def finish(name):
 obs=lib.build(.015);p=bpy.data.objects.new(name,None);collection.objects.link(p)
 for o in obs:
  for c in list(o.users_collection):c.objects.unlink(o)
  collection.objects.link(o);o.parent=p
 groups.append(p)
def lamp(x,y,z):
 cyl(x,y,z,.18,.04,gold,16);cyl(x,y,z+.04,.025,.38,gold,10)
 cyl(x,y,z+.4,.22,.29,cream,20,r2=.15);cyl(x,y,z+.41,.14,.015,glow,16)
def plant(x,y,z,r=.38):
 cyl(x,y,z,r,.6,cream,16,r2=r*.8);cyl(x,y,z+.6,r*.7,.03,wood,12)
 for i in range(7):
  a=i*math.tau/7
  bar((x,y,z+.4),(x+math.cos(a)*r,y+math.sin(a)*r,z+1.2),.025,.025,leaf)
  sph(x+math.cos(a)*r*.7,y+math.sin(a)*r*.7,z+1.1,.25,leaf,12,sz=1.9)
def sofa(x,y,z,phi=0):
 def b(dx,dy,dz,w,d,h,m):
  xx=x+dx*math.cos(phi)-dy*math.sin(phi);yy=y+dx*math.sin(phi)+dy*math.cos(phi);box(xx,yy,z+dz,w,d,h,m,rz=phi)
 b(0,0,.1,2.8,1,.22,wood);b(0,.4,.3,2.8,.2,.85,fabric)
 for s in [-1,1]:b(s*1.35,0,.3,.2,1,.55,fabric)
 for i in [-1,0,1]:b(i*.8,-.05,.32,.77,.8,.22,fabric);b(i*.8,.27,.6,.74,.19,.46,fabric)
 b(-.9,.12,.63,.43,.2,.43,cream);b(.8,.1,.63,.43,.21,.43,linen)
 mark(x,y,z,3,1.2,1.2)
def chair_arms(x,y,z,phi=0,m=fabric):
 for s in [-1,1]:
  dx=s*.43;xx=x+dx*math.cos(phi);yy=y+dx*math.sin(phi)
  box(xx,yy,z+.65,.11,.82,.13,m,rz=phi)
  for a in [-.27,.27]:
   X=x+dx*math.cos(phi)-a*math.sin(phi);Y=y+dx*math.sin(phi)+a*math.cos(phi)
   cyl(X,Y,z+.05,.025,.6,metal,8)
def art(x,y,z,w=3):
 box(x,y,z,w,.12,1.65,wood);box(x,y-.075,z+.1,w-.2,.035,1.45,cream)
 # 原创几何海景装饰画，避免下载素材。
 box(x,y-.1,z+.15,w-.25,.02,.45,fabric)
 cyl(x+w*.27,y-.13,z+.85,.22,.035,gold,24,axis='Y')
def torus(x,y,z,R,r,m,n=40,sides=6):
 bm=lib.bm_of(m);vs=[]
 for i in range(n):
  a=i*math.tau/n
  for j in range(sides):
   b=j*math.tau/sides;vs.append(bm.verts.new((x+math.cos(a)*(R+r*math.cos(b)),y+math.sin(a)*(R+r*math.cos(b)),z+r*math.sin(b))))
 for i in range(n):
  for j in range(sides):bm.faces.new((vs[i*sides+j],vs[((i+1)%n)*sides+j],vs[((i+1)%n)*sides+(j+1)%sides],vs[i*sides+(j+1)%sides]))
def books(x,y,z):
 for i in range(3):box(x,y,z+i*.045,.33-i*.025,.24,.04,cream if i%2 else fabric,rz=i*.16)
def bouquet(x,y,z):
 cyl(x,y,z,.1,.25,linen,14,r2=.06)
 for i in range(5):
  a=i*math.tau/5;X=x+math.cos(a)*.16;Y=y+math.sin(a)*.16
  bar((x,y,z+.2),(X,Y,z+.57),.009,.009,leaf)
  sph(X,Y,z+.58,.06,linen if i%2 else red,10,sz=.8)
def tray(x,y,z):
 cyl(x,y,z,.29,.025,gold,18);bouquet(x-.1,y,z+.025)
 for i in [0,1]:
  cyl(x+.11+i*.1,y+.1,z+.025,.032,.12+i*.06,linen,10)
  sph(x+.11+i*.1,y+.1,z+.16+i*.06,.015,glow,8)
 books(x+.4,y,z)
def border(x0,x1,y0,y1,z):
 for y in [y0,y1]:box((x0+x1)/2,y,z,x1-x0,.45,.25,wood);box((x0+x1)/2,y+(.27 if y<0 else -.27),z+.04,x1-x0,.045,.04,glow)
 for x in [x0,x1]:box(x,(y0+y1)/2,z,.45,y1-y0,.25,wood);box(x+(.27 if x<0 else -.27),(y0+y1)/2,z+.04,.045,y1-y0,.04,glow)
def panels(z,high):
 for s in [-1,1]:
  y=s*12.56
  for x in range(-22,56,4):
   box(x,y,z+.3,.04,.08,high-.5,gold)
  box(15,y,z+.28,79,.10,.62,wood)
  box(15,y,z+high-.25,79,.16,.1,gold)

# 大堂：分区休息沙龙、前台设备、行李和绿植，留出中央及舷门通道。
z=14.08;panels(z,5.65)
border(-5.8,40.8,-12.4,12.4,z+5.15)
for R,h in [(2.1,4.35),(1.45,4.08),(.85,3.86)]:
 torus(10,0,z+h,R,.05,gold);torus(10,0,z+h-.07,R,.025,glow)
 for i in range(4):
  a=i*math.tau/4;bar((10+math.cos(a)*R,math.sin(a)*R,z+h),(10+math.cos(a)*R,math.sin(a)*R,z+5.5),.008,.008,metal)
for x in [-3,10,24,37]:
 for y in [-10.8,10.8]:cyl(x,y,z+5.34,.13,.035,glow,14)
for x in [-2,24]:
 for y in [-6,6]:
  sofa(x+1.5,y+(-1.8 if y>0 else 1.8),z,0 if y>0 else math.pi)
  box(x+1.5,y,z+.02,6,5,.025,cream)
  box(x+1.5,y,z+.025,5.6,4.6,.015,fabric)
  cyl(x+1.5,y,z+.1,.5,.4,wood,20);cyl(x+1.5,y,z+.5,.85,.08,cream,24)
  for a in [-.2,.2]:cyl(x+1.5+a,y,z+.59,.08,.13,linen,12)
  tray(x+1.5,y,z+.59)
for y in [5.2,8.6]:
 box(35.18,y,z+1.18,.12,.78,.48,black);box(35.1,y,z+1.25,.025,.65,.3,fabric)
 box(34.9,y,z+1.16,.4,.65,.025,metal);lamp(36.7,y,z+1.15)
# 背光接待墙与陈列壁龛，前台不再孤立摆在大白墙前。
box(40.7,7,z+.3,.12,8.5,3.8,wood)
box(40.58,7,z+.55,.05,7.8,3.3,gold)
box(40.52,7,z+.65,.035,7.5,3.1,cream)
for y in [3.8,10.2]:
 box(40.4,y,z+.7,.2,.9,2.8,wood)
 for h in [1,1.8,2.6]:box(40.0,y,z+h,.7,.85,.06,gold);lamp(39.9,y,z+h+.06)
for y in [4.5,7,9.5]:bouquet(35.6,y,z+1.18)
for x,y in [(-19,-10),(-3,10),(30,-10),(51,10)]:plant(x,y,z,.5)
for x,y in [(32,9.5),(32.6,9.4)]:
 box(x,y,z,.45,.28,.65,black);bar((x-.12,y,z+.65),(x-.12,y,z+1),.02,.02,metal)
for x in [1,19]:
 for y in [-6,6]:chair_arms(x+1,y,z,0 if y>0 else math.pi)
# 入口门厅与会客区分开，中央留6米通道，前台后方收口。
for y,d in [(-7.85,9.7),(7.85,9.7)]:
 box(-6,y,z,.22,d,5.5,cream);mark(-6,y,z,.22,d,5.5)
 for h in [.2,2.6,5.3]:box(-6.15,y,z+h,.07,d,.08,gold)
box(41,0,z,.24,25.4,5.5,cream);mark(41,0,z,.24,25.4,5.5)
finish('cruise_lobby_detail')

# 海景房：带分缝的床垫、被褥、软包床头、台灯、行李架、衣柜、沙发和阅读区。
z=20.08
border(8.3,27.7,-12.4,-2.35,z+2.55)
for x in [11,18,25]:
 for y in [-3.1,-11.8]:cyl(x,y,z+2.78,.09,.03,glow,12)
box(18.15,-8.45,z+.03,4.8,5.8,.025,fabric)
box(18.15,-8.45,z+.39,2.5,2.7,.16,wood)
box(18.15,-8.4,z+.55,2.4,2.6,.26,linen)
for i in range(9):box(17.04+i*.28,-9.83,z+.45,.26,.14,.95,fabric)
for x in [17.55,18.75]:
 box(x,-9.2,z+.78,.99,.67,.22,linen,rz=.04 if x<18 else -.04)
box(18.15,-7.8,z+.82,2.48,1.5,.12,fabric)
for y in [-8.4,-8.1,-7.8,-7.5]:box(18.15,y,z+.945,2.48,.018,.008,gold)
for x in [15.8,20.5]:
 lamp(x,-9.2,z+.65)
 for h in [.2,.4]:box(x,-8.77,z+h,.7,.025,.014,gold)
sofa(11,-9.6,z,0);cyl(12,-7.1,z,.12,.46,wood,16);cyl(12,-7.1,z+.46,.7,.055,cream,24);mark(12,-7.1,z,1.5,1.5,.6)
tray(12,-7.1,z+.52)
box(9.05,-7.6,z,1.15,2.5,2.6,wood);mark(9.05,-7.6,z,1.15,2.5,2.6)
for y in [-8.25,-7]:
 box(9.65,y,z+.1,.04,1.15,2.4,cream);bar((9.7,y+.35,z+1.05),(9.7,y+.35,z+1.35),.025,.025,gold)
box(26.4,-8.3,z+.82,1.5,3.8,.04,cream);lamp(26.4,-9.7,z+.86)
box(26.4,-7,z+.85,.06,1.2,.8,black);box(26.35,-7,z+.91,.025,1.05,.66,fabric)
for y in [-8.9,-8.4,-7.9]:box(26.3,y,z+.85,.45,.35,.035,linen)
books(26.3,-8.4,z+.9);bouquet(26.3,-6.5,z+.86)
# 卧室侧壁为胡桃木收纳和软包背景，不使用没有层次的白隔板。
for x in [14.12,24.38]:
 for j in range(9):box(x,-12.1+j*.73,z+.2,.025,.70,2.3,wood)
 for y in [-11,-7]:
  box(x,y,z+1.55,.12,.42,.6,gold);box(x+(.075 if x<20 else -.075),y,z+1.6,.035,.3,.5,glow)
for x in [17.3,21.4]:
 for j in range(7):cyl(x+j*.055,-12.32,z+.55,.055,2.23,fabric,10)
art(25,-12.51,z+1.05,2.6);plant(23.3,-11.6,z,.3)
# 卧室与休息、更衣区域分隔；门口至床边的通道保持敞开。
for x in [14,24.5]:
 box(x,-9.25,z,.18,6.9,2.85,cream);mark(x,-9.25,z,.18,6.9,2.85)
 box(x-.11,-9.25,z+.2,.035,6.9,.62,wood)
 for h in [.23,2.6]:box(x-.14,-9.25,z+h,.025,6.9,.05,gold)
# 玄关右侧的盥洗区域与卧室分开，入口留在侧边。
for yy,d in [(-5.3,1),(-2.55,.9)]:box(24.5,yy,z,.16,d,2.8,cream);mark(24.5,yy,z,.16,d,2.8)
box(27.3,-3,z,.8,1.25,.85,wood);mark(27.3,-3,z,.8,1.25,.85)
cyl(27.3,-3,z+.85,.31,.1,linen,20,r2=.36);cyl(27.3,-2.6,z+.95,.025,.25,metal,10)
box(27.75,-3,z+1.1,.035,1.2,1.2,metal);box(27.71,-3,z+1.08,.02,1.3,.035,glow)
box(27,-4.9,z+.01,1.7,1.5,.07,cream);mark(27,-4.9,z,1.7,1.5,.25)
for y in [-5.7,-4.1]:bar((26.2,y,z+.1),(26.2,y,z+2.4),.025,.025,metal)
box(26.2,-4.9,z+2.4,.04,1.6,.04,metal)
finish('cruise_cabin_detail')

# 餐厅：每张桌子的布巾、盘碟、杯具、花瓶，餐台的热食罩和托盘架。
z=26.08;panels(z,5.65)
box(35,0,z,.24,25.4,5.5,cream);mark(35,0,z,.24,25.4,5.5)
for y in [-9,9]:
 box(34.82,y,z+.1,.06,2.2,2.5,wood)
 box(34.76,y,z+1.5,.025,.5,.7,metal)
box(15.5,0,z+3.86,80,25.2,.14,cream);border(-24,55,-12.4,12.4,z+3.53)
for x in [-12,0,12,24,38,50]:
 for y in [-5,0,5]:cyl(x,y,z+3.82,.1,.025,glow,12)
for x in [-7,5,17,43]:
 for y in [-7.5,7.5]:
  cyl(x,y,z+.835,1.57,.025,linen,32)
  for s in [-1,1]:
   yy=y+s*.8
   cyl(x,yy,z+.87,.29,.035,cream,24);cyl(x,yy,z+.908,.22,.012,linen,24)
   cyl(x+.47,yy,z+.87,.085,.21,metal,16);cyl(x+.47,yy,z+1.08,.11,.025,metal,16)
   box(x-.45,yy,z+.87,.18,.35,.018,fabric,rz=.2)
   for xx in [-.36,.36]:bar((x+xx,yy-.12,z+.92),(x+xx,yy+.16,z+.92),.015,.015,metal)
   chair_arms(x,y+s*2.1,z,0 if s>0 else math.pi)
  cyl(x,y,z+.87,.09,.26,cream,12)
  for j in range(5):sph(x+math.cos(j)*.11,y+math.sin(j)*.11,z+1.2,.065,red,10)
  books(x-.6,y+.1,z+.87)
for i in range(8):
 y=-8.6+i*2.45
 for xx in [28.4,31.4]:cyl(xx,y,z+1.04,.025,.65,metal,8)
 box(30,y,z+1.7,3.4,1.8,.06,cream)
 for a in [-.5,0,.5]:sph(29.7+a,y,z+1.27,.13,cream if i%2 else leaf,10,sz=.5)
for x in [-15,50]:
 for y in [-10.7,10.7]:plant(x,y,z,.42)
# 两排中央餐位围出连续的中央过道，避免餐台前是一整块空地。
for x in [-8,4,16]:
 for y in [-3.5,3.5]:
  cyl(x,y,z,.16,.74,wood,12);cyl(x,y,z+.74,1.05,.06,cream,20);mark(x,y,z,2.1,2.1,.85)
  for dx,dy,phi in [(0,-1.45,0),(0,1.45,math.pi)]:
   xx,yy=x+dx,y+dy
   box(xx,yy,z+.36,.72,.72,.18,fabric,rz=phi)
   box(xx,yy+(.32 if dy>0 else -.32),z+.55,.72,.12,.65,fabric,rz=phi)
   chair_arms(xx,yy,z,phi);mark(xx,yy,z,.85,.85,1.2)
  for yy in [y-.5,y+.5]:
   cyl(x,yy,z+.81,.24,.025,linen,16);cyl(x+.36,yy,z+.81,.07,.16,metal,12)
  bouquet(x,y,z+.81)
finish('cruise_dining_detail')

# 剧院：软包扶手、排号灯、墙面声学分格和舞台台口，沿原座位位置制作。
z=32.08;panels(z,5.65)
for y,d in [(-7.4,10.4),(7.4,10.4)]:
 box(-8,y,z,.25,d,5.4,wood);mark(-8,y,z,.25,d,5.4)
 for h in [.3,3.4,5.1]:box(-8.16,y,z+h,.04,d,.055,gold)
border(-7,54,-12.4,12.4,z+5.1)
for x in [2,14,26,38]:
 for y in [-9,9]:
  box(x,y,z+4.5,3.5,1.25,.12,wood)
  box(x,y,z+4.45,3.3,.06,.04,glow)
for r in range(8):
 for y in [-8.2,-6.9,-5.6,-4.3,-3,3,4.3,5.6,6.9,8.2]:
  x=r*3.3+4;chair_arms(x,y,z,math.pi/2,red)
  box(x,y,z+.48,.65,.68,.12,red,rz=math.pi/2)
 for y in [-1.8,1.8]:box(r*3.3+4,y,z+.02,.14,.18,.03,glow)
for y in [-10.7,10.7]:
 box(46.5,y,z+.75,14,.55,4.7,wood);box(46.5,y,z+5.2,14,.7,.25,gold)
for j in range(18):
 a=j/17*math.pi
 sph(48,math.cos(a)*10.5,z+3.7+math.sin(a)*1.5,.15,glow,10)
box(40.2,0,z+.77,.07,20,.06,gold)
for y in [-9.5,9.5]:
 box(43,y,z+.8,.65,.8,1.5,black);cyl(43,y,z+1.05,.23,.04,metal,16,axis='X')
finish('cruise_theatre_detail')

# 仅导出本模型集合，按材质、区域合并后保持绘制预算。
bpy.ops.object.select_all(action='DESELECT')
for p in groups:
 p.select_set(True)
 for o in p.children:o.select_set(True)
path=ROOT+'/assets/bld/cruise_interior_detail.glb'
bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',use_selection=True,export_apply=True,export_extras=True,export_yup=True,export_cameras=False,export_lights=False)
with open(ROOT+'/assets/bld/cruise_interior_detail.json','w',encoding='utf-8') as f:json.dump({'obstacles':blocks,'groups':[p.name for p in groups]},f,ensure_ascii=False)
bpy.ops.wm.save_as_mainfile(filepath=ROOT+'/assets/bld/cruise_interior_detail.blend')
print('CRUISE_DETAIL_EXPORT',path,lib.tri_count(),'triangles',len(blocks),'obstacles')
