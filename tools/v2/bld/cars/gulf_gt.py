"""银湾 GT。Blender 5.3 在独立场景执行，+X 左舵，-Y 车头，坐标单位米。
blender -b --factory-startup -P gulf_gt.py
输出 raw/gt997，验证后部署到 assets/cars/car_gulf_gt.glb。"""
import bpy, math, json, os
from math import pi, sin, cos, sqrt, exp
from mathutils import Vector, Euler
from pathlib import Path
root=Path(__file__).resolve().parents[4]
out=root/'raw/gt997'
out.mkdir(exist_ok=True,parents=True)
sc=bpy.context.scene
assert bpy.app.background or (sc.name=='XM_GT996' and not bpy.data.filepath or sc.name=='XM_GT996' and Path(bpy.data.filepath).parent in (out,root/'raw/gt996'))
for o in list(sc.objects):
    assert o.name in ('Camera','Cube','Light') or o.get('gulf_build'),o.name
for o in list(sc.objects): bpy.data.objects.remove(o,do_unlink=True)
for db in (bpy.data.meshes,bpy.data.materials,bpy.data.lights,bpy.data.cameras,bpy.data.collections):
    for it in list(db):
        if not it.users or (db==bpy.data.collections and it.name.startswith('COL_GT')):db.remove(it)
def enum(t,n,value):
    return next(i.identifier for i in t.bl_rna.properties[n].enum_items if i.identifier.lower()==value.lower())
def collection(name):
    c=bpy.data.collections.new('COL_GT_'+name)
    sc.collection.children.link(c)
    return c
geo=collection('Coachwork')
stage=collection('Studio')
def create(n,loc=(0,0,0),data=None,col=geo):
    o=bpy.data.objects.new(n,data)
    o['gulf_build']=True
    col.objects.link(o)
    o.location=loc
    if not data:o.empty_display_size=.055
    return o
B=create('body')
I=create('interior')
S=create('steer',(.377,-.035,.727))
S.parent=I
create('cam_driver',(.373,.41,1.005))
create('eye',(.373,.41,1.005))
sides=[1,-1]
D={s:create('door_'+('fl' if s==1 else 'fr'),(s*.869,-.487,.57)) for s in sides}
wheels=[-1.305,1.405]
W={(s,y):create('wheel-'+('front' if y<0 else 'back')+'-'+('left' if s==1 else 'right'),(s*.814,y,.35)) for s in sides for y in wheels}
mats={}
def mat(name,hex,met=.0,rough=.38,coat=.0,glass=False,emit=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    c=tuple((int(hex[i:i+2],16)/255)**2.2 for i in (0,2,4))
    a=.88 if glass else 1
    for k,v in {'Base Color':(*c,1),'Alpha':a,'Metallic':met,'Roughness':rough,'Coat Weight':coat,'Coat Roughness':.115,'Emission Strength':emit,'Emission Color':(*c,1)}.items():
        if b.inputs.get(k):b.inputs[k].default_value=v
    if glass:m['glass']=True
    if emit:m['lit']=True
    m.diffuse_color=(*c,a)
    mats[name]=m
    return m
paint=mat('c_body','bfc9d9',.74,.245,.88)
black=mat('c_black','171c27',.28,.34)
rubber=mat('c_tire','11141b',.03,.59)
floor=mat('c_under','10111a',.08,.52)
trim=mat('c_trim','444e60',.8,.27,.35)
steel=mat('c_chrome','bdcad7',.87,.23)
smoke=mat('c_glass','1c2c44',.68,.19,.18,True)
crystal=mat('c_lamphouse','263550',.62,.16,.9)
head=mat('c_headlight','e0f3ff',.2,.16,.4,False,3.2)
tail=mat('c_taillight','ed2535',.28,.19,.38,False,1.15)
rim=mat('c_rim','929aaa',.86,.235,.55)
red=mat('c_caliper','ed2624',.48,.28)
hide=mat('i_seat','613d36',.03,.62)
dark=mat('i_dash','1d2331',.08,.52)
line=mat('i_metal','b4af9e',.76,.24)
screen=mat('i_screen','4895b6',.11,.26,.45,False,.65)
bins={}
def mesh(p,m,v,polys,smooth=False,flip=False):
    V,F,N=bins.setdefault((p,m),([],[],[]))
    offset=len(V)
    V.extend([tuple(q) for q in v])
    for f in polys:
        F.append(tuple(offset+i for i in (f[::-1] if flip else f)))
        N.append(smooth)
def grid(p,m,rows,smooth=True,flip=False,loop=False):
    a,b=len(rows),len(rows[0])
    assert a>1 and b>1 and all(len(r)==b for r in rows)
    mesh(p,m,[v for r in rows for v in r],[(i*b+j,i*b+(j+1)%b,(i+1)*b+(j+1)%b,(i+1)*b+j) for i in range(a-1) for j in range(b if loop else b-1)],smooth,flip)
def face(p,m,verts,rev=False):
    mesh(p,m,verts,[tuple(range(len(verts)))],False,rev)
def box(p,m,c,d,ang=(0,0,0)):
    r=Euler(ang).to_matrix()
    vs=[Vector(c)+r@Vector((i*d[0]/2,j*d[1]/2,k*d[2]/2)) for k in [-1,1] for j in [-1,1] for i in [-1,1]]
    mesh(p,m,vs,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(3,2,6,7),(1,3,7,5),(2,0,4,6)])
def seq(a,b,n):
    return [a+(b-a)*i/n for i in range(n+1)]
def mix(a,b,t):return a+(b-a)*t
def curve(table,x):
    if x<=table[0][0]:return table[0][1]
    if x>=table[-1][0]:return table[-1][1]
    i=next(i for i in range(len(table)-1) if table[i+1][0]>=x)
    x0,v0=table[i];x1,v1=table[i+1];h=x1-x0;t=(x-x0)/h
    def slope(k):
        a,u=table[max(k-1,0)];b,v=table[min(k+1,len(table)-1)]
        if k>0 and k+1<len(table) and (v-table[k][1])*(table[k][1]-u)<=0:return 0
        return (v-u)/(b-a)
    return mix(v0,v1,t*t*(3-2*t))+t*(1-t)*h*((1-t)*slope(i)-t*slope(i+1))
def ring(c,u,v,r,n):
    return [Vector(c)+r*(cos(i*2*pi/n)*u+sin(i*2*pi/n)*v) for i in range(n)]
X=Vector((1,0,0));Y=Vector((0,1,0));Z=Vector((0,0,1))
def tube(p,m,pts,r=.005,n=6):
    path=[Vector(q) for q in pts]
    rows=[];last=None
    for i,q in enumerate(path):
        t=(path[min(len(path)-1,i+1)]-path[max(0,i-1)]).normalized()
        if last is None:last=Z if abs(t.z)<.91 else X
        u=(last-t*last.dot(t)).normalized()
        rows.append(ring(q,u,t.cross(u),r,n));last=u
    grid(p,m,rows,True,False,True)
    face(p,m,rows[0],True);face(p,m,rows[-1])
def oval(p,m,c,r,steps=14,k=7):
    # 隐藏极点用端面封口。
    rows=[[Vector(c)+Vector((r[0]*cos(t)*cos(a),r[1]*cos(t)*sin(a),r[2]*sin(t))) for a in seq(0,2*pi,steps)[:-1]] for t in seq(-1.48,1.48,k)]
    grid(p,m,rows,True,False,True)
    face(p,m,rows[0],True);face(p,m,rows[-1])
def render_meshes():
    for (p,m),(vs,fs,ns) in bins.items():
        parent=p.location.copy()
        if p.parent:parent+=p.parent.location
        name='GT_'+p.name+'_'+m.name
        me=bpy.data.meshes.new(name)
        me.from_pydata([Vector(v)-parent for v in vs],[],fs)
        me.materials.append(m)
        me.polygons.foreach_set('use_smooth',ns)
        me.update()
        o=create(name,data=me)
        o.parent=p

# 按纵向站位放样。翼子板肩线、引擎盖和轮拱独立，避免低车鼻拉高到轮胎顶部。
nose,end=-2.255,2.206
a0,a1=-.545,1.545
df,db=-.487,.925
width=[(nose,.858),(-2.10,.929),(-1.45,.977),(-1.16,.975),(-.54,.917),(.04,.903),(.6,.923),(1.38,.987),(1.68,.98),(2.08,.954),(end,.901)]
deck=[(nose,.465),(-2.16,.514),(-1.85,.600),(-1.35,.690),(-.85,.759),(a0,.797),(.4,.823),(a1,.885),(1.85,.867),(end,.831)]
shoulder=[(nose,.445),(-2.10,.577),(-1.87,.701),(-1.46,.813),(-1.22,.818),(-.87,.799),(-.54,.775),(-.05,.768),(.54,.802),(1.185,.903),(1.45,.927),(1.83,.896),(end,.848)]
def w(y):return curve(width,y)
def belt(y):return curve(shoulder,y)
def bend(x,y):
    return y+(.158*(abs(x)/.92)**2+.058*(abs(x)/.92)**5)*max(0,(-y-1.795)/.46)**1.47-.098*(x/.94)**2*max(0,(y-1.72)/.486)**2
def top(x,y):
    t=abs(x)/w(y)
    c=curve(deck,y)
    h=mix(c,belt(y),t**2*(3-2*t))
    hood=sin(pi*min(1,max(0,(y-nose)/(a0-nose))))**.68
    h+=hood*(.015*exp(-((t-.26)/.17)**2)-.023*exp(-((t-.556)/.11)**2)+.018*exp(-((t-.865)/.09)**2))
    return h
def deckpt(x,y,r=0):return (x,bend(x,y),top(x,y)+r)
ys=seq(nose,end,70)+[df,db,a0,a1]
for ax in wheels:ys+=[ax+.381*cos(t) for t in seq(0,pi,32)]
ys=sorted(set(round(y,6) for y in ys if all(abs(y-k)>.004 or y==k for k in [a0,a1,df,db])))
def bottom(y):
    dy=min(abs(y-ax) for ax in wheels)
    if dy<=.381001:return .35+sqrt(max(0,.381**2-dy*dy))
    return max(.181,.35-5.1*(dy-.381))
def cheek(y,z):
    topz=belt(y)
    v=min(1,max(0,(topz-z)/max(.02,topz-.18)))
    flare=exp(-((min(abs(y-ax) for ax in wheels))/.485)**4)
    waist=exp(-((y-.012)/.823)**4)
    bevel=curve([(0,0),(.10,.009),(.2,-.012),(.48,-.024),(.70,-.046),(.81,-.031),(.90,.008),(1,0)],v)
    return w(y)+curve([(0,-.026),(.055,-.009),(.125,.002),(.205,-.004),(.33,-.018),(.59,-.042),(.82,-.067),(.915,-.054),(1,-.041)],v)*(1-.65*flare)+waist*bevel
def side(s,y,z,r=0):
    x=s*(cheek(y,z)+r)
    return (x,bend(x,y),z)
def lip(y):return .825*w(y)
def endx(y):return cheek(y,belt(y))
for s in sides:
    for start,stop in [(nose,a0),(a1,end)]:
        yy=[v for v in ys if start<=v<=stop]
        grid(B,paint,[[deckpt(s*t*lip(y),y) for t in seq(0,1,18)] for y in yy],flip=s<0)
    for start,stop,p in [(nose,df,B),(df,db,D[s]),(db,end,B)]:
        yy=[v for v in ys if start<=v<=stop]
        grid(p,paint,[[deckpt(s*mix(lip(y),endx(y),t),y) if t<1 else side(s,y,belt(y)) for t in seq(0,1,6)] for y in yy],flip=s<0)
        def profile(y):
            return [side(s,y,mix(belt(y),bottom(y),v)) for v in [0,.033,.06,.105,.155,.205,.28,.4,.55,.67,.70,.765,.815,.898,.916,1]]
        grid(p,paint,[profile(y) for y in yy],flip=s<0)
        grid(p,black,[[side(s,y,bottom(y)),(s*.60,bend(cheek(y,bottom(y)),y),bottom(y)-.035)] for y in yy],flip=s<0)
    for ax in wheels:
        path=[ax+.381*cos(t) for t in seq(pi,0,33)]
        grid(B,black,[[side(s,y,bottom(y),-.004),(s*.63,y,bottom(y)-.012),(s*.619,y,.24)] for y in path],flip=s<0)
        tube(B,paint,[side(s,y,bottom(y)+.003,.001) for y in path],.008,7)
    for y in (df,db):
        tube(D[s],black,[side(s,y,z,.002) for z in seq(.213,belt(y),15)]+[deckpt(s*x,y,.002) for x in seq(endx(y)-.015,lip(y),4)],.0035)
    # 下沿收腰、外翻的石墨黑侧裙和银色刀锋。
    yy=seq(-.895,.995,22)
    grid(B,black,[[(s*(w(y)+dx),y,z) for dx,z in [(-.125,.189),(-.027,.187),(.013,.156),(.01,.124),(-.23,.137)]] for y in yy],False,s<0)
    tube(B,steel,[(s*(w(y)+.011),y,.153) for y in yy],.0045)
    tube(D[s],black,[side(s,y,.228,.003) for y in seq(df,db,15)],.004)
    tube(B,trim,[deckpt(s*(.439+.135*(y+1.38)),y,.002) for y in seq(-2.21,a0,24)],.0020)
box(B,floor,(0,0,.155),(1.33,4.235,.046))
# 座舱。弧面前挡、窄 A 柱、后倾 B 柱和独立无框玻璃。
cabin=[(a0,curve(deck,a0)),(-.385,.91),(-.07,1.132),(.107,1.190),(.32,1.220),(.616,1.218),(.8,1.191),(1.07,1.107),(1.33,.998),(a1,curve(deck,a1))]
def crown(y,t):
    f=sin(pi*max(0,min(1,(y-a0)/(a1-a0))))
    x=t*(lip(y)-.142*f**.74)
    h=curve(cabin,y)-curve(deck,y)
    z=top(lip(y)*t,y)+h*(1-.078*t*t-.044*t**8)
    return Vector((x,y,z))
def cabside(s,y,t,push=0):
    b=Vector(deckpt(s*lip(y),y))
    c=crown(y,s)
    p=b.lerp(c,t)
    p.x+=s*(.023*sin(pi*t)*min(1,(c.z-b.z)/.17)+push)
    return p
for s in sides:
    for start,stop,m in [(a0,-.017,smoke),(-.017,.819,paint),(.819,a1,smoke)]:
        yy=seq(start,stop,16)
        grid(B,m,[[crown(y,s*t) for t in seq(0,.94,14)] for y in yy],flip=s<0)
        grid(B,paint,[[crown(y,s*t) for t in seq(.94,1,4)] for y in yy],flip=s<0)
    for start,stop,m,p in [(a0+.0005,df,paint,B),(df,.88,smoke,D[s]),(.88,.928,black,B),(.928,1.116,smoke,B),(1.116,a1-.0005,paint,B)]:
        yy=seq(start,stop,30)
        def pos(y,t):
            a=(y-start)/(stop-start)
            slant=max(0,min(1,(y-.48)/.4))*min(1,max(0,(1.4-y)/.36))
            return cabside(s,y-.196*t*slant,t)
        grid(p,m,[[pos(y,t) for t in seq(1,0,7)] for y in yy],flip=s<0)
        if m==smoke:
            tube(p,black,[pos(y,.99) for y in yy],.012)
            tube(p,black,[pos(y,.012) for y in yy],.011)
    tube(B,black,[crown(y,s*.94) for y in seq(a0,-.017,16)],.009)
    tube(B,paint,[crown(y,s) for y in seq(a0,.55,22)],.014)
    tube(B,black,[deckpt(s*x,a0,.003) for x in seq(.005,lip(a0),20)],.01)
    tube(B,black,[crown(y,s*t) for y in [-.017] for t in seq(0,.95,12)],.007)
    # 门把手与后视镜
    tube(D[s],black,[side(s,y,.746,.005) for y in seq(.665,.828,5)],.016,8)
    tube(D[s],steel,[side(s,y,.75,.017) for y in seq(.672,.791,3)],.007,6)
    tube(D[s],black,[(s*.786,-.25,.817),(s*.883,-.245,.863),(s*.978,-.205,.874)],.026,9)
    oval(D[s],paint,(s*.963,-.198,.892),(.126,.081,.054),18,8)
    oval(D[s],black,(s*.965,-.166,.877),(.124,.054,.046),14,6)
    oval(D[s],steel,(s*.968,-.139,.887),(.104,.035,.037),14,5)
    tube(D[s],head,[(s*.99,-.266,.884),(s*1.05,-.247,.886),(s*1.076,-.225,.884)],.004)

# 轮组，轴平行 X。轮毂随车轮转动，制动钳固定在轮毂内侧的车身。
for (s,y),p in W.items():
    def ringx(x,r,n=44):
        return [(s*(.814+x),y+sin(t)*r,.35+cos(t)*r) for t in seq(0,2*pi,n)[:-1]]
    def roll(m,pts,n=44):
        grid(p,m,[ringx(a,r,n) for a,r in pts],True,s>0,True)
    roll(rubber,[(-.141,.253),(-.145,.306),(-.132,.34),(-.108,.35),(.101,.35),(.118,.347),(.13,.331),(.132,.303),(.127,.275),(.117,.256)])
    roll(black,[(.102,.257),(.101,.009),(.091,.009),(.087,.26)],32)
    roll(rim,[(.104,.269),(.128,.273),(.136,.269),(.136,.258),(.125,.252),(.071,.25)])
    roll(steel,[(.136,.269),(.1365,.265)])
    roll(trim,[(.105,.219),(.109,.220),(.109,.045)],32)
    roll(rim,[(.127,.008),(.13,.056),(.119,.068),(.11,.07)],24)
    roll(black,[(.132,.002),(.132,.031),(.13,.034)],18)
    for k in range(5):
        t=k*2*pi/5
        for sign in sides:
            def arc(u,depth,r):return (s*(.814+depth),y+r*sin(u),.35+r*cos(u))
            blade=[]
            for r,d,dt,half in [(.046,.123,.0,.245),(.108,.119,.08,.149),(.217,.137,.17,.081),(.265,.132,.187,.077)]:
                a=t+sign*(dt+.129)
                blade.append([arc(a-half,d-.015,r),arc(a-half,d,r),arc(a,d+.0055,r),arc(a+half,d,r),arc(a+half,d-.015,r)])
            grid(p,rim,blade,False,s<0)
        oval(p,steel,(s*.949,y+.042*sin(t),.35+.042*cos(t)),(.006,.007,.007),6,3)
    for i in range(18):
        t=2*pi*i/18
        face(p,black,[(s*.924,y+.175*sin(t)+.005*sin(t2),.35+.175*cos(t)+.005*cos(t2)) for t2 in seq(0,2*pi,6)[:-1]],s>0)
    oval(B,red,(s*.929,y+.155,.36),(.014,.052,.112),12,6)
    box(B,red,(s*.93,y+.149,.362),(.012,.068,.156))
    box(B,steel,(s*.939,y+.149,.362),(.002,.008,.068))

# 前围上下分层。中部留进气道净空，边缘封至两侧翼子板。
for s in sides:
    # 重做包角。截面从横向薄唇经黑色风道到格栅外沿，机盖和翼子板共用边界。
    ts=sorted([t*lip(nose)/endx(nose) for t in seq(0,1,18)]+[mix(lip(nose)/endx(nose),1,t) for t in seq(0,1,6)[1:]])
    def fx(t,z,off=0):
        x=t*cheek(nose,z)
        return (s*x,bend(x,nose)+off*(1-t*t),z)
    def mouth(t,k=0):
        lip=curve([(0,.400),(.47,.397),(.69,.393),(.735,.381),(.794,.327),(.934,.326),(1,.335)],t)
        upper=top(t*endx(nose),nose)
        z=mix(lip,upper,k)
        if k==1:return deckpt(s*t*endx(nose),nose) if t<.99999 else side(s,nose,belt(nose))
        return fx(t,z,curve([(0,.009),(.18,-.005),(.68,-.006),(1,0)],k))
    grid(B,paint,[[mouth(t,k) for t in ts] for k in [0,.18,.68,1]],flip=s<0)
    def grille(u,t,deep=0):
        edge=curve([(0,.637),(.1,.69),(.40,.741),(.84,.768),(1,.74)],u)
        a=t*edge
        z=mix(.204-.016*t**3,mouth(a)[2],u)
        return fx(a,z,.009+deep)
    vent=[0,.07,.18,.38,.65,.86,.94,1]
    grid(B,black,[[grille(u,t,.054) for t in ts] for u in vent],flip=s<0)
    grid(B,black,[[grille(u,t,d) for t in ts] for u,d in [(0,0),(0,.055)]],flip=s<0)
    grid(B,black,[[grille(u,t,d) for t in ts] for u,d in [(1,.055),(1,0)]],flip=s<0)
    grid(B,black,[[grille(u,1,d) for d in [.057,0]] for u in vent],flip=s<0)
    def corner(u,t):
        a=mix(curve([(0,.637),(.1,.69),(.40,.741),(.84,.768),(1,.74)],u),1,t)
        z=mix(.188-.007*t,mouth(a)[2],u)
        return fx(a,z,.009-.058*sin(u*pi)*sin(t*pi)+.043*(1-u)*sin(pi*t))
    grid(B,paint,[[corner(u,t) for t in seq(0,1,8)] for u in vent],flip=s<0)
    # 细密黑铬中网，上部后倾，格栅一体贯通。
    for k in [.14,.376,.62,.858]:
        tube(B,trim,[grille(k,t,.019) for t in seq(0,1,18)],.008,6)
    for i in range(11):
        a=(i+.45)/11
        tube(B,trim,[grille(k,a,.024) for k in [.013,.28,.8,.998]],.0055,5)
    tube(B,steel,[grille(.62,t,.010) for t in seq(0,.994,18)],.005,6)
    tube(B,black,[grille(u,1,-.002) for u in vent],.010,7)
    def sill(t,k):
        if t<.637:
            pos=Vector(grille(0,t/.637))
        else:pos=Vector(corner(0,(t-.637)/.363))
        z=pos.z
        return fx(t,mix(.143,z,k),.009+.043*sin(pi*max(0,(t-.637)/.363))-.017*(1-k))
    grid(B,paint,[[sill(t,k) for t in ts] for k in [0,.23,.85,1]],flip=s<0)
    grid(B,black,[[fx(t,z,off-.036*max(0,t-.65)) for t in ts] for z,off in [(.092,-.016),(.104,-.046),(.123,-.056),(.147,-.009)]],flip=s<0)
    # 从车角延伸到前轮下的分流板
    grid(B,black,[[side(s,y,z,r) for z,r in [(.185,-.018),(.143,.018),(.099,.032),(.116,-.129)]] for y in seq(nose,-1.72,12)],False,s<0)
    # 狭长灯腔，内侧黑色衬底、LED 刀锋与双投射镜组。
    lamp_shape=[(0,.470,.474),(.08,.495,.636),(.18,.520,.736),(.43,.594,.836),(.68,.692,.866),(.91,.797,.859),(1,.842,.855)]
    def lamp(u,t,d=.0):
        y=-2.229+.516*u
        lo=curve([(f,v) for f,v,_ in lamp_shape],u)
        hi=curve([(f,v) for f,_,v in lamp_shape],u)
        x=mix(lo,hi,t)
        return deckpt(s*x,y,d+.003*sin(pi*t))
    us=seq(0,1,22)
    grid(B,crystal,[[lamp(u,t,.008) for t in seq(0,1,8)] for u in us],flip=s<0)
    tube(B,black,[lamp(u,0,.008) for u in us]+[lamp(u,1,.008) for u in us[::-1]]+[lamp(0,0,.008)],.005)
    # 楔形灯组的外侧示宽灯和内侧反光条。沿车头弧面嵌入投射透镜。
    tube(B,head,[lamp(u,.858,.015) for u in seq(.068,.745,16)],.011,7)
    tube(B,head,[lamp(.069,.857,.015),lamp(.051,.673,.015),lamp(.045,.31,.015),lamp(.096,.142,.015),lamp(.214,.130,.015)],.008)
    tube(B,steel,[lamp(u,.036,.012) for u in seq(.12,.905,18)],.0045)
    for u in [.408,.595]:
        loc=Vector(lamp(u,.455,.016))
        tube(B,trim,ring(loc,X,Vector((0,1,.31)),.024,15)+[loc+.024*X],.003,5)
        oval(B,black,loc,(.027,.031,.012),12,5)
        oval(B,head,loc+Vector((0,-.008,.009)),(.013,.016,.005),12,5)
    # 侧鳃前宽后窄，开口后缘向后倾倒。下方的内凹风道贯通门板。
    def gill(u,t,r=0):
        y=mix(-.925+.164*u,-.663+.148*u,t)
        z=mix(.633+.08*t,.271+.017*t,u)
        return side(s,y,z,r)
    grid(B,black,[[gill(u,t,.009) for u in seq(0,1,14)] for t in seq(0,1,10)],flip=s<0)
    tube(B,trim,[gill(u,.02,.014) for u in seq(0,1,12)],.007)
    tube(B,paint,[gill(u,.987,.011) for u in seq(0,1,13)],.011)
    for i in range(6):
        u=.10+i*.149
        tube(B,trim,[gill(u+.064*t,t,.017) for t in seq(.28,.93,5)],.006,5)
    tube(B,paint,[gill(0,t,.015) for t in seq(.01,1,10)],.007)
    # 后翼子板顶端黑色导风口及车侧斜切黑色裙边。
    def duct(y,u):
        t=(y-1.068)/.425
        x=mix(.797+.015*t,.798+.098*max(0,sin(pi*t))**.7+.016*t,u)
        return deckpt(s*x,y,.007)
    grid(B,black,[[duct(y,t) for t in [0,.5,1]] for y in seq(1.068,1.493,15)],flip=s<0)
    tube(B,trim,[duct(y,.82) for y in seq(1.1,1.446,10)],.004)
    def blade(y,t,r=0):
        u=(y-df)/(db-df)
        z=mix(.186+.028*u,.222+.097*u+.019*sin(pi*u),t)
        x=mix(w(y)-.016,cheek(y,z)+.014,t)
        return (s*(x+r),y,z)
    sy=[y for y in ys if df<=y<=db]
    grid(D[s],black,[[blade(y,t) for t in [1,.63,.08,0]] for y in sy],flip=s<0)
    tube(D[s],paint,[blade(y,1,-.002) for y in sy],.009)
    tube(D[s],steel,[blade(y,.03,.001) for y in sy],.003)
    # 后轮前的上翻折面
    grid(B,black,[[side(s,y,mix(.194,.318+.83*(y-db),t),.012) for t in [1,.67,.31,0]] for y in seq(db,.999,6)],flip=s<0)
    # 车尾上缘的固定小鸭尾、分体尾灯、排气与扩散器。
    def rear(t,z,off=0):
        x=t*cheek(end,z)
        return s*x,bend(x,end)+off*(1-t*t),z
    grid(B,paint,[[rear(t,z,off) for t in ts] for z,off in [(.183,-.004),(.264,.009),(.343,.024),(.416,.012),(.533,0),(.674,.008),(.758,.007)]]+
         [[deckpt(s*t*endx(end),end) for t in ts]],flip=s>0)
    grid(B,black,[[rear(t,z,off) for t in ts] for z,off in [(.136,.036),(.171,.064),(.27,.062),(.306,.05),(.342,.04)]],flip=s>0)
    for u in [.41,.69]:
        def rear_lamp(t,h):
            return rear(u+.24*t,.535+.021*t+h*.127,.026)
        grid(B,black,[[rear_lamp(t,h) for t in seq(0,1,6)] for h in [0,1]],flip=s>0)
        tube(B,tail,[rear_lamp(t,h) for t,h in [(.064,.21),(.145,.82),(.938,.81),(.86,.24),(.064,.21)]],.014,8)
    grid(B,black,[[deckpt(s*x,y,z) for x in seq(.0,.887,18)] for y,z in [(2.051,.001),(2.185,.049),(2.225,.057),(2.226,.038),(2.187,-.02)]],False,s<0)
    for i in range(3):
        box(B,trim,(s*(.372+i*.167),2.124,.177),(.023,.283,.109),(.155,0,0))
    for a in [.072,.202]:
        pp=Vector((s*a,2.28,.226))
        grid(B,steel,[ring(pp+Y*j,X,-Z,r,20) for j,r in [(-.115,.065),(.01,.063),(.011,.055),(-.055,.052)]],True,False,True)
        face(B,black,ring(pp+Y*.002,X,-Z,.054,20))
    # 鹭翼徽章
    face(B,black,[deckpt(s*x,y,.006) for x,y in [(0,-2.146),(.079,-2.078),(.057,-2.116),(.111,-2.127),(.033,-2.158)]],s<0)
# 一体式银色机盖，曲面延续至鼻尖。
# 引擎舱和座舱的隔板，内门槛和门框。打开门时保留内侧面。
box(B,black,(0,-.564,.479),(1.54,.053,.603))
box(B,black,(0,1.095,.538),(1.676,.083,.58))
box(I,dark,(0,.264,.208),(1.636,1.946,.069))
for s in sides:
    box(B,black,(s*.749,.211,.215),(.068,1.44,.06))
    box(B,steel,(s*.749,.21,.245),(.049,1.16,.006))
    for y in [df,db]:
        grid(B,black,[[side(s,y,z,-.006),(s*.735,y,z)] for z in seq(.201,belt(y)-.016,9)],False,s*(1 if y==df else -1)<0)
    grid(D[s],dark,[[(s*(.748+.024*v),y,mix(.225,belt(y)-.012,v)) for v in [0,.25,.88,1]] for y in seq(df,db,14)],flip=s<0)
    # 双桶椅，侧翼、头枕及缝线
    x=s*.37
    oval(I,hide,(x,.329,.34),(.258,.329,.101),16,7)
    oval(I,hide,(x,.613,.647),(.238,.104,.345),16,8)
    oval(I,hide,(x,.64,.958),(.166,.109,.119),16,7)
    for a in sides:
        oval(I,hide,(x+.194*a,.552,.622),(.071,.113,.294),12,6)
        tube(I,line,[(x+a*.152,.473,.461),(x+a*.139,.494,.71),(x+a*.109,.549,.872)],.003)
        tube(I,line,[(x+a*.137,.132,.398),(x+a*.145,.263,.424),(x+a*.156,.478,.412)],.003)
    for z in [.54,.61,.68,.75]:
        tube(I,dark,[(x-.132,.531,z),(x,.506,z),(x+.132,.531,z)],.004)
# 仪表台有独立遮光罩、双表盘及独立转向枢轴
box(I,dark,(0,-.365,.556),(1.505,.412,.344))
box(I,dark,(0,-.302,.713),(1.497,.314,.061))
oval(I,dark,(.374,-.258,.728),(.246,.169,.094),22,8)
for x in [.283,.468]:
    c=Vector((x,-.124,.696))
    tube(I,line,ring(c,X,-Z,.079,24)+[c+.079*X],.005,5)
    face(I,black,ring(c,X,-Z,.077,24))
    for i in range(10):
        a=i*pi/6-2.36
        tube(I,screen,[(x+r*sin(a),-.12,.697+r*cos(a)) for r in [.057,.07]],.0024,4)
    tube(I,red,[(x,-.117,.696),(x-.036,-.117,.72)],.0035,5)
# 车载导航和氛围灯由游戏加载后按方向盘坐标定位
wc=Vector(S.location)
tube(S,black,ring(wc,X,-Z,.152,42)+[wc+X*.152],.017,9)
oval(S,dark,wc,(.077,.042,.058),18,7)
for t in [0,pi,pi*1.5]:
    tube(S,trim,[wc+Vector((cos(t)*r,0,sin(t)*r)) for r in [.046,.151]],.019,6)
# 两侧进气导流槽与前唇铲面
for s in sides:
    def scoop(x,z,off):
        a=x*cheek(nose,z)
        return (s*a,bend(a,nose)-off,z)
    grid(B,black,[[scoop(t,z,r*(1-t*t)) for t in seq(.002,1.01,24)] for z,r in [(.11,.052),(.138,.060),(.152,.054),(.166,.01)]],False,s<0)
    grid(B,black,[[scoop(t,z-.08*(t-.756),.007) for t in seq(.774,.966,8)] for z in [.242,.294]],flip=s<0)
    tube(B,trim,[scoop(t,.266-.08*(t-.756),.014) for t in seq(.775,.965,9)],.005)
    # 斜向上收的后侧裙与翼子板边缘
    for y0,y1,grp in [(-.44,db,D[s]),(db,.986,B)]:
        def edge_y(y):return .205+.126*((y+.44)/1.426)**2.6
        grid(grp,black,[[side(s,y,mix(edge_y(y),.185,t),.006+.018*t) for t in seq(0,1,6)] for y in seq(y0,y1,14)],flip=s<0)
        tube(grp,paint,[side(s,y,edge_y(y),.006) for y in seq(y0,y1,19)],.0085)
    tube(B,trim,[(s*(w(y)+.015),y,.154+.035*((y+.84)/1.87)**4) for y in seq(-.84,.989,20)],.006)
    # 后翼子板顶部散热口
    grid(B,black,[[deckpt(s*w(y)*t,y,.006) for t in [.806,.835,.861,.878]] for y in seq(1.18,1.558,9)],flip=s<0)
    grid(B,black,[[(s*(w(y)+d),bend(w(y),y),h) for d,h in [(-.06,.189),(-.025,.143),(-.052,.122),(-.21,.128)]] for y in seq(1.82,end,8)],False,s<0)
    grid(B,paint,[[side(s,y,h,d) for d,h in [(-.017,.814),(-.067,.806),(-.19,.777)]] for y in seq(2.12,end,4)],flip=s<0)

# 保险杠内翻边、车门端盖和座舱顶衬
liner=mat('i_headliner','1f2432',.03,.77)
for s in sides:
    grid(B,paint,[[side(s,nose,z,-d) for d in [.036,.015,.002]] for z in seq(.228,.462,13)],flip=s<0)
    grid(B,black,[[side(s,nose+y,z,d) for z,d in [(.167,-.139),(.163,-.007),(.122,.001),(.118,-.139)]] for y in [-.009,.021,.072]],False,s<0)
    grid(B,paint,[[side(s,end,z,-.043),side(s,end,z,-.005)] for z in seq(.711,.825,5)],flip=s>0)
    for y in [df,db]:
        grid(D[s],dark,[[side(s,y,z,-.003),(s*(.748+.024*(z-.225)/.57),y,z)] for z in seq(.223,belt(y)-.016,12)],False,s*(1 if y==df else -1)>0)
    grid(I,liner,[[crown(y,s*t)-Z*.012 for t in seq(0,1,10)] for y in seq(-.017,.817,13)],flip=s>0)
    tube(I,dark,[crown(y,s*.943)-Z*.015 for y in seq(a0,-.017,12)],.019,8)
    tube(I,dark,[crown(-.017,s*t)-Z*.01 for t in seq(0,.945,12)],.014,8)
    tube(I,line,[crown(-.017,s*t)-Z*.018 for t in seq(.0,.941,14)],.0024)
    x=s*.37
    box(I,dark,(x,.344,.276),(.426,.487,.107))
    for a in [-1,1]:
        tube(I,hide,[(x+a*.128,.6,.923),(x+a*.139,.545,.877),(x+a*.168,.461,.688),(x+a*.18,.455,.583)],.015)
        tube(I,line,[(x+a*.128,.574,.925),(x+a*.139,.532,.871),(x+a*.168,.445,.688),(x+a*.18,.44,.583)],.0036)
        tube(I,dark,[(x+a*.164,.192,.249),(x+a*.164,.588,.249)],.022,6)
    for t in seq(.48,.8,6):
        y=.507+1.1*(t-.66)**2
        tube(I,black,[(x-.116,y+.018,t),(x,y-.006,t-.016),(x+.116,y+.018,t)],.0043,5)
    box(I,black,(x,-.319,.37),(.416,.348,.225))
box(I,dark,(0,.266,.304),(.232,.842,.199))
tube(I,dark,[(.377,-.193,.688),(.377,-.046,.719)],.061,15)
for y in [.207,.22,.233,.246]:
    tube(I,line,[(-.073,y,.41),(.073,y,.41)],.002,5)

render_meshes()
def point(o,t):
    o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
def lamp(n,loc,kw,color,size,span,at=(0,0,.41)):
    light=bpy.data.lights.new(n,enum(bpy.types.Light,'type','area'))
    light.shape=enum(light,'shape','rectangle')
    light.energy=kw;light.size=size;light.size_y=span;light.color=color
    o=create(n,loc,light,stage)
    point(o,at)
    return o
def stage_setup():
    plane=bpy.data.meshes.new('DarkStudio')
    plane.from_pydata([(-180,-180,0),(180,-180,0),(180,180,0),(-180,180,0)],[],[(0,1,2,3)])
    ground=create('SM_Cyc',(0,0,-.001),plane,stage)
    plane.materials.append(mat('Gallery','1d2530',.3,.41))
    if not sc.world:sc.world=bpy.data.worlds.new('Sapphire')
    sc.world.use_nodes=True
    bg=next(n for n in sc.world.node_tree.nodes if n.type=='BACKGROUND')
    bg.inputs[0].default_value=(.013,.018,.031,1)
    bg.inputs[1].default_value=.39
    lamp('LGT_Crown',(-2.92,-1.90,4.74),365,(.93,.97,1),5.5,2)
    lamp('LGT_Sweep',(3.8,-.4,4.8),425,(.87,.94,1),7,.85)
    lamp('LGT_Side',(5.7,-1.65,2.35),195,(.67,.80,1),5,.7)
    lamp('LGT_Halo',(-2,3,2.8),640,(.75,.85,1),4,.92)
    lamp('LGT_Fill',(.55,-4.1,2.3),175,(.9,.92,1),3,1)
    lamp('LGT_Floor',(-3,2,4.9),490,(.47,.56,.77),3,3,(-4,3,0))
    cam=create('CAM_Quarter',(5.95,-7.14,1.69),bpy.data.cameras.new('Quarter'),stage)
    cam.data.lens=61
    sc.camera=cam
    point(cam,(0,-.111,.561))
    sc.render.resolution_x=1480;sc.render.resolution_y=770;sc.render.resolution_percentage=100
    sc.render.image_settings.file_format=enum(sc.render.image_settings,'file_format','png')
    sc.render.film_transparent=False
    sc.render.engine=next(a.bl_idname for a in bpy.types.RenderEngine.__subclasses__() if 'cycles' in str(getattr(a,'bl_idname','')).lower())
    sc.cycles.samples=9;sc.cycles.use_denoising=True;sc.cycles.max_bounces=5
    sc.render.threads_mode=enum(sc.render,'threads_mode','fixed')
    sc.render.threads=8
    sc.render.filepath=str(out/'silver.png')
    return cam
cam=stage_setup()
bpy.context.view_layer.update()
for area in bpy.context.screen.areas if bpy.context.screen else []:
    if area.type=='VIEW_3D':
        space=area.spaces.active
        space.region_3d.view_perspective=enum(space.region_3d,'view_perspective','camera')
        space.shading.color_type=enum(space.shading,'color_type','material')
        space.overlay.show_overlays=False
objs=[o for o in geo.objects if o.type=='MESH']
tri=sum(len(obj.data.loop_triangles) for obj in objs)
zero=sum(t.area<1e-12 for o in objs for t in o.data.loop_triangles)
print('GULF_GEOMETRY',len(objs),'TRIS',tri,'DEGENERATE',zero,flush=True)
def shoot(f,w=1088,h=566,samples=8):
    sc.render.resolution_x=w;sc.render.resolution_y=h
    sc.cycles.samples=samples
    sc.render.filepath=str(out/(f+'.png'))
    bpy.ops.render.render(write_still=True)

assert tri<80000 and zero==0 and len(W)==4
assert all(abs(g.location.z-.35)<.0001 for g in W.values())
assert all(o.scale[:]==(1,1,1) and len(o.data.materials)==1 for o in objs)
profile={'triangles':tri,'zero_area':zero,'mesh_objects':len(objs),'materials':len({o.data.materials[0] for o in objs}),'wheelbase':2.71}
(out/'mesh_report.json').write_text(json.dumps(profile,indent=2))
for obj in sc.objects:obj.select_set(obj in geo.objects[:])
bpy.context.view_layer.objects.active=B
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Gulf_GT.blend'))
from io_scene_gltf2 import get_format_items
fmt=next(k for k,*_ in get_format_items(sc,bpy.context) if k.lower()=='glb')
assert 'FINISHED' in bpy.ops.export_scene.gltf(filepath=str(out/'car_gulf_gt.glb'),export_format=fmt,export_extras=True,use_selection=True,export_yup=True,export_animations=False,export_cameras=False,export_lights=False)
print('GT_OK',profile,flush=True)
