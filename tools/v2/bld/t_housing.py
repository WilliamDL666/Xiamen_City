"""厦门住宅类型楼。前面 -Y，原点在占地中心，尺寸单位米。

形制依据
  薛岭新村（厦门日报 2021-06-29）和本地 R04 图，取屋檐、浅墙及分户节奏。
  合立道项目照片五缘湾 1 号，取深窗带、浅色挑板和错层。
  水石设计五缘湾央座，取低区石材、金属包边和逐层弧形挑台。
普通公寓、改善高层、石材大宅是类型设计，楼号和建筑均不对应某一处实楼。
"""
from math import pi, sin, cos
import lib as L

SIDES = (-1, 1)


class Face:
    """沿墙的水平坐标 u、离墙投影 e 均以墙面本身为零点。"""
    def __init__(self, x, y, angle=0):
        self.x, self.y, self.a = x, y, angle
        self.c, self.s = cos(angle), sin(angle)

    def at(self, u, e):
        return self.x + self.c*u + self.s*e, self.y + self.s*u - self.c*e

    def __call__(self, u, z, w, h, m, e=0, d=.12):
        L.box(*self.at(u, e+d/2), z, w, d, h, m, self.a)

    def panel(self, u, z, w, h, m, e=.042):
        """窗面设在墙/窗框之前。中、远景用单面代替每扇窗的盒子。"""
        a, b = self.at(u-w/2, e), self.at(u+w/2, e)
        quad((*a, z), (*b, z), (*b, z+h), (*a, z+h), m)


def quad(a,b,c,d,m):
    mesh = L.bm_of(m)
    mesh.faces.new(tuple(mesh.verts.new(p) for p in (a,b,c,d)))


def rect(x,y,w,d):
    return [(x+i*w/2, y+j*d/2) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))]


def centers(n, width):
    return [(i-(n-1)/2)*width/n for i in range(n)]


# 主体墙、砌体、强调色、屋面。普通楼用红陶或砂岩，改善楼用铝板和烟灰窗带，石材宅用米金窗套。
TONES = [
    ('#efddc1','#d4b491','#b9684e','#ad4d39'),
    ('#f2e6d4','#cfa781','#a45b4d','#796c65'),
    ('#ebd5b6','#cfab86','#9f6d53','#4e5968'),
    ('#e8e5dc','#9d9182','#746254','#495564'),
    ('#e5e2d9','#98887a','#685851','#435464'),
    ('#eee8dc','#90897e','#906445','#44556a'),
    ('#f1e4cf','#d5b999','#a17a56','#475363'),
    ('#e8d8bd','#ceb391','#8a684c','#635c58'),
    ('#e7deca','#bda281','#886d52','#4d6067')
]


class Home:
    def __init__(self, code, lod, width, depth, floors):
        self.lod = lod
        self.fine, self.far = lod == 0, lod == 2
        self.code = code
        self.kind, self.v = divmod(code,3)
        self.w, self.d, self.n = width,depth,floors
        self.b = (3.65, 4.65, 6.3)[self.kind]
        self.h = (3.0, 3.08, 3.48)[self.kind]
        self.half = self.w/2
        # 建筑主体、窗框、挑板等各自成材质。只对主体转角做轻微倒角。
        def paint(name, c, **kw):
            return L.bevel(L.mat('house%d_'%code + name, c, **kw),0)
        wall, sandstone, accent, roof = TONES[code]
        self.wall = paint('wall',wall)
        self.body = L.bevel(paint('shell',wall),.045 if self.fine else 0)
        self.stone = paint('stone',sandstone)
        self.accent = paint('accent',accent)
        self.roof = paint('roof',roof)
        self.trim = paint('trim','#fbf6e9')
        self.frame = paint('frame',('#546472','#303f49','#473e36')[self.kind])
        self.warm = paint('hall','#ffdfa0',lit=True)
        self.gold = paint('metal',('#b7bbbc','#c0ab8e','#cc9e5b')[self.kind],metal=.34,rough=.42)
        self.leaf = paint('garden','#59794b')
        self.leaf2 = paint('hedge','#7d9956')
        self.gl = L.glass('h%d_blue'%code,('#78a0b0','#568194','#517586')[self.kind])
        self.gl2 = L.glass('h%d_mist'%code,('#a7c3c9','#8eafb7','#9fafaf')[self.kind])
        self.rail = L.glass('h%d_skirt'%code,('#80a6a7','#799eaa','#6a8990')[self.kind])
        self.z = self.b+self.h*(floors-1)

    def window(self, f, u, z, width, seed, kind='regular'):
        """插窗、阳台门、角飘窗、窄楼梯窗和高厅立窗。"""
        big = kind in ('door','bay','french')
        sill = .15 if kind in ('door','french') else (.48 if big else .76)
        h = self.h - sill - (.48 if big else .62)
        z += sill
        m = self.gl2 if seed%7 in (1,4) else self.gl
        if not self.fine:
            if self.far or not big:
                f.panel(u,z,width,h,m,.068)
            else:
                f(u,z,width,h,self.frame if big else m,0,.20 if kind=="bay" else .08)
                if big:
                    f.panel(u,z+.08,width-.15,h-.16,m,.215 if kind=='bay' else .09)
            return
        q = .34 if kind=='bay' else .09
        f(u,z,width,h,self.frame,0,q)
        f.panel(u,z+.075,width-.16,h-.15,m,q+.011)
        if width > 1.3:
            cols = 3 if width > 2.45 else 2
            for i in range(1,cols):
                f(u+width*(i/cols-.5),z,.061,h,self.frame,q-.012,.06)
        if big or self.kind == 2:
            f(u,z-.11,width+.19,.12,self.trim,0,q+.13)
            f(u,z+h,width+.19,.105,self.trim,0,q+.1)
        if kind=='french' or (kind=='regular' and seed%3==2):
            f(u,z+h*.71,width,.052,self.frame,q,.04)
        if big and seed%6==0:
            f.panel(u+width*.29,z+.09,width*.25,h-.18,self.gl2 if m == self.gl else self.gl,q+.02)

    def ac(self,f,u,z):
        # 内藏的外机平台和横向百叶
        if self.far:
            return
        f(u,z+.25,1.08,1.07,self.frame,0,.39 if self.fine else .55)
        if self.fine:
            f(u,z+.19,1.25,.12,self.wall,0,.56)
            for i in range(4):
                f(u,z+.39+i*.218,1.16,.096,self.trim,.36,.16)

    def flowers(self,f,u,z,w,e):
        if self.far:
            return
        f(u,z,w,.32,self.stone,e-.38,.38)
        f(u,z+.3,w*.969,.32,self.leaf,e-.36,.35)
        if self.fine:
            for i,off in enumerate(centers(3,w*.89)):
                f(u+off,z+.58,w*.25,.12+.06*(i%2),self.leaf2,e-.33,.23)

    def balcony(self,f,u,z,w,e=1.35,seed=0,mode='glass'):
        """普通实墙栏板，改善型宽阳台，豪宅弦形挑台。"""
        e += .03
        if self.far:
            f.panel(u,z+.02,w,1.1,self.rail if mode!='rail' else self.wall,e-.03)
            f.panel(u,z-.16,w,.29,self.trim,e)
            return
        if mode == 'bow':
            n = 8 if self.fine else 3
            arc = [(u+w*(j/n-.5),e-.68*(j/n*2-1)**2) for j in range(n+1)]
            pts = [(u-w/2,0)]+arc+[(u+w/2,0)]
            L.prism([f.at(a,b) for a,b in pts],z-.17,z+.13,self.trim,cap_bot=True)
            lip = [(u-w/2+.08,0)]+[(a+(u-a)*.015,b-.08) for a,b in arc]+[(u+w/2-.08,0)]
            for i, ((a,b),(c,d)) in enumerate(zip(lip,lip[1:])):
                x,y = f.at(a,b)
                xx,yy = f.at(c,d)
                if self.fine:
                    L.bar((x,y,z+1.08),(xx,yy,z+1.08),.09,.095,self.gold)
                    L.box(x,y,z+.13,.061,.061,.95,self.frame)
                quad((x,y,z+.12),(xx,yy,z+.12),(xx,yy,z+1.08),(x,y,z+1.08),self.rail)
            return
        f(u,z-.15,w,.28,self.trim,-.008,e+.01)
        if not self.fine:
            f.panel(u,z+.13,w-.12,.92,self.wall if mode=='rail' else self.rail,e-.06)
            return
        for s in SIDES:
            f(u+s*(w/2-.1),z+.13,.11,.96,self.wall if mode=='rail' else self.rail,0,e-.09)
        if mode=='rail':
            f(u,z+.13,w-.14,.4,self.wall,e-.19,.13)
            for offset in centers(6,w-.2):
                f(u+offset,z+.53,.054,.56,self.trim,e-.157,.064)
        else:
            f(u,z+.14,w-.18,.9,self.rail,e-.14,.06)
            for offset in centers(max(2,int(w/1.5)),w-.32):
                f(u+offset,z+.13,.059,.99,self.frame,e-.17,.11)
        f(u,z+1.058,w-.045,.082,self.gold if self.kind==2 else self.frame,e-.205,.17)
        if mode=='garden' or (seed%9==3 and mode=='glass'):
            self.flowers(f,u+w*.21,z+.105,w*.35,e-.22)

    def entrance(self,f,u,w,projection):
        # 门厅搭建独立雨棚、筒灯、窗格、门把、壁灯和三级台阶
        h = self.b
        top = min(h-.7, (2.8,3.44,4.15)[self.kind])
        f(u,0,w-.28,h-.19,self.frame,0,.18)
        f.panel(u,.19,w-.53,h-.55,self.gl,.2)
        f(u,top,w+.56,.27,self.trim,0,projection)
        if not self.fine:
            f(u,0,w+.58,.12,self.stone,0,projection+.509)
        if self.far:
            return
        f(u,top-.12,w+.5,.11,self.accent,.01,projection-.035)
        f(u,0,w+.29,.17,self.stone,.01,projection)
        for s in SIDES:
            f(u+s*(w/2-.13),0,.34,h-.05,self.stone,0,.49)
            if self.kind:
                f(u+s*(w/2-.36),0,.38,top,self.stone,projection-.49,.46)
            f(u+s*w*.36,1.72,.16,.62,self.warm,.202,.14)
        if not self.fine:
            return
        for a in (-.32,-.19,0,.19,.32):
            f(u+a*w,.17,.078,h-.36,self.gold,.18,.12)
        f(u,2.43,w-.46,.107,self.gold,.19,.13)
        f(u,.17,.082,2.3,self.frame,.24,.15)
        for s in SIDES:
            f(u+s*.105,.87,.054,.57,self.gold,.3,.18)
            f(u+s*(w*.36),1.6,.28,.1,self.frame,.2,.2)
            for i in range(3):
                f(u+s*(w*.21),top-.138,.15,.027,self.warm,.39+i*(projection-.6)/3,.16)
        for i in range(2):
            f(u,0,w+.33+i*.26,.113-i*.056,self.wall,projection+i*.255,.255)
        if self.kind:
            f(u,top+.245,w+.58,.09,self.gold,0,projection+.02)
            for i in range(9):
                f(u+(i-4)*(w-.42)/8,top+.27,.066,.07,self.frame,0,projection-.07)

    def base(self,x,y,w,d,front,door,proj):
        b = self.b
        L.box(x,y,0,w,d,b,self.stone)
        L.box(x,y,b-.27,w+.45,d+.45,.29,self.trim)
        self.entrance(front,x,door,proj)
        if self.far:
            return
        # 前厅两侧橱窗，后墙通风口，转角门垛
        for s in SIDES:
            span=(w-door)/2
            if span>1.6:
                self.store(front, x+s*(door+span)/2, span-.9)
            side=Face(x+s*w/2,y,s*pi/2)
            self.store(side,0,d*.75)
            if self.fine:
                for k in SIDES:
                    L.box(x+s*(w/2-.21),y+k*(d/2-.2),0,.8,.83,b-.26,self.wall)
        self.store(Face(x,y+d/2,pi),0,w*.71)

    def store(self,f,u,width):
        h = self.b-.95
        f(u,.37,width,h,self.frame,0,.12)
        f.panel(u,.49,width-.26,h-.23,self.gl2,.128)
        if self.fine:
            cnt = max(2,round(width/1.73))
            for i in range(1,cnt):
                f(u+width*(i/cnt-.5),.37,.094,h,self.frame,.12,.082)
            f(u,.35+h*.68,width,.086,self.frame,.125,.068)
            if self.kind==2:
                for a in centers(cnt,width):
                    f(u+a,.47+h*.72,.19,.19,self.warm,.14,.09)
                f(u,.16,width+.34,.19,self.wall,0,.24)

    def service(self,x,y,z,w,d):
        """梯屋、风井、百叶和檐盖。"""
        L.box(x,y,z,w,d,2.47,self.wall)
        L.box(x,y,z+2.47,w+.38,d+.38,.22,self.trim)
        if self.far:
            return
        for s in SIDES:
            f=Face(x+s*w/2,y,s*pi/2)
            f(0,z+.39,d*.65,1.57,self.frame)
            if self.fine:
                for j in range(5):
                    f(0,z+.56+j*.26,d*.69,.105,self.gold,.12,.12)
        for s in SIDES:
            f=Face(x,y+s*d/2,pi if s>0 else 0)
            f(0,z+.26,w*.74,1.82,self.accent)
            if self.fine:
                for u in centers(max(2,round(w)),w*.72):
                    f(u,z+.27,.094,1.82,self.stone,.1,.12)

    def hip(self,x,y,z,w,d,rise,top=.32):
        pts=rect(x,y,w,d)
        cap=rect(x,y,w*top,d*.24)
        L.box(x,y,z-.18,w+.12,d+.12,.26,self.trim)
        L.loft([(pts,z+.08),(cap,z+rise)],self.roof)
        L.box(x,y,z+rise,w*top+.18,d*.24+.18,.14,self.accent)
        if not self.fine:
            return
        for a,b in zip(pts,cap):
            L.bar((*a,z+.125),(*b,z+rise+.04),.15,.12,self.accent)
        # 瓦面水平压条
        for i in range(1,4 if self.code==6 else 7):
            t=i/(4 if self.code==6 else 7)
            dz=z+.08+t*(rise-.08)
            row=rect(x,y,w*(1-t+t*top)+.085,d*(1-.76*t)+.085)
            for a,b in zip(row,row[1:]+[row[0]]):
                L.bar((*a,dz),(*b,dz),.066,.08,self.accent)

    def crown(self,x,y,z,w,d,h=3.95):
        # 透空金属格栅顶，平顶电梯机房
        self.service(x,y,z,w*.40,d*.5)
        for u in (-w/2,w/2):
            for v in (-d/2,d/2):
                L.box(x+u,y+v,z,.54,.56,h,self.wall)
            L.box(x+u,y,z+h-.31,.58,d+.55,.36,self.trim)
        for v in (-d/2,d/2):
            L.box(x,y+v,z+h-.31,w+.55,.58,.35,self.trim)
        if not self.far:
            for u in centers(10 if self.fine else 4,w-.5):
                L.box(x+u,y,z+h-.3,.23,d-.57,.24,self.gold)
        if self.fine:
            for v in (-d/2,d/2):
                L.box(x,y+v,z+h-.47,w+.3,.22,.14,self.warm)


    def elevations(self,x,y,w,d,z0,count,side_cols=2,back_cols=5,ac=False,show=(-1,1)):
        # 后墙、山墙。由不同房型决定楼梯窗、百叶和法式窗的排列
        back=Face(x,y+d/2,pi)
        for j in range(count):
            z=z0+j*self.h
            for i,u in enumerate(centers(back_cols,w*.95)):
                if ac and (i==1 or i==back_cols-2):
                    self.ac(back,u,z)
                else:
                    self.window(back,u,z,min(w/back_cols*.65,2.43),j*5+i,
                                'french' if self.kind==2 else 'regular')
            for sign in show:
                side=Face(x+sign*w/2,y,sign*pi/2)
                for i,u in enumerate(centers(side_cols,d*.83)):
                    self.window(side,u,z,min(2.08,d/side_cols*.62),i*2+j,
                                'bay' if self.kind>0 and i==0 else 'regular')
        if self.fine:
            for s in SIDES:
                back(s*w*.471,z0,.17,count*self.h,self.trim,0,.19)

    def slab(self):
        # 楼间独立双单元入口。红瓦长脊和两道楼梯间小屋面
        w,d,z,n=self.w,self.d,self.z,self.n-1
        y=-d/2
        f=Face(0,y)
        L.box(0,0,0,w,d,z,self.body)
        L.box(0,0,0,w+.14,d+.14,.61,self.stone)
        L.box(0,0,self.b-.24,w+.36,d+.34,.24,self.trim)
        self.hip(0,0,z,w+.95,d+.9,2.59,.76)
        self.elevations(0,0,w,d,self.b,n,2,8,True)
        for side in SIDES:
            x=side*w*.249
            L.box(x,y-.415,0,3.65,.85,z+.73,self.accent)
            door=Face(0,y-.84)
            self.entrance(door,x,3.31,1.29)
            self.hip(x,y-.13,z+.76,4.4,3.3,1.15,.45)
            for q in SIDES:
                door(x+q*1.49,self.b,.185,z-self.b+.74,self.trim,0,.125)
                self.store(f,x+q*w*.109,3.37)
            for i in range(n):
                a=self.b+i*self.h
                self.window(door,x,a,1.63,i,'regular')
                if self.fine:
                    door(x,a+.33,3.60,.19,self.stone)
                for s in SIDES:
                    u=x+s*w*.106
                    self.window(f,u,a,3.08,i+(1 if side*s==1 else 2),'door')
                    self.balcony(f,u,a,3.93,1.26,i,'rail')
                    if self.fine and (i+2*side+s)%4==0:
                        self.flowers(f,u+s*.77,a+.16,1.32,1.14)
                    self.window(f,x+s*w*.198,a,1.52,i+3)
            sidewall=Face(w/2*side,0,side*pi/2)
            self.store(sidewall,0,d*.62)
        self.store(Face(0,d/2,pi),0,w*.82)

    def elbows(self):
        # 转角折板，左侧退进两层做露台，右侧竖向楼梯塔带设备格栅
        w,d=self.w,self.d
        self.base(0,0,w,d,Face(0,-d/2),4.88,1.96)
        for s in SIDES:
            count=self.n-1-(2 if s==-1 else 0)
            x=s*w/4
            y=.97 if s==-1 else -.14
            dep=d-1.94 if s==-1 else d+.28
            ww=w/2
            h=self.h*count
            z=h+self.b
            L.box(x,y,self.b,ww,dep,h,self.body)
            f=Face(x,y-dep/2)
            self.elevations(x,y,ww,dep,self.b,count,2,4,True,(s,))
            for i in range(count):
                a=self.b+i*self.h
                for k in (-1,1):
                    self.window(f,ww*k*.317,a,2.31,i+k,'bay')
                self.window(f,0,a,3.69,i*2,'door')
                self.balcony(f,0,a,4.88,1.38,i,'rail')
                if not self.far:
                    f(0,a-.13,ww-.17,.22,self.trim,0,.27)
            f(s*(ww*.5-.26),self.b,.56,h+.28,self.accent,0,.48)
            L.box(x,y,z,ww+.46,dep+.6,.28,self.trim)
            L.box(x,y,z+.28,ww+.12,dep+.14,.45,self.accent)
            L.box(x,y,z+.73,ww+.25,dep+.22,.14,self.trim)
            if s>0:
                self.crown(x,y,z+.87,ww*.7,dep*.55,3.05)
            else:
                self.service(x,y+dep*.21,z+.87,4.48,3.55)
                self.flowers(Face(x,y-dep/2),0,z+.87,ww*.83,-.29)
        side=Face(w*.5,0,pi/2)
        side(0,self.b,2.21,self.z-self.b+1.11,self.accent,0,.48 if not self.far else .54)
        if not self.far:
            for i in range(self.n-1):
                side(0,self.b+i*self.h+.51,1.32,1.93,self.gl2,.48,.06)

    def point(self):
        # 紧凑蝴蝶形塔楼，窄面山墙，蓝瓦错檐，侧边浅飘窗
        w,d,z,n=self.w,self.d,self.z,self.n-1
        self.base(0,0,w,d,Face(0,-d/2),4.4,1.96)
        L.box(0,.32,self.b,w,d-.64,z-self.b,self.body)
        self.elevations(0,.32,w,d-.64,self.b,n,2,5,True)
        for s in SIDES:
            x=s*w*.311
            ww=w*.38
            L.box(x,-d/2+.07,self.b,ww,1.4,z-self.b,self.body)
            f=Face(x,-d/2-.63)
            self.hip(x,0,z,ww+.65,d+2,2.09,.48)
            f(-s*ww*.46,self.b,.34,z-self.b,self.accent,0,.28)
            for i in range(n):
                a=self.b+i*self.h
                self.window(f,-s*ww*.213,a,ww*.39,i+3,'door')
                self.balcony(f,-s*ww*.213,a,ww*.435,1.15,i,'rail')
                self.window(f,s*ww*.225,a,ww*.376,i+1,'bay')
                if not self.far:
                    f(0,a-.16,ww,.2,self.trim,0,.42)
        f=Face(0,-d/2+.64)
        f(0,self.b,w*.23,z-self.b,self.accent)
        for i in range(n):
            z1=self.b+i*self.h
            f(0,z1+.61,1.85,1.93,self.gl,.12,.05)
            if self.fine:
                f(0,z1+.61,.106,1.93,self.trim,.15,.09)
        L.box(0,0,z,w*.262,d+.42,.61,self.stone)
        self.hip(0,0,z+.61,w*.27,d+.68,3.24,.56)

    def ledges(self):
        # 水平挑檐包住两翼四个起居开间，左右错位，顶层方框
        w,d,n,z=self.w,self.d,self.n-1,self.z
        self.base(0,0,w,d,Face(0,-d/2),6.55,2.29)
        L.box(0,.4,self.b,w,d-.8,z-self.b,self.body)
        self.elevations(0,.4,w,d-.8,self.b,n,2,7,True)
        L.box(0,0,z,w+.96,d+1.14,.55,self.trim)
        self.crown(0,0,z+.55,w*.75,d*.71,4)
        for s in SIDES:
            x=s*w*.263
            f=Face(x,-d/2+.8)
            ww=w*.465
            f(s*(ww/2-.33),self.b,.62,z-self.b,self.accent,0,.39)
            for i in range(n):
                a=self.b+i*self.h
                self.window(f,s*ww*.324,a,ww*.257,i+1,'bay')
                self.window(f,-s*ww*.133,a,ww*.54,i+s,'door')
                self.balcony(f,-s*ww*.133,a,ww*.627,1.87+s*.21,i+s)
                if not self.far:
                    f(0,a-.16,ww-.14,.263,self.trim,0,.52)
            f(-s*ww*.43,self.b,.44,z-self.b+.25,self.wall,0,1.97+s*.21)
            f(s*ww*.19,self.b,.32,z-self.b+.25,self.wall,0,1.94+s*.21)
            f(-s*ww*.133,z-.08,ww*.656,.42,self.trim,0,2.14+s*.21)
        f=Face(0,-d/2+.8)
        f(0,self.b,w*.075,z-self.b,self.accent,0,.28)
        for i in range(n):
            a=self.b+i*self.h
            f(0,a+.4,1.39,2.18,self.gl,.275,.08)
            if self.fine:
                f(0,a+.4,.1,2.18,self.frame,.31,.1)

    def bays(self):
        # 倒角塔楼。成组弧形阳台、铜色侧翼和电梯厅观景窗
        w,d,n,z=self.w,self.d,self.n-1,self.z
        self.base(0,0,w,d,Face(0,-d/2),6.4,2.45)
        outline=L.chamfer_rect(0,0,w/2,d/2,1.65)
        L.prism(outline,self.b,z,self.body)
        self.elevations(0,0,w*.997,d,self.b,n,2,5,True,())
        for s in SIDES:
            side=Face(s*w/2,0,s*pi/2)
            front=Face(s*w*.261,-d/2)
            side(0,self.b,1.85,z-self.b+.16,self.accent,0,.28)
            side(0,self.b+.34,1,z-self.b-.66,self.gl,.26,.07)
            for i in range(n):
                a=self.b+i*self.h
                for k in SIDES:
                    self.window(side,k*d*.22,a,3.21,i+2*k,'regular')
                self.window(front,0,a,w*.266,i+1,'door')
                self.balcony(front,0,a,w*.34,1.93,i,'bow')
                if self.fine:
                    side(0,a,1.71,.28,self.wall,.27,.15)
            for k in SIDES:
                c=Face(s*(w/2-.825),k*(d/2-.825),(pi if k==1 else 0)-k*s*pi/4)
                c(0,self.b,1.17,z-self.b,self.stone,0,.2)
                if not self.far:
                    for j in (-1,0,1):
                        c(.39*j,self.b,.12,z-self.b,self.gold,.18,.12)
        f=Face(0,-d/2)
        f(0,self.b,w*.153,z-self.b,self.frame,0,.27)
        f(0,self.b,w*.128,z-self.b,self.gl2,.25,.12)
        for s in SIDES:
            f(s*w*.066,self.b,.32,z-self.b+.51,self.trim,0,.67)
        for i in range(n):
            a=self.b+i*self.h
            f.panel(0,a,w*.125,.57,self.stone,.386)
        L.prism(L.chamfer_rect(0,0,w/2+.45,d/2+.56,1.9),z,z+.44,self.trim,cap_bot=True)
        self.service(0,0,z+.44,w*.5,d*.43)
        for k in SIDES:
            L.box(k*w*.318,0,z+.44,w*.045,d*.65,3.14,self.stone)
        L.box(0,0,z+3.58,w*.745,d*.764,.36,self.trim)
        L.box(0,0,z+3.94,w*.56,d*.57,.29,self.gold)

    def terraces(self):
        # 偏置两片板楼，三级屋顶；左右交替出现挑空花园
        w,d,n,z=self.w,self.d,self.n-1,self.z
        self.base(0,0,w,d,Face(0,-d/2),7.46,2.75)
        for s in SIDES:
            rows=n-(6 if s==-1 else 0)
            x=s*w*.262
            ww=w*.476
            y=.85*s
            top=self.b+rows*self.h
            L.box(x,y,self.b,ww,d-1.7,rows*self.h,self.body)
            self.elevations(x,y,ww,d-1.7,self.b,rows,2,3,False,(s,))
            f=Face(x,y-d/2+.85)
            f(s*(ww/2-.47),self.b,.87,top-self.b+.1,self.stone,0,.41)
            f(-s*(ww/2-.24),self.b,.41,top-self.b+.1,self.accent,0,.97)
            for i in range(rows):
                a=self.b+i*self.h
                q=s*(-1 if i%2==0 else 1)
                self.window(f,ww*.175*q,a,ww*.473,2*i+s,'door')
                self.window(f,-ww*.288*q,a,ww*.199,i+s)
                self.balcony(f,ww*.175*q,a,ww*.532,2.55,i,'garden')
                if not self.far:
                    f(-ww*.29*q,a-.15,ww*.351,.27,self.trim,0,.36)
            L.box(x,y,top,ww+.99,d+.14,.41,self.trim)
            if s==1:
                self.crown(x,y,top+.41,ww*.82,d*.71,4.11)
            else:
                self.service(x,y,top+.41,ww*.43,d*.42)
                self.flowers(f,0,top+.41,ww*.79,.38)
        # 中央楼梯和电梯井
        L.box(0,0,self.b,w*.068,d*.78,z-self.b-1.7,self.accent)
        f=Face(0,-d*.39)
        f.panel(0,self.b,w*.04,z-self.b-2.2,self.gl,.23)
        if self.fine:
            for i in range(n-1):
                f(0,self.b+i*self.h,w*.06,.3,self.stone,.2,.15)

    def pilaster(self, f, u, z, width, height, out):
        # 石质叠涩柱头、嵌铜竖槽与勒脚
        f(u,z,width,height,self.wall,0,out)
        if self.far:
            return
        f(u,z,width+.27,.48,self.stone,-.03,out+.19)
        f(u,z+height-.35,width+.23,.35,self.stone,-.03,out+.18)
        if self.fine:
            for dz in (.54,height-.55):
                f(u,z+dz,width+.27,.095,self.gold,0,out+.133)
            for s in SIDES:
                f(u+s*width*.31,z+.73,width*.09,height-1.46,self.stone,out,.027)

    def ashlar(self,f,u,w,z,height):
        # 主立面干挂石板。周边退缝和分色层
        if not self.fine:
            return
        count=max(1,round(height/.85))
        step=height/count
        for i in range(count):
            f(u,z+i*step,w,.042,self.stone,0,.05)

    def arch(self,f,u,z,width,h):
        """铜框落地拱窗，窗顶扇形分格。"""
        r=width*.5
        f(u,z,width,h-r,self.gl,.01,.14)
        n=8 if self.fine else 4
        pts=[(u+r*cos(pi*i/n),z+h-r+r*sin(pi*i/n)) for i in range(n+1)]
        o=(*f.at(u,.15),z+h-r)
        glass=L.bm_of(self.gl)
        for (x,a),(y,b) in zip(pts,pts[1:]):
            p=(*f.at(x,.15),a)
            q=(*f.at(y,.15),b)
            glass.faces.new(tuple(glass.verts.new(v) for v in (o,p,q)))
            if self.fine:
                L.bar(p,q,.16,.15,self.accent)
        if not self.fine:
            return
        for i in (2,4,6):
            u0,z0=pts[i]
            L.bar(o,(*f.at(u0,.15),z0),.071,.068,self.gold)
        f(u,z+h-r-.046,width+.18,.093,self.frame,.12,.12)
        for i in (-1,0,1):
            f(u+i*r,z,.107,h-r,self.accent,.13,.108)
        f(u,z+h-.1,.31,.24,self.stone,.13,.15)

    def manor(self):
        # 低密花园洋房，中央退进的拱券厅、法式凸窗和两座四坡阁楼
        w,d,n,z=self.w,self.d,self.n-1,self.z
        self.base(0,0,w,d,Face(0,-d/2),7.47,3.45)
        L.box(0,.6,self.b,w,d-1.2,z-self.b,self.body)
        self.elevations(0,.6,w,d-1.2,self.b,n,3,7)
        self.hip(0,1,z+.29,w+.86,d-.18,3.04,.89)
        L.box(0,1,z,w+.71,d-.39,.32,self.stone)
        front=Face(0,-d/2+1.2)
        # 双翼之间三列法式落地窗
        for i in range(n):
            a=self.b+i*self.h
            for j in (-1,0,1):
                u=w*.116*j
                if i==n-1:
                    self.arch(front,u,a+.27,2.43,2.7)
                else:
                    self.window(front,u,a,2.35,i*2+j,'french')
            self.balcony(front,0,a,w*.354,1.74,i,'rail')
            if self.fine:
                for u in centers(7,w*.33):
                    front(u,a+.43,.13,.66,self.wall,1.57,.18)
        for s in SIDES:
            x=s*w*.345
            ww=w*.288
            L.box(x,-d*.314,self.b,ww,d*.42,z-self.b+.65,self.body)
            f=Face(x,-d*.524)
            self.hip(x,-d*.315,z+.72,ww+.74,d*.475,3.58,.58)
            L.box(x,-d*.315,z+.55,ww+.67,d*.465,.21,self.stone)
            # 小阁楼的窗嵌入坡面
            if not self.far:
                L.box(x,-d*.39,z+1.52,2.63,d*.168,2.44,self.wall)
                att=Face(x,-d*.474)
                self.arch(att,0,z+1.63,1.66,2)
                self.hip(x,-d*.405,z+3.96,3.14,d*.18,1.07,.53)
            else:
                L.box(x,-d*.39,z+1.52,2.63,d*.168,3.65,self.wall)
            for j in SIDES:
                self.pilaster(f,j*ww*.45,self.b,.73,z-self.b+.67,.36)
                if s==1:
                    self.pilaster(front,j*w*.06,self.b,.39,z-self.b,.29)
            for i in range(n):
                a=self.b+i*self.h
                f(0,a,ww,.24,self.trim,0,.33)
                if i==n-1:
                    for j in (-1,0,1):
                        self.arch(f,j*ww*.259,a+.32,1.75,2.62)
                else:
                    self.window(f,0,a,5.29,i+(s+1),'door')
                self.balcony(f,0,a+.12,ww*.751,1.36,i,'bow')
                self.ashlar(f,0,ww,a,self.h)
            main=Face(0,-d/2)
            for q in SIDES:
                self.pilaster(main,x+q*ww*.414,0,.82,self.b-.25,.59)
            side=Face(s*w/2,.6,s*pi/2)
            for q in SIDES:
                self.pilaster(side,q*(d*.5-1.14),self.b,.74,z-self.b,.31)
            self.ashlar(side,0,d-1.2,self.b,z-self.b)
            self.pilaster(main,4.1*s,0,.7,self.b,.84)
        L.box(0,0,z+3.33,w*.636,d*.183,.26,self.stone)

    def deco(self):
        # 折线收分塔冠，前凸中央体和逐层退入的两道露台
        w,d,n=self.w,self.d,self.n-1
        b,h=self.b,self.h
        self.base(0,0,w,d,Face(0,-d/2),7.98,3.62)
        lower=n-3
        # 三个错层台基，露台外缘用石材扶壁
        for a,rows,ratio in ((0,lower,1),(lower,2,.76),(lower+2,1,.51)):
            z=b+a*h
            top=z+rows*h
            ww=w*ratio
            dd=d*ratio*.68+d*.32
            L.box(0,.64,z,ww,dd,h*rows,self.body)
            self.elevations(0,.64,ww,dd,z,rows,2,5 if ratio>.6 else 3)
            f=Face(0,.64-dd/2)
            for i in range(rows):
                floor=z+i*h
                for sign in SIDES:
                    if ratio>.6:
                        self.window(f,sign*(ww*.25+2.17),floor,(ww-10)*.297,i+sign,'door')
                        self.balcony(f,sign*(ww*.25+2.17),floor,(ww-10)*.361,1.59,i)
                    else:
                        self.window(f,sign*ww*.383,floor,2.1,i+1,'french')
                if not self.far:
                    f(0,floor-.08,ww,.19,self.stone,0,.36)
                self.ashlar(f,0,ww,floor,h)
            L.box(0,.64,top-.23,ww+.66,dd+.71,.27,self.trim)
            L.box(0,.64,top-.47,ww+.31,dd+.39,.17,self.gold)
            for s in SIDES:
                self.pilaster(f,s*(ww/2-.64),z,.86,rows*h+.57,.74)
                side=Face(s*ww/2,.64,s*pi/2)
                self.pilaster(side,0,z,1.14,rows*h+.59,.58)
                if not self.far:
                    for j in (-1,1):
                        self.pilaster(side,j*(dd/2-.63),z,.61,rows*h-.07,.41)
                    self.flowers(f,s*(ww*.25+1.41),top+.04,ww*.255,.31)
        # 中央立面的铜肋、立柱和铸金折顶
        L.box(0,-d*.355,b,9.21,d*.39,h*n+1.34,self.stone)
        f=Face(0,-d*.55)
        for s in SIDES:
            self.pilaster(f,s*4.22,b,.83,h*n+1.45,.57)
            self.pilaster(f,s*3.39,b,.51,h*n+2.69,.72)
            self.pilaster(Face(0,-d*.5),s*4.71,0,.82,b,1.47)
        for j in range(n):
            a=b+j*h
            self.window(f,0,a,5.8,j,'french')
            f(0,a-.03,6.02,.33,self.accent,0,.26)
            if self.fine:
                for s in SIDES:
                    f(s*1.23,a,.12,h,self.gold,.37,.12)
        for j in range(3):
            ww=8.41-j*1.97
            a=self.z+1.14*j
            L.box(0,-d*.355,a,ww,d*.39+.25,1.15,self.accent)
            L.box(0,-d*.355,a+.98,ww+.33,d*.39+.48,.23,self.gold)
        if self.fine:
            for i in range(-4,5):
                f(i*.55,self.z-.15,.127,3.62 if abs(i)<4 else 2.61,self.gold,.09,.37)
        if self.fine:
            f=Face(0,-d/2)
            for s in SIDES:
                for j in range(3):
                    x=s*(4.51+j*.19)
                    f(x,.47,.08,b-1.19,self.gold,1.46,.08)
                side=Face(s*w/2,.64,s*pi/2)
                for i in range(lower):
                    # 分节的立面金属镶边和窗下条石
                    a=b+i*h
                    for j in SIDES:
                        side(j*d*.21,a+.08,4.16,.23,self.stone,0,.34)
                        side(j*d*.21,a+.33,4.16,.11,self.gold,0,.28)
                    side(0,a+.23,1.39,.13,self.gold,.58,.1)
        self.service(0,.93,self.z+.04,w*.28,d*.34)

    def sky(self):
        # 连续弧形石质边框，门厅双层翼柱，顶层两道椭圆形通透冠环
        w,d,n,z=self.w,self.d,self.n-1,self.z
        b,h=self.b,self.h
        self.base(0,0,w,d,Face(0,-d/2),8.12,3.79)
        L.box(0,.16,b,w,d-.32,z-b,self.body)
        self.elevations(0,.16,w,d-.32,b,n,2,5)
        front=Face(0,-d/2+.32)
        self.ashlar(front,0,w,b,z-b)
        front(0,b,w*.135,z-b,self.accent,0,.79)
        front(0,b,w*.082,z-b,self.gl2,.71,.16)
        for s in SIDES:
            side=Face(s*w*.5,.16,s*pi/2)
            self.pilaster(side,0,b,2.49,z-b,.49)
            self.pilaster(front,s*w*.471,b,1.02,z-b+.36,1.33)
            self.pilaster(front,s*w*.076,b,.53,z-b+.36,1.14)
            self.pilaster(Face(0,-d/2),s*4.68,0,.79,b-.05,1.83)
            for i in range(n):
                a=b+i*h
                self.window(front,s*w*.272,a,w*.302,i+s,'door')
                e=2.06+.33*cos(i*.82+s*.92)
                self.balcony(front,s*w*.269,a,w*.357,e,i,'bow')
                if not self.far:
                    front.panel(s*w*.031,a,.97,.45,self.gold,.972)
            self.ashlar(side,0,d-.32,b,z-b)
        L.box(0,0,z,w+.82,d+1.79,.6,self.trim)
        self.service(0,0,z+.6,w*.391,d*.389)
        seg=(32,12,10)[self.lod]
        for j in (0,1):
            a=z+3.31+j*1.62
            u=w*(.481-.083*j)
            v=d*(.48-.064*j)
            L.ring(L.ellipse(0,0,u,v,seg),L.ellipse(0,0,u-1.4,v-1.4,seg),a,a+.58,self.trim)
            if self.fine:
                L.ring(L.ellipse(0,0,u-.08,v-.08,seg),L.ellipse(0,0,u-.51,v-.51,seg),a-.12,a,self.gold)
        for x,y in L.ellipse(0,0,w*.367,d*.363,12 if self.fine else 6):
            L.box(x,y,z+.6,.34,.34,4.45,self.stone)
        for x,y in L.ellipse(0,0,w*.457,d*.45,12 if self.fine else 6):
            L.box(x,y,z+.6,.44,.44,2.93,self.gold)
