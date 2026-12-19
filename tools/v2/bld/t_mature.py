"""厦门街坊类型楼。米制，楼脚中心为原点，正面 -Y，楼层从 0 算。
实景对照（只看造型，未嵌入纹理）
https://www.sohu.com/a/475748411_121064782  城中村白条砖、狭巷、店铺和外挑铁笼
https://www.sohu.com/a/574485265_121123882  莲岳里西区红裙脚、转角防盗窗和外机
商铺只做图形招牌。外廊、屋顶和台阶保留真实起伏，远景改用剪影与平面窗。
"""
import math
import lib
from lib import box, cyl, bar


class Street:
    def __init__(self, lod):
        self.lod = lod
        self.fine = lod == 0
        self.near = lod < 2
        palette = dict(
            tile='#f2ebe0', cream='#e2d1ae', coral='#ac5641', sand='#c4a380',
            joint='#bfbcad', base='#9a9890', metal='#7d9295', frame='#e9e9de',
            slit='#3b5159', blue='#477995', teal='#498572', straw='#e3ad52',
            terracotta='#c35e42', leaves='#629567')
        for name, col in palette.items():
            setattr(self, name, lib.mat('xm_lane_' + name, col))
        self.sky = lib.glass('xm_lane_window', '#6395ad')
        self.lit = lib.mat('xm_lane_light', '#f6d8a2', lit=True)

    def block(self, x, y, w, d, n, paint, kick=None, fh=3, z=0):
        """底层勒脚、面砖横缝、出檐与女儿墙顶。"""
        h = n * fh
        box(x, y, z, w, d, h, paint)
        if kick and self.near:
            box(x, y, z, w+.035, d+.035, fh-.13, kick)
        for k in range(1 if self.near else n, n+1):
            top = k == n
            box(x, y, z+k*fh-.12, w+(.25 if top else .09), d+(.25 if top else .09),
                .20 if top else .11, self.frame if not top else self.base)
        if self.fine:
            for k in range(1 if kick else 0, n):
                for off in (.42, 2.65):
                    # 住宅常见的条砖腰线，上下两道
                    for sign in (-1, 1):
                        self.face(x, y+sign*d/2, sign).panel(0, .009, z+k*fh+off, w, .039, self.joint)
        return z+h+.08

    def face(self, x, y, sign=-1, axis=0):
        return Wall(self, x, y, sign, axis)

    def parapet(self, x, y, w, d, h, m):
        if not self.near:
            # 远处保留半米屋面轮廓
            box(x,y,h,w,d,.55,m)
            return
        for s in (-1, 1):
            for high, thick, length, inset, col in ((.46, .14, w, .07, m), (.09, .19, w+.05, .07, self.frame)):
                z = h if high == .46 else h+.46
                box(x, y+s*(d/2-inset), z, length, thick, high, col)
                box(x+s*(w/2-inset), y, z, thick, d-.28 if high==.46 else d-.33, high, col)

    def tank(self, x, y, z, concrete=False):
        if concrete:
            if self.near:
                for dx in (-.93, .93):
                    for dy in (-.54,.54):
                        box(x+dx, y+dy, z, .17,.17,.65,self.base)
            else:
                box(x,y,z,1.9,1.1,.65,self.base)
            box(x,y,z+.65,2.5,1.63,1.31,self.base)
            if self.near:
                box(x,y,z+1.96,2.66,1.78,.13,self.frame)
            if self.fine:
                for off in (-.19, .19):
                    box(x+off,y-.93,z,.046,.05,2.22,self.slit)
                for i in range(7):
                    box(x,y-.93,z+.26*i+.2,.4,.055,.04,self.slit)
                cyl(x+1.21,y+.39,z,.064,1.4,self.metal,7)
            return
        # 不锈钢水塔，拉筋、支架和顶盖
        sides=(14,9,6)[self.lod]
        cyl(x,y,z+.22,.63,1.27,self.metal,sides)
        if self.near:
            cyl(x,y,z+1.49,.63,.18,self.frame,sides,r2=.26)
        if self.fine:
            for k in (.25,.69,1.10,1.42):
                cyl(x,y,z+k,.65,.055,self.frame,12)
            for dx in (-.32, .32):
                box(x+dx,y,z,.1,.94,.23,self.slit)
            cyl(x+.56,y-.31,z,.051,.61,self.metal,6)
        else:
            box(x,y,z,.78,.78,.23,self.slit)

    def shed(self,x,y,z,w,d,h=2.25,wall=None,roof=None):
        """后退加建的顶层与单坡压型铁板。"""
        wall=wall or self.joint
        roof=roof or self.blue
        box(x,y,z,w,d,h,wall)
        bar((x,y-d/2-.21,z+h-.03),(x,y+d/2+.21,z+h+.23),w+.4,.12,roof)
        if self.near:
            # 前后封檐
            for s in (-1,1):
                bar((x+s*(w/2-.08),y-d/2,z+h-.07),(x+s*(w/2-.08),y+d/2,z+h+.19),
                    .16,.29,wall)
            box(x,y+d/2-.09,z+h,w-.31,.18,.22,wall)
        f=self.face(x,y-d/2)
        f.opening(-.24*w,z+.04,1,1.91,self.slit)
        f.opening(.22*w,z+.82,min(w*.35,1.85),1.02,self.sky)
        if self.fine:
            count=round(w/.31)
            for i in range(count+1):
                a=x-w/2+w*i/count
                bar((a,y-d/2-.2,z+h+.039),(a,y+d/2+.2,z+h+.299),.042,.04,self.metal)
            for i in range(1,count):
                box(x-w/2+i*w/count,y+d/2,z,.037,.063,h,self.base)
            self.face(x,y+d/2,1).opening(0,z+.84,min(.54*w,1.86),.84,self.sky)

    def line(self, x, y, z, width):
        if not self.fine:
            return
        for s in (-1,1):
            box(x+s*width/2,y,z,.056,.056,1.86,self.metal)
            box(x+s*width/2,y,z,.28,.24,.19,self.base)
        box(x,y,z+1.76,width+.19,.04,.05,self.slit)
        self.face(x,y).laundry(0,.02,z+1.79,width)


class Wall:
    """坐标 u 沿墙面，v 向外。平贴构件只绘外向面。"""
    def __init__(self,b,x,y,sign,axis):
        self.b=b
        self.x,self.y=x,y
        self.sign=sign
        self.ang=math.pi/2 if axis else 0
        self.side=axis

    def p(self,u,v,z):
        if self.side:
            return self.x+self.sign*v,self.y+u,z
        return self.x+u,self.y+self.sign*v,z

    def rect(self,u,v,z,w,d,h,m):
        box(*self.p(u,v,z), w,d,h,m,self.ang)

    def panel(self,u,v,z,w,h,m):
        pts=[self.p(u+t*w/2,v,z+k*h) for t,k in ((-1,0),(1,0),(1,1),(-1,1))]
        if self.sign != (1 if self.side else -1):
            pts.reverse()
        bm=lib.bm_of(m)
        bm.faces.new([bm.verts.new(p) for p in pts])

    def opening(self,u,z,w,h,m):
        b=self.b
        self.panel(u,.038,z,w,h,m)
        if b.near:
            self.rect(u,.054,z+.015,.058,.066,h-.015,b.frame)
        if b.fine:
            self.rect(u,.062,max(0,z-.06),w+.2,.17,.092,b.frame)
            for s in (-1,1):
                self.rect(u+s*w/2,.047,z,.066,.058,h,b.frame)
            self.rect(u,.05,z+h-.27,w,.052,.042,b.frame)

    def ac(self,u,z):
        b=self.b
        if not b.near:
            self.panel(u,.171,z,.79,.52,b.frame)
            self.panel(u-.085,.187,z+.08,.36,.36,b.metal)
            return
        self.rect(u,.18,z,.79,.39,.52,b.frame)
        if b.fine:
            self.rect(u,.21,z-.065,.7,.43,.074,b.metal)
            cyl(*self.p(u-.085,.373,z+.26), .203,.04,b.slit,8,axis='Y',rot=self.ang+(math.pi if (self.side and self.sign<0) or (not self.side and self.sign>0) else 0))
            self.panel(u+.25,.38,z+.12,.13,.29,b.metal)
            for s in (-1,1):
                bar(self.p(u+s*.29,.06,z-.266),self.p(u+s*.29,.381,z-.069),.044,.05,b.metal)

    def laundry(self,u,v,z,w):
        b=self.b
        for i,m in enumerate((b.cream,b.blue,b.coral)):
            a=u+(i-1)*w*.27
            width=min(.49,w*.23)
            self.rect(a,v,z-.54-i*.09,width,.052,.54+i*.09,m)
            if i!=1:
                self.rect(a,v,z-.22,width+.16,.046,.19,m)

    def window(self,u,z,w,id,cage=False,dry=False):
        b=self.b
        self.opening(u,z+.71,w,1.57,b.lit if id%7==2 else b.sky)
        if not b.near:
            if cage:
                self.panel(u,.114,z+.54,w+.19,.165,b.base)
            return
        if not cage:
            if b.fine:
                self.rect(u,.076,z+2.28,w+.14,.22,.076,b.frame)
            return
        # 防盗窗的底托，雨棚，焊接钢架
        self.rect(u,.24,z+.58,w+.21,.53,.075,b.base)
        bar(self.p(u,-.015,z+2.52),self.p(u,.65,z+2.31),w+.34,.073,b.metal)
        if not b.fine:
            return
        for k in range(5):
            self.rect(u+(k-2)*(w+.11)/4,.493,z+.62,.035,.036,1.72,b.metal)
        for a in (1.29,2.28):
            self.rect(u,.49,z+a,w+.16,.05,.041,b.metal)
        for sign in (-1,1):
            self.rect(u+sign*(w+.11)/2,.25,z+1.29,.038,.5,.044,b.metal)
        for sign in (-1,1):
            bar(self.p(u+sign*w*.383,.055,z+.269),self.p(u+sign*w*.383,.416,z+.59),.037,.039,b.metal)
        if dry:
            self.laundry(u,.36,z+2.26,w)

    def balcony(self,u,z,w,closed=False,dry=False):
        b=self.b
        self.rect(u,.52,z,w,1.1,.16,b.frame)
        if not b.near:
            self.panel(u,1.05,z+.16,w,2 if closed else .86,b.sky if closed else b.cream)
            return
        self.rect(u,1.005,z+.15,w,.12,.65,b.cream)
        for s in (-1,1):
            self.rect(u+s*(w/2-.073),.48,z+.16,.142,.94,.64,b.cream)
        if closed:
            self.rect(u,1.015,z+.8,w,.102,1.85,b.sky)
            self.rect(u,.54,z+2.65,w+.08,1.13,.123,b.frame)
            if b.fine:
                for s in (-1,1):
                    self.rect(u+s*(w/2-.07),.48,z+.8,.128,.94,1.85,b.sky)
                for k in range(7):
                    self.rect(u+(k-3)*(w-.064)/6,1.024,z+.8,.061,.147,1.85,b.frame)
                self.rect(u,1.073,z+2.29,w,.047,.074,b.frame)
        else:
            self.opening(u,z+.16,w*.65,2.14,b.lit if dry else b.sky)
            self.rect(u,1.022,z+1.15,w,.065,.06,b.metal)
            if b.fine:
                for k in range(7):
                    self.rect(u+(k-3)*(w-.059)/6,1.015,z+.8,.045,.051,.36,b.metal)
                if dry:
                    self.rect(u,.82,z+2.09,w,.035,.048,b.slit)
                    self.laundry(u,.84,z+2.1,w)

    def stack(self,u,h):
        b=self.b
        if b.near:
            self.rect(u,.107,0,.128,.124,h,b.frame)
        if b.fine:
            for i in range(1,math.ceil(h/3)):
                self.rect(u,.094,i*3-.21,.185,.19,.104,b.metal)
            bar(self.p(u,.112,.24),self.p(u,.37,.1),.116,.112,b.frame)

    def shop(self,u,w,closed,awning):
        b=self.b
        self.panel(u,.038,.04,w,2.47,b.metal if closed else b.slit)
        self.rect(u,.063,2.46,w+.13,.19,.43,awning)
        if not b.near:
            self.rect(u,.49,2.25,w,1.01,.15,awning)
            return
        for s in (-1,1):
            self.rect(u+s*w/2,.065,0,.12,.2,2.49,b.frame)
        if closed:
            self.rect(u,.074,.13,w,.092,.112,b.slit)
            if b.fine:
                for k in range(12):
                    self.panel(u,.055,.32+.16*k,w,.033,b.base if k%2 else b.slit)
        else:
            self.panel(u+.32*w,.049,.11,.27*w,2.21,b.lit)
            self.rect(u-.161*w,.23,.08,.607*w,.39,.88,b.sand)
            if b.fine:
                for k in range(2):
                    self.rect(u-.16*w,.167,1.02+k*.5,.6*w,.25,.044,b.frame)
                    for j in range(6):
                        self.rect(u+(.1*j-.41)*w,.183,1.065+k*.5,.08*w,.189,
                                  .19+(j*2+k)%3*.06,(b.coral,b.teal,b.cream,b.straw)[(j+k)%4])
                self.rect(u+.32*w,.12,1.21,.27*w,.104,.083,b.slit)
        count=9 if b.fine else 1
        for i in range(count):
            x=u+w*((i+.5)/count-.5)
            c=awning if i%2==0 else b.tile
            bar(self.p(x,.035,2.47),self.p(x,1.0,2.08),w/count,.067,c)
            self.rect(x,1.0,1.93,w/count,.056,.17,c)
        if b.fine:
            # 虚构店徽，以菱形和短横线组成
            for a in range(-1,2):
                bar(self.p(u+a*.35-.076,.182,2.60),self.p(u+a*.35+.076,.182,2.77),.054,.092,b.tile)
            for s in (-1,1):
                self.panel(u+s*.31*w,.17,2.65,.22*w,.05,b.tile)


    def wire(self,x0,x1,z):
        if not self.b.fine:
            return
        for x in (x0,x1):
            self.rect(x,.16,z-.43,.108,.32,.6,self.b.slit)
        for j in (0,1):
            def at(t):
                return self.p(x0*(1-t)+x1*t,.3,z-4*t*(1-t)*(.26+j*.16)+.1*j)
            for i in range(6):
                bar(at(i/6),at((i+1)/6),.029,.029,self.b.slit)

    def gate(self,u,w=1.86):
        b=self.b
        self.opening(u,.053,w,2.44,b.slit)
        self.rect(u,.53,2.51,w+.69,1.12,.19,b.frame)
        if b.near:
            self.rect(u,.17,0,w+.31,.39,.093,b.base)
            self.rect(u,.42,2.35,w+.27,1.0,.16,b.coral)
        if b.fine:
            for s in (-1,1):
                self.rect(u+s*w/2,.079,0,.153,.21,2.39,b.frame)
                self.panel(u+s*.222*w,.063,.8,w*.301,1.18,b.sky)
                self.rect(u+s*.076,.104,1,.049,.06,.47,b.straw)
            self.rect(u-w/2-.235,.047,1.38,.23,.086,.36,b.blue)
            self.rect(u,.27,2.296,.53,.24,.06,b.lit)


def village_pair(b,w,d,n):
    """二栋之间保留窄巷，单侧加建，电线跨巷。"""
    gap=.74
    a=(w-gap)/2
    for j,s in enumerate((-1,1)):
        x=s*(w+gap)/4
        y=j*.52
        length=d-j*1.04
        floors=n-j
        h=b.block(x,y,a,length,floors,b.tile if not j else b.cream,b.sand)
        b.parapet(x,y,a,length,h,b.tile)
        front=b.face(x,y-length/2)
        back=b.face(x,d/2,1)
        side=b.face(s*w/2,y,s,1)
        front.shop(0,a-.57,j==1,b.teal if not j else b.coral)
        front.stack(-(a/2-.17),h)
        front.wire(-a*.45,a*.45,3.63)
        back.stack(s*(a/2-.24),h)
        for i in range(floors):
            z=i*3
            if i:
                front.window(-.35,z,a*.56,i+j,True,(i+j)%2==0)
                front.ac(a/2-.65,z+1.14)
            back.window(.25,z,a*.44,i+2*j,True,i==0)
            for k in (-1,1):
                side.window(k*length*.266,z,1.44,i+j+k,i==1 and k==1)
            if i:
                side.ac(.16,z+.67)
        side.stack(-length/2+.28,h)
        inside=b.face(s*gap/2,y,-s,1)
        for i in range(floors):
            inside.opening(length*.173,i*3+1.31,.74,.91,b.sky)
        if b.fine:
            inside.wire(-length*.45,length*.32,3.25)
        if j:
            b.shed(x,y+length*.141,h,a-.53,length*.49)
        else:
            b.tank(x,y+length*.23,h)
            b.line(x,y-length*.31,h,a-.91)
    if b.fine:
        for z in (4.43,5.74,8.43):
            bar((-gap/2,-d*.22,z),(gap/2,-d*.22,z-.13),.043,.041,b.slit)


def village_stair(b,w,d,n):
    """砖红楼体，朝侧巷的双跑外挂钢梯，每半层折返。"""
    span=w-2.14
    x=-1.07
    edge=x+span/2
    h=b.block(x,0,span,d,n,b.coral,b.base)
    b.parapet(x,0,span,d,h,b.tile)
    f=b.face(x,-d/2)
    rear=b.face(x,d/2,1)
    west=b.face(-w/2,0,-1,1)
    east=b.face(edge,0,1,1)
    f.shop(-span*.21,span*.49,False,b.blue)
    f.shop(span*.29,span*.34,True,b.straw)
    f.wire(-span*.43,span*.43,3.4)
    for i in range(n):
        z=i*3
        if i:
            f.balcony(-span*.217,z,.52*span,False,i==2)
            f.window(span*.287,z,1.92,i,True,i==1)
        for s in (-1,1):
            rear.window(s*span*.241,z,1.57,i+s,i%2==0)
            west.window(d*s*.24,z,1.4,i+s,False)
        rear.ac(0,z+.97)
        east.window(3.13,z,.89,i)
        east.opening(-1.75,z+.096,.86,2.19,b.slit)
    f.stack(span*.075,h)
    rear.stack(-span*.452,h)
    west.stack(-d*.42,h)
    b.tank(x+span*.257,d*.227,h)
    b.shed(x-span*.175,.09,h,span*.51,d*.62,1.98,b.joint,b.blue)
    for s in (-1,1):
        for a in (.085,2.02):
            box(edge+a,s*2.24,0,.13,.13,h-.15,b.slit)
    box(edge+1.04,0,h-.29,2.31,4.96,.15,b.blue)
    for i in range(2*(n-1)+1):
        s=1 if i%2 else -1
        z=i*1.5
        if i:
            box(edge+1.04,s*1.78,z-.13,2.08,1.02,.16,b.base)
            if b.near:
                box(edge+1.04,s*2.24,z+.86,2.05,.059,.074,b.slit)
                box(edge+2.023,s*1.78,z+.86,.05,1.04,.074,b.slit)
                if b.fine:
                    for j in range(5):
                        box(edge+.33+j*.36,s*2.24,z,.042,.045,.87,b.metal)
        if i==2*(n-1):
            break
        mid=edge+(1.54 if i%2 else .56)
        bar((mid,s*1.32,z+.06),(mid,-s*1.32,z+1.45),.92,.153,b.slit)
        if b.near:
            for a in (mid-.454,mid+.454):
                bar((a,s*1.32,z+.911),(a,-s*1.32,z+2.411),.056,.061,b.slit)
            if b.fine:
                for j in range(9):
                    y=s*1.32*(1-(j+.5)*2/9)
                    box(mid,y,z+(j+1)/6-.078,.97,.31,.08,b.metal)
                    if j%2==0:
                        box(mid+.454,y,z+(j+1)/6,.035,.039,.86,b.slit)


def village_terrace(b,w,d,n):
    """角铺上方两层错退。红瓦矮翼、加建层、小阳台逐层展开。"""
    a=w*.544
    k=w-a
    x=-k/2
    r=a/2
    h=b.block(x,0,a,d,n,b.tile,b.cream)
    low=b.block(r,d*.155,k,d*.69,n-1,b.sand,b.coral)
    b.parapet(x,0,a,d,h,b.sand)
    b.parapet(r,d*.155,k,d*.69,low,b.cream)
    f=b.face(x,-d/2)
    g=b.face(r,-d*.19)
    right=b.face(w/2,d*.155,1,1)
    left=b.face(-w/2,0,-1,1)
    f.shop(-.148*a,.61*a,False,b.coral)
    f.gate(.306*a,1.28)
    g.shop(0,.79*k,True,b.teal)
    g.wire(-k*.45,k*.45,3.49)
    f.wire(-a*.453,a*.45,3.48)
    for i in range(n):
        z=i*3
        if i:
            f.balcony(0,z,a-.42,i==n-1,i!=n-1)
        for s in (-1,1):
            left.window(s*d*.226,z,1.68,i+s,s==1,i==1)
            b.face(x,d/2,1).window(s*a*.234,z,1.46,i-s,i==0)
        left.ac(0,z+.73)
        b.face(x+a/2,-d*.345,1,1).window(0,z,1.28,i,True)
        if i<n-1:
            if i:
                g.window(-.41,z,k*.56,i,True,True)
                g.ac(k/2-.71,z+1.26)
            for s in (-1,1):
                right.window(s*d*.162,z,1.21,i+s,s==-1)
                b.face(r,d/2,1).window(s*k*.226,z,1.51,i+s,s==1)
        else:
            for s in (-1,1):
                b.face(x+a/2,d*.154,1,1).window(s*d*.152,z,1.59,i+s,s==-1)
    f.stack(-.475*a,h)
    right.stack(-.313*d,low)
    b.face(x,d/2,1).stack(.459*a,h)
    b.shed(x-a*.087,d*.156,h,a*.68,d*.46,2.11,b.sand)
    b.shed(r,d*.292,low,.78*k,d*.278,2.23,b.tile,b.terracotta)
    b.line(r,-d*.093,low,.73*k)
    b.tank(x+a*.313,-d*.265,h)

def old_slab(b,w,d,n):
    """两处楼梯间夹中央生活阳台，深红底裙，奶白老瓷砖。"""
    h=b.block(0,0,w,d,n,b.tile,b.coral)
    b.parapet(0,0,w,d,h,b.tile)
    f=b.face(0,-d/2)
    g=b.face(0,d/2,1)
    for s in (-1,1):
        core=s*w*.19
        box(core,-d/2-.34,0,2.48,.75,h+.68,b.cream)
        box(core,-d/2-.34,h+.68,2.73,.89,.162,b.base)
        stair=b.face(core,-d/2-.715)
        stair.gate(0,1.69)
        side=b.face(s*w/2,0,s,1)
        g.stack(core,h)
        f.stack(core+s*1.43,h)
        for i in range(n):
            z=i*3
            if i:
                stair.opening(0,z+.32,1.4,2.17,b.sky)
            f.window(w*s*.381,z,2.34,i+2*s,True,(i*2+s)%5==0)
            if i%2:
                f.ac(w*s*.286,z+.82)
            for k in (1,3):
                g.window(w*s*.115*k,z,2.04,i+k+s,i==0)
            side.window(-d*.09,z,1.4,i+s,i==0)
            if i%2==1:
                g.ac(w*s*.416,z+.69)
    for i in range(n):
        if i:
            f.balcony(0,i*3,w*.211,i%3==1,i%2==1)
        else:
            f.window(0,0,2.3,i,True)
    b.tank(-w*.288,d*.209,h,True)
    b.shed(w*.243,d*.134,h,3.52,d*.37,2,b.cream)
    b.line(-w*.207,-d*.28,h,4.11)


def old_corner(b,w,d,n):
    """L 形山墙落差一层，转角外挑封窗，侧翼露台。"""
    a=w*.604
    k=w-a
    x=-k/2
    r=a/2
    h=b.block(x,0,a,d,n,b.cream,b.base)
    low=b.block(r,.195*d,k,d*.61,n-1,b.tile,b.sand)
    b.parapet(x,0,a,d,h,b.tile)
    b.parapet(r,d*.195,k,.61*d,low,b.cream)
    f=b.face(x,-d/2)
    side=b.face(-w/2,0,-1,1)
    edge=b.face(w/2,d*.195,1,1)
    g=b.face(r,-d*.11)
    back=b.face(0,d/2,1)
    for i in range(n):
        z=i*3
        if i:
            f.balcony(-a*.18,z,.53*a,True)
        else:
            f.gate(-a*.17)
        f.window(a*.282,z,a*.258,i,True,i==1)
        for s in (-1,1):
            side.window(s*d*.257,z,1.66,i+s,i==0)
            back.window(x+s*a*.217,z,1.68,i+s,i==1)
        side.ac(.1,z+.69)
        if i:
            back.ac(x-a*.392,z+.904)
            back.ac(x+a*.392,z+.904)
        b.face(x+a/2,-.298*d,1,1).window(0,z,1.72,i,i%2==0)
        if i==n-1:
            b.face(x+a/2,.206*d,1,1).opening(0,z+.086,1.22,2.09,b.slit)
        else:
            edge.window(-d*.128,z,1.54,i,True,i==1)
            edge.window(d*.141,z,1.7,i+1)
            back.window(r,z,2.61,i-1,i==0)
            if i:
                g.balcony(0,z,k*.74,False,i%2==0)
            else:
                g.gate(0)
    back.stack(x+a*.006,h)
    f.stack(a*.123,h)
    edge.stack(d*.263,low)
    if b.fine:
        # 阴角一列浅色条砖，楼梯间外的磨石腰线
        for j in range(1,n*6):
            f.panel(a*.056,.036,.484*j,.38,.404,b.sand if j%3 else b.tile)
        for i in range(n-1):
            edge.window(0,i*3,.66,i,False)
    b.tank(x,d*.247,h,True)
    b.line(r,d*.314,low,.71*k)
    b.line(x,-d*.249,h,.52*a)
    # 太阳能集热器，露台檐口旁的金属支架和横向储水筒
    if b.near:
        base=d*.075
        for dx in (-.88,.88):
            box(r+dx,base,low,.076,.085,1.29,b.metal)
            bar((r+dx,base-1.25,low+.079),(r+dx,base,low+1.19),.083,.097,b.frame)
        cyl(r-1.13,base,low+1.3,.243,2.26,b.metal,12 if b.fine else 7,axis="X")
        m=12 if b.fine else 1
        for j in range(m):
            tx=r+1.75*((j+.5)/m-.5)
            bar((tx,base-1.25,low+.1),(tx,base,low+1.2),1.65/m,.09,b.blue)
        if b.fine:
            for k in (-.94,.94):
                cyl(r+k,base,low+1.3,.25,.052,b.frame,12,axis="X")


def old_gallery(b,w,d,n):
    """红瓦四坡长屋面，山墙梯塔平顶水箱，通长外廊。"""
    a=w-3.7
    x=-1.85
    r=a/2
    h=b.block(x,.72,a,d-1.44,n,b.sand,b.base)
    b.block(r,0,3.7,d,n,b.tile,b.coral)
    b.parapet(r,0,3.7,d,h,b.coral)
    eave=a/2+.31
    ridge=eave-d*.26
    roofh=1.62
    def outline(rx,ry):
        return [(x+s*rx,t*ry) for s,t in ((-1,-1),(1,-1),(1,1),(-1,1))]
    lib.loft([(outline(eave,d/2+.24),h+.11),(outline(ridge,.089),h+roofh)],b.terracotta)
    box(x,0,h-.05,2*eave,d+.48,.16,b.frame)
    box(x,0,h+roofh,2*ridge+.32,.211,.15,b.coral)
    if b.near:
        for s in (-1,1):
            for t in (-1,1):
                bar((x+s*eave,t*(d/2+.24),h+.12),(x+s*ridge,0,h+roofh+.07),.147,.119,b.coral)
        if b.fine:
            for i in range(-14,15):
                off=ridge*i/14
                for t in (-1,1):
                    bar((x+off,t*(d/2+.24),h+.112),(x+off,t*.089,h+roofh),.056,.042,b.coral)
    f=b.face(x,-d/2+1.44)
    back=b.face(x,d/2,1)
    stair=b.face(r,-d/2)
    stair.gate(0,1.85)
    stair.stack(-1.61,h)
    back.stack(-.302*a,h)
    back.stack(.302*a,h)
    for c in range(6):
        box(x+a*(c/5-.5),-d/2+.09,0,.196,.216,h,b.frame)
    for i in range(n):
        z=i*3
        box(x,-d/2+.66,z,a+.17,1.57,.132,b.frame)
        if i:
            stair.window(0,z,2.03,i,True)
            box(x,-d/2+.06,z+.121,a,.139,.512,b.cream)
            box(x,-d/2+.06,z+1.128,a,.089,.081,b.coral)
            if b.near:
                for k in range(5):
                    m=x+(k-2)*a/5
                    for j in range(4 if b.fine else 1):
                        box(m+(j-1.5 if b.fine else 0)*a/23,-d/2+.06,z+.63,
                            .052,.082,.51,b.metal)
            if b.fine:
                f.rect(.156*a,1.09,z+2.171,a*.27,.054,.052,b.slit)
                f.laundry(.156*a,1.083,z+2.18,a*.25)
        for j in range(5):
            u=a*(j-2)/5
            if j%2:
                f.opening(u,z+.133,1.138,2.164,b.slit)
            else:
                f.opening(u,z+.775,1.733,1.54,b.sky)
            back.window(u,z,1.68,i+j,(i+j)%3==0)
        for s in (-1,1):
            b.face(s*w/2,.45,s,1).window(0,z,1.8,i+s,i%2==0)
            back.ac(s*a*.467,z+.64)
        b.face(r,d/2,1).window(0,z,1.44,i,i==0)
    b.tank(r,d*.174,h,True)
    b.line(r,-d*.291,h,2.21)

